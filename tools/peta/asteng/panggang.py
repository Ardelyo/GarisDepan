#!/usr/bin/env python3
"""Pemanggang peta Asia Tenggara: data mentah menjadi public/peta/asteng/.

Pakai: python3 tools/peta/asteng/panggang.py <folder-kerja> public/peta/asteng [--ne <folder Natural Earth>] [--zaman 1942] [--tahap medan,jalur,...]
Urutan lengkap dari nol: ambil.sh, mentah.py, sungai.py, lalu berkas ini. Folder kerja menyimpan hasil antara di kisi/.

Peta ini satu medan dengan beberapa zaman. Yang tidak berganti (pantai, relief, sungai, jenis sel) dibuat sekali;
tempat, nama, rel, jalan, lahan garapan, dan pemilik dibaca dari zaman/<nama>/. Zaman pertama ditulis di akar folder keluar,
zaman lain di zaman/<nama>/ dengan berkas yang sama kecuali pantai.webp dan relief.webp, yang dipakai bersama.
"""
import os, sys, json, gzip, math, hashlib, argparse
import numpy as np, shapefile
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
sys.dont_write_bytecode = True; DI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, DI)
from bingkai import *
import medan as M

arg = argparse.ArgumentParser(); arg.add_argument('kerja'); arg.add_argument('keluar'); arg.add_argument('--ne'); arg.add_argument('--zaman', default='1942'); arg.add_argument('--tahap', default='pantai,relief,lahan,jalur,sel'); arg = arg.parse_args()
UTAMA = '1942'; K, Z, ZD = arg.kerja, arg.zaman, f'{DI}/zaman/{arg.zaman}'; KISI = f'{K}/kisi'; NE = arg.ne or f'{K}/ne'; AKAR = arg.keluar; OUT = AKAR if Z == UTAMA else f'{AKAR}/zaman/{Z}'
if not os.path.exists(f'{ZD}/tempat.tsv'): raise SystemExit(f'Zaman {Z} belum punya isi di {ZD}')
TAHAP = arg.tahap.split(','); os.makedirs(OUT, exist_ok=True); W2, H2 = 2 * W, 2 * H; B = 10; delapan, empat = np.ones((3, 3), bool), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)     # B = piksel 2x per sel
muat = lambda n: np.load(f'{KISI}/{n}.npy', mmap_mode='r'); simpan = lambda n, a: np.save(f'{KISI}/{n}.npy', a)
halus = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
separuh = lambda a: a.reshape(H, 2, W, 2).mean((1, 3), dtype='f4')
perSel = lambda a: a.reshape(GH, a.shape[0] // GH, GW, a.shape[1] // GW).mean((1, 3), dtype='f4')


def px2(titik):
    """daftar (bujur, lintang) ke piksel 2x; sisi panjang dirapatkan supaya melengkung benar"""
    q = np.array(titik, float); r = [q[:1]]
    for a, b in zip(q, q[1:]): n = int(np.abs(b - a).max() / .5) + 1; r.append(a + (b - a) * np.linspace(0, 1, n + 1)[1:, None])
    q = np.concatenate(r); return np.stack(proj(q[:, 0], q[:, 1]), 1) * W2 / KM[0]


def isi(titik, w=W2, h=H2):
    p = px2(list(titik) + [titik[0]]) * w / W2; im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([tuple(v) for v in p.tolist()], fill=1); return np.asarray(im) > 0


def garis(daftar, w=W2, h=H2, lebar=1):
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for q in daftar: d.line([tuple(v) for v in (np.asarray(q) * w / W2).tolist()], fill=1, width=lebar)
    return np.asarray(im) > 0


def baca(n, kolom):
    for l in open(f'{ZD}/{n}', encoding='utf8'):
        if l[0] != '#' and l.strip(): v = l.rstrip('\n').split('|'); yield dict(zip(kolom, v + [''] * (len(kolom) - len(v))))


def tempat():
    r = []
    for q in baca('tempat.tsv', ('n', 'k', 'lon', 'lat', 'p', 'a', 't', 'milik')): x, y = map(float, proj(float(q['lon']), float(q['lat']))); r.append(dict(q, lon=float(q['lon']), lat=float(q['lat']), p=float(q['p']), a=int(q['a']), milik=q['milik'].split(','), x=x, y=y))
    return r


def bentuk(n):
    """poligon Natural Earth yang menyentuh bingkai: (atribut, daftar cincin dalam piksel 2x)"""
    r = shapefile.Reader(f'{NE}/{n}/{n}.shp'); f = [x[0].lower() for x in r.fields[1:]]
    for i, sh in enumerate(r.iterShapes()):
        if not sh.points: continue
        b = sh.bbox
        if b[2] < 92 or b[0] > 134 or b[3] < -14 or b[1] > 20: continue
        p = np.array(sh.points); bg = list(sh.parts) + [len(p)]; o = []
        for a, c in zip(bg, bg[1:]):
            q = p[a:c]
            if len(q) < 2 or q[:, 0].max() < 92 or q[:, 0].min() > 134 or q[:, 1].max() < -14 or q[:, 1].min() > 20: continue
            o.append((px2(np.stack([np.clip(q[:, 0], 70, 156), np.clip(q[:, 1], -36, 40)], 1)), .5 * float(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - q[:, 1] * np.roll(q[:, 0], -1)))))
        if o: yield dict(zip(f, r.record(i))), o


# ================================================================ pantai
def pantai():
    """Daratan dari WorldCover, dirapikan dengan Natural Earth: tambak, sungai lebar, dan waduk menjadi darat; danau alam tetap air."""
    ne = Image.new('L', (W2, H2)); d = ImageDraw.Draw(ne)
    for n in ('ne_10m_land', 'ne_10m_minor_islands'):
        for _, o in bentuk(n):
            for q, luas in o: d.polygon([tuple(v) for v in q.tolist()], fill=1 if luas < 0 else 0)
    ne = np.asarray(ne) > 0; air = np.asarray(muat('wc-air')) > 127
    lautNE = ~ne; dekat = ndi.distance_transform_edt(ne) < 3.2                  # sampai 1,6 km di dalam garis Natural Earth citra yang menentukan
    laut = air & (lautNE | dekat)
    lb, n = ndi.label(laut, structure=empat); uk = np.bincount(lb.ravel()); buka = np.zeros(n + 1, bool); tepi = np.unique(lb[lautNE & air]); buka[tepi] = uk[tepi] > 400; buka[0] = False; laut = buka[lb]     # laut = air yang tersambung ke perairan luas
    darat = ~laut
    for a, b, c, e in M.PANTAI_LAMA:
        k = isi([(a, b), (c, b), (c, e), (a, e)]); darat = np.where(k & ~ndi.binary_dilation(ne, iterations=1), False, darat)
    lb, n = ndi.label(darat, structure=delapan); uk = np.bincount(lb.ravel()); darat &= uk[lb] >= 4                                                       # karang di bawah 1 km2
    danau = np.zeros((H2, W2), bool); lb, n = ndi.label(ndi.binary_closing(air & darat, structure=empat), structure=empat)
    for nm, q in M.DANAU.items():
        x, y = (px2([q])[0]).astype(int); s = (slice(max(0, y - 8), y + 9), slice(max(0, x - 8), x + 9)); v = lb[s]; v = v[v > 0]
        if not len(v): print('danau tidak ada di citra', nm); continue
        m = lb == np.bincount(v).argmax(); danau |= m & darat; print('  danau', nm, round(float(m.sum()) * .25), 'km2')
    danau = ndi.binary_fill_holes(danau) & danau                               # pulau di dalam danau (Samosir) tetap darat
    simpan('darat', darat & ~danau); simpan('danau', danau); m = darat & ~danau
    sd = ndi.distance_transform_edt(m).astype('f4') - ndi.distance_transform_edt(~m).astype('f4'); sd = separuh(ndi.gaussian_filter(sd, .6)) / 2; simpan('sd', sd)
    Image.fromarray(np.clip(128 + sd * 8, 0, 255).astype('u1')).save(f'{AKAR}/pantai.webp', quality=86, method=6); print('darat', round(float(m.sum()) * .25), 'km2')


# ================================================================ relief
def relief():
    """Bayangan bukit empat ukuran ditambah bayangan tekstur (penguatan lereng halus di segala ukuran), supaya kerucut, kaldera, dan alur lembah terbaca dari dekat."""
    m = np.asarray(muat('darat')); dn = np.asarray(muat('danau')); e = np.where(m | dn, np.maximum(muat('elevasi'), 0), 0).astype('f4'); px = 500.
    # tajuk rimba membuat dataran rendah berbintil di data radar: di bawah 60 m permukaannya diratakan
    r = halus(e, 15, 110); e = (e * r + ndi.gaussian_filter(e, 2.4) * (1 - r)).astype('f4'); al = math.radians(45); hs = np.zeros((H2, W2), 'f4')
    for s, z, w in ((0, 3.4, .40), (1.6, 5.5, .28), (5.0, 9.0, .20), (14.0, 16.0, .12)):
        gy, gx = np.gradient(ndi.gaussian_filter(e, s) if s else e, px); sl = np.arctan(z * np.hypot(gx, gy)); asp = np.arctan2(gy, -gx)
        for az, v in ((315, .66), (270, .17), (360, .17)): a = math.radians(360 - az + 90); hs += w * v * (math.sin(al) * np.cos(sl) + math.cos(al) * np.sin(sl) * np.cos(a - asp)) / math.sin(al)
    f = np.fft.rfft2(e); ky, kx = np.fft.fftfreq(H2)[:, None], np.fft.rfftfreq(W2)[None]; k = np.hypot(kx, ky); f *= (k ** .9 * np.exp(-(k / .42) ** 4)).astype('f4'); t = np.fft.irfft2(f, s=(H2, W2)).astype('f4'); del f
    t = np.arctan(t / 55.) * 2 / math.pi; hs = 1 + (hs - 1) * .95 + t * .36                                 # punggung menerang, alur menggelap
    hs = 1 + (hs - 1) * (.62 + .38 * halus(ndi.gaussian_filter(np.abs(hs - 1), 6), .004, .03)) + .08 * halus(e, 2300, 3300); hs = separuh(np.where(m | dn, hs, 1))
    hs += .55 * (hs - ndi.gaussian_filter(hs, 1.1)); hs[separuh(dn.astype('f4')) > .5] = 1; simpan('hs', hs); print('relief', [round(float(v), 2) for v in np.percentile(hs[separuh(m.astype('f4')) > .5], (1, 10, 50, 90, 99))])
    rel = np.clip(128 + (hs - 1) * 112, 0, 255); Image.fromarray(rel.astype('u1')).save(f'{AKAR}/relief.webp', quality=86, method=6)


# ================================================================ lahan
def _elevasi_sel(): return perSel(np.maximum(np.asarray(muat('elevasi')), 0).astype('f4'))
def besarkan(a, w=W, h=H): return np.asarray(Image.fromarray(a.astype('f4')).resize((w, h), Image.BICUBIC))


def lahan():
    """Tutupan lahan zaman itu di resolusi tekstur. Dasarnya citra 2021; untuk 1942 rimba yang kini kebun atau semak diisi kembali di daerah basah, sawah dan perkebunan mengikuti daerah di medan.py."""
    m = np.asarray(muat('darat')); m1 = separuh(m.astype('f4')); wc = {n: separuh(np.asarray(muat('wc-' + n)).astype('f4') / 255) for n in ('pohon', 'semak', 'kebun', 'kota', 'bakau', 'rawa', 'air')}
    e = separuh(np.maximum(np.asarray(muat('elevasi')), 0).astype('f4')); lereng = ndi.maximum_filter(e, 5) - ndi.minimum_filter(e, 5); datar = 1 - halus(lereng, 40, 230); hujan = muat('hujan'); thn = besarkan(np.asarray(hujan).sum(0)); kering = besarkan(np.sort(np.asarray(hujan), 0)[:4].mean(0))
    # poligon di medan.py kasar: tepinya dikaburkan lalu digerigi derau supaya di peta tidak tampak garis lurus
    rn = np.random.RandomState(1942); derau = sum(a * ndi.zoom(rn.rand(H // 4 // k + 2, W // 4 // k + 2).astype('f4'), k, order=1)[:H // 4, :W // 4] for a, k in ((.45, 24), (.33, 10), (.22, 4))) - .5
    def kabur(q, s=8):
        b = isi(q, W // 4, H // 4).astype('f4'); s = max(s, min(44., math.sqrt(b.sum()) / 3.2)); b = ndi.gaussian_filter(b, s / 4); return besarkan(halus(b + derau * 7 * b * (1 - b), .12, .88))
    garap = np.clip(wc['kebun'] * 1.15 + wc['rawa'] * .8 + wc['kota'] * .8, 0, 1); g3 = ndi.gaussian_filter(garap, 3)
    sawah = np.zeros((H, W), 'f4')
    for w, mk, q in M.SAWAH: sawah = np.maximum(sawah, w * kabur(q) * (1 - halus(e, mk * .8, mk * 1.4)))
    sawah *= datar * halus(thn, 700, 1200) * np.clip(.10 + 1.25 * ndi.gaussian_filter(garap, 1.4) + .35 * g3, 0, 1)
    kebun = np.zeros((H, W), 'f4'); kaki = 1 - halus(e, 500, 1500)
    for w, nm, q in M.KEBUN: kebun = np.maximum(kebun, w * kabur(q, 14) * (kaki if 'teh' not in nm else 1 - halus(e, 1500, 2300)) * (1 - .8 * halus(lereng, 150, 420)))
    kebun *= (1 - np.clip(sawah * 1.4, 0, 1)); rawa = np.zeros((H, W), 'f4')
    for w, mk, q in M.RAWA: rawa = np.maximum(rawa, w * kabur(q, 12) * (1 - halus(e, mk * .7, mk * 1.3)))
    bakau = np.clip(ndi.gaussian_filter(wc['bakau'], 1.0) * 1.3, 0, 1); rawa = np.maximum(rawa * (1 - .75 * np.clip(sawah * 1.2, 0, 1)), bakau)
    basah = halus(kering, 35, 95) * halus(thn, 1500, 2200)                                                                      # daerah tanpa musim kering panjang: rimba hujan
    pohon = ndi.gaussian_filter(wc['pohon'] + wc['bakau'], 1.2); isi_ = basah * .92 * (1 - .55 * g3) + .55 * halus(lereng, 60, 320) * halus(thn, 1200, 2000)
    jarang = np.maximum.reduce([w * kabur(q, 20) for w, q in M.HUTAN_DULU]) * (1 - .8 * np.clip(sawah * 1.6, 0, 1))                    # rimba kering dan hutan yang ditebang sesudah perang
    huma = 1 - .62 * halus(ndi.gaussian_filter(wc['semak'] + wc['kota'], 4), .12, .5)                                            # padang alang-alang dan sabana
    hutan = np.maximum(pohon * (.62 + .38 * basah) * (1 - .35 * (1 - halus(thn, 900, 1700))), np.maximum(isi_ * huma, jarang)) * (1 - .88 * np.clip(sawah * 1.3, 0, 1)) * (1 - .42 * kebun) if Z == UTAMA else pohon * (1 - .7 * np.clip(sawah * 1.3, 0, 1))
    if Z == UTAMA:
        for q in M.PADAT_HUNI: hutan = hutan * (1 - kabur(q, 10) * (1 - np.maximum(halus(e, 650, 1300), .8 * halus(lereng, 260, 620))) * .5)
    hutan = np.clip(hutan, 0, 1); gersang = np.clip(halus(-thn, -1350, -750) * .5 + halus(-kering, -28, -4) * .32 * (1 - hutan), 0, .7) * (1 - sawah)
    # tepi pantai memakai nilai darat terdekat supaya tidak berbingkai
    i = ndi.distance_transform_edt(m1 < .55, return_distances=False, return_indices=True)
    for n, a in dict(hutan=hutan, sawah=sawah, kebun=kebun, rawa=rawa, gersang=gersang).items(): simpan(f'l-{n}-{Z}', np.where(m1 > .55, a, a[i[0], i[1]]).astype('f4')); print(n, round(float(a[m1 > .5].mean()), 3))
    L = lambda n: np.asarray(muat(f'l-{n}-{Z}')); kecil = lambda a: np.asarray(Image.fromarray(a.astype('f4')).resize((W // 2, H // 2), Image.BOX))
    el = np.sqrt(ndi.gaussian_filter(np.where(m1 > .5, e, 0), 1.2) / 3200); lc = np.stack([kecil(el * 255), kecil(L('hutan') * 255), kecil(L('gersang') * 255)], -1)
    Image.fromarray(np.clip(lc, 0, 255).astype('u1')).save(f'{OUT}/lahan.webp', quality=76, method=6)


# ================================================================ sungai, jalan, rel
def _rute(biaya, a, b):
    """jalur termurah di raster biaya, a dan b dalam piksel 2x (x, y)"""
    h_, w_ = biaya.shape; L = math.hypot(a[0] - b[0], a[1] - b[1]); m = 24 + .3 * L
    x0, x1 = int(max(0, min(a[0], b[0]) - m)), int(min(w_ - 1, max(a[0], b[0]) + m)); y0, y1 = int(max(0, min(a[1], b[1]) - m)), int(min(h_ - 1, max(a[1], b[1]) + m)); f = 1 if L < 260 else 2
    c = biaya[y0:y1 + 1, x0:x1 + 1]; c = c[:c.shape[0] // f * f, :c.shape[1] // f * f].reshape(c.shape[0] // f, f, c.shape[1] // f, f).mean((1, 3)); h, w = c.shape; id_ = np.arange(h * w).reshape(h, w); I, J, V = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
        A = (slice(0, h - dy), slice(0, w - dx) if dx >= 0 else slice(-dx, w)); C = (slice(dy, h), slice(dx, w) if dx >= 0 else slice(0, w + dx)); I.append(id_[A].ravel()); J.append(id_[C].ravel()); V.append(((c[A] + c[C]) * .5 * math.hypot(dx, dy)).ravel())
    g = coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(h * w, h * w)).tocsr(); p = lambda q: min(h - 1, max(0, int((q[1] - y0) / f))) * w + min(w - 1, max(0, int((q[0] - x0) / f)))
    s, t = p(a), p(b); _, pr = dijkstra(g, directed=False, indices=s, return_predecessors=True); r = [t]
    while r[-1] != s and pr[r[-1]] >= 0: r.append(pr[r[-1]])
    r = np.array(r[::-1]); q = np.stack([(r % w) * f + x0 + .5 * f, (r // w) * f + y0 + .5 * f], 1).astype(float); q[0] = a; q[-1] = b; return q


def _licin(q, n):
    for _ in range(n):
        if len(q) > 2: q = np.concatenate([q[:1], (q[:-2] + 2 * q[1:-1] + q[2:]) / 4, q[-1:]])
    return q


def baca_jalur():
    kota = {}; T = tempat()
    for k in T: kota.setdefault(k['k'], (k['lon'], k['lat']))
    for k in T: kota[k['n']] = (k['lon'], k['lat'])
    o = []
    for q in baca('jalur.txt', ('jenis', 'n', 'sejak', 'cat', 't')):
        t = []
        for x in q['t'].split(';'):
            x = x.strip()
            if '@' in x: t.append(tuple(map(float, x.split('@')[1].split(','))))
            elif x in kota: t.append(kota[x])
            else: raise SystemExit(f'jalur.txt: tempat tak dikenal "{x}" di {q["n"]}')
        o.append(dict(q, sejak=int(q['sejak'] or 0), titik=t))
    return o


AMBANG = ((100., [(94, 20), (134, 20), (134, -13), (94, -13)]), (28., [(104.8, -5.6), (109, -5.6), (116.8, -6.4), (116.8, -9.4), (104.8, -9)]), (55., [(119, 19), (125, 19), (127.5, 5), (121, 5), (117, 8)]), (60., [(118.6, 2.4), (125.6, 2.4), (131, -1), (131, -4), (125, -6), (118.6, -6)]))
def sungai_px():
    """ruas sungai yang cukup besar untuk daerahnya: (garis 2x, debit). Pulau kecil bersungai pendek memakai ambang lebih rendah"""
    d = np.load(f'{KISI}/sungai.npz'); p, a, q = d['titik'] * W2 / KM[0], d['awal'], d['debit']; am = np.full((GH, GW), 100., 'f4')
    for v, k in AMBANG[1:]: am[isi(k, GW, GH)] = v
    o = []
    for i in range(len(q)):
        r = p[a[i]:a[i + 1]]; x, y = r.mean(0)
        if not (0 <= x < W2 and 0 <= y < H2) or q[i] < am[int(y / B), int(x / B)]: continue
        o.append((r, float(q[i]) / float(am[int(y / B), int(x / B)]), float(q[i])))
    return o


def jalur():
    m = np.asarray(muat('darat')); e = np.asarray(muat('elevasi')); e = np.maximum(ndi.gaussian_filter(e, 1.2), 0); lereng = ndi.maximum_filter(e, 3) - ndi.minimum_filter(e, 3); kota = ndi.gaussian_filter(np.asarray(muat('wc-kota')).astype('f4') / 255, 1.5)
    ne = {'rel': [], 'jalan': []}
    for n, k in (('ne_10m_railroads', 'rel'), ('ne_10m_roads', 'jalan')):
        for r, o in bentuk(n):
            if r.get('type') != 'Ferry Route': ne[k] += [q for q, _ in o]
    r1, j1 = (ndi.binary_dilation(garis(ne[k])) for k in ('rel', 'jalan')); S = sungai_px(); sb = garis([r for r, _, q in S if q > 400])
    dasar = 1.5 + np.minimum((lereng / 16) ** 1.25, 26) + np.maximum(e - 1100, 0) / 260 - .55 * np.clip(kota * 2.5, 0, 1) + sb * 3; air = ~m
    biaya = dict(rel=np.where(air, 30, np.where(r1, dasar * .42, dasar)), jalan=np.where(air, 30, np.where(j1, dasar * .55, dasar))); biaya['setapak'] = biaya['jalan']
    simpanan = f'{KISI}/rute-{Z}.json'; G = json.load(open(simpanan)) if os.path.exists(simpanan) else {}; baru = 0; J = baca_jalur(); jauh = []
    for q in J:
        p = px2_titik(q['titik']); r = []
        for i, (a, b) in enumerate(zip(p, p[1:])):
            k = hashlib.md5(f"4 {q['jenis']} {a.round(1).tolist()} {b.round(1).tolist()}".encode()).hexdigest()[:16]
            if k not in G: G[k] = _rute(biaya[q['jenis']], a, b).round(1).tolist(); baru += 1
            g = np.array(G[k])
            if np.hypot(*np.diff(g, axis=0).T).sum() > 2.6 * math.hypot(*(a - b)) + 6:            # jalan masa kini memutar jauh ke jembatan baru: pakai lintasan langsung, sungai diseberangi
                if k + 'l' not in G: G[k + 'l'] = _rute(np.where(air, 6, dasar), a, b).round(1).tolist(); baru += 1
                g = np.array(G[k + 'l'])
            r.append(_licin(g, 5)); L = np.hypot(*np.diff(g, axis=0).T).sum(); D = math.hypot(*(a - b)); xy = g.astype(int); basah = air[xy[:, 1].clip(0, H2 - 1), xy[:, 0].clip(0, W2 - 1)].sum()
            if L > 1.9 * D + 12 or basah > 6: jauh.append(f"{q['jenis']} {q['n']} ruas {i + 1}: {L / 2:.0f} km untuk {D / 2:.0f} km, {int(basah) / 2:.0f} km di air")
        q['garis'] = r
        if baru and baru % 40 == 0: json.dump(G, open(simpanan, 'w'))
    if baru: json.dump(G, open(simpanan, 'w'))
    print('rute baru', baru, 'jalur', len(J)); [print('  periksa', t) for t in jauh]
    riv = np.zeros((H2, W2), bool)
    for lo, hi, w in ((1, 6, 1), (6, 25, 2), (25, 1e9, 3)): riv |= garis([_licin(r, 1) for r, v, _ in S if lo <= v < hi], lebar=w)
    ada = lambda *j: garis([g for q in J if q['jenis'] in j for g in q['garis']]); rel, jln, stp = ada('rel'), ada('jalan'), ada('setapak')
    # setapak digambar terputus-putus: tiga piksel ada, tiga kosong
    im = Image.new('L', (W2, H2)); d = ImageDraw.Draw(im)
    for q in J:
        if q['jenis'] != 'setapak': continue
        for g in q['garis']:
            s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(g, axis=0).T))])
            for a in np.arange(0, s[-1], 11): t = np.linspace(a, min(s[-1], a + 5.5), 4); d.line(list(zip(np.interp(t, s, g[:, 0]).tolist(), np.interp(t, s, g[:, 1]).tolist())), fill=1)
    jl = jln | (np.asarray(im) > 0); jarak_ = lambda q: np.clip(255 - separuh(ndi.distance_transform_edt(~q).astype('f4')) / 2 * 24, 0, 255)
    Image.fromarray(np.stack([jarak_(q & m) for q in (riv, jl, rel)], -1).astype('u1')).save(f'{OUT}/jalur.webp', quality=82, method=6)
    for n, q in (('m-rel', rel), ('m-jalan', jln), ('m-setapak', stp)): simpan(f'{n}-{Z}', q)
    simpan('m-sungai', riv); json.dump([dict(j=q['jenis'], n=q['n'], sejak=q['sejak'], g=[np.round(g * KM[0] / W2, 1).tolist() for g in q['garis']]) for q in J], open(f'{KISI}/jalur-{Z}.json', 'w'))
px2_titik = lambda t: np.stack(proj(*np.array(t, float).T), 1) * W2 / KM[0]


# ================================================================ sel
def sel_kota(x, y): return int(x // SEL), int(y // SEL)


def jenis_sel():
    """Darat per sel yang menjaga sambungan sebenarnya: daratan yang bersentuhan tersambung, pulau yang terpisah tetap terpisah.

    Pulau dikenali di 500 m sesudah celah sampai 2 km ditutup, kecuali di selat yang ditulis di medan.py. Dua sel bertetangga dari pulau berbeda
    dipisah dengan mengubah sel yang daratnya paling sedikit menjadi laut, atau menjadi selat dangkal (jenis 2) bila selatnya ada di daftar SELAT."""
    m = np.asarray(muat('darat')); dn = np.asarray(muat('danau')); md = m | dn; f = perSel(md.astype('f4')); T = tempat(); laut = garis([px2(q) for q in M.LAUT.values() if len(q) > 1], lebar=3); selat = garis([px2(q) for q in M.SELAT.values()], lebar=3)
    tutup = ndi.binary_closing(np.pad(md, 4), structure=ndi.iterate_structure(empat, 2))[4:-4, 4:-4] & ~laut & ~selat; lb, n = ndi.label(tutup, structure=empat); luas = np.bincount((lb * md).ravel(), minlength=n + 1); luas[0] = 0
    # pulau pemilik tiap sel: yang luasnya terbesar di dalamnya
    ys, xs = np.nonzero(md & (lb > 0)); kunci = (ys // B * GW + xs // B).astype(np.int64) * (n + 1) + lb[ys, xs]; u, c = np.unique(kunci, return_counts=True); s, l = u // (n + 1), u % (n + 1); urut = np.lexsort((c, s)); milik = np.zeros(GW * GH, 'i4'); porsi = np.zeros(GW * GH, 'f4'); milik[s[urut]] = l[urut]; porsi[s[urut]] = c[urut] / B / B
    milik, porsi = milik.reshape(GH, GW), porsi.reshape(GH, GW); darat = (f > .42) & (porsi > .30); berkota = np.zeros((GH, GW), bool)
    for k in T: i, j = sel_kota(k['x'], k['y']); berkota[j, i] = True
    # setiap pulau di atas 25 km2, atau yang bertempat, mendapat sel terbaiknya
    punya = np.zeros(n + 1, bool); punya[np.unique(milik[darat])] = True; terbaik = {}
    for a, b, v in zip(s, l, c):
        if not punya[b] and v > terbaik.get(b, (0, 0))[0]: terbaik[b] = (v, a)
    for b, (v, a) in terbaik.items():
        if luas[b] * .25 >= 25 and v * .25 > 5: j, i = divmod(int(a), GW); milik[j, i] = b; darat[j, i] = True
    paksa = {}
    for k in T:                                                                # tiap tempat mendapat sel di pulaunya sendiri, juga pulau mungil seperti Corregidor dan Ternate
        i, j = sel_kota(k['x'], k['y']); s_ = (slice(j - 1, j + 2), slice(i - 1, i + 2)); px, py = int(k['x'] * W2 / KM[0]), int(k['y'] * H2 / KM[1]); sp = (slice(max(0, py - 7), py + 8), slice(max(0, px - 7), px + 8)); yy, xx = np.nonzero(lb[sp] * md[sp]); pulau = 0
        if len(yy): q = np.argmin((yy + sp[0].start - py) ** 2 + (xx + sp[1].start - px) ** 2); pulau = int(lb[sp][yy[q], xx[q]])
        if (darat[s_] & (milik[s_] == pulau)).any() and pulau: continue
        q = {(int(t) // GW, int(t) % GW): v for t, v in zip(s[l == pulau], c[l == pulau])} if pulau else {}; q = {t: v for t, v in q.items() if abs(t[0] - j) < 2 and abs(t[1] - i) < 2 and t not in paksa}; y, x = max(q, key=q.get) if q else (j, i)
        if not pulau: paksa[(y, x)] = pulau = n + 1 + len(paksa)
        paksa[(y, x)] = pulau; darat[y, x] = True; milik[y, x] = pulau; porsi[y, x] = q.get((y, x), 5) / B / B; berkota[y, x] = True; print('  sel khusus untuk', k['n'], round(float(porsi[y, x]), 2))
    # sambung kembali daratan yang putus karena lehernya lebih sempit daripada satu sel
    sambung = 0
    for b in np.nonzero(luas * .25 > 100)[0]:
        g = darat & (milik == b); lk, k = ndi.label(g, structure=empat)
        if k < 2: continue
        bisa = np.zeros(GW * GH, 'f4'); q = l == b; bisa[s[q]] = c[q] / B / B; bisa = bisa.reshape(GH, GW); uk = np.bincount(lk.ravel())[1:]; inti = int(uk.argmax()) + 1
        for t in np.argsort(-uk) + 1:
            if t == inti: continue
            if uk[t - 1] < 3 and not (berkota & (lk == t)).any(): darat[lk == t] = False; continue
            by, bx = np.nonzero(bisa > .02); y0, y1, x0, x1 = by.min(), by.max() + 1, bx.min(), bx.max() + 1; biaya = np.where(darat[y0:y1, x0:x1] & (milik[y0:y1, x0:x1] == b), .05, np.where(bisa[y0:y1, x0:x1] > .02, 1.2 - bisa[y0:y1, x0:x1], 60)); asal = np.argwhere(lk[y0:y1, x0:x1] == t); tuju = lk[y0:y1, x0:x1] == inti
            r = _jalan_sel(biaya, asal, tuju)
            for y, x in r:
                if not darat[y0 + y, x0 + x] or milik[y0 + y, x0 + x] != b: darat[y0 + y, x0 + x] = True; milik[y0 + y, x0 + x] = b; sambung += 1
            lk[(lk == t)] = inti
    print('sel penyambung leher daratan', sambung)
    # pisahkan pulau berbeda yang selnya bersentuhan
    dsel = np.zeros((GH, GW), bool)
    ss = ndi.binary_dilation(garis([px2(q) for q in M.SELAT.values()], GW, GH), structure=delapan); ubah = [0, 0]
    for _ in range(12):
        ganti = {}
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            A = (slice(0, GH - dy), slice(max(0, -dx), GW - max(0, dx))); C = (slice(dy, GH), slice(max(0, dx), GW + min(0, dx))); k = darat[A] & darat[C] & (milik[A] != milik[C])
            for y, x in np.argwhere(k):
                a = (y, x + max(0, -dx)); b = (y + dy, x + max(0, dx)); va, vb = [porsi[t] + 2 * berkota[t] + 3 * (t in paksa) + (.5 if luas[min(milik[t], n)] < 800 else 0) for t in (a, b)]; t = a if va < vb else b; ganti[t] = max(ganti.get(t, 0), 1 if ss[a] or ss[b] else 0)
        if not ganti: break
        for t, v in ganti.items():
            darat[t] = False; dsel[t] = v; ubah[v] += 1
    print('sel dipisah: laut', ubah[0], 'selat', ubah[1])
    # selat jenis 2: setiap selat di daftar mendapat jembatan sel di antara dua daratan di sisinya
    jenis = np.where(darat, 1, 0).astype('u1'); jenis[dsel & ~darat] = 2; g2 = garis([px2(q) for q in M.SELAT.values()], GW, GH) & ~darat; dekat = ndi.binary_dilation(darat, structure=empat); jenis[g2 & dekat & (jenis == 0)] = 2
    ls = ndi.binary_dilation(garis([px2(q) for q in M.LAUT.values() if len(q) > 1], GW, GH), structure=empat); jenis[(jenis == 2) & ls] = 0
    fd = perSel(dn.astype('f4')); jenis[(fd > .5) & ((f > .42) | darat)] = 2                                                   # danau alam: diseberangi perahu, lambat
    # selat jenis 2 yang tidak menghubungkan dua daratan dibuang
    lp, _ = ndi.label(jenis == 1, structure=delapan); l2, k2 = ndi.label((jenis == 2) & (fd <= .5), structure=delapan)
    for i, o in enumerate(ndi.find_objects(l2), 1):
        o = tuple(slice(max(0, t.start - 1), t.stop + 1) for t in o); t = ndi.binary_dilation(l2[o] == i, structure=delapan); v = np.unique(lp[o][t]); 
        if len(v[v > 0]) < 2: jenis[o][l2[o] == i] = 0
    # genangan laut yang terkurung daratan (muara, teluk sempit) menjadi darat, atau perairan dangkal bila lebih dari dua sel
    l0, _ = ndi.label(jenis == 0, structure=empat); uk = np.bincount(l0.ravel()); k = (jenis == 0) & (uk[l0] < 40); dua = np.zeros(len(uk), bool)
    for t in np.unique(l0[k]): w = np.unique(milik[ndi.binary_dilation(l0 == t, structure=delapan) & (jenis == 1)]); dua[t] = (w > 0).sum() > 1     # di antara dua pulau tetap air
    jenis[k & (uk[l0] < 3) & ~dua[l0]] = 1; jenis[k & ((uk[l0] >= 3) | dua[l0])] = 2; print('genangan terkurung', int(k.sum()))
    # yang tidak bisa dimasuki: pulau mungil tanpa tempat, dan pinggir peta di sisi Papua
    w = jenis > 0; lb2, k = ndi.label(w, structure=delapan); uk = np.bincount(lb2.ravel()); kt = np.zeros(k + 1, bool)
    for q in T: i, j = sel_kota(q['x'], q['y']); kt[np.unique(lb2[j - 1:j + 2, i - 1:i + 2])] = True
    jenis[w & (uk[lb2] < 4) & ~kt[lb2]] = 3
    for q in M.BUKAN_MEDAN: jenis[isi(q, GW, GH) & (jenis > 0)] = 3
    # pulau yang terlalu kecil untuk sel darat dan jauh dari daratan tetap punya pemilik, supaya tidak tampak kelabu
    dekat = ndi.binary_dilation(jenis > 0, structure=delapan, iterations=2); lepas = 0
    for b, (v, a) in sorted(terbaik.items(), key=lambda q: -q[1][0]):
        j, i = divmod(int(a), GW)
        if luas[b] * .25 >= 1.5 and not dekat[j, i]: jenis[j, i] = 3; milik[j, i] = b; dekat[j - (j > 0):j + 2, i - (i > 0):i + 2] = True; lepas += 1
    print('pulau lepas statis', lepas)
    simpan('pulau-sel', np.where(jenis > 0, milik, 0)); print('sel darat', int((jenis == 1).sum()), 'selat dan danau', int((jenis == 2).sum()), 'pulau statis', int((jenis == 3).sum())); return jenis


def _jalan_sel(biaya, asal, tuju):
    """jalur 4 arah termurah antarsel dari kumpulan asal ke topeng tujuan"""
    h, w = biaya.shape; id_ = np.arange(h * w).reshape(h, w); I = np.concatenate([id_[:, :-1].ravel(), id_[:-1].ravel()]); J = np.concatenate([id_[:, 1:].ravel(), id_[1:].ravel()]); b = biaya.ravel(); g = coo_matrix(((b[I] + b[J]) / 2, (I, J)), shape=(h * w, h * w)).tocsr()
    s = [int(y * w + x) for y, x in asal]; D, pr, _ = dijkstra(g, directed=False, indices=s, return_predecessors=True, min_only=True); t = np.nonzero(tuju.ravel())[0]; t = int(t[np.argmin(D[t])]); r = [t]
    while pr[r[-1]] >= 0: r.append(int(pr[r[-1]]))
    return [divmod(i, w) for i in r]


def uji_sambung(jenis):
    w = (jenis == 1) | (jenis == 2); lb, _ = ndi.label(w, structure=delapan)
    def di(p): x, y = [float(v) / SEL for v in proj(*p)]; i, j = int(x), int(y); s = (slice(max(0, j - 5), j + 6), slice(max(0, i - 5), i + 6)); yy, xx = np.nonzero(w[s]); yy += s[0].start; xx += s[1].start; q = np.argmin((xx + .5 - x) ** 2 + (yy + .5 - y) ** 2); return lb[yy[q], xx[q]]
    return [f'BOCOR {n}' for n, a, b in M.PISAH if di(a) == di(b)] + [f'PUTUS {n}' for n, a, b in M.SAMBUNG if di(a) != di(b)]


def pemilik(jenis):
    """pemilik per lapisan tahun: provinsi masa kini dipetakan ke pemilik lama, lalu poligon zaman itu"""
    P = json.load(open(f'{ZD}/pemilik.json')); kode = P['kode']; asal = json.load(open(f'{DI}/../asia/pemilik.json')); pv = {}
    for k, v in asal['provinsi'].items():
        for c in v.split(): pv[c] = k.split('/')[-1]
    im = Image.new('L', (W2, H2)); d = ImageDraw.Draw(im); tak = set()
    for r, o in bentuk('ne_10m_admin_1_states_provinces'):
        k = pv.get(r['iso_3166_2'] or '')
        if k not in kode: tak.add((r['iso_3166_2'], k)); continue
        for q, luas in o:
            if luas < 0: d.polygon([tuple(v) for v in q.tolist()], fill=kode.index(k), outline=kode.index(k))
    a = np.array(im); im = Image.new('L', (W2, H2)); d = ImageDraw.Draw(im); print('provinsi di luar daftar pemilik', sorted(map(str, tak)))
    for w in asal['wilayah']['1941']:
        if w['pemilik'] in kode and w['titik'][0][1] < 19 and w['titik'][0][0] < 125: a[isi(w['titik']) & np.isin(a, [kode.index('TH'), kode.index('IC')])] = kode.index(w['pemilik'])
    i = ndi.distance_transform_edt(a == 0, return_distances=False, return_indices=True); a = a[i[0], i[1]]; m = np.asarray(muat('darat')) | np.asarray(muat('danau')); L = {}
    for t in sorted(k for k in P if k.isdigit()):
        for w in P[t]:
            s = isi([tuple(v) for v in w['titik']])
            if 'dari' in w: s &= a == kode.index(w['dari'])
            a[s] = kode.index(w['milik'])
        c = np.stack([perSel((a == k) & m) for k in range(len(kode))], -1); u = np.sort(c, -1); best = c.argmax(-1).astype('u1'); g = a[B // 2::B, B // 2::B]; best = np.where(c.sum(-1) > 0, best, g).astype('u1'); utuh = np.clip((u[..., -1] - u[..., -2]) / np.maximum(c.sum(-1), .01), .06, 1)
        # bercak kecil di darat ikut tetangganya: tidak ada kantong yang muncul karena pembulatan sel
        ln = np.isin(jenis, (1, 2))
        for k in np.unique(best[ln]):
            lb, _ = ndi.label((best == k) & ln, structure=empat)
            for i, o in enumerate(ndi.find_objects(lb), 1):
                o = tuple(slice(max(0, s.start - 1), s.stop + 1) for s in o); s = lb[o] == i; n = int(s.sum()); tp = ndi.binary_dilation(s, structure=empat) & ~s & ln[o]
                if n >= 12 or not tp.any(): continue
                tt = np.bincount(best[o][tp]); print('  bercak', t, kode[k], n, 'sel ->', kode[int(tt.argmax())], [round(float(v), 2) for v in unproj((o[1].start + s.any(0).argmax() + .5) * SEL, (o[0].start + s.any(1).argmax() + .5) * SEL)]); best[o][s] = tt.argmax(); utuh[o][s] = 1
        L[f'o{t}'] = best; L[f'i{t}'] = (utuh * 255).astype('u1')
    return kode, L


KET = dict(satuan='1 satuan = 500 m, 1 sel = 10 satuan = 5 km = 25 km2; (0,0) sudut barat laut; proyeksi di src/perang/sim/proyeksi-asteng.ts',
           jenis='0 laut, 1 darat, 2 selat sempit atau danau (diseberangi perahu, lambat), 3 tidak bisa dimasuki: pulau mungil tanpa tempat dan pinggir peta di sisi Papua', gunung='beda tinggi di dalam 7 km, 255 = 1.100 m atau lebih', tinggi='ketinggian rata-rata / 12 m', hutan='rimba 0..255', rawa='rawa gambut, rawa pasang, dan bakau 0..255',
           sawah='dataran sawah 0..255; saat basah kendaraan terikat tanggul', kebun='perkebunan besar 0..255, daerahnya kira-kira', kering='sabana dan tanah gersang 0..255', sungai='besar sungai menurut debit rata-rata: 60 sungai kecil, 150 sungai utama, 255 penghalang besar', jalan='jalan raya 0..255; jalan setapak paling tinggi 100', rel='jalan kereta 0..255',
           berat='beban medan rimba basah dan rawa, sudah dikurangi jalan; laju *= 1 - 0,6 * berat / 255', hujan='rata-rata tiga bulan terbasah, 255 = 600 mm per bulan', muson='nomor daerah hujan mulai 1; basah[bulan] di daftar muson dikali lapisan hujan = kebasahan bulan itu', milik='o1941 dan i1941 = 8 Desember 1941 sebelum serangan; o1942 dan i1942 = 10 Januari 1942 malam',
           kota='p = ribu jiwa sekitar 1940 (kira-kira); a = arti militer 0..3; k = nama kini bila berbeda; c = ibu kota atau pusat pemerintahan; t = tanda: P1-P3 pelabuhan, L pangkalan laut, U lapangan terbang, G garnisun, X simpang rel, M minyak, T tambang',
           nama='j jenis; u ukuran huruf px; z0 sampai z1 = rentang zoom tampak dalam px layar per satuan peta; r putaran derajat; m tinggi gunung meter; v gunung api', lapangan='lapangan terbang; besar 1..3; yakin 0 = letak kira-kira; laut = pesawat laut', zaman='rel, jalan, lahan garapan, tempat, nama, dan pemilik milik zaman ini; pantai.webp, relief.webp, dan jenis sel berlaku untuk semua zaman')


def sel():
    m = np.asarray(muat('darat')); jenis = jenis_sel(); e = np.where(m, np.maximum(np.asarray(muat('elevasi')), 0), 0).astype('f4'); L = {}
    e2 = separuh(e); hi, lo = ndi.maximum_filter(e2, 7), ndi.minimum_filter(np.where(separuh(m.astype('f4')) > .5, e2, 9999), 7); beda = perSel(np.clip(hi - np.where(lo > 9000, hi, lo) - 18, 0, None)); t = perSel(e) / np.maximum(perSel(m.astype('f4')), .05)
    l = {n: perSel(np.asarray(muat(f'l-{n}-{Z}'))) for n in ('hutan', 'sawah', 'kebun', 'rawa', 'gersang')}; u1 = lambda a: np.clip(a, 0, 255).astype('u1')
    L['jenis'] = jenis; L['gunung'] = u1(beda / 1100 * 255); L['tinggi'] = u1(t / 12); L['hutan'] = u1(l['hutan'] * 255); L['kering'] = u1(l['gersang'] * 255); L['sawah'] = u1(l['sawah'] * 255); L['kebun'] = u1(l['kebun'] * 255); L['rawa'] = u1(l['rawa'] * 255)
    ada = lambda n: perSel(np.asarray(muat(n)).astype('f4')) * B; L['rel'] = u1(ada(f'm-rel-{Z}') * 235); L['jalan'] = np.maximum(u1(ada(f'm-jalan-{Z}') * 235), np.minimum(u1(ada(f'm-setapak-{Z}') * 235), 100))
    # jalur di tepi pantai yang jatuh di sel laut digeser ke darat di sebelahnya, supaya tidak putus satu sel di tengah jalan
    injak = np.isin(jenis, (1, 2))
    for q in json.load(open(f'{KISI}/jalur-{Z}.json')):
        n, v = ('rel', 120) if q['j'] == 'rel' else ('jalan', 120 if q['j'] == 'jalan' else 60); dulu = None
        for g in q['g']:
            g = np.array(g) / SEL; r = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(g, axis=0).T))]); w = np.arange(0, r[-1] + .25, .25)
            for x, y in zip(np.interp(w, r, g[:, 0]).astype(int), np.interp(w, r, g[:, 1]).astype(int)):
                if not (2 < x < GW - 3 and 2 < y < GH - 3): dulu = None; continue
                if not injak[y, x]:
                    a = [(dx * dx + dy * dy, y + dy, x + dx) for dy in (-2, -1, 0, 1, 2) for dx in (-2, -1, 0, 1, 2) if injak[y + dy, x + dx]]
                    if not a: dulu = None; continue
                    _, y, x = min(a)
                while dulu and 1 < max(abs(y - dulu[0]), abs(x - dulu[1])) < 6:         # isi lompatan: tetangga darat yang paling mendekat
                    t = min(((abs(y - Y) ** 2 + abs(x - X) ** 2, Y, X) for Y in range(dulu[0] - 1, dulu[0] + 2) for X in range(dulu[1] - 1, dulu[1] + 2) if injak[Y, X]))
                    if t[1:] == dulu: break
                    dulu = t[1:]; L[n][dulu] = max(v, L[n][dulu])
                L[n][y, x] = max(v, L[n][y, x]); dulu = (y, x)
    sg = np.zeros((GH, GW), 'f4')
    for r, v, q in sungai_px():                                                 # tiap sel yang dilewati alur mendapat nilai sungainya, bukan rata-rata luas
        x = np.clip((r[:, 0] / B).astype(int), 0, GW - 1); y = np.clip((r[:, 1] / B).astype(int), 0, GH - 1); np.maximum.at(sg, (y, x), 40 + 215 * float(halus(math.log10(max(q, 20)), 1.5, 3.75)))
    L['sungai'] = u1(sg)
    hj = np.asarray(muat('hujan')); basah3 = np.max([(hj[i] + hj[(i + 1) % 12] + hj[(i + 2) % 12]) / 3 for i in range(12)], 0); L['hujan'] = u1(basah3 / 600 * 255); d = np.zeros((GH, GW), 'i4')
    for i, (_, q) in enumerate(M.MUSON): d[isi(q, GW, GH) & (d == 0)] = i + 1
    i = ndi.distance_transform_edt(d == 0, return_distances=False, return_indices=True); L['muson'] = d[i[0], i[1]].astype('u1')
    jr = np.maximum(L['jalan'], L['rel']) / 255.; thn = hj.sum(0); L['berat'] = u1(np.maximum(halus(l['hutan'], .45, .9) * halus(thn, 1500, 2600) * .55, l['rawa'] * .9) * (1 - .62 * jr) * 255)
    for n in L:
        if n != 'jenis': L[n] = np.where(jenis == 0, 0, L[n]).astype('u1')      # laut kosong: berkas lebih kecil
    kode, P = pemilik(jenis)
    for k in list(P): L[k] = np.where((jenis == 0) & ~ndi.binary_dilation(jenis > 0, structure=delapan, iterations=4), 0, P[k]).astype('u1')
    thnp = sorted(k[1:] for k in P if k[0] == 'o'); uji = uji_sambung(jenis); print('uji sambungan:', uji or 'lulus')

    # ---------------------------------------------------------------- tempat
    T = sorted(tempat(), key=lambda k: -(k['p'] + 300 * k['a'] + (4000 if 'I' in k['t'] else 0))); pakai = {}; o = []; salah = []; jauh = []
    for k in T:
        cx, cy = sel_kota(k['x'], k['y']); best = None
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                X, Y = cx + dx, cy + dy
                if not (1 <= X < GW - 1 and 1 <= Y < GH - 1) or jenis[Y, X] != 1 or Y * GW + X in pakai: continue
                v = math.hypot(X + .5 - k['x'] / SEL, Y + .5 - k['y'] / SEL) + sum(1.6 for q, y in zip(k['milik'], thnp) if q and kode[L[f'o{y}'][Y, X]] != q)
                if best is None or v < best[0]: best = (v, X, Y)
        if best is None: salah.append(k['n'] + ' tanpa sel'); continue
        _, X, Y = best; pakai[Y * GW + X] = 1; ex, ey = [min((q + 1) * SEL - 1, max(q * SEL + 1, r)) for q, r in ((X, k['x']), (Y, k['y']))]; g = math.hypot(ex - k['x'], ey - k['y']) * M_KM
        if g > 4: jauh.append(f"{k['n']} {g:.1f} km")
        for q, y in zip(k['milik'], thnp):
            if q and kode[L[f'o{y}'][Y, X]] != q: salah.append(f"{k['n']} {y} {kode[L[f'o{y}'][Y, X]]} bukan {q}")
        r = dict(n=k['n'], x=round(ex, 1), y=round(ey, 1), p=max(1, int(round(k['p']))), c=int('I' in k['t']), s=int(Y * GW + X), a=k['a']); tt = ' '.join(__import__('re').findall(r'P\d|[LUGXMT]', k['t']))
        if tt: r['t'] = tt
        if k['k'] != k['n']: r['k'] = k['k']
        o.append(r)
    print('tempat', len(o), 'digeser lebih dari 4 km:', jauh or 'tidak ada'); print('salah pemilik atau tanpa sel:', salah or 'tidak ada')
    def sel_dekat(x, y, R=4):
        cx, cy = sel_kota(x, y); c = [(math.hypot(dx, dy), (cy + dy) * GW + cx + dx) for dy in range(-R, R + 1) for dx in range(-R, R + 1) if 1 <= cx + dx < GW - 1 and 1 <= cy + dy < GH - 1 and jenis[cy + dy, cx + dx] == 1]; return min(c)[1] if c else None
    lap, sb, nm, gg = [], [], [], []; nama_t = {k['n'] for k in o} | {k.get('k') for k in o}
    for q in baca('lapangan.tsv', ('n', 'lon', 'lat', 'kota', 'j', 'b', 'yakin', 'cat')):
        x, y = map(float, proj(float(q['lon']), float(q['lat']))); s = sel_dekat(x, y); assert q['kota'] in nama_t or q['kota'] in ('Melak', 'Kotawaringin'), q
        lap.append(dict(n=q['n'], x=round(x, 1), y=round(y, 1), s=s, kota=q['kota'], besar=int(q['b']), yakin=int(q['yakin']), **({'laut': 1} if q['j'] == 'laut' else {}), **({'cat': q['cat']} if q['cat'] else {})))
    for q in baca('sumber.tsv', ('n', 'j', 'lon', 'lat', 'sk', 'sejak')): x, y = map(float, proj(float(q['lon']), float(q['lat']))); sb.append(dict(jenis=q['j'], n=q['n'], s=sel_dekat(x, y), skala=float(q['sk'])))
    em = ndi.maximum_filter(np.asarray(muat('elevasi')), 17)
    for q in baca('nama.tsv', ('n', 'j', 'lon', 'lat', 'u', 'z0', 'z1', 'r', 'm', 'k')):
        x, y = map(float, proj(float(q['lon']), float(q['lat']))); r = dict(n=q['n'], j=q['j'], x=round(x, 1), y=round(y, 1), u=float(q['u']), z0=round(float(q['z0']) * .5, 3), z1=9. if float(q['z1']) >= 4 else round(float(q['z1']) * .5, 3))     # nama yang tampak sampai dekat sekali tidak menghilang di zoom terdekat
        if not (20 < x < KM[0] - 20 and 20 < y < KM[1] - 20): print('  nama di luar peta', q['n']); continue
        if q['r']: r['r'] = float(q['r'])
        if q['m']:
            r['m'] = int(q['m'].rstrip('v')); r.update({'v': 1} if q['m'][-1] == 'v' else {}); v = float(em[int(y * W2 / KM[0]), int(x * W2 / KM[0])])
            if abs(v - r['m']) > max(260, .16 * r['m']): gg.append(f"{q['n']} data {v:.0f} m, daftar {r['m']} m")
        elif q['j'] in ('laut', 'selat', 'teluk') and jenis[sel_kota(x, y)[::-1]] == 1: print('  nama laut di darat:', q['n'])
        elif q['j'] in ('pulau', 'kawasan', 'pegunungan') and jenis[sel_kota(x, y)[::-1]] == 0: print('  nama darat di laut:', q['n'])
        if q['k']: r['k'] = q['k']
        nm.append(r)
    print('gunung yang tingginya tidak cocok:', gg or 'tidak ada'); ms = []; ln = jenis == 1
    for i, (n, _) in enumerate(M.MUSON): q = (L['muson'] == i + 1) & ln; b = hj[:, q].mean(1); ms.append(dict(n=n, mm=[int(round(float(v))) for v in b], basah=[round(float(v), 2) for v in b / b.max()]))
    nl = list(L); open(f'{OUT}/sel.dat', 'wb').write(gzip.compress(b''.join(L[n].tobytes() for n in nl), 9, mtime=0))
    J = json.load(open(f'{KISI}/jalur-{Z}.json')); baru = [dict(jenis=q['j'], n=q['n'], buka=q['sejak'], s=sorted({int(y // SEL) * GW + int(x // SEL) for g in q['g'] for x, y in g})) for q in J if q['sejak'] >= 1941]
    ex = dict(km=list(KM), sel=SEL, gw=GW, gh=GH, tex=[W, H], m=__import__('bingkai').M, zaman=dict(id=Z, bersama=['pantai.webp', 'relief.webp'], sendiri=['jalur.webp', 'lahan.webp', 'sel.dat', 'dunia.json']), lapisan=nl, negara=kode, tahun=[int(t) for t in thnp], awal={'1941': '1941-12-08', '1942': '1942-01-10'} if Z == UTAMA else {}, elevMaks=3200, skalaPenduduk=1,
              kota=o, nama=nm, lapangan=lap, sumber=sb, muson=ms, jalurBaru=[q for q in baru if q['jenis'] == 'rel'], keterangan=KET)
    json.dump(ex, open(f'{OUT}/dunia.json', 'w'), ensure_ascii=False, separators=(',', ':')); np.savez_compressed(f'{KISI}/lapisan-{Z}.npz', **L)
    if uji or any('tanpa sel' in q for q in salah): print('PERIKSA LAGI')


M_KM = .5                                                                      # km per satuan
for t in TAHAP: print('==', t); {'pantai': pantai, 'relief': relief, 'lahan': lahan, 'jalur': jalur, 'sel': sel}[t]()
print('berkas', {f: os.path.getsize(f'{OUT}/{f}') for f in sorted(os.listdir(OUT)) if os.path.isfile(f'{OUT}/{f}')}, 'jumlah', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if os.path.isfile(f'{OUT}/{f}')))

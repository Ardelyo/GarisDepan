"""Wilayah Asia: 7 Juli 1937 dan 8 Desember 1941. Pusat 20,5N 108E, 7680 x 6720 km.

Data sejarahnya ada di tools/peta/asia/: pemilik.json (provinsi dan poligon), kota-*.tsv, jalur.txt (rel, jalan, sungai), medan.py (danau, selat, sawah, daerah hujan).
Keterangan lapisan tambahan ada di dunia.json ("keterangan").
"""
import os, json, re, math, hashlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from asia import medan as M

DI = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'asia')
KM, TEKSTUR = (7680, 6720), (4096, 3584)
PUSAT = (20.5, 108)
KOTAK = (52, -18, 164, 58)
UBIN = (42, 21, 60, 34)
TAHUN = (1937, 1941)
DANAU = ('ne_10m_lakes',)
KODE = ['--', 'JP', 'CN', 'CP', 'MZ', 'MJ', 'NJ', 'SU', 'MN', 'UK', 'US', 'NL', 'IC', 'TH', 'PT', 'TB', 'NP', 'BT', 'XJ', 'GX', 'YN', 'SX', 'MA', 'SC', 'AF']
SELAT = []            # ditangani di lapisan() karena selat Asia juga menimpa sel darat
DANAU_TAMBAHAN = M.DANAU_TAMBAHAN
DANAU_DATAR = True
S = {}                # hasil antara yang dipakai lintas kait


def danau_sah(rec, sh):
    b = rec['name'] or ''
    if not b:                                                                # waduk modern tanpa nama
        x0, y0, x1, y1 = sh.bbox
        if any(x0 - .06 < x < x1 + .06 and y0 - .06 < y < y1 + .06 for x, y in M.DANAU_BUANG_DI): return False
    if rec['featurecla'] == 'Reservoir': return b in M.WADUK_LAMA
    return b not in M.DANAU_BUANG


def _halus(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def _isi(C, w, h, titik, km=1.0):
    """poligon bujur-lintang -> topeng w x h; sisi panjang dirapatkan supaya melengkung benar"""
    q = np.array(titik + titik[:1], float); r = [q[:1]]
    for a, b in zip(q, q[1:]):
        n = max(1, int(np.abs(b - a).max() / .5) + 1); t = np.linspace(0, 1, n + 1)[1:, None]; r.append(a * (1 - t) + b * t)
    q = np.concatenate(r); x, y = C.proj(q[:, 0], q[:, 1]); im = Image.new('L', (w, h), 0)
    ImageDraw.Draw(im).polygon([(float(a), float(b)) for a, b in zip(x * w / KM[0], y * h / KM[1])], fill=1); return np.array(im) > 0


# ------------------------------------------------------------------------------ relief
def relief(C):
    """Bayangan bukit dua skala: yang halus untuk ngarai, yang lebar supaya Himalaya, tepi Tibet, dan Annam tetap terbaca dari jauh."""
    e = C.e; hs = C.hs; luas = 0
    for s, z, w in ((3.0, 7.0, .55), (9.0, 14.0, .45)):
        gy, gx = np.gradient(ndi.gaussian_filter(e, s), C.px); a = math.radians(135); alt = math.radians(48)
        sl = np.arctan(z * np.hypot(gx, gy)); asp = np.arctan2(gy, -gx)
        luas = luas + w * (math.sin(alt) * np.cos(sl) + math.cos(alt) * np.sin(sl) * np.cos(a - asp)) / math.sin(alt)
    lembah = ndi.gaussian_filter(e, 6) - e                                   # dasar ngarai menggelap, punggung menerang
    hs = 1 + (hs - 1) * .74 + (luas - 1) * .42 - np.clip(lembah / 1500, -.16, .22)
    return hs + .16 * _halus(e, 4300, 6300)                                  # salju abadi


# ------------------------------------------------------------------------------ tutupan lahan
def lahan(C):
    """Hutan 1930-an lebih luas daripada citra satelit: lereng tropis basah diisi kembali. Bagian gersang diambil dari warna tanah."""
    r, g, b, lum, e = C.r, C.g, C.b, C.lum, C.e
    hj = _hujan(C); th = hj['tahun']                                          # mm per tahun di kisi sel
    up = lambda a: ndi.zoom(a, (C.H / a.shape[0], C.W / a.shape[1]), order=1)
    thn = up(th); lereng = ndi.maximum_filter(e, 5) - ndi.minimum_filter(e, 5)
    hutan = np.clip((66 - lum) / 34, 0, 1) * np.clip((g - r + 13) / 16, 0, 1)
    tropis = _halus(-np.abs(C.lat), -27, -20)
    subur = _halus(thn, 1100, 1900) * (1 - _halus(e, 3000, 3900)) * _halus(lereng, 60, 330)
    hutan = np.maximum(hutan, subur * (.55 + .35 * tropis) * (1 - np.clip((r - b - 40) / 40, 0, .6)))
    khat = _halus(-np.abs(C.lat), -8, -5) * _halus(thn, 1900, 2500) * (C.lon > 94) * ((C.lat > -5.6) | (C.lon < 104.5) | (C.lon > 117))   # Sumatra, Kalimantan, Malaya, Sulawesi, Papua
    hutan = np.maximum(hutan, khat * .86)
    sw = sawah_tekstur(C); S['sawah_t'] = sw
    hutan = hutan * (1 - .85 * np.clip(sw * 1.25, 0, 1)); hutan = np.clip(ndi.gaussian_filter(hutan, 1.6), 0, 1)
    kering = np.clip((r - b - 28) / 60, 0, 1) * (1 - .8 * _halus(thn, 900, 1500)); tinggi = _halus(e, 3800, 4600) * (1 - _halus(thn, 500, 900))
    kering = np.clip(np.maximum(kering, tinggi * .35), 0, 1); kering = np.maximum(kering, _halus(-thn, -260, -90) * .8 * (1 - _halus(e, 2600, 3600)))   # gurun sungguhan: Taklamakan, Gobi, Thar
    # warna laut di citra satelit bukan hutan: laut memakai nilai darat terdekat supaya tepi pantai tidak berbingkai hijau
    k = lambda a: np.array(Image.fromarray(a.astype('f4')).resize((C.W // 4, C.H // 4), Image.BOX)); m = k(C.land1); idx = ndi.distance_transform_edt(m < .5, return_distances=False, return_indices=True); r = []
    for a in (hutan, kering):
        b = (k(a * C.land1) / np.maximum(m, .01))[idx[0], idx[1]]; r.append(np.where(C.land1, a, np.array(Image.fromarray(b.astype('f4')).resize((C.W, C.H), Image.BILINEAR))))
    S['hutan_t'] = r[0]; return r


def sawah_tekstur(C):
    e = C.e; datar = 1 - _halus(ndi.maximum_filter(e, 7) - ndi.minimum_filter(e, 7), 45, 330); o = np.zeros(e.shape, 'f4')
    for w, maks, q in M.SAWAH:
        k = np.array(Image.fromarray(ndi.gaussian_filter(_isi(C, C.W // 4, C.H // 4, q).astype('f4'), 2.3 if w > .75 else 7)).resize((C.W, C.H), Image.BILINEAR)); o = np.maximum(o, w * k * (1 - _halus(e, maks * .8, maks * 1.35)))
    thn = _hujan(C)['tahun']; return o * (.12 + .88 * datar) * C.land1 * _halus(ndi.zoom(thn, (C.H / thn.shape[0], C.W / thn.shape[1]), order=1), 550, 1150)


# ------------------------------------------------------------------------------ hujan
def _hujan(C):
    if 'hujan' in S: return S['hujan']
    f = f'{C.SRC}/hujan/asia-sel.npz'
    if os.path.exists(f): d = dict(np.load(f))
    else:
        yy, xx = np.mgrid[0:C.GH, 0:C.GW]; lo, la = C.unproj((xx + .5) * 10., (yy + .5) * 10.); m = []
        for b in range(1, 13):
            a = np.array(Image.open(f'{C.SRC}/hujan/CHPclim2.90-90.{b:02d}.tif')).astype('f4'); h, w = a.shape; sah = (a >= 0) & (a < 5000)
            a[~sah] = 0; a = ndi.gaussian_filter(a, 1.2); n = ndi.gaussian_filter(sah.astype('f4'), 1.2)                  # laut dan sel kosong tidak ikut dirata-rata
            t = [(90 - la) / 180 * h - .5, (lo + 180) / 360 * w - .5]; v = ndi.map_coordinates(a, t, order=1, mode='wrap'); k = ndi.map_coordinates(n, t, order=1, mode='wrap')
            v = np.where(k > .15, v / np.maximum(k, .15), np.nan); idx = ndi.distance_transform_edt(np.isnan(v), return_distances=False, return_indices=True); m.append(v[idx[0], idx[1]])
        d = dict(bulan=np.stack(m).astype('f4')); np.savez_compressed(f, **d)
    d['tahun'] = d['bulan'].sum(0); S['hujan'] = d; return d


# ------------------------------------------------------------------------------ rel, jalan, sungai
def baca_kota():
    o = []
    for fn in ('kota-utara.tsv', 'kota-selatan.tsv'):
        for l in open(f'{DI}/{fn}', encoding='utf8'):
            if l[0] == '#' or not l.strip(): continue
            n, k, lo, la, p, a, t, w = l.rstrip('\n').split('|'); w = (w.split(',') + ['', ''])[:2]
            o.append(dict(n=n, k=k, lon=float(lo), lat=float(la), p=float(p), a=int(a), t=t, milik=w))
    return o


def _baca_jalur():
    kota = {}
    for k in baca_kota(): kota.setdefault(k['k'], (k['lon'], k['lat'])); 
    for k in baca_kota(): kota[k['n']] = (k['lon'], k['lat'])
    o = []
    for l in open(f'{DI}/jalur.txt', encoding='utf8'):
        if l[0] == '#' or not l.strip(): continue
        j, n, th, cat, t = l.rstrip('\n').split('|'); q = []
        for x in t.split(';'):
            x = x.strip()
            if '@' in x: q.append(tuple(map(float, x.split('@')[1].split(','))))
            elif x in kota: q.append(kota[x])
            else: raise SystemExit(f'jalur.txt: tempat tak dikenal "{x}" di {n}')
        t_, b_ = (th.split('-') + ['0'])[:2]; o.append(dict(jenis=j, nama=n, tahun=int(t_ or 0), bulan=int(b_), cat=cat, titik=q))
    return o


def _rute(biaya, a, b):
    """jalur termurah di raster biaya, a dan b dalam piksel tekstur (x, y)"""
    H, W = biaya.shape; L = math.hypot(a[0] - b[0], a[1] - b[1]); m = 14 + .28 * L
    x0, x1 = int(max(0, min(a[0], b[0]) - m)), int(min(W - 1, max(a[0], b[0]) + m)); y0, y1 = int(max(0, min(a[1], b[1]) - m)), int(min(H - 1, max(a[1], b[1]) + m))
    f = 1 if L < 330 else 2; c = biaya[y0:y1 + 1:f, x0:x1 + 1:f]; h, w = c.shape; id_ = np.arange(h * w).reshape(h, w); I, J, V = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        A = (slice(0, h - dy), slice(0, w - dx) if dx >= 0 else slice(1, w)); B = (slice(dy, h), slice(dx, w) if dx >= 0 else slice(0, w - 1))
        I.append(id_[A].ravel()); J.append(id_[B].ravel()); V.append(((c[A] + c[B]) * .5 * math.hypot(dx, dy)).ravel())
    g = coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(h * w, h * w)).tocsr()
    p = lambda q: min(h - 1, max(0, int((q[1] - y0) / f))) * w + min(w - 1, max(0, int((q[0] - x0) / f)))
    s, t = p(a), p(b); _, pr = dijkstra(g, directed=False, indices=s, return_predecessors=True); r = [t]
    while r[-1] != s and pr[r[-1]] >= 0: r.append(pr[r[-1]])
    r = np.array(r[::-1]); q = np.stack([(r % w) * f + x0 + .5 * f, (r // w) * f + y0 + .5 * f], 1).astype(float); q[0] = a; q[-1] = b
    return q


def _licin(q, n):
    for _ in range(n):
        if len(q) > 2: q = np.concatenate([q[:1], (q[:-2] + 2 * q[1:-1] + q[2:]) / 4, q[-1:]])
    return q


def jalur(C):
    J = _baca_jalur(); W, H = C.W, C.H; e = ndi.gaussian_filter(C.e, .8); air = ~C.land1
    NEr = [(s, 1) for r, s in C.shp('ne_10m_railroads') if s.points and C.near(s.bbox)]; NEj = [(s, 1) for r, s in C.shp('ne_10m_roads') if s.points and C.near(s.bbox) and (r['scalerank'] or 9) <= 9 and r['type'] != 'Ferry Route']
    dekat = lambda m: np.array(Image.fromarray(m.astype('u1') * 255).resize((W, H), Image.BOX)) > 20
    rm, jm = C.lines(NEr), C.lines(NEj); r1, j1 = dekat(rm), dekat(jm)
    lereng = ndi.maximum_filter(e, 3) - ndi.minimum_filter(e, 3); dasar = 1.6 + np.minimum(lereng / 45, 16) + np.maximum(e - 3500, 0) / 900
    biaya = dict(rel=np.where(air, 24, np.where(r1, .8, np.where(j1, 1.3 + lereng / 200, dasar))), jalan=np.where(air, 24, np.where(j1, .8, np.where(r1, 1.0, dasar))))
    biaya['karavan'] = biaya['jalan']; biaya['sungai'] = np.where(air, 3, 1 + np.clip((e - ndi.minimum_filter(e, 13)) / 7, 0, 40))
    simpan = f'{C.SRC}/asia-rute.json'; G = json.load(open(simpan)) if os.path.exists(simpan) else {}; baru = 0
    for q in J:
        bi = biaya[q['jenis']]; p = np.stack(C.proj(*np.array(q['titik'], float).T), 1) * W / KM[0]; r = []
        for a, b in zip(p, p[1:]):
            if not ((-40 < a[0] < W + 40 and -40 < a[1] < H + 40) and (-40 < b[0] < W + 40 and -40 < b[1] < H + 40)): continue
            a, b = [np.array([min(W - 1, max(0, t[0])), min(H - 1, max(0, t[1]))]) for t in (a, b)]
            k = hashlib.md5(f"3 {q['jenis']} {a.round(1).tolist()} {b.round(1).tolist()}".encode()).hexdigest()[:16]
            if k not in G: G[k] = _rute(bi, a, b).round(1).tolist(); baru += 1
            r.append(_licin(np.array(G[k]), 2 if q['jenis'] == 'sungai' else 3))
        q['garis'] = r
    if baru: json.dump(G, open(simpan, 'w'))
    print('rute baru', baru, 'jalur', len(J))

    def gambar(isi):
        im = Image.new('L', (2 * W, 2 * H), 0); d = ImageDraw.Draw(im)
        for r, w in isi: d.line([(float(x) * 2, float(y) * 2) for x, y in r], fill=1, width=w)
        return np.array(im) > 0
    daerah = lambda q: np.array(Image.fromarray(_isi(C, W, H, q).astype('u1')).resize((2 * W, 2 * H), 0)) > 0
    # India, Burma barat, dan Jepang: jaringan rel sudah hampir selesai pada 1937, jadi garis Natural Earth dipakai; ruas yang lebih muda (M.REL_BUANG) dan Kashmir dibuang
    india = daerah([(66, 24), (66, 32), (71, 35), (75, 33), (78.5, 31.5), (82, 29), (88.3, 27.2), (92, 27.2), (96.2, 28), (95.4, 26.4), (93.0, 24.0), (92.4, 20.8), (88, 20), (82, 15), (80.5, 5), (76, 7), (72, 17), (68, 22)])
    buang = np.logical_or.reduce([daerah(q) for q in M.REL_BUANG])
    jepang = daerah([(128.8, 32.6), (130.5, 34.4), (133, 36.2), (138, 38.8), (139.4, 42), (141.4, 45.8), (146, 43.6), (142.4, 39), (141.4, 34.8), (136, 33.2), (131, 30.8)])
    rel0 = rm & (india | jepang) & ~buang
    ada = lambda jn, th=1941: [(r, 1) for q in J if q['jenis'] == jn and q['tahun'] <= th for r in q['garis']]      # tahun 0 = sudah ada pada Juli 1937
    railm = rel0 | gambar(ada('rel')); roadm = gambar(ada('jalan')); kar = gambar(ada('karavan')); S['karavan'] = kar; S['awal37'] = (rel0 | gambar(ada('rel', 0)), gambar(ada('jalan', 0)))
    # sungai: lebar 3 = penghalang besar, 2 = sungai utama, 1 = lainnya
    besar = re.compile(r"^(Yangtze|Chang Jiang|Huang|Brahmaputra|Ganges|Irrawaddy|Ayeyarwady|Mekong|Amur|Heilong|Songhua)"); utama = re.compile(r"^(Jinsha|Xi$|Xun|Yu$|Han$|Xiang|Gan$|Yuan$|Min$|Jialing|Huai|Hong$|Chao|Salween|Nu$|Chindwin|Sittong|Indus|Yamuna|Sutlej|Liao|Nen|Ussuri|Argun|Yalu|Tumen|Lancang|Yarlung|Dihang|Kapuas|Barito|Mahakam|Masi|Pahang|Mamberamo|Digul|Sepik|Fly|Cagayan|Hongshui|Wu$|Tarim|Tonle|Godäv|Krishna|Mahäna|Bajang|Kayan|Nakdong|Namhan|Ili|Ile|Luan|Fuchun|Bei|Dong)")
    lbr = [[], [], []]
    for r, s in C.shp('ne_10m_rivers_lake_centerlines'):
        if not s.points or not C.near(s.bbox): continue
        nm, sr = r['name'] or '', r['scalerank'] or 9; w = 3 if besar.match(nm) and sr <= 6 else 2 if utama.match(nm) or sr <= 5 else 1
        lbr[w - 1].append((s, w))
        if re.match(r'^Huang', nm): S.setdefault('huang', []).append((s, 3))
    M1, M2, M3 = (C.lines(x) for x in lbr)
    for q in J:
        if q['jenis'] == 'sungai':
            g = gambar([(r, q['tahun']) for r in q['garis']]); 
            if q['tahun'] >= 2: M2 = M2 | g
            else: M1 = M1 | g
    # Sungai Kuning sesudah tanggul dijebol Juni 1938: alur ke Bohai kering, air lewat Jialu dan Ying ke Huai
    lama = C.lines(S['huang']) & daerah(M.HUANG_LAMA); p = np.stack(C.proj(*np.array(M.BANJIR_1938, float).T), 1) * W / KM[0]; S['sungai41'] = (M1, M2, (M3 & ~lama) | gambar([(p, 3)])); S['huang_lama'] = lama
    S['sungai'] = (M1, M2, M3); S['J'] = J; S['gambar'] = gambar
    return M1 | M2 | M3, roadm | kar, railm, M2 | M3


PETAK = 128           # piksel jalur.webp per petak tambalan


def jalur_tahun(C):
    """Rel yang belum dibuka pada 1937 dan alur Sungai Kuning 1941: petak jalur.webp yang berbeda disimpan berjajar di jalur-<tahun>.webp.
    Kedua berkas memuat petak yang sama, jadi berganti tahun cukup menimpa petaknya. Daftar petaknya masuk ke dunia.json (jalurTahun)."""
    r37, j37 = S['awal37']; sg = lambda t: t[0] | t[1] | t[2]; tumpuk = lambda *m: np.stack([C.dist(q & C.landm) for q in m], -1).astype('u1')
    dasar = tumpuk(C.rivm, C.roadm, C.railm); th = {1937: tumpuk(C.rivm, j37 | S['karavan'], r37), 1941: tumpuk(sg(S['sungai41']), C.roadm, C.railm)}
    P = PETAK; kol, bar = C.W // P, C.H // P; petak = lambda a, i: a[i // kol * P:(i // kol + 1) * P, i % kol * P:(i % kol + 1) * P]
    s = [i for i in range(kol * bar) if any(np.abs(petak(v, i).astype(int) - petak(dasar, i)).max() > 6 for v in th.values())]
    for t, v in th.items():
        a = np.zeros((-(-len(s) // 8) * P, 8 * P, 3), 'u1')
        for k, i in enumerate(s): a[k // 8 * P:(k // 8 + 1) * P, k % 8 * P:(k % 8 + 1) * P] = petak(v, i)
        Image.fromarray(a).save(f'{C.OUT}/jalur-{t}.webp', quality=90, method=6)
    S['jalurTahun'] = dict(petak=P, tahun=sorted(th), s=s); print('petak jalur per tahun', len(s), 'dari', kol * bar)


# ------------------------------------------------------------------------------ pemilik
_P = None
def _pemilik():
    global _P
    if _P is None:
        d = json.load(open(f'{DI}/pemilik.json')); p = {}
        for k, v in d['provinsi'].items():
            a = k.split('/'); a = (a * 2)[:2]
            for c in v.split(): p[c] = a
        _P = (p, d['wilayah'])
    return _P


def pemilik(rec, tahun):
    return _pemilik()[0].get(rec['iso_3166_2'] or '', ('--', '--'))[TAHUN.index(tahun)]


def pemilik_wilayah(C):
    """poligon sejarah di atas provinsi; tiap poligon hanya berlaku di provinsinya"""
    gw, gh, scl = C.gw, C.gh, C.scl; im = Image.new('I', (gw, gh), 0); d = ImageDraw.Draw(im); nama = ['']
    for rec, sh in C.shp('ne_10m_admin_1_states_provinces'):
        if not sh.points or not C.near(sh.bbox): continue
        nama.append(rec['iso_3166_2'] or '')
        for p in C.rings(sh, scl):
            if C.signed_area(p) >= 0: d.polygon([tuple(q) for q in p], fill=len(nama) - 1, outline=len(nama) - 1)
    idx = np.array(im); o = {}
    # poligon sering berhenti tepat di pantai: laut di sekitar provinsi ikut supaya tidak ada sisa warna di tepi
    for y, g in C.own.items():
        a = np.array(g)
        for w in _pemilik()[1][str(y)]:
            if w['prioritas'] >= 3 and y == 1941: continue                   # kantong kecil yang hanya membuat garis depan ramai
            sah = np.array([any(n == p or (p.endswith('-') and n.startswith(p)) for p in w['provinsi']) for n in nama])
            a[_isi(C, gw, gh, [tuple(t) for t in w['titik']]) & sah[idx]] = KODE.index(w['pemilik'])
        o[y] = Image.fromarray(a)
    return o


# ------------------------------------------------------------------------------ lapisan sel
def _garis_sel(C, daftar):
    """semua sel yang disentuh ruas (tersambung 4 arah)"""
    m = np.zeros((C.GH, C.GW), bool)
    for a, b in daftar:
        p, q = [np.array([float(t) for t in C.proj(*z)]) / 10 for z in (a, b)]; n = int(np.hypot(*(q - p)) * 40) + 2; t = np.linspace(0, 1, n)[:, None]; g = np.floor(p * (1 - t) + q * t).astype(int)
        g = g[(g[:, 0] >= 0) & (g[:, 1] >= 0) & (g[:, 0] < C.GW) & (g[:, 1] < C.GH)]; m[g[:, 1], g[:, 0]] = True
    return m


def sel_kota(C, k):
    x, y = [float(t) for t in C.proj(k['lon'], k['lat'])]; return x, y, int(x // 10), int(y // 10)


def lapisan(C):
    L, GW, GH = C.layers, C.GW, C.GH; lf = C.lf; delapan = np.ones((3, 3)); K = baca_kota()
    darat = lf > .42
    # pulau kecil: tiap pulau berluas > 45 km2 dapat paling sedikit satu sel; pulau berkota selalu dapat
    lab, n = ndi.label(C.landm); luas = np.bincount(lab.ravel()); km2 = (KM[0] / (2 * C.W)) ** 2; ys, xs = np.nonzero(C.landm); sel = (ys * GH // (2 * C.H)) * GW + xs * GW // (2 * C.W)
    pas = np.bincount(lab[ys, xs] * 0 + sel, minlength=GW * GH); punya = np.zeros(n + 1, bool); punya[np.unique(lab[ys, xs][darat.ravel()[sel]])] = True
    pilih = {}; il = lab[ys, xs]; m = ~punya[il] & (luas[il] * km2 > 45); kunci, c = np.unique(il[m].astype(np.int64) * GW * GH + sel[m], return_counts=True)
    for k, v in zip(kunci, c):
        i, s = divmod(int(k), GW * GH)
        if v > pilih.get(i, (0, 0))[0]: pilih[i] = (v, s)
    kecil = np.zeros((GH, GW), bool)
    for v, s in pilih.values(): kecil[s // GW, s % GW] = True
    laut = _garis_sel(C, M.LAUT); selat = _garis_sel(C, M.SELAT); darat = (darat | kecil) & ~laut
    for k in K:
        x, y, i, j = sel_kota(C, k)
        if 2 < i < GW - 3 and 2 < j < GH - 3 and not darat[max(0, j - 1):j + 2, max(0, i - 1):i + 2].any() and not laut[j, i]: darat[j, i] = True; kecil[j, i] = True
    # danau: yang tidak tersambung ke laut dan < 60 sel boleh diseberangi (lambat), seperti Dongting, Poyang, Tai, Tonle Sap, Toba
    air = ~(darat | selat); wl, kw = ndi.label(air, structure=delapan); ws = np.bincount(wl.ravel()); tepi = set(np.unique(np.concatenate([wl[0], wl[-1], wl[:, 0], wl[:, -1]]))); lautan = np.argmax(ws[1:]) + 1
    danau = np.zeros_like(air)
    for i in range(1, kw + 1):
        if i != lautan and ws[i] < 60 and i not in tepi: danau |= wl == i
    asin = C.cellmean((~C.landm & ~(np.array(C.lakes) > 0)).astype('f4')) > .3; ld, kd = ndi.label(danau)      # teluk yang mulutnya sempit tetap laut
    for i in range(1, kd + 1):
        if asin[ld == i].mean() > .6 and (ld == i).sum() > 5: yy, xx = np.nonzero(ld == i); lo, la = C.unproj(xx.mean() * 10., yy.mean() * 10.); print('teluk tertutup jadi laut', round(float(lo), 2), round(float(la), 2), len(yy)); danau[ld == i] = False
    danau &= ~laut; jenis = np.where(darat, 1, 0); jenis[selat | danau] = 2
    walk = jenis > 0; lb, k2 = ndi.label(walk, structure=delapan); uk = np.bincount(lb.ravel()); berkota = np.zeros(k2 + 1, bool)
    for k in K:
        x, y, i, j = sel_kota(C, k)
        if 0 <= i < GW and 0 <= j < GH: berkota[np.unique(lb[max(0, j - 1):j + 2, max(0, i - 1):i + 2])] = True
    jenis[walk & (uk[lb] < 4) & ~berkota[lb]] = 3
    # medan
    e = C.e; hi, lo = ndi.maximum_filter(e, 5), ndi.minimum_filter(e, 5); g = C.cellmean(hi - lo) / 900; t = C.cellmean(e) / np.maximum(C.cellmean((e > 0).astype('f4')), .05)
    lon, lat = C.unproj((np.mgrid[0:GH, 0:GW][1] + .5) * 10., (np.mgrid[0:GH, 0:GW][0] + .5) * 10.); S['lonlat'] = (lon, lat)
    sumbu = _garis_sel(C, [(a, b) for r in M.GUNUNG_SUMBU for a, b in zip(r, r[1:])]); dekat = ndi.distance_transform_edt(~sumbu)
    puncak = (dekat < 9) & (C.cellmean(hi) > 5450) & (g > .7) & (t > 4150); puncak = ndi.binary_closing(puncak, structure=delapan, iterations=2) & (jenis == 1) & (g > .5)
    puncak &= ~ndi.binary_dilation(_garis_sel(C, [(a, b) for r in M.CELAH for a, b in zip(r, r[1:])]), structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    lp, kp = ndi.label(puncak, structure=delapan); up = np.bincount(lp.ravel()); puncak &= up[lp] >= 6
    # lembah buntu yang terkepung puncak ikut tertutup
    buka, kb = ndi.label((jenis == 1) & ~puncak | (jenis == 2)); ub = np.bincount(buka.ravel()); asli, ka = ndi.label((jenis == 1) | (jenis == 2)); puncak |= (jenis == 1) & ~puncak & (ub[buka] < 12) & (np.bincount(asli.ravel())[asli] > 500)
    jenis[puncak] = 3; S['puncak'] = puncak
    L['jenis'] = jenis.astype('u1')
    L['gunung'] = np.clip(np.maximum(g, np.clip((t - 3600) / 2600, 0, .75)) * 255, 0, 255).astype('u1')
    M1, M2, M3 = S['sungai']; ada = lambda m, w: np.clip(C.cellmean((m & C.landm).astype('f4')) * 10.67 / w, 0, 1.1)
    air_ = lambda a, b, c: np.clip(np.maximum.reduce([ada(a, 1) * 64, ada(b, 2) * 150, ada(c, 3) * 255]), 0, 255).astype('u1')
    L['sungai'] = air_(M1, M2, M3)
    # jalan karavan hanya setengah nilai
    jln = lambda m: np.maximum(np.clip(C.cellmean((m & ~S['karavan']).astype('f4')) * 255 * 9, 0, 255), np.clip(C.cellmean(S['karavan'].astype('f4')) * 255 * 9, 0, 255) * .45).astype('u1')
    L['jalan'] = jln(C.roadm)
    # hujan dan sawah
    hj = _hujan(C); B = hj['bulan']; puncak3 = np.max([(B[i] + B[(i + 1) % 12] + B[(i + 2) % 12]) / 3 for i in range(12)], 0)
    L['sawah'] = np.clip(C.cellmean(S['sawah_t']) * 255, 0, 255).astype('u1')
    L['hujan'] = np.clip(puncak3 / 450 * 255, 0, 255).astype('u1')
    d = np.zeros((GH, GW), 'i4')
    for i, (n_, q) in enumerate(M.MUSON): d[_isi(C, GW, GH, q)] = i + 1
    idx = ndi.distance_transform_edt(d == 0, return_distances=False, return_indices=True); d = d[idx[0], idx[1]]; L['muson'] = d.astype('u1')
    L['tinggi'] = np.clip(t / 25, 0, 255).astype('u1')
    # beban medan yang belum tercermin di gunung, hutan, dan sungai: gurun tanpa air, dataran tinggi tipis udara, rimba basah, rawa
    hut = L['hutan'] / 255.; kr = L['kering'] / 255.; th = hj['tahun']; ber = np.maximum.reduce([
        _halus(-th, -230, -70) * (.35 + .5 * kr), _halus(t, 3300, 5000) * .7, _halus(hut, .45, .85) * _halus(th, 1700, 2600) * .55 * _halus(-np.abs(lat), -29, -22),
        _halus(hut, .4, .8) * _halus(-t, -28, -6) * _halus(th, 1900, 2500) * .85])
    ber[jenis == 0] = 0; bbn = lambda jl, rl: np.clip(ber * (1 - .6 * np.maximum(jl, rl) / 255.) * 255, 0, 255).astype('u1'); L['berat'] = bbn(L['jalan'], L['rel'])
    # tambal: nilai lapisan yang berbeda pada tahun tertentu (rel dan jalan yang belum ada pada 1937, alur Sungai Kuning 1941)
    r37 = np.clip(C.cellmean(S['awal37'][0].astype('f4')) * 255 * 9, 0, 255).astype('u1'); j37 = jln(S['awal37'][1]); S['rel37'], S['jalan37'] = r37, j37; S['tambal'] = {}
    for th_, nm, v in ((1937, 'rel', r37), (1937, 'jalan', j37), (1937, 'berat', bbn(j37, r37)), (1941, 'sungai', air_(*S['sungai41']))):
        q = (v != L[nm]) & (jenis > 0); S['tambal'].setdefault(str(th_), {})[nm] = dict(s=np.nonzero(q.ravel())[0].tolist(), v=v[q].tolist())
    print('tambal', {t: {k: len(v['s']) for k, v in d_.items()} for t, d_ in S['tambal'].items()})
    for n_ in ('gunung', 'hutan', 'kering', 'jalan', 'rel', 'sungai', 'sawah', 'hujan', 'muson', 'tinggi'): L[n_][jenis == 0] = 0      # laut kosong: berkas lebih kecil
    # bercak pemilik kecil yang menempel pada tetangga asing ikut tetangga terbanyak, kecuali kantong yang sah
    kg = np.zeros((GH, GW), bool)
    for lo_, la_ in M.KANTONG + M.KANTONG_GERILYA: x, y = [int(float(v) // 10) for v in C.proj(lo_, la_)]; kg[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
    for y in TAHUN:
        a = L[f'o{y}']; ln_ = jenis > 0
        for k in np.unique(a[ln_]):
            lb_, n_ = ndi.label((a == k) & ln_)
            for i_, ko in enumerate(ndi.find_objects(lb_), 1):
                ko = tuple(slice(max(0, s.start - 1), s.stop + 1) for s in ko); m = lb_[ko] == i_
                if m.sum() >= 15: continue
                t_ = ndi.binary_dilation(m) & ~m & ln_[ko]; ttg = np.bincount(a[ko][t_], minlength=len(KODE)) if t_.any() else None
                if ttg is None or m.sum() > 2 * t_.sum() + 4: continue                                                # pulau, atau daerah pesisir yang hampir tidak bersentuhan
                yy, xx = np.nonzero(m); lo, la = C.unproj((xx.mean() + ko[1].start + .5) * 10., (yy.mean() + ko[0].start + .5) * 10.); sah = (kg[ko] & m).any(); g_ = int(ttg.argmax())
                for a_, b_, k_ in M.BERCAK_JADI:
                    if abs(a_ - lo) < .4 and abs(b_ - la) < .4 and ttg[KODE.index(k_)]: g_ = KODE.index(k_)
                print('bercak', y, KODE[k], int(m.sum()), 'sel', round(float(lo), 2), round(float(la), 2), 'tetap' if sah else '-> ' + KODE[g_])
                if not sah: a[ko][m] = g_; L[f'i{y}'][ko][m] = 255
    # sel tunggal salah warna ikut tetangganya
    dr = jenis > 0
    for y in TAHUN:
        a = L[f'o{y}']; pad = np.pad(a, 1, mode='edge'); pd = np.pad(dr, 1); nb = np.stack([pad[1 + dy:1 + dy + GH, 1 + dx:1 + dx + GW] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))]); nd = np.stack([pd[1 + dy:1 + dy + GH, 1 + dx:1 + dx + GW] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))])
        sama = ((nb == a) & nd).sum(0); cnt = nd.sum(0); s = dr & (sama == 0) & (cnt >= 3); hs = np.sort(np.where(nd, nb, 255), 0)[1]; a[s & (hs < 255)] = hs[s & (hs < 255)]; print('sel tunggal dihaluskan', y, int(s.sum()))
    for k in K:                                                              # wilayah yang lebih kecil dari satu sel
        if k['n'] in M.PAKSA:
            _, _, i, q = sel_kota(C, k); L['jenis'][q, i] = jenis[q, i] = 1
            for y in TAHUN: L[f'o{y}'][q, i] = KODE.index(M.PAKSA[k['n']]); L[f'i{y}'][q, i] = 255
    print('sel darat', int((jenis == 1).sum()), 'selat dan danau', int((jenis == 2).sum()), 'pulau statis', int(((jenis == 3) & ~puncak).sum()), 'puncak', int(puncak.sum()))
    # periksa: selat laut memutus, selat sempit menyambung
    w = (jenis == 1) | (jenis == 2); lb, _ = ndi.label(w, structure=delapan)
    def di(p):
        x, y = [float(v) / 10 for v in C.proj(*p)]; yy, xx = np.nonzero(w[max(0, int(y) - 4):int(y) + 5, max(0, int(x) - 4):int(x) + 5]); yy = yy + max(0, int(y) - 4); xx = xx + max(0, int(x) - 4); q = np.argmin((xx + .5 - x) ** 2 + (yy + .5 - y) ** 2); return lb[yy[q], xx[q]]
    S['uji'] = [f'BOCOR {n}' for n, a, b in M.PISAH if di(a) == di(b)] + [f'PUTUS {n}' for n, a, b in M.SAMBUNG if di(a) != di(b)]; print('uji selat:', S['uji'] or 'lulus')


# ------------------------------------------------------------------------------ kota dan isi dunia.json
TARGET = 650
def kota(C):
    L = C.layers; j = L['jenis']; GW, GH = C.GW, C.GH; K = []
    for k in baca_kota():
        x, y, cx, cy = sel_kota(C, k)
        if 25 < x < KM[0] - 25 and 25 < y < KM[1] - 25: K.append(dict(k, x=x, y=y, cx=cx, cy=cy))
    # yang wajib (arti >= 1 atau ibu kota) selalu ikut; sisanya dipilih yang besar dan yang mengisi daerah kosong
    wajib = lambda k: k['a'] > 1 or k['t'] or k['p'] >= 175
    ikut = [k for k in K if wajib(k)]; sisa = [k for k in K if not wajib(k)]
    while sisa:                                                              # tidak ada kota terdaftar yang lebih dari 250 km dari kota yang tampil
        P = np.array([(k['x'], k['y']) for k in ikut]); v = [np.hypot(*(P - (k['x'], k['y'])).T).min() for k in sisa]; i = int(np.argmax(v))
        if v[i] < 250: break
        ikut.append(sisa.pop(i))
    print('kota wajib dan pengisi', len(ikut))
    rapat = [(w, _isi(C, GW, GH, q)) for w, q in M.RAPAT]; bobot = lambda k: (1.75 if k['a'] else 1) * next((w for w, r in rapat if r[k['cy'], k['cx']]), 1)
    while sisa and len(ikut) < TARGET:
        P = np.array([(k['x'], k['y']) for k in ikut]); v = [min(110, np.hypot(*(P - (k['x'], k['y'])).T).min()) * (1 + .30 * math.log10(max(1, k['p']))) * bobot(k) for k in sisa]; ikut.append(sisa.pop(int(np.argmax(v))))
    print('kota terdaftar', len(K), 'dipakai', len(ikut), 'dibuang', [k['n'] for k in sisa])
    ikut.sort(key=lambda k: -(k['p'] + 300 * k['a'] + (4000 if k['t'] else 0))); dipakai = {}; salah = []; o = []
    for k in ikut:
        best = None
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                X, Y = k['cx'] + dx, k['cy'] + dy
                if not (1 <= X < GW - 1 and 1 <= Y < GH - 1) or j[Y, X] not in (1, 2) or Y * GW + X in dipakai: continue
                v = math.hypot(X + .5 - k['x'] / 10, Y + .5 - k['y'] / 10) + (.35 if j[Y, X] == 2 else 0) + sum(1.6 for q, y in zip(k['milik'], TAHUN) if q and KODE[L[f'o{y}'][Y, X]] != q)
                if best is None or v < best[0]: best = (v, Y * GW + X)
        if best is None: salah.append(k['n'] + ' tanpa sel'); continue
        s = best[1]; dipakai[s] = 1
        for q, y in zip(k['milik'], TAHUN):
            if q and KODE[L[f'o{y}'].flat[s]] != q: salah.append(f"{k['n']} {y} {KODE[L[f'o{y}'].flat[s]]} bukan {q}")
        # p: dua kali penduduk masa itu, supaya sebanding dengan angka peta Eropa (penduduk modern)
        d = dict(n=k['n'], x=round(k['x'], 1), y=round(k['y'], 1), p=max(4, int(round(k['p'] * 2))), c=int('I' in k['t']), s=s, a=k['a'])
        if k['k'] != k['n']: d['k'] = k['k']
        o.append(d)
    print('kota salah pemilik:', salah or 'tidak ada'); S['kota'] = o; S['salah'] = salah
    hj = _hujan(C)['bulan']; dm = L['muson']; darat = np.isin(j, (1, 2)); muson = []
    for i, (n, _) in enumerate(M.MUSON):
        q = (dm == i + 1) & darat; b = hj[:, q].mean(1); muson.append(dict(n=n, mm=[int(round(float(v))) for v in b], basah=[round(float(v), 2) for v in b / b.max()], bulan=[int(x) + 1 for x in range(12) if b[x] > max(50, min(200, .45 * b.max()))]))
    S['muson'] = muson
    def sel_dari(lon, lat):
        x, y, cx, cy = sel_kota(C, dict(lon=lon, lat=lat)); b = None
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                X, Y = cx + dx, cy + dy
                if 1 <= X < GW - 1 and 1 <= Y < GH - 1 and j[Y, X] in (1, 2):
                    v = math.hypot(dx, dy)
                    if b is None or v < b[0]: b = (v, Y * GW + X)
        return b and b[1]
    sumber = []
    for l in open(f'{DI}/sumber.tsv', encoding='utf8'):
        if l[0] == '#' or not l.strip(): continue
        n, jn, lo, la, sk, th = l.rstrip('\n').split('|'); s = sel_dari(float(lo), float(la))
        if s: sumber.append(dict(jenis=jn, n=n, s=s, skala=float(sk), **({'buka': int(th)} if th else {})))
    baru = []; tanpa = {}
    for q in S['J']:
        if q['jenis'] in ('rel', 'jalan') and q['tahun'] >= 1937:
            m = S['gambar']([(r, 1) for r in q['garis']]); c = (C.cellmean(m.astype('f4')) > .02) & (S[q['jenis'] + '37'] == 0) & (j > 0); baru.append(dict(jenis=q['jenis'], n=q['nama'], buka=q['tahun'], **({'bulan': q['bulan']} if q['bulan'] else {}), s=np.nonzero(c.ravel())[0].tolist()))
    bj = _garis_sel(C, list(zip(M.BANJIR_1938, M.BANJIR_1938[1:]))); bj = ndi.binary_dilation(bj) & (j == 1)
    S['banjir'] = bj
    # garis alur lama dan baru dalam km, untuk digambar di atas tekstur sungai
    from shapely.geometry import LineString, Polygon
    from shapely.ops import linemerge, unary_union
    kot = Polygon([tuple(float(v) for v in C.proj(*q)) for q in M.HUANG_LAMA]); ga = unary_union([LineString(r) for s, _ in S['huang'] for r in C.rings(s, 1)]).intersection(kot)
    ga = linemerge(ga) if ga.geom_type == 'MultiLineString' else ga; hl = [[[round(a, 1), round(b, 1)] for a, b in g.simplify(1.0).coords] for g in getattr(ga, 'geoms', [ga]) if g.length > 20]
    hb = [[round(float(v), 1) for v in C.proj(*q)] for q in M.BANJIR_1938]
    ex = dict(tahun=list(TAHUN), awal={'1937': '1937-07-07', '1941': '1941-12-08'}, elevMaks=3200, skalaPenduduk=2,
              ibu={'1937': dict(JP='Tokyo', CN='Nanking', CP="Yan'an", MZ='Hsinking', MJ='Jabsar', SU='Khabarovsk', MN='Ulan Bator', UK='Delhi', US='Manila', NL='Batavia', IC='Hanoi', TH='Bangkok', PT='Dili', TB='Lhasa', NP='Kathmandu', BT='Punakha', XJ='Tihwa', GX='Kweilin', YN='Kunming', SX='Taiyuan', MA='Sining', SC='Chengtu', AF='Kabul'),
                   '1941': dict(JP='Tokyo', CN='Chungking', CP="Yan'an", MZ='Hsinking', MJ='Kalgan', NJ='Nanking', SU='Khabarovsk', MN='Ulan Bator', UK='Delhi', US='Manila', NL='Batavia', IC='Hanoi', TH='Bangkok', PT='Dili', TB='Lhasa', NP='Kathmandu', BT='Punakha', XJ='Tihwa', YN='Kunming', SX='Kihsien', MA='Sining', SC='Kangting', AF='Kabul')},
              jalurTahun=S['jalurTahun'], muson=muson, sumber=sumber, jalurBaru=baru, tambal=S['tambal'], banjir1938=np.nonzero(bj.ravel())[0].tolist(), huang1938=dict(lama=hl, baru=hb), keterangan=dict(
                  jenis='0 laut, 1 darat, 2 selat sempit/danau (lambat), 3 tidak bisa dimasuki: pulau mungil dan puncak Himalaya-Karakoram', sawah='dataran sawah 0..255; saat basah tank terikat tanggul', hujan='rata-rata tiga bulan terbasah, 255 = 450 mm/bulan',
                  muson='nomor daerah hujan mulai 1, lihat daftar muson; basah[bulan] 0..1 dikali lapisan hujan = kebasahan bulan itu', tinggi='elevasi rata-rata / 25 m', berat='beban medan 0..255 untuk gurun, dataran tinggi, rimba basah, dan rawa; usul laju *= 1 - 0,6*berat/255',
                  rel='keadaan Desember 1941; jalurBaru = ruas yang dibuka sesudah 7 Juli 1937 (buka = tahun, bulan bila diketahui), s hanya sel yang belum punya rel atau jalan lama',
                  tambal='tambal[tahun][lapisan] = {s: sel, v: nilai}: timpakan ke lapisan sebelum memulai tahun itu; 1937 mencabut rel dan jalan yang belum ada, 1941 memindahkan Sungai Kuning', banjir1938='sel daratan yang tergenang sejak Juni 1938 sampai Maret 1947; pada awal 1941 menjadi penghalang, pada awal 1937 belum ada', sungai='alur sebelum Juni 1938; alur Sungai Kuning 1941 ada di tambal', huang1938='garis dalam km: lama = alur ke Teluk Bohai yang kering 1938-1947, baru = alur banjir ke Sungai Huai; jalur.webp menggambar alur lama', jalurTahun='s = petak jalur.webp (petak piksel, urut baris) yang diganti menurut tahun; isinya berjajar 8 per baris di jalur-1937.webp dan jalur-1941.webp', kota='p = 2 x ribu jiwa sekitar 1938; a = arti militer 0..3; k = nama kini bila berbeda; c = ibu kota atau pusat pemerintahan'))
    miss = [v for d in ex['ibu'].values() for v in d.values() if v not in {k['n'] for k in o}]; print('ibu kota hilang:', miss or 'tidak ada')
    return o, ex


# ------------------------------------------------------------------------------ gambar pemeriksaan
WARNA = dict(zip(KODE, [(90, 90, 90), (196, 52, 52), (72, 120, 200), (232, 70, 150), (230, 160, 70), (238, 210, 90), (214, 150, 150), (130, 40, 40), (160, 120, 70), (222, 140, 160), (90, 170, 150), (244, 140, 40), (130, 110, 200), (180, 190, 90), (60, 150, 90), (150, 190, 120), (200, 90, 60), (240, 200, 60), (110, 150, 145), (70, 180, 210), (130, 90, 190), (90, 210, 200), (40, 130, 70), (125, 165, 240), (150, 150, 110)]))
def lihat(C):
    D = C.arg.lihat; os.makedirs(D, exist_ok=True); L = C.layers; j = L['jenis']; GW, GH = C.GW, C.GH; pal = np.array([WARNA[k] for k in KODE], 'f4')
    dasar = {n: Image.fromarray(np.stack([v] * 3, -1) if n not in ('muson', 'jenis') else (np.random.RandomState(4).randint(50, 255, (64, 3)).astype('u1')[v] if n == 'muson' else np.array([(20, 34, 52), (150, 150, 130), (90, 200, 230), (240, 80, 60)], 'u1')[v])) for n, v in L.items() if n[1:] not in ('1937', '1941')}
    for n, im in dasar.items(): im.resize((GW * 2, GH * 2), 0).save(f'{D}/sel-{n}.png')
    rl = np.array(Image.fromarray(np.clip(C.rel, 0, 255).astype('u1'))).astype('f4') / 128
    for y in TAHUN:
        c = pal[L[f'o{y}']]; c[j == 0] = (26, 44, 60); c = np.array(Image.fromarray(c.astype('u1')).resize((GW * 4, GH * 4), 0)).astype('f4')
        r4 = np.array(Image.fromarray(rl).resize((GW * 4, GH * 4), Image.BOX)); m = np.array(Image.fromarray(C.landm.astype('u1') * 255).resize((GW * 4, GH * 4), Image.BOX)) / 255.; c = c * (1 + (r4[..., None] - 1) * .6); c = c * (.55 + .45 * m[..., None])
        im = Image.fromarray(np.clip(c, 0, 255).astype('u1')); d = ImageDraw.Draw(im)
        for k in S['kota']:
            X, Y = k['x'] * .4, k['y'] * .4; d.ellipse([X - 2, Y - 2, X + 2, Y + 2], fill=(255, 255, 255) if k['a'] < 3 else (255, 240, 60), outline=(0, 0, 0))
            d.text((X + 4, Y - 6), k['n'], fill=(255, 255, 255), stroke_width=1, stroke_fill=(0, 0, 0))
        im.save(f'{D}/pemilik-{y}.png'); im.resize((GW * 2, GH * 2), Image.LANCZOS).save(f'{D}/pemilik-{y}-kecil.png')
    # tiruan peta: medan, sungai, rel, jalan pada resolusi tekstur
    f = S['hutan_t'][..., None]; a = C.arid[..., None]; sw = S['sawah_t'][..., None]; el = C.elev8[..., None] / 255
    c = np.ones(rl.shape + (3,), 'f4') * (168, 172, 128); c = c * (1 - f) + np.array((62, 104, 66)) * f; c = c * (1 - .85 * a) + np.array((214, 190, 142)) * .85 * a; c = c * (1 - .55 * sw) + np.array((136, 190, 120)) * .55 * sw; t = _halus(el, .85, 1.0); c = c * (1 - .45 * t) + np.array((186, 176, 166)) * .45 * t
    c *= np.clip(rl, .2, 1.8)[..., None]; q = lambda m, w: np.clip(np.array(Image.fromarray(m.astype('f4')).resize((C.W, C.H), Image.BOX)) * w, 0, 1)[..., None]
    for m, w, col in ((C.rivm & C.landm, 1.6, (70, 130, 170)), (C.roadm & C.landm, .9, (240, 226, 190)), (C.railm & C.landm, 1.6, (40, 30, 30))): z = q(m, w); c = c * (1 - z) + np.array(col) * z
    c[~C.land1] = (34, 62, 84); Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(f'{D}/medan.png')

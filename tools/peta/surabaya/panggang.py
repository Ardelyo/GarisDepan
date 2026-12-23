"""Peta Surabaya 1945: vektor.json + tempat.txt -> public/peta/surabaya/. Tidak butuh pindaian.

    python3 tools/peta/surabaya/panggang.py [--keluar public/peta/surabaya] [--lihat folder]

Satuan peta 10 m, 1400 x 1600, (0,0) di barat laut; sel 100 m, 140 x 160. Isi dunia.json diterangkan di kunci `keterangan`.
Yang berasal dari lembar: pantai, kolam, kali, rel, jalan, kawasan, gedung, tambak dan pematangnya, batas sawah.
Yang diisi pola tetap (bukan data): rumah dan gang di dalam blok, galengan di dalam sawah, tajuk pohon.
"""
import argparse, gzip, json, os
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi

DI = os.path.dirname(os.path.abspath(__file__)); AKAR = os.path.abspath(f'{DI}/../../..')
LEB, TIN, SEL = 1400, 1600, 10; GW, GH = LEB // SEL, TIN // SEL; TW, TH = 3584, 4096; S = TW / LEB; N = GW * GH
J = 4096 / TW      # mesin membaca jarak di pantai.webp dan jalur.webp dalam km[0] / 4096 satuan, berapa pun lebar teksturnya
E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))

def baca_tempat():
    o = dict(kota=[], kampung=[], air=[], jembatan=[], gerbang=[], milik=[], jalan={}); u = lambda t: [((float(a) - 45.5) * 100, (89 - float(b)) * 100) for a, b in (q.split() for q in t.split(','))]
    for b in open(f'{DI}/tempat.txt', encoding='utf8'):
        b = b.strip()
        if not b or b[0] == '#': continue
        f = [q.strip() for q in b.split('|')]
        if f[0] == 'jalan': o['jalan'].setdefault(f[1], []).append((f[2], u(f[3]) if len(f) > 3 else None))
        elif f[0] in o: o[f[0]].append((f[1:], u(f[2] if f[0] != 'milik' else f[3])))
        else: o['kota'].append((f, u(f[3])))
    return o

# ---------------------------------------------------------------- gambar
class Kanvas:
    def __init__(s, k=1): s.k = S * k; s.m = np.zeros((int(TH * k), int(TW * k)), 'u1')
    def q(s, p): return np.round((np.asarray(p, float) * s.k - .5) * 16).astype('i4')
    def isi(s, L, v=255):
        """L: daftar [luar, lubang, ...]. Tiap bidang digambar di potongannya sendiri supaya lubangnya tidak menghapus tetangganya."""
        for g in L:
            r = [s.q(p) for p in g]; a = np.maximum(r[0].min(0) // 16 - 2, 0); b = r[0].max(0) // 16 + 3; z = np.zeros_like(s.m[a[1]:b[1], a[0]:b[0]])
            if not z.size: continue
            cv2.fillPoly(z, [(p - a * 16).astype('i4') for p in r], int(v), cv2.LINE_AA, 4); np.maximum(s.m[a[1]:b[1], a[0]:b[0]], z, out=s.m[a[1]:b[1], a[0]:b[0]])
        return s
    def garis(s, L, w, v=255):
        """w dalam satuan; di bawah satu piksel warnanya yang menipis"""
        t = w * s.k; n = max(1, int(round(t))); z = np.zeros_like(s.m)
        for p in L: cv2.polylines(z, [s.q(p)], False, int(v * min(1, t)), n, cv2.LINE_AA, 4)
        np.maximum(s.m, z, out=s.m); return s
    def kali(s, L):
        for f in L:
            p, l = np.asarray(f['p'], float), np.asarray(f['l'], float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.linspace(0, d[-1], int(d[-1] * 2) + 2); l = ndi.gaussian_filter1d(np.interp(t, d, l), 10, mode='nearest')      # lebarnya berubah mulus
            for x, y, r in zip(np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1]), l): cv2.circle(s.m, tuple(s.q((x, y)).tolist()), max(8, int(round(r * s.k / 2 * 16))), 255, -1, cv2.LINE_AA, 4)
        return s
    @property
    def f(s): return s.m.astype('f4') / 255

def siku(p):
    """Tapak gedung dilacak dari raster sehingga membulat: yang kecil dikembalikan ke persegi yang luasnya sama, yang besar ke sudut-sudut pokoknya."""
    q = np.asarray(p, 'f4'); luas = cv2.contourArea(q); (x, y), (w, h), a = cv2.minAreaRect(q)
    if luas < 45 and w * h < luas * 2.1: k = np.sqrt(max(luas, 1.4) / max(w * h, .1)); return cv2.boxPoints(((x, y), (w * k, h * k), a)).tolist()
    r = cv2.approxPolyDP(q[:, None], .75, True)[:, 0]; return (r if len(r) > 2 else q).tolist()

def bantalan(L, jarak, lebar, tebal):
    """garis-garis pendek melintang, berjarak tetap sepanjang alur: bantalan rel, tiang viaduk"""
    K = Kanvas(); o = []
    for p in L:
        p = np.asarray(p, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.arange(jarak / 2, d[-1], jarak); a, b = (np.c_[np.interp(t + e, d, p[:, 0]), np.interp(t + e, d, p[:, 1])] for e in (-.6, .6)); h = b - a; h = np.c_[-h[:, 1], h[:, 0]] / np.maximum(np.hypot(*h.T), 1e-6)[:, None] * lebar / 2; o += [((x - w).tolist(), (x + w).tolist()) for x, w in zip((a + b) / 2, h)]
    return K.garis(o, tebal).f

def acak(*k):
    """bilangan tetap 0..1 dari bilangan bulat"""
    h = np.zeros(np.broadcast(*k).shape, 'u4')
    with np.errstate(over='ignore'):
        for a in k: h = (h ^ (np.asarray(a).astype('i8') & 0xffffffff).astype('u4')) * np.uint32(2654435761); h ^= h >> np.uint32(15)
        h = h * np.uint32(2246822519); h ^= h >> np.uint32(13)
    return h.astype('f4') / 4294967296
def riak(h, w, s, benih):
    r = np.random.default_rng(benih).random((int(h / s) + 3, int(w / s) + 3), 'f4'); return cv2.resize(r, (w, h), interpolation=cv2.INTER_CUBIC) - .5

def halus(p, s=2.2):
    """garis lebih mulus tanpa memindahkan ujungnya; hanya untuk gambar, lapisan sel memakai garis aslinya"""
    p = np.asarray(p, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    if d[-1] < 6: return p
    t = np.linspace(0, d[-1], int(d[-1]) + 2); q = np.c_[np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])]; n = len(t); w = np.minimum(np.arange(n), np.arange(n)[::-1]) / (2 * s); w = np.clip(w, 0, 1)[:, None]
    return q * (1 - w) + ndi.gaussian_filter1d(q, s, axis=0, mode='nearest') * w

def rapikan(K, tetap):
    """Jalan kecil dilacak mesin dari lembar: buang simpul mungil dan ranting buntu yang terlalu pendek untuk sebuah jalan. `tetap` = garis yang tidak dibuang."""
    K = [np.asarray(p, float) for p in K]; panjang = lambda p: np.hypot(*np.diff(p, axis=0).T).sum()
    for _ in range(12):
        m = Kanvas().garis(tetap, 2.0).garis(K, .8).m > 90; n, lab, st, _ = cv2.connectedComponentsWithStats((~m).astype('u1'), connectivity=4); kecil = np.nonzero(st[1:, 4] < 46 * S * S)[0] + 1; buang = set()
        mungil = np.zeros(n, 'u1'); mungil[kecil] = 1; luas = cv2.dilate(mungil[lab], E(9)) > 0
        # sisi terpanjang dari tiap simpul mungil dilepas dulu, satu per simpul
        tepi = {}
        for i, p in enumerate(K):
            q = np.round(np.concatenate([np.linspace(a, b, max(2, int(np.hypot(*(b - a)) * 2))) for a, b in zip(p, p[1:])]) * S).astype(int); q = q[(q >= 5).all(1) & (q[:, 0] < TW - 5) & (q[:, 1] < TH - 5)]; q = q[luas[q[:, 1], q[:, 0]]] if len(q) else q
            if len(q) < 3: continue
            for z in {int(lab[y + dy, x + dx]) for x, y in q[::3] for dx, dy in ((5, 0), (-5, 0), (0, 5), (0, -5))}:
                if z and st[z, 4] < 46 * S * S and (z not in tepi or panjang(K[tepi[z]]) < panjang(p)): tepi[z] = i
        buang |= set(tepi.values()); ujung = {}
        for i, p in enumerate(K):
            for e in (p[0], p[-1]): ujung.setdefault(tuple(np.round(e, 1)), []).append(i)
        dasar = Kanvas().garis(tetap, 3.4).m > 127
        for i, p in enumerate(K):
            mati = [len(ujung[tuple(np.round(e, 1))]) < 2 and not dasar[min(TH - 1, max(0, int(e[1] * S))), min(TW - 1, max(0, int(e[0] * S)))] for e in (p[0], p[-1])]
            if (any(mati) and panjang(p) < 9) or (all(mati) and panjang(p) < 16): buang.add(i)
        if not buang: break
        K = [p for i, p in enumerate(K) if i not in buang]
    return [halus(p, 1.5) for p in K]

def rumah(m, sudut, baris, muka, sela, kosong_=.10, lengkung=0):
    """Isi blok dengan deret rumah: tiap blok punya arah dan titik mulai sendiri, mengikuti jalan di tepinya. Mengembalikan terang rumah, 0 = gang. lengkung: simpangan baris, satuan; kampung lama tidak berderet lurus."""
    n, lab, st, pus = cv2.connectedComponentsWithStats((m > .5).astype('u1'), connectivity=4); y, x = np.nonzero(lab); b = lab[y, x]
    c, s = np.bincount(b, np.cos(sudut[y, x]), n), np.bincount(b, np.sin(sudut[y, x]), n); a = (np.arctan2(s, c) / 4).astype('f4')[b]; ca, sa = np.cos(a), np.sin(a)
    X, Y = (x - pus[b, 0].astype('f4')) / S, (y - pus[b, 1].astype('f4')) / S; u, v = X * ca + Y * sa, -X * sa + Y * ca
    if lengkung: u = u + riak(*m.shape, 40, 31)[y, x] * lengkung * 2; v = v + riak(*m.shape, 40, 32)[y, x] * lengkung * 2 + riak(*m.shape, 13, 33)[y, x] * lengkung * .45
    r = np.floor(v / baris); fv = v / baris - r; lebar = muka * (.75 + .6 * acak(b, r, 3)); g = u + acak(b, r, 1) * 40; k = np.floor(g / lebar); fu = g / lebar - k
    punggung = np.where(fv < .5, 0, 1); t = .72 + .5 * acak(b, r * 2 + punggung, k, 7); tepi = np.minimum(np.minimum(fu, 1 - fu) * lebar, np.minimum(fv, 1 - fv) * baris) * S; isi_ = np.clip((tepi - sela * S * .5) * 1.1 + .5, 0, 1)
    kosong = acak(b, r * 2 + punggung, k, 11) < kosong_; o = np.zeros(m.shape, 'f4'); o[y, x] = np.where(kosong, 0, t * isi_); return o

def utama(keluar, lihat):
    V = json.load(open(f'{DI}/vektor.json', encoding='utf8')); P = baca_tempat(); L = lambda *j: [f['p'] for f in V['garis'] if f['j'] in j]; os.makedirs(keluar, exist_ok=True)
    kali = [f for f in V['garis'] if f['j'] == 'kali']; selokan = L('selokan'); besar = L('kota', 'jalan')
    # ------------------------------------------------------------ pantai: jarak bertanda dari tepi air
    d = Kanvas(2); [cv2.fillPoly(d.m, [d.q(p)], 255, 8, 4) for p in V['darat']]; [cv2.fillPoly(d.m, [d.q(p)], 0, 8, 4) for p in V['air']]; d.garis(V['tanggul'], 1.3); kering2 = d.m > 127
    sel_darat = cv2.resize(kering2.astype('f4'), (GW, GH), interpolation=cv2.INTER_AREA)      # sebelum kali dilubangi: kali bisa dilintasi, laut tidak
    k2 = Kanvas(2).kali(kali).m > 127; tanah = kering2 & ~k2
    jr = (cv2.distanceTransform(tanah.astype('u1'), cv2.DIST_L2, 5) - cv2.distanceTransform((~tanah).astype('u1'), cv2.DIST_L2, 5)) / 2; jr = cv2.resize(jr, (TW, TH), interpolation=cv2.INTER_AREA); del k2
    darat = cv2.resize(tanah.astype('f4'), (TW, TH), interpolation=cv2.INTER_AREA)
    # ------------------------------------------------------------ bidang
    padat, kebun, tambak, sawah, petak, gedung = [Kanvas().isi([[p] for p in V[q]] if q == 'gedung' else V[q]).f for q in ('padat', 'kebun', 'tambak', 'sawah', 'petak', 'gedung')]
    atap = Kanvas().isi([[siku(p)] for p in V['gedung']]).f
    pusat, vila = (cv2.GaussianBlur(Kanvas().isi([[p] for p in V[q]]).f, (0, 0), 3) for q in ('pusat', 'vila')); padat *= darat; sawah *= darat; tambak *= darat; kebun *= darat
    landas = Kanvas(); [landas.garis([f['p']], f['l'][0]) for f in V['garis'] if f['j'] == 'landas']; landas = landas.f
    besar_ = [halus(p) for p in besar]; kecil_ = rapikan(V['kecil'], besar_)
    j_besar, j_kecil, setapak = Kanvas().garis(besar_, 2.15).f, Kanvas().garis(kecil_, 1.15).f, Kanvas().garis(V['setapak'], .85).f; rel, trem = Kanvas().garis(L('rel'), 1.5).f, Kanvas().garis(L('trem'), .5).f
    pematang = np.maximum(Kanvas().garis(V['pematang'], .8).f, (1 - petak)) * tambak; jalan = np.maximum(j_besar, j_kecil); bebas = 1 - np.clip(np.maximum(cv2.dilate(jalan, E(3)), cv2.dilate(rel, E(5))), 0, 1)
    # arah jalan terdekat, dikali empat supaya jalan melintang dan membujur dianggap searah
    cs, sn, ad = (np.zeros((TH // 4, TW // 4), 'f4') for _ in range(3))
    for p in besar + V['kecil']:
        q = np.asarray(p) * S / 4
        for a, b in zip(q, q[1:]): t = 4 * np.arctan2(*(b - a)[::-1]); z = tuple(np.round(a).astype(int).tolist()), tuple(np.round(b).astype(int).tolist()); [cv2.line(o, *z, float(w), 1) for o, w in ((cs, np.cos(t)), (sn, np.sin(t)), (ad, 1))]
    cs, sn = (cv2.resize(cv2.GaussianBlur(o, (0, 0), 6), (TW, TH)) for o in (cs, sn)); sudut = np.arctan2(sn, cs); del cs, sn
    # ------------------------------------------------------------ relief: terang gelap yang dibaca semua tema (128 = datar)
    T = np.ones((TH, TW), 'f4'); T += riak(TH, TW, 90, 1) * .10 + riak(TH, TW, 22, 2) * .07
    #   sawah: petak-petak berundak yang barisnya melengkung pelan, tiap petak sedikit lain terangnya
    y, x = np.nonzero(sawah > .02); wx, wy = (riak(TH, TW, 230, b)[y, x] * 46 for b in (5, 6)); u, v = x / S * .94 + y / S * .34 + wx, -x / S * .34 + y / S * .94 + wy; r = np.floor(v / 5.4); fv = v / 5.4 - r; w = 9 + 7 * acak(r, 21); g = u + acak(r, 22) * 60; k = np.floor(g / w); fu = g / w - k
    g_ = np.clip(1.15 - np.minimum(np.minimum(fu, 1 - fu) * w, np.minimum(fv, 1 - fv) * 5.4) * S, 0, 1); q = .86 + .13 * acak(r, k, 23) + .20 * g_; T[y, x] += (q - T[y, x]) * sawah[y, x]
    #   tambak: air gelap, pematang terang
    q = .60 + riak(TH, TW, 60, 8) * .16; q += (1.22 - q) * pematang; T += (q - T) * tambak
    #   kampung hijau: rumah kecil berderet melengkung dengan pohon di selanya. Bukan hutan: atapnya yang harus terbaca lebih dulu daripada tajuknya
    kg = rumah(np.where(kebun > .5, 1 - np.clip(np.maximum(jalan, setapak * 1.2), 0, 1), 0) * (atap < .5), sudut, 4.4, 1.9, .62, .30, 3.2)
    q = .97 + riak(TH, TW, 6, 9) * .16 + riak(TH, TW, 18, 10) * .12; q = np.where(kg > 0, .84 - .34 * kg, q); q += (1.24 - q) * np.clip(setapak, 0, 1) * .8; T += (q - T) * kebun
    #   blok terbangun
    blok = padat * bebas * (atap < .5); kp = rumah(blok * (pusat < .5) * (vila < .5), sudut, 4.6, 1.75, .42); pt = rumah(blok * (pusat >= .5), sudut, 6.4, 3.1, .40); vl = rumah(blok * (vila >= .5) * (pusat < .5), sudut, 5.4, 2.9, 1.15)
    q = np.where(kp > 0, .92 - .30 * kp, .92); a = (pusat < .5) & (vila < .5); T = np.where(a, T + (q - T) * padat, T)
    q = np.where(pt > 0, .84 - .38 * pt, .84); T = np.where(pusat >= .5, T + (q - T) * padat, T); q = np.where(vl > 0, .98 - .30 * vl, .98) + riak(TH, TW, 6, 12) * .16; T = np.where((vila >= .5) & (pusat < .5), T + (q - T) * padat, T)
    #   gedung di lembar: atap gelap dengan bayangan di tenggaranya
    by = cv2.warpAffine(atap, np.float32([[1, 0, 1.2], [0, 1, 1.2]]), (TW, TH)); T += (.62 - T) * by * .55; T += (.40 - T) * atap
    T += (1.42 - T) * landas * .9; T += (1.40 - T) * j_kecil * .95; T += (1.62 - T) * j_besar; T += (.46 - T) * trem * .5
    #   rel: sepasang batang di atas bantalan, bukan garis penuh
    T += (.96 - T) * Kanvas().garis(L('rel'), 3.0).f * .8; T += (.60 - T) * bantalan(L('rel'), 1.15, 2.6, .5) * .9; T += (.42 - T) * Kanvas().garis(L('rel'), .7).f
    #   viaduk: tembok gelap berpinggir terang, dan jembatan sebagai palang terang di atas kali
    vd = [f['p'] for f in V['garis'] if f['n'].startswith('Viaduk')]; T += (.50 - T) * Kanvas().garis([np.asarray(p) + (.5, 1.3) for p in vd], 3.4).f * .8; T += (1.5 - T) * Kanvas().garis(vd, 3.2).f; T += (.30 - T) * Kanvas().garis(vd, 2.0).f; T += (.80 - T) * bantalan(vd, 1.6, 1.5, .5)
    jem = []; tk = [(np.asarray(f['p']), f['n']) for f in V['garis'] if f['j'] in ('kali', 'selokan')]
    for (n, _, j, y_), ((X, Y),) in P['jembatan']:
        z = min(((np.hypot(*(a + (b - a) * t - (X, Y))), a + (b - a) * t, b - a, m) for p, m in tk for a, b in zip(p, p[1:]) for t in [np.clip(((X, Y) - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1)]), key=lambda c: c[0]); f = next(f for f in V['garis'] if f['n'] == z[3])
        i = int(np.hypot(*(np.asarray(f['p']) - z[1]).T).argmin()); l = f['l'][i] if 'l' in f else 1.2; h = np.array([-z[2][1], z[2][0]]) / np.hypot(*z[2]) * (l / 2 + 1.6); jem.append(dict(n=n, x=round(float(z[1][0]), 1), y=round(float(z[1][1]), 1), j=j, kali=z[3], arah=round(float(np.degrees(np.arctan2(h[1], h[0]))), 1), l=round(float(l), 1), geser=round(float(z[0]), 1), yakin=int(y_ != '?'), garis=[(z[1] - h).tolist(), (z[1] + h).tolist()]))
    jb = Kanvas().garis([q['garis'] for q in jem], 2.4).f; T += (1.7 - T) * jb; z = Kanvas().garis([q['garis'] for q in jem], 2.0).f; jr = np.where(z > 0, np.maximum(jr, (z - .5) * 2.4), jr)      # jembatan adalah darat sempit di atas kali
    #   air: datar, dengan tepi dermaga
    T = 1 + (T - 1) * 1.2 * np.clip(np.maximum(darat, jb), 0, 1); relief = np.clip(T * 128, 0, 255).astype('u1')
    # ------------------------------------------------------------ jalur: 255 - 25 x jarak (satuan) ke kali, jalan utama, rel; habis di 10,2 satuan, setengah ukuran lembar lain
    def jauh(K):
        a = np.full((TH, TW), 255, 'u1')
        for p in K: cv2.polylines(a, [np.round((np.asarray(p) * S - .5) * 16).astype('i4')], False, 0, 1, 8, 4)
        return cv2.resize(np.clip(255 - 25 / S * cv2.distanceTransform(a, cv2.DIST_L2, 5), 0, 255), (TW // 2, TH // 2), interpolation=cv2.INTER_AREA).astype('u1')
    jalur = np.dstack([jauh([f['p'] for f in kali] + selokan), jauh(besar_), jauh(L('rel'))])
    # ------------------------------------------------------------ lapisan sel
    sl = lambda a: cv2.resize(a, (GW, GH), interpolation=cv2.INTER_AREA); u8 = lambda a: np.clip(np.round(a), 0, 255).astype('u1')
    jenis = (sel_darat >= .5).astype('u1'); lab, n = ndi.label(jenis); jenis = (lab == np.bincount(lab.ravel())[1:].argmax() + 1).astype('u1')
    def lewat(K, sampai=1.0):
        """bagian sel yang dilewati garis: 1 bila panjangnya di sel itu setengah sel atau lebih"""
        o = np.zeros((GH, GW), 'f4')
        for p in K:
            p = np.asarray(p) / SEL; q = [np.zeros((0, 3))]
            for a, b in zip(p, p[1:]): m = max(2, int(np.hypot(*(b - a)) * 40)); t = np.linspace(0, 1, m, endpoint=False)[:, None]; q.append(np.c_[np.floor(a + (b - a) * t), np.full(m, np.hypot(*(b - a)) / m)])
            q = np.concatenate(q); m = np.nonzero((np.abs(np.diff(q[:, :2], axis=0)) > 0).all(1))[0]; q = np.r_[q, np.c_[q[m + 1, 0], q[m, 1], np.full(len(m), .12)]]      # lewat sudut: sisipkan satu sel supaya alurnya bersambung sisi
            ok = (q[:, :2] >= 0).all(1) & (q[:, 0] < GW) & (q[:, 1] < GH); x, y = q[ok, :2].astype(int).T; np.add.at(o, (y, x), q[ok, 2])
        return np.clip(o * 2, 0, sampai)
    KUAT = {'Kali Mas': 1, 'Kali Mas hilir': 1, 'Kali Surabaya': 1, 'Kanal Wonokromo': .9, 'Kali Pegirian': .62}; sungai = np.zeros((GH, GW), 'f4')
    for f in kali: z = lewat([f['p']]); sungai = np.maximum(sungai, np.where(z > 0, np.maximum(z, .3), 0) * KUAT.get(f['n'], .5))      # sel yang hanya tersentuh tetap berkali: alurnya tidak boleh putus
    sungai = np.maximum(sungai, lewat(selokan) * .16)
    for q in jem:
        i, j = int(q['y'] // SEL), int(q['x'] // SEL); sungai[i, j] = min(sungai[i, j], .22)
    j_, r_ = np.maximum(lewat(besar), lewat(V['kecil']) * .5), lewat(L('rel')); bangunan = sl(padat * np.where(pusat >= .5, 1, np.where(vila >= .5, .42, .70)) + (1 - padat) * gedung * .8)
    tb, sw, kb = sl(tambak), sl(sawah), sl(kebun); terbuka = np.clip(1 - tb - sw - kb - sl(padat), 0, 1) * (np.arange(GW)[None] < 62) * (np.arange(GH)[:, None] > 78)
    berat = np.clip(tb * .86 + sw * .40 + sl(padat * np.where(pusat >= .5, .30, .22)), 0, 1) * (1 - .55 * j_); jalan_ = j_ * (1 - .0 * tb)
    lapis = {'jenis': jenis, 'gunung': jenis * 0, 'hutan': u8(kb * 76) * jenis, 'jalan': u8(jalan_ * 255) * jenis, 'rel': u8(r_ * 255) * jenis, 'sungai': u8(sungai * 255) * jenis, 'kering': u8(terbuka * 255) * jenis, 'berat': u8(berat * 255) * jenis, 'bangunan': u8(bangunan * 255) * jenis, 'tambak': u8(tb * 255) * jenis, 'sawah': u8(sw * 255) * jenis}
    for (tgl, nama, _), pol in P['milik']:
        m = np.zeros((GH * 8, GW * 8), 'u1'); cv2.fillPoly(m, [np.round(np.asarray(pol) * .8 * 16).astype('i4')], 1, 8, 4); m = (sl(m.astype('f4')) >= .5) & (jenis > 0)
        for _ in range(3):      # satu sel atau kantong yang terpisah ikut tetangganya
            for a in (m, ~m & (jenis > 0)): lab, n = ndi.label(a); s = np.bincount(lab.ravel(), minlength=n + 1); s[0] = 0; kecil = (lab > 0) & (lab != s.argmax()); m = np.where(kecil, ~m, m)
            nb = sum(ndi.shift(m.astype('i4'), q, order=0) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))); nd = sum(ndi.shift((jenis > 0).astype('i4'), q, order=0) for q in ((0, 1), (0, -1), (1, 0), (-1, 0))); m = np.where((jenis > 0) & (nd > 1) & (nb == 0), False, np.where((jenis > 0) & (nd > 1) & (nb == nd), True, m))
        lapis[f'o{tgl}'] = np.where(jenis > 0, np.where(m, 2, 1), 0).astype('u1'); lapis[f'i{tgl}'] = (jenis * 255).astype('u1')
    lapis['o1945'], lapis['i1945'] = lapis['o1110'], lapis['i1110']
    open(f'{keluar}/sel.dat', 'wb').write(gzip.compress(b''.join(a.astype('u1').tobytes() for a in lapis.values()), 9, mtime=0))
    # ------------------------------------------------------------ dunia.json
    BERAT_P = {5: 1200, 4: 520, 3: 260, 2: 120, 1: 60}; kota = []; dipakai = {}
    for (p, j, n, _, y_), ((X, Y),) in P['kota']:
        x, y = int(X // SEL), int(Y // SEL); ok = [(np.hypot(x + dx + .5 - X / SEL, y + dy + .5 - Y / SEL) if dx or dy else 0, y + dy, x + dx) for dx in range(-2, 3) for dy in range(-2, 3) if 0 < x + dx < GW - 1 and 0 < y + dy < GH - 1 and jenis[y + dy, x + dx] == 1 and (y + dy) * GW + x + dx not in dipakai]; assert ok, n; _, i, k = min(ok); dipakai[i * GW + k] = n
        kota.append(dict(n=n, x=round(X, 1), y=round(Y, 1), p=BERAT_P[int(p)], c=int(lapis['o1110'][i, k]), s=i * GW + k, en=n, penting=int(p), jenis=j, yakin=int(y_ != '?')))
        if j != 'jembatan' and jr[int(Y * S), int(X * S)] < 2: print('di air:', n)
        if (i, k) != (y, x): print('digeser ke sel tetangga:', n)
    kota.sort(key=lambda k: -k['penting'])
    for q in jem: q.pop('garis'); q['s'] = int(q['y'] // SEL) * GW + int(q['x'] // SEL)
    def gerbang(n, arah, j, X, Y):
        v = lapis['rel' if j == 'rel' else 'jalan']; o = [(np.hypot(x + .5 - X / SEL, y + .5 - Y / SEL) - 5 * (v[y, x] > 100), y * GW + x) for y in range(1, GH - 1) for x in range(1, GW - 1) if jenis[y, x] == 1 and (x == 1 if arah == 'barat' else y == GH - 2)]; return dict(n=n, x=round(X, 1), y=round(Y, 1), arah=arah, jenis=j, s=min(o)[1])
    meta = dict(km=[LEB, TIN], sel=SEL, gw=GW, gh=GH, tex=[TW, TH], lapisan=list(lapis), negara=['--', 'ID', 'IN'], kota=kota,
        nama=[dict(n=f[0], x=round(q[0][0], 1), y=round(q[0][1], 1), j='kampung') for f, q in P['kampung']] + [dict(n=f[0], x=round(q[0][0], 1), y=round(q[0][1], 1), j='air', u=int(f[2])) for f, q in P['air']],
        jembatan=jem, gerbang=[gerbang(f[0], f[2], f[3], *q[0]) for f, q in P['gerbang']],
        keterangan=dict(satuan='1 satuan = 10 m, 1 sel = 100 m; (0,0) = timur 845.500 utara 489.000 kisi N.E.I. Southern Zone', milik='o1110 dan i1110 = 10 November 1945 pagi, o1115 dan i1115 = 15 November 1945; o1945 = salinan 10 November untuk skenario.tahun 1945; 1 Republik, 2 Inggris-India',
            bangunan='0..255 rapatnya bangunan: pusat 255, kampung 180, vila 107', tambak='0..255 bagian sel berupa tambak', sawah='0..255 bagian sel berupa sawah', berat='beban gerak: tambak, sawah, kawasan rapat; berkurang di jalan', kota='penting 1..5; yakin 0 = letaknya dugaan; p hanya untuk urutan label',
            tekstur='kota.webp (tambahan): R bangunan, G air tambak, B sawah. Empat tekstur lain sama maknanya dengan peta Eropa', sumber='Army Map Service, Soerabaja 54/XL-D & 55/XL-C, 1:50.000, edisi AMS 4, 1945; garis kuasa dari Kirby, The War against Japan V, hlm. 334-335'))
    json.dump(meta, open(f'{keluar}/dunia.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    # ------------------------------------------------------------ rupa.json: hanya untuk gambar, tidak dibaca mesin
    bul = lambda p, k=1: [round(float(v), k) for q in p for v in q]; jd = {}
    for f in V['garis']:
        if f['n'] not in P['jalan']: continue
        for n, k in P['jalan'][f['n']]:
            p = halus(f['p'], 5).astype('f4')
            if k: a, b = np.min(k, 0), np.max(k, 0); p = p[((p >= a) & (p <= b)).all(1)]
            assert n not in jd, n; jd[n] = bul(cv2.approxPolyDP(p[:, None], .5, False)[:, 0])
    assert len(jd) == sum(map(len, P['jalan'].values())), {n for l in P['jalan'].values() for n, _ in l} - set(jd)
    rupa = dict(nama=meta['nama'], jembatan=[{k: q[k] for k in ('n', 'x', 'y', 'j', 'arah', 'l', 'yakin')} for q in jem], gerbang=[{k: q[k] for k in ('n', 'x', 'y', 'arah', 'jenis')} for q in meta['gerbang']], jalan=[dict(n=n, p=p) for n, p in jd.items()], kali=[dict(n=f['n'].replace(' hilir', ''), p=bul(cv2.approxPolyDP(halus(f['p'], 5).astype('f4')[:, None], .6, False)[:, 0])) for f in kali if f['n'] in ('Kali Mas hilir', 'Kali Mas', 'Kali Surabaya', 'Kanal Wonokromo', 'Kali Pegirian')],
        raya=[bul(cv2.approxPolyDP(np.asarray(p, 'f4')[:, None], .6, False)[:, 0]) for p in besar_], kota={k['n']: [k['penting'], k['jenis']] for k in kota})
    json.dump(rupa, open(f'{keluar}/rupa.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    # ------------------------------------------------------------ tekstur
    simpan = lambda n, a, **k: Image.fromarray(a).save(f'{keluar}/{n}.webp', method=6, **k)
    pantai = np.clip(128 + 8 * J * jr, 0, 255).astype('u1'); kecil = lambda a, w, h: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    lahan = np.dstack([np.zeros((TH // 4, TW // 4), 'f4'), kecil(kebun, TW // 4, TH // 4) * 76, cv2.resize(cv2.GaussianBlur(terbuka.astype('f4'), (0, 0), 1.2), (TW // 4, TH // 4), interpolation=cv2.INTER_CUBIC) * 150])
    rapat = padat * np.where(pusat >= .5, .82, np.where(vila >= .5, .36, .62)); rapat = np.maximum(np.maximum(rapat, atap), kebun * .20); rapat *= 1 - .75 * jalan
    simpan('pantai', pantai, quality=82); simpan('relief', relief, quality=60); simpan('jalur', jalur, quality=90); simpan('lahan', np.clip(lahan, 0, 255).astype('u1'), quality=70)
    simpan('kota', np.dstack([kecil(a, TW // 2, TH // 2) * 255 for a in (rapat, tambak * (1 - pematang), sawah)]).clip(0, 255).astype('u1'), quality=48)
    uk = {f: os.path.getsize(f'{keluar}/{f}') // 1024 for f in sorted(os.listdir(keluar))}; print(uk, 'jumlah', sum(uk.values()), 'kB; geser jembatan maks', max(q['geser'] for q in jem), 'satuan; sel darat', int(jenis.sum()), 'milik IN', {k: int((v == 2).sum()) for k, v in lapis.items() if k[0] == 'o'})
    if lihat:
        os.makedirs(lihat, exist_ok=True); cv2.imwrite(f'{lihat}/relief.png', relief); cv2.imwrite(f'{lihat}/pantai.png', pantai)
        for k, v in lapis.items(): cv2.imwrite(f'{lihat}/sel_{k}.png', cv2.resize(v * (120 if k == 'jenis' or k[0] == 'o' else 1), (GW * 6, GH * 6), interpolation=cv2.INTER_NEAREST))

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--keluar', default=f'{AKAR}/public/peta/surabaya'); p.add_argument('--lihat'); p = p.parse_args(); utama(p.keluar, p.lihat)

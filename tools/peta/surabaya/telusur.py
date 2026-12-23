#!/usr/bin/env python3
"""Digitasi peta Surabaya 1945: pindaian lembar AMS Soerabaja -> vektor.json (fakta peta, tanpa satu pun piksel pindaiannya).

Pakai:  python3 -I tools/peta/surabaya/telusur.py <ams.jpg> [--lihat <folder>]

Pindaiannya tidak disimpan di repo. Ambil dari Perry-Castañeda Library Map Collection, University of Texas (lembar Soerabaja,
Java and Madura 1:50.000, AMS edisi 4, 1945), 4129 x 4960 piksel. panggang.py tidak memerlukannya: cukup vektor.json.

Tahap: ikat ke kisi 1 km -> luruskan ke 3,90625 m per piksel -> buang kisi merah, angka ungu, dan huruf hitam ->
tempelkan garis tangan (jejak.txt) ke garis di lembar -> pisahkan kawasan -> jaringan jalan kecil -> poligon.
"""
import argparse, json, os, sys
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from scipy import ndimage as ndi
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
import kisi

DI = os.path.dirname(os.path.abspath(__file__))
M, T = 3.90625, .35                     # meter per piksel; pinggir di luar bingkai, km
PX = 1000 / M                           # piksel per km = 256
W, H = int(round((14 + 2 * T) * PX)), int(round((16 + 2 * T) * PX))
def px(e, n): return (np.asarray(e, float) - 45.5 + T) * PX, (89 + T - np.asarray(n, float)) * PX
def satuan(p): p = np.asarray(p, float); return np.round((p / PX - T) * 100, 1)        # piksel -> satuan peta

def luruskan(a, K):
    X, Y = np.meshgrid((np.arange(W) + .5) * M, (np.arange(H) + .5) * M); x, y = kisi.ke_piksel(K, (845.5 - T) * 1000 + X, (489 + T) * 1000 - Y)
    return cv2.remap(a, x.astype('f4'), y.astype('f4'), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

lebar = {}                                          # lebar kali yang dibaca tangan, meter
def baca_jejak(berkas):
    o = []
    for b in open(berkas, encoding='utf8'):
        b = b.strip()
        if not b or b[0] == '#': continue
        j, n, t = (q.strip() for q in b.split('|')); j, _, l = j.partition(':'); lebar[n] = float(l or 0); o.append((j.lstrip('='), n, np.array([[float(v) for v in q.split()] for q in t.split(',')]), j[0] == '='))
    return o

def saluran(im):
    B, G, R = (im[..., i].astype('i4') for i in range(3)); return B, G, R

def ongkos(im):
    """gambar ongkos per jenis garis, dan setengah lebar sungai dalam piksel"""
    B, G, R = saluran(cv2.GaussianBlur(im, (0, 0), .8)); K3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    air = ((B - R > 22) & (G - R > 6)); hitam = (np.maximum(np.maximum(R, G), B) < 135) & (np.abs(R - B) < 40)
    air2 = cv2.morphologyEx((air | (hitam & (cv2.blur(air.astype('f4'), (7, 7)) > .4))).astype('u1'), cv2.MORPH_CLOSE, K3)
    da = cv2.distanceTransform(air2, cv2.DIST_L2, 5)
    rel = cv2.morphologyEx(hitam.astype('u1'), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); dr = cv2.distanceTransform(rel, cv2.DIST_L2, 5)
    merah = cv2.morphologyEx(((R - G > 38) & (R - B > 30)).astype('u1'), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); dm = cv2.distanceTransform(merah, cv2.DIST_L2, 5)
    g = np.minimum(G, B).astype('f4'); biru = cv2.GaussianBlur(np.where((B - R > 20) & (R < 135), 1, 0).astype('f4'), (0, 0), 1)
    return {'kali': 1 / (.25 + np.minimum(da, 7)) , 'selokan': 1 / (.12 + np.clip(biru * 2, 0, 1) + .25 * np.minimum(da, 2)), 'rel': 1 / (.15 + np.minimum(dr, 4)), 'trem': 1 / (.15 + np.minimum(dr, 3)),
            'jalan': 1 / (.2 + np.minimum(dm, 3)), 'kota': 1 / (.08 + np.clip((g - 165) / 60, 0, 1) ** 1.5)}, da

def tempel(C, a, b, lebar, lurus=.3):
    """jalan termurah dari a ke b di gambar ongkos, dengan pita selebar `lebar` piksel di sekitar garis lurusnya"""
    x0, y0 = np.floor(np.minimum(a, b)).astype(int) - lebar - 2; x1, y1 = np.ceil(np.maximum(a, b)).astype(int) + lebar + 3
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1); c = C[y0:y1, x0:x1].astype('f8'); h, w = c.shape
    yy, xx = np.mgrid[0:h, 0:w]; d = b - a; L = max(1e-6, np.hypot(*d)); u = np.clip(((xx + x0 - a[0]) * d[0] + (yy + y0 - a[1]) * d[1]) / L / L, 0, 1)
    j = np.hypot(xx + x0 - a[0] - u * d[0], yy + y0 - a[1] - u * d[1]); c = c + .02 + lurus * (j / lebar) ** 2 + np.where(j > lebar, 1e3, 0)
    n = np.arange(h * w).reshape(h, w); I, J, V = [], [], []
    for dy, dx, q in ((0, 1, 1), (1, 0, 1), (1, 1, 1.41421), (1, -1, 1.41421), (1, 2, 2.236), (2, 1, 2.236), (1, -2, 2.236), (2, -1, 2.236)):
        s0 = slice(0, h - dy); t0 = slice(dy, h); s1 = slice(max(0, -dx), w - max(0, dx)); t1 = slice(max(0, dx), w - max(0, -dx))
        I.append(n[s0, s1].ravel()); J.append(n[t0, t1].ravel()); V.append(((c[s0, s1] + c[t0, t1]) * .5 * q).ravel())
    G = csr_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), (h * w, h * w)); A = n[min(h - 1, max(0, int(round(a[1])) - y0)), min(w - 1, max(0, int(round(a[0])) - x0))]; Z = n[min(h - 1, max(0, int(round(b[1])) - y0)), min(w - 1, max(0, int(round(b[0])) - x0))]
    _, P = dijkstra(G, directed=False, indices=A, return_predecessors=True); o = [Z]
    while o[-1] != A and P[o[-1]] >= 0: o.append(P[o[-1]])
    o = np.array(o[::-1]); return np.stack([o % w + x0, o // w + y0], 1).astype(float)

def lekat(C, p, r):
    """geser titik penuntun ke tempat termurah di sekitarnya"""
    x, y = int(round(p[0])), int(round(p[1])); x0, y0 = max(0, x - r), max(0, y - r); c = C[y0:y + r + 1, x0:x + r + 1]
    if not c.size: return p
    yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]]; q = c * (1 + .04 * np.hypot(xx + x0 - x, yy + y0 - y)); k = np.unravel_index(q.argmin(), q.shape); return np.array([k[1] + x0, k[0] + y0], float)

def rapikan(p, s):
    """haluskan menurut panjang lalu sederhanakan"""
    if len(p) < 4: return p
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; n = max(4, int(d[-1])); t = np.linspace(0, d[-1], n); q = np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1)
    if s: z = ndi.gaussian_filter1d(q, s, axis=0, mode='nearest'); z[0], z[-1] = q[0], q[-1]; q = z
    return q

def garis(C, da, jejak):
    o = []
    for j, n, t, apa in jejak:
        q = np.stack(px(t[:, 0], t[:, 1]), 1)
        if apa and j in ('rel', 'kali'): q = rapikan(q, 14)
        if apa or j not in C: o.append(dict(j=j, n=n, p=q, **({'l': np.full(len(q), lebar[n] / M)} if lebar.get(n) else {}))); continue
        r, leb = {'kali': (6, 26), 'selokan': (6, 16), 'rel': (7, 14), 'trem': (6, 12), 'jalan': (6, 14), 'kota': (6, 12)}[j]
        q = [lekat(C[j], a, r) for a in q]; s = [tempel(C[j], a, b, leb) for a, b in zip(q, q[1:])]; p = np.concatenate([s[0]] + [k[1:] for k in s[1:]])
        p = rapikan(p, {'kali': 5, 'rel': 6, 'kota': 6, 'jalan': 5, 'trem': 5}.get(j, 3)); f = dict(j=j, n=n, p=p)
        if j == 'kali':
            l = ndi.map_coordinates(da, [p[:, 1].clip(0, H - 1), p[:, 0].clip(0, W - 1)], order=1); f['l'] = ndi.gaussian_filter1d(ndi.median_filter(l, 31, mode='nearest'), 8, mode='nearest') * 2
            if lebar.get(n): f['l'][:] = lebar[n] / M
            else: f['l'] = np.maximum(f['l'], {'Kali Pegirian': 16}.get(n, 24) / M)
        o.append(f)
    return o

def sederhana(f, e=.6):
    p = f['p']; k = cv2.approxPolyDP((p * 16).astype('i4').reshape(-1, 1, 2), e * 16, False).reshape(-1, 2) / 16; g = dict(j=f['j'], n=f['n'], p=satuan(k).tolist())
    if 'l' in f: i = [int(np.hypot(*(p - q).T).argmin()) for q in k]; g['l'] = [round(float(f['l'][q]) * M / 10, 1) for q in i]      # lebar dalam satuan
    return g

# ---------------------------------------------------------------- membersihkan lembar
def bersihkan(im):
    """Buang kisi merah (letaknya diketahui), angka kotak ungu, dan huruf hitam; pikselnya diisi dari piksel sah terdekat."""
    B, G, R = saluran(im); kisi_ = np.zeros((H, W), bool)
    for e in range(45, 61):
        x = px(e, 0)[0]; w = 5.5 if e % 5 == 0 else 2.6; a, b = int(round(x - w)), int(round(x + w)) + 1
        if b > 0: kisi_[:, max(0, a):b] = 1
    for n in range(73, 90): y = px(0, n)[1]; w = 5.5 if n % 5 == 0 else 2.6; kisi_[int(round(y - w)):int(round(y + w)) + 1] = 1
    ungu = (B - G > 9) & (R - G > -9) & (B - R > -8) & (R < 212) & (R > 80); hitam = (np.maximum(np.maximum(R, G), B) < 128) & (np.maximum(np.maximum(R, G), B) - np.minimum(np.minimum(R, G), B) < 34)
    buang = (kisi_ & (R - G > 18)) | cv2.morphologyEx(ungu.astype('u1'), cv2.MORPH_OPEN, np.ones((2, 2), 'u1')).astype(bool) | cv2.dilate(hitam.astype('u1'), np.ones((3, 3), 'u1')).astype(bool)
    i = ndi.distance_transform_edt(buang, return_distances=False, return_indices=True); return im[i[0], i[1]], buang

def kawasan(im, bersih):
    """0 lahan kering, 1 permukiman padat (merah), 2 kampung dan kebun (hijau), 3 kolam (biru penuh), 4 sawah (biru bergaris)"""
    B, G, R = saluran(cv2.GaussianBlur(bersih, (0, 0), 1)); f = lambda m, r: cv2.blur(m.astype('f4'), (r, r))
    merah = f((R - G > 26) & (R - B > 18), 11); hijau = f((G - R > 14) & (G - B > 8), 11); biru = f(np.clip(B - R, -10, 60), 17); hj2 = f((G - R > 14) & (G - B > 8), 5)
    k = np.zeros((H, W), 'u1'); k[biru > 7] = 4; k[biru > 30] = 3; k[(hijau > .5) | (hj2 > .8)] = 2; k[merah > .62] = 1; return k

# ---------------------------------------------------------------- jaringan jalan kecil
def tipiskan(m):
    """rangka satu piksel (Zhang-Suen)"""
    a = np.pad(m.astype('u1'), 1)
    while True:
        n = 0
        for s in (0, 1):
            P = [np.roll(a, q, (0, 1)) for q in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]     # utara lalu searah jarum jam
            B_ = sum(p.astype('i1') for p in P); A = sum(((P[i] == 0) & (P[(i + 1) % 8] == 1)).astype('i1') for i in range(8))
            u, t, b, k = P[0], P[2], P[4], P[6]; c = ((u * t * b == 0) & (t * b * k == 0)) if s == 0 else ((u * t * k == 0) & (u * b * k == 0))
            h = (a == 1) & (B_ >= 2) & (B_ <= 6) & (A == 1) & c; n += int(h.sum()); a[h] = 0
        if not n: return a[1:-1, 1:-1]

def ruas(sk):
    """pecah rangka menjadi ruas antar simpang: daftar (titik piksel, ujung bebas di awal, ujung bebas di akhir)"""
    P = np.pad(sk, 1).astype('u1'); K = np.ones((3, 3), 'u1'); K[1, 1] = 0; d = cv2.filter2D(P, -1, K, borderType=cv2.BORDER_CONSTANT) * P
    simpang = cv2.dilate(((d > 2) & (P > 0)).astype('u1'), np.ones((3, 3), 'u1')) & P; tepi = P & (1 - simpang); o = []
    n, lab = cv2.connectedComponents(tepi, connectivity=8); ls, ps = ndi.label(simpang, structure=np.ones((3, 3))); pus = np.array(ndi.center_of_mass(simpang, ls, range(1, ps + 1))).reshape(-1, 2)
    kotak = ndi.find_objects(lab)
    for i, kt in enumerate(kotak):
        if kt is None: continue
        ys, xs = np.nonzero(lab[kt] == i + 1); T_ = {(y + kt[0].start, x + kt[1].start) for y, x in zip(ys, xs)}
        tet = lambda q: [(q[0] + a, q[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (q[0] + a, q[1] + b) in T_]
        mulai = next((q for q in T_ if len(tet(q)) <= 1), next(iter(T_))); jalur = [mulai]; T_.discard(mulai)
        while True:
            t = tet(jalur[-1]); 
            if not t: break
            t.sort(key=lambda q: abs(q[0] - jalur[-1][0]) + abs(q[1] - jalur[-1][1])); jalur.append(t[0]); T_.discard(t[0])
        def simpul(q):
            z = ls[q[0] - 1:q[0] + 2, q[1] - 1:q[1] + 2]; z = z[z > 0]; return int(z[0]) if z.size else 0
        a, b = simpul(jalur[0]), simpul(jalur[-1]); p = ([tuple(pus[a - 1])] if a else []) + jalur + ([tuple(pus[b - 1])] if b else [])
        o.append((np.array(p)[:, ::-1] - 1.0, a, b))
    return o

def celah(g, x0, y0, x1, y1):
    """Kuat tanda jalan: terang di tengah dan garis tepi gelap di KEDUA sisinya, dirata-ratakan sepanjang arahnya supaya huruf dan titik arsir tidak ikut."""
    a = g[y0:y1, x0:x1]; o = np.full(a.shape, -99, 'f4'); ya = np.zeros(a.shape, 'f4')
    for t in np.arange(0, 180, 15):
        c, s = np.cos(np.radians(t)), np.sin(np.radians(t)); K = np.zeros((13, 13), 'f4'); cv2.line(K, (int(round(6 - 5 * c)), int(round(6 - 5 * s))), (int(round(6 + 5 * c)), int(round(6 + 5 * s))), 1, 1); r = cv2.filter2D(a, -1, K / K.sum())
        geser = lambda d: cv2.warpAffine(r, np.float32([[1, 0, s * d], [0, 1, -c * d]]), (r.shape[1], r.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        kiri, kanan = np.minimum.reduce([geser(d) for d in (2.2, 3.2, 4.2, 5.2)]), np.minimum.reduce([geser(-d) for d in (2.2, 3.2, 4.2, 5.2)]); z = r - np.maximum(kiri, kanan); o = np.maximum(o, np.where(r > 158, z, -99))
    h = np.zeros(g.shape, 'f4'); h[y0:y1, x0:x1] = o; return h

def jalan_kecil(bersih, k, tutup):
    """Jalan di kawasan terbangun. Di lembar, jalan adalah celah putih di antara dua garis tepi merah; blok dan halaman terkurung garis tepinya sendiri.
    Jadi jalan = celah terang sempit yang bukan halaman. `tutup` = piksel yang pasti bukan jalan."""
    E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r)); a = np.minimum(bersih[..., 0], bersih[..., 1])
    kota = cv2.morphologyEx((k == 1).astype('u1'), cv2.MORPH_OPEN, E(9)); kota = cv2.dilate(cv2.morphologyEx(kota, cv2.MORPH_CLOSE, E(61)), E(15)); kota = kota.astype(bool) & ~tutup
    g = cv2.GaussianBlur(a, (0, 0), .7).astype('f4'); tepi = (cv2.morphologyEx(g, cv2.MORPH_CLOSE, E(7)) - g > 20) | (g < 140); s = (~tepi & (g > 196) & kota).astype('u1')
    n, lab, st, _ = cv2.connectedComponentsWithStats(s, connectivity=4); sk = tipiskan(s); L = np.bincount(lab[sk > 0], minlength=n); A = st[:, 4]; w, h = st[:, 2], st[:, 3]
    halaman = (A > 60) & (np.minimum(w, h) > 12) & ((A / (w * h) > .27) | (A / np.maximum(L, 1) > 7.5)); halaman[0] = False; hal = cv2.dilate(halaman[lab].astype('u1'), E(5)).astype(bool)
    x0, y0 = (int(v) for v in px(48.8, 88.1)); x1, y1 = (int(v) for v in px(55.6, 75.2)); c = celah(g, x0, y0, x1, y1); m = (c > 24) & kota & ~hal
    m = cv2.morphologyEx(m.astype('u1'), cv2.MORPH_CLOSE, E(3)); m = m | (s & ~hal); n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); return (np.hypot(st[:, 2], st[:, 3])[lab] > 24) & (lab > 0), kota, hal

def jaring(m, wajib):
    """mask jalan -> ruas bersih. `wajib` = garis tangan (piksel) yang ikut menjadi jaringan supaya ujung-ujung bertemu dengannya."""
    m = m.copy()
    for _ in range(3):      # tiap putaran: buang taji, sambung celah
        sk = tipiskan(m); r = ruas(sk); der = {}
        for p, a, b in r:
            for q in (a, b): der[q] = der.get(q, 0) + 1
        dekat = wajib; jauh = ndi.distance_transform_edt(~dekat); n = np.zeros(m.shape, 'u1'); bebas = []
        for p, a, b in r:
            L = np.hypot(*np.diff(p, axis=0).T).sum(); d0, d1 = (jauh[min(H - 1, int(q[1])), min(W - 1, int(q[0]))] for q in (p[0], p[-1])); u0, u1 = bool(not a and d0 > 4), bool(not b and d1 > 4)
            if (u0 or u1) and L < 13: continue
            if u0 and u1 and L < 30: continue
            if np.median(jauh[p[:, 1].astype(int).clip(0, H - 1), p[:, 0].astype(int).clip(0, W - 1)]) < 4: continue        # sejajar di atas garis tangan
            cv2.polylines(n, [np.round(p).astype('i4')], False, 1, 1); bebas += [(p[0], p[min(8, len(p) - 1)])] * u0 + [(p[-1], p[-min(9, len(p))])] * u1
        ada = (n > 0) | dekat; lab, _ = ndi.label(ada, np.ones((3, 3)))
        for q, z in bebas:
            d = q - z; l = np.hypot(*d)
            if l < 3: continue
            d /= l; kena = None
            for sudut in (0, 10, -10, 20, -20, 32, -32):
                c, s = np.cos(np.radians(sudut)), np.sin(np.radians(sudut)); e = np.array([d[0] * c - d[1] * s, d[0] * s + d[1] * c])
                for t in range(4, 20):
                    x, y = np.round(q + e * t).astype(int)
                    if not (1 < x < W - 2 and 1 < y < H - 2): break
                    if ada[y - 1:y + 2, x - 1:x + 2].any():
                        if kena is None or t + abs(sudut) * .15 < kena[0]: kena = (t + abs(sudut) * .15, x, y)
                        break
            if kena: cv2.line(n, tuple(np.round(q).astype(int).tolist()), (int(kena[1]), int(kena[2])), 1, 1)
        m = cv2.morphologyEx(n, cv2.MORPH_CLOSE, np.ones((3, 3), 'u1')) > 0
    return ruas(tipiskan(m))

# ---------------------------------------------------------------- poligon
def poligon(m, e=.7, luas=0):
    """mask -> daftar [luar, lubang, ...] dalam satuan peta"""
    c, h = cv2.findContours(cv2.resize(m.astype('u1'), None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); o = []
    f = lambda q: satuan(cv2.approxPolyDP(q, e * 2, True).reshape(-1, 2) / 2 + .25).tolist()
    for i, q in enumerate(c):
        if h[0][i][3] >= 0 or cv2.contourArea(q) / 4 < luas: continue
        g = [f(q)]; j = h[0][i][2]
        while j >= 0:
            if cv2.contourArea(c[j]) / 4 >= max(luas, 12): g.append(f(c[j]))
            j = h[0][j][0]
        g = [p for p in g if len(p) > 2]
        if g: o.append(g)
    return o

def isi(daftar, jenis):
    m = np.zeros((H, W), 'u1')
    for j, n, t, _ in daftar:
        if j == jenis: q = np.stack(px(t[:, 0], t[:, 1]), 1); cv2.fillPoly(m, [np.round(q * 16).astype('i4')], 1, 8, 4)
    return m > 0

def buang_kecil(m, luas, lubang=0):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype('u1'), connectivity=4); m = (st[lab, 4] >= luas) & (lab > 0)
    if lubang: n, lab, st, _ = cv2.connectedComponentsWithStats((~m).astype('u1'), connectivity=4); m = m | ((st[lab, 4] < lubang) & (lab > 0))
    return m

def utama(berkas, lihat=None):
    a = cv2.imread(berkas); assert a is not None and a.shape == (4960, 4129, 3), 'pindaian harus 4129 x 4960 piksel'
    K, lap = kisi.ikat(a[..., ::-1]); print('kisi:', lap); im = luruskan(a, K); E = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
    C, da = ongkos(im); G = garis(C, da, baca_jejak(f'{DI}/jejak.txt')); bidang = baca_jejak(f'{DI}/daratan.txt')
    darat = isi(bidang, 'darat') & ~isi(bidang, 'air'); bukan = isi(bidang, 'bukan'); bersih, _ = bersihkan(im); k = kawasan(im, bersih)
    kali = np.zeros((H, W), 'u1'); wajib = np.zeros((H, W), 'u1'); rel = np.zeros((H, W), 'u1'); utama_ = np.zeros((H, W), 'u1'); P = lambda q: tuple(np.round(q * 16).astype(int).tolist())
    for f in G:
        if f['j'] == 'kali':
            for p, q, l in zip(f['p'], f['p'][1:], f['l']): cv2.line(kali, P(p), P(q), 1, max(1, int(round(l + 2))), 8, 4)
        elif f['j'] != 'selokan':
            if f['j'] == 'landas': continue
            z = {'trem': wajib, 'kota': wajib, 'jalan': utama_, 'rel': rel}[f['j']]; cv2.polylines(z, [np.round(f['p'] * 16).astype('i4')], False, 1, 2 if f['j'] != 'rel' else 5, 8, 4)
    kali = kali > 0; tepi = cv2.erode(darat.astype('u1'), E(5)) > 0
    # jalan kecil
    m, kota, _ = jalan_kecil(bersih, k, kali | bukan | ~tepi); J = jaring(m, (wajib | utama_) > 0); J = [rapikan(p, 2.5) for p, _, _ in J if np.hypot(*np.diff(p, axis=0).T).sum() > 9]
    # kawasan
    tint = cv2.morphologyEx(((k == 1) & darat & ~bukan).astype('u1'), cv2.MORPH_OPEN, E(7)); tint = buang_kecil(cv2.morphologyEx(tint, cv2.MORPH_CLOSE, E(9)) > 0, 260, 120) & darat & ~kali
    kebun = buang_kecil(cv2.morphologyEx(((k == 2) & darat).astype('u1'), cv2.MORPH_CLOSE, E(11)) > 0, 120, 400) & ~kali & ~tint
    kolam = buang_kecil(cv2.morphologyEx(((k == 3) & darat & ~kali).astype('u1'), cv2.MORPH_OPEN, E(9)) > 0, 1500); tambak = buang_kecil(cv2.morphologyEx(kolam.astype('u1'), cv2.MORPH_CLOSE, E(39)) > 0, 4000, 3000) & darat & ~kebun & ~tint
    sawah = buang_kecil(cv2.morphologyEx(cv2.morphologyEx(((k == 4) & darat & ~tambak & ~isi(bidang, 'kering')).astype('u1'), cv2.MORPH_CLOSE, E(15)), cv2.MORPH_OPEN, E(11)) > 0, 1200, 900) & darat & ~kebun & ~tint & ~tambak
    # pematang tambak: garis putih bertepi biru tua. Angka ungu di atas air tidak ikut karena hijaunya tidak melebihi merahnya.
    b, g, r = saluran(cv2.GaussianBlur(im, (0, 0), .6)); pm = ((r > 170) | ((r < 128) & (g - r > 17) & (b - r > 28))) & tambak & ~kali & ~(cv2.dilate(utama_, E(9)) > 0); pm = cv2.morphologyEx(pm.astype('u1'), cv2.MORPH_CLOSE, E(5))
    pm = buang_kecil(pm > 0, 90, 14); lebar_ = cv2.distanceTransform(pm.astype('u1'), cv2.DIST_L2, 5); rawa = buang_kecil(cv2.dilate((lebar_ > 8).astype('u1'), E(17)) > 0, 900); pematang = [p for p, a, c in ruas(tipiskan(pm)) if np.hypot(*np.diff(p, axis=0).T).sum() > (7 if a and c else 30 if a or c else 60)]
    petak = tambak & ~cv2.dilate((pm & rawa).astype('u1'), E(3)).astype(bool)
    # jalan kampung: garis cokelat tua di atas hijau
    b, g, r = saluran(cv2.GaussianBlur(im, (0, 0), .7)); tg = np.zeros((H, W), 'u1'); [cv2.line(tg, tuple(int(round(v)) for v in px(e, 73)), tuple(int(round(v)) for v in px(e, 89)), 1, 13 if e % 5 == 0 else 7) for e in range(45, 61)]; [cv2.line(tg, tuple(int(round(v)) for v in px(45, n)), tuple(int(round(v)) for v in px(60, n)), 1, 13 if n % 5 == 0 else 7) for n in range(73, 90)]
    jk = kebun & ((r - g > 14) & (r < 178) & (g < 125)) & ~(tg > 0) & ~(cv2.dilate(wajib | utama_, E(9)) > 0); jk = buang_kecil(cv2.morphologyEx(jk.astype('u1'), cv2.MORPH_CLOSE, E(9)) > 0, 60, 20)
    setapak = [rapikan(p, 2) for p, a, c in ruas(tipiskan(jk)) if np.hypot(*np.diff(p, axis=0).T).sum() > (8 if a and c else 14)]
    # gedung: bidang merah pekat dan gudang biru berarsir
    b, g, r = saluran(bersih); pekat = (r - g > 78) & (g < 142) & (r > 120); gudang = (b - r > 30) & (r < 120) & ~kali & ~tambak & (cv2.blur((k == 3).astype('f4'), (31, 31)) < .5) & ~sawah
    gd = cv2.morphologyEx(pekat.astype('u1'), cv2.MORPH_OPEN, E(5)) | cv2.morphologyEx(cv2.morphologyEx(gudang.astype('u1'), cv2.MORPH_CLOSE, E(3)), cv2.MORPH_OPEN, E(5))
    gd = buang_kecil((gd > 0) & darat & ~bukan & ~kali & ~(cv2.dilate(wajib | utama_, E(5)) > 0), 20) & ~kebun
    o = dict(keterangan='Vektor peta Surabaya 1945 dari lembar AMS Soerabaja 1:50.000 edisi AMS 4 (1945). Satuan peta: 10 m, (0,0) di barat laut = timur 845.500 utara 489.000 kisi N.E.I. Southern Zone. Dibuat telusur.py.', simpangan=lap,
        garis=[sederhana(f, .8 if f['j'] in ('jalan', 'rel') else .6) for f in G], kecil=[satuan(cv2.approxPolyDP((p * 16).astype('i4').reshape(-1, 1, 2), 12, False).reshape(-1, 2) / 16).tolist() for p in J],
        darat=[satuan(np.stack(px(t[:, 0], t[:, 1]), 1)).tolist() for j, n, t, _ in bidang if j == 'darat'], air=[satuan(np.stack(px(t[:, 0], t[:, 1]), 1)).tolist() for j, n, t, _ in bidang if j == 'air'], tanggul=[satuan(np.stack(px(t[:, 0], t[:, 1]), 1)).tolist() for j, n, t, _ in bidang if j == 'tanggul'],
        pusat=[satuan(np.stack(px(t[:, 0], t[:, 1]), 1)).tolist() for j, n, t, _ in bidang if j == 'pusat'], vila=[satuan(np.stack(px(t[:, 0], t[:, 1]), 1)).tolist() for j, n, t, _ in bidang if j == 'vila'],
        setapak=[satuan(cv2.approxPolyDP((p * 16).astype('i4').reshape(-1, 1, 2), 14, False).reshape(-1, 2) / 16).tolist() for p in setapak], padat=poligon(tint, 1, 200), kebun=poligon(kebun, 1, 100), tambak=poligon(tambak, 1.2, 2000), sawah=poligon(sawah, 1.5, 1000), petak=poligon(petak, 1.2, 60), pematang=[satuan(cv2.approxPolyDP((p * 16).astype('i4').reshape(-1, 1, 2), 18, False).reshape(-1, 2) / 16).tolist() for p in pematang], gedung=[p[0] for p in poligon(gd, .8, 18) if min(cv2.minAreaRect(np.array(p[0], 'f4'))[1]) > 1.25])
    json.dump(o, open(f'{DI}/vektor.json', 'w'), separators=(',', ':'), ensure_ascii=False); print({q: len(v) for q, v in o.items() if isinstance(v, list)}, os.path.getsize(f'{DI}/vektor.json') // 1024, 'kB')
    if lihat: os.makedirs(lihat, exist_ok=True); cv2.imwrite(f'{lihat}/rect.png', im)

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('ams'); p.add_argument('--lihat'); p = p.parse_args(); utama(p.ams, p.lihat)

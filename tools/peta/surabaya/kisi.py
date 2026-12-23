"""Meletakkan pindaian lembar AMS Soerabaja ke kisinya sendiri, dan bujur-lintang ke kisi itu.

Kisi: N.E.I. Southern Zone, kerucut konformal Lambert, elipsoid Bessel 1841, asal 8 LS 110 BT, faktor .9997,
timur semu 550.000, utara semu 400.000 (tercetak di tepi lembar). Pindaian diikat ke 21 x 19 perpotongan garis merah 1 km.
"""
import math
import numpy as np

# ---------------------------------------------------------------- bingkai permainan: 1 satuan = 10 m
E0, N1 = 845_500, 489_000          # sudut barat laut, meter kisi
LEBAR, TINGGI = 1400, 1600         # satuan
def ke_main(E, N): return (np.asarray(E, float) - E0) / 10, (N1 - np.asarray(N, float)) / 10

# ---------------------------------------------------------------- bujur-lintang WGS84 -> kisi
_A, _F = 6377397.155, 1 / 299.1528128                     # Bessel 1841
_E2 = _F * (2 - _F); _E = math.sqrt(_E2)
_F0, _L0, _K0, _FE, _FN = math.radians(-8), math.radians(110), .9997, 550_000, 400_000
_GESER = (377, -681, 50)                                   # WGS84 -> Batavia (kebalikan EPSG:1123)
def _t(f): return math.tan(math.pi / 4 - f / 2) / ((1 - _E * math.sin(f)) / (1 + _E * math.sin(f))) ** (_E / 2)
def _konstanta():
    s = math.sin(_F0); m = math.cos(_F0) / math.sqrt(1 - _E2 * s * s); F = m / (s * _t(_F0) ** s); return s, F, _A * F * _t(_F0) ** s * _K0
_S, _FK, _R0 = _konstanta()
def geodetik(lon, lat):
    """WGS84 -> Batavia"""
    a, f = 6378137, 1 / 298.257223563; e2 = f * (2 - f); l, p = math.radians(lon), math.radians(lat)
    v = a / math.sqrt(1 - e2 * math.sin(p) ** 2); X, Y, Z = v * math.cos(p) * math.cos(l) + _GESER[0], v * math.cos(p) * math.sin(l) + _GESER[1], v * (1 - e2) * math.sin(p) + _GESER[2]
    q = math.hypot(X, Y); p = math.atan2(Z, q * (1 - _E2))
    for _ in range(6): v = _A / math.sqrt(1 - _E2 * math.sin(p) ** 2); p = math.atan2(Z + _E2 * v * math.sin(p), q)
    return math.atan2(Y, X), p
def kisi(lon, lat):
    l, p = geodetik(lon, lat); r = _A * _FK * _t(p) ** _S * _K0; th = _S * (l - _L0)
    return _FE + r * math.sin(th), _FN + _R0 - r * math.cos(th)
def proyeksi(lon, lat):
    """derajat WGS84 -> satuan peta (sama dengan proyeksiSurabaya di src/perang/sim/proyeksi-surabaya.ts)"""
    E, N = kisi(lon, lat); return (E - E0) / 10, (N1 - N) / 10

# ---------------------------------------------------------------- kisi -> piksel pindaian
KOL, BAR = list(range(842, 862)), list(range(473, 491))     # km
def ikat(a):
    """Cari tiap perpotongan garis merah. Mengembalikan polinomial derajat 3 (E,N km -> x,y piksel) dan simpangannya dalam meter."""
    h, w = a.shape[:2]; f = a.astype('f4'); merah = np.clip(f[..., 0] - np.maximum(f[..., 1], f[..., 2]) - 25, 0, 90)
    gelap = np.clip(215 - f[..., 1], 0, 160); g = merah + gelap * .35
    s = w / 4129
    def awal(e, n): dE, dS = e - 842, 490 - n; return (609 + 163.77 * dE + 2.57 * dS) * s, (674 + 163.77 * dS - 2.57 * dE) * s
    def puncak(p):           # letak garis di profil 1 dimensi, subpiksel, menonjol dari tetangganya
        k = np.convolve(p, [1, 2, 1], 'same') / 4; b = np.convolve(np.pad(p, 5, 'edge'), np.ones(11) / 11, 'valid'); q = (k - b)[2:-2]; i = int(q.argmax()) + 2
        z = k - b; i = min(len(z) - 2, max(1, i)); d = z[i - 1] - 2 * z[i] + z[i + 1]; return i + (0 if abs(d) < 1e-6 else .5 * (z[i - 1] - z[i + 1]) / d), z[i]
    tebak = awal; titik = []
    for putaran in range(3):
        R = 16 if putaran == 0 else 9; L = int(46 * s); titik = []
        for e in KOL:
            for n in BAR:
                x, y = tebak(e, n); 
                if not (L + R < x < w - L - R and L + R < y < h - L - R): continue
                xi, yi = int(round(x)), int(round(y)); m = .0157
                # luruskan kemiringan lembar (0,9 derajat) sebelum menjumlah
                kv = np.zeros(2 * R + 1); kh = np.zeros(2 * R + 1)
                for t in list(range(-L, -6)) + list(range(7, L)):
                    ox = int(round(t * m)); kv += g[yi + t, xi + ox - R:xi + ox + R + 1]; kh += g[yi - R - ox:yi + R + 1 - ox, xi + t]
                (px, qx), (py, qy) = puncak(kv / (2 * L - 13)), puncak(kh / (2 * L - 13))
                if min(qx, qy) > 7: titik.append((e, n, xi - R + px, yi - R + py))
        T = np.array(titik); sah = np.ones(len(T), bool)
        for _ in range(6):
            B = _basis(T[:, 0], T[:, 1]); cx = np.linalg.lstsq(B[sah], T[sah, 2], rcond=None)[0]; cy = np.linalg.lstsq(B[sah], T[sah, 3], rcond=None)[0]
            r = np.hypot(B @ cx - T[:, 2], B @ cy - T[:, 3]); sah = r < max(1.2, 2.8 * np.median(r))
        tebak = lambda e, n, cx=cx, cy=cy: ((_basis([e], [n]) @ cx)[0], (_basis([e], [n]) @ cy)[0])
    mpp = 1000 / np.hypot(tebak(853, 481)[0] - tebak(852, 481)[0], tebak(853, 481)[1] - tebak(852, 481)[1])
    lap = dict(ditemukan=len(T), dipakai=int(sah.sum()), rms_m=float(np.sqrt((r[sah] ** 2).mean()) * mpp), maks_m=float(r[sah].max() * mpp), ditolak=[(int(t[0]), int(t[1]), round(float(q * mpp))) for t, q in zip(T[~sah], r[~sah])], m_per_piksel=float(mpp))
    return (cx, cy), lap
def _basis(e, n):
    u, v = (np.asarray(e, float) - 852) / 10, (np.asarray(n, float) - 482) / 10
    return np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], -1)
def ke_piksel(K, E, N):
    """meter kisi -> piksel pindaian"""
    B = _basis(np.asarray(E) / 1000, np.asarray(N) / 1000); return B @ K[0], B @ K[1]

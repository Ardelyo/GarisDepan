"""Lembar rupa: laut.webp (dalamnya laut, karang) dan tanah.webp (rawa, sawah, kebun). Hanya untuk mata; aturan permainan memakai sel.dat.

Pakai: python3 -B rupa.py <kerja> <keluar> --karang <folder ne_10m_reefs> [--zaman 1942]
Dasar laut dari petak ketinggian yang sama dengan relief (terrarium, memuat batimetri GEBCO/ETOPO); karang dari Natural Earth 1:10 juta.
laut.r = 255 di permukaan, turun menurut log dalamnya: 20 m 211, 50 m 187, 200 m 137, 1.000 m 75, 5.000 m 7. laut.g = karang dan rataan dangkal di tepi laut dalam.
tanah.r rawa dan bakau, tanah.g sawah, tanah.b kebun besar. Nilai pantai diteruskan ke seberangnya supaya pinggirnya tidak berhalo.
"""
import argparse, os
import numpy as np, shapefile
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from bingkai import KM, proj

W, H = 2000, 1600                                  # 1 piksel = 4 satuan = 2 km
a = argparse.ArgumentParser(); a.add_argument('kerja'); a.add_argument('keluar'); a.add_argument('--karang', required=True); a.add_argument('--zaman', default='1942'); A = a.parse_args()


def kisi(n): return np.load(os.path.join(A.kerja, 'kisi', n + '.npy'), mmap_mode='r')


def kecil(q):
    """rata-rata petak 500 m atau 1 km di dalam satu piksel"""
    k = q.shape[1] // W; o = np.empty((H, W), 'f4')
    for y in range(0, H, 200): o[y:y + 200] = np.asarray(q[y * k:(y + 200) * k], 'f4').reshape(200, k, W, k).mean((1, 3))
    return o


def terus(q, sah, jauh=1e9):
    """isi piksel tak sah dengan nilai sah terdekat, sampai sejauh sekian piksel"""
    k, i = ndi.distance_transform_edt(~sah, return_indices=True); return np.where(k < jauh, q[i[0], i[1]], 0)


def tulis(n, *k): p = os.path.join(A.keluar, n); Image.fromarray(np.dstack([np.clip(q, 0, 255).astype('u1') for q in k])).save(p, quality=86, method=6); print(n, os.path.getsize(p))


darat = kecil(kisi('darat')); darat = darat / max(1, darat.max()); air = darat < .5
d0 = d = terus(np.maximum(-kecil(kisi('elevasi')), 2.), air); d = np.exp(ndi.gaussian_filter(np.log(d), 1.1))   # dihaluskan dalam log supaya tebing paparan tetap tajam
v = 1 - np.log1p(d / 12) / np.log1p(6000 / 12)
g = Image.new('L', (W, H), 0); D = ImageDraw.Draw(g); n = 0
for s in shapefile.Reader(os.path.join(A.karang, 'ne_10m_reefs')).shapes():
    b = s.bbox
    if b[2] < 85 or b[0] > 142 or b[3] < -16 or b[1] > 24: continue
    t = list(s.parts) + [len(s.points)]
    for i, j in zip(t, t[1:]):
        x, y = proj(*np.array(s.points[i:j]).T); q = [(float(p) * W / KM[0], float(r) * H / KM[1]) for p, r in zip(x, y)]
        if len(q) > 1: D.line(q, fill=255, width=1); n += 1
print('ruas karang', n); k = ndi.distance_transform_edt(np.asarray(g) == 0); karang = np.clip(1 - k / 4.5, 0, 1) ** 1.4
# Natural Earth hanya mencatat gugus karang besar. Rataan karang di timur dikenali dari bentuknya: sangat dangkal, dengan laut dalam di sebelahnya. Perkiraan, bukan data karang.
curam = np.clip((ndi.maximum_filter(d0, 13) - 90) / 260, 0, 1); rataan = np.clip(1.25 - d0 / 32, 0, 1) * curam * air; karang = np.maximum(karang, ndi.gaussian_filter(rataan, .7) * .95)
tulis('laut.webp', v * 255, karang * 255, np.zeros((H, W)))
l = [terus(kecil(kisi(f'l-{q}-{A.zaman}')), ~air, 7) for q in ('rawa', 'sawah', 'kebun')]; tulis('tanah.webp', *[q * 255 for q in l])

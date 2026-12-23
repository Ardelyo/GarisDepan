#!/usr/bin/env python3
"""Tahap pertama peta Asia Tenggara: data mentah ke kisi peta pada 2x resolusi tekstur (8000 x 6400, 500 m), disimpan sebagai .npy.

Pakai: python3 tools/peta/asteng/mentah.py <folder-kerja>
Folder kerja berisi ubin9/ (elevasi terrarium zoom 9), wc/ (ikhtisar ESA WorldCover 2021, petak 3 derajat), dan hujan/ (CHPclim v2); lihat ambil.sh.
"""
import os, sys, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bingkai import *

K = sys.argv[1]; O = f'{K}/kisi'; os.makedirs(O, exist_ok=True); W2, H2 = 2 * W, 2 * H; s = KM[0] / W2


def elevasi():
    n = 512; p = [tuple(map(int, f[:-4].split('_'))) for f in os.listdir(f'{K}/ubin9') if f.endswith('.png')]; x0, y0 = min(a for a, _ in p), min(b for _, b in p); x1, y1 = max(a for a, _ in p), max(b for _, b in p)
    mos = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), 'f4'); rusak = []
    for x, y in p:
        try: a = np.asarray(Image.open(f'{K}/ubin9/{x}_{y}.png').convert('RGB')).astype('f4')
        except Exception: rusak.append((x, y)); continue
        mos[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    print('ubin', len(p), 'rusak', rusak, 'mosaik', mos.shape); mos = ndi.gaussian_filter(mos, .55); el = np.zeros((H2, W2), 'f4')
    for a in range(0, H2, 400):
        yy, xx = np.mgrid[a:min(H2, a + 400), 0:W2]; lo, la = unproj((xx + .5) * s, (yy + .5) * s)
        tx = ((lo + 180) / 360 * n - x0) * 256 - .5; ty = ((1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n - y0) * 256 - .5; el[a:a + 400] = ndi.map_coordinates(mos, [ty, tx], order=1, mode='nearest')
    np.save(f'{O}/elevasi.npy', el); print('elevasi', el.min(), el.max())


KELAS = dict(air=(80, 0), pohon=(10,), semak=(20, 30, 100), kebun=(40,), kota=(50,), bakau=(95,), rawa=(90,))
def lahan():
    """bagian tiap kelas WorldCover per piksel, 0..255; 3 x 3 contoh per piksel (jarak antarcontoh 167 m, piksel ikhtisarnya 148 m)"""
    petak = {}
    for f in os.listdir(f'{K}/wc'):
        if f.endswith('.npy'): petak[(int(f[1:3]) * (-1 if f[0] == 'S' else 1), int(f[4:7]))] = np.load(f'{K}/wc/{f}')
    N = 2250; o = {k: np.zeros((H2, W2), 'u1') for k in KELAS}; o['tanpa'] = np.zeros((H2, W2), 'u1')
    for a in range(0, H2, 160):
        yy, xx = np.mgrid[a * 3:min(H2, a + 160) * 3, 0:W2 * 3]; lo, la = unproj((xx + .5) * s / 3, (yy + .5) * s / 3); by, bx = np.floor(la / 3).astype(int) * 3, np.floor(lo / 3).astype(int) * 3; v = np.zeros(lo.shape, 'u1')
        for q in {(int(m), int(n)) for m in np.unique(by) for n in np.unique(bx)}:
            m = (by == q[0]) & (bx == q[1])
            if q in petak and m.any(): v[m] = petak[q][np.clip(((q[0] + 3 - la[m]) * N / 3).astype(int), 0, N - 1), np.clip(((lo[m] - q[1]) * N / 3).astype(int), 0, N - 1)]
        blok = lambda m: (m.reshape(-1, 3, W2, 3).mean((1, 3)) * 255).astype('u1')
        for k, c in KELAS.items(): o[k][a:a + 160] = blok(np.isin(v, c))
        o['tanpa'][a:a + 160] = blok(v == 0)
    for k, v in o.items(): np.save(f'{O}/wc-{k}.npy', v); print(k, round(float(v.mean()) / 255, 4))


def hujan():
    """hujan bulanan rata-rata per sel, mm"""
    yy, xx = np.mgrid[0:GH, 0:GW]; lo, la = unproj((xx + .5) * SEL, (yy + .5) * SEL); m = []
    for b in range(1, 13):
        a = np.asarray(Image.open(f'{K}/hujan/CHPclim2.90-90.{b:02d}.tif')).astype('f4'); h, w = a.shape; sah = (a >= 0) & (a < 5000); a = np.where(sah, a, 0); a = ndi.gaussian_filter(a, 1.0); n = ndi.gaussian_filter(sah.astype('f4'), 1.0)
        t = [(90 - la) / 180 * h - .5, (lo + 180) / 360 * w - .5]; v = ndi.map_coordinates(a, t, order=1, mode='wrap'); k = ndi.map_coordinates(n, t, order=1, mode='wrap'); v = np.where(k > .15, v / np.maximum(k, .15), np.nan)
        i = ndi.distance_transform_edt(np.isnan(v), return_distances=False, return_indices=True); m.append(v[i[0], i[1]])
    np.save(f'{O}/hujan.npy', np.stack(m).astype('f4')); print('hujan', np.stack(m).sum(0).min(), np.stack(m).sum(0).max())


if __name__ == '__main__':
    for f in sys.argv[2:] or ('elevasi', 'lahan', 'hujan'): globals()[f]()

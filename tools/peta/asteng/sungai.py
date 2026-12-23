#!/usr/bin/env python3
"""Sungai dari HydroRIVERS v1.0 ke satuan peta: ruas berdebit rata-rata >= 25 m3/dt di bingkai Asia Tenggara, disimpan di <folder-kerja>/kisi/sungai.npz.

Pakai: python3 tools/peta/asteng/sungai.py <folder-kerja>
"""
import os, sys, struct
import numpy as np, shapefile
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bingkai import *

K = sys.argv[1]; titik, awal, atr = [], [0], []
for d in ('as', 'au'):
    b = f'{K}/hidro/isi/HydroRIVERS_v10_{d}_shp/HydroRIVERS_v10_{d}'; r = shapefile.Reader(b + '.dbf'); n = r.numRecords
    # tabel dbf dibaca sekaligus sebagai kolom; pembacaan per baris makan waktu bermenit-menit
    off, kol = 1, {}
    for f in r.fields[1:]: kol[f[0]] = (off, f[2]); off += f[2]
    raw = np.memmap(b + '.dbf', 'u1', 'r', offset=struct.unpack('<H', open(b + '.dbf', 'rb').read(10)[8:10])[0], shape=(n, off)); ambil = lambda k: np.char.strip(np.ascontiguousarray(raw[:, kol[k][0]:kol[k][0] + kol[k][1]]).view(f'S{kol[k][1]}').ravel()).astype('f8')
    q = ambil('DIS_AV_CMS'); up = ambil('UPLAND_SKM'); idx = np.fromfile(b + '.shx', '>i4', offset=100).reshape(-1, 2); shp = np.memmap(b + '.shp', 'u1', 'r')
    pilih = np.nonzero(q >= 25)[0]; print(d, n, 'ruas, dipilih', len(pilih))
    for i in pilih:
        a = int(idx[i, 0]) * 2 + 8; x0, y0, x1, y1 = np.frombuffer(shp[a + 4:a + 36].tobytes(), '<f8')
        if x1 < 93.5 or x0 > 132 or y1 < -11.5 or y0 > 18: continue
        m, c = np.frombuffer(shp[a + 36:a + 44].tobytes(), '<i4'); p = np.frombuffer(shp[a + 44 + 4 * m:a + 44 + 4 * m + 16 * c].tobytes(), '<f8').reshape(-1, 2); X, Y = proj(p[:, 0], p[:, 1])
        titik.append(np.stack([X, Y], 1).astype('f4')); awal.append(awal[-1] + len(p)); atr.append((q[i], up[i]))
np.savez_compressed(f'{K}/kisi/sungai.npz', titik=np.concatenate(titik), awal=np.array(awal), debit=np.array(atr)[:, 0].astype('f4'), hulu=np.array(atr)[:, 1].astype('f4')); print('ruas', len(atr))

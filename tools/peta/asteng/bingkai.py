"""Bingkai dan proyeksi peta Asia Tenggara.

Lambert azimut sama luas, berpusat di 112,95 BT 3,15 LU. Bujur dan lintang memancar dari tengah peta, jadi jarak hampir benar di mana-mana:
antara 15 kota yang tersebar (105 pasang) galatnya -1,35% sampai +1,02%, rata-rata 0,26%; skala setempat paling jauh 1,9% di sudut peta. Luas selalu benar, jadi satu sel selalu 25 km2.
1 satuan peta = 500 m, 1 sel = 10 satuan = 5 km. (0,0) = sudut barat laut. Sama dengan src/perang/sim/proyeksi-asteng.ts, diuji di tests/asteng-data.test.ts.
"""
import math
import numpy as np

GW, GH, SEL, M = 800, 640, 10, 500                 # sel, satuan per sel, meter per satuan
KM = (GW * SEL, GH * SEL)                          # ukuran peta dalam satuan
W, H = 4000, 3200                                  # tekstur; 1 piksel = 2 satuan = 1 km
R0 = 6371.0088 * 1000 / M
LON0, LAT0 = math.radians(112.95), math.radians(3.15)


def proj(lon, lat):
    lon, lat = np.radians(np.asarray(lon, float)), np.radians(np.asarray(lat, float)); d = lon - LON0
    k = R0 * np.sqrt(2 / (1 + math.sin(LAT0) * np.sin(lat) + math.cos(LAT0) * np.cos(lat) * np.cos(d)))
    return KM[0] / 2 + k * np.cos(lat) * np.sin(d), KM[1] / 2 - k * (math.cos(LAT0) * np.sin(lat) - math.sin(LAT0) * np.cos(lat) * np.cos(d))


def unproj(X, Y):
    x, y = np.asarray(X, float) - KM[0] / 2, KM[1] / 2 - np.asarray(Y, float)
    r = np.hypot(x, y) + 1e-9; c = 2 * np.arcsin(np.minimum(1, r / (2 * R0)))
    return np.degrees(LON0 + np.arctan2(x * np.sin(c), r * math.cos(LAT0) * np.cos(c) - y * math.sin(LAT0) * np.sin(c))), np.degrees(np.arcsin(np.cos(c) * math.sin(LAT0) + y * np.sin(c) * math.cos(LAT0) / r))


def jarak(a, b):
    """jarak lingkaran besar dua titik (bujur, lintang), km"""
    p, q = math.radians(a[1]), math.radians(b[1]); d = math.sin((q - p) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(d))

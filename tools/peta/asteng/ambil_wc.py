"""Ikhtisar ESA WorldCover 2021 v200 (kelas tutupan lahan) per petak 3 derajat, 2250 x 2250. Pakai: python3 ambil_wc.py <folder>. Perlu rasterio."""
import os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
K = sys.argv[1]; os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='1')


def satu(n):
    if os.path.exists(f'{K}/{n}.npy') or os.path.exists(f'{K}/{n}.laut'): return None
    try:
        with rasterio.open(f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{n}_Map.tif') as d: np.save(f'{K}/{n}.npy', d.read(1, out_shape=(2250, 2250), resampling=rasterio.enums.Resampling.nearest))
    except Exception as e:
        if any(t in str(e) for t in ('404', 'not exist', 'No such')): open(f'{K}/{n}.laut', 'w').close(); return None  # petak laut lepas memang tidak ada
        return f'{n} GAGAL {str(e)[:200]}'


with ThreadPoolExecutor(8) as ex:
    for r in ex.map(satu, [f"{'S' if la < 0 else 'N'}{abs(la):02d}E{lo:03d}" for la in range(-12, 18, 3) for lo in range(93, 132, 3)]):
        if r: print(r, flush=True)

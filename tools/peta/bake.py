#!/usr/bin/env python3
"""Pemanggang peta GARIS DEPAN.

Mengubah data geografi terbuka menjadi aset peta game:
  Natural Earth 10m   garis pantai, danau, sungai, jalan, provinsi, kota
  Terrarium / SRTM    elevasi
  NASA Blue Marble    tutupan lahan
  CHPclim v2 (UCSB)   hujan bulanan rata-rata, hanya untuk Asia; yang dikirim hanya turunannya (CC0 tertulis untuk CHIRPS, induknya)

Pakai:  python3 tools/peta/bake.py <folder-data> public/peta
        python3 tools/peta/bake.py <folder-data> public/peta/asia --wilayah asia [--lihat <folder>]
Folder data berisi hasil ekstrak zip Natural Earth, tiles/ (terrarium z6), bmng.jpg, dan hujan/ (CHPclim2.90-90.MM.tif).
Data mentahnya diambil oleh tools/peta/ambil.sh.

Proyeksi: Lambert azimuthal equal-area. Pusat, bingkai, pemilik, selat, dan nama kota tiap wilayah ada di wilayah/<nama>.py.
Satu sel simulasi = 10 km; satu piksel tekstur = 1,41 km (Eropa) atau 1,875 km (Asia).
Wilayah boleh menyediakan kait (fungsi) untuk mengganti satu tahap; yang tidak menyediakannya memakai aturan umum di berkas ini.
"""
import sys, os, json, gzip, math, importlib, argparse
from types import SimpleNamespace
import numpy as np, shapefile
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None

arg = argparse.ArgumentParser(); arg.add_argument('data'); arg.add_argument('keluar'); arg.add_argument('--wilayah', default='eropa'); arg.add_argument('--lihat', help='folder gambar pemeriksaan'); arg.add_argument('--debug', action='store_true')
arg = arg.parse_args(); SRC, OUT = arg.data, arg.keluar; os.makedirs(OUT, exist_ok=True)
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); R = importlib.import_module('wilayah.' + arg.wilayah)
KMW, KMH = R.KM
CELL = 10; GW, GH = KMW // CELL, KMH // CELL
W, H = R.TEKSTUR
R0 = 6371.0; LAT0, LON0 = map(math.radians, R.PUSAT)

def proj(lon, lat):
    lon, lat = np.radians(np.asarray(lon, float)), np.radians(np.asarray(lat, float))
    d = lon - LON0
    k = np.sqrt(2 / np.maximum(1e-9, 1 + math.sin(LAT0) * np.sin(lat) + math.cos(LAT0) * np.cos(lat) * np.cos(d)))
    x = R0 * k * np.cos(lat) * np.sin(d)
    y = R0 * k * (math.cos(LAT0) * np.sin(lat) - math.sin(LAT0) * np.cos(lat) * np.cos(d))
    return x + KMW / 2, KMH / 2 - y

def unproj(X, Y):
    x, y = X - KMW / 2, KMH / 2 - Y
    r = np.hypot(x, y) + 1e-9; c = 2 * np.arcsin(np.minimum(1, r / (2 * R0)))
    lat = np.arcsin(np.cos(c) * math.sin(LAT0) + y * np.sin(c) * math.cos(LAT0) / r)
    lon = LON0 + np.arctan2(x * np.sin(c), r * math.cos(LAT0) * np.cos(c) - y * math.sin(LAT0) * np.sin(c))
    return np.degrees(lon), np.degrees(lat)

def shp(n):
    r = shapefile.Reader(f'{SRC}/{n}/{n}.shp'); f = [x[0].lower() for x in r.fields[1:]]
    for sr in r.iterShapeRecords():
        yield dict(zip(f, sr.record)), sr.shape

def near(bb):  # kotak lintang/bujur kasar
    a, b, c, d = R.KOTAK; return bb[2] > a and bb[0] < c and bb[3] > b and bb[1] < d

def rings(shape, s):
    pts = np.array(shape.points); parts = list(shape.parts) + [len(pts)]
    for a, b in zip(parts, parts[1:]):
        seg = pts[a:b]
        if len(seg) < 2: continue
        # rapatkan titik supaya garis panjang tetap melengkung benar
        d = np.abs(np.diff(seg, axis=0)).max(1); 
        if d.max() > .5:
            out = [seg[:1]]
            for i, dd in enumerate(d):
                n = max(1, int(dd / .5) + 1); t = np.linspace(0, 1, n + 1)[1:, None]
                out.append(seg[i] * (1 - t) + seg[i + 1] * t)
            seg = np.concatenate(out)
        x, y = proj(seg[:, 0], seg[:, 1])
        yield np.stack([x * s, y * s], 1)

def signed_area(p):
    x, y = p[:, 0], p[:, 1]; return .5 * np.sum(x * np.roll(y, -1) - y * np.roll(x, -1))

# ---------------------------------------------------------------- pantai (SDF)
S2 = 2 * W / KMW
def fill(names, base=None, val=1, sah=lambda rec, sh: True):
    im = base or Image.new('L', (2 * W, 2 * H), 0); dr = ImageDraw.Draw(im)
    for n in names:
        for rec, sh in shp(n):
            if not near(sh.bbox) or not sah(rec, sh): continue
            for p in rings(sh, S2):
                # Natural Earth: cincin luar searah jarum jam pada lon/lat; di layar y terbalik
                hole = signed_area(p) < 0
                dr.polygon([tuple(q) for q in p], fill=(1 - val) if hole else val)
    return im
land = fill(['ne_10m_land', 'ne_10m_minor_islands'])
lakes = Image.new('L', (2 * W, 2 * H), 0)
for n in R.DANAU: fill([n], lakes, sah=getattr(R, 'danau_sah', lambda rec, sh: True))
for q in getattr(R, 'DANAU_TAMBAHAN', []): ImageDraw.Draw(lakes).polygon([tuple(p) for p in np.stack(proj(*np.array(q, float).T), 1) * S2], fill=1)
landm = (np.array(land) > 0) & ~(np.array(lakes) > 0)
print('land', landm.mean())
def half(a): return a.reshape(H, 2, W, 2).mean((1, 3))
sd = ndi.distance_transform_edt(landm).astype('f4') - ndi.distance_transform_edt(~landm).astype('f4')
sd = half(sd) / 2                       # satuan: piksel tekstur
Image.fromarray(np.clip(128 + sd * 8, 0, 255).astype('u1')).save(f'{OUT}/pantai.webp', quality=88, method=6)
# fraksi darat per sel (resolusi 2x tidak habis dibagi, jadi rata-rata area)
def cellmean(a, n=GW, m=GH):
    im = Image.fromarray(a.astype('f4')); return np.array(im.resize((n, m), Image.BOX))
lf = cellmean(landm.astype('f4'))

# ---------------------------------------------------------------- elevasi & relief
x0, y0, x1, y1 = R.UBIN
mos = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), 'f4')
for x in range(x0, x1 + 1):
    for y in range(y0, y1 + 1):
        a = np.array(Image.open(f'{SRC}/tiles/{x}_{y}.png').convert('RGB')).astype('f4')
        mos[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
yy, xx = np.mgrid[0:H, 0:W]
lon, lat = unproj((xx + .5) * KMW / W, (yy + .5) * KMH / H)
n = 64
tx = ((lon + 180) / 360 * n - x0) * 256 - .5
ty = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - y0) * 256 - .5
el = ndi.map_coordinates(mos, [ty, tx], order=1, mode='nearest')
land1 = half(landm.astype('f4')) > .5
e = np.where(land1, np.maximum(el, 0), 0)
if getattr(R, 'DANAU_DATAR', False): e = np.where(land1 | (half((np.array(lakes) > 0).astype('f4')) > .3), np.maximum(el, 0), 0)    # danau pegunungan memakai tinggi airnya, bukan lubang sampai permukaan laut
px = KMW / W * 1000
hs = 0
for az, wgt in ((315, .55), (270, .2), (0, .25)):
    gy, gx = np.gradient(ndi.gaussian_filter(e, .6), px)
    z = 9.0; a = math.radians(360 - az + 90); alt = math.radians(48)
    slope = np.arctan(z * np.hypot(gx, gy)); asp = np.arctan2(gy, -gx)
    hs = hs + wgt * (math.sin(alt) * np.cos(slope) + math.cos(alt) * np.sin(slope) * np.cos(a - asp))
hs = hs / math.sin(math.radians(48))    # datar = 1
if hasattr(R, 'relief'): hs = R.relief(SimpleNamespace(**globals()))
rel = np.clip(128 + (hs - 1) * 118, 0, 255)
Image.fromarray(rel.astype('u1')).save(f'{OUT}/relief.webp', quality=80, method=6)

# ---------------------------------------------------------------- tutupan lahan
bm = np.array(Image.open(f'{SRC}/bmng.jpg').convert('RGB')).astype('f4'); bh, bw = bm.shape[:2]
def bmsample(ch): return ndi.map_coordinates(bm[..., ch], [(90 - lat) / 180 * bh - .5, (lon + 180) / 360 * bw - .5], order=1, mode='wrap')
r, g, b = (bmsample(i) for i in range(3))
lum = (r + g + b) / 3
forest = np.clip((62 - lum) / 34, 0, 1) * np.clip((g - r + 12) / 16, 0, 1)
forest = np.clip(ndi.gaussian_filter(forest, 2.0), 0, 1)
arid = np.clip((r - b - 28) / 60, 0, 1)
if hasattr(R, 'lahan'): forest, arid = R.lahan(SimpleNamespace(**globals()))
elev8 = np.clip(np.sqrt(np.maximum(el, 0) / 3200) * 255, 0, 255)
def small(a): return np.array(Image.fromarray(a.astype('f4')).resize((W // 4, H // 4), Image.BOX))
lc = np.stack([small(elev8), small(forest * 255), small(arid * 255)], -1)
Image.fromarray(np.clip(lc, 0, 255).astype('u1')).save(f'{OUT}/lahan.webp', quality=88, method=6)

# ---------------------------------------------------------------- sungai & jalan (medan jarak)
def lines(items):
    im = Image.new('L', (2 * W, 2 * H), 0); dr = ImageDraw.Draw(im)
    for sh, w in items:
        for p in rings(sh, S2):
            if (p[:, 0].max() < 0) or p[:, 0].min() > 2 * W or p[:, 1].max() < 0 or p[:, 1].min() > 2 * H: continue
            dr.line([tuple(q) for q in p], fill=1, width=w)
    return np.array(im) > 0
if hasattr(R, 'jalur'): rivm, roadm, railm, rbigm = R.jalur(SimpleNamespace(**globals()))
else:
    riv = [(s, 1 if (r['scalerank'] or 9) > 4 else 2) for n in R.SUNGAI for r, s in shp(n)
           if s.points and near(s.bbox) and (r['scalerank'] or 9) <= 7]
    rbig = [(s, 2) for n in ('ne_10m_rivers_lake_centerlines',) for r, s in shp(n) if s.points and near(s.bbox) and (r['scalerank'] or 9) <= 5]
    roads = [(s, 1) for r, s in shp('ne_10m_roads') if s.points and near(s.bbox) and r['type'] in ('Major Highway', 'Beltway') and (r['scalerank'] or 9) <= 7]
    rails = [(s, 1) for r, s in shp('ne_10m_railroads') if s.points and near(s.bbox) and (r['scalerank'] or 99) <= 7]
    print('sungai', len(riv), 'jalan', len(roads), 'rel', len(rails))
    rivm, roadm, railm, rbigm = lines(riv), lines(roads), lines(rails), lines(rbig)
def dist(m):
    return np.clip(255 - half(ndi.distance_transform_edt(~m).astype('f4')) / 2 * 24, 0, 255)
Image.fromarray(np.stack([dist(rivm & landm), dist(roadm & landm), dist(railm & landm)], -1).astype('u1')).save(f'{OUT}/jalur.webp', quality=86, method=6)
if hasattr(R, 'jalur_tahun'): R.jalur_tahun(SimpleNamespace(**globals()))    # potongan jalur.webp yang berbeda pada tahun tertentu

# ---------------------------------------------------------------- pemilik wilayah per skenario
CODES = R.KODE
SS = 8; gw, gh = GW * SS, GH * SS; scl = SS / CELL
own = {y: Image.new('L', (gw, gh), 0) for y in R.TAHUN}; drs = {y: ImageDraw.Draw(v) for y, v in own.items()}
for rec, sh in shp('ne_10m_admin_1_states_provinces'):
    if not sh.points or not near(sh.bbox): continue
    rs = list(rings(sh, scl)); o = {y: CODES.index(R.pemilik(rec, y)) for y in own}
    for p in rs:
        if signed_area(p) < 0: continue
        for y in own: drs[y].polygon([tuple(q) for q in p], fill=o[y], outline=o[y])
lm = np.array(Image.fromarray(landm.astype('u1') * 255).resize((gw, gh), Image.BILINEAR)) > 127
if hasattr(R, 'pemilik_wilayah'): own = R.pemilik_wilayah(SimpleNamespace(**globals()))
layers = {}
for y, im in own.items():
    a = np.array(im)
    idx = ndi.distance_transform_edt(a == 0, return_distances=False, return_indices=True); a = a[idx[0], idx[1]]
    blocks = np.where(lm, a, 255).reshape(GH, SS, GW, SS).transpose(0, 2, 1, 3).reshape(GH, GW, -1)
    cnt = np.stack([(blocks == i).sum(-1) for i in range(len(CODES))], -1).astype('f4')
    # sedikit perhalus porsi supaya garis batas awal sub-sel dan tidak bergerigi
    best = cnt.argmax(-1); top = np.sort(cnt, -1); tot = np.maximum(1, cnt.sum(-1))
    integ = np.clip((top[..., -1] - top[..., -2]) / tot, .06, 1)
    near_o = a.reshape(GH, SS, GW, SS)[:, SS // 2, :, SS // 2]
    layers[f'o{y}'] = np.where(cnt.sum(-1) > 0, best, near_o).astype('u1')
    layers[f'i{y}'] = (integ * 255).astype('u1')

# ---------------------------------------------------------------- lapisan sel
strait = Image.new('L', (GW, GH), 0); ds = ImageDraw.Draw(strait)
for a, b in R.SELAT:
    (ax, ay), (bx, by) = proj(*a), proj(*b); ds.line([(ax / CELL, ay / CELL), (bx / CELL, by / CELL)], fill=1, width=2)
strait = np.array(strait) > 0
landc = lf > .42
strait &= ~landc
# danau & waduk kecil bisa dilintasi (lambat): kalau tidak, garis depan tersangkut di genangan
wl_, kw = ndi.label(~(landc | strait)); ws = ndi.sum(~(landc | strait), wl_, range(kw + 1))
strait |= ~(landc | strait) & (ws[wl_] < 26) & (lf > .02)
strait |= ~(landc | strait) & (ndi.binary_fill_holes(landc | strait)) & (ws[wl_] < 26)
walk = landc | strait
lab, k = ndi.label(walk, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]); size = ndi.sum(walk, lab, range(k + 1))
small_i = walk & (size[lab] < 9)
print('sel darat', walk.sum(), 'pulau kecil', small_i.sum(), 'selat', strait.sum())
ec = ndi.map_coordinates(e, [(np.mgrid[0:GH, 0:GW][0] + .5) * H / GH, (np.mgrid[0:GH, 0:GW][1] + .5) * W / GW], order=1)
hi = ndi.maximum_filter(e, 7); lo = ndi.minimum_filter(e, 7); rg = cellmean(hi - lo)
kind = np.where(walk, 1, 0); kind[strait] = 2; kind[small_i] = 3
layers['jenis'] = kind.astype('u1')
layers['gunung'] = np.clip(rg / 900 * 255, 0, 255).astype('u1')
layers['hutan'] = np.clip(cellmean(forest) * 255, 0, 255).astype('u1')
layers['jalan'] = np.clip(cellmean(roadm.astype('f4')) * 255 * 9, 0, 255).astype('u1')
layers['rel'] = np.clip(cellmean(railm.astype('f4')) * 255 * 9, 0, 255).astype('u1')
layers['sungai'] = np.clip(cellmean((rbigm & landm).astype('f4')) * 255 * 5, 0, 255).astype('u1')
layers['kering'] = np.clip(cellmean(arid) * 255, 0, 255).astype('u1')
if hasattr(R, 'lapisan'): R.lapisan(SimpleNamespace(**globals()))    # boleh mengubah isi layers
names = list(layers)
raw = b''.join(layers[n].tobytes() for n in names)
open(f'{OUT}/sel.dat', 'wb').write(gzip.compress(raw, 9, mtime=0))

# ---------------------------------------------------------------- kota
REN = getattr(R, 'GANTI', {})
cities = []
for rec, sh in shp('ne_10m_populated_places'):
    x, y = proj(rec['longitude'], rec['latitude']); x, y = float(x), float(y)
    if not (30 < x < KMW - 30 and 30 < y < KMH - 30): continue
    cap = rec['adm0cap'] == 1 or str(rec['featurecla']).startswith('Admin-0 cap'); pop = float(rec['pop_max'] or 0)
    nm = REN.get(rec['nameascii']) or REN.get(rec['name']) or rec['name_id'] or rec['name']
    cities.append(dict(n=nm.replace('Kota ', ''), x=round(x, 1), y=round(y, 1), p=int(pop / 1000), c=int(cap), en=rec['nameascii']))
cities.sort(key=lambda c: -(c['p'] + 4000 * c['c']))
keep = []
for c in cities:
    dmin = 60 if c['c'] else 95 if c['p'] > 900 else 120
    if c['p'] < 60 and not c['c']: continue
    cx, cy = int(c['x'] / CELL), int(c['y'] / CELL)
    if not walk[max(0, cy - 2):cy + 3, max(0, cx - 2):cx + 3].any() : continue
    if any(math.hypot(c['x'] - q['x'], c['y'] - q['y']) < dmin for q in keep): continue
    # geser ke sel darat terdekat supaya simulasi selalu bisa memakainya
    ys, xs = np.nonzero(walk[max(0, cy - 2):cy + 3, max(0, cx - 2):cx + 3]); xs = xs + max(0, cx - 2); ys = ys + max(0, cy - 2)
    j = np.argmin((xs + .5 - c['x'] / CELL) ** 2 + (ys + .5 - c['y'] / CELL) ** 2); c['s'] = int(ys[j] * GW + xs[j]); keep.append(c)
tambahan = {}
if hasattr(R, 'kota'): keep, tambahan = R.kota(SimpleNamespace(**globals()))
print('kota', len(keep))
json.dump(dict(km=[KMW, KMH], sel=CELL, gw=GW, gh=GH, tex=[W, H], lapisan=names, negara=CODES, kota=keep, **tambahan), open(f'{OUT}/dunia.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ---------------------------------------------------------------- bola dunia untuk menu
if getattr(R, 'BOLA', False):
    bmw = Image.open(f'{SRC}/shadedrelief.jpg').convert('L').resize((2048, 1024), Image.LANCZOS); bmw.save(f'{OUT}/bola.webp', quality=82, method=6)
    wl = Image.new('L', (4096, 2048), 0); dw = ImageDraw.Draw(wl)
    for rec, sh in shp('ne_10m_land'):
        pts = np.array(sh.points); parts = list(sh.parts) + [len(pts)]
        for a, b in zip(parts, parts[1:]):
            q = np.stack([(pts[a:b, 0] + 180) / 360 * 4096, (90 - pts[a:b, 1]) / 180 * 2048], 1); hole = signed_area(q) < 0
            if len(q) > 2: dw.polygon([tuple(t) for t in q], fill=0 if hole else 255)
    wl.resize((2048, 1024), Image.LANCZOS).save(f'{OUT}/bola-darat.webp', quality=80, method=6)
if arg.lihat and hasattr(R, 'lihat'): R.lihat(SimpleNamespace(**globals()))
if arg.debug:
    pal = np.random.RandomState(3).randint(60, 255, (len(CODES), 3)).astype('u1')
    for y in own:
        c = pal[layers[f'o{y}']]; c = (c * (0.4 + .6 * layers[f'i{y}'][..., None] / 255)).astype('u1'); c[~walk] = 20; c[strait] = 255
        Image.fromarray(c).resize((GW * 2, GH * 2), 0).save(f'{SRC}/dbg{y}.png')

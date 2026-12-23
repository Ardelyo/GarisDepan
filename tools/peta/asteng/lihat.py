#!/usr/bin/env python3
"""Gambar pemeriksaan peta Asia Tenggara dari berkas jadinya (bukan dari hasil antara).

Pakai: python3 tools/peta/asteng/lihat.py public/peta/asteng <folder-gambar> [medan|sel|pemilik|potong nama:bujur:lintang:lebar_km[:p]] ...
"""
import os, sys, json, gzip
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bingkai import *

P, D = sys.argv[1], sys.argv[2]; os.makedirs(D, exist_ok=True); buka = lambda n: np.asarray(Image.open(f'{P}/{n}.webp').convert('RGB')).astype('f4'); hal = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
J = json.load(open(f'{P}/dunia.json')) if os.path.exists(f'{P}/dunia.json') else None; L = {}
if J: r = np.frombuffer(gzip.decompress(open(f'{P}/sel.dat', 'rb').read()), 'u1').reshape(-1, GH, GW); L = dict(zip(J['lapisan'], r))
WP = dict(zip(['--', 'NL', 'UK', 'US', 'JP', 'TH', 'IC', 'PT'], [(120, 120, 120), (232, 150, 70), (214, 120, 140), (90, 150, 200), (190, 70, 60), (170, 180, 90), (140, 120, 190), (80, 170, 120)]))
HRF = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()


def medan(kotak=None, besar=1, milik=None):
    """tiruan warna peta; kotak = (x0, y0, x1, y1) piksel tekstur"""
    x0, y0, x1, y1 = kotak or (0, 0, W, H); n = (int((x1 - x0) * besar), int((y1 - y0) * besar)); amb = lambda a, s=1: np.asarray(Image.fromarray(a.astype('u1')).resize(n, Image.BICUBIC, box=(x0 / s, y0 / s, x1 / s, y1 / s))).astype('f4')
    sd = (amb(buka('pantai')[..., 0]) - 128) / 8 * besar; rl = amb(buka('relief')[..., 0]) / 128; lh = amb(buka('lahan'), 2) / 255
    d = hal(sd, -.6, .6)[..., None]; hutan, tinggi, kering = lh[..., 1:2], lh[..., 0:1], lh[..., 2:3]; rn = np.random.RandomState(2).rand(60 + n[1] // 12, 60 + n[0] // 12) * 255; rn = np.asarray(Image.fromarray(rn.astype('u1')).resize(n, Image.BICUBIC)).astype('f4')[..., None] / 255; tutup = hal(hutan * (.62 + .62 * rn), .38, .49); c = np.ones(rl.shape + (3,), 'f4') * (176, 178, 134); c = c * (1 - tutup) + np.array((92, 124, 84)) * tutup; c = c * (1 - kering * .8) + np.array((206, 184, 138)) * kering * .8; t = hal(tinggi, .62, .95); c = c * (1 - .5 * t) + np.array((168, 160, 140)) * .5 * t
    if milik is not None: w = np.array([WP[k] for k in J['negara']], 'f4')[L[f'o{milik}']]; w = np.asarray(Image.fromarray(w.astype('u1')).resize(n, Image.BICUBIC, box=(x0 / 5, y0 / 5, x1 / 5, y1 / 5))).astype('f4'); c = c * .25 + w * .75
    c *= (1 + (np.clip(rl, 0, 2) - 1) * .8)[..., None]; laut = np.array((70, 104, 120)) + np.array((26, 34, 34)) * np.exp(np.minimum(sd, 0) / 14 / besar)[..., None]; c = laut * (1 - d) + c * d
    if os.path.exists(f'{P}/jalur.webp'):
        j = (1 - amb(buka('jalur')) / 255) * 10.625 * besar
        for i, w, col in ((0, .7, (66, 120, 160)), (1, .45, (244, 232, 200)), (2, .55, (46, 30, 30))): a = hal(-j[..., i], -(w * max(1, besar * .6) + .9), -(w * max(1, besar * .6) - .3))[..., None] * d; c = c * (1 - a) + np.array(col) * a
    return Image.fromarray(np.clip(c, 0, 255).astype('u1'))


def tulis(im, x0, y0, s, arti=0, nama=True, lap=True):
    """nama tempat dan nama geografi; s = piksel gambar per satuan peta"""
    d = ImageDraw.Draw(im); k = lambda x, y: ((x - x0) * s, (y - y0) * s); isi = []
    for q in J['kota']:
        X, Y = k(q['x'], q['y'])
        if not (0 <= X < im.width and 0 <= Y < im.height): continue
        r = 4 if q['c'] else 3 if q['a'] > 1 else 2; d.ellipse([X - r, Y - r, X + r, Y + r], fill=(255, 240, 120) if q['c'] else (255, 255, 255), outline=(0, 0, 0))
        if q['a'] < arti: continue
        b = d.textbbox((X + 5, Y - 8), q['n'], font=HRF)
        if any(b[0] < e[2] and b[2] > e[0] and b[1] < e[3] and b[3] > e[1] for e in isi): continue
        isi.append(b); d.text((X + 5, Y - 8), q['n'], font=HRF, fill=(255, 255, 255), stroke_width=2, stroke_fill=(20, 30, 30))
    if lap:
        for q in J['lapangan']: X, Y = k(q['x'], q['y']); d.line([X - 5, Y, X + 5, Y], fill=(120, 230, 255), width=2); d.line([X, Y - 4, X, Y + 4], fill=(120, 230, 255), width=2)
        for q in J['sumber']: X, Y = k(q['s'] % GW * 10 + 5, q['s'] // GW * 10 + 5); d.rectangle([X - 3, Y - 3, X + 3, Y + 3], outline=(255, 120, 40), width=2)
    if nama:
        z = s * 2
        for q in J['nama']:
            if not q['z0'] <= z <= q['z1']: continue
            X, Y = k(q['x'], q['y']); t = q['n'] + (f" {q['m']}" if 'm' in q else ''); w = d.textlength(t, font=HRF); g = Image.new('RGBA', (int(w) + 8, 20)); ImageDraw.Draw(g).text((4, 2), t, font=HRF, fill=(190, 225, 240) if q['j'] in ('laut', 'selat', 'teluk', 'danau', 'sungai') else (250, 214, 150), stroke_width=1, stroke_fill=(20, 40, 50)); g = g.rotate(-q.get('r', 0), expand=True, resample=Image.BICUBIC); im.paste(g, (int(X - g.width / 2), int(Y - g.height / 2)), g)
            if 'm' in q: d.polygon([(X, Y - 5), (X - 5, Y + 4), (X + 5, Y + 4)], outline=(250, 90, 40) if q.get('v') else (240, 240, 240))
    return im


for a in sys.argv[3:] or ('medan', 'sel', 'pemilik'):
    if a == 'medan': im = medan().resize((2000, 1600), Image.LANCZOS); im.save(f'{D}/medan.png')
    elif a == 'pemilik':
        for t in J['tahun']: tulis(medan(milik=t).resize((2400, 1920), Image.LANCZOS), 0, 0, .3, arti=2, nama=False, lap=False).save(f'{D}/pemilik-{t}.png')
    elif a == 'sel':
        for n, v in L.items():
            if n[1:].isdigit(): continue
            c = np.array([(24, 42, 60), (156, 156, 132), (90, 200, 230), (240, 90, 70)], 'u1')[v] if n == 'jenis' else np.random.RandomState(4).randint(50, 255, (64, 3)).astype('u1')[v] if n == 'muson' else np.where((L['jenis'] == 0)[..., None], (24, 42, 60), np.stack([v] * 3, -1)).astype('u1'); Image.fromarray(c).resize((GW * 2, GH * 2), 0).save(f'{D}/sel-{n}.png')
    else:
        n, lo, la, lb, *m = a.split(':'); x, y = [float(v) for v in proj(float(lo), float(la))]; r = float(lb); s = 1200 / (r * 2); x0, y0 = x - r, y - r * .75; bx = (x0 / 2, y0 / 2, (x0 + 2 * r) / 2, (y0 + 1.5 * r) / 2)
        if m and m[0].startswith('sel'):
            v = L[m[0][3:] or 'jenis']; c = np.array([(24, 42, 60), (156, 156, 132), (90, 200, 230), (240, 90, 70)], 'u1')[v] if m[0] in ('sel', 'seljenis') else np.where((L['jenis'] == 0)[..., None], (24, 42, 60), np.stack([v] * 3, -1)).astype('u1'); im = Image.fromarray(c).resize((1200, 900), 0, box=(max(0, x0 / 10), max(0, y0 / 10), min(GW, (x0 + 2 * r) / 10), min(GH, (y0 + 1.5 * r) / 10))); tulis(im, x0, y0, s, nama=False)
        else: im = medan(bx, 1200 / (r), milik=int(m[0]) if m and m[0].isdigit() else None); im = tulis(im, x0, y0, s) if J and not (m and m[0] == 'polos') else im
        im.save(f'{D}/{n}.png')

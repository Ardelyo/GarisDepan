"""Rakit atlas efek pertempuran dari paket partikel Kenney (CC0, sumber di docs/ASET.md).
Pakai: python tools/aset/sprite.py <folder unduhan> src/perang/render/gambar/efek.webp
Atlas 4x4 petak 128 px, urutannya harus sama dengan PETAK di src/perang/render/efek.ts."""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance
S, T = Path(sys.argv[1]), sys.argv[2]; P = S / 'vfx_particle-pack-80-sprites/isi/PNG'; A = S / 'vfx_smoke-particle-assets/isi/PNG'
U = 128
# aslinya putih di atas hitam: kecerahannya menjadi alfa, warnanya diberikan saat dimuat
putih = ['smoke_01', 'smoke_04', 'smoke_07', 'smoke_08', 'scorch_01', 'scorch_02', 'scorch_03', 'dirt_01', 'dirt_02', 'muzzle_01', 'muzzle_04', 'light_01']
warna = [A / f'Explosion/explosion0{i}.png' for i in (0, 3, 6, 8)]
o = Image.new('RGBA', (U * 4, U * 4))
def taruh(i, g):
    g = g.convert('RGBA'); k = g.getbbox(); g = g.crop(k) if k else g; g.thumbnail((U - 8, U - 8), Image.LANCZOS); o.paste(g, (i % 4 * U + (U - g.width) // 2, i // 4 * U + (U - g.height) // 2))
for i, n in enumerate(putih):
    a = Image.open(P / f'{n}.png').convert('RGBA'); h = Image.new('RGBA', a.size, (0, 0, 0, 255)); h.alpha_composite(a)
    g = Image.new('RGBA', a.size, (255, 255, 255, 0)); g.putalpha(h.convert('L')); taruh(i, g)
# api aslinya sewarna kartun: diredupkan supaya serasi dengan peta
for i, f in enumerate(warna): taruh(12 + i, ImageEnhance.Brightness(ImageEnhance.Color(Image.open(f).convert('RGBA')).enhance(.62)).enhance(1.08))
o.save(T, quality=82, method=6)

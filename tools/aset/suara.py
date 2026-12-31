"""Rakit src/audio/berkas/*.mp3 dari rekaman CC0 (sumber di docs/ASET.md).
Pakai: python -I tools/aset/suara.py <folder unduhan> src/audio/berkas
Butuh numpy dan ffmpeg. Hasilnya tetap karena benih acaknya tetap."""
import subprocess, sys
import numpy as np
SR = 44100; SUMBER, TUJUAN = sys.argv[1], sys.argv[2]
TEPI = .3  # detik salinan di kedua ujung berkas putaran; audio.ts memutar bagian tengahnya

def baca(f, a=0., d=None):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SUMBER}/{f}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    i = int(a * SR); return x[i:i + int(d * SR)] if d else x[i:]
def saring(x, lo=0., hi=1e9):
    X = np.fft.rfft(x, len(x) + SR // 4); f = np.fft.rfftfreq(len(x) + SR // 4, 1 / SR)
    if lo: X *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 6)
    if hi < 1e9: X *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X)[:len(x)]
def pudar(x, m=.003, k=.25):
    x = x.copy(); a, b = max(1, int(m * SR)), min(len(x), int(k * SR)); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b) ** 1.6; return x
def keras(x, p=.85): return x / max(1e-9, np.abs(x).max()) * p
def hp(x, g=3.5, dasar=.55):
    """Speaker HP nyaris bisu di bawah 150 Hz: nada bawah diberi harmonik supaya tetap terdengar berat."""
    y = keras(x, 1); return keras(dasar * y + .75 * saring(np.tanh(g * saring(y, 0, 260)), 140, 1400))
def campur(*b):
    n = max(int(t * SR) + len(x) for t, x, _ in b); o = np.zeros(n)
    for t, x, g in b: i = int(t * SR); o[i:i + len(x)] += x * g
    return o
def tulis(nama, x, kbps=80):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f'{TUJUAN}/{nama}.mp3'], input=x.astype(np.float32).tobytes(), check=True)

B = 'bang/isi/'
# ledakan dekat: badan berat + pecahan tajam yang berbeda
badan = [baca('chunky/chunky.mp3', 0, 2.6), baca('kapal/cannon_fire_1.ogg', 0, 2.4), baca('laut/qubodup-NavalBattleSoundSet-cc0/WaterSurfaceExplosion02.wav', 0, 2.3), baca('laut/qubodup-NavalBattleSoundSet-cc0/WaterSurfaceExplosion07.wav', 0, 2.3)]
for i, (b, p) in enumerate(zip(badan, ['bang_03', 'bang_07', 'bang_01', 'bang_09'])):
    tulis(f'ledak{i + 1}', pudar(keras(campur((0, hp(b), .9), (0, keras(baca(f'{B}{p}.ogg')), .45)), .9), .001, .9))
# meriam: letusan sendiri
for i, n in enumerate(['cannon_01', 'cannon_02', 'cannon_04']): tulis(f'meriam{i + 1}', pudar(keras(campur((0, hp(baca(f'{B}{n}.ogg'), 2), .9), (.01, saring(hp(baca('kapal/cannon_fire_1.ogg', 0, 1.6)), 0, 900), .4))), .001, .5))
# gemuruh jauh: udara memakan nada tinggi
jauh = [hp(baca('jauh/muffled.wav', 0, 3.2), 5), hp(baca('jauh2/far.mp3'), 3), hp(saring(baca('kapal/cannon_hit_1.ogg', 0, 3.4), 0, 700), 3)]
for i, x in enumerate(jauh): tulis(f'jauh{i + 1}', pudar(keras(saring(x, 60, 1100), .8), .01, 1.1), 64)
# senapan Mosin: tiap tembakan dipotong dari satu rekaman
mosin = [baca('senapan/isi/sounds/mosin.wav', a - .03, 1.1) for a in (.44, 3.56, 8.84)]
for i, x in enumerate(mosin): tulis(f'senapan{i + 1}', pudar(keras(saring(x, 90), .8), .001, .5), 64)
tulis('pesawat', pudar(keras(saring(baca('bsb/2478.ogg', 3.6, 6.2), 70), .8), 1., 2.2))
# antarmuka: sakelar kecil dan kertas peta, bukan nada
tulis('klik', pudar(keras(saring(baca('seratus/isi/switch_01.ogg'), 200, 6000), .6), .001, .06), 64)
tulis('perintah', pudar(keras(campur((0, keras(baca('seratus/isi/paper_02.ogg')), .55), (.24, keras(baca('seratus/isi/wooden_02.ogg')), .5)), .6), .004, .1), 64)
# genderang: satu keluarga bunyi untuk kabar baik, kabar genting, pembuka, dan penutup
gd = 'genderang/drum.wav'; pukul = pudar(hp(baca(gd, 3.9, .9), 9, .16), .002, .5); snare = keras(baca('bsb/2304.ogg')); gulung = keras(baca('bsb/2401.ogg', 0, 3.4))
tulis('rebut', pudar(keras(campur((0, snare, .55), (.16, snare, .4), (.32, snare, .75), (.32, pukul, .8))), .001, .4))
tulis('genting', pudar(keras(campur((0, pukul, 1.), (.42, pukul, .7), (.42, saring(jauh[2], 90, 1000), .5))), .001, 1.2))
tulis('buka', pudar(keras(campur((0, gulung, .5), (3.0, pukul, 1.), (3.0, saring(jauh[1], 60, 1000), .6))), .01, 1.2))
tulis('tutup', pudar(keras(campur((0, pukul, .9), (.75, pukul, .65), (1.5, pukul, .45))), .001, .7))
# putaran suasana: ditata melingkar, jadi ujungnya bertemu pangkalnya tanpa sambungan
def lingkar(det, isi, benih):
    R = np.random.default_rng(benih); n = int(det * SR); o = np.zeros(n)
    for jumlah, sumber, g0, g1 in isi:
        for k in range(jumlah):
            x = sumber[R.integers(len(sumber))]; x = np.interp(np.arange(0, len(x), R.uniform(.82, 1.2)), np.arange(len(x)), x); i = int((k + R.uniform(0, .9)) / jumlah * n)
            np.add.at(o, (np.arange(len(x)) + i) % n, x * R.uniform(g0, g1))
    return o
def tulisLingkar(nama, x, kbps=64): e = int(TEPI * SR); tulis(nama, keras(np.concatenate([x[-e:], x, x[:e]]), .8), kbps)
sj = [pudar(saring(x, 50, 900), .02, 1.) for x in jauh]; ss = [pudar(saring(x, 200, 1700), .001, .5) for x in mosin]
tulisLingkar('garis', lingkar(20, [(26, sj, .25, .9), (22, ss, .02, .09)], 1941))
tulisLingkar('sengit', lingkar(16, [(34, sj, .35, 1.), (12, [pudar(hp(baca(f'{B}{n}.ogg')), .001, .4) for n in ('cannon_01', 'cannon_02', 'bang_03')], .15, .4), (70, ss, .05, .22)], 1945))

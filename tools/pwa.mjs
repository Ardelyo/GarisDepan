/** Daftar precache: tiap berkas hasil build beserta hash isinya, disuntikkan ke sw.js. Hash daftar itulah versi aplikasi. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** sw.js tidak menyimpan dirinya sendiri; galat.html hanya dipakai bungkus Android bila WebView terlalu tua. */
export const TAK_DISIMPAN = ['sw.js', 'galat.html'];
/** Tanpa berkas ini satu peta tidak bisa dibuka, jadi build yang kehilangan salah satunya tidak boleh dirilis. */
const PETA = ['dunia.json', 'sel.dat', 'relief.webp', 'pantai.webp', 'jalur.webp', 'lahan.webp'];
export const WAJIB = ['index.html', ...PETA.map((f) => `peta/${f}`), ...PETA.map((f) => `peta/asia/${f}`), ...[...PETA, 'laut.webp', 'tanah.webp'].map((f) => `peta/asteng/${f}`), ...[...PETA, 'kota.webp', 'rupa.json'].map((f) => `peta/surabaya/${f}`)];
const hash = (d) => createHash('sha256').update(d).digest('hex').slice(0, 32);

export function daftarBerkas(dist) {
  const o = {};
  for (const f of readdirSync(dist, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).sort()) if (statSync(join(dist, f)).isFile() && !TAK_DISIMPAN.includes(f) && !f.endsWith('.map')) o[f] = hash(readFileSync(join(dist, f)));
  return o;
}

/** petak rel dan sungai yang disebut data peta, satu gambar per tahun */
function petakTahun(dist) {
  return ['peta/', 'peta/asia/'].flatMap((d) => { let j; try { j = JSON.parse(readFileSync(join(dist, d, 'dunia.json'), 'utf8')); } catch { return []; } return (j.jalurTahun?.tahun ?? []).map((t) => `${d}jalur-${t}.webp`); });
}

/** Tulis daftar ke dist/sw.js. Gagal keras bila penandanya hilang: sw.js tanpa daftar berarti offline mati diam-diam. */
export function rakitSW(dist) {
  const daftar = daftarBerkas(dist), jalur = join(dist, 'sw.js'), asal = readFileSync(jalur, 'utf8');
  for (const w of [...WAJIB, ...petakTahun(dist)]) if (!daftar[w]) throw new Error(`precache: ${w} tidak ada di ${dist}`);
  const jadi = asal.replace('{/*DAFTAR*/}', () => JSON.stringify(daftar)).replace("'dev'/*VERSI*/", () => `'${hash(JSON.stringify(daftar)).slice(0, 12)}'`);
  if (jadi.includes('/*DAFTAR*/') || jadi.includes('/*VERSI*/')) throw new Error('precache: penanda di public/sw.js berubah');
  writeFileSync(jalur, jadi); return daftar;
}

export function pwa() {
  let dist = '';
  return { name: 'gd-precache', apply: 'build', configResolved(c) { dist = resolve(c.root, c.build.outDir); }, closeBundle: { sequential: true, order: 'post', handler() { rakitSW(dist); } } };
}

/** Semua peramban yang bisa menjalankan permainan ini membaca woff2; salinan .woff dari @fontsource hanya menambah isi APK dan precache. */
export function hanyaWoff2() {
  return { name: 'gd-woff2', enforce: 'pre', transform(kode, id) { if (/@fontsource.*\.css/.test(id)) return { code: kode.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), map: null }; } };
}

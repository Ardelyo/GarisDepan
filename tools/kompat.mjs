/**
 * Pemindai kompatibilitas: mencari sintaks, API, dan CSS di hasil build yang butuh Chromium/WebView lebih baru dari batas
 * di capacitor.config.json (android.minWebViewVersion). `node tools/kompat.mjs [folder dist]` mencetak tabelnya; uji pwa memakainya sebagai pagar.
 * Yang dicatat adalah versi Chromium pertama yang mendukung. Pola sengaja longgar: lebih baik salah tuduh daripada layar hitam di HP pemain.
 * `aman` = WebView lama mengabaikannya tanpa merusak apa pun, atau aturan CSS yang sama sudah memberi nilai cadangan untuk properti itu.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** [versi, nama, pola, aman?] */
const JS = [
  [58, 'IndexedDB 2 getAll', /\.getAll\(/], [61, 'modul ES', /\bimport\(|\bimport\{/], [69, 'OffscreenCanvas', /\bOffscreenCanvas\b/],
  [72, 'medan kelas', /class[^{]*\{(?:static )?[\w$#]+=/], [74, 'medan privat #', /this\.#\w/], [80, 'CompressionStream', /\b(?:De)?[cC]ompressionStream\b/], [80, '?. dan ??', /[\w$)\]]\?\.[A-Za-z_$([]|[^?]\?\?[^?=]/],
  [84, 'metode privat #', /[;{}]#\w+\([^)]*\)\{/], [84, 'WeakRef', /\bWeakRef\b/], [86, 'replaceChildren', /\.replaceChildren\(/], [102, 'inert', /\.inert=/], [105, 'checkVisibility', /\.checkVisibility\(/], [85, '??= ||= &&=', /\?\?=|\|\|=|&&=/], [85, 'replaceAll', /\.replaceAll\(/], [85, 'Promise.any', /Promise\.any\(/],
  [89, 'await tingkat atas', /^(?:import[^;]*;|const [^;]*;)*await /], [90, 'bendera regex d', /\/[gimsuy]*d[gimsuy]*\.(?:exec|test)\(/], [91, '#x in objek', /#\w+ in /],
  [92, 'Array/String.at', /\.at\(-?[\w$]/], [92, 'crypto.randomUUID', /\brandomUUID\b/], [93, 'Object.hasOwn', /Object\.hasOwn\b/], [93, 'Error cause', /Error\([^()]*,\{cause:/], [94, 'blok static', /static\{/],
  [97, 'findLast', /\.findLast(?:Index)?\(/], [98, 'structuredClone', /\bstructuredClone\(/], [99, 'canvas roundRect', /\.roundRect\(/], [99, 'canvas letterSpacing', /\.(?:letterSpacing|wordSpacing|fontKerning|textRendering)=/, 1], [99, 'canvas reset', /ctx\.reset\(\)/], [99, 'createConicGradient', /\.createConicGradient\(/],
  [103, 'AbortSignal.timeout', /AbortSignal\.timeout\(/], [105, 'setHTML', /\.setHTML\(/], [110, 'toSorted dkk', /\.(?:toSorted|toReversed|toSpliced|with)\((?!out)/], [111, 'startViewTransition', /startViewTransition/], [114, 'popover', /\.showPopover\(/], [117, 'groupBy', /(?:Object|Map)\.groupBy\(/],
  [119, 'Promise.withResolvers', /withResolvers/], [122, 'metode Set', /\.(?:isSubsetOf|symmetricDifference|isDisjointFrom)\(/],
];
const CSS = [
  [69, 'env()', /\benv\(/], [76, 'backdrop-filter', /[;{]backdrop-filter:/, 1], [79, 'min() max() clamp()', /\b(?:min|max|clamp)\(/], [84, 'gap pada flex', /display:(?:inline-)?flex[^}]*[;{]?gap:/], [86, ':focus-visible', /:focus-visible/, 1], [87, 'inset', /[;{]inset:/],
  [87, 'text-underline-offset, text-decoration-thickness', /text-(?:underline-offset|decoration-thickness)/, 1], [88, 'aspect-ratio', /[;{]aspect-ratio:/], [88, ':is() :where()', /:(?:is|where)\(/], [90, 'overflow:clip', /overflow(?:-[xy])?:clip/], [93, 'accent-color', /accent-color:/, 1], [99, '@layer', /@layer/],
  [104, 'translate/rotate/scale berdiri sendiri', /[;{](?:translate|rotate|scale):/], [104, 'media rentang', /@media[^{]*[<>]=?/], [105, ':has()', /:has\(/], [105, '@container', /@container/], [108, 'dvh svh lvh', /\d[dsl]v[hw]\b/], [111, 'color-mix oklch', /color-mix\(|oklch\(|oklab\(/], [114, 'text-wrap', /text-wrap:/, 1],
  [117, 'transition-behavior, @starting-style', /allow-discrete|@starting-style/], [120, 'mask tanpa awalan', /(?:^|[;{])mask(?:-image)?:/], [120, 'CSS bersarang', /[;{]&/], [123, 'light-dark()', /light-dark\(/],
];

/** Nilai CSS yang tak dikenal hanya membatalkan satu deklarasi: cukup bila deklarasi sebelumnya di aturan yang sama sudah mengisi properti itu. */
const adaCadangan = (isi, i) => { const awal = isi.lastIndexOf('{', i) + 1, d = isi.slice(awal, i).split(';'), prop = /^\s*([\w-]+):/.exec(d.pop() ?? '')?.[1]; return !!prop && d.some((q) => q.trim().startsWith(prop + ':')); };

export function pindai(dist) {
  const temu = [];
  for (const f of readdirSync(dist, { recursive: true }).map(String).filter((f) => /\.(js|css)$/.test(f))) {
    const isi = readFileSync(join(dist, f), 'utf8'), css = f.endsWith('.css');
    for (const [versi, nama, pola, aman] of css ? CSS : JS) {
      let m = null, lolos = !!aman; for (const q of isi.matchAll(new RegExp(pola, 'g'))) { const c = lolos || (css && adaCadangan(isi, q.index + (/^[;{]/.test(q[0]) ? 1 : 0))); if (!m || !c) m = { i: q.index, n: q[0].length, aman: c }; if (!c) break; }
      if (m) temu.push({ versi, nama, berkas: f, aman: m.aman, cuplik: isi.slice(Math.max(0, m.i - 24), m.i + m.n + 24).replace(/\s+/g, ' ') });
    }
  }
  return temu.sort((a, b) => b.versi - a.versi);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const t of pindai(process.argv[2] ?? 'dist')) console.log(String(t.versi).padStart(4), t.aman ? 'aman ' : 'wajib', t.nama.padEnd(34), t.berkas.replace(/^assets./, '').padEnd(24), t.cuplik.slice(0, 90));
}

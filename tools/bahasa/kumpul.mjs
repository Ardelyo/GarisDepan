// Kumpulkan semua teks tampil di src/perang. Tiap templat ditulis dengan {0}, {1}, ... untuk bagian yang berubah.
import ts from 'typescript'; import fs from 'node:fs'; import path from 'node:path';
const jalan = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? jalan(`${d}/${e.name}`) : /\.ts$/.test(e.name) ? [`${d}/${e.name}`] : []);
const kode = t => !/[A-Za-z]{2}/.test(t) || /;(?! \p{L})|#|px\b|rgba?\(|^\.|=>|precision |gl_|^\s*[MmLl]-?\d|^gd-|<\/?\w|\b(uniform|varying|vec[234])\b|https?:/u.test(t);
/** @returns Map teks -> berkas pertamanya */
export function kumpul(akar = 'src/perang') {
  const o = new Map(); const catat = (t, f) => { t = t.trim(); if (t && !kode(t) && !o.has(t)) o.set(t, f); };
  for (const f of jalan(akar)) {
    const s = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true), k = path.relative(akar, f).replace(/\\/g, '/');
    const v = n => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n)) return;
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) catat(n.text, k);
      else if (ts.isTemplateExpression(n)) catat(n.head.text + n.templateSpans.map((q, i) => `{${i}}${q.literal.text}`).join(''), k);
      ts.forEachChild(n, v);
    }; v(s);
  }
  return o;
}
if (process.argv[1]?.endsWith('kumpul.mjs')) for (const [t, f] of kumpul()) console.log(`${f}\t${JSON.stringify(t)}`);

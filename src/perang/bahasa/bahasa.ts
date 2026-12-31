/**
 * Bahasa tampilan. Semua teks di kode, simulasi, dan simpanan tetap Indonesia; penerjemahan hanya terjadi saat teks digambar.
 * Karena itu mengganti bahasa tidak mengubah jalannya perang, dan simpanan lama terbuka dalam bahasa mana pun.
 */
export type Bahasa = 'id' | 'en';
export const BAHASA: [Bahasa, string][] = [['id', 'Indonesia'], ['en', 'English']];
interface Pola { bagian: string[]; urut: number[]; ke: string; bobot: number; ciri: string }
interface Kamus { layar: Map<string, string>; nama: Map<string, string>; pola: Pola[]; polaNama: Pola[] }
let kini: Bahasa = 'id', kamus: Kamus | null = null, kamusEn: Kamus | null = null;
let cache = new Map<string, string>(), cacheNama = new Map<string, string>();
/** teks yang tidak ditemukan terjemahannya; dibaca uji */
export const luput = new Set<string>();

/** Kata sifat bangsa: "pasukan Jerman" menjadi "German troops". */
const SIFAT: Record<string, string> = { Jerman: 'German', Soviet: 'Soviet', 'Uni Soviet': 'Soviet', Britania: 'British', 'Britania Raya': 'British', Prancis: 'French', Italia: 'Italian', Polandia: 'Polish', Spanyol: 'Spanish', Portugal: 'Portuguese', Irlandia: 'Irish', Islandia: 'Icelandic', Norwegia: 'Norwegian', Swedia: 'Swedish', Finlandia: 'Finnish', Denmark: 'Danish', Belanda: 'Dutch', Belgia: 'Belgian', Swiss: 'Swiss', Slowakia: 'Slovak', Hungaria: 'Hungarian', Rumania: 'Romanian', Yugoslavia: 'Yugoslav', Bulgaria: 'Bulgarian', Yunani: 'Greek', Turki: 'Turkish', Estonia: 'Estonian', Latvia: 'Latvian', Lituania: 'Lithuanian', Irak: 'Iraqi', Iran: 'Iranian', Saudi: 'Saudi', 'Arab Saudi': 'Saudi', Vichy: 'Vichy', 'Prancis Vichy': 'Vichy French', Jepang: 'Japanese', Tiongkok: 'Chinese', 'Komunis Tiongkok': 'Chinese Communist', Amerika: 'American', 'Amerika Serikat': 'American', 'Hindia Belanda': 'Dutch East Indies', Filipina: 'Philippine', Thailand: 'Thai', Mongolia: 'Mongolian', Indocina: 'Indochinese', 'Indocina Prancis': 'Indochinese', Persemakmuran: 'Commonwealth', 'Persemakmuran Britania': 'Commonwealth', 'Inggris-India': 'British-Indian', Republik: 'Republican', 'Republik Indonesia': 'Republican', 'Amerika-Filipina': 'American-Filipino', 'pasukan Ma': 'Ma clan', 'Keluarga Ma': 'Ma clan' };
const BULAN: Record<string, string> = { Januari: 'January', Februari: 'February', Maret: 'March', April: 'April', Mei: 'May', Juni: 'June', Juli: 'July', Agustus: 'August', September: 'September', Oktober: 'October', November: 'November', Desember: 'December' };
const WAKTU: Record<string, string> = { pagi: 'morning', siang: 'midday', sore: 'afternoon', malam: 'night' };
const TANGGAL = new RegExp(`^(\\d{1,2}) (${Object.keys(BULAN).join('|')})(?: (\\d{4}))?(?:, (pagi|siang|sore|malam))?$`);
/** angka gaya Indonesia, dengan tanda dan satuan kecil yang boleh menempel: "1.200", "4,02", "−3,5", "40%", "2×" */
const ANGKA = /^([+−\-±]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?([%×]?)$/;

export function baca(teks: string): [string, string][] {
  const o: [string, string][] = [];
  for (const b of teks.split(/\r?\n/)) { if (!b || b[0] === '#') continue; const i = b.indexOf(' => '); if (i < 0) throw new Error(`baris kamus tanpa " => ": ${b}`); o.push([b.slice(0, i).replace(/\\n/g, '\n'), b.slice(i + 4).replace(/\\n/g, '\n')]); }
  return o;
}
function susun(isi: [string, string][]): [Map<string, string>, Pola[]] {
  const m = new Map<string, string>(), p: Pola[] = [];
  for (const [k, v] of isi) {
    if (!/\{\d\}/.test(k)) { if (!m.has(k)) m.set(k, v); continue; }
    const bagian = k.split(/\{\d\}/), urut = [...k.matchAll(/\{(\d)\}/g)].map(q => +q[1]);
    p.push({ bagian, urut, ke: v, bobot: bagian.join('').length, ciri: [...bagian].sort((a, b) => b.length - a.length)[0] });
  }
  return [m, p.sort((a, b) => b.bobot - a.bobot || a.urut.length - b.urut.length)];
}
export function susunKamus(layar: string, nama: string, sejarah: string): Kamus { const [l, pola] = susun(baca(layar + '\n' + sejarah)), [n, polaNama] = susun(baca(nama)); return { layar: l, nama: n, pola, polaNama }; }

const besar = (t: string) => t && t[0].toUpperCase() + t.slice(1);
const jamak = (t: string) => /(s|men)$/i.test(t) ? t : /[^aeiou]y$/.test(t) ? t.slice(0, -1) + 'ies' : t + 's';
const urutan = (t: string) => { const n = +(/(\d+)$/.exec(t)?.[1] ?? NaN); return isNaN(n) ? t : t + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'); };
function angka(t: string): string | null { const q = ANGKA.exec(t); if (!q) return null; return `${q[1]}${q[2].replace(/\./g, ',')}${q[3] ? '.' + q[3] : ''}${q[4]}`; }

/** Isian yang memuat batas kalimat hanya sah bila polanya sendiri mengakhiri kalimat di depannya. */
function cocok(p: Pola, s: string): string[] | null {
  const { bagian: b } = p, z = b.length - 1; if (!s.startsWith(b[0]) || !s.endsWith(b[z]) || s.length < p.bobot + z) return null;
  const isi: string[] = []; let i = b[0].length;
  for (let k = 1; k <= z; k++) {
    let j = k === z ? s.length - b[z].length : b[k] ? s.indexOf(b[k], i + 1) : i + 1; if (j <= i && !(k === z && j === i)) return null; if (j === i) return null;
    const v = s.slice(i, j); if (v.includes('\n') || /[.!?] \S/.test(v) && !/[.:] $/.test(b[k - 1])) return null; isi.push(v); i = j + b[k].length;
  }
  return isi;
}
/** sebutan umum satuan: huruf kecil di tengah kalimat */
const UMUM = /^(Corps|Battalion|Division|Company|Companies|Brigade|Regiment)$/;
const satu = (t: string) => t === '1' || t === '1,0' || t === 'Satu';
function isikan(p: Pola, isi: string[]): string {
  const nilai: string[] = []; p.urut.forEach((u, k) => { nilai[u] = isi[k]; });
  const bil = isi.find(t => ANGKA.test(t.trim())) ?? '';
  return p.ke.replace(/\{(\d)(?::(\w))?\}/g, (_, n: string, g: string | undefined, letak: number) => {
    const t = nilai[+n] ?? ''; if (g === 'a') return SIFAT[t] ?? alih(t, true); if (g === 'o') return urutan(t);
    const u = alih(t, true), h = letak && !/[.!?:] $/.test(p.ke.slice(0, letak)) && UMUM.test(u) ? u[0].toLowerCase() + u.slice(1) : u; return g === 's' ? satu(bil) || satu(nilai[0]) ? h : jamak(h) : g === 'p' ? jamak(h) : g === 'c' ? besar(h) : h;
  }).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a: string, b: string) => satu(bil) ? a : b);
}
function pasti(t: string, dalam: boolean): string | undefined {
  const K = kamus!, a = dalam ? K.nama : K.layar, b = dalam ? K.layar : K.nama, h = a.get(t) ?? b.get(t); if (h !== undefined) return h;
  const c = angka(t); if (c !== null) return c;
  const d = TANGGAL.exec(t); if (d) return `${d[1]} ${BULAN[d[2]]}${d[3] ? ' ' + d[3] : ''}${d[4] ? ', ' + WAKTU[d[4]] : ''}`;
  const k = t[0].toLowerCase() + t.slice(1); if (k !== t) { const v = K.layar.get(k); if (v !== undefined) return besar(v); }
  return undefined;
}
/** isian nama tidak pernah memuat kata kerja: "Korps Infanteri XVIII keluar dari kepungan" adalah kalimat, bukan nama korps */
const bernama = (t: string) => t.split(' ').every(q => !/^\p{Ll}/u.test(q) || /^(dan|van|de|der|den|la|ke-\d+)$/.test(q));
/** @param nama hanya untuk pola nama */
function polakan(t: string, daftar: Pola[], nama = false) { for (const p of daftar) { if (!t.includes(p.ciri)) continue; const isi = cocok(p, t); if (isi && (!nama || isi.every(bernama))) return isikan(p, isi); } return undefined; }
/** @param dalam teks ini isian sebuah kalimat, jadi nama tempat didahulukan */
function alih(s: string, dalam: boolean): string {
  const t = s.trim(); if (!t || !/[\p{L}\d]/u.test(t)) return s;
  if (t !== s) { const i = s.indexOf(t); return s.slice(0, i) + alih(t, dalam) + s.slice(i + t.length); }
  const h = pasti(t, dalam); if (h !== undefined) return h;
  // kalimat demi kalimat dulu: "Garis X lepas. Gores Y."
  const K = kamus!, dua = /^(.+?[.!?]) (?=[\p{Lu}\d])(.+)$/su.exec(t);
  const p = polakan(t, K.polaNama, true) ?? polakan(t, K.pola); if (p !== undefined) return p;
  if (t.includes('\n')) return t.split('\n').map(q => alih(q, dalam)).join('\n');
  if (dua) return `${alih(dua[1], false)} ${alih(dua[2], false)}`;
  const titik = /^(.+)([.:])$/s.exec(t); if (titik) { const q = pasti(titik[1], dalam) ?? polakan(titik[1], K.pola); if (q !== undefined) return q + titik[2]; }
  const koma = /^(.+?)(, | · |\/)(.+)$/s.exec(t); if (koma && !/^\d+$/.test(koma[1])) return alih(koma[1], dalam) + koma[2] + alih(koma[3], dalam);
  const bil = /^([+−\-±]?[\d.,]*\d[%×]?) (.+)$/s.exec(t); if (bil) { const a = angka(bil[1]); if (a !== null) { const h = alih(bil[2], dalam); return `${a} ${!satu(a) && UMUM.test(besar(h)) ? jamak(h) : h}`; } }
  if (/\p{Ll}{2}/u.test(t)) luput.add(t); return t;
}
/** terjemahkan sebuah tulisan layar */
export function tr(s: string): string { if (kini === 'id' || !kamus || !s) return s; let h = cache.get(s); if (h === undefined) { if (cache.size > 6000) cache = new Map(); cache.set(s, h = alih(s, false)); } return h; }
/** terjemahkan nama tempat, negara, atau satuan */
export function trNama(s: string): string { if (kini === 'id' || !kamus || !s) return s; let h = cacheNama.get(s); if (h === undefined) { if (cacheNama.size > 6000) cacheNama = new Map(); const K = kamus; cacheNama.set(s, h = K.nama.get(s) ?? polakan(s, K.polaNama, true) ?? s); } return h; }

export const bahasa = () => kini;
export const lokal = () => kini === 'en' ? 'en-US' : 'id-ID';
/** Bahasa HP; selain Indonesia dan Melayu memakai Inggris. */
export function bahasaHp(): Bahasa { const b = (typeof navigator === 'undefined' ? 'id' : navigator.languages?.[0] ?? navigator.language ?? 'id').toLowerCase(); return /^(id|in|ms|jv|su)\b/.test(b) ? 'id' : 'en'; }
export function pakaiKamus(b: Bahasa, k: Kamus | null) { kini = b; kamus = k; cache = new Map(); cacheNama = new Map(); if (typeof document !== 'undefined') document.documentElement.lang = b; }
/** Kamus dimuat hanya bila dipakai. */
export async function pilihBahasa(b: Bahasa) {
  if (b === 'en' && !kamusEn) { const [l, n, s] = await Promise.all([import('./en-layar.txt?raw'), import('./en-nama.txt?raw'), import('./en-sejarah.txt?raw')]); kamusEn = susunKamus(l.default, n.default, s.default); }
  pakaiKamus(b, b === 'en' ? kamusEn : null);
}

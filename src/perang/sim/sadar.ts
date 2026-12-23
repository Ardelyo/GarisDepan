/**
 * Kesadaran korps. Tiap korps menilai keadaannya sendiri (imbangan kekuatan, sayap, lebar koridor suplai),
 * memilih niat, lalu bertindak dalam batas perintahnya. Niat dan alasannya ditampilkan ke pemain.
 * Murni logika dan deterministik: tidak memakai angka acak, jadi dua kali memuat simpanan yang sama memberi hasil yang sama.
 */
import { NEGARA, T } from './negara';
import type { Korps, Sim } from './sim';
import { Satuan, jarak, satuan } from './skala';

export type Niat = 'tahan' | 'sayap' | 'bantu' | 'istirahat' | 'lentur' | 'lolos' | 'terobos' | 'kejar';
export interface Sadar {
  niat: Niat; /** hari niat ini dimulai */ sejak: number; /** hari penilaian berikutnya */ nanti: number;
  /** daya lawan dan kawan dalam 130 km */ lawan: number; kawan: number;
  /** sayap kiri/kanan (dilihat dari arah hadap) tanpa korps kawan padahal ada lawan */ kiri: boolean; kanan: boolean;
  /** lebar tersempit koridor suplai yang diapit musuh, km; 999 = lapang */ leher: number;
  /** berapa hari ancaman terkepung sudah disadari */ cemas: number;
  /** titik tujuan niat, dan korps yang dibantu */ x: number; y: number; untuk: number; /** jeda sebelum boleh mundur lentur lagi */ jeda: number; /** mundur karena suplai habis, bukan karena lawan */ lapar?: boolean;
  /** penilaian berturut-turut dengan sayap yang sama terbuka: negatif kiri, positif kanan */ buka?: number;
}
const SELANG = .5;
export const baru = (hari: number, id: number): Sadar => ({ niat: 'tahan', sejak: hari, nanti: hari + (id % 8) / 8 * SELANG, lawan: 0, kawan: 0, kiri: false, kanan: false, leher: 999, cemas: 0, x: 0, y: 0, untuk: 0, jeda: 0 });

/** Seberapa cepat komandan bertindak tanpa menunggu perintah, 0..1: mutu negara, pengalaman, dan watak komandannya. */
export function inisiatif(u: Korps) { const watak = ((Math.imul(u.id, 2654435761) >>> 0) % 1000) / 1000; return Math.max(.15, Math.min(1, (NEGARA[u.nat].mutu - .45) * 1.05 + .25 * u.xp + .3 * watak)); }

/** Lebar koridor suplai di belakang korps: menyusuri jalur suplai, mengukur ke kiri dan kanan sampai tanah musuh. Laut bukan jepitan. */
function ukurLeher(s: Sim, u: Korps): number {
  const a = s.jarakSup[u.nat], K = s.K, w = K.w; if (!a?.length) return 999; let j = K.idx(u.x, u.y); if (!(a[j] < 1e8)) { // kotak suplai 20 km bisa tercatat milik musuh padahal korpsnya di tepi tanah kawan: mulai dari tetangga yang tersuplai, sama dengan supDi
    let b = -1; for (const d of [1, -1, w, -w]) if (a[j + d] < 1e8 && (b < 0 || a[j + d] < a[b])) b = j + d; if (b < 0) return s.apakahTerkepung(u) ? 0 : 999; j = b;
  }
  let min = 999, px = u.x, py = u.y;
  for (let k = 0; k < 12; k++) {
    let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if (a[j + d] < a[b]) b = j + d; if (b === j) break; j = b;
    const x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20, L = Math.hypot(x - px, y - py) || 1, nx = -(y - py) / L, ny = (x - px) / L; px = x; py = y; if (k < 2) continue;
    const tepi = (t: number) => { for (let q = 10; q <= 70; q += 10) { const c = s.sel(x + nx * q * t, y + ny * q * t); if (!s.D.walk[c]) return 999; if (s.musuh(u.nat, s.M.milik[c])) return q; } return 999; };
    const p = tepi(1); if (p < 999) { const q = tepi(-1); if (q < 999) min = Math.min(min, p + q); }
  }
  return min;
}

/** Nilai keadaan satu korps dan pilih niatnya. */
export function nilai(s: Sim, u: Korps) {
  const z = u.sadar ??= baru(s.hari, u.id); if (s.hari < z.nanti) return; z.nanti = s.hari + SELANG;
  if (u.keadaan === 'laut' || u.evak) { ubah(s, u, 'tahan'); z.cemas = 0; return; }
  let lawan = 0, kawan = 0, ki = false, ka = false, mki = false, mka = false; let letih: Korps | null = null, segar: Korps | null = null, dl = 120, ds = 120;
  for (const v of s.U) {
    if (v === u || v.keadaan === 'laut') continue; const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy); if (d > 150) continue;
    const sisi = d > 12 ? (u.hx * dy - u.hy * dx) / d : 0; // > 0 = kanan arah hadap (y ke bawah)
    if (s.kawan(u.nat, v.nat)) {
      if (d < 130) kawan += s.daya(v) * (v.keadaan === 'mundur' ? .3 : 1); if (d < 115) { if (sisi > .45) ka = true; if (sisi < -.45) ki = true; }
      if (v.nat === u.nat && !v.op && !v.jaga && !v.jalur && v.keadaan === 'garis') {
        if (v.org < .46 && v.tempur > .12 && d < dl) { dl = d; letih = v; }
        if (v.org > .72 && v.sup > .5 && v.tempur < .1 && d < ds && (v.sadar?.niat ?? 'tahan') === 'tahan') { ds = d; segar = v; }
      }
    } else if (s.musuh(u.nat, v.nat)) { if (d < 130) lawan += s.daya(v); if (sisi > .45) mka = true; if (sisi < -.45) mki = true; }
  }
  const diri = s.daya(u); z.lawan = lawan; z.kawan = kawan + diri; z.kiri = mki && !ki; z.kanan = mka && !ka; z.leher = ukurLeher(s, u);
  if (u.keadaan === 'mundur') { ubah(s, u, 'tahan'); z.cemas = 0; z.buka = 0; return; }
  const kepung = s.apakahTerkepung(u), ini = inisiatif(u), r = lawan / Math.max(.05, z.kawan), umur = s.hari - z.sejak;
  z.cemas = z.leher < 75 && lawan > 0 ? Math.min(5, z.cemas + SELANG) : z.leher > 200 ? 0 : Math.max(0, z.cemas - SELANG * 2);
  const sisi = z.kiri === z.kanan || u.jalur ? 0 : z.kanan ? 1 : -1; z.buka = sisi === 0 ? 0 : sisi * (z.buka ?? 0) > 0 ? (z.buka ?? 0) + sisi : sisi;
  // perintah pemain didahulukan: korps yang disuruh bertahan di satu titik atau menyerang tidak pergi sendiri
  if (u.op || u.jaga || u.jalur || (s.dipegang(u) && s.patuh)) { ubah(s, u, 'tahan'); return; }
  if (kepung) { const t = keluar(s, u); if (t && u.org > .22) { z.x = t[0]; z.y = t[1]; ubah(s, u, 'terobos'); return; } ubah(s, u, 'tahan'); return; }
  if (z.niat === 'lolos' && z.leher < 110 && umur < 6 && Math.hypot(z.x - u.x, z.y - u.y) > 16) return;
  // kesadaran datang terlambat pada komandan yang ragu, jadi pengepungan cepat tetap berhasil
  if (z.leher < 75 && z.cemas > .5 + 3.2 * (1 - ini) && r > .8) { const t = belakang(s, u, 150); if (t) { z.x = t[0]; z.y = t[1]; ubah(s, u, 'lolos'); return; } }
  if (z.niat === 'istirahat' && u.org < .72 && umur < 14) { // garis yang ikut bergeser tidak boleh menyusul korps yang sedang memulihkan diri
    if (u.tempur > .08 && Math.hypot(z.x - u.x, z.y - u.y) < 45) { const t = belakang(s, u, 90, true); if (t) { z.x = t[0]; z.y = t[1]; } } return;
  }
  if (z.niat === 'bantu') { const v = s.uMap.get(z.untuk); if (v && v.sadar?.niat === 'istirahat' && u.org > .4) return; }
  if (z.niat === 'lentur' && (z.lapar ? u.sup < .55 && umur < 16 : umur < 2.5 || u.org < .6 && umur < 7 && s.own(z.x, z.y, u.nat))) return;
  // terlalu jauh dari rel, sungai, dan pelabuhan: kembali ke tempat yang masih terjangkau gudang
  if (T.khusus?.logistik && (u.sup < .33 && s.M.inti[s.sel(u.x, u.y)] !== u.nat || u.sup < .18 && u.org < .5)) { const t = terjangkau(s, u); if (t) { z.x = t[0]; z.y = t[1]; z.lapar = true; ubah(s, u, 'lentur'); return; } }
  if (z.lapar) z.lapar = undefined;
  if (u.org < .46 && u.tempur > .12 && segar) { // bertukar dengan tetangga yang masih segar
    const v = segar as Korps, t = belakang(s, u, 90, true), q = v.sadar ??= baru(s.hari, v.id);
    if (t) { z.x = t[0]; z.y = t[1]; z.untuk = v.id; q.x = u.x; q.y = u.y; q.untuk = u.id; ubah(s, u, 'istirahat'); ubah(s, v, 'bantu'); return; }
  }
  if (r > 2.1 && u.org < .65 && u.tempur > .12 && s.hari > z.jeda && !letih && ini > .3) { const t = pertahanan(s, u); if (t) { z.x = t[0]; z.y = t[1]; z.jeda = s.hari + 6; ubah(s, u, 'lentur'); return; } }
  if (r < .42 && lawan < diri * 1.2 && u.org > .62 && u.sup > .45 && u.beban > 0 && ini > .4 && z.leher > 200 && dekatSerangan(s, u)) { ubah(s, u, 'kejar'); return; }
  // melebar hanya bila sayapnya terbuka pada dua penilaian berturut-turut, lalu dipegang sedikitnya dua hari supaya tidak menyala-padam
  if (u.beban > 0 && (Math.abs(z.buka) >= 2 || z.niat === 'sayap' && umur < 2 && !(ki && ka))) { ubah(s, u, 'sayap'); return; }
  ubah(s, u, 'tahan');
}
function ubah(s: Sim, u: Korps, n: Niat) { const z = u.sadar!; if (z.niat === n) return; z.niat = n; z.sejak = s.hari; if (n !== 'istirahat' && n !== 'bantu') z.untuk = 0; if (u.nat === s.pemain && !u.jenderal && (n === 'lolos' || n === 'terobos')) s.kej.push({ t: 'niat', u: u.id, niat: n, x: u.x, y: u.y, nat: u.nat }); }
const dekatSerangan = (s: Sim, u: Korps) => s.O.some(o => o.jenis === 'serang' && s.kawan(o.nat, u.nat) && o.sudahMaju && Math.hypot(o.ux - u.x, o.uy - u.y) < 170);

/** Perintah baru menghapus niat lama saat itu juga, juga ketika permainan dijeda. */
export function lupakan(u: Korps) { const z = u.sadar; if (!z) return; z.niat = 'tahan'; z.nanti = 0; z.untuk = 0; z.buka = 0; z.lapar = undefined; }
/** ada garis depan dalam 98 km, yaitu di dalam jangkauan tempur */
function dekatGaris(s: Sim, x: number, y: number) { const g = s.D.gw, c = s.sel(x, y), d = s.M.diFront; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { if (a * a + b * b > 96) continue; const j = c + b * g + a; if (j > 0 && j < s.D.n && d[j] >= 0) return true; } return false; }
/** titik di jalur suplai sejauh km di belakang korps; `aman`: diteruskan sampai keluar dari jangkauan garis depan */
function belakang(s: Sim, u: Korps, km: number, aman = false): [number, number] | null {
  const a = s.jarakSup[u.nat], K = s.K, w = K.w; if (!a?.length) return null; let j = K.idx(u.x, u.y); if (!(a[j] < 1e8)) return null; let jauh = 0;
  while (jauh < km || aman && jauh < 300 && dekatGaris(s, (j % w + .5) * 20, (((j / w) | 0) + .5) * 20)) { let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if (a[j + d] < a[b]) b = j + d; if (b === j) break; j = b; jauh += 22; }
  const x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20; return jauh > 30 && s.own(x, y, u.nat) ? [x, y] : null;
}
/** titik terdekat ke belakang yang suplainya cukup */
function terjangkau(s: Sim, u: Korps): [number, number] | null {
  const a = s.jarakSup[u.nat], K = s.K, w = K.w; if (!a?.length) return null; let j = K.idx(u.x, u.y), n = 0; if (!(a[j] < 1e8)) return null;
  while (a[j] > 27 && n < 40) { let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if (a[j + d] < a[b]) b = j + d; if (b === j) break; j = b; n++; }
  const x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20; return n > 1 && s.own(x, y, u.nat) ? [x, y] : null;
}
/** medan terbaik untuk bertahan 25-65 km di belakang: sungai, pegunungan, hutan, kota */
function pertahanan(s: Sim, u: Korps): [number, number] | null {
  let b: [number, number] | null = null, bv = s.D.tahan[s.sel(u.x, u.y)] * 1.08;
  for (let d = 25; d <= 65; d += 10) for (const o of [-25, 0, 25]) { const x = u.x - u.hx * d - u.hy * o, y = u.y - u.hy * d + u.hx * o; if (!s.own(x, y, u.nat)) continue; const v = s.D.tahan[s.sel(x, y)] - d * .002; if (v > bv) { bv = v; b = [x, y]; } }
  return b;
}
/** Arah keluar dari kepungan: tanah kawan tersambung suplai yang terdekat, dihitung dengan tebalnya tanah musuh di antaranya. */
function keluar(s: Sim, u: Korps): [number, number] | null {
  const a = s.jarakSup[u.nat], K = s.K; let b: [number, number] | null = null, bd = 260;
  for (let k = 0; k < 24; k++) { const A = k / 24 * Math.PI * 2, cx = Math.cos(A), cy = Math.sin(A); for (let d = 20; d < bd; d += 20) { const x = u.x + cx * d, y = u.y + cy * d; if (x < 20 || y < 20 || x > s.D.km[0] - 20 || y > s.D.km[1] - 20) break; const c = s.sel(x, y); const o = s.M.milik[c]; if (!s.D.walk[c] && s.D.jenis[c] === 0 || s.D.walk[c] && !s.kawan(u.nat, o) && !s.musuh(u.nat, o)) break; if (s.own(x, y, u.nat) && a[K.idx(x, y)] < 1e8) { bd = d; b = [x, y]; break; } } }
  return b;
}
/** Terapkan niat pada titik formasi. true = niat ini menggantikan tempat yang dibagikan penyusun garis. */
export function terapkan(s: Sim, u: Korps): boolean {
  const z = u.sadar; if (!z) return false;
  if (z.niat === 'lolos' || z.niat === 'istirahat' || z.niat === 'lentur' || z.niat === 'bantu') { if (!s.own(z.x, z.y, u.nat)) { z.nanti = 0; return false; } s.tuju(u, z.x, z.y); return true; }
  if (z.niat === 'terobos') { const L = Math.hypot(z.x - u.x, z.y - u.y) || 1, hx = (z.x - u.x) / L, hy = (z.y - u.y) / L; u.hx = hx; u.hy = hy; const t = s.titikBelakang(u.x, u.y, hx, hy, 14, u.nat); s.tuju(u, t[0], t[1]); return true; }
  return false;
}
/** Korps yang ditarik ke belakang dilindungi penggantinya: hanya sebagian kecil tekanan lawan mengenainya. */
export const terlindung = (u: Korps) => u.op || u.jaga ? 1 : u.sadar?.niat === 'istirahat' ? .3 : u.sadar?.niat === 'lolos' ? .6 : 1;
/** geseran ke sayap yang terbuka, km (kanan positif) */
export const geserSayap = (u: Korps) => u.sadar?.niat === 'sayap' ? ((u.sadar.buka || (u.sadar.kanan ? 1 : -1)) > 0 ? 20 : -20) : 0;

/** Laporan komandan dalam satu kalimat. Hanya menyebut hal yang benar pada saat itu; angka hanya disebut bila memang berarti. */
export function laporan(s: Sim, u: Korps): string {
  const z = u.sadar; if (!z || u.keadaan === 'laut' || u.evak) return ''; if (u.keadaan === 'mundur') return 'Barisan kami pecah. Kami mundur untuk menyusun diri.';
  const r = z.lawan / Math.max(.05, z.kawan), kali = `${(Math.round(Math.min(9.9, r) * 10) / 10).toString().replace('.', ',')} kali`, sempit = z.leher >= 10 && z.leher < 200, koridor = jarak(Math.round(z.leher / 10) * 10), v = z.untuk ? s.uMap.get(z.untuk) : undefined;
  switch (z.niat) {
    case 'terobos': return 'Kami terputus. Kami menerobos ke arah kawan terdekat.';
    case 'lolos': return sempit ? `Koridor suplai kami tinggal ${koridor}. Kami keluar sebelum tertutup.` : 'Kami keluar dari jepitan sebelum tertutup.';
    case 'lentur': return z.lapar ? 'Suplai tidak sampai ke sini. Kami mundur mendekati rel.' : r >= 1.2 ? `Lawan ${kali} lebih kuat. Kami mundur ke medan yang lebih baik.` : 'Kami terlalu lelah untuk bertahan di sini. Kami mundur ke medan yang lebih baik.';
    case 'istirahat': return v?.sadar?.niat === 'bantu' && v.sadar.untuk === u.id ? `Kami kelelahan. ${Satuan()} tetangga menggantikan kami di garis.` : 'Kami memulihkan diri di belakang garis.';
    case 'bantu': return Math.hypot(z.x - u.x, z.y - u.y) > 40 ? `Kami menuju garis ${satuan()} yang kelelahan.` : `Kami memegang garis ${satuan()} yang kelelahan.`;
    case 'kejar': return 'Lawan di depan kami tipis. Kami ikut maju di samping serangan.';
    case 'sayap': return `Sayap ${(z.buka || (z.kanan ? 1 : -1)) > 0 ? 'kanan' : 'kiri'} kami terbuka. Kami melebar untuk menutupnya.`;
  }
  if (s.apakahTerkepung(u)) return 'Kami terkepung dan butuh jalan keluar.';
  if (sempit && z.leher < 75) return `Koridor suplai kami tinggal ${koridor}.`;
  if (u.sup < .35) return 'Suplai kami menipis.';
  if (u.jalur) return '';
  if (z.kiri && z.kanan) return 'Kedua sayap kami terbuka.';
  if (z.kiri || z.kanan) return `Sayap ${z.kanan ? 'kanan' : 'kiri'} kami terbuka.`;
  if (r > 1.6) return `Lawan di sini ${kali} lebih kuat.`;
  return '';
}

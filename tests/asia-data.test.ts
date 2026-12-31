/**
 * Pemeriksa data teater Asia. Warna diperiksa selalu; bagian peta berjalan bila public/peta/asia ada
 * (atau folder lain lewat PETA_ASIA=/jalan/ke/peta/asia npx vitest run tests/asia-data.test.ts).
 */
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { rakitDunia } from '../src/perang/sim/dunia';
import { cariKota } from '../src/perang/sim/khusus';
import { EKONOMI, NEGARA, TEATER, daftarkanTeater, idN } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { Sim } from '../src/perang/sim/sim';
import { TEATER_ASIA } from '../src/perang/sim/teater-asia';

type V3 = [number, number, number];
const lab = (h: string): V3 => {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), f = (v: number) => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const x = f((.4124564 * c[0] + .3575761 * c[1] + .1804375 * c[2]) / .95047), y = f(.2126729 * c[0] + .7151522 * c[1] + .072175 * c[2]), z = f((.0193339 * c[0] + .119192 * c[1] + .9503041 * c[2]) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
/** selisih warna CIEDE2000 */
function dE([L1, a1, b1]: V3, [L2, a2, b2]: V3) {
  const R = Math.PI / 180, Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7))), p = (1 + G) * a1, q = (1 + G) * a2, C1 = Math.hypot(p, b1), C2 = Math.hypot(q, b2), h1 = (Math.atan2(b1, p) / R + 360) % 360, h2 = (Math.atan2(b2, q) / R + 360) % 360;
  let dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; const dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * R), Lm = (L1 + L2) / 2, C = (C1 + C2) / 2, s = h1 + h2, h = Math.abs(h1 - h2) > 180 ? (s < 360 ? s + 360 : s - 360) / 2 : s / 2;
  const T = 1 - .17 * Math.cos((h - 30) * R) + .24 * Math.cos(2 * h * R) + .32 * Math.cos((3 * h + 6) * R) - .2 * Math.cos((4 * h - 63) * R), SL = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + .045 * C, SH = 1 + .015 * C * T, RT = -Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * R) * 2 * Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7));
  const l = (L2 - L1) / SL, c = (C2 - C1) / SC, hh = dH / SH; return Math.sqrt(l * l + c * c + hh * hh + RT * c * hh);
}
const A = TEATER_ASIA.khusus!, POKOK = ['JP', 'CN', 'UK', 'NL', 'SU'];
const TETANGGA = 'JP-CN JP-SU JP-MZ MZ-SU MZ-MN MZ-MJ MZ-CN MJ-SX MJ-CN MJ-MN JP-MJ CN-CP CN-SX CN-MA CN-GX CN-YN CN-SC CN-NJ CN-IC CN-UK CN-PT NJ-JP NJ-CP CP-SX CP-JP CP-MA SX-JP SX-MN SX-MA MA-MN MA-XJ MA-TB MA-SC YN-UK YN-IC YN-SC YN-GX YN-TB GX-IC UK-TH UK-IC UK-TB UK-NP UK-BT UK-AF UK-NL UK-PT UK-XJ NL-PT NL-US UK-US JP-US JP-UK JP-NL JP-TH JP-IC JP-GX JP-MN SU-MN SU-XJ SU-AF XJ-TB XJ-MN XJ-AF TB-NP TB-BT TB-SC TH-IC CN-MN CN-TB GX-SC NP-BT JP-MA'.split(' ');

describe('data teater Asia', () => {
  it('urutan negara sama dengan indeks di peta', () => { expect(TEATER_ASIA.negara.map(n => n.kode)).toEqual(['--', 'JP', 'CN', 'CP', 'MZ', 'MJ', 'NJ', 'SU', 'MN', 'UK', 'US', 'NL', 'IC', 'TH', 'PT', 'TB', 'NP', 'BT', 'XJ', 'GX', 'YN', 'SX', 'MA', 'SC', 'AF']); });
  it.each([0, 1, 2])('warna tema %i: negara pokok jauh satu sama lain dan dari tetangganya', t => {
    const W = new Map(TEATER_ASIA.negara.map(n => [n.kode, lab(n.w[t])])), kurang: string[] = []; const uji = (a: string, b: string, min: number) => { const d = dE(W.get(a)!, W.get(b)!); if (d < min) kurang.push(`${a}-${b} ${d.toFixed(1)} < ${min}`); };
    POKOK.forEach((a, i) => POKOK.slice(i + 1).forEach(b => uji(a, b, 17))); for (const p of TETANGGA) { const [a, b] = p.split('-'); uji(a, b, POKOK.includes(a) || POKOK.includes(b) ? 14 : 10); }
    expect(kurang).toEqual([]);
  });
  it('setiap negara yang bisa dimainkan punya tujuan dan pasukan, dan tanggal peristiwa urut benar', () => {
    for (const s of TEATER_ASIA.skenario) { for (const k of s.main) { expect(s.menang![k], `${s.id} ${k}`).toBeDefined(); expect(s.letak![k]?.length, `${s.id} ${k}`).toBeGreaterThan(0); } for (const k of Object.keys(s.letak!)) expect(TEATER_ASIA.negara.some(n => n.kode === k)).toBe(true); }
    for (const p of A.peristiwa!) { expect(Date.parse(p.tgl)).not.toBeNaN(); if (p.sampai) expect(Date.parse(p.sampai)).toBeGreaterThan(Date.parse(p.tgl)); } for (const l of Object.values(A.armada!)) for (let i = 1; i < l.length; i++) expect(l[i][0] > l[i - 1][0]).toBe(true);
  });
  it('kabar ditulis tanpa istilah propaganda atau istilah merendahkan', () => { const s = JSON.stringify(TEATER_ASIA); for (const q of ['insiden Tiongkok', 'Asia Timur Raya', 'boneka', 'bandit', 'pemberontak', 'membebaskan', 'gemilang', 'cemerlang']) expect(s.toLowerCase().includes(q.toLowerCase()), q).toBe(false); });
});

const PETA = process.env.PETA_ASIA ?? fileURLToPath(new URL('../public/peta/asia', import.meta.url)), ada = existsSync(`${PETA}/dunia.json`) && existsSync(`${PETA}/sel.dat`);
describe.runIf(ada)('teater Asia di atas petanya', () => {
  const J = ada ? JSON.parse(readFileSync(`${PETA}/dunia.json`, 'utf8')) : null, D = ada ? rakitDunia(J, new Uint8Array(gunzipSync(readFileSync(`${PETA}/sel.dat`)))) : null!; if (ada && !TEATER.asia) daftarkanTeater(TEATER_ASIA);
  const milik = (th: number, n: string) => D.awal[th].milik[cariKota(D, n)!.s];
  it('indeks negara dan ukuran cocok', () => { expect(J.negara).toEqual(TEATER_ASIA.negara.map(n => n.kode)); expect([D.gw, D.gh]).toEqual([768, 672]); });
  it('proyeksi aturan sama dengan proyeksi peta', () => { for (const [n, lon, lat] of [['Singapura', 103.85, 1.29], ['Hankow', 114.29, 30.58], ['Harbin', 126.64, 45.76], ['Batavia', 106.83, -6.17], ['Tokyo', 139.75, 35.68]] as const) { const k = cariKota(D, n)!, [x, y] = A.proyeksi(lon, lat); expect(Math.hypot(k.x - x, k.y - y), n).toBeLessThan(18); } });
  it('semua kota yang disebut ada di peta', () => {
    const N = new Set<string>(); for (const n of TEATER_ASIA.negara) if (n.ibu) N.add(n.ibu); for (const s of TEATER_ASIA.skenario) { for (const l of Object.values(s.letak!)) l.forEach(q => N.add(q.kota)); for (const m of Object.values(s.menang!)) m.kota.forEach(q => N.add(q)); Object.values(s.ibu ?? {}).forEach(q => N.add(q)); }
    for (const r of A.rencana!) [r.dari, r.ke, ...(r.lanjut ? [r.lanjut] : []), ...(r.sesudah ?? [])].forEach(q => N.add(q)); for (const b of A.bantuan!) b.lewat.forEach(q => N.add(q)); for (const l of Object.values(A.ibu!)) l.forEach(q => N.add(q)); for (const p of Object.values(A.pangkalan!)) N.add(p.kota); for (const p of A.peristiwa!) p.pegang?.forEach(q => N.add(q[1]));
    expect([...N].filter(n => !cariKota(D, n))).toEqual([]);
  });
  for (const sk of TEATER_ASIA.skenario) {
    const s = ada ? new Sim(D, sk, 3) : null!;
    it(`${sk.id}: korps, tanah, dan ibu kota sah`, () => {
      const salah: string[] = []; for (const [k, l] of Object.entries(sk.letak!)) { if (!s.M.luas[idN(k)]) salah.push(`${k} tanpa tanah`); for (const q of l) { const c = cariKota(D, q.kota)!; if (q.laut) continue; if (!s.U.some(u => u.nat === idN(k) && Math.hypot(u.x - c.x, u.y - c.y) < 150)) salah.push(`${k} di ${q.kota}: tidak ada korps di dekatnya`); } }
      for (const u of s.U) if (!s.own(u.x, u.y, u.nat) && !(u.jalur && D.jenis[s.sel(u.x, u.y)] === 0)) salah.push(`korps ${NEGARA[u.nat].kode} ${u.nama} di luar tanah kawan`); expect(s.U.length).toBe(Object.values(sk.pasukan).reduce((a, [i, b]) => a + i + b, 0));
      for (const n of s.N) if (n.hidup && n.id) { if (n.ibu < 0) salah.push(`${NEGARA[n.id].kode} tanpa ibu kota`); else if (s.M.milik[D.kota[n.ibu].s] !== n.id) salah.push(`ibu kota ${NEGARA[n.id].kode} ${D.kota[n.ibu].n} milik ${NEGARA[s.M.milik[D.kota[n.ibu].s]].kode}`); } for (const k of sk.main) if (!s.N[idN(k)].hidup) salah.push(`${k} tidak hidup`); expect(salah).toEqual([]);
    });
    it(`${sk.id}: rute pendaratan lewat air dan rute serbuan lewat darat`, () => {
      const salah: string[] = []; for (const r of A.rencana!) { if (r.darat) { const a = cariKota(D, r.dari)!, e = cariKota(D, r.ke)!, l = cariKota(D, r.lanjut ?? r.ke)!; if (!s.K.cari(a.x, a.y, e.x, e.y, () => true, false) || !s.K.cari(e.x, e.y, l.x, l.y, () => true, false)) salah.push(r.nama); continue; } const p = s.siasat!.jalur(cariKota(D, r.dari)!, cariKota(D, r.ke)!, r.lanjut); if (!p) { salah.push(r.nama); continue; } let laut = 0, L = 0; for (let i = 1; i < p.length; i++) { const q = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); for (let d = 0; d < q; d += 10) { L++; if (!D.walk[s.sel(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * d / q, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * d / q)]) laut++; } } if (laut < 6) salah.push(`${r.nama} laut ${laut}/${L}`); if (!s.siasat!.mendaratTepat(s.siasat!.jalur(cariKota(D, r.dari)!, cariKota(D, r.ke)!)!, cariKota(D, r.ke)!.s)) salah.push(`${r.nama} mendarat di daratan lain`); }
      for (const l of Object.values(sk.letak!)) for (const q of l) if (q.laut) { const [x, y] = A.proyeksi(...q.laut.di); if (D.jenis[s.sel(x, y)] !== 0 || !cariKota(D, q.laut.tuju)) salah.push(`konvoi ${q.nama}`); } expect(salah).toEqual([]);
    });
    it(`${sk.id}: 20 hari pertama sama bila diulang, dan tidak ada nilai rusak`, () => {
      const jalan = () => { const t = new Sim(D, sk, 5); t.pikirNPC = pikirNPC; while (t.hari < 20) t.langkah(.1); return t.U.map(u => `${u.id} ${u.x.toFixed(3)} ${u.y.toFixed(3)} ${u.org.toFixed(4)}`).join('|'); }; const a = jalan(); expect(a).toBe(jalan()); expect(a).not.toContain('NaN');
    }, 60000);
  }
  it('ekonomi hidup ikut berganti dengan teaternya', () => { expect(EKONOMI.JP).toBe(TEATER_ASIA.ekonomi.JP); });
  it('kedua tahun punya pemilik untuk kota kunci', () => { expect(milik(1937, 'Peiping')).toBe(2); expect(milik(1941, 'Nanking')).toBe(6); expect(milik(1941, 'Batavia')).toBe(11); expect(milik(1941, 'Singapura')).toBe(9); expect(milik(1941, 'Manila')).toBe(10); });
});

/** Temuan uji main Nusantara 1942: laut, kepungan, mundur ke Singapura, dan Tunggu. */
import { describe, expect, it } from 'vitest';
import { daftarKomando, pimpin } from '../src/perang/sim/komando';
import { idN, TEATER } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { pasangPeran } from '../src/perang/sim/peran';
import { Sim } from '../src/perang/sim/sim';
import { Tempo, type Henti } from '../src/perang/sim/tempo';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rakitDunia } from '../src/perang/sim/dunia';

const N = TEATER.asteng!, D = rakitDunia(JSON.parse(readFileSync('public/peta/asteng/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/asteng/sel.dat'))));
function perang(kode: string | null, kom: string | null, benih: number) { const s = new Sim(D, N.skenario[0], benih); s.pikirNPC = pikirNPC; if (kode) { s.pemain = idN(kode); s.N[s.pemain].pemain = true; if (kom) pimpin(s, kom); pasangPeran(s); } return s; }
const jalan = (s: Sim, sampai: number, tiap?: () => void) => { while (s.hari < sampai) { s.kej.length = 0; s.langkah(.05); tiap?.(); } };

describe('pasukan dan laut', () => {
  it('tidak ada satuan yang berdiri di air tanpa jalur, dan konvoi tidak pernah dianggap terkepung', () => {
    const s = perang(null, null, 1), diam: string[] = [], palsu: string[] = [];
    jalan(s, 22, () => {
      for (const u of s.U) if (u.keadaan !== 'laut' && s.berlayar(u)) { if (!u.jalur) diam.push(`${s.hari.toFixed(2)} ${u.nama}`); }
      for (const e of s.kej) if (e.t === 'kepung') { const u = s.U.find(q => q.nat === e.nat && s.berlayar(q) && Math.hypot(q.x - e.x, q.y - e.y) < 1); if (u) palsu.push(u.nama); }
    });
    expect(diam.slice(0, 5)).toEqual([]); expect(palsu).toEqual([]);
  }, 60000);
});

describe('Malaya', () => {
  it('jenderal Persemakmuran menarik brigadenya ke Singapura, yang bertahan sampai pertengahan Februari', () => {
    const s = perang(null, null, 2), UK = idN('UK'), sg = D.kota.find(k => k.n === 'Singapura')!; let tertinggal = -1, jatuh = 0;
    jalan(s, 45, () => {
      const t = new Date(s.mulai.getTime() + s.hari * s.msHari).toISOString().slice(5, 10);
      if (tertinggal < 0 && t >= '02-08') tertinggal = s.U.filter(u => u.nat === UK && u.x > 0 && u.y < sg.y - 45 && u.y > sg.y - 500 && Math.abs(u.x - sg.x) < 500).length;
      if (!jatuh && s.M.milik[sg.s] !== UK) jatuh = +t.replace('-', '');
    });
    expect(tertinggal).toBeLessThanOrEqual(3); expect(jatuh).toBeGreaterThanOrEqual(210); expect(jatuh).toBeLessThanOrEqual(218);
  }, 120000);
});

describe('Tunggu', () => {
  const diam = (s: Sim, t: Tempo, detik: number) => { let henti: Henti | null = null; for (let i = 0; i < detik * 30 && !henti; i++) { s.kej.length = 0; henti = t.maju(s, 1 / 30, .068, 1.4); } return henti; };
  it('tidak mempercepat waktu penyerang yang belum memberi perintah', () => {
    for (const k of daftarKomando('JP', 'nusantara42')) {
      const s = perang('JP', k.id, 3), t = new Tempo(); t.nyalakan(s); for (let i = 0; i < 60 * 30; i++) { s.kej.length = 0; t.maju(s, 1 / 30, .068, 1.4); } expect(s.hari, k.id).toBeLessThan(10);
    }
  }, 60000);
  it('berhenti dengan peringatan sepekan sebelum armada tiba di Jawa', () => {
    const s = perang('NL', 'jawa', 3), t = new Tempo(), awas: string[] = []; t.nyalakan(s);
    for (let n = 0; n < 60 && !awas.some(q => q.startsWith('Merak')); n++) { const h = diam(s, t, 10); if (h?.sebab === 'armada') awas.push(`${h.nama} ${new Date(s.mulai.getTime() + s.hari * s.msHari).toISOString().slice(5, 10)}`); }
    const merak = awas.find(q => q.startsWith('Merak'))!; expect(merak, awas.join()).toBeTruthy(); expect(merak.slice(-5) >= '02-19' && merak.slice(-5) <= '02-25', merak).toBe(true);
  }, 60000);
});

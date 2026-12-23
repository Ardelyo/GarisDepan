/** Regresi operasi: selat sempit, teluk kecil, pijakan pantai, dan korps yang kehilangan operasinya. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { artikan, type P2 } from '../src/perang/goresan';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';

let D: Dunia;
beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
const buat = (id: string, kode: string, benih = 3) => { const s = new Sim(D, SKENARIO.find(k => k.id === id)!, benih); s.pemain = idN(kode); s.N[s.pemain].pemain = true; s.pikirNPC = () => undefined; return s; };
const kota = (n: string) => D.kota.find(k => k.n === n)!;
const cara = { tahan: false, kelompok: null, halus: 14 };
const goresKota = (a: string, b: string): P2[] => { const p = kota(a), q = kota(b); return Array.from({ length: 13 }, (_, i) => [p.x + (q.x - p.x) * i / 12, p.y + (q.y - p.y) * i / 12] as P2); };
const maju = (s: Sim, hari: number) => { const h = s.hari + hari; while (s.hari < h) s.langkah(.05); };

describe('selat dan teluk', () => {
  it('London ke Calais: selat Dover butuh kapal, dan korpsnya benar-benar mendarat', () => {
    const s = buat('timur41', 'UK'), r = artikan(s, goresKota('London', 'Calais'), cara); expect(r.sebab).toBe(''); expect(r.laut).toBe(true);
    const o = s.serang(s.pemain, r.p, r.unit.map(u => u.id))!; let hari = -1; while (s.hari < 12 && hari < 0) { s.langkah(.05); if (s.kej.splice(0).some(e => e.t === 'mendarat' && e.nat === s.pemain)) hari = s.hari; } expect(o).toBeTruthy(); expect(hari).toBeGreaterThan(0);
  });
  it('jalur darat yang diterima tidak menyisakan titik di atas air', () => {
    for (const [sk, n, a, b] of [['timur41', 'DE', 'Warsawa', 'Riga'], ['timur41', 'DE', 'Warsawa', 'Leningrad'], ['timur41', 'DE', 'Warsawa', 'Odessa'], ['eropa39', 'DE', 'Berlin', 'Gdańsk']]) {
      if (!D.kota.some(k => k.n === b)) continue; const s = buat(sk, n), r = artikan(s, goresKota(a, b), cara); if (r.sebab || r.laut) continue; let i0 = r.p.findIndex(q => s.musuh(s.milikDi(q[0], q[1]), s.pemain)); if (i0 < 0) i0 = r.p.length; for (const q of r.p.slice(0, i0)) expect(D.walk[s.sel(q[0], q[1])]).toBe(1);
    }
  });
});
describe('pendaratan', () => {
  it('korps yang baru mendarat tanpa lawan di dekatnya tidak hilang', () => {
    let mendarat = 0, hilang = 0; for (const benih of [1, 2, 3]) {
      const s = buat('timur41', 'UK', benih), le = kota('Le Havre') ?? kota('Rouen'); s.U = s.U.filter(u => u.nat === s.pemain || Math.hypot(u.x - le.x, u.y - le.y) > 300); s.uMap = new Map(s.U.map(u => [u.id, u]));
      const r = artikan(s, goresKota('London', le.n), cara); expect(r.laut).toBe(true); s.serang(s.pemain, r.p, r.unit.map(u => u.id)); let t = 0; while (s.hari < 14 && !t) { s.langkah(.05); if (s.kej.splice(0).some(e => e.t === 'mendarat')) t = s.hari; } expect(t).toBeGreaterThan(0);
      const naik = r.unit.filter(u => u.pijak); mendarat += naik.length; maju(s, 4); hilang += naik.filter(u => !s.uMap.has(u.id)).length;
    } expect(mendarat).toBeGreaterThan(0); expect(hilang).toBe(0);
  });
});
describe('korps tanpa perintah', () => {
  it('membatalkan serangan saat korps masih jauh tidak membekukannya', () => {
    const s = buat('timur41', 'DE'); maju(s, 6); const m = kota('Minsk'), b = kota('Brest-Litovsk'); const jauh = s.U.filter(u => u.nat === s.pemain && u.keadaan === 'garis' && !u.op && Math.hypot(u.x - b.x, u.y - b.y) > 190 && Math.hypot(u.x - b.x, u.y - b.y) < 600).slice(0, 12); expect(jauh.length).toBeGreaterThan(5);
    const o = s.serang(s.pemain, [[b.x - 40, b.y], [m.x, m.y]], jauh.map(u => u.id))!; maju(s, .1); s.batalkan(o.id); maju(s, 8); for (const u of jauh) if (s.uMap.has(u.id)) expect(u.keadaan === 'jalan' && !u.jalur).toBe(false);
  });
  it('korps yang diperintah menahan kota pantai berdiri di darat', () => {
    const s = buat('timur41', 'IT'), t = kota('Tripoli'); const u = s.terdekat(s.pemain, t.x, t.y, 3000).find(q => D.walk[s.sel(q.x, q.y)])!; u.x = u.tx = (t.s % D.gw + .5) * 10; u.y = u.ty = (((t.s / D.gw) | 0) + .5) * 10; s.pindahkan(u, t.x, t.y); maju(s, 3); expect(D.walk[s.sel(u.x, u.y)]).toBe(1); expect(u.jaga && D.walk[s.sel(u.jaga[0], u.jaga[1])]).toBe(1);
  });
  it('negara yang menyerah di tengah serangan baliknya tidak meninggalkan lubang', () => {
    for (const benih of [3, 7]) { const s = buat('eropa39', 'DE', benih); s.pemain = -1; maju(s, 8); const fr = idN('FR'); for (let k = 0; k < s.M.nFront; k += 3) { const i = s.M.front[k]; if (s.musuh(s.M.milik[i], fr) && s.M.d8.some(d => s.M.milik[i + d] === fr)) { s.M.laju[i] = 40; s.M.penyerang[i] = fr; s.M.utuh[i] = .03; } } (s as unknown as { menyerah(n: unknown): void }).menyerah(s.N[fr]); let maks = 0, lama = s.M.luas[fr]; for (let t = 0; t < 12 / .025 && s.N[fr].hidup; t++) { s.langkah(.025); maks = Math.max(maks, lama - s.M.luas[fr]); lama = s.M.luas[fr]; } expect(s.N[fr].hidup).toBe(false); expect(s.M.luas[fr]).toBe(0); expect(maks).toBeLessThan(400); }
  });
});

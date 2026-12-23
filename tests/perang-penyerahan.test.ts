/** Regresi penyerahan negara: tanahnya disapu bertahap, tidak melompat dan tidak berkedip. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';
import { pikirNPC } from '../src/perang/sim/npc';

vi.setConfig({ testTimeout: 30000 }); // simulasi berhari-hari, mesin CI bisa lambat
let D: Dunia;
beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
const buat = (id: string, benih = 3) => { const s = new Sim(D, SKENARIO.find(k => k.id === id)!, benih); s.pikirNPC = pikirNPC; return s; };
const maju = (s: Sim, hari: number, dt = .05) => { const h = s.hari + hari; while (s.hari < h) { s.langkah(dt); s.kej.length = 0; } };
const menyerah = (s: Sim, k: string) => (s as unknown as { menyerah: (n: unknown) => void }).menyerah(s.N[idN(k)]);

describe('penyerahan negara', () => {
  for (const [sk, k] of [['timur41', 'SU'], ['eropa39', 'FR'], ['eropa39', 'UK']] as const) it(`${k}: wilayah disapu bertahap, tidak berganti warna sekaligus`, () => {
    const s = buat(sk); maju(s, 12); const id = idN(k), awal = s.M.luas[id]; menyerah(s, k); let maks = 0, lama = awal, hari = 0;
    while (s.N[id].hidup && hari < 25) { s.langkah(.0125); hari += .0125; const l = s.M.luas[id]; maks = Math.max(maks, lama - l); lama = l; }
    expect(s.N[id].hidup).toBe(false); expect(hari).toBeGreaterThan(2); expect(maks / awal).toBeLessThan(.02);
    maju(s, 3); expect(s.M.luas[id]).toBe(0); // tidak ada serpihan yang tertinggal
  });
  it('tanah tidak dikembalikan ke sekutu yang sedang runtuh, jadi tidak ada sel yang berkedip', () => {
    const s = buat('timur41', 9); maju(s, 10); const hitung = new Map<number, number>(), ro = idN('RO'); const asal = s.M.padaRebut; menyerah(s, 'RO');
    s.M.padaRebut = (i, a, b) => { hitung.set(i, (hitung.get(i) ?? 0) + 1); expect(b === ro && s.N[ro].lemah > 0).toBe(false); asal(i, a, b); }; maju(s, 8); expect(Math.max(...hitung.values())).toBeLessThan(6);
  });
});

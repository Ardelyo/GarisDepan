/** Regresi untuk cacat yang pernah lolos: penyerahan yang melompat, kantong tertinggal, tumpukan korps, konvoi tersangkut, simpanan. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';
import { jalurLaut, pikirNPC } from '../src/perang/sim/npc';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';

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

describe('garis dan pasukan', () => {
  it('kantong kecil tanpa pasukan menutup dan tidak tertinggal sebagai lubang', () => {
    const s = buat('timur41'); const g = D.gw, de = idN('DE'), su = idN('SU'); s.pikirNPC = () => undefined; const minsk = D.kota.find(k => k.n === 'Minsk')!; const x = minsk.s % g, y = (minsk.s / g) | 0;
    // Jerman menguasai kotak besar di sekitar Minsk, menyisakan 3x3 sel Soviet tanpa korps
    s.U = s.U.filter(u => Math.hypot(u.x - minsk.x, u.y - minsk.y) > 420); s.uMap = new Map(s.U.map(u => [u.id, u]));
    for (let b = -30; b <= 30; b++) for (let a = -60; a <= 30; a++) { const j = (y + b) * g + x + a; if (D.walk[j] && s.M.milik[j] === su && (Math.abs(a) > 1 || Math.abs(b) > 1)) s.M.milik[j] = de; } s.M.hitungUlang();
    maju(s, 6); let sisa = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (s.M.milik[(y + b) * g + x + a] === su) sisa++; expect(sisa).toBe(0);
  });
  it('korps kawan tidak menumpuk di satu titik', () => {
    const s = buat('timur41'); maju(s, 25); let maks = 0; for (const u of s.U) { if (u.keadaan === 'laut' || u.jalur) continue; let k = 0; for (const v of s.U) if (v.nat === u.nat && Math.hypot(v.x - u.x, v.y - u.y) < 5) k++; maks = Math.max(maks, k); } expect(maks).toBeLessThan(5);
  });
  it('menghentikan pendaratan di tengah laut membawa korps pulang ke darat', () => {
    const s = buat('timur41'); const uk = idN('UK'); s.pikirNPC = () => undefined; const a = D.kota.find(k => k.n === 'London')!, b = D.kota.find(k => k.n === 'Calais') ?? D.kota.find(k => k.n === 'Lille')!; const g = D.gw;
    const laut = (c: number): [number, number] => { for (let r = 1; r < 12; r++) for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { const j = c + q * g + p; if (D.jenis[j] === 0) return [(j % g + .5) * 10, (((j / g) | 0) + .5) * 10]; } throw new Error('laut'); };
    const p = jalurLaut(s, [a.x, a.y], laut(a.s), laut(b.s), [b.x, b.y])!; const uu = s.terdekat(uk, a.x, a.y, 500).slice(0, 3); const o = s.serang(uk, p, uu.map(u => u.id))!;
    let k = 0; while (!uu.some(u => u.keadaan === 'laut') && k++ < 800) s.langkah(.05); expect(uu.some(u => u.keadaan === 'laut')).toBe(true);
    s.batalkan(o.id); maju(s, 8); for (const u of uu) if (s.uMap.has(u.id)) { expect(u.keadaan).not.toBe('laut'); expect(D.walk[s.sel(u.x, u.y)]).toBe(1); }
  });
  it('operasi yang macet hanya dikabarkan sekali dan dibubarkan NPC', () => {
    const s = buat('eropa39'); const kabar = new Map<number, number>(); let tua = 0;
    for (let t = 0; t < 70 / .05; t++) { s.langkah(.05); for (const e of s.kej.splice(0)) if (e.t === 'mandek') kabar.set(e.op, (kabar.get(e.op) ?? 0) + 1); for (const o of s.O) if (o.jenis === 'serang') tua = Math.max(tua, o.diam); }
    expect(tua).toBeLessThan(21); expect(Math.max(0, ...kabar.values())).toBeLessThan(3);
  });
});

describe('simpan dan akhir perang', () => {
  it('memuat simpanan melanjutkan perang yang sama tanpa bekas garis yang membeku', () => {
    const s = buat('timur41'); maju(s, 14); s.rebutan = 7; const b = bungkus(s), t = pulihkan(D, 'timur41', b.json, b.medan);
    expect(t.rantai.length).toBeGreaterThan(0); expect(t.rebutan).toBe(7); expect(Buffer.from(t.milikAwal).equals(Buffer.from(s.milikAwal))).toBe(true); expect(t.M.pulih.size).toBeGreaterThanOrEqual(s.M.pulih.size);
    t.pikirNPC = pikirNPC; maju(t, 6); let macet = 0; for (let i = 0; i < D.n; i++) if (D.walk[i] && t.M.diFront[i] < 0 && t.M.direbut[i] > -900 && t.M.utuh[i] < .9 && !t.M.pulih.has(i) && t.hari - t.M.direbut[i] > 3) macet++; expect(macet).toBeLessThan(40);
  });
  it('setelah menang dan diteruskan, kekalahan tetap berakhir', () => {
    const s = buat('timur41'); const ro = idN('RO'); s.pemain = ro; s.N[ro].pemain = true; s.usai = true; s.teruskan(); maju(s, 2); expect(s.usai).toBe(null); menyerah(s, 'RO'); let akhir = 0; for (let t = 0; t < 60; t++) { s.langkah(.05); for (const e of s.kej.splice(0)) if (e.t === 'akhir' && !e.menang) akhir++; } expect(akhir).toBe(1); expect(s.usai).toBe(false);
  });
  it('serangan udara tanpa sasaran tidak menghabiskan industri', () => { const s = buat('timur41'); const de = idN('DE'), n = s.N[de].industri; expect(s.udara(de, 2600, 900)).toBe(false); expect(s.N[de].industri).toBe(n); });
});

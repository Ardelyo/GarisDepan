import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';
import { pikirNPC, sektor } from '../src/perang/sim/npc';

let D: Dunia;
beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
const buat = (id: string, benih = 3) => { const s = new Sim(D, SKENARIO.find(k => k.id === id)!, benih); s.pikirNPC = pikirNPC; return s; };

vi.setConfig({ testTimeout: 30000 });
describe('medan garis depan', () => {
  it('wilayah hanya berpindah lewat tepi penyerang: tidak ada lubang yang muncul tiba-tiba', () => {
    const s = buat('timur41'); const gw = D.gw; let pindah = 0; let salah = 0;
    const lama = s.M.padaRebut; const pijakan = new Set<number>();
    s.M.padaRebut = (i, dari, ke) => {
      pindah++; let ok = false; for (const d of [1, -1, gw, -gw, gw + 1, gw - 1, -gw + 1, -gw - 1]) { const o = s.M.milik[i + d]; if (D.walk[i + d] && o !== dari && (s.kawan(o, ke) || o === ke)) ok = true; }
      if (!ok) { if (s.O.some(o => o.status === 'laut')) pijakan.add(i); else salah++; } lama(i, dari, ke);
    };
    for (let t = 0; t < 60 / .05; t++) s.langkah(.05);
    expect(pindah).toBeGreaterThan(800); expect(salah).toBe(0);
  });
  it('keutuhan sel berubah kontinu, tidak melompat', () => {
    const s = buat('timur41'); let maks = 0; let prev = s.M.utuh.slice(), pm = s.M.milik.slice();
    for (let t = 0; t < 600; t++) { s.langkah(.015); if (t % 3 === 0) { for (let k = 0; k < s.M.nFront; k++) { const i = s.M.front[k]; const a = pm[i] === s.M.milik[i] ? s.M.utuh[i] : -s.M.utuh[i]; maks = Math.max(maks, Math.abs(a - prev[i])); } prev = s.M.utuh.slice(); pm = s.M.milik.slice(); } }
    expect(maks).toBeLessThan(.75);
  });
  it('deterministik untuk benih yang sama', () => {
    const a = buat('timur41', 9), b = buat('timur41', 9); for (let t = 0; t < 300; t++) { a.langkah(.05); b.langkah(.05); }
    expect(Buffer.from(a.M.milik).equals(Buffer.from(b.M.milik))).toBe(true); expect(a.U.length).toBe(b.U.length); expect(a.U[5].x).toBe(b.U[5].x);
  });
});

describe('NPC', () => {
  it('arah sektor selalu menunjuk ke wilayah musuh, bukan ke belakang sendiri', () => {
    const s = buat('timur41'); for (let t = 0; t < 40; t++) s.langkah(.05); let ok = 0, no = 0;
    for (const k of ['DE', 'SU']) for (const q of sektor(s, idN(k))) s.musuh(s.milikDi(q.x + q.nx * 40, q.y + q.ny * 40), idN(k)) ? ok++ : no++;
    expect(ok).toBeGreaterThan(20); expect(no).toBeLessThan(ok * .15);
  });
});

describe('perintah', () => {
  it('panah pemain menembus garis dan mengikuti arah yang digambar', () => {
    const s = buat('timur41'); const de = idN('DE'); s.pemain = de; s.N[de].pemain = true; s.pikirNPC = () => undefined;
    const brest = D.kota.find(k => k.n === 'Brest-Litovsk')!, minsk = D.kota.find(k => k.n === 'Minsk')!;
    const uu = s.terdekat(de, brest.x, brest.y, 420).slice(0, 10).map(u => u.id); expect(uu.length).toBe(10);
    s.serang(de, [[brest.x - 60, brest.y], [minsk.x, minsk.y]], uu); for (let t = 0; t < 40 / .05; t++) s.langkah(.05);
    expect(s.kawan(de, s.M.milik[minsk.s])).toBe(true);
  });
  it('korps yang terputus kehilangan suplai lalu menyerah', () => {
    const s = buat('timur41'); const su = idN('SU'); s.pikirNPC = () => undefined; const u = s.U.find(q => q.nat === su && q.tipe === 'inf')!;
    s.jarakSup[su] = new Float32Array(s.K.n).fill(1e9); (s as unknown as { suplaiLangkah: () => void }).suplaiLangkah = () => undefined; for (let t = 0; t < 30 / .05; t++) s.langkah(.05);
    expect(u.sup).toBeLessThan(.2); expect(u.org).toBeLessThan(.4);
  });
});

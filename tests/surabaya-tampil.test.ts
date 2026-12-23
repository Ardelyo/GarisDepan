/** Rupa kota: berkas nama dan jalan cocok dengan peta, barisan memakai ukuran kompi, dan peta benua tidak ikut berubah. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEATER, pasangTeater } from '../src/perang/sim/negara';
import { ISI, type Korps } from '../src/perang/sim/sim';
import { RupaKota, petaKota } from '../src/perang/render/kota';
import { jumlahDivisi } from '../src/perang/render/satuan';
import { REPUBLIK, kotaKecil, perangKota } from './bantu-kota';

const P = 'public/peta/surabaya/', B = JSON.parse(readFileSync(P + 'rupa.json', 'utf8')), M = JSON.parse(readFileSync(P + 'dunia.json', 'utf8'));
const konteks = () => new Proxy({ globalAlpha: 1 } as Record<string, unknown>, { get: (o, k) => k in o ? o[k as string] : k === 'measureText' ? (t: string) => ({ width: String(t).length * 6 }) : () => ({ addColorStop: () => undefined }), set: (o, k, v) => { o[k as string] = v; return true; } });
beforeAll(() => { (globalThis as { document?: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: konteks }) }; });
afterEach(() => { vi.unstubAllGlobals(); pasangTeater('eropa'); delete (TEATER as Record<string, unknown>).surabaya; });

describe('rupa kota Surabaya', () => {
  it('jalan dan kali hanya terpotong di tepi peta, dan gerbang bernama sama dengan dunia.json', () => {
    for (const q of [...B.jalan, ...B.kali]) { expect(q.n).toBeTruthy(); expect(q.p.length % 2).toBe(0); expect(q.p.length).toBeGreaterThanOrEqual(4); for (let i = 0; i < q.p.length; i += 2) { expect(q.p[i]).toBeGreaterThanOrEqual(-40); expect(q.p[i]).toBeLessThanOrEqual(M.km[0] + 40); expect(q.p[i + 1]).toBeGreaterThanOrEqual(-40); expect(q.p[i + 1]).toBeLessThanOrEqual(M.km[1] + 40); } }
    expect(B.gerbang.map((g: { n: string }) => g.n)).toEqual(M.gerbang.map((g: { n: string }) => g.n)); for (const k of M.kota) expect(B.kota[k.n]).toBeDefined();
  });
  it('nama jalan yang baru ada sesudah 1945 tidak dipakai', () => { const n = B.jalan.map((q: { n: string }) => q.n).join('|'); for (const x of ['Diponegoro', 'Ahmad Yani', 'Mayjen', 'Sudirman', 'Pahlawan']) expect(n).not.toContain(x); });
  it('titik di dekat jalan raya menempel ke jalan, titik jauh dibiarkan', async () => {
    perangKota(1, REPUBLIK); vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ nama: [], jembatan: [], gerbang: [], jalan: [], kali: [], raya: [[100, 100, 100, 900]], kota: {} }) }));
    const R = new RupaKota(), D = kotaKecil(); expect(petaKota(D)).toBe(true); R.pasang(D, './'); await new Promise(r => setTimeout(r, 20)); const p = R.keJalan(106, 500); expect(p).not.toBeNull(); expect(Math.abs(p![0] - 100)).toBeLessThan(1); expect(Math.abs(p![1] - 500)).toBeLessThan(1); expect(R.keJalan(180, 500)).toBeNull();
  });
  it('batalion digambar empat kompi, yang lemah dan lapis baja tiga; di benua tetap tiga dan dua', () => {
    const u = (tipe: string, men0: number) => ({ tipe, men0 }) as unknown as Korps; perangKota(1, REPUBLIK); expect(jumlahDivisi(u('inf', ISI.inf.men))).toBe(4); expect(jumlahDivisi(u('inf', ISI.inf.men * .5))).toBe(3); expect(jumlahDivisi(u('arm', ISI.arm.men))).toBe(3);
    pasangTeater('eropa'); expect(jumlahDivisi(u('inf', ISI.inf.men))).toBe(3); expect(jumlahDivisi(u('arm', ISI.arm.men))).toBe(2);
  });
});

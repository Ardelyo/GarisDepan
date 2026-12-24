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
  it('nama jalan jatuh di jalan yang benar, paling jauh 60 meter dari titik yang diperiksa', () => {
    // titik tetap dari peta kota lama; satuan peta 10 m
    const tabel: Record<string, [number, number]> = { 'Pasar Kembang': [555, 950], Kedungdoro: [591, 865], Blauran: [622, 786], Bubutan: [652, 715], Tegalsari: [684, 882], 'Pacar Keling': [875, 811], 'Perak Barat': [600, 400], 'Prapat Kurung': [540, 285], 'Embong Malang': [636, 810], Tunjungan: [675, 806], 'Raya Darmo': [675, 1160], Kaliasin: [714, 912], 'Kembang Jepun': [740, 579], Undaan: [752, 725] };
    const jarak = (p: number[], x: number, y: number) => { let b = 1e9; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], ay = p[i - 1], dx = p[i] - ax, dy = p[i + 1] - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); b = Math.min(b, Math.hypot(ax + dx * k - x, ay + dy * k - y)); } return b; };
    for (const [n, [x, y]] of Object.entries(tabel)) { const L = B.jalan.filter((q: { n: string }) => q.n === n); expect(L.length, n).toBeGreaterThan(0); expect(Math.min(...L.map((q: { p: number[] }) => jarak(q.p, x, y))), n).toBeLessThan(6); }
    for (const n of ['Tambaksari', 'Genteng', 'Banyu Urip', 'Kalibokor', 'Raya Gubeng', 'Ngaglik', 'Peneleh', 'Perak Timur']) expect(B.jalan.some((q: { n: string }) => q.n === n), n).toBe(false); // dulu tertulis di jalan yang salah
  });
  it('jembatan yang letaknya dugaan ditandai, supaya tidak diberi nama', () => { const k = B.jembatan.filter((q: { yakin: number }) => q.yakin === 0).map((q: { n: string }) => q.n); expect(k).toContain('Jembatan Semut'); expect(k).not.toContain('Jembatan Merah'); expect(k.length).toBe(9); });
  it('titik di dekat jalan raya menempel ke jalan, titik jauh dibiarkan', async () => {
    perangKota(1, REPUBLIK); vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ nama: [], jembatan: [], gerbang: [], jalan: [], kali: [], raya: [[100, 100, 100, 900]], kota: {} }) }));
    const R = new RupaKota(), D = kotaKecil(); expect(petaKota(D)).toBe(true); R.pasang(D, './'); await new Promise(r => setTimeout(r, 20)); const p = R.keJalan(106, 500); expect(p).not.toBeNull(); expect(Math.abs(p![0] - 100)).toBeLessThan(1); expect(Math.abs(p![1] - 500)).toBeLessThan(1); expect(R.keJalan(180, 500)).toBeNull();
  });
  it('batalion digambar empat kompi, yang lemah dan lapis baja tiga; di benua tetap tiga dan dua', () => {
    const u = (tipe: string, men0: number) => ({ tipe, men0 }) as unknown as Korps; perangKota(1, REPUBLIK); expect(jumlahDivisi(u('inf', ISI.inf.men))).toBe(4); expect(jumlahDivisi(u('inf', ISI.inf.men * .5))).toBe(3); expect(jumlahDivisi(u('arm', ISI.arm.men))).toBe(3);
    pasangTeater('eropa'); expect(jumlahDivisi(u('inf', ISI.inf.men))).toBe(3); expect(jumlahDivisi(u('arm', ISI.arm.men))).toBe(2);
  });
});

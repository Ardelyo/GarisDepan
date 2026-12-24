import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { artikan, padatkan, rapikan, type P2 } from '../src/perang/goresan';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';

let D: Dunia;
beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
const buat = (id: string, kode: string) => { const s = new Sim(D, SKENARIO.find(k => k.id === id)!, 3); s.pemain = idN(kode); s.N[s.pemain].pemain = true; return s; };
const kota = (n: string) => D.kota.find(k => k.n === n)!;
/** goresan dari 35 km di belakang garis sendiri terdekat menuju kota, dengan lengkungan `busur` km */
const gores = (s: Sim, n: string, busur = 0): P2[] => {
  const k = kota(n); let b: P2 = [0, 0], bd = 1e9; for (let i = 0; i < s.M.nFront; i++) { const c = s.M.front[i]; if (s.M.milik[c] !== s.pemain) continue; const x = (c % D.gw + .5) * 10, y = (((c / D.gw) | 0) + .5) * 10, d = Math.hypot(x - k.x, y - k.y); if (d < bd) { bd = d; b = [x, y]; } }
  const dx = (k.x - b[0]) / bd, dy = (k.y - b[1]) / bd, A: P2 = [b[0] - dx * 35, b[1] - dy * 35];
  return Array.from({ length: 13 }, (_, i) => { const h = Math.sin(i / 12 * Math.PI) * busur; return [A[0] + (k.x - A[0]) * i / 12 - dy * h, A[1] + (k.y - A[1]) * i / 12 + dx * h] as P2; });
};
const cara = { tahan: false, kelompok: null, halus: 14 };

describe('goresan', () => {
  it('padat: jarak antar-titik tidak pernah melebihi satu sel, ujungnya tetap', () => {
    const lurus = rapikan([[0, 0], [100, 1], [400, 0]], 14); expect(lurus.length).toBeGreaterThan(39); expect(lurus[lurus.length - 1]).toEqual([400, 0]);
    for (const p of [lurus, padatkan([[0, 0], [33, 44], [33, 45]])]) for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])).toBeLessThanOrEqual(10.001);
  });
  it.each(['Minsk', 'Kiev'])('panah lurus dan sedikit melengkung ke %s berarti sama', n => {
    const s = buat('timur41', 'DE'), a = artikan(s, gores(s, n), cara); expect(a.sebab).toBe(''); expect(a.jenis).toBe('serang'); expect(a.kota).toBe(n); expect(a.laut).toBe(false); expect(a.unit.length).toBeGreaterThan(4);
    for (const h of [1, -1, 8, -8, 22]) { const b = artikan(s, gores(s, n, h), cara); expect(b.sebab, `busur ${h}`).toBe(''); expect(b.unit.length, `busur ${h}`).toBe(a.unit.length); expect(Math.abs(b.rasio / a.rasio - 1), `busur ${h}`).toBeLessThan(.1); }
  });
  it('London ke Paris dikenali sebagai penyeberangan laut, lurus maupun melengkung', () => {
    const s = buat('timur41', 'UK'), a = kota('London'), b = kota('Paris');
    for (const h of [0, 20]) { const g = Array.from({ length: 9 }, (_, i) => [a.x + (b.x - a.x) * i / 8 + Math.sin(i / 8 * Math.PI) * h, a.y + (b.y - a.y) * i / 8] as P2); const r = artikan(s, g, cara); expect(r.laut).toBe(true); expect(r.kota).toBe('Paris'); expect(r.unit.length).toBeGreaterThan(0); }
  });
  it('garis bertahan ditolak di dalam wilayah lawan, diterima di belakang garis sendiri', () => {
    const s = buat('timur41', 'DE'), m = kota('Minsk'), w = kota('Warsawa');
    expect(artikan(s, [[m.x, m.y - 60], [m.x, m.y + 60]], { ...cara, tahan: true }).sebab).not.toBe('');
    const r = artikan(s, [[w.x, w.y - 60], [w.x, w.y + 60]], { ...cara, tahan: true }); expect(r.sebab).toBe(''); expect(r.unit.length).toBeGreaterThan(1); for (const q of r.p) expect(s.kawan(s.pemain, s.milikDi(q[0], q[1]))).toBe(true);
  });
  it('negara netral disebutkan supaya UI bisa menawarkan pernyataan perang', () => {
    const s = buat('eropa39', 'TR'), a = kota('Istanbul'), b = kota('Sofia'); const r = artikan(s, [[a.x - 20, a.y], [b.x, b.y]], cara); expect(r.netral).toBe(idN('BG')); expect(r.unit.length).toBe(0);
  });
});

/** Rincian pasukan di layar: divisi tidak pernah meluncur dari tempat lama, warnanya terbaca di atas tanah, dan bisa disentuh. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { NEGARA, SKENARIO, idN } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { Sim, type Korps } from '../src/perang/sim/sim';
import { Kamera } from '../src/perang/render/kamera';
import { Lapis } from '../src/perang/render/lapis';
import { terang, warnaDivisi } from '../src/perang/render/pion';
import { Satuan, jumlahDivisi } from '../src/perang/render/satuan';

/** kanvas kosong: menerima semua perintah gambar, tidak melukis apa pun */
const konteks = () => new Proxy({ globalAlpha: 1 } as Record<string, unknown>, { get: (o, k) => k in o ? o[k as string] : k === 'measureText' ? (t: string) => ({ width: String(t).length * 6 }) : () => ({ addColorStop: () => undefined }), set: (o, k, v) => { o[k as string] = v; return true; } });
const kanvas = () => ({ width: 0, height: 0, getContext: () => konteks() });

let D: Dunia;
beforeAll(() => { (globalThis as { document?: unknown }).document = { createElement: kanvas }; D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });

const siap = (z: number) => {
  const s = new Sim(D, SKENARIO.find(k => k.id === 'timur41')!, 3); s.pemain = idN('DE'); s.pikirNPC = pikirNPC; const K = new Kamera(D.km[0], D.km[1]); K.ukur(412, 915, 2); K.henti(); K.x = 2950; K.y = 1850; K.z = z;
  const L = new Lapis(kanvas() as unknown as HTMLCanvasElement, K); return { s, K, L, bingkai: (n: number, laju = 0) => { for (let i = 0; i < n; i++) { if (laju) s.langkah(laju); L.gambar(s, 1 / 30, 2); } } };
};
/** korps darat yang papannya terlihat di layar */
const terlihat = (s: Sim, K: Kamera, L: Lapis) => s.U.filter(u => { const [x, y] = K.kePx(...L.posisi(u)); return u.keadaan !== 'laut' && x > 0 && y > 0 && x < K.W && y < K.H && (L.satuan.rincian(u)?.muncul ?? 0) > 0; });
const jauh = (L: Lapis, u: Korps) => { const p = L.satuan.rincian(u)!.p, [x, y] = L.posisi(u); let m = 0; for (let i = 0; i < p.length; i += 3) m = Math.max(m, Math.hypot(p[i] - x, p[i + 1] - y)); return m; };

describe('divisi di layar', () => {
  it('pada kecepatan 4x barisan yang terlihat tidak pernah berkedip atau tertinggal dari korpsnya', () => {
    const { s, K, L, bingkai } = siap(1.5); bingkai(30); const dulu = new Map<number, number>(); let kedip = 0, terjauh = 0, jalan = 0;
    for (let i = 0; i < 240; i++) {
      bingkai(1, .1); const ada = new Set<number>();
      for (const u of terlihat(s, K, L)) { const r = L.satuan.rincian(u)!; ada.add(u.id); if (r.muncul < (dulu.get(u.id) ?? 0) - .001) kedip++; if (r.kolom > .9 && r.muncul >= 1) { jalan++; terjauh = Math.max(terjauh, jauh(L, u)); } dulu.set(u.id, r.muncul); } for (const k of dulu.keys()) if (!ada.has(k)) dulu.delete(k);
    }
    expect(jalan).toBeGreaterThan(100); expect(kedip).toBe(0); expect(terjauh).toBeLessThan(75);
  });
  it('sesudah 20 hari dilihat dari jauh, divisi sudah berada di dekat korpsnya pada bingkai pertama saat diperbesar', () => {
    const { s, K, L, bingkai } = siap(1.6); bingkai(30); expect(terlihat(s, K, L).length).toBeGreaterThan(20); K.z = .8; bingkai(400, .05); K.z = 1.6; bingkai(1);
    const uu = terlihat(s, K, L); expect(uu.length).toBeGreaterThan(20); for (const u of uu) expect(jauh(L, u), u.nama).toBeLessThan(46);
  }, 120000);
  it('sesudah kamera pindah jauh lalu kembali, divisi juga langsung di tempatnya', () => {
    const { s, K, L, bingkai } = siap(1.6); bingkai(30); K.x = 1200; bingkai(200, .05); K.x = 2950; bingkai(1); const uu = terlihat(s, K, L); expect(uu.length).toBeGreaterThan(20); for (const u of uu) expect(jauh(L, u), u.nama).toBeLessThan(46);
  }, 120000);
  it('saat perang berjalan, divisi tidak melompat dan putarannya dibatasi', () => {
    const { s, K, L, bingkai } = siap(1.6); bingkai(60, .02); let geser = 0, putar = 0; let lama = new Map<number, number[]>();
    for (let i = 0; i < 240; i++) { bingkai(1, .02); const kini = new Map<number, number[]>(); for (const u of terlihat(s, K, L)) { const r = L.satuan.rincian(u)!; if (r.muncul < 1) continue; kini.set(u.id, r.p.slice()); const l = lama.get(u.id); if (l) for (let k = 0; k < l.length; k += 3) { geser = Math.max(geser, Math.hypot(r.p[k] - l[k], r.p[k + 1] - l[k + 1]) * K.z); putar = Math.max(putar, Math.abs(r.p[k + 2] - l[k + 2])); } } lama = kini; }
    expect(geser).toBeLessThan(20); expect(putar).toBeLessThanOrEqual(3 / 30 + 1e-6); // satu bingkai di sini 1/30 detik
  }, 120000);
  it('meriam selalu di tanah kawan', () => {
    const { s, K, L, bingkai } = siap(1.6); bingkai(60, .02); let n = 0, salah = 0; for (let i = 0; i < 10; i++) { bingkai(20, .02); for (const u of terlihat(s, K, L)) { const m = L.satuan.rincian(u)!.m; for (let k = 0; k < 8; k += 4) if (m[k + 3] > .5) { n++; if (!s.own(m[k], m[k + 1], u.nat)) salah++; } } } expect(n).toBeGreaterThan(200); expect(salah / n).toBeLessThan(.02);
  }, 120000);
  it('menyentuh divisi memilih korpsnya, dan papan nomor yang tersentuh langsung tetap menang', () => {
    const { s, K, L, bingkai } = siap(1.8); bingkai(80); let n = 0, tepat = 0; const uu = terlihat(s, K, L);
    for (const u of uu) { const r = L.satuan.rincian(u)!; for (let i = 0; i < jumlahDivisi(u); i++) { const [x, y] = K.kePx(r.p[i * 3], r.p[i * 3 + 1]); if (uu.some(v => { const [a, b] = K.kePx(...L.posisi(v)); return Math.hypot(a - x, b - y) < L.D * .6; })) continue; n++; if (L.kena(s, x, y, () => true) === u) tepat++; } }
    expect(n).toBeGreaterThan(30); expect(tepat / n).toBeGreaterThan(.9); let papan = 0; for (const u of uu) { const [x, y] = K.kePx(...L.posisi(u)); if (L.kena(s, x, y, () => true) === u) papan++; } expect(papan / uu.length).toBeGreaterThan(.95);
  }, 120000);
  it('kapal hanya di atas air', () => {
    const { s, L, K } = siap(1); const u = s.U.find(q => q.nat === s.pemain && q.keadaan !== 'laut')!; K.x = u.x; K.y = u.y; u.keadaan = 'laut'; for (let i = 0; i < 30; i++) L.gambar(s, 1 / 30, 2); const pos = (L as unknown as { pos: Map<number, { kapal: number }> }).pos.get(u.id)!; expect(D.walk[s.sel(u.x, u.y)]).toBe(1); expect(pos.kapal).toBe(0);
    let air = -1; for (let i = 0; i < D.n && air < 0; i++) if (!D.walk[i] && !D.jenis[i] && Math.hypot(i % D.gw * 10 - u.x, ((i / D.gw) | 0) * 10 - u.y) < 700) air = i; u.x = (air % D.gw + .5) * 10; u.y = (((air / D.gw) | 0) + .5) * 10; for (let i = 0; i < 60; i++) L.gambar(s, 1 / 30, 2); expect(pos.kapal).toBe(1);
  });
});

describe('ukuran dan warna', () => {
  it('pion menyusut terus-menerus menjadi papan nomor 27 px, tanpa lompatan ukuran', () => {
    const { K, L } = siap(.3); let l = L.D; for (let z = .3; z <= 2.6; z += .01) { K.z = z; expect(Math.abs(L.D - l)).toBeLessThan(.5); l = L.D; } expect(l).toBe(27); expect(Satuan.lebar(1.6)).toBeGreaterThan(20); expect(Satuan.urai(.9)).toBe(0);
  });
  it('badan divisi berlawanan terang dengan tanah untuk setiap negara, di tema gelap dan Atlas', () => {
    const rgb = (h: string) => { const p = parseInt(h.slice(1), 16); return [p >> 16, (p >> 8) & 255, p & 255] as [number, number, number]; }, k = (a: number, b: number) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const inti = ['DE', 'SU', 'UK', 'FR', 'IT', 'PL', 'RO', 'FI', 'HU']; for (const tema of [0, 1]) for (const a of NEGARA.keys()) for (const b of inti.map(idN)) expect(k(terang(warnaDivisi(a, tema).isi), terang(rgb(NEGARA[b].w[tema]))), `${NEGARA[a].kode} di tanah ${NEGARA[b].kode}, tema ${tema}`).toBeGreaterThan(3);
  });
});

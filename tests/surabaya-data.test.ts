/** Pemeriksa data peta Surabaya 1945: pantai, kali dan jembatan, tempat, jalan dari pelabuhan ke selatan, dan garis kuasa. */
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { rakitDunia } from '../src/perang/sim/dunia';
import { proyeksiSurabaya } from '../src/perang/sim/proyeksi-surabaya';

const P = fileURLToPath(new URL('../public/peta/surabaya/', import.meta.url)), V = JSON.parse(readFileSync(new URL('../tools/peta/surabaya/vektor.json', import.meta.url), 'utf8'));
interface Kota { n: string; x: number; y: number; s: number; penting: number; yakin: number; c: number }
const J = JSON.parse(readFileSync(`${P}dunia.json`, 'utf8')) as { gw: number; gh: number; km: number[]; tex: number[]; lapisan: string[]; negara: string[]; kota: Kota[]; nama: { n: string; x: number; y: number; j: string }[]; jembatan: { n: string; x: number; y: number; j: string; kali: string; s: number }[]; gerbang: { n: string; arah: string; jenis: string; s: number }[] };
const mentah = new Uint8Array(gunzipSync(readFileSync(`${P}sel.dat`))), { gw, gh } = J, N = gw * gh, lap = (n: string) => { const i = J.lapisan.indexOf(n); expect(i, n).toBeGreaterThanOrEqual(0); return mentah.subarray(i * N, (i + 1) * N); };
const D = rakitDunia(structuredClone(J) as never, mentah), sel = (x: number, y: number) => ((y / 10) | 0) * gw + ((x / 10) | 0), kota = (n: string) => J.kota.find(k => k.n === n)!;
const garis = (f: (g: { j: string; n: string }) => boolean) => V.garis.filter(f).map((g: { p: [number, number][] }) => g.p) as [number, number][][];
/** jarak satu titik ke garis terdekat, satuan peta */
const jarak = (x: number, y: number, G: [number, number][][]) => { let m = 1e9; for (const p of G) for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], bx = p[i][0] - ax, by = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); m = Math.min(m, Math.hypot(ax + bx * t - x, ay + by * t - y)); } return m; };
/** sel yang tercapai dari `s` lewat tetangga 4 arah yang memenuhi `f` */
const capai = (s: number, f: (i: number) => boolean) => { const o = new Uint8Array(N), q = [s]; o[s] = 1; while (q.length) { const i = q.pop()!; for (const k of [i - 1, i + 1, i - gw, i + gw]) if (k >= 0 && k < N && !o[k] && Math.abs(k % gw - i % gw) < 2 && f(k)) { o[k] = 1; q.push(k); } } return o; };

describe('peta Surabaya 1945', () => {
  it('ukuran, lapisan, dan berat berkas', () => {
    expect([gw, gh, ...J.km]).toEqual([140, 160, 1400, 1600]); expect(J.negara).toEqual(['--', 'ID', 'IN']); expect(mentah.length).toBe(N * J.lapisan.length); expect(Math.max(...J.tex)).toBeLessThanOrEqual(4096);
    for (const n of ['jenis', 'gunung', 'hutan', 'jalan', 'rel', 'sungai', 'kering', 'berat', 'bangunan', 'tambak', 'sawah', 'o1110', 'i1110', 'o1115', 'i1115', 'o1945', 'i1945']) lap(n);
    const f = readdirSync(P); for (const n of ['dunia.json', 'sel.dat', 'pantai.webp', 'relief.webp', 'jalur.webp', 'lahan.webp', 'kota.webp']) expect(f).toContain(n); expect(f.reduce((a, n) => a + statSync(P + n).size, 0)).toBeLessThan(2.1e6);
  });
  it('proyeksi cocok dengan jembatan, stasiun, dan bangunan yang masih berdiri', () => {
    const R = garis(g => g.j === 'rel'), titik = (lat: number, lon: number) => proyeksiSurabaya(lon, lat), dekat = (n: string, a: [number, number], b: { x: number; y: number }, m: number) => expect(Math.hypot(a[0] - b.x, a[1] - b.y) * 10, `${n}, meter`).toBeLessThan(m);
    dekat('Jembatan Merah', titik(-7.2367401, 112.7383129), J.jembatan.find(j => j.n === 'Jembatan Merah')!, 60); dekat('Petekan', titik(-7.22242, 112.73802), J.jembatan.find(j => j.n === 'Jembatan Petekan')!, 80);
    for (const [n, lat, lon] of [['Gubeng', -7.2653107, 112.7526427], ['Wonokromo', -7.3019281, 112.7390947], ['Sidotopo', -7.2352915, 112.7573577]] as const) expect(jarak(...titik(lat, lon), R) * 10, n).toBeLessThan(150);
    dekat('Tugu Pahlawan di bekas Gedung Pengadilan', titik(-7.2458594, 112.7378213), kota('Gedung Pengadilan'), 60);
  });
  it('daratan satu badan, laut di utara, kolam pelabuhan berupa air', () => {
    const a = lap('jenis'), s = kota('Wonokromo').s, c = capai(s, i => a[i] === 1); expect([...a].filter((v, i) => v === 1 && !c[i]).length).toBe(0); for (let x = 0; x < gw; x++) expect(a[x], `tepi utara ${x}`).toBe(0);
    for (const [n, x, y] of [['Selat Madura', 1010, 60], ['kolam pelabuhan', 580, 200], ['laut barat laut', 200, 300], ['laut timur', 1385, 500], ['boezem', 440, 540]] as const) expect(a[sel(x, y)], n).toBe(0);
    for (const [n, x, y] of [['Darmo', 645, 1065], ['tambak barat', 200, 600], ['Kenjeran', 1318, 610], ['dermaga', 615, 200]] as const) expect(a[sel(x, y)], n).toBe(1); const p = [...a].filter(Boolean).length / N; expect(p).toBeGreaterThan(.7); expect(p).toBeLessThan(.9);
  });
  it('kali menyambung dan setiap jembatan berdiri di atas kali', () => {
    const q = lap('sungai'), Q = garis(g => g.j === 'kali' || g.j === 'selokan'); expect(J.jembatan.length).toBeGreaterThanOrEqual(20);
    for (const j of J.jembatan) { expect(jarak(j.x, j.y, Q) * 10, j.n).toBeLessThan(20); expect(lap('jenis')[j.s], j.n).toBe(1); }
    let s0 = sel(300, 1500); while (!q[s0]) s0++; const c = capai(s0, i => q[i] > 0); for (const [n, x, y] of [['Kali Mas di Gubeng', 802, 886], ['Kali Mas di Jembatan Merah', 672, 563], ['Kali Pegirian', 762, 692], ['Kanal Wonokromo', 990, 1348]] as const) { let ada = false; for (let dy = -10; dy <= 10; dy += 10) for (let dx = -10; dx <= 10; dx += 10) ada ||= !!c[sel(x + dx, y + dy)]; expect(ada, n).toBe(true); }
  });
  it('tempat di darat, di sel sendiri, dan namanya tidak berulang', () => {
    const a = lap('jenis'); expect(J.kota.length).toBeGreaterThanOrEqual(40); expect(new Set(J.kota.map(k => k.s)).size).toBe(J.kota.length); expect(new Set(J.kota.map(k => k.n)).size).toBe(J.kota.length);
    for (const k of J.kota) { expect(a[k.s], k.n).toBe(1); expect(D.walk[k.s], k.n).toBe(1); expect(Math.hypot(k.x - (k.s % gw) * 10 - 5, k.y - ((k.s / gw) | 0) * 10 - 5), k.n).toBeLessThan(16); expect(k.penting).toBeGreaterThan(0); }
    for (const k of J.nama) if (k.j === 'kampung') expect(a[sel(k.x, k.y)], k.n).toBe(1); for (const k of J.kota) if (/^Stasiun|Sidotopo/.test(k.n)) expect(jarak(k.x, k.y, garis(g => g.j === 'rel' || g.j === 'trem')) * 10, k.n).toBeLessThan(350);
  });
  it('jalan raya menyambung dari pelabuhan ke Wonokromo dan ke gerbang selatan', () => {
    const j = lap('jalan'), awal = (n: string) => { const s = kota(n).s; for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (j[s + dy * gw + dx] > 0) return s + dy * gw + dx; return s; };
    const c = capai(awal('Tanjung Perak'), i => j[i] > 0), sampai = (s: number) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const i = s + dy * gw + dx; if (i >= 0 && i < N && c[i]) return true; } return false; };
    for (const n of ['Jembatan Merah', 'Gedung Pengadilan', 'Tunjungan', 'Darmo', 'Wonokromo']) expect(sampai(kota(n).s), n).toBe(true); expect(sampai(J.gerbang.find(g => g.n === 'Sidoarjo')!.s), 'Sidoarjo').toBe(true);
    const w = capai(kota('Tanjung Perak').s, i => !!D.walk[i]); for (const g of J.gerbang) { expect(lap(g.jenis)[g.s], g.n).toBeGreaterThan(100); expect(D.walk[g.s], g.n).toBe(1); expect(w[g.s], g.n).toBe(1); expect(g.arah === 'barat' ? g.s % gw : ((g.s / gw) | 0)).toBe(g.arah === 'barat' ? 1 : gh - 2); }
  });
  it.each(['1110', '1115', '1945'])('garis kuasa %s: tiap pihak satu badan, tanpa sel terpencil', t => {
    const o = lap('o' + t), i_ = lap('i' + t), a = lap('jenis'); for (let i = 0; i < N; i++) { expect(o[i] > 0).toBe(a[i] === 1); expect(o[i]).toBeLessThan(3); expect(i_[i] > 0).toBe(a[i] === 1); }
    for (const [k, n] of [[1, 'Wonokromo'], [2, 'Tanjung Perak']] as const) { const c = capai(kota(n).s, i => o[i] === k); expect([...o].filter((v, i) => v === k && !c[i]).length, `pihak ${k}`).toBe(0); }
    const di = (n: string) => o[kota(n).s]; for (const n of ['Tanjung Perak', 'Ujung', 'Morokrembangan', 'Lapangan Terbang Perak']) expect(di(n), n).toBe(2); for (const n of ['Tunjungan', 'Darmo', 'Wonokromo', 'Stasiun Gubeng']) expect(di(n), n).toBe(1);
    for (const n of ['Jembatan Merah', 'Gedung Pengadilan', 'Sidotopo', 'Pabrik Gas']) expect(di(n), n).toBe(t === '1115' ? 2 : 1); if (t === '1115') { const s = kota('Gedung Pengadilan').s; expect([1, 2, 3].some(k => o[s + k * gw] === 1), 'garis lewat tepat di selatan gedung').toBe(true); }
  });
});

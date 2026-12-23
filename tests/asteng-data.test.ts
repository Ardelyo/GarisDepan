/** Pemeriksa data peta Asia Tenggara: proyeksi, sambungan daratan, selat, pulau kecil, pemilik, tempat, rel, dan ukuran berkas. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { rakitDunia } from '../src/perang/sim/dunia';
import { proyeksiAsteng } from '../src/perang/sim/proyeksi-asteng';

const P = 'public/peta/asteng/', meta = JSON.parse(readFileSync(P + 'dunia.json', 'utf8')), raw = new Uint8Array(gunzipSync(readFileSync(P + 'sel.dat')));
const D = rakitDunia(structuredClone(meta), raw), { gw, gh, n } = D, L = D.lapis!;
type Titik = [number, number];
const sel = (lon: number, lat: number) => { const [x, y] = proyeksiAsteng(lon, lat); return Math.floor(y / 10) * gw + Math.floor(x / 10); };
const kota = (nama: string) => { const k = D.kota.find(q => q.n === nama); if (!k) throw new Error(`tempat ${nama} tidak ada`); return k; };
const milik = (nama: string, th = 1942) => D.kode[D.awal[th].milik[kota(nama).s]];
/** daerah tersambung 8 arah dari sel yang memenuhi syarat; -1 = bukan */
function daerah(boleh: (i: number) => boolean) {
  const k = new Int32Array(n).fill(-1), besar: number[] = [], q: number[] = [];
  for (let s = 0; s < n; s++) { if (k[s] >= 0 || !boleh(s)) continue; const id = besar.length; k[s] = id; q.push(s); let m = 0; while (q.length) { const i = q.pop()!, x = i % gw; m++; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, j = i + dy * gw + dx; if (X < 0 || X >= gw || j < 0 || j >= n || k[j] >= 0 || !boleh(j)) continue; k[j] = id; q.push(j); } } besar.push(m); }
  return { k, besar };
}
const darat = daerah(i => D.jenis[i] === 1), jalan = daerah(i => D.walk[i] === 1);
/** sel darat terdekat, paling jauh r sel */
const dekat = (i: number, r = 3) => { let b = -1, bd = 99; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const j = i + y * gw + x, d = x * x + y * y; if (d < bd && D.jenis[j] === 1) { bd = d; b = j; } } return b; };
const pulau = (lon: number, lat: number) => darat.k[dekat(sel(lon, lat))];
const bola = ([a, b]: Titik, [c, d]: Titik) => { const r = Math.PI / 180, h = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c - a) * r / 2) ** 2; return 2 * 6371.0088 * Math.asin(Math.sqrt(h)); };

describe('data peta Asia Tenggara', () => {
  it('ukuran, lapisan, dan berkas', () => {
    expect([gw, gh, D.km, D.sel, meta.m]).toEqual([800, 640, [8000, 6400], 10, 500]); expect(raw.length).toBe(meta.lapisan.length * n);
    for (const k of ['jenis', 'gunung', 'hutan', 'sawah', 'kebun', 'rawa', 'rel', 'jalan', 'sungai', 'hujan', 'muson', 'berat', 'o1941', 'o1942']) expect(L[k], k).toBeDefined();
    const berkas = readdirSync(P).filter(f => statSync(P + f).isFile()), byte = berkas.reduce((a, f) => a + statSync(P + f).size, 0); expect(byte).toBeLessThan(2.5e6);
    for (const f of ['pantai', 'relief', 'lahan', 'jalur']) { expect(berkas).toContain(f + '.webp'); const b = readFileSync(P + f + '.webp'); expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12)).toBe('RIFFWEBP'); }
    expect(Math.max(...meta.tex)).toBeLessThanOrEqual(4096); expect(D.tex).toBe(4000);
  });
  it('proyeksi cocok dengan data dan menjaga jarak', () => {
    const [cx, cy] = proyeksiAsteng(112.95, 3.15); expect(cx).toBeCloseTo(4000, 6); expect(cy).toBeCloseTo(3200, 6);
    const T: Record<string, Titik> = { Batavia: [106.81, -6.13], Surabaya: [112.74, -7.21], Singapura: [103.85, 1.28], Manila: [120.97, 14.59], Ambon: [128.18, -3.69], Kupang: [123.58, -10.17], Makassar: [119.41, -5.13], Bangkok: [100.5, 13.75], Saigon: [106.7, 10.77], Tarakan: [117.63, 3.3], Kutaraja: [95.32, 5.55] };
    for (const [k, t] of Object.entries(T)) { const [x, y] = proyeksiAsteng(...t), q = kota(k); expect(Math.hypot(q.x - x, q.y - y) * .5, `${k} km`).toBeLessThan(6); }
    const v = Object.values(T); let jauh = 0; for (const a of v) for (const b of v) { if (a === b) continue; const [x, y] = proyeksiAsteng(...a), [X, Y] = proyeksiAsteng(...b); jauh = Math.max(jauh, Math.abs(Math.hypot(X - x, Y - y) / 2 / bola(a, b) - 1)); } expect(jauh).toBeLessThan(.015);
  });
  it('daratan yang bersentuhan tersambung', () => {
    const S: [string, Titik, Titik][] = [['Kra', [100.5, 13.9], [101.7, 3.2]], ['Johor', [101.7, 3.2], [103.74, 1.6]], ['Bataan', [120.95, 14.75], [120.5, 14.5]], ['Bicol', [121, 14.9], [123.7, 13.2]], ['Leher Sulawesi', [119.6, -4.0], [124.8, 1.3]], ['Sulawesi tenggara', [119.6, -4.0], [122.4, -4.0]], ['Sulawesi timur', [119.6, -4.0], [122.7, -1.0]], ['Sumatra', [95.6, 5.3], [105.2, -5.2]], ['Jawa', [106.2, -6.3], [114.2, -8.3]], ['Borneo', [109.4, .2], [117.9, 5.3]], ['Zamboanga', [122.2, 7.1], [125.5, 7.2]], ['Blambangan', [114.35, -8.65], [113.7, -8.1]]];
    for (const [k, a, b] of S) expect(pulau(...a), k).toBe(pulau(...b));
  });
  it('daratan yang terpisah tetap terpisah', () => {
    const S: [string, Titik, Titik][] = [['Sunda', [106.1, -6.2], [105.3, -5.4]], ['Malaka', [101.4, 1.7], [102.3, 2.3]], ['Bali', [114.3, -8.2], [114.7, -8.35]], ['Lombok', [115.4, -8.4], [116.2, -8.6]], ['Alas', [116.5, -8.6], [117.0, -8.7]], ['Bangka', [104.8, -2.9], [105.9, -2.2]], ['Belitung', [106.4, -2.6], [107.9, -2.9]], ['Singapura-Batam', [103.82, 1.36], [104.05, 1.08]], ['Johor', [103.82, 1.36], [103.7, 1.6]], ['Bintan-Batam', [104.5, 1.05], [104.05, 1.08]], ['Tarakan', [117.6, 3.35], [116.9, 3.3]], ['Ambon-Seram', [128.2, -3.62], [128.6, -3.1]], ['Madura', [113.3, -7.05], [112.5, -7.4]], ['Makassar', [116.5, -1], [119.6, -1.5]], ['San Bernardino', [124.0, 12.8], [124.9, 12.2]], ['Mindoro', [121.0, 13.1], [121.0, 13.95]], ['Cebu-Negros', [123.6, 10.2], [122.95, 10.1]], ['Pulau Pinang', [100.27, 5.37], [100.6, 5.4]], ['Corregidor', [120.59, 14.385], [120.5, 14.5]]];
    for (const [k, a, b] of S) { expect(pulau(...a), k).toBeGreaterThanOrEqual(0); expect(pulau(...a), k).not.toBe(pulau(...b)); }
  });
  it('selat lebar tidak bisa dilintasi, Selat Johor dangkal bisa', () => {
    const S: [Titik, Titik][] = [[[106.1, -6.2], [105.3, -5.4]], [[101.4, 1.7], [102.3, 2.3]], [[114.3, -8.2], [114.7, -8.35]], [[115.4, -8.4], [116.2, -8.6]], [[116.5, -1], [119.6, -1.5]], [[103.82, 1.36], [104.05, 1.08]]], w = (t: Titik) => jalan.k[dekat(sel(...t))];
    for (const [a, b] of S) expect(w(a)).not.toBe(w(b)); expect(w([103.82, 1.36])).toBe(w([103.7, 1.6]));
  });
  it('pulau kecil yang penting ada dan bisa diinjak', () => {
    for (const k of ['Tarakan', 'Ambon', 'Muntok', 'Pangkalpinang', 'Tanjungpandan', 'Tanjungpinang', 'Corregidor', 'Sabang', 'Labuan', 'Jolo', 'Denpasar', 'Ampenan', 'Ternate', 'Pulau Pinang', 'Singapura']) { const s = kota(k).s; expect(D.walk[s], k).toBe(1); expect(D.jenis[s], k).toBe(1); }
    expect(darat.besar[pulau(115.2, -8.4)] * 25).toBeGreaterThan(4500); expect(darat.besar[pulau(115.2, -8.4)] * 25).toBeLessThan(7000);
  });
  it('luas pulau mendekati aslinya', () => {
    const A: [string, Titik, number][] = [['Jawa', [110.4, -7.2], 128300], ['Sumatra', [102, -1], 443000], ['Borneo', [114, 0], 743000], ['Sulawesi', [119.6, -4], 174600], ['Luzon', [121, 15.5], 0], ['Timor', [124.8, -9.3], 30800], ['Bangka', [106, -2.3], 11700], ['Belitung', [107.9, -2.9], 4500], ['Lombok', [116.3, -8.6], 4600]];
    for (const [k, t, luas] of A) if (luas) { const q = darat.besar[pulau(...t)] * 25 / luas; expect(q, k).toBeGreaterThan(.88); expect(q, k).toBeLessThan(1.12); }
  });
  it('pemilik 8 Desember 1941 dan 10 Januari 1942', () => {
    const A: Record<string, string> = { Batavia: 'NL', Palembang: 'NL', Balikpapan: 'NL', Kupang: 'NL', Dili: 'PT', Singapura: 'UK', 'Kuala Lumpur': 'UK', Sandakan: 'UK', Rangoon: 'UK', Bangkok: 'TH', Singgora: 'TH', Saigon: 'IC', Cebu: 'US', Mariveles: 'US', Corregidor: 'US' };
    for (const [k, v] of Object.entries(A)) { expect(milik(k), k).toBe(v); expect(milik(k, 1941), k).toBe(v); }
    for (const [k, v] of Object.entries({ Manila: 'US', 'Kota Bharu': 'UK', Ipoh: 'UK', Kuantan: 'UK', Kuching: 'UK', Miri: 'UK', Jolo: 'US', Davao: 'US', 'Victoria Point': 'UK' })) { expect(milik(k), k).toBe('JP'); expect(milik(k, 1941), k).toBe(v); }
    expect(D.awal[1941].milik.some(v => D.kode[v] === 'JP')).toBe(false);
  });
  it('tidak ada bercak pemilik, dan setiap daratan berpemilik', () => {
    for (const th of [1941, 1942]) {
      const M = D.awal[th].milik; for (let i = 0; i < n; i++) if (D.jenis[i] > 0 && !M[i]) throw new Error(`sel ${i} tanpa pemilik ${th}`);
      for (let v = 1; v < D.kode.length; v++) { const { k, besar } = daerah(i => D.walk[i] === 1 && M[i] === v), temu = new Set<number>(); for (let i = 0; i < n; i++) if (k[i] >= 0) for (const j of [i - 1, i + 1, i - gw, i + gw]) if (D.walk[j] && M[j] !== v) temu.add(k[i]); for (const b of temu) expect(besar[b], `${D.kode[v]} ${th}`).toBeGreaterThanOrEqual(15); }
    }
    // pulau yang tidak terbagi dalam sejarah punya satu pemilik
    for (const t of [[121.95, 13.4], [115.2, -8.4], [106, -2.3], [103.82, 1.36], [128.2, -3.62], [100.27, 5.37]] as Titik[]) { const p = pulau(...t), s = new Set<number>(); for (let i = 0; i < n; i++) if (darat.k[i] === p) s.add(D.awal[1942].milik[i]); expect(s.size).toBe(1); }
  });
  it('tempat, pelabuhan, lapangan terbang, dan minyak', () => {
    expect(D.kota.length).toBeGreaterThanOrEqual(200); expect(new Set(D.kota.map(k => k.n)).size).toBe(D.kota.length); expect(new Set(D.kota.map(k => k.s)).size).toBe(D.kota.length);
    for (const k of D.kota as (typeof D.kota[0] & { a: number; t?: string })[]) {
      expect(D.walk[k.s], k.n).toBe(1); expect(k.a, k.n).toBeGreaterThanOrEqual(0); expect(k.a).toBeLessThanOrEqual(3);
      if (/P[12]/.test(k.t ?? '')) { let air = false; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const j = k.s + y * gw + x; if (D.jenis[j] === 0 || L.sungai[j] >= 130) air = true; } expect(air, `pelabuhan ${k.n}`).toBe(true); }
    }
    expect(D.lapangan!.length).toBeGreaterThan(60); for (const q of D.lapangan!) { expect(D.walk[q.s], q.n).toBe(1); expect(Math.hypot(q.s % gw + .5 - q.x / 10, Math.floor(q.s / gw) + .5 - q.y / 10), q.n).toBeLessThan(2.5); if (q.kota) expect(D.kota.some(k => k.n === q.kota), `${q.n}: ${q.kota}`).toBe(true); }
    const minyak = D.sumber!.filter(q => q.jenis === 'minyak').map(q => q.n).join(); for (const k of ['Palembang', 'Tarakan', 'Balikpapan', 'Cepu', 'Miri', 'Brandan']) expect(minyak).toContain(k);
    for (const k of ['Batavia', 'Buitenzorg', 'Fort de Kock', 'Kutaraja', 'Oosthaven', 'Jesselton', 'Singgora']) expect(D.kota.some(q => q.n === k), k).toBe(true);
  });
  it('nama laut, selat, pulau, dan gunung', () => {
    const N = D.nama!, ada = (j: string) => N.filter(q => q.j === j); expect(ada('laut').length).toBeGreaterThan(10); expect(ada('selat').length).toBeGreaterThan(20); expect(ada('gunung').length).toBeGreaterThan(40); expect(N.some(q => /batas/i.test(q.n))).toBe(false);
    for (const k of ['Selat Sunda', 'Selat Makassar', 'Selat Malaka', 'Laut Jawa', 'Merapi', 'Semeru', 'Kerinci', 'Borneo', 'Bataan']) expect(N.some(q => q.n === k), k).toBe(true);
    for (const q of N) { expect(q.x > 0 && q.y > 0 && q.x < D.km[0] && q.y < D.km[1], q.n).toBe(true); expect(q.z0, q.n).toBeLessThan(q.z1); if (q.j === 'laut') expect(D.jenis[Math.floor(q.y / 10) * gw + Math.floor(q.x / 10)], q.n).toBe(0); if (q.j === 'gunung') expect(q.m, q.n).toBeGreaterThan(300); }
  });
  it('rel Jawa dan Malaya menerus, rel Sumatra tiga jaringan terpisah', () => {
    const { k } = daerah(i => D.walk[i] === 1 && L.rel[i] > 60), r = (nama: string) => { const s = kota(nama).s; for (const d of [0, 1, -1, gw, -gw, gw + 1, gw - 1, -gw + 1, -gw - 1]) if (k[s + d] >= 0) return k[s + d]; throw new Error(`${nama} tanpa rel`); };
    for (const q of ['Bandung', 'Cirebon', 'Semarang', 'Yogyakarta', 'Surabaya', 'Malang', 'Banyuwangi']) expect(r(q), q).toBe(r('Batavia'));
    for (const q of ['Johor Bahru', 'Kuala Lumpur', 'Ipoh', 'Singgora', 'Bangkok']) expect(r(q), q).toBe(r('Gemas')); expect(r('Dagupan')).toBe(r('Manila'));
    expect(r('Palembang')).toBe(r('Oosthaven')); expect(r('Padang')).toBe(r('Fort de Kock')); expect(r('Kutaraja')).toBe(r('Medan')); expect(r('Saigon')).toBe(r('Tourane')); expect(new Set([r('Medan'), r('Padang'), r('Palembang')]).size).toBe(3);
  });
  it('medan masuk akal: rimba Borneo berat, sawah Jawa rata, muson berlawanan', () => {
    const rata = (l: Uint8Array, lon: number, lat: number) => { const s = sel(lon, lat); let a = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) a += l[s + y * gw + x]; return a / 25; };
    expect(rata(L.hutan, 115, 1.5)).toBeGreaterThan(180); expect(rata(L.berat, 115, 1.5)).toBeGreaterThan(80); expect(rata(L.sawah, 107.6, -6.3)).toBeGreaterThan(150); expect(rata(L.gunung, 107.6, -6.3)).toBeLessThan(20); expect(rata(L.gunung, 115.5, 2.5)).toBeGreaterThan(60); expect(rata(L.rawa, 105.6, -2.9)).toBeGreaterThan(60);
    const b = (lon: number, lat: number, bulan: number) => D.basah![D.muson![dekat(sel(lon, lat))] - 1][bulan]; expect(b(112.5, -7.4, 0)).toBeGreaterThan(b(112.5, -7.4, 7) + .5); expect(b(120.7, 15.2, 7)).toBeGreaterThan(b(120.7, 15.2, 0) + .5); expect(D.namaMuson!.length).toBeGreaterThanOrEqual(15);
    for (let i = 0; i < n; i++) if (D.walk[i] && !D.muson![i]) throw new Error('sel tanpa daerah hujan');
  });
  it('zaman: berkas bersama dan berkas milik zaman, zaman modern belum diisi', () => {
    expect(meta.zaman.id).toBe('1942'); expect(meta.zaman.bersama).toEqual(['pantai.webp', 'relief.webp']); expect(readdirSync('tools/peta/asteng/zaman')).toContain('1942');
    for (const f of ['tempat.tsv', 'jalur.txt', 'nama.tsv', 'lapangan.tsv', 'sumber.tsv', 'pemilik.json']) expect(existsSync(`tools/peta/asteng/zaman/1942/${f}`), f).toBe(true);
  });
});

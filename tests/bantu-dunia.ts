/** Dunia buatan yang kecil untuk menguji aturan teater tanpa peta asli: benua dua negara, laut, dan satu pulau. */
import { rakitDunia, type Dunia, type Kota } from '../src/perang/sim/dunia';
import { daftarkanTeater, type Khusus, type NegaraMeta, type Skenario, type Teater } from '../src/perang/sim/negara';

export const GW = 140, GH = 90;
/** 1 = barat, 2 = timur, 3 = pulau, 4 = daerah kecil sekutu barat di sudut barat daya */
export function duniaKecil(lapisan: Record<string, (x: number, y: number) => number> = {}, meta: object = {}): Dunia {
  const n = GW * GH, nama = ['o1937', 'i1937', 'o1941', 'i1941', 'jenis', 'gunung', 'hutan', 'jalan', 'rel', 'sungai', 'kering', ...Object.keys(lapisan).filter(k => !['rel', 'jalan', 'hutan', 'gunung'].includes(k))], raw = new Uint8Array(n * nama.length);
  const darat = (x: number, y: number) => x >= 2 && y >= 2 && y < GH - 2 && x < 100, pulau = (x: number, y: number) => x >= 116 && x < 126 && y >= 38 && y < 50;
  const milik = (x: number, y: number) => pulau(x, y) ? 3 : x < 14 && y > 70 ? 4 : x < 50 ? 1 : 2;
  const isi: Record<string, (x: number, y: number) => number> = { o1937: milik, i1937: () => 255, o1941: (x, y) => milik(x, y) === 4 ? 1 : milik(x, y), i1941: () => 255, jenis: (x, y) => darat(x, y) || pulau(x, y) ? 1 : 0, rel: (x, y) => y === 45 && x < 95 && x > 2 ? 255 : 0, ...lapisan };
  nama.forEach((k, i) => { const f = isi[k]; if (f) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) raw[i * n + y * GW + x] = f(x, y); });
  const K = (nm: string, x: number, y: number, p: number): Kota => ({ n: nm, x: x * 10 + 5, y: y * 10 + 5, p, c: 0, s: y * GW + x });
  return rakitDunia({ km: [GW * 10, GH * 10], sel: 10, gw: GW, gh: GH, lapisan: nama, negara: ['--', 'AA', 'BB', 'CC', 'DD'], kota: [K('Ibu A', 44, 45, 1000), K('A dua', 24, 45, 400), K('A tiga', 8, 20, 300), K('Ibu B', 90, 45, 1000), K('B dua', 70, 20, 300), K('Pelabuhan B', 97, 60, 300), K('Pulau', 117, 44, 100), K('Kota D', 8, 80, 60)], ...meta }, raw);
}
const N = (kode: string, ibu: string, mutu = .8): NegaraMeta => ({ kode, nama: 'Negara ' + kode, sifat: kode, ibu, w: ['#333333', '#cccccc', '#888888'], aksen: '#ffffff', mutu });
/** Proyeksi lurus: 1 derajat = 40 km, titik (0, 0) derajat di tengah bawah peta. */
export const lurus = (lon: number, lat: number): [number, number] => [700 + lon * 40, 900 - lat * 20];
export function teaterKecil(khusus: Partial<Khusus> = {}, sk: Partial<Skenario> = {}, t: Partial<Teater> = {}): Teater {
  const T: Teater = {
    id: 'asia', nama: 'Uji', folder: '', negara: [N('--', ''), N('AA', 'Ibu A'), N('BB', 'Ibu B', 1), N('CC', 'Pulau'), N('DD', 'Kota D')], ekonomi: {}, armada: { AA: 0, BB: 5, CC: 1, DD: 0 }, besar: ['AA', 'BB'], kapitulasi: {}, agresif: {}, operasi: {}, pendarat: {}, selera: {}, ringan: {}, gentarDingin: [], pengalaman: {}, penerus: [], tahunAsli: 1937, lebur: {}, iklim: 'asia',
    skenario: [{ id: 'uji', teater: 'asia', judul: 'Uji', sub: '', tahun: 1937, mulai: '1937-07-07', blok: { poros: ['BB'], sekutu: ['AA', 'DD'], komintern: [] }, perang: [['BB', 'AA']], pasukan: { AA: [2, 0], BB: [2, 0], CC: [0, 0] }, main: ['AA'], ...sk }], khusus: { proyeksi: lurus, ...khusus }, ...t,
  };
  daftarkanTeater(T); return T;
}

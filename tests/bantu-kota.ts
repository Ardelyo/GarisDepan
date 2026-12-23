/** Kota buatan yang kecil untuk menguji aturan pertempuran kota tanpa peta aslinya: 1 sel = 100 m, laut di utara, kali melintang di tengah dengan satu jembatan. */
import { rakitDunia, type Dunia, type Kota } from '../src/perang/sim/dunia';
import { SKENARIO, TEATER, daftarkanTeater, pasangTeater, type Letak, type NegaraMeta, type Teater } from '../src/perang/sim/negara';
import type { AturanLaga } from '../src/perang/sim/laga';
import { pikirNPC } from '../src/perang/sim/npc';
import { Sim } from '../src/perang/sim/sim';

export const GW = 80, GH = 110, KALI = 60, JEMBATAN = 40;
export const REPUBLIK = 1, INGGRIS = 2;
export function kotaKecil(lapisan: Record<string, (x: number, y: number) => number> = {}): Dunia {
  const n = GW * GH, isi: Record<string, (x: number, y: number) => number> = {
    jenis: (_, y) => y < 6 ? 0 : 1, jalan: x => x === JEMBATAN ? 255 : 0, sungai: (_, y) => y === KALI ? 255 : 0, bangunan: (x, y) => x > 30 && x < 50 && y > 30 && y < 56 ? 220 : 0, kampung: (x, y) => x > 20 && x < 60 && y > 62 && y < 90 ? 200 : 0, tambak: x => x < 12 ? 255 : 0, o1945: (_, y) => y < 24 ? INGGRIS : REPUBLIK, i1945: () => 255, ...lapisan,
  }, nama = Object.keys(isi), raw = new Uint8Array(n * nama.length); nama.forEach((k, i) => { for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) raw[i * n + y * GW + x] = isi[k](x, y); });
  const K = (nm: string, x: number, y: number, p: number): Kota => ({ n: nm, x: x * 10 + 5, y: y * 10 + 5, p, c: 0, s: y * GW + x });
  return rakitDunia({ km: [GW * 10, GH * 10], sel: 10, gw: GW, gh: GH, lapisan: nama, negara: ['--', 'ID', 'UK'], kota: [K('Dermaga Lama', 40, 9, 100), K('Pasar', 40, 40, 100), K('Kampung', 40, 75, 100)] }, raw);
}
const N = (kode: string, nama: string, mutu: number): NegaraMeta => ({ kode, nama, sifat: nama, ibu: '', w: ['#333333', '#cccccc', '#888888'], aksen: '#ffffff', mutu });
export const sat = (kota: string, nama: string, o: Partial<Letak> = {}): Letak => ({ kota, nama, inf: 1, ...o });
export const aturan = (o: Partial<AturanLaga> = {}): AturanLaga => ({
  bertahan: 'ID', menyerang: 'UK', akhir: '1945-11-28', gerbang: [{ nama: 'Selatan', di: [400, 1080], pihak: 'ID' }, { nama: 'Barat', di: [15, 800], pihak: 'ID' }], pasokan: [{ nama: 'Dermaga', di: [400, 80], pihak: 'UK' }],
  garis: [{ nama: 'Pasar', p: [[150, 420], [650, 420]], sejarah: '1945-11-15', kubu: .5 }, { nama: 'Kali', p: [[150, 640], [650, 640]], sejarah: '1945-11-22', kubu: .5 }],
  medan: { bangunan: { laju: .5, tahan: 1.7, tank: .75 }, kampung: { laju: .6, tahan: 1.35, tank: .7 }, sungai: { laju: .15, tahan: 1.8, tank: .4 }, tambak: { laju: .15, tahan: 1.4, tank: .1 } },
  dukungan: [{ id: 'kapal', nama: 'Kapal', jenis: 'kapal', pihak: 'UK', di: [400, 40], jangkau: 500, jumlah: 3, jeda: 2, r: 60 }], tempur: { maju: 3, jenuh: 2.4, pangkat: .9, rayap: .2, rayapDari: .5, tekan: .45, pulih: 1.2, ganti: .5, letihNaik: .05, letihTurun: .075, beratLetih: .75, rapuh: .7, sapu: 40, tutup: 6, sendiri: .5, kepung: 3 },
  serang: { sektor: [{ nama: 'Barat', poros: [[260, 200], [260, 1000]] }, { nama: 'Timur', poros: [[540, 200], [540, 1000]] }], tahap: [{ sejak: '1945-11-10', langkah: 90, jeda: 1.2, serentak: 2 }], kejar: .8 }, tahan: { lepas: .3, cadangan: .25, balik: 6 }, orang: { ID: 1e5, UK: 1e5 }, ...o,
});
export const susunan = { ID: ['Pasar', 'Pasar', 'Pasar', 'Pasar', 'Kampung', 'Kampung'].map((k, i) => sat(k, `Pejuang ${i + 1}`)), UK: Array.from({ length: 6 }, (_, i) => sat('Dermaga', `Batalion ${i + 1}`)) };
export function teaterKota(laga: AturanLaga = aturan(), letak: Record<string, Letak[]> = susunan, t: Partial<Teater> = {}): Teater {
  delete (TEATER as Record<string, unknown>).surabaya; for (let i = SKENARIO.length - 1; i >= 0; i--) if (SKENARIO[i].teater === 'surabaya') SKENARIO.splice(i, 1);
  const T: Teater = { id: 'surabaya', nama: 'Uji kota', folder: '', negara: [N('--', 'Tak bertuan', .5), N('ID', 'Republik Indonesia', .5), N('UK', 'Inggris-India', 1.6)], ekonomi: {}, armada: { ID: 0, UK: 3 }, besar: ['ID', 'UK'], kapitulasi: {}, agresif: {}, operasi: {}, pendarat: {}, selera: {}, ringan: {}, gentarDingin: [], pengalaman: {}, penerus: [], tahunAsli: 1945, lebur: {}, iklim: 'tropis',
    skala: { m: 10, jam: 6, orang: .018, tank: .04, meriam: .05, satuan: 'batalion', lapis: 'skuadron', bawah: 'kompi', tanda: 'II', jalan: 5, tempo: .22 }, laga,
    skenario: [{ id: 'kota45', teater: 'surabaya', judul: 'Uji', sub: '', tahun: 1945, mulai: '1945-11-10', blok: { poros: ['ID'], sekutu: ['UK'], komintern: [] }, perang: [['UK', 'ID']], pasukan: {}, main: ['ID'], letak }], ...t };
  daftarkanTeater(T); pasangTeater('surabaya'); return T;
}
export function perangKota(benih = 1, pemain = -1, T = teaterKota(), D = kotaKecil()): Sim { const s = new Sim(D, T.skenario[0], benih); s.pikirNPC = pikirNPC; if (pemain >= 0) { s.pemain = pemain; s.N[pemain].pemain = true; } return s; }
export const jalan = (s: Sim, hari: number, tiap?: () => void) => { const t = s.hari + hari; while (s.hari < t - 1e-6 && s.usai === null) { s.langkah(.05); tiap?.(); } };

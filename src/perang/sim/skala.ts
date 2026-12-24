/**
 * Arti satuan mesin di tiap teater, dan semua tulisan yang bergantung padanya: jarak, luas, lama, orang, nama satuan, tanggal.
 * Teater tanpa blok `skala` berarti 1 satuan = 1 km, satu hari permainan = 24 jam, dan satuannya korps. Tanpa DOM.
 */
import { T } from './negara';

export interface Skala {
  /** meter per satuan mesin; bawaan 1000 */ m: number;
  /** jam nyata per hari permainan; bawaan 24 */ jam: number;
  /** pengali jumlah orang, tank, dan meriam di tulisan saja: kekuatan di mesin tidak berubah */ orang: number; tank?: number; meriam?: number;
  /** nama satu satuan, huruf kecil; `lapis` untuk satuan lapis baja bila sebutannya lain */ satuan: string; lapis?: string; /** bagian-bagian satu satuan; bawaan "divisi" */ bawah?: string; /** tanda ukuran di pion: XXX korps (bawaan), II batalion, I kompi */ tanda?: string;
  /** pengali laju berjalan di luar pertempuran; bawaan 1. Di atas 8 satuan bisa melompati satu sel dalam langkah .05 hari */ jalan?: number;
  /** pengali hari permainan per detik di layar; bawaan 1 */ tempo?: number;
  /** korps per satu operasi NPC serentak; bawaan 11. Tidak dipakai teater yang punya blok `laga` */ operasiPer?: number;
  /** pengali jangkauan tempur dan jarak antarsatuan; bawaan 1 */ jangkau?: number; rapat?: number;
  /** pengali laju garis yang didesak, laju kapal, dan laju kereta; bawaan 1 = 17, 230, dan 190 satuan per hari. Kapal di atas 1 boleh melewati beberapa titik rute dalam satu langkah, dan bahaya lautnya dihitung menurut jarak, bukan lama */ maju?: number; kapal?: number; kereta?: number;
  /** pengali jarak eselon dari garis (24 sampai 74 satuan); bawaan 1. Turunkan bersama `jangkau`, kalau tidak eselon belakang tidak ikut bertempur */ belakang?: number;
  /** sejauh ini sebuah kota masih disebut pelabuhan, sel; bawaan 3 (30 satuan) */ pantai?: number;
  /** kabar terkepung dikirim mulai sekian orang (satuan mesin, sebelum dikali `orang`); bawaan 60.000 */ kepung?: number;
}
const BAWAAN: Skala = { m: 1000, jam: 24, orang: 1, satuan: 'korps' };
const S = () => T.skala ?? BAWAAN;
export const besarkan = (t: string) => t[0].toUpperCase() + t.slice(1);
const angka = (n: number, pecahan = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: pecahan, minimumFractionDigits: 0 });

/** milidetik nyata per hari permainan */
export const msHari = () => S().jam * 36e5;
/** jarak dalam satuan mesin: "70 km", "1,2 km", "450 m" */
export function jarak(u: number): string { const m = u * S().m; if (m >= 9950) return `${angka(Math.round(m / 1000))} km`; if (m >= 995) return `${angka(m / 1000, 1)} km`; const q = m >= 100 ? 50 : 10; return `${angka(Math.round(m / q) * q)} m`; }
/** kemajuan dari jarak total, satuannya disebut sekali: "3 dari 40 km", "0,4 dari 1,2 km" */
export function jarakDari(a: number, b: number): string { const k = S().m / 1000, p = b * k >= 9.95 ? 0 : 1; return `${angka(a * k, p)} dari ${angka(b * k, p)} km`; }
/** luas sejumlah sel */
export function luas(sel: number): string { const k = S().m / 100, v = sel * k * k; return `${angka(v, v < 9.95 ? 1 : 0)} km²`; }
/** lama dalam hari permainan: "9 hari", "18 jam". Dibulatkan ke atas */
export function lama(hari: number): string { const j = Math.max(0, hari) * S().jam; if (S().jam >= 24 || j > 30) return `${Math.ceil(j / 24 - 1e-6)} hari`; return `${Math.ceil(j - 1e-6)} jam`; }
/** jumlah nyata untuk ditulis */
export const orang = (n: number) => n * S().orang;
export const tank = (n: number) => n * (S().tank ?? S().orang);
export const meriam = (n: number) => n * (S().meriam ?? S().orang);
/** "korps" atau "batalion" */
export const satuan = (tipe?: 'inf' | 'arm') => tipe === 'arm' ? S().lapis ?? S().satuan : S().satuan;
/** "divisi" atau "kompi" */
export const bawahan = () => S().bawah ?? 'divisi';
export const Satuan = (tipe?: 'inf' | 'arm') => besarkan(satuan(tipe));
const BL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
/** pagi, siang, sore, malam */
export const waktu = (d: Date) => { const j = d.getUTCHours(); return j >= 4 && j < 11 ? 'pagi' : j >= 11 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'; };
/** "10 November 1945", atau "10 November, pagi" bila satu hari permainan lebih pendek dari sehari */
export const tanggal = (d: Date) => S().jam < 24 ? `${d.getUTCDate()} ${BL[d.getUTCMonth()]}, ${waktu(d)}` : `${d.getUTCDate()} ${BL[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
/** saat dalam data: tanggal saja berarti pukul 06.00, atau tertulis lengkap "1945-11-15T14:00" */
export const saat = (t: string) => Date.parse(t.length > 10 ? `${t}:00Z` : `${t}T06:00:00Z`);

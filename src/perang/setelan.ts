/** Setelan pemain. Semuanya di localStorage dengan awalan "gd-", dibaca lewat sini, dan berlaku seketika. */
export const simp = { get: (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* mode privat */ } } };
/** nilai bawaan dan nilai tertinggi tiap setelan berangka */
export const ANGKA = {
  'gd-tema': [0, 2], 'gd-suara': [1, 1], 'gd-getar': [1, 1],
  'gd-vol-efek': [10, 10], 'gd-vol-suasana': [10, 10], 'gd-vol-antarmuka': [10, 10],
  /** kecil, biasa, besar */ 'gd-huruf': [1, 2], /** penuh, hemat, mati */ 'gd-efek': [0, 2], /** ikut HP, dikurangi */ 'gd-gerak': [0, 1],
  /** negara, aman buta warna */ 'gd-warna': [0, 1], /** 60, 30 */ 'gd-fps': [0, 1], 'gd-kidal': [0, 1],
  /** terakhir dipakai, 1x, 2x, 4x */ 'gd-awal': [0, 3], /** mati, kabar genting, semua kabar */ 'gd-jeda-kabar': [0, 2],
} as const;
export type Kunci = keyof typeof ANGKA;
/** Nilai yang rusak atau di luar batas (simpanan dari versi lain) kembali ke bawaannya. */
export function setel(k: Kunci): number { const [d, maks] = ANGKA[k], v = Number(simp.get(k, String(d))); return Number.isInteger(v) && v >= 0 && v <= maks ? v : d; }
const pendengar = new Set<() => void>();
export function ubah(k: Kunci, v: number) { simp.set(k, String(v)); for (const f of pendengar) f(); }
export function saatUbah(f: () => void) { pendengar.add(f); return () => { pendengar.delete(f); }; }
export const siarkan = () => { for (const f of pendengar) f(); };
/** volume 0..10 menjadi penguatan; telinga mendengar secara logaritmik, jadi separuh jalan harus terasa separuh */
export const kuat = (v: number) => (v / 10) ** 1.7;
export const tenang = () => setel('gd-gerak') === 1 || typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** petunjuk yang hanya muncul sekali */
export const kunciPetunjuk = (k: string) => /^gd-(ajar|latih|tanda|kota)/.test(k);
export function ulangPetunjuk() { try { for (const k of Object.keys(localStorage)) if (kunciPetunjuk(k)) localStorage.removeItem(k); } catch { /* penyimpanan ditutup */ } }

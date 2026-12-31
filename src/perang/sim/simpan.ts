/** Simpan/muat perang ke IndexedDB. Medan disimpan biner (gzip), sisanya JSON. */
import type { Dunia } from './dunia';
import { Komando, daftarKomando } from './komando';
import { NEGARA, SKENARIO } from './negara';
import { cariMisi } from './daftar-misi';
import { rantaiFront } from './garis';
import { JalanMisi } from './misi';
import { Peran } from './peran';
import { Sim } from './sim';
export interface Berkas { v: 1; sk: string; pemain: number; hari: number; tanggal: string; json: string; medan: ArrayBuffer; /** medan ditulis tanpa gzip (simpanan mendadak saat halaman ditutup) */ mentah?: boolean }
/** Satu perang berjalan di 'otomatis'. Perang yang digeser oleh perang baru menunggu di 'sebelumnya', satu saja, supaya salah tekan tidak pernah menghapus berminggu-minggu bermain. */
const KINI = 'otomatis', DULU = 'sebelumnya';
/** Sambungan dibiarkan terbuka: menulis saat halaman ditutup tidak sempat menunggu sambungan baru. */
let sambung: Promise<IDBDatabase> | null = null, terbuka: IDBDatabase | null = null;
const lupakan = () => { sambung = null; terbuka = null; };
const buka = () => sambung ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('garis-depan', 1); r.onupgradeneeded = () => r.result.createObjectStore('simpan'); r.onsuccess = () => { const db = terbuka = r.result; db.onclose = lupakan; db.onversionchange = () => { db.close(); lupakan(); }; ok(db); }; r.onerror = () => { lupakan(); no(r.error); }; });
/** Selesai pada transaksinya, bukan permintaannya: penyimpanan yang penuh sering baru ketahuan saat transaksi ditutup. */
const kerja = <T>(db: IDBDatabase, m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void, segera = false) => new Promise<T>((ok, no) => {
  const t = db.transaction('simpan', m); let q: IDBRequest<T> | void; t.oncomplete = () => ok((q ? q.result : undefined) as T); t.onabort = () => no(t.error ?? (q && q.error) ?? new Error('transaksi batal'));
  try { q = f(t.objectStore('simpan')); if (segera) t.commit?.(); } catch (e) { try { t.abort(); } catch { /* sudah selesai */ } no(e); }
});
const minta = <T>(f: (s: IDBObjectStore) => IDBRequest<T> | void, m: IDBTransactionMode) => buka().then(db => kerja(db, m, f).catch(e => { if ((e as Error)?.name === 'InvalidStateError' && terbuka === db) lupakan(); throw e; }));

type Potret = Pick<Sim['M'], 'milik' | 'inti' | 'utuh' | 'direbut' | 'panas' | 'kontak' | 'laju' | 'penyerang'>;
const teksJson = (s: Sim) => JSON.stringify({ hari: s.hari, benih: s.R.s, N: s.N, U: s.U, O: s.O, perang: [...s.perang], sekutu: [...s.sekutu], pemain: s.pemain, sulit: s.sulit, usai: s.usai, udara: s.serbuUdara, jam: s.jam, pulih: [...s.M.pulih], alih: s.M.daftarAlih, sendirian: s.sendirian, lanjutBebas: s.lanjutBebas, rebutan: s.rebutan, patuh: s.patuh, ...(s.siasat && { X: s.siasat.X }), ...(s.laga && { L: s.laga.X }), ...(s.komando && { K: s.komando.X }), ...(s.pulau && { P: s.pulau.X }), ...(s.peran && { G: s.peran.X }), ...(s.misi && { Q: s.misi.X }), ...(s.aturan && { A: s.aturan }) });
/** kemas sel a..b menjadi sembilan lapis byte */
function kemas(M: Potret, n: number, m: Uint8Array, a: number, b: number) {
  for (let i = a; i < b; i++) { m[i] = M.milik[i]; m[n + i] = M.inti[i]; m[n * 2 + i] = M.utuh[i] * 255; const h = Math.max(0, Math.min(65535, Math.round((M.direbut[i] + 1000) * 16))); m[n * 3 + i] = h & 255; m[n * 4 + i] = h >> 8; m[n * 5 + i] = M.panas[i] * 255; m[n * 6 + i] = M.kontak[i] * 255; m[n * 7 + i] = Math.min(255, M.laju[i] * 4); m[n * 8 + i] = M.penyerang[i]; }
}
export function bungkus(s: Sim): { json: string; medan: Uint8Array } { const n = s.D.n, m = new Uint8Array(n * 9); kemas(s.M, n, m, 0, n); return { json: teksJson(s), medan: m }; }
/** Potret dipakai berulang: menyalin ke memori yang sudah hangat empat kali lebih murah daripada menyalin ke memori baru. */
let potret: Potret | null = null;
/** Sama dengan bungkus, tetapi hanya menyalin mentah di bingkai ini dan mengemasnya sedikit demi sedikit: simpanan otomatis tidak boleh terasa sebagai sentakan. @returns null bila didahului simpanan lain, yang memakai potret yang sama */
async function bungkusPelan(s: Sim, u: number) {
  const n = s.D.n, m = new Uint8Array(n * 9), M = s.M, json = teksJson(s); let p = potret;
  if (!p || p.milik.length !== n) p = potret = { milik: M.milik.slice(), inti: M.inti.slice(), utuh: M.utuh.slice(), direbut: M.direbut.slice(), panas: M.panas.slice(), kontak: M.kontak.slice(), laju: M.laju.slice(), penyerang: M.penyerang.slice() };
  else { p.milik.set(M.milik); p.inti.set(M.inti); p.utuh.set(M.utuh); p.direbut.set(M.direbut); p.panas.set(M.panas); p.kontak.set(M.kontak); p.laju.set(M.laju); p.penyerang.set(M.penyerang); }
  for (let a = 0, l = Math.ceil(n / 8); a < n; a += l) { await new Promise(ok => setTimeout(ok, 0)); if (u !== urut) return null; kemas(p, n, m, a, Math.min(n, a + l)); } return { json, medan: m };
}
export function pulihkan(D: Dunia, sk: string, json: string, m: Uint8Array): Sim {
  const j = JSON.parse(json), s = new Sim(D, SKENARIO.find(k => k.id === sk)!), n = D.n; s.hari = j.hari; s.R.s = j.benih; s.N = j.N; s.U = j.U; s.O = j.O; s.uMap = new Map(s.U.map(u => [u.id, u])); s.pemain = j.pemain; s.sulit = j.sulit; s.usai = j.usai; s.serbuUdara = j.udara; s.perang.set(j.perang); s.sekutu.set(j.sekutu); s.lanjutId();
  if (j.jam) s.jam = j.jam; s.sendirian = j.sendirian ?? 0; s.lanjutBebas = !!j.lanjutBebas; s.rebutan = j.rebutan ?? 0; s.patuh = !!j.patuh;
  s.M.milik.set(m.subarray(0, n)); s.M.inti.set(m.subarray(n, n * 2)); for (let i = 0; i < n; i++) { s.M.utuh[i] = m[n * 2 + i] / 255; s.M.direbut[i] = (m[n * 3 + i] | (m[n * 4 + i] << 8)) / 16 - 1000; } if (m.length >= n * 9) for (let i = 0; i < n; i++) { s.M.panas[i] = m[n * 5 + i] / 255; s.M.kontak[i] = m[n * 6 + i] / 255; }
  s.M.hitungUlang(); if (m.length >= n * 9) for (let k = 0; k < s.M.nFront; k++) { const i = s.M.front[k]; s.M.laju[i] = m[n * 7 + i] / 4; s.M.penyerang[i] = m[n * 8 + i]; } for (const i of j.pulih ?? []) if (s.M.diFront[i] < 0) s.M.pulih.add(i);
  for (const [i, ke, tunda] of j.alih ?? []) s.M.serahkan(i, ke, tunda); // daerah yang sedang berpindah tangan antar-sekutu melanjutkan perpindahannya
  if (s.siasat && j.X) s.siasat.pulihkan(j.X); if (s.laga && j.L) s.laga.pulihkan(j.L); if (s.pulau && j.P) s.pulau.pulihkan(j.P); for (const q of s.N) if (q.hidup && q.ikut) s.suplai(q); for (const q of s.N) if (q.hidup && q.lemah) s.mulaiGelombang(q); for (const u of [...s.U]) if (u.keadaan === 'laut' && !u.op && !u.jalur) s.pulangLaut(u); // simpanan lama bisa berisi korps yang tersangkut di laut
  if (j.K && daftarKomando(NEGARA[s.pemain]?.kode, s.sk.id).some(k => k.id === j.K.id)) s.komando = new Komando(s, j.K); if (j.G) s.peran = new Peran(s, j.G); const misi = j.Q && cariMisi(j.Q.id); if (misi) s.misi = new JalanMisi(s, misi, j.Q); if (j.A) s.aturan = j.A;
  s.rantai = rantaiFront(s); s.kej.length = 0; return s;
}
const pipa = async (d: Uint8Array, t: CompressionStream | DecompressionStream) => new Response(new Blob([d as BlobPart]).stream().pipeThrough(t as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
const berkas = (s: Sim, json: string, medan: ArrayBuffer): Berkas => ({ v: 1, sk: s.sk.id, pemain: s.pemain, hari: s.hari, tanggal: s.tanggal.toISOString(), json, medan });
const taruh = (f: Berkas, geser?: Berkas) => (o: IDBObjectStore) => { if (geser) o.put(geser, DULU); return o.put(f, KINI); };
/** nomor simpanan terbaru yang diminta: simpanan yang masih dimampatkan tidak boleh menimpa simpanan mendadak yang lebih baru */
let urut = 0;
/** @param geser simpanan perang lain yang akan tertimpa; dipindahkan ke 'sebelumnya' dalam transaksi yang sama. @returns false bila sudah didahului simpanan yang lebih baru */
export async function simpan(s: Sim, geser?: Berkas) { const u = ++urut, f = berkas(s, '', new ArrayBuffer(0)), b = await bungkusPelan(s, u); if (!b) return false; f.json = b.json; f.medan = await pipa(b.medan, new CompressionStream('gzip')); if (u !== urut) return false; await minta(taruh(f, geser), 'readwrite'); return true; }
/** Simpan dalam satu tarikan, tanpa await sebelum put: satu-satunya cara yang selamat bila halaman langsung dimuat ulang. Medannya tidak dimampatkan. */
export function simpanCepat(s: Sim, geser?: Berkas): Promise<unknown> { urut++; const b = bungkus(s), f = berkas(s, b.json, b.medan.buffer as ArrayBuffer); f.mentah = true; if (terbuka) try { return kerja(terbuka, 'readwrite', taruh(f, geser), true); } catch { lupakan(); } return minta(taruh(f, geser), 'readwrite'); }
const lihat = (k: string) => minta<Berkas | undefined>(o => o.get(k), 'readonly').catch(() => undefined);
export const lihatSimpanan = () => lihat(KINI);
export const lihatSebelumnya = () => lihat(DULU);
/** Perang sebelumnya menjadi perang sekarang, dan sebaliknya. */
export const tukarSimpanan = () => minta<unknown>(o => { const a = o.get(KINI); a.onsuccess = () => { const b = o.get(DULU); b.onsuccess = () => { if (!b.result) return; o.put(b.result, KINI); if (a.result) o.put(a.result, DULU); else o.delete(DULU); }; }; }, 'readwrite');
/** Ganti kedua simpanan sekaligus; yang kosong dihapus. */
export const pasangCadangan = (kini?: Berkas, dulu?: Berkas) => { urut++; return minta<unknown>(o => { if (dulu) o.put(dulu, DULU); else o.delete(DULU); return (kini ? o.put(kini, KINI) : o.delete(KINI)) as IDBRequest<unknown>; }, 'readwrite'); };
export const hapusSimpanan = () => { urut++; return minta(o => o.delete(KINI), 'readwrite').catch(() => undefined); };
export async function muat(D: Dunia, f: Berkas) { const m = new Uint8Array(f.medan); return pulihkan(D, f.sk, f.json, f.mentah ? m : new Uint8Array(await pipa(m, new DecompressionStream('gzip')))); }

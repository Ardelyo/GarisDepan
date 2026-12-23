/** Simpan/muat perang ke IndexedDB. Medan disimpan biner (gzip), sisanya JSON. */
import type { Dunia } from './dunia';
import { SKENARIO } from './negara';
import { rantaiFront } from './garis';
import { Sim } from './sim';
export interface Berkas { v: 1; sk: string; pemain: number; hari: number; tanggal: string; json: string; medan: ArrayBuffer }
const buka = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('garis-depan', 1); r.onupgradeneeded = () => r.result.createObjectStore('simpan'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const minta = <T>(f: (s: IDBObjectStore) => IDBRequest<T>, m: IDBTransactionMode) => buka().then(db => new Promise<T>((ok, no) => { const q = f(db.transaction('simpan', m).objectStore('simpan')); q.onsuccess = () => { ok(q.result); db.close(); }; q.onerror = () => { no(q.error); db.close(); }; }));

export function bungkus(s: Sim): { json: string; medan: Uint8Array } {
  const n = s.D.n, m = new Uint8Array(n * 9); m.set(s.M.milik, 0); m.set(s.M.inti, n); for (let i = 0; i < n; i++) { m[n * 2 + i] = s.M.utuh[i] * 255; const h = Math.max(0, Math.min(65535, Math.round((s.M.direbut[i] + 1000) * 16))); m[n * 3 + i] = h & 255; m[n * 4 + i] = h >> 8; m[n * 5 + i] = s.M.panas[i] * 255; m[n * 6 + i] = s.M.kontak[i] * 255; m[n * 7 + i] = Math.min(255, s.M.laju[i] * 4); m[n * 8 + i] = s.M.penyerang[i]; }
  return { json: JSON.stringify({ hari: s.hari, benih: s.R.s, N: s.N, U: s.U, O: s.O, perang: [...s.perang], sekutu: [...s.sekutu], pemain: s.pemain, sulit: s.sulit, usai: s.usai, udara: s.serbuUdara, jam: s.jam, pulih: [...s.M.pulih], sendirian: s.sendirian, lanjutBebas: s.lanjutBebas, rebutan: s.rebutan, patuh: s.patuh }), medan: m };
}
export function pulihkan(D: Dunia, sk: string, json: string, m: Uint8Array): Sim {
  const j = JSON.parse(json), s = new Sim(D, SKENARIO.find(k => k.id === sk)!), n = D.n; s.hari = j.hari; s.R.s = j.benih; s.N = j.N; s.U = j.U; s.O = j.O; s.uMap = new Map(s.U.map(u => [u.id, u])); s.pemain = j.pemain; s.sulit = j.sulit; s.usai = j.usai; s.serbuUdara = j.udara; s.perang.set(j.perang); s.sekutu.set(j.sekutu); s.lanjutId();
  if (j.jam) s.jam = j.jam; s.sendirian = j.sendirian ?? 0; s.lanjutBebas = !!j.lanjutBebas; s.rebutan = j.rebutan ?? 0; s.patuh = !!j.patuh;
  s.M.milik.set(m.subarray(0, n)); s.M.inti.set(m.subarray(n, n * 2)); for (let i = 0; i < n; i++) { s.M.utuh[i] = m[n * 2 + i] / 255; s.M.direbut[i] = (m[n * 3 + i] | (m[n * 4 + i] << 8)) / 16 - 1000; } if (m.length >= n * 9) for (let i = 0; i < n; i++) { s.M.panas[i] = m[n * 5 + i] / 255; s.M.kontak[i] = m[n * 6 + i] / 255; }
  s.M.hitungUlang(); if (m.length >= n * 9) for (let k = 0; k < s.M.nFront; k++) { const i = s.M.front[k]; s.M.laju[i] = m[n * 7 + i] / 4; s.M.penyerang[i] = m[n * 8 + i]; } for (const i of j.pulih ?? []) if (s.M.diFront[i] < 0) s.M.pulih.add(i);
  for (const q of s.N) if (q.hidup && q.ikut) s.suplai(q); for (const q of s.N) if (q.hidup && q.lemah) s.mulaiGelombang(q); for (const u of [...s.U]) if (u.keadaan === 'laut' && !u.op && !u.jalur) s.pulangLaut(u); // simpanan lama bisa berisi korps yang tersangkut di laut
  s.rantai = rantaiFront(s); s.kej.length = 0; return s;
}
const pipa = async (d: Uint8Array, t: CompressionStream | DecompressionStream) => new Response(new Blob([d as BlobPart]).stream().pipeThrough(t as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
export async function simpan(s: Sim) { const b = bungkus(s), medan = await pipa(b.medan, new CompressionStream('gzip')); const f: Berkas = { v: 1, sk: s.sk.id, pemain: s.pemain, hari: s.hari, tanggal: s.tanggal.toISOString(), json: b.json, medan }; await minta(o => o.put(f, 'otomatis'), 'readwrite'); }
export const lihatSimpanan = () => minta<Berkas | undefined>(o => o.get('otomatis'), 'readonly').catch(() => undefined);
export const hapusSimpanan = () => minta(o => o.delete('otomatis'), 'readwrite').catch(() => undefined);
export async function muat(D: Dunia, f: Berkas) { return pulihkan(D, f.sk, f.json, new Uint8Array(await pipa(new Uint8Array(f.medan), new DecompressionStream('gzip')))); }

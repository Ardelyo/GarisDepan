/** Cadangan: satu berkas JSON berisi kedua simpanan perang, rekor, dan setelan. Isinya dari luar, jadi semuanya diperiksa sebelum satu pun ditulis. */
import { TEATER, cariSkenario } from './negara';
import type { Berkas } from './simpan';
export interface Cadangan { kini?: Berkas; dulu?: Berkas; setelan: Record<string, string> }
export const BATAS = 40_000_000;
const ke64 = (b: ArrayBuffer) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const dari64 = (t: string) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const kemas = (f?: Berkas) => f && { ...f, medan: ke64(f.medan) };
export function tulisCadangan(c: Cadangan): string { return JSON.stringify({ jenis: 'garis-depan', v: 1, kini: kemas(c.kini), dulu: kemas(c.dulu), setelan: c.setelan }); }
function periksa(q: unknown): Berkas | undefined {
  if (q === undefined || q === null) return undefined; const f = q as Record<string, unknown>, k = typeof f.sk === 'string' ? cariSkenario(f.sk) : undefined; if (!k || f.v !== 1) throw new Error('perang tidak dikenal');
  if (!Number.isInteger(f.pemain) || !TEATER[k.teater]!.negara[f.pemain as number] || typeof f.hari !== 'number' || !Number.isFinite(f.hari) || typeof f.tanggal !== 'string' || isNaN(Date.parse(f.tanggal)) || typeof f.json !== 'string' || typeof f.medan !== 'string') throw new Error('perang rusak');
  const j = JSON.parse(f.json) as { N?: unknown; U?: unknown }; if (!Array.isArray(j.N) || !Array.isArray(j.U)) throw new Error('perang rusak');
  return { v: 1, sk: k.id, pemain: f.pemain as number, hari: f.hari, tanggal: f.tanggal, json: f.json, medan: dari64(f.medan), ...(f.mentah === true ? { mentah: true } : {}) };
}
/** @throws bila bukan cadangan Garis Depan yang utuh */
export function bacaCadangan(teks: string): Cadangan {
  if (teks.length > BATAS) throw new Error('terlalu besar'); const j = JSON.parse(teks) as Record<string, unknown> | null; if (!j || j.jenis !== 'garis-depan' || j.v !== 1) throw new Error('bukan cadangan');
  const setelan: Record<string, string> = {}; if (j.setelan && typeof j.setelan === 'object') for (const [k, v] of Object.entries(j.setelan)) if (/^gd-[\w:.-]{1,60}$/.test(k) && k !== 'gd-coba' && typeof v === 'string' && v.length <= 64) setelan[k] = v;
  return { kini: periksa(j.kini), dulu: periksa(j.dulu), setelan };
}

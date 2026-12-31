/** Bintang misi. Tiap misi satu kunci "gd-misi-<id>" berisi tiga angka 0 atau 1, jadi ikut terbawa dan terhapus bersama setelan lain. */
import { simp } from './setelan';
import { operasiMisi } from './sim/daftar-misi';
import type { HasilMisi } from './sim/misi';
export type Bintang = [boolean, boolean, boolean];
export function bintang(id: string): Bintang { const t = simp.get(`gd-misi-${id}`, ''); return /^[01]{3}$/.test(t) ? [...t].map(q => q === '1') as Bintang : [false, false, false]; }
export const jumlahBintang = (id: string) => bintang(id).filter(Boolean).length;
/** Bintang yang pernah didapat tidak pernah hilang. @returns bintang yang baru */
export function catatBintang(id: string, h: HasilMisi): Bintang { const a = bintang(id), b = a.map((q, i) => q || h.bintang[i]) as Bintang; simp.set(`gd-misi-${id}`, b.map(Number).join('')); return b.map((q, i) => q && !a[i]) as Bintang; }
/** misi yang harus dimenangkan dulu, atau undefined bila sudah terbuka. Misi pertama tiap operasi selalu terbuka */
export function kunciMisi(id: string) { const l = operasiMisi(id).misi, d = l[l.findIndex(m => m.id === id) - 1]; return d && !bintang(d.id)[0] && !bintang(id)[0] ? d : undefined; }

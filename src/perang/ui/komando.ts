/** Langkah kedua layar pilih, di teater yang membagi negaranya: bagian mana yang dipegang pemain. Tulisan langsung di atas peta, dan petanya sendiri bisa diketuk. */
import { tr } from '../bahasa/bahasa';
import type { Kamera } from '../render/kamera';
import { dalamPoligon } from '../sim/cuaca';
import { daftarKomando, type DataKomando } from '../sim/komando';
import { NEGARA, T } from '../sim/negara';
import type { Korps, Sim } from '../sim/sim';
import { satuan } from '../sim/skala';
import { el, ikon, tombol } from './dasar';

const proyeksi = (q: [number, number]): [number, number] => T.khusus?.proyeksi?.(q[0], q[1]) ?? q;
export const dalamKomando = (k: DataKomando, x: number, y: number): boolean => k.wilayah.some(w => dalamPoligon(x, y, w.map(q => proyeksi(q as [number, number]))));
/** satuan yang akan dipegang bila komando ini dipilih: yang berada di wilayahnya, dan yang disebut rencana menuju ke sana (sama dengan pembagian di sim/komando.ts) */
export function satuanKomando(s: Sim, nat: number, k: DataKomando | null): Korps[] {
  const uu = s.U.filter(u => u.nat === nat); if (!k) return uu; const P = k.wilayah.map(w => w.map(q => proyeksi(q as [number, number]))), di = (x: number, y: number) => P.some(p => dalamPoligon(x, y, p)), R = s.siasat?.daftarRencana(nat).filter(q => !q.usai && q.r.satuan) ?? [];
  return uu.filter(u => { const r = R.find(q => q.r.satuan!.split('|').some(n => u.nama.startsWith(n)))?.r; if (!r) return di(u.x, u.y); const t = s.siasat!.k(r.ke); return !!t && di(t.x, t.y); });
}
/** kotak yang dibingkai kamera untuk satu komando, satuan peta */
export function kotakKomando(k: DataKomando): [number, number, number, number] {
  const p = (k.bingkai ? [k.bingkai[0], k.bingkai[1], [k.bingkai[0][0], k.bingkai[1][1]], [k.bingkai[1][0], k.bingkai[0][1]]] : k.wilayah.flat()).map(q => proyeksi(q as [number, number])); return [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
}

/** "ke-25" tidak dipotong di tanda hubungnya */
const utuh = (t: string) => t.split(/(\S+-\S+)/).map(q => q.includes('-') ? el('span', 'utuh', q) : q);

export class LayarKomando {
  readonly el: HTMLElement; readonly bawah: HTMLElement; private kata = el('p', 'komando-teks'); private sisa = el('p', 'komando-sisa'); private tugas = el('p', 'komando-sisa'); private baris: HTMLElement; private nama: { id: string; e: HTMLElement; x: number; y: number }[];
  constructor(private s: Sim, private nat: number, public id: string | null, balik: () => void, ganti: (id: string | null) => void, mulai: HTMLElement) {
    const kode = NEGARA[nat].kode, K = daftarKomando(kode, this.s.sk.id); this.nama = K.map(k => { const [x, y] = this.pusat(k); return { id: k.id, e: tombol('nama-komando', utuh(k.nama), () => ganti(k.id)), x, y }; });
    this.baris = el('div', 'komando-pilihan', [...K.map(k => [k.id, k.nama] as const), [null, 'Semuanya'] as const].map(([i, n]) => { const b = tombol('', utuh(n), () => ganti(i)); b.dataset.k = i ?? ''; return b; })); this.baris.setAttribute('role', 'group'); this.baris.setAttribute('aria-label', 'Bagian yang kamu pegang');
    this.bawah = el('div', 'komando-bawah', [this.baris, this.kata, this.sisa, this.tugas, mulai]); this.el = el('div', 'pilih komando', [el('div', 'nama-peta', this.nama.map(q => q.e)), el('div', 'komando-atas', [tombol('balik', [ikon('balik', 26)], balik, 'Kembali ke pilihan negara'), el('h2', '', 'Pilih bagianmu')]), this.bawah]); this.pilih(id);
  }
  /** tempat nama ditulis: titik berat tanahnya sendiri di dalam komando */
  private pusat(k: DataKomando): [number, number] { const { D, M } = this.s, [x0, y0, x1, y1] = kotakKomando(k), g = D.gw; let n = 0, a = 0, b = 0; for (let j = Math.max(0, (y0 / 10) | 0); j < Math.min(D.gh, y1 / 10); j += 2) for (let i = Math.max(0, (x0 / 10) | 0); i < Math.min(g, x1 / 10); i += 2) if (M.milik[j * g + i] === this.nat && D.walk[j * g + i]) { n++; a += i; b += j; } return n ? [a / n * 10, b / n * 10] : [(x0 + x1) / 2, (y0 + y1) / 2]; }
  pilih(id: string | null) {
    this.id = id; const K = daftarKomando(NEGARA[this.nat].kode, this.s.sk.id), k = K.find(q => q.id === id) ?? null, semua = satuanKomando(this.s, this.nat, null).length, n = satuanKomando(this.s, this.nat, k).length;
    this.baris.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === (id ?? '')))); for (const q of this.nama) q.e.classList.toggle('kini', q.id === id) /* yang dipilih sudah menyala di peta dan tertulis di bawah; namanya tidak perlu menutupi pasukannya */;
    this.kata.textContent = tr(k?.teks ?? `Seluruh ${NEGARA[this.nat].nama}, dari ujung ke ujung. Lebih banyak yang harus diawasi sekaligus.`);
    this.sisa.textContent = tr(k ? `${n} ${satuan()}. ${semua - n > 0 ? `${semua - n} lagi dipimpin ${k.jenderal ?? 'jenderal'} dan bisa kamu ambil kapan saja.` : 'Tidak ada yang tersisa di luar bagian ini.'}` : `${semua} ${satuan()}, semuanya menunggu perintahmu.`);
    const P = this.s.sk.peran, kode = NEGARA[this.nat].kode, p = (k ? P?.[`${kode}:${k.id}`] : undefined) ?? P?.[kode]; this.tugas.textContent = tr(p ? `Tugas: ${p.teks}` : '');
  }
  /** ketukan di peta: komando yang tanahnya disentuh */
  di(x: number, y: number): string | undefined { return daftarKomando(NEGARA[this.nat].kode, this.s.sk.id).find(k => dalamKomando(k, x, y))?.id; }
  ikut(K: Kamera) { for (const q of this.nama) { const [x, y] = K.kePx(q.x, q.y); q.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; } }
}

/** Atur perang: pengaturan perang bebas sebelum dimulai. Bentuknya sama dengan layar Setelan. */
import { simp } from '../setelan';
import type { Aturan } from '../sim/sim';
import { WARNA_SENDIRI } from '../render/pion';
import { el, ikon, tombol } from './dasar';
interface Pilihan { judul: string; ket: string; opsi: string[]; nilai: number[]; biasa: number; /** tidak berlaku di pertempuran satu kota */ benua?: boolean }
export const ATURAN: Pilihan[] = [
  { judul: 'Kekuatan lawan', ket: 'Berlaku di atas tingkat kesulitan.', opsi: ['Lemah', 'Biasa', 'Kuat', 'Sangat kuat'], nilai: [.8, 1, 1.2, 1.4], biasa: 1 },
  { judul: 'Keberanian lawan', ket: 'Lawan yang berani lebih sering menyerang, juga saat belum siap.', opsi: ['Hati-hati', 'Biasa', 'Berani'], nilai: [.7, 1, 1.35], biasa: 1, benua: true },
  { judul: 'Pasukan awalmu', ket: '', opsi: ['Sedikit', 'Biasa', 'Banyak'], nilai: [.75, 1, 1.3], biasa: 1 },
  { judul: 'Pasukan baru', ket: 'Orang dan industri yang masuk tiap hari.', opsi: ['Lambat', 'Biasa', 'Cepat'], nilai: [.6, 1, 1.6], biasa: 1, benua: true },
  { judul: 'Batas waktu', ket: 'Tanpa batas, perang hanya berhenti bila kamu kalah.', opsi: ['Biasa', 'Tanpa batas'], nilai: [0, 1], biasa: 0, benua: true },
  { judul: 'Warna negaramu', ket: '', opsi: WARNA_SENDIRI.map(w => w.nama), nilai: WARNA_SENDIRI.map((_, i) => i), biasa: 0 },
];
const biasa = () => ATURAN.map(p => p.biasa);
export function bacaAturan(): number[] { const t = simp.get('gd-aturan', ''); return t.length === ATURAN.length && [...t].every((q, i) => +q >= 0 && +q < ATURAN[i].opsi.length) ? [...t].map(Number) : biasa(); }
const berlaku = (i: number, kota: boolean) => !(kota && ATURAN[i].benua);
export const jumlahUbah = (v: number[], kota: boolean) => v.filter((q, i) => berlaku(i, kota) && q !== ATURAN[i].biasa).length;
/** null bila semuanya biasa, jadi perangnya sama persis dengan perang tanpa aturan */
export function keAturan(v: number[], kota: boolean): Aturan | null { if (!jumlahUbah(v, kota)) return null; const n = (i: number) => ATURAN[i].nilai[berlaku(i, kota) ? v[i] : ATURAN[i].biasa]; return { kuat: n(0), berani: n(1), awal: n(2), bala: n(3), bebas: n(4) === 1, warna: n(5) }; }
export function layarAturan(v: number[], kota: boolean, ubah: (v: number[]) => void, tutup: () => void): HTMLElement {
  const isi = el('section'), lukis = () => isi.replaceChildren(...ATURAN.flatMap((p, i) => { if (!berlaku(i, kota)) return []; const g = el('div', 'pilih-setelan', p.opsi.map((o, k) => { const b = tombol('', [i === 5 && k > 0 && contoh(k), el('span', '', o)], () => { if (v[i] === k) return; v[i] = k; simp.set('gd-aturan', v.join('')); g.querySelectorAll('button').forEach((q, z) => q.setAttribute('aria-pressed', String(z === k))); ubah(v); }); b.setAttribute('aria-pressed', String(v[i] === k)); return b; })); g.setAttribute('role', 'group'); const r = el('div', 'baris-setelan', [el('div', '', [el('b', '', p.judul), p.ket && el('p', '', p.ket)]), g]); g.setAttribute('aria-label', r.querySelector('b')!.textContent!); return [r]; }),
    el('p', 'kredit', 'Perang yang diatur tidak mencatat rekor. Misi tidak terpengaruh.'), tombol('garis', 'Kembalikan ke biasa', () => { v.splice(0, v.length, ...biasa()); simp.set('gd-aturan', v.join('')); lukis(); ubah(v); }));
  const contoh = (k: number) => { const s = el('i', 'contoh-warna'); s.style.background = WARNA_SENDIRI[k].peta[2]; return s; }; lukis();
  const L = el('div', 'setelan', [el('div', 'setelan-atas', [tombol('balik', [ikon('balik', 26)], tutup, 'Kembali'), el('h2', '', 'Atur perang')]), el('div', 'setelan-isi', [isi])]); L.addEventListener('pointerdown', e => e.stopPropagation()); return L;
}

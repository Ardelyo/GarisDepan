/**
 * Tanda niat komandan: satu lukisan untuk peta, kartu korps, dan halaman "Arti tanda".
 * Bentuk yang membedakan, bukan hanya warna, supaya terbaca tanpa membedakan warna.
 */
import type { Niat } from '../sim/sadar';

type C = CanvasRenderingContext2D;
/** niat, nama, dan arti satu baris; urut dari tenang ke gawat */
export const ARTI_NIAT: [Niat, string, string][] = [
  ['sayap', 'Menutup sayap', 'Melebar ke sisi yang terbuka.'],
  ['bantu', 'Menggantikan', 'Mengambil alih garis korps yang lelah.'],
  ['istirahat', 'Memulihkan diri', 'Ditarik sebentar ke belakang garis.'],
  ['kejar', 'Ikut maju', 'Bergerak di samping seranganmu.'],
  ['lentur', 'Mundur teratur', 'Pindah ke medan yang lebih mudah dipertahankan.'],
  ['lolos', 'Keluar dari jepitan', 'Mundur sebelum jalur suplainya tertutup.'],
  ['terobos', 'Menerobos', 'Sudah terkepung, membuka jalan ke kawan.'],
];
const gawat = (n: Niat) => n === 'terobos' || n === 'lolos';

/** Tanda niat berjari-jari z di titik asal. `maju` = arah hadap korps (rad, 0 = ke atas layar). */
export function lukisTanda(c: C, niat: Niat, z: number, maju: number) {
  const s = z * .54, g = gawat(niat); c.fillStyle = g ? '#cf2f4b' : '#f1ede0'; c.strokeStyle = '#0a1112'; c.lineWidth = Math.max(1, z * .13); c.beginPath(); c.arc(0, 0, z, 0, 7); c.fill(); c.stroke();
  c.save(); c.strokeStyle = g ? '#fff' : '#14201f'; c.lineWidth = Math.max(1.4, z * .25); c.lineCap = c.lineJoin = 'round'; c.beginPath();
  const garis = (...p: number[]) => { c.moveTo(p[0] * s, p[1] * s); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * s, p[i + 1] * s); };
  const arah = (a: number, dua: boolean) => { c.rotate(a); for (const y of dua ? [-.6, .5] : [-.05]) garis(-.85, y + .42, 0, y - .42, .85, y + .42); };
  if (niat === 'istirahat') { garis(-.42, -.72, -.42, .72); garis(.42, -.72, .42, .72); }
  else if (niat === 'bantu') { garis(-.85, 0, .85, 0); garis(0, -.85, 0, .85); }
  else if (niat === 'sayap') { c.rotate(maju); garis(-1, 0, 1, 0); garis(-.5, -.52, -1, 0, -.5, .52); garis(.5, -.52, 1, 0, .5, .52); }
  else if (niat === 'kejar' || niat === 'terobos') arah(maju, true); else arah(maju + Math.PI, niat === 'lolos');
  c.stroke(); c.restore();
}
/** Tanda seru korps yang terputus dari suplai. Kotak, supaya tidak tertukar dengan tanda niat yang bulat. */
export function lukisTerkepung(c: C, z: number) {
  const q = z * .9; c.fillStyle = '#cf2f4b'; c.strokeStyle = '#0a1112'; c.lineWidth = Math.max(1, z * .13); c.beginPath(); c.rect(-q, -q, q * 2, q * 2); c.fill(); c.stroke(); c.fillStyle = '#fff'; const w = Math.max(1, z * .17); c.fillRect(-w, -z * .6, w * 2, z * .7); c.fillRect(-w, z * .3, w * 2, w * 2);
}

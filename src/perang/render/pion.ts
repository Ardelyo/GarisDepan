/** Pion korps: lingkaran / belah ketupat / kotak, roda gigi untuk lapis baja, motif cabang, tanda XXX, nomor. */
import { NEGARA } from '../sim/negara';
import type { Tipe } from '../sim/sim';
export type Bentuk = 'bulat' | 'belah' | 'kotak';
const KHUSUS: Record<string, [string, string]> = { DE: ['#19272d', '#3f7375'], SU: ['#4b222c', '#86594f'], UK: ['#2f5f39', '#6a8c47'], FR: ['#235e5e', '#4f9490'] };
function campur(a: string, b: string, t: number) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); const f = (s: number) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return `rgb(${f(16)},${f(8)},${f(0)})`; }
export function warnaPion(nat: number): [string, string] { const n = NEGARA[nat]; return KHUSUS[n.kode] ?? [campur(n.w[0], '#0c1213', .28), campur(n.w[0], n.aksen, .42)]; }

function bentukJalur(c: CanvasRenderingContext2D, b: Bentuk, r: number) {
  c.beginPath(); if (b === 'bulat') c.arc(0, 0, r, 0, 7); else if (b === 'kotak') { const s = r * .87; c.rect(-s, -s, s * 2, s * 2); } else { const s = r * 1.12; c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); }
}
/** r = jari-jari pion (tanpa gigi). Digambar di titik asal. */
export function lukisPion(c: CanvasRenderingContext2D, r: number, nat: number, bentuk: Bentuk, tipe: Tipe, no: string, opsi: { redup?: boolean; pilih?: boolean; tanda?: string; polos?: boolean } = {}) {
  const [isi, motif] = warnaPion(nat); const garis = opsi.redup ? '#7d8686' : '#cdd3d1';
  c.save(); c.lineJoin = 'round';
  if (r < 6.5 || opsi.polos) { bentukJalur(c, bentuk, r); c.fillStyle = isi; c.fill(); c.lineWidth = Math.max(1, r * .22); c.strokeStyle = garis; c.stroke(); if (tipe === 'arm') { bentukJalur(c, bentuk, r * .36); c.fillStyle = garis; c.fill(); } c.restore(); return; }
  c.shadowColor = 'rgba(3,8,9,.55)'; c.shadowBlur = r * .28; c.shadowOffsetY = r * .08;
  if (tipe === 'arm') { // roda gigi
    c.fillStyle = opsi.redup ? '#727c7a' : '#a9b3b0'; c.beginPath(); const n = 8;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - (bentuk === 'belah' ? 0 : Math.PI / 8 * (bentuk === 'bulat' ? 1 : 0)); const q = bentuk === 'bulat' ? 1 : bentuk === 'kotak' ? (i % 2 ? 1.2 : .9) : (i % 2 ? .84 : 1.14); const w = .17; for (const [da, rr] of [[-w * 1.35, r * q * .96], [-w, r * q * 1.27], [w, r * q * 1.27], [w * 1.35, r * q * .96]]) { const x = Math.cos(a + da) * rr, y = Math.sin(a + da) * rr; da === -w * 1.35 ? c.moveTo(x, y) : c.lineTo(x, y); } c.closePath(); } c.fill();
    bentukJalur(c, bentuk, r * 1.05); c.fill();
  }
  bentukJalur(c, bentuk, r); c.fillStyle = isi; c.fill(); c.shadowColor = 'transparent';
  c.save(); bentukJalur(c, bentuk, r * .95); c.clip(); c.strokeStyle = motif; c.lineWidth = Math.max(1, r * .1);
  if (tipe === 'arm') { c.beginPath(); c.ellipse(0, r * .1, r * .66, r * .4, 0, 0, 7); c.stroke(); } else { c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, r); c.moveTo(r, -r); c.lineTo(-r, r); c.stroke(); } c.restore();
  bentukJalur(c, bentuk, r); c.lineWidth = Math.max(1.1, r * .085); c.strokeStyle = opsi.pilih ? '#ffffff' : garis; c.stroke();
  if (bentuk === 'belah' && r > 12) { const s = r * 1.12; c.lineWidth = r * .15; c.beginPath(); c.moveTo(-s * .62, s * .38); c.lineTo(0, s); c.lineTo(s * .62, s * .38); c.stroke(); }
  c.textAlign = 'center'; c.fillStyle = '#f0f2ee'; const kecil = no.length > 2; const fs = r * (kecil ? .86 : 1.06); c.font = `700 ${fs}px "Barlow Condensed"`; c.textBaseline = 'alphabetic'; const y = r * (r > 12 ? .5 : .36);
  c.lineWidth = Math.max(1.5, r * .16); c.strokeStyle = isi; c.strokeText(no, 0, y); c.fillText(no, 0, y);
  if (r > 12) { c.font = `600 ${r * .4}px "Barlow Condensed"`; c.fillStyle = '#d3d8d5'; c.fillText(opsi.tanda ?? 'XXX', 0, -r * .43); }
  c.restore();
}

/** Atlas sprite pion supaya ratusan korps murah digambar. */
export class AtlasPion {
  private m = new Map<string, HTMLCanvasElement>();
  ambil(r: number, dpr: number, nat: number, bentuk: Bentuk, tipe: Tipe, no: string, redup: boolean): HTMLCanvasElement {
    const q = Math.max(3, Math.round(r * 2) / 2), k = `${q}|${dpr}|${nat}|${bentuk}|${tipe}|${no}|${redup ? 1 : 0}`; let v = this.m.get(k);
    if (!v) { if (this.m.size > 1400) this.m.clear(); const s = Math.ceil(q * 3.4 * dpr); v = document.createElement('canvas'); v.width = v.height = s; const c = v.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, s / 2, s / 2); lukisPion(c, q, nat, bentuk, tipe, no, { redup }); this.m.set(k, v); }
    return v;
  }
  bersih() { this.m.clear(); }
}

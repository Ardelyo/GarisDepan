/** Pion korps: lingkaran / belah ketupat / kotak, roda gigi untuk lapis baja, motif cabang, tanda XXX, nomor. */
import { NEGARA, T } from '../sim/negara';
import type { Tipe } from '../sim/sim';
export type Bentuk = 'bulat' | 'belah' | 'kotak';
/** warna pion yang dipilih tangan, menurut teater: kode negara yang sama bisa berwarna lain di peta lain */
const KHUSUS: Record<string, Record<string, [string, string]>> = { eropa: { DE: ['#19272d', '#3f7375'], SU: ['#4b222c', '#86594f'], UK: ['#2f5f39', '#6a8c47'], FR: ['#223a68', '#5f86c4'] }, asia: { JP: ['#5a1a26', '#a9505c'], CN: ['#0c3450', '#3f7fae'], UK: ['#123f2a', '#3f8f63'], NL: ['#5e3d12', '#b98232'], SU: ['#33264a', '#7b62a4'] }, asteng: { JP: ['#5a1a26', '#a9505c'], UK: ['#123f2a', '#3f8f63'], NL: ['#5e3d12', '#b98232'], US: ['#26376a', '#5f80c8'], TH: ['#4c4d12', '#9a9c38'], IC: ['#1f4a62', '#5590ab'] } };
/** Warna menurut pihak, bukan negara (setelan untuk buta warna): kawan biru, musuh jingga, netral kelabu. null = warna negara. */
const PIHAK: { isi: string; motif: string; aksen: string; peta: [string, string, string] }[] = [
  { isi: '#123e6b', motif: '#4a90cf', aksen: '#6db4f0', peta: ['#1d5587', '#9cc4e4', '#2b6aa3'] }, { isi: '#3b4342', motif: '#79847f', aksen: '#b4bdb8', peta: ['#4a5452', '#cfd3c9', '#6b746f'] }, { isi: '#6e3606', motif: '#d98a35', aksen: '#f5a548', peta: ['#8f4f10', '#efb878', '#b2691c'] },
];
let pihak: number[] | null = null;
/** @returns apakah ada yang berubah, jadi gambar tersimpan harus dibuat ulang */
export function aturPihak(p: number[] | null): boolean { if (p === pihak || p && pihak && p.length === pihak.length && p.every((v, i) => v === pihak![i])) return false; pihak = p; return true; }
/** warna pilihan pemain untuk negaranya sendiri di perang bebas; yang pertama berarti warna asli */
export const WARNA_SENDIRI: { nama: string; isi: string; motif: string; aksen: string; peta: [string, string, string] }[] = [
  { nama: 'Asli', ...PIHAK[1] }, { nama: 'Biru', isi: '#123e6b', motif: '#4a90cf', aksen: '#6db4f0', peta: ['#1d5587', '#9cc4e4', '#2b6aa3'] }, { nama: 'Hijau', isi: '#1c4a2c', motif: '#5fa56f', aksen: '#86d197', peta: ['#2a6a41', '#a9d3ae', '#37804f'] },
  { nama: 'Ungu', isi: '#43255f', motif: '#9a6cc4', aksen: '#c39ae8', peta: ['#5c3880', '#ccb4e0', '#6f4798'] }, { nama: 'Kuning', isi: '#5c4408', motif: '#c79a2c', aksen: '#ecc452', peta: ['#80621a', '#e8d28e', '#9b7a24'] },
];
let sendiri: { nat: number; w: number } | null = null;
/** @returns apakah ada yang berubah */
export function aturWarna(nat: number, w: number): boolean { const b = w > 0 && w < WARNA_SENDIRI.length ? { nat, w } : null; if (b?.nat === sendiri?.nat && b?.w === sendiri?.w) return false; sendiri = b; return true; }
const milikPihak = (nat: number) => pihak && nat > 0 ? PIHAK[pihak[nat] ?? 1] : sendiri?.nat === nat ? WARNA_SENDIRI[sendiri.w] : null;
export const aksenPihak = (nat: number) => milikPihak(nat)?.aksen;
/** warna wilayah di peta: rona pihak, dengan sedikit warna asli supaya dua sekutu tetap bisa dibedakan */
export function warnaPeta(nat: number, tema: number): string { const n = NEGARA[nat], q = milikPihak(nat); if (!q) return n.w[tema]; const a = parseInt(q.peta[tema].slice(1), 16), b = parseInt(n.w[tema].slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round(((a >> s) & 255) * .8 + ((b >> s) & 255) * .2).toString(16).padStart(2, '0')).join(''); }
function campur(a: string, b: string, t: number) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); const f = (s: number) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return `rgb(${f(16)},${f(8)},${f(0)})`; }
type RGB = [number, number, number];
const urai = (h: string): RGB => { const p = parseInt(h.slice(1), 16); return [p >> 16, (p >> 8) & 255, p & 255]; };
/** terang relatif (0..1) menurut WCAG */
export const terang = (w: RGB) => { const f = (v: number) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(w[0]) + .7152 * f(w[1]) + .0722 * f(w[2]); };
export interface WarnaDivisi { /** badan kotak, garis silang, dan tepi luarnya */ isi: RGB; tinta: string; tepi: string }
/**
 * Warna divisi dan meriam. Badannya selalu berlawanan terang dengan tanah: pelat terang bertinta gelap di tema gelap, pelat gelap bertinta terang di Atlas.
 * Rona negara dipertahankan, terangnya digeser sampai cukup, jadi berlaku untuk negara mana pun di teater mana pun.
 */
export function warnaDivisi(nat: number, tema: number): WarnaDivisi {
  const n = NEGARA[nat], geser = (w: RGB, ke: RGB, sah: (t: number) => boolean): RGB => { let q = w; for (let t = 0; t <= 1 && !sah(terang(q)); t += .04) q = w.map((v, i) => Math.round(v + (ke[i] - v) * t)) as RGB; return q; };
  const q = milikPihak(nat); if (tema === 1) return { isi: geser(urai(q?.isi ?? KHUSUS[T.id]?.[n.kode]?.[0] ?? n.w[0]), [8, 14, 15], t => t <= .026), tinta: '#f3efe2', tepi: '#f6f3e8' };
  return { isi: geser(urai(q?.aksen ?? n.aksen), [246, 242, 228], t => t >= (tema === 2 ? .5 : .42)), tinta: '#10191a', tepi: '#0a1112' };
}
export function warnaPion(nat: number): [string, string] { const n = NEGARA[nat], q = milikPihak(nat); return q ? [q.isi, q.motif] : KHUSUS[T.id]?.[n.kode] ?? [campur(n.w[0], '#0c1213', .28), campur(n.w[0], n.aksen, .42)]; }

function bentukJalur(c: CanvasRenderingContext2D, b: Bentuk, r: number) {
  c.beginPath(); if (b === 'bulat') c.arc(0, 0, r, 0, 7); else if (b === 'kotak') { const s = r * .87; c.rect(-s, -s, s * 2, s * 2); } else { const s = r * 1.12; c.moveTo(0, -s); c.lineTo(s, 0); c.lineTo(0, s); c.lineTo(-s, 0); c.closePath(); }
}
/** r = jari-jari pion (tanpa gigi). Digambar di titik asal. */
export function lukisPion(c: CanvasRenderingContext2D, r: number, nat: number, bentuk: Bentuk, tipe: Tipe, no: string, opsi: { redup?: boolean; pilih?: boolean; tanda?: string; polos?: boolean; /** papan nomor markas: tanpa XXX dan motif, nomornya lebih besar */ ringkas?: boolean } = {}) {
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
  if (!opsi.ringkas) { c.save(); bentukJalur(c, bentuk, r * .95); c.clip(); c.strokeStyle = motif; c.lineWidth = Math.max(1, r * .1);
  if (tipe === 'arm') { c.beginPath(); c.ellipse(0, r * .1, r * .66, r * .4, 0, 0, 7); c.stroke(); } else { c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, r); c.moveTo(r, -r); c.lineTo(-r, r); c.stroke(); } c.restore(); }
  bentukJalur(c, bentuk, r); c.lineWidth = Math.max(1.1, r * .085); c.strokeStyle = opsi.pilih ? '#ffffff' : garis; c.stroke();
  if (bentuk === 'belah' && r > 12 && !opsi.ringkas) { const s = r * 1.12; c.lineWidth = r * .15; c.beginPath(); c.moveTo(-s * .62, s * .38); c.lineTo(0, s); c.lineTo(s * .62, s * .38); c.stroke(); }
  c.textAlign = 'center'; c.fillStyle = '#f0f2ee'; const kecil = no.length > 2; const fs = r * (opsi.ringkas ? (kecil ? 1 : 1.24) : kecil ? .86 : 1.06); c.font = `700 ${fs}px "Barlow Condensed"`; c.textBaseline = 'alphabetic'; const y = r * (opsi.ringkas ? .43 : r > 12 ? .5 : .36);
  c.lineWidth = Math.max(1.5, r * .16); c.strokeStyle = isi; c.strokeText(no, 0, y); c.fillText(no, 0, y);
  if (r > 12 && !opsi.ringkas) { c.font = `600 ${r * .4}px "Barlow Condensed"`; c.fillStyle = '#d3d8d5'; c.fillText(opsi.tanda ?? T.skala?.tanda ?? 'XXX', 0, -r * .43); }
  c.restore();
}

/** jari-jari tetap (piksel CSS) tempat sprite dibuat; ukuran di antaranya cukup diskalakan drawImage. Batas 6.5 dan 12 mengikuti ambang rincian di lukisPion. */
const TINGKAT = [4, 6.4, 8.5, 11.8, 16, 22];
/** jari-jari papan nomor markas saat korps terurai penuh (diameter 27 px) */
export const R_RINGKAS = 13.5;
export type JenisRinci = 'inf' | 'arm' | 'lelah' | 'meriam' | 'tank' | 'baris';
/**
 * Satu divisi (muka ke atas, lebar w, tinggi .66w) atau satu meriam, di titik asal.
 * Lelah = tepi putus-putus, badan kosong, tanpa lambang cabang: terbaca dari bentuknya untuk negara mana pun.
 */
export function lukisRinci(c: CanvasRenderingContext2D, jenis: JenisRinci, w: number, nat: number, tema: number) {
  const { isi, tinta, tepi } = warnaDivisi(nat, tema), badan = `rgb(${isi})`, h = w * .66, g = Math.max(1.1, w * .075); c.lineJoin = 'miter';
  if (jenis === 'meriam') { // dari atas: laras panjang, dua roda, dan dua kaki yang terbuka sedikit ke belakang
    const k = w * .54, bagian = (t: number) => { c.lineWidth = g * 1.45 + t; c.beginPath(); c.moveTo(0, k * .2); c.lineTo(0, -k); c.stroke(); c.lineWidth = g * 1.9 + t; c.beginPath(); c.moveTo(-k * .4, -k * .2 - t * .2); c.lineTo(-k * .4, k * .34 + t * .2); c.moveTo(k * .4, -k * .2 - t * .2); c.lineTo(k * .4, k * .34 + t * .2); c.stroke(); c.lineWidth = g * .95 + t; c.beginPath(); c.moveTo(-k * .4, k * .07); c.lineTo(k * .4, k * .07); c.moveTo(0, k * .1); c.lineTo(-k * .26, k); c.moveTo(0, k * .1); c.lineTo(k * .26, k); c.stroke(); };
    c.lineCap = 'butt'; c.strokeStyle = tepi; bagian(2); c.strokeStyle = badan; bagian(0); return;
  }
  if (jenis === 'tank') { // tank ringan dari atas: dua rantai, badan, kubah, dan laras
    const a = w * .29, b = w * .42; c.fillStyle = tepi; c.fillRect(-a - 1, -b - 1, a * 2 + 2, b * 2 + 2); c.fillStyle = badan; c.fillRect(-a, -b, a * 2, b * 2); c.fillStyle = tinta; c.globalAlpha = .55; c.fillRect(-a, -b, a * .42, b * 2); c.fillRect(a * .58, -b, a * .42, b * 2); c.globalAlpha = 1;
    c.strokeStyle = tepi; c.lineWidth = g * 1.5 + 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -w * .66); c.stroke(); c.strokeStyle = badan; c.lineWidth = g * 1.1; c.stroke(); c.fillStyle = badan; c.strokeStyle = tinta; c.lineWidth = Math.max(1, g * .8); c.beginPath(); c.arc(0, w * .05, a * .62, 0, 7); c.fill(); c.stroke(); return;
  }
  if (jenis === 'baris') { // kompi berjalan: dua lajur orang di kiri dan kanan jalan
    const n = 5, r = Math.max(1, w * .085); for (const [t, isi_] of [[1.1, tepi], [0, badan]] as [number, string][]) { c.fillStyle = isi_; c.beginPath(); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = s * w * .19, y = (i - (n - 1) / 2 + s * .13) * w * .22; c.moveTo(x + r + t, y); c.arc(x, y, r + t, 0, 7); } c.fill(); } return;
  }
  if (jenis === 'lelah') { c.fillStyle = tepi; c.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); c.strokeStyle = badan; c.lineWidth = g * 1.35; c.setLineDash([w * .19, w * .13]); c.strokeRect(-w / 2 + g * .7, -h / 2 + g * .7, w - g * 1.4, h - g * 1.4); c.setLineDash([]); return; }
  c.fillStyle = tepi; c.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); c.fillStyle = badan; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = tinta; c.lineWidth = g; c.beginPath();
  if (jenis === 'arm') c.ellipse(0, 0, w * .33, h * .28, 0, 0, 7); else { c.rect(-w / 2, -h / 2, w, h); c.save(); c.clip(); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, h / 2); c.moveTo(w / 2, -h / 2); c.lineTo(-w / 2, h / 2); c.stroke(); c.restore(); return; } c.stroke();
}
/** banyaknya arah sprite divisi dan meriam: selangkah 4 derajat, sudut kotak bergeser kurang dari satu piksel */
export const PUTAR = 90;
const JENIS: Record<JenisRinci, number> = { inf: 0, arm: 1, lelah: 2, meriam: 3, tank: 4, baris: 5 };
interface Sprite { k: HTMLCanvasElement; r: number; px: number; pakai: number }
/**
 * Atlas sprite pion supaya ratusan korps murah digambar, juga selama mencubit.
 * Sprite baru dijatah per bingkai; selama belum jadi, dipakai sprite ukuran terdekat yang bernomor, atau dilukis polos langsung. Dibuang menurut yang paling lama tidak dipakai, dihitung dari piksel.
 */
export class AtlasPion {
  private m = new Map<number, Sprite>(); private px = 0; private jam = 0; private mulai = 0; private baru = 0; /** ketajaman mengikuti layar, bukan resolusi adaptif: kalau tidak, tiap penyesuaian membuat ulang semuanya */ private d = 1;
  /** batas piksel tersimpan (4 juta = 16 MB) */
  batas = 4e6;
  constructor() { if (typeof document !== 'undefined') void document.fonts?.load('700 20px "Barlow Condensed"').then(() => this.bersih(), () => undefined); }
  mulaiBingkai() { const d = Math.max(1, Math.min(2.5, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1)); if (Math.abs(d - this.d) > .01) { this.bersih(); this.d = d; } this.jam++; this.baru = 0; this.mulai = performance.now(); if (this.px > this.batas) this.pangkas(); }
  private pangkas() { for (const [k, v] of [...this.m].sort((a, b) => a[1].pakai - b[1].pakai)) { if (this.px <= this.batas * .8 || v.pakai >= this.jam - 2) break; this.px -= v.px; v.k.width = v.k.height = 0; this.m.delete(k); } }
  gambar(c: CanvasRenderingContext2D, x: number, y: number, r: number, nat: number, bentuk: Bentuk, tipe: Tipe, no: number, redup: boolean, ringkas = false) {
    if (ringkas) { const k = ((nat << 1 | (tipe === 'arm' ? 1 : 0)) << 2 | (bentuk === 'bulat' ? 0 : bentuk === 'belah' ? 1 : 2)) * 65536 + (no & 0xfff) * 16 + 12 + (redup ? 1 : 0); let v = this.m.get(k); if (!v && this.baru < 16) v = this.buat(k, R_RINGKAS, nat, bentuk, tipe, no, redup, true); if (v) { v.pakai = this.jam; const w = v.k.width / this.d * r / v.r; c.drawImage(v.k, x - w / 2, y - w / 2, w, w); return; } }
    let t = 0; while (t < TINGKAT.length - 1 && TINGKAT[t] < r * .97) t++;
    const dasar = ((nat << 1 | (tipe === 'arm' ? 1 : 0)) << 2 | (bentuk === 'bulat' ? 0 : bentuk === 'belah' ? 1 : 2)) * 65536 + (no & 0xfff) * 16, kunci = (q: number, d: boolean) => (q < 2 ? dasar - (no & 0xfff) * 16 : dasar) + q * 2 + (d ? 1 : 0);
    let v = this.m.get(kunci(t, redup));
    if (!v && this.baru < 12 && (this.baru < 4 || performance.now() - this.mulai < 4)) v = this.buat(kunci(t, redup), TINGKAT[t], nat, bentuk, tipe, no, redup);
    if (!v) for (let j = 1; j < TINGKAT.length && !v; j++) for (const q of [t + j, t - j]) if (q >= (t < 2 ? 0 : 2) && q < TINGKAT.length && (v = this.m.get(kunci(q, redup)) ?? this.m.get(kunci(q, !redup)))) break;
    if (!v) { c.save(); c.translate(x, y); lukisPion(c, r, nat, bentuk, tipe, '', { redup, polos: true });
      if (r >= 6.5) { c.fillStyle = '#f0f2ee'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 ${r * (no > 99 ? .86 : 1.06)}px "Barlow Condensed"`; if (tipe === 'arm') { bentukJalur(c, bentuk, r * .7); c.fillStyle = warnaPion(nat)[0]; c.fill(); c.fillStyle = '#f0f2ee'; } c.fillText(String(no), 0, r * (r > 12 ? .5 : .36)); } c.restore(); return; }
    v.pakai = this.jam; const w = v.k.width / this.d * r / v.r; c.drawImage(v.k, x - w / 2, y - w / 2, w, w);
  }
  private buat(k: number, r: number, nat: number, bentuk: Bentuk, tipe: Tipe, no: number, redup: boolean, ringkas = false): Sprite {
    this.baru++; const d = this.d, s = Math.ceil(r * (tipe === 'arm' ? 3.4 : 3) * d / 2) * 2, v = document.createElement('canvas'); v.width = v.height = s; const c = v.getContext('2d')!; c.setTransform(d, 0, 0, d, s / 2, s / 2); lukisPion(c, r, nat, bentuk, tipe, String(no), { redup, ringkas });
    const q = { k: v, r, px: s * s, pakai: this.jam }; this.m.set(k, q); this.px += q.px; return q;
  }
  /**
   * Divisi dan meriam yang sudah diputar, dibuat tepat pada ukuran layar. Digambar tegak di piksel bulat: menyalin gambar yang diputar saat itu juga
   * delapan kali lebih mahal pada kanvas tanpa GPU. @param arah nomor arah 0..PUTAR-1, searah jarum jam dari atas @param x titik tengah, piksel CSS
   */
  rinci(c: CanvasRenderingContext2D, jenis: JenisRinci, w: number, nat: number, tema: number, arah: number, x: number, y: number) {
    const a = jenis === 'meriam' || jenis === 'tank' ? arah : arah % (PUTAR / 2), k = (((nat * 3 + tema) * 8 + JENIS[jenis]) * PUTAR + a) * 64 + w, d = this.d; let v = this.r.get(k);
    if (!v) { if (this.r.size > 900) this.r.clear(); const C = Math.cos(a * Math.PI * 2 / PUTAR) * d, S = Math.sin(a * Math.PI * 2 / PUTAR) * d, [lw, lh] = jenis === 'meriam' ? [w * .58 + 2, w * 1.1 + 3] : jenis === 'tank' ? [w * .66 + 3, w * 1.3 + 3] : jenis === 'baris' ? [w * .6 + 3, w * 1.1 + 3] : [w + 2, w * .66 + 2], pas = (p: number, q: number) => Math.ceil((Math.abs(p * C) + Math.abs(q * S)) / 2) * 2 + 2; v = document.createElement('canvas'); v.width = pas(lw, lh); v.height = pas(lh, lw); /* sepas mungkin: piksel kosong pun ikut dibayar */ const q = v.getContext('2d')!; q.setTransform(C, S, -S, C, v.width / 2, v.height / 2); lukisRinci(q, jenis, w, nat, tema); this.r.set(k, v); }
    c.drawImage(v, Math.round(x * d - v.width / 2), Math.round(y * d - v.height / 2));
  }
  private r = new Map<number, HTMLCanvasElement>();
  bersih() { this.m.clear(); this.r.clear(); this.px = 0; }
}

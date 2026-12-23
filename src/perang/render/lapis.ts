/** Lapisan kanvas di atas peta: kota, panah operasi, angka pasukan di sepanjang garis, pion korps, efek. */
import { halus, koalisi, type Rantai } from '../sim/garis';
import { NEGARA } from '../sim/negara';
import type { Korps, Operasi, Sim } from '../sim/sim';
import type { Kamera } from './kamera';
import { AtlasPion, type Bentuk } from './pion';
import { Efek } from './efek';
import type { Tema } from './peta';

type P2 = [number, number];
export interface Sketsa { p: P2[]; jenis: 'serang' | 'tahan' | 'gerak'; warna: string; teks: string; nada: string }
interface Angka { x: number; y: number; kx: number; ky: number; pts: Float32Array; n: number; kiri: number; kanan: number; vl: number; vr: number; hidup: number; ada: boolean; kA: number; kB: number; aNat: number; bNat: number; L: number }
export const bentukNegara = (s: Sim, n: number): Bentuk => { const b = s.N[n].blok; if (NEGARA[n].kode === 'SU') return 'kotak'; return b === 'poros' ? 'belah' : 'bulat'; };
const rapi = (n: number) => Math.round(n).toLocaleString('id-ID');

export class Lapis {
  c: CanvasRenderingContext2D; atlas = new AtlasPion(); efek = new Efek();
  private pos = new Map<number, { x: number; y: number; a: number; hidup: boolean }>(); private hilang: { x: number; y: number; t: number; u: Korps }[] = [];
  private angka: Angka[] = []; private aAngka = 0; private rLama: Rantai[] | null = null; private nama: { n: number; x: number; y: number; r: number }[] = []; private aNama = 9;
  private lahirPanah = new Map<number, number>(); private dekatFront = new Map<number, number>();
  pilih: number[] = []; operasi = 0; sketsa: Sketsa | null = null; semuaPion = false; hantu: P2[] | null = null; bidik: { x: number; y: number; r: number } | null = null; tema: Tema = 0; t = 0;
  private kotakNama: [number, number, number, number][] = [];
  constructor(public cv: HTMLCanvasElement, private K: Kamera) { this.c = cv.getContext('2d')!; }
  /** diameter pion dalam piksel CSS pada zoom sekarang */
  get D() { return Math.max(7, Math.min(44, this.K.z * 26 + 2)); }
  posisi(u: Korps): P2 { const p = this.pos.get(u.id); return p ? [p.x, p.y] : [u.x, u.y]; }
  reset() { this.pos.clear(); this.hilang = []; this.angka = []; this.rLama = null; this.nama = []; this.aNama = 9; this.lahirPanah.clear(); this.efek = new Efek(); }

  gambar(s: Sim | null, dt: number, dpr: number) {
    const { c, K, cv } = this, W = K.W, H = K.H; this.t += dt; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (!s) return;
    this.halusPosisi(s, dt); this.efek.langkah(dt); const D = this.D;
    this.kotakNama = []; this.namaNegara(s, dt); this.kota(s, W, H);
    this.operasiSemua(s, D);
    if (this.hantu) this.panah(this.hantu, D * .4, '#ffffff', 1, .5 + .25 * Math.sin(this.t * 4), (this.t * .55) % 1.25);
    this.pion(s, W, H, D, dpr, dt); this.angkaFront(s, dt, D);
    this.efek.gambar(c, (x, y) => K.kePx(x, y), W, H, D);
    if (this.sketsa) this.lukisSketsa(this.sketsa, D); if (this.bidik) this.reticle(this.bidik);
  }
  private halusPosisi(s: Sim, dt: number) {
    const k = 1 - Math.exp(-dt * 7); for (const p of this.pos.values()) p.hidup = false;
    for (const u of s.U) { let p = this.pos.get(u.id); if (!p) this.pos.set(u.id, p = { x: u.x, y: u.y, a: 0, hidup: true }); p.hidup = true; if (Math.hypot(u.x - p.x, u.y - p.y) > 260) { p.x = u.x; p.y = u.y; p.a = 0; } p.x += (u.x - p.x) * k; p.y += (u.y - p.y) * k; p.a = Math.min(1, p.a + dt * 4); }
    for (const [i, p] of this.pos) if (!p.hidup) this.pos.delete(i);
  }
  catatHilang(u: Korps) { const p = this.pos.get(u.id); this.hilang.push({ x: p?.x ?? u.x, y: p?.y ?? u.y, t: 0, u: { ...u } }); }

  // ------------------------------------------------------------ kota & nama
  private kota(s: Sim, W: number, H: number) {
    const { c, K, tema } = this, z = K.z; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const gelap = tema === 1; const kotak = this.kotakNama;
    const min = z < .24 ? 9000 : z < .34 ? 4200 : z < .5 ? 1700 : z < .8 ? 700 : z < 1.3 ? 250 : 0;
    for (const k of s.D.kota) {
      const ibu = s.N.some(n => n.hidup && n.ibu >= 0 && s.D.kota[n.ibu] === k); if (!ibu && k.p < min) continue; if (ibu && z < .2 && k.p < 2500) continue; const [x, y] = K.kePx(k.x, k.y); if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue;
      const besar = k.p > 2500 || ibu; const r = Math.max(1.6, Math.min(6, (besar ? 3.2 : 2.2) * Math.sqrt(z * 1.6)));
      if (gelap) { c.fillStyle = 'rgba(40,34,26,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      else { const g = r * 3.2; c.globalAlpha = .34; c.fillStyle = '#a5b1a2'; c.beginPath(); c.ellipse(x, y, g, g * .8, 0, 0, 7); c.fill(); c.globalAlpha = .9; c.fillStyle = '#dfe5dc'; c.beginPath(); c.arc(x, y, Math.max(1.2, r * .55), 0, 7); c.fill(); c.globalAlpha = 1; }
      if (ibu && z > .26) { c.strokeStyle = gelap ? 'rgba(40,34,26,.7)' : 'rgba(223,229,220,.8)'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.stroke(); }
      const fs = Math.max(10.5, Math.min(besar ? 25 : 18, (besar ? 13.5 : 11) * Math.pow(z / .5, .52))); c.font = `600 ${fs}px "Barlow Condensed"`; const w = c.measureText(k.n).width, b: [number, number, number, number] = [x - w / 2 - 3, y - r - fs, x + w / 2 + 3, y - r]; if (kotak.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; kotak.push(b);
      c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = gelap ? 'rgba(246,243,234,.72)' : 'rgba(14,21,22,.62)'; c.strokeText(k.n, x, y - r - 3.5); c.fillStyle = gelap ? '#2a2822' : besar ? '#cfd8d9' : '#a3b0b3'; c.fillText(k.n, x, y - r - 3.5);
    }
  }
  private namaNegara(s: Sim, dt: number) {
    const { c, K } = this; this.aNama += dt; if (this.aNama > 3.5) { this.aNama = 0; this.hitungNama(s); } const a = Math.max(0, Math.min(1, (.62 - K.z) / .16)); if (a <= 0) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const q of this.nama) {
      const r = q.r * K.z; const t = NEGARA[q.n].nama; const fs = Math.min(38, r * 2.1 / Math.max(4, t.length) * 1.9); if (fs < 9.5) continue; const [x, y] = K.kePx(q.x, q.y); c.globalAlpha = a * .8; c.font = `800 ${fs}px Rokkitt`; const w = c.measureText(t).width * 1.1; if (a > .3) this.kotakNama.push([x - w / 2, y - fs * .5, x + w / 2, y + fs * .5]); c.letterSpacing = `${fs * .06}px`; c.lineWidth = fs * .16; c.lineJoin = 'round'; c.strokeStyle = this.tema === 1 ? 'rgba(250,247,238,.5)' : 'rgba(8,14,15,.45)'; c.strokeText(t, x, y); c.fillStyle = this.tema === 1 ? 'rgba(38,34,28,.82)' : 'rgba(236,240,236,.86)'; c.fillText(t, x, y);
    }
    c.letterSpacing = '0px'; c.globalAlpha = 1;
  }
  /** titik terdalam tiap negara (jarak ke tepi terbesar) di kisi 20 km */
  private hitungNama(s: Sim) {
    const w = s.K.w, h = s.K.h, d = new Float32Array(w * h), m = s.M.milik, W = s.K.wakilSel, L = s.K.darat; const b = new Float32Array(64), bi = new Int32Array(64).fill(-1);
    const o = (j: number) => L[j] ? m[W[j]] : 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x, q = o(j); if (!q) continue; d[j] = 1 + Math.min(o(j - 1) === q ? d[j - 1] : 0, o(j - w) === q ? d[j - w] : 0, o(j - w - 1) === q ? d[j - w - 1] + .4 : 0, o(j - w + 1) === q ? d[j - w + 1] + .4 : 0); }
    for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const j = y * w + x, q = o(j); if (!q) continue; d[j] = Math.min(d[j], 1 + Math.min(o(j + 1) === q ? d[j + 1] : 0, o(j + w) === q ? d[j + w] : 0, o(j + w + 1) === q ? d[j + w + 1] + .4 : 0, o(j + w - 1) === q ? d[j + w - 1] + .4 : 0)); const v = Math.min(d[j], 20) - (s.N[q].ibu >= 0 ? Math.hypot(x * 20 - s.D.kota[s.N[q].ibu].x, y * 20 - s.D.kota[s.N[q].ibu].y) / 140 : 0); if (bi[q] < 0 || v > b[q]) { b[q] = v; bi[q] = j; } }
    this.nama = s.N.filter(n => n.hidup && bi[n.id] >= 0).map(n => { const j = bi[n.id], l = this.nama.find(q => q.n === n.id), x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20; const jauh = l && Math.hypot(l.x - x, l.y - y) < 160; return { n: n.id, x: jauh ? l.x : x, y: jauh ? l.y : y, r: Math.min(20, d[j]) * 20 * 1.5 }; });
  }

  // ------------------------------------------------------------ panah
  private operasiSemua(s: Sim, D: number) {
    for (const o of s.O) {
      if (o.nat === s.pemain ? false : !s.kawan(o.nat, s.pemain)) continue; const milik = o.nat === s.pemain; if (o.jenis === 'tahan') { if (milik) this.garisTahan(o.p, D); continue; }
      let l = this.lahirPanah.get(o.id); if (l === undefined) this.lahirPanah.set(o.id, l = this.t); const muncul = Math.min(1, (this.t - l) / .38);
      const p: P2[] = [[o.ux, o.uy]]; let d = 0; const mulai = o.maju; for (let i = 0; i < o.p.length; i++) { if (i) d += Math.hypot(o.p[i][0] - o.p[i - 1][0], o.p[i][1] - o.p[i - 1][1]); if (d > mulai + 18) p.push(o.p[i]); } if (p.length < 2) p.push(o.p[o.p.length - 1]);
      const dipilih = this.operasi === o.id; const w = Math.max(5, Math.min(19, D * (.16 + .035 * Math.min(12, o.unit.length)))) * (milik ? 1 : .55);
      if (o.status === 'laut' || o.jenis === 'darat') { this.busurLaut(o, s); continue; }
      this.panah(p, w, NEGARA[o.nat].aksen, muncul, (milik ? .9 : .4) * (o.status === 'mandek' ? .45 : 1), -1, dipilih);
      if (milik && D > 11) this.teksJalur(p, `${o.unit.length} korps`, w, NEGARA[o.nat].aksen, muncul);
    }
    for (const i of this.lahirPanah.keys()) if (!s.O.some(o => o.id === i)) this.lahirPanah.delete(i);
  }
  /** pita meruncing dengan kepala, seperti panah tentara di video B */
  panah(km: P2[], w: number, warna: string, maju: number, alfa: number, jalan = -1, tebal = false) {
    const { c, K } = this; const q = km.map(p => K.kePx(p[0], p[1])); let L = 0; const s = [0]; for (let i = 1; i < q.length; i++) { L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); s.push(L); } if (L < 6) return; const E = L * Math.min(1, maju), kep = Math.min(w * 2.5, E * .62), n = Math.max(6, Math.min(40, Math.round(E / 9)));
    const at = (d: number): [number, number, number, number] => { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const t = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]), dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], g = Math.hypot(dx, dy) || 1; return [q[i - 1][0] + dx * t, q[i - 1][1] + dy * t, dx / g, dy / g]; };
    const kr: P2[] = [], kn: P2[] = []; const B = E - kep; for (let i = 0; i <= n; i++) { const d = B * i / n, [x, y] = at(d); const [x0, y0] = at(Math.max(0, d - 14)), [x1, y1] = at(Math.min(E, d + 14)); const g = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / g, dy = (y1 - y0) / g, h = w * (.72 - .27 * i / n) ; kr.push([x + dy * h, y - dx * h]); kn.push([x - dy * h, y + dx * h]); }
    const [hx, hy] = at(B), [tx, ty] = at(E); const g = Math.hypot(tx - hx, ty - hy) || 1, ux = (tx - hx) / g, uy = (ty - hy) / g, hw = w * 1.28;
    const jejak = () => { c.beginPath(); kr.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineTo(hx + uy * hw - ux * w * .3, hy - ux * hw - uy * w * .3); c.lineTo(tx, ty); c.lineTo(hx - uy * hw - ux * w * .3, hy + ux * hw - uy * w * .3); for (let i = kn.length - 1; i >= 0; i--) c.lineTo(kn[i][0], kn[i][1]); c.closePath(); };
    c.save(); c.globalAlpha = alfa; c.lineJoin = 'round'; jejak(); c.lineWidth = tebal ? 5 : 3; c.strokeStyle = tebal ? 'rgba(255,255,255,.9)' : 'rgba(8,14,15,.5)'; c.stroke(); const gr = c.createLinearGradient(q[0][0], q[0][1], tx, ty); gr.addColorStop(0, warna + (jalan >= 0 ? '00' : '30')); gr.addColorStop(.3, warna + 'd0'); gr.addColorStop(1, warna); c.fillStyle = gr; c.fill();
    if (jalan >= 0) { const [x, y] = at(E * Math.min(1, jalan)); c.globalAlpha = Math.min(1, (1.25 - jalan) * 4); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.strokeStyle = 'rgba(8,14,15,.5)'; c.stroke(); }
    c.restore();
  }
  private teksJalur(km: P2[], t: string, w: number, warna: string, a: number) {
    const { c, K } = this, q = km.map(p => K.kePx(p[0], p[1])); let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (L < 74) return; const pts = new Float32Array(q.length * 2); const balik = q[q.length - 1][0] < q[0][0]; q.forEach((p, i) => { const j = balik ? q.length - 1 - i : i; pts[j * 2] = p[0]; pts[j * 2 + 1] = p[1]; }); c.globalAlpha = a; this.tulisLengkung(pts, q.length, t, 15, w * .75 + 8, warna, 'rgba(8,14,15,.75)', .5); c.globalAlpha = 1;
  }
  private garisTahan(p: P2[], D: number) {
    const { c, K } = this, q = p.map(a => K.kePx(a[0], a[1])); c.save(); c.strokeStyle = '#49c2bb'; c.lineWidth = Math.max(2, D * .09); c.globalAlpha = .85; c.lineJoin = c.lineCap = 'round'; c.beginPath(); q.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.stroke(); c.lineWidth *= .8; c.beginPath(); let sisa = 0; for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], L = Math.hypot(dx, dy); for (let d = sisa; d < L; d += 11) { const x = q[i - 1][0] + dx / L * d, y = q[i - 1][1] + dy / L * d; c.moveTo(x, y); c.lineTo(x + dy / L * 7, y - dx / L * 7); } sisa = (11 - (L - sisa) % 11) % 11; } c.stroke(); c.restore();
  }
  private busurLaut(o: Operasi, s: Sim) {
    const { c, K } = this, q = o.p.map(a => K.kePx(a[0], a[1])); c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.lineDashOffset = -this.t * 12; c.beginPath(); q.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.stroke(); c.setLineDash([]); const e = q[q.length - 1]; for (let k = 0; k < 2; k++) { const t = (this.t * .5 + k * .5) % 1; c.globalAlpha = (1 - t) * .7; c.beginPath(); c.arc(e[0], e[1], 8 + 46 * t * t, 0, 7); c.stroke(); } c.globalAlpha = 1; c.fillStyle = NEGARA[o.nat].aksen; c.beginPath(); c.arc(e[0], e[1], 4, 0, 7); c.fill(); c.restore(); void s;
  }
  private lukisSketsa(k: Sketsa, D: number) {
    if (k.p.length < 2) return; if (k.jenis === 'tahan') this.garisTahan(k.p, D); else this.panah(k.p, Math.max(6, Math.min(16, D * .36)), k.warna, 1, .95);
    const e = this.K.kePx(...k.p[k.p.length - 1]); const { c } = this; c.save(); c.font = '700 17px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = k.teks.split('\n'), w = Math.max(...l.map(t => c.measureText(t).width)) + 20, h = 10 + l.length * 19; let x = Math.min(this.K.W - w / 2 - 8, Math.max(w / 2 + 8, e[0])), y = e[1] - 64 - h / 2; if (y - h / 2 < 60) y = e[1] + 70; c.fillStyle = '#dfe4db'; c.fillRect(x - w / 2, y - h / 2, w, h); c.fillStyle = k.nada; c.fillRect(x - w / 2, y - h / 2, 5, h); l.forEach((t, i) => { c.fillStyle = i ? '#3c4a47' : '#121b1a'; c.font = i ? '500 14px Barlow' : '700 17px "Barlow Condensed"'; c.fillText(t, x + 2, y - h / 2 + 15 + i * 19); }); c.restore();
  }
  private reticle(b: { x: number; y: number; r: number }) { const { c, K } = this, [x, y] = K.kePx(b.x, b.y), r = b.r * K.z; c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([10, 6]); c.lineDashOffset = -this.t * 20; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)); c.lineTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8)); } c.stroke(); c.restore(); }

  // ------------------------------------------------------------ angka di sepanjang garis depan (video C)
  private angkaFront(s: Sim, dt: number, D: number) {
    const { K, c } = this; this.aAngka -= dt; if (s.rantai !== this.rLama && this.aAngka <= 0) { this.aAngka = .3; this.rLama = s.rantai; this.susunAngka(s); }
    const a = Math.max(0, Math.min(1, (.74 - K.z) / .16)); const h = this.angka.filter(q => q.hidup > .01 || q.ada);
    for (const q of h) { q.hidup = Math.max(0, Math.min(1, q.hidup + (q.ada ? dt * 2 : -dt * 2))); q.vl += (q.kiri - q.vl) * (1 - Math.exp(-dt * 2.2)); q.vr += (q.kanan - q.vr) * (1 - Math.exp(-dt * 2.2)); }
    this.angka = h.filter(q => q.hidup > 0 || q.ada); if (a <= 0) return;
    for (const q of this.angka) {
      const pj = q.L * K.z; if (pj < 58) continue; const n = q.n, pts = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = K.kePx(q.pts[i * 2], q.pts[i * 2 + 1]); pts[i * 2] = p[0]; pts[i * 2 + 1] = p[1]; }
      // baca dari atas ke bawah / kiri ke kanan
      const balik = pts[n * 2 - 2] - pts[0] + (pts[n * 2 - 1] - pts[1]) * .35 < 0; if (balik) { for (let i = 0, j = n - 1; i < j; i++, j--) { const x = pts[i * 2], y = pts[i * 2 + 1]; pts[i * 2] = pts[j * 2]; pts[i * 2 + 1] = pts[j * 2 + 1]; pts[j * 2] = x; pts[j * 2 + 1] = y; } }
      const fs = Math.max(12.5, Math.min(27, 11 + pj * .028)); const jr = Math.max(fs * .9 + 10, 78 * K.z + fs * .75 + D * .3); c.globalAlpha = a * q.hidup; const sA = balik ? -1 : 1; const tint = (nt: number) => campurPutih(NEGARA[nt].aksen); const gl = this.tema === 1 ? 'rgba(50,36,28,.62)' : 'rgba(6,12,13,.72)';
      // A di kanan arah rantai = offset positif
      this.tulisLengkung(pts, n, rapi(q.vl), fs, sA * jr, tint(q.aNat), gl, .5, true); this.tulisLengkung(pts, n, rapi(q.vr), fs, -sA * jr, tint(q.bNat), gl, .5, true); c.globalAlpha = 1;
    }
  }
  private susunAngka(s: Sim) {
    for (const q of this.angka) q.ada = false; const kl = koalisi(s);
    for (const r of s.rantai) {
      if (r.panjang < 240) break; const m = Math.max(1, Math.round(r.panjang / 1500)), per = Math.floor((r.n - 1) / m);
      for (let k = 0; k < m; k++) {
        const i0 = k * per, i1 = k === m - 1 ? r.n - 1 : i0 + per; const ce = (i0 + i1) >> 1, hw = Math.min(42, (i1 - i0) >> 1); const a = Math.max(0, ce - hw), b = Math.min(r.n - 1, ce + hw); const kA = kl[r.a[ce]], kB = kl[r.b[ce]];
        const h = halus(r.p, r.n, 16, 3); const N = 17, pts = new Float32Array(N * 2); let L = 0; for (let i = 0; i < N; i++) { const j = Math.round(a + (b - a) * i / (N - 1)); pts[i * 2] = h[j * 2]; pts[i * 2 + 1] = h[j * 2 + 1]; if (i) L += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]); }
        const cx = pts[16], cy = pts[17]; let ki = 0, ka = 0; const wA = new Map<number, number>(), wB = new Map<number, number>();
        for (const u of s.U) { let d = 1e9; for (let i = 0; i < N; i += 2) { const j = Math.round(i0 + (i1 - i0) * i / (N - 1)); d = Math.min(d, (u.x - h[j * 2]) ** 2 + (u.y - h[j * 2 + 1]) ** 2); } if (d > 230 * 230) continue; if (kl[u.nat] === kA) { ki += u.men; wA.set(u.nat, (wA.get(u.nat) ?? 0) + u.men); } else if (kl[u.nat] === kB) { ka += u.men; wB.set(u.nat, (wB.get(u.nat) ?? 0) + u.men); } }
        const top = (m: Map<number, number>, d: number) => [...m].sort((x, y) => y[1] - x[1])[0]?.[0] ?? d;
        let q = this.angka.filter(z => !z.ada && z.kA === kA && z.kB === kB).sort((x, y) => Math.hypot(x.kx - cx, x.ky - cy) - Math.hypot(y.kx - cx, y.ky - cy))[0]; if (q && Math.hypot(q.kx - cx, q.ky - cy) > 480) q = undefined!;
        if (!q) { q = { x: cx, y: cy, kx: cx, ky: cy, pts, n: N, kiri: ki, kanan: ka, vl: ki, vr: ka, hidup: 0, ada: true, kA, kB, aNat: 0, bNat: 0, L }; this.angka.push(q); }
        // meluncur, tidak melompat mengikuti gerigi garis
        for (let i = 0; i < N * 2; i++) q.pts[i] += (pts[i] - q.pts[i]) * .16; q.kx = cx; q.ky = cy; q.kiri = ki; q.kanan = ka; q.ada = true; q.L += (L - q.L) * .2; q.aNat = top(wA, r.a[ce]); q.bNat = top(wB, r.b[ce]);
      }
    }
  }
  /** teks per huruf di sepanjang polyline; geser tegak lurus `off` px (negatif = sisi kiri arah baca) */
  tulisLengkung(pts: Float32Array, n: number, t: string, fs: number, off: number, warna: string, garis: string, pusat: number, tebal = false) {
    const { c } = this;
    // geser dulu kurvanya, baru tempatkan huruf menurut panjang busur kurva geseran: di sisi cekung huruf tidak bertumpuk
    if (off) { const q = new Float32Array(n * 2), w = Math.max(2, n >> 2); for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w), dx = pts[b * 2] - pts[a * 2], dy = pts[b * 2 + 1] - pts[a * 2 + 1], g = Math.hypot(dx, dy) || 1; q[i * 2] = pts[i * 2] - dy / g * off; q[i * 2 + 1] = pts[i * 2 + 1] + dx / g * off; } pts = halus(q, n, Math.max(1, n >> 3), 2); off = 0; }
    const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])); const L = s[n - 1]; c.font = `${tebal ? 700 : 600} ${fs}px "Barlow Condensed"`; c.textAlign = 'center'; c.textBaseline = 'middle'; const ws = [...t].map(k => c.measureText(k).width + fs * .05), tot = ws.reduce((a, b) => a + b, 0); let d = L * pusat - tot / 2; c.lineJoin = 'round'; c.lineWidth = fs * .2; c.strokeStyle = garis; c.fillStyle = warna;
    const at = (q: number): [number, number] => { if (q <= 0 || q >= L) { const i = q <= 0 ? 0 : n - 2, dx = pts[i * 2 + 2] - pts[i * 2], dy = pts[i * 2 + 3] - pts[i * 2 + 1], g = Math.hypot(dx, dy) || 1, e = q <= 0 ? q : q - L, b = q <= 0 ? 0 : n - 1; return [pts[b * 2] + dx / g * e, pts[b * 2 + 1] + dy / g * e]; } let i = 1; while (s[i] < q) i++; const f = (q - s[i - 1]) / (s[i] - s[i - 1] || 1); return [pts[i * 2 - 2] + (pts[i * 2] - pts[i * 2 - 2]) * f, pts[i * 2 - 1] + (pts[i * 2 + 1] - pts[i * 2 - 1]) * f]; };
    const g: [string, number, number, number][] = []; [...t].forEach((k, i) => { const m = d + ws[i] / 2; const [x, y] = at(m), [x0, y0] = at(m - 26), [x1, y1] = at(m + 26); const a = Math.atan2(y1 - y0, x1 - x0); g.push([k, x - Math.sin(a) * off, y + Math.cos(a) * off, a]); d += ws[i]; });
    for (const f of [0, 1]) for (const [k, x, y, a] of g) { c.save(); c.translate(x, y); c.rotate(a); f ? c.fillText(k, 0, 0) : c.strokeText(k, 0, 0); c.restore(); }
  }

  // ------------------------------------------------------------ pion korps
  private tampak(s: Sim, u: Korps, D: number) {
    const p = s.pemain; if (u.nat === p || p < 0) return 1; if (s.kawan(u.nat, p)) return D > 10 || s.N[u.nat].ikut ? .92 : 0; if (this.semuaPion) return 1;
    let d = this.dekatFront.get(u.id); if (d === undefined || Math.random() < .03) { d = 1e9; for (const v of s.U) if (s.kawan(v.nat, p)) d = Math.min(d, Math.hypot(v.x - u.x, v.y - u.y)); this.dekatFront.set(u.id, d); }
    return s.musuh(u.nat, p) ? (d < 330 ? 1 : 0) : (D > 20 ? .5 : 0);
  }
  private pion(s: Sim, W: number, H: number, D: number, dpr: number, dt: number) {
    const { c, K } = this, r = D / 2; const urut = [...s.U].sort((a, b) => (a.nat === s.pemain ? 1 : 0) - (b.nat === s.pemain ? 1 : 0) || a.y - b.y);
    for (const h of this.hilang) { h.t += dt; const [x, y] = K.kePx(h.x, h.y); c.globalAlpha = Math.max(0, 1 - h.t / .5); this.stempel(s, h.u, x, y, r * (1 + h.t * .5), dpr); } this.hilang = this.hilang.filter(h => h.t < .5);
    for (const u of urut) {
      const p = this.pos.get(u.id)!; const [x, y] = K.kePx(p.x, p.y); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue; const v = this.tampak(s, u, D); if (v <= 0) continue; c.globalAlpha = p.a * v * (u.keadaan === 'mundur' ? .62 : 1);
      if (u.keadaan === 'laut') { this.kapal(x, y, Math.max(7, r), Math.atan2(u.hy, u.hx), NEGARA[u.nat].aksen); continue; }
      const pl = this.pilih.includes(u.id); if (pl) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([5, 4]); c.lineDashOffset = -this.t * 14; c.beginPath(); c.arc(x, y, r * 1.62 + 3, 0, 7); c.stroke(); c.setLineDash([]); }
      // hentakan kecil saat bertempur, searah hadap
      const g = u.tempur > .18 && u.keadaan === 'serang' ? Math.max(0, Math.sin(this.t * 7 + u.id)) * r * .09 * Math.min(1, u.tempur) : 0; const X = x + u.hx * g, Y = y + u.hy * g; this.stempel(s, u, X, Y, r, dpr);
      if (D > 25 && (u.nat === s.pemain || pl || s.musuh(u.nat, s.pemain))) { const w = r * 1.35, by = Y + r * (u.tipe === 'arm' ? 1.42 : 1.22), bh = Math.max(2.2, r * .13); c.fillStyle = 'rgba(6,12,13,.8)'; c.fillRect(X - w / 2 - 1, by - 1, w + 2, bh * 2 + 3); c.fillStyle = '#e8ece6'; c.fillRect(X - w / 2, by, w * u.men / u.men0, bh); c.fillStyle = u.org < .3 ? '#ee5a4c' : u.org < .55 ? '#e9b44a' : '#66cf86'; c.fillRect(X - w / 2, by + bh + 1, w * u.org, bh); }
      if (D > 17 && s.apakahTerkepung(u)) { c.fillStyle = '#ee5a4c'; c.beginPath(); c.arc(X + r * .95, Y - r * .95, r * .34, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `700 ${r * .55}px "Barlow Condensed"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', X + r * .95, Y - r * .93); }
    }
    c.globalAlpha = 1;
  }
  private stempel(s: Sim, u: Korps, x: number, y: number, r: number, dpr: number) { const k = this.atlas.ambil(r, dpr, u.nat, bentukNegara(s, u.nat), u.tipe, String(u.no), u.keadaan === 'mundur'), w = k.width / dpr; this.c.drawImage(k, x - w / 2, y - w / 2, w, w); }
  private kapal(x: number, y: number, r: number, a: number, w: string) { const { c } = this; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= .5; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * 1.2, 0); c.lineTo(-r * 2.8, -r * .7); c.moveTo(-r * 1.2, 0); c.lineTo(-r * 2.8, r * .7); c.stroke(); c.globalAlpha *= 2; c.fillStyle = w; c.strokeStyle = 'rgba(8,14,15,.7)'; c.beginPath(); c.moveTo(r * 1.3, 0); c.quadraticCurveTo(r * .7, -r * .42, -r * .9, -r * .36); c.lineTo(-r * 1.1, 0); c.lineTo(-r * .9, r * .36); c.quadraticCurveTo(r * .7, r * .42, r * 1.3, 0); c.fill(); c.stroke(); c.fillStyle = 'rgba(8,14,15,.6)'; c.fillRect(-r * .45, -r * .16, r * .7, r * .32); c.restore(); }
  /** korps di bawah jari; radius sentuh lebih besar dari gambarnya */
  kena(s: Sim, px: number, py: number, hanya: (u: Korps) => boolean, r = 26): Korps | null { let b: Korps | null = null, bd = Math.max(r, this.D * .7); for (const u of s.U) { if (!hanya(u) || this.tampak(s, u, this.D) <= 0) continue; const p = this.pos.get(u.id); if (!p) continue; const [x, y] = this.K.kePx(p.x, p.y), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = u; } } return b; }
  kenaOperasi(s: Sim, px: number, py: number): Operasi | null { let b: Operasi | null = null, bd = 24; for (const o of s.O) { if (o.nat !== s.pemain) continue; for (let d = o.maju; d <= o.len; d += 12) { const [x, y] = s.titikDi(o, d), [a, e] = this.K.kePx(x, y), q = Math.hypot(a - px, e - py); if (q < bd) { bd = q; b = o; } } } return b; }
}
function campurPutih(h: string) { const p = parseInt(h.slice(1), 16), f = (s: number) => Math.round(((p >> s) & 255) * .22 + 255 * .78); return `rgb(${f(16)},${f(8)},${f(0)})`; }

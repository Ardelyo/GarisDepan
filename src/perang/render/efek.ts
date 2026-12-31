import { tr } from '../bahasa/bahasa';
import gambarEfek from './gambar/efek.webp?url&no-inline';
/** Efek pertempuran: anatomi ledakan mengikuti video A (inti gumpal, cincin, duri asap, hangus) dan kilat artileri video B. */
interface Ledak { x: number; y: number; t: number; d: number; r: number; s: number; j: 0 | 1 }
/** asap yang hanyut dan noda hangus: digambar di bawah pion, jadi tidak pernah menutupi angka satuan */
interface Kepul { x: number; y: number; t: number; d: number; r: number; s: number }
/** satu tembakan dari satuan ke arah lawannya: kilat moncong dan peluru suar */
interface Tembak { x: number; y: number; hx: number; hy: number; t: number; s: number; besar: boolean }
interface Letus { x: number; y: number; t: number; d: number; teks: string; w: string; semburan: boolean; naik: number }
interface Terbang { a: [number, number]; b: [number, number]; t: number; d: number; w: string; bom: boolean; sudah: boolean }
const PETAK = { asap: [0, 1, 2, 3], hangus: [4, 5, 6], tanah: [7, 8], moncong: [9, 10], bola: [12, 13, 14, 15] }, U = 128;
const h = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Efek {
  private l: Ledak[] = []; private p: Letus[] = []; private f: Terbang[] = []; private k: Kepul[] = []; private n: Kepul[] = []; private m: Tembak[] = []; private benih = 1; hemat = 1;
  /** atlas partikel (tools/aset/sprite.py): asli, dan yang diwarnai. Kosong sampai gambarnya terbuka; selama itu bentuk lama dipakai. */ private static atlas: Record<'asli' | 'terang' | 'gelap' | 'hangus', HTMLCanvasElement> | null = null; private static diminta = false;
  private asap: HTMLCanvasElement; private bara: HTMLCanvasElement; private kilat: HTMLCanvasElement;
  constructor() {
    Efek.muat();
    const mk = (st: [number, string][]) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); st.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    this.asap = mk([[0, 'rgba(196,200,198,.55)'], [.5, 'rgba(120,126,124,.28)'], [1, 'rgba(90,96,95,0)']]);
    this.bara = mk([[0, 'rgba(255,250,205,1)'], [.25, 'rgba(255,214,130,.95)'], [.55, 'rgba(240,128,80,.45)'], [1, 'rgba(200,70,40,0)']]);
    this.kilat = mk([[0, 'rgba(255,255,255,1)'], [.2, 'rgba(240,248,250,.9)'], [.5, 'rgba(190,215,225,.25)'], [1, 'rgba(170,200,215,0)']]);
  }
  private static muat() {
    if (Efek.diminta || typeof Image === 'undefined') return; Efek.diminta = true; const g = new Image();
    g.onload = () => { const w = (warna?: string) => { const c = document.createElement('canvas'); c.width = g.width; c.height = g.height; const x = c.getContext('2d')!; x.drawImage(g, 0, 0); if (warna) { x.globalCompositeOperation = 'source-in'; x.fillStyle = warna; x.fillRect(0, 0, c.width, c.height); } return c; }; Efek.atlas = { asli: w(), terang: w('#c3c2b8'), gelap: w('#4b4843'), hangus: w('#14110e') }; };
    g.src = gambarEfek;
  }
  private petak(c: CanvasRenderingContext2D, a: HTMLCanvasElement, i: number, x: number, y: number, r: number, putar: number) { c.save(); c.translate(x, y); c.rotate(putar); c.drawImage(a, i % 4 * U, (i >> 2) * U, U, U, -r, -r, r * 2, r * 2); c.restore(); }
  /** asap yang tertinggal dan bekasnya di tanah; yang tertua mengalah supaya jumlahnya tetap */
  private bekas(x: number, y: number, r: number) { if (!this.hemat) return; const s = this.benih++; this.n.push({ x, y, t: 0, d: 16, r, s }); if (this.n.length > 40 * this.hemat) this.n.shift(); this.k.push({ x, y, t: 0, d: 5 + 3 * h(s), r, s }); if (this.k.length > 26 * this.hemat) this.k.shift(); }
  /** tembakan dari satuan ke arah (hx, hy); `besar` untuk meriam */
  tembak(x: number, y: number, hx: number, hy: number, besar: boolean) { if (this.m.length < 24 * this.hemat) this.m.push({ x, y, hx, hy, t: 0, s: this.benih++, besar }); }
  ledak(x: number, y: number, besar = 1) { if (besar > .7) this.bekas(x, y, besar); if (this.l.length < 46 * this.hemat) this.l.push({ x, y, t: 0, d: 2.6, r: besar, s: this.benih++, j: 0 }); }
  artileri(x: number, y: number) { if (this.l.length < 46 * this.hemat) this.l.push({ x, y, t: 0, d: .42, r: .8 + h(this.benih) * .5, s: this.benih++, j: 1 }); }
  /** jarak di peta yang membuat dua tulisan bertumpuk; 0 = tidak dijaga. Di kota beberapa hal terjadi di tempat yang sama. */
  rapat = 0;
  letus(x: number, y: number, teks: string, w = '#fff', semburan = true, d = 2.6) { if (this.p.some(q => q.teks === teks && q.t < 1)) return; const dekat = this.rapat ? this.p.filter(q => q.teks && q.t < q.d * .7 && Math.abs(q.x - x) < this.rapat && Math.abs(q.y - y) < this.rapat * .35).map(q => q.naik) : []; this.p.push({ x, y, t: 0, d, teks, w, semburan, naik: dekat.length ? Math.max(...dekat) + 20 : 0 }); }
  serbu(ax: number, ay: number, bx: number, by: number, w: string) { for (let i = 0; i < 5; i++) { const o = (i - 2) * 16, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; this.f.push({ a: [ax - dy / L * o - dx / L * Math.abs(i - 2) * 14, ay + dx / L * o - dy / L * Math.abs(i - 2) * 14], b: [bx - dy / L * o, by + dx / L * o], t: -i * .08, d: 1.7 + L / 900, w, bom: true, sudah: false }); } }
  langkah(dt: number) {
    if (!this.hemat) this.l = this.k = this.n = this.m = [] as never[]; // efek dimatikan: sisa ledakan dan asap ikut hilang
    for (const l of [this.k, this.n, this.m]) for (const e of l) e.t += dt; this.k = this.k.filter(e => e.t < e.d); this.n = this.n.filter(e => e.t < e.d); this.m = this.m.filter(e => e.t < .5);
    for (const e of this.l) e.t += dt; for (const e of this.p) e.t += dt; for (const e of this.f) { e.t += dt; if (e.bom && !e.sudah && e.t / e.d > .5) { e.sudah = true; for (let i = 0; i < (this.hemat ? 3 : 0); i++) this.l.push({ x: e.b[0] + (h(this.benih) - .5) * 60, y: e.b[1] + (h(this.benih + 9) - .5) * 60, t: -i * .13, d: 2.6, r: 1.15, s: this.benih++, j: 0 }); } }
    this.l = this.l.filter(e => e.t < e.d); this.p = this.p.filter(e => e.t < e.d); this.f = this.f.filter(e => e.t < e.d);
  }
  /** hangus dan asap, di bawah pion dan panah */
  gambarBawah(c: CanvasRenderingContext2D, px: (x: number, y: number) => [number, number], W: number, H: number, D: number, tema: number) {
    const A = Efek.atlas; if (!A) return; const u = Math.max(.75, Math.min(1.7, D / 26)), luar = (x: number, y: number) => x < -70 || y < -70 || x > W + 70 || y > H + 70;
    for (const e of this.n) { const [x, y] = px(e.x, e.y); if (luar(x, y)) continue; c.globalAlpha = .55 * Math.min(1, e.t / .5) * Math.min(1, (e.d - e.t) / 6); this.petak(c, A.hangus, PETAK.hangus[e.s % 3], x, y, 15 * u * e.r, e.s * 1.7); }
    for (const e of this.k) { const [x, y] = px(e.x, e.y); if (luar(x, y)) continue; const q = e.t / e.d; for (let i = 0; i < 3; i++) { const v = Math.max(0, q - i * .1); if (!v) continue; c.globalAlpha = .5 * Math.min(1, v * 7) * (1 - v) ** 1.3; this.petak(c, tema === 1 ? A.gelap : A.terang, PETAK.asap[(e.s + i) % 4], x + (v * 34 + i * 3) * u * e.r, y - (v * 26 + i * 5) * u * e.r, (8 + 20 * v) * u * e.r, e.s + i * 2 + v * .7); } }
    c.globalAlpha = 1;
  }
  gambar(c: CanvasRenderingContext2D, px: (x: number, y: number) => [number, number], W: number, H: number, D: number) {
    const u = Math.max(.75, Math.min(1.7, D / 26));
    for (const e of this.m) {
      const [x, y] = px(e.x, e.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; const g = Math.atan2(e.hy, e.hx) + (h(e.s) - .5) * .5, dx = Math.cos(g), dy = Math.sin(g), k = u * (e.besar ? 1.25 : .8); c.globalCompositeOperation = 'lighter';
      if (e.t < .14 && Efek.atlas) { c.globalAlpha = 1 - e.t / .14; this.petak(c, Efek.atlas.asli, PETAK.moncong[e.s % 2], x + dx * 13 * k, y + dy * 13 * k, 10 * k, g + Math.PI / 2); }
      const q = e.t / .5, a = 14 + 40 * q; c.globalAlpha = (1 - q) * .9; c.strokeStyle = '#ffd68a'; c.lineWidth = e.besar ? 1.7 : 1.1; c.beginPath(); c.moveTo(x + dx * a * k, y + dy * a * k); c.lineTo(x + dx * (a + 9) * k, y + dy * (a + 9) * k); c.stroke(); c.globalCompositeOperation = 'source-over';
    }
    for (const e of this.l) {
      if (e.t < 0) continue; const [x, y] = px(e.x, e.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; const k = u * e.r;
      if (e.j === 1) { const a = 1 - e.t / e.d, r = (5 + 9 * a) * k * 1.6; c.globalAlpha = a; c.drawImage(this.kilat, x - r, y - r, r * 2, r * 2); continue; }
      const t = e.t;
      if (t > .9) { const a = Math.min(1, (t - .9) / .3) * Math.max(0, 1 - (t - 1.5) / 1.1); c.globalAlpha = a * .5; c.fillStyle = '#1b1a18'; c.beginPath(); for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283, r = (4 + 3 * h(e.s + i)) * k; i ? c.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r) : c.moveTo(x + r, y); } c.fill(); }
      if (t > .06 && t < 2.4) { const a = Math.min(1, t / .25) * Math.max(0, 1 - t / 2.4), n = 6; c.globalAlpha = a * .75; for (let i = 0; i < n; i++) { const g = i / n * 6.283 + e.s, d = (5 + 17 * (1 - Math.exp(-t * 2.4))) * k * (.6 + .6 * h(e.s * 3 + i)), r = (6 + 11 * Math.min(1, t)) * k * (.7 + .5 * h(e.s + i * 7)); c.drawImage(this.asap, x + Math.cos(g) * d - r, y + Math.sin(g) * d - r - t * 3 * k, r * 2, r * 2); } }
      if (t < .3) { c.globalAlpha = (1 - t / .3) * .55; c.strokeStyle = '#fff'; c.lineWidth = 1.6 * k; c.beginPath(); c.arc(x, y, (3 + 46 * t) * k, 0, 7); c.stroke(); }
      if (Efek.atlas) {
        if (t < .9) { c.globalAlpha = Math.min(1, t / .05) * (1 - t / .9); this.petak(c, Efek.atlas[e.s % 2 ? 'gelap' : 'hangus'], PETAK.tanah[e.s % 2], x, y, (9 + 17 * (1 - Math.exp(-t * 6))) * k, e.s); }
        if (t < .75) { c.globalAlpha = Math.min(1, t / .04) * Math.min(1, (.75 - t) / .45); this.petak(c, Efek.atlas.asli, PETAK.bola[e.s % 4], x, y, (7 + 11 * (1 - Math.exp(-t * 9))) * k, e.s * 2.1); }
        if (t < .16) { c.globalAlpha = 1 - t / .16; c.globalCompositeOperation = 'lighter'; const r = 22 * k; c.drawImage(this.kilat, x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
      } else if (t < 1.4) { const a = t < .08 ? t / .08 : Math.max(0, 1 - (t - .3) / 1.1), r = (t < .3 ? 5 + 26 * t : 12.8 - (t - .3) * 6) * k; c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = 'lighter'; c.drawImage(this.bara, x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
    }
    c.globalAlpha = 1;
    for (const e of this.f) {
      if (e.t < 0) continue; const k = e.t / e.d, X = e.a[0] + (e.b[0] - e.a[0]) * k * 2, Y = e.a[1] + (e.b[1] - e.a[1]) * k * 2; const [x, y] = px(X, Y); const g = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]); c.save(); c.translate(x, y); c.rotate(g); c.scale(u, u); c.globalAlpha = Math.min(1, (1 - k) * 5, k * 8);
      c.fillStyle = 'rgba(0,0,0,.35)'; pesawat(c, 4, 7); c.fillStyle = e.w; pesawat(c, 0, 0); c.restore();
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of this.p) {
      const [x, y] = px(e.x, e.y); const a = Math.min(1, e.t / .12, (e.d - e.t) / .35);
      if (e.semburan) { const b = Math.min(1, e.t / .35), f = Math.max(0, 1 - e.t / 1.1); c.globalAlpha = f; c.strokeStyle = '#fff1dc'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 20; i++) { const g = i / 20 * 6.283, r0 = (6 + 10 * b) * u, r1 = r0 + (i % 2 ? 9 : 5) * u; c.moveTo(x + Math.cos(g) * r0, y + Math.sin(g) * r0); c.lineTo(x + Math.cos(g) * r1, y + Math.sin(g) * r1); } c.stroke(); }
      c.globalAlpha = a; c.font = '700 16px "Barlow Condensed"'; const yy = y - 26 * u - 6 * Math.min(1, e.t) - e.naik; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,14,15,.8)'; c.lineJoin = 'round'; c.strokeText(tr(e.teks), x, yy); c.fillStyle = e.w; c.fillText(tr(e.teks), x, yy);
    }
    c.globalAlpha = 1;
  }
}
function pesawat(c: CanvasRenderingContext2D, x: number, y: number) { c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 5, y - 1.3); c.lineTo(x + 1.5, y - 1.5); c.lineTo(x - 1, y - 8.5); c.lineTo(x - 3.2, y - 8.5); c.lineTo(x - 2.4, y - 1.4); c.lineTo(x - 6.2, y - 1); c.lineTo(x - 7.6, y - 3.6); c.lineTo(x - 8.8, y - 3.6); c.lineTo(x - 8.4, y + 3.6); c.lineTo(x - 7.6, y + 3.6); c.lineTo(x - 6.2, y + 1); c.lineTo(x - 2.4, y + 1.4); c.lineTo(x - 3.2, y + 8.5); c.lineTo(x - 1, y + 8.5); c.lineTo(x + 1.5, y + 1.5); c.lineTo(x + 5, y + 1.3); c.closePath(); c.fill(); }

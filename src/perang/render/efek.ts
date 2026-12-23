/** Efek pertempuran: anatomi ledakan mengikuti video A (inti gumpal, cincin, duri asap, hangus) dan kilat artileri video B. */
interface Ledak { x: number; y: number; t: number; d: number; r: number; s: number; j: 0 | 1 }
interface Letus { x: number; y: number; t: number; d: number; teks: string; w: string; semburan: boolean; naik: number }
interface Terbang { a: [number, number]; b: [number, number]; t: number; d: number; w: string; bom: boolean; sudah: boolean }
const h = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Efek {
  private l: Ledak[] = []; private p: Letus[] = []; private f: Terbang[] = []; private benih = 1; hemat = 1;
  private asap: HTMLCanvasElement; private bara: HTMLCanvasElement; private kilat: HTMLCanvasElement;
  constructor() {
    const mk = (st: [number, string][]) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); st.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    this.asap = mk([[0, 'rgba(196,200,198,.55)'], [.5, 'rgba(120,126,124,.28)'], [1, 'rgba(90,96,95,0)']]);
    this.bara = mk([[0, 'rgba(255,250,205,1)'], [.25, 'rgba(255,214,130,.95)'], [.55, 'rgba(240,128,80,.45)'], [1, 'rgba(200,70,40,0)']]);
    this.kilat = mk([[0, 'rgba(255,255,255,1)'], [.2, 'rgba(240,248,250,.9)'], [.5, 'rgba(190,215,225,.25)'], [1, 'rgba(170,200,215,0)']]);
  }
  ledak(x: number, y: number, besar = 1) { if (this.l.length < 46 * this.hemat) this.l.push({ x, y, t: 0, d: 2.6, r: besar, s: this.benih++, j: 0 }); }
  artileri(x: number, y: number) { if (this.l.length < 46 * this.hemat) this.l.push({ x, y, t: 0, d: .42, r: .8 + h(this.benih) * .5, s: this.benih++, j: 1 }); }
  /** jarak di peta yang membuat dua tulisan bertumpuk; 0 = tidak dijaga. Di kota beberapa hal terjadi di tempat yang sama. */
  rapat = 0;
  letus(x: number, y: number, teks: string, w = '#fff', semburan = true, d = 2.6) { if (this.p.some(q => q.teks === teks && q.t < 1)) return; const dekat = this.rapat ? this.p.filter(q => q.teks && q.t < q.d * .7 && Math.abs(q.x - x) < this.rapat && Math.abs(q.y - y) < this.rapat * .35).map(q => q.naik) : []; this.p.push({ x, y, t: 0, d, teks, w, semburan, naik: dekat.length ? Math.max(...dekat) + 20 : 0 }); }
  serbu(ax: number, ay: number, bx: number, by: number, w: string) { for (let i = 0; i < 5; i++) { const o = (i - 2) * 16, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; this.f.push({ a: [ax - dy / L * o - dx / L * Math.abs(i - 2) * 14, ay + dx / L * o - dy / L * Math.abs(i - 2) * 14], b: [bx - dy / L * o, by + dx / L * o], t: -i * .08, d: 1.7 + L / 900, w, bom: true, sudah: false }); } }
  langkah(dt: number) {
    for (const e of this.l) e.t += dt; for (const e of this.p) e.t += dt; for (const e of this.f) { e.t += dt; if (e.bom && !e.sudah && e.t / e.d > .5) { e.sudah = true; for (let i = 0; i < 3; i++) this.l.push({ x: e.b[0] + (h(this.benih) - .5) * 60, y: e.b[1] + (h(this.benih + 9) - .5) * 60, t: -i * .13, d: 2.6, r: 1.15, s: this.benih++, j: 0 }); } }
    this.l = this.l.filter(e => e.t < e.d); this.p = this.p.filter(e => e.t < e.d); this.f = this.f.filter(e => e.t < e.d);
  }
  gambar(c: CanvasRenderingContext2D, px: (x: number, y: number) => [number, number], W: number, H: number, D: number) {
    const u = Math.max(.75, Math.min(1.7, D / 26));
    for (const e of this.l) {
      if (e.t < 0) continue; const [x, y] = px(e.x, e.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; const k = u * e.r;
      if (e.j === 1) { const a = 1 - e.t / e.d, r = (5 + 9 * a) * k * 1.6; c.globalAlpha = a; c.drawImage(this.kilat, x - r, y - r, r * 2, r * 2); continue; }
      const t = e.t;
      if (t > .9) { const a = Math.min(1, (t - .9) / .3) * Math.max(0, 1 - (t - 1.5) / 1.1); c.globalAlpha = a * .5; c.fillStyle = '#1b1a18'; c.beginPath(); for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283, r = (4 + 3 * h(e.s + i)) * k; i ? c.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r) : c.moveTo(x + r, y); } c.fill(); }
      if (t > .06 && t < 2.4) { const a = Math.min(1, t / .25) * Math.max(0, 1 - t / 2.4), n = 6; c.globalAlpha = a * .75; for (let i = 0; i < n; i++) { const g = i / n * 6.283 + e.s, d = (5 + 17 * (1 - Math.exp(-t * 2.4))) * k * (.6 + .6 * h(e.s * 3 + i)), r = (6 + 11 * Math.min(1, t)) * k * (.7 + .5 * h(e.s + i * 7)); c.drawImage(this.asap, x + Math.cos(g) * d - r, y + Math.sin(g) * d - r - t * 3 * k, r * 2, r * 2); } }
      if (t < .3) { c.globalAlpha = (1 - t / .3) * .55; c.strokeStyle = '#fff'; c.lineWidth = 1.6 * k; c.beginPath(); c.arc(x, y, (3 + 46 * t) * k, 0, 7); c.stroke(); }
      if (t < 1.4) { const a = t < .08 ? t / .08 : Math.max(0, 1 - (t - .3) / 1.1), r = (t < .3 ? 5 + 26 * t : 12.8 - (t - .3) * 6) * k; c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = 'lighter'; c.drawImage(this.bara, x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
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
      c.globalAlpha = a; c.font = '700 16px "Barlow Condensed"'; const yy = y - 26 * u - 6 * Math.min(1, e.t) - e.naik; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,14,15,.8)'; c.lineJoin = 'round'; c.strokeText(e.teks, x, yy); c.fillStyle = e.w; c.fillText(e.teks, x, yy);
    }
    c.globalAlpha = 1;
  }
}
function pesawat(c: CanvasRenderingContext2D, x: number, y: number) { c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 5, y - 1.3); c.lineTo(x + 1.5, y - 1.5); c.lineTo(x - 1, y - 8.5); c.lineTo(x - 3.2, y - 8.5); c.lineTo(x - 2.4, y - 1.4); c.lineTo(x - 6.2, y - 1); c.lineTo(x - 7.6, y - 3.6); c.lineTo(x - 8.8, y - 3.6); c.lineTo(x - 8.4, y + 3.6); c.lineTo(x - 7.6, y + 3.6); c.lineTo(x - 6.2, y + 1); c.lineTo(x - 2.4, y + 1.4); c.lineTo(x - 3.2, y + 8.5); c.lineTo(x - 1, y + 8.5); c.lineTo(x + 1.5, y + 1.5); c.lineTo(x + 5, y + 1.3); c.closePath(); c.fill(); }

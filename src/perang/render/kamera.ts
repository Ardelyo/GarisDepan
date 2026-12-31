/** Kamera peta: pusat dalam km, skala piksel CSS per km. Semua gerak halus, tidak pernah melompat. */
export class Kamera {
  /** gerakan dikurangi: pindah langsung */ kilat = false;
  x = 2700; y = 1900; z = .3; W = 1; H = 1; dpr = 1;
  private vx = 0; private vy = 0; private tz = .3; private jx = 0; private jy = 0; private menzoom = false;
  private lintas: { t: number; d: number; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number } | null = null;
  /** ruang yang tertutup UI (atas, kanan, bawah, kiri) supaya fokus tidak jatuh di bawah panel */
  tepi: [number, number, number, number] = [0, 0, 0, 0];
  constructor(public KW: number, public KH: number) {}
  /** zoom terkecil saat peta lebih sempit daripada layarnya; 0 = peta selalu memenuhi layar */ longgar = 0;
  get zMin() { const p = Math.max(this.W / this.KW, this.H / this.KH); return this.longgar ? Math.min(p, Math.max(this.longgar, this.H / this.KH)) : p; }
  zMaks = 2.6;
  ukur(W: number, H: number, dpr: number) { this.W = W; this.H = H; this.dpr = dpr; this.z = Math.max(this.z, this.zMin); this.tz = Math.max(this.tz, this.zMin); this.jepit(); }
  kePx(x: number, y: number): [number, number] { return [(x - this.x) * this.z + this.W / 2, (y - this.y) * this.z + this.H / 2]; }
  keKm(px: number, py: number): [number, number] { return [(px - this.W / 2) / this.z + this.x, (py - this.H / 2) / this.z + this.y]; }
  geser(dx: number, dy: number) { this.lintas = null; this.x -= dx / this.z; this.y -= dy / this.z; this.vx = this.vy = 0; this.jepit(); }
  lempar(vx: number, vy: number) { this.vx = -vx / this.z; this.vy = -vy / this.z; }
  henti() { this.vx = this.vy = 0; this.lintas = null; this.tz = this.z; this.menzoom = false; }
  zoomDi(px: number, py: number, f: number, langsung = false) {
    this.lintas = null; const n = Math.min(this.zMaks, Math.max(this.zMin, (langsung ? this.z : this.tz) * f));
    if (langsung) { const [kx, ky] = this.keKm(px, py); this.z = this.tz = n; this.x = kx - (px - this.W / 2) / n; this.y = ky - (py - this.H / 2) / n; this.jepit(); }
    else { this.tz = n; this.jx = px; this.jy = py; this.menzoom = true; }
  }
  /** terbang ke titik, kurva S simetris seperti referensi (.45,0,.4,1) */
  terbang(x: number, y: number, z: number, d = .9) {
    z = Math.min(this.zMaks, Math.max(this.zMin, z)); const [a, k, b, l] = this.tepi;
    this.vx = this.vy = 0; this.menzoom = false; this.lintas = { t: 0, d: this.kilat ? .001 : d, x0: this.x, y0: this.y, z0: this.z, x1: x + (k - l) / 2 / z, y1: y + (b - a) / 2 / z, z1: z };
  }
  bingkai(x0: number, y0: number, x1: number, y1: number, d = .9) { const [a, k, b, l] = this.tepi; const z = Math.min((this.W - k - l) / Math.max(60, x1 - x0), (this.H - a - b) / Math.max(60, y1 - y0)); this.terbang((x0 + x1) / 2, (y0 + y1) / 2, z, d); }
  get terbangkah() { return !!this.lintas; }
  langkah(dt: number) {
    const L = this.lintas;
    if (L) {
      L.t = Math.min(1, L.t + dt / L.d); const t = L.t, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // interpolasi zoom logaritmik; pusat mengikuti supaya titik tujuan terasa ditarik, bukan digeser
      this.z = L.z0 * Math.pow(L.z1 / L.z0, e); const q = Math.abs(L.z1 - L.z0) < 1e-4 ? e : (1 / L.z0 - 1 / this.z) / (1 / L.z0 - 1 / L.z1); const m = e * .35 + q * .65;
      this.x = L.x0 + (L.x1 - L.x0) * m; this.y = L.y0 + (L.y1 - L.y0) * m; this.tz = this.z; if (t >= 1) this.lintas = null; this.jepit(); return;
    }
    if (this.menzoom) { const n = this.z + (this.tz - this.z) * (1 - Math.exp(-dt * 14)); const [kx, ky] = this.keKm(this.jx, this.jy); this.z = n; this.x = kx - (this.jx - this.W / 2) / n; this.y = ky - (this.jy - this.H / 2) / n; if (Math.abs(this.tz - n) < n * .001) this.menzoom = false; this.jepit(); }
    if (this.vx || this.vy) { this.x += this.vx * dt; this.y += this.vy * dt; const f = Math.exp(-dt * 3.4); this.vx *= f; this.vy *= f; if (Math.hypot(this.vx, this.vy) * this.z < 6) this.vx = this.vy = 0; this.jepit(); }
  }
  private jepit() {
    const w = this.W / 2 / this.z, h = this.H / 2 / this.z; this.x = w * 2 >= this.KW ? this.KW / 2 : Math.min(this.KW - w, Math.max(w, this.x)); this.y = h * 2 >= this.KH ? this.KH / 2 : Math.min(this.KH - h, Math.max(h, this.y));
  }
}

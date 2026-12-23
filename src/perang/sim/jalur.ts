/** Pencarian jalan & suplai di kisi kasar 20 km (setengah resolusi). */
import type { Dunia } from './dunia';
import type { Khusus } from './negara';

export class Kisi {
  w: number; h: number; n: number; sel = 20;
  darat: Uint8Array; biaya: Float32Array; laut: Uint8Array;
  /** ongkos suplai tiap petak: sama dengan ongkos jalan, kecuali teaternya punya aturan logistik sendiri. biayaSup0 = tanpa gangguan gerilya */ biayaSup: Float32Array; biayaSup0: Float32Array;
  /** petak berel atau di tepi sungai yang dilayari (hanya bila ada aturan logistik) */ jalurAngkut: Uint8Array;
  /** rute laut menjauhi petak yang memuat tanah lawan */ private pesisir = false; private g: Float32Array; private dari: Int32Array; private cap: Int32Array; private stempel = 0;
  private T: Tumpukan; private S: Tumpukan;
  constructor(public D: Dunia, A?: Khusus, tahun = 9999) {
    this.w = D.gw >> 1; this.h = D.gh >> 1; const n = this.n = this.w * this.h;
    this.darat = new Uint8Array(n); this.biaya = new Float32Array(n); this.laut = new Uint8Array(n);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let l = 0, c = 0, rel = 0, jl = 0, air = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const i = (y * 2 + dy) * D.gw + x * 2 + dx;
        if (D.walk[i]) { l++; c += 1 / D.laju[i]; rel = Math.max(rel, D.rel[i]); jl = Math.max(jl, D.jalan[i]); } else if (D.jenis[i] === 0) air++;
      }
      const j = y * this.w + x; this.darat[j] = l >= 1 ? 1 : 0; this.laut[j] = air >= 3 ? 1 : 0;
      this.biaya[j] = l ? Math.min(4, c / l) * (rel > 40 ? .36 : jl > 40 ? .5 : 1) : 1;
    }
    this.biayaSup = this.biayaSup0 = this.biaya; this.jalurAngkut = new Uint8Array(0); if (A?.logistik) { this.pesisir = true; this.susunLogistik(A, tahun); }
    this.wakilSel = new Int32Array(n);
    for (let j = 0; j < n; j++) {
      const o = ((j / this.w) | 0) * 2 * D.gw + (j % this.w) * 2; let r = o;
      for (const d of [D.gw + 1, D.gw, 1, 0]) if (D.walk[o + d]) r = o + d;
      this.wakilSel[j] = r;
    }
    this.g = new Float32Array(n); this.dari = new Int32Array(n); this.cap = new Int32Array(n);
    this.T = new Tumpukan(n * 6); this.S = new Tumpukan(n * 5);
  }
  /** Jauh dari rel, sungai yang dilayari, dan pelabuhan, gerobak dan kuli memakan sendiri muatannya: ongkosnya naik tajam. */
  private susunLogistik(A: Khusus, tahun: number) {
    const L = A.logistik!, { D, w, h, n } = this, belum = new Uint8Array(D.n); const kota = (i: number) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (D.kotaDi[i + y * D.gw + x]) return true; return false; };
    // ruas yang belum dibangun pada tahun mulai; simpul di dekat kota dibiarkan karena biasanya dipakai jalur lama juga
    for (const q of D.jalurBaru ?? []) if (q.jenis === 'rel' && q.buka > tahun) for (const i of q.s) if (!kota(i)) belum[i] = 1; const R = this.jalurAngkut = new Uint8Array(n); this.biayaSup0 = new Float32Array(n);
    for (const [, p] of L.kapal) for (let i = 1; i < p.length; i++) {
      const [ax, ay] = A.proyeksi(p[i - 1][0], p[i - 1][1]), [bx, by] = A.proyeksi(p[i][0], p[i][1]), k = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 10));
      for (let q = 0; q <= k; q++) { const X = Math.floor((ax + (bx - ax) * q / k) / 20), Y = Math.floor((ay + (by - ay) * q / k) / 20); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = X + dx, y = Y + dy; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; const j = y * w + x; if (this.darat[j]) R[j] = 2; } }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = y * w + x; if (!this.darat[j]) { this.biayaSup0[j] = 1; continue; } let rel = 0, jl = 0, c = 0, l = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = (y * 2 + dy) * D.gw + x * 2 + dx; if (D.walk[i]) { l++; c += 1 / D.laju[i]; if (!belum[i]) rel = Math.max(rel, D.rel[i]); jl = Math.max(jl, D.jalan[i]); } }
      const medan = Math.max(.8, Math.min(1.7, .55 + .45 * c / l)); if (rel > 120) { R[j] = 1; this.biayaSup0[j] = L.rel; } else this.biayaSup0[j] = R[j] ? L.sungai : (jl > 120 ? L.jalan : L.lain) * medan;
    }
    this.biayaSup = this.biayaSup0.slice();
  }
  idx(x: number, y: number) { return Math.min(this.h - 1, Math.max(0, (y / this.sel) | 0)) * this.w + Math.min(this.w - 1, Math.max(0, (x / this.sel) | 0)); }
  /** sel penuh (10 km) yang mewakili sel kasar: sel darat pertama */
  wakilSel: Int32Array;
  wakil(j: number) { return this.wakilSel[j]; }
  /**
   * Jalan darat (dan laut bila bolehLaut) dari A ke B. Hanya lewat sel yang `boleh`.
   * Hasil: titik km, dan penanda titik laut.
   */
  cari(ax: number, ay: number, bx: number, by: number, boleh: (sel: number) => boolean, bolehLaut: boolean, maks = 60000): { p: [number, number][]; laut: boolean } | null {
    const s = this.idx(ax, ay), t = this.idx(bx, by), w = this.w, st = ++this.stempel, { g, dari, cap, T } = this;
    T.n = 0; g[s] = 0; dari[s] = -1; cap[s] = st; T.push(s, 0);
    const tx = t % w, ty = (t / w) | 0, H = bolehLaut ? .5 : .3, beda = this.pesisir ? 1e-3 : 1e-6; /* ongkos disimpan 32 bit: di rute panjang selisih di bawah seperseribu hanyalah pembulatan, dan mengulanginya meluapkan tumpukan */ let n = 0; // sel laut berongkos .55, jadi arah boleh lebih dipercaya
    while (T.n) {
      const c = T.pop(); if (c === t) break; if (++n > maks) return null;
      const cx = c % w, cy = (c / w) | 0;
      if (T.kunci > g[c] + H * Math.hypot(cx - tx, cy - ty) + 1e-3) continue;
      const cl = this.darat[c];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = cx + dx, Y = cy + dy; if (X < 1 || Y < 1 || X >= w - 1 || Y >= this.h - 1) continue;
        const j = Y * w + X; let b: number;
        if (this.darat[j] && (j === t || boleh(this.wakil(j)))) b = this.biaya[j] + (cl ? 0 : 6);
        else if (bolehLaut && this.laut[j]) b = .55 + (cl && c !== s ? 9 : 0) + (this.pesisir && this.darat[j] && j !== t && !boleh(this.wakil(j)) ? 5 : 0);
        else continue;
        const ng = g[c] + b * (dx && dy ? 1.414 : 1);
        if (cap[j] !== st || ng < g[j] - beda) { cap[j] = st; g[j] = ng; dari[j] = c; T.push(j, ng + H * Math.hypot(X - tx, Y - ty)); }
      }
    }
    if (cap[t] !== st) return null;
    const p: [number, number][] = []; let laut = false;
    for (let c = t; c >= 0; c = dari[c]) { if (!this.darat[c]) laut = true; p.push([(c % w + .5) * 20, (((c / w) | 0) + .5) * 20]); }
    p.reverse(); p[p.length - 1] = [bx, by]; if (p.length > 1) p.shift();
    return { p: rampingkan(p), laut };
  }

  /** Dijkstra banyak sumber. Mengisi `keluar` dengan jarak logistik; sel tak terjangkau = 1e9. */
  sebar(sumber: { j: number; g: number }[], boleh: (sel: number) => boolean, keluar: Float32Array, batas = 90) { this.mulaiSebar(sumber, keluar); this.lanjutSebar(boleh, keluar, batas, 1e9); }
  mulaiSebar(sumber: { j: number; g: number }[], keluar: Float32Array) { keluar.fill(1e9); this.S.n = 0; for (const s of sumber) if (s.g < keluar[s.j]) { keluar[s.j] = s.g; this.S.push(s.j, s.g); } }
  /** Lanjutkan sebaran paling banyak `anggaran` simpul; true bila tuntas. Dicicil supaya tidak ada bingkai yang tersendat. */
  lanjutSebar(boleh: (sel: number) => boolean, keluar: Float32Array, batas: number, anggaran: number): boolean {
    const w = this.w, S = this.S;
    while (S.n && anggaran-- > 0) {
      const c = S.pop(), k = S.kunci; if (k > keluar[c] + 1e-4 || k > batas) continue; const cx = c % w, cy = (c / w) | 0;
      for (let d = 0; d < 4; d++) {
        const X = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), Y = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
        if (X < 0 || Y < 0 || X >= w || Y >= this.h) continue; const j = Y * w + X;
        if (!this.darat[j] || !boleh(this.wakil(j))) continue;
        const ng = k + this.biayaSup[j]; if (ng < keluar[j] - 1e-4) { keluar[j] = ng; S.push(j, ng); }
      }
    }
    return !S.n;
  }
}

/** Tumpukan biner minimum (nilai, kunci). */
class Tumpukan {
  private q: Int32Array; private k: Float32Array; n = 0; kunci = 0;
  constructor(u: number) { this.q = new Int32Array(u); this.k = new Float32Array(u); }
  push(j: number, k: number) {
    let i = this.n++; const q = this.q, K = this.k;
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; q[i] = q[p]; K[i] = K[p]; i = p; }
    q[i] = j; K[i] = k;
  }
  pop() {
    const q = this.q, K = this.k, r = q[0]; this.kunci = K[0]; const lj = q[--this.n], lk = K[this.n]; let i = 0; const n = this.n;
    for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; q[i] = q[c]; K[i] = K[c]; i = c; }
    q[i] = lj; K[i] = lk; return r;
  }
}

export function rampingkan(p: [number, number][]): [number, number][] {
  if (p.length < 3) return p; const o = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = o[o.length - 1], b = p[i], c = p[i + 1];
    const cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (Math.hypot(c[0] - a[0], c[1] - a[1]) + 1e-6);
    if (cr > 7 || i % 6 === 0) o.push(b);
  }
  o.push(p[p.length - 1]); return o;
}

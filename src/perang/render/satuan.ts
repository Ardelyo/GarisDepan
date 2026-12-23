/**
 * Rincian pasukan di sekitar pion korps. Dekat: tiap korps terurai menjadi divisi yang mengisi garisnya, baterai artileri di belakang,
 * dan busur sektor yang ia jaga. Saat berjalan, divisinya melipat jadi kolom yang mengikuti jejak korps. Murni tampilan, tidak mengubah simulasi.
 */
import { NEGARA } from '../sim/negara';
import type { Korps, Sim } from '../sim/sim';
import type { Niat } from '../sim/sadar';
import type { Kamera } from './kamera';
import { warnaPion } from './pion';

/** jejak: titik-titik km yang baru dilalui, terbaru di depan; p: posisi divisi (x, y, arah) */
interface Rinci { jejak: number[]; p: number[]; a: number; /** 0 = berbaris di garis, 1 = kolom */ kolom: number; niat: Niat; an: number; hidup: boolean; /** tempat divisi di garis yang terakhir dihitung (x, y, sampai), bingkai hitungnya, dan z saat itu */ g: number[]; gb: number; gz: number }
const SELA = 15, JARAK_JEJAK = 5;
/** divisi per korps */
export const jumlahDivisi = (u: Korps) => u.tipe === 'arm' ? 2 : 3;

export class Satuan {
  private m = new Map<number, Rinci>(); private t = 0; private bingkai = 0;
  bersih() { this.m.clear(); }
  /** seberapa terurai pada diameter pion D (px): 0 = hanya pion */
  static urai(D: number) { return Math.max(0, Math.min(1, (D - 35) / 6)); }

  langkah(s: Sim, dt: number, pos: (u: Korps) => [number, number]) {
    this.t += dt; this.bingkai++; for (const r of this.m.values()) r.hidup = false;
    for (const u of s.U) {
      const [x, y] = pos(u); let r = this.m.get(u.id); const n = jumlahDivisi(u);
      if (!r) { r = { jejak: [x, y], p: [], a: 0, kolom: 0, niat: 'tahan', an: 0, hidup: true, g: [], gb: -99, gz: 0 }; for (let i = 0; i < n; i++) r.p.push(x, y, Math.atan2(u.hy, u.hx)); this.m.set(u.id, r); } r.hidup = true;
      const j = r.jejak, lompat = Math.hypot(x - j[0], y - j[1]); if (lompat > 200) { j.length = 0; j.push(x, y); for (let i = 0; i < n; i++) { r.p[i * 3] = x; r.p[i * 3 + 1] = y; } } else if (lompat > JARAK_JEJAK) { j.unshift(x, y); if (j.length > 28) j.length = 28; }
      const jalan = !!u.jalur || u.keadaan === 'mundur' && Math.hypot(u.tx - u.x, u.ty - u.y) > 20; r.kolom += ((jalan ? 1 : 0) - r.kolom) * (1 - Math.exp(-dt * 2.4));
      const niat = u.sadar?.niat ?? 'tahan', tampil = u.nat === s.pemain || niat === 'terobos'; if (niat !== 'tahan' && tampil) { r.niat = niat; r.an = Math.min(1, r.an + dt * 3); } else r.an = Math.max(0, r.an - dt * 2);
    }
    for (const [i, r] of this.m) if (!r.hidup) this.m.delete(i);
  }
  /** tempat divisi ke-i di garis: melebar tegak lurus arah hadap, lalu maju sampai tepi tanah kawan */
  private diGaris(s: Sim, u: Korps, x: number, y: number, i: number, n: number, jarak: number): [number, number, boolean] {
    const o = (i - (n - 1) / 2) * SELA; let bx = x - u.hy * o, by = y + u.hx * o; if (!s.own(bx, by, u.nat)) { bx = x - u.hy * o * .4; by = y + u.hx * o * .4; if (!s.own(bx, by, u.nat)) return [x, y, false]; }
    if (u.beban <= 0 && u.keadaan !== 'serang') return [bx + u.hx * 5, by + u.hy * 5, false];
    let d = 0; while (d < 60 && s.own(bx + u.hx * (d + 4), by + u.hy * (d + 4), u.nat)) d += 4; const sampai = d < 60; d = sampai ? Math.max(-10, d - jarak) : 12;
    // tepi menyerong bisa lebih dekat daripada yang terukur lurus ke depan: mundur sampai seluruh kotaknya di tanah kawan
    for (let q = 0; q < 4; q++) { const X = bx + u.hx * d, Y = by + u.hy * d, w = jarak * .9; if (s.own(X + u.hx * w, Y + u.hy * w, u.nat) && s.own(X - u.hy * w, Y + u.hx * w, u.nat) && s.own(X + u.hy * w, Y - u.hx * w, u.nat)) break; d -= 5; } return [bx + u.hx * d, by + u.hy * d, sampai];
  }
  private diJejak(r: Rinci, x: number, y: number, jauh: number): [number, number] { let px = x, py = y, sisa = jauh; const j = r.jejak; for (let i = 0; i < j.length; i += 2) { const L = Math.hypot(j[i] - px, j[i + 1] - py); if (L >= sisa && L > 0) return [px + (j[i] - px) * sisa / L, py + (j[i + 1] - py) * sisa / L]; sisa -= L; px = j[i]; py = j[i + 1]; } return [px, py]; }

  /** Digambar sebelum pion, supaya pion tetap di atas. */
  gambar(c: CanvasRenderingContext2D, s: Sim, K: Kamera, uu: Korps[], pos: (u: Korps) => [number, number], D: number, dt: number, tampak: (u: Korps) => number) {
    const ur = Satuan.urai(D), k = 1 - Math.exp(-dt * 4.5); if (ur <= 0) { this.debu(c, K, uu, pos, D, tampak); return; } this.debu(c, K, uu, pos, D, tampak);
    const L = Math.max(5, Math.min(15, K.z * 9.5));
    for (const u of uu) {
      const r = this.m.get(u.id); if (!r || u.keadaan === 'laut') continue; const [x, y] = pos(u), sx = (x - K.x) * K.z + K.W / 2, sy = (y - K.y) * K.z + K.H / 2; if (sx < -90 || sy < -90 || sx > K.W + 90 || sy > K.H + 90) continue; const n = jumlahDivisi(u), P: [number, number][] = []; let depan = 0;
      const hidup = Math.max(1, Math.round(n * Math.min(1, u.men / u.men0 + .25)));
      // menelusuri tepi garis mahal: cukup beberapa kali per detik, gerak di antaranya sudah diredam
      if (this.bingkai - r.gb > 5 + u.id % 4 || Math.abs(r.gz - K.z) > .2) { r.gb = this.bingkai; r.gz = K.z; r.g.length = 0; if (r.kolom < .98) for (let i = 0; i < n; i++) { const q = this.diGaris(s, u, x, y, i, n, 4 + L * .75 / K.z); r.g.push(q[0] - x, q[1] - y, q[2] ? 1 : 0); } else for (let i = 0; i < n; i++) r.g.push(0, 0, 0); }
      for (let i = 0; i < n; i++) {
        const g = [x + r.g[i * 3], y + r.g[i * 3 + 1], r.g[i * 3 + 2]], e = this.diJejak(r, x, y, 9 + i * 9), q = r.kolom, tx = g[0] * (1 - q) + e[0] * q, ty = g[1] * (1 - q) + e[1] * q; if (g[2]) depan++; const ox = r.p[i * 3], oy = r.p[i * 3 + 1];
        r.p[i * 3] += (tx - ox) * k; r.p[i * 3 + 1] += (ty - oy) * k; const A = q > .5 && Math.hypot(tx - ox, ty - oy) > .3 ? Math.atan2(ty - oy, tx - ox) : Math.atan2(u.hy, u.hx); let dA = A - r.p[i * 3 + 2]; dA -= Math.round(dA / (Math.PI * 2)) * Math.PI * 2; r.p[i * 3 + 2] += dA * k; P.push(K.kePx(r.p[i * 3], r.p[i * 3 + 1]));
      }
      const al = ur * tampak(u) * (u.keadaan === 'mundur' ? .6 : 1); c.globalAlpha = al; const [isi] = warnaPion(u.nat), aks = NEGARA[u.nat].aksen;
      // sektor yang dijaga: garis tipis lewat depan divisi, dengan kait di kedua ujungnya
      if (u.beban > 0 && depan === n && r.kolom < .5) {
        c.globalAlpha = al * (1 - r.kolom * 2) * (u.parit > .5 ? .95 : .6); c.strokeStyle = aks; c.lineWidth = u.parit > .5 ? 2 : 1.3; c.lineJoin = 'round'; const m = L * .85, S = L * .75; c.beginPath();
        const a = P[0], b = P[n - 1]; c.moveTo(a[0] + u.hy * S, a[1] - u.hx * S); for (const p of P) c.lineTo(p[0] + u.hx * m, p[1] + u.hy * m); c.lineTo(b[0] - u.hy * S, b[1] + u.hx * S); c.stroke();
        if (u.parit > .5) { c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < n - 1; i++) for (const q of [.25, .5, .75]) { const X = P[i][0] + (P[i + 1][0] - P[i][0]) * q + u.hx * m, Y = P[i][1] + (P[i + 1][1] - P[i][1]) * q + u.hy * m; c.moveTo(X, Y); c.lineTo(X + u.hx * L * .32, Y + u.hy * L * .32); } c.stroke(); }
        c.globalAlpha = al;
      }
      // baterai: dua laras di belakang barisan, menyalak bergantian saat bertempur
      if (u.art > u.art0 * .15 && r.kolom < .5) for (const q of [-1, 1]) {
        const [gx, gy] = K.kePx(x + u.hx * 2 - u.hy * q * 14, y + u.hy * 2 + u.hx * q * 14), f = u.tempur > .12 ? Math.max(0, Math.sin(this.t * 3.1 + u.id * 1.7 + q * 1.3) - .86) / .14 : 0, t = L * .62 - f * L * .2; c.strokeStyle = '#dfe4df'; c.lineWidth = Math.max(1.4, L * .17); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + u.hx * t, gy + u.hy * t); c.stroke(); c.fillStyle = isi; c.beginPath(); c.arc(gx, gy, L * .26, 0, 7); c.fill(); c.lineWidth = Math.max(1, L * .1); c.stroke();
        if (f > 0) { c.fillStyle = `rgba(255,214,140,${f})`; c.beginPath(); c.arc(gx + u.hx * L * .8, gy + u.hy * L * .8, L * .3 * f, 0, 7); c.fill(); }
      }
      for (let i = 0; i < n; i++) {
        const maju = u.keadaan === 'serang' && u.tempur > .15 ? Math.max(0, Math.sin(this.t * 6 + u.id + i * 2.1)) * L * .16 : 0; c.save(); c.translate(P[i][0] + u.hx * maju, P[i][1] + u.hy * maju); c.rotate(r.p[i * 3 + 2] + Math.PI / 2); if (i >= hidup) c.globalAlpha = al * .35; this.divisi(c, L, isi, aks, u); c.restore();
      }
    }
    c.globalAlpha = 1;
  }
  /** kotak divisi, muka ke atas */
  private divisi(c: CanvasRenderingContext2D, L: number, isi: string, aks: string, u: Korps) {
    const w = L * 1.15, h = L * .72; c.fillStyle = isi; c.strokeStyle = u.org < .3 ? '#ee5a4c' : aks; c.lineWidth = Math.max(1, L * .1); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fill(); c.stroke(); if (L < 7) return;
    c.lineWidth = Math.max(.8, L * .07); c.beginPath(); if (u.tipe === 'arm') c.ellipse(0, 0, w * .32, h * .27, 0, 0, 7); else { c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, h / 2); c.moveTo(w / 2, -h / 2); c.lineTo(-w / 2, h / 2); } c.stroke();
  }
  /** jejak gerak di belakang korps yang berjalan, di semua tingkat zoom */
  private debu(c: CanvasRenderingContext2D, K: Kamera, uu: Korps[], pos: (u: Korps) => [number, number], D: number, tampak: (u: Korps) => number) {
    c.lineCap = 'round';
    for (const u of uu) {
      const r = this.m.get(u.id); if (!r || u.keadaan === 'laut' || r.kolom < .15 && u.keadaan !== 'serang') continue; const j = r.jejak; if (j.length < 4) continue; const [x, y] = pos(u); let [ax, ay] = K.kePx(x, y); const kuat = Math.max(r.kolom, u.keadaan === 'serang' ? .45 : 0) * tampak(u); c.strokeStyle = NEGARA[u.nat].aksen;
      if (ax < -60 || ay < -60 || ax > K.W + 60 || ay > K.H + 60) continue;
      for (let i = 0; i < j.length;) { const f = 1 - i / j.length; c.globalAlpha = .42 * f * kuat; c.lineWidth = Math.max(1, D * .16 * f); c.beginPath(); c.moveTo(ax, ay); for (let q = 0; q < 3 && i < j.length; q++, i += 2) { [ax, ay] = K.kePx(j[i], j[i + 1]); c.lineTo(ax, ay); } c.stroke(); }
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }
  /** Tanda niat di pojok pion: bentuk, bukan hanya warna, supaya terbaca tanpa membedakan warna. */
  tanda(c: CanvasRenderingContext2D, u: Korps, x: number, y: number, r: number) {
    const q = this.m.get(u.id); if (!q || q.an <= 0 || r < 8) return; const z = Math.max(5.5, r * .4), X = x + r * .98, Y = y - r * .98, gawat = q.niat === 'terobos' || q.niat === 'lolos'; c.save(); c.globalAlpha *= q.an; c.translate(X, Y);
    c.fillStyle = gawat ? '#d9473a' : '#f1ede0'; c.strokeStyle = 'rgba(8,14,15,.75)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, z, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = c.fillStyle = gawat ? '#fff' : '#17211f'; c.lineWidth = Math.max(1.3, z * .24); c.lineCap = c.lineJoin = 'round'; const s = z * .52; c.beginPath();
    const arah = (a: number, dua = false) => { c.rotate(a); for (const g of dua ? [-s * .55, s * .45] : [0]) { c.moveTo(-s * .8, s * .35 + g); c.lineTo(0, -s * .45 + g); c.lineTo(s * .8, s * .35 + g); } };
    const maju = Math.atan2(u.hy, u.hx) + Math.PI / 2;
    if (q.niat === 'istirahat') { c.moveTo(-s * .42, -s * .7); c.lineTo(-s * .42, s * .7); c.moveTo(s * .42, -s * .7); c.lineTo(s * .42, s * .7); }
    else if (q.niat === 'bantu') { c.moveTo(-s * .8, 0); c.lineTo(s * .8, 0); c.moveTo(0, -s * .8); c.lineTo(0, s * .8); }
    else if (q.niat === 'sayap') { c.rotate(maju); c.moveTo(-s * .9, 0); c.lineTo(s * .9, 0); c.moveTo(-s * .45, -s * .5); c.lineTo(-s * .9, 0); c.lineTo(-s * .45, s * .5); c.moveTo(s * .45, -s * .5); c.lineTo(s * .9, 0); c.lineTo(s * .45, s * .5); }
    else if (q.niat === 'kejar' || q.niat === 'terobos') arah(maju, true); else arah(maju + Math.PI, q.niat === 'lolos');
    c.stroke(); c.restore();
  }
}

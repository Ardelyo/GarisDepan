/**
 * Rupa pertempuran satu kota: nama kampung, gedung, jalan, dan air yang muncul menurut zoom; penanda gerbang; kapal di lepas pantai;
 * tembakan bantuan; api dan asap di tempat yang diperebutkan. Hanya dipakai peta yang membawa lapisan `bangunan`; peta lain tidak pernah masuk ke sini.
 */
import { tr, trNama } from '../bahasa/bahasa';
import type { Dunia } from '../sim/dunia';
import type { Dukungan, KejadianLaga } from '../sim/laga';
import { NEGARA, T } from '../sim/negara';
import type { Sim } from '../sim/sim';
import type { Efek } from './efek';
import type { Kamera } from './kamera';

type P2 = [number, number]; type Kotak = [number, number, number, number]; type Teduh = (x0: number, y0: number, x1: number, y1: number) => number;
interface Berkas { nama: { n: string; x: number; y: number; j: string; u?: number }[]; jembatan: { n: string; x: number; y: number; j: string; arah: number; l: number; /** 0: letaknya dugaan */ yakin?: number }[]; gerbang: { n: string; x: number; y: number; arah: string; jenis: string }[]; jalan: { n: string; p: number[] }[]; kali: { n: string; p: number[] }[]; raya: number[][]; kota: Record<string, [number, string]> }
/** kawasan: nama saja, renggang. gedung: petak kecil dan nama. jembatan: dua kurung melintang kali. */
type Ragam = 'kawasan' | 'kampung' | 'gedung' | 'jembatan' | 'air';
interface Tulisan { t: string; x: number; y: number; r: Ragam; /** tampak dari zoom ini */ z: number; /** urutan: kecil lebih dulu */ u: number; fs: number; arah: number; l: number; a: number; tuju: number; /** sisi yang dipakai */ s: number }
interface Alur { t: string; p: number[]; k: number[]; L: number; air: boolean; z: number; a: number; tuju: number; /** tempat tulisannya sepanjang alur, satuan peta */ d: number; dT: number }
interface Pintu { t: string; x: number; y: number; ux: number; uy: number; pakai: boolean }

const GEDUNG = new Set(['pelabuhan', 'lapangan', 'stasiun', 'gudang', 'penjara', 'kantor', 'pasar', 'pabrik', 'hotel', 'rumahsakit', 'sekolah', 'makam', 'emplasemen', 'jalurrel']);
/** zoom tempat nama muncul, menurut pentingnya 5..1 */
const MUNCUL = [2.1, 2.1, 1.75, 1.3, .92, 0];
const acak = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const jepit = (v: number) => Math.max(0, Math.min(1, v));
export const petaKota = (D: Dunia | null | undefined) => !!D?.lapis?.bangunan;

export class RupaKota {
  private T: Tulisan[] = []; private J: Alur[] = []; private G: Pintu[] = []; private raya: number[][] = []; private petak = new Map<number, number[]>(); private D: Dunia | null = null; private ke = 0; private cek = 0; private cam = [0, 0, 0]; private zLalu = 1;
  /** ada peta kota yang terpasang */ aktif = false;
  medan = new MedanKota();
  pasang(D: Dunia, base: string) {
    const ke = ++this.ke; this.D = D; this.T = []; this.J = []; this.G = []; this.raya = []; this.petak.clear(); this.aktif = petaKota(D); this.medan.pasang(this.aktif ? D : null); if (!this.aktif) return;
    void fetch(`${base}peta/${T.folder}rupa.json`).then(r => r.ok ? r.json() as Promise<Berkas> : null).then(b => { if (b && ke === this.ke) this.susun(b, D); }).catch(e => console.warn('Nama kota tidak termuat', e));
  }
  private susun(b: Berkas, D: Dunia) {
    const isi = (t: string, x: number, y: number, r: Ragam, z: number, u: number, fs: number, arah = 0, l = 0) => this.T.push({ t, x, y, r, z, u, fs, arah, l, a: 0, tuju: 0, s: -1 }), ada = new Set<string>(), jb = new Map(b.jembatan.map(q => [q.n.replace('Jembatan ', ''), q]));
    for (const k of D.kota) { const [p, j] = b.kota[k.n] ?? [2, 'kawasan'], q = j === 'jembatan' ? jb.get(k.n.replace('Jembatan ', '')) : undefined, r: Ragam = q ? 'jembatan' : GEDUNG.has(j) ? 'gedung' : 'kawasan'; ada.add(k.n.replace('Jembatan ', '')); isi(k.n, q?.x ?? k.x, q?.y ?? k.y, r, MUNCUL[p], (5 - p) * 10 + (r === 'gedung' ? 3 : 0), r === 'kawasan' ? 12.5 + p * .7 : 12 + p * .35, q?.arah, q?.l); }
    for (const q of b.jembatan) if (!ada.has(q.n.replace('Jembatan ', ''))) isi(q.yakin === 0 ? '' : q.n, q.x, q.y, 'jembatan', 2, 60, 11.5, q.arah, q.l); // yang letaknya dugaan digambar tanpa nama
    for (const q of b.nama) if (q.j === 'air') { if (!b.kali.some(k => k.n === q.n)) isi(q.n, q.x, q.y, 'air', q.u === 3 ? 0 : 1.15, 25, q.u === 3 ? 17 : 12); } else isi(q.n, q.x, q.y, 'kampung', 1.35, 70, 11.5);
    this.T.sort((a, c) => a.u - c.u);
    const alur = (t: string, p: number[], air: boolean, z: number): Alur => { const k = [0]; for (let i = 2; i < p.length; i += 2) k.push(k[k.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); return { t, p, k, L: k[k.length - 1], air, z, a: 0, tuju: 0, d: -1, dT: -1 }; };
    this.J = [...b.kali.map(q => alur(q.n, q.p, true, 1)), ...b.jalan.map(q => alur(q.n, q.p, false, q.n.startsWith('Jalan') || q.n.startsWith('Raya') ? 1.25 : 1.6))];
    this.G = b.gerbang.filter(q => q.jenis === 'jalan').map(q => ({ t: q.n, x: q.x, y: q.y, ux: q.arah === 'barat' ? -1 : 0, uy: q.arah === 'selatan' ? 1 : 0, pakai: false }));
    this.raya = b.raya; this.palang.clear(); b.raya.forEach((r, i) => { for (let k = 0; k < r.length - 2; k += 2) { const n = Math.ceil(Math.hypot(r[k + 2] - r[k], r[k + 3] - r[k + 1]) / 12) + 1; for (let q = 0; q <= n; q++) { const h = this.kunci(r[k] + (r[k + 2] - r[k]) * q / n, r[k + 1] + (r[k + 3] - r[k + 1]) * q / n), l = this.petak.get(h), id = i * 4096 + k; if (!l) this.petak.set(h, [id]); else if (!l.includes(id)) l.push(id); } } });
  }
  private kunci(x: number, y: number) { return Math.floor(y / 24) * 256 + Math.floor(x / 24); }
  /** titik jalan besar terdekat, bila tidak lebih jauh dari `maks`; barisan yang berjalan digambar di jalannya, bukan memotong atap */
  keJalan = (x: number, y: number, maks = 11): P2 | null => {
    let b: P2 | null = null, bd = maks; const cx = Math.floor(x / 24), cy = Math.floor(y / 24);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const id of this.petak.get((cy + j) * 256 + cx + i) ?? []) { const r = this.raya[(id / 4096) | 0], k = id % 4096, ax = r[k], ay = r[k + 1], dx = r[k + 2] - ax, dy = r[k + 3] - ay, t = jepit(((x - ax) * dx + (y - ay) * dy) / Math.max(1e-6, dx * dx + dy * dy)), X = ax + dx * t, Y = ay + dy * t, d = Math.hypot(X - x, Y - y); if (d < bd) { bd = d; b = [X, Y]; } }
    return b;
  };

  // ------------------------------------------------------------ nama
  /**
   * Semua nama di peta kota. Tempatnya dipilih beberapa kali per detik lalu dipegang; muncul dan hilangnya diredam, jadi tidak ada yang berkedip.
   * @param rintang lingkaran di layar yang tidak boleh ditimpa: pion dan kompi [x, y, r] berderet
   */
  tulis(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, dt: number, isi: Kotak[], teduh: Teduh, rintang: number[], lepas: string) {
    this.rintang = rintang; const z = K.z; this.cek -= dt; const loncat = Math.hypot(K.x - this.cam[0], K.y - this.cam[1]) * z > 60 || Math.abs(z / this.zLalu - 1) > .06; if (this.cek <= 0 || loncat) { this.cek = .3; this.cam = [K.x, K.y, z]; this.zLalu = z; this.pilih(c, K, s, teduh, rintang); c.letterSpacing = '0px'; }
    c.save(); c.lineJoin = 'round'; c.textBaseline = 'middle'; const laju = dt * 4, terang = tema === 1; for (const q of this.T) q.a = Math.max(0, Math.min(1, q.a + (q.tuju > q.a ? laju : -laju))); for (const q of this.J) { q.a = Math.max(0, Math.min(1, q.a + (q.tuju > q.a && q.d === q.dT ? laju : -laju))); if (q.d !== q.dT && q.a <= 0) q.d = q.dT; }
    const samar = 1 - Math.max(this.aR.tahan, this.aR.tembak); // nama kampung mundur selama garis atau jangkauan diperlihatkan
    for (const q of this.J) if (q.a > .02) this.sepanjang(c, K, q, tema, teduh, samar);
    for (const q of this.T) {
      if (q.a <= .02 || q.t === lepas) continue; const [x, y] = K.kePx(q.x, q.y); if (x < -140 || y < -40 || x > K.W + 140 || y > K.H + 40) continue; const fs = this.huruf(q, z), b = this.kotak(c, q, x, y, fs, Math.max(0, q.s)), td = teduh(...b); if (td < .03) continue;
      const a = q.a * td * samar; if (a > .3) isi.push(b); c.strokeStyle = terang ? 'rgba(250,246,238,.78)' : 'rgba(12,16,17,.66)'; c.fillStyle = this.tinta(q.r, tema);
      if (q.r === 'gedung') { c.globalAlpha = a * .95; const w = Math.max(2.2, Math.min(3.4, 1.4 + z)); c.lineWidth = 2.4; c.strokeRect(x - w, y - w, w * 2, w * 2); c.fillRect(x - w, y - w, w * 2, w * 2); } else if (q.r === 'jembatan') this.jembatan(c, x, y, q, z, terang, a);
      c.globalAlpha = a * (q.r === 'kampung' ? .8 : q.r === 'air' ? .85 : 1); c.lineWidth = fs * .24; c.textAlign = 'center'; const X = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2 + .5; c.strokeText(trNama(q.t), X, Y); c.fillText(trNama(q.t), X, Y); c.letterSpacing = '0px';
    }
    c.restore(); this.gerbang(c, K, s, tema, dt, teduh, isi); this.gambarRencana(c, K, s, tema, dt);
  }
  private huruf(q: Tulisan, z: number) { return Math.min(q.fs * 1.45, q.fs * Math.pow(Math.max(.75, z / Math.max(.95, q.z)), .3)); }
  private tinta(r: Ragam, tema: number) { return r === 'air' ? ['#a9cdd2', '#466f8d', '#93a8ba'][tema] : tema === 1 ? r === 'kampung' ? '#5b4d44' : '#2b2521' : r === 'kampung' ? '#cfc6b6' : r === 'kawasan' ? '#f1ece0' : '#dfe3da'; }
  private gaya(c: CanvasRenderingContext2D, r: Ragam, fs: number) { c.font = r === 'air' ? `italic 500 ${fs}px Barlow, sans-serif` : r === 'gedung' || r === 'jembatan' ? `600 ${fs}px "Barlow Condensed"` : `${r === 'kawasan' ? 700 : 600} ${fs}px "Barlow Condensed"`; c.letterSpacing = `${(r === 'kawasan' ? .07 : r === 'kampung' ? .05 : r === 'air' ? .08 : .01) * fs}px`; }
  /** kotak tulisan untuk satu sisi: 0 kanan, 1 kiri, 2 atas, 3 bawah; kawasan dan air duduk di tengah titiknya, atau naik turun sedikit */
  private kotak(c: CanvasRenderingContext2D, q: Tulisan, x: number, y: number, fs: number, s: number): Kotak {
    this.gaya(c, q.r, fs); const w = c.measureText(trNama(q.t)).width / 2 + 2, h = fs * .52, titik = q.r === 'gedung' || q.r === 'jembatan', j = q.r === 'jembatan' ? 5 + Math.max(4, (q.l / 2 + 1.5) * this.zLalu) : 7; let X = x, Y = y;
    if (titik) { if (s === 0) X += w + j; else if (s === 1) X -= w + j; else Y += (s === 2 ? -1 : 1) * (h + 6); } else Y += [0, -fs * .95, fs * .95, -fs * 1.9][s]; return [X - w, Y - h, X + w, Y + h];
  }
  /** garis depan, pion, dan panel tidak boleh tertutup nama: garisnya ditandai di petak layar 12 piksel */
  private pilih(c: CanvasRenderingContext2D, K: Kamera, s: Sim, teduh: Teduh, rintang: number[]) {
    const z = K.z, U = 12, gw = Math.ceil(K.W / U) + 2, gh = Math.ceil(K.H / U) + 2, g = new Uint8Array(gw * gh), tandai = (x: number, y: number) => { const i = Math.floor(x / U) + 1, j = Math.floor(y / U) + 1; if (i >= 0 && j >= 0 && i < gw && j < gh) g[j * gw + i] = 1; };
    for (const r of s.rantai) { if (r.panjang < 90) continue; let [ax, ay] = K.kePx(r.p[0], r.p[1]); for (let i = 1; i < r.n; i++) { const [bx, by] = K.kePx(r.p[i * 2], r.p[i * 2 + 1]), n = Math.ceil(Math.hypot(bx - ax, by - ay) / U); for (let q = 0; q <= n; q++) tandai(ax + (bx - ax) * q / Math.max(1, n), ay + (by - ay) * q / Math.max(1, n)); ax = bx; ay = by; } }
    const terisi: Kotak[] = [], bebas = (b: Kotak, sela = 3) => { if (b[2] < 4 || b[0] > K.W - 4 || b[3] < 4 || b[1] > K.H - 4 || teduh(...b) < .5) return false; for (let j = Math.max(0, Math.floor((b[1] - 5) / U) + 1); j <= Math.min(gh - 1, Math.floor((b[3] + 5) / U) + 1); j++) for (let i = Math.max(0, Math.floor((b[0] - 5) / U) + 1); i <= Math.min(gw - 1, Math.floor((b[2] + 5) / U) + 1); i++) if (g[j * gw + i]) return false; for (let k = 0; k < rintang.length; k += 3) { const r = rintang[k + 2], dx = Math.max(b[0] - rintang[k], 0, rintang[k] - b[2]), dy = Math.max(b[1] - rintang[k + 1], 0, rintang[k + 1] - b[3]); if (dx * dx + dy * dy < r * r) return false; } return !terisi.some(q => b[0] < q[2] + sela && b[2] > q[0] - sela && b[1] < q[3] + sela && b[3] > q[1] - sela); };
    const tampil = new Set<string>(); for (const q of this.T) {
      q.tuju = 0; if (z < q.z * (q.a > .5 ? .96 : 1)) continue; const [x, y] = K.kePx(q.x, q.y); if (x < -90 || y < -20 || x > K.W + 90 || y > K.H + 20) { q.s = -1; continue; } const fs = this.huruf(q, z);
      for (const k of q.s >= 0 ? [q.s, 0, 1, 2, 3] : [0, 1, 2, 3]) { const b = this.kotak(c, q, x, y, fs, k); if (b[0] < 3 || b[2] > K.W - 3) { if (q.r === 'gedung' || q.r === 'jembatan') continue; } if (!bebas(b, q.r === 'kampung' ? 16 : 4)) continue; if (k !== q.s && q.a > .02 && q.s >= 0) break; q.s = k; q.tuju = 1; terisi.push(b); tampil.add(q.t.replace('Jembatan ', '')); break; }
      if (!q.tuju && q.a <= .02) q.s = -1;
    }
    for (const q of this.J) { // satu tulisan tiap jalan, di ruas yang paling lurus dan masih kosong
      q.tuju = 0; if (z < q.z * (q.a > .5 ? .96 : 1) || tampil.has(q.t)) continue; this.gaya(c, q.air ? 'air' : 'gedung', this.hurufAlur(q, z)); const fs = this.hurufAlur(q, z), w = (c.measureText(trNama(q.t)).width + trNama(q.t).length * fs * .05) / z, sisa = q.L - w - 4; if (sisa < 0) continue;
      const nilai = (d: number) => { const n = Math.max(3, Math.ceil(w * z / fs)), a0 = this.titik(q, d - w / 2), a1 = this.titik(q, d + w / 2), lurus = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / w; if (lurus < .93) return 9; for (let i = 0; i < n; i++) { const p = this.titik(q, d + w * (i / (n - 1) - .5)), [X, Y] = K.kePx(p[0], p[1]); if (p[0] < 4 || p[1] < 4 || p[0] > K.KW - 4 || p[1] > K.KH - 4 || X < 14 || Y < 14 || X > K.W - 14 || Y > K.H - 14 || !bebas([X - fs * .45, Y - fs * .5, X + fs * .45, Y + fs * .5], 2)) return 9; } const [X, Y] = K.kePx(...this.titik(q, d).slice(0, 2) as P2); return (1 - lurus) * 8 + Math.hypot(X - K.W / 2, Y - K.H / 2) / 900; };
      let b = -1, bv = 8; if (q.dT >= 0) { const v = nilai(q.dT); if (v < 8) { b = q.dT; bv = v - 1; } } if (b < 0) for (let i = 0, n = Math.min(14, Math.max(1, Math.round(sisa * z / 40))); i <= n; i++) { const d = 2 + w / 2 + sisa * i / n, v = nilai(d); if (v < bv) { bv = v; b = d; } }
      if (b < 0) continue; const [bx, by] = K.kePx(...this.titik(q, b).slice(0, 2) as P2); if (this.J.some(o => o !== q && o.t === q.t && o.tuju && Math.hypot(...((p: P2): P2 => [p[0] - bx, p[1] - by])(K.kePx(...this.titik(o, o.dT).slice(0, 2) as P2))) < 300)) continue; q.tuju = 1; q.dT = b; if (q.d < 0 || q.a <= .02) q.d = b; const n = Math.ceil(w * z / fs); for (let i = 0; i <= n; i++) { const p = this.titik(q, b + w * (i / n - .5)), [X, Y] = K.kePx(p[0], p[1]); terisi.push([X - fs * .5, Y - fs * .5, X + fs * .5, Y + fs * .5]); }
    }
  }
  private hurufAlur(q: Alur, z: number) { return Math.min(15, (q.air ? 12.5 : 11.5) * Math.pow(z / 1.6, .3)); }
  private titik(q: Alur, d: number): [number, number, number, number] { const { p, k } = q; let i = 1; while (i < k.length - 1 && k[i] < d) i++; const L = k[i] - k[i - 1] || 1e-6, t = (d - k[i - 1]) / L, dx = p[i * 2] - p[i * 2 - 2], dy = p[i * 2 + 1] - p[i * 2 - 1]; return [p[i * 2 - 2] + dx * t, p[i * 2 - 1] + dy * t, dx / L, dy / L]; }
  /** nama jalan dan kali mengikuti alurnya, huruf demi huruf */
  private sepanjang(c: CanvasRenderingContext2D, K: Kamera, q: Alur, tema: number, teduh: Teduh, samar: number) {
    const z = K.z, fs = this.hurufAlur(q, z), sela = fs * .05; this.gaya(c, q.air ? 'air' : 'gedung', fs); c.letterSpacing = '0px'; const W = [...trNama(q.t)].map(h => c.measureText(h).width + sela), tw = W.reduce((a, b) => a + b, 0), a0 = this.titik(q, q.d - tw / 2 / z), a1 = this.titik(q, q.d + tw / 2 / z), dx = a1[0] - a0[0], dy = a1[1] - a0[1], balik = Math.abs(dx) > Math.abs(dy) * .25 ? dx < 0 : dy > 0, e = balik ? -1 : 1, L: [string, number, number, number][] = [];
    let a = -tw / 2, i = 0, td = 1; for (const h of trNama(q.t)) { const d = q.d + (a + W[i] / 2) * e / z, p = this.titik(q, d - fs * .7 / z), r = this.titik(q, d + fs * .7 / z), [X, Y] = K.kePx((p[0] + r[0]) / 2, (p[1] + r[1]) / 2); L.push([h, X, Y, Math.atan2((r[1] - p[1]) * e, (r[0] - p[0]) * e)]); td = Math.min(td, teduh(X - 5, Y - 6, X + 5, Y + 6)); a += W[i++]; } if (td < .03) return;
    c.globalAlpha = q.a * td * .92 * samar; c.textAlign = 'center'; c.lineWidth = fs * .3; c.strokeStyle = tema === 1 ? q.air ? 'rgba(232,240,246,.85)' : 'rgba(252,249,242,.9)' : q.air ? 'rgba(10,18,20,.6)' : 'rgba(14,16,16,.7)'; c.fillStyle = q.air ? this.tinta('air', tema) : tema === 1 ? '#5a4236' : '#d9cfbd';
    for (const f of [0, 1]) for (const [h, x, y, g] of L) { c.save(); c.translate(x, y); c.rotate(g); f ? c.fillText(h, 0, .5) : c.strokeText(h, 0, .5); c.restore(); }
  }
  /** jembatan seperti di peta topografi: dua kurung mengapit jalan yang melintasi kali */
  private jembatan(c: CanvasRenderingContext2D, x: number, y: number, q: Tulisan, z: number, terang: boolean, a: number) {
    const h = Math.max(4, (q.l / 2 + 1.5) * z), w = Math.max(2.6, 1.7 * z), k = Math.max(1.8, w * .55); c.save(); c.translate(x, y); c.rotate(q.arah * Math.PI / 180); c.globalAlpha = a; const jejak = () => { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(-h - k, s * (w + k)); c.lineTo(-h, s * w); c.lineTo(h, s * w); c.lineTo(h + k, s * (w + k)); } c.stroke(); }; c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = terang ? 'rgba(252,249,242,.85)' : 'rgba(10,14,15,.7)'; jejak(); c.lineWidth = 1.4; c.strokeStyle = terang ? '#3a2f29' : '#f1ece0'; jejak(); c.restore(); c.strokeStyle = terang ? 'rgba(250,246,238,.78)' : 'rgba(12,16,17,.66)';
  }

  // ------------------------------------------------------------ garis yang disiapkan, dan jangkauan meriam
  /** garis bernama yang ditunjuk ke pemain, berdenyut beberapa detik */ denyut: { nama: string; t: number } | null = null; /** garis yang sedang dicontohkan: tandanya tidak digambar di bawah garis contoh */ contoh = ''; /** goresan yang baru lepas: menyala sekali lalu hilang */ lepasan: { p: P2[]; t: number } | null = null; /** jalan yang baru dipilih untuk keluar kota */ rute: { p: P2[]; t: number }[] = [];
  /** barikade tiap garis: [x, y, arah melintang jalan, setengah lebar], hanya di tempat garisnya memotong jalan besar */ private palang = new Map<string, [number, number, number, number][]>();
  private susunPalang(nama: string, p: P2[]) {
    const o: [number, number, number, number][] = []; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], ux = p[i][0] - ax, uy = p[i][1] - ay; for (const r of this.raya) for (let k = 0; k < r.length - 2; k += 2) { const vx = r[k + 2] - r[k], vy = r[k + 3] - r[k + 1], d = ux * vy - uy * vx; if (Math.abs(d) < 1e-6 || Math.abs(d) < .25 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) continue; const t = ((r[k] - ax) * vy - (r[k + 1] - ay) * vx) / d, s = ((r[k] - ax) * uy - (r[k + 1] - ay) * ux) / d; if (t < 0 || t > 1 || s < 0 || s > 1) continue; const x = ax + ux * t, y = ay + uy * t; if (!o.some(q => Math.hypot(q[0] - x, q[1] - y) < 16)) o.push([x, y, Math.atan2(vy, vx) + Math.PI / 2 + (acak(x) - .5) * .3, 5.2 + acak(y) * 2.2]); } }
    this.palang.set(nama, o); return o;
  }
  /** alat yang sedang dipegang pemain: 'tahan' memperlihatkan garis bernama yang masih dipegang, 'tembak' jangkauan meriam */ rencana: '' | 'tahan' | 'tembak' = ''; private aR = { tahan: 0, tembak: 0 };
  private gambarRencana(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, dt: number) {
    const L = s.laga; if (!L) return; for (const k of ['tahan', 'tembak'] as const) this.aR[k] += ((this.rencana === k ? 1 : 0) - this.aR[k]) * (1 - Math.exp(-dt * 8)); const terang = tema === 1, halo = terang ? 'rgba(250,246,238,.85)' : 'rgba(10,14,15,.72)', tinta = terang ? '#2b2521' : '#f1ece0'; c.save(); c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'middle';
    const tulis = (t: string, x: number, y: number, a: number, rata: CanvasTextAlign = 'left') => { c.setLineDash([]); c.letterSpacing = '0px'; c.globalAlpha = a; c.font = '700 16px "Barlow Condensed"'; c.textAlign = rata; c.lineWidth = 4; c.strokeStyle = halo; c.strokeText(tr(t), x, y); c.fillStyle = tinta; c.fillText(tr(t), x, y); };
    if (this.denyut && (this.denyut.t -= dt) <= 0) this.denyut = null; const alur = (p: P2[]) => { c.beginPath(); p.forEach((q, i) => { const [x, y] = K.kePx(q[0], q[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); };
    if (this.lepasan) { const q = this.lepasan; q.t += dt; if (q.t > 1.6) this.lepasan = null; else { const a = Math.sin(Math.PI * Math.min(1, q.t / 1.6)); for (const [w, l] of [[halo, 9], [terang ? '#a11930' : '#ffb4a6', 4.5]] as [string, number][]) { c.globalAlpha = a; c.strokeStyle = w; c.lineWidth = l; alur(q.p); c.stroke(); } } }
    for (const q of this.rute) { q.t += dt; const a = Math.min(1, q.t * 5, (2.6 - q.t) * 2); if (a <= 0) continue; for (const [w, l] of [[halo, 4], [tinta, 1.7]] as [string, number][]) { c.globalAlpha = a * .9; c.strokeStyle = w; c.lineWidth = l; c.setLineDash([7, 6]); alur(q.p); c.stroke(); } c.setLineDash([]); } this.rute = this.rute.filter(q => q.t < 2.6);
    for (const g of L.A.garis) { // garisnya sendiri samar dan tidak rata; barikade hanya berdiri di jalan yang dipotongnya
      const dn = this.denyut?.nama === g.nama ? Math.min(1, this.denyut.t * 2) * (.55 + .45 * Math.sin(this.medan.t * 5)) : 0, at = Math.max(this.aR.tahan, dn); if (at <= .02 || L.X.jatuh[g.nama] !== undefined || g.nama === this.contoh) continue; const a = at * .92, p = g.p.map(q => K.kePx(q[0], q[1])); if (Math.max(...p.map(q => q[1])) < -20 || Math.min(...p.map(q => q[1])) > K.H + 20) continue;
      const B = this.palang.get(g.nama) ?? this.susunPalang(g.nama, g.p), k = Math.max(1, Math.min(2.2, 5.5 / (6 * K.z))), tp: P2[] = [];
      for (const [w, l, v] of [[halo, 4.2, .55], [tinta, 1.3, .62]] as [string, number, number][]) { c.globalAlpha = a * v; c.strokeStyle = w; c.lineWidth = l; alur(g.p); c.stroke(); }
      for (const q of B) { const s: P2 = K.kePx(q[0], q[1]); if (tp.some(z => Math.hypot(z[0] - s[0], z[1] - s[1]) < 15)) continue; tp.push(s); const u = Math.cos(q[2]), v = Math.sin(q[2]), r = q[3] * k * K.z; for (const [w, l] of [[halo, 6], [tinta, 2.8]] as [string, number][]) { c.globalAlpha = a; c.strokeStyle = w; c.lineWidth = l; c.beginPath(); c.moveTo(s[0] - u * r, s[1] - v * r); c.lineTo(s[0] + u * r, s[1] + v * r); for (const e of [-1, 1]) { const X = s[0] + u * r * e, Y = s[1] + v * r * e, h = 3.4 + 1.4 * acak(q[0] + e * 9), m = (acak(q[1] + e * 5) - .5) * 2.4; c.moveTo(X - v * h + u * m, Y + u * h + v * m); c.lineTo(X + v * h, Y - u * h); } c.stroke(); } }
      const kiri = p[0][0] < p[p.length - 1][0] ? p[0] : p[p.length - 1], luang = kiri[0] > 104 && kiri[0] < K.W - 20, x = luang ? kiri[0] - 9 : Math.max(12, kiri[0]); let y = kiri[1]; for (let i = 1; i < p.length; i++) { const [q, r] = p[i - 1][0] < p[i][0] ? [p[i - 1], p[i]] : [p[i], p[i - 1]]; if (x >= q[0] && x <= r[0]) y = q[1] + (r[1] - q[1]) * (x - q[0]) / Math.max(1, r[0] - q[0]); } { const R = this.rintang, y0 = luang ? kiri[1] : y - 15, lb = g.nama.length * 8, tabrak = (Y: number) => { for (let i = 0; i < R.length; i += 3) if (Math.abs(R[i] - (luang ? x - lb / 2 : x + lb / 2)) < lb / 2 + R[i + 2] && Math.abs(R[i + 1] - Y) < 8 + R[i + 2]) return true; return false; }, Y = [y0, y0 - 14, y0 + 30, y0 - 30].find(q => !tabrak(q)) ?? y0; tulis(g.nama, x, Y, a, luang ? 'right' : 'left'); }
    }
    if (this.aR.tembak > .02) for (const { d, ada } of L.daftarDukungan(s.pemain)) { if (!ada || !d.jangkau) continue; const [x, y] = K.kePx(d.di[0], d.di[1]), r = d.jangkau * K.z, a = this.aR.tembak * .9; c.globalAlpha = a; for (const [w, l] of [[halo, 4.5], [tinta, 1.8]] as [string, number][]) { c.strokeStyle = w; c.lineWidth = l; c.setLineDash([9, 7]); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(x, y, 4, 0, 7); c.stroke(); } if (x > -40 && y > -20 && x < K.W + 40 && y < K.H + 20) { const kn = x > K.W * .6; tulis(d.nama, x + (kn ? -10 : 10), y, a, kn ? 'right' : 'left'); } }
    c.restore();
  }

  // ------------------------------------------------------------ gerbang
  /** Satuan yang terputus dilingkari putus-putus: kantongnya terlalu kecil untuk dibaca dari warna tanahnya. */
  kepung(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, r: number, di: (u: Sim['U'][0]) => P2) {
    c.save(); for (const u of s.U) { if (!s.apakahTerkepung(u)) continue; const [x, y] = K.kePx(...di(u)); if (x < -r || y < -r || x > K.W + r || y > K.H + r) continue; const R = r + 5; c.setLineDash([R * .42, R * .3]); c.lineDashOffset = -this.medan.t * 5; for (const [w, l] of [[tema === 1 ? 'rgba(250,246,238,.9)' : 'rgba(10,14,15,.8)', 4.6], [s.kawan(u.nat, s.pemain) ? tema === 1 ? '#a11930' : '#ffb4a6' : tema === 1 ? '#2b2521' : '#f1ece0', 2]] as [string, number][]) { c.strokeStyle = w; c.lineWidth = l; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); } } c.restore();
  }
  private rintang: number[] = []; private aG = 0; /** satuan sedang ditarik atau dipilih: gerbang yang bisa dipakai menyala */ sorot = false;
  /** Tanda jalan di tepi peta: dua sudut panah di atas aspal, dan tulisan arahnya. Yang tidak bisa dilewati satuan hanya tulisan samar. */
  private gerbang(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, dt: number, teduh: Teduh, isi: Kotak[]) {
    const terang = tema === 1; this.aG += ((this.sorot ? 1 : 0) - this.aG) * (1 - Math.exp(-dt * 6)); const L = s.laga?.gerbang.filter(q => !q.masukSaja && s.kawan(q.nat, s.pemain)) ?? [], semua: Pintu[] = this.G.map(q => ({ ...q, pakai: false }));
    for (const g of L) { const q = semua.find(p => p.t === g.nama) ?? semua.filter(p => Math.hypot(p.x - g.x, p.y - g.y) < 70)[0]; if (q) q.pakai = true; else { const d = [g.x, (this.D?.km[0] ?? 1e4) - g.x, g.y, (this.D?.km[1] ?? 1e4) - g.y], i = d.indexOf(Math.min(...d)); semua.push({ t: g.nama, x: g.x, y: g.y, ux: [-1, 1, 0, 0][i], uy: [0, 0, -1, 1][i], pakai: true }); } }
    c.save(); c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const q of semua) {
      const [x, y] = K.kePx(q.x, q.y); if (x < -90 || y < -60 || x > K.W + 90 || y > K.H + 60 || (!q.pakai && K.z < 1.1)) continue; const n = q.pakai ? 1 : 0, w = 5 + n * 1.5, fs = q.pakai ? 14.5 : 12, t = q.t.replace(/ lewat .*/, ''); c.font = `600 ${fs}px "Barlow Condensed"`; const tw = c.measureText(tr(t)).width / 2; let gx = 0, gy = 0, X = 0, Y = 0, td = 0;
      // di tepi peta sering ada tombol: tandanya mundur menyusuri jalannya sampai ke tempat yang lapang
      for (let m = 9; m < 190 && td < .9; m += 12) { const p = this.keJalan(q.x - q.ux * m / K.z, q.y - q.uy * m / K.z, 16) ?? [q.x - q.ux * m / K.z, q.y - q.uy * m / K.z]; [gx, gy] = K.kePx(p[0], p[1]); td = 0; for (const [a, b] of q.ux ? [[20 + tw, -14], [20 + tw, 14]] : [[0, -27], [tw + 14, -4], [-tw - 14, -4]]) { const x0 = Math.max(tw + 8, Math.min(K.W - tw - 8, gx + a)), y0 = gy + b; let v = teduh(Math.min(x0 - tw, gx - 8), Math.min(y0 - 9, gy - 14), Math.max(x0 + tw, gx + 8), Math.max(y0 + 9, gy + 6)); const R = this.rintang; for (let i = 0; i < R.length; i += 3) if (Math.abs(R[i] - x0) < tw + R[i + 2] && Math.abs(R[i + 1] - y0) < 8 + R[i + 2]) v = Math.min(v, .5); if (v > td + .01) { td = v; X = x0; Y = y0; } if (td > .9) break; } } if (td < .03 || gx < -20 || gy < -20 || gx > K.W + 20 || gy > K.H + 20) continue; const a = td * (q.pakai ? .82 + .18 * this.aG : .55);
      c.globalAlpha = a; const panah = (o: number) => { const px = gx - q.ux * o, py = gy - q.uy * o; c.beginPath(); c.moveTo(px - q.ux * w * .8 - q.uy * w, py - q.uy * w * .8 - q.ux * w); c.lineTo(px, py); c.lineTo(px - q.ux * w * .8 + q.uy * w, py - q.uy * w * .8 + q.ux * w); c.stroke(); };
      if (q.pakai) { const tinta = terang ? '#2b2521' : '#f1ece0'; for (const o of [0, 7.5]) { c.lineWidth = 5; c.strokeStyle = terang ? 'rgba(252,249,242,.9)' : 'rgba(10,14,15,.75)'; panah(o); } for (const o of [0, 7.5]) { c.lineWidth = 2.2; c.strokeStyle = tinta; c.globalAlpha = a * (this.aG > .1 ? 1 - .45 * this.aG * (.5 + .5 * Math.sin(this.medan.t * 5 + o * .4)) : o ? .7 : 1); panah(o); } c.globalAlpha = a; }
      if (K.z < .55) c.globalAlpha = a * (1 - this.aR.tahan); /* dari jauh nama garis yang disiapkan lewat tepat di sini */ c.textAlign = 'center'; c.lineWidth = 3.6; c.strokeStyle = terang ? 'rgba(250,246,238,.85)' : 'rgba(10,14,15,.72)'; c.strokeText(tr(t), X, Y); c.fillStyle = terang ? '#2b2521' : '#efe9db'; c.fillText(tr(t), X, Y); isi.push([X - tw - 4, Y - 11, X + tw + 4, Y + 11]);
    }
    c.restore();
  }
}

// ---------------------------------------------------------------- api, asap, kapal, peluru, pesawat
interface Api { x: number; y: number; t: number; d: number; r: number; s: number }
interface Hangus { x: number; y: number; t: number; r: number; s: number }
interface Peluru { a: P2; b: P2; t: number; d: number; r: number; kapal: boolean; bakar: boolean }
interface Pesawat { a: P2; u: P2; t: number; d: number; L: number; bom: number; w: string; r: number; b: P2 }
interface Kapal { x: number; y: number; a: number; t: number; tembak: number }
/** arah asap: angin barat laut permulaan musim hujan */
const ANGIN: P2 = [.86, .51];
const HANGUS = 70;

/** Yang bergerak di atas kota. Semua koordinat satuan peta; umur dihitung dari detik layar. */
export class MedanKota {
  t = 0; hemat = 1; /** api juga menyala sendiri di garis yang sengit */ sepanjangGaris = true; private D: Dunia | null = null; private api: Api[] = []; private bekas: Hangus[] = []; private peluru: Peluru[] = []; private pesawat: Pesawat[] = []; private kapal: Kapal[] = []; private kapalDari = ''; private nyala = 0; private benih = 1; private gumpal: HTMLCanvasElement[] = []; private noda: HTMLCanvasElement[] = []; private bara: HTMLCanvasElement | null = null;
  pasang(D: Dunia | null) { this.D = D; this.kosongkan(); if (D && !this.gumpal.length && typeof document !== 'undefined') this.siapkan(); }
  kosongkan() { this.api = []; this.bekas = []; this.peluru = []; this.pesawat = []; this.kapal = []; this.kapalDari = ''; this.nyala = 0; }
  /** gumpalan asap dan noda hangus dari bulatan-bulatan yang bertumpuk: tepinya bergelombang, bukan lingkaran pudar */
  private siapkan() {
    const buat = (n: number, f: (c: CanvasRenderingContext2D, r: (k: number) => number) => void) => Array.from({ length: n }, (_, i) => { const v = document.createElement('canvas'); v.width = v.height = 64; const c = v.getContext('2d')!; f(c, k => acak(i * 57 + k)); return v; }), bulat = (c: CanvasRenderingContext2D, x: number, y: number, r: number, w: string, a: number) => { const g = c.createRadialGradient(x, y, r * .15, x, y, r); g.addColorStop(0, `rgba(${w},${a})`); g.addColorStop(.6, `rgba(${w},${a * .62})`); g.addColorStop(1, `rgba(${w},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const asap = (dasar: string, a: number, sisi: string, b: number) => buat(4, (c, r) => { for (let i = 0; i < 9; i++) { const g = r(i) * 6.283, d = 4 + r(i + 20) * 13; bulat(c, 32 + Math.cos(g) * d, 32 + Math.sin(g) * d, 9 + r(i + 40) * 7, dasar, a); } for (let i = 0; i < 5; i++) { const a = 3.6 + r(i + 60) * 1.6, d = 5 + r(i + 70) * 9; bulat(c, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 6 + r(i + 80) * 5, sisi, b); } }); this.gumpal = [...asap('104,99,95', .40, '204,196,186', .30), ...asap('62,56,53', .42, '140,130,122', .22)]; // di tema gelap asapnya terang, di Atlas jelaga
    this.noda = buat(3, (c, r) => { for (let i = 0; i < 12; i++) { const a = r(i) * 6.283, d = r(i + 20) * 17; bulat(c, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 6 + r(i + 40) * 8, '20,17,15', .36); } });
    this.bara = buat(1, c => { bulat(c, 32, 32, 30, '226,92,34', .55); bulat(c, 32, 32, 15, '255,170,84', .9); bulat(c, 32, 32, 6, '255,240,196', 1); })[0];
  }
  /** kebakaran di tempat ini, bila memang ada yang bisa terbakar */
  bakar(x: number, y: number, r = 1, paksa = false) {
    const D = this.D; if (!D) return; const i = Math.min(D.gh - 1, Math.max(0, Math.floor(y / 10))) * D.gw + Math.min(D.gw - 1, Math.max(0, Math.floor(x / 10))), padat = D.lapis?.bangunan?.[i] ?? 0; if (!D.walk[i] || (padat < 40 && D.hutan[i] < 30 && !paksa)) return;
    if (!this.hemat || this.api.length >= 3 + 11 * this.hemat || this.api.some(q => Math.hypot(q.x - x, q.y - y) < 13)) return; const s = this.benih++; this.api.push({ x, y, t: 0, d: 18 + 20 * acak(s), r: r * (.75 + .5 * acak(s + 3)) * (padat > 150 ? 1.15 : .9), s });
  }
  langkah(s: Sim, dt: number, efek: Efek) {
    this.t += dt; for (const l of [this.api, this.bekas, this.peluru, this.pesawat]) for (const q of l) q.t += dt;
    for (const q of this.api) if (q.t >= q.d) this.bekas.push({ x: q.x, y: q.y, t: 0, r: q.r, s: q.s }); this.api = this.api.filter(q => q.t < q.d); this.bekas = this.bekas.filter(q => q.t < HANGUS); if (this.bekas.length > 36) this.bekas.shift();
    // api menyala di sepanjang garis yang sedang sengit saja
    if (this.sepanjangGaris && (this.nyala -= dt) <= 0 && s.M.nFront && dt > 0) { this.nyala = .45; for (let k = 0; k < 6; k++) { const i = s.M.front[Math.floor(Math.random() * s.M.nFront)]; if (s.M.panas[i] < .2 || Math.random() > s.M.panas[i]) continue; this.bakar((i % s.D.gw + Math.random()) * 10, (((i / s.D.gw) | 0) + Math.random()) * 10); break; } }
    for (const q of this.peluru) if (q.t >= q.d && q.t - dt < q.d) { efek.ledak(q.b[0], q.b[1], q.kapal ? 1.15 : .8); if (q.bakar) this.bakar(q.b[0], q.b[1], q.kapal ? 1.25 : 1); } this.peluru = this.peluru.filter(q => q.t < q.d);
    for (const q of this.pesawat) { const j = q.t / q.d * q.L; while (q.bom < 3 && j > q.L * .5 + (q.bom - 1) * q.r * .55) { const x = q.b[0] + q.u[0] * (q.bom - 1) * q.r * .5 + (Math.random() - .5) * 8, y = q.b[1] + q.u[1] * (q.bom - 1) * q.r * .5 + (Math.random() - .5) * 8; efek.ledak(x, y, 1.05); this.bakar(x, y, 1.2); q.bom++; } } this.pesawat = this.pesawat.filter(q => q.t < q.d);
    this.susunKapal(s); for (const q of this.kapal) { q.t += dt; q.tembak = Math.max(0, q.tembak - dt * 1.6); }
  }
  /** kapal yang memberi tembakan bantuan berlabuh di lepas pantai selama masih bertugas */
  private susunKapal(s: Sim) {
    const d = s.laga?.A.dukungan?.find((q: Dukungan) => q.jenis === 'kapal'), k = d ? `${d.id}${d.di}` : ''; if (k === this.kapalDari) return; this.kapalDari = k; this.kapal = []; if (!d) return; const D = s.D, air = (x: number, y: number) => { for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const X = Math.floor(x / 10) + p, Y = Math.floor(y / 10) + q; if (X < 0 || Y < 0 || X >= D.gw || Y >= D.gh || D.jenis[Y * D.gw + X]) return false; } return true; };
    for (const [ox, oy] of [[-40, -28], [14, -46], [66, -22], [120, -44], [-96, -46], [180, -30], [30, -64], [-150, -60]] as P2[]) { const x = d.di[0] + ox, y = Math.max(26, d.di[1] + oy); if (this.kapal.length < 3 && air(x, y) && !this.kapal.some(q => Math.hypot(q.x - x, q.y - y) < 34)) this.kapal.push({ x, y, a: .1 + (this.kapal.length - 1) * .13, t: this.kapal.length * 2, tembak: 0 }); }
  }
  /** satu kejadian tembakan bantuan dari mesin: salvo kapal, baterai, atau serangan udara */
  tembakan(e: Extract<KejadianLaga, { t: 'tembak' }>) {
    if (e.jenis === 'udara') { const a = Math.atan2(e.y - e.dari[1], e.x - e.dari[0]) + (acak(this.benih++) - .5) * .5, u: P2 = [Math.cos(a), Math.sin(a)], L = 620, w = NEGARA[e.nat].aksen; for (let i = 0; i < 3; i++) { const o = (i - 1) * 15, b: P2 = [e.x - u[1] * o, e.y + u[0] * o]; this.pesawat.push({ a: [b[0] - u[0] * L / 2, b[1] - u[1] * L / 2], u, t: -i * .28, d: 3.5, L, bom: 0, w, r: e.r, b }); } return; }
    const kapal = e.jenis === 'kapal', n = kapal ? 9 : 6; for (let i = 0; i < n; i++) { const w = i * 2.4 + this.benih, r = e.r * .8 * Math.sqrt((i + .4) / n), k = kapal && this.kapal.length ? this.kapal[i % this.kapal.length] : null, a: P2 = k ? [k.x, k.y] : [e.dari[0], e.dari[1]], b: P2 = [e.x + Math.cos(w) * r, e.y + Math.sin(w) * r]; this.peluru.push({ a, b, t: -.12 - Math.floor(i / 3) * .85 - (i % 3) * .13, d: .75 + Math.min(1.1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 700), r: kapal ? 1 : .75, kapal, bakar: i % 3 === 0 }); } this.benih += 3;
  }
  /** noda hangus, api, dan asapnya: di bawah pasukan */
  gambarBawah(c: CanvasRenderingContext2D, K: Kamera, tema: number) {
    const z = K.z, W = K.W, H = K.H, u = Math.max(.62, Math.min(1.5, z * .62 + .2)), alfa = tema === 1 ? .82 : 1; if (!this.gumpal.length) return;
    for (const q of this.bekas) { const [x, y] = K.kePx(q.x, q.y), r = 7.5 * q.r * z + 3; if (x < -r || y < -r || x > W + r || y > H + r) continue; c.globalAlpha = Math.min(1, (HANGUS - q.t) / 22) * (tema === 1 ? .55 : .62); c.drawImage(this.noda[q.s % 3], x - r, y - r, r * 2, r * 2); }
    for (const q of this.api) { const [x, y] = K.kePx(q.x, q.y); if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue; const naik = Math.min(1, q.t / 2.2), r = (7.5 * q.r * z + 3) * naik; c.globalAlpha = naik * .6; c.drawImage(this.noda[q.s % 3], x - r, y - r, r * 2, r * 2); }
    c.globalCompositeOperation = tema === 1 ? 'source-over' : 'lighter'; for (const q of this.api) { const [x, y] = K.kePx(q.x, q.y); if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue; const a = Math.min(1, q.t / 1.2, (q.d - q.t) / 5); for (let i = 0; i < 3; i++) { const g = acak(q.s + i * 5) * 6.283, d = i ? 3.6 * u * q.r : 0, f = .7 + .3 * Math.sin(this.t * (7 + i * 2.3) + q.s * 1.7 + i), r = (i ? 4.4 : 6.6) * u * q.r * (.85 + .15 * f); c.globalAlpha = a * f * (i ? .8 : .95); c.drawImage(this.bara!, x + Math.cos(g) * d - r, y + Math.sin(g) * d - r, r * 2, r * 2); } } c.globalCompositeOperation = 'source-over';
    const n = this.hemat < .6 ? 5 : 8; for (const q of this.api) {
      const [x, y] = K.kePx(q.x, q.y), P = 5.6, kuat = Math.min(1, q.t / 3, (q.d - q.t + 1) / 6) * alfa, jauh = (34 + 34 * z) * q.r; if (kuat <= 0 || x < -jauh || y < -jauh || x > W + jauh * .4 || y > H + jauh * .4) continue;
      for (let i = 0; i < n; i++) { const p = ((q.t / P + i / n) % 1), k = Math.floor(q.t / P + i / n), j = (acak(q.s * 3 + i + k * 7) - .5), d = jauh * p * (1 + j * .24), l = Math.sin(p * 3.4 + q.s) * 4 * u + j * 9 * p * u, X = x + ANGIN[0] * d - ANGIN[1] * l, Y = y + ANGIN[1] * d * .35 - p * jauh * .42 + ANGIN[0] * l, r = (4.6 + 17 * Math.pow(p, .8)) * u * q.r; c.globalAlpha = kuat * Math.min(1, p * 7) * Math.pow(1 - p, 1.05) * .86; c.drawImage(this.gumpal[(q.s + i) % 4 + (tema === 1 ? 4 : 0)], X - r, Y - r, r * 2, r * 2); }
    }
    for (const q of this.kapal) this.lukisKapal(c, K, q, tema); c.globalAlpha = 1;
  }
  /** peluru dan pesawat: di atas pasukan */
  gambarAtas(c: CanvasRenderingContext2D, K: Kamera, tema: number) {
    const z = K.z, u = Math.max(.8, Math.min(1.5, z * .5 + .45)); c.lineCap = 'round';
    for (const q of this.peluru) { if (q.t < 0) continue; const p = q.t / q.d, A = K.kePx(...q.a), B = K.kePx(...q.b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), e = Math.max(0, p - Math.min(.12, 26 * u / Math.max(1, L))), tinggi = Math.min(90, L * .2), di = (v: number): P2 => [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v - Math.sin(v * Math.PI) * tinggi], [x0, y0] = di(e), [x1, y1] = di(p); if (Math.max(x0, x1) < -20 || Math.min(x0, x1) > K.W + 20 || Math.max(y0, y1) < -20 || Math.min(y0, y1) > K.H + 20) continue; const w = (1.1 + Math.sin(p * Math.PI) * 1.1) * q.r * u; for (const [t, wa, al, k] of [[1, tema === 1 ? '#8a5a40' : '#e0b98a', .38, 0], [1.5, tema === 1 ? '#5a3426' : '#ffd79a', .7, .5], [2, tema === 1 ? '#2c1a14' : '#fff6e0', 1, .82]] as [number, string, number, number][]) { c.globalAlpha = al; c.strokeStyle = wa; c.lineWidth = w * t; c.beginPath(); c.moveTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); c.lineTo(x1, y1); c.stroke(); } } // ekor menipis, kepala terang
    for (const q of this.pesawat) { if (q.t < 0) continue; const p = q.t / q.d, [x, y] = K.kePx(q.a[0] + q.u[0] * q.L * p, q.a[1] + q.u[1] * q.L * p); if (x < -60 || y < -60 || x > K.W + 60 || y > K.H + 60) continue; const g = Math.atan2(q.u[1], q.u[0]), k = u; c.globalAlpha = Math.min(1, p * 9, (1 - p) * 9); for (const [o, w] of [[1, 'rgba(8,10,10,.34)'], [0, tema === 1 ? '#3c4038' : q.w]] as [number, string][]) { c.save(); c.translate(x + o * 9 * k, y + o * 14 * k); c.rotate(g); c.scale(k, k); c.fillStyle = w; pemburu(c); if (!o) { c.strokeStyle = 'rgba(10,14,15,.75)'; c.lineWidth = .8; c.stroke(); c.globalAlpha *= .4; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(11.6, 0, .8, 4.8, 0, 0, 7); c.fill(); } c.restore(); c.globalAlpha = Math.min(1, p * 9, (1 - p) * 9); } }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }
  /** kapal perusak dilihat dari atas: lambung ramping, bangunan tengah, dua cerobong, meriam di haluan dan buritan */
  private lukisKapal(c: CanvasRenderingContext2D, K: Kamera, q: Kapal, tema: number) {
    const [x, y] = K.kePx(q.x + Math.sin(q.t * .05) * 3, q.y + Math.cos(q.t * .07) * 1.2), l = Math.max(9, 6 * K.z + 5); if (x < -40 || y < -40 || x > K.W + 40 || y > K.H + 40) return; const terang = tema === 1, badan = terang ? '#5d6a70' : '#a9b5b6', gelap = terang ? '#2f3a40' : '#4a5759';
    c.save(); c.translate(x, y); c.rotate(q.a); c.globalAlpha = 1; c.beginPath(); c.moveTo(l, 0); c.quadraticCurveTo(l * .55, -l * .135, 0, -l * .135); c.lineTo(-l * .82, -l * .115); c.quadraticCurveTo(-l, -l * .09, -l, 0); c.quadraticCurveTo(-l, l * .09, -l * .82, l * .115); c.lineTo(0, l * .135); c.quadraticCurveTo(l * .55, l * .135, l, 0); c.closePath(); c.lineWidth = 2.6; c.strokeStyle = terang ? 'rgba(255,255,255,.75)' : 'rgba(6,14,17,.55)'; c.stroke(); c.fillStyle = badan; c.fill();
    c.fillStyle = gelap; c.fillRect(l * .1, -l * .075, l * .2, l * .15); c.fillRect(-l * .16, -l * .05, l * .13, l * .1); c.fillRect(-l * .42, -l * .05, l * .13, l * .1); for (const g of [.62, .44, -.62, -.8]) { c.beginPath(); c.arc(l * g, 0, l * .055, 0, 7); c.fill(); c.fillRect(l * g - l * .012, 0, l * .024, l * .16); }
    if (q.tembak > 0) { c.globalAlpha = q.tembak; c.fillStyle = terang ? '#fff1c9' : '#ffdf9e'; for (const g of [.62, -.62]) { c.beginPath(); c.moveTo(l * g - 2, l * .16); c.lineTo(l * g, l * .16 + 8 * q.tembak); c.lineTo(l * g + 2, l * .16); c.fill(); c.beginPath(); c.arc(l * g, l * .18, 3 * q.tembak + 1, 0, 7); c.fill(); } } c.restore();
  }
  /** kilat di laras kapal ketika salvonya berangkat */
  kilatKapal() { for (const p of this.peluru) if (p.kapal && p.t >= 0 && p.t < .06) for (const q of this.kapal) if (q.x === p.a[0] && q.y === p.a[1]) q.tembak = 1; }
}
/** pesawat tempur bersayap elips, hidung ke kanan */
function pemburu(c: CanvasRenderingContext2D) { c.beginPath(); c.moveTo(11, -1.3); c.quadraticCurveTo(7, -2.2, 4.4, -2); c.quadraticCurveTo(4.6, -9.6, 1.6, -13.2); c.quadraticCurveTo(-1.2, -11.6, -1.6, -1.9); c.lineTo(-7.4, -1.1); c.quadraticCurveTo(-7.6, -4.4, -9.4, -5); c.quadraticCurveTo(-10.6, -4, -10.4, 0); c.quadraticCurveTo(-10.6, 4, -9.4, 5); c.quadraticCurveTo(-7.6, 4.4, -7.4, 1.1); c.lineTo(-1.6, 1.9); c.quadraticCurveTo(-1.2, 11.6, 1.6, 13.2); c.quadraticCurveTo(4.6, 9.6, 4.4, 2); c.quadraticCurveTo(7, 2.2, 11, 1.3); c.closePath(); c.fill(); }

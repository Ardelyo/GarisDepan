/**
 * Rincian pasukan di sekitar papan nomor korps. Dekat: tiap korps terurai menjadi divisi yang mengisi sektornya sendiri, meriam di belakangnya,
 * dan garis sektor yang ia jaga. Saat berjalan, divisinya melipat jadi kolom yang mengikuti jejak korps. Murni tampilan, tidak mengubah simulasi.
 */
import { T } from '../sim/negara';
import { ISI, type Korps, type Sim } from '../sim/sim';
import type { Niat } from '../sim/sadar';
import type { Kamera } from './kamera';
import { AtlasPion, PUTAR, warnaDivisi, type JenisRinci } from './pion';
import { lukisTanda, lukisTerkepung } from './tanda';
import { baruMendarat } from './pulau';

type P2 = [number, number];
interface Rinci {
  /** titik km yang baru dilalui korps, terbaru di depan */ jejak: number[]; /** divisi: x, y, arah (rad) */ p: number[]; /** meriam: x, y, arah, tampak */ m: number[];
  /** 0 = berbaris di garis, 1 = kolom */ kolom: number; niat: Niat; an: number; hidup: boolean;
  /** tempat divisi di garis yang terakhir dihitung, relatif ke korps (x, y, sampai ke tepi), bingkai hitungnya, dan zoom saat itu */ g: number[]; gb: number; gz: number;
  /** tempat meriam di garis (x, y, ada) */ gm: number[]; /** geseran supaya tidak bertumpuk, km: divisi lalu dua meriam */ o: number[]; /** urutan divisi dibalik karena korps berbalik arah */ balik: boolean;
  /** jarak papan nomor ke belakang korpsnya, km, dan jarak yang dituju */ mundur: number; mau: number;
  /** memegang garis: menyala seketika, padam baru sesudah 3 detik tanpa beban, karena simulasi membolak-balik korps lapis kedua */ jaga: boolean; sepi: number;
  /** tempat korps di bingkai lalu dan sejauh apa ia baru bergerak, km; sasaran tiap divisi dan meriam di bingkai lalu */ lx: number; ly: number; v: number; t: number[];
  /** bingkai terakhir divisinya diperbarui, dan tampak sejak saat itu */ lihat: number; muncul: number;
  /** garis sektor: titik depan tiap divisi, tampak, menyala, dan lama tidak lengkap */ f: number[]; garis: number; nyala: boolean; renggang: number;
  /** nomor arah sprite terakhir tiap divisi lalu meriam */ n: number[]; /** 0 = segar, 1 = lelah */ lelah: number; capek: boolean; /** tampak tiap divisi menurut sisa kekuatan */ isi: number[];
  /** tanda niat dan tanda terkepung: pojok yang dipilih, tempat tampil, tampak */ s: Sudut; ak: number; q: Sudut;
}
interface Sudut { j: number; x: number; y: number; baru: boolean }
/** satu papan nomor yang tergambar di bingkai ini; k = jarak pojok dalam jari-jari */
export interface Papan { u: Korps; x: number; y: number; a: number; k: number }
const JARAK_JEJAK = 5, TITIK_JEJAK = 28, SUDUT: P2[] = [[1, -1], [-1, -1], [1, 1], [-1, 1]];
/** divisi terjauh dari korpsnya yang masih wajar, km (dipakai tes) */
export const JAUH = 60;
/** divisi per korps; di peta kota: kompi per batalion, atau peleton tank per skuadron */
export const jumlahDivisi = (u: Korps) => T.skala?.bawah === 'batalion' && !T.laga ? u.tipe === 'arm' ? 2 : Math.max(1, Math.min(4, Math.round(u.men0 / ISI.inf.men * 3))) : T.laga ? u.tipe === 'arm' || u.men0 < ISI.inf.men * .8 ? 3 : 4 : u.tipe === 'arm' ? 2 : 3;
const selisih = (a: number, b: number) => { const d = a - b; return d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; };
const S3 = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export class Satuan {
  /** titik jalan terdekat di peta kota: barisan digambar di atas aspalnya */ jalan: ((x: number, y: number) => P2 | null) | null = null;
  private m = new Map<number, Rinci>(); private t = 0; private bingkai = 0; private warna = new Map<number, string>();
  /** korps terpilih: divisinya ditandai */ pilih: number[] = []; tema = 0; /** perangkat kewalahan: meriam dan gigi parit dilepas dulu */ hemat = false; private aHemat = 0;
  constructor(private atlas = new AtlasPion()) {}
  bersih() { this.m.clear(); }
  /** warna pihak berubah: gambarnya dibuat ulang, tempatnya tidak */ gantiWarna() { this.warna.clear(); this.atlas.bersih(); }
  /** teater berganti: nomor negara yang sama kini berwarna lain */ gantiPeta() { this.m.clear(); this.warna.clear(); this.atlas.bersih(); }
  /** seberapa terurai pada zoom z (px per km): 0 = hanya pion, 1 = divisi penuh dan pion menjadi papan nomor */
  static urai(z: number) { return S3((z - 1.08) / .44); }
  /** lebar kotak divisi, piksel */
  static lebar(z: number) { return T.laga ? Math.max(9, Math.min(17, 3.4 + z * 5.4)) : Math.max(11, Math.min(21, z * 13)); }
  /** papan nomor digeser sejauh ini (km, negatif = ke belakang) supaya berdiri di belakang barisan divisinya */
  mundur(u: Korps) { const r = this.m.get(u.id); return r ? r.mundur * (1 - r.kolom) : 0; }
  rincian(u: Korps) { return this.m.get(u.id); }
  private tinta(nat: number) { const k = nat * 4 + this.tema; let w = this.warna.get(k); if (!w) this.warna.set(k, w = `rgb(${warnaDivisi(nat, this.tema).isi})`); return w; }

  langkah(s: Sim, dt: number, pos: (u: Korps) => P2) {
    this.t += dt; this.bingkai++; this.aHemat = Math.max(0, Math.min(1, this.aHemat + (this.hemat ? dt : -dt) * 2)); for (const r of this.m.values()) r.hidup = false;
    for (const u of s.U) {
      const [x, y] = pos(u); let r = this.m.get(u.id); const n = jumlahDivisi(u);
      if (!r) { const sudut = (j: number): Sudut => ({ j, x: 0, y: 0, baru: true }), nol = (k: number) => new Array<number>(k).fill(0); r = { jejak: [x, y], p: nol(n * 3), m: nol(8), kolom: 0, niat: 'tahan', an: 0, hidup: true, g: [], gb: -99, gz: 0, gm: nol(6), o: nol(n * 2 + 4), balik: false, mundur: 0, mau: 0, jaga: u.beban > 0, sepi: 0, lx: x, ly: y, v: 0, t: nol(n * 2 + 4), lihat: -99, muncul: 0, f: nol(n * 2), garis: 0, nyala: false, renggang: 0, n: nol(n + 2), lelah: u.org < .3 ? 1 : 0, capek: u.org < .3, isi: nol(n), s: sudut(0), ak: 0, q: sudut(1) }; this.m.set(u.id, r); } r.hidup = true;
      const j = r.jejak, [jx, jy] = this.jalan?.(x, y) ?? [x, y], lompat = Math.hypot(jx - j[0], jy - j[1]); if (lompat > 200) { j.length = 0; j.push(x, y); r.lihat = -99; } else if (lompat > JARAK_JEJAK) { j.unshift(jx, jy); if (j.length > TITIK_JEJAK) j.length = TITIK_JEJAK; }
      const jalan = !!u.jalur || u.keadaan === 'laut' || u.keadaan === 'mundur' && Math.hypot(u.tx - u.x, u.ty - u.y) > 20; r.kolom += ((jalan ? 1 : 0) - r.kolom) * (1 - Math.exp(-dt * 2.4));
      const niat = u.sadar?.niat ?? 'tahan', tampil = u.nat === s.pemain || niat === 'terobos'; if (niat !== 'tahan' && tampil && (niat === r.niat || r.an <= 0)) { r.niat = niat; r.an = Math.min(1, r.an + dt * 3); } else r.an = Math.max(0, r.an - dt * 4);
      r.v = Math.min(40, Math.hypot(x - r.lx, y - r.ly)); r.lx = x; r.ly = y;
      if (u.beban > 0 || u.keadaan === 'serang') { r.jaga = true; r.sepi = 0; } else if ((r.sepi += dt) > 3 || r.kolom > .5) r.jaga = false;
      r.mundur += (r.mau - r.mundur) * (1 - Math.exp(-dt * 2.2));
      r.ak = Math.max(0, Math.min(1, r.ak + (s.apakahTerkepung(u) && !(s.pulau && (s.berlayar(u) || baruMendarat(s, u))) ? dt : -dt) * 3));
      r.capek = u.org < (r.capek ? .37 : .3); r.lelah = Math.max(0, Math.min(1, r.lelah + (r.capek ? dt : -dt) * 2.5));
    }
    for (const [i, r] of this.m) if (!r.hidup) this.m.delete(i);
  }
  /** korps menjejak pantai: jejak pelayarannya bukan jalan barisan, dan divisinya dipasang di pantai */
  mendarat(u: Korps, x: number, y: number) { const r = this.m.get(u.id); if (r) { r.jejak.length = 0; r.jejak.push(x, y); r.lihat = -99; } }

  /** Setengah lebar sektor ke kiri dan kanan arah hadap, km: sampai tengah jarak ke korps kawan di sebelahnya. */
  private sektor(s: Sim, u: Korps, uu: Korps[]): P2 {
    let ki = 22, ka = 22; for (const v of uu) {
      if (v === u || !(v.beban > 0) || v.keadaan === 'laut' || v.hx * u.hx + v.hy * u.hy < .2) continue; const dx = v.x - u.x, dy = v.y - u.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60 || Math.abs(dx * u.hx + dy * u.hy) > 40 || !s.kawan(u.nat, v.nat)) continue;
      const l = dy * u.hx - dx * u.hy; if (l > 3) ka = Math.min(ka, l / 2); else if (l < -3) ki = Math.min(ki, -l / 2);
    } return [Math.max(7, ki), Math.max(7, ka)];
  }
  /** Tempat satu divisi di garis, relatif ke korps: bergeser `o` km ke samping, lalu maju sampai kotaknya hampir menyentuh tepi tanah kawan. */
  private diGaris(s: Sim, u: Korps, x: number, y: number, o: number, jarak: number, badan: number): [number, number, boolean, number] {
    const { hx, hy, nat } = u; let bx = -hy * o, by = hx * o; if (!s.own(x + bx, y + by, nat)) { bx *= .4; by *= .4; if (!s.own(x + bx, y + by, nat)) return [0, 0, false, 0]; }
    let d = 0; while (d < 44 && s.own(x + bx + hx * (d + 4), y + by + hy * (d + 4), nat)) d += 4; const sampai = d < 44; d = sampai ? Math.max(-14, d - jarak) : 12;
    // tepi menyerong bisa lebih dekat daripada yang terukur lurus ke depan: mundur sampai seluruh kotaknya di tanah kawan
    for (let q = 0; q < 4; q++) { const X = x + bx + hx * d, Y = y + by + hy * d; if (s.own(X + hx * badan, Y + hy * badan, nat) && s.own(X - hy * badan, Y + hx * badan, nat) && s.own(X + hy * badan, Y - hx * badan, nat)) break; d -= 5; }
    while (d < 0 && !s.own(x + bx + hx * d, y + by + hy * d, nat)) d = Math.min(0, d + 3); /* pijakan sempit di pantai: jangan mundur ke laut */ return [bx + hx * d, by + hy * d, sampai, d];
  }
  /** Titik dan arah pada jejak, sejauh `jauh` km di belakang korps. Jejak yang lebih pendek dari kolomnya diteruskan lurus selama masih tanah kawan; jejak pelayaran bukan jalan barisan. */
  private diJejak(s: Sim, u: Korps, r: Rinci, x: number, y: number, hadap: number, jauh: number): [number, number, number] {
    let px = x, py = y, sisa = jauh, a = hadap; const j = r.jejak; for (let i = 0; i < j.length; i += 2) { const L = Math.hypot(j[i] - px, j[i + 1] - py); if (L > .5) a = Math.atan2(py - j[i + 1], px - j[i]); if (L >= sisa && L > 0) { const X = px + (j[i] - px) * sisa / L, Y = py + (j[i + 1] - py) * sisa / L; return s.D.walk[s.sel(X, Y)] ? [X, Y, a] : [x, y, hadap]; } sisa -= L; px = j[i]; py = j[i + 1]; } const cx = Math.cos(a), cy = Math.sin(a); for (let d = sisa; d > 2; d *= .6) if (s.own(px - cx * d, py - cy * d, u.nat)) return [px - cx * d, py - cy * d, a]; return [px, py, a];
  }
  /** Garis pantai yang tampak lebih halus dari sel 10 km: di sel pantai, sudut selnya sering sudah air. Tempat yang jatuh di sana ditarik ke dekat titik tengah selnya. */
  private diDarat(s: Sim, x: number, y: number): boolean { const c = s.sel(x, y); return !s.D.pantai[c] || Math.hypot(x - (c % s.D.gw + .5) * 10, y - (((c / s.D.gw) | 0) + .5) * 10) < 3.6; }
  private keDarat(s: Sim, x: number, y: number, X: number, Y: number): P2 { if (this.diDarat(s, x + X, y + Y)) return [X, Y]; const c = s.sel(x + X, y + Y), kx = (c % s.D.gw + .5) * 10 - x, ky = (((c / s.D.gw) | 0) + .5) * 10 - y, d = Math.hypot(X - kx, Y - ky) || 1; return [kx + (X - kx) * 3 / d, ky + (Y - ky) * 3 / d]; }
  /** Hitung ulang tempat divisi dan meriam di garis. Menelusuri tepi wilayah mahal, jadi hanya beberapa kali per detik; gerak di antaranya diredam. */
  private susun(s: Sim, u: Korps, r: Rinci, uu: Korps[], x: number, y: number, z: number, w: number, D: number) {
    r.gb = this.bingkai; r.gz = z; const n = jumlahDivisi(u), badan = (w * .33 + 6) / z, { hx, hy, nat } = u, garis = r.jaga, G: [number, number, boolean][] = []; r.g.length = 0; const papan = r.mau; r.mau = 0;
    if (r.kolom > .98) { for (let i = 0; i < n * 3; i++) r.g.push(0); return; }
    let maju = 0, laju = 0; const [ki, ka] = garis ? this.sektor(s, u, uu) : [w * (this.padat(u, r, z) ? .5 : 1.12) * n / 2 / z, w * (this.padat(u, r, z) ? .5 : 1.12) * n / 2 / z], lebar = ki + ka;
    for (let i = 0; i < n; i++) {
      const o = -ki + lebar * (i + .5) / n; if (!garis && s.laga) { // cadangan kota: dua kompi di depan, sisanya di belakang
        const b = i >> 1, l = i === n - 1 && n % 2 ? 0 : i % 2 ? 1 : -1; let X = 0, Y = 0; for (const f of [1, .6, -1, .3]) { const p = l * w * .56 / z, d = f * (D * .5 + w * (1.15 - b * .78) + 3) / z; X = -hy * p + hx * d; Y = hx * p + hy * d; if (s.own(x + X, y + Y, nat)) break; X = Y = 0; } G.push([X, Y, false]); continue; }
      if (garis) { const q = this.diGaris(s, u, x, y, o, (11 + w * .33) / z, badan); G.push([q[0], q[1], q[2]]); laju += q[3]; }
      else { let d = (D * .5 + w * .4 + 3) / z, X = -hy * o + hx * d, Y = hx * o + hy * d; if (!s.own(x + X, y + Y, nat)) { d = 0; X = -hy * o * .5; Y = hx * o * .5; if (!s.own(x + X, y + Y, nat)) X = Y = 0; } G.push([X, Y, false]); }
    }
    // sebagian belum sampai ke tepi: sejajar dengan yang sudah, supaya barisan dan garis sektornya tidak patah
    const tiba = G.filter(q => q[2]); if (tiba.length && tiba.length < n) { const rata = tiba.reduce((a, q) => a + q[0] * hx + q[1] * hy, 0) / tiba.length; laju = rata * n; G.forEach((q, i) => { if (q[2]) return; const o = -ki + lebar * (i + .5) / n, X = -hy * o + hx * rata, Y = hx * o + hy * rata; if (s.own(x + X, y + Y, nat) && s.own(x + X + hx * badan, y + Y + hy * badan, nat)) { q[0] = X; q[1] = Y; } }); }
    maju = laju / n;
    // korps yang berbalik arah: divisi terdekat yang mengisi, bukan semuanya bersilang
    if (r.lihat > 0) { let lurus = 0, silang = 0; for (let i = 0; i < n; i++) { const a = r.balik ? n - 1 - i : i; lurus += Math.hypot(x + G[a][0] - r.p[i * 3], y + G[a][1] - r.p[i * 3 + 1]); silang += Math.hypot(x + G[n - 1 - a][0] - r.p[i * 3], y + G[n - 1 - a][1] - r.p[i * 3 + 1]); } if (silang < lurus * .75) r.balik = !r.balik; }
    for (let i = 0; i < n; i++) { const q = G[r.balik ? n - 1 - i : i], [X, Y] = u.keadaan === 'laut' ? q : this.keDarat(s, x, y, q[0], q[1]); r.g.push(X, Y, q[2] ? 1 : 0); }
    // meriam 10-15 km di belakang barisan, selalu di tanah kawan; bila tidak ada tempat, tidak digambar
    for (let k = 0; k < 2; k++) {
      const sisi = k ? 1 : -1, o0 = garis ? -ki + lebar * (k ? .74 : .26) : sisi * (D * .5 + w * .5 + 2) / z, d0 = garis ? maju - Math.max(12, Math.min(15, w * .95 / z)) : 0; let ada = 0;
      for (const [fo, dd] of [[1, 0], [.5, 0], [0, 0], [.5, -6], [0, -10]] as P2[]) { const o = o0 * fo + (fo ? 0 : sisi * w * .3 / z), d = d0 + dd, X = -hy * o + hx * d, Y = hx * o + hy * d; if (s.own(x + X, y + Y, nat) && s.own(x + X - hx * 4, y + Y - hy * 4, nat) && this.diDarat(s, x + X, y + Y)) { r.gm[k * 3] = X; r.gm[k * 3 + 1] = Y; ada = 1; break; } } r.gm[k * 3 + 2] = this.bermeriam(s, u, k) ? ada : 0;
    }
    // papan nomor berdiri di belakang meriamnya
    if (garis) { const mau = Math.min(0, maju - Math.max(18, (w * 1.55 + D * .5 + 3) / z)); for (const f of [1, .7, .4]) if (s.own(x + hx * mau * f, y + hy * mau * f, nat)) { r.mau = mau * f; break; } if (Math.abs(r.mau - papan) < 6 && papan < 0 && s.own(x + hx * papan, y + hy * papan, nat)) r.mau = papan; } if (r.lihat < 0) r.mundur = r.mau;
  }

  /** Di peta kota hanya penyerang dan satuan artileri yang membawa meriam lapangan, satu tiap batalion. */
  private bermeriam(s: Sim, u: Korps, k: number) { return !s.laga || k === 0 && (u.nat === s.laga.menyerang || /artileri|meriam/i.test(u.nama ?? '')) && u.tipe === 'inf'; }
  /** korps lapis kedua pada zoom menengah: divisinya bertumpuk rapat tanpa meriam, supaya yang memegang garis terbaca */
  private padat(u: Korps, r: Rinci, z: number) { return !r.jaga && r.kolom < .5 && z < 2.2 && !this.pilih.includes(u.id); }

  // ---- penata: kotak yang berdesakan saling menggeser, papan nomor diam
  private X = new Float32Array(0); private Y = new Float32Array(0); private TX = this.X; private TY = this.X; private R = this.X; private milik: { u: Korps; r: Rinci; i: number }[] = []; private urut = new Int32Array(0); private kepala = new Int32Array(512); private nI = 0; private rapat = false;
  private butir(u: Korps, r: Rinci, i: number, tx: number, ty: number, jari: number) {
    const n = this.nI++; if (n >= this.X.length) { const b = (a: Float32Array) => { const q = new Float32Array(n * 2 + 128); q.set(a); return q; }; this.X = b(this.X); this.Y = b(this.Y); this.TX = b(this.TX); this.TY = b(this.TY); this.R = b(this.R); this.urut = new Int32Array(n * 2 + 128); }
    this.TX[n] = tx; this.TY[n] = ty; this.R[n] = jari; this.X[n] = i < 0 ? tx : tx + r.o[i * 2] * .9; this.Y[n] = i < 0 ? ty : ty + r.o[i * 2 + 1] * .9; const q = this.milik[n]; if (q) { q.u = u; q.r = r; q.i = i; } else this.milik.push({ u, r, i });
  }
  private tata(s: Sim, badan: number) {
    const { X, Y, TX, TY, R, milik, urut, kepala, nI: n } = this; let J = 1; for (let i = 0; i < n; i++) J = Math.max(J, R[i] * 2); const kc = (a: number, b: number) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & 511;
    for (let it = 0; it < 4; it++) {
      kepala.fill(-1); for (let i = 0; i < n; i++) { const h = kc(Math.floor(X[i] / J), Math.floor(Y[i] / J)); urut[i] = kepala[h]; kepala[h] = i; }
      for (let i = 0; i < n; i++) {
        const cx = Math.floor(X[i] / J), cy = Math.floor(Y[i] / J), A = milik[i];
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let j = kepala[kc(cx + a, cy + b)]; j >= 0; j = urut[j]) {
          if (j <= i) continue; const B = milik[j]; if (A.i < 0 && B.i < 0) continue; let dx = X[j] - X[i], dy = Y[j] - Y[i]; const perlu = (R[i] + R[j]) * (A.r !== B.r ? 1 : A.r.kolom > .4 ? .74 : !A.r.jaga && T.laga ? .6 : !A.r.jaga && this.rapat && !this.pilih.includes(A.u.id) ? .45 : 1); if (Math.abs(dx) >= perlu || Math.abs(dy) >= perlu) continue; let d = Math.hypot(dx, dy); if (d >= perlu) continue;
          if (d < .5) { const g = (A.u.id * 7 + B.u.id * 13 + A.i * 3 + B.i) % 6.283; dx = Math.cos(g); dy = Math.sin(g); d = 1; } const q = (perlu - d) * .86 / d, wi = A.i < 0 ? 0 : B.i < 0 ? 1 : .5; X[i] -= dx * q * wi; Y[i] -= dy * q * wi; X[j] += dx * q * (1 - wi); Y[j] += dy * q * (1 - wi);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const { u, r, i: k } = milik[i]; if (k < 0) continue; let ox = X[i] - TX[i], oy = Y[i] - TY[i]; const L = Math.hypot(ox, oy), garis = r.kolom < .5 ? badan : 0; if (L > 12) { ox *= 12 / L; oy *= 12 / L; }
      // penataan tidak boleh memindahkan pasukan ke tanah lawan atau ke laut
      const sah = (a: number, b: number) => s.own(TX[i] + a, TY[i] + b, u.nat) && s.own(TX[i] + a + u.hx * garis, TY[i] + b + u.hy * garis, u.nat) && this.diDarat(s, TX[i] + a, TY[i] + b);
      if (L > .3 && !sah(ox, oy)) { if (sah(ox - u.hx * 6, oy - u.hy * 6)) { ox -= u.hx * 6; oy -= u.hy * 6; } else if (sah(ox * .5, oy * .5)) { ox *= .5; oy *= .5; } else ox = oy = 0; } r.o[k * 2] = ox; r.o[k * 2 + 1] = oy;
    }
  }

  /**
   * Digambar sebelum papan nomor, supaya papan tetap di atas.
   * @param dasar tempat korps yang sebenarnya; divisi berbaris darinya @param pos tempat papan nomornya di layar @param tampak 0 = tidak terlihat atau sedang di atas air
   */
  gambar(c: CanvasRenderingContext2D, s: Sim, K: Kamera, uu: Korps[], dasar: (u: Korps) => P2, pos: (u: Korps) => P2, D: number, dt: number, tampak: (u: Korps) => number, dpr: number) {
    const ur = Satuan.urai(K.z), z = K.z; this.debu(c, K, uu, dasar, pos, D, tampak, 1 - ur); if (ur <= 0) return;
    const w = Satuan.lebar(z), badan = (w * .33 + 6) / z, L: { u: Korps; r: Rinci; x: number; y: number; al: number }[] = []; let pasang = false;
    for (const u of uu) {
      const r = this.m.get(u.id); if (!r) continue; const tp = tampak(u); if (tp <= 0) continue; const [x, y] = dasar(u), sx = (x - K.x) * z + K.W / 2, sy = (y - K.y) * z + K.H / 2; if (sx < -90 || sy < -90 || sx > K.W + 90 || sy > K.H + 90) continue;
      // Tidak diperbarui di dua bingkai terakhir (zoom jauh, di luar layar, berlayar): dipasang langsung di tempatnya, tidak meluncur dari tempat lama.
      const baru = this.bingkai - r.lihat > 2;
      if (baru) { r.lihat = -99; r.muncul = 0; r.o.fill(0); r.balik = false; pasang = true; } if (baru || this.bingkai - r.gb > 5 + u.id % 4 || Math.abs(r.gz - z) > .2) this.susun(s, u, r, uu, x, y, z, w, D);
      r.muncul = Math.min(1, r.muncul + dt * 5); L.push({ u, r, x, y, al: Math.min(1, ur * 5) * tp * (u.keadaan === 'mundur' ? .85 : 1) });
    }
    // sasaran tiap kotak: campuran tempat di garis dan tempat di kolom
    const awal = (D * .5 + w * .33 + 3) / z, langkah = Math.max(7, Math.min((43 - awal) / 3, w * .86 / z)), jd = w * .53 / z, jm = w * .4 / z, arah: number[] = []; this.nI = 0; this.rapat = z < 2.2;
    for (const { u, r, x, y } of L) {
      const n = jumlahDivisi(u), q = r.kolom, hd = Math.atan2(u.hy, u.hx), [px, py] = pos(u); if (q < .01) { for (let i = 0; i < n + 2; i++) { const g = i < n ? r.g : r.gm, a = (i < n ? i : i - n) * 3; this.butir(u, r, i, x + g[a], y + g[a + 1], i < n ? jd : jm); arah.push(hd); } this.butir(u, r, -1, px, py, (D * .5 + 2) / z); arah.push(0); continue; }
      for (let i = 0; i < n; i++) { const e = this.diJejak(s, u, r, x, y, hd, awal + i * langkah); this.butir(u, r, i, (x + r.g[i * 3]) * (1 - q) + e[0] * q, (y + r.g[i * 3 + 1]) * (1 - q) + e[1] * q, jd); arah.push(e[2]); }
      const e = this.diJejak(s, u, r, x, y, hd, awal + n * langkah), sx = -Math.sin(e[2]) * w * .32 / z, sy = Math.cos(e[2]) * w * .32 / z; for (let k = 0; k < 2; k++) { const t = k ? 1 : -1; this.butir(u, r, n + k, (x + r.gm[k * 3]) * (1 - q) + (e[0] + sx * t) * q, (y + r.gm[k * 3 + 1]) * (1 - q) + (e[1] + sy * t) * q, jm); arah.push(e[2]); }
      this.butir(u, r, -1, px, py, (D * .5 + 2) / z); arah.push(0);
    }
    if (pasang || this.bingkai % 8 === 0) this.tata(s, badan);
    const k1 = 1 - Math.exp(-dt * 4.5), putar = dt * 3, geser = dt * 210 / z;
    for (let b = 0; b < this.nI; b++) {
      const { u, r, i } = this.milik[b]; if (i < 0) { r.lihat = this.bingkai; continue; } const n = jumlahDivisi(u), P = i < n ? r.p : r.m, a = i < n ? i * 3 : (i - n) * 4, pas = r.lihat < 0, TX = this.TX[b], TY = this.TY[b], tx = TX + r.o[i * 2], ty = TY + r.o[i * 2 + 1], A = r.kolom > .5 ? arah[b] : Math.atan2(u.hy, u.hx);
      if (pas) { P[a] = tx; P[a + 1] = ty; P[a + 2] = A; } else {
        // Barisan melaju bersama korpsnya: sasaran yang bergeser diikuti langsung, paling jauh sejauh korpsnya sendiri bergerak. Tanpa ini kolom tertinggal pada 2x dan 4x.
        const gx = TX - r.t[i * 2], gy = TY - r.t[i * 2 + 1], gl = Math.hypot(gx, gy), ikut = gl > 0 ? Math.min(1, r.v / gl) * r.kolom : 0; P[a] += gx * ikut; P[a + 1] += gy * ikut;
        const dx = tx - P[a], dy = ty - P[a + 1], jarak = Math.hypot(dx, dy), k = Math.min(jarak > 35 ? 1 - Math.exp(-dt * (4.5 + 5 * S3((jarak - 35) / 20))) : k1, (geser + r.v * (1 - r.kolom)) / Math.max(1e-6, jarak)), dA = selisih(A, P[a + 2]) * k1 * 1.6; P[a] += dx * k; P[a + 1] += dy * k; P[a + 2] += Math.max(-putar, Math.min(putar, dA)); } r.t[i * 2] = TX; r.t[i * 2 + 1] = TY;
      if (i < n) { const mau = i < Math.max(1, Math.round(n * Math.min(1, u.men / u.men0 + .25))) ? 1 : .3; r.isi[i] = pas || Math.abs(mau - r.isi[i]) < .02 ? mau : r.isi[i] + (mau - r.isi[i]) * k1; /* tepat 1: gambar tanpa alfa lebih murah */ } else { const mau = r.kolom > .5 ? this.bermeriam(s, u, i - n) ? 1 : 0 : this.padat(u, r, z) ? 0 : r.gm[(i - n) * 3 + 2]; P[a + 3] = pas ? mau : Math.max(0, Math.min(1, P[a + 3] + (mau ? dt : -dt) * 4)); }
    }
    this.garisSektor(c, K, L, w, dt);
    const tema = this.tema, W = Math.round(w), H = K.W / 2, V = K.H / 2;
    // arah dibulatkan ke arah sprite terdekat, dengan ambang supaya kotak yang diam tidak bergetar di antara dua arah
    const taruh = (j: JenisRinci, u: Korps, r: Rinci, i: number, X: number, Y: number, a: number) => { const t = (a / (Math.PI * 2) + .25) * PUTAR, l = r.n[i]; let d = t - l; d -= Math.round(d / PUTAR) * PUTAR; if (Math.abs(d) > .7) r.n[i] = ((Math.round(t) % PUTAR) + PUTAR) % PUTAR; this.atlas.rinci(c, j, W, u.nat, tema, r.n[i], X, Y); };
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.aHemat < 1) for (const { u, r, al } of L) {
      if (u.art <= u.art0 * .15) continue; for (let k = 0; k < 2; k++) {
        const a = k * 4, v = al * r.muncul * r.m[a + 3] * (1 - this.aHemat); if (v < .02) continue; const X = (r.m[a] - K.x) * z + H, Y = (r.m[a + 1] - K.y) * z + V; if (X < -14 || Y < -14 || X > K.W + 14 || Y > K.H + 14) continue;
        const f = u.tempur > .12 && r.kolom < .3 ? Math.max(0, Math.sin(this.t * 3.1 + u.id * 1.7 + k * 1.7) - .86) / .14 : 0, cx = Math.cos(r.m[a + 2]), cy = Math.sin(r.m[a + 2]); c.globalAlpha = v; taruh('meriam', u, r, jumlahDivisi(u) + k, X - cx * f * 1.6, Y - cy * f * 1.6, r.m[a + 2]);
        if (f > 0) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = v * f; c.fillStyle = tema === 1 ? '#fff6d2' : '#ffd98f'; const mx = X + cx * w * .5, my = Y + cy * w * .5, q = w * .62 * f, e = w * .26 * f; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + cx * q * .5 - cy * e, my + cy * q * .5 + cx * e); c.lineTo(mx + cx * q * .55, my + cy * q * .55); c.lineTo(mx + cx * q, my + cy * q); c.lineTo(mx + cx * q * .55, my + cy * q * .55); c.lineTo(mx + cx * q * .5 + cy * e, my + cy * q * .5 - cx * e); c.closePath(); c.moveTo(mx - cy * e * .45, my + cx * e * .45); c.lineTo(mx + cx * q, my + cy * q); c.lineTo(mx + cy * e * .45, my - cx * e * .45); c.closePath(); c.fill(); c.setTransform(1, 0, 0, 1, 0, 0); }
      }
    }
    for (const { u, r, al } of L) {
      const n = jumlahDivisi(u), hx = Math.cos(r.p[2]), hy = Math.sin(r.p[2]), jenis: JenisRinci = u.tipe === 'arm' ? s.laga ? 'tank' : 'arm' : 'inf', baris = s.laga && u.tipe === 'inf' ? S3((r.kolom - .35) / .3) : 0;
      for (let i = 0; i < n; i++) {
        const maju = u.keadaan === 'serang' && u.tempur > .15 ? Math.max(0, Math.sin(this.t * 6 + u.id + i * 2.1)) * w * .11 : 0, X = (r.p[i * 3] - K.x) * z + H + hx * maju, Y = (r.p[i * 3 + 1] - K.y) * z + V + hy * maju; if (X < -16 || Y < -16 || X > K.W + 16 || Y > K.H + 16) continue; const v = al * r.muncul * r.isi[i];
        if (baris > 0) { c.globalAlpha = v * baris; taruh('baris', u, r, i, X, Y, r.p[i * 3 + 2]); if (baris >= 1) continue; }
        const b = v * (1 - baris); if (r.lelah < 1 || jenis === 'tank') { c.globalAlpha = b * (r.lelah > 0 && jenis !== 'tank' ? 1 - r.lelah : 1); taruh(jenis, u, r, i, X, Y, r.p[i * 3 + 2]); } if (r.lelah > 0 && jenis !== 'tank') { c.globalAlpha = b * r.lelah; taruh('lelah', u, r, i, X, Y, r.p[i * 3 + 2]); }
      }
    }
    // korps terpilih: tiap divisinya dibingkai putih dan ditautkan ke papan nomornya
    c.setTransform(dpr, 0, 0, dpr, 0, 0); if (this.pilih.length) { c.lineJoin = 'miter'; for (const { u, r, al } of L) if (this.pilih.includes(u.id)) {
      const [px, py] = K.kePx(...pos(u)); for (const [warna, tebal] of [['#0a1112', 4.4], ['#fff', 2.2]] as [string, number][]) { c.strokeStyle = warna; c.lineWidth = tebal * .7; c.globalAlpha = al * r.muncul * .9; c.beginPath(); for (let i = 0; i < r.p.length; i += 3) { const [X, Y] = K.kePx(r.p[i], r.p[i + 1]); c.moveTo(px, py); c.lineTo(X, Y); } c.stroke(); c.lineWidth = tebal; c.beginPath(); for (let i = 0; i < r.p.length; i += 3) { const [X, Y] = K.kePx(r.p[i], r.p[i + 1]), C = Math.cos(r.p[i + 2]), Q = Math.sin(r.p[i + 2]), a = w * .5 + 2.4, b = w * .33 + 2.4; c.moveTo(X + C * b - Q * a, Y + Q * b + C * a); c.lineTo(X + C * b + Q * a, Y + Q * b - C * a); c.lineTo(X - C * b + Q * a, Y - Q * b - C * a); c.lineTo(X - C * b - Q * a, Y - Q * b + C * a); c.closePath(); } c.stroke(); }
    } }
    c.globalAlpha = 1;
  }

  /** Garis sektor di depan divisi, dengan kait di kedua ujung; bergerigi bila sudah berparit. Satu goresan per negara. */
  private garisSektor(c: CanvasRenderingContext2D, K: Kamera, L: { u: Korps; r: Rinci; x: number; y: number; al: number }[], w: number, dt: number) {
    const k = 1 - Math.exp(-dt * 4.5), maju = w * .33 + 4, jalur: { w: string; a: number; p: number[]; parit: number; hx: number; hy: number }[] = [];
    for (const { u, r, x, y, al } of L) {
      const n = jumlahDivisi(u); let sampai = 0; for (let i = 0; i < n; i++) sampai += r.g[i * 3 + 2]; const jaga = r.jaga && r.kolom < .5;
      // menyala bila semua divisi sampai ke tepi; padam hanya kalau dua detik kurang dari n-1, jadi garis yang bernapas tidak berkedip
      if (jaga && sampai === n) { r.nyala = true; r.renggang = 0; } else if (!jaga || sampai < n - 1) { r.renggang += dt; if (r.renggang > 2 || !jaga) r.nyala = false; } else r.renggang = 0;
      const pas = r.muncul <= dt * 5 + 1e-6; r.garis = Math.max(0, Math.min(1, r.garis + (r.nyala ? dt : -dt) * 2.5)); for (let i = 0; i < n; i++) { const j = r.balik ? n - 1 - i : i, tx = x + r.g[j * 3], ty = y + r.g[j * 3 + 1]; if (pas) { r.f[i * 2] = tx; r.f[i * 2 + 1] = ty; } else { r.f[i * 2] += (tx - r.f[i * 2]) * k; r.f[i * 2 + 1] += (ty - r.f[i * 2 + 1]) * k; } }
      const a = al * r.garis * r.muncul; if (a < .02) continue; const p: number[] = []; for (let i = 0; i < n; i++) { const [X, Y] = K.kePx(r.f[i * 2], r.f[i * 2 + 1]); p.push(X + u.hx * maju, Y + u.hy * maju); }
      jalur.push({ w: this.tinta(u.nat), a: Math.round(a * 8) / 8, p, parit: S3((u.parit - .4) / .2) * (1 - this.aHemat), hx: u.hx, hy: u.hy });
    }
    if (!jalur.length) return; c.lineJoin = 'miter'; c.lineCap = 'butt'; jalur.sort((a, b) => a.w < b.w ? -1 : a.w > b.w ? 1 : a.a - b.a);
    for (let i = 0; i < jalur.length;) {
      const { w: warna, a } = jalur[i]; let j = i; c.strokeStyle = warna; c.globalAlpha = a * .9; c.lineWidth = 1.5; c.beginPath();
      for (; j < jalur.length && jalur[j].w === warna && jalur[j].a === a; j++) { const { p, hx, hy } = jalur[j], n = p.length, ux = p[n - 2] - p[0], uy = p[n - 1] - p[1], g = Math.hypot(ux, uy) || 1, e = Math.min(w * .5, g / (n - 2) * .8), ex = ux / g * e, ey = uy / g * e, h = w * .5; c.moveTo(p[0] - ex - hx * h, p[1] - ey - hy * h); c.lineTo(p[0] - ex, p[1] - ey); for (let q = 0; q < n; q += 2) c.lineTo(p[q], p[q + 1]); c.lineTo(p[n - 2] + ex, p[n - 1] + ey); c.lineTo(p[n - 2] + ex - hx * h, p[n - 1] + ey - hy * h); }
      c.stroke();
      if (this.aHemat < 1) { c.lineWidth = 1.4; let t = 0; c.beginPath(); for (let q = i; q < j; q++) { const { p, hx, hy, parit } = jalur[q]; if (parit < .05) continue; t = Math.max(t, parit); for (let v = 0; v < p.length - 2; v += 2) for (const f of [.17, .5, .83]) { const X = p[v] + (p[v + 2] - p[v]) * f, Y = p[v + 1] + (p[v + 3] - p[v + 1]) * f; c.moveTo(X, Y); c.lineTo(X + hx * 4 * parit, Y + hy * 4 * parit); } } if (t) c.stroke(); }
      i = j;
    }
    c.globalAlpha = 1;
  }

  /** jejak gerak di belakang korps yang berjalan, di semua tingkat zoom */
  private debu(c: CanvasRenderingContext2D, K: Kamera, uu: Korps[], dasar: (u: Korps) => P2, pos: (u: Korps) => P2, D: number, tampak: (u: Korps) => number, lipat: number) {
    c.lineCap = 'round';
    for (const u of uu) {
      const r = this.m.get(u.id); if (!r || r.kolom < .15 && (u.keadaan !== 'serang' || lipat <= 0)) continue; const j = r.jejak; if (j.length < 4) continue; const kuat = Math.max(r.kolom, u.keadaan === 'serang' ? .45 * lipat : 0) * tampak(u); if (kuat < .03) continue;
      const [x, y] = pos(u), [x0, y0] = dasar(u), gx = (x - x0) * K.z, gy = (y - y0) * K.z; let [ax, ay] = K.kePx(x, y); if (ax < -60 || ay < -60 || ax > K.W + 60 || ay > K.H + 60) continue; c.strokeStyle = this.tinta(u.nat); // jejak berpangkal di papan nomor, lalu kembali ke jalan yang sebenarnya
      for (let i = 0; i < j.length;) { const f = 1 - i / j.length; c.globalAlpha = .42 * f * kuat; c.lineWidth = Math.max(1, D * .16 * f); c.beginPath(); c.moveTo(ax, ay); for (let q = 0; q < 5 && i < j.length; q++, i += 2) { [ax, ay] = K.kePx(j[i], j[i + 1]); const e = Math.max(0, 1 - (i + 2) / 12); ax += gx * e; ay += gy * e; c.lineTo(ax, ay); } c.stroke(); }
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }

  /** Tanda niat dan tanda terkepung, digambar sesudah semua papan nomor. Tiap tanda memilih pojok yang tidak menimpa papan lain, dan bertahan di sana. */
  tanda(c: CanvasRenderingContext2D, L: Papan[], r: number, dt: number) {
    if (r < 8) return; const z = Math.max(5.5, Math.min(8, r * .5)), k = 1 - Math.exp(-dt * 12);
    const tempat = (e: Papan, q: Sudut, lain: Sudut | null) => {
      const nilai = (j: number) => { const X = e.x + SUDUT[j][0] * r * e.k, Y = e.y + SUDUT[j][1] * r * e.k; let v = j > 1 ? 3 : 0; if (lain && lain.j === j) v += 40; for (const o of L) if (o !== e && Math.abs(o.x - X) < r + z && Math.abs(o.y - Y) < r + z) v += Math.max(0, r + z - Math.hypot(o.x - X, o.y - Y)); return v; };
      const kini = nilai(q.j) - (q.baru ? 0 : 4); let b = q.j, bv = kini; for (let j = 0; j < 4; j++) { const v = nilai(j); if (v < bv) { bv = v; b = j; } } q.j = b; const X = SUDUT[b][0] * r * e.k, Y = SUDUT[b][1] * r * e.k; if (q.baru) { q.baru = false; q.x = X; q.y = Y; } else { q.x += (X - q.x) * k; q.y += (Y - q.y) * k; }
    };
    for (const e of L) {
      const d = this.m.get(e.u.id); if (!d) continue; if (d.ak > 0) { tempat(e, d.q, null); c.save(); c.globalAlpha = e.a * d.ak; c.translate(e.x + d.q.x, e.y + d.q.y); lukisTerkepung(c, z); c.restore(); } else d.q.baru = true;
      if (d.an > 0) { tempat(e, d.s, d.ak > 0 ? d.q : null); c.save(); c.globalAlpha = e.a * d.an; c.translate(e.x + d.s.x, e.y + d.s.y); lukisTanda(c, d.niat, z, Math.atan2(e.u.hy, e.u.hx) + Math.PI / 2); c.restore(); } else d.s.baru = true;
    }
  }

  /** korps yang divisinya berada di bawah jari */
  kena(K: Kamera, uu: Korps[], px: number, py: number, hanya: (u: Korps) => boolean, jari = 14): Korps | null {
    if (Satuan.urai(K.z) < .5) return null; let b: Korps | null = null, bd = jari; for (const u of uu) { const r = this.m.get(u.id); if (!r || this.bingkai - r.lihat > 2 || !hanya(u)) continue; for (let i = 0; i < r.p.length; i += 3) { const [x, y] = K.kePx(r.p[i], r.p[i + 1]), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = u; } } } return b;
  }
}

/**
 * Misi: perang yang sudah ada, dipersempit menjadi satu tujuan utama dan dua tujuan tambahan. Tiap tujuan satu bintang.
 * Selama misi berjalan, akhir perang yang umum, akhir peran, dan akhir pertempuran kota tidak diperiksa: hanya tujuan di sini.
 */
import { pimpin } from './komando';
import { idN, type LL } from './negara';
import { saat } from './skala';
import type { Sim } from './sim';

export type Syarat =
  | { j: 'rebut'; /** semuanya di tangan kubu sendiri pada tanggal ini atau sebelumnya */ kota: string[]; sampai: string }
  | { j: 'pegang'; /** masih dipegang pada tanggal ini; lepas sebentar masih boleh direbut kembali */ kota: string[]; sampai: string }
  | { j: 'garis'; /** garis bernama di pertempuran kota belum lepas pada tanggal ini */ garis: string; sampai: string }
  | { j: 'keluar'; /** satuan yang meninggalkan kota lewat gerbang, dihitung sejak tanggal `sejak` */ n: number; sejak: string; sampai: string }
  | { j: 'hemat'; /** paling banyak sekian bagian pasukan awal yang gugur atau tertawan */ bagian: number };
export interface Tujuan { teks: string; s: Syarat }
export interface Misi {
  id: string; judul: string; /** skenario, negara, dan komandonya */ sk: string; negara: string; komando?: string; /** bujur dan lintang titiknya di bola dunia */ di: LL;
  /** keadaan awal dan saran, dua kalimat pendek */ teks: string; /** utama, lalu dua tambahan */ tujuan: [Tujuan, Tujuan, Tujuan];
}
export interface KeadaanMisi { id: string; /** jumlah orang saat misi dimulai */ men0: number; /** hari tiap tujuan mulai lepas, menurut urutannya */ lepas: Record<number, number>; /** tujuan yang sudah pasti */ pasti: Record<number, boolean>; hasil?: HasilMisi }
export interface HasilMisi { menang: boolean; bintang: [boolean, boolean, boolean]; hari: number }

export class JalanMisi {
  X: KeadaanMisi;
  constructor(private s: Sim, readonly M: Misi, X?: KeadaanMisi) { this.X = X ?? { id: M.id, men0: Math.max(1, this.jiwa()), lepas: {}, pasti: {} }; }
  private jiwa() { return this.s.U.reduce((a, u) => a + (this.s.dipegang(u) ? u.men : 0), 0); }
  private hari(t: string) { return (saat(t) - this.s.mulai.getTime()) / this.s.msHari; }
  private nyata(h: number) { return h * this.s.msHari / 864e5; }
  private punya(n: string) { const s = this.s, k = s.siasat?.k(n) ?? s.D.kota.find(q => q.n === n); return !!k && s.kawan(s.pemain, s.M.milik[k.s]); }
  /** bagian pasukan yang hilang. Di bawah komando hanya satuan komando itu yang dihitung */
  hilang() { const s = this.s, n = s.N[s.pemain]; return Math.max(0, s.komando ? 1 - this.jiwa() / this.X.men0 : (n.gugur + n.tertawan) / this.X.men0); }
  private tenggang() { return this.s.laga ? 1 : 4; }
  /** true = tercapai, false = sudah pasti gagal, null = masih berjalan. Yang sudah pasti tidak berubah lagi; hemat baru pasti saat misinya selesai */
  keadaan(i: number): boolean | null {
    const s = this.s, X = this.X, q = this.M.tujuan[i].s; if (X.pasti[i] !== undefined) return X.pasti[i]; if (q.j === 'hemat') return this.hilang() > q.bagian ? false : null; const lewat = s.hari >= this.hari(q.sampai) - 1e-6;
    switch (q.j) {
      case 'rebut': return q.kota.every(k => this.punya(k)) ? true : lewat ? false : null;
      case 'pegang': { const ada = q.kota.every(k => this.punya(k)); return lewat ? ada : !ada && X.lepas[i] !== undefined && this.nyata(s.hari - X.lepas[i]) >= this.tenggang() ? false : null; }
      case 'garis': return s.laga?.X.jatuh[q.garis] !== undefined ? false : lewat ? true : null;
      case 'keluar': return (s.laga?.X.selamat.filter(u => u.hari >= this.hari(q.sejak)).length ?? 0) >= q.n ? true : lewat ? false : null;
    }
  }
  /** Sekali sehari. Misi gagal begitu tujuan utamanya gagal; sesudah tujuan utama aman, ia berlanjut sampai tujuan tambahannya ikut pasti. */
  cek() {
    const s = this.s, X = this.X, n = s.N[s.pemain], G = this.M.tujuan; if (X.hasil || s.usai !== null) return;
    G.forEach((g, i) => { if (g.s.j === 'pegang') { if (g.s.kota.every(k => this.punya(k))) delete X.lepas[i]; else X.lepas[i] ??= s.hari; } if (g.s.j !== 'hemat') { const v = this.keadaan(i); if (v !== null) X.pasti[i] = v; } });
    const habis = !n.hidup || n.lemah > 0 || !s.U.some(q => s.dipegang(q)); if (habis) G.forEach((g, i) => { if (g.s.j !== 'hemat') X.pasti[i] ??= false; });
    if (X.pasti[0] === undefined || X.pasti[0] && G.some((g, i) => g.s.j !== 'hemat' && X.pasti[i] === undefined)) return;
    const v = X.pasti[0], b = G.map((_, i) => v && this.keadaan(i) !== false) as HasilMisi['bintang']; X.hasil = { menang: v, bintang: b, hari: Math.round(this.nyata(s.hari)) }; s.usai = v; s.kej.push({ t: 'akhir', menang: v });
  }
  /** pemain boleh berhenti lebih awal sesudah tujuan utama tercapai; tujuan yang belum pasti tidak dihitung */
  selesaikan() { const G = this.M.tujuan; if (this.X.pasti[0] !== true || this.X.hasil) return; G.forEach((g, i) => { if (g.s.j !== 'hemat') this.X.pasti[i] ??= false; }); this.cek(); }
  /** hari nyata sampai tujuan ke-i diputuskan */
  sisa(i: number) { const q = this.M.tujuan[i].s; return q.j === 'hemat' ? 0 : Math.max(0, Math.ceil(this.nyata(this.hari(q.sampai) - this.s.hari))); }
  /** hari nyata yang tersisa untuk merebut kembali, atau null bila tujuan utama tidak sedang lepas */
  genting() { const h = this.X.lepas[0]; return h === undefined || this.X.pasti[0] !== undefined ? null : Math.max(1, Math.ceil(this.tenggang() - this.nyata(this.s.hari - h))); }
}
/** Pegang negara dan komandonya, lalu pasang tujuannya. Tingkatnya selalu Seimbang, supaya bintang berarti sama bagi semua orang. */
/** keadaan awal yang sama untuk semua pemain, dan yang dipakai saat batasnya diukur */
export const BENIH_MISI = 2;
export function mulaiMisi(s: Sim, m: Misi) { s.pemain = idN(m.negara); s.N[s.pemain].pemain = true; s.sulit = 1; if (m.komando) pimpin(s, m.komando); s.misi = new JalanMisi(s, m); }

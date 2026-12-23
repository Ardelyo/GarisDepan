/**
 * Tempo "Tunggu": waktu berjalan cepat selama tidak ada yang membutuhkan pemain, dan kembali ke 1x pada langkah simulasi yang sama
 * saat ada kejadian di komandonya. Pemeriksaan dilakukan sesudah tiap langkah .05 hari, jadi bingkai yang panjang tidak melewatkan apa pun.
 */
import type { Kejadian, Sim } from './sim';

export type SebabHenti = 'kontak' | 'mendarat' | 'terkepung' | 'datang' | 'selesai' | 'kota' | 'kabar';
export interface Henti { sebab: SebabHenti; x: number; y: number; hari: number }
export interface SetelanTempo { /** detik nyata pada 1x sebelum boleh cepat lagi */ tenang: number; /** jarak dan lama sebuah pertempuran masih dianggap pertempuran yang sama */ jarak: number; lama: number }

export class Tempo {
  /** pilihan pemain: tombol "Tunggu" menyala */ tunggu = false; /** yang terakhir menghentikan laju cepat */ henti: Henti | null = null;
  private sisa = 0; private panas: { x: number; y: number; h: number }[] = []; private kenal = new Set<number>(); private untuk: Sim | null = null; private kepung = new Set<number>(); private layar = new Set<number>();
  constructor(readonly A: SetelanTempo = { tenang: 8, jarak: 300, lama: 4 }) {}
  /** sedang boleh cepat */ get cepat() { return this.tunggu && this.sisa <= 0; }
  /** Panggil saat pemain menyalakan tombolnya: langsung cepat bila memang sepi. */
  nyalakan(s: Sim, ya = true) { this.tunggu = ya; this.sisa = 0; this.siapkan(s); }
  /** pemain sedang memilih, membaca kartu, atau menggeser peta: jangan melompati hari di bawah jarinya */ tahan() { if (this.tunggu) this.sisa = Math.max(this.sisa, 2); }
  /** pemain memberi perintah: beri ia waktu melihat hasilnya */ sentuh() { if (this.tunggu) this.sisa = Math.max(this.sisa, this.A.tenang * .5); }
  private siapkan(s: Sim) { this.untuk = s; this.panas = []; this.kenal = new Set(s.U.map(u => u.id)); this.kepung.clear(); this.layar.clear(); for (const u of s.U) if (s.dipegang(u)) { if (u.tempur > .1) this.panas.push({ x: u.x, y: u.y, h: s.hari }); if (s.apakahTerkepung(u) && !s.berlayar(u)) this.kepung.add(u.id); if (s.berlayar(u)) this.layar.add(u.id); } }
  /** tempat ini urusan pemain */
  private urusan(s: Sim, x: number, y: number) { return s.komando ? s.komando.di(x, y) || s.U.some(u => s.dipegang(u) && Math.hypot(u.x - x, u.y - y) < 150) : s.milikDi(x, y) === s.pemain || s.U.some(u => u.nat === s.pemain && Math.hypot(u.x - x, u.y - y) < 400); }
  /** Majukan simulasi untuk satu bingkai. @param dt detik nyata @param pelan dan @param kencang hari per detik pada 1x dan saat menunggu. @returns kejadian yang baru saja menghentikan laju cepat, bila ada */
  maju(s: Sim, dt: number, pelan: number, kencang: number): Henti | null {
    if (this.untuk !== s) this.siapkan(s); if (this.sisa > 0) { this.sisa -= dt; if (this.sisa <= 0 && this.sibuk(s)) this.sisa = 1; }
    let h = Math.min(.24, dt * (this.cepat ? kencang : pelan)), henti: Henti | null = null;
    while (h > 1e-5) { const q = Math.min(.05, h), n = s.kej.length, cepat = this.cepat; s.langkah(q); h -= q; const e = this.periksa(s, s.kej, n); if (e) { this.henti = e; this.sisa = this.A.tenang; if (cepat) { henti = e; break; } } } return henti;
  }
  /** pertempuran yang masih memerlukan mata pemain */ private sibuk(s: Sim) { return s.U.some(u => s.dipegang(u) && (u.tempur > .3 && u.org < .55 || s.apakahTerkepung(u) && !s.berlayar(u))); }
  /** Kejadian baru sejak langkah terakhir. Daftar kejadian hanya dibaca, tidak dikosongkan. */
  periksa(s: Sim, kej: Kejadian[], dari = 0): Henti | null {
    if (this.untuk !== s) this.siapkan(s); const p = s.pemain, hari = s.hari; let o: Henti | null = null; const catat = (sebab: SebabHenti, x: number, y: number) => { o ??= { sebab, x, y, hari }; };
    for (let i = dari; i < kej.length; i++) { const e = kej[i]; switch (e.t) {
      case 'mendarat': if ((s.musuh(p, e.nat) || e.nat === p) && this.urusan(s, e.x, e.y)) catat('mendarat', e.x, e.y); break;
      case 'kepung': if (e.nat === p && this.urusan(s, e.x, e.y) && !s.U.some(u => u.nat === p && Math.hypot(u.x - e.x, u.y - e.y) < 200 && s.berlayar(u))) catat('terkepung', e.x, e.y); break;
      case 'kota': if (this.urusan(s, e.x, e.y)) catat('kota', e.x, e.y); break;
      case 'selesai': case 'mandek': { const q = s.O.find(k => k.id === e.op); if (e.nat === p && !q?.wakil && !(e.t === 'selesai' && !this.punyaOp.has(e.op) && s.komando)) catat('selesai', q?.ux ?? 0, q?.uy ?? 0); break; }
      case 'gagalDarat': case 'garnisun': case 'ladang': if (e.nat === p && this.urusan(s, e.x, e.y)) catat('kabar', e.x, e.y); break;
      case 'minta': case 'ibu': case 'runtuh': if (e.nat === p) catat('kabar', 0, 0); break; case 'akhir': catat('kabar', 0, 0); break;
    } }
    this.punyaOp.clear(); for (const q of s.O) if (q.nat === p && !q.wakil) this.punyaOp.add(q.id);
    this.panas = this.panas.filter(q => hari - q.h < this.A.lama);
    for (const u of s.U) {
      if (u.nat !== p) continue; const baru = !this.kenal.has(u.id); if (baru) this.kenal.add(u.id); if (!s.dipegang(u)) continue; if (baru) catat('datang', u.x, u.y);
      if (s.berlayar(u)) this.layar.add(u.id); else if (this.layar.delete(u.id)) catat('datang', u.x, u.y);
      if (s.apakahTerkepung(u) && !s.berlayar(u)) { if (!this.kepung.has(u.id)) { this.kepung.add(u.id); if (hari > 2) catat('terkepung', u.x, u.y); } } else this.kepung.delete(u.id);
      if (u.tempur > .1) { const q = this.panas.find(k => Math.hypot(k.x - u.x, k.y - u.y) < this.A.jarak); if (q) { q.h = hari; q.x += (u.x - q.x) * .1; q.y += (u.y - q.y) * .1; } else { this.panas.push({ x: u.x, y: u.y, h: hari }); catat('kontak', u.x, u.y); } }
    }
    return o;
  }
  private punyaOp = new Set<number>();
}

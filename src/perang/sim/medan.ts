/**
 * Medan kendali kontinu.
 *
 * Tiap sel menyimpan pemilik + keutuhan (0..1). Serangan menggerus keutuhan sel di tepi; saat habis,
 * sel berpindah ke penyerang dengan keutuhan mendekati 0 lalu tumbuh. Kontur yang digambar GPU adalah
 * titik imbang keutuhan itu, sehingga garis bergeser sub-piksel, bukan melompat.
 *
 * Aturan anti-bolong: sel hanya bisa berpindah bila bertetangga dengan sel milik penyerang yang sudah mapan.
 */
import { NEGARA, T, idN } from './negara';
import type { Dunia } from './dunia';

export const ORTO = 1, DIAG = .7;

export class Medan {
  milik: Uint8Array; utuh: Float32Array;
  /** negara asal, dipakai untuk pembebasan sekutu dan nilai wilayah */
  inti: Uint8Array;
  /** hari terakhir berpindah tangan (-999 = belum pernah) */
  direbut: Float32Array;
  /** gerak lokal 0..1 untuk cahaya garis */
  panas: Float32Array;
  /** km/hari penyerang atas sel ini, dan siapa penyerangnya */
  laju: Float32Array; penyerang: Uint8Array;
  /** daftar sel front: milik X dan bertetangga dengan musuh X */
  front: Int32Array; nFront = 0; diFront: Int32Array;
  /** jumlah sel per negara */
  luas = new Int32Array(64);
  /** baris yang berubah sejak unggah terakhir ke GPU (1 = perlu dikirim); pengunggah yang mengosongkannya */
  kotor: Uint8Array;
  /** 0..1 seberapa sengit pasukan bersentuhan di sel ini, dihaluskan dalam waktu; untuk gerigi garis */
  kontak: Float32Array;
  readonly d8: number[];
  /** dipanggil tiap sel berpindah */
  padaRebut: (sel: number, dari: number, ke: number) => void = () => undefined;
  readonly pulih = new Set<number>();
  /** sel yang sedang diserahkan antar-sekutu: keutuhannya surut dulu, baru berpindah, supaya batas bergeser halus */
  private alih = new Map<number, { ke: number; tunda: number }>();

  constructor(public D: Dunia, tahun: number, public perang: Uint8Array) {
    const n = D.n, a = D.awal[tahun];
    this.milik = a.milik.slice(); this.inti = a.milik.slice();
    // skenario belakangan: tanah pendudukan tetap berinti negara asalnya, kecuali negara penerus (Vichy) yang mewarisinya
    if (tahun !== T.tahunAsli) { const o = D.awal[T.tahunAsli].milik, waris = new Set(T.penerus.map(p => idN(p[1]))), ganti = NEGARA.map((q, i) => T.lebur[q.kode] ? idN(T.lebur[q.kode]) : i); for (let i = 0; i < n; i++) this.inti[i] = waris.has(a.milik[i]) ? a.milik[i] : ganti[o[i]];
      if (T.rumpun) { const r = NEGARA.map(q => T.rumpun!.findIndex(l => l.includes(q.kode))); for (let i = 0; i < n; i++) if (r[a.milik[i]] >= 0 && r[a.milik[i]] === r[this.inti[i]]) this.inti[i] = a.milik[i]; } }
    this.utuh = new Float32Array(n); for (let i = 0; i < n; i++) this.utuh[i] = a.utuh[i] / 255;
    this.direbut = new Float32Array(n).fill(-999); this.panas = new Float32Array(n);
    this.laju = new Float32Array(n); this.penyerang = new Uint8Array(n);
    this.front = new Int32Array(n); this.diFront = new Int32Array(n).fill(-1);
    this.kotor = new Uint8Array(D.gh).fill(1); this.kontak = new Float32Array(n); const g = D.gw;
    this.d8 = [1, -1, g, -g, g + 1, g - 1, -g + 1, -g - 1];
    this.hitungUlang();
  }
  hitungUlang() {
    this.luas.fill(0); this.nFront = 0; this.diFront.fill(-1);
    const { D, milik } = this;
    for (let i = 0; i < D.n; i++) if (D.walk[i]) this.luas[milik[i]]++;
    for (let i = 0; i < D.n; i++) if (D.walk[i] && this.apakahFront(i)) { this.tambah(i); this.pulih.delete(i); } else if (D.walk[i] && this.utuh[i] < 1 && this.direbut[i] > -900) this.pulih.add(i);
  }
  musuh(a: number, b: number) { return this.perang[a * 64 + b] === 1; }
  private apakahFront(i: number) {
    const m = this.milik[i], w = this.D.walk;
    for (const d of this.d8) { const j = i + d; if (w[j] && this.perang[m * 64 + this.milik[j]]) return true; }
    return false;
  }
  private tambah(i: number) {
    if (this.diFront[i] >= 0) return; this.diFront[i] = this.nFront; this.front[this.nFront++] = i;
    if (this.kontak[i] < .05) { let m = 0; for (const d of this.d8) m = Math.max(m, this.kontak[i + d]); this.kontak[i] = m * .7; } // garis yang maju membawa geriginya
  }
  private buang(i: number) {
    const k = this.diFront[i]; if (k < 0) return;
    const l = this.front[--this.nFront]; this.front[k] = l; this.diFront[l] = k; this.diFront[i] = -1;
    this.laju[i] = 0; if (this.utuh[i] < 1 || this.kontak[i] > .02 || this.panas[i] > .01) this.pulih.add(i);
  }
  private segarkan(i: number) {
    if (!this.D.walk[i]) return;
    if (this.apakahFront(i)) { this.tambah(i); this.pulih.delete(i); } else this.buang(i);
  }
  tandaiY(y: number) { this.kotor[y] = 1; }
  semuaKotor() { this.kotor.fill(1); }

  /** Bobot tetangga mapan milik koalisi penyerang: 1 orto + 2 diagonal = 2.4 pada garis lurus. */
  bobot(i: number, a: number) {
    let w = 0; const { milik, utuh, perang } = this, own = milik[i], W = this.D.walk;
    for (let k = 0; k < 8; k++) {
      const j = i + this.d8[k]; if (!W[j]) continue; const m = milik[j];
      if (m === own || !perang[m * 64 + own]) continue;
      if (m !== a && perang[m * 64 + a]) continue;
      if (utuh[j] > .3) w += k < 4 ? ORTO : DIAG;
    }
    return w;
  }

  pindah(i: number, ke: number, hari: number, utuhAwal = .02) {
    const dari = this.milik[i]; if (dari === ke) return;
    this.luas[dari]--; this.luas[ke]++; this.milik[i] = ke; this.utuh[i] = utuhAwal; this.direbut[i] = hari; this.laju[i] = 0;
    this.segarkan(i); for (const d of this.d8) this.segarkan(i + d);
    if (this.diFront[i] < 0) this.pulih.add(i);
    this.tandaiY((i / this.D.gw) | 0);
    this.padaRebut(i, dari, ke);
  }

  serahkan(i: number, ke: number, tunda: number) { if (!this.alih.has(i) && this.milik[i] !== ke) this.alih.set(i, { ke, tunda }); }
  /** daftar serah terima yang belum selesai, untuk simpanan */ get daftarAlih(): [number, number, number][] { return [...this.alih].map(([i, q]) => [i, q.ke, Math.round(q.tunda * 1000) / 1000]); }
  /** ada serah terima yang belum selesai */ get sibukAlih() { return this.alih.size > 0; }
  /** masih ada sel milik negara ini yang menunggu diserahkan */ menunggu(nat: number) { for (const i of this.alih.keys()) if (this.milik[i] === nat) return true; return false; }
  /** sel ini sedang menunggu giliran diserahkan */ berpindah(i: number) { return this.alih.has(i); }
  /** negara yang menyerah tidak lagi menerima tanah */
  batalSerah(ke: number) { for (const [i, q] of this.alih) if (q.ke === ke) { this.alih.delete(i); if (this.diFront[i] < 0) this.pulih.add(i); } }
  /** Majukan medan sebesar dt hari. */
  langkah(dt: number, hari: number, penerima: (sel: number, a: number) => number) {
    const { D, front, laju, utuh, penyerang, panas } = this, gw = D.gw;
    const redam = Math.exp(-dt * 2.2), naik = 1 - Math.exp(-dt * 8);
    for (let k = this.nFront - 1; k >= 0; k--) {
      if (k >= this.nFront) continue;
      const i = front[k], v = laju[i];
      if (v > .05) {
        const a = penyerang[i], w = this.bobot(i, a); if (w < .69) continue;
        // kelengkungan: cekungan menutup cepat, jari tipis sulit menusuk, jadi tidak pernah ada bolong tersisa
        const kf = Math.min(2.6, Math.max(.3, w / 2.4));
        const dI = v * dt / D.sel * kf * (w > 4.6 ? 1.5 : 1);
        utuh[i] -= dI; { const p = Math.min(1, v * kf / 34); panas[i] = p > panas[i] ? panas[i] + (p - panas[i]) * naik : Math.max(p, panas[i] * redam); }
        this.tandaiY((i / gw) | 0);
        if (utuh[i] <= 0) {
          this.pindah(i, penerima(i, a), hari, Math.min(.3, -utuh[i] + .02));
          laju[i] = 0;
        }
      } else {
        if (panas[i] > .01) { panas[i] *= redam; this.tandaiY((i / gw) | 0); } else panas[i] = 0;
        if (utuh[i] < .985) { utuh[i] = Math.min(1, utuh[i] + dt * (hari - this.direbut[i] < 4 ? 1.7 : .05)); this.tandaiY((i / gw) | 0); }
      }
    }
    // sel yang sudah jauh dari front memulihkan diri
    if (this.pulih.size) for (const i of this.pulih) {
      utuh[i] = Math.min(1, utuh[i] + dt * 1.6); panas[i] *= redam; this.kontak[i] *= redam; this.tandaiY((i / gw) | 0);
      if (utuh[i] >= 1 && panas[i] < .01 && this.kontak[i] < .02) { panas[i] = this.kontak[i] = 0; this.pulih.delete(i); }
    }
    for (const [i, q] of this.alih) {
      if (this.diFront[i] >= 0) { this.alih.delete(i); continue; } if ((q.tunda -= dt) > 0) continue;
      this.pulih.delete(i); utuh[i] -= dt * 1.4; this.tandaiY((i / gw) | 0); if (utuh[i] <= 0) { this.alih.delete(i); this.pindah(i, q.ke, this.direbut[i], .02); }
    }
  }
}

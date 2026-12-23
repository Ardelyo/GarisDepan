/**
 * Gelombang pendudukan setelah sebuah negara menyerah.
 *
 * Wilayahnya tidak pernah berganti warna sekaligus: dari tepi yang bersentuhan dengan pemenang dihitung jarak ke
 * tiap sel (laut boleh dilewati, jadi pulau dan koloni kebagian giliran), lalu tepi pendudukan menyapu menurut jarak itu.
 * Keutuhan sel di depan sapuan surut bertahap, sehingga garis di layar meluncur seperti garis depan biasa.
 */
import type { Dunia } from './dunia';
import type { Medan } from './medan';

const EMBER = 64; // harus lebih besar dari ongkos langkah termahal
export class Gelombang {
  private jarak: Int32Array; private akar: Uint8Array; private em: number[][] = Array.from({ length: EMBER }, () => []); private isi = 0; private d = 0;
  private urut: number[] = []; private sisa = 0; private k = 0; private t0 = -1; private v = 0; private cari = 0; private tuntas: Uint8Array;
  constructor(private D: Dunia, private M: Medan, public nat: number, benih: { s: number; ke: number }[], private cadangan: number) {
    this.jarak = new Int32Array(D.n).fill(1 << 30); this.akar = new Uint8Array(D.n); this.tuntas = new Uint8Array(D.n);
    for (let i = 0; i < D.n; i++) if (M.milik[i] === nat) this.sisa++;
    for (const b of benih) this.tanam(b.s, b.ke, 0);
  }
  private tanam(s: number, ke: number, j: number) { if (j >= this.jarak[s]) return; this.jarak[s] = j; this.akar[s] = ke; this.em[j % EMBER].push(s); this.isi++; }
  /** cicil perhitungan jarak; true bila sapuan sudah boleh berjalan */
  private hitung(anggaran: number): boolean {
    const { D, M, jarak, nat, tuntas } = this, g = D.gw, d8 = M.d8;
    while (this.sisa > 0 && anggaran > 0) {
      if (!this.isi) { // tanah yang tak terjangkau dari mana pun: mulai dari salah satu selnya sendiri
        while (this.cari < D.n && (M.milik[this.cari] !== nat || tuntas[this.cari])) this.cari++;
        if (this.cari >= D.n) { this.sisa = 0; break; } this.tanam(this.cari, this.cadangan, this.d);
      }
      const e = this.em[this.d % EMBER]; if (!e.length) { this.d++; continue; }
      const i = e.pop()!; this.isi--; anggaran--; if (tuntas[i] || jarak[i] !== this.d) continue; tuntas[i] = 1;
      if (M.milik[i] === nat) { this.urut.push(i); this.sisa--; }
      const x = i % g, y = (i / g) | 0; if (x < 1 || y < 1 || x >= g - 1 || y >= D.gh - 1) continue;
      for (let q = 0; q < 8; q++) {
        const j = i + d8[q]; if (tuntas[j]) continue; const punya = M.milik[j] === nat; if (D.walk[j] && !punya) continue;
        const b = Math.max(4, Math.min(EMBER - 2, Math.round((q < 4 ? 10 : 14) * (D.walk[j] ? 1.05 / Math.max(.5, D.riak[j]) : .8)))); this.tanam(j, this.akar[i], this.d + b);
      }
    }
    return this.sisa <= 0;
  }
  /** Majukan sapuan. `pilih` menentukan pemilik baru tiap sel. true bila seluruh wilayah sudah berpindah. */
  langkah(hari: number, pilih: (sel: number, akar: number) => number): boolean {
    const { M, D, urut, jarak, nat } = this;
    if (this.t0 < 0) { if (!this.hitung(14000)) return false; const jauh = urut.length ? jarak[urut[urut.length - 1]] : 0; this.v = jauh / Math.max(2.2, Math.min(9, jauh / 330)) + 1; this.t0 = hari; return !urut.length; }
    const kini = (hari - this.t0) * this.v, L = 30;
    for (let z = this.k; z < urut.length; z++) {
      const i = urut[z], j = jarak[i]; if (j > kini + L) break;
      if (M.milik[i] !== nat) { if (z === this.k) this.k++; continue; }
      if (j <= kini) {
        const ke = pilih(i, this.akar[i]);
        if (D.walk[i]) M.pindah(i, ke, hari - 7, .3); else { M.milik[i] = ke; M.tandaiY((i / D.gw) | 0); }
        if (z === this.k) this.k++;
      } else if (D.walk[i]) { M.utuh[i] = Math.min(M.utuh[i], Math.max(.03, (j - kini) / L)); M.tandaiY((i / D.gw) | 0); }
    }
    if (this.k < urut.length) return false;
    // jaring pengaman: sel yang sempat jatuh ke negara ini sesudah jarak dihitung ikut disapu, bukan tertinggal sebagai bolong
    let ada = false; for (let i = 0; i < D.n; i++) if (M.milik[i] === nat && D.walk[i]) { let a = this.cadangan; for (const d of M.d8) { const j = i + d; if (D.walk[j] && M.milik[j] !== nat) { a = M.milik[j]; break; } } this.akar[i] = a; jarak[i] = Math.ceil(kini + L); urut.push(i); ada = true; }
    return !ada;
  }
}

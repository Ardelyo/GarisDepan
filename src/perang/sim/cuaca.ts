/**
 * Cuaca per sel untuk teater yang membentang dari khatulistiwa sampai Siberia: musim hujan menurut wilayah dan bulan,
 * dingin hanya di utara, sawah yang tergenang, rimba, dan tanah los. Eropa tetap memakai satu cuaca untuk seluruh peta.
 * Semua nilai diturunkan dari tanggal dan peta, jadi tidak ada yang perlu disimpan.
 */
import type { Dunia } from './dunia';
import type { AturanCuaca, LL } from './negara';

const ZONA = 4; // sel per petak lintang-bujur

/** titik di dalam poligon (koordinat apa pun, asal sama) */
export function dalamPoligon(x: number, y: number, p: [number, number][]) {
  let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d;
}
/** bujur dan lintang sebuah titik km, dari proyeksi majunya (iterasi Newton; cukup teliti untuk zona cuaca) */
export function balikProyeksi(f: (lon: number, lat: number) => [number, number], x: number, y: number, awal: LL): LL {
  let [a, b] = awal;
  for (let k = 0; k < 12; k++) {
    const [X, Y] = f(a, b), ex = x - X, ey = y - Y; if (Math.abs(ex) + Math.abs(ey) < .5) break; const e = .05, [x1, y1] = f(a + e, b), [x2, y2] = f(a, b + e);
    const p = (x1 - X) / e, q = (x2 - X) / e, r = (y1 - Y) / e, s = (y2 - Y) / e, d = p * s - q * r || 1e-9; a += Math.max(-25, Math.min(25, (ex * s - ey * q) / d)); b = Math.max(-80, Math.min(80, b + Math.max(-20, Math.min(20, (ey * p - ex * r) / d))));
  }
  return [a, b];
}

export class Cuaca {
  /** bujur dan lintang tiap petak 40 km */ readonly lon: Float32Array; readonly lat: Float32Array; readonly zw: number;
  /** nomor medan khusus + 1 per sel */ private los: Uint8Array;
  /** jadwal hujan: nomor wilayah + 1 per petak, dipakai bila peta tidak membawa jadwalnya */ private wil: Uint8Array;
  /** dataran yang terendam sesudah tanggul Sungai Kuning jebol */ private rendam: Uint8Array | null = null;
  private bulan = -1; private hujanWil: Float32Array; private dinginLat = 0; private genang = [0, 0];
  constructor(private D: Dunia, private A: AturanCuaca, f: (lon: number, lat: number) => [number, number]) {
    const g = D.gw, zw = this.zw = Math.ceil(g / ZONA), zh = Math.ceil(D.gh / ZONA); this.lon = new Float32Array(zw * zh); this.lat = new Float32Array(zw * zh); this.wil = new Uint8Array(zw * zh); this.los = new Uint8Array(D.n);
    let baris: LL = [108, 20];
    for (let y = 0; y < zh; y++) { let t = baris; for (let x = 0; x < zw; x++) { t = balikProyeksi(f, (x + .5) * ZONA * 10, (y + .5) * ZONA * 10, t); if (!x) baris = t; const z = y * zw + x; this.lon[z] = t[0]; this.lat[z] = t[1]; const w = A.hujan.findIndex(h => t[0] >= h.kotak[0] && t[0] < h.kotak[2] && t[1] >= h.kotak[1] && t[1] < h.kotak[3]); this.wil[z] = w + 1; } }
    A.medan.forEach((m, k) => {
      const p = m.poligon.map(q => f(q[0], q[1])), xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x0 = Math.max(0, Math.floor(Math.min(...xs) / 10)), x1 = Math.min(g - 1, Math.ceil(Math.max(...xs) / 10)), y0 = Math.max(0, Math.floor(Math.min(...ys) / 10)), y1 = Math.min(D.gh - 1, Math.ceil(Math.max(...ys) / 10));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (D.walk[y * g + x] && dalamPoligon((x + .5) * 10, (y + .5) * 10, p)) this.los[y * g + x] = k + 1;
    });
    this.hujanWil = new Float32Array(Math.max(A.hujan.length, D.basah?.length ?? 0) + 1);
  }
  /** dipanggil tiap langkah; hanya bekerja bila tanggalnya berganti */
  setel(t: Date) {
    const hari = Math.floor(t.getTime() / 864e5); if (hari === this.bulan) return; this.bulan = hari; const m = t.getUTCMonth(), d = (t.getUTCDate() - 1) / 30, b = m + d;
    // tiap bulan basah mulai dan berakhir dalam sebelas hari, jadi hujan datang bertahap
    const nilai = (basah: readonly number[]) => { const di = (q: number) => basah.includes((q + 12) % 12 + 1) ? 1 : 0, f = b - m; return f < .18 ? di(m - 1) + (di(m) - di(m - 1)) * (.5 + f / .36) : f > .82 ? di(m) + (di(m + 1) - di(m)) * ((f - .82) / .36) : di(m); };
    const J = this.D.basah, e = b + 11.5, m0 = Math.floor(e) % 12, f0 = e % 1; if (J) J.forEach((q, i) => { this.hujanWil[i + 1] = q[m0] * (1 - f0) + q[(m0 + 1) % 12] * f0; }); else this.A.hujan.forEach((h, i) => { this.hujanWil[i + 1] = nilai(h.bulan) * h.kuat; });
    this.genang[0] = nilai(this.A.sawah.utara); this.genang[1] = nilai(this.A.sawah.selatan);
    this.dinginLat = b >= 11 || b < 2 ? 1 : b >= 10 ? b - 10 : b < 3 ? 3 - b : 0;
  }
  setelBanjir(s: number[]) { this.rendam = new Uint8Array(this.D.n); for (const i of s) this.rendam[i] = 1; }
  private z(i: number) { const g = this.D.gw; return (((i / g) | 0) >> 2) * this.zw + ((i % g) >> 2); }
  /** 0..1 seberapa basah sel ini sekarang */
  basah(i: number) { const D = this.D; return D.hujan && D.muson && D.basah ? this.hujanWil[D.muson[i]] * D.hujan[i] / 255 : this.hujanWil[this.wil[this.z(i)]]; }
  /** 0..1 dinginnya sel ini sekarang */
  dingin(i: number) { if (!this.dinginLat) return 0; const [a, b] = this.A.dingin, t = (this.lat[this.z(i)] - a) / (b - a); return this.dinginLat * Math.max(0, Math.min(1, t)); }
  /** 0..1 dinginnya puncak pegunungan: lebih jauh ke selatan daripada dataran, tetapi tidak sampai tropis. Hanya untuk warna peta */
  gunungDingin(i: number) { return this.dinginLat * Math.max(0, Math.min(1, (this.lat[this.z(i)] - 24) / 6)); }
  /** 0..1 sawah tergenang */
  sawah(i: number) { const s = this.D.sawah; return s ? s[i] / 255 * this.genang[this.lat[this.z(i)] >= this.A.sawah.batas ? 0 : 1] : 0; }
  /** pengali laju garis depan di sel ini */
  laju(i: number) { const A = this.A, k = this.los[i], b = this.basah(i); return (1 - (1 - A.lajuHujan) * b * (b > 0 ? 1 - .5 * Math.max(this.D.rel[i], this.D.jalan[i]) / 255 : 1)) * (1 - (1 - A.lajuDingin) * this.dingin(i)) * (1 - (1 - A.lajuSawah) * this.sawah(i)) * (k ? A.medan[k - 1].laju : 1) * (1 - (1 - A.lajuRimba) * this.rimba(i)) * (this.rendam?.[i] ? .3 : 1); }
  /** 0..1 rimba tropis tanpa jalan */
  private rimba(i: number) { const D = this.D; return this.lat[this.z(i)] < 26 && D.jalan[i] < 120 && D.rel[i] < 120 ? D.hutan[i] / 255 : 0; }
  /** pengali pertahanan medan khusus */
  tahan(i: number) { const k = this.los[i]; return (k ? this.A.medan[k - 1].tahan : 1) * (this.rendam?.[i] ? 1.7 : 1); }
  /** pengali daya lapis baja: rimba tropis dan sawah tergenang mengikat tank ke jalan */
  tank(i: number) { const D = this.D, j = D.jalan[i] > 120 || D.rel[i] > 120, r = this.lat[this.z(i)] < 26 ? D.hutan[i] / 255 : 0; return 1 - (1 - this.A.tank) * (j ? .4 : 1) * Math.max(r, this.sawah(i)); }
}

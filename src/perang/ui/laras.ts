/**
 * Resolusi adaptif peta. Jarak antar-bingkai saja menipu: layar yang dikunci 30 fps (hemat daya) tampak sama dengan GPU yang kewalahan.
 * Jadi biaya kerja diukur, dan tiap penurunan adalah percobaan: bila bingkai tidak menjadi lebih cepat, resolusi dikembalikan dan
 * percobaan berikutnya ditunda makin lama. Murni logika supaya bisa diuji dengan model GPU.
 */
const JENDELA = 36, LAMBAT = 21, LANCAR = 18.2, TUNDA0 = 60_000, TUNDA_MAKS = 960_000;
const median = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] ?? 0; };

export class Laras {
  skala = 1; /** pengali jumlah efek 0..1, turun saat CPU yang penuh */ hemat = 1; /** berapa kali resolusi berubah, untuk pengukuran */ ubah = 0;
  private jarak: number[] = []; private kerja: number[] = []; private gpu: number[] = []; private lewati = 0; private t = 0;
  private uji: { dari: number; m: number; turun: boolean } | null = null; private bolehTurun = 0; private bolehNaik = 0; private tundaTurun = TUNDA0; private tundaNaik = TUNDA0; private lancar = 0;
  constructor(readonly min = .5) {}
  /** jeda, layar menu, atau kembali dari latar: ukuran yang terkumpul tidak lagi bermakna */
  lupakan() { this.jarak.length = this.kerja.length = this.gpu.length = 0; this.lewati = 6; }
  private pakai(s: number) { this.skala = Math.max(this.min, Math.min(1, Math.round(s * 100) / 100)); this.ubah++; this.lupakan(); }

  /** ms antar-rAF, ms kerja CPU di bingkai ini, dan ms GPU bila perangkat bisa mengukurnya */
  catat(jarak: number, kerja: number, gpu?: number) {
    this.t += jarak; if (gpu !== undefined) this.gpu.push(gpu); if (this.lewati > 0) { this.lewati--; return; } if (jarak > 250) return;
    this.jarak.push(jarak); this.kerja.push(kerja); if (this.jarak.length < JENDELA) return;
    const m = median(this.jarak), k = median(this.kerja), g = this.gpu.length > 3 ? median(this.gpu) : -1; this.jarak.length = this.kerja.length = this.gpu.length = 0;
    this.hemat = k > 24 ? .4 : k > 14 ? .7 : Math.min(1, this.hemat + .15);
    const u = this.uji;
    if (u) {
      this.uji = null;
      if (u.turun && m > u.m * .88) { this.bolehTurun = this.t + this.tundaTurun; this.tundaTurun = Math.min(TUNDA_MAKS, this.tundaTurun * 2); this.pakai(u.dari); return; }
      if (!u.turun && (m > LAMBAT && m > u.m * 1.12)) { this.bolehNaik = this.t + this.tundaNaik; this.tundaNaik = Math.min(TUNDA_MAKS, this.tundaNaik * 2); this.pakai(u.dari); return; }
    }
    if (m > LAMBAT) {
      this.lancar = 0; if (this.skala <= this.min || this.t < this.bolehTurun) return;
      // CPU yang menghabiskan bingkai, atau GPU terbukti longgar: resolusi bukan masalahnya
      if (k > m * .7 || (g >= 0 && g < Math.min(13, m * .6))) return;
      // separuh piksel sekaligus: langkah kecil bisa tertelan pembulatan vsync dan disangka gagal
      this.uji = { dari: this.skala, m, turun: true }; this.pakai(this.skala * .7);
    } else if (this.skala < 1 && m < LANCAR && this.t > this.bolehNaik) {
      // naik hanya setelah ~10 detik mulus, dan bila GPU terukur masih punya ruang
      if ((this.lancar += JENDELA * m) < 10_000) return; this.lancar = 0; const s = Math.min(1, this.skala + .1); if (g >= 0 && g * (s / this.skala) ** 2 > 13) return;
      this.uji = { dari: this.skala, m, turun: false }; this.pakai(s);
    }
  }
}

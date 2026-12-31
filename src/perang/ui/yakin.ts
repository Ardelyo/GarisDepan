/** Tombol dua langkah: ketukan pertama bertanya, ketukan berikutnya baru menjalankan. Dipakai untuk semua perintah yang tidak bisa ditarik kembali. */
import { tr } from '../bahasa/bahasa';
import { el } from './dasar';
/** ms sesudah pertanyaan tampil, dan ms tanpa ketukan sama sekali, sebelum "ya" diterima */
export const JEDA_TANYA = 700, JEDA_TENANG = 350;
/**
 * Ketuk ganda pada tombol yang berganti tulisan di tempat yang sama tidak boleh berarti setuju: pemain belum sempat membaca.
 * Ketukan yang terlalu cepat ditelan, dan ikut memperpanjang masa tunggu, jadi ketukan beruntun (atau Enter yang ditahan) tidak pernah lolos.
 */
export class Yakin {
  private tanya = -1; private akhir = 0;
  get bertanya() { return this.tanya >= 0; }
  /** @param ketuk saat jari menyentuh; @param kini saat ini. Dibedakan supaya ketukan yang antre di belakang bingkai berat tetap dihitung cepat. */
  tekan(ketuk: number, kini = ketuk): 'tanya' | 'abai' | 'ya' {
    if (this.tanya < 0) { this.tanya = this.akhir = kini; return 'tanya'; }
    const cepat = ketuk - this.tanya < JEDA_TANYA || ketuk - this.akhir < JEDA_TENANG; this.akhir = Math.max(this.akhir, ketuk); return cepat ? 'abai' : 'ya';
  }
}
/** @param tanya isi tombol sesudah ketukan pertama */
export function tombolYakin(kelas: string, isi: (Node | string)[] | string, tanya: () => (Node | string)[], aksi: () => void) {
  const y = new Yakin(), b = el('button', kelas, isi, { type: 'button' });
  b.addEventListener('click', e => { e.stopPropagation(); const h = y.tekan(e.timeStamp, performance.now()); if (h === 'ya') aksi(); else if (h === 'tanya') { b.classList.add('yakin', 'menahan'); b.replaceChildren(...tanya().map(q => typeof q === 'string' ? tr(q) : q)); setTimeout(() => b.classList.remove('menahan'), JEDA_TANYA); } }); return b;
}

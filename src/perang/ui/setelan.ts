/** Layar Setelan: tulisan langsung di atas gelapnya peta, dibuka dari menu utama dan dari jeda. Setiap pilihan berlaku seketika. */
import { BAHASA, bahasa, type Bahasa } from '../bahasa/bahasa';
import { setel, ubah, ulangPetunjuk, type Kunci } from '../setelan';
import { el, ikon, tombol } from './dasar';
import { tombolYakin } from './yakin';
export interface Aksi {
  tutup(): void; klik(): void; gantiBahasa(b: Bahasa): void; /** bunyi contoh sesudah volume digeser */ contoh(k: Kunci): void;
  bagikan(): Promise<void>; /** hanya dari menu utama: perang yang berjalan akan menimpa hasilnya */ data?: { ambil(): Promise<'batal' | 'salah' | { ringkas: string; pasang: () => Promise<void> }>; hapus(): Promise<void> };
}
export function layarSetelan(a: Aksi): HTMLElement {
  const jajar = (judul: string, opsi: string[], kini: number, f: (i: number) => void, ket = '', asli = false) => {
    const g = el('div', 'pilih-setelan'); opsi.forEach((q, i) => { const b = tombol('', asli ? '' : q, () => { if (b.getAttribute('aria-pressed') === 'true') return; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); f(i); a.klik(); }); if (asli) b.textContent = q; b.setAttribute('aria-pressed', String(i === kini)); g.append(b); });
    g.setAttribute('role', 'group'); const r = el('div', 'baris-setelan', [el('div', '', [el('b', '', judul), ket && el('p', '', ket)]), g]); g.setAttribute('aria-label', r.querySelector('b')!.textContent!); return r;
  };
  const pilih = (k: Kunci, judul: string, opsi: string[], ket = '', urut = opsi.map((_, i) => i)) => jajar(judul, opsi, urut.indexOf(setel(k)), i => ubah(k, urut[i]), ket);
  const geser = (k: Kunci, judul: string) => {
    const i = el('input', '', '', { type: 'range', min: '0', max: '10', step: '1' }), n = el('span'); i.value = String(setel(k)); const tulis = () => { n.textContent = `${+i.value * 10}%`; i.style.setProperty('--isi-geser', `${+i.value * 10}%`); }; tulis();
    i.addEventListener('input', () => { ubah(k, +i.value); tulis(); }); i.addEventListener('change', () => a.contoh(k)); const r = el('div', 'baris-setelan geser', [el('b', '', judul), n, i]); i.setAttribute('aria-label', r.querySelector('b')!.textContent!); return r;
  };
  const bagian = (judul: string, isi: HTMLElement[]) => el('section', '', [el('h3', '', judul), ...isi]);
  const kabar = el('p', 'kabar-setelan'); kabar.setAttribute('role', 'status'); const lapor = (t: string) => { kabar.replaceChildren(el('span', '', t)); };
  const buat = (judul: string, ket: string, b: HTMLElement) => el('div', 'baris-setelan', [el('div', '', [el('b', '', judul), el('p', '', ket)]), b]);
  const data = [
    buat('Petunjuk', 'Tampilkan lagi semua petunjuk pertama kali.', tombol('garis', 'Munculkan', () => { ulangPetunjuk(); a.klik(); lapor('Petunjuk akan muncul lagi di perang berikutnya.'); })),
    buat('Simpan ke berkas', 'Perang, rekor, dan setelanmu dalam satu berkas.', tombol('garis', 'Bagikan', () => { a.klik(); a.bagikan().catch(e => { console.error(e); lapor('Berkas tidak bisa dibuat.'); }); })),
  ];
  if (a.data) { const D = a.data;
    const tempat = el('div', 'garis-tempat'), ambil = tombol('garis', 'Pilih berkas', () => { a.klik(); D.ambil().then(h => {
      if (h === 'batal') return; if (h === 'salah') { lapor('Berkas itu bukan simpanan Garis Depan yang utuh. Tidak ada yang diubah.'); return; }
      lapor(h.ringkas); tempat.replaceChildren(tombolYakin('garis', 'Pasang', () => ['Ya, ganti'], () => { h.pasang().then(() => { lapor('Simpanan sudah dipasang.'); tempat.replaceChildren(ambil); }, e => { console.error(e); lapor('Simpanan itu tidak bisa dipasang.'); }); }));
    }, e => { console.error(e); lapor('Berkas tidak bisa dibaca.'); }); }); tempat.append(ambil);
    data.push(buat('Ambil dari berkas', 'Mengganti perang dan setelan di perangkat ini.', tempat), buat('Hapus semua data', 'Perang, rekor, dan setelan di perangkat ini.', tombolYakin('garis bahaya', 'Hapus', () => ['Ya, hapus semua'], () => { D.hapus().catch(e => { console.error(e); lapor('Data tidak bisa dihapus.'); }); })));
  }
  const L = el('div', 'setelan', [el('div', 'setelan-atas', [tombol('balik', [ikon('balik', 26)], a.tutup, 'Kembali'), el('h2', '', 'Setelan')]), el('div', 'setelan-isi', [
    bagian('Bahasa', [jajar('Bahasa permainan', BAHASA.map(b => b[1]), BAHASA.findIndex(b => b[0] === bahasa()), i => a.gantiBahasa(BAHASA[i][0]), '', true)]),
    bagian('Suara', [pilih('gd-suara', 'Semua suara', ['Nyala', 'Mati'], '', [1, 0]), geser('gd-vol-efek', 'Ledakan dan tembakan'), geser('gd-vol-suasana', 'Suasana perang'), geser('gd-vol-antarmuka', 'Tombol dan pensil')]),
    bagian('Tampilan', [
      pilih('gd-tema', 'Tampilan peta', ['Operasi', 'Atlas', 'Satelit']), pilih('gd-huruf', 'Ukuran tulisan', ['Kecil', 'Biasa', 'Besar'], 'Menu, kartu, dan kabar. Nama di peta tidak berubah.'),
      pilih('gd-warna', 'Warna pihak', ['Negara', 'Biru dan jingga'], 'Biru dan jingga lebih mudah dibedakan bila kamu buta warna.'), pilih('gd-efek', 'Efek tempur', ['Penuh', 'Hemat', 'Mati']),
      pilih('gd-gerak', 'Gerakan layar', ['Ikut HP', 'Dikurangi']), pilih('gd-fps', 'Gambar per detik', ['60', '30'], '30 lebih hemat baterai.')]),
    bagian('Kendali', [
      pilih('gd-getar', 'Getar', ['Nyala', 'Mati'], '', [1, 0]), pilih('gd-kidal', 'Tombol untuk tangan', ['Kanan', 'Kiri']), pilih('gd-awal', 'Kecepatan awal', ['Terakhir', '1×', '2×', '4×']),
      pilih('gd-jeda-kabar', 'Jeda sendiri', ['Mati', 'Saat genting', 'Tiap kabar'], 'Waktu berhenti begitu kabarnya muncul.')]),
    bagian('Data', [...data, kabar]),
    bagian('Kredit', [el('p', 'kredit', 'Dibuat oleh Ardelyo.'), el('p', 'kredit', 'Suara dan efek dari pembuat yang melepas karyanya bebas pakai (CC0): qubodup, NenadSimic, William Hector, Joseph Sardin (BigSoundBank), Kenney, dan penyumbang OpenGameArt.')]),
  ])]);
  L.addEventListener('pointerdown', e => e.stopPropagation()); return L;
}

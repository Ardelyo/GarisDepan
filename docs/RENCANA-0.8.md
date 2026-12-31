# Rencana 0.8 dan 0.9: bahasa, setelan, misi, dan perang bebas

Status (31 Desember 2026): **disetujui pemilik**. Bagian 1 dan 2 (versi 0.8) serta bagian 3 dan 4 (versi 0.9) sudah dibangun. Keputusan pemilik: misi dan perang bebas dipilih **di bola dunia**.

## Tujuan

- Orang di luar Indonesia bisa bermain.
- Pemain mengatur suara, tampilan, kendali, dan perangnya sendiri.
- Ada alasan untuk kembali: misi pendek dengan tujuan jelas dan nilai.

Bukan tujuan: multiplayer, akun, toko, iklan, energi, atau hadiah harian. Keputusan terkunci di `KONSEP.md` tetap berlaku: tombol alat mengambang, tanpa panel kertas baru, Rokkitt dan Barlow, nada netral, dan kekerasan terhadap warga atau tawanan tidak pernah dinilai.

## Yang ditemukan di kode

| Hal | Keadaan |
| --- | --- |
| Teks | Sekitar 900 kalimat unik dan 250 kalimat berisi angka atau nama, kira-kira 5.800 kata, tertanam langsung di kode. Hitungan otomatis; sebagian nama tempat dan satuan ikut terhitung. |
| Angka dan tanggal | Format `id-ID` ditulis langsung di beberapa tempat |
| Huruf | Paket Barlow dan Rokkitt yang dipakai hanya memuat Latin, Latin tambahan, dan Vietnam. Jepang, Tionghoa, Rusia, dan Arab butuh huruf lain. |
| Logika yang membaca teks | `sim/npc.ts:141` (`Usir`), `permainan.ts:199` (`Perlawanan `), `render/kota.ts` (`Jembatan `, `Jalan`, `Raya`). Menerjemahkan di dalam simulasi akan merusaknya. |
| Setelan | Tema peta, suara nyala/mati, getar, inisiatif. Hanya terbuka saat perang berjalan, tidak ada di menu utama. |
| Tujuan perang | Mesin sudah mengenal pegang kota N hari, bertahan sampai tanggal, kota yang harus dipegang (`Menang`), dan nilai terhadap sejarah (`Peran`) |
| Pengatur kesulitan | Sudah ada: kekuatan lawan, keberanian NPC, jumlah operasi serentak |

## 1. Bahasa (0.8)

| Cara | Untung | Rugi |
| --- | --- | --- |
| **A. Teks Indonesia menjadi kunci, diterjemahkan di tempat tampil** (dipilih) | Perubahan kode kecil, kode tetap terbaca, teks tanpa terjemahan tetap tampil dalam bahasa Indonesia | Mengubah kalimat asli harus mengubah kunci di kamus; dijaga uji |
| B. Kunci bernama, `menu.lanjut` | Lazim di alat penerjemah | Menulis ulang lebih dari seribu tempat, kode sulit dibaca |
| C. Pustaka i18n | Aturan jamak lengkap | Menambah ukuran; kebutuhan jamaknya sudah dilayani `Intl` |

- Terjemahan hanya terjadi **saat ditampilkan**. Simulasi dan simpanan tetap memakai teks asli, jadi hasil perang dan simpanan lama tidak berubah, dan bahasa bisa diganti di tengah perang.
- Gelombang pertama: **Indonesia dan Inggris**. Bawaan mengikuti bahasa HP; selain Indonesia dan Melayu memakai Inggris.
- Gelombang kedua, sesudah kalimatnya stabil: bahasa berhuruf Latin (misalnya Melayu, Spanyol, Portugis, Prancis, Jerman, Turki, Vietnam). Jepang dan lainnya menunggu pilihan huruf.
- Nama tempat tetap nama zamannya. Eropa sudah punya nama Inggris di data peta.
- Pemilihan bahasa ada di dalam game, sebab setelan bahasa per aplikasi baru ada sejak Android 13. Belum dipastikan apakah WebView mengikuti setelan itu.
- Mode klasik tetap berbahasa Indonesia pada gelombang pertama.
- Penjaga: uji gagal bila kalimat tidak punya terjemahan atau tempat isiannya (`{n}`) berbeda. Kalimat sejarah perlu dibaca penutur asli sebelum rilis.

## 2. Menu dan setelan (0.8)

```
Garis
Depan
                      Layar Setelan (tulisan di atas bola dunia yang gelap)
[ Lanjutkan      ]    Bahasa      Indonesia · English
Misi                  Suara       efek ▬▬▬○  latar ▬▬○  antarmuka ▬○
Perang bebas          Tampilan    tema, ukuran tulisan, efek, gerak, warna kubu
Setelan               Kendali     getar, tangan kiri, kecepatan awal, jeda otomatis
Mode giliran          Data        ulangi petunjuk, ekspor/impor simpanan, hapus, kredit
```

Satu layar dipakai dari menu utama dan dari menu jeda. Semua pilihan langsung terasa dan tersimpan.

| Setelan | Pilihan |
| --- | --- |
| Suara | Tiga volume terpisah: efek, latar perang, antarmuka |
| Ukuran tulisan | Kecil, biasa, besar |
| Efek tempur | Penuh, hemat, mati |
| Gerak | Biasa, dikurangi (juga mengikuti setelan HP) |
| Warna kubu | Biasa, aman buta warna |
| Batas gambar | 60 atau 30 per detik, untuk menghemat baterai |
| Tangan kiri | Urutan tombol alat dan kendali dicerminkan |
| Jeda otomatis | Mati, saat genting, setiap kabar besar |
| Kecepatan awal | 1×, 2×, 4× |

Yang dibangun: teks di kode tetap Indonesia. `src/perang/bahasa/bahasa.ts` menerjemahkannya di fungsi pembuat elemen dan penulis kanvas dengan kamus `en-layar.txt`, `en-nama.txt`, dan `en-sejarah.txt`. `tests/bahasa.test.ts` mengumpulkan semua kalimat dari kode dan gagal bila ada yang belum punya terjemahan.

## Bola dunia sebagai tempat memilih (0.9)

Menu utama sudah menampilkan bola dunia dengan empat medan. Di 0.9 bola itu menjadi peta kemajuan:

1. **Mulai misi** membuka bola dunia. Tiap misi adalah satu titik di tempat aslinya: Vyborg, Surabaya, Singapura, Nanking, dan seterusnya.
2. Geser untuk memutar bola, cubit untuk mendekat. Titik yang berdekatan (Surabaya, Jawa) menyatu menjadi satu titik berangka, lalu terpisah saat didekati.
3. Titik menunjukkan keadaan dengan **bentuk**, bukan warna saja: terkunci, terbuka, dan selesai dengan satu sampai tiga bintang.
4. Mengetuk titik memutar bola ke sana dan menampilkan nama, tanggal, tiga tujuan, dan tombol **Mulai** di bawah, sebagai tulisan di atas bola seperti menu sekarang.
5. **Perang bebas** ada di bola yang sama: ketuk wilayah medan, pilih perang dan negara, lalu buka **Atur perang**.
6. Tombol **Berikutnya** dan **Sebelumnya** berpindah antartitik, supaya pembaca layar dan jari yang sulit menggeser tetap bisa memilih.

Pemeriksaan: semua titik bisa diketuk di layar 360x640 (sasaran minimal 44 px), dan bola tetap lancar di emulator.

## 3. Misi (0.9)

Satu misi = skenario yang ada + negara atau komando + batas waktu + tiga tujuan: **utama**, **cepat**, dan **hemat korban**. Tiap tujuan memberi satu bintang. Misi berikutnya terbuka setelah tujuan utama tercapai. Semua perang yang sekarang ada tetap terbuka di Perang bebas.

| Operasi | Misi |
| --- | --- |
| Latihan | Panah pertama (Vyborg) · Panah di gurun (Tobruk) · Menahan garis (Helsinki) |
| Surabaya 1945 | Tahan Viaduk · Garis Tunjungan · Keluar lewat Wonokromo |
| Nusantara 1942 | Jalan ke Singapura · Jawa sesudah 8 Maret (Bandung) · Turun ke Kuala Lumpur |
| Tiongkok 1937 | Shanghai · Celah ke Taiyuan · Nanking |
| Front Timur 1941 | Pelabuhan Odessa · Jalan ke Leningrad |

Isinya di `src/perang/sim/daftar-misi.ts`, mesinnya di `src/perang/sim/misi.ts`. Untuk mengukur ulang: `npx vite-node tools/misi.ts <id> <benih,benih>`.

Yang dirancang tetapi tidak masuk, karena tidak lolos ukuran di bawah:

- **Krembangan, Bataan, Kiev, Peiping, Warsawa, dan Hankow:** pemain yang diam kadang tetap menang, atau pemain uji sering kalah.
- **Menjepit:** jumlah pasukan yang tertawan terlalu berubah-ubah antarpermainan.
- **Balas malam hari dan rusak ladang minyak:** belum diuji.

- **Batas jujur:** misi memakai tujuh susunan awal yang sudah ada. Misi dari tanggal lain, misalnya Stalingrad, butuh riset garis depan dan susunan pasukan baru.
- Angka batas waktu dan korban ditentukan dari permainan otomatis tanpa layar. Sebuah misi baru masuk bila punya naskah uji yang menang di tingkat Seimbang, dan diam saja membuatnya kalah.
- Kemajuan disimpan di perangkat dan ikut dalam ekspor simpanan.

## 4. Perang bebas (0.9)

Dibuka dari bola dunia (lihat di atas). Sebelum mulai: kekuatan lawan, keberanian lawan, pasukan awal, laju pasukan baru, warna negaramu, dan tanpa batas waktu. Aturannya ikut tersimpan bersama perangnya. Perang yang diubah tidak mencatat rekor.

## Urutan dan pemeriksaan

1. 0.7.0 (PR 10) digabung lebih dulu, terpisah dari pekerjaan ini.
2. 0.8 (selesai dibangun): kamus dan penjaganya, layar Setelan, terjemahan Inggris, halaman toko, dan kebijakan privasi.
3. 0.9 (selesai dibangun): titik misi di bola dunia, mesin misi, lima operasi, dan perang bebas.

Tiap tahap: seluruh uji lama tetap lulus, simpanan 0.7.0 tetap terbuka, hasil simulasi dengan benih yang sama tidak berubah, dan tampilan diperiksa pada 360x640, 412x915, dan 915x412 dalam kedua bahasa.

## Risiko

| Risiko | Penanganan |
| --- | --- |
| Kalimat Inggris lebih panjang dan terpotong | Diperiksa di tiga ukuran layar |
| Terjemahan sejarah keliru nada | Dibaca penutur asli; daftar istilah ditetapkan dulu |
| Misi terlalu mudah atau mustahil | Naskah uji menang dan uji diam |
| Setelan terlalu banyak | Hanya yang di tabel di atas; tambahan menunggu permintaan pemain |

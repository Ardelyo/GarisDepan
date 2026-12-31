# Konsep GARIS DEPAN

Konsep yang berlaku per 31 Desember 2026, versi 0.9.0. Kalau dokumen ini berbeda dengan kode, kodenya yang benar.

- Cara main dan pemasangan: [README](../README.md).
- Cara kerja mesin perang: [ANALISIS.md](ANALISIS.md).
- Rencana awal (arsip): [RENCANA.md](RENCANA.md).
- Catatan riset dan usulan: [riset/](riset/README.md). Isinya bukan keadaan game.

## Visi

Strategi perang real-time untuk satu pemain melawan NPC di HP. Pemain menggambar panah dan garis. Garis depan maju sedikit demi sedikit seperti di video peta perang.

Permintaan inti pemilik:

- Garis depan tidak boleh mendadak bolong.
- Geraknya cair.
- Perangnya terasa realistis.
- Pasukannya terinci.
- Tampilannya tidak generik.

Ini sasaran yang terus dijaga, bukan daftar yang sudah selesai. Kekurangannya dicatat di bagian akhir.

## Keputusan yang sudah dikunci

### Permainan

- Permainan utama real-time, bisa dijeda, satu pemain melawan NPC. Permainan giliran yang lama tetap ada sebagai [mode klasik](KLASIK.md).
- Nada netral dan hormat terhadap semua bangsa. Kekerasan terhadap warga dan tawanan tidak bisa dimainkan dan tidak menambah nilai.
- Peta khusus memakai mesin yang sama. Arti satu satuan mesin (jarak, jam, jumlah orang) ditentukan tiap medan lewat blok `skala` (`src/perang/sim/skala.ts`).
- Menambah medan baru tidak boleh mengubah simulasi medan lama tanpa disengaja.

### Tampilan (keputusan pemilik, final)

- Tombol alat mengambang di atas peta berupa lambang, tanpa pita atau kertas di belakangnya.
- Tanggal, kekuatan, dan kabar berupa tulisan biasa di atas peta.
- Notifikasi tanpa latar kontras. Warna latarnya `--kabut`, mengikuti tema.
- Tampilan menyesuaikan ukuran layar.
- Tidak boleh ada panel "kertas" baru.
- Kendali kanan atas dan kartu tetap bergaya terang lama.

Catatan dari kode: `src/perang/ui/gaya.css` menggambar bayangan lembut yang memudar, bukan panel. Yang di belakang tulisan kiri atas (`.kiri-atas::before`) dan tombol alat (`.dok::before`) sudah ada di tampilan lama yang diminta pemilik untuk dikembalikan (commit `e6e0546`), jadi dipertahankan. Layar pilih komando (`.komando::before`, `.komando-bawah::before`) dan kalimat pembuka perang (`.pembuka::before`) juga memakai bayangan serupa.

### Rupa dan kata

- Tanpa rupa buatan mesin: tanpa gradien hias, emoji, huruf besar semua di atas judul, garis kiri berwarna, atau kartu seragam.
- Huruf Rokkitt dan Barlow.
- Tiga tema peta: Operasi, Atlas, Satelit.
- Layar acuan: 360x640, 412x915, dan 915x412.

## Asia terlalu besar

Pertanyaan pemilik: peta Asia besar, bagaimana supaya besarnya tidak menjadi masalah.

Jawabannya bukan memotong peta. Pemain diberi bagian seukuran layar dan diantar ke tempat yang genting.

| Cara | Isinya | Sudah ada di |
| --- | --- | --- |
| Komando | Pemain memimpin satu bagian, sisanya dijalankan jenderal. Bisa **Ambil alih** atau **Serahkan**. Memimpin seluruh negara tetap bisa. | Nusantara 1942 (Belanda, Britania, Jepang, Amerika Serikat). Di Asia Tenggara 1941 hanya Jepang dan Britania. |
| Daftar front | Tulisan di atas peta, paling banyak empat baris, diketuk untuk terbang ke sana. | Asia dan Nusantara 1942 |
| Kamera | Permainan dibuka membingkai komando yang dipilih dan lawan terdekatnya. | Medan yang punya komando |
| Tunggu | Hari yang sepi dipercepat, kembali ke 1× saat pemain dibutuhkan. | Nusantara 1942 |
| Tujuan per babak | Satu kalimat tentang tugas saat ini, dinilai terhadap tanggal sejarah. | Nusantara 1942 |
| Peta khusus | Medan yang lebih kecil, dimainkan tersendiri. | Surabaya 1945 dan Nusantara 1942 |

Tawaran "mainkan pertempurannya" dari peta besar ke peta khusus baru usulan, belum ada di kode.

## Tiga ukuran peta

| Ukuran | Contoh | Petak | Keadaan |
| --- | --- | --- | --- |
| Benua | Eropa, Asia | 10 km | Sudah dibangun |
| Pulau dan kepulauan | Asia Tenggara (Nusantara 1942) | 5 km | Sebagian. Peta kawasan kepulauan sudah ada. Peta satu pulau belum. |
| Kota | Surabaya | 100 m | Sudah dibangun untuk Surabaya |

## Status per medan

"Selesai" berarti bisa dimainkan dengan isi yang direncanakan, bukan berarti bebas masalah atau sudah diuji di HP.

| Medan | Skenario | Status | Catatan |
| --- | --- | --- | --- |
| Eropa | Front Timur (1941), Eropa 1939 | Selesai | Tanpa komando dan daftar front |
| Asia | Tiongkok 1937, Asia Tenggara 1941 | Sebagian | Komando hanya di 1941 untuk Jepang dan Britania. Tanpa Tunggu dan tujuan per babak. |
| Surabaya | Surabaya 1945, Viaduk ke Wonokromo | Selesai | Hanya Republik yang dimainkan |
| Asia Tenggara 1942 | Nusantara 1942 | Sebagian | Bisa dimainkan; lihat kekurangan di bawah |
| Asia Tenggara modern | Olah Yudha | Belum | Belum dimulai |
| Mode klasik | Peta acak 2-8 pemain | Selesai | Alamat `#klasik`, terpisah dari medan di atas |

## Status per fitur

| Fitur | Status | Catatan |
| --- | --- | --- |
| Perintah Serang dan Bertahan dengan goresan | Selesai | |
| Garis depan kontinu, pasokan, kepungan | Selesai | Lihat kekurangan soal lubang di Surabaya |
| Komando | Sebagian | Nusantara 1942, dan sebagian Asia Tenggara 1941 |
| Daftar front | Sebagian | Asia dan Nusantara 1942 |
| Tunggu dan tujuan per babak | Sebagian | Hanya Nusantara 1942 |
| Ungsikan lewat pelabuhan, rusak ladang dan kilang minyak | Selesai | Nusantara 1942. Pengungsian diperintah per satuan. |
| Keluar kota, serangan malam | Selesai | Surabaya |
| Tema Operasi, Atlas, Satelit | Selesai | Ada kekurangan rupa di tema Satelit |
| Simpan otomatis | Selesai | Satu perang sebelumnya masih bisa dibuka. Bisa disalin ke berkas dan dimuat lagi lewat Setelan. |
| Bahasa Indonesia dan Inggris | Selesai | Mengikuti bahasa HP, bisa diganti di tengah perang. Terjemahan Inggris belum dibaca penutur asli. Mode klasik tetap Indonesia. |
| Layar Setelan | Selesai | Bahasa, tiga volume, ukuran tulisan, efek, gerak, warna aman buta warna, 30/60 gambar per detik, tangan kiri, kecepatan awal, jeda otomatis, data |
| Misi di bola dunia | Selesai | 14 misi dalam lima operasi. Batasnya diukur dengan pemain otomatis, belum dengan orang. |
| Perang bebas dan Atur perang | Selesai | Enam pengaturan; di Surabaya hanya tiga yang berlaku. Perang yang diatur tidak mencatat rekor. |
| PWA (main tanpa internet) | Selesai | Belum diverifikasi di HP |
| APK Android | Sebagian | Bisa dibangun (juga AAB untuk Play). Jalan di emulator Android 14; belum diverifikasi di HP dan belum ada rilis bertag. Tanpa kunci rilis, APK ditandatangani kunci debug. |
| Web di GitHub Pages | Otomatis | Terbit dari `main` lewat `pages.yml` |
| Aplikasi Windows (Electron) | Belum diverifikasi | Skripnya ada di `package.json`; belum dicek untuk 0.6.1 |

**Belum pernah diverifikasi:** game berjalan di HP Android sungguhan. Di emulator Android 14, semua medan dan mode klasik sudah terbuka.

## Rencana yang belum dibangun

### Asia Tenggara modern: Olah Yudha

- Latihan rekaan: kubu Biru lawan kubu Jingga.
- Medannya pulau asli. Lawan tidak diberi nama negara.
- Memakai peta dasar Asia Tenggara yang sama.
- Aturan modern perlu dibuat dari awal.
- **Belum dimulai.** Belum ada kodenya.

### Peta pulau

Tarakan, Balikpapan, Ambon, Timor, Biak, dan Morotai. Belum ada yang dibuat sebagai peta tersendiri. Tarakan, Balikpapan, dan Ambon sudah muncul sebagai tempat di Nusantara 1942.

Menurut [catatan sejarah](riset/sejarah-indonesia.md), tidak semuanya cocok dengan permainan garis depan. Timor terutama perang gerilya, dan garis di Morotai nyaris diam.

### Revolusi 1945-49

Ambarawa, Bandung, Medan, Palembang, dan Yogyakarta. Belum ada yang dibuat; dari masa ini baru Surabaya. Catatan yang sama menilai Serangan Umum 1 Maret di Yogyakarta bukan perang garis, sehingga perlu bentuk main lain.

### Misi lain

Polandia, Peiping, Hankow, Krembangan, Bataan, serangan malam, perusakan ladang minyak, dan menjepit pasukan. Alasannya belum masuk ada di [RENCANA-0.8.md](RENCANA-0.8.md).

### Lain-lain

- Mulai 8 Desember 1941 untuk Nusantara (Malaya).
- Peta perang Indocina 1975-1979, rekomendasi kedua di [catatan Asia Tenggara masa kini](riset/asia-tenggara-modern.md). Belum ada kodenya.

## Kekurangan yang diketahui dan belum dibetulkan

Butir di bawah berasal dari pemeriksaan dan uji sebelumnya. Yang menyangkut data atau tulisan dicocokkan dengan kode 0.6.1. Yang menyangkut rasa main tidak diuji ulang untuk dokumen ini.

### Data dan sejarah Nusantara 1942

- Pendaratan Bali memakai "Pendarat Laut Sasebo". Seharusnya satu batalion Divisi ke-48 (Detasemen Kanemura).
- Detasemen Ito sudah siap di Davao sejak awal, sehingga bisa dipakai terlalu dini.
- Nama lapangan terbang Manado tertukar: Mapanget seharusnya Manado I, Langoan Manado II.
- Beberapa nama bukan nama 1942 atau tidak seragam: "Nusa Tenggara", "General Santos", "Siam" di samping "Thailand", "Borneo" di samping "Kalimantan".
- Nama masa kini tersimpan di data peta (bidang `k`) tetapi tidak pernah ditampilkan. Untuk Gunung Kerinci terbalik: yang tampil nama sekarang, "Gunung Indrapura" yang tersimpan.
- Menurut tinjauan data, Resimen KNIL ke-4 seharusnya di Magelang-Semarang, bukan Bandung (belum diverifikasi ulang ke sumber).

### Layar dan petunjuk

- Di Bataan pion masih menumpuk dan sulit dibaca. Kamera sudah dibuka lebih dekat, tetapi pion cadangan belum digabung.
- Tujuan menyebut tempat yang tidak ada di peta: Abucay, Orion, Bagac, Gunung Samat.
- Nama kota yang diperebutkan bisa tertutup pion.
- Di tema Satelit, sungai tampak seperti goresan hitam putus-putus dan tepi front bertitik-titik.
- Garis komando digambar mengelilingi setiap pulau kecil.
- Kabar umum bercampur dengan kabar milik pemain.
- Kabar "Serangan ke ... tuntas" bisa muncul saat garnisun masih bertempur.
- Tombol **Serahkan** tidak menyebut diserahkan kepada siapa. Penjelasannya baru muncul sesudahnya.

### Cara main

- Pemain di Jawa masih bisa kehilangan waktu persiapan. Tunggu sudah diperlambat dan armada diperingatkan seminggu sebelumnya, tetapi kabar besar di luar komando tidak memperlambat waktu dan tidak ada hitung mundur.
- Perintah mengungsi hanya per satuan. Tidak ada tombol untuk mengungsikan satuan di sekitar sekaligus.
- Bila Singapura lepas, layar akhir Persemakmuran menghitung satuan yang tertinggal sebagai hilang, tetapi orangnya tidak masuk angka "Tertawan atau hilang".
- Asia belum punya petunjuk per komando dan kalimat tujuan. Contoh perintah sekarang disaring agar tidak menunjuk ke luar komando (belum diverifikasi dalam permainan).

### Imbangan dan ukuran

- Bagian Sumatra sangat singkat. Layar pilih komando sendiri menyebutnya.
- Komando Kalimantan dan Timur Besar masih terlalu lebar (108,6 sampai 131,5 BT).
- Malaya di tingkat Berat belum pernah dimenangkan dalam uji (belum diverifikasi ulang sesudah 0.6.1).
- Bagian Sumatra serta Kalimantan dan Timur Besar belum punya naskah uji yang menang (catatan 0.6.0, belum diverifikasi ulang).
- Satu sesi Nusantara 1942 bisa lebih pendek daripada sasaran 10-20 menit (catatan 0.6.0, belum diverifikasi ulang).
- Surabaya: lubang kecil bisa muncul sebentar saat kepungan runtuh, terutama bila pemain diam (catatan 0.5.1, belum diverifikasi ulang).
- Surabaya: di tingkat Berat, rencana yang baik hanya bertahan sekitar 2 hari lebih lama daripada diam (pengukuran 0.5.1, belum diverifikasi ulang).
- Eropa 1939: Jerman lambat menang (catatan lama, belum diverifikasi).

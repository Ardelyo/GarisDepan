# Rancangan Surabaya 1945 dan Asia Tenggara

> Catatan riset, bukan keadaan game. Lihat [README](README.md).

Ringkasan dua rancangan yang dipakai saat membangun Surabaya 1945 (0.5) dan Nusantara 1942 (0.6), ditulis 23 Desember 2026. Isinya sasaran, bukan laporan hasil. Angka di bagian "Lulus bila" belum diuji ulang saat catatan ini dipindahkan.

## Keputusan pemilik soal tampilan (final)

- Tombol alat mengambang di atas peta berupa lambang, tanpa pita atau kertas di belakangnya.
- Tanggal, kekuatan, dan kabar berupa tulisan biasa di atas peta.
- Notifikasi tanpa latar kontras. Warna latarnya `--kabut`, mengikuti tema.
- Tampilan menyesuaikan ukuran layar.
- Tidak boleh ada panel "kertas" baru.
- Kendali kanan atas dan kartu tetap bergaya terang lama.

## Aturan rupa dan kata

- Tanpa rupa buatan mesin: tanpa gradien hias, emoji, huruf besar semua di atas judul, garis kiri berwarna, atau kartu seragam. Huruf Rokkitt dan Barlow.
- Tiga tema (Operasi, Atlas, Satelit). Layar acuan 360x640, 412x915, dan 915x412.
- Netral dan hormat bagi semua bangsa. Di Surabaya dipakai "pejuang Republik" dan "Inggris-India"; tidak ada "ekstremis", "perusuh", atau "tentara bayaran"; tidak ada nada pesta.
- Kekerasan terhadap warga dan tawanan tidak bisa dimainkan dan tidak menambah nilai. Disebut jujur dan pendek di catatan sejarah.
- Angka yang tidak pasti ditulis sebagai rentang.

## Surabaya 1945

Permintaan: peta Surabaya, Indonesia didahulukan. Pemain hanya memimpin pihak Republik; Inggris selalu dijalankan komputer.

### Peta
- Sumber gambar: Army Map Service, lembar Soerabaja 54/XL-D & 55/XL-C, edisi AMS 4, 1945, dari peta Belanda 1941 dan foto udara 1943-1944. Faktanya digambar ulang; pindaiannya tidak masuk repo atau APK.
- Bingkai tegak sekitar 14 km barat-timur x 16 km utara-selatan, dari dermaga Tanjung Perak sampai selatan Kanal Wonokromo dan Gunungsari. Sel 100 m, 1 satuan mesin = 10 m.
- Skala kota harus terbaca sebagai kota (blok kampung, gedung, jalan, viaduk, jembatan, tambak, sawah), tidak seperti hutan.
- Situs yang menolak pembaca otomatis tidak dipakai dan penolakannya tidak diakali.

### Mesin
- Mesin tetap memakai satuannya sendiri. Teater menyatakan artinya lewat blok `skala`. Bawaannya tanpa pengaruh, jadi hasil simulasi Eropa dan Asia harus sama persis sebelum dan sesudah.
- Pasokan Inggris dari pelabuhan. Pasokan Republik dari gerbang tepi peta ke arah Sidoarjo, Mojokerto, dan Gresik; pasukan bisa keluar dan bala bantuan bisa masuk.
- Tidak ada menyerah yang menghapus semua satuan. Akhir perang dinilai dari hari bertahan di garis viaduk, Tunjungan, dan Wonokromo serta satuan yang selamat.
- Tidak ada musim dingin, pelatihan korps dari industri, atau diplomasi. Bala bantuan datang menurut tanggal. Tembakan kapal dan udara dibatasi.

### Skenario
- "Surabaya 1945", 10 November pukul 06.00 sampai 28 November, dan "Viaduk ke Wonokromo" mulai 15 November.
- Bersumber kuat: posisi awal, garis Gedung Pengadilan 15 November, dan Kanal Wonokromo 28 November (Kirby V hlm. 322-337). Di antaranya sumbernya lemah.
- Tiga keputusan pemain harus berarti: di mana menahan, kapan menyerang balik, kapan menarik satuan keluar ke selatan.

### Lulus bila
1. Pada 20 benih tidak ada lubang di pedalaman lebih dari 4 sel atau lebih lama dari sehari.
2. Jenderal lawan jenderal: Wonokromo jatuh 25 November sampai 2 Desember pada sedikitnya 14 dari 20 benih.
3. Rencana yang baik bertahan sedikitnya 3 hari lebih lama daripada diam, dengan lebih banyak satuan selamat. Tidak ada satu gerakan yang menghentikan lawan selamanya.
4. Satu sesi 6-12 menit pada 1x, kontak pertama dalam 10 detik, seluruh garis terlihat di zoom memberi perintah pada layar 412x915.
5. Eropa dan Asia identik secara simulasi.

## Asia Tenggara

Permintaan: peta khusus Asia Tenggara, masa kini dan 1940-an, supaya luasnya Asia tidak menjadi masalah.

### Bentuk
Satu teater `asteng`, satu peta dasar, dua zaman. Yang dikerjakan lebih dulu peta dasar dan perang 1942. Zaman modern ("Olah Yudha", Biru lawan Jingga, rekaan) menyusul di peta yang sama dan belum dibuat.

### Peta
- Sekitar 95-130 BT, 17 LU-11,5 LS: Malaya, Singapura, Sumatra, Jawa, Kalimantan, Sulawesi, Nusa Tenggara, Ambon, Filipina sampai Bataan dan Manila, Indocina selatan, Bangkok.
- Papua tidak dimasukkan sebagai medan. Teater memakai nama medannya; petanya tidak disebut "peta Indonesia".
- Sel 5 km (1 satuan mesin = 500 m), paling banyak sekitar 500 ribu sel, tekstur paling besar 4096 px, folder sekitar 2,5 MB, 200 kota atau lebih dengan nama masa itu. Jalan, rel, dan nama disusun per zaman.
- Tidak ada garis batas laut.

### Perang 1942
- Mulai sekitar 10 Januari 1942. Bila murah, mulai kedua 8 Desember 1941 untuk Malaya.
- Satuan setingkat brigade, resimen, atau detasemen bernama. Bisa memimpin Hindia Belanda, Persemakmuran, Jepang, atau Amerika-Filipina.
- Menang menurut peran: bertahan melewati tanggal sejarah, menjaga komando, menyelamatkan satuan. Tidak harus menaklukkan semua.

### Supaya besar tidak jadi masalah
1. Komando: pemain memegang satu bagian seukuran layar, sisanya dijalankan jenderal. Bisa diambil alih atau diserahkan kapan saja; "Semua" tetap ada.
2. Daftar front: paling banyak empat baris tulisan polos, diketuk untuk terbang ke sana, ada cara kembali.
3. Kamera pembuka membingkai komando dan front terdekat.
4. Tempo "Tunggu": cepat selama sepi, kembali ke 1x saat ada kontak, pendaratan, atau kepungan.
5. Tujuan per babak, satu kalimat.

Butir 1 sampai 4 dibuat umum lewat data teater supaya bisa dipakai peta lain.

### Lulus bila
1. Tidak ada lubang tiba-tiba di pedalaman, kedipan, satuan di laut tanpa kapal, atau satuan hilang di pulau kecil.
2. Pada sedikitnya 10 benih, Tarakan, Balikpapan, Singapura, Palembang, dan Batavia/Bandung jatuh dalam sekitar dua pekan dari tanggal sejarah pada kebanyakan benih.
3. Rencana yang baik mengalahkan diam secara jelas untuk Hindia Belanda di Jawa dan Persemakmuran di Malaya.
4. Kontak pertama dalam komando paling lama 20 detik; komando utama muat di layar 412x915 atau paling banyak dua usapan.
5. Satu sesi 10-20 menit.
6. Simulasi Eropa, Asia, dan Surabaya tidak berubah (kecuali Asia yang sengaja memakai komando); simpanan lama terbuka.
7. Langkah simulasi dan memori tidak lebih berat daripada Asia.

## Keadaan sesudahnya (24 Desember 2026, versi 0.6.1)

- Sudah ada: kedua skenario Surabaya, Nusantara 1942, komando, daftar front, "Tunggu", dan tujuan per babak.
- Belum dibuat: Olah Yudha dan mulai 8 Desember 1941.
- Catatan pengerjaan 0.6.0 (belum diverifikasi ulang): bagian Sumatra serta Kalimantan dan Timur Besar (Hindia Belanda) belum punya naskah uji yang menang, dan satu sesi baru 3-7 menit tanpa waktu berpikir.
- Game belum pernah dilaporkan berjalan di HP Android sungguhan.

### Koreksi sejarah Nusantara 1942

Berasal dari tinjauan data 0.6.0. Sumber yang disebut tinjauan tidak dibaca ulang saat catatan ini dipindahkan.

Sudah dibetulkan di `src/perang/sim/teater-asteng.ts`:
- Balanga: tanggal pembanding 6 April salah. Menurut L. Morton, garis Orion-Bagac sudah dipakai sejak 26 Januari dan Balanga ada di depannya, di tangan Jepang. Game sekarang menilai "Garis Orion-Bagac" (di titik Balanga) dengan tanggal 3 April, jadi titiknya tetap penyederhanaan.
- Tuntutan berparlemen ditolak pada 1940, bukan "baru saja".
- Cebu 10 April, Iloilo 16 April (Detasemen Kawamura), Medan 13 Maret.
- Kabar Gorontalo (23 Januari) ditambahkan; kabar Dili menyebut pasukan Belanda dan Australia yang lebih dulu masuk; penerjun di Langoan dan Palembang disebut; markas ABDA "segera pindah" ke Lembang.
- Jumlah tank memakai pengali sendiri (`skala.tank`).

Masih ada di data:
- Pendaratan Bali memakai "Pendarat Laut Sasebo"; tinjauan menyebut pasukannya satu batalion Divisi ke-48.
- Resimen KNIL ke-4 ada di Bandung pada 10 Januari; susunan Desember 1941 (Niehorster) menaruhnya di Magelang-Semarang.
- `lapangan.tsv`: "Manado II" bercatatan Mapanget; menurut J. Klemen, Mapanget adalah Menado I.
- Nama "Nusa Tenggara" (resmi 1954), "General Santos" (dipakai sejak 1954), dan kawasan "Siam" di samping negara "Thailand".

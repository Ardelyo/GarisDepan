# Analisis: dari video ke mesin garis depan

Dokumen ini menjelaskan kenapa versi lama terasa kaku dan "bolong", apa yang sebenarnya terjadi di ketiga video referensi, dan bagaimana mesin yang sekarang bekerja.

Bagian 1 sampai 3 adalah catatan sejarah dari saat mesin perang real-time dirancang. Angka dan tautan di dalamnya belum diverifikasi ulang. Bagian 4 dan 5 menggambarkan mesin di versi 0.6.1.

## 1. Kenapa versi lama terasa salah

Versi lama memindahkan kepemilikan **satu provinsi sekaligus**, lalu menutupinya dengan animasi. Garis depannya hiasan, bukan hasil simulasi. Audit atas 12 peta dan 953 perebutan menemukan:

| Gejala | Penyebab | Bukti |
| --- | --- | --- |
| Lubang biru permanen di tengah daratan | Jarak Dijkstra disimpan Float32 sedangkan antreannya angka ganda, sehingga sel sah dilewati lalu dijadikan laut | 95–168 lubang per peta; 0 setelah diganti Float64 |
| Wilayah muncul sebagai pulau di tengah provinsi lawan | Sapuan warna mulai dari titik tengah antarprovinsi, bukan dari perbatasan | 260 dari 953 perebutan |
| Warna dan garis tidak cocok | Garis memakai pemilik baru, isi memakai pemilik lama | terlihat saat zoom dekat |
| Gerak tersendat | Tujuh cuplikan harian diputar ulang, garis punya jam sendiri yang tidak terikat pasukan | 273 dari 2.485 hari berisi perebutan, satu hari berisi 18 |

Bug pembulatan sudah diperbaiki di mode lama. Tiga lainnya melekat pada desain berbasis provinsi, jadi mesinnya diganti.

## 2. Bedah video

### Video C (peta Eropa hari demi hari): cara garis bergerak

- Tidak ada langkah harian. Garis berubah sedikit di **setiap** bingkai, sekitar 16 hari per detik.
- Ritmenya letupan 0,4–1,6 detik lalu 1–6 detik hampir diam. Biasanya hanya 1–3 sektor bergerak bersamaan.
- Bentuknya tiga skala: tonjolan besar (60–150 px), ujung tombak meruncing (8–20 px lebar, 20–45 px panjang), dan gerigi kecil (4–10 px).
- Hanya ruas yang bergerak yang menyala dan menebal, lalu menipis lagi dalam 0,3–0,5 detik.
- Kepungan: dua ujung bertemu, kantong tetap berwarna lawan, muncul semburan dan "667.000 Encircled", lalu kantong dimakan dari semua sisi.
- Jumlah pasukan ditulis melengkung mengikuti garis di kedua sisi dan berdetak terus.

### Video B (peta operasi gelap): cara pasukan terlihat

- Garis putih solid, tebalnya 0,13–0,15 kali diameter pion, dengan pendar biru gelap hanya di sisi lawan.
- Pion adalah korps: lingkaran, belah ketupat, atau kotak menurut kubu; roda gigi untuk lapis baja; tanda XXX dan nomor.
- Pion berada 1,0–1,5 diameter **di belakang** garis. Saat bertahan berjajar renggang, saat menyerang merapat dan bertumpuk.
- Tanah yang baru direbut diarsir diagonal. Saat panah rencana tampil, warna peta memudar.
- Tepi layar punya pergeseran warna merah-biru tipis.

### Video A (bola dunia): suasana dan ledakan

- Relief abu-abu, laut hitam, dua kilau cahaya, huruf slab tebal.
- Garis berupa titik-titik kecil di dalam pita; pendaratan memakai busur putus-putus dan cincin denyut.
- Ledakan: kilat, cincin, inti gumpal kuning-jingga, duri asap, lalu bekas hangus.

## 3. Pelajaran dari game sejenis

| Game | Yang dipuji | Yang dikeluhkan | Dipakai di sini |
| --- | --- | --- | --- |
| [War of Dots](https://store.steampowered.com/app/3902430/War_of_Dots) | Garis muncul dari posisi pasukan, mengepung terasa nikmat | Jeda antara perintah dan gerak, AI sederhana, kendali kaku | Garis dari tekanan pasukan; perintah dibalas seketika |
| [OpenFront](https://github.com/openfrontio/OpenFrontIO) | Cepat dan bikin ketagihan | Awal membingungkan, kurang enak di HP | Cekungan menutup lebih cepat daripada jari menusuk. Kantong yang berubah sekaligus sengaja **tidak** ditiru |
| [Hearts of Iron IV](https://steamcommunity.com/app/394360/discussions/0/4298194004191449812) | Gambar rencana, pasukan menjalankan | Pasukan bolak-balik dan membatalkan perintah pemain | Perintah pemain selalu di atas pengaturan otomatis; ada jeda sebelum korps boleh dipindah lagi |
| [Bad North](https://www.gamezebo.com/reviews/bad-north-jotunn-edition-mobile-review-the-strategy-roguelite-finds-a-comfortable-home-on-the-touchscreen/) | Waktu melambat saat memberi perintah | Berulang-ulang | Waktu melambat ke 14% selama panah digambar |

## 4. Cara kerja mesin

### 4.1 Susunan kode

- `src/perang/sim/`: simulasi. Murni logika, tanpa DOM, sehingga bisa dijalankan tes tanpa layar.
- `src/perang/render/`: gambar peta dan pasukan.
- `src/perang/ui/`: tulisan dan tombol antarmuka.
- `src/perang/permainan.ts`: menu, pilihan negara, perulangan bingkai.
- `src/perang/goresan.ts`: mengartikan goresan jari menjadi perintah.
- Tiap teater adalah data: negara, skenario, ekonomi, dan aturan khususnya (`sim/negara.ts`, `sim/teater-*.ts`).

Mesin menghitung dalam "satuan mesin" dan "hari permainan". Arti keduanya berbeda per teater (`sim/skala.ts`). Angka jarak di bagian ini adalah satuan mesin; di Eropa dan Asia, 1 satuan = 1 km.

### 4.2 Medan

| Teater | Skenario | Sel | Kisi | 1 satuan mesin | 1 hari permainan | Satuan pasukan |
| --- | --- | --- | --- | --- | --- | --- |
| Eropa | Front Timur, Eropa 1939 | 10 km | 576 × 432 | 1 km | 24 jam | korps |
| Asia | Tiongkok 1937, Asia Tenggara 1941 | 10 km | 768 × 672 | 1 km | 24 jam | korps (di selatan 1941 banyak yang seukuran divisi atau detasemen) |
| Asia Tenggara | Nusantara 1942 | 5 km | 800 × 640 | 500 m | 24 jam | brigade |
| Surabaya | Surabaya 1945, Viaduk ke Wonokromo | 100 m | 140 × 160 | 10 m | 6 jam | batalion |

Di bagian ini "teater Asia Tenggara" berarti teater Nusantara 1942. Skenario Asia Tenggara 1941 termasuk teater Asia.

Satu sel selalu 10 satuan mesin. Data tiap peta ada di `public/peta/` (`dunia.json` dan `sel.dat`), dibuat oleh skrip di `tools/peta/`. Gunung, hutan, sungai, jalan, rel, kota, serta medan berat (gurun, rimba, rawa) menentukan laju dan pertahanan tiap sel. Peta kota punya lapisan sendiri, antara lain bangunan, tambak, dan sawah. Rel yang belum dibuka pada tahun skenario dicabut.

### 4.3 Medan kendali

Tiap sel punya pemilik dan *keutuhan* 0–1 (`sim/medan.ts`). Serangan menggerus keutuhan sel di tepi. Saat habis, sel berpindah dengan keutuhan mendekati nol lalu tumbuh. Titik imbang kedua sisi adalah garis depan, sehingga garis bergeser lebih halus dari satu sel.

Aturan supaya tidak muncul bolong:

1. Dalam pertempuran, sel hanya berpindah bila bersentuhan dengan sel mapan milik penyerang. Tes otomatis memeriksa persinggungan itu di setiap perpindahan selama 60 hari pertama Front Timur, dengan pengecualian pendaratan. Penyerahan negara dan serah terima antar-sekutu punya jalannya sendiri.
2. Laju dikalikan faktor tetangga penyerang. Cekungan menutup cepat dan jari tipis sulit menusuk.
3. Isi warna dan garis digambar dari kontur yang sama di piksel yang sama.
4. Tanah pendudukan antar-sekutu dirapikan dari tepinya, supaya warna sekutu tidak menjadi bintik di belakang garis. Serah terima antar-sekutu bertahap.
5. Kantong tanpa satuan dan tanpa suplai menutup dari tepinya. Teater tertentu punya aturan tambahan: pijakan pantai yang tidak dilawan melebar sendiri, dan daratan terputus yang kehilangan satuan terakhirnya disapu sampai ke pantai.

Kantong yang muncul karena kepungan memang terpisah dari garis utama, dan menyusut dari tepinya.

### 4.4 Garis depan

`sim/garis.ts` menyusun rantai garis dari tepi sel antara pihak yang berperang, lalu menghaluskannya. Daftar rantai itu dipakai NPC untuk menilai sektor, dan untuk menaruh angka pasukan di sepanjang garis. Garis yang terlihat digambar langsung dari medan (butir 3 di 4.3).

### 4.5 Satuan dan perintah

Ada dua jenis satuan: infanteri dan lapis baja. Tiap satuan (di kode: `Korps`) menyimpan personel, tank, meriam, organisasi, suplai, parit, dan pengalaman. Keadaannya salah satu dari: garis, serang, jalan, laut, atau mundur.

- Sel garis memanggil satuan terdekat. Satuan bergeser ke titik berat panggilannya, dalam dua eselon di belakang garis, dan saling merenggang. Satuan menganggur dikirim ke sektor paling tipis.
- Perintah pemain berupa goresan jari: menyerang, bertahan, atau bergerak. Ada juga pendaratan lewat laut.
- Operasi serang membentuk baji dengan lapis baja di depan. Ia dianggap macet bila organisasi habis atau lama tidak maju.
- Di luar garis, satuan bisa memakai rel (lebih cepat) atau kapal.
- Organisasi yang habis membuat satuan mundur dan membuka celah. Ia kembali sesudah pulih.
- Pasukan baru dilatih dengan industri dan orang dari kota, lalu muncul di kota inti.

### 4.6 Tempur

Daya satuan turun bila personelnya berkurang, organisasinya rendah, atau suplainya putus, dan naik dengan pengalaman. Dalam pertempuran, garis maju bila kekuatan penyerang di titik itu lebih besar daripada pertahanannya. Makin besar rasionya, makin cepat, sampai batas atas. Di Surabaya, operasi yang setara atau agak kalah kuat tetap menggerus pelan. Kantong pada butir 5 di 4.3 menutup tanpa hitungan ini. Kerugian tiap pihak sebanding dengan kekuatan lawan setempat (gaya Lanchester).

Yang ikut mengubah hasil: medan, sungai, kota, parit, suplai, cuaca, dan serangan udara. Daerah tanpa satuan masih punya perlawanan milisi yang kecil.

### 4.7 Suplai

Suplai dihitung sebagai jarak ongkos dari sumbernya, di kisi kasar (2 × 2 sel), dicicil antar langkah (`sim/jalur.ts`). Sekutu yang kubunya sama berbagi jaringan.

- Sumber dasar: ibu kota, kota besar yang sudah lama dipegang, pelabuhan, dan pijakan pendaratan untuk waktu terbatas.
- Teater Asia dan Asia Tenggara punya aturan logistik sendiri. Ongkos termurah lewat rel dan sungai yang dilayari. Jalan dan tanah tanpa jalan jauh lebih mahal. Nilai pelabuhan bergantung pada siapa yang menguasai laut.
- Surabaya mengambil suplai dari gerbang dan dermaga.

Terputus berarti daya dan organisasi turun dan orang berkurang. Satuan yang habis ditawan. Di teater dengan aturan logistik, satuan yang kelaparan tetapi tidak terkepung dan tidak didekati lawan yang lebih kuat tidak langsung ditawan.

### 4.8 Satuan yang sadar keadaan

`sim/sadar.ts` memberi tiap satuan sebuah niat: tahan, sayap, bantu, istirahat, lentur, lolos, terobos, atau kejar. Niat dinilai ulang tiap setengah hari permainan dari kekuatan kawan dan lawan di sekitarnya, sayap yang terbuka, dan lebar jalur mundur. Satuan bisa melapor satu kalimat.

Perintah pemain selalu didahulukan. Inisiatif satuan bisa dimatikan.

### 4.9 NPC dan komando

NPC (`sim/npc.ts`) memakai perintah yang sama dengan pemain. Ia menilai garis per sektor sekitar 170 satuan, memilih sektor yang unggul, memusatkan pasukan, mengejar kota, mencoba menjepit, membebaskan satuan terkepung, menjaga pelabuhan dan kota, mengusir pijakan, dan mendaratkan pasukan. Jumlah operasinya dibatasi.

Ada tiga tingkat kesulitan: Santai, Seimbang, dan Berat. Tingkat ini mengubah daya lawan dalam tempur dan seberapa sering NPC mengambil keputusan. Di luar Surabaya, ia juga mengubah industri dan batas penyerahan, dan di Berat NPC boleh menjalankan satu operasi lebih banyak.

Di Asia Tenggara 1941 (Jepang dan Britania) dan Nusantara 1942 (Belanda, Britania, Amerika, dan Jepang), pemain boleh memegang satu komando saja atau seluruh negara (`sim/komando.ts`). Bagian yang tidak dipegang dijalankan jenderal NPC. Satuan bisa diambil atau diserahkan kapan saja.

Di teater Asia dan Asia Tenggara, daftar front (`sim/front.ts`) merangkum pertempuran, pendaratan, kepungan, dan tempat terancam menjadi baris bernama. Yang tampil paling banyak empat, dan lebih sedikit di layar pendek atau mendatar.

### 4.10 Penyerahan dan akhir perang

Sebuah negara menyerah bila nilai kota di tanah intinya yang masih dipegang turun di bawah batasnya, atau wilayahnya tinggal sangat kecil. Selama ibu kotanya masih dipegang, batasnya rendah (bawaan 0,2). Setelah ibu kota jatuh, batasnya lebih tinggi (bawaan 0,55), bisa diatur per negara, dan disesuaikan dengan tingkat kesulitan.

Wilayahnya tidak berganti warna sekaligus (`sim/gelombang.ts`). Jarak dihitung dari garis pemenang, lewat darat dan laut, lalu pendudukan menyapu menurut jarak itu. Di Eropa, zona Vichy diwarisi penerusnya.

Pemain kalah bila negaranya menyerah. Ia menang bila tujuan skenario tercapai atau lawan utama habis. Di Eropa, ia juga menang bila satu-satunya lawan utama tertinggal jauh lebih lemah selama lebih dari 90 hari. Peran (`sim/peran.ts`, dipakai Nusantara 1942) punya ukuran sendiri. Ia dinilai dari lama bertahan atau cepatnya merebut dibanding sejarah, pasukan yang selamat, dan ladang minyak. Nilainya 0 sampai 100.

### 4.11 Aturan Asia

Semua datanya ada di berkas teater; mesinnya `sim/khusus.ts` dan `sim/cuaca.ts`.

- **Muson dan cuaca.** Hujan berbeda per wilayah dan bulan. Dingin hanya di utara. Rimba tanpa jalan memperlambat laju garis depan. Medan khusus, misalnya dataran tinggi los dan ngarai Yangtze, mempunyai pengali sendiri. Banjir Sungai Kuning 1938 ada di data.
- **Sawah.** Pada bulan tertentu sawah tergenang. Laju garis depan melambat dan tank terikat ke jalan.
- **Rel.** Mempercepat pemindahan dan menjadi jalur suplai termurah.
- **Ibu kota pindah.** Bila lawan sudah dekat, ibu kota pindah ke kota berikutnya dalam daftar. Organisasi pasukan negara itu turun.
- **Pendaratan.** Staf menyiapkan pendaratan bertanggal: pasukan berkumpul di pelabuhan, berangkat supaya tiba pada harinya, dan menunda bila pantainya dijaga kuat atau lautnya berbahaya. Pemain bisa menjalankan rencana itu atau mendaratkan sendiri.
- **Gerilya** (teater Asia). Tanah pendudukan yang tidak dijaga menaikkan ongkos suplai. Kepemilikan sel tidak disentuh, jadi garis tidak bisa berlubang karenanya.
- **Peristiwa bertanggal**, misalnya pernyataan perang, pergantian sekutu, dan permintaan yang harus dijawab pemain.

Asia Tenggara memakai aturan dasar yang sama tanpa gerilya.

### 4.12 Mesin skala kota

Surabaya memakai `sim/laga.ts`. Ini satu pertempuran di satu kota, bukan perang antarnegara.

- Gerbang di tepi peta untuk masuk dan keluar kota, dermaga sebagai pasokan.
- Garis pertahanan bernama dengan tanggal lepas menurut sejarah bila diketahui.
- Gedung, kali, jembatan, tambak, dan jalan memengaruhi laju, pertahanan, dan tank.
- Bala bantuan datang dan pasukan pergi menurut tanggal.
- Tembakan bantuan terbatas. Tidak boleh menembak dekat rumah sakit dan penjara.
- Satuan bisa letih. Serangan malam pihak bertahan berhenti saat fajar kecuali diperintahkan terus.
- Satuan bisa ditarik lewat gerbang, atau menyusup keluar dari kepungan pada malam hari.
- NPC penyerang maju sektor demi sektor. NPC bertahan menahan garis demi garis.
- Tidak ada penyerahan negara, rekrutmen, atau diplomasi. Akhirnya ditentukan tanggal akhir, pasukan bertahan yang habis atau keluar kota, atau penyerang yang menguasai keadaan.
- Nilai 0 sampai 100 dari selisih lama bertahan terhadap sejarah dan bagian pasukan yang selamat.

### 4.13 Aturan pulau

Asia Tenggara memakai `sim/pulau.ts`.

- Keunggulan udara per petak, dari lapangan terbang dan kekuatan udara bertanggal. Memengaruhi serangan darat, bahaya laut, dan pertahanan pantai.
- Armada patroli.
- Pengungsian lewat pelabuhan: pasukan berjalan ke pelabuhan, dimuat, lalu keluar peta. Sebagian besar tank dan meriam tertinggal.
- Ladang minyak bisa diperintahkan dirusak.
- Pendaratan yang dilawan memakan korban dan bisa gagal.
- Kota terkepung mengalami paceklik. Garnisun kecil yang terputus menyerah atau bubar ke hutan dan gunung.

### 4.14 Babak dan waktu

**Babak.** Peran bisa berisi tujuan bertahap, satu kalimat per babak dengan batas tanggal.

**Waktu.** Kecepatan biasa 0,62, 1,35, atau 3 hari permainan per detik, dikali tempo teater. Waktu melambat ke 14% selama panah digambar atau sasaran serangan udara dipilih. Di Nusantara 1942 ada laju keempat, **Tunggu** (`sim/tempo.ts`): 1,4 hari per detik selama tidak ada yang membutuhkan pemain, dan kembali ke 1× begitu ada kontak, pendaratan, kepungan, pasukan tiba, serangan selesai, kota berpindah, kabar penting, atau armada lawan mendekat.

### 4.15 Simpanan

Disimpan di IndexedDB di perangkat (`sim/simpan.ts`): medan dalam bentuk biner termampat dan keadaan lain dalam JSON, termasuk posisi pembangkit angka acak. Ada dua slot: perang sekarang dan satu perang sebelumnya. Simpanan otomatis berjalan tiap 15 detik (45 detik bila harinya diam), dan sekali lagi saat halaman disembunyikan atau ditutup. Saat dimuat, suplai dan rantai garis dihitung ulang.

### 4.16 Determinisme

Simulasi hanya memakai pembangkit angka acak berbenih (`sim/acak.ts`), tanpa `Math.random` atau jam perangkat. Benih perang baru dipilih acak, lalu disimpan bersama perang. Tes `tests/perang.test.ts` memeriksa bahwa dua simulasi dengan benih yang sama memberi hasil yang sama.

### 4.17 Render dan tampilan

- Peta digambar WebGL2 (`render/peta.ts`): medan, warna wilayah, sungai, rel, jalan, dan garis depan.
- Lapisan kanvas di atasnya (`render/lapis.ts`) menggambar kota, panah, angka pasukan, pion, dan efek.
- Perang pulau dan pertempuran kota punya lapisan sendiri (`render/pulau.ts`, `render/kota.ts`).
- Resolusi menyesuaikan kemampuan perangkat (`ui/laras.ts`). Saat jeda dan tidak ada yang bergerak, gambar diperbarui 4 kali per detik.

Keputusan pemilik soal tampilan (final):

- Tombol alat mengambang di atas peta berupa lambang, tanpa pita atau kertas di belakangnya.
- Tanggal, kekuatan, dan kabar berupa tulisan biasa di atas peta.
- Notifikasi tanpa latar kontras. Warna latar `--kabut` mengikuti tema.
- Tampilan menyesuaikan ukuran layar.
- Tidak boleh ada panel "kertas" baru.
- Kendali kanan atas dan kartu tetap bergaya terang lama.

Bayangan lembut di belakang tulisan dan tombol adalah bagian dari tampilan lama yang diminta dikembalikan, bukan panel. Rinciannya di [KONSEP.md](KONSEP.md).

### 4.18 Sumber peta

Daftar sumber data tiap peta ada di [`README.md`](../README.md). Batas 1939 dan 1941 di peta Eropa disusun dari provinsi modern, jadi merupakan pendekatan, bukan peta arsip.

## 5. Cara mengujinya

| Perintah | Isi |
| --- | --- |
| `npm test` | Semua tes di `tests/` (Vitest), tanpa tampilan |
| `npm run typecheck` | Pemeriksaan tipe |
| `npm run build` | Pemeriksaan tipe lalu build |
| `npx vite-node tools/amati.ts <skenario> <hari> <benih> <folder>` | Menjalankan skenario Eropa tanpa tampilan, mencetak ringkasan dan gambar PPM |

CI (`.github/workflows/ci.yml`) menjalankan `npm ci`, `npm test`, dan `npm run build` pada setiap push dan pull request.

Kelompok tes:

- Mesin perang: `perang*.test.ts`, `goresan.test.ts`, `satuan.test.ts`, `simpan-yakin.test.ts`.
- Asia dan Asia Tenggara: `asia-*.test.ts`, `asteng-*.test.ts`.
- Kota: `laga.test.ts`, `surabaya-*.test.ts`.
- Layar dan pemasangan: `laras.test.ts`, `pwa.test.ts`.
- Mode klasik: `sim.test.ts`, `mapgen.test.ts`. `npm run balance` juga hanya untuk mode klasik.

`tests/bantu-dunia.ts` dan `tests/bantu-kota.ts` membuat dunia kecil buatan, supaya aturan teater bisa diuji tanpa peta asli.

Belum pernah diverifikasi: game berjalan di HP Android sungguhan.

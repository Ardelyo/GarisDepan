# Kritik atas konsep peta besar dan peta khusus

> Catatan riset, bukan keadaan game. Lihat [README](README.md).

## Koreksi dan keadaan sesudahnya (24 Desember 2026, versi 0.6.1)

Skrip uji dan salinan mesin yang dipakai di sini tidak disimpan.

- Perbaikan rute laut (2.1) sudah masuk: ambang `1e-3` di teater yang memakai `logistik` (Asia dan Asia Tenggara), `src/perang/sim/jalur.ts`.
- Surabaya sudah dibuat dengan ukuran lain dari yang dibahas di 2.2 dan 2.3: sel 100 m, bingkai 14 x 16 km, satu hari permainan = 6 jam. Susunan 10 November memakai 7 batalion infanteri ditambah pengintai, senapan mesin, dan kavaleri (`src/perang/sim/teater-surabaya.ts`). Angka percobaan di 2.2 dan 2.3 bukan angka game sekarang.
- Nusantara 1942 (5 butir 1) sudah dibuat sebagai teater tersendiri, mulai 10 Januari 1942, dengan peta sendiri berpetak 5 km, bukan potongan peta Asia.
- Olah Yudha (6 butir 8) belum dibuat.
- Ambang lulus di bagian 7 adalah usulan. Uji di ponsel oleh orang belum pernah dilaporkan.

23 Desember 2026. Hanya analisa; kode permainan tidak diubah. Empat catatan dibaca penuh: [sejarah-indonesia.md](sejarah-indonesia.md), [asia-tenggara-modern.md](asia-tenggara-modern.md), [mesin-skala-kota.md](mesin-skala-kota.md), [peta-besar.md](peta-besar.md). Di bawah ini masing-masing disebut `sejarah`, `modern`, `mesin`, `besar`.
Tanda: **[S]** bersumber atau dibaca langsung, **[U]** diukur sendiri hari ini, **[P]** pendapat.

## 1. Putusan pendek

1. Arahnya benar: peta besar tetap utuh dan diberi cara berpindah cepat, peta khusus berdiri sendiri, Surabaya yang pertama, konflik yang sedang berjalan tidak disentuh.
2. **Surabaya belum terbukti enak dimainkan.** Percobaan yang ada membuktikan mesinnya jalan di skala kota dan garisnya mulus. Percobaan itu belum membuktikan bahwa keputusan pemain berarti, bahwa lajunya cocok dengan sejarah, atau bahwa rupanya bagus.
3. Keempat catatan bila dijumlah terlalu besar untuk satu pengembang: belasan peta, dua aturan baru (kota dan modern), komando, babak, pengungsi, kapal, laskar. Potong sampai satu irisan kecil yang bisa gagal dengan murah.
4. Satu perbaikan bisa dikerjakan sekarang: korps Jepang yang tidak mau berlayar. Sebabnya ditemukan, dan bukan yang diduga catatan `besar`.

## 2. Koreksi

### 2.1 Rute laut yang gagal: sebabnya pembulatan angka, bukan taksiran arah [U]
Catatan `besar` menduga angka 0,5 di `Kisi.cari` lebih besar dari ongkos rel 0,36. Saya mencoba keduanya di salinan:

| Perubahan | Tokyo-Takao | Tokyo-Saigon | Kumamoto-Saigon |
|---|---|---|---|
| Asli, batas 60.000 / 129.024 / 400.000 simpul | buntu | buntu | buntu |
| Taksiran arah diturunkan ke 0,36 | buntu | buntu | buntu |
| Ambang perbandingan `1e-6` menjadi `1e-3` | rute, 11 ms | rute, 7 ms | rute, 3 ms |

Sebab: ongkos disimpan di `Float32Array`. Pada ongkos puluhan, pembulatannya lebih besar dari 1e-6, jadi petak yang sama dianggap "lebih murah" berulang kali dan antreannya membengkak. Barisnya `ng < g[j] - 1e-6` di `src/perang/sim/jalur.ts`.
Dengan ambang baru, perintah gerak yang sama membawa korps Tokyo sampai Takao dalam 20 hari (2.340 km); sebelumnya 0 km. Dalam perang 60 hari tanpa pemain, pencarian lewat laut yang gagal turun dari 8 menjadi 0.
Perbaikan ini mengubah jalannya perang, jadi Asia dan Eropa tetap harus diuji ulang.

### 2.2 Percobaan Surabaya: apa yang tidak dibuktikannya [U]
Saya mengulang percobaan `mesin` dengan peta dan kode yang sama, 40 hari permainan.

**Laju sejarah.** Enam benih: Wonokromo jatuh pada 2 dari 6 (hari 36 dan 40). Kalau satu hari permainan dianggap 12 jam, 28 November adalah hari ke-36 sampai 38. Jadi pada kebanyakan benih garis berhenti di sekitar Tunjungan sampai Darmo. Kata "sebanding dengan sejarah" terlalu kuat, apalagi 12 jam itu sendiri dipilih supaya cocok.

**Kekuatan pasukan hampir tidak mengubah laju.** Empat benih tiap baris:

| Keadaan | Tunjungan jatuh, rata-rata hari | Wonokromo jatuh |
|---|---|---|
| 14 batalion Inggris lawan 20 (dasar) | 17,6 | 1 dari 4 |
| 8 batalion Inggris | 17,2 | 1 dari 4 |
| 24 batalion Inggris | 17,0 | 3 dari 4 |
| 4 batalion Inggris | 36 (3 dari 4 tidak jatuh) | 0 |
| Pemain Republik tanpa satu pun perintah | 23,6 | 0 |
| Pemain menjejerkan semua satuan di viaduk | tidak jatuh, 4 dari 4 | 0 |
| Sama, tetapi Inggris hanya 8 batalion | 16,4 | 0 |

Artinya: (a) antara 8 dan 24 batalion laju ditentukan batas laju maju mesin (340 m per hari), bukan pertempuran; (b) pemain yang diam bertahan **sama lama atau lebih lama** daripada jenderal NPC; (c) satu gerakan sederhana menghentikan Inggris selamanya dalam satu susunan, dan malah gagal ketika Inggris lebih lemah. Ukuran "hari bertahan" belum mengukur kepandaian. Ini risiko terbesar Surabaya.
Catatan jujur: pada pemain, mesin memakai pengali kesulitan yang berbeda dari NPC, dan pemain manusia sungguhan belum pernah mencoba.

**Bukan perang kota.** Garisnya memanjang dari 12 menjadi 22 sampai 32 km dan memutar lewat pantai timur, padahal garis viaduk Pasar Turi-Sidotopo hanya 3,2 km. Pada enam benih, 23 sampai 50% tanah yang direbut Inggris ada di luar kawasan terbangun. Bingkai 30 x 30 km terlalu lebar.

**Pasukannya dua kali lipat.** Kirby hlm. 328 dan 334: Brigade 9 datang dengan dua batalion, Brigade 123 dengan tiga, dan satu batalion Brigade 49 sudah pergi sebelum 10 November. Jadi sekitar 7 batalion infanteri ditambah satuan pengintai dan senapan mesin, bukan 14 [S]. "Kepadatan 20, sama dengan Eropa" juga berputar: 34 satuan itu karangan sendiri.

**Yang memang terbukti:** mesin menerima peta kota, ringan, garis tidak berkedip, dan hampir tidak berlubang.

### 2.3 Irisan kecil sudah saya coba [U]
Bingkai 15 x 15 km, sel 100 m (1 satuan = 10 m), mulai dari garis Gedung Pengadilan 15 November, 24 lawan 28 satuan setingkat kompi, 60 hari permainan, 4 benih, tiga cara bertahan.
- Jalan, 0,2 sampai 0,5 ms per langkah. Lubang di pedalaman: 5 kejadian harian dari 720 hari periksa, terbesar 4 sel.
- Garis 16 km memanjang menjadi 26 sampai 36 km.
- **Wonokromo tidak pernah jatuh dalam 12 percobaan.** Garis macet di utara Darmo. Setelan sekarang belum menceritakan Surabaya.

Kesimpulan [P]: ukuran sel bukan penghalang. Penyetelan dan keputusan pemain yang harus dibuktikan lebih dulu, sebelum mendigit peta 1943.

### 2.4 Sejarah Surabaya, dicek ke naskah Kirby hlm. 322-337 [S]
Benar: garis 15 November lewat Gedung Pengadilan; kanal Wonokromo 28 November; 98 tewas dan 197 hilang (295); 1.618 jenazah terhitung dan 4.697 korban ditaksir; daftar senjata yang direbut; Sherman menyusul pertengahan November; nama kapal; serangan udara "sparingly used".

Perlu diubah:
- **"Lambat, bertahap, dan rata" tidak bersumber.** Yang ada hanya dua titik. 480 m per hari adalah rata-rata 15-28 November. Dari pelabuhan ke Gedung Pengadilan 5,3 km dalam lima hari, jadi bisa sampai sekitar 1 km per hari di awal (batas atas, karena perimeter awal sudah di selatan dermaga). Garis itu melambat.
- **Keputusan terpenting hilang dari catatan.** Kronologi Abhiseva yang sama menulis bahwa pada 24 November pertahanan dipindah ke luar kota atas perintah Sungkono. Itu pilihan inti pemain: kapan menarik satuan keluar. Mutunya masih C, perlu buku.
- Kedua sumber tidak persis sama pada 15 November: kronologi Indonesia sudah menaruh Inggris di Gemblongan dan Kapasan, sedikit di selatan garis Kirby.
- 295 dihitung untuk seluruh Jawa sampai 22 November dan memuat korban Oktober. Jangan ditulis sebagai korban "10 sampai 28 November".
- 28 November adalah akhir pendudukan kota, bukan akhir kekerasan: Kirby mencatat 164 orang bersenjata tewas lagi pada hari-hari pertama Desember.
- Sumber yang terlewat: koran masa itu di Papers Past, misalnya "Half of Sourabaya is in British hands" (13 November 1945), dan laporan garis Hotel Sourabaya, kantor telegraf, Hotel Grand pada 12 November. Saya hanya membaca cuplikan pencarian; halamannya menolak pembaca otomatis. Orang bisa membukanya di peramban. https://paperspast.natlib.govt.nz/newspapers/WC19451113.2.34 dan https://paperspast.natlib.govt.nz/newspapers/MT19451114.2.61
- Denah Soerabaja 1943 benar bertanda domain publik. Skalanya tidak tertulis di halaman, dan gambarnya belum dilihat siapa pun. https://digitalcollections.universiteitleiden.nl/view/item/815395

### 2.5 Konflik masa kini, dicek ulang [S]
- Thailand-Kamboja: benar. Artikel 23 Desember 2026 menyebut gencatan bertahan, sepertiga dari 16 butir terlaksana, perbatasan tutup. https://www.thaipbsworld.com/analysis/574657
- Myanmar: benar masih berperang, entri terakhir 22 Desember 2026. Situsnya sendiri tidak menjelaskan cara memeriksa laporan. https://warhistory.org/maps/myanmar/2026-12
- Papua: angka korban dan penangkapan berbeda antar sumber dan masih bergerak, jadi jangan dipakai di permainan. https://id.wikipedia.org/wiki/Unjuk_rasa_dan_kerusuhan_Papua_2026 dan https://rctiplus.com/news/detail/nasional/5530339/kericuhan-kendari-berimbas-ke-papua-komnas-ham-catat-10-orang-tewas
- Putusan "jangan memakai konflik berjalan" tetap berdiri kuat.

### 2.6 Aturan toko dan hukum
- **Pengecualian yang tidak disebut:** kebijakan Google Play yang sama umumnya memperbolehkan isi bernilai pendidikan, dokumenter, ilmiah, atau seni [S]. Jadi Surabaya dengan catatan sejarah punya dasar yang lebih baik daripada yang tersirat. https://support.google.com/googleplay/android-developer/answer/9878810
- **Pasang APK langsung:** FAQ Google menjawab tegas bahwa pemasangan langsung belum kena aturan 30 September 2026. Halaman akun terbatas memang masih menulis sebaliknya. FAQ lebih rinci, jadi saya lebih percaya FAQ; tetap uji di satu ponsel. https://developer.android.com/developer-verification/guides/faq
- Mengganti kunci debug membuat APK baru tidak bisa menimpa yang lama. Pemain harus mencopot, dan simpanan hilang. Lakukan **sebelum** dibagikan ke orang lain, dan sediakan salin simpanan.
- Tautan Supremacy: World War 3 kini 404 untuk saya. Jangan menjadikannya bukti utama.
- IGRS: tidak ada kabar aktif lagi yang saya temukan. https://www.metrotvnews.com/read/k8oCQjr0-kemkomdigi-pastikan-reaktivasi-igrs-rampung-2026

### 2.7 Komando: angkanya benar, artinya tidak [U, dari skrip percobaan komando]
"Titik tempur turun dari 5-6 menjadi 1" terjadi karena yang dihitung hanya 14 korps yang dipegang. Hasil itu pasti keluar dari cara menghitungnya. Yang terbukti cuma bahwa utara tidak runtuh dalam 90 hari, pada dua benih, dengan rekrutan baru ikut dihitung. Untuk Britania cara ini tidak menolong. Karena menyentuh simulasi dan simpanan, komando jangan disebut inti sebelum daftar front dicoba. Bisa jadi daftar front saja sudah cukup.

## 3. Yang saling bertentangan, dan pilihan saya

| Soal | Catatan berkata | Pilihan [P] |
|---|---|---|
| Sel Surabaya | 50 m (sejarah), 100 m (besar), 200 m (mesin) | Coba 200 dan 100 m di peta kasar. 200 m membuat garis viaduk hanya 16 sel; catatan modern menyebut 10-19 sel terlalu kasar untuk Jawa |
| Bingkai | 14 x 13, 30 x 30, 58 x 43 km | Sekitar 14 x 14 km, dengan jalan keluar di selatan |
| Satuan | Kompi, atau batalion | Batalion dan kelompok setara dulu. Kompi hanya bila sel 100 m terasa lebih baik |
| Waktu | Per jam, atau 1 hari permainan = 12 jam | Tanggal dan "pagi/malam" di layar; ukuran dalamnya disetel dari hasil main |
| Peta kedua | Ambarawa (sejarah), Biak atau Timor (mesin), Nusantara 1942 (besar), Jawa (modern) | Nusantara 1942, karena tidak perlu skala baru. Timor dicoret: catatan sejarah menyebutnya gerilya |
| Peta Jawa penuh | Langkah pertama (modern), paling akhir dan sangat besar (mesin) | Paling akhir. Jawa yang diuji punya garis 980 km dan pasokan 0,60-0,71 |
| Nusantara penuh | Peta kawasan (besar), jangan dimainkan sekaligus (modern: 0,078 px/km) | Bagian barat dan tengah saja, dibuka mendekat ke front |
| Nilai akhir | Hari, warga, senjata (sejarah); warga dan laskar belum ada di mesin | Versi pertama hanya hari bertahan dan satuan yang lolos |

Bentrok dengan selera pemilik:
- Tambahan aturan modern (kabut berdenyut, lingkar payung, warna selat, garis kapal) menumpuk tanda di peta yang justru ingin bersih.
- Emblem gabungan bernomor menyembunyikan pasukan, padahal pemilik ingin semua detail. Boleh hanya di zoom terjauh, dan harus terurai mengalir.
- Kota dengan lapisan hutan pinjaman bisa tampak seperti rimba. Belum pernah dilihat di layar permainan.
- Rancangan daftar front sudah sesuai selera asalkan tetap teks polos, paling banyak empat baris.

## 4. Peta yang diragukan seru dengan mesin garis

- **Perang yang sangat pendek.** Pada 1x (0,62 hari per detik) Kamboja 1978-79 selesai dalam 21 detik, Jawa Maret 1942 sekitar 15 detik, Balikpapan 34 detik. Tiap peta pendek butuh tempo sendiri, dan hanya catatan `mesin` yang menyadarinya.
- **Kamboja 1978-79** sebagai pilihan kedua meragukan: berat sebelah, hanya satu pihak bisa dimainkan, bukan "sekarang", dan ketegangan Thailand-Kamboja sedang tinggi. Tunda.
- **Biak, Tarakan, Balikpapan** punya garis, tetapi orang Indonesia bukan pihak yang dimainkan. Biak hanya punya sebagian garis. Jumlahnya juga berbeda karena cara hitung: 12.000 infanteri atau sekitar 28.000 orang semuanya.
- **Medan Area** kebanyakan diam. **Palembang 1947** paling dekat dengan "perang di pulau lain" dari pihak Republik, tetapi datanya belum cukup.
- **Tiongkok 1937** terlalu beku: 0,4% daratan berpindah dalam 120 hari. Daftar front tidak menyembuhkan itu. Perlu disetel tersendiri.

## 5. Bagian permintaan yang belum dijawab

1. **Asia Tenggara 1940-an sebagai peta khusus.** Pemilik menyebutnya tersurat. Yang ada hanya nama "Nusantara 1942", tanpa rancangan. Padahal ini paling murah: data peta Asia, sel 10 km, dan jadwal pendaratan sudah ada (Tarakan 11 Januari sampai Merak 1 Maret 1942 di `teater-asia.ts`). Mulai Januari 1942 juga menghapus 35 hari menunggu di pihak Hindia Belanda.
2. **"Beberapa pulau"** dijawab dengan peringkat 22 pertempuran, belum dengan satu rancangan.
3. **Sebagai siapa pemain bermain** saat sejarahnya kalah, dan apakah boleh memegang Inggris di Surabaya.
4. **Bentuk "modern" yang diinginkan pemilik.** Olah Yudha aman, tetapi musuh tanpa nama bisa terasa hambar. Tanyakan dengan contoh yang bisa dimainkan.
5. **Papua di peta Indonesia modern.** Menjadikannya medan perang tidak pantas. Memotongnya dari "peta Indonesia" juga bisa dibaca sebagai pernyataan. Pakai medan yang jelas sebagian saja dan beri nama medannya, bukan "Indonesia".
6. **Tampilan nyata.** Tidak ada satu pun gambar skala kota dalam rupa permainan, dan belum ada yang dicoba di ponsel atau oleh orang.
7. **Permainan sejenis.** Surabaya Inferno (Steam, 2020) sudah memakai Pertempuran Surabaya, dengan 64 pangkalan dari tempat nyata. Baru ada 5 ulasan. Pembeda kita adalah garis yang mengalir di ponsel, bukan sekadar temanya. https://store.steampowered.com/app/1393810

## 6. Urutan yang saya sarankan

1. **Perbaiki rute laut** dan uji ulang kedua teater. Beri pesan bila korps tidak menemukan jalan.
2. **Asia terasa dekat:** daftar front yang bisa diketuk, kembali ke tempat semula, kamera pembuka yang membingkai front, emblem gabungan di zoom terjauh. Tanpa menyentuh simulasi. Negara yang selalu sepi diberi keterangan jujur. Komando dan babak ditunda sampai ini dicoba.
3. **Irisan Surabaya: "Viaduk ke Wonokromo", 15 sampai 28 November 1945.** Dipilih karena garis awal dan akhirnya sama-sama bersumber kuat. Lihat bagian 7. Peta kasar, untuk diuji, belum dibagikan sebagai sejarah.
4. **Gerbang putusan.** Lulus: lanjut nomor 5. Gagal setelah dua putaran penyetelan: berhenti, jangan mendigit peta.
5. **Nusantara 1942** dari potongan peta Asia, mulai Januari 1942. Bila irisan Surabaya gagal, ini tetap memenuhi permintaan peta khusus.
6. **Surabaya lengkap, 10 sampai 28 November:** denah 1943, buku yang belum dibaca, bangunan, pembuka cerita Oktober, tembakan kapal. Pengungsi muncul sebagai arus; dinilai hanya kalau aturannya terasa wajar.
7. **Satu** perang di luar Surabaya: Ambarawa bila mengutamakan cerita dan mesin yang sama, Palembang 1947 bila datanya sudah cukup dan pemilik ingin pulau lain.
8. **Uji kecil Olah Yudha**: Biru lawan Jingga di peta yang sudah ada, tanpa drone dan rudal. Aturan modern dibangun hanya kalau bingkai ini disukai.
9. Jawa penuh, kampanye penyambung, Indocina: belum.

## 7. Peta pertama yang paling kecil

**Isi:** sekitar 14 x 14 km, 15 sampai 28 November, pemain di pihak Republik, satu sesi 6 sampai 10 menit pada 1x. Sekitar 7-9 satuan Inggris-India dan 12-16 satuan Republik.
**Keputusan pemain cuma tiga:** di mana menahan, kapan menyerang balik, kapan menarik satuan keluar ke selatan.
**Yang wajib dibuat:** blok skala dan tulisan satuan, laju jalan dan tempo, iklim tropis, gerbang keluar di selatan, akhir "mundur keluar kota" pengganti menyerah, dan satu lapisan rupa kampung yang tidak tampak seperti hutan.
**Yang sengaja tidak ada:** warga sebagai nilai, kapal, laskar, pihak Inggris, Oktober, peta digit halus.
**Nilai:** hari bertahan dan satuan yang selamat, dibandingkan dengan sejarah. Kota tetap jatuh; Republik bertahan. Tanpa perayaan.

### Dianggap berhasil bila semuanya terpenuhi [P, ambangnya usulan]
1. **Garis:** pada 20 benih tidak ada lubang di pedalaman yang lebih dari 4 sel atau bertahan lebih dari sehari.
2. **Sejarah:** jenderal lawan jenderal, Wonokromo jatuh antara 25 November dan 2 Desember pada sedikitnya 14 dari 20 benih. Hari ini 2 dari 6 pada peta lama, 0 dari 4 pada irisan.
3. **Keputusan berarti:** rencana yang baik bertahan sedikitnya 3 hari lebih lama daripada diam, dengan satuan selamat lebih banyak. Tidak ada satu gerakan yang menghentikan lawan selamanya. Hari ini gagal.
4. **Hidup:** seluruh garis terlihat di zoom memberi perintah, kontak pertama dalam 10 detik, dan jarang lebih dari 20 detik tanpa hal yang perlu diputuskan.
5. **Orang:** pemilik dan 5 orang lain mencoba di ponsel masing-masing. Sedikitnya 4 selesai tanpa dibantu, 3 mengulang atas kemauan sendiri, dan 4 bisa menceritakan mengapa mereka mundur. Pemilik berkata garisnya mengalir dan rupanya sekelas peta Eropa.
6. **Ponsel:** lancar di ponsel pemilik sepanjang satu sesi, tanpa panas berlebihan atau tersendat.
7. **Hormat:** dua pembaca, sedikitnya satu yang paham sejarah Surabaya, tidak menemukan kalimat yang merendahkan pihak mana pun atau menyajikan dugaan sebagai fakta.
8. **Tidak merusak:** Eropa dan Asia memberi hasil simulasi yang persis sama sebelum dan sesudah blok skala ditambahkan.

## 8. Pertanyaan untuk pemilik

1. Di Surabaya, apakah kamu menerima bahwa kota akhirnya jatuh, dan menang berarti bertahan lebih lama serta membawa pasukan keluar?
2. Untuk Asia Tenggara masa kini, apakah Biru lawan Jingga tanpa nama negara tetap menarik?
3. Setelah Surabaya, mana yang lebih kamu inginkan: Ambarawa, atau pertempuran di pulau lain?

## 9. Batas kritik ini

- Percobaan saya memakai pasukan karangan yang sama, 4 sampai 6 benih, tanpa manusia dan tanpa layar permainan. "Pemain menjejerkan" hanyalah satu rencana kaku.
- Irisan 15 km dibuat dengan mengubah skala peta kasar yang sudah ada; bagian utara garis bukan denah 1945.
- Jumlah batalion Inggris dari Kirby belum dicocokkan dengan sejarah divisi. Kronologi harian tetap bermutu C.
- Tidak ada catatan yang memberi lama pengerjaan yang bisa dipegang; saya juga tidak menaksirnya.
- Bagian hukum bukan nasihat hukum.

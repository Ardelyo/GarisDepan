# Peta besar: supaya luasnya Asia jadi rasa, bukan beban

> Catatan riset, bukan keadaan game. Lihat [README](README.md).

## Koreksi dan keadaan sesudahnya (24 Desember 2026, versi 0.6.1)

Angka di catatan ini diukur pada 0.4.0. Skrip dan hasil mentahnya tidak disimpan, jadi angkanya tidak bisa diulang dari repo.

- Sebab rute laut yang gagal (bagian 2.4) bukan ongkos taksiran arah. Sebabnya pembulatan `Float32Array`; lihat [kritik-konsep.md](kritik-konsep.md) 2.1. Di teater yang memakai `logistik` (Asia dan Asia Tenggara), ambangnya sekarang `1e-3` (`src/perang/sim/jalur.ts`).
- Komando sudah ada di Asia Tenggara (Nusantara 1942) dan di Asia Tenggara 1941 pada peta Asia. Di peta Asia hanya Jepang (Selatan, Tiongkok) dan Britania (Malaya dan Borneo, Birma dan India). Tabel di 5.1 adalah usulan awal, bukan isi game.
- Daftar front sudah ada: paling banyak 4 baris, 3 bila layar lebih lebar daripada tinggi, dan 2 bila tinggi layar di bawah 700 px, termasuk HP yang direbahkan (`src/perang/ui/front.ts`).
- Tempo "Tunggu" hanya ada di Asia Tenggara (Nusantara 1942).
- Tujuan per babak ada di Nusantara 1942 (`src/perang/sim/peran.ts`, `teater-asteng.ts`).
- Peta khusus yang sudah dibuat: Surabaya 1945 dan Nusantara 1942.
- Sambungan "Mainkan pertempurannya" dari peta besar (5.6) tidak ada di kode.

Catatan perancang permainan, 23 Desember 2026, ditulis terhadap GARIS DEPAN 0.4.0. Bagian yang dibahas: masalah ukuran peta. Isi sejarah tiap peta khusus dibahas catatan lain; di sini hanya cara peta khusus menolong peta besar.

Penanda: **[ukur]** diukur sendiri hari ini, **[sumber]** ada tautannya, **[taksir]** perkiraan, **[pendapat]** penilaian saya.

## 1. Kesimpulan pendek

Ukuran peta bukan masalah utamanya. Ada tiga hal lain yang membuatnya terasa kebesaran:

1. **Perang hanya mengisi sebagian kecil peta, dan pemain tidak diantar ke sana.** Dalam 120 hari, hanya 3,3% daratan Tiongkok 1937 pernah berada dalam 150 km dari pertempuran. Asia Tenggara 1941: 12,4%. [ukur]
2. **Beban tiap negara timpang.** Jepang 1941 memegang 52 korps dan biasanya 5 sampai 7 titik tempur sekaligus, yang terjauh terpisah sekitar 3.700 km. Uni Soviet dan Thailand 1937 melewati 99% harinya tanpa kejadian. [ukur]
3. **Setelah kamera digeser, tidak ada jalan pulang.** Kabar bisa diketuk untuk terbang ke lokasinya, tetapi hilang setelah 6,5 detik. [kode]

Usul: jangan memotong peta. Jadikan **komando** cara memainkan peta besar. Pemain memegang satu komando, dan komando lain negaranya dijalankan jenderal yang sudah ada di permainan. Empat hal menopangnya: daftar front yang bisa diketuk, kamera yang membingkai komando, tempo yang menunggu kejadian, dan tujuan per babak. Peta khusus menjadi pintu masuk kedua untuk orang yang ingin langsung bertempur.

Bagian yang paling meragukan sudah saya coba tanpa mengubah kode permainan. Saat 38 korps Jepang di utara diserahkan ke jenderal NPC yang ada sekarang, titik tempur yang harus dijaga pemain turun dari 5 atau 6 menjadi 1. Jumlah kota tidak berkurang, dan pasukan utara tetap utuh. [ukur, 2 benih, 90 hari]

## 2. Hasil ukur

Cara: `vite build` dimainkan lewat Chromium di 412x915 dan 915x412, ditambah simulasi asli tanpa layar (kode `src/perang/sim` yang sama). Mesin sedang dipakai pekerjaan lain dan peta digambar tanpa kartu grafis, jadi angka milidetik hanya bisa dibandingkan satu sama lain, bukan dibaca sebagai angka HP.

### 2.1 Layar dan usapan [ukur]

| Keadaan | Zoom (px/km) | Diameter korps | Luas layar 412x915 | Peta Asia = berapa layar |
|---|---|---|---|---|
| Zoom terjauh | 0,130 | 7 px | 3.175 x 7.053 km | 2,3 |
| Batas korps masih bisa diketuk | 0,27 | 9 px | 1.526 x 3.389 km | 10 |
| Kamera pembuka | 0,42 | 13 px | 981 x 2.179 km | 24 |
| Nyaman memberi perintah | 0,85 | 24 px | 485 x 1.076 km | 99 |

- Batas nyaman 24 px saya ambil dari ukuran sasaran sentuh minimum WCAG 2.2 [sumber: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html]. Permainan sudah memberi jarak toleransi 24 px di sekitar jari, jadi di 0,42 korps tetap bisa diketuk. Yang sulit adalah memilih satu dari yang bertumpuk.
- Di zoom terjauh, ketukan pada korps tidak dibaca sama sekali (`lapis.skala > 9`). Posisi tegak juga tidak pernah memuat seluruh lebar peta: paling jauh 3.175 dari 7.680 km.
- Satu usapan cepat selebar 70% layar tegak, termasuk luncurannya: 686 km di zoom 0,42 dan 360 km di 0,8. Pada posisi rebah: 1.525 dan 800 km.
- Berpindah antara dua front terjauh, tegak, mendatar: Tiongkok 1937 (1.063 km) 2 usapan di 0,42 dan 3 di 0,8. Britania 1941 (2.309 km) 4 dan 7. Jepang 1941 (3.698 km) 6 dan 11.
- Korps sendiri yang terlihat saat perang dibuka, tegak: Jepang 1941 5 dari 52, Hindia Belanda 7 dari 14, Tiongkok 1937 12 dari 17, Komunis Tiongkok 1 dari 1.

### 2.2 Kapan perang sampai ke pemain [ukur]

Negara pemain dijalankan jenderal NPC, benih 3, 120 hari. Kecepatan 1x = 0,62 hari per detik; tombol "4x" sebenarnya 3 hari per detik (4,8 kali lipat). "Hari sepi" = tidak ada korps bertempur, tidak ada kejadian negara itu atau dalam 300 km, dan kurang dari 3 petak berpindah tangan dalam 200 km dari korpsnya. "Titik tempur" = gugus korps bertempur yang jarak antarkorpsnya di bawah 300 km.

| Perang | Negara | Korps | Kontak pertama (hari) | Detik 1x / 4x | Hari sepi | Titik tempur median / 90% / maks |
|---|---|---|---|---|---|---|
| Tiongkok 1937 | Tiongkok | 17 | 1,7 | 3 / 0,6 | 3% | 2 / 2 / 3 |
| | Jepang | 12 | 1,9 | 3 / 0,6 | 1% | 2 / 2 / 3 |
| | Komunis Tiongkok | 1 | 65,8 | 106 / 22 | 86% | 0 / 0 / 1 |
| | Kwangsi | 2 | 72,1 | 116 / 24 | 62% | 0 / 1 / 1 |
| | Uni Soviet | 8 | tidak pernah | - | 99% | 0 / 0 / 0 |
| | Thailand | 2 | tidak pernah | - | 99% | 0 / 0 / 0 |
| Asia Tenggara 1941 | Hindia Belanda | 14 | 35,3 | 57 / 12 | 42% | 0 / 2 / 2 |
| | Jepang | 52 | 0,7 | 1 / 0,2 | 0% | 7 / 9 / 10 |
| | Britania | 15 | 1,2 | 2 / 0,4 | 0% | 3 / 4 / 4 |
| | Amerika | 7 | 15,2 | 24 / 5 | 8% | 1 / 1 / 1 |
| | Tiongkok | 37 | 0,5 | 1 / 0,2 | 0% | 3 / 4 / 5 |
| | Thailand | 5 | 36,4 | 59 / 12 | 21% | 1 / 1 / 2 |
| | Uni Soviet | 13 | tidak pernah | - | 93% | 0 / 0 / 0 |
| Pembanding: Front Timur 1941, 90 hari | Jerman | 71 | 0,05 | 0 / 0 | 0% | 1 / 2 / 3 |
| | Uni Soviet | 78 | 0,05 | 0 / 0 | 0% | 3 / 3 / 4 |

- Hasilnya mirip dengan benih 7 dan pemain yang tidak memberi perintah apa pun: Kwangsi baru bertempur di hari 71, Komunis Tiongkok hari 45, Hindia Belanda hari 35, Jepang 1941 punya 5 titik tempur (median).
- Hindia Belanda ada di urutan pertama daftar Asia Tenggara 1941 dan kemungkinan besar dipilih pemain Indonesia [pendapat]. Pemainnya menunggu 57 detik di 1x sampai kontak pertama. Pada percobaan benih 3 dengan jenderal NPC, negara itu kalah di hari 102.
- Front Timur punya titik tempur sedikit walau korpsnya 71, karena semuanya satu garis sambung. **Yang melelahkan bukan jumlah korps, melainkan jumlah front yang terpisah.**

### 2.3 Tanah menganggur [ukur]

Tanpa pemain. Asia 120 hari, Front Timur 60 hari.

| | Tiongkok 1937 | Asia Tenggara 1941 | Front Timur 1941 |
|---|---|---|---|
| Daratan yang pernah dalam 150 km dari tempur | 3,3% | 12,4% | 13,9% |
| Daratan yang berpindah tangan | 0,4% | 11,0% | 5,3% |
| Hari-korps tempur yang masuk jendela 1.600 x 1.600 km | 100% | 58% | 85% |
| Jendela 2.560 x 2.240 km (11% peta Asia) | 100% | 73% | 90% |
| Jendela 3.840 x 3.360 km (25% peta Asia) | 100% | 85% | 94% |

Artinya kedua perang Asia butuh obat berbeda. Tiongkok 1937 cukup dibingkai pada satu jendela. Asia Tenggara 1941 memang perang banyak tempat, sehingga perlu pembagian komando.

Laut mengisi 56% peta Asia dan 35% peta Eropa.

### 2.4 Lama perjalanan korps [ukur]

Satu korps dipindahkan lewat perintah gerak yang sama dengan milik pemain.

| Rute | Jarak lurus | Hari | Detik 1x / 4x |
|---|---|---|---|
| Mukden ke Tangshan | 501 km | 3,9 | 6 / 1 |
| Hsuchow ke Paoting | 531 km | 7,1 | 12 / 2 |
| Malang ke Bandung | 579 km | 10,5 | 17 / 3 |
| Kanton ke Hankow | 830 km | 14,5 | 23 / 5 |
| Bandung ke Balikpapan (laut) | 1.218 km | 12,5 | 20 / 4 |
| Saigon ke Bangkok | 746 km | 17,2 | 28 / 6 |
| Medan ke Palembang | 1.005 km | 33,0 | 53 / 11 |
| Kunming ke Changsha | 1.080 km | 35,2 | 57 / 12 |
| Poona ke Rangoon | 2.326 km | 51,1 | 82 / 17 |
| Pembanding: Berlin ke Warsawa | 519 km | 6,5 | 10 / 2 |

Lamanya masuk akal untuk perang sungguhan, jadi jangan dipercepat. Yang perlu diubah adalah apa yang dilakukan pemain sambil menunggu.

**Temuan sampingan, perlu diperbaiki lebih dulu.** Di Asia Tenggara 1941, perintah gerak dari kepulauan Jepang ke selatan tidak jalan: Tokyo ke Saigon, Kanton, dan Takao, serta Kumamoto ke Saigon. Setelah 20 hari korpsnya bergeser 0 km, dan tidak ada pesan yang keluar dari simulasi. Arah sebaliknya, Takao ke Tokyo, ketemu dalam 4 ms. Kumamoto ke Saigon baru ketemu bila batas pencarian dinaikkan dari 60.000 ke antara 1 dan 8 juta simpul. Dugaan saya: ongkos taksiran arah (0,5) lebih besar daripada ongkos rel (0,36), sehingga petak di dekat rel dibuka berulang kali (`jalur.ts`, `cari`). Ini diuji di tingkat simulasi dengan fungsi yang dipanggil antarmuka (`pindahkan`), belum dengan jari di layar.

### 2.5 Beban mesin [ukur, mesin bersama]

| | Langkah simulasi median | 95% | Terburuk |
|---|---|---|---|
| Tiongkok 1937 | 0,6-0,8 ms | 2-7 ms | 38 ms |
| Asia Tenggara 1941 | 2,3-2,9 ms | 6-16 ms | 93 ms |
| Front Timur 1941 | 1,6-1,7 ms | 3-7 ms | 43 ms |

Menggambar korps dan tulisan: median 1,3-3,9 ms. Pada "4x" ada sekitar 60 langkah per detik, jadi Asia Tenggara memakai kira-kira 150 ms dari tiap detik di mesin ini. Bila HP tiga kali lebih lambat, sudah mendekati setengah detik per detik [taksir]. **Kecepatan di atas "4x" jangan dijanjikan sebelum diukur di HP.** Ukuran peta sendiri tidak mahal: Tiongkok 1937 memakai peta yang sama dan lebih ringan daripada Front Timur.

## 3. Pelajaran dari permainan lain

| Permainan | Cara mengatasi ukuran | Pelajaran untuk kita |
|---|---|---|
| Supreme Commander | Satu gerak zoom dari satuan sampai seluruh peta. Di titik terjauh satuan menjadi ikon, peta sampai 80 x 80 km. Perancangnya menyebut zoom ini unsur rancangan kunci. [sumber 1, 2] | Kita sudah punya setengahnya. Yang kurang: di zoom terjauh kita tidak bisa mengetuk apa pun dan tidak terlihat mana yang genting. |
| Hearts of Iron 4 | Tentara digabung ke garis front, lalu komputer menjalankan rencana. Menurut catatan pengembang, lawan komputer memakai alat yang sama dengan pemain. [sumber 3, dari kutipan hasil pencarian] | Jenderal NPC kita juga memakai perintah yang sama dengan pemain. Menyerahkan front ke jenderal itu langkah pendek. |
| Victoria 3 | Perang diserahkan ke jenderal per front. Pemain mengeluh: front terlalu banyak, pecah sendiri, dan pasukan pulang tiba-tiba. Pembaruan kemudian menggabungkan front berdekatan; dalam satu contoh 13 front menjadi 2. [sumber 4, 5] | Batas komando harus **tetap** dan bernama tempat, tidak dihitung ulang tiap hari. Front berdekatan digabung di daftar. |
| Unity of Command 2 | Satu operasi per peta, dengan sasaran utama dan sampingan yang punya batas giliran. Skala dipertajam dari 20 ke 15 km per petak karena medannya lebih kecil. [sumber 6, 7] | Peta khusus butuh skala sendiri, bukan potongan peta besar yang diperbesar. Sasaran bertenggat membuat pemain tahu ke mana melihat. |
| Strategic Command: War in the Pacific | Kampanye utama 36.000 petak, sekitar 80 km per petak. Dijual bersama 5 kampanye mini: Khalkhin Gol 1939, Solomon, Mariana, Iwo Jima, Mantsyuria 1945. [sumber 8] | Contoh paling dekat dengan permintaan pemilik: peta besar dan peta khusus berdampingan, tidak saling mewajibkan. |
| Panzer Corps | 26 skenario dalam satu pohon. Pasukan inti ikut terbawa, dan hasil perang menentukan cabang. [sumber 9] | Untuk tautan antarperang, "pasukan ikut terbawa" lebih murah dan lebih terasa daripada peta strategi kedua. |
| Rise of Nations | Papan bergiliran seperti Risk, tiap serangan dimainkan langsung sampai 90 menit. [sumber 10] | Dua lapis permainan sama dengan dua permainan yang harus dirawat. |
| Total War | Peta kampanye bergiliran, perang langsung. [sumber 11] | Sama. Pola ini lahir dari permainan bergiliran; punya kita mengalir terus. |
| Company of Heroes 3 | Peta Italia besar di atas perang langsung. PC Gamer: perjalanan ke Roma hampir 40 jam dengan "hardly any resistance at all", kampanyenya "largely pointless". [sumber 12] | Peringatan terkuat. **Peta besar tanpa lawan yang bertindak lebih buruk daripada peta kecil.** Uni Soviet dan Thailand 1937 kita ada di posisi itu. |
| Steel Division 2 | Peta operasi dengan satuan batalion, tiap bentrokan bisa dimainkan. PC Gamer menyebut kampanyenya "terrible" sambil memuji perang langsungnya. [sumber 13] | Jangan mulai dari kampanye penyambung. Buat perangnya enak dulu. |
| Bad North | Pulau kecil, satu masalah per layar, waktu melambat saat memilih pasukan. Ulasan 148Apps mengeluhkan waktu yang terus berganti kecepatan. [sumber 14] | Ukuran satu pulau cocok untuk HP. Perubahan kecepatan harus jarang dan halus. |
| Radio Commander | Tombol percepat antar kejadian. Permainan melambat sendiri saat ada sesuatu. [sumber 15] | Persis tempo yang kita butuhkan untuk hari sepi. |

Yang tidak berhasil saya pastikan: alasan perancang Hearts of Iron 4 membuat front (halaman forumnya tidak terbuka) dan aturan auto-resolve Total War. Keduanya tidak menjadi dasar usul di bawah.

## 4. Menimbang tujuh jalan keluar

Biaya: kecil = satu bagian antarmuka. Sedang = menyentuh simulasi dan simpanan. Besar = isi baru atau lapis permainan baru.

| Jalan | Untung | Rugi | Biaya | Putusan |
|---|---|---|---|---|
| **A. Main satu wilayah, sisanya disederhanakan jadi angka** | Ringan, fokus | Perlu aturan kedua untuk "sisanya". Garis di tepi wilayah mudah terlihat putus, padahal pemilik tidak mau front berlubang. Simulasi penuh sudah murah. | Besar | Tolak bentuk ini, ambil manfaatnya lewat B |
| **B. Komando: pegang satu bagian, jenderal memegang sisanya** | Seluruh garis tetap hidup. Jepang turun dari 5-6 titik tempur ke 1. Memakai kode jenderal yang ada. | Jenderal bisa berbuat bodoh dan pemain kesal. Rekrutan dan industri harus dibagi jelas. | Sedang | **Inti** |
| **C. Daftar front dan lompat** | Mengganti 6 sampai 11 usapan dengan satu ketukan. Terbang kamera sudah ada. | Bisa jadi panel ramai bila tidak dibatasi 4 baris | Kecil | **Ambil, kerjakan pertama** |
| **D. Tempo menunggu kejadian** | Hari sepi lewat cepat. 120 hari Komunis Tiongkok turun dari 194 ke sekitar 62 detik, Kwangsi ke sekitar 98 detik. [hitung dari 2.2] | Tidak menolong Jepang, Britania, dan Tiongkok 1941 yang tidak pernah sepi. Kecepatan yang berganti-ganti mengganggu. | Kecil | **Ambil, sebagai pilihan keempat tombol laju** |
| **E. Pembingkaian kamera** | Pemain selalu melihat pasukannya. Jepang kini membuka dengan 5 dari 52 korps di layar. | Komando lebar tetap butuh zoom jauh | Kecil | **Ambil** |
| **F. Tujuan per babak** | Menjawab "sekarang ke mana?" dan mengisi waktu tunggu | Bila terlalu ketat, terasa digiring | Sedang, isi per negara | **Ambil, setelah B** |
| **G. Kampanye penyambung peta besar dan perang khusus** | Megah, memberi arti pada tiap perang | Dua lapis permainan. Bukti buruk dari dua permainan besar. Skala waktu berbeda: hari di peta besar, jam di kota. | Besar | **Tunda.** Mulai dari sambungan ringan di 5.6 |

### Aturan ukuran untuk peta baru [usul, dari hasil ukur]

Peta kita yang paling enak dimainkan adalah Front Timur. Dari angkanya:

1. Kepadatan di layar perintah (485 x 1.076 km, zoom 0,85): Front Timur sekitar 8 korps, Eropa 1939 10, Asia Tenggara 4, Tiongkok 1,7, bila seluruh layar berisi daratan. **Sasaran peta baru: 6 sampai 12 satuan di layar perintah dekat garis.**
2. Pemain memegang paling banyak 3 titik tempur dalam 90% harinya.
3. Kontak pertama paling lambat 10 detik di 1x.
4. Hari sepi di bawah 15%.
5. Dari satu ujung ke ujung lain paling banyak 3 usapan di zoom pembuka.

Peta khusus yang gagal pada tiga dari lima ukuran ini perlu diperkecil, bukan ditambah pasukan.

## 5. Usul: lima bagian yang saling menguatkan

### 5.1 Komando (inti)

Pada layar pilih negara, negara yang frontnya terpisah menawarkan 2 atau 3 komando bernama tempat. Batasnya data tetap di berkas teater. Negara satu front tidak ditanya apa pun.

| Negara | Komando yang ditawarkan |
|---|---|
| Jepang 1941 | Selatan (14 satuan) / Tiongkok dan utara (38 korps) / Semua |
| Britania 1941 | Malaya dan Singapura / Burma dan India / Semua |
| Tiongkok 1941 | Garis Yangtze / Barat dan Jalan Burma / Semua |
| Tiongkok 1937 | Dataran utara / Muara Yangtze / Semua |
| Hindia Belanda 1941 | tidak ditanya. Garnisun luar Jawa boleh diserahkan ke jenderal. |

- Korps di luar komando tetap sungguhan, bergerak, dan terlihat. Di peta emblemnya sedikit lebih redup. Diketuk: "Dipimpin Jenderal Yamada. Ambil alih?" (nama jenderal cukup jabatan bila tokohnya tidak pasti).
- Pemain bisa menerima atau menyerahkan komando kapan saja. **Batas komando tidak pernah bergeser sendiri.** Itu keluhan utama pada Victoria 3.
- Jenderal hanya menerima tiga pesan: Bertahan, Seimbang, Tekan. Tidak ada panel strategi.
- Rekrutan dibagi otomatis menurut jumlah korps, dan pemain boleh meminta bantuan: "Kirim 1 korps dari utara, tiba 14 hari."
- "Semua" tetap ada untuk pemain yang ingin memegang semuanya.

Hasil percobaan, 90 hari, garis batas tetap di tengah peta, pemain tidak memberi perintah [ukur]:

| Jepang 1941 | Memegang semua 52 | Memegang selatan 14 |
|---|---|---|
| Titik tempur yang harus dijaga, median / 90% | 6 / 7 dan 5 / 7 | 1 / 2 dan 1 / 2 |
| Orang di utara, awal 1.427 ribu | 1.384 dan 1.340 ribu | 1.554 dan 1.554 ribu (termasuk rekrutan) |
| Kota yang dikuasai, awal 134 | 137 dan 135 | 135 dan 141 |
| Waktu pikir jenderal | - | median 0,9 ms, terburuk 7 ms, tiap 2,4 hari |

Untuk Britania hasilnya tidak menolong: dengan batas yang saya coba (sekitar garis Burma), titik tempur tetap 2 dan kota tetap hilang, 115 menjadi 88. Letak batas perlu dicoba per negara. Percobaan ini juga belum menilai apakah keputusan jenderal **terasa** masuk akal bagi pemain.

### 5.2 Daftar front

Baris teks kecil di bawah neraca, tempat kabar muncul sekarang. Tanpa kotak dan tanpa latar. Tiap baris: tanda keadaan, nama tempat, satu kata.

- Paling banyak 4 baris di posisi tegak, 3 di posisi rebah. Titik tempur berjarak di bawah 500 km digabung. Dengan aturan itu Jepang yang memegang semuanya pun hanya punya median 3 baris, 90% harinya paling banyak 4. [ukur]
- Diketuk: kamera terbang dan membingkai front itu di zoom sekitar 0,6 sampai 0,85. Diketuk lagi: kembali ke tempat semula.
- Urutan tetap menurut tempat, bukan menurut kegentingan, supaya jari hafal letaknya. Yang genting berubah warna, tidak pindah baris.
- Kabar yang sudah lewat tidak hilang tanpa bekas: ia menjadi keadaan di baris frontnya.
- Bila front di luar layar mendadak genting, muncul panah kecil di tepi layar ke arahnya.

### 5.3 Kamera yang membingkai

- Perang dibuka dengan seluruh komando terlihat selama satu tarikan napas, lalu turun ke front pertama.
- Ketuk dua kali di laut atau tanah kosong: keluar ke bingkai komando. Ketuk dua kali di satu tempat: turun ke situ.
- Di zoom jauh, korps berdekatan digabung menjadi satu emblem dengan angka jumlahnya, bisa diketuk untuk turun ke sana. Ini menutup lubang "di bawah 0,27 tidak bisa mengetuk apa pun". Perpindahannya harus mengalir mengikuti zoom, seperti penguraian divisi sekarang.
- Batas geser bebas, tetapi luncuran kamera melambat di tepi komando.

### 5.4 Tempo "Tunggu"

Tombol laju mendapat pilihan keempat: 1x, 2x, 4x, **Tunggu**. Selama sepi, waktu berjalan di laju "4x" yang ada; menjelang kejadian, turun halus ke 1x dalam sekitar satu detik nyata.

- Hanya enam hal yang memperlambat: kontak pertama di sebuah front, pasukan sendiri terkepung, kota tujuan berpindah tangan, pendaratan, serangan sendiri selesai atau tertahan, dan korps tiba di tujuan.
- Setelah melambat, tidak mempercepat lagi selama 8 detik nyata. Aturan ini menjawab keluhan pada Bad North.
- Bukan bawaan untuk Jepang, Britania, dan Tiongkok 1941. Mereka tidak pernah sepi.
- Bawaan untuk Hindia Belanda: 120 hari-nya memang berisi 42% hari sepi, dan kontak pertama jatuh sekitar 12 detik, bukan 57.

### 5.5 Babak

Tujuan perang dipecah menjadi 2 sampai 4 babak, masing-masing satu kalimat dan satu tempat di peta. Contoh Hindia Belanda 1941: "Sebelum mereka datang: perkuat Palembang dan Balikpapan", lalu "Tahan pintu masuk Jawa", lalu "Bertahan di Bandung". Babak pertama mengubah 35 hari tunggu menjadi 35 hari persiapan. Tanggal dan urutannya harus diperiksa penulis sejarah.

Meleset dari babak tidak berarti kalah. Hanya babak berikutnya yang berubah.

### 5.6 Peta khusus sebagai pintu kedua

Daftar perang dibagi menurut lama bermain, bukan menurut mesin:

- **Perang besar**: Eropa, Asia. Untuk duduk lama.
- **Kawasan**: Nusantara 1942 dan Asia Tenggara masa kini. Satu komando seukuran layar.
- **Pertempuran**: Surabaya 1945 dan pulau lain. Selesai dalam sekali duduk.

Sambungan ringan yang cukup untuk awal:

1. Di peta besar, ketika tanggal dan tempatnya cocok, baris front menawarkan "Mainkan pertempurannya". Perang besar dijeda dan disimpan. Hasilnya kembali sebagai satu akibat sederhana. Boleh ditolak tanpa rugi.
2. Dari pertempuran, "Lihat perang besarnya" membuka peta Asia di tempat itu.

Tidak semua cocok disambung. Surabaya terjadi pada akhir 1945, sesudah rentang perang Asia yang ada, jadi berdiri sendiri. Kota juga tidak bisa dimainkan di petak 10 km: Surabaya hanya beberapa petak [taksir]. Dengan jumlah petak yang sama seperti Eropa (576 x 432), petak 100 m memberi medan 58 x 43 km. Itu butuh aturan waktu dalam jam dan jangkauan tembak sendiri.

Untuk peristiwa yang melibatkan warga sipil: sebut korban dengan jujur, jangan jadikan nilai atau hadiah.

### 5.7 Negara yang sepi

Uni Soviet dan Thailand 1937, Uni Soviet 1941: jangan ditampilkan sejajar dengan Tiongkok dan Jepang. Pindahkan ke barisan "Negara lain" dengan kalimat jujur: "Kemungkinan besar kamu hanya berjaga." Kwangsi dan Komunis Tiongkok lebih baik menjadi komando di dalam pihak Tiongkok, atau diberi perang sendiri.

## 6. Bagaimana kelimanya saling menguatkan

- Komando menentukan **apa** yang jadi urusan pemain, daftar front menunjukkan **di mana**, kamera **mengantar**, tempo menentukan **kapan**, babak memberi alasan **mengapa**.
- Tanpa komando, daftar front Jepang tetap penuh dan tempo "Tunggu" tidak pernah berjalan cepat. Karena itu komando inti.
- Tanpa daftar front, komando hanya memperkecil masalah, belum menghilangkan usapan.
- Kelimanya dipakai lagi di peta khusus tanpa perubahan.

## 7. Gambar kasar

Gaya sekarang: emblem mengambang, teks langsung di atas peta, tanpa panel di layar perang.

**Pilih komando** (hanya untuk negara berfront terpisah, di layar pilih yang sudah ada)

```
+--------------------------------------+
| <-  Tiongkok 1937  ASIA TENGGARA 1941|
|                                      |
|      [peta: tiga daerah bernama,     |
|       yang dipilih terang,           |
|       lainnya redup]                 |
|              Tiongkok                |
|                  o o o               |
|                                      |
|        SELATAN                       |
|      <> <>    <>                     |
|--------------------------------------|
|  (NL)   <JP>   (UK)   (US)   (CN)    |
|  Jepang                              |
|  Tujuan: Singapura, Rangoon, Manila  |
|                                      |
|  Kamu memimpin                       |
|  [ Selatan ][ Tiongkok ][ Semua ]    |
|  14 satuan. Sisanya dipimpin         |
|  jenderal, bisa diambil kapan saja.  |
|  [ Pimpin Jepang                 > ] |
+--------------------------------------+
```

**Layar perang, tegak**

```
+--------------------------------------+
| 14 Januari 1942        [ || | T | = ]|
| 1,87 juta ======---- 2,40 juta       |
|                                      |
| ! Malaya       terobos               |  <- teks polos di peta
| . Filipina     tenang                |     ! = warna genting tema
| ~ Borneo       berlayar, 3 hari      |
|                                      |
|            <JP>                      |
|          ___/\___   garis depan      |
|         (UK)  (UK)                   |
|                                      |
|   Kuala Lumpur                       |
|                                    > |  <- panah tepi: front lain
|                                      |     mendadak genting
|          Babak 1: Singapura          |
|                                      |
|  (Bertahan) <<SERANG>> (Udara) (Pas.)|
+--------------------------------------+
```
T = tempo "Tunggu".

**Ditarik jauh: gugus bernomor, bisa diketuk**

```
+--------------------------------------+
| 14 Januari 1942        [ || | T | = ]|
|                                      |
|        <21>   Tiongkok (redup,       |
|          dipimpin jenderal)          |
|                                      |
|   (3)              <4>  Luzon        |
|  Burma     <3>                       |
|          Malaya !                    |
|              (2)    <2> Borneo       |
|         Sumatra                      |
|               (5) Jawa               |
|  (Bertahan) <<SERANG>> (Udara) (Pas.)|
+--------------------------------------+
```

**Rebah**

```
+------------------------------------------------------------------+
| 14 Januari 1942                                   [ || | T | = ] |
| 1,87 juta =====---- 2,40 juta                                    |
| ! Malaya    terobos                                              |
| . Filipina  tenang              (peta)                           |
| ~ Borneo    berlayar, 3 hari                                   > |
|                                                                  |
|                                 (Bertahan) <<SERANG>> (Ud) (Pas) |
+------------------------------------------------------------------+
```

**Korps di luar komando diketuk** (kartu yang sudah ada, isi berubah)

```
   Korps Infanteri IX              x
   Dipimpin komando Tiongkok
   Pesan:  [Bertahan] [Seimbang] [Tekan]
   [ Ambil alih komando ini ]
   [ Minta korps ini ke Selatan, tiba 14 hari ]
```

## 8. Urutan kerja yang disarankan

1. **Perbaiki rute laut jauh** (2.4), dan beri pesan bila sebuah korps tidak menemukan jalan. Tanpa ini komando selatan Jepang tidak bisa dibantu dari utara.
2. **Daftar front, kamera, gugus bernomor.** Tidak menyentuh simulasi, langsung terasa di Eropa juga.
3. **Tempo "Tunggu".** Kecil.
4. **Komando.** Menyentuh simulasi, simpanan, dan layar pilih. Mulai dari Jepang 1941 saja, mainkan, baru negara lain.
5. **Babak**, dimulai dari Hindia Belanda 1941.
6. **Satu peta khusus** untuk menguji skala lain sebelum membuat beberapa.
7. Sambungan peta besar dan pertempuran bila nomor 6 memang enak dimainkan.

Cara tahu berhasil: ulang pengukuran bagian 2. Targetnya, untuk setiap negara di barisan utama, titik tempur 90% paling banyak 3, kontak pertama paling lambat 10 detik (dengan "Tunggu", 15 detik), dan semua front terjangkau satu ketukan.

## 9. Yang belum pasti

- Belum ada orang sungguhan yang mencoba. Semua "terasa" di sini penilaian saya.
- Tabel 2.2 memakai jenderal NPC sebagai pemain. Pemain manusia menyerang lebih awal dan menaikkan jumlah front. Tiap negara hanya diuji 1 atau 2 benih.
- Kurangnya gerak di Tiongkok 1937 (0,4% daratan berpindah dalam 120 hari, sekitar 90 ribu km2, tanpa pemain) bisa berarti perangnya terlalu beku. Itu soal imbangan, bukan ukuran peta, dan perlu dicek tersendiri.
- Berapa banyak kebebasan yang mau dilepas pemilik ke jenderal adalah soal selera. Karena itu "Semua" harus tetap ada.
- Kinerja di HP belum diukur.
- Nama jenderal dan pembagian komando perlu diperiksa penulis sejarah.

## 10. Sumber

1. Supreme Commander, zoom, ikon, ukuran peta: https://en.wikipedia.org/wiki/Supreme_Commander_(video_game)
2. Wawancara Chris Taylor: https://www.mcvuk.com/development-news/qa-chris-taylor-talks-strategy/
3. Hearts of Iron 4, catatan pengembang 45 (dibaca lewat kutipan mesin pencari, halamannya tidak terbuka): https://forum.paradoxplaza.com/forum/threads/hearts-of-iron-iv-45th-development-diary-19th-of-february-2016.909353/
4. Victoria 3, catatan pengembang 93 (lewat kutipan mesin pencari): https://admin-forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-93-military-improvements-in-open-beta.1596396/page-9
5. Victoria 3, 13 front menjadi 2: https://www.pcgamesn.com/victoria-30/update-military-improvements
6. Unity of Command 2, skala peta: https://unityofcommand.net/blog/page/3
7. Unity of Command 2, sasaran dan batas giliran: https://www.wargamer.com/reviews/unity-of-command-2/
8. Strategic Command WWII: War in the Pacific: https://store.steampowered.com/app/2740080
9. Panzer Corps: pasukan inti terbawa, https://forum.slitherine.com/viewtopic.php?p=228332. Angka 26 skenario dan pohon bercabang hanya dari kutipan mesin pencari; halaman aslinya tidak terbuka (404), jadi belum terverifikasi.
10. Rise of Nations: https://en.wikipedia.org/wiki/Rise_of_Nations
11. Total War: https://en.wikipedia.org/wiki/Total_War_(video_game_series)
12. Company of Heroes 3: https://www.pcgamer.com/company-of-heroes-3-review/
13. Steel Division 2: https://www.pcgamer.com/steel-division-2-review/ dan https://steeldivision.fandom.com/wiki/Army_General
14. Bad North: http://www.148apps.com/reviews/bad-north-jotunn-edition-review/
15. Radio Commander: https://www.gamegrin.com/reviews/radio-commander-review
16. Ukuran sasaran sentuh: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html

# Pertempuran di Indonesia sebagai peta khusus: catatan sejarawan

> Catatan riset, bukan keadaan game. Lihat [README](README.md).

## Koreksi dan keadaan sesudahnya (24 Desember 2026, versi 0.6.1)

- Brigade 49 pada 10 November: 6/5 Mahratta tampaknya sudah pergi. Kirby hlm. 338 menyebutnya di Semarang. Game memakai 4/5 Mahratta dan 5/6 Rajputana (`src/perang/sim/teater-surabaya.ts`). Daftar di 1.3 perlu dibaca dengan itu.
- "Lambat, bertahap, dan rata" di 1.4 tidak bersumber; lihat [kritik-konsep.md](kritik-konsep.md) 2.4. Angka 295 di 1.6 mencakup seluruh Jawa sampai 22 November, termasuk korban Oktober.
- Skenario Surabaya sudah dibuat dengan sel 100 m dan bingkai 14 x 16 km, bukan sel 50 m dan 14 x 13 km seperti di 1.2.
- Tanggal garis di game: viaduk 14 November dan Tunjungan 21 November (keduanya ditandai tidak pasti), Kanal Wonokromo 28 November. Lancer ke-13 datang 18 November.
- Catatan sejarah di game: Inggris menghitung 1.618 jenazah pejuang dan menaksir 4.697 korban seluruhnya; sumber lain menyebut 6.000 sampai 16.000 orang tewas.
- Jawa 1942 kini sebagian tercakup di Nusantara 1942. Pertempuran lain di catatan ini belum dibuat.

Tanggal catatan: 23 Desember 2026. Hanya analisa konsep, tidak ada kode yang diubah.

Tanda yang dipakai:
- **[S]** = ada sumbernya, tautan disebut.
- **[H]** = hitungan saya dari koordinat OpenStreetMap (jarak garis lurus) atau dari angka sumber.
- **[P]** = perkiraan atau pendapat saya, bukan fakta sumber.
- Mutu sumber: **A** sejarah resmi/akademik yang saya baca langsung, **B** museum atau media, **C** Wikipedia, blog, atau ringkasan hasil pencarian yang halamannya tidak berhasil saya buka.

## 0. Jawaban singkat

1. **Surabaya 10 sampai 28 November 1945 adalah yang paling cocok**, dan cocok secara jujur: sejarah resmi Inggris sendiri menggambarkannya sebagai maju bertahap, sejengkal demi sejengkal, dengan garis timur-barat yang bisa disebut tempatnya. Ukurannya kira-kira 14 x 13 km, 19 hari.
2. **Tiga hari 28 sampai 30 Oktober 1945 bukan pertempuran garis.** Itu pos-pos kecil Brigade 49 yang terkepung di seluruh kota. Jangan dipaksa jadi garis; jadikan pembuka cerita atau skenario "pos terkepung" tersendiri.
3. Menang tidak boleh berarti merebut pelabuhan. Pejuang kehilangan kota, jadi ukurannya: hari bertahan, warga yang sempat keluar, dan senjata yang terselamatkan.
4. Sesudah Surabaya: **Ambarawa, Medan Area, Palembang 1947** untuk Revolusi, dan **Balikpapan/Tarakan 1945** serta **Jawa Maret 1942** untuk Perang Dunia II. Yogyakarta 1 Maret, Margarana, dan Trikora bukan perang garis; kalau tetap dibuat, bentuk permainannya harus lain.

## 1. Surabaya, Oktober sampai November 1945

### 1.1 Sumber utama
- S. Woodburn Kirby, *The War Against Japan* jilid V (sejarah resmi Inggris, 1969), hlm. 322-336 dan Lampiran 29. Mutu A, tetapi sudut pandang Inggris: pejuang disebut "extremists", dan ia sendiri menulis bahwa rincian harian pendudukan kota "di luar cakupan jilid ini". https://archive.org/details/war-against-japan-vol-5
- Kronologi harian Indonesia dari Abhiseva.id, yang mencantumkan *Sejarah Nasional Indonesia VI* dan Ricklefs sebagai bacaan. Mutu C, tetapi satu-satunya yang saya temukan lengkap per hari. https://www.abhiseva.id/2025/05/pertempuran-surabaya-10-november-1945.html
- Garis pertahanan: Suara Surabaya (narasumber Begandring Soerabaia), mutu B. https://www.suarasurabaya.net/kelanakota/2026/sejarah-pecahnya-perang-10-november-1945-dari-ultimatum-inggris-hingga-komando-keramat-gubernur-suryo/ ; versi lain di https://wawasansejarah.com/pertempuran-surabaya/ (C)
- Foto dan film perang IWM 16 November 1945: https://film.iwmcollections.org.uk/record/19875 dan https://film.iwmcollections.org.uk/record/19777 (B)

Kedua sisi saling menguatkan di titik penting: Kirby menaruh garis Inggris tanggal 15 November di Gedung Pengadilan, dan kronologi Indonesia menaruh perebutan viaduk di sebelahnya pada 13 sampai 15 November. Gedung Pengadilan (Raad van Justitie) itu kini tapak Tugu Pahlawan [S, C: https://en.wikipedia.org/wiki/Heroes_Monument].

### 1.2 Ukuran dan medan
Jarak garis lurus [H]:

| Dari | Ke | km |
|---|---|---|
| Pelabuhan Tanjung Perak | Jembatan Merah | 4,3 |
| Jembatan Merah | Tugu Pahlawan (dulu Gedung Pengadilan) | 1,0 |
| Tugu Pahlawan | Embong Malang/Tunjungan | 1,7 |
| Embong Malang | Kebun Binatang (Darmo selatan) | 3,9 |
| Pelabuhan | Wonokromo | 11,5 |
| Pasar Turi | Sidotopo (lebar garis viaduk) | 3,2 |
| Morokrembangan | Kedung Cowek | 7,1 |

Kota sempit memanjang utara-selatan. Kali Mas membelahnya di tengah dan menjadi batas dua brigade Inggris. Rel dan viaduk Pasar Turi-Sidotopo melintang timur-barat: itu garis alami. Kanal Wonokromo dan Kali Surabaya menutup sisi selatan. Bukit Gunungsari ada di selatan sungai. Kali Pegirian (kanal Semampir) di timur. Bangunan berat (gedung kantor utara) berbeda dari kampung padat (Peneleh, Keputran) dan kawasan vila lapang (Darmo).

Bingkai yang disarankan [P]: sekitar 14 km utara-selatan x 13 km timur-barat, 180 km2 termasuk laut dan tambak. Dengan sel 50 m itu 280 x 260 = 72.800 sel, sekitar 29% sel peta Eropa (576 x 432 = 248.832 pada sel 10 km). Di layar 412 px yang memperlihatkan lebar 8 km, satu km = 51 px, jadi blok dan jembatan benar-benar terbaca. Bandingkan 0,054 px per km pada peta Asia penuh.

### 1.3 Kekuatan

**Inggris dan India Britania** [S, A, Kirby hlm. 322-335 dan Lampiran 29]
- Brigade 49 (Mallaby, lalu Pugh), Divisi India ke-23, mendarat 25 Oktober. Batalyon yang disebut: 6/5 Mahratta dan 5/6 Rajputana Rifles.
- Divisi India ke-5 (Mansergh), tiba 1 sampai 4 November:
  - Brigade 9 (Brain): 2 West Yorkshire, 3/2 Punjab, 1 Burma (yang terakhir di Sumatra, tidak ikut).
  - Brigade 123 (Denholm-Young): 2/1 Punjab, 1/17 Dogra, 3/9 Gurkha.
  - Satuan divisi: 3/9 Jat (pengintai), senapan mesin 17 Dogra, artileri lapangan 4 dan 5, artileri gunung 24, antitank 5.
  - Brigade 161 tiba menjelang 28 November, menggantikan Brigade 49.
- Lapis baja saat 10 November: Skuadron B Kavaleri 11 dengan **Stuart (ringan)**. Lancer 13 dengan **Sherman** baru menyusul "pertengahan November". Kronologi Indonesia juga menyebut Sherman didatangkan 21 November. Jadi gambaran "24 Sherman sejak pagi pertama" di Wikipedia kemungkinan keliru [P atas dasar dua sumber].
- Laut: penjelajah Sussex, perusak Caesar, Carron, Cavalier, dan kapal markas Bulolo. Untuk serangan 10 November Kirby menyebut bantuan tembakan dari ketiga perusak, selain Resimen Lapangan ke-3. Wikipedia menyebut "dua penjelajah".
- Udara: 12 Mosquito dan dua skuadron Thunderbolt.
- Jumlah orang: Brigade 49 disebut 6.000 (Wikipedia) atau 4.000 (IWM, lewat ringkasan pencarian; halaman tidak terbuka). Bala bantuan 15.000 sampai 24.000. Total 30.000 adalah angka atas [C].

**Republik**
- Sekitar 20.000 TKR ditambah 100.000 sampai 140.000 pemuda dan warga bersenjata [S, C: https://en.wikipedia.org/wiki/Battle_of_Surabaya]. Angka kedua lebih mirip taksiran jumlah massa daripada jumlah satuan yang ikut garis [P].
- Panglima pertahanan kota: Sungkono. Tiga sektor: barat (Koenkiyat), tengah (Kretarto dan Marhado), timur (Kadim Prawirodihardjo) [S, C, wawasansejarah.com].
- Satuan: TKR, TKR Laut, PRI, BPRI, Polisi Istimewa (M. Yasin), BBI, Tentara Pelajar/TRIP, Hizbullah dan santri, serta bantuan dari Mojokerto, Jombang, Sidoarjo, Surakarta, Bali, Madura.
- Persenjataan dari Jepang. Bukan bambu runcing saja: ada artileri di Sidotopo, tank ringan Type 95 bertulisan PRI (difilmkan IWM), dan meriam antipesawat. Kirby mencatat barang yang direbut Inggris: 15 kendaraan lapis baja, 47 meriam lapangan, 36 meriam antipesawat, 7 antitank, 11 mortir, 75 senapan mesin sedang, 44 ringan, 794 senapan, 400 ton amunisi (hlm. 336, catatan kaki).
- Han Bing Siong menyebut 21.826 senjata ditambah sekitar 3.000 dari angkatan laut jatuh ke tangan Indonesia di Jawa Timur (C, saya baca hanya lewat ringkasan pencarian: https://pdfs.semanticscholar.org/2b7c/1a20e1bae6ec3be05b55e045f9c3fc7e53c6.pdf). Kalau benar, hanya sebagian kecil senapan yang direbut Inggris. **Ini dasar sejarah untuk ukuran "senjata terselamatkan"** [P].

### 1.4 Fase dan garis hari demi hari

| Tanggal | Yang terjadi | Garis untuk peta | Mutu |
|---|---|---|---|
| 25 Okt | Brigade 49 mendarat; barikade di tiap perempatan | belum ada garis | A |
| 26 Okt | Kesepakatan Mallaby dengan pemimpin Indonesia: satuan resmi tidak dilucuti | belum ada garis | A |
| 27 Okt, 11.00 | Dakota menjatuhkan selebaran Divisi 23 yang menuntut penyerahan senjata, membatalkan kesepakatan; Mallaby tidak diberi tahu | belum ada garis | A |
| 28 Okt, 16.30 | Serangan serentak ke semua pos Brigade 49; rombongan perempuan dan anak ke Darmo diserang | pos terpisah: pelabuhan, lapangan terbang, Internatio, Hotel Oranje, Darmo | A, B |
| 29-30 Okt | Sukarno, Hatta, Amir datang; gencatan senjata; Mallaby tewas malam 30 Okt dekat Jembatan Merah | Inggris menarik diri ke pelabuhan, lapangan terbang, Darmo | A |
| 1-8 Nov | Divisi 5 mendarat; 2.600 interniran diangkut 2 Nov, lalu sekitar 4.000 dari Darmo dibawa ke pelabuhan; garnisun Darmo ditarik; surat-menyurat Mansergh-Suryo; lapangan terbang diambil | perimeter pelabuhan dan lapangan terbang | A |
| 9 Nov | Ultimatum, batas 18.00; pidato Suryo malam hari menolak | **G0**: barat Kali Mas Brigade 49, timur Brigade 9; pejuang Krembangan-Kapasan-Kedung Cowek/Sidotopo | A, B |
| 10 Nov, 06.00 | Brigade 123 maju, sasaran pertama membebaskan sekitar 2.000 tahanan Belanda dekat kantor telepon; dua kubu beton di timur dihancurkan. Pejuang bertahan di garis pertama sampai sekitar 18.00 | **G1**: Jalan Jakarta, Krembangan, Sidotopo | A, C |
| 11-12 Nov | Tank di Jalan Jakarta; garis bergeser | Sidotopo, Jembatan Merah, viaduk | C |
| 13 Nov | Serangan ke viaduk oleh unsur Brigade 123 dan 9; 300-400 pemuda menyerang balik di Kemayoran, Kantor Pos, viaduk, dan sempat mendorong ke arah Jembatan Ferwerda (Petekan) | **G2**: rel viaduk Pasar Turi-Gembong-Sidotopo | C |
| 14-15 Nov | Inggris merapat ke viaduk; pejuang di Pasar Turi, Bubutan, Kranggan, Blauran, Jagalan; serangan balik di viaduk, 25 gugur | **Kirby, 15 Nov: garis timur-barat lewat Gedung Pengadilan; kanan di emplasemen barat, kiri di Kali Mas; di timur Pabrik Gas tepi Semampir dan emplasemen Sidotopo** | A, C |
| 16-18 Nov | Markas Pregolan dibom; Siola jadi kubu; Kantor Gubernur diduduki 17 Nov; malam 18 Nov gedung listrik Gemblongan | **G3**: Gubernuran, Gemblongan, Kapasan/Kapasari | C |
| 19-22 Nov | Perang jalan dan kampung; Embong Malang, depan Hotel Oranje, Hotel Sarkies; Sherman muncul; TKR Laut mundur ke Darmokali | **G4**: Kedungdoro, Embong Malang, Tunjungan, Simpang | C |
| 23-24 Nov | Tertahan di Kaliasin, lalu sehari penuh di Keputran | antara G4 dan G5 | C |
| 25-26 Nov | Simpang; barat Kali Mas sampai Dukuh Kupang dan Darmo; RS Simpang (CBZ) diduduki | **G5**: Dukuh Kupang, Darmo, Keputran, Gubeng | C |
| 27-28 Nov | Pasar Wonokromo, BPM; pukul 10.00 serangan darat dan udara ke Gunungsari. Kirby: 28 Nov pasukan depan mencapai kanal Wonokromo, "menyelesaikan pendudukan kota" | **G6**: kanal Wonokromo dari barak Darmo sampai laut | A, C |
| 29 Nov - awal Des | Perlawanan sisa di Gunungsari; garis baru Mojokerto-Sidoarjo; markas ke Lebaniwaras | di luar bingkai | B, C |

Catatan kejujuran: G0, posisi 15 November, dan G6 bersumber A. Garis di antaranya disusun dari sumber C dan harus dicocokkan dengan buku (*Sejarah Nasional Indonesia VI*; Brett-James, *Ball of Fire*; Frederick, *Visions and Heat*; Palmos, *Surabaya 1945: Sacred Territory*) sebelum dibangun. Saya tidak berhasil membaca buku-buku itu.

**Laju garis** [H]: dari Gedung Pengadilan ke Wonokromo 6,2 km dalam 13 hari, sekitar **480 meter per hari**. Itu lambat, bertahap, dan rata: persis rasa "garis mengalir tanpa lubang tiba-tiba" yang disukai pemilik.

### 1.5 Pengeboman: dua kesaksian yang berbeda
- Kirby: bantuan udara "dipakai hemat, hanya pada titik perlawanan yang pasti" (hlm. 335).
- Sumber Indonesia: gempuran dari laut, darat, udara menghancurkan bagian kota, ratusan korban di Pasar Turi pada hari pertama, bom api dan bom waktu 13 November, pembakaran Siola.
- Film IWM 16 November memperlihatkan kerusakan bom di kampung Tionghoa dan warga Tionghoa mengungsi.
Tampilkan akibatnya (kebakaran, arus pengungsi), jangan memilih satu pihak lewat narasi. Saya tidak menemukan jumlah peluru atau ton bom yang bisa dipercaya.

### 1.6 Angka yang tidak pasti
- **Korban Indonesia:** 6.300 sampai 15.000 atau 16.000 [C, mengutip Ricklefs dan *Indonesian Heritage*]. Kirby: **1.618 jenazah terhitung** dan total korban *ditaksir* **4.697**. Perhatikan 1.618 + 4.697 = 6.315, hampir sama dengan 6.300. Mungkin angka 6.300 lahir dari penjumlahan dua angka itu, padahal yang kedua tampaknya sudah termasuk yang pertama. Ini dugaan saya [P], bukan temuan sumber.
- **Korban Inggris-India:** Kirby: 608 korban di seluruh Jawa sampai 22 November (hampir semua di Surabaya), di antaranya 98 tewas dan 197 hilang. 98 + 197 = **295**, jadi angka "295" yang sering ditulis "tewas" sebenarnya **tewas dan hilang** [H dari A]. Angka 2.000 berasal dari sumber Indonesia.
- **Pengungsi:** sekitar 200.000 (Ricklefs) atau 150.000 (wawasansejarah.com).
- **Hari pecahnya serangan pertama:** Kirby hlm. 324 menulis "29" Oktober pukul 16.30, tetapi di paragraf yang sama menggambarkan malam 28/29 Oktober, dan sumber lain memakai 28 Oktober. Kemungkinan salah cetak; pakai 28.
- **Tanggal selesai:** 20 November (Wikipedia Indonesia), 28 November (Kirby, Kompas), 29 November (Jessup lewat Wikipedia), 1 atau 2 Desember. Pakai 28 November sebagai akhir skenario.
- **Wonokromo:** jatuh 26 November (Kompas, lewat pencarian) atau 28 November (Kirby).
- **Kematian Mallaby:** siapa pelakunya dan bagaimana urutannya masih diperdebatkan. Tulis "tewas dalam baku tembak dan kekacauan dekat Jembatan Merah", tanpa menuduh.
- **Pembelot India:** angka 600 beredar tanpa sumber jelas. Kirby hanya mencatat selisih yang "mungkin" termasuk pembelot. Jangan tulis angka.

### 1.7 Apa yang diputuskan pemain
Sebagai Republik (disarankan sebagai pihak utama):
- Bertahan di viaduk berapa lama, dan kapan mundur ke garis berikutnya selagi satuan masih utuh.
- Menahan sektor timur (Sidotopo) agar tengah tidak terpotong di Kali Mas.
- Jalur kereta dan jalan selatan: dipakai mengangkut pengungsi, korban luka, atau amunisi dan senjata.
- Kapan memakai artileri dan tank yang sedikit, karena sekali menembak akan dibalas dari kapal dan udara.
- Serangan balik malam, seperti 13 dan 15 November.

Sebagai pihak Inggris-India: menjaga laju tanpa korban besar, mengamankan kawasan yang sudah lewat sebelum maju lagi (Kirby: "bounds" kecil, tiap kawasan dibersihkan dulu), membebaskan tahanan, memulihkan air dan listrik yang dikuasai pejuang.

### 1.8 Ukuran hasil
1. **Hari bertahan** di tiga garis: viaduk (sejarah: 15 Nov), Embong Malang/Tunjungan (21-22 Nov), kanal Wonokromo (28 Nov). Lebih lama dari sejarah = berhasil.
2. **Warga keluar kota**, dengan 200.000 sebagai pembanding sejarah. Jalur keluar harus tetap terbuka ke Sidoarjo dan Mojokerto.
3. **Senjata dan satuan utuh** yang mencapai garis Mojokerto-Sidoarjo.
4. Hasil sejarah harus tetap terbaca di akhir: kota jatuh, tetapi Republik bertahan. Jangan membuat kemenangan militer mudah.

### 1.9 Hal peka khusus Surabaya
- **Kekerasan masa bersiap.** Pada 28 Oktober rombongan perempuan dan anak dari Goebeng diserang di sekitar Palmenlaan (Kaliasin) dan Embong Sonokembang. Taksiran korban sangat berbeda: 40-50 (Frederick), 83, 125, rata-rata sekitar 112; ada 26 kuburan bersama berisi 108 orang di Kembang Kuning yang belum tentu semuanya dari rombongan itu. Pasukan pengawal India dan perwiranya juga tewas. https://javapost.nl/2013/08/14/het-goebengtransport/ (B). Kirby menyebut hanya 20 yang selamat dari 200 lebih, berbeda jauh. Korban masa itu bukan hanya Belanda: juga Indo-Eropa, Tionghoa, Ambon/Maluku, dan orang Indonesia yang dituduh memihak. Taksiran umum korban 3.500 sampai 30.000; hitungan NIOD sekitar 5.500 (C, lewat ringkasan pencarian).
  Usul: **tidak bisa dimainkan, tidak ada tombolnya, tidak dihitung sebagai nilai**; disebut jujur satu-dua kalimat di catatan sejarah skenario.
- **Prajurit India Britania.** Mayoritas pasukan yang bertempur adalah orang India, banyak yang Muslim, dari negeri yang sedang menuju merdeka juga. Sebut nama batalyonnya. Jangan sebut semuanya "Gurkha": di Oktober batalyon yang disebut Kirby adalah Mahratta dan Rajputana; Gurkha (3/9) datang bersama Brigade 123 di November. Jangan pakai "tentara bayaran".
- **Warga Tionghoa** terjebak di tengah kota; Kirby menyebut sekitar 90.000 di antara 147.000 orang yang dicemaskan nasibnya. Jangan jadikan mereka "kawan Inggris".
- **Nama:** pakai "pejuang Republik" atau nama satuannya. Hindari "ekstremis" dan "perusuh" (kata laporan Inggris), hindari pula ejekan kepada lawan. "Pertempuran Surabaya", bukan "pemberontakan".
- 10 November adalah Hari Pahlawan. Nada kemenangan yang riang atau konfeti tidak pantas.

## 2. Perang kemerdekaan yang lain

### 2.1 Ambarawa, 20 November sampai 15 Desember 1945
- **Luas** [H]: Ambarawa-Semarang 31 km, Ambarawa-Magelang 34 km, Ungaran-Ambarawa 15 km. Bingkai 45 x 60 km untuk koridor, atau 15 x 15 km untuk kota saja.
- **Pihak:** TKR Divisi V (Sudirman), Isdiman (gugur), Gatot Subroto, Sarbini, Soeharto, 10.000 lebih; lawan pasukan Bethell lalu Brigade 49 (4/5 Mahratta, 2 Kumaon, 3/10 Gurkha, tank ringan Kavaleri 11, ditambah Batalyon Kido Jepang) [A Kirby hlm. 336-339; C https://en.wikipedia.org/wiki/Battle_of_Ambarawa].
- **Fase:** pengepungan Magelang; 21-22 Nov Gurkha menerobos ke Ambarawa; 23 Nov serangan ke kota; 25-26 Nov dengan artileri; 5 Des Banyubiru lepas; 12 Des 04.30 serangan serentak dari semua sektor, jalan Semarang-Ambarawa dipotong; 15 Des Sekutu mundur ke Semarang.
- **Garis?** Cocok sebagai **pengepungan dan pemotongan jalan**, bukan garis lebar. Mesin kantong yang ada bisa bercerita jujur di sini.
- **Dua cerita tentang hasil:** Indonesia: kemenangan, kini Hari Juang Kartika. Kirby: mundur memang direncanakan setelah 10.077 interniran diangkut sampai 10 Desember. Keduanya bisa benar, dan itu bahan permainan yang bagus: satu pihak dinilai dari orang yang keluar, pihak lain dari jalan yang dipotong.
- **Peka:** 29 perempuan dan anak dibunuh di kamp interniran Ambarawa (Kirby hlm. 337); Inggris membakar desa sebagai balasan (keterangan foto Wikipedia); korban 2.000 vs 100 tidak kuat sumbernya.

### 2.2 Medan Area, 1945 sampai 1947
- **Luas** [H]: kota dan koridor Medan-Belawan sekitar 22 km; bingkai 30 x 35 km.
- **Fase:** insiden 13 Okt 1945; papan batas "Fixed Boundaries Medan Area" 1 Des 1945; serangan 10 Des; Belanda mendarat di Belawan mulai 26 Okt 1946 dan hampir tiap hari bentrok memperebutkan jalan pelabuhan-kota sampai 4 Nov (Kirby hlm. 362); gencatan 15 Feb 1947; garis demarkasi 10 Maret 1947.
- **Pihak:** Divisi India 26, pertengahan 1946 enam batalyon di Medan (Kirby hlm. 361); Resimen Laskar Rakyat Medan Area dengan empat sektor; sekitar 10.000 pejuang di garis 1947 [B, https://id.wikisource.org/wiki/Propinsi_Sumatera_Utara/Bab_9, lewat pencarian].
- **Garis?** Ya, tetapi **lebih banyak diam**: cincin mengelilingi kota dan satu koridor pelabuhan. Keputusan pemain jelas: jepit koridor atau kepung kota.
- **Tidak pasti:** "panjang garis 8,5 km" (Gramedia) tidak mungkin untuk garis yang melingkari kota dan koridor 22 km; mungkin itu jari-jari atau salah kutip. Cerita 3.000 warga dan 250 orang Jepang tewas terjadi di sekitar Tebing Tinggi menurut ingatan saya; Wikipedia menaruhnya samar. Perlu buku.
- **Peka:** kekerasan di Sumatera Timur 1946 terhadap keluarga kerajaan Melayu bertepatan waktunya. Jangan dicampur.

### 2.3 Palembang, 1 sampai 5 Januari 1947
- **Luas** [H]: Benteng Kuto Besak-Plaju 7,1 km; Benteng-Talang Betutu 11,6 km. Bingkai 18 x 16 km.
- **Pihak:** Brigade Y Belanda (Mollinger), dengan mobil lapis baja Humber, kapal di Musi, B-25 dan Mustang; Divisi II TRI (Bambang Utoyo), Batalyon 32/XV di Ilir dan 34/XV di Ulu. Jumlah: tidak diketahui.
- **Fase:** hari 1 tembakan di Tengkuruk, Belanda merebut kantor pos, telepon, residen; hari 2 Masjid Agung bertahan, bala bantuan dari Talang Betutu dicegat; hari 3 Pasar Lingkis berpindah tangan dan seperlima kota rusak; hari 4 Charitas terjepit, bantuan dari Lampung dan Lahat; hari 5 perundingan. [C: https://palembangdalamsketsa.blogspot.com/2008/06/pertempuran-palembang-5-hari-5-malam-1.html ; https://id.wikipedia.org/wiki/Pertempuran_Palembang_(1947)]
- **Garis?** Setengah. Tiga kantong Belanda (Benteng, Charitas, Plaju) yang mau disambung lewat jalan dan sungai. Garis nyata pada tingkat blok. Sungai Musi sebagai jalan kapal adalah daya tariknya.
- **Hasil:** gencatan senjata; TRI mundur 20 km, pos Belanda sampai 14 km. Ukuran: kantong mana yang tetap terpisah saat hari kelima.
- **Tidak pasti:** 4 tentara Belanda dan 80 TRI tewas (Wikipedia Belanda) sangat rendah untuk lima hari dan seperlima kota rusak; korban warga "kabarnya 250 atau lebih". https://nl.wikipedia.org/wiki/Pr%C3%A9-Politionele_Actie_in_Palembang

### 2.4 Bandung, November 1945 sampai 24 Maret 1946
- Kota terbelah utara (Inggris) dan selatan (Republik) kira-kira di sekitar jalur kereta (letak batas tepatnya dari ingatan saya, perlu dicek). Divisi 23 masuk 16 Feb 1946. 23-24 Maret 1946 ultimatum: pasukan harus keluar sejauh 11 km; Nasution mengosongkan Bandung Selatan sampai pukul 20.00 dan kota dibakar. 200.000 sampai 500.000 orang terdampak. [C: https://en.wikipedia.org/wiki/Bandung_Sea_of_Fire]
- **Garis?** Ada, tetapi hampir tidak bergerak; puncaknya **pengosongan**, bukan serbuan. Cocok sebagai skenario pendek tujuh jam: jalur keluar, gudang, waktu. 15 x 15 km.
- **Pasangan yang kuat:** jalan Bogor-Sukabumi-Bandung, Desember 1945 dan 10-14 Maret 1946. Kirby hlm. 340, 344-346 merinci tiga kolom, jembatan gantung Citarum, longsoran pohon, hampir 150 korban Inggris-India. Itu perang penghadangan konvoi, bukan garis.
- **Peka:** warga Tionghoa sangat terpukul oleh kebakaran dan penjarahan.

### 2.5 Serangan Umum 1 Maret 1949, Yogyakarta
- Pukul 06.00 sampai sekitar 12.00. Angka sangat timpang antar sumber (2.000-3.000 Belanda; 10.000-22.000 TNI di infobox Wikipedia, tampaknya terlalu besar [P]). Kota 8 x 8 km. https://en.wikipedia.org/wiki/General_Offensive_of_1_March_1949
- **Garis? Tidak.** Serbuan serentak lalu mundur. Ukuran jujur: jam bertahan, radio berita keluar, satuan kembali utuh.
- **Peka:** peran Sultan HB IX, Sudirman, dan Soeharto masih diperdebatkan sejarawan dan bermuatan politik. Pakai "digagas dan dilaksanakan bersama", jangan mengagungkan satu orang.

### 2.6 Serangan Umum Surakarta, 7 sampai 10 Agustus 1949
- Empat hari, lima rayon, Slamet Riyadi dan Achmadi; Belanda 3.000-4.000 dan didatangkan 325 pasukan khusus. Sekitar 400 tewas di pihak Indonesia. https://en.wikipedia.org/wiki/Siege_of_Surakarta
- **Garis?** Sebagian: pengepungan dari empat penjuru. Lebih cocok daripada Yogyakarta karena empat hari, tetapi tetap perang kota berpencar.

### 2.7 Lima Hari di Semarang, 15 sampai 19 Oktober 1945
- Batalyon Kido (441-949 orang) melawan sekitar 7.000 pejuang. Sekitar 2.000 tewas termasuk warga. https://en.wikipedia.org/wiki/Battle_of_Semarang
- Bentuk ruangnya cocok (kota kecil direbut blok demi blok), tetapi inti kisahnya pembunuhan tahanan di Bulu dan pembalasan. **Jangan dibuat bisa dimainkan** [P]; sebut di pembuka Ambarawa.

### 2.8 Agresi Militer I, 21 Juli sampai 5 Agustus 1947 (Operasi Product)
- Tiga divisi Belanda di Jawa, tiga brigade di Sumatra; sekitar 120.000 vs 200.000. TNI menghindari tempur langsung: meledakkan jembatan, rintangan, penghadangan. https://en.wikipedia.org/wiki/Operation_Product
- **Garis?** Kolom di jalan raya, lalu garis nyata muncul sebagai **garis Van Mook**. Di antara jalan tetap ada perang gerilya. Garis penuh yang menyapu Jawa akan **bohong**.
- Bisa dipakai pada peta Jawa sekitar 1.050 x 250 km dengan sel 2-5 km [P], kalau di belakang garis Belanda ada "wilayah tidak tenang". Ukuran: jembatan diledakkan, divisi lolos ke Jawa Tengah, gencatan PBB.
- **Peka:** nama. Indonesia "Agresi Militer Belanda", Belanda dulu "politionele actie". Pembantaian Rawagede, 9 Des 1947, terjadi setelahnya: jangan dimainkan.

### 2.9 Agresi Militer II, 19 Desember 1948 sampai 5 Januari 1949 (Operasi Kraai)
- Terjun di Maguwo, Yogyakarta jatuh sehari, pemimpin ditawan, Sudirman bergerilya. https://en.wikipedia.org/wiki/Operation_Kraai
- **Garis? Tidak.** Sengaja: strategi Republik adalah tidak memberi garis. Angka 100.000 vs 10.000-130.000 tidak dapat dipakai. Cocok jadi babak penutup yang diceritakan.

### 2.10 Margarana, Bali, 20 November 1946
- Ngurah Rai dan sekitar 95 orang terkepung di Marga dan gugur semua. https://en.wikipedia.org/wiki/Battle_of_Margarana
- Klaim "400 Belanda tewas" lemah: Wikipedia Belanda menyebut perbandingan di Bali sekitar satu tentara Belanda untuk 70 pejuang (https://nl.wikipedia.org/wiki/Operatie_Product). **Jangan tulis 400.**
- **Garis? Tidak.** Pengepungan satu hari di desa. Ini puputan. Menjadikannya permainan menang-kalah tidak pantas; cukup kisah atau monumen di peta.

## 3. Perang Dunia II di Indonesia

| Pertempuran | Tanggal | Luas | Kekuatan | Garis jujur? | Ukuran hasil |
|---|---|---|---|---|---|
| **Balikpapan** | 1-21 Jul 1945 | 30 x 20 km [P] | Divisi 7 Australia, 33.000 semua matra; Jepang 3.100-3.900 petempur dari 8.400-10.000 | **Ya**: pantai pendaratan melebar, lapangan terbang 2 dan 4 Jul (Kirby: 2 dan 9 Jul), kota 3 Jul, ke utara lewat jalan Batuchampar sampai 21 Jul | hari sampai pelabuhan dibuka, korban, kilang utuh |
| **Tarakan** | 1 Mei - 24 Jun 1945 | pulau 24 x 18 km | Brigade 26 Australia 11.800 (Kirby) / 15.532 (Wikipedia); Jepang 1.700-2.200 | **Ya, lambat**: kota dan lapangan 5 Mei, bukit demi bukit 7 minggu | lapangan terbang siap pakai; sejarahnya terlambat dan dinilai tidak sepadan |
| Tarakan | 11-12 Jan 1942 | pulau yang sama | 1.365 vs 6.600 | sebentar | sumur minyak dirusak tepat waktu. 215 tawanan dibunuh |
| Palembang | 13-15 Feb 1942 | 60 x 60 km | sekitar 2.000 KNIL; 350 penerjun, 3.000 lewat laut | tidak: terjun dan sungai | kilang utuh atau rusak |
| **Jawa** | 1-9 Mar 1942 | 1.050 x 250 km | Sekutu 25.000-34.000; Jepang 40.000 | **Cukup**: tiga pendaratan, ujung tombak cepat; Ciater 5-7 Mar 9.000 vs 3.000 | hari sampai Bandung, konvoi Cilacap lolos |
| Ambon | 30 Jan - 3 Feb 1942 | 50 x 35 km | 2.600 + 1.100 vs 5.300 | sebagian: Paso, Laha, Eri terpisah | hari bertahan. Sekitar 300 tawanan dibunuh di Laha |
| Timor | 19 Feb 1942 - 10 Feb 1943 | 470 x 100 km | 2.050 lalu ~1.000 komando vs 12.000 | tidak: tiga hari lalu gerilya | satu divisi Jepang tertahan. 40.000-70.000 warga tewas |
| Hollandia | 22 Apr - 6 Jun 1944 | 45 x 25 km | ~30.000 vs 11.000 (hanya ~500 petempur darat) | capit dua pantai, hampir tanpa lawan | cepat; kurang tegang |
| **Biak** | 27 Mei - 17 Agu 1944 | 25 x 15 km bagian selatan | 12.000 vs 11.400 | sebagian: jebakan gua, lapangan dikuasai tetapi masih ditembaki | hari sampai Mokmer dipakai |
| Morotai | mulai 15 Sep 1944 | perimeter ~15 km | 57.000 vs ~500 | garis diam | tidak seimbang, tidak menarik |

Sumber: Kirby V hlm. 135-137 (A) untuk Tarakan dan Balikpapan 1945; sisanya artikel Wikipedia Inggris masing-masing (C): Battle_of_Balikpapan_(1945), Battle_of_Tarakan_(1945), Battle_of_Tarakan_(1942), Battle_of_Palembang, Battle_of_Java_(1942), Battle_of_Tjiater_Pass, Battle_of_Ambon, Battle_of_Timor, Battle_of_Hollandia, Battle_of_Biak, Battle_of_Morotai di https://en.wikipedia.org/wiki/

Hal peka: romusha, perempuan Jawa yang ditipu dan dipaksa ke Tarakan, sekitar 7.000 pengungsi warga menyeberang ke garis Australia di Tarakan, prajurit KNIL asal Maluku, Timor, dan Jawa. Ini tempat orang Indonesia ada sebagai warga dan prajurit, bukan latar. Pihak yang dimainkan bukan Indonesia, jadi daya tariknya bagi pemilik mungkin lebih kecil [P].

## 4. Trikora, 1962
- 15 Jan 1962 pertempuran Laut Arafura; 562 orang lewat laut dan 1.154 lewat udara disusupkan; 94 sampai 214 gugur; rencana serbuan Biak (Jayawijaya) dibatalkan; perjanjian 15 Agustus 1962. https://en.wikipedia.org/wiki/Operation_Trikora
- **Garis? Tidak.** Susupan regu di hutan plus tekanan diplomasi. Serbuan Biak adalah **pengandaian**, harus diberi label itu.
- **Peka tinggi:** kedudukan orang Papua dan Pepera 1969 masih diperdebatkan sampai hari ini. Saran: jangan dijadikan prioritas; kalau disebut, netral dan pendek.

## 5. Yang tidak saya sarankan dimainkan
Peristiwa pembunuhan warga atau tawanan: rombongan Goebeng, penjara Bulu, Laha, Rawagede, operasi Westerling di Sulawesi Selatan, dan pembunuhan masa bersiap. Juga konflik sesama Indonesia (Madiun 1948, DI/TII, PRRI/Permesta), kecuali pemilik memintanya dengan sadar. Ini batas selera dan hormat, bukan kesulitan teknis [P].

## 6. Peringkat kecocokan dengan permainan garis depan

Nilai 0-5, penilaian saya [P]. **Garis** = kejujuran garis yang bergerak (bobot 3). **Pilihan** = keputusan pemain (2). **Data** = mutu bahan yang tersedia (1). **Peka** = 5 berarti paling aman (1). Maksimum 35.

| # | Skenario | Garis | Pilihan | Data | Peka | Nilai |
|---|---|---|---|---|---|---|
| 1 | Surabaya 10-28 Nov 1945 | 5 | 5 | 4 | 3 | 32 |
| 2 | Balikpapan 1945 | 5 | 3 | 5 | 4 | 30 |
| 3 | Jawa Maret 1942 | 4 | 4 | 4 | 4 | 28 |
| 4 | Tarakan 1945 | 4 | 3 | 5 | 4 | 27 |
| 5 | Ambarawa 1945 | 3 | 5 | 3 | 3 | 25 |
| 5 | Medan Area 1946-47 | 4 | 4 | 2 | 3 | 25 |
| 7 | Biak 1944 | 3 | 3 | 5 | 4 | 24 |
| 8 | Palembang Jan 1947 | 3 | 4 | 2 | 3 | 22 |
| 9 | Ambon 1942 | 3 | 3 | 4 | 2 | 21 |
| 9 | Agresi I di Jawa 1947 | 2 | 4 | 4 | 3 | 21 |
| 11 | Hollandia 1944 | 3 | 1 | 4 | 4 | 19 |
| 12 | Surakarta Agu 1949 | 2 | 3 | 3 | 3 | 18 |
| 12 | Bandung Maret 1946 | 2 | 3 | 3 | 3 | 18 |
| 12 | Semarang Okt 1945 | 3 | 3 | 3 | 0 | 18 |
| 15 | Palembang 1942 | 1 | 3 | 4 | 4 | 17 |
| 16 | Tarakan 1942 | 2 | 2 | 4 | 2 | 16 |
| 16 | Morotai 1944 | 2 | 1 | 4 | 4 | 16 |
| 18 | Yogyakarta 1 Maret 1949 | 1 | 3 | 3 | 2 | 14 |
| 18 | Timor 1942-43 | 1 | 3 | 3 | 2 | 14 |
| 20 | Agresi II 1948 | 1 | 2 | 3 | 3 | 13 |
| 21 | Trikora 1962 | 0 | 3 | 3 | 1 | 10 |
| 22 | Margarana 1946 | 0 | 1 | 2 | 1 | 5 |

Tabel itu hanya menilai kecocokan mesin. **Untuk urutan membuat**, dengan makna bagi pemilik ikut ditimbang [P]:
1. Surabaya, sebagai bukti bahwa peta kota memang enak.
2. Ambarawa, karena jalan dan pengepungan memakai cara main yang berbeda dan berakhir dengan kemenangan Republik.
3. Palembang 1947 atau Medan Area, setelah data dicari lagi.
4. Balikpapan/Tarakan 1945 sebagai contoh "perang antarpulau".
5. Jawa 1942 dan 1947 sebagai peta pulau, dari data peta Asia yang sudah ada.

## 7. Batas catatan ini
- Peta Sketsa 16 (Surabaya) di Kirby tidak terpindai di berkas Internet Archive; saya tidak melihatnya.
- Tidak terbuka: Parrott (Cornell), tesis Palmos, artikel "A Particularly Exacting Operation" (King's College London, https://kclpure.kcl.ac.uk/portal/en/publications/a-particularly-exacting-operation-british-forces-and-the-battle-o/), "The Fight over the Key Areas" (Harmanny, academia.edu), skripsi Sanata Dharma, IWM. Dua artikel pertama itu paling pantas dicari sebelum membangun Surabaya.
- Semua luas bingkai, sel, dan nilai adalah perkiraan saya. Koordinat dari OpenStreetMap masa kini; garis pantai, tambak, dan rel 1945 berbeda dan harus diambil dari peta lama.

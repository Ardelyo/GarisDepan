# Mesin yang sama di skala pulau dan kota

> Catatan riset, bukan keadaan game. Lihat [README](README.md).

## Koreksi dan keadaan sesudahnya (24 Desember 2026, versi 0.6.1)

- Blok `skala` sudah ada (`src/perang/sim/skala.ts`). Nilai Surabaya berbeda dari contoh di bagian 2: 10 m per satuan, 6 jam per hari permainan, `jalan` 5, `tempo` 0,23, sel 100 m, 14 x 16 km (`teater-surabaya.ts`). Angka di bagian 3 dan 4 berasal dari peta uji 30 x 30 km, bukan dari game.
- Gerbang tepi peta (Gresik, Mojokerto, Sidoarjo), pasokan lewat dermaga, lapisan bangunan, dan iklim tropis sudah ada.
- Peta Surabaya digambar ulang dari lembar Army Map Service 1945, bukan dari denah Leiden 1943 yang disarankan di bagian 6; sebagian letak dari kontributor OpenStreetMap. Situs Leiden menolak pembaca otomatis dan tidak dipakai.
- Peta pulau Biak, Timor, Jawa, atau Sumatra belum dibuat.

Catatan analisis arsitektur, 23 Desember 2026. Tidak ada kode permainan yang diubah saat menulisnya. Skrip, peta uji, dan gambar percobaannya tidak disimpan.
Tanda: **[S]** bersumber, **[U]** diukur di sini, **[T]** taksiran, **[P]** pendapat.

## Jawaban singkat

1. Mesinnya bisa dipakai di skala kota tanpa ditulis ulang. Peta uji Surabaya 30x30 km (150x150 sel, 200 m per sel) langsung jalan memakai kode sim yang ada sekarang, 7 sampai 18 batalion melawan 8 sampai 22 (jumlah 15 sampai 40). Garis depan, pendaratan, dan kepungan berperilaku masuk akal. [U]
2. Pilih cara B: mesin tetap memakai satuannya sendiri, teater menyatakan arti satu satuan. Cara A (mengubah semua angka) menyentuh ratusan angka, membahayakan empat skenario yang sudah jadi, dan hasil matematisnya sama dengan B. [P, dengan alasan terukur di bawah]
3. B murni tidak cukup. Satu pengali waktu tidak bisa benar untuk pertempuran dan jalan kaki sekaligus: di Surabaya cadangan yang berjarak 10,3 km baru tiba setelah 9 hari permainan (kira-kira 109 jam nyata pada 1 hari permainan = 12 jam). Perlu "B plus": label ditambah beberapa pengali per teater. [U]
4. Yang mahal bukan mesinnya, melainkan data peta zaman itu dan aturan yang hanya ada di kota atau di revolusi: bangunan, mundur keluar kota, pasokan dari tepi peta, warga sipil, laskar.
5. Skala kota lebih siap daripada skala pulau. Percobaan Jawa jalan, tetapi garisnya 980 km dan brigadenya tersebar tipis, jadi masalah "kegedean" Asia terulang dalam ukuran kecil. [U]

## 1. Angka yang tertanam

Dihitung dengan pengurai TypeScript: 19 berkas berisi 7.447 literal angka. 130 di antaranya perkalian atau pembagian dengan 10 atau 20 (ukuran sel dan kisi suplai), dan sekitar 750 lagi angka >= 6 dalam hitungan, yang harus diperiksa satu per satu apakah itu km, hari, orang, atau bukan. `D.sel` sudah ada di data peta tetapi hanya dibaca di satu tempat, `medan.ts:118`. Jadi mengubah `sel` di dunia.json saja akan merusak permainan. [U]

| Angka mesin | Letak | Nilai | Arti bila 1 satuan = 20 m | Arti bila 1 satuan = 200 m |
|---|---|---|---|---|
| Sel medan | sim, garis, npc, bake (`CELL=10`) | 10 | 200 m | 2 km |
| Kisi suplai dan rute | jalur.ts `sel = 20` | 20 | 400 m | 4 km |
| Jangkau tempur inf / lapis baja | sim.ts JANGKAU | 88 / 62 | 1,8 / 1,2 km | 17,6 / 12,4 km |
| Laju menyerang | LAJU_MAJU | 17 / 46 per hari | 340 / 920 m | 3,4 / 9,2 km |
| Laju berjalan | LAJU_JALAN | 42 / 85 per hari | 0,84 / 1,7 km | 8,4 / 17 km |
| Kereta / kapal | gerak() | 190 / 230 per hari | 3,8 / 4,6 km | 38 / 46 km |
| Jarak antarkorps | renggangkan R | 27 | 540 m | 5,4 km |
| Eselon belakang | jarakBelakang | 24 sampai 74 | 0,5 sampai 1,5 km | 5 sampai 15 km |
| Serangan udara | udara() | radius 105, pulih 9 hari | 2,1 km | 21 km |
| Sektor pikir NPC | npc.ts | 170; jepitan 220 sampai 520 | 3,4; 4,4 sampai 10 km | 34; 44 sampai 104 km |
| Pendaratan NPC | invasi() | 60 sampai 900 | 1,2 sampai 18 km | 12 sampai 180 km |
| Kesadaran korps | sadar.ts | 130, 150, leher 75 | 2,6; 3; 1,5 km | 26; 30; 15 km |
| Isi korps | ISI | 45.000 / 34.000 orang, 420 tank | 900 / 680 orang, 8 tank (kali 0,02) | 4.500 / 3.400, 42 tank (kali 0,1) |
| Kabar terkepung | cekKepung | > 60.000 orang | > 1.200 orang (2 batalion) | > 6.000 orang |
| Kantong punya gudang sendiri | kompCukup | > 150 kotak suplai | 24 km2 | 2.400 km2 |
| Negara habis | harian | < 14 sel | 0,56 km2 | 56 km2 |
| Pulih, isi ulang, parit | pulih() | 8,5% ; 1,1% ; 7% per hari | ikut arti "hari" | ikut arti "hari" |
| Tanggal | `hari * 864e5`, `HARI` di khusus.ts | 1 hari = 24 jam | perlu pengali jam | perlu pengali jam |
| Tempo | permainan.ts LAJU | 0,62 hari per detik pada 1x | terlalu cepat, lihat bagian 4 | sedang |
| Zoom terbesar | kamera.ts | 2,6 px per satuan | 1 px = 7,7 m | 1 px = 77 m |
| Riak garis | peta.ts | 1,1 sampai 9 | 22 sampai 180 m | 0,2 sampai 1,8 km |
| Jarak nama kota | bake.py `dmin` | 60 sampai 120 | 1,2 sampai 2,4 km | 12 sampai 24 km |

Perbandingannya kebetulan pas: 45.000 orang x 0,02 = 900 orang, ukuran satu batalion, dan jaraknya juga menyusut 0,02 kali. Jangkau 1,8 km dan jarak antarbatalion 540 m adalah angka batalion yang wajar. [P]

Pembentukan memakai `skala` di daftar letak TIDAK boleh dipakai untuk mengecilkan korps menjadi batalion: `skala` ikut memotong daya, sehingga penjaga setempat (MILISI 0,13) akan mengalahkan semua satuan. Pengecilan orang harus terjadi di tulisan saja.

## 2. Cara A dan cara B

**A, faktor satuan nyata.** Setiap jarak, laju, dan ambang dikalikan faktor. Bila semua angka jarak dikali faktor yang sama, simulasinya identik dengan B; bedanya hanya angka di dalam memori. Harganya: sekitar 130 konversi sel, ratusan ambang diperiksa tangan, dan penyetelan Eropa dan Asia harus diuji ulang. Keuntungannya hanya kalau nanti ingin beberapa skala di satu perang.

**B, satuan mesin.** Satu konversi di pinggir: tulisan, tanggal, nama, satuan. Eropa dan Asia tidak tersentuh karena bawaannya 1 satuan = 1 km, 1 hari = 24 jam.

**B plus (usulan).** Teater membawa satu blok kecil:

```ts
skala: { m: 20, jam: 12, orang: .02, satuan: 'batalion',   // hanya tulisan dan tanggal
  jalan: 4, kapal: 2, tempo: .12, operasiPer: 5 }           // pengali perilaku, bawaan 1
```

`jalan` mengalikan LAJU_JALAN, `tempo` mengalikan hari per detik, `operasiPer` mengganti pembagi 11 di npc.ts. Semua lewat satu tempat, bawaannya nol pengaruh.

## 3. Percobaan Surabaya

Peta uji buatan skrip: 30x30 km, pusat 7,27 LS 112,74 BT, pantai dari ubin elevasi terbuka zoom 12. Kalimas, Kali Surabaya, Kali Wonokromo, jalan, rel, 12 nama tempat, dan daerah terbangun didigit kasar dengan tangan. Jembatan = sel sungai yang dilewati jalan. Bangunan meminjam lapisan `hutan` dan `gunung`. **Letak pasukan dan mutunya karangan untuk menguji mesin, bukan susunan sejarah.** NPC melawan NPC, 1 sampai 3 benih per percobaan, jadi angka di bawah menunjukkan tingkat besarnya saja.

| Hal | Hasil [U] | Penilaian [P] |
|---|---|---|
| Garis depan | 12 km menjadi 22 sampai 32 km dalam 40 hari permainan. 978 sampai 1.293 sel berpindah; hanya 0 sampai 5 sel berpindah tiga kali atau lebih | Mulus, tidak berkedip |
| Bolong | Tidak ada bolong di pedalaman pada satu perang yang letaknya diperiksa tiap hari. Yang ada hanya sisa semenanjung pantai 18 sel yang menutup dalam sekitar 6 hari, dan dua sel pantai tunggal | Aturan antibolong tetap berlaku |
| Laju maju | Dari pelabuhan: Jembatan Merah hari 7, Tunjungan hari 15 sampai 18, Darmo hari 29 (1 dari 3), Wonokromo hari 36 (1 dari 3) | Dengan 1 hari permainan = 12 jam, 40 hari = 20 hari nyata, sebanding dengan 10 sampai 28 atau 29 November |
| Bentuk waktunya | Laju model hampir rata; menurut Wikipedia separuh kota jatuh dalam tiga hari pertama [S1] | Awal perlu lebih cepat: tembakan kapal dan pesawat pada hari-hari pertama |
| Medan kota | Dengan bangunan 31 sampai 33 km2 per 30 hari, tanpa bangunan 38 sampai 49 km2 | Kota memang memperlambat, arah pengaruhnya benar |
| Cadangan | 10,3 km dalam 9,1 hari permainan. Laju jalan x3: 4,1 hari; x6: 2,9 hari | Bagian yang paling salah. Pada x3 dan x6 gerak tidak jadi bolak-balik: rasio tempuh/neto naik dari 1,06 ke 1,08 sampai 1,12, jumlah kantong kecil kira-kira tetap |
| Pendaratan | 4 batalion berlayar hari 0,2, mendarat hari 1,3 di pantai timur, pijakan 12 km2 pada hari 25, pasokan 0,63 sampai 0,77 | Jalan. Lawan 1 atau 3 batalion hampir sama hasilnya, jadi penjagaan pantai terlalu lemah pengaruhnya |
| Kepungan | 4 batalion di kantong radius 1,4 km: pasokan 0,42 hari ke-3, 0,17 hari ke-6, menyerah hari 6,9. Radius 2 km: hari 8,4 sampai 13,7 | Masuk akal. Satuannya sudah terkepung sejak awal, jadi "mundur sebelum tertutup" belum diuji. Di kampung, sebagian pejuang semestinya bisa lolos lewat gang |
| Pasokan | Rata-rata 0,79 sampai 1,0 | Jalan karena ada pusat pasokan di dalam peta. Kenyataannya datang dari luar peta |
| Kekuatan NPC | Hanya 1 operasi pada satu waktu untuk 14 batalion, karena batasnya jumlah korps dibagi 11 | Terlalu pasif |
| Musim | Perang mulai November memakai musim dingin Eropa: 25 sampai 28 km2 dibanding 31 sampai 33 | Salah iklim, wajib dimatikan; sampel kecil |
| Negara menyerah | Saat pusat Republik jatuh hari 45, semua korps tersisa hilang sekaligus dan seluruh peta disapu | Tidak boleh terjadi di Surabaya, lihat bagian 5 |
| Beban | 0,17 sampai 1,0 ms per langkah di mesin bersama, puncak 30 ms | Ringan |

## 4. Tempo dan kepadatan

- Pada 1x, 0,62 hari permainan per detik: 40 hari Surabaya habis dalam 65 detik. Pakai `tempo` sekitar 0,12, jadi kira-kira 9 menit pada 1x. [U lalu P]
- Kepadatan memakai ukuran yang sama dengan pengukuran sebelumnya (satuan per sejuta satuan persegi daratan): Surabaya 34 batalion / 16.876 sel = 20, sama dengan Eropa 1939. Jawa uji 36 sampai 39 brigade / 34.663 sel = sekitar 11. Tiongkok 1937 3,3. [U]
- Di ponsel selebar 412 px, seluruh peta Surabaya 0,27 px per satuan, sekitar lima kali lebih besar daripada peta Asia (0,054). Seluruh medan terlihat tanpa menggeser jauh. Inilah jawaban terkuat untuk "kegedean": peta khusus yang lahir kecil. [U]
- Sel 100 m juga mungkin (300x300 sel, sekitar 8 MB data sim), tetapi perlu kira-kira empat kali jumlah satuan, yaitu kompi, supaya garisnya sama padat. 200 m lebih pas untuk ponsel. [T]

### Percobaan pulau: Jawa 2 km per sel

Peta 1.120x420 km, 560x210 sel, dipanggang dengan bake.py yang diubah hanya tiga baris (jari-jari bumi dikali skala, zoom ubin, kemiringan relief). Selesai 40 detik, 481 kB. Relief gunung apinya bagus. Perang uji 36 sampai 39 brigade: garis 980 km, bertambah 18.000 sampai 19.000 km2 dalam 45 hari, tidak rusak. Tetapi satuannya jarang, satu kota pantai berpindah balik karena garnisunnya habis dikirim, dan pasokan rata-rata turun ke 0,60 sampai 0,71. Jawa butuh garis tertutup sebagian (pos dan jalan, bukan garis penuh) atau dipotong menjadi Jawa Timur atau Jawa Tengah saja. [U, P]

Biak dan Timor lebih mudah: medannya kecil dan pasukannya jelas. Di Biak pasukan Amerika sekitar 28.000 dan garnisun Jepang sekitar 11.400 [S2]: kira-kira 30 dan 12 satuan batalion, tepat di rentang yang sudah diuji.

## 5. Yang rusak, dan gantinya

| Bagian | Di skala kota atau revolusi | Usulan |
|---|---|---|
| Rel sebagai pasokan | Rel dalam kota tidak memberi makan batalion | Pasokan dari pelabuhan, gudang senjata, dan **gerbang tepi peta** (Sidoarjo, Mojokerto, Gresik). Jalan dan jembatan yang menentukan |
| Tepi peta | Dinding mati | Gerbang: pasukan bisa keluar, bantuan bisa masuk |
| Ibu kota dan menyerah | Republik tidak menyerah ketika kota jatuh; mesin menghapus semua korps | Akhir baru: "mundur keluar kota". Nilai menurut berapa lama bertahan, berapa satuan selamat, berapa warga keluar |
| Latihan korps | Industri dari jumlah penduduk tidak cocok untuk tiga pekan | Matikan; bala bantuan datang menurut tanggal (jenis `susun` di khusus.ts sudah ada) |
| Musim | Musim dingin dan lumpur Eropa | Iklim tropis: hujan, pasang surut |
| Nama kota | Jaraknya terlalu rapat untuk aturan pemanggang | Daftar tangan: kampung, jembatan, gedung, pasar |
| Bangunan dan jalan | Belum ada lapisan; hutan dipinjam | Lapisan `bangunan` dengan rupa blok atap; jalan utama ditarik sebagai garis; jembatan titik bernama |
| Kapal | Armada hanya bisa memburu konvoi | Tembakan kapal: serangan udara yang ada, dari laut, jangkauan terbatas |
| Warga sipil | Tidak ada. Sekitar 200.000 orang mengungsi [S1] | Arus pengungsi di jalan ke selatan: jalan padat, waktu tersedia bila garis ditahan. Bukan sumber keuntungan, bukan sasaran |
| Laskar | Gerilya Asia bekerja per kotak 80 satuan dan memutus rel | Pakai ulang di kampung: garis yang lewat tetap diganggu di belakangnya, pasukan harus menyisakan penjaga |
| Kata "korps", "km", "hari", "negara" | Sekitar 100 potong teks dengan korps, hari, atau km; 255 baris menyebut korps | Lima fungsi tulisan: jarak, luas, lama, jiwa, nama satuan |
| Kota di layar | zoom maksimum 2,6 px per satuan = 7,7 m per piksel | Cukup untuk blok kampung, bukan rumah satu per satu |
| Cabang `iklim === 'asia'` dan `id !== 'asia'` | Laut, nama pulau, label | Jadikan data teater |

## 6. Sumber peta

| Sumber | Isi | Bisa diambil dari sini? | Hak dan kewajiban |
|---|---|---|---|
| Terrain Tiles di AWS | Elevasi, zoom sampai 15 tersedia untuk Surabaya | Ya, terunduh [U] | Cantumkan USGS untuk SRTM/GMTED2010 dan NOAA untuk ETOPO1 [S3] |
| Copernicus DEM 30 m | Elevasi | Berkas kotak Surabaya menjawab 200 [U]; belum dipakai | Syaratnya belum saya periksa |
| Natural Earth | Pantai, kota | Ya, sudah dipakai proyek | Terlalu kasar di bawah 2 km per sel: pantai Surabaya jadi lengkung halus, dan saringan pemanggang menghasilkan **0 sungai** di Jawa [U] |
| OpenStreetMap | Sungai, jalan, rel, jembatan sekarang | Tidak dari ruang ini: Overpass dan Geofabrik memutus sambungan dua kali [U]. Berkas Jawa 859 MB [S4] | ODbL: sebut "OpenStreetMap" dan lisensinya; data turunan yang dibagikan harus berlisensi sama [S5]. Untuk permainan, keterangan boleh di layar pembuka, layar permainan, atau halaman kredit [S6] |
| Leiden, Java Town Plans: **Soerabaja**, 1943 | Denah kota | Halamannya terbaca; gambarnya belum diunduh | **Domain publik** menurut halamannya [S7] |
| Leiden, Java Town Plans: Grissee, terbit Okt 1945 dari foto udara Apr 1944 | Sisi barat | Sama | **Domain publik** [S8] |
| Koleksi peta KITLV/Leiden lain | Banyak | Per lembar | Jangan digeneralisasi, periksa tiap halaman |
| Peta tentara AS di UT Austin | Jawa 1:50.000 T722 lembar Soerabaja 1942, 1:100.000 seri 4201 [S9] | Tidak: halamannya menahan pembaca otomatis; perlu dibuka orang | Pernyataan haknya belum terbaca. Lembar T722 1942 disebut buatan War Office Inggris, jadi tidak otomatis bebas sebagai karya pemerintah AS |

Saran [P]: untuk kota, **gambar ulang dari denah 1943 yang domain publik**, bukan dari OpenStreetMap. Hasilnya lebih benar untuk 1945 (OSM berisi jalan tol, reklamasi, dan perumahan modern) dan bebas kewajiban berbagi data. OSM dipakai untuk peta masa kini dan sebagai pembanding letak. Untuk OSM, `sel.dat` dan daftar jalan lebih mirip data turunan daripada gambar, jadi siapkan versi yang bisa dibagikan; ini tafsiran saya, bukan nasihat hukum.

Pantai dari elevasi adalah pantai sekarang. Pantai timur Surabaya, tambak, dan pelabuhan harus dicocokkan dengan denah 1943.

## 7. Pemanggang

- **Pulau (1 sampai 2 km per sel):** bake.py bisa, dengan tiga baris parameter. Masih perlu: sungai dan jalan dari sumber lebih halus, ambang gunung disetel ulang (beda tinggi dihitung dalam 7 piksel, jadi mengecil saat piksel mengecil), dan tutupan lahan yang lebih tajam.
- **Kota (100 sampai 250 m):** jangan memakai bake.py. Natural Earth dan foto satelitnya terlalu kasar, dan elevasi kota yang datar hanya derau beberapa meter. Buat alat terpisah yang membaca gambar tangan (GeoJSON) dan menulis format berkas yang sama. Peta uji membuktikan sel.dat dan dunia.json buatan tangan langsung diterima mesin.

## 8. Ukuran dan memori

| Peta | Sel | Berkas | Data sim di memori | Tekstur GPU |
|---|---|---|---|---|
| Eropa | 248.832 | 1,9 MB [U] | 21 MB [U] | sekitar 100 MB [T] |
| Asia | 516.096 | 2,6 MB [U] | 47 MB [U] | sekitar 117 MB [T] |
| Jawa 2 km | 117.600 | 0,48 MB tanpa sungai [U] | 10 MB [U] | sekitar 50 MB [T] |
| Surabaya 200 m | 22.500 | 0,3 sampai 0,6 MB [T] (sel.dat uji 2,7 kB) | 2 MB [U] | sekitar 34 MB pada 2048x2048 [T] |
| Sumatra 2 km | sekitar 400.000 bila tegak, 200.000 bila petanya diputar [T] | 1 sampai 2 MB [T] | 17 sampai 35 MB [T] | 50 sampai 100 MB [T] |
| Biak, Timor | 30.000 sampai 150.000 [T] | 0,3 sampai 0,8 MB [T] | 3 sampai 13 MB [T] | 34 sampai 50 MB [T] |

APK sekarang 8,3 MB. Enam peta khusus menambah kira-kira 3 sampai 5 MB, jadi **bungkus saja di dalam APK**: tetap bisa dimainkan tanpa internet dan tidak perlu server. Unduhan terpisah baru berguna bila totalnya puluhan MB. Jalurnya nanti: `muatDunia(base, folder)` sudah menerima folder, jadi sumbernya bisa diganti; di Google Play ada paket aset sampai 512 MB per paket [S10]. Untuk versi web, sw.js sekarang mengunduh semua peta saat dipasang; tiap teater sebaiknya diambil ketika dibuka.

## 9. Butir kerja

Ukuran relatif: K kecil, S sedang, B besar, BB sangat besar.

1. K. Blok `skala` di Teater dan lima fungsi tulisan; ganti teks korps/km/hari. Eropa dan Asia harus menghasilkan simulasi yang identik sebelum dan sesudah (uji sidik hasil).
2. K. Jam per hari di `tanggal` dan `HARI`; iklim tropis tanpa musim dingin.
3. K. Pengali laju jalan, tempo, dan batas operasi NPC. Lebih dari x4 perlu langkah lebih halus: pada 0,05 hari korps bisa melompati satu sel.
4. S. Gerbang tepi peta: pasokan, bala bantuan, jalan mundur.
5. S. Akhir "mundur keluar kota" menggantikan menyerah.
6. S. Alat gambar peta kota: GeoJSON ke format yang ada.
7. B. Digitasi Surabaya 1945 dari denah 1943: sungai, jembatan, rel, jalan, kampung, gedung penting, garis pantai.
8. S. Lapisan bangunan: aturan dan rupa di shader, tiga tema.
9. S. Tembakan kapal dan penjagaan pantai yang lebih berarti.
10. S. Laskar dan pengungsi.
11. B. Susunan pasukan, tanggal, dan penyeimbangan Surabaya, diperiksa dengan sumber dari dua pihak.
12. S. Biak atau Timor: memakai 1 sampai 4, medannya dari bake.py.
13. BB. Jawa atau Sumatra: aturan garis putus (pos dan jalan), sungai halus, banyak nama.

Urutan yang disarankan: 1, 2, 3 lalu uji rasa dengan peta uji kasar; kalau enak, 4 sampai 8 dan 11 untuk Surabaya. Biak sesudahnya sebagai peta pulau pertama. Jawa penuh paling akhir.

## 10. Yang belum pasti

- Percobaan memakai pasukan karangan, NPC lawan NPC, 1 sampai 3 benih. Belum ada pemain manusia dan belum dilihat di layar permainan.
- Rupa shader di skala kota belum diuji; hutan dan riak memakai satuan mesin, jadi kampung bisa tampak seperti rimba sebelum butir 8 selesai.
- Arti 12 jam per hari disetel dari lama pertempuran, bukan dari data gerak harian. Saya tidak menemukan sumber kemajuan per hari di dalam kota.
- Jumlah korban dan pejuang berbeda antarsumber; pakai rentang, bukan satu angka.
- Hak lembar UT Austin belum terbaca, dan resolusi gambar denah 1943 belum dilihat.

## Sumber

- S1 https://en.wikipedia.org/wiki/Battle_of_Surabaya (pengungsi menurut Ricklefs; separuh kota dalam tiga hari; reda 29 November). Kompas menyebut 28 November: https://www.kompas.com/cekfakta/read/2022/11/10/175500982/kekuatan-tempur-indonesia-versus-sekutu-dalam-pertempuran-surabaya?page=all (terbaca lewat ringkasan pencarian)
- S2 https://en.wikipedia.org/wiki/Battle_of_Biak (terbaca lewat ringkasan pencarian)
- S3 https://github.com/tilezen/joerd/blob/master/docs/attribution.md dan https://registry.opendata.aws/terrain-tiles/
- S4 https://download.geofabrik.de/asia/indonesia.html
- S5 https://www.openstreetmap.org/copyright dan https://osmfoundation.org/wiki/Community_Guidelines/Produced_Work_-_Guideline (yang kedua lewat ringkasan pencarian)
- S6 https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- S7 https://digitalcollections.universiteitleiden.nl/view/item/815395
- S8 https://digitalcollections.universiteitleiden.nl/view/item/816824
- S9 https://maps.lib.utexas.edu/maps/indonesia.html (lewat ringkasan pencarian)
- S10 https://developer.android.com/guide/playcore/asset-delivery (lewat ringkasan pencarian)

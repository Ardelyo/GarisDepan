# Analisis: dari video ke mesin garis depan

Dokumen ini menjelaskan tiga hal: kenapa versi lama terasa kaku dan "bolong", apa yang sebenarnya terjadi di ketiga video referensi, dan bagaimana mesin baru menirunya.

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

## 4. Cara kerja mesin baru

**Medan kendali.** Peta dibagi 576 × 432 sel berukuran 10 km. Tiap sel punya pemilik dan *keutuhan* 0–1. Serangan menggerus keutuhan sel di tepi; saat habis, sel berpindah dengan keutuhan mendekati nol lalu tumbuh. Titik imbang kedua sisi adalah garis depan, sehingga garis bergeser lebih halus dari satu piksel.

**Kenapa tidak bisa bolong**

1. Sel hanya berpindah bila bersentuhan dengan sel mapan milik penyerang. Tes otomatis memeriksanya di setiap perpindahan.
2. Laju dikalikan jumlah tetangga penyerang. Cekungan menutup cepat dan jari tipis sulit menusuk, jadi bercak tidak tersisa.
3. Isi warna dan garis digambar dari perhitungan yang sama di piksel yang sama, jadi celah di antaranya mustahil.
4. Negara yang menyerah dialiri dari perbatasan sebagai gelombang, bukan diganti warna sekaligus.
5. Tanah pendudukan ikut tetangga dominan, supaya warna sekutu tidak menjadi bintik di belakang garis.

Kantong yang muncul karena kepungan memang terpisah dari garis utama. Itu sesuai video, dan kantong itu menyusut dari tepinya.

**Korps.** Tiap korps menyimpan personel, tank, meriam, organisasi, suplai, parit, dan pengalaman. Sel garis memanggil korps terdekat dan korps bergeser ke titik berat panggilannya, sehingga barisan rata dengan sendirinya dan menebal di tempat terancam. Organisasi yang habis membuat korps mundur dan membuka celah.

**Tempur.** Kerugian tiap pihak sebanding kekuatan lawan setempat (hukum kuadrat Lanchester). Medan, sungai, kota, parit, suplai, cuaca, dan serangan udara mengubah hasilnya. Laju maju naik menurut rasio kekuatan dan tipe pasukan.

**Suplai.** Dihitung dari ibu kota dan kota besar lewat rel dan jalan. Terputus berarti organisasi turun, orang berkurang, lalu menyerah.

**NPC.** Memakai perintah yang sama dengan pemain dan tidak punya sumber daya tersembunyi. Ia menilai garis per sektor ±170 km, memilih sektor yang unggul, memusatkan pasukan, mengejar kota, dan mencoba menjepit.

**Peta.** Batas negara, pantai, sungai, rel, jalan, dan kota dari Natural Earth; ketinggian dari SRTM; tutupan lahan dari NASA Blue Marble. Batas 1939 dan 1941 disusun dari provinsi modern, jadi merupakan pendekatan, bukan peta arsip.

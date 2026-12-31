# GARIS DEPAN

Strategi perang real-time untuk **satu pemain melawan NPC** di HP. Kamu menggambar panah, pasukanmu menembus garis, dan wilayah berpindah tangan sedikit demi sedikit seperti di video peta perang, bukan petak demi petak.

## Keadaan sekarang

Versi 0.9.0 (31 Desember 2026): 14 misi berbintang dan perang bebas, dipilih langsung di bola dunia. Rancangan dan batasnya ada di [`docs/RENCANA-0.8.md`](docs/RENCANA-0.8.md). Konsep dan arahnya ada di [`docs/KONSEP.md`](docs/KONSEP.md).

| Medan | Skenario |
| --- | --- |
| Eropa | Front Timur (22 Juni 1941), Eropa 1939 (1 September 1939) |
| Asia | Tiongkok 1937 (7 Juli 1937), Asia Tenggara 1941 (8 Desember 1941) |
| Surabaya | Surabaya 1945 (10 November 1945), Viaduk ke Wonokromo (15 November 1945) |
| Asia Tenggara | Nusantara 1942 (10 Januari 1942) |

Yang belum:

- Game belum pernah diverifikasi di HP Android sungguhan. Yang sudah: semua medan dan mode klasik terbuka di emulator Android 14 (WebView 113).
- Versi web terbit otomatis dari `main` (lihat Main online).
- Belum ada rilis bertag di repo, jadi belum ada APK resmi untuk diunduh (lihat [Pasang di Android](#pasang-di-android)).

Keputusan pemilik soal tampilan (final): tombol alat mengambang di atas peta berupa lambang, tanpa pita atau kertas di belakangnya. Tanggal, kekuatan, dan kabar berupa tulisan biasa di atas peta. Notifikasi tanpa latar kontras; warna latarnya `--kabut`, mengikuti tema. Tampilan menyesuaikan ukuran layar. Tidak boleh ada panel "kertas" baru. Kendali kanan atas dan kartu tetap bergaya terang lama.

Bayangan lembut di belakang tulisan kiri atas dan tombol alat adalah bagian dari tampilan lama yang diminta dikembalikan, bukan panel. Rinciannya di [`docs/KONSEP.md`](docs/KONSEP.md).

## Cara main

Dari menu utama, buka bola dunia. Geser untuk memutar, cubit untuk mendekat, dan ketuk titiknya.

- **Misi:** satu tujuan utama dan dua tujuan tambahan, masing-masing satu bintang. Misi berikutnya terbuka sesudah tujuan utama tercapai. Tingkatnya selalu Seimbang.
- **Perang bebas:** pilih medan, perang, negara, dan tingkat kesulitan (Santai, Seimbang, Berat). **Atur perang** mengubah kekuatan dan keberanian lawan, pasukan awal, laju pasukan baru, batas waktu, dan warna negaramu. Negara yang tidak ada di deretan pilihan bisa dipilih dengan mengetuknya di peta.

1. Tekan **Serang**, lalu tarik panah dari garismu ke sasaran. Pasukan terdekat ikut. Tulisan di ujung panah menunjukkan berapa yang ikut dan perbandingan kekuatannya.
2. Tekan **Bertahan**, lalu gores garis yang harus dijaga.
3. Ketuk satuan, serangan, atau negara untuk membuka kartunya.

Waktu berjalan terus dan bisa dijeda kapan saja; perintah tetap bisa diberikan saat jeda.

Pada perang pertama, game memberi contoh perintah atau petunjuk singkat. Ini berlaku terpisah untuk Eropa dan Asia, Surabaya, dan Nusantara 1942.

### Eropa dan Asia

- Dua panah yang bertemu di belakang musuh mengepungnya. Pasukan yang terputus dari suplai melemah lalu menyerah.
- Rebut kota besar dan ibu kota lawan sampai negaranya menyerah. Skenario atau negara tertentu punya tujuan sendiri, tertulis di layar pilih negara.
- Tombol **Pasukan** melatih pasukan baru. Tombol **Udara** menyerang dari udara.
- Negara netral bisa diketuk untuk menyatakan perang.
- Di Asia Tenggara 1941, Jepang dan Britania bisa dipimpin seluruhnya atau satu bagian saja. Sisanya dipimpin jenderal atau markas besar, dan satuannya bisa kamu **Ambil alih** atau **Serahkan**.
- Di Asia, daftar front di kiri atas menunjukkan tempat yang sedang genting.

### Surabaya

Kamu memimpin Republik. Tahan garis demi garis, balas pada malam hari, dan bawa batalion keluar kota selagi jalannya terbuka (tombol **Keluar kota**, atau tarik ke jalan keluar di tepi peta). Tidak ada pelatihan pasukan baru. Artileri terbatas. Pertempuran berakhir tanpa penyerahan, dan layar akhir membandingkan tiap garis dengan sejarahnya.

### Nusantara 1942

- Pilih Belanda, Britania, Jepang, atau Amerika Serikat, lalu seluruhnya atau satu bagian saja, misalnya Jawa atau Malaya.
- Bagian lain dipimpin jenderal. Satuannya bisa kamu **Ambil alih** atau **Serahkan** kapan saja.
- Pendaratan disiapkan sebagai rencana staf dan tidak berangkat tanpa perintahmu.
- Ladang dan kilang minyak bisa dirusak sebelum direbut. Sebagian satuan bisa diungsikan lewat pelabuhan.
- Daftar front di kiri atas menunjukkan tempat yang sedang genting.
- Tombol **Tunggu** mempercepat hari-hari yang sepi dan melambat sendiri begitu kamu dibutuhkan.
- Perannya dinilai terhadap tanggal sejarah.

## Kontrol

| Aksi | HP | Komputer |
| --- | --- | --- |
| Geser peta | satu jari (tanpa alat aktif) atau dua jari | tarik, atau tombol panah |
| Zoom | cubit, atau ketuk dua kali | roda tetikus, `+` / `-` |
| Perintah | pilih alat, lalu tarik atau ketuk | sama, dengan klik kiri |
| Bertahan / Serang / Udara / Pasukan | tombol di bawah | `2` / `1` / `3` / `4` |
| Jeda | tombol jeda | Spasi |
| Kecepatan | satu tombol, bergiliran 1×, 2×, 4× (di Nusantara 1942 juga Tunggu) | klik tombol yang sama |
| Mundur satu lapis | tombol kembali Android | `Esc` |

Satuanmu juga bisa ditarik langsung ke tujuan bila peta sudah cukup dekat. Menu di kanan atas berisi tampilan peta (Operasi, Atlas, Satelit), suara, getar, inisiatif pasukan, arti tanda, dan **Simpan dan keluar**.

Perang tersimpan otomatis di perangkat. Saat memulai perang baru, satu perang sebelumnya masih bisa dibuka dari menu.

## Pasang di Android

Syarat HP:

- Android 7.0 atau lebih baru (`minSdkVersion` 24).
- Android System WebView atau Chrome versi 87 ke atas. Yang lebih lama menampilkan halaman "WebView perlu diperbarui".
- WebGL2 (OpenGL ES 3.0).

Membangun APK butuh Node, JDK 21, dan Android SDK 36:

```bash
npm install
npm run apk
```

Hasilnya di `android/app/build/outputs/apk/release/app-release.apk`. Nomor versi APK diambil dari `package.json`. Untuk Play Store, `npm run aab` menghasilkan AAB; langkah lengkapnya di [`docs/PLAYSTORE.md`](docs/PLAYSTORE.md).

**Kunci tanda tangan.** Tanpa variabel lingkungan `GD_KEYSTORE`, APK ditandatangani kunci debug milik mesin yang membangunnya. APK dari mesin lain tidak bisa dipasang menimpa yang lama, dan mencopot aplikasi bisa berarti kehilangan simpanan perang. Untuk rilis, isi `GD_KEYSTORE`, `GD_KEYSTORE_PASSWORD`, `GD_KEY_ALIAS`, dan `GD_KEY_PASSWORD` (lihat [`android/app/build.gradle`](android/app/build.gradle)). APK kunci debug cukup untuk uji coba, belum untuk Play Store.

Workflow [`android.yml`](.github/workflows/android.yml) membangun APK saat ada push ke `main`, tag `v*`, atau dijalankan manual, lalu menyimpannya sebagai artifact `GarisDepan-apk`. Bila kunci rilis tersedia, AAB untuk Play ikut dibuat sebagai `GarisDepan-aab`. Pada tag, APK juga dilampirkan ke rilis. Kunci rilisnya dibaca dari secret `GD_KEYSTORE_B64` beserta sandi dan alias. Tanpa secret itu dipakai kunci debug yang disimpan di cache Actions.

## Menjalankan di komputer

Butuh Node 20.19+ atau 22.12+.

```bash
npm install
npm run dev          # buka http://localhost:5173
npm test             # seluruh uji di tests/, tanpa tampilan
npm run typecheck    # periksa tipe saja
npm run build        # periksa tipe, lalu hasil web statis di dist/
```

Alat tambahan:

```bash
npm run balance          # banyak partai AI lawan AI untuk mode klasik
node tools/kompat.mjs    # sesudah build: cari sintaks dan CSS yang butuh WebView lebih baru
npx vite-node tools/amati.ts <skenario> <hari> <benih> <folder>   # amati perang di peta Eropa tanpa tampilan
```

## Main online

Setiap push ke `main` menjalankan workflow [`pages.yml`](.github/workflows/pages.yml): uji, build, lalu publikasi ke GitHub Pages di `https://ardelyo.github.io/GarisDepan/`. Aktifkan sekali di **Settings → Pages → Source: GitHub Actions**. Bila Source dibiarkan "Deploy from a branch", pilih branch **gh-pages** dan folder **/ (root)**; workflow mengisinya otomatis. Jangan memakai branch `main`, karena itu menyajikan file sumber mentah dan halaman tampil putih.

Versi web bisa dipasang ke layar utama dan dibuka tanpa internet setelah kunjungan pertama.

## Versi desktop Windows (offline)

Game bisa dimainkan tanpa internet sebagai aplikasi Windows (Electron, semua aset termasuk font dibundel lokal). Paket Electron meminta Node 22.12 atau lebih baru.

```bash
npm run desktop    # build lalu buka di jendela desktop
npm run dist:win   # bikin installer + versi portable di release/
```

- `release/Garis Depan Setup <versi>.exe`: installer, membuat ikon di Desktop dan Start Menu.
- `release/GarisDepan-Portable-<versi>.exe`: langsung jalan tanpa install.

F11 untuk layar penuh.

## Isi repositori

```
src/main.ts          pintu masuk: perang real-time, atau mode klasik lewat #klasik
src/perang/sim/      simulasi murni dan deterministik: medan kendali, garis, suplai, pasukan, komando, NPC, data teater, simpanan
src/perang/render/   peta WebGL2, lapisan pasukan, panah, dan efek
src/perang/ui/       antarmuka
src/perang/          pengendali permainan dan pengartian goresan jari
src/audio/, src/core/  suara dan geometri, dipakai kedua mode
src/ (selebihnya)    mode klasik
public/              data peta, ikon, manifest, service worker
android/             proyek Capacitor
electron/            bungkus desktop
tools/peta/          penyusun peta dari data publik
tools/               alat ukur, ikon, precache, dan pemeriksa kompatibilitas
tests/               uji simulasi, data peta, skenario, tampilan, simpanan, dan PWA
.github/workflows/   CI, GitHub Pages, dan APK
```

## Dokumen

- [`docs/KONSEP.md`](docs/KONSEP.md): konsep game sekarang.
- [`docs/PLAYSTORE.md`](docs/PLAYSTORE.md): langkah rilis ke Google Play.
- [`docs/ASET.md`](docs/ASET.md): sumber suara dan gambar efek (semuanya CC0).
- [`docs/ANALISIS.md`](docs/ANALISIS.md): bedah video referensi, pelajaran dari game sejenis, dan cara kerja mesin.
- [`docs/riset/`](docs/riset/): catatan riset dan rancangan, bukan gambaran keadaan game.
- [`docs/KLASIK.md`](docs/KLASIK.md): mode lama, hot-seat 2 sampai 8 orang, masih bisa dibuka lewat `#klasik`.
- [`docs/EVALUASI-ANIMASI.md`](docs/EVALUASI-ANIMASI.md): evaluasi animasi, desain, dan aset.
- [`docs/RENCANA.md`](docs/RENCANA.md): arsip rencana awal.

## Data peta

Batas negara, pantai, sungai, rel, jalan, dan kota dari Natural Earth; ketinggian dari SRTM; tutupan lahan dari NASA Blue Marble. Batas 1939 dan 1941 disusun dari provinsi masa kini, jadi beberapa garis hanya mendekati batas sejarahnya.

Peta Surabaya 1945 digambar ulang dari lembar Army Map Service, *Soerabaja 54/XL-D & 55/XL-C*, 1:50.000, edisi AMS 4, 1945 (Perry-Castañeda Library Map Collection, University of Texas at Austin). Pindaiannya tidak ikut di repo; alatnya di `tools/peta/surabaya/`. Letak sebagian bangunan dicocokkan dengan OpenStreetMap (© kontributor OpenStreetMap, ODbL). Garis kuasa 10 dan 15 November mengikuti uraian S. Woodburn Kirby, *The War Against Japan* jilid V, hlm. 334-335; sisi barat laut dan timur laut garis 15 November adalah dugaan. Rumah di dalam blok dan galengan di dalam sawah adalah pola, bukan data.

Peta Asia Tenggara dibuat oleh `tools/peta/asteng/` (bahan mentahnya diunduh `ambil.sh`, tidak ikut di repo). Garis pantai, danau, dan dasar tutupan lahan dari ESA WorldCover 10 m 2021 v200 (© ESA WorldCover project, memuat data Copernicus Sentinel (2021) yang diolah konsorsium ESA WorldCover, CC BY 4.0). Ketinggian dari Terrain Tiles (Mapzen, AWS Open Data; di wilayah ini terutama SRTM, NASA/USGS). Sungai dari HydroRIVERS v1.0 (HydroSHEDS, World Wildlife Fund; Lehner dan Grill, 2013). Hujan bulanan dari CHPclim v2 (Climate Hazards Center, UC Santa Barbara). Batas provinsi serta lintasan sebagian rel dan jalan dari Natural Earth. Jalan, rel, kota, lapangan terbang, tambang, hutan yang kini sudah dibuka, dan garis kuasa 8 Desember 1941 serta 10 Januari 1942 disusun sendiri di `tools/peta/asteng/zaman/1942/`; penduduk, luas perkebunan, dan garis di pedalaman Sarawak dan Malaya adalah perkiraan. Dasar laut dari Terrain Tiles yang sama (memuat GEBCO/ETOPO1); gugus karang besar dari Natural Earth 1:10 juta, rataan karang lainnya perkiraan dari bentuk dasar lautnya (`rupa.py`).

# GARIS DEPAN

Strategi perang real-time untuk **satu pemain melawan NPC** di peta Eropa (1939 dan 1941), Asia (Tiongkok 1937 dan Asia Tenggara 1941), Asia Tenggara yang lebih rinci (Nusantara 1942), dan kota Surabaya (November 1945, sebagai Republik). Kamu menggambar panah, korpsmu menembus garis, dan wilayah berpindah tangan sedikit demi sedikit seperti di video peta perang, bukan petak demi petak.

## Cara main

1. Pilih medan, perang, negara, dan tingkat kesulitan. Di Surabaya kamu langsung memimpin Republik: tahan garis demi garis, balas pada malam hari, dan bawa batalion keluar kota selagi jalannya terbuka. Di Asia Tenggara dan di Asia 1941 kamu memilih satu bagian saja, misalnya Jawa atau Malaya; sisanya dipimpin jenderal, dan satuannya bisa diambil atau diserahkan kapan saja. Tombol Tunggu mempercepat hari-hari yang sepi di Asia Tenggara dan melambat sendiri begitu kamu dibutuhkan.
2. Gambar panah dari garis depanmu ke arah sasaran. Korps terdekat ikut, dan angka di ujung panah menunjukkan peluangnya.
3. Dua panah yang bertemu di belakang musuh mengepungnya. Korps yang terputus dari suplai melemah lalu menyerah.
4. Rebut kota besar dan ibu kota lawan sampai negaranya menyerah.

Waktu berjalan terus dan bisa dijeda kapan saja; perintah tetap bisa diberikan saat jeda. Perang tersimpan otomatis di perangkat.

## Pasang di Android

APK dibangun dengan `npm run apk` (butuh JDK 21 dan Android SDK 35); hasilnya di `android/app/build/outputs/apk/release/`. Butuh Android 6 atau lebih baru dengan WebView yang mendukung WebGL2. APK ini memakai kunci debug, jadi cukup untuk uji coba dan belum untuk Play Store.

## Menjalankan di komputer

```bash
npm install
npm run dev        # buka http://localhost:5173
npm test           # uji simulasi tanpa tampilan
npm run build      # hasil web statis di dist/
```

Butuh Node 20+.

## Main online

Setelah di-merge ke `main`, game otomatis dipublikasikan ke GitHub Pages di `https://ardelyo.github.io/GarisDepan/`. Aktifkan sekali di **Settings → Pages → Source: GitHub Actions**. Bila Source dibiarkan "Deploy from a branch", pilih branch **gh-pages** dan folder **/ (root)**; workflow mengisinya otomatis. Jangan memakai branch `main`, karena itu menyajikan file sumber mentah dan halaman tampil putih.

## Isi repositori

```
src/perang/sim/      simulasi murni dan deterministik: medan kendali, garis, suplai, korps, penyerahan, NPC, simpanan
src/perang/render/   peta WebGL2, lapisan pasukan, panah, dan efek
src/perang/ui/       antarmuka
android/             proyek Capacitor
tools/peta/          penyusun peta dari data publik
tools/amati.ts       menjalankan perang tanpa tampilan untuk pengukuran
tests/perang*.ts     uji perang, termasuk regresi untuk setiap cacat garis yang pernah ditemukan
```

- [`docs/ANALISIS.md`](docs/ANALISIS.md): bedah video referensi, pelajaran dari game sejenis, dan cara kerja mesin.
- [`docs/KLASIK.md`](docs/KLASIK.md): mode lama, hot-seat 2 sampai 8 orang, masih bisa dibuka lewat `#klasik`.

## Data peta

Batas negara, pantai, sungai, rel, jalan, dan kota dari Natural Earth; ketinggian dari SRTM; tutupan lahan dari NASA Blue Marble. Batas 1939 dan 1941 disusun dari provinsi masa kini, jadi beberapa garis hanya mendekati batas sejarahnya.

Peta Surabaya 1945 digambar ulang dari lembar Army Map Service, *Soerabaja 54/XL-D & 55/XL-C*, 1:50.000, edisi AMS 4, 1945 (Perry-Castañeda Library Map Collection, University of Texas at Austin). Pindaiannya tidak ikut di repo; alatnya di `tools/peta/surabaya/`. Letak sebagian bangunan dicocokkan dengan OpenStreetMap (© kontributor OpenStreetMap, ODbL). Garis kuasa 10 dan 15 November mengikuti uraian S. Woodburn Kirby, *The War Against Japan* jilid V, hlm. 334-335; sisi barat laut dan timur laut garis 15 November adalah dugaan. Rumah di dalam blok dan galengan di dalam sawah adalah pola, bukan data.

Peta Asia Tenggara dibuat oleh `tools/peta/asteng/` (bahan mentahnya diunduh `ambil.sh`, tidak ikut di repo). Garis pantai, danau, dan dasar tutupan lahan dari ESA WorldCover 10 m 2021 v200 (© ESA WorldCover project, memuat data Copernicus Sentinel (2021) yang diolah konsorsium ESA WorldCover, CC BY 4.0). Ketinggian dari Terrain Tiles (Mapzen, AWS Open Data; di wilayah ini terutama SRTM, NASA/USGS). Sungai dari HydroRIVERS v1.0 (HydroSHEDS, World Wildlife Fund; Lehner dan Grill, 2013). Hujan bulanan dari CHPclim v2 (Climate Hazards Center, UC Santa Barbara). Batas provinsi serta lintasan sebagian rel dan jalan dari Natural Earth. Jalan, rel, kota, lapangan terbang, tambang, hutan yang kini sudah dibuka, dan garis kuasa 8 Desember 1941 serta 10 Januari 1942 disusun sendiri di `tools/peta/asteng/zaman/1942/`; penduduk, luas perkebunan, dan garis di pedalaman Sarawak dan Malaya adalah perkiraan. Dasar laut dari Terrain Tiles yang sama (memuat GEBCO/ETOPO1); gugus karang besar dari Natural Earth 1:10 juta, rataan karang lainnya perkiraan dari bentuk dasar lautnya (`rupa.py`).

## Versi desktop Windows (offline)

Game bisa dimainkan tanpa internet sebagai aplikasi Windows (Electron, semua aset termasuk font dibundel lokal).

```bash
npm run desktop    # build lalu buka di jendela desktop
npm run dist:win   # bikin installer + versi portable di release/
```

- `release/Garis Depan Setup <versi>.exe` — installer, membuat ikon di Desktop dan Start Menu.
- `release/GarisDepan-Portable-<versi>.exe` — langsung jalan tanpa install.

F11 untuk layar penuh.

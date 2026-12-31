# Rilis ke Google Play

Yang sudah siap di repo: target SDK 36, minimum Android 7 (SDK 24), pembuat AAB, kebijakan privasi, dan bahan halaman toko di `store/`. Yang hanya bisa dilakukan pemilik: membuat kunci, mengisi sandi, dan mendaftar di Play Console.

## 1. Buat kunci unggah (sekali saja)

```powershell
keytool -genkeypair -v -keystore "$HOME\garisdepan-rilis.jks" -alias garisdepan -keyalg RSA -keysize 4096 -validity 10000
```

`keytool` ada di folder `bin` JDK 21. Simpan file dan sandinya di dua tempat, dan jangan pernah dimasukkan ke repo.

## 2. Bangun AAB

Isi keempat variabel ini di terminal yang sama, lalu bangun:

| Variabel | Isi |
| --- | --- |
| `GD_KEYSTORE` | letak lengkap file `.jks` |
| `GD_KEYSTORE_PASSWORD` | sandi keystore |
| `GD_KEY_ALIAS` | `garisdepan` |
| `GD_KEY_PASSWORD` | sandi kunci |

```bash
npm run aab
```

Hasilnya `android/app/build/outputs/bundle/release/app-release.aab`. Tanpa variabel itu AAB ditandatangani kunci debug dan ditolak Play.

Lewat GitHub: isi secret `GD_KEYSTORE_B64`, `GD_KEYSTORE_PASSWORD`, `GD_KEY_ALIAS`, `GD_KEY_PASSWORD`, lalu jalankan workflow **APK Android**. AAB muncul sebagai artifact `GarisDepan-aab`.

Setiap unggahan harus bernomor lebih tinggi: naikkan `version` di `package.json` (0.8.0 menjadi kode 800).

## 3. Play Console

1. Buat aplikasi: nama **Garis Depan**, bahasa utama Indonesia, jenis Game, gratis. Aktifkan Play App Signing.
2. Unggah AAB ke jalur **Pengujian internal**, pasang di HP sungguhan, dan mainkan.
3. Akun pribadi yang dibuat sesudah 13 November 2023 wajib menjalankan **pengujian tertutup dengan minimal 12 penguji yang ikut terus selama 14 hari** sebelum bisa meminta akses produksi.
4. Ajukan akses produksi, lalu rilis.

## 4. Isian formulir

| Bagian | Jawaban |
| --- | --- |
| Kebijakan privasi | `https://ardelyo.github.io/GarisDepan/privasi.html` (baru terbuka sesudah perubahan ini masuk `main`) |
| Keamanan data | Tidak mengumpulkan dan tidak membagikan data. Simpanan hanya di perangkat; cadangan otomatis Android milik pengguna sendiri. Menyalin simpanan ke berkas hanya terjadi atas perintah pengguna. |
| Iklan / pembelian | Tidak ada |
| Akses aplikasi | Semua fitur terbuka tanpa akun |
| Izin | `INTERNET` (dipakai WebView) dan `VIBRATE` |
| Kategori | Game, Strategi |
| Rating konten | Jawab apa adanya: tema perang sejarah, kekerasan berupa lambang di peta, tanpa darah, tanpa obrolan antarpemain, tanpa judi |
| Target usia | 13 tahun ke atas. Memilih usia anak memicu aturan Families. |

Game memuat negara dan perang sungguhan, termasuk Jerman 1939-1941. Tidak ada lambang Nazi di dalamnya; pertahankan begitu, juga di gambar toko.

## 5. Halaman toko

Gambar: `store/ikon-512.png`, `store/fitur-1024x500.png`, `store/layar-*.png` (1080 × 1920).

**Deskripsi singkat** (maks. 80 karakter)

> Gambar panah, tembus garis depan. Strategi perang real-time di peta sejarah.

**Deskripsi lengkap**

> Garis Depan adalah strategi perang real-time di peta sejarah. Gambar panah dan pasukanmu bergerak: menembus garis, mengepung lawan, dan merebut kota. Wilayah berpindah tangan sedikit demi sedikit, bukan petak demi petak.
>
> MEDAN PERANG
> • Eropa 1939 dan Front Timur 1941
> • Tiongkok 1937 dan Asia Tenggara 1941
> • Nusantara 1942: pertahankan atau rebut Hindia Belanda
> • Surabaya 1945: pimpin Republik dalam pertempuran 10 November
>
> CARA MAIN
> • Tarik panah untuk menyerang, gores garis untuk bertahan
> • Dua panah yang bertemu di belakang musuh mengepungnya
> • Jeda kapan saja; perintah tetap bisa diberikan
> • Tiga tingkat kesulitan
>
> SESUAI SELERAMU
> • Bahasa Indonesia dan Inggris
> • Volume terpisah, ukuran tulisan, warna aman buta warna, tata letak tangan kiri, hemat baterai
>
> Tanpa iklan, tanpa pembelian, tanpa akun, dan bisa dimainkan tanpa internet. Perang tersimpan otomatis di HP-mu.

### Halaman toko bahasa Inggris

Di Play Console tambahkan terjemahan **English (United States) en-US**. Gambarnya boleh sama; tangkapan layar berbahasa Inggris bisa menyusul.

**Short description** (max. 80 characters)

> Draw an arrow, break the front line. Real-time strategy on historical maps.

**Full description**

> Garis Depan ("Front Line") is a real-time war strategy game on historical maps. Draw an arrow and your troops move: break through the line, surround the enemy, and take cities. Territory changes hands little by little, not tile by tile.
>
> THEATERS OF WAR
> • Europe 1939 and the Eastern Front 1941
> • China 1937 and Southeast Asia 1941
> • Nusantara 1942: defend or take the Dutch East Indies
> • Surabaya 1945: lead the Republic in the battle of 10 November
>
> HOW TO PLAY
> • Drag an arrow to attack, draw a line to defend
> • Two arrows that meet behind the enemy surround them
> • Pause at any time and keep giving orders
> • Three difficulty levels
>
> YOUR WAY
> • Indonesian and English
> • Separate volumes, text size, colour-blind safe colours, left-handed layout, battery saver
>
> No ads, no purchases, no account, and playable without internet. Your war is saved automatically on your phone. The turn-based classic mode is in Indonesian only.

## Belum diperiksa

- HP sungguhan. Yang sudah: emulator Android 14 (WebView 113).
- Android 15 dan 16, tempat tampilan tepi-ke-tepi dipaksakan.

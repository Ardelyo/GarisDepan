// Sebagian besar uji di sini menjalankan simulasi panjang secara sinkron. Bila satu berkas memblokir
// lebih dari 60 detik tanpa jeda, Vitest kehabisan waktu berbicara dengan pekerjanya ("Timeout calling
// onTaskUpdate") dan `npm test` keluar gagal walau semua uji lulus. Beri jeda sesudah tiap uji.
// Harus setTimeout lalu setImmediate: setImmediate saja bisa jalan sebelum balasan yang antre sempat dibaca.
import { afterEach } from 'vitest';

const tunda = setTimeout, giliran = setImmediate; // disimpan dulu, supaya tidak ikut dipalsukan uji
afterEach(() => new Promise<void>((lanjut) => tunda(() => giliran(lanjut), 5)));

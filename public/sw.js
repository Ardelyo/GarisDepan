/* Service worker Garis Depan: main offline sejak kunjungan pertama, dan kode tidak pernah berjalan dengan peta dari versi lain.
   - DAFTAR diisi saat build (tools/pwa.mjs): tiap berkas beserta hash isinya. Isi sw.js berubah = ada versi baru.
   - Gudang memakai alamat berhash, jadi berkas versi lama dan baru hidup berdampingan; satu worker hanya menyajikan versinya sendiri.
   - Pemasangan: semua berkas atau gagal. Yang sudah ada tidak diunduh ulang, dan unduhan yang terputus dilanjutkan di kunjungan berikutnya.
   - Versi baru tidak menyela perang: ia menunggu, lalu main.ts memintanya menggantikan saat permainan berikutnya dibuka. */
const VERSI = 'dev'/*VERSI*/;
const DAFTAR = {/*DAFTAR*/};
const GUDANG = 'gd-berkas';
const DASAR = self.registration.scope;
const kunci = (nama) => `${DASAR}${nama}?gd=${DAFTAR[nama]}`;

async function ambil(gudang, nama) {
  const r = await fetch(DASAR + nama, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${nama}: ${r.status}`);
  const isi = await r.arrayBuffer(), sidik = [...new Uint8Array(await crypto.subtle.digest('SHA-256', isi))].map((b) => b.toString(16).padStart(2, '0')).join('');
  // server sedang berganti versi di tengah unduhan: batal, versi lama tetap dipakai
  if (!sidik.startsWith(DAFTAR[nama])) throw new Error(`${nama}: isi tidak cocok dengan versi ${VERSI}`);
  // respons dirakit baru: hasil pengalihan server ditolak peramban untuk membuka halaman
  await gudang.put(kunci(nama), new Response(isi, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
}

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const gudang = await caches.open(GUDANG), ada = new Set((await gudang.keys()).map((q) => q.url)), antre = Object.keys(DAFTAR).filter((n) => !ada.has(kunci(n)));
  // diambil dari belakang: kode dan peta pertama dulu, peta teater lain terakhir, supaya unduhan yang terputus menyisakan bagian yang paling jarang dibuka
  antre.sort((a, b) => /^peta\/\w+\//.test(b) - /^peta\/\w+\//.test(a));
  await Promise.all(Array.from({ length: 6 }, async () => { while (antre.length) await ambil(gudang, antre.pop()); }));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== GUDANG) await caches.delete(k);
  const gudang = await caches.open(GUDANG), pakai = new Set(Object.keys(DAFTAR).map(kunci));
  for (const q of await gudang.keys()) if (!pakai.has(q.url)) await gudang.delete(q);
})()));

// Hanya berganti bila tidak ada jendela lain yang masih menjalankan versi lama.
self.addEventListener('message', (e) => {
  if (e.data !== 'ganti') return;
  e.waitUntil((async () => { const boleh = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).length <= 1; e.ports[0]?.postMessage(boleh); if (boleh) await self.skipWaiting(); })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(DASAR)) return;
  const nama = decodeURI(e.request.url.slice(DASAR.length).replace(/[?#].*$/, '')) || 'index.html'; if (!Object.prototype.hasOwnProperty.call(DAFTAR, nama)) return;
  e.respondWith((async () => (await (await caches.open(GUDANG)).match(kunci(nama))) || fetch(e.request))());
});

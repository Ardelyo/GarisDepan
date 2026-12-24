/* Service worker Garis Depan: main offline sejak kunjungan pertama, dan kode tidak pernah berjalan dengan peta dari versi lain.
   - DAFTAR diisi saat build (tools/pwa.mjs): tiap berkas beserta hash isinya. Isi sw.js berubah = ada versi baru.
   - Gudang memakai alamat berhash, jadi berkas versi lama dan baru hidup berdampingan; satu worker hanya menyajikan versinya sendiri.
   - Pemasangan: semua berkas atau gagal. Yang sudah ada tidak diunduh ulang, dan unduhan yang terputus dilanjutkan di kunjungan berikutnya.
   - Versi baru tidak menyela perang: ia menunggu, lalu main.ts memintanya menggantikan saat permainan berikutnya dibuka. */
const VERSI = 'd44d14029a77';
const DAFTAR = {"assets/audio-CDIyRvjb.css":"2424706ee94158d5c93ea2d11cec256a","assets/audio-ZdbQNV8s.js":"e958235f3c3751e9f9a3c65a16c72428","assets/barlow-condensed-latin-500-normal-BgYH2mbd.woff2":"460f141ec8f6c9a1516bfd2bd9fe7165","assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2":"215a93c696f442034a46fbb382958f75","assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2":"3787a5a419171630e6890cfa47c4da06","assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2":"2515494e8cc2ca07c86ea78766cfa104","assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2":"aef7edf54f79a5329fbca9c065b56dce","assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2":"9d351bd9222bfab90f943850f8039aa7","assets/barlow-latin-500-normal-BPAOfeC8.woff2":"cd759df8ef9efc98fee14307b4eb5ba2","assets/barlow-latin-600-normal-DILqtrty.woff2":"4b52ddd4836b592df0e4832b82869568","assets/index-CyF_EG-C.js":"09021ac8fe581e8dedbf0de35b2328dd","assets/inter-latin-400-normal-C38fXH4l.woff2":"8909904ab6c872eb994093482a88a28e","assets/inter-latin-600-normal-LgqL8muc.woff2":"f9a06e79cd3a2a20951c0f0e28f66dd0","assets/inter-latin-700-normal-Yt3aPRUw.woff2":"6f56409fd3d64bb85f7d070bce20749d","assets/klasik-CDGRTk6d.css":"4988a62fac35c326e1906a1f24411061","assets/klasik-CURrMpvq.js":"252483cf15c0801815430b7f180a1fdd","assets/masuk-3VLDWzsu.css":"50540959e23ae462cd2f7564efe1c151","assets/masuk-BVZpuqIx.js":"452455d211b71226d6e151972214350c","assets/rokkitt-latin-800-normal-CGRuqaXh.woff2":"3c0fde848c9293d8f756c9ee4b072766","icons/apple-touch-icon.png":"fc89162db86077e27d8245dd75916eda","icons/icon-192.png":"a4d412f12d1f1b08c8b21e32d8e668bb","icons/icon-512.png":"fed87e8036a6fbd7037120952aaba116","icons/icon-maskable-512.png":"fed87e8036a6fbd7037120952aaba116","icons/icon.svg":"37b642475472948cfdbb8d3ac8967457","index.html":"7cfb0e69f7f8e0f43a94097e8dea8b29","manifest.webmanifest":"f943fdbc3707226e997b43d5ef9719ac","peta/asia/dunia.json":"ed073b135cf374e2c182bb391861b1c7","peta/asia/jalur-1937.webp":"852a5623034d9d3b1e4ace3bc3d81755","peta/asia/jalur-1941.webp":"d3ccf0be0569edc95e6d92f4d407c4e7","peta/asia/jalur.webp":"edf5413c9ebf7c1a1ca37dd56ae2ac8f","peta/asia/lahan.webp":"40f0bd99c794b862d26b25ef1d67cce9","peta/asia/pantai.webp":"454dd0884cb3e63518671493741cb485","peta/asia/relief.webp":"c332381c28a8286115211a87b1e414d2","peta/asia/sel.dat":"72e4ea10ac911d6503cbc06e0886207f","peta/asteng/dunia.json":"5d69fc6477663a5bd698951f1dcc02ec","peta/asteng/jalur.webp":"1a4715bfcdcbf865e75191d180f4fca6","peta/asteng/lahan.webp":"9a579ce25c35824385b887eaf5c4c99f","peta/asteng/laut.webp":"ddf300ad805197ff79fd827dd3d902b2","peta/asteng/pantai.webp":"885f65e42617afa3708d245114431503","peta/asteng/relief.webp":"bb00387990d605060a4e3dde66395218","peta/asteng/sel.dat":"1266629cc65b511e5e82ba0d86e363f1","peta/asteng/tanah.webp":"80f76aca61ed3cf1841393ba380e48e4","peta/bola-darat.webp":"25508da968776a929ccaa54e829d5c56","peta/bola.webp":"2ab36fa72007473ac94b8e56630de85d","peta/dunia.json":"aa181a1c6d98a6ea21b7c817c1d2d352","peta/jalur.webp":"bc77b76023a7f06f1f2b2fa5759f6f6a","peta/lahan.webp":"8c245b195b24de1a2fab3b5ec364f42d","peta/pantai.webp":"0ca94fdbd595f56a808416febbff164b","peta/relief.webp":"1f504a1b08062a9430b8b2a9f123d838","peta/sel.dat":"1fd3162de69c64fc079284c75b9744c2","peta/surabaya/dunia.json":"b20e868e4df0f1084ef856fd40644eb4","peta/surabaya/jalur.webp":"602ee2bc4f8836b0c949ec5d66a3daca","peta/surabaya/kota.webp":"82b4cc6badf1e7dc95eec2b337e4deb7","peta/surabaya/lahan.webp":"3bfee2b8fbc4795e8f07858c5d3de357","peta/surabaya/pantai.webp":"309e078eff528a4c1a1e8010e7723ee0","peta/surabaya/relief.webp":"7b8b07a6aa257ffc59d28eff7c34d3d6","peta/surabaya/rupa.json":"4bbc03e396a03f365822445b639ee3f4","peta/surabaya/sel.dat":"82d8b2a8af98fcade91124a767c7a2c2"};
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

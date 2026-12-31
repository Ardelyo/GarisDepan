declare global { interface Window { gdGagal?: (jenis: 'muat' | 'lama') => void; gdJalan?: boolean; gdTua?: boolean } }
// Perang real-time adalah permainan utama; mode giliran hot-seat lama dimuat terpisah lewat #klasik.
const klasik = location.hash === '#klasik';
const bungkusAsli = location.protocol !== 'https:' || location.hostname === 'localhost'; // Android & Electron: aset sudah lokal
const pakaiSW = 'serviceWorker' in navigator && import.meta.env.PROD && !bungkusAsli;

/** Versi baru yang sudah lengkap terunduh dipasang di sini, sebelum satu pun berkas permainan dibaca, jadi kode dan peta selalu seversi. True: halaman sedang dimuat ulang. */
async function gantiVersi() {
  const w = navigator.serviceWorker.controller && (await navigator.serviceWorker.getRegistration())?.waiting; if (!w) return false;
  return new Promise<boolean>(selesai => {
    const batal = setTimeout(() => selesai(false), 2500); // worker lama tak kunjung lepas: main dulu dengan versi yang ada
    navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(batal); location.reload(); selesai(true); }, { once: true });
    const k = new MessageChannel(); k.port1.onmessage = e => { if (!e.data) { clearTimeout(batal); selesai(false); } }; w.postMessage('ganti', [k.port2]); // jawaban false: ada jendela lain yang masih bermain
  });
}

async function buka() {
  if (pakaiSW && await gantiVersi().catch(() => false)) return;
  const m = await (klasik ? import('./klasik') : import('./perang/masuk')); await m.mulai(); try { sessionStorage.removeItem('gd-coba'); } catch { /* penyimpanan ditutup */ }
}
window.gdJalan = true;
if (!window.gdTua) buka().catch(e => { console.error(e); window.gdGagal?.(e instanceof SyntaxError ? 'lama' : 'muat'); });
addEventListener('hashchange', () => location.reload());
// update() dipanggil sendiri: pemeriksaan bawaan peramban baru jalan setelah worker lama menganggur, sering kali sesudah permainan ditutup
if (pakaiSW) addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').then(r => r.update()).catch(() => undefined); });

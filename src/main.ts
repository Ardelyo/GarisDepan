// Perang real-time adalah permainan utama; mode giliran hot-seat lama dimuat terpisah lewat #klasik.
const klasik = location.hash === '#klasik';
void (klasik ? import('./klasik') : import('./perang/masuk')).then(m => m.mulai());
addEventListener('hashchange', () => location.reload());

const bungkusAsli = location.protocol !== 'https:' || location.hostname === 'localhost'; // Android & Electron: aset sudah lokal
if ('serviceWorker' in navigator && import.meta.env.PROD && !bungkusAsli) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });

import { tr } from '../bahasa/bahasa';
type Anak = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = '', isi: Anak[] | string = [], sifat: Record<string, string | ((e: Event) => void)> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (kelas) e.className = kelas;
  for (const [k, v] of Object.entries(sifat)) typeof v === 'function' ? e.addEventListener(k, v) : e.setAttribute(k, k === 'aria-label' || k === 'title' || k === 'placeholder' ? tr(v) : v);
  if (typeof isi === 'string') e.textContent = tr(isi); else for (const a of isi) if (a) e.append(typeof a === 'string' ? tr(a) : a); return e;
}
export const tombol = (kelas: string, isi: Anak[] | string, klik: () => void, label = '') => { const b = el('button', kelas, isi, { type: 'button', ...(label ? { 'aria-label': label } : {}) }); b.addEventListener('click', ev => { ev.stopPropagation(); klik(); }); return b; };
/** Ikon garis tunggal 24x24, digambar khusus supaya setebal garis pion. */
const I: Record<string, string> = {
  serang: '<path d="M4 20C5 12 9 8 15.5 7.2M12 3l8 3.6-5.6 6.6" />', tahan: '<path d="M3 15c4-5 14-5 18 0M6 12 4.6 8.6M10 10.6 9.4 7M14 10.6l.6-3.6M18 12l1.4-3.4"/>', udara: '<path d="M12 3v18M12 9 3 14v2l9-2 9 2v-2zM9 21l3-1.6L15 21"/>',
  pasukan: '<path d="M5 15a7 7 0 0 1 14 0zM3.5 15h17M8 19h8"/>', bintang: '<path d="M12 2.800l2.800 6 6.500.800-4.800 4.500 1.200 6.500L12 17.400l-5.700 3.200 1.200-6.500L2.700 9.600l6.500-.800z"/>', wajik: '<path d="M12 3.500 20.500 12 12 20.500 3.500 12z"/>', kunci: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', jeda: '<path d="M8 5v14M16 5v14"/>', main: '<path d="M8 5v14l11-7z" fill="currentColor"/>', tutup: '<path d="M6 6l12 12M18 6 6 18"/>', tambah: '<path d="M12 5v14M5 12h14"/>', kurang: '<path d="M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', orang: '<circle cx="12" cy="7" r="3.4"/><path d="M5 20c.6-5 3-7.4 7-7.4s6.400 2.400 7 7.400"/>', tank: '<path d="M3 14.500h18l-2.200 4H5.200zM7 14.500 8 10.500h7l1.200 4M15 12h7"/>', meriam: '<circle cx="8" cy="16.500" r="3.200"/><path d="M4 12.500 20 6M8 16.500 3 20"/>', industri: '<path d="M3 20V11l5 3v-3l5 3v-3l5 3V5h3v15z"/>', panah: '<path d="M9 5l7 7-7 7"/>', balik: '<path d="M20 12H5M11 5.500 4.500 12l6.500 6.500"/>',
};
export function ikon(n: string, u = 24): SVGSVGElement { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(u)); s.setAttribute('height', String(u)); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.1'); s.setAttribute('stroke-linecap', 'square'); s.setAttribute('stroke-linejoin', 'miter'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = I[n] ?? ''; return s; }
export const ribu = (n: number) => Math.round(n).toLocaleString('id-ID');
/** Jumlah orang yang dibulatkan: "4,02 juta", "297 ribu", "2,5 ribu". Di bawah seribu ditulis apa adanya, supaya nol tidak menjadi "0 ribu". */
export const juta = (n: number) => n >= 999500 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2, minimumFractionDigits: n < 1e7 ? 2 : 1 }) + ' juta' : n < 999.5 ? ribu(Math.max(0, n)) : (n < 9950 ? (n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : ribu(n / 1000)) + ' ribu';
const BL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggalPanjang = (d: Date) => `${d.getUTCDate()} ${BL[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export function getar(p: number | number[]) { try { if (localStorage.getItem('gd-getar') !== '0') navigator.vibrate?.(p); } catch { /* tidak didukung */ } }

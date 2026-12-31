/** Daftar front di atas peta: tulisan polos, paling banyak empat baris. Ketuk untuk terbang ke sana, ketuk lagi untuk kembali. Front yang mendadak genting di luar layar juga diberi tanda di tepi. */
import { tr, trNama } from '../bahasa/bahasa';
import type { Kamera } from '../render/kamera';
import { PantauFront, kataFront, type BarisFront } from '../sim/front';
import type { Sim } from '../sim/sim';
import { el, tombol } from './dasar';

const PANAH = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 .8 10.600 11 6 8.600 1.400 11z" fill="currentColor"/></svg>';
const panah = (kelas: string) => { const e = el('i', kelas); e.innerHTML = PANAH; return e; };
interface Baris { b: BarisFront; e: HTMLElement; panah: HTMLElement; nama: HTMLElement; kata: HTMLElement; putar: number; /** hari perang baris ini mulai tertulis */ lahir: number }
interface Tepi { x: number; y: number; e: HTMLElement; panah: HTMLElement; sampai: number; kunci: string }

export class DaftarFront {
  readonly el = el('div', 'front'); readonly tepi = el('div', 'tepi-front'); private pantau = new PantauFront(); private baris = new Map<number, Baris>(); private tanda: Tepi[] = []; private urut = ''; private lalu = new Map<number, number>(); private t = 0;
  /** tempat kamera sebelum terbang, dan baris yang sedang dilihat */ private asal: { id: number; x: number; y: number; z: number; ke: [number, number] } | null = null;
  constructor(private K: Kamera, private tenang: () => boolean, private terbang: (pulang: boolean) => void) { this.el.setAttribute('role', 'group'); this.el.setAttribute('aria-label', tr('Daftar front')); }
  get jumlah() { return this.baris.size; }
  /** @returns apakah susunannya berubah, jadi letak penghalang label perlu diukur lagi */
  segar(s: Sim): boolean {
    const maks = this.K.H < 700 ? 2 : this.K.W > this.K.H ? 3 : 4, layak = this.pantau.segar(s, 4).filter(b => b.keadaan !== 'terkepung' || s.U.some(u => s.apakahTerkepung(u) && !s.berlayar(u) && Math.hypot(u.x - b.x, u.y - b.y) < 330) /* konvoi di laut bukan kepungan */);
    // front jenderal cukup dua, supaya petanya tidak tertutup; yang sudah tertulis bertahan, tidak bergantian tiap beberapa jam
    const luar = layak.filter(b => !b.komando).sort((a, b) => +this.baris.has(b.id) - +this.baris.has(a.id)).slice(0, 2), F = layak.filter(b => b.komando || luar.includes(b)).slice(0, maks); // baris yang baru tertulis bertahan sedikitnya satu setengah hari, menggantikan calon yang belum tertulis
    for (const [id, q] of this.baris) if (s.hari - q.lahir < 1.5 && !F.some(b => b.id === id)) { const b = this.pantau.semua.find(z => z.id === id), k = F.reduce((a, z, i) => !this.baris.has(z.id) && !(z.komando && z.genting >= 2) ? i : a, -1); if (!b || F.length >= maks && k < 0) continue; if (F.length >= maks) F.splice(k, 1); F.push(b); }
    const ada = new Set(F.map(b => b.id)); let ubah = false;
    for (const [id, q] of this.baris) if (!ada.has(id)) { q.e.remove(); this.baris.delete(id); ubah = true; }
    for (const b of F) {
      let q = this.baris.get(b.id); if (!q) { const p = panah('arah'), n = el('b'), k = el('span'), e = tombol('', [n, k, p], () => this.ketuk(b.id)); q = { b, e, panah: p, nama: n, kata: k, putar: 0, lahir: s.hari }; this.baris.set(b.id, q); ubah = true; } q.b = b;
      const balik = this.asal?.id === b.id, kata = balik ? 'kembali' : kataFront(b); if (q.nama.textContent !== trNama(b.nama)) { q.nama.textContent = trNama(b.nama); ubah = true; } if (q.kata.textContent !== tr(kata)) { q.kata.textContent = tr(kata); ubah = true; }
      const gawat = (z: number) => b.komando && z >= 2 && (b.lawan || b.keadaan !== 'mendarat'); /* merah hanya untuk urusan pemain; front jenderal cukup tertulis */ q.e.classList.toggle('genting', gawat(b.genting)); q.e.classList.toggle('jauh', !b.komando); q.e.classList.toggle('balik', balik); q.e.setAttribute('aria-label', tr(balik ? `${b.nama}, kembali ke tempat semula` : `${b.nama}, ${kataFront(b)}`));
      // tanda tepi hanya untuk yang baru saja menjadi genting, bukan yang sudah genting sejak tadi
      const dulu = this.lalu.get(b.id); if (dulu !== undefined && gawat(b.genting) && dulu < 2) this.tandai(b.nama, b.x, b.y, `f${b.id}`);
    }
    for (const b of this.pantau.semua) this.lalu.set(b.id, b.genting);
    const u = F.map(b => b.id).join(); if (u !== this.urut) { this.susun(F.map(b => this.baris.get(b.id)!)); this.urut = u; ubah = true; } return ubah;
  }
  /** baris yang bertukar tempat bergeser, tidak melompat */
  private susun(L: Baris[]) { const a = new Map(L.map(q => [q, q.e.isConnected ? q.e.offsetTop : -1])); this.el.append(...L.map(q => q.e)); if (this.tenang()) return; for (const q of L) { const d = a.get(q)! < 0 ? 0 : a.get(q)! - q.e.offsetTop; if (d) q.e.animate?.([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.7,.3,1)' }); else if (a.get(q)! < 0) q.e.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); } }
  private ketuk(id: number) {
    const q = this.baris.get(id); if (!q) return; const K = this.K; if (this.asal?.id === id) { const a = this.asal; this.asal = null; K.terbang(a.x, a.y, a.z, .7); this.terbang(true); return; }
    this.pergi(q.b.x, q.b.y, Math.max(120, q.b.r), id); this.terbang(false);
  }
  /** terbang sambil mengingat tempat semula; berpindah dari front ke front tetap kembali ke tempat yang pertama */
  private pergi(x: number, y: number, r: number, id: number) { const K = this.K, [a, k, b, l] = K.tepi, z = Math.max(.34, Math.min(1.5, Math.min(K.W - k - l, K.H - a - b) * .5 / r)); this.asal = { id, x: this.asal?.x ?? K.x - (k - l) / 2 / K.z, y: this.asal?.y ?? K.y - (b - a) / 2 / K.z, z: this.asal?.z ?? K.z, ke: [x, y] }; K.terbang(x, y, z, .8); }
  /** kejadian di luar layar: anak panah dan namanya di tepi, beberapa detik saja. @returns false bila tempatnya sudah terlihat */
  tandai(teks: string, x: number, y: number, kunci = teks): boolean {
    const [px, py] = this.K.kePx(x, y); const [a, k, b, l] = this.K.tepi; if (px > l + 20 && py > Math.max(90, a) && px < this.K.W - k - 20 && py < this.K.H - Math.max(130, b)) return false; const ada = this.tanda.find(q => q.kunci === kunci); if (ada) { ada.sampai = this.t + 8; return true; }
    const p = panah('arah'), e = tombol('', [p, el('span', '', teks)], () => { const b = [...this.baris.values()].find(q => `f${q.b.id}` === kunci); if (b) this.ketuk(b.b.id); else this.K.terbang(x, y, Math.max(this.K.z, .5)); this.buang(q); }); const q: Tepi = { x, y, e, panah: p, sampai: this.t + 8, kunci }; this.tepi.append(e); this.tanda.push(q); if (this.tanda.length > 2) this.buang(this.tanda[0]); return true;
  }
  private buang(q: Tepi) { this.tanda = this.tanda.filter(z => z !== q); q.e.classList.add('pergi'); setTimeout(() => q.e.remove(), 400); }
  /** tiap bingkai: arah anak panah mengikuti kamera */
  ikut(dt: number) {
    const K = this.K, cx = K.W / 2, cy = K.H / 2; this.t += dt;
    if (this.asal && !K.terbangkah) { const [x, y] = K.kePx(...this.asal.ke); if (Math.abs(x - cx) > K.W * 1.6 || Math.abs(y - cy) > K.H * 1.6) this.asal = null; }
    for (const q of this.baris.values()) { const [x, y] = K.kePx(q.b.x, q.b.y), luar = this.asal?.id !== q.b.id && (x < 6 || y < 6 || x > K.W - 6 || y > K.H - 6); q.panah.style.opacity = luar ? '1' : '0'; if (luar) { let d = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 - q.putar; d -= 360 * Math.round(d / 360); if (Math.abs(d) > .5) { q.putar += d; q.panah.style.transform = `rotate(${q.putar.toFixed(1)}deg)`; } } }
    if (!this.tanda.length) return; const luas = K.W > K.H, kiri = this.el.offsetParent ? (this.el.parentElement?.offsetTop ?? 0) + this.el.offsetTop + this.el.offsetHeight + 8 : 90; let i = 0;
    for (const q of [...this.tanda]) {
      const [x, y] = K.kePx(q.x, q.y); if (this.t > q.sampai || x > 40 && y > 100 && x < K.W - 40 && y < K.H - 140) { this.buang(q); continue; }
      const w = q.e.offsetWidth, h = q.e.offsetHeight, a = Math.atan2(y - cy, x - cx), kn = Math.cos(a) > 0, r = Math.min(Math.abs((K.W / 2 - 8) / (Math.cos(a) || 1e-6)), Math.abs((K.H / 2 - 8) / (Math.sin(a) || 1e-6))), ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
      const px = Math.max(10, Math.min(K.W - w - 10, kn ? ex - w : ex)), atas = px < 260 ? kiri : 74, py = Math.max(atas, Math.min(K.H - h - (luas ? 90 : 176), ey - h / 2)) + i++ * (h + 4); q.e.classList.toggle('kanan', kn); q.e.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`; q.panah.style.transform = `rotate(${(a * 180 / Math.PI + 90).toFixed(1)}deg)`;
    }
  }
}

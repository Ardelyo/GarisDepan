/** Memilih misi dan perang bebas langsung di bola dunia: titik di tempat aslinya, dan tulisannya di bawah bola. */
import { tr } from '../bahasa/bahasa';
import { bintang, jumlahBintang, kunciMisi } from '../kemajuan';
import type { Bola } from '../render/bola';
import { MISI, operasiMisi } from '../sim/daftar-misi';
import type { Misi } from '../sim/misi';
import { TEATER, cariSkenario, idN, namaZaman, type IdTeater, type Skenario } from '../sim/negara';
import { el, ikon, tanggalPanjang, tombol } from './dasar';
import { FOKUS, TENTANG } from './teater';

export type Ragam = 'misi' | 'bebas';
export interface AksiBola { tutup(): void; klik(): void; mulai(m: Misi): HTMLElement; perang(k: Skenario): void; pindah(r: Ragam, id: string): void }
interface Titik { id: string; nama: string; lon: number; lat: number; b: HTMLButtonElement; angka: HTMLElement; x: number; y: number; z: number; kawan: Titik[]; /** yang terakhir ditulis ke elemennya */ letak?: string; lihat?: string }
const DERAJAT = Math.PI / 180, RAPAT = 40;
const nomor = Object.values(TEATER).map(t => t!.id);

export class LayarBola {
  readonly el: HTMLElement; private titik: Titik[] = []; private lapis = el('div', 'titik-bola'); private bawah = el('div', 'perang-bawah'); private atas = el('div', 'perang-atas');
  constructor(private bola: Bola | null, private a: AksiBola, public ragam: Ragam, public pilih: string) { this.el = el('div', '', [this.lapis, this.atas, this.bawah]); this.el.classList.add('menu', 'perang', 'dunia'); if (!bola) this.el.classList.add('polos'); if (bola) { bola.teruskan(this.lapis); bola.ringkas = true; bola.dekati(1); } this.bangun(true); }
  private daftar() { return this.ragam === 'misi' ? MISI.map(m => ({ id: m.id, nama: m.judul, lon: m.di[0], lat: m.di[1] })) : nomor.map(t => ({ id: t as string, nama: TEATER[t]!.nama, lon: FOKUS[t].lon / DERAJAT, lat: FOKUS[t].lat / DERAJAT })); }
  private bangun(awal = false) {
    const d = this.daftar(); if (!d.some(q => q.id === this.pilih)) this.pilih = d[0].id; this.el.dataset.ragam = this.ragam;
    const r = (k: Ragam, t: string) => { const b = tombol('', t, () => { if (this.ragam === k) return; this.a.klik(); this.ragam = k; this.pilih = ''; this.bola?.dekati(1); this.bangun(); }); b.setAttribute('aria-pressed', String(this.ragam === k)); return b; }, g = el('div', 'ragam', [r('misi', 'Misi'), r('bebas', 'Perang bebas')]); g.setAttribute('role', 'group');
    this.atas.replaceChildren(tombol('balik', [ikon('balik', 26)], () => this.a.tutup(), 'Kembali ke menu'), g);
    this.titik = d.map(q => { const angka = el('em'), t: Titik = { ...q, angka, x: 0, y: 0, z: -1, kawan: [], b: tombol('', [], () => this.ketuk(t)) }; return t; }); this.lapis.replaceChildren(...(this.bola ? this.titik.map(t => t.b) : [])); this.ke(this.pilih, awal);
  }
  /** titik yang menyatu: ketukan pertama membuka misi berikutnya yang belum selesai, ketukan sesudahnya berganti satu per satu */
  private ketuk(t: Titik) {
    if (this.bola && this.bola.jauh > 14) { this.bola.jauh = 0; return; } // jarinya memutar bola, kebetulan mulai di atas titik
    const g = [t, ...t.kawan].sort((a, b) => this.titik.indexOf(a) - this.titik.indexOf(b)), i = g.findIndex(q => q.id === this.pilih); this.a.klik();
    if (g.length > 1 && this.bola && this.bola.dekat < 2.4 && i < 0) this.bola.dekati(2.4); this.ke((i >= 0 ? g[(i + 1) % g.length] : (this.ragam === 'misi' && g.find(q => !kunciMisi(q.id) && !bintang(q.id)[0])) || g[0]).id);
  }
  private geser(n: number) { const l = this.titik; this.a.klik(); this.ke(l[(l.findIndex(q => q.id === this.pilih) + n + l.length) % l.length].id); }
  ke(id: string, awal = false) {
    this.pilih = id; this.aBatas = 0; const t = this.titik.find(q => q.id === id)!; if (this.ragam === 'misi') { if (this.bola && this.bola.dekat < 1.5) this.bola.dekati(awal ? 1.3 : 1.5); this.bola?.ke({ lat: t.lat * DERAJAT, lon: t.lon * DERAJAT, r: .05, kam: t.lat * DERAJAT }); } else this.bola?.ke(FOKUS[id as IdTeater]);
    for (const q of this.titik) { const m = this.ragam === 'misi', n = m ? jumlahBintang(q.id) : 0, k = m && !!kunciMisi(q.id); q.b.className = m ? k ? 'kunci' : n ? 'selesai' : 'terbuka' : 'medan'; q.b.setAttribute('aria-pressed', String(q.id === id)); q.b.replaceChildren(ikon(m ? k ? 'kunci' : n ? 'bintang' : 'wajik' : 'wajik', 24), q.angka); q.b.dataset.n = String(n); }
    this.bawah.replaceChildren(...(this.ragam === 'misi' ? this.isiMisi(MISI.find(m => m.id === id)!) : this.isiMedan(id as IdTeater))); this.bawah.scrollTop = 0; this.a.pindah(this.ragam, id);
  }
  private baris(judul: string, ket: string) { return el('div', 'misi-baris', [tombol('kiri', [ikon('panah', 22)], () => this.geser(-1), 'Sebelumnya'), el('div', '', [el('span', '', judul), ket && el('i', '', ket)]), tombol('', [ikon('panah', 22)], () => this.geser(1), 'Berikutnya')]); }
  private isiMisi(m: Misi): HTMLElement[] {
    const o = operasiMisi(m.id), k = cariSkenario(m.sk)!, B = bintang(m.id), kunci = kunciMisi(m.id), tgl = new Date(k.mulai), jalan = kunci ? null : this.a.mulai(m);
    return [this.baris(o.nama, `${o.misi.indexOf(m) + 1} / ${o.misi.length}`), el('h2', '', m.judul), el('p', 'misi-siapa', [el('span', '', namaNegara(k, m.negara, tgl)), ', ', el('span', '', tanggalPanjang(tgl))]), el('p', 'misi-teks', m.teks), daftarTujuan(m, B), kunci ? el('p', 'misi-kunci', [ikon('kunci', 20), el('span', '', [el('span', '', 'Menangkan dulu misi ini:'), ' ', el('b', '', kunci.judul)])]) : jalan!];
  }
  private isiMedan(id: IdTeater): HTMLElement[] { const t = TEATER[id]!; return [this.baris(t.nama, ''), el('div', 'daftar-perang', t.skenario.map(k => tombol('sk-perang', [el('div', '', [el('b', '', k.judul), el('i', '', tanggalPanjang(new Date(k.mulai))), el('span', '', TENTANG[k.id] ?? k.sub)]), ikon('panah')], () => this.a.perang(k))))]; }
  /** batas bawah titik; dibaca dari tata letak beberapa kali sedetik saja, karena membacanya di tiap gambar memaksa peramban menghitung ulang */ private batas = 1e9; private aBatas = 0;
  /** tiap gambar: titik mengikuti putaran bola, dan yang berdekatan menyatu menjadi satu titik berangka */
  segar() {
    const B = this.bola; if (!B?.siap) return; if (this.aBatas-- <= 0) { this.aBatas = 20; this.batas = this.el.clientWidth > this.el.clientHeight ? 1e9 : this.bawah.offsetTop - 14; } const batas = this.batas; for (const t of this.titik) { const p = B.kePx(t.lon, t.lat); t.x = p.x; t.y = p.y; t.z = p.z; t.kawan = []; }
    const urut = [...this.titik].sort((a, b) => +(b.id === this.pilih) - +(a.id === this.pilih)), muka: Titik[] = [];
    for (const t of urut) { const tampak = t.z > .1 && t.y < batas && t.y > 50, g = tampak ? muka.find(q => Math.hypot(q.x - t.x, q.y - t.y) < RAPAT) : undefined; if (g) g.kawan.push(t); else if (tampak) muka.push(t); const v = tampak && !g ? 'visible' : 'hidden'; if (t.lihat !== v) t.b.style.visibility = t.lihat = v; }
    for (const t of muka) { const p = `translate(${(t.x - 22).toFixed(1)}px, ${(t.y - 22).toFixed(1)}px)`; if (t.letak !== p) t.b.style.transform = t.letak = p; const n = t.kawan.length + 1, teks = n > 1 ? String(n) : ''; if (t.angka.textContent !== teks) t.angka.textContent = teks; const l = n > 1 ? tr(`${n} misi di sini`) : [tr(t.nama), this.ragam === 'misi' && tr(kunciMisi(t.id) ? 'terkunci' : jumlahBintang(t.id) ? `${jumlahBintang(t.id)} bintang` : 'belum selesai')].filter(Boolean).join(', '); if (t.b.getAttribute('aria-label') !== l) t.b.setAttribute('aria-label', l); }
  }
}
/** Nama negara sebuah teater yang petanya mungkin belum terpasang. */
function namaNegara(k: Skenario, kode: string, tgl: Date) { const i = TEATER[k.teater]!.negara.findIndex(n => n.kode === kode); return namaZaman(k, i >= 0 ? i : idN(kode), tgl) ?? kode; }
/** Tiga tujuan dengan bintangnya; `baru` = bintang yang baru saja didapat */
export function daftarTujuan(m: Misi, B: boolean[], baru: boolean[] = []): HTMLElement { return el('ul', 'tujuan-misi', m.tujuan.map((g, i) => { const l = el('li', `${B[i] ? 'dapat' : ''}${baru[i] ? ' baru' : ''}`, [ikon('bintang', 20), el('span', '', g.teks)]); if (B[i]) l.append(el('span', 'sr', 'tercapai')); return l; })); }

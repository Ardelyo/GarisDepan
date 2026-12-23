/** Pengendali permainan: menu -> pilih negara -> perang real-time dengan jeda. */
import { Audio } from '../audio/audio';
import { catmullRom, simplify } from '../core/geom';
import { muatDunia, type Dunia } from './sim/dunia';
import { NEGARA, SKENARIO, idN, type Skenario } from './sim/negara';
import { jalurLaut, pikirNPC } from './sim/npc';
import { hapusSimpanan, lihatSimpanan, muat, simpan, type Berkas } from './sim/simpan';
import { ISI, Sim, type Kejadian, type Korps, type Operasi, type Tipe } from './sim/sim';
import { Bola } from './render/bola';
import { Kamera } from './render/kamera';
import { Lapis, bentukNegara, type Sketsa } from './render/lapis';
import { PetaGL, type Tema } from './render/peta';
import { lukisPion } from './render/pion';
import { el, getar, ikon, juta, ribu, tanggalPanjang, tombol } from './ui/dasar';

type Alat = 'geser' | 'serang' | 'tahan' | 'udara';
type P2 = [number, number];
const LAJU = [0, .62, 1.35, 3];
const KISAH: Record<string, string> = {
  SU: 'Tahan pukulan pertama, tukar ruang dengan waktu, lalu balas. Cadangan orangmu paling besar.', DE: 'Pasukan terbaik di peta, tetapi lawannya di segala arah. Tembus dan kepung sebelum musim dingin.', UK: 'Aman di balik laut dan armada terkuat. Pilih sendiri di pantai mana perang dibuka.', FI: 'Negara kecil dengan prajurit tangguh. Hutan dan danau adalah sekutumu.', RO: 'Sisi selatan front bergantung padamu. Odessa hanya sejauh satu serangan.', IT: 'Pegang Laut Tengah, dan jangan biarkan Libya terputus.', FR: 'Garis perbatasan rapat dan tentara besar. Serang sekarang atau tunggu mereka datang.', PL: 'Dikepung dari tiga sisi sejak hari pertama. Bertahan selama mungkin.', TR: 'Netral dan menguasai selat. Kamu yang menentukan kapan masuk perang.', ES: 'Netral, jauh dari front, dan bebas memilih lawan.',
};
const simp = { get: (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* mode privat */ } } };

export class Permainan {
  akar: HTMLElement; D!: Dunia; peta!: PetaGL; lapis!: Lapis; K!: Kamera; sim: Sim | null = null; bola: Bola | null = null; audio = new Audio();
  laju = 1; jeda = false; alat: Alat = 'geser'; tema: Tema = +simp.get('gd-tema', '0') as Tema; t = 0; lambat = 1; private rencana = 0; private kilat = new Float32Array(64); private skala = 1; private rerata = 16; private aWarna = 0; private aHud = 0; private mode: 'muat' | 'menu' | 'pilih' | 'main' | 'akhir' = 'muat'; private aSimpan = 0;
  private ui!: HTMLElement; private hud: Record<string, HTMLElement> = {}; private kartu: HTMLElement | null = null; private kartuIsi: { jenis: string; id: number; segar: () => void } | null = null; private pilihNat = 0; private latih = 0; private antreKabar: HTMLElement[] = [];
  private tampilNum = { a: 0, b: 0 }; private salinan: { milik: Uint8Array } | null = null; private rebutan = 0; private akhirNanti = 0;

  constructor(akar: HTMLElement) { this.akar = akar; akar.classList.add('gd'); this.audio.setMuted(simp.get('gd-suara', '1') === '0'); }

  async jalan() {
    const u = el('u'), layar = el('div', 'muat', [el('b', '', 'Garis\nDepan'), el('i', '', [u]), el('span', '', 'Membuka lembar peta')]); layar.querySelector('b')!.style.whiteSpace = 'pre'; this.akar.append(layar); const maju = (n: number) => { u.style.width = `${Math.round(n * 100)}%`; };
    try {
      const cg = el('canvas', 'peta'), cl = el('canvas', 'lapis'); this.ui = el('div', 'hud'); this.D = await muatDunia(import.meta.env.BASE_URL); maju(.35);
      this.K = new Kamera(this.D.km[0], this.D.km[1]); this.peta = new PetaGL(cg, this.D, import.meta.env.BASE_URL); this.lapis = new Lapis(cl, this.K); await this.peta.muat(n => maju(.35 + n * .65)); this.peta.padaPulih = () => { if (this.sim) this.peta.unggah(this.sim.M, this.sim.hari, true); };
      this.akar.prepend(cg, cl, this.ui); this.pasangInput(cl);
    } catch (e) {
      layar.replaceChildren(el('b', '', 'Peta gagal dibuka'), el('p', '', String((e as Error)?.message ?? e).includes('WebGL2') ? 'Perangkat ini tidak menyediakan WebGL2. Perbarui Android System WebView atau Chrome, lalu buka lagi.' : 'Berkas peta tidak terbaca. Tutup lalu buka lagi permainannya.')); console.error(e); return;
    }
    addEventListener('resize', () => this.ukur()); this.ukur(); layar.remove(); await this.bukaMenu(); let l = performance.now();
    const f = (n: number) => { const dt = Math.min(.1, (n - l) / 1000); l = n; try { this.bingkai(dt); } catch (e) { console.error(e); } requestAnimationFrame(f); }; requestAnimationFrame(f);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.simpanKini(); if (this.mode === 'main') this.setJeda(true); } }); addEventListener('pagehide', () => this.simpanKini());
    addEventListener('keydown', e => this.tombolKeyboard(e)); addEventListener('pointerdown', () => this.audio.unlock(), { once: true });
  }
  private ukur() {
    const W = this.akar.clientWidth, H = this.akar.clientHeight, d = devicePixelRatio || 1; this.K.ukur(W, H, d); const luas = W > H;
    this.K.tepi = luas ? [20, 20, 20, 20] : [90, 10, 140, 10]; if (this.mode === 'pilih') this.bingkaiPilih(0);
  }

  // ------------------------------------------------------------ bingkai
  private bingkai(dt: number) {
    this.t += dt; if (this.mode === 'menu' || this.bola) { this.bola?.gambar(dt, this.t); if (this.mode === 'menu') return; }
    const s = this.sim; if (!s) return; this.K.langkah(dt);
    if (this.mode === 'main') {
      const mau = this.lapis.sketsa || this.alat === 'udara' ? .14 : 1; this.lambat += (mau - this.lambat) * (1 - Math.exp(-dt * 9)); this.rencana += ((this.lapis.sketsa || this.alat === 'serang' || this.alat === 'tahan' ? 1 : 0) - this.rencana) * (1 - Math.exp(-dt * 8));
      if (!this.jeda) { let h = Math.min(.24, dt * LAJU[this.laju] * this.lambat); while (h > 1e-5) { const q = Math.min(.05, h); s.langkah(q); h -= q; } }
      this.kejadian(s); this.api(s, dt); if ((this.aHud += dt) > .2) { this.aHud = 0; this.segarHud(); } if ((this.aSimpan += dt) > 45) { this.aSimpan = 0; this.simpanKini(); }
      if (this.akhirNanti && (this.akhirNanti -= dt) <= 0) { this.akhirNanti = 0; this.layarAkhir(); }
    }
    for (let i = 0; i < 64; i++) this.kilat[i] = Math.max(0, this.kilat[i] - dt * 2.6);
    if ((this.aWarna -= dt) <= 0 || this.kilat.some(v => v > 0)) { this.aWarna = .4; const p = this.mode === 'pilih' ? this.pilihNat : s.pemain; this.peta.setWarna(n => p > 0 ? (s.kawan(n, p) ? 0 : s.musuh(n, p) ? 2 : 1) : 1, this.kilat, s.perang); }
    this.peta.unggah(s.M, s.hari); const D = this.lapis.D; this.lapis.tema = this.tema; this.ui.classList.toggle('terang', this.tema === 1 && this.mode === 'main');
    this.peta.gambar(this.K, { tema: this.tema, dingin: s.musim(), rencana: this.rencana, pilih: this.mode === 'pilih' ? this.pilihNat : 0, tebal: Math.max(1.9, Math.min(6.4, D * .15)), t: this.t, dalam: 0 }, this.resolusi());
    this.lapis.gambar(s, dt, Math.min(2.5, devicePixelRatio || 1) * Math.max(.75, this.skala)); this.adaptif(dt);
  }
  private resolusi() { return Math.min(2, devicePixelRatio || 1) * this.skala; }
  /** turunkan resolusi peta bila perangkat tidak sanggup, naikkan lagi bila longgar */
  private adaptif(dt: number) { this.rerata += (dt * 1000 - this.rerata) * .04; if (this.rerata > 25 && this.skala > .5) { this.skala = Math.max(.5, this.skala - .1); this.rerata = 18; } else if (this.rerata < 17.2 && this.skala < 1 && Math.random() < .002) this.skala = Math.min(1, this.skala + .1); this.lapis.efek.hemat = this.skala; }

  private api(s: Sim, dt: number) {
    if (this.jeda) return; const a = s.api; const n = a.length / 3; if (!n) { this.audio.setIntensity(0); return; } const D = this.lapis.D; let k = 0;
    for (let i = 0; i < n && k < 3; i++) { const x = a[i * 3], y = a[i * 3 + 1], e = a[i * 3 + 2]; const [px, py] = this.K.kePx(x, y); const lihat = px > 0 && py > 0 && px < this.K.W && py < this.K.H; if (Math.random() > (lihat ? .5 : 0) * Math.min(1, 14 / n) * dt * 26) continue; k++; const jx = x + (Math.random() - .5) * 34, jy = y + (Math.random() - .5) * 34; if (Math.random() < .68 || D < 9) this.lapis.efek.artileri(jx, jy); else { this.lapis.efek.ledak(jx, jy, .55 + .5 * e); if (Math.random() < .5) this.audio.boom(.12 + .3 * e * Math.min(1, D / 30)); } }
    a.length = 0; this.audio.setIntensity(Math.min(1, n / 30));
  }

  // ------------------------------------------------------------ kejadian
  private kejadian(s: Sim) {
    if (!s.kej.length) return; const p = s.pemain, kej = s.kej.splice(0);
    for (const e of kej) {
      switch (e.t) {
        case 'kota': { const k = s.D.kota[e.kota]; const kami = s.kawan(e.ke, p), lawan = s.kawan(e.dari, p); if (e.ke === p) this.rebutan++; if (!kami && !lawan) break; if (k.p > 350 || s.N.some(n => n.ibu === e.kota)) { this.kabar(kami ? `${k.n} direbut` : `${k.n} jatuh`, e.x, e.y, !kami); this.lapis.efek.letus(e.x, e.y, kami ? `${k.n} direbut` : `${k.n} jatuh`, kami ? '#fff' : '#ffc0b2'); if (kami) { this.audio.sting('capture'); getar(18); } } break; }
        case 'kepung': { const kami = s.kawan(e.nat, p); if (e.jiwa < 30000 || (!kami && !s.musuh(e.nat, p))) break; this.lapis.efek.letus(e.x, e.y, `${ribu(e.jiwa)} terkepung`, kami ? '#ffc0b2' : '#fff'); this.kabar(kami ? `${juta(e.jiwa)} pasukan ${NEGARA[e.nat].sifat} terkepung` : `${juta(e.jiwa)} musuh terkepung`, e.x, e.y, kami); this.audio.sting('moment'); getar([20, 40, 20]); break; }
        case 'tawan': { this.lapis.efek.letus(e.x, e.y, `${ribu(e.jiwa)} ditawan`, s.kawan(e.nat, p) ? '#ffc0b2' : '#fff', false, 2); break; }
        case 'hancur': this.lapis.efek.ledak(e.x, e.y, 1.3); break;
        case 'perang': this.kabar(`${NEGARA[e.a].nama} menyatakan perang pada ${NEGARA[e.b].nama}`, 0, 0, e.b === p); this.aWarna = 0; break;
        case 'runtuh': { this.kilat[e.nat] = 1; this.kabar(`${NEGARA[e.nat].nama} menyerah`, 0, 0, s.kawan(e.nat, p)); const n = s.N[e.nat]; if (n.ibu >= 0) { const k = s.D.kota[n.ibu]; this.lapis.efek.letus(k.x, k.y, `${NEGARA[e.nat].nama} menyerah`, '#fff', true, 4); } this.audio.sting('moment'); break; }
        case 'selesai': if (e.nat === p) this.kabar(e.kota ? `Serangan ke ${e.kota} tuntas` : 'Serangan mencapai tujuan', 0, 0, false); break;
        case 'mandek': if (e.nat === p) { const o = s.O.find(q => q.id === e.op); this.kabar(o?.kota ? `Serangan ke ${o.kota} tertahan` : 'Serangan tertahan', o?.ux ?? 0, o?.uy ?? 0, true); } break;
        case 'mendarat': if (s.kawan(e.nat, p) || s.musuh(e.nat, p)) { this.lapis.efek.letus(e.x, e.y, `${NEGARA[e.nat].nama} mendarat`); this.kabar(`${NEGARA[e.nat].nama} mendarat di pantai`, e.x, e.y, s.musuh(e.nat, p)); } break;
        case 'udara': { const u = s.terdekat(e.nat, e.x, e.y, 900)[0]; this.lapis.efek.serbu(u?.x ?? e.x - 300, u?.y ?? e.y - 200, e.x, e.y, NEGARA[e.nat].aksen); if (e.nat === p) this.audio.plane(); break; }
        case 'lapor': if (e.nat === p) this.kabar(e.teks, 0, 0, false); break;
        case 'akhir': this.akhirNanti = 2.4; this.hasil = e.menang; break;
        case 'operasi': break;
      }
    }
    // korps yang lenyap memudar, tidak berkedip hilang
    for (const [i, u] of this.lama) if (!s.uMap.has(i)) this.lapis.catatHilang(u); this.lama = new Map(s.U.map(u => [u.id, u]));
  }
  private lama = new Map<number, Korps>(); private hasil = false;
  private kabar(t: string, x: number, y: number, genting: boolean) {
    const w = this.hud.kabar; if (!w) return; if (this.antreKabar.some(b => b.textContent === t && !b.classList.contains('lama'))) return; const b = tombol(genting ? 'genting' : '', t, () => { if (x) this.K.terbang(x, y, Math.max(this.K.z, .9)); }); w.prepend(b); this.antreKabar.unshift(b); for (const l of this.antreKabar.splice(this.K.W > this.K.H && this.K.H < 460 ? 2 : 3)) l.remove(); setTimeout(() => { b.classList.add('lama'); setTimeout(() => { b.remove(); this.antreKabar = this.antreKabar.filter(q => q !== b); }, 550); }, 6500);
  }

  // ------------------------------------------------------------ menu
  async bukaMenu() {
    this.mode = 'menu'; this.ui.replaceChildren(); this.sim = null; const cv = el('canvas', 'bola'); this.akar.insertBefore(cv, this.ui); try { this.bola = new Bola(cv, import.meta.env.BASE_URL); } catch { cv.remove(); }
    const f = await lihatSimpanan(); const m = el('div', 'menu'); const j = el('h1', 'judul', 'Garis\nDepan'); j.style.whiteSpace = 'pre'; m.append(j);
    const baru = tombol('utama', [el('span', '', f ? 'Perang baru' : 'Mulai perang'), ikon('panah')], () => this.bukaPilih()); const b = el('div', 'menu-bawah');
    if (f) b.append(tombol('utama', [el('span', '', 'Lanjutkan'), el('small', '', `${NEGARA[f.pemain].nama}\n${tanggalPanjang(new Date(f.tanggal))}`)], () => void this.lanjut(f)), tombol('tautan', 'Mulai perang baru', () => this.bukaPilih())); else b.append(el('p', '', 'Tarik panah di peta. Pasukanmu yang menembus garisnya.'), baru);
    b.append(el('div', 'menu-baris', [tombol('tautan', 'Mode giliran 2–8 pemain', () => { location.hash = '#klasik'; })])); if (f) b.querySelector('small')!.style.whiteSpace = 'pre'; m.append(b); this.ui.append(m);
  }
  private masukPeta() { const m = this.ui.querySelector('.menu'); m?.classList.add('pergi'); setTimeout(() => m?.remove(), 460); if (this.bola) { this.bola.masuk = .001; const b = this.bola; setTimeout(() => { b.buang(); if (this.bola === b) this.bola = null; }, 1050); } this.audio.unlock(); }
  private async lanjut(f: Berkas) { try { const s = await muat(this.D, f); this.masukPeta(); this.masukPerang(s); } catch (e) { console.error(e); await hapusSimpanan(); this.bukaPilih(); } }

  // ------------------------------------------------------------ pilih negara
  private skPilih: Skenario = SKENARIO[0]; private sulit = +simp.get('gd-sulit', '1');
  private bukaPilih() { this.masukPeta(); this.mode = 'pilih'; this.pasangSk(this.skPilih, true); }
  private pasangSk(k: Skenario, awal = false) { this.skPilih = k; this.sim = new Sim(this.D, k, 1 + Math.floor(Math.random() * 1e6)); this.sim.pemain = -1; this.lapis.reset(); this.lapis.semuaPion = true; this.lapis.pilih = []; this.peta.unggah(this.sim.M, 0, true); this.pilihNat = idN(k.main[0]); this.aWarna = 0; this.bingkaiPilih(awal ? 1.2 : .7); this.lukisPilih(); }
  private bingkaiPilih(d: number) {
    const s = this.sim; if (!s) return; const luas = this.K.W > this.K.H; const p = this.ui.querySelector('.pilih-bawah') as HTMLElement | null; this.K.tepi = luas ? [40, p?.offsetWidth ?? 390, 10, 10] : [80, 0, p?.offsetHeight ?? 380, 0]; const n = s.N[this.pilihNat]; const k = n.ibu >= 0 ? s.D.kota[n.ibu] : { x: 2700, y: 1900 }; const L = Math.sqrt(s.M.luas[n.id]) * 10; const lebar = Math.max(900, Math.min(2300, L * 1.5)); let x = k.x, y = k.y; if (n.id === idN('SU')) { x -= 420; y += 120; }
    this.K.terbang(x, y, Math.max(this.K.zMin, (Math.min(this.K.W - this.K.tepi[1], this.K.H - this.K.tepi[2])) / lebar), Math.max(.01, d));
  }
  private pionCanvas(nat: number, tipe: Tipe, u: number, no = '1', r = .30): HTMLCanvasElement { const d = 3, c = el('canvas'); c.width = c.height = u * d; const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, u * d / 2, u * d / 2); const g = () => { x.clearRect(-u, -u, u * 2, u * 2); lukisPion(x, u * r, nat, bentukNegara(this.sim!, nat), tipe, no, { tanda: no ? undefined : '' }); }; g(); void document.fonts?.ready.then(() => { if (this.sim) g(); }); return c; }
  private lukisPilih() {
    const s = this.sim!, k = this.skPilih, n = this.pilihNat, M = NEGARA[n]; this.ui.querySelector('.pilih')?.remove();
    const atas = el('div', 'pilih-atas', SKENARIO.map(q => { const b = tombol('sk', q.judul, () => { if (q !== this.skPilih) this.pasangSk(q); }); b.setAttribute('aria-pressed', String(q === k)); return b; }));
    const daftar = [...k.main, ...(k.main.includes(M.kode) ? [] : [M.kode])]; const j = el('div', 'jajar', daftar.map(q => { const b = tombol('', [this.pionCanvas(idN(q), 'inf', 42, '', .36), el('span', '', NEGARA[idN(q)].nama)], () => { this.pilihNat = idN(q); this.aWarna = 0; this.lukisPilih(); this.bingkaiPilih(.8); }); b.setAttribute('aria-pressed', String(idN(q) === n)); return b; }));
    const jml = (f: (u: Korps) => number, kita: boolean) => s.U.reduce((a, u) => a + ((kita ? s.kawan(u.nat, n) : s.musuh(u.nat, n)) ? f(u) : 0), 0); const im = el('div', 'imbang'); const adaPerang = s.N.some(q => s.musuh(n, q.id));
    const br = (a: number, b: number, t: string) => { const m = Math.max(a, b, 1); const i1 = el('i'), i2 = el('i'); i1.style.width = `${a / m * 100}%`; i2.style.width = `${b / m * 100}%`; im.append(el('div', '', [el('b', '', t === 'orang' ? juta(a) : ribu(a)), i1]), el('span', '', t), el('div', '', [el('b', '', t === 'orang' ? juta(b) : ribu(b)), i2])); };
    if (adaPerang) { im.append(el('span', '', 'Kubu kita'), el('span', '', ''), el('span', '', 'Lawan')); br(jml(u => u.men, true), jml(u => u.men, false), 'orang'); br(jml(u => u.tank, true), jml(u => u.tank, false), 'tank'); br(jml(u => u.art, true), jml(u => u.art, false), 'meriam'); } else im.append(el('p', '', `Netral. ${juta(s.jiwa(n))} prajurit siap.`)), im.style.display = 'block';
    const tk = el('div', 'tingkat', ['Santai', 'Seimbang', 'Berat'].map((t, i) => { const b = tombol('', t, () => { this.sulit = i; simp.set('gd-sulit', String(i)); tk.querySelectorAll('button').forEach((q, z) => q.setAttribute('aria-pressed', String(z === i))); }); b.setAttribute('aria-pressed', String(i === this.sulit)); return b; })); tk.setAttribute('role', 'group'); tk.setAttribute('aria-label', 'Tingkat kesulitan');
    const bawah = el('div', 'pilih-bawah lembar', [j, el('div', 'pilih-nama', [this.pionCanvas(n, 'arm', 62), el('div', '', [el('h2', '', M.nama), el('p', '', KISAH[M.kode] ?? `Ibu kota ${M.ibu || 'tidak ada'}. Negara kecil: cari sekutu atau celah.`)])]), im, tk, tombol('utama', [el('span', '', `Pimpin ${M.nama}`), ikon('panah')], () => this.mulaiPerang())]);
    const w = el('div', 'pilih', [atas, bawah]); this.ui.append(w); (j.querySelector('[aria-pressed=true]') as HTMLElement | null)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  private mulaiPerang() { const s = this.sim!; s.pemain = this.pilihNat; s.N[s.pemain].pemain = true; s.sulit = [.62, 1, 1.45][this.sulit]; if (!s.N[s.pemain].blok) s.N[s.pemain].blok = ''; this.masukPerang(s); this.audio.sting('curtain'); }

  // ------------------------------------------------------------ perang
  private masukPerang(s: Sim) {
    s.pikirNPC = pikirNPC; this.sim = s; this.mode = 'main'; this.lapis.reset(); this.lapis.semuaPion = false; this.lama.clear(); this.peta.unggah(s.M, s.hari, true); this.aWarna = 0; this.akhirNanti = 0; this.alat = 'geser'; this.ui.querySelectorAll('.pilih').forEach(e => e.remove()); this.salinan = { milik: s.M.milik.slice() }; this.rebutan = 0; this.tampilNum = { a: 0, b: 0 }; this.ukur(); this.buatHud(); this.setJeda(false); this.laju = 1; this.segarHud(); this.kejadian(s);
    const p = s.pemain; const u = s.U.filter(q => q.nat === p && s.M.nFront); let x = 0, y = 0, n = 0; for (const r of s.rantai.length ? s.rantai : []) void r; s.langkah(.46 - 0); for (const r of s.rantai) for (let i = 0; i < r.n - 1; i += 4) if (r.a[i] === p || r.b[i] === p) { x += r.p[i * 2]; y += r.p[i * 2 + 1]; n++; } if (!n) { for (const q of u.length ? u : s.U.filter(z => z.nat === p)) { x += q.x; y += q.y; n++; } } if (n) this.K.terbang(x / n, y / n, Math.max(.42, Math.min(this.K.W, this.K.H) / 1250), 1.1);
    if (simp.get('gd-latih', '0') !== '1' && s.N[p].ikut) setTimeout(() => this.mulaiLatih(), 1500);
  }
  private buatHud() {
    this.ui.replaceChildren(); this.kartu = null; this.kartuIsi = null; const h = this.hud = {} as Record<string, HTMLElement>; const p = this.sim!.pemain;
    h.tgl = el('div', 'tanggal'); h.a = el('span'); h.b = el('span'); h.bar = el('b'); h.kabar = el('div', 'kabar'); h.kabar.setAttribute('aria-live', 'polite'); this.antreKabar = [];
    const kiri = el('div', 'kiri-atas', [h.tgl, tombol('neraca', [el('span', '', [h.a, h.b]), el('i', '', [h.bar])], () => this.kartuNegara(p), 'Kekuatan pasukan kita dan lawan'), h.kabar]);
    h.jeda = tombol('', [ikon('jeda', 22)], () => this.setJeda(!this.jeda), 'Jeda'); h.laju = tombol('', '1×', () => { this.laju = this.laju % 3 + 1; if (this.jeda) this.setJeda(false); this.segarHud(); this.audio.sting('click'); }, 'Kecepatan'); const kanan = el('div', 'kanan-atas', [h.jeda, h.laju, tombol('', [ikon('menu', 22)], () => this.kartuMenu(), 'Menu')]);
    const alat = (k: string, ic: string, t: string, f: () => void, besar = false, tipe: Tipe = 'inf') => { const u = besar ? 92 : 66; const b = tombol(`alat${besar ? ' besar' : ''}`, [this.pionCanvas(p, tipe, u, '', besar ? .345 : .37), el('span', 'ik', [ikon(ic, besar ? 40 : 29)]), el('span', '', t)], f); h[k] = b; return b; };
    const dok = el('div', 'dok', [alat('tahan', 'tahan', 'Bertahan', () => this.pakai('tahan')), alat('serang', 'serang', 'Serang', () => this.pakai('serang'), true, 'arm'), alat('udara', 'udara', 'Udara', () => this.pakai('udara')), alat('pasukan', 'pasukan', 'Pasukan', () => this.kartuPasukan())]); h.dok = dok; h.jmlSiap = el('em'); h.pasukan.append(h.jmlSiap); this.ui.append(kiri, kanan, dok);
  }
  private pakai(a: Alat) {
    this.tutupKartu(); this.alat = this.alat === a ? 'geser' : a; this.lapis.bidik = null; const s = this.sim!; if (this.alat === 'udara') { const n = s.N[s.pemain]; if (n.udara > s.hari || n.industri < 14) { this.petunjuk(n.industri < 14 ? 'Industri belum cukup. Butuh 14.' : `Pesawat siap lagi dalam ${Math.ceil(n.udara - s.hari)} hari.`, 2200); this.alat = 'geser'; } }
    const T: Record<Alat, string> = { geser: '', serang: 'Tarik panah dari garismu ke wilayah lawan', tahan: 'Gores garis yang harus dipertahankan', udara: 'Ketuk sasaran serangan udara' }; this.petunjuk(T[this.alat], 0); this.segarHud(); this.audio.sting('click'); getar(8);
  }
  private setJeda(j: boolean) { this.jeda = j; this.segarHud(); if (j) this.audio.setIntensity(0); }
  private segarHud() {
    const s = this.sim, h = this.hud; if (!s || !h.tgl || this.mode !== 'main') return; const p = s.pemain; h.tgl.textContent = tanggalPanjang(s.tanggal); let a = 0, b = 0; for (const u of s.U) if (s.kawan(u.nat, p)) a += u.men; else if (s.musuh(u.nat, p)) b += u.men; const T = this.tampilNum; T.a = T.a ? T.a + (a - T.a) * .35 : a; T.b = T.b ? T.b + (b - T.b) * .35 : b; h.a.textContent = juta(T.a); h.b.textContent = b ? juta(T.b) : 'damai'; h.bar.style.width = `${Math.round(T.a / Math.max(1, T.a + T.b) * 100)}%`;
    if (h.jeda.dataset.j !== String(this.jeda)) { h.jeda.dataset.j = String(this.jeda); h.jeda.replaceChildren(ikon(this.jeda ? 'main' : 'jeda', 22)); h.jeda.setAttribute('aria-label', this.jeda ? 'Lanjutkan' : 'Jeda'); h.jeda.classList.toggle('henti', this.jeda); } h.laju.textContent = ['', '1×', '2×', '4×'][this.laju];
    for (const k of ['serang', 'tahan', 'udara'] as const) h[k].setAttribute('aria-pressed', String(this.alat === k)); const n = s.N[p]; let siap = 0; for (const t of ['inf', 'arm'] as Tipe[]) siap = Math.max(siap, Math.floor(Math.min(n.industri / ISI[t].biaya, n.orang / ISI[t].men))); siap = Math.min(siap, 6 - n.antre.length); h.jmlSiap.textContent = siap > 0 ? `+${siap}` : ''; h.jmlSiap.style.display = siap > 0 ? '' : 'none'; h.udara.style.opacity = n.udara > s.hari || n.industri < 14 ? '.5' : ''; this.kartuIsi?.segar();
  }
  private petunjuk(t: string, ms: number) { this.hud.petunjuk?.remove(); clearTimeout(this.tPetunjuk); if (!t) return; const e = el('div', 'petunjuk', t); e.setAttribute('role', 'status'); this.hud.petunjuk = e; this.ui.append(e); if (ms) this.tPetunjuk = setTimeout(() => e.remove(), ms) as unknown as number; } private tPetunjuk = 0;

  // ------------------------------------------------------------ latihan singkat di dalam permainan
  private mulaiLatih() { if (this.mode !== 'main') return; const s = this.sim!, c = this.saranSerang(); this.latih = 1; this.setJeda(true); if (c) { this.lapis.hantu = c.p; this.K.bingkai(Math.min(c.p[0][0], c.p[c.p.length - 1][0]) - 190, Math.min(c.p[0][1], c.p[c.p.length - 1][1]) - 190, Math.max(c.p[0][0], c.p[c.p.length - 1][0]) + 190, Math.max(c.p[0][1], c.p[c.p.length - 1][1]) + 190); } this.petunjuk(c?.kota ? `Tekan Serang, lalu tarik panah ke ${c.kota}` : 'Tekan Serang, lalu tarik panah dari garismu ke wilayah lawan', 0); void s; }
  private saranSerang(): { p: P2[]; kota: string } | null {
    const s = this.sim!, p = s.pemain; let b: { p: P2[]; kota: string } | null = null, bv = 0; for (const k of s.D.kota) { if (!s.musuh(p, s.M.milik[k.s]) || k.p < 250) continue; let q: P2 | null = null, bd = 1e9; for (let i = 0; i < s.M.nFront; i += 3) { const c = s.M.front[i]; if (s.M.milik[c] !== p) continue; const x = (c % s.D.gw + .5) * 10, y = (((c / s.D.gw) | 0) + .5) * 10, d = Math.hypot(k.x - x, k.y - y); if (d < bd) { bd = d; q = [x, y]; } } if (!q || bd < 70 || bd > 420) continue; const kuat = s.terdekat(p, q[0], q[1], 300).reduce((a, u) => a + s.daya(u), 0); let air = 0; for (let t = 0; t < 1; t += .05) if (!s.D.walk[s.sel(q[0] + (k.x - q[0]) * t, q[1] + (k.y - q[1]) * t)]) air++; if (air > 1) continue; const v = kuat * Math.sqrt(k.p) / (bd + 120); if (v > bv) { bv = v; const dx = (k.x - q[0]) / bd, dy = (k.y - q[1]) / bd; b = { p: [[q[0] - dx * 35, q[1] - dy * 35], [(q[0] + k.x) / 2 - dy * bd * .1, (q[1] + k.y) / 2 + dx * bd * .1], [k.x, k.y]], kota: k.n }; } } return b;
  }

  // ------------------------------------------------------------ input
  private pasangInput(cv: HTMLCanvasElement) {
    const pt = new Map<number, { x: number; y: number }>(); let mx = 0, my = 0, gerak = false, jenis: 'geser' | 'sketsa' | 'unit' | '' = '', vx = 0, vy = 0, lt = 0, jarak = 0, tX = 0, tY = 0, tT = 0, unit: Korps | null = null; let g: P2[] = [];
    const pos = (e: PointerEvent) => ({ x: e.clientX - cv.getBoundingClientRect().left, y: e.clientY - cv.getBoundingClientRect().top });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (this.mode !== 'main' && this.mode !== 'pilih') return; cv.setPointerCapture(e.pointerId); const p = pos(e); pt.set(e.pointerId, p); this.K.henti();
      if (pt.size === 1) { mx = p.x; my = p.y; gerak = false; vx = vy = 0; lt = e.timeStamp; unit = null; jenis = ''; g = []; if (this.mode === 'main') { if (e.button === 2 || e.button === 1) jenis = 'geser'; else if (this.alat === 'serang' || this.alat === 'tahan') { jenis = 'sketsa'; g = [this.K.keKm(p.x, p.y)]; } else if (this.alat === 'geser' && this.lapis.D > 12) { const u = this.lapis.kena(this.sim!, p.x, p.y, q => q.nat === this.sim!.pemain && q.keadaan !== 'laut', e.pointerType === 'mouse' ? 14 : 22); if (u) { unit = u; jenis = 'unit'; g = [this.lapis.posisi(u)]; } } } }
      else { this.batalSketsa(); jenis = 'geser'; gerak = true; const [a, b] = [...pt.values()]; jarak = Math.hypot(a.x - b.x, a.y - b.y); mx = (a.x + b.x) / 2; my = (a.y + b.y) / 2; vx = vy = 0; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pt.has(e.pointerId)) return; const p = pos(e), l = pt.get(e.pointerId)!; pt.set(e.pointerId, p);
      if (pt.size >= 2) { const [a, b] = [...pt.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; this.K.geser(cx - mx, cy - my); if (jarak > 0) this.K.zoomDi(cx, cy, d / jarak, true); jarak = d; mx = cx; my = cy; return; }
      if (!gerak && Math.hypot(p.x - mx, p.y - my) > (e.pointerType === 'mouse' ? 4 : 9)) { gerak = true; if (jenis === '') jenis = 'geser'; if (jenis === 'sketsa' || jenis === 'unit') { this.audio.startScribble(); this.lapis.hantu = null; } } if (!gerak) return;
      if (jenis === 'geser') { this.K.geser(p.x - l.x, p.y - l.y); const dt = Math.max(1, e.timeStamp - lt) / 1000; vx = vx * .6 + (p.x - l.x) / dt * .4; vy = vy * .6 + (p.y - l.y) / dt * .4; lt = e.timeStamp; }
      else { const k = this.K.keKm(p.x, p.y), z = g[g.length - 1]; if (Math.hypot(k[0] - z[0], k[1] - z[1]) * this.K.z > 5) { g.push(k); this.audio.scribbleSpeed(Math.hypot(p.x - l.x, p.y - l.y)); } this.sketsa(g, jenis === 'unit' ? unit : null); }
    });
    const lepas = (e: PointerEvent, batal: boolean) => {
      if (!pt.has(e.pointerId)) return; const p = pos(e); pt.delete(e.pointerId); if (pt.size === 1) { const q = [...pt.values()][0]; mx = q.x; my = q.y; jenis = 'geser'; gerak = true; vx = vy = 0; lt = e.timeStamp; return; } if (pt.size) return; this.audio.stopScribble();
      if (batal) { this.batalSketsa(); return; }
      if (gerak) { if (jenis === 'geser') { if (e.timeStamp - lt < 60 && Math.hypot(vx, vy) > 120) this.K.lempar(Math.max(-2600, Math.min(2600, vx)), Math.max(-2600, Math.min(2600, vy))); } else this.lepasSketsa(g, jenis === 'unit' ? unit : null); }
      else { if (e.timeStamp - tT < 290 && Math.hypot(p.x - tX, p.y - tY) < 26 && this.alat === 'geser') { this.tutupKartu(); this.K.zoomDi(p.x, p.y, 1.9); tT = 0; return; } tT = e.timeStamp; tX = p.x; tY = p.y; this.ketuk(p.x, p.y); }
    };
    cv.addEventListener('pointerup', e => lepas(e, false)); cv.addEventListener('pointercancel', e => lepas(e, true));
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); this.K.zoomDi(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * .0024)); }, { passive: false });
  }
  /** Tombol kembali Android. false = biarkan aplikasi ke latar belakang. */
  kembali(): boolean { if (this.mode === 'pilih') { void this.bukaMenu(); return true; } if (this.mode !== 'main') return false; if (this.kartu) this.tutupKartu(); else if (this.alat !== 'geser') this.pakai(this.alat); else this.kartuMenu(); return true; }
  private tombolKeyboard(e: KeyboardEvent) { if (this.mode !== 'main') return; if (e.key === ' ') { e.preventDefault(); this.setJeda(!this.jeda); } else if (e.key === '1') this.pakai('serang'); else if (e.key === '2') this.pakai('tahan'); else if (e.key === '3') this.pakai('udara'); else if (e.key === '4') this.kartuPasukan(); else if (e.key === 'Escape') { if (this.kartu) this.tutupKartu(); else if (this.alat !== 'geser') this.pakai(this.alat); else this.kartuMenu(); } else if (e.key === '+' || e.key === '=') this.K.zoomDi(this.K.W / 2, this.K.H / 2, 1.4); else if (e.key === '-') this.K.zoomDi(this.K.W / 2, this.K.H / 2, .7); else if (e.key.startsWith('Arrow')) this.K.geser(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0); }
  private rapikan(g: P2[]): P2[] { const p = catmullRom(simplify(g.map(([x, y]) => ({ x, y })), 6 / this.K.z), 6); return p.map(q => [q.x, q.y]); }

  /** Artikan goresan: korps mana, ke mana, seberapa unggul. */
  private artikan(g: P2[], u: Korps | null): { p: P2[]; unit: Korps[]; jenis: Sketsa['jenis']; kota: string; rasio: number; sebab: string; laut: boolean } {
    const s = this.sim!, n = s.pemain; let p = this.rapikan(g); const e = p[p.length - 1], oe = s.milikDi(e[0], e[1]), darat = !!s.D.walk[s.sel(e[0], e[1])]; const kelompok = u ? (this.lapis.pilih.includes(u.id) ? this.lapis.pilih.map(i => s.uMap.get(i)!).filter(Boolean) : [u]) : null;
    let kota = '', bd = 110; for (const k of s.D.kota) { const d = Math.hypot(k.x - e[0], k.y - e[1]); if (d < bd) { bd = d; kota = k.n; } }
    if (this.alat === 'tahan' && !u) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const m = p[p.length >> 1]; return { p, unit: s.terdekat(n, m[0], m[1], Math.max(230, L * .7)).filter(q => !q.op).slice(0, Math.max(2, Math.min(9, Math.round(L / 55)))), jenis: 'tahan', kota, rasio: 0, sebab: '', laut: false }; }
    if (!darat) return { p, unit: [], jenis: 'serang', kota: '', rasio: 0, sebab: 'Akhiri panah di daratan', laut: true };
    if (s.kawan(oe, n)) { const un = kelompok ?? s.terdekat(n, p[0][0], p[0][1], 260).slice(0, 3); return { p, unit: un, jenis: 'gerak', kota, rasio: 0, sebab: un.length ? '' : 'Tidak ada korps di dekat sini', laut: false }; }
    if (!s.musuh(oe, n)) return { p, unit: [], jenis: 'serang', kota, rasio: 0, sebab: `${NEGARA[oe].nama} netral. Ketuk wilayahnya untuk menyatakan perang`, laut: false };
    // mulai dari titik terakhir yang masih milik sendiri sebelum menembus garis
    let i0 = p.findIndex(q => s.musuh(s.milikDi(q[0], q[1]), n) && s.D.walk[s.sel(q[0], q[1])]); if (i0 < 0) i0 = p.length - 1; if (i0 === 0) { const c = s.selKawan(p[0][0], p[0][1], n, 24); if (c < 0) return { p, unit: [], jenis: 'serang', kota, rasio: 0, sebab: 'Mulai panah dari garismu', laut: false }; p = [[(c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10], ...p]; i0 = 1; }
    const laut = p.slice(0, i0).some(q => !s.D.walk[s.sel(q[0], q[1])] && s.D.jenis[s.sel(q[0], q[1])] === 0); const c = p[i0], a = laut ? p[0] : c; let lawan = 0; for (const q of s.U) if (s.musuh(q.nat, n)) { const d = Math.hypot(q.x - c[0], q.y - c[1]); if (d < 130) lawan += s.daya(q) * (1 + .4 * q.parit) * (1 - d / 260); } const th = s.D.tahan[s.sel(c[0], c[1])]; lawan = (lawan + .13) * Math.sqrt(th);
    const calon = kelompok ?? s.terdekat(n, a[0], a[1], laut ? 420 : 390).filter(q => !q.op && q.org > .35); let un = calon; if (!kelompok) { un = []; let d = 0; const maks = laut ? 6 : 10; for (const q of calon) { if (un.length >= maks || (un.length >= 3 && d > lawan * 2.1)) break; un.push(q); d += s.daya(q) * (q.tipe === 'arm' ? 1.15 : 1); } }
    const kuat = un.reduce((x, q) => x + s.daya(q), 0) * (laut ? .7 : .95); return { p, unit: un, jenis: 'serang', kota, rasio: kuat / lawan, sebab: un.length ? '' : 'Tidak ada korps yang siap di dekat sini', laut };
  }
  private sketsa(g: P2[], u: Korps | null) {
    if (g.length < 2) return; const a = this.artikan(g, u), s = this.sim!; const w = NEGARA[s.pemain].aksen; const jumlah = `${a.unit.length} korps`; let teks: string, nada = '#17766f';
    if (a.sebab) { teks = a.sebab; nada = '#cf2f4b'; } else if (a.jenis === 'tahan') teks = `${jumlah} bertahan di sini`; else if (a.jenis === 'gerak') teks = `${jumlah} pindah${a.kota ? ` ke ${a.kota}` : ''}`; else { const r = a.rasio; nada = r >= 1.9 ? '#17766f' : r >= 1.15 ? '#c98a14' : '#cf2f4b'; teks = `${jumlah}${a.kota ? ` ke ${a.kota}` : ' maju'}${a.laut ? ', lewat laut' : ''}\n${r >= 6 ? 'Hampir tanpa perlawanan' : `Unggul ${r.toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} banding 1`}`; if (r < 1.15) teks = teks.replace('Unggul', 'Lemah'); }
    this.lapis.sketsa = { p: a.p, jenis: a.jenis, warna: a.sebab ? '#8f9896' : w, teks, nada }; this.lapis.pilih = a.unit.map(q => q.id);
  }
  private batalSketsa() { if (this.lapis.sketsa) { this.lapis.sketsa = null; this.lapis.pilih = []; } }
  private lepasSketsa(g: P2[], u: Korps | null) {
    const s = this.sim!; let L = 0; for (let i = 1; i < g.length; i++) L += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); if (g.length < 2 || L * this.K.z < 18) { this.batalSketsa(); return; } const a = this.artikan(g, u); this.lapis.sketsa = null; this.lapis.pilih = [];
    if (a.sebab || !a.unit.length) { this.petunjuk(a.sebab || 'Tidak ada korps yang siap di dekat sini', 2600); getar([10, 30, 10]); return; }
    if (a.jenis === 'gerak') { const e = a.p[a.p.length - 1]; a.unit.forEach((q, i) => { const w = i * 2.4, r = 16 * Math.sqrt(i); const c = s.selKawan(e[0] + Math.cos(w) * r, e[1] + Math.sin(w) * r, s.pemain, 8); if (c >= 0) s.pindahkan(q, (c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10); }); }
    else if (a.jenis === 'tahan') s.serang(s.pemain, a.p, a.unit.map(q => q.id), 'tahan');
    else { let p = a.p; if (a.laut) p = this.lewatLaut(p) ?? p; const o = s.serang(s.pemain, p, a.unit.map(q => q.id)); if (o) { this.kartuOperasi(o); if (this.latih === 1) { this.latih = 2; simp.set('gd-latih', '1'); this.petunjuk('Pasukan bergerak. Atur jumlah korps di kartu ini, atau tarik panah kedua untuk menjepit.', 5200); this.setJeda(false); } } }
    getar(22); this.audio.sting('click'); this.alat = 'geser'; if (this.latih !== 2) this.petunjuk('', 0); else this.latih = 0; this.segarHud();
  }
  /** panah laut mengikuti jalur air yang sah, bukan menabrak tanjung */
  private lewatLaut(p: P2[]): P2[] | null { const s = this.sim!; const air = (q: P2) => s.D.jenis[s.sel(q[0], q[1])] === 0 && !s.D.walk[s.sel(q[0], q[1])]; const a = p.findIndex(air); let b = -1; p.forEach((q, i) => { if (air(q)) b = i; }); if (a < 0) return null; const r = jalurLaut(s, p[Math.max(0, a - 1)], p[a], p[b], p[Math.min(p.length - 1, b + 1)]); return r ? [...p.slice(0, Math.max(0, a - 1)), ...r, ...p.slice(b + 2)] : null; }

  private ketuk(x: number, y: number) {
    const s = this.sim!; if (this.mode === 'pilih') { const [a, b] = this.K.keKm(x, y), c = s.selKawan(a, b, s.milikDi(a, b), 1); const n = c >= 0 ? s.M.milik[c] : 0; if (n > 0 && s.D.walk[s.sel(a, b)] && s.N[n].hidup && s.U.some(u => u.nat === n)) { this.pilihNat = n; this.aWarna = 0; this.lukisPilih(); this.bingkaiPilih(.8); this.audio.sting('click'); } return; }
    if (this.mode !== 'main') return; const [kx, ky] = this.K.keKm(x, y);
    if (this.alat === 'udara') { if (s.udara(s.pemain, kx, ky)) { this.lapis.bidik = { x: kx, y: ky, r: 105 }; setTimeout(() => { this.lapis.bidik = null; }, 1900); getar(26); } this.alat = 'geser'; this.petunjuk('', 0); this.segarHud(); return; }
    if (this.alat !== 'geser') return;
    const o = this.lapis.kenaOperasi(s, x, y), u = this.lapis.D > 9 ? this.lapis.kena(s, x, y, () => true, 24) : null; if (u) { this.kartuKorps(u); return; } if (o) { this.kartuOperasi(o); return; }
    if (this.kartu) { this.tutupKartu(); return; } if (s.D.walk[s.sel(kx, ky)]) { const n = s.milikDi(kx, ky); if (n > 0 && s.N[n].hidup) this.kartuNegara(n); }
  }

  // ------------------------------------------------------------ kartu
  private tutupKartu() { this.ui.classList.remove('ada-kartu'); this.kartu?.remove(); this.kartu = null; this.kartuIsi = null; this.lapis.pilih = []; this.lapis.operasi = 0; if (this.hud.dok) this.hud.dok.style.visibility = ''; }
  private bukaKartu(jenis: string, id: number, isi: (k: HTMLElement) => () => void) {
    this.tutupKartu(); this.petunjuk('', 0); const k = el('section', 'kartu'); k.addEventListener('pointerdown', e => e.stopPropagation()); const segar = isi(k); this.kartu = k; this.kartuIsi = { jenis, id, segar }; this.ui.append(k); this.ui.classList.add('ada-kartu'); if (this.K.W <= this.K.H) this.hud.dok.style.visibility = 'hidden'; segar();
  }
  private kepala(ic: Node | null, judul: string, sub: HTMLElement | string) { return el('div', 'kepala', [ic, el('div', '', [el('h3', '', judul), typeof sub === 'string' ? el('p', '', sub) : sub]), tombol('silang', [ikon('tutup', 22)], () => this.tutupKartu(), 'Tutup')]); }

  private kartuKorps(u: Korps) {
    const s = this.sim!, milik = u.nat === s.pemain; this.bukaKartu('korps', u.id, k => {
      const st = el('p'), uk = el('div', 'ukur'); const B: [string, HTMLElement, HTMLElement, HTMLElement][] = []; const baris = (n: string) => { const i = el('i'), b = el('div', 'batang', [i]), v = el('span'); uk.append(el('span', '', n), b, v); B.push([n, b, i, v]); }; ['Personel', ...(u.tank0 ? ['Tank'] : []), 'Meriam', 'Organisasi', 'Suplai', 'Parit', 'Pengalaman'].forEach(baris);
      k.append(this.kepala(this.pionCanvas(u.nat, u.tipe, 54, String(u.no)), u.nama, st), uk);
      if (milik) { const bb = tombol('', '', () => { if (u.jaga || u.op) s.bebaskan(u); else s.pindahkan(u, u.x, u.y); this.kartuIsi?.segar(); }); bb.dataset.b = '1'; k.append(el('div', 'aksi', [bb, tombol('', 'Pilih sekitar', () => { this.lapis.pilih = s.terdekat(u.nat, u.x, u.y, 130).slice(0, 8).map(q => q.id); this.petunjuk(`${this.lapis.pilih.length} korps terpilih. Tarik dari salah satunya untuk memberi perintah.`, 3500); })])); }
      this.lapis.pilih = [u.id];
      return () => {
        if (!s.uMap.has(u.id)) { this.tutupKartu(); return; } const kota = s.D.kota.reduce((a, q) => Math.hypot(q.x - u.x, q.y - u.y) < Math.hypot(a.x - u.x, a.y - u.y) ? q : a); const kd = s.apakahTerkepung(u) ? 'Terkepung' : u.keadaan === 'laut' ? 'Berlayar' : u.keadaan === 'mundur' ? 'Mundur untuk menyusun diri' : u.keadaan === 'jalan' ? 'Berbaris' : u.keadaan === 'serang' ? 'Menyerang' : u.tempur > .15 ? 'Bertempur' : u.jaga ? 'Menahan posisi' : 'Siaga di garis'; st.textContent = `${kd}, ${u.keadaan === 'laut' ? 'di laut' : `dekat ${kota.n}`}`;
        const V: Record<string, [number, string]> = { Personel: [u.men / u.men0, ribu(u.men)], Tank: [u.tank / Math.max(1, u.tank0), ribu(u.tank)], Meriam: [u.art / u.art0, ribu(u.art)], Organisasi: [u.org, `${Math.round(u.org * 100)}%`], Suplai: [u.sup, `${Math.round(u.sup * 100)}%`], Parit: [u.parit, `${Math.round(u.parit * 100)}%`], Pengalaman: [u.xp, `${Math.round(u.xp * 100)}%`] };
        for (const [n, b, i, v] of B) { const [f, t] = V[n]; i.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; v.textContent = t; if (n === 'Organisasi' || n === 'Suplai') b.className = `batang ${f > .6 ? 'baik' : f > .3 ? 'sedang' : 'buruk'}`; } const bb = k.querySelector('[data-b]'); if (bb) bb.textContent = u.jaga || u.op ? 'Kembali ke garis' : 'Tahan di sini';
      };
    });
  }
  private kartuOperasi(o: Operasi) {
    const s = this.sim!; this.bukaKartu('operasi', o.id, k => {
      const st = el('p'), jm = el('span'), uk = el('div', 'ukur'); const bo = el('i'), bm = el('i'), vo = el('span'), vm = el('span'), bb = el('div', 'batang', [bo]); uk.append(el('span', '', 'Kemajuan'), el('div', 'batang', [bm]), vm, el('span', '', 'Organisasi'), bb, vo);
      k.append(this.kepala(this.pionCanvas(o.nat, 'arm', 54, ''), o.jenis === 'tahan' ? 'Garis pertahanan' : o.kota ? `Menuju ${o.kota}` : 'Serangan', st));
      k.append(el('div', 'langkah', [tombol('', [ikon('kurang')], () => { s.tambahUnit(o, -1); this.kartuIsi?.segar(); this.audio.sting('click'); }, 'Kurangi satu korps'), jm, tombol('', [ikon('tambah')], () => { if (!s.tambahUnit(o, 1)) this.petunjuk('Tidak ada korps bebas dalam jarak 700 km', 2000); this.kartuIsi?.segar(); this.audio.sting('click'); }, 'Tambah satu korps')])); uk.style.marginTop = '12px'; if (o.jenis !== 'tahan') k.append(uk);
      k.append(el('div', 'aksi', [tombol('', 'Bantuan udara', () => { if (s.udara(s.pemain, o.ux + o.dx * 45, o.uy + o.dy * 45)) { getar(20); } else { const n = s.N[s.pemain]; this.petunjuk(n.industri < 14 ? 'Industri belum cukup. Butuh 14.' : `Pesawat siap lagi dalam ${Math.ceil(n.udara - s.hari)} hari.`, 2200); } }), tombol('bahaya', 'Hentikan', () => { s.batalkan(o.id); this.tutupKartu(); })])); this.lapis.operasi = o.id;
      return () => { if (!s.O.includes(o)) { this.tutupKartu(); return; } const uu = o.unit.map(i => s.uMap.get(i)!).filter(Boolean); const org = uu.reduce((a, u) => a + u.org, 0) / Math.max(1, uu.length); st.textContent = { siap: 'Berkumpul di titik serang', maju: 'Maju', mandek: 'Tertahan, menyusun ulang barisan', laut: 'Menyeberang laut', selesai: 'Selesai' }[o.status]; jm.replaceChildren(`${uu.length} korps`, el('small', '', `${juta(uu.reduce((a, u) => a + u.men, 0))} orang, ${ribu(uu.reduce((a, u) => a + u.tank, 0))} tank`)); bm.style.width = `${o.maju / o.len * 100}%`; vm.textContent = `${ribu(o.maju)} dari ${ribu(o.len)} km`; bo.style.width = `${org * 100}%`; vo.textContent = `${Math.round(org * 100)}%`; bb.className = `batang ${org > .6 ? 'baik' : org > .3 ? 'sedang' : 'buruk'}`; };
    });
  }
  private kartuPasukan() {
    if (this.kartuIsi?.jenis === 'pasukan') { this.tutupKartu(); return; } this.alat = 'geser'; const s = this.sim!, n = s.N[s.pemain]; this.bukaKartu('pasukan', 0, k => {
      const o = el('span'), i = el('span'), an = el('div', 'antre'); k.append(this.kepala(null, 'Bentuk pasukan', 'Korps baru muncul di kota besarmu dan berangkat sendiri ke garis.'), el('div', 'dana', [el('span', '', [o, el('small', '', 'orang siap dilatih')]), el('span', '', [i, el('small', '', 'industri')])]), an); const beli: [HTMLButtonElement, Tipe][] = [];
      for (const [t, nm, ds] of [['inf', 'Korps infanteri', 'Mengisi dan memegang garis.'], ['arm', 'Korps lapis baja', 'Ujung tombak. Cepat di dataran, lambat di gunung.']] as [Tipe, string, string][]) { const I = ISI[t]; const b = tombol('beli', 'Latih', () => { if (s.rekrut(s.pemain, t)) { getar(14); this.audio.sting('click'); } this.segarHud(); }); beli.push([b, t]); k.append(el('div', 'baris', [this.pionCanvas(s.pemain, t, 54, String(n.no[t] + 1)), el('div', '', [el('b', '', nm), el('p', '', `${ds} ${juta(I.men)} orang, ${I.biaya} industri, ${I.hari} hari.`)]), b])); }
      const ul = tombol('', '', () => { n.ulang = n.ulang ? null : 'inf'; this.kartuIsi?.segar(); }); k.append(el('div', 'aksi', [ul]));
      return () => { o.textContent = juta(n.orang); i.textContent = `${Math.floor(n.industri)} (${n.dIndustri >= 0 ? '+' : ''}${n.dIndustri.toLocaleString('id-ID', { maximumFractionDigits: 1 })} per hari)`; an.replaceChildren(...(n.antre.length ? n.antre.map((q, z) => { const u = el('u'); u.style.height = `${(1 - q.sisa / q.total) * 100}%`; const e = el('i', '', [u, el('s', '', z < s.slot(n) ? String(q.sisa) : '')]); e.title = `${q.sisa} hari lagi`; return e; }) : [document.createTextNode('Belum ada yang dilatih.')])); for (const [b, t] of beli) b.disabled = n.industri < ISI[t].biaya || n.orang < ISI[t].men || n.antre.length >= 6; ul.textContent = n.ulang ? 'Berhenti melatih otomatis' : 'Latih infanteri terus-menerus'; };
    });
  }
  private kartuNegara(i: number) {
    const s = this.sim!, p = s.pemain, n = s.N[i], M = NEGARA[i]; if (this.kartuIsi?.jenis === 'negara' && this.kartuIsi.id === i) { this.tutupKartu(); return; } this.bukaKartu('negara', i, k => {
      const hub = i === p ? 'Negaramu' : s.kawan(i, p) ? 'Sekutu' : s.musuh(i, p) ? 'Berperang denganmu' : 'Netral'; const uk = el('div', 'ukur'); const v: HTMLElement[] = []; const br = (t: string) => { const q = el('span'); v.push(q); uk.append(el('span', '', t), el('span'), q); }; ['Pasukan', 'Korps', 'Gugur', 'Tertawan', 'Wilayah inti dikuasai'].forEach(br); k.append(this.kepala(this.pionCanvas(i, 'inf', 54, ''), M.nama, hub), uk);
      if (i !== p && !s.kawan(i, p) && !s.musuh(i, p)) { const ikut = s.N.filter(q => q.hidup && q.id !== i && s.kawan(q.id, i)).map(q => NEGARA[q.id].nama); if (ikut.length) k.append(el('p', '', `Sekutunya ikut berperang: ${ikut.join(', ')}.`)); let yakin = false; const b = tombol('bahaya', 'Nyatakan perang', () => { if (!yakin) { yakin = true; b.textContent = `Ya, perangi ${M.nama}`; b.classList.add('yakin'); return; } s.nyatakan(p, i); this.tutupKartu(); this.audio.sting('moment'); getar([30, 40, 30]); this.segarHud(); }); k.append(el('div', 'aksi', [b])); }
      return () => { if (!n.hidup) { this.tutupKartu(); return; } const V = [juta(s.jiwa(i)), String(s.U.filter(u => u.nat === i).length), juta(n.gugur), juta(n.tertawan), `${Math.min(100, Math.round(n.nilai / n.nilai0 * 100))}%`]; v.forEach((e, z) => { e.textContent = V[z]; }); };
    });
  }
  private kartuMenu() {
    if (this.kartuIsi?.jenis === 'menu') { this.tutupKartu(); return; } const dulu = this.jeda; this.setJeda(true); this.bukaKartu('menu', 0, k => {
      const seg = (t: string, a: string[], kini: number, f: (i: number) => void) => { const g = el('div', 'tingkat', a.map((q, i) => { const b = tombol('', q, () => { f(i); g.querySelectorAll('button').forEach((x, z) => x.setAttribute('aria-pressed', String(z === i))); }); b.setAttribute('aria-pressed', String(i === kini)); return b; })); return el('div', '', [el('p', '', t), g]); };
      k.append(this.kepala(null, 'Jeda', tanggalPanjang(this.sim!.tanggal)), el('div', 'pilihan', [seg('Tampilan peta', ['Operasi', 'Atlas', 'Satelit'], this.tema, i => { this.tema = i as Tema; simp.set('gd-tema', String(i)); }), seg('Suara', ['Nyala', 'Mati'], simp.get('gd-suara', '1') === '1' ? 0 : 1, i => { simp.set('gd-suara', i ? '0' : '1'); this.audio.setMuted(!!i); }), seg('Getar', ['Nyala', 'Mati'], simp.get('gd-getar', '1') === '1' ? 0 : 1, i => simp.set('gd-getar', i ? '0' : '1'))]), el('div', 'aksi', [tombol('', 'Simpan dan keluar', () => { this.simpanKini().finally(() => { this.tutupKartu(); this.hud = {}; void this.bukaMenu(); }); }), tombol('isi', 'Lanjutkan', () => { this.tutupKartu(); this.setJeda(dulu && false); })])); return () => undefined;
    });
  }
  private async simpanKini() { const s = this.sim; if (!s || this.mode !== 'main' || s.usai !== null) return; try { await simpan(s); } catch (e) { console.warn('simpan gagal', e); } }

  private layarAkhir() {
    const s = this.sim!; if (this.mode !== 'main') return; this.mode = 'akhir'; void hapusSimpanan(); this.tutupKartu(); const p = s.N[s.pemain], M = NEGARA[s.pemain]; let r = 0, l = 0; for (let i = 0; i < s.D.n; i++) if (s.D.walk[i] && this.salinan) { const a = s.kawan(this.salinan.milik[i], s.pemain) || this.salinan.milik[i] === s.pemain, b = s.kawan(s.M.milik[i], s.pemain); if (!a && b) r++; if (a && !b) l++; }
    const uk = el('div', 'ukur'); for (const [a, b] of [['Lama perang', `${Math.round(s.hari)} hari`], ['Kota direbut', String(this.rebutan)], ['Wilayah direbut', `${ribu(r * 100)} km²`], ['Wilayah hilang', `${ribu(l * 100)} km²`], ['Prajurit gugur', juta(p.gugur)], ['Prajurit tertawan', juta(p.tertawan)]]) uk.append(el('span', '', a), el('span'), el('span', '', b));
    const w = el('div', 'akhir', [el('h2', '', this.hasil ? 'Perang usai' : `${M.nama} menyerah`), el('p', '', this.hasil ? `Tidak ada lagi kekuatan besar yang menandingi ${M.nama}.` : 'Kota-kota inti jatuh dan garis tidak bisa dipulihkan.'), el('div', 'lembar', [uk, el('div', 'aksi', [...(this.hasil ? [tombol('', 'Teruskan bermain', () => { w.remove(); this.mode = 'main'; })] : []), tombol('isi', 'Ke menu', () => { w.remove(); this.hud = {}; void this.bukaMenu(); })])])]); this.akar.append(w); this.audio.sting(this.hasil ? 'capture' : 'curtain');
  }
}
export type { Kejadian };

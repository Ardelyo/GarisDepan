/** Pengendali permainan: menu -> pilih negara -> perang real-time dengan jeda. */
import { pilihBahasa, tr, type Bahasa } from './bahasa/bahasa';
import { kuat, saatUbah, setel, simp, siarkan, tenang, ubah, type Kunci } from './setelan';
import { BATAS, bacaCadangan, tulisCadangan } from './sim/cadangan';
import { layarSetelan } from './ui/setelan';
import { mintaBerkas, serahkan } from './ui/berbagi';
import { Audio } from '../audio/audio';
import { artikan, kotaDekat, type Arti, type P2 } from './goresan';
import { rantaiFront } from './sim/garis';
import { muatDunia, type Dunia } from './sim/dunia';
import { NEGARA, SKENARIO, T, TEATER, cariSkenario, idN, namaZaman, pasangNama, pasangTeater, type IdTeater, type Skenario } from './sim/negara';
import { jalurLaut, pikirNPC } from './sim/npc';
import { hapusSimpanan, lihatSebelumnya, lihatSimpanan, muat, pasangCadangan, simpan, simpanCepat, tukarSimpanan, type Berkas } from './sim/simpan';
import type { KejadianLaga } from './sim/laga';
import { daftarKomando, pimpin } from './sim/komando';
import { hasilUmum, pasangPeran } from './sim/peran';
import { Tempo, type SebabHenti } from './sim/tempo';
import { ISI, Sim, type Kejadian, type Korps, type Operasi, type Tipe } from './sim/sim';
import { laporan, type Niat } from './sim/sadar';
import { catatBintang, kunciMisi } from './kemajuan';
import { cariMisi, sesudah } from './sim/daftar-misi';
import { BENIH_MISI, mulaiMisi, type Misi } from './sim/misi';
import { bacaAturan, jumlahUbah, keAturan, layarAturan } from './ui/aturan';
import { LayarBola, daftarTujuan, type Ragam } from './ui/bola-misi';
import { Bola } from './render/bola';
import { Kamera } from './render/kamera';
import { Lapis, bentukNegara, pakaiWarnaOperasi } from './render/lapis';
import { PetaGL, type Tema } from './render/peta';
import { aturPihak, aturWarna, lukisPion, lukisRinci } from './render/pion';
import { ARTI_NIAT, lukisTanda, lukisTerkepung } from './render/tanda';
import { el, getar, ikon, juta, ribu, tanggalPanjang, tombol } from './ui/dasar';
import { Laras } from './ui/laras';
import { FOKUS, bingkaiNegara, bukaDi, diserangAwal, kisah } from './ui/teater';
import { ARTI_SUMBER, lukisSumber } from './render/geografi';
import { tombolYakin } from './ui/yakin';
import { Satuan, bawahan, besarkan, jarak, jarakDari, lama as lamanya, luas, meriam, orang, satuan, tanggal, tank } from './sim/skala';
import { imbangKota, isiHasil, jadwalLaga, kabarLaga, letihkah, namaDukungan, sisaDukungan } from './ui/laga';
import { LayarKomando, kotakKomando } from './ui/komando';
import { baruMendarat, rencanaSiap } from './render/pulau';
import { DaftarFront } from './ui/front';
import { isiPeran, kabarPulau, kataBahaya, kataLadang, pelabuhanUngsi } from './ui/pulau';

type Alat = 'geser' | 'serang' | 'tahan' | 'udara';
const LAJU = [0, .62, 1.35, 3];
/** laju ke-4 "Tunggu": hari per detik selama tidak ada yang membutuhkan pemain, dan 1x begitu ada (sim/tempo.ts). Angka tetap: tidak ikut pengali tempo teater */
/** hanya teater yang waktunya diperlambat (skala.tempo) punya masa sepi untuk dilewati; di peta benua selalu ada garis yang bertempur, jadi Tunggu tidak pernah sempat cepat */ const bisaTunggu = () => !!T.komando && !!T.skala?.tempo;
const TUNGGU = 4, LAJU_TUNGGU = 1.4, SEBAB: Record<SebabHenti, string> = { armada: 'Armada mendekat', kontak: 'Kontak', mendarat: 'Pendaratan', terkepung: 'Terkepung', datang: 'Pasukan tiba', selesai: 'Serangan usai', kota: 'Kota berpindah tangan', kabar: '' };
/** peta satu kota boleh didekati lebih jauh: kompinya menjaga ruas jalan, bukan provinsi */
const zoomMaks = () => T.laga ? 3.3 : 2.6;
/** detik antar simpanan otomatis: saat perang berjalan, dan saat harinya diam (dijeda) */
const SIMPAN = 15, SIMPAN_DIAM = 45;
/** kotak kendali di atas peta, piksel CSS kanvas */
type Kotak = { x: number; y: number; w: number; h: number };

const setel30 = () => setel('gd-fps') === 1;
interface Contoh { p: P2[]; kota: string; dari: string; /** garis untuk dijaga, bukan panah serangan; `kota` lalu berisi tempatnya */ tahan?: boolean }

/** negara pemain di sebuah simpanan, yang teaternya bisa lain dari peta yang terpasang */
/** misi yang sedang berjalan di sebuah simpanan */
const misiBerkas = (f: Berkas) => { const q = /"Q":\{"id":"([\w-]+)"/.exec(f.json); return q ? cariMisi(q[1]) : undefined; };
const namaPemain = (f: Berkas) => { const m = misiBerkas(f); if (m) return m.judul; const k = cariSkenario(f.sk); return (k && (TEATER[k.teater]?.laga ? k.judul : namaZaman(k, f.pemain, new Date(f.tanggal)))) || 'Perang'; };
const namaPemerintah = (i: number) => NEGARA[i].pemerintah ?? `Pemerintah ${NEGARA[i].nama}`, namaTentara = (i: number) => NEGARA[i].tentara ?? NEGARA[i].nama;
/** "a", "a dan b", "a, b, dan c" */
const dan = (a: string[]) => a.length < 3 ? a.join(' dan ') : `${a.slice(0, -1).join(', ')}, dan ${a[a.length - 1]}`;
export class Permainan {
  akar: HTMLElement; D!: Dunia; peta!: PetaGL; lapis!: Lapis; K!: Kamera; sim: Sim | null = null; bola: Bola | null = null; audio = new Audio();
  laju = 1; jeda = false; alat: Alat = 'geser'; tema: Tema = 0; t = 0; lambat = 1; private rencana = 0; private kilat = new Float32Array(64); private umurKilat = new Map<number, number>(); private skala = 1; private laras = new Laras(); private aWarna = 0; private aHud = 0; private mode: 'muat' | 'menu' | 'pilih' | 'main' | 'akhir' = 'muat'; private aSimpan = 0;
  private ui!: HTMLElement; private hud: Record<string, HTMLElement> = {}; private kartu: HTMLElement | null = null; private kartuIsi: { jenis: string; id: number; segar: () => void; /** kartu sedang di halaman dalam: kembali ke halaman depannya dulu */ mundur?: () => void } | null = null; private pilihNat = 0; private antreKabar: HTMLElement[] = [];
  private tampilNum = { a: 0, b: 0 }; private akhirNanti = 0; private sibuk = false; private simpanLama: Berkas | undefined;
  /** simpanan perang lain yang harus digeser ke tempat "sebelumnya" saat perang baru pertama kali tersimpan */ private geser: Berkas | undefined; private hariSimpan = -1; private aCepat = -1e4; private tutur = '';
  /** keadaan jeda sebelum menu dibuka; dipulihkan lewat jalan mana pun menu ditutup */ private jedaSebelum: boolean | null = null;
  /** korps yang dipilih pemain sebagai satu kelompok; bertahan walau kartu ditutup */ private kelompok: number[] = [];
  /** latihan: 1 = menunggu panah pertama */ private latih = 0; /** ada jari di peta */ private jariDi = false; private contoh: Contoh | null = null; private tawarNetral = false; private ingatPelabuhan = 0;
  /** lama layar diam saat jeda, dan waktu animasi peta yang ikut berhenti */ private tDiam = 0; private aLukis = 0; private tPeta = 0; private kamLama = '';
  /** langkah kedua layar pilih: undefined = masih memilih negara, null = seluruh negara */ private pilihKom: string | null | undefined; private layarKom: LayarKomando | null = null; private front: DaftarFront | null = null; private tempo = new Tempo(); private sudahTunggu = false;
  private lembarHilang: HTMLElement | null = null; private jedaHilang = false; private tHilang = 0;

  constructor(akar: HTMLElement) { this.akar = akar; akar.classList.add('gd'); this.terapkan(); saatUbah(() => this.terapkan()); }
  /** setelan yang berlaku lewat kelas CSS atau nilai yang tersimpan di tempat lain */
  private terapkan() {
    const c = this.akar.classList, h = setel('gd-huruf'); c.toggle('huruf-kecil', h === 0); c.toggle('huruf-besar', h === 2); c.toggle('kidal', setel('gd-kidal') === 1); c.toggle('tenang', tenang()); c.toggle('aman', setel('gd-warna') === 1); this.tema = setel('gd-tema') as Tema;
    this.audio.setMuted(setel('gd-suara') === 0); this.audio.setVolume({ efek: kuat(setel('gd-vol-efek')), suasana: kuat(setel('gd-vol-suasana')), antarmuka: kuat(setel('gd-vol-antarmuka')) }); pakaiWarnaOperasi(setel('gd-warna') === 1); this.aWarna = 0; if (this.K) { this.K.kilat = tenang(); this.ukur(); } if (this.bola) this.bola.diam = tenang();
  }

  async jalan() {
    const u = el('u'), layar = el('div', 'muat', [el('b', '', 'Garis\nDepan'), el('i', '', [u]), el('span', '', 'Membuka lembar peta')]); layar.querySelector('b')!.style.whiteSpace = 'pre'; this.akar.append(layar); const maju = (n: number) => { u.style.width = `${Math.round(n * 100)}%`; };
    try {
      const cg = el('canvas', 'peta'), cl = el('canvas', 'lapis'); this.ui = el('div', 'hud'); { // peta yang paling mungkin dipakai langsung dimuat: milik perang yang tersimpan, atau yang terakhir dipilih
        const f = await lihatSimpanan(), id = (f && cariSkenario(f.sk)?.teater) ?? simp.get('gd-teater', 'eropa') as IdTeater; this.teater = TEATER[id] ? id : 'eropa'; }
      let t = pasangTeater(this.teater); try { this.D = await muatDunia(import.meta.env.BASE_URL, t.folder); } catch (e) { if (this.teater === 'eropa') throw e; console.error(e); t = pasangTeater(this.teater = 'eropa'); this.D = await muatDunia(import.meta.env.BASE_URL, t.folder); } this.skPilih = t.skenario[0]; maju(.35);
      this.K = new Kamera(this.D.km[0], this.D.km[1]); this.peta = new PetaGL(cg, this.D, import.meta.env.BASE_URL, t.folder); this.lapis = new Lapis(cl, this.K); this.lapis.gantiPeta(this.D); this.K.zMaks = zoomMaks(); this.K.longgar = T.laga ? .45 : 0; await this.peta.muat(n => maju(.35 + n * .65));
      Object.assign(this.peta, { padaHilang: () => this.petaHilang(), padaPulih: () => this.petaPulih(), padaGagal: () => this.petaGagal() });
      this.akar.prepend(cg, cl, this.ui); this.pasangInput(cl);
    } catch (e) {
      layar.replaceChildren(el('b', '', 'Peta gagal dibuka'), el('p', '', String((e as Error)?.message ?? e).includes('WebGL2') ? 'Perangkat ini tidak menyediakan WebGL2. Perbarui Android System WebView atau Chrome, lalu buka lagi.' : 'Berkas peta tidak terbaca. Tutup lalu buka lagi permainannya.')); console.error(e); return;
    }
    addEventListener('resize', () => this.ukur()); this.ukur(); layar.remove(); await this.bukaMenu(); let l = performance.now();
    const f = (n: number) => { const hemat = setel30(); if (hemat && n - l < 28) { requestAnimationFrame(f); return; } const jarak = n - l, dt = Math.min(.1, jarak / 1000), a = performance.now(); l = n; let lukis = false; try { lukis = this.bingkai(dt); } catch (e) { console.error(e); } if (lukis) this.adaptif(hemat ? jarak / 2 : jarak, performance.now() - a); else this.laras.lupakan(); requestAnimationFrame(f); }; requestAnimationFrame(f);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.simpanMendadak(); if (this.mode === 'main') this.setJeda(true); } }); addEventListener('pagehide', () => this.simpanMendadak());
    void document.fonts?.ready.then(() => this.ukurHalangan()); // lebar tulisan berubah begitu huruf aslinya terpasang
    // fase tangkap: kartu menghentikan perambatan. Konteks audio bisa ditangguhkan sistem kapan saja, jadi dibangunkan di tiap sentuhan, bukan sekali.
    addEventListener('keydown', e => this.tombolKeyboard(e)); addEventListener('pointerdown', () => this.audio.unlock(), true); for (const j of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'resize']) addEventListener(j, () => { this.tDiam = 0; }, { capture: true, passive: true });
  }
  /** Kamera boleh melewati tepi selatan peta setinggi deretan alat (px): tanpa itu front Mesir dan Libya selalu terkubur di bawah tombol. */
  private bawah = 0;
  private ukur() {
    const W = this.akar.clientWidth, H = this.akar.clientHeight, d = devicePixelRatio || 1; this.K.ukur(W, H, d); const luas = W > H;
    const F = !!T.front && this.mode === 'main'; /* daftar front ikut menempati sudut kiri atas */ this.K.tepi = luas ? F ? setel('gd-kidal') ? [20, 190, 84, 20] : [20, 20, 84, 190] : T.laga ? [96, 104, 16, 16] : [20, 20, 20, 20] : [F ? H < 700 ? 176 : 186 : 66, 10, 205, 10]; this.bawah = luas ? 70 : F ? 190 : 140; if (this.mode === 'pilih') this.bingkaiPilih(0); this.ukurHalangan();
  }

  /** Kotak kendali yang dihindari label peta. Dihitung saat tata letak berubah saja: layar, jeda, kartu, dan kabar. */
  private ukurHalangan() {
    const h = this.hud, o: Kotak[] = [], L = this.lapis as unknown as { halangan?: Kotak[] }; if (this.mode !== 'main' || !h.tgl) { L.halangan = o; return; } const a = this.akar.getBoundingClientRect();
    const kotak = (...e: (HTMLElement | null | undefined)[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of e) { const r = q?.getBoundingClientRect(); if (!r || !r.width) continue; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); } if (x1 > x0) o.push({ x: x0 - a.left, y: y0 - a.top, w: x1 - x0, h: y1 - y0 }); };
    kotak(h.tgl, h.a.closest('button')); if (!this.ui.classList.contains('usai')) { kotak(h.laju.parentElement); kotak(h.tahan, h.serang, h.udara, h.pasukan); if (this.jeda && !this.kartu) kotak(h.henti); } for (const q of this.antreKabar) if (!q.classList.contains('lama')) kotak(q); if (this.sim?.laga) { kotak(h.petunjuk); kotak(h.bilah); } if (this.front) { for (const b of this.front.el.children) kotak(b as HTMLElement); } if (h.babak?.textContent) kotak(h.babak); L.halangan = o;
    this.ui.classList.toggle('berkabar', this.antreKabar.some(q => !q.classList.contains('lama')));
  }
  /** Sesudah layar berganti, ketukan kedua dari ketuk ganda jatuh di tombol yang baru muncul di bawah jari. Perisai menelannya sampai layar baru sempat terlihat. */
  private perisai() {
    this.akar.querySelector('.perisai')?.remove(); const p = el('div', 'perisai'); p.addEventListener('pointerdown', e => { e.stopPropagation(); this.audio.unlock(); }); this.akar.append(p);
    // hitungan mulai sesudah bingkai pertama layar baru: di HP lambat pembukaan perang sendiri bisa lebih lama dari masa tunggunya
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => p.remove(), 420)));
  }

  // ------------------------------------------------------------ bingkai
  /** @returns apakah peta benar-benar digambar */
  private bingkai(dt: number): boolean {
    this.t += dt; if (this.mode === 'menu' || this.bola) { this.bola?.gambar(dt, this.t); if (this.mode === 'menu') { if (this.layarBola?.el.isConnected) this.layarBola.segar(); return false; } }
    const s = this.sim; if (!s) return false; if (this.peta.hilang) { this.petaHilang(); return false; } if (this.lembarHilang) this.petaPulih(); this.K.KH = this.D.km[1] + this.bawah / this.K.z; this.K.langkah(dt);
    if (this.mode === 'main') {
      const mau = this.lapis.sketsa || this.alat === 'udara' ? .14 : 1; this.lambat += (mau - this.lambat) * (1 - Math.exp(-dt * 9)); this.rencana += ((this.lapis.sketsa || this.alat === 'serang' || this.alat === 'tahan' ? 1 : 0) - this.rencana) * (1 - Math.exp(-dt * 8));
      const lj = (T.skala?.tempo ?? 1) * this.lambat * (s.laga?.gelap && this.laju < 3 ? .75 : 1); // malam pendek dan banyak yang diputuskan di dalamnya
      if (!this.jeda && !this.pembuka && this.laju === TUNGGU) { if (this.alat !== 'geser' || this.kartu || this.kelompok.length || this.jariDi) this.tempo.tahan(); const c = this.tempo.cepat, e = this.tempo.maju(s, dt, LAJU[1] * lj, LAJU_TUNGGU * this.lambat); if (e && e.x && SEBAB[e.sebab]) { const di = kotaDekat(s, e.x, e.y, 130); this.front?.tandai(!di ? SEBAB[e.sebab] : e.sebab === 'kota' ? `${di} ${s.kawan(s.pemain, s.milikDi(e.x, e.y)) ? 'direbut' : 'jatuh'}` : e.sebab === 'mendarat' ? `Mendarat di ${di}` : `${SEBAB[e.sebab]}: ${e.nama ?? di}`, e.x, e.y); } if (e?.sebab === 'armada') this.petunjuk(`Armada diperkirakan mendarat di ${e.nama} dalam seminggu. Siapkan pantai dan jalan mundurmu.`, 6000, false); if (this.tempo.tertahan && !this.sudahTunggu && !this.hud.petunjuk && !this.lapis.sketsa) { this.sudahTunggu = true; const r = rencanaSiap(s)[0]?.r; this.petunjuk(`Menunggu perintahmu${r ? `: ${r.nama}` : ''}. Waktu tetap 1× sampai ada serangan atau pendaratanmu yang berjalan.`, 7000, false); } if (c !== this.tempo.cepat) this.segarHud(); }
      else if (!this.jeda && !this.pembuka) { let h = Math.min(.24, dt * LAJU[this.laju] * lj); while (h > 1e-5) { const q = Math.min(.05, h); s.langkah(q); h -= q; } }
      if (this.tarikan) this.geserTepi(dt); this.kejadian(s); this.api(s, dt); if ((this.aHud += dt) > .2) { this.aHud = 0; this.segarHud(); } if ((this.aSimpan += dt) > (s.hari === this.hariSimpan ? SIMPAN_DIAM : SIMPAN) && !this.lapis.sketsa && !this.sibuk) { this.aSimpan = 0; void this.simpanKini(); }
      if (this.akhirNanti && (this.akhirNanti -= dt) <= 0) { this.akhirNanti = 0; this.layarAkhir(); return false; }
    }
    if (this.mode === 'main') this.front?.ikut(dt); else if (this.mode === 'pilih') this.layarKom?.ikut(this.K);
    if (s.laga) { const m = s.laga.gelap ? 1 : 0; this.malam = this.mode === 'main' ? Math.max(0, Math.min(1, this.malam + Math.sign(m - this.malam) * Math.min(Math.abs(m - this.malam), dt / 1.1))) : 0; }
    // negara yang menyerah memucat pelan lalu pulih (1,8 detik, paling terang seperlima): seluruh wilayah tidak pernah berganti warna dalam satu bingkai
    const menyala = this.umurKilat.size > 0; for (const [i, u] of this.umurKilat) { if (tenang()) { this.umurKilat.delete(i); this.kilat[i] = 0; continue; } const v = Math.min(1, (u + dt) / 1.8); this.kilat[i] = v < 1 ? .28 * Math.sin(Math.PI * v) ** 2 : 0; if (v < 1) this.umurKilat.set(i, u + dt); else this.umurKilat.delete(i); }
    // terjeda dan tidak ada yang bergerak: cukup 4 gambar per detik, baterai tidak terbakar untuk peta yang diam
    const K = this.K, L = this.lapis, kam = `${K.x},${K.y},${K.z}`; if ((this.mode === 'main' && !this.jeda) || kam !== this.kamLama || menyala || L.sketsa || L.hantu || L.bidik || this.akhirNanti) this.tDiam = 0; else this.tDiam += dt; this.kamLama = kam;
    if (this.tDiam > 1.5) { if ((this.aLukis += dt) < .25) return false; this.aLukis = 0; } else this.tPeta += dt;
    if ((this.aWarna -= dt) <= 0 || menyala) { this.aWarna = .4; const sisi = this.segarPihak(s); this.peta.setWarna(sisi, this.kilat, s.perang); }
    this.peta.unggah(s.M, s.hari, false, s.menyapu); this.peta.segarCuaca(s.cuaca, s.hari); const D = L.skala; L.tema = this.tema; L.efek.hemat = this.laras.hemat * [1, .4, 0][setel('gd-efek')]; L.satuan.hemat = this.laras.hemat < 1; this.ui.classList.toggle('terang', this.tema === 1 && (this.mode === 'main' || !!this.layarKom));
    this.ukurGpu(() => this.peta.gambar(K, { tema: this.tema, dingin: s.musim(), rencana: this.rencana, pilih: this.mode === 'pilih' ? this.pilihNat : 0, tebal: Math.max(1.9, Math.min(6.4, D * .15)), t: this.tPeta, dalam: 0, komando: this.layarKom ? 2 : 1, saya: this.mode === 'pilih' ? this.pilihNat : s.pemain, malam: s.laga ? this.malam * this.malam * (3 - 2 * this.malam) : 0 }, this.resolusi()));
    // ketajaman pion & teks tetap; hanya peta yang resolusinya menyesuaikan
    L.gambar(s, dt, Math.min(2.5, devicePixelRatio || 1)); return this.tDiam <= 1.5;
  }
  /** @returns pihak tiap negara di mata pemain: 0 kawan, 1 netral, 2 musuh */
  private segarPihak(s: Sim) { const p = this.mode === 'pilih' ? this.pilihNat : s.pemain, w = this.mode === 'pilih' ? this.aturan[5] : s.aturan?.warna ?? 0; if (aturWarna(p, w)) this.lapis.satuan.gantiWarna(); const sisi = (n: number) => p > 0 ? (s.kawan(n, p) ? 0 : s.musuh(n, p) ? 2 : 1) : 1; if (aturPihak(setel('gd-warna') ? NEGARA.map((_, i) => sisi(i)) : null)) this.lapis.satuan.gantiWarna(); return sisi; }
  /** 0 siang, 1 malam di peta kota; beralih kira-kira satu detik */ private malam = 0;
  private resolusi() { return Math.min(2, devicePixelRatio || 1) * this.skala; }
  /** turunkan resolusi peta bila GPU terbukti tidak sanggup, naikkan lagi bila longgar (lihat ui/laras.ts) */
  private adaptif(jarak: number, kerja: number) { this.laras.catat(jarak, kerja, this.gpuMs); this.gpuMs = undefined; this.skala = this.laras.skala; }
  private gpuX: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null | undefined; private gpuQ: WebGLQuery | null = null; private gpuMs: number | undefined; private gpuKe = 0;
  /** waktu GPU sungguhan bila peramban mengizinkan; satu kueri tiap beberapa bingkai supaya pengukurannya sendiri tidak membebani */
  private ukurGpu(lukis: () => void) {
    const gl = this.peta.gl; if (this.gpuX === undefined) this.gpuX = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.gpuX; const X = this.gpuX;
    if (X && this.gpuQ && gl.getQueryParameter(this.gpuQ, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(X.GPU_DISJOINT_EXT)) this.gpuMs = gl.getQueryParameter(this.gpuQ, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(this.gpuQ); this.gpuQ = null; }
    const ukur = X && !this.gpuQ && ++this.gpuKe % 4 === 0; if (ukur) { this.gpuQ = gl.createQuery(); if (this.gpuQ) gl.beginQuery(X.TIME_ELAPSED_EXT, this.gpuQ); } lukis(); if (ukur && this.gpuQ) gl.endQuery(X.TIME_ELAPSED_EXT);
  }

  // ------------------------------------------------------------ konteks WebGL hilang
  private petaHilang() {
    if (this.lembarHilang || this.mode === 'menu' || this.mode === 'muat') return; this.jedaHilang = this.jeda; this.batalSketsa(); const ket = el('p', '', 'Sebentar lagi siap.'); if (this.mode === 'main') { ket.textContent = tr('Perang berhenti sebentar.'); void this.simpanKini().then(ok => { ket.textContent = tr(ok ? 'Perang berhenti sebentar dan sudah disimpan.' : 'Perang berhenti sebentar, tetapi belum tersimpan.'); }); this.setJeda(true); }
    const l = this.lembarHilang = el('div', 'pulih', [el('b', '', 'Memulihkan peta'), ket]); l.setAttribute('role', 'status'); this.akar.append(l); this.tHilang = window.setTimeout(() => this.petaGagal(), 15000);
  }
  private petaPulih() {
    this.gpuX = undefined; this.gpuQ = null; if (this.sim) this.peta.unggah(this.sim.M, this.sim.hari, true); this.aWarna = 0; this.tDiam = 0; this.laras.lupakan(); clearTimeout(this.tHilang);
    if (!this.lembarHilang) return; this.lembarHilang.remove(); this.lembarHilang = null; if (this.mode === 'main') this.setJeda(this.jedaHilang || document.hidden);
  }
  private petaGagal() {
    clearTimeout(this.tHilang); if (this.mode === 'menu' || this.mode === 'muat') return; if (!this.lembarHilang) this.petaHilang();
    const ket = el('p', '', 'Muat ulang permainannya.'); void this.simpanKini().then(ok => { ket.textContent = tr(ok ? 'Muat ulang permainannya. Perangmu sudah disimpan.' : 'Perang ini belum tersimpan. Kosongkan sedikit ruang penyimpanan HP sebelum memuat ulang.'); });
    this.lembarHilang!.replaceChildren(el('b', '', 'Peta tidak bisa dipulihkan'), ket, tombol('utama', [el('span', '', 'Muat ulang'), ikon('panah')], () => void this.simpanKini().finally(() => location.reload())));
  }

  /** titik garis depan yang baru saja bertempur: mesin melaporkannya sesekali saja, jadi diingat beberapa detik */ private panas: { x: number; y: number; e: number; t: number }[] = []; private gemuruh = 0;
  /** tempat sebuah bunyi di telinga: kiri-kanan menurut layar, dan sejauh apa dari tengahnya atau dari ketinggian kamera */
  private letak(x: number, y: number) { const [px, py] = this.K.kePx(x, y), a = px / this.K.W * 2 - 1, b = py / this.K.H * 2 - 1; return { pan: Math.max(-1, Math.min(1, a)), jauh: Math.min(1, Math.max(0, Math.hypot(a, b) - .5) * .6 + Math.max(0, 1 - this.lapis.skala / 22) * .8) }; }
  /** Pertempuran yang terlihat dan terdengar. Hanya hiasan: acaknya sendiri, dan tidak pernah menyentuh mesin perang. */
  private api(s: Sim, dt: number) {
    if (this.jeda) return; const a = s.api, E = this.lapis.efek, K = this.K, P = this.panas; for (const q of P) q.t += dt; for (let i = 0; i < a.length; i += 3) P.push({ x: a[i], y: a[i + 1], e: a[i + 2], t: 0 }); a.length = 0;
    const lihat = (x: number, y: number) => { const [px, py] = K.kePx(x, y); return px > 0 && py > 0 && px < K.W && py < K.H; }, di = (this.panas = P.filter(q => q.t < 3).slice(-160)).filter(q => lihat(q.x, q.y)), seru = s.U.filter(u => u.tempur > .22 && lihat(u.x, u.y));
    let jumlah = 0; for (const u of seru) jumlah += Math.min(1, u.tempur); const kira = di.length || jumlah ? Math.min(1, .15 + jumlah / 7) * Math.min(1, .3 + this.lapis.skala / 40) : this.panas.length ? .06 : 0; this.gemuruh += (kira - this.gemuruh) * (1 - Math.exp(-dt * 1.4)); this.audio.setIntensity(this.gemuruh < .02 ? 0 : this.gemuruh);
    const kali = E.hemat * dt, dekat = this.lapis.skala >= 9, acak = () => Math.random() - .5;
    if (di.length && Math.random() < Math.min(7, 1.5 + di.length * .5) * kali) {
      const q = di[Math.floor(Math.random() * di.length)], sebar = s.laga ? 14 : 34, x = q.x + acak() * sebar, y = q.y + acak() * sebar;
      if (!dekat || Math.random() < .5) E.artileri(x, y); else { E.ledak(x, y, .55 + .5 * Math.min(1, q.e)); this.audio.boom(.2 + .5 * Math.min(1, q.e), this.letak(x, y)); }
    }
    if (dekat && seru.length && Math.random() < Math.min(8, jumlah * 1.6) * kali) { const u = seru[Math.floor(Math.random() * seru.length)], besar = u.tipe === 'arm' || Math.random() < .3; E.tembak(u.x, u.y, u.hx, u.hy, besar); if (besar) this.audio.meriam(this.letak(u.x, u.y)); else this.audio.senapan(this.letak(u.x, u.y)); }
  }

  // ------------------------------------------------------------ kejadian
  /** pulau-pulau kecil milik sekutu jatuh beruntun: cukup satu berita tiap dua pekan */ private aSisa = -99;
  /** kabar inisiatif korps dijarangkan supaya kepungan besar tidak membanjiri layar */ private niatTerakhir = -9;
  private kejadian(s: Sim) {
    if (!s.kej.length) return; const p = s.pemain, kej = s.kej.splice(0);
    // beberapa pernyataan perang dari satu negara pada hari yang sama dibaca sebagai satu berita
    const maklumat = new Map<number, number[]>(); for (const e of kej) if (e.t === 'perang') maklumat.set(e.a, [...(maklumat.get(e.a) ?? []), e.b]);
    for (const e of kej) {
      switch (e.t) {
        case 'kota': { const k = s.D.kota[e.kota]; if (s.laga?.A.garis.some(g => g.nama === k.n)) break; /* diberitakan sebagai garis */ const kami = s.kawan(e.ke, p), lawan = s.kawan(e.dari, p); if (!kami && !lawan) break; if (s.laga) { const h = this.kabarKota.get(k.n); if (h !== undefined && s.hari - h < 8) break; } if (k.p > 350 || s.N.some(n => n.ibu === e.kota)) { if (s.laga) this.kabarKota.set(k.n, s.hari); this.kabar(kami ? `${k.n} direbut` : `${k.n} jatuh`, e.x, e.y, !kami); this.lapis.efek.letus(e.x, e.y, kami ? `${k.n} direbut` : `${k.n} jatuh`, kami ? '#fff' : '#ffc0b2'); if (kami) { this.audio.sting('capture'); getar(18); } } break; }
        case 'kepung': { const kami = s.kawan(e.nat, p); if (e.jiwa < (T.skala?.kepung ? T.skala.kepung * .3 : 30000) || (!kami && !s.musuh(e.nat, p)) || s.pulau && s.U.some(u => u.nat === e.nat && Math.hypot(u.x - e.x, u.y - e.y) < 200 && (s.berlayar(u) || baruMendarat(s, u)))) break; const uk = s.laga && s.U.filter(u => u.nat === e.nat).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (uk) { this.kabarKepung(s, e.x, e.y, uk.nama, kami); this.audio.sting('moment'); getar([20, 40, 20]); break; } this.lapis.efek.letus(e.x, e.y, `${ribu(orang(e.jiwa))} terkepung`, kami ? '#ffc0b2' : '#fff'); if (!this.front) this.kabar(kami ? `${juta(orang(e.jiwa))} pasukan ${NEGARA[e.nat].sifat} terkepung` : `${juta(orang(e.jiwa))} musuh terkepung`, e.x, e.y, kami); this.audio.sting('moment'); getar([20, 40, 20]); break; }
        case 'tawan': { this.lapis.efek.letus(e.x, e.y, `${ribu(orang(e.jiwa))} ditawan`, s.kawan(e.nat, p) ? '#ffc0b2' : '#fff', false, 2); break; }
        case 'hancur': this.lapis.efek.ledak(e.x, e.y, 1.3); this.audio.boom(.8, this.letak(e.x, e.y)); break;
        case 'perang': { this.aWarna = 0; const l = maklumat.get(e.a); if (!l) break; maklumat.delete(e.a); this.kabar(`${NEGARA[e.a].nama} menyatakan perang pada ${dan(l.map(i => NEGARA[i].nama))}`, 0, 0, l.includes(p)); break; }
        case 'ibu': { const k = s.D.kota[e.ke]; if (!k) break; const kami = s.kawan(e.nat, p); if (!kami && !s.musuh(e.nat, p)) break; this.lapis.efek.letus(k.x, k.y, `Ibu kota baru: ${k.n}`, kami ? '#ffc0b2' : '#fff', true, 4); this.kabar(`${namaPemerintah(e.nat)} pindah ke ${k.n}`, k.x, k.y, e.nat === p); break; }
        case 'runtuh': { this.umurKilat.set(e.nat, 0); this.kabar(`${namaTentara(e.nat)} menyerah`, 0, 0, s.kawan(e.nat, p)); const n = s.N[e.nat]; if (n.ibu >= 0) { const k = s.D.kota[n.ibu]; this.lapis.efek.letus(k.x, k.y, `${NEGARA[e.nat].nama} menyerah`, '#fff', true, 4); } this.audio.sting('moment'); break; }
        case 'selesai': if (e.nat === p) this.kabar(!e.kota ? 'Serangan mencapai tujuan' : e.rebut ? `Serangan ke ${e.kota} tuntas` : e.darat ? `Pasukan mendarat di dekat ${e.kota}` : `Serangan berhenti di dekat ${e.kota}`, 0, 0, false); break;
        case 'mandek': if (e.nat === p) { const o = s.O.find(q => q.id === e.op); this.kabar(o?.kota ? o.len - o.maju < 30 ? `Serangan tertahan di tepi ${o.kota}` : `Serangan ke ${o.kota} tertahan` : 'Serangan tertahan', o?.ux ?? 0, o?.uy ?? 0, true); } break;
        case 'mendarat': if (s.kawan(e.nat, p) || s.musuh(e.nat, p)) { this.lapis.efek.letus(e.x, e.y, `${NEGARA[e.nat].nama} mendarat`); if (!this.front) this.kabarDarat(s, e.nat, e.x, e.y); /* di teater berdaftar front, barisnya yang memberitakan */ } break;
        case 'minta': if (e.nat === p) this.kartuMinta(e.ke); break;
        case 'udara': { const u = s.terdekat(e.nat, e.x, e.y, 900)[0]; this.lapis.efek.serbu(u?.x ?? e.x - 300, u?.y ?? e.y - 200, e.x, e.y, NEGARA[e.nat].aksen); if (e.nat === p) { this.audio.plane(); setTimeout(() => { if (!this.jeda && this.sim === s) for (let i = 0; i < 3; i++) setTimeout(() => this.audio.boom(.8, this.letak(e.x, e.y)), i * 170); }, 1300); } break; }
        case 'niat': { if (s.hari - this.niatTerakhir < (s.laga ? 3 : 1.5)) break; const u = s.uMap.get(e.u); if (!u) break; this.niatTerakhir = s.hari; this.kabar(e.niat === 'terobos' ? `${u.nama} menerobos kepungan` : `${u.nama} mundur sebelum terkepung`, e.x, e.y, true); break; }
        case 'lapor': if (e.nat !== p) break; if (e.teks.startsWith('Perlawanan ') && !e.teks.includes(NEGARA[p].sifat)) { if (s.hari - this.aSisa < 14 && s.hari >= this.aSisa) break; this.aSisa = s.hari; } this.kabar(e.teks, e.x ?? 0, e.y ?? 0, false); break;
        case 'keluar': if (!s.laga) { this.kejadianPulau(s, e); break; } this.kejadianLaga(s, e); break;
        case 'garis': case 'lepas': case 'tembak': this.kejadianLaga(s, e); break;
        case 'ladang': case 'garnisun': case 'gagalDarat': case 'berangkat': this.kejadianPulau(s, e); break;
        case 'akhir': this.hasil = e.menang; this.akhirNanti = e.menang || s.laga || s.peran?.X.hasil || s.misi ? 2.4 : 4.6; if (s.laga || s.peran?.X.hasil || s.misi?.X.hasil) this.tutupKendali(); else if (!e.menang) this.saksikanKalah(s); break;
        case 'operasi': break;
      }
    }
    // korps yang lenyap memudar, tidak berkedip hilang
    for (const [i, u] of this.lama) if (!s.uMap.has(i)) this.lapis.catatHilang(u); this.lama = new Map(s.U.map(u => [u.id, u]));
  }
  /** pertempuran kota: garis bernama, satuan yang keluar, tembakan bantuan */
  private kejadianLaga(s: Sim, e: KejadianLaga) {
    const k = kabarLaga(s, e), E = this.lapis.efek; if (k) this.kabar(k.teks, e.x, e.y, k.genting);
    if (e.t === 'lepas') { const R = this.lapis.rupa, g = s.laga!.A.garis.find(q => q.nama === e.nama); if (g) R.lepasan = { p: g.p, t: 0 }; if (e.ke) R.denyut = { nama: e.ke, t: 6 }; this.audio.sting('moment'); getar([20, 40, 20]); }
    else if (e.t === 'garis') { if (e.jatuh && k!.genting && e.nama === s.laga!.A.garis[s.laga!.A.garis.length - 1].nama) this.tanyaAkhir(s); E.letus(e.x, e.y, k!.teks, k!.genting ? '#ffc0b2' : '#fff', false, 3.4); this.audio.sting(k!.genting ? 'moment' : 'capture'); getar(24); }
    else if (e.t === 'tembak') { this.lapis.rupa.medan.tembakan(e); if (e.jenis === 'udara') this.audio.plane(); else this.audio.boom(.6, this.letak(e.x, e.y)); }
  }
  /** ladang, garnisun kecil, pendaratan yang gagal, dan pengungsian */
  private kejadianPulau(s: Sim, e: Parameters<typeof kabarPulau>[1]) {
    const k = kabarPulau(s, e); if (!k) return; const milik = s.komando ? s.komando.di(e.x, e.y) : e.nat === s.pemain; if (!(k.genting && milik && this.front?.tandai(k.teks, e.x, e.y))) this.kabar(k.teks, e.x, e.y, k.genting && milik); if (k.peta) this.lapis.efek.letus(e.x, e.y, k.peta, k.genting ? '#ffc0b2' : '#fff');
    if (e.t === 'ladang' && e.st !== 'direbut') { this.audio.boom(.3); if (s.kawan(e.nat, s.pemain)) getar(24); }
  }
  /** tempat yang baru diberitakan jatuh atau direbut: tidak diulang dalam dua hari kalender */ private kabarKota = new Map<string, number>();
  private barisKepung: { t: string; nama: Set<string>; hari: number } | null = null;
  /** paling banyak satu berita kepungan: yang menyusul digabung ke baris yang sama */
  private kabarKepung(s: Sim, x: number, y: number, nama: string, kami: boolean) {
    const q = this.barisKepung, i = q ? this.antreKabar.findIndex(b => b.textContent === tr(q.t) && !b.classList.contains('lama')) : -1, di = kotaDekat(s, x, y, 70), L = kami && q && i >= 0 && s.hari - q.hari < 4 ? q.nama.add(nama) : new Set([nama]);
    if (!kami && q && i >= 0) return; if (i >= 0) this.antreKabar.splice(i, 1)[0].remove(); const t = L.size > 1 ? `${L.size} ${satuan()} terkepung` : `${nama} terkepung${di ? ` di ${di}` : ''}`; if (kami) this.barisKepung = { t, nama: L, hari: s.hari }; this.lapis.efek.letus(x, y, 'terkepung', kami ? '#ffc0b2' : '#fff'); this.kabar(t, x, y, kami);
  }
  /** Garis terakhir lepas: waktu berhenti sekali, dan pemain memilih di peta. */
  private tanyaAkhir(s: Sim) {
    const X = s.laga!.X, sisa = () => s.U.filter(u => u.nat === s.pemain && !u.keluar).map(u => u.id); if (X.sudah.includes('tanya') || !sisa().length) return; X.sudah.push('tanya'); this.batalSketsa(); this.tutupKartu(); if (this.alat !== 'geser') this.pakai(this.alat); this.lepasKelompok();
    this.hud.tanya = el('div', 'tanya', [el('p', '', 'Garis terakhir lepas. Tarik yang tersisa?'), el('div', '', [tombol('ya', 'Keluar kota', () => { this.tutupTanya(); this.tarikKelompok(sisa()); }), tombol('', 'Bertahan terus', () => this.tutupTanya())])]); this.hud.tanya.setAttribute('role', 'alertdialog'); this.hud.tanya.setAttribute('aria-label', tr('Garis terakhir lepas')); this.ui.append(this.hud.tanya); this.ui.classList.add('bertanya'); this.setJeda(true);
    const U = s.U.filter(u => u.nat === s.pemain && !u.keluar), X0 = U.map(u => u.x), Y0 = U.map(u => u.y); this.K.bingkai(Math.min(...X0) - 170, Math.min(...Y0) - 170, Math.max(...X0) + 170, Math.max(...Y0) + 170, .8); // yang tersisa terlihat saat ditanya
  }
  private tutupTanya() { if (!this.hud.tanya) return; this.hud.tanya.remove(); delete this.hud.tanya; this.ui.classList.remove('bertanya'); this.setJeda(false); }
  /** semua kendali disingkirkan sebelum layar akhir */
  private tutupKendali() { this.tutupTanya(); this.batalSketsa(); this.tutupKartu(); this.kelompok = []; this.segarBilah(); this.alat = 'geser'; this.contoh = null; this.latih = 0; this.lapis.hantu = null; this.petunjuk(''); this.ui.classList.add('usai'); this.ukurHalangan(); }
  /** Kalah: singkirkan kendali dan perlihatkan negeri yang diambil alih sebelum layar akhir menutup peta. */
  private saksikanKalah(s: Sim) {
    this.tutupKendali(); this.laju = 2; this.setJeda(false);
    const g = s.D.gw; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const ibu = s.N[s.pemain].ibu, k = ibu >= 0 ? s.D.kota[ibu] : null; for (let i = 0; i < s.D.n; i++) if (s.D.walk[i] && s.M.inti[i] === s.pemain) { const x = i % g * 10, y = ((i / g) | 0) * 10; if (k && Math.hypot(x - k.x, y - k.y) > 700) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 > x0) this.K.bingkai(x0 - 60, y0 - 60, x1 + 60, y1 + 60, 1.3);
  }
  /** wilayah muson tempat pasukan sendiri berada: sedang hujan atau tidak. Kosong = belum pernah diperiksa */ private hujan = new Map<number, boolean>(); private aMusim = -9;
  /** Hujan muson cukup diberitakan sekali saat mulai, dan hanya di wilayah tempat pasukan sendiri berada. */
  private beritaMusim(s: Sim) {
    const C = s.cuaca, D = s.D; if (!C || !D.muson || s.hari - this.aMusim < 3) return; const awal = this.aMusim < 0; this.aMusim = s.hari; const W = new Map<number, [n: number, b: number, x: number, y: number]>();
    for (const u of s.U) if (u.nat === s.pemain && u.keadaan !== 'laut') { const i = s.sel(u.x, u.y), w = D.muson[i]; if (!w) continue; const q = W.get(w) ?? [0, 0, 0, 0]; q[0]++; q[1] += C.basah(i); q[2] += u.x; q[3] += u.y; W.set(w, q); }
    for (const [w, [n, b, x, y]] of W) { const v = b / n, d = this.hujan.get(w), kini = d ? v > .34 : v > .52; this.hujan.set(w, kini); if (kini && d === false && !awal && n > 1) { this.kabar(`Musim hujan mulai di ${D.namaMuson?.[w - 1] ?? 'sini'}`, x / n, y / n, false); return; } }
  }
  private lama = new Map<number, Korps>(); private hasil = false;
  /** Pendaratan menyebut tempatnya. Yang jatuh dalam tiga hari dari negara yang sama digabung ke satu baris, paling banyak tiga tempat. */
  private barisDarat = new Map<number, { t: string; tempat: string[]; hari: number }>();
  private kabarDarat(s: Sim, nat: number, x: number, y: number) {
    const kota = kotaDekat(s, x, y, 260), M = NEGARA[nat].nama, q = this.barisDarat.get(nat), i = q && s.hari - q.hari < 3 && q.tempat.length < 3 ? this.antreKabar.findIndex(b => b.textContent === tr(q.t) && !b.classList.contains('lama')) : -1; let tempat = kota ? [kota] : [];
    if (q && i >= 0) { if (!kota || q.tempat.includes(kota)) return; tempat = [...q.tempat, kota]; this.antreKabar.splice(i, 1)[0].remove(); }
    const t = tempat.length ? `${M} mendarat di dekat ${dan(tempat)}` : `${M} mendarat di pantai`; this.barisDarat.set(nat, { t, tempat, hari: i >= 0 ? q!.hari : s.hari }); this.kabar(t, x, y, s.musuh(nat, s.pemain));
  }
  /** jeda sendiri paling sering tiap 5 detik main, supaya pemain sempat menjalankan waktu lagi */ private tJedaKabar = -9;
  private kabar(t: string, x: number, y: number, genting: boolean) {
    const w = this.hud.kabar; if (!w) return; if (this.antreKabar.some(b => b.textContent === tr(t) && !b.classList.contains('lama'))) return; const b = tombol(genting ? 'genting' : '', t, () => { if (x) this.K.terbang(x, y, Math.max(this.K.z, this.front ? .5 : .9)); }); w.prepend(b); const jk = setel('gd-jeda-kabar'); if ((jk === 2 || jk === 1 && genting) && !this.jeda && !this.pembuka && this.mode === 'main' && this.t - this.tJedaKabar > 5) { this.tJedaKabar = this.t; this.setJeda(true); } this.antreKabar.unshift(b); for (const l of this.antreKabar.splice(this.front ? 1 : this.K.H < 700 ? 2 : 3)) l.remove(); this.ukurHalangan(); setTimeout(() => { b.classList.add('lama'); this.ukurHalangan(); setTimeout(() => { b.remove(); this.antreKabar = this.antreKabar.filter(q => q !== b); this.ukurHalangan(); }, 550); }, 6500);
  }

  // ------------------------------------------------------------ menu
  /** @param perang langsung ke daftar perang, dipakai tombol kembali dari layar pilih negara */
  async bukaMenu(perang = false) {
    if (this.mode === 'menu') return; if (this.mode !== 'muat') this.perisai(); this.mode = 'menu'; this.umurKilat.clear(); this.kilat.fill(0); this.tutur = ''; this.tutupKartu(); clearTimeout(this.tPetunjuk); this.lembarHilang?.remove(); this.lembarHilang = null; clearTimeout(this.tHilang); this.hud = {}; this.ui.replaceChildren(); this.ui.className = 'hud'; this.pembuka = null; this.sim = null; this.kelompok = []; this.latih = 0; this.contoh = null; this.lapis.hantu = null; this.audio.setIntensity(0); this.audio.tidur();
    this.layarBola = null; this.bola?.buang(); this.bola = null; this.akar.querySelectorAll('canvas.bola, .akhir').forEach(e => e.remove()); const cv = el('canvas', 'bola'); this.akar.insertBefore(cv, this.ui); try { this.bola = new Bola(cv, import.meta.env.BASE_URL, FOKUS[this.teater]); this.bola.diam = tenang(); } catch (e) { console.error(e); cv.remove(); }
    const [f, f0] = await Promise.all([lihatSimpanan(), lihatSebelumnya()]); if (this.mode !== 'menu') return; this.simpanLama = f; this.simpanDulu = f0; this.ukurHalangan(); if (perang) this.tampilPerang(); else this.tampilMenu();
  }
  private tampilMenu() {
    const f = this.simpanLama, f0 = this.simpanDulu; if (this.bola) this.bola.ringkas = false; this.ui.querySelector('.menu')?.remove(); const m = el('div', this.bola ? 'menu' : 'menu polos'); const j = el('h1', 'judul', 'Garis\nDepan'); j.style.whiteSpace = 'pre'; m.append(j);
    const b = el('div', 'menu-bawah');
    if (f) { const l = tombol('utama', [el('span', '', 'Lanjutkan'), el('small', '', `${namaPemain(f)}\n${tanggalPanjang(new Date(f.tanggal))}`)], () => void this.lanjut(f, l)); l.querySelector('small')!.style.whiteSpace = 'pre'; b.append(l, el('div', 'menu-baris', [tombol('tautan', 'Misi', () => this.tampilPerang('misi')), tombol('tautan', 'Perang bebas', () => this.tampilPerang('bebas'))])); }
    else b.append(el('p', '', 'Tarik panah di peta. Pasukanmu yang menembus garisnya.'), tombol('utama', [el('span', '', 'Mulai misi'), ikon('panah')], () => this.tampilPerang('misi')), tombol('tautan', 'Perang bebas', () => this.tampilPerang('bebas')));
    b.append(el('div', 'menu-baris', [tombol('tautan', 'Setelan', () => this.bukaSetelan()), tombol('tautan', 'Mode giliran 2–8 pemain', () => { location.hash = '#klasik'; })]));
    // perang yang tergeser oleh perang baru masih bisa dibuka sekali; bertukar tempat, jadi yang sekarang pun tidak hilang
    if (f0) { const k = cariSkenario(f0.sk)?.teater, l = tombol('tautan', `Kembali ke perang ${namaPemain(f0)}${k && k !== this.teater && !TEATER[k]!.laga ? ` di ${TEATER[k]!.nama}` : ''}, ${tanggalPanjang(new Date(f0.tanggal))}`, () => void this.lanjut(f0, l, true)); b.insertBefore(l, b.lastChild); } m.append(b); this.ui.append(m);
  }
  // ------------------------------------------------------------ setelan
  private layarSetel: HTMLElement | null = null;
  bukaSetelan() {
    if (this.layarSetel || this.sibuk) return; this.audio.sting('click'); const utama = this.mode === 'menu';
    const L = this.layarSetel = layarSetelan({
      tutup: () => this.tutupSetelan(), klik: () => this.audio.sting('click'), gantiBahasa: b => void this.gantiBahasa(b),
      contoh: (k: Kunci) => { if (k === 'gd-vol-efek') { this.audio.boom(.6); } else if (k === 'gd-vol-antarmuka') this.audio.sting('order'); else this.audio.contohSuasana(); },
      bagikan: async () => { if (!utama) await this.simpanKini(false); const [kini, dulu] = await Promise.all([lihatSimpanan(), lihatSebelumnya()]), setelan: Record<string, string> = {}; for (const k of Object.keys(localStorage)) if (k.startsWith('gd-')) setelan[k] = localStorage.getItem(k)!; await serahkan(`garis-depan-${new Date().toISOString().slice(0, 10)}.json`, tulisCadangan({ kini, dulu, setelan })); },
      data: utama ? {
        ambil: async () => {
          const t = await mintaBerkas(BATAS); if (t === null) return 'batal'; let c: ReturnType<typeof bacaCadangan>; try { c = bacaCadangan(t); } catch (e) { console.warn(e); return 'salah'; }
          return { ringkas: c.kini ? `Berisi perang ${namaPemain(c.kini)}, ${tanggalPanjang(new Date(c.kini.tanggal))}.` : 'Berkas ini tidak berisi perang, hanya rekor dan setelan.', pasang: async () => { await pasangCadangan(c.kini, c.dulu); for (const [k, v] of Object.entries(c.setelan)) simp.set(k, v); this.simpanLama = c.kini; this.simpanDulu = c.dulu; siarkan(); await this.gantiBahasa(simp.get('gd-bahasa', 'id') === 'en' ? 'en' : 'id'); } };
        },
        hapus: async () => { await pasangCadangan(undefined, undefined); for (const k of Object.keys(localStorage)) if (k.startsWith('gd-')) localStorage.removeItem(k); location.reload(); },
      } : undefined,
    }); this.akar.classList.add('menyetel'); this.akar.append(L); L.querySelector<HTMLElement>('.balik')!.focus({ preventScroll: true });
  }
  private tutupSetelan() { this.layarSetel?.remove(); this.akar.classList.remove('menyetel'); this.layarSetel = null; if (this.mode === 'main' && this.kartuIsi?.jenis === 'menu') this.gambarUlang(); }
  /** HUD dan kartu jeda dibuat lagi sesudah bahasa atau warna berganti; keadaan jeda sebelum menu dibuka tetap diingat */
  private gambarUlang() { const s = this.sim!, j = this.jedaSebelum ?? this.jeda; this.tutupKartu(); this.segarPihak(s); this.buatHud(); this.segarFront(s); this.setJeda(j); this.kartuMenu(); this.jedaSebelum = j; }
  /** Semua tulisan digambar ulang dalam bahasa baru; perangnya sendiri tidak tersentuh. */
  private async gantiBahasa(b: Bahasa) {
    try { await pilihBahasa(b); } catch (e) { console.error(e); return; } simp.set('gd-bahasa', b); const y = this.layarSetel?.querySelector('.setelan-isi')?.scrollTop ?? 0;
    if (this.mode === 'main') this.gambarUlang(); else if (this.mode === 'menu') this.tampilMenu();
    if (this.layarSetel) { this.layarSetel.remove(); this.layarSetel = null; this.bukaSetelan(); this.akar.querySelector('.setelan-isi')!.scrollTop = y; }
  }
  private layarBola: LayarBola | null = null; private ragam: Ragam = 'misi'; private pilihBola: Record<Ragam, string> = { misi: simp.get('gd-bola', 'vyborg'), bebas: '' };
  /** Misi dan perang bebas, dipilih langsung di bola dunia. */
  private tampilPerang(ragam: Ragam = this.ragam) {
    if (this.sibuk) return; if (!this.ui.querySelector('.menu.perang')) this.perisai(); this.ui.querySelector('.menu')?.remove(); this.ragam = ragam;
    const L = this.layarBola = new LayarBola(this.bola, { tutup: () => this.tampilMenu(), klik: () => this.audio.sting('click'), perang: k => this.bukaPilih(k), pindah: (r, id) => { this.ragam = r; this.pilihBola[r] = id; if (r === 'misi') simp.set('gd-bola', id); },
      mulai: m => { const b: HTMLElement = this.tombolMulai([el('span', '', 'Mulai'), ikon('panah')], () => void this.bukaMisi(m)); return b; } }, ragam, this.pilihBola[ragam] || (ragam === 'bebas' ? this.skPilih.teater : '')); this.ui.append(L.el); L.segar();
  }
  private async bukaMisi(m: Misi) {
    if (this.sibuk || this.mode !== 'menu') return; this.sibuk = true;
    try { const k = cariSkenario(m.sk)!; await this.pasangPeta(k.teater); this.skPilih = k; const s = new Sim(this.D, k, BENIH_MISI); mulaiMisi(s, m); this.masukPeta(); this.masukPerang(s); this.audio.sting('start'); }
    catch (e) { console.error(e); this.petunjuk('Peta itu tidak bisa dimuat', 3000); } finally { this.sibuk = false; }
  }
  private masukPeta() { const m = this.ui.querySelector('.menu'); m?.classList.add('pergi'); setTimeout(() => m?.remove(), 460); if (this.bola) { this.bola.masuk = .001; const b = this.bola; setTimeout(() => { if (this.bola === b) { b.buang(); this.bola = null; } }, 1050); } this.audio.unlock(); }
  private simpanDulu: Berkas | undefined;
  private async lanjut(f: Berkas, b: HTMLElement, tukar = false) {
    if (this.sibuk || this.mode !== 'menu') return; this.sibuk = true;
    try { const k = cariSkenario(f.sk); if (!k) throw new Error(`skenario ${f.sk} tidak dikenal`); await this.pasangPeta(k.teater); this.skPilih = k; const s = await muat(this.D, f); if (tukar) await tukarSimpanan(); if (this.mode !== 'menu') return; if (s.usai) s.teruskan(); this.masukPeta(); this.masukPerang(s, false); }
    catch (e) { console.error(e); b.replaceWith(el('p', '', tukar ? 'Perang itu tidak bisa dibuka lagi.' : 'Simpanan ini tidak bisa dibuka lagi. Mulai perang baru untuk menggantinya.')); } finally { this.sibuk = false; }
  }

  // ------------------------------------------------------------ pilih negara
  private skPilih: Skenario = SKENARIO[0]; private sulit = +simp.get('gd-sulit', '1');
  private aturan = bacaAturan();
  private bukaPilih(k: Skenario) { if (this.mode !== 'menu' || this.sibuk) return; this.perisai(); this.masukPeta(); this.mode = 'pilih'; void this.gantiSk(k, true); }
  /** teater yang petanya sedang terpasang di layar */ private teater: IdTeater = 'eropa';
  /** Muat peta teater lain di balik lembar penutup. Simulasi lama dilepas dulu, karena daftar negaranya ikut berganti. */
  private async pasangPeta(id: IdTeater) {
    if (id === this.teater) return; const t = TEATER[id]!, lama = this.teater; this.sim = null; const u = el('u'), layar = el('div', 'muat ganti', [el('b', '', t.nama), el('i', '', [u]), el('span', '', 'Membuka lembar peta')]); this.akar.append(layar);
    try {
      const D = await muatDunia(import.meta.env.BASE_URL, t.folder); u.style.width = '35%'; pasangTeater(id); await this.peta.ganti(D, t.folder, n => { u.style.width = `${35 + n * 65}%`; });
      this.teater = id; simp.set('gd-teater', id); this.D = D; this.K.KW = D.km[0]; this.K.KH = D.km[1]; this.K.zMaks = zoomMaks(); this.K.longgar = T.laga ? .45 : 0; this.lapis.gantiPeta(D); this.K.henti(); this.K.x = D.km[0] / 2; this.K.y = D.km[1] / 2; this.aWarna = 0; this.kamLama = '';
    } catch (e) { pasangTeater(lama); throw e; } finally { layar.classList.add('pergi'); setTimeout(() => layar.remove(), 420); }
  }
  /** pilih skenario, memuat petanya dulu bila teaternya lain */
  private async gantiSk(k: Skenario, awal = false) {
    if (k.teater === this.teater) { this.pasangSk(k, awal); return; } if (this.sibuk) return; this.sibuk = true; const dulu = this.skPilih;
    try { await this.pasangPeta(k.teater); if (this.mode === 'pilih') this.pasangSk(k, true); }
    catch (e) { console.error(e); if (this.mode === 'pilih') { this.pasangSk(dulu.teater === this.teater ? dulu : SKENARIO.find(q => q.teater === this.teater)!); this.petunjuk('Peta itu tidak bisa dimuat', 3000); } } finally { this.sibuk = false; }
  }
  private pasangSk(k: Skenario, awal = false) { this.pilihKom = undefined; this.layarKom = null; this.peta.setKomando(null); this.skPilih = k; void this.peta.setTahun(k.tahun); this.sim = new Sim(this.D, k, 1 + Math.floor(Math.random() * 1e6)); this.sim.pemain = -1; this.lapis.reset(); this.lapis.semuaPion = true; this.lapis.pilih = []; this.peta.unggah(this.sim.M, 0, true); this.pilihNat = idN(k.main[0]); pasangNama(k, this.sim.tanggal); this.aWarna = 0; this.lukisPilih(); this.bingkaiPilih(awal ? 1.2 : .7); }
  /** langkah kedua: bagian mana yang dipegang. Petanya sendiri yang menjadi pilihan, tanpa lembar. */
  private bukaKomando(id: string | null) {
    const s = this.sim!, K = daftarKomando(NEGARA[this.pilihNat].kode, this.skPilih.id), baru = !this.layarKom; this.pilihKom = id; this.peta.setKomando(K.find(k => k.id === id)?.wilayah ?? null); this.lapis.tanpaNama = true;
    if (baru) { this.perisai(); this.ui.querySelector('.pilih')?.remove(); this.layarKom = new LayarKomando(s, this.pilihNat, id, () => this.tutupKomando(), q => { this.audio.sting('click'); this.bukaKomando(q); }, this.tombolMulai([el('span', '', 'Mulai'), ikon('panah')])); this.ui.append(this.layarKom.el); } else this.layarKom!.pilih(id);
    this.bingkaiPilih(baru ? .9 : .7);
  }
  private tutupKomando() { this.perisai(); this.pilihKom = undefined; this.layarKom?.el.remove(); this.layarKom = null; this.lapis.tanpaNama = false; this.peta.setKomando(null); this.lukisPilih(); this.bingkaiPilih(.7); }
  private bingkaiKomando(d: number) {
    const s = this.sim!, K = this.K, W = this.layarKom!, luas = K.W > K.H, k = daftarKomando(NEGARA[this.pilihNat].kode, this.skPilih.id).find(q => q.id === this.pilihKom); K.tepi = luas ? [56, W.bawah.offsetWidth + 40, 24, 24] : [70, 14, W.bawah.offsetHeight + 34, 14]; this.bawah = luas ? 0 : W.bawah.offsetHeight; K.KH = this.D.km[1] + this.bawah / K.z;
    if (k) { K.bingkai(...kotakKomando(k), d); return; } let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (const q of daftarKomando(NEGARA[this.pilihNat].kode, this.skPilih.id)) { const [a, b, c, e] = kotakKomando(q); x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, e); } K.bingkai(Math.max(0, x0), Math.max(0, y0), Math.min(s.D.km[0], x1), Math.min(s.D.km[1], y1), d);
  }
  private bingkaiPilih(d: number) {
    if (this.layarKom) { this.bingkaiKomando(Math.max(.01, d)); return; }
    if (this.sim?.laga) { const s = this.sim, t = this.kotakFront(s); this.K.tepi = this.K.W > this.K.H ? [40, (this.ui.querySelector('.pilih-bawah') as HTMLElement | null)?.offsetWidth ?? 390, 10, 10] : [80, 0, (this.ui.querySelector('.pilih-bawah') as HTMLElement | null)?.offsetHeight ?? 380, 0]; this.bawah = this.K.W > this.K.H ? 0 : this.K.tepi[2]; this.K.bingkai(t[0], t[1], t[2], t[3], Math.max(.01, d)); return; }
    const s = this.sim; if (!s) return; const luas = this.K.W > this.K.H; const p = this.ui.querySelector('.pilih-bawah') as HTMLElement | null; this.K.tepi = luas ? [40, p?.offsetWidth ?? 390, 10, 10] : [80, 0, p?.offsetHeight ?? 380, 0]; this.bawah = luas ? 0 : this.K.tepi[2]; const n = s.N[this.pilihNat]; const k = n.ibu >= 0 ? s.D.kota[n.ibu] : { x: s.D.km[0] / 2, y: s.D.km[1] / 2 }; const L = Math.sqrt(s.M.luas[n.id]) * 10; const lebar = Math.max(900, Math.min(2300, L * 1.5)); let x = k.x, y = k.y; const B = bingkaiNegara(this.skPilih.id, NEGARA[n.id].kode), f = T.khusus?.proyeksi; if (B && f) [x, y] = f(B[0], B[1]); else if (n.id === idN('SU')) { x -= 420; y += 120; }
    this.K.terbang(x, y, Math.max(this.K.zMin, (Math.min(this.K.W - this.K.tepi[1], this.K.H - this.K.tepi[2])) / (B?.[2] ?? lebar)), Math.max(.01, d));
  }
  private pionCanvas(nat: number, tipe: Tipe, u: number, no = '1', r = .30): HTMLCanvasElement { const d = 3, c = el('canvas'); c.width = c.height = u * d; const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, u * d / 2, u * d / 2); const g = () => { x.clearRect(-u, -u, u * 2, u * 2); lukisPion(x, u * r, nat, bentukNegara(this.sim!, nat), tipe, no, { tanda: no ? undefined : '' }); }; g(); void document.fonts?.ready.then(() => { if (this.sim) g(); }); return c; }
  private lukisPilih() {
    const s = this.sim!, k = this.skPilih, n = this.pilihNat, M = NEGARA[n]; this.ui.querySelector('.pilih')?.remove();
    const atas = el('div', 'pilih-atas', [tombol('balik', [ikon('balik', 26)], () => void this.bukaMenu(true), 'Kembali ke daftar perang'), ...SKENARIO.filter(q => q.teater === k.teater).map(q => { const b = tombol('sk', q.judul, () => { if (q !== this.skPilih) void this.gantiSk(q); }); b.setAttribute('aria-pressed', String(q === k)); return b; })]); atas.classList.toggle('panjang', SKENARIO.filter(q => q.teater === k.teater).reduce((a, q) => a + q.judul.length, 0) > 24);
    const satu = k.main.length < 2, daftar = [...k.main, ...(k.main.includes(M.kode) ? [] : [M.kode])]; const j = el('div', 'jajar', daftar.map(q => { const b = tombol('', [this.pionCanvas(idN(q), 'inf', 42, '', .36), el('span', '', NEGARA[idN(q)].nama)], () => { this.pilihNat = idN(q); this.aWarna = 0; this.lukisPilih(); this.bingkaiPilih(.8); }); b.setAttribute('aria-pressed', String(idN(q) === n)); return b; }));
    const jml = (f: (u: Korps) => number, kita: boolean) => s.U.reduce((a, u) => a + ((kita ? s.kawan(u.nat, n) : s.musuh(u.nat, n)) ? f(u) : 0), 0); const im = el('div', 'imbang'); const adaPerang = s.N.some(q => s.musuh(n, q.id));
    const br = (a: number, b: number, t: string) => { const m = Math.max(a, b, 1); const i1 = el('i'), i2 = el('i'); i1.style.width = `${a / m * 100}%`; i2.style.width = `${b / m * 100}%`; im.append(el('div', '', [el('b', '', t === 'orang' ? juta(orang(a)) : ribu(t === 'tank' ? tank(a) : meriam(a))), i1]), el('span', '', t), el('div', '', [el('b', '', t === 'orang' ? juta(orang(b)) : ribu(t === 'tank' ? tank(b) : meriam(b))), i2])); };
    if (s.laga) { im.classList.add('kota'); const D = s.laga.A.dukungan ?? [], n1 = (f: (u: Korps) => boolean, kita: boolean) => jml(u => f(u) ? 1 : 0, kita), jt = (kita: boolean) => D.reduce((a, d) => a + (s.kawan(idN(d.pihak), n) === kita ? d.jumlah : 0), 0), b = (x: number, y: number, t: string) => { const m = Math.max(x, y, 1), i1 = el('i'), i2 = el('i'); i1.style.width = `${x / m * 100}%`; i2.style.width = `${y / m * 100}%`; im.append(el('div', '', [el('b', '', ribu(x)), i1]), el('span', '', t), el('div', '', [el('b', '', ribu(y)), i2])); }, lp = n1(u => u.tipe === 'arm', false); im.append(el('span', '', 'Kubu kita'), el('span', '', ''), el('span', '', 'Lawan')); b(n1(u => u.tipe === 'inf', true), n1(u => u.tipe === 'inf', false), satuan()); b(jt(true), jt(false), 'tembakan bantuan'); if (lp) im.append(el('p', 'lapis', `Lawan juga membawa ${lp} ${satuan('arm')} tank.`)); } else if (adaPerang) { im.append(el('span', '', 'Kubu kita'), el('span', '', ''), el('span', '', 'Lawan')); br(jml(u => u.men, true), jml(u => u.men, false), 'orang'); br(jml(u => u.tank, true), jml(u => u.tank, false), 'tank'); br(jml(u => u.art, true), jml(u => u.art, false), 'meriam'); } else im.append(el('p', '', `${diserangAwal(k, M.kode) || 'Netral.'} ${juta(s.jiwa(n))} prajurit siap.`)), im.style.display = 'block'; const tuju = k.menang?.[M.kode]?.teks;
    const tk = el('div', 'tingkat', ['Santai', 'Seimbang', 'Berat'].map((t, i) => { const b = tombol('', t, () => { this.sulit = i; simp.set('gd-sulit', String(i)); tk.querySelectorAll('button').forEach((q, z) => q.setAttribute('aria-pressed', String(z === i))); }); b.setAttribute('aria-pressed', String(i === this.sulit)); return b; })); tk.setAttribute('role', 'group'); tk.setAttribute('aria-label', tr('Tingkat kesulitan'));
    const isi = [el('span', '', satu ? 'Mulai' : `Pimpin ${M.nama}`), ikon('panah')], bagian = daftarKomando(M.kode, this.skPilih.id), mulai = bagian.length ? tombol('utama', isi, () => { this.audio.sting('click'); this.bukaKomando(bagian[0].id); }) : this.tombolMulai(isi);
    const nUbah = jumlahUbah(this.aturan, !!s.laga), atur = tombol('atur', [el('span', '', 'Atur perang'), el('small', '', nUbah ? `${nUbah} diubah` : 'aturan biasa'), ikon('panah', 18)], () => this.bukaAturan());
    const rekor = M.kode === 'PL' || T.id !== 'eropa' ? this.rekor(M.kode) : 0;
    const bawah = el('div', 'pilih-bawah lembar', [!satu && j, el('div', 'pilih-nama', [this.pionCanvas(n, s.laga ? 'inf' : 'arm', 62), el('div', '', [el('h2', '', M.nama), el('p', '', kisah(k.id, M.kode) ?? (s.laga ? k.sub : M.ibu ? `Ibu kota ${M.ibu}. Negara kecil: cari sekutu atau celah.` : 'Negara kecil: cari sekutu atau celah.')), tuju && el('p', 'tujuan', `Tujuan: ${tuju}`), rekor > 0 && el('p', 'rekor', `Rekormu ${rekor} hari.`)])]), k.catatan && this.catatan(`Sebelum ${tanggalPanjang(new Date(k.mulai)).replace(/ \d+$/, '')}`, k.catatan.latar), im, tk, atur, mulai]);
    const w = el('div', 'pilih', [atas, bawah]); this.ui.append(w); (j.querySelector('[aria-pressed=true]') as HTMLElement | null)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  private bukaAturan() {
    if (this.layarSetel) return; this.audio.sting('click'); const L = this.layarSetel = layarAturan(this.aturan, !!this.sim!.laga, () => { this.audio.sting('click'); this.aWarna = 0; }, () => { this.tutupSetelan(); this.lukisPilih(); }); this.akar.classList.add('menyetel'); this.akar.append(L); L.querySelector<HTMLElement>('.balik')!.focus({ preventScroll: true });
  }
  /** Perang baru menggeser simpanan, dan hanya satu yang bisa tergeser: minta persetujuan yang menyebut apa yang terjadi pada perang lama. */
  private tombolMulai(isi: Node[], mulai = () => this.mulaiPerang()) {
    const lama = this.simpanLama, dulu = this.simpanDulu, jalan = mulai, sebut = (f: Berkas, t: string) => { const kt = el('small', '', `${namaPemain(f)}, ${tanggalPanjang(new Date(f.tanggal))}\n${t}`); kt.style.whiteSpace = 'pre-line'; return kt; };
    return lama ? tombolYakin('utama', isi, () => [el('span', '', 'Ya, mulai'), dulu ? sebut(dulu, 'akan dihapus') : sebut(lama, 'tetap ada di menu')], jalan) : tombol('utama', isi, jalan);
  }
  /** rekor hari bertahan; tiap teater punya catatannya sendiri karena kode negaranya bisa sama */
  private kunciRekor(kode: string) { return T.id === 'eropa' ? `gd-rekor-${kode}` : `gd-rekor-${this.skPilih.id}-${kode}`; }
  private rekor(kode: string) { return +simp.get(this.kunciRekor(kode), '0'); }
  private mulaiPerang() { const s = this.sim!; s.pemain = this.pilihNat; s.N[s.pemain].pemain = true; s.sulit = [.62, 1, 1.45][this.sulit]; if (!s.N[s.pemain].blok) s.N[s.pemain].blok = ''; if (this.pilihKom) pimpin(s, this.pilihKom); const a = keAturan(this.aturan, !!s.laga); if (a) s.pasangAturan(a); if (!a?.bebas) pasangPeran(s); this.masukPerang(s); this.audio.sting('start'); }

  // ------------------------------------------------------------ perang
  private masukPerang(s: Sim, baru = true) {
    this.perisai(); this.pilihKom = undefined; this.layarKom = null; this.lapis.tanpaNama = false; this.peta.setKomando(s.komando?.data.wilayah ?? null); this.tempo = new Tempo(); this.sudahTunggu = false; pasangNama(s.sk, s.tanggal); this.barisDarat.clear(); this.geser = baru ? this.simpanLama : undefined; this.hariSimpan = -1; this.umurKilat.clear(); this.kilat.fill(0); s.pikirNPC = pikirNPC; this.sim = s; this.mode = 'main'; this.simpanLama = this.simpanDulu = undefined; void this.peta.setTahun(s.sk.tahun); this.lapis.reset(); this.lapis.semuaPion = false; this.lapis.pilih = []; this.kelompok = []; this.lama.clear(); this.peta.unggah(s.M, s.hari, true); this.aWarna = 0; this.akhirNanti = 0; this.aSimpan = SIMPAN - 2; /* simpanan pertama segera, sesudah kamera tiba */ this.jedaSebelum = null; this.hujan.clear(); this.aMusim = -9; this.kabarKota.clear(); this.barisKepung = null; this.cariMalam = 0; this.malam = 0; this.tarikan = null; this.latih = 0; this.contoh = null; this.ingatPelabuhan = s.hari + 40; this.alat = 'geser'; this.ui.querySelectorAll('.pilih').forEach(e => e.remove()); this.ui.className = 'hud'; this.tampilNum = { a: 0, b: 0 }; this.ukur(); this.buatHud();
    this.setJeda(false); this.laju = bisaTunggu() ? Math.max(1, Math.min(TUNGGU, +simp.get('gd-laju-komando', String(TUNGGU)) || TUNGGU)) /* perang banyak pulau mulai dari Tunggu: yang sepi lewat sendiri */ : baru ? 1 : Math.max(1, Math.min(3, +simp.get('gd-laju', '1') || 1)); if (setel('gd-awal')) this.laju = setel('gd-awal'); if (this.laju === TUNGGU) { this.tempo.nyalakan(s); this.tempo.tahan(); /* lihat dulu petanya */ } this.segarHud(); this.kejadian(s); if (baru) s.langkah(.46); else s.rantai = rantaiFront(s); this.pusatkan(s, baru); const p = s.pemain;
    this.tawarNetral = !s.N[p].ikut; if (s.siasat?.X.minta) this.kartuMinta(s.siasat.X.minta.b); const G = s.sk.menang?.[NEGARA[p].kode], damai = this.tawarNetral && !!G?.tahan && !G.kota.length; if (damai) this.tawarNetral = false;
    if (damai) setTimeout(() => { if (this.sim === s && !this.kartu && !s.N[p].ikut) this.petunjuk('Kamu netral. Latih pasukan dan jaga perbatasan. Ketuk negara tetangga bila ingin berperang.', 9000, false); }, 1200); else if (this.tawarNetral) setTimeout(() => { if (this.sim === s) this.petunjuk(''); }, 1200); else if (s.laga) { if (s.sk.pembuka && (baru || s.hari < 1 && s.pemain === s.laga.bertahan && simp.get('gd-latih-kota', '0') !== '1')) this.bukaPembuka(s); } else if (simp.get(this.kunciLatih(), '0') !== '1') { const latih = () => { if (this.sim !== s) return; if (this.pembuka) setTimeout(latih, 900); else this.mulaiLatih(); }; setTimeout(latih, 1500); } if (!s.laga && baru && s.sk.pembuka) this.bukaPembuka(s);
  }
  /** Kamera dijepit di tepi peta, jadi sasaran dekat tepi (Mesir, Libya) bisa jatuh di bawah tombol: perbesar secukupnya supaya tetap di ruang bebas. */
  private zoomBebas(x0: number, y0: number, x1: number, y1: number, z: number) { const K = this.K, [a, k, b, l] = K.tepi, r = 44; return Math.min(1.5, Math.max(z, (b + r - this.bawah) / Math.max(40, this.D.km[1] - y1), (a + r) / Math.max(40, y0), (l + r) / Math.max(40, x0), (k + r) / Math.max(40, K.KW - x1))); }
  /** Buka kamera di tempat korps sendiri paling banyak terlihat, bukan di rata-rata semua front: rata-rata dua front terpisah jatuh di negeri orang. */
  private pusatkan(s: Sim, baru = false) {
    const p = s.pemain, K = this.K, [a, k, b, l] = K.tepi, kt = this.kotaMisi(s)[0]; if (kt) { const z = Math.max(.5, Math.min(K.W, K.H) / 900); K.terbang(kt.x, kt.y, z, baru ? 1.2 : .6); return; } const z0 = Math.max(.42, Math.min(K.W, K.H) / 1250), uu = s.U.filter(q => q.nat === p); const f: P2[] = [];
    for (const r of s.rantai) for (let i = 0; i < r.n - 1; i += 5) if (r.a[i] === p || r.b[i] === p) f.push([r.p[i * 2], r.p[i * 2 + 1]]);
    const cari = (c: P2[]) => {
      let t: P2 | null = null, bv = 0, bn = 0, bz = z0;
      for (const q of c) {
        const z = this.zoomBebas(q[0], q[1], q[0], q[1], z0), w = K.W / 2 / z, h = K.H / 2 / z, cx = Math.min(K.KW - w, Math.max(w, q[0] + (k - l) / 2 / z)), cy = Math.min(this.D.km[1] + this.bawah / z - h, Math.max(h, q[1] + (b - a) / 2 / z)); let v = 0, n = 0;
        for (const u of uu) { const x = (u.x - cx) * z + K.W / 2, y = (u.y - cy) * z + K.H / 2; if (x > l + 8 && x < K.W - k - 8 && y > a && y < K.H - b) { n++; v += 1 - .5 * Math.max(Math.abs(x - K.W / 2) / K.W, Math.abs(y - K.H / 2) / K.H) * 2; } } if (v > bv) { bv = v; bn = n; t = q; bz = z; }
      } return { t, n: bn, v: bv, z: bz };
    };
    if (s.komando && baru) { this.K.bingkai(...this.kotakPimpin(s), 1.1); return; }
    const di = baru ? bukaDi(s.sk.id, NEGARA[p].kode) : undefined, pr = T.khusus?.proyeksi; if (di && pr) { const [x, y] = pr(di[0], di[1]); K.terbang(x, y, this.zoomBebas(x, y, x, y, z0), 1.1); return; } if (s.laga) { K.bingkai(...this.kotakFront(s), 1.1); return; }
    // front diutamakan, kecuali hampir semua pasukan berada di tempat lain
    const kum = cari(uu.map(u => [u.x, u.y])); let c = cari(f); if (c.n < 3 || c.v < kum.v * .5) c = kum; const ibu = s.N[p].ibu; const t = c.t ?? (ibu >= 0 ? [s.D.kota[ibu].x, s.D.kota[ibu].y] as P2 : null); if (t) K.terbang(t[0], t[1], c.z, 1.1);
  }
  /** komando yang baru dipegang bersama front atau pasukan lawan terdekatnya; paling dekat satu brigade masih terbaca, paling jauh satu komando penuh */
  private kotakPimpin(s: Sim): [number, number, number, number] {
    const K = this.K, uu = s.komando!.satuan(), [a, k, b, l] = K.tepi, d = s.komando!.data; let [x0, y0, x1, y1] = kotakKomando(d); if (!d.bingkai && uu.length) { x0 = y0 = 1e9; x1 = y1 = 0; for (const u of uu) { x0 = Math.min(x0, u.x); y0 = Math.min(y0, u.y); x1 = Math.max(x1, u.x); y1 = Math.max(y1, u.y); } x0 -= 90; y0 -= 90; x1 += 90; y1 += 90; }
    let bd = 900, dk: Korps | null = null; for (const u of s.U) if (s.musuh(u.nat, s.pemain)) { const j = Math.hypot(Math.max(x0 - u.x, 0, u.x - x1), Math.max(y0 - u.y, 0, u.y - y1)); if (j < bd) { bd = j; dk = u; } } if (dk && (Math.max(x1, dk.x) - Math.min(x0, dk.x)) * (Math.max(y1, dk.y) - Math.min(y0, dk.y)) > (x1 - x0) * (y1 - y0) * 1.8) dk = null; /* lawan di seberang laut yang luas cukup disebut daftar front */ if (dk) { x0 = Math.min(x0, dk.x - 50); y0 = Math.min(y0, dk.y - 50); x1 = Math.max(x1, dk.x + 50); y1 = Math.max(y1, dk.y + 50); }
    // komando yang lebih lebar dari layar dibuka di tempat pasukannya paling banyak terlihat, bukan diperkecil sampai tak terbaca
    const zMin = .2, w = (K.W - k - l) / zMin, h = (K.H - a - b) / zMin; if (x1 - x0 > w || y1 - y0 > h) { let bn = -1, cx = 0, cy = 0; for (const c of dk ? [...uu, dk] : uu) { let n = 0; for (const u of uu) if (Math.abs(u.x - c.x) < w / 2 && Math.abs(u.y - c.y) < h / 2) n += u.tempur > .1 ? 2 : 1; if (n > bn) { bn = n; cx = c.x; cy = c.y; } } const X0 = Math.max(x0, Math.min(x1 - Math.min(w, x1 - x0), cx - w / 2)), Y0 = Math.max(y0, Math.min(y1 - Math.min(h, y1 - y0), cy - h / 2)); return [X0, Y0, X0 + Math.min(w, x1 - x0), Y0 + Math.min(h, y1 - y0)]; }
    const m = 260 - (x1 - x0), n = 260 - (y1 - y0); if (m > 0) { x0 -= m / 2; x1 += m / 2; } if (n > 0) { y0 -= n / 2; y1 += n / 2; } return [x0, y0, x1, y1];
  }
  /** seluruh garis dan sekitarnya di peta kota */
  private kotakFront(s: Sim): [number, number, number, number] { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const g = s.D.gw, muat = (x: number, y: number) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }; for (const u of s.U) if (s.M.diFront[s.sel(u.x, u.y)] >= 0 || s.musuh(u.nat, s.laga!.bertahan)) muat(u.x, u.y); for (let i = 0; i < s.M.nFront; i++) { const c = s.M.front[i]; muat(c % g * 10, ((c / g) | 0) * 10); } if (this.K.W > this.K.H && this.mode === 'main') { const q = s.laga!.A.garis.filter(q => s.laga!.X.jatuh[q.nama] === undefined).slice(0, 2).pop(); if (q) for (const [, y] of q.p) y1 = Math.max(y1, y - 110); } return x1 > x0 ? [Math.max(0, x0 - 40), Math.max(0, y0 - 60), Math.min(s.D.km[0], x1 + 40), Math.min(s.D.km[1], y1 + 160)] : [0, 0, s.D.km[0], s.D.km[1]]; }
  // ------------------------------------------------------------ pembuka pertempuran kota
  /** dua baris yang tertulis di peta sebelum waktu berjalan; sentuhan mana pun menutupnya */ private pembuka: HTMLElement | null = null;
  private bukaPembuka(s: Sim) {
    const q = s.sk.pembuka; if (!q) return; const teks = s.komando?.data.pembuka ?? q.teks; const e = this.pembuka = el('div', 'pembuka', [el('h2', '', q.judul), el('p', '', teks)]); e.setAttribute('role', 'status'); this.ui.append(e); this.ui.classList.add('membuka');
    const latih = () => { if (this.sim !== s || this.mode !== 'main') return; if (this.kartu) setTimeout(latih, 900); else this.mulaiLatih(); };
    const tutup = (k?: Event) => { if (k?.type === 'pointerdown') k.stopPropagation(); /* sentuhan ini hanya menutup tulisan, bukan mengetuk peta */ removeEventListener('pointerdown', tutup, true); removeEventListener('keydown', tutup, true); clearTimeout(t); if (this.pembuka !== e) return; this.pembuka = null; this.ui.classList.remove('membuka'); e.classList.add('pergi'); setTimeout(() => e.remove(), 600); if (this.sim === s && s.laga && simp.get('gd-latih-kota', '0') !== '1') setTimeout(latih, 900); };
    const t = window.setTimeout(tutup, 1800 + teks.length * 34); setTimeout(() => { if (this.pembuka !== e) return; addEventListener('pointerdown', tutup, true); addEventListener('keydown', tutup, true); }, 500); // ketukan pada tombol Mulai tidak ikut menutupnya
  }
  private buatHud() {
    this.ui.replaceChildren(); this.ui.classList.toggle('peta-kota', !!this.sim!.laga); this.ui.classList.remove('tamat'); this.lapis.efek.rapat = this.sim!.laga ? 140 : 0; this.kartu = null; this.kartuIsi = null; const h = this.hud = {} as Record<string, HTMLElement>; const p = this.sim!.pemain;
    h.tgl = el('div', 'tanggal'); h.a = el('span'); h.b = el('span'); h.bar = el('b'); h.henti = tombol('dijeda', 'Dijeda, ketuk untuk lanjut', () => this.tekanJeda()); this.front = T.front ? new DaftarFront(this.K, tenang, pulang => { this.tempo.sentuh(); this.tutupKartu(); this.audio.sting('click'); if (!pulang && simp.get('gd-ajar-front', '0') !== '1') { simp.set('gd-ajar-front', '1'); this.petunjuk('Ketuk baris itu sekali lagi untuk kembali', 3200, false); } this.segarFront(this.sim!); }) : null; h.kabar = el('div', 'kabar'); h.kabar.setAttribute('aria-live', 'polite'); this.antreKabar = [];
    const kiri = el('div', 'kiri-atas', [h.tgl, tombol('neraca', [el('span', '', [h.a, h.b]), el('i', '', [h.bar])], () => this.kartuNegara(p), 'Kekuatan pasukan kita dan lawan'), ...(this.front ? [this.front.el, h.henti] : [h.henti]) /* daftar front tidak bergeser saat dijeda */, h.kabar]);
    h.jeda = tombol('', [ikon('jeda', 22)], () => this.tekanJeda(), 'Jeda'); h.laju = tombol('', '1×', () => { this.laju = this.laju % (bisaTunggu() ? TUNGGU : 3) + 1; simp.set(bisaTunggu() ? 'gd-laju-komando' : 'gd-laju', String(this.laju)); this.tempo.nyalakan(this.sim!, this.laju === TUNGGU); if (this.laju === TUNGGU && simp.get('gd-ajar-tunggu', '0') !== '1') { simp.set('gd-ajar-tunggu', '1'); this.petunjuk('Waktu berjalan cepat sampai ada yang membutuhkanmu, lalu melambat sendiri', 4600, false); } if (this.jeda) this.tekanJeda(); this.segarHud(); this.audio.sting('click'); }, 'Kecepatan'); const kanan = el('div', 'kanan-atas', [h.jeda, h.laju, tombol('', [ikon('menu', 22)], () => this.kartuMenu(), 'Menu')]);
    const alat = (k: string, ic: string, t: string, f: () => void, besar = false, tipe: Tipe = 'inf') => { const u = besar ? 92 : 66; const b = tombol(`alat${besar ? ' besar' : ''}`, [this.pionCanvas(p, tipe, u, '', besar ? .345 : .37), el('span', 'ik', [ikon(ic, besar ? 40 : 29)]), el('span', '', t)], f); h[k] = b; return b; };
    const dok = el('div', 'dok', [alat('tahan', 'tahan', 'Bertahan', () => this.pakai('tahan')), alat('serang', 'serang', 'Serang', () => this.pakai('serang'), true, this.sim!.laga ? 'inf' : 'arm'), (!this.sim!.laga || namaDukungan(this.sim!, p)) && alat('udara', this.sim!.laga && namaDukungan(this.sim!, p) !== 'Udara' ? 'meriam' : 'udara', this.sim!.laga ? namaDukungan(this.sim!, p) : 'Udara', () => this.pakai('udara')), alat('pasukan', 'pasukan', 'Pasukan', () => this.kartuPasukan())]); h.dok = dok; h.jmlSiap = el('em'); h.pasukan.append(h.jmlSiap); h.sisaUdara = el('em'); h.udara?.append(h.sisaUdara); this.ui.append(kiri, kanan, dok); if (this.front) this.ui.append(this.front.tepi); if (this.front || this.sim!.misi) { h.babak = el('p', 'babak'); this.ui.append(h.babak); } this.ukurHalangan();
  }
  /** alasan serangan udara belum bisa diperintahkan, atau kosong */
  private sebabUdara(): string { const s = this.sim!, n = s.N[s.pemain]; if (s.laga) return s.laga.sebabTembak(s.pemain); return n.udara > s.hari ? `Pesawat siap lagi dalam ${Math.ceil(n.udara - s.hari)} hari` : n.industri < 14 ? 'Industri belum cukup, butuh 14' : ''; }
  private pakai(a: Alat) {
    this.tutupKartu(); this.lapis.bidik = null; const x = a === 'udara' && this.alat !== 'udara' ? this.sebabUdara() : ''; this.alat = x || this.alat === a ? 'geser' : a; this.segarHud(); this.petunjuk(x, 2400); this.audio.sting('click'); getar(x ? [10, 30, 10] : 8);
  }
  private setJeda(j: boolean) { this.jeda = j; if (j) this.audio.tidur(); else this.audio.bangun(); this.segarHud(); this.ukurHalangan(); }
  /** tombol jeda, tulisan "Dijeda", dan Spasi. Dari menu, artinya selalu "jalankan lagi". */
  private tekanJeda() { if (this.hud.tanya) this.tutupTanya(); else if (this.kartuIsi?.jenis === 'menu') { this.jedaSebelum = false; this.tutupKartu(); } else this.setJeda(!this.jeda); }
  private segarHud() {
    const s = this.sim, h = this.hud; if (!s || !h.tgl || this.mode !== 'main') return; const p = s.pemain; h.tgl.textContent = tr(tanggal(s.tanggal)); this.ui.classList.toggle('membidik', this.alat !== 'geser');
    if (s.sk.nama) { const t = pasangNama(s.sk, s.tanggal); if (t) this.kabar(t, 0, 0, false); }
    // negeri yang sedang diambil alih tidak "damai": angka terakhir dibekukan sampai layar akhir
    if (!this.ui.classList.contains('usai')) { let a = 0, b = 0; for (const u of s.U) if (s.kawan(u.nat, p)) a += u.men; else if (s.musuh(u.nat, p)) b += u.men; const T = this.tampilNum; if (s.laga) { const q = imbangKota(s, p); T.a = q.siap + q.letih; T.b = q.lawan; h.a.textContent = tr(q.letih ? `${q.siap} siap, ${q.letih} letih` : `${q.siap} siap`); h.b.textContent = tr(String(q.lawan)); h.bar.style.width = `${Math.round(T.a / Math.max(1, T.a + T.b) * 100)}%`; } else { T.a = T.a ? T.a + (a - T.a) * .35 : a; T.b = T.b && b ? T.b + (b - T.b) * .35 : b; h.a.textContent = tr(juta(orang(T.a))); h.b.textContent = tr(b ? juta(orang(T.b)) : 'damai'); h.bar.style.width = `${b ? Math.round(T.a / (T.a + T.b) * 100) : 100}%`; } }
    if (h.jeda.dataset.j !== String(this.jeda)) { h.jeda.dataset.j = String(this.jeda); h.jeda.replaceChildren(ikon(this.jeda ? 'main' : 'jeda', 22)); h.jeda.setAttribute('aria-label', tr(this.jeda ? 'Lanjutkan' : 'Jeda')); h.jeda.classList.toggle('henti', this.jeda); h.henti.classList.toggle('tampil', this.jeda); } if (this.laju === TUNGGU) { const k = this.tempo.cepat ? '' : '1×', kini = `Tunggu${k}`; if (h.laju.dataset.l !== kini) { h.laju.dataset.l = kini; h.laju.replaceChildren(tr('Tunggu'), el('small', '', k)); } } else { delete h.laju.dataset.l; h.laju.textContent = tr(['', '1×', '2×', '4×'][this.laju]); } h.laju.classList.toggle('tunggu', this.laju === TUNGGU); this.segarFront(s);
    for (const k of ['serang', 'tahan', 'udara'] as const) h[k]?.setAttribute('aria-pressed', String(this.alat === k)); const n = s.N[p]; let siap = 0; for (const t of ['inf', 'arm'] as Tipe[]) siap = Math.max(siap, Math.floor(Math.min(n.industri / s.biaya(p, t), n.orang / s.orangKorps(p, t)))); siap = Math.min(siap, 6 - n.antre.length); h.jmlSiap.textContent = tr(siap > 0 ? `+${siap}` : ''); h.jmlSiap.style.display = siap > 0 ? '' : 'none'; if (s.laga) this.segarDukungan(s); else { const sisa = Math.ceil(n.udara - s.hari); h.udara.classList.toggle('belum', sisa > 0 || n.industri < 14); h.sisaUdara.textContent = tr(sisa > 0 ? `${sisa} hari` : ''); h.sisaUdara.style.display = sisa > 0 ? '' : 'none'; h.udara.setAttribute('aria-label', tr(sisa > 0 ? `Udara, siap dalam ${sisa} hari` : 'Udara')); }
    if (this.kelompok.some(i => !s.uMap.has(i))) { this.kelompok = this.kelompok.filter(i => s.uMap.has(i)); this.segarBilah(); } this.segarContoh(s); this.jagaPelabuhan(s); this.beritaMusim(s); this.ajarKota(s); this.ajarTanda(s); this.lapis.rupa.contoh = this.contoh?.tahan ? this.contoh.kota : ''; this.lapis.rupa.rencana = s.laga ? this.alat === 'tahan' || !!this.contoh?.tahan ? 'tahan' : this.alat === 'udara' ? 'tembak' : '' : ''; for (const o of s.O) if (o.nat === p) this.awalOperasi(o); this.kartuIsi?.segar();
  }
  /** nomor tujuan misi yang sedang dikejar, atau -1 bila semuanya sudah pasti */
  private tujuanKini(s: Sim) { const m = s.misi!; return m.X.pasti[0] === undefined ? 0 : m.M.tujuan.findIndex((q, k) => q.s.j !== 'hemat' && m.X.pasti[k] === undefined); }
  private kotaMisi(s: Sim) { const g = s.misi?.M.tujuan[this.tujuanKini(s)]?.s; return g && 'kota' in g ? g.kota.flatMap(n => { const k = s.siasat?.k(n) ?? s.D.kota.find(q => q.n === n); return k ? [{ x: k.x, y: k.y, n }] : []; }) : []; }
  /** tujuan yang sedang dikejar dan sisa waktunya; angkanya di baris sendiri */
  private kalimatMisi(s: Sim) {
    const m = s.misi!, G = m.M.tujuan, g = m.genting(), i = this.tujuanKini(s); if (g !== null) return `${tr(G[0].teks)}\n${tr(`Lepas. Rebut kembali dalam ${g} hari`)}`; if (i < 0) return '';
    return `${i ? tr('Tujuan utama tercapai') + '\n' : ''}${tr(G[i].teks)}\n${tr(`${m.sisa(i)} hari lagi`)}`;
  }
  /** daftar front dan kalimat tujuan babak ini */
  private segarFront(s: Sim) {
    const F = this.front, h = this.hud; if (!h.babak) return; const ubah = !!F?.segar(s), t = s.misi ? (this.lapis.tujuan = this.kotaMisi(s), this.kalimatMisi(s)) : tr(s.peran?.babak()?.teks ?? ''); if (h.babak.textContent !== t) { h.babak.textContent = t; h.babak.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 900 }); this.ukurHalangan(); } else if (ubah) this.ukurHalangan();
  }
  private segarDukungan(s: Sim) { const h = this.hud; if (!h.udara) return; const d = sisaDukungan(s, s.pemain), n = namaDukungan(s, s.pemain); h.udara.classList.toggle('belum', !d.sisa || d.siap > 0); h.sisaUdara.textContent = tr(!d.sisa ? 'habis' : d.siap > 0 ? lamanya(d.siap) : `${d.sisa}×`); h.udara.setAttribute('aria-label', tr(!d.sisa ? `${n}, habis` : d.siap > 0 ? `${n}, siap dalam ${lamanya(d.siap)}` : `${n}, ${d.sisa} kali lagi`)); }
  /** Petunjuk kota yang muncul pada waktunya, masing-masing sekali seumur pemasangan: malam pertama, lalu saat ada yang letih atau garis lepas. Waktu tetap berjalan. */
  private ajarKota(s: Sim) {
    const L = s.laga; if (!L || s.pemain !== L.bertahan || this.jeda || this.kartu || this.latih || this.pembuka || this.hud.petunjuk || this.kelompok.length || this.alat !== 'geser' || s.hari < 1 || s.usai !== null) return;
    const sekali = (k: string, t: string) => { if (simp.get(k, '0') === '1') return false; simp.set(k, '1'); this.petunjuk(t, 8000, false); return true; };
    if (L.gelap && simp.get('gd-kota-malam', '0') !== '1' && s.hari >= this.cariMalam) { this.cariMalam = s.hari + .15; const a = this.sasaranMalam(s); if (a && sekali('gd-kota-malam', `Malam melindungi serangan balik. Tarik panah seperti contoh${a.kota ? ` ke ${a.kota}` : ''}. Mereka pulang ke garis sebelum terang.`)) { this.lapis.hantu = a.p; this.lapis.hantuTahan = false; setTimeout(() => { if (this.lapis.hantu === a.p) this.lapis.hantu = null; }, 8000); return; } }
    if (s.U.some(u => u.nat === s.pemain && (u.letih ?? 0) > .45) || Object.keys(L.X.jatuh).length > 1) sekali('gd-kota-keluar', 'Batalion yang letih lebih berguna di luar kota. Ketuk, lalu pilih Keluar kota selagi jalan ke selatan terbuka.');
  }
  private cariMalam = 0;
  /** panah malam yang patut dicoba: dari garis yang sedang ditekan ke satuan lawan terdekat, hanya bila perbandingannya masuk akal */
  private sasaranMalam(s: Sim): Arti | null {
    let b: Arti | null = null; for (const u of s.U) { if (u.nat !== s.pemain || u.tempur < .1 || u.keadaan === 'mundur') continue; let v: Korps | null = null, d = 150; for (const q of s.U) if (s.musuh(q.nat, s.pemain)) { const z = Math.hypot(q.x - u.x, q.y - u.y); if (z < d) { d = z; v = q; } } if (!v) continue; const a = artikan(s, [[u.x, u.y], [v.x, v.y]], { tahan: false, kelompok: null, halus: 6 }); if (!a.sebab && a.jenis === 'serang' && a.unit.length > 1 && a.rasio >= .8 && a.rasio > (b?.rasio ?? 0)) b = a; } return b;
  }
  /** Sekali seumur pemasangan: begitu korps pemain menampilkan tanda niat di layar, jelaskan apa itu. */
  private ajarTanda(s: Sim) {
    if (this.jeda || this.kartu || this.latih || this.hud.petunjuk || this.kelompok.length || this.alat !== 'geser' || s.hari < 2 || simp.get('gd-tanda', '0') === '1' || s.laga && s.hari < 6) return; const { K, lapis } = this, [a, , b] = K.tepi;
    if (!s.U.some(u => { if (u.nat !== s.pemain || (u.sadar?.niat ?? 'tahan') === 'tahan') return false; const [x, y] = K.kePx(...lapis.posisi(u)); return lapis.D > 17 && x > 20 && x < K.W - 20 && y > a && y < K.H - b; })) return;
    simp.set('gd-tanda', '1'); this.petunjuk(`Tanda bulat di ${satuan()} adalah niat komandannya. Ketuk untuk membaca alasannya.`, 7000, false);
  }
  /** Kemajuan operasi saat diperintahkan: panah biasanya berpangkal di tanah sendiri, dan bagian itu bukan kemajuan. Diingat per jalur, karena operasi laut mendapat jalur baru setelah mendarat. */
  private awalJalur = new WeakMap<object, number>();
  private awalOperasi(o: Operasi): number {
    const q = (o as { awal?: unknown }).awal; if (typeof q === 'number') return q; let a = this.awalJalur.get(o.p); if (a === undefined) this.awalJalur.set(o.p, a = this.sim!.hari - o.lahir < .5 ? o.maju : 0); return a; // simpanan lama: tidak diketahui, dihitung dari pangkal
  }
  /** Pesan sementara (ms > 0) selalu kembali ke petunjuk dasar keadaan sekarang; teks kosong langsung ke sana. */
  private petunjuk(t: string, ms = 2600, galat = true) {
    const ada = !!this.hud.petunjuk; this.ui.classList.remove('ada-petunjuk'); this.hud.petunjuk?.remove(); delete this.hud.petunjuk; clearTimeout(this.tPetunjuk); const pesan = !!t; if (!t) t = this.petunjukDasar(); if (!t) { if (ada && this.sim?.laga) this.ukurHalangan(); return; }
    const e = el('div', pesan ? `petunjuk pesan${galat ? ' galat' : ''}` : this.alat === 'tahan' || this.latih === 1 && this.contoh?.tahan ? 'petunjuk pesan' : 'petunjuk', t); e.setAttribute('role', 'status'); this.hud.petunjuk = e; this.ui.append(e); this.ui.classList.add('ada-petunjuk'); if (this.sim?.laga) this.ukurHalangan(); if (pesan) this.tPetunjuk = window.setTimeout(() => this.petunjuk(''), ms);
  }
  private tPetunjuk = 0;
  private petunjukDasar(): string {
    if (this.mode !== 'main' || this.kartu || this.akhirNanti) return ''; const c = this.latih === 1 ? this.contoh : null;
    if (this.alat === 'serang') return c && !c.tahan ? `Tarik panah mengikuti contoh ke ${c.kota}` : 'Tarik panah dari garismu ke wilayah lawan'; if (this.alat === 'tahan') return c?.tahan ? 'Gores garis mengikuti contoh' : this.sim?.laga && +simp.get('gd-kota-gores', '0') >= 3 ? '' : 'Gores garis yang harus dipertahankan'; if (this.alat === 'udara') return this.sim?.laga ? `Ketuk ${satuan()} lawan yang harus ditembaki` : `Ketuk ${satuan()} lawan yang harus dibom`;
    if (c) return c.tahan ? `Tekan Bertahan, lalu gores garis ${c.kota}` : c.dari ? `Tekan Serang, lalu tarik panah dari ${c.dari} menyeberang ke ${c.kota}` : `Tekan Serang, lalu tarik panah ke ${c.kota}`; if (this.tawarNetral && !this.kelompok.length) return 'Kamu netral. Ketuk negara tetangga untuk memilih lawan.'; return '';
  }
  /** bilah kelompok korps terpilih, pengganti kartu yang menutupi pasukan yang harus ditarik */
  private segarBilah() {
    this.lapis.pilih = [...this.kelompok]; this.hud.bilah?.remove(); this.ui.classList.toggle('ada-bilah', this.kelompok.length > 0); if (!this.kelompok.length) { if (this.sim?.laga) this.ukurHalangan(); return; }
    this.hud.bilah = el('div', 'bilah', [el('div', '', [el('b', '', `${this.kelompok.length} ${satuan()}${this.sim?.laga ? '' : ' terpilih'}`), el('span', '', this.sim?.laga ? 'Tarik ke tujuannya' : 'Tarik dari salah satunya')]), this.sim?.laga && tombol('', 'Keluar kota', () => this.tarikKelompok(this.kelompok)), tombol('', 'Batal', () => this.lepasKelompok())]); this.ui.append(this.hud.bilah); if (this.sim?.laga) this.ukurHalangan();
  }
  /** perintah keluar kota untuk beberapa satuan sekaligus */
  private tarikKelompok(id: number[]) {
    const s = this.sim!, L = s.laga; if (!L) return; let n = 0; const lewat = new Set<string>(); for (const i of id) { const u = s.uMap.get(i); if (u && L.tarik(u)) { n++; lewat.add(u.keluar!); if (u.jalur) this.lapis.rupa.rute.push({ p: [[u.x, u.y], ...u.jalur.slice(u.jl)], t: 0 }); } }
    this.kelompok = []; this.segarBilah(); this.petunjuk(n ? `${n} ${satuan()} menuju ${dan([...lewat])}` : 'Tidak ada jalan keluar yang masih terbuka', 3200, !n); getar(n ? 22 : [10, 30, 10]); this.audio.sting('click');
  }
  private lepasKelompok() { this.kelompok = []; this.segarBilah(); this.petunjuk(''); }
  /** Pendaratan lawan sering mengejutkan pemain yang menarik semua korpsnya ke garis: ingatkan sekali per perang. */
  private jagaPelabuhan(s: Sim) {
    if (s.laga || !this.ingatPelabuhan || s.hari < this.ingatPelabuhan || this.jeda) return; this.ingatPelabuhan = s.hari + 6; const p = s.pemain; if (!s.N[p].ikut || s.armadaMusuh(p) < s.armada(p) * .5) return;
    const pantai = (c: number) => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (s.D.jenis[c + y * s.D.gw + x] === 0) return true; return false; };
    const k = s.D.kota.filter(q => q.p > 350 && s.M.milik[q.s] === p && pantai(q.s) && !s.U.some(u => s.kawan(u.nat, p) && Math.hypot(u.x - q.x, u.y - q.y) < 200) && s.D.kota.some(z => z.p > 100 && s.musuh(p, s.M.milik[z.s]) && Math.hypot(z.x - q.x, z.y - q.y) < 650 && pantai(z.s))).sort((a, b) => b.p - a.p)[0];
    if (k) { this.kabar(`Pelabuhan ${k.n} tak dijaga`, k.x, k.y, true); this.ingatPelabuhan = 0; }
  }

  // ------------------------------------------------------------ latihan singkat di dalam permainan
  private mulaiLatih() {
    if (this.mode !== 'main' || this.kartu) return; const s = this.sim!; if (s.laga && s.pemain !== s.laga.bertahan) return;
    const kt = this.kotaMisi(s)[0]; if (kt && s.misi!.M.tujuan[0].s.j === 'pegang') { this.petunjuk(`Tekan Bertahan, lalu gores garis untuk menjaga ${kt.n}`, 7000, false); return; }
    const J = s.sk.ajar?.[s.komando ? `${NEGARA[s.pemain].kode}:${s.komando.X.id}` : NEGARA[s.pemain].kode]; if (!kt && J && 'tunjuk' in J) { const q = T.khusus?.proyeksi?.(...J.tunjuk) ?? J.tunjuk; this.K.terbang(q[0], q[1], Math.max(this.K.z, .55), .9); this.petunjuk(J.teks, 9000, false); simp.set(this.kunciLatih(), '1'); return; }
    const c = this.saranSerang(); if (!c) { const dekat = s.rantai.some(r => { for (let i = 0; i < r.n - 1; i += 4) if (r.a[i] === s.pemain || r.b[i] === s.pemain) return true; return false; }); this.petunjuk(dekat ? 'Tekan Serang, lalu tarik panah dari garismu ke wilayah lawan' : `Tekan Pasukan untuk melatih ${satuan()}, atau Bertahan untuk menjaga satu garis`, 6000, false); return; } // tanpa contoh, jangan hentikan perang
    this.latih = 1; this.pasangContoh(c); this.setJeda(true);
  }
  private pasangContoh(c: Contoh) {
    this.contoh = c; this.lapis.hantu = c.p; this.lapis.hantuTahan = !!c.tahan; const K = this.K, [a, k, b, l] = K.tepi, e = c.p[c.p.length - 1], x0 = Math.min(c.p[0][0], e[0]), y0 = Math.min(c.p[0][1], e[1]), x1 = Math.max(c.p[0][0], e[0]), y1 = Math.max(c.p[0][1], e[1]);
    const ruang = T.laga ? 170 : this.sim!.komando?.data.id === 'luzon' /* semenanjung sempit: pasukannya bertumpuk bila dilihat dari jauh */ ? 120 : 380, z = Math.min((K.W - k - l) / (x1 - x0 + ruang), (K.H - a - b) / (y1 - y0 + ruang)); K.terbang((x0 + x1) / 2, (y0 + y1) / 2, Math.min(T.laga ? .95 : 9, this.zoomBebas(x0, y0, x1, y1, z), Math.max(z, (K.W - k - l) / (x1 - x0 + 90)))); this.petunjuk('');
  }
  /** garis bergeser selama contoh belum diikuti: jangan menunjuk kota yang sudah direbut */
  private segarContoh(s: Sim) { const c = this.contoh; if (!c || this.latih !== 1 || this.lapis.sketsa) return; const a = c.p[0], e = c.p[c.p.length - 1]; if (c.tahan ? s.kawan(s.pemain, s.milikDi(e[0], e[1])) : s.kawan(s.pemain, s.milikDi(a[0], a[1])) && s.musuh(s.pemain, s.milikDi(e[0], e[1]))) return; const b = this.saranSerang(); this.contoh = b; this.lapis.hantu = b?.p ?? null; this.lapis.hantuTahan = !!b?.tahan; if (!b) this.latih = 0; this.petunjuk(''); }
  /** Panah contoh yang benar-benar bisa dijalankan: tiap calon dinilai dengan pengartian goresan yang sama seperti panah pemain. */
  private saranSerang(): Contoh | null {
    const s = this.sim!, p = s.pemain, { gw } = s.D; const nilai = (q: P2[]) => artikan(s, q, { tahan: false, kelompok: null, halus: 10 }); const F: P2[] = []; for (let i = 0; i < s.M.nFront; i += 2) { const c = s.M.front[i]; if (s.M.milik[c] === p && (!s.komando || s.komando.diSel(c))) F.push([(c % gw + .5) * 10, (((c / gw) | 0) + .5) * 10]); }
    const terbaik = (c: { p: P2[]; kota: string; dari: string; v: number }[], min: number, laut: boolean): Contoh | null => { let b: Contoh | null = null, bv = 0; for (const q of c.sort((x, y) => y.v - x.v).slice(0, 18)) { const a = nilai(q.p); if (a.sebab || a.laut !== laut || a.unit.length < (laut ? 1 : 2) || a.rasio < min || (laut && !this.lewatLaut(a.p))) continue; const v = q.v * Math.min(2.2, a.rasio); if (v > bv) { bv = v; b = { p: q.p, kota: q.kota, dari: q.dari }; } } return b; };
    const J = s.sk.ajar?.[s.komando ? `${NEGARA[p].kode}:${s.komando.X.id}` : NEGARA[p].kode], pr = T.khusus?.proyeksi ?? (s.laga ? (x: number, y: number): P2 => [x, y] : undefined);
    const kt = this.kotaMisi(s)[0]; if (!kt && J && 'garis' in J && pr) { const a = artikan(s, J.garis.map(q => pr(q[0], q[1])), { tahan: true, kelompok: null, halus: 10 }); if (!a.sebab) return { p: a.p, kota: J.teks, dari: '', tahan: true }; }
    const tuju: { ke: string; dari?: string } | null = kt ? { ke: kt.n } : J && 'ke' in J ? J : null, darat = [], seberang = [];
    for (const k of s.D.kota) {
      if (!s.musuh(p, s.M.milik[k.s]) || (tuju ? k.n !== tuju.ke : k.p < 120)) continue; if (!tuju && s.komando && !s.komando.di(k.x, k.y)) continue; /* contoh tidak menunjuk ke luar komandonya */ let q: P2 | null = null, bd = 1e9; for (const f of F) { const d = Math.hypot(k.x - f[0], k.y - f[1]); if (d < bd) { bd = d; q = f; } }
      if (q && bd >= (tuju ? 5 : 60) && bd <= 420) { const dx = (k.x - q[0]) / bd, dy = (k.y - q[1]) / bd, ekor = Math.max(35, 95 - bd); darat.push({ p: [[q[0] - dx * ekor, q[1] - dy * ekor], [(q[0] + k.x) / 2 - dy * bd * .1, (q[1] + k.y) / 2 + dx * bd * .1], [k.x, k.y]] as P2[], kota: k.n, dari: '', v: Math.sqrt(k.p) / Math.pow(bd + 60, 1.6) }); }
      if (!tuju || tuju.dari) for (const o of s.D.kota) { if (tuju?.dari ? o.n !== tuju.dari || !s.kawan(p, s.M.milik[o.s]) : o.p < 250 || s.M.milik[o.s] !== p) continue; const d = Math.hypot(o.x - k.x, o.y - k.y); if (d > 90 && d < (tuju ? 1500 : 820)) seberang.push({ p: [[o.x, o.y], [k.x, k.y]] as P2[], kota: k.n, dari: o.n, v: Math.sqrt(k.p) / Math.pow(d + 120, 1.4) }); }
    }
    if (tuju) return terbaik(darat, .5, false) ?? terbaik(seberang, .3, true);
    return terbaik(darat, 1.15, false) ?? terbaik(seberang, 1.3, true) ?? terbaik(darat, .8, false);
  }

  // ------------------------------------------------------------ input
  private pasangInput(cv: HTMLCanvasElement) {
    const pt = new Map<number, { x: number; y: number }>(); let mx = 0, my = 0, gerak = false, jenis: 'geser' | 'sketsa' | 'unit' | '' = '', vx = 0, vy = 0, lt = 0, jarak = 0, tX = 0, tY = 0, tT = 0, unit: Korps | null = null; let g: P2[] = [];
    const pos = (e: PointerEvent) => ({ x: e.clientX - cv.getBoundingClientRect().left, y: e.clientY - cv.getBoundingClientRect().top });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if ((this.mode !== 'main' && this.mode !== 'pilih') || this.akhirNanti) return; cv.setPointerCapture(e.pointerId); const p = pos(e); pt.set(e.pointerId, p); this.jariDi = true; this.K.henti();
      if (pt.size === 1) { mx = p.x; my = p.y; gerak = false; vx = vy = 0; lt = e.timeStamp; unit = null; jenis = ''; g = []; if (this.mode === 'main') { if (e.button === 2 || e.button === 1) jenis = 'geser'; else if (this.alat === 'serang' || this.alat === 'tahan') { jenis = 'sketsa'; g = [this.K.keKm(p.x, p.y)]; } else if (this.alat === 'geser' && (this.lapis.skala > (this.sim!.laga ? 0 : 12) /* gerbang kota baru terlihat dari jauh */ || this.kelompok.length)) { const u = this.lapis.kena(this.sim!, p.x, p.y, q => q.nat === this.sim!.pemain && !q.jenderal && q.keadaan !== 'laut', e.pointerType === 'mouse' ? 14 : 22); if (u) { unit = u; jenis = 'unit'; g = [this.lapis.posisi(u)]; } } } }
      else { this.batalSketsa(); jenis = 'geser'; gerak = true; const [a, b] = [...pt.values()]; jarak = Math.hypot(a.x - b.x, a.y - b.y); mx = (a.x + b.x) / 2; my = (a.y + b.y) / 2; vx = vy = 0; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pt.has(e.pointerId)) return; const p = pos(e), l = pt.get(e.pointerId)!; pt.set(e.pointerId, p);
      if (pt.size >= 2) { const [a, b] = [...pt.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; this.K.geser(cx - mx, cy - my); if (jarak > 0) this.K.zoomDi(cx, cy, d / jarak, true); jarak = d; mx = cx; my = cy; return; }
      if (!gerak && Math.hypot(p.x - mx, p.y - my) > (e.pointerType === 'mouse' ? 4 : 9)) { gerak = true; if (jenis === '') jenis = 'geser'; if (jenis === 'sketsa' || jenis === 'unit') { this.audio.startScribble(); this.lapis.hantu = null; } } if (!gerak) return;
      if (jenis === 'geser') { this.K.geser(p.x - l.x, p.y - l.y); const dt = Math.max(1, e.timeStamp - lt) / 1000; vx = vx * .6 + (p.x - l.x) / dt * .4; vy = vy * .6 + (p.y - l.y) / dt * .4; lt = e.timeStamp; }
      else { const k = this.K.keKm(p.x, p.y), z = g[g.length - 1]; if (Math.hypot(k[0] - z[0], k[1] - z[1]) * this.K.z > 5) { g.push(k); this.audio.scribbleSpeed(Math.hypot(p.x - l.x, p.y - l.y)); } this.tarikan ??= { x: 0, y: 0, x0: mx, y0: my, g, u: jenis === 'unit' ? unit : null }; this.tarikan.x = p.x; this.tarikan.y = p.y; this.sketsa(g, jenis === 'unit' ? unit : null); }
    });
    const lepas = (e: PointerEvent, batal: boolean) => {
      if (!pt.has(e.pointerId)) return; const p = pos(e); pt.delete(e.pointerId); this.jariDi = pt.size > 0; if (pt.size === 1) { const q = [...pt.values()][0]; mx = q.x; my = q.y; jenis = 'geser'; gerak = true; vx = vy = 0; lt = e.timeStamp; return; } if (pt.size) return; this.audio.stopScribble();
      if (batal) { this.batalSketsa(); return; }
      this.tarikan = null; if (gerak) { if (jenis === 'geser') { if (e.timeStamp - lt < 60 && Math.hypot(vx, vy) > 120) this.K.lempar(Math.max(-2600, Math.min(2600, vx)), Math.max(-2600, Math.min(2600, vy))); } else this.lepasSketsa(g, jenis === 'unit' ? unit : null); }
      else { if (e.timeStamp - tT < 290 && Math.hypot(p.x - tX, p.y - tY) < 26 && this.alat === 'geser' && !this.kelompok.length) { this.tutupKartu(); this.K.zoomDi(p.x, p.y, 1.9); tT = 0; return; } tT = e.timeStamp; tX = p.x; tY = p.y; this.ketuk(p.x, p.y); }
    };
    cv.addEventListener('pointerup', e => lepas(e, false)); cv.addEventListener('pointercancel', e => lepas(e, true));
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); this.K.zoomDi(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * .0024)); }, { passive: false });
  }
  /** Tombol kembali Android dan Escape: selalu mundur satu lapis. false = biarkan aplikasi ke latar belakang. */
  kembali(): boolean {
    if (this.layarSetel) { this.tutupSetelan(); return true; }
    if (this.mode === 'pilih') { if (this.layarKom) this.tutupKomando(); else void this.bukaMenu(true); return true; } if (this.mode === 'menu' && this.ui.querySelector('.menu.perang')) { this.tampilMenu(); return true; } if (this.mode === 'akhir') { this.keMenu(); return true; } if (this.mode !== 'main') return false; if (this.akhirNanti || this.lembarHilang) return true;
    if (this.lapis.sketsa) this.batalSketsa(); else if (this.hud.tanya) this.tutupTanya(); else if (this.kartuIsi?.mundur) this.kartuIsi.mundur(); else if (this.kartu) this.tutupKartu(); else if (this.alat !== 'geser') this.pakai(this.alat); else if (this.kelompok.length) this.lepasKelompok(); else this.kartuMenu(); return true;
  }
  private keMenu() { this.akar.querySelector('.akhir')?.remove(); void this.bukaMenu(); }
  private tombolKeyboard(e: KeyboardEvent) {
    if (e.key === 'Escape') { if (this.kembali()) e.preventDefault(); return; } if (this.mode !== 'main' || this.akhirNanti || this.lembarHilang || this.layarSetel) return;
    // Spasi dan Enter pada tombol yang sedang fokus menekan tombol itu, bukan menjeda permainan
    if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement | null)?.closest?.('button')) return; const K = this.K;
    if (e.key === ' ') { e.preventDefault(); if (!e.repeat) this.tekanJeda(); } else if (e.key === '1') this.pakai('serang'); else if (e.key === '2') this.pakai('tahan'); else if (e.key === '3') this.pakai('udara'); else if (e.key === '4') this.kartuPasukan(); else if (e.key === '+' || e.key === '=') K.zoomDi(K.W / 2, K.H / 2, 1.4); else if (e.key === '-') K.zoomDi(K.W / 2, K.H / 2, .7); else if (e.key.startsWith('Arrow')) K.geser(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0, e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
  }

  /** Artikan goresan: korps mana, ke mana, seberapa unggul (logikanya di goresan.ts). */
  private artikan(g: P2[], u: Korps | null): Arti { const s = this.sim!, k = this.kelompok.map(i => s.uMap.get(i)!).filter(Boolean); return artikan(s, g, { tahan: this.alat === 'tahan' && !u, kelompok: u ? (this.kelompok.includes(u.id) ? k : [u]) : k.length ? k : null, halus: 6 / this.K.z }); }
  private sketsa(g: P2[], u: Korps | null) {
    if (g.length < 2) return; const a = this.artikan(g, u), s = this.sim!; const w = NEGARA[s.pemain].aksen; const jumlah = `${a.unit.length} ${satuan()}`; let teks: string, nada = '#17766f';
    if (a.sebab) { teks = a.sebab; nada = '#cf2f4b'; } else if (a.jenis === 'tahan') { const g = s.laga?.garisDi(a.p); teks = g ? `${jumlah} di garis ${g.nama}\nBarikadenya sudah disiapkan` : `${jumlah} bertahan di sini`; } else if (a.keluar) teks = `${jumlah} keluar lewat ${a.keluar}`; else if (a.jenis === 'gerak') teks = `${jumlah} pindah${a.kota ? ` ke ${a.kota}` : ''}`; else { const r = a.rasio; nada = r >= 1.9 ? '#17766f' : r >= 1.15 ? '#c98a14' : '#cf2f4b'; teks = `${jumlah}${a.kota ? ` ke ${a.kota}` : ' maju'}${a.laut ? ', lewat laut' : ''}\n${r >= 6 ? 'Hampir tanpa perlawanan' : `${r < 1.15 ? 'Lemah' : 'Unggul'} ${r.toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} banding 1`}`; if (s.laga?.A.malam) teks += s.laga.gelap ? '\nMalam, lebih terlindung' : '\nSiang, terlihat meriam lawan'; }
    this.lapis.sketsa = { p: a.p, jenis: a.jenis, warna: a.sebab ? '#8f9896' : w, teks, nada }; this.lapis.pilih = a.unit.map(q => q.id);
  }
  private tarikan: { x: number; y: number; x0: number; y0: number; g: P2[]; u: Korps | null } | null = null;
  /** peta kota ikut bergulir selagi jari yang menarik garis atau satuan berada di tepi layar */
  private geserTepi(dt: number) {
    const q = this.tarikan!, K = this.K, m = 38; if (!this.sim?.laga || !this.lapis.sketsa) return; const sisi = (v: number, v0: number, L: number) => v < m && v0 > m * 1.5 ? 1 : v > L - m && v0 < L - m * 1.5 ? -1 : 0, dx = sisi(q.x, q.x0, K.W), dy = sisi(q.y, q.y0, K.H); if (!dx && !dy) return;
    const x = K.x, y = K.y; K.geser(dx * dt * 300, dy * dt * 300); if (K.x === x && K.y === y) return; const k = K.keKm(q.x, q.y), z = q.g[q.g.length - 1]; if (Math.hypot(k[0] - z[0], k[1] - z[1]) * K.z > 5) { q.g.push(k); this.sketsa(q.g, q.u); }
  }
  /** buang goresan yang belum jadi perintah; pilihan pemain dan panah contoh kembali seperti semula */
  private batalSketsa() { this.tarikan = null; this.lapis.sketsa = null; this.lapis.pilih = [...this.kelompok]; this.lapis.hantu = this.latih === 1 ? this.contoh?.p ?? null : null; }
  /** kota dan kepulauan punya latihan sendiri, jadi diajarkan sekali lagi walau perang di benua sudah pernah dicoba */
  private kunciLatih() { return this.sim?.laga ? 'gd-latih-kota' : this.sim?.pulau ? 'gd-latih-pulau' : 'gd-latih'; }
  private selesaiLatih() { this.latih = 0; this.contoh = null; this.lapis.hantu = null; simp.set(this.kunciLatih(), '1'); this.setJeda(false); }
  /** sesudah goresan pertama: yang belum mendapat perintah tidak berangkat sendiri, jadi tunjukkan garis berikutnya yang paling dekat dengan mereka */
  private ajakCadangan(s: Sim, p: P2[]): string {
    const L = s.laga!, G = L.A.garis, i = G.findIndex(q => q.nama === L.garisDi(p)?.nama), sisa = s.U.filter(u => u.nat === s.pemain && !u.op && !u.jaga && !u.keluar), jarak = (u: Korps, q: P2[]) => Math.min(...q.map(z => Math.hypot(z[0] - u.x, z[1] - u.y))); let b = -1, bn = 0; G.forEach((q, k) => { if (k <= i + 1 && k < G.length - 1 || L.X.jatuh[q.nama] !== undefined) return; const n = sisa.filter(u => jarak(u, q.p) < 170).length; if (n > bn) { bn = n; b = k; } });
    if (b < 0 || sisa.length < 2) return 'Batalion menempati garis itu dan berlindung di barikadenya. Bila mulai lepas, gores garis berikutnya di selatan.'; this.lapis.rupa.denyut = { nama: G[b].nama, t: 7 }; return `${['', '', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas', 'Dua belas'][sisa.length] ?? sisa.length} ${satuan()} masih menunggu di selatan. Gores ${G[b].nama} supaya mereka menyiapkannya.`;
  }
  private lepasSketsa(g: P2[], u: Korps | null) {
    const s = this.sim!; let L = 0; for (let i = 1; i < g.length; i++) L += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); if (g.length < 2 || L * this.K.z < 18) { this.batalSketsa(); return; } const a = this.artikan(g, u); this.batalSketsa();
    if (a.netral) { this.alat = 'geser'; this.segarHud(); this.kartuNegara(a.netral); this.petunjuk(`${a.sebab}. Nyatakan perang dulu.`, 4200); return; }
    if (a.sebab || !a.unit.length) { this.petunjuk(a.sebab || `Tidak ada ${satuan()} yang siap di dekat sini`); getar([10, 30, 10]); return; }
    this.kelompok = []; this.segarBilah(); this.alat = 'geser'; this.petunjuk('');
    if (a.keluar) { for (const q of a.unit) s.laga!.tarik(q, a.keluar); this.petunjuk(`Menuju ${a.keluar}. Mereka keluar dari pertempuran di sana.`, 3200, false); }
    else if (a.jenis === 'gerak') { const e = a.p[a.p.length - 1]; a.unit.forEach((q, i) => { const w = i * 2.4, r = 16 * Math.sqrt(i); const c = s.selKawan(e[0] + Math.cos(w) * r, e[1] + Math.sin(w) * r, s.pemain, 8); if (c >= 0) s.pindahkan(q, (c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10); }); if (this.latih === 1 && s.pulau) { this.selesaiLatih(); this.petunjuk('Pasukan berangkat ke sana. Tekan Bertahan untuk menjaga satu garis panjang.', 5200, false); } /* ia sudah bisa memerintah dengan caranya sendiri: jangan menahan waktunya */ }
    else if (a.jenis === 'tahan') { s.serang(s.pemain, a.p, a.unit.map(q => q.id), 'tahan'); if (s.laga) simp.set('gd-kota-gores', String(+simp.get('gd-kota-gores', '0') + 1)); if (this.latih === 1 && this.contoh?.tahan) { this.selesaiLatih(); this.petunjuk(s.laga ? this.ajakCadangan(s, a.p) : `${Satuan()} bergerak ke garis itu dan menggali parit. ${this.laju === TUNGGU ? 'Waktu berjalan cepat sampai ada yang membutuhkanmu.' : `Latih ${satuan()} baru lewat tombol Pasukan.`}`, 6200, false); } }
    else {
      const o = s.serang(s.pemain, (a.laut && this.lewatLaut(a.p)) || a.p, a.unit.map(q => q.id));
      if (o) { if (a.kota) o.kota = a.kota; /* tujuan di kartu sama dengan yang tertulis saat panah ditarik */ this.kartuOperasi(o); if (this.latih === 1) { this.selesaiLatih(); this.petunjuk(`Pasukan bergerak. Atur jumlah ${satuan()} di kartu ini, atau tarik panah kedua untuk menjepit.`, 5200, false); } }
    }
    this.tempo.sentuh(); getar(22); this.audio.sting('order'); this.segarHud();
  }
  /** panah laut mengikuti jalur air yang sah, bukan menabrak tanjung */
  private lewatLaut(p: P2[]): P2[] | null { const s = this.sim!; const air = (q: P2) => s.D.jenis[s.sel(q[0], q[1])] === 0 && !s.D.walk[s.sel(q[0], q[1])]; const a = p.findIndex(air); let b = -1; p.forEach((q, i) => { if (air(q)) b = i; }); if (a < 0) return null; const r = jalurLaut(s, p[Math.max(0, a - 1)], p[a], p[b], p[Math.min(p.length - 1, b + 1)]); return r ? [...p.slice(0, Math.max(0, a - 1)), ...r, ...p.slice(b + 2)] : null; }

  private ketuk(x: number, y: number) {
    const s = this.sim!; if (this.mode === 'pilih' && this.layarKom) { const k = this.layarKom.di(...this.K.keKm(x, y)); if (k && k !== this.pilihKom) { this.audio.sting('click'); this.bukaKomando(k); } return; }
    if (this.mode === 'pilih') { const [a, b] = this.K.keKm(x, y), c = s.selKawan(a, b, s.milikDi(a, b), 1); const n = c >= 0 ? s.M.milik[c] : 0; if (n > 0 && s.D.walk[s.sel(a, b)] && s.N[n].hidup && s.U.some(u => u.nat === n)) { this.pilihNat = n; this.aWarna = 0; this.lukisPilih(); this.bingkaiPilih(.8); this.audio.sting('click'); } return; }
    if (this.mode !== 'main') return; const [kx, ky] = this.K.keKm(x, y);
    const pesan = (t: string) => { this.petunjuk(t, 2400); getar([10, 30, 10]); }, n = s.D.walk[s.sel(kx, ky)] ? s.milikDi(kx, ky) : 0, hidup = n > 0 && s.N[n].hidup;
    if (this.alat === 'udara') {
      const x = this.sebabUdara(), jauh = !x && s.laga?.sebabTembak(s.pemain, kx, ky); if (jauh) { pesan(jauh); return; } if (!x && !s.laga && !s.sasaranUdara(s.pemain, kx, ky)) { pesan(`Tidak ada ${satuan()} lawan di sini`); return; } // alat tetap aktif, industri tidak terpotong
      this.tempo.sentuh();
      this.alat = 'geser'; this.segarHud(); if (x || !s.udara(s.pemain, kx, ky)) { pesan(x || 'Pesawat belum bisa berangkat'); return; }
      this.lapis.bidik = { x: kx, y: ky, r: s.laga ? s.serbuUdara[s.serbuUdara.length - 1].r : 105 }; setTimeout(() => { this.lapis.bidik = null; }, 1900); getar(26); this.petunjuk(''); this.segarHud(); return;
    }
    if (this.alat !== 'geser') { if (hidup && !s.kawan(n, s.pemain) && !s.musuh(n, s.pemain)) { this.alat = 'geser'; this.segarHud(); this.kartuNegara(n); } else pesan(this.alat === 'serang' ? 'Jangan diketuk. Tarik jarimu dari garismu sampai ke sasaran.' : 'Jangan diketuk. Gores garisnya dengan jarimu.'); return; }
    const o = this.lapis.kenaOperasi(s, x, y), u = this.lapis.skala > 9 ? this.lapis.kena(s, x, y, () => true, 24) : null;
    if (this.kelompok.length) { if (u?.nat === s.pemain && !u.jenderal) { this.kelompok = this.kelompok.includes(u.id) ? this.kelompok.filter(i => i !== u.id) : [...this.kelompok, u.id]; this.segarBilah(); } else this.lepasKelompok(); this.audio.sting('click'); return; }
    if (u && s.pulau) { const t = this.lapis.pulau.kenaTempat(this.K, s, x, y), p = this.lapis.posisi(u), [a, b] = this.K.kePx(p[0], p[1]); if (t && t.jauh !== undefined && t.jauh < 15 && t.jauh < Math.hypot(a - x, b - y) && t.jenis !== 'rencana') { this.kartuTempat(t.jenis, t.nama); return; } } // jari tepat di tanda ladang atau lapangan di sebelah pasukannya
    if (u) { this.kartuKorps(u); return; } if (o) { this.kartuOperasi(o); return; } if (this.kartu) { this.tutupKartu(); return; } const tm = s.pulau || s.komando ? this.lapis.pulau.kenaTempat(this.K, s, x, y) : null; if (tm) { if (tm.jenis === 'rencana') this.kartuRencana(tm.nama); else this.kartuTempat(tm.jenis, tm.nama); return; } if (hidup) this.kartuNegara(n);
  }

  // ------------------------------------------------------------ kartu
  private tutupKartu() {
    const menu = this.kartuIsi?.jenis === 'menu' || this.kartuIsi?.jenis === 'minta', j = this.jedaSebelum; this.ui.classList.remove('ada-kartu', 'ada-menu'); this.kartu?.remove(); this.kartu = null; this.kartuIsi = null; this.lapis.pilih = [...this.kelompok]; this.lapis.operasi = 0;
    if (menu && j !== null) { this.jedaSebelum = null; this.setJeda(j); } this.petunjuk(''); this.ukurHalangan();
  }
  private bukaKartu(jenis: string, id: number, isi: (k: HTMLElement) => () => void, di?: P2) {
    this.tutupKartu(); const k = el('section', `kartu k-${jenis}`); k.addEventListener('pointerdown', e => e.stopPropagation()); const segar = isi(k); this.kartu = k; this.kartuIsi = { jenis, id, segar }; this.ui.append(k); this.ui.classList.add('ada-kartu'); this.ui.classList.toggle('ada-menu', jenis === 'menu'); this.petunjuk(''); segar(); this.ukurHalangan(); if (di && this.kartu === k) this.tampakkan(di[0], di[1]);
  }
  /** geser kamera secukupnya supaya objek kartu tidak tertutup kartunya sendiri */
  private tampakkan(x: number, y: number) {
    const K = this.K, k = this.kartu; if (!k || this.latih === 1) return; const [px, py] = K.kePx(x, y), r = 84; let dx = 0, dy = 0; if (K.W <= K.H) dy = Math.max(0, py - (k.offsetTop - r)); else if (py > k.offsetTop - r) dx = Math.min(0, px - (k.offsetLeft + k.offsetWidth + r)); if (!dx && !dy) return;
    const [a, ka, b, l] = K.tepi; K.terbang(K.x + (dx - (ka - l) / 2) / K.z, K.y + (dy - (b - a) / 2) / K.z, K.z, .45);
  }
  private kepala(ic: Node | null, judul: string, sub: HTMLElement | string) { return el('div', 'kepala', [ic, el('div', '', [el('h3', '', judul), typeof sub === 'string' ? el('p', '', sub) : sub]), tombol('silang', [ikon('tutup', 22)], () => this.tutupKartu(), 'Tutup')]); }

  /** lukisan kecil di atas lembar: sisi u piksel, titik asal di tengah */
  private gambarKecil(u: number, lukis: (c: CanvasRenderingContext2D) => void) { const d = 3, c = el('canvas'); c.width = c.height = u * d; c.style.width = c.style.height = `${u}px`; const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, u * d / 2, u * d / 2); lukis(x); return c; }
  /** Pilihan sebaris. @param f dipanggil dengan nomor pilihan yang ditekan */
  private pilihan(judul: string, opsi: string[], kini: number, f: (i: number) => void) { const g = el('div', 'tingkat', opsi.map((q, i) => { const b = tombol('', q, () => { f(i); g.querySelectorAll('button').forEach((x, z) => x.setAttribute('aria-pressed', String(z === i))); }); b.setAttribute('aria-pressed', String(i === kini)); return b; })); g.setAttribute('role', 'group'); g.setAttribute('aria-label', tr(judul)); return el('div', 'pilihan-satu', [el('p', '', judul), g]); }
  /** Kendali dua arah inisiatif korps. Di kartu korps penjelasannya baru muncul setelah diubah, supaya kartunya tetap pendek. */
  private kendaliInisiatif(ringkas: boolean) {
    const s = this.sim!, ket = el('p', 'arti'), tulis = () => { ket.textContent = tr(s.patuh ? `${Satuan()} tetap mengikuti garis depan, tetapi tidak bertindak atas kemauan sendiri.` : `${Satuan()} tanpa perintah boleh menutup sayap, bertukar saat lelah, mundur ke medan yang lebih baik, ikut maju di samping serangan, dan keluar dari jepitan.`); }; tulis(); ket.hidden = ringkas;
    const q = this.pilihan(`Inisiatif ${satuan()}`, ['Bebas', 'Tunggu perintah'], s.patuh ? 1 : 0, i => { s.patuh = i === 1; tulis(); ket.hidden = false; this.audio.sting('click'); this.kartuIsi?.segar(); }); q.append(ket); q.classList.add('inisiatif'); return q;
  }
  private tulisCuaca(s: Sim, u: Korps): string {
    const C = s.cuaca; if (!C) return ''; const i = s.sel(u.x, u.y); if (C.dingin(i) > .4) return 'Musim dingin memperlambat gerak di sini.'; if (C.sawah(i) > .4) return 'Sawah di sini tergenang. Tank lambat di luar jalan.'; return C.basah(i) > .5 ? 'Hujan muson memperlambat gerak di luar rel dan jalan.' : '';
  }
  private kartuKorps(u: Korps) {
    const s = this.sim!, milik = s.dipegang(u) && u.nat === s.pemain, wakil = u.nat === s.pemain && !!u.jenderal; this.bukaKartu('korps', u.id, k => {
      const st = el('p'), lt = el('span'), lap = el('div', 'lapor', [lt]), cu = el('p', 'arti cuaca'), uk = el('div', 'ukur'); let tanda = ''; const pasangTanda = (n: Niat | '') => { const a = Math.atan2(u.hy, u.hx) + Math.PI / 2, k = `${n}${Math.round(a * 8)}`; if (k === tanda) return; tanda = k; lap.querySelector('canvas')?.remove(); if (n) lap.prepend(this.gambarKecil(24, c => lukisTanda(c, n, 11, a))); }; const B: [string, HTMLElement, HTMLElement, HTMLElement][] = []; const baris = (n: string) => { const i = el('i'), b = el('div', 'batang', [i]), v = el('span'); uk.append(el('span', '', n), b, v); B.push([n, b, i, v]); }; ['Personel', ...(u.tank0 ? ['Tank'] : []), 'Meriam', 'Organisasi', 'Suplai', 'Parit', ...(s.laga ? ['Letih'] : []), 'Pengalaman'].slice(0, s.pulau && this.K.H < 700 ? u.tank0 ? 5 : 4 : 9).forEach(baris);
      k.append(this.kepala(this.pionCanvas(u.nat, u.tipe, 54, String(u.no)), u.nama, st), lap, cu, uk);
      const serah = () => s.komando && tombol('', 'Serahkan', () => { s.komando!.serahkan([u.id]); this.petunjuk(`${u.nama} kini dipimpin ${s.komando!.data.jenderal ?? 'jenderal'}`, 2600, false); this.tutupKartu(); this.audio.sting('click'); });
      if (milik) { if (!s.pulau) k.append(this.kendaliInisiatif(true)); /* di kepulauan kartunya sudah memuat pengungsian dan penyerahan; inisiatif tetap ada di menu */ const bb = tombol('', '', () => { if (u.jaga || u.op) s.bebaskan(u); else s.pindahkan(u, u.x, u.y); this.kartuIsi?.segar(); }); bb.dataset.b = '1'; k.append(el('div', 'aksi', [bb, tombol('', 'Pilih sekitar', () => { this.kelompok = [u.id, ...s.terdekat(u.nat, u.x, u.y, 130).filter(q => q !== u && !q.jenderal).slice(0, 7).map(q => q.id)]; this.tutupKartu(); this.segarBilah(); this.audio.sting('click'); }), !s.pulau && serah(), !!s.laga && (() => { const t = tombol('', '', () => { if (u.keluar) s.bebaskan(u); else if (!s.laga!.tarik(u)) this.petunjuk('Tidak ada jalan keluar yang masih terbuka', 2600); this.kartuIsi?.segar(); this.audio.sting('click'); }); t.dataset.k = '1'; return t; })()])); }
      const ung = milik && s.pulau ? el('p', 'arti ungsi') : null; if (ung) { const bt = tombol('', '', () => { if (u.keluar) s.bebaskan(u); else { const q = pelabuhanUngsi(s, u)[0]; if (!q || !s.pulau!.ungsikan(u, q.p.kota)) this.petunjuk('Tidak ada pelabuhan yang masih bisa dicapai', 2600); } this.tempo.sentuh(); this.kartuIsi?.segar(); this.audio.sting('click'); }); bt.dataset.u = '1'; const b2 = serah(), ld = this.ladangDekat(s, u), b3 = ld && tombol('bahaya', `Rusak ${ld.split(' ')[0].toLowerCase()}`, () => this.kartuTempat('ladang', ld)); k.append(ung, el('div', 'aksi', [bt, b3, b2])); }
      if (wakil && s.komando) { const dekat = s.terdekat(u.nat, u.x, u.y, 160).filter(q => q.jenderal && q !== u).slice(0, 7), ambil = (id: number[]) => { s.komando!.ambil(id); this.tempo.sentuh(); this.tutupKartu(); this.kelompok = id.length > 1 ? id : []; this.segarBilah(); if (id.length < 2) this.petunjuk(`${u.nama} kini menunggu perintahmu`, 2600, false); this.audio.sting('click'); getar(14); }; k.append(el('p', 'arti serah', `Dipimpin ${s.komando.data.jenderal ?? 'jenderal'}. Bila diambil, satuan ini menunggu perintahmu.`), el('div', 'aksi', [tombol('isi', 'Ambil alih', () => ambil([u.id])), dekat.length > 0 && tombol('', `Beserta ${dekat.length} di sekitarnya`, () => ambil([u.id, ...dekat.map(q => q.id)]))])); }
      this.lapis.pilih = [u.id];
      return () => {
        if (!s.uMap.has(u.id)) { this.tutupKartu(); return; } const kota = s.D.kota.reduce((a, q) => Math.hypot(q.x - u.x, q.y - u.y) < Math.hypot(a.x - u.x, a.y - u.y) ? q : a); const laut = u.keadaan === 'laut' || u.keadaan === 'jalan' && !s.D.walk[s.sel(u.x, u.y)], kd = s.apakahTerkepung(u) ? 'Terkepung' : laut ? 'Berlayar' : u.keadaan === 'mundur' ? 'Mundur untuk menyusun diri' : u.keadaan === 'jalan' ? 'Berbaris' : u.keadaan === 'serang' ? 'Menyerang' : u.tempur > .15 ? 'Bertempur' : u.keluar ? s.laga ? `Keluar lewat ${u.keluar}` : 'Mengungsi' : u.jaga ? 'Menahan posisi' : 'Siaga di garis'; st.textContent = tr(`${kd}, ${laut ? 'di laut' : `dekat ${kota.n}`}`); const niat = u.sadar?.niat ?? 'tahan', lp = milik ? laporan(s, u) : niat === 'terobos' ? `${Satuan(u.tipe)} ini mencoba menerobos kepungan.` : ''; lap.hidden = !lp; if (lt.textContent !== tr(lp)) lt.textContent = tr(lp); pasangTanda(lp && niat !== 'tahan' ? niat : ''); const cc = u.keadaan === 'laut' ? '' : this.tulisCuaca(s, u); cu.hidden = !cc; if (cu.textContent !== cc) cu.textContent = tr(cc);
        const V: Record<string, [number, string]> = { Personel: [u.men / u.men0, ribu(orang(u.men))], Tank: [u.tank / Math.max(1, u.tank0), ribu(tank(u.tank))], Meriam: [u.art / u.art0, ribu(meriam(u.art))], Letih: [u.letih ?? 0, `${Math.round((u.letih ?? 0) * 100)}%`], Organisasi: [u.org, `${Math.round(u.org * 100)}%`], Suplai: [u.sup, `${Math.round(u.sup * 100)}%`], Parit: [u.parit, `${Math.round(u.parit * 100)}%`], Pengalaman: [u.xp, `${Math.round(u.xp * 100)}%`] };
        for (const [n, b, i, v] of B) { const [f, t] = V[n]; i.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; v.textContent = tr(t); if (n === 'Organisasi' || n === 'Suplai') b.className = `batang ${f > .6 ? 'baik' : f > .3 ? 'sedang' : 'buruk'}`; } const bb = k.querySelector('[data-b]'); if (bb) bb.textContent = tr(u.jaga || u.op ? 'Kembali ke garis' : 'Tahan di sini'); const kl = k.querySelector('[data-k]'); if (kl) kl.textContent = tr(u.keluar ? 'Batal keluar' : 'Keluar kota');
        if (ung) { const q = u.keluar ? s.pulau!.daftarPelabuhan(u.nat).find(z => z.kota.n === u.keluar) : pelabuhanUngsi(s, u)[0], bt = k.querySelector('[data-u]') as HTMLButtonElement; bt.textContent = tr(u.keluar ? 'Batal mengungsi' : 'Ungsikan'); bt.hidden = !q && !u.keluar; ung.hidden = !q; const t = q ? u.keluar ? `Menuju ${q.kota.n} untuk berlayar ke ${q.p.ke}. ${kataBahaya(q.bahaya)}` : `Bisa diungsikan lewat ${q.kota.n} ke ${q.p.ke}. ${kataBahaya(q.bahaya)}` : ''; if (ung.textContent !== t) ung.textContent = tr(t); }
      };
    }, [u.x, u.y]);
  }
  /** ladang minyak atau lapangan terbang */
  /** ladang atau kilang yang masih bisa dirusak di tempat satuan ini berdiri */
  private ladangDekat(s: Sim, u: Korps) { return s.pulau?.daftarLadang().find(q => q.pihak === s.pemain && s.kawan(q.nat, s.pemain) && (q.st === 'utuh' || q.st === 'disiapkan') && Math.hypot(q.x - u.x, q.y - u.y) < 60)?.l.nama; }
  private kartuTempat(jenis: 'ladang' | 'lapangan', nama: string) {
    const s = this.sim!, P = s.pulau!, cari = () => jenis === 'ladang' ? P.daftarLadang().find(q => q.l.nama === nama) : P.daftarLapangan().find(q => q.nama === nama), q0 = cari(); if (!q0) return;
    this.bukaKartu('tempat', 0, k => {
      const st = el('p'), ket = el('p', 'arti'), b = tombol('', '', () => { const q = P.daftarLadang().find(z => z.l.nama === nama); if (q?.st === 'disiapkan') P.batalHancurkan(nama); else P.hancurkan(nama); this.tempo.sentuh(); this.kartuIsi?.segar(); this.audio.sting('click'); getar(14); }), aksi = el('div', 'aksi', [b]); k.append(this.kepala(this.pionCanvas(q0.nat, 'inf', 54, ''), jenis === 'ladang' ? nama : `Lapangan terbang ${nama}`, st), ket, aksi);
      return () => {
        const q = cari(); if (!q) { this.tutupKartu(); return; } const milik = `Dipegang ${NEGARA[q.nat].nama}`; if (st.textContent !== milik) st.textContent = tr(milik); let t = '', bisa = false;
        if ('l' in q) { const sisa = Math.max(1, Math.ceil((q.l.lama ?? 2) - (s.hari - q.hari))); bisa = q.pihak === s.pemain && s.kawan(q.nat, s.pemain) && (q.st === 'utuh' || q.st === 'disiapkan'); t = `${kataLadang(q.st, sisa)}.${bisa ? q.st === 'utuh' ? ` Perusakan butuh ${q.l.lama ?? 2} hari dan tidak bisa dipulihkan.` : ' Masih bisa dibatalkan.' : ''}`; b.textContent = tr(q.st === 'disiapkan' ? 'Batalkan perusakan' : 'Rusak sebelum direbut'); b.className = q.st === 'disiapkan' ? '' : 'bahaya'; }
        else t = q.siap > 0 ? `Landasannya sedang diperbaiki, bisa dipakai ${Math.ceil(q.siap)} hari lagi.` : s.kawan(q.nat, s.pemain) ? 'Pesawat dari sini melindungi laut dan pasukan di sekitarnya.' : 'Pesawat lawan dari sini mengancam laut dan pasukan di sekitarnya.';
        if (ket.textContent !== t) ket.textContent = tr(t); aksi.hidden = !bisa;
      };
    }, [q0.x, q0.y]);
  }
  /** Rencana staf milik pemain: pendaratan dan gerak yang sudah disiapkan, tetapi menunggu keputusannya. Yang siap dulu, lalu yang berjalan; yang pangkalannya belum dikuasai cukup dihitung. */
  private rencanaStaf(s: Sim): HTMLElement | null {
    const S = s.siasat; if (!s.pulau && !s.komando || !S) return null; const w = el('div', 'staf'); let lalu = ''; const segar = () => {
      const L = S.daftarRencana(s.pemain).filter(q => !q.usai && !s.komando?.luar(q.r) && s.musuh(s.pemain, s.M.milik[S.k(q.r.ke)?.s ?? 0])).sort((a, b) => a.hari - b.hari), jalan = L.filter(q => S.X.rencana[q.r.nama]?.mulai !== undefined), siap = rencanaSiap(s), nanti = L.length - jalan.length - siap.length, kini = [jalan.map(q => q.r.nama + q.berlayar), siap.map(q => q.r.nama), nanti].join('|'); if (kini === lalu) return; lalu = kini;
      const br = (n: string, t: string, b: string, f: () => void) => el('div', '', [el('div', '', [el('b', '', n), el('p', '', t)]), tombol('', b, () => { f(); this.tempo.sentuh(); segar(); this.audio.sting('click'); getar(14); })]);
      w.replaceChildren(...(L.length ? [el('p', 'arti', 'Rencana staf. Tidak ada yang berangkat tanpa perintahmu; berkumpul dan berlayar makan sekitar seminggu.')] : []), ...jalan.slice(0, 3).map(q => br(q.r.nama, q.berlayar ? 'Sedang berjalan' : 'Pasukannya sedang dikumpulkan', 'Hentikan', () => S.hentikan(q.r.nama))), ...siap.slice(0, 3).map(q => br(q.r.nama, `Dari ${q.r.dari} ke ${q.r.ke}. ${this.jadwal(s, q.hari)}`, 'Jalankan', () => { S.jalankan(q.r.nama); })), ...(nanti > 0 ? [el('p', 'arti nanti', `${nanti} rencana lain menunggu pangkalannya direbut.`)] : []));
    }; segar(); w.addEventListener('segar', segar); return w;
  }
  /** rencana baru tiba beberapa hari sesudah dijalankan, jadi tanggal sejarahnya disebut sebelum lewat */
  private jadwal(s: Sim, h: number) { const d = tanggalPanjang(new Date(s.mulai.getTime() + h * s.msHari)).replace(/ \d+$/, ''), k = Math.round(h - s.hari); return k > 7 ? `Dalam sejarah ${d}.` : k > -2 ? `Dalam sejarah ${d}, jadi sudah waktunya.` : `Dalam sejarah ${d}, sudah lewat ${-k} hari.`; }
  private kartuRencana(nama: string) {
    const s = this.sim!, cari = () => rencanaSiap(s).find(q => q.r.nama === nama), q = cari(); if (!q) return; this.bukaKartu('rencana', 0, k => {
      const uu = (q.r.satuan ?? '').split('|').flatMap(n => n ? s.U.filter(u => u.nat === s.pemain && u.nama.startsWith(n)).map(u => u.nama) : []).slice(0, 4);
      k.append(this.kepala(this.pionCanvas(s.pemain, 'inf', 54, ''), nama, `Rencana staf, dari ${q.r.dari}`), el('p', 'arti', `${uu.length ? `Disiapkan untuk ${dan(uu)}. ` : ''}Belum berangkat sebelum kamu perintahkan; berkumpul dan berlayar makan sekitar seminggu. ${this.jadwal(s, q.hari)}`), el('div', 'aksi', [tombol('isi', 'Jalankan', () => { if (s.siasat!.jalankan(nama)) { this.petunjuk(''); this.tempo.sentuh(); getar(22); } this.tutupKartu(); this.audio.sting('click'); })])); return () => { if (!cari()) this.tutupKartu(); };
    }, [q.e.x, q.e.y]);
  }
  private kartuOperasi(o: Operasi) {
    const s = this.sim!; this.awalOperasi(o); this.bukaKartu('operasi', o.id, k => {
      const st = el('p'), jm = el('span'), uk = el('div', 'ukur'); const bo = el('i'), bm = el('i'), vo = el('span'), vm = el('span'), bb = el('div', 'batang', [bo]); uk.append(el('span', '', 'Kemajuan'), el('div', 'batang', [bm]), vm, el('span', '', 'Organisasi'), bb, vo);
      k.append(this.kepala(this.pionCanvas(o.nat, o.unit.filter(i => this.sim!.uMap.get(i)?.tipe === 'arm').length * 2 > o.unit.length ? 'arm' : 'inf', 54, ''), o.jenis === 'tahan' ? s.laga?.garisDi(o.p) ? `Garis ${s.laga.garisDi(o.p)!.nama}` : 'Garis pertahanan' : o.kota ? `Menuju ${o.kota}` : 'Serangan', st));
      const terus = s.laga && o.malam && o.nat === s.pemain ? tombol('', '', () => { o.terus = !o.terus; this.kartuIsi?.segar(); this.audio.sting('click'); }) : null;
      k.append(el('div', 'langkah', [tombol('', [ikon('kurang')], () => { s.tambahUnit(o, -1); this.kartuIsi?.segar(); this.audio.sting('click'); }, `Kurangi satu ${satuan()}`), jm, tombol('', [ikon('tambah')], () => { if (!s.tambahUnit(o, 1)) this.petunjuk(`Tidak ada ${satuan()} bebas dalam jarak ${jarak(700)}`, 2000); this.kartuIsi?.segar(); this.audio.sting('click'); }, `Tambah satu ${satuan()}`)])); uk.style.marginTop = '12px'; if (o.jenis !== 'tahan') k.append(uk);
      k.append(el('div', 'aksi', [(!s.laga || !!namaDukungan(s, s.pemain)) && tombol('', s.laga ? 'Tembakan bantuan' : 'Bantuan udara', () => { const x = this.sebabUdara(); if (!x && s.udara(s.pemain, o.ux + o.dx * 45, o.uy + o.dy * 45)) { getar(20); this.segarHud(); } else this.petunjuk(x || s.laga?.sebabTembak(s.pemain, o.ux + o.dx * 45, o.uy + o.dy * 45) || `Tidak ada ${satuan()} lawan di depan panah ini`, 2400); }), terus, tombol('bahaya', s.laga && o.jenis === 'serang' ? 'Tarik pulang' : 'Hentikan', () => { s.batalkan(o.id); this.tutupKartu(); })])); this.lapis.operasi = o.id;
      return () => { if (!s.O.includes(o)) { this.tutupKartu(); return; } const uu = o.unit.map(i => s.uMap.get(i)!).filter(Boolean); const org = uu.reduce((a, u) => a + u.org, 0) / Math.max(1, uu.length); if (terus) terus.textContent = tr(o.terus ? 'Pulang saat fajar' : 'Teruskan sampai siang'); st.textContent = tr(terus && !o.terus && o.status !== 'siap' ? 'Serangan malam, pulang sebelum terang' : { siap: 'Berkumpul di titik serang', maju: 'Maju', mandek: 'Tertahan, menyusun ulang barisan', laut: 'Menyeberang laut', selesai: 'Selesai' }[o.status]); jm.replaceChildren(tr(`${uu.length} ${satuan()}`), el('small', '', `${juta(orang(uu.reduce((a, u) => a + u.men, 0)))} orang${s.laga && !uu.some(u => u.tank) ? '' : `, ${ribu(tank(uu.reduce((a, u) => a + u.tank, 0)))} tank`}`)); { const a = this.awalOperasi(o), jauh = Math.max(1, o.len - a), kini = Math.max(0, Math.min(jauh, o.maju - a)); bm.style.width = `${kini / jauh * 100}%`; vm.textContent = tr(jarakDari(kini, jauh)); } bo.style.width = `${org * 100}%`; vo.textContent = tr(`${Math.round(org * 100)}%`); bb.className = `batang ${org > .6 ? 'baik' : org > .3 ? 'sedang' : 'buruk'}`; };
    }, [o.ux, o.uy]);
  }
  /** Negara lain meminta jalan lewat negeri pemain. Perang berhenti selama kartunya terbuka; menutupnya tanpa menjawab dibaca sebagai penolakan dua hari kemudian. */
  private kartuMinta(dari: number) {
    const s = this.sim!, M = NEGARA[dari], dulu = this.jeda; this.batalSketsa(); this.alat = 'geser'; this.bukaKartu('minta', dari, k => {
      const jawab = (ya: boolean) => { s.siasat?.jawab(ya); this.tutupKartu(); this.setJeda(false); this.audio.sting(ya ? 'click' : 'moment'); this.aWarna = 0; if (ya) this.kabar(`${NEGARA[s.pemain].nama} memberi jalan kepada ${M.nama}`, 0, 0, false); this.segarHud(); };
      k.append(this.kepala(this.pionCanvas(dari, 'inf', 54, ''), `${M.nama} meminta jalan`, 'Pasukannya ingin lewat menuju Malaya dan Burma.'), el('p', 'arti', `Beri jalan berarti ikut berperang di pihak ${M.nama}. Menolak berarti ${M.nama} menyerang. Tanpa jawaban dalam dua hari, permintaannya dianggap ditolak.`), el('div', 'aksi', [tombol('bahaya', 'Tolak', () => jawab(false)), tombol('', 'Beri jalan', () => jawab(true))])); return () => undefined;
    }); this.jedaSebelum = dulu; this.setJeda(true);
  }
  private kartuPasukan() {
    if (this.kartuIsi?.jenis === 'pasukan') { this.tutupKartu(); return; } this.alat = 'geser'; this.lepasKelompok(); this.segarHud(); const s = this.sim!, n = s.N[s.pemain]; if (s.laga) { this.kartuKota(s); return; } this.bukaKartu('pasukan', 0, k => {
      const o = el('span'), i = el('span'), an = el('div', 'antre'); k.append(this.kepala(null, 'Bentuk pasukan', `${Satuan()} baru muncul di kota besarmu dan berangkat sendiri ke garis.`), el('div', 'dana', [el('span', '', [o, el('small', '', 'orang siap dilatih')]), el('span', '', [i, el('small', '', 'industri')])]), an); const beli: [HTMLButtonElement, Tipe][] = []; const lt = el('div', 'latihan'); k.append(lt);
      for (const [t, nm, ds] of [['inf', `${Satuan()} infanteri`, 'Mengisi dan memegang garis.'], ['arm', T.skala?.lapis ? Satuan('arm') : 'Korps lapis baja', 'Ujung tombak. Cepat di dataran, lambat di gunung.']] as [Tipe, string, string][]) { const I = ISI[t]; const b = tombol('beli', 'Latih', () => { if (s.rekrut(s.pemain, t)) { getar(14); this.audio.sting('click'); } this.segarHud(); }); beli.push([b, t]); lt.append(el('div', 'baris', [this.pionCanvas(s.pemain, t, 54, String(n.no[t] + 1)), el('div', '', [el('b', '', nm), el('p', '', [el('span', 'ket', `${ds} `), `${juta(orang(s.orangKorps(s.pemain, t)))} orang, ${Math.round(s.biaya(s.pemain, t))} industri, ${I.hari} hari.`])]), b])); }
      const ul = tombol('', '', () => { n.ulang = n.ulang ? null : 'inf'; this.kartuIsi?.segar(); }); k.append(el('div', 'aksi', [ul]));
      return () => { o.textContent = tr(juta(orang(n.orang))); i.textContent = tr(`${Math.floor(n.industri)} (${n.dIndustri >= 0 ? '+' : ''}${n.dIndustri.toLocaleString('id-ID', { maximumFractionDigits: 1 })} per hari)`); an.replaceChildren(...(n.antre.length ? n.antre.map((q, z) => { const u = el('u'); u.style.height = `${(1 - q.sisa / q.total) * 100}%`; const e = el('i', '', [u, el('s', '', z < s.slot(n) ? String(q.sisa) : '')]); e.title = tr(`${q.sisa} hari lagi`); return e; }) : [document.createTextNode(tr('Belum ada yang dilatih.'))])); for (const [b, t] of beli) b.disabled = n.industri < s.biaya(s.pemain, t) || n.orang < s.orangKorps(s.pemain, t) || n.antre.length >= 6; ul.textContent = tr(n.ulang ? 'Berhenti melatih otomatis' : 'Latih infanteri terus-menerus'); };
    });
  }
  /** Keadaan pasukan kota: siap, letih, dan keluar; garis yang dipegang; dan siapa yang akan datang. Tidak ada pelatihan. */
  private kartuKota(s: Sim) {
    this.bukaKartu('pasukan', 0, k => {
      const uk = el('div', 'ukur'), v: HTMLElement[] = []; for (const t of [`${Satuan()} di kota`, 'Siap tempur', 'Letih', 'Menuju gerbang', 'Sudah keluar', 'Hilang']) { const q = el('span'); v.push(q); uk.append(el('span', '', t), el('span'), q); }
      const gr = el('div', 'ukur'), jd = el('div', 'ukur'); gr.style.marginTop = jd.style.marginTop = '14px'; k.append(this.kepala(null, 'Pasukan di kota', 'Ganti yang letih, dan tarik keluar selagi jalannya terbuka.'), uk, gr, jd); let lalu = '';
      const kita = () => s.U.filter(u => u.nat === s.pemain && !u.keluar), letih = tombol('', 'Pilih yang letih', () => { const l = kita().filter(letihkah).map(u => u.id); this.tutupKartu(); this.kelompok = l; this.segarBilah(); this.audio.sting('click'); }), semua = tombolYakin('bahaya', 'Tarik semua keluar', () => ['Ya, tinggalkan kota'], () => { const l = kita().map(u => u.id); this.tutupKartu(); this.tarikKelompok(l); }); k.append(el('div', 'aksi', [letih, semua]));
      return () => {
        const uu = s.U.filter(u => u.nat === s.pemain), X = s.laga!.X, V = [uu.length, uu.filter(u => !letihkah(u)).length, uu.filter(letihkah).length, uu.filter(u => u.keluar).length, X.selamat.filter(q => q.nat === s.pemain).length, X.hilang.filter(q => q.nat === s.pemain).length]; v.forEach((e, i) => { e.textContent = tr(String(V[i])); }); { const n = kita().filter(letihkah).length; letih.disabled = !n; letih.textContent = tr(n ? `Pilih ${n} yang letih` : 'Tidak ada yang letih'); } semua.disabled = !kita().length;
        const G = s.laga!.ringkas(), J = jadwalLaga(s, s.pemain).slice(0, 4), kini = JSON.stringify([G, J]); if (kini === lalu) return; lalu = kini;
        gr.replaceChildren(...G.flatMap(q => [el('span', '', q.nama), el('span'), el('span', '', q.jatuh ? `jatuh ${q.jatuh}` : 'dipegang')])); jd.replaceChildren(...J.flatMap(q => [el('span', '', q.teks), el('span'), el('span', '', q.kapan)]));
      };
    });
  }
  private kartuNegara(i: number) {
    const s = this.sim!, p = s.pemain, n = s.N[i], M = NEGARA[i]; if (this.kartuIsi?.jenis === 'negara' && this.kartuIsi.id === i) { this.tutupKartu(); return; } if (i !== p && !s.kawan(i, p) && !s.musuh(i, p)) this.tawarNetral = false; this.bukaKartu('negara', i, k => {
      const hub = i === p ? s.laga ? 'Pihakmu' : 'Negaramu' : s.kawan(i, p) ? 'Sekutu' : s.musuh(i, p) ? 'Berperang denganmu' : 'Netral'; const uk = el('div', 'ukur'); const v: HTMLElement[] = []; const br = (t: string) => { const q = el('span'); v.push(q); uk.append(el('span', '', t), el('span'), q); }; ['Pasukan', Satuan(), 'Gugur', 'Tertawan', s.laga ? 'Kota dikuasai' : 'Wilayah inti dikuasai'].slice(0, T.khusus?.kiriman?.includes(M.kode) ? 4 : 5).forEach(br); const tuju = i === p ? s.sk.menang?.[M.kode]?.teks ?? (s.sk.peran?.[s.komando ? `${M.kode}:${s.komando.X.id}` : M.kode] ?? s.sk.peran?.[M.kode])?.teks : '', staf = i === p ? this.rencanaStaf(s) : null; k.append(this.kepala(this.pionCanvas(i, 'inf', 54, ''), M.nama, hub), ...(tuju ? [el('p', 'arti tujuan', `Tujuan: ${tuju}`)] : []), uk, ...(staf ? [staf] : []));
      if (i !== p && !s.kawan(i, p) && !s.musuh(i, p)) { const ikut = s.N.filter(q => q.hidup && q.id !== i && s.kawan(q.id, i)).map(q => NEGARA[q.id].nama); if (ikut.length) k.append(el('p', '', `Sekutunya ikut berperang: ${ikut.join(', ')}.`)); k.append(el('div', 'aksi', [tombolYakin('bahaya', 'Nyatakan perang', () => [`Ya, perangi ${M.nama}`], () => { s.nyatakan(p, i); this.tutupKartu(); this.audio.sting('moment'); getar([30, 40, 30]); this.segarHud(); })])); }
      return () => { if (!n.hidup) { this.tutupKartu(); return; } staf?.dispatchEvent(new Event('segar')); const V = [juta(orang(s.jiwa(i))), i === p && s.komando ? `${s.U.filter(u => u.nat === i && !u.jenderal).length} kamu pegang, ${s.U.filter(u => u.nat === i && u.jenderal).length} jenderal` : String(s.U.filter(u => u.nat === i).length), juta(orang(n.gugur)), juta(orang(n.tertawan)), s.laga ? `${Math.round(s.M.luas[i] / Math.max(1, s.M.luas.reduce((a, b, z) => z ? a + b : a, 0)) * 100)}%` : `${Math.min(100, Math.round(n.nilai / n.nilai0 * 100))}%`]; v.forEach((e, z) => { e.textContent = tr(V[z]); }); };
    });
  }
  private kartuMenu() {
    if (this.kartuIsi?.jenis === 'menu') { this.tutupKartu(); return; } const dulu = this.jeda; this.bukaKartu('menu', 0, k => {
      const seg = (t: string, a: string[], kini: number, f: (i: number) => void) => this.pilihan(t, a, kini, f);
      const lanjut = tombol('isi', dulu ? 'Kembali ke peta' : 'Lanjutkan', () => this.tutupKartu()); const simpanB = tombol('', 'Simpan dan keluar', () => void keluar()), aksi = el('div', 'aksi', [simpanB, lanjut]), galat = el('p', 'galat-simpan'); galat.setAttribute('role', 'alert');
      // tidak pernah keluar diam-diam dengan perang yang belum tersimpan: pemain yang memutuskan
      const keluar = async () => {
        if (this.sibuk) return; this.sibuk = true; const kunci = (y: boolean) => k.querySelectorAll('button').forEach(b => { b.disabled = y; }); kunci(true); const ok = await this.simpanKini(false); this.sibuk = false; if (ok) { void this.bukaMenu(); return; } if (this.kartu !== k) return; kunci(false);
        galat.textContent = tr(`${this.tutur} Perang ini belum tersimpan.`); if (galat.parentNode) return; aksi.before(galat); simpanB.textContent = tr('Coba simpan lagi'); aksi.after(el('div', 'aksi', [tombolYakin('bahaya', 'Keluar tanpa menyimpan', () => ['Ya, buang kemajuan ini'], () => void this.bukaMenu())])); k.scrollTop = k.scrollHeight;
      };
      const Q = this.sim!.misi, tm = Q && el('div', 'misi-jeda', [daftarTujuan(Q.M, Q.M.tujuan.map((_, i) => Q.X.pasti[i] === true)), Q.X.pasti[0] === true && !Q.X.hasil && tombol('buka', [el('span', '', 'Selesaikan misi sekarang'), ikon('panah', 20)], () => { this.jedaSebelum = false; this.tutupKartu(); Q.selesaikan(); this.kejadian(this.sim!); })]);
      const depan = [this.kepala(null, Q ? Q.M.judul : 'Jeda', tanggal(this.sim!.tanggal)), ...(tm ? [tm] : []), el('div', 'pilihan', [seg('Tampilan peta', ['Operasi', 'Atlas', 'Satelit'], this.tema, i => { ubah('gd-tema', i); }), seg('Suara', ['Nyala', 'Mati'], setel('gd-suara') ? 0 : 1, i => ubah('gd-suara', i ? 0 : 1)), seg('Getar', ['Nyala', 'Mati'], setel('gd-getar') ? 0 : 1, i => ubah('gd-getar', i ? 0 : 1)), this.kendaliInisiatif(false), tombol('buka', [el('span', '', 'Arti tanda di peta'), ikon('panah', 20)], () => bukaArti()), tombol('buka', [el('span', '', 'Semua setelan'), ikon('panah', 20)], () => this.bukaSetelan())]), aksi];
      const bukaDepan = () => { if (this.kartuIsi) this.kartuIsi.mundur = undefined; k.classList.remove('dalam'); k.replaceChildren(...depan); k.scrollTop = 0; }, bukaArti = () => { if (this.kartuIsi) this.kartuIsi.mundur = bukaDepan; k.classList.add('dalam'); k.replaceChildren(...this.artiTanda(bukaDepan)); k.scrollTop = 0; }; bukaDepan(); return () => undefined;
    }); this.jedaSebelum = dulu; this.setJeda(true);
  }
  /** Legenda: tanda yang sama persis dengan yang dilukis di peta. */
  private artiTanda(balik: () => void): HTMLElement[] {
    const p = this.sim!.pemain, baris = (g: HTMLCanvasElement, n: string, t: string) => el('div', '', [g, el('div', '', [el('b', '', n), el('p', '', t)])]), G = (f: (c: CanvasRenderingContext2D) => void) => this.gambarKecil(36, f);
    const garis = (c: CanvasRenderingContext2D, gigi: boolean) => { c.strokeStyle = '#14201f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-15, 10); c.lineTo(-15, 1); c.lineTo(15, 1); c.lineTo(15, 10); if (gigi) for (const x of [-9, -3, 3, 9]) { c.moveTo(x, 1); c.lineTo(x, -6); } c.stroke(); };
    const batang = (c: CanvasRenderingContext2D) => { c.fillStyle = '#0a1112'; c.fillRect(-15, -6, 30, 12); c.fillStyle = '#e8ece6'; c.fillRect(-13.5, -4.5, 20, 4); c.fillStyle = '#e9b44a'; c.fillRect(-13.5, .5, 12, 4); };
    return [el('div', 'kepala', [tombol('silang mundur', [ikon('balik', 22)], balik, 'Kembali'), el('div', '', [el('h3', '', 'Arti tanda')]), tombol('silang', [ikon('tutup', 22)], () => this.tutupKartu(), 'Tutup')]),
      el('p', 'arti', `Tanda bulat menunjukkan apa yang sedang dilakukan komandan ${satuan()} atas kemauannya sendiri.`), el('div', 'legenda', [...ARTI_NIAT.map(([n, a, b]) => baris(G(c => lukisTanda(c, n, 13, 0)), a, b.replace('korps', satuan()))),
        baris(G(c => lukisTerkepung(c, 13)), 'Terkepung', `Jalur suplai putus. Buka jalan sebelum ${satuan()} ini habis.`), baris(G(batang), 'Batang kekuatan', `Atas jumlah orang, bawah organisasi. Muncul saat ${satuan()} lemah atau dipilih.`),
        baris(G(c => garis(c, true)), 'Garis bergigi', `${Satuan()} sudah berparit di sektornya dan sulit didesak.`), baris(G(c => lukisRinci(c, 'inf', 28, p, this.tema)), besarkan(bawahan()), 'Lonjong di dalam kotak berarti lapis baja.'), baris(G(c => lukisRinci(c, 'lelah', 28, p, this.tema)), `${besarkan(bawahan())} lelah`, 'Organisasinya hampir habis. Istirahatkan atau ganti.'), baris(G(c => lukisRinci(c, 'meriam', 28, this.sim!.laga ? this.sim!.laga.menyerang : p, this.tema)), 'Meriam', this.sim!.laga ? 'Meriam lapangan Inggris-India di belakang barisannya.' : `Artileri ${satuan()} di belakang barisan.`),
        ...(this.sim!.laga ? [baris(G(c => { for (const [w, l] of [['#0a1112', 6], ['#e8ece6', 2.6]] as [string, number][]) { c.strokeStyle = w; c.lineWidth = l; for (const o of [-5, 4]) { c.beginPath(); c.moveTo(-9, o - 5); c.lineTo(0, o + 4); c.lineTo(9, o - 5); c.stroke(); } } }), 'Jalan keluar', `Tarik ${satuan()} ke sini, atau pakai tombol Keluar kota. Yang sampai di sini selamat.`), baris(G(c => { for (const [w, l] of [['#0a1112', 6], ['#e8ece6', 2.6]] as [string, number][]) { c.strokeStyle = w; c.lineWidth = l; c.beginPath(); for (const x of [-15, 2]) { c.moveTo(x, 0); c.lineTo(x + 13, 0); c.moveTo(x, -5); c.lineTo(x, 5); c.moveTo(x + 13, -5); c.lineTo(x + 13, 5); } c.stroke(); } }), 'Garis yang disiapkan', `Terlihat saat alat Bertahan dipakai. ${Satuan()} yang disuruh menahan di sini terlindung barikade.`)] : [])]),
      ...(this.D.sumber?.length ? [el('p', 'arti jeda-legenda', 'Sumber daya yang diperebutkan. Penanda ini keterangan saja dan tidak menambah industrimu.'), el('div', 'legenda', ARTI_SUMBER.map(([j, a, b]) => baris(G(c => lukisSumber(c, j, 12, 1)), a, b)))] : [])];
  }
  /** @returns apakah perang sekarang aman di penyimpanan (atau memang tidak ada yang perlu disimpan). @param lapor beri tahu pemain di peta bila gagal */
  private async simpanKini(lapor = true): Promise<boolean> {
    const s = this.sim; if (!s || this.mode !== 'main' || s.usai === false || s.laga?.X.hasil || s.peran?.X.hasil || s.misi?.X.hasil) return true; const hari = s.hari, g = this.geser;
    // yang didahului simpanan lain belum tentu sudah tertulis: sebelum keluar, ulangi sampai benar-benar masuk
    try { let masuk = await simpan(s, g); for (let i = 0; !lapor && !masuk && i < 5; i++) masuk = await simpan(s, g); if (masuk && this.sim === s) { this.hariSimpan = hari; this.tutur = ''; if (this.geser === g) this.geser = undefined; } return true; } catch (e) { this.gagalSimpan(e, lapor && this.sim === s); return false; }
  }
  /** Halaman bisa ditutup kapan saja sesudah ini: tulis serentak tanpa menunggu pemampatan. "hidden" dan "pagehide" datang beruntun, cukup sekali. */
  private simpanMendadak() {
    const s = this.sim, a = performance.now(); if (!s || this.mode !== 'main' || s.usai === false || s.laga?.X.hasil || s.peran?.X.hasil || s.misi?.X.hasil || a - this.aCepat < 300) return; this.aCepat = a; const g = this.geser;
    simpanCepat(s, g).then(() => { if (this.sim === s) { this.tutur = ''; if (this.geser === g) this.geser = undefined; } }, e => this.gagalSimpan(e, this.sim === s));
  }
  /** cukup sekali sampai ada yang berhasil lagi; petunjuk yang muncul tiap 15 detik hanya mengganggu */
  private gagalSimpan(e: unknown, lapor: boolean) {
    console.warn('simpan gagal', e); const baru = !this.tutur; this.tutur = (e as Error | null)?.name === 'QuotaExceededError' ? 'Penyimpanan HP penuh.' : 'Penyimpanan HP tidak bisa ditulis.'; if (baru && lapor && this.mode === 'main' && !this.akhirNanti) this.petunjuk(`${this.tutur} Perang ini belum tersimpan.`, 7000);
  }

  private layarAkhir() {
    const s = this.sim!; if (this.mode !== 'main') return; if (s.misi?.X.hasil) { this.layarMisi(s); return; } if (s.laga) { this.layarLaga(s); return; } if (s.peran?.X.hasil) { this.layarPeran(s); return; } const menang = this.hasil, p = s.N[s.pemain], M = NEGARA[s.pemain], hari = Math.round(s.hari); this.tutupKartu();
    // perang yang dimenangkan tetap tersimpan: "Lanjutkan" di menu meneruskannya tanpa batas
    this.perisai(); const aman = menang ? this.simpanKini(false) : Promise.resolve(true); if (!menang) { if (!this.geser) void hapusSimpanan(); if (!s.aturan && hari > this.rekor(M.kode)) simp.set(this.kunciRekor(M.kode), String(hari)); } this.mode = 'akhir'; this.petunjuk(''); this.audio.setIntensity(0); this.audio.tidur();
    let r = 0, l = 0; for (let i = 0; i < s.D.n; i++) if (s.D.walk[i]) { const a = s.kawan(s.milikAwal[i], s.pemain), b = s.kawan(s.M.milik[i], s.pemain); if (!a && b) r++; if (a && !b) l++; }
    const uk = el('div', 'ukur'); for (const [a, b] of [...(menang ? [['Lama perang', `${ribu(hari)} hari`]] : []), ['Kota direbut', String(s.rebutan)], ['Wilayah direbut', luas(r)], ['Wilayah hilang', luas(l)], ['Prajurit gugur', juta(orang(p.gugur))], ['Prajurit tertawan', juta(orang(p.tertawan))]]) uk.append(el('span', '', a), el('span'), el('span', '', b));
    const rekor = this.rekor(M.kode), tuju = s.sk.menang?.[M.kode]?.teks, lagi = s.sk.menang?.[M.kode]?.sesudah, kisah = menang ? tuju ? `Tujuan perangmu tercapai: ${tuju[0].toLowerCase()}${tuju.slice(1)}${lagi ? ` ${lagi}` : ''}` : `Tidak ada lagi kekuatan besar yang menandingi ${M.nama}.` : `${M.kode === 'PL' ? 'Dalam sejarah, Polandia bertahan 35 hari. ' : 'Kota-kota inti jatuh dan garis tidak bisa dipulihkan. '}${rekor > hari ? `Rekormu ${ribu(rekor)} hari.` : ''}`;
    const w = el('div', 'akhir', [el('div', 'akhir-isi', [el('div', 'akhir-kepala', [el('h2', '', menang ? 'Perang usai' : `${namaTentara(s.pemain)} menyerah`), !menang && el('div', 'bertahan', [el('b', '', ribu(hari)), el('span', '', 'hari bertahan')]), el('p', '', kisah)]),
      el('div', 'lembar', [uk, el('div', 'aksi', [menang && tombol('', 'Teruskan bermain', () => { w.remove(); this.perisai(); s.teruskan(); this.mode = 'main'; this.setJeda(false); void this.simpanKini(); }), tombol('isi', 'Ke menu', () => this.keMenu())])])])]); this.akar.append(w); void aman.then(ok => { if (!ok) w.querySelector('.lembar')!.prepend(el('p', 'galat-simpan', `${this.tutur} Perang ini belum tersimpan.`)); }); this.audio.sting(menang ? 'capture' : 'curtain');
  }
  /** tulisan sejarah yang dibuka bila diminta */
  private catatan(judul: string, isi: string[], sumber = '') { const d = el('details', 'catatan', [el('summary', '', judul), ...isi.map(t => el('p', '', t)), sumber && el('p', 'sumber', `Sumber: ${sumber}`)]); return d; }
  /** Akhir pertempuran kota: garis demi garis terhadap sejarah, dan berapa yang selamat keluar. Tidak ada yang menyerah. */
  private layarLaga(s: Sim) {
    const M = NEGARA[s.pemain], h = s.laga!.X.hasil ?? s.laga!.hitungHasil(), I = isiHasil(s, h), dulu = this.rekor(M.kode); this.ui.classList.add('tamat'); this.tutupKartu(); this.perisai(); if (!this.geser) void hapusSimpanan(); /* yang tersimpan masih perang lama yang digesernya */ if (!s.aturan && I.hari > dulu) simp.set(this.kunciRekor(M.kode), String(I.hari)); this.mode = 'akhir'; this.petunjuk(''); this.audio.setIntensity(0); this.audio.tidur();
    // tiap garis satu lajur waktu: seberapa lama dipegang, dan takik tempat ia lepas menurut sejarah
    const gr = el('div', 'lajur', I.garis.map(g => { const isi = el('i'), t = g.sejarah === null ? null : el('u', g.kira ? 'kira' : ''); isi.style.width = `${g.isi * 100}%`; if (t) t.style.left = `${g.sejarah! * 100}%`; return el('div', '', [el('b', '', g.nama), el('span', '', g.kapan), el('em', '', g.banding), el('div', 'waktu', [isi, t])]); }));
    const pj = el('div', 'selamat', [el('p', '', [el('b', '', String(I.selamat)), ` dari ${I.selamat + I.diKota + I.hilang} ${satuan()} selamat`, I.diKota ? `, ${I.diKota} masih di kota` : '']), el('div', 'wajik', Array.from({ length: I.selamat + I.diKota + I.hilang }, (_, i) => el('i', i < I.selamat ? '' : i < I.selamat + I.diKota ? 'tinggal' : 'hilang')))]), uk = el('div', 'ukur'); for (const [a, b] of I.angka) uk.append(el('span', '', a), el('span'), el('span', '', b));
    const w = el('div', 'akhir kota', [el('div', 'akhir-isi', [el('div', 'akhir-kepala', [el('h2', '', I.judul), el('div', 'bertahan', [el('b', '', ribu(I.hari)), el('span', '', 'hari bertahan')]), el('p', '', I.kisah)]), el('div', 'rekaman', [gr, el('p', 'takik', [el('u'), 'lepas menurut sejarah', ...(I.garis.some(g => g.kira && g.sejarah !== null) ? [el('span', '', [el('u', 'kira'), 'menurut kronologi Indonesia'])] : [])]), pj, uk, s.sk.catatan && this.catatan('Catatan sejarah', s.sk.catatan.penutup, s.sk.catatan.sumber), el('div', 'aksi', [tombol('isi', 'Ke menu', () => this.keMenu()), tombol('', 'Ulangi', () => this.ulangi(s))])])])]); this.akar.append(w); this.audio.sting('curtain');
  }
  /** Akhir sebuah peran: tempat demi tempat terhadap sejarah, dan berapa satuannya yang selamat. Bentuknya sama dengan rekaman kota. */
  private layarPeran(s: Sim) {
    const M = NEGARA[s.pemain], h = hasilUmum(s)!, I = isiPeran(s, h); this.ui.classList.add('tamat'); this.tutupKartu(); this.perisai(); if (!this.geser) void hapusSimpanan(); /* yang tersimpan masih perang lama yang digesernya */ this.mode = 'akhir'; this.petunjuk(''); this.audio.setIntensity(0); this.audio.tidur();
    const gr = el('div', 'lajur', I.garis.map(g => { const isi = el('i'), t = g.sejarah === null ? null : el('u'); isi.style.width = `${g.isi * 100}%`; if (t) t.style.left = `${g.sejarah! * 100}%`; return el('div', '', [el('b', '', g.nama), el('span', '', g.kapan), el('em', '', g.banding), el('div', 'waktu', [isi, t])]); }));
    const jm = I.selamat + I.hilang, pj = el('div', 'selamat', [el('p', '', [el('b', '', String(I.selamat)), ` dari ${jm} ${satuan()} selamat${I.ungsi ? `, ${I.ungsi} lewat laut` : ''}`]), jm > 0 && el('div', 'wajik', Array.from({ length: jm }, (_, i) => el('i', i < I.selamat ? '' : 'hilang')))]), uk = el('div', 'ukur'); for (const [a, b] of I.angka) uk.append(el('span', '', a), el('span'), el('span', '', b));
    const w = el('div', 'akhir kota peran', [el('div', 'akhir-isi', [el('div', 'akhir-kepala', [el('h2', '', I.judul), el('p', 'peran-siapa', `${M.nama}${s.komando ? `, ${s.komando.data.nama}` : ''}. ${h.teks}`), el('p', '', I.kisah)]), el('div', 'rekaman', [gr, el('p', 'takik', [el('u'), h.menyerang ? 'direbut menurut sejarah' : 'jatuh menurut sejarah']), pj, uk, s.sk.catatan && this.catatan('Catatan sejarah', s.sk.catatan.penutup, s.sk.catatan.sumber), el('div', 'aksi', [tombol('isi', 'Ke menu', () => this.keMenu()), tombol('', 'Ulangi', () => this.ulangi(s))])])])]); this.akar.append(w); this.audio.sting(h.menang ? 'capture' : 'curtain');
  }
  /** Akhir misi: tiga tujuan dengan bintangnya, lalu misi berikutnya. */
  private layarMisi(s: Sim) {
    const q = s.misi!, h = q.X.hasil!, m = q.M, baru = catatBintang(m.id, h), lanjut = h.menang ? sesudah(m.id) : undefined, p = s.N[s.pemain]; this.ui.classList.add('tamat'); this.tutupKartu(); this.perisai(); if (!this.geser) void hapusSimpanan(); /* yang tersimpan masih perang lama yang digesernya */ this.mode = 'akhir'; this.petunjuk(''); this.audio.setIntensity(0); this.audio.tidur();
    const uk = el('div', 'ukur'); for (const [a, b] of [['Lama misi', `${ribu(h.hari)} hari`], ['Prajurit gugur', juta(orang(p.gugur))], ['Prajurit tertawan', juta(orang(p.tertawan))]]) uk.append(el('span', '', a), el('span'), el('span', '', b));
    const w = el('div', 'akhir kota misi', [el('div', 'akhir-isi', [el('div', 'akhir-kepala', [el('h2', '', h.menang ? 'Misi selesai' : 'Misi gagal'), el('p', 'peran-siapa', m.judul), !h.menang && el('p', '', 'Tujuan utamanya belum tercapai. Bintang yang sudah kamu punya tidak hilang.')]), el('div', 'rekaman', [daftarTujuan(m, h.bintang, baru), uk, s.sk.catatan && this.catatan('Catatan sejarah', s.sk.catatan.penutup, s.sk.catatan.sumber),
      el('div', 'aksi', [tombol(lanjut ? '' : 'isi', 'Ke bola dunia', () => { w.remove(); this.ragam = 'misi'; void this.bukaMenu(true); }), tombol('', 'Ulangi', () => this.keMisi(m)), lanjut && tombol('isi', 'Misi berikutnya', () => { w.remove(); this.ragam = 'misi'; this.pilihBola.misi = lanjut.id; void this.bukaMenu(true); })])])])]); this.akar.append(w); this.audio.sting(h.menang ? 'capture' : 'curtain');
  }
  private keMisi(m: Misi) { this.ragam = 'misi'; this.pilihBola.misi = m.id; void this.bukaMenu(true).then(() => { if (!kunciMisi(m.id)) void this.bukaMisi(m); }); }
  /** Perang yang sama dari awal, lewat layar pilihnya supaya tingkat kesulitan bisa diganti. Negara dan bagian yang baru dipegang tetap terpilih. */
  private ulangi(s: Sim) { const nat = s.pemain, kom = s.komando?.X.id ?? null; this.akar.querySelector('.akhir')?.remove(); void this.bukaMenu(true).then(() => { this.bukaPilih(s.sk); if (this.sim === null || this.skPilih !== s.sk) return; if (nat !== this.pilihNat) { this.pilihNat = nat; this.lukisPilih(); this.bingkaiPilih(.7); } if (daftarKomando(NEGARA[nat].kode, s.sk.id).length) this.bukaKomando(kom); }); }
}
export type { Kejadian };

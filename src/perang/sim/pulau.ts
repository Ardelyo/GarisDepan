/**
 * Perang pulau: keunggulan udara dan laut menurut tempat, pendaratan yang dilawan, pengungsian lewat laut, perusakan ladang minyak,
 * dan nasib garnisun kecil. Datanya di Teater.khusus.pulau; tiap bagian boleh kosong, dan teater tanpa bidang itu tidak pernah
 * masuk ke berkas ini. Tidak ada angka acak yang diambil di sini.
 */
import { NEGARA, T, idN, type LL } from './negara';
import type { Kota } from './dunia';
import type { Korps, Sim } from './sim';
import { dalamPoligon } from './cuaca';

export interface AturanUdara {
  /** `kota` atau bujur-lintang; `besar`: daya tampung terhadap lapangan biasa */ lapangan: { nama: string; kota?: string; di?: LL; besar?: number }[];
  /** kekuatan udara tiap negara menurut tanggal; terbagi ke lapangan yang bisa dipakainya, terutama yang dekat lawan */ kekuatan: Record<string, [string, number][]>;
  /** jangkauan dari lapangan, satuan mesin */ jangkau: number;
  /** hari sesudah direbut sampai lapangan bisa dipakai pemilik barunya; bawaan 5 */ siap?: number;
  /** pengaruh terbesar pada kekuatan penyerang di darat (.2 = lebih kurang 20%); bawaan .2 */ darat?: number;
  /** pengaruh pada kekuatan laut setempat: armada yang diawasi pesawat lawan bernilai 1/(1+laut); bawaan 1.5 */ laut?: number;
  /** pengaruh pada penjaga pantai saat pendaratan; bawaan .35 */ pantai?: number;
  /** serangan udara yang diperintahkan: ongkos industri dan jedanya; bawaan 14 dan 9 */ biaya?: number; jeda?: number;
}
export interface PelabuhanUngsi { kota: string; pihak: string; /** tempat kapal keluar dari peta */ keluar: LL; /** tujuan di luar peta, untuk tulisan */ ke: string; /** hari antara dua keberangkatan; bawaan 1 */ jeda?: number; /** kapal baru tersedia sejak tanggal ini; satuan boleh menunggu di pelabuhan */ sejak?: string }
export interface Ladang { nama: string; kota?: string; di?: LL; pihak: string; /** hari yang dibutuhkan untuk merusaknya; bawaan 2 */ lama?: number }
export interface AturanPulau {
  udara?: AturanUdara;
  /** Gugus kapal yang menguasai satu laut selama waktu tertentu: kekuatannya ditambahkan ke armada negaranya di sekitar situ, penuh di tengah dan habis di tepi `r` (satuan mesin). */
  patroli?: { nat: string; di: LL; r: number; kuat: number; sejak: string; sampai?: string }[];
  ungsi?: { pelabuhan: PelabuhanUngsi[]; /** hari memuat satu satuan; bawaan .8 */ muat?: number; /** bagian tank dan meriam yang ikut; bawaan .3 */ alat?: number;
    /** NPC mengungsikan satuannya sejak tanggal ini atau begitu kota `bila` jatuh; `satuan`: awal nama, dipisah garis tegak */ npc?: { pihak: string; sejak?: string; bila?: string; satuan?: string }[] };
  ladang?: Ladang[];
  /** pendaratan yang dilawan: pengali korban saat turun, kekuatan penjaga yang menggagalkannya (bawaan 2,6), dan konvoi yang gagal pulang membawa sisanya alih-alih lenyap */ darat?: { korban?: number; gagal?: number; pulang?: boolean };
  /** Garnisun kecil, sampai `maks` orang penuh (satuan mesin). Sesudah `hari` hari tanpa satu pun kota sendiri di pulaunya dan lawan di dekatnya, ia menyerah; di rimba atau gunung sebagian `sebar` lolos tercerai-berai. */
  garnisun?: { maks: number; hari?: number; sebar?: number };
  /** Kota yang terkurung: tanah kawan yang bersambung dengannya tinggal `luas` sel (bawaan 600) atau kurang, lawan berada dalam `jarak` (bawaan 160), dan laut di sekitarnya milik lawan. Sesudah `hari` hari gudang dan airnya menipis: ongkos suplainya naik `naik` sehari (bawaan 3). `kota`: hari khusus untuk kota tertentu */
  kepung?: { hari: number; naik?: number; luas?: number; jarak?: number; kota?: Record<string, number> };
  /** jari-jari pijakan yang melebar sendiri bila tidak dilawan, sel; bawaan 3 */ pijakan?: number;
  /** pulau pemain yang sudah kosong ikut disapu seperti milik NPC */ sapuPemain?: boolean;
  /**
   * Mundur teratur jenderal komputer ke satu benteng, seperti sejarahnya: sejak `sejak` satuannya di `wilayah` ditarik ke kota `ke` dan tidak dikirim keluar lagi.
   * Bila kota itu lepas, yang tertinggal di wilayah itu menyerah sesudah `serah` hari. Satuan yang dipegang pemain tidak pernah disentuh.
   */
  mundur?: { nat: string; sejak: string; wilayah: LL[]; ke: string; serah?: number }[];
}
export type NasibLadang = 'utuh' | 'disiapkan' | 'rusak' | 'sebagian' | 'direbut';
export interface CatatanUngsi { nama: string; nat: number; men: number; men0: number; hari: number; lewat: string }
export interface Tambahan { ladang: Record<string, { st: NasibLadang; hari: number }>; selamat: CatatanUngsi[]; karam: { nama: string; nat: number; hari: number }[]; /** hari satuan mulai memuat, menurut nomor satuan */ muat: Record<number, number>; /** hari pelabuhan bisa memberangkatkan lagi */ kapal: Record<string, number>; /** hari berturut-turut tanpa kota */ lepas: Record<number, number>; /** pengungsian NPC yang sudah dimulai */ mulai: number[]; /** hari kota mulai terkurung */ kurung: Record<string, number>; /** hari benteng tujuan mundur lepas, menurut nomor aturannya */ jatuh?: Record<number, number> }
export type KejadianPulau =
  | { t: 'ladang'; nama: string; st: NasibLadang; nat: number; x: number; y: number }
  | { t: 'garnisun'; cara: 'menyerah' | 'menyebar'; nama: string; nat: number; jiwa: number; x: number; y: number }
  | { t: 'gagalDarat'; nama: string; nat: number; x: number; y: number }
  /** satuan yang mengungsi berangkat dari pelabuhan */ | { t: 'berangkat'; nama: string; nat: number; x: number; y: number };
const PETAK = 16; // sel per petak keunggulan

export class Pulau {
  X: Tambahan = { ladang: {}, selamat: [], karam: [], muat: {}, kapal: {}, lepas: {}, mulai: [], kurung: {} };
  readonly udara: AturanUdara | null; private w: number; private h: number; /** kekuatan udara tiap negara per petak, dan keunggulannya -1..1 */ private kuat: (Float32Array | null)[] = []; private ung: (Float32Array | null)[] = []; private lap: { s: number; x: number; y: number; besar: number; nama: string }[]; private rute = new Map<string, [number, number][] | null>(); private hariKini = -1; /** perang baru dinyatakan sesudah objek ini dibuat, jadi petanya baru dihitung saat pertama dipakai */ private siapUdara = false;
  constructor(private s: Sim, readonly A: AturanPulau) {
    this.udara = A.udara ?? null; this.w = Math.ceil(s.D.gw / PETAK); this.h = Math.ceil(s.D.gh / PETAK);
    this.lap = (A.udara?.lapangan ?? []).flatMap(l => { const k = this.tempat(l); return k ? [{ ...k, besar: l.besar ?? 1, nama: l.nama }] : []; }); for (const l of A.ladang ?? []) this.X.ladang[l.nama] = { st: 'utuh', hari: 0 };
  }
  /** titik darat sebuah kota atau bujur-lintang */
  private tempat(l: { kota?: string; di?: LL }) { const s = this.s, g = s.D.gw; let c: number; if (l.kota) { const k = s.siasat?.k(l.kota); if (!k) return null; c = k.s; } else { const [x, y] = T.khusus!.proyeksi(...l.di!); c = s.sel(x, y); if (!s.D.walk[c]) { let b = -1, bd = 1e9; for (let q = -4; q <= 4; q++) for (let p = -4; p <= 4; p++) { const j = c + q * g + p; if (s.D.walk[j] && p * p + q * q < bd) { bd = p * p + q * q; b = j; } } if (b < 0) return null; c = b; } } return { s: c, x: (c % g + .5) * 10, y: (((c / g) | 0) + .5) * 10 }; }
  private hari(tgl: string) { return this.s.siasat!.hari(tgl); }

  // ------------------------------------------------------------ udara dan laut
  /** Dihitung ulang tiap hari: pesawat pindah ke lapangan terdepan yang bisa dipakai, jadi lapangan yang direbut menggeser keunggulannya. */
  private segarUdara() {
    const U = this.udara, s = this.s; this.siapUdara = true; if (!U) return; const { milik, direbut } = s.M, siap = U.siap ?? 5, J = U.jangkau, { w, h } = this;
    const bisa = (n: number, l: { s: number }) => s.kawan(n, milik[l.s]) && (direbut[l.s] < 0 || s.hari - direbut[l.s] >= siap);
    this.kuat = NEGARA.map((q, n) => {
      const j = U.kekuatan[q.kode]; if (!j || !s.N[n].hidup || s.N[n].lemah) return null; let v = 0; for (const [tgl, k] of j) if (this.hari(tgl) <= s.hari) v = k; if (!v) return null;
      const L = this.lap.filter(l => bisa(n, l)).map(l => ({ l, b: l.besar * (this.lap.some(q => s.musuh(n, milik[q.s]) && (q.x - l.x) ** 2 + (q.y - l.y) ** 2 < J * J) ? 1 : .12) })), tot = L.reduce((a, q) => a + q.b, 0); if (!tot) return null;
      const o = new Float32Array(w * h); for (const { l, b } of L) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = (((x + .5) * PETAK * 10 - l.x) ** 2 + ((y + .5) * PETAK * 10 - l.y) ** 2) / (J * J); if (d < 1) o[y * w + x] += v * b / tot * (1 - d); } return o;
    });
    this.ung = NEGARA.map((_, n) => { if (!s.N[n].hidup || !s.N.some(q => q.hidup && s.musuh(n, q.id))) return null; const o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) { let a = 0, b = 0; this.kuat.forEach((k, m) => { if (!k) return; if (s.kawan(n, m)) a += k[i]; else if (s.musuh(n, m)) b += k[i]; }); o[i] = (a - b) / (a + b + .15); } return o; });
  }
  private petak(x: number, y: number) { return Math.max(0, Math.min(this.h - 1, (y / (PETAK * 10)) | 0)) * this.w + Math.max(0, Math.min(this.w - 1, (x / (PETAK * 10)) | 0)); }
  /** keunggulan udara di satu titik, -1 (langit milik lawan) sampai 1 */ unggul(nat: number, x: number, y: number) { if (!this.siapUdara) this.segarUdara(); return this.ung[nat]?.[this.petak(x, y)] ?? 0; }
  /** pengali kekuatan penyerang di sel ini */ kaliSerang(a: number, x: number, y: number) { return this.udara ? 1 + (this.udara.darat ?? .2) * this.unggul(a, x, y) : 1; }
  /** Bahaya bagi kapal di satu tempat: 0 aman; dipakai sebagai laju kehilangan. Tanpa aturan udara sama dengan perbandingan armada. */
  bahayaLaut(nat: number, x: number, y: number) { const s = this.s; let a = s.armada(nat), b = s.armadaMusuh(nat);
    for (const q of this.A.patroli ?? []) { if (this.hari(q.sejak) > s.hari || q.sampai && this.hari(q.sampai) < s.hari) continue; const n = idN(q.nat), kita = s.kawan(nat, n); if (!s.N[n]?.hidup || !kita && !s.musuh(nat, n)) continue; const [px, py] = T.khusus!.proyeksi(...q.di), v = q.kuat * Math.max(0, 1 - Math.hypot(px - x, py - y) / q.r); if (kita) a += v; else b += v; }
    if (this.udara) { const u = this.unggul(nat, x, y), L = this.udara.laut ?? 1.5; if (u > 0) b /= 1 + L * u; else a /= 1 - L * u; } return Math.max(0, b / (a + .3) - .75); }
  /** lapangan sendiri yang menjangkau titik ini */
  terjangkau(nat: number, x: number, y: number) { const U = this.udara; if (!this.siapUdara) this.segarUdara(); return !U || !!this.kuat[nat] && this.kuat[nat]![this.petak(x, y)] > 0; }
  /** keadaan lapangan terbang untuk peta: pemilik, dan hari sampai bisa dipakai */
  daftarLapangan() { const s = this.s, siap = this.udara?.siap ?? 5; return this.lap.map(l => ({ nama: l.nama, x: l.x, y: l.y, nat: s.M.milik[l.s], siap: s.M.direbut[l.s] < 0 ? 0 : Math.max(0, siap - (s.hari - s.M.direbut[l.s])) })); }

  // ------------------------------------------------------------ pendaratan
  /** pengali kekuatan penjaga pantai terhadap satuan yang turun */ kaliPantai(nat: number, x: number, y: number) { return this.udara ? 1 - (this.udara.pantai ?? .35) * this.unggul(nat, x, y) : 1; }

  // ------------------------------------------------------------ pengungsian
  /** pelabuhan pengungsian pihak ini; `bahaya` = perkiraan bagian orang yang hilang di laut bila berangkat hari ini, 0..1 */
  daftarPelabuhan(nat: number, bahaya = true) { const s = this.s; return (this.A.ungsi?.pelabuhan ?? []).filter(p => idN(p.pihak) === nat).flatMap(p => { const k = s.siasat!.k(p.kota); return k ? [{ kota: k, p, dipegang: s.kawan(nat, s.M.milik[k.s]), buka: !p.sejak || this.hari(p.sejak) <= s.hari, bahaya: bahaya ? this.bahayaRute(nat, k, p) : 0 }] : []; }); }
  private bahayaRute(nat: number, k: Kota, p: PelabuhanUngsi) { const r = this.jalurKeluar(k, p); if (!r) return 1; let q = 0; for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); q += this.bahayaLaut(nat, (r[i][0] + r[i - 1][0]) / 2, (r[i][1] + r[i - 1][1]) / 2) * L / 230 * (T.skala?.m ?? 1000) / 1000; } return 1 - Math.exp(-.1 * q); }
  /** pelabuhan terdekat yang masih dipegang dan tersambung lewat darat */
  private pelabuhanDekat(u: Korps) { const s = this.s, c = s.kompDi(u.x, u.y); let b: Kota | null = null, bd = 1e9; for (const q of this.daftarPelabuhan(u.nat, false)) { if (!q.dipegang) continue; const e = s.kompDi(q.kota.x, q.kota.y); if (c >= 0 && e >= 0 && c !== e) continue; const d = Math.hypot(q.kota.x - u.x, q.kota.y - u.y); if (d < bd) { bd = d; b = q.kota; } } return b; }
  /** Perintah mengungsi: satuan berjalan ke pelabuhan, memuat, lalu berlayar keluar peta. Perintah lain membatalkannya. */
  ungsikan(u: Korps, kota?: string): boolean { const s = this.s, k = kota ? this.daftarPelabuhan(u.nat, false).find(q => q.dipegang && q.p.kota === kota)?.kota : this.pelabuhanDekat(u); if (!k || u.keadaan === 'laut') return false; s.pindahkan(u, k.x, k.y); u.keluar = k.n; delete this.X.muat[u.id]; return true; }
  private pelabuhan(u: Korps) { return this.daftarPelabuhan(u.nat, false).find(q => q.kota.n === u.keluar); }
  /** tiap langkah; murah bila tidak ada yang mengungsi */
  langkah() {
    const G = this.A.ungsi, s = this.s; if (!G) return;
    for (const u of [...s.U]) {
      if (!u.keluar || u.keadaan === 'laut') continue; const q = this.pelabuhan(u);
      if (!q?.dipegang) { if (u.op) continue; const k = this.pelabuhanDekat(u); if (k && this.ungsikan(u)) continue; u.keluar = undefined; if (u.jaga) u.jaga = null; if (s.dipegang(u)) s.kej.push({ t: 'lapor', teks: `${u.nama} tidak punya jalan ke pelabuhan lagi`, nat: u.nat, x: u.x, y: u.y }); continue; }
      const { kota: k, p, buka } = q; if (Math.hypot(u.x - k.x, u.y - k.y) > 24) { if (!u.jaga && !u.op && u.keadaan !== 'mundur') u.jaga = [k.x, k.y]; continue; }
      if (!buka) continue; const m = this.X.muat[u.id] ??= s.hari; if (s.hari - m < (G.muat ?? .8) || (this.X.kapal[p.kota] ?? 0) > s.hari) continue; const r = this.jalurKeluar(k, p); if (!r) { u.keluar = undefined; if (s.dipegang(u)) s.kej.push({ t: 'lapor', teks: `${u.nama} tidak menemukan jalan ke laut dari ${k.n}`, nat: u.nat, x: u.x, y: u.y }); continue; }
      this.X.kapal[p.kota] = s.hari + (p.jeda ?? 1); delete this.X.muat[u.id]; const ke = u.keluar; s.lepasOp(u); u.jaga = null; u.keluar = ke; u.jalur = r.map(a => [a[0], a[1]]); u.jl = 0; u.keadaan = 'laut'; u.keLaut = true; const a = G.alat ?? .3; u.tank *= a; u.art *= a; s.kej.push({ t: 'berangkat', nama: u.nama, nat: u.nat, x: k.x, y: k.y });
    }
  }
  private jalurKeluar(k: Kota, p: PelabuhanUngsi) { let r = this.rute.get(p.kota); if (r === undefined) { const s = this.s, [x, y] = T.khusus!.proyeksi(...p.keluar), c = s.K.cari(k.x, k.y, Math.max(50, Math.min(s.D.km[0] - 50, x)), Math.max(50, Math.min(s.D.km[1] - 50, y)), q => { const g = s.D.gw, a = q % g - k.s % g, b = ((q / g) | 0) - ((k.s / g) | 0); return a * a + b * b <= 81; } /* kotanya sering beberapa sel dari air */, true, 2e5); this.rute.set(p.kota, r = c ? c.p : null); } return r; }
  /** kapal sampai di tepi peta: satuannya tercatat selamat */
  tiba(u: Korps): boolean { if (!u.keluar || !this.A.ungsi) return false; const s = this.s, p = this.pelabuhan(u)?.p, r = p && this.rute.get(p.kota), e = r?.[r.length - 1]; if (!p || !e || Math.hypot(u.x - e[0], u.y - e[1]) > 60) return false; this.X.selamat.push({ nama: u.nama, nat: u.nat, men: u.men, men0: u.men0, hari: s.hari, lewat: p.ke }); s.lepaskan(u); s.kej.push({ t: 'keluar', nama: u.nama, nat: u.nat, jiwa: u.men, lewat: p.kota, x: u.x, y: u.y }); return true; }
  private ungsiNPC() {
    const G = this.A.ungsi, s = this.s; G?.npc?.forEach((q, i) => {
      const n = idN(q.pihak); if (!s.N[n]?.hidup || s.N[n].lemah) return; const k = q.bila ? s.siasat!.k(q.bila) : undefined;
      if (!this.X.mulai.includes(i)) { if (!(q.sejak && this.hari(q.sejak) <= s.hari || k && s.musuh(n, s.M.milik[k.s]))) return; this.X.mulai.push(i); }
      const awal = q.satuan?.split('|'); let maks = 2; for (const u of s.U) if (maks && u.nat === n && !s.dipegang(u) && !u.keluar && u.keadaan !== 'laut' && !u.evak && (!awal || awal.some(a => u.nama.startsWith(a))) && this.ungsikan(u)) maks--;
    });
  }

  private mundurNPC() {
    const s = this.s; this.A.mundur?.forEach((q, i) => {
      const n = idN(q.nat), k = s.siasat!.k(q.ke); if (!k || !s.N[n]?.hidup || this.hari(q.sejak) > s.hari) return;
      const P = q.wilayah.map(z => T.khusus!.proyeksi(...z)), uu = s.U.filter(u => u.nat === n && !s.dipegang(u) && !u.keluar && u.keadaan !== 'laut' && !u.evak && dalamPoligon(u.x, u.y, P));
      if (!s.kawan(n, s.M.milik[k.s])) { const J = this.X.jatuh ??= {}; if (s.hari - (J[i] ??= s.hari) >= (q.serah ?? 2)) for (const u of uu) s.musnah(u, 'tawan'); return; }
      for (const u of uu) {
        u.rumah = [k.x, k.y, 60]; const x = k.x + (u.id % 5 - 2) * 9, y = k.y + (u.id % 3 - 1) * 8;
        if (Math.hypot(u.x - k.x, u.y - k.y) <= 60) continue; if (u.op) s.lepasOp(u); u.jaga = [x, y]; if (!u.jalur) s.kirim(u, x, y);
      }
    });
  }

  // ------------------------------------------------------------ ladang minyak
  daftarLadang() { return (this.A.ladang ?? []).flatMap(l => { const k = this.tempat(l); return k ? [{ l, x: k.x, y: k.y, nat: this.s.M.milik[k.s], pihak: idN(l.pihak), ...this.X.ladang[l.nama] }] : []; }); }
  /** perintah merusak ladang; selesai sesudah beberapa hari selama masih dipegang */
  hancurkan(nama: string): boolean { const q = this.daftarLadang().find(z => z.l.nama === nama); if (!q || q.st !== 'utuh' || !this.s.kawan(q.pihak, q.nat)) return false; this.X.ladang[nama] = { st: 'disiapkan', hari: this.s.hari }; return true; }
  batalHancurkan(nama: string) { const z = this.X.ladang[nama]; if (z?.st === 'disiapkan') z.st = 'utuh'; }
  private ladang() {
    const s = this.s; for (const q of this.daftarLadang()) {
      if (q.st !== 'utuh' && q.st !== 'disiapkan') continue; const dekat = (r: number, f: (u: Korps) => boolean) => s.U.some(u => u.keadaan !== 'laut' && f(u) && Math.hypot(u.x - q.x, u.y - q.y) < r); const ubah = (st: NasibLadang) => { this.X.ladang[q.l.nama] = { st, hari: s.hari }; s.kej.push({ t: 'ladang', nama: q.l.nama, st, nat: q.pihak, x: q.x, y: q.y }); };
      if (s.musuh(q.pihak, q.nat)) { ubah(q.st === 'disiapkan' || s.hari - s.M.direbut[s.sel(q.x, q.y)] > 1.5 || dekat(120, u => s.kawan(u.nat, q.pihak)) ? 'sebagian' : 'direbut'); continue; }
      if (q.st === 'disiapkan') { if (s.hari - q.hari >= (q.l.lama ?? 2)) ubah('rusak'); continue; }
      if ((!s.N[q.pihak].pemain || s.komando && !s.komando.di(q.x, q.y)) && dekat(170, u => s.musuh(q.pihak, u.nat))) this.hancurkan(q.l.nama);
    }
  }

  // ------------------------------------------------------------ kota terkurung
  /** tambahan ongkos suplai dari kota yang sudah lama terkurung */
  paceklik(kota: string) { const K = this.A.kepung, m = K && this.X.kurung[kota]; return m === undefined ? 0 : Math.max(0, this.s.hari - m - (K!.kota?.[kota] ?? K!.hari)) * (K!.naik ?? 3); }
  private kurung() {
    const G = this.A.kepung, s = this.s; if (!G) return; const { D, M } = s, g = D.gw, L = G.luas ?? 600, J = G.jarak ?? 160;
    for (const k of D.kota) {
      const o = M.milik[k.s]; if (!o || !s.N[o].ikut || !s.U.some(u => s.musuh(o, u.nat) && u.keadaan !== 'laut' && Math.hypot(u.x - k.x, u.y - k.y) < J) || this.bahayaLaut(o, k.x, k.y) < .36) { delete this.X.kurung[k.n]; continue; }
      const isi = [k.s], cap = new Set(isi); for (let q = 0; q < isi.length && isi.length <= L; q++) for (const d of [1, -1, g, -g]) { const j = isi[q] + d; if (D.walk[j] && !cap.has(j) && s.kawan(o, M.milik[j])) { cap.add(j); isi.push(j); } } if (isi.length <= L) this.X.kurung[k.n] ??= s.hari; else delete this.X.kurung[k.n];
    }
  }

  // ------------------------------------------------------------ garnisun kecil
  private kecil(u: Korps) { const G = this.A.garnisun; return !!G && u.men0 <= G.maks; }
  /** nasib satuan kecil yang tidak bisa bertahan lagi; kosong = aturan umum */
  nasib(u: Korps): 'menyerah' | 'menyebar' | undefined { if (!this.kecil(u) || u.keadaan === 'laut') return undefined; const { D } = this.s, c = this.s.sel(u.x, u.y); return (D.hutan[c] > 110 || D.gunung[c] > 90) && !D.kotaDi[c] ? 'menyebar' : 'menyerah'; }
  /** bagian orang yang tercerai-berai dan tidak tertawan */ get sebar() { return this.A.garnisun?.sebar ?? .4; }
  private garnisun() {
    const G = this.A.garnisun, s = this.s; if (!G) return; const L = this.X.lepas, hidup = new Set<number>();
    for (const u of [...s.U]) {
      if (!this.kecil(u) || u.keadaan === 'laut' || u.jalur || u.evak || u.op || u.keluar) continue; const c = s.kompDi(u.x, u.y); if (c < 0) continue;
      if (s.D.kota.some(k => s.kawan(u.nat, s.M.milik[k.s]) && s.kompDi(k.x, k.y) === c) || !s.U.some(v => s.musuh(u.nat, v.nat) && v.keadaan !== 'laut' && Math.hypot(v.x - u.x, v.y - u.y) < 170)) continue;
      hidup.add(u.id); if ((L[u.id] = (L[u.id] ?? 0) + 1) > (G.hari ?? 3)) { delete L[u.id]; s.musnah(u, 'tawan'); }
    }
    for (const i of Object.keys(L)) if (!hidup.has(+i)) delete L[+i];
  }

  // ------------------------------------------------------------ harian
  /** sebagian tiap langkah sesudah pergantian hari, supaya tidak ada bingkai yang tersendat */
  harian() { const h = Math.floor(this.s.hari); if (h === this.hariKini) return; this.hariKini = h; this.segarUdara(); this.ungsiNPC(); this.mundurNPC(); this.ladang(); this.garnisun(); this.kurung(); }
  catatKaram(u: Korps) { if (u.keluar && this.A.ungsi) this.X.karam.push({ nama: u.nama, nat: u.nat, hari: this.s.hari }); }
  pulihkan(X: Tambahan) { this.X = { ...this.X, ...X }; this.segarUdara(); this.hariKini = Math.floor(this.s.hari); }
}

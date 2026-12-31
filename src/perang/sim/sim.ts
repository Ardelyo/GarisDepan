/**
 * Simulasi perang real-time: korps menekan medan kendali, medan menentukan garis depan.
 * Murni logika (tanpa DOM) supaya bisa diuji headless. Waktu dalam hari, jarak dalam km.
 */
import { Acak } from './acak';
import { duniaTahun, type Dunia } from './dunia';
import { Kisi } from './jalur';
import { Medan } from './medan';
import { ARMADA, EKONOMI, NEGARA, T, idN, pasangTeater, type Blok, type Letak, type Skenario } from './negara';
import { koalisi, rantaiFront, type Rantai } from './garis';
import { Gelombang } from './gelombang';
import { Cuaca } from './cuaca';
import { Siasat } from './khusus';
import type { Komando } from './komando';
import { Laga, medanLaga, type KejadianLaga } from './laga';
import type { JalanMisi } from './misi';
import { pasangPeran, type Peran } from './peran';
import { Pulau, type KejadianPulau } from './pulau';
import { Satuan, msHari } from './skala';
import { geserSayap, nilai, terapkan, terlindung, type Niat, type Sadar, lupakan } from './sadar';

export type Tipe = 'inf' | 'arm';
export type Keadaan = 'garis' | 'serang' | 'jalan' | 'laut' | 'mundur' | 'cadangan';
export interface Korps {
  id: number; nat: number; tipe: Tipe; no: number; nama: string;
  x: number; y: number; /** target formasi */ tx: number; ty: number;
  /** arah hadap (satuan) */ hx: number; hy: number;
  men: number; men0: number; tank: number; tank0: number; art: number; art0: number;
  org: number; sup: number; xp: number; parit: number;
  keadaan: Keadaan; op: number; /** titik tahan yang dipasang pemain */ jaga: [number, number] | null;
  jalur: [number, number][] | null; jl: number; keLaut: boolean;
  /** beban garis yang dijaga, untuk penyeimbangan */ beban: number;
  tempur: number; rebutan: number; lepas: number; luka: number; gugur: number;
  /** hari terakhir titik formasinya melompat jauh */ ganti?: number; /** pencarian rute laut terakhir gagal: jangan ulangi sebelum hari ini */ buntu?: number; /** titik dan hari mendarat: pijakan disuplai dari kapal */ pijak?: [number, number, number]; /** sedang dievakuasi dari negara sekutu yang menyerah */ evak?: boolean; /** penilaian korps atas keadaannya sendiri */ sadar?: Sadar;
  /** pengali tekanan selama serbuan rencana bertanggal */ dorong?: number;
  /** pengali mutu terhadap mutu negaranya: satuan pilihan atau satuan lemah; kosong = 1 */ mutu?: number; /** daerah yang enggan ditinggalkan: x, y, jari-jari km */ rumah?: [number, number, number]; /** dipesan untuk pendaratan atau penjagaan jalur */ tugas?: string;
  /** dipegang jenderal, bukan pemain (komando.ts) */ jenderal?: boolean;
  /** 0..1 letih pertempuran kota, dan gerbang tempat ia diperintahkan keluar (laga.ts) */ letih?: number; keluar?: string;
  /** tempat di garis yang ditinggalkan untuk menyerang: nomor garis pertahanannya (0 = tidak ada, -1 = titik yang dipilih pemain) dan titiknya */ asal?: [op: number, x: number, y: number]; /** tempat jaganya dipilih mesin, bukan pemain */ wakil?: boolean; /** hari berturut-turut hanya tersambung lewat jalan sempit */ sempit?: number; /** saat keluar kota: tempat dan hari terakhir ia terlihat maju */ henti?: [x: number, y: number, hari: number, dikabari: boolean];
}
export interface Operasi {
  id: number; nat: number; jenis: 'serang' | 'tahan' | 'darat';
  p: [number, number][]; len: number; unit: number[]; maju: number; lebar: number;
  status: 'siap' | 'maju' | 'mandek' | 'laut' | 'selesai'; lahir: number; diam: number; nama: string; kota: string;
  /** titik ujung tombak saat ini */ ux: number; uy: number; dx: number; dy: number; sudahMaju: boolean;
  /** korps yang sudah menjejak pantai (operasi pendaratan) */ tiba: number[];
  /** kemajuan terjauh, hari mulai jeda, dan apakah kabar tertahan sudah dikirim */ puncak?: number; jeda?: number; dikabari?: boolean;
  /** hari korps pertama mendarat; hasil pemeriksaan selat terakhir [kemajuan, perlu kapal] */ sampai?: number; cekAir?: [number, boolean]; /** jalurnya sudah disambung sampai ke kotanya */ sambung?: boolean; /** konvoinya menyusuri sungai dan mendarat di dermaga kota tujuan */ hulu?: boolean; /** perintah jenderal di luar komando pemain */ wakil?: boolean; /** pertempuran kota: dimulai di malam hari, jadi pulang saat fajar; `terus`: pemain memilih meneruskannya siang hari */ malam?: boolean; terus?: boolean;
}
export interface Negara {
  id: number; hidup: boolean; ikut: boolean; blok: Blok; pemain: boolean;
  orang: number; industri: number; dOrang: number; dIndustri: number;
  gugur: number; tertawan: number; ibu: number; nilai0: number; nilai: number; no: { inf: number; arm: number };
  antre: { tipe: Tipe; sisa: number; total: number }[]; ulang: Tipe | null; pikir: number; udara: number; lemah: number; /** industri kotor harian sebelum pemeliharaan */ kotor: number; /** hari pendaratan terakhir (NPC) */ mendarat?: number;
}
/** pengali: kekuatan dan keberanian lawan, pasukan awal dan laju bala bantuan pemain. `bebas`: tanpa tanggal akhir */
export interface Aturan { kuat: number; berani: number; awal: number; bala: number; bebas: boolean; /** warna negara pemain, 0 = asli; hanya untuk gambar */ warna: number }
export type Kejadian =
  | { t: 'kota'; kota: number; dari: number; ke: number; x: number; y: number }
  | { t: 'kepung'; x: number; y: number; jiwa: number; nat: number }
  | { t: 'tawan'; x: number; y: number; jiwa: number; nat: number }
  | { t: 'hancur'; x: number; y: number; nat: number }
  | { t: 'perang'; a: number; b: number }
  | { t: 'runtuh'; nat: number; oleh: number }
  | { t: 'operasi'; op: number; nat: number }
  | { t: 'selesai'; op: number; nat: number; kota: string; /** kota itu benar-benar di tangan kubu penyerang */ rebut: boolean; /** pasukannya baru sampai di pantai */ darat?: boolean }
  | { t: 'mandek'; op: number; nat: number }
  | { t: 'mendarat'; x: number; y: number; nat: number }
  | { t: 'udara'; x: number; y: number; nat: number; r: number }
  | { t: 'lapor'; teks: string; nat: number; x?: number; y?: number }
  /** negara lain meminta jalan; dijawab lewat Siasat.jawab */ | { t: 'minta'; id: string; nat: number; ke: number }
  /** pemerintah pindah; dari dan ke = nomor kota */ | { t: 'ibu'; nat: number; dari: number; ke: number; x: number; y: number }
  | { t: 'niat'; u: number; niat: Niat; x: number; y: number; nat: number }
  | { t: 'akhir'; menang: boolean } | KejadianLaga | KejadianPulau;

const JANGKAU: Record<Tipe, number> = { inf: 88, arm: 62 };
const LAJU_MAJU: Record<Tipe, number> = { inf: 17, arm: 46 };
const LAJU_JALAN: Record<Tipe, number> = { inf: 42, arm: 85 };
export const ISI: Record<Tipe, { men: number; tank: number; art: number; biaya: number; hari: number }> = {
  inf: { men: 45000, tank: 0, art: 240, biaya: 26, hari: 12 },
  arm: { men: 34000, tank: 420, art: 150, biaya: 78, hari: 22 },
};
const MILISI = .13;
const EMBER = 90;
const besar = (n: number) => T.besar.includes(NEGARA[n].kode);

export class Sim {
  M: Medan; K: Kisi; R: Acak;
  hari = 0; mulai: Date;
  perang = new Uint8Array(64 * 64); sekutu = new Uint8Array(64 * 64);
  N: Negara[] = []; U: Korps[] = []; uMap = new Map<number, Korps>(); O: Operasi[] = [];
  kej: Kejadian[] = []; rantai: Rantai[] = [];
  /** titik panas tempur untuk efek: x, y, intensitas, x, y, ... */
  api: number[] = [];
  pemain = -1; usai: null | boolean = null; sulit = 1;
  jarakSup: Float32Array[] = []; private idBaru = 1;
  /** jam internal; ikut disimpan supaya perang yang dimuat berlanjut di fase yang sama */
  jam = { garis: 0, hari: 0, sup: 0, rapi: 0 }; private antreJalan = 0; private antreLaut = 0;
  private kT = 0; private tT = 0; private fase = 0; private kG = 0; private panggil = new Map<number, number[]>(); private komp: Int32Array | null = null; private kosong: Uint8Array;
  private gel: Gelombang[] = []; private antreEvak: Korps[] = []; private sup: { ids: number[]; w: number; a: Float32Array } | null = null; private supSudah = new Set<number>(); private supNanti = 0; private kolam: Float32Array[] = [];
  private ember = new Map<number, Korps[]>(); private terkepung = new Set<number>();
  /** hari berturut-turut lawan besar terakhir jauh lebih lemah */ sendirian = 0;
  /** pemain memilih meneruskan setelah menang: hanya kekalahan yang diperiksa */ lanjutBebas = false;
  /** kota yang direbut negara pemain, dan pemilik tiap sel saat perang dimulai (untuk layar akhir) */ rebutan = 0; milikAwal: Uint8Array;
  private _patuh = false;
  /** korps pemain tetap mengikuti garis depan, tetapi tidak bertindak atas kemauan sendiri; menyalakannya langsung menghapus niat yang sedang berjalan */
  get patuh() { return this._patuh; }
  set patuh(v: boolean) { this._patuh = v; if (v) for (const u of this.U) if (u.nat === this.pemain && !u.jenderal && u.sadar && u.sadar.niat !== 'tahan') lupakan(u); }
  serbuUdara: { x: number; y: number; nat: number; sisa: number; r: number; /** pengali pertahanan dan kerusakan; bawaan .55 dan 1 */ tekan?: number; rusak?: number }[] = [];
  /** pertempuran satu kota; kosong di Eropa dan Asia */ laga: Laga | null = null; /** milidetik nyata per hari permainan */ msHari = 864e5;
  /** aturan khusus teater dan cuaca per sel; kosong di Eropa */ siasat: Siasat | null = null; /** aturan perang pulau; kosong bila teaternya tidak memintanya */ pulau: Pulau | null = null; cuaca: Cuaca | null = null;
  /** bagian negara yang dipegang pemain; null = semuanya */ komando: Komando | null = null;
  /** tujuan menurut peran pemain; null = syarat menang yang umum */ peran: Peran | null = null;
  /** misi yang sedang dimainkan; menggantikan semua syarat akhir yang lain */ misi: JalanMisi | null = null;
  /** perang bebas yang aturannya diubah pemain; null = aturan biasa */ aturan: Aturan | null = null;
  /** diisi oleh npc.ts */ pikirNPC: (s: Sim, n: Negara) => void = () => undefined;

  constructor(public D: Dunia, public sk: Skenario, benih = 7) {
    pasangTeater(sk.teater); this.msHari = msHari(); D = duniaTahun(D, sk.tahun); const ml = T.laga && medanLaga(D, T.laga); this.D = D = ml ? ml.D : D; this.R = new Acak(benih); this.K = new Kisi(D, T.khusus, sk.tahun); this.mulai = new Date(sk.mulai + 'T06:00:00Z');
    this.M = new Medan(D, sk.batas ?? sk.tahun, this.perang); this.kosong = new Uint8Array(D.n);
    this.M.padaRebut = (s, d, k) => this.rebut(s, d, k);
    for (let i = 0; i < NEGARA.length; i++) {
      const m = NEGARA[i], ik = sk.ibu?.[m.kode] ?? m.ibu; const ibu = D.kota.findIndex(k => k.n === ik);
      const blok = (Object.entries(sk.blok).find(([, v]) => v.includes(m.kode))?.[0] ?? '') as Blok;
      this.N.push({ id: i, hidup: this.M.luas[i] > 0 && i > 0, ikut: false, blok, pemain: false, orang: 0, industri: 30, dOrang: 0, dIndustri: 0, gugur: 0, tertawan: 0, ibu, nilai0: 0, nilai: 0, no: { inf: 0, arm: 0 }, antre: [], ulang: null, pikir: this.R.r(.5, 3), udara: 0, lemah: 0, kotor: 0 });
      this.jarakSup.push(new Float32Array(0));
    }
    if (T.khusus) { this.siasat = new Siasat(this, T.khusus); if (T.khusus.cuaca) { this.cuaca = new Cuaca(D, T.khusus.cuaca, T.khusus.proyeksi); this.cuaca.setel(this.tanggal); } this.siasat.siapkanMedan(); }
    if (T.khusus?.pulau) this.pulau = new Pulau(this, T.khusus.pulau); if (ml) this.laga = new Laga(this, T.laga!, ml.tank);
    this.hitungNilai(); for (const n of this.N) { n.kotor = n.dIndustri; n.nilai0 = Math.max(1, n.nilai); n.orang = n.dOrang * 90; n.industri = 24 + n.dIndustri * 26; }
    for (const b of Object.values(sk.blok)) for (const a of b) for (const c of b) if (a !== c) this.sekutu[idN(a) * 64 + idN(c)] = 1;
    for (const [a, b] of sk.perang) this.nyatakan(idN(a), idN(b), true);
    for (const [k, [inf, arm]] of Object.entries(sk.pasukan)) if (sk.letak?.[k]) this.susunLetak(idN(k), sk.letak[k]); else this.susunAwal(idN(k), inf, arm);
    for (const [k, l] of Object.entries(sk.letak ?? {})) if (!sk.pasukan[k]) this.susunLetak(idN(k), l);
    this.laga?.siapkan(); this.kej.length = 0; this.milikAwal = this.M.milik.slice(); this.rantai = rantaiFront(this);
  }

  /** Lanjut bermain setelah menang. */
  teruskan() { this.usai = null; this.lanjutBebas = true; }
  /** Pasang aturan perang bebas sebelum hari pertama: pasukan awal pemain langsung disesuaikan. */
  pasangAturan(a: Aturan) { this.aturan = a; if (a.awal !== 1) for (const u of this.U) if (this.N[u.nat].pemain) { u.men *= a.awal; u.men0 *= a.awal; u.tank *= a.awal; u.art *= a.awal; } if (a.bebas) this.lanjutBebas = true; }
  lanjutId() { this.idBaru = 1 + Math.max(0, ...this.U.map(u => u.id), ...this.O.map(o => o.id)); }
  // ------------------------------------------------------------ utilitas
  /** satuan ini menunggu perintah pemain, bukan jenderal */ dipegang(u: Korps) { return this.N[u.nat].pemain && !u.jenderal; }
  get tanggal() { return new Date(this.mulai.getTime() + this.hari * this.msHari); }
  sel(x: number, y: number) { const g = this.D.gw; return Math.min(this.D.gh - 1, Math.max(0, (y / 10) | 0)) * g + Math.min(g - 1, Math.max(0, (x / 10) | 0)); }
  musuh(a: number, b: number) { return this.perang[a * 64 + b] === 1; }
  kawan(a: number, b: number) { return a === b || this.sekutu[a * 64 + b] === 1; }
  milikDi(x: number, y: number) { return this.M.milik[this.sel(x, y)]; }
  // Soviet di tangan pemain mendapat kelonggaran lebih: tanpa itu ia kalah juga di tingkat Seimbang
  dayaDasar(u: Korps) { return (u.tipe === 'arm' ? 1.5 : 1) * NEGARA[u.nat].mutu * (u.mutu ?? 1) * (u.men0 / ISI[u.tipe].men) * (this.pemain >= 0 && this.musuh(this.pemain, u.nat) ? this.laga ? this.laga.kaliLawan() : (this.sulit < .8 ? .68 : this.sulit < 1.2 ? .8 : 1) * (T.ringan[NEGARA[this.pemain].kode] ?? 1) * (this.aturan?.kuat ?? 1) : 1); }
  daya(u: Korps) { return this.dayaDasar(u) * (u.men / u.men0) * (.2 + .8 * u.org) * (.4 + .6 * u.sup) * (1 + .45 * u.xp); }
  jiwa(nat: number) { let s = 0; for (const u of this.U) if (u.nat === nat) s += u.men; return s; }
  musim() { if (T.iklim === 'tropis') return 0; const m = this.tanggal.getUTCMonth(), d = this.tanggal.getUTCDate() / 30, t = m + d; return t >= 11 || t < 2.2 ? 1 : t >= 10.2 ? (t - 10.2) / .8 : t < 3.2 ? 1 - (t - 2.2) : 0; }
  lumpur() { if (T.iklim === 'tropis') return 0; const t = this.tanggal.getUTCMonth() + this.tanggal.getUTCDate() / 30; return (t > 9.3 && t < 10.4) || (t > 2.6 && t < 3.7) ? 1 : 0; }

  private hitungNilai() {
    for (const n of this.N) { n.nilai = 0; n.dOrang = 0; n.dIndustri = 0; }
    this.D.kota.forEach((k, i) => {
      const o = this.M.milik[k.s], n = this.N[o]; if (!n) return; const inti = this.M.inti[k.s] === o;
      const v = Math.sqrt(k.p) * (i === n.ibu ? 3 : 1); if (inti) n.nilai += v;
      n.dOrang += Math.sqrt(k.p) * 12 * (inti ? 1 : .22); n.dIndustri += Math.sqrt(k.p) * .0062 * (inti ? 1 : .3) * (EKONOMI[NEGARA[o].kode] ?? 1);
    });
    for (const n of this.N) n.kotor = n.dIndustri;
    if (this.pemain >= 0) for (const n of this.N) if (this.musuh(this.pemain, n.id)) n.dIndustri *= this.sulit < .8 ? .75 : this.sulit < 1.2 ? .9 : 1.1; if (this.pemain >= 0 && this.aturan) { const n = this.N[this.pemain]; n.dOrang *= this.aturan.bala; n.dIndustri *= this.aturan.bala; }
    for (const u of this.U) this.N[u.nat].dIndustri -= (u.tipe === 'arm' ? .28 : .14) * this.perawatan(u.nat) * (u.men0 / ISI[u.tipe].men);
    if (T.khusus?.pemasukan) for (const [k, p] of Object.entries(T.khusus.pemasukan)) { const n = this.N[idN(k)]; if (n?.hidup) { n.dOrang += p.orang; n.dIndustri += p.industri; } }
  }

  perawatan(nat: number) { return T.khusus?.perawatan?.[NEGARA[nat].kode] ?? 1; }
  /** ukuran korps baru terhadap korps penuh */ ukuran(nat: number) { return T.khusus?.ukuran?.[NEGARA[nat].kode] ?? 1; }
  /** orang yang dibutuhkan satu korps baru */ orangKorps(nat: number, tipe: Tipe) { return ISI[tipe].men * this.ukuran(nat); }
  /** biaya industri melatih satu korps */ biaya(nat: number, tipe: Tipe) { return ISI[tipe].biaya * (T.khusus?.pelatihan?.[NEGARA[nat].kode] ?? 1) * this.ukuran(nat); }

  // ------------------------------------------------------------ pembentukan korps
  buat(nat: number, tipe: Tipe, x: number, y: number, isi = 1): Korps {
    const n = this.N[nat], no = ++n.no[tipe], I = ISI[tipe];
    const u: Korps = {
      id: this.idBaru++, nat, tipe, no, nama: `${Satuan(tipe)} ${tipe === 'arm' ? 'Lapis Baja' : 'Infanteri'} ${romawi(no)}`, x, y, tx: x, ty: y, hx: 0, hy: 1,
      men: I.men * isi, men0: I.men, tank: I.tank * isi, tank0: I.tank, art: I.art * isi, art0: I.art, org: .9, sup: 1, xp: this.R.r(.05, .3), parit: 0,
      keadaan: 'garis', op: 0, jaga: null, jalur: null, jl: 0, keLaut: false, beban: 0, tempur: 0, rebutan: 0, lepas: 0, luka: 0, gugur: 0,
    };
    if (this.komando && nat === this.pemain && !this.komando.di(x, y)) u.jenderal = true; this.U.push(u); this.uMap.set(u.id, u); return u;
  }
  /** Tempatkan korps menurut daftar kota. Yang sekota disebar dalam lingkaran ~26 km di tanah kawan. */
  susunLetak(nat: number, L: Letak[]) {
    if (!this.N[nat].hidup) return; const g = this.D.gw;
    for (const l of L) {
      const k = this.siasat?.k(l.kota) ?? this.laga?.tempat(l.kota, nat) ?? this.D.kota.find(q => q.n === l.kota); if (!k) continue; const n = l.inf + (l.arm ?? 0), kx = (k.s % g + .5) * 10, ky = (((k.s / g) | 0) + .5) * 10;
      for (let i = 0; i < n; i++) {
        const w = i * 2.4 + nat, r = i ? 14 + 12 * Math.sqrt(i) : 0; let x = kx + Math.cos(w) * r, y = ky + Math.sin(w) * r; if (!this.own(x, y, nat)) { const s = this.selKawan(x, y, nat, 14); if (s < 0) continue; x = (s % g + .5) * 10; y = (((s / g) | 0) + .5) * 10; }
        const u = this.buat(nat, i < l.inf ? 'inf' : 'arm', x, y, 1), z = l.skala ?? 1, p = l.isi ?? 1; u.men0 *= z; u.tank0 *= z; u.art0 *= z; u.men = u.men0 * p; u.tank = u.tank0 * p; u.art = u.art0 * p;
        if (l.mutu !== undefined) u.mutu = l.mutu; if (l.betah !== undefined) { const p = l.pusat ? this.siasat?.k(l.pusat) ?? k : k; u.rumah = [p === k ? Math.round(kx) : p.x, p === k ? Math.round(ky) : p.y, l.betah]; if (l.betah <= 60) u.jaga = [x, y]; } u.xp = l.xp ?? T.pengalaman[NEGARA[nat].kode] ?? u.xp; if (l.nama) u.nama = n > 1 ? `${l.nama} ${romawi(i + 1)}` : l.nama;
        if (l.laut && T.khusus) { const [lx, ly] = T.khusus.proyeksi(...l.laut.di), e = this.siasat?.k(l.laut.tuju), r = e && this.K.cari(lx + i * 15, ly, e.x, e.y, () => true, true); if (r) { u.x = lx + i * 15; u.y = ly; u.jalur = r.p; u.jl = 0; u.keadaan = 'jalan'; u.tx = e.x; u.ty = e.y; } }
      }
    }
  }
  private susunAwal(nat: number, inf: number, arm: number) {
    if (!this.N[nat].hidup) return; const D = this.D;
    // bobot penempatan: perbatasan dengan negara besar bukan sekutu, ibu kota, kota besar
    const cand: { s: number; w: number }[] = []; const g = D.gw;
    for (let i = g; i < D.n - g; i++) {
      if (!D.walk[i] || this.M.milik[i] !== nat) continue; let w = 0;
      for (const d of [1, -1, g, -g]) { const j = i + d; if (!D.walk[j]) continue; const o = this.M.milik[j]; if (o !== nat && !this.kawan(nat, o)) w = Math.max(w, this.ancamanAwal(nat, o)); }
      if (w) cand.push({ s: i, w });
    }
    let tot = cand.reduce((a, c) => a + c.w, 0);
    const kota = D.kota.filter(k => this.M.milik[k.s] === nat);
    const pakai = (tipe: Tipe, i: number, n: number) => {
      let s: number; const jaga = i < Math.max(1, Math.round(n * .12)) || !cand.length;
      if (jaga && kota.length) s = (this.N[nat].ibu >= 0 && i === 0 && this.M.milik[D.kota[this.N[nat].ibu].s] === nat ? D.kota[this.N[nat].ibu] : this.R.pilih(kota)).s;
      else { let r = this.R.f() * tot; let c = cand[0]; for (c of cand) { r -= c.w; if (r <= 0) break; } s = c.s; }
      if (s === undefined) return;
      const u = this.buat(nat, tipe, (s % g + .5) * 10 + this.R.r(-4, 4), (((s / g) | 0) + .5) * 10 + this.R.r(-4, 4), this.R.r(.9, 1));
      u.xp = T.pengalaman[NEGARA[nat].kode] ?? u.xp;
    };
    for (let i = 0; i < inf; i++) pakai('inf', i, inf); for (let i = 0; i < arm; i++) pakai('arm', i + 9, arm);
    tot = 0;
    // sebar rata di sepanjang perbatasan (relaksasi Lloyd) lalu tarik ke dalam
    const uu = this.U.filter(u => u.nat === nat && !u.jaga);
    if (cand.length) for (let it = 0; it < 26; it++) {
      const ac = uu.map(() => [0, 0, 0]);
      for (const c of cand) { const cx = (c.s % g + .5) * 10, cy = (((c.s / g) | 0) + .5) * 10; let b = 0, bd = 1e18; uu.forEach((u, i) => { if (i % 8 === 0 && uu.length > 5) return; const d = (u.x - cx) ** 2 + (u.y - cy) ** 2; if (d < bd) { bd = d; b = i; } }); ac[b][0] += cx * c.w; ac[b][1] += cy * c.w; ac[b][2] += c.w; }
      uu.forEach((u, i) => { if (ac[i][2]) { u.x += (ac[i][0] / ac[i][2] - u.x) * .7; u.y += (ac[i][1] / ac[i][2] - u.y) * .7; } });
    }
    for (const u of uu) { // pastikan berada di dalam negeri
      const s = this.selKawan(u.x, u.y, nat, 60); if (s >= 0 && (this.M.milik[this.sel(u.x, u.y)] !== nat || !D.walk[this.sel(u.x, u.y)])) { u.x = (s % g + .5) * 10; u.y = (((s / g) | 0) + .5) * 10; }
      u.tx = u.x; u.ty = u.y;
    }
  }
  private ancamanAwal(a: number, b: number) {
    const A = this.N[a], B = this.N[b]; const p = this.sk.pasukan[NEGARA[b].kode]; let w = .15 + (p ? (p[0] + p[1] * 2) / 40 : 0);
    if (A.blok && B.blok && A.blok !== B.blok) w *= 9; return w;
  }
  /** sel darat milik kawan terdekat dalam radius r (sel) */
  selKawan(x: number, y: number, nat: number, r: number) {
    const g = this.D.gw, s = this.sel(x, y), cx = s % g, cy = (s / g) | 0;
    if (this.D.walk[s] && this.kawan(nat, this.M.milik[s])) return s;
    for (let q = 1; q <= r; q++) {
      let b = -1, bd = 1e9;
      for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx += Math.abs(dy) === q ? 1 : 2 * q) {
        const X = cx + dx, Y = cy + dy; if (X < 1 || Y < 1 || X >= g - 1 || Y >= this.D.gh - 1) continue; const j = Y * g + X;
        if (this.D.walk[j] && this.kawan(nat, this.M.milik[j])) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; b = j; } }
      }
      if (b >= 0) return b;
    }
    return -1;
  }

  // ------------------------------------------------------------ diplomasi
  nyatakan(a: number, b: number, diam = false) {
    if (a === b || this.musuh(a, b) || !this.N[a]?.hidup || !this.N[b]?.hidup) return;
    this.sekutu[a * 64 + b] = this.sekutu[b * 64 + a] = 0; if (this.siasat) this.siasat.X.pasif = this.siasat.X.pasif.filter(q => q !== a && q !== b);
    const set = (x: number, y: number) => { if (x !== y && !this.sekutu[x * 64 + y]) { this.perang[x * 64 + y] = this.perang[y * 64 + x] = 1; this.N[x].ikut = this.N[y].ikut = true; } };
    const A = [a], B = [b];
    for (const n of this.N) {
      if (!n.hidup || n.id === a || n.id === b || this.siasat?.X.pasif.includes(n.id)) continue;
      if (this.sekutu[a * 64 + n.id] && !this.sekutu[b * 64 + n.id]) A.push(n.id); else if (this.sekutu[b * 64 + n.id] && !this.sekutu[a * 64 + n.id]) B.push(n.id);
    }
    for (const x of A) for (const y of B) set(x, y);
    // korban serangan bergabung dengan lawan-lawan si penyerang
    for (const n of this.N) if (n.hidup && n.id !== b && this.musuh(n.id, a) && !this.musuh(n.id, b)) this.sekutu[n.id * 64 + b] = this.sekutu[b * 64 + n.id] = 1;
    this.M.hitungUlang(); this.jam.garis = 9; this.tT = 9; if (!diam) this.kej.push({ t: 'perang', a, b });
  }

  /** hubungan antarnegara berubah di luar nyatakan(): susun ulang garis dan daftar tempur */ gambarUlang() { this.M.hitungUlang(); this.jam.garis = 9; this.tT = 9; }
  /** nilai negeri dihitung ulang dari tanah intinya sekarang */ setelNilai0(nat: number) { this.hitungNilai(); const n = this.N[nat]; n.nilai0 = Math.max(1, n.nilai); }

  // ------------------------------------------------------------ perintah
  /** Operasi serangan: jalur bebas dari garis sendiri ke tujuan. */
  serang(nat: number, p: [number, number][], unit: number[], jenis: Operasi['jenis'] = 'serang'): Operasi | null {
    const uu = unit.map(i => this.uMap.get(i)).filter((u): u is Korps => !!u && u.nat === nat && !this.diKapal(u));
    if (p.length < 2 || !uu.length) return null;
    let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const e = p[p.length - 1]; let kota = ''; let bd = 130;
    for (const k of this.D.kota) { const d = Math.hypot(k.x - e[0], k.y - e[1]) - Math.min(40, Math.sqrt(k.p) * .6); if (d < bd) { bd = d; kota = k.n; } }
    const o: Operasi = { id: this.idBaru++, nat, jenis, p, len, unit: uu.map(u => u.id), maju: 0, lebar: 0, status: 'siap', lahir: this.hari, diam: 0, nama: '', kota, ux: p[0][0], uy: p[0][1], dx: 0, dy: 0, sudahMaju: false, tiba: [] }; if (this.komando?.sedang) o.wakil = true;
    if (this.laga) this.laga.catatAsal(o, uu); for (const u of uu) { this.lepasOp(u); lupakan(u); u.op = o.id; u.jaga = null; u.keluar = undefined; u.jalur = null; if (jenis !== 'tahan') u.keadaan = 'serang'; }
    this.O.push(o); this.majuOperasi(o, 0); this.kej.push({ t: 'operasi', op: o.id, nat }); return o;
  }
  private cabutOp(u: Korps) { if (!u.op) return; const o = this.O.find(q => q.id === u.op); if (o) o.unit = o.unit.filter(i => i !== u.id); u.op = 0; if (u.keadaan === 'serang' || u.keadaan === 'jalan' && !u.jalur) u.keadaan = 'garis'; }
  lepasOp(u: Korps) { this.cabutOp(u); if (u.dorong) u.dorong = undefined; if (u.keadaan === 'laut') this.pulangLaut(u); }
  /** Korps yang operasinya dihentikan di tengah laut berlayar ke pantai kawan terdekat. */
  pulangLaut(u: Korps) {
    const s = this.selKawan(u.x, u.y, u.nat, 140); if (s < 0) { this.musnah(u, 'hancur'); return; }
    const x = (s % this.D.gw + .5) * 10, y = (((s / this.D.gw) | 0) + .5) * 10; const r = this.K.cari(u.x, u.y, x, y, q => this.kawan(u.nat, this.M.milik[q]), true); u.jalur = r ? r.p : [[x, y]]; u.jl = 0; u.keadaan = 'laut'; u.keLaut = true;
  }
  batalkan(id: number) { const o = this.O.find(q => q.id === id); if (!o) return; for (const i of [...o.unit]) { const u = this.uMap.get(i); if (u) { this.lepasOp(u); if (this.laga) { if (o.jenis === 'tahan') u.wakil = true; this.laga.pulang(u); } } } o.status = 'selesai'; this.O = this.O.filter(q => q !== o); }
  /** Pindahkan korps ke suatu titik di wilayah kawan dan tahan di sana. */
  pindahkan(u: Korps, x: number, y: number) { this.lepasOp(u); lupakan(u); u.keluar = undefined; if (this.laga) this.laga.lupa(u); if (!this.own(x, y, u.nat)) { const s = this.selKawan(x, y, u.nat, 5); if (s >= 0) { x = (s % this.D.gw + .5) * 10; y = (((s / this.D.gw) | 0) + .5) * 10; } } u.jaga = [x, y]; if (this.diKapal(u)) return; u.jalur = null; u.keadaan = 'garis'; u.lepas = 0; }
  bebaskan(u: Korps) { u.jaga = null; u.keluar = undefined; this.lepasOp(u); this.laga?.lupa(u, true); if (u.keadaan !== 'laut') u.keadaan = 'garis'; }
  tambahUnit(o: Operasi, n: number) {
    if (n > 0) { const c = this.terdekat(o.nat, o.ux, o.uy, 700).filter(u => !u.op && !this.diKapal(u) && !u.jenderal === !o.wakil).slice(0, n); if (this.laga) this.laga.catatAsal(o, c); for (const u of c) { lupakan(u); u.op = o.id; u.jaga = null; u.jalur = null; u.keadaan = 'serang'; o.unit.push(u.id); } return c.length; }
    const b = o.unit.map(i => this.uMap.get(i)!).filter(Boolean).sort((a, c) => (a.tipe === 'arm' ? 1 : 0) - (c.tipe === 'arm' ? 1 : 0)).slice(0, -n); if (b.length >= o.unit.length) return 0; b.forEach(u => { this.lepasOp(u); this.laga?.pulang(u); }); return b.length;
  }
  terdekat(nat: number, x: number, y: number, r: number) { return this.U.filter(u => u.nat === nat && u.keadaan !== 'laut' && u.keadaan !== 'mundur' && Math.hypot(u.x - x, u.y - y) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - (a.tipe === 'arm' ? 60 : 0) - Math.hypot(b.x - x, b.y - y) + (b.tipe === 'arm' ? 60 : 0)); }
  /** jumlah korps musuh `nat` dalam radius serangan udara */
  sasaranUdara(nat: number, x: number, y: number, r = 105) { let k = 0; for (const u of this.U) if (this.musuh(nat, u.nat) && Math.hypot(u.x - x, u.y - y) < r) k++; return k; }
  udara(nat: number, x: number, y: number) {
    if (this.laga) return this.laga.tembak(nat, x, y);
    const n = this.N[nat], P = this.pulau?.udara, biaya = P?.biaya ?? 14; if (n.udara > this.hari || n.industri < biaya || !this.sasaranUdara(nat, x, y) || P && !this.pulau!.terjangkau(nat, x, y)) return false;
    n.industri -= biaya; n.udara = this.hari + (P?.jeda ?? 9); const v = P ? this.pulau!.unggul(nat, x, y) : 0; this.serbuUdara.push({ x, y, nat, sisa: 3.2, r: 105, ...(P && { tekan: .62 - .14 * v, rusak: 1 + .5 * v }) }); this.kej.push({ t: 'udara', x, y, nat, r: 105 }); return true;
  }
  rekrut(nat: number, tipe: Tipe) {
    if (this.laga) return false; const n = this.N[nat], I = ISI[tipe]; if (n.industri < this.biaya(nat, tipe) || n.orang < this.orangKorps(nat, tipe) || n.antre.length >= 6) return false;
    n.industri -= this.biaya(nat, tipe); n.orang -= this.orangKorps(nat, tipe); n.antre.push({ tipe, sisa: I.hari, total: I.hari }); return true;
  }

  // ------------------------------------------------------------ langkah utama
  langkah(dt: number) {
    if (this.usai !== null && this.pemain >= 0 && !this.N[this.pemain].hidup) return;
    this.hari += dt; this.jam.garis += dt; this.jam.hari += dt; this.antreJalan = 2; this.antreLaut = 1; this.cuaca?.setel(this.tanggal);
    this.tempurLangkah(dt);
    this.M.langkah(dt, this.hari, (s, a) => this.penerima(s, a));
    if (this.gel.length) for (const w of [...this.gel]) if (w.langkah(this.hari, (s, a) => this.pewaris(w.nat, s, a))) { this.gel = this.gel.filter(q => q !== w); this.tamat(this.N[w.nat]); }
    this.garisLangkah(dt);
    for (const u of this.U) nilai(this, u);
    for (const o of [...this.O]) this.majuOperasi(o, dt);
    for (let i = this.U.length - 1; i >= 0; i--) if (this.U[i]) this.gerak(this.U[i], dt);
    for (let k = 0; k < 2 && this.antreEvak.length; k++) this.evakuasi(this.antreEvak.pop()!);
    this.suplaiLangkah(dt); this.rapikanLangkah(dt); this.laga?.langkah(dt); this.pulau?.langkah();
    if (this.jam.hari >= 1) { this.jam.hari -= 1; this.harian(); } else { this.siasat?.cicil(); this.pulau?.harian(); }
    let pikir = 1; for (const n of this.N) if (n.hidup && !n.lemah && (!n.pemain || this.komando) && (n.pikir -= dt) <= 0 && pikir-- > 0) { n.pikir = this.R.r(1.6, 3.2) / this.sulit; if (n.pemain) this.komando!.pikir(n); else this.pikirNPC(this, n); }
  }
  /** Tanah yang direbut kembali ke pemilik aslinya bila ia masih hidup dan sekutu. */
  private penerima(s: number, a: number) { const p = this.penerima0(s, a); return this.siasat ? this.siasat.penampung(s, p) : p; }
  private penerima0(s: number, a: number) {
    const c = this.M.inti[s]; if (c !== a && this.N[c]?.hidup && !this.N[c].lemah && this.sekutu[c * 64 + a]) return c; if (c === a) return a;
    // tanah pendudukan ikut tetangga dominan, supaya warna sekutu tidak jadi bercak-bercak di belakang garis
    const w = this.wAcc; w.fill(0); const { d8, milik, utuh } = this.M;
    for (let k = 0; k < 8; k++) { const j = s + d8[k]; if (!this.D.walk[j] || utuh[j] < .2) continue; const o = milik[j]; if (o === a || this.sekutu[o * 64 + a] && !this.N[o].lemah) w[o] += (k < 4 ? 1 : .7) * this.bobotKuasa(o); }
    let b = a, bw = w[a] * 1.15 + .3 * this.bobotKuasa(a); for (let n = 1; n < NEGARA.length; n++) if (w[n] > bw) { bw = w[n]; b = n; } return b;
  }
  private wAcc = new Float32Array(64);
  private bobotKuasa(n: number) { return this.N[n].pemain ? 1.3 : besar(n) || T.khusus?.bentukan?.[NEGARA[n].kode] ? 1 : .34; }
  /** Rapikan batas antar-sekutu di tanah pendudukan: tonjolan & bercak surut dari tepinya. Seluruh peta disapu sekali sehari, beberapa baris per langkah. */
  private rapikanLangkah(dt: number) {
    const { milik, inti, d8, diFront } = this.M, D = this.D, g = D.gw, w = this.wAcc; const y0 = Math.floor(this.jam.rapi); this.jam.rapi += dt * D.gh; const y1 = Math.min(D.gh - 1, Math.floor(this.jam.rapi)); if (this.jam.rapi >= D.gh - 1) this.jam.rapi = 1;
    for (let i = Math.max(1, y0) * g, e = y1 * g; i < e; i++) {
      const o = milik[i]; if (inti[i] === o || !D.walk[i] || diFront[i] >= 0 || this.N[o].lemah) continue; let sama = 0, lain = 0; w.fill(0);
      for (let k = 0; k < 8; k++) { const j = i + d8[k]; if (!D.walk[j]) { sama += .4; continue; } const q = milik[j]; if (q === o) sama++; else if (this.sekutu[q * 64 + o] && inti[j] !== q && !this.N[q].lemah) { lain++; w[q]++; } }
      if (lain < 3 || sama * this.bobotKuasa(o) > 4.2 * .8) continue; let b = 0, bw = 0; for (let n = 1; n < NEGARA.length; n++) if (w[n] > bw) { bw = w[n]; b = n; }
      if (this.bobotKuasa(b) > this.bobotKuasa(o) || sama < 2.5) this.M.serahkan(i, b, this.R.f());
    }
  }

  /** daratan yang bersambung sudah diberi nomor */ kompDiSiap() { if (!this.komp) this.labelKomponen(); return !!this.komp; }
  /** di atas air dengan kapal: konvoi pendaratan maupun pengiriman biasa */ berlayar(u: Korps) { return u.keadaan === 'laut' || this.diLaut(u); }
  /** Di perang pulau, satuan yang sedang menyeberang menyelesaikan pelayarannya dulu: perintah darat tidak boleh menghentikannya di tengah air. */
  private diKapal(u: Korps) { return u.keadaan === 'laut' || !!this.pulau && this.diLaut(u); }
  private diLaut(u: Korps) { const c = this.sel(u.x, u.y); return !this.D.walk[c] && this.D.jenis[c] === 0; }
  private isiEmber() {
    this.ember.clear();
    for (const u of this.U) { if (u.keadaan === 'laut' || u.evak || this.diLaut(u)) continue; const k = ((u.y / EMBER) | 0) * 256 + ((u.x / EMBER) | 0); let e = this.ember.get(k); if (!e) this.ember.set(k, e = []); e.push(u); }
  }
  /** Satu putaran tempur = .15 hari, dikerjakan sepotong demi sepotong supaya beban tiap bingkai rata. */
  private tempurLangkah(dt: number) {
    if (this.tT < 9) { if (this.kT === 0 && this.tT === 0) { this.isiEmber(); this.acum.clear(); this.api.length = 0; } } else { this.kT = 0; this.tT = .15; this.isiEmber(); this.acum.clear(); this.api.length = 0; }
    this.tT += dt; const n = this.M.nFront, z = this.tT >= .15 ? n : Math.min(n, Math.ceil(n * this.tT / .15)); if (z > this.kT) { this.tempur(this.kT, z); this.kT = z; }
    if (this.tT >= .15) { this.korban(Math.min(.2, this.tT)); this.tT = 0; this.kT = 0; }
  }
  private tempur(k0: number, k1: number) {
    const { M, D } = this, g = D.gw, ac = this.acum;
    const cuaca = 1 - .38 * this.musim() - .3 * this.lumpur(), C = this.cuaca, A = T.khusus, Z = this.laga, tekan = this.siasat?.tekan() ?? Z?.tekan(), sapu = this.siasat?.tersapu, rambat = this.siasat?.rambat, UD = this.pulau?.udara ? this.pulau : null;
    const jk = T.skala?.jangkau ?? 1, km = T.skala?.maju ?? 1; for (let k = k0; k < k1; k++) {
      const i = M.front[k], d = M.milik[i], cx = (i % g + .5) * 10, cy = (((i / g) | 0) + .5) * 10;
      if (this.N[d].lemah > 0) { M.laju[i] = 0; continue; } // disapu gelombang pendudukan
      let pd = 0, nd = 0, vmax = 0, vw = 0, vo = 0, nk = 1e9; const pa = this.paAcc; pa.fill(0); const sup0 = this.supDi(d, i);
      const ex = (cx / EMBER) | 0, ey = (cy / EMBER) | 0; const bat = this.batch; bat.length = 0;
      for (let yy = ey - 1; yy <= ey + 1; yy++) for (let xx = ex - 1; xx <= ex + 1; xx++) {
        const e = this.ember.get(yy * 256 + xx); if (!e) continue;
        for (const u of e) {
          const R = JANGKAU[u.tipe] * jk, dx = cx - u.x, dy = cy - u.y, q = (dx * dx + dy * dy) / (R * R); if (q >= 1) continue;
          let w = (1 - q) * (1 - q); const p = this.pw.get(u.id) ?? this.daya(u);
          if (this.kawan(d, u.nat)) { w *= u.keadaan === 'mundur' || u.sadar?.niat === 'istirahat' ? .25 : 1 + .4 * u.parit + (Z ? Z.lindung(u) : 0); pd += p * w; nd++; nk = Math.min(nk, (dx * dx + dy * dy) / (Z && this.terkepung.has(u.id) ? Z.S.kantong : 12 + 28 * u.org) ** 2); bat.push({ u, w, a: false }); }
          else if (this.musuh(d, u.nat)) {
            if (u.keadaan === 'mundur') continue; let f = u.nat === this.pemain && !u.jenderal ? .2 : .3;
            if (u.op) { const r = Math.sqrt(q) * R + 1e-3; const c = (dx * u.hx + dy * u.hy) / r; f = u.keadaan === 'serang' ? (c > 0 ? .4 + 1.75 * c * c : .2) : .22; if (Z) f *= Z.kejut(u); if (u.dorong) f *= u.dorong; if (u.pijak && this.siasat && this.hari - u.pijak[2] < 20) f = Math.max(f, 1.1); /* baru mendarat: pijakannya dilebarkan ke semua sisi */ }
            else if (u.jaga) f = .12;
            else if (u.sadar) { const n = u.sadar.niat; if (n === 'terobos') { const r = Math.sqrt(q) * R + 1e-3, c = (dx * u.hx + dy * u.hy) / r; f = c > 0 ? .4 + 1.5 * c * c : .15; } else if (n === 'kejar') f = .55; else if (n === 'istirahat' || n === 'lolos') f = .06; }
            if (tekan && !u.op && u.sadar?.niat !== 'terobos') f *= tekan[u.nat * 64 + d]; f *= u.org < .3 ? .4 : 1; w *= f; const z = C && u.tipe === 'arm' ? p * w * C.tank(i) : Z && u.tipe === 'arm' ? p * w * Z.dayaTank(i) : p * w; if (u.op) vo += z; pa[u.nat] += z; vmax += LAJU_MAJU[u.tipe] * z; vw += z; bat.push({ u, w, a: true });
          }
        }
      }
      // kantong tanpa pasukan dan tanpa suplai (atau serpihan kecil) menutup dari tepinya, tidak tertinggal sebagai bolong
      // korps kawan di luar kantong tidak menahannya: hanya memperlambat penutupan
      if (rambat && rambat[i] && pd < .07 && this.hari - M.direbut[i] > 8 && !sapu?.[i] && this.musuh(d, rambat[i])) { M.laju[i] = 16 * km * D.riak[i]; M.penyerang[i] = rambat[i]; M.kontak[i] *= .7; continue; } // pijakan yang tidak dilawan melebar sendiri
      if (sapu) { // daratan tanpa pasukan lagi: garisnya berjalan ke pantai; pijakan lawan di tepinya tidak ikut menutup
        if (sapu[i] && !nd) { const a = this.musuhTetangga(i, d); if (a) { M.laju[i] = 48 * km * D.riak[i]; M.penyerang[i] = a; M.kontak[i] *= .7; continue; } }
        else if (!nd && M.d8.some(q => sapu[i + q] && this.musuh(d, M.milik[i + q]))) { M.laju[i] = 0; continue; }
      }
      if (this.kosong[i] || (Z ? nk > 1 && Z.buntu[i] === 1 : sup0 === 0 && !nd)) { const a = Z && Z.buntu[i] === 1 ? Z.penutup(i, d) : this.musuhTetangga(i, d); if (a && (Z && Z.buntu[i] === 1 || this.supDi(a, i) > 0)) { M.laju[i] = (nd && !Z ? 10 : 24) * km * D.riak[i] * (C ? C.laju(i) : Z ? Z.S.tutup : 1); M.penyerang[i] = a; M.kontak[i] *= .7; continue; } }
      if (Z && nk > 1) { const v = Z.surut(i), a = v && Z.penutup(i, d, true); if (a) { M.laju[i] = v * D.riak[i] * Z.leher(i, d, false); M.penyerang[i] = a; M.kontak[i] *= .7; continue; } }
      if (Z && !nd) { const v = Z.patroli(i, d), a = v && Z.penutup(i, d, true); if (a) { M.laju[i] = v * D.riak[i] * Z.leher(i, d, false); M.penyerang[i] = a; M.kontak[i] *= .7; continue; } } // tidak ada yang menjaga: patroli lawan masuk
      let a = 0, at = 0, am = 0; for (let n = 1; n < NEGARA.length; n++) if (pa[n]) { at += pa[n]; if (pa[n] > am) { am = pa[n]; a = n; } }
      let udA = 1, udD = 1; for (const s of this.serbuUdara) if ((s.x - cx) ** 2 + (s.y - cy) ** 2 < s.r * s.r) { if (this.kawan(s.nat, d)) udD *= 1.25; else udD *= s.tekan ?? .55; if (a && this.kawan(s.nat, a)) udA *= 1.12; }
      const milisi = (A?.milisi ? MILISI * (A.milisi[NEGARA[d].kode] ?? 1) : MILISI) * (M.inti[i] === d ? 1 : .55) * (.35 + .65 * Math.min(1, sup0 * 1.6)) * (nd ? 1 : .8) * (Z ? Z.milisi(d) : 1);
      const kuatD = (pd * (.55 + .45 * Math.min(1, sup0 * 1.4)) + milisi) * (C ? D.tahan[i] * C.tahan(i) : Z ? D.tahan[i] * Z.tahan(i) : D.tahan[i]) * udD, kuatA = UD && a ? at * udA * UD.kaliSerang(a, cx, cy) : at * udA;
      const r = kuatA / kuatD;
      if (at > 0 && a) {
        // baling-baling: lawan yang hampir kosong diterobos, lawan setara nyaris diam
        const gg = Z ? Z.deras(r, vo > vw * .5) : r <= 1 ? 0 : Math.min(1, Math.pow((r - 1) / 2.1, .8));
        M.laju[i] = gg * (vmax / vw) * D.laju[i] * D.riak[i] * (C ? C.laju(i) : Z ? Z.laju(i, a) : cuaca) * (.4 + .6 * this.supDi(a, i)) * 1.5 * km; M.penyerang[i] = a; if (Z && M.laju[i]) M.laju[i] *= Z.bersisi(i, a) ? Z.leher(i, d, nk <= 1) : 0;
      } else M.laju[i] = 0;
      // korban: hukum kuadrat, tiap pihak rugi sebanding kekuatan lawan setempat
      let sentuh = 0;
      if (at > .02 && pd > .02) {
        const seru = Math.min(1, r * 1.1) * Math.min(1, 1.6 / r); sentuh = Math.min(1, seru * 1.5);
        if (seru > .22 && this.R.f() < .02 * seru + (M.laju[i] > 4 ? .025 : 0)) this.api.push(cx, cy, seru);
        for (const b of bat) { let e = ac.get(b.u.id); if (!e) ac.set(b.u.id, e = [0, 0, 0]); const lawan = b.a ? kuatD : kuatA; const kw = b.a ? at : pd + .05; e[0] += b.w * lawan / (kw + .35); e[1] += b.w; e[2] += b.w * seru; }
      }
      M.kontak[i] += (sentuh - M.kontak[i]) * .22; if (Math.abs(sentuh - M.kontak[i]) > .02) M.tandaiY((i / g) | 0);
    }
  }
  private korban(dt: number) {
    const ac = this.acum, Z = this.laga?.S, kr = Z ? Z.korban : 1, ks = Z ? Z.semangat : 1;
    for (const u of this.U) {
      const e = ac.get(u.id); this.pw.set(u.id, this.daya(u));
      if (!e || !e[1]) { u.tempur *= .8; continue; }
      const kena = Math.min(3, e[0] / e[1]), seru = e[2] / e[1], ofs = u.keadaan === 'serang' ? .8 : .95; u.tempur += (seru - u.tempur) * .35;
      const f = kena * (.25 + .75 * seru) * dt * ofs * terlindung(u) * (this.laga ? this.laga.terbuka(u) : 1); const hl = Math.min(u.men * .3, u.men0 * .0062 * f * kr);
      u.men -= hl; u.gugur += hl; this.N[u.nat].gugur += hl; u.tank = Math.max(0, u.tank - u.tank0 * .011 * f); u.art = Math.max(0, u.art - u.art0 * .005 * f);
      u.org = Math.max(0, u.org - .125 * f * (u.sup < .3 ? 1.9 : 1) * ks); u.xp = Math.min(1, u.xp + .0035 * f); u.luka += f;
    }
    for (const s of this.serbuUdara) { s.sisa -= dt; for (const u of this.U) if (this.musuh(s.nat, u.nat) && Math.hypot(u.x - s.x, u.y - s.y) < s.r) { const k = s.rusak ?? 1; u.org = Math.max(0, u.org - .11 * dt * k); u.men -= u.men0 * .006 * dt * k; if (Z) u.parit = Math.max(0, u.parit - .5 * dt * k); } }
    this.serbuUdara = this.serbuUdara.filter(s => s.sisa > 0);
  }
  private acum = new Map<number, [number, number, number]>(); private paAcc = new Float64Array(64); private batch: { u: Korps; w: number; a: boolean }[] = []; private pw = new Map<number, number>();
  private musuhTetangga(i: number, d: number) { let b = 0, bw = 0; const c = new Map<number, number>(); for (const q of this.M.d8) { const j = i + q; if (!this.D.walk[j]) continue; const o = this.M.milik[j]; if (this.musuh(d, o) && !this.N[o].lemah && this.M.utuh[j] > .3) { const v = (c.get(o) ?? 0) + 1; c.set(o, v); if (v > bw) { bw = v; b = o; } } } return b; }
  /** suplai 0..1 negara `n` di sel penuh `i` */
  supDi(n: number, i: number) {
    const a = this.jarakSup[n]; if (!a?.length) return 1; const g = this.D.gw; const j = (((i / g) | 0) >> 1) * this.K.w + ((i % g) >> 1); let v = a[j];
    if (v > 1e8) { for (const d of [1, -1, this.K.w, -this.K.w]) v = Math.min(v, a[j + d] ?? 1e9); if (v > 1e8) return 0; }
    return Math.max(.12, Math.min(1, 1.28 - v / 46));
  }

  // ------------------------------------------------------------ formasi garis
  /** Tiap sel garis depan "memanggil" korps terdekat; korps bergeser ke titik berat panggilannya. Hasilnya barisan rata yang menebal di tempat terancam. Satu putaran .45 hari, dicicil. */
  private garisLangkah(dt: number) {
    if (this.fase === 0) { if (this.jam.garis < .45) return; this.jam.garis = 0; this.rantai = rantaiFront(this); this.fase = 1; return; }
    if (this.fase === 1) { this.labelKomponen(); this.panggil.clear(); this.siapPanggil(); this.kG = 0; this.fase = 2; return; }
    if (this.fase === 2) { const n = this.M.nFront, z = Math.min(n, this.kG + Math.max(260, Math.ceil(n * Math.max(.1, dt * 6)))); this.panggilKorps(this.kG, z); this.kG = z; if (z >= n) this.fase = 3; return; }
    this.fase = 0; this.susunGaris();
  }
  /** daratan mana yang tersambung di tangan satu koalisi (kisi 20 km); korps tidak dipanggil garis di seberang musuh atau laut */
  private labelKomponen() {
    const K = this.K, w = K.w, L = this.komp ??= new Int32Array(K.n); L.fill(-1); const kl = koalisi(this), m = this.M.milik, W = K.wakilSel; const st: number[] = []; let no = 0;
    for (let s = w; s < K.n - w; s++) {
      if (L[s] >= 0 || !K.darat[s]) continue; const k = kl[m[W[s]]]; if (k < 0) continue; let luas = 1; L[s] = no; st.push(s);
      while (st.length) { const c = st.pop()!; for (const d of [1, -1, w, -w]) { const j = c + d; if (j < w || j >= K.n - w || L[j] >= 0 || !K.darat[j] || kl[m[W[j]]] !== k) continue; L[j] = no; st.push(j); luas++; } } this.luasKomp[no++] = luas;
    }
  }
  private luasKomp: number[] = [];
  /** petak ini bagian dari daratan kawan yang cukup besar (~60.000 km2), atau punya jalan ke laut: kantong kecil di pedalaman tidak punya gudang sendiri */
  kompCukup(j: number) { const k = this.komp ? this.komp[j] : -1; return k < 0 || this.luasKomp[k] > 150 || this.kompPantai(j); }
  private kompPantai(j: number) { const w = this.K.w; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (this.K.laut[j + y * w + x]) return true; return false; }
  /** korps yang terikat daerahnya tidak dikirim ke luar jangkauannya */
  enggan(u: Korps, x: number, y: number) { const r = u.rumah; return !!r && Math.hypot(x - r[0], y - r[1]) > r[2]; }
  kompDi(x: number, y: number) { return this.komp ? this.komp[this.K.idx(x, y)] : -1; }
  private jarakBelakang(u: Korps) { return ((u.tipe === 'arm' ? 50 : 24) + (u.id % 2) * 24) * (T.skala?.belakang ?? 1); } // dua eselon
  private calon: { u: Korps; x: number; y: number; q: number; k: number }[][] = [];
  private siapPanggil() {
    this.calon = NEGARA.map(() => []);
    for (const u of this.U) {
      if (u.jalur || u.evak || (u.keadaan !== 'garis' && u.keadaan !== 'serang')) continue;
      // posisi diproyeksikan ke garis, supaya eselon belakang tidak kalah oleh korps di depannya
      const b = u.beban > 0 && !u.jaga ? (u.op ? 20 : this.jarakBelakang(u)) : 0; this.calon[u.nat].push({ u, x: u.x + u.hx * b, y: u.y + u.hy * b, q: u.tipe === 'arm' ? 1.5 : 1, k: this.kompDi(u.x, u.y) });
    }
  }
  private panggilKorps(k0: number, k1: number) {
    const { M, D } = this, g = D.gw, kum = this.panggil, Q = this.komando;
    for (let k = k0; k < k1 && k < M.nFront; k++) {
      const i = M.front[k], d = M.milik[i]; if (this.N[d].lemah > 0) continue; const cx = (i % g + .5) * 10, cy = (((i / g) | 0) + .5) * 10; let b: Korps | null = null, bd = 640 * 640; const kp = this.kompDi(cx, cy);
      for (let n = 1; n < NEGARA.length; n++) { const C = this.calon[n]; if (!C.length || !this.kawan(d, n)) continue; const jauh = n === d ? 1 : 1.35; for (const c of C) { if (kp >= 0 && c.k >= 0 && c.k !== kp) continue; if (c.u.rumah && this.enggan(c.u, cx, cy)) continue; if (Q && !Q.dipanggil(c.u, cx, cy)) continue; const dx = c.x - cx, dy = c.y - cy, q = (dx * dx + dy * dy) * jauh * c.q; if (q < bd) { bd = q; b = c.u; } } }
      if (!b) continue; const w = (1 + Math.min(2.2, M.laju[i] / 7)) / Math.sqrt(D.tahan[i]);
      let nx = 0, ny = 0; for (let q = 0; q < 8; q++) { const j = i + M.d8[q]; if (D.walk[j] && this.musuh(d, M.milik[j])) { const e = M.d8[q]; const ddx = ((j % g) - (i % g)); nx += ddx; ny += (e - ddx) / g; } }
      let a = kum.get(b.id); if (!a) kum.set(b.id, a = [0, 0, 0, 0, 0]); a[0] += cx * w; a[1] += cy * w; a[2] += w; a[3] += nx; a[4] += ny;
    }
  }
  private susunGaris() {
    const kum = this.panggil; const kand = this.U.filter(u => (u.keadaan === 'garis' || u.keadaan === 'serang') && !u.evak);
    for (const u of this.U) if (u.keadaan === 'mundur') this.arahMundur(u, false);
    let maks: Korps | null = null; const sepi: Korps[] = [];
    for (const u of kand) {
      const a = kum.get(u.id); u.beban = a ? a[2] : 0; if (u.keadaan !== 'garis' || u.jaga || u.jalur) continue; if (u.op || u.tugas) continue; if (terapkan(this, u)) continue;
      if (!a) { if (this.N[u.nat].ikut) { if (u.rumah && this.enggan(u, u.x, u.y)) { if (this.dipegang(u)) u.rumah = [Math.round(u.x), Math.round(u.y), Math.max(450, u.rumah[2])]; /* pemain yang membawanya ke sini: di sinilah tugasnya sekarang */ else this.pulangRumah(u); } else sepi.push(u); } continue; }
      const L = Math.hypot(a[3], a[4]) || 1, hx = a[3] / L, hy = a[4] / L; let gx = a[0] / a[2], gy = a[1] / a[2]; const gs = geserSayap(u); gx -= hy * gs; gy += hx * gs;
      // titik garis terdekat ke titik berat, lalu mundur ke dalam wilayah sendiri
      const s = this.titikBelakang(gx, gy, hx, hy, this.jarakBelakang(u), u.nat); gx = s[0]; gy = s[1]; this.tuju(u, gx, gy);
      if (L > .5) { u.hx += (hx - u.hx) * .5; u.hy += (hy - u.hy) * .5; const q = Math.hypot(u.hx, u.hy) || 1; u.hx /= q; u.hy /= q; }
      if (!maks || u.beban > maks.beban) maks = u;
    }
    // cadangan dan korps yang menganggur dikirim ke sektor paling tipis
    if (kum.size) {
      const ramai = kand.filter(u => u.beban > 0 && u.keadaan === 'garis').sort((a, b) => b.beban / this.daya(b) - a.beban / this.daya(a));
      let k = 0;
      for (const u of sepi) { if (this.antreJalan <= 0) break; if (this.hari - u.lepas < 2) continue; const t = ramai.filter(r => this.kawan(r.nat, u.nat) && !(u.rumah && this.enggan(u, r.x, r.y)) && (!this.komando || this.komando.boleh(u, r.x, r.y)) && (r.nat === u.nat || this.R.f() < .4)).sort((a, b) => (Math.hypot(a.x - u.x, a.y - u.y) - 220 * Math.min(9, a.beban)) - (Math.hypot(b.x - u.x, b.y - u.y) - 220 * Math.min(9, b.beban)))[k % 3]; if (!t) continue; k++; const w = u.id * 2.4; this.kirim(u, t.tx + Math.cos(w) * 22, t.ty + Math.sin(w) * 22, this.bolehBerlayar(u), 20000); }
      // penyeimbangan antar-front: hanya bila timpang jelas, dengan jeda supaya tidak bolak-balik
      if (ramai.length > 6 && this.R.f() < .5) {
        const t = ramai[0], s = ramai.filter(r => r.nat === t.nat && !r.op && !r.jaga && this.hari - r.lepas > 9 && r.tempur < .1 && !(r.rumah && this.enggan(r, t.x, t.y)) && (!this.komando || this.komando.boleh(r, t.x, t.y))).pop();
        if (s && t.beban > 9 && t.beban > s.beban * 3.4) this.kirim(s, t.tx, t.ty, this.bolehBerlayar(s), 20000);
      }
    }
    this.renggangkan();
  }
  /** Tetapkan titik formasi. Lompatan jauh diberi jeda sehari, dan jalan yang memotong tanah orang diganti rute memutar. */
  tuju(u: Korps, x: number, y: number) {
    const lompat = Math.hypot(x - u.tx, y - u.ty); if (lompat > 34) { if (this.hari - (u.ganti ?? -9) < 1 && this.own(u.tx, u.ty, u.nat)) return; u.ganti = this.hari; }
    if (Math.hypot(x - u.x, y - u.y) > 26 && !this.lurusAman(u, x, y)) { if (this.hari - u.lepas > 1 && this.kirim(u, x, y, false)) return; if (this.own(u.tx, u.ty, u.nat) && this.lurusAman(u, u.tx, u.ty)) return; u.tx = u.x; u.ty = u.y; return; }
    // titik formasi meluncur, tidak melompat, supaya korps tidak bolak-balik mengejarnya
    const mx = u.tx + (x - u.tx) * .4, my = u.ty + (y - u.ty) * .4; if (lompat < 120 && this.own(mx, my, u.nat) && this.lurusAman(u, mx, my)) { u.tx = mx; u.ty = my; } else { u.tx = x; u.ty = y; }
  }
  /** menuju daerah tugasnya; bila pusatnya di tangan lawan, menuju tanah kawan terdekat darinya */
  private pulangRumah(u: Korps) {
    const r = u.rumah!; if (this.hari < 1.5 || (u.buntu ?? 0) > this.hari || this.antreJalan <= 0) return; let [x, y] = r; if (!this.own(x, y, u.nat)) { const s = this.selKawan(x, y, u.nat, Math.ceil(r[2] / 10)); if (s < 0) { u.buntu = this.hari + 6; return; } x = (s % this.D.gw + .5) * 10; y = (((s / this.D.gw) | 0) + .5) * 10; }
    if (Math.hypot(x - u.x, y - u.y) > 40 && !this.kirim(u, x, y, false)) u.buntu = this.hari + 6;
  }
  own(x: number, y: number, nat: number) { const s = this.sel(x, y); return this.D.walk[s] === 1 && this.kawan(nat, this.M.milik[s]); }
  /** Titik tujuan korps kawan saling menjauh sampai ~26 km, jadi barisan terbaca satu per satu dan tidak menumpuk di satu titik. */
  private renggangkan() {
    const R = 27 * (T.skala?.rapat ?? 1), uu = this.U.filter(u => u.keadaan !== 'laut' && !u.jalur && !u.evak); const e = new Map<number, Korps[]>(); const kunci = (x: number, y: number) => ((y / R) | 0) * 1024 + ((x / R) | 0);
    for (let it = 0; it < 4; it++) {
      e.clear(); for (const u of uu) { const k = kunci(u.tx, u.ty); const b = e.get(k); if (b) b.push(u); else e.set(k, [u]); }
      for (const u of uu) {
        if (u.keadaan === 'serang' || u.jaga) continue; let px = 0, py = 0; const k = kunci(u.tx, u.ty);
        for (const d of [0, 1, -1, 1024, -1024, 1025, 1023, -1023, -1025]) { const b = e.get(k + d); if (!b) continue; for (const v of b) { if (v === u || !this.kawan(u.nat, v.nat)) continue; let dx = u.tx - v.tx, dy = u.ty - v.ty, q = Math.hypot(dx, dy); if (q >= R) continue; if (q < 1) { dx = u.x - v.x; dy = u.y - v.y; q = Math.hypot(dx, dy); if (q < 1) { dx = Math.cos(u.id * 2.4); dy = Math.sin(u.id * 2.4); q = 1; } const t = q; dx /= t; dy /= t; q = 0; } else { dx /= q; dy /= q; } const f = (R - q) * .5; px += dx * f; py += dy * f; } }
        const L = Math.hypot(px, py); if (L < .5) continue; const m = Math.min(1, 16 / L); px *= m; py *= m;
        if (this.own(u.tx + px, u.ty + py, u.nat)) { u.tx += px; u.ty += py; } else { const h = px * u.hy - py * u.hx, sx = u.hy * h, sy = -u.hx * h; if (this.own(u.tx + sx, u.ty + sy, u.nat)) { u.tx += sx; u.ty += sy; } } // geser menyusur garis bila tegak lurusnya bukan tanah kawan
      }
    }
  }
  /** Mundur menyusuri jalur suplai ke belakang. Tujuan dipegang sampai jatuh atau terlalu dekat garis, tidak dipilih ulang terus-menerus. */
  private arahMundur(u: Korps, baru: boolean) {
    const dekat = (x: number, y: number, r: number) => { const M = this.M, g = this.D.gw, s = this.sel(x, y), q = Math.ceil(r / 10); for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const j = s + b * g + a; if (j > 0 && j < this.D.n && M.diFront[j] >= 0) return true; } return false; };
    // berhenti di luar jangkauan tembak (88 km), kalau tidak ia dihajar terus dan tak pernah pulih
    if (!baru && this.own(u.tx, u.ty, u.nat) && (this.hari - (u.ganti ?? -9) < 2 || !dekat(u.tx, u.ty, 75))) return; u.ganti = this.hari;
    const a = this.jarakSup[u.nat], K = this.K, w = K.w; let j = K.idx(u.x, u.y);
    if (a?.length && a[j] < 1e8) { let k = 0; for (; k < 14; k++) { let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if (a[j + d] < a[b]) b = j + d; if (b === j) break; j = b; if (k > 3 && !dekat((j % w + .5) * 20, (((j / w) | 0) + .5) * 20, 98)) break; } const x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20; if (k > 1 && this.own(x, y, u.nat)) { u.tx = x; u.ty = y; return; } }
    const s = this.titikBelakang(u.x - u.hx * 85, u.y - u.hy * 85, u.hx, u.hy, 10, u.nat); u.tx = s[0]; u.ty = s[1];
  }
  titikBelakang(x: number, y: number, hx: number, hy: number, jauh: number, nat: number): [number, number] {
    // maju/mundur sepanjang arah hadap sampai bertemu tepi wilayah kawan
    let px = x, py = y; const own = (a: number, b: number) => { const s = this.sel(a, b); return this.D.walk[s] === 1 && this.kawan(nat, this.M.milik[s]); };
    if (own(px, py)) for (let k = 0; k < 14 && own(px + hx * 8, py + hy * 8); k++) { px += hx * 8; py += hy * 8; }
    else for (let k = 0; k < 24 && !own(px, py); k++) { px -= hx * 8; py -= hy * 8; }
    for (let b = jauh; b > 6; b -= 7) if (own(px - hx * b, py - hy * b)) return [px - hx * b, py - hy * b];
    const s = this.selKawan(px, py, nat, 12); return s >= 0 ? [(s % this.D.gw + .5) * 10, (((s / this.D.gw) | 0) + .5) * 10] : [x, y];
  }
  /** NPC dan pengaturan otomatis tidak mengirim konvoi bila armada lawan jauh lebih kuat */
  private beraniLaut(nat: number) { return this.armadaMusuh(nat) <= 1.6 * this.armada(nat); }
  /** Korps pemain tidak dikirim menyeberang laut tanpa perintah, kecuali cadangan yang masih di tanah airnya: yang itu memang berangkat sendiri ke garis. */
  private bolehBerlayar(u: Korps) { return this.beraniLaut(u.nat) && !(this.siasat && this.dipegang(u) && (this.patuh || this.M.inti[this.sel(u.x, u.y)] !== u.nat)); }
  kirim(u: Korps, x: number, y: number, laut = true, sabar = 60000) {
    if (this.laga) laut = false; if (this.antreJalan <= 0) return false;
    // di pantai pulau, tujuan yang jatuh di air digeser ke darat kawan terdekat; rutenya kalau tidak berakhir di laut
    if (this.pulau) { const c = this.sel(x, y); if (!this.D.walk[c] && this.D.jenis[c] === 0) { const s = this.selKawan(x, y, u.nat, 6); if (s < 0) return false; x = (s % this.D.gw + .5) * 10; y = (((s / this.D.gw) | 0) + .5) * 10; } }
    const d = Math.hypot(u.x - x, u.y - y); u.lepas = this.hari;
    if (d < 90 && this.lurusAman(u, x, y)) { u.tx = x; u.ty = y; return true; }
    if (this.pulau && !this.komp) this.labelKomponen(); const a = this.kompDi(u.x, u.y), b = this.kompDi(x, y), sedaratan = (a < 0 || b < 0 || a === b) && !(this.pulau && this.diLaut(u)); if (!laut && !sedaratan) return false;
    // rute laut yang gagal adalah pencarian termahal: paling banyak satu per langkah, dan yang buntu tidak dicoba lagi selama dua pekan
    const lewat = laut && (!sedaratan || this.beraniLaut(u.nat)), otomatis = sabar < 60000; if (otomatis && lewat && (this.antreLaut <= 0 || (u.buntu ?? 0) > this.hari)) return false;
    this.antreJalan--; if (lewat) this.antreLaut--; const { milik } = this.M, D = this.D, g = D.gw;
    // kotak 20 km dilewati hanya bila keempat selnya bebas dari tanah netral, supaya barisan tidak menyerempet negara orang
    let ketat = !!this.laga; const boleh = (s: number) => { if (!this.kawan(u.nat, milik[s])) return false; const o = s - (s % g & 1) - (((s / g) | 0) & 1) * g; for (const d of [0, 1, g, g + 1]) { const j = o + d; if (D.walk[j] && !this.kawan(u.nat, milik[j]) && (ketat || !this.musuh(u.nat, milik[j]))) return false; } return true; };
    let r = this.K.cari(u.x, u.y, x, y, boleh, lewat, sabar); if (!r && ketat) { ketat = false; r = this.K.cari(u.x, u.y, x, y, boleh, lewat, sabar); } // di kota jalan yang menyerempet garis lawan membuat barisan berhenti terus: dipakai hanya bila tidak ada yang lain
    if (!r) { if (otomatis && lewat) u.buntu = this.hari + 15; return false; }
    u.jalur = r.p; u.jl = 0; u.keadaan = u.keadaan === 'serang' ? 'serang' : 'jalan'; u.tx = x; u.ty = y; return true;
  }
  /** garis lurus ke titik itu seluruhnya di darat kawan */
  private lurusAman(u: Korps, x: number, y: number) { const n = Math.ceil(Math.hypot(x - u.x, y - u.y) / 9); for (let i = 1; i <= n; i++) if (!this.own(u.x + (x - u.x) * i / n, u.y + (y - u.y) * i / n, u.nat)) return false; return true; }

  // ------------------------------------------------------------ operasi
  titikDi(o: Operasi, s: number): [number, number, number, number] {
    let d = Math.max(0, Math.min(o.len, s)); const p = o.p;
    for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1e-6; if (d <= L || i === p.length - 1) { const t = Math.min(1, d / L), dx = (p[i][0] - p[i - 1][0]) / L, dy = (p[i][1] - p[i - 1][1]) / L; return [p[i - 1][0] + dx * L * t, p[i - 1][1] + dy * L * t, dx, dy]; } d -= L; }
    return [p[0][0], p[0][1], 1, 0];
  }
  private majuOperasi(o: Operasi, dt: number) {
    const uu: Korps[] = []; for (const i of o.unit) { const u = this.uMap.get(i); if (u && u.op === o.id) uu.push(u); }
    if (uu.length !== o.unit.length) o.unit = uu.map(u => u.id);
    if (!uu.length) { this.O = this.O.filter(q => q !== o); return; }
    if (o.jenis === 'tahan') {
      uu.forEach((u, i) => { const [x, y] = this.titikDi(o, o.len * (i + .5) / uu.length); if (!u.jaga) u.jaga = [x, y]; }); return;
    }
    // ujung tombak: titik terjauh jalur yang sudah dikuasai secara bersambung
    let s = o.maju; const tepi = (d: number) => { const [x, y] = this.titikDi(o, d), c = this.sel(x, y); return this.kawan(o.nat, this.M.milik[c]) && this.D.walk[c] === 1; };
    // teluk sempit yang kedua tepinya sudah satu daratan kawan tidak menghentikan ujung tombak
    const lompat = (d: number) => { for (let e = d + 12; e <= Math.min(o.len, d + 48); e += 6) { const [a, b] = this.titikDi(o, e); if (!this.D.walk[this.sel(a, b)]) continue; if (!tepi(e)) return 0; const [p, q] = this.titikDi(o, d), k = this.kompDi(a, b); return k >= 0 && k === this.kompDi(p, q) ? e : 0; } return 0; };
    while (s > 0 && !tepi(s)) s -= 6; for (;;) { while (s < o.len && tepi(s + 6)) s += 6; if (s >= o.len) break; const [a, b] = this.titikDi(o, s + 6); if (this.D.walk[this.sel(a, b)]) break; const e = lompat(s); if (!e) break; s = e; } s = Math.max(0, s);
    // `diam` hanya nol lagi bila ujungnya benar-benar melewati titik terjauh; jeda istirahat dihitung terpisah
    if (s > (o.puncak ?? 0) + 8) { if (o.dikabari && s > (o.puncak ?? 0) + 40) o.dikabari = false; o.puncak = s; o.diam = 0; if (o.status !== 'laut') o.status = 'maju'; if (this.hari - o.lahir > .8) o.sudahMaju = true; } else o.diam += dt;
    o.maju = s; const [x, y, dx, dy] = this.titikDi(o, s); o.ux = x; o.uy = y;
    // arah halus: lihat ~70 km ke depan
    const [ax, ay] = this.titikDi(o, Math.min(o.len, s + 70)); let hx = ax - x, hy = ay - y; const hl = Math.hypot(hx, hy); if (hl > 8) { hx /= hl; hy /= hl; } else { hx = dx; hy = dy; } o.dx = hx; o.dy = hy;
    // tuntas berarti titik tujuannya sendiri dikuasai, bukan berhenti di gerbang kotanya
    const uj = o.p[o.p.length - 1], us = this.sel(uj[0], uj[1]); if (s >= o.len - 9 && (o.diam > 8 || !this.musuh(o.nat, this.M.milik[us])) || o.diam > 3 && o.jenis !== 'darat' && this.kawan(o.nat, this.M.milik[us])) { if (!this.belumTuntas(o, us)) { this.kej.push({ t: 'selesai', op: o.id, nat: o.nat, kota: o.kota, rebut: this.kotaKawan(o) }); this.batalkan(o.id); return; } }
    // invasi: titik berikut di jalur adalah laut
    const cd = this.sel(x + dx * 14, y + dy * 14);
    if (o.jenis === 'darat' || (!this.D.walk[cd] && this.D.jenis[cd] === 0 && this.adaLaut(o, s))) { this.menyeberang(o, uu, s); return; }
    const rata = uu.reduce((a, u) => a + u.org, 0) / uu.length;
    if (o.status !== 'mandek' && (rata < .3 || o.diam - (o.jeda ?? 0) > 9)) { o.status = 'mandek'; o.jeda = o.diam; if (o.diam > 9 && !o.dikabari) { o.dikabari = true; if (!o.wakil) this.kej.push({ t: 'mandek', op: o.id, nat: o.nat }); } }
    else if (o.status === 'mandek' && rata > .62 && o.diam - (o.jeda ?? 0) > 2) { o.status = 'maju'; o.jeda = o.diam; }
    const dp = this.titikDi(o, Math.min(o.len, s + 16)), op = this.milikDi(dp[0], dp[1]);
    if (o.diam > 4 && this.D.walk[this.sel(dp[0], dp[1])] && !this.musuh(o.nat, op) && !this.kawan(o.nat, op)) { this.batalkan(o.id); return; } // terhalang negara netral
    if (o.diam > 20 && (!this.N[o.nat].pemain || o.wakil)) { this.batalkan(o.id); return; }
    // formasi baji: lapis baja di ujung, infanteri melebar di belakang
    const arm = uu.filter(u => u.tipe === 'arm'), inf = uu.filter(u => u.tipe === 'inf'); const px = -hy, py = hx; const sela = 34;
    const tempat = (u: Korps, i: number, n: number, mundur: number) => {
      if (u.keadaan === 'mundur' || u.jalur) return; const kol = Math.max(1, Math.min(n, 5)), brs = Math.floor(i / kol), c = i % kol, off = (c - (Math.min(kol, n - brs * kol) - 1) / 2) * sela, b = mundur + brs * 34 + Math.abs(off) * .42;
      const [bx, by, tdx, tdy] = this.titikDi(o, s - b + (s < b ? 0 : 0)); let gx = bx + (s < b ? -hx * (b - s) : 0) + -tdy * off, gy = by + (s < b ? -hy * (b - s) : 0) + tdx * off;
      const q = this.sel(gx, gy); if (!this.D.walk[q] || !this.kawan(u.nat, this.M.milik[q])) { const t = this.titikBelakang(x - px * 0, y - py * 0, hx, hy, 22 + brs * 14, u.nat); gx = t[0] + px * off * .4; gy = t[1] + py * off * .4; const z = this.selKawan(gx, gy, u.nat, 5); if (z >= 0) { gx = (z % this.D.gw + .5) * 10; gy = (((z / this.D.gw) | 0) + .5) * 10; } }
      u.tx = gx; u.ty = gy; const far = Math.hypot(gx - u.x, gy - u.y);
      if (far > 130 && !u.jalur) this.kirim(u, gx, gy, false);
      u.keadaan = u.jalur ? 'jalan' : o.status === 'mandek' ? 'garis' : 'serang'; const k = Math.min(1, dt * 3 + .02); u.hx += (hx - u.hx) * k; u.hy += (hy - u.hy) * k; const L = Math.hypot(u.hx, u.hy) || 1; u.hx /= L; u.hy /= L;
    };
    arm.forEach((u, i) => tempat(u, i, arm.length, 20)); inf.forEach((u, i) => tempat(u, i, inf.length, arm.length ? 46 : 22)); o.lebar = Math.min(5, Math.max(arm.length, inf.length)) * sela;
  }
  private kotaOp(o: Operasi) { return o.kota ? this.D.kota.find(k => k.n === o.kota) : undefined; }
  private kotaKawan(o: Operasi) { const k = this.kotaOp(o); return !k || this.kawan(o.nat, this.M.milik[k.s]); }
  /** Serangan pemain tidak dianggap selesai di gerbang kota: sel tujuannya harus jatuh, lalu jalurnya disambung sampai ke kota yang disebut di panahnya. */
  private belumTuntas(o: Operasi, us: number): boolean {
    if (!this.N[o.nat].pemain || o.wakil) return false; if (this.musuh(o.nat, this.M.milik[us])) return true; if (o.sambung || this.kotaKawan(o)) return false;
    const k = this.kotaOp(o)!, a = o.p[o.p.length - 1], L = Math.hypot(k.x - a[0], k.y - a[1]); if (L > 60) return false; for (let q = 0; q <= L; q += 5) if (!this.D.walk[this.sel(a[0] + (k.x - a[0]) * q / L, a[1] + (k.y - a[1]) * q / L)]) return false;
    o.p.push([k.x, k.y]); o.len += L; o.diam = 0; o.jeda = 0; o.sambung = true; return true;
  }
  /** Air di depan harus diseberangi kapal: lautnya lebar, atau sempit tetapi kedua tepinya tidak tersambung lewat darat (Dover, Messina). */
  private adaLaut(o: Operasi, s: number) {
    let a = 0; for (let d = s; d < Math.min(o.len, s + 60); d += 10) { const [x, y] = this.titikDi(o, d); if (!this.D.walk[this.sel(x, y)]) a++; } if (a >= 4) return true;
    if (o.cekAir && Math.abs(o.cekAir[0] - s) < 4) return o.cekAir[1]; const [x, y] = this.titikDi(o, s); let ada = false;
    for (let e = s + 6; e <= Math.min(o.len, s + 66); e += 6) { const [p, q] = this.titikDi(o, e); if (e > s + 14 && this.D.walk[this.sel(p, q)]) { ada = !this.susurDarat(this.sel(x, y), this.sel(p, q)); break; } }
    o.cekAir = [s, ada]; return ada;
  }
  /** Jalan darat terpendek antara dua sel, siapa pun pemiliknya; null bila memutarnya lebih dari `maks` sel. */
  susurDarat(a: number, b: number, maks = 24): number[] | null {
    const { D, M } = this, dari = new Map<number, number>([[a, -1]]); let kini = [a];
    for (let k = 0; k <= maks && kini.length; k++) {
      const lanjut: number[] = []; for (const c of kini) { if (c === b) { const p: number[] = []; for (let q = b; q >= 0; q = dari.get(q)!) p.push(q); return p.reverse(); } for (let q = 0; q < 4; q++) { const j = c + M.d8[q]; if (j < 0 || j >= D.n || !D.walk[j] || dari.has(j)) continue; dari.set(j, c); lanjut.push(j); } }
      kini = lanjut;
    }
    return null;
  }
  private menyeberang(o: Operasi, uu: Korps[], s: number) {
    if (o.jenis !== 'darat') { o.jenis = 'darat'; o.lahir = this.hari; } o.status = 'laut';
    if (!o.tiba.length && this.hari - o.lahir > 45) { this.batalkan(o.id); return; }
    // titik pendaratan: sel darat pertama setelah laut
    let e = s + 14; if (o.hulu) e = Math.max(e, o.len - (this.pulau ? 40 : 12)); /* di kepulauan turun sebelum kotanya: penjaganya sempat bertempur */ while (e < o.len && !this.D.walk[this.sel(...(this.titikDi(o, e).slice(0, 2) as [number, number]))]) e += 6;
    const [lx, ly, dx, dy] = this.titikDi(o, Math.min(o.len, e)); let darat = false;
    uu.forEach((u, i) => {
      if (o.tiba.includes(u.id)) { u.keadaan = 'serang'; return; }
      if (u.keadaan === 'mundur') u.keadaan = 'serang';
      const off = (i - (uu.length - 1) / 2) * 16, ex = lx - dy * off, ey = ly + dx * off;
      if (u.keadaan !== 'laut') {
        if (Math.hypot(u.x - o.ux, u.y - o.uy) > (this.hari - o.lahir > 10 ? 190 : 90)) { if (!u.jalur) { if (!this.kirim(u, o.ux, o.uy, false)) { u.tx = o.ux; u.ty = o.uy; } } return; }
        const p: [number, number][] = []; for (let d = s; d < e - 12; d += 30) { const [a, b] = this.titikDi(o, d); p.push([a - dy * off * Math.min(1, (d - s) / 80), b + dx * off * Math.min(1, (d - s) / 80)]); }
        p.push([ex - dx * 9, ey - dy * 9]); u.jalur = p; u.jl = 0; u.keadaan = 'laut'; u.keLaut = true;
      } else if (!u.jalur) {
        // mendarat: benih pijakan di sel pantai terdekat, sisanya merambat seperti biasa
        const g = this.D.gw; let best = -1, bd = 1e9; const c = this.sel(ex, ey);
        for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const j = c + yy * g + xx; if (this.D.walk[j] && (this.D.pantai[j] || o.hulu)) { const q = xx * xx + yy * yy; if (q < bd) { bd = q; best = j; } } }
        if (best < 0) return; const own = this.M.milik[best];
        if (this.musuh(own, u.nat)) {
          let pd = 0; for (const v of this.U) if (this.kawan(v.nat, own) && Math.hypot(v.x - ex, v.y - ey) < 85) pd += this.daya(v) * (1 + .5 * v.parit);
          const P = this.pulau?.A.darat, kr = P?.korban ?? 1; if (this.pulau) pd *= this.pulau.kaliPantai(u.nat, ex, ey);
          u.org -= (.02 + .05 * pd) * kr; u.men -= u.men0 * (.006 + .012 * pd) * kr; if (u.org < .12 || pd > (P?.gagal ?? 2.6)) { if (P?.pulang && u.men > u.men0 * .2) { this.kej.push({ t: 'gagalDarat', nama: u.nama, nat: u.nat, x: ex, y: ey }); u.org = Math.max(.15, u.org); this.lepasOp(u); } else this.musnah(u, 'hancur'); return; }
          this.M.pindah(best, this.penerima(best, u.nat), this.hari, .35); for (const q of this.M.d8) { const j = best + q; if (this.D.walk[j] && this.musuh(this.M.milik[j], u.nat)) this.M.utuh[j] = Math.min(this.M.utuh[j], .3); }
        } else if (!this.kawan(own, u.nat)) { this.musnah(u, 'hancur'); return; }
        u.x = (best % g + .5) * 10; u.y = (((best / g) | 0) + .5) * 10; u.keadaan = 'serang'; u.keLaut = false; u.sup = Math.max(u.sup, .8); u.tx = u.x; u.ty = u.y; u.pijak = [u.x, u.y, this.hari]; if (this.siasat && (u.rumah ? this.enggan(u, u.x, u.y) : this.dipegang(u))) u.rumah = [Math.round(u.x), Math.round(u.y), 450]; o.tiba.push(u.id); o.sampai ??= this.hari; if (o.tiba.length === 1) darat = true; this.tT = 9; // daftar tempur lama belum mengenal korps ini: tanpa putaran baru pijakannya dianggap kosong
      }
    });
    if (darat) { this.kej.push({ t: 'mendarat', x: lx, y: ly, nat: o.nat }); }
    // tunggu yang masih berbaris ke pelabuhan, tetapi jangan biarkan pijakan menganggur lama
    if (o.tiba.length && (this.hari - o.lahir > 40 || !uu.some(u => u.keadaan === 'laut') && (uu.every(u => o.tiba.includes(u.id)) || this.hari - (o.sampai ?? 0) > 6))) {
      for (const u of uu) if (!o.tiba.includes(u.id) && u.keadaan !== 'laut') this.lepasOp(u);
      const sisa = o.len - e, akhir = o.p[o.p.length - 1], gigih = (!!this.siasat || this.N[o.nat].pemain) && sisa > 4 && this.musuh(o.nat, this.milikDi(akhir[0], akhir[1])); if (sisa < 25 && !gigih) { this.kej.push({ t: 'selesai', op: o.id, nat: o.nat, kota: o.kota, rebut: this.kotaKawan(o), darat: true }); for (const u of uu) this.lepasOp(u); this.O = this.O.filter(q => q !== o); return; }
      const np: [number, number][] = [[lx, ly]]; const rapat = this.siasat ? 8 : 25; /* di kepulauan jalur ke pedalaman tidak boleh memotong teluk */ for (let d = e + rapat * .8; d < o.len; d += rapat) { const [a, b] = this.titikDi(o, d); np.push([a, b]); } const z = o.p[o.p.length - 1]; np.push([z[0], z[1]]);
      o.p = np; o.len = sisa; o.maju = 0; o.puncak = 0; o.jeda = 0; o.jenis = 'serang'; o.status = 'maju'; o.diam = 0; o.lahir = this.hari;
    }
  }

  // ------------------------------------------------------------ gerak korps
  private gerak(u: Korps, dt: number) {
    const D = this.D; const c = this.sel(u.x, u.y), air = !D.walk[c] && D.jenis[c] === 0;
    if (u.jalur) {
      const t = u.jalur[u.jl]; const kj = T.skala?.jalan ?? 1, kl = T.skala?.kapal ?? 1, rel = !this.laga && u.keadaan !== 'laut' && D.rel[c] > 30 && this.M.diFront[c] < 0 && u.tempur < .1;
      const v = u.keadaan === 'laut' || !D.walk[c] ? 230 * kl : rel || u.evak ? 190 * (T.skala?.kereta ?? 1) : LAJU_JALAN[u.tipe] * (.45 + .55 * D.laju[c]) * kj;
      const dx = t[0] - u.x, dy = t[1] - u.y, d = Math.hypot(dx, dy), m = v * dt;
      if (d > 1) { const k = Math.min(1, dt * 5); u.hx += (dx / d - u.hx) * k; u.hy += (dy / d - u.hy) * k; }
      if (d <= m) { u.x = t[0]; u.y = t[1]; if (kl > 1) this.lanjutLayar(u, m - d); if (++u.jl >= u.jalur.length) { u.jalur = null; if (u.keadaan === 'jalan') u.keadaan = u.op ? 'serang' : 'garis'; if (u.keadaan === 'laut' && !u.op || u.evak) this.darat(u); } } else { u.x += dx / d * m; u.y += dy / d * m; }
      u.parit = 0;
      if (u.keadaan === 'laut' || air) { // semua yang berada di atas air diburu armada musuh, bukan hanya konvoi invasi
        const b = (this.pulau ? this.pulau.bahayaLaut(u.nat, u.x, u.y) : Math.max(0, this.armadaMusuh(u.nat) / (this.armada(u.nat) + .3) - .75)) * dt * (kl > 1 ? kl * T.skala!.m / 1000 : 1) * (u.evak ? .5 : 1); if (b > 0) { const h = u.men * Math.min(.5, .1 * b); u.men -= h; u.gugur += h; this.N[u.nat].gugur += h; u.org = Math.max(0, u.org - .09 * b); if (u.men < u.men0 * .2) this.musnah(u, 'hancur'); }
        return;
      }
      if (!u.evak && this.D.walk[c] && this.musuh(this.M.milik[c], u.nat) && !this.menyerempet(u)) { u.jalur = null; if (u.keadaan === 'jalan') u.keadaan = u.op ? 'serang' : 'garis'; }
      this.pulih(u, dt, true); return;
    }
    if (this.laga && u.op && u.jaga && (u.keadaan === 'jalan' || u.keadaan === 'serang')) u.keadaan = 'garis'; // garis pertahanan juga operasi, tetapi yang sudah sampai di tempatnya menahan, bukan mendesak
    if (u.keadaan === 'jalan' && !u.op) u.keadaan = 'garis'; // tanpa rute dan tanpa operasi tidak ada yang akan memanggilnya lagi
    if (air && u.keadaan !== 'laut' && this.pulau) { this.cabutOp(u); if (!(u.jaga && (u.buntu ?? 0) <= this.hari && this.antreJalan > 0 && this.kirim(u, u.jaga[0], u.jaga[1], true, 2e5))) this.pulangLaut(u); return; } // perintahnya berganti di tengah laut: kapalnya berbelok, tidak ada yang berenang
    if (air && u.keadaan !== 'laut') { const s = this.selKawan(u.x, u.y, u.nat, 24); if (s >= 0) { if (u.jaga && !this.own(u.jaga[0], u.jaga[1], u.nat)) u.jaga = null; u.tx = (s % D.gw + .5) * 10; u.ty = (((s / D.gw) | 0) + .5) * 10; } }
    if (u.jaga && u.keadaan === 'garis') {
      const [jx, jy] = u.jaga; let buntu = false; // di peta kepulauan tempat jaga bisa tidak terjangkau: jangan mencari rute yang sama tiap langkah
      if (Math.hypot(jx - u.x, jy - u.y) > 110) { if (this.siasat && (u.buntu ?? 0) > this.hari) buntu = true; else { this.kirim(u, jx, jy); if (u.jalur) return; if (this.siasat && this.antreJalan > 0) { buntu = true; u.buntu = this.hari + 4; } } }
      const s = this.sel(jx, jy); if (buntu) { u.tx = u.x; u.ty = u.y; if (!this.dipegang(u)) { u.jaga = null; u.tugas = undefined; } } else if (this.kawan(this.M.milik[s], u.nat)) { u.tx = jx; u.ty = jy; } else { u.jaga = null; if (u.op) this.lepasOp(u); }
    }
    // terdorong: tanah di bawah kaki jatuh ke musuh
    if (D.walk[c] && !this.kawan(this.M.milik[c], u.nat) && !this.musuh(this.M.milik[c], u.nat)) { // tertinggal di negara netral: pulang tanpa dihukum
      const s = this.selKawan(u.x, u.y, u.nat, 60); if (s >= 0) { u.tx = (s % D.gw + .5) * 10; u.ty = (((s / D.gw) | 0) + .5) * 10; } else if (this.antreEvak.length < 40 && !this.antreEvak.includes(u)) this.antreEvak.push(u);
    } else if (D.walk[c] && this.musuh(this.M.milik[c], u.nat)) {
      u.rebutan += dt; const s = this.selKawan(u.x, u.y, u.nat, 12); u.org = Math.max(0, u.org - .06 * dt);
      if (this.siasat && u.sup > .3 && (s < 0 || u.rebutan > 5 || u.rebutan > 1 && this.seberang(u, s))) { // masih bersuplai: naik kapal lagi atau diungsikan, bukan ditawan oleh pantai yang kosong
        if (s >= 0 && this.seberang(u, s) && this.dekatLaut(c)) { u.rebutan = 0; this.lepasOp(u); this.pulangLaut(u); return; }
        if (!this.lawanDekat(u, 100)) { u.rebutan = 4; if (this.antreEvak.length < 40 && !this.antreEvak.includes(u)) this.antreEvak.push(u); return; }
      }
      if (s < 0 || u.rebutan > 5) { this.musnah(u, 'tawan'); return; }
      u.tx = (s % D.gw + .5) * 10; u.ty = (((s / D.gw) | 0) + .5) * 10;
    } else u.rebutan = Math.max(0, u.rebutan - dt);
    if (u.keadaan !== 'mundur' && u.org < .1 && u.tempur > .06) {
      u.keadaan = 'mundur'; u.jaga = null; u.parit = 0; this.lepasOp(u); u.keadaan = 'mundur'; this.arahMundur(u, true);
    } else if (u.keadaan === 'mundur' && u.org > .45) u.keadaan = 'garis';
    const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy);
    if (d > .4) {
      const kj = T.skala?.jalan ?? 1, v = LAJU_JALAN[u.tipe] * (.4 + .6 * D.laju[c]) * (u.rebutan > 0 ? 1.7 : u.keadaan === 'mundur' ? 1.75 : 1) * (.55 + .45 * u.sup) * kj;
      const m = Math.min(d * (1 - Math.exp(-dt * 2.6)), v * dt); const nx = u.x + dx / d * m, ny = u.y + dy / d * m;
      // hanya melangkah di tanah kawan; bila terhalang, menyusur sisinya. Yang berdiri di tanah orang boleh bebas mencari jalan keluar.
      const bebas = !D.walk[c] || !this.kawan(this.M.milik[c], u.nat), ok = (a: number, b: number) => { const s = this.sel(a, b); return s === c || D.walk[s] === 1 && (bebas || this.kawan(this.M.milik[s], u.nat)); };
      if (ok(nx, ny) || !D.walk[c]) { u.x = nx; u.y = ny; } else if (ok(nx, u.y)) u.x = nx; else if (ok(u.x, ny)) u.y = ny;
      if (m / dt > 9) u.parit = Math.max(0, u.parit - dt * .5);
    }
    if (d < 14) u.parit = Math.min(1, u.parit + dt * (u.jaga ? .16 : .07));
    this.pulih(u, dt, false);
  }
  /** Kapal cepat menempuh lebih dari satu ruas dalam satu langkah: sisa jaraknya diteruskan ke titik berikutnya selama masih di air. */
  private lanjutLayar(u: Korps, sisa: number) { const p = u.jalur!; while (sisa > 0 && u.jl < p.length - 1 && !this.D.walk[this.sel(u.x, u.y)]) { const t = p[u.jl + 1], dx = t[0] - u.x, dy = t[1] - u.y, d = Math.hypot(dx, dy); if (d > sisa) { u.x += dx / d * sisa; u.y += dy / d * sisa; return; } u.x = t[0]; u.y = t[1]; u.jl++; sisa -= d; } }
  /** Rute laut yang menyentuh satu sel pantai lawan (tanjung, pulau muara) diteruskan: titik berikutnya sudah air atau tanah kawan. */
  private menyerempet(u: Korps) { if (!this.siasat || !u.jalur) return false; const [x, y] = u.jalur[u.jl]; return Math.hypot(x - u.x, y - u.y) < 60 && (!this.D.walk[this.sel(x, y)] || this.own(x, y, u.nat)); }
  /** tanah kawan terdekat ada di daratan lain */
  private seberang(u: Korps, s: number) { const a = this.kompDi(u.x, u.y), g = this.D.gw, b = this.kompDi((s % g + .5) * 10, (((s / g) | 0) + .5) * 10); return a !== b && !this.susurDarat(this.sel(u.x, u.y), s, 14); }
  /** korps lawan yang lebih kuat berada dalam jangkauan */
  private lawanDekat(u: Korps, r: number) { let v = 0; for (const q of this.U) if (this.musuh(u.nat, q.nat) && q.keadaan !== 'laut' && Math.hypot(q.x - u.x, q.y - u.y) < r) v += this.daya(q); return v > .35 * this.dayaDasar(u) * u.men / u.men0; }
  /** selesai berlayar tanpa operasi, atau selesai evakuasi */
  private darat(u: Korps) {
    if (u.keluar && this.pulau?.tiba(u)) return; u.keLaut = false; u.evak = false; u.keadaan = 'garis'; const s = this.selKawan(u.x, u.y, u.nat, 12); if (s < 0) { if (this.siasat && !this.lawanDekat(u, 100)) { this.pulangLaut(u); return; } this.musnah(u, 'tawan'); return; }
    if (!this.own(u.x, u.y, u.nat)) { u.x = (s % this.D.gw + .5) * 10; u.y = (((s / this.D.gw) | 0) + .5) * 10; } u.tx = u.x; u.ty = u.y; u.lepas = this.hari;
  }
  /** Pasukan sekutu di negara yang menyerah ditarik ke kota sendiri terdekat, lewat laut bila perlu; alat beratnya sebagian tertinggal. */
  private evakuasi(u: Korps) {
    if (!this.uMap.has(u.id)) return; const aman = (n: number) => this.kawan(u.nat, n) && !this.N[n].lemah; let b: { x: number; y: number } | null = null, bd = 1e9;
    for (const k of this.D.kota) { const o = this.M.milik[k.s]; if (!aman(o)) continue; const d = Math.hypot(k.x - u.x, k.y - u.y) * (o === u.nat ? 1 : 1.5); if (d < bd) { bd = d; b = { x: (k.s % this.D.gw + .5) * 10, y: (((k.s / this.D.gw) | 0) + .5) * 10 }; } }
    const awal = this.M.milik[this.sel(u.x, u.y)]; const r = b && this.K.cari(u.x, u.y, b.x, b.y, s => this.kawan(u.nat, this.M.milik[s]) || this.M.milik[s] === awal || this.N[this.M.milik[s]].lemah > 0, true); if (!r) return;
    this.lepasOp(u); u.jaga = null; u.jalur = r.p; u.jl = 0; u.keadaan = 'jalan'; u.evak = true; u.org *= .6; u.tank *= .5; u.art *= .5;
  }
  private pulih(u: Korps, dt: number, jalan: boolean) {
    const c = this.sel(u.x, u.y), n = this.N[u.nat]; let s = this.supDi(u.nat, c); if (this.siasat) s = this.siasat.bekal(u, s); const Z = this.laga, kp = Z ? Z.S.pulih : 1, atas = Z ? Z.batasOrg(u) : 1, kk = Z && s <= .001 ? Z.S.kepung : 1; u.sup += (s - u.sup) * Math.min(1, dt * (s < u.sup ? .3 * kk : .8));
    const tenang = 1 - Math.min(1, u.tempur * 1.3);
    if (u.sup > .2) u.org = Math.min(atas, u.org + dt * .085 * kp * u.sup * (.1 + .9 * tenang) * (jalan ? .4 : 1) * (u.keadaan === 'mundur' ? 1.5 : 1));
    else { u.org = Math.max(0, u.org - dt * .06 * kk); u.men -= u.men0 * .011 * dt; }
    if (u.men < u.men0 && u.sup > .3 && n.orang > 100) { const q = Math.min(u.men0 - u.men, u.men0 * .011 * dt * u.sup * (.3 + .7 * tenang) * (Z ? Z.S.ganti : 1), n.orang); u.men += q; n.orang -= q; }
    if (u.tank < u.tank0 && u.sup > .3 && n.industri > 1) { const q = Math.min(u.tank0 - u.tank, u.tank0 * .012 * dt * u.sup); u.tank += q; n.industri -= q * .05; }
    if (u.art < u.art0 && u.sup > .3) u.art = Math.min(u.art0, u.art + u.art0 * .012 * dt);
    // kelaparan saja tidak membuat satu korps menyerah: di teater berlogistik ia ditawan hanya bila terkepung atau ada lawan yang lebih kuat di dekatnya
    const habis = u.men < u.men0 * .16; if (habis || u.sup < .13 && u.org < .02) { const jatuh = !this.siasat || this.terkepung.has(u.id) || u.sup < .3 && this.lawanDekat(u, 100); if (habis || jatuh) this.musnah(u, u.sup < .3 && jatuh ? 'tawan' : 'hancur'); }
  }
  /** keluar dari pertempuran tanpa korban: lewat gerbang */ lepaskan(u: Korps) { this.cabutOp(u); this.U = this.U.filter(q => q !== u); this.uMap.delete(u.id); this.pw.delete(u.id); this.terkepung.delete(u.id); }
  musnah(u: Korps, cara: 'tawan' | 'hancur') {
    this.laga?.catatHilang(u, cara); this.pulau?.catatKaram(u); this.peran?.catatHilang(u, cara); const g = this.pulau?.nasib(u);
    this.cabutOp(u); this.U = this.U.filter(q => q !== u); this.uMap.delete(u.id); this.pw.delete(u.id); const n = this.N[u.nat], bocor = !g && !!this.siasat && cara === 'tawan' && !this.terkepung.has(u.id); this.terkepung.delete(u.id);
    // korps yang bubar karena lapar tanpa terkepung: sebagian ditawan, selebihnya tercerai-berai dan kembali ke barisan lewat pusat latihan
    if (g) { const t = g === 'menyebar' ? u.men * (.9 - .9 * this.pulau!.sebar) : u.men; n.tertawan += t; if (g === 'menyebar') n.gugur += u.men * .1; this.kej.push({ t: 'garnisun', cara: g, nama: u.nama, nat: u.nat, jiwa: Math.round(t), x: u.x, y: u.y }); return; }
    if (cara === 'tawan') { const t = bocor ? u.men * .35 : u.men; n.tertawan += t; if (bocor) { n.orang += u.men * .5; n.gugur += u.men * .15; } this.kej.push({ t: 'tawan', x: u.x, y: u.y, jiwa: Math.max(1000, Math.round(t / 1000) * 1000), nat: u.nat }); } else { n.gugur += u.men * .5; n.orang += u.men * .5; this.kej.push({ t: 'hancur', x: u.x, y: u.y, nat: u.nat }); }
  }

  // ------------------------------------------------------------ suplai & kepungan
  /** Negara yang berkawan dengan himpunan yang sama berbagi satu jaringan suplai, jadi cukup dihitung sekali; sebarannya dicicil per langkah. */
  private suplaiLangkah(dt: number) {
    if (!this.sup) {
      if (this.hari < this.supNanti) return;
      let n: Negara | null = null; for (let k = 0; k < this.N.length && !n; k++) { this.jam.sup = (this.jam.sup + 1) % this.N.length; const q = this.N[this.jam.sup]; if (this.jam.sup === 0) this.supSudah.clear(); if (q.hidup && q.ikut && !q.lemah && !this.supSudah.has(q.id)) n = q; }
      if (!n) return; const id = n.id, ids = this.N.filter(q => q.hidup && q.ikut && this.sejaringan(id, q.id)).map(q => q.id); for (const i of ids) this.supSudah.add(i);
      let a = this.kolam.find(q => !this.jarakSup.includes(q)); if (!a) { a = new Float32Array(this.K.n); this.kolam.push(a); } this.sup = { ids, w: id, a }; this.K.mulaiSebar(this.sumberSuplai(id), a); return;
    }
    const z = this.sup; if (!this.K.lanjutSebar(s => this.kawan(z.w, this.M.milik[s]), z.a, this.batasSup, Math.min(2600, Math.ceil(dt * 80000)))) return;
    this.sup = null; this.supNanti = this.hari + .2; for (const i of z.ids) this.jarakSup[i] = z.a; for (const i of z.ids) this.cekKepung(i);
  }
  private sejaringan(a: number, b: number) { if (a === b) return true; for (const n of this.N) if (this.kawan(a, n.id) !== this.kawan(b, n.id)) return false; return true; }
  /** hitung jaringan suplai satu negara sampai tuntas (dipakai saat memuat simpanan) */
  suplai(n: Negara) { let a = this.jarakSup[n.id]; if (!a.length) { a = this.jarakSup[n.id] = new Float32Array(this.K.n); } this.sup = null; this.K.sebar(this.sumberSuplai(n.id), s => this.kawan(n.id, this.M.milik[s]), a, this.batasSup); this.cekKepung(n.id); }
  private get batasSup() { return T.khusus?.logistik ? 400 : 60; }
  private sumberSuplai(id: number) {
    if (this.siasat && T.khusus?.logistik) return this.siasat.sumber(id); if (this.laga) return this.laga.sumber(id);
    const src: { j: number; g: number }[] = []; const D = this.D;
    // ibu kota sekutu yang satu daratan juga menyuplai
    D.kota.forEach((k, i) => {
      const o = this.M.milik[k.s]; if (!this.kawan(id, o)) return; const s = this.K.idx((k.s % D.gw + .5) * 10, (((k.s / D.gw) | 0) + .5) * 10);
      if (i === this.N[o].ibu) src.push({ j: s, g: 0 });
      else if (k.p > 900 && this.M.inti[k.s] === o && this.hari - this.M.direbut[k.s] > 40) { if (this.terhubung(o, s)) src.push({ j: s, g: 4 }); else if (this.dekatLaut(k.s)) src.push({ j: s, g: 26 }); }
      else if (this.dekatLaut(k.s) && k.p > 140 && this.hari - this.M.direbut[k.s] > 4) src.push({ j: s, g: 30 });
    });
    // pijakan pantai disuplai langsung dari kapal selama dua pekan, sampai pelabuhan direbut
    for (const u of this.U) if (u.pijak && this.kawan(id, u.nat)) { const [x, y, h] = u.pijak; if (this.hari - h > 14) u.pijak = undefined; else if (this.own(x, y, id)) src.push({ j: this.K.idx(x, y), g: 22 }); }
    if (!src.length) for (const k of D.kota) if (this.M.milik[k.s] === id) { src.push({ j: this.K.idx((k.s % D.gw + .5) * 10, (((k.s / D.gw) | 0) + .5) * 10), g: 10 }); }
    return src;
  }
  /** catat korps yang baru terputus dari jaringan suplai */
  private cekKepung(id: number) {
    const baru: Korps[] = [];
    // konvoi yang masih di air belum punya jalur suplai darat: itu bukan kepungan
    for (const u of this.U) if (u.nat === id && this.diKapal(u)) this.terkepung.delete(u.id);
    for (const u of this.U) if (u.nat === id && !this.diKapal(u) && !u.evak) { const s = this.supDi(id, this.sel(u.x, u.y)); if (s <= .001) { if (!this.terkepung.has(u.id)) { this.terkepung.add(u.id); baru.push(u); } } else this.terkepung.delete(u.id); }
    while (baru.length) { const a0 = baru.pop()!; const g = [a0]; for (let i = baru.length - 1; i >= 0; i--) if (g.some(q => Math.hypot(q.x - baru[i].x, q.y - baru[i].y) < 170)) g.push(...baru.splice(i, 1)); let x = 0, y = 0, j = 0; for (const u of g) { x += u.x; y += u.y; j += u.men; } if (this.hari > 2 && j > (this.laga ? 3e4 : T.skala?.kepung ?? 6e4)) this.kej.push({ t: 'kepung', x: x / g.length, y: y / g.length, jiwa: Math.round(j / 1000) * 1000, nat: id }); }
  }
  private terhubung(o: number, j: number) { const a = this.jarakSup[o]; return !a?.length || a[j] < 1e8; }
  dekatLaut(s: number) { const g = this.D.gw, r = T.skala?.pantai ?? 3; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (this.D.jenis[s + y * g + x] === 0) return true; return false; }
  apakahTerkepung(u: Korps) { return this.terkepung.has(u.id); }

  // ------------------------------------------------------------ harian
  private rebut(s: number, dari: number, ke: number) {
    this.kosong[s] = 0; if (this.laga) { this.laga.buntu[s] = 0; if (this.laga.X.surut) delete this.laga.X.surut[s]; } /* yang surut pemilik lamanya; tanda yang tertinggal membuat sel itu berpindah bolak-balik */ if (this.siasat?.tersapu) this.siasat.tersapu[s] = 0; // sapuan hanya berlaku bagi pemilik lamanya, bukan bagi yang baru merebutnya
    const k = this.D.kotaDi[s]; if (!k || !this.musuh(dari, ke) || this.N[dari].lemah) return; if (ke === this.pemain) this.rebutan++; const kt = this.D.kota[k - 1];
    this.kej.push({ t: 'kota', kota: k - 1, dari, ke, x: kt.x, y: kt.y });
  }
  private harian() {
    this.siasat?.mulaiHari(); this.hitungNilai(); this.cariSerpihan(); const tepiKota = this.D.kota; for (const u of [...this.U]) if (u.keadaan === 'laut' && !u.op && !u.jalur) this.pulangLaut(u);
    if (this.laga) { this.laga.harian(); if (this.misi) this.misi.cek(); else this.laga.cekAkhir(); return; } // tidak ada yang menyerah, melatih, atau berdiplomasi
    for (const n of this.N) {
      if (!n.hidup) continue;
      if (n.lemah > 0) { n.lemah += 1; continue; }
      const o0 = n.orang, i0 = n.industri; if (n.ikut) { n.orang = Math.min(1.6e6, n.orang + n.dOrang); n.industri = Math.max(0, Math.min(600, n.industri + n.dIndustri * (n.pemain && n.dIndustri > 0 ? [1.8, 1.5, 1.15][this.sulit < .8 ? 0 : this.sulit < 1.2 ? 1 : 2] : 1))); } else { n.orang = Math.min(4e5, n.orang + n.dOrang * .3); n.industri = Math.max(0, Math.min(220, n.industri + Math.max(.05, n.dIndustri * .55))); }
      if (n.pemain) this.komando?.harian(n, o0, i0); const slot = this.slot(n); for (let k = Math.min(slot, n.antre.length) - 1; k >= 0; k--) { const q = n.antre[k]; if (--q.sisa <= 0) { n.antre.splice(k, 1); this.lahirkan(n, q.tipe, n.pemain && this.komando ? s => this.komando!.diSel(s) : undefined); if (n.ulang) this.rekrut(n.id, n.ulang); } }
      const Z = this.siasat; if (Z && n.ikut) Z.pindahIbu(n);
      const ibuJatuh = n.ibu >= 0 && !this.kawan(n.id, this.M.milik[tepiKota[n.ibu].s]) ? 1 : 0;
      const batas = ibuJatuh ? ((T.kapitulasi[NEGARA[n.id].kode] ?? .55) + Math.min(.25, Math.max(0, this.hari - 300) * .0005)) * (n.pemain ? this.sulit < .8 ? .5 : this.sulit < 1.2 ? .65 : .9 : 1) + (this.pemain >= 0 && this.musuh(this.pemain, n.id) ? this.sulit < .8 ? .08 : this.sulit < 1.2 ? .05 : 0 : 0) : T.khusus?.batasBawah?.[NEGARA[n.id].kode] ?? .2;
      if (Z && (Z.masihMuda(n.id) || Z.melebur(n.id) || Z.kiriman(n.id))) continue; if (Z && Z.bentukan(n.id)) { if (n.ikut && (this.M.luas[n.id] < 14 || Z.pelindungHilang(n.id))) this.menyerah(n); continue; }
      if (n.ikut && (n.nilai / n.nilai0 < batas || (this.M.luas[n.id] < 14))) this.menyerah(n);
    }
    this.cekAkhir();
  }
  /** pendudukan negeri yang menyerah atau serah terima antar-sekutu sedang berjalan */ get menyapu() { return this.gel.length > 0 || this.M.sibukAlih; }
  /** jumlah korps yang dilatih bersamaan */
  armada(nat: number) { let a = 0; for (const n of this.N) if (n.hidup && this.kawan(nat, n.id)) a += this.siasat ? this.siasat.laut(n.id) : ARMADA[NEGARA[n.id].kode] ?? .15; return a; }
  armadaMusuh(nat: number) { let a = 0; for (const n of this.N) if (n.hidup && this.musuh(nat, n.id)) a += this.siasat ? this.siasat.laut(n.id) : ARMADA[NEGARA[n.id].kode] ?? .15; return a; }
  slot(n: Negara) { return Math.max(1, Math.min(4, Math.round(n.kotor / 3))); }
  lahirkan(n: Negara, tipe: Tipe, di?: (sel: number) => boolean) {
    const semua = this.D.kota.filter(q => this.M.milik[q.s] === n.id && this.M.inti[q.s] === n.id && this.M.diFront[q.s] < 0).sort((a, b) => b.p - a.p), dekat = di ? semua.filter(q => di(q.s)) : semua, k = (dekat.length ? dekat : semua).slice(0, 5); if (!k.length) return;
    const q = this.R.pilih(k); const u = this.buat(n.id, tipe, (q.s % this.D.gw + .5) * 10, (((q.s / this.D.gw) | 0) + .5) * 10); u.org = .65; u.xp = .02; const uk = this.ukuran(n.id); if (uk !== 1) { u.men *= uk; u.men0 *= uk; u.tank *= uk; u.tank0 *= uk; u.art *= uk; u.art0 *= uk; } const mb = T.khusus?.mutuBaru?.[NEGARA[n.id].kode]; if (mb) u.mutu = mb; if (n.pemain) this.kej.push({ t: 'lapor', teks: `${u.nama} siap di ${q.n}`, nat: n.id });
  }
  private menyerah(n: Negara) {
    let oleh = 0, b = 0; const c = new Map<number, number>(); for (const k of this.D.kota) if (this.M.inti[k.s] === n.id) { const o = this.M.milik[k.s]; if (o !== n.id) { const v = (c.get(o) ?? 0) + Math.sqrt(k.p); c.set(o, v); if (v > b) { b = v; oleh = o; } } }
    n.lemah = 1; for (const u of this.U.filter(q => q.nat === n.id)) { this.lepasOp(u); this.uMap.delete(u.id); n.tertawan += u.men; } this.U = this.U.filter(q => q.nat !== n.id);
    this.O = this.O.filter(o => o.nat !== n.id); this.kej.push({ t: 'runtuh', nat: n.id, oleh }); n.antre = [];
    for (const u of this.U) if (this.kawan(u.nat, n.id) && this.milikDi(u.x, u.y) === n.id && u.keadaan !== 'laut') this.antreEvak.push(u);
    // serangan baliknya berhenti saat itu juga; tanpa ini satu sel masih bisa jatuh ke negara yang sudah menyerah
    for (let k = 0; k < this.M.nFront; k++) { const i = this.M.front[k]; if (this.M.penyerang[i] === n.id) { this.M.laju[i] = 0; this.M.penyerang[i] = 0; } } this.tT = 9;
    this.M.batalSerah(n.id); this.mulaiGelombang(n);
  }
  /** Benih sapuan: tiap sel pemenang yang menempel. Negara tanpa perbatasan darat dimulai dari pantai lawannya. */
  mulaiGelombang(n: Negara) {
    const M = this.M, D = this.D, terkuat = (o: number) => { let b = o, v = -1; for (const q of this.N) if (q.hidup && !q.lemah && this.kawan(o, q.id) && this.musuh(n.id, q.id)) { const z = this.bobotKuasa(q.id) * (this.jiwa(q.id) + 1); if (z > v) { v = z; b = q.id; } } return b; };
    const wakil = new Map<number, number>(); const ke = (o: number) => { let v = wakil.get(o); if (v === undefined) wakil.set(o, v = besar(o) || this.N[o].pemain ? o : terkuat(o)); return v; };
    const benih: { s: number; ke: number }[] = []; for (let k = 0; k < M.nFront; k++) { const i = M.front[k], o = M.milik[i]; if (this.musuh(o, n.id) && !this.N[o].lemah && M.d8.some(d => M.milik[i + d] === n.id)) benih.push({ s: i, ke: ke(o) }); }
    if (!benih.length) for (let i = 0; i < D.n; i++) if (D.pantai[i] && this.musuh(M.milik[i], n.id) && !this.N[M.milik[i]].lemah) benih.push({ s: i, ke: ke(M.milik[i]) });
    const lawan = this.N.find(q => q.hidup && !q.lemah && this.musuh(n.id, q.id))?.id ?? 0; this.gel.push(new Gelombang(D, M, n.id, benih, lawan ? ke(lawan) : 0));
  }
  /** Siapa yang mewarisi sel negara yang menyerah: Vichy untuk zonanya, selebihnya pemenang yang datang dari arah itu. */
  private pewaris(nat: number, s: number, akar: number) {
    for (const [asal, ke, th] of T.penerus) { const vi = idN(ke); if (nat !== idN(asal) || this.D.awal[th].milik[s] !== vi) continue; const V = this.N[vi]; if (!V.hidup) { V.hidup = true; V.ikut = false; V.lemah = 0; } if (!V.ikut) { this.M.inti[s] = vi; return vi; } }
    let a = akar; if (!this.N[a]?.hidup || this.N[a].lemah || !this.musuh(nat, a)) a = this.N.find(q => q.hidup && !q.lemah && this.musuh(nat, q.id))?.id ?? akar; return this.penerima(s, a);
  }
  /** Serpihan wilayah kecil tanpa pasukan ditandai, supaya tertutup walau masih punya pelabuhan. */
  private cariSerpihan() {
    const { M, D } = this, g = D.gw, kl = koalisi(this), lihat = this.kosong; lihat.fill(0); const besar = 2; const ada = new Set<number>(); for (const u of this.U) ada.add(this.sel(u.x, u.y));
    for (let k = 0; k < M.nFront; k++) {
      const i = M.front[k]; if (lihat[i]) continue; const m = kl[M.milik[i]]; if (m < 0) continue; const isi = [i]; const set = new Set(isi); let kecil = true;
      for (let q = 0; q < isi.length && kecil; q++) for (const d of [1, -1, g, -g]) { const j = isi[q] + d; if (!D.walk[j] || set.has(j) || kl[M.milik[j]] !== m) continue; if (lihat[j] === besar || isi.length > 36) { kecil = false; break; } set.add(j); isi.push(j); }
      if (kecil && (isi.some(j => ada.has(j)) || this.siasat?.pijakan(isi))) kecil = false; for (const j of isi) lihat[j] = kecil ? 1 : besar;
    }
    for (let i = 0; i < lihat.length; i++) if (lihat[i] === besar) lihat[i] = 0;
  }
  /** Gelombang selesai: negara itu keluar dari perang. */
  tamat(n: Negara) {
    const sisa: number[] = []; for (let i = 0; i < this.D.n; i++) if (this.M.milik[i] === n.id) sisa.push(i);
    for (const i of sisa) { const a = this.musuhTetangga(i, n.id) || (this.N.find(q => q.hidup && !q.lemah && this.musuh(n.id, q.id))?.id ?? 0); if (this.D.walk[i]) this.M.serahkan(i, a, 0); else this.M.milik[i] = a; }
    n.hidup = false; n.lemah = 0;
    for (let i = 0; i < 64; i++) { this.perang[n.id * 64 + i] = this.perang[i * 64 + n.id] = 0; this.sekutu[n.id * 64 + i] = this.sekutu[i * 64 + n.id] = 0; }
    this.M.hitungUlang(); this.M.semuaKotor();
    for (const q of this.N) if (q.hidup) q.ikut = this.N.some(z => z.hidup && this.musuh(q.id, z.id));
  }
  private cekAkhir() {
    if (this.pemain < 0 || this.usai !== null) return; if (this.misi && !this.lanjutBebas) { this.misi.cek(); return; } if (this.sk.peran && !this.lanjutBebas && pasangPeran(this)) { this.peran!.cek(); return; } const p = this.N[this.pemain];
    if (!p.hidup || p.lemah > 0) { this.usai = false; this.kej.push({ t: 'akhir', menang: false }); return; }
    // menang: tidak ada lagi kekuatan besar musuh bebuyutan (blok lain) yang hidup
    if (this.lanjutBebas) return;
    const G = this.sk.menang?.[NEGARA[p.id].kode]; if (G) { // tujuan perang tertulis: kota yang harus dipegang, atau tanggal yang harus dicapai
      const punya = (q: string) => { const k = this.siasat?.k(q) ?? this.D.kota.find(z => z.n === q); return !k || this.kawan(p.id, this.M.milik[k.s]); };
      const hadir = (G.hadir ?? []).every(q => { const k = this.siasat?.k(q); return !k || this.U.some(u => u.nat === p.id && u.keadaan !== 'laut' && Math.hypot(u.x - k.x, u.y - k.y) < 80); });
      this.sendirian = hadir && G.kota.length && (!G.sejak || this.tanggal.getTime() >= Date.parse(G.sejak)) && G.kota.every(punya) ? this.sendirian + 1 : 0;
      if (this.sendirian > G.hari || hadir && G.tahan && this.tanggal.getTime() >= Date.parse(G.tahan) && (G.pegang ?? []).every(punya)) { this.usai = true; this.kej.push({ t: 'akhir', menang: true }); return; }
    }
    const lawan = this.N.filter(n => n.hidup && !n.lemah && this.lawanUtama(n.id)); if (T.khusus && (G || !p.ikut)) { if (G && p.ikut && !lawan.length) { this.usai = true; this.kej.push({ t: 'akhir', menang: true }); } return; }
    const kd = (f: (u: Korps) => boolean) => this.U.reduce((a, u) => a + (f(u) ? this.daya(u) : 0), 0);
    this.sendirian = lawan.length === 1 && kd(u => this.kawan(u.nat, this.pemain)) > 2 * kd(u => u.nat === lawan[0].id) ? this.sendirian + 1 : 0;
    if (!lawan.length || this.sendirian > 90) { this.usai = true; this.kej.push({ t: 'akhir', menang: true }); }
  }
  /** lawan yang harus ditumbangkan pemain untuk menang */
  lawanUtama(i: number) { const p = this.N[this.pemain], n = this.N[i]; if (i === this.pemain || this.kawan(i, this.pemain)) return false; return besar(i) && (!!n.blok && n.blok !== p.blok || n.ikut || this.musuh(i, this.pemain)); }
}

export function romawi(n: number) { const t: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s; }

/**
 * Pertempuran di satu kota: gerbang tepi peta, medan bangunan dan air, bala bantuan bertanggal, tembakan bantuan yang terbatas,
 * satuan yang bisa letih, penyerang yang maju sejengkal demi sejengkal, dan akhir tanpa menyerah. Semua datanya ada di Teater.laga;
 * teater tanpa bidang itu tidak pernah masuk ke berkas ini. Satuan angkanya satuan mesin dan hari permainan (lihat skala.ts).
 */
import { NEGARA, T, idN, type Letak } from './negara';
import type { Dunia, Kota } from './dunia';
import type { Korps, Negara, Operasi, Sim } from './sim';
import { rampingkan } from './jalur';
import { lama, saat, tanggal, waktu } from './skala';

export type XY = [x: number, y: number];
export interface Gerbang {
  nama: string; di: XY; /** pihak yang memakainya */ pihak: string;
  /** ongkos suplai awal di gerbang; 0 = penuh */ g?: number; /** jari-jari sasaran jari pemain; bawaan 90 */ r?: number;
  /** pintu bala bantuan saja: satuan tidak bisa ditarik keluar lewat sini */ masukSaja?: boolean;
}
/** gudang atau pelabuhan yang memasok satu pihak selama dipegangnya */
export interface Pasokan { nama: string; di: XY; pihak: string; g?: number }
export interface GarisNama {
  nama: string; /** dari barat ke timur, atau sebaliknya */ p: XY[]; /** tanggal jatuhnya menurut sejarah */ sejarah?: string; /** false: tanggalnya hanya dari sumber sekunder */ yakin?: boolean;
  /** bagian garis yang harus dikuasai lawan supaya disebut jatuh; bawaan .6 */ porsi?: number;
  /** barikade yang sudah disiapkan: tambahan pertahanan bagi satuan yang DIPERINTAHKAN menahan di sini; bawaan 0 */ kubu?: number;
  /** false: hanya tempat bertahan, tidak ikut dinilai di layar akhir */ dinilai?: boolean;
}
export interface RuasMedan {
  /** pengali laju garis dan gerak pada nilai lapisan 255 */ laju: number; /** pengali pertahanan pada 255 */ tahan: number;
  /** pengali daya lapis baja pada 255; bawaan 1 */ tank?: number;
}
export interface Datang { tgl: string; pihak: string; /** `kota` boleh nama gerbang, gudang, atau kota; beberapa pilihan dipisah garis tegak dan dipakai yang pertama masih di tangan kawan */ satuan: Letak[]; teks?: string; /** hanya bila pihak itu bukan pemain */ npc?: boolean }
export interface Pergi { tgl: string; pihak: string; /** awal nama satuan, dipisah garis tegak */ satuan: string; lewat: string; teks?: string; npc?: boolean }
export interface Dukungan {
  id: string; nama: string; jenis: 'kapal' | 'udara' | 'meriam'; pihak: string;
  /** tempat penembak; jangkauannya diukur dari sini. Pesawat boleh tanpa jangkauan */ di: XY; jangkau?: number;
  /** jumlah tembakan sepanjang pertempuran, dan jeda di antaranya (hari permainan) */ jumlah: number; jeda: number;
  r: number; /** lama jatuhnya, hari permainan; bawaan 1 */ lama?: number;
  /** pengali pertahanan yang ditembaki; bawaan .55 */ tekan?: number; /** pengali kerusakan orang dan semangat; bawaan 1 */ rusak?: number;
  dari?: string; sampai?: string; /** gudang atau baterai yang harus masih dipegang */ kota?: string;
}
export interface Setelan {
  /** pengali laju garis yang sedang didesak; bawaan 1 = 17 satuan per hari permainan di tanah lapang */ maju: number;
  /** keunggulan setempat yang memberi laju penuh, dikurangi satu; mesin umum 2,1. Besar = kekuatan lebih menentukan laju */ jenuh: number; pangkat: number;
  /** laju kikisan operasi yang setara atau sedikit kalah: garis yang dijaga rapat pun tergerus. Mulai dari perbandingan `rayapDari` */ rayap: number; rayapDari: number;
  /** tekanan satuan yang tidak sedang beroperasi, terhadap nilai umum */ tekan: number;
  /** pengali korban orang, hilangnya semangat, pulihnya semangat, dan pengisian orang */ korban: number; semangat: number; pulih: number; ganti: number;
  /** letih naik per hari di garis yang sengit dan turun di belakang; semangat tertinggi = 1 - beratLetih x letih. `letihSerang`: tambahan per hari bagi satuan bertahan yang sedang menyerang */ letihNaik: number; letihSerang: number; letihTurun: number; beratLetih: number;
  /** tanah yang baru direbut belum kokoh: pengali pertahanannya, dan berapa hari */ rapuh: number; rapuhLama: number;
  /** Daerah tanpa satuan bertahan yang sudah tertinggal di belakang ujung-ujung sektor diduduki patroli dengan laju ini (satuan per hari di tanah lapang); 0 = mati. Inilah yang membuat garis melengkung, bukan berjari-jari */ sapu: number;
  /** pengali laju menutupnya kantong kosong dan terputus */ tutup: number;
  /** ketahanan satuan pihak bertahan yang tidak diberi perintah menahan atau menyerang, terhadap yang diperintah; bawaan 1 */ sendiri: number;
  /** pengali cepatnya satuan yang terputus kehabisan bekal dan semangat; bawaan 1 = kira-kira dua minggu permainan */ kepung: number;
  /** jari-jari tanah yang masih dipegang satuan yang terputus; di luar itu kantongnya menutup cepat */ kantong: number;
  /** Pihak bertahan yang dipimpin pemain: satuan tanpa perintah tetap di sekitar tempatnya, sejauh ini. 0 = mengalir ke garis seperti di teater lain */ pos: number;
  /** hari permainan satuan pihak bertahan boleh tinggal tersambung lewat jalan kurang dari tiga sel sebelum mundur sendiri; 0 = tidak pernah. Yang disuruh pemain menahan di satu titik tidak pergi */ leher: number;
}
export const SETELAN: Setelan = { maju: 1, jenuh: 2.1, pangkat: .8, rayap: 0, rayapDari: .6, tekan: 1, korban: 1, semangat: 1, pulih: 1, ganti: 1, letihNaik: 0, letihSerang: 0, letihTurun: .06, beratLetih: .5, rapuh: 1, rapuhLama: 2, sapu: 0, tutup: 1, sendiri: 1, kepung: 1, kantong: 22, pos: 0, leher: 0 };
/** Penyerang NPC: tiap sektor maju selangkah menyusuri porosnya, berhenti mengamankan, lalu giliran sektor yang paling tertinggal. */
export interface RencanaSerang {
  sektor: { nama: string; poros: XY[] }[];
  /** berlaku sejak tanggalnya: panjang satu langkah, jeda sesudahnya, dan jumlah sektor yang bergerak serentak */ tahap: { sejak: string; langkah: number; jeda: number; serentak: number }[];
  /** semangat terendah satuan yang diikutkan, dan paling banyak satuan per langkah */ siap?: number; maks?: number;
  /** keunggulan yang diminta sebelum bergerak; turun pelan selama menunggu */ berani?: number;
  /** Laju menurut perlawanan, 0..1. Langkah yang murah disambung cepat dan lebih panjang bila di depannya kosong; langkah yang mahal disusul jeda lebih lama. Bawaan 0: jeda tetap */ kejar?: number;
  /** tambahan jeda, sebagai bagian jeda, bila ujung sektor dipukul mundur; tiap pukulan berikutnya makin kecil artinya. Bawaan .7 */ pukul?: number; /** hari permainan yang hilang bila langkahnya dipukul serangan balik dua satuan atau lebih di malam hari, dan pukulan itu benar-benar terasa; tiap pukulan berikutnya makin kecil artinya. Bawaan 0 */ malam?: number; /** sesudah terpukul, sektor itu tidak bisa dihentikan lagi selama ini */ kebal?: number;
}
/** Pihak bertahan bila dipegang NPC: garis demi garis, lalu keluar lewat gerbang. */
export interface RencanaTahan { /** nama garis pertama yang dipegang */ mulai?: string; /** bagian garis yang lepas sebelum mundur ke garis berikutnya */ lepas?: number; /** bagian satuan yang disimpan di belakang garis */ cadangan?: number; /** hari antara dua serangan balik; 0 = tidak pernah */ balik?: number }
export interface AturanLaga {
  bertahan: string; menyerang: string;
  gerbang: Gerbang[]; pasokan?: Pasokan[]; /** pengali ongkos suplai per petak; bawaan .35 */ ongkosSuplai?: number;
  /** tempat lain yang boleh disebut di `kota` susunan awal dan bala bantuan */ titik?: Record<string, XY>;
  /** garis bernama, dari yang pertama jatuh sampai yang terakhir */ garis: GarisNama[];
  /** pertempuran dihentikan pada saat ini */ akhir: string;
  /** pengaruh tiap lapisan peta, menurut namanya di dunia.json */ medan: Record<string, RuasMedan>; /** pengali laju di jalan besar, dan di blok yang menempel padanya: garis menjalar lewat jalan lebih dulu. Tanpa ini jalan hanya sedikit lebih cepat */ jalan?: { raya: number; sisi: number };
  /** sel sungai berjembatan: sisa hambatan airnya; bawaan .25. Jembatan diambil dari daftar `jembatan` di dunia.json; peta tanpa daftar itu memakai sungai yang dilewati jalan atau rel */ jembatan?: number;
  datang?: Datang[]; pergi?: Pergi[]; dukungan?: Dukungan[]; /** kabar bertanggal untuk pemain; tidak menyentuh pertempurannya */ warta?: { tgl: string; teks: string; di?: XY }[];
  tempur?: Partial<Setelan>; /** kekuatan penjaga setempat tanpa satuan, terhadap nilai umum */ milisi?: Record<string, number>;
  /** kekuatan lawan pemain di tingkat Santai, Seimbang, Berat; bawaan .85, 1, 1.15 */ sulit?: [number, number, number]; /** jenis tempat yang tidak boleh ditembaki siapa pun, dan jaraknya */ larang?: { jenis: string[]; r: number }; /** hari permainan dari jatuhnya garis terakhir sampai pertempuran dihentikan */ susul?: number;
  /** orang pengganti yang tersedia, dalam satuan mesin (sebelum dikali skala.orang) */ orang?: Record<string, number>;
  /** hujan: dari, sampai, pengali laju */ hujan?: { dari: string; sampai: string; laju: number }[];
  /** Siang dan malam, menurut jam di layar. `laju`: pengali laju garis penyerang di malam hari. `terbuka`: pengali korban satuan bertahan yang menyerang di siang hari, saat meriam dan pesawat lawan melihatnya. `kejut`: pengali daya satuan bertahan yang menyerang di malam hari; bawaan 1. Pesawat tidak terbang malam */ malam?: { laju: number; terbuka: number; kejut?: number };
  serang?: RencanaSerang; tahan?: RencanaTahan;
  /** nilai akhir = 50 + hari x rata-rata selisih hari nyata + selamat x (bagian satuan selamat - patokan) */ nilai?: { hari: number; selamat: number; patokan: number };
}

/** Keadaan yang ikut disimpan. */
export interface Tambahan {
  sudah: string[]; /** satuan yang masih menunggu gerbang */ tunda: { pihak: string; l: Letak }[];
  jatuh: Record<string, number>; /** hari permainan garis itu jatuh */
  selamat: { nama: string; nat: number; men: number; men0: number; hari: number; lewat: string }[]; hilang: { nama: string; nat: number; men: number; hari: number; cara: 'tawan' | 'hancur' }[]; /** satuan bertahan yang pernah ikut */ ikut: number;
  tembak: Record<string, { sisa: number; siap: number }>;
  sektor: { op: number; nanti: number; capai: number; mundur: number; /** semangat rata-rata satuan pada langkah terakhir */ org?: number; /** saat serangan malam mulai mengenai langkah ini: semangat dan majunya */ kena?: [org: number, maju: number]; /** belum bisa dihentikan lagi sampai hari ini */ kebal?: number }[];
  tahan: { ke: number; sejak: number; balik: number; keluar: boolean }; hasil?: HasilLaga;
  /** Garis umum penyerang: ujung tiap sektor menurut arah majunya, [melintang, sejauh]. Diperbarui tiap penyerang berpikir dan tiap hari. */ umum?: { a: XY; t: [number, number][] }; /** sel tonjolan kosong yang sedang surut, sampai hari ke berapa */ surut?: Record<number, number>; /** pemeriksaan sambungan berikutnya */ awas?: number;
}
export interface HasilLaga {
  sebab: 'tanggal' | 'keluar' | 'habis' | 'kuasai';
  garis: { nama: string; /** saat jatuh, ISO; null = masih dipegang */ jatuh: string | null; sejarah: string | null; /** hari nyata lebih lama (+) atau lebih cepat (-) daripada sejarah; yang tidak jatuh dihitung sampai akhir */ selisih: number; /** tanggal sejarahnya hanya dari sumber sekunder */ kira?: boolean }[];
  /** hari nyata sejak mulai sampai garis terakhir jatuh, dan menurut sejarah */ hari: number; hariSejarah: number;
  satuanSelamat: number; satuanHilang: number; satuanIkut: number; /** masih di dalam kota saat berakhir, tidak keluar dan tidak hilang */ satuanDiKota: number;
  /** satuan mesin; tulis lewat orang() */ jiwaSelamat: number; jiwaGugur: number; jiwaTertawan: number; gugurLawan: number;
  nilai: number; banding: 'lebih lama' | 'setara' | 'lebih singkat';
}
export type KejadianLaga =
  | { t: 'garis'; nama: string; jatuh: boolean; x: number; y: number }
  | { t: 'keluar'; nama: string; nat: number; jiwa: number; lewat: string; x: number; y: number }
  /** satu goresan pertahanan pemain sudah lepas; `ke`: garis bernama berikutnya */ | { t: 'lepas'; nama: string; ke: string; x: number; y: number }
  | { t: 'tembak'; id: string; jenis: Dukungan['jenis']; nama: string; nat: number; dari: XY; x: number; y: number; r: number; lama: number };

const panjang = (p: XY[]) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
const titik = (p: XY[], d: number): XY => { for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1e-6; if (d <= L || i === p.length - 1) { const t = Math.max(0, Math.min(1, d / L)); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } d -= L; } return p[0]; };

const medanJadi = new WeakMap<Dunia, { A: AturanLaga; D: Dunia; tank: Float32Array }>();
/** Dunia dengan laju dan pertahanan menurut lapisan kotanya. Dunia asalnya tidak disentuh. */
export function medanLaga(D: Dunia, A: AturanLaga): { D: Dunia; tank: Float32Array } {
  const ada = medanJadi.get(D); if (ada?.A === A) return ada;
  const o: Dunia = { ...D, laju: new Float32Array(D.n), tahan: new Float32Array(D.n) }, tank = new Float32Array(D.n).fill(1), L = D.lapis ?? {}, jb = L.jembatan, isi = Object.entries(A.medan).filter(([k]) => L[k]), J = A.jalan, tepi = (i: number) => J && D.jalan[i] < 90 && [1, -1, D.gw, -D.gw].some(d => D.jalan[i + d] >= 150);
  for (let i = 0; i < D.n; i++) {
    if (!D.walk[i]) { o.laju[i] = D.laju[i]; o.tahan[i] = D.tahan[i]; continue; } const j = Math.max(D.jalan[i], D.rel[i]) / 255; let v = 1, t = 1, b = 1;
    for (const [k, r] of isi) { let q = L[k][i] / 255; if (!q) continue; if (k === 'sungai' && (jb ? jb[i] > 0 : j > .25)) q *= A.jembatan ?? .25; v *= 1 - (1 - r.laju) * q; t *= 1 + (r.tahan - 1) * q; b *= 1 - (1 - (r.tank ?? 1)) * q * (1 - .5 * j); }
    o.laju[i] = Math.max(.06, v * (J ? D.jalan[i] >= 150 ? J.raya : tepi(i) ? J.sisi : 1 + .38 * j : 1 + .38 * j)); o.tahan[i] = Math.max(1, t); tank[i] = b;
  }
  const h = { A, D: o, tank }; medanJadi.set(D, h); return h;
}

const lagaBaru = (A: AturanLaga): Tambahan => ({ sudah: [], tunda: [], jatuh: {}, selamat: [], hilang: [], ikut: 0, tembak: Object.fromEntries((A.dukungan ?? []).map(d => [d.id, { sisa: d.jumlah, siap: 0 }])), sektor: (A.serang?.sektor ?? []).map(() => ({ op: 0, nanti: 0, capai: 0, mundur: 0 })), tahan: { ke: -1, sejak: 0, balik: 0, keluar: false } });

export class Laga {
  X: Tambahan; readonly S: Setelan; readonly bertahan: number; readonly menyerang: number;
  /** gerbang beserta sel daratnya */ readonly gerbang: (Gerbang & { nat: number; s: number; x: number; y: number })[]; private pasokan: { nama: string; nat: number; s: number; x: number; y: number; g: number }[];
  /** sel tiap garis bernama */ readonly selGaris: number[][]; /** tambahan pertahanan garis yang disiapkan, per sel */ private kubu: Float32Array; private titikNama = new Map<string, Kota>(); private tekanN = new Float32Array(64 * 64); private milisiN: number[]; private lajuHujan = 1; /** sekarang malam, dan teaternya membedakan siang dan malam */ gelap = false;
  constructor(private s: Sim, readonly A: AturanLaga, private tank: Float32Array) {
    this.buntu = new Uint8Array(s.D.n); this.X = lagaBaru(A); this.S = { ...SETELAN, ...A.tempur }; this.bertahan = idN(A.bertahan); this.menyerang = idN(A.menyerang); this.tekanN.fill(this.S.tekan); this.milisiN = NEGARA.map(q => A.milisi?.[q.kode] ?? 1);
    const g = s.D.gw, taruh = (nama: string, di: XY) => { const c = this.selDarat(di[0], di[1]), k = { nama, s: c, x: (c % g + .5) * 10, y: (((c / g) | 0) + .5) * 10 }; this.titikNama.set(nama, { n: nama, x: k.x, y: k.y, p: 0, c: 0, s: c }); return k; };
    this.gerbang = A.gerbang.map(q => ({ ...q, nat: idN(q.pihak), ...taruh(q.nama, q.di) })); this.pasokan = (A.pasokan ?? []).map(q => ({ nat: idN(q.pihak), g: q.g ?? 0, ...taruh(q.nama, q.di) })); for (const [k, di] of Object.entries(A.titik ?? {})) taruh(k, di);
    this.kubu = new Float32Array(s.D.n); this.selGaris = A.garis.map(q => { const o = new Set<number>(), L = panjang(q.p); for (let d = 0; d <= L; d += 5) { const [x, y] = titik(q.p, d), c = s.sel(x, y); if (s.D.walk[c]) o.add(c); } if (q.kubu) for (const c of o) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const j = c + y * g + x; if (j >= 0 && j < s.D.n && x * x + y * y <= 17) this.kubu[j] = Math.max(this.kubu[j], q.kubu); } return [...o]; });
    const f = A.ongkosSuplai ?? .35; s.K.biayaSup = s.K.biayaSup0.map(v => v * f); this.cuaca();
  }
  /** nilai awal yang bergantung pada pihak yang sudah dibentuk */
  siapkan() { const s = this.s; for (const n of s.N) { n.orang = this.A.orang?.[NEGARA[n.id].kode] ?? 0; n.industri = 0; } this.X.ikut = s.U.filter(u => u.nat === this.bertahan).length; this.jadwal(); this.nilaiGaris(true); }
  /** Sel darat terdekat. Pencari jalan tidak memakai petak 20 satuan di pinggir peta, jadi gerbang di tepi digeser masuk satu petak. */
  private selDarat(x: number, y: number) { const { D } = this.s, g = D.gw, p0 = (v: number, n: number) => Math.max(25, Math.min((Math.ceil(n / 2) - 1) * 20 - 5, v)), c = this.s.sel(p0(x, g), p0(y, D.gh)); let b = c, bd = 1e9; if (D.walk[c]) return c; for (let q = -14; q <= 14; q++) for (let p = -14; p <= 14; p++) { const X = c % g + p, Y = ((c / g) | 0) + q, j = Y * g + X, d = p * p + q * q; if (X > 1 && Y > 1 && X < Math.ceil(g / 2) * 2 - 2 && Y < Math.ceil(D.gh / 2) * 2 - 2 && D.walk[j] && d < bd) { bd = d; b = j; } } return b; }
  /** hari permainan untuk sebuah saat di data */ hari(t: string) { return (saat(t) - this.s.mulai.getTime()) / this.s.msHari; }
  private tgl(h: number) { return new Date(this.s.mulai.getTime() + h * this.s.msHari); }
  private nyata(h: number) { return h * this.s.msHari / 864e5; }
  private warta(teks: string, x = 0, y = 0) { if (this.s.pemain >= 0) this.s.kej.push({ t: 'lapor', teks, nat: this.s.pemain, x, y }); }
  /** gerbang, gudang, atau kota menurut nama; pilihan dipisah garis tegak, yang masih di tangan `nat` didahulukan */
  tempat(nama: string, nat?: number): Kota | undefined { let b: Kota | undefined; for (const n of nama.split('|')) { const k = this.titikNama.get(n) ?? this.s.D.kota.find(q => q.n === n); if (!k) continue; b ??= k; if (nat === undefined || this.s.kawan(nat, this.s.M.milik[k.s])) return k; } return b; }

  // ------------------------------------------------------------ gerbang
  /** gerbang milik `nat` yang ditunjuk titik ini, juga bila jarinya sedikit keluar dari tepi peta */
  gerbangDi(x: number, y: number, nat: number, longgar = 1) { let b: (typeof this.gerbang)[0] | null = null, bd = 1e9; for (const q of this.gerbang) { if (q.nat !== nat || q.masukSaja || !this.s.kawan(nat, this.s.M.milik[q.s])) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < (q.r ?? 90) * longgar && d < bd) { bd = d; b = q; } } return b; }
  private sambung(u: { x: number; y: number }, q: { x: number; y: number }) { const a = this.s.kompDi(u.x, u.y), b = this.s.kompDi(q.x, q.y); return a < 0 || b < 0 || a === b; }
  private rute = new Map<string, { hari: number; g: Float32Array }>();
  /** Ongkos berjalan ke satu gerbang dari tiap petak, lewat tanah kawan. Petak dalam 400 m dari garis depan mahal sekali: yang mundur tidak menyusuri moncong senapan. */
  private jarakGerbang(q: { nama: string; nat: number; x: number; y: number }): Float32Array {
    const s = this.s, K = s.K, ada = this.rute.get(q.nama); if (ada && ada.hari <= s.hari && s.hari - ada.hari < .3) return ada.g; const w = K.w, g = ada?.g ?? new Float32Array(K.n), mahal = new Uint8Array(K.n), M = s.M, gw = s.D.gw; g.fill(1e9);
    for (let k = 0; k < M.nFront; k++) { const i = M.front[k], x = (i % gw) >> 1, y = ((i / gw) | 0) >> 1; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b; if (a * a + b * b < 6 && X >= 0 && Y >= 0 && X < w && Y < K.h) mahal[Y * w + X] = 1; } }
    const a0 = K.idx(q.x, q.y), antre = [a0], dalam = new Uint8Array(K.n); g[a0] = 0; for (let z = 0; z < antre.length; z++) { const c = antre[z], cx = c % w, cy = (c / w) | 0; dalam[c] = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (!dx && !dy || X < 1 || Y < 1 || X >= w - 1 || Y >= K.h - 1) continue; const j = Y * w + X; if (!K.darat[j] || !s.kawan(q.nat, M.milik[K.wakil(j)])) continue; const v = g[c] + K.biaya[j] * (mahal[j] ? 9 : 1) * (dx && dy ? 1.414 : 1); if (v < g[j] - 1e-3) { g[j] = v; if (!dalam[j]) { dalam[j] = 1; antre.push(j); } } } }
    this.rute.set(q.nama, { hari: s.hari, g }); return g;
  }
  private ongkosKe(u: { x: number; y: number }, q: Parameters<Laga['jarakGerbang']>[0]) { const K = this.s.K, g = this.jarakGerbang(q), j = K.idx(u.x, u.y); let v = g[j]; if (v > 1e8) for (const d of [1, -1, K.w, -K.w]) v = Math.min(v, (g[j + d] ?? 1e9) + 4); return v; }
  /** gerbang keluar yang jalannya paling mudah dan paling jauh dari garis depan */
  gerbangDekat(u: { nat: number; x: number; y: number }) { let b: (typeof this.gerbang)[0] | null = null, bd = 1e8; for (const q of this.gerbang) { if (q.nat !== u.nat || q.masukSaja || !this.s.kawan(u.nat, this.s.M.milik[q.s]) || !this.sambung(u, q)) continue; const d = this.ongkosKe(u, q); if (d < bd) { bd = d; b = q; } } return b; }
  /** jalan satuan ke gerbangnya, titik demi titik; false bila terputus */
  private susuri(u: Korps, q: { nama: string; nat: number; x: number; y: number }): boolean {
    const K = this.s.K, g = this.jarakGerbang(q), w = K.w; let j = K.idx(u.x, u.y); if (g[j] > 1e8) { let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if ((g[j + d] ?? 1e9) < g[b]) b = j + d; if (b === j) return false; j = b; } const p: XY[] = [];
    for (let n = 0; n < 400 && g[j] > 0; n++) { let b = j; for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) if ((g[j + d] ?? 1e9) < g[b]) b = j + d; if (b === j) break; j = b; p.push([(j % w + .5) * 20, (((j / w) | 0) + .5) * 20]); }
    p.push([q.x, q.y]); u.jalur = rampingkan(p); u.jl = 0; u.keadaan = 'jalan'; u.tx = q.x; u.ty = q.y; u.lepas = this.s.hari; return true;
  }
  /** Perintah keluar kota. Satuan berjalan ke gerbang dan meninggalkan pertempuran di sana. */
  tarik(u: Korps, nama?: string): boolean { const q = nama ? this.titikNama.get(nama) : this.gerbangDekat(u); if (!q) return false; this.s.pindahkan(u, q.x, q.y); u.jaga = [q.x, q.y]; u.keluar = 'n' in q ? q.n : q.nama; u.henti = undefined; if (Math.hypot(u.x - q.x, u.y - q.y) > 30) this.susuri(u, { nama: u.keluar, nat: u.nat, x: q.x, y: q.y }); return true; }
  private keluarkan() {
    const s = this.s; for (const u of [...s.U]) {
      if (!u.keluar) continue; const k = this.titikNama.get(u.keluar); if (!k || !s.kawan(u.nat, s.M.milik[k.s]) || !this.sambung(u, k)) { if (u.op) continue; const g = this.gerbangDekat(u); if (g) this.tarik(u, g.nama); else if (u.jaga) u.jaga = null; continue; } // jalannya terputus: lewat gerbang lain, atau menerobos dulu dan tetap ingat perintahnya
      if (Math.hypot(u.x - k.x, u.y - k.y) > 24) {
        if (!u.op && u.keadaan !== 'mundur' && u.keadaan !== 'laut') { if (!u.jaga) u.jaga = [k.x, k.y]; if (!u.jalur && s.hari - u.lepas > .25 && !(u.keadaan === 'garis' && Math.hypot(u.x - k.x, u.y - k.y) < 90)) { u.lepas = s.hari; const g = u.nat === this.bertahan && u.nat === s.pemain ? this.gerbangDekat(u) : null; if (g && g.nama !== u.keluar && this.ongkosKe(u, g) < .6 * this.ongkosKe(u, { nama: u.keluar, nat: u.nat, x: k.x, y: k.y })) { this.tarik(u, g.nama); continue; } this.susuri(u, { nama: u.keluar, nat: u.nat, x: k.x, y: k.y }); } }
        const h = u.henti; if (!h || Math.hypot(u.x - h[0], u.y - h[1]) > 14) u.henti = [u.x, u.y, s.hari, false]; else if (!h[3] && s.hari - h[2] > 1 && u.nat === s.pemain) { h[3] = true; this.warta(`${u.nama} tertahan di jalan ke ${u.keluar}`, u.x, u.y); } continue;
      }
      s.lepaskan(u); const kami = u.nat === this.bertahan; if (kami) this.X.selamat.push({ nama: u.nama, nat: u.nat, men: u.men, men0: u.men0, hari: s.hari, lewat: k.n }); s.kej.push({ t: 'keluar', nama: u.nama, nat: u.nat, jiwa: u.men, lewat: k.n, x: k.x, y: k.y });
    }
  }
  /** dipanggil saat satuan hilang */ catatHilang(u: Korps, cara: 'tawan' | 'hancur') { this.X.hilang.push({ nama: u.nama, nat: u.nat, men: u.men, hari: this.s.hari, cara }); }
  sumber(id: number): { j: number; g: number }[] { const s = this.s, o: { j: number; g: number }[] = []; for (const q of [...this.gerbang, ...this.pasokan]) if (s.kawan(id, q.nat) && s.kawan(id, s.M.milik[q.s])) o.push({ j: s.K.idx(q.x, q.y), g: q.g ?? 0 }); return o; }

  // ------------------------------------------------------------ tempat dan perintah satuan
  /** satuan yang dikirim menyerang ingat tempatnya di garis, dan kembali ke sana sesudahnya */
  catatAsal(o: Operasi, uu: Korps[]) {
    const s = this.s; if (o.jenis === 'tahan') { for (const u of uu) this.lupa(u); return; } if (this.gelap) o.malam = true;
    for (const u of uu) { if (u.nat !== this.bertahan) continue; const l = u.op ? s.O.find(q => q.id === u.op) : undefined; if (l && l.jenis !== 'tahan') continue; const [x, y] = u.jaga ?? [u.x, u.y]; u.asal = [l?.id ?? (u.jaga && !u.wakil ? -1 : 0), x, y]; }
  }
  /** kembali ke tempatnya di garis sesudah menyerang */
  pulang(u: Korps) {
    const q = u.asal, s = this.s; if (!q || !s.uMap.has(u.id)) return; u.asal = undefined; const o = q[0] > 0 ? s.O.find(k => k.id === q[0]) : undefined; if (!s.own(q[1], q[2], u.nat)) return;
    if (o) { o.unit.push(u.id); u.op = o.id; } else u.wakil = q[0] >= 0; u.jaga = [q[1], q[2]]; if (u.keadaan !== 'mundur') u.keadaan = 'garis'; u.jalur = null;
  }
  /** perintah baru menghapus ingatan lama. `lepas`: pemain melepasnya kembali ke garis, jadi ia boleh pergi lebih jauh dari tempatnya */
  lupa(u: Korps, lepas = false) { u.asal = undefined; u.wakil = undefined; u.sempit = undefined; u.rumah = lepas && this.S.pos && u.nat === this.bertahan && u.nat === this.s.pemain ? [Math.round(u.x), Math.round(u.y), this.S.pos * 3] : undefined; }
  /** Fajar: serangan malam selesai dan satuannya pulang ke garis, kecuali pemain memilih meneruskannya. */
  private fajar() { const s = this.s; let n = 0; for (const o of [...s.O]) if (o.nat === this.bertahan && o.jenis === 'serang' && o.malam && !o.terus) { s.batalkan(o.id); n++; } if (n && s.pemain === this.bertahan) this.warta('Kembali ke garis sebelum terang'); }
  private inti = new Uint8Array(0); private parit = new Map<number, number>();
  /** Tanah pihak bertahan yang tersambung ke gerbang lewat jalan selebar sedikitnya tiga sel: sel yang bukan garis depan, disebar dari gerbang. */
  private tanahInti() { const { D, M } = this.s, g = D.gw, l = this.inti.length === D.n ? this.inti.fill(0) : this.inti = new Uint8Array(D.n), q: number[] = []; for (const k of this.gerbang) if (k.nat === this.bertahan && this.s.kawan(k.nat, M.milik[k.s])) for (const j of [k.s, ...M.d8.map(d => k.s + d)]) if (D.walk[j] && !l[j] && this.s.kawan(k.nat, M.milik[j])) { l[j] = 1; q.push(j); } for (let z = 0; z < q.length; z++) for (const d of [1, -1, g, -g]) { const j = q[z] + d; if (!l[j] && D.walk[j] && M.diFront[j] < 0 && this.s.kawan(this.bertahan, M.milik[j])) { l[j] = 1; q.push(j); } } return l; }
  /** tanah yang sudah terputus dari gerbang atau dermaga pemiliknya. Dihitung sering, karena perhitungan bekal datang terlambat dan kantong kosong sempat tampak sebagai lubang */
  buntu: Uint8Array; private cekBuntu = 0;
  private hitungBuntu() {
    const s = this.s, { D, M } = s, g = D.gw, m = M.milik, B = this.buntu, l = this.lihat.length === D.n ? this.lihat.fill(0) : this.lihat = new Uint8Array(D.n); this.cekBuntu = s.hari + .08; B.fill(0);
    for (const k of [...this.gerbang, ...this.pasokan]) for (const a of [k.s, ...M.d8.map(d => k.s + d)]) { if (!D.walk[a] || l[a] || !s.kawan(k.nat, m[a])) continue; const q = [a]; l[a] = 1; for (let z = 0; z < q.length; z++) for (const d of [1, -1, g, -g]) { const j = q[z] + d; if (!l[j] && D.walk[j] && s.kawan(k.nat, m[j])) { l[j] = 1; q.push(j); } } }
    for (let i = 0; i < D.n; i++) if (D.walk[i] && !l[i] && m[i]) B[i] = [g + 1, g - 1, 1 - g, -g - 1].some(d => l[i + d] && m[i + d] === m[i]) ? 2 : 1; // 2 = tersambung lewat sudut: belum terputus, tetapi tidak menjalar dari sana
  }
  private lihat = new Uint8Array(0);
  /** penyerang menginjak sel ini dari sisinya, bukan dari sudut: yang direbut lewat sudut langsung terputus dan kembali lagi */
  bersisi(i: number, a: number) { const { M, D } = this.s; for (const o of [1, -1, D.gw, -D.gw]) if (this.buntu[i + o] !== 2 && this.s.kawan(M.milik[i + o], a)) return true; return false; }
  /** lawan di sebelah sel terputus, yang tanahnya sendiri tersambung: dua kantong bersebelahan tidak saling menutup bolak-balik. `sisi`: hanya yang bersisian, karena sel yang tersambung lewat sudut saja akan kembali sebagai serpihan */
  penutup(i: number, d: number, sisi = false) { const { M, D } = this.s; for (const o of sisi ? [1, -1, D.gw, -D.gw] : M.d8) { const j = i + o, m = M.milik[j]; if (m && (sisi ? !this.buntu[j] : this.buntu[j] !== 1) && this.s.musuh(m, d)) return m; } return 0; }
  /** Tiap seperempat hari: satuan tanpa perintah terikat di sekitar tempatnya, dan yang tinggal tersambung lewat leher sempit mundur sebelum menjadi pulau di tengah tanah lawan. */
  private awasi() {
    const s = this.s, S = this.S, X = this.X, b = this.bertahan; if (s.hari < (X.awas ?? 0)) return; X.awas = s.hari + .25; const kita = s.U.filter(u => u.nat === b), main = s.pemain === b;
    if (S.pos && main) for (const u of kita) { if (u.op || u.jaga || u.keluar || u.jalur || u.keadaan !== 'garis') { if (!u.jalur) u.rumah = undefined; continue; } const r = u.rumah; if (!r || s.enggan(u, u.x, u.y) || !s.own(r[0], r[1], b)) u.rumah = [Math.round(u.x), Math.round(u.y), r?.[2] ?? S.pos]; }
    if (!S.leher) return; const l = this.tanahInti(), g = s.D.gw, M = s.M;
    for (const u of kita) {
      if (u.keluar || u.jalur || u.keadaan === 'mundur' || u.keadaan === 'laut') { u.sempit = undefined; continue; } if (u.op && s.O.find(o => o.id === u.op)?.jenis !== 'tahan') continue;
      const c = s.sel(u.x, u.y); let aman = false; for (let y = -3; y <= 3 && !aman; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10 && l[c + y * g + x]) { aman = true; break; }
      if (aman) { u.sempit = undefined; continue; } u.sempit = (u.sempit ?? 0) + .25; if (u.sempit < S.leher || main && u.jaga && !u.op && !u.wakil) continue;
      const T = this.parit; T.clear(); T.set(c, -1); const q = [c], ada: number[] = []; for (let z = 0; z < q.length && ada.length < 45; z++) for (const d of [1, -1, g, -g]) { const j = q[z] + d; if (T.has(j) || !s.D.walk[j] || !s.kawan(b, M.milik[j])) continue; T.set(j, q[z]); q.push(j); if (l[j] && ![-3, 3, -3 * g, 3 * g].some(e => M.diFront[j + e] >= 0)) ada.push(j); } const t = ada.length ? ada[u.id * 17 % ada.length] : -1; // disebar, supaya yang mundur bersama tidak bertumpuk di satu titik
      if (t < 0) { if (s.apakahTerkepung(u) && !(this.gelap && this.susup(u, l)) && u.jaga) s.bebaskan(u); continue; } // sudah terputus: malam menyusup keluar, siang menerobos menurut penilaiannya sendiri
      s.pindahkan(u, (t % g + .5) * 10, (((t / g) | 0) + .5) * 10); u.wakil = true; if (main) s.kej.push({ t: 'niat', u: u.id, niat: 'lolos', x: u.x, y: u.y, nat: u.nat });
    }
  }

  /** Satuan yang terputus tercerai menjadi regu-regu dan menyusup lewat kampung di malam hari ke tanah kawan terdekat. Sebagian orangnya tercecer. */
  private susup(u: Korps, inti: Uint8Array): boolean {
    const s = this.s, D = s.D, g = D.gw, c = s.sel(u.x, u.y), M = s.M; let t = -1, bd = 60 * 60; const x0 = c % g, y0 = (c / g) | 0;
    for (let y = Math.max(3, y0 - 60); y < Math.min(D.gh - 3, y0 + 60); y++) for (let x = Math.max(3, x0 - 60); x < Math.min(g - 3, x0 + 60); x++) { const j = y * g + x, d = (x - x0) ** 2 + (y - y0) ** 2; if (d < bd && inti[j] && ![-3, 3, -3 * g, 3 * g].some(e => M.diFront[j + e] >= 0)) { bd = d; t = j; } }
    if (t >= 0) for (const d of [4 + 4 * g, -4 + 4 * g, 6, -6, 5 * g]) if (u.id % 5 === [4 + 4 * g, -4 + 4 * g, 6, -6, 5 * g].indexOf(d) && inti[t + d]) { t += d; break; }
    const r = t < 0 ? null : s.K.cari(u.x, u.y, (t % g + .5) * 10, (((t / g) | 0) + .5) * 10, () => true, false); if (!r) return false;
    s.bebaskan(u); u.jalur = r.p; u.jl = 0; u.keadaan = 'jalan'; u.evak = true; u.sempit = undefined; const h = u.men * .22; u.men -= h; u.gugur += h * .5; s.N[u.nat].gugur += h * .5; s.N[u.nat].tertawan += h * .5; u.org = Math.max(.15, u.org - .2);
    if (u.nat === s.pemain) this.warta(`${u.nama} menyusup keluar dari kepungan`, u.x, u.y); return true;
  }

  // ------------------------------------------------------------ tempur
  tekan() { return this.tekanN; }
  dayaTank(i: number) { return this.tank[i]; }
  milisi(d: number) { return this.milisiN[d]; }
  /** Laju menurut keunggulan setempat. `op`: penyerang utamanya sedang beroperasi, jadi garis setara pun terkikis pelan. */
  deras(r: number, op: boolean) { const S = this.S, k = op && S.rayap > 0 ? S.rayap * Math.max(0, Math.min(1, (r - S.rayapDari) / (1 - S.rayapDari))) : 0; return r <= 1 ? k : k + (1 - k) * Math.min(1, Math.pow((r - 1) / S.jenuh, S.pangkat)); }
  /** Pengali laju sel: hujan, dan sel sulit (sungai, tambak) yang sudah terjepit penyerang tidak bertahan sebagai pita tipis di belakang garis. */
  laju(i: number, a: number) { const { D, M } = this.s; let v = this.S.maju * this.lajuHujan * (this.gelap && a === this.menyerang ? this.A.malam!.laju : 1); if (D.laju[i] < .5) { let w = 0; for (const q of M.d8) { const j = i + q; if (D.walk[j] && this.s.kawan(a, M.milik[j])) w++; } if (w >= 5) v *= Math.min(6, .6 / D.laju[i]); } return v; }
  private susunUmum() {
    const R = this.A.serang; if (!R || !this.S.sapu) return; let ax = 0, ay = 0; for (const q of R.sektor) { const e = q.poros[q.poros.length - 1]; ax += e[0] - q.poros[0][0]; ay += e[1] - q.poros[0][1]; } const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L;
    this.X.umum = { a: [ax, ay], t: R.sektor.map(q => { const [x, y] = titik(q.poros, this.capaian(q.poros, this.menyerang)); return [x * -ay + y * ax, x * ax + y * ay] as [number, number]; }).sort((a, b) => a[0] - b[0]) };
  }
  /** laju patroli di sel tanpa satuan bertahan; 0 bila selnya masih di depan garis umum */
  patroli(i: number, d: number): number {
    const G = this.X.umum; if (d !== this.bertahan || !G || !G.t.length) return 0; const g = this.s.D.gw, x = (i % g + .5) * 10, y = (((i / g) | 0) + .5) * 10, v = x * -G.a[1] + y * G.a[0], u = x * G.a[0] + y * G.a[1], t = G.t, n = t.length - 1; let b: number;
    if (v <= t[0][0]) b = t[0][1] - (t[0][0] - v) * .3; else if (v >= t[n][0]) b = t[n][1] - (v - t[n][0]) * .3; else { let k = 1; while (t[k][0] < v) k++; const f = (v - t[k - 1][0]) / (t[k][0] - t[k - 1][0] || 1); b = t[k - 1][1] + (t[k][1] - t[k - 1][1]) * f; }
    const x0 = i % g, y0 = (i / g) | 0, w = (c: number) => this.s.D.riak[c] || 1; b += ((w(i) + w(i - 1) + w(i + 1) + w(i - g) + w(i + g)) / 5 - 1) * 60 + 22 * Math.sin(x0 * .19 + 1.3 * Math.sin(y0 * .11)); // tepinya mengikuti kerutan tanah, bukan penggaris
    const q = (b - 10 - u) / 40; return q <= 0 ? 0 : this.S.sapu * Math.min(1, q) * Math.max(.2, this.s.D.laju[i]) * this.lajuHujan;
  }
  private satuanDi = new Set<number>();
  /**
   * Sel penyambung dua bagian tanah. Bila salah satu bagiannya kecil dan tidak berisi satuan, sambungannya ditahan dulu sampai ujungnya kosong:
   * tonjolan surut dari ujungnya, tidak putus di pangkal lalu tertinggal sebagai lubang. Mengepung satuan tetap bisa.
   */
  leher(i: number, d: number, dijaga: boolean): number {
    const { D, M } = this.s, g = D.gw, m = M.milik, o = [-g, 1 - g, 1, g + 1, g, g - 1, -1, -g - 1], punya = (q: number) => m[i + o[q & 7]] === d, cabang: number[] = [];
    for (let k = 0; k < 8; k += 2) if (punya(k) && !(punya(k + 1) && punya(k + 2))) cabang.push(i + o[k]); if (cabang.length < 2) return 1;
    for (const a of cabang) { const l = new Set([i, a]), q = [a]; let isi = false; for (let z = 0; z < q.length && q.length < 220 && !isi; z++) { isi = this.satuanDi.has(q[z]); for (let k = 0; k < 8; k += 2) { const j = q[z] + o[k]; if (m[j] === d && !l.has(j)) { l.add(j); q.push(j); } } } if (!isi && q.length < 220) { const S = this.X.surut ??= {}; for (const j of q) S[j] = this.s.hari + .4; return .03; } }
    return dijaga ? 1 : .06;
  }
  /** laju surutnya tonjolan kosong yang tinggal tersambung satu sel; 0 = tidak sedang surut */
  surut(i: number) { return this.X.surut && this.X.surut[i] >= this.s.hari ? 6 * this.S.tutup : 0; }
  /** pengali pertahanan sel: tanah yang baru direbut belum kokoh */
  tahan(i: number) { const S = this.S; return S.rapuh < 1 && this.s.hari - this.s.M.direbut[i] < S.rapuhLama ? S.rapuh : 1; }
  /** tambahan perlindungan satuan yang diperintahkan menahan di garis yang disiapkan */
  lindung(u: Korps) { return u.nat !== this.bertahan ? 0 : u.jaga && !u.wakil ? this.kubu[this.s.sel(u.x, u.y)] : u.op ? 0 : this.S.sendiri - 1; }
  kaliLawan() { const q = this.A.sulit ?? [.85, 1, 1.15], v = this.s.sulit; return (v < .8 ? q[0] : v < 1.2 ? q[1] : q[2]) * (this.s.aturan?.kuat ?? 1); }
  /** pengali korban: menyerang di siang hari berarti terlihat oleh meriam kapal, artileri, dan pesawat */
  terbuka(u: Korps) { return this.A.malam && !this.gelap && u.nat === this.bertahan && this.menyerbu(u) ? this.A.malam.terbuka : 1; }
  /** sedang ikut serangan. Menggores garis pertahanan juga sebuah operasi, tetapi bukan menyerang */ private menyerbu(u: Korps) { return !!u.op && this.s.O.find(o => o.id === u.op)?.jenis !== 'tahan'; }
  /** serangan malam pihak yang mengenal kampungnya */
  kejut(u: Korps) { return this.gelap && u.nat === this.bertahan && this.menyerbu(u) ? this.A.malam!.kejut ?? 1 : 1; }
  batasOrg(u: Korps) { return Math.max(u.org, 1 - this.S.beratLetih * (u.letih ?? 0)); }

  // ------------------------------------------------------------ tembakan bantuan
  /** Keadaan dukungan satu pihak, untuk tombol dan NPC. `siap`: hari permainan sampai bisa dipakai lagi. */
  daftarDukungan(nat: number) { const s = this.s, kode = NEGARA[nat].kode; return (this.A.dukungan ?? []).filter(d => d.pihak === kode).map(d => { const z = this.X.tembak[d.id] ??= { sisa: d.jumlah, siap: 0 }, k = d.kota ? this.tempat(d.kota) : undefined, ada = z.sisa > 0 && (!d.dari || this.hari(d.dari) <= s.hari) && (!d.sampai || this.hari(d.sampai) > s.hari) && (!k || s.kawan(nat, s.M.milik[k.s])); return { d, sisa: z.sisa, ada, siap: Math.max(0, z.siap - s.hari) }; }); }
  private bisa(nat: number, x: number, y: number) { return this.daftarDukungan(nat).filter(q => q.ada && !q.siap && !(this.gelap && q.d.jenis === 'udara') && (!q.d.jangkau || Math.hypot(q.d.di[0] - x, q.d.di[1] - y) <= q.d.jangkau)).sort((a, b) => Math.hypot(a.d.di[0] - x, a.d.di[1] - y) - Math.hypot(b.d.di[0] - x, b.d.di[1] - y)); }
  /** rumah sakit atau penjara di dekat titik ini, atau kosong */ private terlarang(x: number, y: number): string { const L = this.A.larang; return L && this.s.D.kota.find(k => k.jenis && L.jenis.includes(k.jenis) && Math.hypot(k.x - x, k.y - y) < L.r)?.n || ''; }
  /** Alasan tidak bisa menembak ke titik itu (tanpa titik: di mana pun), atau kosong. */
  sebabTembak(nat: number, x?: number, y?: number): string {
    const l = this.daftarDukungan(nat); if (!l.length) return 'Tidak ada tembakan bantuan'; const ada = l.filter(q => q.ada); if (!ada.length) return 'Tembakan bantuan sudah habis'; const siap = ada.filter(q => !q.siap); if (!siap.length) return `Siap lagi dalam ${lama(Math.min(...ada.map(q => q.siap)))}`;
    if (x === undefined || y === undefined) return ''; const b = this.bisa(nat, x, y); return !b.length ? 'Di luar jangkauan' : this.terlarang(x, y) ? `Terlalu dekat ${this.terlarang(x, y)}` : this.s.sasaranUdara(nat, x, y, b[0].d.r) ? '' : 'Tidak ada satuan lawan di sini';
  }
  tembak(nat: number, x: number, y: number, id?: string): boolean {
    const s = this.s, q = this.bisa(nat, x, y).find(z => !id || z.d.id === id); if (!q || this.terlarang(x, y) || !s.sasaranUdara(nat, x, y, q.d.r)) return false; const d = q.d, z = this.X.tembak[d.id], t = d.lama ?? 1; z.sisa--; z.siap = s.hari + d.jeda;
    s.serbuUdara.push({ x, y, nat, sisa: t, r: d.r, tekan: d.tekan ?? .55, rusak: d.rusak ?? 1 }); s.kej.push({ t: 'tembak', id: d.id, jenis: d.jenis, nama: d.nama, nat, dari: d.di, x, y, r: d.r, lama: t }); return true;
  }

  // ------------------------------------------------------------ jalan waktu
  langkah(dt: number) {
    const S = this.S, s = this.s; this.keluarkan(); if (this.X.surut) for (const k in this.X.surut) if (this.X.surut[k] < s.hari) delete this.X.surut[k];
    this.satuanDi.clear(); for (const u of s.U) this.satuanDi.add(s.sel(u.x, u.y)); const lalu = this.gelap; this.gelap = !!this.A.malam && waktu(s.tanggal) === 'malam'; if (lalu && !this.gelap) this.fajar(); if (s.hari >= this.cekBuntu) this.hitungBuntu(); this.awasi();
    if (this.A.malam && !this.gelap && s.pemain === this.bertahan && !this.X.sudah.includes('siang') && s.U.some(u => u.nat === s.pemain && u.tempur > .2 && this.menyerbu(u))) { this.X.sudah.push('siang'); this.warta('Menyerang siang hari mahal: meriam dan pesawat lawan melihat kita. Malam lebih aman'); }
    if (!S.letihNaik) return; const dekat = s.M;
    for (const u of s.U) { const l = u.letih ?? 0, v = u.tempur > .06 ? l + dt * S.letihNaik * Math.min(1, u.tempur * 1.5) * (this.menyerbu(u) ? 1.25 : 1) + (u.nat === this.bertahan && this.menyerbu(u) ? dt * S.letihSerang : 0) : l - dt * S.letihTurun * u.sup * (dekat.diFront[s.sel(u.x, u.y)] >= 0 ? .3 : 1); u.letih = Math.max(0, Math.min(1, v)); }
  }
  /** pekerjaan harian; true berarti pertempuran sudah berakhir */
  harian() { this.cuaca(); this.lepasGoresan(); this.susunUmum(); this.jadwal(); this.nilaiGaris(false); }
  /** Garis pertahanan yang sebagian besarnya sudah di tangan lawan bukan garis lagi. Satuannya tetap menjaga tempatnya sampai diperintah lain. */
  private lepasGoresan() { const s = this.s; for (const o of [...s.O]) { if (o.jenis !== 'tahan' || o.nat !== this.bertahan) continue; let n = 0, m = 0; for (const [x, y] of o.p) { const c = s.sel(x, y); if (!s.D.walk[c]) continue; m++; if (s.kawan(o.nat, s.M.milik[c])) n++; } if (n < m * .4) { if (s.pemain === o.nat) { const g = this.garisDi(o.p), h = this.A.garis.find((q, i) => (!g || i > this.A.garis.indexOf(g)) && this.X.jatuh[q.nama] === undefined && this.porsiLepas(i) < .4), t = titik(o.p, o.len / 2); s.kej.push({ t: 'lepas', nama: g?.nama ?? '', ke: h?.nama ?? '', x: t[0], y: t[1] }); } s.batalkan(o.id); } } }
  private cuaca() { this.lajuHujan = 1; for (const h of this.A.hujan ?? []) if (this.hari(h.dari) <= this.s.hari && this.hari(h.sampai) > this.s.hari) this.lajuHujan = Math.min(this.lajuHujan, h.laju); }
  private jadwal() {
    const s = this.s, X = this.X; const masuk = (nat: number, l: Letak) => { const k = this.tempat(l.kota, nat); if (!k || !s.kawan(nat, s.M.milik[k.s])) return false; const a = s.U.length; s.susunLetak(nat, [{ ...l, kota: k.n }]); const n = s.U.length - a; if (nat === this.bertahan) { X.ikut += n; if (this.S.pos && s.pemain === nat && s.hari > .5) for (const u of s.U.slice(a)) this.keCadangan(u); } return n > 0; };
    for (const [i, q] of (this.A.datang ?? []).entries()) {
      const id = `d${i}`; if (X.sudah.includes(id) || this.hari(q.tgl) > s.hari) continue; X.sudah.push(id); if (this.hari(q.tgl) < 0) continue; /* sebelum skenario dimulai: sudah masuk susunan awal */ const nat = idN(q.pihak); if (nat < 1 || q.npc && s.N[nat].pemain) continue; let n = 0; for (const l of q.satuan) if (masuk(nat, l)) n++; else X.tunda.push({ pihak: q.pihak, l });
      if (n && s.hari > .5) { const k = this.tempat(q.satuan[0].kota, nat); this.warta(q.teks ?? `${q.satuan[0].nama ?? 'Bala bantuan'} tiba di ${k?.n ?? ''}`, k?.x, k?.y); }
    }
    if (X.tunda.length) X.tunda = X.tunda.filter(q => !masuk(idN(q.pihak), q.l)); // gerbangnya sedang di tangan lawan: menunggu di luar kota
    for (const [i, q] of (this.A.pergi ?? []).entries()) {
      const id = `p${i}`; if (X.sudah.includes(id) || this.hari(q.tgl) > s.hari) continue; X.sudah.push(id); if (this.hari(q.tgl) < 0) continue; const nat = idN(q.pihak); if (nat < 1 || q.npc && s.N[nat].pemain) continue; const awal = q.satuan.split('|'), uu = s.U.filter(u => u.nat === nat && awal.some(a => u.nama.startsWith(a))), k = this.tempat(q.lewat, nat); if (!k) continue; this.titikNama.set(k.n, k);
      for (const u of uu) this.tarik(u, k.n); if (uu.length && q.teks) this.warta(q.teks, k.x, k.y);
    }
    for (const [i, q] of (this.A.warta ?? []).entries()) { const id = `w${i}`; if (X.sudah.includes(id) || this.hari(q.tgl) > s.hari) continue; X.sudah.push(id); if (this.hari(q.tgl) >= 0) this.warta(q.teks, q.di?.[0], q.di?.[1]); }
  }
  /** yang baru datang menunggu di garis bernama terdekat yang masih dipegang, siap dipilih */
  private keCadangan(u: Korps) { let b: XY | null = null, bd = 1e9; this.A.garis.forEach((q, i) => { if (this.porsiLepas(i) > .3) return; const p = titik(q.p, panjang(q.p) * (.2 + .6 * (u.id * .381966 % 1))), d = Math.hypot(p[0] - u.x, p[1] - u.y); if (d < bd) { bd = d; b = p; } }); if (b) { this.s.pindahkan(u, b[0], b[1]); u.wakil = true; } }
  /** garis bernama yang diikuti sebuah goresan, bila sebagian besar titiknya jatuh di barikadenya */
  garisDi(p: XY[]): GarisNama | null {
    let b: GarisNama | null = null, bv = .6; for (const q of this.A.garis) { let n = 0; for (const [x, y] of p) { let d = 1e9; for (let i = 1; i < q.p.length; i++) { const [ax, ay] = q.p[i - 1], dx = q.p[i][0] - ax, dy = q.p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } if (d < 45) n++; } const v = n / Math.max(1, p.length); if (v > bv) { bv = v; b = q; } } return b;
  }
  /** bagian garis bernama yang di tangan lawan pihak bertahan */
  porsiLepas(i: number) { const s = this.s, c = this.selGaris[i]; let n = 0; for (const j of c) if (s.musuh(this.bertahan, s.M.milik[j])) n++; return c.length ? n / c.length : 0; }
  private nilaiGaris(diam: boolean) {
    const s = this.s; this.A.garis.forEach((q, i) => {
      const v = this.porsiLepas(i), p = q.porsi ?? .6, ada = this.X.jatuh[q.nama] !== undefined; if (v >= p === ada || ada && v > p * .5) return; // direbut kembali baru berarti bila sebagian besar garisnya pulih
      const [x, y] = titik(q.p, panjang(q.p) / 2); if (ada) delete this.X.jatuh[q.nama]; else this.X.jatuh[q.nama] = s.hari; if (!diam) s.kej.push({ t: 'garis', nama: q.nama, jatuh: !ada, x, y });
    });
  }

  // ------------------------------------------------------------ akhir
  /** sebab pertempuran berakhir, atau kosong */
  private usai(): HasilLaga['sebab'] | '' {
    const s = this.s, X = this.X, kita = s.U.some(u => u.nat === this.bertahan), nanti = (this.A.datang ?? []).some((q, i) => q.pihak === this.A.bertahan && !X.sudah.includes(`d${i}`)) || X.tunda.some(q => q.pihak === this.A.bertahan);
    if (s.hari >= this.hari(this.A.akhir)) return 'tanggal'; if (!kita && X.selamat.length) return 'keluar'; if (!kita && !nanti) return 'habis'; const lw = s.U.some(u => u.nat === this.menyerang);
    const ak = this.A.garis.filter(q => q.dinilai !== false).pop(), j = ak && X.jatuh[ak.nama]; if (this.A.susul !== undefined && j !== undefined && s.hari - j >= this.A.susul) return 'kuasai';
    if (!lw && s.hari > 2 && !(this.A.datang ?? []).some((q, i) => q.pihak === this.A.menyerang && !X.sudah.includes(`d${i}`))) return 'kuasai'; return s.M.luas[this.bertahan] < 14 || s.M.luas[this.menyerang] < 14 ? 'kuasai' : '';
  }
  /** Rekaman pertempuran sampai saat ini; dipakai layar akhir dan bisa dibaca kapan saja. */
  hitungHasil(sebab: HasilLaga['sebab'] = 'tanggal'): HasilLaga {
    const s = this.s, X = this.X, p = s.N[this.bertahan], garis = this.A.garis.filter(q => q.dinilai !== false).map(q => { const h = X.jatuh[q.nama] ?? (sebab === 'keluar' || sebab === 'habis' ? s.hari : undefined), sj = q.sejarah ? this.hari(q.sejarah) : undefined; return { nama: q.nama, jatuh: h === undefined ? null : this.tgl(h).toISOString(), sejarah: q.sejarah ?? null, selisih: sj === undefined || h === 0 ? 0 : Math.round(this.nyata((h ?? s.hari) - sj) * 10) / 10, kira: q.yakin === false }; });
    const ag = this.A.garis.filter(q => q.dinilai !== false), ak = ag[ag.length - 1], hj = ak ? X.jatuh[ak.nama] ?? s.hari : s.hari, kota = s.U.filter(u => u.nat === this.bertahan), pegang = !ak || X.jatuh[ak.nama] === undefined, aman = kota.filter(u => (pegang || !!u.keluar) && !s.apakahTerkepung(u) && !!this.gerbangDekat(u)), selamat = X.selamat.length + aman.length, ikut = Math.max(1, X.ikut), W = this.A.nilai ?? { hari: 4, selamat: 40, patokan: .5 }, sj = garis.filter(q => q.sejarah), sel = sj.length ? sj.reduce((a, q) => a + q.selisih, 0) / sj.length : 0;
    const nilai = Math.round(Math.max(0, Math.min(100, 50 + W.hari * sel + W.selamat * ((selamat + .5 * (kota.length - aman.length)) / ikut - W.patokan))));
    return { sebab, garis, hari: Math.round(this.nyata(hj) * 10) / 10, hariSejarah: ak?.sejarah ? Math.round(this.nyata(this.hari(ak.sejarah)) * 10) / 10 : 0, satuanSelamat: selamat, satuanHilang: X.hilang.filter(q => q.nat === this.bertahan).length, satuanIkut: X.ikut, satuanDiKota: kota.length - aman.length, jiwaSelamat: X.selamat.reduce((a, q) => a + q.men, 0) + aman.reduce((a, u) => a + u.men, 0), jiwaGugur: p.gugur, jiwaTertawan: p.tertawan, gugurLawan: s.N[this.menyerang].gugur, nilai, banding: sel > 1 ? 'lebih lama' : sel < -1 ? 'lebih singkat' : 'setara' };
  }
  /** menang di sini berarti bertahan sedikitnya selama sejarah, atau nilainya di atas patokan; tidak ada kota yang "dimenangkan" */
  cekAkhir() { const s = this.s; if (s.usai !== null || this.X.hasil) return; const e = this.usai(); if (!e) return; const h = this.X.hasil = this.hitungHasil(e); s.usai = s.pemain === this.menyerang ? h.nilai < 50 : h.nilai >= 50; if (s.pemain >= 0) s.kej.push({ t: 'akhir', menang: s.usai }); }

  // ------------------------------------------------------------ jenderal NPC
  pikir(n: Negara) { if (this.X.hasil) return; n.pikir = .5; this.susunUmum(); if (n.id === this.menyerang && this.A.serang) this.pikirSerang(n); else if (n.id === this.bertahan) this.pikirTahan(n.id); }
  /** jauhnya poros yang sudah dikuasai bersambung dari pangkalnya */
  private capaian(p: XY[], nat: number) { const s = this.s, L = panjang(p); let d = 0; for (let q = 0; q <= L; q += 5) { const [x, y] = titik(p, q), c = s.sel(x, y); if (!s.D.walk[c]) continue; if (!s.kawan(nat, s.M.milik[c])) break; d = q; } return d; }
  private dekat(nat: number, x: number, y: number, r: number) { const s = this.s; let v = 0; for (const u of s.U) if (s.musuh(nat, u.nat)) { const q = 1 - ((u.x - x) ** 2 + (u.y - y) ** 2) / (r * r); if (q > 0) v += s.daya(u) * (1 + .4 * u.parit + this.lindung(u)) * Math.sqrt(q); } return v; }
  private pikirSerang(n: Negara) {
    const s = this.s, id = n.id, R = this.A.serang!, X = this.X; let T0 = R.tahap[0]; for (const t of R.tahap) if (this.hari(t.sejak) <= s.hari) T0 = t; let jalan = 0; const maks = R.maks ?? 5, kj = R.kejar ?? 0;
    const st = R.sektor.map((q, i) => { const z = X.sektor[i] ??= { op: 0, nanti: 0, capai: 0, mundur: 0 }, L = panjang(q.poros), d = this.capaian(q.poros, id), o = z.op ? s.O.find(k => k.id === z.op) : undefined; return { q, z, L, d, o }; });
    for (const k of st) {
      const { z, o, d } = k; if (z.op && !o) { z.op = 0; z.nanti = s.hari + T0.jeda * s.R.r(.8, 1.2) * (1 - kj * Math.max(-1, Math.min(1, ((z.org ?? .7) - .7) / .2))); z.capai = Math.max(z.capai, d); }
      if (z.kena && (!o || !this.gelap)) z.kena = undefined;
      if (o && this.gelap && R.malam && s.hari - o.lahir > .5 && s.hari >= (z.kebal ?? 0) && s.O.some(q => q.nat === this.bertahan && q.jenis === 'serang' && q.unit.length > 1 && q.unit.filter(i => { const u = s.uMap.get(i)!; return u.tempur > .15 && Math.hypot(u.x - o.ux, u.y - o.uy) < 95; }).length > 1)) { // dipukul di malam hari dan pukulannya terasa: langkahnya dihentikan dan disusun ulang siang nanti
        const uu = o.unit.map(i => s.uMap.get(i)!).filter(Boolean), org = uu.reduce((a, u) => a + u.org, 0) / Math.max(1, uu.length); z.kena ??= [org, o.maju];
        if (z.kena[0] - org >= .1 || z.kena[1] - o.maju > 12) { const x = o.ux, y = o.uy; z.kena = undefined; s.batalkan(o.id); z.op = 0; z.capai = Math.max(z.capai, d); z.nanti = s.hari + R.malam / (1 + .35 * z.mundur++); z.kebal = s.hari + (R.kebal ?? 0); if (s.pemain === this.bertahan) { let n = '', bd = 130; for (const k of s.D.kota) { const e = Math.hypot(k.x - x, k.y - y); if (e < bd) { bd = e; n = k.n; } } this.warta(`Serangan lawan ${n ? `di ${n} ` : ''}tertunda sehari`, x, y); } continue; }
      }
      if (o) { const uu = o.unit.map(i => s.uMap.get(i)!).filter(Boolean), org = uu.reduce((a, u) => a + u.org, 0) / Math.max(1, uu.length); z.org = org; if (org < .34 || s.hari - o.lahir > 14) { s.batalkan(o.id); z.op = 0; z.nanti = s.hari + T0.jeda * 1.5; continue; } jalan++; this.dukung(id, o); }
      else if (d < z.capai - 18) { z.capai = d; z.nanti = Math.max(z.nanti, s.hari) + T0.jeda * (R.pukul ?? .7) / (1 + .25 * z.mundur++); } // direbut kembali: rencananya disusun ulang
    }
    const jauh = Math.max(...st.map(k => k.d / k.L)), siapU = (u: Korps) => u.nat === id && !u.op && !u.jalur && !u.keluar && u.keadaan === 'garis' && u.org > (R.siap ?? .6) && u.sup > .3 && u.men > u.men0 * .4;
    for (const k of st.filter(q => !q.o && q.d < q.L - 12 && s.hari >= q.z.nanti).sort((a, b) => a.d / a.L - b.d / b.L)) {
      if (jalan >= T0.serentak) break; const { q, z, d, L } = k, ujung = titik(q.poros, d), depan = titik(q.poros, Math.min(L, d + 45)); if (d / L > jauh - .02 && st.some(w => w !== k && !w.o && w.d / w.L < d / L - .12)) continue; // yang paling depan menunggu sayapnya
      const lawan = this.dekat(id, depan[0], depan[1], 120) * Math.sqrt(s.D.tahan[s.sel(depan[0], depan[1])] || 1), calon = s.U.filter(siapU).map(u => ({ u, d: Math.hypot(u.x - ujung[0], u.y - ujung[1]) - (u.tipe === 'arm' ? 80 * (this.tank[s.sel(depan[0], depan[1])] - .5) : 0) })).filter(v => v.d < 520).sort((a, b) => a.d - b.d);
      const pil: Korps[] = []; let kuat = 0; for (const v of calon) { if (pil.length >= maks || pil.length > 1 && kuat > lawan * 2.2 + .5) break; pil.push(v.u); kuat += s.daya(v.u); } if (!pil.length) continue; const mau = (R.berani ?? 1.3) * Math.max(.45, 1 - .05 * (s.hari - z.nanti));
      if ((kuat + .1) / (lawan + .1) < mau) { this.tembakDepan(id, depan); continue; }
      const lk = T0.langkah * (1 + kj * Math.max(0, 1 - lawan / (kuat * .3 + .01))), p: XY[] = []; for (let e = Math.max(0, d - 35); e < Math.min(L, d + lk); e += 15) p.push(titik(q.poros, e)); p.push(titik(q.poros, Math.min(L, d + lk))); const o = s.serang(id, p, pil.map(u => u.id)); if (!o) continue; o.nama = q.nama; z.op = o.id; jalan++; this.tembakDepan(id, depan);
    }
  }
  private dukung(id: number, o: Operasi) { if (o.diam > 1.5) this.tembakDepan(id, [o.ux + o.dx * 45, o.uy + o.dy * 45]); }
  /** tembakan hanya untuk satuan yang sudah berkubu atau bertumpuk, bukan tiap kali tersedia */
  private tembakDepan(id: number, [x, y]: XY) { const s = this.s, u = s.U.filter(q => s.musuh(id, q.nat) && Math.hypot(q.x - x, q.y - y) < 110 && !this.terlarang(q.x, q.y)).sort((a, b) => b.parit + this.lindung(b) - a.parit - this.lindung(a))[0]; if (u && u.parit + this.lindung(u) > .35) this.tembak(id, u.x, u.y); }

  /** Pertahanan garis demi garis: menahan, menukar yang letih, menyerang balik, mundur selagi utuh, lalu keluar. Bisa dipanggil untuk pemain oleh alat uji. */
  pikirTahan(id: number) {
    const s = this.s, X = this.X, P = this.A.tahan ?? {}, Z = X.tahan, G = this.A.garis; if (Z.ke < 0) Z.ke = Math.max(0, G.findIndex(q => q.nama === P.mulai)); const punya = s.U.filter(u => u.nat === id && !u.keluar && u.keadaan !== 'mundur');
    if (Z.keluar) { for (const u of punya) if (!u.op) this.tarik(u); return; } if (!punya.length) return;
    for (const u of punya) if (s.apakahTerkepung(u) && !u.op && u.jaga) s.bebaskan(u); // yang terputus menerobos menurut penilaiannya sendiri
    const lelah = punya.reduce((a, u) => a + u.org, 0) / punya.length; if (this.porsiLepas(Z.ke) > (P.lepas ?? .3) || lelah < .36 && s.hari - Z.sejak > 4) { Z.sejak = s.hari; if (Z.ke >= G.length - 1) { Z.keluar = true; for (const u of punya) { if (u.op) s.batalkan(u.op); this.tarik(u); } return; } Z.ke++; }
    const g = G[Z.ke].p, L = panjang(g), muka: XY[] = [], bebas = punya.filter(u => !u.op && !s.apakahTerkepung(u)), sehat = bebas.filter(u => u.org > .42 && (u.letih ?? 0) < .75).sort((a, b) => a.id - b.id), n = Math.max(1, Math.min(sehat.length, Math.round(punya.length * (1 - (P.cadangan ?? .25))))); for (let i = 0; i < n; i++) muka.push(this.kedudukan(titik(g, L * (i + .5 + .5 * Math.sin(i * 2.7 + Z.ke)) / n), id));
    const sisa = new Set(bebas), pakai = (u: Korps, x: number, y: number) => { sisa.delete(u); if (!u.jaga || Math.hypot(u.jaga[0] - x, u.jaga[1] - y) > 26) { if (s.own(x, y, id) || s.selKawan(x, y, id, 5) >= 0) s.pindahkan(u, x, y); } };
    for (const [x, y] of muka) { let b: Korps | null = null, bd = 1e9; for (const u of sehat) if (sisa.has(u)) { const d = Math.hypot(u.x - x, u.y - y) - (u.jaga && Math.hypot(u.jaga[0] - x, u.jaga[1] - y) < 30 ? 40 : 0); if (d < bd) { bd = d; b = u; } } if (b) pakai(b, x, y); }
    let i = 0; for (const u of [...sisa]) { const [x, y] = titik(g, L * (++i) / (sisa.size + 1)), k = this.gerbangDekat({ nat: id, x, y }), e = k ? Math.hypot(k.x - x, k.y - y) || 1 : 1; pakai(u, k ? x + (k.x - x) / e * 95 : x, k ? y + (k.y - y) / e * 95 : y); }
    if (P.balik && s.hari - Z.balik > P.balik && s.hari > 3) this.balas(id, punya);
  }
  /** tempat bertahan terbaik di sekitar satu titik garis: gedung atau tepi air, bukan titik hitungan */
  private kedudukan([x, y]: XY, id: number): XY { const s = this.s, g = s.D.gw, c = s.sel(x, y); let b: XY = [x, y], bv = -1; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const j = c + q * g + p; if (!s.D.walk[j] || !s.kawan(id, s.M.milik[j])) continue; const v = s.D.tahan[j] * s.D.riak[j] ** .3 - .03 * (p * p + q * q); if (v > bv) { bv = v; b = [(j % g + .5) * 10, (((j / g) | 0) + .5) * 10]; } } return b; }
  /** serangan balik pendek ke satuan lawan yang baru maju dan belum pulih */
  private balas(id: number, punya: Korps[]) {
    const s = this.s; for (const v of s.U.filter(q => s.musuh(id, q.nat) && q.org < .6 && !q.jalur).sort((a, b) => a.org - b.org).slice(0, 4)) {
      const uu = punya.filter(u => !u.op && u.org > .7 && Math.hypot(u.x - v.x, u.y - v.y) < 190).sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y)).slice(0, 4); if (uu.length < 2) continue; const lawan = this.dekat(id, v.x, v.y, 110); if (uu.reduce((a, u) => a + s.daya(u), 0) < lawan * (this.A.malam && !this.gelap ? 1.9 : 1.3)) continue;
      const a = uu[0], o = s.serang(id, [[a.x, a.y], [(a.x + v.x) / 2, (a.y + v.y) / 2], [v.x, v.y]], uu.map(u => u.id)); if (o) { this.X.tahan.balik = s.hari; this.tembak(id, v.x, v.y); return; }
    }
  }
  pulihkan(X: Tambahan) { this.X = { ...lagaBaru(this.A), ...X }; for (const q of this.A.pergi ?? []) if (X.sudah.length) { const k = this.tempat(q.lewat); if (k) this.titikNama.set(k.n, k); } this.cuaca(); }
  /** kalimat pendek tentang garis yang masih dipegang, untuk kartu dan kabar */
  ringkas() { const X = this.X; return this.A.garis.filter(q => q.dinilai !== false).map(q => ({ nama: q.nama, jatuh: X.jatuh[q.nama] === undefined ? null : tanggal(this.tgl(X.jatuh[q.nama])), sejarah: q.sejarah ? tanggal(new Date(saat(q.sejarah))) : null })); }
}
export const adaLaga = () => !!T.laga;

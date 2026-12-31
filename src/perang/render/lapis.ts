/** Lapisan kanvas di atas peta: kota, panah operasi, angka pasukan di sepanjang garis, pion korps, efek. */
import { lokal, tr, trNama } from '../bahasa/bahasa';
import { halus, koalisi, type Rantai } from '../sim/garis';
import { NEGARA, T as TEATER } from '../sim/negara';
import type { Korps, Operasi, Sim } from '../sim/sim';
import type { Kamera } from './kamera';
import { aksenPihak, AtlasPion, R_RINGKAS, type Bentuk } from './pion';
import { Satuan, type Papan } from './satuan';
import { Efek } from './efek';
import type { Tema } from './peta';
import type { Dunia } from '../sim/dunia';
import { Geografi } from './geografi';
import { RupaKota } from './kota';
import { RupaPulau } from './pulau';
import { orang, satuan } from '../sim/skala';

type P2 = [number, number];
export interface Sketsa { p: P2[]; jenis: 'serang' | 'tahan' | 'gerak'; warna: string; teks: string; nada: string }
/** Tempat satu label di sepanjang garis: s = pecahan panjang, m = pengali jarak dari garis, sisi = +1/-1. Tujuan (T) dinilai sesekali, nilai tampil menyusul tiap bingkai. */
interface Tempat { s: number; m: number; a: number; sisi: number; sT: number; mT: number; aT: number; sisiT: number; cek: number; balik: boolean; baru: boolean }
interface Angka { kx: number; ky: number; /** garis yang tampil, dan garis terbaru yang sedang dikejar */ pts: Float32Array; tuju: Float32Array; n: number; kiri: number; kanan: number; vl: number; vr: number; hidup: number; ada: boolean; pergi: boolean; kA: number; kB: number; aNat: number; bNat: number; ta: Tempat; tb: Tempat }
/** Busur landai (parabola) yang menampung satu teks: titik = M + u*a + n*(c0 + c1*a + c2*a^2 + geser) */
interface Busur { mx: number; my: number; ux: number; uy: number; nx: number; ny: number; c0: number; c1: number; c2: number; geser: number; lipat: number }
interface PanahTampil { id: number; nat: number; sumber: P2[]; p: Float32Array; kum: Float32Array; n: number; LK: number; len: number; m: number; lahir: number; a: number; jml: number; mandek: boolean; /** pangkal tampilan yang dituju (km sepanjang o.len), detik sasaran sudah di tangan kawan, jam periksa */ ekor: number; sampai: number; cekE: number; laut: boolean; milik: boolean; w: number; ada: boolean; t: Tempat }
interface Pos { x: number; y: number; a: number; hidup: boolean; /** seberapa tampak (0 = sembunyi) */ v: number; /** geseran hiasan supaya pion tidak bertumpuk, km: tujuan dan yang tampil */ tx: number; ty: number; ox: number; oy: number; /** papan nomor mundur ke belakang barisan divisinya, km */ mx: number; my: number; /** 0 = pion di darat, 1 = kapal di air */ kapal: number; /** batang kekuatan: tampak, dan apakah korpsnya lemah */ b: number; lemah: boolean }
/** Nama negara: x,y,r yang tampil; tx,ty,tr tujuan; a = tampak. `pindah`: memudar dulu, baru muncul di jangkar baru. */
interface Nama { n: number; /** 0..1 tampak; 0 bila tempatnya dipakai nama yang lebih penting */ s?: number; /** 0 = nama utama, 1 dan 2 = pengulangan di kawasan yang jauh */ k: number; x: number; y: number; r: number; tx: number; ty: number; tr: number; a: number; ada: boolean; pindah: boolean }
export interface Kotak { x: number; y: number; w: number; h: number }
const tempatBaru = (sisi: number, s = .5): Tempat => ({ s, m: 1, a: 0, sisi, sT: s, mT: 1, aT: 1, sisiT: sisi, cek: 0, balik: false, baru: true });
/** Warna panah operasi: milik sendiri, sekutu, musuh. Sengaja lepas dari aksen negara, karena aksen Jerman sama dengan warna garis depan. */
export const WARNA_OPERASI = { milik: '#14a08f', kawan: '#46a85c', musuh: '#cf3757' };
/** biru dan jingga: tetap berbeda untuk semua jenis buta warna */
export const pakaiWarnaOperasi = (aman: boolean) => { Object.assign(WARNA_OPERASI, aman ? { milik: '#2f8fe6', kawan: '#7cc0ee', musuh: '#ef8a1f' } : { milik: '#14a08f', kawan: '#46a85c', musuh: '#cf3757' }); };
export const bentukNegara = (s: Sim, n: number): Bentuk => { const b = s.N[n].blok; if (NEGARA[n].kode === 'SU' || b === 'komintern') return 'kotak'; return b === 'poros' ? 'belah' : 'bulat'; };
const rapi = (n: number) => Math.round(orang(n)).toLocaleString(lokal());

/** pendaratan, atau korps yang dipindahkan ke pulau lain: keduanya menumpang kapal selama di atas air */
const berlayar = (u: Korps) => u.keadaan === 'laut' || u.keadaan === 'jalan' && !!u.jalur;
export class Lapis {
  c: CanvasRenderingContext2D; atlas = new AtlasPion(); satuan = new Satuan(this.atlas); efek = new Efek(); geo = new Geografi(); /** nama, gerbang, api, dan tembakan di peta pertempuran satu kota */ rupa = new RupaKota(); /** konvoi, lapangan terbang, dan ladang minyak di peta kepulauan */ pulau = new RupaPulau();
  private pos = new Map<number, Pos>(); private hilang: { x: number; y: number; t: number; u: Korps }[] = [];
  private angka: Angka[] = []; private aAngka = 0; private rLama: Rantai[] | null = null; private nama: Nama[] = []; private aNama = 9;
  private panahT = new Map<number, PanahTampil>(); private dekatFront = new Map<number, number>();
  pilih: number[] = []; operasi = 0; sketsa: Sketsa | null = null; semuaPion = false; /** layar pilih komando menulis namanya sendiri */ tanpaNama = false; hantu: P2[] | null = null; /** kota tujuan misi yang sedang dikejar */ tujuan: { x: number; y: number; n: string }[] = []; bidik: { x: number; y: number; r: number } | null = null; tema: Tema = 0; t = 0;
  /** Persegi panel dan tombol di atas peta (piksel CSS kanvas), diisi oleh antarmuka. Label menghindar atau memudar di bawahnya. */
  halangan: Kotak[] = []; private tirai: (Kotak & { a: number; ada: boolean })[] = []; /** tepi selatan peta, km */ private KH0: number;
  private kotakNama: [number, number, number, number][] = []; /** pusat pion di layar pada bingkai ini, dan lingkaran-lingkaran label yang sudah ditempatkan */ private pusatPion: number[] = []; private terisi: { q: Tempat; p: number[]; r: number; t: number }[] = [];
  private kepala = new Int32Array(1024); private urutan = new Int32Array(0);
  constructor(public cv: HTMLCanvasElement, private K: Kamera) { this.KH0 = K.KH; this.c = cv.getContext('2d')!; }
  /** ukuran peta berubah: buang semua yang dihitung dari peta lama */
  gantiPeta(D: Dunia) { this.KH0 = D.km[1]; this.reset(); this.satuan.gantiPeta(); this.nama = []; this.geo.pasang(D); this.rupa.pasang(D, import.meta.env.BASE_URL); this.pulau.pasang(D); this.satuan.jalan = this.rupa.aktif ? this.rupa.keJalan : null; }
  /** ukuran umum mengikuti zoom: tebal garis depan, panah, efek */
  get skala() { return this.pulau.aktif ? this.pulau.skala(this.K.z) : Math.max(7, Math.min(44, this.K.z * 26 + 2)); }
  /** Diameter pion dalam piksel CSS. Tumbuh bersama zoom, lalu menyusut terus-menerus menjadi papan nomor saat divisinya terurai. */
  get D() { const e = Satuan.urai(this.K.z); return this.skala * (1 - e) + R_RINGKAS * 2 * e; }
  posisi(u: Korps): P2 { const p = this.pos.get(u.id); return p ? [p.x + p.mx + p.ox, p.y + p.my + p.oy] : [u.x, u.y]; }
  /** 0 = pion berlambang, 1 = papan nomor. Berganti menurut waktu, bukan zoom, supaya nomornya tidak pernah diam setengah bertumpuk. */
  private ringkas = 0;
  /** tempat korps tanpa geseran hiasan */
  private dasar = (u: Korps): P2 => { const p = this.pos.get(u.id); return p ? [p.x, p.y] : [u.x, u.y]; };
  reset() { this.tujuan = []; this.pos.clear(); this.satuan.bersih(); this.hilang = []; this.angka = []; this.rLama = null; this.nama = []; this.aNama = 9; this.panahT.clear(); this.terisi = []; this.efek = new Efek(); this.rupa.medan.kosongkan(); this.pulau.kosongkan(); }
  /** negeri-negeri kecil yang berdekatan: nama dan kota dijarangkan */ private get rapat() { return TEATER.iklim === 'asia' || this.pulau.aktif; }
  private berlayar(s: Sim, u: Korps) { return this.pulau.aktif ? s.berlayar(u) : berlayar(u); }

  gambar(s: Sim | null, dt: number, dpr: number) {
    const { c, K, cv } = this, W = K.W, H = K.H; this.t += dt; const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (!s) return;
    const D = this.D, B = this.skala; this.atlas.mulaiBingkai(); this.halusPosisi(s, dt, D); this.efek.langkah(dt);
    this.kotakNama = []; this.segarTirai(dt); this.pinggir(); if (this.rupa.aktif) this.kotaRapat(s, dt); else { if (!this.tanpaNama) this.namaNegara(s, dt); if (this.pulau.aktif) this.kotaPulau(s, dt); else this.kota(s, W, H); const td = (a: number, b: number, d: number, e: number) => this.teduh(a, b, d, e); this.geo.tandai(c, K, this.tema, this.kotakNama, td, s.tanggal.getUTCFullYear(), this.pionLayar, this.D / 2); this.geo.tulis(c, K, this.tema, this.kotakNama, td, this.nama.map(q => NEGARA[q.n].nama)); }
    if (this.pulau.aktif) this.pulau.bawah(c, K, s, this.tema); else if (s.komando) this.pulau.panahRencana(c, K, s, this.tema); this.efek.gambarBawah(c, (x, y) => K.kePx(x, y), W, H, B, this.tema); this.operasiSemua(s, dt, B);
    this.pion(s, W, H, D, dt, dpr); this.labelPanah(dt, B); if (s.laga) this.rupa.kepung(c, K, s, this.tema, D / 2, u => this.posisi(u)); else this.angkaFront(s, dt, B); // jumlah orang di kota hanya taksiran
    this.tandaTujuan(); if (this.hantu) this.contoh(s, this.hantu, B);
    this.efek.gambar(c, (x, y) => K.kePx(x, y), W, H, B); if (this.rupa.aktif) this.rupa.medan.gambarAtas(c, K, this.tema);
    if (this.sketsa) this.lukisSketsa(this.sketsa, B); if (this.bidik) this.reticle(this.bidik);
  }
  /** Peta kepulauan: kota menurut arti militernya, lalu tanda tempat yang menghindari kota dan pion. */
  private kotaPulau(s: Sim, dt: number) {
    const { c, K, pulau } = this, pion: P2[] = this.pionLayar = [], R = this.D / 2 + 1.5, td = (a: number, b: number, d: number, e: number) => this.teduh(a, b, d, e), tj = this.hantu?.[this.hantu.length - 1] ?? (this.tujuan[0] && [this.tujuan[0].x, this.tujuan[0].y] as P2); for (const u of s.U) { const p = this.pos.get(u.id); if (!p || p.v <= 0 || p.kapal > .5) continue; const q = K.kePx(...this.posisi(u)); if (q[0] > -30 && q[1] > -30 && q[0] < K.W + 30 && q[1] < K.H + 30) pion.push(q); }
    pulau.hemat = this.efek.hemat; pulau.langkah(s, dt, this.efek, this.dasar, u => this.pos.get(u.id)?.kapal ?? 0); pulau.tulisKota(c, K, s, this.tema, this.kotakNama, td, pion, R, tj); pulau.tandaTempat(c, K, s, this.tema, this.kotakNama, td, pion, R);
  }
  /** Peta satu kota: api dan asap di bawah pasukan, lalu nama yang menghindari garis depan, pion, dan kompi. */
  private kotaRapat(s: Sim, dt: number) {
    const { c, K, rupa } = this, M = rupa.medan, R = this.D / 2 + 2, rintang: number[] = [], tj = this.hantu?.[this.hantu.length - 1], ur = Satuan.urai(K.z), rk = Satuan.lebar(K.z) * .55; M.hemat = this.efek.hemat; M.langkah(s, dt, this.efek); M.kilatKapal(); M.gambarBawah(c, K, this.tema);
    for (const u of s.U) { const p = this.pos.get(u.id); if (!p || p.v <= 0) continue; const [x, y] = K.kePx(...this.posisi(u)); if (x < -60 || y < -60 || x > K.W + 60 || y > K.H + 60) continue; rintang.push(x, y, R); if (ur > .4) { const r = this.satuan.rincian(u), q = r?.p ?? []; for (let i = 0; i < q.length; i += 3) if (q[i]) { const [a, b] = K.kePx(q[i], q[i + 1]); rintang.push(a, b, rk); } if (r && r.m[3] > .3) rintang.push(...K.kePx(r.m[0], r.m[1]), rk); } }
    rupa.sorot = this.sketsa?.jenis === 'gerak' || this.pilih.length > 0; rupa.tulis(c, K, s, this.tema, dt, this.kotakNama, (a, b, d, e) => this.teduh(a, b, d, e), rintang, tj ? s.D.kota.find(k => k.x === tj[0] && k.y === tj[1])?.n ?? '' : '');
  }
  private halusPosisi(s: Sim, dt: number, D: number) {
    const k = 1 - Math.exp(-dt * 7), km = 1 - Math.exp(-dt * 3), ur = Satuan.urai(this.K.z); for (const p of this.pos.values()) p.hidup = false;
    for (const u of s.U) { let p = this.pos.get(u.id); if (!p) this.pos.set(u.id, p = { x: u.x, y: u.y, a: 0, hidup: true, v: 0, tx: 0, ty: 0, ox: 0, oy: 0, mx: 0, my: 0, kapal: this.berlayar(s, u) && this.diAir(s, u.x, u.y) ? 1 : 0, b: 0, lemah: false }); p.hidup = true; if (Math.hypot(u.x - p.x, u.y - p.y) > 260) { p.x = u.x; p.y = u.y; p.a = 0; } p.x += (u.x - p.x) * k; p.y += (u.y - p.y) * k; p.a = Math.min(1, p.a + dt * 4); p.v = this.tampak(s, u, D);
      // kapal hanya di atas air: selama masih di darat, korps yang akan berlayar tetap berupa pion dengan kolomnya
      const layar = p.kapal > .5; p.kapal = Math.max(0, Math.min(1, p.kapal + (this.berlayar(s, u) && this.diAir(s, p.x, p.y) ? dt : -dt) / .3)); if (layar && p.kapal <= .5) { this.satuan.mendarat(u, p.x, p.y); if (this.pulau.aktif && s.D.walk[s.sel(p.x, p.y)]) this.pulau.mendarat(p.x, p.y, u.nat); }
      const md = p.kapal > 0 ? 0 : this.satuan.mundur(u) * ur; p.mx += (u.hx * md - p.mx) * km; p.my += (u.hy * md - p.my) * km;
    }
    for (const [i, p] of this.pos) if (!p.hidup) this.pos.delete(i); this.renggang(s, dt, D);
  }
  private diAir(s: Sim, x: number, y: number) { return s.D.walk[s.sel(x, y)] === 0; }
  /**
   * Pion yang berdesakan saling menggeser di layar sampai berjarak ~.95D. Murni tampilan: posisi simulasi tidak berubah.
   * Tujuan geseran diteruskan dari bingkai ke bingkai lalu diredam, jadi pion mengalir, tidak bergetar. Tetangga dicari lewat tabel hash.
   */
  private renggang(s: Sim, dt: number, D: number) {
    const { K, kepala } = this, J = .95 * D / K.z, maks = .8 * D / K.z, L: Pos[] = [], id: Korps[] = [], bw = K.W / 2 / K.z + J * 2, bh = K.H / 2 / K.z + J * 2;
    for (const u of s.U) { const p = this.pos.get(u.id)!; if (p.v > 0 && p.kapal < .5 && Math.abs(p.x - K.x) < bw && Math.abs(p.y - K.y) < bh) { L.push(p); id.push(u); } else { p.tx *= .9; p.ty *= .9; } }
    const n = L.length, px = L.map(p => p.x + p.mx), py = L.map(p => p.y + p.my); if (this.urutan.length < n) this.urutan = new Int32Array(n + 64); const urut = this.urutan, X = new Float32Array(n), Y = new Float32Array(n); for (let i = 0; i < n; i++) { X[i] = px[i] + L[i].tx * .97; Y[i] = py[i] + L[i].ty * .97; }
    const kc = (cx: number, cy: number) => (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) & 1023;
    for (let it = 0; it < 3; it++) {
      kepala.fill(-1); for (let i = 0; i < n; i++) { const h = kc(Math.floor(X[i] / J), Math.floor(Y[i] / J)); urut[i] = kepala[h]; kepala[h] = i; }
      for (let i = 0; i < n; i++) {
        const cx = Math.floor(X[i] / J), cy = Math.floor(Y[i] / J);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let j = kepala[kc(cx + a, cy + b)]; j >= 0; j = urut[j]) {
          if (j <= i) continue; let dx = X[j] - X[i], dy = Y[j] - Y[i], d = Math.hypot(dx, dy); if (d >= J) continue;
          if (d < J * .02) { const g = (id[i].id * 7 + id[j].id * 13) % 6.283; dx = Math.cos(g); dy = Math.sin(g); d = 1; const q = J * .22; X[i] -= dx * q; Y[i] -= dy * q; X[j] += dx * q; Y[j] += dy * q; continue; } // tepat bertumpuk: arah tetap per pasangan
          const q = (J - d) * .42 / d; X[i] -= dx * q; Y[i] -= dy * q; X[j] += dx * q; Y[j] += dy * q;
        }
      }
      for (let i = 0; i < n; i++) { const dx = X[i] - px[i], dy = Y[i] - py[i], d = Math.hypot(dx, dy); if (d > maks) { X[i] = px[i] + dx * maks / d; Y[i] = py[i] + dy * maks / d; } }
    }
    const k = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < n; i++) {
      const p = L[i], u = id[i]; let tx = X[i] - px[i], ty = Y[i] - py[i]; const sah = (a: number, b: number) => { const c = s.sel(px[i] + a, py[i] + b); return s.D.walk[c] === 1 && s.kawan(u.nat, s.M.milik[c]); };
      // hiasan tidak boleh memindahkan pion ke tanah lawan atau ke laut
      if (tx * tx + ty * ty > 1 && !sah(tx, ty) && sah(0, 0)) { if (sah(p.tx, p.ty)) { tx = p.tx; ty = p.ty; } else { let q = 3; while (q-- && !sah(tx, ty)) { tx *= .5; ty *= .5; } if (!sah(tx, ty)) tx = ty = 0; } }
      p.tx = tx; p.ty = ty;
    }
    for (const p of this.pos.values()) { p.ox += (p.tx - p.ox) * k; p.oy += (p.ty - p.oy) * k; }
  }
  catatHilang(u: Korps) { const p = this.pos.get(u.id); this.hilang.push({ x: p ? p.x + p.mx + p.ox : u.x, y: p ? p.y + p.my + p.oy : u.y, t: 0, u: { ...u } }); }

  // ------------------------------------------------------------ kota & nama
  /** titik pion di layar bingkai ini; hanya diisi di peta yang membawa rincian geografi */ private pionLayar: P2[] = [];
  private kota(s: Sim, W: number, H: number) {
    const { c, K, tema } = this, z = K.z; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const gelap = tema === 1; const kotak = this.kotakNama;
    const min = z < .24 ? 9000 : z < .34 ? 4200 : z < .5 ? 1700 : z < .8 ? 700 : z < 1.3 ? 250 : 0;
    const ibuK = new Set(s.N.filter(n => n.hidup && n.ibu >= 0).map(n => s.D.kota[n.ibu]));
    const tj = this.hantu?.[this.hantu.length - 1]; // nama kota sasaran contoh ditulis di atas pion, jangan dua kali
    // Asia: kota besarnya menumpuk di beberapa dataran. Di tempat yang masih kosong, kota yang lebih kecil ikut ditulis; namanya naik ke atas pion garnisunnya.
    const asia = TEATER.iklim === 'asia', kecil = asia && z > .26 ? min * .07 : min, ada: P2[] = [], R = this.D / 2 + 1.5, pion: P2[] = this.pionLayar = []; if (asia && z > .26) for (const u of s.U) { const q = K.kePx(...this.posisi(u)); if (q[0] > -30 && q[1] > -30 && q[0] < W + 30 && q[1] < H + 30) pion.push(q); }
    for (const k of s.D.kota) {
      const ibu = ibuK.has(k); if (!ibu && k.p < kecil) continue; if (ibu && z < .2 && k.p < 2500) continue; const [x, y] = K.kePx(k.x, k.y); if (x < -130 || y < -130 || x > W + 130 || y > H + 130) continue; if (asia) { if (!ibu && k.p < min && ada.some(q => Math.abs(q[0] - x) < 92 && Math.abs(q[1] - y) < 62)) continue; ada.push([x, y]); } if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue;
      const besar = k.p > 2500 || ibu; const r = Math.max(1.6, Math.min(6, (besar ? 3.2 : 2.2) * Math.sqrt(z * 1.6)));
      if (gelap) { c.fillStyle = 'rgba(40,34,26,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      else { const g = r * 3.2; c.globalAlpha = .34; c.fillStyle = '#a5b1a2'; c.beginPath(); c.ellipse(x, y, g, g * .8, 0, 0, 7); c.fill(); c.globalAlpha = .9; c.fillStyle = '#dfe5dc'; c.beginPath(); c.arc(x, y, Math.max(1.2, r * .55), 0, 7); c.fill(); c.globalAlpha = 1; }
      if (ibu && z > .26) { c.strokeStyle = gelap ? 'rgba(40,34,26,.7)' : 'rgba(223,229,220,.8)'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.stroke(); }
      if (tj && k.x === tj[0] && k.y === tj[1] || this.tujuan.some(q => q.n === k.n)) continue; const fs = Math.max(10.5, Math.min(besar ? 25 : 18, (besar ? 13.5 : 11) * Math.pow(z / .5, .52))); c.font = `600 ${fs}px "Barlow Condensed"`; const w = c.measureText(trNama(k.n)).width; let dy = y - r; for (const q of pion) if (Math.abs(q[0] - x) < R + w / 2 - 3 && q[1] - R < y - r && q[1] + R > y - r - fs && q[1] - R > y - R * 3.6) dy = Math.min(dy, q[1] - R + 1); const b: [number, number, number, number] = [x - w / 2 - 3, dy - fs, x + w / 2 + 3, dy]; const td = this.teduh(...b); if (td < .02 || kotak.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; if (td > .3) kotak.push(b); c.globalAlpha = td;
      c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = gelap ? 'rgba(246,243,234,.72)' : 'rgba(14,21,22,.62)'; c.strokeText(trNama(k.n), x, dy - 3.5); c.fillStyle = gelap ? '#2a2822' : besar ? '#cfd8d9' : asia ? '#b9c4c5' : '#a3b0b3'; c.fillText(trNama(k.n), x, dy - 3.5); c.globalAlpha = 1;
    }
  }
  private namaNegara(s: Sim, dt: number) {
    const { c, K } = this; this.aNama += dt; if (this.aNama > 3.5) { this.aNama = 0; this.hitungNama(s); }
    const kn = 1 - Math.exp(-dt * 1.4); for (const q of this.nama) { // meluncur hanya di daratan yang sama dan dekat; selebihnya padam, pindah, menyala
      if (q.pindah && q.a <= 0) { q.x = q.tx; q.y = q.ty; q.r = q.tr; q.pindah = false; } q.a = Math.max(0, Math.min(1, q.a + (q.ada && !q.pindah ? dt : -dt) * 2.4)); if (!q.pindah) { q.x += (q.tx - q.x) * kn; q.y += (q.ty - q.y) * kn; q.r += (q.tr - q.r) * kn; }
    }
    this.nama = this.nama.filter(q => q.ada || q.a > 0); const a = Math.max(0, Math.min(1, this.pulau.aktif ? (.34 - K.z) / .09 /* di dekat, yang dibaca satuan dan kotanya */ : (.62 - K.z) / .16)); if (a <= 0) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const asia = this.rapat, besar = (q: Nama) => Math.min(38, q.r * K.z * 2.1 / Math.max(4, trNama(NEGARA[q.n].nama).length) * 1.9), isi: [number, number, number, number][] = [], utama = new Set<number>(); if (asia) this.nama.sort((a, b) => a.k - b.k || besar(b) - besar(a) || a.n - b.n);
    for (const q of this.nama) {
      if (q.a < .02) continue;
      const t = trNama(NEGARA[q.n].nama); const fs = besar(q); if (fs < 9.5) continue; const [x, y] = K.kePx(q.x, q.y);
      if (asia) { // banyak negeri kecil berdekatan: nama yang lebih penting menang, pengulangan hanya bila nama utamanya di luar layar
        c.font = `800 ${fs}px Rokkitt`; const w = c.measureText(t).width * .56 + 3, b: [number, number, number, number] = [x - w, y - fs * .5, x + w, y + fs * .5], ada = b[2] > 12 && b[0] < K.W - 12 && b[3] > 0 && b[1] < K.H; const ok = ada && !(q.k && utama.has(q.n)) && !isi.some(p => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]);
        if (ok) { isi.push(b); utama.add(q.n); } const m = ok && !(this.pulau.aktif && this.pionLayar.some(p => p[0] > b[0] - 8 && p[0] < b[2] + 8 && p[1] > b[1] - 8 && p[1] < b[3] + 8)) ? 1 : 0; q.s = q.s === undefined ? m : q.s + (m - q.s) * (1 - Math.exp(-dt * 7)); if (q.s < .03) continue;
      } c.font = `800 ${fs}px Rokkitt`; const w = c.measureText(t).width * 1.1, td = this.teduh(x - w / 2, y - fs * .4, x + w / 2, y + fs * .4); if (td < .02) continue; c.globalAlpha = a * .8 * q.a * td * (q.s ?? 1); if (a * q.a * td * (q.s ?? 1) > .3) this.kotakNama.push([x - w / 2, y - fs * .5, x + w / 2, y + fs * .5]); c.letterSpacing = `${fs * .06}px`; c.lineWidth = fs * .16; c.lineJoin = 'round'; c.strokeStyle = this.tema === 1 ? 'rgba(250,247,238,.5)' : 'rgba(8,14,15,.45)'; c.strokeText(t, x, y); c.fillStyle = this.tema === 1 ? 'rgba(38,34,28,.82)' : 'rgba(236,240,236,.86)'; c.fillText(t, x, y);
    }
    c.letterSpacing = '0px'; c.globalAlpha = 1;
  }
  /** Jangkar nama: titik terdalam (jarak ke tepi terbesar, kisi 20 km) di daratan tempat ibu kota berada; kalau ibu kota sudah lepas, di daratan terluas. */
  private hitungNama(s: Sim) {
    const w = s.K.w, h = s.K.h, n = w * h, d = new Float32Array(n), m = s.M.milik, W = s.K.wakilSel, L = s.K.darat; const o = (j: number) => L[j] ? m[W[j]] : 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x, q = o(j); if (!q) continue; d[j] = 1 + Math.min(o(j - 1) === q ? d[j - 1] : 0, o(j - w) === q ? d[j - w] : 0, o(j - w - 1) === q ? d[j - w - 1] + .4 : 0, o(j - w + 1) === q ? d[j - w + 1] + .4 : 0); }
    for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const j = y * w + x, q = o(j); if (!q) continue; d[j] = Math.min(d[j], 1 + Math.min(o(j + 1) === q ? d[j + 1] : 0, o(j + w) === q ? d[j + w] : 0, o(j + w + 1) === q ? d[j + w + 1] + .4 : 0, o(j + w - 1) === q ? d[j + w - 1] + .4 : 0)); }
    // daratan tersambung per pemilik; dipilih satu untuk tiap negara
    const daratan = new Int32Array(n).fill(-1), antre = new Int32Array(n), pusat = new Map<number, { luas: number; k: number }>(), ibu = new Map<number, [number, number]>(); for (const q of s.N) if (q.hidup && q.ibu >= 0) ibu.set(q.id, [s.D.kota[q.ibu].x, s.D.kota[q.ibu].y]);
    for (let i = 0, k = 0; i < n; i++) {
      const q = o(i); if (!q || daratan[i] >= 0) continue; const c = ibu.get(q), di = c && m[s.sel(c[0], c[1])] === q ? c : undefined; let a = 0, b = 0, ada = false; antre[b++] = i; daratan[i] = k;
      while (a < b) { const j = antre[a++], x = j % w; if (di && Math.abs(x * 20 + 10 - di[0]) <= 20 && Math.abs(((j / w) | 0) * 20 + 10 - di[1]) <= 20) ada = true; for (const z of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (z >= 0 && z < n && daratan[z] < 0 && o(z) === q) { daratan[z] = k; antre[b++] = z; } }
      const luas = b + (ada ? 1e6 : 0), p = pusat.get(q); if (!p || luas > p.luas) pusat.set(q, { luas, k }); k++;
    }
    const nilai = new Float32Array(64), bi = new Int32Array(64).fill(-1); for (let j = 0; j < n; j++) { const q = o(j), p = q ? pusat.get(q) : undefined; if (!p || p.k !== daratan[j]) continue; const c = p.luas > 1e6 ? ibu.get(q) : undefined, v = Math.min(d[j], 20) - (c ? Math.hypot((j % w) * 20 - c[0], ((j / w) | 0) * 20 - c[1]) / 140 : 0); if (bi[q] < 0 || v > nilai[q]) { nilai[q] = v; bi[q] = j; } }
    const titik: { n: number; k: number; j: number }[] = []; for (const g of s.N) if (g.hidup && bi[g.id] >= 0) titik.push({ n: g.id, k: 0, j: bi[g.id] });
    if (this.rapat) this.namaJauh(s, titik, d, o, w);
    for (const q of this.nama) q.ada = false;
    for (const { n: id, k, j } of titik) {
      const x = (j % w + .5) * 20, y = (((j / w) | 0) + .5) * 20, r = Math.min(20, d[j]) * 20 * 1.5, l = this.nama.find(q => q.n === id && q.k === k); if (!l) { this.nama.push({ n: id, k, x, y, r, tx: x, ty: y, tr: r, a: 0, ada: true, pindah: false }); continue; }
      const lama = Math.min(h - 1, Math.max(0, Math.floor(l.ty / 20))) * w + Math.min(w - 1, Math.max(0, Math.floor(l.tx / 20))), sama = o(lama) === id && daratan[lama] === daratan[j], jarak = Math.hypot(l.tx - x, l.ty - y); l.ada = true; l.tr = r;
      if (sama && jarak < 160) continue; l.tx = x; l.ty = y; if (!sama || Math.hypot(l.x - x, l.y - y) > 60) l.pindah = true;
    }
  }
  /**
   * Negeri kepulauan dan jajahan yang terpencar. Bila pulau ibu kotanya terlalu sempit untuk memuat namanya, nama utamanya pindah ke pulau asli yang paling lapang;
   * kawasan lain yang jauhnya lebih dari 1.700 km mendapat pengulangan, paling banyak dua.
   */
  private namaJauh(s: Sim, titik: { n: number; k: number; j: number }[], d: Float32Array, o: (j: number) => number, w: number) {
    const L = new Map<number, number[]>(), W = s.K.wakilSel; for (let j = 0; j < d.length; j++) if (d[j] >= 4.5) { const q = o(j), l = L.get(q); if (l) l.push(j); else L.set(q, [j]); } const jauh = (a: number, b: number) => Math.hypot(a % w - b % w, ((a / w) | 0) - ((b / w) | 0)) * 20;
    for (const t of titik.slice()) {
      const l = L.get(t.n); if (!l) continue; let b = t.j; for (const j of l) if (s.M.inti[W[j]] === t.n && d[j] > d[b]) b = j; if (d[t.j] < d[b] * .5 && d[t.j] < 6) t.j = b;
      const ada = [t.j]; for (let k = 1; k < 3; k++) { let e = -1; for (const j of l) if ((e < 0 || d[j] > d[e]) && ada.every(q => jauh(q, j) > 1700)) e = j; if (e < 0) break; ada.push(e); titik.push({ n: t.n, k, j: e }); }
    }
  }

  // ------------------------------------------------------------ halangan: panel dan tombol di atas peta
  /** Tirai yang dipakai menggambar: mengikuti `halangan`, tetapi muncul dan hilang bertahap supaya label tidak berkedip saat kartu dibuka. Pinggir selatan lembar peta ikut dihitung. */
  private segarTirai(dt: number) {
    for (const q of this.tirai) q.ada = false; const { K } = this, tepi = (this.KH0 - K.y) * K.z + K.H / 2; const L = tepi < K.H ? [...this.halangan, { x: -1e4, y: tepi, w: 3e4, h: 1e4 }] : this.halangan;
    for (const h of L) { if (h.w <= 0 || h.h <= 0) continue; const q = this.tirai.find(z => !z.ada && Math.abs(z.x - h.x) + Math.abs(z.y - h.y) + Math.abs(z.w - h.w) + Math.abs(z.h - h.h) < 90 || !z.ada && z.w > 1e4 && h.w > 1e4); if (q) { q.x = h.x; q.y = h.y; q.w = h.w; q.h = h.h; q.ada = true; } else this.tirai.push({ x: h.x, y: h.y, w: h.w, h: h.h, a: this.t < .5 ? 1 : 0, ada: true }); }
    for (const q of this.tirai) q.a = Math.max(0, Math.min(1, q.a + (q.ada ? dt : -dt) * 4)); this.tirai = this.tirai.filter(q => q.ada || q.a > 0);
  }
  /** 1 = kotak ini bebas, 0 = menyentuh panel; memudar dalam 12 piksel terakhir */
  private teduh(x0: number, y0: number, x1: number, y1: number, panel = false) { let v = 1; for (const q of this.tirai) { if (panel && q.w > 1e4) continue; const g = Math.max(q.x - x1, x0 - q.x - q.w, q.y - y1, y0 - q.y - q.h); if (g < 12) v = Math.min(v, 1 - q.a * (1 - Math.max(0, g) / 12)); } return v; }
  /** Angka kilometer di pinggir selatan lembar, segaris dengan pita skala yang dilukis shader. */
  private pinggir() {
    const { c, K } = this, y = (this.KH0 - K.y) * K.z + K.H / 2 + 24; if (y > K.H + 8) return; c.font = '600 11px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = this.tema === 1 ? 'rgb(60,55,46)' : 'rgb(165,175,172)';
    const km = (TEATER.skala?.m ?? 1000) / 10, kecil = Math.max(0, Math.min(1, (K.z * 100 - 34) / 14)); for (let k = Math.ceil((K.x - K.W / 2 / K.z) / 100); k * 100 < K.x + K.W / 2 / K.z; k++) { const x = (k * 100 - K.x) * K.z + K.W / 2, a = (k % 2 ? kecil : 1) * this.teduh(x - 12, y - 5, x + 12, y + 5, true); if (a < .02 || !k) continue; c.globalAlpha = a * .85; c.fillText((k * km).toLocaleString('id-ID', { useGrouping: false }), x, y); } c.globalAlpha = 1;
  }

  // ------------------------------------------------------------ panah
  /** jalur operasi dihaluskan sekali (Chaikin) dan disimpan, jadi bentuk panah tetap; hanya pangkalnya yang menyusut */
  private rakitPanah(s: Sim, o: Operasi, v: PanahTampil) {
    let q: P2[] = o.p; for (let k = 0; k < 3 && q.length > 2; k++) { const b: P2[] = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [x0, y0] = q[i], [x1, y1] = q[i + 1]; if (i) b.push([x0 * .75 + x1 * .25, y0 * .75 + y1 * .25]); if (i < q.length - 2) b.push([x0 * .25 + x1 * .75, y0 * .25 + y1 * .75]); } b.push(q[q.length - 1]); q = b; }
    const n = q.length, p = new Float32Array(n * 2), kum = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 2] = q[i][0]; p[i * 2 + 1] = q[i][1]; if (i) kum[i] = kum[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); }
    v.sumber = o.p; v.p = p; v.kum = kum; v.n = n; v.LK = kum[n - 1]; v.len = o.len; v.ekor = o.maju; v.sampai = 0; v.cekE = 0; this.ekorPanah(s, o, v, 0); v.m = v.ekor;
  }
  /**
   * Pangkal panah di layar: tempat jalur terakhir kali masuk ke tanah lawan, dicari mundur dari sasaran. o.maju berhenti di sel lawan pertama, jadi tonjolan kecil di belakang garis membuat panah melintasi ratusan km tanah sendiri.
   * Tanah kawan yang lebih pendek dari 40 km di tengah jalur dilewati supaya pangkal tidak meloncat karena satu lidah.
   */
  private ekorPanah(s: Sim, o: Operasi, v: PanahTampil, dt: number) {
    if ((v.cekE -= dt) > 0) return; v.cekE = .25; const kawan = (d: number) => { const i = Math.min(v.n - 2, Math.max(0, this.cariKum(v, d))), t = (d - v.kum[i]) / Math.max(1e-6, v.kum[i + 1] - v.kum[i]), c = s.sel(v.p[i * 2] + (v.p[i * 2 + 2] - v.p[i * 2]) * t, v.p[i * 2 + 1] + (v.p[i * 2 + 3] - v.p[i * 2 + 1]) * t); return s.kawan(o.nat, s.M.milik[c]); };
    const awal = o.maju / Math.max(1, o.len) * v.LK; let e = v.LK, sj = 0; if (kawan(v.LK - .5)) { v.sampai += .25; return; } v.sampai = 0; // sasaran sudah direbut: pangkal diam, panahnya yang memudar
    for (let d = v.LK - .5; d > awal; d -= 8) { if (kawan(d)) { sj += 8; if (sj >= 40) break; } else { sj = 0; e = d; } } v.ekor = Math.max(awal, e - 8) / v.LK * v.len;
  }
  private cariKum(v: PanahTampil, d: number) { let i = 0; while (i < v.n - 2 && v.kum[i + 1] < d) i++; return i; }
  private operasiSemua(s: Sim, dt: number, D: number) {
    for (const v of this.panahT.values()) v.ada = false; const k = 1 - Math.exp(-dt * 4);
    for (const o of s.O) {
      const milik = o.nat === s.pemain && !o.wakil; if (!milik && !s.kawan(o.nat, s.pemain)) continue; if (o.jenis === 'tahan') { if (milik) this.garisTahan(o.p, D); continue; }
      let v = this.panahT.get(o.id); if (!v) { v = { id: o.id, nat: o.nat, lahir: this.t, a: 1, ada: true, t: tempatBaru(1, .45), w: 0 } as PanahTampil; this.rakitPanah(s, o, v); this.panahT.set(o.id, v); } else if (v.sumber !== o.p) this.rakitPanah(s, o, v);
      v.ada = true; v.milik = milik; v.jml = o.unit.length; v.mandek = o.status === 'mandek'; v.laut = o.status === 'laut' || o.jenis === 'darat';
      this.ekorPanah(s, o, v, dt); { const c = dt * 240; v.m += Math.max(-c, Math.min(c, (v.ekor - v.m) * k)); } // pangkal meluncur menyusul, tidak meloncat
      if (v.laut) this.busurLaut(o, milik);
    }
    for (const [i, v] of this.panahT) {
      const tuju = v.ada && (v.sampai < 1.2 || this.operasi === v.id) ? (v.mandek ? .45 : 1) : 0; v.a += Math.max(-dt * 2.5, Math.min(dt * 2.5, tuju - v.a)); if (!v.ada && v.a <= .01) { this.panahT.delete(i); continue; } if (v.laut) continue;
      const w = Math.max(5, Math.min(19, D * (.16 + .035 * Math.min(12, v.jml)))) * (v.milik ? 1 : .55); v.w = v.w ? v.w + (w - v.w) * k : w;
      this.panah(this.sisaPanah(v, D * .22 / this.K.z), v.w, v.milik ? WARNA_OPERASI.milik : WARNA_OPERASI.kawan, Math.min(1, (this.t - v.lahir) / .38), v.a * this.pendek(v) * (v.milik ? .95 : .55), -1, this.operasi === v.id);
    }
  }
  /** panah yang tinggal sejengkal memudar, bukan hilang tiba-tiba */
  private pendek(v: PanahTampil) { return Math.max(0, Math.min(1, ((v.LK - v.m / Math.max(1, v.len) * v.LK) * this.K.z - this.D * .22 - 6) / 16)); }
  /** sisa jalur di depan pangkal; mulai sedikit di depan garis supaya tidak menempel padanya */
  private sisaPanah(v: PanahTampil, sela: number): P2[] {
    const d = Math.min(v.LK - 1, v.m / Math.max(1, v.len) * v.LK + sela), { p, kum, n } = v; let i = 1; while (i < n - 1 && kum[i] < d) i++; const t = Math.max(0, Math.min(1, (d - kum[i - 1]) / Math.max(1e-6, kum[i] - kum[i - 1])));
    const q: P2[] = [[p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t]]; for (; i < n; i++) q.push([p[i * 2], p[i * 2 + 1]]); return q;
  }
  /** pita meruncing dengan kepala, seperti panah tentara di video B */
  panah(km: P2[], w: number, warna: string, maju: number, alfa: number, jalan = -1, tebal = false) {
    const { c, K } = this; const q = km.map(p => K.kePx(p[0], p[1])); let L = 0; const s = [0]; for (let i = 1; i < q.length; i++) { L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); s.push(L); } if (L < 6) return; const E = L * Math.min(1, maju), kep = Math.min(w * 2.5, E * .62), n = Math.max(6, Math.min(72, Math.round(E / 9)));
    const at = (d: number): [number, number, number, number] => { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const t = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]), dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], g = Math.hypot(dx, dy) || 1; return [q[i - 1][0] + dx * t, q[i - 1][1] + dy * t, dx / g, dy / g]; };
    const kr: P2[] = [], kn: P2[] = []; const B = E - kep; for (let i = 0; i <= n; i++) { const d = B * i / n, [x, y] = at(d); const [x0, y0] = at(Math.max(0, d - 14)), [x1, y1] = at(Math.min(E, d + 14)); const g = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / g, dy = (y1 - y0) / g, h = w * (.72 - .27 * i / n) ; kr.push([x + dy * h, y - dx * h]); kn.push([x - dy * h, y + dx * h]); }
    const [hx, hy] = at(B), [tx, ty] = at(E); const g = Math.hypot(tx - hx, ty - hy) || 1, ux = (tx - hx) / g, uy = (ty - hy) / g, hw = w * 1.28;
    const jejak = () => { c.beginPath(); kr.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineTo(hx + uy * hw - ux * w * .3, hy - ux * hw - uy * w * .3); c.lineTo(tx, ty); c.lineTo(hx - uy * hw - ux * w * .3, hy + ux * hw - uy * w * .3); for (let i = kn.length - 1; i >= 0; i--) c.lineTo(kn[i][0], kn[i][1]); };
    // pangkal larut ke tanah: isi dan tepi memakai pudar radial yang sama dan ujung belakangnya tidak ditutup garis
    const pd = Math.min(E * .45, 22 + w * 2.2), pudar = (rgb: string, a: number, b0 = 0) => { const gr = c.createRadialGradient(q[0][0], q[0][1], w * .3, q[0][0], q[0][1], pd); gr.addColorStop(0, `rgba(${rgb},${b0})`); gr.addColorStop(.45, `rgba(${rgb},${a * .62})`); gr.addColorStop(1, `rgba(${rgb},${a})`); return gr; };
    c.save(); c.globalAlpha = alfa; c.lineJoin = 'round'; jejak(); c.lineWidth = tebal ? 5 : 2.6; c.strokeStyle = tebal ? pudar('255,255,255', .92) : pudar('7,13,14', this.tema === 1 ? .38 : .6); c.stroke(); c.fillStyle = pudar(rgbDari(warna), 1); c.fill();
    if (jalan >= 0) { const [x, y] = at(E * Math.min(1, jalan)); c.globalAlpha = Math.min(1, (1.25 - jalan) * 4); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(8,14,15,.8)'; c.stroke(); }
    c.restore();
  }
  /** Bintang dan nama kota tujuan misi, di atas pion supaya selalu terbaca. */
  private tandaTujuan() {
    const { c, K } = this, e = this.hantu?.[this.hantu.length - 1]; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const q of this.tujuan) {
      const [x, y] = K.kePx(q.x, q.y); if (x < -40 || y < -40 || x > K.W + 40 || y > K.H + 40) continue; const Y = y - this.D / 2 - 15;
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 4.6 : 10.5; c.lineTo(x + Math.cos(a) * r, Y + Math.sin(a) * r); } c.closePath(); c.lineWidth = 4; c.strokeStyle = 'rgba(7,13,14,.88)'; c.stroke(); c.fillStyle = '#f2c14e'; c.fill();
      if (e && Math.hypot(e[0] - q.x, e[1] - q.y) < 45) continue; c.font = '700 19px "Barlow Condensed"'; const n = trNama(q.n); c.lineWidth = 5; c.strokeText(n, x, Y - 22); c.fillStyle = '#fff'; c.fillText(n, x, Y - 22);
    }
    c.restore();
  }
  /** Panah contoh latihan: di atas pion, isi terang bertepi gelap, jari yang berjalan, dan nama kota sasaran yang selalu terbaca. */
  /** contoh garis pertahanan: garis putus yang berjalan, tanpa kepala panah */ hantuTahan = false;
  private contohTahan(km: P2[], D: number) {
    const { c, K } = this; c.save(); c.lineJoin = c.lineCap = 'round'; const jalur = () => { c.beginPath(); km.forEach((q, i) => { const [x, y] = K.kePx(q[0], q[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }; const w = Math.max(5, D * .2);
    c.globalAlpha = .92 + .08 * Math.sin(this.t * 4); c.strokeStyle = 'rgba(7,13,14,.7)'; c.lineWidth = w + 4; jalur(); c.setLineDash([w * 2, w * 1.7]); c.lineDashOffset = -this.t * 22; c.strokeStyle = '#f6f2e4'; c.lineWidth = w; jalur(); c.restore();
  }
  private contoh(s: Sim, km: P2[], D: number) {
    if (this.hantuTahan) { this.contohTahan(km, D); return; }
    const { c, K } = this, e = km[km.length - 1], [x, y] = K.kePx(e[0], e[1]), [x0, y0] = K.kePx(km[km.length - 2][0], km[km.length - 2][1]), g = Math.hypot(x - x0, y - y0) || 1, ux = (x - x0) / g, uy = (y - y0) / g; let kota = '', bd = 45; for (const k of s.D.kota) { const d = Math.hypot(k.x - e[0], k.y - e[1]); if (d < bd) { bd = d; kota = k.n; } }
    this.panah(km, Math.max(9, D * .4), '#f6f2e4', 1, .92 + .08 * Math.sin(this.t * 4), (this.t * .55) % 1.25);
    c.save(); const q = (this.t * .8) % 1; c.lineWidth = 2.4; c.strokeStyle = '#fff'; c.globalAlpha = 1 - q; c.beginPath(); c.arc(x, y, 9 + 20 * q, 0, 7); c.stroke(); c.globalAlpha = 1;
    if (kota) { c.font = '700 20px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(trNama(kota)).width / 2 + 6, X = Math.max(w + 4, Math.min(K.W - w - 4, x + ux * (18 + w * Math.abs(ux)))), Y = y + uy * 26 + (Math.abs(uy) < .5 ? (uy < 0 ? -20 : 20) * (1 - Math.abs(ux)) : 0); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(7,13,14,.88)'; c.strokeText(trNama(kota), X, Y); c.fillStyle = '#fff'; c.fillText(trNama(kota), X, Y); }
    c.restore();
  }
  private labelPanah(dt: number, D: number) {
    this.terisi = this.terisi.filter(q => q.t >= this.t - .12); // label yang tidak lagi digambar melepaskan tempatnya
    for (const v of this.panahT.values()) if (!v.laut && v.a > .1) { const p: number[] = [], km = this.sisaPanah(v, 0); let sisa = 0; for (let i = 1; i < km.length; i++) { const [x0, y0] = this.K.kePx(km[i - 1][0], km[i - 1][1]), [x1, y1] = this.K.kePx(km[i][0], km[i][1]), L = Math.hypot(x1 - x0, y1 - y0); let d = sisa; for (; d < L && p.length < 240; d += 14) p.push(x0 + (x1 - x0) * d / L, y0 + (y1 - y0) * d / L); sisa = d - L; } this.terisi.push({ q: v.t, p, r: v.w * .7, t: -1 }); } // badan panah ikut menghalangi label
    if (D <= 11) return;
    for (const v of this.panahT.values()) {
      if (!v.milik || v.laut || !v.jml) continue; const km = this.sisaPanah(v, 0), n = km.length, pts = new Float32Array(n * 2); let L = 0; for (let i = 0; i < n; i++) { const [x, y] = this.K.kePx(km[i][0], km[i][1]); pts[i * 2] = x; pts[i * 2 + 1] = y; if (i) L += Math.hypot(x - pts[i * 2 - 2], y - pts[i * 2 - 1]); } if (L < 84) continue; const pj = Math.min(1, (L - 84) / 24);
      this.label(pts, n, v.t, `${v.jml} ${satuan()}`, 15, v.w * .72 + 12, campurPutih(v.milik ? WARNA_OPERASI.milik : WARNA_OPERASI.kawan, .35), 'rgba(7,13,14,.78)', v.a * pj * Math.min(1, (this.t - v.lahir) / .5), 600, dt, true);
    }
  }
  private garisTahan(p: P2[], D: number) {
    const { c, K } = this, q = p.map(a => K.kePx(a[0], a[1])); c.save(); c.strokeStyle = '#49c2bb'; c.lineWidth = Math.max(2, D * .09); c.globalAlpha = .85; c.lineJoin = c.lineCap = 'round'; c.beginPath(); q.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.stroke(); c.lineWidth *= .8; c.beginPath(); let sisa = 0; for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], L = Math.hypot(dx, dy); for (let d = sisa; d < L; d += 11) { const x = q[i - 1][0] + dx / L * d, y = q[i - 1][1] + dy / L * d; c.moveTo(x, y); c.lineTo(x + dy / L * 7, y - dx / L * 7); } sisa = (11 - (L - sisa) % 11) % 11; } c.stroke(); c.restore();
  }
  private busurLaut(o: Operasi, milik: boolean) {
    const { c, K } = this, q = o.p.map(a => K.kePx(a[0], a[1])); c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.lineDashOffset = -this.t * 12; c.beginPath(); q.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.stroke(); c.setLineDash([]); const e = q[q.length - 1]; for (let k = 0; k < 2; k++) { const t = (this.t * .5 + k * .5) % 1; c.globalAlpha = (1 - t) * .7; c.beginPath(); c.arc(e[0], e[1], 8 + 46 * t * t, 0, 7); c.stroke(); } c.globalAlpha = 1; c.fillStyle = milik ? WARNA_OPERASI.milik : WARNA_OPERASI.kawan; c.beginPath(); c.arc(e[0], e[1], 4, 0, 7); c.fill(); c.restore();
  }
  private lukisSketsa(k: Sketsa, D: number) {
    if (k.p.length < 2) return; if (k.jenis === 'tahan') this.garisTahan(k.p, D); else this.panah(k.p, Math.max(6, Math.min(16, D * .36)), k.warna === '#8f9896' ? k.warna : WARNA_OPERASI.milik, 1, .95); // abu-abu = perintah tidak sah
    const e = this.K.kePx(...k.p[k.p.length - 1]); const { c } = this; c.save(); c.font = '700 17px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = tr(k.teks).split('\n'), w = Math.max(...l.map(t => c.measureText(t).width)) + 20, h = 10 + l.length * 19; let x = Math.min(this.K.W - w / 2 - 8, Math.max(w / 2 + 8, e[0])), y = e[1] - 64 - h / 2; if (y - h / 2 < 60) y = e[1] + 70; c.fillStyle = '#dfe4db'; c.fillRect(x - w / 2, y - h / 2, w, h); l.forEach((t, i) => { c.fillStyle = i ? '#3c4a47' : k.nada; c.font = i ? '500 14px Barlow' : '700 17px "Barlow Condensed"'; c.fillText(t, x, y - h / 2 + 15 + i * 19); }); c.restore();
  }
  private reticle(b: { x: number; y: number; r: number }) { const { c, K } = this, [x, y] = K.kePx(b.x, b.y), r = b.r * K.z; c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([10, 6]); c.lineDashOffset = -this.t * 20; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.moveTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)); c.lineTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8)); } c.stroke(); c.restore(); }

  // ------------------------------------------------------------ teks melengkung
  /** Cocokkan parabola landai pada potongan garis selebar teks. Hasilnya tidak pernah melipat, seberapa pun garisnya berliku. */
  private busur(pts: Float32Array, n: number, S: Float32Array, s: number, tw: number, jarak: number, sisi: number): Busur {
    const L = S[n - 1], hl = Math.min(L / 2, tw * .62 + 8), pusat = Math.max(hl, Math.min(L - hl, L * s)), N = 11, X = new Float64Array(N), Y = new Float64Array(N); let j = 1, mx = 0, my = 0;
    for (let i = 0; i < N; i++) { const d = pusat - hl + 2 * hl * i / (N - 1); while (j < n - 1 && S[j] < d) j++; const t = Math.max(0, Math.min(1, (d - S[j - 1]) / Math.max(1e-6, S[j] - S[j - 1]))); X[i] = pts[j * 2 - 2] + (pts[j * 2] - pts[j * 2 - 2]) * t; Y[i] = pts[j * 2 - 1] + (pts[j * 2 + 1] - pts[j * 2 - 1]) * t; mx += X[i] / N; my += Y[i] / N; }
    // arah: tengah paruh akhir dikurangi tengah paruh awal, lebih tenang daripada dua titik ujung
    let ux = 0, uy = 0; for (let i = 0; i < 5; i++) { ux += X[N - 1 - i] - X[i]; uy += Y[N - 1 - i] - Y[i]; } const g = Math.hypot(ux, uy) || 1, lipat = Math.max(0, 1 - g / 5 / (hl * 1.2) / .82); ux /= g; uy /= g; const nx = -uy, ny = ux;
    let s2 = 0, s4 = 0, s1b = 0, s0b = 0, s2b = 0, s3 = 0; const A = new Float64Array(N), B = new Float64Array(N); for (let i = 0; i < N; i++) { const a = (X[i] - mx) * ux + (Y[i] - my) * uy, b = (X[i] - mx) * nx + (Y[i] - my) * ny; A[i] = a; B[i] = b; s2 += a * a; s3 += a * a * a; s4 += a ** 4; s0b += b; s1b += a * b; s2b += a * a * b; }
    const m2 = s2 / N, den = s4 - N * m2 * m2; let c2 = den > 1e-3 ? (s2b - m2 * s0b - (s2 ? s3 * s1b / s2 : 0)) / den : 0; const mk = .38 / Math.max(20, tw); c2 = mk * Math.tanh(c2 / mk); const c1 = .35 * Math.tanh((s2 ? s1b / s2 : 0) / .35), c0 = s0b / N - c2 * m2;
    let d = -1e9; const tepi = tw / 2 + 6; for (let i = 0; i < N; i++) if (Math.abs(A[i]) <= tepi) d = Math.max(d, sisi * (B[i] - c0 - c1 * A[i] - c2 * A[i] * A[i])); return { mx, my, ux, uy, nx, ny, c0, c1, c2, geser: sisi * (Math.max(0, d) + jarak), lipat };
  }
  /** Seberapa parah teks di busur ini menimpa pion, nama kota, dan label lain. */
  private tabrak(b: Busur, tw: number, fs: number, D: number, pemilik: Tempat): number {
    const P = this.pusatPion, r = D * .52 + fs * .42; let v = 0; const n = Math.max(3, Math.min(9, Math.round(tw / fs / .8))), T: number[] = [];
    for (let i = 0; i < n; i++) { const a = tw * (i / (n - 1) - .5) * .94, h = b.c0 + b.c1 * a + b.c2 * a * a + b.geser; T.push(b.mx + b.ux * a + b.nx * h, b.my + b.uy * a + b.ny * h); }
    for (let k = 0; k < P.length; k += 2) { if (Math.abs(P[k] - T[0]) > tw + r || Math.abs(P[k + 1] - T[1]) > tw + r) continue; let m = 1e9; for (let i = 0; i < T.length; i += 2) m = Math.min(m, Math.hypot(P[k] - T[i], P[k + 1] - T[i + 1])); if (m < r) v += Math.min(1, (r - m) / r * 2.2); }
    for (const q of this.kotakNama) { let m = 0; for (let i = 0; i < T.length; i += 2) if (T[i] > q[0] - fs * .4 && T[i] < q[2] + fs * .4 && T[i + 1] > q[1] - fs * .4 && T[i + 1] < q[3] + fs * .4) m++; v += Math.min(1.4, m * .6); }
    for (const q of this.tirai) { if (q.a < .5 || !q.ada) continue; let m = 0; for (let i = 0; i < T.length; i += 2) if (T[i] > q.x - fs * .6 && T[i] < q.x + q.w + fs * .6 && T[i + 1] > q.y - fs * .6 && T[i + 1] < q.y + q.h + fs * .6) m++; if (m) v += 1.4 + m; }
    // angka yang terpotong tepi layar terbaca sebagai angka lain: tempat seperti itu tidak dipakai
    { const W = this.K.W, H = this.K.H, r = fs * .5; for (let i = 0; i < T.length; i += 2) if (T[i] < r || T[i] > W - r || T[i + 1] < r || T[i + 1] > H - r) { v += 5; break; } }
    for (const o of this.terisi) { if (o.q === pemilik) continue; let m = 0; for (let i = 0; i < T.length; i += 2) for (let k = 0; k < o.p.length; k += 2) if (Math.hypot(T[i] - o.p[k], T[i + 1] - o.p[k + 1]) < o.r + fs * .5) { m++; break; } v += Math.min(2.4, m); }
    return v;
  }
  /** Pilih tempat yang lapang sesekali, meluncur ke sana, lalu tulis. `bebasSisi`: boleh pindah ke seberang garis (label panah). */
  private label(pts: Float32Array, n: number, t: Tempat, teks: string, fs: number, jarak: number, warna: string, halo: string, alfa: number, berat: number, dt: number, bebasSisi = false) {
    const { c, K } = this, S = new Float32Array(n); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { if (i) S[i] = S[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]); x0 = Math.min(x0, pts[i * 2]); x1 = Math.max(x1, pts[i * 2]); y0 = Math.min(y0, pts[i * 2 + 1]); y1 = Math.max(y1, pts[i * 2 + 1]); } if (x1 < -90 || y1 < -90 || x0 > K.W + 90 || y0 > K.H + 90) return;
    c.font = `${berat} ${fs}px "Barlow Condensed"`; const lebar = [...teks].map(k => c.measureText(k).width + fs * .05), tw = lebar.reduce((a, b) => a + b, 0), D = this.D;
    if ((t.cek -= dt) <= 0) {
      t.cek = .35 + Math.random() * .2; const nilai = (s: number, m: number, sisi: number) => { const b = this.busur(pts, n, S, s, tw, jarak * m, sisi), T = this.tabrak(b, tw, fs, D, t); return [T, T + Math.abs(s - .5) * 1.6 + Math.abs(m - 1) * .7 + b.lipat * 5 + Math.max(0, Math.abs(b.geser) - jarak * m) / 30]; };
      const kini = nilai(t.sT, t.mT, t.sisiT); let bv = kini[1] - (t.baru ? 0 : .7), bT = kini[0]; for (const sisi of bebasSisi ? [t.sisiT, -t.sisiT] : [t.sisiT]) for (const m of bebasSisi ? [1, 1.5] : [1, 1.45, 1.95, .62]) for (const s of [.5, .38, .62, .24, .76]) { const [T, v] = nilai(s, m, sisi); if (v < bv - (sisi !== t.sisiT ? .5 : 0)) { bv = v; bT = T; t.sT = s; t.mT = m; t.sisiT = sisi; } }
      t.aT = bT < 1.3 ? 1 : bT < 2.6 ? .8 : bT < 3.6 ? .4 : 0; if (t.baru) { t.baru = false; t.s = t.sT; t.m = t.mT; t.sisi = t.sisiT; }
    }
    const k = 1 - Math.exp(-dt * 2.2); t.s += (t.sT - t.s) * k; t.m += (t.mT - t.m) * k;
    // pindah sisi tidak boleh menyapu melintasi panah: pudar dulu, baru muncul di seberang
    const mau = t.sisi !== t.sisiT ? 0 : t.aT; t.a += Math.max(-dt * 3.2, Math.min(dt * 3.2, mau - t.a)); if (t.sisi !== t.sisiT && t.a <= .02) t.sisi = t.sisiT; if (alfa * t.a < .02) return;
    const b = this.busur(pts, n, S, t.s, tw, jarak * t.m, t.sisi); const arah = b.ux + b.uy * .35; if (t.balik ? arah > .12 : arah < -.12) t.balik = !t.balik; const e = t.balik ? -1 : 1, isi: number[] = [];
    const huruf: [string, number, number, number][] = []; let a = -tw / 2, i = 0; for (const h of teks) { const q = (a + lebar[i] / 2) * e, y = b.c0 + b.c1 * q + b.c2 * q * q + b.geser, m = b.c1 + 2 * b.c2 * q, x = b.mx + b.ux * q + b.nx * y, Y = b.my + b.uy * q + b.ny * y; huruf.push([h, x, Y, Math.atan2((b.uy + b.ny * m) * e, (b.ux + b.nx * m) * e)]); isi.push(x, Y); a += lebar[i++]; }
    let td = 1; for (let k = 0; k < isi.length; k += 2) td = Math.min(td, this.teduh(isi[k] - fs * .3, isi[k + 1] - fs * .4, isi[k] + fs * .3, isi[k + 1] + fs * .4)); if (td < .02) return;
    const l = this.terisi.find(q => q.q === t && q.t >= 0); if (l) { l.p = isi; l.r = fs * .5; l.t = this.t; } else this.terisi.push({ q: t, p: isi, r: fs * .5, t: this.t });
    c.globalAlpha = alfa * t.a * td; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = fs * .2; c.strokeStyle = halo; c.fillStyle = warna;
    for (const f of [0, 1]) for (const [h, x, y, g] of huruf) { c.save(); c.translate(x, y); c.rotate(g); f ? c.fillText(h, 0, 0) : c.strokeText(h, 0, 0); c.restore(); } c.globalAlpha = 1;
  }

  // ------------------------------------------------------------ angka di sepanjang garis depan (video C)
  private angkaFront(s: Sim, dt: number, D: number) {
    const { K } = this; this.aAngka -= dt; if (s.rantai !== this.rLama && this.aAngka <= 0) { this.aAngka = .3; this.rLama = s.rantai; this.susunAngka(s); }
    const a = Math.max(0, Math.min(1, (.74 - K.z) / .16)), kp = 1 - Math.exp(-dt * 2.5), kn = 1 - Math.exp(-dt * 2.2);
    for (const q of this.angka) { q.hidup = Math.max(0, Math.min(1, q.hidup + (q.ada && !q.pergi ? dt * 2 : -dt * 2))); q.vl += (q.kiri - q.vl) * kn; q.vr += (q.kanan - q.vr) * kn; for (let i = 0; i < q.n * 2; i++) q.pts[i] += (q.tuju[i] - q.pts[i]) * kp; } // tiap bingkai, seirama dengan garisnya
    this.angka = this.angka.filter(q => q.hidup > 0 || (q.ada && !q.pergi)); if (a <= 0) return;
    for (const q of this.angka) {
      const n = q.n, pts = new Float32Array(n * 2); let pj = 0; for (let i = 0; i < n; i++) { const p = K.kePx(q.pts[i * 2], q.pts[i * 2 + 1]); pts[i * 2] = p[0]; pts[i * 2 + 1] = p[1]; if (i) pj += Math.hypot(p[0] - pts[i * 2 - 2], p[1] - pts[i * 2 - 1]); } const mun = Math.max(0, Math.min(1, (pj - 58) / 24)); if (mun <= 0) continue;
      const fs = Math.max(12.5, Math.min(27, 11 + pj * .028)), jr = Math.max(fs * .9 + 10, 78 * K.z + fs * .75 + D * .3), gl = this.tema === 1 ? 'rgba(50,36,28,.62)' : 'rgba(6,12,13,.72)';
      // A di kanan arah rantai = sisi positif
      if (q.vl >= 1000) this.label(pts, n, q.ta, rapi(q.vl), fs, jr, campurPutih(aksenPihak(q.aNat) ?? NEGARA[q.aNat].aksen), gl, a * q.hidup * mun, 700, dt); if (q.vr >= 1000) this.label(pts, n, q.tb, rapi(q.vr), fs, jr, campurPutih(aksenPihak(q.bNat) ?? NEGARA[q.bNat].aksen), gl, a * q.hidup * mun, 700, dt);
    }
  }
  private susunAngka(s: Sim) {
    const lama = new Map<string, number>(); for (const q of this.angka) { if (q.ada && !q.pergi) { const k = q.kA + '|' + q.kB; lama.set(k, (lama.get(k) ?? 0) + 1); } q.ada = false; } const kl = koalisi(s);
    // tiap satuan hanya dihitung di satu potong garis, yaitu yang terdekat; kalau tidak, pasukan di semenanjung sempit terhitung berkali-kali
    const R = s.pulau ? 110 : 230, potong: { r: typeof s.rantai[number]; h: ReturnType<typeof halus>; i0: number; i1: number; a: number; b: number; kA: number; kB: number }[] = [];
    for (const r of s.rantai) {
      if (r.panjang < 240) break; const mf = r.panjang / 1500; let m = Math.max(1, Math.round(mf)); { const t = r.n >> 1, q = lama.get(kl[r.a[t]] + '|' + kl[r.b[t]]); if (q && Math.abs(q - mf) < .68) m = q; } const per = Math.floor((r.n - 1) / m); // jumlah label tidak bolak-balik di ambang panjang
      const h = halus(r.p, r.n, 16, 3);
      for (let k = 0; k < m; k++) {
        const i0 = k * per, i1 = k === m - 1 ? r.n - 1 : i0 + per; const ce = (i0 + i1) >> 1, hw = Math.min(42, (i1 - i0) >> 1);
        potong.push({ r, h, i0, i1, a: Math.max(0, ce - hw), b: Math.min(r.n - 1, ce + hw), kA: kl[r.a[ce]], kB: kl[r.b[ce]] });
      }
    }
    const milik = new Map<number, number>();
    for (const u of s.U) { let db = R * R, mana = -1; potong.forEach((q, x) => { if (kl[u.nat] !== q.kA && kl[u.nat] !== q.kB) return; for (let i = 0; i < 25; i += 2) { const j = Math.round(q.i0 + (q.i1 - q.i0) * i / 24), d = (u.x - q.h[j * 2]) ** 2 + (u.y - q.h[j * 2 + 1]) ** 2; if (d < db) { db = d; mana = x; } } }); if (mana >= 0) milik.set(u.id, mana); }
    for (let x = 0; x < potong.length; x++) {
        const { r, h, i0, i1, a, b, kA, kB } = potong[x], ce = (i0 + i1) >> 1;
        const N = 25, pts = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const f = a + (b - a) * i / (N - 1), j = Math.min(r.n - 2, Math.floor(f)), t = f - j; pts[i * 2] = h[j * 2] + (h[j * 2 + 2] - h[j * 2]) * t; pts[i * 2 + 1] = h[j * 2 + 1] + (h[j * 2 + 3] - h[j * 2 + 1]) * t; }
        const cx = pts[N - 1], cy = pts[N]; let ki = 0, ka = 0; const wA = new Map<number, number>(), wB = new Map<number, number>();
        for (const u of s.U) { if (milik.get(u.id) !== x) continue; if (kl[u.nat] === kA) { ki += u.men; wA.set(u.nat, (wA.get(u.nat) ?? 0) + u.men); } else { ka += u.men; wB.set(u.nat, (wB.get(u.nat) ?? 0) + u.men); } }
        const top = (m: Map<number, number>, d: number) => [...m].sort((x, y) => y[1] - x[1])[0]?.[0] ?? d;
        let q = this.angka.filter(z => !z.ada && !z.pergi && z.kA === kA && z.kB === kB).sort((x, y) => Math.hypot(x.kx - cx, x.ky - cy) - Math.hypot(y.kx - cx, y.ky - cy))[0] as Angka | undefined;
        if (q) { let g = 0; for (let i = 0; i < N; i++) g += Math.hypot(pts[i * 2] - q.pts[i * 2], pts[i * 2 + 1] - q.pts[i * 2 + 1]) / N; if (g > 130) { q.pergi = true; q = undefined; } } // rantai terpecah atau tersambung: yang lama memudar, yang baru muncul; tidak ada yang melesat menyeberangi peta
        if (!q) { q = { kx: cx, ky: cy, pts: pts.slice(), tuju: pts, n: N, kiri: ki, kanan: ka, vl: ki, vr: ka, hidup: 0, ada: true, pergi: false, kA, kB, aNat: 0, bNat: 0, ta: tempatBaru(1), tb: tempatBaru(-1) }; this.angka.push(q); }
        q.tuju = pts; q.kx = cx; q.ky = cy; q.kiri = ki; q.kanan = ka; q.ada = true; q.aNat = top(wA, r.a[ce]); q.bNat = top(wB, r.b[ce]);
    }
  }

  // ------------------------------------------------------------ pion korps
  private tampak(s: Sim, u: Korps, D: number) {
    const p = s.pemain; if (u.nat === p || p < 0) return 1; if (s.kawan(u.nat, p)) return D > 10 || s.N[u.nat].ikut ? .92 : 0; if (this.semuaPion) return 1;
    let d = this.dekatFront.get(u.id); if (d === undefined || Math.random() < .03) { d = 1e9; for (const v of s.U) if (s.kawan(v.nat, p)) d = Math.min(d, Math.hypot(v.x - u.x, v.y - u.y)); this.dekatFront.set(u.id, d); }
    return s.musuh(u.nat, p) ? (d < 330 ? 1 : 0) : (D > 20 ? .5 : 0);
  }
  private pion(s: Sim, W: number, H: number, D: number, dt: number, dpr: number) {
    this.pusatPion.length = 0; const { c, K } = this, r = D / 2, ur = Satuan.urai(K.z), e = this.ringkas = Math.max(0, Math.min(1, this.ringkas + (ur > (this.ringkas > .5 ? .35 : .5) ? dt : -dt) * 5)); const yt = (u: Korps) => { const p = this.pos.get(u.id); return p ? p.y + p.my + p.oy : u.y; }; const urut = s.U.filter(u => this.pos.get(u.id)!.v > 0).sort((a, b) => (a.nat === s.pemain ? 1 : 0) - (b.nat === s.pemain ? 1 : 0) || yt(a) - yt(b)); // yang lebih ke bawah menutupi yang di atasnya
    for (const h of this.hilang) { h.t += dt; const [x, y] = K.kePx(h.x, h.y); c.globalAlpha = Math.max(0, 1 - h.t / .5); this.stempel(s, h.u, x, y, r * (1 + h.t * .5), e); } this.hilang = this.hilang.filter(h => h.t < .5);
    const posisi = (u: Korps) => this.posisi(u), S = this.satuan; S.pilih = this.pilih; S.tema = this.tema; S.langkah(s, dt, this.dasar); S.gambar(c, s, K, urut, this.dasar, posisi, D, dt, u => { const p = this.pos.get(u.id); return p ? p.a * p.v * (1 - p.kapal) : 0; }, dpr); const papan: Papan[] = [];
    for (const u of urut) {
      const p = this.pos.get(u.id)!; if (p.v <= 0) continue; const [x, y] = K.kePx(p.x + p.mx + p.ox, p.y + p.my + p.oy); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue; const a = p.a * p.v * (u.keadaan === 'mundur' ? .62 : 1) * (u.jenderal ? .74 : 1);
      if (p.kapal > 0 && this.pulau.aktif) { const [X, Y] = this.pulau.konvoi(c, K, u, p.x, p.y, p.a * p.v * p.kapal, this.tema), q = Math.max(6.5, r * .62); c.globalAlpha = a * p.kapal; const kx = X, ky = Y - q - Math.max(9, r * .8); if (this.pilih.includes(u.id)) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([5, 4]); c.lineDashOffset = -this.t * 14; c.beginPath(); c.arc(kx, ky, q + 5, 0, 7); c.stroke(); c.setLineDash([]); } this.stempel(s, u, kx, ky, q, 0); this.pusatPion.push(kx, ky); if (p.kapal >= 1) continue; } else if (p.kapal > 0) { c.globalAlpha = p.a * p.v * p.kapal; this.kapal(x, y, Math.max(7, Math.min(15, r)), Math.atan2(u.hy, u.hx), NEGARA[u.nat].aksen); if (p.kapal >= 1) continue; } this.pusatPion.push(x, y);
      const al = a * (1 - p.kapal), pl = this.pilih.includes(u.id), bentuk = bentukNegara(s, u.nat); c.globalAlpha = al; if (pl) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([5, 4]); c.lineDashOffset = -this.t * 14; c.beginPath(); c.arc(x, y, r * 1.42 + 4, 0, 7); c.stroke(); c.setLineDash([]); }
      // hentakan kecil saat bertempur, searah hadap
      const g = u.tempur > .18 && u.keadaan === 'serang' ? Math.max(0, Math.sin(this.t * 7 + u.id)) * r * .09 * Math.min(1, u.tempur) : 0; const X = x + u.hx * g, Y = y + u.hy * g; this.stempel(s, u, X, Y, r, e);
      // batang jumlah orang dan organisasi, menempel di tepi bawah papan: hanya korps terpilih dan korps yang lemah
      p.lemah = u.org < (p.lemah ? .6 : .52) || u.men < u.men0 * (p.lemah ? .64 : .56); p.b = Math.max(0, Math.min(1, p.b + (D > 22 && (pl || p.lemah && (u.nat === s.pemain || s.musuh(u.nat, s.pemain))) ? dt : -dt) * 4));
      if (p.b > 0) { const w = r * 1.5, bh = Math.max(2.4, r * .15), by = Y + r * (bentuk === 'belah' ? .74 : .66); c.globalAlpha = al * p.b; c.fillStyle = '#0a1112'; c.fillRect(X - w / 2 - 1.2, by - 1.2, w + 2.4, bh * 2 + 3.4); c.fillStyle = '#e8ece6'; c.fillRect(X - w / 2, by, w * Math.min(1, u.men / u.men0), bh); c.fillStyle = u.org < .3 ? '#ff6a58' : u.org < .55 ? '#e9b44a' : '#66cf86'; c.fillRect(X - w / 2, by + bh + 1, w * u.org, bh); }
      papan.push({ u, x: X, y: Y, a: al, k: bentuk === 'belah' ? .86 : bentuk === 'kotak' ? .98 : .8 });
    }
    S.tanda(c, papan, r, dt); c.globalAlpha = 1;
  }
  private stempel(s: Sim, u: Korps, x: number, y: number, r: number, e = 0) {
    const { c, atlas } = this, b = bentukNegara(s, u.nat), redup = u.keadaan === 'mundur', a = c.globalAlpha; if (e < 1) atlas.gambar(c, x, y, r, u.nat, b, u.tipe, u.no, redup); if (e <= 0) return;
    c.globalAlpha = a * e; atlas.gambar(c, x, y, r, u.nat, b, u.tipe, u.no, redup, true); c.globalAlpha = a; // XXX dan motif memudar, bukan hilang di satu ambang
  }
  private kapal(x: number, y: number, r: number, a: number, w: string) { const { c } = this; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= .5; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * 1.2, 0); c.lineTo(-r * 2.8, -r * .7); c.moveTo(-r * 1.2, 0); c.lineTo(-r * 2.8, r * .7); c.stroke(); c.globalAlpha *= 2; c.fillStyle = w; c.strokeStyle = 'rgba(8,14,15,.7)'; c.beginPath(); c.moveTo(r * 1.3, 0); c.quadraticCurveTo(r * .7, -r * .42, -r * .9, -r * .36); c.lineTo(-r * 1.1, 0); c.lineTo(-r * .9, r * .36); c.quadraticCurveTo(r * .7, r * .42, r * 1.3, 0); c.fill(); c.stroke(); c.fillStyle = 'rgba(8,14,15,.6)'; c.fillRect(-r * .45, -r * .16, r * .7, r * .32); c.restore(); }
  /** Korps di bawah jari. Papan nomor yang benar-benar tersentuh menang, lalu divisi yang tersentuh, lalu papan terdekat dalam jarak longgar. */
  kena(s: Sim, px: number, py: number, hanya: (u: Korps) => boolean, r = 26): Korps | null {
    let b: Korps | null = null, bd = Math.max(r, this.D * .7); const lihat: Korps[] = []; for (const u of s.U) { const p = this.pos.get(u.id); if (!p || p.v <= 0 || !hanya(u)) continue; if (p.kapal < .5) lihat.push(u); const [x, y] = this.K.kePx(p.x + p.mx + p.ox, p.y + p.my + p.oy), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; b = u; } }
    return b && bd <= Math.max(12, this.D * .58) ? b : this.satuan.kena(this.K, lihat, px, py, hanya) ?? b;
  }
  kenaOperasi(s: Sim, px: number, py: number): Operasi | null { let b: Operasi | null = null, bd = 24; for (const o of s.O) { if (o.nat !== s.pemain || o.wakil) continue; const v = this.panahT.get(o.id); if (v && !v.laut && v.a < .1) continue; for (let d = v && !v.laut ? Math.max(o.maju, v.m) : o.maju; d <= o.len; d += 12) { const [x, y] = s.titikDi(o, d), [a, e] = this.K.kePx(x, y), q = Math.hypot(a - px, e - py); if (q < bd) { bd = q; b = o; } } } return b; }
}
const rgbDari = (h: string) => { const p = parseInt(h.slice(1), 16); return `${p >> 16},${(p >> 8) & 255},${p & 255}`; };
function campurPutih(h: string, t = .22) { const p = parseInt(h.slice(1), 16), f = (s: number) => Math.round(((p >> s) & 255) * t + 255 * (1 - t)); return `rgb(${f(16)},${f(8)},${f(0)})`; }

/**
 * Aturan khusus teater: ibu kota yang pindah, armada yang berubah, pendaratan yang disiapkan, bantuan dari luar,
 * keputusan bertanggal, dan tekanan gerilya di belakang garis. Semua datanya ada di Teater.khusus; teater tanpa
 * bidang itu tidak pernah masuk ke berkas ini, dan tidak ada angka acak yang diambil di sini.
 */
import { ARMADA, NEGARA, idN, type Khusus, type Letak, type Peristiwa, type RencanaDarat } from './negara';
import type { Dunia, Kota } from './dunia';
import type { Kejadian, Korps, Negara, Sim, Tipe } from './sim';
import { jalurLaut } from './npc';

/** Keadaan yang ikut disimpan. */
export interface Tambahan {
  /** negara yang memberi jalan tanpa ikut berperang */ pasif: number[];
  /** peristiwa yang sudah terjadi */ sudah: string[];
  rencana: Record<string, { op: number; tunda: number; unit: number[]; usai: boolean; /** berapa kali ditunda karena pantainya dijaga */ mundur: number }>;
  /** kekuatan laut hari ini */ laut: number[];
  /** gangguan jalur per petak 80 km, 0..1 */ rusak: Record<number, number>;
  /** jalur bantuan yang sedang terbuka */ buka: string[];
  /** negara yang baru berdiri, dan harinya */ muda: Record<number, number>;
  gerilya: number;
}
const baru = (): Tambahan => ({ pasif: [], sudah: [], rencana: {}, laut: [], rusak: {}, buka: [], muda: {}, gerilya: -99 });
const HARI = 864e5, PETAK = 8; // sel per petak gerilya

/** Kota menurut nama; ejaan lain boleh ditulis dengan garis tegak. */
export function cariKota(D: Dunia, nama: string): Kota | undefined { for (const n of nama.split('|')) { const k = D.kota.find(q => q.n === n); if (k) return k; } return undefined; }
/** jumlah korps per negara dari susunan awal, untuk layar pilih negara dan bobot ancaman */
export function jumlah(letak: Record<string, Letak[]>): Record<string, [number, number]> { return Object.fromEntries(Object.entries(letak).map(([k, l]) => [k, [l.reduce((a, q) => a + q.inf, 0), l.reduce((a, q) => a + (q.arm ?? 0), 0)]])); }

export class Siasat {
  X: Tambahan = baru(); private kota = new Map<string, Kota | undefined>(); private hariKe = new Map<string, number>(); private petak: number;
  constructor(private s: Sim, private A: Khusus) {
    this.petak = Math.ceil(s.D.gw / PETAK); this.X.pasif = (A.pasif?.[s.sk.id] ?? []).map(idN).filter(i => i > 0);
    // peristiwa yang tanggalnya sudah lewat saat skenario dimulai dianggap sudah tertulis di peta
    for (const p of A.peristiwa ?? []) if (this.hari(p.tgl) < 0) this.X.sudah.push(p.id);
  }
  k(nama: string) { if (!this.kota.has(nama)) this.kota.set(nama, cariKota(this.s.D, nama)); return this.kota.get(nama); }
  /** hari perang untuk sebuah tanggal */
  hari(tgl: string) { let h = this.hariKe.get(tgl); if (h === undefined) this.hariKe.set(tgl, h = (Date.parse(tgl + 'T06:00:00Z') - this.s.mulai.getTime()) / HARI); return h; }
  private pemilik(k: Kota) { return this.s.M.milik[k.s]; }
  /** kabar yang dilihat pemain, siapa pun pelakunya */
  private warta(teks: string, x = 0, y = 0) { if (this.s.pemain >= 0) this.s.kej.push({ t: 'lapor', teks, nat: this.s.pemain, x, y } as Kejadian); }

  // ------------------------------------------------------------ harian
  harian() { this.segarLaut(); this.peristiwa(); this.bantuan(); this.rencana(); this.gerilya(); this.rumah(); }

  // ------------------------------------------------------------ laut
  /** kekuatan laut menurut tanggal, dipotong bila pangkalannya jatuh */
  segarLaut() {
    const s = this.s, A = this.A; this.X.laut = NEGARA.map((q, i) => {
      const j = A.armada?.[q.kode]; let v = ARMADA[q.kode] ?? .15; if (j) for (const [tgl, n] of j) if (this.hari(tgl) <= s.hari) v = n;
      const p = A.pangkalan?.[q.kode], k = p && this.k(p.kota); if (p && k && !s.kawan(i, this.pemilik(k))) v *= p.sisa; return v;
    });
  }
  laut(nat: number) { if (!this.X.laut.length) this.segarLaut(); return this.X.laut[nat]; }

  /** kegiatan menyerang satu lawan pada tanggal ini */
  minat(a: number, b: number) { let v = 1; const s = this.s; for (const m of this.A.minat ?? []) if (idN(m.a) === a && idN(m.b) === b && this.hari(m.dari) <= s.hari && (!m.sampai || this.hari(m.sampai) > s.hari)) v = m.kali; return v; }

  // ------------------------------------------------------------ ibu kota
  /** Pemerintah pindah sebelum ibu kotanya jatuh. true bila ibu kotanya sekarang aman atau sudah dipindah. */
  pindahIbu(n: Negara): boolean {
    const s = this.s, l = this.A.ibu?.[NEGARA[n.id].kode]; if (!l || n.ibu < 0) return false; const D = s.D, kini = D.kota[n.ibu];
    const bahaya = (k: Kota) => { if (!s.kawan(n.id, this.pemilik(k))) return true; const g = D.gw; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const j = k.s + y * g + x; if (x * x + y * y <= 27 && D.walk[j] && s.musuh(n.id, s.M.milik[j])) return true; } return false; };
    if (!bahaya(kini)) return true;
    const mulai = l.findIndex(q => this.k(q) === kini);
    for (const nama of l.slice(mulai + 1)) {
      const k = this.k(nama); if (!k || bahaya(k)) continue; const dari = n.ibu; n.ibu = D.kota.indexOf(k); const susut = this.A.semangat ?? .12;
      for (const u of s.U) if (u.nat === n.id) u.org = Math.max(.12, u.org - susut);
      s.kej.push({ t: 'ibu', nat: n.id, dari, ke: n.ibu, x: k.x, y: k.y }); this.warta(`Pemerintah ${NEGARA[n.id].nama} pindah ke ${k.n}`, k.x, k.y); return true;
    }
    return s.kawan(n.id, this.pemilik(kini));
  }

  // ------------------------------------------------------------ bantuan dari luar
  private bantuan() {
    const s = this.s, X = this.X;
    for (const b of this.A.bantuan ?? []) {
      const id = idN(b.untuk), n = s.N[id]; if (!n?.hidup || n.lemah) continue; const ada = X.buka.includes(b.nama);
      const buka = this.hari(b.dari) <= s.hari && (!b.sampai || this.hari(b.sampai) > s.hari) && b.lewat.every(q => { const k = this.k(q); return !k || !s.musuh(id, this.pemilik(k)); });
      if (buka) n.industri = Math.min(600, n.industri + b.industri);
      if (buka !== ada) { X.buka = buka ? [...X.buka, b.nama] : X.buka.filter(q => q !== b.nama); if (s.hari > 2 && s.pemain >= 0 && (s.kawan(id, s.pemain) || s.musuh(id, s.pemain))) this.warta(buka ? `${b.nama} dibuka untuk ${NEGARA[id].nama}` : `${b.nama} terputus`); }
    }
  }

  // ------------------------------------------------------------ keputusan bertanggal
  private peristiwa() {
    const s = this.s, X = this.X;
    for (const p of this.A.peristiwa ?? []) {
      if (X.sudah.includes(p.id) || this.hari(p.tgl) > s.hari) continue; if (p.sampai && this.hari(p.sampai) < s.hari) { X.sudah.push(p.id); continue; }
      const a = idN(p.a), b = idN(p.b), A = s.N[a], B = s.N[b]; if (!A || !B || !A.hidup || A.lemah || (p.t !== 'berdiri' && (!B.hidup || B.lemah))) { X.sudah.push(p.id); continue; }
      if (p.npc && A.pemain) { X.sudah.push(p.id); continue; }
      if (p.pegang && !p.pegang.every(([n, k]) => { const q = this.k(k); return q && s.kawan(idN(n), this.pemilik(q)); })) continue;
      X.sudah.push(p.id); if (this.lakukan(p, a, b) && p.teks) this.warta(p.teks);
    }
  }
  private lakukan(p: Peristiwa, a: number, b: number): boolean {
    const s = this.s;
    switch (p.t) {
      case 'perang': if (s.musuh(a, b)) return false; if (s.kawan(a, b)) return false; s.nyatakan(a, b); return true;
      case 'lintas': if (s.musuh(a, b) || s.kawan(a, b)) return false; s.sekutu[a * 64 + b] = s.sekutu[b * 64 + a] = 1; if (!this.X.pasif.includes(b)) this.X.pasif.push(b); s.M.hitungUlang(); return true;
      case 'sekutu': this.gabungKubu(a, b); return true;
      case 'gabung': return this.gabung(a, b, p.peta!);
      case 'berdiri': return this.berdiri(a, b, p);
      case 'banjir': this.pasangBanjir(); return true;
    }
  }
  private pasangBanjir() { const b = this.s.D.banjir1938; if (b) this.s.cuaca?.setelBanjir(b); }
  /** cuaca dibuat sesudah siasat: pasang keadaan yang sudah tertulis di tanggal mulai atau di simpanan */ siapkanMedan() { for (const p of this.A.peristiwa ?? []) if (p.t === 'banjir' && this.X.sudah.includes(p.id)) this.pasangBanjir(); }
  /** negara `a` masuk ke kubu `b` sepenuhnya: sekutu dari sekutunya, lawan dari lawannya */
  gabungKubu(a: number, b: number) {
    const s = this.s; if (s.musuh(a, b)) return; this.X.pasif = this.X.pasif.filter(q => q !== a); const S = (x: number, y: number, v: number) => { s.sekutu[x * 64 + y] = s.sekutu[y * 64 + x] = v; };
    for (const n of s.N) if (n.hidup && n.id !== a && s.kawan(b, n.id) && !s.musuh(a, n.id)) S(a, n.id, 1);
    for (const n of s.N) if (n.hidup && n.id !== a && s.musuh(b, n.id) && !this.X.pasif.includes(n.id)) { S(a, n.id, 0); s.perang[a * 64 + n.id] = s.perang[n.id * 64 + a] = 1; s.N[a].ikut = n.ikut = true; }
    s.N[a].blok = s.N[b].blok; s.gambarUlang();
  }
  /** tanah `a` yang di peta tahun `peta` milik `b` berpindah tanpa tembakan, menyapu dari perbatasannya */
  private serahkanTanah(a: number, b: number, peta: number, benih: number[], inti: boolean) {
    const { D, M } = this.s, w = D.awal[peta]?.milik; if (!w) return 0; const kena = new Uint8Array(D.n); let n = 0;
    for (let i = 0; i < D.n; i++) if (M.milik[i] === a && w[i] === b) { kena[i] = 1; n++; if (inti) M.inti[i] = b; }
    if (!benih.length) for (let i = 0; i < D.n; i++) if (kena[i] && M.d8.some(d => M.milik[i + d] === b && D.walk[i + d])) benih.push(i);
    if (!benih.length) for (let i = 0; i < D.n && !benih.length; i++) if (kena[i] && D.walk[i]) benih.push(i);
    let kini = benih; for (const i of kini) kena[i] = 2; let t = 0;
    const sapu = () => { while (kini.length) { const l: number[] = []; for (const i of kini) { if (D.walk[i] && M.milik[i] === a && w[i] === b) M.serahkan(i, b, t); for (let q = 0; q < 4; q++) { const j = i + M.d8[q]; if (kena[j] === 1) { kena[j] = 2; l.push(j); } } } kini = l; t += .045; } };
    sapu(); for (let i = 0; i < D.n; i++) if (kena[i] === 1) { kena[i] = 2; kini = [i]; sapu(); } // pulau dan kantong yang terpisah
    return n;
  }
  private gabung(a: number, b: number, peta: number): boolean {
    const s = this.s, w = s.D.awal[peta]?.milik; if (!w || !s.kawan(a, b) || s.N[a].pemain || !this.serahkanTanah(a, b, peta, [], true)) return false;
    for (const u of s.U) if (u.nat === a && w[s.sel(u.x, u.y)] === b) { u.mutu = (u.mutu ?? 1) * NEGARA[a].mutu / NEGARA[b].mutu; u.nat = b; u.no = ++s.N[b].no[u.tipe]; }
    for (const o of [...s.O]) if (o.nat === a) s.batalkan(o.id); s.setelNilai0(a); s.setelNilai0(b); return true;
  }
  private berdiri(a: number, b: number, p: Peristiwa): boolean {
    const s = this.s, n = s.N[b]; if (n.hidup || n.ibu < 0) return false; const k = s.D.kota[n.ibu]; n.hidup = true; n.lemah = 0; this.X.muda[b] = s.hari; n.nilai0 = 1; n.orang = 2e5; n.industri = 20; this.gabungKubu(b, a);
    this.serahkanTanah(a, b, p.peta!, [k.s], false); for (let i = 0; i < (p.korps ?? 1); i++) { const c = s.selKawan(k.x + (i % 2 ? 30 : -30) * Math.ceil(i / 2), k.y, b, 6), u = s.buat(b, 'inf', (c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10, .6); u.org = .5; } return true;
  }
  /** negara yang baru berdiri belum dinilai dari luas tanahnya; pemerintahan bentukan tidak dinilai dari kota inti */
  masihMuda(nat: number) { return s0(this.X.muda[nat], this.s.hari) < 25; }
  pelindungHilang(nat: number) { const p = this.A.bentukan?.[NEGARA[nat].kode]; if (!p) return false; const q = this.s.N[idN(p)]; return !q.hidup || q.lemah > 0; }
  bentukan(nat: number) { return !!this.A.bentukan?.[NEGARA[nat].kode]; }

  // ------------------------------------------------------------ pendaratan yang disiapkan
  /** Rencana untuk satu negara, untuk ditampilkan atau dijalankan pemain. */
  daftarRencana(nat: number): { r: RencanaDarat; hari: number; usai: boolean; berlayar: boolean }[] { return (this.A.rencana ?? []).filter(r => idN(r.nat) === nat).map(r => { const z = this.X.rencana[r.nama]; return { r, hari: this.hari(r.tgl), usai: !!z?.usai, berlayar: !!z?.op }; }); }
  private rencana() {
    const s = this.s; let siap = 1; // paling banyak satu korps diberangkatkan ke pelabuhan tiap hari
    for (const r of this.A.rencana ?? []) {
      const h = this.hari(r.tgl); if (s.hari < h - 50) continue; const id = idN(r.nat), n = s.N[id]; if (!n?.hidup || n.lemah || n.pemain) continue;
      const z = this.X.rencana[r.nama] ??= { op: 0, tunda: 0, unit: [], usai: false, mundur: 0 }; if (z.usai) continue;
      const a = this.k(r.dari), e = this.k(r.ke), lepas = () => { for (const i of z.unit) { const u = s.uMap.get(i); if (u && u.tugas === r.nama) { u.tugas = undefined; if (!u.op) s.bebaskan(u); } } z.unit = []; }; if (!a || !e) { z.usai = true; continue; }
      const milik = this.pemilik(e);
      if (z.op) { if (s.O.some(o => o.id === z.op)) continue; z.op = 0; lepas(); if (s.kawan(id, milik)) z.usai = true; else z.tunda = s.hari + 14; continue; }
      if (s.hari > h + (r.batas ?? 70)) { z.usai = true; lepas(); continue; }
      if (s.kawan(id, milik) && s.hari >= h) { // tujuannya sudah di tangan kawan: cukup diantar
        if (r.antar) { const uu = z.unit.map(i => s.uMap.get(i)).filter((u): u is Korps => !!u && u.tugas === r.nama); if (!uu.length && s.hari < h + 6) { /* menunggu korpsnya dipilih di bawah */ } else { const u = uu.find(q => Math.hypot(q.x - e.x, q.y - e.y) > 120 && !q.jalur); if (u) { u.jaga = null; s.kirim(u, e.x, e.y, true); u.tugas = undefined; z.unit = z.unit.filter(i => i !== u.id); continue; } z.usai = true; lepas(); continue; } }
        else { z.usai = true; lepas(); continue; }
      }
      z.unit = z.unit.filter(i => s.uMap.get(i)?.tugas === r.nama); if (!s.kawan(id, this.pemilik(a)) || s.hari < z.tunda) continue;
      if (r.sesudah && !r.sesudah.every(q => { const k = this.k(q); return !k || s.kawan(id, this.pemilik(k)); })) continue;
      // kumpulkan pasukan di pelabuhan asal
      const uu = z.unit.map(i => s.uMap.get(i)!), perlu = (t: Tipe) => (t === 'inf' ? r.inf : r.arm ?? 0) - uu.filter(u => u.tipe === t).length; const d = (u: Korps) => Math.hypot(u.x - a.x, u.y - a.y);
      for (const t of ['inf', 'arm'] as Tipe[]) for (let q = perlu(t); q > 0; q--) {
        const c = s.U.filter(u => u.nat === id && u.tipe === t && !u.tugas && !u.op && !u.jalur && u.keadaan === 'garis' && u.org > .5 && u.men > u.men0 * .5 && u.tempur < .06 && !(u.rumah && Math.hypot(u.rumah[0] - e.x, u.rumah[1] - e.y) > u.rumah[2])).map(u => ({ u, v: d(u) + u.beban * 60 - (r.satuan && u.nama.startsWith(r.satuan) ? 1e5 : 0) })).sort((x, y) => x.v - y.v)[0]?.u;
        if (!c) break; const dekat = d(c) < 150; if (!dekat && siap <= 0) break; if (!dekat) siap--; c.tugas = r.nama; z.unit.push(c.id); uu.push(c); s.pindahkan(c, a.x, a.y);
      }
      const layar = Math.min(16, Math.hypot(a.x - e.x, a.y - e.y) * 1.25 / 230); if (s.hari < h - layar || !s.musuh(id, milik)) continue; /* berangkat lebih awal supaya tiba pada tanggalnya */ const ada = uu.filter(u => d(u) < 170 && u.keadaan === 'garis' && !u.jalur);
      if (!ada.length || ada.length < Math.ceil((r.inf + (r.arm ?? 0)) * .6) && s.hari < h + 25) continue;
      let jaga = 0; for (const u of s.U) if (s.kawan(u.nat, milik) && u.keadaan !== 'laut' && Math.hypot(u.x - e.x, u.y - e.y) < 115) jaga += s.daya(u) * (1 + .5 * u.parit); const serbu = ada.reduce((q, u) => q + s.daya(u), 0);
      // pantai yang dijaga kuat membuat konvoi menunggu; terlalu lama menunggu berarti rencananya gagal
      if (jaga > serbu * 1.05 || s.armada(id) < s.armadaMusuh(id) * .9) { z.mundur++; z.tunda = s.hari + 5; continue; }
      const p = this.jalur(a, e, r.lanjut); if (!p) { z.tunda = s.hari + 10; if (++z.mundur > 5) { z.usai = true; lepas(); } continue; }
      const o = s.serang(id, p, ada.map(u => u.id), 'darat'); if (o) { z.op = o.id; o.nama = r.nama; } else z.tunda = s.hari + 5;
    }
  }
  /** rute kapal antara dua kota pantai, lalu ke pedalaman */
  jalur(a: Kota, e: Kota, lanjut?: string): [number, number][] | null {
    const s = this.s, g = s.D.gw, P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10], la = airDekat(s, a.s), le = airDekat(s, e.s); if (la < 0 || le < 0) return null;
    const p = jalurLaut(s, P(a.s), P(la), P(le), P(e.s)); if (!p) return null; const k = lanjut ? this.k(lanjut) : undefined; if (k) p.push(P(k.s)); return p;
  }

  // ------------------------------------------------------------ gerilya
  /**
   * Penduduk di tanah pendudukan melumpuhkan rel dan gudang yang tidak dijaga. Yang berubah hanya ongkos suplai:
   * kepemilikan sel tidak pernah disentuh, jadi garis depan tidak bisa berlubang karenanya. Seperempat peta tiap hari.
   */
  private gerilya() {
    const G = this.A.gerilya; if (!G) return; const s = this.s, { D, M } = s, g = D.gw, w = this.petak, h = Math.ceil(D.gh / PETAK), giliran = Math.floor(s.hari) % 4, X = this.X; const kuat = NEGARA.map(q => G.inti[q.kode] ?? 0), jaga = NEGARA.map((q, i) => G.penjaga.includes(q.kode) ? i : -1);
    const uu = s.U.filter(u => jaga[u.nat] >= 0 && u.keadaan !== 'laut'); const basis = G.basis.map(b => { const [x, y] = this.A.proyeksi(b.di[0], b.di[1]); return { x, y, r: b.r, kuat: b.kuat }; });
    for (let zy = giliran; zy < h; zy += 4) for (let zx = 0; zx < w; zx++) {
      let darat = 0, duduk = 0, lawan = 0; const y0 = zy * PETAK, x0 = zx * PETAK;
      for (let y = y0; y < Math.min(D.gh, y0 + PETAK); y += 2) for (let x = x0; x < Math.min(g, x0 + PETAK); x += 2) { const i = y * g + x; if (!D.walk[i]) continue; darat++; const o = M.milik[i], c = M.inti[i]; if (o !== c && kuat[c] > 0 && jaga[o] >= 0 && M.diFront[i] < 0) { duduk++; lawan += kuat[c]; } }
      const z = zy * w + zx, lama = X.rusak[z] ?? 0; if (!duduk && !lama) continue; let v = lama;
      if (duduk * 4 >= darat && duduk > 1) {
        const cx = (x0 + PETAK / 2) * 10, cy = (y0 + PETAK / 2) * 10; let t = lawan / duduk; for (const b of basis) { const q = Math.hypot(b.x - cx, b.y - cy) / b.r; if (q < 1) t += b.kuat * (1 - q * .6); }
        let p = 0; for (const u of uu) { const q = Math.hypot(u.x - cx, u.y - cy); if (q < 150) p += (1 - q / 150) * (u.jaga ? 1.7 : .9) * Math.min(1, u.men0 / 30000) * (u.org < .3 ? .5 : 1); }
        t = Math.max(0, Math.min(.95, t * Math.max(0, 1 - p))); v = t > v ? Math.min(t, v + G.naik * 4) : Math.max(t, v - G.turun * 4);
      } else v = Math.max(0, v - G.turun * 8);
      v = Math.round(v * 1000) / 1000; if (v > 0) X.rusak[z] = v; else delete X.rusak[z]; this.pasangRusak(zx, zy, v, G.rusak);
      if (v > .55 && lama <= .55 && s.hari - X.gerilya > 45 && s.pemain >= 0 && (jaga[s.pemain] >= 0 || kuat[s.pemain] > 0)) { X.gerilya = s.hari; this.warta('Gerilya memutus rel di belakang garis', (x0 + 4) * 10, (y0 + 4) * 10); }
    }
  }
  private pasangRusak(zx: number, zy: number, v: number, f: number) { const { K, M } = this.s, q = PETAK / 2, a = K.biayaSup0, b = K.biayaSup; for (let y = zy * q; y < Math.min(K.h, zy * q + q); y++) for (let x = zx * q; x < Math.min(K.w, zx * q + q); x++) { const j = y * K.w + x, i = K.wakil(j); b[j] = v > 0 && M.milik[i] !== M.inti[i] ? a[j] * (1 + (f - 1) * v) : a[j]; } }
  /** sesudah memuat simpanan */
  pulihkan(X: Tambahan) { this.X = { ...baru(), ...X }; this.siapkanMedan(); const G = this.A.gerilya; if (G) for (const [z, v] of Object.entries(this.X.rusak)) this.pasangRusak(+z % this.petak, (+z / this.petak) | 0, v, G.rusak); }
  /** petak berel yang paling terganggu, untuk penjaga jalur */
  jalurRawan(nat: number): { x: number; y: number; v: number }[] {
    const s = this.s, D = s.D, g = D.gw, o: { x: number; y: number; v: number }[] = [];
    for (const [z, v] of Object.entries(this.X.rusak)) { if (v < .3) continue; const x0 = (+z % this.petak) * PETAK, y0 = ((+z / this.petak) | 0) * PETAK; let r = -1, bd = 99; for (let y = 0; y < PETAK; y++) for (let x = 0; x < PETAK; x++) { const i = (y0 + y) * g + x0 + x; if (D.rel[i] > 120 && D.walk[i] && s.kawan(nat, s.M.milik[i])) { const d = Math.abs(x - 3.5) + Math.abs(y - 3.5); if (d < bd) { bd = d; r = i; } } } if (r >= 0) o.push({ x: (r % g + .5) * 10, y: (((r / g) | 0) + .5) * 10, v }); }
    return o.sort((a, b) => b.v - a.v);
  }

  // ------------------------------------------------------------ korps yang enggan pergi
  /** daerah asal yang jatuh tidak lagi mengikat: korpsnya menetap di tempat ia berada sekarang */
  private rumah() { const s = this.s; for (const u of s.U) if (u.rumah && s.musuh(u.nat, s.milikDi(u.rumah[0], u.rumah[1])) && Math.hypot(u.x - u.rumah[0], u.y - u.rumah[1]) > 60) u.rumah = [Math.round(u.x), Math.round(u.y), Math.max(150, u.rumah[2])]; }

  // ------------------------------------------------------------ suplai
  /** Sumber suplai: ibu kota, gudang setempat di tanah asli, dan pelabuhan menurut keadaan laut. */
  sumber(id: number): { j: number; g: number }[] {
    const s = this.s, L = this.A.logistik!, { D, M, K } = s, g = D.gw, src: { j: number; g: number }[] = [], a = s.armada(id), m = s.armadaMusuh(id), P = L.pelabuhan, laut = a >= m * 1.5 ? P.kuasa : a >= m * .67 ? P.rebut : P.blokade;
    D.kota.forEach((k, i) => {
      const o = M.milik[k.s]; if (!s.kawan(id, o)) return; const umur = s.hari - M.direbut[k.s]; let v = 1e9; const j = K.idx((k.s % g + .5) * 10, (((k.s / g) | 0) + .5) * 10);
      if (i === s.N[o].ibu) v = 0; if (k.p >= L.lumbung.p && M.inti[k.s] === o && umur > 10 && s.kompCukup(j)) v = Math.min(v, k.p > 900 ? 6 : L.lumbung.g); if (k.p >= P.p && umur > 4 && s.dekatLaut(k.s)) v = Math.min(v, laut);
      if (v < 1e9) src.push({ j, g: v });
    });
    for (const u of s.U) if (u.pijak && s.kawan(id, u.nat)) { const [x, y, h] = u.pijak; if (s.hari - h > 21) u.pijak = undefined; else if (s.own(x, y, id)) src.push({ j: K.idx(x, y), g: Math.min(14, laut) }); }
    if (!src.length) for (const k of D.kota) if (M.milik[k.s] === id) src.push({ j: K.idx((k.s % g + .5) * 10, (((k.s / g) | 0) + .5) * 10), g: 16 });
    return src;
  }
}
const s0 = (mulai: number | undefined, kini: number) => mulai === undefined ? 1e9 : kini - mulai;
/** petak laut lepas terdekat; teluk mungil dan muara yang terkepung daratan dilewati */
function airDekat(s: Sim, c: number) { const g = s.D.gw, J = s.D.jenis, lepas = (j: number) => { let n = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (J[j + y * g + x] === 0) n++; return n >= 17; }; let b = -1, bd = 101; for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const j = c + y * g + x; if (x * x + y * y < bd && J[j] === 0 && lepas(j)) { bd = x * x + y * y; b = j; } } return b; }

/** Bagian jalur yang paling jauh dari rel, sungai yang dilayari, atau pelabuhan kawan, km. */
export function jauhDariJalur(s: Sim, nat: number, p: [number, number][]): number {
  const K = s.K, D = s.D; let maks = 0, kini = 0; const dekat = (j: number) => { const x = j % K.w, y = (j / K.w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = (y + dy) * K.w + x + dx; if (K.jalurAngkut[q]) return true; } return false; };
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(L / 20)); for (let q = 1; q <= n; q++) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q / n, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q / n; if (dekat(K.idx(x, y)) || s.dekatLaut(s.sel(x, y)) && s.armada(nat) > s.armadaMusuh(nat)) kini = 0; else maks = Math.max(maks, kini += L / n); } }
  void D; return maks;
}

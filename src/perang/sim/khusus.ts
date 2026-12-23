/**
 * Aturan khusus teater: ibu kota yang pindah, armada yang berubah, pendaratan yang disiapkan, bantuan dari luar,
 * keputusan bertanggal, dan tekanan gerilya di belakang garis. Semua datanya ada di Teater.khusus; teater tanpa
 * bidang itu tidak pernah masuk ke berkas ini, dan tidak ada angka acak yang diambil di sini.
 */
import { ARMADA, NEGARA, T, idN, type Khusus, type Peristiwa, type RencanaDarat } from './negara';
import type { Dunia, Kota } from './dunia';
import type { Kejadian, Korps, Negara, Operasi, Sim, Tipe } from './sim';
import { jalurLaut } from './npc';

/** Keadaan yang ikut disimpan. */
export interface Tambahan {
  /** negara yang memberi jalan tanpa ikut berperang */ pasif: number[];
  /** peristiwa yang sudah terjadi */ sudah: string[];
  /** satuan pendarat pemain yang sudah sekali disuruh menunggu di pelabuhannya */ siaga?: number[];
  rencana: Record<string, { op: number; tunda: number; unit: number[]; usai: boolean; /** berapa kali ditunda karena pantainya dijaga */ mundur: number; /** kota pertamanya sudah direbut dan serbuan dilanjutkan dari sana */ terus?: boolean; /** pasukannya mengamankan kota yang baru direbut sampai hari ini */ aman?: number; /** dijalankan pemain, sejak hari ini */ mulai?: number }>;
  /** kekuatan laut hari ini */ laut: number[];
  /** gangguan jalur per petak 80 km, 0..1 */ rusak: Record<number, number>;
  /** jalur bantuan yang sedang terbuka */ buka: string[];
  /** negara yang baru berdiri, dan harinya */ muda: Record<number, number>;
  gerilya: number;
  /** pekerjaan harian yang belum dikerjakan hari ini */ sisa: number;
  /** kabar perlawanan berakhir yang baru saja dikirim: 'KODE kota|hari' */ sapu: string[];
  /** daerah yang sedang melebur: [dari, ke] */ lebur: [number, number][];
  /** permintaan jalan yang belum dijawab pemain */ minta?: { id: string; a: number; b: number; hari: number };
}
const baru = (): Tambahan => ({ pasif: [], sudah: [], rencana: {}, laut: [], rusak: {}, buka: [], muda: {}, gerilya: -99, sisa: 0, sapu: [], lebur: [] });
const PETAK = 8; // sel per petak gerilya

/** Kota menurut nama; ejaan lain boleh ditulis dengan garis tegak. */
export function cariKota(D: Dunia, nama: string): Kota | undefined { for (const n of nama.split('|')) { const k = D.kota.find(q => q.n === n); if (k) return k; } return undefined; }

export class Siasat {
  X: Tambahan = baru(); private kota = new Map<string, Kota | undefined>(); private hariKe = new Map<string, number>(); private petak: number;
  constructor(private s: Sim, private A: Khusus) {
    this.petak = Math.ceil(s.D.gw / PETAK); this.X.pasif = (A.pasif?.[s.sk.id] ?? []).map(idN).filter(i => i > 0);
    // peristiwa yang tanggalnya sudah lewat saat skenario dimulai dianggap sudah tertulis di peta
    for (const p of A.peristiwa ?? []) if (this.hari(p.tgl) < 0) this.X.sudah.push(p.id);
  }
  k(nama: string) { if (!this.kota.has(nama)) this.kota.set(nama, cariKota(this.s.D, nama)); return this.kota.get(nama); }
  /** hari perang untuk sebuah tanggal */
  hari(tgl: string) { let h = this.hariKe.get(tgl); if (h === undefined) this.hariKe.set(tgl, h = (Date.parse(tgl + 'T06:00:00Z') - this.s.mulai.getTime()) / this.s.msHari); return h; }
  private pemilik(k: Kota) { return this.s.M.milik[k.s]; }
  /** kabar yang dilihat pemain, siapa pun pelakunya */
  private warta(teks: string, x = 0, y = 0) { if (this.s.pemain >= 0) this.s.kej.push({ t: 'lapor', teks, nat: this.s.pemain, x, y } as Kejadian); }

  // ------------------------------------------------------------ harian
  harian() { this.mulaiHari(); while (this.X.sisa > 0) this.cicil(); }
  /** pergantian hari: hanya yang murah; sisanya dicicil satu per langkah supaya tidak ada bingkai yang tersendat */
  mulaiHari() { while (this.X.sisa > 0) this.cicil(); if (this.X.minta && this.s.hari - this.X.minta.hari > 2) this.jawab(false); this.segarLaut(); this.peristiwa(); this.selesaiLebur(); this.bantuan(); this.X.sisa = 4; }
  cicil() { switch (this.X.sisa) { case 4: this.rencana(); break; case 3: this.gerilya(); break; case 2: this.sapuPulau(); this.rambatkan(); break; case 1: this.rumah(); break; default: return; } this.X.sisa--; }

  // ------------------------------------------------------------ laut
  /** kekuatan laut menurut tanggal, dipotong bila pangkalannya jatuh */
  segarLaut() {
    const s = this.s, A = this.A; this.X.laut = NEGARA.map((q, i) => {
      const j = A.armada?.[q.kode]; let v = ARMADA[q.kode] ?? .15; if (j) for (const [tgl, n] of j) if (this.hari(tgl) <= s.hari) v = n;
      const p = A.pangkalan?.[q.kode], k = p && this.k(p.kota); if (p && k && !s.kawan(i, this.pemilik(k))) v *= p.sisa; return v;
    });
  }
  laut(nat: number) { if (!this.X.laut.length) this.segarLaut(); return this.X.laut[nat]; }

  penampung(sel: number, a: number) { const p = this.A.penampung?.[NEGARA[a].kode]; if (!p || this.s.N[a].pemain || this.s.milikAwal[sel] === a || this.s.M.inti[sel] === a) return a; const q = idN(p); return this.s.N[q].hidup && !this.s.N[q].lemah && this.s.kawan(a, q) ? q : a; }
  /** Tekanan di luar operasi, per pasangan penyerang dan pemilik sel. NPC yang sedang tidak berminat menyerang juga tidak mendorong garisnya. */
  private tekanN = new Float32Array(64 * 64); private tekanHari = -1;
  tekan() { const s = this.s, h = Math.floor(s.hari); if (h === this.tekanHari) return this.tekanN; this.tekanHari = h; const u = this.A.tekan ?? 1; for (const a of s.N) for (const b of s.N) this.tekanN[a.id * 64 + b.id] = u * (a.pemain || !s.musuh(a.id, b.id) ? 1 : Math.min(1, this.minat(a.id, b.id) ** .8)); return this.tekanN; }
  /** kota yang sedang menjadi sasaran utama menurut rencana perang zaman itu */
  sasaran(id: number, kota: string) { let v = 1; const s = this.s; for (const q of this.A.sasaran ?? []) if (q.kota === kota && idN(q.a) === id && this.hari(q.dari) <= s.hari && (!q.sampai || this.hari(q.sampai) > s.hari)) v = q.kali; return v; }
  /** korps penuh terbanyak yang dibentuk NPC pada tanggal ini */
  batasKorps(id: number): number | undefined { const b = this.A.batasKorps?.[NEGARA[id].kode]; if (!Array.isArray(b)) return b; let v: number | undefined; for (const [tgl, n] of b) if (this.hari(tgl) <= this.s.hari) v = n; return v; }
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
      s.kej.push({ t: 'ibu', nat: n.id, dari, ke: n.ibu, x: k.x, y: k.y }); return true;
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
      const a = idN(p.a), b = idN(p.b), A = s.N[a], B = s.N[b]; if (!A || !B || !A.hidup || A.lemah || (p.t !== 'berdiri' && p.t !== 'susun' && p.t !== 'kabar' && (!B.hidup || B.lemah))) { X.sudah.push(p.id); continue; }
      if (p.npc && A.pemain || p.t === 'minta' && !A.pemain) { X.sudah.push(p.id); continue; }
      if (p.pegang && !p.pegang.every(([n, k]) => { const q = this.k(k); return q && s.kawan(idN(n), this.pemilik(q)); })) continue; const G = p.dekat;
      if (G && !G.kota.some(q => { const k = this.k(q); return k && s.U.some(u => u.nat === idN(G.nat) && u.keadaan !== 'laut' && Math.hypot(u.x - k.x, u.y - k.y) < G.km); })) continue;
      X.sudah.push(p.id); if (this.lakukan(p, a, b) && p.teks) this.warta(p.teks, ...(p.di ? this.A.proyeksi(...p.di) : [0, 0]) as [number, number]);
    }
  }
  private lakukan(p: Peristiwa, a: number, b: number): boolean {
    const s = this.s;
    switch (p.t) {
      case 'perang': if (s.musuh(a, b)) return false; if (s.kawan(a, b)) return false; s.nyatakan(a, b); return true;
      case 'lintas': if (s.musuh(a, b) || s.kawan(a, b)) return false; s.sekutu[a * 64 + b] = s.sekutu[b * 64 + a] = 1; if (!this.X.pasif.includes(b)) this.X.pasif.push(b); s.M.hitungUlang(); return true;
      case 'sekutu': this.gabungKubu(a, b); return true;
      case 'minta': if (s.musuh(a, b) || s.kawan(a, b)) return false; this.X.minta = { id: p.id, a, b, hari: s.hari }; s.kej.push({ t: 'minta', id: p.id, nat: a, ke: b }); return false;
      case 'gabung': return this.gabung(a, b, p.peta!);
      case 'berdiri': return this.berdiri(a, b, p);
      case 'banjir': this.pasangBanjir(); return true;
      case 'kabar': return true;
      case 'susun': { const ada = new Set(s.U.map(u => u.nama)), L = (p.satuan ?? []).filter(l => { const k = this.k(l.kota); return k && !(l.nama && ada.has(l.nama)) && s.kawan(a, this.pemilik(k)); }); const lama = new Set(s.U.map(u => u.id)); s.susunLetak(a, L); s.komando?.sambut(s.U.filter(u => !lama.has(u.id))); return L.length > 0; }
    }
  }
  /** Jawaban pemain atas permintaan jalan. Diam sampai dua hari dibaca sebagai penolakan. */
  jawab(ya: boolean) { const m = this.X.minta; if (!m) return; this.X.minta = undefined; if (ya) this.gabungKubu(m.a, m.b); else if (!this.s.musuh(m.a, m.b)) { this.s.nyatakan(m.b, m.a); for (const n of this.s.N) if (n.hidup && n.id !== m.b && this.s.kawan(m.b, n.id) && !this.s.musuh(n.id, m.a) && this.lintasan(m.b, n.id)) this.s.nyatakan(n.id, m.a, true); /* pasukannya menyerang dari negeri yang sudah memberinya jalan */ } }
  private lintasan(a: number, b: number) { return (this.A.peristiwa ?? []).some(p => p.t === 'lintas' && idN(p.a) === a && idN(p.b) === b); }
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
    if (inti) for (let i = 0; i < D.n; i++) if (kena[i] && M.diFront[i] >= 0) M.pindah(i, b, M.direbut[i], M.utuh[i]); // garis depan ditangani langsung; bentuknya tidak berubah karena keduanya sekubu
    let kini = benih; for (const i of kini) kena[i] = 2; let t = 0;
    const sapu = () => { while (kini.length) { const l: number[] = []; for (const i of kini) { if (D.walk[i] && M.milik[i] === a && w[i] === b) M.serahkan(i, b, t); for (let q = 0; q < 4; q++) { const j = i + M.d8[q]; if (kena[j] === 1) { kena[j] = 2; l.push(j); } } } kini = l; t += .045; } };
    sapu(); for (let i = 0; i < D.n; i++) if (kena[i] === 1) { kena[i] = 2; kini = [i]; sapu(); } // pulau dan kantong yang terpisah
    return n;
  }
  private gabung(a: number, b: number, peta: number): boolean {
    const s = this.s, w = s.D.awal[peta]?.milik; if (!w || !s.kawan(a, b) || s.N[a].pemain || !this.serahkanTanah(a, b, peta, [], true)) return false;
    for (const u of s.U) if (u.nat === a && w[s.sel(u.x, u.y)] === b) { u.mutu = (u.mutu ?? 1) * NEGARA[a].mutu / NEGARA[b].mutu; u.nat = b; u.no = ++s.N[b].no[u.tipe]; }
    for (const o of [...s.O]) if (o.nat === a) s.batalkan(o.id); this.X.lebur.push([a, b]); s.setelNilai0(a); s.setelNilai0(b); return true;
  }
  melebur(nat: number) { return this.X.lebur.some(q => q[0] === nat); }
  /** negara yang sudah melebur dan tidak punya tanah lagi berhenti tanpa disebut menyerah */
  private selesaiLebur() { const s = this.s; for (const [a, b] of [...this.X.lebur]) { const n = s.N[a]; if (n.hidup && !n.lemah && s.M.luas[a] >= 14 && s.M.menunggu(a)) continue; this.X.lebur = this.X.lebur.filter(q => q[0] !== a); if (!n.hidup || n.lemah || !s.N[b].hidup || s.M.luas[a] >= 14) continue; /* sisa tanahnya memang tetap miliknya: sejak ini ia dinilai seperti negara lain */ for (const u of s.U) if (u.nat === a) { u.mutu = (u.mutu ?? 1) * NEGARA[a].mutu / NEGARA[b].mutu; u.nat = b; } for (let i = 0; i < s.D.n; i++) if (s.M.milik[i] === a) { if (s.D.walk[i]) s.M.pindah(i, b, s.M.direbut[i], s.M.utuh[i]); else s.M.milik[i] = b; } s.tamat(n); } }
  private berdiri(a: number, b: number, p: Peristiwa): boolean {
    const s = this.s, n = s.N[b]; if (n.hidup || n.ibu < 0) return false; const k = s.D.kota[n.ibu]; n.hidup = true; n.lemah = 0; this.X.muda[b] = s.hari; n.nilai0 = 1; n.orang = 2e5; n.industri = 20; this.gabungKubu(b, a);
    this.serahkanTanah(a, b, p.peta!, [k.s], false); for (let i = 0; i < (p.korps ?? 1); i++) { const c = s.selKawan(k.x + (i % 2 ? 30 : -30) * Math.ceil(i / 2), k.y, b, 6), u = s.buat(b, 'inf', (c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10, .6); u.org = .5; } return true;
  }
  /** negara yang baru berdiri belum dinilai dari luas tanahnya; pemerintahan bentukan tidak dinilai dari kota inti */
  masihMuda(nat: number) { return s0(this.X.muda[nat], this.s.hari) < 25; }
  pelindungHilang(nat: number) { const p = this.A.bentukan?.[NEGARA[nat].kode]; if (!p) return false; const q = this.s.N[idN(p)]; return !q.hidup || q.lemah > 0; }
  /** tentara kiriman: negerinya di luar peta, jadi tidak pernah menyerah karena kota */ kiriman(nat: number) { return !!this.A.kiriman?.includes(NEGARA[nat].kode); }
  bentukan(nat: number) { return !!this.A.bentukan?.[NEGARA[nat].kode]; }

  // ------------------------------------------------------------ pendaratan yang disiapkan
  /** Rencana untuk satu negara, untuk ditampilkan atau dijalankan pemain. */
  daftarRencana(nat: number): { r: RencanaDarat; hari: number; usai: boolean; berlayar: boolean }[] { return (this.A.rencana ?? []).filter(r => idN(r.nat) === nat).map(r => { const z = this.X.rencana[r.nama]; return { r, hari: z?.mulai ?? this.hari(r.tgl), usai: !!z?.usai, berlayar: !!z?.op }; }); }
  /** Pemain menjalankan satu rencananya sekarang: pasukannya berkumpul di pelabuhan, berlayar, dan mendarat sendiri. false bila tidak bisa dijalankan. */
  jalankan(nama: string): boolean { const r = (this.A.rencana ?? []).find(q => q.nama === nama), s = this.s; if (!r || idN(r.nat) !== s.pemain) return false; const z = this.X.rencana[nama], a = this.k(r.dari), e = this.k(r.ke); if (z?.usai || z?.mulai !== undefined || !a || !e || !s.kawan(s.pemain, this.pemilik(a)) || !s.musuh(s.pemain, this.pemilik(e)) && !r.antar) return false; this.X.rencana[nama] = { op: 0, tunda: 0, unit: [], usai: false, mundur: 0, mulai: s.hari }; return true; }
  /** Pendaratan yang disusun pemain: satuan berkumpul di pelabuhan sendiri yang terdekat di daratannya, lalu konvoinya menuju pantai di dekat (x, y). null bila tidak ada pelabuhan atau rute. */
  daratkan(ids: number[], x: number, y: number): Operasi | null {
    const s = this.s, uu = ids.map(i => s.uMap.get(i)).filter((u): u is Korps => !!u); if (!uu.length) return null; const id = uu[0].nat; if (!s.kompDiSiap()) return null; const c = s.kompDi(uu[0].x, uu[0].y), dekat = (px: number, py: number, f: (k: Kota) => boolean) => { let b: Kota | null = null, bd = 1e9; for (const k of s.D.kota) { const d = Math.hypot(k.x - px, k.y - py); if (d < bd && f(k)) { bd = d; b = k; } } return b as Kota | null; };
    const a = dekat(uu[0].x, uu[0].y, k => s.kawan(id, s.M.milik[k.s]) && s.dekatLaut(k.s) && s.kompDi(k.x, k.y) === c); let e = dekat(x, y, k => Math.hypot(k.x - x, k.y - y) < 60 && airDekat(s, k.s).length > 0); if (!a) return null; if (!e) { const q = s.sel(x, y); if (!s.D.walk[q] || !s.dekatLaut(q)) return null; e = { n: '', x, y, p: 0, c: 0, s: q } as Kota; }
    const p = this.jalur(a, e); return p ? s.serang(id, p, uu.map(u => u.id), 'darat') : null;
  }
  /** batalkan rencana yang dijalankan pemain; konvoinya yang sudah berangkat pulang */
  hentikan(nama: string) { const z = this.X.rencana[nama], s = this.s; if (!z || z.mulai === undefined) return; for (const i of z.unit) { const u = s.uMap.get(i); if (u?.tugas === nama) { u.tugas = undefined; if (!u.op) s.bebaskan(u); } } if (z.op) s.batalkan(z.op); delete this.X.rencana[nama]; }
  /** satuan bernama yang rencananya sudah dekat: tidak dipakai NPC untuk serbuan atau penjagaan lain */
  dipesan(u: Korps) { const h = this.s.hari; return (this.A.rencana ?? []).some(q => bernama(u, q.satuan) && idN(q.nat) === u.nat && !this.X.rencana[q.nama]?.usai && h > this.hari(q.tgl) - 120 && h < this.hari(q.tgl) + (q.batas ?? 70)); }
  private berbekal?: RencanaDarat[];
  bekal(u: Korps, sup: number) {
    if (sup < .08) return sup; this.berbekal ??= (this.A.rencana ?? []).filter(r => r.bekal);
    for (const r of this.berbekal) if (r.bekal! > sup && idN(r.nat) === u.nat && (u.tugas === r.nama || bernama(u, r.satuan))) { const h = this.s.hari - this.hari(r.tgl); if (h > -5 && h < (r.batas ?? 70)) return r.bekal!; }
    if (u.tugas === 'kota' && u.jaga) for (const r of this.berbekal) { const k = r.tetap && r.bekal! * .85 > sup && idN(r.nat) === u.nat ? [r.ke, r.lanjut ?? r.ke].map(q => this.k(q)) : []; if (k.some(q => q && Math.hypot(u.jaga![0] - q.x, u.jaga![1] - q.y) < 25)) return r.bekal! * .85; } // garnisun kota memakai gudang yang diisinya selama serbuan
    return sup;
  }
  private rencana() {
    const s = this.s; let siap = 1; const pesan = (u: Korps, r: RencanaDarat) => (this.A.rencana ?? []).find(q => bernama(u, q.satuan) && !this.X.rencana[q.nama]?.usai) === r; // paling banyak satu korps diberangkatkan ke pelabuhan tiap hari
    for (const r of this.A.rencana ?? []) {
      const mulai = this.X.rencana[r.nama]?.mulai, h = mulai ?? this.hari(r.tgl); if (s.hari < h - (r.satuan ? 120 : 50)) continue; const id = idN(r.nat), n = s.N[id]; if (!n?.hidup || n.lemah) continue; const sendiri = n.pemain && !s.komando?.luar(r); /* di dalam komando pemain: hanya berjalan bila ia menyuruhnya */ if (sendiri && mulai === undefined) { if (s.pulau && !r.darat) for (const u of s.U) if (u.nat === id && !u.jaga && !u.jenderal && !u.op && !u.jalur && u.keadaan === 'garis' && bernama(u, r.satuan) && !this.X.siaga?.includes(u.id)) { (this.X.siaga ??= []).push(u.id); u.jaga = [u.x, u.y]; } /* pasukan pendarat menunggu di pelabuhannya sampai pemain menyuruh, tidak hanyut ke garis lain */ continue; }
      const z = this.X.rencana[r.nama] ??= { op: 0, tunda: 0, unit: [], usai: false, mundur: 0 }; if (z.usai) continue;
      const terus = !!z.terus && !!r.lanjut, a = this.k(terus ? r.ke : r.dari), e = this.k(terus ? r.lanjut! : r.ke), lepas = () => { for (const i of z.unit) { const u = s.uMap.get(i); if (u && u.tugas === r.nama) { u.tugas = undefined; if (!u.op) s.bebaskan(u); } } z.unit = []; }; if (!a || !e) { z.usai = true; continue; }
      const milik = this.pemilik(e);
      if (z.op) { if (s.O.some(o => o.id === z.op)) continue; z.op = 0; if (s.kawan(id, milik)) { z.aman = s.hari + (r.jeda ?? 10); for (const i of z.unit) { const u = s.uMap.get(i); if (u && !u.op && Math.hypot(u.x - e.x, u.y - e.y) < 90) u.jaga = [e.x, e.y]; } } else { lepas(); z.tunda = s.hari + 14; } continue; }
      if (z.aman) { if (s.hari < z.aman && s.kawan(id, milik)) continue; z.aman = undefined; const jg = r.tetap && s.kawan(id, milik) ? z.unit.map(i => s.uMap.get(i)).find(u => u && !u.op && u.tipe === 'inf' && u.tugas === r.nama) : undefined; const ikut = r.tetap && r.satuan && s.kawan(id, milik) ? z.unit.map(i => s.uMap.get(i)).filter((u): u is Korps => !!u && u.tugas === r.nama) : []; lepas(); for (const u of ikut) u.rumah = [e.x, e.y, 480]; const l = r.darat && r.lanjut ? this.k(r.lanjut) : undefined; if (jg) { const g = l && s.kawan(id, this.pemilik(l)) ? l : e; s.pindahkan(jg, g.x, g.y); jg.tugas = 'kota'; } if (s.kawan(id, milik) && l && !terus && s.musuh(id, this.pemilik(l)) && s.hari < h + (r.batas ?? 70)) { z.terus = true; z.tunda = s.hari + (r.jeda === undefined ? 4 : .5); } else if (s.kawan(id, milik)) z.usai = true; else z.tunda = s.hari + 5; continue; }
      if (s.hari > h + (r.batas ?? 70)) { z.usai = true; lepas(); continue; }
      if (s.kawan(id, milik) && s.hari >= h) { // tujuannya sudah di tangan kawan: cukup diantar
        if (r.antar) { const uu = z.unit.map(i => s.uMap.get(i)).filter((u): u is Korps => !!u && u.tugas === r.nama); if (!uu.length && s.hari < h + 6) { /* menunggu korpsnya dipilih di bawah */ } else { const u = uu.find(q => Math.hypot(q.x - e.x, q.y - e.y) > 120 && !q.jalur); if (u) { if (s.hari < h + 20 && !s.kirim(u, e.x, e.y, true, 2e5)) continue; u.jaga = null; u.tugas = undefined; z.unit = z.unit.filter(i => i !== u.id); continue; } z.usai = true; lepas(); continue; } }
        else { const l = s.pulau && r.darat && r.lanjut && !terus ? this.k(r.lanjut) : undefined; if (l && s.musuh(id, this.pemilik(l))) z.terus = true; /* lawan sudah mengosongkannya: teruskan ke tujuan berikutnya */ else { z.usai = true; lepas(); } continue; }
      }
      z.unit = z.unit.filter(i => { const u = s.uMap.get(i); if (u?.tugas !== r.nama) return false; if (!sendiri || !u.op && (!u.jaga || Math.hypot(u.jaga[0] - a.x, u.jaga[1] - a.y) < 60)) return true; u.tugas = undefined; return false; /* pemain sudah memberinya perintah lain */ }); if (!s.kawan(id, this.pemilik(a)) || s.hari < z.tunda) continue;
      if (r.sesudah && !r.sesudah.every(q => { const k = this.k(q); return !k || s.kawan(id, this.pemilik(k)); })) continue;
      // kumpulkan pasukan di pelabuhan asal
      const uu = z.unit.map(i => s.uMap.get(i)!), perlu = (t: Tipe) => (t === 'inf' ? r.inf : r.arm ?? 0) - uu.filter(u => u.tipe === t).length; const d = (u: Korps) => Math.hypot(u.x - a.x, u.y - a.y);
      for (const t of ['inf', 'arm'] as Tipe[]) for (let q = perlu(t); q > 0; q--) {
        const nama = (u: Korps) => bernama(u, r.satuan), milikLain = (u: Korps) => (this.A.rencana ?? []).some(q => q !== r && bernama(u, q.satuan) && !this.X.rencana[q.nama]?.usai && this.hari(q.tgl) + (q.batas ?? 70) > s.hari);
        // satuan yang disebut namanya hanya untuk rencananya sendiri, yang paling awal dulu; pengganti baru dicari bila satuannya sudah tidak ada atau terlambat
        const tunggu = t === 'inf' && !!r.satuan && s.hari < h + 20 && s.U.some(u => u.nat === id && nama(u)), awalan = s.hari < h - 50;
        const c = s.U.filter(u => (!n.pemain || !u.jenderal === sendiri) && (nama(u) ? pesan(u, r) && (!awalan || d(u) < 250) : !tunggu && !awalan && !milikLain(u)) && u.nat === id && u.tipe === t && !u.tugas && !u.op && !u.jalur && u.keadaan === 'garis' && u.org > (r.darat ? .35 : .5) && u.men > u.men0 * .5 && (u.tempur < .06 || (r.darat || nama(u) && u.tempur < .4) && d(u) < 250 || nama(u) && u.tempur < .65 && d(u) < 420) && (nama(u) || !(u.rumah && Math.hypot(u.rumah[0] - e.x, u.rumah[1] - e.y) > u.rumah[2]))).map(u => ({ u, v: d(u) + u.beban * 60 - (bernama(u, r.satuan) ? 1e5 : 0) })).sort((x, y) => x.v - y.v)[0]?.u;
        if (!c) break; const dekat = d(c) < 150; if (!dekat && siap <= 0) break; if (!dekat) siap--; c.tugas = r.nama; z.unit.push(c.id); uu.push(c); s.pindahkan(c, a.x, a.y);
      }
      const layar = r.darat ? 0 : Math.min(16, Math.hypot(a.x - e.x, a.y - e.y) * 1.25 / (230 * (T.skala?.kapal ?? 1))); if (s.hari < h - layar || !s.musuh(id, milik)) continue; /* berangkat lebih awal supaya tiba pada tanggalnya */ const ada = uu.filter(u => d(u) < 170 && u.keadaan === 'garis' && !u.jalur);
      if (!ada.length || ada.length < Math.ceil((r.inf + (r.arm ?? 0)) * .6) && s.hari < h + (r.darat ? 8 : 25)) continue;
      let jaga = 0; for (const u of s.U) if (s.kawan(u.nat, milik) && u.keadaan !== 'laut' && Math.hypot(u.x - e.x, u.y - e.y) < 115) jaga += s.daya(u) * (1 + .5 * u.parit); let serbu = ada.reduce((q, u) => q + s.daya(u), 0);
      // pendaratan lain pada hari yang sama di dekatnya membagi perhatian penjaga pantai
      for (const q of this.A.rencana ?? []) { const y = q !== r && q.tgl === r.tgl && q.nat === r.nat ? this.X.rencana[q.nama] : undefined, k = y && !y.usai ? this.k(q.ke) : undefined; if (k && Math.hypot(k.x - e.x, k.y - e.y) < 700) for (const i of y!.unit) { const u = s.uMap.get(i); if (u?.tugas === q.nama) serbu += s.daya(u) * .6; } }
      // pantai yang dijaga kuat membuat konvoi menunggu; terlalu lama menunggu berarti rencananya gagal
      if (!sendiri && !r.nekat && (jaga > serbu * 1.05 || !r.darat && (s.pulau?.udara ? s.pulau.bahayaLaut(id, e.x, e.y) > .36 : s.armada(id) < s.armadaMusuh(id) * .9))) { z.mundur++; z.tunda = s.hari + 5; continue; }
      const p = r.darat ? this.jalurDarat(a, e, terus ? undefined : r.lanjut, id) : r.sungai ? this.jalurHulu(a, e, r.sungai) : this.jalur(a, e, r.lanjut); if (!p) { z.tunda = s.hari + 10; if (++z.mundur > 5) { z.usai = true; lepas(); } continue; }
      if (s.komando) s.komando.sedang = n.pemain && !sendiri; const o = s.serang(id, p, ada.map(u => u.id), r.darat ? 'serang' : 'darat'); if (s.komando) s.komando.sedang = false; if (o) { z.op = o.id; o.nama = r.nama; if (r.tenaga) for (const u of ada) u.dorong = r.tenaga; if (r.sungai) o.hulu = true; } else z.tunda = s.hari + 5;
    }
  }
  /** rute kapal antara dua kota pantai, lalu ke pedalaman */
  jalur(a: Kota, e: Kota, lanjut?: string): [number, number][] | null {
    const s = this.s, D = s.D, g = D.gw, P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10], la = airDekat(s, a.s), le = airDekat(s, e.s); let pilih: [number, number][] | null = null;
    // Selat sempit dan pulau di depan pelabuhan: dicari titik lepas pantai yang rutenya menyentuh darat pertama kali di daratan tujuan.
    if (s.pulau) pilih = this.jalurCepat(a, e, la, le, P); else cari: for (const q of le) for (const o of la) { const r = jalurLaut(s, P(a.s), P(o), P(q), P(e.s)); if (!r) continue; const p = this.lewatDarat(this.lewatAir(r), e.s); pilih ??= p; if (this.mendaratTepat(p, e.s)) { pilih = p; break cari; } }
    if (!pilih) return null; const k = lanjut ? this.k(lanjut) : undefined; if (k) pilih.push(...(this.jalanKering(e.s, k.s, 150) ?? [P(k.s)])); return pilih;
  }
  /** Rute panjangnya dicari sekali; titik pendaratan lain hanya mengganti bagian akhirnya. Di laut yang luas mencari ulang seluruh rute untuk tiap pasangan titik terasa sebagai sentakan. */
  private jalurCepat(a: Kota, e: Kota, la: number[], le: number[], P: (i: number) => [number, number]): [number, number][] | null {
    const s = this.s; let pilih: [number, number][] | null = null, utama: [number, number][] | null = null, awal = 0;
    for (const o of la.slice(0, 4)) if (le.length && (utama = jalurLaut(s, P(a.s), P(o), P(le[0]), P(e.s)))) { awal = 2; break; } if (!utama) for (const q of le.slice(1, 4)) if (la.length && (utama = jalurLaut(s, P(a.s), P(la[0]), P(q), P(e.s)))) { awal = 2; break; } if (!utama) return null;
    let k = utama.length - 2, jauh = 0; while (k > awal && jauh < 320) { jauh += Math.hypot(utama[k][0] - utama[k - 1][0], utama[k][1] - utama[k - 1][1]); k--; }
    for (const [i, q] of le.entries()) { let r = utama; if (i) { const c = s.K.cari(utama[k][0], utama[k][1], ...P(q), () => false, true); if (!c) continue; r = [...utama.slice(0, k + 1), ...c.p, P(e.s)]; } const p = this.lewatDarat(this.lewatAir(r), e.s); pilih ??= p; if (this.mendaratTepat(p, e.s)) return p; } return pilih;
  }
  /** Rute kapal dicari di petak 20 km, jadi belokannya bisa memotong tanjung atau pulau kecil dan konvoinya mendarat di sana. Ruas seperti itu disusurkan di air, sel demi sel. */
  private lewatAir(p: [number, number][]): [number, number][] {
    const s = this.s, g = s.D.gw, W = s.D.walk, J = s.D.jenis, P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10], air = (i: number) => !W[i] && J[i] === 0;
    const bebas = (a: [number, number], b: [number, number]) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let q = 0; q <= n; q++) if (W[s.sel(a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n)]) return false; return true; }; const o = p.slice(0, 2);
    for (let i = 2; i < p.length - 1; i++) {
      const a = o[o.length - 1], b = p[i]; if (bebas(a, b)) { o.push(b); continue; } const A = s.sel(...a), B = s.sel(...b), dari = new Map<number, number>([[A, -1]]); let kini = air(A) && air(B) ? [A] : [];
      for (let k = 0; k < 45 && kini.length && !dari.has(B); k++) { const l: number[] = []; for (const c of kini) for (let q = 0; q < 8; q++) { const j = c + s.M.d8[q]; if (j < g || j >= s.D.n - g || !air(j) || dari.has(j)) continue; dari.set(j, c); l.push(j); } kini = l; }
      if (dari.has(B)) { const r: [number, number][] = []; for (let q = B; q !== A && q >= 0; q = dari.get(q)!) r.push(P(q)); r.reverse(); for (let z = 0, dr = a; z < r.length;) { let e = z; for (let k = Math.min(r.length - 1, z + 12); k > z; k--) if (bebas(dr, r[k])) { e = k; break; } o.push(dr = r[e]); z = e + 1; } } else o.push(b);
    }
    o.push(p[p.length - 1]); return o;
  }
  /** Ruas dari pantai pendaratan ke kotanya mengikuti daratan: satu sel muara di garis lurusnya sudah cukup untuk menghentikan ujung tombak. */
  private lewatDarat(p: [number, number][], tuju: number): [number, number][] {
    const { D } = this.s, g = D.gw; let c = tuju, bd = 1e9; const [ax, ay] = p[p.length - 2]; // sel pantai terdekat dari ujung rute laut yang tersambung ke kotanya
    const x0 = Math.floor(ax / 10), y0 = Math.floor(ay / 10); for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const j = (y0 + y) * g + x0 + x, d = Math.hypot(x, y) + .6 * Math.hypot(x0 + x - tuju % g, y0 + y - ((tuju / g) | 0)); if (j < g || j >= D.n - g || !D.walk[j] || !D.pantai[j] || d >= bd || !this.bebasAir(ax, ay, j) || !this.s.susurDarat(j, tuju, 40)) continue; bd = d; c = j; }
    const q = this.jalanKering(c, tuju, 60); return q ? [...p.slice(0, -1), ...q] : p;
  }
  /** dari titik laut ke sel pantai itu tidak ada darat lain yang tersentuh */
  private bebasAir(ax: number, ay: number, j: number) { const s = this.s, g = s.D.gw, bx = (j % g + .5) * 10, by = (((j / g) | 0) + .5) * 10, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let q = 0; q < n; q++) { const c = s.sel(ax + (bx - ax) * q / n, ay + (by - ay) * q / n); if (c !== j && s.D.walk[c]) return false; } return true; }
  /** Jalan darat antara dua sel sebagai garis patah yang tidak menyentuh air sama sekali. */
  private jalanKering(a: number, b: number, maks: number): [number, number][] | null {
    const s = this.s, g = s.D.gw, r = s.susurDarat(a, b, maks); if (!r) return null; const P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10], kering = (i: number, j: number) => { const [ax, ay] = P(i), [bx, by] = P(j), n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2); for (let q = 0; q <= n; q++) for (const [u, v] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) if (!s.D.walk[s.sel(ax + (bx - ax) * q / n + u, ay + (by - ay) * q / n + v)]) return false; return true; };
    const o = [P(r[0])]; for (let i = 0; i < r.length - 1;) { let j = i + 1; for (let k = Math.min(r.length - 1, i + 9); k > i + 1; k--) if (kering(r[i], r[k])) { j = k; break; } o.push(P(r[j])); i = j; } return o;
  }
  /** rute kapal ke muara sungai, lalu ke hulu sampai kota tujuannya */
  private jalurHulu(a: Kota, e: Kota, nama: string): [number, number][] | null {
    const s = this.s, g = s.D.gw, k = this.A.logistik?.kapal.find(q => q[0] === nama), P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10]; if (!k) return null; const h = k[1].map(q => this.A.proyeksi(q[0], q[1])); if (Math.hypot(h[0][0] - e.x, h[0][1] - e.y) < Math.hypot(h[h.length - 1][0] - e.x, h[h.length - 1][1] - e.y)) h.reverse();
    for (const q of airDekat(s, s.sel(h[0][0], h[0][1]))) for (const o of airDekat(s, a.s)) { const r = jalurLaut(s, P(a.s), P(o), P(q), h[0]); if (r) return [...this.lewatAir(r), ...h.slice(1, -1), P(e.s)]; } return null;
  }
  /** serbuan darat bertanggal: mengikuti rel dan jalan menuju kota sasaran */
  /** @param nat penyerangnya: kota asalnya boleh milik sekutu yang tidak ikut berperang */
  jalurDarat(a: Kota, e: Kota, lanjut?: string, nat = this.s.M.milik[a.s]): [number, number][] | null {
    const s = this.s, ujung = [a, e, ...(lanjut && this.k(lanjut) ? [this.k(lanjut)!] : [])], o: [number, number][] = [[a.x, a.y]]; const boleh = (i: number) => s.kawan(nat, s.M.milik[i]) || s.musuh(nat, s.M.milik[i]);
    for (let i = 1; i < ujung.length; i++) { const r = s.K.cari(ujung[i - 1].x, ujung[i - 1].y, ujung[i].x, ujung[i].y, boleh, false); if (!r) return i > 1 ? o : null; o.push(...r.p); }
    // berangkat dari titik terakhir di tanah kawan
    let m = 0; while (m < o.length - 2 && s.own(o[m + 1][0], o[m + 1][1], nat)) m++; return o.slice(m);
  }
  /** daratan pertama sesudah berlayar tersambung ke kota tujuan */ mendaratTepat(p: [number, number][], tuju: number): boolean {
    const s = this.s; let laut = false; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5); for (let q = 0; q < n; q++) { const c = s.sel(ax + (bx - ax) * q / n, ay + (by - ay) * q / n); if (!s.D.walk[c]) { if (s.D.jenis[c] === 0) laut = true; } else if (laut) return c === tuju || !!s.susurDarat(c, tuju, 26); } } return laut;
  }

  /** Kepingan kecil di pantai yang memegang kota pelabuhan bersuplai laut adalah pijakan, bukan serpihan: tidak ditutup dari tepinya. */
  pijakan(isi: number[]): boolean { const s = this.s, L = this.A.logistik; if (!L) return false; for (const c of isi) { const k = s.D.kotaDi[c]; if (!k || s.D.kota[k - 1].p < L.pelabuhan.p || !s.dekatLaut(c)) continue; const o = s.M.milik[c]; if (s.armada(o) >= s.armadaMusuh(o) * .67) return true; } return false; }
  /** nomor negara yang pijakannya sedang melebar ke sel ini; dibaca `tempur` */ rambat: Uint8Array | null = null;
  /** Pelabuhan rebutan dan tempat mendarat melebar sampai sekitar 35 km bila tidak ada korps lawan yang menghalangi, supaya pijakan terbaca sebagai pijakan dan bukan satu titik di tanah orang. */
  private rambatkan() {
    const s = this.s, L = this.A.logistik; if (!L) return; const { D, M } = s, g = D.gw, R = this.rambat ??= new Uint8Array(D.n), jr = this.A.pulau?.pijakan ?? 3; R.fill(0); const asal: [number, number][] = [];
    for (const k of D.kota) { const o = M.milik[k.s]; if (k.p >= L.pelabuhan.p && M.inti[k.s] !== o && M.direbut[k.s] > 0 && s.hari - M.direbut[k.s] < 90 && s.N[o].ikut && s.dekatLaut(k.s) && s.armada(o) >= s.armadaMusuh(o) * .67) asal.push([k.s, o]); }
    for (const u of s.U) if (u.pijak && s.own(u.pijak[0], u.pijak[1], u.nat) && Math.hypot(u.x - u.pijak[0], u.y - u.pijak[1]) < 60) asal.push([s.sel(u.pijak[0], u.pijak[1]), M.milik[s.sel(u.pijak[0], u.pijak[1])]]);
    for (const [c, o] of asal) { const cx = c % g, cy = (c / g) | 0; if (s.U.some(u => s.musuh(o, u.nat) && u.keadaan !== 'laut' && Math.hypot(u.x - cx * 10, u.y - cy * 10) < 95 && s.daya(u) > .09)) continue; /* garnisun kecil yang sudah terusir tidak menahan lebarnya pijakan */ for (let y = -jr; y <= jr; y++) for (let x = -jr; x <= jr; x++) { const j = c + y * g + x; if (x * x + y * y <= jr * jr + 3 && D.walk[j] && !R[j] && s.musuh(o, M.milik[j]) && !s.N[M.milik[j]].lemah) R[j] = o; } }
  }
  /** sel di daratan yang sudah kehilangan korps terakhirnya; dibaca `tempur`, garis depan di situ maju sendiri */ tersapu: Uint8Array | null = null;
  /**
   * Daratan yang terputus dan sudah kehilangan korps terakhirnya menyerah bertahap: garis depannya sendiri yang berjalan sampai ke pantai,
   * jadi tidak pernah ada bercak. Hanya untuk negara di `sapu`, hanya bila ada korps lawan di dekatnya, dan tidak untuk daratan yang memuat ibu kota.
   */
  private cap: Uint32Array | null = null; private capNo = 0;
  private sapuPulau() {
    const A = this.A.sapu, s = this.s; if (!A) return; const { M, D } = s, g = D.gw, cap = this.cap ??= new Uint32Array(D.n), mulai = this.capNo + 1, baru: string[] = []; const T0 = (this.tersapu ??= new Uint8Array(D.n)); T0.fill(0);
    for (let q = 0; q < M.nFront; q++) {
      const i = M.front[q], o = M.milik[i]; if (cap[i] >= mulai || !A.includes(NEGARA[o].kode) || s.N[o].lemah || s.N[o].pemain && !this.A.pulau?.sapuPemain) continue; if (!M.d8.some(d => s.musuh(o, M.milik[i + d]))) continue;
      const isi = [i], no = ++this.capNo; cap[i] = no; let besar = false; for (let z = 0; z < isi.length; z++) { if (isi.length > 9000) { besar = true; break; } for (let d = 0; d < 4; d++) { const j = isi[z] + M.d8[d]; if (D.walk[j] && cap[j] !== no && s.kawan(o, M.milik[j])) { cap[j] = no; isi.push(j); } } } if (besar) continue;
      if (s.U.some(u => s.kawan(o, u.nat) && (cap[s.sel(u.x, u.y)] === no || !!u.jalur && cap[s.sel(...u.jalur[u.jalur.length - 1])] === no))) continue;
      if (s.N.some(n => n.hidup && n.ibu >= 0 && cap[D.kota[n.ibu].s] === no && s.kawan(o, n.id))) continue; const cx = (i % g + .5) * 10, cy = (((i / g) | 0) + .5) * 10; if (!s.U.some(v => s.musuh(o, v.nat) && v.keadaan !== 'laut' && Math.hypot(v.x - cx, v.y - cy) < 700)) continue;
      for (const j of isi) if (A.includes(NEGARA[M.milik[j]].kode)) T0[j] = 1;
      if (isi.length > 60) { const k = `${NEGARA[o].kode} ${this.kotaDekat(cx, cy)}`; if (!this.X.sapu.some(z => { const [n, h] = z.split('|'); return n.slice(0, 2) === k.slice(0, 2) && s.hari - +h < 12; })) { baru.push(`${k}|${Math.floor(s.hari)}`); this.warta(`Perlawanan ${NEGARA[o].sifat} di sekitar ${k.slice(3)} berakhir`, cx, cy); } }
    }
    if (baru.length) this.X.sapu = [...this.X.sapu.filter(z => s.hari - +z.split('|')[1] < 12), ...baru];
  }
  private kotaDekat(x: number, y: number) { let b = '', bd = 1e9; for (const k of this.s.D.kota) { const d = (k.x - x) ** 2 + (k.y - y) ** 2; if (d < bd) { bd = d; b = k.n; } } return b; }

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
  private rumah() { const s = this.s; for (const u of s.U) if (u.rumah && s.musuh(u.nat, s.milikDi(u.rumah[0], u.rumah[1]))) { const d = Math.hypot(u.x - u.rumah[0], u.y - u.rumah[1]); if (d > 60 && d < u.rumah[2] + 60) u.rumah = [Math.round(u.x), Math.round(u.y), Math.max(150, u.rumah[2])]; } }

  // ------------------------------------------------------------ suplai
  /** Sumber suplai: ibu kota, gudang setempat di tanah asli, dan pelabuhan menurut keadaan laut. */
  sumber(id: number): { j: number; g: number }[] {
    const s = this.s, L = this.A.logistik!, { D, M, K } = s, g = D.gw, src: { j: number; g: number }[] = [], a = s.armada(id), m = s.armadaMusuh(id), P = L.pelabuhan, laut = a >= m * 1.5 ? P.kuasa : a >= m * .67 ? P.rebut : P.blokade;
    D.kota.forEach((k, i) => {
      const o = M.milik[k.s]; if (!s.kawan(id, o)) return; const umur = s.hari - M.direbut[k.s]; let v = 1e9; const j = K.idx((k.s % g + .5) * 10, (((k.s / g) | 0) + .5) * 10);
      if (i === s.N[o].ibu) v = 0; if (k.p >= L.lumbung.p && M.inti[k.s] === o && umur > 10 && s.kompCukup(j)) v = Math.min(v, k.p > 900 ? 6 : L.lumbung.g); if (k.p >= P.p && umur > 4 && s.dekatLaut(k.s)) v = Math.min(v, laut); else if (umur > 6 && laut < P.blokade && P.sungai?.includes(k.n)) v = Math.min(v, laut + 6);
      if (v < 1e9) src.push({ j, g: s.pulau ? v + s.pulau.paceklik(k.n) : v });
    });
    for (const u of s.U) if (u.pijak && s.kawan(id, u.nat)) { const [x, y, h] = u.pijak; if (s.hari - h > 21) u.pijak = undefined; else if (s.own(x, y, id)) src.push({ j: K.idx(x, y), g: Math.min(14, laut) }); }
    if (!src.length) for (const k of D.kota) if (M.milik[k.s] === id) src.push({ j: K.idx((k.s % g + .5) * 10, (((k.s / g) | 0) + .5) * 10), g: 16 });
    return src;
  }
}
const s0 = (mulai: number | undefined, kini: number) => mulai === undefined ? 1e9 : kini - mulai;
/** nama korps cocok dengan salah satu awalan, dipisah garis tegak */
const bernama = (u: Korps, satuan?: string) => !!satuan && satuan.split('|').some(q => u.nama.startsWith(q));
/** Beberapa petak laut di sekitar kota, yang lepas pantai dan terdekat dulu; teluk mungil dan muara yang terkepung daratan paling akhir. */
function airDekat(s: Sim, c: number): number[] {
  const g = s.D.gw, J = s.D.jenis, o: { j: number; v: number }[] = []; for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const j = c + y * g + x, d = Math.hypot(x, y); if (d > 10 || j < 3 * g || j >= s.D.n - 3 * g || J[j] !== 0) continue; let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (J[j + b * g + a] === 0) n++; if (n >= 8) o.push({ j, v: d + (n >= 17 ? 0 : 6) }); }
  o.sort((a, b) => a.v - b.v); const r: number[] = []; for (const q of o) { if (r.every(k => Math.abs(k % g - q.j % g) + Math.abs(((k / g) | 0) - ((q.j / g) | 0)) >= 3)) r.push(q.j); if (r.length > 6) break; } return r;
}

/** Bagian jalur yang paling jauh dari rel, sungai yang dilayari, atau pelabuhan kawan, km. */
export function jauhDariJalur(s: Sim, nat: number, p: [number, number][]): number {
  const K = s.K, D = s.D; let maks = 0, kini = 0; const dekat = (j: number) => { const x = j % K.w, y = (j / K.w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = (y + dy) * K.w + x + dx; if (K.jalurAngkut[q]) return true; } return false; };
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.ceil(L / 20)); for (let q = 1; q <= n; q++) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q / n, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q / n; if (dekat(K.idx(x, y)) || s.dekatLaut(s.sel(x, y)) && s.armada(nat) > s.armadaMusuh(nat)) kini = 0; else maks = Math.max(maks, kini += L / n); } }
  void D; return maks;
}

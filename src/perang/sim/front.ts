/**
 * Daftar front: pertempuran, pendaratan, kepungan, dan tempat terancam digabung menjadi beberapa baris bernama yang urutannya tenang.
 * Hanya membaca simulasi, tidak pernah mengubahnya, jadi tidak perlu disimpan. Panggil segar() sesering apa pun; ia bekerja tiap seperempat hari.
 */
import { satuan } from './skala';
import { T } from './negara';
import { dalamPoligon } from './cuaca';
import type { Sim } from './sim';

export type KeadaanFront = 'terkepung' | 'mendarat' | 'terdesak' | 'bertempur' | 'maju' | 'terancam' | 'berlayar' | 'tenang';
export interface BarisFront {
  id: number; nama: string; x: number; y: number; /** jari-jari yang dibingkai kamera */ r: number; keadaan: KeadaanFront;
  /** di dalam komando pemain, atau pasukan yang ia pegang ikut di sini */ komando: boolean;
  /** 0 tenang sampai 3 genting */ genting: number;
  /** yang mendarat atau maju adalah pihak lawan */ lawan: boolean; /** orang kedua pihak di sekitarnya, satuan mesin */ kita: number; mereka: number;
  /** hari sampai konvoi tiba (berlayar) */ sisa?: number; /** hari perang keadaan ini dimulai */ sejak: number;
}
/** jarak penggabungan, jarak ancaman, dan penduduk terkecil (ribu) kota yang ancamannya dilaporkan */
export interface AturanFront { gabung?: number; ancam?: number; kota?: number; /** nama daerah yang dipakai sebagai nama baris, yang pertama cocok dulu */ daerah?: { nama: string; wilayah: [number, number][] }[] }
interface Butir { x: number; y: number; w: number; k: KeadaanFront; skor: number; lawan: boolean; milik: boolean; sisa?: number }
interface Jejak extends BarisFront { skor: number; lihat: number; tukar: number; urut: number; namaBaru: string; namaSejak: number }
const TINGKAT: Record<KeadaanFront, number> = { terkepung: 7, mendarat: 6, terdesak: 5, bertempur: 4, maju: 3, terancam: 2, berlayar: 1, tenang: 0 };
const GENTING: Record<KeadaanFront, number> = { terkepung: 3, mendarat: 3, terdesak: 2, bertempur: 1, maju: 1, terancam: 1, berlayar: 0, tenang: 0 };

export class PantauFront {
  private jejak: Jejak[] = []; private no = 1; private nanti = -1; private poligon: { nama: string; p: [number, number][] }[] | null = null; private untuk: Sim | null = null;
  /** baris untuk ditampilkan, komando pemain dulu */ segar(s: Sim, maks = 4): BarisFront[] {
    if (this.untuk !== s) { this.untuk = s; this.jejak = []; this.nanti = -1; this.poligon = null; }
    if (s.hari >= this.nanti && s.pemain >= 0) { this.nanti = s.hari + .25; this.hitung(s); } return this.jejak.slice(0, maks);
  }
  /** seluruh baris, juga yang tidak muat */ get semua(): BarisFront[] { return this.jejak; }
  private hitung(s: Sim) {
    const A: AturanFront = T.front ?? {}, R = A.gabung ?? 320, p = s.pemain, B = this.butir(s, A), K = s.komando;
    // gabungkan dari yang terberat: tiap gugus berpusat pada butir beratnya, jadi rantai panjang tidak melebur menjadi satu
    B.sort((a, b) => b.skor * b.w - a.skor * a.w); const G: { x: number; y: number; w: number; b: Butir[] }[] = [];
    for (const b of B) { let g: (typeof G)[0] | undefined, gd = R; for (const q of G) { const d = Math.hypot(q.b[0].x - b.x, q.b[0].y - b.y); if (d < gd) { gd = d; g = q; } } if (g) g.b.push(b); else G.push({ x: 0, y: 0, w: 0, b: [b] }); }
    const pakai = new Set<Jejak>(), baru: Jejak[] = [];
    for (const g of G) {
      const kuat = g.b.reduce((a, q) => TINGKAT[q.k] > TINGKAT[a.k] ? q : a), sama = g.b.filter(q => q.k === kuat.k), w = sama.reduce((a, q) => a + q.w, 0); const x = sama.reduce((a, q) => a + q.x * q.w, 0) / w, y = sama.reduce((a, q) => a + q.y * q.w, 0) / w;
      let kita = 0, mereka = 0, pegang = false; for (const u of s.U) if (Math.hypot(u.x - x, u.y - y) < R) { if (s.kawan(p, u.nat)) { kita += u.men; if (s.dipegang(u) && Math.hypot(u.x - x, u.y - y) < R * .6) pegang = true; } else if (s.musuh(p, u.nat)) mereka += u.men; }
      const komando = K ? K.di(x, y) || pegang : pegang || g.b.some(q => q.milik), skor = g.b.reduce((a, q) => Math.max(a, q.skor), 0) * (1 + Math.min(1, w / 400)), r = Math.max(120, Math.min(R, ...[g.b.reduce((a, q) => Math.max(a, Math.hypot(q.x - x, q.y - y)), 0) + 60]));
      let j: Jejak | undefined, jd = R * 1.15; for (const q of this.jejak) if (!pakai.has(q)) { const d = Math.hypot(q.x - x, q.y - y); if (d < jd) { jd = d; j = q; } }
      if (!j) { const nama = this.namai(s, x, y); j = { id: this.no++, nama, x, y, r, keadaan: kuat.k, komando, genting: GENTING[kuat.k], lawan: kuat.lawan, kita, mereka, sejak: s.hari, skor, lihat: s.hari, tukar: s.hari, urut: 0, namaBaru: nama, namaSejak: s.hari }; baru.push(j); }
      else {
        j.x += (x - j.x) * .5; j.y += (y - j.y) * .5; j.r += (r - j.r) * .3; j.skor += (skor - j.skor) * .3; j.kita = kita; j.mereka = mereka; if (komando) j.komando = true; else if (s.hari - j.tukar > 2) j.komando = false;
        // keadaan yang memburuk langsung terlihat, yang mereda menunggu tiga perempat hari
        if (kuat.k !== j.keadaan && (TINGKAT[kuat.k] > TINGKAT[j.keadaan] || s.hari - j.lihat > .74 || s.hari - j.sejak > 1.5)) { j.keadaan = kuat.k; j.genting = GENTING[kuat.k]; j.sejak = s.hari; } if (kuat.k === j.keadaan) j.lawan = kuat.lawan;
        const nm = this.namai(s, j.x, j.y); if (nm !== j.namaBaru) { j.namaBaru = nm; j.namaSejak = s.hari; } if (nm !== j.nama && s.hari - j.namaSejak > 1.5) j.nama = nm;
      }
      j.lihat = s.hari; j.sisa = kuat.sisa; pakai.add(j);
    }
    // yang tidak terlihat lagi mereda dulu, lalu pergi sesudah dua hari
    this.jejak = this.jejak.filter(q => { if (pakai.has(q)) return true; if (s.hari - q.lihat > .74 && q.keadaan !== 'tenang') { q.keadaan = 'tenang'; q.genting = 0; q.sisa = undefined; q.sejak = s.hari; } q.skor *= .8; return s.hari - q.lihat < 2.5; });
    this.jejak.push(...baru.sort((a, b) => b.skor - a.skor)); this.urutkan(s.hari); this.bedakanNama(s);
  }
  /** Urutan hanya berubah bila yang di bawah jelas lebih genting, dan paling cepat sehari sesudah pertukaran terakhirnya. */
  private urutkan(hari: number) { const L = this.jejak; for (let k = 0; k < L.length; k++) for (let i = L.length - 1; i > 0; i--) { const a = L[i - 1], b = L[i], naik = b.komando && !a.komando || b.komando === a.komando && b.skor > a.skor * 1.4 + .3 && (hari - a.tukar > 1 || hari === a.lihat && a.skor < .5) && (b.tukar === hari || hari - b.tukar > 1); if (!naik) continue; L[i - 1] = b; L[i] = a; a.tukar = b.tukar = hari; } }
  private bedakanNama(s: Sim) { const ada = new Set<string>(); for (const q of this.jejak) { if (ada.has(q.nama)) { const k = this.kota(s, q.x, q.y, ada); if (k) q.nama = q.namaBaru = k; } ada.add(q.nama); } }
  private kota(s: Sim, x: number, y: number, kecuali?: Set<string>) { let b = '', bd = 1e9; for (const k of s.D.kota) { if (kecuali?.has(k.n)) continue; const d = Math.hypot(k.x - x, k.y - y) - Math.min(110, Math.sqrt(k.p) * 7); if (d < bd) { bd = d; b = k.n; } } return b; }
  private namai(s: Sim, x: number, y: number) { const pr = T.khusus?.proyeksi ?? ((a: number, b: number): [number, number] => [a, b]); this.poligon ??= (T.front?.daerah ?? []).map(d => ({ nama: d.nama, p: d.wilayah.map(q => pr(q[0], q[1])) })); return this.poligon.find(d => dalamPoligon(x, y, d.p))?.nama ?? this.kota(s, x, y); }

  private butir(s: Sim, A: AturanFront): Butir[] {
    const o: Butir[] = [], p = s.pemain, M = s.M, g = s.D.gw, P = 12, kisi = new Map<number, { x: number; y: number; n: number; desak: number; maju: number; milik: boolean }>();
    for (let k = 0; k < M.nFront; k++) { // garis yang bergerak atau bersentuhan, per petak 12 sel
      const i = M.front[k], m = M.milik[i], kita = s.kawan(p, m); if (!kita && !s.musuh(p, m)) continue; const v = M.laju[i], c = M.kontak[i]; if (v < 1.5 && c < .15) continue; const X = i % g, Y = (i / g) | 0, z = ((Y / P) | 0) * 4096 + ((X / P) | 0); let q = kisi.get(z); if (!q) kisi.set(z, q = { x: 0, y: 0, n: 0, desak: 0, maju: 0, milik: false });
      q.x += X * 10; q.y += Y * 10; q.n++; if (v > 1.5) { if (kita) q.desak += v; else q.maju += v; } if (m === p || M.penyerang[i] === p) q.milik = true;
    }
    for (const q of kisi.values()) { if (q.n < 3) continue; const k: KeadaanFront = q.desak > q.maju * 1.3 + 12 ? 'terdesak' : q.maju > q.desak * 1.3 + 12 ? 'maju' : 'bertempur'; o.push({ x: q.x / q.n, y: q.y / q.n, w: q.n * 10, k, skor: k === 'terdesak' ? 3 : k === 'maju' ? 2 : 1.6, lawan: k === 'terdesak', milik: q.milik }); }
    for (const u of s.U) {
      const kita = s.kawan(p, u.nat); if (!kita && !s.musuh(p, u.nat)) continue; const milik = u.nat === p, w = Math.sqrt(u.men0) * .5;
      if (kita && s.apakahTerkepung(u) && !s.berlayar(u)) { o.push({ x: u.x, y: u.y, w, k: 'terkepung', skor: 4, lawan: true, milik }); continue; }
      if (u.pijak && s.hari - u.pijak[2] < 1.5 && Math.hypot(u.x - u.pijak[0], u.y - u.pijak[1]) < 200) o.push({ x: u.pijak[0], y: u.pijak[1], w, k: 'mendarat', skor: kita ? 2.4 : 3.6, lawan: !kita, milik });
      if (kita && u.jalur && s.berlayar(u)) { const e = u.jalur[u.jalur.length - 1]; let L = Math.hypot(u.jalur[u.jl][0] - u.x, u.jalur[u.jl][1] - u.y); for (let i = u.jl + 1; i < u.jalur.length; i++) L += Math.hypot(u.jalur[i][0] - u.jalur[i - 1][0], u.jalur[i][1] - u.jalur[i - 1][1]); o.push({ x: e[0], y: e[1], w, k: 'berlayar', skor: 1.2, lawan: false, milik, sisa: L / (230 * (T.skala?.kapal ?? 1)) }); }
    }
    const J = A.ancam ?? 260, km = A.kota ?? 20; for (const k of s.D.kota) { // kota sendiri yang didekati lawan lebih kuat sebelum garisnya bergerak
      const m = M.milik[k.s]; if (k.p < km && s.N[m]?.ibu !== s.D.kota.indexOf(k) || !s.kawan(p, m)) continue; let a = .13, b = 0; for (const u of s.U) { if (u.keadaan === 'laut') continue; const d = Math.hypot(u.x - k.x, u.y - k.y); if (d > J) continue; if (s.kawan(p, u.nat)) a += s.daya(u); else if (s.musuh(p, u.nat)) b += s.daya(u); }
      if (b > a * 1.25) o.push({ x: k.x, y: k.y, w: 20 + Math.sqrt(k.p), k: 'terancam', skor: 1 + Math.min(1, b / a / 6), lawan: true, milik: m === p });
    }
    return o;
  }
}
/** satu kata untuk baris front */
export const kataFront = (b: BarisFront): string => b.keadaan === 'terkepung' ? `${satuan()} terkepung` /* yang terkepung satuannya, bukan seluruh front */ : b.keadaan === 'mendarat' ? b.lawan ? 'lawan mendarat' : 'mendarat' : b.keadaan === 'berlayar' ? `berlayar, ${Math.max(1, Math.ceil(b.sisa ?? 1))} hari` : b.keadaan;

/**
 * Tujuan menurut peran: bertahan melewati tanggal sejarah, merebut lebih cepat daripada sejarah, menjaga komando, dan menyelamatkan satuan.
 * Datanya di Skenario.peran, dengan kunci kode negara ('NL') atau kode dan komando ('NL:jawa'). Tanpa data itu berkas ini tidak pernah bekerja.
 */
import { NEGARA, type DataPeran } from './negara';
import type { HasilLaga } from './laga';
import type { NasibLadang } from './pulau';
import type { Korps, Sim } from './sim';
import { saat } from './skala';

/** Keadaan yang ikut disimpan. */
export interface Tambahan {
  /** hari terakhir tempat itu berganti kubu, menurut nama kotanya; kosong = belum pernah */ ganti: Record<string, number>;
  /** kota yang pada pemeriksaan terakhir dipegang kubu pemain */ punya: string[];
  /** satuan yang pernah dipegang pemain: nama, dan nasibnya bila sudah tidak ada */ satuan: Record<number, { nama: string; cara?: 'tawan' | 'hancur' | 'lepas'; men?: number }>;
  /** satuan yang masih dipegang pada pemeriksaan terakhir, untuk komando yang dinilai sendiri */ hidup?: { n: number; men: number };
  hasil?: HasilUmum;
}
/** Hasil untuk layar akhir, berlaku bagi pertempuran kota dan bagi peran. `garis` = tempat yang dibandingkan dengan sejarah. */
export interface HasilUmum extends Omit<HasilLaga, 'sebab'> {
  sebab: HasilLaga['sebab'] | 'runtuh'; /** yang dinilai adalah kecepatan merebut, bukan lamanya bertahan */ menyerang: boolean; menang: boolean; teks: string;
  /** awal dan akhir lajur waktu, ISO */ mulai: string; akhir: string;
  /** kota komando yang masih dipegang */ kota: { ada: number; awal: number }; /** diungsikan lewat laut, di antara yang selamat */ satuanUngsi: number;
  /** ladang di wilayah peran ini; ikut dinilai hanya bila nilai.ladang diisi */ ladang: { nama: string; st: NasibLadang }[];
}
const JENIS: NonNullable<DataPeran['nilai']> & { hari: number; selamat: number; patokan: number } = { hari: 3, selamat: 40, patokan: .5 };
const nyata = (s: Sim, h: number) => h * s.msHari / 864e5;

/** data peran pemain sekarang: menurut komandonya, lalu menurut negaranya */
export function dataPeran(s: Sim): DataPeran | undefined { const p = s.sk.peran, k = NEGARA[s.pemain]?.kode; return p && k ? (s.komando ? p[`${k}:${s.komando.X.id}`] : undefined) ?? p[k] : undefined; }

export class Peran {
  X: Tambahan = { ganti: {}, punya: [], satuan: {} };
  constructor(private s: Sim, X?: Tambahan) { if (X) this.X = X; else { this.X.punya = this.kotaSemua().filter(n => this.kita(n)); this.catatSatuan(); } }
  private kotaSemua() { const k = NEGARA[this.s.pemain].kode, o = new Set<string>(); for (const [n, d] of Object.entries(this.s.sk.peran ?? {})) if (n === k || n.startsWith(k + ':')) for (const t of d.tempat) o.add(t.kota); return [...o]; }
  private kota(n: string) { return this.s.siasat?.k(n) ?? this.s.D.kota.find(k => n.split('|').includes(k.n)); }
  private kita(n: string) { const k = this.kota(n); return !!k && this.s.kawan(this.s.pemain, this.s.M.milik[k.s]); }
  private hari(t: string) { return (saat(t) - this.s.mulai.getTime()) / this.s.msHari; }
  private catatSatuan() { for (const u of this.s.U) if (this.s.dipegang(u)) this.X.satuan[u.id] ??= { nama: u.nama }; }
  /** dipanggil saat satuan hilang; satuan jenderal tidak dihitung */
  catatHilang(u: Korps, cara: 'tawan' | 'hancur') { const q = this.X.satuan[u.id]; if (q && this.s.dipegang(u)) { q.cara = cara; q.men = u.men; } }
  /** satu kalimat tujuan babak ini */
  babak(): { teks: string; sampai: string } | null { const d = dataPeran(this.s); return d?.babak?.find(b => this.hari(b.sampai) > this.s.hari) ?? null; }

  /** sekali sehari */
  cek() {
    const s = this.s, X = this.X, d = dataPeran(s); if (!d || X.hasil) return; const kini = this.kotaSemua().filter(n => this.kita(n)), n = s.N[s.pemain];
    for (const k of this.kotaSemua()) if (kini.includes(k) !== X.punya.includes(k)) X.ganti[k] = s.hari; X.punya = kini; this.catatSatuan(); if (d.mandiri && n.hidup && !n.lemah) { const uu = s.U.filter(u => s.dipegang(u)); X.hidup = { n: uu.length, men: uu.reduce((a, u) => a + u.men, 0) }; }
    const habis = () => { const K = s.komando, uu = s.U.some(u => s.dipegang(u)); return !uu && (K ? K.kota().ada === 0 : !s.D.kota.some(k => s.M.milik[k.s] === s.pemain)); };
    const sebab: HasilUmum['sebab'] | null = !n.hidup || n.lemah > 0 ? 'runtuh' : d.menyerang && d.tempat.every(t => kini.includes(t.kota)) ? 'kuasai' : d.tuntas && !kini.includes(d.tempat[d.tempat.length - 1].kota) ? 'habis' : s.hari >= this.hari(d.akhir) ? 'tanggal' : habis() ? 'habis' : null; if (!sebab) return;
    const h = X.hasil = this.hitung(sebab)!; s.usai = h.menang; s.kej.push({ t: 'akhir', menang: h.menang });
  }
  hitung(sebab: HasilUmum['sebab'] = 'tanggal'): HasilUmum | null {
    const s = this.s, X = this.X, d = dataPeran(s); if (!d) return null; const p = s.N[s.pemain], W = { ...JENIS, ...d.nilai }, lain = !!d.mandiri && sebab === 'runtuh', tgl = (h: number) => new Date(s.mulai.getTime() + h * s.msHari).toISOString(), zh = this.hari(d.akhir);
    // bertahan: hari kota itu lepas, dan yang masih dipegang dihitung sampai tanggal akhir. menyerang: hari kota itu direbut, dan yang belum dihitung sampai tanggal akhir
    const garis = d.tempat.map(t => { const kita = X.punya.includes(t.kota), jadi = !!d.menyerang === kita, h = jadi ? X.ganti[t.kota] ?? 0 : undefined, sj = t.sejarah ? this.hari(t.sejarah) : undefined, beda = sj === undefined || h === 0 ? 0 : (h ?? (sebab === 'tanggal' || sebab === 'kuasai' ? zh : d.menyerang ? zh : lain ? Math.max(sj, s.hari) : s.hari)) - sj; return { nama: t.nama, jatuh: h === undefined ? null : tgl(h), sejarah: t.sejarah ?? null, selisih: Math.round(nyata(s, d.menyerang ? -beda : beda) * 10) / 10 || 0 }; });
    const sj = garis.filter(g => g.sejarah), sel = sj.length ? sj.reduce((a, g) => a + (W.batas ? Math.max(-W.batas, Math.min(W.batas, g.selisih)) : g.selisih), 0) / sj.length : 0, semua = Object.entries(X.satuan), runtuh = sebab === 'runtuh' || !!d.tuntas && sebab === 'habis', hidup = s.U.filter(u => runtuh ? u.nat === s.pemain && !!u.keluar && u.keadaan === 'laut' && !!X.satuan[u.id] : s.dipegang(u)); // kapal pengungsi yang sudah berangkat tidak ikut tertawan
    const ungsi = (s.pulau?.X.selamat ?? []).filter(q => q.nat === s.pemain && semua.some(([, z]) => z.nama === q.nama)), masih = lain && X.hidup ? X.hidup.n : hidup.length, selamat = masih + ungsi.length, ikut = Math.max(1, semua.length), bagian = selamat / ikut, minyak = (s.pulau?.daftarLadang() ?? []).filter(q => (q.pihak === s.pemain || d.menyerang) && (!s.komando || s.komando.di(q.x, q.y))), gagalPakai = minyak.reduce((a, q) => a + (q.st === 'direbut' ? 0 : q.st === 'sebagian' ? .4 : 1), 0) / Math.max(1, minyak.length), nilai = Math.round(Math.max(0, Math.min(100, 50 + W.hari * sel + W.selamat * (bagian - W.patokan) + (minyak.length ? (W.ladang ?? 0) * (gagalPakai - .5) : 0)))), ak = garis[garis.length - 1], akh = d.tempat[d.tempat.length - 1];
    return {
      sebab, menyerang: !!d.menyerang, garis, teks: d.teks, mulai: s.mulai.toISOString(), akhir: tgl(zh), hari: Math.round(nyata(s, ak?.jatuh ? X.ganti[akh.kota] ?? 0 : s.hari) * 10) / 10, hariSejarah: akh?.sejarah ? Math.round(nyata(s, this.hari(akh.sejarah)) * 10) / 10 : 0,
      satuanSelamat: selamat, satuanUngsi: ungsi.length, satuanHilang: semua.length - selamat, satuanIkut: semua.length, satuanDiKota: masih, jiwaSelamat: ungsi.reduce((a, q) => a + q.men, 0) + (lain && X.hidup ? X.hidup.men : hidup.reduce((a, u) => a + u.men, 0)), jiwaGugur: p.gugur, jiwaTertawan: p.tertawan, gugurLawan: s.N.filter(q => s.musuh(s.pemain, q.id)).reduce((a, q) => a + q.gugur, 0),
      nilai, menang: nilai >= (d.lulus ?? 50), banding: sel > 1 ? d.menyerang ? 'lebih singkat' : 'lebih lama' : sel < -1 ? d.menyerang ? 'lebih lama' : 'lebih singkat' : 'setara', kota: s.komando?.kota() ?? { ada: s.D.kota.filter(k => s.M.milik[k.s] === s.pemain).length, awal: s.D.kota.filter(k => s.milikAwal[k.s] === s.pemain).length },
      ladang: minyak.map(q => ({ nama: q.l.nama, st: q.st })),
    };
  }
}
/** Peran untuk pemain sekarang, dibuat sekali; null bila skenarionya tidak punya data peran. */
export const pasangPeran = (s: Sim): Peran | null => s.peran ??= s.pemain >= 0 && dataPeran(s) ? new Peran(s) : null;
/** Hasil untuk layar akhir, dari pertempuran kota atau dari peran; null untuk perang biasa. */
export function hasilUmum(s: Sim): HasilUmum | null {
  if (s.peran) return s.peran.X.hasil ?? s.peran.hitung(); const L = s.laga; if (!L) return null; const h = L.X.hasil ?? L.hitungHasil(), serang = s.pemain === L.menyerang;
  return { ...h, menyerang: false, menang: serang ? h.nilai < 50 : h.nilai >= 50, teks: '', mulai: s.mulai.toISOString(), akhir: new Date(saat(L.A.akhir)).toISOString(), kota: { ada: 0, awal: 0 }, satuanUngsi: L.X.selamat.length, ladang: [] };
}

/** Tulisan antarmuka untuk pertempuran di satu kota: kabar, keadaan pasukan, dan rekaman di layar akhir. Datanya dari sim/laga.ts. */
import { NEGARA } from '../sim/negara';
import type { HasilLaga, KejadianLaga } from '../sim/laga';
import type { Korps, Sim } from '../sim/sim';
import { jarak, lama, meriam, orang, saat, satuan, tank, tanggal } from '../sim/skala';
import { ribu } from './dasar';

/** Tempat yang disebut di kabar tembakan: kawasan, jembatan, atau stasiun. Tempat orang sakit, tahanan, sekolah, dan makam tidak pernah disebut sebagai sasaran, karena sasarannya pasukan di dekatnya. */
const BUKAN_SASARAN = new Set(['rumahsakit', 'penjara', 'sekolah', 'makam', 'hotel']);
export function sekitar(s: Sim, x: number, y: number): string { let n = '', b = 110; for (const k of s.D.kota) { if (k.jenis && BUKAN_SASARAN.has(k.jenis)) continue; const d = Math.hypot(k.x - x, k.y - y); if (d < b) { b = d; n = k.n; } } return n === 'Ampel' ? 'Nyamplungan' : n; }
/** kabar satu kejadian; kosong bila cukup terlihat di peta */
export function kabarLaga(s: Sim, e: KejadianLaga): { teks: string; genting: boolean } | null {
  const p = s.pemain, bertahan = s.laga && s.kawan(p, s.laga.bertahan);
  if (e.t === 'garis') return { teks: e.jatuh ? `Garis ${e.nama} ditembus` : `Garis ${e.nama} pulih`, genting: e.jatuh === !!bertahan };
  if (e.t === 'keluar') return s.kawan(e.nat, p) ? { teks: `${e.nama} selamat keluar lewat ${e.lewat}`, genting: false } : null;
  if (e.t === 'lepas') return { teks: e.nama ? `Garis ${e.nama} lepas. ${e.ke ? `Gores ${e.ke} di selatan` : 'Tarik yang tersisa'}` : `Garismu lepas. ${e.ke ? `Gores ${e.ke}` : 'Tarik yang tersisa'}`, genting: true };
  if (!s.musuh(e.nat, p)) return null; const di = sekitar(s, e.x, e.y), k = di ? ` sekitar ${di}` : ' garis kita'; return { teks: `${e.jenis === 'udara' ? 'Pesawat menyerang' : e.jenis === 'kapal' ? 'Meriam kapal menembaki' : 'Artileri lawan menembaki'}${k}`, genting: true };
}

/** letih: perlu diganti. Aturan yang sama dipakai di bilah atas, kartu Pasukan, dan tombol "Pilih yang letih" */
export const letihkah = (u: Korps) => (u.letih ?? 0) >= .5 || u.org < .35;
/** kekuatan kedua pihak dihitung per satuan: jumlah orangnya hanya taksiran */
export function imbangKota(s: Sim, p: number): { siap: number; letih: number; lawan: number } { let siap = 0, letih = 0, lawan = 0; for (const u of s.U) if (s.kawan(u.nat, p)) letihkah(u) ? letih++ : siap++; else if (s.musuh(u.nat, p)) lawan++; return { siap, letih, lawan }; }

/** nama tombol dukungan pihak ini, atau kosong bila tidak punya */
export function namaDukungan(s: Sim, nat: number): string { const d = s.laga?.daftarDukungan(nat) ?? []; return !d.length ? '' : d.every(q => q.d.jenis === 'udara') ? 'Udara' : 'Artileri'; }
/** dukungan yang masih ada: berapa kali lagi, dan lama menunggu (hari permainan) */
export function sisaDukungan(s: Sim, nat: number): { sisa: number; siap: number } { const d = (s.laga?.daftarDukungan(nat) ?? []).filter(q => q.ada); return { sisa: d.reduce((a, q) => a + q.sisa, 0), siap: d.length ? Math.min(...d.map(q => q.siap)) : 0 }; }

/** yang masih akan datang atau pergi menurut jadwal pihak ini, terdekat dulu */
export function jadwalLaga(s: Sim, nat: number): { kapan: string; teks: string }[] {
  const L = s.laga; if (!L) return []; const kode = NEGARA[nat].kode, t = s.tanggal.getTime(), o: { t: number; teks: string }[] = [];
  for (const q of L.A.datang ?? []) if (q.pihak === kode && !(q.npc && s.N[nat].pemain) && saat(q.tgl) > t) o.push({ t: saat(q.tgl), teks: `${q.satuan.map(l => l.nama ?? satuan(l.arm && !l.inf ? 'arm' : 'inf')).join(', ')} lewat ${L.tempat(q.satuan[0].kota, nat)?.n ?? q.satuan[0].kota}` });
  for (const q of L.A.pergi ?? []) if (q.pihak === kode && !(q.npc && s.N[nat].pemain) && saat(q.tgl) > t) o.push({ t: saat(q.tgl), teks: `${q.satuan.split('|').join(', ')} ditarik` });
  return o.sort((a, b) => a.t - b.t).map(q => ({ kapan: tanggal(new Date(q.t)), teks: q.teks }));
}

/** selisih dan lama dihitung menurut tanggal di kalender, seperti yang tertulis di layar */
const harike = (t: number) => Math.floor(t / 864e5), selisih = (v: number, kira?: boolean) => !v ? kira ? 'kira-kira sama dengan sejarah' : 'sama dengan sejarah' : `${kira ? 'sekitar ' : ''}${Math.abs(v)} hari ${v > 0 ? 'lebih lama' : 'lebih cepat'}`;
/** satu garis di layar akhir. `isi` dan `sejarah`: letak di antara awal dan akhir pertempuran, 0..1 */
export interface BarisGaris { nama: string; kapan: string; banding: string; isi: number; sejarah: number | null; /** tanggal sejarahnya hanya menurut kronologi Indonesia */ kira: boolean }
/** Isi layar akhir: judul, kalimat, garis demi garis, dan angka. Rupanya diatur layar akhir. */
export function isiHasil(s: Sim, h: HasilLaga): { judul: string; hari: number; kisah: string; garis: BarisGaris[]; selamat: number; /** masih di dalam kota saat berakhir */ diKota: number; hilang: number; angka: [string, string][] } {
  const judul = { tanggal: 'Pertempuran berakhir', keluar: 'Kota ditinggalkan', habis: 'Pertahanan terhenti', kuasai: 'Kota berpindah tangan' }[h.sebab], a = s.mulai.getTime(), z = saat(s.laga!.A.akhir), di = (t: number) => Math.max(0, Math.min(1, (t - a) / (z - a))), hari = (t: number) => tanggal(new Date(t)).replace(/,.*/, '');
  const ak = h.garis[h.garis.length - 1], bagian = h.satuanSelamat / Math.max(1, h.satuanIkut), n = satuan(), lepas = ak?.jatuh ? `Garis ${ak.nama} lepas ${hari(Date.parse(ak.jatuh))}. Dalam sejarah, ${hari(saat(ak.sejarah ?? ak.jatuh.slice(0, 10)))}.` : ak ? `Garis ${ak.nama} masih dipegang saat pertempuran berakhir.` : '';
  const nasib = h.satuanDiKota > 2 && bagian >= .3 ? `${h.satuanSelamat} ${n} selamat keluar, ${h.satuanDiKota} masih di dalam kota.` : bagian >= .6 ? `${h.satuanSelamat} ${n} masih utuh untuk membentuk garis baru di selatan.` : bagian >= .3 ? `${h.satuanSelamat} ${n} selamat, ${h.satuanDiKota ? `${h.satuanDiKota} masih di dalam kota, ` : ''}selebihnya hilang.` : h.satuanDiKota > h.satuanIkut * .3 ? `${h.satuanDiKota} ${n} belum sempat keluar.` : `Sebagian besar ${n} hilang di dalam kota.`;
  return { judul, hari: harike(ak?.jatuh ? Date.parse(ak.jatuh) : s.tanggal.getTime()) - harike(a), kisah: `${lepas} ${nasib}`.trim(), selamat: h.satuanSelamat, diKota: h.satuanDiKota, hilang: Math.max(0, h.satuanIkut - h.satuanSelamat - h.satuanDiKota),
    garis: h.garis.map(g => { const t = g.jatuh ? Date.parse(g.jatuh) : s.tanggal.getTime(), awal = t <= a; return { nama: g.nama, kapan: awal ? 'sudah lepas saat mulai' : g.jatuh ? hari(t) : 'masih dipegang', banding: awal || !g.sejarah ? '' : selisih(harike(g.jatuh ? t : s.tanggal.getTime()) - harike(saat(g.sejarah)), g.kira), isi: di(t), sejarah: g.sejarah && !awal ? di(saat(g.sejarah)) : null, kira: !!g.kira }; }),
    angka: [['Orang selamat', ribu(orang(h.jiwaSelamat))], ['Gugur dan luka', ribu(orang(h.jiwaGugur))], ['Tertawan atau hilang', ribu(orang(h.jiwaTertawan))]] };
}
export { jarak, lama, meriam, orang, tank };

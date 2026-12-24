/** Tulisan antarmuka untuk perang pulau dan layar akhir sebuah peran. Datanya dari sim/pulau.ts dan sim/peran.ts. */
import { kotaDekat } from '../goresan';
import type { HasilUmum } from '../sim/peran';
import type { KejadianPulau, NasibLadang } from '../sim/pulau';
import { NEGARA } from '../sim/negara';
import type { Korps, Sim } from '../sim/sim';
import { orang, saat, satuan, tanggal } from '../sim/skala';
import { ribu } from './dasar';
import type { BarisGaris } from './laga';

export interface KabarPulau { teks: string; genting: boolean; /** ditulis juga di peta */ peta?: string }
/** kabar satu kejadian; kosong bila cukup terlihat di peta atau bukan urusan pemain */
export function kabarPulau(s: Sim, e: KejadianPulau | { t: 'keluar'; nama: string; nat: number; lewat: string; jiwa: number; x: number; y: number }): KabarPulau | null {
  const p = s.pemain, kami = s.kawan(e.nat, p); if (!kami && !s.musuh(e.nat, p)) return null;
  switch (e.t) {
    case 'ladang': return { rusak: { teks: `${e.nama} sudah dirusak`, genting: false, peta: 'dirusak' }, sebagian: { teks: kami ? `${e.nama} jatuh, sebagian sempat dirusak` : `${e.nama} direbut, sebagian rusak`, genting: kami, peta: 'sebagian rusak' }, direbut: { teks: kami ? `${e.nama} jatuh dalam keadaan utuh` : `${e.nama} direbut utuh`, genting: kami, peta: 'direbut utuh' }, utuh: null, disiapkan: null }[e.st];
    case 'garnisun': return e.cara === 'menyebar' ? { teks: `${e.nama} menyebar ke hutan`, genting: kami, peta: 'menyebar ke hutan' } : { teks: `${e.nama} menyerah`, genting: kami, peta: `${ribu(orang(e.jiwa))} menyerah` };
    case 'gagalDarat': { const di = kotaDekat(s, e.x, e.y, 160); return { teks: kami ? `Pendaratan ${e.nama}${di ? ` di ${di}` : ''} dipukul mundur` : `Pendaratan ${NEGARA[e.nat].nama}${di ? ` di ${di}` : ''} dipukul mundur`, genting: kami, peta: 'pendaratan gagal' }; }
    case 'berangkat': return e.nat === p ? { teks: `${e.nama} berangkat${kotaDekat(s, e.x, e.y, 60) ? ` dari ${kotaDekat(s, e.x, e.y, 60)}` : ''}`, genting: false } : null;
    case 'keluar': { const ke = s.pulau?.X.selamat.find(q => q.nama === e.nama && q.nat === e.nat)?.lewat; return e.nat === p ? { teks: `${e.nama} tiba ${ke ? `di ${ke}` : 'dengan selamat'}`, genting: false } : null; }
  }
}
export const kataLadang = (st: NasibLadang, lama: number): string => ({ utuh: 'Masih bekerja', disiapkan: `Sedang disiapkan untuk dirusak, ${lama} hari lagi`, rusak: 'Sudah dirusak', sebagian: 'Direbut dalam keadaan rusak sebagian', direbut: 'Direbut utuh' })[st];
/** bahaya 0..1 jalur ungsi menjadi kata; angka pastinya tidak bisa diketahui siapa pun */
export const kataBahaya = (b: number): string => b < .08 ? 'Lautnya masih aman.' : b < .22 ? 'Sebagian kecil bisa hilang di laut.' : b < .45 ? 'Kira-kira seperempat sampai separuh bisa hilang di laut.' : b < .75 ? 'Lebih dari separuh bisa hilang di laut.' : 'Hampir tidak ada yang akan sampai.';
/** pelabuhan yang masih bisa dipakai satuan ini untuk mengungsi, terdekat dulu */
export function pelabuhanUngsi(s: Sim, u: Korps) { s.kompDiSiap(); const c = s.kompDi(u.x, u.y); return (s.pulau?.daftarPelabuhan(u.nat) ?? []).filter(q => q.dipegang && s.kompDi(q.kota.x, q.kota.y) === c).sort((a, b) => Math.hypot(a.kota.x - u.x, a.kota.y - u.y) - Math.hypot(b.kota.x - u.x, b.kota.y - u.y)); }

const harike = (t: number) => Math.floor(t / 864e5), hari = (t: number) => tanggal(new Date(t)).replace(/,.*/, '');
export interface IsiPeran { judul: string; kisah: string; garis: BarisGaris[]; selamat: number; ungsi: number; hilang: number; angka: [string, string][] }
/** Isi layar akhir sebuah peran: kalimat, tempat demi tempat terhadap sejarah, dan yang selamat. */
export function isiPeran(s: Sim, h: HasilUmum): IsiPeran {
  const a = Date.parse(h.mulai), z = Date.parse(h.akhir), kini = s.tanggal.getTime(), di = (t: number) => Math.max(0, Math.min(1, (t - a) / Math.max(1, z - a))), S = h.menyerang;
  // menang atau kalah dulu, sebabnya menyusul di kalimat pertama
  const judul = h.menang ? 'Tugas selesai' : 'Tugas gagal', sebab = h.sebab === 'runtuh' ? `${NEGARA[s.pemain].tentara ?? NEGARA[s.pemain].nama} menyerah. ` : h.sebab === 'habis' ? 'Pertahanan terhenti. ' : !h.menang && S ? 'Terlalu lambat. ' : '';
  const garis = h.garis.map((g): BarisGaris => {
    const t = g.jatuh ? Date.parse(g.jatuh) : null, sj = g.sejarah ? saat(g.sejarah) : null, awal = t !== null && t <= a, d = sj === null ? 0 : harike(t ?? kini) - harike(sj), n = Math.abs(d);
    const banding = awal || sj === null ? '' : t === null ? S ? `dalam sejarah ${hari(sj)}` : d > 0 ? `${n} hari melewati sejarah` : `dalam sejarah jatuh ${hari(sj)}` : !d ? 'sama dengan sejarah' : S ? `${n} hari ${d < 0 ? 'lebih cepat' : 'lebih lambat'}` : `${n} hari ${d > 0 ? 'lebih lama' : 'lebih cepat'}`;
    return { nama: g.nama, kapan: awal ? S ? 'sudah direbut' : 'sudah lepas' : t !== null ? hari(t) : S ? 'belum direbut' : 'masih dipegang', banding, isi: di(t ?? kini), sejarah: sj !== null && !awal ? di(sj) : null, kira: false };
  });
  const lewat = h.garis.filter(g => g.sejarah && g.selisih >= 1).length, ada = h.garis.filter(g => g.sejarah).length, bagian = h.satuanSelamat / Math.max(1, h.satuanIkut), n = satuan();
  const waktu = !ada ? '' : S ? lewat === ada ? 'Semua sasaran direbut lebih cepat daripada sejarahnya.' : lewat ? `${lewat} dari ${ada} sasaran direbut lebih cepat daripada sejarahnya.` : 'Tidak ada sasaran yang direbut lebih cepat daripada sejarahnya.' : lewat === ada ? 'Semua tempat dipegang lebih lama daripada sejarahnya.' : lewat ? `${lewat} dari ${ada} tempat dipegang lebih lama daripada sejarahnya.` : 'Tidak ada tempat yang dipegang lebih lama daripada sejarahnya.';
  const nasib = !h.satuanSelamat ? h.sebab === 'runtuh' ? `Semua ${n} ikut menyerah.` : `Tidak ada ${n} yang selamat.` : h.satuanUngsi ? `${h.satuanUngsi} ${n} sampai ke seberang laut.` : bagian >= .6 ? `Sebagian besar ${n} masih utuh.` : bagian >= .3 ? `Lebih dari separuh ${n} hilang.` : `Hampir semua ${n} hilang.`;
  const L = h.ladang.filter(q => q.st === 'rusak' || q.st === 'sebagian').length, angka: [string, string][] = [['Orang selamat', ribu(orang(h.jiwaSelamat))], ['Gugur dan luka', ribu(orang(h.jiwaGugur))], ['Tertawan atau hilang', ribu(orang(h.jiwaTertawan))]]; if (h.kota.awal) angka.push([S ? 'Kota dipegang' : 'Kota yang tersisa', S ? String(h.kota.ada) : `${h.kota.ada} dari ${h.kota.awal}`]); if (h.ladang.length) angka.push(S ? ['Ladang minyak direbut utuh', `${h.ladang.filter(q => q.st === 'direbut').length} dari ${h.ladang.length}`] : ['Ladang minyak dirusak', `${L} dari ${h.ladang.length}`]);
  return { judul, kisah: `${sebab}${waktu} ${nasib}`.trim(), garis, selamat: h.satuanSelamat, ungsi: h.satuanUngsi, hilang: Math.max(0, h.satuanIkut - h.satuanSelamat), angka };
}

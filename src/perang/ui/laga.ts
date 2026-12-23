/** Tulisan antarmuka untuk pertempuran di satu kota: kabar, keadaan pasukan, dan rekaman di layar akhir. Datanya dari sim/laga.ts. */
import { NEGARA } from '../sim/negara';
import type { HasilLaga, KejadianLaga } from '../sim/laga';
import type { Sim } from '../sim/sim';
import { jarak, lama, meriam, orang, saat, satuan, tank, tanggal } from '../sim/skala';
import { ribu } from './dasar';

/** kabar satu kejadian; kosong bila cukup terlihat di peta */
export function kabarLaga(s: Sim, e: KejadianLaga): { teks: string; genting: boolean } | null {
  const p = s.pemain, bertahan = s.laga && s.kawan(p, s.laga.bertahan);
  if (e.t === 'garis') return { teks: e.jatuh ? `Garis ${e.nama} ditembus` : `Garis ${e.nama} pulih`, genting: e.jatuh === !!bertahan };
  if (e.t === 'keluar') return s.kawan(e.nat, p) ? { teks: `${e.nama} selamat keluar lewat ${e.lewat}`, genting: false } : null;
  return s.musuh(e.nat, p) ? { teks: e.jenis === 'udara' ? 'Pesawat lawan menyerang' : e.jenis === 'kapal' ? 'Tembakan meriam kapal' : 'Tembakan artileri lawan', genting: true } : null;
}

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

const selisih = (v: number) => Math.abs(v) < .5 ? 'sama dengan sejarah' : `${Math.abs(v).toLocaleString('id-ID', { maximumFractionDigits: 0 })} hari ${v > 0 ? 'lebih lama' : 'lebih cepat'}`;
/** Isi layar akhir: judul, kalimat, garis demi garis, dan angka. Rupanya diatur layar akhir. */
export function isiHasil(h: HasilLaga, nama: string): { judul: string; hari: number; kisah: string; garis: [string, string, string][]; angka: [string, string][] } {
  const judul = { tanggal: 'Pertempuran berakhir', keluar: 'Kota ditinggalkan', habis: 'Pertahanan terhenti', kuasai: 'Kota berpindah tangan' }[h.sebab], sj = h.hariSejarah, tgl = (t: string) => { const d = new Date(t); return tanggal(d); }, ak = h.garis[h.garis.length - 1];
  const kisah = `${ak ? ak.jatuh ? `Garis terakhir, ${ak.nama}, dilepas ${tgl(ak.jatuh)}.` : `Garis ${ak.nama} masih dipegang ${nama}.` : ''}${sj ? ` Dalam sejarah, ${Math.round(sj)} hari sejak pertempuran dimulai.` : ''}`;
  return { judul, hari: Math.floor(h.hari + .5), kisah, garis: h.garis.map(g => [g.nama, g.jatuh ? tgl(g.jatuh) : 'bertahan', g.sejarah ? selisih(g.selisih) : '']),
    angka: [[`${satuan()[0].toUpperCase()}${satuan().slice(1)} selamat`, `${h.satuanSelamat} dari ${h.satuanIkut}`], ['Orang selamat', ribu(orang(h.jiwaSelamat))], ['Gugur dan luka', ribu(orang(h.jiwaGugur))], ['Tertawan', ribu(orang(h.jiwaTertawan))]] };
}
export { jarak, lama, meriam, orang, tank };

/**
 * Komando: pemain memegang satu bagian bernama dari negaranya, jenderal NPC menjalankan selebihnya dengan perintah yang sama.
 * Yang menentukan siapa memegang satu satuan hanyalah `u.jenderal` (true = jenderal). Wilayah komando tetap: tidak pernah bergeser sendiri.
 * Tanpa komando yang dipilih, tidak ada satu baris pun di berkas ini yang berjalan.
 */
import { dalamPoligon } from './cuaca';
import { NEGARA, T, type LL, type RencanaDarat } from './negara';
import type { Korps, Negara, Operasi, Sim, Tipe } from './sim';

export interface DataKomando {
  id: string; nama: string;
  /** bujur dan lintang; di teater tanpa proyeksi, satuan peta. Laut di antaranya ikut masuk */ wilayah: LL[][];
  /** sebutan pemimpin satuan di luar komando ini; bawaan "jenderal" */ jenderal?: string;
  /** satu kalimat di layar pilih */ teks?: string;
  /** hanya di skenario ini; kosong = semua skenario teaternya */ skenario?: string[];
  /** tulisan pembuka perang untuk komando ini, menggantikan milik skenarionya */ pembuka?: string;
  /** kotak yang dibingkai kamera pembuka: barat laut dan tenggara. Bawaan: kotak wilayahnya */ bingkai?: [LL, LL];
}
/** Keadaan yang ikut disimpan: industri, orang, dan latihan yang dipegang jenderal. */
export interface Tambahan { id: string; kas: { orang: number; industri: number; udara: number; mendarat?: number; antre: Negara['antre']; ulang: Tipe | null } }
export interface Rancangan { id: string; nama: string; /** siap: pasukannya sedang dikumpulkan */ status: 'siap' | 'jalan'; p: [number, number][]; /** hari perang rencananya dimulai */ hari: number }

export const daftarKomando = (kode: string, sk: string): DataKomando[] => (T.komando?.[kode] ?? []).filter(k => !k.skenario || k.skenario.includes(sk));

export class Komando {
  readonly data: DataKomando; private peta: Uint8Array;
  /** jenderal sedang memberi perintah: operasi yang lahir saat ini miliknya */ sedang = false;
  constructor(private s: Sim, public X: Tambahan) {
    this.data = daftarKomando(NEGARA[s.pemain].kode, s.sk.id).find(k => k.id === X.id)!; const { D } = s, g = D.gw, pr = T.khusus?.proyeksi ?? ((a: number, b: number): [number, number] => [a, b]); this.peta = new Uint8Array(D.n);
    for (const w of this.data.wilayah) {
      const p = w.map(q => pr(q[0], q[1])), x = p.map(q => q[0]), y = p.map(q => q[1]), sel = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v / 10)));
      for (let b = sel(Math.min(...y), D.gh); b <= sel(Math.max(...y), D.gh); b++) for (let a = sel(Math.min(...x), g); a <= sel(Math.max(...x), g); a++) if (!this.peta[b * g + a] && dalamPoligon((a + .5) * 10, (b + .5) * 10, p)) this.peta[b * g + a] = 1;
    }
  }
  diSel(sel: number) { return this.peta[sel] === 1; }
  /** titik ini di dalam komando pemain */ di(x: number, y: number) { return this.peta[this.s.sel(x, y)] === 1; }
  /** pengiriman otomatis tidak menyeberangi batas komando: satuan pemain tidak ditarik keluar, satuan jenderal tidak masuk */
  boleh(u: Korps, x: number, y: number) { return u.nat !== this.s.pemain || this.di(x, y) !== !!u.jenderal; }
  /** garis depan di seberang batas hanya memanggil satuan yang memang sudah berada di dekatnya */
  dipanggil(u: Korps, x: number, y: number) { return u.nat !== this.s.pemain || this.boleh(u, x, y) || (u.x - x) ** 2 + (u.y - y) ** 2 < 150 * 150; }
  satuan() { const o: Korps[] = []; for (const u of this.s.U) if (u.nat === this.s.pemain && !u.jenderal) o.push(u); return o; }
  /** kota di dalam komando yang masih dipegang kubu sendiri, dan jumlah seluruhnya saat perang mulai */
  kota() { const { s } = this, p = s.pemain; let ada = 0, awal = 0; for (const k of s.D.kota) if (this.di(k.x, k.y)) { if (s.kawan(p, s.M.milik[k.s])) ada++; if (s.kawan(p, s.milikAwal[k.s])) awal++; } return { ada, awal }; }

  /** Rencana ini urusan jenderal: tujuannya di luar komando. */
  luar(r: RencanaDarat) { const k = this.s.siasat?.k(r.ke); return !k || !this.di(k.x, k.y); }
  /** satuan yang namanya disebut rencana ke dalam komando ikut dipegang pemain walau masih di pelabuhan jauh */
  private milikPemain(u: Korps) { const r = this.s.siasat?.daftarRencana(u.nat).find(q => !q.usai && q.r.satuan?.split('|').some(n => u.nama.startsWith(n))); return r ? !this.luar(r.r) : this.di(u.x, u.y); }
  /** pembagian awal; satuan baru yang lahir belakangan dibagi menurut tempat lahirnya (lihat Sim.buat) */
  bagi() { for (const u of this.s.U) if (u.nat === this.s.pemain) this.setel(u, !this.milikPemain(u)); this.rapikanOp(); }
  /** bala bantuan yang baru tersusun: yang namanya disebut rencana komando ini ikut dipegang pemain di mana pun ia turun */ sambut(uu: Korps[]) { for (const u of uu) if (u.nat === this.s.pemain && u.jenderal && this.milikPemain(u)) this.setel(u, false); }
  private setel(u: Korps, wakil: boolean) { if (wakil) u.jenderal = true; else u.jenderal = undefined; }

  /** Pemain mengambil alih satuan jenderal. Satuannya berhenti dari operasi jenderal dan menunggu perintah di tempat. */
  ambil(ids: number[]) { this.alih(ids, false); }
  /** Pemain menyerahkan satuan ke jenderal. */
  serahkan(ids: number[]) { this.alih(ids, true); }
  private alih(ids: number[], wakil: boolean) {
    const s = this.s; for (const i of ids) { const u = s.uMap.get(i); if (!u || u.nat !== s.pemain || !!u.jenderal === wakil) continue; this.setel(u, wakil); if (!wakil && u.tugas) u.tugas = undefined; }
    this.rapikanOp();
  }
  /** satu operasi dipegang satu pihak saja: yang seluruh satuannya berpindah ikut berpindah, selebihnya dilepas dari operasinya */
  private rapikanOp() {
    const s = this.s; for (const o of [...s.O]) if (o.nat === s.pemain) { const uu = o.unit.map(i => s.uMap.get(i)).filter((u): u is Korps => !!u), w = uu.filter(u => u.jenderal).length; if (!uu.length) continue; if (w === uu.length) { o.wakil = true; continue; } if (!w) { o.wakil = undefined; continue; } for (const u of uu) if (!!u.jenderal !== !!o.wakil) s.lepasOp(u); }
  }

  // ------------------------------------------------------------ jenderal
  /** Jenderal berpikir dengan kas, latihan, dan pesawatnya sendiri; milik pemain dikembalikan sesudahnya. */
  pikir(n: Negara) { this.tukar(n); this.sedang = true; try { this.s.pikirNPC(this.s, n); } finally { this.sedang = false; this.tukar(n); } }
  private tukar(n: Negara) { const k = this.X.kas, a = { orang: n.orang, industri: n.industri, udara: n.udara, mendarat: n.mendarat, antre: n.antre, ulang: n.ulang }; n.orang = k.orang; n.industri = k.industri; n.udara = k.udara; n.mendarat = k.mendarat; n.antre = k.antre; n.ulang = k.ulang; this.X.kas = a; }
  /** jalur ini melewati komando pemain */ bentrok(p: [number, number][]) { return p.some(q => this.di(q[0], q[1])); }
  /** pemasukan hari ini dibagi menurut jumlah orang, dan latihan jenderal maju sehari */
  harian(n: Negara, orang0: number, industri0: number) {
    let a = 0, b = 0; for (const u of this.s.U) if (u.nat === n.id) { b += u.men; if (u.jenderal) a += u.men; } const r = b ? a / b : 0, k = this.X.kas, dO = Math.max(0, n.orang - orang0) * r, dI = Math.max(0, n.industri - industri0) * r; n.orang -= dO; n.industri -= dI; k.orang = Math.min(1.6e6, k.orang + dO); k.industri = Math.min(600, k.industri + dI);
    const q = k.antre[0]; if (q && --q.sisa <= 0) { k.antre.shift(); this.s.lahirkan(n, q.tipe, s => !this.peta[s]); }
  }
  /** Yang sedang dan segera dikerjakan jenderal di luar komando, untuk panah tenang di peta: yang berjalan dulu, lalu yang mulai dalam `dekat` hari. */
  rancangan(maks = 5, dekat = 9): Rancangan[] {
    const s = this.s, o: Rancangan[] = s.O.filter(q => q.wakil && q.nat === s.pemain && q.jenis !== 'tahan').sort((a, b) => b.lahir - a.lahir).map((q: Operasi) => ({ id: 'op' + q.id, nama: q.nama || (q.kota ? `Ke ${q.kota}` : 'Serangan'), status: 'jalan', p: sisaJalur(q), hari: q.lahir }));
    for (const q of [...s.siasat?.daftarRencana(s.pemain) ?? []].sort((a, b) => a.hari - b.hari)) {
      const z = s.siasat!.X.rencana[q.r.nama]; if (q.usai || q.berlayar || !z?.unit.length || z.aman || q.hari - s.hari > dekat || !this.luar(q.r)) continue; const a = s.siasat!.k(z.terus ? q.r.ke : q.r.dari), e = s.siasat!.k(z.terus ? q.r.lanjut! : q.r.ke); if (a && e && s.musuh(s.pemain, s.M.milik[e.s])) o.push({ id: q.r.nama, nama: q.r.nama, status: 'siap', p: [[a.x, a.y], [e.x, e.y]], hari: q.hari });
    }
    return o.slice(0, maks);
  }
}
/** jalur operasi dari ujung tombaknya ke depan */
function sisaJalur(o: Operasi): [number, number][] { let d = o.maju, i = 1; for (; i < o.p.length - 1; i++) { const L = Math.hypot(o.p[i][0] - o.p[i - 1][0], o.p[i][1] - o.p[i - 1][1]); if (d < L) break; d -= L; } return [[o.ux, o.uy], ...o.p.slice(i)]; }

/** Pemain memilih komando, atau null untuk memegang semuanya. Aman dipanggil kapan saja di tengah perang. */
export function pimpin(s: Sim, id: string | null): Komando | null {
  const n = s.N[s.pemain]; if (!n) return null;
  if (id === null || !daftarKomando(NEGARA[n.id].kode, s.sk.id).some(k => k.id === id)) { const k = s.komando; if (k) { n.orang += k.X.kas.orang; n.industri += k.X.kas.industri; n.antre.push(...k.X.kas.antre); s.komando = null; for (const u of s.U) if (u.jenderal) u.jenderal = undefined; for (const o of s.O) if (o.wakil) o.wakil = undefined; } return null; }
  const kas = s.komando?.X.kas ?? { orang: 0, industri: 0, udara: 0, antre: [], ulang: null }; const k = s.komando = new Komando(s, { id, kas }); k.bagi();
  if (!kas.orang && !kas.industri) { let a = 0, b = 0; for (const u of s.U) if (u.nat === n.id) { b += u.men; if (u.jenderal) a += u.men; } const r = b ? a / b : 0; kas.orang = n.orang * r; kas.industri = n.industri * r; n.orang -= kas.orang; n.industri -= kas.industri; } return k;
}

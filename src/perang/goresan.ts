/**
 * Mengartikan goresan jari menjadi perintah: korps mana, ke mana, seberapa unggul, lewat laut atau tidak.
 * Murni logika (tanpa DOM) supaya bisa diuji; goresan lurus dan sedikit melengkung harus berarti sama.
 */
import { catmullRom, simplify } from '../core/geom';
import { NEGARA } from './sim/negara';
import type { Korps, Sim } from './sim/sim';
import { satuan } from './sim/skala';

export type P2 = [number, number];
export interface Arti {
  p: P2[]; unit: Korps[]; jenis: 'serang' | 'tahan' | 'gerak'; kota: string; rasio: number;
  /** alasan ditolak, kosong = sah */ sebab: string; laut: boolean;
  /** negara netral yang menghalangi (0 = tidak ada), supaya UI bisa langsung menawarkan perang */ netral: number;
  /** nama gerbang tepi peta yang ditunjuk: satuannya keluar dari pertempuran di sana */ keluar?: string;
}
export interface Cara { tahan: boolean; kelompok: Korps[] | null; /** toleransi penghalusan, km */ halus: number }

/** Jarak antar-titik paling jauh satu sel (10 km): keputusan "di mana garis ditembus" dan "lewat laut" dibaca per titik. */
export const LANGKAH = 10;
/** laut yang lebih sempit dari ini disusuri tepinya bila kedua sisinya tersambung lewat darat; bila tidak, itu selat dan butuh kapal */
const SELAT = 4;

export function padatkan(p: P2[], maks = LANGKAH): P2[] {
  const o: P2[] = p.length ? [p[0]] : [];
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / maks - 1e-9)); for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); }
  return o;
}
/** Buang getaran jari, haluskan, lalu padatkan. Goresan lurus tersisa 2 titik setelah disederhanakan, jadi pemadatan wajib paling akhir. */
export function rapikan(g: P2[], halus: number): P2[] { return padatkan(catmullRom(simplify(g.map(([x, y]) => ({ x, y })), halus), 6).map(q => [q.x, q.y] as P2)); }
export const panjang = (p: P2[]) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };

const tengah = (s: Sim, c: number): P2 => [(c % s.D.gw + .5) * 10, (((c / s.D.gw) | 0) + .5) * 10];
const darat = (s: Sim, q: P2) => s.D.walk[s.sel(q[0], q[1])] === 1;
export const kotaDekat = (s: Sim, x: number, y: number, r = 110) => { let n = '', b = r; for (const k of s.D.kota) { const d = Math.hypot(k.x - x, k.y - y); if (d < b) { b = d; n = k.n; } } return n; };

/** Goresan yang hanya memotong teluk kecil disusurkan ke tepi: operasi darat akan macet di satu sel air, sedangkan armada tidak dipanggil untuk selebar itu. */
function susurTepi(s: Sim, p: P2[]): P2[] {
  const o: P2[] = [];
  for (let i = 0; i < p.length; i++) {
    if (darat(s, p[i])) { o.push(p[i]); continue; } let e = i; while (e + 1 < p.length && !darat(s, p[e + 1])) e++;
    if (i === 0 && e < p.length - 1 && e + 1 < SELAT) { i = e; continue; } // jari menyentuh air sedikit di awal: mulai dari pantainya
    const jalan = i > 0 && e < p.length - 1 && e - i + 1 < SELAT ? s.susurDarat(s.sel(p[i - 1][0], p[i - 1][1]), s.sel(p[e + 1][0], p[e + 1][1])) : null;
    if (jalan) for (const c of jalan) o.push(tengah(s, c)); else for (let k = i; k <= e; k++) o.push(p[k]); i = e;
  }
  return padatkan(o);
}

/** Garis bertahan harus berada di wilayah kawan. Tepi yang sedikit lewat ditarik pulang; yang digores di tanah lawan ditolak. */
function garisTahan(s: Sim, p: P2[], n: number): P2[] | null {
  const o: P2[] = []; let sah = 0;
  for (const q of p) { const c = s.sel(q[0], q[1]); if (s.D.walk[c] && s.kawan(n, s.M.milik[c])) { o.push(q); sah++; continue; } const k = s.selKawan(q[0], q[1], n, 4); if (k >= 0) { o.push(tengah(s, k)); sah += .6; } }
  if (o.length < 2 || sah < p.length * .55) return null;
  // titik tarikan melompat antar-pusat sel: ratakan supaya garisnya tetap terbaca sebagai satu goresan
  const h = o.map((q, i) => { let x = 0, y = 0, m = 0; for (let k = Math.max(0, i - 2); k <= Math.min(o.length - 1, i + 2); k++) { x += o[k][0]; y += o[k][1]; m++; } return i && i < o.length - 1 ? [x / m, y / m] as P2 : q; });
  return padatkan(h);
}

/** Pertempuran kota: yang menyerang diambil dari garis di dekat pangkal panah, paling banyak separuh tiap garis supaya garisnya tidak kosong. Yang tanpa perintah ikut bila cukup dekat. */
function dariGaris(s: Sim, n: number, a: P2, b: P2): Korps[] {
  const L2 = Math.max(1, (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), jarak = (u: Korps) => { const t = Math.max(0, Math.min(1, ((u.x - a[0]) * (b[0] - a[0]) + (u.y - a[1]) * (b[1] - a[1])) / L2)); return Math.hypot(u.x - a[0] - (b[0] - a[0]) * t, u.y - a[1] - (b[1] - a[1]) * t); }, ambil = new Map<number, number>();
  return s.U.filter(u => u.nat === n && !u.keluar && u.org > .35 && u.keadaan !== 'mundur' && u.keadaan !== 'laut').map(u => ({ u, d: jarak(u) })).sort((p, q) => p.d - q.d).filter(({ u, d }) => {
    if (!u.op) return d < 130; const o = s.O.find(q => q.id === u.op); if (o?.jenis !== 'tahan' || d > 95) return false; const k = ambil.get(o.id) ?? 0; if (k + 1 > Math.max(1, o.unit.length >> 1)) return false; ambil.set(o.id, k + 1); return true;
  }).map(q => q.u);
}

export function artikan(s: Sim, g: P2[], cara: Cara): Arti {
  const n = s.pemain, { kelompok } = cara; let p = rapikan(g, cara.halus); const e = p[p.length - 1], oe = s.milikDi(e[0], e[1]), kota = kotaDekat(s, e[0], e[1]);
  const hasil = (x: Partial<Arti>): Arti => ({ p, unit: [], jenis: 'serang', kota, rasio: 0, sebab: '', laut: false, netral: 0, ...x });
  if (cara.tahan) {
    const t = garisTahan(s, p, n); if (!t) return hasil({ jenis: 'tahan', sebab: 'Gores di wilayahmu sendiri' });
    const L = panjang(t), m = t[t.length >> 1], unit = kelompok ?? s.terdekat(n, m[0], m[1], Math.max(230, L * .7)).filter(q => !q.op && !q.jenderal).slice(0, Math.max(2, Math.min(9, Math.round(L / 55))));
    return hasil({ p: t, jenis: 'tahan', unit, sebab: unit.length ? '' : `Tidak ada ${satuan()} bebas di dekat sini` });
  }
  // gerbang keluar: ujung jari di dekatnya cukup, juga bila sedikit lewat dari tepi peta
  const gb = s.laga?.gerbangDi(g[g.length - 1][0], g[g.length - 1][1], n); if (gb) { const unit = kelompok ?? s.terdekat(n, p[0][0], p[0][1], 260).filter(q => !q.jenderal).slice(0, 3); return hasil({ p: padatkan([...p.filter(q => darat(s, q)), [gb.x, gb.y]]), jenis: 'gerak', kota: gb.nama, keluar: gb.nama, unit, sebab: unit.length ? '' : `Tidak ada ${satuan()} di dekat sini` }); }
  if (!darat(s, e)) return hasil({ kota: '', sebab: 'Akhiri panah di daratan', laut: true });
  if (s.kawan(oe, n)) { const unit = kelompok ?? s.terdekat(n, p[0][0], p[0][1], 260).filter(q => !q.jenderal).slice(0, 3); return hasil({ jenis: 'gerak', unit, sebab: unit.length ? '' : `Tidak ada ${satuan()} di dekat sini` }); }
  if (!s.musuh(oe, n)) return hasil({ sebab: `${NEGARA[oe].nama} masih netral`, netral: oe });
  p = susurTepi(s, p);
  const lawanDi = (q: P2) => darat(s, q) && s.musuh(s.milikDi(q[0], q[1]), n);
  // titik tembus: sel musuh pertama di jalur. Panah yang dimulai sedikit di seberang garis disambung ke tanah sendiri.
  let i0 = p.findIndex(lawanDi); if (i0 < 0) i0 = p.length - 1;
  if (i0 === 0) { const c = s.selKawan(p[0][0], p[0][1], n, 24); if (c < 0) return hasil({ sebab: 'Mulai panah dari garismu' }); const sambung = padatkan([tengah(s, c), p[0]]); p = [...sambung.slice(0, -1), ...p]; i0 = Math.max(1, p.findIndex(lawanDi)); }
  // negara netral yang benar-benar dilintasi (bukan terserempet) akan menghentikan operasi tanpa penjelasan, jadi tolak di sini
  let beruntun = 0; for (const q of p) { const o = s.milikDi(q[0], q[1]); beruntun = darat(s, q) && o > 0 && !s.kawan(o, n) && !s.musuh(o, n) ? beruntun + 1 : 0; if (beruntun >= 3) return hasil({ p, sebab: `Jalurnya melintasi ${NEGARA[o].nama} yang netral` }); }
  // air yang tersisa setelah susurTepi memang harus diseberangi, selebar apa pun
  const laut = p.slice(0, i0).some(q => !darat(s, q)); if (laut && s.laga) return hasil({ p, sebab: 'Tidak ada kapal di sini. Lewati daratan.' });
  // kekuatan lawan di sekitar 60 km pertama setelah garis, dengan bobot yang memudar halus: tidak berubah banyak bila goresan bergeser sedikit
  const i1 = Math.min(p.length - 1, i0 + 6), masuk = p.slice(i0, i1 + 1); let lawan = 0, th = 0;
  for (const q of s.U) if (s.musuh(q.nat, n)) { let d = 1e18; for (const z of masuk) d = Math.min(d, (q.x - z[0]) ** 2 + (q.y - z[1]) ** 2); const w = 1 - d / (120 * 120); if (w > 0) lawan += s.daya(q) * (1 + .4 * q.parit) * w; }
  for (const z of masuk) th += s.D.tahan[s.sel(z[0], z[1])] || 1; lawan = (lawan + .13) * Math.sqrt(th / masuk.length);
  const a = laut ? p[0] : p[i0], calon = kelompok ?? (s.laga ? dariGaris(s, n, p[0], a) : null) ?? s.terdekat(n, a[0], a[1], laut ? 420 : 390).filter(q => !q.op && !q.jenderal && q.org > .35); let unit = calon;
  if (!kelompok) { unit = []; let d = 0; const maks = laut ? 6 : s.laga ? 5 : 10, min = s.laga ? 2 : 3; for (const q of calon) { if (unit.length >= maks || (unit.length >= min && d > lawan * 2.1)) break; unit.push(q); d += s.daya(q) * (q.tipe === 'arm' ? 1.15 : 1); } }
  const kuat = unit.reduce((x, q) => x + s.daya(q), 0) * (laut ? .7 : .95);
  return hasil({ p, unit, rasio: kuat / lawan, sebab: unit.length ? '' : `Tidak ada ${satuan()} yang siap di dekat sini`, laut });
}

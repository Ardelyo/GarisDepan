/** Memainkan misi tanpa layar di peta aslinya, dengan pemain yang diam atau dengan pemain uji yang sederhana. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { mulaiMisi, type Misi } from '../src/perang/sim/misi';
import { TEATER, cariSkenario, type IdTeater } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { Sim } from '../src/perang/sim/sim';
const peta = new Map<IdTeater, Dunia>();
export function dunia(id: IdTeater): Dunia { let d = peta.get(id); if (!d) { const p = `public/peta/${TEATER[id]!.folder}`; peta.set(id, d = rakitDunia(JSON.parse(readFileSync(p + 'dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync(p + 'sel.dat'))))); } return d; }
export function siapkan(m: Misi, benih: number): Sim { const k = cariSkenario(m.sk)!, s = new Sim(dunia(k.teater), k, benih); s.pikirNPC = pikirNPC; mulaiMisi(s, m); return s; }
const kota = (s: Sim, n: string) => s.siasat?.k(n) ?? s.D.kota.find(k => k.n === n)!;
/** satu giliran perintah: kumpulkan yang terdekat ke kotanya, atau serang kota itu dengan enam satuan terdekat */
export function perintah(s: Sim) {
  const G = s.misi!.M.tujuan, X = s.misi!.X, p = s.pemain; if (s.laga) { s.laga.pikirTahan(p); return; }
  const saya = s.U.filter(u => s.dipegang(u) && !u.op && u.keadaan !== 'laut'); if (!saya.length) return;
  const i = G.findIndex((g, i) => X.pasti[i] === undefined && (g.s.j === 'pegang' || g.s.j === 'rebut')); const jaga = G[0].s.j === 'pegang' ? G[0].s : G[Math.max(0, i)].s; if (jaga.j !== 'pegang' && jaga.j !== 'rebut') return;
  const q = kota(s, jaga.kota[0]), dekat = [...saya].sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y)), milik = s.kawan(p, s.M.milik[q.s]);
  if (!milik) { const uu = dekat.filter(u => u.org > .5).slice(0, 6); if (uu.length && s.O.filter(o => o.nat === p).length < 2) s.serang(p, [[uu[0].x, uu[0].y], [q.x, q.y]], uu.map(u => u.id)); }
  else dekat.slice(0, Math.max(3, Math.ceil(saya.length * .6))).forEach((u, n) => { const r = n < 2 ? 0 : 28, a = n * 2.4; if (!u.jaga && Math.hypot(u.x - q.x, u.y - q.y) > 45) s.pindahkan(u, q.x + r * Math.cos(a), q.y + r * Math.sin(a)); });
  s.rekrut(p, 'inf');
}
export function mainkan(m: Misi, benih: number, aktif: boolean) { const s = siapkan(m, benih); let t = .3; while (s.usai === null && s.hari < 400) { if (aktif && s.hari >= t) { t = s.hari + (s.laga ? 1 : 1.5); perintah(s); } s.langkah(.05); s.kej.length = 0; } return { ...s.misi!.X.hasil!, hilang: s.misi!.hilang(), tanggal: s.tanggal.toISOString().slice(0, 10) }; }

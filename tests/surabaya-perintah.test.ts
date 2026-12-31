/** Perintah pemain di Surabaya: panah diambil dari garisnya sendiri, malam yang selesai saat fajar, cadangan yang menunggu, kantong yang menutup, dan hitungan akhir. */
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { artikan, type P2 } from '../src/perang/goresan';
import { rakitDunia } from '../src/perang/sim/dunia';
import { pasangTeater } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim, type Korps } from '../src/perang/sim/sim';
import { TEATER_SURABAYA as T } from '../src/perang/sim/teater-surabaya';
import { isiHasil, kabarLaga, letihkah } from '../src/perang/ui/laga';

const P = fileURLToPath(new URL('../public/peta/surabaya/', import.meta.url)), J = JSON.parse(readFileSync(`${P}dunia.json`, 'utf8')), D = rakitDunia(J as never, new Uint8Array(gunzipSync(readFileSync(`${P}sel.dat`)))), A = T.laga!, ID = 1, IN = 2, g = D.gw;
const buat = (benih: number, pemain = true, id = 'sby45') => { pasangTeater('surabaya'); const s = new Sim(D, T.skenario.find(k => k.id === id)!, benih); s.pikirNPC = pikirNPC; if (pemain) { s.pemain = ID; s.N[ID].pemain = true; } return s; };
const jalan = (s: Sim, sampai: number, tiap?: () => void) => { while (s.hari < sampai && s.usai === null) { s.langkah(.05); tiap?.(); } }, kita = (s: Sim) => s.U.filter(u => u.nat === ID);
const gores = (s: Sim, i: number) => { const a = artikan(s, A.garis[i].p.map(q => [...q] as P2), { tahan: true, kelompok: null, halus: 8 }); expect(a.sebab).toBe(''); return s.serang(ID, a.p, a.unit.map(u => u.id), 'tahan')!; };
/** panah pendek dari satuan yang sedang ditekan ke satuan lawan terdekat */
const panah = (s: Sim) => { let b: { d: number; u: Korps; v: Korps } | null = null; for (const u of kita(s)) if (s.O.find(o => o.id === u.op)?.jenis === 'tahan') for (const v of s.U) if (v.nat === IN) { const d = Math.hypot(u.x - v.x, u.y - v.y); if (!b || d < b.d) b = { d, u, v }; } return [[b!.u.x, b!.u.y], [b!.v.x, b!.v.y]] as P2[]; };
afterAll(() => { pasangTeater('eropa'); });

describe('garis yang tidak berkedip', () => {
  it('tidak ada sel yang berpindah tangan lebih dari enam kali dalam dua hari', () => {
    const s = buat(1), lalu = Uint8Array.from(s.M.milik), t = new Map<number, number[]>(); let maks = 0, cepat = 0;
    jalan(s, 45, () => { const m = s.M.milik; for (let i = 0; i < D.n; i++) if (m[i] !== lalu[i]) { lalu[i] = m[i]; const l = (t.get(i) ?? []).filter(h => s.hari - h < 8); if (l.length && s.hari - l[l.length - 1] < 1) cepat++; l.push(s.hari); t.set(i, l); if (l.length > maks) maks = l.length; } }); expect(maks).toBeLessThanOrEqual(6); expect(cepat).toBeLessThan(120);
  }, 30000);
  it('satuan yang sudah sampai di garis goresannya menahan, bukan terus menyerang', () => { const s = buat(2), o = gores(s, 0); jalan(s, 3); const u = o.unit.map(i => s.uMap.get(i)!).filter(Boolean); expect(u.length).toBeGreaterThan(3); expect(u.filter(q => q.jaga && Math.hypot(q.x - q.jaga[0], q.y - q.jaga[1]) < 25 && q.keadaan === 'serang')).toHaveLength(0); });
});

describe('serangan malam', () => {
  const siap = (b: number) => { const s = buat(b); gores(s, 0); jalan(s, 2.55); expect(s.laga!.gelap).toBe(true); return s; };
  it('panah mengambil paling banyak separuh garis di dekat pangkalnya, dan mereka kembali saat fajar', () => {
    const s = siap(1), garis = s.O.find(o => o.nat === ID && o.jenis === 'tahan')!, n = garis.unit.length, p = panah(s), a = artikan(s, p, { tahan: false, kelompok: null, halus: 6 }); expect(a.sebab).toBe(''); expect(a.jenis).toBe('serang'); expect(a.unit.length).toBeGreaterThan(1); expect(a.unit.length).toBeLessThanOrEqual(5);
    for (const u of a.unit) expect(Math.hypot(u.x - p[0][0], u.y - p[0][1])).toBeLessThan(200); const dari = a.unit.filter(u => u.op === garis.id); expect(dari.length).toBeGreaterThan(0); expect(dari.length).toBeLessThanOrEqual(Math.max(1, n >> 1));
    const id = a.unit.map(u => u.id), o = s.serang(ID, a.p, id)!; expect(o.malam).toBe(true); expect(garis.unit.length).toBe(n - dari.length); s.kej.length = 0; jalan(s, 3.9); expect(s.laga!.gelap).toBe(false); expect(s.O).not.toContain(o); expect(s.kej.some(e => e.t === 'lapor' && e.teks === 'Kembali ke garis sebelum terang')).toBe(true); const pulang = dari.map(u => s.uMap.get(u.id)).filter(Boolean) as Korps[]; if (s.O.includes(garis)) for (const u of pulang) { expect(u.op === garis.id || !!u.jaga || !!u.jalur).toBe(true); expect(u.keadaan).not.toBe('serang'); }
  });
  it('bila pemain memilih meneruskannya, serangannya berlanjut di siang hari', () => { const s = siap(1), a = artikan(s, panah(s), { tahan: false, kelompok: null, halus: 6 }), o = s.serang(ID, a.p, a.unit.map(u => u.id))!; o.terus = true; jalan(s, 3.9); expect(s.laga!.gelap).toBe(false); expect(s.kej.some(e => e.t === 'lapor' && e.teks.startsWith('Kembali ke garis'))).toBe(false); });
  it('langkah lawan hanya terhenti bila pukulannya terasa, lalu kebal selama beberapa hari', () => {
    const s = siap(1), L = s.laga!, k = L.X.sektor.findIndex(z => z.op), z = L.X.sektor[k], o = s.O.find(q => q.id === z.op)!, u = kita(s).slice(0, 2); for (const [i, q] of u.entries()) { q.op = 999; q.tempur = .5; q.x = o.ux + i * 6; q.y = o.uy + 20; } s.O.push({ ...o, id: 999, nat: ID, unit: u.map(q => q.id), jenis: 'serang' }); o.lahir = s.hari - 2; const pikir = () => { s.U.forEach(q => { if (u.includes(q)) q.tempur = .5; }); (L as unknown as { pikirSerang(n: number): void }).pikirSerang(IN); };
    pikir(); expect(z.op).toBe(o.id); expect(z.kena).toBeTruthy(); pikir(); expect(z.op).toBe(o.id); for (const i of o.unit) s.uMap.get(i)!.org -= .2; pikir(); expect(z.op).not.toBe(o.id); expect(z.kebal!).toBeGreaterThan(s.hari + 5); expect(s.kej.some(e => e.t === 'lapor' && e.teks.includes('tertunda sehari'))).toBe(true);
  });
});

describe('cadangan dan kantong', () => {
  it('satuan tanpa perintah tetap di sekitar tempatnya, tidak berjalan sendiri ke garis pertama', () => { const s = buat(3); gores(s, 0); const diam = kita(s).filter(u => !u.op).map(u => [u, u.x, u.y] as const); expect(diam.length).toBeGreaterThan(5); jalan(s, 8); for (const [u, x, y] of diam) if (s.uMap.has(u.id) && s.own(x, y, ID) && !u.wakil) expect(Math.hypot(u.x - x, u.y - y), u.nama).toBeLessThan(230); });
  it('yang terputus tidak tinggal berhari-hari di pulau di tengah tanah lawan', () => {
    const s = buat(1); let n = 0, ada = 0, h = 0; jalan(s, 70, () => { if (s.hari < h) return; h = s.hari + .25; n++; const l = new Uint8Array(D.n), m = s.M.milik, U = new Set(kita(s).map(u => s.sel(u.x, u.y))); for (let i = 0; i < D.n; i++) { if (!D.walk[i] || l[i] || m[i] !== ID) continue; const q = [i]; l[i] = 1; for (let z = 0; z < q.length; z++) for (const d of [1, -1, g, -g]) { const j = q[z] + d; if (D.walk[j] && !l[j] && m[j] === ID) { l[j] = 1; q.push(j); } } if (q.length > 20 && q.length < 400 && q.some(j => U.has(j))) { ada++; break; } } }); expect(ada / n).toBeLessThan(.15);
  }, 30000);
  it('jalan keluar kota menjauhi garis depan, dan yang ditarik benar-benar sampai', () => { const s = buat(1); jalan(s, 12); const u = kita(s).filter(q => !q.op && s.laga!.gerbangDekat(q)); expect(u.length).toBeGreaterThan(3); const pilih = u.slice(0, 4); for (const q of pilih) expect(s.laga!.tarik(q)).toBe(true); for (const q of pilih) { expect(q.jalur!.length).toBeGreaterThan(0); expect(A.gerbang.some(k => k.nama === q.keluar)).toBe(true); } const id = pilih.map(q => q.id); jalan(s, 26); expect(id.filter(i => s.laga!.X.selamat.some(q => q.nama === pilih.find(z => z.id === i)!.nama)).length).toBeGreaterThanOrEqual(3); });
});

describe('akhir dan kabar', () => {
  it('sesudah garis terakhir lepas pertempuran selesai paling lama satu setengah hari kemudian, dan yang tertinggal tidak dihitung selamat', () => { const s = buat(1); jalan(s, 160); const L = s.laga!, h = L.X.hasil!, j = L.X.jatuh.Wonokromo; expect(j).toBeDefined(); expect(s.hari - j).toBeLessThanOrEqual(6.01); expect(h.satuanSelamat).toBeLessThan(5); expect(h.satuanDiKota).toBeGreaterThan(5); const I = isiHasil(s, h); expect(I.selamat + I.diKota + I.hilang).toBe(h.satuanIkut); expect(I.garis.find(q => q.nama === 'Tunjungan')!.kira).toBe(true); }, 30000);
  it('kelima garis diberitakan saat lepas, dan goresan yang lepas menunjuk garis berikutnya', () => { const s = buat(1), n: string[] = [], l: string[] = []; gores(s, 0); jalan(s, 160, () => { for (const e of s.kej) { if (e.t === 'garis' && e.jatuh) n.push(e.nama); if (e.t === 'lepas') l.push(`${e.nama}>${e.ke}`); } s.kej.length = 0; }); expect(new Set(n)).toEqual(new Set(A.garis.map(q => q.nama))); expect(l).toContain('Krembangan>Viaduk'); }, 30000);
  it('kabar tembakan tidak pernah menyebut rumah sakit atau penjara, dan tidak ada yang boleh menembaki keduanya', () => {
    const s = buat(1), rs = s.D.kota.filter(k => ['rumahsakit', 'penjara'].includes(k.jenis!)); expect(rs.length).toBeGreaterThan(2); for (let y = 50; y < 1500; y += 15) for (let x = 100; x < 1100; x += 15) { const t = kabarLaga(s, { t: 'tembak', id: 'udara', jenis: 'udara', nama: '', nat: IN, dari: [0, 0], x, y, r: 50, lama: 1 })!.teks; expect(/Rumah Sakit|Penjara|Karang Menjangan|Sekolah|Makam|Ampel/.test(t), t).toBe(false); }
    const v = s.U.find(u => u.nat === ID)!; for (const k of rs) { v.x = k.x; v.y = k.y; expect(s.laga!.tembak(IN, k.x, k.y), k.n).toBeFalsy(); }
  });
  it('perintah malam, tempat asal, dan kekebalan sektor ikut tersimpan', () => { const s = buat(1); gores(s, 0); jalan(s, 2.55); const a = artikan(s, panah(s), { tahan: false, kelompok: null, halus: 6 }), o = s.serang(ID, a.p, a.unit.map(u => u.id))!; s.laga!.X.sektor[0].kebal = 9; const b = bungkus(s), z = pulihkan(D, 'sby45', b.json, b.medan), q = z.O.find(k => k.id === o.id)!; expect(q.malam).toBe(true); expect(z.uMap.get(a.unit[0].id)!.asal).toEqual(a.unit[0].asal); expect(z.laga!.X.sektor[0].kebal).toBe(9); });
  it('letih memakai satu aturan', () => { expect(letihkah({ letih: .5, org: 1 } as Korps)).toBe(true); expect(letihkah({ letih: 0, org: .3 } as Korps)).toBe(true); expect(letihkah({ letih: .4, org: .5 } as Korps)).toBe(false); });
});

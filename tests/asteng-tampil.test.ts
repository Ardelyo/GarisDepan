/** Tampilan Asia Tenggara: tulisan, pilihan komando, kabar perang pulau, rencana staf, layar akhir peran, dan ketentuan bahwa peta lama tidak ikut memakai rupa kepulauan. */
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { daftarKomando, pimpin } from '../src/perang/sim/komando';
import { NEGARA, TEATER, idN, pasangTeater, type Skenario } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { hasilUmum, pasangPeran } from '../src/perang/sim/peran';
import { Sim } from '../src/perang/sim/sim';
import { baruMendarat, rencanaSiap } from '../src/perang/render/pulau';
import { dalamKomando, kotakKomando, satuanKomando } from '../src/perang/ui/komando';
import { isiPeran, kabarPulau, kataBahaya, pelabuhanUngsi } from '../src/perang/ui/pulau';
import { TENTANG, bingkaiNegara, kisah } from '../src/perang/ui/teater';

const muat = (t: string) => rakitDunia(JSON.parse(readFileSync(`public/peta/${t}dunia.json`, 'utf8')), new Uint8Array(gunzipSync(readFileSync(`public/peta/${t}sel.dat`))));
let D: Dunia, K: Skenario; beforeAll(() => { pasangTeater('asteng'); D = muat('asteng/'); K = TEATER.asteng!.skenario[0]; });
const perang = (kode: string, kom: string | null = null) => { pasangTeater('asteng'); const s = new Sim(D, K, 7); s.pikirNPC = pikirNPC; s.pemain = idN(kode); s.N[s.pemain].pemain = true; pimpin(s, kom); pasangPeran(s); return s; };

describe('pilih komando', () => {
  it('jumlah satuan yang tertulis sama dengan yang benar-benar dipegang sesudah mulai', () => { for (const kode of K.main) for (const k of daftarKomando(kode, 'nusantara42')) { const s = perang(kode), n = satuanKomando(s, s.pemain, k).length; expect(n, `${kode} ${k.id}`).toBeGreaterThan(0); pimpin(s, k.id); expect(s.komando!.satuan().length, `${kode} ${k.id}`).toBe(n); } });
  it('kotak kamera di dalam peta, dan tiap komando berisi sebagian kotaknya', () => { pasangTeater('asteng'); for (const kode of K.main) for (const k of daftarKomando(kode, 'nusantara42')) { const [a, b, c, d] = kotakKomando(k); expect(c - a).toBeGreaterThan(100); expect(d - b).toBeGreaterThan(100); expect(a).toBeLessThan(D.km[0]); expect(c).toBeGreaterThan(0); let ada = false; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) ada ||= dalamKomando(k, a + (c - a) * i / 10, b + (d - b) * j / 10); expect(ada, k.id).toBe(true); } });
  it('kalimat perang dan negara ada, tanpa huruf besar semua', () => { expect(TENTANG[K.id]).toMatch(/^[A-Z].{20,78}\.$/); for (const k of K.main) { expect(kisah(K.id, k), k).toBeTruthy(); expect(bingkaiNegara(K.id, k), k).toBeTruthy(); } });
});
describe('kabar dan kartu', () => {
  it('ladang jatuh gawat bagi pemiliknya, dan kabar baik bagi perebutnya', () => { const e = { t: 'ladang', nama: 'Ladang Tarakan', st: 'direbut', nat: idN('NL'), x: 0, y: 0 } as const; pasangTeater('asteng'); const a = perang('NL'), k = kabarPulau(a, { ...e, nat: idN('NL') })!; expect(k.genting).toBe(true); expect(k.teks).toContain('utuh'); const b = perang('JP'); expect(kabarPulau(b, { ...e, nat: idN('NL') })!.genting).toBe(false); expect(kabarPulau(b, { ...e, st: 'utuh', nat: idN('NL') })).toBeNull(); });
  it('bahaya laut ditulis dengan kata, makin besar makin buruk', () => { const w = [0, .1, .3, .6, .9].map(kataBahaya); expect(new Set(w).size).toBe(5); });
  it('Jawa bisa mengungsi lewat Cilacap, garnisun di pulau lain tidak ditawari', () => { const s = perang('NL', 'jawa'), u = s.komando!.satuan().find(q => { const [x, y] = [q.x, q.y]; return D.kota.some(k => k.n === 'Bandung' && Math.hypot(k.x - x, k.y - y) < 200); })!; expect(pelabuhanUngsi(s, u)[0].p.kota).toBe('Cilacap'); const t = s.U.find(q => q.nama.includes('Tarakan'))!; expect(pelabuhanUngsi(s, t).some(q => q.p.kota === 'Cilacap')).toBe(false); });
  it('rencana staf pemain menunggu perintah, dan hilang dari daftar siap sesudah dijalankan', () => { const s = perang('JP', 'hindia'), q = rencanaSiap(s); expect(q.length).toBeGreaterThan(0); expect(q.every((z, i) => !i || q[i - 1].hari <= z.hari)).toBe(true); expect(s.siasat!.jalankan(q[0].r.nama)).toBe(true); expect(rencanaSiap(s).some(z => z.r.nama === q[0].r.nama)).toBe(false); });
  it('pijakan muda bukan kepungan', () => { const s = perang('NL'); expect(baruMendarat(s, { pijak: [0, 0, s.hari - 1] })).toBe(true); expect(baruMendarat(s, { pijak: [0, 0, s.hari - 9] })).toBe(false); expect(baruMendarat(s, {})).toBe(false); });
});
describe('layar akhir peran', () => {
  it('tiap peran menghasilkan lajur di antara 0 dan 1 dan kalimat yang utuh', () => { for (const kunci of Object.keys(K.peran!)) { const [kode, kom] = kunci.split(':'), s = perang(kode, kom ?? null); for (let i = 0; i < 20; i++) s.langkah(.05); const h = hasilUmum(s)!, I = isiPeran(s, h); expect(I.judul.length, kunci).toBeGreaterThan(4); expect(I.kisah, kunci).toMatch(/\.$/); expect(I.garis.length).toBe(K.peran![kunci].tempat.length); for (const g of I.garis) { expect(g.isi).toBeGreaterThanOrEqual(0); expect(g.isi).toBeLessThanOrEqual(1); if (g.sejarah !== null) { expect(g.sejarah).toBeGreaterThan(0); expect(g.sejarah).toBeLessThanOrEqual(1); } } expect(I.selamat + I.hilang).toBe(h.satuanIkut); } });
  it('menyerah tanpa sisa tidak ditulis sebagai "sebagian"', () => { const s = perang('NL', 'jawa'), h = { ...hasilUmum(s)!, sebab: 'runtuh' as const, satuanSelamat: 0, satuanUngsi: 0, menang: false }, I = isiPeran(s, h); expect(I.judul).toBe('Tugas gagal'); expect(I.kisah).toContain('menyerah. '); expect(I.kisah).toContain('ikut menyerah'); expect(NEGARA[s.pemain].kode).toBe('NL'); });
});
describe('peta lama', () => {
  it('hanya peta kepulauan yang membawa lapis kebun dan lembar laut; daftar front dan komando juga dipakai Asia', () => { for (const t of Object.values(TEATER)) { const p = t!.id === 'asteng'; expect(!!muat(t!.folder).lapis?.kebun, t!.id).toBe(p); expect(existsSync(`public/peta/${t!.folder}laut.webp`), t!.id).toBe(p); expect(!!t!.front && !!t!.komando, t!.id).toBe(p || t!.id === 'asia'); expect(!!t!.komando && !!t!.skala?.tempo, t!.id).toBe(p); } });
});

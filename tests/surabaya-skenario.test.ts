/** Skenario Surabaya: data yang cocok dengan petanya, tulisan yang hormat, dan jalannya pertempuran terhadap sejarah. */
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { rakitDunia } from '../src/perang/sim/dunia';
import { pasangTeater, type Letak } from '../src/perang/sim/negara';
import { TEATER_SURABAYA as T } from '../src/perang/sim/teater-surabaya';
import { pikirNPC } from '../src/perang/sim/npc';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { orang, saat } from '../src/perang/sim/skala';
import { Sim } from '../src/perang/sim/sim';

const P = fileURLToPath(new URL('../public/peta/surabaya/', import.meta.url)), J = JSON.parse(readFileSync(`${P}dunia.json`, 'utf8')) as { negara: string[]; kota: { n: string; s: number }[] }, D = rakitDunia(J as never, new Uint8Array(gunzipSync(readFileSync(`${P}sel.dat`)))), A = T.laga!, ID = 1, IN = 2;
const buat = (id: string, benih: number, pemain = false) => { pasangTeater('surabaya'); const s = new Sim(D, T.skenario.find(k => k.id === id)!, benih); s.pikirNPC = pikirNPC; if (pemain) { s.pemain = ID; s.N[ID].pemain = true; } return s; };
const tuntas = (s: Sim, tiap?: () => void) => { while (s.usai === null && !s.laga!.X.hasil && s.hari < 160) { s.langkah(.05); tiap?.(); s.kej.length = 0; } return s.laga!.X.hasil!; };
/** beri kesempatan pekerja uji melapor di antara pertempuran yang panjang */
const jeda = () => new Promise(r => setTimeout(r));
/** tanggal November garis terakhir lepas; 31 = 1 Desember */
const lepas = (s: Sim) => { const h = s.laga!.X.jatuh.Wonokromo ?? s.hari; return (s.mulai.getTime() + h * s.msHari - Date.UTC(1945, 10, 1)) / 864e5 + 1; };
afterAll(() => { pasangTeater('eropa'); });

describe('data skenario Surabaya', () => {
  it('kode negara urut seperti petanya, dan hanya Republik yang bisa dimainkan', () => { expect(T.negara.map(n => n.kode)).toEqual(J.negara); for (const k of T.skenario) { expect(k.main).toEqual(['ID']); expect(k.catatan!.latar.length).toBeGreaterThan(0); expect(k.catatan!.sumber).toContain('Kirby'); } });
  it('tiap tempat ada di peta, tiap satuan bernama sendiri dan mulai di tanah pihaknya', () => {
    const tempat = new Set([...J.kota.map(k => k.n), ...A.gerbang.map(g => g.nama), ...A.pasokan!.map(g => g.nama)]); const uji = (l: Letak) => { for (const n of l.kota.split('|')) expect(tempat.has(n), `${l.nama}: ${n}`).toBe(true); expect(l.nama).toBeTruthy(); };
    for (const k of T.skenario) { const L = Object.values(k.letak!).flat(); L.forEach(uji); expect(new Set(L.map(l => l.nama)).size).toBe(L.length); const s = buat(k.id, 1); expect(s.U).toHaveLength(L.length); for (const u of s.U) { expect(s.M.milik[s.sel(u.x, u.y)], u.nama).toBe(u.nat); const l = L.find(q => q.nama === u.nama)!, c = J.kota.find(q => q.n === l.kota.split('|')[0])!; expect(Math.hypot(u.x - (c.s % D.gw + .5) * 10, u.y - (((c.s / D.gw) | 0) + .5) * 10), u.nama).toBeLessThan(140); } expect(s.U.filter(u => u.nat === ID).length).toBeGreaterThanOrEqual(12); }
    A.datang!.flatMap(q => q.satuan).forEach(uji);
  });
  it('tanggal berada di dalam pertempurannya, dan poros penyerang melewati garis terakhir', () => { for (const q of [...A.datang!, ...A.pergi!, ...A.warta!]) { expect(saat(q.tgl)).toBeGreaterThanOrEqual(saat('1945-11-10')); expect(saat(q.tgl)).toBeLessThan(saat(A.akhir)); } const y = Math.max(...A.garis[A.garis.length - 1].p.map(p => p[1])); for (const q of A.serang!.sektor) expect(q.poros[q.poros.length - 1][1]).toBeGreaterThan(y + 80); });
  it('jumlah orangnya masuk akal: sekitar 7 batalion infanteri Inggris-India dan belasan ribu pejuang', () => { const s = buat('sby45', 1), n = (id: number) => orang(s.U.filter(u => u.nat === id).reduce((a, u) => a + u.men, 0)); expect(n(IN)).toBeGreaterThan(5000); expect(n(IN)).toBeLessThan(9000); expect(n(ID)).toBeGreaterThan(9000); expect(n(ID)).toBeLessThan(20000); });
  it('tulisannya hormat dan korban ditulis sebagai rentang', () => { const t = JSON.stringify(T); for (const q of ['ekstremis', 'perusuh', 'bayaran', 'teroris', 'pemberontak ', 'penjajah kafir', '!']) expect(t.toLowerCase().includes(q), q).toBe(false); const c = T.skenario[0].catatan!.penutup.join(' '); expect(c).toContain('6.000 sampai 16.000'); expect(c).toContain('150.000 sampai 200.000'); });
});

describe('siang, malam, dan tonjolan garis', () => {
  it('menyerang siang hari lebih mahal, menyerang malam hari lebih kuat', () => {
    const s = buat('sby45', 1, true), Z = s.laga!, u = s.U.find(q => q.nat === ID)!, v = s.U.find(q => q.nat === IN)!; Z.gelap = false; expect(Z.terbuka(u)).toBe(1); u.op = v.op = 99; expect(Z.terbuka(u)).toBe(A.malam!.terbuka); expect(Z.terbuka(v)).toBe(1); expect(Z.kejut(u)).toBe(1);
    Z.gelap = true; expect(Z.terbuka(u)).toBe(1); expect(Z.kejut(u)).toBe(A.malam!.kejut); expect(Z.kejut(v)).toBe(1); u.op = v.op = 0;
  });
  it('garis pertahanan yang digores bukan serangan, dan dilepas bila sebagian besarnya sudah di tangan lawan', () => {
    const s = buat('sby45', 1, true), Z = s.laga!, G = A.garis[0], u = s.U.filter(q => q.nat === ID).slice(0, 4), o = s.serang(ID, G.p.map(q => [...q] as [number, number]), u.map(q => q.id), 'tahan')!; expect(o).toBeTruthy(); expect(u[0].op).toBe(o.id); Z.gelap = false; expect(Z.terbuka(u[0])).toBe(1); Z.gelap = true; expect(Z.kejut(u[0])).toBe(1);
    Z.harian(); expect(s.O).toContain(o); for (const c of Z.selGaris[0]) s.M.milik[c] = IN; Z.harian(); expect(s.O).not.toContain(o); expect(u[0].op).toBeFalsy();
  });
  it('goresan di atas garis bernama dikenali, goresan lain tidak', () => {
    const Z = buat('sby45', 1).laga!; for (const g of A.garis) expect(Z.garisDi(g.p.map(([x, y]) => [x, y + 15]))?.nama).toBe(g.nama); expect(Z.garisDi([[500, 1000], [900, 1000]])).toBeNull();
  });
  it('pembuka dan contoh garis pertama ada di tiap mulai, dan contohnya di tanah Republik', () => {
    for (const k of T.skenario) { expect(k.pembuka!.judul).toBeTruthy(); expect(k.pembuka!.teks.length).toBeLessThan(200); const s = buat(k.id, 1), a = k.ajar!.ID as { garis: [number, number][] }; expect(a.garis.length).toBeGreaterThan(1); for (const [x, y] of a.garis) expect(s.M.milik[s.sel(x, y)], `${k.id} ${x},${y}`).toBe(ID); }
  });
  it('pangkal tonjolan yang kosong ditahan sampai ujungnya habis, tonjolan yang berisi satuan tetap bisa dikepung', () => {
    const s = buat('sby45', 1), Z = s.laga!, g = D.gw, m = s.M.milik, x0 = 70, y0 = 100; for (const v of s.U) v.x = 1200; for (let y = y0 - 14; y < y0 + 6; y++) for (let x = x0 - 9; x < x0 + 9; x++) m[y * g + x] = y > y0 || (x === x0 && y > y0 - 9) || (Math.abs(x - x0) < 3 && y > y0 - 9 && y < y0 - 4) ? ID : IN;
    const pangkal = (y0 - 2) * g + x0; Z.langkah(.0001); expect(Z.leher(pangkal, ID, true)).toBe(.03); expect(Z.surut((y0 - 7) * g + x0)).toBeGreaterThan(0); expect(Z.leher((y0 + 3) * g + x0, ID, true)).toBe(1);
    const u = s.U.find(q => q.nat === ID)!; u.x = x0 * 10 + 5; u.y = (y0 - 7) * 10 + 5; Z.langkah(.0001); expect(Z.leher(pangkal, ID, true)).toBe(1);
  });
});

describe('jalannya pertempuran', () => {
  it('jenderal lawan jenderal: Wonokromo lepas di sekitar 28 November, dan kontak pertama segera', async () => { const w: number[] = []; for (const b of [1, 2, 3, 4, 5, 6]) { await jeda(); const s = buat('sby45', b); let k = -1; tuntas(s, () => { if (k < 0 && s.U.some(u => u.tempur > .1)) k = s.hari; }); expect(k).toBeLessThan(1); w.push(lepas(s)); } expect(w.filter(q => q >= 25 && q < 33).length).toBeGreaterThanOrEqual(4); });
  it('memimpin dengan mundur garis demi garis mengalahkan diam, dalam hari dan satuan yang selamat', async () => {
    let a = 0, b = 0, sa = 0, sb = 0; for (const k of [1, 2, 3, 4]) { await jeda(); const d = buat('sby45', k, true); sa += tuntas(d).satuanSelamat / 4; a += lepas(d) / 4; await jeda(); const r = buat('sby45', k, true); let t = 0; sb += tuntas(r, () => { if ((t -= .05) <= 0) { t = 1; r.laga!.pikirTahan(ID); } }).satuanSelamat / 4; b += lepas(r) / 4; }
    expect(b - a).toBeGreaterThan(2); expect(sb).toBeGreaterThan(sa + 5);
  });
  it('mulai dari 15 November: viaduk sudah lepas dan tidak dihitung lagi, bala bantuan yang lewat tidak datang dua kali', () => { const s = buat('sby45b', 2); expect(s.laga!.X.jatuh.Viaduk).toBe(0); const h = tuntas(s); expect(s.U.filter(u => u.nama === 'Hizbullah Jombang').length + s.laga!.X.selamat.filter(u => u.nama === 'Hizbullah Jombang').length).toBeLessThanOrEqual(1); expect(h.garis.find(g => g.nama === 'Viaduk')!.selisih).toBe(0); expect(lepas(s)).toBeGreaterThan(22); });
  it('siang dan malam ikut tersimpan lewat jamnya, dan muat simpanan meneruskan perang yang sama', () => { const s = buat('sby45', 3, true); while (s.hari < 11) s.langkah(.05); s.laga!.X.surut = { 7: 1, 9: 99 }; const b = bungkus(s), r = pulihkan(D, 'sby45', b.json, b.medan); r.pikirNPC = pikirNPC; expect(r.laga!.X.sudah).toEqual(s.laga!.X.sudah); for (let i = 0; i < 40; i++) { s.langkah(.05); r.langkah(.05); } expect(r.laga!.gelap).toBe(s.laga!.gelap); expect(r.laga!.X.surut).toHaveProperty('9'); expect(r.laga!.X.surut).not.toHaveProperty('7'); expect(r.U.length).toBe(s.U.length); });
});

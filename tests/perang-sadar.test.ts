/** Korps yang sadar keadaan: tiap niat muncul di keadaan yang tepat, dan perintah pemain tetap didahulukan. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO, idN } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { laporan } from '../src/perang/sim/sadar';
import { Sim, type Korps } from '../src/perang/sim/sim';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';

let D: Dunia;
beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
const buat = (id: string, kode: string, benih = 3) => { const s = new Sim(D, SKENARIO.find(k => k.id === id)!, benih); s.pemain = idN(kode); s.N[s.pemain].pemain = true; s.pikirNPC = () => undefined; return s; };
const maju = (s: Sim, hari: number, tiap?: () => void) => { const h = s.hari + hari; while (s.hari < h) { s.langkah(.05); tiap?.(); } };
/** kepung satu korps Soviet: tanah di sekelilingnya (jari-jari 45-95 km) jadi milik Jerman */
function kantong(s: Sim): Korps {
  const u = s.U.filter(q => q.nat === idN('SU') && q.keadaan === 'garis').sort((a, b) => b.beban - a.beban)[0], g = D.gw, c = s.sel(u.x, u.y);
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, y), j = c + y * g + x; if (d > 4.5 && d < 9.5 && D.walk[j] && s.M.milik[j] === u.nat) { s.M.milik[j] = idN('DE'); s.M.utuh[j] = 1; } }
  s.M.hitungUlang(); s.suplai(s.N[u.nat]); return u;
}

describe('korps sadar keadaan', () => {
  it('korps yang terputus menerobos ke arah kawan, dan yang disuruh bertahan tetap di tempat', () => {
    for (const jaga of [false, true]) {
      const s = buat('timur41', 'SU'); maju(s, 1); const u = kantong(s); expect(s.apakahTerkepung(u)).toBe(true); u.org = 1; if (jaga) s.pindahkan(u, u.x, u.y);
      const niat = new Set<string>(); maju(s, 1.5, () => { if (s.uMap.has(u.id) && s.apakahTerkepung(u)) niat.add(u.sadar!.niat); }); expect(niat.has('terobos')).toBe(!jaga);
    }
  });
  it('mode patuh mematikan inisiatif korps pemain, bukan korps lawan', () => {
    const s = buat('timur41', 'SU'); s.patuh = true; let lawan = 0; maju(s, 12, () => { for (const u of s.U) if (u.sadar && u.sadar.niat !== 'tahan') { if (u.nat === s.pemain) throw new Error(`${u.nama} bergerak sendiri: ${u.sadar.niat}`); lawan++; } }); expect(lawan).toBeGreaterThan(0);
  });
  it('korps dalam operasi atau penjagaan tidak meninggalkan perintahnya', () => {
    const s = new Sim(D, SKENARIO.find(k => k.id === 'timur41')!, 5); s.pikirNPC = pikirNPC; let n = 0; const telat = new Map<number, number>();
    maju(s, 20, () => { for (const u of s.U) if ((u.op || u.jaga) && u.sadar && u.sadar.niat !== 'tahan') { const t = (telat.get(u.id) ?? 0) + 1; telat.set(u.id, t); if (t > 12) n++; } else telat.delete(u.id); }); expect(n).toBe(0);
  });
  it('korps lelah digantikan tetangga yang segar, lalu pulih', () => {
    const s = new Sim(D, SKENARIO.find(k => k.id === 'timur41')!, 1); s.pikirNPC = pikirNPC; const awal = new Map<number, number>(); let n = 0, pulih = 0;
    maju(s, 40, () => { for (const u of s.U) { if (u.sadar?.niat === 'istirahat') { if (!awal.has(u.id)) { awal.set(u.id, u.org); n++; } } else if (awal.has(u.id)) { if (u.org > awal.get(u.id)! + .15) pulih++; awal.delete(u.id); } } }); expect(n).toBeGreaterThan(5); expect(pulih / n).toBeGreaterThan(.3); // sebelum korps menjaga jarak dari garis: 0-.15
  });
  it('perang yang disimpan berlanjut sama, dan simpanan lama tanpa penilaian tetap terbuka', () => {
    const s = buat('timur41', 'DE'); s.patuh = true; maju(s, 8); const b = bungkus(s), t = pulihkan(D, 'timur41', b.json, b.medan); expect(t.patuh).toBe(true); expect(t.U.map(u => u.sadar?.niat)).toEqual(s.U.map(u => u.sadar?.niat));
    const lama = JSON.parse(b.json); delete lama.patuh; for (const u of lama.U) delete u.sadar; const v = pulihkan(D, 'timur41', JSON.stringify(lama), b.medan); maju(v, 2); expect(v.patuh).toBe(false); expect(v.U.every(u => u.sadar)).toBe(true);
  });
  it('setiap niat punya laporan dan tidak ada angka rusak', () => {
    const s = new Sim(D, SKENARIO.find(k => k.id === 'timur41')!, 2); s.pikirNPC = pikirNPC; maju(s, 15, () => { for (const u of s.U) { const t = laporan(s, u); expect(/NaN|undefined|Infinity/.test(t)).toBe(false); if (u.sadar && u.sadar.niat !== 'tahan') expect(t.length).toBeGreaterThan(10); } });
  });
  it('tidak ada yang lari dari koridor suplai yang lapang, dan laporannya tidak menyebut angka palsu', () => {
    const s = new Sim(D, SKENARIO.find(k => k.id === 'eropa39')!, 2); s.pikirNPC = pikirNPC; const dulu = new Map<number, string>(), lapang: number[] = [], bohong: string[] = [];
    maju(s, 12, () => { for (const u of s.U) { const z = u.sadar; if (!z) continue; if (z.niat === 'lolos' && dulu.get(u.id) !== 'lolos' && z.leher >= 75) lapang.push(u.id); dulu.set(u.id, z.niat); const l = laporan(s, u); if (/ 0 km|\d{3,} km/.test(l) && z.leher >= 200 || / 0 km/.test(l) || /Lawan 0/.test(l)) bohong.push(l); } });
    expect(lapang).toEqual([]); expect(bohong).toEqual([]);
  });
  it('mundur lentur hanya ke medan yang benar-benar lebih baik', () => {
    const s = new Sim(D, SKENARIO.find(k => k.id === 'timur41')!, 1); s.pikirNPC = pikirNPC; const dulu = new Map<number, string>(); let n = 0, buruk = 0;
    maju(s, 20, () => { for (const u of s.U) { const z = u.sadar; if (!z) continue; if (z.niat === 'lentur' && dulu.get(u.id) !== 'lentur') { n++; if (D.tahan[s.sel(z.x, z.y)] <= D.tahan[s.sel(u.x, u.y)]) buruk++; } dulu.set(u.id, z.niat); } });
    expect(n).toBeGreaterThan(5); expect(buruk).toBe(0);
  });
  it('perintah baru langsung menghapus niat lama, juga saat dijeda', () => {
    const s = buat('timur41', 'DE'); maju(s, 1); const u = s.U.filter(q => q.nat === s.pemain && q.keadaan === 'garis'); const isi = (k: Korps) => { k.sadar!.niat = 'istirahat'; k.sadar!.nanti = s.hari + .5; };
    isi(u[0]); s.pindahkan(u[0], u[0].x, u[0].y); expect(u[0].sadar!.niat).toBe('tahan'); isi(u[1]); s.serang(s.pemain, [[u[1].x, u[1].y], [u[1].x + 80, u[1].y]], [u[1].id]); expect(u[1].sadar!.niat).toBe('tahan'); isi(u[2]); s.patuh = true; expect(u[2].sadar!.niat).toBe('tahan');
  });
});

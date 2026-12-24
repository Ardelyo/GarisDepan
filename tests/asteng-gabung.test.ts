/** Yang baru muncul sesudah mesin, naskah, dan layar Asia Tenggara digabung: komando per skenario, waktu yang menunggu pemain, dan penilaian ladang. */
import { describe, expect, it } from 'vitest';
import { daftarKomando, pimpin } from '../src/perang/sim/komando';
import { idN, TEATER } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { pasangPeran } from '../src/perang/sim/peran';
import { Sim } from '../src/perang/sim/sim';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Tempo } from '../src/perang/sim/tempo';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rakitDunia } from '../src/perang/sim/dunia';

const muat = (t: string) => rakitDunia(JSON.parse(readFileSync(`public/peta/${t}dunia.json`, 'utf8')), new Uint8Array(gunzipSync(readFileSync(`public/peta/${t}sel.dat`))));

const N = TEATER.asteng!, A = TEATER.asia!, D = muat('asteng/'), DA = muat('asia/');
function perang(kode: string, kom: string | null, sk = N.skenario[0], d = D) { const s = new Sim(d, sk, 5); s.pikirNPC = pikirNPC; s.pemain = idN(kode); s.N[s.pemain].pemain = true; pimpin(s, kom); pasangPeran(s); return s; }

describe('komando', () => {
  it('Asia: hanya perang 1941 yang dibagi, dan tiap bagian berisi pasukan', () => {
    const p41 = A.skenario.find(q => q.id === 'pasifik41')!; for (const q of A.skenario) if (q !== p41) expect(daftarKomando('JP', q.id), q.id).toHaveLength(0);
    for (const kode of ['JP', 'UK']) { new Sim(DA, p41, 1); for (const k of daftarKomando(kode, 'pasifik41')) { const s = perang(kode, k.id, p41, DA); expect(s.komando!.satuan().length, k.id).toBeGreaterThan(3); expect(s.U.some(u => u.nat === s.pemain && u.jenderal), k.id).toBe(true); for (let i = 0; i < 60; i++) s.langkah(.05); for (const o of s.O) if (o.nat === s.pemain) expect(new Set(o.unit.map(i => !!s.uMap.get(i)?.jenderal)).size, o.nama).toBeLessThanOrEqual(1); } }
  });
  it('tombol tambah tidak meminjam satuan jenderal', () => {
    const s = perang('JP', 'malaya'), u = s.komando!.satuan().find(q => !q.op)!, o = s.serang(s.pemain, [[u.x, u.y], [u.x + 40, u.y + 40]], [u.id], 'tahan')!; for (const q of s.U) if (q.nat === s.pemain && q !== u) q.jenderal = true;
    expect(s.tambahUnit(o, 1)).toBeFalsy(); expect(o.unit).toEqual([u.id]);
  });
  it('latihan tiap negara dan tiap komando menunjuk tempat yang ada', () => {
    const a = N.skenario[0].ajar!, kota = new Set(D.kota.map(k => k.n)); for (const [k, v] of Object.entries(a)) { const [kode, kom] = k.split(':'); expect(N.negara.some(n => n?.kode === kode), k).toBe(true); if (kom) expect(N.komando![kode].some(q => q.id === kom), k).toBe(true); if ('ke' in v) expect(kota.has(v.ke), v.ke).toBe(true); else if ('tunjuk' in v) expect(v.teks.length).toBeGreaterThan(20); else expect(v.garis.length).toBeGreaterThan(1); }
    for (const kode of N.skenario[0].main) for (const k of N.komando![kode] ?? []) expect(a[`${kode}:${k.id}`], `${kode}:${k.id}`).toBeTruthy();
  });
});
describe('Tunggu', () => {
  it('tidak melompati hari selama jari atau kartu pemain masih bekerja', () => {
    const s = perang('NL', 'sumatra'), t = new Tempo(); t.nyalakan(s); expect(t.cepat).toBe(true); const h0 = s.hari; for (let i = 0; i < 60; i++) { t.tahan(); t.maju(s, 1 / 30, .07, 3); } expect(s.hari - h0).toBeLessThan(.2);
    for (let i = 0; i < 90 && !t.cepat; i++) t.maju(s, 1 / 30, .07, 3); expect(t.cepat).toBe(true);
  });
});
describe('peran', () => {
  it('ladang yang dirusak sendiri lebih berharga daripada yang direbut utuh', () => {
    const nilai = (st: 'rusak' | 'direbut') => { const s = perang('NL', 'sumatra'); for (const q of s.pulau!.daftarLadang()) s.pulau!.X.ladang[q.l.nama] = { st, hari: 1 }; return s.peran!.hitung('runtuh')!.nilai; };
    expect(nilai('rusak') - nilai('direbut')).toBeGreaterThan(15);
  });
  it('komando ikut tersimpan dan dibuka lagi', () => { const s = perang('NL', 'jawa'); for (let i = 0; i < 10; i++) s.langkah(.05); const b = bungkus(s), r = pulihkan(D, s.sk.id, b.json, b.medan); expect(r.komando?.X.id).toBe('jawa'); expect(r.U.filter(u => r.dipegang(u)).length).toBe(s.U.filter(u => s.dipegang(u)).length); });
});

/** Komando, perang pulau, daftar front, tempo tunggu, dan tujuan peran, diuji di dunia buatan yang kecil. */
import { beforeEach, describe, expect, it } from 'vitest';
import { PantauFront } from '../src/perang/sim/front';
import { pimpin } from '../src/perang/sim/komando';
import { SKENARIO, TEATER, type Khusus, type Skenario, type Teater } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { hasilUmum } from '../src/perang/sim/peran';
import type { AturanPulau } from '../src/perang/sim/pulau';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim, type Kejadian, type Korps } from '../src/perang/sim/sim';
import { Tempo } from '../src/perang/sim/tempo';
import { GW, duniaKecil, lurus, teaterKecil } from './bantu-dunia';

const AA = 1, BB = 2, CC = 3;
/** bujur-lintang dari satuan peta, kebalikan `lurus` */
const ll = (x: number, y: number): [number, number] => [(x - 700) / 40, (900 - y) / 20];
const kotak = (x0: number, y0: number, x1: number, y1: number) => [ll(x0, y0), ll(x1, y0), ll(x1, y1), ll(x0, y1)];
const buat = (k: Partial<Khusus> = {}, sk: Partial<Skenario> = {}, t: Partial<Teater> = {}, pemain = -1, benih = 3) => { delete TEATER.asia; const i = SKENARIO.findIndex(q => q.id === 'uji'); if (i >= 0) SKENARIO.splice(i, 1); const T = teaterKecil(k, sk, t), s = new Sim(duniaKecil(), T.skenario[0], benih); if (pemain >= 0) { s.pemain = pemain; s.N[pemain].pemain = true; } return s; };
const maju = (s: Sim, hari: number, npc = false) => { if (npc) s.pikirNPC = pikirNPC; const h = s.hari + hari; while (s.hari < h - 1e-6 && s.usai === null) s.langkah(.05); };
const duduki = (s: Sim, x0: number, y0: number, x1: number, y1: number, ke: number, lalu = 40) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * GW + x; if (s.D.walk[i]) s.M.pindah(i, ke, s.hari - lalu, 1); } };
/** letakkan satuan di satu titik sebelum perang berjalan */
const taruh = (u: Korps, x: number, y: number) => { u.x = u.tx = x; u.y = u.ty = y; u.rumah = undefined; };
const jejak = (s: Sim) => s.U.map(u => [u.id, u.x.toFixed(3), u.y.toFixed(3), u.men.toFixed(1), u.org.toFixed(4), !!u.jenderal, u.op].join()).join('|') + s.N.map(n => n.orang.toFixed(1)).join();
const ada = <T extends Kejadian['t']>(s: Sim, t: T) => s.kej.filter(e => e.t === t) as Extract<Kejadian, { t: T }>[];
beforeEach(() => { delete TEATER.asia; });

describe('skala pulau', () => {
  /** satuan peta yang ditempuh kapal dalam satu hari penuh di laut */
  const lari = (skala?: object) => { const s = buat({ armada: { BB: [['1937-01-01', 9]], AA: [['1937-01-01', 0]] } }, { letak: { BB: [{ kota: 'Pelabuhan B', inf: 1 }], CC: [] }, blok: { poros: ['BB', 'CC'], sekutu: ['AA'], komintern: [] } }, skala ? { skala } as Partial<Teater> : {}); const u = s.U.find(q => q.nat === BB)!, k = s.D.kota.find(q => q.n === 'Pulau')!; s.pindahkan(u, k.x, k.y); let d = 0, t = 0; while (s.hari < 12 && u.x < 1150) { const x = u.x, y = u.y; s.langkah(.05); if (s.berlayar(u) && !s.D.walk[s.sel(x, y)] && u.jalur) { d += Math.hypot(u.x - x, u.y - y); t += .05; } } expect(u.x).toBeGreaterThan(1100); return d / t; };
  it('kapal menempuh sekitar 400 km sehari pada 500 m per satuan, dan bawaan tetap 230 satuan', () => { const km = lari({ m: 500, jam: 24, orang: .1, satuan: 'brigade', lapis: '', bawah: '', tanda: 'X', kapal: 3.5 }) * .5; expect(km).toBeGreaterThan(330); expect(km).toBeLessThan(430); expect(lari()).toBeLessThan(235); });
});

const SELATAN = [{ id: 'selatan', nama: 'Selatan', wilayah: [kotak(0, 460, 500, 900)] }];
const perang = (benih = 3) => { const s = buat({}, { letak: { AA: [{ kota: 'Ibu A', inf: 3 }, { kota: 'A tiga', inf: 2 }, { kota: 'A dua', inf: 3 }], BB: [{ kota: 'Ibu B', inf: 4 }, { kota: 'B dua', inf: 4 }] } } as Partial<Skenario>, { komando: { AA: SELATAN }, agresif: { AA: 1.3, BB: 1 }, operasi: { AA: 4, BB: 4 } }, AA, benih); s.U.filter(u => u.nat === AA).slice(-3).forEach((u, i) => taruh(u, 260 + i * 60, 600)); return s; };
describe('komando', () => {
  it('satuan di wilayahnya dipegang pemain, sisanya dipegang jenderal', () => {
    const s = perang(), K = pimpin(s, 'selatan')!; expect(K.satuan().length).toBe(3); expect(s.U.filter(u => u.nat === AA && u.jenderal).length).toBe(5); expect(K.satuan().every(u => K.di(u.x, u.y))).toBe(true); expect(s.U.filter(u => u.nat === BB).every(u => !u.jenderal)).toBe(true);
  });
  it('jenderal menyerang di luar komando, tidak pernah memakai satuan pemain atau menyeberangi wilayahnya', () => {
    let op = 0; for (const b of [1, 2, 3]) { const s = perang(b), K = pimpin(s, 'selatan')!; s.pikirNPC = pikirNPC; const punya = new Set(K.satuan().map(u => u.id));
      while (s.usai === null && s.hari < 40) { s.langkah(.05); for (const o of s.O) if (o.nat === AA) { op++; expect(o.wakil).toBe(true); expect(o.unit.some(i => punya.has(i))).toBe(false); expect(K.bentrok(o.p)).toBe(false); } for (const u of s.U) if (punya.has(u.id)) { expect(u.jenderal).toBeUndefined(); expect(u.op).toBe(0); } } expect(K.rancangan().length).toBeLessThanOrEqual(5); }
    expect(op).toBeGreaterThan(0);
  });
  it('satuan bisa diambil dan diserahkan kapan saja, juga di tengah operasi jenderal', () => {
    const s = perang(1), K = pimpin(s, 'selatan')!; s.pikirNPC = pikirNPC; while (s.usai === null && s.hari < 40 && !s.O.some(o => o.nat === AA && o.unit.length > 1)) s.langkah(.05); const o = s.O.find(q => q.nat === AA)!, u = s.uMap.get(o.unit[0])!;
    K.ambil([u.id]); expect(u.jenderal).toBeUndefined(); expect(u.op).toBe(0); expect(o.unit).not.toContain(u.id); expect(s.dipegang(u)).toBe(true); maju(s, 6); expect(u.jenderal).toBeUndefined(); K.serahkan([u.id]); expect(u.jenderal).toBe(true); K.serahkan([s.U.find(q => q.nat === BB)!.id]); expect(s.U.find(q => q.nat === BB)!.jenderal).toBeUndefined();
  });
  it('tersimpan, dan perang yang dipulihkan berjalan sama', () => {
    const s = perang(2); pimpin(s, 'selatan'); maju(s, 15, true); const b = bungkus(s), t = pulihkan(s.D, 'uji', b.json, b.medan); t.pikirNPC = pikirNPC; expect(t.komando!.X).toEqual(s.komando!.X); expect(jejak(t)).toBe(jejak(s)); const b2 = bungkus(s), t2 = pulihkan(s.D, 'uji', b2.json, b2.medan); t2.pikirNPC = pikirNPC; maju(t, 8, true); maju(t2, 8, true); expect(jejak(t2)).toBe(jejak(t));
  });
  it('melepas komando mengembalikan semua satuan dan kasnya', () => { const s = perang(), n = s.N[AA], a = n.orang; pimpin(s, 'selatan'); expect(n.orang).toBeLessThan(a); pimpin(s, null); expect(n.orang).toBeCloseTo(a, 3); expect(s.U.some(u => u.jenderal)).toBe(false); expect(s.komando).toBeNull(); });
});

const P = (p: AturanPulau, sk: Partial<Skenario> = {}, pemain = -1, t: Partial<Teater> = {}, k: Partial<Khusus> = {}) => buat({ pulau: p, ...k }, sk, t, pemain);
describe('perang pulau', () => {
  const udara = { lapangan: [{ nama: 'A', kota: 'A dua' }, { nama: 'B', kota: 'B dua' }, { nama: 'Tengah', kota: 'Ibu A', besar: 2 }], kekuatan: { AA: [['1937-01-01', 2]] as [string, number][], BB: [['1937-01-01', 3]] as [string, number][] }, jangkau: 520 };
  it('lapangan yang direbut menggeser keunggulan udara sesudah siap dipakai', () => {
    const s = P({ udara }, { letak: { AA: [], BB: [], CC: [] } }), a = s.pulau!; expect(a.unggul(AA, 440, 450)).toBeGreaterThan(0); expect(a.unggul(BB, 440, 450)).toBeCloseTo(-a.unggul(AA, 440, 450), 5); const awal = a.unggul(BB, 300, 450);
    duduki(s, 40, 40, 50, 50, BB, 0); maju(s, 1.2); const segera = a.unggul(BB, 300, 450); maju(s, 6); expect(a.unggul(BB, 300, 450)).toBeGreaterThan(segera + .1); expect(a.unggul(BB, 300, 450)).toBeGreaterThan(awal); expect(a.kaliSerang(BB, 440, 450)).toBeGreaterThan(1);
  });
  it('laut di bawah pesawat lawan lebih berbahaya', () => { const s = P({ udara }, { letak: { AA: [], BB: [], CC: [] } }, -1, { armada: { AA: 3, BB: 3, CC: 1, DD: 0 } }); expect(s.pulau!.bahayaLaut(AA, 700, 200)).toBeGreaterThan(s.pulau!.bahayaLaut(AA, 200, 400)); });
  const ungsi: AturanPulau = { ungsi: { pelabuhan: [{ kota: 'Pelabuhan B', pihak: 'BB', keluar: ll(1300, 800), ke: 'Seberang' }] } };
  it('satuan yang diungsikan berjalan ke pelabuhan, berlayar, dan tercatat selamat satu demi satu', () => {
    const s = P(ungsi, { letak: { BB: [{ kota: 'Pelabuhan B', inf: 2 }], AA: [], CC: [] } }, BB), U = [...s.U]; expect(U.length).toBe(2); for (const u of U) expect(s.pulau!.ungsikan(u)).toBe(true); maju(s, 12);
    expect(s.U.length).toBe(0); expect(s.pulau!.X.selamat.map(q => q.nama).sort()).toEqual(U.map(u => u.nama).sort()); expect(s.N[BB].tertawan).toBe(0); const e = ada(s, 'berangkat'); expect(e.length).toBe(2); expect(ada(s, 'keluar').length).toBe(2);
  });
  it('perintah lain membatalkan pengungsian, dan pelabuhan yang jatuh menutupnya', () => {
    const s = P(ungsi, { letak: { BB: [{ kota: 'Ibu B', inf: 1 }], AA: [], CC: [] } }, BB), u = s.U[0]; s.pulau!.ungsikan(u); maju(s, .5); s.pindahkan(u, 700, 200); expect(u.keluar).toBeUndefined(); maju(s, 8); expect(s.U).toContain(u); expect(s.pulau!.X.selamat.length).toBe(0);
    duduki(s, 92, 55, 100, 65, AA); expect(s.pulau!.ungsikan(u)).toBe(false);
  });
  const ladang: AturanPulau = { ladang: [{ nama: 'Ladang', kota: 'A tiga', pihak: 'AA', lama: 2 }] };
  it('ladang minyak dirusak atas perintah, atau hanya sebagian bila keburu direbut', () => {
    const s = P(ladang, { letak: { AA: [], BB: [], CC: [] } }, AA); expect(s.pulau!.hancurkan('Ladang')).toBe(true); maju(s, 3.2); expect(s.pulau!.X.ladang.Ladang.st).toBe('rusak'); expect(s.pulau!.hancurkan('Ladang')).toBe(false); expect(ada(s, 'ladang').length).toBe(1);
    const t = P(ladang, { letak: { AA: [], BB: [], CC: [] } }, AA); t.pulau!.hancurkan('Ladang'); maju(t, .5); duduki(t, 5, 15, 12, 25, BB, 0); maju(t, 1.2); expect(t.pulau!.X.ladang.Ladang.st).toBe('sebagian');
    const v = P(ladang, { letak: { AA: [], BB: [], CC: [] } }, AA); duduki(v, 5, 15, 12, 25, BB, 0); maju(v, 1.2); expect(v.pulau!.X.ladang.Ladang.st).toBe('direbut');
  });
  it('garnisun kecil tanpa kota menyerah dengan kabar, bukan lenyap', () => {
    const s = P({ garnisun: { maks: 24000, hari: 2 } }, { perang: [['BB', 'CC']], letak: { CC: [{ kota: 'Pulau', inf: 1, skala: .3 }], BB: [{ kota: 'Pelabuhan B', inf: 2 }], AA: [] } }), u = s.U.find(q => q.nat === CC)!; expect(u.men0).toBeLessThan(24000); duduki(s, 116, 38, 126, 50, BB, 0); s.U.filter(q => q.nat === BB).forEach((q, i) => taruh(q, 1190 + i * 30, 460)); const men = u.men; maju(s, 6);
    expect(s.uMap.has(u.id)).toBe(false); const e = ada(s, 'garnisun'); expect(e.length).toBe(1); expect(e[0].cara).toBe('menyerah'); expect(s.N[CC].tertawan).toBeGreaterThan(men * .5);
  });
  const LAUT: Partial<Skenario> = { perang: [['BB', 'CC']], blok: { poros: ['BB'], sekutu: ['AA', 'CC'], komintern: [] } }, KUASA = { armada: { BB: [['1937-01-01', 9]], AA: [['1937-01-01', 0]], CC: [['1937-01-01', 0]] } as Record<string, [string, number][]> };
  const serbu = (jaga: number, A: AturanPulau, tank = 0) => { const s = P(A, { ...LAUT, letak: { CC: jaga ? [{ kota: 'Pulau', inf: jaga }] : [], BB: [{ kota: 'Pelabuhan B', inf: 1, arm: tank, skala: jaga ? .4 : 1 }], AA: [] } }, BB, {}, KUASA), k = s.D.kota.find(q => q.n === 'Pulau')!, U = s.U.filter(u => u.nat === BB); const o = s.siasat!.daratkan(U.map(u => u.id), k.x, k.y); expect(o?.jenis).toBe('darat'); return { s, U, k }; };
  it('pemain mendaratkan satuannya dengan konvoi dan pijakannya melebar sendiri', () => {
    const { s, U, k } = serbu(0, { pijakan: 6 }); while (s.hari < 12 && !ada(s, 'mendarat').length) s.langkah(.05); expect(ada(s, 'mendarat').length).toBe(1); maju(s, 8); expect(s.uMap.has(U[0].id)).toBe(true); expect(s.M.milik[k.s]).toBe(BB); let n = 0; for (let y = 38; y < 50; y++) for (let x = 116; x < 126; x++) if (s.M.milik[y * GW + x] === BB) n++; expect(n).toBeGreaterThan(60);
  });
  it('pendaratan ke pantai yang dijaga kuat digagalkan dan konvoinya pulang, bukan lenyap', () => {
    const { s, U } = serbu(4, { darat: { pulang: true, gagal: 1 } }); while (s.hari < 12 && !ada(s, 'gagalDarat').length) s.langkah(.05); expect(ada(s, 'gagalDarat').length).toBeGreaterThan(0); expect(s.uMap.has(U[0].id)).toBe(true); expect(U[0].men).toBeLessThan(U[0].men0); maju(s, 8); const u = s.uMap.get(U[0].id)!; expect(u).toBeDefined(); expect(s.D.walk[s.sel(u.x, u.y)]).toBe(1); expect(s.kawan(BB, s.milikDi(u.x, u.y))).toBe(true);
  });
  it('kota yang terkurung di pulau kehabisan pasokan sesudah beberapa hari', () => {
    const kasus = (kepung?: AturanPulau['kepung']) => { const s = P({ kepung }, { ...LAUT, letak: { CC: [{ kota: 'Pulau', inf: 1 }], BB: [{ kota: 'Pelabuhan B', inf: 1 }], AA: [] } }, -1, {}, KUASA), b = s.U.find(u => u.nat === BB)!; duduki(s, 120, 38, 126, 50, BB); taruh(b, 1250, 440); s.pikirNPC = () => {}; maju(s, 9); return s.pulau!.paceklik('Pulau'); };
    expect(kasus()).toBe(0); expect(kasus({ hari: 2, naik: 4 })).toBeGreaterThan(8);
  });
  it('gugus kapal hanya berbahaya di lautnya dan selama tanggalnya', () => {
    const s = P({ patroli: [{ nat: 'BB', di: ll(1100, 700), r: 300, kuat: 20, sejak: '1937-07-10', sampai: '1937-07-14' }] }, { letak: { AA: [], BB: [], CC: [] } }, -1, { armada: { AA: 5, BB: 1, CC: 1, DD: 0 } }), b = () => s.pulau!.bahayaLaut(AA, 1100, 700); expect(b()).toBe(0); maju(s, 4); expect(b()).toBeGreaterThan(1); expect(s.pulau!.bahayaLaut(AA, 1100, 200)).toBe(0); maju(s, 5); expect(b()).toBe(0);
  });
  it('keadaan pulau ikut tersimpan', () => { const s = P({ ...ungsi, ...ladang }, { letak: { BB: [{ kota: 'Pelabuhan B', inf: 2 }], AA: [], CC: [] } }, BB); for (const u of s.U) s.pulau!.ungsikan(u); maju(s, 1.6); const b = bungkus(s), t = pulihkan(s.D, 'uji', b.json, b.medan); expect(t.pulau!.X).toEqual(s.pulau!.X); maju(t, 10); expect(t.pulau!.X.selamat.length).toBe(2); });
});

describe('daftar front', () => {
  it('paling banyak empat baris, bernama, tidak berkedip, dan komando pemain lebih dulu', () => {
    for (const b of [1, 2]) { const s = perang(b); pimpin(s, 'selatan'); s.pikirNPC = pikirNPC; const f = new PantauFront(), arah = new Map<string, [number, number]>(); let ada = 0, kedip = 0;
      while (s.usai === null && s.hari < 45) { s.langkah(.05); const L = f.segar(s); ada = Math.max(ada, L.length); expect(L.length).toBeLessThanOrEqual(4); expect(new Set(L.map(q => q.nama)).size).toBe(L.length); expect(L.every(q => q.nama && isFinite(q.x))).toBe(true);
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i].id < L[j].id, k = p ? `${L[i].id}-${L[j].id}` : `${L[j].id}-${L[i].id}`, z = arah.get(k), d = p ? 1 : -1; if (z && z[0] !== d) { if (s.hari - z[1] < .9) kedip++; arah.set(k, [d, s.hari]); } else if (!z) arah.set(k, [d, -9]); } }
      expect(ada).toBeGreaterThan(0); expect(kedip).toBe(0); }
  });
  it('kepungan muncul sebagai baris genting', () => {
    const s = buat({}, { letak: { AA: [{ kota: 'A dua', inf: 2 }, { kota: 'Ibu A', inf: 3 }], BB: [{ kota: 'Ibu B', inf: 4 }], CC: [] } }, {}, AA), U = s.U.filter(q => q.nat === AA); taruh(U[0], 240, 640); taruh(U[1], 260, 650); s.U.filter(q => q.nat === BB).forEach((q, i) => taruh(q, i < 2 ? 340 : 160, 600 + i % 2 * 60)); duduki(s, 14, 52, 38, 78, BB); duduki(s, 18, 58, 32, 70, AA);
    const f = new PantauFront(); let ok = false; while (s.usai === null && s.hari < 6) { s.langkah(.05); if (f.segar(s).some(q => q.keadaan === 'terkepung' && q.genting === 3)) ok = true; } expect(ok).toBe(true);
  });
});

describe('tempo tunggu', () => {
  it('cepat selama sepi, dan berhenti cepat pada langkah yang sama saat pertempuran pecah di komando', () => {
    const s = perang(1); s.pikirNPC = pikirNPC; pimpin(s, 'selatan'); const t = new Tempo(); t.nyalakan(s); let n = 0, h0 = s.hari; while (s.usai === null && s.hari < 60 && !t.henti) { const c = t.cepat, e = t.maju(s, .1, .24, 2.4); expect(s.hari - h0).toBeLessThan(.241); if (e) { expect(c).toBe(true); expect(s.hari - h0).toBeLessThan(.241); } h0 = s.hari; n++; }
    expect(t.henti).not.toBeNull(); expect(t.cepat).toBe(false); const h = s.hari; t.maju(s, .1, .24, 2.4); expect(s.hari - h).toBeCloseTo(.024, 5);
  });
  it('kejadian di luar komando tidak menghentikannya', () => { const s = perang(1); pimpin(s, 'selatan'); maju(s, .1); const t = new Tempo(); t.nyalakan(s); expect(t.periksa(s, [{ t: 'mendarat', x: 80, y: 100, nat: BB } as Kejadian])).toBeNull(); expect(t.periksa(s, [{ t: 'mendarat', x: 80, y: 800, nat: BB } as Kejadian])?.sebab).toBe('mendarat'); });
  it('satuan yang tiba dari laut dilaporkan', () => { const s = P({}, { letak: { BB: [{ kota: 'Pelabuhan B', inf: 1 }], AA: [], CC: [] }, blok: { poros: ['BB', 'CC'], sekutu: ['AA'], komintern: [] } }, BB, {}, { armada: { BB: [['1937-01-01', 9]] } }), k = s.D.kota.find(q => q.n === 'Pulau')!, t = new Tempo(); t.nyalakan(s); s.pindahkan(s.U[0], k.x, k.y); while (s.usai === null && s.hari < 12 && !t.henti) t.maju(s, .1, .24, 2.4); expect(t.henti?.sebab).toBe('datang'); });
});

describe('tujuan menurut peran', () => {
  const peran = { AA: { teks: 'Bertahan sampai 20 Juli.', akhir: '1937-07-20', tempat: [{ nama: 'Kota dua', kota: 'A dua', sejarah: '1937-07-12' }, { nama: 'Ibu kota', kota: 'Ibu A', sejarah: '1937-07-15' }], babak: [{ sampai: '1937-07-12', teks: 'Tahan garis.' }, { sampai: '1937-07-20', teks: 'Tahan ibu kota.' }] }, BB: { teks: 'Rebut ibu kota.', akhir: '1937-07-27', menyerang: true, tempat: [{ nama: 'Ibu kota', kota: 'Ibu A', sejarah: '1937-07-17' }] } };
  const L = { AA: [{ kota: 'A tiga', inf: 2 }], BB: [{ kota: 'B dua', inf: 1 }], CC: [] };
  it('bertahan lebih lama daripada sejarah menaikkan nilai dan perangnya berakhir pada tanggalnya', () => {
    const s = P({}, { peran, letak: L } as Partial<Skenario>, AA); maju(s, 1.2); expect(s.peran!.babak()!.teks).toBe('Tahan garis.'); maju(s, 7); expect(s.peran!.babak()!.teks).toBe('Tahan ibu kota.'); expect(s.usai).toBeNull(); maju(s, 7); const h = hasilUmum(s)!; expect(h.sebab).toBe('tanggal'); expect(h.menang).toBe(true); expect(s.usai).toBe(true); expect(h.garis.map(g => g.jatuh)).toEqual([null, null]); expect(h.garis[0].selisih).toBeGreaterThan(5); expect(h.satuanSelamat).toBe(2); expect(ada(s, 'akhir').length).toBe(1);
  });
  it('kehilangan kota lebih cepat daripada sejarah menurunkan nilai', () => { const s = P({}, { peran, letak: L } as Partial<Skenario>, AA); maju(s, 1.2); duduki(s, 16, 30, 50, 60, BB, 0); maju(s, 13.5); const h = hasilUmum(s)!; expect(h.garis.every(g => g.jatuh !== null)).toBe(true); expect(h.garis[0].selisih).toBeLessThan(0); expect(h.banding).toBe('lebih singkat'); });
  it('peran penyerang selesai begitu tempatnya dikuasai, lebih cepat lebih baik', () => { const s = P({}, { peran, letak: L } as Partial<Skenario>, BB); maju(s, 1.2); duduki(s, 40, 40, 50, 50, BB, 0); maju(s, 1.2); const h = s.peran!.X.hasil!; expect(h.sebab).toBe('kuasai'); expect(h.garis[0].selisih).toBeGreaterThan(5); expect(h.menang).toBe(true); expect(h.banding).toBe('lebih singkat'); });
  it('ikut tersimpan', () => { const s = P({}, { peran, letak: L } as Partial<Skenario>, AA); maju(s, 1.2); duduki(s, 16, 30, 30, 60, BB, 0); maju(s, 2); const b = bungkus(s), t = pulihkan(s.D, 'uji', b.json, b.medan); expect(t.peran!.X).toEqual(s.peran!.X); });
  it('perang tanpa peran memakai syarat menang yang lama', () => { const s = buat({}, {}, {}, AA); maju(s, 2); expect(s.peran).toBeNull(); expect(s.pulau).toBeNull(); expect(s.komando).toBeNull(); expect(hasilUmum(s)).toBeNull(); });
});
void lurus;

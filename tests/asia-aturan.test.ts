/** Aturan khusus teater, diuji di dunia buatan yang kecil: tidak butuh peta Asia. */
import { beforeEach, describe, expect, it } from 'vitest';
import { pikirNPC } from '../src/perang/sim/npc';
import { Cuaca, balikProyeksi, dalamPoligon } from '../src/perang/sim/cuaca';
import { cariKota, jauhDariJalur } from '../src/perang/sim/khusus';
import { TEATER, type AturanCuaca, type Khusus, type Logistik, type Skenario, type Teater } from '../src/perang/sim/negara';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim } from '../src/perang/sim/sim';
import { TEATER_ASIA, proyeksiAsia } from '../src/perang/sim/teater-asia';
import { GW, duniaKecil, lurus, teaterKecil } from './bantu-dunia';
import { SKENARIO } from '../src/perang/sim/negara';

const LOG: Logistik = { rel: .3, sungai: .42, jalan: 3.2, lain: 5.4, lumbung: { p: 5, g: 17 }, pelabuhan: { p: 1, kuasa: 7, rebut: 20, blokade: 34 }, kapal: [] };
const AA = 1, BB = 2, CC = 3, DD = 4;
/** simulasi dengan teater buatan; teater lama dilepas dulu karena hanya satu 'asia' yang boleh terdaftar */
const buat = (k: Partial<Khusus> = {}, sk: Partial<Skenario> = {}, t: Partial<Teater> = {}, D = duniaKecil()) => { delete TEATER.asia; const i = SKENARIO.findIndex(q => q.id === 'uji'); if (i >= 0) SKENARIO.splice(i, 1); const T = teaterKecil(k, sk, t); return new Sim(D, T.skenario[0], 3); };
const maju = (s: Sim, hari: number, npc = false) => { if (npc) s.pikirNPC = pikirNPC; const h = s.hari + hari; while (s.hari < h) s.langkah(.05); };
/** pindahkan pemilik satu kotak sel, seperti direbut lama berselang */
const duduki = (s: Sim, x0: number, y0: number, x1: number, y1: number, ke: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * GW + x; if (s.D.walk[i]) s.M.pindah(i, ke, s.hari - 40, 1); } };
beforeEach(() => { delete TEATER.asia; });

describe('susunan awal menurut kota', () => {
  it('korps mulai di kotanya, dengan mutu, ukuran, dan daerahnya sendiri', () => {
    const s = buat({}, { letak: { AA: [{ kota: 'A tiga', inf: 2, mutu: 1.5, betah: 300 }, { kota: 'A dua', inf: 1, arm: 1, skala: .1, nama: 'Garnisun' }] } }), U = s.U.filter(u => u.nat === AA), k = cariKota(s.D, 'A tiga')!;
    expect(U.length).toBe(4); for (const u of U.slice(0, 2)) { expect(Math.hypot(u.x - k.x, u.y - k.y)).toBeLessThan(60); expect(u.mutu).toBe(1.5); expect(u.rumah![2]).toBe(300); expect(s.own(u.x, u.y, AA)).toBe(true); }
    const g = U[2]; expect(g.men0).toBeCloseTo(4500); expect(g.nama).toContain('Garnisun'); expect(s.dayaDasar(g)).toBeCloseTo(.08); expect(s.dayaDasar(U[0])).toBeCloseTo(1.2);
  });
  it('mutu, daerah, dan keadaan teater ikut tersimpan', () => {
    const s = buat({ gerilya: { inti: { AA: .8 }, basis: [], penjaga: ['BB'], rusak: 3, naik: .05, turun: .02 }, logistik: LOG }, { letak: { AA: [{ kota: 'A tiga', inf: 1, mutu: 1.5, betah: 300 }] } }); duduki(s, 26, 50, 50, 69, BB); maju(s, 9);
    const b = bungkus(s), t = pulihkan(s.D, 'uji', b.json, b.medan), u = t.U.find(q => q.nat === AA)!; expect(u.mutu).toBe(1.5); expect(u.rumah![2]).toBe(300); expect(Object.keys(s.siasat!.X.rusak).length).toBeGreaterThan(0); expect(t.siasat!.X).toEqual(s.siasat!.X);
  });
});

describe('pemerintah yang pindah', () => {
  const ibu = { AA: ['Ibu A', 'A dua', 'A tiga'] };
  it('ibu kota pindah sebelum jatuh, semangat turun, dan negaranya tidak menyerah', () => {
    const s = buat({ ibu, semangat: .2, batasBawah: { AA: .02 } }), n = s.N[AA]; s.pemain = AA; for (const u of s.U) u.org = .9; expect(s.D.kota[n.ibu].n).toBe('Ibu A');
    duduki(s, 45, 30, 50, 60, BB); s.U = s.U.filter(u => u.nat === AA); maju(s, 1.1); expect(s.D.kota[n.ibu].n).toBe('A dua'); const e = s.kej.find(q => q.t === 'ibu'); expect(e).toMatchObject({ nat: AA }); expect(s.U[0].org).toBeLessThan(.85);
    duduki(s, 14, 2, 50, 88, BB); maju(s, 1.1); expect(s.D.kota[n.ibu].n).toBe('A tiga'); expect(n.lemah).toBe(0); expect(n.hidup).toBe(true);
  });
  it('tanpa kota berikutnya, aturan menyerah yang biasa berlaku', () => {
    const s = buat({ ibu }), n = s.N[AA]; duduki(s, 2, 2, 50, 70, BB); maju(s, 1.1); expect(n.lemah > 0 || !n.hidup).toBe(true);
  });
  it('tanpa daftar ibu kota tidak ada yang pindah', () => { const s = buat(), i = s.N[AA].ibu; duduki(s, 40, 30, 50, 60, BB); maju(s, 1.1); expect(s.N[AA].ibu).toBe(i); });
});

describe('cuaca per sel', () => {
  const A: AturanCuaca = { medan: [{ nama: 'los', poligon: [[-16, 10], [-10, 10], [-10, 16], [-16, 16]], laju: .5, tahan: 1.4 }], hujan: [{ nama: 'selatan', kotak: [-20, 0, 20, 20], bulan: [6, 7, 8], kuat: 1 }], dingin: [30, 40], sawah: { batas: 8, utara: [6, 7, 8], selatan: [1] }, lajuHujan: .4, lajuDingin: .6, lajuSawah: .6, lajuRimba: .5, tank: .4 };
  const sel = (lon: number, lat: number) => { const [x, y] = lurus(lon, lat); return ((y / 10) | 0) * GW + ((x / 10) | 0); };
  it('hujan hanya di daerah dan bulannya, dingin hanya di utara', () => {
    const C = new Cuaca(duniaKecil(), A, lurus); C.setel(new Date('1942-07-15')); expect(C.basah(sel(0, 10))).toBe(1); expect(C.basah(sel(0, 35))).toBe(0); expect(C.dingin(sel(0, 42))).toBe(0); expect(C.laju(sel(0, 10))).toBeCloseTo(.4);
    C.setel(new Date('1942-01-10')); expect(C.basah(sel(0, 10))).toBe(0); expect(C.dingin(sel(0, 42))).toBeCloseTo(1, 1); expect(C.dingin(sel(0, 10))).toBe(0); expect(C.laju(sel(0, 42))).toBeLessThan(.65);
  });
  it('tanah los memperlambat dan melindungi', () => { const C = new Cuaca(duniaKecil(), A, lurus); C.setel(new Date('1942-04-10')); expect(C.laju(sel(-13, 13))).toBeCloseTo(.5); expect(C.tahan(sel(-13, 13))).toBe(1.4); expect(C.tahan(sel(0, 13))).toBe(1); });
  it('sawah tergenang dan rimba mengikat lapis baja, dan jadwal hujan peta didahulukan', () => {
    const D = duniaKecil({ sawah: () => 255, hutan: (x) => x < 40 ? 255 : 0, hujan: () => 255, muson: () => 1 }, { muson: [{ n: 'a', basah: [0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0] }] }), C = new Cuaca(D, A, lurus);
    C.setel(new Date('1942-07-16')); expect(C.sawah(sel(0, 12))).toBe(1); expect(C.tank(sel(0, 12))).toBeCloseTo(.4); expect(C.basah(sel(0, 12))).toBeCloseTo(1, 1); C.setel(new Date('1942-03-16')); expect(C.sawah(sel(0, 12))).toBe(0); expect(C.tank(sel(0, 12))).toBe(1); expect(C.tank(sel(-15, 12))).toBeCloseTo(.4); expect(C.basah(sel(0, 12))).toBe(0);
  });
  it('proyeksi Asia bisa dibalik, dan poligon mengenali isinya', () => { for (const [a, b] of [[106.83, -6.17], [139.7, 35.7], [72.8, 19], [126.6, 45.7]]) { const [x, y] = proyeksiAsia(a, b), [c, d] = balikProyeksi(proyeksiAsia, x, y, [108, 20]); expect(c).toBeCloseTo(a, 1); expect(d).toBeCloseTo(b, 1); } expect(dalamPoligon(1, 1, [[0, 0], [2, 0], [2, 2], [0, 2]])).toBe(true); expect(dalamPoligon(3, 1, [[0, 0], [2, 0], [2, 2], [0, 2]])).toBe(false); });
});

describe('jangkauan suplai', () => {
  it('di tanah pendudukan, suplai habis sekitar 130 km dari rel, dan korpsnya mundur sendiri', () => {
    const s = buat({ logistik: LOG }, { letak: { BB: [{ kota: 'Ibu B', inf: 2 }], AA: [{ kota: 'A tiga', inf: 1 }] } }); duduki(s, 2, 2, 50, 70, BB); s.hari = 30; for (const n of s.N) if (n.hidup && n.ikut) s.suplai(n);
    const sup = (y: number) => s.supDi(BB, y * GW + 30); expect(sup(44)).toBeGreaterThan(.8); expect(sup(38)).toBeGreaterThan(.5); expect(sup(30)).toBeLessThan(.3);
    const u = s.U.find(q => q.nat === BB)!; u.x = u.tx = 305; u.y = u.ty = 285; u.sup = .15; maju(s, 8); expect(u.y).toBeGreaterThan(310); expect(s.M.milik[30 * GW + 30]).toBe(BB);
  });
  it('panah yang melampaui ujung rel dikenali', () => { const s = buat({ logistik: LOG, jangkau: 130 }); expect(jauhDariJalur(s, BB, [[605, 455], [305, 455]])).toBeLessThan(40); expect(jauhDariJalur(s, BB, [[605, 455], [605, 105]])).toBeGreaterThan(200); });
  it('pelabuhan pulau lebih murah bagi pihak yang menguasai laut', () => {
    const s = buat({ logistik: LOG }); s.sekutu[BB * 64 + CC] = s.sekutu[CC * 64 + BB] = 1; s.N[CC].ibu = -1; const j = s.K.idx(1175, 445), a = s.siasat!.sumber(BB).filter(q => q.j === j).map(q => q.g); expect(Math.min(...a)).toBe(7);
    s.siasat!.X.laut = [0, 9, .5, .5, 0]; expect(Math.min(...s.siasat!.sumber(BB).filter(q => q.j === j).map(q => q.g))).toBeGreaterThan(7);
  });
});

describe('armada menurut waktu', () => {
  it('nilainya mengikuti tanggal dan terpotong bila pangkalannya jatuh', () => {
    const s = buat({ armada: { BB: [['1937-01-01', 6], ['1937-07-20', 2]] }, pangkalan: { BB: { kota: 'Pelabuhan B', sisa: .5 } } }); expect(s.armada(BB)).toBe(6); maju(s, 14); expect(s.armada(BB)).toBe(2); duduki(s, 90, 55, 100, 66, AA); s.siasat!.segarLaut(); expect(s.armada(BB)).toBe(1);
  });
});

describe('pendaratan yang disiapkan', () => {
  const R = [{ nama: 'Pendaratan Pulau', nat: 'BB', tgl: '1937-07-12', dari: 'Pelabuhan B', ke: 'Pulau', inf: 2, batas: 40 }];
  const letak = (jaga: number) => ({ BB: [{ kota: 'Pelabuhan B', inf: 3 }], AA: [{ kota: 'A tiga', inf: 1 }], CC: jaga ? [{ kota: 'Pulau', inf: jaga, betah: 60 }] : [] });
  const perang: [string, string][] = [['BB', 'AA'], ['BB', 'CC']];
  it('pulau tanpa penjaga jatuh', () => { const s = buat({ rencana: R }, { letak: letak(0), perang }); let turun = false; for (let i = 0; i < 30 && !turun; i++) { maju(s, 1); turun = s.kej.some(e => e.t === 'mendarat' && e.nat === BB); } expect(turun).toBe(true); maju(s, 20); expect(s.M.milik[44 * GW + 117]).toBe(BB); expect(s.siasat!.X.rencana['Pendaratan Pulau'].usai).toBe(true); });
  it('pantai yang dijaga kuat membuat konvoi menunggu sampai rencananya gugur', () => { const s = buat({ rencana: R }, { letak: letak(4), perang }); maju(s, 60); const z = s.siasat!.X.rencana['Pendaratan Pulau']; expect(s.kej.some(e => e.t === 'mendarat')).toBe(false); expect(z.mundur).toBeGreaterThan(3); expect(z.usai).toBe(true); expect(s.M.milik[44 * GW + 117]).toBe(CC); expect(s.U.some(u => u.tugas)).toBe(false); });
  it('pemain memimpin pendaratannya sendiri', () => { const s = buat({ rencana: R }, { letak: letak(0), perang }); s.pemain = BB; s.N[BB].pemain = true; maju(s, 20); expect(s.O.length).toBe(0); expect(s.siasat!.daftarRencana(BB)[0].usai).toBe(false); });
});

describe('gerilya', () => {
  const G = { inti: { AA: .8 }, basis: [], penjaga: ['BB'], rusak: 3, naik: .04, turun: .03 };
  const siap = (jaga: boolean) => { const s = buat({ gerilya: G, logistik: LOG }, { letak: { AA: [{ kota: 'Kota D', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 1 }] } }); duduki(s, 2, 2, 50, 70, BB); if (jaga) for (const x of [8, 20, 32, 44]) { const u = s.buat(BB, 'inf', x * 10, 455); u.jaga = [x * 10, 455]; } return s; };
  it('melumpuhkan rel yang tidak dijaga tanpa pernah mengubah pemilik satu sel pun', () => {
    const s = siap(false); const awal = s.M.milik.slice(); s.suplai(s.N[BB]); const g0 = s.supDi(BB, 45 * GW + 6); maju(s, 60); s.suplai(s.N[BB]); expect(Math.max(...Object.values(s.siasat!.X.rusak))).toBeGreaterThan(.5); expect(s.supDi(BB, 45 * GW + 6)).toBeLessThan(g0);
    let beda = 0; for (let i = 0; i < awal.length; i++) if (awal[i] === BB && s.M.milik[i] !== BB && i % GW > 12) beda++; expect(beda).toBe(0);
  });
  it('korps penjaga menekan gangguannya, dan NPC menugaskan penjaga sendiri', () => {
    const a = siap(false), b = siap(true); maju(a, 40); maju(b, 40); const j = (s: Sim) => Object.values(s.siasat!.X.rusak).reduce((x, y) => x + y, 0); expect(j(b)).toBeLessThan(j(a) * .8);
    const c = siap(false); for (let i = 0; i < 11; i++) c.buat(BB, 'inf', 600 + i * 20, 455); maju(c, 60, true); expect(c.U.some(u => u.tugas === 'rel')).toBe(true);
  });
});

describe('korps yang enggan meninggalkan daerahnya', () => {
  it('tidak dipanggil garis di luar jangkauannya, dan pulang bila terbawa keluar', () => {
    const s = buat({}, { letak: { DD: [{ kota: 'Kota D', inf: 2, betah: 160 }], AA: [{ kota: 'Ibu A', inf: 2 }], BB: [{ kota: 'Ibu B', inf: 2 }] } }); maju(s, 25); for (const u of s.U.filter(q => q.nat === DD)) expect(Math.hypot(u.x - u.rumah![0], u.y - u.rumah![1])).toBeLessThan(190); expect(s.enggan(s.U.find(q => q.nat === DD)!, 900, 450)).toBe(true); expect(s.enggan(s.U.find(q => q.nat === BB)!, 0, 0)).toBe(false);
  });
});

describe('keputusan bertanggal', () => {
  it('hak lintas memberi jalan tanpa menyeret tuan rumahnya ke perang; bersekutu menyeretnya', () => {
    const s = buat({ peristiwa: [{ id: 'l', tgl: '1937-07-09', t: 'lintas', a: 'BB', b: 'CC' }, { id: 'p', tgl: '1937-07-20', t: 'sekutu', a: 'CC', b: 'BB' }] }); maju(s, 5); expect(s.kawan(BB, CC)).toBe(true); expect(s.musuh(AA, CC)).toBe(false); expect(s.N[CC].ikut).toBe(false); maju(s, 12); expect(s.musuh(AA, CC)).toBe(true); expect(s.siasat!.X.pasif).toEqual([]);
  });
  it('daerah melebur ke sekutunya tanpa tembakan dan tanpa bolong', () => {
    const s = buat({ peristiwa: [{ id: 'g', tgl: '1937-07-09', t: 'gabung', a: 'DD', b: 'AA', peta: 1941 }] }, { letak: { DD: [{ kota: 'Kota D', inf: 1 }], AA: [{ kota: 'Ibu A', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 1 }] } }); maju(s, 12); let sisa = 0; for (let i = 0; i < s.D.n; i++) if (s.M.milik[i] === DD) sisa++; expect(sisa).toBe(0); expect(s.U.every(u => u.nat !== DD)).toBe(true); expect(s.M.inti[80 * GW + 8]).toBe(AA);
  });
  it('perang yang diputuskan NPC tidak dipaksakan kepada pemain', () => {
    const P = { peristiwa: [{ id: 'x', tgl: '1937-07-10', t: 'perang' as const, a: 'BB', b: 'CC', npc: true }] }; const s = buat(P); maju(s, 5); expect(s.musuh(BB, CC)).toBe(true); const t = buat(P); t.pemain = BB; t.N[BB].pemain = true; maju(t, 5); expect(t.musuh(BB, CC)).toBe(false);
  });
  it('satuan bernama dibentuk pada tanggalnya, hanya di kota sendiri, dan tidak pernah dua kali', () => {
    const s = buat({ peristiwa: [{ id: 's', tgl: '1937-07-09', t: 'susun', a: 'BB', b: 'BB', satuan: [{ kota: 'B dua', inf: 1, nama: 'Divisi Baru', skala: .4 }, { kota: 'Ibu B', inf: 1, nama: 'Divisi Lama' }, { kota: 'A dua', inf: 1, nama: 'Divisi Salah Tempat' }] }] }, { letak: { AA: [{ kota: 'Ibu A', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 1, nama: 'Divisi Lama' }] } }); expect(s.U.some(u => u.nama === 'Divisi Baru')).toBe(false); maju(s, 6);
    const n = (q: string) => s.U.filter(u => u.nama === q).length; expect(n('Divisi Baru')).toBe(1); expect(n('Divisi Lama')).toBe(1); expect(n('Divisi Salah Tempat')).toBe(0); expect(s.own(s.U.find(u => u.nama === 'Divisi Baru')!.x, s.U.find(u => u.nama === 'Divisi Baru')!.y, BB)).toBe(true);
  });
  it('bantuan dari luar berhenti bila jalurnya jatuh ke tangan lawan', () => { const s = buat({ bantuan: [{ nama: 'Jalan', untuk: 'AA', lewat: ['A tiga'], dari: '1937-07-01', industri: 5 }] }), t = buat(); maju(s, 6); maju(t, 6); expect(s.N[AA].industri).toBeGreaterThan(t.N[AA].industri + 20); duduki(s, 2, 10, 20, 30, BB); maju(s, 1.1); expect(s.siasat!.X.buka).toEqual([]); });
});

describe('NPC menjaga yang penting', () => {
  it('satuan yang membawa bekal bertahan selama rencananya, lalu kembali bergantung pada jalur pasokan', () => {
    const s = buat({ rencana: [{ nama: 'Gerak', nat: 'BB', tgl: '1937-07-20', dari: 'Ibu B', ke: 'A tiga', inf: 1, satuan: 'Divisi Bekal', darat: true, batas: 30, bekal: .6 }] }, { letak: { AA: [{ kota: 'Ibu A', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 1, nama: 'Divisi Bekal' }, { kota: 'Ibu B', inf: 1 }] } }), [u, v] = s.U.filter(q => q.nat === BB), Z = s.siasat!; expect(Z.bekal(u, .2)).toBe(.2); s.hari = 20; expect(Z.bekal(u, .2)).toBe(.6); expect(Z.bekal(u, .9)).toBe(.9); expect(Z.bekal(u, .01)).toBe(.01); expect(Z.bekal(v, .2)).toBe(.2); expect(Z.dipesan(u)).toBe(true); expect(Z.dipesan(v)).toBe(false); s.hari = 60; expect(Z.bekal(u, .2)).toBe(.2); expect(Z.dipesan(u)).toBe(false);
  });
  it('pekerjaan harian dicicil, selesai pada hari itu juga, dan sisanya ikut tersimpan', () => {
    const s = buat({ gerilya: { inti: { AA: .8 }, basis: [], penjaga: ['BB'], rusak: 3, naik: .05, turun: .02 }, logistik: LOG }); while (s.siasat!.X.sisa !== 2) s.langkah(.05); const b = bungkus(s), t = pulihkan(s.D, 'uji', b.json, b.medan); expect(t.siasat!.X.sisa).toBe(2); for (let i = 0; i < 3; i++) t.langkah(.05); expect(t.siasat!.X.sisa).toBe(0);
  });
  it('kota kunci mendapat satu korps yang menetap', () => {
    const s = buat({ garnisun: { BB: ['B dua'] } }, { letak: { AA: [{ kota: 'A tiga', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 8 }] } }), k = cariKota(s.D, 'B dua')!; maju(s, 30, true); const u = s.U.filter(q => q.tugas === 'kota'); expect(u.length).toBe(1); expect(u[0].nat).toBe(BB); expect(Math.hypot(u[0].x - k.x, u[0].y - k.y)).toBeLessThan(45);
  });
  it('batas korps menahan garnisun jajahan supaya tidak menjadi tentara lapangan', () => {
    const L = { letak: { AA: [{ kota: 'Ibu A', inf: 1 }], BB: [{ kota: 'Ibu B', inf: 1 }] } }, isi = (s: Sim) => { s.N[BB].orang = 9e6; s.N[BB].industri = 9e3; maju(s, 60, true); return s.U.filter(u => u.nat === BB).length + s.N[BB].antre.length; }; const bebas = isi(buat({}, L)), batas = isi(buat({ batasKorps: { BB: 2 } }, L)); expect(batas).toBeLessThanOrEqual(2); expect(bebas).toBeGreaterThan(2);
  });
});

describe('daratan yang kehilangan pasukannya', () => {
  const siap = (sapu?: string[]) => { const s = buat({ sapu }, { letak: { BB: [{ kota: 'Ibu B', inf: 2 }], AA: [{ kota: 'A tiga', inf: 1 }] }, perang: [['BB', 'AA'], ['BB', 'CC']] }); s.N[CC].ibu = 0; duduki(s, 116, 38, 120, 50, BB); const u = s.buat(BB, 'inf', 1175, 445); u.jaga = [1175, 445]; return s; };
  /** sel yang tidak punya satu pun tetangga sekubu di pulau */
  const bercak = (s: Sim) => { let n = 0; for (let y = 38; y < 50; y++) for (let x = 116; x < 126; x++) { const i = y * GW + x; let t = 0; for (const d of s.M.d8) if (s.D.walk[i + d] && s.M.milik[i + d] === s.M.milik[i]) t++; if (!t) n++; } return n; };
  it('garisnya berjalan sampai ke pantai tanpa satu bercak pun', () => { const s = siap(['CC']); let b = 0; for (let i = 0; i < 24; i++) { maju(s, .5); if (s.M.luas[CC] > 3) b += bercak(s); /* sel terakhir di pantai memang sendirian */ } expect(b).toBe(0); expect(s.M.luas[CC]).toBe(0); });
  it('tidak berlaku selama masih ada satu korps pembela, atau bagi negara di luar daftar', () => { const s = siap(['CC']); s.buat(CC, 'inf', 1235, 445); s.siasat!.harian(); expect(s.siasat!.tersapu!.some(v => v > 0)).toBe(false); const t = siap(['DD']); t.siasat!.harian(); expect(t.siasat!.tersapu!.some(v => v > 0)).toBe(false); });
});

describe('arah dan giatnya serangan menurut waktu', () => {
  it('NPC yang tidak berminat hampir tidak mendorong garisnya, pemain tidak pernah dibatasi', () => {
    const m = [{ a: 'BB', b: 'AA', dari: '1937-07-01', kali: .3 }], s = buat({ minat: m, tekan: .8 }); expect(s.siasat!.tekan()[BB * 64 + AA]).toBeLessThan(.4); expect(s.siasat!.tekan()[AA * 64 + BB]).toBeCloseTo(.8); const t = buat({ minat: m, tekan: .8 }); t.pemain = BB; t.N[BB].pemain = true; expect(t.siasat!.tekan()[BB * 64 + AA]).toBeCloseTo(.8);
  });
  it('kota sasaran hanya berlaku pada kurun waktunya', () => { const s = buat({ sasaran: [{ a: 'BB', kota: 'A dua', dari: '1937-07-10', sampai: '1937-07-15', kali: 3 }] }); expect(s.siasat!.sasaran(BB, 'A dua')).toBe(1); s.hari = 5; expect(s.siasat!.sasaran(BB, 'A dua')).toBe(3); expect(s.siasat!.sasaran(AA, 'A dua')).toBe(1); s.hari = 9; expect(s.siasat!.sasaran(BB, 'A dua')).toBe(1); });
  it('serbuan darat bertanggal berangkat dari kota sendiri', () => { const s = buat({ rencana: [{ nama: 'Gerak', nat: 'BB', tgl: '1937-07-10', dari: 'Ibu B', ke: 'Ibu A', inf: 2, darat: true }] }, { letak: { BB: [{ kota: 'Ibu B', inf: 3 }], AA: [{ kota: 'A tiga', inf: 1 }] } }); maju(s, 5); expect(s.O.some(o => o.nama === 'Gerak' && o.jenis === 'serang')).toBe(true); });
  it('tanah yang direbut sekutu kecil dipegang negara penampungnya, kecuali tanah asalnya', () => { const s = buat({ penampung: { DD: 'AA' } }); expect(s.siasat!.penampung(45 * GW + 70, DD)).toBe(AA); expect(s.siasat!.penampung(80 * GW + 8, DD)).toBe(DD); expect(s.siasat!.penampung(45 * GW + 70, AA)).toBe(AA); });
  it('konvoi yang sudah berlayar saat skenario mulai tiba di kotanya', () => { const s = buat({}, { letak: { BB: [{ kota: 'Ibu B', inf: 1, laut: { di: [9, 30], tuju: 'Pelabuhan B' } }], AA: [{ kota: 'A tiga', inf: 1 }] } }), u = s.U.find(q => q.nat === BB)!; expect(s.D.walk[s.sel(u.x, u.y)]).toBe(0); const k = cariKota(s.D, 'Pelabuhan B')!; let d = 1e9; for (let i = 0; i < 12; i++) { maju(s, .5); d = Math.min(d, Math.hypot(u.x - k.x, u.y - k.y)); } expect(d).toBeLessThan(60); });
});

describe('tujuan perang tertulis', () => {
  it('memegang kota sasaran cukup lama memenangkan perang; negara netral tidak menang begitu saja', () => {
    const s = buat({}, { menang: { AA: { teks: '', kota: ['Ibu A'], hari: 5 } } }); s.pemain = AA; s.N[AA].pemain = true; maju(s, 4); expect(s.usai).toBe(null); maju(s, 4); expect(s.usai).toBe(true); const t = buat(); t.pemain = CC; t.N[CC].pemain = true; maju(t, 4); expect(t.usai).toBe(null);
  });
});

it('Eropa tidak memakai satu pun aturan khusus, dan skenario Asia ikut di rilis', () => { expect(TEATER.eropa!.khusus).toBeUndefined(); expect(TEATER.eropa!.rumpun).toBeUndefined(); expect(TEATER_ASIA.khusus).toBeDefined(); expect(SKENARIO.filter(k => k.teater === 'asia' && k.id !== 'uji').map(k => k.id)).toEqual(['tiongkok37', 'pasifik41']); });

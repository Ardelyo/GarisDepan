/** Pertempuran kota: skala, gerbang, medan, dukungan, letih, akhir tanpa menyerah, simpanan, dan garis yang tidak berlubang. */
import { afterAll, describe, expect, it } from 'vitest';
import { artikan } from '../src/perang/goresan';
import { medanLaga } from '../src/perang/sim/laga';
import { idN, pasangTeater } from '../src/perang/sim/negara';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import type { Sim } from '../src/perang/sim/sim';
import { Satuan, bawahan, jarak, jarakDari, lama, luas, msHari, orang, satuan, tanggal, waktu } from '../src/perang/sim/skala';
import { isiHasil, jadwalLaga, kabarLaga, sisaDukungan } from '../src/perang/ui/laga';
import { GW, INGGRIS, JEMBATAN, KALI, REPUBLIK, aturan, jalan, kotaKecil, perangKota, sat, susunan, teaterKota } from './bantu-kota';

afterAll(() => { pasangTeater('eropa'); });
const punya = (s: Sim, n: number) => s.U.filter(u => u.nat === n);
/** gugus sel satu pihak yang tidak menyentuh tepi, dikepung lawan, dan tidak berisi satuan */
function lubang(s: Sim): number[] {
  const D = s.D, l = new Uint8Array(D.n), o: number[] = [], isi = new Set(s.U.map(u => s.sel(u.x, u.y)));
  for (let i = 0; i < D.n; i++) { if (!D.walk[i] || l[i]) continue; const m = s.M.milik[i], q = [i]; l[i] = 1; let tepi = false; for (let z = 0; z < q.length; z++) for (const d of [1, -1, D.gw, -D.gw]) { const j = q[z] + d; if (!D.walk[j]) { tepi = true; continue; } if (!l[j] && s.M.milik[j] === m) { l[j] = 1; q.push(j); } } if (!tepi && !q.some(c => isi.has(c))) o.push(q.length); } return o;
}

describe('skala', () => {
  it('teater tanpa blok skala tetap berbicara korps, km, dan hari', () => {
    pasangTeater('eropa'); expect([satuan(), Satuan('arm'), bawahan(), jarak(700), jarakDari(3, 40), luas(12), lama(2.2), orang(45000), msHari()]).toEqual(['korps', 'Korps', 'divisi', '700 km', '3 dari 40 km', '1.200 km²', '3 hari', 45000, 864e5]);
    expect(tanggal(new Date('1941-06-22T06:00:00Z'))).toBe('22 Juni 1941');
  });
  it('kota berbicara batalion, meter, jam, dan bagian hari', () => {
    teaterKota(); expect([satuan(), satuan('arm'), bawahan(), jarak(700), jarak(120), jarak(43), jarakDari(40, 120), luas(250), lama(1.5), lama(12), msHari()]).toEqual(['batalion', 'skuadron', 'kompi', '7 km', '1,2 km', '450 m', '0,4 dari 1,2 km', '2,5 km²', '9 jam', '3 hari', 6 * 36e5]);
    expect(['1945-11-10T06:00:00Z', '1945-11-10T12:00:00Z', '1945-11-10T18:00:00Z', '1945-11-11T00:00:00Z'].map(t => tanggal(new Date(t)))).toEqual(['10 November, pagi', '10 November, siang', '10 November, malam', '11 November, malam']); expect(waktu(new Date('1945-11-10T16:00:00Z'))).toBe('sore');
  });
  it('empat hari permainan sama dengan satu hari nyata', () => { const s = perangKota(); jalan(s, 4); expect(s.tanggal.toISOString().slice(0, 10)).toBe('1945-11-11'); });
});

describe('medan kota', () => {
  it('kali menghambat kecuali di jembatan, gedung melindungi, tambak menahan lapis baja, dan dunia asalnya tidak berubah', () => {
    teaterKota(); const D = kotaKecil(), asal = D.laju.slice(), { D: o, tank } = medanLaga(D, aturan()), c = (x: number, y: number) => y * GW + x;
    expect(o.laju[c(20, KALI)]).toBeLessThan(.2); expect(o.laju[c(JEMBATAN, KALI)]).toBeGreaterThan(.8); expect(o.tahan[c(35, 40)]).toBeGreaterThan(1.5); expect(o.laju[c(35, 40)]).toBeLessThan(o.laju[c(18, 40)]); expect(tank[c(5, 50)]).toBeLessThan(.2); expect(D.laju).toEqual(asal);
  });
});

describe('gerbang', () => {
  it('goresan yang berakhir di tepi peta dekat gerbang berarti keluar, juga bila sedikit lewat', () => {
    const s = perangKota(1, REPUBLIK), u = punya(s, REPUBLIK)[0]; for (const e of [[410, 1060], [400, 1130]] as [number, number][]) { const a = artikan(s, [[u.x, u.y], [u.x, 800], e], { tahan: false, kelompok: [u], halus: 6 }); expect([a.jenis, a.keluar, a.sebab, a.unit.length]).toEqual(['gerak', 'Selatan', '', 1]); }
    expect(artikan(s, [[u.x, u.y], [500, 800]], { tahan: false, kelompok: [u], halus: 6 }).keluar).toBeUndefined();
  });
  it('satuan yang ditarik keluar di gerbang dan dihitung selamat', () => {
    const s = perangKota(1, REPUBLIK), u = punya(s, REPUBLIK).find(q => q.nama === 'Pejuang 6')!, n = s.U.length, kej: string[] = []; expect(s.laga!.tarik(u)).toBe(true); expect(u.keluar).toBe('Selatan');
    jalan(s, 12, () => { for (const e of s.kej.splice(0)) if (e.t === 'keluar') { kej.push(e.nama); expect(kabarLaga(s, e)!.teks).toBe('Pejuang 6 selamat keluar lewat Selatan'); } }); expect(kej).toEqual(['Pejuang 6']); expect(s.uMap.has(u.id)).toBe(false); expect(s.U.length).toBe(n - 1); expect(s.laga!.X.selamat.map(q => q.nama)).toEqual(['Pejuang 6']); expect(s.N[REPUBLIK].gugur + s.N[REPUBLIK].tertawan).toBeLessThan(u.men0);
  });
  it('perintah lain membatalkan keluar', () => { const s = perangKota(1, REPUBLIK), u = punya(s, REPUBLIK)[0]; s.laga!.tarik(u); s.pindahkan(u, u.x, u.y); expect(u.keluar).toBeUndefined(); s.laga!.tarik(u); s.bebaskan(u); expect(u.keluar).toBeUndefined(); });
  it('pasokan Republik datang dari gerbang, dan putus bila semua gerbang jatuh', () => {
    const s = perangKota(1, REPUBLIK), u = punya(s, REPUBLIK)[0]; expect(s.laga!.sumber(REPUBLIK).length).toBe(2); for (const q of s.laga!.gerbang) s.M.milik[q.s] = INGGRIS; expect(s.laga!.sumber(REPUBLIK).length).toBe(0); expect(s.laga!.tarik(u)).toBe(false); expect(s.laga!.sumber(INGGRIS).length).toBe(1);
  });
});

describe('jadwal', () => {
  const datang = [{ tgl: '1945-11-01', pihak: 'ID', satuan: [sat('Selatan', 'Terlalu awal')] }, { tgl: '1945-11-12', pihak: 'ID', satuan: [sat('Selatan', 'Malang')] }, { tgl: '1945-11-12', pihak: 'ID', npc: true, satuan: [sat('Barat', 'Hanya NPC')] }];
  it('bala bantuan masuk menurut tanggal dengan namanya, dan yang bertanggal sebelum mulai diabaikan', () => {
    const s = perangKota(1, REPUBLIK, teaterKota(aturan({ datang }))); expect(jadwalLaga(s, REPUBLIK)).toEqual([{ kapan: '12 November, pagi', teks: 'Malang lewat Selatan' }]); jalan(s, 7); expect(s.U.some(u => u.nama === 'Malang')).toBe(false); jalan(s, 2); const u = s.U.find(q => q.nama === 'Malang')!; expect(u).toBeTruthy(); expect(u.y).toBeGreaterThan(700);
    expect(s.U.some(q => q.nama === 'Terlalu awal' || q.nama === 'Hanya NPC')).toBe(false); expect(s.laga!.X.ikut).toBe(7);
  });
  it('yang gerbangnya sedang di tangan lawan menunggu sampai terbuka', () => {
    const s = perangKota(1, REPUBLIK, teaterKota(aturan({ datang }))), g = s.laga!.gerbang[0], ada = () => s.U.some(u => u.nama === 'Malang'), rebut = (n: number) => { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (s.D.walk[g.s + y * GW + x]) s.M.milik[g.s + y * GW + x] = n; }; rebut(INGGRIS); s.hari = 9; s.laga!.harian(); expect(ada()).toBe(false); expect(s.laga!.X.tunda.length).toBe(1); rebut(REPUBLIK); s.laga!.harian(); expect(ada()).toBe(true); expect(s.laga!.X.tunda.length).toBe(0);
  });
  it('penarikan terjadwal hanya mengenai satuan yang disebut', () => { const s = perangKota(1, REPUBLIK, teaterKota(aturan({ pergi: [{ tgl: '1945-11-11', pihak: 'ID', satuan: 'Pejuang 5|Pejuang 6', lewat: 'Barat' }] }))); jalan(s, 5); expect([...s.laga!.X.selamat.map(q => q.nama), ...s.U.filter(u => u.keluar === 'Barat').map(u => u.nama)].sort()).toEqual(['Pejuang 5', 'Pejuang 6']); });
});

describe('dukungan', () => {
  it('terbatas jangkauan, jumlah, dan jeda, dan terlihat sebagai kejadian', () => {
    const s = perangKota(1, INGGRIS), u = punya(s, REPUBLIK)[0], L = s.laga!; s.kej.length = 0; u.x = 400; u.y = 420; expect(L.sebabTembak(INGGRIS)).toBe(''); expect(L.sebabTembak(INGGRIS, 400, 900)).toBe('Di luar jangkauan'); expect(L.sebabTembak(REPUBLIK)).toBe('Tidak ada tembakan bantuan');
    const org = u.org; expect(s.udara(INGGRIS, u.x, u.y)).toBe(true); expect(s.kej.find(e => e.t === 'tembak')).toMatchObject({ jenis: 'kapal', nat: INGGRIS, dari: [400, 40] }); expect(s.udara(INGGRIS, u.x, u.y)).toBe(false); expect(L.sebabTembak(INGGRIS)).toBe('Siap lagi dalam 12 jam'); s.langkah(.05); expect(u.org).toBeLessThan(org);
    for (let i = 0; i < 2; i++) { s.hari += 2.1; expect(L.tembak(INGGRIS, u.x, u.y)).toBe(true); } s.hari += 9; expect(sisaDukungan(s, INGGRIS).sisa).toBe(0); expect(L.tembak(INGGRIS, u.x, u.y)).toBe(false); expect(L.sebabTembak(INGGRIS)).toBe('Tembakan bantuan sudah habis');
  });
  it('penyerang NPC memakainya', () => { const s = perangKota(2); jalan(s, 30); expect(s.laga!.X.tembak.kapal.sisa).toBeLessThan(3); });
});

describe('akhir', () => {
  it('tidak ada yang menyerah, melatih satuan, atau mendapat musim dingin', () => { const s = perangKota(1, REPUBLIK); expect(s.rekrut(REPUBLIK, 'inf')).toBe(false); s.hari = 60; expect([s.musim(), s.lumpur()]).toEqual([0, 0]); s.hari = 0; const kej = new Set<string>(); jalan(s, 60, () => { for (const e of s.kej.splice(0)) kej.add(e.t); }); for (const t of ['runtuh', 'perang', 'ibu', 'udara']) expect(kej.has(t)).toBe(false); expect(s.N[REPUBLIK].hidup).toBe(true); });
  it('berhenti pada tanggalnya dengan rekaman tiap garis', () => {
    const s = perangKota(3); jalan(s, 90); const h = s.laga!.X.hasil!; expect(h).toBeTruthy(); expect(['tanggal', 'keluar', 'habis', 'kuasai']).toContain(h.sebab); expect(h.garis.map(g => g.nama)).toEqual(['Pasar', 'Kali']); expect(h.satuanSelamat + h.satuanHilang).toBe(h.satuanIkut); expect(h.garis[0].jatuh).not.toBeNull();
    const I = isiHasil(s, h); expect(I.garis.length).toBe(2); expect([I.selamat, I.selamat + I.hilang]).toEqual([h.satuanSelamat, 6]); for (const g of I.garis) { expect(g.isi).toBeGreaterThanOrEqual(0); expect(g.isi).toBeLessThanOrEqual(1); } expect(JSON.stringify(I)).not.toMatch(/undefined|NaN|korps|menyerah/);
  });
  it('selesai begitu semua satuan bertahan sudah keluar', () => { const s = perangKota(1, REPUBLIK); for (const u of punya(s, REPUBLIK)) s.laga!.tarik(u); jalan(s, 40); expect(s.laga!.X.hasil).toMatchObject({ sebab: 'keluar', satuanHilang: 0, satuanSelamat: 6 }); expect(s.usai).not.toBeNull(); });
  it('hari jatuhnya garis dibandingkan dengan sejarah dalam hari nyata', () => { const s = perangKota(1, REPUBLIK), L = s.laga!; for (const c of L.selGaris[0]) s.M.milik[c] = INGGRIS; s.hari = 12; L.harian(); const h = L.hitungHasil(); expect(h.garis[0]).toMatchObject({ nama: 'Pasar', selisih: -2 }); expect(h.garis[0].jatuh!.slice(0, 10)).toBe('1945-11-13'); expect(h.garis[1].jatuh).toBeNull(); });
});

describe('kekuatan, letih, dan perintah berarti', () => {
  const susun = (n: number) => ({ ...susunan, ID: Array.from({ length: n }, (_, i) => sat(i % 3 < 2 ? 'Pasar' : 'Kampung', `Pejuang ${i + 1}`)) });
  const jatuh = (n: number, benih: number) => { const s = perangKota(benih, -1, teaterKota(aturan(), susun(n))); jalan(s, 90); return s.laga!.X.jatuh.Kali ?? Math.min(72, s.hari); };
  it('lebih banyak pembela menahan lebih lama', () => { const r = (n: number) => [1, 2, 3].reduce((a, b) => a + jatuh(n, b), 0) / 3; expect(r(12)).toBeGreaterThan(r(3) + 6); });
  it('satuan yang terus bertempur letih, dan pulih di belakang', () => { const s = perangKota(1, REPUBLIK); jalan(s, 20); const t = punya(s, REPUBLIK).concat(punya(s, INGGRIS)).sort((a, b) => (b.letih ?? 0) - (a.letih ?? 0))[0]; expect(t.letih).toBeGreaterThan(.1); expect(s.laga!.batasOrg({ ...t, org: 0, letih: 1 })).toBeCloseTo(.25); });
  it('satu perintah bertahan tidak menghentikan lawan selamanya', () => { for (const b of [1, 2]) { const s = perangKota(b, REPUBLIK); punya(s, REPUBLIK).forEach((u, i) => s.pindahkan(u, 200 + i * 80, 420)); jalan(s, 72); expect(s.laga!.X.jatuh.Pasar).toBeDefined(); } });
});

describe('garis tidak berlubang', () => {
  it('tidak ada kantong kosong lebih dari 4 sel yang bertahan lebih dari sehari', () => {
    for (const b of [1, 2, 3, 4]) { const s = perangKota(b); let lalu = 0, terlama = 0; jalan(s, 72, () => { if (s.hari - lalu < .5) return; lalu = s.hari; terlama = lubang(s).some(q => q > 4) ? terlama + .5 : 0; expect(terlama).toBeLessThanOrEqual(4); }); }
  });
});

describe('simpanan', () => {
  it('menyimpan dan membuka kembali letih, gerbang tujuan, dukungan, garis, dan jadwal, lalu berjalan sama', () => {
    const T = teaterKota(aturan({ datang: [{ tgl: '1945-11-16', pihak: 'ID', satuan: [sat('Selatan', 'Malang')] }] })), D = kotaKecil(), s = perangKota(5, REPUBLIK, T, D); jalan(s, 14); const u = punya(s, REPUBLIK).sort((a, b) => b.org - a.org)[0]; s.laga!.tarik(u); const b = bungkus(s), r = pulihkan(D, 'kota45', b.json, b.medan);
    expect(r.laga!.X).toEqual(JSON.parse(JSON.stringify(s.laga!.X))); expect(r.uMap.get(u.id)!.keluar).toBe(u.keluar); expect(r.U.map(q => q.letih)).toEqual(s.U.map(q => q.letih)); r.pikirNPC = s.pikirNPC; jalan(r, 14); expect(r.U.some(q => q.nama === 'Malang')).toBe(true); expect(r.laga!.X.selamat.length).toBe(1);
  });
  it('simpanan teater lain tidak membawa bidang kota', () => { teaterKota(); expect(bungkus(perangKota()).json).toContain('"L":{'); expect(idN('ID')).toBe(1); });
});

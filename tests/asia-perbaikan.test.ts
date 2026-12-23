/** Penjaga cacat yang pernah ditemukan di teater Asia, diuji di peta dan skenario aslinya. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { artikan } from '../src/perang/goresan';
import { PetaGL } from '../src/perang/render/peta';
import { proyeksiAsia } from '../src/perang/sim/teater-asia';
import { NEGARA, SKENARIO, idN, namaZaman, pasangNama, pasangTeater } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim, type Kejadian, type Korps } from '../src/perang/sim/sim';

let D: Dunia; beforeAll(() => { pasangTeater('asia'); const r = 'public/peta/asia/'; D = rakitDunia(JSON.parse(readFileSync(r + 'dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync(r + 'sel.dat')))); });
const buat = (sk: string, benih: number, pemain?: string) => { const s = new Sim(D, SKENARIO.find(q => q.id === sk)!, benih); s.pikirNPC = pikirNPC; if (pemain) { s.pemain = idN(pemain); s.N[s.pemain].pemain = true; } return s; };
const maju = (s: Sim, sampai: number, tiap?: (e: Kejadian[]) => void) => { while (s.hari < sampai) { s.langkah(.05); tiap?.(s.kej); s.kej.length = 0; } };
const kota = (n: string) => D.kota.find(k => k.n === n)!, korps = (s: Sim, n: string): Korps => s.U.find(u => u.nama === n)!, jauh = (u: Korps, n: string) => Math.hypot(u.x - kota(n).x, u.y - kota(n).y);

describe('korps pemain di seberang laut', () => {
  const SELATAN: [string, string][] = [['Divisi ke-48', 'Takao'], ['Resimen Tank ke-4', 'Takao'], ['Brigade ke-65', 'Taihoku'], ['Divisi ke-16', 'Naze'], ['Divisi ke-38', 'Kanton'], ['Detasemen Sakaguchi', 'Koror'], ['Divisi ke-2', 'Teluk Cam Ranh']];
  it('divisi pendarat Jepang menunggu di pangkalannya selama tidak diperintah, dengan atau tanpa "Tunggu perintah"', () => {
    for (const patuh of [false, true]) { const s = buat('pasifik41', 5, 'JP'); s.patuh = patuh; maju(s, 22); for (const [n, k] of SELATAN) { const u = korps(s, n); expect(u, n).toBeTruthy(); expect(jauh(u, k), `${n} ${patuh}`).toBeLessThan(260); expect(u.keadaan, n).not.toBe('laut'); } }
  }, 40000);
  it('sesudah mendarat korpsnya tinggal di tempat pendaratan', () => {
    const s = buat('pasifik41', 5, 'JP'), p = s.siasat!.jalur(kota('Takao'), kota('Aparri'))!, uu = ['Divisi ke-48', 'Resimen Tank ke-4'].map(n => korps(s, n)); expect(s.serang(s.pemain, p, uu.map(u => u.id), 'darat')).toBeTruthy();
    maju(s, 34); for (const u of uu) { expect(s.uMap.has(u.id)).toBe(true); expect(u.keadaan).not.toBe('laut'); expect(jauh(u, 'Aparri')).toBeLessThan(450); }
  }, 30000);
});

describe('garis depan Asia', () => {
  it('pulau yang disapu tidak berkedip bolak-balik', () => {
    const s = buat('pasifik41', 3, 'UK'), M = s.M, asli = M.pindah.bind(M), akhir = new Map<number, [number, number]>(); let balik = 0;
    M.pindah = (i: number, ke: number, h: number, u: number) => { const d = M.milik[i]; if (s.musuh(d, ke)) { const q = akhir.get(i); if (q && q[0] === ke && s.hari - q[1] < 2) balik++; akhir.set(i, [d, s.hari]); } asli(i, ke, h, u); };
    maju(s, 60); expect(balik).toBeLessThan(50);
  }, 40000);
  it('korps yang berbekal dan tidak didekati lawan tidak pernah tertawan', () => {
    for (const benih of [1, 21]) {
      const s = buat('tiongkok37', benih, 'CN'), asli = s.musnah.bind(s), salah: string[] = [];
      s.musnah = (u, cara) => { if (cara === 'tawan' && u.sup > .8 && !s.U.some(v => s.musuh(u.nat, v.nat) && v.keadaan !== 'laut' && Math.hypot(v.x - u.x, v.y - u.y) < 100)) salah.push(`${u.nama} ${u.x | 0},${u.y | 0} hari ${s.hari | 0}`); asli(u, cara); };
      maju(s, 150); expect(salah).toEqual([]);
    }
  }, 60000);
  it('pelabuhan yang direbut melebar, tidak tertinggal sebagai satu titik', () => {
    const s = buat('pasifik41', 3, 'UK'); maju(s, 80); const g = D.gw; for (const n of ['Balikpapan', 'Manado']) { const k = kota(n), o = s.M.milik[k.s]; expect(NEGARA[o].kode, n).toBe('JP'); let c = 0; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (D.walk[k.s + y * g + x] && s.kawan(o, s.M.milik[k.s + y * g + x])) c++; expect(c, n).toBeGreaterThan(8); }
  }, 40000);
});

describe('rencana dan kota', () => {
  it('rute semua pendaratan menyentuh darat sekali saja: tidak ada selat di ruas pedalamannya', () => {
    for (const sk of ['tiongkok37', 'pasifik41']) {
      const s = buat(sk, 3), A = s.siasat!; for (const r of TEATER_RENCANA()) {
        if (r.darat || r.antar || r.sungai) continue; const a = kota(r.dari), e = kota(r.ke); if (!a || !e) continue; const p = A.jalur(a, e, r.lanjut); expect(p, r.nama).toBeTruthy(); let laut = false, darat = false, basah = 0;
        for (let i = 1; i < p!.length; i++) { const [ax, ay] = p![i - 1], [bx, by] = p![i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5); for (let q = 0; q < n; q++) { const c = s.sel(ax + (bx - ax) * q / n, ay + (by - ay) * q / n); if (!D.walk[c]) { if (!laut) laut = true; if (darat && Math.hypot(ax - e.x, ay - e.y) < 250) basah += 5; } else if (laut) darat = true; } }
        expect(basah, `${sk} ${r.nama}`).toBeLessThan(20);
      }
    }
  }, 30000);
  it('konvoi Palembang masuk lewat Sungai Musi dan kotanya jatuh pada pekan-pekan pertama 1942', () => { const s = buat('pasifik41', 3); let hari = -1; maju(s, 95, k => { for (const e of k) if (e.t === 'kota' && D.kota[e.kota].n === 'Palembang' && hari < 0) hari = s.hari; }); expect(hari).toBeGreaterThan(55); expect(hari).toBeLessThan(90); }, 40000);
  it('Tiongkok utara 1937: Kalgan, Paoting, dan Taiyuan jatuh sebelum akhir tahun', () => { const s = buat('tiongkok37', 3), jatuh = new Set<string>(); maju(s, 150, k => { for (const e of k) if (e.t === 'kota' && NEGARA[e.ke].kode === 'JP') jatuh.add(D.kota[e.kota].n); }); for (const n of ['Kalgan', 'Paoting', 'Shihkiachwang', 'Taiyuan', 'Nanking']) expect(jatuh.has(n), n).toBe(true); }, 40000);
  it('serangan pemain baru tuntas bila kotanya benar-benar direbut', () => {
    const s = buat('pasifik41', 5, 'JP'), p = s.siasat!.jalur(kota('Koror'), kota('Ambon'))!; s.serang(s.pemain, p, [korps(s, 'Detasemen Kimura').id], 'darat'); const akhir: { rebut: boolean }[] = []; maju(s, 40, k => { for (const e of k) if (e.t === 'selesai' && e.nat === s.pemain) { akhir.push(e); expect(e.rebut).toBe(s.kawan(s.pemain, s.M.milik[kota('Ambon').s])); } }); if (s.M.milik[kota('Ambon').s] !== s.pemain) expect(akhir.filter(e => e.rebut)).toEqual([]);
  }, 30000);
});

describe('tujuan, basis, dan simpanan', () => {
  it('diam saja sampai Agustus 1945 tidak menang bila pusat perlawanannya sudah jatuh', () => {
    const s = buat('tiongkok37', 3, 'CN'), G = s.sk.menang!.CN; expect(G.pegang!.length).toBeGreaterThan(2); s.hari = (Date.parse('1945-08-16') - s.mulai.getTime()) / 864e5; const k = kota(G.pegang![0]); s.M.pindah(k.s, idN('JP'), 0, 1); (s as unknown as { cekAkhir(): void }).cekAkhir(); expect(s.usai).toBeNull(); s.M.pindah(k.s, idN('CN'), 0, 1); (s as unknown as { cekAkhir(): void }).cekAkhir(); expect(s.usai).toBe(true);
  });
  it('pemain komunis bisa melatih satuan kecilnya dalam bulan-bulan pertama', () => { const s = buat('tiongkok37', 3, 'CP'), cp = s.pemain, awal = s.U.filter(u => u.nat === cp).length; let bisa = 0; maju(s, 100, () => { if (s.rekrut(cp, 'inf')) bisa++; }); expect(bisa).toBeGreaterThan(0); expect(s.U.filter(u => u.nat === cp).length).toBeGreaterThan(awal); expect(Math.min(...s.U.filter(u => u.nat === cp).map(u => u.men0))).toBeLessThan(16000); }, 30000);
  it('permintaan jalan kepada Thailand menunggu jawaban pemain', () => {
    for (const ya of [true, false]) { const s = buat('pasifik41', 3, 'TH'); let tanya = false; maju(s, 1.5, k => { if (k.some(e => e.t === 'minta')) tanya = true; }); expect(tanya).toBe(true); s.siasat!.jawab(ya); expect(s.kawan(idN('TH'), idN('JP'))).toBe(ya); expect(s.musuh(idN('TH'), idN('JP'))).toBe(!ya); }
  });
  it('serah terima tanah yang belum selesai ikut tersimpan', () => {
    const s = buat('tiongkok37', 5, 'JP'); while (s.M.daftarAlih.length < 600 && s.hari < 210) { s.langkah(.05); s.kej.length = 0; } const n = s.M.daftarAlih.length; expect(n).toBeGreaterThan(500); const b = bungkus(s), t = pulihkan(D, 'tiongkok37', b.json, b.medan); t.pikirNPC = pikirNPC; expect(t.M.daftarAlih.length).toBe(n); maju(t, t.hari + 5); expect(t.M.daftarAlih.length).toBeLessThan(20); expect(t.siasat!.X.lebur).toEqual([]);
  }, 40000);
});
const TEATER_RENCANA = () => pasangTeater('asia').khusus!.rencana!;

describe('tulisan dan peta', () => {
  it('Siam berganti nama menjadi Thailand pada tanggalnya, dan skenario 1941 selalu Thailand', () => {
    const a = SKENARIO.find(q => q.id === 'tiongkok37')!, b = SKENARIO.find(q => q.id === 'pasifik41')!, i = idN('TH'); expect(pasangNama(a, new Date('1938-01-01'))).toBe(''); expect(NEGARA[i].nama).toBe('Siam'); expect(pasangNama(a, new Date('1939-06-24'))).toContain('Thailand'); expect(NEGARA[i].nama).toBe('Thailand');
    pasangNama(a, new Date('1938-01-01')); expect(pasangNama(b, new Date('1941-12-08'))).toBe(''); expect(NEGARA[i].nama).toBe('Thailand'); expect(namaZaman(a, i, new Date('1937-07-07'))).toBe('Siam');
  });
  it('jatuhnya Manila tidak disebut sebagai Amerika Serikat yang menyerah', () => { for (const k of ['US', 'UK']) { const m = NEGARA[idN(k)]; expect(m.pemerintah).toBeTruthy(); expect(m.tentara).toMatch(/^Pasukan/); } });
  it('contoh pertama tiap negara utama bisa dijalankan', () => {
    for (const sk of ['tiongkok37', 'pasifik41']) { const k = SKENARIO.find(q => q.id === sk)!; for (const [n, j] of Object.entries(k.ajar!)) { const s = buat(sk, 3, n); maju(s, .46); if ('garis' in j) { const a = artikan(s, j.garis.map(q => proyeksiAsia(q[0], q[1])), { tahan: true, kelompok: null, halus: 10 }); expect(a.sebab, `${sk} ${n}`).toBe(''); expect(a.unit.length).toBeGreaterThan(0); } else if ('ke' in j) { expect(s.musuh(s.pemain, s.M.milik[kota(j.ke).s]), `${sk} ${n}`).toBe(true); if (j.dari) expect(s.kawan(s.pemain, s.M.milik[kota(j.dari).s])).toBe(true); } } }
  });
  it('sapuan pendudukan sampai ke layar pada bingkai yang sama', () => {
    // hanya bagian penyalinan ke tekstur; kartu grafisnya diganti tiruan
    const s = buat('pasifik41', 3), n = D.n, g = D.gw, P = Object.create(PetaGL.prototype) as Record<string, unknown> & { unggah: PetaGL['unggah'] }; const b32 = new Uint32Array(n), isian = new Uint8Array(n); for (let i = 0; i < n; i++) isian[i] = D.walk[i];
    Object.assign(P, { hilang: false, penuh: false, D: s.D, b32, isian, bAwal: new Int32Array(n).fill(-1), bLanjut: new Int32Array(n).fill(-1), xa: new Int32Array(D.gh).fill(g), xb: new Int32Array(D.gh).fill(-1), gilir: 0, ke: 0, keS: 0, kirim: () => undefined });
    P.unggah(s.M, s.hari, true); while (!s.menyapu || !s.N[idN('NL')].lemah) { s.langkah(.05); s.kej.length = 0; if (s.hari > 120) break; } expect(s.N[idN('NL')].lemah).toBeGreaterThan(0); P.unggah(s.M, s.hari, true);
    let terburuk = 0; for (let f = 0; f < 40; f++) { s.langkah(.05); s.langkah(.05); s.kej.length = 0; P.unggah(s.M, s.hari, false, s.menyapu); let beda = 0; for (let i = 0; i < n; i++) if (isian[i] && (b32[i] & 255) !== s.M.milik[i]) beda++; terburuk = Math.max(terburuk, beda); } expect(terburuk).toBe(0);
  }, 40000);
});

describe('tujuan yang menuntut perbuatan', () => {
  it('Thailand yang menolak memberi jalan sungguh diserang, dan Bangkok yang tidak dibela jatuh', () => {
    const s = buat('pasifik41', 3, 'TH'); while (!s.siasat!.X.minta && s.hari < 5) maju(s, s.hari + .1); s.siasat!.jawab(false); expect(s.musuh(idN('JP'), idN('TH'))).toBe(true); while (s.usai === null && s.hari < 75) maju(s, s.hari + 1); expect(s.usai).toBe(false);
  }, 60000);
  it('tujuan negara utama Asia tidak tercapai hanya dengan menunggu tanggalnya', () => {
    for (const sk of ['tiongkok37', 'pasifik41']) { const k = SKENARIO.find(q => q.id === sk)!; for (const n of k.main!) { const G = k.menang![n]; expect(G, `${sk} ${n}`).toBeTruthy(); expect(G.kota.length + (G.pegang?.length ?? 0), `${sk} ${n}`).toBeGreaterThan(0); for (const q of [...G.kota, ...G.pegang ?? [], ...G.hadir ?? []]) expect(kota(q), q).toBeTruthy(); } }
  });
});

/** Pemeriksa skenario Nusantara 1942: nama kota, letak satuan, rencana, bala bantuan, komando, peran, kabar, dan sebuah perang singkat di peta aslinya. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { rakitDunia } from '../src/perang/sim/dunia';
import { cariKota } from '../src/perang/sim/khusus';
import { pimpin } from '../src/perang/sim/komando';
import { NEGARA, SKENARIO, TEATER, idN, type Letak } from '../src/perang/sim/negara';
import { pikirNPC } from '../src/perang/sim/npc';
import { hasilUmum, pasangPeran } from '../src/perang/sim/peran';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim } from '../src/perang/sim/sim';
import { TEATER_ASTENG as T } from '../src/perang/sim/teater-asteng';

const P = 'public/peta/asteng/', meta = JSON.parse(readFileSync(P + 'dunia.json', 'utf8')), raw = new Uint8Array(gunzipSync(readFileSync(P + 'sel.dat')));
const D = rakitDunia(meta, raw), SK = T.skenario[0], X = T.khusus!, KODE = T.negara.map(n => n.kode), kota = (n: string) => cariKota(D, n);
const awal = (n: string) => D.awal[SK.tahun].milik[kota(n)!.s], tgl = (t: string) => Date.parse(t + 'T00:00:00Z');
const perang = (benih: number, siapa?: string, kom?: string) => { const s = new Sim(D, SK, benih); s.pikirNPC = pikirNPC; if (siapa) { s.pemain = idN(siapa); s.N[s.pemain].pemain = true; if (kom) pimpin(s, kom); pasangPeran(s); } return s; };
const maju = (s: Sim, hari: number) => { while (s.hari < hari && s.usai === null) { s.langkah(.05); s.kej.length = 0; } };

describe('Nusantara 1942: data', () => {
  it('terdaftar, dan urutan negaranya sama dengan peta', () => { expect(TEATER.asteng).toBe(T); expect(SKENARIO.some(q => q.id === SK.id)).toBe(true); expect(KODE).toEqual(meta.negara?.map((q: { k?: string } | string) => typeof q === 'string' ? q : q.k) ?? KODE); });
  it('satuan bernama, tidak ganda, dan berdiri di kota milik sendiri atau sekutunya', () => {
    const kubu = (k: string) => [...SK.blok.poros, 'PT'].includes(k) ? 1 : 2, nama = new Set<string>(), salah: string[] = [];
    for (const [k, l] of Object.entries(SK.letak as Record<string, Letak[]>)) for (const u of l) { if (!u.nama || nama.has(u.nama)) salah.push('nama ' + u.nama); nama.add(u.nama!); const q = kota(u.kota); if (!q) salah.push('kota ' + u.kota); else if (kubu(KODE[awal(u.kota)]) !== kubu(k)) salah.push(`${u.nama} di ${u.kota} milik ${KODE[awal(u.kota)]}`); }
    expect(salah).toEqual([]);
  });
  it('kota rencana, peran, udara, pelabuhan, ladang, dan ibu kota ada di peta', () => {
    const n = new Set<string>(), Q = X.pulau!; for (const r of X.rencana!) { n.add(r.dari); n.add(r.ke); if (r.lanjut) n.add(r.lanjut); r.sesudah?.forEach(k => n.add(k)); }
    for (const p of Object.values(SK.peran!)) for (const t of p.tempat) n.add(t.kota); for (const l of [...Q.udara!.lapangan, ...Q.ladang!]) if (l.kota) n.add(l.kota); for (const p of Q.ungsi!.pelabuhan) n.add(p.kota); for (const l of Object.values(X.ibu!)) l.forEach(k => n.add(k)); Object.values(SK.ibu!).forEach(k => n.add(k)); Object.keys(Q.kepung!.kota!).forEach(k => n.add(k));
    expect([...n].filter(k => !kota(k))).toEqual([]);
  });
  it('tanggal rencana, bala bantuan, dan kabar jatuh di dalam perang, dan satuan rencana memang ada', () => {
    const satuan = [...(SK.letak as Record<string, Letak[]>).JP, ...X.peristiwa!.filter(p => p.t === 'susun' && p.a === 'JP').flatMap(p => p.satuan!)].map(u => u.nama!);
    for (const r of X.rencana!) { expect(tgl(r.tgl), r.nama).toBeGreaterThanOrEqual(tgl(SK.mulai!)); expect(tgl(r.tgl), r.nama).toBeLessThan(tgl('1942-06-01')); for (const a of r.satuan!.split('|')) expect(satuan.some(s => s.startsWith(a)), `${r.nama}: ${a}`).toBe(true); }
    for (const p of X.peristiwa!) { expect(tgl(p.tgl!), p.id).toBeGreaterThanOrEqual(tgl(SK.mulai!)); for (const u of p.satuan ?? []) expect(kota(u.kota), u.nama).toBeTruthy(); if (p.t === 'kabar') expect(p.teks!.length, p.id).toBeGreaterThan(20); }
    expect(new Set(X.peristiwa!.map(p => p.id)).size).toBe(X.peristiwa!.length);
  });
  it('tulisannya netral dan catatan sejarahnya lengkap', () => { const t = JSON.stringify([SK, X.peristiwa, T.komando]); expect(t).not.toMatch(/\b(penjajah|biadab|heroik|gemilang|pengecut|musuh)\b/i); expect(t).not.toMatch(/—/); expect(SK.catatan!.latar.length).toBeGreaterThan(1); expect(SK.catatan!.penutup.length).toBeGreaterThan(2); expect(SK.catatan!.sumber!.length).toBeGreaterThan(80); });
  it('tiap komando punya satuan dan tujuan', () => { for (const [k, l] of Object.entries(T.komando!)) for (const c of l) { const s = perang(1, k, c.id); expect(s.komando!.satuan().length, k + c.id).toBeGreaterThan(3); expect(s.peran?.babak()?.teks, k + c.id).toBeTruthy(); } });
});

describe('Nusantara 1942: jalannya', () => {
  it('Tarakan jatuh pada hari-hari pertama, konvoi Singapura tiba, dan tidak ada satuan berjalan di laut', () => {
    const s = perang(3); maju(s, 14); expect(NEGARA[s.M.milik[kota('Tarakan')!.s]].kode).toBe('JP'); const u = s.U.find(q => q.nama === 'Brigade Britania ke-53'); expect(u).toBeTruthy(); expect(NEGARA[s.M.milik[kota('Singapura')!.s]].kode).toBe('UK');
    for (const q of s.U) { const c = s.sel(q.x, q.y); expect(D.jenis[c] !== 0 || s.berlayar(q), q.nama).toBe(true); }
  }, 30000);
  it('bala bantuan yang disebut rencana komandonya langsung dipegang pemain', () => { const s = perang(1, 'JP', 'hindia'); maju(s, 35); expect(s.komando!.satuan().map(u => u.nama)).toEqual(expect.arrayContaining(['Divisi ke-38, Resimen ke-229', 'Divisi ke-2, Resimen ke-4'])); }, 40000);
  it('simpanan di tengah perang dilanjutkan sama persis', () => {
    const s = perang(2, 'NL', 'jawa'); maju(s, 8); const z = bungkus(s), a = pulihkan(D, SK.id, z.json, z.medan), b = pulihkan(D, SK.id, z.json, z.medan); a.pikirNPC = b.pikirNPC = pikirNPC; maju(a, 11); maju(b, 11);
    const sidik = (q: Sim) => q.U.map(u => [u.nama, u.x, u.y, u.org, u.men, !!u.jenderal]); expect(sidik(a)).toEqual(sidik(b)); expect(a.komando!.X.id).toBe('jawa'); expect(hasilUmum(a)!.satuanIkut).toBeGreaterThan(10);
  }, 40000);
});

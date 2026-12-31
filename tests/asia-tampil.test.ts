/** Tampilan teater Asia: lapisan peta menurut tahun, petak rel pengganti, dan tulisan layar pilih perang serta negara. */
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { duniaTahun, rakitDunia } from '../src/perang/sim/dunia';
import { SKENARIO, TEATER, cariSkenario, pasangTeater } from '../src/perang/sim/negara';
import { FOKUS, TENTANG, bingkaiNegara, bukaDi, diserangAwal, kisah } from '../src/perang/ui/teater';

const dir = (t: string) => fileURLToPath(new URL(`../public/peta/${t}`, import.meta.url)), muat = (t: string) => rakitDunia(JSON.parse(readFileSync(`${dir(t)}dunia.json`, 'utf8')), new Uint8Array(gunzipSync(readFileSync(`${dir(t)}sel.dat`))));
/** ukuran gambar WebP (VP8, VP8L, VP8X) */
const ukuran = (b: Buffer): [number, number] => { const k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 16383) + 1, (v >>> 14 & 16383) + 1]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };

const sama = (a: Uint8Array, b: Uint8Array) => Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.length), Buffer.from(b.buffer, b.byteOffset, b.length)) === 0;
describe('peta menurut tahun', () => {
  const D = muat('asia/');
  it('rel yang dibuka belakangan tidak ada pada 1937, dan peta dasarnya tidak ikut berubah', () => {
    const rel0 = D.rel.slice(), a = duniaTahun(D, 1937); expect(a === D).toBe(false); expect(sama(D.rel, rel0)).toBe(true); expect(duniaTahun(D, 1937) === a).toBe(true); const b = duniaTahun(D, 1941);
    let hilang = 0; for (let i = 0; i < D.n; i++) if (a.rel[i] < D.rel[i]) hilang++; expect(hilang).toBeGreaterThan(200); expect(sama(b.rel, D.rel)).toBe(true); expect(D.jalurBaru!.length).toBeGreaterThan(0);
  });
  it('Sungai Kuning 1941 mengikuti alur banjirnya', () => { const b = duniaTahun(D, 1941); let beda = 0; for (let i = 0; i < D.n; i++) if (b.sungai[i] !== D.sungai[i]) beda++; expect(beda).toBeGreaterThan(80); });
  it('petak pengganti ada untuk tiap tahun skenario dan ukurannya pas', () => { const J = D.jalurTahun!; for (const k of TEATER.asia!.skenario) { expect(J.tahun).toContain(k.tahun); const [w, h] = ukuran(readFileSync(`${dir('asia/')}jalur-${k.tahun}.webp`)); expect(w).toBe(J.petak * 8); expect(h).toBe(J.petak * Math.ceil(J.s.length / 8)); } expect(J.s.every(q => q >= 0 && q < 32 * 28)).toBe(true); });
  it('peta Eropa tidak punya lapisan tahunan', () => { const E = muat(''); expect(duniaTahun(E, 1939) === E).toBe(true); expect(E.jalurTahun).toBeUndefined(); expect(existsSync(`${dir('')}jalur-1941.webp`)).toBe(false); });
});

describe('layar pilih', () => {
  it('tiap skenario punya satu kalimat pendek, dan tiap teater punya tempat di bola dunia', () => { for (const k of SKENARIO) { const t = TENTANG[k.id]; expect(t, k.id).toBeTruthy(); expect(t.length, k.id).toBeLessThan(80); expect(t.match(/[.!?]/g)).toHaveLength(1); } for (const t of Object.values(TEATER)) expect(FOKUS[t!.id]).toBeDefined(); });
  it('tiap negara yang dianjurkan punya keterangan, dan di Asia juga bingkai peta', () => { for (const k of SKENARIO) for (const n of k.main) { expect(kisah(k.id, n), `${k.id} ${n}`).toBeTruthy(); if (k.teater === 'asia') expect(bingkaiNegara(k.id, n), `${k.id} ${n}`).toBeDefined(); } });
  it('bingkai dan kamera awal jatuh di dalam peta', () => { pasangTeater('asia'); const f = TEATER.asia!.khusus!.proyeksi, dalam = (lon: number, lat: number) => { const [x, y] = f(lon, lat); return x > 0 && y > 0 && x < 7680 && y < 6720; }; for (const k of TEATER.asia!.skenario) for (const n of TEATER.asia!.negara) { const b = bingkaiNegara(k.id, n.kode), c = bukaDi(k.id, n.kode); if (b) expect(dalam(b[0], b[1]), n.kode).toBe(true); if (c) expect(dalam(...c), n.kode).toBe(true); } pasangTeater('eropa'); });
  it('negara yang diserang pada hari pertama tidak disebut netral begitu saja', () => { pasangTeater('asia'); expect(diserangAwal(cariSkenario('pasifik41')!, 'NL')).toContain('Jepang'); expect(diserangAwal(cariSkenario('tiongkok37')!, 'NL')).toBe(''); pasangTeater('eropa'); expect(diserangAwal(cariSkenario('eropa39')!, 'TR')).toBe(''); });
});

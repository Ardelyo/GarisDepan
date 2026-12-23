import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rakitDunia, type Dunia } from '../src/perang/sim/dunia';
import { SKENARIO } from '../src/perang/sim/negara';
import { hapusSimpanan, lihatSebelumnya, lihatSimpanan, muat, simpan, simpanCepat, tukarSimpanan } from '../src/perang/sim/simpan';
import { Sim } from '../src/perang/sim/sim';
import { juta } from '../src/perang/ui/dasar';
import { JEDA_TANYA, JEDA_TENANG, Yakin } from '../src/perang/ui/yakin';

/** IndexedDB tiruan: tulisan baru berlaku saat transaksi ditutup, dan "penuh" baru gagal di sana, seperti peramban sungguhan. */
const gudang = new Map<string, unknown>(); let penuh = false;
const minta = (isi: () => unknown, sesudah: () => void) => { const r = { result: undefined as unknown, error: null, onsuccess: null as null | (() => void) }; queueMicrotask(() => { r.result = isi(); r.onsuccess?.(); sesudah(); }); return r; };
const db = { transaction: () => {
  const salin = new Map(gudang); let antre = 0, tulis = false; const t = { error: null as unknown, oncomplete: null as null | (() => void), onabort: null as null | (() => void), abort() { /* */ }, objectStore: () => ({
    get: (k: string) => op(() => salin.get(k)), put: (v: unknown, k: string) => { const c = structuredClone(v); tulis = true; return op(() => salin.set(k, c)); }, delete: (k: string) => { tulis = true; return op(() => salin.delete(k)); } }) };
  const op = (f: () => unknown) => { antre++; return minta(f, () => { if (--antre) return; if (penuh && tulis) { t.error = Object.assign(new Error('penuh'), { name: 'QuotaExceededError' }); t.onabort?.(); return; } gudang.clear(); salin.forEach((v, k) => gudang.set(k, v)); t.oncomplete?.(); }); }; return t;
} };
(globalThis as { indexedDB?: unknown }).indexedDB = { open: () => minta(() => db, () => undefined) };

let D: Dunia; beforeAll(() => { D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat')))); });
beforeEach(() => { gudang.clear(); penuh = false; });
const perang = (hari: number) => { const s = new Sim(D, SKENARIO[0], 5); s.pemain = 1; while (s.hari < hari) s.langkah(.05); return s; };

describe('tombol dua langkah', () => {
  it('ketuk ganda secepat apa pun tidak menyetujui, dan ketukan beruntun terus tertahan', () => {
    for (const jeda of [30, 100, 160, 250, 400, 650]) { const y = new Yakin(); expect(y.tekan(1000)).toBe('tanya'); expect(y.tekan(1000 + jeda)).toBe('abai'); }
    const y = new Yakin(); y.tekan(0); for (let t = 90; t < 5000; t += 90) expect(y.tekan(t)).toBe('abai');
  });
  it('ketukan yang antre di belakang bingkai berat dinilai dari saat jari menyentuh', () => { const y = new Yakin(); y.tekan(1000, 1100); expect(y.tekan(1180, 2600)).toBe('abai'); });
  it('jawaban yang tenang diterima, juga sesudah ketuk ganda', () => { const y = new Yakin(); y.tekan(0); expect(y.tekan(JEDA_TANYA + 1)).toBe('ya'); const z = new Yakin(); z.tekan(0); z.tekan(680); expect(z.tekan(680 + JEDA_TENANG - 1)).toBe('abai'); expect(z.tekan(680 + JEDA_TENANG * 2)).toBe('ya'); });
});

describe('penyimpanan perang', () => {
  it('simpanan biasa dan simpanan mendadak kembali menjadi perang yang sama', async () => {
    const s = perang(3), pemilik = [...s.M.milik];
    for (const f of [simpan, simpanCepat]) { gudang.clear(); await f(s); const t = await muat(D, (await lihatSimpanan())!); expect(t.hari).toBe(s.hari); expect(t.U.length).toBe(s.U.length); expect([...t.M.milik]).toEqual(pemilik); }
  });
  it('simpanan mendadak tidak tertimpa simpanan lama yang masih dimampatkan', async () => {
    const s = perang(1); const lambat = simpan(s); s.hari = 9; await simpanCepat(s); expect(await lambat).toBe(false); expect((await lihatSimpanan())!.hari).toBe(9);
  });
  it('simpanan yang didahului melapor belum tertulis, dan mengulanginya benar-benar menulis', async () => {
    const s = perang(1); s.hari = 7; const pertama = simpan(s), kedua = simpan(s); expect(await pertama).toBe(false); void kedua; expect(await simpan(s)).toBe(true); expect((await lihatSimpanan())!.hari).toBe(7);
  });
  it('perang baru menggeser yang lama, dan keduanya bisa bertukar tempat', async () => {
    const a = perang(2); await simpan(a); const lama = await lihatSimpanan(); const b = perang(1); await simpan(b, lama); await simpan(b);
    expect((await lihatSebelumnya())!.hari).toBe(a.hari); expect((await lihatSimpanan())!.hari).toBe(b.hari);
    await tukarSimpanan(); expect((await lihatSimpanan())!.hari).toBe(a.hari); expect((await lihatSebelumnya())!.hari).toBe(b.hari);
    await hapusSimpanan(); await tukarSimpanan(); expect((await lihatSimpanan())!.hari).toBe(b.hari); expect(await lihatSebelumnya()).toBeUndefined();
  });
  it('penyimpanan penuh dilaporkan gagal dan simpanan lama utuh', async () => {
    const a = perang(1); await simpan(a); const lama = await lihatSimpanan(); penuh = true; const b = perang(2);
    await expect(simpan(b, lama)).rejects.toMatchObject({ name: 'QuotaExceededError' }); await expect(simpanCepat(b, lama)).rejects.toMatchObject({ name: 'QuotaExceededError' }); expect((await lihatSimpanan())!.hari).toBe(a.hari);
  });
});

describe('angka pasukan', () => {
  it('nol dan bilangan kecil tidak menjadi "0 ribu"', () => { expect([0, 340, 999.7, 2500, 45000, 999600, 4020000].map(juta)).toEqual(['0', '340', '1 ribu', '2,5 ribu', '45 ribu', '1,00 juta', '4,02 juta']); });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bacaCadangan, tulisCadangan } from '../src/perang/sim/cadangan';
import { aturPihak, warnaPeta, warnaPion } from '../src/perang/render/pion';
import { NEGARA } from '../src/perang/sim/negara';
import { kuat, kunciPetunjuk, saatUbah, setel, ubah } from '../src/perang/setelan';
import type { Berkas } from '../src/perang/sim/simpan';
const isi = new Map<string, string>();
beforeEach(() => { isi.clear(); (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, v: string) => { isi.set(k, v); } }; });
afterEach(() => { aturPihak(null); });
const medan = Uint8Array.from({ length: 70_000 }, (_, i) => i * 7 & 255).buffer;
const perang: Berkas = { v: 1, sk: 'eropa39', pemain: 1, hari: 12.5, tanggal: '1939-09-13T00:00:00.000Z', json: '{"N":[],"U":[]}', medan };
describe('setelan', () => {
  it('nilai rusak kembali ke bawaan', () => { for (const v of ['99', '-1', 'x', '1.5', 'NaN']) { isi.set('gd-huruf', v); expect(setel('gd-huruf')).toBe(1); } expect(setel('gd-suara')).toBe(1); });
  it('perubahan tersimpan dan disiarkan sampai dilepas', () => { let n = 0; const lepas = saatUbah(() => { n++; }); ubah('gd-fps', 1); expect(isi.get('gd-fps')).toBe('1'); lepas(); ubah('gd-fps', 0); expect(n).toBe(1); });
  it('volume dari sunyi sampai penuh', () => { expect(kuat(0)).toBe(0); expect(kuat(10)).toBe(1); expect(kuat(5)).toBeLessThan(.5); });
  it('mengulang petunjuk tidak menghapus rekor dan setelan', () => { expect(['gd-ajar-front', 'gd-latih', 'gd-latih-kota', 'gd-tanda', 'gd-kota-gores'].every(kunciPetunjuk)).toBe(true); expect(['gd-rekor-DE', 'gd-tema', 'gd-bahasa', 'gd-suara'].some(kunciPetunjuk)).toBe(false); });
  it('warna pihak menggantikan warna negara, dan kembali lagi', () => {
    const asli = warnaPeta(1, 0), pion = warnaPion(1); expect(asli).toBe(NEGARA[1].w[0]); expect(aturPihak(NEGARA.map((_, i) => i === 1 ? 0 : 2))).toBe(true); expect(aturPihak(NEGARA.map((_, i) => i === 1 ? 0 : 2))).toBe(false);
    const biru = parseInt(warnaPeta(1, 0).slice(1), 16), jingga = parseInt(warnaPeta(2, 0).slice(1), 16); expect(biru & 255).toBeGreaterThan(biru >> 16); expect(jingga >> 16).toBeGreaterThan(jingga & 255); aturPihak(null); expect(warnaPeta(1, 0)).toBe(asli); expect(warnaPion(1)).toEqual(pion);
  });
});
describe('cadangan', () => {
  it('kembali utuh', () => { const c = bacaCadangan(tulisCadangan({ kini: perang, setelan: { 'gd-tema': '2' } })); expect(c.dulu).toBeUndefined(); expect(c.setelan).toEqual({ 'gd-tema': '2' }); expect({ ...c.kini, medan: 0 }).toEqual({ ...perang, medan: 0 }); expect(new Uint8Array(c.kini!.medan)).toEqual(new Uint8Array(medan)); });
  it('membuang setelan asing', () => { const c = bacaCadangan(tulisCadangan({ setelan: { 'gd-tema': '1', lain: 'x', 'gd-<b>': 'x', 'gd-coba': '3', 'gd-panjang': 'x'.repeat(65) } })); expect(c.setelan).toEqual({ 'gd-tema': '1' }); });
  it.each([['bukan json', 'halo'], ['jenis lain', '{"jenis":"lain","v":1}'], ['null', 'null'], ['skenario asing', tulisCadangan({ kini: { ...perang, sk: 'zz' }, setelan: {} })], ['pemain asing', tulisCadangan({ kini: { ...perang, pemain: 999 }, setelan: {} })], ['isi rusak', tulisCadangan({ kini: { ...perang, json: '{}' }, setelan: {} })], ['tanggal rusak', tulisCadangan({ kini: { ...perang, tanggal: 'x' }, setelan: {} })]])('menolak %s', (_, t) => { expect(() => bacaCadangan(t)).toThrow(); });
});

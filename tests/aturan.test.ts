import { beforeEach, describe, expect, it } from 'vitest';
import { bintang, catatBintang, jumlahBintang, kunciMisi } from '../src/perang/kemajuan';
import { simp } from '../src/perang/setelan';
import { idN, cariSkenario } from '../src/perang/sim/negara';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { Sim } from '../src/perang/sim/sim';
import { ATURAN, bacaAturan, jumlahUbah, keAturan } from '../src/perang/ui/aturan';
import { dunia } from './bantu-misi';
const biasa = () => ATURAN.map(p => p.biasa);
const kosong = new Map<string, string>();
beforeEach(() => { kosong.clear(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kosong.get(k) ?? null, setItem: (k: string, v: string) => void kosong.set(k, v), removeItem: (k: string) => void kosong.delete(k), key: (i: number) => [...kosong.keys()][i] ?? null, get length() { return kosong.size; } }; });

describe('perang bebas', () => {
  it('aturan yang semuanya biasa berarti tanpa aturan', () => { expect(keAturan(biasa(), false)).toBeNull(); expect(jumlahUbah(biasa(), false)).toBe(0); });
  it('di pertempuran kota hanya aturan yang berlaku yang dihitung', () => { const v = biasa(); v[1] = 2; v[3] = 2; v[4] = 1; expect(keAturan(v, true)).toBeNull(); expect(keAturan(v, false)).toMatchObject({ berani: 1.35, bala: 1.6, bebas: true }); });
  it('simpanan setelan yang rusak kembali ke biasa', () => { simp.set('gd-aturan', '9x'); expect(bacaAturan()).toEqual(biasa()); simp.set('gd-aturan', '210000'); expect(bacaAturan()).toEqual([2, 1, 0, 0, 0, 0]); });
  it('pasukan awal hanya mengubah pasukan pemain, dan aturannya ikut tersimpan', () => {
    const k = cariSkenario('timur41')!, s = new Sim(dunia(k.teater), k, 3); s.pemain = idN('FI'); s.N[s.pemain].pemain = true; const jumlah = (p: boolean) => s.U.reduce((a, u) => a + ((u.nat === s.pemain) === p ? u.men : 0), 0), a = jumlah(true), b = jumlah(false);
    const v = biasa(); v[2] = 2; v[5] = 3; s.pasangAturan(keAturan(v, false)!); expect(jumlah(true) / a).toBeCloseTo(1.3, 1); expect(jumlah(false)).toBe(b); const q = bungkus(s), t = pulihkan(s.D, k.id, q.json, q.medan); expect(t.aturan).toEqual(s.aturan); expect(t.aturan!.warna).toBe(3);
  });
});
describe('bintang', () => {
  it('bintang lama tidak hilang, dan misi berikutnya terbuka sesudah tujuan utamanya tercapai', () => {
    expect(kunciMisi('vyborg')).toBeUndefined(); expect(kunciMisi('tobruk')?.id).toBe('vyborg'); expect(catatBintang('vyborg', { menang: false, bintang: [false, false, false], hari: 3 })).toEqual([false, false, false]); expect(kunciMisi('tobruk')?.id).toBe('vyborg');
    expect(catatBintang('vyborg', { menang: true, bintang: [true, false, true], hari: 9 })).toEqual([true, false, true]); expect(kunciMisi('tobruk')).toBeUndefined(); expect(catatBintang('vyborg', { menang: true, bintang: [true, true, false], hari: 9 })).toEqual([false, true, false]); expect(jumlahBintang('vyborg')).toBe(3);
  });
  it('isi yang rusak dibaca sebagai belum ada', () => { simp.set('gd-misi-vyborg', '1<b>'); expect(bintang('vyborg')).toEqual([false, false, false]); });
});

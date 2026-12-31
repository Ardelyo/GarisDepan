import { describe, expect, it } from 'vitest';
import { MISI, OPERASI, sesudah } from '../src/perang/sim/daftar-misi';
import { BENIH_MISI, JalanMisi } from '../src/perang/sim/misi';
import { TEATER, cariSkenario, pasangTeater } from '../src/perang/sim/negara';
import { daftarKomando } from '../src/perang/sim/komando';
import { saat } from '../src/perang/sim/skala';
import { bungkus, pulihkan } from '../src/perang/sim/simpan';
import { dunia, siapkan } from './bantu-misi';
const misi = (id: string) => MISI.find(m => m.id === id)!;

describe('daftar misi', () => {
  it('tiap misi punya skenario, negara, komando, kota, dan tanggal yang benar-benar ada', () => {
    expect(new Set(MISI.map(m => m.id)).size).toBe(MISI.length);
    for (const m of MISI) {
      const k = cariSkenario(m.sk)!; expect(k, m.id).toBeTruthy(); pasangTeater(k.teater); expect(TEATER[k.teater]!.negara.some(n => n.kode === m.negara), m.id).toBe(true);
      if (m.komando) expect(daftarKomando(m.negara, m.sk).some(q => q.id === m.komando), m.id).toBe(true);
      expect(m.id).toMatch(/^[a-z0-9-]{1,40}$/); expect(m.tujuan).toHaveLength(3); expect(m.tujuan[0].s.j, m.id).not.toBe('hemat');
      for (const { s, teks } of m.tujuan) {
        expect(teks.length, teks).toBeLessThan(60); if (s.j === 'hemat') continue; expect(saat(s.sampai), teks).toBeGreaterThan(Date.parse(k.mulai));
        if (s.j === 'rebut' || s.j === 'pegang') for (const n of s.kota) expect(dunia(k.teater).kota.some(q => q.n === n), `${m.id}: ${n}`).toBe(true);
      }
    }
  });
  it('urutan misi berhenti di akhir operasinya', () => { for (const o of OPERASI) { expect(sesudah(o.misi[0].id)).toBe(o.misi[1]); expect(sesudah(o.misi[o.misi.length - 1].id)).toBeUndefined(); } });
});

describe('jalannya misi', () => {
  it('tujuan utama yang gagal mengakhiri misi tanpa bintang', () => {
    const s = siapkan(misi('vyborg'), BENIH_MISI), q = s.misi!; expect(q.keadaan(0)).toBeNull(); s.hari = 40; q.cek(); expect(s.usai).toBe(false); expect(q.X.hasil).toMatchObject({ menang: false, bintang: [false, false, false] });
  });
  it('kota yang lepas masih boleh direbut kembali selama tenggangnya', () => {
    const s = siapkan(misi('helsinki'), BENIH_MISI), q = s.misi!, k = s.D.kota.find(c => c.n === 'Helsinki')!, asal = s.M.milik[k.s], lawan = s.N.findIndex((n, i) => i > 0 && n.hidup && s.musuh(i, s.pemain));
    s.hari = 5; s.M.milik[k.s] = lawan; q.cek(); expect(s.usai).toBeNull(); expect(q.genting()).toBe(4); s.hari = 7; s.M.milik[k.s] = asal; q.cek(); expect(q.genting()).toBeNull();
    s.M.milik[k.s] = lawan; s.hari = 8; q.cek(); s.hari = 12; q.cek(); expect(s.usai).toBe(false);
  });
  it('sesudah tujuan utama tercapai pemain boleh berhenti, dan yang belum pasti tidak dihitung', () => {
    const s = siapkan(misi('malaya'), BENIH_MISI), q = s.misi!; q.selesaikan(); expect(s.usai).toBeNull(); q.X.pasti[0] = true; q.X.pasti[1] = true; q.selesaikan(); expect(s.usai).toBe(true); expect(q.X.hasil!.bintang).toEqual([true, true, false]);
  });
  it('simpanan membawa misi, dan simpanan tanpa misi tetap terbuka', () => {
    const s = siapkan(misi('singapura'), BENIH_MISI); for (let i = 0; i < 60; i++) s.langkah(.05); s.misi!.X.pasti[1] = false; const b = bungkus(s), t = pulihkan(s.D, s.sk.id, b.json, b.medan);
    expect(t.misi).toBeInstanceOf(JalanMisi); expect(t.misi!.X).toEqual(s.misi!.X); expect(t.misi!.M.id).toBe('singapura'); expect(t.misi!.hilang()).toBeCloseTo(s.misi!.hilang(), 6); expect(t.komando?.X.id).toBe('malaya');
    const j = JSON.parse(b.json); delete j.Q; expect(pulihkan(s.D, s.sk.id, JSON.stringify(j), b.medan).misi).toBeNull(); j.Q = { ...s.misi!.X, id: 'tidak-ada' }; expect(pulihkan(s.D, s.sk.id, JSON.stringify(j), b.medan).misi).toBeNull();
  });
});

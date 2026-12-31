/** Tiap misi harus bisa dimenangkan pemain uji yang sederhana, dan harus gagal bila pemain diam saja. Keadaan awalnya sama dengan yang dimainkan orang. */
import { describe, expect, it } from 'vitest';
import { OPERASI } from '../src/perang/sim/daftar-misi';
import { BENIH_MISI } from '../src/perang/sim/misi';
import { mainkan } from './bantu-misi';
const OPS = ['latihan', 'surabaya'];
for (const o of OPERASI.filter(q => OPS.includes(q.id))) describe(o.nama, () => { for (const m of o.misi) {
  it(`${m.judul}: bisa dimenangkan`, () => { expect(mainkan(m, BENIH_MISI, true).menang).toBe(true); }, 60000);
  it(`${m.judul}: diam berarti kalah`, () => { expect(mainkan(m, BENIH_MISI, false).menang).toBe(false); }, 60000);
} });

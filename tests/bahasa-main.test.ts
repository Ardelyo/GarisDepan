/** Perang sungguhan dijalankan di setiap medan, dan semua kabarnya dibaca lewat kamus: teks yang baru terbentuk saat bermain tidak terlihat oleh pengumpul kode. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { luput, pakaiKamus, susunKamus, tr, trNama } from '../src/perang/bahasa/bahasa';
import { SKENARIO, TEATER } from '../src/perang/sim/negara';
const f = (n: string) => readFileSync(`src/perang/bahasa/en-${n}.txt`, 'utf8');
it('semua teks skenario, negara, dan kota punya bentuk Inggris yang utuh', () => {
  pakaiKamus('en', susunKamus(f('layar'), f('nama'), f('sejarah'))); const kal = new Set<string>();
  const kumpul = (v: unknown, k = '') => { if (typeof v === 'string') { if (/\s/.test(v) && !/^\d{4}-/.test(v) && k !== 'aksen') kal.add(v); } else if (Array.isArray(v)) v.forEach(q => kumpul(q, k)); else if (v && typeof v === 'object') for (const [n, q] of Object.entries(v)) kumpul(q, n); };
  for (const k of SKENARIO) kumpul({ ...k }); luput.clear(); const kata = /\b(yang|dan|di|dari|untuk|dengan|masih|sudah|belum|tidak|akan|pasukan|menuju|direbut|terkepung|serangan|orang|pada|itu)\b/;
  expect([...kal].map(tr).filter(t => kata.test(t))).toEqual([]);
  for (const T of Object.values(TEATER)) for (const n of T!.negara) expect(trNama(n.nama)).not.toMatch(kata); pakaiKamus('id', null);
});

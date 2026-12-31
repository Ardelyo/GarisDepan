import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { baca, luput, pakaiKamus, susunKamus, tr, trNama } from '../src/perang/bahasa/bahasa';
import { kumpul } from '../tools/bahasa/kumpul.mjs';
const f = (n: string) => readFileSync(`src/perang/bahasa/en-${n}.txt`, 'utf8');
beforeAll(() => pakaiKamus('en', susunKamus(f('layar'), f('nama'), f('sejarah'))));
afterAll(() => pakaiKamus('id', null));
/** kata umum bahasa Indonesia: bila tersisa di hasil, ada bagian yang belum diterjemahkan */
export const SISA = /\b(yang|dan|di|ke|dari|untuk|dengan|kami|kamu|masih|sudah|belum|tidak|akan|hari|pasukan|garis|menuju|direbut|jatuh|terkepung|lawan|musuh|serangan|pendaratan|bala|bantuan|lewat|dekat|siap|perang|kota|laut|teluk|selat|lapangan|sejarah|menurut)\b/i;
/** pesan galat untuk pengembang, nama kelas CSS, dan daftar kode satuan: tidak pernah tampil */
const DALAM = /^perang rusak$|^garis bahaya$|tidak dikenal$|tidak ada$|tidak tersedia$|tidak termuat$|belum pulih$|^akhir kota|^KOTA$|\||^Garis\nDepan$/;
/** nama asli yang kebetulan memuat kata umum */
const NAMA = /Kota (Bharu|Agung|Tinggi)|Teluk Anson|Garis Depan/g;
describe('kamus Inggris', () => {
  it('isian tiap terjemahan sama dengan aslinya', () => {
    const salah: string[] = [];
    for (const n of ['layar', 'nama', 'sejarah']) for (const [a, b] of baca(f(n))) { const q = (t: string) => [...new Set([...t.matchAll(/\{(\d)/g)].map(m => m[1]))].sort().join(); if (q(a) !== q(b) || !b.trim()) salah.push(a); }
    expect(salah).toEqual([]);
  });
  it('tidak ada kalimat di kode yang tertinggal', () => {
    const sisa: string[] = [];
    for (const [t, dari] of kumpul()) { if (DALAM.test(t) || !/\s/.test(t) && !/^\p{Lu}/u.test(t)) continue; const contoh = t.replace(/\{(\d)\}/g, (_, i) => ['Berlin', 'Tokyo', '5', '7'][+i] ?? '3'), h = tr(contoh); if (SISA.test(h.replace(NAMA, ''))) sisa.push(`${dari}: ${t} -> ${h}`); }
    expect(sisa).toEqual([]);
  });
  it.each([
    ['4,02 juta', '4.02 million'], ['1.200', '1,200'], ['1 hari', '1 day'], ['3 hari', '3 days'], ['10 November 1945', '10 November 1945'], ['15 Agustus 1942, pagi', '15 August 1942, morning'],
    ['Kota-kota inti jatuh dan garis tidak bisa dipulihkan.', 'The core cities have fallen and the line cannot be restored.'], ['Mati', 'Off'], ['Mati jatuh', 'Mati has fallen'],
    ['Divisi India ke-11', '11th Indian Division'], ['Korps Infanteri IV', 'IV Infantry Corps'], ['12 pasukan Jerman terkepung', '12 German troops surrounded'], ['1 batalion selamat keluar, 3 masih di dalam kota.', '1 battalion got out safely, 3 still in the city.'],
    ['Serangan ke Kanton tertahan', 'Attack on Canton held up'], ['1,2 dari 3,4 km', '1.2 of 3.4 km'], ['Batalion', 'Battalion'],
    ['Korps Infanteri XVIII menerobos kepungan', 'XVIII Infantry Corps breaks out of the pocket'], ['Garnisun Tarakan menyebar ke hutan', 'Tarakan Garrison scatters into the forest'], ['TKR Sektor Tengah terkepung di Krembangan', 'TKR Central Sector surrounded at Krembangan'], ['Sayap kiri kami terbuka.', 'Our left flank is open.'],
    ['Kembali ke perang Uni Soviet di Eropa, 3 Mei 1942', 'Return to the war as Soviet Union in Europe, 3 May 1942'], ['Kembali ke perang Jerman, 3 Mei 1942', 'Return to the war as Germany, 3 May 1942'],
    ['Korps baru muncul di kota besarmu dan berangkat sendiri ke garis.', 'A new corps appears in your large cities and heads for the line on its own.'], ['Divisi lelah', 'Tired division'], ['Korps', 'Corps'], ['2 batalion terkepung', '2 battalions surrounded'], ['1 batalion terkepung', '1 battalion surrounded'], ['3 korps', '3 corps'], ['Pemerintah Hindia Belanda pindah ke Bandung', 'The Dutch East Indies government moves to Bandung'],
  ])('%s', (a, b) => expect(tr(a)).toBe(b));
  it('nama tempat dan laut', () => { expect(trNama('Teluk Batavia')).toBe('Batavia Bay'); expect(trNama('Laut Jawa')).toBe('Java Sea'); expect(trNama('Mati')).toBe('Mati'); expect(trNama('Tanjung Priok')).toBe('Tanjung Priok'); });
  it('bahasa Indonesia tidak menyentuh apa pun', () => { pakaiKamus('id', null); expect(tr('1.200')).toBe('1.200'); pakaiKamus('en', susunKamus(f('layar'), f('nama'), f('sejarah'))); void luput; });
});

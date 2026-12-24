import { createHash, webcrypto } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error alat build tanpa tipe
import { TAK_DISIMPAN } from '../tools/pwa.mjs';
// @ts-expect-error alat build tanpa tipe
import { pindai } from '../tools/kompat.mjs';

const cap = JSON.parse(readFileSync('capacitor.config.json', 'utf8')) as { server: { errorPath: string }; android: { minWebViewVersion: number } };
let dist = '', sw = '', daftar: Record<string, string> = {};
beforeAll(async () => {
  dist = mkdtempSync(join(tmpdir(), 'gd-dist-')); await build({ configFile: 'vite.config.ts', logLevel: 'silent', build: { outDir: dist, emptyOutDir: true } });
  sw = readFileSync(join(dist, 'sw.js'), 'utf8'); daftar = JSON.parse(/const DAFTAR = (\{.*\});/.exec(sw)![1]);
}, 60000);
afterAll(() => rmSync(dist, { recursive: true, force: true }));

/** Service worker hasil build dijalankan di jaringan dan gudang tiruan. */
function pasang(isiSW: string, jaring: (nama: string) => Uint8Array | null, gudang: Map<string, Response>, jendela = 1) {
  const dengar: Record<string, (e: unknown) => void> = {}, D = 'https://gd.test/main/', minta: string[] = []; let lewati = 0;
  const kotak = { match: async (k: string) => gudang.get(k)?.clone(), put: async (k: string, r: Response) => void gudang.set(k, r), keys: async () => [...gudang.keys()].map(url => ({ url })), delete: async (q: { url: string }) => gudang.delete(q.url) };
  const self = { registration: { scope: D }, addEventListener: (n: string, f: (e: unknown) => void) => { dengar[n] = f; }, skipWaiting: async () => { lewati++; }, clients: { matchAll: async () => Array(jendela).fill({}) } };
  const fetch = async (u: string) => { const n = u.slice(D.length); minta.push(n); const d = jaring(n); return d ? new Response(d as unknown as BodyInit) : new Response(null, { status: 404 }); };
  runInNewContext(isiSW, { self, caches: { open: async () => kotak, keys: async () => ['gd-v2', 'gd-berkas'], delete: async (k: string) => { hapus.push(k); } }, fetch, crypto: webcrypto, Response, Set, Uint8Array, Object, Array, Promise, Error, JSON });
  const hapus: string[] = []; const jalan = async (n: string, e: object = {}) => { let p: Promise<unknown> | undefined; dengar[n]({ waitUntil: (q: Promise<unknown>) => { p = q; }, respondWith: (q: Promise<unknown>) => { p = q; }, ...e }); return p; };
  return { jalan, minta, hapus, lewati: () => lewati, buka: (u: string) => jalan('fetch', { request: { method: 'GET', url: D + u } }) as Promise<Response | undefined> };
}
const berkas = (n: string) => { try { return new Uint8Array(readFileSync(join(dist, n))); } catch { return null; } };

describe('PWA offline', () => {
  it('daftar precache memuat setiap berkas di dist dengan hash yang benar', () => {
    const ada = readdirSync(dist, { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => statSync(join(dist, f)).isFile() && !TAK_DISIMPAN.includes(f)).sort();
    expect(Object.keys(daftar).sort()).toEqual(ada); for (const f of ada) expect(createHash('sha256').update(readFileSync(join(dist, f))).digest('hex').startsWith(daftar[f])).toBe(true);
    for (const pola of [/^index\.html$/, /masuk-.*\.js/, /klasik-.*\.js/, /klasik-.*\.css/, /\.woff2$/, /^peta\/sel\.dat$/, /^peta\/relief\.webp$/, /^peta\/asia\/sel\.dat$/, /^peta\/asia\/jalur-1937\.webp$/, /^peta\/asia\/jalur-1941\.webp$/, /^peta\/surabaya\/sel\.dat$/, /^peta\/surabaya\/kota\.webp$/, /^peta\/surabaya\/rupa\.json$/]) expect(ada.some(f => pola.test(f)), String(pola)).toBe(true);
    expect(ada.some(f => f.endsWith('.woff'))).toBe(false); expect(sw).not.toContain("'dev'");
  });
  it('kunjungan pertama menyimpan semuanya, lalu semua berkas terbaca tanpa jaringan', async () => {
    const g = new Map<string, Response>(), a = pasang(sw, berkas, g); await a.jalan('install'); expect(g.size).toBe(Object.keys(daftar).length);
    const asia = a.minta.findIndex(n => n.startsWith('peta/asia/')); expect(asia).toBeGreaterThan(0); expect(a.minta.slice(asia).every(n => n.startsWith('peta/asia/'))).toBe(true); // peta kedua diunduh paling akhir
    const mati = pasang(sw, () => null, g); for (const f of Object.keys(daftar)) expect((await (await mati.buka(f))!.arrayBuffer()).byteLength, f).toBe(statSync(join(dist, f)).size);
    expect(await (await mati.buka('?x=1#klasik'))!.text()).toContain('<title>Garis Depan'); expect(mati.minta).toEqual([]); expect(await mati.buka('lain.html')).toBeUndefined();
  });
  it('versi baru mengunduh yang berubah saja, tidak menyentuh versi lama, dan batal bila server belum selesai berganti', async () => {
    const g = new Map<string, Response>(), lama = pasang(sw, berkas, g); await lama.jalan('install');
    const peta2 = new TextEncoder().encode('{"peta":2}'), sw2 = sw.replace(daftar['peta/dunia.json'], createHash('sha256').update(peta2).digest('hex').slice(0, 32));
    const setengah = pasang(sw2, berkas, g); await expect(setengah.jalan('install')).rejects.toThrow(/tidak cocok/);
    const baru = pasang(sw2, n => n === 'peta/dunia.json' ? peta2 : berkas(n), g); await baru.jalan('install'); expect(baru.minta).toEqual(['peta/dunia.json']);
    expect(await (await baru.buka('peta/dunia.json'))!.text()).toBe('{"peta":2}'); expect(await (await lama.buka('peta/dunia.json'))!.text()).not.toBe('{"peta":2}');
    await baru.jalan('activate'); expect(g.size).toBe(Object.keys(daftar).length); expect(baru.hapus).toEqual(['gd-v2']);
  });
  it('berganti versi hanya bila tidak ada jendela lain yang sedang bermain', async () => {
    for (const [jendela, boleh] of [[1, true], [2, false]] as const) { const jawab: unknown[] = [], a = pasang(sw, berkas, new Map(), jendela); await a.jalan('message', { data: 'ganti', ports: [{ postMessage: (x: unknown) => jawab.push(x) }] }); expect(jawab).toEqual([boleh]); expect(a.lewati()).toBe(boleh ? 1 : 0); }
  });
});

describe('kecocokan WebView lama', () => {
  it('hasil build tidak memakai sintaks, API, atau CSS yang lebih baru dari minWebViewVersion', () => {
    const batas = cap.android.minWebViewVersion; expect(readFileSync('vite.config.ts', 'utf8')).toContain(`'chrome${batas}'`);
    expect((pindai(dist) as { versi: number; aman: boolean; nama: string; cuplik: string }[]).filter(t => t.versi > batas && !t.aman).map(t => `${t.versi} ${t.nama}: ${t.cuplik}`)).toEqual([]);
  });
  it('halaman galat Android ada, menyebut versi yang sama, dan ditulis dalam ES5', () => {
    const galat = readFileSync(join(dist, cap.server.errorPath), 'utf8'), utama = readFileSync('index.html', 'utf8'); expect(galat).toContain(`versi ${cap.android.minWebViewVersion} `); expect(utama).toContain(`versi ${cap.android.minWebViewVersion} `);
    for (const h of [galat, utama]) for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) expect(m[1]).not.toMatch(/=>|\b(?:const|let|class|async)\b|`|\?\./);
  });
});

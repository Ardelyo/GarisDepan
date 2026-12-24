/** Amati simulasi headless: npx vite-node tools/amati.ts <skenario> <hari> <benih> <folder> [langkah-hari] */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rakitDunia } from '../src/perang/sim/dunia';
import { NEGARA, SKENARIO } from '../src/perang/sim/negara';
import { Sim } from '../src/perang/sim/sim';
import { pikirNPC } from '../src/perang/sim/npc';
const [, , sk = 'timur41', hr = '180', bn = '3', dir = '/tmp', st = '20'] = process.argv;
const D = rakitDunia(JSON.parse(readFileSync('public/peta/dunia.json', 'utf8')), new Uint8Array(gunzipSync(readFileSync('public/peta/sel.dat'))));
const s = new Sim(D, SKENARIO.find(k => k.id === sk)!, +bn); s.pikirNPC = pikirNPC;
const rgb = NEGARA.map(n => { const c = parseInt(n.w[1].slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; });
for (const n of s.N) if (n.dIndustri > .9) console.log(NEGARA[n.id].kode, 'orang/hr', n.dOrang | 0, 'ind/hr', n.dIndustri.toFixed(2), 'slot', s.slot(n));
let next = 0, k = 0, maks = 0; const T0 = performance.now();
while (s.hari <= +hr) {
  const t = performance.now(); s.langkah(.05); maks = Math.max(maks, performance.now() - t);
  for (const e of s.kej) { if (e.t === 'runtuh') console.log(s.hari.toFixed(0), 'RUNTUH', NEGARA[e.nat].nama, '<-', NEGARA[e.oleh].nama); if (e.t === 'perang') console.log(s.hari.toFixed(0), 'PERANG', NEGARA[e.a].nama, NEGARA[e.b].nama); if (e.t === 'mendarat') console.log(s.hari.toFixed(0), 'MENDARAT', NEGARA[e.nat].nama, e.x | 0, e.y | 0); if (e.t === 'kota' && ['Minsk','Kiev','Smolensk','Moskwa','Leningrad','Kharkiv','Odessa','Paris','Warsawa','Stalingrad','Rostov na Donu','Berlin','Riga'].includes(D.kota[e.kota].n)) console.log(s.hari.toFixed(0), D.kota[e.kota].n, '->', NEGARA[e.ke].kode); if (e.t === 'kepung' && e.jiwa > 80000) console.log(s.hari.toFixed(0), 'KEPUNG', NEGARA[e.nat].kode, e.jiwa); } s.kej.length = 0;
  if (s.hari >= next) {
    next += +st; const S = 2, w = D.gw * S, h = D.gh * S, b = Buffer.alloc(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y / S) | 0) * D.gw + ((x / S) | 0); let c = D.walk[i] ? rgb[s.M.milik[i]] : [214, 226, 238]; if (s.M.diFront[i] >= 0) c = [255, 255, 255]; const q = (y * w + x) * 3; b[q] = c[0]; b[q + 1] = c[1]; b[q + 2] = c[2]; }
    for (const u of s.U) { const X = Math.round(u.x / 10 * S), Y = Math.round(u.y / 10 * S); for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const q = ((Y + yy) * w + X + xx) * 3; const c = u.keadaan === 'mundur' ? [255, 0, 255] : u.tipe === 'arm' ? [0, 0, 0] : u.op ? [250, 230, 0] : [60, 60, 60]; b[q] = c[0]; b[q + 1] = c[1]; b[q + 2] = c[2]; } }
    writeFileSync(`${dir}/${String(k++).padStart(3, '0')}.ppm`, Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), b]));
    const r = ['DE', 'SU', 'UK', 'FR', 'IT', 'PL'].map(q => NEGARA.findIndex(z => z.kode === q)).map(i => `${NEGARA[i].kode} ${s.U.filter(u => u.nat === i).length}k/${(s.jiwa(i) / 1e6).toFixed(2)}jt org${(s.U.filter(u => u.nat === i).reduce((a, u) => a + u.org, 0) / Math.max(1, s.U.filter(u => u.nat === i).length)).toFixed(2)} l${s.M.luas[i]} ops${s.O.filter(o => o.nat === i).length}`); console.log(s.hari.toFixed(0), r.join(' | '));
  }
}
console.log('ms/langkah', ((performance.now() - T0) / (s.hari / .05)).toFixed(2), 'maks', maks.toFixed(0));

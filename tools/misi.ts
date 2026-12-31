/** Ukur misi tanpa layar: npx vite-node tools/misi.ts <id,id|semua> [benih,benih] [diam|main] */
import { MISI } from '../src/perang/sim/daftar-misi';
import { mainkan } from '../tests/bantu-misi';
const [, , id = 'semua', bn = '1,2,3', cara = 'diam,main'] = process.argv;
for (const m of MISI.filter(q => id === 'semua' || id.split(',').includes(q.id))) for (const aktif of [false, true].filter(a => cara.includes(a ? 'main' : 'diam'))) console.log(m.id.padEnd(10), aktif ? 'main' : 'diam', bn.split(',').map(b => { const h = mainkan(m, +b, aktif); return `${h.menang ? 'MENANG' : 'kalah'} ${h.bintang.map(q => q ? '*' : '-').join('')} ${h.tanggal.slice(5)} ${(h.hilang * 100).toFixed(0)}%`; }).join(' | '));

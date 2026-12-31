/**
 * Rincian geografi yang hanya dibawa sebagian peta: nama laut, pulau, dan kawasan, serta penanda sumber daya.
 * Peta tanpa daftar sumber dan tanpa proyeksi (Eropa) tidak menggambar apa pun di sini.
 */
import { tr, trNama } from '../bahasa/bahasa';
import type { Dunia } from '../sim/dunia';
import { T } from '../sim/negara';
import type { Kamera } from './kamera';

export type JenisSumber = 'minyak' | 'karet' | 'timah' | 'batu bara' | 'besi' | 'beras' | 'mineral';
/** jenis di data peta -> tanda di peta dan sebutannya */
const KELOMPOK: Record<string, JenisSumber> = { minyak: 'minyak', karet: 'karet', timah: 'timah', 'batu bara': 'batu bara', besi: 'besi', baja: 'besi', beras: 'beras' };
export const ARTI_SUMBER: [JenisSumber, string, string][] = [['minyak', 'Minyak', 'Ladang dan kilang.'], ['karet', 'Karet', 'Kawasan perkebunan.'], ['timah', 'Timah', 'Tambang di Malaya, Bangka, dan sekitarnya.'], ['batu bara', 'Batu bara', 'Tambang besar di sekitar rel.'], ['besi', 'Besi dan baja', 'Tambang bijih atau pabrik baja.'], ['beras', 'Beras', 'Lumbung padi utama.'], ['mineral', 'Tambang lain', 'Wolfram, bauksit, nikel, antimon, dan sejenisnya.']];
/** [nama, bujur, lintang, ukuran px pada zoom .3, tampak dari zoom, sampai zoom, putaran derajat] */
type Nama = [string, number, number, number, number, number, number?];
const LAUT: Nama[] = [
  ['Samudra Pasifik', 138, 21, 21, 0, .9], ['Samudra Hindia', 92, -4, 21, 0, .9], ['Laut Cina Selatan', 113.6, 13.2, 17, .1, 1.2, -62], ['Laut Jepang', 134.6, 40, 16, .1, 1.2, -38], ['Laut Kuning', 123.4, 35.6, 13, .18, 1.4], ['Laut Cina Timur', 125.4, 29.2, 14, .16, 1.3, -40], ['Teluk Benggala', 88.6, 14, 17, .1, 1.1], ['Laut Andaman', 95.9, 10.6, 13, .18, 1.4, -78], ['Laut Arab', 68.5, 15, 16, .1, 1.1],
  ['Laut Filipina', 129.5, 15, 16, .13, 1.1], ['Laut Jawa', 110.6, -5.0, 14, .16, 1.4], ['Laut Sulawesi', 122.4, 3.3, 13, .18, 1.4], ['Laut Banda', 127, -5.7, 12, .2, 1.4], ['Laut Sulu', 120.4, 8.4, 12, .22, 1.4], ['Teluk Siam', 101.4, 10.2, 12, .22, 1.4, 62], ['Teluk Tonkin', 107.7, 19.6, 11.5, .26, 1.5], ['Teluk Bohai', 119.6, 38.7, 11, .3, 1.6], ['Laut Okhotsk', 145.6, 47.4, 13, .16, 1.2], ['Laut Flores', 120.6, -7.4, 11, .3, 1.6], ['Laut Timor', 127, -10.6, 12, .22, 1.4],
  ['Selat Malaka', 99.3, 4.4, 12, .3, 3, 46], ['Selat Makassar', 118.2, -1.4, 11.5, .3, 3, 74], ['Selat Taiwan', 119.2, 24.2, 11, .34, 3, -50], ['Selat Sunda', 104.9, -6.5, 11, .62, 3], ['Selat Karimata', 108.4, -1.8, 11, .5, 3, 60], ['Selat Luzon', 121.2, 20.4, 11, .42, 3], ['Selat Tsushima', 129.4, 34.2, 11, .55, 3, -48], ['Selat Bali', 114.6, -8.9, 10.5, 1.0, 3], ['Selat Lombok', 115.95, -9.1, 10.5, .85, 3], ['Selat Hainan', 110.5, 20.2, 10.5, .8, 3], ['Selat San Bernardino', 124.6, 12.9, 10.5, .85, 3], ['Selat Palk', 79.5, 9.7, 10.5, .7, 3],
];
const DARAT: Nama[] = [
  ['Sumatra', 101.9, -.6, 14, .2, 1.1, 46], ['Borneo', 114.4, .4, 15, .16, 1.1], ['Jawa', 110.2, -7.25, 13, .22, 1.0, 8], ['Sulawesi', 120.3, -2.5, 12, .26, 1.1], ['Nugini', 138.6, -4.6, 13, .16, 1.1, 14], ['Maluku', 128.6, -.1, 11, .34, 1.2], ['Timor', 125.1, -9.05, 10.5, .5, 1.5, -26], ['Nusa Tenggara', 119.6, -8.6, 10.5, .42, 1.2], ['Bangka', 106.1, -2.2, 10, .8, 2], ['Malaya', 102.5, 4.1, 12, .3, 1.1, 62], ['Luzon', 121.2, 16.9, 12, .28, 1.1], ['Visayas', 123.3, 10.9, 10.5, .42, 1.2], ['Mindanao', 124.9, 7.9, 11.5, .3, 1.1], ['Palawan', 118.6, 9.9, 10.5, .45, 1.3, -48],
  ['Burma', 95.6, 21.4, 14, .2, 1.1, 0], ['Benggala', 88.6, 24.0, 12, .28, 1.1], ['Assam', 93.6, 26.4, 11.5, .34, 1.2, -18], ['Punjab', 73.4, 31.1, 12, .28, 1.1], ['Dekkan', 77.3, 17.6, 14, .18, 1.0], ['Seilon', 80.8, 7.7, 11, .34, 1.3], ['Laos', 103.2, 18.9, 11, .36, 1.2], ['Annam', 108.0, 14.6, 11, .36, 1.2, 74], ['Tonkin', 105.0, 21.7, 11, .38, 1.2], ['Kochinchina', 106.1, 10.7, 10.5, .5, 1.4], ['Kamboja', 104.7, 12.8, 11, .36, 1.2],
  ['Korea', 127.8, 37.4, 13, .2, 1.1, 60], ['Taiwan', 120.95, 23.7, 11.5, .3, 1.2, -68], ['Hainan', 109.7, 19.15, 10.5, .42, 1.3], ['Honshu', 138.5, 36.5, 12, .28, 1.1, -30], ['Kyushu', 131, 32.6, 11, .36, 1.2], ['Shikoku', 133.5, 33.75, 10, .6, 1.4], ['Hokkaido', 143, 43.4, 12, .28, 1.1], ['Sakhalin', 142.8, 49.6, 11.5, .28, 1.1, 78], ['Ryukyu', 128.6, 27.1, 10.5, .36, 1.3, -46],
  ['Shantung', 118.4, 36.3, 11.5, .36, 1.2], ['Hopeh', 115.7, 38.1, 11, .4, 1.2], ['Honan', 113.6, 33.7, 11, .4, 1.2], ['Shensi', 109.0, 35.0, 11, .4, 1.2], ['Hupeh', 112.4, 31.2, 11, .4, 1.2], ['Hunan', 111.6, 27.6, 11, .4, 1.2], ['Kiangsi', 115.7, 27.4, 11, .4, 1.2], ['Anhwei', 117.1, 31.9, 11, .42, 1.2], ['Kiangsu', 119.8, 33.2, 11, .42, 1.2], ['Chekiang', 120.1, 28.9, 11, .42, 1.2], ['Fukien', 118.0, 25.9, 11, .4, 1.2], ['Kwangtung', 114.4, 23.9, 11, .38, 1.2], ['Kwangsi', 108.3, 23.7, 11, .38, 1.2], ['Kweichow', 106.8, 26.9, 11, .4, 1.2], ['Szechwan', 103.6, 30.6, 13, .28, 1.1], ['Yunnan', 101.6, 24.6, 13, .28, 1.1], ['Kansu', 104.3, 36.0, 11.5, .34, 1.2], ['Shansi', 112.2, 37.4, 11, .4, 1.2], ['Suiyuan', 108.6, 41.2, 11, .38, 1.2], ['Chahar', 114.6, 43.2, 11, .38, 1.2], ['Jehol', 119.2, 42.2, 11, .38, 1.2],
  ['Sikang', 100.2, 30.4, 12, .3, 1.1], ['Tsinghai', 96.6, 35.6, 13, .26, 1.1], ['Gobi', 105.6, 43.6, 14, .2, 1.1], ['Himalaya', 85.8, 28.4, 12, .24, 1.2, 14], ['Amur', 130.2, 50.6, 12, .24, 1.1], ['Primorye', 135.0, 45.6, 11, .34, 1.2, -58],
];
interface Letak { t: string; x: number; y: number; u: number; a: number; b: number; r: number; laut: boolean; /** puncak: 1 gunung, 2 gunung berapi */ puncak?: number }
const BERAIR = new Set(['laut', 'teluk', 'selat', 'danau', 'sungai']);
interface Tambang { j: JenisSumber; x: number; y: number; besar: boolean; buka: number }
type Teduh = (x0: number, y0: number, x1: number, y1: number) => number;
type Kotak = [number, number, number, number];

export class Geografi {
  private nama: Letak[] = []; private sumber: Tambang[] = [];
  pasang(D: Dunia) {
    this.nama = []; this.sumber = []; if (D.nama) { for (const q of D.nama) this.nama.push({ t: q.m ? `${q.n} ${q.m}` : q.n, x: q.x, y: q.y, u: q.u, a: q.z0, b: q.z1, r: (q.r ?? 0) * Math.PI / 180, laut: BERAIR.has(q.j), puncak: q.j === 'gunung' ? q.v ? 2 : 1 : 0 }); this.pasangSumber(D); return; } const f = T.khusus?.proyeksi; if (!f || T.id !== 'asia') return; const taruh = (l: Nama[], laut: boolean) => { for (const [t, lon, lat, u, a, b, r = 0] of l) { const [x, y] = f(lon, lat); if (x > 20 && y > 20 && x < D.km[0] - 20 && y < D.km[1] - 20) this.nama.push({ t, x, y, u, a, b, r: r * Math.PI / 180, laut }); } };
    taruh(LAUT, true); taruh(DARAT, false); this.pasangSumber(D);
  }
  private pasangSumber(D: Dunia) {
    for (const q of D.sumber ?? []) this.sumber.push({ j: KELOMPOK[q.jenis] ?? 'mineral', x: (q.s % D.gw + .5) * 10, y: (((q.s / D.gw) | 0) + .5) * 10, besar: q.skala >= .2, buka: q.buka ?? 0 });
  }
  /** Laut miring berwarna air, daratan tegak dan redup: keduanya di bawah nama negara dan kota. Tidak menimpa kotak yang sudah terisi. */
  tulis(c: CanvasRenderingContext2D, K: Kamera, tema: number, isi: Kotak[], teduh: Teduh, negara: string[]) {
    if (!this.nama.length) return; const z = K.z; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const q of this.nama) {
      const a = Math.min(1, (z - q.a) / Math.max(.03, q.a * .22), (q.b - z) / (q.b * .16)); if (a <= .02 || (z < .62 && !q.laut && negara.includes(q.t))) continue; // provinsi yang sedang berdiri sendiri sudah tertulis sebagai nama negara
      const [x, y0] = K.kePx(q.x, q.y), y = q.puncak ? y0 + 12 : y0; if (x < -120 || y < -60 || x > K.W + 120 || y > K.H + 60) continue;
      const fs = Math.max(10.5, Math.min(q.u * 1.7, q.u * Math.pow(Math.max(z, .12) / .3, .5))), jarak = fs * (q.laut ? .14 : .2); c.font = q.laut ? `italic 500 ${fs}px Barlow, sans-serif` : `600 ${fs}px "Barlow Condensed"`; c.letterSpacing = `${jarak}px`; const w = c.measureText(trNama(q.t)).width / 2 + 3, C = Math.abs(Math.cos(q.r)), S = Math.abs(Math.sin(q.r)), hw = w * C + fs * .5 * S, hh = w * S + fs * .5 * C;
      const b: Kotak = [x - hw, y - hh, x + hw, y + hh], td = teduh(...b); if (td < .05) continue;
      // nama miring diperiksa di beberapa titik sepanjang tulisannya, bukan dengan kotak besar yang mengelilinginya
      const n = Math.max(2, Math.ceil(w * 2 / fs / 1.6)); let kena = false; for (let i = 0; i < n && !kena; i++) { const d = (i / (n - 1) - .5) * 2 * (w - fs * .4), X = x + Math.cos(q.r) * d, Y = y + Math.sin(q.r) * d; kena = isi.some(p => X > p[0] - fs * .45 && X < p[2] + fs * .45 && Y > p[1] - fs * .45 && Y < p[3] + fs * .45); } if (kena) continue;
      c.save(); c.translate(x, y); if (q.r) c.rotate(q.r); c.globalAlpha = a * td * (q.laut ? .74 : .62); if (!q.laut) { c.lineWidth = fs * .2; c.strokeStyle = tema === 1 ? 'rgba(250,247,238,.45)' : 'rgba(8,14,15,.4)'; c.strokeText(trNama(q.t), 0, 0); } c.fillStyle = q.laut ? tema === 1 ? '#5a7796' : tema === 0 ? '#9fc0c4' : '#7f8ea3' : tema === 1 ? '#4a4437' : '#c9d2ca'; c.fillText(trNama(q.t), 0, 0); if (q.puncak) { c.beginPath(); c.moveTo(0, -fs * 1.35); c.lineTo(fs * .42, -fs * .7); c.lineTo(-fs * .42, -fs * .7); c.closePath(); if (q.puncak > 1) c.fill(); else { c.lineWidth = 1.2; c.strokeStyle = c.fillStyle; c.stroke(); } } c.restore();
      if (q.r) for (let i = 0; i < n; i++) { const d = (i / (n - 1) - .5) * 2 * (w - fs * .4), X = x + Math.cos(q.r) * d, Y = y + Math.sin(q.r) * d; isi.push([X - fs * .5, Y - fs * .5, X + fs * .5, Y + fs * .5]); } else isi.push(b);
    }
    c.restore();
  }
  /** Penanda sumber daya: yang besar dulu, yang kecil dan tulisannya menyusul saat didekati. */
  tandai(c: CanvasRenderingContext2D, K: Kamera, tema: number, isi: Kotak[], teduh: Teduh, tahun: number, pion: [number, number][], R: number) {
    const z = K.z; if (!this.sumber.length || z < .36) return; const u = Math.max(6.2, Math.min(9.5, 4.8 + z * 3.4));
    for (const q of this.sumber) {
      if (q.buka > tahun) continue; const a = Math.min(1, (z - (q.besar && q.j !== 'mineral' ? .36 : .66)) / .1); if (a <= .02) continue; let [x, y] = K.kePx(q.x, q.y); if (x < -20 || y < -20 || x > K.W + 20 || y > K.H + 20) continue; x += u * 1.5; y += u * 1.35;
      const td = teduh(x - u, y - u, x + u, y + u); if (td < .05 || isi.some(p => x > p[0] - u * .8 && x < p[2] + u * .8 && y > p[1] - u * .8 && y < p[3] + u * .8) || pion.some(p => Math.hypot(p[0] - x, p[1] - y) < R + u * .7)) continue;
      c.save(); c.translate(x, y); c.globalAlpha = a * td * .95; lukisSumber(c, q.j, u, tema); isi.push([x - u, y - u, x + u, y + u]);
      const at = Math.min(1, (z - 1.05) / .15); if (at > .02 && !pion.some(p => p[0] + R * 1.7 > x + u && p[0] - R * 1.7 < x + u + 52 && p[1] + R * 2 > y - 7 && p[1] - R < y + 7)) { c.globalAlpha *= at; c.font = '500 11.5px Barlow'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = tema === 1 ? 'rgba(246,243,234,.75)' : 'rgba(10,17,18,.66)'; c.strokeText(tr(q.j), u + 3, .5); c.fillStyle = tema === 1 ? '#3a352b' : '#d5dcd2'; c.fillText(tr(q.j), u + 3, .5); } c.restore();
    }
  }
}
/** Satu penanda, setinggi 2u, di titik asal. Bentuknya saja yang membedakan, tidak bergantung pada warna. */
export function lukisSumber(c: CanvasRenderingContext2D, j: JenisSumber, u: number, tema: number) {
  const terang = tema === 1, isi = terang ? '#39342a' : '#e6e3cf', tepi = terang ? 'rgba(247,244,234,.9)' : 'rgba(9,15,16,.82)'; const garis = new Path2D(), penuh = new Path2D();
  if (j === 'minyak') { garis.moveTo(-.62 * u, .9 * u); garis.lineTo(0, -.9 * u); garis.lineTo(.62 * u, .9 * u); garis.moveTo(-.4 * u, .25 * u); garis.lineTo(.4 * u, .25 * u); garis.moveTo(-.2 * u, -.32 * u); garis.lineTo(.2 * u, -.32 * u); garis.moveTo(-.4 * u, .25 * u); garis.lineTo(.52 * u, .66 * u); } // menara bor
  else if (j === 'karet') { garis.moveTo(0, .95 * u); garis.lineTo(0, 0); penuh.ellipse(0, -.32 * u, .66 * u, .56 * u, 0, 0, 7); } // pohon
  else if (j === 'timah') { penuh.moveTo(-.82 * u, .5 * u); penuh.lineTo(-.48 * u, -.42 * u); penuh.lineTo(.48 * u, -.42 * u); penuh.lineTo(.82 * u, .5 * u); penuh.closePath(); } // batangan
  else if (j === 'batu bara') { garis.moveTo(-.72 * u, .78 * u); garis.lineTo(.62 * u, -.56 * u); garis.moveTo(.72 * u, .78 * u); garis.lineTo(-.62 * u, -.56 * u); garis.moveTo(-.95 * u, -.2 * u); garis.quadraticCurveTo(-.8 * u, -.78 * u, -.24 * u, -.92 * u); garis.moveTo(.95 * u, -.2 * u); garis.quadraticCurveTo(.8 * u, -.78 * u, .24 * u, -.92 * u); } // dua beliung
  else if (j === 'besi') { penuh.rect(-.82 * u, .1 * u, 1.64 * u, .72 * u); penuh.rect(-.62 * u, -.84 * u, .36 * u, .98 * u); penuh.rect(.08 * u, -.5 * u, .36 * u, .64 * u); } // tanur
  else if (j === 'beras') { garis.moveTo(0, .92 * u); garis.quadraticCurveTo(-.05 * u, 0, .5 * u, -.8 * u); for (const [x, y, r] of [[-.26, .12, .9], [-.12, -.42, .6], [.44, .12, 2.4], [.62, -.4, 2.5], [.34, -.86, .3]]) penuh.ellipse(x * u, y * u, .28 * u, .15 * u, r, 0, 7); }
  else { penuh.moveTo(0, -.72 * u); penuh.lineTo(.72 * u, 0); penuh.lineTo(0, .72 * u); penuh.lineTo(-.72 * u, 0); penuh.closePath(); }
  const t = Math.max(1.3, u * .2); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = tepi; c.lineWidth = t + 2.4; c.stroke(garis); c.lineWidth = 2.4; c.stroke(penuh); c.strokeStyle = c.fillStyle = isi; c.lineWidth = t; c.stroke(garis); c.fill(penuh);
}

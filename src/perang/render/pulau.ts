/**
 * Rupa perang kepulauan: konvoi dengan ombaknya, sekoci pendaratan, lapangan terbang, ladang minyak yang utuh atau terbakar,
 * pelabuhan pengungsian, gugus kapal, dan rancangan jenderal. Hanya membaca simulasi. Peta tanpa lapisan `kebun` tidak memakainya.
 */
import { tr, trNama } from '../bahasa/bahasa';
import type { Dunia, Kota, Lapangan } from '../sim/dunia';
import { NEGARA, T, idN } from '../sim/negara';
import { ISI, type Korps, type Sim } from '../sim/sim';
import type { Kamera } from './kamera';
import type { Efek } from './efek';
import { MedanKota } from './kota';
import { lukisSumber } from './geografi';
import { aksenPihak, warnaDivisi } from './pion';

type P2 = [number, number];
type Kotak = [number, number, number, number];
type Teduh = (a: number, b: number, c: number, d: number) => number;
/** titik-titik yang dilalui sebuah konvoi, terbaru di depan, satuan peta */
interface Alur { p: number[]; nat: number; lihat: number }
/** sekoci yang bolak-balik antara kapal angkut dan pantai */
interface Darat { x: number; y: number; lx: number; ly: number; t: number; nat: number; n: number }
const S3 = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, JARAK = 5, LAMA_DARAT = 15;
const acak = (n: number) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/** zoom mulai tampak untuk arti militer 0..3 */
const Z_KOTA = [1.12, .6, .3, .12];

export class RupaPulau {
  aktif = false; readonly medan = new MedanKota(); hemat = 1;
  private D: Dunia | null = null; private kota: (Kota & { a?: number; t?: string })[] = []; private lap: Lapangan[] = []; private alur = new Map<number, Alur>(); private darat: Darat[] = []; private t = 0; private lihat = 0; private nyala = 0;
  pasang(D: Dunia | null) {
    this.D = D; this.aktif = !!D?.lapis?.kebun; this.kosongkan(); if (!this.aktif || !D) { this.kota = []; this.lap = []; return; } this.medan.pasang(D); this.medan.sepanjangGaris = false;
    this.kota = (D.kota as (Kota & { a?: number })[]).slice().sort((a, b) => (b.a ?? 0) - (a.a ?? 0) || b.p - a.p); this.lap = (D.lapangan ?? []).slice().sort((a, b) => b.besar - a.besar);
  }
  kosongkan() { this.alur.clear(); this.darat = []; this.medan.kosongkan(); }
  /** ukuran umum pion: brigade di peta 5 km per sel lebih jarang daripada korps di peta 10 km, jadi boleh lebih besar */
  skala(z: number) { return Math.max(11, Math.min(44, 7.5 + z * 35)); }

  langkah(s: Sim, dt: number, efek: Efek, pos: (u: Korps) => P2, layar: (u: Korps) => number) {
    this.t += dt; this.lihat++; this.medan.hemat = this.hemat; this.medan.langkah(s, dt, efek);
    for (const u of s.U) {
      const k = layar(u); if (k <= 0) continue; const [x, y] = pos(u); let a = this.alur.get(u.id); if (!a) this.alur.set(u.id, a = { p: [x, y], nat: u.nat, lihat: 0 }); a.lihat = this.lihat; const d = Math.hypot(x - a.p[0], y - a.p[1]);
      if (d > 260) a.p = [x, y]; else if (d > JARAK) { a.p.unshift(x, y); if (a.p.length > 140) a.p.length = 140; }
    }
    for (const [i, a] of this.alur) if (a.lihat < this.lihat - 90) this.alur.delete(i);
    for (const q of this.darat) q.t += dt; this.darat = this.darat.filter(q => q.t < LAMA_DARAT);
    // ladang yang rusak terus terbakar beberapa pekan, makin lama makin kecil
    if ((this.nyala -= dt) <= 0 && dt > 0) { this.nyala = .8; for (const q of s.pulau?.daftarLadang() ?? []) { const u = s.hari - q.hari, l = q.st === 'rusak' ? 40 : q.st === 'sebagian' ? 14 : 0; if (u > l) continue; const r = (q.st === 'rusak' ? 1.75 : 1.1) * (1 - .45 * u / l); for (let k = 0; k < (q.st === 'rusak' ? 3 : 1); k++) this.medan.bakar(q.x + [0, 15, -12][k], q.y + [2, -9, -11][k], r * [1, .7, .6][k], true); } }
  }
  /** Pasukan menjejak pantai: kapal angkutnya tinggal di lepas pantai dan sekocinya mondar-mandir sebentar. */
  mendarat(x: number, y: number, nat: number) {
    if (!this.aktif || !this.D || this.darat.some(q => q.nat === nat && Math.hypot(q.x - x, q.y - y) < 50)) return; const D = this.D, air = (a: number, b: number) => { const X = Math.floor(a / 10), Y = Math.floor(b / 10); return X > 0 && Y > 0 && X < D.gw && Y < D.gh && !D.walk[Y * D.gw + X]; };
    let b: P2 | null = null, bv = -1; for (let i = 0; i < 24; i++) { const g = i / 24 * 6.283, cx = Math.cos(g), cy = Math.sin(g); let r = 6; while (r < 70 && !air(x + cx * r, y + cy * r)) r += 5; if (r >= 70) continue; let l = 0; while (l < 60 && air(x + cx * (r + l), y + cy * (r + l))) l += 6; const v = l - r * .8; if (v > bv) { bv = v; b = [x + cx * (r + Math.min(l, 34)), y + cy * (r + Math.min(l, 34))]; } } if (!b) return;
    this.darat.push({ x, y, lx: b[0], ly: b[1], t: 0, nat, n: this.darat.length }); if (this.darat.length > 6) this.darat.shift();
  }

  // ------------------------------------------------------------ kota
  /** Kota tampil menurut arti militernya, bukan jumlah penduduknya saja: Tarakan lebih penting daripada kota pasar di pedalaman. */
  tulisKota(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, isi: Kotak[], teduh: Teduh, pion: P2[], R: number, lewati?: P2) {
    const z = K.z, W = K.W, H = K.H, terang = tema === 1, ibu = new Set(s.N.filter(n => n.hidup && n.ibu >= 0).map(n => s.D.kota[n.ibu])); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    for (const k of this.kota) {
      const ik = ibu.has(k), a = ik ? 3 : k.a ?? 0, z0 = Z_KOTA[a], m = Math.min(1, (z - z0) / (z0 * .14)); if (m <= .02) { if (a === 0) break; continue; } const [x, y] = K.kePx(k.x, k.y); if (x < -50 || y < -20 || x > W + 50 || y > H + 26) continue;
      const besar = a > 2, r = Math.max(1.7, Math.min(5, (besar ? 3.1 : a === 2 ? 2.5 : 2) * Math.sqrt(z * 1.7)));
      if (terang) { c.globalAlpha = m; c.fillStyle = '#4b4234'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(250,247,238,.8)'; c.lineWidth = 1; c.stroke(); } else { c.globalAlpha = m * .3; c.fillStyle = '#a5b1a2'; c.beginPath(); c.ellipse(x, y, r * 2.7, r * 2.2, 0, 0, 7); c.fill(); c.globalAlpha = m * .92; c.fillStyle = '#e6ebe2'; c.beginPath(); c.arc(x, y, Math.max(1.3, r * .6), 0, 7); c.fill(); }
      if (ik && z > .2) { c.globalAlpha = m; c.strokeStyle = terang ? 'rgba(40,34,26,.75)' : 'rgba(223,229,220,.8)'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r * 1.9, 0, 7); c.stroke(); } if (lewati && k.x === lewati[0] && k.y === lewati[1]) continue;
      const fs = Math.max(11.5, Math.min(besar ? 24 : 18, (besar ? 14.5 : a === 2 ? 12.8 : 11.5) * Math.pow(z / .5, .42))); c.font = `600 ${fs}px "Barlow Condensed"`; const w = c.measureText(trNama(k.n)).width; let dy = y - r; for (const q of pion) if (Math.abs(q[0] - x) < R + w / 2 - 3 && q[1] - R < y - r && q[1] + R > y - r - fs && q[1] - R > y - R * 3.4) dy = Math.min(dy, q[1] - R + 1);
      const b: Kotak = [x - w / 2 - 4, dy - fs, x + w / 2 + 4, dy + 1], td = teduh(...b) * m; if (td < .02 || isi.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; if (td > .3) isi.push(b); c.globalAlpha = td;
      c.lineWidth = 3; c.strokeStyle = terang ? 'rgba(246,243,234,.75)' : 'rgba(14,21,22,.66)'; c.strokeText(trNama(k.n), x, dy - 3.5); c.fillStyle = terang ? '#2a2822' : besar ? '#dbe2df' : '#bdc8c7'; c.fillText(trNama(k.n), x, dy - 3.5);
      if (k.t?.includes('L') && z > .42) this.jangkar(c, x - w / 2 - 8, dy - 3.5 - fs * .34, Math.min(5.2, fs * .36), terang ? '#2a2822' : '#dbe2df', terang);
    } c.globalAlpha = 1;
  }
  private jangkar(c: CanvasRenderingContext2D, x: number, y: number, u: number, w: string, terang: boolean) { c.save(); c.translate(x, y); c.lineCap = 'round'; c.beginPath(); c.arc(0, -u * .72, u * .26, 0, 7); c.moveTo(0, -u * .46); c.lineTo(0, u * .95); c.moveTo(-u * .45, -u * .12); c.lineTo(u * .45, -u * .12); c.moveTo(-u * .8, u * .25); c.quadraticCurveTo(-u * .62, u * .95, 0, u * .95); c.quadraticCurveTo(u * .62, u * .95, u * .8, u * .25); c.strokeStyle = terang ? 'rgba(246,243,234,.75)' : 'rgba(14,21,22,.66)'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = w; c.lineWidth = 1.3; c.stroke(); c.restore(); }

  // ------------------------------------------------------------ di bawah pasukan
  /** Tanda tempat: lapangan terbang, ladang minyak, pelabuhan pengungsian. Dipanggil sesudah nama kota supaya menghindarinya. */
  tandaTempat(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number, isi: Kotak[], teduh: Teduh, pion: P2[], R: number) {
    const z = K.z, P = s.pulau, terang = tema === 1, kabut = terang ? 'rgba(246,243,234,.8)' : 'rgba(10,17,18,.7)', tulis = terang ? '#3a352b' : '#d5dcd2', bebas = (x: number, y: number, u: number) => !isi.some(p => x > p[0] - u * .8 && x < p[2] + u * .8 && y > p[1] - u * .8 && y < p[3] + u * .8) && !pion.some(p => Math.hypot(p[0] - x, p[1] - y) < R + u * .8), /** keterangan di kanan, kiri, atau bawah tandanya; tidak ditulis bila tidak ada yang kosong */
      kata = (t: string, x: number, y: number, r: number, w = tulis) => { c.font = '500 11.5px Barlow'; const l = c.measureText(tr(t)).width, ok = (a: number, b: number) => !isi.some(p => a < p[2] && a + l > p[0] && b - 7 < p[3] && b + 7 > p[1]) && !pion.some(p => p[0] > a - R && p[0] < a + l + R && Math.abs(p[1] - b) < R + 6), di = ([[x + r + 3, y + .5], [x - r - 3 - l, y + .5], [x - l / 2, y + r + 9]] as P2[]).find(q => ok(q[0], q[1])); if (!di) return; [x, y] = di; isi.push([x, y - 7, x + l, y + 7]); c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = kabut; c.strokeText(tr(t), x, y); c.fillStyle = w; c.fillText(tr(t), x, y); };
    /** tempat kosong terdekat di sekitar titiknya */ const cari = (x: number, y: number, u: number): P2 | null => { for (const [a, b] of [[1.6, 1.3], [-1.6, 1.3], [1.9, -.3], [-1.9, -.3], [0, 2.2], [2.4, 2.4], [-2.4, 2.4]]) if (bebas(x + a * u, y + b * u, u)) return [x + a * u, y + b * u]; return null; };
    this.tanda = []; if (P && z > .24) for (const q of P.daftarLadang()) {
      const [kx, ky] = K.kePx(q.x, q.y), u = Math.max(7, Math.min(11, 5.6 + z * 4)); if (kx < -30 || ky < -30 || kx > K.W + 30 || ky > K.H + 30) continue; const t = cari(kx, ky, u); if (!t) continue; const td = teduh(t[0] - u, t[1] - u, t[0] + u, t[1] + u) * Math.min(1, (z - .24) / .06); if (td < .05) continue; isi.push([t[0] - u, t[1] - u, t[0] + u, t[1] + u]);
      if (td > .4) this.tanda.push({ jenis: 'ladang', nama: q.l.nama, x: t[0], y: t[1] }); c.save(); c.globalAlpha = td * (q.st === 'rusak' ? .72 : 1); c.translate(t[0], t[1]); lukisSumber(c, 'minyak', u, tema); if (q.st === 'rusak') { c.strokeStyle = terang ? '#a5311f' : '#ff9a72'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-u * .8, -u * .35); c.lineTo(u * .8, u * .75); c.stroke(); }
      c.restore(); if (z > .5 || q.st === 'disiapkan') { c.globalAlpha = td; kata(q.st === 'rusak' ? 'terbakar' : q.st === 'disiapkan' ? 'disiapkan untuk dirusak' : q.st === 'sebagian' ? 'rusak sebagian' : 'minyak', t[0], t[1], u, q.st === 'rusak' || q.st === 'disiapkan' ? terang ? '#96261a' : '#ffb59a' : tulis); }
    }
    const main = P?.daftarLapangan() ?? [];
    if (z > .28) for (const q of main) {
      const [kx, ky] = K.kePx(q.x, q.y), u = Math.max(5.6, Math.min(9.5, 4.4 + z * 4)); if (kx < -30 || ky < -30 || kx > K.W + 30 || ky > K.H + 30) continue; const t = cari(kx, ky, u * 1.1); if (!t) continue; const td = teduh(t[0] - u, t[1] - u, t[0] + u, t[1] + u) * Math.min(1, (z - .28) / .08); if (td < .05) continue; isi.push([t[0] - u * 1.2, t[1] - u * 1.2, t[0] + u * 1.2, t[1] + u * 1.2]);
      if (td > .4) this.tanda.push({ jenis: 'lapangan', nama: q.nama, x: t[0], y: t[1] }); const belum = q.siap > 0; c.save(); c.translate(t[0], t[1]); c.globalAlpha = td * (belum ? .62 : 1); this.lapangan(c, u, NEGARA[q.nat].aksen, warnaTeks(q.nat, tema), terang, belum); c.restore(); if (belum && z > .5) { c.globalAlpha = td; kata(`${Math.ceil(q.siap)} hari`, t[0], t[1], u * 1.2); }
    }
    // lapangan lain yang tidak ikut aturan udara: hanya landasannya, samar
    const a2 = Math.min(1, (z - .9) / .2); if (a2 > 0) for (const q of this.lap) { if (main.some(m => Math.hypot(m.x - q.x, m.y - q.y) < 70)) continue; const [x, y] = K.kePx(q.x, q.y); if (x < 0 || y < 0 || x > K.W || y > K.H || !bebas(x, y, 7)) continue; c.save(); c.translate(x, y); c.rotate(-.5 + acak(q.s) * 1.2); c.globalAlpha = a2 * .6 * teduh(x - 7, y - 7, x + 7, y + 7); c.strokeStyle = kabut; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); c.strokeStyle = tulis; c.lineWidth = 2; c.stroke(); c.restore(); }
    c.globalAlpha = 1;
  }
  /** tempat tanda itu benar-benar tergambar: digeser ke ruang kosong bila ada pasukan di titiknya, jadi jarilah yang mengikuti gambarnya */ private tanda: (Tempat & { x: number; y: number })[] = [];
  /** pesawat dari atas di lingkaran berwarna pemiliknya; lingkaran putus-putus = landasannya masih diperbaiki */
  private lapangan(c: CanvasRenderingContext2D, u: number, w: string, wt: string, terang: boolean, belum: boolean) {
    const r = u * 1.18; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = terang ? 'rgba(250,247,238,.9)' : 'rgba(12,20,22,.82)'; c.fill(); if (belum) c.setLineDash([3, 2.6]); c.strokeStyle = terang ? wt : w; c.lineWidth = Math.max(1.5, u * .2); c.stroke(); c.setLineDash([]); if (belum) c.globalAlpha *= .7;
    const k = u / 8; c.scale(k, k); c.rotate(-.42); c.fillStyle = terang ? '#2a2822' : '#eef1ea'; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(1.3, -5.5, 1.2, -2.6); c.lineTo(7.4, .6); c.lineTo(7.4, 2.1); c.lineTo(1.1, 1.2); c.lineTo(.7, 4.8); c.lineTo(2.7, 6.1); c.lineTo(2.7, 7); c.lineTo(-2.7, 7); c.lineTo(-2.7, 6.1); c.lineTo(-.7, 4.8); c.lineTo(-1.1, 1.2); c.lineTo(-7.4, 2.1); c.lineTo(-7.4, .6); c.lineTo(-1.2, -2.6); c.quadraticCurveTo(-1.3, -5.5, 0, -7); c.fill();
  }
  bawah(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) {
    this.medan.gambarBawah(c, K, tema); this.gugus(c, K, s, tema); this.jalurUngsi(c, K, s, tema); this.rancangan(c, K, s, tema); this.rencana(c, K, s, tema);
    // sekoci pendaratan
    for (const q of this.darat) {
      const A = K.kePx(q.lx, q.ly), B = K.kePx(q.x, q.y); if (Math.max(A[0], B[0]) < -40 || Math.min(A[0], B[0]) > K.W + 40 || Math.max(A[1], B[1]) < -40 || Math.min(A[1], B[1]) > K.H + 40) continue; const v = Math.min(1, q.t / .8, (LAMA_DARAT - q.t) / 3), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, u = Math.max(4.2, Math.min(9, 3.4 + K.z * 3.6)), g = Math.atan2(uy, ux);
      for (let i = -1; i <= 1; i++) this.kapal(c, A[0] - uy * i * u * 2.6 - ux * u * (1.4 + .7 * (i & 1)), A[1] + ux * i * u * 2.6 - uy * u * (1.4 + .7 * (i & 1)), u, g + 1.35 + i * .12, q.nat, tema, 'angkut', v, false);
      if (L > u * 1.5) for (let i = 0; i < 7; i++) { const f = ((q.t / 5.2 + i / 7 + acak(i + q.n) * .08) % 1), pergi = f < .62, p = pergi ? S3(f / .62) : 1 - S3((f - .62) / .38), l = (i - 3) * u * .78, X = A[0] + dx * p - uy * l, Y = A[1] + dy * p + ux * l; this.sekoci(c, X, Y, pergi ? g : g + Math.PI, u * .34, tema, v * Math.min(1, f * 9, (1 - f) * 9) * (pergi ? 1 : .6)); }
    } c.globalAlpha = 1;
  }
  private sekoci(c: CanvasRenderingContext2D, x: number, y: number, g: number, u: number, tema: number, a: number) { if (a <= 0) return; c.save(); c.translate(x, y); c.rotate(g); c.globalAlpha = a * .5; c.strokeStyle = tema === 1 ? '#fff' : '#cfe2e2'; c.lineWidth = .9; c.beginPath(); c.moveTo(-u, 0); c.lineTo(-u * 4.2, -u * 1.1); c.moveTo(-u, 0); c.lineTo(-u * 4.2, u * 1.1); c.stroke(); c.globalAlpha = a; c.fillStyle = tema === 1 ? '#4c4a40' : '#d9ddd2'; c.fillRect(-u * 1.3, -u * .62, u * 2.6, u * 1.24); c.fillStyle = tema === 1 ? '#8b8674' : '#6e7873'; c.fillRect(-u * .9, -u * .32, u * 1.7, u * .64); c.restore(); }

  /**
   * Satu kapal dilihat dari atas, haluan ke +x, setengah panjang l piksel. Angkut: gemuk, palka, bangunan di tengah. Kawal: ramping, meriam di haluan dan buritan.
   * @param ombak buih haluan dan jejak putih di belakangnya
   */
  kapal(c: CanvasRenderingContext2D, x: number, y: number, l: number, g: number, nat: number, tema: number, jenis: 'angkut' | 'kawal', a = 1, ombak = true) {
    if (a <= .01 || x < -60 || y < -60) return; const terang = tema === 1, h = jenis === 'angkut' ? .25 : .15, badan = terang ? jenis === 'angkut' ? '#6b6a5f' : '#56636a' : jenis === 'angkut' ? '#b9b6a6' : '#a3b1b4', gelap = terang ? '#2f3336' : '#434e50'; c.save(); c.translate(x, y); c.rotate(g);
    if (ombak) { const n = .8 + .2 * Math.sin(this.t * 2.3 + x * .05); c.strokeStyle = terang ? 'rgba(255,255,255,.95)' : 'rgba(214,232,232,.85)'; c.lineCap = 'round'; for (const [p, lb, al] of [[2.5, .62, .30], [1.5, .42, .45]]) { c.globalAlpha = a * al * n; c.lineWidth = Math.max(.8, l * .09); c.beginPath(); c.moveTo(l * .75, -l * h * .8); c.quadraticCurveTo(-l * .4, -l * (h + .10), -l * (1 + p * .55), -l * lb); c.moveTo(l * .75, l * h * .8); c.quadraticCurveTo(-l * .4, l * (h + .10), -l * (1 + p * .55), l * lb); c.stroke(); } c.globalAlpha = a * .34 * n; c.lineWidth = l * h * 1.1; c.beginPath(); c.moveTo(-l * .9, 0); c.lineTo(-l * 2.5, 0); c.stroke(); }
    c.globalAlpha = a; c.beginPath(); c.moveTo(l, 0); c.quadraticCurveTo(l * .68, -l * h, l * .15, -l * h); c.lineTo(-l * .8, -l * h * .92); c.quadraticCurveTo(-l * 1.02, -l * h * .7, -l, 0); c.quadraticCurveTo(-l * 1.02, l * h * .7, -l * .8, l * h * .92); c.lineTo(l * .15, l * h); c.quadraticCurveTo(l * .68, l * h, l, 0); c.closePath(); c.lineWidth = Math.max(1.6, l * .2); c.strokeStyle = terang ? 'rgba(252,250,242,.8)' : 'rgba(5,12,15,.62)'; c.stroke(); c.fillStyle = badan; c.fill();
    if (l > 5) { c.fillStyle = gelap; if (jenis === 'angkut') { c.fillRect(l * .36, -l * h * .5, l * .24, l * h); c.fillRect(-l * .66, -l * h * .5, l * .24, l * h); c.fillStyle = terang ? '#f3efe2' : '#e9ece4'; c.fillRect(-l * .2, -l * h * .7, l * .34, l * h * 1.4); c.fillStyle = gelap; c.beginPath(); c.arc(-l * .06, 0, l * .07, 0, 7); c.fill(); } else { c.fillRect(l * .12, -l * .08, l * .2, l * .16); c.fillRect(-l * .16, -l * .05, l * .12, l * .1); for (const q of [.6, -.6]) { c.beginPath(); c.arc(l * q, 0, l * .075, 0, 7); c.fill(); c.fillRect(l * q, -l * .018, l * .2 * Math.sign(q), l * .036); } } }
    c.fillStyle = warnaTeks(nat, tema); c.fillRect(-l * .98, -l * h * .55, l * .16, l * h * 1.1); c.restore(); // geladak buritan berwarna negaranya
  }
  /** Konvoi satu satuan: kapal angkut berbaris dua di belakang kapal kawal, semuanya menyusuri jejak yang benar-benar dilalui. @returns pusat barisannya di layar */
  konvoi(c: CanvasRenderingContext2D, K: Kamera, u: Korps, x: number, y: number, a: number, tema: number): P2 {
    const z = K.z, l = Math.max(4.6, Math.min(12.5, 3.5 + z * 5.2)), p = this.alur.get(u.id)?.p ?? [x, y], n = Math.max(2, Math.min(5, Math.round(u.men / ISI.inf.men * 3.4) + 1)), kawal = u.nat === idN('JP') ? 2 : 1, jr = l * 3; const hx = u.hx || 1, hy = u.hy || 0;
    const di = (d: number): [number, number, number] => { // titik dan arah sejauh d piksel di belakang ujung barisan
      let k = d / z, ax = x, ay = y; for (let i = 0; i < p.length; i += 2) { const L = Math.hypot(p[i] - ax, p[i + 1] - ay); if (L > .01 && k <= L) { const f = k / L; const X = ax + (p[i] - ax) * f, Y = ay + (p[i + 1] - ay) * f, q = K.kePx(X, Y); return [q[0], q[1], Math.atan2(ay - p[i + 1], ax - p[i])]; } k -= L; ax = p[i]; ay = p[i + 1]; } const e = p.length, tx = e >= 4 ? p[e - 2] - p[e - 4] : -hx, ty = e >= 4 ? p[e - 1] - p[e - 3] : -hy, L = Math.hypot(tx, ty) || 1, q = K.kePx(ax + tx / L * k, ay + ty / L * k); return [q[0], q[1], Math.atan2(-ty, -tx)]; };
    // arah tiap kapal diratakan dari dua titik supaya barisan membelok, bukan patah
    const titik = (d: number, sisi: number): [number, number, number] => { const [X, Y, g0] = di(d), [X1, Y1] = di(Math.max(0, d - l * 2)), [X2, Y2] = di(d + l * 2), g = Math.hypot(X1 - X2, Y1 - Y2) > 2 ? Math.atan2(Y1 - Y2, X1 - X2) : g0; return [X - Math.sin(g) * sisi, Y + Math.cos(g) * sisi, g]; };
    const goyang = (i: number) => Math.sin(this.t * .7 + i * 2.1 + u.id) * l * .12, baris: [number, number, 'angkut' | 'kawal', number][] = [[0, goyang(0), 'kawal', .82]]; for (let i = 0; i < n; i++) baris.push([l * 2.6 + (i >> 1) * jr + (i % 2) * l * .5, (i % 2 ? 1 : -1) * l * .95 * (n > 1 ? 1 : 0) + goyang(i + 1), 'angkut', 1]); if (kawal > 1) baris.push([l * 2.4 + jr * .5, l * 2.7 + goyang(9), 'kawal', .74]);
    for (let i = baris.length - 1; i >= 0; i--) { const [d, sisi, j, k] = baris[i], q = titik(d, sisi); this.kapal(c, q[0], q[1], l * k, q[2], u.nat, tema, j, a); } const m = di(l * 2.6 + ((n - 1) >> 1) * jr * .5); return [m[0], m[1]];
  }
  /** gugus kapal yang menguasai satu laut: tiga kapal berkeliling pelan */
  private gugus(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) {
    for (const [i, q] of (s.pulau?.A.patroli ?? []).entries()) {
      const h = (t?: string) => t ? (Date.parse(t) - s.mulai.getTime()) / 864e5 : 1e9; if (s.hari < h(q.sejak) || s.hari > h(q.sampai)) continue; const nat = idN(q.nat); if (nat < 0) continue; const [cx, cy] = T.khusus!.proyeksi(...q.di), r = q.r * .3, n = Math.max(2, Math.min(4, Math.round(q.kuat / 8) + 1)), l = Math.max(5, Math.min(12, 4 + K.z * 4.6)), v = Math.min(1, (s.hari - h(q.sejak)) * 1.5);
      const g = this.t * .035 + i * 2; for (let k = 0; k < n; k++) { const b = g - k * l * 3.2 / Math.max(1, r * K.z * .8), [x, y] = K.kePx(cx + Math.cos(b) * r, cy + Math.sin(b) * r * .55); this.kapal(c, x, y, l * (k ? .86 : 1.06), Math.atan2(Math.cos(b) * .55, -Math.sin(b)), nat, tema, 'kawal', v * .92); }
    } c.globalAlpha = 1;
  }
  /** Pelabuhan pengungsian pemain ditandai selama ada satuannya yang menuju ke sana, dengan jalur keluarnya yang samar. */
  private jalurUngsi(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) {
    const P = s.pulau; if (!P || !s.U.some(u => u.keluar && u.nat === s.pemain && u.keadaan !== 'laut')) return; const terang = tema === 1;
    for (const q of P.daftarPelabuhan(s.pemain, false)) { const m = s.U.filter(u => u.keluar === q.kota.n && u.nat === s.pemain && u.keadaan !== 'laut'); if (!m.length || !q.dipegang) continue; const [x, y] = K.kePx(q.kota.x, q.kota.y), r = 13 + 2 * Math.sin(this.t * 2), [ex, ey] = K.kePx(...T.khusus!.proyeksi(...q.p.keluar)); c.save(); c.strokeStyle = terang ? '#1f5f63' : '#a9dcd6'; c.lineWidth = 1.6; c.globalAlpha = .85; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = .4; c.setLineDash([2, 7]); c.lineCap = 'round'; c.lineDashOffset = -this.t * 9; c.beginPath(); const L = Math.hypot(ex - x, ey - y) || 1; c.moveTo(x + (ex - x) / L * r, y + (ey - y) / L * r); c.lineTo(ex, ey); c.stroke(); c.restore(); const l = Math.max(5, Math.min(10, 4 + K.z * 4)); for (let i = 0; i < Math.min(3, m.length + 1); i++) this.kapal(c, x + (ex - x) / L * (r + l * 2) - (ey - y) / L * (i - 1) * l * 1.6, y + (ey - y) / L * (r + l * 2) + (ex - x) / L * (i - 1) * l * 1.6, l, Math.atan2(ey - y, ex - x) + .5, s.pemain, tema, 'angkut', .9, false); }
  }
  /** peta daratan yang punya komando: hanya panah rencananya */ panahRencana(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) { if (!s.komando) return; this.rancangan(c, K, s, tema); this.rencana(c, K, s, tema); }
  /** Rencana staf milik pemain yang menunggu keputusannya: garis putus dengan warna sendiri dan lingkaran sasaran yang bisa diketuk. */
  private rencana(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) {
    if (K.z > 1.6 || s.pemain < 0) return; for (const q of rencanaSiap(s).slice(0, 3)) {
      const a = K.kePx(q.a.x, q.a.y), b = K.kePx(q.e.x, q.e.y), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 30) continue; const mx = (a[0] + b[0]) / 2 - dy * .16, my = (a[1] + b[1]) / 2 + dx * .16, g = Math.atan2(b[1] - my, b[0] - mx), r = 9, ex = b[0] - Math.cos(g) * r, ey = b[1] - Math.sin(g) * r;
      for (const [w, l, al] of [[tema === 1 ? '#f6f2e6' : '#0a1112', 4.4, .5], [warnaTeks(s.pemain, tema), 2.1, .95]] as [string, number, number][]) { c.globalAlpha = al; c.strokeStyle = w; c.lineWidth = l; c.lineCap = 'butt'; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(b[0], b[1], r, 0, 7); c.stroke(); c.beginPath(); c.moveTo(ex - Math.cos(g - .55) * 9, ey - Math.sin(g - .55) * 9); c.lineTo(ex, ey); c.lineTo(ex - Math.cos(g + .55) * 9, ey - Math.sin(g + .55) * 9); c.stroke(); }
    } c.globalAlpha = 1;
  }
  /** Rancangan jenderal yang masih disiapkan: garis titik tipis dengan ujung terbuka, supaya tidak dikira perintah sendiri. */
  private rancangan(c: CanvasRenderingContext2D, K: Kamera, s: Sim, tema: number) {
    if (!s.komando || K.z > 1.6) return; for (const q of s.komando.rancangan(4)) { if (q.status !== 'siap' || q.p.length < 2) continue; const a = K.kePx(...q.p[0]), b = K.kePx(...q.p[q.p.length - 1]), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 26) continue; const mx = (a[0] + b[0]) / 2 - dy * .16, my = (a[1] + b[1]) / 2 + dx * .16, g = Math.atan2(b[1] - my, b[0] - mx); c.save(); c.globalAlpha = .5; c.strokeStyle = tema === 1 ? '#2f6b49' : '#a4d3b1'; c.lineWidth = 1.6; c.lineCap = 'round'; c.setLineDash([1, 6]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(b[0] - Math.cos(g - .5) * 9, b[1] - Math.sin(g - .5) * 9); c.lineTo(b[0], b[1]); c.lineTo(b[0] - Math.cos(g + .5) * 9, b[1] - Math.sin(g + .5) * 9); c.stroke(); c.restore(); }
  }
  /** ladang, lapangan, atau sasaran rencana staf di bawah jari */
  kenaTempat(K: Kamera, s: Sim, px: number, py: number): Tempat | null {
    const P = s.pulau; let b: Tempat | null = null, bd = 24; for (const q of rencanaSiap(s).slice(0, 3)) { const [x, y] = K.kePx(q.e.x, q.e.y); if (Math.hypot(x - px, y - py) < 24) return { jenis: 'rencana', nama: q.r.nama }; } if (P) for (const q of this.tanda) { const d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; b = { jenis: q.jenis, nama: q.nama, jauh: d }; } } return b;
  }
}
/** pijakan yang masih muda memang belum tersambung ke mana pun; itu bukan kepungan */
export const baruMendarat = (s: Sim, u: { pijak?: [number, number, number] }) => !!u.pijak && s.hari - u.pijak[2] < 5;
export interface Tempat { jenis: 'ladang' | 'lapangan' | 'rencana'; nama: string; /** jarak jari ke tandanya, piksel */ jauh?: number }
/** Rencana staf pemain yang belum dijalankan dan sudah bisa dijalankan, menurut urutan jadwalnya. */
export function rencanaSiap(s: Sim) {
  const S = s.siasat; if (!s.pulau && !s.komando || !S || s.pemain < 0) return []; const o: { r: ReturnType<typeof S.daftarRencana>[number]['r']; hari: number; a: { x: number; y: number }; e: { x: number; y: number } }[] = [];
  for (const q of S.daftarRencana(s.pemain)) { if (q.usai || q.berlayar || S.X.rencana[q.r.nama]?.mulai !== undefined || s.komando?.luar(q.r)) continue; const a = S.k(q.r.dari), e = S.k(q.r.ke); if (a && e && s.kawan(s.pemain, s.M.milik[a.s]) && s.musuh(s.pemain, s.M.milik[e.s])) o.push({ r: q.r, hari: q.hari, a, e }); }
  return o.sort((a, b) => a.hari - b.hari);
}
const tinta = new Map<string, string>();
/** aksen negara yang cukup kontras dengan laut di tema itu */
function warnaTeks(nat: number, tema: number) { const p = aksenPihak(nat); if (p) return tema === 1 ? `rgb(${warnaDivisi(nat, 1).isi})` : p; const k = `${NEGARA[nat].kode}${tema}${T.id}`; let w = tinta.get(k); if (!w) tinta.set(k, w = tema === 1 ? `rgb(${warnaDivisi(nat, 1).isi})` : NEGARA[nat].aksen); return w; }

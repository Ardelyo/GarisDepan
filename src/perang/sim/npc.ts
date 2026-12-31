/**
 * Jenderal NPC. Berpikir per sektor garis depan: di mana kami unggul, apa yang layak direbut, mana yang bisa dijepit.
 * Memakai perintah yang sama persis dengan pemain; tidak punya sumber daya tersembunyi.
 */
import { NEGARA, T, idN } from './negara';
import type { Korps, Negara, Sim } from './sim';
import { halus } from './garis';
import { jauhDariJalur } from './khusus';

interface Sektor { x: number; y: number; /** arah ke musuh */ nx: number; ny: number; kami: number; mereka: number; panjang: number; musuh: number; tahan: number; milikKami: boolean }

/** potong garis depan jadi sektor ~170 km dilihat dari negara n */
export function sektor(s: Sim, n: number): Sektor[] {
  const out: Sektor[] = [];
  for (const r of s.rantai) {
    if (r.n < 4) continue; const h = halus(r.p, r.n, 6, 2);
    for (let i = 0; i < r.n - 1; i += 17) {
      const e = Math.min(r.n - 1, i + 17); if (e - i < 4) break; const m = (i + e) >> 1; const A = r.a[Math.min(m, r.n - 2)], B = r.b[Math.min(m, r.n - 2)];
      const kiri = s.kawan(n, A); if (!kiri && !s.kawan(n, B)) continue; const lawan = kiri ? B : A;
      const x = h[m * 2], y = h[m * 2 + 1]; let tx = h[e * 2] - h[i * 2], ty = h[e * 2 + 1] - h[i * 2 + 1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
      // sisi A ada di kanan arah jalan (y ke bawah), jadi musuh A di kiri: (ty,-tx)
      const nx = kiri ? ty : -ty, ny = kiri ? -tx : tx; let kami = 0, mereka = 0;
      for (const u of s.U) { const d = (u.x - x) ** 2 + (u.y - y) ** 2; if (d > 190 * 190) continue; if (s.kawan(n, u.nat)) kami += s.daya(u); else if (s.musuh(n, u.nat)) mereka += s.daya(u) * (1 + .4 * u.parit); }
      let tahan = 0; for (let q = i; q < e; q++) tahan += s.D.tahan[kiri ? r.sb[q] : r.sa[q]]; tahan /= e - i;
      out.push({ x, y, nx, ny, kami, mereka, panjang: (e - i) * 10, musuh: lawan, tahan, milikKami: (kiri ? A : B) === n });
    }
  }
  return out;
}

export function pikirNPC(s: Sim, n: Negara) {
  const id = n.id; if (s.laga) { s.laga.pikir(n); return; }
  if (!n.ikut) { diplomasi(s, n); return; }
  const Q = n.pemain ? s.komando : null; // jenderal di luar komando pemain: hanya satuannya sendiri, dan tidak masuk ke wilayah komando
  // produksi: campuran sesuai sifat, cadangan dulu bila garis tipis
  const punya = s.U.filter(u => u.nat === id && (!Q || !!u.jenderal)); const arm = punya.filter(u => u.tipe === 'arm').length;
  const batasK = s.siasat?.batasKorps(id); if (n.antre.length < s.slot(n) + 1 && (batasK === undefined || punya.reduce((a, u) => a + u.men0, 0) / 45000 + n.antre.length < batasK)) { const mauArm = arm < punya.length * .2 && n.kotor > 2.5; if (n.dIndustri > .05 || n.industri > 170) if (!mauArm || !s.rekrut(id, 'arm')) s.rekrut(id, 'inf'); }
  if (!punya.length) return;
  garisunPantai(s, n, punya); if (s.siasat) { garisunKota(s, n, punya); garisunJalur(s, n, punya); }
  if (s.siasat) usirPijakan(s, n, punya); let S = sektor(s, id); if (Q) S = S.filter(k => !Q.di(k.x, k.y)); if (!S.length) { invasi(s, n, punya); return; }
  const ops = s.O.filter(o => o.nat === id && o.jenis === 'serang' && (!Q || !!o.wakil));
  // batalkan operasi yang jadi jebakan: ujungnya jauh di depan dan suplai putus
  for (const o of ops) { const uu = o.unit.map(i => s.uMap.get(i)!).filter(Boolean); if (uu.length && uu.reduce((a, u) => a + u.sup, 0) / uu.length < (T.khusus?.logistik ? .4 : .3)) s.batalkan(o.id); }
  const siap = punya.filter(u => !u.op && !u.jalur && u.org > .62 && u.sup > .35 && u.keadaan === 'garis' && u.men > u.men0 * .55 && !u.tugas && !s.siasat?.dipesan(u));
  const batas = Math.max(1, Math.min(T.operasi[NEGARA[id].kode] ?? 2, Math.round(punya.length / (T.skala?.operasiPer ?? 11)))) + (s.sulit > 1.2 ? 1 : 0);
  if (ops.length < batas && siap.length > 2) {
    const ag = T.agresif[NEGARA[id].kode] ?? .8, agresif = (typeof ag === 'number' ? ag : s.hari > ag[1] ? ag[2] : ag[0]) * (s.aturan && s.pemain >= 0 && s.musuh(id, s.pemain) ? s.aturan.berani : 1);
    const musim = s.musim() > .5 && T.gentarDingin.includes(NEGARA[id].kode) ? .7 : 1; let best: { k: Sektor; v: number; p: [number, number][]; kuat: number } | null = null;
    for (const k of S) {
      if (ops.some(o => Math.hypot(o.ux - k.x, o.uy - k.y) < 230)) continue;
      const giat = s.siasat ? s.siasat.minat(id, k.musuh) : 1; if (giat < .5 && ops.some(o => s.musuh(id, s.milikDi(...o.p[o.p.length - 1])))) continue; // garis yang beku: paling banyak satu serangan terbatas pada satu waktu
      const bisa = siap.filter(u => Math.hypot(u.x - k.x, u.y - k.y) < 330 && !(u.rumah && s.enggan(u, k.x, k.y))).sort((a, b) => s.daya(b) - s.daya(a)).slice(0, 9).reduce((a, u) => a + s.daya(u), 0);
      const rasio = (bisa * .9 + .2) / ((k.mereka * .62 + .2) * Math.sqrt(k.tahan)); if (rasio * agresif * musim * giat < 1.0) continue;
      const t = tujuan(s, id, k); if (!t || Q?.bentrok(t.p)) continue;
      const v = Math.min(3, rasio) * t.nilai * s.R.r(.7, 1.3); if (!best || v > best.v) best = { k, v, p: t.p, kuat: bisa };
    }
    if (best) {
      const k = best.k; const perlu = Math.max(2, Math.min(9, Math.ceil(k.mereka * .62 * Math.sqrt(k.tahan) * 1.9 / .95)));
      const pil = siap.filter(u => Math.hypot(u.x - k.x, u.y - k.y) < 380 && !(u.rumah && s.enggan(u, k.x, k.y))).sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - (a.tipe === 'arm' ? 190 : 0) - Math.hypot(b.x - k.x, b.y - k.y) + (b.tipe === 'arm' ? 190 : 0)).slice(0, perlu);
      const o = s.serang(id, best.p, pil.map(u => u.id));
      if (o && n.industri > 40 && n.udara < s.hari && s.R.f() < .55) s.udara(id, k.x + k.nx * 45, k.y + k.ny * 45);
      // jepitan: sektor lain ~250-480 km jauhnya menuju kota yang sama
      if (o && ops.length + 1 < batas && siap.length > pil.length + 3) {
        const e = best.p[best.p.length - 1]; const l = S.filter(q => { const d = Math.hypot(q.x - k.x, q.y - k.y); return d > 220 && d < 520 && q.nx * k.nx + q.ny * k.ny < .92; }).sort((a, b) => a.mereka / (a.kami + .1) - b.mereka / (b.kami + .1))[0];
        if (l && l.kami > l.mereka * .75) { const sisa = siap.filter(u => !u.op && Math.hypot(u.x - l.x, u.y - l.y) < 340).slice(0, perlu); const jp = lengkung([l.x - l.nx * 30, l.y - l.ny * 30], [l.nx, l.ny], [e[0] - k.nx * 20, e[1] - k.ny * 20]); if (sisa.length > 1 && !lewatAir(s, jp) && !Q?.bentrok(jp)) s.serang(id, jp, sisa.map(u => u.id)); }
      }
    }
  }
  // kantong: garis sendiri yang hampir terputus ditarik keluar
  for (const u of punya) if (s.apakahTerkepung(u) && !u.op && u.org > .3 && s.R.f() < .4) { const t = s.terdekat(id, u.x, u.y, 260).find(q => !s.apakahTerkepung(q) && (!Q || !!q.jenderal)); if (t) { const d = Math.hypot(t.x - u.x, t.y - u.y); if (d > 40 && !lewatAir(s, [[u.x, u.y], [t.x, t.y]])) s.serang(id, [[u.x, u.y], [t.x, t.y]], s.terdekat(id, u.x, u.y, 110).filter(q => s.apakahTerkepung(q) && !q.op && (!Q || !!q.jenderal)).map(q => q.id)); break; } }
  if (s.R.f() < .12) invasi(s, n, punya); if (s.R.f() < .25) diplomasi(s, n);
}

/** jalur melengkung alami dari sektor menuju kota bernilai di belakang garis musuh */
function tujuan(s: Sim, id: number, k: Sektor): { p: [number, number][]; nilai: number } | null {
  let b: [number, number] | null = null, bv = 0;
  for (const c of s.D.kota) {
    const o = s.M.milik[c.s]; if (!s.musuh(id, o)) continue; const dx = c.x - k.x, dy = c.y - k.y, d = Math.hypot(dx, dy); if (d < 30 || d > 460) continue;
    const cs = (dx * k.nx + dy * k.ny) / d; if (cs < .35) continue; const v = (Math.sqrt(c.p) * (s.N[o].ibu >= 0 && s.D.kota[s.N[o].ibu] === c ? 2.4 : 1) + 12) * cs / (1 + d / 260) * (s.siasat ? s.siasat.sasaran(id, c.n) : 1); if (v > bv) { bv = v; b = [c.x, c.y]; }
  }
  if (!b) { for (const d of [240, 150, 90]) { const x = k.x + k.nx * d, y = k.y + k.ny * d; if (s.D.walk[s.sel(x, y)] && s.musuh(id, s.milikDi(x, y))) { b = [x, y]; bv = 9; break; } } }
  if (!b) return null; const p = lengkung([k.x - k.nx * 30, k.y - k.ny * 30], [k.nx, k.ny], b);
  if (lewatAir(s, p)) return null; const J = T.khusus?.jangkau; if (J && jauhDariJalur(s, id, p) > J) bv *= .25; // serangan yang melampaui ujung rel hampir selalu harus mundur lagi
  return { p, nilai: bv };
}
/** serangan darat NPC tidak boleh memotong laut; pendaratan hanya lewat invasi() */
function lewatAir(s: Sim, p: [number, number][]) { for (let i = 1; i < p.length; i++) { const n = Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 7); for (let q = 0; q <= n; q++) { const c = s.sel(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q / n); if (!s.D.walk[c] && s.D.jenis[c] === 0) return true; } } return false; }
export function lengkung(a: [number, number], arah: [number, number], b: [number, number]): [number, number][] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), c: [number, number] = [a[0] + arah[0] * d * .45, a[1] + arah[1] * d * .45], n = Math.max(3, Math.round(d / 28)), o: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  return o;
}

function diplomasi(s: Sim, n: Negara) {
  const S = T.selera[s.sk.id]; if (!S || s.R.f() > .3) return; const l = S[NEGARA[n.id].kode]; if (!l) return;
  for (const [k, h] of l) {
    const t = idN(k); if (s.hari < h || !s.N[t].hidup || s.musuh(n.id, t) || s.kawan(n.id, t)) continue;
    const kami = kuat(s, n.id), beban = s.N.filter(q => q.hidup && s.musuh(n.id, q.id)).reduce((a, q) => a + kuat(s, q.id), 0); if (kami < (beban * .45 + kuat(s, t)) * (k === 'DE' ? .42 : 1.02)) continue;
    s.nyatakan(n.id, t); if (NEGARA[n.id].kode === 'IT' && s.musuh(idN('DE'), t)) { const d = idN('DE'); s.sekutu[n.id * 64 + d] = s.sekutu[d * 64 + n.id] = 1; } return;
  }
}
const kuat = (s: Sim, n: number) => s.U.reduce((a, u) => a + (u.nat === n ? s.daya(u) : 0), 0);

/** pendaratan: cari pantai musuh yang kosong */
function invasi(s: Sim, n: Negara, punya: Korps[]) {
  const id = n.id; if (s.hari < (T.pendarat[NEGARA[id].kode] ?? 1e9) || s.O.some(o => o.nat === id && o.jenis === 'darat' && (!n.pemain || !!o.wakil)) || s.hari - (n.mendarat ?? -999) < 75 || s.armada(id) < s.armadaMusuh(id) * .5) return;
  const siap = punya.filter(u => !u.op && !u.jalur && u.org > .8 && u.tempur < .05 && u.men > u.men0 * .8 && u.keadaan === 'garis'); if (siap.length < 8) return;
  const p = s.D.kota.filter(k => s.M.milik[k.s] === id && laut(s, k.s) >= 0), t = s.D.kota.filter(k => s.musuh(id, s.M.milik[k.s]) && laut(s, k.s) >= 0);
  let b: { a: [number, number]; e: [number, number]; m: [number, number]; v: number } | null = null;
  for (let q = 0; q < 24 && p.length && t.length; q++) {
    const a = s.R.pilih(p), e = s.R.pilih(t), d = Math.hypot(a.x - e.x, a.y - e.y); if (d < 60 || d > 900) continue; const uu = siap.filter(u => Math.hypot(u.x - a.x, u.y - a.y) < 420).length; if (uu < 7) continue;
    let j = 0; for (const u of s.U) if (s.musuh(id, u.nat) && Math.hypot(u.x - e.x, u.y - e.y) < 230) j += s.daya(u); if (j > 2) continue;
    const la = laut(s, a.s), le = laut(s, e.s); const v = Math.sqrt(e.p) / (1 + j * 2) / (1 + d / 700); if (!b || v > b.v) b = { a: [a.x, a.y], e: [e.x, e.y], m: [la, le], v };
  }
  if (!b) return; const g = s.D.gw, P = (i: number): [number, number] => [(i % g + .5) * 10, (((i / g) | 0) + .5) * 10];
  const r = jalurLaut(s, b.a, P(b.m[0]), P(b.m[1]), b.e); if (!r) return;
  s.serang(id, r, siap.sort((x, y) => Math.hypot(x.x - b!.a[0], x.y - b!.a[1]) - Math.hypot(y.x - b!.a[0], y.y - b!.a[1])).slice(0, 8).map(u => u.id)); n.mendarat = s.hari;
}
function laut(s: Sim, c: number) { const g = s.D.gw; let b = -1, bd = 99; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const j = c + y * g + x; if (s.D.jenis[j] === 0 && x * x + y * y < bd) { bd = x * x + y * y; b = j; } } return b; }
export function jalurLaut(s: Sim, a: [number, number], l1: [number, number], l2: [number, number], e: [number, number]): [number, number][] | null {
  const r = s.K.cari(l1[0], l1[1], l2[0], l2[1], () => false, true); if (!r) return null; return [a, l1, ...r.p, e];
}

/** korps penjaga pelabuhan: negara yang lautnya dikuasai musuh menyisihkan ~10% korps di pantai terancam */
function garisunPantai(s: Sim, n: Negara, punya: Korps[]) {
  const id = n.id, Q = n.pemain ? s.komando : null; for (const u of punya) if (u.jaga && !u.op && !s.kawan(id, s.milikDi(u.jaga[0], u.jaga[1]))) s.bebaskan(u);
  const jg = punya.filter(u => u.jaga && !u.op && !u.tugas && !(u.rumah && u.rumah[2] <= 60)); const kuota = s.armadaMusuh(id) > s.armada(id) * .6 && punya.length >= 12 ? Math.min(8, Math.round(punya.length * .1)) : 0;
  if (jg.length > kuota) { s.bebaskan(jg[0]); return; } if (jg.length >= kuota) return;
  const lawan = s.D.kota.filter(k => k.p > 100 && s.musuh(id, s.M.milik[k.s]) && laut(s, k.s) >= 0); let b: { x: number; y: number } | null = null, bv = 0;
  for (const k of s.D.kota) {
    if (s.M.milik[k.s] !== id || laut(s, k.s) < 0 || k.p < 60 || Q?.di(k.x, k.y)) continue; let d = 1e9; for (const l of lawan) d = Math.min(d, Math.hypot(l.x - k.x, l.y - k.y)); if (d > 700) continue;
    if (jg.some(u => Math.hypot(u.jaga![0] - k.x, u.jaga![1] - k.y) < 170)) continue; const v = Math.sqrt(k.p) / (1 + d / 250); if (v > bv) { bv = v; b = k; }
  }
  const ib = n.ibu >= 0 ? s.D.kota[n.ibu] : null; if (ib && s.M.milik[ib.s] === id && !Q?.di(ib.x, ib.y) && !jg.some(u => Math.hypot(u.jaga![0] - ib.x, u.jaga![1] - ib.y) < 60)) b = ib;
  if (!b) return; const c = punya.filter(u => !u.op && !u.jaga && !u.jalur && u.tipe === 'inf' && u.tempur < .1 && !u.tugas && !s.siasat?.dipesan(u) && !(u.rumah && s.enggan(u, b!.x, b!.y))).sort((x, y) => Math.hypot(x.x - b!.x, x.y - b!.y) - Math.hypot(y.x - b!.x, y.y - b!.y))[0];
  if (c) s.pindahkan(c, b.x, b.y);
}

/** Pasukan musuh yang mendarat tidak dibiarkan: sesudah seminggu, korps bebas terdekat digerakkan ke pijakan yang masih kecil bila bersama-sama cukup kuat. */
function usirPijakan(s: Sim, n: Negara, punya: Korps[]) {
  const id = n.id, g = s.D.gw, M = s.M; if (s.O.some(o => o.nat === id && o.nama?.startsWith('Usir'))) return;
  for (const k of s.D.kota) {
    if (!s.musuh(id, M.milik[k.s]) || !s.kawan(id, M.inti[k.s]) || !s.dekatLaut(k.s) || n.pemain && s.komando?.di(k.x, k.y)) continue; const umur = s.hari - M.direbut[k.s]; if (umur < 7 || umur > 120) continue;
    let kita = 0, dia = 0; for (let y = -8; y <= 8; y += 2) for (let x = -8; x <= 8; x += 2) { const j = k.s + y * g + x; if (x * x + y * y > 70 || !s.D.walk[j]) continue; if (s.musuh(id, M.milik[j])) dia++; else kita++; } if (dia > kita * .8) continue;
    let jaga = .1; for (const u of s.U) if (s.musuh(id, u.nat) && u.keadaan !== 'laut' && Math.hypot(u.x - k.x, u.y - k.y) < 110) jaga += s.daya(u) * (1 + .4 * u.parit);
    const d = (u: Korps) => Math.hypot(u.x - k.x, u.y - k.y), siap = punya.filter(u => !u.op && !u.jalur && !u.tugas && !u.jaga && u.keadaan === 'garis' && u.org > .6 && u.sup > .3 && d(u) < 400 && !s.siasat!.dipesan(u)).sort((a, b) => d(a) - d(b)).slice(0, 3); let kuat = 0, m = 0; for (const u of siap) { kuat += s.daya(u); m++; if (kuat > jaga * 1.3) break; } if (kuat < jaga * 1.3) continue;
    const u = siap[0], r = s.K.cari(u.x, u.y, k.x, k.y, q => !s.M.milik[q] || s.kawan(id, s.M.milik[q]) || s.musuh(id, s.M.milik[q]), false); if (!r || r.p.length < 1) continue; const p: [number, number][] = [[u.x, u.y], ...r.p, [k.x, k.y]]; if (lewatAir(s, p)) continue;
    const o = s.serang(id, p, siap.slice(0, m).map(q => q.id)); if (o) o.nama = `Usir dari ${k.n}`; return;
  }
}

/** Kota kunci tidak ditinggal kosong: satu korps menetap di tiap kota dalam daftar, paling banyak seperlima pasukan. */
function garisunKota(s: Sim, n: Negara, punya: Korps[]) {
  const L = T.khusus?.garnisun?.[NEGARA[n.id].kode]; if (!L) return; const id = n.id, jg = punya.filter(u => u.tugas === 'kota'); const lepas = (u: Korps) => { u.tugas = undefined; s.bebaskan(u); };
  for (const u of jg) if (!u.jaga || !s.kawan(id, s.milikDi(u.jaga[0], u.jaga[1]))) { lepas(u); return; } if (jg.length >= punya.length / 5) return;
  for (const nama of L) {
    const k = s.siasat!.k(nama); if (!k || n.pemain && s.komando?.di(k.x, k.y) || !s.kawan(id, s.M.milik[k.s]) || jg.some(u => Math.hypot(u.jaga![0] - k.x, u.jaga![1] - k.y) < 40)) continue;
    const c = punya.filter(u => !u.op && !u.jaga && !u.jalur && !u.tugas && !s.siasat!.dipesan(u) && u.tipe === 'inf' && u.tempur < .1 && !(u.rumah && s.enggan(u, k.x, k.y))).sort((x, y) => Math.hypot(x.x - k.x, x.y - k.y) - Math.hypot(y.x - k.x, y.y - k.y))[0]; if (!c || Math.hypot(c.x - k.x, c.y - k.y) > 700) continue; s.pindahkan(c, k.x, k.y); c.tugas = 'kota'; return;
  }
}

/** Pihak pendudukan menyisihkan sampai sepersembilan korpsnya untuk menjaga rel yang paling sering diputus gerilya. */
function garisunJalur(s: Sim, n: Negara, punya: Korps[]) {
  if (!T.khusus?.gerilya?.penjaga.includes(NEGARA[n.id].kode)) return; const id = n.id, jg = punya.filter(u => u.tugas === 'rel'), kuota = Math.min(5, Math.floor(punya.length / 9)); const lepas = (u: Korps) => { u.tugas = undefined; s.bebaskan(u); };
  for (const u of jg) if (!u.jaga || !s.kawan(id, s.milikDi(u.jaga[0], u.jaga[1]))) { lepas(u); return; } if (jg.length > kuota) { lepas(jg[0]); return; } if (jg.length >= kuota) return;
  const t = s.siasat!.jalurRawan(id).find(q => !(n.pemain && s.komando?.di(q.x, q.y)) && !s.U.some(u => u.tugas === 'rel' && u.jaga && Math.hypot(u.jaga[0] - q.x, u.jaga[1] - q.y) < 160)); if (!t) return;
  const c = punya.filter(u => !u.op && !u.jaga && !u.jalur && !u.tugas && !s.siasat!.dipesan(u) && u.tipe === 'inf' && u.tempur < .05 && !(u.rumah && s.enggan(u, t.x, t.y))).sort((x, y) => Math.hypot(x.x - t.x, x.y - t.y) + x.beban * 40 - Math.hypot(y.x - t.x, y.y - t.y) - y.beban * 40)[0]; if (c && Math.hypot(c.x - t.x, c.y - t.y) < 900) { s.pindahkan(c, t.x, t.y); c.tugas = 'rel'; }
}

/** Rantai garis depan: sisi-sisi sel yang bersentuhan dengan musuh dirangkai jadi polyline berarah. */
import type { Sim } from './sim';

export interface Rantai {
  /** titik km, rapat ~10 km; sisi A selalu di kanan arah jalan (layar, y ke bawah) */
  p: Float32Array; n: number;
  /** negara di tiap ruas: A (kanan) dan B (kiri) */
  a: Uint8Array; b: Uint8Array;
  /** sel sisi A dan sisi B tiap ruas */
  sa: Int32Array; sb: Int32Array;
  panjang: number;
}

/** kelompok koalisi: 0..n, negara yang saling bersekutu punya nomor sama */
export function koalisi(s: Sim): Int8Array {
  const g = new Int8Array(64).fill(-1); let k = 0;
  for (const n of s.N) {
    if (!n.hidup || !n.ikut || g[n.id] >= 0) continue; const st = [n.id]; g[n.id] = k;
    while (st.length) { const a = st.pop()!; for (const m of s.N) if (m.hidup && m.ikut && g[m.id] < 0 && s.sekutu[a * 64 + m.id]) { g[m.id] = k; st.push(m.id); } }
    k++;
  }
  return g;
}

export function rantaiFront(s: Sim): Rantai[] {
  const { M, D } = s, gw = D.gw, kl = koalisi(s);
  // tepi berarah antar titik kisi; A (kelompok lebih kecil) di kanan
  const keluar = new Map<number, number[]>(); const A: number[] = [], B: number[] = [], T: number[] = [], F: number[] = [];
  const P = (x: number, y: number) => y * (gw + 1) + x;
  for (let k = 0; k < M.nFront; k++) {
    const i = M.front[k], x = i % gw, y = (i / gw) | 0, m = M.milik[i], km = kl[m]; if (km < 0 || s.N[m].lemah) continue;
    for (let d = 0; d < 4; d++) {
      const j = i + (d === 0 ? 1 : d === 1 ? gw : d === 2 ? -1 : -gw); if (!D.walk[j]) continue; const o = M.milik[j]; if (!s.musuh(m, o) || s.N[o].lemah) continue;
      if (kl[o] < km || (kl[o] === km && o < m)) continue; // tiap sisi sekali saja, dari pihak A
      // arah searah jarum jam mengelilingi sel i
      let f: number, t: number;
      if (d === 0) { f = P(x + 1, y); t = P(x + 1, y + 1); } else if (d === 1) { f = P(x + 1, y + 1); t = P(x, y + 1); } else if (d === 2) { f = P(x, y + 1); t = P(x, y); } else { f = P(x, y); t = P(x + 1, y); }
      const e = A.length; A.push(i); B.push(j); F.push(f); T.push(t); const q = keluar.get(f); if (q) q.push(e); else keluar.set(f, [e]);
    }
  }
  const pakai = new Uint8Array(A.length), masuk = new Map<number, number>(); for (const t of T) masuk.set(t, (masuk.get(t) ?? 0) + 1);
  const out: Rantai[] = [];
  const jalan = (e0: number) => {
    const es: number[] = []; let e = e0;
    while (e >= 0 && !pakai[e]) { pakai[e] = 1; es.push(e); const q = keluar.get(T[e]); e = -1; if (q) for (const c of q) if (!pakai[c]) { e = c; break; } }
    const n = es.length + 1, p = new Float32Array(n * 2), a = new Uint8Array(es.length), b = new Uint8Array(es.length), sa = new Int32Array(es.length), sb = new Int32Array(es.length);
    es.forEach((q, i) => { p[i * 2] = (F[q] % (gw + 1)) * 10; p[i * 2 + 1] = ((F[q] / (gw + 1)) | 0) * 10; a[i] = M.milik[A[q]]; b[i] = M.milik[B[q]]; sa[i] = A[q]; sb[i] = B[q]; });
    const l = es[es.length - 1]; p[n * 2 - 2] = (T[l] % (gw + 1)) * 10; p[n * 2 - 1] = ((T[l] / (gw + 1)) | 0) * 10;
    out.push({ p, n, a, b, sa, sb, panjang: es.length * 10 });
  };
  for (let e = 0; e < A.length; e++) if (!pakai[e] && !masuk.get(F[e])) jalan(e);
  for (let e = 0; e < A.length; e++) if (!pakai[e]) jalan(e);
  return out.sort((x, y) => y.panjang - x.panjang);
}

/** Rata-rata bergerak beberapa kali: membuang gerigi kisi, menyisakan lengkung besar. */
export function halus(p: Float32Array, n: number, jendela: number, kali = 2): Float32Array {
  let a = p.slice(0, n * 2); const tutup = n > 3 && Math.hypot(p[0] - p[n * 2 - 2], p[1] - p[n * 2 - 1]) < 1;
  for (let k = 0; k < kali; k++) {
    const b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const h = tutup ? jendela : Math.min(jendela, i, n - 1 - i); let x = 0, y = 0; for (let j = -h; j <= h; j++) { const q = tutup ? ((i + j) % (n - 1) + (n - 1)) % (n - 1) : i + j; x += a[q * 2]; y += a[q * 2 + 1]; } b[i * 2] = x / (2 * h + 1); b[i * 2 + 1] = y / (2 * h + 1); }
    a = b;
  }
  return a;
}

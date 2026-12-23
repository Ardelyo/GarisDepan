import { describe, expect, it } from 'vitest';
import { Laras } from '../src/perang/ui/laras';

/** jalankan `detik` di perangkat tiruan: GPU butuh `gpu` ms pada skala penuh, layar dikunci kelipatan `vsync` */
const jalan = (L: Laras, detik: number, gpu: number, cpu: number, vsync = 16.67, terukur = false) => { let t = 0; const s: number[] = []; while (t < detik * 1000) { const g = gpu * L.skala ** 2, d = Math.ceil(Math.max(g, cpu) / vsync - 1e-6) * vsync; L.catat(d, cpu, terukur ? g : undefined); t += d; s.push(L.skala); } return s; };
const rata = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

describe('resolusi adaptif', () => {
  it('layar dikunci 30 fps: resolusi tetap penuh, bukan jatuh ke separuh', () => { for (const terukur of [true, false]) { const L = new Laras(), s = jalan(L, 300, 5, 4, 33.3, terukur); expect(L.skala).toBe(1); expect(rata(s)).toBeGreaterThan(.98); expect(L.ubah).toBeLessThanOrEqual(8); } });
  it('GPU pas-pasan menetap di skala yang sanggup tanpa naik-turun', () => { const L = new Laras(); const s = jalan(L, 300, 24, 5); expect(L.ubah).toBeLessThanOrEqual(12); const akhir = rata(s.slice(-3000)); expect(akhir).toBeGreaterThan(.65); expect(akhir).toBeLessThan(.86); });
  it('GPU lemah turun ke batas bawah', () => { const L = new Laras(); jalan(L, 20, 60, 5); expect(L.skala).toBeLessThanOrEqual(.5); });
  it('CPU yang penuh mengurangi efek, bukan ketajaman peta', () => { const L = new Laras(); jalan(L, 60, 6, 30); expect(L.skala).toBe(1); expect(L.hemat).toBeLessThan(.6); });
});

/**
 * Bujur dan lintang ke satuan peta Asia Tenggara (1 satuan = 500 m, 8000 x 6400, (0,0) di barat laut).
 * Lambert azimut sama luas berpusat di 112,95 BT 3,15 LU: jarak hampir benar di sekitar khatulistiwa, luas selalu benar. Sama dengan tools/peta/asteng/bingkai.py; diuji di tests/asteng-data.test.ts.
 */
const R = Math.PI / 180, R0 = 6371.0088 * 2, L0 = 112.95 * R, F0 = 3.15 * R, S0 = Math.sin(F0), C0 = Math.cos(F0);
export function proyeksiAsteng(lon: number, lat: number): [number, number] {
  const d = lon * R - L0, f = lat * R, s = Math.sin(f), c = Math.cos(f), k = R0 * Math.sqrt(2 / (1 + S0 * s + C0 * c * Math.cos(d)));
  return [4000 + k * c * Math.sin(d), 3200 - k * (C0 * s - S0 * c * Math.cos(d))];
}

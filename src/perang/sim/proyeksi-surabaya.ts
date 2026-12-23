/**
 * Bujur dan lintang WGS84 ke satuan peta Surabaya (1 satuan = 10 m, 1400 x 1600, (0,0) di barat laut).
 * Kisi lembar 1945: N.E.I. Southern Zone, kerucut konformal Lambert, elipsoid Bessel 1841. Sama dengan tools/peta/surabaya/kisi.py; diuji di tests/surabaya-data.test.ts.
 */
const R = Math.PI / 180, A = 6377397.155, F = 1 / 299.1528128, E2 = F * (2 - F), E = Math.sqrt(E2), K0 = .9997, F0 = -8 * R, L0 = 110 * R;
const GESER = [377, -681, 50]; // WGS84 ke datum Batavia, meter
const t = (f: number) => Math.tan(Math.PI / 4 - f / 2) / ((1 - E * Math.sin(f)) / (1 + E * Math.sin(f))) ** (E / 2);
const S = Math.sin(F0), FK = Math.cos(F0) / Math.sqrt(1 - E2 * S * S) / (S * t(F0) ** S), R0 = A * FK * t(F0) ** S * K0;
export function proyeksiSurabaya(lon: number, lat: number): [number, number] {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), l = lon * R, p = lat * R, v = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
  const X = v * Math.cos(p) * Math.cos(l) + GESER[0], Y = v * Math.cos(p) * Math.sin(l) + GESER[1], Z = v * (1 - e2) * Math.sin(p) + GESER[2], q = Math.hypot(X, Y);
  let b = Math.atan2(Z, q * (1 - E2)); for (let i = 0; i < 6; i++) b = Math.atan2(Z + E2 * A / Math.sqrt(1 - E2 * Math.sin(b) ** 2) * Math.sin(b), q);
  const r = A * FK * t(b) ** S * K0, th = S * (Math.atan2(Y, X) - L0); return [(550000 + r * Math.sin(th) - 845500) / 10, (489000 - (400000 + R0 - r * Math.cos(th))) / 10];
}

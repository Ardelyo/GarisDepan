export class Acak {
  constructor(public s: number) { this.s = s >>> 0 || 1; }
  f() { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  r(a: number, b: number) { return a + (b - a) * this.f(); }
  i(n: number) { return Math.floor(this.f() * n); }
  pilih<T>(a: T[]): T { return a[this.i(a.length)]; }
}

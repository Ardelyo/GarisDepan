/** Data dunia hasil panggang tools/peta/bake.py. Satu sel = 10 km. */
export interface Kota { n: string; x: number; y: number; /** ribu jiwa */ p: number; c: number; /** indeks sel */ s: number; /** jenis tempat di peta kota: stasiun, rumahsakit, ... */ jenis?: string }

export interface Dunia {
  gw: number; gh: number; n: number;
  km: [number, number]; sel: number;
  kode: string[];
  kota: Kota[];
  /** indeks kota + 1 per sel, 0 = tidak ada */
  kotaDi: Uint16Array;
  /** 0 air, 1 darat, 2 selat/danau kecil (bisa dilintasi, lambat), 3 pulau kecil (statis) */
  jenis: Uint8Array;
  walk: Uint8Array;
  gunung: Uint8Array; hutan: Uint8Array; jalan: Uint8Array; rel: Uint8Array; sungai: Uint8Array; kering: Uint8Array;
  pantai: Uint8Array;
  /** hanya di peta yang membawanya: sawah, kuat musim hujan, dan nomor wilayah hujannya */ sawah?: Uint8Array; hujan?: Uint8Array; /** nomor daerah hujan per sel, mulai 1 */ muson?: Uint8Array;
  /** kebasahan 0..1 tiap bulan untuk tiap daerah hujan, dan sebutan pendek daerahnya */ basah?: number[][]; namaMuson?: string[]; /** rel dan jalan yang baru ada sejak tahun `buka` */ jalurBaru?: { jenis: string; buka: number; s: number[] }[]; /** sel yang terendam banjir Sungai Kuning 1938 */ banjir1938?: number[];
  /** pengali kecepatan medan 0..1.3, dipanggang sekali */
  laju: Float32Array;
  /** pengali pertahanan medan >= 1 */
  tahan: Float32Array;
  /** noise statis 0.45..1.55: membuat garis maju bergerigi seperti jari, tanpa bergetar saat diam */
  riak: Float32Array;
  awal: Record<number, { milik: Uint8Array; utuh: Uint8Array }>;
  /** sel air dekat pantai menyalin pemilik sel darat terdekat supaya tepi pantai selalu terisi warna */
  bayang: Int32Array; bayangSumber: Int32Array;
  /** semua lapisan mentah menurut namanya; dibaca aturan medan teater (laga.ts) */ lapis?: Record<string, Uint8Array>;
  /** beban medan gurun, rimba, dan rawa; hanya peta yang membawanya */ berat?: Uint8Array;
  /** lapisan yang berbeda pada tahun tertentu; dipasang duniaTahun() */ tambal?: Record<string, Tambal>;
  /** petak jalur.webp yang diganti menurut tahun */ jalurTahun?: { petak: number; tahun: number[]; s: number[] };
  /** tambang, kilang, dan lumbung untuk ditandai di peta */ sumber?: { jenis: string; n: string; s: number; skala: number; buka?: number }[];
  /** nama laut, selat, pulau, dan gunung yang dibawa petanya sendiri; peta lama menulisnya di geografi.ts */ nama?: NamaPeta[];
  /** lapangan terbang: letak, selnya, kota terdekat, dan besarnya 1..3 */ lapangan?: Lapangan[];
  /** lebar lembar tekstur aslinya bila bukan 4096: jarak pantai dan jalur dihitung dalam piksel itu */ tex?: number;
}
/** z0..z1 = rentang zoom dalam piksel per satuan peta, r derajat searah jarum jam, m tinggi gunung dalam meter, v gunung berapi */
export interface NamaPeta { n: string; j: 'laut' | 'teluk' | 'selat' | 'danau' | 'sungai' | 'pulau' | 'kawasan' | 'pegunungan' | 'gunung' | 'tanjung'; x: number; y: number; u: number; z0: number; z1: number; r?: number; m?: number; v?: number; k?: string }
export interface Lapangan { n: string; x: number; y: number; s: number; kota?: string; besar: number; /** 0 = letak atau statusnya belum pasti */ yakin?: number; /** pangkalan pesawat laut */ laut?: number; cat?: string }
type Lapisan = 'rel' | 'jalan' | 'sungai' | 'berat';
type Tambal = Partial<Record<Lapisan, { s: number[]; v: number[] }>>;

interface Meta { km: [number, number]; sel: number; gw: number; gh: number; lapisan: string[]; negara: string[]; kota: Kota[]; muson?: { n: string; basah: number[] }[]; jalurBaru?: Dunia['jalurBaru']; banjir1938?: number[]; tambal?: Dunia['tambal']; jalurTahun?: Dunia['jalurTahun']; sumber?: Dunia['sumber']; nama?: NamaPeta[]; lapangan?: Lapangan[]; tex?: [number, number]; /** jembatan peta kota: selnya, dan titiknya */ jembatan?: { s: number }[] }

function hash2(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash2(xi, yi) * (1 - u) + hash2(xi + 1, yi) * u) * (1 - v) + (hash2(xi, yi + 1) * (1 - u) + hash2(xi + 1, yi + 1) * u) * v;
}

/** pengali laju dan pertahanan satu sel dari lapisan medannya */
function hitungMedan(i: number, jenis: number, L: Pick<Dunia, 'gunung' | 'hutan' | Exclude<Lapisan, 'berat'>> & { berat?: Uint8Array }, kota: number, laju: Float32Array, tahan: Float32Array) {
  const g = L.gunung[i] / 255, h = L.hutan[i] / 255, s = L.sungai[i] / 255, j = Math.max(L.jalan[i], L.rel[i]) / 255;
  let v = (1 - .78 * Math.min(1, g * 1.25)) * (1 - .38 * h) * (1 - .55 * Math.min(1, s * 1.3));
  v *= 1 + .38 * j; if (jenis === 2) v = .16; if (kota) v *= .42;
  if (L.berat) v *= 1 - .6 * L.berat[i] / 255; // gurun, dataran tinggi, rimba basah, rawa
  laju[i] = Math.max(L.berat ? .06 : .1, v);
  tahan[i] = 1 + .95 * Math.min(1, g * 1.2) + .28 * h + .42 * Math.min(1, s * 1.3) + (kota ? .8 : 0) + (jenis === 2 ? 1 : 0);
}

export function rakitDunia(meta: Meta, raw: Uint8Array): Dunia {
  const { gw, gh } = meta, n = gw * gh;
  const L = {} as Record<string, Uint8Array> & Pick<Dunia, 'gunung' | 'hutan' | 'jalan' | 'rel' | 'sungai'>;
  meta.lapisan.forEach((k, i) => { L[k] = raw.slice(i * n, (i + 1) * n); }); for (const k of ['gunung', 'hutan', 'jalan', 'rel', 'sungai', 'kering']) L[k] ??= new Uint8Array(n); if (meta.jembatan) { const b = L.jembatan ??= new Uint8Array(n); for (const q of meta.jembatan) b[q.s] = 255; } // peta kota boleh tidak membawa lapisan yang tidak dipakainya
  const walk = new Uint8Array(n), pantai = new Uint8Array(n), laju = new Float32Array(n), tahan = new Float32Array(n), riak = new Float32Array(n);
  for (let i = 0; i < n; i++) walk[i] = L.jenis[i] === 1 || L.jenis[i] === 2 ? 1 : 0;
  // tepi peta tidak dipakai supaya tetangga 8 arah selalu sah
  for (let x = 0; x < gw; x++) { walk[x] = 0; walk[(gh - 1) * gw + x] = 0; }
  for (let y = 0; y < gh; y++) { walk[y * gw] = 0; walk[y * gw + gw - 1] = 0; }
  const kotaDi = new Uint16Array(n);
  // kota pantai yang titik aslinya jatuh di laut digeser ke dalam selnya sendiri: kalau tidak, serangan ke Singapura dikira berakhir di air
  if (L.berat) for (const k of meta.kota) { const X = (k.s % gw) * 10, Y = ((k.s / gw) | 0) * 10; k.x = Math.min(X + 9, Math.max(X + 1, k.x)); k.y = Math.min(Y + 9, Math.max(Y + 1, k.y)); }
  meta.kota.forEach((k, i) => { if (!kotaDi[k.s]) kotaDi[k.s] = i + 1; });
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
    const i = y * gw + x; if (!walk[i]) continue;
    pantai[i] = !walk[i - 1] || !walk[i + 1] || !walk[i - gw] || !walk[i + gw] ? 1 : 0;
    hitungMedan(i, L.jenis[i], L, kotaDi[i], laju, tahan);
    const a = noise(x / 5.2, y / 5.2), b = noise(x / 2.1 + 40, y / 2.1), c = noise(x / 13 + 9, y / 13 + 70);
    // rata-ratanya tetap 1; kontrasnya dibuat tinggi supaya garis tidak maju serempak lurus mengikuti baris petak
    riak[i] = Math.max(.3, 1 + (a * .5 + b * .28 + c * .42 - .6) * 1.6);
  }
  // bayangan pantai
  const by: number[] = [], bs: number[] = [];
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const i = y * gw + x; if (L.jenis[i] === 1 || (L.jenis[i] === 2 && walk[i])) continue;
    let best = 1e9, src = -1;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
      const j = Y * gw + X; if (!walk[j]) continue; const d = dx * dx + dy * dy; if (d < best) { best = d; src = j; }
    }
    if (src >= 0 && L.jenis[i] !== 3) { by.push(i); bs.push(src); }
  }
  return {
    gw, gh, n, km: meta.km, sel: meta.sel, kode: meta.negara, kota: meta.kota, kotaDi, jenis: L.jenis, walk,
    gunung: L.gunung, hutan: L.hutan, jalan: L.jalan, rel: L.rel, sungai: L.sungai, kering: L.kering, pantai, laju, tahan, riak, ...musimDari(meta, L),
    awal: Object.fromEntries(meta.lapisan.filter(k => /^o\d{4}$/.test(k)).map(k => [+k.slice(1), { milik: L[k], utuh: L['i' + k.slice(1)] }])),
    bayang: Int32Array.from(by), bayangSumber: Int32Array.from(bs), lapis: L,
  };
}

/** lapisan dan daftar yang hanya dimiliki sebagian peta */
/** sebutan daerah hujan di berita, bila kata pertamanya kurang mewakili */
const SEBUTAN: Record<string, string> = { Arakan: 'Burma selatan', Benggala: 'Benggala dan Burma utara', 'India utara': 'India', Thailand: 'Thailand dan Indocina', 'Luzon barat': 'Filipina barat', 'Luzon timur': 'Filipina timur', Kalimantan: 'Borneo' };
function musimDari(meta: Meta, L: Record<string, Uint8Array>): Partial<Dunia> { const o: Partial<Dunia> = {}; if (L.sawah) o.sawah = L.sawah; if (L.hujan) o.hujan = L.hujan; if (L.muson && meta.muson) { o.muson = L.muson; o.namaMuson = meta.muson.map(m => { const a = m.n.split(/, | dan | \(/)[0]; return SEBUTAN[a] ?? a; }); o.basah = meta.muson.map(m => m.basah); } if (meta.jalurBaru) o.jalurBaru = meta.jalurBaru; if (meta.banjir1938) o.banjir1938 = meta.banjir1938; if (L.berat) o.berat = L.berat; if (meta.tambal) o.tambal = meta.tambal; if (meta.jalurTahun) o.jalurTahun = meta.jalurTahun; if (meta.sumber) o.sumber = meta.sumber; if (meta.nama) o.nama = meta.nama; if (meta.lapangan) o.lapangan = meta.lapangan; if (meta.tex) o.tex = meta.tex[0]; return o; }

const setahun = new WeakMap<Dunia, { tahun: number; D: Dunia }>();
/**
 * Dunia pada tahun mulai sebuah skenario: rel yang belum dibuka dicabut, sungai yang berpindah dipindahkan. Peta tanpa tambalan dikembalikan apa adanya.
 * Dunia asalnya tidak disentuh, dan lapisan yang tidak berubah dipakai bersama. Hanya tahun terakhir yang disimpan.
 */
export function duniaTahun(D: Dunia, tahun: number): Dunia {
  const T = D.tambal?.[tahun]; if (!T) return D; const lama = setahun.get(D); if (lama?.tahun === tahun) return lama.D;
  const o: Dunia = { ...D, tambal: undefined, laju: D.laju.slice(), tahan: D.tahan.slice() }, kena = new Set<number>();
  for (const k of Object.keys(T) as Lapisan[]) { const asal = D[k], q = T[k]!; if (!asal) continue; const b = o[k] = asal.slice(); q.s.forEach((i, z) => { b[i] = q.v[z]; if (D.walk[i]) kena.add(i); }); }
  for (const i of kena) hitungMedan(i, D.jenis[i], o, D.kotaDi[i], o.laju, o.tahan);
  setahun.set(D, { tahun, D: o }); return o;
}

/** folder: subfolder teater di dalam peta/ */
export async function muatDunia(base: string, folder = ''): Promise<Dunia> {
  const [meta, buf] = await Promise.all([
    fetch(base + 'peta/' + folder + 'dunia.json').then(r => r.json() as Promise<Meta>),
    fetch(base + 'peta/' + folder + 'sel.dat').then(r => r.arrayBuffer()),
  ]);
  const st = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return rakitDunia(meta, new Uint8Array(await new Response(st).arrayBuffer()));
}

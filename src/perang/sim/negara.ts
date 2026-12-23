/** Identitas negara. Indeks mengikuti CODES di bake.py. */
export type Bentuk = 'belah' | 'bulat' | 'kotak';
export type Blok = 'poros' | 'sekutu' | 'komintern' | '';
export interface NegaraMeta {
  kode: string; nama: string; sifat: string; ibu: string;
  /** warna isi wilayah per tema: operasi (gelap), atlas (terang), satelit */
  w: [string, string, string];
  /** warna panah & aksen */
  aksen: string;
  mutu: number;
}
const N = (kode: string, nama: string, sifat: string, ibu: string, w: [string, string, string], aksen: string, mutu = .8): NegaraMeta => ({ kode, nama, sifat, ibu, w, aksen, mutu });

export const NEGARA: NegaraMeta[] = [
  N('--', 'Tak bertuan', '', '', ['#3a4547', '#d8d8cc', '#8b9198'], '#9aa5a8', .5),
  N('DE', 'Jerman', 'Jerman', 'Berlin', ['#2b373b', '#777a68', '#a3303f'], '#d6dde0', 1.12),
  N('SU', 'Uni Soviet', 'Soviet', 'Moskwa', ['#552a2f', '#b98268', '#b0525c'], '#e0455c', .82),
  N('UK', 'Britania Raya', 'Britania', 'London', ['#33502f', '#6f96cb', '#5966b4'], '#4fc76a', 1),
  N('FR', 'Prancis', 'Prancis', 'Paris', ['#25505b', '#86a3e4', '#4c8dc4'], '#38b8c9', .78),
  N('IT', 'Italia', 'Italia', 'Roma', ['#4d4f2d', '#8f8a66', '#8d7a3a'], '#c9bd55', .66),
  N('PL', 'Polandia', 'Polandia', 'Warsawa', ['#5b3b4c', '#d59aa4', '#b06a92'], '#e88fae', .72),
  N('ES', 'Spanyol', 'Spanyol', 'Madrid', ['#5a4a2c', '#ddc98d', '#a8935a'], '#e3b95a', .66),
  N('PT', 'Portugal', 'Portugal', 'Lisboa', ['#36524a', '#a9c8ab', '#6f9d84'], '#7cc9a0', .62),
  N('IE', 'Irlandia', 'Irlandia', 'Dublin', ['#3e5a38', '#bcd4a6', '#7ba06c'], '#9bd47e', .6),
  N('IS', 'Islandia', 'Islandia', '', ['#41535b', '#d3dbe0', '#92a3ad'], '#b9ced8', .5),
  N('NO', 'Norwegia', 'Norwegia', 'Oslo', ['#374a5e', '#c2cddc', '#7a91b0'], '#94b8e0', .72),
  N('SE', 'Swedia', 'Swedia', 'Stockholm', ['#475567', '#d5dae2', '#8f9fb8'], '#a9c3ea', .78),
  N('FI', 'Finlandia', 'Finlandia', 'Helsinki', ['#3c5566', '#b7cbd6', '#6fa0bd'], '#86c6ea', 1.02),
  N('DK', 'Denmark', 'Denmark', 'Kopenhagen', ['#5a4247', '#ddb9b4', '#b0807f'], '#e8a4a0', .6),
  N('NL', 'Belanda', 'Belanda', 'Amsterdam', ['#694a2c', '#e6b98a', '#c08a50'], '#f0a350', .66),
  N('BE', 'Belgia', 'Belgia', 'Brussel', ['#5d5530', '#e0d29a', '#b3a55c'], '#e6d468', .68),
  N('CH', 'Swiss', 'Swiss', 'Bern', ['#514545', '#e3d6cf', '#b39c98'], '#e0c0b8', .86),
  N('SK', 'Slowakia', 'Slowakia', '', ['#3b4660', '#a7abc6', '#7680b0'], '#9aa6e4', .6),
  N('HU', 'Hungaria', 'Hungaria', 'Budapest', ['#3f4f3f', '#a5ad8c', '#73906c'], '#a2c98a', .66),
  N('RO', 'Rumania', 'Rumania', 'Bukares', ['#4e4a34', '#b5a878', '#97894e'], '#d6c36c', .62),
  N('YU', 'Yugoslavia', 'Yugoslavia', 'Beograd', ['#41415c', '#b8b0d0', '#8177b4'], '#aba0ec', .64),
  N('BG', 'Bulgaria', 'Bulgaria', 'Sofia', ['#3a5247', '#a3bda4', '#649c80'], '#7fd0a4', .64),
  N('GR', 'Yunani', 'Yunani', 'Athena', ['#30525f', '#9fc7d6', '#4f9fbd'], '#66c8ea', .74),
  N('TR', 'Turki', 'Turki', 'Ankara', ['#5e3d34', '#dfae96', '#b5745c'], '#eb9574', .76),
  N('EE', 'Estonia', 'Estonia', 'Tallinn', ['#3c5463', '#bcd0da', '#7ba3b8'], '#97cbe4', .62),
  N('LV', 'Latvia', 'Latvia', 'Riga', ['#573a44', '#d3a9b4', '#a6687e'], '#dc8ca6', .62),
  N('LT', 'Lituania', 'Lituania', 'Vilnius', ['#54562f', '#d3d49c', '#a0a355'], '#d8dc6e', .62),
  N('IQ', 'Irak', 'Irak', 'Bagdad', ['#4c4636', '#d6c8a4', '#a09064'], '#d8c184', .5),
  N('IR', 'Iran', 'Iran', 'Teheran', ['#4f4238', '#dcc3a8', '#a88468'], '#dfab80', .52),
  N('SA', 'Arab Saudi', 'Saudi', '', ['#4a4b3b', '#e2dcbd', '#a7a176'], '#d6ce98', .48),
  N('VI', 'Prancis Vichy', 'Vichy', 'Lyon', ['#3a5560', '#a6ac99', '#6d93a8'], '#8cc2d6', .64),
];
/** pengali industri dan armada; kota memakai populasi modern, jadi kekuatan ekonomi era itu dikoreksi di sini */
export const EKONOMI: Record<string, number> = { DE: 2.5, SU: .92, UK: 1.75, FR: .82, IT: 1.1, PL: 1.25, FI: 3.2, RO: 1.5, HU: 1.5, BE: 1.6, NL: 1.3, GR: 1.6, YU: 1.5, BG: 1.4, TR: .6, IR: .3, IQ: .3, ES: .8 };
export const ARMADA: Record<string, number> = { UK: 6, FR: 2.2, IT: 1.7, DE: 1.1, SU: .7 };
export const idN = (k: string) => NEGARA.findIndex(n => n.kode === k);

export interface Kekuatan { inf: number; arm: number }
export interface Skenario {
  id: string; judul: string; sub: string; tahun: 1939 | 1941; mulai: string;
  blok: Record<Exclude<Blok, ''>, string[]>;
  perang: [string, string][];
  pasukan: Record<string, [number, number]>;
  /** negara yang disarankan untuk dimainkan */
  main: string[];
}
export const SKENARIO: Skenario[] = [
  {
    id: 'timur41', judul: 'Front Timur', sub: 'Juni 1941. Garis 2.000 km langsung terbuka.', tahun: 1941, mulai: '1941-06-22',
    blok: { poros: ['DE', 'IT', 'RO', 'HU', 'SK', 'FI', 'BG'], sekutu: ['UK', 'SU'], komintern: [] },
    perang: [['DE', 'SU'], ['DE', 'UK']],
    pasukan: { DE: [58, 13], IT: [15, 2], RO: [10, 1], HU: [4, 0], SK: [1, 0], FI: [8, 0], BG: [4, 0], SU: [66, 12], UK: [15, 4], VI: [5, 0], TR: [12, 0], ES: [9, 0], PT: [3, 0], SE: [5, 0], CH: [4, 0], IR: [4, 0], IQ: [2, 0], IE: [1, 0], SA: [1, 0] },
    main: ['SU', 'DE', 'UK', 'FI', 'RO', 'IT'],
  },
  {
    id: 'eropa39', judul: 'Eropa 1939', sub: 'September 1939. Semua negara masih bisa memilih jalannya.', tahun: 1939, mulai: '1939-09-01',
    blok: { poros: ['DE', 'SK'], sekutu: ['UK', 'FR', 'PL'], komintern: ['SU'] },
    perang: [['DE', 'PL'], ['DE', 'UK'], ['DE', 'FR']],
    pasukan: { DE: [44, 8], SK: [1, 0], PL: [19, 1], UK: [11, 2], FR: [38, 4], SU: [54, 9], IT: [24, 2], ES: [9, 0], PT: [3, 0], IE: [1, 0], NO: [2, 0], SE: [5, 0], FI: [7, 0], DK: [1, 0], NL: [5, 0], BE: [8, 0], CH: [5, 0], HU: [4, 0], RO: [11, 0], YU: [11, 0], BG: [5, 0], GR: [7, 0], TR: [12, 0], EE: [1, 0], LV: [1, 0], LT: [1, 0], IQ: [2, 0], IR: [4, 0], SA: [1, 0] },
    main: ['DE', 'FR', 'PL', 'SU', 'UK', 'IT', 'TR', 'ES'],
  },
];

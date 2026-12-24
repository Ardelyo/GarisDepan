/**
 * Teater Asia: Tiongkok 1937 dan Asia Tenggara 1941. Seluruhnya data; aturannya dijalankan khusus.ts dan cuaca.ts.
 *
 * Skala: di Tiongkok satu korps = sekitar 45.000 orang (dua divisi Jepang, satu kelompok tentara Tiongkok). Di selatan satu
 * satuan = satu divisi atau detasemen; `skala` menyatakan ukurannya. Nama kota mengikuti tools/peta/asia/kota-*.tsv.
 * Nama negara dan kabar ditulis netral: pemerintahan yang dibentuk pendudukan disebut menurut tempatnya, dan pihak
 * mana pun tidak dipuji atau diejek.
 */
import type { Khusus, Letak, LL, Menang, NegaraMeta, Skenario, Teater } from './negara';
const N = (kode: string, nama: string, sifat: string, ibu: string, w: [string, string, string], aksen: string, mutu: number): NegaraMeta => ({ kode, nama, sifat, ibu, w, aksen, mutu });

/** Warna dicari dengan pengoptimal lalu dijaga tests/asia-data.test.ts: JP, CN, UK, NL, SU berjarak CIEDE2000 minimal 17 satu sama lain, minimal 14 dari tetangganya. */
const NEGARA_ASIA: NegaraMeta[] = [
  N('--', 'Tak bertuan', '', '', ['#3a4547', '#d8d8cc', '#8b9198'], '#9aa5a8', .5),
  N('JP', 'Jepang', 'Jepang', 'Tokyo', ['#722430', '#db847f', '#be565e'], '#ff8495', 1.04),
  N('CN', 'Tiongkok', 'Tiongkok', 'Nanking', ['#083752', '#649ff9', '#2c679c'], '#65bbfa', .35),
  N('CP', 'Komunis Tiongkok', 'Komunis Tiongkok', "Yan'an", ['#713764', '#c38eb7', '#a75194'], '#fd8ce3', .5),
  N('MZ', 'Manchukuo', 'Manchukuo', 'Hsinking', ['#5e4335', '#caaf94', '#9e7b59'], '#e2a687', .34),
  N('MJ', 'Mengjiang', 'Mengjiang', 'Kalgan', ['#6c603a', '#e2d797', '#b6a455'], '#cab260', .34),
  N('NJ', 'Pemerintah Nanking', 'Pemerintah Nanking', 'Nanking', ['#7e4f3f', '#e6b699', '#c98a66'], '#fd9978', .3),
  N('SU', 'Uni Soviet', 'Soviet', 'Khabarovsk', ['#413059', '#9f8ec8', '#7e5fa8'], '#c9a1ff', .86),
  N('MN', 'Mongolia', 'Mongolia', 'Ulan Bator', ['#524f5b', '#d0bfcf', '#948ba4'], '#b7aed6', .5),
  { ...N('UK', 'Britania Raya', 'Britania', 'Delhi', ['#07442a', '#52b573', '#2f8352'], '#4bc98c', .72), pemerintah: 'Pemerintah India Britania', tentara: 'Pasukan Britania di Asia' },
  { ...N('US', 'Amerika Serikat', 'Amerika', 'Manila', ['#324983', '#9ca8e9', '#5d84d5'], '#89afff', .66), pemerintah: 'Pemerintah Persemakmuran Filipina', tentara: 'Pasukan Amerika dan Filipina di Filipina' },
  N('NL', 'Hindia Belanda', 'Hindia Belanda', 'Batavia', ['#7c5218', '#f6bb68', '#da9339'], '#eca547', .52),
  N('IC', 'Indocina Prancis', 'Indocina', 'Hanoi', ['#366f91', '#aedbed', '#68a2bd'], '#0cbfff', .52),
  N('TH', 'Thailand', 'Thailand', 'Bangkok', ['#66680e', '#cfd26a', '#b4b941'], '#b8b942', .52),
  N('PT', 'Portugal', 'Portugal', 'Dili', ['#545d47', '#bac79d', '#7a8e72'], '#a6ba8b', .3),
  N('TB', 'Tibet', 'Tibet', 'Lhasa', ['#574727', '#e6cca2', '#a99162'], '#d2ae67', .22),
  N('NP', 'Nepal', 'Nepal', 'Kathmandu', ['#6f465c', '#e2b3cd', '#bb7fa1'], '#f197c8', .62),
  N('BT', 'Bhutan', 'Bhutan', 'Punakha', ['#796527', '#f5e478', '#c9b325'], '#d3b03f', .25),
  N('XJ', 'Sinkiang', 'Sinkiang', 'Tihwa', ['#476735', '#c0d98b', '#88ab4c'], '#81c45d', .36),
  N('GX', 'Kwangsi', 'Kwangsi', 'Kweilin', ['#1c646e', '#74c9c8', '#2aa2a5'], '#00c6dc', .52),
  N('YN', 'Yunnan', 'Yunnan', 'Kunming', ['#376f5b', '#b9ddc1', '#6eb69a'], '#47c89f', .38),
  N('SX', 'Shansi', 'Shansi', 'Taiyuan', ['#4d6178', '#b5c5e1', '#828cd7'], '#8ab7e8', .36),
  N('MA', 'Keluarga Ma', 'pasukan Ma', 'Sining', ['#616e5b', '#d8e2c9', '#9da784'], '#a0bb93', .46),
  N('SC', 'Szechwan', 'Szechwan', 'Chengtu', ['#196099', '#a4c2d6', '#76a4cd'], '#36b9ff', .34),
  N('AF', 'Afganistan', 'Afganistan', 'Kabul', ['#675a50', '#d0c4b2', '#a59280'], '#d1ac8f', .36),
];
const jumlah = (letak: Record<string, Letak[]>): Record<string, [number, number]> => Object.fromEntries(Object.entries(letak).map(([k, l]) => [k, [l.reduce((a, q) => a + q.inf, 0), l.reduce((a, q) => a + (q.arm ?? 0), 0)]]));

// ------------------------------------------------------------ proyeksi peta (Lambert sama luas, pusat 20,5 LU 108 BT, 7680 x 6720 km)
const R0 = 6371, F0 = 20.5 * Math.PI / 180, L0 = 108 * Math.PI / 180;
export function proyeksiAsia(lon: number, lat: number): [number, number] {
  const l = lon * Math.PI / 180 - L0, f = lat * Math.PI / 180, k = Math.sqrt(2 / Math.max(1e-9, 1 + Math.sin(F0) * Math.sin(f) + Math.cos(F0) * Math.cos(f) * Math.cos(l)));
  return [3840 + R0 * k * Math.cos(f) * Math.sin(l), 3360 - R0 * k * (Math.cos(F0) * Math.sin(f) - Math.sin(F0) * Math.cos(f) * Math.cos(l))];
}

// ------------------------------------------------------------ 7 Juli 1937
const L = (kota: string, inf: number, o: Omit<Letak, 'kota' | 'inf'> = {}): Letak => ({ kota, inf, ...o });
/** negara di pinggir peta yang susunannya sama di kedua skenario */
const PINGGIR: Record<string, Letak[]> = {
  XJ: [L('Tihwa', 1, { isi: .5, betah: 900 })], TB: [L('Lhasa', 1, { skala: .3, betah: 900 })], NP: [L('Kathmandu', 1, { skala: .45, betah: 300 })],
  AF: [L('Kabul', 1, { skala: .65, betah: 500 }), L('Ghazni', 1, { skala: .5, betah: 400 })],
};
const LETAK37: Record<string, Letak[]> = {
  ...PINGGIR,
  JP: [
    L('Tangku|Tangshan', 1, { isi: .8, xp: .4 }), L('Tangshan', 1), L('Shanhaikwan', 1), L('Mukden', 1, { betah: 1100 }), L('Harbin', 1, { betah: 900 }), L('Ssupingkai', 0, { arm: 1, skala: .5, mutu: .9 }), 
    L('Hiroshima', 1), L('Kumamoto', 1), L('Nagoya', 1), L('Osaka', 1), L('Tokyo', 1), L('Takao', 1, { skala: .45, nama: 'Garnisun Taiwan' }),
  ],
  MZ: [L('Chengteh', 1, { isi: .7, betah: 420 }), L('Mutankiang', 1, { isi: .7, betah: 500 })], MJ: [L('Dolonnor', 1, { skala: .45, betah: 500 })],
  CN: [
    L('Peiping', 1, { mutu: .7, isi: .8 }), L('Paoting', 1), L('Tsinan', 1, { mutu: .75 }), L('Hsuchow', 2), L('Loyang', 1, { mutu: 1.5, xp: .35 }), L('Nanking', 1, { mutu: 1.5, xp: .35 }), L('Soochow', 1, { mutu: 1.5, xp: .35 }), L('Hangchow', 1, { mutu: 1.35, xp: .3 }),
    L('Hankow', 2), L('Sian', 2), L('Kanton', 2, { betah: 900 }), L('Foochow', 1, { betah: 700 }), L('Changsha', 1),
  ],
  SX: [L('Taiyuan', 1, { betah: 380 }), L('Kweisui', 1, { mutu: 1.15, betah: 420 })], SC: [L('Chengtu', 2, { isi: .8, betah: 1250 }), L('Chungking', 1, { isi: .8, betah: 1250 }), L('Kangting', 1, { isi: .4, mutu: .7, betah: 350 })],
  GX: [L('Kweilin', 1, { betah: 1250 }), L('Nanning', 1, { betah: 1100 })], YN: [L('Kunming', 1, { mutu: 1.2, betah: 1500 })], MA: [L('Sining', 1, { isi: .8, betah: 560 }), L('Ningsia', 1, { isi: .8, betah: 480 })], CP: [L("Yan'an", 1, { betah: 620, xp: .5 })],
  SU: [L('Vladivostok', 1), L('Voroshilov', 1, { arm: 1 }), L('Khabarovsk', 1), L('Birobidzhan', 1), L('Kyakhta', 1), L('Borzya|Kyakhta', 1, { arm: 1 })], MN: [L('Ulan Bator', 1, { skala: .5, betah: 900 })],
  UK: [
    L('Peshawar', 1, { skala: .65, betah: 500 }), L('Lahore', 1, { skala: .55 }), L('Kanpur|Delhi', 1, { skala: .5 }), L('Poona|Bombay', 1, { skala: .5 }), L('Mandalay', 1, { skala: .2, mutu: .8 }), L('Singapura', 1, { skala: .2, nama: 'Garnisun Singapura', betah: 60 }), L('Hong Kong', 1, { skala: .15, nama: 'Garnisun Hong Kong', betah: 60 }),
  ],
  US: [L('Manila', 1, { skala: .25, nama: 'Divisi Filipina', betah: 400 }), L('Cabanatuan', 1, { skala: .4, mutu: .5, betah: 400 })],
  NL: [L('Bandung', 1, { skala: .3, betah: 500 }), L('Malang', 1, { skala: .27, betah: 500 }), L('Kutaraja', 1, { skala: .1, nama: 'Garnisun Aceh', betah: 60 }), L('Makassar', 1, { skala: .08, nama: 'Garnisun Makassar', betah: 60 })],
  TH: [L('Bangkok', 1, { skala: .4 }), L('Khorat', 1, { skala: .25 })], IC: [L('Hanoi', 1, { skala: .35, betah: 500 }), L('Saigon', 1, { skala: .28, betah: 500 })],
};

// ------------------------------------------------------------ 8 Desember 1941
/** Tentara Ekspedisi Selatan: divisi pilihan dengan keunggulan udara dan laut, jadi mutunya di atas rata-rata negaranya. `betah` menahannya di pangkalannya sampai diperintahkan berlayar; sesudah mendarat, daerahnya pindah ke tempat pendaratan. */
const S = 1.55;
const LETAK41: Record<string, Letak[]> = {
  ...PINGGIR,
  JP: [
    // Tiongkok utara, tengah, selatan
    L('Tientsin', 1, { betah: 700 }), L('Kaifeng', 1, { betah: 700 }), L('Paoting', 1, { betah: 700 }), L('Taiyuan', 1, { betah: 700 }), L('Linfen', 1, { betah: 700 }), L('Yuncheng', 1, { betah: 700 }), L('Tsinan', 1, { betah: 700 }), L('Hsuchow', 1, { betah: 700 }), L('Tatung', 1, { betah: 700 }), L('Paotow', 0, { arm: 1, skala: .5, mutu: .8, betah: 700 }),
    L('Sinyang', 1, { betah: 700 }), L('Yochow', 1, { betah: 700 }), L('Ichang', 1, { betah: 700 }), L('Nanchang', 1, { betah: 700 }), L('Hankow', 1, { isi: .9, betah: 700 }), L('Nanking', 1, { betah: 700 }), L('Hangchow', 1, { betah: 700 }), L('Anking', 1, { betah: 700 }), L('Shanghai', 1, { skala: .5, betah: 700 }), L('Kanton', 1, { betah: 700 }), L('Shangkiu', 1, { skala: .6, betah: 700 }),
    // Kwantung, Korea, Jepang
    L('Tsitsihar', 1, { betah: 700 }), L('Mutankiang', 2, { betah: 700 }), L('Kiamusze', 1, { betah: 700 }), L('Hailar', 1, { betah: 700 }), L('Liaoyang|Anshan', 1, { betah: 700 }), L('Harbin', 1, { arm: 1, betah: 700 }), L('Keijo', 1, { betah: 900 }), L('Tokyo', 1), L('Kumamoto', 1),
    // selatan
    L('Saigon', 1, { nama: 'Divisi ke-5', skala: .5, mutu: S, xp: .5, laut: { di: [102.2, 7.9], tuju: 'Singgora' }, pusat: 'Kuala Lumpur', betah: 650 }), L('Saigon', 1, { nama: 'Divisi ke-18', skala: .45, mutu: S, xp: .45, pusat: 'Kuala Lumpur', betah: 650 }), L('Saigon', 0, { arm: 1, nama: 'Kelompok Tank ke-3', skala: .5, mutu: 1.1, xp: .4, laut: { di: [102.5, 8.3], tuju: 'Singgora' }, pusat: 'Kuala Lumpur', betah: 650 }), L('Pursat|Phnom Penh', 1, { nama: 'Divisi Garda', skala: .45, mutu: S, xp: .4, pusat: 'Kuala Lumpur', betah: 650 }),
    L('Phnom Penh', 1, { nama: 'Divisi ke-55', skala: .42, mutu: S, xp: .4, pusat: 'Moulmein', betah: 720 }), L('Phnom Penh', 1, { nama: 'Divisi ke-33', skala: .42, mutu: S, xp: .4, pusat: 'Moulmein', betah: 720 }), L('Hanoi', 1, { nama: 'Divisi ke-21', skala: .3, betah: 600 }), L('Kanton', 1, { nama: 'Divisi ke-38', skala: .4, mutu: S, betah: 400 }),
    L('Takao', 1, { nama: 'Divisi ke-48', skala: .42, mutu: S, xp: .4, betah: 400 }), L('Takao', 0, { arm: 1, nama: 'Resimen Tank ke-4', skala: .2, betah: 400 }), L('Taihoku', 1, { nama: 'Brigade ke-65', skala: .16, mutu: .8, betah: 400 }), L('Naze', 1, { nama: 'Divisi ke-16', skala: .38, mutu: 1.15, betah: 400 }), L('Kumamoto', 1, { nama: 'Divisi ke-56', skala: .4, mutu: S, betah: 400 }),
    L('Koror', 1, { nama: 'Detasemen Sakaguchi', skala: .13, mutu: S, betah: 400 }), L('Koror', 1, { nama: 'Detasemen Kimura', skala: .07, mutu: S, betah: 400 }), L('Koror', 1, { nama: 'Pendarat Laut Sasebo', skala: .07, mutu: 1.2, betah: 400 }), L('Koror', 1, { nama: 'Detasemen Ito', skala: .11, mutu: S, betah: 400 }),
    L('Teluk Cam Ranh', 1, { nama: 'Detasemen Kawaguchi', skala: .14, mutu: S, betah: 400 }), L('Teluk Cam Ranh', 1, { nama: 'Divisi ke-2', skala: .42, mutu: S, betah: 400 }), L('Teluk Cam Ranh', 1, { nama: 'Detasemen Shoji', skala: .12, mutu: S, betah: 400 }), L('Takao', 1, { nama: 'Detasemen Tanaka', skala: .07, mutu: S, betah: 400 }),
  ],
  MZ: [L('Chengteh', 1, { isi: .8, betah: 420 }), L('Harbin', 1, { isi: .8, betah: 500 }), L('Tungning', 1, { isi: .8, betah: 500 })], MJ: [L('Kweisui', 1, { skala: .3, betah: 420 })], NJ: [L('Nanking', 1, { isi: .7, betah: 350 }), L('Soochow', 1, { isi: .6, betah: 350 })],
  CN: [
    L('Changsha', 4, { mutu: 1.12, xp: .4, betah: 700 }), L('Hengyang', 1, { mutu: 1.4 }), L('Changteh', 1), // ke-9
    L('Shangjao', 2, { betah: 650 }), L('Kinhwa', 2, { betah: 550 }), L('Tunki', 1, { betah: 550 }), // ke-3
    L('Laohokow', 2, { mutu: 1.2, betah: 650 }), L('Siangyang', 2, { mutu: 1.1, betah: 650 }), L('Lihuang', 1, { mutu: 1.15, betah: 400 }), L('Nanyang', 1), // ke-5
    L('Enshih', 2, { mutu: 1.15, betah: 600 }), L('Patung', 1, { betah: 500 }), L('Loyang', 2), L('Chengchow', 2), // ke-6, ke-1
    L('Shiuchow', 2, { betah: 600 }), L('Liuchow', 1, { mutu: 1.1, betah: 700 }), L('Lanchow', 1, { betah: 700 }), L('Wuyuan', 1, { mutu: 1.2, betah: 450 }), L('Sian', 2, { mutu: 1.3 }), L('Tungkwan', 1, { mutu: 1.2 }), L('Yishui', 1, { isi: .6, betah: 300 }),
    L('Chungking', 1, { mutu: 1.35 }), L('Kweiyang', 1), L('Kunming', 1, { arm: 1, skala: .7, mutu: 1.4 }),
  ],
  YN: [L('Mengtsz', 1, { betah: 700 }), L('Paoshan', 1, { isi: .7, betah: 700 })], SX: [L('Kihsien', 1, { isi: .8, betah: 260 })], SC: [L('Kangting', 1, { isi: .5, betah: 350 })], MA: [L('Sining', 1, { betah: 560 }), L('Ningsia', 1, { betah: 480 })],
  CP: [L("Yan'an", 1, { xp: .5, betah: 400 }), L('Fuping', 1, { isi: .7, xp: .5, betah: 260 }), L('Hsinghsien', 1, { isi: .7, xp: .5, betah: 260 }), L('Changchih', 1, { isi: .7, xp: .5, betah: 260 }), L('Yishui', 1, { isi: .7, xp: .4, betah: 260 }), L('Yencheng', 1, { isi: .7, xp: .4, betah: 260 })],
  SU: [L('Vladivostok', 2), L('Voroshilov', 2, { arm: 1 }), L('Khabarovsk', 2), L('Birobidzhan', 2), L('Iman', 1), L('Kyakhta', 1), L('Borzya|Kyakhta', 1, { arm: 1 })], MN: [L('Ulan Bator', 1, { skala: .5, betah: 900 }), L('Bain Tumen', 1, { skala: .5, betah: 700 })],
  UK: [
    L('Jitra', 1, { nama: 'Divisi India ke-11', skala: .36, mutu: .85, betah: 750 }), L('Kota Bharu', 1, { nama: 'Divisi India ke-9', skala: .27, mutu: .85, betah: 650 }), L('Kluang', 1, { nama: 'Divisi Australia ke-8', skala: .33, mutu: 1.15, betah: 650 }), L('Singapura', 1, { nama: 'Benteng Singapura', skala: .45, mutu: .85, betah: 60 }),
    L('Kuching', 1, { nama: 'Batalion Punjab', skala: .05, betah: 60 }), L('Hong Kong', 1, { nama: 'Garnisun Hong Kong', skala: .28, betah: 60 }), L('Toungoo', 1, { nama: 'Divisi Burma ke-1', skala: .32, mutu: .7, betah: 900 }), L('Rangoon', 1, { nama: 'Garnisun Rangoon', skala: .22, mutu: .7, betah: 700 }),
    L('Poona|Bombay', 1, { nama: 'Divisi India ke-17', skala: .32, mutu: .9 }), L('Kalkuta', 1, { nama: 'Divisi India ke-14', skala: .32, mutu: .85 }), L('Haidarabad', 1, { nama: 'Divisi India ke-19', skala: .32, mutu: .85 }), L('Peshawar', 1, { nama: 'Divisi India ke-7', skala: .36, betah: 700 }), L('Lahore', 1, { arm: 1, nama: 'Lapis Baja India', skala: .2, betah: 900 }), L('Kolombo', 1, { nama: 'Garnisun Seilon', skala: .2, betah: 250 }),
  ],
  US: [
    L('Manila', 1, { nama: 'Divisi Filipina', skala: .25, mutu: 1.25, betah: 260 }), L('Tarlac|Cabanatuan', 1, { nama: 'Pasukan Luzon Utara', skala: .6, mutu: .6, betah: 300 }), L('Lucena', 1, { nama: 'Pasukan Luzon Selatan', skala: .5, mutu: .6, betah: 300 }), L('Cabanatuan', 0, { arm: 1, nama: 'Kelompok Tank Sementara', skala: .18, betah: 300 }),
    L('Cebu', 1, { nama: 'Pasukan Visayas', skala: .25, mutu: .5, betah: 60 }), L('Cagayan de Misamis|Cagayan de Oro', 1, { nama: 'Pasukan Mindanao', skala: .2, mutu: .5, betah: 300 }), L('Balanga', 1, { nama: 'Pertahanan Teluk Manila', skala: .15, mutu: 1.1, betah: 60 }),
  ],
  NL: [
    L('Bandung', 1, { nama: 'Divisi I KNIL', skala: .31, betah: 450 }), L('Magelang', 1, { nama: 'Divisi II KNIL', skala: .18, betah: 450 }), L('Malang', 1, { nama: 'Divisi III KNIL', skala: .25, betah: 450 }), L('Batavia', 1, { nama: 'Milisi Jawa', skala: .4, mutu: .5, betah: 300 }), L('Bandung', 0, { arm: 1, nama: 'Pasukan Bergerak', skala: .06, betah: 450 }),
    L('Medan', 1, { nama: 'Komando Sumatra Utara', skala: .14, mutu: .8, betah: 500 }), L('Palembang', 1, { nama: 'Komando Sumatra Selatan', skala: .05, betah: 60 }), L('Tarakan', 1, { nama: 'Garnisun Tarakan', skala: .05, betah: 60 }), L('Balikpapan', 1, { nama: 'Garnisun Balikpapan', skala: .05, betah: 60 }), L('Pontianak', 1, { nama: 'Garnisun Pontianak', skala: .05, betah: 60 }),
    L('Makassar', 1, { nama: 'Garnisun Makassar', skala: .05, betah: 60 }), L('Manado', 1, { nama: 'Garnisun Manado', skala: .05, betah: 60 }), L('Ambon', 1, { nama: 'Brigade Maluku', skala: .09, mutu: 1.1, betah: 60 }), L('Kupang', 1, { nama: 'Garnisun Timor', skala: .05, betah: 60 }),
  ],
  TH: [L('Bangkok', 1, { skala: .4 }), L('Khorat', 1, { skala: .3 }), L('Lampang', 1, { skala: .25 }), L('Nakhon Si Thammarat', 1, { skala: .14 }), L('Lop Buri', 0, { arm: 1, skala: .08 })], IC: [L('Hanoi', 1, { skala: .4, betah: 500 }), L('Saigon', 1, { skala: .35, betah: 500 }), L('Hue', 1, { skala: .13, betah: 300 })],
};

/** Berdiri saja tidak cukup: pusat perlawanan harus masih di tangan pada akhir perang, atau ibu kota lama direbut kembali lebih awal. */
const TUJUAN_TIONGKOK: Record<string, Menang> = {
  ...Object.fromEntries(['CN', 'MA', 'GX', 'YN', 'SX', 'SC'].map(k => [k, { teks: 'Rebut kembali Nanking dan Hankow sesudah 1938 dan pertahankan 60 hari, atau pegang Chungking, Kunming, Changsha, dan Hankow pada Agustus 1945.', kota: ['Nanking', 'Hankow'], hari: 60, sejak: '1938-12-01', tahan: '1945-08-15', pegang: ['Chungking', 'Kunming', 'Changsha', 'Hankow'] }])),
  GX: { teks: 'Pegang Kanton dengan korpsmu sendiri selama 60 hari sesudah 1938.', kota: ['Kanton'], hadir: ['Kanton'], hari: 60, sejak: '1938-12-01' },
  CP: { teks: "Bangun basis di belakang garis: pegang Yan'an, Fuping, dan Taiyuan pada Agustus 1945, dengan korpsmu berdiri di Taiyuan.", kota: [], hadir: ['Taiyuan'], hari: 0, tahan: '1945-08-15', pegang: ["Yan'an", 'Fuping', 'Taiyuan'] },
};
const SKENARIO_ASIA: Skenario[] = [
  {
    id: 'tiongkok37', teater: 'asia', judul: 'Tiongkok 1937', sub: 'Juli 1937. Bentrokan di dekat Peiping meluas menjadi perang delapan tahun.', tahun: 1937, mulai: '1937-07-07',
    blok: { poros: ['JP', 'MZ', 'MJ'], sekutu: ['CN', 'CP', 'MA', 'GX', 'YN', 'SX', 'SC'], komintern: ['SU', 'MN'] }, perang: [['JP', 'CN']], ibu: { MJ: 'Dolonnor' },
    letak: LETAK37, pasukan: jumlah(LETAK37), main: ['CN', 'JP', 'CP', 'GX', 'SU'], nama: { TH: { nama: 'Siam', sampai: '1939-06-23', teks: 'Siam berganti nama menjadi Thailand' } },
    ajar: { CN: { garis: [[116.75, 40.2], [116.75, 39.85], [116.65, 39.5]], teks: 'di depan Peiping' }, JP: { ke: 'Peiping' } },
    menang: {
      JP: { teks: 'Kuasai Peiping, Nanking, Hsuchow, Hankow, dan Kanton, lalu pertahankan 60 hari.', kota: ['Peiping', 'Nanking', 'Hsuchow', 'Hankow', 'Kanton'], hari: 60, sesudah: 'Chungking masih berdiri bila kamu ingin meneruskan ke pedalaman.' },
      ...TUJUAN_TIONGKOK,
      SU: { teks: 'Rebut Mukden, Hsinking, dan Harbin.', kota: ['Mukden', 'Hsinking', 'Harbin'], hari: 30 }, TH: { teks: 'Jaga kemerdekaan sampai Agustus 1945.', kota: [], hari: 0, tahan: '1945-08-15' },
      ...Object.fromEntries(['UK', 'US', 'NL'].map(k => [k, { teks: 'Pertahankan wilayahmu sampai Agustus 1945.', kota: [], hari: 0, tahan: '1945-08-15' }])),
    },
  },
  {
    id: 'pasifik41', teater: 'asia', judul: 'Asia Tenggara 1941', sub: 'Desember 1941. Jepang bergerak ke Malaya, Filipina, dan Hindia Belanda sekaligus.', tahun: 1941, mulai: '1941-12-08',
    blok: { poros: ['JP', 'MZ', 'MJ', 'NJ', 'IC'], sekutu: ['CN', 'CP', 'MA', 'GX', 'YN', 'SX', 'SC', 'UK', 'US', 'NL'], komintern: ['SU', 'MN'] }, perang: [['JP', 'CN'], ['JP', 'UK']],
    ibu: { CN: 'Chungking', SX: 'Kihsien', SC: 'Kangting' }, letak: LETAK41, pasukan: jumlah(LETAK41), main: ['NL', 'JP', 'UK', 'US', 'CN', 'TH', 'SU'],
    ajar: { JP: { dari: 'Saigon', ke: 'Kota Bharu' }, NL: { garis: [[106.0, -5.95], [106.6, -6.05], [107.2, -6.0]], teks: 'di pantai utara Jawa yang harus dijaga' }, UK: { garis: [[102.0, 6.15], [102.35, 6.0], [102.6, 5.75]], teks: 'di pantai Kota Bharu yang harus dijaga' }, US: { garis: [[120.05, 16.1], [120.3, 16.05], [120.35, 16.45]], teks: 'di pantai Lingayen yang harus dijaga' } },
    menang: {
      JP: { teks: 'Kuasai Singapura, Rangoon, Manila, Batavia, dan Palembang.', kota: ['Singapura', 'Rangoon', 'Manila', 'Batavia', 'Palembang'], hari: 60 },
      NL: { teks: 'Pertahankan Batavia, Bandung, dan Surabaya sampai akhir 1942.', kota: ['Batavia', 'Bandung', 'Surabaya'], hari: 60, sejak: '1942-11-01' },
      UK: { teks: 'Pegang Singapura dan Rangoon pada akhir 1942, atau rebut kembali keduanya.', kota: ['Singapura', 'Rangoon'], hari: 60, sejak: '1942-11-01' },
      US: { teks: 'Pegang Manila dan Cebu pada akhir 1942, atau rebut kembali keduanya.', kota: ['Manila', 'Cebu'], hari: 60, sejak: '1942-11-01' },
      ...TUJUAN_TIONGKOK,
      TH: { teks: 'Pegang Bangkok, dan pastikan Kengtung di tangan kubumu, pada akhir 1943.', kota: [], hari: 0, tahan: '1943-12-31', pegang: ['Bangkok', 'Kengtung'] }, SU: { teks: 'Rebut Mukden, Hsinking, dan Harbin.', kota: ['Mukden', 'Hsinking', 'Harbin'], hari: 30 },
    },
  },
];

// ------------------------------------------------------------ aturan
/** sungai yang dilayari kapal angkut pada masa itu */
const KAPAL: [string, LL[]][] = [
  ['Yangtze', [[121.6, 31.5], [120.3, 31.95], [119.5, 32.2], [118.72, 32.1], [118.35, 31.35], [117.7, 30.8], [117.05, 30.5], [116.2, 29.8], [115.3, 29.95], [114.9, 30.4], [114.3, 30.6], [113.85, 30.1], [113.15, 29.45], [112.4, 29.8], [112.25, 30.3], [111.6, 30.35], [111.28, 30.7]]],
  ['Yangtze hulu', [[111.0, 30.85], [110.35, 31.05], [109.5, 31.05], [108.4, 30.8], [107.4, 29.75], [106.6, 29.6], [105.45, 28.9], [104.62, 28.77]]], ['Siang', [[112.95, 29.3], [112.85, 28.7], [112.97, 28.2], [112.95, 27.8]]], ['Poyang', [[116.2, 29.7], [116.05, 29.2], [115.95, 28.75]]],
  ['Mutiara dan Barat', [[113.6, 22.7], [113.3, 23.1], [112.8, 23.15], [112.0, 23.1], [111.3, 23.48]]], ['Sungari', [[132.5, 47.7], [130.35, 46.8], [128.8, 45.95], [126.65, 45.78]]], ['Amur', [[135.1, 48.45], [132.5, 47.75], [130.9, 48.0], [129.6, 49.3], [127.6, 50.2]]],
  ['Merah', [[106.6, 20.3], [105.87, 21.02], [105.35, 21.3]]], ['Mekong', [[106.7, 9.9], [105.9, 10.4], [105.1, 10.9], [104.95, 11.55], [105.5, 12.0], [106.0, 12.5]]], ['Chao Phraya', [[100.58, 13.55], [100.5, 13.75], [100.55, 14.35], [100.15, 15.7]]],
  ['Irrawaddy', [[95.3, 15.9], [95.2, 17.0], [95.4, 17.65], [95.2, 18.8], [94.9, 20.2], [94.85, 21.1], [95.95, 21.95], [96.1, 23.0], [96.35, 24.2], [97.2, 24.25]]], ['Chindwin', [[95.2, 21.5], [95.1, 22.1], [94.7, 22.6], [94.3, 23.2]]], ['Brahmaputra', [[90.2, 23.6], [89.75, 25.0], [90.0, 25.95], [91.75, 26.18], [93.0, 26.6]]],
  ['Gangga', [[90.3, 23.3], [88.1, 24.6], [87.0, 25.3], [85.15, 25.62], [83.0, 25.3]]], ['Musi', [[104.9, -2.35], [104.75, -2.98]]], ['Batanghari', [[104.0, -1.05], [103.6, -1.6]]], ['Kapuas', [[109.2, 0.0], [110.1, -0.1], [111.5, .1]]], ['Barito', [[114.5, -3.4], [114.75, -2.5], [114.9, -1.0]]], ['Mahakam', [[117.4, -.6], [117.15, -.5], [116.6, -.4]]],
];
const KHUSUS: Khusus = {
  proyeksi: proyeksiAsia, semangat: .14, jangkau: 130, tekan: .6, milisi: { CN: 1.35, CP: 1.6, GX: 1.5, YN: 1.5, SC: 1.4, SX: .6, MA: 1.4, JP: 2.4, MZ: 1.2, MJ: .8, NJ: 1.6, UK: .45, US: .5, NL: .3, TH: .5, PT: .3, IC: .6 }, sapu: ['UK', 'US', 'NL'], penampung: { TH: 'JP', IC: 'JP', MZ: 'JP', MJ: 'JP', NJ: 'JP', MN: 'SU' },
  ibu: { CN: ['Nanking', 'Hankow', 'Chungking', 'Chengtu'], SX: ['Taiyuan', 'Linfen', 'Kihsien'], NL: ['Batavia', 'Bandung'], US: ['Manila', 'Cebu'], GX: ['Kweilin', 'Paise'], YN: ['Kunming', 'Tali'], UK: ['Delhi', 'Bombay'], IC: ['Hanoi', 'Saigon'] },
  batasBawah: { CN: .05, UK: .02, US: .1, NL: .1, SX: .04, GX: .05, YN: .05, SC: .05, MA: .05, CP: .04, IC: .1, SU: .02, MZ: .1 }, bentukan: { NJ: 'JP', MJ: 'JP' },
  /** Nilai relatif. Sekutu runtuh berturut-turut: Force Z 10 Desember, Cavite 10-25 Desember, Laut Jawa 27 Februari, Samudra Hindia April. Setelah Midway keseimbangan berbalik pelan. */
  armada: {
    JP: [['1937-01-01', 7], ['1941-12-01', 9], ['1942-06-07', 7], ['1943-02-01', 6], ['1943-11-01', 5], ['1944-06-20', 3], ['1944-10-26', 1.2], ['1945-04-07', .5]],
    UK: [['1937-01-01', 3], ['1939-09-03', 1.6], ['1941-12-02', 2.2], ['1941-12-10', .9], ['1942-02-15', .5], ['1942-04-10', .35], ['1943-06-01', 1], ['1944-01-01', 2.4], ['1945-01-01', 4]], US: [['1937-01-01', 1.6], ['1941-12-10', .8], ['1941-12-26', .5], ['1942-03-01', .3], ['1942-06-07', 2.2], ['1943-02-01', 3.6], ['1943-11-01', 7], ['1944-06-20', 12], ['1944-10-26', 18]],
    NL: [['1937-01-01', .8], ['1942-02-28', .12]], CN: [['1937-01-01', .5], ['1937-09-25', .04], ['1938-01-01', 0]], SU: [['1937-01-01', .8]], IC: [['1937-01-01', .25]], TH: [['1937-01-01', .2]], PT: [['1937-01-01', .05]],
  },
  pangkalan: { UK: { kota: 'Singapura', sisa: .7 }, NL: { kota: 'Surabaya', sisa: .3 }, US: { kota: 'Manila', sisa: .8 } },
  logistik: { rel: .3, sungai: .42, jalan: 2.7, lain: 4.8, lumbung: { p: 10, g: 17 }, pelabuhan: { p: 4, kuasa: 7, rebut: 20, blokade: 34, sungai: ['Chinkiang', 'Nanking', 'Wuhu', 'Anking', 'Kiukiang', 'Hankow', 'Yochow', 'Shasi', 'Ichang', 'Kanton', 'Rangoon', 'Palembang'] }, kapal: KAPAL },
  cuaca: {
    medan: [
      { nama: 'Dataran tinggi los', poligon: [[104, 35], [105, 37], [107, 37.3], [109.5, 38.6], [111.4, 39.6], [112.1, 38.2], [111.8, 36.5], [111.2, 35.6], [110.3, 35.2], [108.5, 34.95], [106.5, 34.7], [104.5, 34.4]], laju: .5, tahan: 1.2 },
      { nama: 'Ngarai Yangtze', poligon: [[111.2, 31.5], [111.25, 30.4], [110.4, 30.2], [109.2, 30.5], [108.9, 31.4], [110.2, 31.8]], laju: .45, tahan: 1.7 }, { nama: 'Perbukitan Yunnan barat dan Patkai', poligon: [[93.4, 23.2], [94.4, 22.4], [94.6, 24.6], [96.8, 26.6], [98.6, 27.8], [100.2, 25.8], [99.4, 23.8], [98.6, 24.3], [97.4, 26.9], [95.2, 25.9]], laju: .55, tahan: 1.35 },
    ],
    // cadangan bila peta tidak membawa jadwal musim; bulan dari klimatologi umum
    hujan: [
      { nama: 'Ambon dan Seram', kotak: [126, -5, 131.5, -2], bulan: [5, 6, 7, 8], kuat: .5 }, { nama: 'Burma tengah', kotak: [94, 20, 96.6, 23], bulan: [5, 6, 8, 9, 10], kuat: .5 }, { nama: 'Burma dan Assam', kotak: [89, 9, 99, 28], bulan: [5, 6, 7, 8, 9, 10], kuat: 1 }, { nama: 'Malaya timur', kotak: [101.6, 2, 104.5, 7.5], bulan: [11, 12, 1, 2], kuat: .6 }, { nama: 'Pantai Annam', kotak: [106.8, 11.5, 109.6, 18], bulan: [9, 10, 11, 12], kuat: .8 },
      { nama: 'Thailand dan Indocina', kotak: [97, 9, 107.5, 20], bulan: [5, 6, 7, 8, 9, 10], kuat: .8 }, { nama: 'Tonkin dan Tiongkok selatan', kotak: [102, 20, 120, 26], bulan: [5, 6, 7, 8, 9], kuat: .6 }, { nama: 'Luzon timur', kotak: [121.4, 11, 126.5, 18.6], bulan: [10, 11, 12, 1], kuat: .7 }, { nama: 'Filipina barat', kotak: [117, 9, 121.4, 19], bulan: [6, 7, 8, 9, 10], kuat: .8 }, { nama: 'Jawa dan Nusa Tenggara', kotak: [105, -11, 127, -5.5], bulan: [11, 12, 1, 2, 3], kuat: .45 },
      { nama: 'Khatulistiwa', kotak: [94, -5.5, 141, 7.5], bulan: [10, 11, 12, 1, 2, 3, 4], kuat: .5 }, { nama: 'Madras dan Seilon', kotak: [78, 5, 82, 14], bulan: [10, 11, 12], kuat: .5 }, { nama: 'India', kotak: [66, 8, 89, 30], bulan: [6, 7, 8, 9], kuat: .8 }, { nama: 'Yangtze', kotak: [105, 26, 123, 33.5], bulan: [6, 7], kuat: .7 }, { nama: 'Tiongkok utara', kotak: [105, 33.5, 124, 42], bulan: [7, 8], kuat: .6 },
    ],
    dingin: [33, 44], sawah: { batas: 8, utara: [5, 6, 7, 8, 9], selatan: [12, 1, 2, 3, 4] }, lajuHujan: .5, lajuDingin: .6, lajuSawah: .65, lajuRimba: .85, tank: .45,
  },
  gerilya: {
    inti: { CN: .3, SX: .35, GX: .3, SC: .3, YN: .25, MA: .25, CP: .5, US: .3, UK: .06, NL: .06 }, penjaga: ['JP', 'MZ', 'MJ', 'NJ'], rusak: 3, naik: .011, turun: .02,
    basis: [{ nama: 'Wutai', di: [113.6, 39], r: 240, kuat: .4 }, { nama: 'Taihang', di: [113.4, 36.9], r: 220, kuat: .4 }, { nama: 'Hopeh tengah', di: [115.8, 38.4], r: 170, kuat: .3 }, { nama: 'Shantung', di: [118, 35.8], r: 210, kuat: .35 }, { nama: 'Kiangsu utara', di: [119.8, 33.6], r: 190, kuat: .35 }, { nama: 'Suiyuan', di: [111.3, 40.9], r: 160, kuat: .2 }, { nama: 'Tapieh', di: [115.5, 31.3], r: 170, kuat: .25 }],
  },
  bantuan: [
    { nama: 'Jalur Hong Kong', untuk: 'CN', lewat: ['Hong Kong', 'Kanton'], dari: '1937-07-01', sampai: '1941-12-08', industri: .35 }, { nama: 'Rel Haiphong ke Kunming', untuk: 'CN', lewat: ['Haiphong', 'Hanoi', 'Kunming'], dari: '1937-07-01', sampai: '1940-09-22', industri: .25 }, { nama: 'Jalur Sinkiang', untuk: 'CN', lewat: ['Tihwa', 'Lanchow'], dari: '1937-10-01', sampai: '1941-06-22', industri: .35 },
    { nama: 'Jalan Burma', untuk: 'CN', lewat: ['Rangoon', 'Lashio', 'Kunming'], dari: '1938-12-01', industri: .5 }, { nama: 'Jembatan udara Assam', untuk: 'CN', lewat: ['Kalkuta', 'Kunming'], dari: '1942-07-01', industri: .3 },
  ],
  pasif: { pasifik41: ['IC'] },
  perawatan: { CN: .3, CP: .22, GX: .3, YN: .3, SX: .3, MA: .3, SC: .3, XJ: .3, MZ: .3, MJ: .3, NJ: .3, UK: .6, NL: .5, US: .5, TH: .4 }, pelatihan: { JP: 2.4, CN: .45, CP: .4, GX: .45, YN: .5, SX: .5, MA: .5, SC: .5, UK: 1.8, MZ: .7, NJ: .7, MJ: .7 }, mutuBaru: { CN: .88, CP: .9, SX: .85, UK: .85 },
  batasKorps: { NL: 2.2, US: 3, IC: 1.6, TH: 2, UK: 12, MJ: 1, MZ: 4, NJ: 3, CP: 7, SU: 24, MN: 2, XJ: 2, TB: 1, NP: 1, AF: 2, JP: [['1937-01-01', 34], ['1939-01-01', 33], ['1941-06-01', 36], ['1942-06-01', 44], ['1944-01-01', 52]] },
  /** Satuan komunis kecil dan murah: satu korps di sini sebesar satu divisi. Orangnya datang dari desa, bukan dari kota. */
  ukuran: { CP: .33 }, pemasukan: { CP: { orang: 330, industri: .09 } },
  garnisun: { JP: ['Shanghai', 'Peiping', 'Nanking', 'Hankow', 'Kanton', 'Singapura', 'Rangoon', 'Manila', 'Hsuchow', 'Taiyuan', 'Kalgan'], CN: ['Chungking', 'Changsha', 'Sian'] },
  sasaran: [
    { a: 'JP', kota: 'Hong Kong', dari: '1941-12-08', sampai: '1943-01-01', kali: 5 },
    ...['Hankow', 'Kiukiang', 'Nanchang', 'Sinyang', 'Anking'].map(kota => ({ a: 'JP', kota, dari: '1937-07-01', sampai: kota === 'Anking' ? '1938-05-15' : kota === 'Nanchang' ? '1939-02-15' : kota === 'Hankow' ? '1938-08-20' : '1938-07-10', kali: .1 })),
    { a: 'JP', kota: 'Peiping', dari: '1937-07-01', sampai: '1938-02-01', kali: 5 }, { a: 'JP', kota: 'Tientsin', dari: '1937-07-01', sampai: '1938-02-01', kali: 4 }, { a: 'JP', kota: 'Paoting', dari: '1937-08-15', sampai: '1938-02-01', kali: 2 }, { a: 'JP', kota: 'Taiyuan', dari: '1937-09-15', sampai: '1938-04-01', kali: 2.5 }, { a: 'JP', kota: 'Kalgan', dari: '1937-08-01', sampai: '1938-02-01', kali: 2.5 },
    { a: 'JP', kota: 'Shanghai', dari: '1937-08-13', sampai: '1938-03-01', kali: 3 }, { a: 'JP', kota: 'Nanking', dari: '1937-11-10', sampai: '1938-06-01', kali: 2 }, { a: 'JP', kota: 'Hsuchow', dari: '1938-02-01', sampai: '1938-08-01', kali: 3 }, { a: 'JP', kota: 'Kaifeng', dari: '1938-05-01', sampai: '1938-10-01', kali: 2 }, { a: 'JP', kota: 'Hankow', dari: '1938-08-20', sampai: '1939-02-01', kali: 3 }, { a: 'JP', kota: 'Kanton', dari: '1938-10-01', sampai: '1939-02-01', kali: 3 }, { a: 'JP', kota: 'Nanchang', dari: '1939-02-15', sampai: '1939-06-01', kali: 2.5 },
    { a: 'JP', kota: 'Ichang', dari: '1940-05-01', sampai: '1940-09-01', kali: 3 }, ...['Changsha', 'Hengyang', 'Kweilin', 'Liuchow', 'Loyang', 'Chengchow', 'Sian', 'Chungking', 'Enshih'].map(kota => ({ a: 'JP', kota, dari: '1937-07-01', sampai: '1944-04-10', kali: .12 })), { a: 'JP', kota: 'Ichang', dari: '1937-07-01', sampai: '1940-05-01', kali: .15 }, { a: 'JP', kota: 'Loyang', dari: '1944-04-15', sampai: '1945-01-01', kali: 3 }, { a: 'JP', kota: 'Chengchow', dari: '1944-04-10', sampai: '1945-01-01', kali: 3 }, { a: 'JP', kota: 'Hengyang', dari: '1944-06-01', sampai: '1945-01-01', kali: 3 }, { a: 'JP', kota: 'Changsha', dari: '1944-04-15', sampai: '1945-01-01', kali: 3 }, { a: 'JP', kota: 'Kweilin', dari: '1944-07-01', sampai: '1945-01-01', kali: 3 }, { a: 'JP', kota: 'Singapura', dari: '1941-12-08', kali: 4 }, { a: 'JP', kota: 'Kuala Lumpur', dari: '1941-12-08', kali: 3 }, { a: 'JP', kota: 'Manila', dari: '1941-12-08', kali: 3 }, { a: 'JP', kota: 'Rangoon', dari: '1942-01-01', kali: 3 },
  ],
  minat: [
    // Tiongkok bertahan dan jarang menyerang; Jepang berhenti maju setelah Wuhan karena kehabisan rel dan pasukan, sampai Ichi-Go 1944
    ...['CN', 'CP', 'GX', 'YN', 'SX', 'SC', 'MA'].map(a => ({ a, b: 'JP', dari: '1937-01-01', kali: a === 'GX' ? .5 : .36 })), ...['CN', 'CP', 'GX', 'YN', 'SX', 'SC', 'MA'].flatMap(b => [{ a: 'JP', b, dari: '1938-11-15', kali: .27 }, { a: 'JP', b, dari: '1939-04-15', kali: .04 }, { a: 'JP', b, dari: '1944-04-15', sampai: '1944-12-15', kali: 1.1 }]),
    ...['MZ', 'MJ', 'NJ'].flatMap(a => ['CN', 'CP', 'SX', 'MA', 'SC', 'YN', 'GX'].map(b => ({ a, b, dari: '1938-11-15', kali: .1 }))),
    { a: 'JP', b: 'UK', dari: '1941-12-01', kali: 1.25 }, { a: 'JP', b: 'UK', dari: '1942-05-20', kali: .45 }, { a: 'JP', b: 'UK', dari: '1944-03-05', sampai: '1944-07-01', kali: .9 }, { a: 'JP', b: 'US', dari: '1941-12-01', kali: 1.2 }, { a: 'JP', b: 'NL', dari: '1941-12-01', kali: 1.3 }, { a: 'UK', b: 'JP', dari: '1941-12-01', sampai: '1943-12-01', kali: .15 }, { a: 'UK', b: 'JP', dari: '1944-11-01', kali: 1.2 },
  ],
  rencana: [
    // Tiongkok utara 1937: lewat celah Nankow ke Kalgan dan Tatung, turun rel Peiping-Hankow ke Shihkiachwang, lalu lewat celah pegunungan ke Taiyuan
    { nama: 'Gerak ke Kalgan', nat: 'JP', tetap: true, tenaga: 2.2, tgl: '1937-08-14', dari: 'Peiping', ke: 'Kalgan', inf: 3, lanjut: 'Tatung', darat: true, batas: 120, bekal: .6, sesudah: ['Peiping'] }, { nama: 'Gerak ke Shihkiachwang', nat: 'JP', tetap: true, tenaga: 1.6, tgl: '1937-09-14', dari: 'Peiping', ke: 'Paoting', inf: 3, lanjut: 'Shihkiachwang', darat: true, batas: 150, bekal: .6, sesudah: ['Peiping'] },
    { nama: 'Gerak ke Kweisui', nat: 'JP', tetap: true, tenaga: 1.6, tgl: '1937-10-01', dari: 'Tatung', ke: 'Kweisui', inf: 1, lanjut: 'Paotow', darat: true, batas: 200, bekal: .6, sesudah: ['Tatung'] }, { nama: 'Gerak ke Taiyuan', nat: 'JP', tetap: true, tenaga: 1.9, tgl: '1937-10-13', dari: 'Shihkiachwang', ke: 'Taiyuan', inf: 3, darat: true, batas: 200, bekal: .65, sesudah: ['Shihkiachwang'] }, { nama: 'Gerak ke Tsinan', nat: 'JP', tetap: true, tenaga: 1.3, tgl: '1937-11-20', dari: 'Tientsin', ke: 'Tsinan', inf: 2, darat: true, batas: 120, sesudah: ['Tientsin'] },
    { nama: 'Gerak ke Nanchang', nat: 'JP', tetap: true, tenaga: 1.4, tgl: '1939-03-17', dari: 'Kiukiang', ke: 'Nanchang', inf: 2, darat: true, batas: 60, bekal: .6, sesudah: ['Kiukiang'] }, { nama: 'Gerak ke Ichang', nat: 'JP', tetap: true, tenaga: 1.5, tgl: '1940-05-05', dari: 'Hankow', ke: 'Ichang', inf: 3, darat: true, batas: 90, bekal: .6, sesudah: ['Hankow'] },
    { nama: 'Gerak ke Peiping', nat: 'JP', tgl: '1937-07-26', dari: 'Tangku|Tangshan', ke: 'Peiping', inf: 2, darat: true, batas: 90 }, { nama: 'Gerak ke Nanking', nat: 'JP', tgl: '1937-11-20', dari: 'Shanghai', ke: 'Nanking', inf: 3, darat: true, batas: 120, sesudah: ['Shanghai'] },
    { nama: 'Pendaratan Woosung', nat: 'JP', tgl: '1937-08-14', dari: 'Sasebo', ke: 'Woosung', inf: 2, lanjut: 'Shanghai', batas: 120 }, { nama: 'Pendaratan Teluk Hangchow', nat: 'JP', tgl: '1937-11-05', dari: 'Nagasaki', ke: 'Chapoo', inf: 2, lanjut: 'Kwangteh', batas: 90 }, { nama: 'Pendaratan Tsingtao', nat: 'JP', tgl: '1938-01-10', dari: 'Dairen', ke: 'Tsingtao', inf: 1, batas: 200 },
    { nama: 'Pendaratan Amoy', nat: 'JP', tgl: '1938-05-10', dari: 'Mako', ke: 'Amoy', inf: 1, satuan: 'Garnisun Taiwan', batas: 120 }, { nama: 'Pendaratan Teluk Bias', nat: 'JP', tgl: '1938-10-12', dari: 'Mako', ke: 'Teluk Bias', inf: 2, lanjut: 'Kanton', batas: 200 }, { nama: 'Pendaratan Hoihow', nat: 'JP', tgl: '1939-02-10', dari: 'Mako', ke: 'Hoihow', inf: 1, batas: 200 }, { nama: 'Pendaratan Swatow', nat: 'JP', tgl: '1939-06-21', dari: 'Mako', ke: 'Swatow', inf: 1, batas: 120 }, { nama: 'Pendaratan Pakhoi', nat: 'JP', tgl: '1939-11-15', dari: 'Hoihow', ke: 'Pakhoi', inf: 1, lanjut: 'Nanning', batas: 90 },
    // hanya bila Thailand yang dipimpin pemain menolak memberi jalan
    { nama: 'Gerak ke Bangkok', nat: 'JP', tgl: '1941-12-08', dari: 'Phnom Penh', ke: 'Bangkok', inf: 3, satuan: 'Divisi Garda|Divisi ke-55|Divisi ke-33', darat: true, tenaga: 1.6, bekal: .65, batas: 90 },
    // Desember 1941 sampai April 1942
    { nama: 'Gerak ke Kuala Lumpur', nat: 'JP', tgl: '1941-12-10', dari: 'Singgora', ke: 'Kuala Lumpur', inf: 1, arm: 1, satuan: 'Divisi ke-5|Kelompok Tank ke-3', lanjut: 'Singapura', darat: true, batas: 150 }, { nama: 'Gerak ke Rangoon', nat: 'JP', tgl: '1942-01-16', dari: 'Rahaeng', ke: 'Moulmein', inf: 2, satuan: 'Divisi ke-55|Divisi ke-33', lanjut: 'Rangoon', darat: true, batas: 130, bekal: .62 }, { nama: 'Menyeberangi Sittang', nat: 'JP', tgl: '1942-02-20', dari: 'Moulmein', ke: 'Rangoon', inf: 2, satuan: 'Divisi ke-55|Divisi ke-33', sesudah: ['Moulmein'], darat: true, batas: 130, bekal: .62 },
    // konvoi Singgora sudah di laut saat skenario mulai, lihat LETAK41
    { nama: 'Gerak ke Hong Kong', nat: 'JP', tgl: '1941-12-08', dari: 'Kanton', ke: 'Hong Kong', inf: 1, satuan: 'Divisi ke-38', darat: true, batas: 45 }, { nama: 'Pendaratan Kota Bharu', nat: 'JP', tgl: '1941-12-08', dari: 'Saigon', ke: 'Kota Bharu', inf: 1, satuan: 'Divisi ke-18', lanjut: 'Kuantan' },
    { nama: 'Pendaratan Vigan', nat: 'JP', tgl: '1941-12-10', dari: 'Takao', ke: 'Vigan', inf: 1, satuan: 'Detasemen Tanaka' }, { nama: 'Pendaratan Legazpi', nat: 'JP', tgl: '1941-12-12', dari: 'Koror', ke: 'Legazpi', inf: 1, satuan: 'Detasemen Kimura' }, { nama: 'Pendaratan Miri', nat: 'JP', tgl: '1941-12-16', dari: 'Teluk Cam Ranh', ke: 'Miri', inf: 1, satuan: 'Detasemen Kawaguchi' }, { nama: 'Pendaratan Davao', nat: 'JP', tgl: '1941-12-20', dari: 'Koror', ke: 'Davao', inf: 1, satuan: 'Detasemen Sakaguchi' },
    { nama: 'Pendaratan Teluk Lingayen', nat: 'JP', tgl: '1941-12-22', dari: 'Takao', ke: 'Dagupan', inf: 1, arm: 1, satuan: 'Divisi ke-48|Resimen Tank ke-4', lanjut: 'Manila' }, { nama: 'Susulan Lingayen', nat: 'JP', tgl: '1942-01-05', dari: 'Takao', ke: 'Dagupan', inf: 1, satuan: 'Brigade ke-65', antar: true, sesudah: ['Dagupan'] }, { nama: 'Bala bantuan Luzon', nat: 'JP', tgl: '1942-03-15', dari: 'Takao', ke: 'Dagupan', inf: 1, antar: true, sesudah: ['Dagupan'] },
    { nama: 'Pendaratan Teluk Lamon', nat: 'JP', tgl: '1941-12-24', dari: 'Naze', ke: 'Lucena', inf: 1, satuan: 'Divisi ke-16', lanjut: 'Manila' }, { nama: 'Pendaratan Kuching', nat: 'JP', tgl: '1941-12-24', dari: 'Miri', ke: 'Kuching', inf: 1, satuan: 'Detasemen Kawaguchi', sesudah: ['Miri'] },
    { nama: 'Pendaratan Tarakan', nat: 'JP', tgl: '1942-01-11', dari: 'Davao', ke: 'Tarakan', inf: 1, satuan: 'Detasemen Sakaguchi', sesudah: ['Davao'] }, { nama: 'Pendaratan Manado', nat: 'JP', tgl: '1942-01-11', dari: 'Davao', ke: 'Manado', inf: 1, satuan: 'Pendarat Laut Sasebo', sesudah: ['Davao'] }, { nama: 'Pendaratan Sandakan', nat: 'JP', tgl: '1942-01-19', dari: 'Miri', ke: 'Sandakan', inf: 1, satuan: 'Detasemen Kawaguchi', sesudah: ['Kuching'] }, { nama: 'Pendaratan Balikpapan', nat: 'JP', tgl: '1942-01-24', dari: 'Tarakan', ke: 'Balikpapan', inf: 1, satuan: 'Detasemen Sakaguchi', sesudah: ['Tarakan'] },
    { nama: 'Pendaratan Kendari', nat: 'JP', tgl: '1942-01-24', dari: 'Manado', ke: 'Kendari', inf: 1, satuan: 'Pendarat Laut Sasebo', sesudah: ['Manado'] }, { nama: 'Pendaratan Ambon', nat: 'JP', tgl: '1942-01-31', dari: 'Davao', ke: 'Ambon', inf: 1, satuan: 'Detasemen Ito', sesudah: ['Davao'] }, { nama: 'Pendaratan Makassar', nat: 'JP', tgl: '1942-02-09', dari: 'Kendari', ke: 'Makassar', inf: 1, satuan: 'Pendarat Laut Sasebo', sesudah: ['Kendari'] }, { nama: 'Pendaratan Banjarmasin', nat: 'JP', tgl: '1942-02-10', dari: 'Balikpapan', ke: 'Banjarmasin', inf: 1, satuan: 'Detasemen Sakaguchi', sesudah: ['Balikpapan'] },
    { nama: 'Pendaratan Palembang', nat: 'JP', tgl: '1942-02-14', dari: 'Teluk Cam Ranh', ke: 'Palembang', inf: 1, satuan: 'Divisi ke-38', sungai: 'Musi' }, { nama: 'Pendaratan Denpasar', nat: 'JP', tgl: '1942-02-19', dari: 'Makassar', ke: 'Denpasar', inf: 1, satuan: 'Pendarat Laut Sasebo', sesudah: ['Makassar'] }, { nama: 'Pendaratan Kupang', nat: 'JP', tgl: '1942-02-20', dari: 'Ambon', ke: 'Kupang', inf: 1, satuan: 'Detasemen Ito', sesudah: ['Ambon'] },
    { nama: 'Pendaratan Merak', nat: 'JP', tgl: '1942-03-01', dari: 'Teluk Cam Ranh', ke: 'Merak', inf: 1, satuan: 'Divisi ke-2', lanjut: 'Batavia' }, { nama: 'Pendaratan Eretan Wetan', nat: 'JP', tgl: '1942-03-01', dari: 'Teluk Cam Ranh', ke: 'Eretan Wetan', inf: 1, satuan: 'Detasemen Shoji', lanjut: 'Bandung' }, { nama: 'Pendaratan Kragan', nat: 'JP', tgl: '1942-03-01', dari: 'Balikpapan', ke: 'Kragan', inf: 1, satuan: 'Divisi ke-48', lanjut: 'Surabaya', sesudah: ['Balikpapan'] },
    { nama: 'Pendaratan Kutaraja', nat: 'JP', tgl: '1942-03-12', dari: 'Pulau Pinang', ke: 'Kutaraja', inf: 1, satuan: 'Divisi Garda', lanjut: 'Medan', sesudah: ['Singapura'] }, { nama: 'Pendaratan Port Blair', nat: 'JP', tgl: '1942-03-23', dari: 'Pulau Pinang', ke: 'Port Blair', inf: 1, sesudah: ['Singapura'] }, { nama: 'Pendaratan Cebu', nat: 'JP', tgl: '1942-04-10', dari: 'Davao', ke: 'Cebu', inf: 2, satuan: 'Detasemen Kawaguchi|Detasemen Kimura', sesudah: ['Davao'], batas: 200 },
    // Burma sesudah Rangoon: dua divisi bala bantuan lewat laut, lalu dua poros ke utara. Jalan Burma terputus di Lashio.
    { nama: 'Bala bantuan Rangoon', nat: 'JP', tgl: '1942-03-26', dari: 'Nagasaki', ke: 'Rangoon', inf: 1, satuan: 'Divisi ke-56', antar: true, sesudah: ['Rangoon', 'Singapura'], batas: 100 }, { nama: 'Susulan Rangoon', nat: 'JP', tgl: '1942-04-05', dari: 'Singapura', ke: 'Rangoon', inf: 1, satuan: 'Divisi ke-18', antar: true, sesudah: ['Rangoon', 'Singapura'], batas: 100 },
    { nama: 'Gerak ke Lashio', nat: 'JP', tetap: true, tenaga: 1.5, tgl: '1942-03-24', dari: 'Rangoon', ke: 'Toungoo', inf: 2, satuan: 'Divisi ke-55|Divisi ke-56', lanjut: 'Lashio', darat: true, batas: 120, bekal: .62, sesudah: ['Rangoon'] }, { nama: 'Gerak ke Mandalay', nat: 'JP', tetap: true, tenaga: 1.5, tgl: '1942-03-28', dari: 'Rangoon', ke: 'Prome', inf: 2, satuan: 'Divisi ke-33|Divisi ke-18', lanjut: 'Mandalay', darat: true, batas: 120, bekal: .62, sesudah: ['Rangoon'] },
  ],
  peristiwa: [
    // mobilisasi Agustus dan September 1937: Tentara Wilayah Tiongkok Utara dibentuk
    { id: 'mobilisasi37', tgl: '1937-08-31', sampai: '1937-12-01', t: 'susun', a: 'JP', b: 'JP', pegang: [['JP', 'Tientsin']], satuan: [L('Tientsin', 2, { xp: .35 }), L('Tangshan', 1, { xp: .35 })] },
    // basis di belakang garis: satuan dari Yan'an menyusup dan menghimpun desa, bila daerahnya sudah dikuasai lawan atau masih kawan
    ...([['fuping38', '1938-01-10', 'Fuping'], ['hsinghsien38', '1938-09-01', 'Hsinghsien'], ['changchih39', '1939-07-01', 'Changchih'], ['yishui39', '1939-08-15', 'Yishui'], ['yencheng40', '1940-10-15', 'Yencheng']] as const).map(([id, tgl, kota]) => ({ id: 'basis-' + id, tgl, sampai: '1941-12-01', t: 'susun' as const, a: 'CP', b: 'CP', satuan: [L(kota, 1, { isi: .7, xp: .5, betah: 260, skala: .5 })] })),
    { id: 'szechwan38', tgl: '1938-01-22', t: 'gabung', a: 'SC', b: 'CN', peta: 1941, teks: 'Pemerintah pusat mengambil alih Szechwan' }, { id: 'kwangsi39', tgl: '1939-01-10', t: 'gabung', a: 'GX', b: 'CN', peta: 1941, teks: 'Kwangsi melebur ke daerah perang nasional' },
    { id: 'banjir38', tgl: '1938-06-07', sampai: '1938-10-01', t: 'banjir', a: 'CN', b: 'JP', npc: true, pegang: [['CN', 'Chengchow']], dekat: { nat: 'JP', km: 75, kota: ['Kaifeng', 'Chengchow'] }, teks: 'Tanggul Sungai Kuning dijebol di Hwayuankow. Banjir menahan gerak maju dan menewaskan ratusan ribu warga.' },
    { id: 'nanking40', tgl: '1940-03-30', sampai: '1942-01-01', t: 'berdiri', a: 'JP', b: 'NJ', peta: 1941, korps: 2, pegang: [['JP', 'Nanking']], teks: 'Pemerintahan bentukan Jepang berdiri di Nanking di bawah Wang Jingwei' }, { id: 'tonkin40', tgl: '1940-09-22', sampai: '1945-03-01', t: 'lintas', a: 'JP', b: 'IC', npc: true, teks: 'Indocina membuka pangkalannya bagi Jepang' }, { id: 'kamboja41', tgl: '1941-05-09', sampai: '1941-12-07', t: 'gabung', a: 'IC', b: 'TH', peta: 1941, teks: 'Kamboja barat diserahkan kepada Thailand dalam perjanjian Tokyo' },
    // Desember 1941. Thailand menghentikan perlawanan dalam lima jam, bersekutu 21 Desember, dan menyatakan perang 25 Januari 1942. Untuk garis depan di Malaya ketiganya dihitung sekaligus.
    { id: 'thailand41', tgl: '1941-12-08', sampai: '1942-06-01', t: 'sekutu', a: 'TH', b: 'JP', npc: true, teks: 'Thailand memberi jalan kepada pasukan Jepang' }, { id: 'jalan41', tgl: '1941-12-08', sampai: '1942-06-01', t: 'minta', a: 'TH', b: 'JP' }, { id: 'britania41', tgl: '1941-12-08', sampai: '1943-12-01', t: 'perang', a: 'JP', b: 'UK', npc: true, pegang: [['JP', 'Shanghai']] }, { id: 'amerika41', tgl: '1941-12-08', sampai: '1943-12-01', t: 'perang', a: 'JP', b: 'US', npc: true, pegang: [['JP', 'Shanghai']] }, { id: 'hindia41', tgl: '1941-12-08', sampai: '1943-12-01', t: 'perang', a: 'JP', b: 'NL', npc: true, pegang: [['JP', 'Shanghai']] },
    // Perang yang dimulai tahun 1937 sampai juga ke Desember 1941: tentara selatan dan garnisun koloni dibentuk pada waktunya. Skenario 1941 sudah memilikinya sejak awal.
    ...['UK', 'US', 'NL'].map(a => ({ id: 'susun' + a, tgl: '1941-11-15', t: 'susun' as const, a, b: a, satuan: LETAK41[a].filter(l => l.nama) })), { id: 'susunJP', tgl: '1941-12-08', sampai: '1942-02-01', t: 'susun', a: 'JP', b: 'JP', npc: true, pegang: [['JP', 'Saigon']], satuan: LETAK41.JP.filter(l => l.nama) },
    { id: 'susunSU', tgl: '1945-07-01', sampai: '1945-10-01', t: 'susun', a: 'SU', b: 'SU', npc: true, satuan: [L('Voroshilov', 4, { arm: 2, xp: .6 }), L('Khabarovsk', 3, { arm: 1, xp: .6 }), L('Birobidzhan', 1, { xp: .6 }), L('Borzya|Kyakhta', 4, { arm: 3, xp: .6 }), L('Kyakhta', 1, { xp: .6 })] },
    { id: 'soviet45', tgl: '1945-08-09', t: 'perang', a: 'SU', b: 'JP', npc: true },
  ],
};

export const TEATER_ASIA: Teater = {
  id: 'asia', nama: 'Asia', folder: 'asia/', negara: NEGARA_ASIA, skenario: SKENARIO_ASIA,
  /** kota memakai penduduk zaman itu, jadi pengalinya mendekati industri perang nyata: Jepang 1, Tiongkok sekitar seperduapuluh per jiwa */
  ekonomi: { JP: .7, CN: .25, CP: .4, MZ: .35, MJ: .3, NJ: .2, SU: .7, MN: .3, UK: .2, US: .25, NL: .11, IC: .18, TH: .35, GX: .28, YN: .28, SX: .28, MA: .28, SC: .2, XJ: .2 },
  armada: { JP: 7, UK: 2, US: 1.5, NL: .8, SU: .8, IC: .25, TH: .2, PT: .05, CN: .04, CP: 0, MA: 0, GX: 0, YN: 0, SX: 0, SC: 0, MZ: .05, MJ: 0, NJ: 0, MN: 0, XJ: 0, TB: 0, NP: 0, BT: 0, AF: 0 },
  besar: ['JP', 'CN', 'UK', 'US', 'SU'], kapitulasi: { CN: .14, UK: .3, US: .55, NL: .8, MZ: .5, TH: .75, IC: .5, SX: .12, GX: .2, YN: .25, SC: .2, CP: .2, MA: .2, JP: .5, SU: .04 },
  agresif: { JP: 1.15, CN: .85, UK: .8, US: .8, NL: .7, SU: 1.1, TH: .7, MZ: .5, MJ: .6, NJ: .4, GX: .9, CP: .8 }, operasi: { JP: 5, CN: 3, UK: 2, SU: 5 }, pendarat: {}, selera: {}, ringan: { CN: .9, NL: .8, US: .85 }, gentarDingin: [], pengalaman: { JP: .35, CP: .4 }, penerus: [], tahunAsli: 1937, lebur: {},
  rumpun: [['CN', 'CP', 'MA', 'GX', 'YN', 'SX', 'SC'], ['IC', 'TH'], ['JP', 'MZ']], iklim: 'asia', khusus: KHUSUS,
  // peta sebesar ini tidak harus dipegang seluruhnya: pemain boleh memegang satu perang, sisanya dijalankan jenderal
  komando: {
    JP: [
      { id: 'selatan', nama: 'Selatan', skenario: ['pasifik41'], teks: 'Malaya, Filipina, Hindia Belanda, dan Birma. Perangnya di seberang laut.', jenderal: 'markas besar', wilayah: [[[91, 27.5], [97.3, 28.2], [98.6, 24.5], [101.5, 22.6], [105.3, 23.2], [108, 21.6], [111, 20.4], [117.5, 20.6], [119, 25.8], [123, 26], [127, 21], [150, 21], [150, -13], [91, -13]]], bingkai: [[97, 21], [126, -1]] },
      { id: 'tiongkok', nama: 'Tiongkok', skenario: ['pasifik41'], teks: 'Garis panjang dari Kanton sampai Paotow, melawan tentara terbesar di benua ini.', jenderal: 'markas besar', wilayah: [[[97.3, 28.2], [98.6, 24.5], [101.5, 22.6], [105.3, 23.2], [108, 21.6], [111, 20.4], [117.5, 20.6], [119, 25.8], [122.6, 28], [123, 33], [119.8, 39.8], [115.5, 42.2], [106, 42.2], [97, 40]]], bingkai: [[104, 41], [122, 22.5]] },
    ],
    UK: [
      { id: 'malaya', nama: 'Malaya dan Borneo', skenario: ['pasifik41'], teks: 'Semenanjung karet dan timah, dengan pangkalan laut di ujungnya.', wilayah: [[[97.5, 10.5], [104, 8.5], [119.5, 8], [119.5, 3], [115, .8], [109.5, .8], [104.6, .9], [102.4, 1.2], [97.5, 6]]], bingkai: [[98.5, 9], [106, .5]] },
      { id: 'birma', nama: 'Birma dan India', skenario: ['pasifik41'], teks: 'Jalan ke Tiongkok, dan gerbang India sesudahnya.', wilayah: [[[60, 39], [97.3, 28.8], [98.6, 24.5], [101.5, 21.5], [97.8, 17.5], [99.3, 11], [97.5, 5], [60, 5]]], bingkai: [[88, 27.5], [100, 13]] },
    ],
  },
  front: { gabung: 420, ancam: 200, kota: 60, daerah: [
    { nama: 'Malaya', wilayah: [[99.5, 7], [102.5, 6.6], [104.8, 3], [104.6, 1.5], [103.4, 1.55], [100, 3.5]] }, { nama: 'Singapura', wilayah: [[103.4, 1.55], [104.6, 1.5], [104.6, .9], [103.3, .9]] }, { nama: 'Birma', wilayah: [[94, 27], [98, 27.5], [98.6, 24], [101, 21.5], [97.8, 18], [99.3, 11], [97.5, 10], [92.5, 20.5]] }, { nama: 'Luzon', wilayah: [[119.5, 19], [122.5, 19], [124.5, 12.4], [120, 13.4]] }, { nama: 'Jawa', wilayah: [[105, -5.7], [114.6, -6.7], [114.6, -8.9], [105, -7.4]] },
  ] },
};

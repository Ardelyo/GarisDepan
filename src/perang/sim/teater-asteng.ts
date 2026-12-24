/**
 * Teater Asia Tenggara: "Nusantara 1942", mulai 10 Januari 1942. Seluruhnya data; aturannya dijalankan khusus.ts, pulau.ts, komando.ts, dan peran.ts.
 *
 * Skala: 1 satuan peta = 500 m, `skala: 1` = brigade sekitar 4.500 orang. Tanda sumber, seperti di teater Surabaya:
 * [S] dibaca di sumber yang disebut di SUMBER; [K] keterangan umum yang tidak dicek ulang; [U] ukuran atau letak yang diperkirakan.
 * Satuan yang nama atau tanggalnya tidak bisa dipastikan tidak dimuat, atau ditandai [U]. Netral bagi semua bangsa.
 */
import type { Khusus, Letak, LL, NegaraMeta, Peristiwa, RencanaDarat, Skenario, Teater } from './negara';
import { proyeksiAsteng } from './proyeksi-asteng';
const N = (kode: string, nama: string, sifat: string, ibu: string, w: [string, string, string], aksen: string, mutu: number): NegaraMeta => ({ kode, nama, sifat, ibu, w, aksen, mutu });
/** urutan sama dengan `negara` di peta/asteng/dunia.json; warnanya sama dengan teater Asia supaya negara dikenali di kedua peta */
const NEGARA_ASTENG: NegaraMeta[] = [
  N('--', 'Tak bertuan', '', '', ['#3a4547', '#d8d8cc', '#8b9198'], '#9aa5a8', .5),
  N('NL', 'Hindia Belanda', 'Hindia Belanda', 'Batavia', ['#7c5218', '#f6bb68', '#da9339'], '#eca547', .52),
  { ...N('UK', 'Persemakmuran Britania', 'Persemakmuran', 'Singapura', ['#07442a', '#52b573', '#2f8352'], '#4bc98c', .72), pemerintah: 'Pemerintah Malaya dan Singapura', tentara: 'Pasukan India, Australia, Britania, dan Melayu' },
  { ...N('US', 'Amerika-Filipina', 'Amerika-Filipina', 'Corregidor', ['#324983', '#9ca8e9', '#5d84d5'], '#89afff', .66), pemerintah: 'Pemerintah Persemakmuran Filipina', tentara: 'Pasukan Filipina dan Amerika' },
  N('JP', 'Jepang', 'Jepang', 'Saigon', ['#722430', '#db847f', '#be565e'], '#ff8495', 1.04),
  N('TH', 'Thailand', 'Thailand', 'Bangkok', ['#66680e', '#cfd26a', '#b4b941'], '#b8b942', .52),
  N('IC', 'Indocina Prancis', 'Indocina', 'Saigon', ['#366f91', '#aedbed', '#68a2bd'], '#0cbfff', .52),
  N('PT', 'Timor Portugis', 'Portugal', 'Dili', ['#545d47', '#bac79d', '#7a8e72'], '#a6ba8b', .3),
];
const L = (kota: string, nama: string, skala: number, o: Omit<Letak, 'kota' | 'inf' | 'nama' | 'skala'> = {}): Letak => ({ kota, inf: 1, nama, skala, ...o });
const TANK = (kota: string, nama: string, skala: number, o: Partial<Letak> = {}): Letak => ({ kota, inf: 0, arm: 1, nama, skala, ...o });
const kotak = (b: number, u: number, t: number, s: number): LL[] => [[b, u], [t, u], [t, s], [b, s]];

// ------------------------------------------------------------ 10 Januari 1942
const J = { mutu: 1.2, xp: .4 }, TETAP = { betah: 60 };
/** tentara yang sesudah tugasnya tetap di daerahnya, seperti sejarahnya: hanya berlaku bagi jenderal */ const MLY = { ...J, pusat: 'Kuala Lumpur', betah: 1000 }, BRM = { ...J, pusat: 'Moulmein', betah: 800 }, LZN = { pusat: 'Manila', betah: 500 };
const LETAK: Record<string, Letak[]> = {
  JP: [
    // Tentara ke-25, Malaya [S: Wikipedia Muar dan susunan tempur Malaya]. Kuala Lumpur dimasuki 11 Januari.
    L('Slim River', 'Brigade ke-9', 1.1, { ...MLY, xp: .5 }), L('Slim River', 'Brigade ke-21', 1, { ...MLY, xp: .5 }), L('Teluk Anson', 'Garda ke-4', .75, MLY), L('Teluk Anson', 'Garda ke-5', .75, MLY), L('Ipoh', 'Garda ke-3', .7, MLY), TANK('Slim River', 'Kelompok Tank ke-3', .55, { ...MLY, mutu: 1.1 }),
    // Divisi ke-18: Resimen ke-55 dan ke-56 turun lewat Kota Bharu ke Kuantan [S]; Resimen ke-114 menyusul lewat Singgora, lihat PERISTIWA
    L('Kuantan', 'Detasemen Koba', .75, MLY), L('Kuantan', 'Detasemen Takumi', .85, MLY),
    // Burma: Divisi ke-55 di perbatasan Mae Sot, Divisi ke-33 baru tiba [S untuk nama; letak U]
    L('Rahaeng', 'Divisi ke-55, Resimen ke-112', .8, BRM), L('Rahaeng', 'Divisi ke-55, Resimen ke-143', .7, BRM), L('Kanchanaburi', 'Divisi ke-33, Resimen ke-214', .8, BRM), L('Bangkok', 'Divisi ke-33, Resimen ke-215', .8, BRM),
    // Tentara ke-14, Luzon [S: Morton]. Brigade ke-65 sekitar 6.500 orang memimpin di Abucay, Resimen ke-20 di sisi barat
    L('Dinalupihan', 'Brigade ke-65', 1.35, { mutu: .8, ...LZN }), L('Olongapo', 'Resimen ke-20', .65, { mutu: 1.1, xp: .3, ...LZN }), L('San Fernando', 'Resimen ke-9', .65, { mutu: 1.1, xp: .3, ...LZN }), L('Batangas', 'Resimen ke-33', .55, { mutu: 1.1, betah: 260 }), TANK('San Fernando', 'Resimen Tank ke-7', .3, LZN),
    // Divisi ke-48 ditarik dari Luzon untuk Jawa [S]
    L('Cabanatuan', 'Divisi ke-48, Resimen Taiwan ke-1', .75, J), L('Tarlac', 'Divisi ke-48, Resimen Taiwan ke-2', .75, J), L('Lingayen', 'Divisi ke-48, Resimen ke-47', .75, J), TANK('Tarlac', 'Resimen Tank ke-4', .3, { mutu: 1.1 }),
    // Filipina selatan dan perairan timur [S: Klemen]. Konvoi Tarakan berangkat dari Davao 7 Januari dan sudah di sekitar Jolo
    L('Davao', 'Garnisun Davao', .3, TETAP), L('Jolo', 'Detasemen Sakaguchi', 1.15, J), L('Davao', 'Pendarat Laut Sasebo', .6, { mutu: 1.2, xp: .4 }), L('Davao', 'Detasemen Ito', 1.15, J),
    L('Kuching', 'Detasemen Kawaguchi', .6, { ...J, betah: 800 }), L('Miri', 'Brigade ke-35, Batalion Sandakan', .22, { ...J, betah: 500 }),
  ],
  UK: [
    // Sesudah Sungai Slim, 7 Januari: Divisi India ke-11 tinggal sebagian dan mundur lewat Kuala Lumpur; Divisi India ke-9 di jalan Raub-Bentong [S: laporan Percival; letak tepat U]
    L('Kuala Lumpur', 'Brigade India ke-28', .6, { mutu: .85, isi: .55 }), L('Port Swettenham', 'Brigade India ke-6/15', .6, { mutu: .85, isi: .65 }), L('Johor Bahru', 'Brigade India ke-12', .5, { mutu: .95, isi: .4 }), L('Mentakab', 'Brigade India ke-8', .75, { mutu: .85, isi: .85 }), L('Mentakab', 'Brigade India ke-22', .75, { mutu: .85, isi: .75 }),
    // Westforce dan Eastforce [S: Wikipedia Muar]
    L('Gemas', 'Brigade Australia ke-27', .85, { mutu: 1.2 }), L('Muar', 'Brigade India ke-45', .8, { mutu: .65 }), L('Mersing', 'Brigade Australia ke-22', .85, { mutu: 1.2 }),
    L('Singapura', 'Brigade Malaya ke-1', .75, { mutu: .9, betah: 60 }), L('Singapura', 'Brigade Malaya ke-2', .75, { mutu: .9, betah: 60 }), L('Singapura', 'Sukarelawan Selat', .6, { mutu: .55, betah: 60 }),
    // Kalimantan: 2/15 Punjab tiba di Singkawang II 29 Desember [S: kvbk.nl]. Pasukan Australia di Ambon dan Kupang sejak Desember [S]
    L('Sanggau Ledo', 'Batalion 2/15 Punjab', .2, TETAP), L('Laha', 'Gull Force', .25, { mutu: 1.15, betah: 60 }), L('Kupang', 'Sparrow Force', .31, { mutu: 1.15, betah: 60 }),
    // Burma selatan [K untuk letak]
    L('Kawkareik', 'Brigade India ke-16', .7, { mutu: .8, betah: 300 }), L('Moulmein', 'Brigade Burma ke-2', .7, { mutu: .7, betah: 260 }), L('Rangoon', 'Garnisun Rangoon', .7, { mutu: .6, betah: 100 }),
  ],
  US: [
    // Bataan [S: Morton]: korps timur di Abucay, korps barat di Mauban, cadangan Divisi Filipina. Divisi Filipina masih belum terisi penuh
    L('Balanga', 'Divisi Filipina ke-11', 1.1, { mutu: .55, betah: 160 }), L('Balanga', 'Divisi Filipina ke-21', 1.1, { mutu: .55, betah: 160 }), L('Balanga', 'Divisi Filipina ke-41', 1.2, { mutu: .6, betah: 160 }), L('Balanga', 'Divisi Filipina ke-51', 1, { mutu: .5, betah: 160 }), L('Balanga', 'Resimen ke-57 Pandu Filipina', .5, { mutu: 1.35, xp: .3, betah: 160 }),
    L('Moron', 'Divisi Filipina ke-1', .9, { mutu: .5, betah: 160 }), L('Moron', 'Divisi Filipina ke-31', 1, { mutu: .55, betah: 160 }), L('Mariveles', 'Divisi Filipina ke-91', 1, { mutu: .5, betah: 160 }), L('Mariveles', 'Divisi Philippine (AD Amerika)', 1.1, { mutu: 1.3, xp: .3, betah: 160 }), TANK('Balanga', 'Kelompok Tank Sementara', .3, { betah: 160 }),
    L('Corregidor', 'Pertahanan Teluk Manila', 1.6, { mutu: 1, betah: 60 }),
    // Visayas dan Mindanao [S untuk divisi; ukuran U]
    L('Iloilo', 'Pasukan Panay', 1.2, { mutu: .5, betah: 160 }), L('Cebu', 'Pasukan Cebu', 1.1, { mutu: .5, betah: 100 }), L('Dumaguete', 'Pasukan Negros', .6, { mutu: .5, betah: 160 }), L('Cotabato', 'Divisi Filipina ke-101', 1.1, { mutu: .5, betah: 300 }), L('Del Monte', 'Pasukan Mindanao Utara', 1.2, { mutu: .55, betah: 300 }),
  ],
  NL: [
    // Jawa [S: Klemen]: empat resimen lapangan masing-masing tiga batalion, sekitar 25.000 orang bersama satuan bantunya, dan penjaga kota sekitar 40.000 yang lemah
    L('Batavia', 'Resimen ke-1', .65, { betah: 600 }), L('Buitenzorg', 'Resimen ke-2', .65, { betah: 600 }), L('Bandung', 'Resimen ke-4', .65, { betah: 700 }), L('Surabaya', 'Resimen ke-6', .65, { betah: 700 }), TANK('Bandung', 'Satuan Bergerak', .22, { betah: 700 }),
    L('Surabaya', 'Batalion Marinir', .18, { mutu: 1.2, betah: 500 }), L('Cepu', 'Kelompok Madiun-Cepu', .16, { betah: 400 }), L('Surakarta', 'Legiun Mangkunegaran', .22, { mutu: .9, betah: 300 }), L('Cilacap', 'Kelompok Selatan', .45, { mutu: .8, betah: 500 }), L('Bangkalan', 'Barisan Madura', .3, { mutu: .7, betah: 60 }),
    L('Batavia', 'Landstorm Batavia', .6, { mutu: .4, betah: 60 }), L('Bandung', 'Landstorm Priangan', .6, { mutu: .4, betah: 60 }), L('Semarang', 'Landstorm Semarang', .4, { mutu: .4, betah: 60 }), L('Surabaya', 'Landstorm Surabaya', .6, { mutu: .4, betah: 60 }), L('Denpasar', 'Korps Prajoda', .14, { mutu: .7, betah: 60 }),
    // Sumatra [S: Klemen untuk susunan; ukuran U]
    L('Medan', 'Komando Sumatra Timur', .6, { mutu: .75, betah: 500 }), L('Kutaraja', 'Marsose Aceh', .3, { mutu: .9, betah: 300 }), L('Fort de Kock', 'Komando Sumatra Barat', .45, { mutu: .75, betah: 300 }), L('Palembang', 'Garnisun Palembang', .4, TETAP),
    // Kalimantan, Sulawesi, Maluku, Timor: jumlah orang menurut Klemen dan kvbk.nl [S]: Tarakan 1.300, Balikpapan 1.100, Singkawang II 750, Pontianak, Banjarmasin, dan Samarinda II masing-masing sekitar 500, Manado 1.500, Kendari 400, Makassar 1.000, Ambon 2.800, Kupang 600
    L('Tarakan', 'Garnisun Tarakan', .3, TETAP), L('Balikpapan', 'Garnisun Balikpapan', .25, TETAP), L('Melak', 'Garnisun Samarinda II', .12, TETAP), L('Sanggau Ledo', 'Garnisun Singkawang II', .17, TETAP), L('Pontianak', 'Garnisun Pontianak', .12, TETAP), L('Banjarmasin', 'Garnisun Banjarmasin', .12, TETAP),
    L('Manado', 'Garnisun Manado', .33, TETAP), L('Kendari', 'Garnisun Kendari', .1, TETAP), L('Makassar', 'Garnisun Makassar', .22, TETAP), L('Ambon', 'Brigade Maluku', .62, TETAP), L('Kupang', 'Garnisun Timor', .14, TETAP),
  ],
  TH: [L('Bangkok', 'Garnisun Bangkok', 1, { betah: 200 }), L('Khorat', 'Garnisun Khorat', .8, { betah: 200 }), L('Nakhon Si Thammarat', 'Garnisun Selatan', .4, { betah: 100 })],
  IC: [L('Saigon', 'Garnisun Kochinchina', .9, { betah: 200 }), L('Hue', 'Garnisun Annam', .3, { betah: 200 })],
};
const jumlah = (l: Record<string, Letak[]>): Record<string, [number, number]> => Object.fromEntries(Object.entries(l).map(([k, q]) => [k, [q.reduce((a, z) => a + z.inf, 0), q.reduce((a, z) => a + (z.arm ?? 0), 0)]]));

// ------------------------------------------------------------ rencana Jepang
const R = (nama: string, tgl: string, dari: string, ke: string, satuan: string, inf = 1, o: Partial<RencanaDarat> = {}): RencanaDarat => ({ nama, nat: 'JP', tgl, dari, ke, inf, satuan, batas: 60, ...o });
const RENCANA: RencanaDarat[] = [
  // Malaya
  R('Gerak ke Kuala Lumpur', '1942-01-10', 'Slim River', 'Kuala Lumpur', 'Brigade ke-9|Brigade ke-21|Kelompok Tank ke-3', 2, { arm: 1, darat: true, lanjut: 'Johor Bahru', jeda: 1.5, batas: 90, bekal: .6, tenaga: 2.6 }), R('Gerak pantai barat', '1942-01-10', 'Teluk Anson', 'Port Swettenham', 'Garda', 3, { darat: true, lanjut: 'Muar', jeda: 1.5, batas: 80, bekal: .6, tenaga: 2.1 }), R('Gerak pantai timur', '1942-01-10', 'Kuantan', 'Mersing', 'Detasemen Koba|Detasemen Takumi', 2, { darat: true, lanjut: 'Johor Bahru', jeda: 2, batas: 80, bekal: .6, tenaga: 1.6 }),
  R('Gerak Muar ke Johor', '1942-01-20', 'Muar', 'Johor Bahru', 'Garda', 3, { darat: true, sesudah: ['Muar'], jeda: 1.5, batas: 60, bekal: .55, tenaga: 2.1 }),
  R('Penyeberangan Selat Johor', '1942-02-08', 'Johor Bahru', 'Singapura', 'Brigade ke-9|Brigade ke-21|Garda', 4, { darat: true, sesudah: ['Johor Bahru'], bekal: .5, tenaga: 1.8 }),
  // Burma: melintasi perbatasan 20 Januari, Moulmein 31 Januari, Rangoon 8 Maret
  R('Gerak ke Moulmein', '1942-01-20', 'Rahaeng', 'Moulmein', 'Divisi ke-55|Divisi ke-33', 4, { darat: true, batas: 60, bekal: .55, tenaga: 1.8 }), R('Gerak ke Rangoon', '1942-02-19', 'Moulmein', 'Rangoon', 'Divisi ke-55|Divisi ke-33', 4, { darat: true, sesudah: ['Moulmein'], batas: 100, bekal: .55, tenaga: 2 }),
  // Kalimantan, Sulawesi, Maluku, Timor
  R('Pendaratan Tarakan', '1942-01-11', 'Jolo', 'Tarakan', 'Detasemen Sakaguchi'), R('Pendaratan Manado', '1942-01-11', 'Davao', 'Manado', 'Pendarat Laut Sasebo'), R('Pendaratan Sandakan', '1942-01-19', 'Miri', 'Sandakan', 'Brigade ke-35'), R('Pendaratan Balikpapan', '1942-01-24', 'Tarakan', 'Balikpapan', 'Detasemen Sakaguchi', 1, { sesudah: ['Tarakan'] }), R('Pendaratan Kendari', '1942-01-24', 'Manado', 'Kendari', 'Pendarat Laut Sasebo', 1, { sesudah: ['Manado'] }),
  R('Pendaratan Pemangkat', '1942-01-27', 'Kuching', 'Pemangkat', 'Detasemen Kawaguchi', 1, { lanjut: 'Pontianak' }), R('Pendaratan Ambon', '1942-01-31', 'Davao', 'Ambon', 'Detasemen Ito'), R('Pendaratan Makassar', '1942-02-09', 'Kendari', 'Makassar', 'Pendarat Laut Sasebo', 1, { sesudah: ['Kendari'] }), R('Pendaratan Banjarmasin', '1942-02-10', 'Balikpapan', 'Banjarmasin', 'Detasemen Sakaguchi', 1, { sesudah: ['Balikpapan'] }),
  R('Pendaratan Palembang', '1942-02-14', 'Teluk Cam Ranh', 'Palembang', 'Divisi ke-38, Resimen ke-229', 1, { sungai: 'Musi' }), R('Pendaratan Bali', '1942-02-19', 'Makassar', 'Denpasar', 'Pendarat Laut Sasebo', 1, { sesudah: ['Makassar'] }), R('Pendaratan Kupang', '1942-02-20', 'Ambon', 'Kupang', 'Detasemen Ito', 1, { sesudah: ['Ambon'] }),
  // Jawa, 1 Maret
  R('Pendaratan Merak', '1942-03-01', 'Teluk Cam Ranh', 'Merak', 'Divisi ke-2', 3, { lanjut: 'Batavia', jeda: 1, tenaga: 1.4 }), R('Gerak ke Bandung', '1942-03-04', 'Batavia', 'Bandung', 'Divisi ke-2', 3, { darat: true, jeda: 1, tenaga: 2, nekat: true, sesudah: ['Batavia'] }), R('Pendaratan Eretan Wetan', '1942-03-01', 'Teluk Cam Ranh', 'Eretan Wetan', 'Detasemen Shoji', 1, { lanjut: 'Bandung', jeda: 1, tenaga: 2 }), R('Pendaratan Kragan', '1942-03-01', 'Lingayen', 'Kragan', 'Divisi ke-48|Resimen Tank ke-4', 3, { arm: 1, lanjut: 'Surabaya', jeda: 1, tenaga: 1.5 }), R('Susulan Kragan', '1942-03-01', 'Banjarmasin', 'Rembang', 'Detasemen Sakaguchi', 1, { lanjut: 'Cilacap', jeda: 1, tenaga: 1.5, sesudah: ['Banjarmasin'] }),
  R('Pendaratan Sumatra Utara', '1942-03-12', 'Singapura', 'Labuhanruku', 'Garda', 2, { lanjut: 'Medan', sesudah: ['Singapura'] }),
  // Filipina: Bataan 3 April, Cebu 10 April, Panay 16 April, Mindanao akhir April [S: Morton]
  R('Serangan Abucay', '1942-01-11', 'Dinalupihan', 'Balanga', 'Brigade ke-65|Resimen ke-9', 2, { darat: true, batas: 20, tenaga: .8, nekat: true }), R('Serbuan Bataan', '1942-04-03', 'Dinalupihan', 'Balanga', 'Divisi ke-4|Detasemen Nagano', 4, { darat: true, lanjut: 'Mariveles', jeda: 1, tenaga: 2, bekal: .7, nekat: true }), R('Pendaratan Corregidor', '1942-05-05', 'Mariveles', 'Corregidor', 'Divisi ke-4', 3, { sesudah: ['Mariveles'], nekat: true }),
  R('Pendaratan Cebu', '1942-04-10', 'Manila', 'Cebu', 'Detasemen Kawaguchi', 1, { batas: 90 }), R('Pendaratan Panay', '1942-04-16', 'Manila', 'Iloilo', 'Detasemen Kawamura', 1, { batas: 90 }),
];

// ------------------------------------------------------------ bala bantuan dan kabar
const datang = (id: string, tgl: string, a: string, satuan: Letak[], teks: string, o: Partial<Peristiwa> = {}): Peristiwa => ({ id, tgl, sampai: undefined, t: 'susun', a, b: a, satuan, teks, ...o });
const kabar = (id: string, tgl: string, teks: string, di: LL, o: Partial<Peristiwa> = {}): Peristiwa => ({ id, tgl, t: 'kabar', a: 'JP', b: 'JP', teks, di, ...o });
/** konvoi ke Singapura masuk dari Selat Sunda, ke Rangoon dari Teluk Benggala */ const SUNDA = { di: [105.6, -4.4] as LL, tuju: 'Singapura' };
const PERISTIWA: Peristiwa[] = [
  // Singapura [S: laporan Percival di London Gazette; tanggal Brigade ke-44 22 sampai 25 Januari menurut sumbernya]
  datang('brig53', '1942-01-12', 'UK', [L('Singapura', 'Brigade Britania ke-53', .8, { isi: .9, laut: SUNDA })], 'Konvoi membawa Brigade Britania ke-53 mendekati Singapura', { di: SUNDA.di }), datang('brig44', '1942-01-22', 'UK', [L('Singapura', 'Brigade India ke-44', .8, { mutu: .65, laut: SUNDA })], 'Konvoi membawa Brigade India ke-44 mendekati Singapura', { di: SUNDA.di }),
  datang('div18', '1942-01-28', 'UK', [L('Singapura', 'Brigade Britania ke-54', .8, { laut: SUNDA }), L('Singapura', 'Brigade Britania ke-55', .8, { laut: { di: [105.8, -3.9], tuju: 'Singapura' } })], 'Sisa Divisi Britania ke-18 mendekati Singapura', { di: SUNDA.di }),
  // Jawa [S: Blackforce mendarat sekitar 17 sampai 19 Februari; pasukan Britania sekitar 5.500, kebanyakan artileri pertahanan udara]
  datang('blackforce', '1942-02-17', 'UK', [L('Batavia', 'Blackforce', .65, { mutu: 1.2, betah: 700 })], 'Batalion Australia dari Timur Tengah turun di Tanjung Priok dan membentuk Blackforce'), datang('sitwell', '1942-02-17', 'UK', [L('Tasikmalaya', 'Pasukan Sitwell', .6, { mutu: .7, betah: 500 })], ''),
  // Burma [K]
  datang('brig46', '1942-01-16', 'UK', [L('Rangoon', 'Brigade India ke-46', .75, { mutu: .7, betah: 400 })], ''), datang('brig48', '1942-01-31', 'UK', [L('Rangoon', 'Brigade Gurkha ke-48', .75, { mutu: 1, betah: 400 })], ''), datang('lapis7', '1942-02-21', 'UK', [TANK('Rangoon', 'Brigade Lapis Baja ke-7', .5, { betah: 400 })], ''),
  // Jepang: satuan untuk Hindia berkumpul di Teluk Cam Ranh sebelum berlayar [S untuk pelayarannya: 9 dan 18 Februari; tanggal tiba U]
  datang('res114', '1942-01-23', 'JP', [L('Singgora', 'Divisi ke-18, Resimen ke-114', .75, MLY)], ''), datang('div38', '1942-02-03', 'JP', [L('Teluk Cam Ranh', 'Divisi ke-38, Resimen ke-229', .8, J), L('Teluk Cam Ranh', 'Detasemen Shoji', .7, J)], ''),
  datang('div2', '1942-02-12', 'JP', [L('Teluk Cam Ranh', 'Divisi ke-2, Resimen ke-4', .8, J), L('Teluk Cam Ranh', 'Divisi ke-2, Resimen ke-16', .8, J), L('Teluk Cam Ranh', 'Divisi ke-2, Resimen ke-29', .85, J)], ''),
  // Luzon [S: Morton bab 23]: Detasemen Nagano 26 Februari, Divisi ke-4 sejak 27 Februari sampai 15 Maret, pengganti untuk Brigade ke-65
  datang('nagano', '1942-02-26', 'JP', [L('Lingayen', 'Detasemen Nagano', .9, { ...J, ...LZN })], 'Bala bantuan Jepang turun di Teluk Lingayen'), datang('kawamura', '1942-04-05', 'JP', [L('Lingayen', 'Detasemen Kawamura', .95, J)], ''), datang('div4', '1942-03-10', 'JP', [L('Lingayen', 'Divisi ke-4, Resimen ke-8', .8, { mutu: 1.1, ...LZN }), L('Lingayen', 'Divisi ke-4, Resimen ke-37', .8, { mutu: 1.1, ...LZN }), L('Lingayen', 'Divisi ke-4, Resimen ke-61', .8, { mutu: 1.1, ...LZN })], ''),
  { id: 'thai42', tgl: '1942-01-25', t: 'sekutu', a: 'TH', b: 'JP', npc: true, teks: 'Thailand menyatakan perang kepada Britania Raya dan Amerika Serikat' },
  kabar('langoan', '1942-01-11', 'Dalam sejarah, hari ini pasukan payung Angkatan Laut Jepang turun di Langoan, dekat Manado', [124.83, 1.15]), kabar('abda', '1942-01-15', 'Jenderal Wavell mulai memimpin komando gabungan ABDA. Markasnya segera pindah ke Lembang', [107.62, -6.81]),
  kabar('gorontalo', '1942-01-23', 'Dalam sejarah, hari ini Nani Wartabone dan rakyat Gorontalo menangkap pejabat Belanda dan mengibarkan Merah Putih', [123.06, .54]), kabar('payung', '1942-02-14', 'Dalam sejarah, hari ini pasukan payung Jepang turun di Palembang', [104.7, -2.9]), kabar('balikpapan', '1942-01-24', 'Dalam sejarah, malam ini kapal perusak Amerika menenggelamkan beberapa kapal angkut di lepas Balikpapan', [117.1, -1.4]),
  kabar('darwin', '1942-02-19', 'Pesawat Jepang mengebom Darwin. Malamnya kapal kedua pihak bertempur di Selat Badung', [115.4, -8.7]), kabar('dili', '1942-02-20', 'Dalam sejarah, hari ini pasukan Jepang mendarat di Dili. Pasukan Australia dan Belanda sudah masuk ke sana sejak Desember, walau Portugal netral', [125.57, -8.56]), kabar('lautjawa', '1942-02-27', 'Pertempuran Laut Jawa: armada Laksamana Doorman kalah, Laut Jawa dikuasai Jepang', [112.1, -6.1]),
  kabar('sunda', '1942-03-01', 'Kapal penjelajah Perth dan Houston tenggelam di Selat Sunda', [105.9, -5.8]), kabar('kalijati', '1942-03-08', 'Dalam sejarah, hari ini Hindia Belanda menyerah di Kalijati', [107.67, -6.53]), kabar('bataan', '1942-04-09', 'Dalam sejarah, hari ini pasukan di Bataan menyerah', [120.5, 14.6]),
];

// ------------------------------------------------------------ peran
const T1 = (nama: string, sejarah: string, kota = nama) => ({ nama, kota, sejarah });
const JAWA = [T1('Kalijati', '1942-03-01'), T1('Batavia', '1942-03-05'), T1('Surabaya', '1942-03-08'), T1('Bandung', '1942-03-08')];
const MALAYA = [T1('Muar', '1942-01-16'), T1('Johor Bahru', '1942-01-31'), T1('Singapura', '1942-02-15')];
const LUAR = [T1('Tarakan', '1942-01-12'), T1('Manado', '1942-01-12'), T1('Balikpapan', '1942-01-24'), T1('Kendari', '1942-01-24'), T1('Ambon', '1942-02-03'), T1('Makassar', '1942-02-09'), T1('Banjarmasin', '1942-02-10'), T1('Kupang', '1942-02-23')];
const PERAN: NonNullable<Skenario['peran']> = {
  NL: { teks: 'Tahan pulau demi pulau dan pertahankan Bandung melewati 8 Maret, lalu selamatkan pasukan sebanyak mungkin.', akhir: '1942-04-15', tempat: [T1('Tarakan', '1942-01-12'), T1('Balikpapan', '1942-01-24'), T1('Ambon', '1942-02-03'), T1('Palembang', '1942-02-15'), ...JAWA], nilai: { hari: 2.5, selamat: 60, patokan: .15, ladang: 10 },
    babak: [{ sampai: '1942-02-14', teks: 'Rusak ladang minyak sebelum direbut, dan mundurkan garnisun yang masih punya jalan.' }, { sampai: '1942-03-01', teks: 'Susun Jawa: pantai utara, Leuwiliang, dan jalan ke Bandung.' }, { sampai: '1942-04-15', teks: 'Tahan Bandung, dan jaga jalan ke Cilacap tetap terbuka.' }] },
  'NL:jawa': { teks: 'Pertahankan Jawa melewati 8 Maret, dan berangkatkan satuan lewat Cilacap selagi bisa.', akhir: '1942-04-15', tempat: JAWA, nilai: { hari: 4, selamat: 60, patokan: .4, batas: 8 },
    babak: [{ sampai: '1942-03-01', teks: 'Pilih pantai dan jalan yang dijaga sebelum armada datang.' }, { sampai: '1942-03-04', teks: 'Tahan pantai dan jalan ke Bandung.' }, { sampai: '1942-04-15', teks: 'Ungsikan lewat Cilacap: ketuk satuanmu, lalu tekan Ungsikan.' }] },
  'NL:sumatra': { teks: 'Pertahankan Palembang lebih lama daripada sejarahnya, dan jangan biarkan kilangnya jatuh utuh.', akhir: '1942-04-20', tempat: [T1('Palembang', '1942-02-15'), T1('Padang', '1942-03-17'), T1('Medan', '1942-03-13')], mandiri: true, nilai: { hari: 3, selamat: 40, patokan: 1, ladang: 25 }, lulus: 65, babak: [{ sampai: '1942-02-14', teks: 'Bawa pasukan ke Palembang, dan rusak kilangnya sebelum direbut.' }, { sampai: '1942-04-20', teks: 'Tahan utara, dan pakai jalan ke pedalaman.' }] },
  'NL:timur': { teks: 'Rusak ladang minyak, perlambat pendaratan, dan lewati tanggal sejarah di tiap pulau.', akhir: '1942-03-10', tempat: LUAR, mandiri: true, nilai: { hari: 5, selamat: 20, patokan: .9, ladang: 25 }, lulus: 63, babak: [{ sampai: '1942-01-24', teks: 'Rusak ladang Tarakan dan Balikpapan sebelum direbut.' }, { sampai: '1942-03-10', teks: 'Jaga Makassar, Ambon, dan Kupang selama mungkin.' }] },
  UK: { teks: 'Tahan Singapura melewati 15 Februari dan selamatkan brigade yang masih utuh.', akhir: '1942-03-31', tuntas: true, tempat: MALAYA, nilai: { hari: 3, selamat: 60, patokan: .5, batas: 14 }, lulus: 55, babak: [{ sampai: '1942-01-31', teks: 'Mundur teratur dari garis ke garis: Gemas, Muar, lalu Kluang.' }, { sampai: '1942-03-31', teks: 'Tahan Selat Johor.' }] },
  JP: { teks: 'Kuasai Singapura, Palembang, dan Jawa lebih cepat daripada sejarahnya.', akhir: '1942-05-10', menyerang: true, tempat: [T1('Tarakan', '1942-01-12'), T1('Balikpapan', '1942-01-24'), T1('Singapura', '1942-02-15'), T1('Palembang', '1942-02-15'), T1('Batavia', '1942-03-05'), T1('Bandung', '1942-03-08')], nilai: { hari: 2, selamat: 30, patokan: .85 }, babak: [{ sampai: '1942-02-15', teks: 'Rebut lapangan terbang dan minyak di Kalimantan, dan tekan Singapura.' }, { sampai: '1942-05-10', teks: 'Dari Palembang dan Makassar, mendaratlah di Jawa.' }] },
  'JP:malaya': { teks: 'Rebut Singapura sebelum 15 Februari dengan pasukan yang masih kuat.', akhir: '1942-04-10', menyerang: true, tempat: MALAYA, nilai: { hari: 2, selamat: 30, patokan: .85 }, babak: [{ sampai: '1942-01-31', teks: 'Dorong garis dari Kuala Lumpur ke Selat Johor sebelum lawan sempat menyusun diri.' }, { sampai: '1942-04-10', teks: 'Seberangi Selat Johor dan rebut Singapura.' }] },
  'JP:hindia': { teks: 'Rebut minyak Kalimantan dan Sumatra, lalu Jawa, lebih cepat daripada sejarahnya.', akhir: '1942-04-30', menyerang: true, tempat: [T1('Tarakan', '1942-01-12'), T1('Balikpapan', '1942-01-24'), T1('Palembang', '1942-02-15'), T1('Batavia', '1942-03-05'), T1('Bandung', '1942-03-08')], nilai: { hari: 2, selamat: 30, patokan: .85 }, babak: [{ sampai: '1942-02-15', teks: 'Lompat dari lapangan terbang ke lapangan terbang: Tarakan, Balikpapan, Kendari, Makassar.' }, { sampai: '1942-04-30', teks: 'Mendaratlah di Jawa dari dua arah.' }] },
  'JP:filipina': { teks: 'Paksa Bataan dan Corregidor menyerah lebih cepat daripada sejarahnya.', akhir: '1942-06-10', menyerang: true, tempat: [T1('Garis Orion-Bagac', '1942-04-03', 'Balanga'), T1('Mariveles', '1942-04-09'), T1('Corregidor', '1942-05-06')], nilai: { hari: 1, selamat: 30, patokan: .7 }, babak: [{ sampai: '1942-02-26', teks: 'Kurung Bataan. Pasukan segar baru datang akhir Februari.' }, { sampai: '1942-06-10', teks: 'Tembus Gunung Samat, lalu Corregidor.' }] },
  US: { teks: 'Tahan Bataan melewati 9 April dan Corregidor melewati 6 Mei.', akhir: '1942-05-20', tempat: [T1('Garis Orion-Bagac', '1942-04-03', 'Balanga'), T1('Mariveles', '1942-04-09'), T1('Corregidor', '1942-05-06')], nilai: { hari: 3, selamat: 40, patokan: .2 }, babak: [{ sampai: '1942-01-26', teks: 'Tahan garis Abucay, dan siapkan garis Orion-Bagac di belakangnya.' }, { sampai: '1942-05-20', teks: 'Tahan pasukan segar Jepang di Bataan, lalu Corregidor.' }] },
  'US:selatan': { teks: 'Pertahankan Visayas dan Mindanao melewati April.', akhir: '1942-05-05', tempat: [T1('Cebu', '1942-04-10'), T1('Iloilo', '1942-04-16')], mandiri: true, nilai: { hari: 2, selamat: 40, patokan: .8, batas: 8 }, lulus: 60,
    babak: [{ sampai: '1942-04-10', teks: 'Kumpulkan pasukan yang terpencar di Cebu dan Panay sebelum armada datang.' }, { sampai: '1942-05-05', teks: 'Tahan pendaratan di Cebu dan Iloilo.' }] },
};
PERAN['UK:malaya'] = PERAN.UK; /** seluruh negara ikut memegang Burma dan Kalimantan, yang satuannya hampir tidak punya jalan keluar */ PERAN.UK = { ...PERAN.UK, nilai: { ...PERAN.UK.nilai, patokan: .4 } }; PERAN['US:luzon'] = PERAN.US;

// ------------------------------------------------------------ catatan sejarah
const LATAR = [
  'Pada 8 Desember 1941 Jepang menyerang Malaya, Filipina, dan Pearl Harbor. Embargo minyak pertengahan 1941 menjadikan ladang di Tarakan, Balikpapan, dan Palembang sasaran utama.',
  'Pada 10 Januari garis Persemakmuran di Sungai Slim baru saja pecah dan pasukan Jepang sehari dari Kuala Lumpur. Di Bataan pasukan Filipina dan Amerika bertahan di garis Abucay. Konvoi Jepang mendekati Tarakan dan Manado.',
  'Hindia Belanda adalah pemerintah jajahan. Sebagian besar prajurit KNIL orang Nusantara. Tuntutan pergerakan nasional untuk punya parlemen ditolak pada 1940.',
];
const PENUTUP = [
  'Singapura menyerah 15 Februari 1942 dan sekitar 80.000 orang menjadi tawanan. Palembang direbut hari yang sama, lalu armada gabungan kalah di Laut Jawa 27 Februari. Jepang mendarat di Jawa 1 Maret, dan Hindia Belanda menyerah di Kalijati 8 Maret. Bataan bertahan sampai 9 April, Corregidor sampai 6 Mei.',
  'Di Jawa sekitar 34.000 prajurit Sekutu, ditambah sekitar 40.000 penjaga kota yang kurang terlatih, menghadapi 35.000 sampai 40.000 prajurit Jepang. Jumlah tentara KNIL seluruhnya disebut 65.000 sampai 114.000, tergantung penjaga kota ikut dihitung atau tidak.',
  'Pasukan Jepang membunuh tawanan antara lain di Parit Sulong, Tarakan, Langoan, Laha di Ambon, dan Balikpapan, dan ribuan orang tewas dalam perjalanan paksa dari Bataan. Di Singapura warga Tionghoa dibunuh besar-besaran; perkiraan jumlahnya dari 5.000 sampai puluhan ribu.',
  'Pendudukan berlangsung sampai 1945. Kerja paksa romusha dan kelaparan menewaskan sangat banyak orang; jumlahnya masih diperdebatkan. Pada 17 Agustus 1945 Indonesia menyatakan kemerdekaannya.',
];
const SUMBER = 'Laporan A.E. Percival di London Gazette 1948. L. Morton, The Fall of the Philippines. J. Klemen, Forgotten Campaign: The Dutch East Indies. L. Niehorster, World War II Armed Forces. P.C. Boer dan penulis lain di kvbk.nl. Artikel Wikipedia tentang Muar, Palembang, Ambon, Jawa, dan Bataan. Ukuran satuan sebagian perkiraan.';

const SKENARIO_ASTENG: Skenario[] = [{
  id: 'nusantara42', teater: 'asteng', judul: 'Nusantara 1942', sub: 'Januari 1942. Jepang menuju minyak Kalimantan, Singapura, dan Jawa.', tahun: 1942, mulai: '1942-01-10',
  blok: { poros: ['JP', 'TH', 'IC'], sekutu: ['UK', 'US', 'NL'], komintern: [] }, perang: [['JP', 'UK'], ['JP', 'US'], ['JP', 'NL']], ibu: { JP: 'Saigon', IC: 'Hue' }, letak: LETAK, pasukan: jumlah(LETAK), main: ['NL', 'UK', 'JP', 'US'], peran: PERAN,
  pembuka: { judul: '10 Januari 1942', teks: 'Garis di Sungai Slim sudah pecah, dan konvoi Jepang mendekati Tarakan. Perangnya menyebar di banyak pulau, dan semuanya menunggu perintahmu.' },
  ajar: {
    'NL:jawa': { garis: [[106.0, -5.95], [106.6, -6.05], [107.2, -6.0]], teks: 'di pantai utara Jawa yang harus dijaga' }, NL: { garis: [[106.0, -5.95], [106.6, -6.05], [107.2, -6.0]], teks: 'di pantai utara Jawa yang harus dijaga' },
    'NL:timur': { tunjuk: [117.6, 3.3], teks: 'Ketuk ladang minyak Tarakan, lalu suruh dirusak. Armada lawan tiba besok.' }, 'NL:sumatra': { tunjuk: [104.75, -2.98], teks: 'Ketuk kilang Palembang untuk merusaknya sebelum direbut, atau tarik pasukan ke sini untuk menjaganya.' },
    UK: { garis: [[102.55, 2.05], [102.65, 2.45], [102.95, 2.7]], teks: 'dari Muar ke Gemas' }, 'UK:malaya': { garis: [[102.55, 2.05], [102.65, 2.45], [102.95, 2.7]], teks: 'dari Muar ke Gemas' },
    US: { garis: [[120.32, 14.78], [120.45, 14.78], [120.53, 14.75]], teks: 'di Abucay, Bataan' }, 'US:luzon': { garis: [[120.32, 14.78], [120.45, 14.78], [120.53, 14.75]], teks: 'di Abucay, Bataan' }, 'US:selatan': { tunjuk: [123.6, 10.4], teks: 'Tarik satuan dari pulau lain ke Cebu atau Iloilo. Masih ada tiga bulan sebelum armada lawan datang.' },
    JP: { dari: 'Slim River', ke: 'Kuala Lumpur' }, 'JP:malaya': { dari: 'Slim River', ke: 'Kuala Lumpur' }, 'JP:filipina': { dari: 'Dinalupihan', ke: 'Balanga' }, 'JP:hindia': { tunjuk: [119.5, 4.6], teks: 'Ketuk panah putus-putus ke Tarakan, lalu Jalankan. Armadanya baru berangkat bila kamu perintahkan.' },
  },
  catatan: { latar: LATAR, penutup: PENUTUP, sumber: SUMBER },
}];

// ------------------------------------------------------------ aturan
const lap = (kota: string, besar = 1, nama = kota) => ({ nama, kota, besar });
/** lapangan yang disebut di tools/peta/asteng/zaman/1942/lapangan.tsv; yang tidak pasti (yakin 0) tidak dipakai. Lapangan sekota digabung. */
const LAPANGAN = [
  lap('Batavia', 1.6, 'Kemayoran'), lap('Buitenzorg', 1, 'Semplak'), lap('Kalijati', 1.6), lap('Bandung', 1.5, 'Andir'), lap('Semarang'), lap('Yogyakarta', 1, 'Maguwo'), lap('Madiun', 1, 'Maospati'), lap('Surabaya', 1.6, 'Perak dan Morokrembangan'), lap('Malang', 1.5, 'Singosari'), lap('Banyuwangi', .6), lap('Denpasar', 1, 'Tuban'), lap('Kupang', 1.4, 'Penfui'), lap('Kutaraja', .6, 'Lhoknga'), lap('Medan'), lap('Padang', .6), lap('Pekanbaru', 1), lap('Palembang', 1.6), lap('Pangkalpinang', .5),
  lap('Sanggau Ledo', 1.2, 'Singkawang II'), lap('Banjarmasin', 1, 'Ulin'), lap('Balikpapan', 1, 'Sepinggan'), lap('Tarakan'), lap('Maros', 1, 'Mandai'), lap('Kendari', 1.6, 'Kendari II'), lap('Manado', 1, 'Mapanget'), lap('Laha', 1.5), lap('Namlea', .5), lap('Singapura', 2.2, 'Singapura'), lap('Kluang'), lap('Kuala Lumpur'), lap('Ipoh'), lap('Butterworth'), lap('Alor Setar'), lap('Kota Bharu'), lap('Kuantan'), lap('Kuching'), lap('Miri', .5), lap('Rangoon', 1.5, 'Mingaladon'), lap('Moulmein', .8), lap('Bangkok', 1.5, 'Don Mueang'), lap('Singgora'), lap('Patani', .8),
  lap('Saigon', 1.6), lap('Soc Trang'), lap('Nha Trang', .8), lap('Manila', 1.5, 'Nichols'), lap('Clark Field', 1.5), lap('Mariveles', .4), lap('Legazpi', .6), lap('Del Monte', 1.2), lap('Cebu', .5), lap('Davao', 1.2), lap('Zamboanga', .6), lap('Jolo', .8),
];
const KHUSUS: Khusus = {
  proyeksi: proyeksiAsteng, semangat: .14, jangkau: 130, tekan: .6, milisi: { JP: 1.2, UK: .45, US: .5, NL: .3, TH: .5, IC: .6, PT: .3 }, sapu: ['UK', 'US', 'NL'], penampung: { TH: 'JP', IC: 'JP' }, kiriman: ['JP', 'UK'],
  ibu: { NL: ['Batavia', 'Bandung'], US: ['Corregidor'], UK: ['Singapura', 'Rangoon'] }, batasBawah: { UK: .02, US: .02, NL: .05, JP: .01, TH: .01, IC: .01, PT: .01 }, batasKorps: { JP: 0, UK: 0, US: 0, NL: 0, TH: 0, IC: 0, PT: 0 }, perawatan: { JP: 0, UK: 0, US: 0, NL: 0, TH: 0, IC: 0, PT: 0 },
  armada: { JP: [['1942-01-01', 9]], UK: [['1942-01-01', .9], ['1942-02-15', .4]], US: [['1942-01-01', .5], ['1942-03-01', .2]], NL: [['1942-01-01', .8], ['1942-02-28', .12]], TH: [['1942-01-01', .1]], IC: [['1942-01-01', .1]], PT: [['1942-01-01', 0]] },
  logistik: { rel: .15, sungai: .21, jalan: 1.1, lain: 2.4, lumbung: { p: 20, g: 10 }, pelabuhan: { p: 3, kuasa: 7, rebut: 16, blokade: 22, sungai: ['Palembang', 'Pontianak', 'Banjarmasin', 'Bangkok', 'Rangoon', 'Saigon', 'Jambi'] },
    kapal: [['Musi', [[105.05, -2.2], [104.92, -2.55], [104.75, -2.98]]], ['Batanghari', [[104.0, -1.05], [103.6, -1.6]]], ['Kapuas', [[109.2, 0], [110.1, -.1], [111.5, .1]]], ['Barito', [[114.5, -3.4], [114.75, -2.5], [114.9, -1]]], ['Mahakam', [[117.4, -.6], [117.15, -.5], [116.6, -.4]]], ['Mekong', [[106.7, 9.9], [105.9, 10.4], [105.1, 10.9], [104.95, 11.55], [105.5, 12], [106, 12.5]]], ['Chao Phraya', [[100.58, 13.55], [100.5, 13.75], [100.55, 14.35], [100.15, 15.7]]]] },
  /** musim hujan setempat ada di lapisan `muson` peta; kotak ini hanya cadangan */
  cuaca: { medan: [], hujan: [{ nama: 'Malaya timur', kotak: [101.6, 2, 104.5, 7.5], bulan: [11, 12, 1, 2], kuat: .6 }, { nama: 'Jawa dan Nusa Tenggara', kotak: [105, -11, 127, -5.5], bulan: [11, 12, 1, 2, 3], kuat: .45 }], dingin: [80, 90], sawah: { batas: 8, utara: [5, 6, 7, 8, 9], selatan: [12, 1, 2, 3, 4] }, lajuHujan: .6, lajuDingin: 1, lajuSawah: .7, lajuRimba: .85, tank: .45 },
  pasif: { nusantara42: ['IC', 'TH'] }, rencana: RENCANA, peristiwa: PERISTIWA,
  /** pihak yang bertahan jarang keluar dari garisnya; serangan balik Belanda di Subang dan Kalijati memang terjadi */
  minat: [{ a: 'US', b: 'JP', dari: '1942-01-01', kali: .1 }, { a: 'UK', b: 'JP', dari: '1942-01-01', kali: .25 }, { a: 'UK', b: 'TH', dari: '1942-01-01', kali: .05 }, { a: 'NL', b: 'JP', dari: '1942-01-01', kali: .5 }, { a: 'TH', b: 'UK', dari: '1942-01-01', kali: .1 }],
  pulau: {
    udara: { lapangan: LAPANGAN, jangkau: 1100, siap: 4, darat: .2, laut: 1.5, pantai: .35, kekuatan: { JP: [['1942-01-01', 6]], UK: [['1942-01-01', 1.4], ['1942-01-20', 1.8], ['1942-02-08', .8], ['1942-02-16', .3]], NL: [['1942-01-01', 1.3], ['1942-02-20', .8], ['1942-03-04', .2]], US: [['1942-01-01', .25]] } },
    // Armada gabungan menjaga Laut Jawa sampai 27 Februari; sesudahnya kapal induk dan penjelajah Jepang menunggu di selatan Jawa [S]
    patroli: [{ nat: 'NL', di: [111.5, -5.6], r: 1000, kuat: 7, sejak: '1942-01-01', sampai: '1942-02-27' }, { nat: 'JP', di: [109.5, -10], r: 900, kuat: 12, sejak: '1942-02-28', sampai: '1942-04-30' }],
    ungsi: { pelabuhan: [{ kota: 'Cilacap', pihak: 'NL', keluar: [109, -11.2], ke: 'Australia', jeda: 3, sejak: '1942-02-27' }, { kota: 'Cilacap', pihak: 'UK', keluar: [109, -11.2], ke: 'Australia', jeda: 3, sejak: '1942-02-27' }, { kota: 'Padang', pihak: 'NL', keluar: [96, -3], ke: 'Kolombo', jeda: 3, sejak: '1942-02-20' }, { kota: 'Padang', pihak: 'UK', keluar: [96, -3], ke: 'Kolombo', jeda: 3, sejak: '1942-02-20' }, { kota: 'Singapura', pihak: 'UK', keluar: [105.5, -8.5], ke: 'Jawa', jeda: 4, sejak: '1942-02-01' }, { kota: 'Kupang', pihak: 'NL', keluar: [125.2, -11.2], ke: 'Darwin', jeda: 3, sejak: '1942-01-25' }, { kota: 'Kupang', pihak: 'UK', keluar: [125.2, -11.2], ke: 'Darwin', jeda: 3, sejak: '1942-01-25' }] },
    ladang: [{ nama: 'Ladang Tarakan', kota: 'Tarakan', pihak: 'NL', lama: 1 }, { nama: 'Kilang Balikpapan', kota: 'Balikpapan', pihak: 'NL' }, { nama: 'Ladang Sangasanga', kota: 'Sangasanga', pihak: 'NL' }, { nama: 'Kilang Palembang', kota: 'Palembang', pihak: 'NL' }, { nama: 'Ladang Jambi', kota: 'Jambi', pihak: 'NL' }, { nama: 'Kilang Pangkalan Brandan', kota: 'Pangkalan Brandan', pihak: 'NL' }, { nama: 'Ladang Cepu', kota: 'Cepu', pihak: 'NL' }],
    darat: { korban: 1, gagal: 2.6, pulang: true },
    // Semua pasukan Persemakmuran sudah menyeberang ke pulau Singapura pada 31 Januari, dan yang ada di sana menyerah bersama 15 Februari [S: laporan Percival]
    mundur: [{ nat: 'UK', sejak: '1942-01-27', wilayah: kotak(99.2, 7, 104.7, 1.12), ke: 'Singapura', serah: 2 }],
    garnisun: { maks: 24000, hari: 3, sebar: .4 }, kepung: { hari: 2, naik: 5, luas: 2000, kota: { Corregidor: 105, Balanga: 75, Mariveles: 75, Moron: 75, Manila: 90 } }, pijakan: 6, sapuPemain: true,
  },
};

export const TEATER_ASTENG: Teater = {
  id: 'asteng', nama: 'Asia Tenggara', folder: 'asteng/', negara: NEGARA_ASTENG, skenario: SKENARIO_ASTENG, iklim: 'asia',
  ekonomi: { JP: .7, UK: .2, US: .25, NL: .11, IC: .18, TH: .35, PT: .1 }, armada: { JP: 9, UK: .9, US: .5, NL: .8, IC: .1, TH: .1, PT: 0 }, besar: ['JP', 'UK', 'US'], /** Hindia Belanda menyerah begitu Batavia dan Bandung hilang, Filipina begitu Corregidor hilang: seperti sejarahnya */ kapitulasi: { UK: .02, US: 1.5, NL: 1.5, JP: .01, TH: .5, IC: .5, PT: .5 },
  agresif: { JP: 1.15, UK: .8, US: .7, NL: .7, TH: .3, IC: .3 }, operasi: { JP: 4 }, pendarat: {}, selera: {}, ringan: {}, gentarDingin: [], pengalaman: { JP: .35 }, penerus: [], tahunAsli: 1941, lebur: {}, rumpun: [['IC', 'TH']],
  skala: { m: 500, jam: 24, orang: .1, tank: .5, satuan: 'brigade', lapis: 'kelompok tank', bawah: 'batalion', tanda: 'X', jalan: 1.7, kapal: 3.5, kereta: 2, maju: 11, tempo: .11, jangkau: .65, belakang: .65, kepung: 50000, pantai: 6 },
  komando: {
    NL: [
      { id: 'jawa', nama: 'Jawa', pembuka: 'Pertempuran masih di Malaya dan Kalimantan. Armada diperkirakan sampai di Jawa awal Maret, jadi ada waktu untuk memilih garis.', teks: 'Empat resimen, satuan setempat, dan jalan ke Cilacap. Pendaratan datang awal Maret.', wilayah: [kotak(104.95, -5.65, 115.9, -9.2)] }, { id: 'timur', nama: 'Kalimantan dan Timur Besar', pembuka: 'Konvoi Jepang mendekati Tarakan dan Manado. Besok mereka mendarat.', teks: 'Garnisun kecil di Tarakan, Balikpapan, Manado, Ambon, dan Kupang. Pertempuran mulai besok.', wilayah: [[[108.6, 4.6], [131.5, 4.6], [131.5, -11.5], [116, -11.5], [116, -5.5], [108.6, -4.5]]], bingkai: [[115.5, 4.2], [126, -5]] },
      { id: 'sumatra', nama: 'Sumatra', pembuka: 'Belum ada lawan di Sumatra. Kilang Palembang adalah sasaran berikutnya sesudah Malaya.', teks: 'Kilang Palembang, Padang, dan Medan. Bagian yang paling singkat.', wilayah: [[[94.5, 6.5], [99.5, 4.2], [103.6, 1.1], [108.4, -1], [108.4, -4], [104.9, -5.6], [104, -7], [94.5, -1]]] },
    ],
    UK: [{ id: 'malaya', nama: 'Malaya dan Singapura', pembuka: 'Garis di Sungai Slim sudah pecah. Dalam sejarah, Kuala Lumpur jatuh esok harinya. Johor adalah garis berikutnya.', teks: 'Brigade India, Australia, dan Britania mundur ke Johor. Bala bantuan masih datang lewat laut.', wilayah: [kotak(99.2, 7, 104.7, 1.12)], bingkai: [[101, 4.2], [104.5, 1.1]] }],
    US: [{ id: 'luzon', nama: 'Bataan dan Corregidor', pembuka: 'Seluruh pasukan sudah mundur ke Bataan. Serangan di garis Abucay baru dimulai.', teks: 'Garis pendek, perbekalan terbatas, dan tidak ada bala bantuan.', wilayah: [kotak(119.5, 19, 122.6, 13.3)], bingkai: [[120.2, 14.95], [120.75, 14.35]] }, { id: 'selatan', nama: 'Visayas dan Mindanao', pembuka: 'Lawan baru ada di Davao dan Jolo. Pasukanmu terpencar di banyak pulau.', teks: 'Pulau-pulau yang terpencar, dengan tiga bulan untuk bersiap.', wilayah: [kotak(116.8, 12.7, 127, 4.7)] }],
    JP: [{ id: 'malaya', nama: 'Tentara ke-25, Malaya', pembuka: 'Garis lawan di Sungai Slim sudah pecah. Dalam sejarah, Kuala Lumpur jatuh esok harinya.', teks: 'Dari Sungai Slim ke Singapura. Garisnya sudah bergerak.', wilayah: [kotak(99.2, 7.5, 104.7, 1.12)], bingkai: [[100.5, 4.8], [104.5, 1.1]] }, { id: 'hindia', nama: 'Tentara ke-16, Hindia Belanda', pembuka: 'Konvoi untuk Tarakan sudah berkumpul di Jolo, dan untuk Manado di Davao. Mereka menunggu perintahmu.', teks: 'Lompatan dari pulau ke pulau, lalu Jawa.', wilayah: [[[108.6, 4.6], [131.5, 4.6], [131.5, -11.5], [104.5, -9.5], [103, -4.5], [103, -1], [106.5, .8], [108.6, 1.5]]], bingkai: [[115.5, 6.5], [126, -5]] }, { id: 'filipina', nama: 'Tentara ke-14, Filipina', pembuka: 'Lawan mundur ke Bataan. Garis pertamanya di Abucay belum teruji.', teks: 'Bataan dan Corregidor.', wilayah: [kotak(116.8, 19, 127, 4.7)], bingkai: [[120, 15.4], [121.4, 14.1]] }],
  },
  front: { gabung: 320, ancam: 260, kota: 20, daerah: [
    { nama: 'Singapura', wilayah: kotak(103.55, 1.5, 104.1, 1.15) }, { nama: 'Johor', wilayah: kotak(102.4, 2.75, 104.4, 1.3) }, { nama: 'Malaya', wilayah: kotak(99.5, 7, 104.4, 1.3) }, { nama: 'Bataan', wilayah: kotak(120.1, 15, 120.75, 14.35) }, { nama: 'Burma selatan', wilayah: kotak(94, 18, 99, 11) },
    { nama: 'Jawa Barat', wilayah: kotak(105, -5.7, 108.6, -8) }, { nama: 'Jawa Tengah', wilayah: kotak(108.6, -5.9, 111.4, -8.4) }, { nama: 'Jawa Timur', wilayah: kotak(111.4, -6, 114.6, -8.9) }, { nama: 'Bali', wilayah: kotak(114.6, -8, 115.8, -9) }, { nama: 'Sumatra Selatan', wilayah: kotak(102.5, -1.7, 106.2, -6) }, { nama: 'Sumatra Utara', wilayah: kotak(95, 6, 100.5, 1.2) }, { nama: 'Mindanao', wilayah: kotak(121.8, 9.9, 126.8, 5.4) },
  ] },
  khusus: KHUSUS,
};

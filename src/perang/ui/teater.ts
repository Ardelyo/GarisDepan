/** Tulisan dan pembingkaian tiap teater untuk antarmuka: kalimat tentang perangnya, saran tiap negara, tempat kamera, dan letak di bola dunia. */
import type { Fokus } from '../render/bola';
import { NEGARA, T, idN, type IdTeater, type LL, type Skenario } from '../sim/negara';

export const FOKUS: Record<IdTeater, Fokus> = { eropa: { lat: .88, lon: .26, r: .40, kam: .86 }, asia: { lat: .40, lon: 1.94, r: .62, kam: .42 }, surabaya: { lat: -.127, lon: 1.967, r: .16, kam: .1 }, asteng: { lat: .04, lon: 1.96, r: .34, kam: .2 } };

/** Satu kalimat jujur: siapa memulai, dan untuk apa. */
export const TENTANG: Record<string, string> = {
  timur41: 'Jerman dan sekutunya menyerbu Uni Soviet demi tanah dan sumber daya.',
  eropa39: 'Jerman menyerbu Polandia, lalu Britania dan Prancis menyatakan perang.',
  tiongkok37: 'Jepang menyerbu Tiongkok, yang mundur ke pedalaman tanpa menyerah.',
  pasifik41: 'Jepang merebut jajahan Barat di selatan demi minyak, karet, dan timah.',
  sby45: 'Inggris-India menyerbu Surabaya setelah ultimatumnya ditolak Republik.',
  sby45b: 'Lima hari kemudian, garisnya sudah tiba di tengah kota.',
  nusantara42: 'Jepang menyerbu jajahan Barat di Nusantara demi minyak dan karet.',
};

const EROPA: Record<string, string> = {
  SU: 'Tahan pukulan pertama, tukar ruang dengan waktu, lalu balas. Cadangan orangmu paling besar.', DE: 'Pasukan terbaik di peta, tetapi lawannya di segala arah. Tembus dan kepung sebelum musim dingin.', UK: 'Aman di balik laut dan armada terkuat. Pilih sendiri di pantai mana perang dibuka.', FI: 'Negara kecil dengan prajurit tangguh. Hutan dan danau adalah sekutumu.', RO: 'Sisi selatan front bergantung padamu. Odessa hanya sejauh satu serangan.', IT: 'Pegang Laut Tengah, dan jangan biarkan Libya terputus.', FR: 'Garis perbatasan rapat dan tentara besar. Serang sekarang atau tunggu mereka datang.', PL: 'Dikepung dari tiga sisi dan kalah jumlah. Perang ini nyaris mustahil dimenangkan: bertahanlah selama mungkin.', TR: 'Netral dan menguasai selat. Kamu yang menentukan kapan masuk perang.', ES: 'Netral, jauh dari front, dan bebas memilih lawan.',
};
const KISAH: Record<string, Record<string, string>> = {
  sby45: { ID: 'Kota ini tidak bisa dipegang selamanya. Tahan garis demi garis, balas pada malam hari, dan bawa pasukan keluar selagi jalan ke selatan terbuka.' },
  sby45b: { ID: 'Viaduk sudah lepas. Pertahankan Tunjungan dan Darmo selama mungkin, lalu bawa pasukan keluar lewat Wonokromo.' },
  nusantara42: {
    NL: 'Garnisun kecil di banyak pulau dan empat resimen di Jawa. Lewati tanggal sejarahnya, dan selamatkan pasukan lewat Cilacap.', UK: 'Mundur teratur dari Kuala Lumpur ke Johor sambil menunggu konvoi ke Singapura.', JP: 'Pasukan terlatih yang berpindah dari pelabuhan ke pelabuhan. Yang dinilai adalah cepatnya.', US: 'Garis pendek di Bataan, perbekalan terbatas, dan tidak ada bala bantuan.',
    TH: 'Baru saja bersekutu dengan Jepang. Perang terdekatmu ada di perbatasan Burma.', IC: 'Pemerintah Vichy dibiarkan berdiri, tetapi pangkalannya dipakai Jepang.', PT: 'Timor Portugis, netral, dengan pasukan yang sangat kecil.',
  },
  timur41: EROPA, eropa39: EROPA,
  tiongkok37: {
    CN: 'Tentara besar dengan sedikit meriam. Tukar ruang dengan waktu, dan jaga jalan ke pedalaman.', JP: 'Tentara paling modern di sini, tetapi negeri ini terlalu luas untuk diduduki. Rel dan pelabuhan menentukan.', CP: 'Basis kecil di tanah los sekitar Yan’an. Perbukitan melindungimu, dan gerilya mengganggu rel lawan.', GX: 'Tentara daerah yang terlatih, jauh dari garis pertama. Kirim ke tempat yang paling genting.',
    SU: 'Berjaga di sepanjang Amur dan belum berperang. Kamu yang menentukan kapan bergerak ke Manchuria.', TH: 'Satu-satunya negeri merdeka di antara jajahan Britania dan Prancis. Jaga tetap begitu.', SX: 'Pegunungan di sekitar Taiyuan adalah bentengmu. Jalur masuknya hanya beberapa celah.', SC: 'Daerah pedalaman yang luas dan kelak menjadi sandaran perang. Pasukannya kurang senjata.', YN: 'Dataran tinggi di selatan, ujung rel dari Hanoi. Pasukannya kecil tetapi baik.', MA: 'Pasukan padang rumput di barat laut. Jarak adalah pertahananmu.',
    UK: 'Garnisun tipis dari India sampai Hong Kong. Belum berperang.', US: 'Filipina sedang menuju kemerdekaan dengan tentara yang baru dibentuk. Belum berperang.', NL: 'Garnisun kecil untuk ribuan pulau. Belum berperang.', IC: 'Jajahan Prancis di antara Tiongkok dan Siam, dengan pasukan terbatas. Belum berperang.', MZ: 'Pemerintahan bentukan Jepang di Manchuria. Pasukannya menjaga rel dan perbatasan.', MJ: 'Pemerintahan bentukan Jepang di padang rumput Mongolia Dalam.', MN: 'Padang luas dengan pasukan berkuda, bersandar pada Uni Soviet.',
  },
  pasifik41: {
    NL: 'Garnisun kecil tersebar di ribuan pulau. Jaga Jawa dan kilang Palembang selama mungkin.', JP: 'Serbuan ke segala arah dengan sedikit divisi pilihan. Waktu berpihak pada lawan.', UK: 'Pasukan setengah terlatih dari India sampai Malaya. Bahaya bagi Singapura datang dari darat.', US: 'Filipina harus bertahan sendirian di seberang samudra. Luzon adalah kuncinya.', CN: 'Empat tahun berperang sendirian, kini bersekutu. Jaga Chungking dan Jalan Burma.', TH: 'Terjepit di antara Jepang dan jajahan Britania. Jepang akan meminta jalan, dan kamu yang menjawab.', SU: 'Perang besarmu ada di barat. Di sini kamu berjaga, dan menentukan sendiri waktunya.',
    CP: 'Pangkalan yang terpencar di belakang garis Jepang. Bertahan, dan ganggu relnya.', SX: 'Sisa tentara Shansi di tepi Sungai Kuning.', YN: 'Penjaga pintu belakang Tiongkok: Jalan Burma lewat di sini.', MA: 'Pasukan padang rumput di barat laut, jauh dari garis depan.', MZ: 'Pemerintahan bentukan Jepang di Manchuria, berhadapan dengan Uni Soviet di Amur.', NJ: 'Pemerintahan bentukan Jepang di Nanking. Nasibnya mengikuti Jepang.', IC: 'Pemerintah Vichy dibiarkan berdiri, tetapi pangkalannya dipakai Jepang.', MN: 'Padang luas dengan pasukan berkuda, bersandar pada Uni Soviet.',
  },

};
export const kisah = (sk: string, kode: string): string | undefined => KISAH[sk]?.[kode];

/** Bingkai saat memilih negara: pusat (bujur, lintang) dan lebar yang harus terlihat, km. Untuk negeri yang ibu kotanya jauh dari pasukannya atau yang terpencar di banyak pulau. */
const BINGKAI: Record<string, Record<string, [number, number, number]>> = {
  tiongkok37: { JP: [128.5, 37.5, 2700], CN: [115.5, 33, 2100], CP: [109.5, 36.5, 1100], GX: [109, 24, 1200], SU: [131.5, 47, 2000], TH: [101, 14.5, 1500], UK: [90, 22, 3000], US: [122, 13, 1700], NL: [112, -4, 3000], IC: [106, 16.5, 1700], MZ: [125.5, 45, 1700], MJ: [115, 42.5, 1100], MN: [105, 47, 1900], SC: [103.5, 30, 1400], XJ: [87, 42, 2000], TB: [90, 31, 1800], MA: [101.5, 37, 1400] },
  pasifik41: { JP: [116, 22, 3300], CN: [110, 30, 2000], CP: [113, 37, 1300], SU: [131.5, 47, 2000], TH: [101, 14.5, 1500], UK: [98.5, 13, 2900], US: [122, 13, 1700], NL: [110, -4.5, 2700], IC: [106, 16.5, 1700], MZ: [125.5, 45, 1700], MN: [108, 47, 1900], NJ: [119, 32, 1100], XJ: [87, 42, 2000], TB: [90, 31, 1800], MA: [101.5, 37, 1400] },
  nusantara42: { NL: [110.5, -4.5, 5200], UK: [102.4, 3.6, 2300], US: [121.6, 13, 2300], JP: [108, 8, 5000], TH: [101, 14.5, 2300], IC: [106, 15.5, 2600], PT: [125.7, -8.8, 900] },
};
export const bingkaiNegara = (sk: string, kode: string): [number, number, number] | undefined => BINGKAI[sk]?.[kode];
/** Tempat kamera dibuka saat perang baru dimulai, bila pertempuran pertamanya bukan di tempat pasukan paling rapat. */
const BUKA: Record<string, Record<string, LL>> = { tiongkok37: { JP: [117, 39.2], CN: [116.4, 38.6] }, pasifik41: { JP: [101.8, 6.6], UK: [102.2, 4.6], US: [121, 15.2], NL: [108.4, -6.6], TH: [100.6, 12.6] }, nusantara42: { JP: [101.6, 3.6], UK: [102.4, 2.7], US: [120.5, 14.7], NL: [108.2, -6.8], TH: [98.8, 16.4] } };
export const bukaDi = (sk: string, kode: string): LL | undefined => BUKA[sk]?.[kode];

/** Negara yang belum berperang pada layar pilih, tetapi diserang begitu perang dimulai. Kosong bila tidak. */
export function diserangAwal(k: Skenario, kode: string): string {
  const t0 = Date.parse(k.mulai), q = T.khusus?.peristiwa?.find(e => e.t === 'perang' && e.b === kode && Math.abs(Date.parse(e.tgl) - t0) < 3 * 864e5); return q ? `${NEGARA[idN(q.a)].nama} menyerang begitu perang dimulai.` : '';
}

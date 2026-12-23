/** Identitas negara dan aturan tiap teater (peta). Indeks negara mengikuti daftar negara di peta/<teater>/dunia.json. */
import { TEATER_ASIA } from './teater-asia';
import { TEATER_ASTENG } from './teater-asteng';
import { TEATER_SURABAYA } from './teater-surabaya';
import type { AturanFront } from './front';
import type { DataKomando } from './komando';
import type { AturanLaga } from './laga';
import type { AturanPulau } from './pulau';
import type { Skala } from './skala';
export type Bentuk = 'belah' | 'bulat' | 'kotak';
export type Blok = 'poros' | 'sekutu' | 'komintern' | '';
export interface NegaraMeta {
  kode: string; nama: string; sifat: string; ibu: string;
  /** warna isi wilayah per tema: operasi (gelap), atlas (terang), satelit. Tiap pasangan yang berperang di kedua skenario berjarak dE2000 >= 12 setelah diwarnai shader. */
  w: [string, string, string];
  /** warna panah & aksen */
  aksen: string;
  mutu: number;
  /** nama pemerintah dan pasukannya di teater ini bila bukan negaranya sendiri: pemerintah jajahan atau persemakmuran */ pemerintah?: string; tentara?: string;
}
const N = (kode: string, nama: string, sifat: string, ibu: string, w: [string, string, string], aksen: string, mutu = .8): NegaraMeta => ({ kode, nama, sifat, ibu, w, aksen, mutu });

const NEGARA_EROPA: NegaraMeta[] = [
  N('--', 'Tak bertuan', '', '', ['#3a4547', '#d8d8cc', '#8b9198'], '#9aa5a8', .5),
  N('DE', 'Jerman', 'Jerman', 'Berlin', ['#2a3136', '#777a68', '#5b6b65'], '#d6dde0', 1.12),
  N('SU', 'Uni Soviet', 'Soviet', 'Moskwa', ['#552a2f', '#b98268', '#b0525c'], '#e0455c', .82),
  N('UK', 'Britania Raya', 'Britania', 'London', ['#1c4a2b', '#6f96cb', '#5966b4'], '#4fc76a', 1),
  N('FR', 'Prancis', 'Prancis', 'Paris', ['#2d3f68', '#8f9ae2', '#4c8dc4'], '#7fa8f2', .78),
  N('IT', 'Italia', 'Italia', 'Roma', ['#4d4b20', '#a59a5c', '#8d7a3a'], '#c9bd55', .66),
  N('PL', 'Polandia', 'Polandia', 'Warsawa', ['#5b3b4c', '#d59aa4', '#b272a9'], '#e88fae', .72),
  N('ES', 'Spanyol', 'Spanyol', 'Madrid', ['#5a4a2c', '#ddc98d', '#a8935a'], '#e3b95a', .66),
  N('PT', 'Portugal', 'Portugal', 'Lisboa', ['#48582f', '#b3c79a', '#6f9d84'], '#b2d07c', .62),
  N('IE', 'Irlandia', 'Irlandia', 'Dublin', ['#5e7549', '#bcd4a6', '#7ba06c'], '#9bd47e', .6),
  N('IS', 'Islandia', 'Islandia', '', ['#545149', '#e2dacb', '#92a3ad'], '#cfcabb', .5),
  N('NO', 'Norwegia', 'Norwegia', 'Oslo', ['#4b3f50', '#d3bb90', '#7a91b0'], '#cbb0dc', .72),
  N('SE', 'Swedia', 'Swedia', 'Stockholm', ['#59543f', '#efe8d2', '#8f9fb8'], '#e2d8a8', .78),
  N('FI', 'Finlandia', 'Finlandia', 'Helsinki', ['#4f5473', '#aeb294', '#6fa0bd'], '#a9baf0', 1.02),
  N('DK', 'Denmark', 'Denmark', 'Kopenhagen', ['#5a4247', '#ddb9b4', '#b0807f'], '#e8a4a0', .6),
  N('NL', 'Belanda', 'Belanda', 'Amsterdam', ['#62462c', '#e6b98a', '#c08a50'], '#f0a350', .66),
  N('BE', 'Belgia', 'Belgia', 'Brussel', ['#575131', '#e0d29a', '#b3a55c'], '#e6d468', .68),
  N('CH', 'Swiss', 'Swiss', 'Bern', ['#584742', '#ecd2c4', '#b39c98'], '#e0c0b8', .86),
  N('SK', 'Slowakia', 'Slowakia', '', ['#5d5477', '#a89db6', '#8e8da6'], '#9aa6e4', .6),
  N('HU', 'Hungaria', 'Hungaria', 'Budapest', ['#505431', '#a5ad8c', '#73906c'], '#b4cc7c', .66),
  N('RO', 'Rumania', 'Rumania', 'Bukares', ['#625530', '#c4ab66', '#97894e'], '#d6c36c', .62),
  N('YU', 'Yugoslavia', 'Yugoslavia', 'Beograd', ['#4a4063', '#b7a0c6', '#8177b4'], '#aba0ec', .64),
  N('BG', 'Bulgaria', 'Bulgaria', 'Sofia', ['#565a48', '#a6b98a', '#649c80'], '#b9d08e', .64),
  N('GR', 'Yunani', 'Yunani', 'Athena', ['#3d4f7c', '#86a9dd', '#4f9fbd'], '#7fb2f5', .74),
  N('TR', 'Turki', 'Turki', 'Ankara', ['#66412c', '#e2aa80', '#b5745c'], '#eb9574', .76),
  N('EE', 'Estonia', 'Estonia', 'Tallinn', ['#575069', '#d8c493', '#7ba3b8'], '#c3b2ee', .62),
  N('LV', 'Latvia', 'Latvia', 'Riga', ['#604754', '#d3a9b4', '#977692'], '#dc8ca6', .62),
  N('LT', 'Lituania', 'Lituania', 'Vilnius', ['#54562f', '#d3d49c', '#a0a355'], '#d8dc6e', .62),
  N('IQ', 'Irak', 'Irak', 'Bagdad', ['#47473d', '#d2ba7c', '#a09064'], '#d8c184', .5),
  N('IR', 'Iran', 'Iran', 'Teheran', ['#604a50', '#d3a6a6', '#a88468'], '#dfab80', .52),
  N('SA', 'Arab Saudi', 'Saudi', '', ['#6d6748', '#eee6c6', '#a7a176'], '#d6ce98', .48),
  N('VI', 'Prancis Vichy', 'Vichy', 'Lyon', ['#474f72', '#a6ac99', '#6d93a8'], '#a9b6ea', .64),
];
/** pengali industri dan armada; kota memakai populasi modern, jadi kekuatan ekonomi era itu dikoreksi di sini */
const EKONOMI_EROPA: Record<string, number> = { DE: 2.5, SU: .92, UK: 1.75, FR: .82, IT: 1.1, PL: 1.25, FI: 3.2, RO: 1.5, HU: 1.5, BE: 1.6, NL: 1.3, GR: 1.6, YU: 1.5, BG: 1.4, TR: .6, IR: .3, IQ: .3, ES: .8 };
const ARMADA_EROPA: Record<string, number> = { UK: 6, FR: 2.2, IT: 1.7, DE: 1.1, SU: .7 };
export const idN = (k: string) => NEGARA.findIndex(n => n.kode === k);

export interface Kekuatan { inf: number; arm: number }
export interface Skenario {
  id: string; judul: string; sub: string; teater: IdTeater; tahun: number; mulai: string;
  blok: Record<Exclude<Blok, ''>, string[]>;
  perang: [string, string][];
  pasukan: Record<string, [number, number]>;
  /** negara yang disarankan untuk dimainkan */
  main: string[];
  /** susunan awal menurut kota; negara tanpa daftar ini disebar di perbatasannya menurut `pasukan` */ letak?: Record<string, Letak[]>;
  /** ibu kota pada tanggal mulai bila bukan yang tertulis di NegaraMeta */ ibu?: Record<string, string>;
  /** nomor lapisan pemilik awal (oNNNN dan iNNNN) bila bukan menurut tahunnya, untuk dua skenario di tahun yang sama */ batas?: number;
  /** latar sebelum perang dimulai, dan catatan sejarah di layar akhir beserta sumbernya; tiap butir satu paragraf */ catatan?: { latar: string[]; penutup: string[]; sumber: string };
  /** dua baris yang tertulis di peta saat perang baru dibuka */ pembuka?: { judul: string; teks: string };
  /** nama negara yang berbeda pada zaman ini, dan tanggal ia berganti ke nama tetapnya */ nama?: Record<string, { nama: string; sampai: string; teks: string }>;
  /** contoh pertama untuk pemain baru: serangan ke satu kota, atau garis yang digores untuk dijaga. Kuncinya kode negara, atau kode dan komando ('NL:jawa') */ ajar?: Record<string, { ke: string; dari?: string } | { /** bujur dan lintang; di teater tanpa proyeksi, satuan peta */ garis: LL[]; teks: string } | { /** cukup tunjukkan tempatnya dan sebutkan apa yang bisa diketuk di sana */ tunjuk: LL; teks: string }>;
  /** tujuan menurut peran: kunci kode negara, atau kode dan komando ('NL:jawa'). Menggantikan `menang` bagi pemain itu (peran.ts) */ peran?: Record<string, DataPeran>;
  /** syarat menang menurut negara pemain; tanpa ini berlaku aturan umum (kekuatan besar lawan tumbang) */ menang?: Record<string, Menang>;
}
/** Korps yang mulai di satu tempat. Beberapa ejaan kota boleh ditulis dengan garis tegak: 'Hsuchow|Xuzhou'. */
export interface Letak {
  kota: string; inf: number; arm?: number;
  /** pengali mutu dari mutu negaranya: satuan pilihan > 1, satuan lemah < 1 */ mutu?: number;
  /** ukuran satuan terhadap korps penuh; garnisun pulau kecil .05 sampai .3 */ skala?: number;
  /** terisi berapa dari ukurannya */ isi?: number;
  /** enggan pergi lebih jauh dari sekian km dari tempat ini */ betah?: number; /** kota pusat daerah tugasnya bila bukan `kota` */ pusat?: string; /** sudah berlayar saat skenario dimulai: posisi konvoi dan kota tujuannya */ laut?: { di: LL; tuju: string };
  nama?: string; xp?: number;
}
export interface DataPeran {
  /** tujuan dalam satu kalimat */ teks: string; /** perang dihentikan dan dinilai pada tanggal ini */ akhir: string;
  /** Kota yang dibandingkan dengan sejarah, dari yang pertama sampai yang terakhir jatuh. `sejarah`: tanggal jatuhnya */ tempat: { nama: string; kota: string; sejarah?: string }[];
  /** peran penyerang: dinilai dari cepatnya merebut `tempat`, dan selesai begitu semuanya dipegang */ menyerang?: boolean; /** perannya selesai begitu tempat terakhir lepas; yang tertinggal di darat dihitung tertawan */ tuntas?: boolean; /** negaranya menyerah di pulau lain bukan salah komando ini: yang masih dipegang dan masih hidup hari itu tetap dihitung */ mandiri?: boolean;
  /** nilai = 50 + hari x rata-rata selisih hari + selamat x (bagian satuan selamat - patokan) + ladang x (bagian ladang yang tidak dipakai lawan - .5); bawaan 3, 40, .5 */ nilai?: { hari?: number; selamat?: number; patokan?: number; /** bobot ladang minyak yang tidak jatuh utuh: + ladang x (bagiannya - .5); bawaan 0 */ ladang?: number; /** selisih satu tempat dihitung paling banyak sekian hari, supaya satu benteng tidak menutup semua yang lain */ batas?: number }; /** nilai terkecil yang disebut berhasil; bawaan 50 */ lulus?: number;
  /** tujuan babak demi babak, urut tanggal */ babak?: { sampai: string; teks: string }[];
}
export interface Menang { teks: string; /** semua kota ini di tangan kubu sendiri selama `hari` hari berturut-turut */ kota: string[]; hari: number; /** hari baru dihitung sejak tanggal ini */ sejak?: string; /** atau: masih berdiri pada tanggal ini */ tahan?: string; /** bersama `tahan`: kota yang harus di tangan sendiri pada tanggal itu atau sesudahnya */ pegang?: string[]; /** kota tempat korps pemain sendiri harus berdiri: kemenangan sekutu saja belum cukup */ hadir?: string[]; /** saran untuk pemain yang meneruskan sesudah menang */ sesudah?: string }
const SKENARIO_EROPA: Skenario[] = [
  {
    id: 'timur41', teater: 'eropa', judul: 'Front Timur', sub: 'Juni 1941. Garis 2.000 km langsung terbuka.', tahun: 1941, mulai: '1941-06-22',
    blok: { poros: ['DE', 'IT', 'RO', 'HU', 'SK', 'FI', 'BG'], sekutu: ['UK', 'SU'], komintern: [] },
    perang: [['DE', 'SU'], ['DE', 'UK']],
    pasukan: { DE: [58, 13], IT: [15, 2], RO: [10, 1], HU: [4, 0], SK: [1, 0], FI: [8, 0], BG: [4, 0], SU: [66, 12], UK: [15, 4], VI: [5, 0], TR: [12, 0], ES: [9, 0], PT: [3, 0], SE: [5, 0], CH: [4, 0], IR: [4, 0], IQ: [2, 0], IE: [1, 0], SA: [1, 0] },
    main: ['SU', 'DE', 'UK', 'FI', 'RO', 'IT'],
  },
  {
    id: 'eropa39', teater: 'eropa', judul: 'Eropa 1939', sub: 'September 1939. Semua negara masih bisa memilih jalannya.', tahun: 1939, mulai: '1939-09-01',
    blok: { poros: ['DE', 'SK'], sekutu: ['UK', 'FR', 'PL'], komintern: ['SU'] },
    perang: [['DE', 'PL'], ['DE', 'UK'], ['DE', 'FR']],
    pasukan: { DE: [44, 8], SK: [1, 0], PL: [19, 1], UK: [11, 2], FR: [38, 4], SU: [54, 9], IT: [24, 2], ES: [9, 0], PT: [3, 0], IE: [1, 0], NO: [2, 0], SE: [5, 0], FI: [7, 0], DK: [1, 0], NL: [5, 0], BE: [8, 0], CH: [5, 0], HU: [4, 0], RO: [11, 0], YU: [11, 0], BG: [5, 0], GR: [7, 0], TR: [12, 0], EE: [1, 0], LV: [1, 0], LT: [1, 0], IQ: [2, 0], IR: [4, 0], SA: [1, 0] },
    main: ['DE', 'FR', 'PL', 'SU', 'UK', 'IT', 'TR', 'ES'],
  },
];

// ------------------------------------------------------------ teater
export type IdTeater = 'eropa' | 'asia' | 'surabaya' | 'asteng';
export interface Teater {
  id: IdTeater; nama: string; /** subfolder di public/peta, berakhiran garis miring bila ada */ folder: string;
  negara: NegaraMeta[]; ekonomi: Record<string, number>; armada: Record<string, number>; skenario: Skenario[];
  /** kekuatan besar: harus ditumbangkan untuk menang, dan tidak menyerahkan tanah rebutannya ke sekutu */ besar: string[];
  /** porsi nilai negeri yang tersisa saat menyerah setelah ibu kotanya jatuh; bawaan .55 */ kapitulasi: Record<string, number>;
  /** keberanian menyerang NPC menurut hari perang; bawaan .8 */ agresif: Record<string, number | [awal: number, hari: number, sesudah: number]>;
  /** paling banyak operasi NPC serentak; bawaan 2 */ operasi: Record<string, number>;
  /** negara yang mengirim pendaratan, dan hari pertama yang diizinkan */ pendarat: Record<string, number>;
  /** perang yang dipilih NPC sendiri: [skenario, penyerang, [sasaran, hari paling awal]] */ selera: Record<string, Record<string, [string, number][]>>;
  /** pengali kekuatan lawan bila pemain memimpin negara ini */ ringan: Record<string, number>;
  /** negara yang serangannya tersendat di musim dingin */ gentarDingin: string[];
  /** pengalaman tempur awal */ pengalaman: Record<string, number>;
  /** negara yang lahir dari sisa negara lain saat menyerah: [asal, pewaris, tahun peta zonanya] */ penerus: [string, string, number][];
  /** tahun peta batas asli, dasar kepemilikan sah tanah pendudukan */ tahunAsli: number;
  /** negara yang sudah melebur ke negara lain pada skenario sesudah tahunAsli */ lebur: Record<string, string>;
  /** kelompok negara yang berbagi tanah: pemilik peta skenario belakangan dianggap sah bila asalnya sekelompok */ rumpun?: string[][];
  /** tropis: tanpa musim dingin dan lumpur, tanpa aturan tampilan Asia */ iklim: 'eropa' | 'asia' | 'tropis';
  /** arti satuan mesin di teater ini; kosong = 1 km, 24 jam, korps */ skala?: Skala;
  /** pertempuran satu kota: gerbang, garis bernama, akhir tanpa menyerah */ laga?: AturanLaga;
  /** bagian bernama yang boleh dipegang pemain, menurut kode negara; kosong = pemain selalu memegang semuanya */ komando?: Record<string, DataKomando[]>;
  /** penggabungan dan nama baris daftar front (front.ts) */ front?: AturanFront;
  /** aturan tambahan teater ini; Eropa tidak memakainya */ khusus?: Khusus;
}
export type LL = [lon: number, lat: number];
/** Aturan yang hanya berlaku di teater yang memintanya. Semua bidang boleh kosong: kosong berarti aturan umum. */
export interface Khusus {
  /** keunggulan udara dan laut menurut tempat, pengungsian, ladang minyak, garnisun kecil (pulau.ts) */ pulau?: AturanPulau;
  /** derajat ke km peta; dipakai untuk poligon dan sungai yang ditulis dalam bujur dan lintang */ proyeksi: (lon: number, lat: number) => [number, number];
  /** pemerintahan yang pindah alih-alih menyerah: urutan ibu kota, dan semangat yang hilang tiap pindah */ ibu?: Record<string, string[]>; semangat?: number;
  /** armada menurut tanggal: [mulai, nilai][] menggantikan nilai tetap; pangkalan yang jatuh memotong nilainya */ armada?: Record<string, [string, number][]>; pangkalan?: Record<string, { kota: string; sisa: number }>;
  logistik?: Logistik; cuaca?: AturanCuaca; gerilya?: Gerilya;
  /** jalur bantuan dari luar: industri harian selama semua kotanya tidak di tangan musuh */ bantuan?: Bantuan[];
  /** pendaratan yang disiapkan staf NPC, urut tanggal */ rencana?: RencanaDarat[];
  /** keputusan bertanggal */ peristiwa?: Peristiwa[];
  /** negara yang memberi hak lintas dan pangkalan tetapi tidak ikut berperang, menurut skenario */ pasif?: Record<string, string[]>;
  /** pengali biaya industri memelihara dan melatih korps; bawaan 1 */ perawatan?: Record<string, number>; pelatihan?: Record<string, number>;
  /** kekuatan penjaga setempat tanpa korps, terhadap nilai umum; bawaan 1 */ milisi?: Record<string, number>; /** tekanan korps yang tidak sedang menyerang, terhadap nilai umum; kecil = garis lebih beku di luar operasi */ tekan?: number;
  /** Milik negara-negara ini di daratan yang terputus (pulau, semenanjung) menyerah bertahap begitu korps terakhirnya hilang. */ sapu?: string[];
  /** Tanah yang direbut negara kunci dipegang negara nilai, kecuali tanah asalnya sendiri: sekutu kecil tidak menampung wilayah yang jauh. */ penampung?: Record<string, string>;
  /** paling banyak sekian korps penuh dibentuk NPC: garnisun jajahan tidak tumbuh menjadi tentara lapangan; boleh berganti menurut tanggal */ batasKorps?: Record<string, number | [string, number][]>;
  /** ukuran korps baru terhadap korps penuh: orang, senjata, dan biayanya ikut mengecil; bawaan 1 */ ukuran?: Record<string, number>;
  /** tambahan tetap per hari di luar kota: sukarelawan desa dan bengkel basis */ pemasukan?: Record<string, { orang: number; industri: number }>;
  /** kota kunci yang selalu dijaga satu korps NPC selama dipegang, menurut urutan penting */ garnisun?: Record<string, string[]>;
  /** kota yang diutamakan NPC dalam kurun waktu tertentu */ sasaran?: { a: string; kota: string; dari: string; sampai?: string; kali: number }[];
  /** seberapa giat NPC menyerang lawan tertentu dalam kurun waktu tertentu; bawaan 1 */ minat?: { a: string; b: string; dari: string; sampai?: string; kali: number }[];
  /** pengali mutu korps yang baru dilatih; bawaan 1 */ mutuBaru?: Record<string, number>;
  /** nilai negeri terendah selama ibu kotanya masih berdiri; bawaan .2 */ batasBawah?: Record<string, number>;
  /** pemerintahan bentukan: tidak punya tanah inti, bubar bila tanahnya habis atau pelindungnya menyerah */ bentukan?: Record<string, string>;
  /** negara yang tanah airnya di luar peta: tidak menyerah karena kehilangan kota atau tanah di peta ini */ kiriman?: string[];
  /** jangkauan serangan NPC dari ujung rel, sungai, atau pelabuhan, km */ jangkau?: number;
}
/** Ongkos suplai per petak 20 km. Suplai penuh sampai 13, habis sekitar 53. */
export interface Logistik {
  rel: number; sungai: number; jalan: number; lain: number;
  /** gudang setempat di kota asli berpenduduk minimal sekian ribu */ lumbung: { p: number; g: number };
  /** pelabuhan: ongkos awal bila laut dikuasai, diperebutkan, atau diblokade */ pelabuhan: { p: number; kuasa: number; rebut: number; blokade: number; /** kota di sungai besar yang bisa dicapai kapal laut: bernilai pelabuhan bagi pihak yang tidak kalah di laut */ sungai?: string[] };
  /** sungai yang dilayari kapal */ kapal: [string, LL[]][];
}
export interface AturanCuaca {
  /** wilayah dengan jurang dan medan yang tidak tampak di lapisan gunung */ medan: { nama: string; poligon: LL[]; laju: number; tahan: number }[];
  /** musim hujan bila peta tidak membawa jadwalnya: kotak bujur-lintang, bulan basah 1..12, kuat 0..1 */ hujan: { nama: string; kotak: [number, number, number, number]; bulan: number[]; kuat: number }[];
  /** lintang mulai dingin dan lintang dingin penuh */ dingin: [number, number];
  /** bulan sawah tergenang, menurut lintang: utara dari `batas` dan selatannya */ sawah: { batas: number; utara: number[]; selatan: number[] };
  /** pengali terkecil */ lajuHujan: number; lajuDingin: number; lajuSawah: number; /** rimba tropis di luar jalan */ lajuRimba: number; /** daya lapis baja di rimba dan sawah tergenang */ tank: number;
}
export interface Gerilya { /** tanah inti yang rakyatnya melawan pendudukan */ inti: Record<string, number>; basis: { nama: string; di: LL; r: number; kuat: number }[]; /** penjaga jalur di pihak pendudukan */ penjaga: string[]; /** ongkos rel di wilayah yang lumpuh penuh */ rusak: number; naik: number; turun: number }
export interface Bantuan { nama: string; untuk: string; lewat: string[]; dari: string; sampai?: string; industri: number }
export interface RencanaDarat {
  nama: string; nat: string; tgl: string; dari: string; ke: string; inf: number; arm?: number;
  /** kota tujuan sesudah mendarat */ lanjut?: string; /** sungai di Logistik.kapal yang disusuri konvoinya dari muara sampai ke dermaga kota `ke` */ sungai?: string;
  /** awal nama korps yang diutamakan, pilihan dipisah garis tegak */ satuan?: string; /** serbuan lewat darat dari kota `dari`, bukan pendaratan */ darat?: boolean; /** bila tujuannya sudah menjadi tanah kawan, pasukannya diantar ke sana lewat laut */ antar?: boolean;
  /** hanya bila kota-kota ini sudah di tangan kubu penyerang */ sesudah?: string[];
  /** menyerah menunggu setelah sekian hari */ batas?: number; /** tetap menyerang walau penjaganya lebih kuat, seperti di Abucay Januari 1942 */ nekat?: boolean;
  /** perbekalan yang dibawa dan direbut: pasokan satuan bernama itu tidak turun di bawah nilai ini selama rencananya berjalan, asal tidak terputus */ bekal?: number;
  /** sesudah kotanya direbut satu korpsnya menetap di sana */ tetap?: boolean; /** hari mengamankan kota `ke` sebelum meneruskan ke `lanjut`; bawaan 10, dan pengejaran cepat memakai 1 atau 2 */ jeda?: number;
  /** pemusatan meriam dan pesawat untuk rencana ini: pengali tekanan pasukan penyerangnya selama serbuannya berjalan; bawaan 1 */ tenaga?: number;
}
export interface Peristiwa {
  id: string; tgl: string; /** sesudah tanggal ini kesempatannya lewat */ sampai?: string; teks?: string;
  /** minta: `b` meminta jalan lewat negeri `a` yang dipimpin pemain; diterima berarti bersekutu, ditolak berarti perang */ t: 'perang' | 'lintas' | 'sekutu' | 'gabung' | 'berdiri' | 'banjir' | 'susun' | 'minta' | 'kabar'; a: string; b: string; /** tempat yang ditunjuk kabarnya */ di?: LL; /** susun: satuan bernama milik `a` yang dibentuk di tempatnya, kecuali yang namanya sudah ada */ satuan?: Letak[];
  /** tahun peta yang menentukan tanah mana yang berpindah (gabung, berdiri) */ peta?: number;
  /** syarat: kota di tangan negara itu atau sekutunya */ pegang?: [string, string][]; /** syarat: ada korps negara ini dalam sekian km dari salah satu kota */ dekat?: { nat: string; km: number; kota: string[] };
  /** hanya bila negara `a` bukan pemain */ npc?: boolean; /** korps yang dibentuk (berdiri) */ korps?: number;
}
export const TEATER: Partial<Record<IdTeater, Teater>> = {
  eropa: {
    id: 'eropa', nama: 'Eropa', folder: '', negara: NEGARA_EROPA, ekonomi: EKONOMI_EROPA, armada: ARMADA_EROPA, skenario: SKENARIO_EROPA,
    besar: ['DE', 'SU', 'UK', 'FR', 'IT'], kapitulasi: { FR: .66, SU: .62, DE: .6 }, agresif: { DE: 1.25, SU: [.62, 150, 1.15], UK: .95, FI: .95, IT: .95, RO: .95 }, operasi: { DE: 5, SU: 5 },
    pendarat: { UK: 70, IT: 70, DE: 70, FR: 70 }, ringan: { SU: .82 }, gentarDingin: ['DE'], pengalaman: { DE: .35 }, penerus: [['FR', 'VI', 1941]], tahunAsli: 1939, lebur: {}, iklim: 'eropa',
    selera: { eropa39: {
      DE: [['DK', 40], ['NO', 60], ['NL', 95], ['BE', 95], ['YU', 170], ['GR', 200], ['SU', 330]], SU: [['EE', 50], ['LV', 60], ['LT', 70], ['FI', 80], ['RO', 210], ['DE', 420]],
      IT: [['GR', 150], ['YU', 170], ['FR', 120]], HU: [['YU', 190]], BG: [['GR', 210]],
    } },
  },
};
/** Teater yang sedang dipakai. Ikatan hidup: semua modul melihat daftar negara teater aktif. Hanya satu perang berjalan pada satu waktu. */
export let T: Teater = TEATER.eropa!;
export let NEGARA: NegaraMeta[] = T.negara, EKONOMI = T.ekonomi, ARMADA = T.armada;
export function pasangTeater(id: IdTeater): Teater { const t = TEATER[id]; if (!t) throw new Error(`teater ${id} tidak ada`); if (t !== T) { T = t; NEGARA = t.negara; EKONOMI = t.ekonomi; ARMADA = t.armada; } return t; }
/** Nama negara pada satu tanggal: beberapa negeri berganti nama di tengah skenario. */
const NAMA_TETAP = new Map<NegaraMeta, [nama: string, sifat: string]>();
export function namaZaman(sk: Skenario, i: number, tanggal: Date): string { const m = TEATER[sk.teater]!.negara[i]; if (!m) return ''; const g = sk.nama?.[m.kode]; return g && tanggal.getTime() < Date.parse(g.sampai) ? g.nama : NAMA_TETAP.get(m)?.[0] ?? m.nama; }
/** Pasang nama yang berlaku pada tanggal itu ke daftar negara. @returns kabar pergantian yang baru saja terjadi, bila ada */
export function pasangNama(sk: Skenario, tanggal: Date): string {
  let kabar = ''; for (const [i, m] of TEATER[sk.teater]!.negara.entries()) { const g = sk.nama?.[m.kode], lama = NAMA_TETAP.get(m); if (!g && !lama) continue; if (!lama) NAMA_TETAP.set(m, [m.nama, m.sifat]); const n = namaZaman(sk, i, tanggal); if (n === m.nama) continue; if (g && m.nama === g.nama) kabar = g.teks; m.nama = n; m.sifat = n === NAMA_TETAP.get(m)![0] ? NAMA_TETAP.get(m)![1] : n; }
  return kabar;
}
/** semua skenario dari semua teater, urut tampil */
export const SKENARIO: Skenario[] = Object.values(TEATER).flatMap(t => t!.skenario);
/** Sakelar teater Asia. Petanya ada di public/peta/asia; false menyembunyikannya dari menu dan simpanannya tidak bisa dibuka. */
export const ASIA_AKTIF: boolean = true;
/** Tambahkan teater beserta skenarionya. Aman dipanggil berulang. */
export function daftarkanTeater(t: Teater) { if (TEATER[t.id]) return; TEATER[t.id] = t; SKENARIO.push(...t.skenario); }
export const cariSkenario = (id: string) => SKENARIO.find(k => k.id === id);
if (ASIA_AKTIF) daftarkanTeater(TEATER_ASIA);
daftarkanTeater(TEATER_SURABAYA);
daftarkanTeater(TEATER_ASTENG);
/** Cara lain: nyalakan teater Asia hanya bila berkas petanya benar-benar ada. Panggil sekali sebelum menu dibuka. */
export async function cariTeaterAsia(base: string): Promise<boolean> {
  if (TEATER.asia) return true;
  try { const r = await fetch(`${base}peta/asia/dunia.json`); if (!r.ok || !Array.isArray((await r.json()).negara)) return false; daftarkanTeater(TEATER_ASIA); return true; } catch { return false; }
}

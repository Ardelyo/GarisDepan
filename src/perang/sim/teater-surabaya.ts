/**
 * Teater Surabaya, November 1945: satu kota, satu satuan mesin = 10 m, satu hari permainan = 6 jam. Aturannya ada di laga.ts.
 *
 * Sumber: [K] S. Woodburn Kirby, The War Against Japan V, hlm. 322-338 dan Lampiran 29; [U] skripsi UIN Sunan Ampel bab 2 (mengutip Aminudin Kasdi dkk.
 * dan Hasyim Latief), digilib.uinsa.ac.id/2709; [A] kronologi harian Abhiseva.id; [J] kronologi jakarta45.wordpress.com; [R] Radar Surabaya; [S] Suara Surabaya.
 * [K] adalah sejarah resmi Inggris; yang lain sumber sekunder. Tempat awal satuan Republik diambil dari markas atau tempat bertempurnya; ukurannya taksiran permainan.
 */
import type { Letak, NegaraMeta, Teater } from './negara';

const B = (kota: string, nama: string, o: Partial<Letak> = {}): Letak => ({ kota, nama, inf: 1, ...o });
const LAPIS = { inf: 0, arm: 1 };
const NEGARA_SBY: NegaraMeta[] = [
  { kode: '--', nama: 'Tak bertuan', sifat: '', ibu: '', w: ['#3a4547', '#d8d8cc', '#8b9198'], aksen: '#9aa5a8', mutu: .5 },
  { kode: 'ID', nama: 'Republik Indonesia', sifat: 'Republik', ibu: '', w: ['#6b2f2b', '#d98d7c', '#b8645a'], aksen: '#ff9a86', mutu: .5 },
  { kode: 'IN', nama: 'Inggris-India', sifat: 'Inggris-India', ibu: '', w: ['#544e35', '#bdb383', '#94895a'], aksen: '#dccf93', mutu: 2 },
];

/**
 * Divisi India ke-5 [K, hlm. 334 dan Lampiran 29]: Brigade 123 di kanan, Brigade 9 di timur Kali Mas, Brigade 49 menjaga pelabuhan di barat Kali Mas.
 * Brigade 49 tinggal dua batalion pada 10 November. Yang sudah pergi tampaknya 6/5 Mahratta: hlm. 338 menyebutnya di Semarang sebelum brigadenya tiba di sana.
 */
const INGGRIS_10: Letak[] = [
  B('Lapangan Terbang Perak', '2/1 Punjab'), B('Jembatan Petekan', '1/17 Dogra'), B('Lapangan Terbang Perak', '3/9 Gurkha'),
  B('Stasiun Prins Hendrik', '2 West Yorkshire'), B('Tangki Minyak Semampir', '3/2 Punjab'),
  B('Morokrembangan', '4/5 Mahratta'), B('Tanjung Perak', '5/6 Rajputana'),
  B('Tanjung Perak', '3/9 Jat', { skala: .7 }), B('Jembatan Petekan', 'Senapan mesin 17 Dogra', { skala: .6 }),
  B('Jembatan Petekan', 'Skuadron B Kavaleri 11', { ...LAPIS, skala: .7 }),
];
const REPUBLIK_10: Letak[] = [
  // garis pertama, Krembangan sampai Sidotopo [S]; komandan sektor Koenkiyat, Kretarto, Kadim Prawirodihardjo [A]
  B('Krembangan', 'TKR Sektor Barat'), B('Jembatan Merah', 'TKR Sektor Tengah'), B('Kapasan', 'TKR Sektor Timur'), B('Ampel', 'PRI Utara'), B('Nyamplungan', 'Hizbullah Utara'), B('Sidotopo', 'Hizbullah Timur'),
  // sekitar viaduk: PTKR di bekas gedung Kenpeitai, PRI Tengah di Alun-alun Contong, BPRI di Tembok Dukuh, Hizbullah Tengah di Kawatan [J, R]
  B('Kantor Gubernur', 'PTKR', { skala: .7 }), B('Gemblongan', 'PRI Tengah'), B('Tembok', 'BPRI'), B('Bubutan', 'Hizbullah Tengah'),
  // tengah dan selatan: TKR Laut di Hotel Ngemplak, PAL di Jalan Sumatra, TKR Karesidenan di Embong Sawo, pelajar di Don Bosco dan Darmo 49, Polisi Istimewa di Coen Boulevard [J, A]
  B('Ketabang', 'TKR Laut'), B('Stasiun Gubeng', 'PAL', { skala: .7 }), B('Embong Malang', 'TKR Karesidenan'), B('Sawahan', 'Genie Don Bosco', { skala: .6 }), B('Darmo', 'TKR Pelajar', { skala: .7 }), B('Keputran', 'Polisi Istimewa', { mutu: .6 }),
  B('Makam Kembang Kuning', 'Hizbullah Barat'), B('Gunungsari', 'Hizbullah Sepanjang', { skala: .8 }),
];
/** Susunan 15 November: garis lewat Gedung Pengadilan [K]; pejuang di Pasar Turi, Bubutan, Blauran, Jagalan, Kapasari, Tambaksari [A, U] */
const INGGRIS_15: Letak[] = [
  B('Dupak', '2/1 Punjab', { isi: .92 }), B('Kantor Pos Kebonrojo', '1/17 Dogra', { isi: .92 }), B('Krembangan', '3/9 Gurkha', { isi: .92 }), B('Pabrik Gas', '2 West Yorkshire', { isi: .92 }), B('Sidotopo', '3/2 Punjab', { isi: .92 }),
  B('Morokrembangan', '4/5 Mahratta'), B('Tanjung Perak', '5/6 Rajputana'), B('Jembatan Merah', '3/9 Jat', { skala: .7 }), B('Kapasan', 'Senapan mesin 17 Dogra', { skala: .6 }), B('Jembatan Merah', 'Skuadron B Kavaleri 11', { ...LAPIS, skala: .7 }),
];
const REPUBLIK_15: Letak[] = [
  B('Stasiun Pasar Turi', 'TKR Sektor Barat', { isi: .8 }), B('Bubutan', 'TKR Sektor Tengah', { isi: .8 }), B('Kapasari', 'TKR Sektor Timur', { isi: .8 }), B('Jagalan', 'PRI Utara', { isi: .75 }), B('Gembong|Undaan', 'Hizbullah Utara', { isi: .75 }), B('Tambaksari', 'Hizbullah Timur', { isi: .8 }),
  B('Peneleh', 'PTKR', { skala: .7, isi: .8 }), B('Gemblongan', 'PRI Tengah', { isi: .9 }), B('Tembok', 'BPRI', { isi: .9 }), B('Blauran', 'Hizbullah Tengah', { isi: .9 }), B('Ketabang', 'TKR Laut'), B('Stasiun Gubeng', 'PAL', { skala: .7 }), B('Embong Malang', 'TKR Karesidenan'), B('Sawahan', 'Genie Don Bosco', { skala: .6 }), B('Darmo', 'TKR Pelajar', { skala: .7 }), B('Keputran', 'Polisi Istimewa', { mutu: .6 }),
  B('Kedungdoro', 'Hizbullah Jombang', { skala: .8 }), B('Makam Kembang Kuning', 'Hizbullah Barat'), B('Gunungsari', 'Hizbullah Sepanjang', { skala: .8 }),
];

const LATAR = [
  'Pada 25 Oktober 1945 Brigade India ke-49 mendarat di Tanjung Perak untuk mengurus tawanan Sekutu dan melucuti tentara Jepang. Kesepakatan dengan pemimpin Republik di kota ini bertahan sehari: pada 27 Oktober pesawat menjatuhkan selebaran yang menuntut semua senjata diserahkan.',
  'Pada 28 Oktober pos-pos brigade itu diserang serentak di seluruh kota. Rombongan perempuan dan anak-anak Belanda dan Indo-Eropa yang sedang dipindahkan dari kamp ikut diserang; banyak yang terbunuh, juga prajurit India yang mengawalnya. Sukarno dan Hatta datang untuk menghentikan pertempuran. Pada malam 30 Oktober Brigadir Mallaby tewas di dekat Jembatan Merah; bagaimana terjadinya masih diperdebatkan.',
  'Divisi India ke-5 mendarat pada awal November. Ultimatum 9 November ditolak Gubernur Suryo lewat radio malam itu juga. Serangan dimulai pukul 06.00 keesokan harinya.',
];
const PENUTUP = [
  'Pada 28 November 1945 pasukan Inggris-India mencapai Kanal Wonokromo dan menyatakan kota telah diduduki. Pejuang membentuk garis baru ke arah Sidoarjo dan Mojokerto, dan perang kemerdekaan berlanjut sampai 1949. 10 November kini diperingati sebagai Hari Pahlawan.',
  'Jumlah korban tidak pernah pasti. Sejarah resmi Inggris menghitung 1.618 jenazah pejuang dan menaksir 4.697 korban seluruhnya; sumber lain menyebut 6.000 sampai 16.000 orang tewas. Di pihak Inggris-India sampai 22 November tercatat 98 tewas dan 197 hilang di seluruh Jawa, hampir semuanya di Surabaya; taksiran Indonesia lebih tinggi. Sekitar 150.000 sampai 200.000 warga mengungsi.',
  'Kebanyakan prajurit di pihak Inggris-India berasal dari India, negeri yang juga sedang menuju kemerdekaannya. Pada minggu-minggu itu warga Belanda, Indo-Eropa, Tionghoa, Maluku, dan orang Indonesia yang dituduh memihak juga menjadi korban kekerasan. Kampung-kampung di tengah kota, termasuk kampung Tionghoa, rusak oleh pertempuran.',
  'Garis 10 November, 15 November, dan 28 November bersumber pada sejarah resmi Inggris. Tanggal di antaranya mengikuti kronologi Indonesia dan bisa berbeda satu dua hari. Ukuran, tempat awal, dan sebagian nama satuan Republik adalah taksiran untuk permainan. Di samping batalionnya, pihak Inggris-India juga memakai artileri divisi, meriam kapal, dan pesawat.',
];
const SUMBER = 'S. Woodburn Kirby, The War Against Japan, jilid V. Kasdi dkk. dan Hasyim Latief, dikutip dalam skripsi UIN Sunan Ampel. Kronologi Abhiseva.id dan jakarta45. Peta digambar ulang dari Army Map Service, 1945; sebagian letak dari kontributor OpenStreetMap, dan letak Pabrik Gas serta penjara Kalisosok adalah perkiraan.';

export const TEATER_SURABAYA: Teater = {
  id: 'surabaya', nama: 'Surabaya', folder: 'surabaya/', negara: NEGARA_SBY, ekonomi: {}, armada: { IN: 3, ID: 0 }, besar: ['ID', 'IN'], kapitulasi: {}, agresif: {}, operasi: {}, pendarat: {}, selera: {}, ringan: {}, gentarDingin: [], pengalaman: {}, penerus: [], tahunAsli: 1945, lebur: {}, iklim: 'tropis',
  skenario: [
    { id: 'sby45', teater: 'surabaya', judul: 'Surabaya 1945', sub: 'Dari pelabuhan ke Kanal Wonokromo, 10 sampai 28 November.', tahun: 1945, mulai: '1945-11-10', blok: { poros: ['ID'], sekutu: ['IN'], komintern: [] }, perang: [['IN', 'ID']], pasukan: {}, main: ['ID'], letak: { IN: INGGRIS_10, ID: REPUBLIK_10 }, pembuka: { judul: '10 November 1945', teks: 'Ultimatum sudah ditolak. Pukul enam pagi meriam kapal mulai menembak, dan pasukan Inggris-India bergerak dari pelabuhan ke selatan.' }, ajar: { ID: { garis: [[500, 518], [592, 524], [640, 539], [703, 514], [746, 519], [840, 521]], teks: 'Krembangan' } }, catatan: { latar: LATAR, penutup: PENUTUP, sumber: SUMBER } },
    { id: 'sby45b', teater: 'surabaya', judul: 'Viaduk ke Wonokromo', sub: 'Garis sudah di Gedung Pengadilan, 15 November.', tahun: 1945, batas: 1115, mulai: '1945-11-15', blok: { poros: ['ID'], sekutu: ['IN'], komintern: [] }, perang: [['IN', 'ID']], pasukan: {}, main: ['ID'], letak: { IN: INGGRIS_15, ID: REPUBLIK_15 }, pembuka: { judul: '15 November 1945', teks: 'Viaduk sudah lepas. Garis melintas di Gedung Pengadilan, dan berikutnya Tunjungan.' }, ajar: { ID: { garis: [[490, 817], [596, 796], [658, 820], [691, 839], [762, 836], [840, 854]], teks: 'Tunjungan' } }, catatan: { latar: [...LATAR.slice(2), 'Setelah lima hari, garis Inggris-India membentang lewat Gedung Pengadilan, dari emplasemen Pasar Turi sampai Kali Mas dan Sidotopo. Pejuang bertahan di Pasar Turi, Bubutan, Blauran, dan Jagalan.'], penutup: PENUTUP, sumber: SUMBER } },
  ],
  skala: { m: 10, jam: 6, orang: .018, tank: .04, meriam: .05, satuan: 'batalion', lapis: 'skuadron', bawah: 'kompi', tanda: 'II', jalan: 5, tempo: .23 },
  laga: {
    bertahan: 'ID', menyerang: 'IN', akhir: '1945-12-05', susul: 5, larang: { jenis: ['rumahsakit', 'penjara'], r: 25 },
    gerbang: [{ nama: 'Gresik', di: [15, 482], pihak: 'ID', g: 12 }, { nama: 'Mojokerto', di: [330, 1585], pihak: 'ID' }, { nama: 'Sidoarjo', di: [585, 1585], pihak: 'ID' }],
    pasokan: [{ nama: 'Dermaga', di: [616, 205], pihak: 'IN' }, { nama: 'Dermaga Semampir', di: [822, 232], pihak: 'IN', g: 4 }],
    // Garis pertama, viaduk, dan Wonokromo disebut [S] dan [K]. Tunjungan 21 November dan Darmo hanya dari kronologi Indonesia.
    // Letaknya mengikuti yang ada di peta: Pesapen dan Nyamplungan, tanggul rel Pasar Turi sampai viaduk, Embong Malang dan Jalan Gubeng, Pandegiling, lalu tepi utara Kali Surabaya dan Kanal Wonokromo.
    garis: [
      { nama: 'Krembangan', p: [[480, 518], [545, 516], [592, 524], [632, 538], [655, 540], [703, 513], [746, 519], [805, 524], [900, 516]], kubu: .05, dinilai: false },
      { nama: 'Viaduk', p: [[476, 736], [533, 728], [568, 704], [597, 682], [610, 655], [655, 649], [716, 643], [770, 634], [802, 637], [834, 660], [862, 650], [900, 645]], sejarah: '1945-11-14', yakin: false, kubu: 1.15, porsi: .45 },
      { nama: 'Tunjungan', p: [[470, 822], [533, 806], [596, 796], [614, 800], [658, 820], [691, 839], [762, 836], [809, 858], [860, 852]], sejarah: '1945-11-21', yakin: false, kubu: .72 },
      { nama: 'Darmo', p: [[470, 1046], [540, 1032], [585, 1028], [645, 1026], [683, 1023], [722, 1030], [752, 1050], [800, 1052], [860, 1046]], kubu: .54, dinilai: false },
      { nama: 'Wonokromo', p: [[440, 1338], [500, 1331], [526, 1307], [556, 1273], [603, 1254], [676, 1251], [760, 1276], [816, 1290], [900, 1313]], sejarah: '1945-11-28', kubu: .3 },
    ],
    medan: { bangunan: { laju: .5, tahan: 1.7, tank: .75 }, hutan: { laju: .5, tahan: 2, tank: .5 }, sungai: { laju: .2, tahan: 1.6, tank: .4 }, tambak: { laju: .15, tahan: 1.4, tank: .1 }, sawah: { laju: .6, tahan: 1.05, tank: .4 } }, jalan: { raya: 1.6, sisi: .75 },
    datang: [
      // 14 November Hizbullah dari Tebuireng, Jombang, ikut bertempur [A]; sekitar 15 November Resimen Gajah Mada di Kranggan [U]
      { tgl: '1945-11-13', pihak: 'ID', satuan: [B('Mojokerto', 'Hizbullah Jombang', { skala: .8 })], teks: 'Hizbullah Jombang masuk kota dari arah Mojokerto' },
      { tgl: '1945-11-14', pihak: 'ID', satuan: [B('Mojokerto', 'TKR Gajah Mada')], teks: 'Satuan Resimen Gajah Mada tiba dari arah Mojokerto' },
      // Lancer ke-13 menyusul pertengahan November [K hlm. 322]; Sherman disebut di Embong Malang 21 November [A]
      { tgl: '1945-11-18', pihak: 'IN', satuan: [B('Dermaga', 'Lancer ke-13', LAPIS)], npc: true },
      // Hizbullah Gresik membantu di Sawahan sekitar 21 November [U]
      { tgl: '1945-11-20', pihak: 'ID', satuan: [B('Gresik|Mojokerto', 'Hizbullah Gresik', { skala: .8 })], teks: 'Hizbullah Gresik datang membantu sektor barat' },
      // 24 November TKR dari pinggiran kota masuk [A]
      { tgl: '1945-11-24', pihak: 'ID', satuan: [B('Sidoarjo', 'TKR luar kota')], teks: 'TKR dari pinggiran kota masuk lewat Sidoarjo' },
      // Brigade 161 menggantikan Brigade 49, selesai 28 November [K hlm. 335, Lampiran 29]
      { tgl: '1945-11-27', pihak: 'IN', satuan: [B('Dermaga', '1/1 Punjab'), B('Dermaga', '4/7 Rajput'), B('Dermaga', '3/4 Gurkha')], npc: true },
    ],
    pergi: [{ tgl: '1945-11-27', pihak: 'IN', satuan: '4/5 Mahratta|5/6 Rajputana', lewat: 'Dermaga', npc: true }],
    warta: [
      { tgl: '1945-11-10T12:00', teks: 'Kapal perusak Caesar, Carron, dan Cavalier mendukung serangan dari laut', di: [640, 100] },
      { tgl: '1945-11-13', teks: 'Menurut kronologi Indonesia, hari ini pejuang menyerang balik di sekitar viaduk', di: [674, 649] },
      { tgl: '1945-11-15', teks: 'Dalam sejarah, garis hari ini melintas di Gedung Pengadilan', di: [666, 666] },
      { tgl: '1945-11-21', teks: 'Menurut kronologi Indonesia, tank Sherman hari ini mencapai Embong Malang', di: [645, 808] },
      { tgl: '1945-11-24T12:00', teks: 'Menurut kronologi Indonesia, hari ini Sungkono memindahkan pertahanan ke luar kota', di: [657, 1265] },
      { tgl: '1945-11-28', teks: 'Dalam sejarah, hari ini pasukan Inggris-India mencapai Kanal Wonokromo', di: [657, 1265] },
    ],
    dukungan: [
      { id: 'kapal', nama: 'Kapal perusak', jenis: 'kapal', pihak: 'IN', di: [640, 100], jangkau: 1000, jumlah: 14, jeda: 3, r: 60 },
      { id: 'udara', nama: 'Thunderbolt', jenis: 'udara', pihak: 'IN', di: [500, 300], jumlah: 10, jeda: 5, r: 50, rusak: 1.5 }, // "sparingly used" [K hlm. 335]
      { id: 'sidotopo', nama: 'Artileri Sidotopo', jenis: 'meriam', pihak: 'ID', di: [883, 551], jangkau: 420, jumlah: 6, jeda: 5, r: 50, kota: 'Sidotopo' }, // [K hlm. 335]
      { id: 'gunungsari', nama: 'Meriam Gunungsari', jenis: 'meriam', pihak: 'ID', di: [405, 1328], jangkau: 420, jumlah: 4, jeda: 5, r: 50, kota: 'Gunungsari' }, // [U, R]
    ],
    tempur: { maju: 2.6, jenuh: 2.35, pangkat: .9, rayap: .12, rayapDari: .5, tekan: .59, korban: 1, semangat: 1, pulih: 1.13, ganti: .41, letihNaik: .025, letihSerang: .12, letihTurun: .075, beratLetih: .9, rapuh: .7, rapuhLama: 2, sapu: 52, tutup: 12, sendiri: .4, kepung: 3, pos: 150, leher: .5 },
    // meriam kapal, artileri, dan pesawat hanya melihat yang menyerang di siang hari; serangan balik 13 sampai 15 November berlangsung dini hari dan malam [U, A]
    malam: { laju: 1, terbuka: 4.5, kejut: 1.8 },
    milisi: { ID: .77, IN: 1 }, orang: { ID: 120000, IN: 90000 }, sulit: [.85, 1, 1.15],
    serang: {
      sektor: [
        { nama: 'Barat', poros: [[520, 330], [560, 560], [560, 830], [560, 1050], [560, 1270], [520, 1480]] },
        { nama: 'Tengah', poros: [[660, 330], [660, 560], [670, 820], [660, 1060], [657, 1265], [640, 1480]] },
        { nama: 'Timur', poros: [[800, 300], [800, 600], [810, 860], [790, 1060], [780, 1270], [820, 1480]] },
      ],
      tahap: [{ sejak: '1945-11-10', langkah: 110, jeda: 1, serentak: 3 }, { sejak: '1945-11-13', langkah: 20, jeda: 3, serentak: 1 }, { sejak: '1945-11-20', langkah: 58, jeda: .7, serentak: 3 }], berani: 1.05, kejar: .67, pukul: .5, malam: 4, kebal: 7,
    },
    tahan: { mulai: 'Krembangan', lepas: .3, cadangan: .25, balik: 6 },
  },
};

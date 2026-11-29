import { CarSpec, LearningMode, StemPillar, StemQuestion } from './types';

export const TARGET_DISTANCE = 1000;

export const PILLAR_META: Record<
  StemPillar,
  {
    code: StemPillar;
    name: string;
    english: string;
    colorHex: number;
    badgeBg: string;
    badgeText: string;
    accentBorder: string;
    summary: string;
  }
> = {
  S: {
    code: 'S',
    name: 'Sains',
    english: 'Fisika Gerak & Aerodinamika',
    colorHex: 0x0ea5e9,
    badgeBg: 'bg-sky-500/20',
    badgeText: 'text-sky-300',
    accentBorder: 'border-sky-400',
    summary: 'Hukum Newton, gaya hambat udara, energi kinetik, dan momentum kendaraan maupun kok bulu tangkis.'
  },
  T: {
    code: 'T',
    name: 'Teknologi',
    english: 'Sensor Otomotif & EV',
    colorHex: 0x10b981,
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-300',
    accentBorder: 'border-emerald-400',
    summary: 'Sistem ABS, radar LiDAR, telemetri GPS, baterai lithium-ion, dan sensor kecepatan di olahraga.'
  },
  E: {
    code: 'E',
    name: 'Rekayasa',
    english: 'Engineering Sasis & Desain',
    colorHex: 0xf59e0b,
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-300',
    accentBorder: 'border-amber-400',
    summary: 'Rasio gigi transmisi, spoiler downforce, zona remuk keselamatan, dan struktur serat karbon.'
  },
  M: {
    code: 'M',
    name: 'Matematika',
    english: 'Kinematika & Kalkulasi Laju',
    colorHex: 0x8b5cf6,
    badgeBg: 'bg-violet-500/20',
    badgeText: 'text-violet-300',
    accentBorder: 'border-violet-400',
    summary: 'Hubungan kecepatan, jarak, dan waktu (v = s/t), konversi satuan, serta geometri sudut lintasan.'
  }
};

export const LEARNING_MODES: { id: LearningMode; label: string; desc: string }[] = [
  { id: 'ALL_STEM', label: 'STEM Terpadu (S·T·E·M)', desc: 'Campuran seimbang soal Sains, Teknologi, Rekayasa, dan Matematika.' },
  { id: 'S', label: 'Fokus Sains (Fisika)', desc: 'Gaya, percepatan, aerodinamika, energi kinetik, dan gesekan.' },
  { id: 'T', label: 'Fokus Teknologi', desc: 'Sensor pintar, pengereman ABS, baterai EV, dan telemetri digital.' },
  { id: 'E', label: 'Fokus Rekayasa', desc: 'Desain bodi aerodinamis, struktur rangka, dan mekanika mesin.' },
  { id: 'M', label: 'Fokus Matematika', desc: 'Perhitungan cepat kecepatan, jarak tempuh, waktu kejar, dan rasio.' },
  { id: 'SPORTS_STEM', label: 'STEM & Olahraga Bulu Tangkis', desc: 'Sains, teknologi, dan matematika di balik kecepatan smash & kok bulu tangkis.' }
];

export const CAR_CATALOG: CarSpec[] = [
  {
    id: 'blue-thunder',
    name: 'Blue Thunder Sport',
    roleLabel: 'Keseimbangan Aerodinamis',
    colorHex: 0x0284c7,
    accentHex: 0x38bdf8,
    hexCss: '#0284c7',
    desc: 'Rasio massa-ke-daya optimal dengan koefisien hambatan udara rendah untuk kelincahan stabil di 3 jalur.',
    speedStat: 86,
    handlingStat: 90,
    turboStat: 88,
    baseSpeed: 42,
    laneLerpSpeed: 12,
    turboBonus: 26,
    massKg: 1320,
    dragCoeff: 0.28,
    engineForceN: 5400
  },
  {
    id: 'red-blaze',
    name: 'Red Blaze Coupe',
    roleLabel: 'Daya Dorong Maksimal',
    colorHex: 0xdc2626,
    accentHex: 0xf87171,
    hexCss: '#dc2626',
    desc: 'Gaya dorong mesin terbesar untuk akselerasi lintasan lurus dan dorongan turbo bertenaga tinggi.',
    speedStat: 95,
    handlingStat: 80,
    turboStat: 94,
    baseSpeed: 45,
    laneLerpSpeed: 10.5,
    turboBonus: 30,
    massKg: 1450,
    dragCoeff: 0.31,
    engineForceN: 6400
  },
  {
    id: 'yellow-bolt',
    name: 'Yellow Bolt GT',
    roleLabel: 'Sasis Ringan & Lincah',
    colorHex: 0xeab308,
    accentHex: 0xfef08a,
    hexCss: '#eab308',
    desc: 'Rangka serat karbon ringan (massa lebih kecil) sehingga gaya lateral belok bekerja jauh lebih responsif.',
    speedStat: 84,
    handlingStat: 96,
    turboStat: 86,
    baseSpeed: 41.5,
    laneLerpSpeed: 15,
    turboBonus: 25,
    massKg: 1160,
    dragCoeff: 0.26,
    engineForceN: 4950
  }
];

export const STEM_QUESTIONS: StemQuestion[] = [
  // SAINS (S)
  {
    id: 's1',
    pillar: 'S',
    topic: 'Hukum II Newton',
    formulaHint: 'F = m × a  →  a = F / m',
    question: 'Jika gaya dorong mesin (F) sebesar 6.000 N bekerja pada mobil sport bermassa 1.200 kg (abaikan gesekan), berapakah percepatannya?',
    options: ['3 m/s²', '4 m/s²', '5 m/s²', '6 m/s²'],
    correctIndex: 2,
    explanation: 'Berdasarkan Hukum II Newton, percepatan a = F / m = 6.000 N / 1.200 kg = 5 m/s².',
    realWorldConnection: 'Mobil balap dibuat ringan dengan serat karbon agar nilai percepatan (a) meningkat drastis pada daya mesin yang sama.'
  },
  {
    id: 's2',
    pillar: 'S',
    topic: 'Energi Kinetik',
    formulaHint: 'Ek = ½ × m × v²',
    question: 'Apabila kecepatan mobil sport meningkat menjadi 2 kali lipat dari semula, bagaimana perubahan energi kinetiknya?',
    options: ['Tetap sama', 'Menjadi 2 kali lipat', 'Menjadi 4 kali lipat', 'Menjadi 8 kali lipat'],
    correctIndex: 2,
    explanation: 'Energi kinetik sebanding dengan kuadrat kecepatan (v²). Jika v menjadi 2v, maka Ek menjadi (2)² = 4 kali lipat.',
    realWorldConnection: 'Inilah alasan jarak pengereman darurat bertambah 4 kali lebih panjang saat kecepatan mobil digandakan.'
  },
  {
    id: 's3',
    pillar: 'S',
    topic: 'Gaya Hambat Udara',
    formulaHint: 'Fd = ½ × ρ × v² × Cd × A',
    question: 'Mengapa bentuk bodi mobil sport dibuat melengkung rendah dan runcing di bagian depan?',
    options: [
      'Menambah massa kendaraan',
      'Memperkecil koefisien hambatan udara (drag)',
      'Menghilangkan gaya gravitasi bumi',
      'Memperbesar luas penampang depan'
    ],
    correctIndex: 1,
    explanation: 'Desain ramping menurunkan koefisien drag (Cd) dan luas penampang depan (A), sehingga udara mengalir mulus dan gaya hambat berkurang.',
    realWorldConnection: 'Pengujian terowongan angin (wind tunnel) membantu insinyur menurunkan Cd mobil sport hingga sekitar 0,26.'
  },
  {
    id: 's4',
    pillar: 'S',
    topic: 'Gaya Gesek & Ban',
    formulaHint: 'f_s = μ_s × N',
    question: 'Ketika mobil berpindah jalur secara mendadak di aspal kering, gaya apakah yang menahan ban agar tidak tergelincir ke samping?',
    options: ['Gaya magnetik aspal', 'Gaya gesek statis lateral ban', 'Gaya apung Archimedes', 'Gaya pegas kap mesin'],
    correctIndex: 1,
    explanation: 'Gaya gesek statis antara permukaan karet ban dan aspal bertindak sebagai gaya sentripetal yang membelokkan arah gerak mobil.',
    realWorldConnection: 'Alur ban membuang air saat hujan agar kontak langsung karet dengan aspal tetap terjaga.'
  },
  {
    id: 's5',
    pillar: 'S',
    topic: 'Aerodinamika Kok Bulu Tangkis',
    isSportsStem: true,
    formulaHint: 'Gaya hambat (Drag) ∝ v²',
    question: 'Mengapa kok bulu tangkis memiliki kerucut bulu angsa yang terbuka di belakang gabusnya?',
    options: [
      'Agar kok dapat memantul tinggi di lantai',
      'Menciptakan gaya hambat udara yang menstabilkan arah terbang kok',
      'Membuat massa kok menjadi di atas 50 gram',
      'Menghilangkan pengaruh gravitasi saat smash'
    ],
    correctIndex: 1,
    explanation: 'Bulu angsa menghasilkan hambatan udara (drag) simetris di belakang titik berat gabus, sehingga kok cepat berbalik lurus dan stabil saat meluncur.',
    realWorldConnection: 'Kecepatan awal smash bulu tangkis bisa mencapai >400 km/jam, namun drag udara melambatkannya tajam agar jatuh di dalam garis lapangan.'
  },

  // TEKNOLOGI (T)
  {
    id: 't1',
    pillar: 'T',
    topic: 'Anti-lock Braking System (ABS)',
    formulaHint: 'Sensor Kecepatan Roda → Modulator Tekanan Rem',
    question: 'Apa fungsi utama sensor kecepatan roda pada teknologi ABS (Anti-lock Braking System) saat pengemudi mengerem mendadak?',
    options: [
      'Mematikan mesin secara otomatis',
      'Mencegah roda terkunci total agar mobil tetap bisa dikemudikan',
      'Menambah tekanan angin ban saat melaju',
      'Mengaktifkan lampu sirine polisi'
    ],
    correctIndex: 1,
    explanation: 'ABS memantau putaran tiap roda dan memompa rem puluhan kali per detik agar roda tidak mengunci, menjaga traksi gesek statis dan kendali kemudi.',
    realWorldConnection: 'Tanpa ABS, roda yang terkunci mengalami gesekan kinetis yang jarak berhentinya lebih jauh dan mobil tak bisa berbelok.'
  },
  {
    id: 't2',
    pillar: 'T',
    topic: 'Sensor Radar & LiDAR',
    formulaHint: 'Jarak d = (c × Δt) / 2',
    question: 'Teknologi keselamatan mobil modern memakai sensor radar/LiDAR untuk mendeteksi barikade di depan. Bagaimana prinsip kerjanya?',
    options: [
      'Mengukur berat barikade menggunakan pegas',
      'Memancarkan gelombang dan menghitung waktu pantulannya kembali',
      'Merekam suara knalpot mobil di belakang',
      'Menggunakan termometer inframerah suhu aspal'
    ],
    correctIndex: 1,
    explanation: 'Radar memancarkan gelombang radio (atau laser pada LiDAR) dan menghitung waktu tempuh pantulan (time-of-flight) untuk menentukan jarak rintangan.',
    realWorldConnection: 'Prinsip yang sama digunakan pada sistem Automatic Emergency Braking (AEB) dan mobil otonom.'
  },
  {
    id: 't3',
    pillar: 'T',
    topic: 'Pengereman Regeneratif (EV)',
    formulaHint: 'Energi Kinetik → Energi Listrik',
    question: 'Pada mobil sport listrik/hibrida, teknologi Regenerative Braking bekerja dengan cara...',
    options: [
      'Membuang seluruh panas rem ke udara',
      'Mengubah energi kinetik pengereman kembali menjadi energi listrik ke baterai',
      'Menyuntikkan bensin tambahan saat mengerem',
      'Mengunci roda belakang permanen'
    ],
    correctIndex: 1,
    explanation: 'Motor listrik bertindak terbalik sebagai generator saat deselerasi, memanen energi gerak menjadi daya listrik untuk mengisi ulang baterai.',
    realWorldConnection: 'Mobil Formula E dan mobil listrik jalan raya dapat memulihkan hingga 20–30% energinya melalui pengereman regeneratif.'
  },
  {
    id: 't4',
    pillar: 'T',
    topic: 'Sensor Kecepatan & Hawk-Eye Bulu Tangkis',
    isSportsStem: true,
    formulaHint: 'Triangulasi Kamera Berkecepatan Tinggi',
    question: 'Dalam turnamen bulu tangkis BWF modern, teknologi kamera berkecepatan tinggi (Hawk-Eye) dimanfaatkan untuk...',
    options: [
      'Mengganti senar raket secara otomatis',
      'Melacak lintasan 3D kok secara presisi untuk menentukan bola masuk atau keluar',
      'Mengukur berat badan wasit sebelum laga',
      'Mengatur suhu lampu stadion'
    ],
    correctIndex: 1,
    explanation: 'Sistem Hawk-Eye memakai beberapa kamera berkecepatan tinggi untuk merekonstruksi lintasan 3D kok secara akurat dalam hitungan detik.',
    realWorldConnection: 'Teknologi pelacakan objek berkecepatan tinggi serupa juga dipakai dalam telemetri balap dan pengawasan lalu lintas.'
  },

  // REKAYASA / ENGINEERING (E)
  {
    id: 'e1',
    pillar: 'E',
    topic: 'Spoiler & Gaya Tekan (Downforce)',
    formulaHint: 'Prinsip Bernoulli terbalik (Sayap Terbalik)',
    question: 'Mengapa mobil sport memasang sayap belakang (rear spoiler) berbentuk airfoil terbalik?',
    options: [
      'Agar mobil bisa terbang ke atas saat ngebut',
      'Menciptakan gaya tekan ke bawah (downforce) agar cengkeraman ban meningkat',
      'Sebagai tempat menaruh barang bawaan',
      'Mengurangi kecepatan puncak agar irit'
    ],
    correctIndex: 1,
    explanation: 'Spoiler mengarahkan aliran udara ke atas sehingga udara menekan bagian belakang mobil ke bawah (downforce), meningkatkan gaya normal dan traksi ban.',
    realWorldConnection: 'Pada kecepatan tinggi, mobil F1 menghasilkan downforce lebih besar dari beratnya sendiri.'
  },
  {
    id: 'e2',
    pillar: 'E',
    topic: 'Zona Remuk (Crumple Zone)',
    formulaHint: 'Impuls I = F × Δt  →  F = Δp / Δt',
    question: 'Mengapa bagian depan sasis mobil modern direkayasa agar bisa ringsek (crumple zone) saat menabrak barikade?',
    options: [
      'Agar biaya perbaikan lebih mahal',
      'Memperpanjang waktu tumbukan (Δt) sehingga gaya benturan ke penumpang mengecil',
      'Supaya mobil terlihat lebih ramping setelah tabrakan',
      'Karena logam tidak bisa dibuat keras'
    ],
    correctIndex: 1,
    explanation: 'Dengan menyerap energi dan memperpanjang durasi tumbukan (Δt), gaya puncak (F = Δp/Δt) yang diterima kabin penumpang berkurang drastis.',
    realWorldConnection: 'Rekayasa keselamatan pasif ini menyelamatkan jutaan nyawa bersama sabuk pengaman dan airbag.'
  },
  {
    id: 'e3',
    pillar: 'E',
    topic: 'Rasio Gigi Transmisi',
    formulaHint: 'Torsi Output = Torsi Mesin × Rasio Gigi',
    question: 'Saat mobil berakselerasi dari posisi diam (kecepatan rendah), rasio gigi transmisi manakah yang paling tepat direkayasa untuk digunakan?',
    options: [
      'Gigi rendah (rasio besar) untuk menghasilkan torsi dorong maksimal',
      'Gigi tertinggi (overdrive) sejak kecepatan 0 km/jam',
      'Gigi mundur untuk mempercepat ke depan',
      'Posisi netral tanpa penghubung roda'
    ],
    correctIndex: 0,
    explanation: 'Gigi rendah memiliki rasio reduksi besar yang melipatgandakan torsi roda untuk mengatasi inersia diam dan mempercepat mobil dengan cepat.',
    realWorldConnection: 'Setelah melaju kencang, transmisi berpindah ke gigi tinggi agar putaran mesin (RPM) tetap efisien.'
  },
  {
    id: 'e4',
    pillar: 'E',
    topic: 'Rekayasa Material Raket Bulu Tangkis',
    isSportsStem: true,
    formulaHint: 'Rasio Kekuatan-terhadap-Berat (Strength-to-Weight)',
    question: 'Mengapa insinyur olahraga merancang rangka raket bulu tangkis modern dari komposit grafit/serat karbon, bukan besi pejal?',
    options: [
      'Karena serat karbon sangat berat sehingga mudah jatuh',
      'Karena sangat ringan namun kaku dan kuat menahan tarikan senar tinggi',
      'Agar raket mudah berkarat dan patah',
      'Supaya raket menghantarkan listrik statis'
    ],
    correctIndex: 1,
    explanation: 'Serat karbon memiliki rasio kekuatan terhadap berat yang sangat tinggi, membuat ayunan raket cepat sekaligus tahan tegangan senar >28 lbs.',
    realWorldConnection: 'Material komposit serat karbon yang sama digunakan pada bodi supercar dan sayap pesawat terbang.'
  },

  // MATEMATIKA (M)
  {
    id: 'm1',
    pillar: 'M',
    topic: 'Kecepatan, Jarak & Waktu',
    formulaHint: 't = s / v',
    question: 'Mobil sport melaju konstan 50 m/s menuju garis finis yang berjarak 1.000 meter. Berapa waktu yang diperlukan untuk mencapainya?',
    options: ['15 detik', '20 detik', '25 detik', '50 detik'],
    correctIndex: 1,
    explanation: 'Waktu tempuh t = s / v = 1.000 m / 50 m/s = 20 detik.',
    realWorldConnection: 'Perhitungan kinematika dasar ini dipakai untuk memprediksi waktu tiba (ETA) pada sistem navigasi GPS.'
  },
  {
    id: 'm2',
    pillar: 'M',
    topic: 'Kecepatan Relatif Pengejaran',
    formulaHint: 'v_relatif = v_polisi − v_pemain',
    question: 'Jarak polisi di belakangmu adalah 60 m. Kamu melaju 35 m/s sedangkan polisi mengejar 45 m/s. Dalam berapa detik polisi menyusulmu?',
    options: ['4 detik', '6 detik', '8 detik', '10 detik'],
    correctIndex: 1,
    explanation: 'Kecepatan relatif polisi mendekat = 45 − 35 = 10 m/s. Waktu menyusul t = 60 m / 10 m/s = 6 detik.',
    realWorldConnection: 'Konsep kecepatan relatif penting dalam sistem kendali jelajah adaptif (Adaptive Cruise Control) antar kendaraan.'
  },
  {
    id: 'm3',
    pillar: 'M',
    topic: 'Konversi Satuan Kecepatan',
    formulaHint: '1 m/s = 3,6 km/jam',
    question: 'Pada panel telemetri tercatat kecepatan mobil sport 40 m/s. Berapakah kecepatannya dalam satuan km/jam?',
    options: ['108 km/jam', '120 km/jam', '144 km/jam', '160 km/jam'],
    correctIndex: 2,
    explanation: 'Untuk mengubah m/s ke km/jam, kalikan dengan 3,6: 40 × 3,6 = 144 km/jam.',
    realWorldConnection: 'Insinyur menggunakan m/s dalam rumus fisika SI, lalu mengonversinya ke km/jam untuk speedometer pengemudi.'
  },
  {
    id: 'm4',
    pillar: 'M',
    topic: 'Jarak Tempuh Saat Turbo',
    formulaHint: 's = v × t',
    question: 'Saat Turbo aktif, kecepatan mobil menjadi 65 m/s selama 4 detik penuh. Berapa tambahan jarak yang berhasil ditempuh?',
    options: ['220 meter', '240 meter', '260 meter', '280 meter'],
    correctIndex: 2,
    explanation: 'Jarak s = v × t = 65 m/s × 4 s = 260 meter.',
    realWorldConnection: 'Menghitung jarak tempuh selama jeda reaksi membantu menentukan jarak aman berkendara di jalan tol.'
  },
  {
    id: 'm5',
    pillar: 'M',
    topic: 'Geometri Lapangan Bulu Tangkis',
    isSportsStem: true,
    formulaHint: 'Luas = Panjang × Lebar',
    question: 'Lapangan bulu tangkis ganda berukuran panjang 13,4 m dan lebar 6,1 m. Berapakah luas total area permainannya?',
    options: ['69,41 m²', '75,20 m²', '81,74 m²', '88,40 m²'],
    correctIndex: 2,
    explanation: 'Luas persegi panjang = 13,4 m × 6,1 m = 81,74 m².',
    realWorldConnection: 'Perhitungan luas standar BWF digunakan arsitek olahraga untuk merancang tata letak gedung olahraga (GOR).'
  }
];

export function filterQuestionsByMode(mode: LearningMode): StemQuestion[] {
  if (mode === 'ALL_STEM') return STEM_QUESTIONS;
  if (mode === 'SPORTS_STEM') {
    const sports = STEM_QUESTIONS.filter((q) => q.isSportsStem);
    const others = STEM_QUESTIONS.filter((q) => !q.isSportsStem);
    return [...sports, ...others];
  }
  return STEM_QUESTIONS.filter((q) => q.pillar === mode);
}

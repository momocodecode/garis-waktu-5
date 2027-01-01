// Sumber data kota tunggal (Single Source of Truth) untuk Garis Hidup
// 23 Lokasi Kelahiran (terbagi 6 wilayah Indonesia) + 6 Kota Studi Khusus (birthSelectable: false)
// Seluruh ID kota lama dipertahankan demi kompatibilitas 100% dengan save lama & modul eksisting.

export const INDONESIA_OVERVIEW_VIEWBOX = '0 0 400 176';

export const INDONESIA_REGIONS = [
  {
    id: 'sumatera',
    name: 'Sumatera',
    shortName: 'Sumatera',
    viewBox: '16 14 114 112',
    center: { x: 72, y: 72 }
  },
  {
    id: 'jawa',
    name: 'Jawa',
    shortName: 'Jawa',
    viewBox: '104 108 104 38',
    center: { x: 156, y: 127 }
  },
  {
    id: 'bali_nusra',
    name: 'Bali & Nusra',
    shortName: 'Bali & Nusra',
    viewBox: '196 118 104 46',
    center: { x: 248, y: 141 }
  },
  {
    id: 'kalimantan',
    name: 'Kalimantan',
    shortName: 'Kalimantan',
    viewBox: '134 32 98 82',
    center: { x: 182, y: 74 }
  },
  {
    id: 'sulawesi',
    name: 'Sulawesi',
    shortName: 'Sulawesi',
    viewBox: '216 38 76 86',
    center: { x: 254, y: 81 }
  },
  {
    id: 'maluku_papua',
    name: 'Maluku & Papua',
    shortName: 'Maluku & Papua',
    viewBox: '276 42 124 102',
    center: { x: 338, y: 92 }
  }
];

function computeCostLabel(costIndex) {
  if (costIndex >= 1.15) return 'Biaya Tinggi';
  if (costIndex >= 0.95) return 'Biaya Sedang';
  if (costIndex >= 0.75) return 'Biaya Hemat';
  return 'Biaya Sangat Hemat';
}

function tierToLegacyType(tier) {
  if (tier === 'metropolitan') return 'metro';
  if (tier === 'kota_besar') return 'kota';
  if (tier === 'kota_kecil') return 'kota_kecil';
  return 'desa';
}

function makeCity(def) {
  const costIndex = Number(def.costIndex ?? def.costIdx ?? 1.0);
  const tier = def.tier || 'kota_besar';
  const province = def.province || def.region || 'Indonesia';
  const description = def.description || def.summary || '';
  const costLabel = def.costLabel || computeCostLabel(costIndex);
  return {
    ...def,
    province,
    region: province,
    tier,
    type: def.type || tierToLegacyType(tier),
    costIndex,
    costIdx: costIndex,
    costLabel,
    description,
    summary: description,
    birthSelectable: def.birthSelectable !== false
  };
}

export const CITIES = [
  // =========================================================================
  // WILAYAH JAWA (9 lokasi kelahiran — termasuk semua ID lama)
  // =========================================================================
  makeCity({
    id: 'jakarta',
    name: 'Jakarta',
    province: 'DKI Jakarta',
    regionId: 'jawa',
    tier: 'metropolitan',
    umk: 5400000,
    costIndex: 1.35,
    costLabel: 'Biaya Tinggi',
    conservative: 38,
    eduBonus: 8, jobBonus: 14, bizBonus: 10, healthDelta: -1.4, stressDelta: 2.2, communityBonus: -1,
    talentBoost: { key: 'sosial', val: 6 },
    description: 'Pusat ekonomi dan jaringan nasional dengan ritme cepat serta persaingan ketat.',
    pros: [
      'Gaji dan UMK tertinggi se-Indonesia',
      'Lowongan korporat, media, dan kampus unggulan paling luas',
      'Pergaulan terbuka dan cepat mengikuti tren modern'
    ],
    cons: [
      'Biaya hidup paling mahal dengan indeks 1,35×',
      'Polusi udara dan kemacetan menggerus kesehatan & menambah stres',
      'Lingkungan lebih individualis sehingga reputasi kampung lambat tumbuh'
    ],
    mapPos: { x: 118, y: 120 },
    bannerTheme: {
      sky: 'dusk_metro',
      nature: 'skyline',
      landmark: 'monas',
      accentColor: '#FFD43B',
      ambient: 'traffic_lights'
    }
  }),
  makeCity({
    id: 'surabaya',
    name: 'Surabaya',
    province: 'Jawa Timur',
    regionId: 'jawa',
    tier: 'metropolitan',
    umk: 4950000,
    costIndex: 1.2,
    costLabel: 'Biaya Tinggi',
    conservative: 46,
    eduBonus: 6, jobBonus: 10, bizBonus: 12, healthDelta: -1.0, stressDelta: 1.6, communityBonus: 0,
    talentBoost: { key: 'keterampilan', val: 6 },
    description: 'Kota niaga dan industri terbesar di timur Jawa dengan etos kerja tegas.',
    pros: [
      'Peluang bisnis, dagang, dan industri sangat kuat',
      'UMK tinggi dengan akses kampus negeri papan atas',
      'Warga lugas dan jaringan usaha cepat terbentuk'
    ],
    cons: [
      'Biaya hidup tinggi dan suhu pesisir cukup melelahkan',
      'Persaingan kerja ketat di sektor formal',
      'Tekanan stres kerja cukup terasa setiap tahun'
    ],
    mapPos: { x: 188, y: 125 },
    bannerTheme: {
      sky: 'warm_day',
      nature: 'harbor',
      landmark: 'tugu_pahlawan',
      accentColor: '#FF8A3D',
      ambient: 'harbor_birds'
    }
  }),
  makeCity({
    id: 'bandung',
    name: 'Bandung',
    province: 'Jawa Barat',
    regionId: 'jawa',
    tier: 'kota_besar',
    umk: 4480000,
    costIndex: 1.12,
    costLabel: 'Biaya Sedang',
    conservative: 48,
    eduBonus: 7, jobBonus: 6, bizBonus: 9, healthDelta: 0.2, stressDelta: 0.6, communityBonus: 1,
    talentBoost: { key: 'seni', val: 8 },
    description: 'Kota kreatif, mode, dan pendidikan tinggi dengan udara pegunungan yang sejuk.',
    pros: [
      'Lingkungan kreatif kuat untuk bakat seni, kuliner, dan desain',
      'Akses kampus ternama dan komunitas anak muda aktif',
      'Udara lebih sejuk dibanding kota pesisir'
    ],
    cons: [
      'Biaya gaya hidup dan nongkrong mudah membengkak',
      'Upah tidak setinggi Jakarta meski persaingan padat',
      'Kemacetan akhir pekan perlahan menambah stres'
    ],
    mapPos: { x: 128, y: 128 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'hills',
      landmark: 'gedung_sate',
      accentColor: '#74C0FC',
      ambient: 'drifting_mist'
    }
  }),
  makeCity({
    id: 'yogyakarta',
    name: 'Yogyakarta',
    province: 'DI Yogyakarta',
    regionId: 'jawa',
    tier: 'kota_besar',
    umk: 2650000,
    costIndex: 0.88,
    costLabel: 'Biaya Hemat',
    conservative: 52,
    hasKeraton: true,
    eduBonus: 12, jobBonus: -2, bizBonus: 4, healthDelta: 0.5, stressDelta: -0.6, communityBonus: 2,
    talentBoost: { key: 'bahasa', val: 8 },
    description: 'Kota pelajar dan budaya keraton yang hangat, hemat, tetapi bergaji lokal kecil.',
    pros: [
      'Bonus terbesar untuk akses belajar, literasi, dan akademik',
      'Biaya makan dan tinggal relatif ramah kantong',
      'Kehidupan budaya dan guyub warga menenangkan stres'
    ],
    cons: [
      'UMK rendah sehingga sulit cepat menabung jika kerja lokal',
      'Lowongan korporat besar terbatas sehingga sering memicu merantau',
      'Gengsi sosial akademik cukup terasa'
    ],
    mapPos: { x: 156, y: 134 },
    bannerTheme: {
      sky: 'golden_hour',
      nature: 'volcano',
      landmark: 'tugu_jogja',
      accentColor: '#FFD43B',
      ambient: 'lantern_glow'
    }
  }),
  makeCity({
    id: 'semarang',
    name: 'Semarang',
    province: 'Jawa Tengah',
    regionId: 'jawa',
    tier: 'kota_besar',
    umk: 3450000,
    costIndex: 0.98,
    costLabel: 'Biaya Sedang',
    conservative: 50,
    eduBonus: 5, jobBonus: 5, bizBonus: 6, healthDelta: -0.4, stressDelta: 0.4, communityBonus: 1,
    talentBoost: { key: 'logika', val: 5 },
    description: 'Ibu kota pesisir yang seimbang antara biaya hidup, stabilitas kerja, dan pelabuhan.',
    pros: [
      'Biaya hidup seimbang mendekati rata-rata nasional',
      'Peluang kerja stabil di jalur industri, logistik, dan ASN',
      'Tempo kota tidak sekeras Jakarta atau Surabaya'
    ],
    cons: [
      'Peluang karier bergaji sangat tinggi tidak seluas Jakarta',
      'Cuaca panas dan rob musiman sedikit mengganggu kesehatan',
      'Pertumbuhan jejaring kreatif cenderung lebih lambat'
    ],
    mapPos: { x: 154, y: 122 },
    bannerTheme: {
      sky: 'coastal_day',
      nature: 'harbor',
      landmark: 'lawang_sewu',
      accentColor: '#FF6B6B',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'madiun',
    name: 'Madiun',
    province: 'Jawa Timur',
    regionId: 'jawa',
    tier: 'kota_kecil',
    umk: 2420000,
    costIndex: 0.78,
    costLabel: 'Biaya Hemat',
    conservative: 58,
    eduBonus: 1, jobBonus: -4, bizBonus: 2, healthDelta: 0.9, stressDelta: -1.4, communityBonus: 3,
    talentBoost: { key: 'olahraga', val: 5 },
    description: 'Kota kecil tenang dengan biaya hidup hemat dan ikatan tetangga yang akrab.',
    pros: [
      'Biaya hidup jauh lebih murah dengan indeks 0,78×',
      'Tingkat stres rendah dan kualitas istirahat lebih baik',
      'Lingkungan guyub mendukung reputasi kampung'
    ],
    cons: [
      'UMK kecil membatasi tabungan awal bila tidak merantau',
      'Pilihan kampus unggulan dan karier spesialis terbatas',
      'Norma sosial lebih ketat dan cepat jadi bahan perbincangan'
    ],
    mapPos: { x: 170, y: 132 },
    bannerTheme: {
      sky: 'sunny_calm',
      nature: 'fields',
      landmark: 'alun_madiun',
      accentColor: '#FFD43B',
      ambient: 'drifting_clouds'
    }
  }),
  makeCity({
    id: 'denpasar',
    name: 'Denpasar',
    province: 'Bali',
    regionId: 'bali_nusra',
    tier: 'kota_besar',
    umk: 3300000,
    costIndex: 1.08,
    costLabel: 'Biaya Sedang',
    conservative: 54,
    isBali: true,
    eduBonus: 3, jobBonus: 4, bizBonus: 11, healthDelta: 0.3, stressDelta: 0.2, communityBonus: 2,
    talentBoost: { key: 'musik', val: 7 },
    description: 'Kota budaya dan gerbang pariwisata dunia dengan tradisi adat banjar yang kuat.',
    pros: [
      'Peluang usaha jasa, pariwisata, dan ekonomi kreatif tinggi',
      'Eksposur budaya serta seni mendukung bakat musik & tradisi',
      'Solidaritas banjar dan lingkungan sosial sangat erat'
    ],
    cons: [
      'Biaya hidup naik karena arus wisata dengan indeks 1,08×',
      'Aturan adat dan kasta lokal bisa memperketat restu keluarga',
      'Rentan guncangan saat sektor pariwisata lesu'
    ],
    mapPos: { x: 210, y: 134 },
    bannerTheme: {
      sky: 'sunset_bali',
      nature: 'beach_palm',
      landmark: 'pura_gapura',
      accentColor: '#FF922B',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'medan',
    name: 'Medan',
    province: 'Sumatera Utara',
    regionId: 'sumatera',
    tier: 'metropolitan',
    umk: 4000000,
    costIndex: 1.05,
    costLabel: 'Biaya Sedang',
    conservative: 56,
    eduBonus: 3, jobBonus: 7, bizBonus: 10, healthDelta: -0.9, stressDelta: 1.4, communityBonus: 1,
    talentBoost: { key: 'sosial', val: 6 },
    description: 'Kota dagang besar Sumatera dengan karakter warga tegas dan daya tahan tinggi.',
    pros: [
      'UMK cukup kuat dengan biaya lebih rendah dari Jakarta',
      'Jaringan niaga dan wirausaha lintas daerah berkembang pesat',
      'Melatih ketegasan dan keberanian bersosialisasi'
    ],
    cons: [
      'Kemacetan dan polusi menambah stres & beban kesehatan',
      'Persaingan bisnis dan gaya hidup kota cukup keras',
      'Akses kampus papan atas nasional lebih jauh dibanding Jawa'
    ],
    mapPos: { x: 54, y: 42 },
    bannerTheme: {
      sky: 'warm_day',
      nature: 'palm_city',
      landmark: 'istana_maimun',
      accentColor: '#FCC419',
      ambient: 'drifting_clouds'
    }
  }),
  makeCity({
    id: 'makassar',
    name: 'Makassar',
    province: 'Sulawesi Selatan',
    regionId: 'sulawesi',
    tier: 'kota_besar',
    umk: 3880000,
    costIndex: 1.02,
    costLabel: 'Biaya Sedang',
    conservative: 60,
    eduBonus: 4, jobBonus: 5, bizBonus: 9, healthDelta: -0.3, stressDelta: 0.6, communityBonus: 2,
    talentBoost: { key: 'olahraga', val: 6 },
    description: 'Gerbang timur Indonesia dengan tradisi maritim, dagang, dan rasa harga diri kuat.',
    pros: [
      'Pusat perdagangan dan peluang karier utama Indonesia timur',
      'UMK solid dengan biaya hidup masih masuk akal',
      'Ikatan keluarga dan solidaritas kedaerahan sangat kuat'
    ],
    cons: [
      'Norma keluarga relatif ketat soal pilihan hidup & restu',
      'Eksposur industri teknologi besar masih lebih kecil',
      'Panas pesisir dan lalu lintas kota sedikit menekan energi'
    ],
    mapPos: { x: 234, y: 106 },
    bannerTheme: {
      sky: 'sunset_bali',
      nature: 'sea',
      landmark: 'phinisi_losari',
      accentColor: '#FF6B6B',
      ambient: 'sail_boats'
    }
  }),
  makeCity({
    id: 'desa_jatim',
    name: 'Desa Sumberrejo',
    province: 'Jawa Timur',
    regionId: 'jawa',
    tier: 'pedesaan',
    umk: 2150000,
    costIndex: 0.65,
    costLabel: 'Biaya Sangat Hemat',
    conservative: 74,
    eduBonus: -6, jobBonus: -10, bizBonus: -3, healthDelta: 1.6, stressDelta: -2.2, communityBonus: 4,
    talentBoost: { key: 'keterampilan', val: 7 },
    description: 'Desa agraris asri di Jawa Timur dengan biaya super hemat dan hamparan sawah luas.',
    pros: [
      'Biaya hidup sangat murah dengan indeks 0,65×',
      'Udara bersih, sehat alami, dan stres sangat rendah',
      'Gotong royong kuat dan cepat dipercaya warga'
    ],
    cons: [
      'UMK rendah dan lapangan kerja formal sangat jarang',
      'Akses les, sekolah favorit, dan fasilitas kesehatan terbatas',
      'Lingkungan sangat konservatif dan cepat menilai pilihan berbeda'
    ],
    mapPos: { x: 178, y: 123 },
    bannerTheme: {
      sky: 'sunny_calm',
      nature: 'sawah',
      landmark: 'sawah_sumberrejo',
      accentColor: '#69DB7C',
      ambient: 'birds_clouds'
    }
  }),
  makeCity({
    id: 'desa_jateng',
    name: 'Desa Kalibening',
    province: 'Jawa Tengah',
    regionId: 'jawa',
    tier: 'pedesaan',
    umk: 2050000,
    costIndex: 0.62,
    costLabel: 'Biaya Sangat Hemat',
    conservative: 76,
    eduBonus: -7, jobBonus: -11, bizBonus: -4, healthDelta: 1.8, stressDelta: -2.4, communityBonus: 4,
    talentBoost: { key: 'keterampilan', val: 6 },
    description: 'Desa pegunungan sejuk dengan ritme tenang dan kehangatan kekerabatan.',
    pros: [
      'Biaya hidup termurah dengan indeks 0,62× sejak awal',
      'Kesehatan fisik dan ketenangan batin paling terjaga',
      'Rasa kekeluargaan erat dan sangat suportif secara moral'
    ],
    cons: [
      'Gaji lokal paling kecil sehingga sering merantau untuk karier besar',
      'Akses pendidikan tinggi dan pelatihan modern minim',
      'Pandangan tradisional kuat dan menuntut kepatuhan norma'
    ],
    mapPos: { x: 143, y: 129 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'highland',
      landmark: 'gunung_kalibening',
      accentColor: '#96F2D7',
      ambient: 'drifting_mist'
    }
  }),

  // =========================================================================
  // EKSPANSI 12 KOTA KELAHIRAN BARU (TOTAL 23 LOKASI KELAHIRAN)
  // =========================================================================
  makeCity({
    id: 'malang',
    name: 'Malang',
    province: 'Jawa Timur',
    regionId: 'jawa',
    tier: 'kota_besar',
    umk: 3450000,
    costIndex: 0.86,
    costLabel: 'Biaya Hemat',
    conservative: 50,
    eduBonus: 9, jobBonus: 2, bizBonus: 6, healthDelta: 0.6, stressDelta: -0.5, communityBonus: 2,
    talentBoost: { key: 'logika', val: 6 },
    description: 'Kota pelajar berhawa sejuk di kaki pegunungan Jawa Timur dengan atmosfer kampus hidup.',
    pros: [
      'Ekosistem kampus besar dan udara pegunungan yang sejuk',
      'Biaya kos dan makan mahasiswa ramah kantong (indeks 0,86×)',
      'Komunitas kreatif, olahraga, dan mahasiswa sangat aktif'
    ],
    cons: [
      'Upah lokal menengah dibanding metropolitan pesisir',
      'Kemacetan kawasan wisata terasa pada akhir pekan',
      'Lowongan korporat besar terpusat di Surabaya atau Jakarta'
    ],
    mapPos: { x: 187, y: 136 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'mountains',
      landmark: 'tugu_malang',
      accentColor: '#51CF66',
      ambient: 'drifting_clouds'
    }
  }),
  makeCity({
    id: 'padang',
    name: 'Padang',
    province: 'Sumatera Barat',
    regionId: 'sumatera',
    tier: 'kota_besar',
    umk: 2950000,
    costIndex: 0.84,
    costLabel: 'Biaya Hemat',
    conservative: 64,
    eduBonus: 5, jobBonus: 1, bizBonus: 7, healthDelta: 0.3, stressDelta: -0.2, communityBonus: 2,
    talentBoost: { key: 'bahasa', val: 6 },
    description: 'Kota pesisir Sumatera Barat bertradisi adat Minang, literasi kuat, dan budaya merantau.',
    pros: [
      'Biaya hidup terjangkau dengan kuliner lokal yang kaya',
      'Tradisi akademik, debat, dan kewirausahaan sangat kuat',
      'Jejaring perantau Minang membuka peluang usaha luas'
    ],
    cons: [
      'Norma adat dan keluarga relatif ketat soal pilihan hidup',
      'Lowongan korporat skala nasional lebih terbatas',
      'UMK lokal menengah sehingga banyak warga memilih merantau'
    ],
    mapPos: { x: 64, y: 82 },
    bannerTheme: {
      sky: 'coastal_dusk',
      nature: 'coast_hills',
      landmark: 'rumah_gadang',
      accentColor: '#FFD43B',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'palembang',
    name: 'Palembang',
    province: 'Sumatera Selatan',
    regionId: 'sumatera',
    tier: 'kota_besar',
    umk: 3820000,
    costIndex: 0.96,
    costLabel: 'Biaya Sedang',
    conservative: 56,
    eduBonus: 4, jobBonus: 6, bizBonus: 8, healthDelta: -0.3, stressDelta: 0.5, communityBonus: 2,
    talentBoost: { key: 'olahraga', val: 6 },
    description: 'Kota sejarah Sungai Musi dan Jembatan Ampera yang aktif di sektor energi serta niaga.',
    pros: [
      'UMK cukup kompetitif dengan biaya hidup masih terkendali',
      'Peluang kerja kuat di energi, logistik sungai, dan perdagangan',
      'Tradisi olahraga dan solidaritas warga kota cukup hidup'
    ],
    cons: [
      'Cuaca lembap dan kabut musiman kadang mengganggu kesehatan',
      'Akses jaringan industri teknologi masih lebih kecil dari Jawa',
      'Kepadatan lalu lintas jembatan meningkat pada jam kerja'
    ],
    mapPos: { x: 95, y: 95 },
    bannerTheme: {
      sky: 'sunset_river',
      nature: 'river',
      landmark: 'jembatan_ampera',
      accentColor: '#FF595E',
      ambient: 'river_boats'
    }
  }),
  makeCity({
    id: 'batam',
    name: 'Batam',
    province: 'Kepulauan Riau',
    regionId: 'sumatera',
    tier: 'kota_besar',
    umk: 4980000,
    costIndex: 1.18,
    costLabel: 'Biaya Tinggi',
    conservative: 45,
    eduBonus: 4, jobBonus: 11, bizBonus: 10, healthDelta: -0.5, stressDelta: 1.1, communityBonus: 0,
    talentBoost: { key: 'keterampilan', val: 7 },
    description: 'Kota industri maritim dan perdagangan bebas di gerbang Selat Malaka dekat Singapura.',
    pros: [
      'UMK sangat tinggi untuk sektor manufaktur, galangan, dan elektronik',
      'Akses langsung ke jalur perdagangan dan karier internasional',
      'Lingkungan perantau beragam membuat warga cepat adaptif'
    ],
    cons: [
      'Biaya hidup pesisir cukup tinggi dengan indeks 1,18×',
      'Ritme kerja kawasan industri padat dan cukup melelahkan',
      'Pilihan kampus riset besar lokal belum seluas Pulau Jawa'
    ],
    mapPos: { x: 99, y: 65 },
    bannerTheme: {
      sky: 'twilight_sea',
      nature: 'sea',
      landmark: 'jembatan_barelang',
      accentColor: '#4DABF7',
      ambient: 'sea_lights'
    }
  }),
  makeCity({
    id: 'mataram',
    name: 'Mataram',
    province: 'Nusa Tenggara Barat',
    regionId: 'bali_nusra',
    tier: 'kota_kecil',
    umk: 2850000,
    costIndex: 0.85,
    costLabel: 'Biaya Hemat',
    conservative: 64,
    eduBonus: 2, jobBonus: -1, bizBonus: 7, healthDelta: 0.7, stressDelta: -0.9, communityBonus: 3,
    talentBoost: { key: 'olahraga', val: 6 },
    description: 'Ibu kota Pulau Lombok yang asri di kaki Rinjani dengan pesona pantai dan pariwisata tumbuh.',
    pros: [
      'Biaya hidup bersahabat dengan kualitas udara pesisir terjaga',
      'Sektor pariwisata dan ekonomi kreatif Lombok terus berkembang',
      'Ikatan kekeluargaan dan ketenangan ritme kota mengurangi stres'
    ],
    cons: [
      'UMK lokal masih menengah ke bawah',
      'Pilihan industri korporat besar di dalam pulau terbatas',
      'Norma tradisi setempat cukup kuat dalam urusan keluarga'
    ],
    mapPos: { x: 223, y: 136 },
    bannerTheme: {
      sky: 'coastal_day',
      nature: 'volcano_sea',
      landmark: 'rinjani_pantai',
      accentColor: '#38D9A9',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'kupang',
    name: 'Kupang',
    province: 'Nusa Tenggara Timur',
    regionId: 'bali_nusra',
    tier: 'kota_kecil',
    umk: 2450000,
    costIndex: 0.82,
    costLabel: 'Biaya Hemat',
    conservative: 62,
    eduBonus: 1, jobBonus: -3, bizBonus: 4, healthDelta: 0.5, stressDelta: -1.0, communityBonus: 3,
    talentBoost: { key: 'musik', val: 7 },
    description: 'Kota pesisir selatan berlangit cerah dengan budaya musik kuat dan keramahan warga timur.',
    pros: [
      'Biaya hidup hemat dengan hubungan bertetangga sangat hangat',
      'Bakat musik, vokal, dan kebersamaan komunitas tumbuh alami',
      'Ritme kota tenang sehingga tingkat stres harian lebih rendah'
    ],
    cons: [
      'UMK relatif kecil dan sektor kerja formal masih terbatas',
      'Cuaca terik dan musim kemarau panjang cukup menguras stamina',
      'Jarak ke pusat industri besar menuntut biaya rantau lebih tinggi'
    ],
    mapPos: { x: 274, y: 150 },
    bannerTheme: {
      sky: 'sunny_bright',
      nature: 'savanna_sea',
      landmark: 'pesisir_kupang',
      accentColor: '#FFA94D',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'balikpapan',
    name: 'Balikpapan',
    province: 'Kalimantan Timur',
    regionId: 'kalimantan',
    tier: 'kota_besar',
    umk: 3700000,
    costIndex: 1.12,
    costLabel: 'Biaya Sedang',
    conservative: 48,
    eduBonus: 4, jobBonus: 9, bizBonus: 9, healthDelta: 0.2, stressDelta: 0.4, communityBonus: 1,
    talentBoost: { key: 'keterampilan', val: 7 },
    description: 'Kota minyak bersih dan tertata di pesisir timur Kalimantan yang menjadi gerbang ekonomi baru.',
    pros: [
      'Peluang kerja tinggi di sektor energi, teknik, dan logistik',
      'Tata kota bersih dengan kualitas lingkungan yang terawat',
      'Pertumbuhan ekonomi regional mendorong peluang usaha jasa'
    ],
    cons: [
      'Biaya kebutuhan pokok lebih mahal dibanding kota di Jawa',
      'Persaingan masuk perusahaan energi menuntut keahlian tinggi',
      'Pilihan kampus lokal tidak sebanyak kota pelajar Jawa'
    ],
    mapPos: { x: 205, y: 80 },
    bannerTheme: {
      sky: 'twilight_sea',
      nature: 'bay',
      landmark: 'kilang_balikpapan',
      accentColor: '#FFD43B',
      ambient: 'harbor_lights'
    }
  }),
  makeCity({
    id: 'banjarmasin',
    name: 'Banjarmasin',
    province: 'Kalimantan Selatan',
    regionId: 'kalimantan',
    tier: 'kota_besar',
    umk: 3580000,
    costIndex: 0.94,
    costLabel: 'Biaya Hemat',
    conservative: 62,
    eduBonus: 3, jobBonus: 4, bizBonus: 8, healthDelta: 0.1, stressDelta: -0.3, communityBonus: 3,
    talentBoost: { key: 'sosial', val: 6 },
    description: 'Kota Seribu Sungai dengan tradisi niaga pasar terapung dan ikatan sosial Banjar yang erat.',
    pros: [
      'Budaya dagang sungai menumbuhkan insting niaga sejak dini',
      'UMK cukup baik dengan biaya hidup masih relatif hemat',
      'Solidaritas warga dan kegiatan keagamaan sangat guyub'
    ],
    cons: [
      'Pasang surut sungai dan kelembapan menuntut adaptasi fisik',
      'Jalur karier teknologi atau kreatif spesialis masih terbatas',
      'Norma sosial keluarga cenderung tradisional'
    ],
    mapPos: { x: 187, y: 98 },
    bannerTheme: {
      sky: 'golden_hour',
      nature: 'river',
      landmark: 'pasar_terapung',
      accentColor: '#FF922B',
      ambient: 'river_boats'
    }
  }),
  makeCity({
    id: 'pontianak',
    name: 'Pontianak',
    province: 'Kalimantan Barat',
    regionId: 'kalimantan',
    tier: 'kota_besar',
    umk: 3020000,
    costIndex: 0.92,
    costLabel: 'Biaya Hemat',
    conservative: 54,
    eduBonus: 3, jobBonus: 3, bizBonus: 8, healthDelta: -0.1, stressDelta: -0.2, communityBonus: 2,
    talentBoost: { key: 'sosial', val: 6 },
    description: 'Kota Khatulistiwa di tepi Sungai Kapuas dengan keberagaman budaya dan geliat niaga lintas batas.',
    pros: [
      'Biaya hidup terjangkau dengan kuliner dan perdagangan lintas budaya',
      'Jejaring usaha lintas daerah berkembang di tepi Sungai Kapuas',
      'Ritme kota relatif bersahabat dibanding kota metropolitan'
    ],
    cons: [
      'Suhu khatulistiwa terik sepanjang tahun',
      'UMK menengah sehingga tabungan awal tumbuh bertahap',
      'Akses ke industri korporat besar memerlukan merantau'
    ],
    mapPos: { x: 148, y: 74 },
    bannerTheme: {
      sky: 'sunny_bright',
      nature: 'river',
      landmark: 'tugu_khatulistiwa',
      accentColor: '#FFD43B',
      ambient: 'sun_rays'
    }
  }),
  makeCity({
    id: 'manado',
    name: 'Manado',
    province: 'Sulawesi Utara',
    regionId: 'sulawesi',
    tier: 'kota_besar',
    umk: 3820000,
    costIndex: 1.04,
    costLabel: 'Biaya Sedang',
    conservative: 46,
    eduBonus: 4, jobBonus: 4, bizBonus: 8, healthDelta: 0.5, stressDelta: -0.4, communityBonus: 2,
    talentBoost: { key: 'musik', val: 7 },
    description: 'Kota pesisir utara Sulawesi berpanorama teluk dan laut Bunaken dengan budaya ramah terbuka.',
    pros: [
      'UMK solid dengan peluang pariwisata bahari dan kuliner tinggi',
      'Lingkungan pergaulan terbuka, hangat, dan kaya tradisi musik',
      'Udara pesisir segar dengan kualitas hidup cukup seimbang'
    ],
    cons: [
      'Biaya barang kiriman dan gaya hidup sedikit di atas rata-rata',
      'Pilihan sektor industri manufaktur besar terbatas',
      'Jarak penerbangan ke pusat korporat Jawa cukup jauh'
    ],
    mapPos: { x: 268, y: 54 },
    bannerTheme: {
      sky: 'coastal_day',
      nature: 'volcano_sea',
      landmark: 'jembatan_soekarno',
      accentColor: '#4DABF7',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'ambon',
    name: 'Ambon',
    province: 'Maluku',
    regionId: 'maluku_papua',
    tier: 'kota_kecil',
    umk: 3180000,
    costIndex: 0.96,
    costLabel: 'Biaya Sedang',
    conservative: 56,
    eduBonus: 2, jobBonus: 0, bizBonus: 5, healthDelta: 0.6, stressDelta: -0.8, communityBonus: 3,
    talentBoost: { key: 'musik', val: 8 },
    description: 'Kota Musik di tepi Teluk Ambon yang kental dengan persaudaraan pela gandong dan budaya bahari.',
    pros: [
      'Bonus bakat musik dan seni suara paling kuat di kawasan timur',
      'Ikatan persaudaraan warga erat dan lingkungan teluk menenangkan',
      'Peluang kerja di sektor kelautan, jasa, dan pemerintahan daerah'
    ],
    cons: [
      'Biaya logistik antarpulau membuat harga barang tertentu tinggi',
      'Lapangan kerja swasta berskala besar masih terbatas',
      'Akses ke kampus spesialis luar pulau memerlukan biaya transportasi tinggi'
    ],
    mapPos: { x: 298, y: 92 },
    bannerTheme: {
      sky: 'coastal_day',
      nature: 'bay_hills',
      landmark: 'gong_perdamaian',
      accentColor: '#FFD43B',
      ambient: 'shimmer_water'
    }
  }),
  makeCity({
    id: 'jayapura',
    name: 'Jayapura',
    province: 'Papua',
    regionId: 'maluku_papua',
    tier: 'kota_besar',
    umk: 4280000,
    costIndex: 1.24,
    costLabel: 'Biaya Tinggi',
    conservative: 52,
    eduBonus: 2, jobBonus: 6, bizBonus: 7, healthDelta: 0.4, stressDelta: -0.3, communityBonus: 3,
    talentBoost: { key: 'olahraga', val: 8 },
    description: 'Kota teluk dan perbukitan hijau di ujung timur Indonesia dengan energi olahraga serta solidaritas kuat.',
    pros: [
      'UMK tinggi dengan prospek karier pemerintahan dan proyek pembangunan',
      'Bonus bakat olahraga dan ketahanan fisik paling unggul',
      'Panorama teluk serta alam pegunungan menjaga semangat hidup'
    ],
    cons: [
      'Biaya hidup dan logistik tinggi dengan indeks 1,24×',
      'Jarak sangat jauh dari pusat pendidikan tinggi Pulau Jawa',
      'Pilihan sektor swasta korporat nasional belum sebanyak barat Indonesia'
    ],
    mapPos: { x: 380, y: 84 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'bay_mountains',
      landmark: 'jembatan_youtefa',
      accentColor: '#FF595E',
      ambient: 'shimmer_water'
    }
  }),

  // =========================================================================
  // KOTA TUJUAN STUDI & BOARDING KHUSUS (birthSelectable: false)
  // =========================================================================
  makeCity({
    id: 'serpong',
    name: 'Serpong',
    province: 'Banten',
    regionId: 'jawa',
    tier: 'kota_besar',
    birthSelectable: false,
    umk: 4900000,
    costIndex: 1.24,
    costLabel: 'Biaya Tinggi',
    conservative: 44,
    eduBonus: 10, jobBonus: 10, bizBonus: 8, healthDelta: -0.6, stressDelta: 1.2, communityBonus: 0,
    talentBoost: { key: 'logika', val: 6 },
    description: 'Kawasan satelit pendidikan modern di barat Jakarta dengan akses kampus dan madrasah unggulan.',
    pros: [
      'Konsentrasi sekolah unggulan, asrama nasional, dan kampus swasta modern',
      'Akses mudah ke ekosistem industri dan teknologi Jabodetabek',
      'Fasilitas olahraga dan komunitas pelajar sangat lengkap'
    ],
    cons: [
      'Biaya kos dan gaya hidup cukup tinggi dengan indeks 1,24×',
      'Lalu lintas komuter padat pada jam sibuk',
      'Suasana kawasan modern cenderung cepat dan kompetitif'
    ],
    mapPos: { x: 114, y: 121 },
    bannerTheme: {
      sky: 'dusk_metro',
      nature: 'skyline',
      landmark: 'monas',
      accentColor: '#74C0FC',
      ambient: 'traffic_lights'
    }
  }),
  makeCity({
    id: 'bogor',
    name: 'Bogor',
    province: 'Jawa Barat',
    regionId: 'jawa',
    tier: 'kota_besar',
    birthSelectable: false,
    umk: 4820000,
    costIndex: 1.04,
    costLabel: 'Biaya Sedang',
    conservative: 50,
    eduBonus: 8, jobBonus: 4, bizBonus: 6, healthDelta: 0.4, stressDelta: 0.3, communityBonus: 1,
    talentBoost: { key: 'keterampilan', val: 6 },
    description: 'Kota hujan hijau berudara sejuk tempat kampus riset pertanian dan sains nasional IPB berada.',
    pros: [
      'Lingkungan belajar hijau dan biaya tinggal lebih hemat dari Jakarta',
      'Dekat pusat riset pangan, sains, dan biologi nasional',
      'Udara sejuk mendukung fokus studi'
    ],
    cons: [
      'Curah hujan tinggi dan kemacetan menuju jalur Jakarta',
      'Lowongan korporat besar terpusat di ibu kota',
      'Mobilitas komuter antarkota memakan waktu'
    ],
    mapPos: { x: 121, y: 125 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'hills',
      landmark: 'gedung_sate',
      accentColor: '#51CF66',
      ambient: 'drifting_mist'
    }
  }),
  makeCity({
    id: 'solo',
    name: 'Boyolali & Solo',
    province: 'Jawa Tengah',
    regionId: 'jawa',
    tier: 'kota_besar',
    birthSelectable: false,
    umk: 2350000,
    costIndex: 0.80,
    costLabel: 'Biaya Hemat',
    conservative: 56,
    eduBonus: 6, jobBonus: -1, bizBonus: 4, healthDelta: 0.6, stressDelta: -0.8, communityBonus: 2,
    talentBoost: { key: 'bahasa', val: 5 },
    description: 'Kawasan budaya Jawa yang ramah dan terjangkau di jalur Solo dan Boyolali.',
    pros: [
      'Biaya makan dan kos sangat bersahabat dengan indeks 0,80×',
      'Suasana tenang mendukung fokus belajar',
      'Kehidupan budaya dan kuliner tradisional sangat akrab'
    ],
    cons: [
      'UMK relatif kecil dibanding kota besar pesisir',
      'Pilihan korporat multinasional terbatas',
      'Ritme ekonomi lokal berkembang lebih kalem'
    ],
    mapPos: { x: 162, y: 131 },
    bannerTheme: {
      sky: 'golden_hour',
      nature: 'volcano',
      landmark: 'tugu_jogja',
      accentColor: '#FFD43B',
      ambient: 'lantern_glow'
    }
  }),
  makeCity({
    id: 'magelang',
    name: 'Magelang',
    province: 'Jawa Tengah',
    regionId: 'jawa',
    tier: 'kota_kecil',
    birthSelectable: false,
    umk: 2300000,
    costIndex: 0.78,
    costLabel: 'Biaya Hemat',
    conservative: 58,
    eduBonus: 6, jobBonus: -3, bizBonus: 2, healthDelta: 1.0, stressDelta: -1.4, communityBonus: 3,
    talentBoost: { key: 'olahraga', val: 6 },
    description: 'Kota lembah pegunungan sejuk bertradisi disiplin dan pendidikan karakter.',
    pros: [
      'Udara sejuk dan biaya hidup hemat dengan indeks 0,78×',
      'Tradisi disiplin belajar dan ketahanan fisik yang kuat',
      'Lingkungan tenang bebas distraksi berlebihan'
    ],
    cons: [
      'Lapangan kerja formal terbatas',
      'Hiburan kota besar tidak seluas Yogyakarta atau Semarang',
      'Pilihan sektor swasta modern masih sedikit'
    ],
    mapPos: { x: 151, y: 130 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'mountains',
      landmark: 'gunung_kalibening',
      accentColor: '#96F2D7',
      ambient: 'drifting_mist'
    }
  }),
  makeCity({
    id: 'ponorogo',
    name: 'Ponorogo',
    province: 'Jawa Timur',
    regionId: 'jawa',
    tier: 'kota_kecil',
    birthSelectable: false,
    umk: 2320000,
    costIndex: 0.72,
    costLabel: 'Biaya Sangat Hemat',
    conservative: 70,
    eduBonus: 4, jobBonus: -5, bizBonus: 2, healthDelta: 1.0, stressDelta: -1.5, communityBonus: 3,
    talentBoost: { key: 'bahasa', val: 7 },
    description: 'Kota budaya dan pesantren modern ternama di barat Jawa Timur dengan ritme tenang.',
    pros: [
      'Biaya hidup sangat hemat dengan indeks 0,72×',
      'Lingkungan pesantren kondusif untuk disiplin dan bahasa',
      'Masyarakat guyub dengan tradisi seni kuat'
    ],
    cons: [
      'Pilihan kerja formal terbatas',
      'Aturan sosial lokal cukup konservatif',
      'Perlu merantau untuk sektor industri skala besar'
    ],
    mapPos: { x: 171, y: 135 },
    bannerTheme: {
      sky: 'sunny_calm',
      nature: 'fields',
      landmark: 'alun_madiun',
      accentColor: '#FFD43B',
      ambient: 'drifting_clouds'
    }
  }),
  makeCity({
    id: 'toba',
    name: 'Toba',
    province: 'Sumatera Utara',
    regionId: 'sumatera',
    tier: 'kota_kecil',
    birthSelectable: false,
    umk: 2850000,
    costIndex: 0.76,
    costLabel: 'Biaya Hemat',
    conservative: 60,
    eduBonus: 5, jobBonus: -4, bizBonus: 3, healthDelta: 1.2, stressDelta: -1.6, communityBonus: 3,
    talentBoost: { key: 'logika', val: 6 },
    description: 'Kawasan dataran tinggi sejuk tepi Danau Toba yang tenang dan fokus untuk pendidikan asrama.',
    pros: [
      'Udara pegunungan bersih dan biaya hidup rendah (indeks 0,76×)',
      'Sangat kondusif untuk belajar intensif bebas distraksi',
      'Pemandangan alam danau menjaga ketenangan pikiran'
    ],
    cons: [
      'Akses transportasi menuju kota besar membutuhkan waktu',
      'Fasilitas hiburan kota terbatas',
      'Lapangan kerja formal lokal terbatas'
    ],
    mapPos: { x: 52, y: 50 },
    bannerTheme: {
      sky: 'cool_morning',
      nature: 'bay_mountains',
      landmark: 'istana_maimun',
      accentColor: '#74C0FC',
      ambient: 'drifting_mist'
    }
  })
];

export function getCity(id) {
  return CITIES.find((c) => c.id === id) || CITIES.find((c) => c.id === 'madiun') || CITIES[0];
}

export function getBirthCities() {
  return CITIES.filter((c) => c.birthSelectable !== false);
}

export function getCitiesByRegion(regionId, { onlyBirthSelectable = true } = {}) {
  return CITIES.filter((c) => c.regionId === regionId && (!onlyBirthSelectable || c.birthSelectable !== false));
}

export function getRegionById(regionId) {
  return INDONESIA_REGIONS.find((r) => r.id === regionId) || null;
}

export function getCityRegion(cityId) {
  const city = getCity(cityId);
  return getRegionById(city?.regionId) || INDONESIA_REGIONS[0];
}

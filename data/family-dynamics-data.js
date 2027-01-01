// Sistem Dinamika Keluarga (16 opsi terikat Strata Ekonomi)
// Konvensi ketat:
// - Tanpa karakter "/" pada label, ringkasan, atau tag UI.
// - Setiap opsi memiliki keseimbangan untung-rugi (trade-off) nyata pada stat awal.
// - Memetakan ke 5 ID strata eksisting di data/eras.js:
//   Ekonomi Terbatas -> ['miskin', 'menengah_bawah']
//   Kelas Menengah   -> ['menengah']
//   Mapan            -> ['atas']
//   Elite            -> ['konglomerat']

export const STRATA_DYNAMIC_GROUPS = Object.freeze({
  miskin: { groupId: 'ekonomi_terbatas', label: 'Ekonomi Terbatas', defaultDynamicId: 'pejuang_harian' },
  menengah_bawah: { groupId: 'ekonomi_terbatas', label: 'Ekonomi Terbatas', defaultDynamicId: 'usaha_rumahan_kecil' },
  menengah: { groupId: 'kelas_menengah', label: 'Kelas Menengah', defaultDynamicId: 'gaji_bulanan_teratur' },
  atas: { groupId: 'mapan', label: 'Mapan', defaultDynamicId: 'profesional_spesialis' },
  konglomerat: { groupId: 'elite', label: 'Elite', defaultDynamicId: 'pewaris_lintas_generasi' }
});

export const FAMILY_DYNAMICS = Object.freeze([
  // ==================== 1. EKONOMI TERBATAS (miskin, menengah_bawah) ====================
  {
    id: 'pejuang_harian',
    name: 'Pejuang Harian',
    groupId: 'ekonomi_terbatas',
    groupLabel: 'Ekonomi Terbatas',
    strataId: 'miskin',
    strataIds: ['miskin', 'menengah_bawah'],
    shortDesc: 'Tangguh dan hemat sejak kecil, tetapi tekanan hidup harian mudah memicu stres.',
    statModifiers: {
      stats: { kebahagiaan: -4, kesehatan: -2 },
      hidden: { disiplin: 8, empati: 5, atletisme: 4, stres: 8 },
      reputation: { kampung: 5 },
      cashDelta: -15000,
      cashMult: 0.85,
      parentBudgetMult: 0.9
    },
    parentProfile: {
      parentingBias: ['hangat', 'keras'],
      preferredTraits: ['setia', 'keras kepala', 'suportif'],
      strictness: 60,
      support: 64,
      academicPressure: 42,
      sandwichLoad: 45,
      stressBonus: 12,
      closenessBonus: 4,
      openMindedBonus: -4,
      housingBias: 'kontrak',
      momWorksChance: 0.72,
      parentJobs: [
        { title: 'Buruh Harian Lepas', salary: 1850000 },
        { title: 'Kurir Harian', salary: 2350000 },
        { title: 'Kuli Panggul Pasar', salary: 1950000 },
        { title: 'Buruh Cuci Setrika', salary: 1650000 },
        { title: 'Penjaga Parkir Pasar', salary: 1800000 }
      ]
    },
    birthNarrative: {
      birth: 'Di rumah kontrakan yang sederhana ini, orang tuaku terbiasa berangkat pagi buta dan pulang petang demi mencukupi kebutuhan harian.',
      sd: 'Sejak kecil aku terbiasa melihat orang tuaku bekerja keras tiap hari dan ikut belajar hidup hemat tanpa banyak mengeluh.',
      smp: 'Ritme kerja harian orang tuaku membuatku tumbuh lebih mandiri dan cepat peka pada pengeluaran rumah tangga.',
      sma: 'Tumbuh di keluarga pejuang harian menempaku jadi pribadi ulet, meski urusan biaya sekolah selalu jadi bahan hitungan cermat di meja makan.'
    },
    eventTags: ['daily_wage_hustle', 'tight_budget', 'high_resilience']
  },
  {
    id: 'usaha_rumahan_kecil',
    name: 'Usaha Rumahan Kecil',
    groupId: 'ekonomi_terbatas',
    groupLabel: 'Ekonomi Terbatas',
    strataId: 'miskin',
    strataIds: ['miskin', 'menengah_bawah'],
    shortDesc: 'Terlatih dagang dan cekatan sejak dini, namun waktu belajar dan istirahat sering terbagi.',
    statModifiers: {
      stats: { kecerdasan: -2, kebahagiaan: 2 },
      hidden: { kreativitas: 6, disiplin: 5, stres: 5 },
      reputation: { kampung: 7, keluarga: 4 },
      cashDelta: 25000,
      cashMult: 1.1,
      parentBudgetMult: 1.05
    },
    parentProfile: {
      parentingBias: ['hangat', 'keras'],
      preferredTraits: ['humoris', 'suportif', 'setia'],
      strictness: 55,
      support: 70,
      academicPressure: 45,
      sandwichLoad: 38,
      stressBonus: 7,
      closenessBonus: 6,
      openMindedBonus: 2,
      housingBias: 'kontrak',
      momWorksChance: 0.85,
      parentJobs: [
        { title: 'Pemilik Warung Nasi', salary: 2700000 },
        { title: 'Penjahit Rumahan', salary: 2550000 },
        { title: 'Penjual Gorengan', salary: 2300000 },
        { title: 'Pembuat Kue Basah', salary: 2450000 },
        { title: 'Tukang Servis Elektronik', salary: 2800000 }
      ]
    },
    birthNarrative: {
      birth: 'Teras rumah kami sekaligus menjadi lapak usaha kecil keluarga, ramai oleh obrolan tetangga sejak pagi.',
      sd: 'Sepulang bermain aku sering ikut menjaga warung kecil di depan rumah sambil belajar menghitung uang kembalian.',
      smp: 'Membantu usaha rumahan keluarga melatihku luwes menyapa pelanggan, meski kadang membuat waktu belajarku terpangkas.',
      sma: 'Meja makan di rumah selalu penuh catatan belanja bahan dan pesanan harian; dari situ naluri usahaku mulai tumbuh.'
    },
    eventTags: ['micro_family_business', 'street_smart', 'shared_chores']
  },
  {
    id: 'tanggungan_berlapis',
    name: 'Tanggungan Berlapis',
    groupId: 'ekonomi_terbatas',
    groupLabel: 'Ekonomi Terbatas',
    strataId: 'miskin',
    strataIds: ['miskin', 'menengah_bawah'],
    shortDesc: 'Ikatan keluarga besar sangat hangat dan empatik, tetapi beban tanggungan membuat kas tipis.',
    statModifiers: {
      stats: { kebahagiaan: -3, kesehatan: -2 },
      hidden: { empati: 10, integritas: 5, stres: 9, kelekatan: 6 },
      reputation: { keluarga: 9, kampung: 4 },
      cashDelta: -25000,
      cashMult: 0.78,
      parentBudgetMult: 0.82
    },
    parentProfile: {
      parentingBias: ['hangat', 'overprotektif'],
      preferredTraits: ['hangat', 'setia', 'emosional'],
      strictness: 54,
      support: 72,
      academicPressure: 40,
      sandwichLoad: 85,
      dependentCountBonus: 2,
      stressBonus: 14,
      closenessBonus: 8,
      openMindedBonus: -5,
      housingBias: 'numpang_mertua',
      momWorksChance: 0.65,
      parentJobs: [
        { title: 'Karyawan Pabrik', salary: 3200000 },
        { title: 'Sopir Angkutan Kota', salary: 2750000 },
        { title: 'Penjaga Toko Grosir', salary: 2600000 },
        { title: 'Tukang Bangunan', salary: 3000000 },
        { title: 'Pramuniaga Pasar', salary: 2400000 }
      ]
    },
    birthNarrative: {
      birth: 'Rumah terasa selalu ramai karena orang tuaku ikut menanggung kebutuhan kerabat dan orang tua mereka dalam satu atap.',
      sd: 'Aku tumbuh dikelilingi banyak anggota keluarga besar yang saling menjaga, meski setiap awal bulan selalu terasa sempit.',
      smp: 'Melihat orang tuaku membagi penghasilan untuk banyak tanggungan mengajarkanku arti peduli sekaligus beratnya jadi generasi penjembatan.',
      sma: 'Tanggung jawab keluarga besar sudah akrab di telingaku; aku tahu langkah masa depanku nanti juga ikut ditunggu banyak orang di rumah.'
    },
    eventTags: ['sandwich_generation', 'family_debt_pressure', 'high_empathy']
  },
  {
    id: 'irit_demi_sekolah',
    name: 'Irit Demi Sekolah',
    groupId: 'ekonomi_terbatas',
    groupLabel: 'Ekonomi Terbatas',
    strataId: 'miskin',
    strataIds: ['miskin', 'menengah_bawah'],
    shortDesc: 'Orang tua mati-matian menyisihkan biaya pendidikan, memacu kecerdasan namun menaikkan ekspektasi.',
    statModifiers: {
      stats: { kecerdasan: 7, kebahagiaan: -4, penampilan: -3 },
      hidden: { disiplin: 7, stres: 8 },
      reputation: { sekolahKantor: 6 },
      iqDelta: 4,
      cashDelta: -10000,
      cashMult: 0.88,
      parentBudgetMult: 0.94
    },
    parentProfile: {
      parentingBias: ['keras', 'overprotektif'],
      preferredTraits: ['keras kepala', 'suportif', 'pelit'],
      strictness: 76,
      support: 74,
      academicPressure: 82,
      sandwichLoad: 40,
      stressBonus: 10,
      closenessBonus: 2,
      openMindedBonus: 0,
      housingBias: 'kontrak',
      momWorksChance: 0.68,
      parentJobs: [
        { title: 'Petugas Kebersihan Sekolah', salary: 2300000 },
        { title: 'Operator Jahit Konveksi', salary: 2850000 },
        { title: 'Penjaga Gudang', salary: 2900000 },
        { title: 'Tukang Tambal Ban', salary: 2450000 },
        { title: 'Buruh Tani', salary: 1900000 }
      ]
    },
    birthNarrative: {
      birth: 'Meski serba pas-pasan, sejak hari pertamaku orang tuaku bertekad menyisihkan tabungan khusus demi sekolahku kelak.',
      sd: 'Buku bekas dan seragam warisan tak jadi soal, sebab orang tuaku selalu menomorsatukan ongkos dan alat belajarku.',
      smp: 'Setiap kali nilai rapor dibagikan, aku bisa melihat harapan besar di mata orang tuaku agar sekolah bisa mengubah nasib keluarga.',
      sma: 'Keluargaku rela berhemat ketat demi ongkos sekolah dan buku latihan; beban harapan terasa nyata, tapi bekal belajarku jauh lebih siap.'
    },
    eventTags: ['academic_push', 'education_sacrifice', 'scholarship_hunter']
  },

  // ==================== 2. KELAS MENENGAH (menengah) ====================
  {
    id: 'gaji_bulanan_teratur',
    name: 'Gaji Bulanan Teratur',
    groupId: 'kelas_menengah',
    groupLabel: 'Kelas Menengah',
    strataId: 'menengah',
    strataIds: ['menengah'],
    shortDesc: 'Hidup rapi, stabil, dan sehat, tetapi cenderung main aman sehingga kurang terbiasa mengambil risiko.',
    statModifiers: {
      stats: { kesehatan: 5, kebahagiaan: 3 },
      hidden: { disiplin: 6, kreativitas: -5, stres: -4, integritas: 4 },
      reputation: { sekolahKantor: 4 },
      cashDelta: 20000,
      cashMult: 1.05,
      parentBudgetMult: 1.02
    },
    parentProfile: {
      parentingBias: ['hangat', 'keras'],
      preferredTraits: ['setia', 'suportif', 'hangat'],
      strictness: 58,
      support: 72,
      academicPressure: 58,
      sandwichLoad: 30,
      stressBonus: -4,
      closenessBonus: 4,
      openMindedBonus: 4,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.62,
      parentJobs: [
        { title: 'Pegawai Negeri Sipil', salary: 5900000 },
        { title: 'Guru Sekolah Negeri', salary: 5400000 },
        { title: 'Staf Administrasi Bank', salary: 6800000 },
        { title: 'Staf Keuangan Swasta', salary: 6200000 },
        { title: 'Pegawai BUMN', salary: 7400000 }
      ]
    },
    birthNarrative: {
      birth: 'Kehidupan rumah kami tertata rapi mengikuti jadwal gajian bulanan, lengkap dengan catatan anggaran keluarga yang disiplin.',
      sd: 'Rutinitas rumah berjalan tenang dan teratur; jam makan, belajar, dan tidur selalu terjadwal rapi.',
      smp: 'Kestabilan ekonomi bulanan membuatku jarang khawatir soal kebutuhan pokok, meski keluarga lebih menyukai jalur hidup yang aman.',
      sma: 'Orang tuaku mendorongku memilih jurusan dan karier yang stabil, mewariskan kebiasaan rapi meski kurang mendorong langkah nekat.'
    },
    eventTags: ['stable_salaried', 'risk_averse', 'structured_home']
  },
  {
    id: 'perintis_usaha_mandiri',
    name: 'Perintis Usaha Mandiri',
    groupId: 'kelas_menengah',
    groupLabel: 'Kelas Menengah',
    strataId: 'menengah',
    strataIds: ['menengah'],
    shortDesc: 'Berani berinovasi dan gesit mencari peluang, tetapi arus kas naik turun membuat rumah rentan tegang.',
    statModifiers: {
      stats: { kecerdasan: 2, kebahagiaan: -2 },
      hidden: { kreativitas: 8, keberuntungan: 5, stres: 6, disiplin: 2 },
      reputation: { kampung: 5 },
      cashDelta: 35000,
      cashMult: 1.12,
      parentBudgetMult: 1.08
    },
    parentProfile: {
      parentingBias: ['hangat', 'cuek'],
      preferredTraits: ['humoris', 'keras kepala', 'suportif'],
      strictness: 50,
      support: 66,
      academicPressure: 48,
      sandwichLoad: 28,
      stressBonus: 8,
      closenessBonus: -2,
      openMindedBonus: 10,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.74,
      parentJobs: [
        { title: 'Pemilik Kafe Kecil', salary: 7200000 },
        { title: 'Pengusaha Konveksi', salary: 7600000 },
        { title: 'Pemilik Toko Bangunan', salary: 8100000 },
        { title: 'Konsultan Lepas', salary: 6900000 },
        { title: 'Pemilik Bengkel Motor', salary: 6700000 }
      ]
    },
    birthNarrative: {
      birth: 'Orang tuaku sedang merintis usaha sendiri; rumah kami kerap menjadi tempat diskusi ide baru sekaligus hitung-hitungan omzet.',
      sd: 'Aku terbiasa mendengar istilah modal, pelanggan, dan inovasi sejak bangku awal sekolah.',
      smp: 'Suasana rumah ikut naik turun mengikuti ramai sepinya usaha orang tua, melatihku fleksibel dan kreatif membaca peluang.',
      sma: 'Tumbuh di keluarga perintis usaha membuatku tidak takut mencoba hal baru, meski sesekali tekanan arus kas ikut terasa di rumah.'
    },
    eventTags: ['family_business', 'entrepreneurial_spirit', 'income_volatility']
  },
  {
    id: 'disiplin_konservatif',
    name: 'Disiplin & Konservatif',
    groupId: 'kelas_menengah',
    groupLabel: 'Kelas Menengah',
    strataId: 'menengah',
    strataIds: ['menengah'],
    shortDesc: 'Tata krama, agama, dan nilai akademik kuat, namun aturan ketat menekan kebebasan dan kebahagiaan.',
    statModifiers: {
      stats: { kecerdasan: 5, kebahagiaan: -6 },
      hidden: { disiplin: 10, keimanan: 8, integritas: 6, stres: 9, kreativitas: -4 },
      reputation: { keluarga: 6, kampung: 5 },
      cashDelta: 0,
      cashMult: 0.96,
      parentBudgetMult: 1.0
    },
    parentProfile: {
      parentingBias: ['keras', 'overprotektif'],
      preferredTraits: ['keras kepala', 'posesif', 'setia'],
      strictness: 88,
      support: 58,
      academicPressure: 80,
      sandwichLoad: 30,
      stressBonus: 6,
      closenessBonus: -6,
      openMindedBonus: -16,
      religiosityBonus: 14,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.42,
      parentJobs: [
        { title: 'Kepala Bagian Sekolah', salary: 6100000 },
        { title: 'Perwira Pertama', salary: 6900000 },
        { title: 'Pegawai Pengadilan', salary: 6400000 },
        { title: 'Pengawas Pabrik', salary: 6200000 },
        { title: 'Penyuluh Agama', salary: 5600000 }
      ]
    },
    birthNarrative: {
      birth: 'Rumah kami memegang teguh tata krama, jam ibadah, dan aturan tegas yang diwariskan turun-temurun.',
      sd: 'Aturan jam belajar dan sopan santun sudah ditanamkan ketat sejak dini; sedikit saja melanggar langsung dapat teguran keras.',
      smp: 'Disiplin di rumah membuat nilaiku terjaga dan namaku baik di mata guru, meski ruang bermain bebas terasa terbatas.',
      sma: 'Pola asuh konservatif membentuk kepribadianku yang tertib dan patuh nilai, walau sesekali aku merasa sesak oleh banyak larangan.'
    },
    eventTags: ['strict_household', 'conservative_values', 'academic_push']
  },
  {
    id: 'hangat_suportif',
    name: 'Hangat & Suportif',
    groupId: 'kelas_menengah',
    groupLabel: 'Kelas Menengah',
    strataId: 'menengah',
    strataIds: ['menengah'],
    shortDesc: 'Mental sehat, bahagia, dan dekat dengan keluarga, tetapi dorongan kompetitif dan disiplin lebih santai.',
    statModifiers: {
      stats: { kebahagiaan: 10, kesehatan: 4 },
      hidden: { empati: 7, stres: -8, kelekatan: 9, disiplin: -6 },
      reputation: { keluarga: 8 },
      cashDelta: 20000,
      cashMult: 1.0,
      parentBudgetMult: 0.98
    },
    parentProfile: {
      parentingBias: ['hangat', 'hangat'],
      preferredTraits: ['hangat', 'suportif', 'humoris'],
      strictness: 32,
      support: 92,
      academicPressure: 34,
      sandwichLoad: 22,
      stressBonus: -8,
      closenessBonus: 14,
      openMindedBonus: 12,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.56,
      parentJobs: [
        { title: 'Guru Bimbingan Konseling', salary: 5500000 },
        { title: 'Perawat Rumah Sakit', salary: 5800000 },
        { title: 'Desainer Grafis', salary: 6300000 },
        { title: 'Pustakawan Daerah', salary: 5200000 },
        { title: 'Karyawan Swasta', salary: 6000000 }
      ]
    },
    birthNarrative: {
      birth: 'Tawa ringan dan pelukan hangat menyambut hari-hari awalku; orang tuaku selalu percaya rumah harus jadi tempat pulang paling aman.',
      sd: 'Orang tuaku jarang memaksa, lebih sering mendengarkan ceritaku sepulang bermain dan mendukung minatku dengan sabar.',
      smp: 'Suasana rumah yang hangat membuatku percaya diri dan jarang stres, walau aku harus belajar membangun disiplin sendiri.',
      sma: 'Dukungan emosional di rumah terasa penuh setiap saat; aku bebas memilih arah hidup, meski dorongan bersaing ketat datang dari diriku sendiri.'
    },
    eventTags: ['warm_supportive_home', 'low_stress_roots', 'relaxed_discipline']
  },

  // ==================== 3. MAPAN (atas) ====================
  {
    id: 'profesional_spesialis',
    name: 'Profesional Spesialis',
    groupId: 'mapan',
    groupLabel: 'Mapan',
    strataId: 'atas',
    strataIds: ['atas'],
    shortDesc: 'Fasilitas kesehatan, les, dan jejaring karier unggul, namun orang tua sibuk sehingga kedekatan berkurang.',
    statModifiers: {
      stats: { kecerdasan: 6, kesehatan: 5, kebahagiaan: -3 },
      hidden: { disiplin: 6, kelekatan: -7, stres: 5 },
      reputation: { sekolahKantor: 6, keluarga: -4 },
      iqDelta: 3,
      englishDelta: 6,
      cashDelta: 250000,
      cashMult: 1.12,
      parentBudgetMult: 1.1
    },
    parentProfile: {
      parentingBias: ['keras', 'cuek'],
      preferredTraits: ['suportif', 'keras kepala', 'gengsian'],
      strictness: 68,
      support: 64,
      academicPressure: 74,
      sandwichLoad: 15,
      stressBonus: 6,
      closenessBonus: -8,
      openMindedBonus: 10,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.78,
      parentJobs: [
        { title: 'Dokter Spesialis', salary: 24000000 },
        { title: 'Advokat Senior', salary: 22000000 },
        { title: 'Arsitek Prinsipal', salary: 19500000 },
        { title: 'Manajer Senior Bank', salary: 21000000 },
        { title: 'Notaris PPAT', salary: 23000000 }
      ]
    },
    birthNarrative: {
      birth: 'Aku lahir di keluarga profesional mapan dengan jadwal klinik, rapat, dan target kerja yang padat sepanjang pekan.',
      sd: 'Kebutuhan belajar dan kesehatan selalu terpenuhi dengan standar terbaik, meski orang tuaku sering baru pulang saat malam tiba.',
      smp: 'Berbagai fasilitas kursus dan lingkungan pergaulan tertata rapi, walau obrolan panjang bersama orang tua kadang harus menunggu akhir pekan.',
      sma: 'Standar profesional di rumah membiasakanku berpikir terukur dan rapi, sekaligus memacu target tinggi sebelum memilih kampus.'
    },
    eventTags: ['professional_network', 'busy_parents', 'academic_push']
  },
  {
    id: 'pebisnis_daerah',
    name: 'Pebisnis Daerah',
    groupId: 'mapan',
    groupLabel: 'Mapan',
    strataId: 'atas',
    strataIds: ['atas'],
    shortDesc: 'Modal awal longgar dan nama keluarga disegani lokal, tetapi ekspektasi meneruskan usaha cukup berat.',
    statModifiers: {
      stats: { penampilan: 5, kecerdasan: -2 },
      hidden: { keberuntungan: 6, kreativitas: 4, stres: 4, integritas: -4 },
      reputation: { kampung: 10, keluarga: 5 },
      cashDelta: 400000,
      cashMult: 1.22,
      parentBudgetMult: 1.15
    },
    parentProfile: {
      parentingBias: ['keras', 'hangat'],
      preferredTraits: ['gengsian', 'humoris', 'keras kepala'],
      strictness: 64,
      support: 70,
      academicPressure: 52,
      sandwichLoad: 25,
      stressBonus: 4,
      closenessBonus: 2,
      openMindedBonus: 2,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.66,
      parentJobs: [
        { title: 'Pemilik Distributor Daerah', salary: 22000000 },
        { title: 'Pengusaha Hotel Lokal', salary: 25000000 },
        { title: 'Pemilik Jaringan Bengkel', salary: 19500000 },
        { title: 'Kontraktor Daerah', salary: 21500000 },
        { title: 'Pemilik Restoran Besar', salary: 20500000 }
      ]
    },
    birthNarrative: {
      birth: 'Nama keluarga kami cukup dikenal di kota ini lewat jaringan usaha daerah yang terus berkembang.',
      sd: 'Banyak tetangga dan kenalan menyapa ramah setiap kali aku diajak berkunjung ke tempat usaha orang tua.',
      smp: 'Tumbuh di lingkungan pebisnis daerah memberiku uang saku lapang dan jaringan lokal, walau kadang muncul desakan agar kelak ikut mengelola usaha.',
      sma: 'Obrolan seputar relasi dagang dan nama baik keluarga di daerah sudah jadi makanan sehari-hari menjelang masa dewasaku.'
    },
    eventTags: ['family_business', 'regional_influence', 'succession_expectation']
  },
  {
    id: 'keluarga_intelektual',
    name: 'Keluarga Intelektual',
    groupId: 'mapan',
    groupLabel: 'Mapan',
    strataId: 'atas',
    strataIds: ['atas'],
    shortDesc: 'Rak buku penuh dan diskusi kritis melejitkan nalar, namun fisik dan pergaulan santai kurang terasah.',
    statModifiers: {
      stats: { kecerdasan: 9, kesehatan: -3, penampilan: -2 },
      hidden: { kreativitas: 5, atletisme: -7, stres: 4, integritas: 5 },
      reputation: { sekolahKantor: 8 },
      iqDelta: 6,
      englishDelta: 8,
      cashDelta: 100000,
      cashMult: 1.0,
      parentBudgetMult: 0.98
    },
    parentProfile: {
      parentingBias: ['hangat', 'keras'],
      preferredTraits: ['suportif', 'hangat', 'keras kepala'],
      strictness: 60,
      support: 78,
      academicPressure: 84,
      sandwichLoad: 15,
      stressBonus: 2,
      closenessBonus: 4,
      openMindedBonus: 18,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.75,
      parentJobs: [
        { title: 'Dosen Guru Besar', salary: 18500000 },
        { title: 'Peneliti Utama', salary: 17500000 },
        { title: 'Penulis & Kolumnis', salary: 16500000 },
        { title: 'Kurator & Akademisi', salary: 17000000 },
        { title: 'Direktur Riset', salary: 21000000 }
      ]
    },
    birthNarrative: {
      birth: 'Ruang keluarga kami dipenuhi rak buku tinggi dan diskusi hangat tentang ilmu, buku, dan berita dunia.',
      sd: 'Sejak belum lancar mengeja, aku sudah akrab dengan ensiklopedia anak dan kebiasaan membaca sebelum tidur.',
      smp: 'Diskusi kritis di meja makan membuat nalarku terasah jauh lebih cepat, meski aku jarang diajak kegiatan fisik luar ruangan.',
      sma: 'Tradisi akademik keluarga mendorongku membidik kampus unggulan dan prestasi sains, walau ekspektasi intelektual di rumah terasa tinggi.'
    },
    eventTags: ['intellectual_household', 'academic_push', 'bookish_culture']
  },
  {
    id: 'baru_naik_kelas',
    name: 'Baru Naik Kelas',
    groupId: 'mapan',
    groupLabel: 'Mapan',
    strataId: 'atas',
    strataIds: ['atas'],
    shortDesc: 'Ambisius, modis, dan punya modal segar, tetapi tekanan gengsi sosial dan gaya hidup mudah memicu boros.',
    statModifiers: {
      stats: { penampilan: 7, kebahagiaan: 3 },
      hidden: { ketenaran: 4, keberuntungan: 4, stres: 7, disiplin: -5, empati: -3 },
      reputation: { kampung: 3, sekolahKantor: 4 },
      cashDelta: 320000,
      cashMult: 1.18,
      parentBudgetMult: 1.05
    },
    parentProfile: {
      parentingBias: ['overprotektif', 'hangat'],
      preferredTraits: ['gengsian', 'emosional', 'suportif'],
      strictness: 56,
      support: 68,
      academicPressure: 66,
      sandwichLoad: 42,
      stressBonus: 9,
      closenessBonus: 0,
      openMindedBonus: 6,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.64,
      parentJobs: [
        { title: 'Pengusaha Kuliner Viral', salary: 22500000 },
        { title: 'Manajer Penjualan Regional', salary: 19000000 },
        { title: 'Pengusaha Ekspor Muda', salary: 23500000 },
        { title: 'Kepala Cabang Properti', salary: 20000000 },
        { title: 'Pemilik Klinik Kecantikan', salary: 21500000 }
      ]
    },
    birthNarrative: {
      birth: 'Orang tuaku baru saja melesat naik kelas ekonomi; rumah baru yang modern menjadi bukti kerja keras mereka keluar dari masa sulit.',
      sd: 'Segala hal yang dulu tak sempat dirasakan orang tuaku kini ingin segera mereka berikan untukku, lengkap dengan sekolah bergengsi.',
      smp: 'Gaya hidup keluarga makin rapi dan serba baru, namun obrolan soal gengsi dan pencapaian sosial kerap menambah beban pikiran.',
      sma: 'Tumbuh sebagai generasi keluarga yang baru mapan membuatku percaya diri tampil menonjol, meski godaan hidup boros selalu mengintai.'
    },
    eventTags: ['nouveau_riche', 'status_pressure', 'lifestyle_inflation']
  },

  // ==================== 4. ELITE (konglomerat) ====================
  {
    id: 'pewaris_lintas_generasi',
    name: 'Pewaris Lintas Generasi',
    groupId: 'elite',
    groupLabel: 'Elite',
    strataId: 'konglomerat',
    strataIds: ['konglomerat'],
    shortDesc: 'Kekayaan dan reputasi keluarga sangat besar, tetapi tekanan nama besar dan protokol keluarga sangat ketat.',
    statModifiers: {
      stats: { penampilan: 7, kebahagiaan: -4 },
      hidden: { disiplin: 6, keberuntungan: 7, stres: 9, empati: -5 },
      reputation: { keluarga: 8, kampung: 6 },
      englishDelta: 8,
      cashDelta: 1200000,
      cashMult: 1.3,
      parentBudgetMult: 1.25
    },
    parentProfile: {
      parentingBias: ['keras', 'overprotektif'],
      preferredTraits: ['keras kepala', 'gengsian', 'posesif'],
      strictness: 84,
      support: 62,
      academicPressure: 78,
      sandwichLoad: 10,
      stressBonus: 8,
      closenessBonus: -7,
      openMindedBonus: -4,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.55,
      parentJobs: [
        { title: 'Direktur Utama Grup Usaha', salary: 68000000 },
        { title: 'Komisaris Utama', salary: 64000000 },
        { title: 'Pemilik Grup Pabrik', salary: 76000000 },
        { title: 'Pengusaha Properti Nasional', salary: 72000000 }
      ]
    },
    birthNarrative: {
      birth: 'Aku lahir sebagai penerus nama besar keluarga yang telah membangun kekayaan lintas generasi.',
      sd: 'Sejak kecil aku sudah diajari tata krama perjamuan dan pentingnya menjaga wibawa nama keluarga di mana pun berada.',
      smp: 'Aset dan fasilitas terbaik tersedia tanpa kekurangan, tetapi setiap pilihan hidupku mulai ditimbang dengan ukuran warisan keluarga.',
      sma: 'Menjelang dewasa, tanggung jawab sebagai pewaris lintas generasi makin nyata; jalan lebar terbuka, namun kebebasan pribadiku tidak murah.'
    },
    eventTags: ['old_money_heir', 'family_business', 'legacy_pressure']
  },
  {
    id: 'lingkar_koneksi_kuat',
    name: 'Lingkar Koneksi Kuat',
    groupId: 'elite',
    groupLabel: 'Elite',
    strataId: 'konglomerat',
    strataIds: ['konglomerat'],
    shortDesc: 'Akses jaringan elite dan peluang cepat terbuka lebar, tetapi godaan jalan pintas menguji integritas.',
    statModifiers: {
      stats: { penampilan: 5, kebahagiaan: 2 },
      hidden: { keberuntungan: 10, ketenaran: 6, integritas: -8, disiplin: -4 },
      reputation: { sekolahKantor: 9, kampung: 5 },
      englishDelta: 6,
      cashDelta: 850000,
      cashMult: 1.2,
      parentBudgetMult: 1.15
    },
    parentProfile: {
      parentingBias: ['hangat', 'cuek'],
      preferredTraits: ['gengsian', 'humoris', 'pengaruh buruk'],
      strictness: 48,
      support: 72,
      academicPressure: 55,
      sandwichLoad: 10,
      stressBonus: 3,
      closenessBonus: -2,
      openMindedBonus: 8,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.65,
      parentJobs: [
        { title: 'Komisaris Independen', salary: 58000000 },
        { title: 'Pengusaha Tambang & Logistik', salary: 70000000 },
        { title: 'Pejabat Tinggi Negara', salary: 52000000 },
        { title: 'Ketua Asosiasi Industri', salary: 62000000 }
      ]
    },
    birthNarrative: {
      birth: 'Ruang tamu rumah kami sering kedatangan tamu penting dari kalangan bisnis, pejabat, hingga tokoh daerah.',
      sd: 'Sejak awal sekolah aku sudah melihat bagaimana satu panggilan telepon dari rumah bisa membuka banyak pintu dengan cepat.',
      smp: 'Lingkar pergaulan keluarga memberiku rasa percaya diri dan koneksi luas, meski sesekali membuatku lupa rasanya berjuang dari nol.',
      sma: 'Jaringan luas orang tuaku membuat banyak peluang terasa dekat, tapi aku harus menentukan sendiri apakah ingin mengandalkan nama atau kemampuan.'
    },
    eventTags: ['elite_connections', 'political_business_circle', 'integrity_test']
  },
  {
    id: 'sorotan_publik',
    name: 'Sorotan Publik',
    groupId: 'elite',
    groupLabel: 'Elite',
    strataId: 'konglomerat',
    strataIds: ['konglomerat'],
    shortDesc: 'Pesona dan ketenaran awal tinggi, namun privasi tipis dan komentar publik mudah memicu stres.',
    statModifiers: {
      stats: { penampilan: 9, kebahagiaan: -4 },
      hidden: { ketenaran: 14, kreativitas: 5, stres: 10, kelekatan: -5 },
      reputation: { kampung: 6, sekolahKantor: 5 },
      cashDelta: 750000,
      cashMult: 1.18,
      parentBudgetMult: 1.12
    },
    parentProfile: {
      parentingBias: ['overprotektif', 'cuek'],
      preferredTraits: ['gengsian', 'emosional', 'humoris'],
      strictness: 58,
      support: 64,
      academicPressure: 54,
      sandwichLoad: 12,
      stressBonus: 11,
      closenessBonus: -4,
      openMindedBonus: 14,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.82,
      parentJobs: [
        { title: 'Figur Publik & Produser', salary: 56000000 },
        { title: 'Pemilik Media Nasional', salary: 66000000 },
        { title: 'Politikus Nasional', salary: 54000000 },
        { title: 'Desainer Mode Ternama', salary: 60000000 }
      ]
    },
    birthNarrative: {
      birth: 'Kelahiranku bahkan sempat menjadi perbincangan hangat di media dan lingkungan sosial karena status publik orang tuaku.',
      sd: 'Sejak kecil aku terbiasa tersenyum rapi di depan kamera dan diingatkan agar selalu menjaga citra di ruang publik.',
      smp: 'Nama orang tuaku membuatku cepat dikenali di sekolah, membawa popularitas instan sekaligus tatapan menilai dari banyak orang.',
      sma: 'Hidup di bawah sorotan publik memberiku panggung dan daya tarik besar, tetapi satu kesalahan kecil bisa langsung menyebar ke mana-mana.'
    },
    eventTags: ['public_scrutiny', 'early_fame', 'privacy_pressure']
  },
  {
    id: 'berwawasan_global',
    name: 'Berwawasan Global',
    groupId: 'elite',
    groupLabel: 'Elite',
    strataId: 'konglomerat',
    strataIds: ['konglomerat'],
    shortDesc: 'Bahasa asing dan wawasan internasional jauh di depan, namun rasa dekat dengan lingkungan lokal lebih tipis.',
    statModifiers: {
      stats: { kecerdasan: 7, penampilan: 3 },
      hidden: { kreativitas: 6, stres: 3, kelekatan: -4 },
      reputation: { kampung: -8, sekolahKantor: 7 },
      iqDelta: 5,
      englishDelta: 16,
      cashDelta: 900000,
      cashMult: 1.22,
      parentBudgetMult: 1.18
    },
    parentProfile: {
      parentingBias: ['hangat', 'cuek'],
      preferredTraits: ['suportif', 'hangat', 'gengsian'],
      strictness: 52,
      support: 76,
      academicPressure: 72,
      sandwichLoad: 8,
      stressBonus: 2,
      closenessBonus: -3,
      openMindedBonus: 22,
      religiosityBonus: -8,
      housingBias: 'rumah_sendiri',
      momWorksChance: 0.78,
      parentJobs: [
        { title: 'Eksekutif Multinasional', salary: 65000000 },
        { title: 'Diplomat Senior', salary: 54000000 },
        { title: 'Investor Modal Ventura', salary: 72000000 },
        { title: 'Konsultan Global Partner', salary: 68000000 }
      ]
    },
    birthNarrative: {
      birth: 'Bahasa asing, tiket pesawat, dan obrolan lintas negara menjadi latar akrab di rumah kami sejak aku pertama kali membuka mata.',
      sd: 'Aku tumbuh dengan buku berbahasa Inggris dan cerita perjalanan luar negeri, membuat pandanganku terbuka luas sejak dini.',
      smp: 'Kemampuan bahasa dan wawasan globalku melesat jauh, meski terkadang aku merasa agak asing dengan pergaulan kampung sekitar.',
      sma: 'Keluargaku terbiasa membidik kampus dunia dan karier lintas negara; bekal bahasaku matang, meski aku perlu usaha ekstra untuk membumi.'
    },
    eventTags: ['global_exposure', 'abroad_ready', 'local_disconnect']
  }
]);

const DYNAMICS_BY_ID = new Map(FAMILY_DYNAMICS.map((d) => [d.id, d]));

export function getStrataGroupInfo(strataId) {
  return STRATA_DYNAMIC_GROUPS[strataId] || STRATA_DYNAMIC_GROUPS.menengah;
}

export function getFamilyDynamicById(id) {
  if (!id || typeof id !== 'string') return null;
  return DYNAMICS_BY_ID.get(id) || null;
}

export function getFamilyDynamicsByStrata(strataId) {
  if (!strataId) return [];
  return FAMILY_DYNAMICS.filter((d) => Array.isArray(d.strataIds)
    ? d.strataIds.includes(strataId)
    : d.strataId === strataId);
}

export function isValidDynamicForStrata(dynamicId, strataId) {
  if (!dynamicId || !strataId) return false;
  const dyn = getFamilyDynamicById(dynamicId);
  if (!dyn) return false;
  return Array.isArray(dyn.strataIds) ? dyn.strataIds.includes(strataId) : dyn.strataId === strataId;
}

export function getDefaultFamilyDynamicForStrata(strataId) {
  const info = STRATA_DYNAMIC_GROUPS[strataId];
  if (!info) return null;
  return getFamilyDynamicById(info.defaultDynamicId);
}

export function resolveFamilyDynamic(strataId, requestedId = '', rng = null) {
  const candidates = getFamilyDynamicsByStrata(strataId);
  if (candidates.length === 0) return null;
  if (requestedId && isValidDynamicForStrata(requestedId, strataId)) {
    return getFamilyDynamicById(requestedId);
  }
  if (rng && typeof rng.pick === 'function') {
    return rng.pick(candidates);
  }
  if (rng && typeof rng.next === 'function') {
    const idx = Math.max(0, Math.min(candidates.length - 1, Math.floor(rng.next() * candidates.length)));
    return candidates[idx];
  }
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export function getFamilyDynamicNarrative(dynamicOrId, startStage = 'birth') {
  const dyn = typeof dynamicOrId === 'string' ? getFamilyDynamicById(dynamicOrId) : dynamicOrId;
  if (!dyn || !dyn.birthNarrative) return '';
  if (typeof dyn.birthNarrative === 'string') return dyn.birthNarrative;
  const key = String(startStage || 'birth').toLowerCase();
  return dyn.birthNarrative[key] || dyn.birthNarrative.birth || '';
}

export function hasFamilyDynamic(state, idOrTag) {
  if (!state || !state.char || !idOrTag) return false;
  const target = String(idOrTag).trim();
  if (!target) return false;
  const dynId = state.char.familyDynamic;
  if (!dynId) return false;
  if (dynId === target) return true;
  const dyn = getFamilyDynamicById(dynId);
  if (dyn && Array.isArray(dyn.eventTags) && dyn.eventTags.includes(target)) return true;
  if (Array.isArray(state.char.familyDynamicTags) && state.char.familyDynamicTags.includes(target)) return true;
  return false;
}

const MOD_LABEL_MAP = {
  kebahagiaan: 'Bahagia',
  kesehatan: 'Sehat',
  kecerdasan: 'Cerdas',
  penampilan: 'Tampil',
  disiplin: 'Disiplin',
  stres: 'Stres',
  keberuntungan: 'Hoki',
  empati: 'Empati',
  integritas: 'Integritas',
  keimanan: 'Iman',
  ketenaran: 'Ketenaran',
  atletisme: 'Atletis',
  kreativitas: 'Kreatif',
  kelekatan: 'Kelekatan',
  keluarga: 'Keluarga',
  sekolahKantor: 'Sekolah',
  kampung: 'Warga'
};

export function formatFamilyDynamicEffects(dynamicOrId) {
  const dyn = typeof dynamicOrId === 'string' ? getFamilyDynamicById(dynamicOrId) : dynamicOrId;
  if (!dyn || !dyn.statModifiers) return { pros: [], cons: [] };
  const pros = [];
  const cons = [];
  const pushDelta = (key, val, inverse = false) => {
    const n = Number(val) || 0;
    if (!n) return;
    const label = MOD_LABEL_MAP[key] || key;
    const sign = n > 0 ? `+${n}` : `${n}`;
    const txt = `${label} ${sign}`;
    const isGood = inverse ? n < 0 : n > 0;
    if (isGood) pros.push(txt);
    else cons.push(txt);
  };
  const m = dyn.statModifiers;
  for (const [k, v] of Object.entries(m.stats || {})) pushDelta(k, v, false);
  for (const [k, v] of Object.entries(m.hidden || {})) pushDelta(k, v, k === 'stres');
  for (const [k, v] of Object.entries(m.reputation || {})) pushDelta(k, v, false);
  if (m.iqDelta) pushDelta('IQ', m.iqDelta, false);
  if (m.englishDelta) pushDelta('Inggris', m.englishDelta, false);
  if (m.cashDelta > 0) pros.push('Uang Saku +');
  else if (m.cashDelta < 0) cons.push('Uang Saku -');
  return { pros, cons };
}

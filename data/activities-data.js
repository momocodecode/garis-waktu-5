import { ABROAD_COUNTRIES } from './visa-rules-data.js?v=v45';

export const BABY_ACTIONS = [
  { id: 'cry_milk', label: 'Menangis Minta Susu', ico: '🍼' },
  { id: 'crawl', label: 'Merangkak dan Eksplorasi', ico: '🧸' },
  { id: 'hug', label: 'Minta Digendong', ico: '🤱' },
  { id: 'babble', label: 'Tertawa dan Berceloteh', ico: '✨' },
  { id: 'blocks', label: 'Main Balok Warna', ico: '🧱' },
  { id: 'nap', label: 'Tidur Siang Tenang', ico: '🌙' }
];

export const TODDLER_ACTIONS = [
  { id: 'play_yard', label: 'Main di Teras Rumah', ico: '🏡' },
  { id: 'ask_why', label: 'Tanya "Kenapa?" Terus', ico: '❓', isQuestion: true },
  { id: 'story_book', label: 'Minta Dibacakan Cerita', ico: '📖' },
  { id: 'tidy_toys', label: 'Bantu Bereskan Mainan', ico: '🧹' },
  { id: 'tantrum_snack', label: 'Merajuk Minta Jajan', ico: '🍭' },
  { id: 'draw_paper', label: 'Menggambar di Kertas', ico: '🖍️' }
];

export const ACTIVITY_CATEGORIES = [
  { id: 'semua', label: 'Semua' },
  { id: 'kesehatan', label: 'Kesehatan' },
  { id: 'identitas', label: 'Identitas' },
  { id: 'pengembangan', label: 'Diri' },
  { id: 'sosial', label: 'Sosial' },
  { id: 'hiburan', label: 'Hiburan' },
  { id: 'hukum', label: 'Hukum' },
  { id: 'risiko', label: 'Risiko' },
  { id: 'utilitas', label: 'Sesi' }
];

export const ACTIVITIES_32 = [
  { id: 'doctor', name: 'Dokter', cat: 'kesehatan', ico: '🏥', minAge: 0, limit: 2 },
  { id: 'fitness', name: 'Olahraga', cat: 'kesehatan', ico: '💪', minAge: 6, limit: 99 },
  { id: 'fertility', name: 'Kesuburan', cat: 'kesehatan', ico: '🧬', minAge: 18, limit: 1 },
  { id: 'rehab', name: 'Rehabilitasi', cat: 'kesehatan', ico: '🩺', minAge: 15, limit: 1 },

  { id: 'identity', name: 'Identitas', cat: 'identitas', ico: '🪪', minAge: 6, limit: 2 },
  { id: 'pray', name: 'Ibadah', cat: 'identitas', ico: '🕌', minAge: 5, limit: 2 },
  { id: 'accessories', name: 'Penampilan', cat: 'identitas', ico: '👓', minAge: 0, limit: 99 },

  { id: 'mind_body', name: 'Hobi', cat: 'pengembangan', ico: '📚', minAge: 6, limit: 4 },
  { id: 'jogging', name: 'Jogging', cat: 'pengembangan', ico: '🏃', minAge: 8, limit: 2 },
  { id: 'cfd', name: 'Car Free Day', cat: 'hiburan', ico: '🌤️', minAge: 6, limit: 2 },
  { id: 'gym', name: 'Gym', cat: 'pengembangan', ico: '🏋️', minAge: 14, limit: 2 },
  { id: 'meditation', name: 'Meditasi', cat: 'pengembangan', ico: '🧘', minAge: 10, limit: 2 },
  { id: 'salon', name: 'Salon', cat: 'pengembangan', ico: '✂️', minAge: 6, limit: 2 },
  { id: 'plastic_surgery', name: 'Bedah Plastik', cat: 'pengembangan', ico: '✨', minAge: 18, limit: 1 },

  { id: 'love', name: 'Asmara', cat: 'sosial', ico: '💘', minAge: 13, limit: 2 },
  { id: 'adoption', name: 'Adopsi Anak', cat: 'sosial', ico: '👶', minAge: 25, limit: 1 },
  { id: 'fame', name: 'Ketenaran', cat: 'sosial', ico: '🌟', minAge: 16, requireFame: true, limit: 2 },
  { id: 'royalty', name: 'Keraton', cat: 'sosial', ico: '👑', minAge: 6, requireRoyal: true, limit: 2 },
  { id: 'high_society', name: 'Lingkar Elite', cat: 'sosial', ico: '💎', minAge: 18, requireElite: true, limit: 3 },

  { id: 'movie', name: 'Bioskop', cat: 'hiburan', ico: '🎬', minAge: 5, limit: 2 },
  { id: 'zoo', name: 'Kebun Binatang', cat: 'hiburan', ico: '🐅', minAge: 4, limit: 2 },
  { id: 'nightlife', name: 'Nongkrong Malam', cat: 'hiburan', ico: '☕', minAge: 15, limit: 2 },
  { id: 'vacation', name: 'Liburan', cat: 'hiburan', ico: '✈️', minAge: 17, limit: 2 },
  { id: 'pets', name: 'Hewan Peliharaan', cat: 'hiburan', ico: '🐈', minAge: 6, limit: 1 },
  { id: 'race', name: 'Balap', cat: 'hiburan', ico: '🏍️', minAge: 15, limit: 2 },
  { id: 'fishing', name: 'Mancing Galatama', cat: 'hiburan', ico: '🎣', minAge: 8, limit: 2 },

  { id: 'licences', name: 'Lisensi', cat: 'hukum', ico: '📄', minAge: 0, limit: 5 },
  { id: 'lawsuit', name: 'Gugatan Hukum', cat: 'hukum', ico: '⚖️', minAge: 18, limit: 1 },
  { id: 'will', name: 'Surat Wasiat', cat: 'hukum', ico: '📜', minAge: 18, limit: 1 },
  { id: 'emigrate', name: 'Merantau', cat: 'hukum', ico: '🧳', minAge: 17, limit: 1 },

  { id: 'gamble', name: 'Judi', cat: 'risiko', ico: '🎰', minAge: 16, limit: 3 },
  { id: 'animal_race', name: 'Lomba Hewan', cat: 'risiko', ico: '🐓', minAge: 10, limit: 2 },
  { id: 'lottery', name: 'Undian', cat: 'risiko', ico: '🎟️', minAge: 17, limit: 2 },
  { id: 'sweepstakes', name: 'Giveaway', cat: 'risiko', ico: '🎁', minAge: 10, limit: 2 },
  { id: 'crime', name: 'Kriminalitas', cat: 'risiko', ico: '🚨', minAge: 8, limit: 2 },

  { id: 'time_machine', name: 'Putar Waktu', cat: 'utilitas', ico: '⏪', minAge: 1, limit: 99 },
  { id: 'surrender', name: 'Akhiri Hidup', cat: 'utilitas', ico: '🏳️', minAge: 0, limit: 1 }
];

export const ACTIVITY_FILTER_TABS = [
  { id: 'semua', label: 'Semua' },
  { id: 'pengaruh', label: 'Pengaruh' },
  { id: 'kesehatan_diri', label: 'Kesehatan & Diri' },
  { id: 'hiburan_sosial', label: 'Hiburan & Sosial' },
  { id: 'hukum_risiko', label: 'Hukum & Risiko' }
];

export const ACTIVITY_HUB_SECTIONS = [
  {
    id: 'status_pengaruh',
    title: 'STATUS & PENGARUH',
    filterCat: 'pengaruh',
    highlight: true,
    items: [
      { id: 'royalty', title: 'Keraton', sub: 'Trah ningrat, gelar adat & pengaruh istana', ico: '👑', minAge: 6, requireRoyal: true, hideIfNotRoyal: true, openType: 'keraton_dashboard', tone: 'gold', keywords: 'keraton ningrat bangsawan gelar adat istana' },
      { id: 'fame', title: 'Ketenaran', sub: 'Dashboard 2x2: podcast, iklan BA, memoar & brand pribadi', ico: '🌟', minAge: 16, requireFame: true, openType: 'fame_dashboard', tone: 'amber', keywords: 'ketenaran fame artis seleb iklan podcast memoar brand klarifikasi' },
      { id: 'crime', title: 'Dunia Bawah', sub: 'Sindikat, aksi kriminal & operasi jaringan gelap', ico: '🚨', minAge: 8, openType: 'underworld_dashboard', tone: 'crimson', keywords: 'kriminal dunia bawah sindikat maling copet curanmor korupsi' },
      { id: 'high_society', title: 'Lingkar Elite', sub: 'Klub eksklusif, jejaring taipan & galeri seni', ico: '💎', minAge: 18, requireElite: true, openType: 'elite_dashboard', tone: 'indigo', keywords: 'elite taipan konglomerat eksklusif klub' }
    ]
  },
  {
    id: 'kesehatan_diri',
    title: 'KESEHATAN & PENGEMBANGAN DIRI',
    filterCat: 'kesehatan_diri',
    items: [
      { id: 'doctor', title: 'Dokter & Klinik', sub: 'Periksa medis, BPJS, terapi & vaksinasi', ico: '🏥', minAge: 0, openType: 'activity_options', keywords: 'dokter klinik rumah sakit puskesmas bpjs sakit terapi vaksin' },
      { id: 'fitness', title: 'Olahraga & Fitness', sub: 'Gym, jogging, latihan rumah & klub olahraga', ico: '💪', minAge: 6, openType: 'fitness_hub', keywords: 'olahraga fitness gym jogging lari kardio klub otot' },
      { id: 'mind_body', title: 'Hobi & Belajar', sub: 'Toko buku, perpustakaan, berkebun & pola makan', ico: '📚', minAge: 6, openType: 'activity_options', keywords: 'hobi buku perpustakaan baca berkebun diet memori' },
      { id: 'meditation', title: 'Meditasi', sub: 'Tarik napas, yoga & redakan stres harian', ico: '🧘', minAge: 10, openType: 'activity_options', keywords: 'meditasi yoga relaksasi stres tenang napas' },
      { id: 'appearance_hub', title: 'Penampilan & Perawatan', sub: 'Gaya avatar, salon spa & klinik estetika', ico: '✨', minAge: 0, openType: 'appearance_hub', keywords: 'penampilan avatar aksesoris kacamata salon pangkas rambut spa bedah plastik skincare laser' },
      { id: 'fertility', title: 'Kesuburan', sub: 'Konsultasi promil, KB & program bayi tabung', ico: '🧬', minAge: 18, openType: 'activity_options', keywords: 'kesuburan promil kb hamil bayi tabung' },
      { id: 'rehab', title: 'Rehabilitasi', sub: 'Pulihkan kecanduan di BNN atau pesantren rehab', ico: '🩺', minAge: 15, openType: 'activity_options', keywords: 'rehab rehabilitasi kecanduan bnn rokok alkohol judi' }
    ]
  },
  {
    id: 'sosial_hiburan_mistis',
    title: 'SOSIAL, HIBURAN & MISTIS',
    filterCat: 'hiburan_sosial',
    items: [
      { id: 'love', title: 'Asmara', sub: 'Cari pasangan, ta\'aruf & aplikasi kencan', ico: '💘', minAge: 13, openType: 'activity_options', keywords: 'asmara cinta pacar taaruf dating app kencan jodoh' },
      { id: 'adoption', title: 'Adopsi Anak', sub: 'Angkat anak kerabat atau melalui lembaga resmi', ico: '👶', minAge: 25, openType: 'activity_options', keywords: 'adopsi anak angkat panti keluarga' },
      { id: 'spiritual_hub', title: 'Ibadah & Identitas', sub: 'Doa, sedekah, ziarah, pindah agama & ganti nama', ico: '🕌', minAge: 5, openType: 'spiritual_hub', keywords: 'ibadah doa agama sedekah zakat ziarah identitas ganti nama gender' },
      { id: 'fishing', title: 'Mancing Galatama', abroadTitle: 'Memancing Danau / Laut', sub: 'Adu tangkas memancing & koleksi ikan langka', ico: '🎣', minAge: 8, openType: 'fishing_minigame_modal', keywords: 'mancing galatama ikan danau laut sungai' },
      { id: 'movie', title: 'Bioskop', sub: 'Nonton film layar lebar sendiri atau bareng', ico: '🎬', minAge: 5, openType: 'activity_options', keywords: 'bioskop film nonton hiburan' },
      { id: 'zoo', title: 'Kebun Binatang', sub: 'Rekreasi santai & wisata satwa nusantara', ico: '🐅', minAge: 4, openType: 'activity_options', keywords: 'kebun binatang zoo satwa wisata rekreasi' },
      { id: 'nightlife', title: 'Nongkrong Malam', sub: 'Warkop, kafe malam, karaoke & klub hiburan', ico: '☕', minAge: 15, openType: 'activity_options', keywords: 'nongkrong warkop kafe malam kopi rokok karaoke klub' },
      { id: 'cfd', title: 'Car Free Day', abroadTitle: 'Lari Pagi / Taman Kota', sub: 'Jalan santai, olahraga pagi & kulineran akhir pekan', ico: '🌤️', minAge: 6, openType: 'activity_options', keywords: 'cfd car free day taman kota lari pagi jajan kuliner' },
      { id: 'vacation', title: 'Liburan', sub: 'Wisata domestik & pelesir mancanegara', ico: '✈️', minAge: 17, openType: 'activity_options', keywords: 'liburan wisata travel pelesir luar negeri bali' },
      { id: 'race', title: 'Balap', sub: 'Sirkuit resmi, drag motor & adu kecepatan', ico: '🏍️', minAge: 15, openType: 'activity_options', keywords: 'balap motor mobil sirkuit balap liar' },
      { id: 'pets', title: 'Hewan Peliharaan', sub: 'Adopsi kucing, burung kicau & teman di rumah', ico: '🐈', minAge: 6, openType: 'activity_options', keywords: 'hewan peliharaan kucing burung pet adopsi' },
      { id: 'mystic_hub', title: 'Mistis & Properti Angker', sub: 'Ruwatan ustadz, orang pintar & konten uji nyali', ico: '🕯️', minAge: 10, openType: 'mystic_hub', keywords: 'mistis angker hantu ruwatan ustadz orang pintar paranormal uji nyali properti' }
    ]
  },
  {
    id: 'hukum_merantau_risiko',
    title: 'HUKUM, MERANTAU & RISIKO',
    filterCat: 'hukum_risiko',
    items: [
      { id: 'licences', title: 'Lisensi & Dokumen', sub: 'e-KTP, SIM 11 golongan, Paspor, NPWP & SKCK', ico: '📄', minAge: 0, openType: 'activity_options', keywords: 'lisensi dokumen ktp sim paspor npwp ikd skck kia' },
      { id: 'emigrate', title: 'Merantau & Pindah', sub: 'Pindah kota, visa luar negeri, Ausbildung & WHV', ico: '🧳', minAge: 17, openType: 'activity_options', keywords: 'merantau pindah negara luar negeri visa ausbildung whv ppi' },
      { id: 'lawsuit', title: 'Gugatan Hukum', sub: 'Tuntut sengketa nyata lewat LBH atau pengacara', ico: '⚖️', minAge: 18, openType: 'activity_options', keywords: 'gugatan hukum pengacara lbh tuntut pengadilan kasus sengketa' },
      { id: 'will', title: 'Surat Wasiat', sub: 'Atur pembagian warisan & hibah keluarga', ico: '📜', minAge: 18, openType: 'activity_options', keywords: 'wasiat warisan hibah faraid wakaf' },
      { id: 'chance_hub', title: 'Taruhan & Undian', sub: 'Judi, slot, lomba balap, undian & giveaway', ico: '🎰', minAge: 10, openType: 'chance_hub', keywords: 'taruhan judi slot kasino gaple sabung ayam burung kicau togel lotere undian doorprize giveaway' },
      { id: 'surrender', title: 'Akhiri Hidup', sub: 'Tutup perjalanan hidup generasi saat ini', ico: '🏳️', minAge: 0, openType: 'activity_options', keywords: 'akhiri hidup menyerah surrender' }
    ]
  }
];

export const EMIGRATION_COUNTRIES = ABROAD_COUNTRIES.map((c) => ({
  id: c.id,
  name: c.name,
  abroadCity: c.abroadCity,
  cost: c.emigrationCost,
  langKey: c.langKey,
  langMin: c.langMin,
  salaryMult: c.salaryMult,
  livingCostMult: c.livingCostMult,
  taxRate: c.taxRate,
  region: c.region,
  regionTab: c.regionTab,
  visaArchetype: c.visaArchetype,
  prAllowed: c.prAllowed,
  visaSummary: c.visaSummary,
  specialPrograms: c.specialPrograms || []
}));

// Buku: Fiksi (+Kreativitas via Kuis), Non-Fiksi (+Kecerdasan via Kuis), Komik/Brainrot (0 stat; 2 th berturut-turut -> Kecerdasan turun!)
export const BOOK_CATALOG = [
  {
    id: 'fiksi_dongeng', name: 'Kumpulan Dongeng Nusantara', genre: 'fiksi', genreLabel: 'Fiksi',
    cost: 60000, gain: 6, happy: 5, minAge: 6,
    quiz: [
      { q: 'Dalam cerita fiksi, pesan moral yang ingin disampaikan penulis disebut...', opts: ['Alur', 'Amanat', 'Latar', 'Prolog'], a: 1 },
      { q: 'Tokoh utama yang membawa konflik positif dalam dongeng umumnya disebut...', opts: ['Protagonis', 'Antagonis', 'Figuran', 'Narator'], a: 0 }
    ]
  },
  {
    id: 'fiksi_laskar', name: 'Novel Laskar Pelangi', genre: 'fiksi', genreLabel: 'Fiksi',
    cost: 95000, gain: 8, happy: 6, minAge: 10,
    quiz: [
      { q: 'Latar utama kisah perjuangan anak-anak sekolah di novel Laskar Pelangi berada di pulau...', opts: ['Belitung', 'Lombok', 'Nias', 'Buru'], a: 0 },
      { q: 'Unsur yang membangun suasana waktu dan tempat dalam novel disebut...', opts: ['Metafora', 'Setting atau Latar', 'Klimaks', 'Epilog'], a: 1 }
    ]
  },
  {
    id: 'fiksi_fantasi', name: 'Novel Fantasi Misteri', genre: 'fiksi', genreLabel: 'Fiksi',
    cost: 115000, gain: 9, happy: 6, minAge: 12,
    quiz: [
      { q: 'Teknik menyembunyikan petunjuk awal yang baru terungkap di akhir cerita disebut...', opts: ['Foreshadowing', 'Monolog', 'Plagiasi', 'Sinopsis'], a: 0 },
      { q: 'Puncak ketegangan konflik dalam sebuah cerita fiksi disebut...', opts: ['Orientasi', 'Klimaks', 'Resolusi', 'Koda'], a: 1 }
    ]
  },
  {
    id: 'nonfiksi_sains', name: 'Ensiklopedia Sains Populer', genre: 'non_fiksi', genreLabel: 'Non-Fiksi',
    cost: 120000, gain: 7, happy: 3, minAge: 7,
    quiz: [
      { q: 'Proses perubahan wujud zat dari cair menjadi gas karena pemanasan disebut...', opts: ['Mengembun', 'Menguap', 'Menyublim', 'Membeku'], a: 1 },
      { q: 'Planet terbesar dalam tata surya kita adalah...', opts: ['Saturnus', 'Mars', 'Jupiter', 'Neptunus'], a: 2 }
    ]
  },
  {
    id: 'nonfiksi_sejarah', name: 'Sejarah Ekonomi Nusantara', genre: 'non_fiksi', genreLabel: 'Non-Fiksi',
    cost: 135000, gain: 8, happy: 3, minAge: 11,
    quiz: [
      { q: 'Kerajaan maritim besar di Sumatra yang menjadi pusat perdagangan abad ke-7 adalah...', opts: ['Sriwijaya', 'Tarumanegara', 'Singasari', 'Pajajaran'], a: 0 },
      { q: 'Kenaikan harga barang secara umum dan terus-menerus dalam ekonomi disebut...', opts: ['Deflasi', 'Inflasi', 'Devaluasi', 'Subsidi'], a: 1 }
    ]
  },
  {
    id: 'nonfiksi_kbbi', name: 'Kamus Besar KBBI', genre: 'non_fiksi', genreLabel: 'Non-Fiksi',
    cost: 260000, gain: 10, happy: 2, minAge: 12,
    quiz: [
      { q: 'Penulisan kata baku yang tepat menurut KBBI adalah...', opts: ['Apotik', 'Apotek', 'Aktifitas', 'Praktek'], a: 1 },
      { q: 'Penulisan kata baku yang benar untuk "resiko" adalah...', opts: ['Risiko', 'Resikho', 'Riziko', 'Risyiko'], a: 0 }
    ]
  },
  {
    id: 'komik_slapstick', name: 'Komik Slapstick Viral', genre: 'brainrot', genreLabel: 'Komik Brainrot',
    cost: 45000, gain: 0, happy: 4, minAge: 6,
    quiz: []
  },
  {
    id: 'buku_brainrot', name: 'Kompilasi Tren Gosip', genre: 'brainrot', genreLabel: 'Komik Brainrot',
    cost: 40000, gain: 0, happy: 3, minAge: 8,
    quiz: []
  }
];

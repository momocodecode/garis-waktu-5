// Katalog data aplikasi Menu HP & Ekosistem Era Modern (Kloter 3)
import { ELECTRONICS_PHONES, formatPhoneShortSpec, PHONE_TIER_LABELS } from './assets-shop-data.js?v=v45';
import { getCity } from './eras.js?v=v45';

export const PHONE_APPS = [
  {
    id: 'chataja',
    name: 'ChatAja',
    smsName: 'SMS & Telepon',
    ico: 'chat',
    color: '#25D366',
    minAge: 8,
    requiresSmartphone: false,
    modalType: 'phone_chataja',
    desc: 'Pesan dari keluarga, pasangan, teman, dan atasan.'
  },
  {
    id: 'twt',
    name: 'Twt (X)',
    ico: 'twt',
    color: '#0F172A',
    minAge: 13,
    requiresSmartphone: true,
    modalType: 'phone_twt',
    desc: 'Linimasa cuitan, opini, viral, dan risiko hujatan.'
  },
  {
    id: 'ig',
    name: 'Instagram',
    ico: 'ig',
    color: '#E1306C',
    minAge: 13,
    requiresSmartphone: true,
    modalType: 'phone_ig',
    desc: 'Galeri foto, Reels, pengikut, dan kerja sama endorse.'
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    ico: 'tiktok',
    color: '#111827',
    minAge: 13,
    requiresSmartphone: true,
    modalType: 'phone_tiktok',
    desc: 'Video vertikal FYP, live streaming, dan peluang viral tinggi.'
  },
  {
    id: 'ngojek',
    name: 'Ngojek',
    ico: 'motor',
    color: '#00AA13',
    minAge: 10,
    requiresSmartphone: true,
    modalType: 'phone_ngojek',
    desc: 'PesanMakan, ojek cepat, & mode mitra driver.'
  },
  {
    id: 'belanjaaja',
    name: 'BelanjaAja',
    ico: 'bag',
    color: '#EE4D2D',
    minAge: 10,
    requiresSmartphone: true,
    modalType: 'phone_belanjaaja',
    desc: 'Belanja kebutuhan, kado NPC, gadget & promo tanggal kembar.'
  },
  {
    id: 'mbanking',
    name: 'M-Banking',
    ico: 'bank',
    color: '#1D4ED8',
    minAge: 17,
    requiresSmartphone: true,
    modalType: 'phone_mbanking',
    desc: 'Mutasi, top-up E-Wallet, transfer keluarga & bayar tagihan.'
  },
  {
    id: 'lokerku',
    name: 'LokerKu',
    ico: 'career',
    color: '#0284C7',
    minAge: 17,
    requiresSmartphone: true,
    modalType: 'phone_lokerku',
    desc: 'Lowongan kerja formal & remote sesuai ijazah dan SKCK.'
  },
  {
    id: 'pinjol',
    name: 'Pinjol',
    ico: 'warn',
    color: '#DC2626',
    minAge: 18,
    requiresSmartphone: true,
    modalType: 'phone_pinjol',
    desc: 'Pantau SLIK OJK, cicilan aktif, pinjol legal vs ilegal.'
  },
  {
    id: 'jodohin',
    name: 'JodohIn',
    ico: 'heart',
    color: '#EC4899',
    minAge: 18,
    requiresSmartphone: true,
    modalType: 'match_swipe_modal',
    desc: 'Cari jodoh lewat kartu swipe visual lengkap dengan bio singkat.'
  },
  {
    id: 'pasar_modal',
    name: 'Pasar Modal',
    ico: 'chart',
    color: '#059669',
    minAge: 18,
    requiresSmartphone: true,
    modalType: 'investments_modal',
    desc: 'Shortcut cepat Saham IDX, Kripto, & Emas Antam.'
  },
  {
    id: 'usaha',
    name: 'Usaha',
    ico: 'store',
    color: '#B45309',
    minAge: 18,
    requiresSmartphone: true,
    modalType: 'nav_career_business',
    desc: 'Shortcut cepat ke tab Wirausaha, Holding Group, & IPO.'
  },
  {
    id: 'notes',
    name: 'Catatan',
    ico: 'calendar',
    color: '#D97706',
    minAge: 6,
    requiresSmartphone: false,
    modalType: 'phone_notes',
    desc: 'Ringkasan catatan umur ini, tagihan, dan agenda aktif.'
  },
  {
    id: 'settings',
    name: 'Pengaturan',
    ico: 'wrench',
    color: '#475569',
    minAge: 6,
    requiresSmartphone: false,
    modalType: 'phone_settings',
    desc: 'Ganti HP aktif, wallpaper, lockscreen, IKD & paket data.'
  }
];

export const LOCAL_PARODY_TRACKS = [
  { id: 't1', title: 'Senja di Angkringan', artist: 'Kopi & Kawan' },
  { id: 't2', title: 'Kereta Sore ke Bandung', artist: 'Stasiun 99' },
  { id: 't3', title: 'Hujan di Sudirman', artist: 'Lampu Kota' },
  { id: 't4', title: 'Ombak Pantai Selatan', artist: 'Sore Santai' },
  { id: 't5', title: 'Rindu Kampung Halaman', artist: 'Nada Nusantara' },
  { id: 't6', title: 'Lembur Tanpa Batas', artist: 'Kafein Indie' }
];

export function getWeatherWidgetForLocation(state) {
  const country = state?.char?.country || 'Indonesia';
  const abroadCity = state?.char?.abroadCity || '';
  const cityObj = getCity(state?.char?.cityId || 'jakarta');
  const locName = country !== 'Indonesia' ? (abroadCity || country) : (cityObj?.name || 'Jakarta');
  const yr = (state?.char?.birthYear || 2000) + (state?.char?.age || 0);
  const seed = Math.abs(yr * 17 + locName.length * 13);

  if (country !== 'Indonesia') {
    const coldCountries = new Set(['Jepang', 'Korea Selatan', 'Jerman', 'Inggris', 'Belanda', 'Amerika Serikat', 'Kanada', 'Swiss', 'Prancis']);
    if (coldCountries.has(country)) {
      const pool = [
        { ico: '⛅', temp: 14, desc: 'Sejuk Berawan' },
        { ico: '🌧️', temp: 11, desc: 'Gerimis Dingin' },
        { ico: '❄️', temp: 3, desc: 'Salju Ringan' },
        { ico: '🌤️', temp: 19, desc: 'Cerah Segar' }
      ];
      return { locName, country, ...pool[seed % pool.length] };
    }
    const warmPool = [
      { ico: '☀️', temp: 31, desc: 'Cerah Tropis' },
      { ico: '🌤️', temp: 28, desc: 'Berawan Cerah' },
      { ico: '🌦️', temp: 26, desc: 'Hujan Singkat' }
    ];
    return { locName, country, ...warmPool[seed % warmPool.length] };
  }

  const coolCities = new Set(['bandung', 'malang', 'bukittinggi', 'bogor', 'batu']);
  const isCool = coolCities.has(String(state?.char?.cityId || '').toLowerCase());
  const idPool = isCool
    ? [
        { ico: '🌤️', temp: 23, desc: 'Sejuk Cerah' },
        { ico: '🌦️', temp: 21, desc: 'Gerimis Sore' },
        { ico: '⛅', temp: 24, desc: 'Berawan Teduh' }
      ]
    : [
        { ico: '☀️', temp: 32, desc: 'Cerah Terik' },
        { ico: '🌤️', temp: 30, desc: 'Cerah Berawan' },
        { ico: '🌦️', temp: 27, desc: 'Hujan Lokal' },
        { ico: '⛅', temp: 29, desc: 'Lembap Teduh' }
      ];
  return { locName, country: 'Indonesia', ...idPool[seed % idPool.length] };
}

export const PHONE_WALLPAPERS = [
  {
    id: 'sky',
    name: 'Biru Langit',
    light: 'linear-gradient(155deg, #DBEAFE 0%, #EFF6FF 44%, #FCE7F3 100%)',
    dark: 'linear-gradient(160deg, #0F172A 0%, #1E293B 55%, #0C4A6E 100%)',
    lockBg: 'linear-gradient(165deg, #1E3A8A 0%, #0F172A 62%, #1E1B4B 100%)',
    swatch: 'linear-gradient(135deg, #60A5FA, #F472B6)'
  },
  {
    id: 'sunset',
    name: 'Senja Hangat',
    light: 'linear-gradient(160deg, #FFEDD5 0%, #FECDD3 52%, #E0E7FF 100%)',
    dark: 'linear-gradient(165deg, #431407 0%, #4C1D3D 55%, #1E1B4B 100%)',
    lockBg: 'linear-gradient(165deg, #9A3412 0%, #4C1D3D 58%, #172554 100%)',
    swatch: 'linear-gradient(135deg, #FB923C, #F43F5E)'
  },
  {
    id: 'forest',
    name: 'Hutan Kabut',
    light: 'linear-gradient(160deg, #DCFCE7 0%, #ECFDF5 50%, #E0F2FE 100%)',
    dark: 'linear-gradient(165deg, #052E16 0%, #064E3B 55%, #0F172A 100%)',
    lockBg: 'linear-gradient(165deg, #065F46 0%, #064E3B 55%, #0F172A 100%)',
    swatch: 'linear-gradient(135deg, #34D399, #0284C7)'
  },
  {
    id: 'indigo',
    name: 'Malam Indigo',
    light: 'linear-gradient(160deg, #E0E7FF 0%, #EDE9FE 52%, #F1F5F9 100%)',
    dark: 'linear-gradient(165deg, #090D1F 0%, #1E1B4B 55%, #312E81 100%)',
    lockBg: 'linear-gradient(165deg, #1E1B4B 0%, #312E81 55%, #0F172A 100%)',
    swatch: 'linear-gradient(135deg, #6366F1, #312E81)'
  },
  {
    id: 'graphite',
    name: 'Grafit Minimal',
    light: 'linear-gradient(160deg, #F1F5F9 0%, #E2E8F0 55%, #CBD5E1 100%)',
    dark: 'linear-gradient(165deg, #09090B 0%, #18181B 58%, #27272A 100%)',
    lockBg: 'linear-gradient(165deg, #18181B 0%, #27272A 58%, #09090B 100%)',
    swatch: 'linear-gradient(135deg, #64748B, #0F172A)'
  }
];

export const TWT_POST_STYLES = [
  { id: 'keseharian', label: 'Keseharian', hint: 'Aman & akrab', risk: 'rendah' },
  { id: 'edukasi', label: 'Thread Edukasi', hint: 'Stabil & dihargai', risk: 'rendah' },
  { id: 'kontroversi', label: 'Opini / Hot Take', hint: 'Viral atau cancel / UU ITE', risk: 'tinggi' },
  { id: 'endorse', label: 'Promosi / Endorse', hint: 'Cairkan 1.000+ pengikut', risk: 'sedang' }
];

export const SOCIAL_CAPTIONS = {
  x: {
    keseharian: [
      'Baru selesai beraktivitas hari ini, kopi susu sore memang obat paling ampuh.',
      'Kadang hal paling menenangkan itu pulang tepat waktu dan istirahat cukup.',
      'Catatan kecil hari ini: pelan-pelan yang penting terus jalan.'
    ],
    edukasi: [
      'Thread singkat: cara mengatur anggaran bulanan supaya tabungan nggak selalu bocor.',
      '3 kebiasaan belajar yang bikin fokus jauh lebih awet tanpa burnout.',
      'Ringkasan pengalaman soal dokumen penting & persiapan karier sejak muda.'
    ],
    kontroversi: [
      'Unpopular opinion: budaya lembur tanpa batas sering jadi tanda manajemen yang buruk.',
      'Serius nanya, kenapa banyak produk viral harganya nggak masuk akal sama kualitasnya?',
      'Kritik pedas buat layanan publik dan oknum yang bikin urusan warga makin ribet.'
    ],
    endorse: [
      'Rekomendasi gear & layanan harian yang sudah kupakai sendiri bulan ini. #Ad',
      'Kolaborasi konten bareng brand lokal favorit. Cek detailnya di bio! #KerjaSama'
    ]
  },
  ig: {
    vlog: [
      'Potret sudut kota sore ini, cahaya matahari lagi pas banget.',
      'Reels singkat: rutinitas produktif dari pagi sampai menjelang malam.',
      'Berbagi momen kecil yang layak disimpan di galeri.'
    ],
    edukasi: [
      'Carousel tips praktis yang bisa langsung dicoba minggu ini.',
      'Catatan visual sederhana seputar keuangan & pengembangan diri.'
    ],
    kontroversi: [
      'Buka diskusi di kolom komentar soal tren gaya hidup yang lagi ramai dibahas.'
    ]
  },
  tt: {
    vlog: [
      'POV: sehari jadi diriku versi jujur tanpa filter.',
      'Cobain spot & makanan viral, layak nggak ya?',
      'Live santai sambil ngobrol dan jawab pertanyaan di komentar.'
    ],
    edukasi: [
      '60 detik bahas tips yang jarang orang ceritain.',
      'Trik cepat yang paling sering ditanya di DM!'
    ],
    kontroversi: [
      'Spill pendapat jujur soal drama yang lagi rame di FYP.'
    ]
  }
};

export const SOCIAL_COMMENT_POOLS = {
  positive: [
    { user: '@dina.r', text: 'Setuju banget! Relate parah sama ceritanya.' },
    { user: '@bagas_pr', text: 'Daging semua isinya, langsung aku simpan!' },
    { user: '@salsabilla', text: 'Kualitasnya makin rapi aja sih, semangat terus!' },
    { user: '@raka.m', text: 'Asli ini bermanfaat banget, makasih sudah berbagi.' }
  ],
  viral: [
    { user: '@infokekinian', text: 'Masuk beranda terus dari tadi, rame banget!' },
    { user: '@nabila.put', text: 'Akhirnya ada yang bahas ini dengan jelas, repost ah.' },
    { user: '@arif_w', text: 'Meledak nih! Jangan lupa istirahat abis baca notif.' },
    { user: '@fajar.id', text: 'Baru liat udah ribuan suka aja, mantap!' }
  ],
  cancel: [
    { user: '@netizen_jujur', text: 'Agak nggak pas sih ngomong kayak gitu di ruang publik.' },
    { user: '@koko_m', text: 'Waduh, siap-siap aja ini pasti jadi bahan rujak timeline.' },
    { user: '@tania.s', text: 'Harusnya riset dulu sebelum bikin opini sekeras ini.' },
    { user: '@reza_08', text: 'Maaf ya, kali ini unfollow dulu. Kurang bijak.' }
  ],
  uu_ite: [
    { user: '@hukum_kita', text: 'Hati-hati, kalimat seperti ini berpotensi kena pasal UU ITE.' },
    { user: '@warga_sipil', text: 'Sudah banyak yang screenshot dan mention pihak terkait!' },
    { user: '@bimo.k', text: 'Mending segera hapus & klarifikasi sebelum makin melebar.' }
  ],
  endorse: [
    { user: '@alya_n', text: 'Wah keren udah masuk kerja sama brand!' },
    { user: '@dimas.t', text: 'Info link promonya dong kalau masih ada.' }
  ]
};

export const CARRIER_POOL = {
  ID: ['TelkomSel', 'Indosat', 'XL Axiata'],
  SG: ['Singtel', 'StarHub'],
  MY: ['Maxis', 'CelcomDigi'],
  JP: ['Docomo', 'SoftBank'],
  GB: ['EE', 'Vodafone UK'],
  US: ['T-Mobile', 'Verizon'],
  AU: ['Telstra', 'Optus'],
  DE: ['Telekom', 'Vodafone DE'],
  DEFAULT: ['GlobalNet', 'Roam5G']
};

export const FOOD_DELIVERY_MENU = [
  { id: 'food_geprek', name: 'Ayam Geprek Jumbo + Es Teh', basePrice: 36000, serviceFee: 7000, shippingFee: 9000, health: -2, happy: 3, stress: -4 },
  { id: 'food_kopi', name: 'Kopi Susu Gula Aren Kekinian', basePrice: 32000, serviceFee: 5000, shippingFee: 8000, health: -1, happy: 2, stress: -4 },
  { id: 'food_boba', name: 'Boba Brown Sugar + Roti Bakar', basePrice: 48000, serviceFee: 6000, shippingFee: 9000, health: -3, happy: 3, stress: -3 },
  { id: 'food_sehat', name: 'Salad Box & Jus Buah Segar', basePrice: 58000, serviceFee: 6000, shippingFee: 10000, health: 4, happy: 2, stress: -3 },
  { id: 'food_martabak', name: 'Martabak Manis Spesial Malam', basePrice: 68000, serviceFee: 8000, shippingFee: 11000, health: -4, happy: 4, stress: -5 }
];

export const RIDE_OPTIONS = [
  { id: 'ride_motor', name: 'Ngojek Motor Cepat', basePrice: 18000, serviceFee: 3000, shippingFee: 0, stress: -4, happy: 2 },
  { id: 'ride_mobil', name: 'Ngojek Mobil Nyaman', basePrice: 45000, serviceFee: 5000, shippingFee: 0, stress: -7, happy: 4 }
];

export const ONLINE_SHOP_CATALOG = [
  {
    id: 'shop_sembako',
    name: 'Paket Kebutuhan Harian & Sabun',
    category: 'kebutuhan',
    basePrice: 120000,
    shippingFee: 15000,
    serviceFee: 3000,
    minYear: 2010,
    minAge: 10,
    effect: { kesehatan: 2, stres: -2 },
    effectTag: '+2 Sehat · -2 Stres',
    desc: 'Kebutuhan bulanan praktis tanpa antre ke pasar.'
  },
  {
    id: 'shop_buku',
    name: 'Buku Pengembang Diri & Karir',
    category: 'buku',
    basePrice: 145000,
    shippingFee: 14000,
    serviceFee: 3000,
    minYear: 2010,
    minAge: 10,
    effect: { kecerdasan: 3, stres: -1 },
    effectTag: '+3 Cerdas · -1 Stres',
    desc: 'Menambah wawasan dan kesiapan belajar/kerja.'
  },
  {
    id: 'shop_kado_ortu',
    name: 'Kado Spesial Orang Tua',
    category: 'kado',
    basePrice: 250000,
    shippingFee: 18000,
    serviceFee: 4000,
    minYear: 2010,
    minAge: 10,
    giftGroup: 'parents',
    effectTag: '+9 Akrab Ortu · Berbakti',
    desc: 'Dikirim langsung ke rumah orang tua (+kedekatan & berbakti).'
  },
  {
    id: 'shop_kado_pasangan',
    name: 'Buket & Kado Pasangan',
    category: 'kado',
    basePrice: 320000,
    shippingFee: 20000,
    serviceFee: 5000,
    minAge: 15,
    giftGroup: 'partner',
    effectTag: '+12 Akrab Pasangan',
    desc: 'Kejutan manis untuk pasangan agar hubungan makin erat.'
  },
  {
    id: 'shop_kemeja_batik',
    name: 'Kemeja Batik Sutra & Blazer Formal',
    category: 'pakaian',
    possessionId: 'att_batik_formal',
    possessionCategory: 'pakaian',
    possessionIco: 'bag',
    basePrice: 850000,
    shippingFee: 22000,
    serviceFee: 6000,
    minYear: 2010,
    minAge: 16,
    prestige: 5,
    effect: { pesona: 2 },
    effectTag: '+5% Wawancara Formal · Kado Tradisional',
    desc: 'Busana formal elegan untuk bonus wawancara kerja & bisa dihadiahkan ke NPC.'
  },
  {
    id: 'shop_jam_elegan',
    name: 'Jam Tangan Mekanik Swiss',
    category: 'aksesoris',
    possessionId: 'att_jam_swiss',
    possessionCategory: 'perhiasan',
    possessionIco: 'spark',
    basePrice: 4800000,
    shippingFee: 35000,
    serviceFee: 18000,
    minYear: 2012,
    minAge: 18,
    prestige: 8,
    paylaterEligible: true,
    effect: { pesona: 3 },
    effectTag: '+5% Wibawa Karier · Kado Mewah',
    desc: 'Jam mekanik bergengsi penunjang karier elit & hadiah berkelas.'
  },
  {
    id: 'shop_buku_investasi',
    name: 'Buku Pintar Investasi & Bisnis',
    category: 'buku',
    possessionId: 'bk_invest_bisnis',
    possessionCategory: 'buku',
    possessionIco: 'scroll',
    basePrice: 210000,
    shippingFee: 15000,
    serviceFee: 4000,
    minYear: 2010,
    minAge: 15,
    prestige: 2,
    effect: { kecerdasan: 3, disiplin: 2 },
    effectTag: '+3 Cerdas · +2 Disiplin · Kado Cerdas',
    desc: 'Panduan finansial, saham, dan strategi usaha; disukai NPC kutu buku.'
  },
  {
    id: 'shop_kopi_v60',
    name: 'Set Alat Seduh Kopi V60 & Grinder',
    category: 'hobi',
    possessionId: 'hb_kopi_v60',
    possessionCategory: 'hobi',
    possessionIco: 'bag',
    basePrice: 640000,
    shippingFee: 20000,
    serviceFee: 5000,
    minYear: 2012,
    minAge: 16,
    prestige: 4,
    effect: { stres: -6, kebahagiaan: 4 },
    effectTag: '-6 Stres · +4 Bahagia · Kado Hobi',
    desc: 'Perlengkapan seduh kopi manual untuk melepas penat atau hadiah teman.'
  },
  {
    id: 'shop_kamera_hobi',
    name: 'Kamera Mirrorless Hobi & Vlog',
    category: 'hobi',
    possessionId: 'hb_kamera_vlog',
    possessionCategory: 'hobi',
    possessionIco: 'spark',
    basePrice: 7600000,
    shippingFee: 38000,
    serviceFee: 20000,
    minYear: 2013,
    minAge: 15,
    prestige: 7,
    paylaterEligible: true,
    effect: { kreativitas: 4, kebahagiaan: 4 },
    effectTag: '+4 Kreatif · Kado Seni/Hobi',
    desc: 'Kamera ringkas tajam untuk hobi fotografi, konten kreator, atau kado istimewa.'
  },
  {
    id: 'shop_kado_kerajinan',
    name: 'Guci Keramik & Tenun Nusantara',
    category: 'kado',
    possessionId: 'kd_guci_tenun',
    possessionCategory: 'antik',
    possessionIco: 'gift',
    basePrice: 950000,
    shippingFee: 28000,
    serviceFee: 8000,
    minYear: 2010,
    minAge: 14,
    prestige: 6,
    effect: { kebahagiaan: 2 },
    effectTag: 'Kado Unik · Cocok Sifat Tradisional/Seni',
    desc: 'Kerajinan tangan khas Nusantara yang tersimpan di barangku & siap dihadiahkan.'
  },
  {
    id: 'shop_hp_mid',
    name: 'Smartphone Harian (Garansi Resmi)',
    category: 'gadget',
    possessionId: 'gd_hp_mid',
    basePrice: 3200000,
    shippingFee: 28000,
    serviceFee: 15000,
    minYear: 2010,
    minAge: 10,
    paylaterEligible: true,
    effectTag: 'Buka Semua App Smartphone',
    desc: 'Membuka seluruh aplikasi modern di Menu HP.'
  },
  {
    id: 'shop_hp_flag',
    name: 'Smartphone Flagship Pro',
    category: 'gadget',
    possessionId: 'gd_hp_flag',
    basePrice: 17500000,
    shippingFee: 45000,
    serviceFee: 25000,
    minYear: 2013,
    minAge: 13,
    paylaterEligible: true,
    effectTag: 'Bonus Kreator & Kamera Pro',
    desc: 'Performa puncak & kamera terbaik untuk kreator konten.'
  }
];

export const ELECTRONICS_COMPUTERS = [
  { id: 'lp_netbook', name: 'Netbook Pelajar', brand: 'Acer', subCategory: 'laptop', price: 4500000, minAge: 10, allowInstallment: true, prestige: 3, perfScore: 45, desc: 'Netbook ringkas untuk tugas sekolah, mengetik, dan Laptop OS.' },
  { id: 'gd_laptop', name: 'Laptop Kerja', brand: 'Lenovo', subCategory: 'laptop', price: 10500000, minAge: 12, allowInstallment: true, prestige: 6, perfScore: 68, desc: 'Laptop andal untuk freelance, coding, dan manajemen portofolio.' },
  { id: 'lp_ultrabook', name: 'MacBook Ultrabook', brand: 'Apple', subCategory: 'laptop', price: 19500000, minAge: 14, allowInstallment: true, prestige: 9, perfScore: 86, desc: 'Tipis, awet, dan kencang untuk proyek kreatif serta bisnis.' },
  { id: 'lp_gaming', name: 'Laptop Gaming RTX', brand: 'ASUS', subCategory: 'laptop', price: 23500000, minAge: 14, allowInstallment: true, prestige: 9, perfScore: 95, desc: 'Performa puncak untuk coding berat, editing video, dan gaming.' },
  { id: 'pc_harian', name: 'PC Rakitan Harian', brand: 'Rakitan', subCategory: 'pc_gaming', price: 6800000, minAge: 10, allowInstallment: true, prestige: 4, perfScore: 55, desc: 'PC meja serbaguna untuk belajar, coding, dan hiburan rumah.' },
  { id: 'pc_workstation', name: 'PC Workstation Editing', brand: 'Custom Pro', subCategory: 'pc_gaming', price: 26000000, minAge: 15, allowInstallment: true, prestige: 10, perfScore: 98, desc: 'Workstation kelas pro untuk studio kreatif dan trading aktif.' }
];

export const LAPTOP_FREELANCE_PROJECTS = [
  {
    id: 'lp_web_umkm',
    tier: 'Pemula',
    title: 'Landing Page & Toko Online UMKM',
    skillFocus: 'kecerdasan',
    minAge: 12,
    minIntel: 35,
    minRep: 0,
    minLogic: 0,
    basePay: 1800000,
    stress: 5,
    desc: 'Buat website katalog dan integrasi tombol WhatsApp untuk toko lokal.'
  },
  {
    id: 'lp_data_script',
    tier: 'Pemula',
    title: 'Otomasi Data & Script Python/Excel',
    skillFocus: 'kecerdasan',
    minAge: 14,
    minIntel: 52,
    minRep: 0,
    minLogic: 0,
    basePay: 3600000,
    stress: 7,
    desc: 'Rapikan laporan keuangan ribuan baris menjadi dashboard otomatis.'
  },
  {
    id: 'lp_ui_design',
    tier: 'Menengah',
    title: 'Desain UI/UX Aplikasi Startup',
    skillFocus: 'kreativitas',
    minAge: 15,
    minIntel: 48,
    minRep: 0,
    minLogic: 0,
    basePay: 5200000,
    stress: 8,
    desc: 'Rancang antarmuka mobile app & prototipe interaktif untuk klien startup.'
  },
  {
    id: 'lp_fullstack_remote',
    tier: 'Menengah',
    title: 'Proyek Full-Stack & Audit API Remote',
    skillFocus: 'kecerdasan',
    minAge: 17,
    minIntel: 68,
    minRep: 0,
    minLogic: 0,
    basePay: 9500000,
    stress: 10,
    desc: 'Kontrak proyek remote berbayaran tinggi berbasis logika & performa perangkat.'
  },
  {
    id: 'lp_sec_audit',
    tier: 'Senior',
    title: 'Audit Keamanan Web & Pentest',
    skillFocus: 'kecerdasan',
    minAge: 18,
    minIntel: 72,
    minRep: 20,
    minLogic: 55,
    basePay: 14500000,
    stress: 11,
    desc: 'Uji penetrasi & perkuat keamanan sistem aplikasi bisnis klien korporasi.'
  },
  {
    id: 'lp_fintech_mobile',
    tier: 'Senior',
    title: 'Aplikasi Fintech & Integrasi QRIS',
    skillFocus: 'kreativitas',
    minAge: 18,
    minIntel: 74,
    minRep: 35,
    minSkill: 55,
    basePay: 18500000,
    stress: 12,
    desc: 'Bangun aplikasi dompet digital & pembayaran QRIS siap produksi untuk startup.'
  },
  {
    id: 'lp_ai_pipeline',
    tier: 'Principal',
    title: 'Model AI & Data Pipeline Skala Besar',
    skillFocus: 'kecerdasan',
    minAge: 19,
    minIntel: 82,
    minRep: 50,
    minLogic: 65,
    basePay: 26000000,
    stress: 14,
    desc: 'Rancang mesin rekomendasi & analitik otomatis berskala jutaan transaksi.'
  },
  {
    id: 'lp_enterprise_arch',
    tier: 'Principal',
    title: 'Arsitektur Sistem Enterprise & Cloud',
    skillFocus: 'kecerdasan',
    minAge: 21,
    minIntel: 86,
    minRep: 65,
    minLogic: 72,
    basePay: 36000000,
    stress: 16,
    desc: 'Kontrak arsitektur cloud berstandar global dengan bayaran konsultan elit.'
  }
];

export const LAPTOP_DARKWEB_OPS = [
  {
    id: 'dw_insider_leak',
    title: 'Beli Bocoran Rumor Pasar Gelap',
    minAge: 18,
    risk: 0.22,
    prisonYears: 1,
    lootBase: 4500000,
    integrityLoss: -12,
    desc: 'Akses forum anonim untuk mendapatkan sinyal gelap saham & kripto plus komisi broker.'
  },
  {
    id: 'dw_data_scrape',
    title: 'Eksploitasi Celah Sistem Korporat',
    minAge: 18,
    risk: 0.36,
    prisonYears: 2,
    lootBase: 18000000,
    integrityLoss: -18,
    desc: 'Bayaran besar di dunia bawah, tetapi jejak IP bisa dilacak unit siber!'
  },
  {
    id: 'dw_heist_crypto',
    title: 'Retas Dompet Sindikat Gelap',
    minAge: 18,
    risk: 0.48,
    prisonYears: 4,
    lootBase: 55000000,
    integrityLoss: -25,
    desc: 'Risiko ekstrem: hadiah fantastis, namun jika tertangkap langsung vonis penjara & SKCK kotor.'
  }
];

export function getOnlineShopCatalogForYear() {
  const nonGadgets = ONLINE_SHOP_CATALOG.filter((it) => it.category !== 'gadget');
  const modernPhones = ELECTRONICS_PHONES.map((ph) => ({
    id: `shop_${ph.id}`,
    name: ph.name,
    category: 'gadget',
    subCategory: 'smartphone',
    possessionId: ph.id,
    brand: ph.brand,
    phoneTier: ph.phoneTier,
    phoneTierLabel: PHONE_TIER_LABELS[ph.phoneTier] || '',
    phoneOs: ph.phoneOs,
    cameraScore: ph.cameraScore,
    perfScore: ph.perfScore,
    prestige: ph.prestige || 3,
    basePrice: ph.price,
    shippingFee: ph.price >= 10000000 ? 45000 : ph.price >= 3000000 ? 28000 : 18000,
    serviceFee: ph.price >= 10000000 ? 25000 : ph.price >= 3000000 ? 15000 : 5000,
    minAge: ph.minAge || 10,
    paylaterEligible: Boolean(ph.allowInstallment),
    shortSpec: formatPhoneShortSpec(ph),
    desc: ph.desc
  }));
  const computers = ELECTRONICS_COMPUTERS.map((pc) => ({
    id: `shop_${pc.id}`,
    name: pc.name,
    category: 'gadget',
    subCategory: pc.subCategory,
    possessionId: pc.id,
    brand: pc.brand,
    perfScore: pc.perfScore,
    prestige: pc.prestige || 5,
    basePrice: pc.price,
    shippingFee: pc.price >= 15000000 ? 55000 : 35000,
    serviceFee: pc.price >= 15000000 ? 25000 : 15000,
    minAge: pc.minAge || 10,
    paylaterEligible: Boolean(pc.allowInstallment),
    shortSpec: `${pc.brand} · Performa ${pc.perfScore}/100 · Buka Laptop OS`,
    desc: pc.desc
  }));
  return [...nonGadgets, ...modernPhones, ...computers];
}

export const CHAT_TEMPLATES = {
  parents_living_together_minor: [
    'Pulang sekolah langsung ke rumah ya, jangan main keluyuran terlalu sore.',
    'Bantu angkat jemuran di halaman depan dong, langit mulai mendung.',
    'Lauk sudah Ibu siapkan di meja makan, jangan lupa makan dan kerjakan PR.',
    'Jangan begadang main HP terus ya, besok masuk sekolah pagi.',
    'Kamarnya dirapikan dulu sebelum lanjut main ya, Nak.'
  ],
  parents_living_together_adult: [
    'Pulang kantor jam berapa nanti? Jangan lupa kunci pagar kalau sudah di rumah.',
    'Sekalian mampir warung ya, token listrik tinggal sedikit.',
    'Boleh titip beli bahan dapur sebentar di jalan pulang? Nanti diganti.',
    'Malam ini makan bareng di rumah kan? Lauknya sudah disiapkan.',
    'Tadi cucian sudah diangkat, tinggal baju di teras nanti bantu masukin ya.'
  ],
  parents_away: [
    'Nak, sudah makan belum di rantau? Jangan lupa jaga kesehatan ya.',
    'Kapan sempat main ke rumah? Bapak/Ibu kangen.',
    'Uang cukup kan di sana? Kabari ya kalau ada perlu.',
    'Kalau lagi senggang kabari rumah ya, jangan terlalu dipaksakan lembur.'
  ],
  parents: [
    'Nak, sudah makan belum di rantau? Jangan lupa jaga kesehatan ya.',
    'Kapan sempat main ke rumah? Bapak/Ibu kangen.',
    'Uang cukup kan di sana? Kabari ya kalau ada perlu.'
  ],
  partner_same_city: [
    'Lagi sibuk banget ya hari ini? Jangan lupa istirahat.',
    'Akhir pekan nanti mau jalan bareng atau di rumah aja?',
    'Tadi lihat makanan favoritmu, jadi kepikiran ngajak makan bareng.',
    'Nanti sore sempat ketemu sebentar nggak? Aku pengen cerita sesuatu.'
  ],
  partner_ldr: [
    'Kangen banget... di sana jam berapa sekarang? Jangan lupa istirahat ya.',
    'Nanti malam sempat video call sebentar nggak? Aku pengen dengar ceritamu.',
    'Jaga kesehatan di sana ya, sabar sedikit lagi kita ketemu.',
    'Hari ini rasanya panjang banget tanpa bisa ketemu langsung.'
  ],
  partner: [
    'Lagi sibuk banget ya hari ini? Jangan lupa istirahat.',
    'Akhir pekan nanti mau jalan bareng atau di rumah aja?',
    'Tadi lihat makanan favoritmu, jadi keinget kamu.'
  ],
  friends_recent: [
    'Tadi seru banget! Besok sempat ngobrol santai lagi nggak?',
    'Gimana lanjutannya cerita kemarin? Aku penasaran banget.',
    'Tadi lewat tempat langganan kita, langsung keinget obrolan tadi!',
    'Jangan lupa catatan yang tadi kita bahas ya, semangat!'
  ],
  friends_long_time: [
    'Woy, lama nggak ngobrol! Kapan nongkrong lagi?',
    'Gimana kabar sekarang? Sudah lama banget nggak ketemu.',
    'Barusan lewat tempat langganan kita dulu, jadi nostalgia.'
  ],
  friends: [
    'Tadi seru banget! Besok sempat ngobrol santai lagi nggak?',
    'Gimana lanjutannya cerita kemarin? Aku penasaran banget.',
    'Kapan sempat ngopi atau jalan santai bareng lagi?'
  ],
  boss: [
    'Tolong pastikan target laporan tahun ini selesai tepat waktu.',
    'Kerja bagus minggu ini, pertahankan ritme timnya.',
    'Nanti kita bahas singkat progres pekerjaan bulan ini ya.'
  ],
  scam_apk: {
    sender: 'Nomor Tidak Dikenal (+62 812-XXXX)',
    title: 'Undangan_Nikah.apk',
    text: 'Kami mengundang Bapak/Ibu untuk hadir di acara pernikahan kami. Silakan buka file Undangan_Nikah.apk untuk melihat peta lokasi.'
  }
};

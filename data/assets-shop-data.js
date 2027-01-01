// Katalog lengkap Pusat Belanja, Aset Premium Indonesia, Koleksi Resep, Media Sosial, & Produk Kredit/SLIK OJK.

export const SLIK_LEVELS = [
  { col: 1, label: 'Kol 1 · Lancar', tone: 'mint', desc: 'Riwayat kredit bersih. Mudah disetujui untuk KPR, Leasing, PayLater, & karier bank/korporat.' },
  { col: 2, label: 'Kol 2 · Perhatian Khusus', tone: 'cyan', desc: 'Pernah telat bayar cicilan resmi. Segera lunasi agar tidak turun kelas.' },
  { col: 3, label: 'Kol 3 · Kurang Lancar', tone: 'amber', desc: 'Tunggakan tercatat di SLIK OJK. Pengajuan KPR & kredit bank mulai diperketat.' },
  { col: 4, label: 'Kol 4 · Diragukan', tone: 'red', desc: 'Kredit bermasalah di SLIK OJK. Pengajuan cicilan resmi ditolak & peluang kerja bank turun drastis.' },
  { col: 5, label: 'Kol 5 · Macet (Blacklist)', tone: 'red', desc: 'Masuk daftar hitam SLIK OJK! Semua kredit resmi (KPR, Leasing, PayLater, Bank) diblokir sampai tunggakan lunas.' }
];

export function getSlikMeta(col) {
  const idx = Math.max(1, Math.min(5, Math.round(Number(col) || 1))) - 1;
  return SLIK_LEVELS[idx];
}

export const LOAN_PRODUCTS = {
  bank: {
    id: 'bank',
    kind: 'bank',
    name: 'Kredit Bank Resmi (KTA)',
    ico: 'bank',
    amount: 25000000,
    rate: 0.12,
    tenorYears: 4,
    minAge: 18,
    requireJob: true,
    slikMaxCol: 2,
    reportsSlik: true,
    ojkCapped: true,
    desc: 'Bunga ringan 12%/th, tenor 4 tahun. Wajib punya pekerjaan tetap & SLIK Kol 1–2.'
  },
  pinjol_legal: {
    id: 'pinjol_legal',
    kind: 'pinjol_legal',
    name: 'Pinjol Legal (Berizin OJK)',
    ico: 'shield',
    amount: 8000000,
    rate: 0.32,
    tenorYears: 2,
    minAge: 18,
    requireJob: false,
    slikMaxCol: 3,
    reportsSlik: true,
    ojkCapped: true,
    desc: 'Diawasi OJK: total bunga & denda dibatasi maks 100% pokok. Telat bayar merusak SLIK OJK & bisa didatangi DC resmi AFPI.'
  },
  pinjol_ilegal: {
    id: 'pinjol_ilegal',
    kind: 'pinjol_ilegal',
    name: 'Pinjol Ilegal (Tanpa OJK)',
    ico: 'warn',
    amount: 6000000,
    rate: 0.85,
    tenorYears: 1,
    minAge: 18,
    requireJob: false,
    slikMaxCol: 5,
    reportsSlik: false,
    ojkCapped: false,
    desc: 'Cair instan meski SLIK blacklist! Tidak masuk SLIK OJK, tapi bunga & denda membengkak tanpa batas serta risiko teror sebar data ke keluarga, teman & kantor.'
  }
};

export const SHOP_GROUPS = [
  { id: 'sepeda', title: 'Sepeda' },
  { id: 'dealer_kendaraan', title: 'Dealer Motor & Mobil' },
  { id: 'perhiasan', title: 'Perhiasan & Emas' },
  { id: 'musik', title: 'Toko Alat Musik' },
  { id: 'gadget_hobi', title: 'Gadget, Elektronik & Kuliner' },
  { id: 'properti', title: 'Agen Properti & Developer' },
  { id: 'kendaraan_khusus', title: 'Dealer Kendaraan Khusus' }
];

export const ELECTRONICS_SUBCATEGORIES = [
  { id: 'smartphone', label: 'Smartphone', legacyLabel: 'Ponsel', ico: 'chat' },
  { id: 'laptop', label: 'Laptop', legacyLabel: 'Laptop', ico: 'code' },
  { id: 'pc_gaming', label: 'PC & Gaming', legacyLabel: 'PC & Gaming', ico: 'game' },
  { id: 'kamera', label: 'Kamera', legacyLabel: 'Kamera', ico: 'film' },
  { id: 'audio_wearable', label: 'Audio & Wearable', legacyLabel: 'Audio & Wearable', ico: 'music' }
];

export const PHONE_TIER_LABELS = {
  jadul: 'HP Jadul',
  qwerty: 'QWERTY & BBM',
  entry: 'Entry-Level',
  midrange: 'Mid-Range',
  flagship: 'Flagship'
};

export const PHONE_OS_LABELS = {
  feature: 'Feature OS',
  bbos: 'BB OS',
  android: 'Android',
  ios: 'iOS'
};

export const ELECTRONICS_PHONES = [
  // Kelas 1: Entry-Level (android)
  { id: 'hp_samsung_young', name: 'Samsung Galaxy Young', brand: 'Samsung', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 44, perfScore: 42, price: 1100000, minAge: 10, allowInstallment: false, prestige: 2, desc: 'Smartphone Android mungil untuk kebutuhan dasar harian.' },
  { id: 'hp_andromax', name: 'Smartfren Andromax', brand: 'Smartfren', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 48, perfScore: 46, price: 1250000, minAge: 10, allowInstallment: false, prestige: 2, desc: 'Android lokal ekonomis dengan paket internet murah.' },
  { id: 'hp_xiaomi_redmi', name: 'Xiaomi Redmi Series', brand: 'Xiaomi', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 60, perfScore: 64, price: 1850000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Spek tangguh harga ramah pelajar.' },
  { id: 'hp_oppo_a', name: 'OPPO A Series', brand: 'OPPO', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 66, perfScore: 60, price: 2150000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Kamera selfie jernih dengan desain ringan.' },
  { id: 'hp_realme_c', name: 'Realme C Series', brand: 'Realme', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 62, perfScore: 66, price: 1950000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Baterai jumbo awet seharian untuk harian.' },
  { id: 'hp_infinix_hot', name: 'Infinix Hot / Note', brand: 'Infinix', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'entry', phoneOs: 'android', cameraScore: 64, perfScore: 70, price: 2350000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Layar besar kencang ramah kantong untuk gaming santai.' },

  // Kelas 2: Mid-Range (android / ios)
  { id: 'hp_samsung_a', name: 'Samsung Galaxy A Series', brand: 'Samsung', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'android', cameraScore: 76, perfScore: 74, price: 4850000, minAge: 11, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 5, desc: 'Seimbang, awet, dan andal untuk Medsos maupun kerja.' },
  { id: 'hp_poco_x', name: 'Xiaomi / POCO Series', brand: 'POCO', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'android', cameraScore: 72, perfScore: 84, price: 4450000, minAge: 12, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 5, desc: 'Performa kencang kelas menengah untuk game & multitasking.' },
  { id: 'hp_oppo_vivo_mid', name: 'OPPO Reno / Vivo V', brand: 'OPPO', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'android', cameraScore: 82, perfScore: 74, price: 5650000, minAge: 12, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 6, desc: 'Unggul di kamera portrait & selfie untuk penampilan.' },
  { id: 'hp_iphone_se', name: 'iPhone SE / Seri Lama', brand: 'Apple', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'ios', cameraScore: 80, perfScore: 82, price: 6950000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 2, prestige: 7, desc: 'Ekosistem iOS stabil dengan harga lebih terjangkau.' },
  { id: 'hp_pixel_a', name: 'Google Pixel A Series', brand: 'Google', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'android', cameraScore: 86, perfScore: 78, price: 7200000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 2, prestige: 6, desc: 'Kamera foto tajam minimalis dengan Android bersih.' },

  // Kelas 3: Flagship (android / ios)
  { id: 'hp_iphone_pro', name: 'iPhone Pro', brand: 'Apple', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'ios', cameraScore: 96, perfScore: 96, price: 19800000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 10, desc: 'Prestise puncak dengan video & kamera Medsos terbaik.' },
  { id: 'hp_samsung_s', name: 'Samsung Galaxy S Ultra', brand: 'Samsung', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'android', cameraScore: 95, perfScore: 95, price: 18500000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 9, desc: 'Flagship Android serba bisa dengan zoom kamera tinggi.' },
  { id: 'hp_samsung_fold', name: 'Samsung Galaxy Z Fold', brand: 'Samsung', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'android', cameraScore: 90, perfScore: 94, price: 24500000, minAge: 15, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.3, tenorYears: 2, prestige: 12, desc: 'Ponsel lipat mewah simbol status eksekutif modern.' },
  { id: 'hp_asus_rog', name: 'ASUS ROG Phone', brand: 'ASUS', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'android', cameraScore: 78, perfScore: 99, price: 15800000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 8, desc: 'Flagship gaming & live streaming performa ekstrem.' },
  { id: 'hp_xiaomi_ultra', name: 'Xiaomi Ultra Leica', brand: 'Xiaomi', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'android', cameraScore: 98, perfScore: 94, price: 17500000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 9, desc: 'Kamera optik pro Leica untuk fotografi & konten viral.' }
];

export const LEGACY_PHONE_ALIASES = {
  gd_hp_jadul: { id: 'gd_hp_jadul', name: 'HP Jadul Monokrom', brand: 'Nokia', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'jadul', phoneOs: 'feature', cameraScore: 10, perfScore: 15, price: 450000, minAge: 10, minYear: 2000, maxYear: 2012, allowInstallment: false, prestige: 1, desc: 'HP klasik tombol fisik untuk SMS dan telepon keluarga.' },
  gd_hp_mid: { id: 'gd_hp_mid', name: 'Smartphone Harian', brand: 'Samsung', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'midrange', phoneOs: 'android', cameraScore: 65, perfScore: 66, price: 3200000, minAge: 10, minYear: 2010, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Mempermudah komunikasi & kelola media sosial.' },
  gd_hp_flag: { id: 'gd_hp_flag', name: 'Smartphone Flagship Pro', brand: 'Apple', subCategory: 'smartphone', category: 'gadget', ico: 'chat', phoneTier: 'flagship', phoneOs: 'ios', cameraScore: 92, perfScore: 92, price: 17500000, minAge: 13, minYear: 2013, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 2, prestige: 8, desc: 'Kamera tajam untuk bikin konten media sosial lebih cepat viral.' }
};

export function isElectronicsItemInEra(item) {
  return Boolean(item);
}

export function isPhoneInEra(item) {
  return Boolean(item);
}

export function isModernSmartphoneMeta(meta) {
  if (!meta) return false;
  return ['entry', 'midrange', 'flagship', 'smartphone'].includes(meta.phoneTier || meta.tier)
    || ['android', 'ios'].includes(meta.phoneOs || meta.os);
}

export function isPhonePossession(itemOrPos) {
  if (!itemOrPos) return false;
  if (itemOrPos.subCategory === 'smartphone') return true;
  if (itemOrPos.phoneTier && itemOrPos.phoneTier !== 'none') return true;
  const key = String(itemOrPos.itemId || itemOrPos.id || '');
  if (key.startsWith('hp_') || key.startsWith('gd_hp_') || Boolean(LEGACY_PHONE_ALIASES[key])) return true;
  const nameLow = String(itemOrPos.name || '').trim().toLowerCase();
  if (!nameLow) return false;
  return ELECTRONICS_PHONES.some((p) => p.name.toLowerCase() === nameLow)
    || Object.values(LEGACY_PHONE_ALIASES).some((p) => p.name.toLowerCase() === nameLow);
}

export function resolvePhoneMeta(itemOrPos) {
  if (!itemOrPos) return null;
  const key = String(itemOrPos.itemId || itemOrPos.id || '');
  const nameLow = String(itemOrPos.name || '').trim().toLowerCase();
  const catalogMatch = ELECTRONICS_PHONES.find((p) => p.id === key)
    || LEGACY_PHONE_ALIASES[key]
    || (nameLow ? (ELECTRONICS_PHONES.find((p) => p.name.toLowerCase() === nameLow)
      || Object.values(LEGACY_PHONE_ALIASES).find((p) => p.name.toLowerCase() === nameLow)) : null)
    || null;
  if (!catalogMatch && !isPhonePossession(itemOrPos)) return null;
  const base = catalogMatch || {};
  const tier = itemOrPos.phoneTier || itemOrPos.tier || base.phoneTier || 'midrange';
  const os = itemOrPos.phoneOs || itemOrPos.os || base.phoneOs || (tier === 'jadul' ? 'feature' : tier === 'qwerty' ? 'bbos' : 'android');
  const brand = itemOrPos.brand || base.brand || (os === 'ios' ? 'Apple' : os === 'bbos' ? 'BlackBerry' : os === 'feature' ? 'Nokia' : 'Android');
  return {
    id: itemOrPos.id || key,
    itemId: itemOrPos.itemId || base.id || key,
    name: itemOrPos.name || base.name || 'Ponsel',
    brand,
    subCategory: 'smartphone',
    phoneTier: tier,
    phoneOs: os,
    cameraScore: Number(itemOrPos.cameraScore ?? base.cameraScore ?? 45),
    perfScore: Number(itemOrPos.perfScore ?? base.perfScore ?? 45),
    prestige: Number(itemOrPos.prestige ?? base.prestige ?? 3)
  };
}

export function formatPhoneShortSpec(item) {
  if (!item) return '';
  const tierLbl = PHONE_TIER_LABELS[item.phoneTier] || '';
  const osLbl = PHONE_OS_LABELS[item.phoneOs] || '';
  if (item.subCategory === 'smartphone') {
    const parts = [];
    if (tierLbl) parts.push(tierLbl);
    if (osLbl) parts.push(osLbl);
    if (item.cameraScore) parts.push(`Kam ${item.cameraScore}`);
    return parts.join(' · ');
  }
  const parts = [];
  if (item.brand) parts.push(item.brand);
  if (item.cameraScore) parts.push(`Kam ${item.cameraScore}`);
  if (item.shortBonus) parts.push(item.shortBonus);
  return parts.join(' · ');
}

export const SHOP_STORES = [
  // 1. Sepeda
  {
    id: 'toko_sepeda',
    group: 'sepeda',
    name: 'Toko Sepeda Nusantara',
    sub: 'Belanja sepeda harian, gunung, & balap',
    ico: 'sepeda',
    itemType: 'vehicle',
    items: [
      { id: 'sp_lipat', name: 'Sepeda Lipat Kota', type: 'sepeda', vehicleClass: 'sepeda', reqSim: null, price: 2400000, upkeep: 90000, minAge: 6, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1 },
      { id: 'sp_mtb', name: 'Sepeda Gunung MTB', type: 'sepeda', vehicleClass: 'sepeda', reqSim: null, price: 4800000, upkeep: 150000, minAge: 8, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1 },
      { id: 'sp_road', name: 'Road Bike Balap', type: 'sepeda', vehicleClass: 'sepeda', reqSim: null, price: 14500000, upkeep: 400000, minAge: 14, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2 },
      { id: 'sp_karbon', name: 'Sepeda Karbon Premium', type: 'sepeda', vehicleClass: 'sepeda', reqSim: null, price: 42000000, upkeep: 900000, minAge: 17, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2 }
    ]
  },

  // 2. Dealer Motor & Mobil (4 dealer berbeda seperti BitLife!)
  {
    id: 'dealer_motor',
    group: 'dealer_kendaraan',
    name: 'Dealer Motor Nusantara',
    sub: 'Motor harian, skutik maxi, sport, & moge',
    ico: 'motor',
    itemType: 'vehicle',
    items: [
      { id: 'motor_bebek', name: 'Motor Bebek / Matik (<=150cc)', type: 'motor', vehicleClass: 'motor', reqSim: 'C', price: 19500000, upkeep: 900000, minAge: 17, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.15, tenorYears: 3 },
      { id: 'motor_maxi', name: 'Skutik Maxi 160cc', type: 'motor', vehicleClass: 'motor', reqSim: 'C', price: 34000000, upkeep: 1300000, minAge: 17, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.2, tenorYears: 3 },
      { id: 'motor_sport', name: 'Motor Sport 250–300cc', type: 'motor', vehicleClass: 'motor', reqSim: 'CI', price: 72000000, upkeep: 2500000, minAge: 17, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.25, tenorYears: 3 },
      { id: 'motor_moge', name: 'Moge Touring (>500cc)', type: 'motor', vehicleClass: 'motor', reqSim: 'CII', price: 210000000, upkeep: 5500000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.3, tenorYears: 4 }
    ]
  },
  {
    id: 'dealer_mobil_keluarga',
    group: 'dealer_kendaraan',
    name: 'Showroom Mobil Keluarga',
    sub: 'LCGC hemat, MPV keluarga, SUV, & niaga',
    ico: 'mobil',
    itemType: 'vehicle',
    items: [
      { id: 'mobil_lcgc', name: 'Mobil City Car / LCGC', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 165000000, upkeep: 6200000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.2, tenorYears: 5 },
      { id: 'mobil_keluarga', name: 'Mobil Keluarga MPV', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 260000000, upkeep: 9000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.2, tenorYears: 5 },
      { id: 'mobil_suv', name: 'SUV Tangguh 7-Seater', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 540000000, upkeep: 14500000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.25, tenorYears: 5 },
      { id: 'truk_pribadi', name: 'Truk Box / Pikap Niaga', type: 'truk', vehicleClass: 'truk', reqSim: 'BI', price: 420000000, upkeep: 14000000, minAge: 20, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.25, tenorYears: 5 }
    ]
  },
  {
    id: 'dealer_mobil_mewah',
    group: 'dealer_kendaraan',
    name: 'Showroom Mobil Mewah & EV',
    sub: 'Sedan eksekutif, SUV mewah, & mobil listrik',
    ico: 'crown',
    itemType: 'vehicle',
    items: [
      { id: 'mobil_ev', name: 'Mobil Listrik Modern (EV)', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 495000000, upkeep: 6500000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.25, tenorYears: 5 },
      { id: 'mobil_sedan_vip', name: 'Sedan Eksekutif Eropa', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 1150000000, upkeep: 28000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.3, tenorYears: 5 },
      { id: 'mobil_mpv_vip', name: 'MPV Premium Captain Seat', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 1480000000, upkeep: 34000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.3, tenorYears: 5 },
      { id: 'mobil_suv_sultan', name: 'SUV Sultan V8', type: 'mobil', vehicleClass: 'mobil', reqSim: 'A', price: 2600000000, upkeep: 58000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.35, tenorYears: 5 }
    ]
  },
  {
    id: 'dealer_balap',
    group: 'dealer_kendaraan',
    name: 'Bengkel & Dealer Balap Sentul',
    sub: 'Mobil drift, sport, & supercar sirkuit',
    ico: 'flag',
    itemType: 'vehicle',
    items: [
      { id: 'balap_drift', name: 'Mobil Drift Modifikasi', type: 'mobil', vehicleClass: 'balap', reqSim: 'A', price: 380000000, upkeep: 18000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.3, tenorYears: 4, racePower: 68 },
      { id: 'balap_touring', name: 'Sedan Touring Sirkuit', type: 'mobil', vehicleClass: 'balap', reqSim: 'A', price: 920000000, upkeep: 32000000, minAge: 18, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.3, tenorYears: 4, racePower: 80 },
      { id: 'balap_supercar', name: 'Supercar V10 Italia', type: 'mobil', vehicleClass: 'balap', reqSim: 'A', price: 4800000000, upkeep: 110000000, minAge: 21, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.4, tenorYears: 5, racePower: 93 },
      { id: 'balap_hyper', name: 'Hypercar Edisi Terbatas', type: 'mobil', vehicleClass: 'balap', reqSim: 'A', price: 12500000000, upkeep: 240000000, minAge: 21, allowInstallment: false, racePower: 99 }
    ]
  },

  // 3. Perhiasan & Emas (Asli vs Imitasi KW seperti BitLife!)
  {
    id: 'toko_emas_asli',
    group: 'perhiasan',
    name: 'Toko Emas & Berlian Nusantara',
    sub: 'Perhiasan emas 24K, berlian, & jam mewah asli',
    ico: 'diamond',
    itemType: 'possession',
    items: [
      { id: 'jwl_cincin_emas', name: 'Cincin Emas 24K (5g)', category: 'perhiasan', ico: 'diamond', price: 8200000, minAge: 12, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 1, prestige: 5, isFake: false, desc: 'Perhiasan emas murni bernilai jual stabil & cocok untuk hadiah.' },
      { id: 'jwl_kalung_mutiara', name: 'Kalung Mutiara Lombok Asli', category: 'perhiasan', ico: 'diamond', price: 18500000, minAge: 15, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 9, isFake: false, desc: 'Mutiara laut asli khas Lombok dengan kilau alami.' },
      { id: 'jwl_cincin_berlian', name: 'Cincin Berlian Solitaire', category: 'perhiasan', ico: 'diamond', price: 46000000, minAge: 17, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.3, tenorYears: 2, prestige: 14, isFake: false, desc: 'Sertifikat asli. Sangat dihargai bila dihadiahkan ke pasangan/keluarga.' },
      { id: 'jwl_jam_mewah', name: 'Jam Tangan Mekanik Swiss', category: 'perhiasan', ico: 'clock', price: 165000000, minAge: 18, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.3, tenorYears: 3, prestige: 22, isFake: false, desc: 'Koleksi horologi mewah yang menaikkan penampilan & nilai koleksi.' }
    ]
  },
  {
    id: 'toko_perhiasan_kw',
    group: 'perhiasan',
    name: 'Pasar Gem Imitasi (Perhiasan KW)',
    sub: 'Perhiasan imitasi murah — hati-hati ketahuan!',
    ico: 'spark',
    itemType: 'possession',
    items: [
      { id: 'kw_cincin', name: 'Cincin Berlian Imitasi (KW)', category: 'imitasi', ico: 'diamond', price: 240000, minAge: 8, allowInstallment: false, prestige: 1, isFake: true, desc: 'Tampak berkilau sekilas, tapi mudah luntur & berisiko bikin malu jika dihadiahkan!' },
      { id: 'kw_kalung', name: 'Kalung Emas Lapis (Imitasi)', category: 'imitasi', ico: 'diamond', price: 380000, minAge: 10, allowInstallment: false, prestige: 2, isFake: true, desc: 'Murah meriah untuk gaya sesaat, nilai jual kembali nyaris nol.' },
      { id: 'kw_jam', name: 'Jam Tangan Sultan Replika', category: 'imitasi', ico: 'clock', price: 950000, minAge: 12, allowInstallment: false, prestige: 2, isFake: true, desc: 'Replika kelas pasar malam; kolektor langsung tahu barang palsu.' }
    ]
  },

  // 4. Toko Alat Musik
  {
    id: 'toko_musik',
    group: 'musik',
    name: 'Galeri Musik Nusantara',
    sub: 'Gitar, bass, keyboard, drum, angklung & gamelan',
    ico: 'guitar',
    itemType: 'possession',
    items: [
      { id: 'mus_gitar', name: 'Gitar Akustik Kayu', category: 'musik', ico: 'guitar', price: 1650000, minAge: 7, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, desc: 'Bisa dimainkan untuk menurunkan stres & mengasah bakat musik.' },
      { id: 'mus_bass', name: 'Gitar Bass Elektrik', category: 'musik', ico: 'guitar', price: 4400000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 5, desc: 'Bass 4-senar mantap untuk ngeband atau latihan rutin.' },
      { id: 'mus_angklung', name: 'Set Angklung Bambu Priangan', category: 'musik', ico: 'music', price: 2200000, minAge: 6, allowInstallment: false, prestige: 4, desc: 'Alat musik tradisional warisan budaya yang menenangkan hati.' },
      { id: 'mus_keyboard', name: 'Keyboard / Piano Digital', category: 'musik', ico: 'music', price: 8800000, minAge: 8, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 7, desc: '88 tuts penuh untuk latihan musik klasik maupun pop.' },
      { id: 'mus_drum', name: 'Set Drum Akustik Lengkap', category: 'musik', ico: 'drum', price: 12500000, minAge: 12, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 8, desc: 'Cocok melampiaskan stres dan tampil di pentas.' },
      { id: 'mus_gamelan', name: 'Set Gamelan Perunggu Koleksi', category: 'musik', ico: 'drum', price: 75000000, minAge: 18, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.3, tenorYears: 3, prestige: 18, desc: 'Koleksi budaya kelas museum; bisa dipajang di Galeri Pribadi!' }
    ]
  },

  // 5. Elektronik & Gadget (5 Sub-Kategori)
  {
    id: 'toko_elektronik',
    group: 'gadget_hobi',
    name: 'Sentra Elektronik',
    sub: 'Ponsel, laptop, PC, kamera & audio',
    ico: 'game',
    itemType: 'possession',
    hasSubCategories: true,
    items: [
      ...ELECTRONICS_PHONES,
      // Laptop
      { id: 'lp_netbook', name: 'Netbook Pelajar', brand: 'Acer', subCategory: 'laptop', category: 'gadget', ico: 'code', price: 4500000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 3, perfScore: 45, shortBonus: 'Belajar +', desc: 'Netbook ringkas untuk tugas sekolah & mengetik.' },
      { id: 'gd_laptop', name: 'Laptop Kerja', brand: 'Lenovo', subCategory: 'laptop', category: 'gadget', ico: 'code', price: 10500000, minAge: 12, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 2, prestige: 6, perfScore: 68, shortBonus: 'Kerja & Freelance', desc: 'Mendukung belajar, kerja lepas, dan produktivitas.' },
      { id: 'lp_ultrabook', name: 'MacBook Ultrabook', brand: 'Apple', subCategory: 'laptop', category: 'gadget', ico: 'code', price: 19500000, minAge: 14, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 9, perfScore: 86, shortBonus: 'Desain & Konten', desc: 'Tipis, awet, dan tangguh untuk kreatif & bisnis.' },
      { id: 'lp_gaming', name: 'Laptop Gaming RTX', brand: 'ASUS', subCategory: 'laptop', category: 'gadget', ico: 'code', price: 23500000, minAge: 14, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 9, perfScore: 95, shortBonus: 'Editing & Game', desc: 'Performa puncak untuk rendering video & gaming.' },
      // PC & Gaming
      { id: 'pc_harian', name: 'PC Rakitan Harian', brand: 'Rakitan', subCategory: 'pc_gaming', category: 'gadget', ico: 'game', price: 6800000, minAge: 10, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 4, perfScore: 55, shortBonus: 'Tugas & Hiburan', desc: 'PC meja serbaguna untuk belajar & hiburan rumah.' },
      { id: 'pc_workstation', name: 'PC Workstation Editing', brand: 'Custom Pro', subCategory: 'pc_gaming', category: 'gadget', ico: 'game', price: 26000000, minAge: 15, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 10, perfScore: 98, shortBonus: 'Konten Pro', desc: 'Mesin editing cepat untuk kreator & studio mandiri.' },
      { id: 'gd_konsol', name: 'Konsol Game Rumahan', brand: 'Sony', subCategory: 'pc_gaming', category: 'gadget', ico: 'game', price: 8200000, minAge: 7, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 4, perfScore: 70, shortBonus: 'Stres −', desc: 'Ampuh menurunkan stres dan meningkatkan kebahagiaan.' },
      // Kamera
      { id: 'cam_pocket', name: 'Kamera Pocket Digital', brand: 'Canon', subCategory: 'kamera', category: 'gadget', ico: 'film', price: 3200000, minAge: 12, allowInstallment: false, prestige: 4, cameraScore: 60, shortBonus: 'Foto Dasar', desc: 'Praktis mengabadikan momen liburan & tugas.' },
      { id: 'gd_kamera', name: 'Kamera Mirrorless', brand: 'Sony', subCategory: 'kamera', category: 'gadget', ico: 'film', price: 24000000, minAge: 15, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 10, cameraScore: 88, shortBonus: 'Konten Tajam', desc: 'Kreativitas & kualitas konten media sosial melonjak.' },
      { id: 'cam_dslr_pro', name: 'Kamera DSLR Pro', brand: 'Nikon', subCategory: 'kamera', category: 'gadget', ico: 'film', price: 32000000, minAge: 16, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.25, tenorYears: 2, prestige: 12, cameraScore: 94, shortBonus: 'Fotografi Pro', desc: 'Kualitas lensa profesional untuk kreator & fotografer.' },
      // Audio & Wearable
      { id: 'aud_headphone', name: 'Headphone Studio', brand: 'Audio-Technica', subCategory: 'audio_wearable', category: 'gadget', ico: 'music', price: 2400000, minAge: 10, allowInstallment: false, prestige: 4, shortBonus: 'Fokus & Musik', desc: 'Audio jernih untuk belajar, musik & editing.' },
      { id: 'wr_smartwatch', name: 'Smartwatch Aktif', brand: 'Apple', subCategory: 'audio_wearable', category: 'gadget', ico: 'clock', price: 4800000, minAge: 13, allowInstallment: true, creditKind: 'paylater', dpRatio: 0.2, tenorYears: 1, prestige: 6, shortBonus: 'Olahraga & Gaya', desc: 'Pantau kebugaran harian & tambah nilai penampilan.' },
      { id: 'aud_tws', name: 'Earphone TWS', brand: 'Anker', subCategory: 'audio_wearable', category: 'gadget', ico: 'music', price: 650000, minAge: 10, allowInstallment: false, prestige: 2, shortBonus: 'Mood & Praktis', desc: 'Nirkabel ringan nyaman untuk perjalanan harian.' },
      // Buku Resep (tetap tersedia di luar 5 sub-kategori elektronik)
      { id: 'bk_resep_nusantara', name: 'Paket Buku Resep', brand: 'Kuliner', subCategory: 'lainnya', category: 'resep', ico: 'cook', price: 185000, minAge: 8, allowInstallment: false, prestige: 2, unlocksRecipe: true, shortBonus: '+1 Resep', desc: 'Membuka 1 resep masakan daerah baru di Buku Resep.' }
    ]
  },

  // 6. Agen Properti & Developer (Hunian, Komersial/Sewa, Lahan Produktif & Properti Angker)
  {
    id: 'agen_rumah_kpr',
    group: 'properti',
    name: 'Developer Perumahan & KPR Rakyat',
    sub: 'Hunian: rumah subsidi, apartemen, rumah kota, tanah desa',
    ico: 'rumah',
    itemType: 'property',
    items: [
      { id: 'tanah_desa', name: 'Tanah Lahan Luas Desa', segment: 'lahan_produktif', price: 180000000, dp: 180000000, monthlyRent: 0, upkeep: 600000, isLand: true },
      { id: 'rumah_kpr', name: 'Rumah Subsidi / KPR', segment: 'hunian', price: 210000000, dp: 35000000, monthlyRent: 1100000, upkeep: 2400000 },
      { id: 'apartemen_studio', name: 'Apartemen Studio Kota', segment: 'hunian', price: 420000000, dp: 85000000, monthlyRent: 2800000, upkeep: 4800000 },
      { id: 'rumah_kota', name: 'Rumah Tapak Kota', segment: 'hunian', price: 680000000, dp: 135000000, monthlyRent: 3800000, upkeep: 6000000 }
    ]
  },
  {
    id: 'agen_komersial_vila',
    group: 'properti',
    name: 'Agen Properti Komersial & Hunian Mewah',
    sub: 'Kos 4–12 pintu, ruko strategis, vila Bali, & penthouse Jakarta',
    ico: 'kos',
    itemType: 'property',
    items: [
      { id: 'kos_4pintu', name: 'Kontrakan / Kos 4 Pintu', segment: 'komersial', price: 480000000, dp: 110000000, monthlyRent: 3600000, upkeep: 4200000 },
      { id: 'ruko_strategis', name: 'Ruko 2 Lantai Pinggir Jalan', segment: 'komersial', price: 1350000000, dp: 300000000, monthlyRent: 9500000, upkeep: 11000000 },
      { id: 'kos_eksklusif', name: 'Kos Eksklusif 12 Pintu', segment: 'komersial', price: 2200000000, dp: 480000000, monthlyRent: 19500000, upkeep: 22000000 },
      { id: 'vila_bali', name: 'Vila Pribadi Bali / Puncak', segment: 'hunian', price: 4800000000, dp: 1100000000, monthlyRent: 38000000, upkeep: 45000000 },
      { id: 'penthouse_jakarta', name: 'Penthouse Jakarta SCBD', segment: 'hunian', price: 9500000000, dp: 2200000000, monthlyRent: 72000000, upkeep: 85000000 }
    ]
  },
  {
    id: 'agen_lahan_angker',
    group: 'properti',
    name: 'Lahan Produktif & Rumah Tua Harga Miring',
    sub: 'Sawah, kebun sawit, tambak udang & rumah tua angker diskon',
    ico: 'rumah',
    itemType: 'property',
    items: [
      { id: 'sawah_produktif', name: 'Sawah Irigasi Produktif (2 Ha)', segment: 'lahan_produktif', price: 240000000, dp: 240000000, monthlyRent: 3200000, upkeep: 1800000, isProductiveLand: true, harvestLabel: 'Panen Padi', desc: 'Lahan sawah subur menghasilkan panen padi rutin setiap tahun.' },
      { id: 'kebun_sawit', name: 'Kebun Kelapa Sawit (5 Ha)', segment: 'lahan_produktif', price: 680000000, dp: 220000000, monthlyRent: 9500000, upkeep: 5400000, isProductiveLand: true, harvestLabel: 'Panen Sawit', desc: 'Perkebunan sawit produktif dengan arus kas hasil panen tahunan tinggi.' },
      { id: 'tambak_udang', name: 'Tambak Udang Vaname Modern', segment: 'lahan_produktif', price: 520000000, dp: 180000000, monthlyRent: 8200000, upkeep: 6200000, isProductiveLand: true, harvestLabel: 'Panen Udang', desc: 'Tambak udang intensif dengan margin ekspor tinggi saat kondisi terjaga.' },
      { id: 'rumah_tua_angker', name: 'Rumah Tua Harga Miring (Angker)', segment: 'angker', location: 'Kota Domisili', country: 'Indonesia', price: 160000000, dp: 160000000, monthlyRent: 2600000, upkeep: 2200000, haunted: true, desc: 'Rumah kolonial luas dijual jauh di bawah harga pasar karena rumor angker. Bisa diruwat (nilai jual 2x lipat!) atau dipakai konten uji nyali TikTok/IG!' }
    ]
  },
  {
    id: 'agen_properti_global',
    group: 'properti',
    name: 'Properti Lintas Kota & Luar Negeri',
    sub: 'Investasi Bali, Bandung, Yogyakarta, Jakarta, Singapura, Tokyo & London',
    ico: 'plane',
    itemType: 'property',
    items: [
      { id: 'homestay_jogja', name: 'Homestay Estetik Prawirotaman', segment: 'komersial', location: 'Yogyakarta', country: 'Indonesia', price: 1150000000, dp: 260000000, monthlyRent: 10500000, upkeep: 9500000, desc: '📍 Yogyakarta · Favorit wisatawan & digital nomad sepanjang tahun.' },
      { id: 'townhouse_bandung', name: 'Townhouse Sejuk Dago Utara', segment: 'hunian', location: 'Bandung', country: 'Indonesia', price: 1850000000, dp: 420000000, monthlyRent: 15500000, upkeep: 14000000, desc: '📍 Bandung · Hunian sejuk bernilai apresiasi stabil di kawasan premium.' },
      { id: 'vila_canggu_bali', name: 'Vila Kolam Renang Canggu', segment: 'komersial', location: 'Bali', country: 'Indonesia', price: 3600000000, dp: 850000000, monthlyRent: 34000000, upkeep: 32000000, desc: '📍 Bali · Tingkat hunian turis tinggi dengan arus kas sewa kuat.' },
      { id: 'apartemen_scbd_jakarta', name: 'Apartemen Eksekutif Jakarta Selatan', segment: 'komersial', location: 'Jakarta', country: 'Indonesia', price: 4200000000, dp: 950000000, monthlyRent: 36000000, upkeep: 34000000, desc: '📍 Jakarta · Apartemen pusat bisnis dengan penyewa ekspatriat & eksekutif.' },
      { id: 'apt_tokyo_shibuya', name: 'Apartemen Investasi Shibuya Tokyo', segment: 'internasional', location: 'Tokyo, Jepang', country: 'Jepang', isInternational: true, price: 11800000000, dp: 3500000000, monthlyRent: 84000000, upkeep: 78000000, desc: '📍 Tokyo, Jepang · Aset investasi properti luar negeri dengan sewa yen stabil.' },
      { id: 'kondo_singapura', name: 'Kondominium Orchard Singapura', segment: 'internasional', location: 'Singapura', country: 'Singapura', isInternational: true, price: 14500000000, dp: 4200000000, monthlyRent: 98000000, upkeep: 92000000, desc: '📍 Singapura · Kondominium prestisius pusat finansial Asia Tenggara.' },
      { id: 'flat_london_zone2', name: 'Flat Modern Zone 2 London', segment: 'internasional', location: 'London, Inggris', country: 'Inggris', isInternational: true, price: 16200000000, dp: 4800000000, monthlyRent: 112000000, upkeep: 105000000, desc: '📍 London, Inggris · Properti investasi kelas global berpendapatan sewa tinggi.' }
    ]
  },

  // 7. Dealer Kendaraan Khusus (Kapal, Helikopter, Pesawat seperti BitLife!)
  {
    id: 'dealer_kapal',
    group: 'kendaraan_khusus',
    name: 'Galangan Kapal & Phinisi Nusantara',
    sub: 'Perahu cepat, yacht pribadi, & kapal Phinisi',
    ico: 'ship',
    itemType: 'vehicle',
    items: [
      { id: 'kapal_speed', name: 'Perahu Cepat Fiberglass', type: 'kapal', vehicleClass: 'kapal', reqSim: null, price: 320000000, upkeep: 18000000, minAge: 21, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.35, tenorYears: 4 },
      { id: 'kapal_yacht', name: 'Yacht Pribadi Kepulauan Seribu', type: 'kapal', vehicleClass: 'kapal', reqSim: null, price: 3800000000, upkeep: 160000000, minAge: 21, allowInstallment: true, creditKind: 'leasing', dpRatio: 0.4, tenorYears: 5 },
      { id: 'kapal_phinisi', name: 'Kapal Phinisi Mewah Labuan Bajo', type: 'kapal', vehicleClass: 'kapal', reqSim: null, price: 9500000000, upkeep: 350000000, minAge: 21, allowInstallment: false }
    ]
  },
  {
    id: 'dealer_heli',
    group: 'kendaraan_khusus',
    name: 'Dealer Helikopter Eksekutif',
    sub: 'Helikopter ringan & eksekutif bebas macet',
    ico: 'heli',
    itemType: 'vehicle',
    items: [
      { id: 'heli_ringan', name: 'Helikopter Ringan 4-Kursi', type: 'helikopter', vehicleClass: 'helikopter', reqSim: null, price: 8500000000, upkeep: 420000000, minAge: 21, allowInstallment: false },
      { id: 'heli_vip', name: 'Helikopter Eksekutif Twin-Engine', type: 'helikopter', vehicleClass: 'helikopter', reqSim: null, price: 24000000000, upkeep: 950000000, minAge: 21, allowInstallment: false }
    ]
  },
  {
    id: 'dealer_pesawat',
    group: 'kendaraan_khusus',
    name: 'Broker Pesawat & Jet Pribadi',
    sub: 'Pesawat baling-baling & jet bisnis pribadi',
    ico: 'plane',
    itemType: 'vehicle',
    items: [
      { id: 'pesawat_prop', name: 'Pesawat Baling-Baling Pribadi', type: 'pesawat', vehicleClass: 'pesawat', reqSim: null, price: 11000000000, upkeep: 520000000, minAge: 21, allowInstallment: false },
      { id: 'pesawat_jet', name: 'Jet Bisnis Pribadi', type: 'pesawat', vehicleClass: 'pesawat', reqSim: null, price: 48000000000, upkeep: 1850000000, minAge: 21, allowInstallment: false }
    ]
  }
];

export const AUCTION_CATALOG = [
  { id: 'auc_keris', name: 'Keris Pusaka Pamor Kuno', category: 'antik', ico: 'spark', basePrice: 28000000, prestige: 15, desc: 'Artefak budaya Nusantara berumur ratusan tahun; sangat diburu kolektor.' },
  { id: 'auc_lukisan', name: 'Lukisan Maestro Era Kemerdekaan', category: 'antik', ico: 'art', basePrice: 95000000, prestige: 24, desc: 'Karya seni langka yang nilai jualnya naik bila dipajang di Galeri Pribadi.' },
  { id: 'auc_guci', name: 'Guci Keramik Dinasti Kuno', category: 'antik', ico: 'trophy', basePrice: 45000000, prestige: 18, desc: 'Keramik peninggalan jalur rempah maritim dengan motif utuh.' },
  { id: 'auc_koin', name: 'Set Koin Emas Hindia Belanda', category: 'antik', ico: 'gold', basePrice: 16000000, prestige: 11, desc: 'Koleksi numismatik langka berbahan emas asli.' },
  { id: 'auc_tenun', name: 'Kain Tenun Ikat Lawas Sumba', category: 'antik', ico: 'scroll', basePrice: 22000000, prestige: 13, desc: 'Pewarna alami asli berumur puluhan tahun; bernilai budaya tinggi.' },
  { id: 'auc_jam_vintage', name: 'Jam Saku Emas Kolektor 1920', category: 'antik', ico: 'clock', basePrice: 64000000, prestige: 20, desc: 'Jam antik mekanis yang masih berdetak presisi.' }
];

export const PREMIUM_ASSETS_CATALOG = {
  resort: {
    id: 'resort',
    name: 'Resor VIP',
    sub: 'Aset wisata & lounge',
    ico: 'crown',
    cost: 3500000000,
    annualIncome: 520000000,
    annualUpkeep: 145000000,
    minAge: 21,
    desc: 'Resor pantai & lounge hiburan eksklusif di Indonesia. Menghasilkan profit tahunan besar & menaikkan gengsi sosial.'
  },
  museum: {
    id: 'museum',
    name: 'Museum',
    sub: 'Pajangan koleksi & tiket',
    ico: 'bank',
    cost: 1200000000,
    annualIncome: 110000000,
    annualUpkeep: 42000000,
    minAge: 21,
    desc: 'Pajang barang lelang, perhiasan, & gamelan koleksimu. Tiap koleksi yang dipajang menambah pendapatan tiket pengunjung!'
  },
  garage: {
    id: 'garage',
    name: 'Garasi Balap',
    sub: 'Mobil sport & sirkuit',
    ico: 'flag',
    cost: 850000000,
    annualIncome: 0,
    annualUpkeep: 35000000,
    minAge: 18,
    desc: 'Rawat mobil sport/balapmu dalam kondisi prima dan ikuti ajang balap sirkuit untuk meraih hadiah & trofi.'
  },
  zoo: {
    id: 'zoo',
    name: 'Taman Satwa',
    sub: 'Wisata edukasi & tiket',
    ico: 'pet',
    cost: 2400000000,
    annualIncome: 340000000,
    annualUpkeep: 115000000,
    minAge: 21,
    desc: 'Taman konservasi satwa & edukasi keluarga. Pemasukan tiket stabil dan menaikkan reputasi kampung/kota.'
  }
};

export const VIP_PERKS_CATALOG = [
  { id: 'vip_prioritas', name: 'Nasabah Prioritas Bank', cost: 25000000, minAge: 21, desc: 'Bunga deposito +1,5% & layanan lounge bandara (Bahagia +3/th).' },
  { id: 'vip_golf', name: 'Keanggotaan Klub Golf & Eksekutif', cost: 45000000, minAge: 21, desc: 'Perluas relasi kalangan atas (peluang promosi & bisnis lebih lancar).' },
  { id: 'vip_medis', name: 'Asuransi Kesehatan VVIP', cost: 18000000, minAge: 18, desc: 'Perawatan kesehatan prima (Kesehatan +4/th, kurangi risiko komplikasi).' }
];

export const RECIPES_CATALOG = [
  { id: 'rendang', name: 'Rendang Daging Minang', origin: 'Sumatera Barat', effect: 'Bahagia +5, Sehat +2' },
  { id: 'soto_lamongan', name: 'Soto Ayam Koya Lamongan', origin: 'Jawa Timur', effect: 'Sehat +4, Stres −3' },
  { id: 'gudeg', name: 'Gudeg Nangka Krecek', origin: 'Yogyakarta', effect: 'Bahagia +4, Stres −3' },
  { id: 'rawon', name: 'Rawon Daging Kluwek', origin: 'Jawa Timur', effect: 'Sehat +5, Bahagia +3' },
  { id: 'pempek', name: 'Pempek Kapal Selam Cuko', origin: 'Sumatera Selatan', effect: 'Bahagia +5, Stres −2' },
  { id: 'coto_makassar', name: 'Coto Makassar Ketupat', origin: 'Sulawesi Selatan', effect: 'Sehat +4, Bahagia +4' },
  { id: 'ayam_betutu', name: 'Ayam Betutu Gilimanuk', origin: 'Bali', effect: 'Bahagia +6, Stres −3' },
  { id: 'nasi_liwet', name: 'Nasi Liwet Sunda / Solo', origin: 'Jawa', effect: 'Kedekatan keluarga +3, Bahagia +4' },
  { id: 'sate_maranggi', name: 'Sate Maranggi Purwakarta', origin: 'Jawa Barat', effect: 'Bahagia +5, Sehat +2' },
  { id: 'papeda', name: 'Papeda Ikan Kuah Kuning', origin: 'Papua & Maluku', effect: 'Sehat +6, Stres −3' }
];

export const SOCIAL_PLATFORMS = [
  { id: 'ig', name: 'Instagram', minAge: 13 },
  { id: 'tt', name: 'TikTok', minAge: 13 },
  { id: 'yt', name: 'YouTube', minAge: 13 },
  { id: 'x', name: 'X / Twitter', minAge: 13 },
  { id: 'fb', name: 'Facebook', minAge: 13 }
];

// ===== KLOTER 7: MEKANISME KEPEMILIKAN RUMAH & PROPERTI =====
export const KPR_SCHEMES = {
  konvensional: {
    id: 'konvensional',
    label: 'KPR Konvensional',
    rate: 0.09,
    flatMargin: false,
    defaultDpRatio: 0.2,
    dpOptions: [0.15, 0.2, 0.3],
    tenorOptions: [5, 10, 15, 20],
    desc: 'Bunga bank konvensional 9% per tahun dengan pilihan uang muka dan tenor fleksibel.'
  },
  syariah: {
    id: 'syariah',
    label: 'KPR Syariah Margin Tetap',
    rate: 0.075,
    flatMargin: true,
    defaultDpRatio: 0.2,
    dpOptions: [0.2, 0.3],
    tenorOptions: [5, 10, 15],
    desc: 'Skema akad murabahah dengan angsuran tetap tanpa risiko lonjakan bunga pasar.'
  },
  flpp: {
    id: 'flpp',
    label: 'KPR Subsidi FLPP',
    rate: 0.05,
    flatMargin: true,
    defaultDpRatio: 0.05,
    dpOptions: [0.05],
    tenorOptions: [10, 15, 20],
    onlyItemIds: ['rumah_kpr'],
    desc: 'Rumah subsidi pemerintah dengan uang muka 5% dan bunga tetap 5%, wajib dihuni sendiri.'
  }
};

export const PROPERTY_UPGRADES_CATALOG = [
  {
    id: 'wfh_studio',
    name: 'Ruang Kerja dan Studio WFH',
    cost: 22000000,
    valueAddRatio: 0.75,
    rentBoostPct: 0.08,
    desc: 'Meningkatkan kinerja kerja (+3 per tahun), mengurangi stres (-3 per tahun), dan menaikkan nilai sewa +8%.'
  },
  {
    id: 'panel_surya',
    name: 'Panel Surya dan Hemat Energi',
    cost: 34000000,
    valueAddRatio: 0.8,
    upkeepDiscountPct: 0.35,
    desc: 'Memangkas biaya perawatan dan tagihan listrik properti hingga 35% setiap tahun.'
  },
  {
    id: 'taman_interior',
    name: 'Taman Asri dan Interior Hangat',
    cost: 28000000,
    valueAddRatio: 0.85,
    rentBoostPct: 0.1,
    desc: 'Membuat suasana rumah sejuk (+4 kebahagiaan, -3 stres per tahun) serta menaikkan nilai jual.'
  },
  {
    id: 'ekspansi_kamar',
    name: 'Ekspansi Kamar Keluarga',
    cost: 58000000,
    valueAddRatio: 0.9,
    rentBoostPct: 0.18,
    desc: 'Menambah kamar baru (+3 kedekatan pasangan dan anak tiap tahun) serta menaikkan sewa +18%.'
  }
];

export const LAND_BUILD_PLANS = [
  {
    id: 'build_rumah_minimalis',
    name: 'Bangun Rumah Minimalis 2 Kamar',
    newName: 'Rumah Minimalis Bangun Sendiri',
    cost: 160000000,
    monthlyRent: 1900000,
    upkeep: 2800000,
    valueMult: 1.15,
    defaultRented: false,
    desc: 'Mengubah lahan kosong menjadi rumah tapak siap huni untuk keluarga.'
  },
  {
    id: 'build_kontrakan_4pintu',
    name: 'Bangun Kontrakan 4 Pintu',
    newName: 'Kontrakan 4 Pintu Milik Sendiri',
    cost: 260000000,
    monthlyRent: 3800000,
    upkeep: 4400000,
    valueMult: 1.2,
    defaultRented: true,
    desc: 'Membangun empat pintu kontrakan produktif untuk sumber pemasukan sewa rutin.'
  },
  {
    id: 'build_rumah_besar',
    name: 'Bangun Rumah Keluarga 2 Lantai',
    newName: 'Rumah Keluarga 2 Lantai',
    cost: 420000000,
    monthlyRent: 4600000,
    upkeep: 6200000,
    valueMult: 1.22,
    defaultRented: false,
    desc: 'Hunian keluarga luas dua lantai dengan nilai apresiasi dan kebanggaan tinggi.'
  }
];

export const RENTAL_HOME_CATALOG = [
  {
    id: 'kontrak_petakan',
    name: 'Kontrakan Petakan Sederhana',
    annualRent: 14000000,
    happinessBonus: 0,
    stressDelta: 1,
    minAge: 18,
    desc: 'Kontrakan tahunan hemat dekat pusat aktivitas, cocok saat baru hidup mandiri.'
  },
  {
    id: 'kontrak_cluster',
    name: 'Kontrak Rumah Cluster 2 Kamar',
    annualRent: 34000000,
    happinessBonus: 3,
    stressDelta: -2,
    minAge: 18,
    desc: 'Rumah sewa keluarga di lingkungan tertata rapi dengan keamanan baik.'
  },
  {
    id: 'kontrak_apartemen',
    name: 'Sewa Apartemen Kota',
    annualRent: 56000000,
    happinessBonus: 5,
    stressDelta: -3,
    minAge: 18,
    desc: 'Hunian modern praktis di tengah kota dengan akses fasilitas lengkap.'
  }
];

export const RENT_PRICING_STRATEGIES = {
  murah: {
    id: 'murah',
    label: 'Tarif Ramah',
    rentMult: 0.88,
    vacancyDelta: -0.05,
    incidentRisk: 0.03,
    desc: 'Cepat terisi penyewa setia dengan risiko kekosongan sangat rendah.'
  },
  standar: {
    id: 'standar',
    label: 'Tarif Pasar',
    rentMult: 1.0,
    vacancyDelta: 0,
    incidentRisk: 0.06,
    desc: 'Harga sewa wajar mengikuti pasar sekitar, seimbang antara hasil dan risiko.'
  },
  premium: {
    id: 'premium',
    label: 'Tarif Tinggi',
    rentMult: 1.22,
    vacancyDelta: 0.14,
    incidentRisk: 0.1,
    desc: 'Hasil sewa lebih besar, tetapi lebih rawan kosong dan keluhan penyewa.'
  }
};


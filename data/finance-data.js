export const INCOME_CATEGORIES = [
  'Gaji',
  'Kerja Sampingan',
  'Pemberian Keluarga',
  'Sewa Kos',
  'Jual Aset',
  'Hadiah Lomba',
  'Lainnya'
];

export const EXPENSE_CATEGORIES = [
  'Gaya Hidup',
  'Transportasi',
  'Belanja Online',
  'Pendidikan',
  'Kendaraan',
  'Properti dan KPR',
  'Kesehatan',
  'Tilang',
  'Lainnya'
];

// Konstanta [default] Bagian 3.2 — Gaya Hidup
export const LIFESTYLE_DEFAULT_ID = 'sederhana';

export const LIFESTYLE_TIERS = [
  {
    id: 'hemat',
    name: 'Hemat',
    cost: 18000000,
    effects: { kebahagiaan: -3, kesehatan: -3, stres: 3 },
    desc: 'Bahagia −3, Sehat −3, Stres +3 / tahun'
  },
  {
    id: 'sederhana',
    name: 'Sederhana',
    cost: 36000000,
    effects: {},
    desc: 'Tidak ada efek stat tambahan'
  },
  {
    id: 'nyaman',
    name: 'Nyaman',
    cost: 72000000,
    effects: { kebahagiaan: 3, stres: -3 },
    desc: 'Bahagia +3, Stres −3 / tahun'
  },
  {
    id: 'mewah',
    name: 'Mewah',
    cost: 180000000,
    effects: { kebahagiaan: 6, penampilan: 3, stres: -5 },
    desc: 'Bahagia +6, Penampilan +3, Stres −5 / tahun'
  }
];

export function getLifestyleById(id) {
  return LIFESTYLE_TIERS.find((t) => t.id === id) || LIFESTYLE_TIERS[1];
}

// ===== SPRINT 3: MINI-BURSA SAHAM IDX (7 EMITEN PARODI LOKAL) =====
export const IDX_STOCKS_CATALOG = [
  {
    code: 'BCNA',
    name: 'Bank Central Nusantara',
    sector: 'perbankan',
    sectorLabel: 'Perbankan',
    riskLevel: 'defensif',
    riskLabel: 'Defensif · Dividen',
    basePrice: 9500,
    dividendYield: 0.042,
    vol: 0.14,
    drift: 0.06,
    desc: 'Bank swasta blue-chip berdividen stabil dan fundamental kuat.'
  },
  {
    code: 'TLKN',
    name: 'Telkomindo',
    sector: 'telekomunikasi',
    sectorLabel: 'Telekomunikasi',
    riskLevel: 'defensif',
    riskLabel: 'Defensif · Dividen',
    basePrice: 3800,
    dividendYield: 0.052,
    vol: 0.13,
    drift: 0.04,
    desc: 'Operator jaringan & menara nasional dengan arus kas rutin.'
  },
  {
    code: 'IMPG',
    name: 'Indomakmur Pangan',
    sector: 'konsumer',
    sectorLabel: 'Konsumer',
    riskLevel: 'defensif',
    riskLabel: 'Defensif · Dividen',
    basePrice: 10800,
    dividendYield: 0.036,
    vol: 0.12,
    drift: 0.05,
    desc: 'Produsen mi instan & kebutuhan dapur yang tahan krisis.'
  },
  {
    code: 'TNNK',
    name: 'Tambang Nikel Nusantara',
    sector: 'tambang',
    sectorLabel: 'Tambang & Nikel',
    riskLevel: 'siklikal',
    riskLabel: 'Siklikal',
    basePrice: 1900,
    dividendYield: 0.032,
    vol: 0.28,
    drift: 0.07,
    desc: 'Hilirisasi nikel & bahan baku baterai kendaraan listrik.'
  },
  {
    code: 'EBRA',
    name: 'Energi Bara',
    sector: 'energi',
    sectorLabel: 'Energi & Batu Bara',
    riskLevel: 'siklikal',
    riskLabel: 'Siklikal · Dividen Jumbo',
    basePrice: 2800,
    dividendYield: 0.068,
    vol: 0.26,
    drift: 0.05,
    desc: 'Emiten batu bara ekspor dengan dividen besar saat harga komoditas naik.'
  },
  {
    code: 'GBTC',
    name: 'GoBelanja Tech',
    sector: 'teknologi',
    sectorLabel: 'Teknologi',
    riskLevel: 'agresif',
    riskLabel: 'Agresif · Volatil',
    basePrice: 140,
    dividendYield: 0,
    vol: 0.44,
    drift: 0.06,
    desc: 'Super-app ojek & lokapasar lokal dengan ayunan harga tajam.'
  },
  {
    code: 'NUSAI',
    name: 'Nusantara AI Corp',
    sector: 'ai',
    sectorLabel: 'AI & Cloud',
    riskLevel: 'agresif',
    riskLabel: 'Agresif · Volatil',
    basePrice: 1650,
    dividendYield: 0,
    vol: 0.48,
    drift: 0.10,
    desc: 'Startup AI & pusat data lokal berpotensi tumbuh pesat atau koreksi tajam.'
  }
];

// ===== SPRINT 3: PASAR KRIPTO VOLATIL ("KoinLoka / CoinScope") =====
export const CRYPTO_COINS_CATALOG = [
  {
    code: 'BTK',
    name: 'BitKoin',
    riskLevel: 'tinggi',
    riskLabel: 'Volatil',
    basePrice: 85000000,
    volUp: 1.15,
    volDown: 0.55,
    desc: 'Aset kripto utama penentu arah sentimen pasar global.'
  },
  {
    code: 'ETX',
    name: 'EterX',
    riskLevel: 'tinggi',
    riskLabel: 'Volatil',
    basePrice: 4800000,
    volUp: 1.30,
    volDown: 0.60,
    desc: 'Jaringan smart contract & ekosistem aplikasi terdesentralisasi.'
  },
  {
    code: 'SOLN',
    name: 'SolanaNusa',
    riskLevel: 'sangat_tinggi',
    riskLabel: 'Sangat Volatil',
    basePrice: 2200000,
    volUp: 1.55,
    volDown: 0.68,
    desc: 'Blockchain transaksi super cepat favorit trader agresif.'
  },
  {
    code: 'DGC',
    name: 'DogeKucing',
    riskLevel: 'ekstrem',
    riskLabel: 'Meme · Ekstrem',
    basePrice: 3200,
    volUp: 1.75,
    volDown: 0.72,
    desc: 'Koin meme kucing viral yang digerakkan hype media sosial.'
  },
  {
    code: 'RUGP',
    name: 'RugPullCoin',
    riskLevel: 'ekstrem',
    riskLabel: 'Spekulasi Ekstrem',
    basePrice: 500,
    volUp: 2.00,
    volDown: 0.75,
    desc: 'Token spekulatif super berisiko—bisa meroket +150% atau ambles −70%.'
  }
];

export const MARKET_NEWS_TEMPLATES = [
  { id: 'bank_bull', targetType: 'stock_sector', targetKey: 'perbankan', direction: 'up', source: '@EkonomiNusantara', headline: 'Kredit korporasi tumbuh kencang, margin bank blue-chip diprediksi melebar tahun depan.' },
  { id: 'bank_bear', targetType: 'stock_sector', targetKey: 'perbankan', direction: 'down', source: '@BisnisKini', headline: 'Rumor kenaikan kredit macet UMKM membayangi kinerja sektor perbankan nasional.' },
  { id: 'telco_bull', targetType: 'stock_sector', targetKey: 'telekomunikasi', direction: 'up', source: '@TechID_News', headline: 'Tarif data stabil & ekspansi 5G diproyeksikan mendongkrak laba emiten telekomunikasi.' },
  { id: 'cons_bull', targetType: 'stock_sector', targetKey: 'konsumer', direction: 'up', source: '@PasarRakyat', headline: 'Belanja rumah tangga & ekspor makanan olahan meningkat jelang musim libur panjang.' },
  { id: 'nickel_bull', targetType: 'stock_sector', targetKey: 'tambang', direction: 'up', source: '@KomoditasWire', headline: 'Permintaan baterai EV global melonjak, harga nikel lokal berpeluang reli tahun depan.' },
  { id: 'nickel_bear', targetType: 'stock_sector', targetKey: 'tambang', direction: 'down', source: '@KomoditasWire', headline: 'Pasokan nikel global kelebihan stok; analis mewaspadai tekanan harga saham tambang.' },
  { id: 'coal_bull', targetType: 'stock_sector', targetKey: 'energi', direction: 'up', source: '@EnergiMonitor', headline: 'Musim dingin panjang di Asia mendorong kontrak batu bara & potensi dividen energi.' },
  { id: 'coal_bear', targetType: 'stock_sector', targetKey: 'energi', direction: 'down', source: '@EnergiMonitor', headline: 'Transisi energi hijau & penurunan harga acuan menekan proyeksi emiten batu bara.' },
  { id: 'tech_bull', targetType: 'stock_sector', targetKey: 'teknologi', direction: 'up', source: '@StartupRadarID', headline: 'Efisiensi bakar uang mulai membuahkan hasil, saham teknologi lokal mulai dilirik dana asing.' },
  { id: 'tech_bear', targetType: 'stock_sector', targetKey: 'teknologi', direction: 'down', source: '@StartupRadarID', headline: 'Persaingan diskon brutal e-commerce memicu kekhawatiran investor saham teknologi.' },
  { id: 'ai_bull', targetType: 'stock_sector', targetKey: 'ai', direction: 'up', source: '@AI_Indonesia', headline: 'Kontrak pusat data & proyek AI pemerintah berpotensi melambungkan valuasi Nusantara AI.' },
  { id: 'ai_bear', targetType: 'stock_sector', targetKey: 'ai', direction: 'down', source: '@AI_Indonesia', headline: 'Biaya chip mahal & valuasi terlalu tinggi bikin analis memperingatkan koreksi saham AI.' },
  { id: 'crypto_bull', targetType: 'crypto_all', targetKey: 'all', direction: 'up', source: '@CoinScopeID', headline: 'Arus dana institusi masuk besar-besaran! Komunitas kripto bersiap menyambut Bull Market.' },
  { id: 'crypto_bear', targetType: 'crypto_all', targetKey: 'all', direction: 'down', source: '@CoinScopeID', headline: 'Regulasi ketat bursa aset digital global memicu aksi jual—waspada Bear Market kripto.' },
  { id: 'meme_bull', targetType: 'crypto_coin', targetKey: 'DGC', direction: 'up', source: '@KoinLokaTrend', headline: 'Influencer papan atas memposting meme kucing; volume transaksi DogeKucing mendadak meledak!' },
  { id: 'rug_bear', targetType: 'crypto_coin', targetKey: 'RUGP', direction: 'down', source: '@OnChainWatch', headline: 'Dompet pengembang RugPullCoin terpantau memindahkan token dalam jumlah besar—waspada dump!' }
];


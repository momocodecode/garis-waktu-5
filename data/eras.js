import { CITIES, getCity } from './cities-data.js?v=v45';
export { CITIES, getCity };

export const RELIGIONS = [
  'Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Penghayat Kepercayaan'
];

export const STRATA = [
  { id: 'miskin', label: 'Miskin', mult: 0.45, startCash: 150000, parentCap: 1500000 },
  { id: 'menengah_bawah', label: 'Menengah Bawah', mult: 0.75, startCash: 450000, parentCap: 4500000 },
  { id: 'menengah', label: 'Menengah', mult: 1.0, startCash: 1200000, parentCap: 15000000 },
  { id: 'atas', label: 'Atas', mult: 1.8, startCash: 4500000, parentCap: 60000000 },
  { id: 'konglomerat', label: 'Elite Ningrat', mult: 3.2, startCash: 18000000, parentCap: 250000000 }
];

export const BALI_CASTES = ['Sudra', 'Waisya', 'Ksatria', 'Brahmana'];

const MODERN_ERA_INFO = Object.freeze({
  id: 'modern',
  label: 'Indonesia Modern',
  ptnName: 'SNBP / SNBT',
  examName: 'Ujian Kelulusan',
  zonasi: true,
  kurikulumMerdeka: true,
  bpjs: true,
  ojol: true,
  medsos: true,
  datingApp: true,
  pinjol: true,
  judol: true,
  pppk: true,
  catCpns: true,
  bimbelDaring: true,
  kipk: true,
  lpdp: true,
  sdsb: false,
  covid: false,
  krismon: false,
  featurePhone: true,
  smartphone: true,
  onlineShop: true,
  foodDelivery: true,
  mbanking: true,
  ewallet: true,
  inflation: 1.0
});

export function getEraInfo() {
  return MODERN_ERA_INFO;
}

export function getSeason(year, ageMonths = 0, religion = 'Islam') {
  const idx = Math.abs(Math.round(year || 0)) % 7;
  if (idx === 0) return religion === 'Hindu' ? 'Galungan / Nyepi' : 'Ramadan';
  if (idx === 1) return religion === 'Kristen Protestan' || religion === 'Katolik' ? 'Natal & Tahun Baru' : 'Lebaran';
  if (idx === 2) return 'Tahun Ajaran Baru';
  if (idx === 3) return '17 Agustus';
  if (idx === 4) return 'Musim Hajatan';
  if (idx === 5) return 'Musim Hujan';
  return 'Akhir Tahun';
}

export function eraCost(baseModernRp) {
  const n = Number(baseModernRp) || 0;
  if (n <= 0) return 0;
  return Math.max(5000, Math.round(n / 1000) * 1000);
}

export function rp(n) {
  const num = Math.round(Number(n) || 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
  if (abs >= 10_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} jt`;
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}

export function rpFull(n) {
  const num = Math.round(Number(n) || 0);
  return `${num < 0 ? '-' : ''}Rp ${Math.abs(num).toLocaleString('id-ID')}`;
}

export function ageLabel(ageYears, ageMonths = 0) {
  return `${Math.max(0, Math.round(Number(ageYears) || 0))} tahun`;
}

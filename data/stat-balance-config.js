// Konfigurasi Terpusat Rebalancing Stat & Peluruhan Usia (Tahap 2)
// Tanpa emoji, tanpa tahun kalender (Mode Modern Abadi).

export const REBALANCED_STAT_KEYS = new Set([
  'kebahagiaan',
  'kesehatan',
  'kecerdasan',
  'penampilan',
  'atletisme',
  'disiplin'
]);

export const REBALANCED_MAIN_STATS = new Set([
  'kebahagiaan',
  'kesehatan',
  'kecerdasan',
  'penampilan'
]);

// Kurva peredam zona tinggi (diminishing returns) untuk kenaikan positif (rawDelta >= 1)
export const DIMINISHING_ZONES = [
  { min: 0, max: 69, mult: 1.00 },
  { min: 70, max: 84, mult: 0.72 },
  { min: 85, max: 94, mult: 0.45 },
  { min: 95, max: 99, mult: 0.30 }
];

// Anggaran pertumbuhan tahunan per stat (soft annual budget).
// Kenaikan di atas ambang ini diredam lagi oleh ANNUAL_BUDGET_OVERFLOW_MULT (tetap min +1 saat < 100).
export const ANNUAL_STAT_GAIN_BUDGET = {
  kebahagiaan: 16,
  kesehatan: 14,
  kecerdasan: 14,
  penampilan: 12,
  atletisme: 14,
  disiplin: 12
};

export const ANNUAL_BUDGET_OVERFLOW_MULT = 0.50;

// Tekanan usia bertahap per tahun
export const AGE_PRESSURE_BANDS = [
  {
    id: 'dewasa_tengah',
    minAge: 35,
    maxAge: 49,
    healthPassive: -1,
    healthActive: 0,
    appearancePassive: -1,
    appearanceActive: 0,
    fitnessPassive: -2,
    fitnessActive: 0
  },
  {
    id: 'paruh_baya',
    minAge: 50,
    maxAge: 64,
    healthPassive: -2,
    healthActive: -1,
    appearancePassive: -2,
    appearanceActive: -1,
    fitnessPassive: -3,
    fitnessActive: -1
  },
  {
    id: 'lansia',
    minAge: 65,
    maxAge: 200,
    healthPassive: -4,
    healthActive: -2,
    appearancePassive: -2,
    appearanceActive: -1,
    fitnessPassive: -4,
    fitnessActive: -1
  }
];

export const STRESS_PRESSURE = {
  highThreshold: 65,
  highHealth: -2,
  highHappiness: -3,
  severeThreshold: 80,
  severeHealth: -3,
  severeHappiness: -5
};

export const BURNOUT_PRESSURE = {
  kesehatan: -3,
  kebahagiaan: -4,
  penampilan: -1,
  fitness: -2
};

export const DEBT_PRESSURE = {
  severeHealth: -1,
  severeHappiness: -5,
  moderateHealth: -1,
  moderateHappiness: -3
};

export const SOCIAL_ISOLATION_PRESSURE = {
  minYearsNoSocial: 3,
  kebahagiaan: -2
};

export const HEDONIC_THRESHOLDS = {
  kebahagiaan: 90,
  kecerdasan: 80,
  penampilan: 75
};

export const RECENT_JOURNAL_KEY_LIMIT = 24;

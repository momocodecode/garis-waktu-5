// Katalog Data Kebugaran, Lokasi Latihan, Tingkatan Postur, dan Skala Biaya (Tahap 1 — Batch 1A)

export const FITNESS_CONSTANTS = {
  MIN_AGE: 6,
  CHILD_MAX_AGE: 12,
  GYM_MIN_AGE: 14,
  COACH_MIN_AGE: 14,
  STRENGTH_QUOTA_MAX: 3,
  ENDURANCE_QUOTA_MAX: 1,
  FUEL_BASE_COST: 250000,
  COACH_BASE_COST: 150000,
  FUEL_BONUS_MULT: 1.15,
  COACH_BONUS_MULT: 1.25,
  COACH_GREEN_ZONE_BONUS: 0.22,
  SKIP_EFFICIENCY: 0.75,
  AUTO_ROUTINE_EFFICIENCY: 0.65,
  AUTO_CAP_FREE: 75,
  AUTO_CAP_GYM: 88,
  MINIGAME_SETS: 3,
  MINIGAME_SET_SECONDS: 5,
  MINIGAME_REST_SECONDS: 2
};

export const BUILD_STAGES = [
  {
    stage: 0,
    id: 'kurus',
    name: 'Kurus',
    minScore: 0,
    maxScore: 19,
    appearanceBonus: 0,
    desc: 'Postur ringan dan masih membangun tenaga dasar.'
  },
  {
    stage: 1,
    id: 'ramping',
    name: 'Ramping',
    minScore: 20,
    maxScore: 34,
    appearanceBonus: 2,
    desc: 'Tubuh lincah dengan proporsi seimbang.'
  },
  {
    stage: 2,
    id: 'bugar',
    name: 'Bugar',
    minScore: 35,
    maxScore: 52,
    appearanceBonus: 3,
    desc: 'Stamina terjaga dan tubuh terasa bertenaga.'
  },
  {
    stage: 3,
    id: 'atletis',
    name: 'Atletis',
    minScore: 53,
    maxScore: 69,
    appearanceBonus: 4,
    desc: 'Bahu dan tungkai tegas layaknya pegiat olahraga.'
  },
  {
    stage: 4,
    id: 'berotot',
    name: 'Berotot',
    minScore: 70,
    maxScore: 84,
    appearanceBonus: 4,
    desc: 'Otot terbentuk kuat dengan daya tahan mumpuni.'
  },
  {
    stage: 5,
    id: 'prima',
    name: 'Prima',
    minScore: 85,
    maxScore: 100,
    appearanceBonus: 5,
    desc: 'Puncak kebugaran fisik, tegap, dan penuh vitalitas.'
  }
];

export const GYM_MEMBERSHIP_TIERS = [
  {
    id: 'standar',
    name: 'Keanggotaan Standar',
    shortName: 'Standar',
    baseCostYearly: 1800000,
    progressMult: 1.25,
    extraStressRelief: 0,
    desc: 'Akses penuh alat Pusat Kebugaran dengan bonus progres 25%.'
  },
  {
    id: 'premium',
    name: 'Keanggotaan Premium',
    shortName: 'Premium',
    baseCostYearly: 4200000,
    progressMult: 1.35,
    extraStressRelief: -1,
    desc: 'Fasilitas lengkap, area pemulihan, dan bonus progres 35%.'
  }
];

export const LOAD_LEVELS = [
  { id: 'ringan', pct: 80, label: '80%', tag: 'Ringan', mult: 0.88, pbMult: 0.85, speedMult: 0.88, zoneMult: 1.12 },
  { id: 'stabil', pct: 90, label: '90%', tag: 'Stabil', mult: 0.94, pbMult: 0.93, speedMult: 0.94, zoneMult: 1.06 },
  { id: 'standar', pct: 100, label: '100%', tag: 'Standar', mult: 1.0, pbMult: 1.0, speedMult: 1.0, zoneMult: 1.0 },
  { id: 'tantang', pct: 110, label: '110%', tag: 'Menantang', mult: 1.12, pbMult: 1.12, speedMult: 1.12, zoneMult: 0.92 },
  { id: 'maksimal', pct: 120, label: '120%', tag: 'Pecah Rekor', mult: 1.25, pbMult: 1.24, speedMult: 1.24, zoneMult: 0.84 }
];

export const AUTO_ROUTINE_FOCUSES = [
  { id: 'seimbang', label: 'Seimbang', desc: 'Menjaga Kekuatan dan Ketahanan tumbuh merata.' },
  { id: 'kekuatan', label: 'Kekuatan', desc: 'Memprioritaskan tenaga otot dan postur tubuh.' },
  { id: 'ketahanan', label: 'Ketahanan', desc: 'Memprioritaskan stamina, napas, dan kesehatan.' }
];

export const FITNESS_LOCATIONS = [
  {
    id: 'taman',
    name: 'Taman Kota',
    shortName: 'Taman Kota',
    free: true,
    requiresMembership: false,
    minAge: 6,
    prisonOnly: false,
    progressMult: 1.0,
    bgTheme: 'park',
    desc: 'Ruang terbuka gratis untuk beban tubuh dan lari.'
  },
  {
    id: 'rumah',
    name: 'Rumah',
    shortName: 'Rumah',
    free: true,
    requiresMembership: false,
    minAge: 6,
    prisonOnly: false,
    progressMult: 1.0,
    bgTheme: 'home',
    supportsHomeEquipment: true,
    desc: 'Latihan mandiri praktis di dalam rumah.'
  },
  {
    id: 'gym',
    name: 'Pusat Kebugaran',
    shortName: 'Pusat Kebugaran',
    free: false,
    requiresMembership: true,
    minAge: 14,
    prisonOnly: false,
    progressMult: 1.25,
    bgTheme: 'gym',
    desc: 'Alat beban dan kardio lengkap dengan bonus progres.'
  },
  {
    id: 'lapas',
    name: 'Halaman Lapas',
    shortName: 'Halaman Lapas',
    free: true,
    requiresMembership: false,
    minAge: 6,
    prisonOnly: true,
    progressMult: 0.95,
    bgTheme: 'prison',
    desc: 'Area olahraga terbatas selama masa tahanan.'
  }
];

export const FITNESS_EXERCISES = [
  // ===== TAMAN KOTA =====
  {
    id: 'taman_pushup',
    locationId: 'taman',
    category: 'kekuatan',
    name: 'Push-up',
    childLabel: 'Push-up Ringan',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 10,
    maxPb: 90,
    anim: 'pushup',
    hint: 'Tahan ritme dorongan tubuh.'
  },
  {
    id: 'taman_situp',
    locationId: 'taman',
    category: 'kekuatan',
    name: 'Sit-up',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 12,
    maxPb: 110,
    anim: 'situp',
    hint: 'Latih otot inti secara teratur.'
  },
  {
    id: 'taman_pullup',
    locationId: 'taman',
    category: 'kekuatan',
    name: 'Pull-up',
    childSafe: false,
    minAge: 13,
    unit: 'rep',
    basePb: 4,
    maxPb: 45,
    anim: 'pullup',
    hint: 'Tarik tubuh ke palang besi taman.'
  },
  {
    id: 'taman_dip',
    locationId: 'taman',
    category: 'kekuatan',
    name: 'Dip',
    childSafe: false,
    minAge: 13,
    unit: 'rep',
    basePb: 6,
    maxPb: 60,
    anim: 'dip',
    hint: 'Fokus trisep dan bahu di palang sejajar.'
  },
  {
    id: 'taman_lari_interval',
    locationId: 'taman',
    category: 'ketahanan',
    name: 'Lari Interval',
    childLabel: 'Lari Santai',
    childSafe: true,
    minAge: 6,
    unit: 'km',
    basePb: 2,
    maxPb: 24,
    anim: 'run',
    hint: 'Jaga irama napas sepanjang lintasan taman.'
  },

  // ===== RUMAH =====
  {
    id: 'rumah_pushup',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Push-up',
    childLabel: 'Push-up Ringan',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 10,
    maxPb: 90,
    anim: 'pushup',
    hint: 'Latihan dada dan lengan di matras rumah.'
  },
  {
    id: 'rumah_situp',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Sit-up',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 12,
    maxPb: 110,
    anim: 'situp',
    hint: 'Perkuat perut dengan gerakan terkendali.'
  },
  {
    id: 'rumah_squat',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Squat Tubuh',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 14,
    maxPb: 120,
    anim: 'squat',
    hint: 'Bangun kekuatan tungkai tanpa alat.'
  },
  {
    id: 'rumah_lompat_tali',
    locationId: 'rumah',
    category: 'ketahanan',
    name: 'Lompat Tali',
    childSafe: true,
    minAge: 6,
    unit: 'menit',
    basePb: 8,
    maxPb: 60,
    anim: 'rope',
    hint: 'Atur ritme lompatan untuk ketahanan jantung.'
  },
  {
    id: 'rumah_pullup',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Pull-up',
    childSafe: false,
    minAge: 12,
    requiredEquipmentId: 'tiang_pullup',
    unit: 'rep',
    basePb: 4,
    maxPb: 48,
    anim: 'pullup',
    hint: 'Latihan tarikan punggung di tiang pintu rumah.'
  },
  {
    id: 'rumah_curl',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Bicep Curl',
    childSafe: false,
    minAge: 12,
    requiredEquipmentId: 'sepasang_barbel',
    unit: 'kg',
    basePb: 8,
    maxPb: 55,
    anim: 'curl',
    hint: 'Angkat barbel rumah untuk melatih otot lengan.'
  },
  {
    id: 'rumah_shoulder_press',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Shoulder Press',
    childSafe: false,
    minAge: 12,
    requiredEquipmentId: 'sepasang_barbel',
    unit: 'kg',
    basePb: 10,
    maxPb: 65,
    anim: 'curl',
    hint: 'Dorong barbel ke atas untuk memperkuat bahu.'
  },
  {
    id: 'rumah_bench',
    locationId: 'rumah',
    category: 'kekuatan',
    name: 'Bench Press',
    childSafe: false,
    minAge: 14,
    requiredEquipmentId: 'set_bangku_barbel',
    unit: 'kg',
    basePb: 24,
    maxPb: 165,
    anim: 'bench',
    hint: 'Latihan dada berat dengan set bangku barbel rumah.'
  },

  // ===== PUSAT KEBUGARAN (MIN 14 TH + KEANGGOTAAN) =====
  {
    id: 'gym_bench',
    locationId: 'gym',
    category: 'kekuatan',
    name: 'Bench Press',
    childSafe: false,
    minAge: 14,
    unit: 'kg',
    basePb: 25,
    maxPb: 175,
    anim: 'bench',
    hint: 'Dorong barbel dengan kendali penuh.'
  },
  {
    id: 'gym_squat',
    locationId: 'gym',
    category: 'kekuatan',
    name: 'Squat Beban',
    childSafe: false,
    minAge: 14,
    unit: 'kg',
    basePb: 35,
    maxPb: 220,
    anim: 'barbell_squat',
    hint: 'Latihan kaki berat dengan rak barbel.'
  },
  {
    id: 'gym_row',
    locationId: 'gym',
    category: 'kekuatan',
    name: 'Barbell Row',
    childSafe: false,
    minAge: 14,
    unit: 'kg',
    basePb: 25,
    maxPb: 155,
    anim: 'row',
    hint: 'Tarik barbel untuk ketebalan punggung.'
  },
  {
    id: 'gym_curl',
    locationId: 'gym',
    category: 'kekuatan',
    name: 'Bicep Curl',
    childSafe: false,
    minAge: 14,
    unit: 'kg',
    basePb: 10,
    maxPb: 70,
    anim: 'curl',
    hint: 'Angkat dumbel terukur untuk otot lengan.'
  },
  {
    id: 'gym_treadmill',
    locationId: 'gym',
    category: 'ketahanan',
    name: 'Treadmill',
    childSafe: false,
    minAge: 14,
    unit: 'km',
    basePb: 3,
    maxPb: 30,
    anim: 'treadmill',
    hint: 'Lari stabil di kecepatan target.'
  },
  {
    id: 'gym_sepeda',
    locationId: 'gym',
    category: 'ketahanan',
    name: 'Sepeda Statis',
    childSafe: false,
    minAge: 14,
    unit: 'km',
    basePb: 6,
    maxPb: 55,
    anim: 'bike',
    hint: 'Kayuh konsisten untuk ketahanan tungkai.'
  },
  {
    id: 'gym_dayung',
    locationId: 'gym',
    category: 'ketahanan',
    name: 'Dayung',
    childSafe: false,
    minAge: 14,
    unit: 'menit',
    basePb: 10,
    maxPb: 65,
    anim: 'row_cardio',
    hint: 'Kardio seluruh tubuh dengan mesin dayung.'
  },

  // ===== HALAMAN LAPAS (KHUSUS TAHANAN) =====
  {
    id: 'lapas_pushup',
    locationId: 'lapas',
    category: 'kekuatan',
    name: 'Push-up',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 10,
    maxPb: 90,
    anim: 'pushup',
    hint: 'Jaga kebugaran di lapangan lapas.'
  },
  {
    id: 'lapas_situp',
    locationId: 'lapas',
    category: 'kekuatan',
    name: 'Sit-up',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 12,
    maxPb: 110,
    anim: 'situp',
    hint: 'Latih perut tanpa peralatan.'
  },
  {
    id: 'lapas_squat',
    locationId: 'lapas',
    category: 'kekuatan',
    name: 'Squat Tubuh',
    childSafe: true,
    minAge: 6,
    unit: 'rep',
    basePb: 14,
    maxPb: 120,
    anim: 'squat',
    hint: 'Kuatkan kaki di halaman lapas.'
  },
  {
    id: 'lapas_lari',
    locationId: 'lapas',
    category: 'ketahanan',
    name: 'Lari Halaman',
    childSafe: true,
    minAge: 6,
    unit: 'km',
    basePb: 2,
    maxPb: 20,
    anim: 'run',
    hint: 'Kelilingi lapangan untuk menjaga napas.'
  }
];

export function getBuildStageMeta(stageIndex) {
  const idx = Math.max(0, Math.min(BUILD_STAGES.length - 1, Math.round(Number(stageIndex) || 0)));
  return BUILD_STAGES[idx];
}

export function getGymTierMeta(tierId) {
  return GYM_MEMBERSHIP_TIERS.find((t) => t.id === tierId) || GYM_MEMBERSHIP_TIERS[0];
}

export function getFitnessLocationById(locationId) {
  return FITNESS_LOCATIONS.find((l) => l.id === locationId) || FITNESS_LOCATIONS[0];
}

export function getFitnessExerciseById(exerciseId) {
  return FITNESS_EXERCISES.find((e) => e.id === exerciseId) || null;
}

export function getLoadLevelMeta(pct) {
  const n = Number(pct) || 100;
  return LOAD_LEVELS.find((l) => l.pct === n) || LOAD_LEVELS[2];
}

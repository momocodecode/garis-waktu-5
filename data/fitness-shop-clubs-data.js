// Katalog Toko Perlengkapan Olahraga Rumah, 6 Cabang Olahraga Tim, dan Rute Luar Ruang (Tahap 1 — Batch 1B)
// Bebas emoji, bebas karakter garis miring (/), bebas simbol &, dan konsisten Mode Modern Abadi (Umur).

export const FITNESS_B1B_CONSTANTS = {
  ASK_PARENT_MIN_AGE: 6,
  ASK_PARENT_MAX_AGE: 17,
  ASK_PARENT_MAX_ATTEMPTS: 2,
  ASK_PARENT_MAX_APPROVED: 1,
  CLUB_MIN_AGE: 8,
  CLUB_QUOTA_MAX: 2,
  CLUB_DAERAH_THRESHOLD: 65,
  OUTDOOR_QUOTA_MAX: 2,
  RUNNER_DURATION_SECONDS: 15,
  RUNNER_SKIP_EFFICIENCY: 0.75,
  RUNNER_MAX_COIN_PER_SESSION: 25000
};

export const HOME_EQUIPMENT_CATALOG = [
  {
    id: 'matras_latihan',
    name: 'Matras Latihan',
    tier: 'pemula',
    tierLabel: 'Pemula',
    minAge: 6,
    basePrice: 180000,
    homeAllBonus: 0.10,
    desc: 'Menambah progres semua latihan di Rumah sebesar 10%.'
  },
  {
    id: 'tali_lompat_pro',
    name: 'Tali Lompat Pro',
    tier: 'pemula',
    tierLabel: 'Pemula',
    minAge: 6,
    basePrice: 150000,
    homeEnduranceBonus: 0.15,
    desc: 'Menambah progres latihan Ketahanan di Rumah sebesar 15%.'
  },
  {
    id: 'pita_elastis',
    name: 'Pita Elastis',
    tier: 'pemula',
    tierLabel: 'Pemula',
    minAge: 6,
    basePrice: 220000,
    unlocksHomeAssistLoad: true,
    desc: 'Membuka bantuan beban 80% di Rumah dengan zona hijau lebih lega.'
  },
  {
    id: 'tiang_pullup',
    name: 'Tiang Pull-up Pintu',
    tier: 'menengah',
    tierLabel: 'Menengah',
    minAge: 12,
    basePrice: 450000,
    unlocksExercises: ['rumah_pullup'],
    desc: 'Membuka latihan Pull-up langsung di lokasi Rumah.'
  },
  {
    id: 'sepasang_barbel',
    name: 'Sepasang Barbel',
    tier: 'menengah',
    tierLabel: 'Menengah',
    minAge: 12,
    basePrice: 650000,
    unlocksExercises: ['rumah_curl', 'rumah_shoulder_press'],
    desc: 'Membuka latihan Bicep Curl dan Shoulder Press di Rumah.'
  },
  {
    id: 'sabuk_pemberat',
    name: 'Sabuk Pemberat',
    tier: 'lanjutan',
    tierLabel: 'Lanjutan',
    minAge: 14,
    basePrice: 550000,
    unlocksCalisthenicsOverload: true,
    desc: 'Membuka beban ekstra 120% pada seluruh latihan kalistenik.'
  },
  {
    id: 'set_bangku_barbel',
    name: 'Set Bangku Barbel',
    tier: 'lanjutan',
    tierLabel: 'Lanjutan',
    minAge: 14,
    basePrice: 2800000,
    homeStrengthBonus: 0.25,
    unlocksExercises: ['rumah_bench'],
    desc: 'Menambah progres Kekuatan di Rumah 25% serta membuka Bench Press.'
  }
];

export const CLUB_RANK_TIERS = [
  { rank: 0, id: 'pemula', name: 'Pemula', minSkill: 0, maxSkill: 19 },
  { rank: 1, id: 'binaan', name: 'Binaan', minSkill: 20, maxSkill: 39 },
  { rank: 2, id: 'inti_klub', name: 'Inti Klub', minSkill: 40, maxSkill: 64 },
  { rank: 3, id: 'atlet_daerah', name: 'Atlet Daerah', minSkill: 65, maxSkill: 84 },
  { rank: 4, id: 'elit_nasional', name: 'Elit Nasional', minSkill: 85, maxSkill: 100 }
];

export const SPORTS_CLUB_CATALOG = [
  {
    id: 'sepak_bola',
    name: 'Sepak Bola',
    minAge: 8,
    baseFeeYearly: 900000,
    focusLabel: 'Ketahanan dan Stamina Tim',
    desc: 'Melatih daya tahan lari, kelincahan, dan kerja sama lapangan.',
    sessionGains: {
      endurance: 4,
      strength: 2,
      atletisme: 4,
      kesehatan: 3,
      kebahagiaan: 4,
      disiplin: 2,
      stres: -3,
      jogSkill: 2,
      gymSkill: 0
    }
  },
  {
    id: 'bulu_tangkis',
    name: 'Bulu Tangkis',
    minAge: 8,
    baseFeeYearly: 1100000,
    focusLabel: 'Refleks dan Napas Cepat',
    desc: 'Cabang kebanggaan nasional untuk kecepatan kaki dan stamina.',
    sessionGains: {
      endurance: 4,
      strength: 2,
      atletisme: 4,
      kesehatan: 3,
      kebahagiaan: 3,
      disiplin: 2,
      stres: -3,
      jogSkill: 2,
      gymSkill: 0
    }
  },
  {
    id: 'basket',
    name: 'Basket',
    minAge: 8,
    baseFeeYearly: 1050000,
    focusLabel: 'Keseimbangan Kekuatan Tim',
    desc: 'Mengasah lompatan, ketahanan tubuh, dan koordinasi tim.',
    sessionGains: {
      endurance: 3,
      strength: 3,
      atletisme: 4,
      kesehatan: 3,
      kebahagiaan: 4,
      disiplin: 2,
      stres: -3,
      jogSkill: 1,
      gymSkill: 1
    }
  },
  {
    id: 'futsal',
    name: 'Futsal',
    minAge: 8,
    baseFeeYearly: 850000,
    focusLabel: 'Kelincahan dan Jejaring',
    desc: 'Permainan cepat dalam ruangan yang akrab dan penuh semangat.',
    sessionGains: {
      endurance: 4,
      strength: 2,
      atletisme: 3,
      kesehatan: 3,
      kebahagiaan: 5,
      disiplin: 1,
      stres: -4,
      jogSkill: 2,
      gymSkill: 0
    }
  },
  {
    id: 'voli',
    name: 'Voli',
    minAge: 8,
    baseFeeYearly: 800000,
    focusLabel: 'Kekuatan Lengan dan Lompatan',
    desc: 'Melatih daya ledak bahu, lompatan, serta kekompakan regu.',
    sessionGains: {
      endurance: 3,
      strength: 3,
      atletisme: 3,
      kesehatan: 3,
      kebahagiaan: 4,
      disiplin: 2,
      stres: -3,
      jogSkill: 1,
      gymSkill: 1
    }
  },
  {
    id: 'pencak_silat',
    name: 'Pencak Silat',
    minAge: 8,
    baseFeeYearly: 750000,
    focusLabel: 'Bela Diri dan Disiplin Fisik',
    desc: 'Seni bela diri Nusantara yang sinkron dengan kemahiran Silat.',
    syncMartialKey: 'pencak_silat',
    sessionGains: {
      endurance: 3,
      strength: 4,
      atletisme: 4,
      kesehatan: 3,
      kebahagiaan: 2,
      disiplin: 3,
      stres: -3,
      jogSkill: 1,
      gymSkill: 2
    }
  }
];

export const OUTDOOR_ACTIVITIES = [
  {
    id: 'jalan_santai',
    name: 'Jalan Santai',
    shortName: 'Jalan Santai',
    minAge: 6,
    durationSeconds: 15,
    scrollSpeed: 108,
    obstacleInterval: [1.55, 2.35],
    pickupInterval: [0.85, 1.35],
    metersPerSecond: 38,
    coinValue: 5000,
    maxCoinsPerSession: 25000,
    tag: 'Redakan Stres',
    desc: 'Tempo santai mengelilingi komplek untuk menenangkan pikiran dan menjaga kebugaran.'
  },
  {
    id: 'lari_pagi',
    name: 'Lari Pagi',
    shortName: 'Lari Pagi',
    minAge: 8,
    durationSeconds: 15,
    scrollSpeed: 152,
    obstacleInterval: [1.15, 1.85],
    pickupInterval: [0.72, 1.18],
    metersPerSecond: 92,
    coinValue: 7500,
    maxCoinsPerSession: 25000,
    tag: 'Pacu Stamina',
    desc: 'Tempo lebih cepat untuk mendongkrak Ketahanan, Jogging, Kesehatan, dan Atletisme.'
  }
];

export function getHomeEquipmentById(equipmentId) {
  return HOME_EQUIPMENT_CATALOG.find((item) => item.id === equipmentId) || null;
}

export function getSportsClubById(clubId) {
  return SPORTS_CLUB_CATALOG.find((club) => club.id === clubId) || null;
}

export function getOutdoorActivityById(activityId) {
  return OUTDOOR_ACTIVITIES.find((act) => act.id === activityId) || null;
}

export function getClubRankMeta(skillValue) {
  const val = Math.max(0, Math.min(100, Math.round(Number(skillValue) || 0)));
  let matched = CLUB_RANK_TIERS[0];
  for (const tier of CLUB_RANK_TIERS) {
    if (val >= tier.minSkill && val <= tier.maxSkill) {
      matched = tier;
      break;
    }
  }
  const nextTier = CLUB_RANK_TIERS[matched.rank + 1] || null;
  return {
    ...matched,
    skill: val,
    nextTier
  };
}

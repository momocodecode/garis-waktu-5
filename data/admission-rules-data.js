// Tabel Kalibrasi Seleksi Dunia Nyata (SMA, PTN/PTS, Mandiri IPI, Kedinasan/Akademi, LN 17 Negara)
// Mode Modern Abadi: tanpa tahun kalender di soal maupun deskripsi.

export const CHANCE_BANDS = [
  { max: 0.10, label: 'SANGAT TIPIS', tier: 'very_low', tone: 'red' },
  { max: 0.30, label: 'TIPIS', tier: 'low', tone: 'amber' },
  { max: 0.55, label: 'SEDANG', tier: 'mid', tone: 'neutral' },
  { max: 0.80, label: 'BESAR', tier: 'high', tone: 'cyan' },
  { max: 1.01, label: 'AMAN', tier: 'safe', tone: 'mint' }
];

export function classifyChanceBand(prob) {
  const p = Math.max(0, Math.min(1, Number(prob) || 0));
  for (const b of CHANCE_BANDS) {
    if (p < b.max) return { label: b.label, tier: b.tier, tone: b.tone };
  }
  return { label: 'AMAN', tier: 'safe', tone: 'mint' };
}

export const SMA_ADMISSION_RULES = {
  logisticK: 0.14,
  zonasi_local: { passingGrade: 52, maxCap: 0.95 },
  smk_mid: { passingGrade: 62, maxCap: 0.90 },
  swasta_unggulan: { passingGrade: 74, maxCap: 0.90 },
  sman_top_local: { passingGrade: 76, maxCap: 0.84 },
  sman_top_out: { passingGrade: 84, maxCap: 0.78 },
  boarding_elite: { passingGrade: 86, maxCap: 0.78 },
  boarding_mid: { passingGrade: 72, maxCap: 0.86 }
};

export function getSmaAdmissionRule(school, isLocal = true) {
  if (!school) return { key: 'zonasi_local', ...SMA_ADMISSION_RULES.zonasi_local };
  const sType = school.schoolType || school.jenis || 'negeri';
  const tier = Number(school.tier) || 2;
  const isMandatoryBoarding = school.housingMode === 'boarding_mandatory' || sType === 'boarding' || sType === 'pesantren';
  if (isMandatoryBoarding) {
    const key = tier === 1 ? 'boarding_elite' : 'boarding_mid';
    return { key, ...SMA_ADMISSION_RULES[key] };
  }
  if (sType === 'internasional') {
    return { key: 'swasta_unggulan', ...SMA_ADMISSION_RULES.swasta_unggulan };
  }
  if (sType === 'swasta') {
    if (tier === 1) return { key: 'swasta_unggulan', ...SMA_ADMISSION_RULES.swasta_unggulan };
    return { key: 'smk_mid', ...SMA_ADMISSION_RULES.smk_mid };
  }
  if (sType === 'smk') {
    return { key: 'smk_mid', ...SMA_ADMISSION_RULES.smk_mid };
  }
  // Negeri
  if (tier === 1) {
    const key = isLocal ? 'sman_top_local' : 'sman_top_out';
    return { key, ...SMA_ADMISSION_RULES[key] };
  }
  if (!isLocal) {
    return { key: 'sman_top_out', passingGrade: 78, maxCap: 0.78 };
  }
  return { key: 'zonasi_local', ...SMA_ADMISSION_RULES.zonasi_local };
}

export const PTN_TOP3_IDS = new Set(['pt_ui', 'pt_itb', 'pt_ugm']);
export const PTN_TOP10_IDS = new Set(['pt_its', 'nat_pt_ipb', 'pt_unair', 'pt_undip', 'pt_unpad']);
export const PTN_BESAR_IDS = new Set(['pt_ub', 'pt_unhas', 'nat_pt_uns', 'pt_usu']);
export const PTS_UNGGULAN_IDS = new Set([
  'pt_binus', 'pt_telkom', 'pt_unpar', 'pt_umy', 'pt_uii', 'pt_ubaya',
  'pt_ukpetra', 'pt_trisakti', 'pt_uaj', 'pt_uajy', 'pt_maranatha', 'pt_unika_smg', 'pt_udinus'
]);

export const CAMPUS_TIER_RULES = {
  logisticK: 0.028,
  snbpLogisticK: 0.025,
  mandiriPgDiscount: 25,
  snbpPgPremium: 35,
  ptn_top3: { key: 'ptn_top3', label: 'PTN Top 3', basePG: 630, maxCap: 0.84, ultraMaxCap: 0.78, ipiBase: 30_000_000, ipiUltra: 75_000_000, ipiKetat: 45_000_000 },
  ptn_top10: { key: 'ptn_top10', label: 'PTN Top 10', basePG: 590, maxCap: 0.85, ultraMaxCap: 0.80, ipiBase: 22_000_000, ipiUltra: 60_000_000, ipiKetat: 35_000_000 },
  ptn_besar: { key: 'ptn_besar', label: 'PTN Besar', basePG: 560, maxCap: 0.88, ultraMaxCap: 0.82, ipiBase: 18_000_000, ipiUltra: 45_000_000, ipiKetat: 28_000_000 },
  ptn_regional: { key: 'ptn_regional', label: 'PTN Regional', basePG: 530, maxCap: 0.92, ultraMaxCap: 0.86, ipiBase: 15_000_000, ipiUltra: 35_000_000, ipiKetat: 22_000_000 },
  pts_unggulan: { key: 'pts_unggulan', label: 'PTS Unggulan', basePG: 500, maxCap: 0.94, ultraMaxCap: 0.88, ipiBase: 0, ipiUltra: 0, ipiKetat: 0 },
  pts_lokal: { key: 'pts_lokal', label: 'PTS / Lokal', basePG: 450, maxCap: 0.96, ultraMaxCap: 0.92, ipiBase: 0, ipiUltra: 0, ipiKetat: 0 }
};

export function isDomesticPtn(school) {
  if (!school || school.isAbroad) return false;
  if (school.id === 'pt_ut') return false;
  return school.group === 'negeri' || school.group === 'ptn' || school.schoolType === 'negeri';
}

export function isDomesticPts(school) {
  if (!school || school.isAbroad) return false;
  if (school.group === 'ikatan_dinas' || school.jenis === 'kedinasan') return false;
  return school.group === 'swasta' || school.id === 'pt_ut';
}

export function getCampusTierRule(school) {
  if (!school) return CAMPUS_TIER_RULES.pts_lokal;
  const id = school.id || '';
  if (PTN_TOP3_IDS.has(id)) return CAMPUS_TIER_RULES.ptn_top3;
  if (PTN_TOP10_IDS.has(id)) return CAMPUS_TIER_RULES.ptn_top10;
  if (PTN_BESAR_IDS.has(id)) return CAMPUS_TIER_RULES.ptn_besar;
  if (PTS_UNGGULAN_IDS.has(id)) return CAMPUS_TIER_RULES.pts_unggulan;
  if (isDomesticPtn(school)) return CAMPUS_TIER_RULES.ptn_regional;
  return CAMPUS_TIER_RULES.pts_lokal;
}

export const MAJOR_ADMISSION_MODIFIERS = {
  kedokteran: { mod: 85, isUltra: true, isKetat: true, groupLabel: 'Ultra Ketat' },
  informatika: { mod: 70, isUltra: true, isKetat: true, groupLabel: 'Ultra Ketat' },
  arsitektur: { mod: 50, isUltra: true, isKetat: true, groupLabel: 'Ultra Ketat' },
  farmasi: { mod: 40, isUltra: false, isKetat: true, groupLabel: 'Ketat' },
  hukum: { mod: 35, isUltra: false, isKetat: true, groupLabel: 'Ketat' },
  psikologi: { mod: 35, isUltra: false, isKetat: true, groupLabel: 'Ketat' },
  akuntansi: { mod: 35, isUltra: false, isKetat: true, groupLabel: 'Ketat' },
  teknik_sipil: { mod: 35, isUltra: false, isKetat: true, groupLabel: 'Ketat' },
  manajemen: { mod: 15, isUltra: false, isKetat: false, groupLabel: 'Menengah' },
  komunikasi: { mod: 15, isUltra: false, isKetat: false, groupLabel: 'Menengah' },
  ekonomi: { mod: 15, isUltra: false, isKetat: false, groupLabel: 'Menengah' },
  keperawatan: { mod: 10, isUltra: false, isKetat: false, groupLabel: 'Menengah' },
  administrasi: { mod: 10, isUltra: false, isKetat: false, groupLabel: 'Menengah' },
  agribisnis: { mod: -20, isUltra: false, isKetat: false, groupLabel: 'Longgar' },
  sastra: { mod: -20, isUltra: false, isKetat: false, groupLabel: 'Longgar' },
  pgsd: { mod: -20, isUltra: false, isKetat: false, groupLabel: 'Longgar' }
};

export function getMajorAdmissionRule(majorId) {
  return MAJOR_ADMISSION_MODIFIERS[majorId] || { mod: 0, isUltra: false, isKetat: false, groupLabel: 'Standar' };
}

export const CROSS_TRACK_PENALTIES = {
  kedokteran: { IPA: 0, IPS: -100, SMK: -55, UMUM: -15 },
  farmasi: { IPA: 0, IPS: -100, SMK: -55, UMUM: -15 },
  informatika: { IPA: 0, IPS: -50, SMK: -10, UMUM: -10 },
  teknik_sipil: { IPA: 0, IPS: -50, SMK: -10, UMUM: -10 },
  arsitektur: { IPA: 0, IPS: -50, SMK: -10, UMUM: -10 },
  keperawatan: { IPA: 0, IPS: -45, SMK: -25, UMUM: -10 },
  agribisnis: { IPA: 0, IPS: -10, SMK: -10, UMUM: 0 },
  hukum: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  psikologi: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  akuntansi: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  manajemen: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  ekonomi: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  komunikasi: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  administrasi: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  sastra: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 },
  pgsd: { IPA: -10, IPS: 0, SMK: -15, UMUM: 0 }
};

export function getCrossTrackPenalty(trackKey, majorId) {
  const row = CROSS_TRACK_PENALTIES[majorId];
  if (!row) return 0;
  const key = ['IPA', 'IPS', 'SMK', 'UMUM'].includes(trackKey) ? trackKey : 'UMUM';
  return Number(row[key] ?? 0);
}

export function computeMandiriIpiCost(school, majorId) {
  if (!isDomesticPtn(school)) return 0;
  const tier = getCampusTierRule(school);
  const maj = getMajorAdmissionRule(majorId);
  if (maj.isUltra) return tier.ipiUltra;
  if (maj.isKetat) return tier.ipiKetat;
  return tier.ipiBase;
}

export const AKADEMI_IDS = new Set(['kd_akmil', 'kd_aal', 'kd_aau', 'kd_akpol']);

export const KEDINASAN_RULES = {
  logisticK: 0.028,
  defaultAkademi: { kind: 'akademi', passingGrade: 595, maxCap: 0.65, minHealth: 75, minAtlet: 55, requireSkck: true },
  defaultSipil: { kind: 'kedinasan', passingGrade: 605, maxCap: 0.65, minHealth: 65, minAtlet: 0, requireSkck: true },
  byId: {
    kd_stan: { passingGrade: 625 },
    kd_stis: { passingGrade: 625 },
    kd_ipdn: { passingGrade: 615 },
    kd_akpol: { maxAge: 21 }
  }
};

export function getKedinasanRule(school) {
  if (!school) return { ...KEDINASAN_RULES.defaultSipil, maxAge: 22 };
  const isAkademi = AKADEMI_IDS.has(school.id);
  const base = isAkademi ? KEDINASAN_RULES.defaultAkademi : KEDINASAN_RULES.defaultSipil;
  const ov = KEDINASAN_RULES.byId[school.id] || {};
  return {
    ...base,
    ...ov,
    maxAge: ov.maxAge || school.maxAge || 22
  };
}

export const TOP_GLOBAL_IDS = new Set([
  'ln_harvard', 'ln_mit', 'ln_oxford', 'ln_nus', 'ln_ntu',
  'ln_utokyo', 'ln_snu', 'ln_kaist', 'ln_tsinghua'
]);
export const ULTRA_GLOBAL_IDS = new Set(['ln_harvard', 'ln_mit', 'ln_oxford']);

export const ABROAD_ADMISSION_RULES = {
  logisticK: 0.026,
  topGlobalMandiri: { passingGrade: 705, maxCap: 0.45 },
  ultraGlobalMandiri: { passingGrade: 735, maxCap: 0.45 },
  topGlobalScholarship: { passingGrade: 730, maxCap: 0.40 },
  ultraGlobalScholarship: { passingGrade: 755, maxCap: 0.40 },
  midMandiri: { passingGrade: 585, maxCap: 0.85 },
  midScholarship: { passingGrade: 655, maxCap: 0.55 }
};

export function getAbroadAdmissionRule(school, isScholarship = false) {
  const id = school?.id || '';
  const isTop = TOP_GLOBAL_IDS.has(id);
  const isUltra = ULTRA_GLOBAL_IDS.has(id);
  if (isUltra) {
    return isScholarship
      ? { tier: 'top_global', ...ABROAD_ADMISSION_RULES.ultraGlobalScholarship }
      : { tier: 'top_global', ...ABROAD_ADMISSION_RULES.ultraGlobalMandiri };
  }
  if (isTop) {
    return isScholarship
      ? { tier: 'top_global', ...ABROAD_ADMISSION_RULES.topGlobalScholarship }
      : { tier: 'top_global', ...ABROAD_ADMISSION_RULES.topGlobalMandiri };
  }
  return isScholarship
    ? { tier: 'mid_global', ...ABROAD_ADMISSION_RULES.midScholarship }
    : { tier: 'mid_global', ...ABROAD_ADMISSION_RULES.midMandiri };
}

// Bank Soal TKA Singkat (Akhir SMP -> Pemetaan SMA/SMK, diambil 5 soal acak)
export const TKA_QUIZ_BANK = [
  { id: 'tka1', topic: 'Numerasi', q: 'Jika 3x + 5 = 20, maka nilai 2x − 1 adalah...', opts: ['9', '10', '11', '8'], a: 0 },
  { id: 'tka2', topic: 'Numerasi', q: 'Harga jaket Rp 200.000 mendapat diskon 25%. Harga yang harus dibayar adalah...', opts: ['Rp 150.000', 'Rp 145.000', 'Rp 160.000', 'Rp 175.000'], a: 0 },
  { id: 'tka3', topic: 'Sains', q: 'Organel sel tumbuhan yang berfungsi sebagai tempat fotosintesis adalah...', opts: ['Kloroplas', 'Ribosom', 'Mitokondria', 'Vakuola'], a: 0 },
  { id: 'tka4', topic: 'Sains', q: 'Perubahan wujud zat dari gas langsung menjadi padat disebut...', opts: ['Deposisi / Mengkristal', 'Menyublim', 'Mengembun', 'Membeku'], a: 0 },
  { id: 'tka5', topic: 'Literasi', q: 'Kalimat utama dalam sebuah paragraf deduktif terletak di bagian...', opts: ['Awal paragraf', 'Akhir paragraf', 'Tengah paragraf', 'Seluruh kalimat'], a: 0 },
  { id: 'tka6', topic: 'Literasi', q: 'Antonim dari kata "efisien" dalam konteks kerja adalah...', opts: ['Boros', 'Cepat', 'Hemat', 'Tepat'], a: 0 },
  { id: 'tka7', topic: 'Penalaran', q: 'Deret angka: 2, 6, 12, 20, ... angka berikutnya adalah...', opts: ['30', '28', '32', '26'], a: 0 },
  { id: 'tka8', topic: 'Penalaran', q: 'Semua siswa kelas 9 ikut ujian. Raka adalah siswa kelas 9. Kesimpulan yang sah adalah...', opts: ['Raka ikut ujian', 'Raka pasti juara', 'Sebagian siswa tidak ujian', 'Raka bukan siswa'], a: 0 },
  { id: 'tka9', topic: 'Numerasi', q: 'Luas segitiga dengan alas 12 cm dan tinggi 8 cm adalah...', opts: ['48 cm²', '96 cm²', '20 cm²', '36 cm²'], a: 0 },
  { id: 'tka10', topic: 'Sains', q: 'Satuan SI untuk gaya adalah...', opts: ['Newton', 'Joule', 'Watt', 'Pascal'], a: 0 }
];

// Bank Soal UTBK Singkat (Akhir SMA/SMK/Gap Year -> Seleksi Kuliah, diambil 5 soal acak)
export const UTBK_QUIZ_BANK = [
  { id: 'utbk1', topic: 'Penalaran Umum', q: 'Jika hujan turun, jalanan basah. Jalanan tidak basah. Simpulan yang benar adalah...', opts: ['Hujan tidak turun', 'Hujan pasti turun', 'Jalanan rusak', 'Tidak dapat disimpulkan'], a: 0 },
  { id: 'utbk2', topic: 'Kuantitatif', q: 'Rata-rata nilai 4 siswa adalah 75. Setelah 1 siswa baru masuk, rata-rata menjadi 78. Nilai siswa baru itu adalah...', opts: ['90', '88', '85', '92'], a: 0 },
  { id: 'utbk3', topic: 'Kuantitatif', q: 'Dua dadu dilempar bersamaan. Peluang muncul jumlah mata dadu 7 adalah...', opts: ['1/6', '1/12', '5/36', '1/9'], a: 0 },
  { id: 'utbk4', topic: 'Literasi Indonesia', q: 'Dalam teks argumentatif, kalimat yang memuat data terukur untuk mendukung klaim berfungsi sebagai...', opts: ['Bukti empiris', 'Hipotesis', 'Kesimpulan umum', 'Gagasan penjelas fiktif'], a: 0 },
  { id: 'utbk5', topic: 'Literasi Inggris', q: 'Choose the best word: "Despite the heavy traffic, the team arrived ___ at the seminar."', opts: ['punctually', 'rarely', 'hardly', 'barely'], a: 0 },
  { id: 'utbk6', topic: 'Penalaran Matematika', q: 'Modal Rp 1.000.000 tumbuh 10% majemuk tiap tahun selama 2 tahun menjadi...', opts: ['Rp 1.210.000', 'Rp 1.200.000', 'Rp 1.150.000', 'Rp 1.220.000'], a: 0 },
  { id: 'utbk7', topic: 'Penalaran Umum', q: 'Pola bilangan: 3, 5, 9, 17, 33, ... suku berikutnya adalah...', opts: ['65', '63', '64', '57'], a: 0 },
  { id: 'utbk8', topic: 'Literasi Indonesia', q: 'Makna imbuhan "me-kan" pada kata "meningkatkan" dalam kalimat "Program ini meningkatkan literasi" adalah...', opts: ['Membuat jadi lebih', 'Melakukan untuk orang lain', 'Mengalami keadaan', 'Menuju tempat'], a: 0 },
  { id: 'utbk9', topic: 'Literasi Inggris', q: 'In academic reading, the phrase "on the contrary" signals...', opts: ['contrast / opposite idea', 'cause and effect', 'chronological order', 'giving an example'], a: 0 },
  { id: 'utbk10', topic: 'Kuantitatif', q: 'Jika f(x) = 2x² − 3x + 1, maka nilai f(3) adalah...', opts: ['10', '12', '8', '14'], a: 0 }
];

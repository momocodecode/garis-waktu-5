// Katalog Sekolah & Kampus Nasional Berperingkat (SD -> Kuliah) + Normalisasi Metadata Seragam
// Tidak mengganti/menghapus daftar lama atau 17 negara luar negeri.

import { getCity } from './cities-data.js?v=v45';

const CITY_LABELS = {
  jakarta: 'Jakarta',
  surabaya: 'Surabaya',
  bandung: 'Bandung',
  yogyakarta: 'Yogyakarta',
  semarang: 'Semarang',
  madiun: 'Madiun',
  malang: 'Malang',
  denpasar: 'Denpasar',
  mataram: 'Mataram',
  kupang: 'Kupang',
  medan: 'Medan',
  palembang: 'Palembang',
  padang: 'Padang',
  batam: 'Batam',
  balikpapan: 'Balikpapan',
  banjarmasin: 'Banjarmasin',
  pontianak: 'Pontianak',
  makassar: 'Makassar',
  manado: 'Manado',
  ambon: 'Ambon',
  jayapura: 'Jayapura',
  desa_jatim: 'Sumberrejo, Jatim',
  desa_jateng: 'Kalibening, Jateng',
  serpong: 'Serpong',
  bogor: 'Bogor',
  solo: 'Boyolali & Solo',
  magelang: 'Magelang',
  ponorogo: 'Ponorogo',
  toba: 'Toba',
  local: 'Lokal'
};

export function getSchoolCityLabel(cityId) {
  if (!cityId || cityId === 'local') return 'Lokal';
  if (CITY_LABELS[cityId]) return CITY_LABELS[cityId];
  const found = getCity(cityId);
  return found && found.id === cityId ? found.name : 'Lokal';
}

export const TIER_DEFAULTS = {
  1: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 2, langBoost: null },
  2: { gradingStrictness: 0, freeHoursPenalty: 4, alumniBonus: 4, disciplineBonus: 1, langBoost: null },
  3: { gradingStrictness: 3, freeHoursPenalty: 0, alumniBonus: 0, disciplineBonus: 0, langBoost: null },
  4: { gradingStrictness: 2, freeHoursPenalty: 0, alumniBonus: 0, disciplineBonus: 0, langBoost: null }
};

export function normalizeSchoolMetadata(school, level = null) {
  if (!school) return school;
  const isAbroad = Boolean(school.isAbroad);
  const rawCityId = isAbroad
    ? 'abroad'
    : (school.cityId || (Array.isArray(school.cities) && school.cities[0] && school.cities[0] !== 'all' ? school.cities[0] : 'local'));
  const cityLabel = school.cityLabel || (isAbroad ? (school.abroadCity || school.country || 'Luar Negeri') : getSchoolCityLabel(rawCityId));

  const tier = Math.max(1, Math.min(3, Number(school.tier) === 4 ? 3 : (Number(school.tier) || 2)));
  const inferredType = school.schoolType
    || (isAbroad ? 'internasional'
      : school.jenis === 'kedinasan' ? 'kedinasan'
        : school.jenis === 'smk' ? 'smk'
          : school.jenis === 'pesantren' ? 'pesantren'
            : school.jenis === 'boarding' ? 'boarding'
              : school.jenis === 'internasional' ? 'internasional'
                : school.group === 'negeri' ? 'negeri'
                  : 'swasta');

  const housingMode = school.housingMode
    || (inferredType === 'boarding' || inferredType === 'pesantren' ? 'boarding_mandatory'
      : inferredType === 'kedinasan' ? 'boarding_optional'
        : 'day_school');

  const baseTrade = TIER_DEFAULTS[school.tier] || TIER_DEFAULTS[tier] || TIER_DEFAULTS[2];
  const tradeoffs = {
    gradingStrictness: school.tradeoffs?.gradingStrictness ?? baseTrade.gradingStrictness,
    freeHoursPenalty: school.tradeoffs?.freeHoursPenalty ?? (housingMode === 'boarding_mandatory' ? Math.max(10, baseTrade.freeHoursPenalty) : baseTrade.freeHoursPenalty),
    alumniBonus: school.tradeoffs?.alumniBonus ?? baseTrade.alumniBonus,
    disciplineBonus: school.tradeoffs?.disciplineBonus ?? (housingMode === 'boarding_mandatory' ? 5 : inferredType === 'kedinasan' ? 4 : baseTrade.disciplineBonus),
    langBoost: school.tradeoffs?.langBoost || (inferredType === 'internasional' || isAbroad ? { inggris: 6 } : inferredType === 'pesantren' ? { jerman_arab: 4, inggris: 3 } : null)
  };

  const reqs = {
    minRapor: school.reqs?.minRapor ?? school.minRapor ?? 0,
    minIntel: school.reqs?.minIntel ?? school.minIntel ?? 0,
    religionReq: school.reqs?.religionReq ?? school.religionReq ?? null,
    genderReq: school.reqs?.genderReq ?? school.genderReq ?? null,
    needTest: Boolean(school.reqs?.needTest ?? school.needTest ?? (inferredType === 'kedinasan' || tier === 1 && inferredType !== 'negeri')),
    zonasiLocalOnly: Boolean(school.reqs?.zonasiLocalOnly ?? school.zonasiLocalOnly ?? (inferredType === 'negeri' && (level === 'SD' || level === 'SMP' || level === 'SMA') && rawCityId !== 'local' && !isAbroad))
  };

  const altTracks = Array.isArray(school.altTracks)
    ? school.altTracks.map((tr) => {
      if (reqs.zonasiLocalOnly && tr && tr.id === 'jalur_prestasi' && tr.waiveZonasi === undefined) {
        return { ...tr, waiveZonasi: true };
      }
      return tr;
    })
    : [];

  return {
    ...school,
    cityId: rawCityId,
    cityLabel,
    nationalRank: school.nationalRank ?? null,
    schoolType: inferredType,
    tier,
    housingMode,
    boardingCostYearly: Number(school.boardingCostYearly || 0),
    reqs,
    tradeoffs,
    altTracks,
    isNationalEntry: Boolean(school.isNationalEntry)
  };
}

// ===== DATABASE NASIONAL SD =====
export const NATIONAL_SCHOOLS_SD = [
  {
    id: 'nat_sd_mentari', name: 'Mentari Intercultural School Jakarta',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['all'], group: 'swasta', jenis: 'internasional',
    schoolType: 'internasional', tier: 1, nationalRank: 1, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 85000000, minAge: 6, minIntel: 52, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 52, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 2, langBoost: { inggris: 8 } },
    note: 'SD internasional kurikulum IB & Cambridge di Jakarta Selatan.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_intl_sd', label: 'Daftar Beasiswa Prestasi Yayasan', kind: 'beasiswa', freeTuition: true, reqIntel: 86, desc: 'Bebas SPP untuk calon siswa berbakat (Cerdas ≥ 86).' }]
  },
  {
    id: 'nat_sd_jis_elem', name: 'British School Jakarta (Primary)',
    cityId: 'serpong', cityLabel: 'Serpong', cities: ['all'], group: 'swasta', jenis: 'internasional',
    schoolType: 'internasional', tier: 1, nationalRank: 2, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 98000000, minAge: 6, minIntel: 50, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 50, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 8, disciplineBonus: 2, langBoost: { inggris: 9 } },
    note: 'SD internasional di kawasan Bintaro/Serpong dengan pengantar penuh Bahasa Inggris.',
    isNationalEntry: true,
    altTracks: []
  },
  {
    id: 'nat_sd_penabur_mod', name: 'SDK BPK Penabur Modern',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['jakarta'], group: 'swasta', jenis: 'swasta',
    schoolType: 'swasta', tier: 1, nationalRank: 3, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 24000000, minAge: 6, minIntel: 48, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 48, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 6, disciplineBonus: 3, langBoost: { inggris: 4 } },
    note: 'SD swasta unggulan akademik ketat dan pembinaan olimpiade sejak dini.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_penabur_sd', label: 'Daftar Beasiswa BPK Penabur', kind: 'beasiswa', freeTuition: true, reqIntel: 82, desc: 'Bebas SPP dengan Kecerdasan ≥ 82.' }]
  },
  {
    id: 'nat_sd_sdit_nf', name: 'SDIT Nurul Fikri Depok',
    cityId: 'jakarta', cityLabel: 'Jakarta / Depok', cities: ['jakarta', 'serpong'], group: 'swasta', jenis: 'swasta',
    schoolType: 'swasta', tier: 2, nationalRank: 4, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 18500000, minAge: 6, minIntel: 40, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 40, religionReq: 'Islam', genderReq: null, needTest: false, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -1, freeHoursPenalty: 5, alumniBonus: 4, disciplineBonus: 3, langBoost: { jerman_arab: 2, inggris: 2 } },
    note: 'SDIT full-day school dengan keseimbangan akademik dan karakter Islam.',
    isNationalEntry: true,
    altTracks: []
  },
  {
    id: 'nat_sd_pesantren_bq', name: 'SD Pesantren Baitul Qur\'an',
    cityId: 'yogyakarta', cityLabel: 'Yogyakarta', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 2, nationalRank: 5, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 16000000, biaya: 9500000, minAge: 6, minIntel: 0, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 0, religionReq: 'Islam', genderReq: null, needTest: false, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: 0, freeHoursPenalty: 10, alumniBonus: 3, disciplineBonus: 6, langBoost: { jerman_arab: 5, inggris: 2 } },
    note: 'SD berbasis pesantren anak dengan asrama wajib dan pembinaan tahfidz.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_pesantren_sd', label: 'Daftar Beasiswa Santri Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqIntel: 62, desc: 'Bebas SPP & asrama bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_sd_alam', name: 'SD Alam Nusantara Bandung',
    cityId: 'bandung', cityLabel: 'Bandung', cities: ['bandung'], group: 'swasta', jenis: 'swasta',
    schoolType: 'swasta', tier: 2, nationalRank: null, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 15000000, minAge: 6, minIntel: 0, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 0, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: 2, freeHoursPenalty: 0, alumniBonus: 2, disciplineBonus: 1, langBoost: { inggris: 2 } },
    note: 'Sekolah alam berbasis proyek luar ruang dengan ritme ramah anak.',
    isNationalEntry: true,
    altTracks: []
  }
];

// ===== DATABASE NASIONAL SMP =====
export const NATIONAL_SCHOOLS_SMP = [
  {
    id: 'nat_smp_115_jkt', name: 'SMPN 115 Jakarta',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['jakarta'], group: 'negeri', jenis: 'negeri',
    schoolType: 'negeri', tier: 1, nationalRank: 1, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 0, minAge: 12, minIntel: 64, minRapor: 84,
    reqs: { minRapor: 84, minIntel: 64, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 6, alumniBonus: 6, disciplineBonus: 2, langBoost: null },
    note: 'SMP negeri favorit nasional di Jakarta Selatan dengan budaya prestasi kuat.',
    isNationalEntry: true,
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveAcademic: false, waiveZonasi: true, reqMedalOrRapor: 89, reqIntel: 74, desc: 'Terbatas bagi siswa luar zonasi berprestasi (Rapor ≥ 89 / Medali).' }]
  },
  {
    id: 'nat_smp_gontor', name: 'Pondok Modern Darussalam Gontor (MTs/SMP)',
    cityId: 'ponorogo', cityLabel: 'Ponorogo', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 1, nationalRank: 4, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 18000000, biaya: 8500000, minAge: 12, minIntel: 52, minRapor: 72,
    reqs: { minRapor: 72, minIntel: 52, religionReq: 'Islam', genderReq: 'L', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 12, alumniBonus: 8, disciplineBonus: 8, langBoost: { jerman_arab: 7, inggris: 6 } },
    note: 'Pesantren modern putra terkenal di Ponorogo; disiplin tinggi & wajib bahasa Arab/Inggris.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_gontor', label: 'Beasiswa Santri Berprestasi / Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 80, desc: 'Keringanan penuh SPP & asrama bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_smp_gontor_putri', name: 'Pondok Modern Gontor Putri',
    cityId: 'ponorogo', cityLabel: 'Ponorogo', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 1, nationalRank: 5, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 18000000, biaya: 8500000, minAge: 12, minIntel: 52, minRapor: 72,
    reqs: { minRapor: 72, minIntel: 52, religionReq: 'Islam', genderReq: 'P', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 12, alumniBonus: 8, disciplineBonus: 8, langBoost: { jerman_arab: 7, inggris: 6 } },
    note: 'Pesantren modern putri dengan pembinaan disiplin, kepemimpinan, dan bilingual Arab/Inggris.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_gontor_p', label: 'Beasiswa Santriawati Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 80, desc: 'Keringanan penuh SPP & asrama bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_smp_boarding_cahaya', name: 'SMP Boarding Cahaya Nusantara',
    cityId: 'bogor', cityLabel: 'Bogor', cities: ['all'], group: 'swasta', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 6, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 24000000, biaya: 16000000, minAge: 12, minIntel: 56, minRapor: 76,
    reqs: { minRapor: 76, minIntel: 56, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 11, alumniBonus: 7, disciplineBonus: 7, langBoost: { inggris: 5 } },
    note: 'SMP berasrama umum lintas agama di Bogor dengan fokus sains, kepemimpinan, dan karakter.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_cahaya_smp', label: 'Beasiswa Boarding Berprestasi', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqMedalOrRapor: 90, desc: 'Bebas SPP & asrama bagi peraih medali atau rapor ≥ 90.' }]
  },
  {
    id: 'nat_smp_darunnajah', name: 'SMP Pesantren Darunnajah Jakarta',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 2, nationalRank: 7, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 22000000, biaya: 14000000, minAge: 12, minIntel: 42, minRapor: 66,
    reqs: { minRapor: 66, minIntel: 42, religionReq: 'Islam', genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -1, freeHoursPenalty: 11, alumniBonus: 5, disciplineBonus: 6, langBoost: { jerman_arab: 5, inggris: 4 } },
    note: 'Pesantren modern di Jakarta Selatan dengan asrama wajib dan pendidikan karakter.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_darunnajah', label: 'Beasiswa Tahfidz & Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 78, desc: 'Bebas SPP & asrama untuk siswa berprestasi prasejahtera.' }]
  },
  {
    id: 'nat_smp_acg', name: 'ACG School Jakarta (Middle)',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['all'], group: 'swasta', jenis: 'internasional',
    schoolType: 'internasional', tier: 1, nationalRank: 8, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 95000000, minAge: 12, minIntel: 56, minRapor: 75,
    reqs: { minRapor: 75, minIntel: 56, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 8, disciplineBonus: 2, langBoost: { inggris: 8 } },
    note: 'SMP internasional berstandar Cambridge dengan pengantar Bahasa Inggris.',
    isNationalEntry: true,
    altTracks: []
  }
];

// ===== DATABASE NASIONAL SMA / SMK / BOARDING =====
export const NATIONAL_SCHOOLS_SMA = [
  {
    id: 'nat_sma_man_ic_serpong', name: 'MAN Insan Cendekia Serpong',
    cityId: 'serpong', cityLabel: 'Serpong', cities: ['all'], group: 'negeri', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 1, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 16500000, biaya: 0, minAge: 15, minIntel: 78, minRapor: 88,
    reqs: { minRapor: 88, minIntel: 78, religionReq: 'Islam', genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -8, freeHoursPenalty: 13, alumniBonus: 10, disciplineBonus: 7, langBoost: { inggris: 5, jerman_arab: 4 } },
    note: 'Madrasah asrama peringkat #1 nasional dengan persaingan masuk sangat ketat.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_kemenag', label: 'Beasiswa Asrama Kemenag', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 86, desc: 'Bebas biaya asrama & makan untuk siswa prasejahtera.' }, { id: 'jalur_prestasi', label: 'Beasiswa Prestasi & Olimpiade Kemenag', kind: 'beasiswa', waiveAcademic: true, freeTuition: true, coversBoarding: true, reqMedalOrRapor: 92, desc: 'Masuk lewat medali nasional atau rapor ≥ 92, bebas biaya asrama & makan.' }]
  },
  {
    id: 'nat_sma_pradita', name: 'SMA Pradita Dirgantara',
    cityId: 'solo', cityLabel: 'Boyolali / Solo', cities: ['all'], group: 'swasta', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 2, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 28000000, biaya: 18000000, minAge: 15, minIntel: 76, minRapor: 87,
    reqs: { minRapor: 87, minIntel: 76, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -8, freeHoursPenalty: 13, alumniBonus: 10, disciplineBonus: 7, langBoost: { inggris: 6 } },
    note: 'SMA boarding unggulan dirgantara di kawasan Bandara Adi Soemarmo (Boyolali / Solo).',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_pradita', label: 'Beasiswa Penuh Pradita Dirgantara', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqMedalOrRapor: 91, desc: 'Gratis SPP & asrama penuh untuk peraih nilai/medali puncak.' }]
  },
  {
    id: 'nat_sma_tarnus', name: 'SMA Taruna Nusantara',
    cityId: 'magelang', cityLabel: 'Magelang', cities: ['all'], group: 'swasta', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 3, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 30000000, biaya: 24000000, minAge: 15, minIntel: 74, minRapor: 85,
    reqs: { minRapor: 85, minIntel: 74, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 14, alumniBonus: 10, disciplineBonus: 9, langBoost: { inggris: 4 } },
    note: 'SMA semi-militer berasrama di Magelang; disiplin tertinggi & jaringan alumni nasional luas.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_tarnus', label: 'Beasiswa Penuh TNI / Yayasan', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqMedalOrRapor: 90, desc: 'Gratis SPP & asrama bagi calon taruna berprestasi.' }]
  },
  {
    id: 'nat_sma_unggul_del', name: 'SMA Unggul Del',
    cityId: 'toba', cityLabel: 'Toba', cities: ['all'], group: 'swasta', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 5, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 24000000, biaya: 18000000, minAge: 15, minIntel: 76, minRapor: 86,
    reqs: { minRapor: 86, minIntel: 76, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 13, alumniBonus: 9, disciplineBonus: 8, langBoost: { inggris: 5 } },
    note: 'SMA asrama sains dan teknologi berdisiplin ketat di tepi Danau Toba.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_del', label: 'Beasiswa Yayasan Del', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 87, desc: 'Bebas SPP & asrama untuk siswa prasejahtera berprestasi.' }]
  },
  {
    id: 'nat_sma_man_ic_pkl', name: 'MAN Insan Cendekia Pekalongan',
    cityId: 'semarang', cityLabel: 'Semarang', cities: ['all'], group: 'negeri', jenis: 'boarding',
    schoolType: 'boarding', tier: 1, nationalRank: 9, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 13500000, biaya: 0, minAge: 15, minIntel: 72, minRapor: 84,
    reqs: { minRapor: 84, minIntel: 72, religionReq: 'Islam', genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 12, alumniBonus: 8, disciplineBonus: 6, langBoost: { jerman_arab: 4, inggris: 4 } },
    note: 'Madrasah unggulan berasrama di Jawa Tengah dengan biaya terjangkau.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_kemenag_pkl', label: 'Beasiswa Asrama Kemenag', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 82, desc: 'Bebas biaya asrama bagi siswa prasejahtera.' }]
  },
  {
    id: 'nat_sma_gontor', name: 'KMI Pondok Modern Gontor (SMA Putra)',
    cityId: 'ponorogo', cityLabel: 'Ponorogo', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 1, nationalRank: 11, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 19000000, biaya: 9000000, minAge: 15, minIntel: 56, minRapor: 74,
    reqs: { minRapor: 74, minIntel: 56, religionReq: 'Islam', genderReq: 'L', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 13, alumniBonus: 8, disciplineBonus: 8, langBoost: { jerman_arab: 8, inggris: 6 } },
    note: 'Pendidikan menengah pesantren modern putra di Ponorogo.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_gontor_sma', label: 'Beasiswa Santri Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 80, desc: 'Gratis SPP & asrama bagi santri prasejahtera.' }]
  },
  {
    id: 'nat_sma_gontor_putri', name: 'KMI Pondok Modern Gontor Putri (SMA Putri)',
    cityId: 'ponorogo', cityLabel: 'Ponorogo', cities: ['all'], group: 'swasta', jenis: 'pesantren',
    schoolType: 'pesantren', tier: 1, nationalRank: 18, akreditasi: 'A',
    housingMode: 'boarding_mandatory', boardingCostYearly: 19000000, biaya: 9000000, minAge: 15, minIntel: 56, minRapor: 74,
    reqs: { minRapor: 74, minIntel: 56, religionReq: 'Islam', genderReq: 'P', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 13, alumniBonus: 8, disciplineBonus: 8, langBoost: { jerman_arab: 8, inggris: 6 } },
    note: 'Pendidikan menengah pesantren modern putri di Ponorogo.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_gontor_sma_p', label: 'Beasiswa Santriawati Prasejahtera', kind: 'beasiswa', freeTuition: true, coversBoarding: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 80, desc: 'Gratis SPP & asrama bagi santriawati prasejahtera.' }]
  },
  {
    id: 'nat_sma_sanur', name: 'SMAS Santa Ursula Jakarta',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['all'], group: 'swasta', jenis: 'swasta',
    schoolType: 'swasta', tier: 1, nationalRank: 7, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 29000000, minAge: 15, minIntel: 70, minRapor: 84,
    reqs: { minRapor: 84, minIntel: 70, religionReq: null, genderReq: 'P', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 9, alumniBonus: 9, disciplineBonus: 5, langBoost: { inggris: 4 } },
    note: 'SMA Katolik khusus putri ternama di Jakarta Pusat.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_sanur', label: 'Beasiswa Prestasi Santa Ursula', kind: 'beasiswa', freeTuition: true, reqMedalOrRapor: 90, desc: 'Bebas SPP untuk peraih medali atau rapor ≥ 90.' }]
  },
  {
    id: 'nat_sma_binus_simprug', name: 'BINUS School Simprug',
    cityId: 'jakarta', cityLabel: 'Jakarta', cities: ['all'], group: 'swasta', jenis: 'internasional',
    schoolType: 'internasional', tier: 1, nationalRank: 16, akreditasi: 'A',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 115000000, minAge: 15, minIntel: 68, minRapor: 82,
    reqs: { minRapor: 82, minIntel: 68, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 9, disciplineBonus: 3, langBoost: { inggris: 8 } },
    note: 'SMA internasional kurikulum IB di Jakarta Selatan.',
    isNationalEntry: true,
    altTracks: [{ id: 'beasiswa_binus_intl', label: 'Beasiswa Prestasi IB', kind: 'beasiswa', freeTuition: true, reqMedalOrRapor: 92, desc: 'Bebas biaya bagi peraih medali atau rapor ≥ 92.' }]
  }
];

// ===== DATABASE NASIONAL KAMPUS (pelengkap yang belum ada di UNIVERSITIES lama) =====
export const NATIONAL_UNIVERSITIES = [
  {
    id: 'nat_pt_ipb', name: 'IPB University (Institut Pertanian Bogor)',
    cityId: 'bogor', cityLabel: 'Bogor', cities: ['all'], group: 'negeri', jenis: 'negeri',
    schoolType: 'negeri', tier: 1, nationalRank: 5, akreditasi: 'A',
    housingMode: 'boarding_optional', boardingCostYearly: 9500000, biaya: 10500000, minAge: 18, minIntel: 74, minRapor: 84,
    reqs: { minRapor: 84, minIntel: 74, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 7, alumniBonus: 9, disciplineBonus: 3, langBoost: null },
    note: 'PTN pangan, sains, dan pertanian papan atas di Bogor (tersedia asrama mahasiswa).',
    isNationalEntry: true,
    altTracks: [{ id: 'kip_kuliah', label: 'Daftar KIP-Kuliah (Gratis UKT)', kind: 'beasiswa', freeTuition: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 80, desc: 'Bebas UKT bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_pt_unand', name: 'Universitas Andalas (Unand)',
    cityId: 'padang', cityLabel: 'Padang', cities: ['all'], group: 'negeri', jenis: 'negeri',
    schoolType: 'negeri', tier: 2, nationalRank: 16, akreditasi: 'A',
    housingMode: 'boarding_optional', boardingCostYearly: 7200000, biaya: 6800000, minAge: 18, minIntel: 60, minRapor: 76,
    reqs: { minRapor: 76, minIntel: 60, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -1, freeHoursPenalty: 4, alumniBonus: 5, disciplineBonus: 1, langBoost: null },
    note: 'PTN terkemuka di Padang, Sumatera Barat dengan biaya hidup bersahabat.',
    isNationalEntry: true,
    altTracks: [{ id: 'kip_kuliah', label: 'Daftar KIP-Kuliah', kind: 'beasiswa', freeTuition: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 75, desc: 'Bebas UKT bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_pt_uns', name: 'Universitas Sebelas Maret (UNS)',
    cityId: 'solo', cityLabel: 'Boyolali / Solo', cities: ['all'], group: 'negeri', jenis: 'negeri',
    schoolType: 'negeri', tier: 2, nationalRank: 11, akreditasi: 'A',
    housingMode: 'boarding_optional', boardingCostYearly: 7000000, biaya: 7200000, minAge: 18, minIntel: 66, minRapor: 79,
    reqs: { minRapor: 79, minIntel: 66, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -2, freeHoursPenalty: 4, alumniBonus: 6, disciplineBonus: 1, langBoost: null },
    note: 'PTN favorit di Solo dengan biaya tinggal sangat ramah mahasiswa.',
    isNationalEntry: true,
    altTracks: [{ id: 'kip_kuliah', label: 'Daftar KIP-Kuliah', kind: 'beasiswa', freeTuition: true, reqStrata: ['miskin', 'menengah_bawah'], reqRapor: 76, desc: 'Bebas UKT bagi keluarga prasejahtera.' }]
  },
  {
    id: 'nat_pt_unpam', name: 'Universitas Pamulang (Unpam)',
    cityId: 'serpong', cityLabel: 'Serpong', cities: ['all'], group: 'swasta', jenis: 'swasta',
    schoolType: 'swasta', tier: 3, nationalRank: null, akreditasi: 'B',
    housingMode: 'day_school', boardingCostYearly: 0, biaya: 4200000, minAge: 18, minIntel: 0, minRapor: 0,
    reqs: { minRapor: 0, minIntel: 0, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: 3, freeHoursPenalty: 0, alumniBonus: 1, disciplineBonus: 0, langBoost: null },
    note: 'PTS hemat biaya di Tangerang Selatan/Serpong untuk kuliah fleksibel.',
    isNationalEntry: true,
    altTracks: []
  }
];

// Override metadata peringkat & lokasi akurat untuk kampus/sekolah lama tanpa menduplikasi ID
export const EXISTING_INST_OVERRIDES = {
  // Kampus lama
  pt_ui: { nationalRank: 1, housingMode: 'boarding_optional', boardingCostYearly: 11000000, cityId: 'jakarta', cityLabel: 'Jakarta', tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 8, alumniBonus: 10, disciplineBonus: 2, langBoost: null } },
  pt_itb: { nationalRank: 2, housingMode: 'boarding_optional', boardingCostYearly: 10500000, cityId: 'bandung', cityLabel: 'Bandung', tradeoffs: { gradingStrictness: -8, freeHoursPenalty: 9, alumniBonus: 10, disciplineBonus: 2, langBoost: null } },
  pt_ugm: { nationalRank: 3, housingMode: 'boarding_optional', boardingCostYearly: 8500000, cityId: 'yogyakarta', cityLabel: 'Yogyakarta', tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 8, alumniBonus: 10, disciplineBonus: 2, langBoost: null } },
  pt_its: { nationalRank: 4, housingMode: 'boarding_optional', boardingCostYearly: 9000000, cityId: 'surabaya', cityLabel: 'Surabaya', tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 8, alumniBonus: 9, disciplineBonus: 2, langBoost: null } },
  kd_stan: { nationalRank: 6, housingMode: 'boarding_optional', boardingCostYearly: 0, cityId: 'serpong', cityLabel: 'Serpong', tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 10, alumniBonus: 10, disciplineBonus: 6, langBoost: null } },
  kd_stis: { nationalRank: 7, housingMode: 'boarding_optional', boardingCostYearly: 0, cityId: 'jakarta', cityLabel: 'Jakarta', tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 9, alumniBonus: 9, disciplineBonus: 5, langBoost: null } },
  kd_ipdn: { nationalRank: null, housingMode: 'boarding_mandatory', boardingCostYearly: 0, cityId: 'bandung', cityLabel: 'Bandung', tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 12, alumniBonus: 8, disciplineBonus: 8, langBoost: null } },
  kd_akmil: { nationalRank: null, housingMode: 'boarding_mandatory', boardingCostYearly: 0, cityId: 'magelang', cityLabel: 'Magelang', tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 13, alumniBonus: 9, disciplineBonus: 10, langBoost: null } },
  pt_unair: { nationalRank: 8, housingMode: 'boarding_optional', boardingCostYearly: 9200000, cityId: 'surabaya', cityLabel: 'Surabaya', tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 7, alumniBonus: 8, disciplineBonus: 2, langBoost: null } },
  pt_unpad: { nationalRank: 9, housingMode: 'boarding_optional', boardingCostYearly: 8800000, cityId: 'bandung', cityLabel: 'Bandung', tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 7, alumniBonus: 8, disciplineBonus: 2, langBoost: null } },
  pt_undip: { nationalRank: 10, housingMode: 'boarding_optional', boardingCostYearly: 8200000, cityId: 'semarang', cityLabel: 'Semarang', tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 7, alumniBonus: 8, disciplineBonus: 2, langBoost: null } },
  // Perbaikan lokasi UB -> Malang (sebelumnya hanya terpetakan ke desa_jatim)
  pt_ub: { nationalRank: 12, housingMode: 'boarding_optional', boardingCostYearly: 7800000, cityId: 'malang', cityLabel: 'Malang', cities: ['all'], tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 7, disciplineBonus: 1, langBoost: null } },
  pt_unpar: { nationalRank: 13, tier: 1, housingMode: 'boarding_optional', boardingCostYearly: 9000000, cityId: 'bandung', cityLabel: 'Bandung', tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 7, disciplineBonus: 2, langBoost: { inggris: 3 } } },
  pt_unhas: { nationalRank: 14, housingMode: 'boarding_optional', boardingCostYearly: 7500000, cityId: 'makassar', cityLabel: 'Makassar', tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 6, alumniBonus: 7, disciplineBonus: 1, langBoost: null } },
  pt_usu: { nationalRank: 15, housingMode: 'boarding_optional', boardingCostYearly: 7600000, cityId: 'medan', cityLabel: 'Medan', tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 5, alumniBonus: 6, disciplineBonus: 1, langBoost: null } },
  pt_unud: { nationalRank: 17, housingMode: 'boarding_optional', boardingCostYearly: 8000000, cityId: 'denpasar', cityLabel: 'Denpasar', tradeoffs: { gradingStrictness: -3, freeHoursPenalty: 4, alumniBonus: 6, disciplineBonus: 1, langBoost: null } },
  pt_binus: { nationalRank: 18, housingMode: 'day_school', boardingCostYearly: 0, cityId: 'jakarta', cityLabel: 'Jakarta', tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 6, alumniBonus: 8, disciplineBonus: 2, langBoost: { inggris: 4 } } },
  pt_umy: { nationalRank: 19, tier: 2, housingMode: 'boarding_optional', boardingCostYearly: 7500000, cityId: 'yogyakarta', cityLabel: 'Yogyakarta', tradeoffs: { gradingStrictness: -2, freeHoursPenalty: 4, alumniBonus: 6, disciplineBonus: 2, langBoost: { inggris: 3 } } },
  pt_telkom: { nationalRank: 20, housingMode: 'boarding_optional', boardingCostYearly: 9500000, cityId: 'bandung', cityLabel: 'Bandung', tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 6, alumniBonus: 7, disciplineBonus: 2, langBoost: { inggris: 2 } } },
  // Kedinasan lanjutan (kota nyata & mode asrama)
  kd_aal: { cityId: 'surabaya', cityLabel: 'Surabaya', housingMode: 'boarding_mandatory', boardingCostYearly: 0, tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 13, alumniBonus: 9, disciplineBonus: 10, langBoost: null } },
  kd_aau: { cityId: 'yogyakarta', cityLabel: 'Yogyakarta', housingMode: 'boarding_mandatory', boardingCostYearly: 0, tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 13, alumniBonus: 9, disciplineBonus: 10, langBoost: null } },
  kd_akpol: { cityId: 'semarang', cityLabel: 'Semarang', housingMode: 'boarding_mandatory', boardingCostYearly: 0, tradeoffs: { gradingStrictness: -4, freeHoursPenalty: 13, alumniBonus: 9, disciplineBonus: 10, langBoost: null } },
  kd_stin: { cityId: 'bogor', cityLabel: 'Bogor', housingMode: 'boarding_mandatory', boardingCostYearly: 0 },
  kd_poltekssn: { cityId: 'bogor', cityLabel: 'Bogor', housingMode: 'boarding_mandatory', boardingCostYearly: 0 },
  kd_poltekimipas: { cityId: 'serpong', cityLabel: 'Serpong', housingMode: 'boarding_mandatory', boardingCostYearly: 0 },
  kd_stmkg: { cityId: 'serpong', cityLabel: 'Serpong', housingMode: 'boarding_optional', boardingCostYearly: 0 },
  kd_ppicurug: { cityId: 'serpong', cityLabel: 'Serpong', housingMode: 'boarding_optional', boardingCostYearly: 0 },
  kd_pengayoman: { cityId: 'serpong', cityLabel: 'Serpong', housingMode: 'boarding_optional', boardingCostYearly: 0 },
  kd_stip: { cityId: 'jakarta', cityLabel: 'Jakarta', housingMode: 'boarding_mandatory', boardingCostYearly: 0 },
  // SMP unggulan (ID lama tetap dipakai agar save lama 100% kompatibel tanpa duplikat)
  smp_jkt_labschool: {
    nationalRank: 2, cityId: 'jakarta', cityLabel: 'Jakarta', tier: 1, schoolType: 'swasta',
    reqs: { minRapor: 78, minIntel: 58, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 7, alumniBonus: 8, disciplineBonus: 3, langBoost: { inggris: 3 } }
  },
  smp_bdg_5: {
    nationalRank: 3, cityId: 'bandung', cityLabel: 'Bandung', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 82, minIntel: 60, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -5, freeHoursPenalty: 5, alumniBonus: 6, disciplineBonus: 2, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 88, reqIntel: 72, desc: 'Akses terbatas luar zonasi (Rapor ≥ 88 / Medali).' }]
  },
  // SMA/SMK unggulan (ID lama tetap dipakai agar save lama 100% kompatibel tanpa duplikat)
  sma_jkt_8: {
    nationalRank: 4, cityId: 'jakarta', cityLabel: 'Jakarta', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 87, minIntel: 76, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -7, freeHoursPenalty: 9, alumniBonus: 10, disciplineBonus: 3, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 92, reqIntel: 82, desc: 'Terbatas bagi siswa luar kota/zonasi (Rapor ≥ 92 / Medali).' }]
  },
  sma_jkt_kanisius: {
    nationalRank: 6, cityId: 'jakarta', cityLabel: 'Jakarta', tier: 1, schoolType: 'swasta',
    reqs: { minRapor: 84, minIntel: 70, religionReq: null, genderReq: 'L', needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 9, alumniBonus: 9, disciplineBonus: 5, langBoost: { inggris: 4 } }
  },
  sma_bdg_penabur1: {
    nationalRank: 8, cityId: 'bandung', cityLabel: 'Bandung', tier: 1, schoolType: 'swasta',
    reqs: { minRapor: 85, minIntel: 72, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 9, alumniBonus: 8, disciplineBonus: 4, langBoost: { inggris: 4 } }
  },
  sma_bdg_3: {
    nationalRank: 10, cityId: 'bandung', cityLabel: 'Bandung', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 86, minIntel: 74, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 9, disciplineBonus: 3, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 90, reqIntel: 78, desc: 'Terbatas bagi siswa luar zonasi (Rapor ≥ 90 / Medali).' }]
  },
  sma_yg_3: {
    nationalRank: 12, cityId: 'yogyakarta', cityLabel: 'Yogyakarta', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 86, minIntel: 74, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 3, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 90, reqIntel: 78, desc: 'Terbatas bagi siswa luar zonasi (Rapor ≥ 90 / Medali).' }]
  },
  sma_jkt_labschool: {
    nationalRank: 13, cityId: 'jakarta', cityLabel: 'Jakarta', tier: 1, schoolType: 'swasta',
    reqs: { minRapor: 83, minIntel: 68, religionReq: null, genderReq: null, needTest: true, zonasiLocalOnly: false },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 3, langBoost: { inggris: 3 } }
  },
  sma_jkt_28: {
    nationalRank: 14, cityId: 'jakarta', cityLabel: 'Jakarta', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 85, minIntel: 72, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 2, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 90, reqIntel: 78, desc: 'Terbatas bagi siswa luar zonasi (Rapor ≥ 90 / Medali).' }]
  },
  sma_sby_5: {
    nationalRank: 15, cityId: 'surabaya', cityLabel: 'Surabaya', tier: 1, schoolType: 'negeri',
    reqs: { minRapor: 86, minIntel: 74, religionReq: null, genderReq: null, needTest: false, zonasiLocalOnly: true },
    tradeoffs: { gradingStrictness: -6, freeHoursPenalty: 8, alumniBonus: 8, disciplineBonus: 3, langBoost: null },
    altTracks: [{ id: 'jalur_prestasi', label: 'Jalur Prestasi / Tes Luar Zonasi', kind: 'prestasi', waiveZonasi: true, reqMedalOrRapor: 90, reqIntel: 78, desc: 'Terbatas bagi siswa luar zonasi (Rapor ≥ 90 / Medali).' }]
  },
  smk_sby_1: {
    nationalRank: 17, cityId: 'surabaya', cityLabel: 'Surabaya', tier: 2, schoolType: 'smk',
    tradeoffs: { gradingStrictness: 0, freeHoursPenalty: 4, alumniBonus: 5, disciplineBonus: 3, langBoost: null }
  }
};

function mergeAltTracksById(baseTracks, overrideTracks) {
  const base = Array.isArray(baseTracks) ? baseTracks : [];
  const over = Array.isArray(overrideTracks) ? overrideTracks : [];
  if (!over.length) return base;
  const result = [];
  const seen = new Set();
  for (const t of base) {
    const match = over.find((o) => o && t && o.id === t.id);
    if (match) {
      result.push({ ...t, ...match });
      seen.add(match.id);
    } else {
      result.push(t);
    }
  }
  for (const o of over) {
    if (o && !seen.has(o.id)) result.push(o);
  }
  return result;
}

export function mergeWithNationalSchools(baseList, level) {
  const natList = level === 'SD' ? NATIONAL_SCHOOLS_SD
    : level === 'SMP' ? NATIONAL_SCHOOLS_SMP
      : level === 'SMA' ? NATIONAL_SCHOOLS_SMA
        : NATIONAL_UNIVERSITIES;

  const seenNames = new Set();
  const merged = [];

  for (const raw of (baseList || [])) {
    const ov = EXISTING_INST_OVERRIDES[raw.id];
    const combined = ov
      ? {
        ...raw,
        ...ov,
        reqs: (raw.reqs || ov.reqs) ? { ...(raw.reqs || {}), ...(ov.reqs || {}) } : undefined,
        tradeoffs: (raw.tradeoffs || ov.tradeoffs) ? { ...(raw.tradeoffs || {}), ...(ov.tradeoffs || {}) } : undefined,
        altTracks: ov.altTracks ? mergeAltTracksById(raw.altTracks, ov.altTracks) : raw.altTracks
      }
      : raw;
    const norm = normalizeSchoolMetadata(combined, level);
    seenNames.add(norm.name.toLowerCase());
    merged.push(norm);
  }

  for (const raw of natList) {
    const norm = normalizeSchoolMetadata(raw, level);
    // Hindari duplikat nama persis jika katalog lama sudah punya sekolah serupa
    if (merged.some((x) => x.id === norm.id)) continue;
    if (seenNames.has(norm.name.toLowerCase())) continue;
    merged.push(norm);
  }

  return merged;
}

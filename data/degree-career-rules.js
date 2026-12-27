// Sumber kebenaran tunggal berbasis data untuk:
// 1. Pemetaan gelar resmi per prodi (Domestik & 17 Negara LN) + formatNamaDenganGelar (tanpa mengubah state.char.name)
// 2. Linearitas Profesi / PPDS / S2 / S3 (Domestik & LN)
// 3. Katalog Adaptasi, Penyetaraan & Lisensi Lintas Negara (+ bank kuis Mode Modern Abadi)
// 4. Syarat akademik seluruh pekerjaan (ADULT_JOBS, STATE_TRACKS, ABROAD_JOBS, FREELANCE_GIGS, BUSINESS_CATALOG)
// Zero circular imports: hanya mengimpor getCountryRule dari visa-rules-data.js.

import { getCountryRule } from './visa-rules-data.js?v=v45';

export const CLINICAL_PROF_HINT = 'Wajib lulus Profesi terlebih dahulu di Tab Sekolah → Lanjut Studi';

export const DEGREE_LEVEL_RANK = {
  'Belum Ada': 0,
  SD: 1, 'SD/MI': 1,
  SMP: 2, 'SMP/MTs': 2,
  SMA: 3, SMK: 3, 'SMA/MA': 3,
  D3: 3.5,
  D4: 4, S1: 4, Kedinasan: 4,
  Profesi: 4.5,
  S2: 5,
  S3: 6
};

export function normalizeDegreeRank(level) {
  if (!level) return 0;
  if (DEGREE_LEVEL_RANK[level] !== undefined) return DEGREE_LEVEL_RANK[level];
  const s = String(level);
  if (/\b(S3|Doktor|Ph\.?D|DPhil)\b/i.test(s)) return 6;
  if (/\b(S2|Magister|Master|M\.Kn|MBA|LL\.M)\b/i.test(s)) return 5;
  if (/\b(Profesi|PPDS|Koas|Ners|Apoteker|Psikolog)\b/i.test(s)) return 4.5;
  if (/\b(S1|D4|Kedinasan|Sarjana)\b/i.test(s)) return 4;
  if (/\b(D3|Diploma)\b/i.test(s)) return 3.5;
  if (/\b(SMA|SMK|MA|Paket C)\b/i.test(s)) return 3;
  if (/\b(SMP|MTs|Paket B)\b/i.test(s)) return 2;
  if (/\b(SD|MI)\b/i.test(s)) return 1;
  return 0;
}

export function normalizeCountryName(country) {
  if (!country) return 'Indonesia';
  const raw = String(country).trim();
  const low = raw.toLowerCase();
  if (!raw || low === 'indonesia' || low === 'id' || low === 'ri' || low === 'dalam negeri') {
    return 'Indonesia';
  }
  const rule = getCountryRule(raw);
  return rule ? rule.name : raw;
}

// ===== 1. PEMETAAN GELAR RESMI PER PRODI (DOMESTIK & 17 NEGARA LN) =====
export const S1_TITLES = {
  kedokteran: { dn: ['S.Ked.', 'Sarjana Kedokteran'], ln: ['B.Med.Sc.', 'Bachelor of Medical Science'] },
  keperawatan: { dn: ['S.Kep.', 'Sarjana Keperawatan'], ln: ['B.Sc.', 'Bachelor of Science in Nursing'] },
  farmasi: { dn: ['S.Farm.', 'Sarjana Farmasi'], ln: ['B.Sc.', 'Bachelor of Science in Pharmacy'] },
  psikologi: { dn: ['S.Psi.', 'Sarjana Psikologi'], ln: ['B.A.', 'Bachelor of Arts in Psychology'] },
  hukum: { dn: ['S.H.', 'Sarjana Hukum'], ln: ['LL.B.', 'Bachelor of Laws'] },
  akuntansi: { dn: ['S.Ak.', 'Sarjana Akuntansi'], ln: ['B.B.A.', 'Bachelor of Business Administration'] },
  ekonomi: { dn: ['S.E.', 'Sarjana Ekonomi'], ln: ['B.Sc.', 'Bachelor of Science in Economics'] },
  manajemen: { dn: ['S.M.', 'Sarjana Manajemen'], ln: ['B.B.A.', 'Bachelor of Business Administration'] },
  informatika: { dn: ['S.Kom.', 'Sarjana Komputer'], ln: ['B.Sc.', 'Bachelor of Science in Computer Science'] },
  teknik_sipil: { dn: ['S.T.', 'Sarjana Teknik'], ln: ['B.Eng.', 'Bachelor of Engineering'] },
  arsitektur: { dn: ['S.Ars.', 'Sarjana Arsitektur'], ln: ['B.Eng.', 'Bachelor of Engineering in Architecture'] },
  agribisnis: { dn: ['S.P.', 'Sarjana Pertanian'], ln: ['B.Sc.', 'Bachelor of Science in Agribusiness'] },
  pgsd: { dn: ['S.Pd.', 'Sarjana Pendidikan'], ln: ['B.A.', 'Bachelor of Arts in Education'] },
  komunikasi: { dn: ['S.I.Kom.', 'Sarjana Ilmu Komunikasi'], ln: ['B.A.', 'Bachelor of Arts in Communication'] },
  administrasi: { dn: ['S.A.P.', 'Sarjana Administrasi Publik'], ln: ['B.A.', 'Bachelor of Arts in Public Administration'] },
  sastra: { dn: ['S.Hum.', 'Sarjana Humaniora'], ln: ['B.A.', 'Bachelor of Arts in Humanities'] }
};

export const KEDINASAN_TITLES = {
  stan_akuntansi: ['S.Tr.Ak.', 'Sarjana Terapan Akuntansi'],
  stan_keuangan: ['S.Tr.M.', 'Sarjana Terapan Manajemen Keuangan'],
  ipdn_pemerintahan: ['S.Tr.IP.', 'Sarjana Terapan Ilmu Pemerintahan'],
  stis_statistika: ['S.Tr.Stat.', 'Sarjana Terapan Statistika'],
  stin_intelijen: ['S.Tr.In.', 'Sarjana Terapan Intelijen'],
  stmkg_mkg: ['S.Tr.Met.', 'Sarjana Terapan Meteorologi'],
  ssn_siber: ['S.Tr.T.', 'Sarjana Terapan Rekayasa Keamanan Siber'],
  imigrasi_hukum: ['S.Tr.Im.', 'Sarjana Terapan Imigrasi'],
  pelayaran_nautika: ['S.Tr.Pel.', 'Sarjana Terapan Pelayaran'],
  penerbangan_atc: ['S.Tr.T.', 'Sarjana Terapan Penerbangan'],
  pertahanan_darat: ['S.Tr.(Han)', 'Sarjana Terapan Pertahanan Darat'],
  pertahanan_laut: ['S.Tr.(Han)', 'Sarjana Terapan Pertahanan Laut'],
  pertahanan_udara: ['S.Tr.(Han)', 'Sarjana Terapan Pertahanan Udara'],
  ilmu_kepolisian: ['S.Tr.K.', 'Sarjana Terapan Kepolisian']
};

export const PROFESI_TITLES = {
  prof_dokter: { dn: ['dr.', 'Dokter', 'prefix'], ln: ['M.D.', 'Doctor of Medicine', 'suffix'] },
  prof_dokter_ln: { dn: ['dr.', 'Dokter', 'prefix'], ln: ['M.D.', 'Doctor of Medicine', 'suffix'] },
  prof_ppds: { dn: ['Sp.', 'Dokter Spesialis', 'suffix'], ln: ['Sp.', 'Medical Specialist', 'suffix'] },
  prof_apoteker: { dn: ['apt.', 'Apoteker', 'prefix'], ln: ['Pharm.D.', 'Doctor of Pharmacy', 'suffix'] },
  prof_ners: { dn: ['Ns.', 'Ners', 'prefix'], ln: ['R.N.', 'Registered Nurse', 'suffix'] },
  prof_ppak: { dn: ['Ak.', 'Akuntan', 'suffix'], ln: ['CPA', 'Certified Public Accountant', 'suffix'] },
  prof_ppg: { dn: ['Gr.', 'Guru Profesional', 'suffix'], ln: ['PGCE', 'Postgraduate Certificate in Education', 'suffix'] },
  prof_psikolog: { dn: ['Psikolog', 'Psikolog Klinis', 'suffix'], ln: ['Psy.D.', 'Doctor of Psychology', 'suffix'] }
};

export const S2_TITLES = {
  manajemen: { dn: ['M.M.', 'Magister Manajemen'], ln: ['MBA', 'Master of Business Administration'] },
  kenotariatan: { dn: ['M.Kn.', 'Magister Kenotariatan'], ln: ['M.Kn.', 'Magister Kenotariatan'] },
  hukum: { dn: ['M.H.', 'Magister Hukum'], ln: ['LL.M.', 'Master of Laws'] },
  informatika: { dn: ['M.Kom.', 'Magister Komputer'], ln: ['M.Sc.', 'Master of Science in Computer Science'] },
  ekonomi: { dn: ['M.E.', 'Magister Ekonomi'], ln: ['M.Sc.', 'Master of Science in Economics'] },
  akuntansi: { dn: ['M.E.', 'Magister Ekonomi & Akuntansi'], ln: ['M.Sc.', 'Master of Science in Accounting'] },
  teknik_sipil: { dn: ['M.T.', 'Magister Teknik'], ln: ['M.Eng.', 'Master of Engineering'] },
  arsitektur: { dn: ['M.Ars.', 'Magister Arsitektur'], ln: ['M.Eng.', 'Master of Engineering in Architecture'] },
  administrasi: { dn: ['M.A.P.', 'Magister Administrasi Publik'], ln: ['M.P.P.', 'Master of Public Policy'] },
  komunikasi: { dn: ['M.I.Kom.', 'Magister Ilmu Komunikasi'], ln: ['M.A.', 'Master of Arts in Communication'] },
  agribisnis: { dn: ['M.P.', 'Magister Pertanian'], ln: ['M.Sc.', 'Master of Science in Agribusiness'] },
  kedokteran: { dn: ['M.Biomed.', 'Magister Ilmu Biomedis'], ln: ['M.Sc.', 'Master of Science in Biomedical Science'] },
  farmasi: { dn: ['M.Biomed.', 'Magister Ilmu Biomedis / Farmasi'], ln: ['M.Sc.', 'Master of Science in Pharmacology'] },
  keperawatan: { dn: ['M.Biomed.', 'Magister Ilmu Kesehatan'], ln: ['M.Sc.', 'Master of Science in Health'] },
  pgsd: { dn: ['M.Pd.', 'Magister Pendidikan'], ln: ['M.A.', 'Master of Arts in Education'] },
  psikologi: { dn: ['M.Psi.', 'Magister Psikologi'], ln: ['M.A.', 'Master of Arts in Psychology'] },
  sastra: { dn: ['M.Hum.', 'Magister Humaniora'], ln: ['M.A.', 'Master of Arts in Humanities'] }
};

export const S3_TITLES = {
  dn: { titleCode: 'Dr.', titleFullName: 'Doktor', titlePosition: 'prefix' },
  ln: { titleCode: 'Ph.D.', titleFullName: 'Doctor of Philosophy', titlePosition: 'suffix' }
};

export function getDegreeTitleSpec({ level, majorId = null, programId = null, isAbroad = false } = {}) {
  const lv = String(level || '');
  if (['SD', 'SD/MI', 'SMP', 'SMP/MTs', 'SMA', 'SMA/MA', 'SMK'].includes(lv)) {
    return { titleCode: null, titleFullName: null, titlePosition: null };
  }
  if (lv === 'D3') {
    return isAbroad
      ? { titleCode: 'Dip.', titleFullName: 'Diploma', titlePosition: 'suffix' }
      : { titleCode: 'A.Md.', titleFullName: 'Ahli Madya', titlePosition: 'suffix' };
  }
  if (lv === 'Kedinasan') {
    const row = KEDINASAN_TITLES[majorId];
    if (row) return { titleCode: row[0], titleFullName: row[1], titlePosition: 'suffix' };
    return { titleCode: 'S.Tr.', titleFullName: 'Sarjana Terapan', titlePosition: 'suffix' };
  }
  if (lv === 'Profesi') {
    const pRow = PROFESI_TITLES[programId]
      || (majorId === 'kedokteran' ? PROFESI_TITLES.prof_dokter
        : majorId === 'farmasi' ? PROFESI_TITLES.prof_apoteker
          : majorId === 'keperawatan' ? PROFESI_TITLES.prof_ners
            : majorId === 'akuntansi' ? PROFESI_TITLES.prof_ppak
              : majorId === 'psikologi' ? PROFESI_TITLES.prof_psikolog
                : majorId === 'pgsd' ? PROFESI_TITLES.prof_ppg
                  : null);
    if (pRow) {
      const tuple = isAbroad ? pRow.ln : pRow.dn;
      return { titleCode: tuple[0], titleFullName: tuple[1], titlePosition: tuple[2] };
    }
    return { titleCode: null, titleFullName: 'Lulusan Profesi', titlePosition: null };
  }
  if (lv === 'S2') {
    const isMkn = programId === 's2_mkn_dn' || majorId === 'kenotariatan';
    const key = isMkn ? 'kenotariatan' : (majorId || 'manajemen');
    const row = S2_TITLES[key] || S2_TITLES.manajemen;
    const tuple = isAbroad ? row.ln : row.dn;
    return { titleCode: tuple[0], titleFullName: tuple[1], titlePosition: 'suffix' };
  }
  if (lv === 'S3') {
    return isAbroad ? { ...S3_TITLES.ln } : { ...S3_TITLES.dn };
  }
  // S1 / D4 default
  if (KEDINASAN_TITLES[majorId] && !isAbroad) {
    const row = KEDINASAN_TITLES[majorId];
    return { titleCode: row[0], titleFullName: row[1], titlePosition: 'suffix' };
  }
  const s1Row = S1_TITLES[majorId];
  if (s1Row) {
    const tuple = isAbroad ? s1Row.ln : s1Row.dn;
    return { titleCode: tuple[0], titleFullName: tuple[1], titlePosition: 'suffix' };
  }
  return isAbroad
    ? { titleCode: 'B.A.', titleFullName: 'Bachelor Degree', titlePosition: 'suffix' }
    : { titleCode: 'S.Si.', titleFullName: 'Sarjana', titlePosition: 'suffix' };
}

export const MAJOR_RUMPUN_MAP = {
  kedokteran: 'medis',
  farmasi: 'medis',
  keperawatan: 'medis',
  informatika: 'teknik',
  teknik_sipil: 'teknik',
  arsitektur: 'teknik',
  stis_statistika: 'teknik',
  stmkg_mkg: 'teknik',
  ssn_siber: 'teknik',
  pelayaran_nautika: 'teknik',
  penerbangan_atc: 'teknik',
  pertahanan_laut: 'teknik',
  pertahanan_udara: 'teknik',
  akuntansi: 'ekonomi',
  manajemen: 'ekonomi',
  ekonomi: 'ekonomi',
  agribisnis: 'ekonomi',
  stan_akuntansi: 'ekonomi',
  stan_keuangan: 'ekonomi',
  hukum: 'hukum',
  administrasi: 'hukum',
  ipdn_pemerintahan: 'hukum',
  stin_intelijen: 'hukum',
  imigrasi_hukum: 'hukum',
  pertahanan_darat: 'hukum',
  ilmu_kepolisian: 'hukum',
  psikologi: 'pendidikan',
  pgsd: 'pendidikan',
  komunikasi: 'seni',
  sastra: 'seni'
};

export function getMajorRumpun(majorId) {
  return MAJOR_RUMPUN_MAP[majorId] || null;
}

export const TEACHER_ELIGIBLE_MAJORS = [
  'pgsd', 'sastra', 'ekonomi', 'akuntansi', 'manajemen', 'informatika',
  'komunikasi', 'psikologi', 'agribisnis', 'teknik_sipil', 'arsitektur',
  'hukum', 'kedokteran', 'farmasi', 'keperawatan', 'stis_statistika'
];

export const MED_PROF_DEGREES = new Set(['dr.', 'M.D.']);
export const MED_BACHELOR_TITLES = new Set(['S.Ked.', 'B.Med.Sc.']);
const PREFIX_ORDER = ['Prof.', 'Dr.', 'dr.', 'apt.', 'Ns.'];

export function getEffectiveDegreeHistory(state) {
  const edu = state?.edu || {};
  if (Array.isArray(edu.degreeHistory) && edu.degreeHistory.length > 0) {
    return edu.degreeHistory;
  }
  const highest = edu.ijazahTertinggi;
  if (!highest || highest === 'Belum Ada') return [];
  const rank = normalizeDegreeRank(highest);
  const isAbroad = edu.region === 'ABROAD' || Boolean(edu.institusi?.isAbroad);
  const country = normalizeCountryName(edu.country || (isAbroad ? state?.char?.country : 'Indonesia'));
  const lvl = rank >= 6 ? 'S3'
    : rank >= 5 ? 'S2'
      : String(highest).includes('Profesi') ? 'Profesi'
        : rank >= 4 ? (String(highest).includes('Kedinasan') ? 'Kedinasan' : 'S1')
          : rank >= 3.5 ? 'D3'
            : String(highest).includes('SMK') ? 'SMK'
              : rank >= 3 ? 'SMA'
                : rank >= 2 ? 'SMP' : 'SD';
  const spec = getDegreeTitleSpec({ level: lvl, majorId: edu.majorId || null, isAbroad });
  const synthesized = [{
    id: 'legacy_init',
    serialNo: 'IJ-LEGACY',
    level: lvl,
    majorId: edu.majorId || null,
    majorLabel: edu.peminatanAtauJurusan || edu.majorId || lvl,
    programId: null,
    titleCode: rank >= 4 && !edu.majorId ? null : spec.titleCode,
    titleFullName: rank >= 4 && !edu.majorId ? lvl : spec.titleFullName,
    titlePosition: rank >= 4 && !edu.majorId ? null : spec.titlePosition,
    campusId: edu.institusi?.id || null,
    campusName: edu.institusi?.name || (isAbroad ? 'Universitas Luar Negeri' : 'Institusi Pendidikan'),
    country,
    isAbroad,
    gpaOrAvg: edu.ipk || edu.nilaiRapor || null,
    predicate: 'Lulus',
    graduatedAge: Math.max(0, Math.round(state?.char?.age || 0)),
    isLegacyUnspecified: rank >= 4 && !edu.majorId
  }];
  // Bila save lama punya ijazahList ['S1', 'S2'] tanpa degreeHistory, pastikan S1/S2 tetap terbaca
  const list = Array.isArray(edu.ijazahList) ? edu.ijazahList : [];
  const hasExplicitS2 = list.some((x) => normalizeDegreeRank(x) === 5 && !String(x).includes('Profesi'));
  const hasExplicitS1 = list.some((x) => normalizeDegreeRank(x) === 4);
  if (lvl === 'S3' && hasExplicitS2) {
    synthesized.unshift({ ...synthesized[0], id: 'legacy_s2', level: 'S2', titleCode: null, titlePosition: null, isLegacyUnspecified: true });
  }
  if ((lvl === 'S2' || lvl === 'S3' || lvl === 'Profesi') && hasExplicitS1) {
    synthesized.unshift({ ...synthesized[0], id: 'legacy_s1', level: 'S1', titleCode: null, titlePosition: null, isLegacyUnspecified: true });
  }
  return synthesized;
}

/** Format nama lengkap + gelar resmi HANYA untuk tampilan Ijazah & Arsip (tidak pernah mengubah state.char.name). */
export function formatNameWithTitles(state, upToRecord = null, { includeCurrentProf = false } = {}) {
  const baseName = String(state?.char?.name || 'Warga').trim();
  const baseHist = getEffectiveDegreeHistory(state);
  let records = [...baseHist];
  if (upToRecord) {
    const idx = records.findIndex((r) => r && ((upToRecord.id && r.id === upToRecord.id) || r === upToRecord));
    if (idx >= 0) {
      records = records.slice(0, idx + 1);
    } else {
      records = [...records, upToRecord];
    }
  }

  // Lock-in #3: dr. ATAU M.D. menyembunyikan S.Ked. MAUPUN B.Med.Sc. (lintas negara!)
  const hasDoctorProf = records.some((r) => r && MED_PROF_DEGREES.has(r.titleCode));
  const prefixes = [];
  const suffixes = [];

  if (includeCurrentProf && /guru besar|profesor/i.test(String(state?.career?.title || ''))) {
    prefixes.push('Prof.');
  }

  for (const r of records) {
    if (!r || !r.titleCode) continue;
    if (hasDoctorProf && MED_BACHELOR_TITLES.has(r.titleCode)) continue;
    if (r.titlePosition === 'prefix') {
      if (!prefixes.includes(r.titleCode)) prefixes.push(r.titleCode);
    } else if (r.titlePosition === 'suffix') {
      if (!suffixes.includes(r.titleCode)) suffixes.push(r.titleCode);
    }
  }

  // Urutan resmi prefix: Prof. -> Dr. -> dr. -> apt. -> Ns.
  prefixes.sort((a, b) => {
    const ia = PREFIX_ORDER.indexOf(a);
    const ib = PREFIX_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const prefixStr = prefixes.length ? `${prefixes.join(' ')} ` : '';
  const suffixStr = suffixes.length ? `, ${suffixes.join(', ')}` : '';
  return `${prefixStr}${baseName}${suffixStr}`;
}

export function hasDegreeLevel(state, level) {
  if (!level) return true;
  const target = String(level);
  const hist = getEffectiveDegreeHistory(state);
  if (target === 'Profesi') {
    return hist.some((h) => h.level === 'Profesi' || String(h.programId || '').startsWith('prof_'))
      || (state?.edu?.ijazahList || []).some((x) => String(x).includes('Profesi'));
  }
  const needRank = normalizeDegreeRank(target);
  if (hist.some((h) => normalizeDegreeRank(h.level) >= needRank)) return true;
  if (normalizeDegreeRank(state?.edu?.ijazahTertinggi) >= needRank) return true;
  return (state?.edu?.ijazahList || []).some((x) => normalizeDegreeRank(x) >= needRank);
}

export function hasMajorInHistory(state, allowedMajorIds = [], { allowLegacyUnspecified = false, minRank = 3.5 } = {}) {
  const allow = Array.isArray(allowedMajorIds) ? allowedMajorIds : [allowedMajorIds];
  if (!allow.length) return true;
  const hist = getEffectiveDegreeHistory(state).filter((h) => normalizeDegreeRank(h.level) >= minRank);
  if (hist.some((h) => h.majorId && allow.includes(h.majorId))) return true;
  if (allowLegacyUnspecified && hist.some((h) => h.isLegacyUnspecified)) return true;
  return false;
}

export function getAdaptationsList(state) {
  return Array.isArray(state?.edu?.adaptations) ? state.edu.adaptations : [];
}

export function hasAdaptation(state, adaptId) {
  return getAdaptationsList(state).includes(adaptId);
}

function getAbroadDegreeEntries(state, { minRank = 4, majorIds = null } = {}) {
  return getEffectiveDegreeHistory(state).filter((h) => {
    if (normalizeDegreeRank(h.level) < minRank) return false;
    if (majorIds && majorIds.length && h.majorId && !majorIds.includes(h.majorId)) return false;
    return h.isAbroad || normalizeCountryName(h.country) !== 'Indonesia';
  });
}

// ===== 2. VALIDASI KREDENSIAL PROFESI & NEGARA ASAL GELAR (LOCK-IN #4 & #5) =====
const PROF_SPEC = {
  dokter: {
    label: 'Profesi Dokter (dr. / M.D.)',
    match: (h) => h.level === 'Profesi' && (h.programId === 'prof_dokter' || h.programId === 'prof_dokter_ln' || h.majorId === 'kedokteran' || MED_PROF_DEGREES.has(h.titleCode)),
    bachelorMajors: ['kedokteran'],
    riAdapt: 'adaptasi_dokter_ri',
    lnAdapt: 'lisensi_medis_ln'
  },
  ppds: {
    label: 'PPDS / Spesialis Kedokteran (Sp.)',
    match: (h) => h.programId === 'prof_ppds' || h.titleCode === 'Sp.',
    bachelorMajors: ['kedokteran'],
    riAdapt: 'adaptasi_dokter_ri',
    lnAdapt: 'lisensi_medis_ln'
  },
  ners: {
    label: 'Profesi Ners (Ns.) / Keperawatan',
    match: (h) => (h.level === 'Profesi' && (h.programId === 'prof_ners' || h.majorId === 'keperawatan' || ['Ns.', 'R.N.'].includes(h.titleCode)))
      || (normalizeDegreeRank(h.level) >= 4 && h.majorId === 'keperawatan'),
    strictProfOnly: (h) => h.level === 'Profesi' && (h.programId === 'prof_ners' || h.majorId === 'keperawatan' || ['Ns.', 'R.N.'].includes(h.titleCode)),
    bachelorMajors: ['keperawatan'],
    riAdapt: 'adaptasi_ners_ri',
    lnAdapt: 'lisensi_medis_ln'
  },
  apoteker: {
    label: 'Profesi Apoteker (apt.)',
    match: (h) => h.level === 'Profesi' && (h.programId === 'prof_apoteker' || h.majorId === 'farmasi' || ['apt.', 'Pharm.D.'].includes(h.titleCode)),
    bachelorMajors: ['farmasi'],
    riAdapt: 'adaptasi_apoteker_ri',
    lnAdapt: 'lisensi_medis_ln'
  },
  psikolog: {
    label: 'Profesi Psikolog',
    match: (h) => h.level === 'Profesi' && (h.programId === 'prof_psikolog' || h.majorId === 'psikologi' || ['Psikolog', 'Psy.D.'].includes(h.titleCode)),
    bachelorMajors: ['psikologi'],
    riAdapt: 'adaptasi_psikolog_ri',
    lnAdapt: 'lisensi_medis_ln'
  },
  ppak: {
    label: 'Profesi Akuntan (PPAk / Ak.)',
    match: (h) => h.level === 'Profesi' && (h.programId === 'prof_ppak' || ['Ak.', 'CPA'].includes(h.titleCode)),
    bachelorMajors: ['akuntansi', 'stan_akuntansi'],
    riAdapt: null,
    lnAdapt: null
  },
  ppg: {
    label: 'Profesi Guru (PPG / Gr.)',
    match: (h) => h.level === 'Profesi' && (h.programId === 'prof_ppg' || ['Gr.', 'PGCE'].includes(h.titleCode)),
    bachelorMajors: ['pgsd'],
    riAdapt: null,
    lnAdapt: null
  },
  hukum: {
    label: 'Sarjana / Magister Hukum (S.H. / LL.B.)',
    match: (h) => normalizeDegreeRank(h.level) >= 4 && h.majorId === 'hukum',
    bachelorMajors: ['hukum'],
    riAdapt: 'adaptasi_hukum_ri',
    lnAdapt: 'lisensi_hukum_ln'
  },
  notaris: {
    label: 'Magister Kenotariatan (M.Kn. RI)',
    match: (h) => (h.programId === 's2_mkn_dn' || h.titleCode === 'M.Kn.') && normalizeCountryName(h.country) === 'Indonesia',
    bachelorMajors: ['hukum'],
    riAdapt: null,
    lnAdapt: null,
    domesticOnly: true
  }
};

export function hasProfessionCredential(state, profId, { targetCountry = null, requireStrictProf = false } = {}) {
  const spec = PROF_SPEC[profId];
  if (!spec) return { ok: false, hasDegree: false, needsAdaptation: null, reason: `Kredensial ${profId} tidak dikenal.` };

  const hist = getEffectiveDegreeHistory(state);
  const matcher = (requireStrictProf && spec.strictProfOnly) ? spec.strictProfOnly : spec.match;
  const matching = hist.filter(matcher);

  // Backward-compat: legacy save dengan cert 'ppds' atau 'ppg'
  if (!matching.length) {
    if (profId === 'ppds' && state?.career?.certifications?.includes('ppds')) {
      return { ok: true, hasDegree: true, needsAdaptation: null, matchedCountry: 'Indonesia', viaLegacyCert: true };
    }
    if (profId === 'ppg' && state?.career?.certifications?.includes('ppg')) {
      return { ok: true, hasDegree: true, needsAdaptation: null, matchedCountry: 'Indonesia', viaLegacyCert: true };
    }
    const hasBachelorOnly = spec.bachelorMajors && hasMajorInHistory(state, spec.bachelorMajors, { minRank: 4 });
    const isClinical = ['dokter', 'ppds', 'ners', 'apoteker', 'psikolog'].includes(profId);
    if (hasBachelorOnly && isClinical) {
      return { ok: false, hasDegree: false, needsAdaptation: null, reason: CLINICAL_PROF_HINT };
    }
    return { ok: false, hasDegree: false, needsAdaptation: null, reason: `Wajib memiliki ${spec.label}.` };
  }

  const target = normalizeCountryName(targetCountry || state?.char?.country || 'Indonesia');
  if (spec.domesticOnly) {
    if (target !== 'Indonesia') {
      return { ok: false, hasDegree: true, needsAdaptation: null, reason: `${spec.label} hanya berlaku di Indonesia.` };
    }
    return { ok: true, hasDegree: true, needsAdaptation: null, matchedCountry: 'Indonesia' };
  }

  // Lock-in #4: bila lulus di negara yang SAMA dengan targetCountry, langsung valid tanpa lisensi/adaptasi!
  const sameCountryHit = matching.find((d) => normalizeCountryName(d.country) === target);
  if (sameCountryHit) {
    return { ok: true, hasDegree: true, needsAdaptation: null, matchedCountry: target };
  }

  const needAdaptId = target === 'Indonesia' ? spec.riAdapt : spec.lnAdapt;
  if (!needAdaptId) {
    return { ok: true, hasDegree: true, needsAdaptation: null, matchedCountry: normalizeCountryName(matching[0].country) };
  }
  if (hasAdaptation(state, needAdaptId)) {
    return { ok: true, hasDegree: true, needsAdaptation: null, adaptedWith: needAdaptId, matchedCountry: target };
  }
  const adaptMeta = ADAPTATION_CATALOG.find((a) => a.id === needAdaptId);
  return {
    ok: false,
    hasDegree: true,
    needsAdaptation: needAdaptId,
    originCountry: normalizeCountryName(matching[0].country),
    targetCountry: target,
    reason: `Gelar dari ${normalizeCountryName(matching[0].country)} — wajib selesaikan ${adaptMeta?.name || needAdaptId} sebelum praktik di ${target}.`
  };
}

// ===== 3. KATALOG & BANK KUIS ADAPTASI / PENYETARAAN / LISENSI LINTAS NEGARA =====
export const ADAPTATION_CATALOG = [
  {
    id: 'penyetaraan_ijazah_ri',
    name: 'Penyetaraan Ijazah LN (Kemdikbud)',
    direction: 'ln_to_ri',
    cost: 500_000,
    needsQuiz: false,
    passMin: 0,
    maxAttemptsPerAge: 2,
    desc: 'Pengesahan administratif ijazah luar negeri agar diakui untuk CPNS, PPPK, ASN, & Dosen PTN di Indonesia.'
  },
  {
    id: 'adaptasi_dokter_ri',
    name: 'Program Adaptasi Dokter RI (KKI/Kemenkes)',
    direction: 'ln_to_ri',
    cost: 18_000_000,
    needsQuiz: true,
    quizBank: 'medis',
    quizCount: 5,
    passMin: 3,
    maxAttemptsPerAge: 2,
    desc: 'Uji adaptasi klinis dokter lulusan luar negeri untuk memperoleh hak praktik & melamar RS/CPNS Kesehatan di Indonesia.'
  },
  {
    id: 'adaptasi_ners_ri',
    name: 'Uji Adaptasi Keperawatan / Ners RI',
    direction: 'ln_to_ri',
    cost: 6_000_000,
    needsQuiz: true,
    quizBank: 'medis',
    quizCount: 3,
    passMin: 2,
    maxAttemptsPerAge: 2,
    desc: 'Penyetaraan kompetensi keperawatan lulusan luar negeri agar dapat praktik di rumah sakit Indonesia.'
  },
  {
    id: 'adaptasi_apoteker_ri',
    name: 'Uji Adaptasi Apoteker RI',
    direction: 'ln_to_ri',
    cost: 7_000_000,
    needsQuiz: true,
    quizBank: 'medis',
    quizCount: 3,
    passMin: 2,
    maxAttemptsPerAge: 2,
    desc: 'Penyetaraan izin profesi apoteker lulusan luar negeri di Indonesia.'
  },
  {
    id: 'adaptasi_psikolog_ri',
    name: 'Uji Adaptasi Psikolog Klinis RI',
    direction: 'ln_to_ri',
    cost: 7_000_000,
    needsQuiz: true,
    quizBank: 'medis',
    quizCount: 3,
    passMin: 2,
    maxAttemptsPerAge: 2,
    desc: 'Penyetaraan izin praktik psikolog lulusan luar negeri di Indonesia.'
  },
  {
    id: 'adaptasi_hukum_ri',
    name: 'Uji Penyetaraan Hukum Indonesia',
    direction: 'ln_to_ri',
    cost: 8_000_000,
    needsQuiz: true,
    quizBank: 'hukum',
    quizCount: 3,
    passMin: 2,
    maxAttemptsPerAge: 2,
    desc: 'Penyetaraan lulusan hukum luar negeri (LL.B./LL.M.) agar memenuhi syarat PKPA, M.Kn., Advokat, dan CPNS Hukum RI.'
  },
  {
    id: 'lisensi_medis_ln',
    name: 'Ujian Lisensi Medis Luar Negeri',
    direction: 'to_ln',
    cost: 22_000_000,
    needsQuiz: true,
    quizBank: 'medis',
    quizCount: 5,
    passMin: 3,
    minLang: 75,
    minIntel: 75,
    maxAttemptsPerAge: 2,
    desc: 'Ujian lisensi resmi negara tujuan (syarat bahasa ≥ 75 & kecerdasan ≥ 75) untuk praktik dokter/perawat RS di luar negeri.'
  },
  {
    id: 'lisensi_hukum_ln',
    name: 'Ujian Lisensi Hukum / Bar Luar Negeri',
    direction: 'to_ln',
    cost: 20_000_000,
    needsQuiz: true,
    quizBank: 'hukum',
    quizCount: 3,
    passMin: 2,
    minLang: 75,
    minIntel: 75,
    maxAttemptsPerAge: 2,
    desc: 'Ujian Bar/advokat negara tujuan (syarat bahasa ≥ 75 & kecerdasan ≥ 75) untuk praktik pengacara internasional.'
  }
];

export const ADAPTATION_QUIZ_BANK = {
  medis: [
    { q: 'Pasien datang dengan nyeri dada menjalar ke lengan kiri dan sesak napas. Prioritas triase adalah...', opts: ['Zona merah / gawat darurat segera', 'Menunggu antrean rawat jalan', 'Disuruh pulang istirahat', 'Hanya diberi vitamin'], a: 0 },
    { q: 'Tujuan utama Informed Consent sebelum tindakan medis invasif adalah...', opts: ['Menjelaskan risiko & manfaat agar pasien setuju secara sadar', 'Menghindari pencatatan rekam medis', 'Mempercepat tagihan rumah sakit', 'Menggantikan pemeriksaan fisik'], a: 0 },
    { q: 'Langkah dasar paling efektif mencegah infeksi nosokomial di rumah sakit adalah...', opts: ['Kepatuhan cuci tangan 6 langkah & sterilitas alat', 'Mengurangi ventilasi ruangan', 'Mengganti resep antibiotik tiap hari', 'Mematikan lampu ruang rawat'], a: 0 },
    { q: 'Prinsip utama pemberian antibiotik rasional adalah...', opts: ['Tepat indikasi, dosis, dan lama terapi', 'Diberikan untuk semua batuk virus', 'Dihentikan segera saat gejala berkurang', 'Selalu memakai spektrum terluas'], a: 0 },
    { q: 'Saat menemukan pasien henti napas dan henti jantung, langkah pertama BLS adalah...', opts: ['Cek keamanan, respons, aktifkan darurat & mulai RJP', 'Memberi minum air hangat', 'Menunggu 30 menit dulu', 'Langsung mencatat biodata'], a: 0 }
  ],
  hukum: [
    { q: 'Dalam sistem hukum Indonesia, sumber hukum tertinggi adalah...', opts: ['UUD Negara Republik Indonesia', 'Peraturan Menteri', 'Surat Edaran', 'Kontrak Swasta'], a: 0 },
    { q: 'Syarat sah perjanjian menurut KUHPerdata mencakup sepakat, cakap, hal tertentu, dan...', opts: ['Sebab yang halal', 'Harus diketahui tetangga', 'Wajib diumumkan di koran', 'Nilai minimal besar'], a: 0 },
    { q: 'Asas legalitas dalam hukum pidana bermakna...', opts: ['Tidak ada pidana tanpa aturan undang-undang sebelumnya', 'Hakim bebas membuat tindak pidana baru', 'Semua sengketa diselesaikan lisan', 'Sanksi berlaku surut tanpa batas'], a: 0 },
    { q: 'Peran utama penyetaraan hukum lintas yurisdiksi bagi lulusan asing adalah...', opts: ['Memastikan penguasaan hukum positif & kode etik setempat', 'Menghapus kewajiban uji advokat', 'Mengubah putusan pengadilan', 'Mengganti akta kelahiran'], a: 0 }
  ]
};

// ===== 4. ATURAN LINEARITAS PROFESI, S2 & S3 (BERLAKU SAMA UNTUK DOMESTIK & 17 NEGARA LN) =====
export const GRAD_LINEARITY_RULES = {
  // Profesi (semua STRICT — tidak boleh lintas jurusan)
  prof_dokter: { linearity: 'strict', requiredMajors: ['kedokteran'], label: 'Wajib S1 Kedokteran' },
  prof_dokter_ln: { linearity: 'strict', requiredMajors: ['kedokteran'], label: 'Wajib S1 Kedokteran' },
  prof_ppds: { linearity: 'strict', requiresProfId: 'dokter', label: 'Wajib lulus Profesi Dokter' },
  prof_ners: { linearity: 'strict', requiredMajors: ['keperawatan'], label: 'Wajib S1 Keperawatan' },
  prof_apoteker: { linearity: 'strict', requiredMajors: ['farmasi'], label: 'Wajib S1 Farmasi' },
  prof_psikolog: { linearity: 'strict', requiredMajors: ['psikologi'], label: 'Wajib S1 Psikologi' },
  prof_ppak: { linearity: 'strict', requiredMajors: ['akuntansi', 'stan_akuntansi'], label: 'Wajib S1 Akuntansi' },
  prof_ppg: { linearity: 'strict', requiredMajors: TEACHER_ELIGIBLE_MAJORS, label: 'Wajib S1 Pendidikan / Rumpun Mapel' },

  // S2 Kenotariatan (STRICT domestik RI + adaptasi_hukum_ri jika S1 Hukum dari LN)
  s2_mkn_dn: { linearity: 'strict', requiredMajors: ['hukum'], requiresRiLegalValid: true, label: 'Wajib S1 Hukum RI (atau adaptasi hukum RI)' },

  // S2 OPEN (semua jurusan S1 boleh tanpa penalti)
  s2_ui_dn: { linearity: 'open' },
  s2_ut_malam: { linearity: 'open' },
  s2_komunikasi_dn: { linearity: 'open' },
  s2_ln_mba: { linearity: 'open' },
  s2_ln_uoft: { linearity: 'open' },
  s2_ln_auckland: { linearity: 'open' },

  // S2 SEMI-LINEAR (lintas jurusan boleh dengan Matrikulasi: -12% peluang masuk & +6 stres Tahun 1)
  s2_itb_ugm_dn: { linearity: 'semi_linear', linearMajors: ['informatika', 'teknik_sipil', 'arsitektur', 'stis_statistika', 'ssn_siber', 'stmkg_mkg'] },
  s2_ln_nus: { linearity: 'semi_linear', linearMajors: ['informatika', 'teknik_sipil', 'arsitektur', 'stis_statistika', 'ssn_siber', 'stmkg_mkg'] },
  s2_ln_utokyo: { linearity: 'semi_linear', linearMajors: ['informatika', 'teknik_sipil', 'arsitektur', 'stis_statistika', 'ssn_siber', 'stmkg_mkg'] },
  s2_ln_tum: { linearity: 'semi_linear', linearMajors: ['informatika', 'teknik_sipil', 'arsitektur', 'stis_statistika', 'ssn_siber', 'stmkg_mkg'] },
  s2_ekonomi_dn: { linearity: 'semi_linear', linearMajors: ['ekonomi', 'akuntansi', 'manajemen', 'agribisnis', 'stan_akuntansi', 'stan_keuangan', 'stis_statistika'] },
  s2_ln_oxford: { linearity: 'semi_linear', linearMajors: ['ekonomi', 'akuntansi', 'manajemen', 'agribisnis', 'stan_akuntansi', 'stan_keuangan', 'stis_statistika'] },
  s2_hukum_dn: { linearity: 'semi_linear', linearMajors: ['hukum', 'administrasi', 'ipdn_pemerintahan', 'imigrasi_hukum', 'ilmu_kepolisian'] },
  s2_ln_llm: { linearity: 'semi_linear', linearMajors: ['hukum', 'administrasi', 'ipdn_pemerintahan', 'imigrasi_hukum', 'ilmu_kepolisian'] },
  s2_agribisnis_dn: { linearity: 'semi_linear', linearMajors: ['agribisnis', 'ekonomi', 'manajemen', 'farmasi', 'teknik_sipil'] },

  // S2 STRICT (WAJIB S1 serumpun)
  s2_teknik_dn: { linearity: 'strict', requiredRumpun: ['teknik'], requiredMajors: ['teknik_sipil', 'arsitektur'], label: 'Wajib S1 Teknik / Arsitektur' },
  s2_ln_eng: { linearity: 'strict', requiredRumpun: ['teknik'], requiredMajors: ['teknik_sipil', 'arsitektur'], label: 'Wajib S1 Teknik / Arsitektur' },
  s2_biomedis_dn: { linearity: 'strict', requiredRumpun: ['medis'], requiredMajors: ['kedokteran', 'farmasi', 'keperawatan'], label: 'Wajib S1 Rumpun Medis / Kesehatan' },
  s2_ln_biomed: { linearity: 'strict', requiredRumpun: ['medis'], requiredMajors: ['kedokteran', 'farmasi', 'keperawatan'], label: 'Wajib S1 Rumpun Medis / Kesehatan' }
};

export function evaluateGradProgramRules(state, program, campus = null) {
  const deg = program.degreeLevel || 'S2';
  const isAbroad = Boolean(campus?.isAbroad ?? program.isAbroad);
  const targetCountry = normalizeCountryName(campus?.country || program.country || (isAbroad ? 'Singapura' : 'Indonesia'));
  const targetTitleSpec = getDegreeTitleSpec({
    level: deg,
    majorId: program.majorId,
    programId: program.id,
    isAbroad
  });
  const hist = getEffectiveDegreeHistory(state);
  const hasS1 = hasDegreeLevel(state, 'S1');
  const hasS2 = hasDegreeLevel(state, 'S2');

  const rule = GRAD_LINEARITY_RULES[program.id] || {
    linearity: deg === 'S3' ? 'strict' : (deg === 'Profesi' ? 'strict' : 'open'),
    requiredMajors: Array.isArray(program.majorMatch) && program.majorMatch.length ? program.majorMatch : null
  };

  if (deg === 'S3') {
    if (!hasS2) {
      return {
        eligible: false, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
        needsAdaptation: null, tagLabel: 'Terkunci · Wajib S2', tagTone: 'red',
        reason: 'Wajib lulus S2 (Magister) terlebih dahulu.', targetTitleSpec
      };
    }
    const targetRumpun = program.rumpun || getMajorRumpun(program.majorId);
    const s2Entries = hist.filter((h) => h.level === 'S2');
    const s2RumpunOk = s2Entries.length === 0
      || s2Entries.some((h) => h.isLegacyUnspecified || !h.majorId || getMajorRumpun(h.majorId) === targetRumpun);
    if (!s2RumpunOk) {
      return {
        eligible: false, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
        needsAdaptation: null, tagLabel: `Terkunci · Wajib S2 Rumpun ${targetRumpun}`, tagTone: 'red',
        reason: `Program S3 ini wajib berasal dari S2 serumpun (${targetRumpun}).`, targetTitleSpec
      };
    }
    return {
      eligible: true, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null, tagLabel: 'Linear S2→S3', tagTone: 'mint',
      reason: null, targetTitleSpec
    };
  }

  if (!hasS1) {
    return {
      eligible: false, linearity: rule.linearity, isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null, tagLabel: 'Terkunci · Wajib S1', tagTone: 'red',
      reason: 'Wajib lulus S1 / Kedinasan terlebih dahulu.', targetTitleSpec
    };
  }

  // PPDS wajib Profesi Dokter + valid di negara tujuan
  if (rule.requiresProfId) {
    const pCheck = hasProfessionCredential(state, rule.requiresProfId, { targetCountry });
    if (!pCheck.ok) {
      return {
        eligible: false, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
        needsAdaptation: pCheck.needsAdaptation,
        tagLabel: pCheck.needsAdaptation ? 'Wajib Adaptasi/Lisensi' : 'Terkunci · Wajib Profesi Dokter',
        tagTone: pCheck.needsAdaptation ? 'amber' : 'red',
        reason: pCheck.reason, targetTitleSpec
      };
    }
    return {
      eligible: true, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null, tagLabel: 'Linear', tagTone: 'mint', reason: null, targetTitleSpec
    };
  }

  // M.Kn. RI: wajib S1 Hukum + adaptasi_hukum_ri jika S1 Hukum dari LN
  if (rule.requiresRiLegalValid) {
    const hCheck = hasProfessionCredential(state, 'hukum', { targetCountry: 'Indonesia' });
    if (!hCheck.ok) {
      return {
        eligible: false, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
        needsAdaptation: hCheck.needsAdaptation,
        tagLabel: hCheck.needsAdaptation ? 'Wajib Adaptasi RI' : 'Terkunci · Wajib S1 Hukum',
        tagTone: hCheck.needsAdaptation ? 'amber' : 'red',
        reason: hCheck.reason, targetTitleSpec
      };
    }
    return {
      eligible: true, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null, tagLabel: 'Linear', tagTone: 'mint', reason: null, targetTitleSpec
    };
  }

  if (rule.linearity === 'open') {
    return {
      eligible: true, linearity: 'open', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null, tagLabel: 'Terbuka (Semua S1)', tagTone: 'cyan', reason: null, targetTitleSpec
    };
  }

  if (rule.linearity === 'semi_linear') {
    const linearOk = hasMajorInHistory(state, rule.linearMajors || [], { allowLegacyUnspecified: true, minRank: 4 });
    if (linearOk) {
      return {
        eligible: true, linearity: 'semi_linear', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
        needsAdaptation: null, tagLabel: 'Linear', tagTone: 'mint', reason: null, targetTitleSpec
      };
    }
    return {
      eligible: true, linearity: 'semi_linear', isMatriculation: true, admissionPenalty: -0.12, year1StressExtra: 6,
      needsAdaptation: null, tagLabel: 'Lintas + Matrikulasi (−12%)', tagTone: 'amber', reason: null, targetTitleSpec
    };
  }

  // STRICT (Profesi & S2 Teknik/Biomedis)
  const reqMaj = rule.requiredMajors || [];
  const reqRum = rule.requiredRumpun || [];
  let matched = false;
  if (reqMaj.length && hasMajorInHistory(state, reqMaj, { allowLegacyUnspecified: deg !== 'Profesi', minRank: 4 })) {
    matched = true;
  }
  if (!matched && reqRum.length) {
    matched = hist.some((h) => normalizeDegreeRank(h.level) >= 4 && (h.isLegacyUnspecified || reqRum.includes(getMajorRumpun(h.majorId))));
  }
  if (!matched) {
    return {
      eligible: false, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
      needsAdaptation: null,
      tagLabel: `Terkunci · ${rule.label || 'Wajib Jurusan Linear'}`,
      tagTone: 'red',
      reason: rule.label ? `${rule.label} untuk mendaftar program ini.` : 'Jurusan S1 sebelumnya tidak linear dengan program ini.',
      targetTitleSpec
    };
  }
  return {
    eligible: true, linearity: 'strict', isMatriculation: false, admissionPenalty: 0, year1StressExtra: 0,
    needsAdaptation: null, tagLabel: 'Linear', tagTone: 'mint', reason: null, targetTitleSpec
  };
}

// ===== 5. SINKRONISASI GELAR & JURUSAN PADA SELURUH 6 SUB-TAB KARIR + ABROAD + LOKERKU =====
export const OPERATIONAL_NON_DEGREE_JOBS = new Set([
  'operator', 'kasir', 'chef', 'ojol', 'taksi_online', 'sopir_angkot', 'sopir_bus', 'sopir_truk',
  'abroad_hospitality', 'abroad_tokutei', 'abroad_warehouse'
]);

const IT_LINEAR_MAJORS = ['informatika', 'teknik_sipil', 'arsitektur', 'stis_statistika', 'ssn_siber', 'stmkg_mkg'];
const FINANCE_LINEAR_MAJORS = ['akuntansi', 'stan_akuntansi', 'ekonomi', 'manajemen', 'stan_keuangan'];
const TECH_BUILD_MAJORS = ['teknik_sipil', 'arsitektur'];
const BUMN_TECH_FIN_MAJORS = [...FINANCE_LINEAR_MAJORS, ...IT_LINEAR_MAJORS, 'hukum'];
const IO_LINEAR_MAJORS = ['ekonomi', 'hukum', 'manajemen', 'komunikasi', 'administrasi', 'agribisnis', 'kedokteran', 'ipdn_pemerintahan', 'stan_akuntansi', 'stan_keuangan'];
const POLRI_PERWIRA_MAJORS = ['ilmu_kepolisian', 'hukum', 'informatika', 'akuntansi', 'psikologi', 'kedokteran', 'teknik_sipil', 'administrasi', 'manajemen', 'ekonomi', 'komunikasi', 'ipdn_pemerintahan'];

export const JOB_ACADEMIC_RULES = {
  // === ADULT_JOBS (STRICT) ===
  dokter: { cls: 'strict', profId: 'dokter', gradSalaryBonus: true, riAsnCheck: false },
  perawat: { cls: 'strict', allowEntryNonProf: true, profId: 'ners', bachelorMajors: ['keperawatan'], gradSalaryBonus: true },
  apoteker: { cls: 'strict', profId: 'apoteker', gradSalaryBonus: true },
  psikolog: { cls: 'strict', profId: 'psikolog', gradSalaryBonus: true },
  advokat: { cls: 'strict', profId: 'hukum', gradSalaryBonus: true },
  notaris: { cls: 'strict', profId: 'notaris', gradSalaryBonus: true },
  dosen: { cls: 'strict', minLevel: 'S2', requireRiEquiv: true, gradSalaryBonus: true },

  // === ADULT_JOBS (LINEAR) ===
  auditor: { cls: 'linear', majors: FINANCE_LINEAR_MAJORS, priorityMajors: ['akuntansi', 'stan_akuntansi'], priorityProf: 'ppak', gradSalaryBonus: true, label: 'Akuntansi/Ekonomi/Manajemen' },
  insinyur_arsitek: { cls: 'linear', majors: TECH_BUILD_MAJORS, gradSalaryBonus: true, label: 'Teknik Sipil/Arsitektur' },
  swe: { cls: 'linear', majors: IT_LINEAR_MAJORS, altCert: 'cert_it_data', altMinIntel: 75, altPenalty: -0.15, gradSalaryBonus: true, label: 'Informatika/Teknik/Arsitektur' },
  guru: { cls: 'linear', majors: TEACHER_ELIGIBLE_MAJORS, priorityProf: 'ppg', gradSalaryBonus: true, label: 'PGSD/PPG/Rumpun Mapel' },
  agronomis: { cls: 'linear', majors: ['agribisnis', 'farmasi', 'teknik_sipil'], gradSalaryBonus: true, label: 'Agribisnis/Pertanian' },
  bumn_teknis: { cls: 'linear', majors: BUMN_TECH_FIN_MAJORS, requireRiEquiv: true, gradSalaryBonus: true, label: 'Teknis/Keuangan/Hukum' },

  // === ADULT_JOBS (LISENSI) ===
  pilot: { cls: 'lisensi', minHealth: 75, bonusMajors: ['penerbangan_atc'], label: 'Lisensi CPL/ATPL + Sehat' },
  pelaut: { cls: 'lisensi', minHealth: 65, bonusMajors: ['pelayaran_nautika'], label: 'SKK + Sehat' },

  // === ADULT_JOBS (OPEN) ===
  bumn: { cls: 'open', bonusMajors: ['manajemen', 'ekonomi', 'akuntansi', 'administrasi'], gradSalaryBonus: true },
  banker: { cls: 'open', bonusMajors: FINANCE_LINEAR_MAJORS, gradSalaryBonus: true },
  marketing_hr: { cls: 'open', bonusMajors: ['manajemen', 'komunikasi', 'psikologi', 'sastra'], gradSalaryBonus: true },
  admin_swasta: { cls: 'open', bonusMajors: ['administrasi', 'manajemen', 'akuntansi'] },
  jurnalis: { cls: 'open', bonusMajors: ['komunikasi', 'sastra'] },
  model_musik: { cls: 'open', bonusMajors: ['komunikasi', 'sastra'] },
  damkar: { cls: 'open', bonusMajors: ['pertahanan_darat', 'administrasi'] },
  operator: { cls: 'open', overqualifiedCheck: true },
  kasir: { cls: 'open', overqualifiedCheck: true },
  chef: { cls: 'open', overqualifiedCheck: true },
  ojol: { cls: 'open', overqualifiedCheck: true },
  taksi_online: { cls: 'open', overqualifiedCheck: true },
  sopir_angkot: { cls: 'open', overqualifiedCheck: true },
  sopir_bus: { cls: 'open', overqualifiedCheck: true },
  sopir_truk: { cls: 'open', overqualifiedCheck: true },

  // === STATE_TRACKS (LOCK-IN #2: cpns_keuangan terpisah dari cpns_hukum) ===
  cpns: { cls: 'open', bonusMajors: ['administrasi', 'ipdn_pemerintahan'], requireRiEquiv: true, gradSalaryBonus: true },
  pppk: { cls: 'open', bonusMajors: ['administrasi', 'ipdn_pemerintahan'], requireRiEquiv: true, gradSalaryBonus: true },
  cpns_kesehatan: { cls: 'strict', profIdAny: ['dokter', 'ners', 'apoteker', 'psikolog'], requireRiEquiv: true, gradSalaryBonus: true },
  cpns_guru: { cls: 'linear', majors: TEACHER_ELIGIBLE_MAJORS, priorityProf: 'ppg', requireRiEquiv: true, gradSalaryBonus: true, label: 'PGSD/PPG/Rumpun Mapel' },
  cpns_keuangan: { cls: 'linear', majors: FINANCE_LINEAR_MAJORS, priorityMajors: ['akuntansi', 'stan_akuntansi'], requireRiEquiv: true, gradSalaryBonus: true, label: 'Akuntansi/Ekonomi/Manajemen/STAN' },
  cpns_hukum: { cls: 'strict', profId: 'hukum', altMajors: ['imigrasi_hukum'], requireRiEquiv: true, gradSalaryBonus: true, label: 'Hukum / Imigrasi' },
  cpns_teknis: { cls: 'linear', majors: [...IT_LINEAR_MAJORS, 'agribisnis'], requireRiEquiv: true, gradSalaryBonus: true, label: 'IT/Teknik/Arsitektur/Agribisnis/STIS' },
  tni_bintara: { cls: 'fisik', bonusMajors: ['pertahanan_darat', 'pertahanan_laut', 'pertahanan_udara'] },
  polri_perwira: { cls: 'linear', majors: POLRI_PERWIRA_MAJORS, gradSalaryBonus: true, label: 'S1 Linear / Kepolisian / Hukum' },
  politik: { cls: 'open', isPolitics: true },

  // === ABROAD_JOBS (17 NEGARA LN) ===
  abroad_nurse_intl: { cls: 'strict', profIdAny: ['dokter', 'ners'], requireStrictProf: false, gradSalaryBonus: true },
  abroad_lawyer_intl: { cls: 'strict', profId: 'hukum', gradSalaryBonus: true },
  abroad_researcher: { cls: 'strict', minLevel: 'S2', gradSalaryBonus: true },
  abroad_swe: { cls: 'linear', majors: IT_LINEAR_MAJORS, altCert: 'cert_it_data', altMinIntel: 75, altPenalty: -0.15, gradSalaryBonus: true, label: 'Informatika/Teknik/Arsitektur' },
  abroad_remote_dev: { cls: 'linear', majors: IT_LINEAR_MAJORS, altCert: 'cert_it_data', altMinIntel: 75, altPenalty: -0.15, gradSalaryBonus: true, label: 'Informatika/Teknik/Arsitektur' },
  abroad_data_analyst: { cls: 'linear', majors: [...FINANCE_LINEAR_MAJORS, 'informatika', 'stis_statistika', 'arsitektur'], allowMba: true, gradSalaryBonus: true, label: 'Akuntansi/Ekonomi/IT/MBA' },
  abroad_io_staff: { cls: 'linear', majors: IO_LINEAR_MAJORS, gradSalaryBonus: true, label: 'Ekonomi/Hukum/Manajemen/Komunikasi/Kesehatan' },
  abroad_consultant: { cls: 'open', bonusMajors: ['manajemen', 'ekonomi', 'akuntansi', 'teknik_sipil', 'hukum'], gradSalaryBonus: true },
  abroad_remote_design: { cls: 'open', bonusMajors: ['komunikasi', 'arsitektur', 'sastra'] },
  abroad_hospitality: { cls: 'open', overqualifiedCheck: true },
  abroad_caregiver: { cls: 'open', bonusMajors: ['keperawatan'], overqualifiedCheck: false },
  abroad_tokutei: { cls: 'open', overqualifiedCheck: true },
  abroad_warehouse: { cls: 'open', overqualifiedCheck: true }
};

export const FREELANCE_ACADEMIC_RULES = {
  fl_coding: { majors: IT_LINEAR_MAJORS, altCert: 'cert_it_data', bonusMult: 1.25, label: 'IT/Teknik atau Sertifikasi IT' },
  fl_pajak_akuntansi: { majors: FINANCE_LINEAR_MAJORS, altProf: 'ppak', bonusMult: 1.25, label: 'Akuntansi/Ekonomi/Manajemen/PPAk' },
  fl_konsultasi_hukum: { majors: ['hukum'], altCert: 'pkpa', bonusMult: 1.25, label: 'Hukum/PKPA/M.Kn.' }
};

export const BUSINESS_DEGREE_BONUSES = {
  majors: ['manajemen', 'ekonomi', 'akuntansi', 'agribisnis', 'stan_akuntansi', 'stan_keuangan'],
  s2BonusMult: 1.10,
  s1BonusMult: 1.08
};

export function hasForeignNonRegulatedDegree(state) {
  return getAbroadDegreeEntries(state, { minRank: 4 }).length > 0;
}

export function evaluateJobAcademicRules(state, job) {
  if (!job) return { ok: true, statusClass: 'open', badgeLabel: 'Semua Jurusan', badgeTone: 'neutral', reason: null, needsAdaptation: null, chanceBonus: 0, salaryMult: 1, overqualified: false };

  const rule = JOB_ACADEMIC_RULES[job.id] || { cls: 'open' };
  const targetCountry = normalizeCountryName(job.isAbroadJob && !job.isRemote ? state?.char?.country : 'Indonesia');
  const hist = getEffectiveDegreeHistory(state);
  const hasS3 = hasDegreeLevel(state, 'S3');
  const hasS2 = hasDegreeLevel(state, 'S2');
  const hasS1 = hasDegreeLevel(state, 'S1');
  const certs = state?.career?.certifications || [];
  const intel = state?.char?.stats?.kecerdasan || 0;
  const hp = state?.char?.stats?.kesehatan ?? 80;

  let chanceBonus = 0;
  let salaryMult = 1;
  let needsAdaptation = null;

  const applyGradReward = () => {
    if (!rule.gradSalaryBonus) return;
    if (hasS3) { salaryMult = 1.35; chanceBonus += 0.12; }
    else if (hasS2) { salaryMult = 1.20; chanceBonus += 0.08; }
  };

  // Cek penyetaraan ijazah LN untuk ASN/CPNS/PPPK/Dosen PTN di RI
  const checkRiEquiv = () => {
    if (!rule.requireRiEquiv) return null;
    if (targetCountry !== 'Indonesia') return null;
    const abroadDegs = getAbroadDegreeEntries(state, { minRank: 4 });
    const hasDomesticHigh = hist.some((h) => normalizeDegreeRank(h.level) >= 4 && normalizeCountryName(h.country) === 'Indonesia');
    // Wajib penyetaraan jika ijazah kuliah tertingginya berasal dari LN (atau seluruh gelar kuliahnya dari LN)
    const highestRec = [...hist].sort((a, b) => normalizeDegreeRank(b.level) - normalizeDegreeRank(a.level))[0];
    const needEquiv = abroadDegs.length > 0 && (!hasDomesticHigh || (highestRec && normalizeCountryName(highestRec.country) !== 'Indonesia'));
    if (needEquiv && !hasAdaptation(state, 'penyetaraan_ijazah_ri')) {
      return {
        ok: false,
        statusClass: rule.cls,
        badgeLabel: 'Butuh Penyetaraan RI',
        badgeTone: 'amber',
        reason: 'Lulusan LN wajib melakukan Penyetaraan Ijazah LN (1-klik) untuk melamar ASN / Dosen PTN di RI.',
        needsAdaptation: 'penyetaraan_ijazah_ri',
        chanceBonus: 0,
        salaryMult: 1,
        overqualified: false
      };
    }
    return null;
  };

  // Politik: selalu open, gelar hanya bonus citra/elektabilitas
  if (rule.isPolitics) {
    if (hasS3) chanceBonus += 0.12;
    else if (hasS2) chanceBonus += 0.08;
    else if (hasS1) chanceBonus += 0.04;
    return {
      ok: true, statusClass: 'open',
      badgeLabel: hasS1 ? 'Terbuka (+Bonus Gelar)' : 'Semua Jurusan',
      badgeTone: hasS1 ? 'mint' : 'cyan',
      reason: null, needsAdaptation: null, chanceBonus, salaryMult: 1, overqualified: false
    };
  }

  // Lisensi non-prodi (Pilot / Pelaut)
  if (rule.cls === 'lisensi') {
    if (rule.minHealth && hp < rule.minHealth) {
      return {
        ok: false, statusClass: 'lisensi',
        badgeLabel: `Sehat ≥ ${rule.minHealth}`, badgeTone: 'red',
        reason: `Kesehatan minimal ${rule.minHealth}% untuk pekerjaan berbasis lisensi ini.`,
        needsAdaptation: null, chanceBonus: 0, salaryMult: 1, overqualified: false
      };
    }
    if (rule.bonusMajors && hasMajorInHistory(state, rule.bonusMajors)) chanceBonus += 0.12;
    return {
      ok: true, statusClass: 'lisensi',
      badgeLabel: 'Lisensi / Non-Prodi', badgeTone: 'cyan',
      reason: null, needsAdaptation: null, chanceBonus, salaryMult: 1, overqualified: false
    };
  }

  // TNI Bintara
  if (rule.cls === 'fisik') {
    if (rule.bonusMajors && hasMajorInHistory(state, rule.bonusMajors)) chanceBonus += 0.10;
    return {
      ok: true, statusClass: 'fisik',
      badgeLabel: 'Seleksi Fisik', badgeTone: 'cyan',
      reason: null, needsAdaptation: null, chanceBonus, salaryMult: 1, overqualified: false
    };
  }

  // Cek minimal level S2/S3 khusus (Dosen / Peneliti)
  if (rule.minLevel && !hasDegreeLevel(state, rule.minLevel)) {
    return {
      ok: false, statusClass: 'strict',
      badgeLabel: `Terkunci · Wajib ${rule.minLevel}`, badgeTone: 'red',
      reason: `Wajib lulus ${rule.minLevel} terlebih dahulu (Tab Sekolah → Lanjut Studi).`,
      needsAdaptation: null, chanceBonus: 0, salaryMult: 1, overqualified: false
    };
  }

  // STRICT (profesi teregulasi tunggal atau pilihan)
  if (rule.cls === 'strict') {
    // Kasus Perawat Terampil: entry masih boleh SMA/SMK/D3/S1 Keperawatan, tapi bila punya gelar Keperawatan/Ners LN wajib adaptasi
    if (rule.allowEntryNonProf) {
      const hasNurHist = hasMajorInHistory(state, ['keperawatan'], { minRank: 4 }) || hist.some((h) => h.programId === 'prof_ners');
      if (hasNurHist) {
        const chk = hasProfessionCredential(state, 'ners', { targetCountry });
        if (!chk.ok) {
          return {
            ok: false, statusClass: 'strict',
            badgeLabel: chk.needsAdaptation ? 'Butuh Adaptasi RI' : 'Wajib Profesi Ners',
            badgeTone: 'amber', reason: chk.reason, needsAdaptation: chk.needsAdaptation,
            chanceBonus: 0, salaryMult: 1, overqualified: false
          };
        }
        chanceBonus += 0.15;
        applyGradReward();
        return { ok: true, statusClass: 'strict', badgeLabel: 'Cocok Gelar', badgeTone: 'mint', reason: null, needsAdaptation: null, chanceBonus, salaryMult, overqualified: false };
      }
      return { ok: true, statusClass: 'open', badgeLabel: 'Jalur Terampil', badgeTone: 'cyan', reason: null, needsAdaptation: null, chanceBonus: 0, salaryMult: 1, overqualified: false };
    }

    if (rule.profIdAny) {
      let bestFail = null;
      let passed = false;
      for (const pid of rule.profIdAny) {
        const chk = hasProfessionCredential(state, pid, { targetCountry, requireStrictProf: Boolean(rule.requireStrictProf) });
        if (chk.ok) { passed = true; break; }
        if (chk.needsAdaptation && !bestFail?.needsAdaptation) bestFail = chk;
        else if (!bestFail) bestFail = chk;
      }
      if (!passed) {
        return {
          ok: false, statusClass: 'strict',
          badgeLabel: bestFail?.needsAdaptation ? (targetCountry === 'Indonesia' ? 'Butuh Adaptasi RI' : 'Butuh Lisensi LN') : 'Terkunci · Profesi',
          badgeTone: bestFail?.needsAdaptation ? 'amber' : 'red',
          reason: bestFail?.reason || CLINICAL_PROF_HINT,
          needsAdaptation: bestFail?.needsAdaptation || null,
          chanceBonus: 0, salaryMult: 1, overqualified: false
        };
      }
    } else if (rule.profId) {
      const altMajorOk = rule.altMajors && hasMajorInHistory(state, rule.altMajors, { allowLegacyUnspecified: true, minRank: 4 });
      if (!altMajorOk) {
        const chk = hasProfessionCredential(state, rule.profId, { targetCountry });
        if (!chk.ok) {
          return {
            ok: false, statusClass: 'strict',
            badgeLabel: chk.needsAdaptation ? (targetCountry === 'Indonesia' ? 'Butuh Adaptasi RI' : 'Butuh Lisensi LN') : 'Terkunci · Gelar',
            badgeTone: chk.needsAdaptation ? 'amber' : 'red',
            reason: chk.reason, needsAdaptation: chk.needsAdaptation,
            chanceBonus: 0, salaryMult: 1, overqualified: false
          };
        }
      }
    }

    const eqFail = checkRiEquiv();
    if (eqFail) return eqFail;

    applyGradReward();
    return {
      ok: true, statusClass: 'strict',
      badgeLabel: 'Cocok Gelar', badgeTone: 'mint',
      reason: null, needsAdaptation: null, chanceBonus: chanceBonus + 0.10, salaryMult, overqualified: false
    };
  }

  // LINEAR
  if (rule.cls === 'linear') {
    const hasLinear = hasMajorInHistory(state, rule.majors || [], { allowLegacyUnspecified: true, minRank: 3.5 });
    const hasMbaOk = rule.allowMba && hist.some((h) => h.level === 'S2' && ['manajemen', 'ekonomi', 'akuntansi', 'informatika'].includes(h.majorId));
    if (!hasLinear && !hasMbaOk) {
      if (rule.altCert && certs.includes(rule.altCert) && intel >= (rule.altMinIntel || 75)) {
        const eqFail = checkRiEquiv();
        if (eqFail) return eqFail;
        applyGradReward();
        return {
          ok: true, statusClass: 'linear',
          badgeLabel: 'Lintas + Sertifikat', badgeTone: 'amber',
          reason: null, needsAdaptation: null,
          chanceBonus: chanceBonus + (rule.altPenalty || -0.15), salaryMult, overqualified: false
        };
      }
      const hintCert = rule.altCert ? ' (atau miliki Sertifikasi IT/Data + Kecerdasan ≥ 75)' : '';
      return {
        ok: false, statusClass: 'linear',
        badgeLabel: `Terkunci · Wajib ${rule.label || 'Linear'}`, badgeTone: 'red',
        reason: `Wajib latar belakang ${rule.label || 'jurusan linear'}${hintCert}.`,
        needsAdaptation: null, chanceBonus: 0, salaryMult: 1, overqualified: false
      };
    }

    const eqFail = checkRiEquiv();
    if (eqFail) return eqFail;

    if (rule.priorityMajors && hasMajorInHistory(state, rule.priorityMajors, { minRank: 4 })) {
      chanceBonus += 0.15;
    } else {
      chanceBonus += 0.10;
    }
    if (rule.priorityProf && hasProfessionCredential(state, rule.priorityProf, { targetCountry }).ok) {
      chanceBonus += 0.10;
    }
    applyGradReward();
    return {
      ok: true, statusClass: 'linear',
      badgeLabel: 'Cocok Gelar', badgeTone: 'mint',
      reason: null, needsAdaptation: null, chanceBonus, salaryMult, overqualified: false
    };
  }

  // OPEN
  const eqFail = checkRiEquiv();
  if (eqFail) return eqFail;

  const isOverqualified = Boolean(rule.overqualifiedCheck && (hasS2 || hasS3));
  if (isOverqualified) {
    chanceBonus -= 0.25;
  } else if (rule.bonusMajors && hasMajorInHistory(state, rule.bonusMajors, { minRank: 3.5 })) {
    chanceBonus += job.id === 'abroad_caregiver' ? 0.12 : 0.10;
  }
  applyGradReward();
  return {
    ok: true, statusClass: 'open',
    badgeLabel: isOverqualified ? 'Overqualified (−25%)' : 'Semua Jurusan',
    badgeTone: isOverqualified ? 'amber' : 'cyan',
    reason: null, needsAdaptation: null, chanceBonus, salaryMult, overqualified: isOverqualified
  };
}

// Mesin Seleksi Realistis Dunia Nyata: TKA, UTBK, Penjurusan SMA, Kurva Sigmoid, Korelasi Multi-Slot, SNBP, Kedinasan & Gap Year
// Zero circular imports & Mode Modern Abadi (hanya menampilkan Umur, tanpa tahun kalender).

import {
  classifyChanceBand, getSmaAdmissionRule, isDomesticPtn, isDomesticPts,
  CAMPUS_TIER_RULES, SMA_ADMISSION_RULES, KEDINASAN_RULES, ABROAD_ADMISSION_RULES,
  getCampusTierRule, getMajorAdmissionRule, getCrossTrackPenalty,
  computeMandiriIpiCost, getKedinasanRule, getAbroadAdmissionRule,
  TKA_QUIZ_BANK, UTBK_QUIZ_BANK
} from '../data/admission-rules-data.js?v=v45';
import { LES_CATALOG, MAJORS, getAllowedMajorsForUniversity } from '../data/education-data.js?v=v45';
import { eraCost, rp } from '../data/eras.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import { addLog } from './journal.js?v=v45';
import { currentYear } from './rules.js?v=v45';
import { evaluateMandiriAbroadGates, getAbroadLivingCostYearly } from './abroad-engine.js?v=v45';
import {
  isSchoolAtOriginCity, resolveSchoolCityId, computeHousingCostYearly,
  evaluateOutOfCityParentConsent
} from './student-housing-engine.js?v=v45';
import {
  getSchoolsForLevel, evaluateSchoolAdmission, enrollInstitution,
  startGapYear, getFamilyYearlyEduBudget, getEducationLiquidFunds, ensureEduState
} from './education-engine.js?v=v45';

function normalCdf(z) {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function drawStandardNormal(rng) {
  const u1 = Math.max(1e-6, rng.next());
  const u2 = rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clampFloat(val, min = 0, max = 1) {
  return Math.max(min, Math.min(max, Number(val) || 0));
}

export function logisticProb(score, pg, k, maxCap, minFloor = 0.01) {
  const raw = maxCap / (1 + Math.exp(-k * (score - pg)));
  return clampFloat(raw, minFloor, maxCap);
}

export function ensureAdmissionFields(state) {
  if (!state?.edu) return null;
  const edu = state.edu;
  if (edu.tkaScore === undefined) edu.tkaScore = null;
  if (edu.tkaTakenAge === undefined) edu.tkaTakenAge = null;
  if (edu.smaTrack === undefined) edu.smaTrack = null;
  if (edu.utbkScore === undefined) edu.utbkScore = null;
  if (edu.utbkTakenAge === undefined) edu.utbkTakenAge = null;
  if (typeof edu.utbkAttempts !== 'number') edu.utbkAttempts = 0;
  if (edu.snbpTriedAge === undefined) edu.snbpTriedAge = null;
  if (edu.snbpAccepted === undefined) edu.snbpAccepted = null;
  if (edu.snbpLockedPtnAge === undefined) edu.snbpLockedPtnAge = null;
  if (edu.kedinasanAttemptAge === undefined) edu.kedinasanAttemptAge = null;
  if (typeof edu.gapYearPrepBonus !== 'number') edu.gapYearPrepBonus = 0;
  if (!Array.isArray(edu.lastAdmissionOffers)) edu.lastAdmissionOffers = [];
  return edu;
}

export function isSmkProfile(state) {
  const edu = state?.edu || {};
  return edu.jenjangAktif === 'SMK'
    || (Array.isArray(edu.ijazahList) && edu.ijazahList.includes('SMK'))
    || edu.institusi?.jenis === 'smk'
    || edu.institusi?.schoolType === 'smk';
}

export function getEffectiveTrackKey(state) {
  const tr = state?.edu?.smaTrack;
  if (tr === 'IPA' || tr === 'IPS') return tr;
  if (isSmkProfile(state)) return 'SMK';
  return 'UMUM';
}

export function getEffectiveTrackLabel(state) {
  const key = getEffectiveTrackKey(state);
  if (key === 'IPA') return 'IPA';
  if (key === 'IPS') return 'IPS';
  if (key === 'SMK') return 'SMK';
  return 'SMA';
}

export function setSmaTrack(state, track) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  if (track !== 'IPA' && track !== 'IPS') {
    return { ok: false, msg: 'Pilih jurusan IPA atau IPS.' };
  }
  if (isSmkProfile(state)) {
    return { ok: false, msg: 'Siswa SMK sudah berada di jalur kejuruan.' };
  }
  state.edu.smaTrack = track;
  state.edu.peminatanAtauJurusan = track;
  const age = Math.max(0, Math.round(state.char?.age || 0));
  const note = track === 'IPA'
    ? 'Fokus Sains/Matematika: linier ke Kedokteran, Farmasi, Informatika, Teknik, & Arsitektur.'
    : 'Fokus Sosial/Humaniora: linier ke Hukum, Ekonomi, Akuntansi, Manajemen, Psikologi, & Komunikasi.';
  addLog(state, `Di usia ${age} tahun, aku memilih penjurusan SMA ${track}. ${note}`, { tone: 'good' });
  return { ok: true, track, msg: `Penjurusan ${track} dipilih.` };
}

function getEffectiveRaporForAdmission(state) {
  const edu = state?.edu || {};
  if (edu.lastReportCard && typeof edu.lastReportCard.avg === 'number') return edu.lastReportCard.avg;
  if (typeof edu.nilaiRapor === 'number' && edu.nilaiRapor > 0) return edu.nilaiRapor;
  return clamp(Math.round((state?.char?.stats?.kecerdasan || 60) * 0.65 + (state?.char?.hidden?.disiplin || 55) * 0.35), 40, 95);
}

function getAdultLiquidForAdmission(state) {
  const age = Number(state?.char?.age || 0);
  const cash = Math.max(0, Math.round(state?.finance?.cash || 0));
  const acc = state?.finance?.bankAccount;
  const bank = (age >= 17 && acc?.opened && acc.type === 'reguler')
    ? Math.max(0, Math.round(acc.balance || 0))
    : 0;
  return cash + bank;
}

function getLesPtnBonus(state) {
  return (state?.edu?.lesAktif || []).reduce((acc, l) => {
    const def = LES_CATALOG.find((x) => x.id === l.id);
    return acc + (Number(l.ptnBonus) || Number(def?.ptnBonus) || 0);
  }, 0);
}

function hasGraduatedS1OrAbove(state) {
  const lbl = String(state?.edu?.ijazahTertinggi || '');
  if (/\b(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)\b/i.test(lbl)) return true;
  return (state?.edu?.ijazahList || []).some((x) => /\b(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)\b/i.test(String(x || '')));
}

export function pickAdmissionQuizQuestions(kind, rng = null, count = 5) {
  const bank = kind === 'TKA' ? TKA_QUIZ_BANK : UTBK_QUIZ_BANK;
  const pool = [...bank];
  const out = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const pickIdx = rng ? rng.int(0, pool.length - 1) : Math.floor(Math.random() * pool.length);
    const raw = pool.splice(pickIdx, 1)[0];
    const order = raw.opts.map((_, idx) => idx);
    for (let j = order.length - 1; j > 0; j--) {
      const k = rng ? rng.int(0, j) : Math.floor(Math.random() * (j + 1));
      [order[j], order[k]] = [order[k], order[j]];
    }
    out.push({
      ...raw,
      opts: order.map((idx) => raw.opts[idx]),
      a: order.indexOf(raw.a)
    });
  }
  return out;
}

export function computeTkaScore(state, quizCorrect = 3, quizTotal = 5, { noVariance = false, save = true } = {}) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const rng = getRng(state);
  const rapor = getEffectiveRaporForAdmission(state);
  const intel = state.char?.stats?.kecerdasan ?? 60;
  const quizPct = clamp((quizCorrect / Math.max(1, quizTotal)) * 100, 0, 100);
  const lesBonus = Math.min(6, Math.round(getLesPtnBonus(state) * 0.25));
  const burnoutPen = state.char?.isBurnout ? -8 : 0;
  const variance = noVariance ? 0 : rng.int(-3, 3);
  const score = clamp(Math.round(rapor * 0.45 + intel * 0.30 + quizPct * 0.25 + lesBonus + burnoutPen + variance), 0, 100);

  if (save) {
    state.edu.tkaScore = score;
    state.edu.tkaTakenAge = Math.max(0, Math.round(state.char?.age || 0));
    const burnNote = burnoutPen < 0 ? ' (terkena penalti Burnout −8)' : '';
    addLog(state, `Hasil TKA akhir SMP di usia ${state.edu.tkaTakenAge} tahun: skor ${score}/100${burnNote}.`, { tone: score >= 80 ? 'good' : score < 55 ? 'warn' : 'normal' });
  }
  return { score, rapor, intel, quizPct: Math.round(quizPct), lesBonus, burnoutPen, variance };
}

export function computeUtbkScore(state, quizCorrect = 3, quizTotal = 5, { noVariance = false, save = true } = {}) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const rng = getRng(state);
  const rapor = getEffectiveRaporForAdmission(state);
  const intel = state.char?.stats?.kecerdasan ?? 60;
  const instTier = Number(state.edu?.institusi?.tier || 2);
  const smaAlumni = Math.max(Number(state.edu?.smaAlumniBonus || 0), Number(state.edu?.institusi?.tradeoffs?.alumniBonus || 0));
  const schoolQuality = (instTier === 1 ? 20 : instTier === 2 ? 8 : 0) + Math.round(smaAlumni * 1.8);
  const lesBonus = Math.min(48, Math.round(getLesPtnBonus(state) * 1.8));
  const belajarJam = Number(state.weeklySchedule?.belajar_mandiri || 0);
  const studyBonus = Math.min(28, belajarJam * 2);
  const gapBonus = Math.min(65, Math.round(Number(state.edu?.gapYearPrepBonus) || 0));
  const medalCount = Array.isArray(state.edu?.medaliOlimpiade) ? state.edu.medaliOlimpiade.length : 0;
  const medalBonus = Math.min(35, medalCount * 15);
  const quizBonus = Math.round(((quizCorrect / Math.max(1, quizTotal)) - 0.5) * 100);
  const burnoutPen = state.char?.isBurnout ? -45 : 0;
  const variance = noVariance ? 0 : rng.int(-15, 15);

  const raw = 420
    + (rapor - 50) * 2.0
    + (intel - 50) * 2.6
    + schoolQuality
    + lesBonus
    + studyBonus
    + gapBonus
    + medalBonus
    + quizBonus
    + burnoutPen
    + variance;
  const score = clamp(Math.round(raw), 250, 850);

  if (save) {
    const curAge = Math.max(0, Math.round(state.char?.age || 0));
    const prevAge = state.edu.utbkTakenAge;
    state.edu.utbkScore = score;
    state.edu.utbkTakenAge = curAge;
    if (prevAge !== curAge) {
      state.edu.utbkAttempts = (Number(state.edu.utbkAttempts) || 0) + 1;
    }
    const burnNote = burnoutPen < 0 ? ' · Penalti Burnout −45' : '';
    const gapNote = gapBonus > 0 ? ` · Bonus Gap Year +${gapBonus}` : '';
    addLog(state, `Hasil UTBK di usia ${curAge} tahun: skor ${score}/850 (percobaan ke-${state.edu.utbkAttempts})${burnNote}${gapNote}.`, { tone: score >= 630 ? 'good' : score < 480 ? 'warn' : 'normal' });
  }
  return {
    score, rapor, intel, schoolQuality, lesBonus, studyBonus, gapBonus, medalBonus, quizBonus, burnoutPen, variance
  };
}

export function isSnbpLockedPtn(state) {
  const lockedAge = state?.edu?.snbpLockedPtnAge;
  return lockedAge !== null && lockedAge !== undefined && lockedAge === Math.round(state?.char?.age || 0);
}

export function isSnbpEligible(state) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  if (isSnbpLockedPtn(state)) return { eligible: false, reason: 'SNBP/PTN sudah terkunci di usia ini.' };
  const age = Math.round(state?.char?.age || 0);
  if (state.edu.snbpTriedAge === age) return { eligible: false, reason: 'SNBP sudah digunakan di usia ini.' };
  if (state.edu.statusAktif === 'gap_year' || (state.edu.utbkAttempts || 0) > 0) {
    return { eligible: false, reason: 'SNBP hanya dibuka bagi lulusan baru (bukan Gap Year).' };
  }
  const rapor = getEffectiveRaporForAdmission(state);
  const rank = state.edu?.lastReportCard?.rank ?? null;
  const classSize = state.edu?.lastReportCard?.classSize ?? 32;
  const isTopRank = rank !== null && rank <= Math.ceil(classSize * 0.4);
  const eligible = rapor >= 82 || isTopRank;
  return {
    eligible,
    rapor,
    rank,
    isTopRank,
    reason: eligible ? null : `Butuh nilai rapor ≥ 82 atau peringkat 40% teratas (kini ${rapor}).`
  };
}

export function canAttemptKedinasan(state) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const curAge = Math.round(state?.char?.age || 0);
  if (state.edu.kedinasanAttemptAge === curAge) {
    return { ok: false, reason: 'Kamu sudah menggunakan kuota 1× seleksi Kedinasan/Akademi di usia ini.' };
  }
  return { ok: true, reason: null };
}

export function canTakeGapYear(state) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const age = Math.round(state?.char?.age || 0);
  const attempts = Number(state.edu.utbkAttempts || 0);
  if (hasGraduatedS1OrAbove(state)) return { ok: false, reason: 'Sudah lulus jenjang sarjana/sederajat.' };
  if (age > 21) return { ok: false, reason: 'Batas usia Gap Year seleksi PTN adalah 21 tahun.' };
  if (attempts >= 3) return { ok: false, reason: 'Batas maksimal 3× percobaan UTBK telah tercapai.' };
  return { ok: true, attemptsLeft: Math.max(0, 3 - attempts), ageLeft: Math.max(0, 21 - age), reason: null };
}

export function startAdmissionGapYear(state, focus = 'utbk') {
  const chk = canTakeGapYear(state);
  if (!chk.ok) return { ok: false, msg: chk.reason };
  const res = startGapYear(state, focus);
  state.edu.gapYear.focus = focus;
  state.edu.gapYear.sisaPTN = Math.max(1, 3 - (state.edu.utbkAttempts || 0));
  const age = Math.round(state.char?.age || 0);
  addLog(state, `Usia ${age} tahun: aku memilih Gap Year untuk fokus persiapan seleksi (sisa ${chk.attemptsLeft}× percobaan UTBK).`, { tone: 'normal' });
  return { ok: true, msg: res.msg, attemptsLeft: chk.attemptsLeft };
}

export function evaluateSmaChance(state, school) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  if (!school) return { prob: 0, pct: 0, ...classifyChanceBand(0), blockedReason: 'Sekolah tidak valid.', factors: [] };

  const evalInfo = evaluateSchoolAdmission(state, 'SMA', school);
  const isLocal = isSchoolAtOriginCity(state, school);
  const reqs = school.reqs || {};
  const tkaBase = (typeof state.edu.tkaScore === 'number')
    ? state.edu.tkaScore
    : computeTkaScore(state, 3, 5, { noVariance: true, save: false }).score;
  const rapor = getEffectiveRaporForAdmission(state);
  const medals = Array.isArray(state.edu?.medaliOlimpiade) ? state.edu.medaliOlimpiade.length : 0;
  const medalBonus = Math.min(12, medals * 6);
  const rule = getSmaAdmissionRule(school, isLocal);

  // Hard gates non-akademik (agama, gender, restu ortu, umur, biaya)
  const age = Number(state.char?.age || 0);
  const minAge = school.minAge ?? 15;
  const ageFail = age < minAge ? `Usia min ${minAge} th` : null;
  const relFail = reqs.religionReq && String(state.char?.religion || '').toLowerCase() !== String(reqs.religionReq).toLowerCase()
    ? `Khusus agama ${reqs.religionReq}` : null;
  const genFail = reqs.genderReq && String(state.char?.gender || '').toUpperCase() !== String(reqs.genderReq).toUpperCase()
    ? `Khusus ${reqs.genderReq === 'L' ? 'Putra' : 'Putri'}` : null;
  const consent = evaluateOutOfCityParentConsent(state, school);
  const consentFail = consent.required && !consent.approved ? consent.reason : null;
  const eligibleScholarshipTrack = pickEligibleScholarshipTrack(evalInfo, school);
  const costFail = (evalInfo.shortfallYear1 > 0 && !eligibleScholarshipTrack)
    ? `Dana kurang ${rp(evalInfo.shortfallYear1)}/th` : null;

  const blockedReason = ageFail || relFail || genFail || consentFail || costFail || null;
  const effScore = Math.round(tkaBase * 0.65 + rapor * 0.35 + medalBonus);
  const factors = [`TKA ${tkaBase} / Rapor ${rapor}`];
  if (medals > 0) factors.push(`Bonus Medali +${medalBonus}`);
  if (eligibleScholarshipTrack) factors.push(`Beasiswa: ${eligibleScholarshipTrack.label}`);
  else if (reqs.zonasiLocalOnly && isLocal) factors.push('Zonasi Dalam Kota');
  else if (reqs.zonasiLocalOnly && !isLocal) factors.push('Luar Zonasi (Jalur Prestasi)');
  else if (school.housingMode === 'boarding_mandatory') factors.push('Seleksi Asrama Nasional');

  if (blockedReason) {
    return {
      school,
      level: 'SMA',
      prob: 0,
      pct: 0,
      ...classifyChanceBand(0),
      passingGrade: rule.passingGrade,
      effectiveScore: effScore,
      maxCap: rule.maxCap,
      factors,
      evalInfo,
      isLocal,
      correlationGroup: 'sma_test',
      blockedReason
    };
  }

  let prob = logisticProb(effScore, rule.passingGrade, SMA_ADMISSION_RULES.logisticK, rule.maxCap, 0.02);
  if (rule.key === 'zonasi_local' && isLocal) {
    prob = clampFloat(Math.max(prob, 0.85), 0.85, 0.95);
  }
  const pct = Math.round(prob * 100);
  const band = classifyChanceBand(prob);
  const corrGroup = rule.key === 'zonasi_local' ? 'sma_local' : (rule.key === 'swasta_unggulan' ? 'sma_swasta' : 'sma_test');

  return {
    school,
    level: 'SMA',
    prob,
    pct,
    ...band,
    passingGrade: rule.passingGrade,
    effectiveScore: effScore,
    maxCap: rule.maxCap,
    factors: factors.slice(0, 3),
    evalInfo,
    eligibleScholarshipTrack,
    isLocal,
    correlationGroup: corrGroup,
    blockedReason: null
  };
}

function pickEligibleScholarshipTrack(evalInfo, school) {
  const tracks = Array.isArray(evalInfo?.altTracks) ? evalInfo.altTracks : [];
  const freeTracks = tracks.filter((t) => t && t.eligible && t.freeTuition);
  if (!freeTracks.length) return null;
  return freeTracks.find((t) => t.coversBoarding) || freeTracks[0];
}

export function resolveOfferScholarshipPreview(state, offer) {
  if (!offer || !offer.school) {
    return { trackId: null, freeTuition: false, freeBoarding: false, scholarshipLabel: null, evalNow: null };
  }
  const level = offer.level || 'KULIAH';
  const evalNow = evaluateSchoolAdmission(state, level, offer.school);
  let trackId = offer.trackId || null;
  let freeTuition = Boolean(offer.freeTuition || evalNow.hasActiveScholarship);
  let freeBoarding = Boolean(offer.freeBoarding || evalNow.hasBoardingScholarship);
  let scholarshipLabel = offer.scholarshipLabel
    || (evalNow.hasActiveScholarship ? (state.edu?.beasiswa?.nama || 'Beasiswa Aktif') : null);

  const isPaidMandiriIpi = offer.pathway === 'mandiri' || Number(offer.ipiCost) > 0;
  if (!isPaidMandiriIpi) {
    if (!freeTuition && !trackId && (evalNow.shortfallYear1 > 0 || evalNow.selfPerYearNeed > 0)) {
      const autoSchol = pickEligibleScholarshipTrack(evalNow, offer.school);
      if (autoSchol) {
        trackId = autoSchol.id;
        freeTuition = Boolean(autoSchol.freeTuition);
        freeBoarding = Boolean(autoSchol.coversBoarding);
        scholarshipLabel = autoSchol.label;
      }
    } else if (freeTuition && !freeBoarding && !trackId) {
      const boardingSchol = pickEligibleScholarshipTrack(evalNow, offer.school);
      if (boardingSchol?.coversBoarding) {
        trackId = boardingSchol.id;
        freeBoarding = true;
        scholarshipLabel = boardingSchol.label;
      }
    }
  }

  return { trackId, freeTuition, freeBoarding, scholarshipLabel, evalNow };
}

export function evaluateCollegeChance(state, school, majorId, pathway = 'snbt', opts = {}) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  if (!school) return { prob: 0, pct: 0, ...classifyChanceBand(0), blockedReason: 'Kampus tidak valid.', factors: [] };

  const year = currentYear(state);
  const allowed = getAllowedMajorsForUniversity(school);
  const majorObj = allowed.find((m) => m.id === majorId) || allowed[0] || MAJORS[6];
  const resolvedMajorId = majorObj.id;
  const trackKey = getEffectiveTrackKey(state);
  const trackLabel = getEffectiveTrackLabel(state);
  const crossPen = getCrossTrackPenalty(trackKey, resolvedMajorId);
  const medals = Array.isArray(state.edu?.medaliOlimpiade) ? state.edu.medaliOlimpiade.length : 0;
  const smaAlumni = Number(state.edu?.smaAlumniBonus || 0);
  const rapor = getEffectiveRaporForAdmission(state);
  const intel = state.char?.stats?.kecerdasan ?? 60;
  const utbkBase = opts.utbkOverride !== undefined
    ? Number(opts.utbkOverride)
    : (typeof state.edu.utbkScore === 'number'
      ? state.edu.utbkScore
      : computeUtbkScore(state, 3, 5, { noVariance: true, save: false }).score);

  const isPtn = isDomesticPtn(school);
  const isPts = isDomesticPts(school);
  const isAbroad = Boolean(school.isAbroad);
  const isKedinasan = school.group === 'ikatan_dinas' || school.jenis === 'kedinasan';
  const factors = [];

  // Lock-in #2: SNBP reject locks SNBT & Mandiri PTN
  if (isSnbpLockedPtn(state) && (pathway === 'snbt' || (pathway === 'mandiri' && isPtn))) {
    return {
      school,
      level: 'KULIAH',
      majorId: resolvedMajorId,
      majorName: majorObj.name,
      pathway,
      prob: 0,
      pct: 0,
      ...classifyChanceBand(0),
      ipiCost: 0,
      factors: ['Aturan SNPMB: SNBT & Mandiri PTN terkunci'],
      correlationGroup: 'locked',
      blockedReason: 'Terkunci aturan SNPMB karena kamu menolak tawaran SNBP di usia ini.'
    };
  }

  // ===== KEDINASAN / AKADEMI =====
  if (pathway === 'kedinasan' || isKedinasan) {
    const rule = getKedinasanRule(school);
    const age = Math.round(state.char?.age || 0);
    const hp = state.char?.stats?.kesehatan ?? 70;
    const atlet = state.char?.hidden?.atletisme ?? 40;
    const disc = state.char?.hidden?.disiplin ?? 50;
    const skckOk = state.char?.skckClean !== false;
    const isAkademi = rule.kind === 'akademi';

    const fails = [];
    if (!skckOk) fails.push('SKCK tidak bersih');
    if (age > rule.maxAge) fails.push(`Usia maks ${rule.maxAge} th`);
    if (hp < rule.minHealth) fails.push(`Sehat ${hp}/${rule.minHealth}`);
    if (rule.minAtlet > 0 && atlet < rule.minAtlet) fails.push(`Fisik ${atlet}/${rule.minAtlet}`);

    const effScore = Math.round(utbkBase * 0.65 + intel * 2.0 + disc * 1.0 + (isAkademi ? (hp + atlet) * 0.6 - 75 : 0));
    factors.push(`SKD/UTBK ${Math.round(effScore)} vs PG ${rule.passingGrade}`);
    if (isAkademi) factors.push(`Sehat ${hp}/${rule.minHealth} · Fisik ${atlet}/${rule.minAtlet}`);
    else factors.push(`SKCK ${skckOk ? 'Bersih' : 'Catatan'}`);

    if (fails.length) {
      return {
        school,
        level: 'KULIAH',
        majorId: resolvedMajorId,
        majorName: majorObj.name,
        pathway: 'kedinasan',
        prob: 0,
        pct: 0,
        ...classifyChanceBand(0),
        passingGrade: rule.passingGrade,
        effectiveScore: effScore,
        maxCap: rule.maxCap,
        ipiCost: 0,
        factors: factors.slice(0, 3),
        correlationGroup: 'kedinasan',
        blockedReason: fails[0]
      };
    }

    const prob = logisticProb(effScore, rule.passingGrade, KEDINASAN_RULES.logisticK, rule.maxCap, 0.01);
    return {
      school,
      level: 'KULIAH',
      majorId: resolvedMajorId,
      majorName: majorObj.name,
      pathway: 'kedinasan',
      freeTuition: true,
      prob,
      pct: Math.round(prob * 100),
      ...classifyChanceBand(prob),
      passingGrade: rule.passingGrade,
      effectiveScore: effScore,
      maxCap: rule.maxCap,
      ipiCost: 0,
      factors: factors.slice(0, 3),
      correlationGroup: 'kedinasan',
      blockedReason: null
    };
  }

  // ===== LUAR NEGERI (17 NEGARA) =====
  if (isAbroad || pathway === 'luar_negeri_mandiri' || pathway === 'luar_negeri_beasiswa') {
    const isSchol = pathway === 'luar_negeri_beasiswa';
    const rule = getAbroadAdmissionRule(school, isSchol);
    const langs = state.char?.languages || {};
    const langReqs = school.langReq || {};
    let langFail = null;
    let bestLangBonus = 0;
    for (const [lk, minVal] of Object.entries(langReqs)) {
      const cur = Number(langs[lk] || 0);
      bestLangBonus = Math.max(bestLangBonus, cur - minVal);
      if (cur < minVal) {
        langFail = `Bahasa ${lk.replace('_', '/')} ${cur}/${minVal}`;
      }
    }

    let gateFail = langFail;
    if (!isSchol && !gateFail && !opts.skipAbroadFundGate) {
      const gate = evaluateMandiriAbroadGates(state, school, year);
      if (!gate.ok) gateFail = gate.reason;
    }

    const ekskulCount = Array.isArray(state.edu?.ekskulAktif) ? state.edu.ekskulAktif.length : 0;
    const effScore = Math.round(utbkBase * 0.72 + rapor * 1.4 + intel * 0.9 + medals * 15 + Math.max(0, bestLangBonus) * 1.5 + Math.min(20, ekskulCount * 8));
    factors.push(`Holistik ${effScore} vs PG ${rule.passingGrade}`);
    factors.push(isSchol ? 'Beasiswa Penuh (Sangat Ketat)' : 'Jalur Mandiri LN');
    if (gateFail) factors.push(gateFail);

    if (gateFail) {
      return {
        school,
        level: 'KULIAH',
        majorId: resolvedMajorId,
        majorName: majorObj.name,
        pathway: isSchol ? 'luar_negeri_beasiswa' : 'luar_negeri_mandiri',
        prob: 0,
        pct: 0,
        ...classifyChanceBand(0),
        passingGrade: rule.passingGrade,
        effectiveScore: effScore,
        maxCap: rule.maxCap,
        ipiCost: 0,
        factors: factors.slice(0, 3),
        correlationGroup: 'luar_negeri',
        blockedReason: gateFail
      };
    }

    const prob = logisticProb(effScore, rule.passingGrade, ABROAD_ADMISSION_RULES.logisticK, rule.maxCap, 0.01);
    return {
      school,
      level: 'KULIAH',
      majorId: resolvedMajorId,
      majorName: majorObj.name,
      pathway: isSchol ? 'luar_negeri_beasiswa' : 'luar_negeri_mandiri',
      freeTuition: isSchol,
      prob,
      pct: Math.round(prob * 100),
      ...classifyChanceBand(prob),
      passingGrade: rule.passingGrade,
      effectiveScore: effScore,
      maxCap: rule.maxCap,
      ipiCost: 0,
      factors: factors.slice(0, 3),
      correlationGroup: 'luar_negeri',
      blockedReason: null
    };
  }

  // ===== DOMESTIK: SNBP, SNBT, MANDIRI PTN, PTS =====
  const tierRule = getCampusTierRule(school);
  const majRule = getMajorAdmissionRule(resolvedMajorId);
  const baseSnbtPG = tierRule.basePG + majRule.mod;
  const maxCap = majRule.isUltra ? tierRule.ultraMaxCap : tierRule.maxCap;

  if (pathway === 'snbp') {
    const elig = isSnbpEligible(state);
    const pg = baseSnbtPG + CAMPUS_TIER_RULES.snbpPgPremium;
    const effScore = Math.round(rapor * 6.5 + 90 + smaAlumni * 2.5 + Math.min(35, medals * 15) + crossPen);
    const snbpCap = (majRule.isUltra || majRule.isKetat) ? 0.72 : 0.78;
    factors.push(`Rapor ${rapor} (${trackLabel})`);
    if (crossPen < 0) factors.push(`Lintas Jurusan ${crossPen}`);
    else if (smaAlumni > 0) factors.push(`Indeks SMA +${Math.round(smaAlumni * 2.5)}`);

    if (!isPtn) {
      return {
        school, level: 'KULIAH', majorId: resolvedMajorId, majorName: majorObj.name, pathway: 'snbp',
        prob: 0, pct: 0, ...classifyChanceBand(0), ipiCost: 0, factors, correlationGroup: 'snbp', blockedReason: 'SNBP hanya berlaku untuk PTN.'
      };
    }
    if (!elig.eligible) {
      return {
        school, level: 'KULIAH', majorId: resolvedMajorId, majorName: majorObj.name, pathway: 'snbp',
        prob: 0, pct: 0, ...classifyChanceBand(0), passingGrade: pg, effectiveScore: effScore, maxCap: snbpCap,
        ipiCost: 0, factors, correlationGroup: 'snbp', blockedReason: elig.reason
      };
    }

    const prob = logisticProb(effScore, pg, CAMPUS_TIER_RULES.snbpLogisticK, snbpCap, 0.01);
    return {
      school, level: 'KULIAH', majorId: resolvedMajorId, majorName: majorObj.name, pathway: 'snbp',
      prob, pct: Math.round(prob * 100), ...classifyChanceBand(prob),
      passingGrade: pg, effectiveScore: effScore, maxCap: snbpCap, ipiCost: 0,
      factors: factors.slice(0, 3), correlationGroup: 'snbp', blockedReason: null
    };
  }

  const isMandiri = pathway === 'mandiri';
  const pg = isMandiri && isPtn ? baseSnbtPG - CAMPUS_TIER_RULES.mandiriPgDiscount : baseSnbtPG;
  const medalBonus = Math.min(25, medals * 12);
  const effScore = Math.round(utbkBase + medalBonus + crossPen);
  const ipiCost = (isMandiri && isPtn) ? eraCost(computeMandiriIpiCost(school, resolvedMajorId), year) : 0;

  factors.push(`UTBK ${Math.round(utbkBase)} vs PG ${pg}`);
  if (crossPen < 0) factors.push(`Lintas ${trackLabel} (${crossPen})`);
  else factors.push(`Jalur ${trackLabel} (Linier)`);
  if (ipiCost > 0) factors.push(`IPI ${rp(ipiCost)}`);

  const prob = logisticProb(effScore, pg, CAMPUS_TIER_RULES.logisticK, maxCap, 0.01);
  const corrGroup = (pathway === 'snbt' && isPtn)
    ? 'snbt_utbk'
    : (isMandiri && isPtn ? 'mandiri_ptn' : 'pts');

  // Transparansi kecukupan dana Uang Pangkal Mandiri (IPI) + UKT tahun 1
  let costWarning = null;
  if (isMandiri && isPtn && ipiCost > 0) {
    const famBudget = getFamilyYearlyEduBudget(state);
    const liquid = getAdultLiquidForAdmission(state);
    const uktY1 = eraCost(Math.max(0, Number(school.biaya) || 0), year);
    if (famBudget + liquid < uktY1 + ipiCost) {
      costWarning = `Dana kurang untuk UKT + IPI (${rp(uktY1 + ipiCost)})`;
    }
  }

  return {
    school,
    level: 'KULIAH',
    majorId: resolvedMajorId,
    majorName: majorObj.name,
    pathway: isPts && !isMandiri ? 'pts' : pathway,
    prob,
    pct: Math.round(prob * 100),
    ...classifyChanceBand(prob),
    passingGrade: pg,
    effectiveScore: effScore,
    maxCap,
    ipiCost,
    costWarning,
    factors: factors.slice(0, 3),
    correlationGroup: corrGroup,
    blockedReason: null
  };
}

// Anti-Exploit Correlated Combined Probability
export function computeCombinedChance(evaluatedSlots) {
  const active = (evaluatedSlots || []).filter((s) => s && (s.prob || 0) > 0 && !s.blockedReason);
  if (!active.length) {
    return { prob: 0, pct: 0, ...classifyChanceBand(0), note: 'Belum ada pilihan aktif yang memenuhi syarat.' };
  }

  const snbtProbs = active.filter((s) => s.correlationGroup === 'snbt_utbk').map((s) => s.prob).sort((a, b) => b - a);
  const mandiriProbs = active.filter((s) => s.correlationGroup === 'mandiri_ptn').map((s) => s.prob).sort((a, b) => b - a);
  const smaTestProbs = active.filter((s) => s.correlationGroup === 'sma_test').map((s) => s.prob).sort((a, b) => b - a);
  const indepProbs = active.filter((s) => !['snbt_utbk', 'mandiri_ptn', 'sma_test', 'locked'].includes(s.correlationGroup)).map((s) => s.prob);

  const pSnbt = snbtProbs.length
    ? snbtProbs.slice(1).reduce((acc, p) => acc + 0.08 * Math.min(acc, p) * (1 - acc), snbtProbs[0])
    : 0;
  const pMandiri = mandiriProbs.length ? mandiriProbs[0] : 0;

  let pPtnTest = 0;
  if (pSnbt > 0 && pMandiri > 0) {
    // 70% korelasi ke skor UTBK yang sama
    pPtnTest = clampFloat(pSnbt + (1 - pSnbt) * (0.30 * pMandiri) + 0.70 * Math.max(0, pMandiri - pSnbt) * (1 - pSnbt), 0, 0.98);
  } else {
    pPtnTest = Math.max(pSnbt, pMandiri);
  }

  const pSmaTest = smaTestProbs.length
    ? smaTestProbs.slice(1).reduce((acc, p) => acc + 0.12 * Math.min(acc, p) * (1 - acc), smaTestProbs[0])
    : 0;

  let pTotal = 0;
  const combineIndep = (p) => { pTotal = 1 - (1 - pTotal) * (1 - clampFloat(p, 0, 0.99)); };
  if (pPtnTest > 0) combineIndep(pPtnTest);
  if (pSmaTest > 0) combineIndep(pSmaTest);
  for (const p of indepProbs) combineIndep(p);
  pTotal = clampFloat(pTotal, 0, 0.99);

  const note = snbtProbs.length >= 2
    ? 'SNBT 1 & 2 memakai skor UTBK yang sama (berkorelasi tinggi, bukan lempar dadu bebas).'
    : (pSnbt > 0 && pMandiri > 0)
      ? 'Mandiri PTN berkorelasi 70% dengan skor tes yang sama.'
      : 'Menggabungkan jalur tes dan jalur independen secara realistis.';

  return {
    prob: pTotal,
    pct: Math.round(pTotal * 100),
    ...classifyChanceBand(pTotal),
    note
  };
}

export function validateCollegeFormSlots(state, slots = {}) {
  const errors = [];
  const snbt1 = slots.snbt1 || null;
  const snbt2 = slots.snbt2 || null;
  const mandiri = slots.mandiri || null;
  const abroad = slots.luar_negeri || null;

  const year = currentYear(state);
  const unis = getSchoolsForLevel('KULIAH', year, state.char?.cityId);
  const findUni = (id) => unis.find((u) => u.id === id) || null;
  const snbpLocked = isSnbpLockedPtn(state);

  const checkMajor = (u, majorId, label) => {
    const allowed = getAllowedMajorsForUniversity(u);
    if (majorId && !allowed.some((m) => m.id === majorId)) {
      errors.push(`${label}: prodi tidak tersedia di ${u.name}.`);
    }
  };

  for (const [k, s] of [['SNBT 1', snbt1], ['SNBT 2', snbt2]]) {
    if (!s || !s.schoolId) continue;
    const u = findUni(s.schoolId);
    if (!u || !isDomesticPtn(u)) errors.push(`${k}: wajib memilih PTN dalam negeri.`);
    else checkMajor(u, s.majorId, k);
    if (snbpLocked) errors.push(`${k}: terkunci aturan SNPMB (sempat menolak SNBP).`);
  }

  if (snbt1?.schoolId && snbt2?.schoolId && snbt1.schoolId === snbt2.schoolId && snbt1.majorId === snbt2.majorId) {
    errors.push('SNBT 1 & SNBT 2 tidak boleh memilih kombinasi kampus & prodi yang sama.');
  }

  if (mandiri?.schoolId) {
    const u = findUni(mandiri.schoolId);
    if (!u || u.isAbroad || u.group === 'ikatan_dinas' || u.jenis === 'kedinasan') {
      errors.push('Mandiri: pilih PTN Mandiri atau PTS dalam negeri.');
    } else {
      if (isDomesticPtn(u) && snbpLocked) {
        errors.push('Mandiri PTN terkunci aturan SNPMB (pilih PTS sebagai alternatif).');
      }
      checkMajor(u, mandiri.majorId, 'Mandiri');
    }
  }

  if (abroad?.schoolId) {
    const u = findUni(abroad.schoolId);
    if (!u || !u.isAbroad) {
      errors.push('Luar Negeri: wajib memilih kampus dari 17 negara LN.');
    } else {
      checkMajor(u, abroad.majorId, 'Luar Negeri');
      const langs = state.char?.languages || {};
      for (const [lk, minVal] of Object.entries(u.langReq || {})) {
        if (Number(langs[lk] || 0) < minVal) {
          errors.push(`Luar Negeri (${u.name}): butuh bahasa ${lk.replace('_', '/')} ≥ ${minVal}.`);
        }
      }
      if (abroad.pathway !== 'luar_negeri_beasiswa') {
        const g = evaluateMandiriAbroadGates(state, u, year);
        if (!g.ok) errors.push(`Luar Negeri Mandiri: ${g.reason}`);
      }
    }
  }

  if (!snbt1?.schoolId && !snbt2?.schoolId && !mandiri?.schoolId && !abroad?.schoolId) {
    errors.push('Isi minimal 1 pilihan kampus pada formulir.');
  }

  return { ok: errors.length === 0, errors };
}

export function findLocalSafetyNetSma(state) {
  const year = currentYear(state);
  const list = getSchoolsForLevel('SMA', year, state.char?.cityId);
  const local = list.filter((s) => !s.isAbroad && isSchoolAtOriginCity(state, s));
  const localNegeri = local.find((s) => s.schoolType === 'negeri' && (s.tier || 3) >= 2 && s.biaya === 0)
    || local.find((s) => s.schoolType === 'smk' && s.biaya === 0)
    || local.find((s) => s.biaya === 0)
    || local[0]
    || list.find((s) => !s.isAbroad && s.biaya === 0)
    || list[0];
  return localNegeri;
}

export function evaluateMultiSlotAdmission(state, slots = [], { level = 'KULIAH', sharedShiftOverride = null } = {}) {
  const rng = getRng(state);
  const sharedZ = sharedShiftOverride !== null ? Number(sharedShiftOverride) : drawStandardNormal(rng);
  const sharedU = normalCdf(sharedZ);
  const indepZ = drawStandardNormal(rng);
  const zMandiri = 0.70 * sharedZ + Math.sqrt(1 - 0.70 * 0.70) * indepZ;
  const uMandiri = normalCdf(zMandiri);

  if (level === 'SMA') {
    const outcomes = [];
    let acceptedOffer = null;
    for (let i = 0; i < slots.length; i++) {
      const ev = slots[i];
      if (!ev || !ev.school) continue;
      if (acceptedOffer) {
        outcomes.push({ ...ev, passed: false, skipped: true });
        continue;
      }
      if (ev.blockedReason || ev.prob <= 0) {
        outcomes.push({ ...ev, passed: false });
        continue;
      }
      const roll = ev.correlationGroup === 'sma_test'
        ? clampFloat(sharedU + (i - 1) * 0.015, 0.001, 0.999)
        : rng.next();
      const passed = roll <= ev.prob;
      outcomes.push({ ...ev, roll, passed });
      if (passed) {
        const scholTrack = ev.eligibleScholarshipTrack || pickEligibleScholarshipTrack(ev.evalInfo, ev.school);
        acceptedOffer = {
          level: 'SMA',
          school: ev.school,
          majorId: null,
          pathway: 'spmb',
          label: `Pilihan ${i + 1}`,
          ipiCost: 0,
          trackId: scholTrack?.id || null,
          freeTuition: Boolean(scholTrack?.freeTuition),
          freeBoarding: Boolean(scholTrack?.coversBoarding),
          scholarshipLabel: scholTrack?.label || null
        };
      }
    }

    let usedSafetyNet = false;
    if (!acceptedOffer) {
      const safetySchool = findLocalSafetyNetSma(state);
      usedSafetyNet = true;
      acceptedOffer = {
        level: 'SMA',
        school: safetySchool,
        majorId: null,
        pathway: 'zonasi_aman',
        label: 'Jaring Pengaman Zonasi Lokal',
        ipiCost: 0
      };
    }

    return { level: 'SMA', outcomes, acceptedOffer, usedSafetyNet };
  }

  // KULIAH
  const outcomes = [];
  const acceptedOffers = [];
  let snbtWon = false;

  for (let i = 0; i < slots.length; i++) {
    const ev = slots[i];
    if (!ev || !ev.school) continue;
    if (ev.correlationGroup === 'snbt_utbk' && snbtWon) {
      outcomes.push({ ...ev, passed: false, skipped: true });
      continue;
    }
    if (ev.blockedReason || ev.prob <= 0) {
      outcomes.push({ ...ev, passed: false });
      continue;
    }
    let roll;
    if (ev.correlationGroup === 'snbt_utbk') {
      roll = clampFloat(sharedU + (i * 0.01), 0.001, 0.999);
    } else if (ev.correlationGroup === 'mandiri_ptn') {
      roll = uMandiri;
    } else {
      roll = rng.next();
    }
    const passed = roll <= ev.prob;
    outcomes.push({ ...ev, roll, passed });
    if (passed) {
      if (ev.correlationGroup === 'snbt_utbk') snbtWon = true;
      const colEval = evaluateSchoolAdmission(state, 'KULIAH', ev.school);
      let scholTrack = null;
      if (!ev.freeTuition && ev.pathway !== 'mandiri' && !(ev.ipiCost > 0)) {
        if (colEval.shortfallYear1 > 0 || colEval.selfPerYearNeed > 0 || colEval.hasActiveScholarship) {
          scholTrack = pickEligibleScholarshipTrack(colEval, ev.school);
        }
      }
      acceptedOffers.push({
        level: 'KULIAH',
        school: ev.school,
        majorId: ev.majorId,
        majorName: ev.majorName,
        pathway: ev.pathway,
        trackId: ev.trackId || scholTrack?.id || null,
        freeTuition: Boolean(ev.freeTuition || colEval.hasActiveScholarship || scholTrack?.freeTuition),
        freeBoarding: Boolean(ev.freeBoarding || colEval.hasBoardingScholarship || scholTrack?.coversBoarding),
        scholarshipLabel: ev.scholarshipLabel || scholTrack?.label || (colEval.hasActiveScholarship ? state.edu?.beasiswa?.nama : null) || null,
        ipiCost: ev.ipiCost || 0,
        label: `${ev.pathway.replace(/_/g, ' ').toUpperCase()} — ${ev.school.name}`
      });
    }
  }

  state.edu.lastAdmissionOffers = acceptedOffers.map((o) => ({ schoolId: o.school.id, majorId: o.majorId, pathway: o.pathway, ipiCost: o.ipiCost }));
  return { level: 'KULIAH', outcomes, acceptedOffers };
}

export function runSnbpSelection(state, school, majorId) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const elig = isSnbpEligible(state);
  if (!elig.eligible) return { ok: false, msg: elig.reason };
  const chance = evaluateCollegeChance(state, school, majorId, 'snbp');
  if (chance.blockedReason) return { ok: false, msg: chance.blockedReason };
  const age = Math.round(state.char?.age || 0);
  state.edu.snbpTriedAge = age;
  const rng = getRng(state);
  const passed = rng.next() <= chance.prob;
  if (passed) {
    state.edu.snbpAccepted = { schoolId: school.id, majorId: chance.majorId, majorName: chance.majorName, schoolName: school.name };
    const snbpEval = evaluateSchoolAdmission(state, 'KULIAH', school);
    const snbpSchol = (snbpEval.shortfallYear1 > 0 || snbpEval.selfPerYearNeed > 0 || snbpEval.hasActiveScholarship)
      ? pickEligibleScholarshipTrack(snbpEval, school)
      : null;
    addLog(state, `Kabar gembira! Di usia ${age} tahun aku LOLOS jalur SNBP di ${school.name} (${chance.majorName}).`, { tone: 'good' });
    return {
      ok: true,
      passed: true,
      chance,
      offer: {
        level: 'KULIAH',
        school,
        majorId: chance.majorId,
        majorName: chance.majorName,
        pathway: 'snbp',
        trackId: snbpSchol?.id || null,
        freeTuition: Boolean(snbpEval.hasActiveScholarship || snbpSchol?.freeTuition),
        freeBoarding: Boolean(snbpEval.hasBoardingScholarship || snbpSchol?.coversBoarding),
        scholarshipLabel: snbpSchol?.label || (snbpEval.hasActiveScholarship ? state.edu?.beasiswa?.nama : null) || null,
        ipiCost: 0,
        label: `SNBP — ${school.name}`
      }
    };
  }
  addLog(state, `Usia ${age} tahun: aku belum lolos seleksi SNBP di ${school.name} (peluang ${chance.pct}%). Lanjut ke UTBK!`, { tone: 'warn' });
  return { ok: true, passed: false, chance, offer: null };
}

export function rejectSnbpOffer(state) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const age = Math.round(state.char?.age || 0);
  state.edu.snbpAccepted = null;
  state.edu.snbpLockedPtnAge = age;
  addLog(state, `Di usia ${age} tahun aku menolak kelulusan SNBP. Sesuai aturan SNPMB, jalur SNBT & Mandiri PTN otomatis terkunci di usia ini.`, { tone: 'warn' });
  return { ok: true, lockedAge: age, msg: 'Tawaran SNBP dilepas — SNBT & Mandiri PTN terkunci di usia ini (PTS, LN, Kedinasan & Kerja tetap terbuka).' };
}

export function runKedinasanSelection(state, school, majorId) {
  ensureEduState(state);
  ensureAdmissionFields(state);
  const gate = canAttemptKedinasan(state);
  if (!gate.ok) return { ok: false, msg: gate.reason };
  const chance = evaluateCollegeChance(state, school, majorId, 'kedinasan');
  const age = Math.round(state.char?.age || 0);
  state.edu.kedinasanAttemptAge = age;
  if (chance.blockedReason) {
    addLog(state, `Usia ${age} tahun: gagal syarat seleksi ${school.name} (${chance.blockedReason}).`, { tone: 'warn' });
    return { ok: true, passed: false, chance, offer: null, fallbackToCrossroads: true };
  }
  const rng = getRng(state);
  const passed = rng.next() <= chance.prob;
  if (passed) {
    addLog(state, `Luar biasa! Di usia ${age} tahun aku LOLOS seleksi ${school.name} (${chance.majorName})!`, { tone: 'good' });
    return {
      ok: true,
      passed: true,
      chance,
      offer: {
        level: 'KULIAH',
        school,
        majorId: chance.majorId,
        majorName: chance.majorName,
        pathway: 'kedinasan',
        freeTuition: true,
        freeBoarding: school.housingMode === 'boarding_mandatory',
        ipiCost: 0,
        label: `Kedinasan — ${school.name}`
      },
      fallbackToCrossroads: false
    };
  }
  addLog(state, `Usia ${age} tahun: belum lolos seleksi ${school.name} (peluang ${chance.pct}%). Masih ada jalur cadangan.`, { tone: 'warn' });
  return { ok: true, passed: false, chance, offer: null, fallbackToCrossroads: true };
}

// Lock-in #5: Seluruh penerimaan dari formulir baru WAJIB melewati pintu terpusat enrollInstitution
export function enrollFromAdmissionOffer(state, offer, { housingId = null, deferHousing = false } = {}) {
  if (!offer || !offer.school) return { ok: false, msg: 'Tawaran seleksi tidak valid.' };
  const isAbroad = Boolean(offer.school.isAbroad);
  const level = offer.level || 'KULIAH';
  const resolved = resolveOfferScholarshipPreview(state, offer);
  const trackId = resolved.trackId;
  const freeTuition = resolved.freeTuition;
  const freeBoarding = resolved.freeBoarding;

  const res = enrollInstitution(
    state,
    level,
    offer.school.id,
    offer.majorId || null,
    trackId,
    {
      bypassSelection: true,
      chargeFees: true,
      ipiCost: Math.max(0, Math.round(Number(offer.ipiCost) || 0)),
      freeTuition,
      freeBoarding,
      housingId: housingId || null,
      deferHousing: Boolean(deferHousing),
      degreeLevel: offer.school.jenis === 'kedinasan' ? 'Kedinasan' : 'S1',
      durationYears: 4
    }
  );
  if (res?.ok && offer.pathway === 'snbp') {
    state.edu.snbpAccepted = null;
  }
  if (res?.ok && isAbroad) {
    const cityTxt = offer.school.country || 'Luar Negeri';
    addLog(state, `Visa studi ${cityTxt} dan status mahasiswa luar negeri aktif sejak semester 1.`, { tone: 'good' });
  }
  return res;
}

export function getEstimatedHousingCostForOffer(state, school, housingId = 'kos_standar') {
  if (!school || school.isAbroad) return getAbroadLivingCostYearly(school, currentYear(state));
  return computeHousingCostYearly(school, housingId, resolveSchoolCityId(state, school));
}

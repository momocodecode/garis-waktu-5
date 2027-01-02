import {
  ADULT_JOBS, STATE_TRACKS, TEEN_JOBS, FREELANCE_GIGS,
  BUSINESS_CATALOG, BUSINESS_STRATEGIES, BUSINESS_ANNUAL_EVENTS,
  CERTIFICATIONS, PROMO_QUIZ_BANK, INTERVIEW_QUESTIONS,
  COWORKER_TRAITS, VEHICLES, PROPERTIES
} from '../data/career-assets-data.js?v=v45';
import { getCity, getEraInfo, eraCost, rp } from '../data/eras.js?v=v45';
import { pickRandomName } from '../data/names.js?v=v45';
import { clamp, clampFloat, getRng, makeUniqueId } from './rng.js?v=v45';
import { addLog, setStage } from './journal.js?v=v45';
import {
  currentYear, getQuotaCount, bumpQuota, canParentsSupport,
  getParents, applyStatDelta, buildParentRefusal, isGoodPersonality,
  checkRepeatInteractionAnger, isBothAdults, isInPrison, reconcileSharedNpcs,
  applyPrisonConsequences, addLegalGrievance
} from './rules.js?v=v45';
import { processPayment } from './funding.js?v=v45';
import { addIncome, spendMoney, spendLiquidMoney, getLiquidFunds, openBankAccount, depositToBank, ensureMarketState, getMarketPortfolioSummary, getGoldUnitPrice, coverShortfallFromAdultBank } from './finance-engine.js?v=v45';
import { IDX_STOCKS_CATALOG, CRYPTO_COINS_CATALOG, MARKET_NEWS_TEMPLATES } from '../data/finance-data.js?v=v45';
import { hasSim, getSimMeta, checkSkckEligibility } from './license-engine.js?v=v45';
import { markActivityDone } from './lifestyle-decay.js?v=v45';
import { createAvatar } from './state.js?v=v45';
import { getActiveTraitEffects } from './causal-engine.js?v=v45';
import { ensureWeeklySchedule } from './schedule-engine.js?v=v45';
import { getCrossSectionModifiers } from './systemic-logic.js?v=v45';
import { takeLoanProduct, payLoanInstallment, createInstallmentLoan, canApproveOfficialCredit, ensureCreditState } from './credit-pinjol-engine.js?v=v45';
import { getSlikMeta } from '../data/assets-shop-data.js?v=v45';
import { isDoxxedActive, syncSocialMediaState, isFormalJobForBpjsTk, registerNpwpCoretax, claimJhtBalance } from './wni-adult-engine.js?v=v45';
import { performRoleRelAction } from './relationship-engine.js?v=v45';
import {
  ABROAD_JOBS, ABROAD_PART_TIME_JOBS, getAbroadEconomyProfile, checkAbroadLanguageReq, pickInternationalName
} from '../data/abroad-jobs-data.js?v=v45';
import {
  ensureAbroadEduFields, isCharacterAbroad, applyLpdpPermitOrExemption, setActiveVisa
} from './abroad-engine.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import {
  evaluateJobAcademicRules, hasDegreeLevel, hasMajorInHistory, hasProfessionCredential,
  FREELANCE_ACADEMIC_RULES, BUSINESS_DEGREE_BONUSES
} from '../data/degree-career-rules.js?v=v45';
import { syncCareerOnJobStart, ensureWorkProgressionState, getPromotionOverview } from './work-events-engine.js?v=v45';

export function evaluateJobAcademicEligibility(state, job) {
  return evaluateJobAcademicRules(state, job);
}

const EDU_RANK = {
  'Belum Ada': 0, 'SD': 1, 'SD/MI': 1, 'SMP': 2, 'SMP/MTs': 2,
  'SMA': 3, 'SMK': 3, 'SMA/MA': 3, 'D3': 3.5, 'S1': 4, 'Kedinasan': 4, 'Profesi': 5, 'S2': 5, 'S3': 6
};

export function getEduRank(label) {
  if (!label) return 0;
  if (EDU_RANK[label] !== undefined) return EDU_RANK[label];
  const s = String(label);
  if (s.includes('S3') || s.includes('Doktor') || s.includes('Ph.D')) return 6;
  if (s.includes('S2') || s.includes('Magister') || s.includes('Master')) return 5;
  if (s.includes('Profesi')) return 5;
  if (s.includes('S1') || s.includes('Kedinasan') || s.includes('Sarjana')) return 4;
  if (s.includes('D3') || s.includes('Diploma')) return 3.5;
  if (s.includes('SMA') || s.includes('SMK') || s.includes('MA')) return 3;
  if (s.includes('SMP') || s.includes('MTs')) return 2;
  if (s.includes('SD') || s.includes('MI')) return 1;
  return 0;
}

export function pickHigherEduLevel(currentLevel, candidateLevel) {
  return getEduRank(candidateLevel) >= getEduRank(currentLevel) ? candidateLevel : currentLevel;
}

export function hasS1OrHigher(state) {
  const ijazah = state?.edu?.ijazahTertinggi || '';
  if (getEduRank(ijazah) >= 4) return true;
  const list = state?.edu?.ijazahList || [];
  return list.some((x) => getEduRank(x) >= 4);
}

export function hasEduLevel(state, req) {
  if (!req) return true;
  const cur = getEduRank(state?.edu?.ijazahTertinggi);
  const need = getEduRank(req);
  return cur >= need;
}

export function getCareerStatusLabel(state) {
  if (state.char.age < 12) return 'Terkunci (<12 th)';
  if (state.career.retired) return 'Pensiunan';
  if (state.career.isAsn) return state.career.asnProbation ? 'CPNS (Percobaan 80%)' : `ASN (${state.career.isAsn.toUpperCase()})`;
  if (state.career.isMil) return `Dinas ${state.career.isMil}`;
  if (state.career.isPolitik) return 'Pejabat Publik';
  if (state.career.jobId) return 'Karyawan Penuh';
  if (state.career.businesses?.length) return 'Pengusaha UMKM';
  if (state.career.partTime) return 'Paruh Waktu';
  return state.char.age < 18 ? 'Pelajar' : 'Pencari Kerja';
}

export function generateCoworkers(state, companyName, isMil = false, opts = {}) {
  const rng = getRng(state);
  const year = currentYear(state);
  const useIntl = Boolean(opts.isAbroadJob || isCharacterAbroad(state));
  const country = opts.country || state.char?.country || '';
  const roles = isMil
    ? [
      { role: 'Atasan', job: 'Komandan Satuan', isBoss: true },
      { role: 'Senior', job: 'Perwira Senior' },
      { role: 'Sejawat', job: 'Rekan Regu' },
      { role: 'Sejawat', job: 'Rekan Regu' },
      { role: 'Junior', job: 'Anggota Muda' }
    ]
    : useIntl
      ? [
        { role: 'Atasan', job: 'Team Lead / Manager', isBoss: true },
        { role: 'Senior', job: 'Senior Specialist' },
        { role: 'Sejawat', job: 'Colleague' },
        { role: 'Sejawat', job: 'Colleague' },
        { role: 'Junior', job: 'Junior Associate' },
        { role: 'Admin/OB', job: 'Operations Coordinator' }
      ]
      : [
        { role: 'Atasan', job: 'Kepala Divisi / Bos', isBoss: true },
        { role: 'Senior', job: 'Senior Spesialis' },
        { role: 'Sejawat', job: 'Rekan Satu Tim' },
        { role: 'Sejawat', job: 'Rekan Satu Tim' },
        { role: 'Junior', job: 'Staf Junior' },
        { role: 'Admin/OB', job: 'Admin / Operasional' }
      ];

  return roles.map((r, i) => {
    const g = rng.chance(0.5) ? 'L' : 'P';
    const age = r.isBoss ? rng.int(34, 54) : r.role === 'Senior' ? rng.int(29, 46) : rng.int(21, 35);
    return {
      id: makeUniqueId('cw'),
      name: useIntl ? pickInternationalName(rng, g, country) : pickRandomName(rng, g, year - age),
      gender: g,
      role: r.role,
      group: 'coworkers',
      inRelasi: false,
      job: r.job,
      company: companyName,
      isBoss: Boolean(r.isBoss),
      age,
      alive: true,
      trait: rng.pick(COWORKER_TRAITS),
      professionalism: rng.int(40, 96),
      craziness: rng.int(10, 80),
      closeness: r.isBoss ? rng.int(48, 68) : rng.int(42, 72),
      trust: rng.int(45, 70),
      respect: rng.int(45, 72),
      utangBudi: 0,
      stress: rng.int(20, 60),
      avatar: createAvatar(rng, g),
      memories: []
    };
  });
}

export function getAvailableJobsForState(state) {
  if (isCharacterAbroad(state)) return ABROAD_JOBS;
  return [...ADULT_JOBS, ...STATE_TRACKS];
}

function getAllFullJobs() {
  return [...ADULT_JOBS, ...STATE_TRACKS, ...ABROAD_JOBS];
}

// Validate job eligibility & return interview modal before hiring!
export function initiateJobApplication(state, jobId) {
  ensureAbroadEduFields(state);
  const year = currentYear(state);
  const age = state.char.age;

  if (age < 18) return { ok: false, msg: 'Lowongan penuh waktu & jalur negara baru terbuka usia 18+ tahun.' };
  if (isInPrison(state)) return { ok: false, msg: 'Sedang menjalani masa tahanan.' };
  if ((state.quotas.jobApply || 0) >= 3) return { ok: false, msg: 'Batas maksimal 3 lamaran kerja per tahun sudah habis.' };

  const job = getAllFullJobs().find((j) => j.id === jobId);
  if (!job) return { ok: false, msg: 'Lowongan tidak ditemukan.' };
  const inIndonesia = !isCharacterAbroad(state);
  if (inIndonesia && !state.char.licenses?.ktp) {
    return { ok: false, msg: 'Wajib memiliki KTP terlebih dahulu untuk melamar pekerjaan apa pun (urus di Aktivitas → Lisensi).' };
  }
  if (!inIndonesia && !job.isAbroadJob) {
    return { ok: false, msg: 'Lowongan kerja domestik Indonesia hanya tersedia selama berdomisili di Indonesia.' };
  }
  if (inIndonesia && job.isAbroadJob && !job.isRemote) {
    return { ok: false, msg: 'Lowongan luar negeri ini hanya tersedia saat berdomisili di luar negeri.' };
  }
  if (job.isAbroadJob && !inIndonesia) {
    const langRes = checkAbroadLanguageReq(state, job);
    if (!langRes.ok) return { ok: false, msg: langRes.missingLabel };
    const visa = state.char.visa;
    const rule = getCountryRule(state.char.country);
    // Lock #3: Blokir kerja/sponsor AS selama kewajiban pulang J-1 (homeResidency2Y) belum lunas
    if (!job.isRemote && rule?.id === 'us' && visa?.homeResidency2Y) {
      return {
        ok: false,
        msg: `Ditolak: visa J-1 Fulbright mewajibkan pulang & menetap di Indonesia (${visa.homeResidencyYearsLeft || 2} th tersisa) sebelum bekerja di AS.`
      };
    }
    if (!job.isRemote && visa?.category === 'student' && !job.partTimeAllowed) {
      // Tetap izinkan melamar jika siap lulus / sponsor, tetapi beri batasan bila negara melarang kerja penuh saat kuliah
    }
    if (!job.isRemote && (visa?.violationCount || 0) >= 4) {
      return {
        ok: false,
        msg: `Ditolak imigrasi: catatan pelanggaran visa terlalu banyak (${visa.violationCount}×).`
      };
    }
  }
  if (job.isAbroadJob && job.minIntel && (state.char.stats?.kecerdasan || 0) < job.minIntel) {
    return { ok: false, msg: `Membutuhkan Kecerdasan minimal ${job.minIntel}.` };
  }
  if (state.career.blacklist?.includes(job.id)) {
    return { ok: false, msg: `Ditolak otomatis: namamu masuk Daftar Hitam di ${job.company || job.title}.` };
  }
  const isAsnBumnJob = Boolean(
    job.isAsn || job.sector === 'asn' || job.sector === 'bumn'
    || job.cat === 'asn' || job.cat === 'bumn'
    || /\b(ASN|PNS|CPNS|PPPK|BUMN)\b/i.test(`${job.title || ''} ${job.company || ''} ${job.sector || ''}`)
  );
  if (isAsnBumnJob && state.career.blacklist?.includes('asn_bumn')) {
    return { ok: false, msg: 'Ditolak otomatis: namamu masuk daftar hitam ASN/BUMN akibat pelanggaran ikatan dinas.' };
  }
  const isStateUniformJob = Boolean(job.isAsn || job.isMil);
  if (state.career.retired && isStateUniformJob) {
    return { ok: false, msg: 'Pensiunan PNS tidak dapat mendaftar ulang formasi ASN/CPNS/PPPK/TNI/Polri. Pilih sektor swasta, UMKM, konsultan, atau freelance.' };
  }
  const effectiveMaxAge = job.maxAge ?? (state.career.retired && !isStateUniformJob ? 70 : null);
  if (job.minAge && age < job.minAge) return { ok: false, msg: `Usia minimal ${job.minAge} tahun.` };
  if (effectiveMaxAge && age > effectiveMaxAge) return { ok: false, msg: `Batas usia maksimal ${effectiveMaxAge} tahun.` };
  if (job.reqEdu && !hasEduLevel(state, job.reqEdu) && !hasDegreeLevel(state, job.reqEdu)) {
    const acadFail = evaluateJobAcademicEligibility(state, job);
    return { ok: false, msg: !acadFail.ok && acadFail.reason ? acadFail.reason : `Syarat ijazah minimal ${job.reqEdu}.`, needsAdaptation: acadFail.needsAdaptation || null };
  }
  const acadElig = evaluateJobAcademicEligibility(state, job);
  if (!acadElig.ok) {
    return { ok: false, msg: acadElig.reason || 'Latar belakang gelar/jurusan belum memenuhi syarat lowongan ini.', needsAdaptation: acadElig.needsAdaptation || null };
  }
  if (job.reqCert && !state.career.certifications?.includes(job.reqCert)) {
    const certObj = CERTIFICATIONS.find((c) => c.id === job.reqCert);
    return { ok: false, msg: `Wajib memiliki ${certObj?.name || job.reqCert} (ambil di menu Pelatihan/Sertifikasi).` };
  }
  if (job.skckClean) {
    if (!state.char.skckClean) return { ok: false, msg: 'Ditolak karena catatan SKCK tidak bersih.' };
    const inIndonesia = !state.char?.country || state.char.country === 'Indonesia';
    if (inIndonesia && !job.isAbroadJob) {
      const skckElig = checkSkckEligibility(state);
      if (!skckElig.ok) return { ok: false, msg: skckElig.reason };
    }
  }
  if (job.reqSim && !hasSim(state, job.reqSim)) return { ok: false, msg: `Wajib memiliki ${getSimMeta(job.reqSim)?.label || 'SIM ' + job.reqSim} untuk pekerjaan ini.` };
  if (job.reqSimC && !hasSim(state, 'C')) return { ok: false, msg: 'Wajib memiliki SIM C.' };
  if (job.reqMotor && !state.finance.vehicles.some((v) => v.type === 'motor')) return { ok: false, msg: 'Wajib memiliki sepeda motor.' };
  if (job.minAtlet && state.char.hidden.atletisme < job.minAtlet) return { ok: false, msg: `Tes fisik membutuhkan Atletisme minimal ${job.minAtlet}%.` };
  if (job.minRepKampung && state.char.reputation.kampung < job.minRepKampung) return { ok: false, msg: `Butuh Reputasi Kampung minimal ${job.minRepKampung}%.` };
  if (job.modal) {
    const modCost = eraCost(job.modal, year);
    if (state.finance.cash < modCost) return { ok: false, msg: `Kas tidak cukup untuk dana kampanye (butuh ${rp(modCost)}, kurang ${rp(modCost - state.finance.cash)}).` };
  }

  const rng = getRng(state);
  const interviewSector = resolveInterviewSector(job);
  const sectorQs = INTERVIEW_QUESTIONS.filter((item) => item.sector === interviewSector);
  const fallbackQs = INTERVIEW_QUESTIONS.filter((item) => item.sector === 'umum');
  const pool = sectorQs.length ? sectorQs : (fallbackQs.length ? fallbackQs : INTERVIEW_QUESTIONS);
  const nonRepeat = pool.length > 1 && state.career?.lastInterviewQ
    ? pool.filter((item) => item.q !== state.career.lastInterviewQ)
    : pool;
  const q = rng.pick(nonRepeat.length ? nonRepeat : pool);
  if (state.career) state.career.lastInterviewQ = q.q;
  const preview = estimateJobInterviewPassChance(state, job.id);
  return {
    ok: true,
    openModal: 'job_interview',
    jobId: job.id,
    interviewSector,
    question: q,
    interviewPreview: preview
  };
}

export function resolveInterviewSector(job) {
  if (!job) return 'umum';
  if (job.isMil) return 'tni_polri';
  if (job.isAsn) return 'asn';
  const hay = `${job.sector || ''} ${job.id || ''} ${job.title || ''} ${job.company || ''} ${job.cat || ''}`.toLowerCase();
  if (/(tni|polri|militer|perwira|bintara|polisi|tentara)/.test(hay)) return 'tni_polri';
  if (/(asn|pns|cpns|pppk|publik|birokrat|kementerian|pemda)/.test(hay)) return 'asn';
  if (/(medis|dokter|perawat|bidan|apoteker|klinik|rumah sakit|kesehatan|psikolog)/.test(hay)) return 'medis';
  if (/(pendidikan|guru|dosen|akademik|pengajar|sekolah|kampus)/.test(hay)) return 'pendidikan';
  if (/(hukum|advokat|pengacara|jaksa|hakim|notaris|legal|paralegal)/.test(hay)) return 'hukum';
  if (/(media|kreatif|desain|jurnalis|konten|musisi|artis|hiburan|komunikasi|marketing)/.test(hay)) return 'media';
  if (/(kuliner|koki|chef|barista|restoran|bakery|f&b|hospitality|bar|kopi)/.test(hay)) return 'kuliner';
  if (/(teknik|swe|software|programmer|developer|engineer|data|cloud|remote|\bit\b|tech|teknologi|pilot|pelaut|maritim|kapal|penerbang)/.test(hay)) return 'teknik';
  if (/(korporat|bank|keuangan|akuntan|auditor|manajer|eksekutif|konsultan|hrd|sales|bisnis)/.test(hay)) return 'korporat';
  return 'umum';
}

export function getCertificationCareerBonus(state, jobOrSector) {
  const certs = Array.isArray(state?.career?.certifications) ? state.career.certifications : [];
  if (!certs.length || !jobOrSector) {
    return { chanceBonus: 0, promoBonus: 0, salaryMult: 1.0, freelanceMult: 1.0, labels: [] };
  }
  const keyText = typeof jobOrSector === 'string'
    ? jobOrSector.toLowerCase()
    : `${jobOrSector.id || ''} ${jobOrSector.title || ''} ${jobOrSector.sector || ''} ${jobOrSector.cat || ''} ${jobOrSector.quizCat || ''}`.toLowerCase();
  const isAsn = typeof jobOrSector === 'object' && Boolean(jobOrSector.isAsn);
  const isMil = typeof jobOrSector === 'object' && Boolean(jobOrSector.isMil);

  let chanceBonus = 0;
  let promoBonus = 0;
  let salaryMult = 1.0;
  let freelanceMult = 1.0;
  const labels = [];

  if (certs.includes('diklatpim') && (isAsn || /(asn|pns|cpns|pppk|publik|eselon|birokrat)/.test(keyText))) {
    promoBonus += 0.18;
    chanceBonus += 0.06;
    labels.push('Diklatpim ASN (+18% promosi)');
  }
  if (certs.includes('seskoad') && (isMil || /(tni|polri|militer|perwira|komandan|bintara)/.test(keyText))) {
    promoBonus += 0.18;
    chanceBonus += 0.06;
    labels.push('Seskoad/Sespim (+18% promosi)');
  }
  if (certs.includes('pkpa') && /(advokat|hukum|pengacara|jaksa|hakim|notaris|legal|fl_konsultasi_hukum)/.test(keyText)) {
    chanceBonus += 0.14;
    promoBonus += 0.14;
    freelanceMult = Math.max(freelanceMult, 1.18);
    labels.push('PKPA Advokat (+14% seleksi/promosi)');
  }
  if (certs.includes('pilot_cpl') && /(pilot|maskapai|penerbang|aviasi)/.test(keyText)) {
    chanceBonus += 0.15;
    promoBonus += 0.15;
    salaryMult = Math.max(salaryMult, 1.08);
    labels.push('Lisensi Pilot CPL/ATPL (+15% seleksi/promosi)');
  }
  if (certs.includes('skk_laut') && /(pelaut|maritim|kapal|mualim|kapten|nahkoda)/.test(keyText)) {
    chanceBonus += 0.15;
    promoBonus += 0.15;
    salaryMult = Math.max(salaryMult, 1.08);
    labels.push('SKK Kepelautan (+15% seleksi/promosi)');
  }
  if (certs.includes('cert_it_data') && /(swe|programmer|software|engineer|data|cloud|dev|tech|teknologi|informatika|\bit\b|analis|abroad_swe|abroad_remote_dev|fl_coding|fl_desain)/.test(keyText)) {
    chanceBonus += 0.12;
    promoBonus += 0.12;
    salaryMult = Math.max(salaryMult, 1.10);
    freelanceMult = Math.max(freelanceMult, 1.18);
    labels.push('Sertifikasi IT & Data (+12% peluang, +10% gaji awal)');
  }

  return {
    chanceBonus: Math.round(chanceBonus * 100) / 100,
    promoBonus: Math.round(promoBonus * 100) / 100,
    salaryMult,
    freelanceMult,
    labels
  };
}

export function getCareerTalentAndSkillBonus(state, jobOrSector) {
  if (!jobOrSector) {
    return {
      chanceBonus: 0, chanceBonusPct: 0, perfBonus: 0, annualPerfDelta: 0,
      gigMult: 1.0, bizMult: 1.0, talentScore: 50, skillScore: 0, matchedLabels: []
    };
  }
  const talents = state?.char?.talents || {};
  const skills = state?.char?.skills || {};
  const keyText = typeof jobOrSector === 'string'
    ? jobOrSector.toLowerCase()
    : `${jobOrSector.sector || ''} ${jobOrSector.cat || ''} ${jobOrSector.id || ''} ${jobOrSector.title || ''} ${jobOrSector.quizCat || ''}`.toLowerCase();

  const safeMax = (obj) => {
    if (!obj || typeof obj !== 'object') return 0;
    let m = 0;
    for (const v of Object.values(obj)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > m) m = n;
    }
    return m;
  };
  const readTalentScore = (t) => {
    if (t && typeof t === 'object') {
      const pot = Number(t.potential);
      const sk = Number(t.skill);
      if (Number.isFinite(pot) && Number.isFinite(sk)) return Math.round(pot * 0.5 + sk * 0.5);
      if (Number.isFinite(sk)) return sk;
      if (Number.isFinite(pot)) return pot;
      return 50;
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : 50;
  };

  const langMax = Math.max(safeMax(skills.languages), safeMax(state?.char?.languages));
  const instMax = safeMax(skills.instruments);
  const martialMax = safeMax(skills.martial);
  const cookMax = safeMax(skills.cooking);
  const gardenMax = Number.isFinite(Number(skills.gardening)) ? Number(skills.gardening) : 0;
  const gymMax = Math.max(Number(state?.fitness?.gymSkill || 0), Number(state?.fitness?.jogSkill || 0));
  const atletisme = Number(state?.char?.hidden?.atletisme || 0);

  let talentVals = [];
  let talentLabels = [];
  let skillMax = 0;
  const matchedLabels = [];

  if (/(swe|programmer|engineer|data|software|cloud|\bit\b|tech|teknologi|teknik|pilot|pelaut|maritim|fl_coding|fl_servis|abroad_swe|abroad_remote_dev)/.test(keyText)) {
    talentVals = [readTalentScore(talents.logika), readTalentScore(talents.keterampilan)];
    talentLabels = ['Logika', 'Keterampilan'];
    skillMax = Math.max(langMax, Number(skills.otherCourses?.it || 0));
    if (langMax >= 45) matchedLabels.push('Bahasa');
  } else if (/(mil|tni|polri|atlet|olahraga|keamanan)/.test(keyText)) {
    talentVals = [readTalentScore(talents.olahraga), atletisme || readTalentScore(talents.olahraga)];
    talentLabels = ['Olahraga', 'Atletisme'];
    skillMax = Math.max(martialMax, gymMax);
    if (skillMax >= 40) matchedLabels.push('Fisik/Bela Diri');
  } else if (/(media|hiburan|kreatif|musisi|artis|desain|seni|konten|kuliner|koki|chef|restoran|barista|bakery|ritel|kopi|warung|laundry|konveksi|fl_desain)/.test(keyText)) {
    talentVals = [readTalentScore(talents.seni), readTalentScore(talents.musik), readTalentScore(talents.keterampilan)];
    talentLabels = ['Seni', 'Musik', 'Keterampilan'];
    skillMax = Math.max(instMax, cookMax, langMax);
    if (instMax >= 40) matchedLabels.push('Musik');
    if (cookMax >= 40) matchedLabels.push('Memasak');
  } else if (/(pendidikan|guru|dosen|hukum|advokat|medis|dokter|perawat|bidan|apoteker|psikolog|asn|publik|fl_les|fl_konsultasi_hukum)/.test(keyText)) {
    talentVals = [readTalentScore(talents.logika), readTalentScore(talents.bahasa)];
    talentLabels = ['Logika', 'Bahasa'];
    skillMax = Math.max(langMax, gardenMax);
    if (langMax >= 45) matchedLabels.push('Bahasa');
  } else {
    // Korporat / Bank / Politik / Bisnis / Umum
    talentVals = [readTalentScore(talents.sosial), readTalentScore(talents.logika), readTalentScore(talents.bahasa)];
    talentLabels = ['Sosial', 'Logika', 'Bahasa'];
    skillMax = Math.max(langMax, cookMax);
    if (langMax >= 45) matchedLabels.push('Bahasa');
  }

  const talentScore = Math.round(talentVals.reduce((a, b) => a + b, 0) / Math.max(1, talentVals.length));
  if (talentScore >= 60) matchedLabels.unshift(`Bakat ${talentLabels[0]}`);

  // Bonus peluang wawancara terarah (+3% s.d. +15% saat bakat/skill kuat)
  let pctRaw = 0;
  if (talentScore >= 55) {
    pctRaw = 3 + Math.round(((talentScore - 55) / 45) * 9); // 3% .. 12%
  } else if (talentScore < 35) {
    pctRaw = -3;
  }
  const skillPct = skillMax >= 70 ? 3 : skillMax >= 45 ? 2 : 0;
  const chanceBonusPct = clamp(pctRaw + skillPct, -3, 15);
  const chanceBonus = Math.round(chanceBonusPct) / 100;

  const perfBonus = Math.round(clamp((talentScore - 50) * 0.14 + (skillMax * 0.04), -3, 8));
  const annualPerfDelta = talentScore >= 80 ? 4 : talentScore >= 65 ? 2 : talentScore >= 55 ? 1 : 0;
  const gigMult = Math.round(clamp((1 + Math.max(0, (talentScore - 50) * 0.0028) + Math.min(0.08, skillMax * 0.0009)) * 100, 100, 118)) / 100;
  const bizMult = Math.round(clamp((1 + Math.max(0, (talentScore - 50) * 0.0024) + Math.min(0.06, skillMax * 0.0007)) * 100, 100, 115)) / 100;

  return {
    chanceBonus,
    chanceBonusPct,
    perfBonus,
    annualPerfDelta,
    gigMult,
    bizMult,
    talentScore,
    skillScore: skillMax,
    matchedLabels
  };
}

export function computeCareerTalentSkillBonus(state, job) {
  return getCareerTalentAndSkillBonus(state, job);
}

export function getLuxuryAttireBuff(state) {
  const possessions = Array.isArray(state?.finance?.possessions) ? state.finance.possessions : [];
  let hasFormal = false;
  let hasLuxury = false;
  const labels = [];

  for (const p of possessions) {
    if (!p || p.isFake) continue;
    const id = String(p.itemId || p.id || '').toLowerCase();
    const name = String(p.name || '').toLowerCase();
    const cat = String(p.category || p.subCategory || '').toLowerCase();
    const hay = `${id} ${name} ${cat}`;
    if (!hasFormal && /(jas|blazer|setelan|kemeja|batik|gaun|formal|suit|tuxedo|dress|sepatu kulit|pakaian)/.test(hay)) {
      hasFormal = true;
      labels.push('Busana Formal');
    }
    if (!hasLuxury && (id === 'jwl_jam_mewah' || /(jam tangan mekanik|swiss|rolex|tas mewah|berlian|kalung emas|cincin berlian|perhiasan)/.test(hay))) {
      hasLuxury = true;
      labels.push('Jam/Aksesori Mewah');
    }
  }

  const bonusChance = (hasFormal ? 0.05 : 0) + (hasLuxury ? 0.05 : 0);
  const eliteBonus = (hasFormal ? 3 : 0) + (hasLuxury ? 3 : 0);
  return { hasFormal, hasLuxury, bonusChance, eliteBonus, labels };
}

function pushPoliticalAlert(state, title, text, tone = 'bad') {
  const age = state.char?.age || 0;
  const year = currentYear(state);
  if (!state.phone || typeof state.phone !== 'object') {
    state.phone = { notifications: [], messages: [] };
  }
  if (!Array.isArray(state.phone.notifications)) state.phone.notifications = [];
  state.phone.notifications.unshift({
    id: makeUniqueId('notif'),
    appId: 'chataja',
    modalType: 'phone_chat',
    title,
    text,
    tone,
    age,
    read: false
  });
  if (state.phone.notifications.length > 12) state.phone.notifications = state.phone.notifications.slice(0, 12);

  if (state.laptop && Array.isArray(state.laptop.emails)) {
    state.laptop.emails.unshift({
      id: makeUniqueId('mail_pol'),
      kind: 'risiko',
      sender: 'Tim Hukum & Komunikasi Politik',
      subject: title,
      body: text,
      rewardType: 'alert',
      year,
      read: false,
      resolved: false
    });
    state.laptop.emails = state.laptop.emails.slice(0, 10);
  }
}

export function estimateJobInterviewPassChance(state, jobId = null) {
  const intel = Number(state?.char?.stats?.kecerdasan ?? 50);
  const disiplin = Number(state?.char?.hidden?.disiplin ?? 50);
  const perf = state?.career?.jobId
    ? Number(state.career.performance ?? 70)
    : state?.edu?.statusAktif === 'aktif_kuliah'
      ? Math.round((Number(state.edu.ipk) || 2.8) * 25)
      : Number(state?.edu?.nilaiRapor || 70);
  const job = jobId ? getAllFullJobs().find((j) => j.id === jobId) : null;
  const ts = getCareerTalentAndSkillBonus(state, job);
  const attire = getLuxuryAttireBuff(state);
  const cert = getCertificationCareerBonus(state, job);
  let score = intel * 0.42 + disiplin * 0.30 + perf * 0.28 + Math.round((ts.chanceBonus + attire.bonusChance + cert.chanceBonus) * 100);
  if (job?.isAsn === 'cpns' || job?.isMil) score -= 8;
  if ((state?.finance?.slikCol || 1) >= 4 && (job?.sector === 'bank' || job?.sector === 'korporat' || job?.isAsn)) {
    score -= 22;
  }
  const pct = clamp(Math.round(score * 0.90 + 14), 22, 95);
  return {
    pct,
    prob: pct / 100,
    talentBonusPct: Math.round(ts.chanceBonus * 100),
    attireBonusPct: Math.round(attire.bonusChance * 100),
    certBonusPct: Math.round(cert.chanceBonus * 100),
    certLabels: cert.labels,
    matchedLabels: ts.matchedLabels
  };
}

export function autoResolveJobInterview(state, jobId) {
  const est = estimateJobInterviewPassChance(state, jobId);
  const rng = getRng(state);
  const answeredWell = rng.chance(est.prob);
  const res = finalizeJobApplication(state, jobId, answeredWell);
  if (res?.resultCard?.body) {
    res.resultCard.body = `${res.resultCard.body} (Wawancara Otomatis · Peluang Lulus ~${est.pct}%)`;
  }
  return { ...res, autoResolved: true, chancePct: est.pct, answeredWell };
}

export function finalizeJobApplication(state, jobId, answeredWell, opts = {}) {
  const job = getAllFullJobs().find((j) => j.id === jobId);
  if (!job) return { ok: false, msg: 'Lowongan tidak valid.' };
  const year = currentYear(state);
  const rng = getRng(state);
  state.quotas.jobApply = (state.quotas.jobApply || 0) + 1;

  const cityForChance = getCity(state.char.cityId);
  const traitFx = getActiveTraitEffects(state);
  const sysMods = getCrossSectionModifiers(state);
  const tsBonus = getCareerTalentAndSkillBonus(state, job);
  const attireBuff = getLuxuryAttireBuff(state);
  const certBuff = getCertificationCareerBonus(state, job);
  let chance = (answeredWell ? 0.66 : 0.28)
    + (state.char.stats.kecerdasan - 50) * 0.005
    + (state.char.hidden.disiplin - 50) * 0.003
    + ((cityForChance?.jobBonus || 0) + traitFx.jobBonus + sysMods.jobNetworkBonus) * 0.01
    + tsBonus.chanceBonus
    + attireBuff.bonusChance
    + certBuff.chanceBonus;
  const alumniBonus = Math.max(
    Number(state.edu?.highestAlumniBonus || 0),
    Number(state.edu?.institusi?.tradeoffs?.alumniBonus || 0)
  );
  if (alumniBonus > 0) chance += Math.min(0.16, alumniBonus * 0.014);
  else if (state.edu.institusi?.tier === 1) chance += 0.14;
  const acadElig = evaluateJobAcademicEligibility(state, job);
  if (job.bonusMajor && state.edu.majorId === job.bonusMajor) chance += 0.08;
  chance += acadElig.chanceBonus || 0;
  if (state.edu.riwayatEkskul?.includes('asn_korporat') && (job.isAsn || job.sector === 'korporat')) chance += 0.12;
  if (state.edu.riwayatEkskul?.includes('it_startup') && job.id === 'swe') chance += 0.12;
  if (state.edu.riwayatEkskul?.includes('atlet_tni') && job.isMil) chance += 0.14;
  if (job.isMil) {
    const clubMax = Math.max(0, ...Object.values(state.fitness?.clubs || {}).map((r) => Number(r?.skill || 0)));
    const martialMax = Math.max(0, ...Object.values(state.char?.skills?.martial || {}).map((v) => Number(v || 0)));
    const physBonus = Math.min(0.1, (Math.max(clubMax, martialMax) >= 40 ? 0.05 : 0) + (Math.max(clubMax, martialMax) >= 65 ? 0.05 : 0));
    chance += physBonus;
  }
  const instMax = Math.max(0, ...Object.values(state.char?.skills?.instruments || {}).map((v) => Number(v || 0)));
  if (instMax >= 50 && (job.sector === 'kreatif' || job.cat === 'hiburan' || job.id === 'musisi')) {
    chance += 0.06;
  }

  let jalurAlmamater = false;
  if (state.edu.kaderisasiAlumni?.aktif && rng.chance(0.24)) {
    chance = 0.96;
    jalurAlmamater = true;
  }
  const slikCol = state.finance?.slikCol || 1;
  const slikSensitive = job.sector === 'bank' || job.sector === 'korporat' || Boolean(job.isAsn);
  let slikPenaltyApplied = false;
  if (slikSensitive && slikCol >= 4) {
    chance -= 0.36;
    slikPenaltyApplied = true;
  }
  let doxPenaltyApplied = false;
  if (slikSensitive && isDoxxedActive(state)) {
    chance -= 0.25;
    applyStatDelta(state, { repSekolah: -3 });
    doxPenaltyApplied = true;
  }
  if (state.finance?.vipPerks?.includes('vip_golf') && (job.sector === 'korporat' || job.sector === 'bank')) {
    chance += 0.08;
  }
  const langs = state.char.languages || {};
  if ((langs.inggris || 0) >= 60 && ['korporat', 'bank', 'tech', 'medis'].includes(job.sector || job.cat)) {
    chance += 0.07;
  }
  if (Math.max(langs.jepang || 0, langs.korea || 0, langs.mandarin || 0) >= 50 && ['korporat', 'tech', 'industri'].includes(job.sector || job.cat)) {
    chance += 0.05;
  }
  if (!job.isAbroadJob) {
    if ((state.char.foreignWorkYears || 0) > 0) chance += 0.08;
    if ((state.char.traits || []).includes('Wawasan Global')) chance += 0.06;
  }
  if (job.isAsn === 'cpns' || job.isMil) chance -= 0.1;

  const careerGapYears = Math.max(0, Math.round(Number(state.career?.unemployedYears) || 0));
  let gapPenaltyApplied = false;
  if (careerGapYears >= 2 && !state.career?.jobId && state.edu?.statusAktif !== 'aktif_kuliah') {
    chance -= Math.min(0.18, (careerGapYears - 1) * 0.05);
    gapPenaltyApplied = true;
  }

  if (!rng.chance(clamp(chance * 100, 6, 96) / 100)) {
    applyStatDelta(state, { kebahagiaan: -4, stres: 4 });
    const slikNote = slikPenaltyApplied ? ` (BI Checking / SLIK OJK ${getSlikMeta(slikCol).label} sangat memberatkan seleksi)` : '';
    const doxNote = doxPenaltyApplied ? ' (Jejak digital teror sebar data pinjol ilegal masih membayangi reputasimu)' : '';
    const overNote = acadElig.overqualified ? ' (Perusahaan menilai kualifikasimu terlalu tinggi / overqualified untuk posisi ini)' : '';
    const gapNote = gapPenaltyApplied ? ` (Jeda kerja ${careerGapYears} tahun membuat pewawancara ragu)` : '';
    addLog(state, `Aku mengikuti wawancara posisi ${job.title}, tetapi belum lolos seleksi kali ini.${slikNote}${doxNote}${overNote}${gapNote}`, { tone: 'warn' });
    return {
      ok: false,
      resultCard: {
        title: 'Lamaran Belum Lolos',
        body: `Instansi/perusahaan belum bisa menerimamu untuk posisi ${job.title} kali ini.${slikNote}${doxNote}${overNote}${gapNote}`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  if (job.modal) {
    const spMod = spendMoney(state, 'Lainnya', `Dana kampanye ${job.title}`, eraCost(job.modal, year), { mandatory: false });
    if (!spMod.ok) return spMod;
  }

  const inIndonesia = !isCharacterAbroad(state);
  const econ = job.isAbroadJob ? getAbroadEconomyProfile(inIndonesia ? 'DEFAULT' : state.char.country) : null;
  const city = getCity(state.char.cityId);
  const cityMult = Math.max(0.85, (city.umk / 3000000) * 0.88);
  const baseSal = job.isAbroadJob
    ? eraCost(job.salary * (econ?.salaryMult || 2.0), year)
    : eraCost(job.salary * cityMult, year);
  const isCpns = job.isAsn === 'cpns';
  const salWithGrad = Math.round(baseSal * (acadElig.salaryMult || 1) * (certBuff.salaryMult || 1));
  const finalSal = isCpns ? Math.round(salWithGrad * 0.8) : salWithGrad;
  const startTitle = job.ladder ? job.ladder[0] : job.title;
  const compName = job.company || (job.isAsn ? 'Pemerintah Daerah' : job.isMil ? `Markas ${job.isMil}` : 'Instansi Publik');

  const hasS1Now = hasS1OrHigher(state);
  if (state.career.jobId) {
    state.career.history.push({ title: state.career.title, company: state.career.company, years: state.career.years, postS1: hasS1Now });
  }

  state.career = {
    ...state.career,
    jobId: job.id,
    title: startTitle,
    company: compName,
    sector: job.sector || job.cat,
    cat: job.cat || job.sector,
    levelIndex: 0,
    ladder: job.ladder || [startTitle],
    promoRules: job.promoRules || [],
    quizCat: job.quizCat || 'korporat',
    salary: finalSal,
    years: 0,
    yearsInLevel: 0,
    performance: 70,
    isAsn: job.isAsn || null,
    asnProbation: isCpns,
    golongan: isCpns ? 'III/a' : null,
    bup: job.bup || (job.id === 'dosen' ? 65 : 58),
    contractLeft: job.isAsn === 'pppk' ? 5 : 0,
    isMil: job.isMil || null,
    isPolitik: Boolean(job.isPolitik),
    isAbroadJob: Boolean(job.isAbroadJob),
    abroadCountry: job.isAbroadJob ? (inIndonesia ? 'Global (Remote)' : state.char.country) : null,
    isRemote: Boolean(job.isRemote),
    lpdpExemptEligible: Boolean(job.lpdpExemptEligible),
    fameAtTop: Boolean(job.fameAtTop),
    reqMotor: Boolean(job.reqMotor),
    coworkers: generateCoworkers(state, compName, Boolean(job.isMil), {
      isAbroadJob: Boolean(job.isAbroadJob),
      country: state.char.country
    }),
    spKantor: 0,
    firedLastJob: null,
    unemployedYears: 0,
    retired: false
  };
  let visaUpgradeNote = '';
  if (job.isAbroadJob && !inIndonesia && !job.isRemote && state.char.visaStatus !== 'pr' && state.char.visa?.category !== 'pr') {
    const rule = getCountryRule(state.char.country);
    const curVisa = state.char.visa || {};
    const isUsOpt = rule?.id === 'us' && curVisa.category === 'post_study_open';
    const isWhvLayanan = rule?.id === 'au' && curVisa.category === 'whv' && job.abroadGroup === 'layanan';

    if (isUsOpt) {
      // Lock #2: Tetap bekerja & menerima gaji selama OPT aktif; H-1B dicoba terpisah maks 1x/th!
      visaUpgradeNote = ` Kamu bekerja menggunakan ${curVisa.label || 'OPT'} (${curVisa.yearsLeft} th tersisa). Ikuti lotre H-1B (maks 1×/th) di Tab Karir untuk beralih ke sponsor tetap.`;
    } else if (isWhvLayanan) {
      visaUpgradeNote = ` Kamu bekerja dengan WHV 462 di sektor layanan — memenuhi syarat perpanjangan WHV +1 th.`;
    } else if (rule?.id === 'us' && curVisa.category !== 'work_sponsored') {
      const lotRes = enterH1bLottery(state, compName, { silentIfAlreadyTried: true, skipLog: true });
      if (lotRes.won) {
        visaUpgradeNote = ` Lotre H-1B TEMBUS! Status visamu naik menjadi H-1B (${compName}).`;
      } else {
        visaUpgradeNote = ` ${lotRes.msg}`;
      }
    } else {
      const vioPenalty = Math.min(0.45, (curVisa.violationCount || 0) * 0.12);
      const sponsorOk = vioPenalty === 0 || rng.chance(Math.max(0.2, 1 - vioPenalty));
      if (sponsorOk) {
        setActiveVisa(state, {
          code: rule?.workVisaCode || 'Work Visa',
          label: `Visa Kerja ${rule?.workVisaCode || state.char.country}`,
          archetype: rule?.visaArchetype || 'open_post_study',
          category: 'work_sponsored',
          country: rule?.name || state.char.country,
          yearsLeft: 0,
          sponsorCompany: compName,
          taxRate: rule?.taxRate ?? 0.2,
          prAllowed: rule?.prAllowed ?? true,
          partTimeOnly: false
        });
        visaUpgradeNote = ` Status visamu resmi naik menjadi ${state.char.visa.code} (sponsor: ${compName}) di ${state.char.country}.`;
      } else {
        visaUpgradeNote = ` Sponsor visa tertahan akibat riwayat pelanggaran visa (${curVisa.violationCount}×).`;
      }
    }
  }
  let lpdpNote = '';
  if (
    job.lpdpExemptEligible
    && ['lpdp_wajib_pulang_2n', 'lpdp_wajib_pulang_2n1'].includes(state.edu?.bondRule)
    && ['active', 'pending', 'permit'].includes(state.edu?.bondStatus)
  ) {
    const exRes = applyLpdpPermitOrExemption(state, 'exemption', { org: job.exemptOrg });
    if (exRes.ok) lpdpNote = ` Ikatan dinas LPDP otomatis mendapat pengecualian resmi (${exRes.org}).`;
  }
  if (inIndonesia && isFormalJobForBpjsTk(state.career)) {
    state.char.bpjsStatus = 'ppu';
    if (!state.char.licenses?.npwp && state.char.licenses?.ktp) {
      registerNpwpCoretax(state);
    }
  }
  reconcileSharedNpcs(state);
  ensureWeeklySchedule(state);
  syncCareerOnJobStart(state, { startLevel: (state.career.levelIndex || 0) + 1 });
  setStage(state, 'kantor', 'work', startTitle);
  const almaTxt = jalurAlmamater ? ` Berkat jaringan ${state.edu.kaderisasiAlumni.nama} (Jalur Almamater), prosesku jauh lebih mulus.` : '';
  const netParts = [];
  if (sysMods.closeAdultFriends > 0) netParts.push(`referensi ${sysMods.closeAdultFriends} teman akrab`);
  if (sysMods.sideJobYears > 0) netParts.push(`pengalaman kerja sampingan ${sysMods.sideJobYears} th`);
  if (!job.isAbroadJob && (state.char.foreignWorkYears || 0) > 0) netParts.push(`pengalaman kerja LN ${state.char.foreignWorkYears} th`);
  const netTxt = netParts.length ? ` (${netParts.join(' & ')} ikut membantu lamaranku).` : '';
  addLog(state, `Diterima kerja! Aku resmi menjabat sebagai ${startTitle} di ${compName} (${rp(finalSal)}/bln).${visaUpgradeNote}${lpdpNote}${almaTxt}${netTxt}`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Selamat, Kamu Diterima!',
      body: `Resmi bergabung sebagai ${startTitle} di ${compName} dengan gaji ${rp(finalSal)}/bulan.${visaUpgradeNote}${lpdpNote}${almaTxt}${netTxt}`,
      barLabel: 'Performa Awal',
      barValue: 70
    }
  };
}

// Lock #2: Lotre H-1B Amerika Serikat (maks 1× per tahun, OPT tetap bisa bekerja walau gagal)
export function enterH1bLottery(state, companyName = null, opts = {}) {
  ensureAbroadEduFields(state);
  const rule = getCountryRule(state.char.country);
  if (!rule || rule.id !== 'us') {
    return { ok: false, won: false, msg: 'Lotre H-1B hanya berlaku untuk pekerja di Amerika Serikat.' };
  }
  const visa = state.char.visa || {};
  if (visa.homeResidency2Y) {
    return { ok: false, won: false, msg: `Diblokir kewajiban pulang J-1 (${visa.homeResidencyYearsLeft || 2} th tersisa di Indonesia).` };
  }
  if (visa.category === 'work_sponsored' || visa.category === 'pr') {
    return { ok: false, won: false, msg: 'Kamu sudah memegang H-1B / Permanent Resident.' };
  }
  if (!state.quotas) state.quotas = {};
  if ((state.quotas.h1bLottery || 0) >= 1) {
    return {
      ok: false,
      won: false,
      alreadyTried: true,
      msg: 'Kuota lotre H-1B tahun ini sudah terpakai (maks 1×/tahun). Coba lagi tahun depan.'
    };
  }
  state.quotas.h1bLottery = 1;
  const rng = getRng(state);
  const vioPenalty = Math.min(0.22, (visa.violationCount || 0) * 0.08);
  const winChance = opts.forceWin ? 1 : (opts.forceLose ? 0 : Math.max(0.1, 0.32 - vioPenalty));
  const won = rng.chance(winChance);
  const sponsor = companyName || state.career?.company || 'US Sponsor Corp';

  if (won) {
    setActiveVisa(state, {
      code: 'H-1B',
      label: `H-1B (${sponsor})`,
      archetype: 'stem_lottery',
      category: 'work_sponsored',
      country: 'Amerika Serikat',
      yearsLeft: 0,
      sponsorCompany: sponsor,
      taxRate: rule.taxRate,
      prAllowed: true,
      partTimeOnly: false
    });
    if (!opts.skipLog) {
      addLog(state, `Kabar luar biasa! Aku LOLOS lotre H-1B Amerika Serikat bersama sponsor ${sponsor}!`, { tone: 'good' });
    }
    return { ok: true, won: true, msg: `LOLOS lotre H-1B! Sponsor: ${sponsor}.` };
  }
  if (!opts.skipLog) {
    const optNote = visa.category === 'post_study_open'
      ? `Tenang, kamu tetap boleh bekerja & menerima gaji selama OPT (${visa.yearsLeft} th tersisa) lalu mencoba lagi tahun depan.`
      : 'Coba lagi pada periode lotre tahun depan.';
    addLog(state, `Belum beruntung di lotre H-1B tahun ini. ${optNote}`, { tone: 'warn' });
  }
  return {
    ok: true,
    won: false,
    msg: visa.category === 'post_study_open'
      ? `Belum lolos lotre H-1B tahun ini. Kamu tetap bisa bekerja selama OPT (${visa.yearsLeft} th tersisa) dan mencoba lagi tahun depan.`
      : 'Belum lolos lotre H-1B tahun ini (maks 1×/th).'
  };
}

// Legacy alias kept for compatibility
export function applyJob(state, jobId) {
  if (state.char.age >= 12 && state.char.age < 18) return applyPartTimeJob(state, jobId);
  return initiateJobApplication(state, jobId);
}

export function getAvailablePartTimeJobs(state) {
  if (!isCharacterAbroad(state)) return TEEN_JOBS;
  const econ = getAbroadEconomyProfile(state.char?.country);
  const mult = Math.max(1.2, Math.min(3.5, Number(econ?.livingCostMult) || 1.8));
  return ABROAD_PART_TIME_JOBS.map((j) => ({
    ...j,
    isAbroadPartTime: true,
    salary: Math.round(j.salary * mult),
    livingCostMult: mult
  }));
}

// ===== KERJA SAMPINGAN (BULANAN, MASUK JADWAL) & FREELANCER (PER JAM / PROYEK) =====
export function applyPartTimeJob(state, ptId) {
  const age = state.char.age;
  const year = currentYear(state);
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa bekerja saat menjalani masa tahanan.' };
  if (age < 12) return { ok: false, msg: 'Kerja sampingan bulanan baru terbuka mulai SMP (usia 12+ tahun).' };
  const abroadNow = isCharacterAbroad(state);
  if (!abroadNow && age >= 17 && !state.char.licenses?.ktp) return { ok: false, msg: 'Wajib punya KTP untuk bekerja mulai umur 17 tahun (urus di Aktivitas → Lisensi).' };

  if (abroadNow && TEEN_JOBS.some((j) => j.id === ptId)) {
    return {
      ok: false,
      msg: 'Kerja sampingan domestik Indonesia tidak tersedia saat merantau. Pilih lowongan part-time internasional (Cafe / Konbini / Campus Assistant / Delivery Part-Time).'
    };
  }
  const pool = getAvailablePartTimeJobs(state);
  const job = pool.find((j) => j.id === ptId);
  if (!job) return { ok: false, msg: 'Kerja sampingan tidak ditemukan.' };
  if (job.studentOnly && state.edu.statusAktif !== 'aktif_kuliah') return { ok: false, msg: 'Khusus mahasiswa aktif.' };
  if (age < job.minAge) return { ok: false, msg: `Minimal usia ${job.minAge} tahun untuk pekerjaan ini.` };
  if (job.minIntel && state.char.stats.kecerdasan < job.minIntel) return { ok: false, msg: `Butuh Kecerdasan minimal ${job.minIntel}.` };
  const sal = eraCost(job.salary, year);
  const weeklyHours = job.weeklyHours || Math.round((job.hours || 2) * 7);
  state.career.partTime = {
    id: job.id,
    title: job.title,
    salary: sal,
    hours: job.hours || 2,
    weeklyHours,
    studentOnly: Boolean(job.studentOnly),
    isAbroadPartTime: Boolean(abroadNow)
  };
  ensureWeeklySchedule(state);
  setStage(state, abroadNow ? 'kantor' : 'angkringan_malam', 'work', job.title);
  addLog(
    state,
    `Aku mengambil kerja sampingan bulanan${abroadNow ? ` di ${state.char.country}` : ''}: ${job.title} (${rp(sal)}/bln). Jadwal mingguanku otomatis terpotong ${weeklyHours} jam/minggu.`,
    { tone: 'good', originSummary: 'Komitmen kerja sampingan bulanan masuk Jadwal Mingguan' }
  );
  return {
    ok: true,
    resultCard: {
      title: 'Kerja Sampingan Aktif!',
      body: `Kamu mulai kerja sampingan bulanan sebagai ${job.title} (${rp(sal)}/bln · ${weeklyHours} jam/mgg otomatis masuk jadwal).`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function quitPartTimeJob(state) {
  if (!state.career.partTime) return { ok: false, msg: 'Tidak punya kerja sampingan aktif.' };
  const old = state.career.partTime.title;
  const freed = state.career.partTime.weeklyHours || Math.round((state.career.partTime.hours || 2) * 7);
  state.career.partTime = null;
  ensureWeeklySchedule(state);
  addLog(state, `Aku berhenti dari kerja sampingan (${old}). Waktu luang mingguanku bertambah +${freed} jam/minggu.`);
  return { ok: true, resultCard: { title: 'Berhenti Kerja Sampingan', body: `Kamu keluar dari ${old}. ${freed} jam/minggu kini bebas kembali di jadwal.`, barLabel: 'Stres', barValue: state.char.hidden.stres } };
}

export function runFreelanceGig(state, gigId, rateMult = 1.0, hours = null) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengambil order freelancer saat menjalani masa tahanan.' };
  if (state.char.age < 12) return { ok: false, msg: 'Freelancer terbuka mulai SMP (usia 12+).' };
  if (state.char.age >= 17 && !state.char.licenses?.ktp) return { ok: false, msg: 'Wajib punya KTP untuk bekerja mulai umur 17 tahun.' };
  if ((state.quotas.freelance || 0) >= 8) return { ok: false, msg: 'Batas 8 order freelancer per tahun sudah penuh.' };
  const gig = FREELANCE_GIGS.find((g) => g.id === gigId);
  if (!gig) return { ok: false, msg: 'Order freelancer tidak ditemukan.' };
  const year = currentYear(state);
  if (state.char.age < gig.minAge) return { ok: false, msg: `Minimal usia ${gig.minAge} tahun untuk order ini.` };

  const flRule = FREELANCE_ACADEMIC_RULES[gig.id] || null;
  let flMult = 1;
  if (flRule) {
    const hasMajor = hasMajorInHistory(state, flRule.majors || [], { allowLegacyUnspecified: false, minRank: 3.5 });
    const hasCert = flRule.altCert && state.career?.certifications?.includes(flRule.altCert);
    const hasProf = flRule.altProf && hasProfessionCredential(state, flRule.altProf, { targetCountry: 'Indonesia' }).ok;
    if (!hasMajor && !hasCert && !hasProf) {
      return { ok: false, msg: `Proyek profesional ini mensyaratkan latar belakang ${flRule.label}.` };
    }
    if (hasMajor || hasProf) flMult = flRule.bonusMult || 1.25;
  }

  state.quotas.freelance = (state.quotas.freelance || 0) + 1;
  const rng = getRng(state);
  const mult = Number(rateMult) || 1.0;
  const flRep = clamp(Number(state.career?.freelanceReputation || 0), 0, 100);
  const repAcceptBonus = Math.min(0.10, flRep / 1000);
  const baseAcceptProb = mult <= 0.85 ? 0.94 : mult <= 1.05 ? 0.82 : mult <= 1.35 ? 0.58 : 0.34;
  const acceptProb = Math.min(0.98, baseAcceptProb + repAcceptBonus);
  const dur = gig.hourly
    ? clamp(Math.round(Number(hours) || gig.defaultHours || 2), gig.minHours || 1, gig.maxHours || 6)
    : 1;
  let hobbyMult = 1;
  let hobbyNote = '';
  if (gig.id === 'fl_rumput' && Number(state.char?.skills?.gardening || 0) >= 40) {
    hobbyMult = 1.15;
    hobbyNote = ' (Bonus Keahlian Berkebun +15%)';
  } else if (gig.id === 'fl_les' && (state.char?.ownedBooks?.length || 0) >= 3) {
    hobbyMult = 1.15;
    hobbyNote = ' (Bonus Wawasan Literasi +15%)';
  } else if (gig.id === 'fl_desain' && Number(state.char?.hidden?.kreativitas || 0) >= 70) {
    hobbyMult = 1.1;
    hobbyNote = ' (Bonus Kreativitas +10%)';
  }
  const tsGig = getCareerTalentAndSkillBonus(state, gig);
  const certGig = getCertificationCareerBonus(state, gig);
  const repPayMult = 1 + Math.min(0.28, (flRep / 100) * 0.28);
  const unitPay = eraCost(Math.round(gig.basePay * mult * flMult * hobbyMult * tsGig.gigMult * certGig.freelanceMult * repPayMult), year);
  const pay = gig.hourly ? unitPay * dur : unitPay;
  const synergyParts = [];
  if (tsGig.gigMult > 1.02) synergyParts.push(`Bakat/Skill +${Math.round((tsGig.gigMult - 1) * 100)}%`);
  if (certGig.freelanceMult > 1.02) synergyParts.push(`Sertifikasi +${Math.round((certGig.freelanceMult - 1) * 100)}%`);
  if (repPayMult > 1.01) synergyParts.push(`Reputasi Freelance +${Math.round((repPayMult - 1) * 100)}%`);
  if (synergyParts.length) hobbyNote += ` (${synergyParts.join(', ')})`;

  // Semakin banyak order lepas / padat kegiatan -> stres makin naik (tidak mengunci jadwal mingguan)
  const busyExtraStress = (state.quotas.freelance >= 4 ? 3 : 0) + (state.career.partTime ? 2 : 0) + (state.career.jobId ? 3 : 0) + (dur >= 5 ? 2 : 0);

  if (!rng.chance(acceptProb)) {
    applyStatDelta(state, { stres: 2 + Math.floor(busyExtraStress / 2) });
    const rateDesc = gig.hourly ? `${rp(unitPay)}/jam` : rp(pay);
    addLog(state, `Belum ada klien yang mengambil tawaran freelancer ${gig.title} karena tarif (${rateDesc}) dianggap terlalu mahal.`, { tone: 'warn' });
    return {
      ok: true,
      payout: 0,
      freelanceReputation: flRep,
      resultCard: {
        title: 'Tawaran Belum Laku',
        body: `Klien memilih tarif lebih murah dibanding tawaranku (${rateDesc}).`,
        barLabel: 'Stres',
        barValue: state.char.hidden.stres
      }
    };
  }
  addIncome(state, 'Gaji', `Freelancer: ${gig.title}`, pay);
  applyStatDelta(state, { stres: 3 + busyExtraStress, kebahagiaan: 2 });
  if (!state.career) state.career = {};
  const newRep = clamp(flRep + 4, 0, 100);
  state.career.freelanceReputation = newRep;
  const detailTxt = gig.hourly ? `${dur} jam × ${rp(unitPay)}/jam = ${rp(pay)}` : rp(pay);
  addLog(state, `Order freelancer ${gig.title} selesai (${detailTxt})${hobbyNote} tanpa mengikat jadwal mingguan. Reputasi Freelance: ${newRep}/100.`, { tone: 'good' });
  return {
    ok: true,
    payout: pay,
    freelanceReputation: newRep,
    resultCard: {
      title: 'Order Freelancer Selesai!',
      body: `Kamu menuntaskan ${gig.title} dan dibayar tunai ${detailTxt}.${hobbyNote} (Reputasi Freelance naik menjadi ${newRep}/100, tersinkron dengan Laptop OS.)`,
      barLabel: 'Reputasi Freelance',
      barValue: newRep
    }
  };
}

// ===== 2-STAGE PROMOTION SYSTEM (Hard Reqs + 3-Question Professional Mini-Game!) =====
export function initiatePromotion(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengajukan promosi saat menjalani masa tahanan.' };
  const c = ensureWorkProgressionState(state);
  if (!c.jobId) return { ok: false, msg: 'Kamu belum memiliki pekerjaan tetap.' };
  if ((state.quotas.promo || 0) >= 1 || c.promoUsed) return { ok: false, msg: 'Evaluasi promosi hanya bisa diajukan 1× per tahun.' };
  if (c.asnProbation) return { ok: false, msg: 'Selesaikan dulu masa percobaan CPNS (1 tahun) sebelum mengajukan promosi.' };
  if (c.spCount >= 2) return { ok: false, msg: 'Teguran SP2 aktif memblokir pengajuan promosi tahun ini.' };

  const ov = getPromotionOverview(state);
  const nextIdx = (c.levelIndex || 0) + 1;
  const hasNextLevel = Array.isArray(c.ladder) && nextIdx < c.ladder.length;
  const rule = (c.promoRules && c.promoRules[c.levelIndex]) || { minYears: ov?.nextTier?.minYears || 2 };
  const boss = c.coworkers?.find((x) => x.isBoss);

  // Tahap 1: Cek Syarat Nyata (sinkron dengan getPromotionOverview sebagai satu sumber kebenaran)
  const reqYears = Math.max(rule.minYears || 2, ov?.nextTier?.minYears ? (c.meritToken ? Math.max(0, ov.nextTier.minYears - 1) : ov.nextTier.minYears) : 2);
  if ((c.yearsInLevel || 0) < reqYears) {
    return { ok: false, msg: `Belum cukup masa kerja di jabatan ini (baru ${c.yearsInLevel || 0} th, butuh minimal ${reqYears} th).` };
  }
  if ((c.performance || 0) < 75) {
    return { ok: false, msg: `Performa kerja minimal 75% untuk mengajukan promosi (saat ini ${c.performance}%).` };
  }
  if (boss && boss.closeness < 55) {
    return { ok: false, msg: `Hubungan dengan atasan (${boss.name}) minimal 55% (saat ini ${boss.closeness}%).` };
  }
  if (hasNextLevel && rule.reqEdu && !hasEduLevel(state, rule.reqEdu)) {
    return { ok: false, msg: rule.reqHint || `Untuk naik ke ${c.ladder[nextIdx]}, kamu harus lulus ${rule.reqEdu} terlebih dahulu di Tab Sekolah.` };
  }
  if (hasNextLevel && rule.reqCert) {
    let certOk = Boolean(c.certifications?.includes(rule.reqCert));
    if (!certOk && rule.reqCert === 'ppds') {
      certOk = hasProfessionCredential(state, 'ppds', { targetCountry: 'Indonesia' }).ok;
    } else if (!certOk && rule.reqCert === 'ppg') {
      certOk = hasProfessionCredential(state, 'ppg', { targetCountry: 'Indonesia' }).ok;
    } else if (!certOk && rule.reqCert === 'cert_mgt') {
      certOk = hasDegreeLevel(state, 'S2')
        && hasMajorInHistory(state, ['manajemen', 'ekonomi', 'akuntansi', 'administrasi'], { minRank: 5 });
    }
    if (!certOk) {
      const certObj = CERTIFICATIONS.find((x) => x.id === rule.reqCert);
      return { ok: false, msg: rule.reqHint || `Untuk naik ke ${c.ladder[nextIdx]}, wajib memiliki ${certObj?.name || rule.reqCert} di menu Pelatihan & Sertifikasi.` };
    }
  }
  if (hasNextLevel && c.jobId === 'perawat' && nextIdx === 1) {
    const hasNurDeg = hasMajorInHistory(state, ['keperawatan'], { minRank: 4, allowLegacyUnspecified: true })
      || hasProfessionCredential(state, 'ners', { targetCountry: 'Indonesia' }).ok;
    if (!hasNurDeg) {
      return { ok: false, msg: rule.reqHint || 'Untuk naik ke Perawat Ners, wajib memiliki gelar S1 Keperawatan atau Profesi Ners (Tab Sekolah → Lanjut Studi).' };
    }
  }

  // Tahap 2: Siapkan 3 Soal Profesi Khusus Sektor!
  const rng = getRng(state);
  const bank = [...(PROMO_QUIZ_BANK[c.quizCat] || PROMO_QUIZ_BANK.korporat)];
  const qs = [];
  while (qs.length < 3 && bank.length) {
    qs.push(bank.splice(rng.int(0, bank.length - 1), 1)[0]);
  }
  return {
    ok: true,
    openModal: 'promo_quiz',
    questions: qs,
    nextTitle: hasNextLevel ? c.ladder[nextIdx] : null
  };
}

export function resolvePromotionQuiz(state, correct) {
  const c = state.career;
  const boss = c.coworkers?.find((x) => x.isBoss);
  state.quotas.promo = 1;
  c.promoUsed = true;
  const nextIdx = (c.levelIndex || 0) + 1;
  const hasNextLevel = Array.isArray(c.ladder) && nextIdx < c.ladder.length;

  // 3/3 -> NAIK JABATAN + NAIK GAJI BESAR + BOS +12
  if (correct >= 3) {
    const raisePct = 0.25 + (nextIdx * 0.03);
    c.salary = Math.round(c.salary * (1 + Math.min(0.45, raisePct)));
    if (hasNextLevel) {
      c.levelIndex = nextIdx;
      c.title = c.ladder[nextIdx];
      c.yearsInLevel = 0;
    }
    c.performance = clamp(c.performance + 8, 70, 95);
    if (boss) {
      boss.closeness = clamp(boss.closeness + 12);
      boss.respect = clamp((boss.respect ?? 60) + 12);
      boss.memories = boss.memories || [];
      boss.memories.unshift(`Lulus sempurna uji promosi ke ${c.title} (Umur ${state.char?.age ?? 0} th)`);
    }
    applyStatDelta(state, { kebahagiaan: 12, repSekolah: 10 });
    if (c.fameAtTop && c.levelIndex >= c.ladder.length - 1) {
      applyStatDelta(state, { ketenaran: 35 });
    }
    setStage(state, 'kantor', 'happy', `Promosi: ${c.title}`);
    addLog(state, `Sempurna (3/3)! Aku resmi naik jabatan menjadi ${c.title} dengan gaji baru ${rp(c.salary)}/bulan!`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: hasNextLevel ? 'NAIK JABATAN! (3/3)' : 'APRESIASI PUNCAK! (3/3)',
        body: `Kamu menjawab sempurna! Jabatan barumu: ${c.title} dengan gaji ${rp(c.salary)}/bln.`,
        barLabel: 'Performa Kerja',
        barValue: c.performance
      }
    };
  }

  // 2/3 -> TIDAK NAIK JABATAN, TAPI NAIK GAJI 5-10% + BOS +4!
  if (correct === 2) {
    const inc = Math.round(c.salary * 0.08);
    c.salary += inc;
    if (boss) boss.closeness = clamp(boss.closeness + 4);
    applyStatDelta(state, { repSekolah: 3, kebahagiaan: 4 });
    addLog(state, `Hasil uji promosiku cukup baik (2/3). Bos berkata: "Belum waktunya promosi jabatan, tapi kinerjamu bagus—gajimu aku naikkan ${rp(inc)}/bulan tahun ini."`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Belum Naik Jabatan, Gaji Naik! (2/3)',
        body: `"Belum waktunya promosi, tapi kinerjamu bagus—gajimu aku naikkan ${rp(inc)}/bln tahun ini."`,
        barLabel: 'Hubungan Bos',
        barValue: boss ? boss.closeness : 70
      }
    };
  }

  // 1/3 -> GAGAL
  if (correct === 1) {
    if (boss) boss.closeness = clamp(boss.closeness - 2);
    applyStatDelta(state, { stres: 4 });
    addLog(state, 'Uji promosiku hanya benar 1/3. Atasan memintaku memperdalam materi profesi sebelum mengajukan lagi tahun depan.', { tone: 'warn' });
    return {
      ok: true,
      resultCard: {
        title: 'Promosi Ditolak (1/3)',
        body: 'Atasan memintamu belajar lebih banyak sebelum mencoba promosi tahun depan.',
        barLabel: 'Performa Kerja',
        barValue: c.performance
      }
    };
  }

  // 0/3 -> GAGAL TOTAL
  if (boss) boss.closeness = clamp(boss.closeness - 7);
  c.performance = clamp(c.performance - 10);
  applyStatDelta(state, { repSekolah: -5, stres: 8, kebahagiaan: -5 });
  addLog(state, 'Uji promosiku gagal total (0/3)! Performa dan penilaian atasan terhadapku menurun.', { tone: 'bad' });
  return {
    ok: true,
    resultCard: {
      title: 'Gagal Total (0/3)',
      body: 'Jawabanmu meleset semua. Atasan kecewa dan penilaian performamu menurun.',
      barLabel: 'Performa Kerja',
      barValue: c.performance
    }
  };
}

export function estimatePromoQuizPassChance(state) {
  const intel = Number(state?.char?.stats?.kecerdasan ?? 50);
  const disiplin = Number(state?.char?.hidden?.disiplin ?? 50);
  const perf = Number(state?.career?.performance ?? 70);
  const boss = state?.career?.coworkers?.find((x) => x.isBoss);
  const bossAdj = boss ? (Number(boss.closeness ?? 60) - 60) * 0.15 : 0;
  const curJob = (state?.career?.jobId ? getAllFullJobs().find((j) => j.id === state.career.jobId) : null) || state?.career || null;
  const ts = getCareerTalentAndSkillBonus(state, curJob);
  const cert = getCertificationCareerBonus(state, curJob);
  const weighted = intel * 0.35 + disiplin * 0.25 + perf * 0.40 + bossAdj + ts.perfBonus + Math.round(cert.promoBonus * 100);
  const pct = clamp(Math.round(weighted * 0.90 + 8), 20, 95);
  return {
    pct,
    prob: pct / 100,
    talentPerfBonus: ts.perfBonus,
    certBonusPct: Math.round(cert.promoBonus * 100),
    certLabels: cert.labels
  };
}

export function autoResolvePromotionQuiz(state) {
  const est = estimatePromoQuizPassChance(state);
  const rng = getRng(state);
  let correct = 1;
  if (rng.chance(est.prob * 0.72)) {
    correct = 3;
  } else if (rng.chance(est.prob)) {
    correct = 2;
  } else {
    correct = 1;
  }
  const res = resolvePromotionQuiz(state, correct);
  if (res?.resultCard?.body) {
    res.resultCard.body = `${res.resultCard.body} (Uji Promosi Otomatis · Peluang Lulus ~${est.pct}%)`;
  }
  return { ...res, autoResolved: true, chancePct: est.pct, correct };
}

// ===== WORKPLACE ACTIONS & CERTIFICATIONS =====
export function workAction(state, type) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa melakukan aktivitas kantor saat menjalani masa tahanan.' };
  const c = state.career;
  if (!c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan.' };
  const rng = getRng(state);
  const inIndonesia = !state.char.country || state.char.country === 'Indonesia';
  const hasS1Now = (state.edu?.ijazahTertinggi || '').includes('S1') || (state.edu?.ijazahList || []).some((x) => x.includes('S1'));
  setStage(state, 'kantor', 'work', c.title);

  if (type === 'overtime') {
    if ((state.quotas.overtime || 0) >= 2) return { ok: false, msg: 'Batas kerja giat/lembur 2×/tahun sudah penuh.' };
    state.quotas.overtime = (state.quotas.overtime || 0) + 1;
    const curJob = getAllFullJobs().find((j) => j.id === c.jobId);
    const ts = computeCareerTalentSkillBonus(state, curJob);
    const extraPerf = Math.max(0, Math.min(4, Math.floor(ts.perfBonus / 2)));
    c.performance = clamp(c.performance + 10 + extraPerf);
    const bonus = Math.round(c.salary * 0.25);
    addIncome(state, 'Gaji', `Uang lembur (${c.company})`, bonus);
    applyStatDelta(state, { stres: 8, kesehatan: -3, repSekolah: 4 });
    const bonusNote = extraPerf > 0 ? ` (Sinergi bakat/skill +${extraPerf}% performa)` : '';
    addLog(state, `Aku bekerja lembur menuntaskan target di ${c.company} (+${rp(bonus)}).${bonusNote}`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Kerja Lembur Tuntas', body: `Performamu meningkat dan kamu menerima uang lembur ${rp(bonus)}.${bonusNote}`, barLabel: 'Performa Kerja', barValue: c.performance } };
  }

  if (type === 'raise') {
    if (c.isAsn || c.isMil) return { ok: false, msg: 'Gaji ASN/TNI/Polri mengikuti kenaikan pangkat berkala & promosi golongan.' };
    if ((state.quotas.raise || 0) >= 1) return { ok: false, msg: 'Maksimal 1× minta naik gaji per tahun.' };
    state.quotas.raise = 1;
    if (c.performance >= 72 && rng.chance(0.62)) {
      const inc = Math.round(c.salary * 0.12);
      c.salary += inc;
      applyStatDelta(state, { kebahagiaan: 8 });
      addLog(state, `Atasan menyetujui permintaan kenaikan gajiku sebesar ${rp(inc)}/bulan!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Kenaikan Gaji Disetujui!', body: `Gaji bulananku naik ${rp(inc)} menjadi ${rp(c.salary)}/bln.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    applyStatDelta(state, { stres: 4, repSekolah: -4 });
    addLog(state, 'Permohonan kenaikan gajiku ditolak manajemen karena performa dinilai belum mencolok.', { tone: 'warn' });
    return { ok: false, resultCard: { title: 'Permintaan Ditolak', body: 'Manajemen menolak kenaikan gaji dan reputasi kantormu sedikit turun.', barLabel: 'Reputasi Kantor', barValue: state.char.reputation.sekolahKantor } };
  }

  if (type === 'leave') {
    if (getQuotaCount(state.quotas.act, 'cuti_kantor') >= 1) return { ok: false, msg: 'Cuti tahunan sudah diambil tahun ini.' };
    bumpQuota(state.quotas.act, 'cuti_kantor');
    markActivityDone(state, 'leisure');
    applyStatDelta(state, { stres: -18, kebahagiaan: 10, kesehatan: 5 });
    addLog(state, 'Aku mengambil cuti tahunan untuk rehat penuh dari tekanan kantor.', { tone: 'good' });
    return { ok: true, resultCard: { title: 'Cuti Tahunan Segar!', body: 'Stres kerjamu turun drastis dan pikiran kembali jernih.', barLabel: 'Stres', barValue: state.char.hidden.stres } };
  }

  if (type === 'retire') {
    if (state.char.age < 56 && c.years < 20) return { ok: false, msg: 'Pensiun dini/normal membutuhkan usia ≥ 56 th atau masa kerja ≥ 20 tahun.' };
    const pesangon = Math.round(c.salary * Math.max(4, Math.min(18, c.years)));
    const monthlyPen = Math.round(c.salary * (c.isAsn || c.isMil ? 0.6 : 0.4));
    addIncome(state, 'Gaji', `Pesangon pensiun (${c.title})`, pesangon);
    let jhtClaimed = 0;
    if ((state.finance?.jhtBalance || 0) > 0) {
      const jhtRes = claimJhtBalance(state, 'pensiun');
      if (jhtRes.ok) jhtClaimed = jhtRes.amount || 0;
    }
    c.history.push({ title: c.title, company: c.company, years: c.years, postS1: hasS1Now });
    c.retired = true;
    c.pension = monthlyPen;
    c.jobId = null;
    c.title = `Pensiunan ${c.title}`;
    c.salary = 0;
    c.coworkers = [];
    if (inIndonesia && state.char.bpjsStatus === 'ppu') {
      state.char.bpjsStatus = 'mandiri_aktif';
    }
    applyStatDelta(state, { kebahagiaan: 14, stres: -20 });
    const jhtTxt = jhtClaimed > 0 ? ` dan JHT BPJS TK cair ${rp(jhtClaimed)}` : '';
    addLog(state, `Aku resmi pensiun dengan pesangon ${rp(pesangon)}${jhtTxt}, serta dana pensiun ${rp(monthlyPen)}/bln.`, { tone: 'good' });
    return {
      ok: true,
      pesangon,
      jhtClaimed,
      resultCard: {
        title: 'Selamat Purna Tugas!',
        body: `Kamu menerima pesangon ${rp(pesangon)}${jhtTxt} dan pensiun ${rp(monthlyPen)}/bln.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  if (type === 'resign') {
    const old = c.title;
    const wasAbroadNonRemote = Boolean(c.isAbroadJob && !c.isRemote);
    c.history.push({ title: c.title, company: c.company, years: c.years, postS1: hasS1Now });
    c.jobId = null; c.title = null; c.company = null; c.salary = 0;
    c.isAsn = null; c.asnProbation = false; c.isMil = null; c.isPolitik = false;
    c.isAbroadJob = false; c.abroadCountry = null; c.isRemote = false; c.lpdpExemptEligible = false;
    c.coworkers = [];
    c.spKantor = 0; c.spCount = 0; c.pendingSituation = null; c.pendingChallenge = null; c.poachOffer = null;
    ensureWorkProgressionState(state);
    if (wasAbroadNonRemote && isCharacterAbroad(state) && state.char.visa?.category === 'work_sponsored') {
      setActiveVisa(state, {
        code: 'Grace Period',
        label: 'Masa Tenggang (Resign)',
        category: 'grace_period',
        country: state.char.country,
        yearsLeft: 1,
        sponsorCompany: null,
        partTimeOnly: true
      });
    }
    if (inIndonesia && state.char.bpjsStatus === 'ppu') {
      state.char.bpjsStatus = 'mandiri_aktif';
    }
    addLog(state, `Aku mengajukan pengunduran diri dari posisi ${old}.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Resmi Resign', body: `Kamu mengundurkan diri dari ${old}.`, barLabel: 'Stres', barValue: state.char.hidden.stres } };
  }

  return { ok: false, msg: 'Aksi tidak dikenal.' };
}

export function takeCertification(state, certId, payment = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengikuti pelatihan luar saat menjalani masa tahanan.' };
  const cert = CERTIFICATIONS.find((x) => x.id === certId);
  if (!cert) return { ok: false, msg: 'Pelatihan tidak ditemukan.' };
  if (cert.movedToEducation) {
    return { ok: false, msg: 'Program ini telah dipindahkan ke Tab Sekolah → Lanjut Studi (tab Profesi).' };
  }
  if (state.career.certifications?.includes(cert.id)) return { ok: false, msg: 'Kamu sudah memiliki sertifikasi ini.' };
  if (Array.isArray(cert.reqMajors) && cert.reqMajors.length) {
    const hasMaj = hasMajorInHistory(state, cert.reqMajors, { allowLegacyUnspecified: false, minRank: 4 });
    if (!hasMaj) {
      return { ok: false, msg: `Wajib memiliki latar S1 ${cert.reqMajors.join(' / ')} terlebih dahulu untuk mengikuti ${cert.name}.` };
    }
  }
  if (cert.reqAdaptIfAbroad === 'adaptasi_hukum_ri') {
    const cred = hasProfessionCredential(state, 'hukum', { targetCountry: 'Indonesia' });
    if (!cred.ok) {
      return { ok: false, msg: cred.reason || 'Lulusan Hukum luar negeri wajib menyelesaikan Adaptasi Hukum RI terlebih dahulu.' };
    }
  }
  const year = currentYear(state);
  if (cert.minYear && false) return { ok: false, msg: '' };
  const cost = eraCost(cert.cost, year);
  const pay = processPayment(state, cost, payment.mode, payment.selfAmount, cert.name);
  if (!pay.ok) return pay;
  if (!Array.isArray(state.career.certifications)) state.career.certifications = [];
  state.career.certifications.push(cert.id);
  state.career.industryReputation = clamp((Number(state.career.industryReputation) || 0) + 5, 0, 100);
  applyStatDelta(state, { kecerdasan: 4, disiplin: 4 });
  addLog(state, `Aku menyelesaikan ${cert.name} (${pay.label})! Pintu promosi jabatan lebih tinggi kini terbuka.`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Sertifikasi Lulus!',
      body: `Kamu mengantongi ${cert.name} (${pay.label}).`,
      barLabel: 'Kecerdasan',
      barValue: state.char.stats.kecerdasan
    }
  };
}

// ===== COWORKER, BOS & HRD INTERACTIONS =====
export function interactCoworker(state, cwId, action) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa berinteraksi dengan rekan kantor saat menjalani masa tahanan.' };
  const cw = state.career.coworkers?.find((x) => x.id === cwId);
  if (!cw) return { ok: false, msg: 'Rekan kantor tidak ditemukan.' };
  const rng = getRng(state);
  const year = currentYear(state);
  const isPos = !['insult', 'prank', 'report_hrd', 'protest', 'titip_absen'].includes(action);

  const cwLabels = {
    progress_report: 'melaporkan progres', suck_up: 'memuji atasan', lunch: 'mengajak makan siang',
    coffee: 'mengajak ngopi', arisan: 'mengajak arisan kantor', ask_help: 'meminta bantuan tugas',
    help_cw: 'membantu pekerjaan', gossip: 'bergosip kantor', titip_absen: 'titip absen',
    befriend: 'mengajak berteman', cinlok: 'mengajak pacaran', insult: 'menyindir',
    protest: 'memprotes beban kerja', report_hrd: 'melaporkan ke HRD'
  };
  if (action === 'cinlok' && !isBothAdults(state, cw)) {
    return { ok: false, msg: 'Interaksi romantis hanya untuk usia 18 tahun ke atas.', resultCard: { title: 'Belum Memenuhi Syarat Usia', ribbonTone: 'amber', ico: 'lock', body: 'Interaksi romantis hanya tersedia jika kedua karakter berusia 18 tahun ke atas.' } };
  }

  // Cek kecukupan dana dulu sebelum cek kesal, lalu potong uang hanya jika rekan tidak menolak!
  if (action === 'lunch' || action === 'coffee') {
    const cost = eraCost(action === 'lunch' ? 45000 : 30000, year);
    if (getLiquidFunds(state).total < cost) {
      return { ok: false, msg: `Kas & saldo rekening tidak cukup (${rp(cost)}). Pilih opsi "Bawa bekal / ikut ngobrol saja" yang gratis.`, freeAlternative: 'bring_lunch' };
    }
    const angryCw = checkRepeatInteractionAnger(state, cw, `cw_${action}`, cwLabels[action] || action);
    if (angryCw) return angryCw;
    const spMeal = spendLiquidMoney(state, 'Gaya Hidup', `${action === 'lunch' ? 'Makan siang' : 'Ngopi'} bersama ${cw.name}`, cost, { mandatory: false });
    if (!spMeal.ok) {
      return { ok: false, msg: `Kas & saldo rekening tidak cukup (${rp(cost)}). Pilih opsi "Bawa bekal / ikut ngobrol saja" yang gratis.`, freeAlternative: 'bring_lunch' };
    }
    setStage(state, 'kantor', 'chat', `${cw.name} (${cw.role})`);
    markActivityDone(state, 'social');
    cw.closeness = clamp(cw.closeness + (action === 'lunch' ? 8 : 6));
    applyStatDelta(state, { stres: -4, kebahagiaan: 4 });
    addLog(state, `Aku mengajak ${cw.name} ${action === 'lunch' ? 'makan siang di warteg/kantin' : 'ngopi santai di pantry'} (${rp(cost)}).`, { tone: 'good' });
    return { ok: true, resultCard: { title: action === 'lunch' ? 'Makan Siang Akrab' : 'Ngopi Santai', body: `Suasana kerja terasa jauh lebih cair bersama ${cw.name} (${rp(cost)}).`, barLabel: 'Kedekatan', barValue: cw.closeness } };
  }

  if (action === 'arisan') {
    const cost = eraCost(120000, year);
    if (getLiquidFunds(state).total < cost) {
      return { ok: false, msg: `Kas & saldo rekening tidak cukup (${rp(cost)}).` };
    }
    const angryCw = checkRepeatInteractionAnger(state, cw, `cw_${action}`, cwLabels[action] || action);
    if (angryCw) return angryCw;
    const spAr = spendLiquidMoney(state, 'Gaya Hidup', 'Arisan / patungan kantor', cost, { mandatory: false });
    if (!spAr.ok) return spAr;
    setStage(state, 'kantor', 'chat', `${cw.name} (${cw.role})`);
    markActivityDone(state, 'social');
    state.career.coworkers.filter((x) => !x.isBoss).forEach((x) => { x.closeness = clamp(x.closeness + 6); });
    applyStatDelta(state, { repSekolah: 5, kebahagiaan: 4 });
    addLog(state, `Aku ikut patungan kado & arisan kantor (${rp(cost)}). Seluruh rekan tim semakin kompak.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Solidaritas Kantor!', body: 'Hubungan dengan seluruh rekan sekantor meningkat.', barLabel: 'Reputasi Kantor', barValue: state.char.reputation.sekolahKantor } };
  }

  const angryCw = checkRepeatInteractionAnger(state, cw, `cw_${action}`, cwLabels[action] || action);
  if (angryCw) return angryCw;

  setStage(state, 'kantor', isPos ? 'chat' : 'insult', `${cw.name} (${cw.role})`);
  markActivityDone(state, 'social');

  if (action === 'progress_report') {
    state.career.performance = clamp(state.career.performance + 5);
    cw.closeness = clamp(cw.closeness + 5);
    cw.respect = clamp((cw.respect ?? 60) + 5);
    addLog(state, `Aku memaparkan laporan progres dan inisiatif kerja ke ${cw.name}. Ia mengapresiasi keseriusanku.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Laporan Diapresiasi', body: `${cw.name} puas dengan inisiatif kerjamu.`, barLabel: 'Performa Kerja', barValue: state.career.performance } };
  }

  if (action === 'suck_up') {
    cw.closeness = clamp(cw.closeness + 10);
    // Rekan sekantor lain turun -4 karena dicap penjilat!
    state.career.coworkers.filter((x) => !x.isBoss).forEach((x) => { x.closeness = clamp(x.closeness - 4); });
    addLog(state, `Aku memuji dan mencari muka di hadapan ${cw.name}. Bos senang (+10), tapi rekan sekantor lain melirik sinis (-4).`, { tone: 'twist' });
    return { ok: true, resultCard: { title: 'Bos Senang, Rekan Sinis', body: `Kedekatan dengan Bos naik, namun rekan kerja lain menganggapmu penjilat (-4).`, barLabel: 'Hubungan Bos', barValue: cw.closeness } };
  }

  if (action === 'bring_lunch') {
    cw.closeness = clamp(cw.closeness + 4);
    applyStatDelta(state, { stres: -2, kebahagiaan: 2 });
    addLog(state, `Aku membawa bekal sendiri dan ikut mengobrol santai bersama ${cw.name} saat istirahat.`);
    return { ok: true, resultCard: { title: 'Bawa Bekal Bareng', body: `Tetap akrab dengan ${cw.name} tanpa mengeluarkan uang jajan.`, barLabel: 'Kedekatan', barValue: cw.closeness } };
  }

  if (action === 'ask_help') {
    if (cw.closeness < 50) {
      applyStatDelta(state, { stres: 3 });
      addLog(state, `Aku meminta bantuan tugas ke ${cw.name}, tetapi ia menolak dingin karena kami belum cukup akrab.`, { tone: 'warn' });
      return { ok: true, resultCard: { title: 'Ditolak Rekan', body: `${cw.name} menolak membantu tugasmu (butuh kedekatan ≥ 50%).`, barLabel: 'Kedekatan', barValue: cw.closeness } };
    }
    state.career.performance = clamp(state.career.performance + 6);
    cw.utangBudi = clamp((cw.utangBudi || 0) + 8);
    applyStatDelta(state, { stres: -4 });
    addLog(state, `${cw.name} membantuku merapikan tugas kantor yang menumpuk. Performaku naik dan stres berkurang!`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Kolaborasi Sukses!', body: `${cw.name} membantumu menyelesaikan tenggat kerja.`, barLabel: 'Performa Kerja', barValue: state.career.performance } };
  }

  if (action === 'help_cw') {
    cw.closeness = clamp(cw.closeness + 9);
    cw.trust = clamp((cw.trust ?? 60) + 10);
    state.career.performance = clamp(state.career.performance + 4);
    applyStatDelta(state, { stres: 5 });
    addLog(state, `Aku membantu menggantikan shift/pekerjaan ${cw.name}. Kepercayaannya padaku melonjak meski badanku agak lelah.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Rekan Sangat Terbantu', body: `${cw.name} sangat berterima kasih atas bantuanmu.`, barLabel: 'Kedekatan', barValue: cw.closeness } };
  }

  if (action === 'gossip') {
    const boss = state.career.coworkers.find((x) => x.isBoss);
    if (cw.trait === 'penjilat' || (cw.professionalism >= 75 && rng.chance(0.5))) {
      if (boss) boss.closeness = clamp(boss.closeness - 15);
      applyStatDelta(state, { repSekolah: -10, stres: 8 });
      addLog(state, `Sial! Gosip kantorku dibocorkan oleh ${cw.name} langsung ke telinga atasan!`, { tone: 'bad' });
      return { ok: true, resultCard: { title: 'Gosip Bocor ke Bos!', body: `${cw.name} melaporkan obrolanmu ke atasan!`, barLabel: 'Reputasi Kantor', barValue: state.char.reputation.sekolahKantor } };
    }
    cw.closeness = clamp(cw.closeness + 9);
    applyStatDelta(state, { kebahagiaan: 4 });
    addLog(state, `Aku dan ${cw.name} bergosip seru di sudut pantry soal drama kantor.`);
    return { ok: true, resultCard: { title: 'Gosip Pantry Seru', body: `${cw.name} tertawa mendengar ceritamu.`, barLabel: 'Kedekatan', barValue: cw.closeness } };
  }

  if (action === 'titip_absen') {
    if (rng.chance(0.42)) {
      state.career.spKantor = Math.min(3, (state.career.spKantor || 0) + 1);
      applyStatDelta(state, { integritas: -10, repSekolah: -10, stres: 10 });
      addLog(state, `Aksi titip absenku ketahuan HRD! Aku dijatuhi Surat Peringatan (SP ${state.career.spKantor}/3).`, { tone: 'bad' });
      return { ok: true, resultCard: { title: `Kena SP ${state.career.spKantor}/3!`, body: 'HRD memergoki aksi titip absenmu.', barLabel: 'Reputasi Kantor', barValue: state.char.reputation.sekolahKantor } };
    }
    applyStatDelta(state, { stres: -6, integritas: -5 });
    addLog(state, `${cw.name} berhasil menutupi keterlambatanku hari ini tanpa ketahuan HRD.`, { tone: 'twist' });
    return { ok: true, resultCard: { title: 'Lolos dari HRD', body: 'Kamu selamat dari potongan absen hari ini, meski integritas menurun.', barLabel: 'Integritas', barValue: state.char.hidden.integritas } };
  }

  if (action === 'befriend') {
    return performRoleRelAction(state, cw.id, 'add_friend');
  }

  if (action === 'cinlok') {
    return performRoleRelAction(state, cw.id, 'ask_out');
  }

  if (action === 'insult' || action === 'protest') {
    cw.closeness = clamp(cw.closeness - 16);
    applyStatDelta(state, { stres: 5, repSekolah: -6 });
    if (cw.isBoss && rng.chance(0.38)) {
      return firePlayer(state, `Konflik terbuka dengan atasan (${cw.name})`);
    }
    addLog(state, `Aku berdebat panas dan menyindir ${cw.name} di kantor. Suasana tim jadi tegang.`, { tone: 'bad' });
    return { ok: true, resultCard: { title: 'Konflik Kantor', body: `Hubunganmu dengan ${cw.name} merenggang tajam.`, barLabel: 'Kedekatan', barValue: cw.closeness } };
  }

  if (action === 'report_hrd') {
    cw.closeness = 0;
    applyStatDelta(state, { repSekolah: 3, stres: 4 });
    addLog(state, `Aku melaporkan perilaku ${cw.name} ke bagian HRD untuk ditindaklanjuti secara resmi.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Laporan Masuk HRD', body: `HRD mencatat laporanmu terhadap ${cw.name}.`, barLabel: 'Reputasi Kantor', barValue: state.char.reputation.sekolahKantor } };
  }

  return { ok: false, msg: 'Aksi tidak dikenal.' };
}

export function firePlayer(state, reason) {
  const c = state.career;
  const hasS1Now = (state.edu?.ijazahTertinggi || '').includes('S1') || (state.edu?.ijazahList || []).some((x) => x.includes('S1'));
  const old = {
    jobId: c.jobId, title: c.title, company: c.company, salary: c.salary,
    sector: c.sector, cat: c.cat, ladder: c.ladder, promoRules: c.promoRules,
    quizCat: c.quizCat, levelIndex: c.levelIndex,
    isAsn: c.isAsn || null, asnProbation: Boolean(c.asnProbation),
    contractLeft: c.contractLeft || 0, golongan: c.golongan || null,
    isMil: c.isMil || null, isPolitik: Boolean(c.isPolitik),
    bup: c.bup || 58, reqMotor: Boolean(c.reqMotor),
    bpjsStatus: state.char.bpjsStatus
  };
  c.firedLastJob = old;
  if (c.jobId && !c.blacklist.includes(c.jobId)) c.blacklist.push(c.jobId);
  c.history.push({ title: c.title, company: c.company, years: c.years, fired: true, postS1: hasS1Now });
  const wasAbroadNonRemote = Boolean(c.isAbroadJob && !c.isRemote);
  c.jobId = null; c.title = null; c.company = null; c.salary = 0;
  c.isAsn = null; c.asnProbation = false; c.contractLeft = 0; c.golongan = null; c.isMil = null; c.isPolitik = false;
  c.isAbroadJob = false; c.abroadCountry = null; c.isRemote = false; c.lpdpExemptEligible = false;
  c.coworkers = [];
  c.spKantor = 0; c.spCount = 0; c.pendingSituation = null; c.pendingChallenge = null; c.poachOffer = null;
  ensureWorkProgressionState(state);
  if (wasAbroadNonRemote && isCharacterAbroad(state) && (state.char.visaStatus === 'work' || state.char.visa?.category === 'work_sponsored')) {
    setActiveVisa(state, {
      code: 'Grace Period',
      label: 'Masa Tenggang (PHK)',
      category: 'grace_period',
      country: state.char.country,
      yearsLeft: 1,
      sponsorCompany: null,
      partTimeOnly: true
    });
  }
  if ((!state.char.country || state.char.country === 'Indonesia') && state.char.bpjsStatus === 'ppu') {
    state.char.bpjsStatus = 'mandiri_aktif';
  }
  applyStatDelta(state, { kebahagiaan: -18, stres: 14, repSekolah: -15 });
  const reasonStr = String(reason || '');
  if (!/ott|kpk|penjara|tahanan|kriminal|korupsi/i.test(reasonStr)) {
    const year = currentYear(state);
    addLegalGrievance(state, {
      kind: 'phk_sepihak',
      title: `PHK Sepihak (${old.company || 'Perusahaan'})`,
      defendant: old.company || 'Perusahaan Lama',
      maxPayout: Math.max(eraCost(25000000, year), Math.round((old.salary || 0) * 6))
    });
  }
  addLog(state, `Kabar pahit: Aku dipecat (PHK) dari ${old.company} karena ${reason}. Instansi ini kini masuk Daftar Hitam lamaranku.`, { tone: 'bad' });
  state.modalQueue.push({ type: 'fired_modal', oldJob: old, reason });
  return { ok: true, msg: 'Kamu dipecat (PHK)!' };
}

export function begJobBack(state, oldJob) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa memohon kembali bekerja saat menjalani masa tahanan.' };
  const targetJob = oldJob || state.career?.firedLastJob;
  if (!targetJob || !targetJob.jobId) return { ok: false, msg: 'Tidak ada data pekerjaan sebelumnya untuk dimohon kembali.' };
  if (state.career?.jobId) return { ok: false, msg: 'Kamu sudah memiliki pekerjaan aktif saat ini.' };
  const rng = getRng(state);
  state.career.firedLastJob = null;
  if (rng.chance(0.24)) {
    state.career.jobId = targetJob.jobId;
    state.career.title = targetJob.title;
    state.career.company = targetJob.company;
    state.career.salary = Math.round(targetJob.salary * 0.9);
    state.career.sector = targetJob.sector;
    state.career.cat = targetJob.cat;
    state.career.ladder = targetJob.ladder || [targetJob.title];
    state.career.promoRules = targetJob.promoRules || [];
    state.career.quizCat = targetJob.quizCat || 'korporat';
    state.career.levelIndex = targetJob.levelIndex || 0;
    state.career.isAsn = targetJob.isAsn || null;
    state.career.asnProbation = Boolean(targetJob.asnProbation);
    state.career.contractLeft = targetJob.contractLeft || 0;
    state.career.golongan = targetJob.golongan || null;
    state.career.isMil = targetJob.isMil || null;
    state.career.isPolitik = Boolean(targetJob.isPolitik);
    state.career.bup = targetJob.bup || 58;
    state.career.reqMotor = Boolean(targetJob.reqMotor);
    state.career.spKantor = 2;
    state.career.performance = 55;
    state.career.blacklist = state.career.blacklist.filter((x) => x !== targetJob.jobId);
    state.career.coworkers = generateCoworkers(state, targetJob.company, Boolean(targetJob.isMil));
    if ((!state.char.country || state.char.country === 'Indonesia') && (targetJob.bpjsStatus === 'ppu' || isFormalJobForBpjsTk(state.career))) {
      state.char.bpjsStatus = 'ppu';
    }
    reconcileSharedNpcs(state);
    addLog(state, `Keajaiban! Setelah aku memohon maaf dengan tulus, bos memberiku kesempatan terakhir di ${targetJob.company} (SP 2 aktif).`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Diterima Kembali!', body: `Bos melunak dan memberimu kesempatan terakhir di ${targetJob.company}.`, barLabel: 'Performa Kerja', barValue: 55 } };
  }
  applyStatDelta(state, { kebahagiaan: -8, stres: 6 });
  addLog(state, `Permohonanku ditolak mentah-mentah. Aku pulang membawa kardus barang kerjaku dari ${targetJob.company}.`, { tone: 'bad' });
  return { ok: false, resultCard: { title: 'Permohonan Ditolak', body: 'Keputusan pemecatan sudah final. Cari peluang kerja baru.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

// ===== WIRAUSAHA & TANGGA BISNIS (UMKM -> BERCABANG -> PT MENENGAH -> HOLDING -> IPO) =====
function getBusinessLevelMultiplier(level) {
  if (level === 'Tbk (IPO)') return 5.8;
  if (level === 'Holding Group') return 4.6;
  if (level === 'PT Menengah') return 3.6;
  if (level === 'Bercabang') return 2.8;
  return 2.1;
}

export function recalcBusinessValuation(biz) {
  if (!biz) return 0;
  const netYear = Math.max(1200000, Math.round((Number(biz.monthlyNet) || 1500000) * 12));
  const lvlMult = getBusinessLevelMultiplier(biz.level);
  const branchBonus = 1 + Math.max(0, (Number(biz.branches) || 1) - 1) * 0.12;
  const repFactor = 0.72 + (clamp(Number(biz.reputation) || 55, 10, 100) / 145);
  const moraleFactor = 0.85 + (clamp(Number(biz.morale) || 70, 10, 100) / 350);
  const val = Math.max(10000000, Math.round(netYear * lvlMult * branchBonus * repFactor * moraleFactor));
  biz.valuation = val;
  return val;
}

export function ensureBusinessFields(biz, year = 2025) {
  if (!biz || typeof biz !== 'object') return biz;
  if (typeof biz.staff !== 'number' || !Number.isFinite(biz.staff) || biz.staff < 1) biz.staff = 1;
  if (typeof biz.cashBox !== 'number' || !Number.isFinite(biz.cashBox)) {
    biz.cashBox = (typeof biz.cash === 'number' && Number.isFinite(biz.cash)) ? biz.cash : 0;
  }
  if (typeof biz.monthlyNet !== 'number' || !Number.isFinite(biz.monthlyNet) || biz.monthlyNet <= 0) {
    biz.monthlyNet = eraCost(2600000, year);
  }
  if (typeof biz.lossStreak !== 'number' || !Number.isFinite(biz.lossStreak)) biz.lossStreak = 0;
  if (typeof biz.branches !== 'number' || !Number.isFinite(biz.branches) || biz.branches < 1) biz.branches = 1;
  if (typeof biz.shareOwnedPct !== 'number' || !Number.isFinite(biz.shareOwnedPct)) biz.shareOwnedPct = 100;
  biz.shareOwnedPct = clampFloat(biz.shareOwnedPct, 10, 100);
  if (typeof biz.morale !== 'number' || !Number.isFinite(biz.morale)) biz.morale = 72;
  biz.morale = clamp(biz.morale, 0, 100);
  if (typeof biz.reputation !== 'number' || !Number.isFinite(biz.reputation)) biz.reputation = 55;
  biz.reputation = clamp(biz.reputation, 0, 100);
  if (!['margin', 'ekspansi', 'karyawan'].includes(biz.strategy)) biz.strategy = 'margin';
  if (typeof biz.ipoListed !== 'boolean') biz.ipoListed = false;
  if (biz.ipoCode === undefined) biz.ipoCode = null;
  if (typeof biz.isHolding !== 'boolean') biz.isHolding = false;
  if (!Array.isArray(biz.subsidiaries)) biz.subsidiaries = [];
  if (typeof biz.lastAnnualProfit !== 'number' || !Number.isFinite(biz.lastAnnualProfit)) {
    biz.lastAnnualProfit = Math.round(biz.monthlyNet * 9);
  }
  if (!biz.level) {
    if (biz.ipoListed) biz.level = 'Tbk (IPO)';
    else if (biz.isHolding) biz.level = 'Holding Group';
    else if (biz.bizType === 'pt_besar' || biz.branches >= 4) biz.level = 'PT Menengah';
    else if (biz.branches >= 2) biz.level = 'Bercabang';
    else biz.level = 'UMKM';
  }
  if (typeof biz.valuation !== 'number' || !Number.isFinite(biz.valuation) || biz.valuation <= 0) {
    recalcBusinessValuation(biz);
  }
  return biz;
}

function makeIpoTickerCode(state, bizName) {
  const m = ensureMarketState(state);
  const letters = String(bizName || 'NUSA').toUpperCase().replace(/[^A-Z]/g, '');
  let base = (letters.slice(0, 4) || 'NUSA').padEnd(4, 'X');
  if (!m.stocks[base]) return base;
  for (let i = 1; i <= 99; i++) {
    const alt = `${base.slice(0, 3)}${i}`;
    if (!m.stocks[alt]) return alt;
  }
  return `TBK${Math.floor(10 + Math.random() * 89)}`;
}

export function openBusiness(state, bizId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa membuka usaha baru saat menjalani masa tahanan.' };
  if (state.char.age < 18) return { ok: false, msg: 'Wirausaha formal baru terbuka usia 18+.' };
  const b = BUSINESS_CATALOG.find((x) => x.id === bizId);
  if (!b) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const abroadNow = isCharacterAbroad(state);
  const GLOBAL_REMOTE_BIZ_IDS = new Set(['cv_jasa', 'pt_besar']);
  if (abroadNow && !GLOBAL_REMOTE_BIZ_IDS.has(b.id)) {
    return {
      ok: false,
      msg: 'Usaha fisik domestik hanya bisa dibuka saat berdomisili di Indonesia. Gunakan jalur Agensi/CV Jasa atau PT/Bisnis Digital saat merantau.'
    };
  }
  const year = currentYear(state);
  const modal = eraCost(b.modal, year);
  const spBiz = spendLiquidMoney(state, 'Lainnya', `Modal usaha ${b.name}`, modal, { mandatory: false });
  if (!spBiz?.ok) return spBiz;
  const startLevel = b.id === 'pt_besar' ? 'PT Menengah' : 'UMKM';
  const bizName = abroadNow
    ? (b.id === 'pt_besar' ? 'Perusahaan Terbatas (PT Global)' : 'Agensi / CV Jasa (Internasional)')
    : b.name;
  const biz = ensureBusinessFields({
    id: makeUniqueId('biz'),
    bizType: b.id,
    name: bizName,
    isRemoteAbroad: abroadNow,
    level: startLevel,
    branches: 1,
    staff: b.staff || 1,
    cashBox: Math.round(modal * 0.25),
    monthlyNet: eraCost(b.monthlyNet, year),
    shareOwnedPct: 100,
    morale: 74,
    reputation: b.id === 'pt_besar' ? 65 : 55,
    strategy: 'margin',
    ipoListed: false,
    ipoCode: null,
    isHolding: false,
    subsidiaries: [],
    lastAnnualProfit: Math.round(eraCost(b.monthlyNet, year) * 9),
    lossStreak: 0
  }, year);
  recalcBusinessValuation(biz);
  state.career.businesses.push(biz);
  setStage(state, 'angkringan_malam', 'work', bizName);
  addLog(state, `Aku merintis usaha ${bizName} (${biz.level}, ${biz.staff} karyawan) dengan modal awal ${rp(modal)}.`, { tone: 'good' });
  return { ok: true, bizId: biz.id, resultCard: { title: 'Usaha Resmi Dibuka!', body: `${bizName} (${biz.level}) mulai beroperasi dengan ${biz.staff} karyawan.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function withdrawBusinessCash(state, bizId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const biz = state.career.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  ensureBusinessFields(biz, currentYear(state));
  if (biz.cashBox <= 0) return { ok: false, msg: 'Kas usaha masih kosong.' };
  const grossDist = Math.round(biz.cashBox);
  const ownerShare = Math.round(grossDist * ((biz.shareOwnedPct ?? 100) / 100));
  biz.cashBox = 0;
  if (typeof biz.cash === 'number') biz.cash = 0;
  addIncome(state, 'Gaji', biz.ipoListed ? `Dividen pemilik ${biz.name} (${biz.shareOwnedPct}%)` : `Tarik laba usaha ${biz.name}`, ownerShare);
  addLog(state, biz.ipoListed
    ? `Aku menarik dividen pemilik (${biz.shareOwnedPct}%) dari ${biz.name} sebesar ${rp(ownerShare)} ke kas pribadi.`
    : `Aku menarik laba dari kas ${biz.name} sebesar ${rp(ownerShare)} ke dompet pribadiku.`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    amount: ownerShare,
    msg: `${biz.ipoListed ? 'Dividen' : 'Laba'} ${rp(ownerShare)} dari ${biz.name} masuk ke kas.`,
    resultCard: { title: biz.ipoListed ? 'Dividen Usaha Ditarik' : 'Laba Usaha Ditarik', body: `Saldo ${rp(ownerShare)} dari ${biz.name} masuk ke kas pribadimu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan }
  };
}

export function withdrawBusinessDividend(state, bizId) {
  return withdrawBusinessCash(state, bizId);
}

export function injectBusinessCapital(state, bizId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const biz = state.career.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  ensureBusinessFields(biz, currentYear(state));
  const amt = eraCost(5000000, currentYear(state));
  const spInj = spendMoney(state, 'Lainnya', `Tambah modal ${biz.name}`, amt, { mandatory: false });
  if (!spInj.ok) return spInj;
  biz.cashBox += amt;
  biz.monthlyNet = Math.round(biz.monthlyNet * 1.12);
  biz.staff = (biz.staff || 1) + 1;
  biz.reputation = clamp((biz.reputation || 55) + 2, 0, 100);
  recalcBusinessValuation(biz);
  addLog(state, `Aku menyuntikkan tambahan modal ${rp(amt)} ke ${biz.name} sehingga omzet dan jumlah karyawan bertambah.`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Ekspansi Usaha!', body: `Tambahan modal ${rp(amt)} meningkatkan kapasitas ${biz.name}. Valuasi kini ${rp(biz.valuation)}.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function openBusinessBranch(state, bizId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const biz = state.career.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const year = currentYear(state);
  ensureBusinessFields(biz, year);
  if (biz.branches >= 20) return { ok: false, msg: `${biz.name} sudah mencapai kapasitas maksimal 20 cabang.` };
  const branchCost = Math.max(eraCost(25000000, year), Math.round(eraCost(32000000, year) * (1 + (biz.branches - 1) * 0.22)));
  const sp = spendLiquidMoney(state, 'Lainnya', `Buka cabang baru ${biz.name}`, branchCost, { mandatory: false });
  if (!sp.ok) return sp;

  biz.branches += 1;
  biz.staff += biz.isHolding ? 5 : 3;
  biz.monthlyNet = Math.round(biz.monthlyNet * 1.28);
  biz.reputation = clamp(biz.reputation + 6, 0, 100);
  biz.morale = clamp(biz.morale + 2, 0, 100);
  if (!biz.ipoListed && !biz.isHolding) {
    if (biz.branches >= 4) biz.level = 'PT Menengah';
    else if (biz.branches >= 2) biz.level = 'Bercabang';
  }
  recalcBusinessValuation(biz);
  if (biz.ipoListed && biz.ipoCode && state.finance?.market?.stocks?.[biz.ipoCode]) {
    const st = state.finance.market.stocks[biz.ipoCode];
    st.price = Math.max(50, Math.round(biz.valuation / 100000));
    syncMarketTotalsToInvestments(state);
  }
  addLog(state, `Aku membuka cabang ke-${biz.branches} untuk ${biz.name} (${rp(branchCost)}). Skala usaha kini ${biz.level} dengan valuasi ${rp(biz.valuation)}.`, { tone: 'good' });
  return {
    ok: true,
    branches: biz.branches,
    level: biz.level,
    valuation: biz.valuation,
    resultCard: {
      title: `Cabang ke-${biz.branches} Dibuka!`,
      ribbonTone: 'mint',
      body: `${biz.name} naik kelas ke ${biz.level} (${biz.branches} cabang, ${biz.staff} staf). Valuasi kini ${rp(biz.valuation)}.`,
      barLabel: 'Reputasi Usaha',
      barValue: biz.reputation
    }
  };
}

export function setBusinessStrategy(state, bizId, strategyId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const biz = state.career.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const strat = BUSINESS_STRATEGIES.find((s) => s.id === strategyId);
  if (!strat) return { ok: false, msg: 'Strategi bisnis tidak dikenal.' };
  ensureBusinessFields(biz, currentYear(state));
  biz.strategy = strat.id;
  addLog(state, `Strategi tahunan ${biz.name} diatur ke "${strat.label}".`);
  return {
    ok: true,
    inline: true,
    strategy: strat.id,
    msg: `Strategi ${biz.name}: ${strat.label}.`,
    resultCard: { title: `Strategi: ${strat.label}`, body: strat.desc, barLabel: 'Moral Staf', barValue: biz.morale }
  };
}

export function mergeIntoHoldingGroup(state, holdingName = '') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if ((state.char?.age || 0) < 18) return { ok: false, msg: 'Pembentukan Holding Group terbuka mulai usia 18+ tahun.' };
  const year = currentYear(state);
  const businesses = state.career?.businesses || [];
  businesses.forEach((b) => ensureBusinessFields(b, year));
  const minVal = eraCost(200000000, year);
  const eligible = businesses.filter((b) => !b.ipoListed && (b.branches >= 2 || b.level !== 'UMKM' || b.valuation >= minVal));
  if (eligible.length < 2) {
    return { ok: false, msg: 'Butuh minimal 2 bisnis matang (Bercabang / PT Menengah / valuasi besar) yang belum IPO untuk digabung menjadi Holding Group.' };
  }
  const legalFee = eraCost(45000000, year);
  const sp = spendLiquidMoney(state, 'Lainnya', 'Akta pendirian Holding Group', legalFee, { mandatory: false });
  if (!sp.ok) return sp;

  const eligibleIds = new Set(eligible.map((b) => b.id));
  const surname = String(state.char?.name || 'Nusantara').trim().split(/\s+/).slice(-1)[0] || 'Nusantara';
  const groupName = (holdingName && String(holdingName).trim()) || `${surname} Holding Group`;
  const totalBranches = eligible.reduce((s, b) => s + (b.branches || 1), 0);
  const totalStaff = eligible.reduce((s, b) => s + (b.staff || 1), 0);
  const totalCash = eligible.reduce((s, b) => s + Math.max(0, Math.round(b.cashBox || 0)), 0);
  const totalNet = Math.round(eligible.reduce((s, b) => s + (b.monthlyNet || 0), 0) * 1.15);
  const avgMorale = clamp(Math.round(eligible.reduce((s, b) => s + (b.morale || 70), 0) / eligible.length) + 6, 0, 100);
  const avgRep = clamp(Math.round(eligible.reduce((s, b) => s + (b.reputation || 55), 0) / eligible.length) + 10, 0, 100);

  const holding = ensureBusinessFields({
    id: makeUniqueId('hold'),
    bizType: 'holding',
    name: groupName,
    level: 'Holding Group',
    isHolding: true,
    subsidiaries: eligible.map((b) => b.name),
    branches: totalBranches,
    staff: totalStaff,
    cashBox: totalCash,
    monthlyNet: totalNet,
    shareOwnedPct: 100,
    morale: avgMorale,
    reputation: avgRep,
    strategy: 'margin',
    ipoListed: false,
    ipoCode: null,
    lastAnnualProfit: Math.round(totalNet * 10),
    lossStreak: 0
  }, year);
  recalcBusinessValuation(holding);

  state.career.businesses = [
    ...businesses.filter((b) => !eligibleIds.has(b.id)),
    holding
  ];
  applyStatDelta(state, { kebahagiaan: 12, repKeluarga: 10, repKampung: 8 });
  addLog(state, `Aku menggabungkan ${eligible.length} anak usaha ke dalam ${holding.name}! Valuasi Holding kini ${rp(holding.valuation)}.`, { tone: 'good' });
  return {
    ok: true,
    holdingId: holding.id,
    valuation: holding.valuation,
    resultCard: {
      title: 'Holding Group Resmi Berdiri!',
      ribbonTone: 'mint',
      body: `${holding.name} menaungi ${eligible.length} lini usaha (${totalBranches} cabang, ${totalStaff} staf) dengan valuasi ${rp(holding.valuation)} (+15% sinergi laba).`,
      barLabel: 'Reputasi Usaha',
      barValue: holding.reputation
    }
  };
}

export function launchBusinessIpo(state, bizId, sellPct = 25) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengajukan IPO saat menjalani masa tahanan.' };
  const gate = checkMarketTradingPrereqs(state, 'mengajukan IPO ke Bursa IDX');
  if (!gate.ok) return gate;
  const biz = state.career.businesses.find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const year = currentYear(state);
  ensureBusinessFields(biz, year);
  if (biz.ipoListed) return { ok: false, msg: `${biz.name} sudah melantai di Bursa IDX (${biz.ipoCode}).` };

  const minIpoVal = eraCost(450000000, year);
  const matureEnough = biz.level === 'PT Menengah' || biz.level === 'Holding Group' || biz.branches >= 3 || biz.valuation >= minIpoVal;
  if (!matureEnough) {
    return { ok: false, msg: `Bisnis harus minimal setingkat PT Menengah / Holding (atau 3+ cabang / valuasi ${rp(minIpoVal)}) sebelum IPO.` };
  }

  const pct = clamp(Number(sellPct) || 25, 20, 30);
  recalcBusinessValuation(biz);
  const ipoProceeds = Math.round(biz.valuation * (pct / 100));
  const ticker = makeIpoTickerCode(state, biz.name);

  biz.ipoListed = true;
  biz.ipoCode = ticker;
  biz.level = 'Tbk (IPO)';
  biz.shareOwnedPct = 100 - pct;
  biz.reputation = clamp(biz.reputation + 15, 0, 100);
  biz.valuation = Math.round(biz.valuation * 1.25);
  if (!/Tbk\.?$/i.test(biz.name)) biz.name = `${biz.name} Tbk`;

  // Daftarkan saham perusahaan sendiri di Mini-Bursa IDX milik pemain!
  const m = ensureMarketState(state, { migrateLegacySaham: true });
  const totalSharesIssued = 100000;
  const sharePrice = Math.max(250, Math.round(biz.valuation / totalSharesIssued));
  const ownerShares = Math.round(totalSharesIssued * (biz.shareOwnedPct / 100));
  const hist = [
    Math.max(100, Math.round(sharePrice * 0.62)),
    Math.max(100, Math.round(sharePrice * 0.71)),
    Math.max(100, Math.round(sharePrice * 0.80)),
    Math.max(100, Math.round(sharePrice * 0.88)),
    Math.max(100, Math.round(sharePrice * 0.94)),
    sharePrice
  ];
  m.stocks[ticker] = {
    code: ticker,
    name: biz.name,
    sector: 'perusahaan_sendiri',
    riskLevel: 'siklikal',
    dividendYield: 0.04,
    price: sharePrice,
    prevPrice: hist[hist.length - 2],
    lastChangePct: Math.round(((sharePrice - hist[hist.length - 2]) / Math.max(1, hist[hist.length - 2])) * 1000) / 10,
    history: hist,
    ownedShares: ownerShares,
    avgBuyPrice: sharePrice,
    desc: `Saham publik perusahaan milikmu sendiri (IPO lepas ${pct}% ke publik).`,
    isPlayerIpo: true,
    bizId: biz.id
  };
  syncMarketTotalsToInvestments(state);

  addIncome(state, 'Lainnya', `Dana segar IPO ${biz.name} (${ticker} · lepas ${pct}%)`, ipoProceeds);
  applyStatDelta(state, { kebahagiaan: 16, repKeluarga: 14, repKampung: 12 });
  addLog(state, `${biz.name} resmi melantai di Bursa IDX dengan kode saham ${ticker}! Penjualan ${pct}% saham publik mendatangkan dana segar ${rp(ipoProceeds)}, dan ${biz.shareOwnedPct}% saham milikmu kini tercatat di portofolio IDX.`, { tone: 'good' });
  return {
    ok: true,
    ticker,
    ipoProceeds,
    shareOwnedPct: biz.shareOwnedPct,
    resultCard: {
      title: `IPO Sukses: ${ticker}!`,
      ribbonTone: 'mint',
      body: `${biz.name} resmi melantai di Bursa IDX! Dana segar ${rp(ipoProceeds)} masuk kas, dan saham ${ticker} (${biz.shareOwnedPct}% milikmu) kini muncul di portofolio Bursa IDX.`,
      barLabel: 'Reputasi Usaha',
      barValue: biz.reputation
    }
  };
}

export function resolveBusinessAnnualEvent(state, bizId, eventId, choiceId) {
  const biz = (state.career?.businesses || []).find((b) => b.id === bizId);
  if (!biz) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const year = currentYear(state);
  ensureBusinessFields(biz, year);
  const rng = getRng(state);

  if (eventId === 'akuisisi') {
    if (choiceId === 'accept') {
      const offer = Math.round(biz.valuation * 1.35 * ((biz.shareOwnedPct ?? 100) / 100)) + Math.max(0, Math.round(biz.cashBox));
      const idx = state.career.businesses.findIndex((b) => b.id === bizId);
      if (idx >= 0) state.career.businesses.splice(idx, 1);
      if (biz.ipoCode && state.finance?.market?.stocks?.[biz.ipoCode]) {
        state.finance.market.stocks[biz.ipoCode].ownedShares = 0;
        syncMarketTotalsToInvestments(state);
      }
      addIncome(state, 'Jual Aset', `Akuisisi ${biz.name} oleh investor`, offer);
      applyStatDelta(state, { kebahagiaan: 14 });
      addLog(state, `Aku menerima tawaran akuisisi untuk ${biz.name} dan mengantongi dana tunai ${rp(offer)}!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Akuisisi Selesai!', ribbonTone: 'mint', body: `${biz.name} resmi diakuisisi investor senilai ${rp(offer)}!`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    biz.reputation = clamp(biz.reputation + 6, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `Aku menolak tawaran akuisisi ${biz.name} untuk mempertahankan kendali penuh (+6 Reputasi).`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Akuisisi Ditolak', body: `Kamu mempertahankan kendali penuh atas ${biz.name}. Reputasi usaha naik menjadi ${biz.reputation}%.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'viral_tiktok') {
    if (choiceId === 'push') {
      const bonus = Math.round(Math.max(biz.monthlyNet * 4, (biz.lastAnnualProfit || biz.monthlyNet * 8) * 0.35));
      biz.cashBox += bonus;
      biz.reputation = clamp(biz.reputation + 8, 0, 100);
      biz.morale = clamp(biz.morale - 4, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `${biz.name} viral di TikTok! Genjotan produksi dan live promo menambah kas usaha ${rp(bonus)} (+8 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Ledakan Pesanan Viral!', ribbonTone: 'mint', body: `Kas ${biz.name} melonjak +${rp(bonus)} berkat tren TikTok!`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    const bonus = Math.round(biz.monthlyNet * 2);
    biz.cashBox += bonus;
    biz.reputation = clamp(biz.reputation + 5, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `${biz.name} viral di TikTok; aku menjaga kualitas pelayanan dan meraih tambahan kas ${rp(bonus)}.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Viral Terkendali', body: `Pelanggan puas dengan kualitas ${biz.name}. Tambahan laba ${rp(bonus)} masuk kas usaha.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'mogok_kerja') {
    if (choiceId === 'bonus') {
      const bonusCost = Math.max(eraCost(2500000, year), Math.round(biz.monthlyNet * 1.4));
      biz.cashBox -= bonusCost;
      biz.morale = clamp(biz.morale + 14, 0, 100);
      biz.reputation = clamp(biz.reputation + 4, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Aku berdialog dengan karyawan ${biz.name} dan mencairkan insentif ${rp(bonusCost)}. Suasana kerja kembali solid!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Mogok Kerja Reda', ribbonTone: 'mint', body: `Insentif ${rp(bonusCost)} meningkatkan moral staf menjadi ${biz.morale}%.`, barLabel: 'Moral Staf', barValue: biz.morale } };
    }
    biz.morale = clamp(biz.morale - 15, 0, 100);
    biz.reputation = clamp(biz.reputation - 6, 0, 100);
    biz.monthlyNet = Math.max(eraCost(1000000, year), Math.round(biz.monthlyNet * 0.9));
    recalcBusinessValuation(biz);
    addLog(state, `Tindakan keras terhadap aksi mogok di ${biz.name} menekan moral karyawan (−15) dan reputasi (−6).`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Ketegangan Internal', ribbonTone: 'amber', body: `Karyawan kembali bekerja dengan terpaksa. Moral turun ke ${biz.morale}% dan omzet sedikit melambat.`, barLabel: 'Moral Staf', barValue: biz.morale } };
  }

  if (eventId === 'audit_pajak') {
    if (choiceId === 'comply') {
      const corr = Math.max(eraCost(1200000, year), Math.round(Math.max(0, biz.lastAnnualProfit || biz.monthlyNet * 6) * 0.06));
      biz.cashBox -= corr;
      biz.reputation = clamp(biz.reputation + 5, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Audit pajak ${biz.name} tuntas secara kooperatif dengan pembayaran koreksi ${rp(corr)} (+5 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Audit Pajak Tuntas', ribbonTone: 'mint', body: `Pembukuan ${biz.name} dinyatakan patuh pajak setelah koreksi ${rp(corr)}.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    applyStatDelta(state, { integritas: -10 });
    if (rng.chance(0.55)) {
      const fine = Math.max(eraCost(6000000, year), Math.round(biz.monthlyNet * 3));
      biz.cashBox -= fine;
      biz.reputation = clamp(biz.reputation - 10, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Manuver konsultan pajak nakal terbongkar! ${biz.name} dikenai denda berat ${rp(fine)} (−10 Reputasi).`, { tone: 'bad' });
      return { ok: true, resultCard: { title: 'Terkena Denda Pajak!', ribbonTone: 'red', body: `Celah pajak terbongkar! Denda ${rp(fine)} dipotong dari kas ${biz.name}.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    addLog(state, `Konsultan berhasil meloloskan laporan pajak ${biz.name} tahun ini, namun integritasku menurun.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Lolos Audit', body: `Tidak ada denda tahun ini, tetapi langkah ini menurunkan integritas pribadimu.`, barLabel: 'Integritas', barValue: state.char.hidden.integritas } };
  }

  if (eventId === 'mitra_curang') {
    addLegalGrievance(state, {
      kind: 'sengketa_bisnis',
      title: `Sengketa Mitra Curang (${biz.name})`,
      defendant: `Mitra Pemasok ${biz.name}`,
      maxPayout: Math.max(eraCost(25000000, year), Math.round((biz.monthlyNet || 0) * 4))
    });
    if (choiceId === 'sue') {
      const fee = Math.max(eraCost(1800000, year), Math.round(biz.monthlyNet * 0.6));
      biz.cashBox -= fee;
      biz.reputation = clamp(biz.reputation + 5, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Aku memutus mitra curang dan menggantinya dengan pemasok terpercaya untuk ${biz.name} (+5 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Pemasok Diganti', ribbonTone: 'mint', body: `Rantai pasok ${biz.name} kembali bersih dan sehat.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    const loss = Math.max(eraCost(3000000, year), Math.round(biz.monthlyNet * 1.5));
    biz.cashBox -= loss;
    addLog(state, `Kasus mitra curang di ${biz.name} diselesaikan diam-diam, tetapi kas usaha berkurang ${rp(loss)}.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Selesai Diam-Diam', body: `Kas ${biz.name} tergerus ${rp(loss)} akibat selisih stok.`, barLabel: 'Moral Staf', barValue: biz.morale } };
  }

  if (eventId === 'food_vlogger') {
    if (choiceId === 'special') {
      const promoCost = Math.max(eraCost(1200000, year), Math.round(biz.monthlyNet * 0.4));
      const boost = Math.round(Math.max(biz.monthlyNet * 3.5, (biz.lastAnnualProfit || biz.monthlyNet * 8) * 0.28));
      biz.cashBox += (boost - promoCost);
      biz.reputation = clamp(biz.reputation + 10, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Ulasan food vlogger membuat ${biz.name} ramai antre! Laba bersih naik +${rp(boost - promoCost)} (+10 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Review Viral Sukses!', ribbonTone: 'mint', body: `Voucher & layanan spesial memicu lonjakan pesanan. Kas ${biz.name} bertambah +${rp(boost - promoCost)}.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    const boost = Math.round(biz.monthlyNet * 1.8);
    biz.cashBox += boost;
    biz.reputation = clamp(biz.reputation + 5, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `${biz.name} mendapat ulasan jujur yang positif tanpa promo khusus (+${rp(boost)}, +5 Reputasi).`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Ulasan Jujur Positif', body: `Pelayanan alami ${biz.name} menuai pujian (+${rp(boost)} ke kas usaha).`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'supplier_naik') {
    if (choiceId === 'negotiate') {
      biz.reputation = clamp(biz.reputation + 4, 0, 100);
      applyStatDelta(state, { stres: 3 });
      recalcBusinessValuation(biz);
      addLog(state, `Aku berhasil menegosiasi ulang pemasok dan mengamankan vendor alternatif bagi ${biz.name} (+4 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Margin Berhasil Dijaga', ribbonTone: 'mint', body: `Negosiasi ulet menjaga biaya bahan baku ${biz.name} tetap terkendali.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    biz.reputation = clamp(biz.reputation - 4, 0, 100);
    biz.cashBox += Math.round(biz.monthlyNet * 1.2);
    recalcBusinessValuation(biz);
    addLog(state, `Harga jual ${biz.name} dinaikkan mengikuti bahan baku; kas aman namun sebagian pelanggan sempat mengeluh (−4 Reputasi).`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Penyesuaian Harga Jual', ribbonTone: 'amber', body: `Margin ${biz.name} terlindungi (+${rp(Math.round(biz.monthlyNet * 1.2))}), meski reputasi sedikit tertekan.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'kompetitor_banting') {
    if (choiceId === 'quality') {
      biz.reputation = clamp(biz.reputation + 6, 0, 100);
      biz.morale = clamp(biz.morale + 3, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Aku mempertahankan kualitas ${biz.name} di tengah perang harga kompetitor; pelanggan setia tetap bertahan (+6 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Pelanggan Setia Bertahan', ribbonTone: 'mint', body: `Program loyalitas membuat ${biz.name} tetap kokoh tanpa harus merusak harga.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    const promoSpend = Math.max(eraCost(2000000, year), Math.round(biz.monthlyNet * 1.0));
    biz.cashBox -= promoSpend;
    biz.monthlyNet = Math.round(biz.monthlyNet * 1.04);
    recalcBusinessValuation(biz);
    addLog(state, `Perang promo sementara ${biz.name} menghabiskan kas ${rp(promoSpend)}, namun berhasil menjaga pangsa pasar (+4% omzet).`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Pangsa Pasar Terjaga', body: `Promo balasan memakan kas ${rp(promoSpend)} dan menaikkan daya tarik ${biz.name}.`, barLabel: 'Valuasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'tawaran_franchise') {
    if (choiceId === 'accept') {
      const royaltyFee = Math.max(eraCost(18000000, year), Math.round(biz.valuation * 0.12));
      biz.cashBox += royaltyFee;
      biz.monthlyNet = Math.round(biz.monthlyNet * 1.12);
      biz.reputation = clamp(biz.reputation + 5, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Kemitraan franchise luar kota ${biz.name} resmi berjalan! Biaya lisensi ${rp(royaltyFee)} masuk kas usaha.`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Franchise Resmi Dibuka!', ribbonTone: 'mint', body: `Royalti awal ${rp(royaltyFee)} masuk ke ${biz.name} dan arus kas bulanan meningkat +12%.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    biz.morale = clamp(biz.morale + 4, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `Aku menunda tawaran franchise ${biz.name} demi mematangkan SOP dan kualitas internal terlebih dahulu.`, { tone: 'normal' });
    return { ok: true, resultCard: { title: 'Fokus Kualitas Internal', body: `Tim ${biz.name} mengapresiasi langkah hati-hatimu (+4 Moral).`, barLabel: 'Moral Staf', barValue: biz.morale } };
  }

  if (eventId === 'karyawan_dibajak') {
    if (choiceId === 'counter') {
      const retention = Math.max(eraCost(3500000, year), Math.round(biz.monthlyNet * 1.1));
      biz.cashBox -= retention;
      biz.morale = clamp(biz.morale + 10, 0, 100);
      biz.monthlyNet = Math.round(biz.monthlyNet * 1.05);
      recalcBusinessValuation(biz);
      addLog(state, `Counter-offer ${rp(retention)} berhasil mempertahankan kepala operasional terbaik ${biz.name} (+10 Moral).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Talenta Terbaik Bertahan', ribbonTone: 'mint', body: `Staf kunci memilih bertahan di ${biz.name} dengan semangat baru (+10 Moral, +5% omzet).`, barLabel: 'Moral Staf', barValue: biz.morale } };
    }
    biz.morale = clamp(biz.morale - 6, 0, 100);
    biz.reputation = clamp(biz.reputation + 2, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `Aku melepas staf andalan ${biz.name} secara profesional dan menyiapkan rekrutmen baru.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Regenerasi Tim Dimulai', body: `Perpisahan berlangsung baik-baik (+2 Reputasi), meski moral tim perlu penyesuaian.`, barLabel: 'Moral Staf', barValue: biz.morale } };
  }

  if (eventId === 'audit_bpom') {
    if (choiceId === 'certify') {
      const certCost = Math.max(eraCost(2500000, year), Math.round(biz.monthlyNet * 0.7));
      biz.cashBox -= certCost;
      biz.reputation = clamp(biz.reputation + 9, 0, 100);
      biz.monthlyNet = Math.round(biz.monthlyNet * 1.06);
      recalcBusinessValuation(biz);
      addLog(state, `Sertifikasi BPOM/Halal ${biz.name} resmi terbit! Biaya ${rp(certCost)} terbayar lunas oleh kepercayaan pasar (+9 Reputasi).`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Sertifikasi Resmi Terbit!', ribbonTone: 'mint', body: `Label resmi meningkatkan kepercayaan pembeli ${biz.name} (+9 Reputasi, +6% omzet).`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    biz.reputation = clamp(biz.reputation - 5, 0, 100);
    biz.monthlyNet = Math.max(eraCost(1000000, year), Math.round(biz.monthlyNet * 0.94));
    recalcBusinessValuation(biz);
    addLog(state, `Penundaan sertifikasi membuat ${biz.name} harus menahan beberapa varian produk (−5 Reputasi).`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Sertifikasi Ditunda', ribbonTone: 'amber', body: `Beberapa varian produk ${biz.name} ditarik sementara untuk menghemat biaya.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  if (eventId === 'kolaborasi_brand') {
    if (choiceId === 'collab') {
      const collabGain = Math.max(eraCost(9000000, year), Math.round(biz.monthlyNet * 4));
      biz.cashBox += collabGain;
      biz.reputation = clamp(biz.reputation + 8, 0, 100);
      biz.morale = clamp(biz.morale - 3, 0, 100);
      recalcBusinessValuation(biz);
      addLog(state, `Kampanye co-branding nasional mengangkat pamor ${biz.name} dan menambah kas ${rp(collabGain)} (+8 Reputasi)!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Kolaborasi Sukses Besar!', ribbonTone: 'mint', body: `Edisi terbatas ${biz.name} laris manis. Tambahan kas ${rp(collabGain)} & reputasi naik +8.`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
    }
    biz.morale = clamp(biz.morale + 5, 0, 100);
    biz.reputation = clamp(biz.reputation + 3, 0, 100);
    recalcBusinessValuation(biz);
    addLog(state, `Aku memilih menjaga karakter independen ${biz.name} dan mendapat dukungan hangat komunitas loyal.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Identitas Independen Terjaga', body: `Komunitas pelanggan mengapresiasi keteguhan ${biz.name} (+5 Moral, +3 Reputasi).`, barLabel: 'Reputasi Usaha', barValue: biz.reputation } };
  }

  return { ok: false, msg: 'Event bisnis tidak dikenal.' };
}

export function processAnnualBusinessesTurn(state, closedYear, macroCondition = 'normal') {
  if (isInPrison(state)) return { triggeredEvent: null };
  const businesses = state.career?.businesses || [];
  if (!businesses.length) return { triggeredEvent: null };
  const rng = getRng(state);
  const hasBizS2 = hasDegreeLevel(state, 'S2') && hasMajorInHistory(state, ['manajemen', 'ekonomi', 'akuntansi', 'agribisnis'], { minRank: 5 });
  const hasBizS1 = hasMajorInHistory(state, BUSINESS_DEGREE_BONUSES.majors, { minRank: 4 });
  const bizDegreeMult = hasBizS2 ? BUSINESS_DEGREE_BONUSES.s2BonusMult : (hasBizS1 ? BUSINESS_DEGREE_BONUSES.s1BonusMult : 1);
  const bizMacroMult = macroCondition === 'recession' ? 0.80 : macroCondition === 'boom' ? 1.18 : 1.0;
  const bizAbroadNow = isCharacterAbroad(state);

  state.career.businesses = businesses.filter((biz) => {
    ensureBusinessFields(biz, closedYear);
    const strat = BUSINESS_STRATEGIES.find((s) => s.id === biz.strategy) || BUSINESS_STRATEGIES[0];
    const helperCount = biz.helpers?.length || 0;
    const helperMult = 1 + Math.min(0.3, helperCount * 0.1);
    const abroadDrag = bizAbroadNow ? (helperCount > 0 ? 0.78 : 0.48) : 1.0;
    const moraleMult = biz.morale >= 70 ? 1.06 : biz.morale <= 35 ? 0.78 : 0.96;
    const repMult = 0.85 + (biz.reputation / 250);
    const bizTalentMult = getCareerTalentAndSkillBonus(state, biz.bizType || biz.name || 'bisnis').bizMult;
    const mult = (rng.int(78, 130) / 100) * helperMult * bizDegreeMult * bizTalentMult * bizMacroMult * abroadDrag * strat.profitMult * moraleMult * repMult;
    const grossAnnualProfit = Math.round(biz.monthlyNet * 12 * mult - biz.monthlyNet * 3);
    // PPh Final UMKM 0,5% (PP 55/2022) atas omzet/laba positif tahunan
    const umkmTax = grossAnnualProfit > 0 ? Math.round(grossAnnualProfit * 0.005) : 0;
    biz.lastTaxPaid = umkmTax;
    const netAnnualProfit = grossAnnualProfit - umkmTax;
    biz.lastAnnualProfit = netAnnualProfit;
    biz.cashBox += netAnnualProfit;
    biz.morale = clamp(biz.morale + strat.moraleDelta + (netAnnualProfit > 0 ? 1 : -3), 10, 100);
    biz.reputation = clamp(biz.reputation + strat.repDelta + (netAnnualProfit > 0 ? 1 : -2), 5, 100);
    if (strat.id === 'ekspansi' && netAnnualProfit > 0) {
      biz.monthlyNet = Math.round(biz.monthlyNet * 1.05);
    }
    recalcBusinessValuation(biz);

    if (biz.ipoListed && biz.ipoCode && state.finance?.market?.stocks?.[biz.ipoCode]) {
      const st = state.finance.market.stocks[biz.ipoCode];
      const prevP = Math.max(50, Math.round(st.price || 1000));
      const targetP = Math.max(50, Math.round(biz.valuation / 100000));
      const nextP = Math.max(50, Math.round(prevP * 0.45 + targetP * 0.55));
      st.prevPrice = prevP;
      st.price = nextP;
      st.lastChangePct = Math.round(((nextP - prevP) / Math.max(1, prevP)) * 1000) / 10;
      if (!Array.isArray(st.history)) st.history = [prevP];
      st.history.push(nextP);
      if (st.history.length > 40) st.history = st.history.slice(-40);
    }

    if (netAnnualProfit < 0) biz.lossStreak += 1; else biz.lossStreak = 0;
    if (biz.lossStreak >= 2 || biz.cashBox < -biz.monthlyNet * 6) {
      addLog(state, `Usaha ${biz.name} terpaksa tutup karena terus merugi dua tahun berturut-turut.`, { tone: 'bad' });
      if (biz.ipoCode && state.finance?.market?.stocks?.[biz.ipoCode]) {
        state.finance.market.stocks[biz.ipoCode].ownedShares = 0;
      }
      return false;
    }
    return true;
  });

  let triggeredEvent = null;
  if (state.career.businesses.length > 0 && rng.chance(0.65)) {
    const targetBiz = rng.pick(state.career.businesses);
    const ev = rng.pick(BUSINESS_ANNUAL_EVENTS);
    if (targetBiz && ev) {
      triggeredEvent = {
        type: 'business_event_modal',
        bizId: targetBiz.id,
        bizName: targetBiz.name,
        valuation: targetBiz.valuation,
        eventId: ev.id,
        title: ev.title,
        desc: ev.desc,
        choices: ev.choices
      };
      if (Array.isArray(state.modalQueue)) {
        state.modalQueue.push(triggeredEvent);
      }
    }
  }
  return { triggeredEvent };
}

export function closeBusiness(state, bizId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const idx = state.career.businesses.findIndex((b) => b.id === bizId);
  if (idx < 0) return { ok: false, msg: 'Usaha tidak ditemukan.' };
  const biz = state.career.businesses.splice(idx, 1)[0];
  if (biz.ipoCode && state.finance?.market?.stocks?.[biz.ipoCode]) {
    state.finance.market.stocks[biz.ipoCode].ownedShares = 0;
    syncMarketTotalsToInvestments(state);
  }
  const salvage = Math.max(0, Math.round(biz.cashBox || 0));
  if (salvage > 0) addIncome(state, 'Jual Aset', `Penutupan & sisa kas ${biz.name}`, salvage);
  addLog(state, `Aku menutup usaha ${biz.name} dan mencairkan sisa kas ${rp(salvage)}.`);
  return { ok: true, resultCard: { title: 'Usaha Ditutup', body: `Sisa kas ${rp(salvage)} dari ${biz.name} dikembalikan ke dompetmu.`, barLabel: 'Stres', barValue: state.char.hidden.stres } };
}

// ===== ASSETS & AGE-GATED MOTOR / NEMBAK SIM (15–16 TH) =====
export function askParentVehicle(state, kind) {
  const age = state.char.age;
  const year = currentYear(state);
  const rng = getRng(state);
  const parents = getParents(state);
  if (!parents.length) return { ok: false, msg: 'Orang tua sudah tiada.' };
  if (state.char.kkStatus === 'dicoret') return { ok: false, msg: 'Statusmu masih dicoret dari KK.' };

  if (kind === 'sepeda') {
    if (age < 6 || age > 14) return { ok: false, msg: 'Minta sepeda berlaku usia 6–14 tahun.' };
    if (state.finance.vehicles.some((v) => v.type === 'sepeda')) return { ok: false, msg: 'Kamu sudah punya sepeda.' };
    if (getQuotaCount(state.quotas.act, 'ask_sepeda') >= 1) return { ok: false, msg: 'Sudah minta tahun ini (1/1).' };
    bumpQuota(state.quotas.act, 'ask_sepeda');
    const price = eraCost(1400000, year);
    const sup = canParentsSupport(state, price);
    if (sup.ok && rng.chance(0.72)) {
      state.finance.vehicles.push({ id: makeUniqueId('v'), name: 'Sepeda Kayuh', type: 'sepeda', value: price, upkeep: eraCost(60000, year) });
      applyStatDelta(state, { kebahagiaan: 10 });
      addLog(state, `${parents[0].name} menyetujui permintaanku dan membelikanku sepeda baru!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Sepeda Baru!', body: `${parents[0].name} membelikanmu sepeda kayuh baru.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    const rsn = sup.ok ? `${parents[0].name} merasa belum saatnya membelikan sepeda baru tahun ini.` : sup.reason;
    addLog(state, `Aku meminta dibelikan sepeda ke ${parents[0].name}, tetapi ${rsn.toLowerCase()}`, { tone: 'warn' });
    return { ok: false, msg: rsn, parentRefusal: buildParentRefusal(state, 'Minta Dibelikan Sepeda', rsn, price, sup.ok, 'sepeda') };
  }

  if (kind === 'motor_15') {
    if (age < 15 || age > 16) return { ok: false, msg: 'Minta motor ke orang tua khusus usia 15–16 tahun.' };
    if (state.finance.vehicles.some((v) => v.type === 'motor')) return { ok: false, msg: 'Kamu sudah punya sepeda motor.' };
    if (getQuotaCount(state.quotas.act, 'ask_motor') >= 1) return { ok: false, msg: 'Sudah minta motor tahun ini (1/1).' };
    bumpQuota(state.quotas.act, 'ask_motor');
    const price = eraCost(18500000, year);
    const sup = canParentsSupport(state, price * 0.4);
    let chance = 0.55;
    if (state.edu.nilaiRapor >= 80) chance += 0.18;
    if (state.char.parenting === 'keras' || state.char.parenting === 'overprotektif') chance -= 0.28;
    if (sup.ok && rng.chance(chance)) {
      state.finance.vehicles.push({ id: makeUniqueId('v'), name: 'Motor Harian (Pemberian Ortu)', type: 'motor', reqSim: 'C', value: price, upkeep: eraCost(800000, year) });
      applyStatDelta(state, { kebahagiaan: 14 });
      setStage(state, 'alun_alun', 'happy', 'Punya Motor');
      addLog(state, `${parents[0].name} setuju membelikanku sepeda motor, meski umurku belum 17 tahun dan belum punya SIM C.`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Dibelikan Motor!', body: `${parents[0].name} menyetujui permintaan motormu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    const reason = !sup.ok ? sup.reason : `${parents[0].name} melarangku membawa motor sebelum umur 17 dan punya SIM resmi.`;
    addLog(state, `Aku merengek minta dibelikan motor, tetapi ${reason.toLowerCase()}`, { tone: 'warn' });
    return { ok: false, msg: reason, parentRefusal: buildParentRefusal(state, 'Minta Dibelikan Motor', reason, price, sup.ok, 'motor_15') };
  }

  if (kind === 'nembak_sim') {
    if (age < 15 || age > 16) return { ok: false, msg: 'Opsi izin nembak SIM C khusus usia 15–16 tahun.' };
    if (!state.finance.vehicles.some((v) => v.type === 'motor')) return { ok: false, msg: 'Kamu belum punya motor.' };
    if (state.char.licenses.simC) return { ok: false, msg: 'Kamu sudah punya SIM C.' };
    if (getQuotaCount(state.quotas.act, 'nembak_sim') >= 1) return { ok: false, msg: 'Sudah minta izin tahun ini (1/1).' };
    bumpQuota(state.quotas.act, 'nembak_sim');
    const fee = eraCost(950000, year);
    const sup = canParentsSupport(state, fee);
    const strictParent = parents.some((p) => p.religiosity >= 75 || p.trait === 'keras kepala');
    const chance = strictParent ? 0.25 : 0.62;
    if (sup.ok && rng.chance(chance)) {
      state.char.licenses.simC = true;
      state.char.licenses.simCTembak = true;
      applyStatDelta(state, { integritas: -10, kebahagiaan: 6 });
      addLog(state, `Dengan ragu, ${parents[0].name} akhirnya setuju mengurus "nembak SIM C" lewat kenalan calo agar aku tidak kena tilang.`, { tone: 'twist' });
      return { ok: true, resultCard: { title: 'SIM C Jalur Calo Jadi', body: 'Orang tua menyetujui jalur nembak SIM C, namun integritasmu turun.', barLabel: 'Integritas', barValue: state.char.hidden.integritas } };
    }
    const rsnSim = `${parents[0].name} menolak jalur nembak SIM C dan memintamu menunggu umur 17 tahun untuk ujian resmi.`;
    addLog(state, rsnSim, { tone: 'warn' });
    return { ok: false, msg: rsnSim, parentRefusal: buildParentRefusal(state, 'Izin Nembak SIM C (Calo)', rsnSim, fee, sup.ok, 'nembak_sim') };
  }

  return { ok: false, msg: 'Aksi tidak valid.' };
}

export function buyVehicle(state, vehId, payment = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa membeli kendaraan saat menjalani masa tahanan.' };
  const v = VEHICLES.find((x) => x.id === vehId);
  if (!v) return { ok: false, msg: 'Kendaraan tidak ditemukan.' };
  if (state.char.age < v.minAge) return { ok: false, msg: `Beli kendaraan baru terbuka usia ${v.minAge}+ tahun.` };
  const year = currentYear(state);
  const price = eraCost(v.price, year);
  const pay = processPayment(state, price, payment.mode, payment.selfAmount, `Beli ${v.name}`);
  if (!pay.ok) {
    addLog(state, `Aku ingin membeli ${v.name}, tetapi ${pay.msg.toLowerCase()}`, { tone: 'warn' });
    return pay;
  }
  state.finance.vehicles.push({ id: makeUniqueId('v'), name: v.name, type: v.type, reqSim: v.reqSim ?? null, value: price, upkeep: eraCost(v.upkeep, year) });
  applyStatDelta(state, { kebahagiaan: 10 });
  setStage(state, 'alun_alun', 'happy', v.name);
  addLog(state, `Aku resmi memiliki ${v.name} (${pay.label}).`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Kendaraan Baru!', body: `Kamu resmi memiliki ${v.name} (${pay.label}).`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function sellVehicle(state, id) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menjual kendaraan saat menjalani masa tahanan.' };
  const idx = state.finance.vehicles.findIndex((v) => v.id === id);
  if (idx < 0) return { ok: false, msg: 'Kendaraan tidak ditemukan.' };
  const linkedLoan = (state.finance.loans || []).find((l) => l.linkedAssetId === id && l.amount > 0);
  if (linkedLoan) {
    return { ok: false, msg: `Kendaraan ini masih terikat ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}). Lunasi dulu sebelum menjual.` };
  }
  const v = state.finance.vehicles.splice(idx, 1)[0];
  const sellVal = Math.round(v.value * 0.72);
  addIncome(state, 'Jual Aset', `Jual ${v.name}`, sellVal);
  addLog(state, `Aku menjual ${v.name} dan menerima uang ${rp(sellVal)}.`);
  return { ok: true, resultCard: { title: 'Kendaraan Terjual', body: `Kamu menerima ${rp(sellVal)} dari penjualan ${v.name}.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function buyProperty(state, propId, useKpr = false) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa membeli properti saat menjalani masa tahanan.' };
  if (state.char.age < 18) return { ok: false, msg: 'Transaksi properti terbuka mulai usia 18+.' };
  if (propId === 'rumah_kpr' && isCharacterAbroad(state)) {
    return { ok: false, msg: 'KPR Subsidi / Rumah FLPP hanya tersedia bagi WNI yang berdomisili di Indonesia.' };
  }
  ensureCreditState(state);
  const p = PROPERTIES.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (useKpr) {
    const check = canApproveOfficialCredit(state, 3, { kind: 'kpr' });
    if (!check.ok) return { ok: false, msg: check.reason };
  }
  const year = currentYear(state);
  const price = eraCost(p.price, year);
  const dp = useKpr ? eraCost(p.dp, year) : price;
  const spProp = spendLiquidMoney(state, 'Properti dan KPR', useKpr ? `DP KPR ${p.name}` : `Beli tunai ${p.name}`, dp, { mandatory: false });
  if (!spProp?.ok) return spProp;
  const cityLabel = getCity(state.char?.cityId)?.name || 'Indonesia';
  const resolvedLocation = (p.location && p.location !== 'Kota Domisili') ? p.location : cityLabel;
  const resolvedCountry = p.country || (state.char?.country || 'Indonesia');
  const resolvedSegment = p.segment || (p.isLand ? 'lahan_produktif' : (p.monthlyRent || 0) > 0 ? 'komersial' : 'hunian');
  const shouldMoveIn = Boolean(resolvedSegment === 'hunian' && !p.isLand && !p.isProductiveLand && !p.haunted && state.char.livingWithParents);
  const propObj = {
    id: makeUniqueId('p'),
    itemId: p.id,
    name: p.name,
    segment: resolvedSegment,
    location: resolvedLocation,
    country: resolvedCountry,
    isInternational: Boolean(p.isInternational),
    value: price,
    condition: p.haunted ? 68 : 100,
    monthlyRent: eraCost(p.monthlyRent, year),
    upkeep: eraCost(p.upkeep, year),
    isLand: Boolean(p.isLand),
    isProductiveLand: Boolean(p.isProductiveLand),
    harvestLabel: p.harvestLabel || null,
    haunted: Boolean(p.haunted),
    cleansed: false,
    tenantArrears: 0,
    rented: shouldMoveIn ? false : (!p.isLand && !p.isProductiveLand && !p.haunted && (p.monthlyRent || 0) > 0),
    occupied: shouldMoveIn ? true : (!p.isLand && !p.isProductiveLand),
    isPrimaryHome: shouldMoveIn,
    pbbArrears: 0,
    pbbMissedYears: 0
  };
  state.finance.properties.push(propObj);
  if (!propObj.isLand) state.finance.everOwnedHouse = true;
  let movedInNote = '';
  if (shouldMoveIn) {
    state.char.livingWithParents = false;
    state.char.livingChoicePrompted = true;
    state.char.kkStatus = 'mandiri';
    if (state.finance.rentedHome) state.finance.rentedHome = null;
    movedInNote = ' Aku pun resmi pindah menempati rumah sendiri dan mandiri dari rumah orang tua.';
  }
  if (useKpr && price > dp) {
    createInstallmentLoan(state, {
      kind: 'kpr',
      label: `KPR ${p.name}`,
      principal: price - dp,
      rate: 0.09,
      tenorYears: 10,
      linkedAssetId: propObj.id,
      linkedAssetType: 'property',
      linkedAssetName: propObj.name
    });
  }
  applyStatDelta(state, { kebahagiaan: p.isInternational ? 16 : 12, repKeluarga: p.isInternational ? 10 : 6 });
  addLog(state, `Aku membeli ${p.name} (📍 ${resolvedLocation}) ${useKpr ? `lewat KPR (DP ${rp(dp)})` : `tunai seharga ${rp(price)}`}.${movedInNote}`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Aset Properti Baru!', body: `Kamu resmi memiliki ${p.name} di ${resolvedLocation}.${movedInNote}`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function ensureRegularBankForInvest(state, bankName = 'Bank Nusantara') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa membuka rekening selama menjalani masa tahanan.' };
  if ((state?.char?.age || 0) < 18) return { ok: false, msg: 'Rekening reguler investasi terbuka mulai usia 18+ tahun.' };
  if (!state?.char?.licenses?.ktp) return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu sebelum membuka rekening reguler.' };
  const acc = state.finance?.bankAccount;
  const year = currentYear(state);
  if (acc?.opened && acc.type === 'reguler' && !acc.dormant) {
    return { ok: true, inline: true, alreadyActive: true, msg: 'Rekening bank reguler sudah aktif.' };
  }
  if (acc?.opened && acc.type === 'reguler' && acc.dormant) {
    const reactivateAmt = Math.min(Math.max(0, Math.round(state.finance?.cash || 0)), eraCost(50000, year));
    if (reactivateAmt > 0) {
      const depRes = depositToBank(state, reactivateAmt);
      if (depRes.ok) return { ok: true, inline: true, msg: 'Rekening reguler aktif kembali! Siap berinvestasi.' };
    }
    acc.dormant = false;
    acc.dormantYears = 0;
    addLog(state, `Aku mengaktifkan kembali rekening ${acc.bankName || 'Bank'} untuk bertransaksi investasi.`, { tone: 'good' });
    return { ok: true, inline: true, msg: 'Rekening reguler aktif kembali! Siap berinvestasi.' };
  }
  const minInit = eraCost(250000, year);
  const res = openBankAccount(state, { bankName, initialDeposit: minInit, type: 'reguler' });
  if (!res.ok) return res;
  return { ok: true, inline: true, bankAccount: res.bankAccount, msg: `Rekening ${bankName} aktif (${rp(minInit)})! Sekarang bisa langsung transaksi emas & investasi.` };
}

export function tradeGold(state, grams, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa bertransaksi emas saat menjalani masa tahanan.' };
  if (state.char.age < 18) return { ok: false, msg: 'Investasi emas terbuka usia 18+.' };
  if (!state.char.licenses?.ktp) return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu untuk transaksi emas resmi.' };
  if (!state.finance?.bankAccount?.opened || state.finance.bankAccount.type !== 'reguler' || state.finance.bankAccount.dormant) {
    return { ok: false, msg: 'Wajib memiliki rekening bank reguler dewasa yang aktif untuk transaksi emas.' };
  }
  const gNum = Number(grams);
  if (!Number.isFinite(gNum) || gNum === 0) return { ok: false, msg: 'Jumlah gram emas tidak valid.' };
  ensureMarketState(state);
  const pricePerGram = getGoldUnitPrice(state);
  const fin = state.finance;
  if (typeof fin.goldAvgBuyPrice !== 'number' || Number.isNaN(fin.goldAvgBuyPrice) || fin.goldAvgBuyPrice < 0) fin.goldAvgBuyPrice = 0;

  if (gNum > 0) {
    const cost = Math.round(pricePerGram * gNum);
    const spGold = spendLiquidMoney(state, 'Lainnya', `Beli ${gNum}g emas batangan`, cost, {
      mandatory: false,
      ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {})
    });
    if (!spGold.ok) return spGold;
    const prevG = Math.max(0, Number(fin.goldGrams) || 0);
    const prevAvg = Math.max(0, Number(fin.goldAvgBuyPrice) || 0);
    const nextG = Number((prevG + gNum).toFixed(4));
    fin.goldAvgBuyPrice = nextG > 0 ? Math.round(((prevG * prevAvg) + cost) / nextG) : pricePerGram;
    fin.goldGrams = nextG;
    addLog(state, `Aku membeli ${gNum} gram emas batangan (${rp(cost)} @ ${rp(pricePerGram)}/g).`, { tone: 'good' });
    return {
      ok: true,
      pricePerGram,
      goldGrams: fin.goldGrams,
      goldAvgBuyPrice: fin.goldAvgBuyPrice,
      paidMethod: spGold.method || opts?.paymentMethod || 'auto',
      paidCash: spGold.paidCash || 0,
      paidBank: spGold.paidBank || 0,
      paidEwallet: spGold.paidEwallet || 0,
      resultCard: { title: 'Beli Emas', body: `Total simpanan emasmu sekarang ${fin.goldGrams} gram (rata-rata beli ${rp(fin.goldAvgBuyPrice)}/g).`, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin }
    };
  }
  const prevG = Math.max(0, Number(fin.goldGrams) || 0);
  const sellG = Math.min(prevG, Math.abs(gNum));
  if (sellG <= 0) return { ok: false, msg: 'Tidak punya emas.' };
  const gain = Math.round(pricePerGram * sellG * 0.96);
  const avgBasis = fin.goldAvgBuyPrice > 0 ? fin.goldAvgBuyPrice : pricePerGram;
  const realizedPnl = Math.round(gain - (avgBasis * sellG));
  const remG = Math.max(0, Number((prevG - sellG).toFixed(4)));
  fin.goldGrams = remG;
  if (remG <= 0.0001) {
    fin.goldGrams = 0;
    fin.goldAvgBuyPrice = 0;
  }
  addIncome(state, 'Jual Aset', `Jual ${sellG}g emas batangan`, gain);
  const pnlTxt = realizedPnl >= 0 ? `untung +${rp(realizedPnl)}` : `rugi −${rp(Math.abs(realizedPnl))}`;
  addLog(state, `Aku menjual ${sellG} gram emas (@ ${rp(pricePerGram)}/g) dan mencairkan ${rp(gain)} (${pnlTxt}).`, { tone: realizedPnl >= 0 ? 'good' : 'warn' });
  return {
    ok: true,
    pricePerGram,
    proceeds: gain,
    realizedPnl,
    goldGrams: fin.goldGrams,
    resultCard: { title: 'Jual Emas', body: `Dana ${rp(gain)} (${pnlTxt}) masuk ke kas pribadimu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan }
  };
}

export function investMoney(state, type, amount, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa bertransaksi investasi saat menjalani masa tahanan.' };
  if (state.char.age < 18) return { ok: false, msg: 'Investasi terbuka usia 18+.' };
  if (!state.char.licenses?.ktp) return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu untuk membuka investasi resmi.' };
  if (!state.finance?.bankAccount?.opened || state.finance.bankAccount.type !== 'reguler' || state.finance.bankAccount.dormant) {
    return { ok: false, msg: 'Wajib memiliki rekening bank reguler dewasa yang aktif untuk berinvestasi.' };
  }
  ensureCreditState(state);
  const year = currentYear(state);
  const labels = { deposito: 'Deposito Bank', reksadana: 'Reksadana', saham: 'Saham IDX', sbn: 'SBN / ORI Negara' };
  if (!labels[type]) return { ok: false, msg: 'Instrumen investasi tidak dikenal.' };
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount === 0) return { ok: false, msg: 'Nominal investasi tidak valid.' };
  const lbl = labels[type];
  if (numAmount > 0) {
    const amt = eraCost(numAmount, year);
    const spInv = spendLiquidMoney(state, 'Lainnya', `Setor investasi ${lbl}`, amt, {
      mandatory: false,
      ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {})
    });
    if (!spInv.ok) return spInv;
    state.finance.investments[type] = (state.finance.investments[type] || 0) + amt;
    addLog(state, `Aku menempatkan dana ${rp(amt)} ke instrumen ${lbl}.`, { tone: 'good' });
    return {
      ok: true,
      paidMethod: spInv.method || opts?.paymentMethod || 'auto',
      paidCash: spInv.paidCash || 0,
      paidBank: spInv.paidBank || 0,
      paidEwallet: spInv.paidEwallet || 0,
      resultCard: { title: `Setor ${lbl}`, body: `Saldo ${lbl} bertambah menjadi ${rp(state.finance.investments[type])}.`, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin }
    };
  }
  const have = Math.max(0, Math.round(state.finance.investments[type] || 0));
  if (have <= 0) return { ok: false, msg: `Saldo ${lbl} kosong.` };
  const redeemAmt = Math.min(have, Math.round(Math.abs(numAmount)));
  const remaining = Math.max(0, have - redeemAmt);
  state.finance.investments[type] = remaining;
  const isFull = remaining === 0;
  addIncome(state, 'Jual Aset', `Cairkan ${isFull ? 'seluruh ' : ''}investasi ${lbl}`, redeemAmt);
  addLog(state, `Aku mencairkan ${isFull ? 'seluruh' : 'sebagian'} saldo ${lbl} sebesar ${rp(redeemAmt)}${isFull ? '.' : ` (sisa ${rp(remaining)}).`}`);
  return {
    ok: true,
    redeemed: redeemAmt,
    remaining,
    resultCard: {
      title: `Cairkan ${lbl}`,
      body: `Dana ${rp(redeemAmt)} masuk ke kas pribadimu.${isFull ? '' : ` Sisa saldo ${lbl}: ${rp(remaining)}.`}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function takeLoan(state, kind) {
  return takeLoanProduct(state, kind);
}

export function payLoan(state, loanId, mode = 'full') {
  return payLoanInstallment(state, loanId, mode);
}

// ===== SPRINT 3: MINI-BURSA SAHAM IDX, KRIPTO (KOINLOKA) & SINYAL PASAR =====
function checkMarketTradingPrereqs(state, label = 'bertransaksi') {
  if (isInPrison(state)) return { ok: false, msg: `Tidak bisa ${label} saat menjalani masa tahanan.` };
  if ((state?.char?.age || 0) < 18) return { ok: false, msg: 'Pasar saham & kripto terbuka mulai usia 18+ tahun.' };
  if (!state?.char?.licenses?.ktp) return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu.' };
  const acc = state?.finance?.bankAccount;
  if (!acc?.opened || acc.type !== 'reguler' || acc.dormant) {
    return { ok: false, msg: 'Wajib memiliki rekening bank reguler dewasa yang aktif.' };
  }
  return { ok: true };
}

function syncMarketTotalsToInvestments(state) {
  const sum = getMarketPortfolioSummary(state);
  state.finance.investments.saham = sum.stocksValue;
  state.finance.investments.kripto = sum.cryptoValue;
  return sum;
}

export function buyStock(state, code, rawAmount, opts = {}) {
  const gate = checkMarketTradingPrereqs(state, 'membeli saham');
  if (!gate.ok) return gate;
  ensureCreditState(state);
  const m = ensureMarketState(state, { migrateLegacySaham: true });
  const stock = m.stocks[code];
  if (!stock || !Number.isFinite(stock.price) || stock.price <= 0) {
    return { ok: false, msg: 'Kode emiten saham tidak ditemukan.' };
  }
  const amt = Math.round(Number(rawAmount));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, msg: 'Nominal pembelian saham tidak valid.' };
  }
  const sp = spendLiquidMoney(state, 'Lainnya', `Beli saham ${stock.code} (${stock.name})`, amt, {
    mandatory: false,
    ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {})
  });
  if (!sp.ok) return sp;

  const addedShares = amt / stock.price;
  const prevShares = Math.max(0, Number(stock.ownedShares) || 0);
  const prevCost = prevShares * Math.max(0, Number(stock.avgBuyPrice) || 0);
  const nextShares = Math.round((prevShares + addedShares) * 10000) / 10000;
  stock.ownedShares = nextShares;
  stock.avgBuyPrice = nextShares > 0 ? Math.max(1, Math.round((prevCost + amt) / nextShares)) : stock.price;
  syncMarketTotalsToInvestments(state);

  addLog(state, `Aku membeli saham ${stock.code} (${stock.name}) senilai ${rp(amt)} di harga ${rp(stock.price)}/lbr.`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    code: stock.code,
    sharesAdded: Math.round(addedShares * 10000) / 10000,
    totalShares: stock.ownedShares,
    paidMethod: sp.method || opts?.paymentMethod || 'auto',
    paidCash: sp.paidCash || 0,
    paidBank: sp.paidBank || 0,
    paidEwallet: sp.paidEwallet || 0,
    msg: `Beli ${stock.code} ${rp(amt)} berhasil! Posisi: ${rp(Math.round(stock.ownedShares * stock.price))}.`,
    resultCard: {
      title: `Beli Saham ${stock.code}`,
      body: `Berhasil membeli ${stock.name} senilai ${rp(amt)} di harga ${rp(stock.price)}/lbr.`
    }
  };
}

export function sellStock(state, code, opts = {}) {
  const gate = checkMarketTradingPrereqs(state, 'menjual saham');
  if (!gate.ok) return gate;
  ensureCreditState(state);
  const m = ensureMarketState(state, { migrateLegacySaham: true });
  const stock = m.stocks[code];
  if (!stock || !Number.isFinite(stock.price) || stock.price <= 0) {
    return { ok: false, msg: 'Kode emiten saham tidak ditemukan.' };
  }
  const owned = Math.max(0, Number(stock.ownedShares) || 0);
  if (owned <= 0.0001) return { ok: false, msg: `Kamu belum memiliki saham ${stock.code}.` };

  const curVal = Math.round(owned * stock.price);
  let sellShares = 0;
  if (typeof opts === 'number' || (opts && typeof opts === 'object' && opts.pct !== undefined && opts.pct !== null)) {
    const rawPct = typeof opts === 'number' ? opts : Number(opts.pct);
    if (!Number.isFinite(rawPct) || rawPct <= 0 || rawPct > 100) {
      return { ok: false, msg: 'Persentase penjualan harus antara 1% hingga 100%.' };
    }
    const frac = rawPct / 100;
    sellShares = frac >= 0.999 ? owned : (owned * frac);
  } else if (opts?.fraction !== undefined && opts?.fraction !== null) {
    const rawFrac = Number(opts.fraction);
    if (!Number.isFinite(rawFrac) || rawFrac <= 0 || rawFrac > 1) return { ok: false, msg: 'Persentase penjualan harus antara 1% hingga 100%.' };
    const frac = clampFloat(rawFrac, 0.01, 1);
    sellShares = frac >= 0.999 ? owned : (owned * frac);
  } else if (opts?.amount !== undefined && opts?.amount !== null) {
    const amt = Number(opts.amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, msg: 'Nominal jual saham tidak valid.' };
    sellShares = Math.min(owned, amt / stock.price);
  } else {
    sellShares = owned;
  }

  const isFullSell = sellShares >= owned * 0.995;
  const proceeds = isFullSell ? curVal : Math.max(1, Math.min(curVal, Math.round(sellShares * stock.price)));
  const costBasis = Math.round(sellShares * (stock.avgBuyPrice || stock.price));
  const realizedPnl = proceeds - costBasis;

  if (isFullSell) {
    stock.ownedShares = 0;
    stock.avgBuyPrice = 0;
  } else {
    stock.ownedShares = Math.max(0, Math.round((owned - sellShares) * 10000) / 10000);
  }
  syncMarketTotalsToInvestments(state);
  addIncome(state, 'Jual Aset', `Jual saham ${stock.code}`, proceeds);
  const pnlTxt = realizedPnl >= 0 ? `untung +${rp(realizedPnl)}` : `rugi −${rp(Math.abs(realizedPnl))}`;
  addLog(state, `Aku menjual ${isFullSell ? 'seluruh' : 'sebagian'} saham ${stock.code} dan mencairkan ${rp(proceeds)} (${pnlTxt}).`, { tone: realizedPnl >= 0 ? 'good' : 'warn' });

  return {
    ok: true,
    inline: true,
    code: stock.code,
    proceeds,
    realizedPnl,
    remainingShares: stock.ownedShares,
    msg: `Jual ${stock.code} cair ${rp(proceeds)} (${pnlTxt}).`,
    resultCard: {
      title: `Jual Saham ${stock.code}`,
      body: `Dana ${rp(proceeds)} (${pnlTxt}) masuk ke kas pribadimu.`
    }
  };
}

export function buyCrypto(state, code, rawAmount, opts = {}) {
  const gate = checkMarketTradingPrereqs(state, 'membeli kripto');
  if (!gate.ok) return gate;
  ensureCreditState(state);
  const m = ensureMarketState(state);
  const coin = m.crypto[code];
  if (!coin || !Number.isFinite(coin.price) || coin.price <= 0) {
    return { ok: false, msg: 'Koin kripto tidak ditemukan.' };
  }
  const amt = Math.round(Number(rawAmount));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, msg: 'Nominal pembelian kripto tidak valid.' };
  }
  const sp = spendLiquidMoney(state, 'Lainnya', `Beli kripto ${coin.code} (${coin.name})`, amt, {
    mandatory: false,
    ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {})
  });
  if (!sp.ok) return sp;

  const addedUnits = amt / coin.price;
  const prevUnits = Math.max(0, Number(coin.ownedUnits) || 0);
  const prevCost = prevUnits * Math.max(0, Number(coin.avgBuyPrice) || 0);
  const nextUnits = Math.round((prevUnits + addedUnits) * 1000000) / 1000000;
  coin.ownedUnits = nextUnits;
  coin.avgBuyPrice = nextUnits > 0 ? Math.max(1, Math.round((prevCost + amt) / nextUnits)) : coin.price;
  syncMarketTotalsToInvestments(state);

  addLog(state, `Aku membeli kripto ${coin.name} (${coin.code}) senilai ${rp(amt)} di CoinScope.`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    code: coin.code,
    totalUnits: coin.ownedUnits,
    paidMethod: sp.method || opts?.paymentMethod || 'auto',
    paidCash: sp.paidCash || 0,
    paidBank: sp.paidBank || 0,
    paidEwallet: sp.paidEwallet || 0,
    msg: `Beli ${coin.name} ${rp(amt)} berhasil!`,
    resultCard: {
      title: `Beli ${coin.name} (${coin.code})`,
      body: `Berhasil membeli ${coin.name} senilai ${rp(amt)}.`
    }
  };
}

export function sellCrypto(state, code, opts = {}) {
  const gate = checkMarketTradingPrereqs(state, 'menjual kripto');
  if (!gate.ok) return gate;
  ensureCreditState(state);
  const m = ensureMarketState(state);
  const coin = m.crypto[code];
  if (!coin || !Number.isFinite(coin.price) || coin.price <= 0) {
    return { ok: false, msg: 'Koin kripto tidak ditemukan.' };
  }
  const owned = Math.max(0, Number(coin.ownedUnits) || 0);
  if (owned <= 0.000001) return { ok: false, msg: `Kamu belum memiliki ${coin.name}.` };

  const curVal = Math.round(owned * coin.price);
  let sellUnits = 0;
  if (typeof opts === 'number' || (opts && typeof opts === 'object' && opts.pct !== undefined && opts.pct !== null)) {
    const rawPct = typeof opts === 'number' ? opts : Number(opts.pct);
    if (!Number.isFinite(rawPct) || rawPct <= 0 || rawPct > 100) {
      return { ok: false, msg: 'Persentase penjualan harus antara 1% hingga 100%.' };
    }
    const frac = rawPct / 100;
    sellUnits = frac >= 0.999 ? owned : (owned * frac);
  } else if (opts?.fraction !== undefined && opts?.fraction !== null) {
    const rawFrac = Number(opts.fraction);
    if (!Number.isFinite(rawFrac) || rawFrac <= 0 || rawFrac > 1) return { ok: false, msg: 'Persentase penjualan harus antara 1% hingga 100%.' };
    const frac = clampFloat(rawFrac, 0.01, 1);
    sellUnits = frac >= 0.999 ? owned : (owned * frac);
  } else if (opts?.amount !== undefined && opts?.amount !== null) {
    const amt = Number(opts.amount);
    if (!Number.isFinite(amt) || amt <= 0) return { ok: false, msg: 'Nominal jual kripto tidak valid.' };
    sellUnits = Math.min(owned, amt / coin.price);
  } else {
    sellUnits = owned;
  }

  const isFullSell = sellUnits >= owned * 0.995;
  const proceeds = isFullSell ? curVal : Math.max(1, Math.min(curVal, Math.round(sellUnits * coin.price)));
  const costBasis = Math.round(sellUnits * (coin.avgBuyPrice || coin.price));
  const realizedPnl = proceeds - costBasis;

  if (isFullSell) {
    coin.ownedUnits = 0;
    coin.avgBuyPrice = 0;
  } else {
    coin.ownedUnits = Math.max(0, Math.round((owned - sellUnits) * 1000000) / 1000000);
  }
  syncMarketTotalsToInvestments(state);
  addIncome(state, 'Jual Aset', `Jual kripto ${coin.code}`, proceeds);
  const pnlTxt = realizedPnl >= 0 ? `cuan +${rp(realizedPnl)}` : `rugi −${rp(Math.abs(realizedPnl))}`;
  addLog(state, `Aku menjual ${isFullSell ? 'seluruh' : 'sebagian'} ${coin.name} (${coin.code}) sebesar ${rp(proceeds)} (${pnlTxt}).`, { tone: realizedPnl >= 0 ? 'good' : 'warn' });

  return {
    ok: true,
    inline: true,
    code: coin.code,
    proceeds,
    realizedPnl,
    remainingUnits: coin.ownedUnits,
    msg: `Jual ${coin.name} cair ${rp(proceeds)} (${pnlTxt}).`,
    resultCard: {
      title: `Jual ${coin.name} (${coin.code})`,
      body: `Dana ${rp(proceeds)} (${pnlTxt}) masuk ke kas pribadimu.`
    }
  };
}

export function processAnnualMarketTurn(state, closedYear, macroCondition = 'normal', opts = {}) {
  const m = ensureMarketState(state);
  const rng = getRng(state);
  const year = currentYear(state);
  const signals = Array.isArray(m.pendingSignals) ? m.pendingSignals : [];

  // 1. Update IDX stock prices based on macroCondition, sector volatility, and pending market signals
  let totalDividends = 0;
  const dividendBreakdown = [];
  for (const tpl of IDX_STOCKS_CATALOG) {
    const st = m.stocks[tpl.code];
    if (!st) continue;
    const prevPrice = Math.max(50, Math.round(Number(st.price) || eraCost(tpl.basePrice, year)));
    st.prevPrice = prevPrice;

    const macroShift = macroCondition === 'recession'
      ? (tpl.riskLevel === 'defensif' ? -0.10 : tpl.riskLevel === 'siklikal' ? -0.22 : -0.30)
      : macroCondition === 'boom'
        ? (tpl.riskLevel === 'defensif' ? 0.14 : tpl.riskLevel === 'siklikal' ? 0.24 : 0.32)
        : tpl.drift;

    const noise = ((rng.next() * 2) - 1) * tpl.vol;
    let signalShift = 0;
    for (const sig of signals) {
      if (sig.targetType === 'stock_sector' && sig.targetKey === tpl.sector) {
        const dirSign = sig.direction === 'up' ? 1 : -1;
        // ~70% accurate signals strongly push in predicted direction; false ~30% fizzle or reverse slightly
        signalShift += sig.accurate ? (dirSign * (0.14 + rng.next() * 0.14)) : (-dirSign * (0.06 + rng.next() * 0.08));
      }
    }

    let pctDelta = macroShift + noise + signalShift;
    // Keep recession & boom realistic
    if (macroCondition === 'recession' && signalShift <= 0) {
      pctDelta = Math.min(-0.02, pctDelta);
    } else if (macroCondition === 'boom' && signalShift >= 0) {
      pctDelta = Math.max(0.03, pctDelta);
    }
    pctDelta = clampFloat(pctDelta, -0.55, 0.85);

    const nextPrice = Math.max(25, Math.round(prevPrice * (1 + pctDelta)));
    st.price = nextPrice;
    st.lastChangePct = Math.round(((nextPrice - prevPrice) / Math.max(1, prevPrice)) * 1000) / 10;
    if (!Array.isArray(st.history)) st.history = [prevPrice];
    st.history.push(nextPrice);
    if (st.history.length > 40) st.history = st.history.slice(-40);

    // Annual dividends paid directly to ledger via addIncome
    if ((st.ownedShares || 0) > 0 && tpl.dividendYield > 0) {
      const divMacroMult = macroCondition === 'recession' ? 0.72 : macroCondition === 'boom' ? 1.18 : 1.0;
      const divAmt = Math.round(st.ownedShares * nextPrice * tpl.dividendYield * divMacroMult);
      if (divAmt >= 1000) {
        totalDividends += divAmt;
        dividendBreakdown.push(`${st.code} ${rp(divAmt)}`);
      }
    }
  }

  if (totalDividends > 0) {
    addIncome(state, 'Lainnya', `Dividen saham IDX (${dividendBreakdown.slice(0, 3).join(', ')})`, totalDividends, { year: closedYear });
    addLog(state, `Aku menerima dividen saham tahunan sebesar ${rp(totalDividends)} (${dividendBreakdown.join(', ')}).`, { tone: 'good' });
  }

  // 2. Update KoinLoka / CoinScope crypto market with strong bull/bear cycles (+150% / -70%)
  const cryptoGlobalSig = signals.find((s) => s.targetType === 'crypto_all') || null;
  let sentimentRoll = rng.next();
  if (macroCondition === 'boom') sentimentRoll += 0.18;
  if (macroCondition === 'recession') sentimentRoll -= 0.22;
  if (cryptoGlobalSig) {
    const dir = cryptoGlobalSig.direction === 'up' ? 1 : -1;
    sentimentRoll += (cryptoGlobalSig.accurate ? dir * 0.35 : -dir * 0.18);
  }
  const sentiment = sentimentRoll >= 0.65 ? 'bull' : sentimentRoll <= 0.33 ? 'bear' : 'normal';
  m.cryptoSentiment = sentiment;

  for (const tpl of CRYPTO_COINS_CATALOG) {
    const coin = m.crypto[tpl.code];
    if (!coin) continue;
    const prevPrice = Math.max(10, Math.round(Number(coin.price) || eraCost(tpl.basePrice, year)));
    coin.prevPrice = prevPrice;

    let pctDelta;
    if (sentiment === 'bull') {
      pctDelta = (0.18 + rng.next() * tpl.volUp) - (rng.next() * 0.18);
    } else if (sentiment === 'bear') {
      pctDelta = -(0.18 + rng.next() * tpl.volDown) + (rng.next() * 0.12);
    } else {
      pctDelta = ((rng.next() * 2) - 0.95) * (tpl.volDown * 0.85);
    }

    for (const sig of signals) {
      if (sig.targetType === 'crypto_coin' && sig.targetKey === tpl.code) {
        const dirSign = sig.direction === 'up' ? 1 : -1;
        pctDelta += sig.accurate ? (dirSign * (0.45 + rng.next() * 0.65)) : (-dirSign * (0.20 + rng.next() * 0.25));
      }
    }

    pctDelta = clampFloat(pctDelta, -0.74, 1.65);
    const nextPrice = Math.max(5, Math.round(prevPrice * (1 + pctDelta)));
    coin.price = nextPrice;
    coin.lastChangePct = Math.round(((nextPrice - prevPrice) / Math.max(1, prevPrice)) * 1000) / 10;
    if (!Array.isArray(coin.history)) coin.history = [prevPrice];
    coin.history.push(nextPrice);
    if (coin.history.length > 40) coin.history = coin.history.slice(-40);
  }

  // 2a. Risiko peretasan bursa kripto (~6%/tahun bila aset kripto bernilai besar)
  //     100% terlindungi bila Dompet Dingin Laptop OS (coldWalletActive) aktif!
  let cryptoHack = { triggered: false, protected: false, lostValue: 0, pctCut: 0 };
  const totalCryptoBeforeHack = Object.values(m.crypto || {}).reduce(
    (sum, c) => sum + Math.max(0, Number(c?.ownedUnits || 0)) * Math.max(0, Number(c?.price || 0)),
    0
  );
  const bigCryptoThreshold = eraCost(5_000_000, year);
  const eligibleForHack = opts.forceCryptoHack === true
    ? totalCryptoBeforeHack > 0
    : (opts.forceCryptoHack !== false && totalCryptoBeforeHack >= bigCryptoThreshold);
  if (eligibleForHack && (opts.forceCryptoHack === true || rng.chance(0.06))) {
    const coldProtected = Boolean(state.laptop?.coldWalletActive || state.phone?.laptop?.coldWalletActive);
    if (coldProtected) {
      cryptoHack = { triggered: true, protected: true, lostValue: 0, pctCut: 0 };
      addLog(
        state,
        'Bursa kripto sempat diretas, namun asetmu aman 100% berkat Dompet Dingin Laptop OS!',
        { tone: 'good' }
      );
    } else {
      const pctCut = 0.15 + rng.next() * 0.10; // 15% - 25%
      let lostValue = 0;
      for (const coin of Object.values(m.crypto || {})) {
        const units = Math.max(0, Number(coin?.ownedUnits || 0));
        if (units <= 0) continue;
        const cutUnits = units * pctCut;
        coin.ownedUnits = Math.max(0, Number((units - cutUnits).toFixed(8)));
        lostValue += Math.round(cutUnits * Math.max(0, Number(coin.price || 0)));
      }
      cryptoHack = { triggered: true, protected: false, lostValue, pctCut };
      applyStatDelta(state, { stres: 10, kebahagiaan: -8 });
      addLog(
        state,
        `WASPADA! Bursa kripto mengalami peretasan dan memangkas ${Math.round(pctCut * 100)}% portofolio kriptomu (-${rp(lostValue)}). Aktifkan Dompet Dingin di Laptop OS agar kripto kebal peretasan!`,
        { tone: 'bad' }
      );
    }
  }

  // 2b. Update dynamic gold price (safe haven rises strongly during recession)
  const prevGoldPrice = getGoldUnitPrice(state, year);
  let goldPctDelta;
  if (macroCondition === 'recession') {
    goldPctDelta = 0.07 + rng.next() * 0.09; // +7% to +16%
  } else if (macroCondition === 'boom') {
    goldPctDelta = -0.04 + rng.next() * 0.08; // -4% to +4%
  } else {
    goldPctDelta = rng.chance(0.18)
      ? -(rng.next() * 0.02) // occasional thin -2% correction
      : (0.02 + rng.next() * 0.06); // +2% to +8%
  }
  const nextGoldPrice = Math.max(50000, Math.round(prevGoldPrice * (1 + goldPctDelta)));
  m.goldPrevPrice = prevGoldPrice;
  m.goldPrice = nextGoldPrice;
  m.goldLastChangePct = Math.round(((nextGoldPrice - prevGoldPrice) / Math.max(1, prevGoldPrice)) * 1000) / 10;
  if (!Array.isArray(m.goldHistory) || m.goldHistory.length === 0) m.goldHistory = [prevGoldPrice];
  m.goldHistory.push(nextGoldPrice);
  if (m.goldHistory.length > 40) m.goldHistory = m.goldHistory.slice(-40);

  // 3. Sync live portfolio values into finance.investments (only overwrite `saham` if player holds stock shares, preserving legacy lump-sum test compatibility)
  const summary = getMarketPortfolioSummary(state);
  if (summary.stocksValue > 0 || m.legacySahamMigrated) {
    state.finance.investments.saham = summary.stocksValue;
  }
  state.finance.investments.kripto = summary.cryptoValue;

  // 4. Generate 1-2 fresh economic rumors/signals for NEXT year (~70% accuracy)
  const stockPool = MARKET_NEWS_TEMPLATES.filter((t) => t.targetType === 'stock_sector');
  const cryptoPool = MARKET_NEWS_TEMPLATES.filter((t) => t.targetType !== 'stock_sector');
  const picked = [];
  if (stockPool.length) picked.push(rng.pick(stockPool));
  if (cryptoPool.length && rng.chance(0.85)) {
    picked.push(rng.pick(cryptoPool));
  } else if (stockPool.length > 1) {
    const alt = stockPool.filter((x) => x.id !== picked[0]?.id);
    if (alt.length) picked.push(rng.pick(alt));
  }

  const nextSignals = picked.map((tpl) => ({
    id: makeUniqueId('mktnews'),
    year,
    targetType: tpl.targetType,
    targetKey: tpl.targetKey,
    direction: tpl.direction,
    accurate: rng.chance(0.70),
    source: tpl.source,
    headline: tpl.headline
  }));

  m.pendingSignals = nextSignals;
  m.marketNews = nextSignals.map(({ accurate, ...pub }) => pub);
  m.lastAnnualSummary = {
    year: closedYear,
    macroCondition,
    totalDividends,
    cryptoSentiment: m.cryptoSentiment,
    cryptoHack,
    topMoverCode: summary.topMover?.code || null,
    worstDropCode: summary.worstDrop?.code || null
  };

  return {
    totalDividends,
    cryptoSentiment: m.cryptoSentiment,
    cryptoHack,
    marketNews: m.marketNews,
    stocksValue: summary.stocksValue,
    cryptoValue: summary.cryptoValue
  };
}

// =====================================================================
// SPRINT 6: JALUR POLITIK & KEKUASAAN (DASHBOARD POLITIK 2x2)
// =====================================================================

export const POLITICS_MAX_ACTS_PER_YEAR = 3;

export const POLITICS_ACTIONS = [
  {
    id: 'kebijakan_populis',
    label: 'Sahkan Kebijakan Populis',
    desc: 'Subsidi & program pro-rakyat: +Elektabilitas & reputasi warga, sedikit menggerus dukungan elite partai.',
    baseCost: 0
  },
  {
    id: 'kebijakan_investor',
    label: 'Sahkan Kebijakan Pro-Investor',
    desc: 'Deregulasi & insentif modal: +Dukungan Partai & dana operasional, sedikit menekan elektabilitas.',
    baseCost: 0
  },
  {
    id: 'blusukan',
    label: 'Blusukan & Pencitraan Publik',
    desc: 'Turun langsung ke pasar/kampung bersama media (+Elektabilitas & Ketenaran).',
    baseCost: 6000000
  },
  {
    id: 'lobi_anggaran',
    label: 'Lobi Anggaran Proyek (Risiko OTT KPK)',
    desc: 'Cairkan dana proyek besar ke kantong pribadi, namun menaikkan Risiko OTT KPK secara tajam.',
    baseCost: 0,
    highRisk: true
  },
  {
    id: 'hadapi_netizen',
    label: 'Hadapi Serangan Netizen di Twt',
    desc: 'Klarifikasi strategis & tim krisis media untuk meredam doxxing / serangan viral di Twt.',
    baseCost: 3500000
  }
];

export function ensurePoliticsState(state) {
  if (!state.politics || typeof state.politics !== 'object') {
    state.politics = {
      electability: clamp(Math.round(((state.char?.reputation?.kampung || 55) + (state.char?.hidden?.ketenaran || 20)) * 0.55), 35, 85),
      partySupport: 58,
      ottRisk: 8,
      actsThisYear: 0,
      policiesPassed: 0,
      lastPolicyStance: 'netral',
      totalLobbyFunds: 0
    };
  }
  const p = state.politics;
  p.electability = clamp(Number(p.electability) || 0, 0, 100);
  p.partySupport = clamp(Number(p.partySupport) || 0, 0, 100);
  p.ottRisk = clamp(Number(p.ottRisk) || 0, 0, 100);
  p.actsThisYear = Math.max(0, Math.round(Number(p.actsThisYear) || 0));
  p.policiesPassed = Math.max(0, Math.round(Number(p.policiesPassed) || 0));
  p.totalLobbyFunds = Math.max(0, Math.round(Number(p.totalLobbyFunds) || 0));
  return p;
}

export function estimatePoliticsOttChance(state) {
  const p = ensurePoliticsState(state);
  const integ = state.char?.hidden?.integritas ?? 50;
  const doxxedPen = isDoxxedActive(state) ? 12 : 0;
  const raw = Math.round(12 + p.ottRisk * 0.52 + doxxedPen - p.partySupport * 0.14 - (integ - 50) * 0.10);
  return clamp(raw, 8, 88);
}

export function runPoliticsAction(state, actionId, opts = {}) {
  if (!state?.career?.isPolitik || !state.career.jobId) {
    return { ok: false, msg: 'Dashboard Politik hanya aktif saat kamu menjabat di jalur Politik.' };
  }
  if (isInPrison(state)) return { ok: false, msg: 'Kamu sedang berada di dalam Lapas.' };

  const p = ensurePoliticsState(state);
  const act = POLITICS_ACTIONS.find((a) => a.id === actionId);
  if (!act) return { ok: false, msg: 'Aksi politik tidak dikenal.' };
  if (p.actsThisYear >= POLITICS_MAX_ACTS_PER_YEAR) {
    return { ok: false, msg: `Agenda politik tahun ini sudah penuh (${POLITICS_MAX_ACTS_PER_YEAR}/${POLITICS_MAX_ACTS_PER_YEAR}).` };
  }

  const year = currentYear(state);
  const rng = getRng(state);
  const tier = state.career.tier || 0;

  if (act.baseCost > 0) {
    const cost = eraCost(act.baseCost, year);
    const paid = spendLiquidMoney(state, 'Lainnya', act.label, cost, { mandatory: false });
    if (!paid?.ok) return paid?.ok === false ? paid : { ok: false, msg: `Dana tunai/rekening tidak cukup (butuh ${rp(cost)}).` };
  }

  p.actsThisYear += 1;

  if (actionId === 'kebijakan_populis') {
    const gainE = rng.int(8, 13);
    p.electability = clamp(p.electability + gainE, 0, 100);
    p.partySupport = clamp(p.partySupport - 4, 0, 100);
    p.ottRisk = clamp(p.ottRisk - 3, 0, 100);
    p.policiesPassed += 1;
    p.lastPolicyStance = 'populis';
    state.career.perf = clamp((state.career.perf || 60) + 5, 0, 100);
    applyStatDelta(state, { repKampung: 8, ketenaran: 4, kebahagiaan: 4 });
    addLog(state, `Aku mengesahkan kebijakan populis pro-rakyat. Elektabilitas melonjak ke ${p.electability}%, meski elite partai agak cemberut.`, { tone: 'good' });
    return {
      ok: true,
      msg: `Elektabilitas +${gainE}%!`,
      resultCard: {
        title: 'Kebijakan Populis Disahkan',
        body: `Warga menyambut baik program pro-rakyatmu. Elektabilitas naik ke ${p.electability}% dan Risiko OTT turun ke ${p.ottRisk}%.`,
        barLabel: 'Elektabilitas',
        barValue: p.electability
      }
    };
  }

  if (actionId === 'kebijakan_investor') {
    const gainP = rng.int(9, 14);
    const fund = Math.round(eraCost(18_000_000, year) * (1 + tier * 0.45));
    addIncome(state, 'Lainnya', 'Dana aspirasi & dukungan kebijakan pro-investor', fund);
    p.partySupport = clamp(p.partySupport + gainP, 0, 100);
    p.electability = clamp(p.electability - 5, 0, 100);
    p.ottRisk = clamp(p.ottRisk + 4, 0, 100);
    p.policiesPassed += 1;
    p.lastPolicyStance = 'pro_investor';
    state.career.perf = clamp((state.career.perf || 60) + 5, 0, 100);
    applyStatDelta(state, { stres: 3 });
    addLog(state, `Aku mendorong kebijakan pro-investor (+${rp(fund)} dana aspirasi). Dukungan Partai naik ke ${p.partySupport}%.`, { tone: 'twist' });
    return {
      ok: true,
      msg: `Dukungan Partai +${gainP}% (+${rp(fund)})`,
      resultCard: {
        title: 'Kebijakan Pro-Investor Disahkan',
        body: `Fraksi dan pengusaha menyambut antusias (+${rp(fund)}). Dukungan Partai kini ${p.partySupport}%, namun elektabilitas turun sedikit ke ${p.electability}%.`,
        barLabel: 'Dukungan Partai',
        barValue: p.partySupport
      }
    };
  }

  if (actionId === 'blusukan') {
    const gainE = rng.int(9, 14);
    p.electability = clamp(p.electability + gainE, 0, 100);
    p.partySupport = clamp(p.partySupport + 3, 0, 100);
    applyStatDelta(state, { repKampung: 9, ketenaran: 7, kebahagiaan: 5, stres: 3 });
    addLog(state, `Aku turun blusukan menyapa warga pasar sambil diliput media. Elektabilitas naik ke ${p.electability}%.`, { tone: 'good' });
    return {
      ok: true,
      msg: `Blusukan sukses (+${gainE}% Elektabilitas)!`,
      resultCard: {
        title: 'Blusukan & Pencitraan Sukses',
        body: `Foto-fotomu menyapa warga viral positif. Elektabilitas naik menjadi ${p.electability}% dan ketenaran bertambah.`,
        barLabel: 'Elektabilitas',
        barValue: p.electability
      }
    };
  }

  if (actionId === 'lobi_anggaran') {
    const ottChance = estimatePoliticsOttChance(state);
    const roll = typeof opts.forcedRoll === 'number' ? opts.forcedRoll : rng.int(1, 100);
    if (roll <= ottChance) {
      const yrs = 4 + Math.min(2, tier);
      const prevTitle = state.career.title || 'Pejabat Publik';
      applyPrisonConsequences(state, yrs, `OTT KPK suap anggaran (${prevTitle})`);
      p.ottRisk = 100;
      p.electability = clamp(p.electability - 45, 0, 100);
      p.partySupport = clamp(p.partySupport - 40, 0, 100);
      const smOtt = syncSocialMediaState(state);
      if (smOtt) {
        smOtt.doxxed = true;
        smOtt.doxxedUntilYear = year + 3;
      }
      applyStatDelta(state, { kebahagiaan: -25, repKeluarga: -24, repKampung: -30, integritas: -25 });
      setStage(state, 'penjara', 'crime', `OTT KPK (${yrs} Tahun)`);
      pushPoliticalAlert(state, 'DARURAT: Skandal OTT KPK!', `Kamu terjaring OTT KPK saat menjabat ${prevTitle} (vonis ${yrs} tahun). Nama baik dan karier politikmu hancur.`, 'bad');
      addLog(state, `BREAKING NEWS! Aku terjaring OTT KPK saat lobi anggaran sebagai ${prevTitle}! Jabatan dicopot, SKCK kotor, vonis ${yrs} tahun penjara.`, { tone: 'bad' });
      return {
        ok: true,
        caughtOtt: true,
        msg: `TERJARING OTT KPK! Vonis ${yrs} tahun.`,
        resultCard: {
          title: 'TERJARING OTT KPK!',
          body: `Tim penyidik menyergap transaksi lobi anggaranmu! Jabatan ${prevTitle} langsung dicopot, kamu divonis ${yrs} tahun penjara, dan berita menyebar di seluruh negeri.`,
          barLabel: 'Risiko OTT',
          barValue: 100
        }
      };
    }

    const payout = Math.round(eraCost(52_000_000, year) * (1 + tier * 0.65));
    addIncome(state, 'Lainnya', 'Dana lobi anggaran proyek (rahasia)', payout);
    p.totalLobbyFunds += payout;
    p.ottRisk = clamp(p.ottRisk + rng.int(18, 25), 0, 100);
    p.partySupport = clamp(p.partySupport + 6, 0, 100);
    applyStatDelta(state, { integritas: -14, keimanan: -6, stres: 8 });
    if (p.ottRisk >= 60) {
      pushPoliticalAlert(state, 'Peringatan Radar OTT KPK!', `Risiko OTT KPK melonjak ke ${p.ottRisk}%. Segera redam lewat kebijakan populis atau klarifikasi!`, 'bad');
    }
    addLog(state, `Lobi anggaran proyek berjalan mulus di balik layar (+${rp(payout)}). Risiko OTT KPK naik tajam menjadi ${p.ottRisk}%!`, { tone: 'twist' });
    return {
      ok: true,
      caughtOtt: false,
      payout,
      msg: `Lobi sukses (+${rp(payout)})! Risiko OTT ${p.ottRisk}%`,
      resultCard: {
        title: 'Lobi Anggaran Lolos',
        body: `Kamu mengantongi ${rp(payout)} dari komitmen proyek. Hati-hati, Radar OTT KPK melonjak menjadi ${p.ottRisk}%!`,
        barLabel: 'Risiko OTT KPK',
        barValue: p.ottRisk
      }
    };
  }

  if (actionId === 'hadapi_netizen') {
    const doxxed = isDoxxedActive(state);
    if (doxxed) {
      const intel = state.char?.stats?.kecerdasan || 50;
      const clearChance = clamp(55 + Math.round((intel - 50) * 0.5) + Math.round(p.partySupport * 0.25), 35, 92);
      const roll = typeof opts.forcedRoll === 'number' ? opts.forcedRoll : rng.int(1, 100);
      if (roll <= clearChance) {
        const smClear = syncSocialMediaState(state);
        if (smClear) {
          smClear.doxxed = false;
          smClear.doxxedUntilYear = 0;
        }
        p.electability = clamp(p.electability + 10, 0, 100);
        p.ottRisk = clamp(p.ottRisk - 6, 0, 100);
        applyStatDelta(state, { stres: -10, kebahagiaan: 6, repKampung: 6 });
        addLog(state, 'Klarifikasi tegas dan data terbuka di Twt berhasil membalikkan opini publik! Serangan doxxing netizen resmi mereda.', { tone: 'good' });
        return {
          ok: true,
          clearedDoxx: true,
          msg: 'Serangan netizen berhasil diredam!',
          resultCard: {
            title: 'Klarifikasi Twt Berhasil!',
            body: `Status doxxing dicabut! Opini publik berbalik mendukungmu (+10% Elektabilitas, stres mereda).`,
            barLabel: 'Elektabilitas',
            barValue: p.electability
          }
        };
      }
      p.electability = clamp(p.electability - 4, 0, 100);
      applyStatDelta(state, { stres: 6 });
      addLog(state, 'Klarifikasiku di Twt masih dirujak warganet. Butuh pendekatan komunikasi lebih tenang.', { tone: 'warn' });
      return {
        ok: true,
        clearedDoxx: false,
        msg: 'Warganet masih ramai mengkritik.',
        resultCard: {
          title: 'Klarifikasi Masih Dirujak',
          body: 'Tagar kritik belum sepenuhnya reda, namun serangan mulai melandai.',
          barLabel: 'Elektabilitas',
          barValue: p.electability
        }
      };
    }

    p.electability = clamp(p.electability + 6, 0, 100);
    applyStatDelta(state, { ketenaran: 4, stres: -3 });
    addLog(state, `Aku menggelar sesi tanya-jawab terbuka dengan warganet di Twt. Elektabilitas naik ke ${p.electability}%.`, { tone: 'good' });
    return {
      ok: true,
      msg: 'Dialog Twt positif (+6% Elektabilitas)!',
      resultCard: {
        title: 'Dialog Terbuka di Twt',
        body: `Warganet mengapresiasi keterbukaanmu menjawab kritik. Elektabilitas kini ${p.electability}%.`,
        barLabel: 'Elektabilitas',
        barValue: p.electability
      }
    };
  }

  return { ok: false, msg: 'Aksi politik tidak tersedia.' };
}

export function processAnnualPoliticsTurn(state, closedYear = currentYear(state)) {
  if (!state?.career?.isPolitik || !state.career.jobId) return { ottCaught: false };
  const p = ensurePoliticsState(state);
  p.actsThisYear = 0;

  if (!state.char?.alive || isInPrison(state)) return { ottCaught: false };

  if (isDoxxedActive(state)) {
    p.electability = clamp(p.electability - 8, 0, 100);
    p.partySupport = clamp(p.partySupport - 5, 0, 100);
    pushPoliticalAlert(state, 'Skandal Politik Viral di Twt', `Isu negatif & doxxing menggerus elektabilitasmu ke ${p.electability}%. Tangani lewat menu Politik → Hadapi Netizen.`, 'bad');
    addLog(state, `Skandal viral & doxxing di Twt menggerus elektabilitasku menjadi ${p.electability}%.`, { tone: 'warn' });
  } else if (p.ottRisk > 0) {
    p.ottRisk = clamp(p.ottRisk - 5, 0, 100);
  }

  // Sinergi kinerja promosi jabatan politik
  if (p.electability >= 72 && p.partySupport >= 68) {
    state.career.perf = clamp((state.career.perf || 60) + 8, 0, 100);
  }

  // Risiko penyelidikan KPK otomatis bila Risiko OTT >= 78
  let ottCaught = false;
  if (p.ottRisk >= 78) {
    const rng = getRng(state);
    if (rng.chance(Math.min(0.55, (p.ottRisk - 65) / 55))) {
      ottCaught = true;
      const yrs = 4;
      applyPrisonConsequences(state, yrs, `investigasi KPK (${closedYear})`);
      p.ottRisk = 100;
      setStage(state, 'penjara', 'crime', `OTT KPK (${yrs} Tahun)`);
      addLog(state, `Laporan harta tak wajar memicu OTT KPK terhadap jabatanku! Kamu divonis ${yrs} tahun kurungan.`, { tone: 'bad' });
    }
  }

  return { ottCaught };
}



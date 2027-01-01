import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import { eraCost } from '../data/eras.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { GRAD_PROGRAMS } from '../data/education-data.js?v=v45';
import { ADULT_JOBS, STATE_TRACKS, CERTIFICATIONS, TEEN_JOBS, FREELANCE_GIGS, BUSINESS_CATALOG } from '../data/career-assets-data.js?v=v45';
import { ABROAD_JOBS } from '../data/abroad-jobs-data.js?v=v45';
import {
  CLINICAL_PROF_HINT,
  formatNameWithTitles,
  hasDegreeLevel,
  hasMajorInHistory,
  hasProfessionCredential
} from '../data/degree-career-rules.js?v=v45';
import {
  ensureEduState,
  recordDiplomaAward,
  resolveQuizResult,
  getAvailableGradPrograms,
  enrollGradProgram,
  evaluateGradProgramEligibility,
  getAvailableAdaptations,
  runAdaptationProcess,
  pickAdaptationQuiz
} from '../engine/education-engine.js?v=v45';
import {
  evaluateJobAcademicEligibility,
  initiateJobApplication,
  takeCertification,
  openBusiness,
  runFreelanceGig
} from '../engine/career-assets-engine.js?v=v45';
import { getLokerListings } from '../engine/phone-engine.js?v=v45';
import { computePostStudyVisa } from '../data/visa-rules-data.js?v=v45';
import { buildDiplomaCardHtml } from '../ui/diploma-modal.js?v=v45';

function makeChar({
  name = 'Ahmad Nugroho',
  age = 24,
  country = 'Indonesia',
  intel = 86,
  health = 85,
  cash = 500_000_000,
  bank = 0,
  languages = {},
  seed = 424242
} = {}) {
  const s = createNewGame({ name, gender: 'L', cityId: 'jakarta', religion: 'Islam', seed });
  s.char.name = name;
  s.char.age = age;
  s.char.country = country;
  s.char.stats.kecerdasan = intel;
  s.char.stats.kesehatan = health;
  s.char.stats.kebahagiaan = 80;
  s.char.stats.penampilan = 75;
  s.char.hidden.disiplin = 80;
  s.char.hidden.atletisme = 75;
  s.char.hidden.stres = 15;
  s.char.skckClean = true;
  s.char.licenses = { ...(s.char.licenses || {}), ktp: age >= 17 };
  s.char.languages = { inggris: 85, jepang: 0, korea: 0, mandarin: 0, jerman_arab: 80, ...languages };
  s.finance.cash = cash;
  if (bank > 0) {
    s.finance.bankAccount = {
      ...(s.finance.bankAccount || {}),
      opened: true,
      open: true,
      active: true,
      type: 'reguler',
      tier: 'reguler',
      balance: bank,
      dormant: false,
      dormantYears: 0,
      hasAtm: true
    };
  }
  if (country !== 'Indonesia') {
    s.char.visaStatus = 'pr';
    s.char.visaYearsLeft = 99;
    s.char.visa = { category: 'pr', status: 'active', yearsLeft: 99, maxPartTimeHours: 40, taxRate: 0.15 };
  }
  ensureEduState(s);
  return s;
}

function addDegree(s, opts) {
  const rec = recordDiplomaAward(s, opts);
  const rankMap = { SD: 1, SMP: 2, SMA: 3, SMK: 3, D3: 3.5, S1: 4, Kedinasan: 4, Profesi: 4.5, S2: 5, S3: 6 };
  const curRank = rankMap[s.edu.ijazahTertinggi] || 0;
  const newRank = rankMap[opts.level] || 0;
  if (opts.programId !== 'prof_ppds' && newRank >= curRank) {
    s.edu.ijazahTertinggi = opts.level === 'SMK' ? 'SMA' : opts.level;
  }
  if (!s.edu.ijazahList.includes(opts.level)) s.edu.ijazahList.push(opts.level);
  if (opts.majorId) s.edu.majorId = opts.majorId;
  if (opts.gpaOrAvg && opts.gpaOrAvg <= 4.0) s.edu.ipk = opts.gpaOrAvg;
  return rec;
}

test('1. Graduation progression records degreeHistory, queues diploma_award before transitions, preserves char.name, and hides calendar years', () => {
  const s = makeChar({ name: 'Ahmad Nugroho', age: 12 });
  s.edu.statusAktif = 'aktif_sekolah';
  s.edu.jenjangAktif = 'SD/MI';
  s.edu.kelasAtauSemester = 6;
  s.edu.institusi = { id: 'sd_lokal', name: 'SDN Menteng 01', biaya: 0 };
  s.edu.nilaiRapor = 88;
  s.modalQueue = [];

  const sdRes = resolveQuizResult(s, true, 10, 10);
  assert.equal(sdRes.ok, true);
  assert.equal(s.char.name, 'Ahmad Nugroho');
  assert.equal(s.modalQueue[0].type, 'report_card');
  assert.equal(s.modalQueue[1].type, 'diploma_award');
  assert.equal(s.modalQueue[2].type, 'edu_transition');
  assert.equal(s.modalQueue[2].nextLevel, 'SMP');

  // SMK diploma heading while preserving ijazahTertinggi === 'SMA'
  s.modalQueue = [];
  s.char.age = 18;
  s.edu.jenjangAktif = 'SMK';
  s.edu.kelasAtauSemester = 12;
  s.edu.institusi = { id: 'smk_1', name: 'SMKN 1 Jakarta', biaya: 0 };
  resolveQuizResult(s, true, 9, 10);
  assert.equal(s.edu.ijazahTertinggi, 'SMA');
  const smkDip = s.modalQueue[1].diploma;
  assert.equal(smkDip.level, 'SMK');
  const smkHtml = buildDiplomaCardHtml(s, smkDip);
  assert.match(smkHtml, /IJAZAH SEKOLAH MENENGAH KEJURUAN/);
  assert.doesNotMatch(smkHtml, /\b(19|20)\d{2}\b/);

  // S1 Akuntansi -> PPAk -> S2 MBA LN
  s.modalQueue = [];
  s.char.age = 22;
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.degreeLevel = 'S1';
  s.edu.majorId = 'akuntansi';
  s.edu.peminatanAtauJurusan = 'Akuntansi';
  s.edu.institusi = { id: 'ui', name: 'Universitas Indonesia', biaya: 5000000, isAbroad: false, country: 'Indonesia' };
  s.edu.ipk = 3.72;
  resolveQuizResult(s, true, 10, 10);
  assert.equal(s.char.name, 'Ahmad Nugroho');
  assert.equal(s.modalQueue[1].diploma.displayNameWithTitles, 'Ahmad Nugroho, S.Ak.');

  const s1Html = buildDiplomaCardHtml(s, s.modalQueue[1].diploma);
  assert.match(s1Html, /Ahmad Nugroho, S\.Ak\./);
  assert.match(s1Html, /Usia 22 Tahun/);
  assert.doesNotMatch(s1Html, /\b(19|20)\d{2}\b/);

  const ppak = addDegree(s, {
    level: 'Profesi', majorId: 'akuntansi', programId: 'prof_ppak',
    campusName: 'Universitas Indonesia', country: 'Indonesia', isAbroad: false, gpaOrAvg: 3.8, graduatedAge: 23
  });
  assert.equal(ppak.displayNameWithTitles, 'Ahmad Nugroho, S.Ak., Ak.');

  s.modalQueue = [];
  s.char.age = 25;
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S2';
  s.edu.degreeLevel = 'S2';
  s.edu.majorId = 'manajemen';
  s.edu.peminatanAtauJurusan = 'MBA';
  s.edu.region = 'ABROAD';
  s.edu.country = 'Inggris';
  s.edu.institusi = { id: 'oxford', name: 'University of Oxford', biaya: 300000000, isAbroad: true, country: 'Inggris' };
  s.edu.ipk = 3.85;
  resolveQuizResult(s, true, 10, 10);
  assert.equal(s.char.name, 'Ahmad Nugroho');
  assert.equal(s.modalQueue[0].type, 'report_card');
  assert.equal(s.modalQueue[1].type, 'diploma_award');
  assert.equal(s.modalQueue[2].type, 'abroad_grad_decision');
  assert.equal(s.modalQueue[1].diploma.displayNameWithTitles, 'Ahmad Nugroho, S.Ak., Ak., MBA');
  assert.equal(s.edu.degreeHistory.filter((d) => d.majorId === 'akuntansi').length, 2);
});

test('2. Medical bachelor hiding works domestically and cross-country, and S3 uses Dr. (DN) vs Ph.D. (LN)', () => {
  const s1 = makeChar({ name: 'Ahmad Nugroho' });
  const r1 = addDegree(s1, { level: 'S1', majorId: 'kedokteran', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  assert.equal(r1.displayNameWithTitles, 'Ahmad Nugroho, S.Ked.');
  const r2 = addDegree(s1, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_dokter', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  assert.equal(r2.displayNameWithTitles, 'dr. Ahmad Nugroho');
  const r3 = addDegree(s1, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_ppds', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 28 });
  assert.equal(r3.displayNameWithTitles, 'dr. Ahmad Nugroho, Sp.');

  // Cross-country: S.Ked. (RI) + M.D. (LN) hides S.Ked.
  const s2 = makeChar({ name: 'Ahmad Nugroho' });
  addDegree(s2, { level: 'S1', majorId: 'kedokteran', campusName: 'UGM', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  const md = addDegree(s2, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_dokter_ln', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 24 });
  assert.equal(md.displayNameWithTitles, 'Ahmad Nugroho, M.D.');
  assert.doesNotMatch(formatNameWithTitles(s2), /S\.Ked\./);

  // Cross-country: B.Med.Sc. (LN) + dr. (RI) hides B.Med.Sc.
  const s3 = makeChar({ name: 'Ahmad Nugroho' });
  addDegree(s3, { level: 'S1', majorId: 'kedokteran', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 22 });
  const dr = addDegree(s3, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_dokter', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  assert.equal(dr.displayNameWithTitles, 'dr. Ahmad Nugroho');
  assert.doesNotMatch(formatNameWithTitles(s3), /B\.Med\.Sc\./);

  // S3 prefix Dr. (DN) vs suffix Ph.D. (LN)
  const s4 = makeChar({ name: 'Budi Santoso' });
  addDegree(s4, { level: 'S1', majorId: 'ekonomi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  addDegree(s4, { level: 'S2', majorId: 'ekonomi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  const phdDn = addDegree(s4, { level: 'S3', majorId: 'ekonomi', programId: 's3_ekonomi_dn', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 28 });
  assert.equal(phdDn.displayNameWithTitles, 'Dr. Budi Santoso, S.E., M.E.');

  const s5 = makeChar({ name: 'Citra Dewi' });
  addDegree(s5, { level: 'S1', majorId: 'informatika', campusName: 'ITB', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  addDegree(s5, { level: 'S2', majorId: 'informatika', campusName: 'ITB', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  const phdLn = addDegree(s5, { level: 'S3', majorId: 'informatika', programId: 's3_ln_oxford', campusName: 'Oxford', country: 'Inggris', isAbroad: true, graduatedAge: 28 });
  assert.match(phdLn.displayNameWithTitles, /Ph\.D\.$/);
  assert.doesNotMatch(phdLn.displayNameWithTitles, /^Dr\./);
});

test('3. S1 Sastra (DN & LN) is blocked from strict Profesi/M.Kn./Auditor/CPNS Hukum, but allowed into MBA, semi-linear Data Science, and open jobs', () => {
  for (const isAbroad of [false, true]) {
    const s = makeChar({ age: 23, intel: 86, cash: 500_000_000 });
    addDegree(s, {
      level: 'S1', majorId: 'sastra', majorLabel: 'Sastra',
      campusName: isAbroad ? 'University of Melbourne' : 'UI',
      country: isAbroad ? 'Australia' : 'Indonesia',
      isAbroad, gpaOrAvg: 3.6, graduatedAge: 22
    });

    for (const pid of ['prof_dokter', 'prof_ners', 'prof_apoteker', 's2_mkn_dn']) {
      const prog = GRAD_PROGRAMS.find((p) => p.id === pid);
      assert.ok(prog, `program ${pid} exists`);
      const ev = evaluateGradProgramEligibility(s, prog);
      assert.equal(ev.eligible, false, `Sastra (${isAbroad ? 'LN' : 'DN'}) must be blocked from ${pid}`);
    }

    // Allowed into S2 MBA (open)
    const mba = GRAD_PROGRAMS.find((p) => p.id === 's2_ln_mba');
    assert.equal(evaluateGradProgramEligibility(s, mba).eligible, true);

    // Allowed into S2 Informatika/Data Science (semi_linear + matriculation)
    const ds = GRAD_PROGRAMS.find((p) => p.id === 's2_itb_ugm_dn');
    const dsEv = evaluateGradProgramEligibility(s, ds);
    assert.equal(dsEv.eligible, true);
    assert.equal(dsEv.isMatriculation, true);

    // Auditor blocked in both Tab Karir and LokerKu
    const audRes = initiateJobApplication(s, 'auditor');
    assert.equal(audRes.ok, false);
    const lokerAud = getLokerListings(s).find((j) => j.id === 'auditor');
    assert.ok(lokerAud);
    assert.equal(lokerAud.eligible, false);

    // Open job allowed
    const mkt = evaluateJobAcademicEligibility(s, ADULT_JOBS.find((j) => j.id === 'marketing_hr'));
    assert.equal(mkt.ok, true);
  }
});

test('4. S1 Akuntansi + S2 MBA (LN) keeps both in degreeHistory, qualifies for Auditor (RI) & Data Analyst (LN), and grants +20% S2 salary bonus', () => {
  const s = makeChar({ age: 25, country: 'Indonesia', intel: 86 });
  addDegree(s, { level: 'S1', majorId: 'akuntansi', campusName: 'UGM', country: 'Indonesia', isAbroad: false, gpaOrAvg: 3.7, graduatedAge: 22 });
  addDegree(s, { level: 'S2', majorId: 'manajemen', campusName: 'NUS', country: 'Singapura', isAbroad: true, gpaOrAvg: 3.8, graduatedAge: 24 });

  assert.equal(hasDegreeLevel(s, 'S2'), true);
  assert.equal(hasMajorInHistory(s, ['akuntansi']), true);
  assert.equal(hasMajorInHistory(s, ['manajemen']), true);

  const audElig = evaluateJobAcademicEligibility(s, ADULT_JOBS.find((j) => j.id === 'auditor'));
  assert.equal(audElig.ok, true);
  assert.equal(audElig.salaryMult, 1.2);

  s.char.country = 'Singapura';
  s.char.visaStatus = 'pr';
  const daElig = evaluateJobAcademicEligibility(s, ABROAD_JOBS.find((j) => j.id === 'abroad_data_analyst'));
  assert.equal(daElig.ok, true);
  assert.equal(daElig.salaryMult, 1.2);
});

test('5. Lock-in #1 & #2: Single-door PKPA, blocked PPDS/PPG certs, and split cpns_keuangan vs cpns_hukum', () => {
  assert.equal(GRAD_PROGRAMS.some((p) => p.id === 'prof_pkpa'), false);
  const pkpaCert = CERTIFICATIONS.find((c) => c.id === 'pkpa');
  assert.ok(pkpaCert);

  // Blocked PPDS / PPG instant cert purchase
  const sMed = makeChar({ cash: 100_000_000 });
  assert.equal(takeCertification(sMed, 'ppds').ok, false);
  assert.equal(takeCertification(sMed, 'ppg').ok, false);

  // PKPA rejects Akuntansi, rejects Hukum LN before adaptation, accepts Hukum DN
  const sAk = makeChar({ cash: 50_000_000 });
  addDegree(sAk, { level: 'S1', majorId: 'akuntansi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  assert.equal(takeCertification(sAk, 'pkpa').ok, false);

  const sHkLn = makeChar({ cash: 50_000_000 });
  addDegree(sHkLn, { level: 'S1', majorId: 'hukum', campusName: 'Oxford', country: 'Inggris', isAbroad: true, graduatedAge: 22 });
  assert.equal(takeCertification(sHkLn, 'pkpa').ok, false);
  sHkLn.edu.adaptations.push('adaptasi_hukum_ri');
  assert.equal(takeCertification(sHkLn, 'pkpa').ok, true);

  // Split CPNS Keuangan vs CPNS Hukum
  const cpnsKeu = STATE_TRACKS.find((t) => t.id === 'cpns_keuangan');
  const cpnsHuk = STATE_TRACKS.find((t) => t.id === 'cpns_hukum');
  assert.ok(cpnsKeu && cpnsHuk);

  assert.equal(evaluateJobAcademicEligibility(sAk, cpnsKeu).ok, true);
  assert.equal(evaluateJobAcademicEligibility(sAk, cpnsHuk).ok, false);

  const sHkDn = makeChar();
  addDegree(sHkDn, { level: 'S1', majorId: 'hukum', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  assert.equal(evaluateJobAcademicEligibility(sHkDn, cpnsHuk).ok, true);
  assert.equal(evaluateJobAcademicEligibility(sHkDn, cpnsKeu).ok, false);
});

test('6. Lock-in #3, #4, #5: Cross-country adaptation, bank payment, origin-country license check, max 2x/age cap, deterministic rng, clinical hint, IT LN', () => {
  // Foreign Doctor (M.D. Singapura) returning to RI: blocked until adaptasi_dokter_ri, paid via bank when cash=0
  const sgDoc = makeChar({ country: 'Indonesia', cash: 0, bank: 50_000_000 });
  addDegree(sgDoc, { level: 'S1', majorId: 'kedokteran', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 22 });
  addDegree(sgDoc, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_dokter_ln', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 24 });

  // Origin-country validation: valid in Singapura without license!
  assert.equal(hasProfessionCredential(sgDoc, 'dokter', { targetCountry: 'Singapura' }).ok, true);
  // Different country (Indonesia): requires adaptasi_dokter_ri
  assert.equal(hasProfessionCredential(sgDoc, 'dokter', { targetCountry: 'Indonesia' }).needsAdaptation, 'adaptasi_dokter_ri');
  assert.equal(evaluateJobAcademicEligibility(sgDoc, ADULT_JOBS.find((j) => j.id === 'dokter')).ok, false);

  // Max 2 attempts per age cycle with deterministic rng
  const q1 = pickAdaptationQuiz('adaptasi_dokter_ri', new SeededRNG(101));
  assert.ok(q1.length >= 3);
  const fail1 = runAdaptationProcess(sgDoc, 'adaptasi_dokter_ri', { correct: 0, total: q1.length });
  assert.equal(fail1.ok, true);
  assert.equal(fail1.passed, false);
  assert.equal(sgDoc.finance.cash, 0);
  assert.ok(sgDoc.finance.bankAccount.balance < 50_000_000, 'adaptation fee paid from bank balance');
  const pass2 = runAdaptationProcess(sgDoc, 'adaptasi_dokter_ri', { correct: q1.length, total: q1.length });
  assert.equal(pass2.ok, true);
  assert.equal(pass2.passed, true);
  assert.equal(evaluateJobAcademicEligibility(sgDoc, ADULT_JOBS.find((j) => j.id === 'dokter')).ok, true);

  // Explicit abroad_nurse_intl license check: Indonesian dr. in Singapura vs Singapura M.D. in Singapura
  const abroadMedJob = ABROAD_JOBS.find((j) => j.id === 'abroad_nurse_intl');
  assert.ok(abroadMedJob);
  sgDoc.char.country = 'Singapura';
  sgDoc.char.visaStatus = 'pr';
  assert.equal(evaluateJobAcademicEligibility(sgDoc, abroadMedJob).ok, true);

  const idDocSg = makeChar({ country: 'Singapura', cash: 100_000_000 });
  addDegree(idDocSg, { level: 'S1', majorId: 'kedokteran', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  addDegree(idDocSg, { level: 'Profesi', majorId: 'kedokteran', programId: 'prof_dokter', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  assert.equal(evaluateJobAcademicEligibility(idDocSg, abroadMedJob).needsAdaptation, 'lisensi_medis_ln');
  idDocSg.edu.adaptations.push('lisensi_medis_ln');
  assert.equal(evaluateJobAcademicEligibility(idDocSg, abroadMedJob).ok, true);

  // Verify 2x cap blocks 3rd attempt in same age cycle
  const failCap = makeChar({ country: 'Singapura', cash: 100_000_000 });
  addDegree(failCap, { level: 'S1', majorId: 'hukum', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  assert.equal(runAdaptationProcess(failCap, 'lisensi_hukum_ln', { correct: 0, total: 3 }).passed, false);
  assert.equal(runAdaptationProcess(failCap, 'lisensi_hukum_ln', { correct: 0, total: 3 }).passed, false);
  const blocked3 = runAdaptationProcess(failCap, 'lisensi_hukum_ln', { correct: 3, total: 3 });
  assert.equal(blocked3.ok, false);

  // Indonesian Lawyer in Singapura needs lisensi_hukum_ln for abroad_lawyer_intl
  const lawJob = ABROAD_JOBS.find((j) => j.id === 'abroad_lawyer_intl');
  assert.ok(lawJob);
  assert.equal(evaluateJobAcademicEligibility(failCap, lawJob).needsAdaptation, 'lisensi_hukum_ln');
  failCap.edu.adaptations.push('lisensi_hukum_ln');
  assert.equal(evaluateJobAcademicEligibility(failCap, lawJob).ok, true);

  // Clinical hint for S.Ked. / S.Farm. / S.Psi. without Profesi
  for (const [maj, jobId] of [['kedokteran', 'dokter'], ['farmasi', 'apoteker'], ['psikologi', 'psikolog']]) {
    const sc = makeChar();
    addDegree(sc, { level: 'S1', majorId: maj, campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
    const elig = evaluateJobAcademicEligibility(sc, ADULT_JOBS.find((j) => j.id === jobId));
    assert.equal(elig.ok, false);
    assert.equal(elig.reason, CLINICAL_PROF_HINT);
  }

  // S1/S2 IT LN accepted directly for private SWE in RI & LN; ASN/Dosen RI needs penyetaraan_ijazah_ri
  const itLn = makeChar({ country: 'Indonesia' });
  addDegree(itLn, { level: 'S1', majorId: 'informatika', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 22 });
  addDegree(itLn, { level: 'S2', majorId: 'informatika', campusName: 'NUS', country: 'Singapura', isAbroad: true, graduatedAge: 24 });
  assert.equal(evaluateJobAcademicEligibility(itLn, ADULT_JOBS.find((j) => j.id === 'swe')).ok, true);
  assert.equal(evaluateJobAcademicEligibility(itLn, ABROAD_JOBS.find((j) => j.id === 'abroad_swe')).ok, true);
  assert.equal(evaluateJobAcademicEligibility(itLn, ADULT_JOBS.find((j) => j.id === 'dosen')).needsAdaptation, 'penyetaraan_ijazah_ri');
  assert.equal(evaluateJobAcademicEligibility(itLn, STATE_TRACKS.find((t) => t.id === 'cpns_teknis')).needsAdaptation, 'penyetaraan_ijazah_ri');
  assert.equal(runAdaptationProcess(itLn, 'penyetaraan_ijazah_ri').passed, true);
  assert.equal(evaluateJobAcademicEligibility(itLn, ADULT_JOBS.find((j) => j.id === 'dosen')).ok, true);
  assert.equal(evaluateJobAcademicEligibility(itLn, STATE_TRACKS.find((t) => t.id === 'cpns_teknis')).ok, true);
});

test('7. All 6 career sub-tabs, overqualified penalty, S3 rumpun check, and abroad S2/S3 visa sync', () => {
  // Pilot & Pelaut are license-only (not blocked by S1 Sastra)
  const sSastra = makeChar({ health: 85 });
  addDegree(sSastra, { level: 'S1', majorId: 'sastra', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  assert.equal(evaluateJobAcademicEligibility(sSastra, ADULT_JOBS.find((j) => j.id === 'pilot')).ok, true);
  assert.equal(evaluateJobAcademicEligibility(sSastra, ADULT_JOBS.find((j) => j.id === 'pelaut')).ok, true);

  // Politik open + S1/S2/S3 bonus
  const pol = STATE_TRACKS.find((t) => t.id === 'politik');
  const polS1 = evaluateJobAcademicEligibility(sSastra, pol);
  assert.equal(polS1.ok, true);
  assert.ok(polS1.chanceBonus > 0);

  // Overqualified penalty on operator for S2/S3 grad
  const s2 = makeChar({ intel: 86 });
  addDegree(s2, { level: 'S1', majorId: 'ekonomi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  addDegree(s2, { level: 'S2', majorId: 'ekonomi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 24 });
  const opElig = evaluateJobAcademicEligibility(s2, ADULT_JOBS.find((j) => j.id === 'operator'));
  assert.equal(opElig.overqualified, true);
  assert.ok(opElig.chanceBonus < 0);

  // Teen/part-time job stays open without overqualified penalty
  assert.ok(TEEN_JOBS.length > 0);
  const ptElig = evaluateJobAcademicEligibility(s2, { ...TEEN_JOBS[0], id: TEEN_JOBS[0].id });
  assert.equal(ptElig.ok, true);
  assert.equal(ptElig.overqualified, false);

  // Freelance professional gig blocks non-linear & pays +25% bonus for linear degree
  const fl = FREELANCE_GIGS.find((g) => g.id === 'fl_pajak_akuntansi');
  assert.ok(fl);
  assert.equal(runFreelanceGig(sSastra, 'fl_pajak_akuntansi', 0.8).ok, false);
  const sAk = makeChar({ age: 23, seed: 12345 });
  addDegree(sAk, { level: 'S1', majorId: 'akuntansi', campusName: 'UI', country: 'Indonesia', isAbroad: false, graduatedAge: 22 });
  const cashBefore = sAk.finance.cash;
  const flRes = runFreelanceGig(sAk, 'fl_pajak_akuntansi', 0.8);
  assert.equal(flRes.ok, true);
  const expectedPay = eraCost(Math.round(fl.basePay * 0.8 * 1.25), currentYear(sAk)) * (fl.defaultHours || 3);
  const actualPay = sAk.finance.cash - cashBefore;
  assert.ok(actualPay >= expectedPay, `actual freelance pay (${actualPay}) should be >= base linear +25% (${expectedPay})`);
  assert.ok(actualPay <= Math.round(expectedPay * 1.35), `actual freelance pay (${actualPay}) should stay within expected talent/skill/cert cap`);

  // Business catalog open for SMA & saves bizType
  const sSma = makeChar({ age: 20, cash: 500_000_000 });
  sSma.edu.ijazahTertinggi = 'SMA';
  const bizRes = openBusiness(sSma, BUSINESS_CATALOG[0].id);
  assert.equal(bizRes.ok, true);
  assert.equal(sSma.career.businesses[0].bizType, BUSINESS_CATALOG[0].id);

  // S3 requires matching-rumpun S2
  const s3Huk = GRAD_PROGRAMS.find((p) => p.id === 's3_hukum_dn');
  const s3Eko = GRAD_PROGRAMS.find((p) => p.id === 's3_ekonomi_dn');
  assert.equal(evaluateGradProgramEligibility(s2, s3Huk).eligible, false);
  assert.equal(evaluateGradProgramEligibility(s2, s3Eko).eligible, true);

  // Abroad S2/S3 visa sync: US STEM OPT 3 th, UK/Aus PhD 3 th & Aus 485 maxAge 50
  const usStemVisa = computePostStudyVisa('Amerika Serikat', { degreeLevel: 'S2', majorId: 'informatika', age: 26 });
  assert.equal(usStemVisa.visa?.yearsLeft, 3);
  const ukPhdVisa = computePostStudyVisa('Inggris', { degreeLevel: 'S3', majorId: 'informatika', age: 29 });
  assert.equal(ukPhdVisa.visa?.yearsLeft, 3);
  const ausPhdVisa = computePostStudyVisa('Australia', { degreeLevel: 'S3', majorId: 'informatika', age: 30 });
  assert.equal(ausPhdVisa.visa?.yearsLeft, 3);
  const ausTooOld = computePostStudyVisa('Australia', { degreeLevel: 'S3', majorId: 'informatika', age: 52 });
  assert.equal(ausTooOld.visa, null);

  // Deterministic enrollGradProgram with bypassAdmissionRoll: false
  const sSas = makeChar({ age: 23, intel: 88, cash: 200_000_000 });
  addDegree(sSas, { level: 'S1', majorId: 'sastra', campusName: 'UI', country: 'Indonesia', isAbroad: false, gpaOrAvg: 3.5, graduatedAge: 22 });
  const matEnroll = enrollGradProgram(sSas, 's2_itb_ugm_dn', { bypassAdmissionRoll: false, rng: new SeededRNG(1) });
  assert.equal(typeof matEnroll.ok, 'boolean');
  assert.equal(getAvailableGradPrograms(sSas, 'S2').some((p) => p.id === 's2_itb_ugm_dn' && p.isMatriculation), true);
});

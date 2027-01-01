import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import {
  getCareerTalentAndSkillBonus,
  getCertificationCareerBonus,
  getAvailablePartTimeJobs,
  applyPartTimeJob,
  openBusiness,
  initiateJobApplication,
  estimateJobInterviewPassChance,
  finalizeJobApplication,
  estimatePromoQuizPassChance,
  initiatePromotion,
  resolvePromotionQuiz,
  runFreelanceGig,
  runPoliticsAction,
  ensurePoliticsState,
  processAnnualBusinessesTurn
} from '../engine/career-assets-engine.js?v=v45';
import {
  ensureWorkProgressionState,
  getPromotionOverview,
  attemptTierPromotion,
  runAnnualWorkCycle
} from '../engine/work-events-engine.js?v=v45';

function makeAdultState(seed = 'karir1') {
  const s = createNewGame({ seed, startYear: 2023, name: 'Rendra', gender: 'L', cityId: 'jakarta' });
  s.char.age = 26;
  s.char.alive = true;
  s.char.inPrison = 0;
  s.char.skckClean = true;
  s.char.licenses.ktp = true;
  s.char.country = 'Indonesia';
  s.edu.ijazahTertinggi = 'S1';
  s.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
  s.edu.statusAktif = 'lulus';
  s.edu.majorId = 'informatika';
  s.finance.cash = 1_000_000_000;
  if (s.finance.bankAccount) s.finance.bankAccount.balance = 500_000_000;
  s.finance.bank = 500_000_000;
  s.finance.debts = [];
  s.finance.possessions = [];
  return s;
}

test('KARIR-1.1: Politik dengan kas + rekening Rp 0 ditolak tanpa utang tersembunyi', () => {
  const s = makeAdultState('k1_pol_zero');
  s.career.isPolitik = true;
  s.career.jobId = 'politisi_dprd';
  s.career.title = 'Anggota DPRD';
  ensurePoliticsState(s);
  s.finance.cash = 0;
  s.finance.bank = 0;
  if (s.finance.bankAccount) s.finance.bankAccount.balance = 0;
  s.finance.debts = [];

  const paidActions = ['blusukan', 'hadapi_netizen'];
  for (const actId of paidActions) {
    const res = runPoliticsAction(s, actId);
    assert.equal(res.ok, false, `paid politics action ${actId} must fail at Rp 0`);
  }
  assert.equal(s.finance.cash, 0, 'cash must remain 0');
  assert.equal(s.finance.debts.length, 0, 'no hidden debt should be created');
});

test('KARIR-1.2: Guard luar negeri memblokir kerja sampingan & UMKM fisik domestik Indonesia', () => {
  const abroad = makeAdultState('k1_abroad');
  abroad.char.country = 'Jepang';
  abroad.char.visaStatus = 'work_sponsored';
  abroad.char.visa = { category: 'work_sponsored', country: 'Jepang', yearsLeft: 2 };

  // Domestic part-time jobs blocked abroad
  for (const domId of ['jaga_warung', 'loper', 'jaga_fotokopi', 'jaga_warnet']) {
    const r = applyPartTimeJob(abroad, domId);
    assert.equal(r.ok, false, `${domId} must be blocked abroad`);
    assert.match(r.msg, /internasional|domestik/i);
  }

  // International part-time jobs available & scaled by livingCostMult
  const intlList = getAvailablePartTimeJobs(abroad);
  assert.ok(intlList.length >= 4);
  assert.ok(intlList.every((j) => j.isAbroadPartTime && j.livingCostMult >= 1.2));
  assert.ok(!intlList.some((j) => j.id === 'jaga_warung'));

  const okPt = applyPartTimeJob(abroad, 'abroad_pt_cafe');
  assert.equal(okPt.ok, true, okPt.msg);
  assert.equal(abroad.career.partTime.isAbroadPartTime, true);

  // Domestic physical UMKM blocked abroad
  for (const bizId of ['warung_kopi', 'kedai_kopi', 'laundry', 'bengkel', 'kelontong', 'konveksi']) {
    const r = openBusiness(abroad, bizId);
    assert.equal(r.ok, false, `${bizId} must be blocked abroad`);
    assert.match(r.msg, /Indonesia.*Agensi\/CV Jasa/i);
  }

  // Global/digital businesses allowed abroad with international labels
  const okCv = openBusiness(abroad, 'cv_jasa');
  assert.equal(okCv.ok, true, okCv.msg);
  assert.match(abroad.career.businesses[0].name, /Internasional/i);

  const okPtBiz = openBusiness(abroad, 'pt_besar');
  assert.equal(okPtBiz.ok, true, okPtBiz.msg);
  assert.match(abroad.career.businesses[1].name, /Global/i);
});

test('KARIR-1.3: Bakat/skill (getCareerTalentAndSkillBonus) & possessions tersambung ke wawancara, evaluasi, freelance & bisnis', () => {
  const low = makeAdultState('k1_tal_low');
  const high = makeAdultState('k1_tal_high');
  low.char.talents = {
    logika: { potential: 25, skill: 20, revealed: true },
    keterampilan: { potential: 25, skill: 20, revealed: true },
    sosial: { potential: 25, skill: 20, revealed: true },
    bahasa: { potential: 25, skill: 20, revealed: true },
    seni: { potential: 25, skill: 20, revealed: true },
    musik: { potential: 25, skill: 20, revealed: true },
    olahraga: { potential: 25, skill: 20, revealed: true }
  };
  low.char.hidden.atletisme = 25;
  low.char.languages = {};

  high.char.talents = {
    logika: { potential: 95, skill: 90, revealed: true },
    keterampilan: { potential: 92, skill: 88, revealed: true },
    sosial: { potential: 92, skill: 88, revealed: true },
    bahasa: { potential: 92, skill: 88, revealed: true },
    seni: { potential: 92, skill: 88, revealed: true },
    musik: { potential: 92, skill: 88, revealed: true },
    olahraga: { potential: 92, skill: 88, revealed: true }
  };
  high.char.hidden.atletisme = 92;
  high.char.languages = { inggris: 85 };
  high.finance.possessions.push({
    id: 'jas_formal', itemId: 'jas_formal', name: 'Setelan Jas Formal', category: 'fashion', isFake: false
  });

  // Check sector mappings
  for (const sector of ['swe', 'korporat', 'media', 'tni', 'hukum']) {
    const bLow = getCareerTalentAndSkillBonus(low, sector);
    const bHigh = getCareerTalentAndSkillBonus(high, sector);
    assert.ok(bHigh.chanceBonusPct >= 3 && bHigh.chanceBonusPct <= 15, `${sector} bonus pct ${bHigh.chanceBonusPct} should be in [3,15]`);
    assert.ok(bHigh.chanceBonusPct > bLow.chanceBonusPct, `${sector} high talent must beat low`);
    assert.ok(bHigh.annualPerfDelta > bLow.annualPerfDelta, `${sector} high talent must boost annual perf delta`);
    assert.ok(bHigh.gigMult > bLow.gigMult);
    assert.ok(bHigh.bizMult > bLow.bizMult);
  }

  // Interview preview & formal attire bonus (+5%)
  const estLow = estimateJobInterviewPassChance(low, 'swe');
  const estHigh = estimateJobInterviewPassChance(high, 'swe');
  assert.ok(estHigh.pct > estLow.pct);
  assert.ok(estHigh.attireBonusPct >= 5, 'formal attire should grant at least +5% interview bonus');

  const initRes = initiateJobApplication(high, 'swe');
  assert.equal(initRes.ok, true, initRes.msg);
  assert.ok(initRes.interviewPreview && initRes.interviewPreview.pct === estHigh.pct);

  // Annual work cycle uses talent annualPerfDelta
  for (const st of [low, high]) {
    st.career.jobId = 'swe';
    st.career.title = 'Software Engineer';
    st.career.sector = 'korporat';
    st.career.company = 'PT Tech';
    st.career.salary = 15_000_000;
    st.career.capaian = 60;
    st.career.performance = 60;
    st.career.workIntensity = 'standar';
    ensureWorkProgressionState(st);
  }
  runAnnualWorkCycle(low);
  runAnnualWorkCycle(high);
  assert.ok(high.career.capaian > low.career.capaian, 'high talent should yield stronger annual capaian growth');

  // Freelance gig & annual business turn run cleanly with talent synergy
  const gigRes = runFreelanceGig(high, 'fl_desain', 0.85, 2);
  assert.equal(gigRes.ok, true);
  assert.equal(openBusiness(high, 'cv_jasa').ok, true);
  const bizTurn = processAnnualBusinessesTurn(high, 2024, 'normal');
  assert.ok(bizTurn !== null);
});

test('KARIR-1.4: Efek nyata 6 sertifikasi (diklatpim, seskoad, pkpa, pilot_cpl, skk_laut, cert_it_data)', () => {
  const base = makeAdultState('k1_cert_base');
  const cert = makeAdultState('k1_cert_yes');
  cert.career.certifications = ['diklatpim', 'seskoad', 'pkpa', 'pilot_cpl', 'skk_laut', 'cert_it_data'];

  const bAsn = getCertificationCareerBonus(cert, { id: 'pns', isAsn: 'cpns', sector: 'publik', title: 'PNS' });
  assert.ok(Math.abs(bAsn.promoBonus - 0.18) < 0.001, 'diklatpim must grant +18% promo bonus for ASN');

  const bMil = getCertificationCareerBonus(cert, { id: 'tni_ad', isMil: 'TNI AD', sector: 'militer', title: 'Perwira TNI' });
  assert.ok(Math.abs(bMil.promoBonus - 0.18) < 0.001, 'seskoad must grant +18% promo bonus for TNI/Polri');

  const bLaw = getCertificationCareerBonus(cert, { id: 'advokat', sector: 'hukum', title: 'Advokat' });
  assert.ok(bLaw.chanceBonus >= 0.14 && bLaw.promoBonus >= 0.14, 'pkpa must boost hukum interview & promo');

  const bPilot = getCertificationCareerBonus(cert, { id: 'pilot', sector: 'teknik', title: 'Pilot Maskapai' });
  assert.ok(bPilot.chanceBonus >= 0.15 && bPilot.promoBonus >= 0.15, 'pilot_cpl must boost pilot interview & promo');

  const bSea = getCertificationCareerBonus(cert, { id: 'pelaut', sector: 'teknik', title: 'Mualim Kapal' });
  assert.ok(bSea.chanceBonus >= 0.15 && bSea.promoBonus >= 0.15, 'skk_laut must boost maritime interview & promo');

  const bIt = getCertificationCareerBonus(cert, { id: 'swe', sector: 'korporat', title: 'Software Engineer' });
  assert.ok(Math.abs(bIt.chanceBonus - 0.12) < 0.001, 'cert_it_data must grant +12% hire chance');
  assert.ok(Math.abs(bIt.salaryMult - 1.10) < 0.001, 'cert_it_data must grant +10% starting salary');
  assert.ok(bIt.freelanceMult > 1.0, 'cert_it_data must boost digital freelance pay');

  // Verify estimatePromoQuizPassChance reflects diklatpim
  for (const st of [base, cert]) {
    st.career.jobId = 'pns';
    st.career.isAsn = 'cpns';
    st.career.sector = 'publik';
    st.career.performance = 70;
    st.char.stats.kecerdasan = 60;
    st.char.hidden.disiplin = 60;
  }
  const pBase = estimatePromoQuizPassChance(base);
  const pCert = estimatePromoQuizPassChance(cert);
  assert.ok(pCert.certBonusPct === 18);
  assert.ok(pCert.pct > pBase.pct, 'diklatpim should increase promo quiz pass estimate');

  // Verify cert_it_data raises actual starting salary in finalizeJobApplication
  const noIt = makeAdultState('k1_sal_noit');
  const withIt = makeAdultState('k1_sal_it');
  withIt.career.certifications = ['cert_it_data'];
  for (const st of [noIt, withIt]) {
    st.char.stats.kecerdasan = 95;
    st.char.hidden.disiplin = 95;
    st.char.languages = { inggris: 90 };
    st.edu.institusi = { tier: 1, name: 'ITB' };
  }
  const hNo = finalizeJobApplication(noIt, 'swe', true);
  const hYes = finalizeJobApplication(withIt, 'swe', true);
  if (hNo.ok && hYes.ok) {
    assert.ok(withIt.career.salary > noIt.career.salary, `cert_it_data should boost starting salary (${withIt.career.salary} vs ${noIt.career.salary})`);
  }
});

test('KARIR-1.5: Dual promotion (initiatePromotion vs attemptTierPromotion) tersinkronisasi penuh', () => {
  const s = makeAdultState('k1_promo_sync');
  s.career.jobId = 'admin_swasta';
  s.career.title = 'Staf Administrasi';
  s.career.sector = 'korporat';
  s.career.company = 'PT Karya Mandiri';
  s.career.salary = 6_000_000;
  s.career.ladder = ['Staf Administrasi', 'Admin Senior', 'Supervisor Admin'];
  s.career.promoRules = [{ minYears: 2 }, { minYears: 2 }];
  s.career.yearsInLevel = 3;
  s.career.yearsAtLevel = 3;
  s.career.performance = 85;
  s.career.capaian = 85;
  s.career.pengaruh = 65;
  s.career.integritas = 75;
  s.career.spCount = 2;
  ensureWorkProgressionState(s);

  // SP2 blocks both overview & initiatePromotion
  assert.equal(getPromotionOverview(s).canPromote, false);
  assert.equal(initiatePromotion(s).ok, false);

  // Remove SP2 -> attemptTierPromotion consumes BOTH promoUsed and quotas.promo
  s.career.spCount = 0;
  s.career.spKantor = 0;
  const tp = attemptTierPromotion(s);
  assert.equal(tp.ok, true);
  assert.equal(s.career.promoUsed, true);
  assert.equal(s.quotas.promo, 1);
  assert.equal(initiatePromotion(s).ok, false, 'initiatePromotion must respect attemptTierPromotion quota');

  // Conversely, resolvePromotionQuiz also marks career.promoUsed = true
  const s2 = makeAdultState('k1_promo_sync_2');
  s2.career.jobId = 'admin_swasta';
  s2.career.ladder = ['Staf Administrasi', 'Admin Senior'];
  s2.career.salary = 6_000_000;
  s2.career.performance = 85;
  ensureWorkProgressionState(s2);
  resolvePromotionQuiz(s2, 2);
  assert.equal(s2.quotas.promo, 1);
  assert.equal(s2.career.promoUsed, true);
  assert.equal(attemptTierPromotion(s2).ok, false, 'attemptTierPromotion must respect resolvePromotionQuiz quota');
});

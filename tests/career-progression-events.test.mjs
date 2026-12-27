import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame, createInitialState, applyStartingStage } from '../engine/state.js?v=v45';
import { ADULT_JOBS, STATE_TRACKS } from '../data/career-assets-data.js?v=v45';
import { ABROAD_JOBS } from '../data/abroad-jobs-data.js?v=v45';
import { ABROAD_COUNTRIES } from '../data/visa-rules-data.js?v=v45';
import {
  CAREER_ARCHETYPES, JOB_ARCHETYPE_MAP, resolveJobArchetype,
  PROFESSION_ACTIONS
} from '../data/career-progression-data.js?v=v45';
import {
  ABROAD_COUNTRY_SITUATIONS, WORK_DELAYED_CALLBACKS, WORK_CHALLENGES
} from '../data/work-events-data.js?v=v45';
import {
  ensureWorkProgressionState, syncCareerOnJobStart, setWorkIntensity,
  getProfessionActionsForState, runProfessionAction, getPromotionOverview,
  attemptTierPromotion, issueWorkWarning, runCompensationReview,
  rollPoachOffer, respondPoachOffer, interactWorkColleague,
  rollWorkSituation, resolveWorkSituation, rollWorkChallenge,
  advanceWorkChallengeStage, processWorkDelayedEffects, runAnnualWorkCycle
} from '../engine/work-events-engine.js?v=v45';
import { generateCoworkers, workAction } from '../engine/career-assets-engine.js?v=v45';
import { setActiveVisa } from '../engine/abroad-engine.js?v=v45';
import { ensurePhoneState } from '../engine/phone-engine.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';

function makeEmployedAdult({ jobId = 'swe', company = 'PT Teknologi Digital Indonesia', salary = 12000000, isAsn = null, isMil = null, isAbroadJob = false, country = 'Indonesia' } = {}) {
  const s = createNewGame({ name: 'Bima', gender: 'L', cityId: 'jakarta', strata: 'menengah', seed: 4242 });
  s.char.age = 24;
  s.char.country = country;
  s.edu.ijazahTertinggi = 'S1';
  s.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
  s.career.jobId = jobId;
  s.career.title = isAsn ? 'Penata Muda' : isMil ? 'Bintara' : 'Junior Software Engineer';
  s.career.company = company;
  s.career.sector = isAsn ? 'publik' : isMil ? 'publik' : 'korporat';
  s.career.salary = salary;
  s.career.years = 1;
  s.career.isAsn = isAsn;
  s.career.isMil = isMil;
  s.career.isAbroadJob = isAbroadJob;
  s.career.abroadCountry = isAbroadJob ? country : null;
  s.career.coworkers = generateCoworkers(s, company, Boolean(isMil), { isAbroadJob, country });
  syncCareerOnJobStart(s, { startLevel: 1 });
  return s;
}

// =====================================================================
// BAGIAN A: PILIHAN TITIK MULAI KEHIDUPAN
// =====================================================================

test('Part A: default createNewGame() / createInitialState() tetap 100% mulai dari Lahir (0 th)', () => {
  const s1 = createNewGame({ name: 'Ardi', seed: 101 });
  const s2 = createInitialState({ name: 'Ardi', seed: 101 });
  assert.equal(s1.char.age, 0);
  assert.equal(s2.char.age, 0);
  assert.equal(s1.edu.ijazahTertinggi, 'Belum Ada');
  assert.equal(s1.modalQueue.length, 0);
});

test('Part A: applyStartingStage sd (6 th), smp (12 th), sma (15 th) sinkronkan usia keluarga, ijazah, TKA, dan modal', () => {
  const base = createNewGame({ name: 'Nadia', gender: 'P', cityId: 'bandung', seed: 777 });
  const dadBaseAge = base.npcs.find((n) => n.id === 'npc_ayah')?.age;
  const momBaseAge = base.npcs.find((n) => n.id === 'npc_ibu')?.age;

  // SD (6 th)
  const sSd = createNewGame({ name: 'Nadia', gender: 'P', cityId: 'bandung', seed: 777, startStage: 'sd' });
  assert.equal(sSd.char.age, 6);
  assert.equal(sSd.char.originCityId, 'bandung');
  assert.equal(sSd.char.livingWithParents, true);
  if (dadBaseAge) assert.equal(sSd.npcs.find((n) => n.id === 'npc_ayah').age, dadBaseAge + 6);
  if (momBaseAge) assert.equal(sSd.npcs.find((n) => n.id === 'npc_ibu').age, momBaseAge + 6);
  assert.equal(sSd.modalQueue[0]?.type, 'edu_transition');
  assert.equal(sSd.modalQueue[0]?.nextLevel, 'SD');

  // SMP (12 th)
  const sSmp = createNewGame({ name: 'Nadia', gender: 'P', cityId: 'bandung', seed: 777, startStage: 'smp' });
  assert.equal(sSmp.char.age, 12);
  assert.equal(sSmp.edu.ijazahTertinggi, 'SD');
  assert.equal(sSmp.edu.degreeHistory.length, 1);
  assert.equal(sSmp.edu.degreeHistory[0].level, 'SD');
  assert.equal(sSmp.modalQueue[0]?.type, 'edu_transition');
  assert.equal(sSmp.modalQueue[0]?.nextLevel, 'SMP');

  // SMA (15 th)
  const sSma = createNewGame({ name: 'Nadia', gender: 'P', cityId: 'bandung', seed: 777, startStage: 'sma' });
  assert.equal(sSma.char.age, 15);
  assert.equal(sSma.edu.ijazahTertinggi, 'SMP');
  assert.equal(sSma.edu.degreeHistory.length, 2);
  assert.deepEqual(sSma.edu.degreeHistory.map((d) => d.level), ['SD', 'SMP']);
  assert.ok(sSma.edu.tkaScore >= 55 && sSma.edu.tkaScore <= 96, `tkaScore=${sSma.edu.tkaScore}`);
  assert.ok(sSma.finance.bankAccount?.balance > 0, 'SimPel tabungan pelajar harus terisi');
  assert.equal(sSma.modalQueue[0]?.type, 'edu_transition');
  assert.equal(sSma.modalQueue[0]?.nextLevel, 'SMA');
  if (momBaseAge) assert.equal(sSma.npcs.find((n) => n.id === 'npc_ibu').age, momBaseAge + 15);
});

// =====================================================================
// BAGIAN B: 5 ARKETIPE, AKSI PROFESI, PROMOSI, KOMPENSASI, SP, BAJAK, EVENT
// =====================================================================

test('Part B: Semua 53 pekerjaan (ADULT_JOBS, STATE_TRACKS, ABROAD_JOBS) terpetakan ke 5 arketipe & 17 negara LN punya skenario', () => {
  const allJobs = [...ADULT_JOBS, ...STATE_TRACKS, ...ABROAD_JOBS];
  for (const job of allJobs) {
    const archId = JOB_ARCHETYPE_MAP[job.id] || resolveJobArchetype(job);
    assert.ok(CAREER_ARCHETYPES[archId], `Job ${job.id} harus terpetakan ke arketipe valid`);
    const tierCount = CAREER_ARCHETYPES[archId].tiers.length;
    assert.ok(tierCount >= 5 && tierCount <= 7, `Arketipe ${archId} harus punya 5-7 tingkat`);
  }

  const allCountries = ABROAD_COUNTRIES.map((c) => c.id);
  assert.equal(allCountries.length, 17, 'Harus ada 17 negara tujuan LN');
  for (const cid of allCountries) {
    assert.ok(ABROAD_COUNTRY_SITUATIONS[cid], `Negara LN ${cid} wajib punya skenario Situasi Lapangan khas`);
  }
});

test('Part B: Aksi Profesi spesifik sektor (kuota maks 2x/th) dan Ritme Kerja berjalan bersih', () => {
  const s = makeEmployedAdult({ jobId: 'swe' });
  const acts = getProfessionActionsForState(s);
  assert.equal(acts.length, 4);

  const r1 = runProfessionAction(s, acts[0].id);
  assert.equal(r1.ok, true);
  assert.equal(s.career.actionQuota, 1);

  const r2 = runProfessionAction(s, acts[1].id);
  assert.equal(r2.ok, true);
  assert.equal(s.career.actionQuota, 0);

  const r3 = runProfessionAction(s, acts[2].id);
  assert.equal(r3.ok, false, 'Aksi ke-3 di tahun yang sama harus ditolak');

  const modeRes = setWorkIntensity(s, 'ambisius');
  assert.equal(modeRes.ok, true);
  assert.equal(s.career.workIntensity, 'ambisius');
});

test('Part B: Promosi bertahap, syarat SP2 blokir, dan Portofolio Industri tetap melekat saat resign', () => {
  const s = makeEmployedAdult({ jobId: 'admin_swasta', company: 'PT Karya Mandiri', salary: 7000000 });
  s.career.yearsInLevel = 2;
  s.career.yearsAtLevel = 2;
  s.career.capaian = 88;
  s.career.performance = 88;
  s.career.pengaruh = 65;
  s.career.integritas = 75;
  s.career.meritToken = true;
  s.career.industryReputation = 42;

  const ov = getPromotionOverview(s);
  assert.equal(ov.canPromote, true);

  const promoRes = attemptTierPromotion(s);
  assert.equal(promoRes.ok, true);
  assert.equal(promoRes.promoted, true);
  assert.equal(s.career.level, 2);
  assert.ok(s.career.salary > 7000000);
  const repAfterPromo = s.career.industryReputation;
  assert.ok(repAfterPromo > 42);

  // Resign tidak boleh menghapus industryReputation!
  const resignRes = workAction(s, 'resign');
  assert.equal(resignRes.ok, true);
  assert.equal(s.career.jobId, null);
  assert.equal(s.career.industryReputation, repAfterPromo, 'Portofolio Industri wajib tetap melekat saat resign');
});

test('Part B: Tinjau Kompensasi hanya non-ASN/non-TNI (1x/th) & SP1->SP2->SP3 memicu PHK + grace_period LN', () => {
  const sAsn = makeEmployedAdult({ jobId: 'cpns', isAsn: 'cpns', company: 'Pemda' });
  const asnComp = runCompensationReview(sAsn, 'konservatif');
  assert.equal(asnComp.ok, false, 'ASN tidak boleh memakai Tinjau Kompensasi bebas');

  const sCorp = makeEmployedAdult({ jobId: 'abroad_swe', isAbroadJob: true, country: 'Jepang', salary: 35000000 });
  setActiveVisa(sCorp, {
    code: 'Engineer Visa',
    label: 'Visa Kerja Jepang',
    category: 'work_sponsored',
    country: 'Jepang',
    yearsLeft: 0,
    sponsorCompany: 'Tokyo Tech KK'
  });
  sCorp.career.capaian = 92;
  sCorp.career.performance = 92;
  sCorp.career.meritToken = true;
  const comp1 = runCompensationReview(sCorp, 'konservatif');
  assert.equal(comp1.ok, true);
  const comp2 = runCompensationReview(sCorp, 'kompetitif');
  assert.equal(comp2.ok, false, 'Tinjau Kompensasi dibatasi 1x per tahun');

  // SP1 -> SP2 -> SP3 (PHK + grace_period 1 th untuk visa sponsor kerja LN)
  const w1 = issueWorkWarning(sCorp, 1, 'Terlambat berulang');
  assert.equal(w1.spCount, 1);
  assert.equal(w1.fired, false);
  const w2 = issueWorkWarning(sCorp, 1, 'Target tidak tercapai');
  assert.equal(w2.spCount, 2);
  assert.equal(w2.fired, false);
  const w3 = issueWorkWarning(sCorp, 1, 'Pelanggaran berat');
  assert.equal(w3.fired, true);
  assert.equal(sCorp.career.jobId, null);
  assert.equal(sCorp.char.visa?.category, 'grace_period');
  assert.equal(sCorp.char.visa?.yearsLeft, 1);
});

test('Part B: Bajak Talenta menaikkan gaji 20-35% dan Lingkaran Kerja tetap selektif (tidak auto masuk state.npcs)', () => {
  const s = makeEmployedAdult({ jobId: 'bumn', company: 'BUMN Persero', salary: 14000000 });
  const initialNpcCount = s.npcs.length;

  // Pastikan coworker TIDAK otomatis berada di state.npcs
  for (const cw of s.career.coworkers) {
    assert.equal(s.npcs.some((n) => n.id === cw.id), false, 'Lingkaran Kerja tidak boleh otomatis masuk state.npcs');
  }
  // Interaksi kantor tidak memasukkan coworker ke state.npcs
  const cw0 = s.career.coworkers[0];
  const rInt = interactWorkColleague(s, cw0.id, 'kolaborasi');
  assert.equal(rInt.ok, true);
  assert.equal(s.npcs.length, initialNpcCount);

  // Bajak Talenta
  s.career.level = 2;
  s.career.levelIndex = 1;
  s.career.capaian = 84;
  s.career.industryReputation = 55;
  const offer = rollPoachOffer(s, { force: true });
  assert.ok(offer, 'Tawaran Bajak Talenta harus muncul');
  assert.ok(offer.salary >= Math.round(14000000 * 1.2) && offer.salary <= Math.round(14000000 * 1.35));

  const acc = respondPoachOffer(s, true);
  assert.equal(acc.ok, true);
  assert.equal(s.career.company, offer.company);
  assert.equal(s.career.salary, offer.salary);
});

test('Part B: Situasi Lapangan menjadwalkan delayedQueue lintas tahun + ChatAja, dan Tantangan Utama 3 tahap', () => {
  const s = makeEmployedAdult({ jobId: 'admin_swasta', company: 'PT Karya Mandiri', salary: 9000000 });
  // Beri HP aktif di possessions agar syncPhoneOwnership mengaktifkan akses ChatAja
  if (!Array.isArray(s.finance.possessions)) s.finance.possessions = [];
  s.finance.possessions.push({
    id: 'pos_hp_test',
    itemId: 'hp_entry_infinix',
    name: 'HP Android Entry',
    category: 'electronics',
    isPhone: true,
    tier: 'entry',
    os: 'android',
    brand: 'Infinix',
    condition: 100
  });
  ensurePhoneState(s);

  // Paksa situasi korporat pertama yang punya efek delayed (sit_corp_selisih -> choice 0)
  s.career.pendingSituation = {
    id: 'sit_corp_selisih',
    title: 'Selisih Laporan Kuartalan',
    body: 'Tes',
    choices: [{ idx: 0, label: 'Laporkan resmi' }]
  };
  const sitRes = resolveWorkSituation(s, 0);
  assert.equal(sitRes.ok, true);
  assert.equal(sitRes.scheduledDelayed, true);
  assert.ok(s.delayedQueue.some((d) => d.kind === 'work_callback' && d.callbackId === 'cb_work_audit_honest'));

  // Majukan usia 1 tahun dan proses callback lintas tahun -> ChatAja terisi!
  s.char.age += 1;
  const firedCbs = processWorkDelayedEffects(s);
  assert.equal(firedCbs.length, 1);
  assert.equal(firedCbs[0].callbackId, 'cb_work_audit_honest');
  assert.equal(s.career.meritToken, true);
  assert.ok(s.phone.messages.some((m) => m.kind === 'work_followup' && m.callbackId === 'cb_work_audit_honest'));

  // Tantangan Utama 3 tahap (pilih opsi skor 3 di semua tahap -> skor 9 = CEMERLANG)
  const ch = rollWorkChallenge(s, { force: true });
  assert.ok(ch);
  const st1 = advanceWorkChallengeStage(s, 0);
  assert.equal(st1.done, false);
  const st2 = advanceWorkChallengeStage(s, 0);
  assert.equal(st2.done, false);
  const st3 = advanceWorkChallengeStage(s, 0);
  assert.equal(st3.done, true);
  assert.equal(st3.score, 9);
  assert.equal(st3.grade, 'CEMERLANG');

  // Pastikan siklus tahunan terintegrasi aman dalam advanceTurn
  const resTurn = runAnnualWorkCycle(s);
  assert.equal(resTurn.evaluated, true);
  assert.equal(s.career.actionQuota, 2);
  assert.equal(s.career.compReviewUsed, false);
});

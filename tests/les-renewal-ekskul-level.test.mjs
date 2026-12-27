import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createNewGame } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';
import { EKSKUL_CATALOG, EKSKUL_LEVEL_TIERS, getEkskulLevelMeta } from '../data/education-data.js?v=v45';
import {
  enrollInstitution, actionJoinEkskul, actionTrainEkskul,
  resolveQuizResult, actionRequestDropOut, startGapYear, actionCutiKuliah,
  applyEkskulRenewalChoice, getAvailableEkskulForState
} from '../engine/education-engine.js?v=v45';
import {
  getAvailableItemsInCategory, enrollLesProgram,
  buildAnnualLesRenewalCandidates, renewLesProgramsBatch, dismissAnnualLesRenewal
} from '../engine/les-engine.js?v=v45';

function makeStudent(age = 13, stage = 'SMP/MTs', grade = 1) {
  const s = createNewGame({
    name: 'Aulia Putri',
    gender: 'P',
    birthYear: 2005,
    cityId: 'bandung',
    religion: 'Islam',
    skinTone: 2,
    hairStyle: 1,
    hairColor: 0,
    seed: 20260410
  });
  s.char.age = age;
  s.char.stats.kecerdasan = 75;
  s.char.stats.popularitas = 65;
  s.char.stats.kesehatan = 85;
  s.char.stats.kebahagiaan = 80;
  s.char.hidden.atletisme = 75;
  s.edu.popularitas = 75;
  s.finance.cash = 15000000;
  s.edu.statusAktif = stage === 'Kuliah' ? 'aktif_kuliah' : 'aktif_sekolah';
  s.edu.jenjangAktif = stage;
  s.edu.kelasAtauSemester = grade;
  s.edu.maxKelas = stage === 'SD/MI' ? 6 : stage === 'Kuliah' ? 8 : 3;
  s.edu.studyYear = grade;
  s.edu.maxStudyYears = stage === 'SD/MI' ? 6 : stage === 'Kuliah' ? 4 : 3;
  s.edu.ekskulAktif = [];
  s.edu.ekskulLevels = {};
  return s;
}

test('Ekskul catalog is fully separated with zero slashes in names, labels, and roles', () => {
  assert.ok(EKSKUL_CATALOG.length >= 18, `Expected separated ekskul entries, got ${EKSKUL_CATALOG.length}`);
  for (const ex of EKSKUL_CATALOG) {
    assert.ok(!ex.name.includes('/'), `Ekskul title must not contain "/": ${ex.name}`);
  }
  for (const tier of EKSKUL_LEVEL_TIERS) {
    assert.ok(!tier.label.includes('/'), `Tier label must not contain "/": ${tier.label}`);
    assert.ok(!tier.jabatan.includes('/'), `Tier jabatan must not contain "/": ${tier.jabatan}`);
  }
  const ids = new Set(EKSKUL_CATALOG.map((e) => e.id));
  for (const expected of ['osis', 'bem', 'futsal', 'basket', 'bulutangkis', 'band', 'paduan_suara', 'gamelan', 'kir', 'klub_sains', 'komputer', 'robotika', 'jurnalistik', 'fotografi', 'pmr', 'mapala', 'rohis', 'pramuka']) {
    assert.ok(ids.has(expected), `Missing separated ekskul id: ${expected}`);
  }
});

test('Graduating school/college, DO, gap year, cuti, and migrateState all clear active Ekskul while keeping saved levels', () => {
  // 1. Graduating SMA clears Pramuka but preserves its level in edu.ekskulLevels
  const sma = makeStudent(17, 'SMA/MA', 3);
  const joinRes = actionJoinEkskul(sma, 'pramuka');
  assert.equal(joinRes.ok, true);
  actionTrainEkskul(sma, 'pramuka');
  actionTrainEkskul(sma, 'pramuka');
  const savedXpBeforeGrad = sma.edu.ekskulLevels.pramuka.xp;
  assert.ok(savedXpBeforeGrad > 0);

  const grad = resolveQuizResult(sma, 90, true);
  assert.ok(grad, 'Graduation result should be returned');
  assert.equal(sma.edu.ekskulAktif.length, 0, 'Active Ekskul must be cleared upon SMA graduation');
  assert.equal(sma.edu.statusAktif, 'lulus_tamat', 'Status should be lulus_tamat immediately after graduation');
  assert.equal(sma.edu.ekskulLevels.pramuka.xp, savedXpBeforeGrad, 'Saved Ekskul XP must persist after graduation');

  // 2. Graduating SMP clears active Ekskul
  const smp = makeStudent(14, 'SMP/MTs', 3);
  actionJoinEkskul(smp, 'futsal');
  assert.equal(smp.edu.ekskulAktif.length, 1);
  resolveQuizResult(smp, 88, true);
  assert.equal(smp.edu.ekskulAktif.length, 0, 'Active Ekskul must be cleared upon SMP graduation');

  // 3. Graduating Kuliah clears active UKM
  const uni = makeStudent(21, 'Kuliah', 8);
  uni.edu.studyYear = 4;
  uni.edu.maxStudyYears = 4;
  uni.edu.programKuliah = { id: 's1', name: 'S1', durationYears: 4, ijazah: 'S1' };
  actionJoinEkskul(uni, 'bem');
  assert.equal(uni.edu.ekskulAktif.length, 1);
  resolveQuizResult(uni, 90, true);
  assert.equal(uni.edu.ekskulAktif.length, 0, 'Active UKM must be cleared upon Kuliah graduation');

  // 4. Drop out, gap year, and cuti kuliah clear active Ekskul
  const doStu = makeStudent(16, 'SMA/MA', 2);
  actionJoinEkskul(doStu, 'band');
  actionRequestDropOut(doStu);
  assert.equal(doStu.edu.ekskulAktif.length, 0);

  const gapStu = makeStudent(18, 'SMA/MA', 3);
  actionJoinEkskul(gapStu, 'basket');
  startGapYear(gapStu);
  assert.equal(gapStu.edu.ekskulAktif.length, 0);

  const cutiStu = makeStudent(19, 'Kuliah', 3);
  actionJoinEkskul(cutiStu, 'mapala');
  actionCutiKuliah(cutiStu);
  assert.equal(cutiStu.edu.ekskulAktif.length, 0);

  // 5. Old graduated save carrying stale Pramuka is cleaned automatically by migrateState
  const legacyGrad = makeStudent(24, 'SMA/MA', 3);
  legacyGrad.edu.statusAktif = 'lulus_tamat';
  legacyGrad.edu.ekskulAktif = [{ id: 'pramuka', name: 'Pramuka', jabatan: 'Anggota', performa: 80, tahunAktif: 5 }];
  const migrated = migrateState(legacyGrad);
  assert.equal(migrated.edu.ekskulAktif.length, 0, 'migrateState must strip stale Ekskul from graduated saves');
  assert.ok(migrated.edu.ekskulLevels.pramuka.xp > 0, 'migrateState should preserve earned XP in ekskulLevels');
});

test('Per-Ekskul level progression rises via training & annual turns, and persists across switches', () => {
  const s = makeStudent(13, 'SMP/MTs', 1);
  actionJoinEkskul(s, 'pramuka');
  assert.equal(s.edu.ekskulAktif[0].level, 1);

  // Train across simulated years until Level 2 (>= 100 XP)
  let guard = 0;
  while (s.edu.ekskulAktif[0].level < 2 && guard < 10) {
    s.quotas.edu = {};
    const res = actionTrainEkskul(s, 'pramuka');
    assert.equal(res.ok, true);
    guard += 1;
  }
  assert.ok(s.edu.ekskulAktif[0].level >= 2, 'Ekskul should level up from training XP');
  const pramukaXp = s.edu.ekskulAktif[0].xp;
  const pramukaLvl = s.edu.ekskulAktif[0].level;

  // Switch to Futsal -> starts at Lv 1, Pramuka XP stays stored
  const sw = applyEkskulRenewalChoice(s, 'switch', ['futsal']);
  assert.equal(sw.ok, true);
  assert.equal(s.edu.ekskulAktif.length, 1);
  assert.equal(s.edu.ekskulAktif[0].id, 'futsal');
  assert.equal(s.edu.ekskulAktif[0].level, 1);
  assert.equal(s.edu.ekskulLevels.pramuka.xp, pramukaXp);

  // Switch back to Pramuka -> restores saved level & XP!
  const swBack = applyEkskulRenewalChoice(s, 'switch', ['pramuka']);
  assert.equal(swBack.ok, true);
  assert.equal(s.edu.ekskulAktif[0].id, 'pramuka');
  assert.equal(s.edu.ekskulAktif[0].level, pramukaLvl);
  assert.equal(s.edu.ekskulAktif[0].xp, pramukaXp);
});

test('Annual school turn queues ekskul_renewal prompt with keep/switch/quit choices and awards annual XP', () => {
  const s = makeStudent(13, 'SMP/MTs', 1);
  actionJoinEkskul(s, 'robotika');
  const xpBefore = s.edu.ekskulAktif[0].xp;

  advanceTurn(s);

  assert.equal(s.edu.ekskulAktif.length, 1);
  assert.equal(s.edu.ekskulAktif[0].tahunAktif, 2);
  assert.ok(s.edu.ekskulAktif[0].xp > xpBefore, 'Annual active year should grant Ekskul XP');
  assert.ok(
    s.modalQueue.some((m) => m?.type === 'ekskul_renewal'),
    'Non-final school turn with active Ekskul should queue ekskul_renewal modal'
  );

  // Choosing keep keeps club active
  const keepRes = applyEkskulRenewalChoice(s, 'keep');
  assert.equal(keepRes.ok, true);
  assert.equal(s.edu.ekskulAktif.length, 1);

  // Choosing quit clears active clubs while preserving level
  const quitRes = applyEkskulRenewalChoice(s, 'quit');
  assert.equal(quitRes.ok, true);
  assert.equal(s.edu.ekskulAktif.length, 0);
  assert.ok(s.edu.ekskulLevels.robotika.xp > xpBefore);
});

test('Unified annual Les renewal captures previous year Les, queues single les_renewal modal, and renews checked items in one payment', () => {
  const s = makeStudent(13, 'SMP/MTs', 1);
  s.char.age = 17; // Adult buyer so self-pay needs no parental permission RNG
  s.edu.jenjangAktif = 'SMA/MA';
  s.edu.kelasAtauSemester = 1;
  s.edu.studyYear = 1;
  s.edu.maxStudyYears = 3;
  s.finance.cash = 80000000;

  // Enroll 3 distinct Les/Kursus programs (Bimbel + Musik with venue + Bela Diri)
  const bimbel = getAvailableItemsInCategory(s, 'bimbel').find((x) => !x.hasModes);
  const musik = getAvailableItemsInCategory(s, 'musik')[0];
  const venue = musik.venues[1];
  const martial = getAvailableItemsInCategory(s, 'bela_diri')[0];

  assert.equal(enrollLesProgram(s, bimbel, { mode: 'self', selfAmount: bimbel.finalPrice }).ok, true);
  assert.equal(enrollLesProgram(s, { ...musik, venueName: venue.name, finalPrice: venue.finalPrice }, { mode: 'self', selfAmount: venue.finalPrice }).ok, true);
  assert.equal(enrollLesProgram(s, martial, { mode: 'self', selfAmount: martial.finalPrice }).ok, true);
  assert.equal(s.edu.lesAktif.length, 3);

  advanceTurn(s);

  // After advanceTurn: lesAktif expired (preserving existing contract), lastYearLes saved, and single les_renewal modal queued!
  assert.equal(s.edu.lesAktif.length, 0);
  assert.equal(s.edu.lastYearLes.length, 3);
  assert.ok(s.modalQueue.some((m) => m?.type === 'les_renewal'), 'advanceTurn must queue unified les_renewal modal');

  const candidates = buildAnnualLesRenewalCandidates(s);
  assert.equal(candidates.length, 3, 'All 3 previous-year Les should resolve as renewal candidates');
  const musicCand = candidates.find((c) => c.catId === 'musik');
  assert.equal(musicCand.spec.venueName, venue.name, 'Music renewal candidate must preserve previous venue');

  // If cash is insufficient, renewal fails cleanly WITHOUT wiping lastYearLes so player can uncheck & retry
  const savedCash = s.finance.cash;
  s.finance.cash = 1000;
  const failRes = renewLesProgramsBatch(s, candidates, { mode: 'self', selfAmount: 99999999 });
  assert.equal(failRes.ok, false);
  assert.equal(s.edu.lastYearLes.length, 3, 'Failed payment must preserve lastYearLes for retry');
  s.finance.cash = savedCash;

  // Uncheck 1 item and renew the remaining 2 in ONE unified batch payment
  const chosen = candidates.slice(0, 2);
  const expectedTotal = chosen.reduce((acc, c) => acc + c.finalPrice, 0);
  const cashBefore = s.finance.cash;
  const res = renewLesProgramsBatch(s, chosen, { mode: 'self', selfAmount: expectedTotal });
  assert.equal(res.ok, true);
  assert.equal(res.count, 2);
  assert.equal(res.totalCost, expectedTotal);
  assert.equal(s.finance.cash, cashBefore - expectedTotal);
  assert.equal(s.edu.lesAktif.length, 2);
  assert.equal(s.edu.lastYearLes.length, 0);

  // Dismiss helper works cleanly
  s.edu.lastYearLes = [{ id: bimbel.id, catId: 'bimbel' }];
  dismissAnnualLesRenewal(s);
  assert.equal(s.edu.lastYearLes.length, 0);
});

test('UI files wire les_renewal, ekskul_renewal, and slash-free Ekskul labels cleanly', () => {
  const modalsSrc = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  const tabsSrc = fs.readFileSync(new URL('../ui/screens/tabs.js', import.meta.url), 'utf8');
  const lesTabSrc = fs.readFileSync(new URL('../ui/screens/les-tab.js', import.meta.url), 'utf8');
  const profSrc = fs.readFileSync(new URL('../ui/profile-modal.js', import.meta.url), 'utf8');

  assert.ok(modalsSrc.includes("modal.type === 'les_renewal'"));
  assert.ok(modalsSrc.includes("modal.type === 'ekskul_renewal'"));
  assert.ok(lesTabSrc.includes('btn-open-les-renewal'));
  assert.ok(!tabsSrc.includes('Daftar Ekskul / UKM'), 'Ekskul section header must not contain "/"');
  assert.ok(tabsSrc.includes('getEkskulLevelMeta'));
  assert.ok(profSrc.includes('Riwayat Level Ekskul'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewGame } from '../engine/state.js?v=v45';
import {
  advanceTurn,
  PROGRESSIVE_UNLOCK_MILESTONES,
  getFeatureUnlockFlags
} from '../engine/time-loop.js?v=v45';
import {
  estimateBookQuizPassChance,
  autoResolveBookQuiz,
  completeBookQuiz
} from '../engine/activity-engine.js?v=v45';
import {
  estimateJobInterviewPassChance,
  autoResolveJobInterview,
  estimatePromoQuizPassChance,
  autoResolvePromotionQuiz,
  finalizeJobApplication,
  resolvePromotionQuiz
} from '../engine/career-assets-engine.js?v=v45';
import { BOOK_CATALOG } from '../data/activities-data.js?v=v45';

function makeState(age = 0, seed = 2027) {
  const s = createNewGame({
    name: 'Raka Mahendra',
    gender: 'L',
    birthYear: 2002,
    cityId: 'jakarta',
    religion: 'Islam',
    strata: 'menengah',
    mode: 'santai',
    seed
  });
  s.char.age = age;
  return s;
}

test('Sprint 2.1: Progressive unlock flags scale cleanly across ages 0-5, 6, 10, 13, and 18', () => {
  assert.deepEqual(PROGRESSIVE_UNLOCK_MILESTONES.map((m) => m.age), [6, 10, 13, 18]);

  const u3 = getFeatureUnlockFlags(3);
  assert.equal(u3.isEarlyChild, true);
  assert.equal(u3.schoolAndSchedule, false);
  assert.equal(u3.phoneAndChat, false);
  assert.equal(u3.medsosAndRomance, false);
  assert.equal(u3.adultFinanceAndCareer, false);

  const u6 = getFeatureUnlockFlags(6);
  assert.equal(u6.isEarlyChild, false);
  assert.equal(u6.schoolAndSchedule, true);
  assert.equal(u6.phoneAndChat, false);

  const u10 = getFeatureUnlockFlags(10);
  assert.equal(u10.phoneAndChat, true);
  assert.equal(u10.medsosAndRomance, false);

  const u13 = getFeatureUnlockFlags(13);
  assert.equal(u13.medsosAndRomance, true);
  assert.equal(u13.adultFinanceAndCareer, false);

  const u18 = getFeatureUnlockFlags(18);
  assert.equal(u18.adultFinanceAndCareer, true);
});

test('Sprint 2.2: advanceTurn records concise 1-line Fitur Baru Terbuka notice at ages 6, 10, 13, 18 without modal spam', () => {
  for (const targetAge of [6, 10, 13, 18]) {
    const s = makeState(targetAge - 1, 900 + targetAge);
    s.modalQueue = [];
    advanceTurn(s);
    assert.equal(s.char.age, targetAge);
    assert.ok(s.meta.lastUnlockNotice, `Age ${targetAge} should set lastUnlockNotice`);
    assert.equal(s.meta.lastUnlockNotice.age, targetAge);

    const latestEntries = s.journal[s.journal.length - 1]?.entries || [];
    assert.ok(
      latestEntries.some((e) => String(e.text).includes('Fitur Baru Terbuka:')),
      `Age ${targetAge} journal should contain 1-line Fitur Baru Terbuka note`
    );

    // Ensure no custom unlock popup modal was injected
    assert.equal(
      s.modalQueue.some((m) => String(m.type || '').includes('unlock')),
      false,
      'Unlock notice must not spam modalQueue'
    );

    // Advancing past milestone clears lastUnlockNotice
    s.modalQueue = [];
    advanceTurn(s);
    assert.equal(s.meta.lastUnlockNotice, null, `Non-milestone age ${targetAge + 1} should clear lastUnlockNotice`);
  }
});

test('Sprint 2.3: Book quiz auto-resolve scales transparently with stats and preserves manual play bonus', () => {
  const nonFiction = BOOK_CATALOG.find((b) => b.genre === 'non_fiksi' && b.quiz?.length);
  assert.ok(nonFiction, 'Need a non-fiction book with quiz');

  const low = makeState(16, 101);
  low.char.stats.kecerdasan = 25;
  low.char.hidden.disiplin = 25;
  low.edu.statusAktif = 'aktif_sekolah';
  low.edu.nilaiRapor = 45;

  const high = makeState(16, 101);
  high.char.stats.kecerdasan = 92;
  high.char.hidden.disiplin = 90;
  high.edu.statusAktif = 'aktif_sekolah';
  high.edu.nilaiRapor = 94;

  const lowEst = estimateBookQuizPassChance(low, nonFiction.id);
  const highEst = estimateBookQuizPassChance(high, nonFiction.id);
  assert.ok(highEst.pct > lowEst.pct + 25, `High stat estimate (${highEst.pct}%) should significantly beat low (${lowEst.pct}%)`);

  const autoRes = autoResolveBookQuiz(high, nonFiction.id, 'Perpustakaan');
  assert.equal(autoRes.ok, true);
  assert.equal(autoRes.autoResolved, true);
  assert.equal(autoRes.chancePct, highEst.pct);
  assert.match(autoRes.resultCard.body, /Selesai Otomatis/);

  // Manual completion gives +2 Bahagia bonus compared to base completeBookQuiz
  const sManual = makeState(16, 202);
  const sLegacy = makeState(16, 202);
  sManual.char.stats.kebahagiaan = 50;
  sLegacy.char.stats.kebahagiaan = 50;
  completeBookQuiz(sManual, nonFiction.id, nonFiction.quiz.length, nonFiction.quiz.length, 'Koleksi', { manual: true });
  completeBookQuiz(sLegacy, nonFiction.id, nonFiction.quiz.length, nonFiction.quiz.length, 'Koleksi');
  assert.ok(sManual.char.stats.kebahagiaan > sLegacy.char.stats.kebahagiaan, 'Manual quiz pass should give extra satisfaction bonus');
});

test('Sprint 2.4: Routine job interview & promotion quiz auto-resolve scale with stats and preserve legacy APIs', () => {
  const sLow = makeState(24, 303);
  sLow.char.stats.kecerdasan = 30;
  sLow.char.hidden.disiplin = 30;
  sLow.edu.nilaiRapor = 50;

  const sHigh = makeState(24, 303);
  sHigh.char.stats.kecerdasan = 90;
  sHigh.char.hidden.disiplin = 88;
  sHigh.edu.statusAktif = 'aktif_kuliah';
  sHigh.edu.ipk = 3.85;

  const ivLow = estimateJobInterviewPassChance(sLow, 'admin_swasta');
  const ivHigh = estimateJobInterviewPassChance(sHigh, 'admin_swasta');
  assert.ok(ivHigh.pct > ivLow.pct + 20, `High interview chance (${ivHigh.pct}%) should exceed low (${ivLow.pct}%)`);

  const ivRes = autoResolveJobInterview(sHigh, 'admin_swasta');
  assert.equal(ivRes.autoResolved, true);
  assert.equal(ivRes.chancePct, ivHigh.pct);
  assert.match(ivRes.resultCard.body, /Wawancara Otomatis/);

  // Legacy finalizeJobApplication still works unchanged
  const legacyJobState = makeState(24, 404);
  legacyJobState.char.stats.kecerdasan = 85;
  const legacyHire = finalizeJobApplication(legacyJobState, 'admin_swasta', true);
  assert.ok(legacyHire && legacyHire.resultCard);

  // Promotion quiz estimate & auto-resolve
  const pLow = makeState(26, 505);
  pLow.career.jobId = 'admin_swasta';
  pLow.career.title = 'Staf Admin';
  pLow.career.ladder = ['Staf Admin', 'Senior Admin'];
  pLow.career.levelIndex = 0;
  pLow.career.salary = 6_000_000;
  pLow.career.performance = 55;
  pLow.char.stats.kecerdasan = 35;
  pLow.char.hidden.disiplin = 35;

  const pHigh = makeState(26, 505);
  pHigh.career.jobId = 'admin_swasta';
  pHigh.career.title = 'Staf Admin';
  pHigh.career.ladder = ['Staf Admin', 'Senior Admin'];
  pHigh.career.levelIndex = 0;
  pHigh.career.salary = 6_000_000;
  pHigh.career.performance = 95;
  pHigh.char.stats.kecerdasan = 92;
  pHigh.char.hidden.disiplin = 90;

  const promoEstLow = estimatePromoQuizPassChance(pLow);
  const promoEstHigh = estimatePromoQuizPassChance(pHigh);
  assert.ok(promoEstHigh.pct > promoEstLow.pct + 20, `High promo chance (${promoEstHigh.pct}%) should exceed low (${promoEstLow.pct}%)`);

  const promoRes = autoResolvePromotionQuiz(pHigh);
  assert.equal(promoRes.ok, true);
  assert.equal(promoRes.autoResolved, true);
  assert.equal(pHigh.quotas.promo, 1);
  assert.match(promoRes.resultCard.body, /Uji Promosi Otomatis/);

  // Legacy resolvePromotionQuiz still works unchanged
  const legacyPromo = resolvePromotionQuiz(pLow, 3);
  assert.equal(legacyPromo.ok, true);
  assert.equal(pLow.career.title, 'Senior Admin');
});

test('Sprint 2.5: UI wiring exposes auto-resolve on routine quizzes only (not Olympiad) and progressive unlock controls', () => {
  const modalsSrc = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  assert.match(modalsSrc, /id="btn-book-auto"/);
  assert.match(modalsSrc, /id="btn-iv-auto"/);
  assert.match(modalsSrc, /id="btn-promo-auto"/);
  assert.match(modalsSrc, /Jawab Otomatis \(Berdasarkan Stat\)/);

  const olySrc = fs.readFileSync(new URL('../ui/olympiad-games.js', import.meta.url), 'utf8');
  assert.doesNotMatch(olySrc, /Jawab Otomatis/, 'High-stakes Olympiad minigame must remain manual');

  const appSrc = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
  assert.match(appSrc, /getFeatureUnlockFlags/);
  assert.match(appSrc, /unlocks\.phoneAndChat/);
  assert.match(appSrc, /unlocks\.isEarlyChild/);

  const tabsSrc = fs.readFileSync(new URL('../ui/screens/tabs.js', import.meta.url), 'utf8');
  assert.match(tabsSrc, /unlock-notice-banner/);
  assert.match(tabsSrc, /ageEligibleActs/);
});

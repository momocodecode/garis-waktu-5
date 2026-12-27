import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { applyStatDelta } from '../engine/rules.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { ensureFinanceState } from '../engine/finance-engine.js?v=v45';
import { ensureFitnessState } from '../engine/fitness-engine.js?v=v45';
import {
  applyBalancedStatDelta,
  getAnnualStatGainUsed,
  getDiminishingMultiplier,
  processAnnualStatRebalance,
  recordAnnualStatGain,
  resetAnnualStatGain
} from '../engine/stat-balance-engine.js?v=v45';
import { ANNUAL_STAT_GAIN_BUDGET, RECENT_JOURNAL_KEY_LIMIT } from '../data/stat-balance-config.js?v=v45';
import { JOURNAL_TEMPLATE_POOLS } from '../data/journal-templates-data.js?v=v45';
import { pickVariedTemplate, resolveAnnualOpenerPoolKey } from '../engine/journal.js?v=v45';
import { classifyJournalMoment } from '../ui/polaroid-portrait.js?v=v45';

function makeDeterministicRng(intVal = 1) {
  return {
    next: () => 0.25,
    int: (min, max) => Math.max(min, Math.min(max, intVal)),
    chance: () => false,
    pick: (arr) => arr[0]
  };
}

function makePlayer(overrides = {}) {
  const s = createNewGame({
    name: 'Bima',
    gender: 'L',
    birthYear: 2000,
    cityId: 'jakarta',
    strata: 'menengah',
    mode: 'santai',
    seed: 101
  });
  ensureFinanceState(s);
  ensureFitnessState(s);
  s.char.hidden.stres = 10;
  s.char.illnesses = [];
  s.char.isBurnout = false;
  s.finance.slikCol = 1;
  s.finance.loans = [];
  s.finance.debt = 0;
  Object.assign(s.char, overrides.char || {});
  if (overrides.stats) Object.assign(s.char.stats, overrides.stats);
  if (overrides.hidden) Object.assign(s.char.hidden, overrides.hidden);
  return s;
}

test('Kurva diminishing 4 zona, minimal +1, negatif utuh, dan bypass milestone', () => {
  const s = makePlayer();
  assert.equal(getDiminishingMultiplier(40), 1.00);
  assert.equal(getDiminishingMultiplier(75), 0.72);
  assert.equal(getDiminishingMultiplier(88), 0.45);
  assert.equal(getDiminishingMultiplier(97), 0.30);

  // Kenaikan kecil rawDelta=1 tetap minimal +1 saat < 100
  assert.equal(applyBalancedStatDelta(s, 'kesehatan', 98, 1), 1);
  // Di 100 tidak bisa bertambah lagi
  assert.equal(applyBalancedStatDelta(s, 'kesehatan', 100, 5), 0);
  // Negatif tidak pernah diredam
  assert.equal(applyBalancedStatDelta(s, 'kesehatan', 95, -6), -6);
  // Milestone mem-bypass peredam
  assert.equal(applyBalancedStatDelta(s, 'kebahagiaan', 95, 8, { isMilestone: true }), 8);
});

test('Anggaran pertumbuhan tahunan meredam overflow 0.5x (min +1) dan reset saat ganti tahun', () => {
  const s = makePlayer({ stats: { kesehatan: 50, kebahagiaan: 50 } });
  const budget = ANNUAL_STAT_GAIN_BUDGET.kecerdasan;
  recordAnnualStatGain(s, 'kecerdasan', budget);
  assert.equal(getAnnualStatGainUsed(s, 'kecerdasan'), budget);

  // Melewati anggaran tahunan: +6 diredam 0.5x -> +3
  assert.equal(applyBalancedStatDelta(s, 'kecerdasan', 60, 6), 3);
  // rawDelta=1 tetap minimal +1
  assert.equal(applyBalancedStatDelta(s, 'kecerdasan', 60, 1), 1);

  // Reset manual & melalui advanceTurn
  resetAnnualStatGain(s);
  assert.equal(getAnnualStatGainUsed(s, 'kecerdasan'), 0);

  recordAnnualStatGain(s, 'kebahagiaan', 99);
  assert.equal(getAnnualStatGainUsed(s, 'kebahagiaan'), 99);
  s.char.age = 24;
  s.edu.statusAktif = 'lulus';
  advanceTurn(s);
  // Setelah ganti tahun, anggaran direset (dan hanya berisi gain baru tahun berjalan, bukan sisa 99)
  assert.ok(getAnnualStatGainUsed(s, 'kebahagiaan') < 99);
});

test('processAnnualStatRebalance: tekanan usia 35/50/65+, stres, burnout, utang, isolasi, dan kebugaran pasif tanpa menurunkan highestBuildStage', () => {
  const rng = makeDeterministicRng(0);

  // Band 65+ pasif vs aktif
  const passive65 = makePlayer({
    char: { age: 67, lastDone: { exercise: 50, healthCheck: 50, grooming: 50, leisure: 50, studyOrRead: 50, social: 60 } },
    stats: { kesehatan: 80, kebahagiaan: 80, penampilan: 80, kecerdasan: 80 }
  });
  passive65.weeklySchedule = { ...(passive65.weeklySchedule || {}), olahraga: 0, hobi: 0 };
  passive65.fitness.strength = 75;
  passive65.fitness.endurance = 75;
  passive65.fitness.buildStage = 3;
  passive65.fitness.highestBuildStage = 3;

  const active65 = makePlayer({
    char: { age: 67, lastDone: { exercise: 66, healthCheck: 66, grooming: 66, leisure: 66, studyOrRead: 66, social: 66 } },
    stats: { kesehatan: 80, kebahagiaan: 80, penampilan: 80, kecerdasan: 80 }
  });
  active65.weeklySchedule = { ...(active65.weeklySchedule || {}), olahraga: 6, hobi: 6 };
  active65.fitness.strength = 75;
  active65.fitness.endurance = 75;

  const rPass = processAnnualStatRebalance(passive65, { rng, closedAge: 66 });
  const rAct = processAnnualStatRebalance(active65, { rng, closedAge: 66 });
  assert.ok(rPass.deltas.kesehatan < rAct.deltas.kesehatan, 'Lansia pasif harus turun kesehatan lebih tajam daripada lansia aktif');
  assert.ok(rPass.deltas.fitness < rAct.deltas.fitness, 'Lansia pasif harus turun kebugaran lebih tajam');
  assert.ok(rPass.reasons.includes('age_lansia'));
  assert.ok(rPass.reasons.includes('social_isolation'));

  // Pastikan highestBuildStage tidak pernah turun walau kekuatan/ketahanan meluruh
  passive65.fitness.strength = 42;
  passive65.fitness.endurance = 42;
  passive65.fitness.buildStage = 2;
  passive65.fitness.highestBuildStage = 4;
  passive65.char.isBurnout = true;
  passive65.char.hidden.stres = 85;
  passive65.finance.slikCol = 5;
  const rHeavy = processAnnualStatRebalance(passive65, { rng, closedAge: 66 });
  assert.ok(rHeavy.reasons.includes('stress_severe'));
  assert.ok(rHeavy.reasons.includes('burnout'));
  assert.ok(rHeavy.reasons.includes('debt_severe'));
  assert.equal(passive65.fitness.highestBuildStage, 4, 'highestBuildStage tidak boleh turun saat peluruhan pasif');
  assert.ok(passive65.fitness.buildStage <= 4);

  // Band 35-49 dan 50-64 terdeteksi tepat
  const p40 = makePlayer({ char: { age: 40, lastDone: { exercise: 30, grooming: 30, social: 40 } } });
  const r40 = processAnnualStatRebalance(p40, { rng, closedAge: 39 });
  assert.ok(r40.reasons.includes('age_dewasa_tengah'));

  const p55 = makePlayer({ char: { age: 55, lastDone: { exercise: 45, grooming: 45, social: 55 } } });
  const r55 = processAnnualStatRebalance(p55, { rng, closedAge: 54 });
  assert.ok(r55.reasons.includes('age_paruh_baya'));
});

test('pickVariedTemplate: anti-repetisi dengan ring buffer max 24 & prioritas opener kontekstual', () => {
  const s = makePlayer({ char: { age: 25 } });
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const line = pickVariedTemplate(s, 'opener_season_default', {
      age: 25,
      season: 'musim hujan',
      cityName: 'Bandung'
    });
    seen.push(line);
  }
  assert.equal(new Set(seen).size, 4, '4 panggilan berturut-turut harus menghasilkan 4 variasi berbeda');

  // Ring buffer tidak boleh melebihi RECENT_JOURNAL_KEY_LIMIT (24)
  for (let i = 0; i < 40; i++) {
    pickVariedTemplate(s, 'fitness_auto', { placeName: 'Rumah', gainNote: '+1' });
  }
  assert.ok(s.meta.recentJournalKeys.length <= RECENT_JOURNAL_KEY_LIMIT);

  // Prioritas opener
  assert.equal(resolveAnnualOpenerPoolKey(s, { inPrison: true }), 'opener_lapas');
  s.char.isBurnout = true;
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_burnout');
  s.char.isBurnout = false;
  s.char.country = 'Jepang';
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_abroad');
  s.char.country = 'Indonesia';
  assert.equal(resolveAnnualOpenerPoolKey(s, { isLdrPartner: true }), 'opener_ldr');
  s.edu.statusAktif = 'aktif_kuliah';
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_college');
  s.edu.statusAktif = 'aktif_sekolah';
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_school');
  s.edu.statusAktif = 'gap_year';
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_gap_year');
  s.edu.statusAktif = 'lulus';
  s.career.jobId = 'analis';
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_working');
  s.career.jobId = null;
  s.career.retired = true;
  assert.equal(resolveAnnualOpenerPoolKey(s, {}), 'opener_retired');
});

test('Audit semua template jurnal: bebas emoji, bebas tahun kalender, dan aman dari false stamp polaroid', () => {
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  const yearRe = /\b(19|20)\d{2}\b/;

  for (const [poolKey, items] of Object.entries(JOURNAL_TEMPLATE_POOLS)) {
    assert.ok(Array.isArray(items) && items.length >= 3, `Pool ${poolKey} minimal 3 variasi`);
    for (const item of items) {
      assert.ok(item.id && typeof item.text === 'string' && item.text.length > 10);
      assert.equal(emojiRe.test(item.text), false, `Template ${item.id} tidak boleh berisi emoji`);
      assert.equal(yearRe.test(item.text), false, `Template ${item.id} tidak boleh memuat tahun kalender`);

      // Uji polaroid/stempel dengan placeholder terisi aman
      const sampleText = item.text
        .replace(/\{age\}/g, '24')
        .replace(/\{closedAge\}/g, '23')
        .replace(/\{years\}/g, '2')
        .replace(/\{season\}/g, 'musim hujan')
        .replace(/\{cityName\}/g, 'Bandung')
        .replace(/\{country\}/g, 'Jepang')
        .replace(/\{partnerName\}/g, 'Sari')
        .replace(/\{campusName\}/g, 'ITB')
        .replace(/\{schoolName\}/g, 'SMA Negeri 1')
        .replace(/\{jobTitle\}/g, 'Analis Data')
        .replace(/\{company\}/g, 'PT Nusantara')
        .replace(/\{label\}/g, 'Presentasi Proyek')
        .replace(/\{exercise\}/g, 'Push-up')
        .replace(/\{location\}/g, 'Rumah')
        .replace(/\{modeTxt\}/g, 'santai')
        .replace(/\{result\}/g, 'baik')
        .replace(/\{placeName\}/g, 'Gym')
        .replace(/\{gainNote\}/g, 'stabil')
        .replace(/\{clubName\}/g, 'Basket')
        .replace(/\{skill\}/g, '40')
        .replace(/\{rankName\}/g, 'Anggota')
        .replace(/\{actName\}/g, 'Jalan Santai')
        .replace(/\{distance\}/g, '1200')
        .replace(/\{totalIn\}/g, 'Rp 50 jt')
        .replace(/\{totalOut\}/g, 'Rp 30 jt')
        .replace(/\{topNote\}/g, '')
        .replace(/\{debtNote\}/g, '')
        .replace(/\{payLabel\}/g, 'mandiri')
        .replace(/\{statusTxt\}/g, 'kondisi sehat');

      const moment = classifyJournalMoment({ text: sampleText, tone: 'neutral' }, 24);
      assert.equal(moment, null, `Template biasa ${item.id} tidak boleh memicu stempel polaroid: "${sampleText}"`);
    }
  }
});

test('Hidrasi save lama tanpa meta.recentJournalKeys & char.annualStatGain tetap aman', () => {
  const s = makePlayer();
  delete s.meta.recentJournalKeys;
  delete s.char.annualStatGain;

  const line = pickVariedTemplate(s, 'opener_season_default', { age: 20, season: 'kemarau', cityName: 'Surabaya' });
  assert.ok(line.length > 0);
  assert.ok(Array.isArray(s.meta.recentJournalKeys));

  applyStatDelta(s, { kesehatan: 5 });
  assert.ok(typeof s.char.annualStatGain === 'object' && s.char.annualStatGain !== null);
});

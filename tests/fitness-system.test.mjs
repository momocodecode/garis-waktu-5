import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import { ACTIVITIES_32 } from '../data/activities-data.js?v=v45';
import {
  BUILD_STAGES,
  FITNESS_CONSTANTS,
  FITNESS_EXERCISES,
  FITNESS_LOCATIONS,
  GYM_MEMBERSHIP_TIERS
} from '../data/fitness-data.js?v=v45';
import {
  canAffordCoach,
  completeFitnessSession,
  ensureFitnessState,
  getAvailableFitnessExercises,
  getAvailableLocations,
  getCoachSessionCost,
  getFitnessAccessContext,
  getFuelRefillCost,
  getGymTierCost,
  processAnnualFitnessTurn,
  refillFitnessFuel,
  setAutoFitnessRoutine,
  subscribeGymMembership
} from '../engine/fitness-engine.js?v=v45';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

test('Katalog Kebugaran bersih tanpa emoji, tanpa slash, tempo 5 dtk per set, dan ACTIVITIES_32 tetap backward-compatible', () => {
  assert.equal(FITNESS_CONSTANTS.MINIGAME_SET_SECONDS, 5, 'Durasi set/interval mini-game harus 5 detik');
  assert.equal(BUILD_STAGES.length, 6, 'Harus ada tepat 6 tingkatan Postur Tubuh');

  for (const st of BUILD_STAGES) {
    assert.ok(!st.name.includes('/') && !EMOJI_RE.test(st.name));
  }
  for (const loc of FITNESS_LOCATIONS) {
    assert.ok(!loc.name.includes('/') && !EMOJI_RE.test(loc.name));
  }
  for (const ex of FITNESS_EXERCISES) {
    assert.ok(!ex.name.includes('/') && !EMOJI_RE.test(ex.name));
    if (ex.childLabel) assert.ok(!ex.childLabel.includes('/') && !EMOJI_RE.test(ex.childLabel));
  }
  for (const t of GYM_MEMBERSHIP_TIERS) {
    assert.ok(!t.name.includes('/') && !EMOJI_RE.test(t.name));
  }

  assert.ok(ACTIVITIES_32.some((a) => a.id === 'fitness' && a.name === 'Olahraga'));
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'jogging'), 'Entri legacy jogging harus tetap dipertahankan');
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'gym'), 'Entri legacy gym harus tetap dipertahankan');
});

test('ensureFitnessState kompatibel dengan save lama & menyelaraskan applyStartingStage(sma)', () => {
  // 1) Save lama tanpa field state.fitness tetapi punya skills.gym & skills.jogging
  const legacy = createNewGame({ seed: 4101, startStage: 'birth' });
  delete legacy.fitness;
  legacy.char.age = 22;
  legacy.char.skills.gym = 40;
  legacy.char.skills.jogging = 30;
  const fLegacy = ensureFitnessState(legacy);
  assert.ok(fLegacy.strength >= 40, 'strength awal harus selaras dengan skills.gym save lama');
  assert.ok(fLegacy.endurance >= 30, 'endurance awal harus selaras dengan skills.jogging save lama');
  assert.equal(fLegacy.highestBuildStage, fLegacy.buildStage);
  assert.equal(fLegacy.yearlyQuota.strengthMax, 3);
  assert.equal(fLegacy.yearlyQuota.enduranceMax, 1);

  // 2) Mulai dari SMA (skills.jogging awal >= 14) otomatis menyelaraskan endurance
  const smaState = createNewGame({ seed: 4102, startStage: 'sma' });
  const fSma = ensureFitnessState(smaState);
  assert.ok(fSma.endurance >= 18, `Start SMA harus punya endurance awal wajar (dapat ${fSma.endurance})`);
});

test('Gerbang usia (<6, 6-12, 14+), mode Penjara (Halaman Lapas saja), dan skala biaya Luar Negeri', () => {
  const s = createNewGame({ seed: 4103, startStage: 'birth' });

  // Usia 4 (<6): terkunci
  s.char.age = 4;
  assert.equal(getFitnessAccessContext(s).unlocked, false);

  // Usia 10 (6-12): hanya Taman Kota & Rumah, Gym & Pelatih terkunci, latihan anak aman saja
  s.char.age = 10;
  const childCtx = getFitnessAccessContext(s);
  assert.equal(childCtx.unlocked, true);
  assert.equal(childCtx.isChild, true);
  assert.equal(childCtx.canUseGym, false);
  assert.equal(childCtx.canHireCoach, false);
  const childTamanEx = getAvailableFitnessExercises(s, 'taman', 'kekuatan');
  assert.ok(childTamanEx.every((e) => e.childSafe), 'Anak 6-12 hanya boleh mendapat latihan childSafe');
  assert.ok(!childTamanEx.some((e) => e.id === 'taman_pullup'));
  assert.equal(subscribeGymMembership(s, 'standar').ok, false);

  // Usia 16 (14+): Gym & Pelatih terbuka
  s.char.age = 16;
  assert.equal(getFitnessAccessContext(s).canUseGym, true);
  assert.equal(getFitnessAccessContext(s).canHireCoach, true);

  // Skala biaya Luar Negeri vs Domestik
  const domGymCost = getGymTierCost(s, 'standar');
  const domCoachCost = getCoachSessionCost(s);
  s.char.livingWithParents = false;
  s.char.age = 24;
  const domFuelCost = getFuelRefillCost(s);

  s.char.country = 'Amerika Serikat';
  const usGymCost = getGymTierCost(s, 'standar');
  const usCoachCost = getCoachSessionCost(s);
  const usFuelCost = getFuelRefillCost(s);
  assert.ok(usGymCost > domGymCost, 'Biaya Gym LN harus diskalakan mengikuti livingCostMult');
  assert.ok(usCoachCost > domCoachCost, 'Biaya Pelatih LN harus diskalakan mengikuti livingCostMult');
  assert.ok(usFuelCost > domFuelCost, 'Biaya Nutrisi LN harus diskalakan mengikuti livingCostMult');

  // Mode Penjara: terkunci hanya ke Halaman Lapas; Gym, Pelatih, dan Nutrisi berbayar nonaktif
  s.char.country = 'Indonesia';
  s.char.inPrison = 2;
  const prisonLocs = getAvailableLocations(s);
  assert.equal(prisonLocs.length, 1);
  assert.equal(prisonLocs[0].id, 'lapas');
  assert.equal(subscribeGymMembership(s, 'standar').ok, false);
  assert.equal(refillFitnessFuel(s).ok, false);
  assert.equal(canAffordCoach(s).ok, false);
  const blockTaman = completeFitnessSession(s, { exerciseId: 'taman_pushup', mode: 'skip' });
  assert.equal(blockTaman.ok, false);
  const okLapas = completeFitnessSession(s, { exerciseId: 'lapas_pushup', mode: 'manual', performanceScore: 85 }, { rng: new SeededRNG(1) });
  assert.equal(okLapas.ok, true);
});

test('Sesi Kekuatan & Ketahanan deterministik, mode Lewati, anti double-reward, Rekor Umur, dan sinkronisasi stat', () => {
  const s = createNewGame({ seed: 4104, startStage: 'sma' });
  s.char.age = 18;
  s.char.livingWithParents = true;
  s.char.hidden.stres = 40;
  const f = ensureFitnessState(s);

  // Isi Nutrisi gratis karena masih serumah dengan orang tua
  const fuelRes = refillFitnessFuel(s);
  assert.equal(fuelRes.ok, true);
  assert.equal(fuelRes.cost, 0);
  assert.equal(f.fueled, true);

  const prevAth = s.char.hidden.atletisme;
  const prevGymSkill = s.char.skills.gym;
  const prevHabits = s.char.habits.olahraga;

  // Sesi manual Kekuatan deterministik
  const r1 = completeFitnessSession(s, {
    exerciseId: 'taman_pushup',
    mode: 'manual',
    performanceScore: 95,
    loadPct: 110,
    sessionToken: 'tok_unique_1'
  }, { rng: new SeededRNG(77) });
  assert.equal(r1.ok, true);
  assert.equal(r1.isNewRecord, true);
  assert.equal(f.personalBests.taman_pushup.age, 18, 'Rekor Pribadi wajib mencatat Umur');
  assert.equal(f.personalBests.taman_pushup.year, undefined, 'Rekor Pribadi tidak boleh menyimpan tahun kalender');
  assert.ok(s.char.hidden.atletisme > prevAth);
  assert.ok(s.char.skills.gym > prevGymSkill);
  assert.equal(s.char.habits.olahraga, prevHabits + 1);
  assert.equal(s.char.lastDone.exercise, 18);
  assert.equal(f.yearlyQuota.strengthUsed, 1);

  // Anti double-reward dengan sessionToken sama
  const dup = completeFitnessSession(s, {
    exerciseId: 'taman_pushup',
    mode: 'manual',
    performanceScore: 95,
    sessionToken: 'tok_unique_1'
  }, { rng: new SeededRNG(77) });
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);
  assert.equal(f.yearlyQuota.strengthUsed, 1, 'Kuota tidak boleh berkurang dua kali');

  // Mode Lewati menghasilkan kenaikan lebih moderat (~75%) dari manual penuh
  const rSkip = completeFitnessSession(s, {
    exerciseId: 'taman_situp',
    mode: 'skip',
    loadPct: 100,
    sessionToken: 'tok_skip_1'
  }, { rng: new SeededRNG(78) });
  assert.equal(rSkip.ok, true);
  assert.ok(rSkip.deltas.strength < r1.deltas.strength, 'Mode Lewati harus lebih kecil dari manual skor tinggi');

  // Sesi Ketahanan menyinkronkan skills.jogging dan menghabiskan kuota Ketahanan (1/1)
  const prevJog = s.char.skills.jogging;
  const rEnd = completeFitnessSession(s, {
    exerciseId: 'taman_lari_interval',
    mode: 'manual',
    performanceScore: 88,
    sessionToken: 'tok_end_1'
  }, { rng: new SeededRNG(79) });
  assert.equal(rEnd.ok, true);
  assert.ok(s.char.skills.jogging > prevJog);
  assert.equal(f.yearlyQuota.enduranceUsed, 1);

  const rEndOver = completeFitnessSession(s, { exerciseId: 'taman_lari_interval', mode: 'skip' });
  assert.equal(rEndOver.ok, false, 'Kuota Ketahanan 1 sesi per tahun harus ditegakkan');
});

test('Bonus Penampilan Postur hanya cair 1x per tingkat tertinggi (highestBuildStage) & Transaksi Pelatih atomik anti-minus', () => {
  const s = createNewGame({ seed: 4105, startStage: 'sma' });
  s.char.age = 20;
  s.char.livingWithParents = false;
  const f = ensureFitnessState(s);

  // Set tepat di bawah ambang Ramping (score 20): strength 18, endurance 18 => score 18 (stage 0 Kurus)
  f.strength = 18;
  f.endurance = 18;
  f.buildStage = 0;
  f.highestBuildStage = 0;
  s.char.stats.penampilan = 50;

  // Uji transaksi Pelatih atomik saat saldo kurang: tidak potong kas & tolak bersih
  s.finance.cash = 10000;
  const coachFail = completeFitnessSession(s, {
    exerciseId: 'taman_pushup',
    mode: 'manual',
    performanceScore: 90,
    useCoach: true
  }, { rng: new SeededRNG(9) });
  assert.equal(coachFail.ok, false);
  assert.equal(s.finance.cash, 10000, 'Saldo tidak boleh berubah atau minus bila pelatih ditolak');

  // Isi saldo cukup untuk Pelatih -> potong atomik saat sesi selesai & naik ke Ramping (+2 penampilan)
  const coachCost = getCoachSessionCost(s);
  s.finance.cash = coachCost + 50000;
  // Cek pra-validasi tidak memotong saldo sebelum sesi selesai
  assert.equal(canAffordCoach(s).ok, true);
  assert.equal(s.finance.cash, coachCost + 50000);

  const climb1 = completeFitnessSession(s, {
    exerciseId: 'taman_pushup',
    mode: 'manual',
    performanceScore: 95,
    useCoach: true
  }, { rng: new SeededRNG(10) });
  assert.equal(climb1.ok, true);
  assert.equal(s.finance.cash, 50000, 'Biaya pelatih dipotong atomik saat selesai');
  assert.equal(f.buildStage, 1);
  assert.equal(f.highestBuildStage, 1);
  assert.equal(climb1.deltas.penampilan, 2, 'Bonus penampilan Ramping (+2) cair saat pertama kali tercapai');
  assert.equal(s.char.stats.penampilan, 52);

  // Simulasikan penurunan fisik kembali ke Kurus lalu naik lagi ke Ramping -> bonus penampilan TIDAK boleh cair lagi!
  f.strength = 18;
  f.endurance = 18;
  f.buildStage = 0;
  const climbAgain = completeFitnessSession(s, {
    exerciseId: 'taman_situp',
    mode: 'manual',
    performanceScore: 95
  }, { rng: new SeededRNG(11) });
  assert.equal(climbAgain.ok, true);
  assert.equal(f.buildStage, 1);
  assert.equal(f.highestBuildStage, 1);
  assert.equal(climbAgain.deltas.penampilan, 0, 'Bonus penampilan tidak boleh di-farm pada tingkat postur yang pernah tercapai');
  assert.equal(s.char.stats.penampilan, 52);
});

test('Latihan Rutin tahunan: anti-dobel terhadap kuota manual, pagar Burnout/sakit/saldo Gym anti-minus, dan plafon stat ketat', () => {
  const s = createNewGame({ seed: 4106, startStage: 'sma' });
  s.char.age = 22;
  s.char.livingWithParents = false;
  const f = ensureFitnessState(s);
  setAutoFitnessRoutine(s, { enabled: true, focus: 'seimbang' });

  // 1) Anti-dobel: jika seluruh kuota manual (3 Kekuatan & 1 Ketahanan) sudah habis terpakai, Latihan Rutin tidak boleh memberi bonus ganda
  f.strength = 40;
  f.endurance = 40;
  f.yearlyQuota.strengthUsed = 3;
  f.yearlyQuota.enduranceUsed = 1;
  const resFull = processAnnualFitnessTurn(s, 2026);
  assert.equal(resFull.routine.ran, false);
  assert.equal(resFull.routine.reason, 'quota_full');
  assert.equal(f.strength, 40);
  assert.equal(f.endurance, 40);
  assert.equal(f.yearlyQuota.strengthUsed, 0, 'Kuota harus direset setelah ganti tahun');
  assert.equal(f.yearlyQuota.enduranceUsed, 0);

  // 2) Burnout memblokir Latihan Rutin
  s.char.isBurnout = true;
  const resBurn = processAnnualFitnessTurn(s, 2027);
  assert.equal(resBurn.routine.ran, false);
  assert.equal(resBurn.routine.reason, 'burnout');
  s.char.isBurnout = false;

  // 3) Sakit parah memblokir Latihan Rutin
  s.char.stats.kesehatan = 25;
  const resSick = processAnnualFitnessTurn(s, 2028);
  assert.equal(resSick.routine.ran, false);
  assert.equal(resSick.routine.reason, 'sick');
  s.char.stats.kesehatan = 80;

  // 4) Keanggotaan Gym saat saldo kurang otomatis turun gratis tanpa bikin kas minus + tetap patuhi plafon 75 (gratis)
  s.finance.cash = getGymTierCost(s, 'standar') + 10000;
  assert.equal(subscribeGymMembership(s, 'standar').ok, true);
  assert.equal(f.gymMembership.active, true);
  s.finance.cash = 5000; // Saldo tidak cukup untuk perpanjangan tahunan
  f.strength = 74;
  f.endurance = 74;
  const resDowngrade = processAnnualFitnessTurn(s, 2029);
  assert.equal(resDowngrade.gymDowngraded, true);
  assert.equal(f.gymMembership.active, false);
  assert.ok(s.finance.cash >= 0, 'Kas tidak boleh minus saat gagal perpanjang Gym');
  assert.equal(resDowngrade.routine.ran, true);
  assert.equal(f.strength, 75, 'Plafon otomatis gratis harus berhenti di 75');
  assert.equal(f.endurance, 75, 'Plafon otomatis gratis harus berhenti di 75');
});

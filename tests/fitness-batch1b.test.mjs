import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import {
  CLUB_RANK_TIERS,
  FITNESS_B1B_CONSTANTS,
  HOME_EQUIPMENT_CATALOG,
  OUTDOOR_ACTIVITIES,
  SPORTS_CLUB_CATALOG
} from '../data/fitness-shop-clubs-data.js?v=v45';
import {
  askParentForEquipment,
  buyHomeEquipment,
  completeFitnessSession,
  completeOutdoorSession,
  ensureFitnessState,
  evaluateAskParentChance,
  getAvailableFitnessExercises,
  getAvailableLoadLevelsForExercise,
  getClubAnnualFee,
  getClubSnapshot,
  getEquipmentPrice,
  getParentAskStatus,
  getRemainingClubQuota,
  getRemainingOutdoorQuota,
  joinFitnessClub,
  leaveFitnessClub,
  processAnnualFitnessTurn,
  trainFitnessClub
} from '../engine/fitness-engine.js?v=v45';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

test('Katalog Batch 1B bersih tanpa emoji/slash/& dan hidrasi save lama/Batch 1A berjalan aman', () => {
  assert.equal(HOME_EQUIPMENT_CATALOG.length, 7);
  assert.equal(SPORTS_CLUB_CATALOG.length, 6);
  assert.equal(CLUB_RANK_TIERS.length, 5);
  assert.equal(OUTDOOR_ACTIVITIES.length, 2);
  assert.equal(FITNESS_B1B_CONSTANTS.RUNNER_DURATION_SECONDS, 15);
  assert.equal(FITNESS_B1B_CONSTANTS.RUNNER_MAX_COIN_PER_SESSION, 25000);

  const checkClean = (txt) => {
    assert.ok(!txt.includes('/'), `Tidak boleh ada '/' di: ${txt}`);
    assert.ok(!txt.includes('&'), `Tidak boleh ada '&' di: ${txt}`);
    assert.ok(!EMOJI_RE.test(txt), `Tidak boleh ada emoji di: ${txt}`);
  };
  for (const eq of HOME_EQUIPMENT_CATALOG) checkClean(eq.name);
  for (const cl of SPORTS_CLUB_CATALOG) checkClean(cl.name);
  for (const rt of CLUB_RANK_TIERS) checkClean(rt.name);
  for (const oa of OUTDOOR_ACTIVITIES) checkClean(oa.name);

  // Hidrasi save Batch 1A (belum punya field clubs, outdoorQuota, parentAskTracker)
  const legacy1A = createNewGame({ seed: 4201, startStage: 'sma' });
  legacy1A.fitness = {
    strength: 32,
    endurance: 28,
    buildStage: 1,
    highestBuildStage: 1,
    buildProgress: 40,
    fueled: false,
    gymMembership: { active: false, tier: null, locationKey: 'gym', costYearly: 0 },
    autoRoutine: { enabled: false, focus: 'seimbang' },
    yearlyQuota: { strengthUsed: 1, strengthMax: 3, enduranceUsed: 0, enduranceMax: 1 },
    personalBests: {},
    homeEquipment: [],
    completedSessionTokens: [],
    totalSessions: 2
  };
  const hydrated = ensureFitnessState(legacy1A);
  assert.deepEqual(hydrated.homeEquipment, []);
  assert.deepEqual(hydrated.clubs, {});
  assert.equal(hydrated.activeClubId, null);
  assert.equal(hydrated.clubQuota.max, 2);
  assert.equal(hydrated.clubQuota.used, 0);
  assert.equal(hydrated.outdoorQuota.max, 2);
  assert.equal(hydrated.outdoorQuota.used, 0);
  assert.equal(hydrated.outdoorBestStreak, 0);
  assert.equal(hydrated.outdoorBestDistance, 0);
  assert.equal(hydrated.parentAskTracker.age, legacy1A.char.age);
});

test('Toko Perlengkapan Rumah: beli mandiri anti-minus, skala LN, buka latihan Rumah, bonus progres, dan kunci beban 80%/120%', () => {
  const s = createNewGame({ seed: 4202, startStage: 'sma' });
  s.char.age = 16;
  s.char.livingWithParents = false;
  ensureFitnessState(s);

  // Skala harga Luar Negeri > Domestik
  const domPrice = getEquipmentPrice(s, 'tiang_pullup');
  s.char.country = 'Amerika Serikat';
  const usPrice = getEquipmentPrice(s, 'tiang_pullup');
  assert.ok(usPrice > domPrice, 'Harga alat di luar negeri harus mengikuti livingCostMult');
  s.char.country = 'Indonesia';

  // Anti-minus: saldo kurang ditolak tanpa membuat kas minus
  s.finance.cash = 10000;
  const failBuy = buyHomeEquipment(s, 'tiang_pullup');
  assert.equal(failBuy.ok, false);
  assert.equal(s.finance.cash, 10000);

  // Sebelum beli alat: rumah_pullup terkunci, beban 80% di Rumah terkunci, beban 120% kalistenik terkunci
  assert.ok(!getAvailableFitnessExercises(s, 'rumah', 'kekuatan').some((e) => e.id === 'rumah_pullup'));
  const rumahPushup = getAvailableFitnessExercises(s, 'rumah', 'kekuatan').find((e) => e.id === 'rumah_pushup');
  const loadsBefore = getAvailableLoadLevelsForExercise(s, rumahPushup);
  assert.equal(loadsBefore.find((l) => l.pct === 80).locked, true);
  assert.equal(loadsBefore.find((l) => l.pct === 120).locked, true);
  assert.equal(
    completeFitnessSession(s, { exerciseId: 'rumah_pullup', mode: 'skip' }).ok,
    false
  );

  // Beli Tiang Pull-up, Pita Elastis, Sabuk Pemberat, dan Set Bangku Barbel
  s.finance.cash = 15000000;
  assert.equal(buyHomeEquipment(s, 'tiang_pullup').ok, true);
  assert.equal(buyHomeEquipment(s, 'pita_elastis').ok, true);
  assert.equal(buyHomeEquipment(s, 'sabuk_pemberat').ok, true);
  assert.equal(buyHomeEquipment(s, 'set_bangku_barbel').ok, true);

  // Latihan rumah_pullup & rumah_bench kini terbuka + beban 80% & 120% terbuka
  const homeExAfter = getAvailableFitnessExercises(s, 'rumah', 'kekuatan');
  assert.ok(homeExAfter.some((e) => e.id === 'rumah_pullup'));
  assert.ok(homeExAfter.some((e) => e.id === 'rumah_bench'));
  const loadsAfter = getAvailableLoadLevelsForExercise(s, rumahPushup);
  assert.equal(loadsAfter.find((l) => l.pct === 80).locked, false);
  assert.equal(loadsAfter.find((l) => l.pct === 120).locked, false);

  const okPullup = completeFitnessSession(s, {
    exerciseId: 'rumah_pullup',
    mode: 'manual',
    performanceScore: 90,
    loadPct: 120
  }, { rng: new SeededRNG(101) });
  assert.equal(okPullup.ok, true);
  assert.ok(okPullup.deltas.strength >= 5, 'Bonus Set Bangku Barbel + beban 120% harus mendongkrak Kekuatan');
});

test('Minta Orang Tua: gerbang usia 6-17 th, pelindung pembagi 0, pengaruh kedekatan/ekonomi/rapor, kuota per umur, dan gratis bila disetujui', () => {
  const s = createNewGame({ seed: 4203, startStage: 'sma' });
  ensureFitnessState(s);

  // Usia 18+ tidak boleh Minta Orang Tua
  s.char.age = 18;
  assert.equal(getParentAskStatus(s).eligible, false);
  assert.equal(askParentForEquipment(s, 'matras_latihan').ok, false);

  // Usia 14 th: cek pelindung pembagi 0 (parentBudgetYearly = 0 tidak boleh menghasilkan NaN)
  s.char.age = 14;
  s.finance.parentBudgetYearly = 0;
  const zeroBudgetEval = evaluateAskParentChance(s, 'matras_latihan');
  assert.equal(zeroBudgetEval.ok, true);
  assert.ok(Number.isFinite(zeroBudgetEval.chance), 'Chance harus angka valid bukan NaN saat parentBudgetYearly = 0');
  assert.equal(zeroBudgetEval.ratio, Infinity);

  // Bandingkan peluang keluarga kaya & dekat + rapor tinggi vs keluarga kurang mampu & renggang
  for (const p of s.npcs.filter((n) => n.group === 'parents')) {
    p.closeness = 25;
    p.stress = 80;
  }
  s.char.strata = 'miskin';
  s.finance.parentBudgetYearly = 12000000;
  s.edu.nilaiRapor = 68;
  const lowChance = evaluateAskParentChance(s, 'set_bangku_barbel').chance;

  for (const p of s.npcs.filter((n) => n.group === 'parents')) {
    p.closeness = 90;
    p.stress = 20;
    p.trait = 'hangat';
  }
  s.char.strata = 'atas';
  s.finance.parentBudgetYearly = 300000000;
  s.edu.nilaiRapor = 90;
  s.char.habits.olahraga = 5;
  const highChance = evaluateAskParentChance(s, 'matras_latihan').chance;
  assert.ok(highChance > lowChance + 0.35, `Peluang keluarga suportif (${highChance}) harus jauh lebih tinggi dari kondisi sulit (${lowChance})`);

  // Simulasikan penolakan 1x (rng > chance) lalu persetujuan (rng < chance) -> gratis tanpa potong kas pemain
  const cashBefore = 500000;
  s.finance.cash = cashBefore;
  const rejectRes = askParentForEquipment(s, 'matras_latihan', { rng: { next: () => 0.99 } });
  assert.equal(rejectRes.ok, true);
  assert.equal(rejectRes.approved, false);
  assert.equal(s.finance.cash, cashBefore);
  assert.equal(getParentAskStatus(s).attemptsLeft, 1);

  const approveRes = askParentForEquipment(s, 'matras_latihan', { rng: { next: () => 0.01 } });
  assert.equal(approveRes.ok, true);
  assert.equal(approveRes.approved, true);
  assert.equal(approveRes.cost, 0);
  assert.equal(s.finance.cash, cashBefore, 'Kas pemain tidak boleh berkurang saat disetujui orang tua');
  assert.ok(s.fitness.homeEquipment.includes('matras_latihan'));

  // Setelah 1 permintaan disetujui di umur yang sama, tidak boleh minta lagi sampai ganti umur
  assert.equal(getParentAskStatus(s).canAskNow, false);
  assert.equal(askParentForEquipment(s, 'tali_lompat_pro', { rng: { next: () => 0.01 } }).ok, false);
});

test('Klub Olahraga Tim: iuran ditanggung orang tua (usia 15) & mandiri (dewasa), pindah tanpa hapus level/reset kuota, anti double-charge lastPaidAge, penjara, sinkronisasi silat & achievements', () => {
  const s = createNewGame({ seed: 4204, startStage: 'sma' });
  s.char.age = 15;
  s.finance.parentBudgetYearly = 250000000;
  s.finance.cash = 20000000;
  const f = ensureFitnessState(s);

  // Usia 15 serumah & orang tua mampu -> iuran Pencak Silat ditanggung orang tua (kas pemain utuh)
  const jMinor = joinFitnessClub(s, 'pencak_silat');
  assert.equal(jMinor.ok, true);
  assert.equal(jMinor.coveredByParents, true);
  assert.equal(s.finance.cash, 20000000);
  assert.equal(f.activeClubId, 'pencak_silat');

  // Naik usia dewasa (20 th, mandiri) & uji pembayaran mandiri anti-minus + lastPaidAge anti double-charge
  s.char.age = 20;
  s.char.livingWithParents = false;
  f.activeClubId = null;
  const feeSilat = getClubAnnualFee(s, 'pencak_silat');
  s.finance.cash = 5000;
  assert.equal(joinFitnessClub(s, 'pencak_silat').ok, false, 'Saldo kurang harus ditolak anti-minus');
  assert.equal(s.finance.cash, 5000);

  s.finance.cash = 20000000;
  const j1 = joinFitnessClub(s, 'pencak_silat');
  assert.equal(j1.ok, true);
  assert.equal(j1.coveredByParents, false);
  assert.equal(s.finance.cash, 20000000 - feeSilat);
  assert.equal(f.activeClubId, 'pencak_silat');
  assert.equal(f.activeClubLastPaidAge, 20);

  // Anti double-charge: jika processAnnualFitnessTurn dipanggil pada umur yang sama (20), iuran tidak boleh dipotong lagi
  const cashAfterJoin = s.finance.cash;
  const sameAgeTurn = processAnnualFitnessTurn(s, 2046);
  assert.equal(sameAgeTurn.clubRenewed, false);
  assert.equal(s.finance.cash, cashAfterJoin, 'Tidak boleh kena potongan perpanjangan ganda di umur yang sama');

  // Latihan Pencak Silat 1x -> menyinkronkan skills.martial.pencak_silat & memakai 1 dari 2 kuota
  const t1 = trainFitnessClub(s, { rng: new SeededRNG(55) });
  assert.equal(t1.ok, true);
  assert.ok(s.char.skills.martial.pencak_silat > 0, 'Pencak Silat wajib sinkron ke state.char.skills.martial.pencak_silat');
  assert.equal(getRemainingClubQuota(s).left, 1);

  const silatSkillSaved = f.clubs.pencak_silat.skill;

  // Pindah ke Sepak Bola di umur yang sama: level Pencak Silat tetap tersimpan & kuota klub TIDAK tereset!
  const j2 = joinFitnessClub(s, 'sepak_bola');
  assert.equal(j2.ok, true);
  assert.equal(f.activeClubId, 'sepak_bola');
  assert.equal(f.clubs.pencak_silat.skill, silatSkillSaved, 'Pindah klub tidak boleh menghapus level cabang lama');
  assert.equal(getRemainingClubQuota(s).left, 1, 'Pindah klub tidak boleh mereset clubQuota di tahun yang sama');

  // Pindah balik ke Pencak Silat di umur yang sama -> tidak kena charge ganda karena lastPaidAge === 20
  const cashBeforeSwitchBack = s.finance.cash;
  const jBack = joinFitnessClub(s, 'pencak_silat');
  assert.equal(jBack.ok, true);
  assert.equal(jBack.paidCost, 0);
  assert.equal(s.finance.cash, cashBeforeSwitchBack);

  // Uji tonggak Atlet Daerah (>= 65) 1x per cabang & format state.char.achievements bersih
  f.clubs.pencak_silat.skill = 60;
  const prevAth = s.char.hidden.atletisme;
  const tDaerah = trainFitnessClub(s, { rng: new SeededRNG(56) });
  assert.equal(tDaerah.ok, true);
  assert.equal(tDaerah.daerahUnlocked, true);
  assert.ok(s.char.hidden.atletisme >= prevAth + 10);
  const ach = s.char.achievements.find((a) => a.id === 'club_daerah_pencak_silat');
  assert.ok(ach, 'Prestasi Atlet Daerah harus tercatat di state.char.achievements');
  assert.equal(ach.name, 'Atlet Daerah Pencak Silat');
  assert.equal(ach.stage, 'Umur 20 th');
  assert.equal(ach.result, 'Atlet Daerah');
  assert.equal(ach.year, undefined, 'Prestasi tidak boleh menampilkan/menyimpan tahun kalender');

  // Kuota 2/2 sudah habis
  assert.equal(trainFitnessClub(s).ok, false);

  // Mode Penjara memblokir gabung & latihan, dan processAnnualFitnessTurn menjeda klub tanpa menghapus skill
  s.char.inPrison = 1;
  assert.equal(joinFitnessClub(s, 'futsal').ok, false);
  const prisonTurn = processAnnualFitnessTurn(s, 2042, { inPrison: true });
  assert.equal(prisonTurn.clubPaused, true);
  assert.equal(f.activeClubId, null);
  assert.ok(getClubSnapshot(s, 'pencak_silat').skill >= 65);
  assert.equal(leaveFitnessClub(s).ok, false);
});

test('Jalan Santai & Lari Pagi: deterministik, manual vs Langsung Selesai, plafon uang receh Rp 25.000 via addIncome, anti double-reward, kuota & penjara', () => {
  const s = createNewGame({ seed: 4205, startStage: 'birth' });
  ensureFitnessState(s);

  // Gerbang usia: usia 6 bisa Jalan Santai, belum bisa Lari Pagi (min 8 th)
  s.char.age = 6;
  assert.equal(completeOutdoorSession(s, { activityId: 'lari_pagi', mode: 'skip' }).ok, false);

  // Usia 16: uji Lari Pagi manual dengan koin berlebih -> plafon keras Rp 25.000 masuk lewat addIncome
  s.char.age = 16;
  const cashStart = s.finance.cash;
  const prevStress = s.char.hidden.stres;
  const rManual = completeOutdoorSession(s, {
    activityId: 'lari_pagi',
    mode: 'manual',
    score: 92,
    bestStreak: 7,
    coinsCollected: 10, // sengaja di atas batas untuk uji plafon keras Rp 25.000
    distanceMeters: 1420,
    sessionToken: 'run_tok_1'
  }, { rng: new SeededRNG(202) });

  assert.equal(rManual.ok, true);
  assert.equal(rManual.coinReward, 25000, 'Plafon uang receh per sesi harus berhenti tepat di Rp 25.000');
  assert.equal(s.finance.cash, cashStart + 25000, 'Uang receh wajib masuk ke kas resmi via addIncome');
  assert.equal(s.fitness.outdoorBestStreak, 7);
  assert.equal(s.fitness.outdoorBestStreakAge, 16);
  assert.equal(s.fitness.outdoorBestDistance, 1420);
  assert.equal(s.fitness.outdoorBestDistanceAge, 16);
  assert.equal(getRemainingOutdoorQuota(s).left, 1);
  assert.ok(s.char.hidden.stres <= prevStress);

  // Anti double-reward dengan sessionToken yang sama
  const dupRun = completeOutdoorSession(s, {
    activityId: 'lari_pagi',
    mode: 'manual',
    score: 92,
    bestStreak: 7,
    coinsCollected: 3,
    sessionToken: 'run_tok_1'
  }, { rng: new SeededRNG(202) });
  assert.equal(dupRun.ok, false);
  assert.equal(dupRun.duplicate, true);
  assert.equal(s.finance.cash, cashStart + 25000);
  assert.equal(getRemainingOutdoorQuota(s).left, 1);

  // Sesi 2: Jalan Santai lewat Langsung Selesai -> ~75% hasil, Rp 0 uang receh, menghabiskan kuota 2/2
  const cashBeforeSkip = s.finance.cash;
  const rSkip = completeOutdoorSession(s, {
    activityId: 'jalan_santai',
    mode: 'skip',
    coinsCollected: 5,
    sessionToken: 'run_tok_2'
  }, { rng: new SeededRNG(203) });
  assert.equal(rSkip.ok, true);
  assert.equal(rSkip.coinReward, 0, 'Mode Langsung Selesai tidak boleh memberi uang receh bonus kombo');
  assert.equal(s.finance.cash, cashBeforeSkip);
  assert.equal(getRemainingOutdoorQuota(s).left, 0);

  // Sesi ke-3 ditolak karena kuota 2/2 habis
  assert.equal(completeOutdoorSession(s, { activityId: 'jalan_santai', mode: 'skip' }).ok, false);

  // Reset kuota di ganti tahun & gerbang Penjara memblokir aktivitas luar ruang
  s.char.age = 17;
  processAnnualFitnessTurn(s, 2042);
  assert.equal(getRemainingOutdoorQuota(s).left, 2);
  s.char.inPrison = 1;
  assert.equal(completeOutdoorSession(s, { activityId: 'jalan_santai', mode: 'skip' }).ok, false);
});

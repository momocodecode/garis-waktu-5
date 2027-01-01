import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, createNpc } from '../engine/state.js?v=v45';
import { getRng } from '../engine/rng.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { eraCost } from '../data/eras.js?v=v45';
import { getScheduleStatusContext } from '../engine/schedule-engine.js?v=v45';
import { ensureFinanceState, applyAnnualLifestyle, openBankAccount } from '../engine/finance-engine.js?v=v45';
import {
  evaluateBiologicalFertility,
  runPartnerLocalAction,
  splitDivorceAssets,
  setupChildSupportOnDivorce,
  resolveCheatingConfrontation,
  resolvePartnerAffairEvent
} from '../engine/partner-engine.js?v=v45';
import { performRoleRelAction } from '../engine/relationship-engine.js?v=v45';
import { advanceTurn, processAnnualHouseholdEconomy, processParentInheritance } from '../engine/time-loop.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: overrides.name || 'Budi Santoso',
    gender: overrides.gender || 'L',
    birthYear: overrides.birthYear || 1995,
    cityId: 'jakarta',
    strata: overrides.strata || 'menengah',
    religion: 'Islam',
    seed: overrides.seed || 202601
  });
  s.char.age = overrides.age ?? 28;
  s.char.livingWithParents = overrides.livingWithParents ?? false;
  ensureFinanceState(s);
  s.finance.cash = overrides.cash ?? 100_000_000;
  s.finance.debt = 0;
  return s;
}

function addMarriedSpouse(state, opts = {}) {
  const rng = getRng(state);
  const spouse = createNpc(rng, {
    role: opts.role || (state.char.gender === 'L' ? 'Istri' : 'Suami'),
    group: 'partner',
    gender: opts.gender || (state.char.gender === 'L' ? 'P' : 'L'),
    age: opts.age ?? 27,
    birthYear: currentYear(state) - (opts.age ?? 27),
    cityId: state.char.cityId,
    religion: state.char.religion,
    closeness: opts.closeness ?? 85,
    trust: opts.trust ?? 85,
    job: opts.job ?? 'Staf Keuangan',
    monthlySalary: opts.monthlySalary ?? 6_000_000
  });
  spouse.inHousehold = opts.inHousehold ?? true;
  spouse.financeShared = opts.financeShared ?? false;
  spouse.savings = opts.savings ?? 0;
  state.npcs.push(spouse);
  return spouse;
}

function addChild(state, opts = {}) {
  const rng = getRng(state);
  const child = createNpc(rng, {
    role: opts.gender === 'P' ? 'Anak Perempuan' : 'Anak Laki-laki',
    group: 'children',
    gender: opts.gender || 'L',
    age: opts.age ?? 2,
    birthYear: currentYear(state) - (opts.age ?? 2),
    cityId: state.char.cityId,
    religion: state.char.religion,
    job: (opts.age ?? 2) < 6 ? 'Balita' : 'Pelajar',
    closeness: 85
  });
  child.otherParentId = opts.otherParentId ?? null;
  child.acknowledged = opts.acknowledged ?? true;
  child.abandoned = opts.abandoned ?? false;
  state.npcs.push(child);
  return child;
}

test('Kloter 1.1: Biaya pengasuhan anak berjenjang usia & daycare orang tua tunggal + jam wajib balita', () => {
  const s = makeAdultState({ age: 30, cash: 50_000_000 });
  const year = currentYear(s);
  s.career.jobId = 'staf_admin';
  s.career.title = 'Staf Administrasi';
  s.career.salary = 6_000_000;

  // Single working parent with 1 toddler (age 2) and 1 elementary kid (age 8)
  addChild(s, { age: 2 });
  addChild(s, { age: 8 });
  addChild(s, { age: 23 }); // Dewasa >= 22 tidak lagi jadi tanggungan

  const schedSingle = getScheduleStatusContext(s);
  assert.equal(schedSingle.toddlerCount, 1);
  assert.equal(schedSingle.childcareHours, 8, 'Single parent dengan 1 balita butuh +8j/minggu');
  assert.match(schedSingle.mandatoryLabel, /Asuh Balita/);

  const resSingle = processAnnualHouseholdEconomy(s, year);
  const expectedBase = 4_200_000 + 2_400_000 + 3_600_000; // balita + daycare + SD
  assert.equal(resSingle.childCost, Math.round(eraCost(expectedBase, year)));

  // Tambah pasangan serumah -> beban jam asuh turun ke 5j/balita dan tidak kena tambahan daycare
  addMarriedSpouse(s, { monthlySalary: 0, inHousehold: true });
  const schedCouple = getScheduleStatusContext(s);
  assert.equal(schedCouple.childcareHours, 5, 'Berpasangan serumah butuh +5j/minggu per balita');

  // Dalam penjara -> jam wajib asuh 0
  s.char.inPrison = 2;
  const schedPrison = getScheduleStatusContext(s);
  assert.equal(schedPrison.childcareHours, 0);
});

test('Kloter 1.2: Kontribusi ekonomi pasangan bekerja (45% shared vs 30% unshared) & nafkah pasangan non-bekerja', () => {
  const s = makeAdultState({ age: 29, cash: 20_000_000, livingWithParents: false });
  const year = currentYear(s);
  const spouse = addMarriedSpouse(s, { monthlySalary: 8_000_000, inHousehold: true, financeShared: false, savings: 1_000_000 });

  const rUnshared = processAnnualHouseholdEconomy(s, year);
  assert.equal(rUnshared.partnerContribution, Math.round(8_000_000 * 12 * 0.30));
  assert.equal(spouse.savings, 1_000_000 + Math.round(8_000_000 * 12 * 0.20));

  spouse.financeShared = true;
  const rShared = processAnnualHouseholdEconomy(s, year);
  assert.equal(rShared.partnerContribution, Math.round(8_000_000 * 12 * 0.45));

  // Pasangan tidak bekerja di rumah sendiri -> ada biaya kebutuhan harian pasangan
  spouse.monthlySalary = 0;
  const rUpkeep = processAnnualHouseholdEconomy(s, year);
  assert.equal(rUpkeep.partnerContribution, 0);
  assert.equal(rUpkeep.spouseUpkeep, Math.round(eraCost(3_600_000, year)));

  // Jika masih serumah dengan orang tua -> tidak double-billing spouseUpkeep
  s.char.livingWithParents = true;
  const rParentsHome = processAnnualHouseholdEconomy(s, year);
  assert.equal(rParentsHome.spouseUpkeep, 0);
});

test('Kloter 1.3: Kesuburan biologis (blokir menopause >45 & kurva bertingkat), biaya persalinan BPJS vs umum, & risiko rokok hamil', () => {
  // Cek kurva usia biologis perempuan
  const sYoung = makeAdultState({ gender: 'P', age: 28 });
  const pYoung = addMarriedSpouse(sYoung, { gender: 'L', age: 30 });
  const fYoung = evaluateBiologicalFertility(sYoung, pYoung);
  assert.equal(fYoung.fertile, true);
  assert.equal(fYoung.menopause, false);
  assert.equal(fYoung.ageMult, 1.0);

  sYoung.char.age = 37;
  assert.equal(evaluateBiologicalFertility(sYoung, pYoung).ageMult, 0.62);

  sYoung.char.age = 42;
  assert.equal(evaluateBiologicalFertility(sYoung, pYoung).ageMult, 0.25);

  // Menopause (>45) -> diblokir di evaluateBiologicalFertility, baby_talk, dan make_love
  sYoung.char.age = 48;
  const fMeno = evaluateBiologicalFertility(sYoung, pYoung);
  assert.equal(fMeno.fertile, false);
  assert.equal(fMeno.menopause, true);

  const babyRes = runPartnerLocalAction(sYoung, pYoung.id, 'baby_talk');
  assert.equal(babyRes.ok, true);
  assert.equal(babyRes.menopauseBlocked, true);
  assert.equal(sYoung.char.pregnant, false);

  sYoung.char.birthControl = false;
  for (let i = 0; i < 6; i++) {
    performRoleRelAction(sYoung, pYoung.id, 'make_love');
    assert.equal(sYoung.char.pregnant, false, 'Menopause tidak boleh menghasilkan kehamilan di make_love');
  }

  // Biaya persalinan: Non-BPJS vs BPJS aktif + peringatan rokok saat hamil
  const sBirthNoBpjs = makeAdultState({ gender: 'P', age: 26, cash: 30_000_000, seed: 55501 });
  const sp1 = addMarriedSpouse(sBirthNoBpjs, { gender: 'L', age: 28, monthlySalary: 0 });
  sBirthNoBpjs.char.bpjsStatus = 'nonaktif';
  sBirthNoBpjs.char.pregnant = true;
  sBirthNoBpjs.char.pregnantPartnerId = sp1.id;
  sBirthNoBpjs.char.addictions = ['Rokok'];
  advanceTurn(sBirthNoBpjs);
  const logsNoBpjs = (sBirthNoBpjs.journal || []).flatMap((g) => g.entries || []);
  const birthLogNoBpjs = logsNoBpjs.find((l) => /Biaya persalinan/.test(l.text));
  const smokeLog = logsNoBpjs.find((l) => /merokok atau alkohol selama masa kehamilan/.test(l.text));
  assert.ok(birthLogNoBpjs, 'Harus mencatat biaya persalinan di jurnal');
  assert.ok(!/terbantu BPJS aktif/.test(birthLogNoBpjs.text), 'Tanpa BPJS tidak boleh ditandai terbantu BPJS');
  assert.ok(smokeLog, 'Harus ada peringatan komplikasi rokok saat persalinan');

  const sBirthBpjs = makeAdultState({ gender: 'P', age: 26, cash: 30_000_000, seed: 55502 });
  const sp2 = addMarriedSpouse(sBirthBpjs, { gender: 'L', age: 28, monthlySalary: 0 });
  sBirthBpjs.char.bpjsStatus = 'mandiri_aktif';
  sBirthBpjs.char.pregnant = true;
  sBirthBpjs.char.pregnantPartnerId = sp2.id;
  advanceTurn(sBirthBpjs);
  const logsBpjs = (sBirthBpjs.journal || []).flatMap((g) => g.entries || []);
  const birthLogBpjs = logsBpjs.find((l) => /terbantu BPJS aktif/.test(l.text));
  assert.ok(birthLogBpjs, 'Dengan BPJS aktif biaya persalinan harus terbantu BPJS');
});

test('Kloter 1.4: Dewasa menikah/punya anak numpang orang tua bayar patungan 35%; menikah dengan rumah sendiri pindah mandiri & muncul Bapak Mertua', () => {
  // Dewasa lajang tanpa anak di rumah orang tua -> gratis (coveredByParents)
  const sSingle = makeAdultState({ age: 23, cash: 20_000_000, livingWithParents: true });
  const resSingle = applyAnnualLifestyle(sSingle, currentYear(sSingle));
  assert.equal(resSingle.coveredByParents, true);
  assert.equal(resSingle.cost, 0);

  // Dewasa menikah masih di rumah orang tua -> patungan 35%
  const sMarriedHome = makeAdultState({ age: 26, cash: 20_000_000, livingWithParents: true });
  addMarriedSpouse(sMarriedHome, { monthlySalary: 0 });
  const resMarried = applyAnnualLifestyle(sMarriedHome, currentYear(sMarriedHome));
  assert.equal(resMarried.coveredByParents, false);
  assert.equal(resMarried.sharedWithParents, true);
  assert.ok(resMarried.cost > 0, 'Pasangan menikah di rumah orang tua wajib ikut patungan rumah tangga');

  // Menikah saat sudah punya rumah sendiri -> otomatis keluar dari livingWithParents & lahir mertua
  const sWed = makeAdultState({ age: 27, cash: 100_000_000, livingWithParents: true, seed: 88801 });
  sWed.finance.properties = [{ id: 'h1', name: 'Rumah Subsidi', value: 250_000_000, isLand: false }];
  const fiance = addMarriedSpouse(sWed, { role: 'Tunangan', closeness: 90, trust: 90 });
  fiance.inHousehold = false;
  const wedRes = performRoleRelAction(sWed, fiance.id, 'wedding');
  assert.equal(wedRes.ok, true);
  assert.equal(sWed.char.livingWithParents, false, 'Menikah saat punya rumah sendiri otomatis menempati rumah sendiri');
  const inLaws = sWed.npcs.filter((n) => n.group === 'in_laws');
  assert.ok(inLaws.some((n) => n.role === 'Ibu Mertua'), 'Ibu Mertua harus terbentuk saat menikah');
});

test('Kloter 1.5: Pensiun otomatis orang tua & pasangan usia 58+ dan pembagian warisan saat orang tua terakhir wafat', () => {
  const s = makeAdultState({ age: 32, cash: 10_000_000, seed: 77701 });
  const parents = s.npcs.filter((n) => n.group === 'parents' && n.alive);
  assert.ok(parents.length >= 1);
  // Set orang tua formal/ASN mendekati usia 58 & non-formal mendekati 58
  parents[0].age = 57;
  parents[0].job = 'PNS Daerah';
  parents[0].monthlySalary = 10_000_000;
  if (parents[1]) {
    parents[1].age = 57;
    parents[1].job = 'Pedagang Pasar';
    parents[1].monthlySalary = 5_000_000;
  }
  const sp = addMarriedSpouse(s, { age: 57, job: 'Manajer Operasional', monthlySalary: 12_000_000 });

  advanceTurn(s);

  assert.equal(parents[0].retired, true, 'Orang tua usia 58 harus otomatis pensiun');
  assert.equal(parents[0].monthlySalary, 3_500_000, 'Pensiun formal/ASN menerima 35% dana pensiun');
  if (parents[1]) {
    assert.equal(parents[1].retired, true);
    assert.equal(parents[1].monthlySalary, 0, 'Pekerja informal pensiun tidak mendapat gaji pensiun bulanan');
  }
  assert.equal(sp.retired, true, 'Pasangan usia 58 juga otomatis pensiun');
  assert.equal(sp.monthlySalary, Math.round(12_000_000 * 0.35));

  // Tes pembagian warisan dengan saudara kandung
  const sInherit = makeAdultState({ age: 40, cash: 5_000_000, strata: 'kaya', seed: 77702 });
  sInherit.npcs.filter((n) => n.group === 'parents').forEach((p) => {
    p.alive = false;
    p.savings = 200_000_000;
  });
  // Pastikan ada tepat 1 saudara kandung hidup
  sInherit.npcs = sInherit.npcs.filter((n) => n.group !== 'siblings');
  sInherit.npcs.push(createNpc(getRng(sInherit), { role: 'Kakak', group: 'siblings', gender: 'L', age: 43, alive: true }));

  const cashBefore = sInherit.finance.cash;
  const inhRes = processParentInheritance(sInherit, currentYear(sInherit));
  assert.equal(inhRes.distributed, true);
  assert.equal(inhRes.heirCount, 2, 'Warisan dibagi antara pemain + 1 saudara kandung hidup');
  assert.ok(inhRes.share > 0);
  assert.equal(sInherit.finance.cash, cashBefore + inhRes.share);

  // Jika dicoret dari KK -> tidak menerima warisan
  const sDis = makeAdultState({ age: 40, cash: 5_000_000, strata: 'kaya', seed: 77703 });
  sDis.char.kkStatus = 'dicoret';
  sDis.npcs.filter((n) => n.group === 'parents').forEach((p) => { p.alive = false; p.savings = 100_000_000; });
  const disRes = processParentInheritance(sDis, currentYear(sDis));
  assert.equal(disRes.disinherited, true);
  assert.equal(disRes.share, 0);
  assert.equal(sDis.finance.cash, 5_000_000);
});

test('Kloter 1.6: Gana-gini menyeluruh (investasi & emas ikut dibagi, bank dormant tetap utuh, rasio kesalahan) + nafkah anak pasca cerai tanpa double-billing', () => {
  // 1. Gana-gini mencairkan investasi & emas bila kas kecil, sambil tetap melindungi rekening dormant
  const sDiv = makeAdultState({ age: 33, cash: 10_000_000, seed: 99901 });
  const year = currentYear(sDiv);
  openBankAccount(sDiv, { initialDeposit: 1_500_000 });
  sDiv.finance.cash = 10_000_000;
  sDiv.finance.bankAccount.balance = 50_000_000;
  sDiv.finance.bankAccount.dormant = true; // Rekening dormant harus diabaikan!
  sDiv.finance.investments = { deposito: 40_000_000, reksadana: 30_000_000, saham: 20_000_000, sbn: 0 };
  sDiv.finance.goldGrams = 10;
  const goldUnit = eraCost(1_450_000, year);
  const expectedDivisible = 10_000_000 + 40_000_000 + 30_000_000 + 20_000_000 + Math.round(10 * goldUnit);

  const splitPlayerFault = splitDivorceAssets(sDiv, 'Sari', { fault: 'player' });
  assert.equal(splitPlayerFault, Math.round(expectedDivisible * 0.40), 'Salah pemain: gana-gini 40% dari total aset cair + investasi + emas');
  assert.equal(sDiv.finance.bankAccount.balance, 50_000_000, 'Rekening bank dormant tidak boleh disentuh saat cerai');
  assert.ok(sDiv.finance.investments.deposito < 40_000_000, 'Investasi deposito harus ikut dicairkan untuk melunasi gana-gini');

  // 2. Rasio kesalahan pasangan (25%) di resolvePartnerAffairEvent
  const sAffair = makeAdultState({ age: 31, cash: 100_000_000, seed: 99902 });
  const spAffair = addMarriedSpouse(sAffair, { monthlySalary: 5_000_000, financeShared: true });
  spAffair.partnerCheatingActive = true;
  const kid = addChild(sAffair, { age: 4, otherParentId: spAffair.id });
  const resAffair = resolvePartnerAffairEvent(sAffair, 'break_up_divorce');
  assert.equal(resAffair.ok, true);
  assert.equal(resAffair.split, 25_000_000, 'Salah pasangan: gana-gini hanya 25%');
  assert.equal(spAffair.financeShared, false);
  assert.equal(spAffair.childSupportActive, true, 'Cerai dengan anak <18 mengaktifkan nafkah anak');
  assert.ok(spAffair.childSupportChildIds.includes(kid.id));

  // 3. Nafkah anak ditagih di processAnnualHouseholdEconomy dan TIDAK di-double-bill dengan biaya anak reguler
  const econ1 = processAnnualHouseholdEconomy(sAffair, currentYear(sAffair));
  assert.ok(econ1.childSupportCost > 0, 'Nafkah anak pasca cerai harus ditagih tahunan');
  assert.equal(econ1.childCost, 0, 'Anak yang sudah dibayar lewat nafkah cerai tidak boleh kena double-billing');

  // Saat anak menginjak 18 tahun -> kewajiban nafkah otomatis berhenti
  kid.age = 18;
  const econ2 = processAnnualHouseholdEconomy(sAffair, currentYear(sAffair));
  assert.equal(econ2.childSupportCost, 0);
  assert.equal(spAffair.childSupportActive, false, 'Nafkah anak otomatis nonaktif ketika semua anak mencapai 18 tahun');

  // 4. Konfrontasi selingkuh pemain (leave_for_affair) -> 40% gana-gini & childSupport aktif
  const sCheat = makeAdultState({ age: 34, cash: 100_000_000, seed: 99903 });
  const spCheat = addMarriedSpouse(sCheat, { monthlySalary: 4_000_000 });
  addChild(sCheat, { age: 6, otherParentId: spCheat.id });
  const resCheat = resolveCheatingConfrontation(sCheat, 'leave_for_affair', { affairName: 'Rina' });
  assert.equal(resCheat.ok, true);
  assert.equal(resCheat.split, 40_000_000, 'Pemain selingkuh & meninggalkan pasangan -> gana-gini 40%');
  assert.equal(spCheat.childSupportActive, true);
});

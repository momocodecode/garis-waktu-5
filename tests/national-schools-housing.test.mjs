import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { CITIES, getCity } from '../data/eras.js?v=v45';
import { ABROAD_COUNTRIES } from '../data/visa-rules-data.js?v=v45';
import {
  getSchoolsForLevel, evaluateSchoolAdmission, enrollInstitution,
  actionRequestDropOut, generateAutoReportCard
} from '../engine/education-engine.js?v=v45';
import {
  getHousingOptionsForSchool, changeStudentHousing, processAnnualStudentHousing,
  clearStudentHousingOnLeave, computeHousingCostYearly, isSchoolAtOriginCity,
  evaluateOutOfCityParentConsent
} from '../engine/student-housing-engine.js?v=v45';
import { getWeeklySummary, setScheduleHours, applyWeeklyScheduleOnNewYear } from '../engine/schedule-engine.js?v=v45';
import { applyAnnualLifestyle, openBankAccount, depositToBank } from '../engine/finance-engine.js?v=v45';
import { isSameLocationWithNpc } from '../engine/partner-engine.js?v=v45';
import { finalizeJobApplication } from '../engine/career-assets-engine.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { renderEduSchoolPickerModal } from '../ui/edu-school-picker.js?v=v45';

function makeStudentState({
  age = 15,
  cityId = 'jakarta',
  gender = 'L',
  religion = 'Islam',
  cash = 500_000_000,
  intel = 92,
  rapor = 92,
  discipline = 85,
  repKeluarga = 70,
  wealth = 900_000_000,
  parenting = 'hangat',
  seed = 424242
} = {}) {
  const s = createNewGame({
    name: 'Tester Pelajar',
    gender,
    cityId,
    religion,
    seed
  });
  s.char.age = age;
  s.char.cityId = cityId;
  s.char.originCityId = cityId;
  s.char.gender = gender;
  s.char.religion = religion;
  s.char.parenting = parenting;
  s.char.stats.kecerdasan = intel;
  s.char.hidden.disiplin = discipline;
  s.char.stats.kesehatan = 85;
  s.char.hidden.stres = 20;
  s.char.stats.kebahagiaan = 75;
  s.char.reputation.keluarga = repKeluarga;
  s.finance.cash = cash;
  s.finance.parentBudgetYearly = Math.max(0, Math.round(wealth * 0.3));
  s.char.livingWithParents = true;
  s.char.livingArrangement = 'orang_tua';
  s.edu.statusAktif = 'siap_daftar';
  s.edu.nilaiRapor = rapor;
  s.edu.lastReportCard = { avg: rapor };
  for (const p of s.npcs.filter((n) => n.group === 'parents')) {
    p.monthlySalary = Math.round(wealth / 30);
    p.savings = wealth;
    p.closeness = 90;
    p.openMinded = 85;
    p.trait = 'Suportif';
    p.cityId = cityId;
  }
  return s;
}

function makeFakeDom() {
  const fakeRoot = {
    innerHTML: '',
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  const prev = globalThis.document;
  globalThis.document = {
    querySelector() { return null; },
    createElement() {
      return {
        innerHTML: '',
        style: {},
        dataset: {},
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener() {},
        querySelector() { return null; },
        querySelectorAll() { return []; }
      };
    }
  };
  return {
    fakeRoot,
    restore() {
      if (prev === undefined) delete globalThis.document;
      else globalThis.document = prev;
    }
  };
}

test('Geography & getCity(): study cities exist, never fallback to Madiun, and study-only cities stay hidden from birthSelectable', () => {
  const studyOnlyCities = ['serpong', 'bogor', 'solo', 'magelang', 'ponorogo', 'toba'];
  const promotedBirthCities = ['malang', 'padang'];
  for (const cid of [...studyOnlyCities, ...promotedBirthCities]) {
    const city = getCity(cid);
    assert.equal(city.id, cid, `getCity('${cid}') must return exact city instead of fallback`);
    assert.notEqual(city.name, 'Madiun');
    assert.ok(city.costIdx > 0.5 && city.costIdx < 2.0, `city '${cid}' needs realistic costIdx`);
  }
  for (const cid of studyOnlyCities) {
    assert.equal(getCity(cid).birthSelectable, false, `study-only city '${cid}' should have birthSelectable: false`);
  }
  for (const cid of promotedBirthCities) {
    assert.equal(getCity(cid).birthSelectable, true, `promoted city '${cid}' should be birthSelectable: true`);
  }

  const birthChoices = CITIES.filter((c) => c.birthSelectable !== false);
  for (const cid of studyOnlyCities) {
    assert.equal(birthChoices.some((c) => c.id === cid), false, `'${cid}' must not appear on birth screen`);
  }

  const smaList = getSchoolsForLevel('SMA', 2026, 'jakarta');
  assert.equal(smaList.find((s) => s.id === 'nat_sma_pradita')?.cityId, 'solo');
  assert.equal(smaList.find((s) => s.id === 'nat_sma_tarnus')?.cityId, 'magelang');
  assert.equal(smaList.find((s) => s.id === 'nat_sma_unggul_del')?.cityId, 'toba');
  assert.equal(smaList.find((s) => s.id === 'nat_sma_gontor')?.cityId, 'ponorogo');
  assert.equal(smaList.find((s) => s.id === 'nat_sma_gontor_putri')?.cityId, 'ponorogo');

  const uniList = getSchoolsForLevel('KULIAH', 2026, 'jakarta');
  assert.equal(uniList.find((s) => s.id === 'nat_pt_ipb')?.cityId, 'bogor');
  assert.equal(uniList.find((s) => s.id === 'pt_ub')?.cityId, 'malang');
  assert.equal(uniList.find((s) => s.id === 'nat_pt_unand')?.cityId, 'padang');
  assert.equal(uniList.find((s) => s.id === 'nat_pt_uns')?.cityId, 'solo');
  assert.equal(uniList.find((s) => s.id === 'nat_pt_unpam')?.cityId, 'serpong');
  assert.equal(uniList.find((s) => s.id === 'kd_aal')?.cityId, 'surabaya');
  assert.equal(uniList.find((s) => s.id === 'kd_aal')?.housingMode, 'boarding_mandatory');
  assert.equal(uniList.find((s) => s.id === 'kd_aau')?.cityId, 'yogyakarta');
  assert.equal(uniList.find((s) => s.id === 'kd_akpol')?.cityId, 'semarang');
});

test('National catalog: unique IDs/names/ranks, zero Dalam Kota vs Luar Kota overlap across 23 birth cities, 17 abroad countries intact', () => {
  const birthCities = CITIES.filter((c) => c.birthSelectable !== false);
  assert.equal(birthCities.length, 23);

  for (const level of ['SD', 'SMP', 'SMA', 'KULIAH']) {
    const all = getSchoolsForLevel(level, 2026, null);
    const ids = new Set();
    const names = new Set();
    const ranks = new Set();

    for (const s of all) {
      assert.equal(ids.has(s.id), false, `Duplicate ID in ${level}: ${s.id}`);
      ids.add(s.id);
      const nk = s.name.trim().toLowerCase();
      assert.equal(names.has(nk), false, `Duplicate name in ${level}: ${s.name}`);
      names.add(nk);
      if (s.nationalRank != null) {
        assert.equal(ranks.has(s.nationalRank), false, `Duplicate nationalRank #${s.nationalRank} in ${level} (${s.name})`);
        ranks.add(s.nationalRank);
      }
    }
    assert.ok(ranks.size >= 5, `${level} must have ranked national institutions`);

    for (const c of birthCities) {
      const st = { char: { cityId: c.id, originCityId: c.id } };
      const list = getSchoolsForLevel(level, 2026, c.id);
      const local = list.filter((s) => !s.isAbroad && isSchoolAtOriginCity(st, s));
      const out = list.filter((s) => !s.isAbroad && !isSchoolAtOriginCity(st, s));
      const minLocal = (level === 'KULIAH' && c.type === 'desa') ? 1 : 2;
      assert.ok(local.length >= minLocal, `${level} in ${c.id} must retain local schools (got ${local.length})`);
      assert.ok(out.length >= 2, `${level} in ${c.id} must expose out-of-city schools`);
      for (const l of local) {
        assert.equal(out.some((o) => o.id === l.id), false, `Overlap between local & out-of-city for ${l.id} in ${c.id}`);
      }
      const firstIsLocalOrRegional = isSchoolAtOriginCity(st, list[0])
        || (level === 'KULIAH' && c.type === 'desa' && Array.isArray(list[0].cities) && list[0].cities.includes(c.id));
      assert.equal(firstIsLocalOrRegional, true, `${level} in ${c.id} must sort local/regional first (got ${list[0]?.id})`);
    }
  }

  // Spot check Jakarta vs Yogyakarta anti-overlap
  const jktState = { char: { cityId: 'jakarta', originCityId: 'jakarta' } };
  const jktSd = getSchoolsForLevel('SD', 2026, 'jakarta');
  assert.ok(jktSd.some((s) => s.id === 'nat_sd_mentari' && isSchoolAtOriginCity(jktState, s)));
  const jktSma = getSchoolsForLevel('SMA', 2026, 'jakarta');
  assert.equal(jktSma.find((s) => s.id === 'sma_jkt_8')?.nationalRank, 4);
  assert.equal(jktSma.find((s) => s.id === 'sma_jkt_kanisius')?.nationalRank, 6);
  assert.equal(jktSma.find((s) => s.id === 'sma_jkt_labschool')?.nationalRank, 13);
  assert.equal(jktSma.find((s) => s.id === 'sma_jkt_28')?.nationalRank, 14);

  const ygState = { char: { cityId: 'yogyakarta', originCityId: 'yogyakarta' } };
  const ygSd = getSchoolsForLevel('SD', 2026, 'yogyakarta');
  assert.ok(ygSd.some((s) => s.id === 'nat_sd_pesantren_bq' && isSchoolAtOriginCity(ygState, s)));
  const ygSma = getSchoolsForLevel('SMA', 2026, 'yogyakarta');
  assert.equal(ygSma.find((s) => s.id === 'sma_yg_3')?.nationalRank, 12);
  assert.ok(isSchoolAtOriginCity(ygState, ygSma.find((s) => s.id === 'sma_yg_3')));

  const smpJkt = getSchoolsForLevel('SMP', 2026, 'jakarta');
  assert.equal(smpJkt.find((s) => s.id === 'smp_jkt_labschool')?.nationalRank, 2);
  assert.equal(smpJkt.find((s) => s.id === 'smp_bdg_5'), undefined);
  assert.equal(smpJkt.find((s) => s.id === 'nat_smp_boarding_cahaya')?.nationalRank, 6);
  const smpBdg = getSchoolsForLevel('SMP', 2026, 'bandung');
  assert.equal(smpBdg.find((s) => s.id === 'smp_bdg_5')?.nationalRank, 3);

  // SD/SMP out-of-city restricted to boarding/pesantren/internasional
  for (const lvl of ['SD', 'SMP']) {
    const list = getSchoolsForLevel(lvl, 2026, 'jakarta');
    for (const s of list) {
      if (!s.isAbroad && s.cityId && s.cityId !== 'local' && s.cityId !== 'jakarta') {
        assert.ok(
          s.housingMode === 'boarding_mandatory' || ['boarding', 'pesantren', 'internasional'].includes(s.schoolType),
          `${lvl} out-of-city school ${s.id} must be boarding/pesantren/internasional`
        );
      }
    }
  }

  // All 17 abroad countries and 20 campuses kept intact
  const uniList = getSchoolsForLevel('KULIAH', 2026, 'jakarta');
  const abroadUnis = uniList.filter((s) => s.isAbroad);
  const abroadCountries = new Set(abroadUnis.map((s) => s.country));
  assert.equal(abroadUnis.length, 20);
  assert.ok(abroadCountries.size >= 17);
  assert.ok(ABROAD_COUNTRIES.length >= 17);
});

test('Admission gates: religionReq, genderReq, reqs.zonasiLocalOnly + waiveZonasi, and parent consent parenting/economy', () => {
  const nonMuslim = makeStudentState({ religion: 'Kristen', gender: 'L', cityId: 'jakarta' });
  const smaList = getSchoolsForLevel('SMA', 2026, 'jakarta');
  const manIc = smaList.find((s) => s.id === 'nat_sma_man_ic_serpong');
  const gontorPutra = smaList.find((s) => s.id === 'nat_sma_gontor');
  const gontorPutriSma = smaList.find((s) => s.id === 'nat_sma_gontor_putri');

  assert.equal(evaluateSchoolAdmission(nonMuslim, 'SMA', manIc).regularOk, false);
  assert.match(evaluateSchoolAdmission(nonMuslim, 'SMA', manIc).reason || '', /Islam/i);
  assert.equal(evaluateSchoolAdmission(nonMuslim, 'SMA', gontorPutra).regularOk, false);

  const muslimGirl = makeStudentState({ religion: 'Islam', gender: 'P', cityId: 'jakarta' });
  assert.equal(evaluateSchoolAdmission(muslimGirl, 'SMA', gontorPutra).regularOk, false);
  assert.match(evaluateSchoolAdmission(muslimGirl, 'SMA', gontorPutra).reason || '', /Putra/i);
  assert.equal(evaluateSchoolAdmission(nonMuslim, 'SMA', gontorPutriSma).regularOk, false);

  const muslimBoy = makeStudentState({ religion: 'Islam', gender: 'L', cityId: 'jakarta' });
  assert.equal(evaluateSchoolAdmission(muslimBoy, 'SMA', gontorPutriSma).regularOk, false);
  assert.match(evaluateSchoolAdmission(muslimBoy, 'SMA', gontorPutriSma).reason || '', /Putri/i);

  // Check reqs.zonasiLocalOnly (strictly not skipped!)
  const outCityStudent = makeStudentState({ age: 15, cityId: 'madiun', intel: 95, rapor: 95 });
  const outCitySma = getSchoolsForLevel('SMA', 2026, 'madiun');
  const sman8 = outCitySma.find((s) => s.id === 'sma_jkt_8');
  assert.ok(sman8 && sman8.reqs.zonasiLocalOnly === true);
  const evZ = evaluateSchoolAdmission(outCityStudent, 'SMA', sman8);
  assert.equal(evZ.regularOk, false, 'Out-of-city regular zonasi must be blocked');
  assert.ok(evZ.altTracks.some((t) => t.waiveZonasi && t.eligible), 'Out-of-city zonasi school must offer eligible waiveZonasi track');

  // Parent consent reflects parenting style and family economics
  const tarnus = smaList.find((s) => s.id === 'nat_sma_tarnus');
  const warmRich = makeStudentState({ age: 15, cityId: 'jakarta', parenting: 'hangat', wealth: 900_000_000 });
  const strictPoor = makeStudentState({ age: 15, cityId: 'jakarta', parenting: 'overprotektif', wealth: 5_000_000, cash: 0, repKeluarga: 35 });
  for (const p of strictPoor.npcs.filter((n) => n.group === 'parents')) {
    p.closeness = 50;
    p.openMinded = 45;
    p.trait = 'Overprotektif';
  }
  const cWarm = evaluateOutOfCityParentConsent(warmRich, tarnus);
  const cStrict = evaluateOutOfCityParentConsent(strictPoor, tarnus);
  assert.equal(cWarm.approved, true);
  assert.equal(cStrict.approved, false);
  assert.equal(cStrict.economyLow, true);
  assert.ok(cStrict.score < cWarm.score);
  assert.match(cStrict.reason || '', /ekonomi|overprotektif/i);
});

test('Student housing rules: minor local rumah_ortu only, boarding_mandatory lock, costIdx scaling, rep gate, bank funding, Anak Rantau, LDR', () => {
  // Local < 18 day school must ONLY offer rumah_ortu (no kos leak!)
  const localChild = makeStudentState({ age: 6, cityId: 'jakarta' });
  const sdLocal = getSchoolsForLevel('SD', 2026, 'jakarta').find((s) => s.id === 'sd_jkt_menteng01');
  const sdOpts = getHousingOptionsForSchool(localChild, sdLocal);
  assert.equal(sdOpts.length, 1);
  assert.equal(sdOpts[0].id, 'rumah_ortu');

  // Boarding mandatory locks to [asrama] and relocates character
  const teen = makeStudentState({ age: 15, cityId: 'jakarta', cash: 200_000_000 });
  const tarnus = getSchoolsForLevel('SMA', 2026, 'jakarta').find((x) => x.id === 'nat_sma_tarnus');
  const tarnusOpts = getHousingOptionsForSchool(teen, tarnus);
  assert.equal(tarnusOpts.length, 1);
  assert.equal(tarnusOpts[0].id, 'asrama');
  assert.equal(tarnusOpts[0].mandatory, true);
  const enrTarnus = enrollInstitution(teen, 'SMA', 'nat_sma_tarnus', null, null, { housingId: 'asrama' });
  assert.equal(enrTarnus.ok, true, enrTarnus.msg);
  assert.equal(teen.edu.housing.type, 'asrama');
  assert.equal(teen.char.cityId, 'magelang');
  assert.equal(teen.char.originCityId, 'jakarta');
  assert.equal(teen.char.livingWithParents, false);
  assert.ok(teen.char.traits.includes('Anak Rantau'));

  // Kos cost scales by target city costIdx: Jakarta > Bogor > Yogyakarta
  const ipb = getSchoolsForLevel('KULIAH', 2026, 'jakarta').find((x) => x.id === 'nat_pt_ipb');
  const kosJkt = computeHousingCostYearly(ipb, 'kos_standar', 'jakarta');
  const kosBgr = computeHousingCostYearly(ipb, 'kos_standar', 'bogor');
  const kosYk = computeHousingCostYearly(ipb, 'kos_standar', 'yogyakarta');
  assert.ok(kosJkt > kosBgr && kosBgr > kosYk, `Expected Jakarta (${kosJkt}) > Bogor (${kosBgr}) > Yogya (${kosYk})`);

  // numpang_saudara repKeluarga gate
  const lowRep = makeStudentState({ age: 18, cityId: 'jakarta', repKeluarga: 40 });
  const lowRepOpts = getHousingOptionsForSchool(lowRep, ipb);
  assert.equal(lowRepOpts.find((o) => o.id === 'numpang_saudara')?.locked, true);
  const highRep = makeStudentState({ age: 18, cityId: 'jakarta', repKeluarga: 70 });
  const highRepOpts = getHousingOptionsForSchool(highRep, ipb);
  assert.equal(highRepOpts.find((o) => o.id === 'numpang_saudara')?.locked, false);

  // Add a Jakarta partner before enrolling at IPB Bogor
  lowRep.npcs.push({
    id: 'npc_partner_jkt',
    name: 'Nadia',
    group: 'partner',
    role: 'Pacar',
    alive: true,
    cityId: 'jakarta',
    location: 'jakarta'
  });

  // Insufficient cash + bank must fail cleanly without mutating cityId/housing
  const broke = makeStudentState({ age: 18, cityId: 'jakarta', cash: 100_000, wealth: 0 });
  for (const p of broke.npcs.filter((n) => n.group === 'parents')) {
    p.monthlySalary = 0;
    p.savings = 0;
  }
  const failEnroll = enrollInstitution(broke, 'KULIAH', 'nat_pt_ipb', 'informatika', null, { housingId: 'kos_eksklusif' });
  assert.equal(failEnroll.ok, false);
  assert.equal(broke.char.cityId, 'jakarta', 'Failed housing payment must not relocate character');
  assert.equal(broke.edu.housing, null, 'Failed housing payment must not activate housing');

  // Adult enrollment with cash in bank succeeds via coverShortfallFromAdultBank
  const banker = makeStudentState({ age: 19, cityId: 'jakarta', cash: 2_000_000, wealth: 0 });
  for (const p of banker.npcs.filter((n) => n.group === 'parents')) {
    p.monthlySalary = 0;
    p.savings = 0;
  }
  banker.char.licenses.ktp = true;
  assert.equal(openBankAccount(banker, { initialDeposit: 500_000 }).ok, true);
  banker.finance.cash = 100_000_000;
  assert.equal(depositToBank(banker, 90_000_000).ok, true);
  banker.finance.cash = 500_000;
  const bankEnroll = enrollInstitution(banker, 'KULIAH', 'nat_pt_ipb', 'informatika', null, { housingId: 'kos_standar' });
  assert.equal(bankEnroll.ok, true, bankEnroll.msg);
  assert.equal(banker.char.cityId, 'bogor');
  assert.ok(banker.finance.bankAccount.balance < 90_000_000, 'Enrollment should draw shortfall from adult bank');

  // Relocating to Bogor triggers LDR for Jakarta partner and parents
  const res = enrollInstitution(lowRep, 'KULIAH', 'nat_pt_ipb', 'informatika', null, { housingId: 'kos_eksklusif' });
  assert.equal(res.ok, true, res.msg);
  assert.equal(lowRep.char.cityId, 'bogor');
  assert.equal(lowRep.char.originCityId, 'jakarta');
  assert.equal(lowRep.char.livingWithParents, false);
  assert.ok(lowRep.char.traits.includes('Anak Rantau'));
  assert.equal(isSameLocationWithNpc(lowRep, lowRep.npcs.find((n) => n.id === 'npc_partner_jkt')), false);
  assert.equal(isSameLocationWithNpc(lowRep, lowRep.npcs.find((n) => n.group === 'parents')), false);
});

test('Mid-study kos change, minor parent billing priority, downgrade without negative cash, zero double-charge, leave cleanup', () => {
  // Minor at boarding school: parents cover before draining minor cash
  const minor = makeStudentState({ age: 15, cityId: 'jakarta', cash: 50_000_000, wealth: 900_000_000 });
  const enrMinor = enrollInstitution(minor, 'SMA', 'nat_sma_pradita', null, null, { housingId: 'asrama' });
  assert.equal(enrMinor.ok, true);
  const cashBeforeMinor = minor.finance.cash;
  const minorBill = processAnnualStudentHousing(minor);
  assert.equal(minorBill.coveredByParents, true);
  assert.equal(minor.finance.cash, cashBeforeMinor, 'Minor cash must not be drained when parents can support');
  const minorLs = applyAnnualLifestyle(minor);
  assert.equal(minorLs.coveredByParents, true);

  // Adult mid-study kos change, anti double-charge, downgrade without negative cash
  const s = makeStudentState({ age: 19, cityId: 'jakarta', cash: 100_000_000 });
  const enr = enrollInstitution(s, 'KULIAH', 'nat_pt_ipb', 'informatika', null, { housingId: 'kos_eksklusif' });
  assert.equal(enr.ok, true, enr.msg);

  const chg = changeStudentHousing(s, 'kos_standar');
  assert.equal(chg.ok, true);
  assert.equal(s.edu.housing.type, 'kos_standar');

  const ls = applyAnnualLifestyle(s);
  assert.equal(ls.coveredByStudentHousing, true);

  s.finance.cash = 0;
  s.finance.parentBudgetYearly = 0;
  for (const p of s.npcs.filter((n) => n.group === 'parents')) {
    p.monthlySalary = 0;
    p.savings = 0;
  }
  const billRes = processAnnualStudentHousing(s);
  assert.equal(billRes.downgradedTo, 'kos_hemat');
  assert.equal(s.edu.housing.type, 'kos_hemat');
  assert.ok(s.finance.cash >= 0, 'Cash must never go negative');

  // Drop out clears housing and stops future billing
  actionRequestDropOut(s);
  assert.equal(s.edu.housing, null);
  assert.equal(processAnnualStudentHousing(s).skipped, true);

  // Under-18 leaving out-of-city boarding returns to originCityId
  clearStudentHousingOnLeave(minor, { returnToOrigin: true });
  assert.equal(minor.edu.housing, null);
  assert.equal(minor.char.cityId, 'jakarta');
});

test('Tier tradeoffs (gradingStrictness, freeHoursPenalty, numpang_saudara +2j, discipline/lang, alumniBonus) and Burnout curve', () => {
  // Compare Tier 1 (-8) vs Tier 3 (+3) with identical stats & RNG seed
  const t1 = makeStudentState({ age: 18, cityId: 'jakarta', intel: 80, rapor: 80, discipline: 75, seed: 77777 });
  const t3 = makeStudentState({ age: 18, cityId: 'jakarta', intel: 80, rapor: 80, discipline: 75, seed: 77777 });
  assert.equal(enrollInstitution(t1, 'KULIAH', 'pt_itb', 'informatika', null, { bypassSelection: true }).ok, true);
  assert.equal(enrollInstitution(t3, 'KULIAH', 'nat_pt_unpam', 'informatika', null, { bypassSelection: true }).ok, true);
  t1.edu.prevSubjectScores = {};
  t3.edu.prevSubjectScores = {};
  t1.char.stats = { ...t3.char.stats };
  t1.char.hidden = { ...t3.char.hidden };
  t1.edu.teachers = [];
  t3.edu.teachers = [];
  t1.rngState = t3.rngState = 98765;

  const repT1 = generateAutoReportCard(t1);
  const repT3 = generateAutoReportCard(t3);
  assert.ok(repT1.avg < repT3.avg, `Tier 1 avg (${repT1.avg}) must be strictly lower than Tier 3 avg (${repT3.avg})`);

  // freeHoursPenalty cuts remaining hours / increases mandatoryHours; numpang_saudara adds +2j
  const sumT1 = getWeeklySummary(t1);
  const sumT3 = getWeeklySummary(t3);
  assert.ok(sumT1.ctx.mandatoryHours > sumT3.ctx.mandatoryHours);
  assert.ok(sumT1.remainingHours < sumT3.remainingHours || sumT1.busyHours > sumT3.busyHours);

  const relStudent = makeStudentState({ age: 19, cityId: 'jakarta', repKeluarga: 80 });
  assert.equal(enrollInstitution(relStudent, 'KULIAH', 'nat_pt_ipb', 'informatika', null, { housingId: 'kos_standar' }).ok, true);
  const baseMandatory = getWeeklySummary(relStudent).ctx.mandatoryHours;
  assert.equal(changeStudentHousing(relStudent, 'numpang_saudara').ok, true);
  assert.equal(getWeeklySummary(relStudent).ctx.mandatoryHours, baseMandatory + 2);

  // disciplineBonus & langBoost apply on advanceTurn for boarding pesantren
  const gontor = makeStudentState({ age: 15, cityId: 'jakarta', religion: 'Islam', gender: 'L', cash: 200_000_000 });
  assert.equal(enrollInstitution(gontor, 'SMA', 'nat_sma_gontor', null, null, { housingId: 'asrama' }).ok, true);
  gontor.char.hidden.disiplin = 50;
  gontor.char.languages.jerman_arab = 10;
  gontor.char.languages.inggris = 10;
  advanceTurn(gontor);
  assert.ok(gontor.char.hidden.disiplin > 50, 'Boarding pesantren should boost discipline annually');
  assert.ok(gontor.char.languages.jerman_arab >= 18, 'Gontor should boost Arabic annually');
  assert.ok(gontor.char.languages.inggris >= 16, 'Gontor should boost English annually');

  // smaAlumniBonus boosts PTN admission eligibility
  const ui = getSchoolsForLevel('KULIAH', 2026, 'jakarta').find((s) => s.id === 'pt_ui');
  const noAlum = makeStudentState({ age: 18, cityId: 'jakarta', intel: ui.minIntel - 3, rapor: ui.minRapor - 1 });
  noAlum.edu.smaAlumniBonus = 0;
  const withAlum = makeStudentState({ age: 18, cityId: 'jakarta', intel: ui.minIntel - 3, rapor: ui.minRapor - 1 });
  withAlum.edu.smaAlumniBonus = 10;
  assert.equal(evaluateSchoolAdmission(noAlum, 'KULIAH', ui).regularOk, false);
  assert.equal(evaluateSchoolAdmission(withAlum, 'KULIAH', ui).regularOk, true);

  // highestAlumniBonus boosts career hiring chance over 120 deterministic trials
  let winsAlum = 0;
  let winsNone = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const a = makeStudentState({ age: 23, cityId: 'jakarta', intel: 50, discipline: 50, seed });
    const b = makeStudentState({ age: 23, cityId: 'jakarta', intel: 50, discipline: 50, seed });
    a.edu.institusi = { tier: 3, tradeoffs: { alumniBonus: 10 } };
    a.edu.highestAlumniBonus = 10;
    b.edu.institusi = { tier: 3, tradeoffs: { alumniBonus: 0 } };
    b.edu.highestAlumniBonus = 0;
    const ra = finalizeJobApplication(a, 'admin_swasta', false);
    const rb = finalizeJobApplication(b, 'admin_swasta', false);
    if (ra.ok) winsAlum++;
    if (rb.ok) winsNone++;
  }
  assert.ok(winsAlum > winsNone, `Expected alumniBonus wins (${winsAlum}) > none (${winsNone})`);

  // Burnout curve: year 1 warning, year 2 penalty on health & report card + badge, sleep >= 56 recovers
  const s = makeStudentState({ age: 15, cityId: 'jakarta', intel: 85, rapor: 85, seed: 55555 });
  assert.equal(enrollInstitution(s, 'SMA', 'sma_jkt_8', null, null, { bypassSelection: true }).ok, true);
  setScheduleHours(s, 'tidur', 42);

  applyWeeklyScheduleOnNewYear(s);
  assert.equal(s.char.lowRestStreak, 1);
  assert.equal(Boolean(s.char.isBurnout), false);
  assert.match(getWeeklySummary(s).sleepStatus, /Jam tidur tipis — rawan Burnout tahun depan/i);

  const hpBefore = s.char.stats.kesehatan;
  applyWeeklyScheduleOnNewYear(s);
  assert.equal(s.char.lowRestStreak, 2);
  assert.equal(s.char.isBurnout, true);
  assert.ok(s.char.stats.kesehatan < hpBefore, 'Burnout must reduce health');

  const healthyClone = JSON.parse(JSON.stringify(s));
  healthyClone.char.isBurnout = false;
  healthyClone.char.lowRestStreak = 0;
  const repBurnout = generateAutoReportCard(s);
  const repNormal = generateAutoReportCard(healthyClone);
  assert.ok(repBurnout.avg < repNormal.avg, `Burnout avg (${repBurnout.avg}) must be lower than normal (${repNormal.avg})`);
  assert.ok(repBurnout.badges.includes('Burnout'), 'Burnout report card must include Burnout badge');

  setScheduleHours(s, 'tidur', 56);
  applyWeeklyScheduleOnNewYear(s);
  assert.equal(s.char.lowRestStreak, 0);
  assert.equal(s.char.isBurnout, false);
});

test('UI Picker: conditional Luar Negeri tab, Asrama / Boarding label, housing step shown for out-of-city and skipped for local minor', () => {
  const dom = makeFakeDom();
  try {
    const ctx = { tempModal: null, toast() {}, save() {}, refresh() {} };

    const sSd = makeStudentState({ age: 6, cityId: 'jakarta' });
    renderEduSchoolPickerModal(
      dom.fakeRoot, sSd, ctx,
      { type: 'edu_transition', nextLevel: 'SD', title: 'Pilih SD' },
      { isFromQueue: false, canClose: true, dismissEdu() {}, rerender() {} }
    );
    assert.equal(dom.fakeRoot.innerHTML.includes('data-ftab="abroad"'), false, 'SD must NOT show Luar Negeri tab');
    assert.equal(dom.fakeRoot.innerHTML.includes('Asrama / Boarding'), true, 'SD must show Asrama / Boarding tab');

    // Local minor day school detail skips housing step button text
    renderEduSchoolPickerModal(
      dom.fakeRoot, sSd, ctx,
      { type: 'edu_transition', nextLevel: 'SD', title: 'Pilih SD', _detailSchoolId: 'sd_jkt_menteng01' },
      { isFromQueue: false, canClose: true, dismissEdu() {}, rerender() {} }
    );
    assert.equal(dom.fakeRoot.innerHTML.includes('Lanjut Pilih Tempat Tinggal'), false, 'Local minor SD must skip housing step');

    // KULIAH shows Luar Negeri tab and housing step with combined budget comparison
    const sUni = makeStudentState({ age: 18, cityId: 'jakarta' });
    renderEduSchoolPickerModal(
      dom.fakeRoot, sUni, ctx,
      { type: 'edu_transition', nextLevel: 'KULIAH', title: 'Pilih Kampus' },
      { isFromQueue: false, canClose: true, dismissEdu() {}, rerender() {} }
    );
    assert.equal(dom.fakeRoot.innerHTML.includes('data-ftab="abroad"'), true, 'KULIAH MUST show Luar Negeri tab');
    assert.equal(dom.fakeRoot.innerHTML.includes('Asrama / Boarding'), true, 'KULIAH must show Asrama / Boarding tab');

    renderEduSchoolPickerModal(
      dom.fakeRoot, sUni, ctx,
      { type: 'edu_transition', nextLevel: 'KULIAH', title: 'Pilih Kampus', _detailSchoolId: 'nat_pt_ipb', _housingStep: true, _housingId: 'kos_standar' },
      { isFromQueue: false, canClose: true, dismissEdu() {}, rerender() {} }
    );
    assert.equal(dom.fakeRoot.innerHTML.includes('Total Gabungan / Tahun'), true);
    assert.equal(dom.fakeRoot.innerHTML.includes('Anggaran keluarga / tabungan'), true);
  } finally {
    dom.restore();
  }
});

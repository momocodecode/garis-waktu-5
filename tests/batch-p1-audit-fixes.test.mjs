import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import {
  ensureFinanceState, openBankAccount, coverShortfallFromAdultBank
} from '../engine/finance-engine.js?v=v45';
import {
  ensureCreditState, processAnnualLoansAndCredit
} from '../engine/credit-pinjol-engine.js?v=v45';
import {
  sellVehicleItem, renovateProperty, toggleRentProperty, sellPropertyItem,
  usePossession, maintainPossession, toggleMuseumDisplay, giftPossessionToNpc,
  pawnPossession, sellPossession
} from '../engine/assets-shop-engine.js?v=v45';
import {
  workAction, interactCoworker, firePlayer, begJobBack,
  withdrawBusinessCash, injectBusinessCapital, closeBusiness, buyVehicle,
  tradeGold, investMoney
} from '../engine/career-assets-engine.js?v=v45';
import { resolveTuitionArrearsChoice } from '../engine/abroad-engine.js?v=v45';
import { performRoleRelAction } from '../engine/relationship-engine.js?v=v45';
import {
  ensurePhoneState, topUpEwallet, transferViaMbanking, payBillViaPhone
} from '../engine/phone-engine.js?v=v45';

function makeAdult(opts = {}) {
  const s = createNewGame({
    name: 'Bagas Pratama',
    gender: 'L',
    birthYear: opts.birthYear ?? 1998,
    cityId: 'jakarta',
    religion: 'Islam',
    mode: 'santai',
    seed: opts.seed ?? 20260420
  });
  s.char.age = opts.age ?? 26;
  s.char.country = opts.country ?? 'Indonesia';
  s.char.licenses.ktp = true;
  s.finance.cash = opts.cash ?? 10_000_000;
  ensureFinanceState(s);
  ensureCreditState(s);
  return s;
}

test('P1.1: processAnnualLoansAndCredit skips interactive incident modals when player is in prison', () => {
  const s = makeAdult({ cash: 0 });
  s.char.inPrison = 2;
  s.modalQueue = [];
  s.finance.loans = [
    {
      id: 'ln_official',
      kind: 'pinjol_legal',
      label: 'Pinjol Resmi',
      principal: 5_000_000,
      amount: 5_000_000,
      rate: 0.12,
      tenorLeft: 2,
      annualInstallment: 2_500_000,
      reportsSlik: true,
      ojkCapped: true,
      missedCount: 1
    },
    {
      id: 'ln_illegal',
      kind: 'pinjol_ilegal',
      label: 'Pinjol Gelap',
      principal: 2_000_000,
      amount: 2_000_000,
      rate: 0.3,
      tenorLeft: 1,
      annualInstallment: 2_000_000,
      reportsSlik: false,
      ojkCapped: false,
      missedCount: 0
    }
  ];

  processAnnualLoansAndCredit(s, currentYear(s));

  const creditModals = s.modalQueue.filter((m) => [
    'debt_collector_incident',
    'leasing_repo_incident',
    'kpr_foreclosure_incident',
    'pinjol_illegal_doxxing'
  ].includes(m?.type));
  assert.equal(creditModals.length, 0, 'Credit incident modals must not be queued while in prison');
  assert.ok(s.finance.slikCol >= 2, 'SLIK collectibility penalty still applies while in prison');
});

test('P1.2: Dormant bank accounts are blocked across shortfall, M-Banking, gold, investment, and divorce', () => {
  const s = makeAdult({ cash: 2_000_000 });
  assert.equal(openBankAccount(s, { initialDeposit: 1_500_000 }).ok, true);
  // Simulate dormant bank with remaining balance
  s.finance.bankAccount.balance = 5_000_000;
  s.finance.bankAccount.dormant = true;

  // coverShortfallFromAdultBank must ignore dormant bank
  assert.equal(coverShortfallFromAdultBank(s, 3_000_000, 'Tes', currentYear(s)), false);

  // tradeGold & investMoney reject dormant account
  assert.equal(tradeGold(s, 1).ok, false);
  assert.equal(investMoney(s, 'reksadana', 1_000_000).ok, false);

  // Phone M-Banking rejects dormant account
  ensurePhoneState(s);
  s.phone.owned = true;
  s.phone.tier = 'smartphone';
  s.phone.hasData = true;
  s.char.bpjsStatus = 'menunggak';
  s.char.bpjsArrears = 500_000;
  assert.equal(topUpEwallet(s, 100_000, 'bank').ok, false);
  assert.equal(transferViaMbanking(s, 'parents', 100_000).ok, false);
  assert.equal(payBillViaPhone(s, 'bpjs', null, 'mbanking').ok, false);
  assert.equal(s.finance.bankAccount.balance, 5_000_000, 'Dormant bank balance must remain untouched');

  // Divorce ignores dormant bank balance and clears inHousehold & financeShared
  s.finance.cash = 1_000_000;
  const spouse = {
    id: 'sp_1',
    name: 'Nadia Sari',
    group: 'partner',
    role: 'Istri',
    alive: true,
    age: 26,
    closeness: 40,
    inHousehold: true,
    financeShared: true,
    memories: []
  };
  s.npcs.push(spouse);
  const divRes = performRoleRelAction(s, 'sp_1', 'divorce');
  assert.equal(divRes.ok, true);
  assert.equal(spouse.group, 'exes');
  assert.equal(spouse.inHousehold, false, 'Divorce must clear inHousehold');
  assert.equal(spouse.financeShared, false, 'Divorce must clear financeShared');
  assert.equal(s.finance.bankAccount.balance, 5_000_000, 'Divorce must not withdraw from dormant bank');
  assert.equal(s.finance.cash, 650_000, 'Divorce split 35% must only apply to active cash when bank is dormant');
});

test('P1.3: Prison guards block asset, possession, business, vehicle, and begJobBack actions', () => {
  const s = makeAdult({ cash: 50_000_000 });
  s.char.inPrison = 3;
  s.finance.vehicles.push({ id: 'v_1', name: 'Motor', type: 'motor', value: 15_000_000, condition: 90 });
  s.finance.properties.push({ id: 'p_1', name: 'Rumah', value: 300_000_000, condition: 80, rented: false });
  s.finance.possessions.push({ id: 'pos_1', name: 'Jam Tangan', category: 'perhiasan', value: 5_000_000, condition: 80 });
  s.finance.premiumAssets = { museum: true };
  s.career.businesses.push({ id: 'biz_1', name: 'Warung Kopi', cashBox: 2_000_000, monthlyNet: 3_000_000, staff: 1 });
  s.career.firedLastJob = { jobId: 'admin_swasta', title: 'Staf', company: 'PT ABC', salary: 5_000_000 };
  const targetNpc = s.npcs.find((n) => n.alive);

  assert.equal(sellVehicleItem(s, 'v_1').ok, false);
  assert.equal(renovateProperty(s, 'p_1').ok, false);
  assert.equal(toggleRentProperty(s, 'p_1').ok, false);
  assert.equal(sellPropertyItem(s, 'p_1').ok, false);
  assert.equal(usePossession(s, 'pos_1').ok, false);
  assert.equal(maintainPossession(s, 'pos_1').ok, false);
  assert.equal(toggleMuseumDisplay(s, 'pos_1').ok, false);
  assert.equal(giftPossessionToNpc(s, 'pos_1', targetNpc.id).ok, false);
  assert.equal(pawnPossession(s, 'pos_1').ok, false);
  assert.equal(sellPossession(s, 'pos_1').ok, false);
  assert.equal(withdrawBusinessCash(s, 'biz_1').ok, false);
  assert.equal(injectBusinessCapital(s, 'biz_1').ok, false);
  assert.equal(closeBusiness(s, 'biz_1').ok, false);
  assert.equal(buyVehicle(s, 'sepeda_lipat').ok, false);
  assert.equal(begJobBack(s, s.career.firedLastJob).ok, false);
});

test('P1.4: Career raise quota order, coworker repeat-anger payment guard, begJobBack clear, and invest/gold validation', () => {
  const s = makeAdult({ cash: 10_000_000 });
  openBankAccount(s, { initialDeposit: 2_000_000 });

  // ASN raise rejection must NOT burn state.quotas.raise
  s.career.jobId = 'cpns_staf';
  s.career.title = 'PNS Pertama';
  s.career.company = 'Pemprov';
  s.career.salary = 6_000_000;
  s.career.isAsn = 'cpns';
  s.quotas.raise = 0;
  const raiseRes = workAction(s, 'raise');
  assert.equal(raiseRes.ok, false);
  assert.equal(s.quotas.raise, 0, 'Ineligible ASN raise must not consume raise quota');

  // Coworker repeat-anger must NOT deduct cash on lunch/coffee/arisan
  const cw = { id: 'cw_1', name: 'Dimas', role: 'Rekan', closeness: 50, age: 27, alive: true, trait: 'ramah' };
  s.career.coworkers = [cw];
  // First 2 calls succeed, 3rd triggers checkRepeatInteractionAnger -> cash must stay intact on rejection
  interactCoworker(s, 'cw_1', 'coffee');
  interactCoworker(s, 'cw_1', 'coffee');
  const cashBeforeSpam = s.finance.cash;
  const spamRes = interactCoworker(s, 'cw_1', 'coffee');
  assert.equal(spamRes.ok, false, '3rd repeated coffee in same year should trigger repeat anger');
  assert.equal(s.finance.cash, cashBeforeSpam, 'Rejected repeated coworker coffee must not deduct cash');

  // begJobBack clears firedLastJob and blocks when no oldJob or already employed
  assert.equal(begJobBack(s).ok, false, 'Cannot begJobBack while employed');
  firePlayer(s, 'tes');
  assert.ok(s.career.firedLastJob);
  begJobBack(s);
  assert.equal(s.career.firedLastJob, null, 'begJobBack must clear firedLastJob after one attempt');
  if (!s.career.jobId) {
    assert.equal(begJobBack(s).ok, false, 'Second begJobBack without firedLastJob must fail');
  }

  // investMoney & tradeGold validate inputs
  assert.equal(investMoney(s, 'instrumen_palsu', 1_000_000).ok, false);
  assert.equal(s.finance.investments.instrumen_palsu, undefined);
  assert.equal(investMoney(s, 'reksadana', 0).ok, false);
  assert.equal(investMoney(s, 'reksadana', Number.NaN).ok, false);
  assert.equal(tradeGold(s, 0).ok, false);
  assert.equal(tradeGold(s, Number.NaN).ok, false);
});

test('P1.5: Tuition arrears prevents relief_ukt & self_effort infinite farming and refunds Blocked Account on abroad DO', () => {
  const s = makeAdult({ age: 20, cash: 0, country: 'Jerman' });
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'Kuliah';
  s.edu.region = 'ABROAD';
  s.edu.institusi = { id: 'tum', name: 'TU Munich', group: 'negeri', isAbroad: true, country: 'Jerman', biaya: 25_000_000 };
  s.edu.tuitionArrears = { amount: 25_000_000, year: currentYear(s), warnings: 1 };
  s.char.visa = { code: 'Student', label: 'Visa Pelajar Jerman', category: 'student', country: 'Jerman', yearsLeft: 3, blockedAccountAmount: 180_000_000 };

  // relief_ukt can only be tried once per arrears
  const r1 = resolveTuitionArrearsChoice(s, 'relief_ukt', { forceSuccess: false });
  assert.equal(r1.ok, false);
  assert.equal(s.edu.tuitionArrears.reliefTried, true);
  const r2 = resolveTuitionArrearsChoice(s, 'relief_ukt', { forceSuccess: true });
  assert.equal(r2.ok, false, 'Second relief_ukt attempt on same invoice must be blocked');

  // self_effort hustle income can only be earned once per arrears
  const se1 = resolveTuitionArrearsChoice(s, 'self_effort');
  assert.equal(se1.ok, true);
  assert.equal(se1.resolved, false);
  assert.equal(s.edu.tuitionArrears.selfEffortTried, true);
  const remAfterFirst = s.edu.tuitionArrears.amount;
  const se2 = resolveTuitionArrearsChoice(s, 'self_effort');
  assert.equal(se2.ok, false, 'Second self_effort hustle without loan must be blocked');
  assert.equal(s.edu.tuitionArrears.amount, remAfterFirst, 'Arrears must not decrease on blocked self_effort');

  // Drop Out on abroad study refunds German Blocked Account
  const cashBeforeDo = s.finance.cash;
  const doRes = resolveTuitionArrearsChoice(s, 'accept_warning');
  assert.equal(doRes.ok, true);
  assert.equal(doRes.droppedOut, true);
  assert.equal(s.char.visa.blockedAccountAmount, 0, 'Blocked account must be refunded upon abroad tuition DO');
  assert.ok(s.finance.cash >= cashBeforeDo + 180_000_000, 'Refunded Blocked Account funds must enter player balance');
});

test('P1.6: Non-US post_study_open visa avoids US OPT/H-1B log, auto-retirement cleans state, and parentBudgetYearly zeroes without living parents', () => {
  // 1. Non-US post-study visa (Inggris) must not log OPT or H-1B
  const uk = makeAdult({ age: 24, cash: 50_000_000, country: 'Inggris', seed: 20260425 });
  uk.char.abroadCity = 'London';
  uk.char.visaStatus = 'post_study';
  uk.char.visaYearsLeft = 2;
  uk.char.visa = {
    code: 'Graduate',
    label: 'Graduate Visa Inggris',
    category: 'post_study_open',
    country: 'Inggris',
    yearsLeft: 2,
    taxRate: 0.2
  };
  uk.career.jobId = 'abroad_swe';
  uk.career.title = 'Software Engineer';
  uk.career.company = 'London Tech';
  uk.career.salary = 35_000_000;
  uk.career.isAbroadJob = true;
  uk.career.abroadCountry = 'Inggris';
  uk.career.isRemote = false;

  advanceTurn(uk);
  const newLogs = (uk.journal || []).flatMap((y) => (y.events || []).map((e) => e.text || '')).join('\n');
  assert.ok(!newLogs.includes('H-1B') && !newLogs.includes('masa OPT'), `Non-US Graduate Visa must not mention OPT/H-1B, got: ${newLogs}`);
  assert.equal(uk.char.visa.yearsLeft, 1, 'Non-US post_study_open visa must still count down');

  // 2. PNS auto-retirement cleans coworkers, isAsn, history, and switches bpjsStatus from ppu to mandiri_aktif
  const pns = makeAdult({ birthYear: 1968, age: 57, cash: 20_000_000, seed: 20260426 });
  pns.char.bpjsStatus = 'ppu';
  pns.career.jobId = 'cpns_staf';
  pns.career.title = 'Kepala Bidang (III/d)';
  pns.career.company = 'Pemprov DKI';
  pns.career.salary = 12_000_000;
  pns.career.years = 20;
  pns.career.isAsn = 'cpns';
  pns.career.bup = 58;
  pns.career.coworkers = [{ id: 'cw_x', name: 'Hendra', role: 'Staf', closeness: 60, alive: true }];
  pns.career.pendingSituation = { id: 'sit_1' };
  // Kill all parents to also verify parentBudgetYearly zeroes out cleanly
  pns.npcs.filter((n) => n.group === 'parents').forEach((p) => { p.alive = false; });
  pns.finance.parentBudgetYearly = 120_000_000;

  advanceTurn(pns);

  assert.equal(pns.career.retired, true);
  assert.equal(pns.career.isAsn, null, 'Auto-retirement must clear isAsn');
  assert.equal(pns.career.coworkers.length, 0, 'Auto-retirement must clear coworkers');
  assert.equal(pns.career.pendingSituation, null, 'Auto-retirement must clear pendingSituation');
  assert.ok(pns.career.history.some((h) => h.title === 'Kepala Bidang (III/d)' && h.retired === true), 'Auto-retirement must record job in history');
  assert.equal(pns.char.bpjsStatus, 'mandiri_aktif', 'Auto-retirement must switch BPJS PPU to mandiri_aktif');
  assert.equal(pns.finance.parentBudgetYearly, 0, 'parentBudgetYearly must reset to 0 when no living parents remain');

  // 3. Imprisoned character must not run annual work cycle
  const pris = makeAdult({ age: 28, cash: 5_000_000, seed: 20260427 });
  pris.char.inPrison = 3;
  pris.career.jobId = 'admin_swasta';
  pris.career.title = 'Staf Administrasi';
  pris.career.company = 'PT Nusantara';
  pris.career.salary = 6_000_000;
  pris.career.years = 2;
  advanceTurn(pris);
  assert.equal(pris.career.years, 2, 'Imprisoned character must not accrue work years');
});

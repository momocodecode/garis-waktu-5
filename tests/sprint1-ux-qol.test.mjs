import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewGame } from '../engine/state.js?v=v45';
import {
  shouldShowInlineOutcome,
  formatInlineOutcomeToast,
  renderModalStickyStatusHtml
} from '../ui/sticky-bar.js?v=v45';
import {
  JOURNAL_PHASES,
  filterJournalGroupsByPhase
} from '../ui/screens/tabs.js?v=v45';
import {
  SCHEDULE_PRESETS,
  applySchedulePreset,
  getWeeklySummary
} from '../engine/schedule-engine.js?v=v45';
import { gatherAndGreetFamily } from '../engine/relationship-engine.js?v=v45';
import {
  getPendingBillsAndUpkeepSummary,
  payAllBillsAndMaintainAssets,
  getFinanceSnapshot
} from '../engine/finance-engine.js?v=v45';
import {
  ensureRegularBankForInvest,
  tradeGold,
  withdrawBusinessCash
} from '../engine/career-assets-engine.js?v=v45';
import { rp } from '../data/eras.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createNewGame({
    name: 'Nadia Pratama',
    gender: 'P',
    birthYear: 2000,
    cityId: 'jakarta',
    religion: 'Islam',
    strata: 'menengah',
    mode: 'santai',
    seed: 12345
  });
  s.char.age = overrides.age ?? 24;
  s.char.livingWithParents = false;
  s.char.licenses.ktp = overrides.ktp ?? true;
  s.finance.cash = overrides.cash ?? 60_000_000;
  return s;
}

test('Sprint 1.1: Routine actions show inline toast while failures and major milestones keep full modal', () => {
  // Explicit inline flag
  assert.equal(shouldShowInlineOutcome({ ok: true, inline: true, msg: 'Aksi selesai.' }), true);

  // Routine actions detected automatically
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Jogging Pagi', body: 'Olahraga ringan membuat tubuh lebih segar.' }
  }), true);
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Ibadah Harian', body: 'Hati terasa tenang setelah berdoa.' }
  }), true);

  // Failures & rejections must NOT be inline
  assert.equal(shouldShowInlineOutcome({ ok: false, inline: true, msg: 'Saldo tidak cukup.' }), false);
  assert.equal(shouldShowInlineOutcome({ ok: true, parentRefusal: { reason: 'Belum cukup uang' } }), false);

  // Major milestones must stay full modal
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Wisuda Sarjana!', body: 'Kamu resmi lulus dengan IPK memuaskan.' }
  }), false);
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Resmi Menikah', body: 'Hari bahagia pernikahanmu berlangsung khidmat.' }
  }), false);
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Beli Rumah Baru', body: 'Kamu resmi membeli properti baru.' }
  }), false);
  assert.equal(shouldShowInlineOutcome({
    ok: true,
    resultCard: { title: 'Vonis Penjara', body: 'Hakim menjatuhkan vonis 3 tahun penjara.' }
  }), false);

  // Toast formatting with stat deltas
  const txt = formatInlineOutcomeToast(
    { ok: true, inline: true, resultCard: { title: 'Jogging Pagi' } },
    [{ label: 'Bahagia', diff: 4 }, { label: 'Stres', diff: -2 }]
  );
  assert.match(txt, /Jogging Pagi/);
  assert.match(txt, /\+4 Bahagia/);
  assert.match(txt, /-2 Stres/);

  // withdrawBusinessCash returns inline: true
  const s = makeAdultState();
  s.career.businesses = [{ id: 'biz_1', name: 'Kedai Kopi', cash: 3_000_000, status: 'active' }];
  const wRes = withdrawBusinessCash(s, 'biz_1');
  assert.equal(wRes.ok, true);
  assert.equal(wRes.inline, true);
  assert.equal(shouldShowInlineOutcome(wRes), true);
});

test('Sprint 1.2: Modal sticky status renders both Kas Tunai & Net Worth, and Journal phase filter works', () => {
  const s = makeAdultState({ cash: 15_000_000 });
  s.finance.properties = [{
    id: 'prop_1',
    name: 'Rumah Subsidi',
    value: 185_000_000,
    condition: 90,
    pbbArrears: 0
  }];
  const snap = getFinanceSnapshot(s);
  assert.ok(snap.netWorth > snap.cash, 'Net worth should reflect property value above cash');

  const stickyHtml = renderModalStickyStatusHtml(s);
  assert.match(stickyHtml, new RegExp(rp(snap.cash).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(stickyHtml, new RegExp(rp(snap.netWorth).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(stickyHtml, /Kas/);
  assert.match(stickyHtml, /Aset/);

  // Journal life-phase filtering
  assert.deepEqual(
    JOURNAL_PHASES.map((p) => p.label),
    ['Semua', 'Balita', 'Sekolah', 'Remaja', 'Dewasa', 'Lansia']
  );
  const sampleGroups = [
    { ageKey: '0', age: 0, entries: [{ text: 'Lahir' }] },
    { ageKey: '4', age: 4, entries: [{ text: 'TK' }] },
    { ageKey: '8', age: 8, entries: [{ text: 'SD' }] },
    { ageKey: '15', age: 15, entries: [{ text: 'SMA' }] },
    { ageKey: '26', age: 26, entries: [{ text: 'Kerja' }] },
    { ageKey: '64', age: 64, entries: [{ text: 'Pensiun' }] }
  ];
  assert.equal(filterJournalGroupsByPhase(sampleGroups, 'semua').length, 6);
  assert.deepEqual(filterJournalGroupsByPhase(sampleGroups, 'balita').map((g) => g.age), [0, 4]);
  assert.deepEqual(filterJournalGroupsByPhase(sampleGroups, 'sekolah').map((g) => g.age), [8]);
  assert.deepEqual(filterJournalGroupsByPhase(sampleGroups, 'remaja').map((g) => g.age), [15]);
  assert.deepEqual(filterJournalGroupsByPhase(sampleGroups, 'dewasa').map((g) => g.age), [26]);
  assert.deepEqual(filterJournalGroupsByPhase(sampleGroups, 'lansia').map((g) => g.age), [64]);
});

test('Sprint 1.3: All 4 168-hour schedule presets stay within 168 hours and match their intent', () => {
  assert.deepEqual(
    SCHEDULE_PRESETS.map((p) => p.id),
    ['akademik', 'seimbang', 'hustler', 'pulihkan']
  );

  const s = makeAdultState({ age: 16 });
  s.edu.statusAktif = 'aktif_sekolah';
  s.edu.jenjangAktif = 'SMA/MA';

  for (const preset of SCHEDULE_PRESETS) {
    const res = applySchedulePreset(s, preset.id);
    assert.equal(res.ok, true, `Preset ${preset.id} should succeed`);
    assert.equal(res.inline, true, `Preset ${preset.id} should be inline`);
    const sum = getWeeklySummary(s);
    assert.ok(sum.totalHours <= 168, `Preset ${preset.id} total hours (${sum.totalHours}) must be <= 168`);
    assert.ok(sum.sleepHours >= 42, `Preset ${preset.id} sleep (${sum.sleepHours}) must remain valid`);
  }

  applySchedulePreset(s, 'akademik');
  const akadSum = getWeeklySummary(s);
  assert.ok(akadSum.sleepHours >= 56, 'Fokus Akademik should keep safe sleep >= 56');
  assert.ok((akadSum.ws.belajar_mandiri || 0) >= 14, 'Fokus Akademik should allocate strong study hours');

  applySchedulePreset(s, 'pulihkan');
  const pulihSum = getWeeklySummary(s);
  assert.ok(pulihSum.sleepHours >= 64, 'Pulihkan Burnout should prioritize sleep >= 64');
  assert.equal(pulihSum.ws.belajar_mandiri || 0, 0, 'Pulihkan Burnout should pause extra study load');
});

test('Sprint 1.4: 1-click QoL actions (gatherAndGreetFamily, payAllBillsAndMaintainAssets, ensureRegularBankForInvest)', () => {
  // 1. Gather & greet all family (1x/year)
  const s = makeAdultState({ cash: 80_000_000 });
  const livingCoreBefore = s.npcs
    .filter((n) => n.alive && ['parents', 'siblings', 'partner', 'children', 'grandparents', 'in_laws'].includes(n.group))
    .map((n) => ({ id: n.id, closeness: n.closeness }));
  assert.ok(livingCoreBefore.length > 0, 'Should have living core family members');

  const g1 = gatherAndGreetFamily(s);
  assert.equal(g1.ok, true);
  assert.equal(g1.inline, true);
  assert.equal(g1.count, livingCoreBefore.length);
  for (const prev of livingCoreBefore) {
    const after = s.npcs.find((n) => n.id === prev.id);
    assert.ok(after.closeness >= Math.min(100, prev.closeness + 5), 'Each core family member closeness should increase');
  }
  const g2 = gatherAndGreetFamily(s);
  assert.equal(g2.ok, false, 'Should enforce 1x per year quota');

  // 2. Pay all bills & maintain assets in 1 click
  s.char.bpjsArrears = 1_200_000;
  s.char.bpjsStatus = 'nonaktif';
  s.finance.properties = [{
    id: 'prop_home',
    name: 'Rumah Cluster',
    value: 250_000_000,
    condition: 68,
    pbbArrears: 850_000
  }];
  s.finance.vehicles = [{
    id: 'veh_1',
    name: 'Motor Matic',
    type: 'motor',
    value: 18_000_000,
    condition: 60
  }];

  const pending = getPendingBillsAndUpkeepSummary(s);
  assert.equal(pending.count, 4, 'Should detect BPJS + PBB + property care + vehicle service');
  assert.ok(pending.totalCost > 0);

  const cashBefore = s.finance.cash;
  const payRes = payAllBillsAndMaintainAssets(s);
  assert.equal(payRes.ok, true);
  assert.equal(payRes.inline, true);
  assert.equal(payRes.itemsCount, 4);
  assert.equal(payRes.totalPaid, pending.totalCost);
  assert.equal(s.finance.cash, cashBefore - pending.totalCost);
  assert.equal(s.char.bpjsArrears, 0);
  assert.equal(s.char.bpjsStatus, 'mandiri_aktif');
  assert.equal(s.finance.properties[0].pbbArrears, 0);
  assert.equal(s.finance.properties[0].condition, 100);
  assert.equal(s.finance.vehicles[0].condition, 100);
  assert.equal(getPendingBillsAndUpkeepSummary(s).count, 0);

  // 3. 1-click Buka Rekening Reguler & Lanjut unlocks gold/investment trading
  const invState = makeAdultState({ cash: 25_000_000, ktp: true });
  invState.finance.bankAccount = { opened: false, type: null, balance: 0, dormant: false };
  const blockedGold = tradeGold(invState, 1);
  assert.equal(blockedGold.ok, false, 'Gold trading should initially fail without regular bank account');

  const bankRes = ensureRegularBankForInvest(invState);
  assert.equal(bankRes.ok, true);
  assert.equal(bankRes.inline, true);
  assert.equal(invState.finance.bankAccount.opened, true);
  assert.equal(invState.finance.bankAccount.type, 'reguler');

  const boughtGold = tradeGold(invState, 1);
  assert.equal(boughtGold.ok, true, 'Gold trading should immediately succeed after 1-click regular bank opening');
  assert.equal(invState.finance.goldGrams, 1);
});

test('Sprint 1.5: UI modules wire Acak Pilihan, dual header, 1-click QoL buttons, and keep ?v=v45 imports', () => {
  const modalsSrc = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  assert.match(modalsSrc, /id="sch-random"/);
  assert.match(modalsSrc, /id="ch-random"/);
  assert.match(modalsSrc, /Acak Pilihan/);

  const appSrc = fs.readFileSync(new URL('../ui/app.js', import.meta.url), 'utf8');
  assert.match(appSrc, /album-cash-dual/);
  assert.match(appSrc, /shouldShowInlineOutcome/);

  const assetsTabSrc = fs.readFileSync(new URL('../ui/screens/assets-tab.js', import.meta.url), 'utf8');
  assert.match(assetsTabSrc, /id="btn-pay-all-bills"/);
  assert.match(assetsTabSrc, /Bayar Semua Tagihan & Rawat Aset/);

  const assetsModalSrc = fs.readFileSync(new URL('../ui/assets-modals.js', import.meta.url), 'utf8');
  assert.match(assetsModalSrc, /id="btn-inv-quick-bank"/);
  assert.match(assetsModalSrc, /Buka Rekening Reguler & Lanjut/);

  const tabsSrc = fs.readFileSync(new URL('../ui/screens/tabs.js', import.meta.url), 'utf8');
  assert.match(tabsSrc, /id="rel-family-gather"/);
  assert.match(tabsSrc, /journal-phase-bar/);

  const schedSrc = fs.readFileSync(new URL('../ui/screens/schedule-tab.js', import.meta.url), 'utf8');
  assert.match(schedSrc, /ws-preset-grid/);
  assert.match(schedSrc, /data-ws-preset/);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import {
  ensureFinanceState,
  ensureMarketState,
  getFinanceSnapshot,
  getGoldUnitPrice,
  depositToBank,
  withdrawFromBank,
  payAutoDebt
} from '../engine/finance-engine.js?v=v45';
import {
  processAnnualMarketTurn,
  tradeGold,
  investMoney,
  buyStock,
  sellStock,
  buyCrypto,
  sellCrypto
} from '../engine/career-assets-engine.js?v=v45';
import { sellPropertyItem } from '../engine/assets-shop-engine.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createNewGame({
    name: overrides.name || 'Sari Wijaya',
    gender: overrides.gender || 'P',
    cityId: overrides.cityId || 'jakarta',
    strata: overrides.strata || 'menengah',
    birthYear: overrides.birthYear || 1995,
    religion: overrides.religion || 'Islam',
    seed: overrides.seed || 202799
  });
  s.char.age = overrides.age ?? 30;
  s.char.licenses.ktp = true;
  s.char.livingWithParents = false;
  ensureFinanceState(s);
  s.finance.cash = overrides.cash ?? 0;
  s.finance.debt = overrides.debt ?? 0;
  s.finance.bankAccount = {
    opened: true,
    type: 'reguler',
    bankName: 'Bank Nusantara',
    balance: overrides.bankBalance ?? 0,
    openedYear: 2015,
    dormant: false,
    dormantYears: 0,
    lastActiveYear: 2025
  };
  return s;
}

test('ASET-1.1: depositToBank dan withdrawFromBank diblokir saat masa tahanan', () => {
  const s = makeAdultState({ cash: 5_000_000, bankBalance: 10_000_000 });
  s.char.inPrison = 2;

  const dep = depositToBank(s, 1_000_000);
  assert.equal(dep.ok, false);
  assert.equal(dep.msg, 'Tidak dapat melakukan transaksi rekening bank selama menjalani masa tahanan.');

  const wd = withdrawFromBank(s, 1_000_000);
  assert.equal(wd.ok, false);
  assert.equal(wd.msg, 'Tidak dapat melakukan transaksi rekening bank selama menjalani masa tahanan.');

  assert.equal(s.finance.cash, 5_000_000);
  assert.equal(s.finance.bankAccount.balance, 10_000_000);
});

test('ASET-1.2: harga emas dinamis berubah tiap tahun, naik saat resesi, dan melacak avgBuyPrice', () => {
  const s = makeAdultState({ cash: 100_000_000, bankBalance: 0, seed: 424242 });
  const m = ensureMarketState(s);
  const startPrice = getGoldUnitPrice(s);
  assert.ok(startPrice > 0);
  assert.ok(Array.isArray(m.goldHistory) && m.goldHistory.length >= 1);

  const buyRes = tradeGold(s, 10);
  assert.equal(buyRes.ok, true);
  assert.equal(s.finance.goldGrams, 10);
  assert.equal(s.finance.goldAvgBuyPrice, startPrice);

  processAnnualMarketTurn(s, 2025, 'recession');
  const afterRecession = getGoldUnitPrice(s);
  assert.ok(afterRecession > startPrice, `Emas harus naik saat resesi (${startPrice} -> ${afterRecession})`);
  assert.ok(m.goldLastChangePct >= 7 && m.goldLastChangePct <= 16.5, `Kenaikan emas resesi di luar rentang wajar: ${m.goldLastChangePct}%`);

  const snap = getFinanceSnapshot(s);
  assert.equal(snap.goldUnitPrice, afterRecession);
  assert.equal(snap.goldValue, Math.round(10 * afterRecession));
  assert.equal(snap.goldAvgBuyPrice, startPrice);
  assert.ok(m.goldHistory.includes(afterRecession));
  assert.ok(m.goldHistory.length <= 40);

  // Sell 5g -> remaining 5g keeps avgBuyPrice; sell remaining 5g -> resets avgBuyPrice
  const sellHalf = tradeGold(s, -5);
  assert.equal(sellHalf.ok, true);
  assert.equal(s.finance.goldGrams, 5);
  assert.equal(s.finance.goldAvgBuyPrice, startPrice);
  assert.ok(typeof sellHalf.realizedPnl === 'number');

  const sellAll = tradeGold(s, -5);
  assert.equal(sellAll.ok, true);
  assert.equal(s.finance.goldGrams, 0);
  assert.equal(s.finance.goldAvgBuyPrice, 0);
});

test('ASET-1.3: sellPropertyItem rumah KPR melunasi KPR otomatis & menjaga konsistensi netWorth', () => {
  const s = makeAdultState({ cash: 10_000_000, bankBalance: 0 });
  s.meta.macroCondition = 'normal';
  s.meta.lastMacroCondition = 'normal';
  s.finance.properties = [{
    id: 'prop_kpr_1',
    name: 'Rumah Klaster BSD',
    value: 1_000_000_000,
    condition: 100,
    pbbArrears: 0
  }];
  s.finance.loans = [{
    id: 'loan_kpr_1',
    label: 'KPR Bank Nusantara',
    amount: 400_000_000,
    linkedAssetId: 'prop_kpr_1'
  }];

  const res = sellPropertyItem(s, 'prop_kpr_1');
  assert.equal(res.ok, true);
  assert.equal(s.finance.properties.length, 0);
  assert.equal(s.finance.loans.length, 0);
  // condition 100 => condFactor = 0.72 + 0.23 = 0.95 => 950jt - 400jt = 550jt
  assert.equal(res.sellVal, 950_000_000);
  assert.equal(res.kprPaidOff, 400_000_000);
  assert.equal(res.netProceeds, 550_000_000);
  assert.equal(s.finance.cash, 10_000_000 + 550_000_000);
  const snap = getFinanceSnapshot(s);
  assert.equal(snap.loansTotal, 0);
  assert.equal(snap.netWorth, 560_000_000);

  // Ekuitas negatif tanpa dana likuid cukup -> ditolak dengan pesan selisih
  s.finance.cash = 1_000_000;
  s.finance.bankAccount.balance = 0;
  s.finance.properties = [{
    id: 'prop_kpr_neg',
    name: 'Apartemen Turun Harga',
    value: 300_000_000,
    condition: 80,
    pbbArrears: 0
  }];
  s.finance.loans = [{
    id: 'loan_kpr_neg',
    label: 'KPR Apartemen',
    amount: 500_000_000,
    linkedAssetId: 'prop_kpr_neg'
  }];
  const negRes = sellPropertyItem(s, 'prop_kpr_neg');
  assert.equal(negRes.ok, false);
  assert.ok(negRes.shortfall > 0);
  assert.equal(s.finance.properties.length, 1);
  assert.equal(s.finance.loans.length, 1);
});

test('ASET-1.4: investMoney mencairkan sebagian & validasi persentase sellStock/sellCrypto', () => {
  const s = makeAdultState({ cash: 50_000_000, bankBalance: 100_000_000 });
  s.finance.investments.reksadana = 30_000_000;

  const partial = investMoney(s, 'reksadana', -10_000_000);
  assert.equal(partial.ok, true);
  assert.equal(partial.redeemed, 10_000_000);
  assert.equal(s.finance.investments.reksadana, 20_000_000);
  assert.equal(s.finance.cash, 60_000_000);

  // Sell stock / crypto pct validation
  ensureMarketState(s);
  const stockCode = Object.keys(s.finance.market.stocks)[0];
  const cryptoCode = Object.keys(s.finance.market.crypto)[0];
  assert.equal(buyStock(s, stockCode, 5_000_000).ok, true);
  assert.equal(buyCrypto(s, cryptoCode, 5_000_000).ok, true);

  for (const bad of [0, -10, 101]) {
    const rsNum = sellStock(s, stockCode, bad);
    assert.equal(rsNum.ok, false);
    assert.equal(rsNum.msg, 'Persentase penjualan harus antara 1% hingga 100%.');
    const rsObj = sellStock(s, stockCode, { pct: bad });
    assert.equal(rsObj.ok, false);
    assert.equal(rsObj.msg, 'Persentase penjualan harus antara 1% hingga 100%.');

    const rcNum = sellCrypto(s, cryptoCode, bad);
    assert.equal(rcNum.ok, false);
    assert.equal(rcNum.msg, 'Persentase penjualan harus antara 1% hingga 100%.');
    const rcObj = sellCrypto(s, cryptoCode, { pct: bad });
    assert.equal(rcObj.ok, false);
    assert.equal(rcObj.msg, 'Persentase penjualan harus antara 1% hingga 100%.');
  }

  assert.equal(sellStock(s, stockCode, { pct: 50 }).ok, true);
  assert.equal(sellCrypto(s, cryptoCode, 50).ok, true);
});

test('ASET-1.5: payAutoDebt membayar utang dari rekening bank meski cash === 0', () => {
  const s = makeAdultState({ cash: 0, bankBalance: 25_000_000, debt: 10_000_000 });
  const res = payAutoDebt(s);
  assert.equal(res.ok, true);
  assert.equal(s.finance.debt, 0);
  assert.equal(s.finance.cash, 0);
  assert.equal(s.finance.bankAccount.balance, 15_000_000);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v13';
import { currentYear } from '../engine/rules.js?v=v13';
import { eraCost } from '../data/eras.js?v=v13';
import { buyShopItem } from '../engine/assets-shop-engine.js?v=v13';
import { runActivityOption } from '../engine/activity-engine.js?v=v13';
import { ensurePhoneState, getPhoneAccessStatus } from '../engine/phone-engine.js?v=v18';
import { spendMoney } from '../engine/finance-engine.js?v=v13';

function makeFreshChar({ age = 13, cash = 20_000_000, seed = 999111 } = {}) {
  const s = createNewGame({ name: 'Budi Uji HP', gender: 'L', cityId: 'jakarta', religion: 'Islam', seed });
  s.char.age = age;
  s.char.licenses = { ...(s.char.licenses || {}), ktp: age >= 17 };
  s.finance.cash = cash;
  s.finance.possessions = [];
  delete s.phone;
  return s;
}

test('1. Minor buying hp_samsung_a when parents refuse -> _onDefyConfirm deducts cash once, adds possession, sets phone.owned=true', () => {
  const s = makeFreshChar({ age: 13, cash: 20_000_000, seed: 101 });
  const parents = s.npcs.filter((n) => n.group === 'parents');
  assert.ok(parents.length > 0);
  // Make parents very likely to refuse
  for (const p of parents) {
    p.closeness = 20;
    p.stress = 95;
    p.trait = 'pelit';
    p.monthlySalary = 1_500_000;
  }
  s.char.strata = 'miskin';
  s.finance.parentBudgetYearly = 18_000_000;

  const year = currentYear(s);
  const price = eraCost(4_850_000, year);
  const cashBefore = s.finance.cash;

  let res = buyShopItem(s, 'toko_elektronik', 'hp_samsung_a', { payMode: 'cash', fundingMode: 'self' });
  // If first seed happened to pass RNG, loop seeds until refusal triggers
  let tries = 0;
  while (res.ok && tries < 20) {
    tries += 1;
    const alt = makeFreshChar({ age: 13, cash: 20_000_000, seed: 200 + tries });
    for (const p of alt.npcs.filter((n) => n.group === 'parents')) {
      p.closeness = 10;
      p.stress = 98;
      p.trait = 'pelit';
      p.monthlySalary = 1_500_000;
    }
    alt.char.strata = 'miskin';
    alt.finance.parentBudgetYearly = 18_000_000;
    res = buyShopItem(alt, 'toko_elektronik', 'hp_samsung_a', { payMode: 'cash', fundingMode: 'self' });
    if (!res.ok && res.parentRefusal) {
      assert.equal(alt.finance.cash, cashBefore, 'refusal must not deduct cash before defy');
      assert.equal(typeof res.parentRefusal._onDefyConfirm, 'function');
      const defyRes = res.parentRefusal._onDefyConfirm();
      assert.equal(defyRes.ok, true);
      assert.ok(defyRes.assetId);
      assert.equal(alt.finance.cash, cashBefore - price, 'cash must be deducted exactly once');
      assert.equal(alt.finance.possessions.some((x) => x.itemId === 'hp_samsung_a'), true);
      assert.equal(alt.phone?.owned, true);
      assert.equal(getPhoneAccessStatus(alt).allowed, true);
      return;
    }
  }

  assert.equal(res.ok, false);
  assert.ok(res.parentRefusal, 'parentRefusal should be returned');
  assert.equal(s.finance.cash, cashBefore, 'refusal must not deduct cash before defy');
  assert.equal(typeof res.parentRefusal._onDefyConfirm, 'function');
  const defyRes = res.parentRefusal._onDefyConfirm();
  assert.equal(defyRes.ok, true);
  assert.ok(defyRes.assetId);
  assert.equal(s.finance.cash, cashBefore - price, 'cash must be deducted exactly once');
  assert.equal(s.finance.possessions.some((x) => x.itemId === 'hp_samsung_a'), true);
  assert.equal(s.phone?.owned, true);
  assert.equal(getPhoneAccessStatus(s).allowed, true);
});

test('2. Adult buying hp_xiaomi_redmi on fresh save (state.phone undefined) immediately detects HP', () => {
  const s = makeFreshChar({ age: 18, cash: 20_000_000, seed: 303 });
  assert.equal(s.phone, undefined);
  const res = buyShopItem(s, 'toko_elektronik', 'hp_xiaomi_redmi', { payMode: 'cash', fundingMode: 'self' });
  assert.equal(res.ok, true);
  assert.equal(s.phone?.owned, true);
  assert.equal(s.finance.possessions.some((x) => x.itemId === 'hp_xiaomi_redmi'), true);
  assert.equal(getPhoneAccessStatus(s).allowed, true);
});

test('3. Legacy shopping activity beli_gawai grants real detected smartphone possession', () => {
  const s = makeFreshChar({ age: 18, cash: 20_000_000, seed: 404 });
  const res = runActivityOption(s, 'shopping', 'beli_gawai');
  assert.equal(res.ok, true);
  assert.ok(res.assetId);
  assert.equal(s.phone?.owned, true);
  assert.equal(s.finance.possessions.some((x) => x.itemId === 'gd_hp_mid'), true);
  assert.equal(getPhoneAccessStatus(s).allowed, true);
});

test('4. Ghost phone auto-recovery recovers missing phone from ledger once and never resurrects after removal', () => {
  const s = makeFreshChar({ age: 15, cash: 10_000_000, seed: 505 });
  const year = currentYear(s);
  const price = eraCost(4_850_000, year);
  spendMoney(s, 'Lainnya', 'Beli Samsung Galaxy A Series (tetap beli tanpa izin)', price, { mandatory: false, year });
  assert.equal(s.finance.possessions.length, 0);

  ensurePhoneState(s);
  assert.equal(s.phone.owned, true);
  assert.equal(getPhoneAccessStatus(s).allowed, true);
  assert.equal(s.finance.possessions.length, 1);
  assert.equal(s.finance.possessions[0].name, 'Samsung Galaxy A Series');
  assert.equal(s.phone._recoveredGhostPhone, true);

  // Remove/sell the phone manually -> must NOT resurrect on subsequent ensurePhoneState
  s.finance.possessions = [];
  ensurePhoneState(s);
  assert.equal(s.finance.possessions.length, 0);
  assert.equal(s.phone.owned, false);
  assert.equal(getPhoneAccessStatus(s).allowed, false);
});

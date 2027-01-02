import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import {
  PHONE_APPS,
  ONLINE_SHOP_CATALOG,
  LAPTOP_FREELANCE_PROJECTS
} from '../data/phone-apps-data.js?v=v45';
import {
  ensurePhoneState,
  getAvailablePhoneApps,
  buyOnlineShopItem,
  runLaptopFreelanceProject,
  runLaptopShredder,
  runLaptopDarkwebOp
} from '../engine/phone-engine.js?v=v45';
import { getLuxuryAttireBuff } from '../engine/career-assets-engine.js?v=v45';
import { evaluateSmartGiftMatch } from '../engine/relationship-engine.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createNewGame({
    name: 'Raka',
    gender: 'L',
    birthYear: 2002,
    cityId: 'jakarta',
    strata: 'menengah',
    startStage: 'birth',
    seed: 202604
  });
  s.char.age = overrides.age ?? 22;
  s.char.country = 'Indonesia';
  s.char.stats.kecerdasan = overrides.kecerdasan ?? 85;
  s.char.talents = {
    logika: { potential: 80, skill: 80 },
    keterampilan: { potential: 78, skill: 78 },
    seni: { potential: 70, skill: 70 },
    bahasa: { potential: 70, skill: 70 },
    ...(overrides.talents || {})
  };
  s.finance.cash = 150000000;
  s.finance.possessions = [
    {
      id: 'pos_hp_1',
      itemId: 'gd_hp_flag',
      name: 'Smartphone Flagship Pro',
      category: 'gadget',
      subCategory: 'smartphone',
      phoneTier: 'flagship',
      perfScore: 95
    },
    {
      id: 'pos_lp_1',
      itemId: 'gd_laptop',
      name: 'Laptop Kerja',
      category: 'gadget',
      subCategory: 'laptop',
      perfScore: 80
    }
  ];
  const p = ensurePhoneState(s);
  p.owned = true;
  p.activePhoneId = 'pos_hp_1';
  p.tier = 'smartphone';
  p.phoneTier = 'flagship';
  p.internetActive = overrides.internetActive ?? true;
  p.eWalletBalance = 50000000;
  return s;
}

test('HP-2: PHONE_APPS exposes Pasar Modal & Usaha shortcuts unlocked at 18+ and searchable', () => {
  const pasar = PHONE_APPS.find((a) => a.id === 'pasar_modal');
  const usaha = PHONE_APPS.find((a) => a.id === 'usaha');
  assert.ok(pasar, 'Pasar Modal app should exist in PHONE_APPS');
  assert.ok(usaha, 'Usaha app should exist in PHONE_APPS');
  assert.equal(pasar.minAge, 18);
  assert.equal(pasar.modalType, 'investments_modal');
  assert.equal(usaha.minAge, 18);
  assert.equal(usaha.modalType, 'nav_career_business');

  const sAdult = makeAdultState({ age: 20 });
  const adultApps = getAvailablePhoneApps(sAdult);
  const pAdult = adultApps.find((a) => a.id === 'pasar_modal');
  const uAdult = adultApps.find((a) => a.id === 'usaha');
  assert.equal(pAdult?.unlocked, true);
  assert.equal(uAdult?.unlocked, true);

  // Search filter parity with phone home input
  const matchPasar = adultApps.filter((a) => `${a.displayName} ${a.desc || ''}`.toLowerCase().includes('pasar modal'));
  const matchUsaha = adultApps.filter((a) => `${a.displayName} ${a.desc || ''}`.toLowerCase().includes('usaha'));
  assert.ok(matchPasar.some((a) => a.id === 'pasar_modal'));
  assert.ok(matchUsaha.some((a) => a.id === 'usaha'));

  // Locked under age 18
  const sTeen = makeAdultState({ age: 16 });
  const teenApps = getAvailablePhoneApps(sTeen);
  assert.equal(teenApps.find((a) => a.id === 'pasar_modal')?.unlocked, false);
  assert.equal(teenApps.find((a) => a.id === 'usaha')?.unlocked, false);
});

test('HP-2: LAPTOP_FREELANCE_PROJECTS expanded to 8 tiered projects with reputation & talent gates', () => {
  assert.equal(LAPTOP_FREELANCE_PROJECTS.length, 8);
  assert.ok(LAPTOP_FREELANCE_PROJECTS.some((p) => p.tier === 'Pemula'));
  assert.ok(LAPTOP_FREELANCE_PROJECTS.some((p) => p.tier === 'Menengah'));
  assert.ok(LAPTOP_FREELANCE_PROJECTS.some((p) => p.tier === 'Senior'));
  assert.ok(LAPTOP_FREELANCE_PROJECTS.some((p) => p.tier === 'Principal'));

  const s = makeAdultState({ age: 22, kecerdasan: 90 });
  s.career.freelanceReputation = 10;

  // Senior project should reject when freelanceReputation < minRep
  const blocked = runLaptopFreelanceProject(s, 'lp_sec_audit', { forceSuccess: true });
  assert.equal(blocked.ok, false);
  assert.match(blocked.msg, /Reputasi Freelance/i);

  // Raise reputation but keep logika low -> reject on minLogic
  s.career.freelanceReputation = 60;
  s.char.talents.logika = { potential: 40, skill: 40 };
  const blockedLogic = runLaptopFreelanceProject(s, 'lp_ai_pipeline', { forceSuccess: true });
  assert.equal(blockedLogic.ok, false);
  assert.match(blockedLogic.msg, /Logika/i);

  // Qualify fully -> succeeds with high payout
  s.char.talents.logika = { potential: 85, skill: 85 };
  const okRes = runLaptopFreelanceProject(s, 'lp_ai_pipeline', { forceSuccess: true });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.succeeded, true);
  assert.ok(okRes.payout > 0);
});

test('HP-2: ONLINE_SHOP_CATALOG expanded to 12 items with real Career attire & Smart Gift synergy', () => {
  assert.equal(ONLINE_SHOP_CATALOG.length, 12);

  const s = makeAdultState({ age: 22 });
  const beforeBuff = getLuxuryAttireBuff(s);
  assert.equal(beforeBuff.hasFormal, false);
  assert.equal(beforeBuff.hasLuxury, false);

  const buyBatik = buyOnlineShopItem(s, 'shop_kemeja_batik', 'ewallet', { forceZonk: false });
  assert.equal(buyBatik.ok, true);
  const buyWatch = buyOnlineShopItem(s, 'shop_jam_elegan', 'ewallet', { forceZonk: false });
  assert.equal(buyWatch.ok, true);
  const buyCraft = buyOnlineShopItem(s, 'shop_kado_kerajinan', 'ewallet', { forceZonk: false });
  assert.equal(buyCraft.ok, true);

  const afterBuff = getLuxuryAttireBuff(s);
  assert.equal(afterBuff.hasFormal, true);
  assert.equal(afterBuff.hasLuxury, true);
  assert.equal(afterBuff.bonusChance, 0.10);

  const craftItem = s.finance.possessions.find((p) => p.itemId === 'kd_guci_tenun');
  assert.ok(craftItem, 'Kerajinan item should be added to possessions');
  assert.equal(craftItem.category, 'antik');
  const smartMatch = evaluateSmartGiftMatch({ name: 'Budi', trait: 'Tradisional' }, craftItem);
  assert.equal(smartMatch.matched, true);
});

test('HP-2: runLaptopShredder reduces underworld.heat by 8-16% at Rp 0, enforces heat > 0 and 1x/year quota', () => {
  const s = makeAdultState({ age: 22 });
  s.underworld = { heat: 0 };

  const noHeat = runLaptopShredder(s);
  assert.equal(noHeat.ok, false);

  s.underworld.heat = 45;
  const cashBefore = s.finance.cash;
  const okRes = runLaptopShredder(s, { forceSuccess: true });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.success, true);
  assert.equal(okRes.cost, 0);
  assert.equal(s.finance.cash, cashBefore);
  assert.ok(okRes.heatReduced >= 8 && okRes.heatReduced <= 16, `Expected 8-16 drop, got ${okRes.heatReduced}`);
  assert.equal(s.underworld.heat, 45 - okRes.heatReduced);

  // Quota 1x/year enforced
  const second = runLaptopShredder(s, { forceSuccess: true });
  assert.equal(second.ok, false);

  // Failure path causes tiny heat bump (+2) and never instant prison
  const sFail = makeAdultState({ age: 22 });
  sFail.underworld = { heat: 30 };
  const failRes = runLaptopShredder(sFail, { forceFail: true });
  assert.equal(failRes.ok, true);
  assert.equal(failRes.success, false);
  assert.equal(sFail.underworld.heat, 32);
  assert.equal(Boolean(sFail.char.inPrison), false);
});

test('HP-2: runLaptopDarkwebOp puzzleWon lowers risk by 15% and increases loot while preserving internet guard', () => {
  const sOff = makeAdultState({ age: 22, internetActive: false });
  const offRes = runLaptopDarkwebOp(sOff, 'dw_data_scrape', { puzzleWon: true });
  assert.equal(offRes.ok, false);
  assert.equal(offRes.needInternet, true);

  const sBase = makeAdultState({ age: 22, kecerdasan: 50, internetActive: true });
  const resNoPuzzle = runLaptopDarkwebOp(sBase, 'dw_data_scrape', { puzzleWon: false, forcedCaught: false });
  assert.equal(resNoPuzzle.ok, true);
  assert.equal(resNoPuzzle.caught, false);

  const sWin = makeAdultState({ age: 22, kecerdasan: 50, internetActive: true });
  const resPuzzle = runLaptopDarkwebOp(sWin, 'dw_data_scrape', { puzzleWon: true, forcedCaught: false });
  assert.equal(resPuzzle.ok, true);
  assert.equal(resPuzzle.caught, false);
  assert.equal(resPuzzle.puzzleWon, true);
  assert.ok(resPuzzle.effRisk < resNoPuzzle.effRisk, 'Winning puzzle should lower caught risk');
  assert.ok(Math.abs((resNoPuzzle.effRisk - resPuzzle.effRisk) - 0.15) < 0.001, 'Risk should drop by 15%');
  assert.ok(resPuzzle.loot > resNoPuzzle.loot, 'Winning puzzle should grant bonus loot');
});

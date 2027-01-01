import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createInitialState, createLegacyChildState } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { PROPERTIES, BUSINESS_STRATEGIES, BUSINESS_ANNUAL_EVENTS } from '../data/career-assets-data.js?v=v45';
import { SHOP_STORES } from '../data/assets-shop-data.js?v=v45';
import {
  openBusiness, openBusinessBranch, setBusinessStrategy, withdrawBusinessDividend,
  mergeIntoHoldingGroup, launchBusinessIpo, resolveBusinessAnnualEvent, processAnnualBusinessesTurn
} from '../engine/career-assets-engine.js?v=v45';
import {
  buyShopItem, renovateProperty, sellPropertyItem,
  collectTenantArrears, cleanseHauntedProperty, filmHauntedContent
} from '../engine/assets-shop-engine.js?v=v45';
import { getActivitySubOptions, runActivityOption } from '../engine/activity-engine.js?v=v45';
import { getFinanceSnapshot, getMarketPortfolioSummary } from '../engine/finance-engine.js?v=v45';

function makeAdultRichState(seed = 4040) {
  const state = createInitialState({
    name: 'Bima Wijaya',
    gender: 'L',
    birthYear: 1995,
    cityId: 'jakarta',
    strataId: 'atas',
    religion: 'Islam',
    seed
  });
  state.char.age = 28;
  state.char.licenses.ktp = true;
  state.char.stats.kesehatan = 90;
  state.char.stats.kebahagiaan = 85;
  state.char.stats.kecerdasan = 82;
  state.char.hidden.stres = 15;
  state.char.hidden.keimanan = 85;
  state.finance.cash = 4_000_000_000;
  state.finance.bankAccount = {
    opened: true,
    type: 'reguler',
    bankName: 'Bank Nusantara',
    balance: 2_000_000_000,
    dormant: false,
    openedYear: 2020
  };
  return state;
}

test('Sprint 4.1: Business ladder UMKM -> Bercabang -> PT Menengah -> Holding -> IPO + IDX stock', () => {
  const state = makeAdultRichState(4101);

  const b1Res = openBusiness(state, 'warung_kopi');
  assert.equal(b1Res.ok, true);
  const b2Res = openBusiness(state, 'bengkel');
  assert.equal(b2Res.ok, true);

  const biz1 = state.career.businesses.find((b) => b.id === b1Res.bizId);
  const biz2 = state.career.businesses.find((b) => b.id === b2Res.bizId);
  assert.equal(biz1.level, 'UMKM');
  assert.equal(biz1.branches, 1);
  assert.equal(biz1.shareOwnedPct, 100);
  assert.ok(biz1.valuation > 0);

  // Strategy toggle
  const stratRes = setBusinessStrategy(state, biz1.id, 'ekspansi');
  assert.equal(stratRes.ok, true);
  assert.equal(stratRes.inline, true);
  assert.equal(biz1.strategy, 'ekspansi');

  // Open branches -> Bercabang (2) -> PT Menengah (4)
  assert.equal(openBusinessBranch(state, biz1.id).ok, true);
  assert.equal(biz1.branches, 2);
  assert.equal(biz1.level, 'Bercabang');
  assert.equal(openBusinessBranch(state, biz1.id).ok, true);
  assert.equal(openBusinessBranch(state, biz1.id).ok, true);
  assert.equal(biz1.branches, 4);
  assert.equal(biz1.level, 'PT Menengah');

  // Make biz2 mature enough for Holding
  assert.equal(openBusinessBranch(state, biz2.id).ok, true);
  assert.equal(biz2.level, 'Bercabang');

  // Merge into Holding Group
  const holdRes = mergeIntoHoldingGroup(state, 'Wijaya Holding Group');
  assert.equal(holdRes.ok, true);
  assert.equal(state.career.businesses.length, 1);
  const holding = state.career.businesses[0];
  assert.equal(holding.level, 'Holding Group');
  assert.equal(holding.isHolding, true);
  assert.equal(holding.subsidiaries.length, 2);

  // Net worth includes Holding valuation via businessEquityTotal
  const snapPreIpo = getFinanceSnapshot(state);
  assert.equal(snapPreIpo.businessEquityTotal, holding.valuation);

  // Launch IPO (sell 25% shares)
  const cashBeforeIpo = state.finance.cash;
  const ipoRes = launchBusinessIpo(state, holding.id, 25);
  assert.equal(ipoRes.ok, true);
  assert.ok(ipoRes.ticker && ipoRes.ticker.length >= 4);
  assert.ok(ipoRes.ipoProceeds > 0);
  assert.equal(holding.ipoListed, true);
  assert.equal(holding.level, 'Tbk (IPO)');
  assert.equal(holding.shareOwnedPct, 75);
  assert.ok(state.finance.cash >= cashBeforeIpo + ipoRes.ipoProceeds);

  // Own IPO stock appears in market & getMarketPortfolioSummary
  const mkt = getMarketPortfolioSummary(state);
  const ipoStock = mkt.stocks.find((s) => s.code === ipoRes.ticker);
  assert.ok(ipoStock, 'IPO stock should appear in Mini-Bursa IDX');
  assert.equal(ipoStock.isPlayerIpo, true);
  assert.ok(ipoStock.ownedShares > 0);

  // No double-counting in netWorth after IPO
  const snapPostIpo = getFinanceSnapshot(state);
  assert.equal(snapPostIpo.businessEquityTotal, 0, 'IPO business equity should not be double-counted outside IDX stock value');
  assert.ok(snapPostIpo.investments.saham >= Math.round(ipoStock.ownedShares * ipoStock.price));

  // Dividend withdrawal respects 75% ownership
  holding.cashBox = 100_000_000;
  const wdRes = withdrawBusinessDividend(state, holding.id);
  assert.equal(wdRes.ok, true);
  assert.equal(wdRes.amount, 75_000_000);
});

test('Sprint 4.2: Annual business events resolve cleanly and turn processor updates IPO stock', () => {
  const state = makeAdultRichState(4202);
  const bRes = openBusiness(state, 'pt_besar');
  assert.equal(bRes.ok, true);
  const biz = state.career.businesses[0];

  assert.equal(BUSINESS_STRATEGIES.length, 3);
  assert.ok(BUSINESS_ANNUAL_EVENTS.length >= 12, `Expected >= 12 annual business events, got ${BUSINESS_ANNUAL_EVENTS.length}`);

  // Test resolving each non-closing event
  for (const [evId, chId] of [
    ['viral_tiktok', 'push'],
    ['mogok_kerja', 'bonus'],
    ['audit_pajak', 'comply'],
    ['mitra_curang', 'sue'],
    ['akuisisi', 'reject'],
    ['food_vlogger', 'special'],
    ['supplier_naik', 'negotiate'],
    ['kompetitor_banting', 'quality'],
    ['tawaran_franchise', 'accept'],
    ['karyawan_dibajak', 'counter'],
    ['audit_bpom', 'certify'],
    ['kolaborasi_brand', 'collab']
  ]) {
    const r = resolveBusinessAnnualEvent(state, biz.id, evId, chId);
    assert.equal(r.ok, true, `Event ${evId} choice ${chId} should resolve`);
  }

  // Test IPO stock price update on annual business turn
  const ipo = launchBusinessIpo(state, biz.id, 20);
  assert.equal(ipo.ok, true);
  const histLenBefore = state.finance.market.stocks[ipo.ticker].history.length;
  processAnnualBusinessesTurn(state, 2023, 'boom');
  assert.equal(state.finance.market.stocks[ipo.ticker].history.length, histLenBefore + 1);

  // Test acquisition accept sells business and clears IPO stock shares
  const acq = resolveBusinessAnnualEvent(state, biz.id, 'akuisisi', 'accept');
  assert.equal(acq.ok, true);
  assert.equal(state.career.businesses.length, 0);
  assert.equal(state.finance.market.stocks[ipo.ticker].ownedShares, 0);
});

test('Sprint 4.3: Segmented properties, productive land harvest, renovation rent boost, arrears & Boom bonus', () => {
  const state = makeAdultRichState(4303);

  // Catalog covers all 4 segments
  const segs = new Set(PROPERTIES.map((p) => p.segment));
  assert.ok(segs.has('hunian'));
  assert.ok(segs.has('komersial'));
  assert.ok(segs.has('lahan_produktif'));
  assert.ok(segs.has('angker'));
  assert.ok(SHOP_STORES.some((s) => s.id === 'agen_lahan_angker'));

  // Buy productive land (Kebun Sawit) & commercial rental (Kos 4 Pintu)
  const sawitRes = buyShopItem(state, 'agen_lahan_angker', 'kebun_sawit', { payMode: 'cash' });
  assert.equal(sawitRes.ok, true);
  const sawit = state.finance.properties.find((p) => p.itemId === 'kebun_sawit');
  assert.ok(sawit);
  assert.equal(sawit.isProductiveLand, true);

  const kosRes = buyShopItem(state, 'agen_komersial_vila', 'kos_4pintu', { payMode: 'cash' });
  assert.equal(kosRes.ok, true);
  const kos = state.finance.properties.find((p) => p.itemId === 'kos_4pintu');
  assert.ok(kos);

  // Renovation increases monthlyRent by +8%
  kos.condition = 70;
  const rentBefore = kos.monthlyRent;
  const renRes = renovateProperty(state, kos.id);
  assert.equal(renRes.ok, true);
  assert.equal(kos.condition, 100);
  assert.equal(kos.monthlyRent, Math.round(rentBefore * 1.08));

  // Tenant arrears collection
  kos.tenantArrears = 12_000_000;
  const colRes = collectTenantArrears(state, kos.id);
  assert.equal(colRes.ok, true);
  assert.equal(kos.tenantArrears, 0);
  assert.ok(colRes.collected >= 7_200_000);

  // Advance turn during boom -> productive land harvests income
  state.meta.nextMacroCondition = 'boom';
  advanceTurn(state);
  const closedLedger = state.finance.ledger[String(state.char.birthYear + state.char.age - 1)];
  const harvestEntry = (closedLedger?.entries || []).find((e) => /panen|sawit|TBS/i.test(e.desc || e.label || ''));
  assert.ok(harvestEntry && harvestEntry.amount > 0, 'Productive land should yield annual harvest income');

  // Compare Boom vs Normal selling price (+22% boom premium)
  const sBoom = makeAdultRichState(4304);
  const sNorm = makeAdultRichState(4304);
  buyShopItem(sBoom, 'agen_komersial_vila', 'kos_4pintu', { payMode: 'cash' });
  buyShopItem(sNorm, 'agen_komersial_vila', 'kos_4pintu', { payMode: 'cash' });
  sBoom.meta.lastMacroCondition = 'boom';
  sNorm.meta.lastMacroCondition = 'normal';
  const rBoom = sellPropertyItem(sBoom, sBoom.finance.properties[0].id);
  const rNorm = sellPropertyItem(sNorm, sNorm.finance.properties[0].id);
  assert.equal(rBoom.ok, true);
  assert.equal(rBoom.boomBonus, true);
  assert.ok(Math.abs(rBoom.sellVal / rNorm.sellVal - 1.22) < 0.02, 'Boom sell value should be ~1.22x normal');
});

test('Sprint 4.4: Haunted Property synergy <-> Mistis cleansing (2x value) <-> TikTok/IG Uji Nyali', () => {
  const state = makeAdultRichState(4404);

  const buyRes = buyShopItem(state, 'agen_lahan_angker', 'rumah_tua_angker', { payMode: 'cash' });
  assert.equal(buyRes.ok, true);
  const hauntedProp = state.finance.properties.find((p) => p.itemId === 'rumah_tua_angker');
  assert.ok(hauntedProp);
  assert.equal(hauntedProp.haunted, true);

  // Activity Mistis tab dynamically unlocks haunted property actions
  const prayOpts = getActivitySubOptions(state, 'pray');
  assert.ok(prayOpts.some((o) => o.id === 'ruwatan_angker'));
  assert.ok(prayOpts.some((o) => o.id === 'paranormal_angker'));
  assert.ok(prayOpts.some((o) => o.id === 'uji_nyali_angker'));

  // Film Uji Nyali TikTok -> boosts followers, adds phone socialFeed post, pays endorse, adds stress/health impact
  const cashBefore = state.finance.cash;
  const stressBefore = state.char.hidden.stres;
  const filmRes = filmHauntedContent(state, hauntedProp.id, 'tt');
  assert.equal(filmRes.ok, true);
  assert.ok(filmRes.gainedFollowers >= 2800);
  assert.ok(state.char.socialMedia.followers >= filmRes.gainedFollowers);
  assert.ok(state.finance.cash > cashBefore);
  assert.ok(state.char.hidden.stres > stressBefore);
  assert.ok((state.phone.socialFeed || []).some((p) => p.styleLabel === 'Uji Nyali Mistis'));

  // Cleanse haunted property via Ustadz (retry across seeds if RNG fails, deterministic seed check)
  let cleansed = false;
  for (let seed = 4410; seed < 4425; seed++) {
    const s2 = makeAdultRichState(seed);
    buyShopItem(s2, 'agen_lahan_angker', 'rumah_tua_angker', { payMode: 'cash' });
    const hp = s2.finance.properties[0];
    const oldVal = hp.value;
    const oldRent = hp.monthlyRent;
    const actRes = runActivityOption(s2, 'pray', 'ruwatan_angker');
    assert.equal(actRes.ok, true);
    if (actRes.cleansed) {
      assert.equal(hp.haunted, false);
      assert.equal(hp.cleansed, true);
      assert.equal(hp.value, oldVal * 2);
      assert.equal(hp.monthlyRent, Math.round(oldRent * 1.4));
      cleansed = true;
      break;
    }
  }
  assert.equal(cleansed, true, 'Cleansing haunted property should succeed and double property value');
});

test('Sprint 4.5: Legacy inheritance preserves IPO stocks, Holding business, and segmented properties', () => {
  const parent = makeAdultRichState(4505);
  parent.char.age = 62;
  parent.finance.willType = 'sole_heir';

  const bRes = openBusiness(parent, 'pt_besar');
  assert.equal(bRes.ok, true);
  const ipoRes = launchBusinessIpo(parent, bRes.bizId, 25);
  assert.equal(ipoRes.ok, true);
  buyShopItem(parent, 'agen_lahan_angker', 'sawah_produktif', { payMode: 'cash' });
  buyShopItem(parent, 'agen_lahan_angker', 'rumah_tua_angker', { payMode: 'cash' });

  const childNpc = {
    id: 'npc_heir_1',
    name: 'Raka Wijaya',
    gender: 'L',
    age: 26,
    group: 'children',
    role: 'Anak Laki-laki',
    alive: true,
    abandoned: false,
    closeness: 90
  };
  parent.npcs.push(childNpc);
  parent.finance.soleHeirId = childNpc.id;

  const next = createLegacyChildState(parent, childNpc, 0);
  assert.equal(next.career.businesses.length, 1);
  assert.equal(next.career.businesses[0].ipoCode, ipoRes.ticker);
  assert.ok(next.finance.market?.stocks?.[ipoRes.ticker]?.ownedShares > 0, 'Child should inherit parent IPO shares');
  assert.equal(next.finance.properties.length, 2);
  assert.ok(next.finance.properties.some((p) => p.isProductiveLand));
  assert.ok(next.finance.properties.some((p) => p.haunted));
  const snapNext = getFinanceSnapshot(next);
  assert.ok(snapNext.netWorth > 0);
});

test('Sprint 4.6: UI wiring for 2x2 business KPI dashboard, business_event_modal, and haunted property synergy', () => {
  const careerUi = fs.readFileSync(path.resolve('ui/screens/career-tab.js'), 'utf8');
  const assetsUi = fs.readFileSync(path.resolve('ui/assets-modals.js'), 'utf8');
  const modalsUi = fs.readFileSync(path.resolve('ui/modals.js'), 'utf8');

  assert.ok(careerUi.includes('biz-kpi-grid'), 'career-tab.js must render 2x2 KPI business grid');
  assert.ok(careerUi.includes('btn-merge-holding'), 'career-tab.js must include Holding merge CTA');
  assert.ok(careerUi.includes('data-biz-strat'), 'career-tab.js must include strategy selector');
  assert.ok(careerUi.includes('data-ipobiz'), 'career-tab.js must include IPO action');

  assert.ok(assetsUi.includes("modal.type === 'business_event_modal'"), 'assets-modals.js must render business_event_modal');
  assert.ok(assetsUi.includes('am-agen-lahan'), 'assets-modals.js must link to agen_lahan_angker store');
  assert.ok(assetsUi.includes('prop-collect-arrears'), 'assets-modals.js must render tenant arrears collection button');
  assert.ok(assetsUi.includes('prop-cleanse-ustadz'), 'assets-modals.js must render Ustadz cleansing button');
  assert.ok(assetsUi.includes('prop-uji-tt'), 'assets-modals.js must render TikTok Uji Nyali button');
  assert.ok(assetsUi.includes('stockList.find('), 'assets-modals.js must find selected stock in array cleanly');

  assert.ok(modalsUi.includes("'business_event_modal'"), 'modals.js must treat business_event_modal as mandatory');
});

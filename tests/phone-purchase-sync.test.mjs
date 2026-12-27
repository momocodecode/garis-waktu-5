import test from 'node:test';
import assert from 'node:assert/strict';

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createNewGame } from '../engine/state.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { eraCost } from '../data/eras.js?v=v45';
import { ACTIVITIES_32 } from '../data/activities-data.js?v=v45';
import { buyShopItem, sellPossession, pawnPossession, giftPossessionToNpc } from '../engine/assets-shop-engine.js?v=v45';
import { runActivityOption, getActivitySubOptions } from '../engine/activity-engine.js?v=v45';
import { ensurePhoneState, getPhoneAccessStatus, getAvailablePhoneApps, getPhoneNotesSummary } from '../engine/phone-engine.js?v=v45';
import { spendMoney, addIncome } from '../engine/finance-engine.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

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

test('5. All entry-level phones unlock Menu HP and social media apps for minors and adults', () => {
  const entryIds = [
    'hp_samsung_young',
    'hp_andromax',
    'hp_xiaomi_redmi',
    'hp_oppo_a',
    'hp_realme_c',
    'hp_infinix_hot',
  ];
  for (const age of [13, 18]) {
    for (let i = 0; i < entryIds.length; i += 1) {
      const id = entryIds[i];
      const s = makeFreshChar({ age, cash: 30_000_000, seed: 600 + age * 10 + i });
      let res = buyShopItem(s, 'toko_elektronik', id, { payMode: 'cash', fundingMode: 'self' });
      if (!res.ok && res.parentRefusal && typeof res.parentRefusal._onDefyConfirm === 'function') {
        res = res.parentRefusal._onDefyConfirm();
      }
      assert.equal(res.ok, true, `${id} (age ${age}) should be purchasable`);
      const access = getPhoneAccessStatus(s);
      assert.equal(access.allowed, true, `${id} (age ${age}) must unlock Menu HP`);
      assert.equal(access.isSmartphone, true, `${id} (age ${age}) must be detected as smartphone`);
      const apps = getAvailablePhoneApps(s).map((a) => a.id);
      assert.ok(apps.includes('twt'), `${id} should expose Twt inside HP`);
      assert.ok(apps.includes('ig'), `${id} should expose Instagram inside HP`);
      assert.ok(apps.includes('tiktok'), `${id} should expose TikTok inside HP`);
    }
  }
});

test('6. Minor beli_gawai parent refusal -> _onDefyConfirm delivers smartphone and unlocks Menu HP', () => {
  let triggered = false;
  for (let tries = 0; tries < 25; tries += 1) {
    const s = makeFreshChar({ age: 13, cash: 20_000_000, seed: 700 + tries });
    for (const p of s.npcs.filter((n) => n.group === 'parents')) {
      p.closeness = 10;
      p.stress = 98;
      p.trait = 'pelit';
      p.monthlySalary = 1_500_000;
    }
    s.char.strata = 'miskin';
    s.finance.parentBudgetYearly = 15_000_000;
    const cashBefore = s.finance.cash;
    const res = runActivityOption(s, 'shopping', 'beli_gawai', { mode: 'self' });
    if (!res.ok && res.parentRefusal) {
      triggered = true;
      assert.equal(s.finance.cash, cashBefore, 'cash must not be deducted before defy');
      assert.equal(typeof res.parentRefusal._onDefyConfirm, 'function');
      const defyRes = res.parentRefusal._onDefyConfirm();
      assert.equal(defyRes.ok, true);
      assert.ok(s.finance.cash < cashBefore);
      assert.equal(s.finance.possessions.some((x) => x.itemId === 'gd_hp_mid'), true);
      assert.equal(getPhoneAccessStatus(s).allowed, true);
      break;
    }
  }
  assert.equal(triggered, true, 'minor beli_gawai should be able to trigger parentRefusal with _onDefyConfirm');
});

test('7. Selling, pawning, or gifting the last entry-level phone immediately locks Menu HP without ghost resurrection', () => {
  for (const mode of ['sell', 'pawn', 'gift']) {
    const s = makeFreshChar({ age: 18, cash: 20_000_000, seed: 800 + mode.length });
    const buyRes = buyShopItem(s, 'toko_elektronik', 'hp_xiaomi_redmi', { payMode: 'cash', fundingMode: 'self' });
    assert.equal(buyRes.ok, true);
    assert.equal(getPhoneAccessStatus(s).allowed, true);

    const phoneItem = s.finance.possessions.find((p) => p.itemId === 'hp_xiaomi_redmi');
    assert.ok(phoneItem);

    let rmRes;
    if (mode === 'sell') {
      rmRes = sellPossession(s, phoneItem.id);
    } else if (mode === 'pawn') {
      rmRes = pawnPossession(s, phoneItem.id);
    } else {
      const npc = s.npcs.find((n) => n.alive);
      assert.ok(npc);
      rmRes = giftPossessionToNpc(s, phoneItem.id, npc.id);
    }
    assert.equal(rmRes.ok, true, `${mode} should succeed`);
    assert.equal(s.phone.owned, false, `phone.owned should be false after ${mode}`);
    assert.equal(getPhoneAccessStatus(s).allowed, false, `Menu HP must lock after ${mode}`);

    // Re-running ensurePhoneState must NOT resurrect the disposed phone from ledger
    ensurePhoneState(s);
    assert.equal(s.phone.owned, false, `ensurePhoneState must not resurrect phone after ${mode}`);
    assert.equal(getPhoneAccessStatus(s).allowed, false);
  }
});

test('8. Ghost phone recovery recovers entry-level Beli tunai ledger entries and skips pawned phones', () => {
  const s1 = makeFreshChar({ age: 18, cash: 10_000_000, seed: 901 });
  const year1 = currentYear(s1);
  spendMoney(s1, 'Lainnya', 'Beli tunai Samsung Galaxy Young', eraCost(1_100_000, year1), { mandatory: false, year: year1 });
  ensurePhoneState(s1);
  assert.equal(s1.phone.owned, true);
  assert.equal(getPhoneAccessStatus(s1).allowed, true);
  assert.equal(s1.finance.possessions[0].itemId, 'hp_samsung_young');

  // Pawned phone in ledger must NOT be recovered
  const s2 = makeFreshChar({ age: 18, cash: 10_000_000, seed: 902 });
  const year2 = currentYear(s2);
  spendMoney(s2, 'Lainnya', 'Beli tunai Xiaomi Redmi Series', eraCost(2_100_000, year2), { mandatory: false, year: year2 });
  addIncome(s2, 'Lainnya', 'Gadai / lepas di Pegadaian (Xiaomi Redmi Series)', 1_000_000, { year: year2 });
  ensurePhoneState(s2);
  assert.equal(s2.phone.owned, false);
  assert.equal(getPhoneAccessStatus(s2).allowed, false);
});

test('9. Social media is exclusively accessed via HP (removed from ACTIVITIES_32, favorites, and assets-tab)', () => {
  assert.equal(ACTIVITIES_32.some((a) => a.id === 'social_media'), false, 'social_media must not be in ACTIVITIES_32');

  const s = makeFreshChar({ age: 18, cash: 10_000_000, seed: 950 });
  const sub = getActivitySubOptions(s, 'social_media');
  assert.ok(Array.isArray(sub));
  assert.equal(sub.every((o) => o.locked), true, 'social_media sub-options must all be locked and point to Menu HP');
  const actRes = runActivityOption(s, 'social_media', 'ig');
  assert.equal(actRes.ok, false);
  assert.match(actRes.msg, /Menu HP/i);

  s.favorites = ['social_media', 'study_extra'];
  const migrated = migrateState(s);
  assert.equal(migrated.favorites.includes('social_media'), false);
  assert.equal(migrated.favorites.includes('study_extra'), true);

  const assetsTabSrc = fs.readFileSync(path.join(ROOT_DIR, 'ui/screens/assets-tab.js'), 'utf8');
  assert.equal(assetsTabSrc.includes('social_media_modal'), false, 'assets-tab must not render standalone social media menu');
});

test('10. Phone Notes summary and Phone UI menu fixes work accurately', () => {
  const s = makeFreshChar({ age: 20, cash: 10_000_000, seed: 970 });
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.institusi = { id: 'itb', name: 'ITB Bandung' };
  s.edu.peminatanAtauJurusan = 'Teknik Informatika';
  s.edu.kelasAtauSemester = 4;
  s.plans = { pinnedIds: ['sekolah_unggulan'], completedIds: [] };
  s.char.country = 'Jepang';
  s.char.abroadCity = 'Tokyo';
  s.char.visaStatus = 'work_sponsored';
  s.char.visaYearsLeft = 3;

  const notes = getPhoneNotesSummary(s);
  const eduAgenda = notes.agenda.find((a) => a.label === 'Pendidikan');
  assert.ok(eduAgenda, 'agenda should include Pendidikan');
  assert.match(eduAgenda.detail, /ITB Bandung/);
  assert.match(eduAgenda.detail, /Teknik Informatika/);
  assert.match(eduAgenda.detail, /Sem 4/);

  const planAgenda = notes.agenda.find((a) => a.label === 'Rencana Aktif');
  assert.ok(planAgenda, 'agenda should include Rencana Aktif');
  assert.match(planAgenda.detail, /Masuk Sekolah Favorit/);

  const visaAgenda = notes.agenda.find((a) => a.label === 'Domisili & Visa');
  assert.ok(visaAgenda, 'agenda should include Domisili & Visa');
  assert.match(visaAgenda.detail, /Tokyo, Jepang/);
  assert.doesNotMatch(visaAgenda.detail, /work_sponsored/);

  const phoneModalsSrc = fs.readFileSync(path.join(ROOT_DIR, 'ui/phone-modals.js'), 'utf8');
  assert.ok(phoneModalsSrc.includes("storeId: 'toko_elektronik', subCat: 'smartphone'"), '#phone-go-shop should open Sentra Elektronik smartphone tab');
  const rawShellMatches = phoneModalsSrc.match(/return shellHtml\(/g) || [];
  assert.equal(rawShellMatches.length, 0, 'all phone app views should use baseShell() instead of raw shellHtml()');
});

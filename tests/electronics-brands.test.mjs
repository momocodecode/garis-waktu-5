import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ELECTRONICS_SUBCATEGORIES,
  ELECTRONICS_PHONES,
  isPhoneInEra,
  resolvePhoneMeta,
} from '../data/assets-shop-data.js?v=v45';
import { getOnlineShopCatalogForYear } from '../data/phone-apps-data.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { ensureFinanceState, addIncome, getAvailablePaymentMethods } from '../engine/finance-engine.js?v=v45';
import {
  getStoreById,
  getShopItem,
  buyShopItem,
  createSocialAccount,
  postSocialContent,
} from '../engine/assets-shop-engine.js?v=v45';
import {
  ensurePhoneState,
  syncPhoneOwnership,
  setActivePhone,
  getPhoneAccessStatus,
  buyOnlineShopItem,
} from '../engine/phone-engine.js?v=v45';

function makeRichState({ birthYear = 1998, age = 26, cash = 200_000_000, seed = 101 } = {}) {
  const s = createNewGame({
    name: 'Raka',
    gender: 'L',
    birthYear,
    cityId: 'jakarta',
    strata: 'menengah',
    mode: 'santai',
    seed,
  });
  s.char.age = age;
  s.char.licenses.ktp = true;
  ensureFinanceState(s);
  const need = Math.max(0, cash - s.finance.cash);
  if (need > 0) addIncome(s, 'Gaji', 'Modal uji elektronik', need);
  ensurePhoneState(s);
  return s;
}

test('Toko Elektronik memiliki tepat 5 sub-kategori dan item di tiap sub-kategori', () => {
  assert.deepEqual(
    ELECTRONICS_SUBCATEGORIES.map((sc) => sc.id),
    ['smartphone', 'laptop', 'pc_gaming', 'kamera', 'audio_wearable']
  );

  const store = getStoreById('toko_elektronik');
  assert.ok(store, 'toko_elektronik harus ada');
  assert.equal(store.hasSubCategories, true);

  for (const sc of ELECTRONICS_SUBCATEGORIES) {
    const items = store.items.filter((it) => it.subCategory === sc.id);
    assert.ok(items.length > 0, `sub-kategori ${sc.id} tidak boleh kosong`);
  }

  const recipeBook = store.items.find((it) => it.id === 'bk_resep_nusantara');
  assert.ok(recipeBook, 'bk_resep_nusantara harus tetap tersedia');
  assert.equal(recipeBook.subCategory, 'lainnya');
  assert.equal(ELECTRONICS_PHONES.length, 16);
  assert.equal(ELECTRONICS_PHONES.some((p) => p.phoneTier === 'jadul' || p.phoneTier === 'qwerty'), false);
});

test('Katalog HP modern tersedia tanpa filter era di toko fisik dan BelanjaAja', () => {
  const phones1998 = ELECTRONICS_PHONES.filter((p) => isPhoneInEra(p, 1998));
  assert.equal(phones1998.length, 16, 'Semua HP modern tersedia tanpa kunci tahun');

  const phones2024 = ELECTRONICS_PHONES.filter((p) => isPhoneInEra(p, 2024));
  const tiers2024 = new Set(phones2024.map((p) => p.phoneTier));
  assert.equal(tiers2024.has('jadul'), false);
  assert.equal(tiers2024.has('qwerty'), false);
  assert.ok(tiers2024.has('entry') && tiers2024.has('midrange') && tiers2024.has('flagship'));

  const online2024 = getOnlineShopCatalogForYear(2024);
  const onlinePhoneIds = online2024.filter((it) => it.possessionId?.startsWith('hp_')).map((it) => it.id);
  assert.ok(onlinePhoneIds.includes('shop_hp_xiaomi_redmi'));
  assert.ok(onlinePhoneIds.includes('shop_hp_samsung_a'));
  assert.ok(onlinePhoneIds.includes('shop_hp_iphone_pro'));
  assert.equal(onlinePhoneIds.includes('shop_hp_jadul'), false);
  assert.equal(onlinePhoneIds.includes('shop_hp_nokia_3310'), false);
  assert.equal(onlinePhoneIds.includes('shop_hp_bb_bold'), false);
});

test('Membeli berbagai merk HP modern menyinkronkan metadata state.phone dan status akses', () => {

  const s2024 = makeRichState({ birthYear: 1998, age: 26 }); // 2024
  const rRedmi = buyShopItem(s2024, 'toko_elektronik', 'hp_xiaomi_redmi', { payMethod: 'cash' });
  assert.equal(rRedmi.ok, true, rRedmi.msg);
  assert.equal(s2024.phone.brand, 'Xiaomi');
  assert.equal(s2024.phone.os, 'android');
  assert.equal(s2024.phone.tier, 'entry');
  const redmiPos = s2024.finance.possessions.find((p) => p.itemId === 'hp_xiaomi_redmi');
  assert.ok(redmiPos);
  assert.equal(s2024.phone.activePhoneId, redmiPos.id);

  s2024.phone.internetActive = true;
  const rSamA = buyOnlineShopItem(s2024, 'shop_hp_samsung_a', 'cash');
  assert.equal(rSamA.ok, true, rSamA.msg);
  assert.equal(s2024.phone.brand, 'Samsung');
  assert.equal(s2024.phone.os, 'android');
  assert.equal(s2024.phone.tier, 'midrange');
  const samPos = s2024.finance.possessions.find((p) => p.itemId === 'hp_samsung_a' || p.id === 'hp_samsung_a');
  assert.ok(samPos);
  assert.equal(s2024.phone.activePhoneId, samPos.id);

  const rIphone = buyShopItem(s2024, 'toko_elektronik', 'hp_iphone_pro', { payMethod: 'cash' });
  assert.equal(rIphone.ok, true, rIphone.msg);
  assert.equal(s2024.phone.brand, 'Apple');
  assert.equal(s2024.phone.os, 'ios');
  assert.equal(s2024.phone.tier, 'flagship');
  const iphonePos = s2024.finance.possessions.find((p) => p.itemId === 'hp_iphone_pro');
  assert.ok(iphonePos);
  assert.equal(s2024.phone.activePhoneId, iphonePos.id);
  assert.ok(s2024.phone.cameraScore >= 90);
  assert.ok(s2024.phone.perfScore >= 90);

  const acc2024 = getPhoneAccessStatus(s2024);
  assert.equal(acc2024.isSmartphone, true);
  assert.equal(acc2024.os, 'ios');
  assert.equal(acc2024.brand, 'Apple');
});

test('Kepemilikan banyak HP dan setActivePhone memicu verifikasi ulang IKD', () => {
  const s = makeRichState({ birthYear: 1998, age: 26 });
  s.char.licenses.ikd = true;
  s.char.licenses.ikdQrVerified = true;
  s.char.licenses.ikdNeedsReverify = false;

  const r1 = buyShopItem(s, 'toko_elektronik', 'hp_xiaomi_redmi', { payMethod: 'cash' });
  assert.equal(r1.ok, true, r1.msg);
  const redmiPos = s.finance.possessions.find((p) => p.itemId === 'hp_xiaomi_redmi');
  s.char.licenses.ikdQrVerified = true;
  s.char.licenses.ikdNeedsReverify = false;

  const r2 = buyShopItem(s, 'toko_elektronik', 'hp_iphone_pro', { payMethod: 'cash' });
  assert.equal(r2.ok, true, r2.msg);
  const iphonePos = s.finance.possessions.find((p) => p.itemId === 'hp_iphone_pro');
  assert.equal(s.phone.activePhoneId, iphonePos.id);
  assert.equal(s.char.licenses.ikdNeedsReverify, true);
  assert.equal(s.char.licenses.ikdQrVerified, false);

  s.char.licenses.ikdQrVerified = true;
  s.char.licenses.ikdNeedsReverify = false;

  const sw = setActivePhone(s, redmiPos.id);
  assert.equal(sw.ok, true, sw.msg);
  assert.equal(s.phone.activePhoneId, redmiPos.id);
  assert.equal(s.phone.brand, 'Xiaomi');
  assert.equal(s.phone.tier, 'entry');
  assert.equal(s.char.licenses.ikdNeedsReverify, true);
  assert.equal(s.char.licenses.ikdQrVerified, false);
});

test('postSocialContent diskalakan oleh kamera HP aktif, kamera dedicated, dan laptop', () => {
  const sLow = makeRichState({ birthYear: 1998, age: 26, seed: 777 });
  sLow.finance.possessions.push({
    id: 'hp_nokia_3310',
    name: 'Nokia 3310',
    brand: 'Nokia',
    category: 'gadget',
    subCategory: 'smartphone',
    phoneTier: 'jadul',
    phoneOs: 'feature',
    cameraScore: 12,
    perfScore: 15,
    value: 500_000,
    condition: 100,
  });
  syncPhoneOwnership(sLow);

  const sPro = makeRichState({ birthYear: 1998, age: 26, seed: 777 });
  const rPhone = buyShopItem(sPro, 'toko_elektronik', 'hp_iphone_pro', { payMethod: 'cash' });
  const rCam = buyShopItem(sPro, 'toko_elektronik', 'gd_kamera', { payMethod: 'cash' });
  const rLap = buyShopItem(sPro, 'toko_elektronik', 'gd_laptop', { payMethod: 'cash' });
  assert.equal(rPhone.ok && rCam.ok && rLap.ok, true);

  assert.equal(createSocialAccount(sLow, 'ig').ok, true);
  assert.equal(createSocialAccount(sPro, 'ig').ok, true);

  const lowBefore = sLow.finance.socialMedia.accounts.find((a) => a.platform === 'ig' || a.id === 'ig').followers;
  const proBefore = sPro.finance.socialMedia.accounts.find((a) => a.platform === 'ig' || a.id === 'ig').followers;

  const pLow = postSocialContent(sLow, 'ig', 'vlog');
  const pPro = postSocialContent(sPro, 'ig', 'vlog');
  assert.equal(pLow.ok, true, pLow.msg);
  assert.equal(pPro.ok, true, pPro.msg);

  const lowGain = sLow.finance.socialMedia.accounts.find((a) => a.platform === 'ig' || a.id === 'ig').followers - lowBefore;
  const proGain = sPro.finance.socialMedia.accounts.find((a) => a.platform === 'ig' || a.id === 'ig').followers - proBefore;
  assert.ok(proGain > lowGain, `Gear pro (${proGain}) harus mengungguli HP jadul (${lowGain})`);
});

test('Kompatibilitas penuh save lama dengan ID gd_hp_mid dan gd_hp_flag', () => {
  const s = makeRichState({ birthYear: 1998, age: 26 });
  s.finance.possessions.push({
    id: 'gd_hp_mid',
    name: 'Smartphone Menengah',
    category: 'gadget',
    value: 3_200_000,
    condition: 100,
  });
  const synced = syncPhoneOwnership(s);
  assert.equal(synced.owned, true);
  assert.equal(getPhoneAccessStatus(s).isSmartphone, true);
  assert.equal(synced.activePhoneId, 'gd_hp_mid');

  const resolvedMid = resolvePhoneMeta({ id: 'gd_hp_mid' });
  assert.ok(resolvedMid && resolvedMid.phoneTier === 'midrange');

  const resolvedFlag = getShopItem('toko_elektronik', 'gd_hp_flag');
  assert.ok(resolvedFlag, 'Alias gd_hp_flag harus tetap teresolusi di toko_elektronik');

  const methods = getAvailablePaymentMethods(s, 100_000);
  assert.ok(methods.some((m) => m.id === 'ewallet'), 'Save lama dengan gd_hp_mid tetap membuka E-Wallet di 2024');
});

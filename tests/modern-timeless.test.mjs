import test from 'node:test';
import assert from 'node:assert/strict';

import { getEraInfo, eraCost } from '../data/eras.js?v=v45';
import { ELECTRONICS_PHONES, LEGACY_PHONE_ALIASES, resolvePhoneMeta, isPhoneInEra } from '../data/assets-shop-data.js?v=v45';
import { getOnlineShopCatalogForYear } from '../data/phone-apps-data.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { computeLpdpBondRule } from '../engine/abroad-engine.js?v=v45';
import { isKrisEraActive, getJpPensionAge, getWelfareSystemLabel } from '../engine/wni-adult-engine.js?v=v45';
import { computePostStudyVisa } from '../data/visa-rules-data.js?v=v45';

test('eraCost konstan tanpa inflasi di seluruh rentang tahun internal', () => {
  const base = eraCost(100_000, 2026);
  assert.equal(base, 100_000);
  for (const yr of [1975, 1998, 2005, 2015, 2026, 2046, 2076, 2116]) {
    assert.equal(eraCost(100_000, yr), base, `eraCost harus tetap stabil di tahun internal ${yr}`);
  }
  assert.equal(eraCost(0, 2026), 0);
});

test('getEraInfo selalu mengembalikan konfigurasi Indonesia Modern Permanen', () => {
  for (const yr of [1980, 1998, 2008, 2020, 2026, 2080]) {
    const e = getEraInfo(yr);
    assert.equal(e.inflation, 1.0);
    assert.equal(e.ptnName, 'SNBP / SNBT');
    assert.equal(e.examName, 'Ujian Kelulusan');
    for (const flag of [
      'zonasi', 'kurikulumMerdeka', 'bpjs', 'ojol', 'medsos', 'datingApp',
      'pinjol', 'judol', 'pppk', 'catCpns', 'bimbelDaring', 'kipk', 'lpdp',
      'featurePhone', 'smartphone', 'onlineShop', 'foodDelivery', 'mbanking', 'ewallet'
    ]) {
      assert.equal(e[flag], true, `Flag modern ${flag} harus selalu true (${yr})`);
    }
    assert.equal(e.sdsb, false);
    assert.equal(e.covid, false);
    assert.equal(e.krismon, false);
  }
});

test('Narasi kelahiran tidak menampilkan tahun lahir kalender', () => {
  const s = createNewGame({ name: 'Bima', gender: 'L', cityId: 'jakarta', strata: 'menengah', seed: 99 });
  assert.equal(s.char.birthYear, 2026);
  const firstEntry = s.log?.[0]?.text || s.log?.[0]?.entries?.[0]?.text || '';
  const allStartText = JSON.stringify(s.log || []);
  assert.doesNotMatch(firstEntry, /pada tahun\s+\d{4}/i);
  assert.doesNotMatch(allStartText, /pada tahun\s+2026/i);
});

test('Katalog HP bebas model jadul/qwerty dan berisi 16 HP modern lintas 3 kelas', () => {
  assert.equal(ELECTRONICS_PHONES.length, 16);
  const tiers = new Set(ELECTRONICS_PHONES.map((p) => p.phoneTier));
  assert.equal(tiers.has('jadul'), false);
  assert.equal(tiers.has('qwerty'), false);
  assert.ok(tiers.has('entry'));
  assert.ok(tiers.has('midrange'));
  assert.ok(tiers.has('flagship'));

  for (const p of ELECTRONICS_PHONES) {
    assert.equal(isPhoneInEra(p, 1995), true);
    assert.equal(isPhoneInEra(p, 2026), true);
  }

  const online = getOnlineShopCatalogForYear(2026);
  assert.equal(online.some((it) => it.id === 'shop_hp_jadul'), false);
  assert.equal(online.some((it) => it.phoneTier === 'jadul' || it.phoneTier === 'qwerty'), false);

  assert.ok(LEGACY_PHONE_ALIASES.gd_hp_mid);
  assert.ok(LEGACY_PHONE_ALIASES.gd_hp_flag);
  assert.equal(resolvePhoneMeta({ id: 'gd_hp_mid' })?.phoneTier, 'midrange');
  assert.equal(resolvePhoneMeta({ id: 'gd_hp_flag' })?.phoneTier, 'flagship');
});

test('Aturan modern tunggal aktif tanpa percabangan era lama', () => {
  assert.equal(computeLpdpBondRule(2015, 2).bondRule, 'lpdp_wajib_pulang_2n');
  assert.equal(computeLpdpBondRule(2015, 2).bondYears, 4);
  assert.equal(computeLpdpBondRule(2026, 3).bondYears, 6);

  assert.equal(isKrisEraActive(2020, 0), true);
  assert.equal(isKrisEraActive(2026, 10), true);
  assert.equal(isKrisEraActive(2030, 5), true);

  assert.equal(getJpPensionAge(2019), 59);
  assert.equal(getJpPensionAge(2025), 59);
  assert.equal(getWelfareSystemLabel(2020), 'DTSEN');
  assert.equal(getWelfareSystemLabel(2026), 'DTSEN');

  assert.equal(computePostStudyVisa('Inggris', { degreeLevel: 'S1', graduationYear: 2027 }).visa.yearsLeft, 2);
  assert.equal(computePostStudyVisa('Inggris', { degreeLevel: 'S2', graduationYear: 2028 }).visa.yearsLeft, 2);
  assert.equal(computePostStudyVisa('Inggris', { degreeLevel: 'S3', graduationYear: 2028 }).visa.yearsLeft, 3);
});

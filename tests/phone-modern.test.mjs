import test from 'node:test';
import assert from 'node:assert/strict';

import { getEraInfo, eraCost } from '../data/eras.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { currentYear, evaluateRestu } from '../engine/rules.js?v=v45';
import { ensureFinanceState, addIncome, openBankAccount, getFinanceSnapshot } from '../engine/finance-engine.js?v=v45';
import { buyShopItem } from '../engine/assets-shop-engine.js?v=v45';
import { createInstallmentLoan } from '../engine/credit-pinjol-engine.js?v=v45';
import {
  ensurePhoneState,
  getPhoneAccessStatus,
  getAvailablePhoneApps,
  getPhoneBadgeCount,
  payPhoneOrder,
  orderFoodDelivery,
  runOjolDriverShift,
  buyOnlineShopItem,
  topUpEwallet,
  transferViaMbanking,
  payBillViaPhone,
  generateIncomingMessages,
  replyChatMessage,
  handleApkScam,
  getFoodDeliveryBrand,
  pickAffordablePhonePayMethod,
  setActivePhone,
  setPhoneWallpaper,
  setPhoneSkipLockscreen,
  getPhoneLockscreenNotifications,
  getPhoneNotesSummary,
  createNativeSocialAccount,
  publishNativeSocialPost,
  claimNativeSocialEndorse
} from '../engine/phone-engine.js?v=v45';
import { syncSocialMediaState } from '../engine/wni-adult-engine.js?v=v45';

function makeModernAdult({ birthYear = 1998, age = 26, cash = 20_000_000, bankBalance = 15_000_000, eWallet = 500_000, phoneId = 'gd_hp_mid' } = {}) {
  const s = createNewGame({ name: 'Bima', gender: 'L', birthYear, cityId: 'jakarta', strata: 'menengah', mode: 'santai', seed: 42 });
  s.char.age = age; // year = 1998 + 26 = 2024
  s.char.licenses.ktp = true;
  s.char.skckClean = true;
  ensureFinanceState(s);
  const need = Math.max(0, (cash + bankBalance) - s.finance.cash);
  if (need > 0) addIncome(s, 'Gaji', 'Modal awal uji', need);
  if (bankBalance > 0) {
    const res = openBankAccount(s, { bankName: 'Bank Nusantara', initialDeposit: bankBalance, type: 'reguler' });
    assert.equal(res.ok, true, res.msg);
  }
  s.finance.possessions.push({ id: phoneId, name: 'Smartphone Harian', category: 'gadget', value: 3_200_000, condition: 100 });
  const p = ensurePhoneState(s);
  p.eWalletBalance = eWallet;
  p.internetActive = true;
  return s;
}

test('Kloter 3: Era flags selalu modern permanen (tanpa inflasi/kunci tahun)', () => {
  for (const yr of [1995, 2005, 2013, 2016, 2026, 2060]) {
    const e = getEraInfo(yr);
    assert.equal(e.inflation, 1.0);
    assert.equal(e.featurePhone, true);
    assert.equal(e.smartphone, true);
    assert.equal(e.onlineShop, true);
    assert.equal(e.mbanking, true);
    assert.equal(e.foodDelivery, true);
    assert.equal(e.ewallet, true);
    assert.equal(e.sdsb, false);
    assert.equal(e.covid, false);
    assert.equal(e.krismon, false);
  }
});

test('Kloter 3: Era-gating & kepemilikan HP mengunci aplikasi sesuai era', () => {
  const sOld = createNewGame({ name: 'Raka', gender: 'L', birthYear: 1988, cityId: 'bandung', strata: 'menengah', mode: 'santai', seed: 11 });
  sOld.char.age = 17; // 2005
  ensureFinanceState(sOld);
  sOld.finance.possessions = sOld.finance.possessions || [];
  sOld.finance.possessions.push({ id: 'gd_hp_jadul', name: 'HP Jadul Monokrom', category: 'gadget', value: 450000, condition: 100 });
  ensurePhoneState(sOld);

  const accOld = getPhoneAccessStatus(sOld);
  assert.equal(accOld.allowed, true);
  assert.equal(accOld.isSmartphone, false);
  const appsOld = getAvailablePhoneApps(sOld);
  const chatajaOld = appsOld.find((a) => a.id === 'chataja');
  assert.equal(chatajaOld.unlocked, true);
  assert.equal(chatajaOld.displayName, 'SMS & Telepon');
  assert.equal(appsOld.some((a) => a.id === 'ngojek' && a.unlocked), false);

  const sMod = makeModernAdult();
  const appsMod = getAvailablePhoneApps(sMod);
  assert.equal(appsMod.find((a) => a.id === 'ngojek')?.unlocked, true);
  assert.equal(appsMod.find((a) => a.id === 'belanjaaja')?.unlocked, true);
  assert.equal(appsMod.find((a) => a.id === 'mbanking')?.unlocked, true);
  assert.equal(appsMod.find((a) => a.id === 'pinjol')?.unlocked, true);
});

test('Kloter 3: Validasi transaksi ketat (anti-minus) untuk E-Wallet, M-Banking, COD, & PayLater', () => {
  const s = makeModernAdult({ cash: 10_000, bankBalance: 250_000, eWallet: 5_000 });
  // E-wallet kurang
  const rEw = payPhoneOrder(s, { itemPrice: 100_000, method: 'ewallet' });
  assert.equal(rEw.ok, false);
  assert.equal(s.phone.eWalletBalance, 5_000);

  // M-banking kurang
  const rMb = payPhoneOrder(s, { itemPrice: 500_000, method: 'mbanking' });
  assert.equal(rMb.ok, false);
  assert.equal(s.finance.bankAccount.balance, 250_000);

  // COD kurang
  const rCod = payPhoneOrder(s, { itemPrice: 50_000, method: 'cod' });
  assert.equal(rCod.ok, false);
  assert.equal(s.finance.cash, 10_000);

  // PayLater gagal jika SLIK >= 4
  s.finance.slikCol = 4;
  const rPlFail = payPhoneOrder(s, { itemPrice: 500_000, method: 'paylater', allowPaylater: true });
  assert.equal(rPlFail.ok, false);

  // PayLater berhasil jika SLIK sehat & era >= 2018 (upgrade ke Flagship karena sudah punya gd_hp_mid)
  s.finance.slikCol = 1;
  const rPlOk = buyOnlineShopItem(s, 'shop_hp_flag', 'paylater', { forceZonk: false });
  assert.equal(rPlOk.ok, true, rPlOk.msg);
  assert.equal(s.finance.loans.some((l) => l.kind === 'paylater'), true);
});

test('Kloter 3: Penjara mengunci akses HP & transaksi sepenuhnya', () => {
  const s = makeModernAdult();
  s.char.inPrison = 2;
  const acc = getPhoneAccessStatus(s);
  assert.equal(acc.allowed, false);
  assert.equal(acc.reason, 'prison');
  assert.equal(getPhoneBadgeCount(s), 0);
  const foodRes = orderFoodDelivery(s, 'food_geprek', 'ewallet');
  assert.equal(foodRes.ok, false);
});

test('Kloter 3: M-Banking terkunci tanpa rekening bank reguler dewasa', () => {
  const s = makeModernAdult({ cash: 5_000_000, bankBalance: 0, eWallet: 200_000 });
  s.finance.bankAccount = { opened: false, type: 'none', bankName: '', balance: 0, openedYear: null, dormantYears: 0 };
  const xfer = transferViaMbanking(s, 'parents', 100_000);
  assert.equal(xfer.ok, false);
  const tu = topUpEwallet(s, 100_000, 'bank');
  assert.equal(tu.ok, false);

  // Buka rekening SimPel pelajar -> tetap ditolak untuk M-Banking dewasa
  s.finance.bankAccount = { opened: true, type: 'simpel', bankName: 'Bank Pelajar', balance: 500_000, openedYear: 2020, dormantYears: 0 };
  assert.equal(transferViaMbanking(s, 'parents', 100_000).ok, false);
});

test('Kloter 3: ChatAja memperbarui lastContactAge NPC & scam Undangan_Nikah.apk menguras saldo', () => {
  const s = makeModernAdult({ cash: 5_000_000, bankBalance: 10_000_000, eWallet: 1_000_000 });
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent);
  parent.lastContactAge = 18;
  s.char.country = 'Japan'; // Simulasi sedang di luar negeri

  const created = generateIncomingMessages(s, currentYear(s));
  const parentMsg = created.find((m) => m.kind === 'npc' && m.npcId === parent.id);
  assert.ok(parentMsg);
  const rep = replyChatMessage(s, parentMsg.id);
  assert.equal(rep.ok, true);
  assert.equal(parent.lastContactAge, s.char.age);

  // Uji blokir vs klik scam Undangan_Nikah.apk
  s.phone.messages.unshift({
    id: 'scam_test_1',
    year: currentYear(s),
    kind: 'scam_apk',
    sender: 'Nomor Tidak Dikenal',
    title: 'Undangan_Nikah.apk',
    text: 'Buka undangan',
    read: false,
    resolved: false
  });
  const bankBefore = s.finance.bankAccount.balance;
  const ewBefore = s.phone.eWalletBalance;
  const stressBefore = s.char.hidden.stres;
  const clickRes = handleApkScam(s, 'scam_test_1', 'click');
  assert.equal(clickRes.ok, true);
  assert.equal(clickRes.safe, false);
  assert.ok(clickRes.drained > 0);
  assert.ok(s.finance.bankAccount.balance < bankBefore);
  assert.ok(s.phone.eWalletBalance < ewBefore);
  assert.ok(s.char.hidden.stres > stressBefore);

  // Blokir aman
  s.phone.messages.unshift({
    id: 'scam_test_2',
    year: currentYear(s),
    kind: 'scam_apk',
    sender: 'Nomor Tidak Dikenal',
    title: 'Undangan_Nikah.apk',
    text: 'Buka undangan',
    read: false,
    resolved: false
  });
  const bankAfterClick = s.finance.bankAccount.balance;
  const blkRes = handleApkScam(s, 'scam_test_2', 'block');
  assert.equal(blkRes.ok, true);
  assert.equal(blkRes.safe, true);
  assert.equal(s.finance.bankAccount.balance, bankAfterClick);
});

test('Kloter 3: Mitra Driver Ngojek & bayar tagihan PBB/BPJS/loan via M-Banking jaga invariant ledger', () => {
  const s = makeModernAdult({ cash: 5_000_000, bankBalance: 10_000_000, eWallet: 200_000 });
  s.char.licenses.sims = { C: { issuedYear: 2020 } };
  s.finance.vehicles.push({ id: 'v_motor_1', name: 'Motor Matic Harian', type: 'motor', value: 16_000_000, condition: 90 });

  const shift = runOjolDriverShift(s);
  assert.equal(shift.ok, true, shift.msg);
  assert.ok(shift.earned > 0);

  // Tambahkan properti bertunggakan PBB, tunggakan BPJS, dan cicilan
  s.finance.properties.push({ id: 'prop_test', name: 'Rumah Uji', value: 250_000_000, pbbArrears: 400_000 });
  s.char.bpjsArrears = 350_000;
  s.char.bpjsStatus = 'menunggak';
  const loan = createInstallmentLoan(s, { kind: 'pinjol_legal', label: 'Cicilan Uji', principal: 2_000_000, rate: 0.15, tenorYears: 2 });

  assert.equal(payBillViaPhone(s, 'pbb', 'prop_test', 'mbanking').ok, true);
  assert.equal(payBillViaPhone(s, 'bpjs', null, 'mbanking').ok, true);
  assert.equal(payBillViaPhone(s, 'loan', loan.id, 'mbanking').ok, true);
  assert.equal(s.finance.properties[0].pbbArrears, 0);
  assert.equal(s.char.bpjsArrears, 0);

  // Cek invariant ledger
  const snap = getFinanceSnapshot(s);
  const yearEntry = s.finance.ledger[String(currentYear(s))];
  assert.equal(yearEntry.openingBalance + yearEntry.totalIn - yearEntry.totalOut, s.finance.cash);
  assert.equal(snap.cash, s.finance.cash);
});

test('Kloter 3: evaluateRestu memberi penalti SLIK Kol 4+, pinjol ilegal, dan SKCK kotor', () => {
  const s = makeModernAdult();
  const parents = s.npcs.filter((n) => n.group === 'parents' && n.alive);
  parents.forEach((p) => { p.openMinded = 75; p.religiosity = 30; p.trait = 'sabar'; });
  const partner = { religion: s.char.religion, caste: s.char.caste, strata: 'menengah' };

  assert.equal(evaluateRestu(s, partner).approved, true);

  s.finance.slikCol = 4;
  s.finance.loans.push({ kind: 'pinjol_ilegal', amount: 5_000_000 });
  s.char.skckClean = false;
  const bad = evaluateRestu(s, partner);
  assert.equal(bad.approved, false);
  assert.match(bad.reason, /SLIK OJK/i);
  assert.match(bad.reason, /pinjol ilegal/i);
  assert.match(bad.reason, /SKCK/i);
});

test('Kloter 3: Beli HP lewat Sentra Elektronik (itemId) langsung mengaktifkan Menu HP', () => {
  const s = createNewGame({ name: 'Dina', gender: 'P', birthYear: 2002, cityId: 'bandung', strata: 'menengah', mode: 'santai', seed: 99 });
  s.char.age = 22; // 2024
  ensureFinanceState(s);
  addIncome(s, 'Gaji', 'Modal beli HP', 25_000_000);

  assert.equal(getPhoneAccessStatus(s).allowed, false);
  const buy = buyShopItem(s, 'toko_elektronik', 'gd_hp_mid', { payMode: 'cash' });
  assert.equal(buy.ok, true, buy.msg);
  const pos = s.finance.possessions.find((x) => x.itemId === 'gd_hp_mid');
  assert.ok(pos, 'HP harus tersimpan dengan itemId gd_hp_mid');
  assert.notEqual(pos.id, 'gd_hp_mid', 'id instance berbeda dari itemId katalog');

  const acc = getPhoneAccessStatus(s);
  assert.equal(acc.allowed, true, acc.msg);
  assert.equal(acc.tier, 'midrange');
  assert.equal(acc.isSmartphone, true);
  assert.ok(getAvailablePhoneApps(s).some((a) => a.id === 'ngojek' && a.unlocked));

  // Upgrade ke flagship lewat toko
  const buyFlag = buyShopItem(s, 'toko_elektronik', 'gd_hp_flag', { payMode: 'cash' });
  assert.equal(buyFlag.ok, true, buyFlag.msg);
  assert.equal(getPhoneAccessStatus(s).tier, 'flagship');
});

test('Regresi: Pesan makanan Ngojek otomatis memakai M-Banking saat tunai & E-Wallet Rp 0', () => {
  const s = makeModernAdult({ cash: 0, bankBalance: 2_000_000, eWallet: 0 });
  s.finance.cash = 0; // Pastikan tunai benar-benar 0
  s.finance.ledger[String(currentYear(s))].openingBalance = 0;
  s.finance.ledger[String(currentYear(s))].totalIn = 0;
  s.finance.ledger[String(currentYear(s))].totalOut = 0;
  s.finance.ledger[String(currentYear(s))].closingBalance = 0;

  assert.equal(pickAffordablePhonePayMethod(s, 50_000), 'mbanking');
  const bankBefore = s.finance.bankAccount.balance;
  const ord = orderFoodDelivery(s, 'food_geprek', 'auto');
  assert.equal(ord.ok, true, ord.msg);
  assert.equal(ord.method, 'mbanking');
  assert.ok(s.finance.bankAccount.balance < bankBefore);
  assert.equal(s.finance.cash, 0);
  assert.ok((s.finance.bankTxLog || []).length >= 1, 'Mutasi bank harus tercatat');
  assert.ok((s.phone.bankTxLog || []).length >= 1, 'Mutasi HP harus sinkron');
});

test('Regresi: Pesan makanan di luar negeri berjalan lewat Food Delivery internasional dengan skala livingCostMult', () => {
  const sId = makeModernAdult({ cash: 5_000_000, bankBalance: 5_000_000, eWallet: 2_000_000 });
  const ordId = orderFoodDelivery(sId, 'food_geprek', 'ewallet');
  assert.equal(ordId.ok, true, ordId.msg);

  const sAbroad = makeModernAdult({ cash: 5_000_000, bankBalance: 5_000_000, eWallet: 2_000_000 });
  sAbroad.char.country = 'Jepang';
  const brand = getFoodDeliveryBrand(sAbroad);
  assert.equal(brand.isAbroad, true);
  assert.equal(brand.name, 'UberEats');

  const ordAbroad = orderFoodDelivery(sAbroad, 'food_geprek', 'ewallet');
  assert.equal(ordAbroad.ok, true, ordAbroad.msg);
  assert.equal(ordAbroad.abroad, true);
  assert.equal(ordAbroad.brand, 'UberEats');
  assert.ok(ordAbroad.totalCost > ordId.totalCost, 'Biaya pesan makan luar negeri harus lebih mahal mengikuti livingCostMult');

  const sSg = makeModernAdult({ cash: 5_000_000, bankBalance: 5_000_000, eWallet: 2_000_000 });
  sSg.char.country = 'Singapura';
  assert.equal(getFoodDeliveryBrand(sSg).name, 'Grab');
  const sUk = makeModernAdult({ cash: 5_000_000, bankBalance: 5_000_000, eWallet: 2_000_000 });
  sUk.char.country = 'Inggris';
  assert.equal(getFoodDeliveryBrand(sUk).name, 'Deliveroo');
});

test('Menu HP Modern: Twt/IG/TikTok native tersinkron ke syncSocialMediaState & endorse berjalan', () => {
  const s = makeModernAdult({ cash: 5_000_000, bankBalance: 5_000_000, eWallet: 500_000 });

  assert.equal(createNativeSocialAccount(s, 'twt').ok, true);
  assert.equal(createNativeSocialAccount(s, 'ig').ok, true);
  assert.equal(createNativeSocialAccount(s, 'tiktok').ok, true);

  const postX = publishNativeSocialPost(s, 'twt', 'keseharian');
  assert.equal(postX.ok, true, postX.msg);
  assert.ok(postX.feedCard.likes > 0);
  assert.ok(postX.feedCard.comments.length >= 1);

  const postIg = publishNativeSocialPost(s, 'ig', 'vlog');
  assert.equal(postIg.ok, true, postIg.msg);

  const postTt = publishNativeSocialPost(s, 'tt', 'vlog');
  assert.equal(postTt.ok, true, postTt.msg);

  const sm = syncSocialMediaState(s);
  assert.equal(sm, s.finance.socialMedia);
  assert.equal(sm, s.char.socialMedia);
  assert.ok(sm.feed.length >= 3);
  assert.ok(sm.accounts.some((a) => a.id === 'x'));
  assert.ok(sm.accounts.some((a) => a.id === 'ig'));
  assert.ok(sm.accounts.some((a) => a.id === 'tt'));

  // Pastikan endorse berjalan saat followers >= 1.000
  const xAcc = sm.accounts.find((a) => a.id === 'x');
  xAcc.followers = 1500;
  sm.followers = Math.max(sm.followers, 1500);
  const cashBefore = s.finance.cash;
  const endRes = claimNativeSocialEndorse(s, 'twt');
  assert.equal(endRes.ok, true, endRes.msg);
  assert.ok(s.finance.cash > cashBefore);
  assert.equal(syncSocialMediaState(s).feed[0].style, 'endorse');
});

test('Menu HP Modern: Cuitan kontroversial Twt (X) mendukung risiko cancel, doxxing, & denda UU ITE', () => {
  const s = makeModernAdult({ cash: 25_000_000, bankBalance: 10_000_000, eWallet: 500_000 });
  assert.equal(createNativeSocialAccount(s, 'x').ok, true);

  // 1) Cancel
  const cancelRes = publishNativeSocialPost(s, 'x', 'kontroversi', { forceOutcome: 'cancel' });
  assert.equal(cancelRes.ok, true);
  assert.equal(cancelRes.outcome, 'cancel');

  // 2) Doxxed + UU ITE (ganti tahun agar kuota 2x/th fresh)
  s.quotas.act.post_x = 0;
  const cashBefore = s.finance.cash;
  const iteRes = publishNativeSocialPost(s, 'x', 'kontroversi', { forceOutcome: 'uu_ite' });
  assert.equal(iteRes.ok, true);
  assert.equal(iteRes.outcome, 'uu_ite');
  assert.ok(iteRes.finePaid > 0);
  assert.ok(s.finance.cash < cashBefore);
  assert.equal(s.char.skckClean, false);
  assert.equal(syncSocialMediaState(s).doxxed, true);
  assert.equal(syncSocialMediaState(s).doxxedUntilYear, currentYear(s) + 2);
});

test('Menu HP Modern: ChatAja sadar konteks tinggal serumah ortu & teman sekelas', () => {
  // Anak serumah dengan orang tua
  const sMinor = createNewGame({ name: 'Rina', gender: 'P', birthYear: 2010, cityId: 'bandung', strata: 'menengah', mode: 'santai', seed: 12 });
  sMinor.char.age = 15;
  sMinor.char.country = 'Indonesia';
  ensureFinanceState(sMinor);
  sMinor.finance.possessions.push({ id: 'gd_hp_mid', name: 'Smartphone Harian', category: 'gadget', value: 3_200_000, condition: 100 });
  sMinor.finance.residence = 'orang_tua';
  const msgsMinor = generateIncomingMessages(sMinor, currentYear(sMinor));
  const parentMsg = msgsMinor.find((m) => m.group === 'parents');
  assert.ok(parentMsg, 'Harus ada pesan dari ortu');
  assert.equal(parentMsg.contextKey, 'parents_living_together_minor');
  assert.doesNotMatch(parentMsg.text, /rantau|kapan sempat main ke rumah|uang cukup kan di sana/i);

  // Dewasa merantau -> parents_away
  const sAway = makeModernAdult();
  sAway.char.country = 'Jepang';
  const msgsAway = generateIncomingMessages(sAway, currentYear(sAway));
  const parentAway = msgsAway.find((m) => m.group === 'parents');
  if (parentAway) assert.equal(parentAway.contextKey, 'parents_away');

  // Teman sekelas tidak dapat pesan lama tidak ngobrol
  const sClass = createNewGame({ name: 'Bagas', gender: 'L', birthYear: 2009, cityId: 'jakarta', strata: 'menengah', mode: 'santai', seed: 5 });
  sClass.char.age = 16;
  sClass.char.country = 'Indonesia';
  ensureFinanceState(sClass);
  sClass.finance.possessions.push({ id: 'gd_hp_mid', name: 'Smartphone Harian', category: 'gadget', value: 3_200_000, condition: 100 });
  const friend = sClass.npcs.find((n) => n.group === 'friends' && n.alive);
  if (friend) {
    friend.lastContactAge = 10; // Lama, tapi ia teman sekelas
    sClass.edu.classmates = [{ id: friend.id, name: friend.name }];
    const fMsgs = generateIncomingMessages(sClass, 2027); // rotate index
    const allMsgs = [...fMsgs, ...generateIncomingMessages(sClass, 2028)];
    const frMsg = allMsgs.find((m) => m.group === 'friends' && m.npcId === friend.id);
    if (frMsg) {
      assert.equal(frMsg.contextKey, 'friends_recent');
      assert.doesNotMatch(frMsg.text, /lama nggak ngobrol/i);
    }
  }
});

test('Menu HP Modern: Wallpaper, skipLockscreen, setActivePhone, notifikasi lockscreen, dan ringkasan Catatan', () => {
  const s = makeModernAdult({ phoneId: 'gd_hp_mid' });
  s.finance.possessions.push({ id: 'pos_flag_2', itemId: 'gd_hp_flag', name: 'iPhone Flagship', category: 'gadget', phoneOs: 'ios', phoneTier: 'flagship', value: 18_000_000, condition: 95 });
  ensurePhoneState(s);

  assert.equal(setPhoneWallpaper(s, 'sunset').ok, true);
  assert.equal(s.phone.wallpaper, 'sunset');
  assert.equal(setPhoneWallpaper(s, 'tidak_ada').ok, false);

  assert.equal(setPhoneSkipLockscreen(s, true).ok, true);
  assert.equal(s.phone.skipLockscreen, true);

  const sw = setActivePhone(s, 'pos_flag_2');
  assert.equal(sw.ok, true, sw.msg);
  assert.equal(s.phone.activePhoneId, 'pos_flag_2');
  assert.equal(s.phone.os, 'ios');

  // Lockscreen notif & Catatan
  s.char.bpjsArrears = 150_000;
  s.phone.messages.unshift({ id: 'm_u1', year: currentYear(s), kind: 'npc', sender: 'Ibu', text: 'Halo', read: false, resolved: false });
  const lockNotifs = getPhoneLockscreenNotifications(s);
  assert.ok(lockNotifs.length >= 2 && lockNotifs.length <= 3);
  assert.equal(lockNotifs[0].modalType, 'phone_chataja');

  const notes = getPhoneNotesSummary(s);
  assert.equal(notes.age, s.char.age);
  assert.ok(notes.bills.some((b) => b.kind === 'bpjs'));
});



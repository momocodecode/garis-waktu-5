import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createNewGame } from '../engine/state.js?v=v45';
import {
  ensurePhoneState,
  isLaptopOrPcPossession,
  getOwnedLaptopInfo,
  ensureLaptopState,
  getLaptopEmails,
  resolveLaptopEmail,
  runLaptopFreelanceProject,
  activateColdWalletSecurity,
  runLaptopDarkwebOp,
  completeLaptopMinefield,
  handleApkScam,
  checkOjolDriverEligibility,
  runOjolDriverShift,
  buyOnlineShopItem
} from '../engine/phone-engine.js?v=v45';
import { getOnlineShopCatalogForYear, ELECTRONICS_COMPUTERS } from '../data/phone-apps-data.js?v=v45';
import { ensureMarketState, getMarketPortfolioSummary } from '../engine/finance-engine.js?v=v45';

function makeAdultState(opts = {}) {
  const s = createNewGame({
    name: 'Raka Pratama',
    gender: 'L',
    birthYear: 2002,
    cityId: 'jakarta',
    strata: 'menengah',
    startStage: 'birth',
    seed: opts.seed || 50505
  });
  s.char.age = opts.age ?? 22;
  s.char.licenses.ktp = true;
  s.char.licenses.simC = true;
  s.char.stats.kecerdasan = opts.intel ?? 78;
  s.char.stats.stres = opts.stress ?? 45;
  s.char.stats.kebahagiaan = 60;
  s.char.hidden.kreativitas = 72;
  s.char.hidden.disiplin = 70;
  s.finance.cash = opts.cash ?? 25000000;
  s.finance.bankAccount = {
    opened: true,
    type: 'reguler',
    bankName: 'Bank Nusantara',
    balance: 15000000,
    dormant: false,
    dormantYears: 0
  };
  s.finance.vehicles.push({
    id: 'veh_motor_1',
    type: 'motor',
    name: 'Motor Matic Harian',
    condition: 90,
    price: 18000000
  });
  s.finance.possessions = s.finance.possessions || [];
  s.finance.possessions.push({
    id: 'pos_hp_1',
    itemId: 'gd_hp_mid',
    name: 'Galaxy A55',
    subCategory: 'smartphone',
    phoneTier: 'mid',
    condition: 95
  });
  const p = ensurePhoneState(s);
  p.owned = true;
  p.tier = 'smartphone';
  p.deviceName = 'Galaxy A55';
  p.internetActive = true;
  p.eWalletBalance = 5000000;
  if (opts.withLaptop !== false) {
    s.finance.possessions.push({
      id: 'pos_lp_1',
      itemId: 'gd_laptop',
      name: 'Laptop Kerja',
      subCategory: 'laptop',
      perfScore: 72,
      condition: 96
    });
  }
  return s;
}

test('Sprint 5: Deteksi kepemilikan Laptop/PC (menolak konsol game) & tersedia di BelanjaAja', () => {
  const s = makeAdultState({ withLaptop: false });
  assert.equal(getOwnedLaptopInfo(s).owned, false);

  // Konsol game tidak boleh membuka Laptop OS
  s.finance.possessions.push({ id: 'pos_ps', itemId: 'gd_konsol', name: 'Konsol Game Rumahan', subCategory: 'pc_gaming' });
  assert.equal(isLaptopOrPcPossession(s.finance.possessions[0]), false);
  assert.equal(getOwnedLaptopInfo(s).owned, false);

  // BelanjaAja catalog memuat Laptop & PC dari ELECTRONICS_COMPUTERS
  const catalog = getOnlineShopCatalogForYear();
  assert.ok(ELECTRONICS_COMPUTERS.length >= 6);
  const shopLaptop = catalog.find((it) => it.possessionId === 'gd_laptop');
  assert.ok(shopLaptop, 'Laptop harus tersedia di katalog BelanjaAja');

  // Membeli laptop lewat BelanjaAja langsung membuka kepemilikan Laptop OS
  const buyRes = buyOnlineShopItem(s, shopLaptop.id, 'cod');
  assert.equal(buyRes.ok, true);
  // Jika bukan zonk, possession laptop tercatat
  if (!buyRes.zonk) {
    assert.equal(getOwnedLaptopInfo(s).owned, true);
  }
});

test('Sprint 5: Laptop OS — Email Kerja & Bisnis + Freelance & Coding berbasis skill', () => {
  const s = makeAdultState({ cash: 2000000, intel: 80 });
  s.career.jobId = 'staff_it';
  s.career.company = 'PT Nusantara Digital';
  s.career.performance = 70;

  const emails = getLaptopEmails(s);
  assert.ok(emails.length >= 2, 'Harus ada email HRD dan proyek kilat');
  const hrdMail = emails.find((m) => m.rewardType === 'work_perf');
  assert.ok(hrdMail);
  const resMail = resolveLaptopEmail(s, hrdMail.id, 'accept');
  assert.equal(resMail.ok, true);
  assert.equal(s.career.performance, 74);

  const projMail = emails.find((m) => m.rewardType === 'quick_gig');
  const cashBeforeMail = s.finance.cash;
  const resProjMail = resolveLaptopEmail(s, projMail.id, 'accept');
  assert.equal(resProjMail.ok, true);
  assert.ok(s.finance.cash > cashBeforeMail);

  // Freelance & Coding tanpa butuh kerja kantoran
  s.career.jobId = null;
  const cashBeforeFree = s.finance.cash;
  const flRes = runLaptopFreelanceProject(s, 'lp_fullstack_remote');
  assert.equal(flRes.ok, true);
  assert.ok(flRes.payout > 0);
  assert.ok(s.finance.cash > cashBeforeFree);
  assert.equal(ensureLaptopState(s).freelanceCountTotal, 1);

  // Validasi batas kecerdasan
  const lowIntelState = makeAdultState({ intel: 40 });
  const failIntel = runLaptopFreelanceProject(lowIntelState, 'lp_fullstack_remote');
  assert.equal(failIntel.ok, false);
});

test('Sprint 5: Laptop OS — Dompet Dingin melindungi rekening & e-wallet dari scam .apk', () => {
  const s = makeAdultState({ cash: 5000000 });
  const bankBefore = s.finance.bankAccount.balance;
  const ewBefore = s.phone.eWalletBalance;

  const actRes = activateColdWalletSecurity(s);
  assert.equal(actRes.ok, true);
  assert.equal(s.laptop.coldWalletActive, true);
  assert.equal(s.laptop.securityScore, 100);

  // Masukkan pesan scam .apk lalu sengaja klik -> harus 100% diblokir Dompet Dingin!
  s.phone.messages.unshift({
    id: 'msg_scam_test',
    year: 2024,
    kind: 'scam_apk',
    sender: '+62 812-0000',
    title: 'Undangan_Nikah.apk',
    text: 'Klik file apk',
    read: false,
    resolved: false
  });
  const scamRes = handleApkScam(s, 'msg_scam_test', 'click');
  assert.equal(scamRes.ok, true);
  assert.equal(scamRes.safe, true);
  assert.equal(scamRes.blockedByColdWallet, true);
  assert.equal(scamRes.drained, 0);
  assert.equal(s.finance.bankAccount.balance, bankBefore);
  assert.equal(s.phone.eWalletBalance, ewBefore);
});

test('Sprint 5: Laptop OS — Terminal Pasar, Retas / Info Gelap, & Minefield Mini', () => {
  const s = makeAdultState({ cash: 3000000, stress: 55, intel: 60 });
  ensureMarketState(s);
  const mkt = getMarketPortfolioSummary(s);
  assert.ok(Array.isArray(mkt.stocks) && mkt.stocks.length >= 6);
  assert.ok(Array.isArray(mkt.crypto) && mkt.crypto.length >= 5);

  // Minefield win lowers stress & raises intelligence
  const mfRes = completeLaptopMinefield(s, { won: true, cellsCleared: 31 });
  assert.equal(mfRes.ok, true);
  assert.ok(s.char.stats.stres < 55);
  assert.ok(s.char.stats.kecerdasan > 60);
  assert.equal(s.laptop.minefieldWins, 1);

  // Retas / Info Gelap (baik lolos maupun tertangkap harus valid secara aturan)
  const dwRes = runLaptopDarkwebOp(s, 'dw_insider_leak');
  assert.equal(dwRes.ok, true);
  if (dwRes.caught) {
    assert.ok(s.char.inPrison > 0);
    assert.equal(s.char.skckClean, false);
  } else {
    assert.ok(dwRes.loot > 0);
  }
});

test('Sprint 5: Minigame Arcade Ngojek 3-Jalur vs Selesaikan Instan (Skip Minigame)', () => {
  const sSkip = makeAdultState({ cash: 1000000, seed: 777 });
  const elig = checkOjolDriverEligibility(sSkip);
  assert.equal(elig.ok, true);

  const skipRes = runOjolDriverShift(sSkip, { mode: 'skip' });
  assert.equal(skipRes.ok, true);
  assert.ok(skipRes.earned > 0);
  assert.equal(sSkip.phone.ojolTripsTotal >= 1, true);

  const sLow = makeAdultState({ cash: 1000000, seed: 777 });
  const lowRes = runOjolDriverShift(sLow, {
    mode: 'arcade',
    score: 40,
    ordersDelivered: 1,
    starsCollected: 0,
    hitsTaken: 4
  });
  assert.equal(lowRes.ok, true);

  const sHigh = makeAdultState({ cash: 1000000, seed: 777 });
  const ratingBefore = sHigh.phone.ojolRating || 4.75;
  const highRes = runOjolDriverShift(sHigh, {
    mode: 'arcade',
    score: 145,
    ordersDelivered: 7,
    starsCollected: 4,
    hitsTaken: 0
  });
  assert.equal(highRes.ok, true);
  assert.ok(highRes.earned > lowRes.earned, 'Skor tinggi arcade Ngojek harus menghasilkan pendapatan lebih besar');
  assert.ok(sHigh.phone.ojolRating > ratingBefore, 'Skor tinggi tanpa tabrakan harus menaikkan rating driver');
  assert.ok(sLow.phone.ojolRating < ratingBefore, 'Banyak tabrakan di arcade Ngojek harus menurunkan rating driver');
});

test('Sprint 5: Verifikasi sumber UI, cleanup RAF, PWA precache & konsistensi ?v=v45', () => {
  const ojolSrc = fs.readFileSync('ui/ojol-runner-game.js', 'utf8');
  const laptopSrc = fs.readFileSync('ui/laptop-modal.js', 'utf8');
  const modalsSrc = fs.readFileSync('ui/modals.js', 'utf8');
  const phoneSrc = fs.readFileSync('ui/phone-modals.js', 'utf8');
  const appSrc = fs.readFileSync('ui/app.js', 'utf8');
  const assetsTabSrc = fs.readFileSync('ui/screens/assets-tab.js', 'utf8');
  const tabsSrc = fs.readFileSync('ui/screens/tabs.js', 'utf8');
  const swSrc = fs.readFileSync('sw.js', 'utf8');

  // Ngojek 3-Jalur wajib punya Avatar v2, RAF cleanup, tombol sentuh, & tombol Selesaikan Instan
  assert.match(ojolSrc, /export function stopOjolRunnerLoop/);
  assert.match(ojolSrc, /cancelAnimationFrame/);
  assert.match(ojolSrc, /renderAvatarToCanvas/);
  assert.match(ojolSrc, /Selesaikan Instan \(Skip Minigame\)/);
  assert.match(ojolSrc, /Ngebut \(Boost\)/);

  // Laptop OS Mini wajib punya 6 ikon & timer cleanup
  assert.match(laptopSrc, /export function stopLaptopLoops/);
  assert.match(laptopSrc, /Email Kerja & Bisnis/);
  assert.match(laptopSrc, /Terminal Saham & Kripto/);
  assert.match(laptopSrc, /Freelance & Coding/);
  assert.match(laptopSrc, /Dompet Dingin/);
  assert.match(laptopSrc, /Retas \/ Info Gelap/);
  assert.match(laptopSrc, /Minefield Mini/);

  // stopAllModalLoops wajib menghentikan keduanya
  assert.match(modalsSrc, /stopOjolRunnerLoop\(\)/);
  assert.match(modalsSrc, /stopLaptopLoops\(\)/);

  // Shortcut Buka Laptop hadir di header, HP, tab Aset, dan tab Aktivitas
  assert.match(appSrc, /id="btn-laptop"/);
  assert.match(phoneSrc, /id="phone-open-laptop"/);
  assert.match(phoneSrc, /id="phone-ojol-arcade"/);
  assert.match(phoneSrc, /Selesaikan Instan \(Skip Minigame\)/);
  assert.match(assetsTabSrc, /data-open-modal="laptop_desktop"/);
  assert.match(tabsSrc, /id="btn-act-open-laptop"/);

  // PWA sw.js memuat kedua file baru
  assert.match(swSrc, /\.\/ui\/laptop-modal\.js/);
  assert.match(swSrc, /\.\/ui\/ojol-runner-game\.js/);

  // Semua relative import di file baru harus mempertahankan ?v=v45
  for (const [name, src] of [['ui/ojol-runner-game.js', ojolSrc], ['ui/laptop-modal.js', laptopSrc]]) {
    const imports = [...src.matchAll(/from\s+['"](\.[^'"]+)['"]/g)].map((m) => m[1]);
    assert.ok(imports.length > 0, `${name} harus memiliki relative imports`);
    for (const imp of imports) {
      assert.ok(imp.endsWith('?v=v45'), `${name}: import "${imp}" wajib memakai ?v=v45`);
    }
  }
});

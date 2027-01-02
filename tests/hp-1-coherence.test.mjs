import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame } from '../engine/state.js?v=v45';
import { openBankAccount, ensureMarketState } from '../engine/finance-engine.js?v=v45';
import {
  ensurePhoneState,
  ensureLaptopState,
  runLaptopFreelanceProject,
  runLaptopDarkwebOp,
  activateColdWalletSecurity,
  activateLaptopInternet,
  handleApkScam,
  generateIncomingMessages,
  prunePhoneSaveBloat,
  publishNativeSocialPost,
  createNativeSocialAccount,
  transferViaMbanking
} from '../engine/phone-engine.js?v=v45';
import { processAnnualMarketTurn } from '../engine/career-assets-engine.js?v=v45';
import { takeLoanProduct } from '../engine/credit-pinjol-engine.js?v=v45';
import { syncSocialMediaState } from '../engine/wni-adult-engine.js?v=v45';

function makePhoneLaptopState(opts = {}) {
  const s = createNewGame({
    name: 'Dimas Digital',
    gender: 'L',
    birthYear: 2000,
    cityId: 'jakarta',
    strata: 'menengah',
    startStage: 'birth',
    seed: opts.seed || 45401
  });
  s.char.age = opts.age ?? 25;
  s.char.country = opts.country || 'Indonesia';
  s.char.licenses.ktp = true;
  s.char.stats.kecerdasan = 85;
  s.char.hidden.kreativitas = 80;
  s.char.hidden.disiplin = 75;
  s.finance.cash = opts.cash ?? 10_000_000;
  s.finance.debt = 0;
  s.finance.possessions = [
    {
      id: 'pos_hp_1',
      itemId: 'hp_iphone_pro',
      name: 'iPhone Pro',
      category: 'gadget',
      subCategory: 'smartphone',
      phoneTier: 'flagship',
      phoneOs: 'ios',
      cameraScore: 95,
      perfScore: 95,
      condition: 100
    },
    {
      id: 'pos_lp_1',
      itemId: 'gd_laptop',
      name: 'Laptop Kerja Pro',
      category: 'gadget',
      subCategory: 'laptop',
      perfScore: 80,
      condition: 100
    }
  ];
  const p = ensurePhoneState(s);
  p.owned = true;
  p.tier = 'flagship';
  p.internetActive = opts.internetActive ?? false;
  p.eWalletBalance = opts.eWallet ?? 3_000_000;
  return s;
}

test('HP-1.1: runLaptopFreelanceProject & runLaptopDarkwebOp ditolak bila internetActive === false, dan activateLaptopInternet menyalakannya 1-klik', () => {
  const s = makePhoneLaptopState({ internetActive: false, cash: 2_000_000, eWallet: 0, seed: 45401 });

  const flOff = runLaptopFreelanceProject(s, 'lp_fullstack_remote');
  assert.equal(flOff.ok, false);
  assert.equal(flOff.needInternet, true);
  assert.equal(s.quotas?.phone?.laptopFreelance || 0, 0, 'Gagal offline tidak boleh memotong kuota freelance');

  const dwOff = runLaptopDarkwebOp(s, 'dw_insider_leak');
  assert.equal(dwOff.ok, false);
  assert.equal(dwOff.needInternet, true);
  assert.equal(s.quotas?.phone?.laptopDarkOp || 0, 0, 'Gagal offline tidak boleh memotong kuota darkweb');

  // Aktifkan paket internet via helper 1-klik Laptop -> kini bisa lanjut!
  const netRes = activateLaptopInternet(s);
  assert.equal(netRes.ok, true, netRes.msg);
  assert.equal(s.phone.internetActive, true);

  const flOn = runLaptopFreelanceProject(s, 'lp_fullstack_remote', { forceSuccess: true });
  assert.equal(flOn.ok, true, flOn.msg);
  assert.ok(flOn.payout > 0);
});

test('HP-1.2: activateColdWalletSecurity menarik dari rekening bank saat cash === 0 & melindungi kripto (100%) + scam APK', () => {
  // 1) Aktivasi saat cash === 0 && bank cukup
  const s = makePhoneLaptopState({ cash: 5_000_000, internetActive: true, seed: 45402 });
  openBankAccount(s, { initialDeposit: 4_000_000 });
  s.finance.cash = 0;
  s.finance.debt = 0;
  const bankBefore = s.finance.bankAccount.balance;

  const act = activateColdWalletSecurity(s);
  assert.equal(act.ok, true, act.msg);
  assert.equal(s.finance.cash, 0, 'Kas tetap 0 karena dibayar dari rekening bank');
  assert.ok(s.finance.bankAccount.balance < bankBefore, 'Saldo bank harus terpotong untuk biaya Cold Wallet');
  assert.equal(s.finance.debt, 0, 'Tidak boleh ada utang dari aktivasi Cold Wallet');
  assert.equal(s.laptop.coldWalletActive, true);
  assert.equal(s.phone.laptop.coldWalletActive, true);

  // 2) Proteksi 100% dari peretasan bursa kripto di processAnnualMarketTurn
  const mProtected = ensureMarketState(s);
  const btc = Object.values(mProtected.crypto)[0];
  assert.ok(btc, 'Harus ada minimal 1 aset kripto di pasar');
  btc.ownedUnits = 2;
  btc.price = 500_000_000;
  const unitsBeforeProtected = btc.ownedUnits;
  const resProtected = processAnnualMarketTurn(s, 2025, 'normal', { forceCryptoHack: true });
  assert.equal(resProtected.cryptoHack.triggered, true);
  assert.equal(resProtected.cryptoHack.protected, true);
  assert.equal(resProtected.cryptoHack.lostValue, 0);
  assert.equal(btc.ownedUnits, unitsBeforeProtected, 'Unit kripto harus 100% utuh bila Cold Wallet aktif');
  assert.match(
    JSON.stringify(s.journal),
    /Bursa kripto sempat diretas.*Dompet Dingin Laptop OS/i,
    'Log positif perlindungan Dompet Dingin harus tercatat'
  );

  // 3) Tanpa Cold Wallet -> peretasan bursa memangkas 15-25% unit kripto
  const sVuln = makePhoneLaptopState({ cash: 5_000_000, internetActive: true, seed: 45403 });
  ensureLaptopState(sVuln).coldWalletActive = false;
  const mVuln = ensureMarketState(sVuln);
  const btcVuln = Object.values(mVuln.crypto)[0];
  btcVuln.ownedUnits = 2;
  btcVuln.price = 500_000_000;
  const resVuln = processAnnualMarketTurn(sVuln, 2025, 'normal', { forceCryptoHack: true });
  assert.equal(resVuln.cryptoHack.triggered, true);
  assert.equal(resVuln.cryptoHack.protected, false);
  assert.ok(resVuln.cryptoHack.pctCut >= 0.15 && resVuln.cryptoHack.pctCut <= 0.25, 'Pemangkasan harus 15%-25%');
  assert.ok(btcVuln.ownedUnits < 2 && btcVuln.ownedUnits >= 1.49, 'Unit kripto harus terpangkas 15-25%');
  assert.ok(resVuln.cryptoHack.lostValue > 0);

  // 4) Scam APK saat state.phone.laptop.coldWalletActive === true (bahkan jika state.laptop belum di-init)
  const sScam = makePhoneLaptopState({ cash: 2_000_000, eWallet: 2_000_000, internetActive: true, seed: 45404 });
  openBankAccount(sScam, { initialDeposit: 5_000_000 });
  sScam.phone.laptop = { coldWalletActive: true };
  sScam.phone.messages.unshift({
    id: 'scam_cw_1',
    year: 2025,
    kind: 'scam_apk',
    sender: '+62 811-000',
    title: 'Undangan_Nikah.apk',
    text: 'Klik tautan',
    read: false,
    resolved: false
  });
  const bankBeforeScam = sScam.finance.bankAccount.balance;
  const ewBeforeScam = sScam.phone.eWalletBalance;
  const scamRes = handleApkScam(sScam, 'scam_cw_1', 'click');
  assert.equal(scamRes.ok, true);
  assert.equal(scamRes.blockedByColdWallet, true);
  assert.equal(scamRes.drained, 0);
  assert.equal(sScam.finance.bankAccount.balance, bankBeforeScam);
  assert.equal(sScam.phone.eWalletBalance, ewBeforeScam);
});

test('HP-1.3: txLog dibatasi <= 80 entri dan posts medsos dibatasi <= 40 entri untuk mencegah save bloat', () => {
  const s = makePhoneLaptopState({ cash: 500_000_000, internetActive: true, seed: 45405 });
  openBankAccount(s, { initialDeposit: 200_000_000 });
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent);

  // Simulasikan 110 transaksi telepon
  for (let i = 0; i < 110; i++) {
    s.quotas.phone.mbankingTransfer = 0;
    transferViaMbanking(s, 'parents', 100_000);
  }
  assert.ok(s.phone.txLog.length <= 80, `txLog harus <= 80, dapat ${s.phone.txLog.length}`);
  assert.equal(s.phone.txLog.length, 80, 'txLog harus menyimpan tepat 80 entri terbaru saat melampaui batas');
  assert.ok(s.phone.bankTxLog.length <= 80, `bankTxLog harus <= 80, dapat ${s.phone.bankTxLog.length}`);

  // Simulasikan 55 postingan pada akun medsos x, ig, tiktok
  createNativeSocialAccount(s, 'x');
  createNativeSocialAccount(s, 'ig');
  createNativeSocialAccount(s, 'tt');
  for (let i = 0; i < 55; i++) {
    const curSm = syncSocialMediaState(s);
    curSm.postsThisYear = 0;
    s.quotas.act = {};
    publishNativeSocialPost(s, 'x', 'keseharian');
  }
  const smAfter = syncSocialMediaState(s);
  const accX = smAfter.accounts.find((a) => a.id === 'x');
  assert.ok(Array.isArray(accX.posts));
  assert.ok(accX.posts.length <= 40, `posts akun X harus <= 40, dapat ${accX.posts.length}`);
  assert.equal(accX.posts.length, 40, 'posts akun X harus tertahan tepat di 40 entri terbaru');
  assert.ok(smAfter.feed.length <= 40, `feed medsos harus <= 40, dapat ${smAfter.feed.length}`);

  // prunePhoneSaveBloat juga memangkas array legacy posts di phone.social.{x,ig,tiktok} & txLog
  s.phone.txLog = Array.from({ length: 120 }, (_, idx) => ({ id: idx }));
  s.phone.social = {
    x: { posts: Array.from({ length: 60 }, (_, idx) => ({ id: idx })) },
    ig: { posts: Array.from({ length: 50 }, (_, idx) => ({ id: idx })) },
    tiktok: { posts: Array.from({ length: 45 }, (_, idx) => ({ id: idx })) }
  };
  prunePhoneSaveBloat(s);
  assert.equal(s.phone.txLog.length, 80);
  assert.equal(s.phone.social.x.posts.length, 40);
  assert.equal(s.phone.social.ig.posts.length, 40);
  assert.equal(s.phone.social.tiktok.posts.length, 40);
});

test('HP-1.4: NPC dengan blocked: true tidak mengirim pesan, scam abroad jadi phishing internasional, dan Pinjol diblokir saat abroad', () => {
  const s = makePhoneLaptopState({ country: 'Jepang', internetActive: true, seed: 45406 });
  s.char.abroadCity = 'Tokyo';

  // Blokir seluruh NPC agar dapat diuji tak ada 1 pun yang mengirim pesan
  for (const npc of s.npcs) {
    npc.blocked = true;
  }
  s.npcs.push({
    id: 'ex_blocked_1',
    name: 'Mantan Diblokir',
    group: 'exes',
    role: 'Mantan Pacar',
    alive: true,
    blocked: true
  });
  const friendBlocked = {
    id: 'friend_blocked_1',
    name: 'Teman Diblokir',
    group: 'friends',
    role: 'Teman',
    alive: true,
    blocked: true
  };
  s.npcs.push(friendBlocked);

  const created = generateIncomingMessages(s, 2025);
  const npcMsgs = created.filter((m) => m.kind === 'npc');
  assert.equal(npcMsgs.length, 0, 'NPC dengan blocked: true tidak boleh mengirim pesan masuk');

  // Uji phishing internasional saat abroad (ulangi beberapa tahun sampai scam muncul)
  let foundScam = null;
  for (let yr = 2025; yr < 2060 && !foundScam; yr++) {
    s.phone.messages = [];
    const batch = generateIncomingMessages(s, yr);
    foundScam = batch.find((m) => m.kind === 'scam_apk') || null;
  }
  assert.ok(foundScam, 'Pesan phishing abroad harus dapat muncul');
  assert.equal(foundScam.isInternationalPhishing, true);
  assert.match(foundScam.title, /Customs|Parcel|Verify/i, 'Judul scam di luar negeri harus phishing internasional, bukan Undangan_Nikah.apk');

  // Pengajuan pinjol baru dari luar negeri wajib ditolak oleh engine
  const pinjolLegalAbroad = takeLoanProduct(s, 'pinjol_legal');
  assert.equal(pinjolLegalAbroad.ok, false, 'Pinjol legal tidak boleh diajukan dari luar negeri');
  const pinjolIlegalAbroad = takeLoanProduct(s, 'pinjol_ilegal');
  assert.equal(pinjolIlegalAbroad.ok, false, 'Pinjol ilegal tidak boleh diajukan dari luar negeri');
});

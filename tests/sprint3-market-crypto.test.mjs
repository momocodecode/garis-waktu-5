import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewGame } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';
import {
  ensureMarketState, getMarketPortfolioSummary, getFinanceSnapshot, openBankAccount
} from '../engine/finance-engine.js?v=v45';
import {
  buyStock, sellStock, buyCrypto, sellCrypto, processAnnualMarketTurn,
  investMoney, tradeGold
} from '../engine/career-assets-engine.js?v=v45';
import { getMarketNewsForPhone, getPhoneNotesSummary } from '../engine/phone-engine.js?v=v45';
import {
  IDX_STOCKS_CATALOG, CRYPTO_COINS_CATALOG, MARKET_NEWS_TEMPLATES
} from '../data/finance-data.js?v=v45';

function makeAdultInvestorState(seed = 202703) {
  const s = createNewGame({
    name: 'Raka Investor',
    gender: 'L',
    birthYear: 2000,
    cityId: 'jakarta',
    strata: 'menengah',
    religion: 'Islam',
    seed
  });
  s.char.age = 24;
  s.char.licenses.ktp = true;
  s.finance.cash = 120_000_000;
  openBankAccount(s, { bankName: 'Bank Central Nusantara', type: 'reguler', initialDeposit: 20_000_000 });
  s.finance.cash = 100_000_000;
  return s;
}

test('Sprint 3: Katalog Mini-Bursa IDX (7 emiten) & Kripto KoinLoka (5 koin) lengkap', () => {
  assert.ok(IDX_STOCKS_CATALOG.length >= 6 && IDX_STOCKS_CATALOG.length <= 8);
  const stockCodes = IDX_STOCKS_CATALOG.map((x) => x.code);
  for (const code of ['BCNA', 'TLKN', 'IMPG', 'TNNK', 'EBRA', 'GBTC', 'NUSAI']) {
    assert.ok(stockCodes.includes(code), `Emiten ${code} harus tersedia`);
  }

  assert.ok(CRYPTO_COINS_CATALOG.length >= 5);
  const coinCodes = CRYPTO_COINS_CATALOG.map((x) => x.code);
  for (const code of ['BTK', 'ETX', 'SOLN', 'DGC', 'RUGP']) {
    assert.ok(coinCodes.includes(code), `Koin ${code} harus tersedia`);
  }
  assert.ok(MARKET_NEWS_TEMPLATES.length >= 8);

  const s = makeAdultInvestorState();
  const m = ensureMarketState(s);
  for (const code of stockCodes) {
    const st = m.stocks[code];
    assert.ok(Number.isFinite(st.price) && st.price > 0);
    assert.ok(Array.isArray(st.history) && st.history.length >= 2);
    assert.equal(typeof st.dividendYield, 'number');
    assert.equal(typeof st.riskLevel, 'string');
    assert.equal(typeof st.sector, 'string');
    assert.equal(st.ownedShares, 0);
    assert.equal(st.avgBuyPrice, 0);
  }
});

test('Sprint 3: Beli & jual sebagian saham (25%, 50%, 100% & nominal) memperbarui shares, avgBuyPrice, dan kas', () => {
  const s = makeAdultInvestorState(31001);
  const m = ensureMarketState(s);
  const bcna = m.stocks.BCNA;
  bcna.price = 10_000;

  const b1 = buyStock(s, 'BCNA', 10_000_000);
  assert.equal(b1.ok, true);
  assert.equal(bcna.ownedShares, 1000);
  assert.equal(bcna.avgBuyPrice, 10_000);

  // Beli lagi di harga lebih tinggi -> avgBuyPrice rata-rata tertimbang
  bcna.price = 12_000;
  const b2 = buyStock(s, 'BCNA', 12_000_000);
  assert.equal(b2.ok, true);
  assert.equal(bcna.ownedShares, 2000);
  assert.equal(bcna.avgBuyPrice, 11_000);

  // Jual 25% -> sisa 1500 lembar
  const s25 = sellStock(s, 'BCNA', { fraction: 0.25 });
  assert.equal(s25.ok, true);
  assert.equal(s25.proceeds, 6_000_000);
  assert.equal(bcna.ownedShares, 1500);

  // Jual 50% dari sisa 1500 -> 750 lembar @12.000 = Rp 9.000.000, sisa 750 lembar
  const s50 = sellStock(s, 'BCNA', { fraction: 0.5 });
  assert.equal(s50.ok, true);
  assert.equal(s50.proceeds, 9_000_000);
  assert.equal(bcna.ownedShares, 750);

  // Jual berdasarkan nominal Rp 3.000.000 (250 lembar @12.000) -> sisa 500 lembar
  const sNom = sellStock(s, 'BCNA', { amount: 3_000_000 });
  assert.equal(sNom.ok, true);
  assert.equal(bcna.ownedShares, 500);

  // Jual 100% -> habis bersih
  const sAll = sellStock(s, 'BCNA', { fraction: 1 });
  assert.equal(sAll.ok, true);
  assert.equal(bcna.ownedShares, 0);
  assert.equal(bcna.avgBuyPrice, 0);
  assert.equal(s.finance.investments.saham, 0);
});

test('Sprint 3: Transaksi kripto KoinLoka & indikator sentimen + Top Mover / Anjlok Terdalam', () => {
  const s = makeAdultInvestorState(31002);
  const m = ensureMarketState(s);
  const btk = m.crypto.BTK;
  btk.price = 100_000_000;

  const buyRes = buyCrypto(s, 'BTK', 10_000_000);
  assert.equal(buyRes.ok, true);
  assert.ok(btk.ownedUnits > 0.099 && btk.ownedUnits < 0.101);
  assert.equal(s.finance.investments.kripto, 10_000_000);

  const sellHalf = sellCrypto(s, 'BTK', { fraction: 0.5 });
  assert.equal(sellHalf.ok, true);
  assert.ok(btk.ownedUnits > 0.049 && btk.ownedUnits < 0.051);

  const sellRest = sellCrypto(s, 'BTK', { fraction: 1 });
  assert.equal(sellRest.ok, true);
  assert.equal(btk.ownedUnits, 0);
  assert.equal(s.finance.investments.kripto, 0);

  const sum = getMarketPortfolioSummary(s);
  assert.ok(['bull', 'bear', 'normal'].includes(sum.cryptoSentiment));
  assert.ok(sum.topMover && typeof sum.topMover.code === 'string');
  assert.ok(sum.worstDrop && typeof sum.worstDrop.code === 'string');
});

test('Sprint 3: Pergerakan harga tahunan, dividen otomatis ke ledger, batas history <= 40, dan sinyal berita HP', () => {
  const s = makeAdultInvestorState(31003);
  const m = ensureMarketState(s);
  m.stocks.BCNA.price = 10_000;
  m.stocks.TLKN.price = 4_000;

  buyStock(s, 'BCNA', 20_000_000);
  buyStock(s, 'TLKN', 20_000_000);

  const resBoom = processAnnualMarketTurn(s, 2024, 'boom');
  assert.ok(resBoom.totalDividends > 0, 'Pemegang saham dividen harus menerima dividen tahunan');
  assert.ok(Array.isArray(resBoom.marketNews) && resBoom.marketNews.length >= 1 && resBoom.marketNews.length <= 2);

  const ledger2024 = s.finance.ledger['2024'];
  assert.ok(ledger2024, 'Ledger tahun 2024 harus ada');
  const hasDivEntry = (ledger2024.entries || []).some((e) => e.type === 'in' && /Dividen saham IDX/i.test(e.desc));
  assert.ok(hasDivEntry, 'Dividen saham harus tercatat di ledger via addIncome');

  // Simulasikan 45 tahun -> panjang history tiap emiten & koin maksimal 40 titik
  for (let i = 0; i < 45; i++) {
    const cond = i % 3 === 0 ? 'recession' : i % 3 === 1 ? 'boom' : 'normal';
    processAnnualMarketTurn(s, 2025 + i, cond);
  }
  for (const st of Object.values(m.stocks)) {
    assert.ok(st.history.length <= 40, `History saham ${st.code} tidak boleh melebihi 40 titik`);
    assert.ok(Number.isFinite(st.price) && st.price > 0);
  }
  for (const cn of Object.values(m.crypto)) {
    assert.ok(cn.history.length <= 40, `History kripto ${cn.code} tidak boleh melebihi 40 titik`);
    assert.ok(Number.isFinite(cn.price) && cn.price > 0);
  }

  // Sinyal berita tersedia di HP (Twt / Catatan / M-Banking)
  const phoneNews = getMarketNewsForPhone(s);
  assert.ok(Array.isArray(phoneNews.news) && phoneNews.news.length >= 1);
  const notes = getPhoneNotesSummary(s);
  assert.ok(Array.isArray(notes.marketNews) && notes.marketNews.length >= 1);
});

test('Sprint 3: Kompatibilitas save lama (migrateState) & instrumen aman (Deposito, Reksadana, SBN, Emas)', () => {
  const s = makeAdultInvestorState(31004);
  // Simulasikan save lama dengan saldo investments.saham tanpa finance.market
  delete s.finance.market;
  s.finance.investments.saham = 25_000_000;
  s.finance.investments.deposito = 10_000_000;
  s.finance.investments.reksadana = 5_000_000;
  s.finance.investments.sbn = 8_000_000;

  migrateState(s);
  assert.ok(s.finance.market?.legacySahamMigrated === true);
  assert.ok(s.finance.market.stocks.BCNA.ownedShares > 0, 'Saldo saham lama harus dimigrasikan ke lembar BCNA');

  const snap = getFinanceSnapshot(s);
  // Pastikan tidak double-count: nilai saham ~ 25jt, total investasi = deposito + reksadana + sbn + saham + kripto
  assert.ok(Math.abs(snap.investments.saham - 25_000_000) < 50_000);
  assert.equal(snap.investments.deposito, 10_000_000);
  assert.equal(snap.investments.reksadana, 5_000_000);
  assert.equal(snap.investments.sbn, 8_000_000);
  assert.ok(Number.isFinite(snap.netWorth));

  // Instrumen aman tetap bekerja normal
  const depRes = investMoney(s, 'deposito', 2_000_000);
  assert.equal(depRes.ok, true);
  const sbnRes = investMoney(s, 'sbn', 2_000_000);
  assert.equal(sbnRes.ok, true);
  const goldRes = tradeGold(s, 1);
  assert.equal(goldRes.ok, true);
});

test('Sprint 3: Anti-NaN guard pada input tidak valid & pemulihan state rusak', () => {
  const s = makeAdultInvestorState(31005);
  assert.equal(buyStock(s, 'BCNA', NaN).ok, false);
  assert.equal(buyStock(s, 'BCNA', -50000).ok, false);
  assert.equal(buyStock(s, 'BCNA', 0).ok, false);
  assert.equal(buyStock(s, 'UNKNOWN', 500000).ok, false);
  assert.equal(buyCrypto(s, 'BTK', NaN).ok, false);
  assert.equal(buyCrypto(s, 'BTK', -100).ok, false);
  assert.equal(sellStock(s, 'BCNA', { fraction: NaN }).ok, false);
  assert.equal(sellCrypto(s, 'BTK', { amount: NaN }).ok, false);

  // Rusak manual angka pada market state -> ensureMarketState & getFinanceSnapshot harus pulih tanpa NaN
  const m = ensureMarketState(s);
  m.stocks.BCNA.price = NaN;
  m.stocks.BCNA.ownedShares = NaN;
  m.stocks.BCNA.history = [NaN, -50, 9000];
  m.crypto.BTK.price = Infinity;
  m.crypto.BTK.ownedUnits = NaN;
  s.finance.investments.kripto = NaN;

  ensureMarketState(s);
  assert.ok(Number.isFinite(m.stocks.BCNA.price) && m.stocks.BCNA.price > 0);
  assert.equal(m.stocks.BCNA.ownedShares, 0);
  assert.ok(Number.isFinite(m.crypto.BTK.price) && m.crypto.BTK.price > 0);
  assert.equal(m.crypto.BTK.ownedUnits, 0);

  const snap = getFinanceSnapshot(s);
  assert.ok(Number.isFinite(snap.investmentsTotal));
  assert.ok(Number.isFinite(snap.netWorth));
  assert.ok(Number.isFinite(snap.investments.saham));
  assert.ok(Number.isFinite(snap.investments.kripto));
});

test('Sprint 3: advanceTurn menggerakkan bursa saham & kripto secara penuh tanpa error', () => {
  const s = makeAdultInvestorState(31006);
  buyStock(s, 'BCNA', 15_000_000);
  buyCrypto(s, 'BTK', 5_000_000);
  const prevLen = s.finance.market.stocks.BCNA.history.length;
  advanceTurn(s);
  assert.equal(s.finance.market.stocks.BCNA.history.length, prevLen + 1);
  assert.ok(Array.isArray(s.finance.market.marketNews) && s.finance.market.marketNews.length >= 1);
  const snap = getFinanceSnapshot(s);
  assert.ok(Number.isFinite(snap.netWorth));
});

test('Sprint 3: UI Mini-Bursa (Grafik SVG, timeframe, Kripto) & HP (Twt, Catatan, M-Banking) terpasang', () => {
  const assetsUi = fs.readFileSync(new URL('../ui/assets-modals.js', import.meta.url), 'utf8');
  assert.match(assetsUi, /renderMarketSparklineSvg/);
  assert.match(assetsUi, /<svg class="mkt-svg"/);
  assert.match(assetsUi, /data-mkt-tf="5y"/);
  assert.match(assetsUi, /data-mkt-tf="10y"/);
  assert.match(assetsUi, /data-mkt-tf="all"/);
  assert.match(assetsUi, /KoinLoka \/ CoinScope/);
  assert.match(assetsUi, /Bull Market/);
  assert.match(assetsUi, /Bear Market/);
  assert.match(assetsUi, /Top Mover/);
  assert.match(assetsUi, /Anjlok Terdalam/);
  assert.match(assetsUi, /data-sell-stock/);
  assert.match(assetsUi, /data-sell-crypto/);

  const phoneSocial = fs.readFileSync(new URL('../ui/phone-social-views.js', import.meta.url), 'utf8');
  assert.match(phoneSocial, /getMarketNewsForPhone/);
  assert.match(phoneSocial, /Sinyal Berita Ekonomi/);

  const phoneModals = fs.readFileSync(new URL('../ui/phone-modals.js', import.meta.url), 'utf8');
  assert.match(phoneModals, /getMarketNewsForPhone/);
  assert.match(phoneModals, /Info Pasar &amp; Berita Ekonomi/);
  assert.match(phoneModals, /mbank-open-invest/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewGame } from '../engine/state.js?v=v45';
import { hasGraduatedCollege, isMarriedAdult, canUseParentFunding, processPayment } from '../engine/funding.js?v=v45';
import { performRoleRelAction, getNpcInteractionMenu } from '../engine/relationship-engine.js?v=v45';
import {
  getInstallmentPreview, buyShopItem, setPrimaryHome, installPropertyUpgrade,
  buildOnLand, setPropertyRentStrategy, togglePropertyInsurance, hostHomeGathering,
  takeHomeEquityLoan, rentHomeContract, endHomeRental
} from '../engine/assets-shop-engine.js?v=v45';
import { applyAnnualLifestyle, hasOwnedOccupiedHome, hasActiveRentedHome, openBankAccount } from '../engine/finance-engine.js?v=v45';
import { currentYear, evaluateRestu, getParents } from '../engine/rules.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { SHOP_STORES } from '../data/assets-shop-data.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createNewGame({
    name: 'Budi Santoso',
    gender: 'L',
    birthYear: 1995,
    cityId: 'jakarta',
    seed: 202607
  });
  s.char.age = overrides.age ?? 25;
  s.char.licenses.ktp = true;
  s.finance.cash = overrides.cash ?? 600000000;
  s.career.jobId = 'staff_it';
  s.career.title = 'Software Engineer';
  s.career.salary = 28000000;
  s.career.performance = 70;
  openBankAccount(s, { bankName: 'BCA', initialDeposit: 2000000, type: 'reguler' });
  s.finance.cash = overrides.cash ?? 600000000;
  if (overrides.graduatedCollege) {
    s.edu.ijazahTertinggi = 'S1';
    s.edu.degreeHistory = [{ level: 'S1', major: 'Informatika', year: currentYear(s) - 2 }];
    s.edu.statusAktif = 'tidak_sekolah';
  }
  return s;
}

// ======================================================
// KLOTER 6: KEMANDIRIAN FINANSIAL PASCA-LULUS KULIAH
// ======================================================

test('Kloter 6: Mahasiswa aktif masih boleh pakai opsi dibayari/bagi dua orang tua, tapi setelah lulus kuliah otomatis hilang & diblokir', () => {
  const s = makeAdultState({ age: 20, cash: 5000000 });
  s.edu.ijazahTertinggi = 'SMA';
  s.edu.degreeHistory = [];
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjang = 'S1';

  assert.equal(hasGraduatedCollege(s), false);
  assert.equal(canUseParentFunding(s).allowed, true);

  // Setelah lulus S1 -> opsi dibayari / bagi dua orang tua hilang & ditolak engine
  s.edu.ijazahTertinggi = 'S1';
  s.edu.degreeHistory.push({ level: 'S1', major: 'Manajemen', year: currentYear(s) });
  s.edu.statusAktif = 'tidak_sekolah';

  assert.equal(hasGraduatedCollege(s), true);
  assert.equal(canUseParentFunding(s).allowed, false);

  const resFull = processPayment(s, 1000000, 'parent_full', 0, 'Belanja Hobi');
  assert.equal(resFull.ok, false);
  assert.match(resFull.msg, /lulus kuliah|mandiri/i);

  const resSplit = processPayment(s, 1000000, 'split', 500000, 'Belanja Hobi');
  assert.equal(resSplit.ok, false);
  assert.match(resSplit.msg, /lulus kuliah|mandiri/i);

  const resSelf = processPayment(s, 500000, 'self', 500000, 'Belanja Hobi');
  assert.equal(resSelf.ok, true);
});

test('Kloter 6: Orang dewasa yang sudah menikah juga tidak bisa minta dibayari atau bagi dua orang tua', () => {
  const s = makeAdultState({ age: 24, cash: 5000000 });
  s.edu.ijazahTertinggi = 'SMA';
  s.edu.degreeHistory = [];
  s.npcs.push({
    id: 'spouse_1',
    name: 'Sari',
    group: 'partner',
    role: 'Istri',
    alive: true,
    inHousehold: true,
    closeness: 85
  });

  assert.equal(isMarriedAdult(s), true);
  assert.equal(canUseParentFunding(s).allowed, false);
  const res = processPayment(s, 800000, 'parent_full', 0, 'Kursus');
  assert.equal(res.ok, false);
});

test('Kloter 6: Minta uang ke orang tua setelah lulus kuliah ditutup bila masih punya dana, hanya darurat saat benar-benar menipis', () => {
  const s = makeAdultState({ age: 25, cash: 15000000, graduatedCollege: true });
  const parents = getParents(s);
  assert.ok(parents.length > 0);
  const parent = parents[0];

  // Masih mampu -> menu ask_money disembunyikan dan aksi ditolak
  const menuRich = getNpcInteractionMenu(s, parent);
  assert.equal(menuRich.some((m) => m.act === 'ask_money'), false);
  const denied = performRoleRelAction(s, parent.id, 'ask_money');
  assert.equal(denied.ok, false);

  // Kondisi benar-benar darurat (< Rp 1jt total cair) -> boleh minta bantuan darurat
  s.finance.cash = 100000;
  s.finance.bankAccount.balance = 0;
  if (s.phone) s.phone.eWalletBalance = 0;
  const menuBroke = getNpcInteractionMenu(s, parent);
  const emergencyItem = menuBroke.find((m) => m.act === 'ask_money');
  assert.ok(emergencyItem, 'Menu bantuan darurat harus muncul saat dana cair < Rp 1jt');
  assert.match(emergencyItem.label, /darurat/i);
});

test('Kloter 6: UI modals.js menggunakan canUseParentFunding untuk tombol Minta Dibayari & Bagi Dua', () => {
  const src = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  assert.match(src, /canUseParentFunding\(state\)/);
  assert.doesNotMatch(src, /Bagi Dua \/ Patungan dengan Orang Tua/);
});

// ======================================================
// KLOTER 7: MEKANISME & KEHIDUPAN KEPEMILIKAN RUMAH
// ======================================================

test('Kloter 7: Skema KPR Syariah & pilihan DP/tenor fleksibel berjalan akurat saat pembelian rumah', () => {
  const s = makeAdultState({ age: 27, cash: 300000000, graduatedCollege: true });
  const store = SHOP_STORES.find((st) => st.id === 'agen_rumah_kpr');
  const item = store.items.find((i) => i.id === 'rumah_kota');
  const year = currentYear(s);

  const prevKonv = getInstallmentPreview(item, year, 'property', { kprScheme: 'konvensional', dpRatio: 0.2, tenorYears: 10 });
  const prevSyr = getInstallmentPreview(item, year, 'property', { kprScheme: 'syariah', dpRatio: 0.3, tenorYears: 15 });
  assert.equal(prevKonv.kprScheme, 'konvensional');
  assert.equal(prevSyr.kprScheme, 'syariah');
  assert.equal(prevSyr.flatMargin, true);
  assert.ok(prevSyr.dp > prevKonv.dp);
  assert.equal(prevSyr.tenorYears, 15);

  const buy = buyShopItem(s, 'agen_rumah_kpr', 'rumah_kota', {
    payMode: 'installment',
    kprScheme: 'syariah',
    dpRatio: 0.3,
    tenorYears: 15,
    occupyNow: true
  });
  assert.equal(buy.ok, true);
  const prop = s.finance.properties.find((p) => p.id === buy.assetId);
  assert.ok(prop);
  assert.equal(prop.kprScheme, 'syariah');
  assert.equal(prop.isPrimaryHome, true);
  assert.equal(prop.rented, false);
  assert.equal(s.char.livingWithParents, false);
});

test('Kloter 7: Kontrak Rumah Tahunan (rentHomeContract) menghindari sewa ganda di biaya gaya hidup & bisa diakhiri', () => {
  const s = makeAdultState({ age: 25, cash: 120000000, graduatedCollege: true });
  s.char.livingWithParents = false;

  const rentRes = rentHomeContract(s, 'kontrak_cluster');
  assert.equal(rentRes.ok, true);
  assert.equal(hasActiveRentedHome(s), true);
  assert.equal(s.char.livingWithParents, false);

  const year = currentYear(s);
  const life = applyAnnualLifestyle(s, year);
  assert.equal(life.rentedHomeDiscount, true);

  const endRes = endHomeRental(s);
  assert.equal(endRes.ok, true);
  assert.equal(hasActiveRentedHome(s), false);
});

test('Kloter 7: Membangun rumah atau kontrakan di atas Tanah Desa (buildOnLand) mengubah lahan menjadi bangunan produktif', () => {
  const s = makeAdultState({ age: 28, cash: 900000000, graduatedCollege: true });
  const buyLand = buyShopItem(s, 'agen_rumah_kpr', 'tanah_desa', { payMode: 'cash' });
  assert.equal(buyLand.ok, true);
  const prop = s.finance.properties.find((p) => p.id === buyLand.assetId);
  assert.equal(prop.isLand, true);

  const built = buildOnLand(s, prop.id, 'build_rumah_minimalis');
  assert.equal(built.ok, true);
  assert.equal(prop.isLand, false);
  assert.equal(prop.builtFromLand, true);
  assert.equal(prop.isPrimaryHome, true);
  assert.ok(prop.monthlyRent > 0);
  assert.equal(hasOwnedOccupiedHome(s), true);
});

test('Kloter 7: Upgrade fasilitas rumah, strategi sewa, asuransi bangunan, syukuran rumah, rumah utama, dan Agunan SHM', () => {
  const s = makeAdultState({ age: 30, cash: 1500000000, graduatedCollege: true });
  const buy = buyShopItem(s, 'agen_rumah_kpr', 'rumah_kota', { payMode: 'cash', occupyNow: true });
  assert.equal(buy.ok, true);
  const prop = s.finance.properties.find((p) => p.id === buy.assetId);

  // Pasang Panel Surya & Studio WFH
  const valBefore = prop.value;
  const rentBefore = prop.monthlyRent;
  const upgSolar = installPropertyUpgrade(s, prop.id, 'panel_surya');
  assert.equal(upgSolar.ok, true);
  assert.ok(prop.upgrades.includes('panel_surya'));
  assert.ok(prop.value > valBefore);

  const upgWfh = installPropertyUpgrade(s, prop.id, 'wfh_studio');
  assert.equal(upgWfh.ok, true);
  assert.ok(prop.monthlyRent > rentBefore);
  // Duplikat upgrade ditolak
  assert.equal(installPropertyUpgrade(s, prop.id, 'wfh_studio').ok, false);

  // Aktifkan Asuransi Bangunan
  const insOn = togglePropertyInsurance(s, prop.id);
  assert.equal(insOn.ok, true);
  assert.equal(prop.insured, true);

  // Syukuran Rumah Baru (pertama kali)
  const parents = getParents(s);
  const closeBefore = parents[0]?.closeness ?? 50;
  const gather = hostHomeGathering(s, prop.id);
  assert.equal(gather.ok, true);
  assert.equal(gather.isHousewarming, true);
  assert.equal(prop.housewarmingDone, true);
  if (parents[0]) assert.ok(parents[0].closeness >= closeBefore);

  // Strategi tarif sewa
  const strat = setPropertyRentStrategy(s, prop.id, 'premium');
  assert.equal(strat.ok, true);
  assert.equal(prop.rentStrategy, 'premium');

  // Agunan SHM (Kredit Multiguna) pada rumah bebas KPR & bebas tunggakan PBB
  const cashBeforeLoan = s.finance.cash;
  const shm = takeHomeEquityLoan(s, prop.id, 0.5);
  assert.equal(shm.ok, true);
  assert.ok(s.finance.cash > cashBeforeLoan);
  assert.ok(s.finance.loans.some((l) => l.linkedAssetId === prop.id));
  // Tidak bisa diagunkan dua kali
  assert.equal(takeHomeEquityLoan(s, prop.id, 0.4).ok, false);

  // Beli rumah kedua dan jadikan rumah utama
  const buy2 = buyShopItem(s, 'agen_rumah_kpr', 'apartemen_studio', { payMode: 'cash', occupyNow: false });
  assert.equal(buy2.ok, true);
  const setPrim = setPrimaryHome(s, buy2.assetId);
  assert.equal(setPrim.ok, true);
  assert.equal(prop.isPrimaryHome, false);
  const prop2 = s.finance.properties.find((p) => p.id === buy2.assetId);
  assert.equal(prop2.isPrimaryHome, true);
  assert.equal(prop2.rented, false);
});

test('Kloter 7: Memiliki rumah sendiri yang dihuni memberi bonus restu orang tua saat menikah (evaluateRestu)', () => {
  const s = makeAdultState({ age: 27, cash: 500000000, graduatedCollege: true });
  const parents = getParents(s);
  parents.forEach((p) => { p.openMinded = 40; p.religiosity = 50; p.trait = 'gengsian'; });
  s.char.reputation.keluarga = 55;
  const partner = { name: 'Rina', religion: s.char.religion, strata: 'menengah', caste: null };

  // Tanpa rumah sendiri: score = 40 - 20 + 2 = 22 (< 30 -> ditolak)
  const before = evaluateRestu(s, partner);
  assert.equal(before.approved, false);

  // Punya rumah sendiri yang dihuni: +12 -> score = 34 (>= 30 -> direstui!)
  const buy = buyShopItem(s, 'agen_rumah_kpr', 'rumah_kpr', { payMode: 'cash', occupyNow: true });
  assert.equal(buy.ok, true);
  const after = evaluateRestu(s, partner);
  assert.equal(after.approved, true);
});

test('Kloter 7: Siklus tahunan time-loop memproses diskon Panel Surya, bonus WFH Studio, dan perpanjangan kontrak rumah tanpa error', () => {
  const s = makeAdultState({ age: 28, cash: 900000000, graduatedCollege: true });
  const buy = buyShopItem(s, 'agen_rumah_kpr', 'rumah_kota', { payMode: 'cash', occupyNow: true });
  assert.equal(buy.ok, true);
  installPropertyUpgrade(s, buy.assetId, 'panel_surya');
  installPropertyUpgrade(s, buy.assetId, 'wfh_studio');
  togglePropertyInsurance(s, buy.assetId);

  const closedYear = currentYear(s);
  const prevAge = s.char.age;
  advanceTurn(s);
  assert.equal(s.char.age, prevAge + 1);
  // Pastikan catatan hemat Panel Surya tercatat di ledger tahun lalu
  const ledger = s.finance.ledger?.[String(closedYear)];
  assert.ok(ledger, 'Ledger tahunan harus ada');
  const solarEntry = (ledger.entries || []).find((e) => String(e.desc || '').includes('hemat Panel Surya'));
  assert.ok(solarEntry, 'Biaya perawatan harus memakai diskon Panel Surya');
  const prop = s.finance.properties.find((p) => p.id === buy.assetId);
  assert.equal(solarEntry.amount, Math.round(prop.upkeep * 0.65));
});

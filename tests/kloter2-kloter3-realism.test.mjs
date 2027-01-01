import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame } from '../engine/state.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import {
  ensureFinanceState, openBankAccount, applyAnnualLifestyle,
  hasOwnedOccupiedHome, creditPayrollIncome
} from '../engine/finance-engine.js?v=v45';
import {
  ensureCreditState, canApproveOfficialCredit, takeLoanProduct,
  reportIllegalPinjol, processAnnualLoansAndCredit, processAnnualAutoDebt
} from '../engine/credit-pinjol-engine.js?v=v45';
import { toggleRentProperty } from '../engine/assets-shop-engine.js?v=v45';
import { computeFormalPayrollDeductions } from '../engine/wni-adult-engine.js?v=v45';
import { getScheduleStatusContext } from '../engine/schedule-engine.js?v=v45';
import { finalizeJobApplication } from '../engine/career-assets-engine.js?v=v45';
import { runActivityOption } from '../engine/activity-engine.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';

function makeAdult(overrides = {}) {
  const s = createNewGame({
    name: 'Bima Santoso',
    gender: 'L',
    birthYear: 1998,
    cityId: 'jakarta',
    religion: 'Islam',
    mode: 'santai'
  });
  s.char.age = 26;
  s.char.licenses.ktp = true;
  s.char.livingWithParents = false;
  s.char.livingChoicePrompted = true;
  s.edu.statusAktif = 'lulus';
  s.edu.ijazahTertinggi = 'S1';
  s.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
  s.finance.cash = 15_000_000;
  s.finance.lifestyle = 'sederhana';
  openBankAccount(s, { bankName: 'Bank Nusantara', initialDeposit: 500_000 });
  ensureFinanceState(s);
  ensureCreditState(s);
  return Object.assign(s, overrides);
}

// ===== KLOTER 2: KEUANGAN, BANK, UTANG & PROPERTI =====

test('Kloter 2: Pemilik rumah huni sendiri mendapat diskon bebas sewa (0.62x) dan batal saat disewakan', () => {
  const sRent = makeAdult();
  const resNoHome = applyAnnualLifestyle(sRent, currentYear(sRent));
  assert.equal(resNoHome.ownedHomeDiscount, false);

  const sOwn = makeAdult();
  sOwn.finance.properties.push({
    id: 'prop_home_1',
    name: 'Rumah Tipe 45',
    value: 450_000_000,
    monthlyRent: 2_500_000,
    rented: false,
    occupied: true,
    isLand: false,
    condition: 95
  });
  assert.equal(hasOwnedOccupiedHome(sOwn), true);
  const resOwn = applyAnnualLifestyle(sOwn, currentYear(sOwn));
  assert.equal(resOwn.ownedHomeDiscount, true);
  assert.ok(resOwn.cost < resNoHome.cost, 'Biaya hidup pemilik rumah harus lebih hemat dari penyewa');
  assert.equal(resOwn.cost, Math.round(resNoHome.cost * 0.62));

  // Jika disewakan lewat toggleRentProperty, occupied otomatis false & diskon hilang
  const tog = toggleRentProperty(sOwn, 'prop_home_1');
  assert.equal(tog.ok, true);
  assert.equal(sOwn.finance.properties[0].rented, true);
  assert.equal(sOwn.finance.properties[0].occupied, false);
  assert.equal(hasOwnedOccupiedHome(sOwn), false);
});

test('Kloter 2: Payroll otomatis mengalir 80% ke rekening bank reguler dewasa & mencegah dormant', () => {
  const s = makeAdult();
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 500_000;
  s.finance.bankAccount.dormantYears = 4;

  const res = creditPayrollIncome(s, 'Gaji', 'Gaji & THR tahunan', 100_000_000, { year: currentYear(s) });
  assert.equal(res.ok, true);
  assert.equal(res.routedToBank, 80_000_000);
  assert.equal(s.finance.bankAccount.balance, 80_500_000);
  assert.equal(s.finance.cash, 20_000_000);
  assert.equal(s.finance.bankAccount.dormantYears, 0);
  assert.equal(s.finance.bankAccount.dormant, false);
});

test('Kloter 2: Validasi DSR menolak kredit resmi bila cicilan melebihi 55% penghasilan tanpa tabungan likuid', () => {
  const sPoor = makeAdult();
  sPoor.finance.cash = 500_000;
  sPoor.finance.bankAccount.balance = 200_000;
  sPoor.career.jobId = 'kasir';
  sPoor.career.salary = 2_000_000; // 26 jt/th -> batas DSR 55% = ~14.3 jt/th

  const reject = canApproveOfficialCredit(sPoor, 3, {
    kind: 'leasing',
    newAnnualInstallment: 20_000_000,
    newPrincipal: 45_000_000
  });
  assert.equal(reject.ok, false);
  assert.equal(reject.dsrRejected, true);

  // Naikkan penghasilan agar DSR aman (<55%) -> disetujui
  sPoor.career.salary = 6_000_000; // 78 jt/th -> 55% = 42.9 jt/th
  const approve = canApproveOfficialCredit(sPoor, 3, {
    kind: 'leasing',
    newAnnualInstallment: 20_000_000,
    newPrincipal: 45_000_000
  });
  assert.equal(approve.ok, true);
});

test('Kloter 2: Exploit pinjol ilegal hari-1 ditutup dan pinjol ilegal baru diblokir setelah melapor OJK', () => {
  const s = makeAdult();
  const take = takeLoanProduct(s, 'pinjol_ilegal');
  assert.equal(take.ok, true);
  const ln = take.loan;

  // Hari pertama (belum ada gagal bayar / teror) -> tidak bisa langsung lapor Satgas Pasti OJK
  const earlyRep = reportIllegalPinjol(s, ln.id);
  assert.equal(earlyRep.ok, false);

  // Setelah gagal bayar & kena teror -> baru bisa melapor
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  processAnnualLoansAndCredit(s, currentYear(s));
  assert.equal(ln.harassmentLogged, true);

  const rep = reportIllegalPinjol(s, ln.id);
  assert.equal(rep.ok, true);
  assert.equal(ln.reportedOjk, true);

  // Tahun berikutnya tetap tidak bisa pinjam pinjol ilegal baru selama masih ada laporan aktif belum selesai
  s.finance.lastPinjolYear = currentYear(s) - 1;
  const second = takeLoanProduct(s, 'pinjol_ilegal');
  assert.equal(second.ok, false);
});

test('Kloter 2: Utang berjalan (auto-debt) autodebet dari bank, berbunga 10%/th bila menunggak, dan menurunkan SLIK saat kronis', () => {
  // Kasus 1: Bank punya saldo -> autodebet melunasi utang
  const sBank = makeAdult();
  sBank.finance.cash = 0;
  sBank.finance.bankAccount.balance = 5_000_000;
  sBank.finance.debt = 3_000_000;
  const settled = processAnnualAutoDebt(sBank, currentYear(sBank));
  assert.equal(settled.paidFromBank, 3_000_000);
  assert.equal(sBank.finance.debt, 0);
  assert.equal(sBank.finance.bankAccount.balance, 2_000_000);

  // Kasus 2: Kas & bank kosong -> bunga 10%/th dan tahun ke-2 kronis menurunkan SLIK OJK
  const sChronic = makeAdult();
  sChronic.finance.cash = 0;
  sChronic.finance.bankAccount.balance = 0;
  sChronic.finance.debt = 4_000_000;
  sChronic.finance.slikCol = 1;

  const y1 = processAnnualAutoDebt(sChronic, currentYear(sChronic));
  assert.equal(y1.interestAdded, 400_000);
  assert.equal(sChronic.finance.debt, 4_400_000);
  assert.equal(sChronic.finance.slikCol, 1);

  const y2 = processAnnualAutoDebt(sChronic, currentYear(sChronic) + 1);
  assert.equal(y2.interestAdded, 440_000);
  assert.equal(y2.slikDegraded, true);
  assert.equal(sChronic.finance.slikCol, 2);
});

test('Kloter 2: Kondisi properti menentukan apresiasi/depresiasi, FLPP luar negeri kosong, & PBB kronis 3+ th kena denda Pemda', () => {
  const s = makeAdult();
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  s.char.country = 'Jepang';
  s.char.reputation.kampung = 60;
  s.finance.properties.push(
    {
      id: 'prop_bad',
      name: 'Rumah Tua',
      value: 200_000_000,
      monthlyRent: 0,
      rented: false,
      occupied: false,
      isLand: false,
      condition: 30, // < 45% -> depresiasi 0.98x
      pbbArrears: 1_000_000,
      pbbMissedYears: 2 // tahun ini jadi 3 -> denda kronis 5% & repKampung -3
    },
    {
      id: 'prop_flpp',
      name: 'Rumah FLPP',
      value: 180_000_000,
      monthlyRent: 0,
      rented: false,
      occupied: true,
      isFlpp: true,
      isLand: false,
      condition: 92,
      pbbArrears: 0,
      pbbMissedYears: 0
    }
  );
  s.meta.nextMacroCondition = 'normal';
  advanceTurn(s);

  const badProp = s.finance.properties.find((p) => p.id === 'prop_bad');
  const flppProp = s.finance.properties.find((p) => p.id === 'prop_flpp');
  assert.equal(badProp.value, Math.round(200_000_000 * 0.98), 'Properti rusak (<45%) harus terdepresiasi');
  assert.equal(badProp.pbbMissedYears, 3);
  assert.ok(s.char.reputation.kampung < 60, 'Tunggakan PBB 3+ tahun harus menurunkan reputasi kampung');
  assert.equal(flppProp.occupied, false, 'Rumah FLPP saat tinggal di luar negeri otomatis tidak dihuni');
  assert.equal(flppProp.flppEmptyYears, 1);
});

test('Kloter 2: Siklus makro Resesi vs Boom memengaruhi saham, biaya hidup, dan omzet UMKM', () => {
  const sRec = makeAdult();
  sRec.finance.investments.saham = 100_000_000;
  sRec.meta.nextMacroCondition = 'recession';
  advanceTurn(sRec);
  assert.equal(sRec.meta.macroCondition, 'recession');
  assert.ok(sRec.finance.investments.saham < 100_000_000, 'Saham harus turun saat resesi (-4% s.d. -26%)');

  const sBoom = makeAdult();
  sBoom.finance.investments.saham = 100_000_000;
  sBoom.meta.nextMacroCondition = 'boom';
  advanceTurn(sBoom);
  assert.equal(sBoom.meta.macroCondition, 'boom');
  assert.ok(sBoom.finance.investments.saham > 100_000_000, 'Saham harus naik saat boom (+8% s.d. +34%)');

  // Gaya hidup saat resesi naik +10%
  const sLifeNorm = makeAdult();
  const cNorm = applyAnnualLifestyle(sLifeNorm, currentYear(sLifeNorm), { macroCondition: 'normal' }).cost;
  const sLifeRec = makeAdult();
  const cRec = applyAnnualLifestyle(sLifeRec, currentYear(sLifeRec), { macroCondition: 'recession' }).cost;
  assert.equal(cRec, Math.round(cNorm * 1.1));
});

// ===== KLOTER 3: KARIER, BISNIS & JADWAL MINGGUAN =====

test('Kloter 3: Potongan iuran pekerja formal (JHT 2% + BPJS PPU 1% cap 12jt/bln) dan kenaikan gaji tahunan UMP berjalan nyata', () => {
  const ded = computeFormalPayrollDeductions(130_000_000, 2024, { hasBpjsPpu: true });
  assert.equal(ded.jhtEmployee, 2_600_000);
  assert.equal(ded.bpjsEmployee, 1_300_000);
  assert.equal(ded.total, 3_900_000);

  // Uji batas atas iuran BPJS PPU (Rp 12 jt/bln -> Rp 144 jt/th -> maks 1.44 jt/th)
  const dedHigh = computeFormalPayrollDeductions(600_000_000, 2024, { hasBpjsPpu: true });
  assert.equal(dedHigh.jhtEmployee, 12_000_000);
  assert.ok(dedHigh.bpjsEmployee <= 1_600_000, 'Iuran BPJS PPU pekerja harus terkena batas atas upah');

  // Uji integrasi di advanceTurn: gaji naik otomatis saat normal & performa bagus, membeku saat resesi
  const sNorm = makeAdult();
  sNorm.career.jobId = 'staff_admin';
  sNorm.career.title = 'Staf Admin';
  sNorm.career.sector = 'korporat';
  sNorm.career.salary = 8_000_000;
  sNorm.career.performance = 80;
  sNorm.char.bpjsStatus = 'ppu';
  sNorm.meta.nextMacroCondition = 'normal';
  advanceTurn(sNorm);
  assert.ok(sNorm.finance.lastPayrollDeduction > 0, 'Potongan karyawan formal harus tercatat');
  assert.ok(sNorm.career.salary > 8_000_000, 'Gaji karyawan berkinerja baik harus naik tahunan di ekonomi normal');

  const sFreeze = makeAdult();
  sFreeze.career.jobId = 'staff_admin';
  sFreeze.career.title = 'Staf Admin';
  sFreeze.career.sector = 'korporat';
  sFreeze.career.salary = 8_000_000;
  sFreeze.career.performance = 80;
  sFreeze.char.bpjsStatus = 'ppu';
  sFreeze.meta.nextMacroCondition = 'recession';
  advanceTurn(sFreeze);
  assert.equal(sFreeze.career.salary, 8_000_000, 'Kenaikan gaji berkala membeku saat resesi');
});

test('Kloter 3: UMKM memotong PPh Final 0.5% dan terkena penurunan omzet saat dikelola dari luar negeri', () => {
  const sDom = makeAdult();
  sDom.career.businesses = [{ id: 'b1', name: 'Kedai Kopi', monthlyNet: 5_000_000, cashBox: 0, helpers: [], lossStreak: 0 }];
  sDom.meta.nextMacroCondition = 'normal';
  advanceTurn(sDom);
  const domBiz = sDom.career.businesses[0];
  assert.ok(domBiz, 'UMKM domestik harus tetap beroperasi');
  assert.ok(domBiz.lastTaxPaid > 0, 'UMKM berlaba positif harus membayar PPh Final 0,5%');

  const sAbroad = makeAdult();
  sAbroad.char.country = 'Jepang';
  sAbroad.career.businesses = [{ id: 'b2', name: 'Kedai Kopi', monthlyNet: 5_000_000, cashBox: 0, helpers: [], lossStreak: 0 }];
  sAbroad.meta.nextMacroCondition = 'normal';
  advanceTurn(sAbroad);
  const abroadCashBox = sAbroad.career.businesses[0]?.cashBox ?? -999_999_999;
  assert.ok(abroadCashBox < domBiz.cashBox, 'UMKM tanpa pegawai yang ditinggal ke luar negeri harus jauh lebih rendah hasilnya');
});

test('Kloter 3: Jadwal mingguan menggabungkan jam Kuliah + Kerja dan menambah jam kelola UMKM tanpa tanda garis miring', () => {
  const s = makeAdult();
  s.edu.statusAktif = 'aktif_kuliah';
  s.career.jobId = 'staff_admin';
  s.career.businesses = [
    { id: 'b1', name: 'Warung Makan', monthlyNet: 3_000_000, helpers: [] }, // +7j
    { id: 'b2', name: 'Laundry', monthlyNet: 4_000_000, helpers: [{ id: 'h1' }] } // +4j
  ];
  const ctx = getScheduleStatusContext(s);
  assert.equal(ctx.isWorkingStudent, true);
  assert.equal(ctx.workWhileStudyHours, 30);
  assert.equal(ctx.businessHours, 11);
  assert.equal(ctx.mandatoryHours, 24 + 30 + 11);
  assert.equal(ctx.mandatoryLabel.includes('/'), false, 'Label jadwal tidak boleh mengandung karakter /');
  assert.equal(ctx.label.includes('/'), false);
});

test('Kloter 3: Jeda pengangguran (unemployedYears) bertambah saat menganggur dan pulih saat bekerja kembali', () => {
  const s = makeAdult();
  s.career.jobId = null;
  s.career.partTime = null;
  s.career.businesses = [];
  s.edu.statusAktif = 'lulus';
  s.meta.nextMacroCondition = 'normal';
  advanceTurn(s);
  s.modalQueue = [];
  s.meta.nextMacroCondition = 'normal';
  advanceTurn(s);
  assert.equal(s.career.unemployedYears, 2, 'Menganggur 2 tahun berturut-turut harus tercatat di unemployedYears');

  // Saat berhasil melamar dan diterima kerja, unemployedYears kembali 0
  s.char.stats.kecerdasan = 95;
  s.char.hidden.disiplin = 95;
  let hired = false;
  for (let i = 0; i < 10 && !hired; i++) {
    s.quotas.jobApply = 0;
    const res = finalizeJobApplication(s, 'admin_swasta', true);
    if (res.ok) hired = true;
  }
  assert.equal(hired, true);
  assert.equal(s.career.unemployedYears, 0);
});

test('Kloter 3: Pindah kota domestik memicu resign pada kerja swasta non-remote, mutasi pada ASN, dan pisah rumah dari ortu', () => {
  // Swasta non-remote -> resign + BPJS jadi mandiri_aktif + pisah dari orang tua
  const sSwasta = makeAdult();
  sSwasta.char.cityId = 'jakarta';
  sSwasta.char.livingWithParents = true;
  sSwasta.char.bpjsStatus = 'ppu';
  sSwasta.career.jobId = 'staff_admin';
  sSwasta.career.title = 'Staf Admin';
  sSwasta.career.company = 'PT Nusantara';
  sSwasta.career.salary = 7_000_000;
  sSwasta.career.isRemote = false;

  const move1 = runActivityOption(sSwasta, 'emigrate', 'move_surabaya');
  assert.equal(move1.ok, true);
  assert.equal(sSwasta.char.cityId, 'surabaya');
  assert.equal(sSwasta.char.livingWithParents, false);
  assert.equal(sSwasta.career.jobId, null, 'Pekerjaan swasta non-remote harus berhenti saat merantau ke kota lain');
  assert.equal(sSwasta.char.bpjsStatus, 'mandiri_aktif');

  // ASN -> tetap bekerja (mutasi dinas)
  const sAsn = makeAdult();
  sAsn.char.cityId = 'jakarta';
  sAsn.career.jobId = 'pns_pemda';
  sAsn.career.title = 'PNS Pertama';
  sAsn.career.isAsn = 'cpns';
  sAsn.career.salary = 6_000_000;
  const stresBefore = sAsn.char.hidden.stres;

  const move2 = runActivityOption(sAsn, 'emigrate', 'move_bandung');
  assert.equal(move2.ok, true);
  assert.equal(sAsn.char.cityId, 'bandung');
  assert.equal(sAsn.career.jobId, 'pns_pemda', 'ASN tetap aktif melalui mutasi dinas saat pindah kota');
  assert.ok(sAsn.char.hidden.stres >= stresBefore, 'Mutasi dinas menambah sedikit stres penyesuaian');
});

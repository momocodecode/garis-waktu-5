import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../engine/state.js?v=v45';
import {
  getActivitySubOptions,
  runActivityOption,
  resolveFishingGalatama,
  addLegalGrievance,
  getActiveLegalGrievances
} from '../engine/activity-engine.js?v=v45';
import { firePlayer } from '../engine/career-assets-engine.js?v=v45';
import { handleApkScam } from '../engine/phone-engine.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: 'Andi',
    gender: 'L',
    religion: 'Islam',
    cityId: 'jakarta',
    strataId: 'menengah',
    mode: 'santai',
    seed: 123456
  });
  s.char.age = 28;
  s.char.licenses.ktp = true;
  s.char.licenses.paspor = true;
  s.finance.cash = 150000000;
  s.finance.bankAccount = { opened: true, bankName: 'Bank Nusantara', balance: 100000000 };
  s.finance.possessions = s.finance.possessions || [];
  s.finance.possessions.push({
    id: 'pos_phone_test',
    itemId: 'hp_mid_1',
    name: 'Smartphone Test',
    category: 'gadget',
    subCategory: 'smartphone',
    phoneTier: 'midrange',
    phoneOs: 'Android',
    value: 3000000,
    condition: 100
  });
  s.phone = {
    owned: true,
    activePhoneId: 'pos_phone_test',
    eWalletBalance: 5000000,
    messages: [],
    notifications: [],
    pendingOrders: [],
    bankTxLog: []
  };
  Object.assign(s.char, overrides);
  return s;
}

test('AKT-1 #1: lawsuit terkunci saat legalGrievances kosong; malapraktik plastic_surgery membuat kasus nyata & gugatan menghapus kasus', () => {
  const s = makeAdultState();
  assert.deepEqual(getActiveLegalGrievances(s), []);

  // 1a. Saat legalGrievances kosong, seluruh sub-opsi lawsuit terkunci
  const emptyOpts = getActivitySubOptions(s, 'lawsuit');
  assert.ok(emptyOpts.length > 0);
  assert.ok(emptyOpts.every((o) => o.locked === true));
  assert.ok(emptyOpts.every((o) => /tidak ada kasus/i.test(o.tag)));

  const blockedRes = runActivityOption(s, 'lawsuit', 'gugat_lbh');
  assert.equal(blockedRes.ok, false);

  // 1b. Gagal plastic_surgery (bedah_plastik) otomatis menambahkan kasus malapraktik ke legalGrievances
  const botchedRes = runActivityOption(s, 'plastic_surgery', 'bedah_plastik', { mode: 'self', forceFail: true });
  assert.equal(botchedRes.ok, true);
  assert.equal(botchedRes.botched, true);

  const activeAfterBotch = getActiveLegalGrievances(s);
  assert.equal(activeAfterBotch.length, 1);
  assert.equal(activeAfterBotch[0].kind, 'malapraktik');
  assert.equal(activeAfterBotch[0].expiresAge, s.char.age + 2);

  // 1c. Sub-opsi lawsuit kini terbuka dengan LBH Gratis & Pengacara Kondang
  const activeOpts = getActivitySubOptions(s, 'lawsuit');
  const lbhOpt = activeOpts.find((o) => o.id.startsWith('gugat_lbh:'));
  const kondangOpt = activeOpts.find((o) => o.id.startsWith('gugat_kondang:'));
  assert.ok(lbhOpt && !lbhOpt.locked);
  assert.ok(kondangOpt && !kondangOpt.locked && kondangOpt.lawyerFee > 0);

  // 1d. Jika dana tunai/bank Rp 0, Pengacara Kondang ditolak tanpa menghapus kasus
  const prevCash = s.finance.cash;
  const prevBank = s.finance.bankAccount.balance;
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  const brokeRes = runActivityOption(s, 'lawsuit', kondangOpt.id);
  assert.equal(brokeRes.ok, false);
  assert.equal(getActiveLegalGrievances(s).length, 1);

  // 1e. Dengan dana cukup, Pengacara Kondang berhasil memproses gugatan dan menghapus kasus dari legalGrievances
  s.finance.cash = prevCash;
  s.finance.bankAccount.balance = prevBank;
  const sueRes = runActivityOption(s, 'lawsuit', kondangOpt.id, { forceWin: true });
  assert.equal(sueRes.ok, true);
  assert.equal(sueRes.won, true);
  assert.ok(sueRes.payout > 0);
  assert.equal(getActiveLegalGrievances(s).length, 0);

  // 1f. PHK Sepihak (firePlayer) dan Penipuan Digital (handleApkScam) juga mencatat kasus hukum nyata
  s.career.jobId = 'staff_kantor';
  s.career.title = 'Staf Kantor';
  s.career.company = 'PT Nusantara Maju';
  firePlayer(s, 'Efisiensi perusahaan dan konflik kantor');
  assert.ok(getActiveLegalGrievances(s).some((g) => g.kind === 'phk_sepihak'));

  s.phone.owned = true;
  s.phone.messages = [{
    id: 'msg_scam_test',
    kind: 'scam_apk',
    sender: 'Kurir Palsu',
    title: 'Undangan_Nikah.apk',
    read: false,
    resolved: false
  }];
  const scamRes = handleApkScam(s, 'msg_scam_test', 'click');
  assert.equal(scamRes.ok, true);
  assert.ok(scamRes.drained > 0);
  assert.ok(getActiveLegalGrievances(s).some((g) => g.kind === 'penipuan_digital'));

  // 1g. Kasus kedaluwarsa otomatis gugur setelah > expiresAge
  addLegalGrievance(s, { kind: 'sengketa_properti', title: 'Tunggakan Sewa', defendant: 'Penyewa', maxPayout: 10000000, expiresAge: s.char.age - 1 });
  assert.ok(!getActiveLegalGrievances(s).some((g) => g.kind === 'sengketa_properti'));
});

test('AKT-1 #2: rehab.bnn dan rehab.pesantren_rehab terkunci saat addictions kosong, terbuka saat ada kecanduan', () => {
  const s = makeAdultState();
  s.char.addictions = [];

  const optsClean = getActivitySubOptions(s, 'rehab');
  const konseling = optsClean.find((o) => o.id === 'konseling');
  const bnn = optsClean.find((o) => o.id === 'bnn');
  const pesantren = optsClean.find((o) => o.id === 'pesantren_rehab');

  assert.equal(konseling.locked, false);
  assert.equal(bnn.locked, true);
  assert.match(bnn.tag, /Tidak ada kecanduan aktif/i);
  assert.equal(pesantren.locked, true);
  assert.match(pesantren.tag, /Tidak ada kecanduan aktif/i);

  assert.equal(runActivityOption(s, 'rehab', 'bnn', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(s, 'rehab', 'pesantren_rehab', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(s, 'rehab', 'konseling', { mode: 'self' }).ok, true);

  // Jika ada kecanduan aktif, bnn & pesantren_rehab terbuka kembali
  s.char.addictions = ['Rokok'];
  const optsAddicted = getActivitySubOptions(s, 'rehab');
  assert.equal(optsAddicted.find((o) => o.id === 'bnn').locked, false);
  assert.equal(optsAddicted.find((o) => o.id === 'pesantren_rehab').locked, false);
});

test('AKT-1 #3: doctor.optik (1x/th) & doctor.alternatif (kuota doctor 2/2) tidak bisa di-spam walau sedang sakit', () => {
  const s = makeAdultState();
  s.char.illnesses = [{ name: 'Flu Berat', severity: 'ringan' }];
  s.char.stats.kesehatan = 30;

  // Optik pertama berhasil
  const opt1 = runActivityOption(s, 'doctor', 'optik', { mode: 'self' });
  assert.equal(opt1.ok, true);

  // Optik kedua di tahun yang sama ditolak (maks 1x/tahun)
  const opt2 = runActivityOption(s, 'doctor', 'optik', { mode: 'self' });
  assert.equal(opt2.ok, false);

  // Alternatif ke-1 (total kuota doctor kini 2/2) berhasil
  const alt1 = runActivityOption(s, 'doctor', 'alternatif', { mode: 'self' });
  assert.equal(alt1.ok, true);

  // Alternatif ke-2 walau isSick === true HARUS ditolak karena kuota doctor sudah 2/2
  const alt2 = runActivityOption(s, 'doctor', 'alternatif', { mode: 'self' });
  assert.equal(alt2.ok, false);
});

test('AKT-1 #4: resolveFishingGalatama pakai kuota state.quotas.act (2x/th), guard penjara, dan cek dana tiket', () => {
  const s = makeAdultState();
  s.char.inPrison = 2;
  const jailRes = resolveFishingGalatama(s, { auto: true });
  assert.equal(jailRes.ok, false);

  s.char.inPrison = 0;
  // Tiket berbayar ditolak jika dana tidak cukup
  const prevCash = s.finance.cash;
  const prevBank = s.finance.bankAccount.balance;
  const prevEw = s.phone.eWalletBalance;
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  s.phone.eWalletBalance = 0;
  const noMoneyRes = resolveFishingGalatama(s, { auto: true, ticketCost: 250000 });
  assert.equal(noMoneyRes.ok, false);
  assert.equal(s.quotas.act.fishing || 0, 0);

  // Gratis: eksplisit cost === 0, terhitung di state.quotas.act.fishing
  s.finance.cash = prevCash;
  s.finance.bankAccount.balance = prevBank;
  s.phone.eWalletBalance = prevEw;
  const f1 = resolveFishingGalatama(s, { hits: 2, perfects: 0, auto: false });
  assert.equal(f1.ok, true);
  assert.equal(f1.cost, 0);
  assert.equal(s.quotas.act.fishing, 1);

  // Berbayar valid: potong saldo dan catat kuota 2/2
  const f2 = resolveFishingGalatama(s, { auto: true, ticketCost: 100000 });
  assert.equal(f2.ok, true);
  assert.equal(f2.cost, 100000);
  assert.equal(s.quotas.act.fishing, 2);

  // Ke-3 ditolak karena batas 2x/tahun
  const f3 = resolveFishingGalatama(s, { auto: true });
  assert.equal(f3.ok, false);
});

test('AKT-1 #5: Adaptasi luar negeri di Tokyo (Jepang) meniadakan istilah lokal Indonesia di aktivitas', () => {
  const s = makeAdultState({
    country: 'Jepang',
    abroadCity: 'Tokyo',
    addictions: ['Rokok']
  });
  s.char.licenses.ktp = false;
  s.char.licenses.npwp = false;
  s.char.licenses.ikd = false;

  const raceOpts = getActivitySubOptions(s, 'animal_race');
  const derby = raceOpts.find((o) => o.id === 'sabung_ayam');
  assert.match(derby.label, /Balap Kuda \/ Derby/i);
  assert.ok(!/Sabung Ayam/i.test(derby.label));

  const lotOpts = getActivitySubOptions(s, 'lottery');
  const jackpot = lotOpts.find((o) => o.id === 'togel');
  assert.match(jackpot.label, /Lotere Nasional \/ Jackpot/i);
  assert.ok(!/Togel Gelap/i.test(jackpot.label));

  const docOpts = getActivitySubOptions(s, 'doctor');
  const clinic = docOpts.find((o) => o.id === 'puskesmas');
  assert.match(clinic.label, /Klinik Umum Lokal/i);
  assert.ok(!/Puskesmas/i.test(clinic.label));

  const rehabOpts = getActivitySubOptions(s, 'rehab');
  const rehabMed = rehabOpts.find((o) => o.id === 'bnn');
  const rehabTher = rehabOpts.find((o) => o.id === 'pesantren_rehab');
  assert.match(rehabMed.label, /Klinik Rehabilitasi Medis/i);
  assert.ok(!/\bBNN\b/i.test(rehabMed.label));
  assert.match(rehabTher.label, /Pusat Pemulihan & Terapi/i);
  assert.ok(!/Pesantren/i.test(rehabTher.label));

  const cfdOpts = getActivitySubOptions(s, 'cfd');
  assert.ok(cfdOpts.some((o) => /Lari Pagi \/ Taman Kota/i.test(o.label)));
  assert.ok(cfdOpts.every((o) => !/\bCFD\b/i.test(o.label)));

  const licOpts = getActivitySubOptions(s, 'licences');
  assert.match(licOpts.find((o) => o.id === 'ktp').tag, /Khusus RI \/ KBRI/i);
  assert.match(licOpts.find((o) => o.id === 'npwp').tag, /Khusus RI \/ KBRI/i);
  assert.match(licOpts.find((o) => o.id === 'ikd').tag, /Khusus RI \/ KBRI/i);
  assert.match(licOpts.find((o) => o.id === 'open_sim_hub').tag, /Khusus RI \/ KBRI/i);

  const adoptOpts = getActivitySubOptions(s, 'adoption');
  assert.match(adoptOpts.find((o) => o.id === 'adopsi_kerabat').label, /Adopsi Lintas Negara/i);

  const fishRes = resolveFishingGalatama(s, { auto: true });
  assert.equal(fishRes.ok, true);
  assert.equal(fishRes.activityLabel, 'Memancing Danau / Laut');
});

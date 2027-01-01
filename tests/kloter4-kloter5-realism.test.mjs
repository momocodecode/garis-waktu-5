import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import {
  computeStudyMultiplier,
  actionRequestDropOut,
  actionCutiKuliah,
  actionResumeKuliah,
  actionKejarPaket
} from '../engine/education-engine.js?v=v45';
import { setActiveVisa } from '../engine/abroad-engine.js?v=v45';
import { openBankAccount } from '../engine/finance-engine.js?v=v45';
import {
  currentYear,
  evaluateHealthcareAccess,
  addIllness,
  applyPrisonConsequences
} from '../engine/rules.js?v=v45';
import { evaluateLifestyleDecay } from '../engine/lifestyle-decay.js?v=v45';
import { processAnnualStatRebalance } from '../engine/stat-balance-engine.js?v=v45';
import { rehabilitateSkck } from '../engine/license-engine.js?v=v45';
import { getActivitySubOptions, runActivityOption } from '../engine/activity-engine.js?v=v45';

function makeDeterministicRng(seed = 12345) {
  let x = seed >>> 0;
  const next = () => {
    x = (1664525 * x + 1013904223) >>> 0;
    return x / 0x100000000;
  };
  return {
    next,
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)]
  };
}

function allLogs(state) {
  return (state.journal || []).flatMap((g) => g.entries || []);
}

function makeAdultState(overrides = {}) {
  const s = createNewGame({ seed: 4201, birthYear: 2000, cityId: 'jakarta' });
  s.char.age = overrides.age ?? 21;
  s.char.licenses.ktp = true;
  s.char.licenses.ktpYear = currentYear(s) - 3;
  s.char.livingWithParents = false;
  s.char.stats.kesehatan = 85;
  s.char.stats.kebahagiaan = 75;
  s.char.stats.kecerdasan = 75;
  s.char.hidden.stres = 20;
  s.char.hidden.integritas = 70;
  s.char.reputation.kampung = 60;
  s.char.bpjsStatus = 'mandiri_aktif';
  s.finance.cash = overrides.cash ?? 25_000_000;
  s.finance.lifestyle = 'sederhana';
  s.edu.statusAktif = 'lulus_tamat';
  s.edu.jenjangAktif = 'SMA/MA';
  s.edu.ijazahTertinggi = 'SMA';
  s.edu.ijazahList = ['SD/MI', 'SMP/MTs', 'SMA/MA'];
  return s;
}

// =========================================================================
// KLOTER 4 — PENDIDIKAN, SEKOLAH, BEASISWA & LUAR NEGERI
// =========================================================================

test('Kloter 4: Homesick tinggi saat kuliah LN menurunkan computeStudyMultiplier & berdampak saat ganti tahun', () => {
  const s = makeAdultState({ age: 20, cash: 80_000_000 });
  s.char.country = 'Jepang';
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.region = 'ABROAD';
  s.edu.entryYear = currentYear(s) - 1;
  s.edu.studyYear = 2;
  s.edu.kelasAtauSemester = 3;
  s.edu.institusi = { id: 'uni_tokyo', name: 'University of Tokyo', isAbroad: true, country: 'Jepang', biaya: 0 };
  s.edu.beasiswa = { aktif: true, nama: 'MEXT', syaratMin: 3.0, peringatan: 0 };
  s.weeklySchedule = { ...(s.weeklySchedule || {}), belajar_mandiri: 14, les: 0, tidur: 56 };

  s.edu.homesick = 20;
  const multCalm = computeStudyMultiplier(s);
  assert.equal(multCalm.homesickPenalty, 0);

  s.edu.homesick = 82;
  const multSad = computeStudyMultiplier(s);
  assert.equal(multSad.homesickPenalty, -0.06);
  assert.ok(multSad.studyMult < multCalm.studyMult, 'Homesick >= 70 harus menurunkan pengali jam belajar');

  const stressBefore = s.char.hidden.stres;
  advanceTurn(s);
  assert.ok(s.char.hidden.stres > stressBefore, 'Homesick berat harus menaikkan stres saat ganti tahun');
  assert.ok(
    allLogs(s).some((j) => /homesick/i.test(j.text)),
    'Log homesick harus tercatat saat kuliah LN dengan homesick tinggi'
  );
});

test('Kloter 4: Imersi bahasa negara tuan rumah tumbuh organik saat kuliah di luar negeri', () => {
  const s = makeAdultState({ age: 20, cash: 80_000_000 });
  s.char.country = 'Jepang';
  s.char.languages = { inggris: 55, jepang: 20, jerman_arab: 0, mandarin: 0, korea: 0 };
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.region = 'ABROAD';
  s.edu.entryYear = currentYear(s) - 1;
  s.edu.studyYear = 2;
  s.edu.kelasAtauSemester = 3;
  s.edu.institusi = { id: 'uni_tokyo', name: 'University of Tokyo', isAbroad: true, country: 'Jepang', biaya: 0 };
  s.edu.beasiswa = { aktif: true, nama: 'MEXT', syaratMin: 3.0, peringatan: 0 };

  advanceTurn(s);
  assert.ok(s.char.languages.jepang >= 24, `Bahasa Jepang harus tumbuh organik (+4..+6), aktual: ${s.char.languages.jepang}`);
  assert.ok(s.char.languages.inggris >= 57, `Bahasa Inggris juga ikut terasah di kampus internasional, aktual: ${s.char.languages.inggris}`);
});

test('Kloter 4: Drop Out dari kuliah luar negeri mencabut visa pelajar menjadi Grace Period 1 tahun', () => {
  const s = makeAdultState({ age: 21 });
  s.char.country = 'Jerman';
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.region = 'ABROAD';
  s.edu.institusi = { id: 'tum_de', name: 'TU Munich', isAbroad: true, country: 'Jerman', biaya: 0 };
  setActiveVisa(s, {
    code: 'Student Visa',
    label: 'Visa Pelajar Jerman',
    category: 'student',
    country: 'Jerman',
    yearsLeft: 4,
    partTimeOnly: true
  });

  const res = actionRequestDropOut(s);
  assert.equal(res.ok, true);
  assert.equal(s.edu.statusAktif, 'drop_out');
  assert.equal(s.char.visa.category, 'grace_period', 'Visa pelajar harus otomatis turun menjadi grace_period setelah DO');
  assert.equal(s.char.visa.yearsLeft, 1);
});

test('Kloter 4: Cuti kuliah 2 tahun berturut-turut memicu DO otomatis, sedangkan resume mereset hitungan', () => {
  const s = makeAdultState({ age: 21, cash: 50_000_000 });
  s.edu.statusAktif = 'aktif_kuliah';
  s.edu.jenjangAktif = 'S1';
  s.edu.institusi = { id: 'ui', name: 'Universitas Indonesia', biaya: 0 };

  assert.equal(actionCutiKuliah(s).ok, true);
  assert.equal(s.edu.cutiConsecutiveYears, 0);

  advanceTurn(s);
  s.modalQueue = [];
  assert.equal(s.edu.statusAktif, 'cuti_kuliah', 'Tahun pertama cuti masih boleh berlanjut');
  assert.equal(s.edu.cutiConsecutiveYears, 1);

  // Resume kuliah mereset cutiConsecutiveYears
  assert.equal(actionResumeKuliah(s).ok, true);
  assert.equal(s.edu.cutiConsecutiveYears, 0);

  // Cuti kedua kali lalu abaikan 2 tahun berturut-turut -> DO otomatis
  assert.equal(actionCutiKuliah(s).ok, true);
  advanceTurn(s);
  s.modalQueue = [];
  assert.equal(s.edu.statusAktif, 'cuti_kuliah');
  advanceTurn(s);
  assert.equal(s.edu.statusAktif, 'drop_out', 'Cuti 2 tahun berturut-turut tanpa daftar ulang harus DO otomatis');
});

test('Kloter 4: Tunggakan SPP/UKT kronis (non-SD) memicu DO otomatis sementara SD/MI tetap dilindungi Wajib Belajar', () => {
  // Non-SD dengan 2 peringatan menumpuk -> gagal bayar lagi -> DO otomatis
  const uni = makeAdultState({ age: 20, cash: 0 });
  uni.edu.statusAktif = 'aktif_kuliah';
  uni.edu.jenjangAktif = 'S1';
  uni.edu.entryYear = currentYear(uni) - 2;
  uni.edu.studyYear = 3;
  uni.edu.kelasAtauSemester = 5;
  uni.edu.institusi = { id: 'pts_x', name: 'Universitas Swasta X', biaya: 20_000_000 };
  uni.edu.beasiswa = { aktif: false, nama: null, syaratMin: 0, peringatan: 0 };
  uni.edu.tuitionArrears = { amount: 20_000_000, year: currentYear(uni) - 1, instName: 'Universitas Swasta X', isSD: false, isUni: true, warnings: 2 };

  advanceTurn(uni);
  assert.equal(uni.edu.statusAktif, 'drop_out', 'Tunggakan non-SD kronis (peringatan ke-3) harus memicu DO otomatis');
  assert.equal(uni.edu.tuitionArrears, null);

  // SD/MI tetap dilindungi walau warnings >= 2
  const sd = createNewGame({ seed: 7788, birthYear: 2016, cityId: 'jakarta' });
  sd.char.age = 8;
  sd.char.kkStatus = 'dicoret'; // paksa tidak dibayari ortu
  sd.finance.cash = 0;
  sd.edu.statusAktif = 'aktif_sekolah';
  sd.edu.jenjangAktif = 'SD/MI';
  sd.edu.entryYear = currentYear(sd) - 2;
  sd.edu.kelasAtauSemester = 3;
  sd.edu.institusi = { id: 'sd_swasta', name: 'SD Swasta Elite', biaya: 12_000_000 };
  sd.edu.beasiswa = { aktif: false, nama: null, syaratMin: 0, peringatan: 0 };
  sd.edu.tuitionArrears = { amount: 12_000_000, year: currentYear(sd) - 1, instName: 'SD Swasta Elite', isSD: true, isUni: false, warnings: 2 };

  advanceTurn(sd);
  assert.notEqual(sd.edu.statusAktif, 'drop_out', 'Siswa SD/MI tidak boleh terkena DO karena Wajib Belajar');
  assert.ok(sd.edu.tuitionArrears && sd.edu.tuitionArrears.warnings >= 3);
});

test('Kloter 4: Biaya ujian Kejar Paket mendukung pembayaran dari rekening bank reguler dewasa', () => {
  const s = makeAdultState({ age: 20, cash: 5_000_000 });
  assert.equal(openBankAccount(s, { initialDeposit: 5_000_000 }).ok, true);
  assert.equal(s.finance.cash, 0);
  s.edu.statusAktif = 'drop_out';
  s.edu.ijazahTertinggi = 'SMP';

  const res = actionKejarPaket(s);
  assert.equal(res.ok, true, 'Kejar Paket harus bisa menarik dana dari rekening bank reguler dewasa');
  assert.equal(s.edu.statusAktif, 'lulus_tamat');
  assert.equal(s.edu.ijazahTertinggi, 'SMA');
  assert.ok(s.finance.bankAccount.balance < 5_000_000);
});

// =========================================================================
// KLOTER 5 — KESEHATAN, BPJS, HUKUM/SKCK, SOSIAL & USIA LANJUT
// =========================================================================

test('Kloter 5: Pembatasan KRIS BPJS menahan jaminan IGD gratis namun tetap menanggung FKTP (Puskesmas)', () => {
  const s = makeAdultState({ age: 28, cash: 0 });
  s.char.bpjsStatus = 'mandiri_aktif';
  s.char.bpjsPartialRestriction = true;

  const fktp = evaluateHealthcareAccess(s, 150_000, 'puskesmas');
  assert.equal(fktp.allowed, true, 'FKTP Puskesmas harus tetap ditanggung saat pembatasan parsial KRIS');
  assert.equal(fktp.payCash, 0);

  const igd = evaluateHealthcareAccess(s, 1_500_000, 'igd');
  assert.equal(igd.allowed, false, 'IGD/rawat inap tidak boleh gratis saat bpjsPartialRestriction aktif dan kas 0');
  assert.match(igd.reason, /KRIS/i);
});

test('Kloter 5: Pekerja formal luar negeri mendapat potongan asuransi kesehatan kantor di evaluateHealthcareAccess', () => {
  const s = makeAdultState({ age: 27, cash: 5_000_000 });
  s.char.country = 'Jepang';
  s.career.jobId = 'abroad_eng_jp';
  s.career.isAbroadJob = true;

  const hc = evaluateHealthcareAccess(s, 2_000_000, 'igd');
  assert.equal(hc.allowed, true);
  assert.equal(hc.coveredBy, 'asuransi_kantor_ln');
  assert.ok(hc.payCash > 0 && hc.payCash < 1_000_000, `Asuransi kantor Jepang harus memberi diskon besar, aktual payCash=${hc.payCash}`);
});

test('Kloter 5: Penalti penyakit berbobot keparahan, progresi penyakit tak diobati, dan pemulihan alami flu ringan', () => {
  const rng = makeDeterministicRng(99);
  const mildTreated = makeAdultState({ age: 30 });
  addIllness(mildTreated, 'Maag / GERD', { diagnosedYear: currentYear(mildTreated), severity: 'ringan', treated: true });
  const severeUntreated = makeAdultState({ age: 30 });
  addIllness(severeUntreated, 'Gangguan Paru Kronis', { diagnosedYear: currentYear(severeUntreated), severity: 'berat', treated: false });

  const rMild = processAnnualStatRebalance(mildTreated, { rng: makeDeterministicRng(99), closedAge: 29 });
  const rSevere = processAnnualStatRebalance(severeUntreated, { rng: makeDeterministicRng(99), closedAge: 29 });
  assert.ok(
    rSevere.deltas.kesehatan < rMild.deltas.kesehatan,
    `Penyakit berat tak diobati (${rSevere.deltas.kesehatan}) harus menggerus kesehatan jauh lebih tajam daripada ringan terobati (${rMild.deltas.kesehatan})`
  );

  // Progresi penyakit tak diobati (ringan -> sedang setelah 2 th, sedang -> berat setelah 4 th)
  const prog = makeAdultState({ age: 35, cash: 50_000_000 });
  addIllness(prog, 'Hipertensi', { diagnosedYear: currentYear(prog) - 1, severity: 'ringan', treated: false });
  addIllness(prog, 'Diabetes Ringan', { diagnosedYear: currentYear(prog) - 3, severity: 'sedang', treated: false });
  advanceTurn(prog);
  const hip = prog.char.illnesses.find((i) => i.name === 'Hipertensi');
  const diab = prog.char.illnesses.find((i) => i.name === 'Diabetes Ringan');
  assert.equal(hip?.severity, 'sedang', 'Hipertensi tak diobati >= 2 tahun harus memburuk ke sedang');
  assert.equal(diab?.severity, 'berat', 'Diabetes sedang tak diobati >= 4 tahun harus memburuk ke berat');

  // Pemulihan alami Flu Demam ringan saat kesehatan >= 65
  const flu = makeAdultState({ age: 25, cash: 50_000_000 });
  flu.char.stats.kesehatan = 88;
  addIllness(flu, 'Flu Demam', { diagnosedYear: currentYear(flu), severity: 'ringan', treated: false });
  advanceTurn(flu);
  assert.equal(
    flu.char.illnesses.some((i) => i.name === 'Flu Demam'),
    false,
    'Flu Demam ringan pada karakter sehat harus bisa pulih sendiri setelah 1 tahun'
  );
});

test('Kloter 5: Kecanduan Judi Online menguras saldo rekening bank reguler dan menggerus kepercayaan keluarga', () => {
  const s = makeAdultState({ age: 26, cash: 10_000_000 });
  assert.equal(openBankAccount(s, { initialDeposit: 10_000_000 }).ok, true);
  assert.equal(s.finance.cash, 0);
  s.char.addictions = ['Judi Online'];
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent);
  parent.closeness = 80;
  parent.trust = 80;

  evaluateLifestyleDecay(s);
  assert.ok(s.finance.bankAccount.balance < 10_000_000, 'Judi Online harus ikut menguras rekening bank reguler dewasa');
  assert.ok(parent.closeness < 80 && parent.trust < 80, 'Judi Online harus menurunkan kedekatan dan kepercayaan keluarga');
});

test('Kloter 5: Pemulihan SKCK membutuhkan masa bersih panjang, integritas, reputasi, dan tersedia di menu Dokumen', () => {
  const s = makeAdultState({ age: 22 });
  applyPrisonConsequences(s, 1, 'kasus penipuan');
  assert.equal(s.char.skckClean, false);
  assert.equal(s.char.lastCrimeYear, currentYear(s));
  assert.equal(s.char.prisonCount, 1);

  // Baru bebas (0 tahun bersih) -> ditolak
  s.char.inPrison = 0;
  s.char.hidden.integritas = 85;
  s.char.reputation.kampung = 75;
  const tooEarly = rehabilitateSkck(s);
  assert.equal(tooEarly.ok, false);
  assert.match(tooEarly.msg, /15 tahun/i);

  // 15 tahun kemudian -> tombol muncul di menu licences & rehabilitasi sukses
  s.char.age += 15;
  const licOpts = getActivitySubOptions(s, 'licences');
  assert.ok(licOpts.some((o) => o.id === 'rehabilitate_skck'), 'Menu licences harus menampilkan opsi Pemulihan SKCK saat SKCK kotor');

  const okRes = runActivityOption(s, 'licences', 'rehabilitate_skck');
  assert.equal(okRes.ok, true);
  assert.equal(s.char.skckClean, true);
});

test('Kloter 5: Lansia 70+ yang tinggal sendiri dan terisolasi mengalami tekanan kesepian', () => {
  const alone = makeAdultState({ age: 72, cash: 80_000_000 });
  alone.char.stats.kesehatan = 82;
  alone.char.stats.kebahagiaan = 75;
  alone.char.lastDone = { exercise: 72, studyOrRead: 72, grooming: 72, leisure: 72, worship: 72, social: 69, healthCheck: 72 };
  alone.npcs = [];
  alone.weeklySchedule = { ...(alone.weeklySchedule || {}), teman: 0, olahraga: 6, hobi: 6, ibadah: 6 };

  advanceTurn(alone);
  assert.ok(
    allLogs(alone).some((j) => /kesepian/i.test(j.text)),
    'Lansia 70+ yang tinggal sendiri tanpa interaksi sosial harus mencatat rasa kesepian'
  );

  const withPartner = makeAdultState({ age: 72, cash: 80_000_000 });
  withPartner.char.stats.kesehatan = 82;
  withPartner.char.stats.kebahagiaan = 75;
  withPartner.char.lastDone = { exercise: 72, studyOrRead: 72, grooming: 72, leisure: 72, worship: 72, social: 69, healthCheck: 72 };
  withPartner.npcs = [{
    id: 'p_spouse', name: 'Siti Rahma', role: 'Istri', group: 'partner', gender: 'P',
    age: 70, alive: true, inHousehold: true, closeness: 85, trust: 85, respect: 85, stress: 20
  }];
  withPartner.weeklySchedule = { ...(withPartner.weeklySchedule || {}), teman: 0, olahraga: 6, hobi: 6, ibadah: 6 };

  advanceTurn(withPartner);
  assert.equal(
    allLogs(withPartner).some((j) => /kesepian/i.test(j.text)),
    false,
    'Lansia 70+ yang tinggal serumah dengan pasangan tidak memicu log kesepian tinggal sendiri'
  );
});

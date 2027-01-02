import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { getSchoolsForLevel, queueEducationTurnModals, getEducationLiquidFunds } from '../engine/education-engine.js?v=v45';
import {
  ensureAdmissionFields, getEffectiveTrackLabel, setSmaTrack,
  computeTkaScore, computeUtbkScore,
  isSnbpEligible, isSnbpLockedPtn, runSnbpSelection, rejectSnbpOffer,
  canAttemptKedinasan, runKedinasanSelection,
  canTakeGapYear, startAdmissionGapYear,
  evaluateSmaChance, evaluateCollegeChance, computeCombinedChance,
  validateCollegeFormSlots, evaluateMultiSlotAdmission,
  enrollFromAdmissionOffer, resolveOfferScholarshipPreview, findLocalSafetyNetSma
} from '../engine/admission-engine.js?v=v45';
import { renderAdmissionFlowModal, renderPostGradRoadmapHtml, renderSmaTrackModal } from '../ui/admission-form-modal.js?v=v45';
import { renderFuturePlansPanel } from '../ui/screens/plans-tab.js?v=v45';

function makeCandidate({
  age = 18,
  cityId = 'jakarta',
  rapor = 86,
  intel = 80,
  utbk = 540,
  tka = null,
  track = 'IPA',
  isSmk = false,
  burnout = false,
  medals = 0,
  cash = 200_000_000,
  parentBudgetYearly = 250_000_000,
  languages = {},
  health = 85,
  atlet = 75,
  skckClean = true,
  seed = 777123
} = {}) {
  const s = createNewGame({ name: 'Calon Mahasiswa', gender: 'L', cityId, religion: 'Islam', seed });
  s.char.age = age;
  s.char.cityId = cityId;
  s.char.originCityId = cityId;
  s.char.stats.kecerdasan = intel;
  s.char.stats.kesehatan = health;
  s.char.stats.kebahagiaan = 75;
  s.char.hidden.disiplin = 75;
  s.char.hidden.atletisme = atlet;
  s.char.hidden.stres = 20;
  s.char.isBurnout = burnout;
  s.char.skckClean = skckClean;
  s.char.livingWithParents = true;
  s.char.livingArrangement = 'orang_tua';
  s.char.languages = { inggris: 35, jepang: 0, korea: 0, mandarin: 0, jerman_arab: 0, ...languages };
  s.finance.cash = cash;
  s.finance.parentBudgetYearly = parentBudgetYearly;
  for (const p of s.npcs.filter((n) => n.group === 'parents')) {
    p.monthlySalary = Math.round(parentBudgetYearly / 12);
    p.savings = parentBudgetYearly * 3;
  }
  ensureAdmissionFields(s);
  s.edu.statusAktif = 'siap_daftar';
  s.edu.ijazahTertinggi = age >= 18 ? 'SMA' : 'SMP';
  s.edu.ijazahList = age >= 18 ? (isSmk ? ['SD', 'SMP', 'SMK'] : ['SD', 'SMP', 'SMA']) : ['SD', 'SMP'];
  s.edu.nilaiRapor = rapor;
  s.edu.lastReportCard = { avg: rapor, rank: rapor >= 85 ? 5 : 20, classSize: 32 };
  s.edu.smaTrack = isSmk ? null : track;
  s.edu.utbkScore = utbk;
  s.edu.utbkTakenAge = utbk !== null ? age : null;
  s.edu.tkaScore = tka;
  s.edu.tkaTakenAge = tka !== null ? age : null;
  s.edu.medaliOlimpiade = Array.from({ length: medals }, (_, i) => ({ id: `m_${i}`, tier: 'nasional' }));
  return s;
}

function makeFakeRoot() {
  const listeners = new Map();
  return {
    innerHTML: '',
    querySelector(sel) {
      return {
        addEventListener(ev, fn) { listeners.set(`${sel}:${ev}`, fn); }
      };
    },
    querySelectorAll() {
      return [];
    },
    trigger(sel, ev = 'click') {
      const fn = listeners.get(`${sel}:${ev}`);
      if (fn) fn();
    }
  };
}

function findUni(state, id) {
  const unis = getSchoolsForLevel('KULIAH', currentYear(state), state.char.cityId);
  const found = unis.find((u) => u.id === id);
  assert.ok(found, `Kampus ${id} harus tersedia`);
  return found;
}

function findSma(state, id) {
  const smas = getSchoolsForLevel('SMA', currentYear(state), state.char.cityId);
  const found = smas.find((s) => s.id === id);
  assert.ok(found, `SMA ${id} harus tersedia`);
  return found;
}

test('Kalibrasi peluang monotonik & realistis untuk UTBK 540 (IPA)', () => {
  const s = makeCandidate({ utbk: 540, track: 'IPA', rapor: 80, intel: 68 });
  const ugm = findUni(s, 'pt_ugm');
  const unand = findUni(s, 'nat_pt_unand');
  const unpam = findUni(s, 'nat_pt_unpam');

  const medUgm = evaluateCollegeChance(s, ugm, 'kedokteran', 'snbt');
  const agriUnand = evaluateCollegeChance(s, unand, 'agribisnis', 'snbt');
  const manUnpam = evaluateCollegeChance(s, unpam, 'manajemen', 'mandiri');

  assert.ok(medUgm.pct < 8, `Kedokteran UGM UTBK 540 seharusnya < 8%, dapat ${medUgm.pct}% (${medUgm.label})`);
  assert.equal(medUgm.label, 'SANGAT TIPIS');
  assert.ok(agriUnand.pct > 50, `Agribisnis Unand UTBK 540 seharusnya > 50%, dapat ${agriUnand.pct}% (${agriUnand.label})`);
  assert.ok(manUnpam.pct > 80, `PTS Lokal (Unpam) UTBK 540 seharusnya > 80%, dapat ${manUnpam.pct}% (${manUnpam.label})`);
  assert.equal(manUnpam.label, 'AMAN');
  assert.ok(medUgm.prob < agriUnand.prob && agriUnand.prob < manUnpam.prob, 'Kurva harus monotonik');
});

test('Plafon realistis (maxCap) membatasi peluang bahkan bagi UTBK 760 + medali nasional', () => {
  const s = makeCandidate({
    utbk: 760,
    track: 'IPA',
    rapor: 96,
    intel: 98,
    medals: 2,
    languages: { inggris: 95 },
    cash: 2_000_000_000,
    parentBudgetYearly: 2_000_000_000
  });
  const ui = findUni(s, 'pt_ui');
  const harvard = findUni(s, 'ln_harvard');

  const uiMed = evaluateCollegeChance(s, ui, 'kedokteran', 'snbt');
  const hMandiri = evaluateCollegeChance(s, harvard, 'ilmu_komputer', 'luar_negeri_mandiri');
  const hBeasiswa = evaluateCollegeChance(s, harvard, 'ilmu_komputer', 'luar_negeri_beasiswa');

  assert.ok(uiMed.pct <= 78 && uiMed.pct < 100, `UI Kedokteran maxCap <= 78%, dapat ${uiMed.pct}%`);
  assert.ok(hMandiri.pct <= 45, `Harvard Mandiri maxCap <= 45%, dapat ${hMandiri.pct}%`);
  assert.ok(hBeasiswa.pct <= 40, `Harvard Beasiswa maxCap <= 40%, dapat ${hBeasiswa.pct}%`);
});

test('Penalti lintas jurusan IPS/SMK & penalti Burnout pada TKA/UTBK', () => {
  const ipa = makeCandidate({ utbk: 670, track: 'IPA', rapor: 88, intel: 84 });
  const ips = makeCandidate({ utbk: 670, track: 'IPS', rapor: 88, intel: 84 });
  const smk = makeCandidate({ utbk: 670, isSmk: true, rapor: 88, intel: 84 });

  assert.equal(getEffectiveTrackLabel(smk), 'SMK', 'SMK (smaTrack=null) wajib berlabel SMK, bukan null');
  assert.ok(!String(getEffectiveTrackLabel(smk)).includes('null'));

  const ui = findUni(ipa, 'pt_ui');
  const ipaMed = evaluateCollegeChance(ipa, ui, 'kedokteran', 'snbt');
  const ipsMed = evaluateCollegeChance(ips, ui, 'kedokteran', 'snbt');
  const ipaTek = evaluateCollegeChance(ipa, ui, 'teknik_sipil', 'snbt');
  const ipsTek = evaluateCollegeChance(ips, ui, 'teknik_sipil', 'snbt');
  const smkTek = evaluateCollegeChance(smk, ui, 'teknik_sipil', 'snbt');

  assert.ok(ipsMed.prob < ipaMed.prob * 0.25, `IPS ke Kedokteran harus jatuh tajam (${ipsMed.pct}% vs IPA ${ipaMed.pct}%)`);
  assert.ok(ipsTek.prob < ipaTek.prob, `IPS ke Teknik harus lebih rendah (${ipsTek.pct}% vs IPA ${ipaTek.pct}%)`);
  assert.ok(smkTek.prob <= ipaTek.prob, `SMK ke Teknik tetap valid (${smkTek.pct}% vs IPA ${ipaTek.pct}%)`);

  const healthy = makeCandidate({ age: 15, rapor: 82, intel: 78, burnout: false });
  const burnt = makeCandidate({ age: 15, rapor: 82, intel: 78, burnout: true });
  const tkaOk = computeTkaScore(healthy, 4, 5, { noVariance: true, save: true });
  const tkaBurn = computeTkaScore(burnt, 4, 5, { noVariance: true, save: true });
  assert.equal(tkaBurn.burnoutPen, -8);
  assert.equal(tkaOk.score - tkaBurn.score, 8, 'Burnout menurunkan skor TKA tepat 8 poin');

  const uOk = computeUtbkScore(makeCandidate({ rapor: 85, intel: 80, burnout: false }), 4, 5, { noVariance: true, save: true });
  const uBurn = computeUtbkScore(makeCandidate({ rapor: 85, intel: 80, burnout: true }), 4, 5, { noVariance: true, save: true });
  assert.equal(uBurn.burnoutPen, -45);
  assert.equal(uOk.score - uBurn.score, 45, 'Burnout menurunkan skor UTBK tepat 45 poin');
});

test('Anti-exploit korelasi computeCombinedChance & validasi 4 slot formulir kuliah', () => {
  const snbt1 = { prob: 0.25, correlationGroup: 'snbt_utbk', blockedReason: null };
  const snbt2 = { prob: 0.25, correlationGroup: 'snbt_utbk', blockedReason: null };
  const combSnbtOnly = computeCombinedChance([snbt1, snbt2]);
  assert.ok(combSnbtOnly.prob > 0.24 && combSnbtOnly.prob < 0.30, `SNBT1+2 (25%+25%) harus berkorelasi (~26.5%), bukan 43.75%, dapat ${combSnbtOnly.pct}%`);

  const pts = { prob: 0.80, correlationGroup: 'mandiri_pts', blockedReason: null };
  const combWithIndep = computeCombinedChance([snbt1, snbt2, pts]);
  assert.ok(combWithIndep.prob > 0.82, `Menambah jalur independen PTS (80%) harus mengangkat peluang gabungan (${combWithIndep.pct}%)`);

  const s = makeCandidate({ utbk: 620, languages: { jerman_arab: 10, inggris: 60 }, cash: 20_000_000, parentBudgetYearly: 10_000_000 });
  const dupRes = validateCollegeFormSlots(s, {
    snbt1: { schoolId: 'pt_ui', majorId: 'manajemen' },
    snbt2: { schoolId: 'pt_ui', majorId: 'manajemen' }
  });
  assert.equal(dupRes.ok, false);
  assert.ok(dupRes.errors.some((e) => e.includes('sama')));

  const ptsInSnbt = validateCollegeFormSlots(s, {
    snbt1: { schoolId: 'nat_pt_unpam', majorId: 'manajemen' }
  });
  assert.equal(ptsInSnbt.ok, false);

  const germanyBlocked = validateCollegeFormSlots(s, {
    luar_negeri: { schoolId: 'ln_tum', majorId: 'ilmu_komputer', pathway: 'luar_negeri_mandiri' }
  });
  assert.equal(germanyBlocked.ok, false);
  assert.ok(germanyBlocked.errors.some((e) => e.toLowerCase().includes('bahasa') || e.toLowerCase().includes('blocked')));
});

test('Aturan SNBP: menolak SNBP mengunci SNBT & Mandiri PTN sekaligus di usia yang sama', () => {
  const s = makeCandidate({ rapor: 88, intel: 85, seed: 101 });
  const elig = isSnbpEligible(s);
  assert.equal(elig.eligible, true);

  rejectSnbpOffer(s);
  assert.equal(isSnbpLockedPtn(s), true);
  assert.equal(s.edu.snbpLockedPtnAge, 18);

  const ui = findUni(s, 'pt_ui');
  const unpam = findUni(s, 'nat_pt_unpam');
  const stan = findUni(s, 'kd_stan');
  assert.ok(evaluateCollegeChance(s, ui, 'manajemen', 'snbt').blockedReason);
  assert.ok(evaluateCollegeChance(s, ui, 'manajemen', 'mandiri').blockedReason);
  assert.equal(evaluateCollegeChance(s, unpam, 'manajemen', 'mandiri').blockedReason, null, 'PTS tetap terbuka');
  assert.equal(evaluateCollegeChance(s, stan, 'stan_akuntansi', 'kedinasan').blockedReason, null, 'Kedinasan tetap terbuka');

  const slotCheck = validateCollegeFormSlots(s, {
    mandiri: { schoolId: 'pt_ui', majorId: 'manajemen' }
  });
  assert.equal(slotCheck.ok, false, 'Mandiri PTN wajib diblokir di validator saat terkunci SNPMB');

  const ptsCheck = validateCollegeFormSlots(s, {
    mandiri: { schoolId: 'nat_pt_unpam', majorId: 'manajemen' }
  });
  assert.equal(ptsCheck.ok, true, 'Mandiri PTS tetap lolos validasi saat PTN terkunci');
});

test('Pemotongan nyata Uang Pangkal (IPI) Mandiri satu kali & anti-minus saat dana kurang', () => {
  const rich = makeCandidate({ cash: 150_000_000, parentBudgetYearly: 0, utbk: 650, track: 'IPA' });
  const ui = findUni(rich, 'pt_ui');
  const ev = evaluateCollegeChance(rich, ui, 'kedokteran', 'mandiri');
  assert.ok(ev.ipiCost > 0, 'Mandiri PTN wajib memiliki ipiCost > 0');

  const beforeCash = rich.finance.cash;
  const res = enrollFromAdmissionOffer(rich, {
    level: 'KULIAH',
    school: ui,
    majorId: 'kedokteran',
    majorName: 'Kedokteran',
    pathway: 'mandiri',
    ipiCost: ev.ipiCost
  }, { housingId: 'rumah_ortu' });
  assert.equal(res.ok, true, `Seharusnya lolos bayar: ${res.msg}`);
  const expectedMinSpend = ev.ipiCost;
  assert.ok(rich.finance.cash <= beforeCash - expectedMinSpend, 'Kas harus berkurang minimal sebesar IPI');
  const yearEntries = rich.finance.ledger?.[String(currentYear(rich))]?.entries || [];
  const ipiEntries = yearEntries.filter((e) => String(e.desc || '').includes('Uang Pangkal (IPI)'));
  assert.equal(ipiEntries.length, 1, 'IPI hanya boleh dipotong tepat 1 kali di ledger');
  assert.equal(ipiEntries[0].amount, ev.ipiCost);

  const broke = makeCandidate({ cash: 500_000, parentBudgetYearly: 0, utbk: 650, track: 'IPA' });
  const brokeBefore = broke.finance.cash;
  const failRes = enrollFromAdmissionOffer(broke, {
    level: 'KULIAH',
    school: ui,
    majorId: 'kedokteran',
    majorName: 'Kedokteran',
    pathway: 'mandiri',
    ipiCost: ev.ipiCost
  }, { housingId: 'rumah_ortu' });
  assert.equal(failRes.ok, false, 'Tidak boleh masuk Mandiri PTN bila dana kurang untuk IPI');
  assert.equal(broke.finance.cash, brokeBefore, 'Saldo tidak boleh minus atau termutasi saat gagal');
  assert.notEqual(broke.edu.statusAktif, 'aktif_kuliah');
});

test('Batas 1x Kedinasan/Akademi per siklus usia, plafon realistis, & fallback ke Persimpangan', () => {
  const s = makeCandidate({ utbk: 700, intel: 88, health: 90, atlet: 85, skckClean: true, age: 18 });
  const akmil = findUni(s, 'kd_akmil');
  const ev = evaluateCollegeChance(s, akmil, 'pertahanan_darat', 'kedinasan');
  assert.ok(ev.pct <= 65, `Kedinasan/Akademi maxCap <= 65%, dapat ${ev.pct}%`);

  assert.equal(canAttemptKedinasan(s).ok, true);
  const attempt1 = runKedinasanSelection(s, akmil, 'pertahanan_darat');
  assert.equal(attempt1.ok, true);
  if (!attempt1.passed) assert.equal(attempt1.fallbackToCrossroads, true);

  assert.equal(canAttemptKedinasan(s).ok, false, 'Percobaan ke-2 di usia yang sama wajib ditolak');
  const attempt2 = runKedinasanSelection(s, akmil, 'pertahanan_darat');
  assert.equal(attempt2.ok, false);

  const dirty = makeCandidate({ skckClean: false, health: 60, atlet: 30 });
  const blocked = evaluateCollegeChance(dirty, akmil, 'pertahanan_darat', 'kedinasan');
  assert.equal(blocked.prob, 0);
  assert.ok(blocked.blockedReason);
});

test('Gagal seluruh 3 pilihan SMA otomatis jatuh ke jaring pengaman zonasi lokal', () => {
  const s = makeCandidate({ age: 15, cityId: 'jakarta', rapor: 60, intel: 55, tka: 42 });
  const smaTop1 = findSma(s, 'sma_jkt_8');
  const slots = [
    evaluateSmaChance(s, smaTop1),
    evaluateSmaChance(s, smaTop1),
    evaluateSmaChance(s, smaTop1)
  ];
  const out = evaluateMultiSlotAdmission(s, slots, { level: 'SMA', sharedShiftOverride: 2.8 });
  assert.equal(out.usedSafetyNet, true);
  const safety = findLocalSafetyNetSma(s);
  assert.equal(out.acceptedOffer.school.id, safety.id);
  const enr = enrollFromAdmissionOffer(s, out.acceptedOffer, { housingId: 'rumah_ortu' });
  assert.equal(enr.ok, true);
  assert.equal(s.edu.statusAktif, 'aktif_sekolah');
  assert.equal(s.edu.kelasAtauSemester, 10);
});

test('Penerimaan Luar Negeri lewat enrollFromAdmissionOffer menerbitkan visa studi & studyYear=1', () => {
  const s = makeCandidate({
    utbk: 700,
    rapor: 90,
    intel: 88,
    languages: { inggris: 90 },
    cash: 1_500_000_000,
    parentBudgetYearly: 1_000_000_000
  });
  const harvard = findUni(s, 'ln_harvard');
  const enr = enrollFromAdmissionOffer(s, {
    level: 'KULIAH',
    school: harvard,
    majorId: 'ilmu_komputer',
    majorName: 'Ilmu Komputer',
    pathway: 'luar_negeri_mandiri',
    ipiCost: 0
  });
  assert.equal(enr.ok, true, `Daftar LN seharusnya sukses: ${enr.msg}`);
  assert.equal(s.edu.studyYear, 1);
  assert.equal(s.char.visa?.category, 'student', 'Visa studi wajib terbit saat masuk kampus LN');

  const sch = makeCandidate({
    utbk: 720,
    rapor: 94,
    intel: 92,
    languages: { inggris: 92 },
    cash: 20_000_000,
    parentBudgetYearly: 0
  });
  const enrSch = enrollFromAdmissionOffer(sch, {
    level: 'KULIAH',
    school: findUni(sch, 'ln_harvard'),
    majorId: 'ilmu_komputer',
    majorName: 'Ilmu Komputer',
    pathway: 'luar_negeri_beasiswa',
    freeTuition: true,
    ipiCost: 0
  });
  assert.equal(enrSch.ok, true, `Beasiswa LN seharusnya sukses: ${enrSch.msg}`);
  assert.equal(sch.edu.beasiswa?.aktif, true, 'Beasiswa LN wajib mengaktifkan edu.beasiswa.aktif agar tahun ke-2 tidak ditagih SPP');
  assert.equal(sch.char.visa?.category, 'student', 'Visa studi wajib terbit untuk penerima beasiswa LN');
});

test('Gap Year tersedia s.d. usia 21 (maks 3x UTBK) & menaikkan bonus persiapan', () => {
  const s = makeCandidate({ age: 18, utbk: 520 });
  s.edu.utbkAttempts = 1;
  assert.equal(canTakeGapYear(s).ok, true);
  const gy = startAdmissionGapYear(s, 'utbk');
  assert.equal(gy.ok, true);
  assert.equal(s.edu.statusAktif, 'gap_year');

  // Simulasi naik tahun -> akumulasi gapYearPrepBonus
  s.edu.gapYearPrepBonus = 25;
  const before = computeUtbkScore(makeCandidate({ age: 18, rapor: 80, intel: 75 }), 3, 5, { noVariance: true, save: false }).score;
  const sBoost = makeCandidate({ age: 19, rapor: 80, intel: 75 });
  sBoost.edu.gapYearPrepBonus = 25;
  const after = computeUtbkScore(sBoost, 3, 5, { noVariance: true, save: false }).score;
  assert.equal(after - before, 25, 'Bonus Gap Year menaikkan skor UTBK secara nyata');

  const tooOld = makeCandidate({ age: 22 });
  assert.equal(canTakeGapYear(tooOld).ok, false);

  const maxAtt = makeCandidate({ age: 20 });
  maxAtt.edu.utbkAttempts = 3;
  assert.equal(canTakeGapYear(maxAtt).ok, false);
});

test('Penjurusan SMA Kelas 11 otomatis diantrekan bagi non-SMK & UI Mode Modern Abadi tanpa tahun kalender', () => {
  const s = makeCandidate({ age: 16, rapor: 86, intel: 82, utbk: null, track: null });
  s.edu.statusAktif = 'aktif_sekolah';
  s.edu.jenjangAktif = 'SMA/MA';
  s.edu.kelasAtauSemester = 10;
  s.edu.tuitionArrears = null;
  s.modalQueue = [];
  queueEducationTurnModals(s, { eduResult: { lulusNaik: true, jenjang: 'SMA/MA' } });
  assert.equal(s.edu.kelasAtauSemester, 11, 'Harus naik dari kelas 10 ke kelas 11');
  assert.ok(s.modalQueue.some((m) => m.type === 'sma_track_choice'), 'Harus mengantrekan modal penjurusan kelas 11');

  const root = makeFakeRoot();
  const ctx = { toast() {}, save() {}, refresh() {}, navigateTo() {}, openModal() {} };
  renderSmaTrackModal(root, s, ctx, { type: 'sma_track_choice' }, { closeQueue() {}, closeTemp() {} });
  assert.ok(root.innerHTML.includes('IPA') && root.innerHTML.includes('IPS'));
  assert.equal(/\b20\d{2}\b/.test(root.innerHTML), false, 'Tidak boleh ada angka tahun kalender');

  const trRes = setSmaTrack(s, 'IPA');
  assert.equal(trRes.ok, true);
  assert.equal(s.edu.smaTrack, 'IPA');

  // SNBP-first render + Mode Modern Abadi + announcement after runSnbpSelection
  const c = makeCandidate({ age: 18, rapor: 90, intel: 88, utbk: null, track: 'IPA' });
  const modalObj = { type: 'edu_transition', nextLevel: 'KULIAH' };
  const args = { isFromQueue: true, canClose: false, dismissEdu() {}, rerender() {} };
  renderAdmissionFlowModal(root, c, ctx, modalObj, args);
  assert.ok(root.innerHTML.includes('SNBP'), 'Siswa eligible harus ditawari SNBP sebelum UTBK');
  assert.equal(/\b20\d{2}\b/.test(root.innerHTML), false);

  const snbpRes = runSnbpSelection(c, findUni(c, 'pt_ui'), 'manajemen');
  modalObj._snbpResult = snbpRes;
  renderAdmissionFlowModal(root, c, ctx, modalObj, args);
  assert.ok(root.innerHTML.includes('Pengumuman SNBP'), 'Pengumuman SNBP wajib tetap tampil setelah snbpTriedAge tercatat');
  assert.equal(/\b20\d{2}\b/.test(root.innerHTML), false);

  // Roadmap SIAP/BELUM
  const rmHtml = renderPostGradRoadmapHtml(c);
  assert.ok(rmHtml.includes('SIAP') || rmHtml.includes('BELUM'));
  assert.equal(/\b20\d{2}\b/.test(rmHtml), false);

  // 4-slot college form
  c.edu.utbkScore = 620;
  c.edu.utbkTakenAge = 18;
  modalObj._snbpResult = null;
  modalObj._snbpSkipped = true;
  modalObj._step = 'college_form';
  renderAdmissionFlowModal(root, c, ctx, modalObj, args);
  assert.ok(root.innerHTML.includes('Formulir Kuliah (4 Slot)'));
  assert.equal(/\b20\d{2}\b/.test(root.innerHTML), false);

  // Lock-in #1: plans-tab.js menyembunyikan data-reg-plan pada rencana kuliah phase='lulus', tetap tampil untuk CPNS/BUMN
  const el = makeFakeRoot();
  renderFuturePlansPanel(el, c, { planPhase: 'lulus', toast() {}, save() {}, refresh() {}, navigateTo() {}, openModal() {} });
  assert.equal(el.innerHTML.includes('data-reg-plan='), false, 'Rencana phase=lulus tidak boleh memakai tombol data-reg-plan ganda');
  assert.ok(el.innerHTML.includes('data-open-college-gate'), 'Harus menampilkan tombol menuju Gerbang Seleksi Kuliah terpadu');
  renderFuturePlansPanel(el, c, { planPhase: 'karier', toast() {}, save() {}, refresh() {}, navigateTo() {}, openModal() {} });
  assert.ok(el.innerHTML.includes('data-reg-plan="karier_cpns_bumn"'), 'CPNS/BUMN tetap memakai Daftar Seleksi');
});

test('SMA Boarding (MAN IC Serpong) meneruskan jalur Beasiswa Asrama saat lolos SPMB sehingga bebas biaya & anti soft-lock', () => {
  const s = makeCandidate({
    age: 15,
    cityId: 'bandung',
    religion: 'Islam',
    rapor: 95,
    intel: 100,
    tka: 96,
    cash: 7_214_800,
    parentBudgetYearly: 0
  });
  s.char.strataId = 'menengah';
  const manIc = findSma(s, 'nat_sma_man_ic_serpong');
  assert.ok(manIc, 'MAN Insan Cendekia Serpong harus ada');

  const ev = evaluateSmaChance(s, manIc);
  assert.equal(ev.blockedReason, null, 'Siswa berprestasi rapor 95 harus lolos syarat beasiswa MAN IC');
  assert.ok(ev.eligibleScholarshipTrack?.freeTuition && ev.eligibleScholarshipTrack?.coversBoarding, 'Harus mendeteksi beasiswa SPP & Asrama');

  const out = evaluateMultiSlotAdmission(s, [ev], { level: 'SMA', sharedShiftOverride: -2.0 });
  assert.equal(out.usedSafetyNet, false);
  assert.equal(out.acceptedOffer.school.id, manIc.id);
  assert.equal(out.acceptedOffer.freeTuition, true);
  assert.equal(out.acceptedOffer.freeBoarding, true);
  assert.ok(out.acceptedOffer.trackId);

  const cashBefore = s.finance.cash;
  const enr = enrollFromAdmissionOffer(s, out.acceptedOffer, { housingId: 'asrama' });
  assert.equal(enr.ok, true, `Seharusnya berhasil daftar via beasiswa tanpa terblokir saldo: ${enr.msg}`);
  assert.equal(s.finance.cash, cashBefore, 'Saldo siswa tidak boleh terpotong Rp 16.5 jt saat memakai beasiswa asrama');
  assert.equal(s.edu.beasiswa?.aktif, true);
  assert.equal(s.edu.beasiswa?.coversBoarding, true);
  assert.equal(s.edu.housing?.freeViaScholarship, true);
});

test('Regresi UI Luar Kota (Rapor/Cerdas tinggi, saldo tipis, anggaran ortu Rp 0): Beasiswa Unggulan/KIP-K + Asrama/Numpang Gratis & Cicil Hunian', () => {
  // 1. Skenario Jason Tan diterima di UI (Jakarta) asal Bandung: Cerdas 100, Rapor 95, Kas Rp 1.384.800, Anggaran ortu Rp 0
  const s = makeCandidate({
    age: 18,
    cityId: 'bandung',
    rapor: 95,
    intel: 100,
    utbk: 760,
    cash: 1_384_800,
    parentBudgetYearly: 0
  });
  s.char.strata = 'menengah';
  s.char.reputation.keluarga = 70;
  const ui = findUni(s, 'pt_ui');
  assert.ok(ui);

  const rawOffer = {
    level: 'KULIAH',
    school: ui,
    majorId: 'teknik_sipil',
    majorName: 'Teknik Sipil / Industri',
    pathway: 'snbt',
    ipiCost: 0
  };
  const preview = resolveOfferScholarshipPreview(s, rawOffer);
  assert.equal(preview.freeTuition, true, 'Mahasiswa berprestasi tanpa anggaran keluarga harus mendapat beasiswa UKT otomatis');
  assert.equal(preview.freeBoarding, true, 'Beasiswa PTN harus ikut menanggung Asrama / Numpang Saudara');

  // UI langkah Pilih Tempat Tinggal harus sinkron (menampilkan Gratis Beasiswa, bukan Rp 15.2 jt)
  const mockRoot = { innerHTML: '', querySelector() { return null; }, querySelectorAll() { return []; } };
  const modal = { nextLevel: 'KULIAH', _pendingOffer: rawOffer };
  renderAdmissionFlowModal(
    mockRoot,
    s,
    { toast() {}, save() {} },
    modal,
    { isFromQueue: false, canClose: true, dismissEdu() {}, rerender() {} }
  );
  assert.ok(mockRoot.innerHTML.includes('Gratis (Beasiswa)'), 'Preview hunian harus menampilkan Gratis (Beasiswa)');

  // Daftar memilih Numpang Saudara berhasil tanpa terblokir Rp 4.200.000
  const cashBefore = s.finance.cash;
  const enrUi = enrollFromAdmissionOffer(s, rawOffer, { housingId: 'numpang_saudara' });
  assert.equal(enrUi.ok, true, `Daftar UI via Numpang Saudara seharusnya sukses: ${enrUi.msg}`);
  assert.equal(s.finance.cash, cashBefore, 'Kas Rp 1.384.800 tidak terpotong karena ditanggung bantuan hidup beasiswa');
  assert.equal(s.edu.housing?.type, 'numpang_saudara');
  assert.equal(s.edu.housing?.freeViaScholarship, true);

  // 2. Mahasiswa non-beasiswa (rapor biasa, strata kaya, kas Rp 1.384.800 + UKT gratis dari beasiswa parsial tanpa coversBoarding):
  //    deferHousing=true membuka jalan bayar bulanan untuk Numpang Saudara, tapi tetap menolak Kos Eksklusif
  const tight = makeCandidate({
    age: 18,
    cityId: 'bandung',
    rapor: 74,
    intel: 72,
    utbk: 580,
    cash: 1_384_800,
    parentBudgetYearly: 0
  });
  tight.char.strata = 'kaya';
  tight.char.reputation.keluarga = 70;
  const partialOffer = {
    level: 'KULIAH',
    school: findUni(tight, 'pt_ui'),
    majorId: 'teknik_sipil',
    majorName: 'Teknik Sipil / Industri',
    pathway: 'snbt',
    freeTuition: true,
    freeBoarding: false,
    ipiCost: 0
  };
  const failLux = enrollFromAdmissionOffer(tight, partialOffer, { housingId: 'kos_eksklusif', deferHousing: true });
  assert.equal(failLux.ok, false, 'Kos Eksklusif tidak boleh dicicil saat dana kurang');

  const okDefer = enrollFromAdmissionOffer(tight, partialOffer, { housingId: 'numpang_saudara', deferHousing: true });
  assert.equal(okDefer.ok, true, `Numpang Saudara dengan opsi bayar bulanan harus lolos: ${okDefer.msg}`);
  assert.equal(tight.edu.statusAktif, 'aktif_kuliah');
  assert.equal(tight.edu.housing?.type, 'numpang_saudara');

  // 3. Tabungan Pelajar (simpel) di usia 18+ harus terhitung dalam dana likuid pendidikan
  const sav = makeCandidate({ age: 18, cityId: 'bandung', cash: 1_384_800, parentBudgetYearly: 0 });
  sav.finance.bankAccount = { opened: true, type: 'simpel', bankName: 'BRI', balance: 20_000_000, dormant: false };
  assert.equal(getEducationLiquidFunds(sav), 21_384_800);
});



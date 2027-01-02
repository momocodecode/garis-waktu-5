import { getCity, eraCost, rp } from '../data/eras.js?v=v45';
import { clamp } from './rng.js?v=v45';
import { getParents, currentYear, applyStatDelta, canParentsSupport } from './rules.js?v=v45';
import { addLog } from './journal.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { spendMoney, coverShortfallFromAdultBank } from './finance-engine.js?v=v45';
import { getParentsSupportCapacity } from './funding.js?v=v45';

export const STUDENT_HOUSING_CATALOG = {
  rumah_ortu: {
    id: 'rumah_ortu',
    label: 'Rumah Orang Tua',
    shortLabel: 'Rumah Ortu',
    monthlyBase: 0,
    usesCostIdx: false,
    stressDelta: -1,
    happyDelta: 1,
    healthDelta: 0,
    disciplineDelta: 0,
    freeHoursNote: 'Bebas penuh',
    desc: 'Tinggal bersama orang tua di rumah (Rp 0).'
  },
  asrama: {
    id: 'asrama',
    label: 'Asrama / Boarding Sekolah',
    shortLabel: 'Asrama',
    monthlyBase: 0, // memakai school.boardingCostYearly
    usesCostIdx: false,
    stressDelta: 1,
    happyDelta: 0,
    healthDelta: 1,
    disciplineDelta: 4,
    freeHoursNote: 'Jam malam ketat',
    desc: 'Tinggal di asrama resmi dengan makan & pengawasan disiplin.'
  },
  kos_hemat: {
    id: 'kos_hemat',
    label: 'Kos Hemat',
    shortLabel: 'Kos Hemat',
    monthlyBase: 850000,
    usesCostIdx: true,
    stressDelta: 3,
    happyDelta: -1,
    healthDelta: -2,
    disciplineDelta: 1,
    freeHoursNote: 'Kamar kipas, hemat',
    desc: 'Kamar sederhana non-AC untuk menekan biaya rantau.'
  },
  kos_standar: {
    id: 'kos_standar',
    label: 'Kos Standar',
    shortLabel: 'Kos Standar',
    monthlyBase: 1700000,
    usesCostIdx: true,
    stressDelta: 0,
    happyDelta: 1,
    healthDelta: 0,
    disciplineDelta: 1,
    freeHoursNote: 'Seimbang & nyaman',
    desc: 'Kamar nyaman dengan kamar mandi dalam dan akses WiFi.'
  },
  kos_eksklusif: {
    id: 'kos_eksklusif',
    label: 'Kos Eksklusif',
    shortLabel: 'Kos Eksklusif',
    monthlyBase: 3500000,
    usesCostIdx: true,
    stressDelta: -3,
    happyDelta: 4,
    healthDelta: 1,
    disciplineDelta: 0,
    freeHoursNote: 'Fasilitas lengkap',
    desc: 'Hunian AC lengkap dekat kampus/sekolah, paling nyaman namun mahal.'
  },
  numpang_saudara: {
    id: 'numpang_saudara',
    label: 'Numpang Rumah Saudara',
    shortLabel: 'Numpang Saudara',
    monthlyBase: 350000,
    usesCostIdx: false,
    stressDelta: 2,
    happyDelta: -1,
    healthDelta: 0,
    disciplineDelta: 2,
    freeHoursNote: 'Sungkan / jam terbatas',
    desc: 'Ikut tinggal dengan kerabat di kota studi (butuh reputasi keluarga ≥ 55).'
  }
};

export function getHousingMeta(housingId) {
  return STUDENT_HOUSING_CATALOG[housingId] || STUDENT_HOUSING_CATALOG.rumah_ortu;
}

export function isSchoolLocal(state, school) {
  if (!school) return true;
  if (school.isAbroad) return false;
  const charCity = state?.char?.cityId || 'jakarta';
  const homeCity = state?.char?.originCityId || charCity;
  if (!school.cityId || school.cityId === 'local') return true;
  if (school.cityId === charCity) return true;
  // Jika sudah di kota rantau dan cek sekolah di kota asal keluarga
  if (state?.edu?.housing?.active && school.cityId === homeCity && state?.edu?.statusAktif !== 'aktif_sekolah') return false;
  return false;
}

export function isSchoolAtOriginCity(state, school) {
  if (!school || school.isAbroad) return false;
  const homeCity = state?.char?.originCityId || state?.char?.cityId || 'jakarta';
  return !school.cityId || school.cityId === 'local' || school.cityId === homeCity;
}

export function resolveSchoolCityId(state, school) {
  if (!school) return state?.char?.cityId || 'jakarta';
  if (school.isAbroad) return state?.char?.cityId || 'jakarta';
  if (!school.cityId || school.cityId === 'local') return state?.char?.originCityId || state?.char?.cityId || 'jakarta';
  return school.cityId;
}

export function computeHousingCostYearly(school, housingId, targetCityId = null, { freeBoarding = false } = {}) {
  const meta = getHousingMeta(housingId);
  if (housingId === 'rumah_ortu') return 0;
  if (housingId === 'asrama') {
    if (freeBoarding) return 0;
    return eraCost(Math.max(0, Number(school?.boardingCostYearly) || 0));
  }
  if (housingId === 'numpang_saudara') {
    if (freeBoarding) return 0;
    return eraCost(meta.monthlyBase * 12);
  }
  const cityId = targetCityId || school?.cityId || 'jakarta';
  const city = getCity(cityId);
  const costIdx = Number(city?.costIdx) || 1.0;
  return eraCost(Math.round(meta.monthlyBase * 12 * costIdx));
}

export function evaluateOutOfCityParentConsent(state, school) {
  const age = Number(state?.char?.age || 0);
  if (age >= 18) return { required: false, approved: true, score: 100, reason: null };
  const local = isSchoolAtOriginCity(state, school);
  const isBoarding = school?.housingMode === 'boarding_mandatory';
  if (local && !isBoarding) return { required: false, approved: true, score: 100, reason: null };

  const parents = getParents(state);
  if (!parents.length) return { required: false, approved: true, score: 100, reason: null };
  if (state?.char?.kkStatus === 'dicoret') {
    return { required: true, approved: false, score: 0, reason: 'Status KK dicoret sehingga tidak ada wali.' };
  }

  const avgClose = parents.reduce((s, p) => s + (p.closeness ?? 60), 0) / parents.length;
  const avgOpen = parents.reduce((s, p) => s + (p.openMinded ?? 52), 0) / parents.length;
  const overprotectiveTrait = parents.some((p) => ['overprotektif', 'keras kepala', 'kolot'].includes(String(p.trait || '').toLowerCase()));
  const warmTrait = parents.some((p) => ['hangat', 'suportif', 'terbuka'].includes(String(p.trait || '').toLowerCase()));
  const parentingStyle = String(state?.char?.parenting || '').toLowerCase();
  const strictParenting = ['overprotektif', 'keras'].includes(parentingStyle);
  const warmParenting = ['hangat', 'suportif', 'demokratis'].includes(parentingStyle);
  const repKel = state?.char?.reputation?.keluarga ?? 60;

  let score = Math.round(avgClose * 0.42 + avgOpen * 0.38 + repKel * 0.20);
  if (overprotectiveTrait) score -= 12;
  if (warmTrait) score += 8;
  if (strictParenting) score -= 10;
  if (warmParenting) score += 8;
  if (age < 12 && !local) score -= 10;
  if (isBoarding) score += 4;

  // Evaluasi kemampuan ekonomi keluarga terhadap estimasi SPP + hunian tahunan
  const targetCityId = resolveSchoolCityId(state, school);
  const tuitionEst = Math.max(0, Number(school?.biaya) || 0) > 0 ? eraCost(Number(school.biaya)) : 0;
  const housingEst = isBoarding
    ? eraCost(Math.max(0, Number(school?.boardingCostYearly) || 0))
    : computeHousingCostYearly(school, 'kos_standar', targetCityId);
  const estimatedCost = tuitionEst + housingEst;
  const familyCap = Math.max(0, Number(getParentsSupportCapacity(state)) || 0);
  const familyEduCap = Math.round(familyCap * 0.45);
  const cashNow = Math.max(0, Math.round(state?.finance?.cash || 0));
  let economyLow = false;
  if (estimatedCost > 0) {
    if (familyEduCap + cashNow < estimatedCost * 0.5) {
      score -= 10;
      economyLow = true;
    } else if (familyEduCap >= estimatedCost) {
      score += 4;
    }
  }

  score = clamp(score, 0, 100);

  const minScore = age < 12 ? 52 : 46;
  const approved = score >= minScore;
  const reason = approved
    ? null
    : economyLow
      ? `Orang tua berat melepas karena pertimbangan ekonomi (${rp(estimatedCost)}/th, restu ${score}/${minScore}).`
      : (overprotectiveTrait || strictParenting)
        ? `Orang tua khawatir melepasmu ke luar kota / asrama karena pola asuh overprotektif (restu ${score}/${minScore}).`
        : `Kedekatan atau dukungan orang tua belum cukup untuk merantau (restu ${score}/${minScore}).`;

  return { required: true, approved, score, minScore, economyLow, estimatedCost, familyEduCap, reason };
}

export function getDefaultHousingForSchool(state, school) {
  if (!school) return 'rumah_ortu';
  if (school.housingMode === 'boarding_mandatory') return 'asrama';
  if (isSchoolAtOriginCity(state, school) && getParents(state).length > 0 && state?.char?.kkStatus !== 'dicoret') {
    return 'rumah_ortu';
  }
  if (school.housingMode === 'boarding_optional') return 'asrama';
  return 'kos_standar';
}

export function getHousingOptionsForSchool(state, school, { freeBoarding = false } = {}) {
  if (!school || school.isAbroad) return [];
  const cityId = resolveSchoolCityId(state, school);
  const atHomeCity = isSchoolAtOriginCity(state, school);
  const hasParents = getParents(state).length > 0 && state?.char?.kkStatus !== 'dicoret';
  const age = Number(state?.char?.age || 0);
  const allowKos = !atHomeCity || age >= 18 || !hasParents;
  const repKel = state?.char?.reputation?.keluarga ?? 60;
  const opts = [];

  if (school.housingMode === 'boarding_mandatory') {
    const costYearly = computeHousingCostYearly(school, 'asrama', cityId, { freeBoarding });
    opts.push({
      ...STUDENT_HOUSING_CATALOG.asrama,
      costYearly,
      locked: false,
      mandatory: true,
      freeViaScholarship: Boolean(freeBoarding),
      reason: null
    });
    return opts;
  }

  if (atHomeCity && hasParents) {
    opts.push({
      ...STUDENT_HOUSING_CATALOG.rumah_ortu,
      costYearly: 0,
      locked: false,
      mandatory: false,
      reason: null
    });
  }

  if (school.housingMode === 'boarding_optional') {
    const costYearly = computeHousingCostYearly(school, 'asrama', cityId, { freeBoarding });
    opts.push({
      ...STUDENT_HOUSING_CATALOG.asrama,
      costYearly,
      locked: false,
      mandatory: false,
      freeViaScholarship: Boolean(freeBoarding),
      reason: null
    });
  }

  if (allowKos) {
    for (const id of ['kos_hemat', 'kos_standar', 'kos_eksklusif']) {
      const costYearly = computeHousingCostYearly(school, id, cityId, { freeBoarding });
      opts.push({
        ...STUDENT_HOUSING_CATALOG[id],
        costYearly,
        locked: false,
        mandatory: false,
        reason: null
      });
    }
  }

  if (!atHomeCity) {
    const canSaudara = repKel >= 55;
    opts.push({
      ...STUDENT_HOUSING_CATALOG.numpang_saudara,
      costYearly: computeHousingCostYearly(school, 'numpang_saudara', cityId, { freeBoarding }),
      locked: !canSaudara,
      mandatory: false,
      freeViaScholarship: Boolean(freeBoarding),
      reason: canSaudara ? null : `Butuh Reputasi Keluarga ≥ 55 (kini ${repKel})`
    });
  }

  return opts;
}

export function getActiveStudentHousing(state) {
  const h = state?.edu?.housing;
  if (!h || !h.active) return null;
  if (!['aktif_sekolah', 'aktif_kuliah', 'cuti_kuliah'].includes(state?.edu?.statusAktif)) return null;
  return h;
}

export function hasActiveStudentHousing(state) {
  const h = getActiveStudentHousing(state);
  return Boolean(h && h.type !== 'rumah_ortu');
}

export function applyStudentHousingOnEnroll(state, school, housingId = null, { freeBoarding = false } = {}) {
  if (!state?.edu || !school || school.isAbroad) {
    if (state?.edu) state.edu.housing = null;
    return null;
  }

  const opts = getHousingOptionsForSchool(state, school, { freeBoarding });
  const chosenId = school.housingMode === 'boarding_mandatory'
    ? 'asrama'
    : (housingId && opts.some((o) => o.id === housingId && !o.locked)
      ? housingId
      : (opts.find((o) => !o.locked)?.id || getDefaultHousingForSchool(state, school)));

  const meta = getHousingMeta(chosenId);
  const targetCityId = resolveSchoolCityId(state, school);
  const atHomeCity = isSchoolAtOriginCity(state, school);
  const yearlyCost = computeHousingCostYearly(school, chosenId, targetCityId, { freeBoarding });

  // Simpan kota asal sebelum pindah merantau
  if (!state.char.originCityId) {
    state.char.originCityId = state.char.cityId;
  }

  if (chosenId !== 'rumah_ortu') {
    if (!atHomeCity) {
      state.char.cityId = targetCityId;
    }
    state.char.livingWithParents = false;
    state.char.livingArrangement = chosenId === 'asrama' ? 'asrama' : 'kos';
    if (!atHomeCity) {
      addHabitSignal(state, 'mandiri', 1);
      state.char.traits = state.char.traits || [];
      if (!state.char.traits.includes('Anak Rantau')) {
        state.char.traits.push('Anak Rantau');
      }
    }
  } else {
    state.char.cityId = state.char.originCityId || state.char.cityId;
    state.char.livingWithParents = getParents(state).length > 0 && state.char.kkStatus !== 'dicoret';
    state.char.livingArrangement = 'orang_tua';
  }

  state.edu.housing = {
    active: true,
    type: chosenId,
    label: meta.label,
    shortLabel: meta.shortLabel,
    cityId: chosenId === 'rumah_ortu' ? (state.char.originCityId || state.char.cityId) : targetCityId,
    originCityId: state.char.originCityId || state.char.cityId,
    costYearly: yearlyCost,
    freeViaScholarship: Boolean(freeBoarding && (chosenId === 'asrama' || chosenId === 'numpang_saudara')),
    isOutOfCity: !atHomeCity
  };

  return state.edu.housing;
}

export function clearStudentHousingOnLeave(state, { returnToOrigin = true } = {}) {
  const h = state?.edu?.housing;
  if (!h) return;
  const age = Number(state?.char?.age || 0);
  const wasOutOfCity = Boolean(h.isOutOfCity);
  const originCity = h.originCityId || state?.char?.originCityId || state?.char?.cityId;

  state.edu.housing = null;

  if (returnToOrigin && age < 18 && originCity && wasOutOfCity) {
    state.char.cityId = originCity;
    if (getParents(state).length > 0 && state.char.kkStatus !== 'dicoret') {
      state.char.livingWithParents = true;
      state.char.livingArrangement = 'orang_tua';
    }
    addLog(state, `Usai menyelesaikan/meninggalkan jenjang sekolah sebelumnya, aku kembali ke kota asal (${getCity(originCity).name}).`);
  }
}

export function changeStudentHousing(state, newHousingId) {
  if (!state?.edu || !['aktif_sekolah', 'aktif_kuliah'].includes(state.edu.statusAktif)) {
    return { ok: false, msg: 'Hanya tersedia saat sedang aktif sekolah atau kuliah.' };
  }
  const school = state.edu.institusi;
  if (!school || school.isAbroad) {
    return { ok: false, msg: 'Tidak tersedia untuk institusi luar negeri.' };
  }
  if (school.housingMode === 'boarding_mandatory') {
    return { ok: false, msg: `${school.name} mewajibkan siswa tinggal di asrama.` };
  }
  const freeBoarding = Boolean(state.edu.housing?.freeViaScholarship || state.edu.beasiswa?.coversBoarding);
  const opts = getHousingOptionsForSchool(state, school, { freeBoarding });
  const chosen = opts.find((o) => o.id === newHousingId);
  if (!chosen) return { ok: false, msg: 'Pilihan tempat tinggal tidak tersedia.' };
  if (chosen.locked) return { ok: false, msg: chosen.reason || 'Pilihan tempat tinggal terkunci.' };

  const prevLabel = state.edu.housing?.label || 'Sebelumnya';
  applyStudentHousingOnEnroll(state, school, newHousingId, { freeBoarding });
  const costTxt = chosen.costYearly > 0 ? `${rp(chosen.costYearly)}/th` : 'Rp 0';
  addLog(state, `Aku pindah tempat tinggal dari ${prevLabel} ke ${chosen.label} (${costTxt}).`, { tone: 'good' });
  return { ok: true, housing: state.edu.housing, msg: `Berhasil pindah ke ${chosen.label} (${costTxt}).` };
}

export function processAnnualStudentHousing(state, closedYear = currentYear(state)) {
  const h = getActiveStudentHousing(state);
  if (!h || h.type === 'rumah_ortu') return { billed: 0, skipped: true };

  const meta = getHousingMeta(h.type);
  const cost = Math.max(0, Math.round(Number(h.costYearly) || 0));
  const age = Number(state?.char?.age || 0);
  const isFree = Boolean(h.freeViaScholarship || ((h.type === 'asrama' || h.type === 'numpang_saudara') && state.edu?.beasiswa?.coversBoarding));

  // Efek suasana & disiplin hunian
  const delta = {};
  if (meta.stressDelta) delta.stres = meta.stressDelta;
  if (meta.happyDelta) delta.kebahagiaan = meta.happyDelta;
  if (meta.healthDelta) delta.kesehatan = meta.healthDelta;
  if (meta.disciplineDelta) delta.disiplin = meta.disciplineDelta;
  if (Object.keys(delta).length) applyStatDelta(state, delta);

  if (h.isOutOfCity) {
    addHabitSignal(state, 'mandiri', 1);
  }

  if (isFree || cost <= 0) {
    return { billed: 0, free: true, type: h.type };
  }

  // Di bawah 18 tahun: orang tua menanggung terlebih dulu jika mampu (jangan menguras kas anak lebih dulu)
  if (age < 18 && state.char.kkStatus !== 'dicoret' && canParentsSupport(state, cost).ok) {
    addLog(state, `Orang tuaku menanggung biaya ${h.shortLabel} tahunan sebesar ${rp(cost)}.`, { tone: 'good' });
    return { billed: 0, coveredByParents: true, amount: cost, type: h.type };
  }

  // Coba bayar dari kas sendiri (atau tarik kekurangan dari rekening bank reguler dewasa)
  const canPaySelf = coverShortfallFromAdultBank(
    state,
    cost,
    `Tarik rekening untuk ${h.shortLabel}`,
    closedYear
  );
  if (canPaySelf) {
    spendMoney(state, 'Pendidikan', `Biaya ${h.shortLabel} tahunan (${getCity(h.cityId).name})`, cost, { mandatory: false, year: closedYear });
    return { billed: cost, paidSelf: cost, type: h.type };
  }

  // Gagal bayar kos eksklusif/standar di tengah jalan -> otomatis turun ke kos hemat bila lebih murah
  if (h.type === 'kos_eksklusif' || h.type === 'kos_standar') {
    const hematCost = computeHousingCostYearly(state.edu.institusi, 'kos_hemat', h.cityId);
    const prevLbl = h.shortLabel;
    h.type = 'kos_hemat';
    h.label = STUDENT_HOUSING_CATALOG.kos_hemat.label;
    h.shortLabel = STUDENT_HOUSING_CATALOG.kos_hemat.shortLabel;
    h.costYearly = hematCost;
    state.char.livingArrangement = 'kos';
    coverShortfallFromAdultBank(state, hematCost, `Tarik rekening untuk ${h.shortLabel}`, closedYear);
    const sp = spendMoney(state, 'Pendidikan', `Biaya pindah & ${h.shortLabel} tahunan`, hematCost, { mandatory: true, year: closedYear });
    addLog(state, `Saldo tidak cukup membayar ${prevLbl} (${rp(cost)}). Aku terpaksa pindah ke Kos Hemat (${rp(hematCost)}/th)${sp.debtAdded > 0 ? `, kekurangan ${rp(sp.debtAdded)} masuk Utang.` : '.'}`, { tone: 'warn' });
    return { billed: hematCost, downgradedTo: 'kos_hemat', debtAdded: sp.debtAdded || 0 };
  }

  // Asrama / kos hemat / numpang saudara -> catat sebagai tagihan wajib tanpa membuat cash minus
  const sp = spendMoney(state, 'Pendidikan', `Biaya ${h.shortLabel} tahunan`, cost, { mandatory: true, year: closedYear });
  if (sp.debtAdded > 0) {
    addLog(state, `Kas tidak cukup membayar ${h.shortLabel} (${rp(cost)}). Kekurangan ${rp(sp.debtAdded)} dicatat ke Utang.`, { tone: 'warn' });
  }
  return { billed: cost, debtAdded: sp.debtAdded || 0, type: h.type };
}

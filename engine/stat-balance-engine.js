// Mesin Terpusat Rebalancing Stat & Tekanan Usia Tahunan (Tahap 2)
// Menghindari circular dependency dengan tidak mengimpor fitness-engine.js atau rules.js.

import {
  AGE_PRESSURE_BANDS,
  ANNUAL_BUDGET_OVERFLOW_MULT,
  ANNUAL_STAT_GAIN_BUDGET,
  BURNOUT_PRESSURE,
  DEBT_PRESSURE,
  DIMINISHING_ZONES,
  HEDONIC_THRESHOLDS,
  REBALANCED_STAT_KEYS,
  SOCIAL_ISOLATION_PRESSURE,
  STRESS_PRESSURE
} from '../data/stat-balance-config.js?v=v45';
import { BUILD_STAGES } from '../data/fitness-data.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';

export function ensureStatBalanceState(state) {
  if (!state || !state.char) return {};
  if (!state.char.annualStatGain || typeof state.char.annualStatGain !== 'object') {
    state.char.annualStatGain = {};
  }
  return state.char.annualStatGain;
}

export function resetAnnualStatGain(state) {
  if (!state || !state.char) return;
  state.char.annualStatGain = {};
}

export function getDiminishingMultiplier(currentVal) {
  const val = Number(currentVal) || 0;
  for (const zone of DIMINISHING_ZONES) {
    if (val >= zone.min && val <= zone.max) return zone.mult;
  }
  return DIMINISHING_ZONES[DIMINISHING_ZONES.length - 1].mult;
}

export function getAnnualStatGainUsed(state, statKey) {
  const tracker = ensureStatBalanceState(state);
  return Math.max(0, Number(tracker[statKey]) || 0);
}

export function recordAnnualStatGain(state, statKey, appliedGain) {
  if (!REBALANCED_STAT_KEYS.has(statKey)) return;
  const gain = Number(appliedGain) || 0;
  if (gain <= 0) return;
  const tracker = ensureStatBalanceState(state);
  tracker[statKey] = Math.max(0, Number(tracker[statKey]) || 0) + gain;
}

/**
 * Terapkan kurva diminishing returns 4 zona dan anggaran pertumbuhan tahunan.
 * - Penurunan (rawDelta < 0) tidak pernah diredam.
 * - Milestone (opts.isMilestone) mem-bypass peredam.
 * - Kenaikan positif (rawDelta >= 1) saat currentVal < 100 selalu minimal +1.
 */
export function applyBalancedStatDelta(state, statKey, currentVal, rawDelta, opts = {}) {
  const raw = Number(rawDelta) || 0;
  if (raw <= 0) return raw;
  if (opts && opts.isMilestone) return raw;
  if (!REBALANCED_STAT_KEYS.has(statKey)) return raw;
  const cur = Number(currentVal) || 0;
  if (cur >= 100) return 0;

  const zoneMult = getDiminishingMultiplier(cur);
  let scaled = Math.max(1, Math.round(raw * zoneMult));

  const budget = ANNUAL_STAT_GAIN_BUDGET[statKey];
  if (typeof budget === 'number' && budget > 0 && !(opts && opts.skipAnnualBudget)) {
    const used = getAnnualStatGainUsed(state, statKey);
    if (used >= budget) {
      scaled = Math.max(1, Math.round(scaled * ANNUAL_BUDGET_OVERFLOW_MULT));
    }
  }

  return scaled;
}

function getAgePressureBand(age) {
  const a = Number(age) || 0;
  for (const band of AGE_PRESSURE_BANDS) {
    if (a >= band.minAge && a <= band.maxAge) return band;
  }
  return null;
}

function recomputeBuildStageWithoutBonus(fitness) {
  if (!fitness || typeof fitness !== 'object') return;
  const s = clamp(Math.round(Number(fitness.strength) || 0), 0, 100);
  const e = clamp(Math.round(Number(fitness.endurance) || 0), 0, 100);
  const score = clamp(Math.round(s * 0.6 + e * 0.4), 0, 100);
  let matched = BUILD_STAGES[0];
  for (const st of BUILD_STAGES) {
    if (score >= st.minScore && score <= st.maxScore) {
      matched = st;
      break;
    }
  }
  const nextStage = BUILD_STAGES[matched.stage + 1] || null;
  let buildProgress = 100;
  if (nextStage) {
    const span = Math.max(1, nextStage.minScore - matched.minScore);
    buildProgress = clamp(Math.round(((score - matched.minScore) / span) * 100), 0, 100);
  }
  fitness.buildStage = matched.stage;
  fitness.buildProgress = buildProgress;
  // PENTING: highestBuildStage sengaja TIDAK diturunkan agar bonus penampilan tidak bisa di-farm ulang.
  if (typeof fitness.highestBuildStage !== 'number' || Number.isNaN(fitness.highestBuildStage)) {
    fitness.highestBuildStage = matched.stage;
  }
}

export function evaluateDebtPressure(state) {
  const fin = state?.finance;
  if (!fin) return { level: 'none', kesehatan: 0, kebahagiaan: 0 };
  const slikCol = Number(fin.slikCol || 1);
  const loans = Array.isArray(fin.loans) ? fin.loans : [];
  const hasIllegalPinjol = loans.some((l) => l && (l.kind === 'pinjol_ilegal' || l.isIllegal));
  const hasOverdueLoan = loans.some((l) => l && (l.overdue || l.menunggak || (Number(l.missedYears) || 0) > 0));
  const totalDebt = Number(fin.debt || 0) + loans.reduce((a, l) => a + Math.max(0, Number(l?.amount ?? l?.balance ?? 0)), 0);
  const annualIncome = Math.max(0, Number(state?.career?.salary || 0) * 12);
  const heavyUnbackedDebt = totalDebt > 0 && Number(fin.cash || 0) < totalDebt * 0.1 && (annualIncome <= 0 || totalDebt > annualIncome * 2.5);

  if (hasIllegalPinjol || slikCol >= 5) {
    return {
      level: 'severe',
      kesehatan: DEBT_PRESSURE.severeHealth,
      kebahagiaan: DEBT_PRESSURE.severeHappiness
    };
  }
  if (hasOverdueLoan || slikCol >= 4 || heavyUnbackedDebt) {
    return {
      level: 'moderate',
      kesehatan: DEBT_PRESSURE.moderateHealth,
      kebahagiaan: DEBT_PRESSURE.moderateHappiness
    };
  }
  return { level: 'none', kesehatan: 0, kebahagiaan: 0 };
}

/**
 * Evaluasi peluruhan tahunan, tekanan usia, stres, burnout, utang, isolasi sosial,
 * hedonic treadmill, dan peluruhan pasif fitness.strength/endurance.
 * Mendukung opts.rng untuk pengujian deterministik.
 */
export function processAnnualStatRebalance(state, opts = {}) {
  if (!state || !state.char || !state.char.stats || !state.char.hidden) {
    return { applied: false };
  }
  ensureStatBalanceState(state);
  const rng = opts.rng || getRng(state);
  const age = Number(state.char.age || 0);
  const closedAge = typeof opts.closedAge === 'number' ? opts.closedAge : Math.max(0, age - 1);
  const stats = state.char.stats;
  const hidden = state.char.hidden;
  const ld = state.char.lastDone || {};
  const ws = state.weeklySchedule || {};
  const fit = state.fitness || null;

  const autoRoutineOn = Boolean(fit?.autoRoutine?.enabled);
  const lastEx = typeof ld.exercise === 'number' ? ld.exercise : age;
  const noEx = Math.max(0, age - lastEx);
  const exercisedRecently = noEx < 2 || autoRoutineOn || (ws.olahraga || 0) >= 5;

  const lastCheck = typeof ld.healthCheck === 'number' ? ld.healthCheck : age;
  const checkedHealthRecently = (age - lastCheck) <= 2;

  const lastGroom = typeof ld.grooming === 'number' ? ld.grooming : -99;
  const groomedRecently = lastGroom >= closedAge;

  const studiedRecently = ['aktif_sekolah', 'aktif_kuliah'].includes(state.edu?.statusAktif)
    || (typeof ld.studyOrRead === 'number' ? ld.studyOrRead : -99) >= closedAge;

  const hadLeisureRecently = (typeof ld.leisure === 'number' ? ld.leisure : -99) >= closedAge
    || (ws.hobi || 0) >= 5;

  const lastSoc = typeof ld.social === 'number' ? ld.social : age;
  const noSoc = Math.max(0, age - lastSoc);

  const traitFx = opts.traitFx || { stressMult: 1.0, crisisStressMult: 1.0, reluctantToAskHelp: false };

  let healthDelta = 0;
  let happyDelta = 0;
  let smartsDelta = 0;
  let lookDelta = 0;
  let fitnessDelta = 0;
  const reasons = [];

  // 1. Tekanan usia bertahap (35-49, 50-64, 65+)
  const ageBand = getAgePressureBand(age);
  if (ageBand) {
    const activeMitigated = exercisedRecently && (ageBand.id === 'lansia' ? checkedHealthRecently : true);
    healthDelta += activeMitigated ? ageBand.healthActive : ageBand.healthPassive;
    lookDelta += groomedRecently ? ageBand.appearanceActive : ageBand.appearancePassive;
    if (!exercisedRecently) {
      fitnessDelta += ageBand.fitnessPassive;
    } else if (ageBand.fitnessActive < 0) {
      fitnessDelta += ageBand.fitnessActive;
    }
    reasons.push(`age_${ageBand.id}`);
  } else if (noEx >= 3 && fit) {
    // Bahkan di bawah 35 tahun, bertahun-tahun pasif mulai meluruhkan kekuatan & ketahanan
    fitnessDelta -= 1;
    reasons.push('fitness_passive');
  }

  // 2. Tekanan stres tinggi (>= 65 / >= 80)
  const stressVal = Number(hidden.stres || 0);
  const stressMult = Number(traitFx.stressMult || 1.0) * (stressVal >= 75 ? Number(traitFx.crisisStressMult || 1.0) : 1.0);
  if (stressVal >= STRESS_PRESSURE.severeThreshold) {
    healthDelta += Math.round(STRESS_PRESSURE.severeHealth * Math.max(0.75, stressMult));
    happyDelta += STRESS_PRESSURE.severeHappiness;
    reasons.push('stress_severe');
  } else if (stressVal >= STRESS_PRESSURE.highThreshold) {
    healthDelta += Math.round(STRESS_PRESSURE.highHealth * Math.max(0.75, stressMult));
    happyDelta += STRESS_PRESSURE.highHappiness;
    reasons.push('stress_high');
  }
  if (traitFx.reluctantToAskHelp && stressVal >= 75) {
    hidden.stres = clamp(stressVal + 2, 0, 100);
  }

  // 3. Burnout aktif
  if (state.char.isBurnout) {
    healthDelta += BURNOUT_PRESSURE.kesehatan;
    happyDelta += BURNOUT_PRESSURE.kebahagiaan;
    lookDelta += BURNOUT_PRESSURE.penampilan;
    fitnessDelta += BURNOUT_PRESSURE.fitness;
    reasons.push('burnout');
  }

  // 4. Tekanan utang / pinjol / SLIK buruk
  const debtP = evaluateDebtPressure(state);
  if (debtP.level !== 'none') {
    healthDelta += debtP.kesehatan;
    happyDelta += debtP.kebahagiaan;
    reasons.push(`debt_${debtP.level}`);
  }

  // 5. Isolasi sosial (usia 10+)
  if (age >= 10 && noSoc >= SOCIAL_ISOLATION_PRESSURE.minYearsNoSocial) {
    happyDelta += SOCIAL_ISOLATION_PRESSURE.kebahagiaan;
    reasons.push('social_isolation');
  }

  // 6. Hedonic treadmill lembut di zona tinggi tanpa perawatan
  if (stats.kebahagiaan > HEDONIC_THRESHOLDS.kebahagiaan && !hadLeisureRecently) {
    happyDelta -= rng.int(1, 2);
    reasons.push('hedonic_happy');
  }
  if (stats.kecerdasan > HEDONIC_THRESHOLDS.kecerdasan && !studiedRecently) {
    smartsDelta -= rng.int(1, 2);
    reasons.push('hedonic_smarts');
  }
  if (stats.penampilan > HEDONIC_THRESHOLDS.penampilan && !groomedRecently) {
    lookDelta -= 2;
    reasons.push('hedonic_look');
  }

  // 7. Penalti penyakit aktif (berbobot tingkat keparahan & status pengobatan) & fluktuasi alami kesehatan
  const illnesses = Array.isArray(state.char.illnesses) ? state.char.illnesses : [];
  let illnessPenalty = 0;
  for (const ill of illnesses) {
    if (!ill) continue;
    const sev = typeof ill === 'object' ? (ill.severity || 'ringan') : 'ringan';
    const treated = typeof ill === 'object' ? Boolean(ill.treated) : false;
    if (sev === 'berat') illnessPenalty += treated ? -5 : -8;
    else if (sev === 'sedang') illnessPenalty += treated ? -3 : -5;
    else illnessPenalty += treated ? -2 : -3;
  }
  const jitter = rng.int(-2, 2);
  healthDelta += illnessPenalty + jitter;

  // Terapkan langsung (negatif tetap jujur tanpa peredam buatan)
  stats.kesehatan = clamp(stats.kesehatan + healthDelta, 0, 100);
  stats.kebahagiaan = clamp(stats.kebahagiaan + happyDelta, 0, 100);
  stats.kecerdasan = clamp(stats.kecerdasan + smartsDelta, 0, 100);
  stats.penampilan = clamp(stats.penampilan + lookDelta, 0, 100);

  // 8. Peluruhan pasif kebugaran (strength & endurance) + sinkronisasi buildStage (highestBuildStage terkunci)
  let actualFitnessDrop = 0;
  const prevBuildStage = fit ? (Number(fit.buildStage) || 0) : 0;
  if (fit && fitnessDelta < 0) {
    const oldStr = Number(fit.strength) || 0;
    const oldEnd = Number(fit.endurance) || 0;
    fit.strength = clamp(oldStr + fitnessDelta, 10, 100);
    fit.endurance = clamp(oldEnd + fitnessDelta, 10, 100);
    actualFitnessDrop = Math.min(fit.strength - oldStr, fit.endurance - oldEnd);
    recomputeBuildStageWithoutBonus(fit);
  }

  return {
    applied: true,
    reasons,
    deltas: {
      kesehatan: healthDelta,
      kebahagiaan: happyDelta,
      kecerdasan: smartsDelta,
      penampilan: lookDelta,
      fitness: actualFitnessDrop
    },
    buildStageDropped: Boolean(fit && fit.buildStage < prevBuildStage),
    exercisedRecently,
    checkedHealthRecently,
    debtLevel: debtP.level
  };
}

// Mesin Kebugaran Mandiri (Tahap 1 — Batch 1A)
// Backward-compatible dengan save lama, sinkron dengan stat existing, anti-minus, dan Mode Modern Abadi (Umur).

import { eraCost, rp } from '../data/eras.js?v=v45';
import { getAbroadEconomyProfile } from '../data/abroad-jobs-data.js?v=v45';
import {
  AUTO_ROUTINE_FOCUSES,
  BUILD_STAGES,
  FITNESS_CONSTANTS,
  FITNESS_EXERCISES,
  FITNESS_LOCATIONS,
  GYM_MEMBERSHIP_TIERS,
  LOAD_LEVELS,
  getBuildStageMeta,
  getFitnessExerciseById,
  getFitnessLocationById,
  getGymTierMeta,
  getLoadLevelMeta
} from '../data/fitness-data.js?v=v45';
import {
  CLUB_RANK_TIERS,
  FITNESS_B1B_CONSTANTS,
  HOME_EQUIPMENT_CATALOG,
  OUTDOOR_ACTIVITIES,
  SPORTS_CLUB_CATALOG,
  getClubRankMeta,
  getHomeEquipmentById,
  getOutdoorActivityById,
  getSportsClubById
} from '../data/fitness-shop-clubs-data.js?v=v45';
import { clamp, clampFloat, getRng } from './rng.js?v=v45';
import { addLog, pickVariedTemplate } from './journal.js?v=v45';
import { applyStatDelta, canParentsSupport, currentYear, getParents, isInPrison } from './rules.js?v=v45';
import {
  addIncome,
  getAvailablePaymentMethods,
  isLivingWithParents,
  spendLiquidMoney
} from './finance-engine.js?v=v45';
import { isCharacterAbroad } from './abroad-engine.js?v=v45';
import { markActivityDone } from './lifestyle-decay.js?v=v45';
import { getWeeklySummary } from './schedule-engine.js?v=v45';

function ensureCharSkills(state) {
  if (!state.char.skills) {
    state.char.skills = {
      jogging: 0,
      gym: 0,
      meditation: 0,
      gardening: 0,
      martial: {},
      instruments: {},
      cooking: {},
      otherCourses: {}
    };
  }
  if (typeof state.char.skills.gym !== 'number') state.char.skills.gym = 0;
  if (typeof state.char.skills.jogging !== 'number') state.char.skills.jogging = 0;
  return state.char.skills;
}

export function computeBuildFromStats(strength, endurance) {
  const s = clamp(Math.round(Number(strength) || 0), 0, 100);
  const e = clamp(Math.round(Number(endurance) || 0), 0, 100);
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
  return {
    score,
    buildStage: matched.stage,
    stageMeta: matched,
    nextStageMeta: nextStage,
    buildProgress
  };
}

export function ensureFitnessState(state) {
  if (!state || !state.char) return null;
  const sk = ensureCharSkills(state);
  const derivedStr = clamp(Math.round(Math.max(10, (Number(sk.gym) || 0) * 0.85 + 8)), 0, 100);
  const derivedEnd = clamp(Math.round(Math.max(10, (Number(sk.jogging) || 0) * 0.85 + 8)), 0, 100);

  if (!state.fitness || typeof state.fitness !== 'object') {
    const build = computeBuildFromStats(derivedStr, derivedEnd);
    state.fitness = {
      strength: derivedStr,
      endurance: derivedEnd,
      buildStage: build.buildStage,
      highestBuildStage: build.buildStage,
      buildProgress: build.buildProgress,
      fueled: false,
      gymMembership: {
        active: false,
        tier: null,
        locationKey: 'gym',
        costYearly: 0
      },
      autoRoutine: {
        enabled: false,
        focus: 'seimbang'
      },
      yearlyQuota: {
        strengthUsed: 0,
        strengthMax: FITNESS_CONSTANTS.STRENGTH_QUOTA_MAX,
        enduranceUsed: 0,
        enduranceMax: FITNESS_CONSTANTS.ENDURANCE_QUOTA_MAX
      },
      personalBests: {},
      homeEquipment: [],
      askParentCooldownYear: null,
      parentAskTracker: {
        age: Number(state.char?.age || 0),
        attempts: 0,
        approved: 0
      },
      clubs: {},
      activeClubId: null,
      activeClubLastPaidAge: null,
      clubQuota: {
        used: 0,
        max: FITNESS_B1B_CONSTANTS.CLUB_QUOTA_MAX
      },
      outdoorQuota: {
        used: 0,
        max: FITNESS_B1B_CONSTANTS.OUTDOOR_QUOTA_MAX
      },
      outdoorBestStreak: 0,
      outdoorBestStreakAge: null,
      outdoorBestDistance: 0,
      outdoorBestDistanceAge: null,
      completedSessionTokens: [],
      totalSessions: 0,
      lastAutoSummary: null
    };
    return state.fitness;
  }

  const f = state.fitness;
  if (typeof f.strength !== 'number' || Number.isNaN(f.strength)) f.strength = derivedStr;
  if (typeof f.endurance !== 'number' || Number.isNaN(f.endurance)) f.endurance = derivedEnd;

  // Selaraskan jika save baru/SMA punya skills.gym atau skills.jogging lebih tinggi sebelum sesi pertama
  if ((Number(f.totalSessions) || 0) === 0) {
    f.strength = clamp(Math.max(f.strength, derivedStr), 0, 100);
    f.endurance = clamp(Math.max(f.endurance, derivedEnd), 0, 100);
  } else {
    f.strength = clamp(Math.round(f.strength), 0, 100);
    f.endurance = clamp(Math.round(f.endurance), 0, 100);
  }

  const build = computeBuildFromStats(f.strength, f.endurance);
  f.buildStage = build.buildStage;
  f.buildProgress = build.buildProgress;
  if (typeof f.highestBuildStage !== 'number' || Number.isNaN(f.highestBuildStage)) {
    f.highestBuildStage = f.buildStage;
  } else {
    f.highestBuildStage = Math.max(f.highestBuildStage, f.buildStage);
  }

  if (typeof f.fueled !== 'boolean') f.fueled = false;

  if (!f.gymMembership || typeof f.gymMembership !== 'object') {
    f.gymMembership = { active: false, tier: null, locationKey: 'gym', costYearly: 0 };
  }
  f.gymMembership.active = Boolean(f.gymMembership.active);
  if (!f.gymMembership.locationKey) f.gymMembership.locationKey = 'gym';
  if (typeof f.gymMembership.costYearly !== 'number') f.gymMembership.costYearly = 0;

  if (!f.autoRoutine || typeof f.autoRoutine !== 'object') {
    f.autoRoutine = { enabled: false, focus: 'seimbang' };
  }
  f.autoRoutine.enabled = Boolean(f.autoRoutine.enabled);
  if (!AUTO_ROUTINE_FOCUSES.some((x) => x.id === f.autoRoutine.focus)) {
    f.autoRoutine.focus = 'seimbang';
  }

  if (!f.yearlyQuota || typeof f.yearlyQuota !== 'object') {
    f.yearlyQuota = {
      strengthUsed: 0,
      strengthMax: FITNESS_CONSTANTS.STRENGTH_QUOTA_MAX,
      enduranceUsed: 0,
      enduranceMax: FITNESS_CONSTANTS.ENDURANCE_QUOTA_MAX
    };
  }
  f.yearlyQuota.strengthMax = FITNESS_CONSTANTS.STRENGTH_QUOTA_MAX;
  f.yearlyQuota.enduranceMax = FITNESS_CONSTANTS.ENDURANCE_QUOTA_MAX;
  f.yearlyQuota.strengthUsed = clamp(Math.round(Number(f.yearlyQuota.strengthUsed) || 0), 0, f.yearlyQuota.strengthMax);
  f.yearlyQuota.enduranceUsed = clamp(Math.round(Number(f.yearlyQuota.enduranceUsed) || 0), 0, f.yearlyQuota.enduranceMax);

  if (!f.personalBests || typeof f.personalBests !== 'object') f.personalBests = {};
  if (!Array.isArray(f.homeEquipment)) f.homeEquipment = [];
  if (f.askParentCooldownYear === undefined) f.askParentCooldownYear = null;
  const curAge = Number(state.char?.age || 0);
  if (!f.parentAskTracker || typeof f.parentAskTracker !== 'object') {
    f.parentAskTracker = { age: curAge, attempts: 0, approved: 0 };
  } else {
    if (typeof f.parentAskTracker.age !== 'number') f.parentAskTracker.age = curAge;
    f.parentAskTracker.attempts = Math.max(0, Math.round(Number(f.parentAskTracker.attempts) || 0));
    f.parentAskTracker.approved = Math.max(0, Math.round(Number(f.parentAskTracker.approved) || 0));
  }
  if (!f.clubs || typeof f.clubs !== 'object') f.clubs = {};
  if (f.activeClubId === undefined) f.activeClubId = null;
  if (f.activeClubId && !getSportsClubById(f.activeClubId)) f.activeClubId = null;
  if (f.activeClubLastPaidAge === undefined) f.activeClubLastPaidAge = null;
  if (!f.clubQuota || typeof f.clubQuota !== 'object') {
    f.clubQuota = { used: 0, max: FITNESS_B1B_CONSTANTS.CLUB_QUOTA_MAX };
  }
  f.clubQuota.max = FITNESS_B1B_CONSTANTS.CLUB_QUOTA_MAX;
  f.clubQuota.used = clamp(Math.round(Number(f.clubQuota.used) || 0), 0, f.clubQuota.max);

  if (!f.outdoorQuota || typeof f.outdoorQuota !== 'object') {
    f.outdoorQuota = { used: 0, max: FITNESS_B1B_CONSTANTS.OUTDOOR_QUOTA_MAX };
  }
  f.outdoorQuota.max = FITNESS_B1B_CONSTANTS.OUTDOOR_QUOTA_MAX;
  f.outdoorQuota.used = clamp(Math.round(Number(f.outdoorQuota.used) || 0), 0, f.outdoorQuota.max);
  if (typeof f.outdoorBestStreak !== 'number' || Number.isNaN(f.outdoorBestStreak)) f.outdoorBestStreak = 0;
  if (f.outdoorBestStreakAge === undefined) f.outdoorBestStreakAge = null;
  if (typeof f.outdoorBestDistance !== 'number' || Number.isNaN(f.outdoorBestDistance)) f.outdoorBestDistance = 0;
  if (f.outdoorBestDistanceAge === undefined) f.outdoorBestDistanceAge = null;

  if (!Array.isArray(f.completedSessionTokens)) f.completedSessionTokens = [];
  if (typeof f.totalSessions !== 'number') f.totalSessions = 0;

  // Migrasi save lama: gabungkan skills.martial.silat -> skills.martial.pencak_silat
  const martialMap = state?.char?.skills?.martial;
  if (martialMap && typeof martialMap === 'object' && Number(martialMap.silat) > 0) {
    martialMap.pencak_silat = clamp(Math.max(Number(martialMap.pencak_silat) || 0, Number(martialMap.silat) || 0), 0, 100);
    delete martialMap.silat;
  }

  return f;
}

export function getFitnessAccessContext(state) {
  const age = Number(state?.char?.age || 0);
  const inPrison = isInPrison(state);
  const abroad = isCharacterAbroad(state);
  const country = state?.char?.country || 'Indonesia';
  const costMult = abroad
    ? Math.max(0.45, Number(getAbroadEconomyProfile(country)?.livingCostMult) || 1.6)
    : 1;
  const unlocked = age >= FITNESS_CONSTANTS.MIN_AGE;
  const isChild = age >= FITNESS_CONSTANTS.MIN_AGE && age <= FITNESS_CONSTANTS.CHILD_MAX_AGE;
  const canUseGym = !inPrison && age >= FITNESS_CONSTANTS.GYM_MIN_AGE;
  const canHireCoach = !inPrison && age >= FITNESS_CONSTANTS.COACH_MIN_AGE;
  const freeHomeFuel = !inPrison && isLivingWithParents(state);
  const canBuyFuel = !inPrison && unlocked;
  const allowedLocationIds = inPrison
    ? ['lapas']
    : isChild
      ? ['taman', 'rumah']
      : ['taman', 'rumah', 'gym'];

  return {
    age,
    inPrison,
    abroad,
    country,
    costMult,
    unlocked,
    isChild,
    canUseGym,
    canHireCoach,
    freeHomeFuel,
    canBuyFuel,
    allowedLocationIds
  };
}

export function getScaledFitnessCost(state, baseCost) {
  const raw = Math.max(0, Number(baseCost) || 0);
  if (raw === 0) return 0;
  const year = currentYear(state);
  const ctx = getFitnessAccessContext(state);
  return Math.max(1000, Math.round(eraCost(raw, year) * ctx.costMult));
}

export function getCoachSessionCost(state) {
  return getScaledFitnessCost(state, FITNESS_CONSTANTS.COACH_BASE_COST);
}

export function getFuelRefillCost(state) {
  const ctx = getFitnessAccessContext(state);
  if (ctx.freeHomeFuel) return 0;
  return getScaledFitnessCost(state, FITNESS_CONSTANTS.FUEL_BASE_COST);
}

export function getGymTierCost(state, tierId = 'standar') {
  const tier = getGymTierMeta(tierId);
  return getScaledFitnessCost(state, tier.baseCostYearly);
}

export function canAffordAmount(state, amount) {
  const need = Math.max(0, Math.round(Number(amount) || 0));
  if (need === 0) return true;
  const methods = getAvailablePaymentMethods(state, need);
  return methods.some((m) => m.affordable);
}

export function canAffordCoach(state) {
  const ctx = getFitnessAccessContext(state);
  if (!ctx.canHireCoach) {
    return {
      ok: false,
      cost: 0,
      msg: ctx.inPrison ? 'Pelatih tidak tersedia di lapas.' : `Pelatih terbuka mulai usia ${FITNESS_CONSTANTS.COACH_MIN_AGE} th.`
    };
  }
  const cost = getCoachSessionCost(state);
  if (!canAffordAmount(state, cost)) {
    return {
      ok: false,
      cost,
      msg: `Saldo belum cukup untuk sewa pelatih (${rp(cost)}).`
    };
  }
  return { ok: true, cost };
}

export function getRemainingFitnessQuotas(state) {
  const f = ensureFitnessState(state);
  if (!f) return { strengthLeft: 0, enduranceLeft: 0, strengthMax: 3, enduranceMax: 1 };
  return {
    strengthUsed: f.yearlyQuota.strengthUsed,
    strengthMax: f.yearlyQuota.strengthMax,
    strengthLeft: Math.max(0, f.yearlyQuota.strengthMax - f.yearlyQuota.strengthUsed),
    enduranceUsed: f.yearlyQuota.enduranceUsed,
    enduranceMax: f.yearlyQuota.enduranceMax,
    enduranceLeft: Math.max(0, f.yearlyQuota.enduranceMax - f.yearlyQuota.enduranceUsed)
  };
}

export function getAvailableLocations(state) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (ctx.inPrison) {
    return [getFitnessLocationById('lapas')].map((loc) => ({
      ...loc,
      locked: false,
      lockReason: null,
      active: true
    }));
  }
  return FITNESS_LOCATIONS.filter((l) => !l.prisonOnly).map((loc) => {
    let locked = false;
    let lockReason = null;
    if (ctx.age < loc.minAge) {
      locked = true;
      lockReason = `Min ${loc.minAge} th`;
    } else if (loc.requiresMembership && !f?.gymMembership?.active) {
      locked = true;
      lockReason = 'Daftar dulu';
    }
    return {
      ...loc,
      locked,
      lockReason
    };
  });
}

export function computeExerciseTargetValue(state, exercise, loadPct = 100) {
  const f = ensureFitnessState(state);
  const statVal = exercise.category === 'kekuatan' ? (f?.strength ?? 10) : (f?.endurance ?? 10);
  const ratio = clampFloat(statVal / 100, 0, 1);
  const baseScaled = exercise.basePb + (exercise.maxPb - exercise.basePb) * Math.pow(ratio, 0.92);
  const pb = f?.personalBests?.[exercise.id]?.value || 0;
  const anchor = Math.max(baseScaled, pb * 0.96);
  const loadMeta = getLoadLevelMeta(loadPct);
  const raw = anchor * loadMeta.pbMult;
  return exercise.unit === 'km'
    ? Math.max(1, Math.round(raw * 10) / 10)
    : Math.max(1, Math.round(raw));
}

export function hasHomeEquipment(state, equipmentId) {
  const f = ensureFitnessState(state);
  return Boolean(f && Array.isArray(f.homeEquipment) && f.homeEquipment.includes(equipmentId));
}

export function getHomeEquipmentBonuses(state) {
  const f = ensureFitnessState(state);
  const ownedIds = Array.isArray(f?.homeEquipment) ? f.homeEquipment : [];
  let homeAllBonus = 0;
  let homeStrengthBonus = 0;
  let homeEnduranceBonus = 0;
  let hasAssistBand = false;
  let hasWeightBelt = false;
  const ownedItems = [];

  for (const id of ownedIds) {
    const item = getHomeEquipmentById(id);
    if (!item) continue;
    ownedItems.push(item);
    if (item.homeAllBonus) homeAllBonus += item.homeAllBonus;
    if (item.homeStrengthBonus) homeStrengthBonus += item.homeStrengthBonus;
    if (item.homeEnduranceBonus) homeEnduranceBonus += item.homeEnduranceBonus;
    if (item.unlocksHomeAssistLoad) hasAssistBand = true;
    if (item.unlocksCalisthenicsOverload) hasWeightBelt = true;
  }

  return {
    ownedIds,
    ownedItems,
    homeAllBonus,
    homeStrengthBonus,
    homeEnduranceBonus,
    hasAssistBand,
    hasWeightBelt
  };
}

export function getAvailableLoadLevelsForExercise(state, exercise) {
  const bonuses = getHomeEquipmentBonuses(state);
  const isHome = exercise?.locationId === 'rumah';
  const isCalisthenics = exercise?.unit === 'rep';

  return LOAD_LEVELS.map((lvl) => {
    let locked = false;
    let lockReason = null;
    let extraZoneBonus = 0;

    if (lvl.pct === 80 && isHome) {
      if (!bonuses.hasAssistBand) {
        locked = true;
        lockReason = 'Butuh Pita Elastis';
      } else {
        extraZoneBonus = 0.15;
      }
    }
    if (lvl.pct === 120 && isCalisthenics) {
      if (!bonuses.hasWeightBelt) {
        locked = true;
        lockReason = 'Butuh Sabuk Pemberat';
      }
    }

    return {
      ...lvl,
      locked,
      lockReason,
      extraZoneBonus
    };
  });
}

export function getAvailableFitnessExercises(state, locationId, category = null, opts = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  const effLoc = ctx.inPrison ? 'lapas' : (ctx.allowedLocationIds.includes(locationId) ? locationId : 'taman');
  const includeLockedByEquipment = Boolean(opts.includeLockedByEquipment);

  return FITNESS_EXERCISES.filter((ex) => {
    if (ex.locationId !== effLoc) return false;
    if (category && ex.category !== category) return false;
    if (ctx.age < ex.minAge) return false;
    if (ctx.isChild && !ex.childSafe) return false;
    const lockedByEq = Boolean(ex.requiredEquipmentId && !hasHomeEquipment(state, ex.requiredEquipmentId));
    if (lockedByEq && !includeLockedByEquipment) return false;
    return true;
  }).map((ex) => {
    const pb = f?.personalBests?.[ex.id] || null;
    const reqEq = ex.requiredEquipmentId ? getHomeEquipmentById(ex.requiredEquipmentId) : null;
    const lockedByEquipment = Boolean(ex.requiredEquipmentId && !hasHomeEquipment(state, ex.requiredEquipmentId));
    return {
      ...ex,
      displayName: (ctx.isChild && ex.childLabel) ? ex.childLabel : ex.name,
      pb,
      targetStandar: computeExerciseTargetValue(state, ex, 100),
      lockedByEquipment,
      requiredEquipmentName: reqEq ? reqEq.name : null
    };
  });
}

export function refillFitnessFuel(state) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (!ctx.unlocked) {
    return { ok: false, msg: `Menu Olahraga terbuka mulai usia ${FITNESS_CONSTANTS.MIN_AGE} th.` };
  }
  if (ctx.inPrison) {
    return { ok: false, msg: 'Pembelian nutrisi tambahan tidak tersedia selama di lapas.' };
  }
  if (f.fueled) {
    return { ok: false, msg: 'Asupan nutrisi tahun ini sudah terpenuhi.' };
  }

  const cost = getFuelRefillCost(state);
  if (cost > 0) {
    const pay = spendLiquidMoney(state, 'Gaya Hidup', 'Asupan Nutrisi Olahraga', cost, { mandatory: false });
    if (!pay.ok) {
      return { ok: false, msg: pay.msg || `Saldo tidak cukup (${rp(cost)}).` };
    }
  }

  f.fueled = true;
  applyStatDelta(state, { kesehatan: 1 });
  const srcNote = cost === 0 ? 'dari makanan bergizi di rumah' : `dengan biaya ${rp(cost)}`;
  addLog(state, `Aku menata asupan nutrisi olahraga ${srcNote}. Efektivitas latihan meningkat sepanjang tahun ini.`, { tone: 'good' });
  return {
    ok: true,
    cost,
    msg: cost === 0 ? 'Nutrisi terpenuhi gratis di rumah (+15% efektivitas).' : `Nutrisi terpenuhi (${rp(cost)}, +15% efektivitas).`
  };
}

export function subscribeGymMembership(state, tierId = 'standar') {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (ctx.inPrison) {
    return { ok: false, msg: 'Keanggotaan Pusat Kebugaran tidak dapat didaftarkan saat di lapas.' };
  }
  if (!ctx.canUseGym) {
    return { ok: false, msg: `Pusat Kebugaran baru terbuka mulai usia ${FITNESS_CONSTANTS.GYM_MIN_AGE} th.` };
  }
  const tier = getGymTierMeta(tierId);
  if (f.gymMembership.active && f.gymMembership.tier === tier.id) {
    return { ok: false, msg: `${tier.name} sudah aktif.` };
  }

  const cost = getGymTierCost(state, tier.id);
  const pay = spendLiquidMoney(state, 'Gaya Hidup', `Daftar ${tier.name} Pusat Kebugaran`, cost, { mandatory: false });
  if (!pay.ok) {
    return { ok: false, msg: pay.msg || `Saldo tidak cukup untuk mendaftar (${rp(cost)}).` };
  }

  f.gymMembership = {
    active: true,
    tier: tier.id,
    locationKey: 'gym',
    costYearly: cost
  };
  addLog(state, `Aku resmi mendaftar ${tier.name} Pusat Kebugaran (${rp(cost)} per tahun).`, { tone: 'good' });
  return {
    ok: true,
    cost,
    tier,
    msg: `${tier.name} aktif (${rp(cost)}).`
  };
}

export function cancelGymMembership(state) {
  const f = ensureFitnessState(state);
  if (!f.gymMembership.active) {
    return { ok: false, msg: 'Tidak ada keanggotaan Pusat Kebugaran yang aktif.' };
  }
  f.gymMembership.active = false;
  f.gymMembership.tier = null;
  f.gymMembership.costYearly = 0;
  addLog(state, 'Aku menghentikan keanggotaan Pusat Kebugaran.');
  return { ok: true, msg: 'Keanggotaan Pusat Kebugaran dinonaktifkan.' };
}

export function setAutoFitnessRoutine(state, { enabled, focus } = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (!ctx.unlocked) {
    return { ok: false, msg: `Latihan Rutin terbuka mulai usia ${FITNESS_CONSTANTS.MIN_AGE} th.` };
  }
  if (typeof enabled === 'boolean') f.autoRoutine.enabled = enabled;
  if (focus && AUTO_ROUTINE_FOCUSES.some((x) => x.id === focus)) {
    f.autoRoutine.focus = focus;
  }
  const focusLabel = AUTO_ROUTINE_FOCUSES.find((x) => x.id === f.autoRoutine.focus)?.label || 'Seimbang';
  return {
    ok: true,
    autoRoutine: { ...f.autoRoutine },
    msg: f.autoRoutine.enabled
      ? `Latihan Rutin aktif (Fokus ${focusLabel}).`
      : 'Latihan Rutin dinonaktifkan.'
  };
}

function applyBuildStageUpdateAndAppearanceBonus(state, f) {
  const prevStage = f.buildStage;
  const prevHighest = typeof f.highestBuildStage === 'number' ? f.highestBuildStage : prevStage;
  const build = computeBuildFromStats(f.strength, f.endurance);
  f.buildStage = build.buildStage;
  f.buildProgress = build.buildProgress;

  let appearanceBonus = 0;
  let newBuildUnlocked = null;
  if (f.buildStage > prevHighest) {
    for (let st = prevHighest + 1; st <= f.buildStage; st++) {
      appearanceBonus += getBuildStageMeta(st).appearanceBonus || 0;
    }
    f.highestBuildStage = f.buildStage;
    newBuildUnlocked = build.stageMeta;
  }

  return {
    build,
    stageChanged: f.buildStage !== prevStage,
    appearanceBonus,
    newBuildUnlocked
  };
}

export function completeFitnessSession(state, payload = {}, opts = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (!f || !ctx.unlocked) {
    return { ok: false, msg: `Olahraga terbuka mulai usia ${FITNESS_CONSTANTS.MIN_AGE} th.` };
  }

  // Pengaman anti double-reward berbasis token sesi
  const token = payload.sessionToken ? String(payload.sessionToken) : null;
  if (token && f.completedSessionTokens.includes(token)) {
    return { ok: false, duplicate: true, msg: 'Sesi latihan ini sudah diproses sebelumnya.' };
  }

  const ex = getFitnessExerciseById(payload.exerciseId);
  if (!ex) {
    return { ok: false, msg: 'Jenis latihan tidak ditemukan.' };
  }

  if (ctx.inPrison && ex.locationId !== 'lapas') {
    return { ok: false, msg: 'Selama di lapas, latihan hanya tersedia di Halaman Lapas.' };
  }
  if (!ctx.inPrison && ex.locationId === 'lapas') {
    return { ok: false, msg: 'Latihan Halaman Lapas hanya untuk masa tahanan.' };
  }
  if (ctx.age < ex.minAge || (ctx.isChild && !ex.childSafe)) {
    return { ok: false, msg: `Latihan ${ex.name} belum tersedia di usia ${ctx.age} th.` };
  }
  if (ex.requiredEquipmentId && !hasHomeEquipment(state, ex.requiredEquipmentId)) {
    const reqEq = getHomeEquipmentById(ex.requiredEquipmentId);
    return { ok: false, msg: `Latihan ${ex.name} di Rumah membutuhkan ${reqEq?.name || 'perlengkapan rumah'}.` };
  }
  if (ex.locationId === 'gym') {
    if (!ctx.canUseGym) {
      return { ok: false, msg: `Pusat Kebugaran terbuka mulai usia ${FITNESS_CONSTANTS.GYM_MIN_AGE} th.` };
    }
    if (!f.gymMembership.active) {
      return { ok: false, msg: 'Daftar keanggotaan Pusat Kebugaran terlebih dahulu.' };
    }
  }

  const reqLoadPct = Number(payload.loadPct ?? 100);
  const loadLevels = getAvailableLoadLevelsForExercise(state, ex);
  const chosenLoad = loadLevels.find((l) => l.pct === reqLoadPct) || loadLevels.find((l) => l.pct === 100);
  if (chosenLoad?.locked) {
    return { ok: false, msg: `Beban ${chosenLoad.label} terkunci (${chosenLoad.lockReason}).` };
  }

  const isStrength = ex.category === 'kekuatan';
  if (isStrength && f.yearlyQuota.strengthUsed >= f.yearlyQuota.strengthMax) {
    return { ok: false, msg: 'Kuota latihan Kekuatan tahun ini sudah habis.' };
  }
  if (!isStrength && f.yearlyQuota.enduranceUsed >= f.yearlyQuota.enduranceMax) {
    return { ok: false, msg: 'Kuota latihan Ketahanan tahun ini sudah habis.' };
  }

  // Transaksi Pelatih Atomik: potong saldo tepat saat sesi diselesaikan (manual atau Lewati)
  const wantCoach = Boolean(payload.useCoach);
  let coachCost = 0;
  let coachUsed = false;
  if (wantCoach) {
    if (!ctx.canHireCoach) {
      return {
        ok: false,
        msg: ctx.inPrison ? 'Sewa Pelatih tidak tersedia di lapas.' : `Sewa Pelatih terbuka mulai usia ${FITNESS_CONSTANTS.COACH_MIN_AGE} th.`
      };
    }
    coachCost = getCoachSessionCost(state);
    const payCoach = spendLiquidMoney(state, 'Gaya Hidup', `Pelatih Olahraga (${ex.name})`, coachCost, { mandatory: false });
    if (!payCoach.ok) {
      return { ok: false, msg: payCoach.msg || `Saldo tidak cukup untuk biaya pelatih (${rp(coachCost)}).` };
    }
    coachUsed = true;
  }

  const rng = opts.rng || getRng(state);
  const mode = payload.mode === 'skip' ? 'skip' : 'manual';
  const perfScore = mode === 'skip'
    ? 75
    : clamp(Math.round(Number(payload.performanceScore ?? 80)), 0, 100);
  const loadMeta = getLoadLevelMeta(chosenLoad?.pct ?? 100);

  const locMeta = getFitnessLocationById(ex.locationId);
  const gymTier = ex.locationId === 'gym' ? getGymTierMeta(f.gymMembership.tier) : null;
  let locMult = gymTier ? gymTier.progressMult : (locMeta.progressMult || 1.0);
  let homeEquipmentBonus = 0;
  if (ex.locationId === 'rumah') {
    const eqBonus = getHomeEquipmentBonuses(state);
    homeEquipmentBonus = eqBonus.homeAllBonus + (isStrength ? eqBonus.homeStrengthBonus : eqBonus.homeEnduranceBonus);
    locMult = locMult * (1 + homeEquipmentBonus);
  }
  const extraStressRelief = gymTier ? (gymTier.extraStressRelief || 0) : 0;
  const fuelMult = f.fueled ? FITNESS_CONSTANTS.FUEL_BONUS_MULT : 1.0;
  const coachMult = coachUsed ? FITNESS_CONSTANTS.COACH_BONUS_MULT : 1.0;

  // Efektivitas manual vs Lewati (~75%)
  const perfFactor = mode === 'skip'
    ? FITNESS_CONSTANTS.SKIP_EFFICIENCY
    : clampFloat(0.45 + (perfScore / 100) * 0.65, 0.45, 1.1);

  const totalMult = perfFactor * locMult * fuelMult * coachMult * loadMeta.mult;

  let strengthDelta = 0;
  let enduranceDelta = 0;
  let gymSkillDelta = 0;
  let jogSkillDelta = 0;
  let healthDelta = 0;
  let athDelta = 0;
  let discDelta = 0;
  let stressDelta = 0;

  const sk = ensureCharSkills(state);
  if (isStrength) {
    strengthDelta = clamp(Math.round(5.2 * totalMult), 1, 11);
    gymSkillDelta = clamp(Math.round(4.2 * totalMult), 1, 9);
    healthDelta = clamp(Math.round(2.4 * perfFactor), 1, 4);
    athDelta = clamp(Math.round(2.8 * perfFactor), 1, 5);
    discDelta = perfFactor >= 0.7 ? 2 : 1;
    stressDelta = -(clamp(Math.round(2.3 * perfFactor), 1, 4)) + extraStressRelief;
    f.strength = clamp(f.strength + strengthDelta, 0, 100);
    sk.gym = clamp((Number(sk.gym) || 0) + gymSkillDelta, 0, 100);
    f.yearlyQuota.strengthUsed = clamp(f.yearlyQuota.strengthUsed + 1, 0, f.yearlyQuota.strengthMax);
  } else {
    enduranceDelta = clamp(Math.round(6.4 * totalMult), 1, 12);
    jogSkillDelta = clamp(Math.round(5.2 * totalMult), 1, 10);
    healthDelta = clamp(Math.round(3.3 * perfFactor), 1, 5);
    athDelta = clamp(Math.round(3.0 * perfFactor), 1, 5);
    discDelta = perfFactor >= 0.7 ? 2 : 1;
    stressDelta = -(clamp(Math.round(3.1 * perfFactor), 1, 5)) + extraStressRelief;
    f.endurance = clamp(f.endurance + enduranceDelta, 0, 100);
    sk.jogging = clamp((Number(sk.jogging) || 0) + jogSkillDelta, 0, 100);
    f.yearlyQuota.enduranceUsed = clamp(f.yearlyQuota.enduranceUsed + 1, 0, f.yearlyQuota.enduranceMax);
  }

  const buildUpdate = applyBuildStageUpdateAndAppearanceBonus(state, f);

  applyStatDelta(state, {
    kesehatan: healthDelta,
    penampilan: buildUpdate.appearanceBonus,
    atletisme: athDelta,
    disiplin: discDelta,
    stres: stressDelta
  });

  state.char.habits = state.char.habits || {};
  state.char.habits.olahraga = (Number(state.char.habits.olahraga) || 0) + 1;
  if (state.char.habits.olahraga >= 3 && Array.isArray(state.char.traits) && !state.char.traits.includes('Bugar')) {
    state.char.traits.push('Bugar');
  }
  markActivityDone(state, 'exercise');
  f.lastActiveYear = ctx.age;
  f.sessionsThisYear = (Number(f.sessionsThisYear) || 0) + 1;

  // Hitung nilai capaian sesi & perbarui Rekor Pribadi (mencatat Umur, tanpa tahun kalender)
  const targetVal = computeExerciseTargetValue(state, ex, loadMeta.pct);
  const jitter = mode === 'skip' ? 0.94 : (0.9 + (perfScore / 100) * 0.16 + ((rng.next() - 0.5) * 0.04));
  const rawResult = targetVal * jitter * (coachUsed ? 1.04 : 1.0);
  const resultValue = ex.unit === 'km'
    ? Math.max(1, Math.round(rawResult * 10) / 10)
    : Math.max(1, Math.round(rawResult));

  const prevPb = f.personalBests[ex.id] || null;
  let isNewRecord = false;
  if (!prevPb || resultValue > prevPb.value) {
    f.personalBests[ex.id] = {
      value: resultValue,
      unit: ex.unit,
      age: ctx.age
    };
    isNewRecord = true;
  }

  f.totalSessions = (Number(f.totalSessions) || 0) + 1;
  if (token) {
    f.completedSessionTokens.push(token);
    if (f.completedSessionTokens.length > 20) {
      f.completedSessionTokens = f.completedSessionTokens.slice(-20);
    }
  }

  const exDisplayName = (ctx.isChild && ex.childLabel) ? ex.childLabel : ex.name;
  const recordTxt = isNewRecord ? ` Rekor baru tercatat: ${resultValue} ${ex.unit} di Umur ${ctx.age} th.` : '';
  const buildTxt = buildUpdate.newBuildUnlocked
    ? ` Postur tubuh meningkat ke ${buildUpdate.newBuildUnlocked.name} (Penampilan +${buildUpdate.appearanceBonus}).`
    : '';
  const modeTxt = mode === 'skip' ? 'secara ringkas' : `dengan skor ${perfScore}`;
  const baseSessLog = pickVariedTemplate(state, 'fitness_session', {
    exercise: exDisplayName,
    location: locMeta.name,
    modeTxt,
    result: `${resultValue} ${ex.unit}`
  }, rng);
  addLog(state, `${baseSessLog}${recordTxt}${buildTxt}`, { tone: 'good' });

  return {
    ok: true,
    mode,
    exercise: ex,
    exerciseLabel: exDisplayName,
    location: locMeta,
    perfScore,
    resultValue,
    unit: ex.unit,
    isNewRecord,
    coachUsed,
    coachCost,
    deltas: {
      strength: strengthDelta,
      endurance: enduranceDelta,
      kesehatan: healthDelta,
      penampilan: buildUpdate.appearanceBonus,
      atletisme: athDelta,
      disiplin: discDelta,
      stres: stressDelta,
      gymSkill: gymSkillDelta,
      jogSkill: jogSkillDelta
    },
    buildStage: f.buildStage,
    buildName: buildUpdate.build.stageMeta.name,
    newBuildUnlocked: buildUpdate.newBuildUnlocked,
    personalBest: f.personalBests[ex.id]
  };
}

/**
 * Siklus tahunan Hub Kebugaran saat ganti umur (`time-loop.js`):
 * 1) Perpanjang keanggotaan Gym (anti-minus; jika saldo kurang, otomatis turun ke lokasi gratis).
 * 2) Jalankan `Latihan Rutin` HANYA proporsional terhadap sisa kuota tahunan yang belum terpakai (anti-dobel),
 *    dengan pagar usia >= 6, tidak burnout, tidak sakit parah, ada jam luang, dan plafon stat ketat.
 * 3) Reset kuota tahunan dan status Nutrisi (`fueled`) untuk umur baru.
 */
export function processAnnualFitnessTurn(state, closedYear = null, opts = {}) {
  const f = ensureFitnessState(state);
  if (!f) return { ranRoutine: false, reason: 'no_state' };

  const age = Number(state.char?.age || 0);
  const inPrison = typeof opts.inPrison === 'boolean' ? opts.inPrison : isInPrison(state);
  const yearForLedger = closedYear ?? currentYear(state);

  // Tangkap sisa kuota tahun yang baru saja ditutup SEBELUM direset
  const remStr = Math.max(0, f.yearlyQuota.strengthMax - f.yearlyQuota.strengthUsed);
  const remEnd = Math.max(0, f.yearlyQuota.enduranceMax - f.yearlyQuota.enduranceUsed);
  const strRatio = f.yearlyQuota.strengthMax > 0 ? remStr / f.yearlyQuota.strengthMax : 0;
  const endRatio = f.yearlyQuota.enduranceMax > 0 ? remEnd / f.yearlyQuota.enduranceMax : 0;

  let gymRenewed = false;
  let gymDowngraded = false;

  // 1. Evaluasi perpanjangan keanggotaan Pusat Kebugaran (anti-minus)
  if (f.gymMembership.active) {
    if (inPrison || age < FITNESS_CONSTANTS.GYM_MIN_AGE) {
      f.gymMembership.active = false;
      f.gymMembership.tier = null;
      f.gymMembership.costYearly = 0;
      gymDowngraded = true;
    } else {
      const tier = getGymTierMeta(f.gymMembership.tier);
      const renewCost = getGymTierCost(state, tier.id);
      const pay = spendLiquidMoney(state, 'Gaya Hidup', `Perpanjang ${tier.name} Pusat Kebugaran`, renewCost, {
        mandatory: false,
        year: yearForLedger
      });
      if (pay.ok) {
        f.gymMembership.costYearly = renewCost;
        gymRenewed = true;
      } else {
        f.gymMembership.active = false;
        f.gymMembership.tier = null;
        f.gymMembership.costYearly = 0;
        gymDowngraded = true;
        addLog(
          state,
          `Saldo tidak cukup untuk memperpanjang Pusat Kebugaran (${rp(renewCost)}). Keanggotaan dinonaktifkan dan latihan beralih ke lokasi gratis.`,
          { tone: 'warn' }
        );
      }
    }
  }

  // 2. Jalankan Latihan Rutin otomatis bila aktif dan memenuhi seluruh syarat keamanan
  let routineResult = { ran: false, reason: 'disabled', strGain: 0, endGain: 0 };
  if (f.autoRoutine.enabled) {
    const hasSevereIllness = (state.char.illnesses || []).some((ill) => ill && ill.severity === 'berat');
    const tooSick = (Number(state.char.stats?.kesehatan) || 0) < 35 || hasSevereIllness;
    const burnout = Boolean(state.char.isBurnout);
    const sched = !inPrison && age >= FITNESS_CONSTANTS.MIN_AGE ? getWeeklySummary(state) : null;
    const tooBusy = Boolean(sched && sched.busyHours > 100);

    if (age < FITNESS_CONSTANTS.MIN_AGE) {
      routineResult = { ran: false, reason: 'under_age', strGain: 0, endGain: 0 };
    } else if (burnout) {
      routineResult = { ran: false, reason: 'burnout', strGain: 0, endGain: 0 };
      addLog(state, 'Latihan Rutin dijeda otomatis karena tubuh sedang mengalami Burnout.', { tone: 'warn' });
    } else if (tooSick) {
      routineResult = { ran: false, reason: 'sick', strGain: 0, endGain: 0 };
      addLog(state, 'Latihan Rutin dijeda otomatis agar tubuh bisa pulih dari kondisi sakit.', { tone: 'warn' });
    } else if (tooBusy) {
      routineResult = { ran: false, reason: 'busy', strGain: 0, endGain: 0 };
      addLog(state, 'Latihan Rutin dilewati karena jadwal mingguan terlalu padat.', { tone: 'warn' });
    } else if (remStr === 0 && remEnd === 0) {
      // Anti-dobel: seluruh kuota manual tahun berjalan sudah terpakai penuh
      routineResult = { ran: false, reason: 'quota_full', strGain: 0, endGain: 0 };
    } else {
      const focus = f.autoRoutine.focus || 'seimbang';
      const baseStr = focus === 'kekuatan' ? 5 : focus === 'ketahanan' ? 1 : 3;
      const baseEnd = focus === 'ketahanan' ? 5 : focus === 'kekuatan' ? 1 : 3;

      const cap = (!inPrison && f.gymMembership.active)
        ? FITNESS_CONSTANTS.AUTO_CAP_GYM
        : FITNESS_CONSTANTS.AUTO_CAP_FREE;

      const rawStr = Math.round(baseStr * strRatio);
      const rawEnd = Math.round(baseEnd * endRatio);

      const allowedStrRoom = Math.max(0, cap - f.strength);
      const allowedEndRoom = Math.max(0, cap - f.endurance);
      const strGain = Math.min(rawStr, allowedStrRoom);
      const endGain = Math.min(rawEnd, allowedEndRoom);

      const sk = ensureCharSkills(state);
      f.strength = clamp(f.strength + strGain, 0, 100);
      f.endurance = clamp(f.endurance + endGain, 0, 100);

      const buildUpdate = applyBuildStageUpdateAndAppearanceBonus(state, f);
      const avgRatio = clampFloat((strRatio + endRatio) / 2, 0.25, 1);
      const healthGain = Math.max(1, Math.round((focus === 'ketahanan' ? 3 : 2) * avgRatio));
      const athGain = Math.max(1, Math.round(2 * avgRatio));
      const discGain = 1;
      const stressDelta = -Math.max(1, Math.round((focus === 'ketahanan' ? 3 : 2) * avgRatio));

      if (strGain > 0) sk.gym = clamp((Number(sk.gym) || 0) + Math.max(1, Math.round(strGain * 0.75)), 0, 100);
      if (endGain > 0) sk.jogging = clamp((Number(sk.jogging) || 0) + Math.max(1, Math.round(endGain * 0.75)), 0, 100);

      applyStatDelta(state, {
        kesehatan: healthGain,
        penampilan: buildUpdate.appearanceBonus,
        atletisme: athGain,
        disiplin: discGain,
        stres: stressDelta
      });

      state.char.habits = state.char.habits || {};
      state.char.habits.olahraga = (Number(state.char.habits.olahraga) || 0) + 1;
      markActivityDone(state, 'exercise');

      const placeName = inPrison ? 'Halaman Lapas' : (f.gymMembership.active ? 'Pusat Kebugaran' : 'Taman Kota');
      const gainParts = [];
      if (strGain > 0) gainParts.push(`Kekuatan +${strGain}`);
      if (endGain > 0) gainParts.push(`Ketahanan +${endGain}`);
      const gainNote = gainParts.length ? gainParts.join(', ') : 'menjaga kebugaran';
      addLog(state, pickVariedTemplate(state, 'fitness_auto', { placeName, gainNote }, opts.rng || getRng(state)), { tone: 'good' });

      routineResult = {
        ran: true,
        reason: 'ok',
        placeName,
        strGain,
        endGain,
        cap,
        appearanceBonus: buildUpdate.appearanceBonus
      };
    }
  }

  // 2B. Evaluasi perpanjangan iuran Klub Olahraga aktif (anti double-charge via activeClubLastPaidAge, anti-minus)
  let clubRenewed = false;
  let clubPaused = false;
  if (f.activeClubId) {
    const activeClub = getSportsClubById(f.activeClubId);
    if (!activeClub || inPrison || age < activeClub.minAge) {
      if (inPrison && activeClub) {
        addLog(state, `Keanggotaan klub ${activeClub.name} dijeda sementara selama masa tahanan. Kemahiran cabang tetap tersimpan.`, { tone: 'warn' });
      }
      f.activeClubId = null;
      clubPaused = true;
    } else if (f.activeClubLastPaidAge !== age) {
      const fee = getClubAnnualFee(state, activeClub.id);
      const canParentCover = age <= FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_AGE
        && isLivingWithParents(state)
        && canParentsSupport(state, fee).ok;
      if (canParentCover) {
        f.activeClubLastPaidAge = age;
        if (f.clubs[activeClub.id]) f.clubs[activeClub.id].lastPaidAge = age;
        clubRenewed = true;
      } else {
        const payClub = spendLiquidMoney(state, 'Gaya Hidup', `Perpanjang Klub ${activeClub.name}`, fee, {
          mandatory: false,
          year: yearForLedger
        });
        if (payClub.ok) {
          f.activeClubLastPaidAge = age;
          if (f.clubs[activeClub.id]) f.clubs[activeClub.id].lastPaidAge = age;
          clubRenewed = true;
        } else {
          f.activeClubId = null;
          clubPaused = true;
          addLog(
            state,
            `Saldo belum cukup untuk memperpanjang iuran klub ${activeClub.name} (${rp(fee)}). Keanggotaan dijeda tanpa menghapus kemahiranmu.`,
            { tone: 'warn' }
          );
        }
      }
    }
  }

  f.lastAutoSummary = {
    age,
    ...routineResult,
    gymRenewed,
    gymDowngraded,
    clubRenewed,
    clubPaused
  };

  // 3. Reset kuota tahunan, status Nutrisi, dan kuota Batch 1B untuk umur yang baru dimulai
  f.yearlyQuota.strengthUsed = 0;
  f.yearlyQuota.enduranceUsed = 0;
  f.clubQuota.used = 0;
  f.outdoorQuota.used = 0;
  f.parentAskTracker = { age, attempts: 0, approved: 0 };
  f.fueled = false;

  return {
    gymRenewed,
    gymDowngraded,
    clubRenewed,
    clubPaused,
    routine: routineResult
  };
}

// =========================================================================
// TAHAP 1 — BATCH 1B: TOKO PERLENGKAPAN RUMAH, MINTA ORANG TUA, KLUB TIM,
//                     DAN AKTIVITAS LUAR RUANG (JALAN SANTAI & LARI PAGI)
// =========================================================================

export function getEquipmentPrice(state, equipmentId) {
  const item = getHomeEquipmentById(equipmentId);
  if (!item) return 0;
  return getScaledFitnessCost(state, item.basePrice);
}

export function getParentAskStatus(state) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  const parents = getParents(state);
  if (f.parentAskTracker.age !== ctx.age) {
    f.parentAskTracker = { age: ctx.age, attempts: 0, approved: 0 };
  }
  const eligible = !ctx.inPrison
    && ctx.age >= FITNESS_B1B_CONSTANTS.ASK_PARENT_MIN_AGE
    && ctx.age <= FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_AGE
    && state.char?.kkStatus !== 'dicoret'
    && parents.length > 0;
  const attemptsLeft = Math.max(0, FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_ATTEMPTS - f.parentAskTracker.attempts);
  const approvedLeft = Math.max(0, FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_APPROVED - f.parentAskTracker.approved);
  const canAskNow = eligible && attemptsLeft > 0 && approvedLeft > 0;

  return {
    eligible,
    canAskNow,
    attemptsUsed: f.parentAskTracker.attempts,
    attemptsLeft,
    approvedUsed: f.parentAskTracker.approved,
    approvedLeft,
    parentsCount: parents.length
  };
}

export function evaluateAskParentChance(state, equipmentId) {
  const item = getHomeEquipmentById(equipmentId);
  if (!item) return { ok: false, chance: 0, msg: 'Perlengkapan tidak ditemukan.' };
  const ctx = getFitnessAccessContext(state);
  const askStatus = getParentAskStatus(state);
  if (!askStatus.eligible) {
    return { ok: false, chance: 0, msg: 'Minta Orang Tua hanya tersedia untuk usia 6 sampai 17 th dengan orang tua aktif.' };
  }
  if (ctx.age < item.minAge) {
    return { ok: false, chance: 0, msg: `${item.name} baru cocok mulai usia ${item.minAge} th.` };
  }
  if (hasHomeEquipment(state, item.id)) {
    return { ok: false, chance: 0, msg: `${item.name} sudah kamu miliki.` };
  }

  const parents = getParents(state);
  const avgCloseness = parents.reduce((sum, p) => sum + (Number(p.closeness) || 50), 0) / parents.length;
  const avgStress = parents.reduce((sum, p) => sum + (Number(p.stress) || 35), 0) / parents.length;
  const hasStingyParent = parents.some((p) => p.trait === 'pelit');
  const price = getEquipmentPrice(state, item.id);

  // Pelindung pembagi nol: bila parentBudgetYearly <= 0, rasio dianggap tidak terjangkau tanpa NaN
  const rawBudget = Number(state.finance?.parentBudgetYearly || 0);
  const ratio = rawBudget > 0 ? (price / rawBudget) : Infinity;

  let chance = 0.15 + ((avgCloseness - 30) / 100) * 0.45;
  if (avgCloseness < 30) chance -= 0.18;

  let ecoMod = 0;
  if (ratio <= 0.015) ecoMod = 0.25;
  else if (ratio <= 0.04) ecoMod = 0.12;
  else if (ratio <= 0.08) ecoMod = 0;
  else if (ratio <= 0.15) ecoMod = -0.18;
  else ecoMod = -0.42;

  const strata = state.char?.strata || 'menengah';
  if (strata === 'miskin') ecoMod -= 0.12;
  else if (strata === 'atas' || strata === 'konglomerat') ecoMod += 0.10;
  if (hasStingyParent || avgStress >= 75) ecoMod -= 0.12;
  chance += ecoMod;

  const nilaiRapor = Number(state.edu?.nilaiRapor || 0);
  const olahragaHabit = Number(state.char?.habits?.olahraga || 0);
  const repKeluarga = Number(state.char?.reputation?.keluarga || 60);
  if (nilaiRapor >= 82) chance += 0.10;
  if (olahragaHabit >= 3) chance += 0.08;
  if (repKeluarga >= 75) chance += 0.06;

  chance = clampFloat(Math.round(chance * 100) / 100, 0.08, 0.92);

  let dominantBlocker = 'economy';
  if (ratio > 0.08 || rawBudget <= 0 || strata === 'miskin') dominantBlocker = 'economy';
  else if (avgCloseness < 55) dominantBlocker = 'closeness';
  else if (nilaiRapor > 0 && nilaiRapor < 75) dominantBlocker = 'school';

  return {
    ok: true,
    chance,
    price,
    ratio,
    avgCloseness,
    dominantBlocker
  };
}

export function buyHomeEquipment(state, equipmentId) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (!ctx.unlocked) {
    return { ok: false, msg: `Toko Perlengkapan terbuka mulai usia ${FITNESS_CONSTANTS.MIN_AGE} th.` };
  }
  if (ctx.inPrison) {
    return { ok: false, msg: 'Pembelian perlengkapan rumah tidak tersedia selama di lapas.' };
  }
  const item = getHomeEquipmentById(equipmentId);
  if (!item) return { ok: false, msg: 'Perlengkapan tidak ditemukan.' };
  if (ctx.age < item.minAge) {
    return { ok: false, msg: `${item.name} baru dapat dibeli mulai usia ${item.minAge} th.` };
  }
  if (hasHomeEquipment(state, item.id)) {
    return { ok: false, msg: `${item.name} sudah kamu miliki.` };
  }

  const price = getEquipmentPrice(state, item.id);
  const pay = spendLiquidMoney(state, 'Gaya Hidup', `Beli ${item.name} untuk Olahraga Rumah`, price, { mandatory: false });
  if (!pay.ok) {
    return { ok: false, msg: pay.msg || `Saldo tidak cukup untuk membeli ${item.name} (${rp(price)}).` };
  }

  f.homeEquipment.push(item.id);
  applyStatDelta(state, { kebahagiaan: 2 });
  addLog(state, `Aku membeli ${item.name} (${rp(price)}) untuk melengkapi latihan di rumah.`, { tone: 'good' });
  return {
    ok: true,
    item,
    price,
    msg: `${item.name} berhasil dibeli (${rp(price)}).`
  };
}

export function askParentForEquipment(state, equipmentId, opts = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  const askStatus = getParentAskStatus(state);
  if (!askStatus.eligible) {
    return { ok: false, msg: 'Permintaan ke orang tua hanya tersedia untuk usia 6 sampai 17 th saat orang tua masih ada.' };
  }
  if (askStatus.approvedLeft <= 0) {
    return { ok: false, msg: 'Orang tua sudah membelikan 1 perlengkapan olahraga di umur ini.' };
  }
  if (askStatus.attemptsLeft <= 0) {
    return { ok: false, msg: 'Batas 2 kali permintaan ke orang tua di umur ini sudah terpakai.' };
  }

  const evalRes = evaluateAskParentChance(state, equipmentId);
  if (!evalRes.ok) return { ok: false, msg: evalRes.msg };

  const item = getHomeEquipmentById(equipmentId);
  const parents = getParents(state);
  const rng = opts.rng || getRng(state);

  f.parentAskTracker.age = ctx.age;
  f.parentAskTracker.attempts += 1;

  const approved = rng.next() < evalRes.chance;
  if (approved) {
    f.parentAskTracker.approved += 1;
    f.askParentCooldownYear = currentYear(state);
    f.homeEquipment.push(item.id);
    for (const p of parents) {
      p.closeness = clamp((Number(p.closeness) || 50) + 2, 0, 100);
    }
    applyStatDelta(state, { kebahagiaan: 3 });
    addLog(state, `Orang tua menyetujui permintaanku dan membelikan ${item.name} untuk latihan di rumah.`, { tone: 'good' });
    return {
      ok: true,
      approved: true,
      chance: evalRes.chance,
      item,
      cost: 0,
      msg: `Orang tua menyetujui permintaanmu. ${item.name} kini tersedia gratis di Rumah.`
    };
  }

  let refusalReason = 'Orang tua meminta kamu menabung dulu karena anggaran rumah tangga sedang diatur ketat.';
  if (evalRes.dominantBlocker === 'school') {
    refusalReason = 'Orang tua meminta kamu fokus meningkatkan nilai sekolah dulu sebelum dibelikan alat baru.';
  } else if (evalRes.dominantBlocker === 'closeness') {
    refusalReason = 'Orang tua belum yakin kamu bakal rutin memakainya dan meminta kamu lebih sering berkomunikasi.';
  } else if (evalRes.ratio > 0.08 || evalRes.ratio === Infinity) {
    refusalReason = `Harga ${item.name} (${rp(evalRes.price)}) dirasa terlalu berat untuk anggaran keluarga saat ini.`;
  }

  if (evalRes.dominantBlocker !== 'economy') {
    for (const p of parents) {
      p.closeness = clamp((Number(p.closeness) || 50) - 1, 0, 100);
    }
  }
  addLog(state, `Permintaanku untuk dibelikan ${item.name} belum disetujui. ${refusalReason}`, { tone: 'warn' });
  return {
    ok: true,
    approved: false,
    chance: evalRes.chance,
    item,
    reason: refusalReason,
    msg: refusalReason
  };
}

// ===== KLUB OLAHRAGA TIM =====

export function getClubAnnualFee(state, clubId) {
  const club = getSportsClubById(clubId);
  if (!club) return 0;
  return getScaledFitnessCost(state, club.baseFeeYearly);
}

export function getRemainingClubQuota(state) {
  const f = ensureFitnessState(state);
  return {
    used: f.clubQuota.used,
    max: f.clubQuota.max,
    left: Math.max(0, f.clubQuota.max - f.clubQuota.used)
  };
}

export function getClubSnapshot(state, clubId) {
  const f = ensureFitnessState(state);
  const club = getSportsClubById(clubId);
  if (!club) return null;
  const rec = f.clubs[club.id] || { skill: 0, sessions: 0, joinedAge: null, lastPaidAge: null, regionAchieved: false };
  const rankMeta = getClubRankMeta(rec.skill);
  const fee = getClubAnnualFee(state, club.id);
  const ctx = getFitnessAccessContext(state);
  const parentCanCover = !ctx.inPrison
    && ctx.age >= club.minAge
    && ctx.age <= FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_AGE
    && isLivingWithParents(state)
    && canParentsSupport(state, fee).ok;

  return {
    ...club,
    active: f.activeClubId === club.id,
    skill: rec.skill,
    sessions: rec.sessions,
    joinedAge: rec.joinedAge,
    lastPaidAge: rec.lastPaidAge,
    regionAchieved: Boolean(rec.regionAchieved),
    rankMeta,
    fee,
    parentCanCover
  };
}

export function joinFitnessClub(state, clubId) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  const club = getSportsClubById(clubId);
  if (!club) return { ok: false, msg: 'Cabang olahraga tidak ditemukan.' };
  if (ctx.inPrison) {
    return { ok: false, msg: 'Klub olahraga tidak dapat diikuti selama masa tahanan.' };
  }
  if (ctx.age < club.minAge) {
    return { ok: false, msg: `Klub ${club.name} baru terbuka mulai usia ${club.minAge} th.` };
  }
  if (f.activeClubId === club.id) {
    return { ok: false, msg: `Kamu sudah aktif di klub ${club.name}.` };
  }

  const prevClubId = f.activeClubId;
  const existingRec = f.clubs[club.id] || {
    skill: 0,
    sessions: 0,
    joinedAge: ctx.age,
    lastPaidAge: null,
    regionAchieved: false
  };

  let paidCost = 0;
  let coveredByParents = false;

  // Anti double-charge: jika sudah bayar klub yang sama di umur ini, tidak ditarik ulang
  if (existingRec.lastPaidAge !== ctx.age) {
    const fee = getClubAnnualFee(state, club.id);
    const parentCover = ctx.age <= FITNESS_B1B_CONSTANTS.ASK_PARENT_MAX_AGE
      && isLivingWithParents(state)
      && canParentsSupport(state, fee).ok;
    if (parentCover) {
      coveredByParents = true;
    } else {
      const pay = spendLiquidMoney(state, 'Gaya Hidup', `Iuran Tahunan Klub ${club.name}`, fee, { mandatory: false });
      if (!pay.ok) {
        return { ok: false, msg: pay.msg || `Saldo belum cukup untuk iuran klub ${club.name} (${rp(fee)}).` };
      }
      paidCost = fee;
    }
    existingRec.lastPaidAge = ctx.age;
  }

  if (existingRec.joinedAge === null || existingRec.joinedAge === undefined) {
    existingRec.joinedAge = ctx.age;
  }
  f.clubs[club.id] = existingRec;
  f.activeClubId = club.id;
  f.activeClubLastPaidAge = ctx.age;

  // Catatan: f.clubQuota sengaja TIDAK direset saat pindah klub di tahun yang sama
  const switchTxt = prevClubId ? ` (kemahiran ${getSportsClubById(prevClubId)?.name || 'klub sebelumnya'} tetap tersimpan)` : '';
  const payTxt = coveredByParents
    ? 'dengan iuran ditanggung orang tua'
    : paidCost > 0
      ? `dengan iuran ${rp(paidCost)} per tahun`
      : 'dengan iuran tahun ini sudah lunas';
  addLog(state, `Aku bergabung dengan klub ${club.name} ${payTxt}${switchTxt}.`, { tone: 'good' });

  return {
    ok: true,
    club,
    paidCost,
    coveredByParents,
    msg: `Resmi bergabung di klub ${club.name}${coveredByParents ? ' (ditanggung orang tua)' : ''}.`
  };
}

export function leaveFitnessClub(state) {
  const f = ensureFitnessState(state);
  if (!f.activeClubId) {
    return { ok: false, msg: 'Tidak ada klub olahraga yang sedang aktif.' };
  }
  const club = getSportsClubById(f.activeClubId);
  f.activeClubId = null;
  addLog(state, `Aku berhenti sementara dari klub ${club?.name || 'olahraga'}. Kemahiran yang sudah tercapai tetap tersimpan.`);
  return { ok: true, msg: `Berhenti dari klub ${club?.name || 'olahraga'}. Level cabang tetap tersimpan.` };
}

export function trainFitnessClub(state, opts = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  if (ctx.inPrison) {
    return { ok: false, msg: 'Latihan klub tidak tersedia selama masa tahanan.' };
  }
  if (!f.activeClubId) {
    return { ok: false, msg: 'Bergabung ke salah satu klub olahraga terlebih dahulu.' };
  }
  const club = getSportsClubById(f.activeClubId);
  if (!club) return { ok: false, msg: 'Klub aktif tidak valid.' };
  if (f.clubQuota.used >= f.clubQuota.max) {
    return { ok: false, msg: 'Kuota latihan klub di umur ini sudah habis.' };
  }

  const rng = opts.rng || getRng(state);
  const rec = f.clubs[club.id] || { skill: 0, sessions: 0, joinedAge: ctx.age, lastPaidAge: ctx.age, regionAchieved: false };
  const prevSkill = Number(rec.skill) || 0;
  const prevRank = getClubRankMeta(prevSkill).rank;

  const fuelBonus = f.fueled ? 1 : 0;
  const discBonus = (Number(state.char?.hidden?.disiplin) || 0) >= 65 ? 1 : 0;
  const skillGain = clamp(7 + Math.floor(rng.next() * 3) + fuelBonus + discBonus, 7, 11);

  rec.skill = clamp(prevSkill + skillGain, 0, 100);
  rec.sessions = (Number(rec.sessions) || 0) + 1;
  f.clubs[club.id] = rec;
  f.clubQuota.used = clamp(f.clubQuota.used + 1, 0, f.clubQuota.max);

  const g = club.sessionGains;
  const sk = ensureCharSkills(state);
  f.strength = clamp(f.strength + g.strength, 0, 100);
  f.endurance = clamp(f.endurance + g.endurance, 0, 100);
  if (g.jogSkill > 0) sk.jogging = clamp((Number(sk.jogging) || 0) + g.jogSkill, 0, 100);
  if (g.gymSkill > 0) sk.gym = clamp((Number(sk.gym) || 0) + g.gymSkill, 0, 100);

  // Sinkronisasi khusus Pencak Silat -> state.char.skills.martial.pencak_silat & talents.olahraga
  let silatDelta = 0;
  if (club.syncMartialKey) {
    if (!sk.martial || typeof sk.martial !== 'object') sk.martial = {};
    silatDelta = clamp(5 + Math.floor(rng.next() * 3), 5, 7);
    const prevSilat = Number(sk.martial[club.syncMartialKey]) || 0;
    sk.martial[club.syncMartialKey] = clamp(Math.max(prevSilat + silatDelta, Math.round(rec.skill * 0.9)), 0, 100);
    if (state.char.talents?.olahraga) {
      state.char.talents.olahraga.skill = Math.max(Number(state.char.talents.olahraga.skill) || 0, sk.martial[club.syncMartialKey]);
    }
  } else if (state.char.talents?.olahraga) {
    state.char.talents.olahraga.skill = Math.max(Number(state.char.talents.olahraga.skill) || 0, Math.round(rec.skill * 0.85));
  }

  const buildUpdate = applyBuildStageUpdateAndAppearanceBonus(state, f);

  // Tonggak Atlet Daerah (>= 65) — 1x per cabang
  let daerahUnlocked = false;
  let bonusAtletisme = 0;
  let bonusRepSekolah = 0;
  if (rec.skill >= FITNESS_B1B_CONSTANTS.CLUB_DAERAH_THRESHOLD && !rec.regionAchieved) {
    rec.regionAchieved = true;
    daerahUnlocked = true;
    bonusAtletisme = 6;
    bonusRepSekolah = 5;
    if (!Array.isArray(state.char.achievements)) state.char.achievements = [];
    const achId = `club_daerah_${club.id}`;
    if (!state.char.achievements.some((a) => a && a.id === achId)) {
      state.char.achievements.push({
        id: achId,
        name: `Atlet Daerah ${club.name}`,
        stage: `Umur ${ctx.age} th`,
        result: 'Atlet Daerah',
        medal: null,
        age: ctx.age,
        isCertificateOnly: false,
        category: 'olahraga'
      });
    }
  }

  applyStatDelta(state, {
    kesehatan: g.kesehatan,
    kebahagiaan: g.kebahagiaan,
    penampilan: buildUpdate.appearanceBonus,
    atletisme: g.atletisme + bonusAtletisme,
    disiplin: g.disiplin,
    stres: g.stres,
    repSekolah: 1 + bonusRepSekolah
  });

  state.char.habits = state.char.habits || {};
  state.char.habits.olahraga = (Number(state.char.habits.olahraga) || 0) + 1;
  markActivityDone(state, 'exercise');
  f.lastActiveYear = state.char?.age || 0;
  f.sessionsThisYear = (Number(f.sessionsThisYear) || 0) + 1;

  const newRankMeta = getClubRankMeta(rec.skill);
  const rankUp = newRankMeta.rank > prevRank ? newRankMeta : null;
  const daerahTxt = daerahUnlocked
    ? ` Aku resmi menyandang predikat Atlet Daerah ${club.name} (Atletisme +${bonusAtletisme})!`
    : '';
  const baseClubLog = pickVariedTemplate(state, 'fitness_club', {
    clubName: club.name,
    skill: rec.skill,
    rankName: newRankMeta.name
  }, rng);
  addLog(state, `${baseClubLog}${daerahTxt}`, { tone: 'good' });

  return {
    ok: true,
    club,
    skill: rec.skill,
    skillGain,
    rankMeta: newRankMeta,
    rankUp,
    daerahUnlocked,
    silatDelta,
    deltas: {
      strength: g.strength,
      endurance: g.endurance,
      kesehatan: g.kesehatan,
      kebahagiaan: g.kebahagiaan,
      penampilan: buildUpdate.appearanceBonus,
      atletisme: g.atletisme + bonusAtletisme,
      disiplin: g.disiplin,
      stres: g.stres
    }
  };
}

// ===== AKTIVITAS LUAR RUANG: JALAN SANTAI & LARI PAGI =====

export function getRemainingOutdoorQuota(state) {
  const f = ensureFitnessState(state);
  return {
    used: f.outdoorQuota.used,
    max: f.outdoorQuota.max,
    left: Math.max(0, f.outdoorQuota.max - f.outdoorQuota.used)
  };
}

export function completeOutdoorSession(state, payload = {}, opts = {}) {
  const f = ensureFitnessState(state);
  const ctx = getFitnessAccessContext(state);
  const act = getOutdoorActivityById(payload.activityId);
  if (!act) return { ok: false, msg: 'Aktivitas luar ruang tidak ditemukan.' };
  if (ctx.inPrison) {
    return { ok: false, msg: 'Jalan Santai dan Lari Pagi tidak tersedia selama masa tahanan.' };
  }
  if (ctx.age < act.minAge) {
    return { ok: false, msg: `${act.name} baru terbuka mulai usia ${act.minAge} th.` };
  }
  if (f.outdoorQuota.used >= f.outdoorQuota.max) {
    return { ok: false, msg: 'Kuota aktivitas luar ruang di umur ini sudah habis.' };
  }

  const token = payload.sessionToken ? String(payload.sessionToken) : null;
  if (token && f.completedSessionTokens.includes(token)) {
    return { ok: false, duplicate: true, msg: 'Sesi luar ruang ini sudah diproses sebelumnya.' };
  }

  const rng = opts.rng || getRng(state);
  const mode = payload.mode === 'skip' ? 'skip' : 'manual';
  const score = mode === 'skip'
    ? 75
    : clamp(Math.round(Number(payload.score ?? 75)), 0, 100);
  const bestStreak = mode === 'skip'
    ? 0
    : Math.max(0, Math.round(Number(payload.bestStreak ?? 0)));
  const rawCoins = mode === 'skip'
    ? 0
    : Math.max(0, Math.round(Number(payload.coinsCollected ?? 0)));

  const streakFactor = mode === 'skip'
    ? FITNESS_B1B_CONSTANTS.RUNNER_SKIP_EFFICIENCY
    : clampFloat(0.6 + (score / 100) * 0.4 + Math.min(0.18, bestStreak * 0.025), 0.6, 1.15);

  const isJog = act.id === 'lari_pagi';
  const sk = ensureCharSkills(state);

  let enduranceDelta = 0;
  let jogSkillDelta = 0;
  let healthDelta = 0;
  let athDelta = 0;
  let happyDelta = 0;
  let stressDelta = 0;

  if (isJog) {
    if (mode === 'skip') {
      enduranceDelta = 3;
      jogSkillDelta = 2;
      healthDelta = 2;
      athDelta = 2;
      happyDelta = 1;
      stressDelta = -2;
    } else {
      enduranceDelta = clamp(Math.round(4.6 * streakFactor), 3, 6);
      jogSkillDelta = clamp(Math.round(4.0 * streakFactor), 3, 5);
      healthDelta = clamp(Math.round(4.0 * streakFactor), 3, 5);
      athDelta = clamp(Math.round(3.1 * streakFactor), 2, 4);
      happyDelta = 2;
      stressDelta = -clamp(Math.round(4.0 * streakFactor), 3, 5);
    }
  } else {
    // Jalan Santai
    if (mode === 'skip') {
      enduranceDelta = 1;
      jogSkillDelta = 1;
      healthDelta = 2;
      athDelta = 0;
      happyDelta = 3;
      stressDelta = -4;
    } else {
      enduranceDelta = clamp(Math.round(1.6 * streakFactor), 1, 2);
      jogSkillDelta = clamp(Math.round(1.5 * streakFactor), 1, 2);
      healthDelta = clamp(Math.round(2.5 * streakFactor), 2, 3);
      athDelta = 1;
      happyDelta = clamp(Math.round(5.6 * streakFactor), 4, 7);
      stressDelta = -clamp(Math.round(6.6 * streakFactor), 5, 8);
    }
  }

  // Uang receh: HANYA mode manual, plafon keras Rp 25.000 per sesi, masuk lewat addIncome resmi
  let coinReward = 0;
  if (mode === 'manual' && rawCoins > 0) {
    const unitVal = isJog ? (rng.next() < 0.5 ? 5000 : 10000) : 5000;
    coinReward = Math.min(FITNESS_B1B_CONSTANTS.RUNNER_MAX_COIN_PER_SESSION, rawCoins * unitVal);
    if (coinReward > 0) {
      addIncome(state, 'Lainnya', `Temuan uang receh saat ${act.name}`, coinReward);
    }
  }

  f.endurance = clamp(f.endurance + enduranceDelta, 0, 100);
  sk.jogging = clamp((Number(sk.jogging) || 0) + jogSkillDelta, 0, 100);
  f.outdoorQuota.used = clamp(f.outdoorQuota.used + 1, 0, f.outdoorQuota.max);

  const baseDist = act.metersPerSecond * act.durationSeconds;
  const distJitter = mode === 'skip' ? 0.78 : (0.86 + (score / 100) * 0.22 + (rng.next() * 0.06));
  const distanceMeters = Math.max(
    150,
    Math.round(Number(payload.distanceMeters) > 0 ? Number(payload.distanceMeters) : baseDist * distJitter)
  );

  let isNewStreakRecord = false;
  if (bestStreak > (Number(f.outdoorBestStreak) || 0)) {
    f.outdoorBestStreak = bestStreak;
    f.outdoorBestStreakAge = ctx.age;
    isNewStreakRecord = true;
  }
  let isNewDistanceRecord = false;
  if (distanceMeters > (Number(f.outdoorBestDistance) || 0)) {
    f.outdoorBestDistance = distanceMeters;
    f.outdoorBestDistanceAge = ctx.age;
    isNewDistanceRecord = true;
  }

  const buildUpdate = applyBuildStageUpdateAndAppearanceBonus(state, f);

  applyStatDelta(state, {
    kesehatan: healthDelta,
    kebahagiaan: happyDelta,
    penampilan: buildUpdate.appearanceBonus,
    atletisme: athDelta,
    stres: stressDelta
  });

  state.char.habits = state.char.habits || {};
  state.char.habits.olahraga = (Number(state.char.habits.olahraga) || 0) + 1;
  markActivityDone(state, 'exercise');
  f.lastActiveYear = state.char?.age || 0;
  f.sessionsThisYear = (Number(f.sessionsThisYear) || 0) + 1;

  if (token) {
    f.completedSessionTokens.push(token);
    if (f.completedSessionTokens.length > 25) {
      f.completedSessionTokens = f.completedSessionTokens.slice(-25);
    }
  }

  const coinTxt = coinReward > 0 ? ` Sempat menemukan uang receh ${rp(coinReward)} di pinggir jalan.` : '';
  const streakTxt = bestStreak >= 3 ? ` Streak terbaik ${bestStreak}.` : '';
  const baseOutdoorLog = pickVariedTemplate(state, 'fitness_outdoor', {
    actName: act.name,
    distance: distanceMeters,
    modeTxt: mode === 'skip' ? 'ringkas' : `skor ${score}`
  }, rng);
  addLog(state, `${baseOutdoorLog}${streakTxt}${coinTxt}`, { tone: 'good' });

  return {
    ok: true,
    isOutdoor: true,
    activity: act,
    mode,
    score,
    bestStreak,
    distanceMeters,
    coinReward,
    isNewStreakRecord,
    isNewDistanceRecord,
    newBuildUnlocked: buildUpdate.newBuildUnlocked,
    deltas: {
      endurance: enduranceDelta,
      jogSkill: jogSkillDelta,
      kesehatan: healthDelta,
      kebahagiaan: happyDelta,
      penampilan: buildUpdate.appearanceBonus,
      atletisme: athDelta,
      stres: stressDelta
    }
  };
}


import { ensureCausalState } from './causal-engine.js?v=v45';
import { normalizeIllnesses, reconcileSharedNpcs } from './rules.js?v=v45';
import { getNameNickname } from '../data/names.js?v=v45';
import { EKSKUL_CATALOG, LEGACY_EKSKUL_ID_MAP, getEkskulLevelMeta } from '../data/education-data.js?v=v45';
import { getDefaultFamilyDynamicForStrata, getFamilyDynamicById } from '../data/family-dynamics-data.js?v=v45';
import { migrateLegacyAvatar, avatarConfigToLegacy } from './avatar-v2-engine.js?v=v45';
import { ensureMarketState } from './finance-engine.js?v=v45';

const memFallback = {};

export const SafeStorage = {
  get(key, def = null) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : def;
    } catch {
      return key in memFallback ? memFallback[key] : def;
    }
  },
  set(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return { ok: true };
    } catch (err) {
      memFallback[key] = val;
      const isQuota = Boolean(
        err && (
          err.name === 'QuotaExceededError'
          || err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
          || err.code === 22
          || err.code === 1014
          || /quota/i.test(String(err.message || ''))
        )
      );
      return { ok: false, reason: isQuota ? 'quota' : 'storage_error' };
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      delete memFallback[key];
    }
  }
};

export const SLOT_KEYS = ['gh_slot_1', 'gh_slot_2', 'gh_slot_3'];
export const CEMETERY_KEY = 'gh_cemetery_v1';
export const THEME_KEY = 'gh_theme_v1';

export function listSlots() {
  return SLOT_KEYS.map((key, idx) => {
    const data = SafeStorage.get(key, null);
    return { key, index: idx + 1, data: data ? migrateState(data) : null };
  });
}

export function loadSlot(slotKey) {
  const raw = SafeStorage.get(slotKey, null);
  return raw ? migrateState(raw) : null;
}

export function saveSlot(slotKey, state) {
  if (!slotKey || !state) return { ok: false, reason: 'invalid' };
  state.meta.updatedAt = new Date().toISOString();
  const first = SafeStorage.set(slotKey, state);
  if (first.ok) return first;
  if (first.reason === 'quota' && Array.isArray(state.snapshots) && state.snapshots.length > 0) {
    const trimmedState = { ...state, snapshots: [] };
    const retry = SafeStorage.set(slotKey, trimmedState);
    if (retry.ok) {
      state.snapshots = [];
      return { ok: true, trimmedSnapshots: true };
    }
    return retry;
  }
  return first;
}

export function deleteSlot(slotKey) {
  SafeStorage.remove(slotKey);
}

export function getCemetery() {
  return SafeStorage.get(CEMETERY_KEY, []);
}

export function addToCemetery(entry) {
  const list = getCemetery();
  list.unshift(entry);
  SafeStorage.set(CEMETERY_KEY, list.slice(0, 60));
}

export function migrateState(s) {
  if (!s || typeof s !== 'object') return null;
  if (!s.versiData) s.versiData = 8;
  if (!Array.isArray(s.modalQueue)) s.modalQueue = [];
  s.modalQueue = s.modalQueue.filter((m) => m && (m.type !== 'choice_event' || (m.choices && m.choices[0] && typeof m.choices[0].effect === 'function')));
  if (!Array.isArray(s.snapshots)) s.snapshots = [];
  if (!Array.isArray(s.delayedQueue)) s.delayedQueue = [];
  if (!Array.isArray(s.phaseChainQueue)) s.phaseChainQueue = [];
  if (!Array.isArray(s.pendingPreTurnAnswers)) s.pendingPreTurnAnswers = [];
  if (!s.quotas) s.quotas = { act: {}, npc: {}, edu: {}, pet: {}, jobApply: 0, raise: 0, overtime: 0, spendAll: 0, askMoney: {}, reconcile: {} };
  delete s.timeBudget;
  delete s.timeBudgetMode;
  if (!s.favorites) s.favorites = ['doctor', 'pray', 'mind_body'];
  s.favorites = s.favorites.filter((id) => !['martial_arts', 'music_practice', 'cooking_class', 'social_media'].includes(id));
  if (!s.stage) s.stage = { bg: 'rumah_pagi', anim: 'idle', partnerId: null, caption: 'Di Rumah', collapsed: false };
  if (s.char) {
    s.char.ageMonths = 0;
    normalizeIllnesses(s);
    if (!Array.isArray(s.char.usedEvents)) s.char.usedEvents = [];
    if (!Array.isArray(s.char.flags)) s.char.flags = [];
    if (typeof s.char.cheatedCount !== 'number' || Number.isNaN(s.char.cheatedCount)) s.char.cheatedCount = 0;
    if (!s.char.eventCooldowns || typeof s.char.eventCooldowns !== 'object') s.char.eventCooldowns = {};
    if (!s.char.phaseEventCooldowns || typeof s.char.phaseEventCooldowns !== 'object') s.char.phaseEventCooldowns = {};
    if (!s.char.questionCooldowns || typeof s.char.questionCooldowns !== 'object') s.char.questionCooldowns = {};
    if (s.char.lastTwistAge === undefined) s.char.lastTwistAge = -10;
    if (s.char.iq === undefined) s.char.iq = 90;
    if (!s.char.familyDynamic || !getFamilyDynamicById(s.char.familyDynamic)) {
      const defDyn = getDefaultFamilyDynamicForStrata(s.char.strata);
      s.char.familyDynamic = defDyn ? defDyn.id : null;
    }
    const hydratedDyn = getFamilyDynamicById(s.char.familyDynamic);
    if (!Array.isArray(s.char.familyDynamicTags) || (hydratedDyn && s.char.familyDynamicTags.length === 0)) {
      s.char.familyDynamicTags = hydratedDyn ? [...hydratedDyn.eventTags] : [];
    }
    if (!s.char.familyProfile && hydratedDyn?.parentProfile) {
      s.char.familyProfile = {
        strictness: hydratedDyn.parentProfile.strictness,
        support: hydratedDyn.parentProfile.support,
        academicPressure: hydratedDyn.parentProfile.academicPressure,
        sandwichLoad: hydratedDyn.parentProfile.sandwichLoad
      };
    }
    ensureCausalState(s);
    if (!s.char.lastDone) {
      const a = s.char.age || 0;
      s.char.lastDone = { exercise: a, studyOrRead: a, grooming: a, leisure: a, worship: a, social: a, healthCheck: a };
    }
    if (!Array.isArray(s.char.ownedBooks)) s.char.ownedBooks = [];
    if (s.char.livingWithParents === undefined) s.char.livingWithParents = true;
    if (s.char.livingChoicePrompted === undefined) s.char.livingChoicePrompted = s.char.age > 18;
    if (s.char.jalurPrestasi === undefined) s.char.jalurPrestasi = false;
    if (!Array.isArray(s.char.achievements)) {
      s.char.achievements = (s.edu?.medaliOlimpiade || []).map((m) => ({
        name: m.cabang, stage: m.tingkat, result: m.medali, medal: m.medali, year: m.tahun, isCertificateOnly: false
      }));
    }
    if (s.char.licenses) {
      if (!s.char.licenses.sims) s.char.licenses.sims = {};
      if (!s.char.licenses.simFailedYear) s.char.licenses.simFailedYear = {};
      if (s.char.licenses.simC && !s.char.licenses.sims.C) s.char.licenses.sims.C = { obtainedYear: (s.char.birthYear + s.char.age) - 1, obtainedAge: Math.max(15, s.char.age - 1) };
      if (s.char.licenses.simA && !s.char.licenses.sims.A) s.char.licenses.sims.A = { obtainedYear: (s.char.birthYear + s.char.age) - 1, obtainedAge: Math.max(17, s.char.age - 1) };
    }
    if (!s.char.skills) {
      s.char.skills = { jogging: 0, gym: 0, meditation: 0, gardening: 0, martial: {}, instruments: {}, cooking: {} };
    } else {
      if (s.char.skills.jogging === undefined) s.char.skills.jogging = 0;
      if (s.char.skills.gym === undefined) s.char.skills.gym = 0;
      if (s.char.skills.meditation === undefined) s.char.skills.meditation = 0;
      if (s.char.skills.gardening === undefined) s.char.skills.gardening = 0;
      if (!s.char.skills.martial) s.char.skills.martial = {};
      if (!s.char.skills.instruments) s.char.skills.instruments = {};
      if (!s.char.skills.cooking) s.char.skills.cooking = {};
      if (!s.char.skills.otherCourses) s.char.skills.otherCourses = {};
    }
    if (s.char.hidden && s.char.hidden.kreativitas === undefined) s.char.hidden.kreativitas = 48;
    if (s.char.brainrotStreak === undefined) s.char.brainrotStreak = 0;
    if (s.char.brainrotReadThisYear === undefined) s.char.brainrotReadThisYear = false;
    if (s.edu) {
      if (!Array.isArray(s.edu.usedQuizIds)) s.edu.usedQuizIds = [];
      if (!s.edu.prevSubjectScores) s.edu.prevSubjectScores = {};
      if (s.edu.lastReportCard === undefined) s.edu.lastReportCard = null;
      if (!s.edu.reportHistory || typeof s.edu.reportHistory !== 'object') s.edu.reportHistory = {};
      if (!s.edu.olympiadYearResults || typeof s.edu.olympiadYearResults !== 'object') s.edu.olympiadYearResults = {};
      if (!s.edu.attitudeTracker || typeof s.edu.attitudeTracker !== 'object') {
        s.edu.attitudeTracker = { disiplin: 0, tanggungJawab: 0, kejujuran: 0, sopanSantun: 0, kerjaSama: 0 };
      }
      if (!Array.isArray(s.edu.lastYearLes)) s.edu.lastYearLes = [];
      if (s.edu.lastYearLesYear === undefined) s.edu.lastYearLesYear = null;
      if (!s.edu.ekskulLevels || typeof s.edu.ekskulLevels !== 'object') s.edu.ekskulLevels = {};
      if (!Array.isArray(s.edu.ekskulAktif)) s.edu.ekskulAktif = [];
      const isEnrolledEdu = ['aktif_sekolah', 'aktif_kuliah'].includes(s.edu.statusAktif);
      const isImprisonedSave = (Number(s.char.inPrison) || 0) > 0;
      const migratedClubs = s.edu.ekskulAktif.filter(Boolean).map((k) => {
        const mappedId = LEGACY_EKSKUL_ID_MAP[k.id] || k.id;
        const catItem = EKSKUL_CATALOG.find((x) => x.id === mappedId);
        const prevSaved = s.edu.ekskulLevels[mappedId];
        const initXp = prevSaved?.xp ?? k.xp ?? Math.max(0, ((Number(k.tahunAktif) || 1) - 1) * 60 + ((Number(k.performa) || 48) >= 80 ? 120 : 0));
        const meta = getEkskulLevelMeta(initXp);
        s.edu.ekskulLevels[mappedId] = { xp: meta.xp, level: meta.level };
        return {
          ...k,
          id: mappedId,
          name: catItem ? catItem.name : String(k.name || mappedId).split('/')[0].trim(),
          xp: meta.xp,
          level: meta.level,
          levelLabel: meta.label,
          jabatan: meta.jabatan
        };
      });
      s.edu.ekskulAktif = (!isEnrolledEdu && !isImprisonedSave) ? [] : migratedClubs;
    }
    if (s.career) {
      if (!Array.isArray(s.career.coworkers)) s.career.coworkers = [];
      if (!Array.isArray(s.career.certifications)) s.career.certifications = [];
      if (!Array.isArray(s.career.blacklist)) s.career.blacklist = [];
      if (!Array.isArray(s.career.history)) s.career.history = [];
      if (s.career.spKantor === undefined) s.career.spKantor = 0;
      if (s.career.levelIndex === undefined) s.career.levelIndex = 0;
      if (s.career.yearsInLevel === undefined) s.career.yearsInLevel = s.career.years || 0;
    }
    if (s.quotas) {
      if (s.quotas.babyTotal === undefined) s.quotas.babyTotal = 0;
      if (!s.quotas.coworker) s.quotas.coworker = {};
      if (s.quotas.freelance === undefined) s.quotas.freelance = 0;
      if (s.quotas.promo === undefined) s.quotas.promo = 0;
      if (s.quotas.boss === undefined) s.quotas.boss = 0;
      if (s.quotas.studyGame === undefined) s.quotas.studyGame = 0;
      if (!s.quotas.lesPractice) s.quotas.lesPractice = {};
      if (!s.quotas.npcActionMap) s.quotas.npcActionMap = {};
      if (!s.quotas.pet) s.quotas.pet = {};
      if (!s.quotas.partner) s.quotas.partner = {};
    }
    const repairNick = (n) => {
      if (!n || !n.name || n.group === 'pets') return;
      if (!n.nickname || (!/^(Prof\.|Dr\.)/.test(n.nickname) && n.nickname.length === 4)) {
        n.nickname = getNameNickname(n.name);
      }
    };
    const repairAvatarV2 = (entity, fallbackSeed = 'entity') => {
      if (!entity || entity.group === 'pets' || entity.petSpecies) return;
      entity.avatarConfig = migrateLegacyAvatar(entity.avatarConfig || entity.avatar || {}, {
        age: entity.age ?? 20,
        gender: entity.gender || 'L',
        religion: entity.religion || null,
        seed: entity.id || entity.name || fallbackSeed
      });
      if (!entity.avatar || typeof entity.avatar !== 'object') {
        entity.avatar = avatarConfigToLegacy(entity.avatarConfig);
      }
    };
    repairAvatarV2(s.char, 'player');
    repairNick(s.char);
    (s.npcs || []).forEach((n) => {
      if (n.financeShared === undefined) n.financeShared = (n.group === 'parents');
      if (n.savings === undefined) n.savings = n.group === 'parents' ? Math.round((s.finance?.parentBudgetYearly || 36000000) * 1.4) : (n.age >= 22 && n.group !== 'pets' ? 18000000 : 0);
      if (n.group !== 'parents' && n.group !== 'pets' && n.age >= 22 && !n.monthlySalary) n.monthlySalary = 4200000;
      if (n.group === 'parents' && n.monthlySalary === undefined) {
        n.monthlySalary = n.job === 'Ibu Rumah Tangga' ? 0 : Math.round((s.finance?.parentBudgetYearly || 36000000) / 14);
        n.careerYears = n.careerYears || 5;
        n.careerLevel = n.careerLevel || 'Reguler';
      }
      if (n.group === 'partner') {
        if (n.country === undefined) n.country = 'Indonesia';
        if (n.abroadCity === undefined) n.abroadCity = null;
        if (n.inHousehold === undefined) n.inHousehold = (n.role === 'Suami' || n.role === 'Istri');
        if (n.reunionActiveYear === undefined) n.reunionActiveYear = null;
        if (n.visa === undefined) n.visa = null;
        if (typeof n.jointSavings !== 'number') n.jointSavings = 0;
        if (n.cheatedOnByPlayer === undefined) n.cheatedOnByPlayer = false;
        if (n.partnerCheatingActive === undefined) n.partnerCheatingActive = false;
        if (n.partnerCheatingDiscovered === undefined) n.partnerCheatingDiscovered = false;
        if (n.partnerCheatingHinted === undefined) n.partnerCheatingHinted = false;
        if (typeof n.ldrYears !== 'number') n.ldrYears = 0;
      }
      repairAvatarV2(n, n.id || n.name || 'npc');
      repairNick(n);
    });
    (s.edu?.classmates || []).forEach((n) => { repairAvatarV2(n, 'classmate'); repairNick(n); });
    (s.edu?.teachers || []).forEach((n) => { repairAvatarV2(n, 'teacher'); repairNick(n); });
    (s.career?.coworkers || []).forEach((n) => { repairAvatarV2(n, 'coworker'); repairNick(n); });
    const playerInId = !s.char?.country || s.char.country === 'Indonesia';
    const activeDomesticSchool = playerInId
      && ['aktif_sekolah', 'aktif_kuliah'].includes(s.edu?.statusAktif)
      && s.edu?.institusi?.scope !== 'abroad'
      && Boolean(s.char?.cityId);
    if (activeDomesticSchool) {
      const schoolCity = s.edu?.institusi?.cityId || s.char.cityId;
      const syncClassCity = (npc) => {
        if (!npc || (npc.country && npc.country !== 'Indonesia')) return;
        if (!npc.originRegion && npc.cityId && npc.cityId !== schoolCity) npc.originRegion = npc.cityId;
        npc.cityId = schoolCity;
      };
      const schoolIds = new Set();
      (s.edu?.classmates || []).forEach((c) => { if (c?.id) schoolIds.add(c.id); syncClassCity(c); });
      (s.edu?.teachers || []).forEach((t) => { if (t?.id) schoolIds.add(t.id); syncClassCity(t); });
      (s.npcs || []).forEach((n) => { if (n?.id && schoolIds.has(n.id)) syncClassCity(n); });
    }
    reconcileSharedNpcs(s);
  }
  if (s.finance) {
    if (typeof s.finance.cash !== 'number' || Number.isNaN(s.finance.cash)) s.finance.cash = 0;
    if (typeof s.finance.debt !== 'number' || Number.isNaN(s.finance.debt)) s.finance.debt = 0;
    if (s.finance.cash < 0) {
      s.finance.debt += Math.abs(Math.round(s.finance.cash));
      s.finance.cash = 0;
    }
    if (!s.finance.lifestyle) s.finance.lifestyle = 'sederhana';
    if (!s.finance.ledger || typeof s.finance.ledger !== 'object') s.finance.ledger = {};
    if (s.finance.lastYearSummary === undefined) s.finance.lastYearSummary = null;
    const yr = (s.char?.birthYear || 2000) + (s.char?.age || 0);
    if (!s.finance.ledger[String(yr)]) {
      s.finance.ledger[String(yr)] = {
        year: yr,
        openingBalance: Math.round(s.finance.cash),
        totalIn: 0,
        totalOut: 0,
        closingBalance: Math.round(s.finance.cash),
        debtAdded: 0,
        entries: []
      };
    }
    ensureMarketState(s, { migrateLegacySaham: true });
  }
  return s;
}

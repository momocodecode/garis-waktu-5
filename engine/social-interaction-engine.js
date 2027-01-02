// Mesin Interaksi Relasi NPC Modular (Revisi Tanpa Energi Sosial + Pereda Poin Alami + Intim 18+)
// Menangani penemuan selera deterministik, pereda poin alami (soft diminishing returns),
// tangga kedekatan bertingkat, aksi instan & mini-dialog 3 pilihan, aksi dewasa 18+, dan Jaga Relasi Otomatis.

import {
  SOCIAL_CATEGORIES,
  CONTEXTUAL_SOCIAL_CATEGORIES,
  getAllSocialInteractions,
  getSocialInteractionById
} from '../data/social-interactions-core.js?v=v45';
import { eraCost, rp } from '../data/eras.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import { addLog } from './journal.js?v=v45';
import {
  currentYear, applyStatDelta, getNpcCallName, isValidDatingPair,
  getParents, getPartner, getQuotaCount, bumpQuota
} from './rules.js?v=v45';
import { spendMoney, spendLiquidMoney, getLiquidFunds, ensureFinanceState } from './finance-engine.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { isSameLocationWithNpc, triggerParentPregnancySuspicion, evaluateBiologicalFertility } from './partner-engine.js?v=v45';
import { getOwnedPhonesList, ensurePhoneState } from './phone-engine.js?v=v45';
import { markNpcContact } from './systemic-logic.js?v=v45';

export const MAX_BEST_FRIENDS = 2;

export const TASTE_LEVELS = {
  belum_dicoba: {
    key: 'belum_dicoba',
    label: 'Belum Dicoba',
    tone: 'muted',
    baseDelta: 0,
    trustDelta: 0,
    respectDelta: 0,
    polarity: 'neutral'
  },
  sangat_suka: {
    key: 'sangat_suka',
    label: 'Sangat Suka',
    tone: 'mint',
    baseDelta: 8,
    trustDelta: 3,
    respectDelta: 2,
    polarity: 'positive'
  },
  suka: {
    key: 'suka',
    label: 'Suka',
    tone: 'cyan',
    baseDelta: 5,
    trustDelta: 2,
    respectDelta: 1,
    polarity: 'positive'
  },
  biasa: {
    key: 'biasa',
    label: 'Biasa',
    tone: 'neutral',
    baseDelta: 2,
    trustDelta: 0,
    respectDelta: 0,
    polarity: 'neutral'
  },
  kurang_suka: {
    key: 'kurang_suka',
    label: 'Kurang Suka',
    tone: 'amber',
    baseDelta: -2,
    trustDelta: -1,
    respectDelta: -1,
    polarity: 'negative'
  },
  benci: {
    key: 'benci',
    label: 'Benci',
    tone: 'red',
    baseDelta: -5,
    trustDelta: -3,
    respectDelta: -2,
    polarity: 'negative'
  }
};

export const AUTO_MAINTAIN_MODES = {
  mati: { id: 'mati', label: 'Mati', desc: 'Relasi tidak dirawat otomatis saat berganti umur.' },
  santai: { id: 'santai', label: 'Santai', desc: 'Menjaga komunikasi ringan otomatis tiap ganti umur agar tidak renggang.' },
  hangat: { id: 'hangat', label: 'Hangat', desc: 'Merawat kedekatan lebih intens secara otomatis tiap ganti umur.' }
};

// Pemetaan 10 watak asli NPC_TRAITS ke kecenderungan tag selera
const TRAIT_TAG_AFFINITY = {
  suportif: { hangat: 22, mendalam: 14, aktif: 10, santai: 8, intim: 8, konfrontatif: -16, usil: -6 },
  'keras kepala': { mendalam: 14, konfrontatif: 12, aktif: 10, hangat: -6, usil: -18, romantis: -8, intim: -8 },
  hangat: { hangat: 26, romantis: 16, intim: 14, santai: 12, kreatif: 8, konfrontatif: -22, usil: -6 },
  pelit: { materi: 20, santai: 10, hangat: 4, aktif: 6, luar_ruang: -6, usil: -10 },
  gengsian: { materi: 16, mendalam: 10, kreatif: 8, usil: -22, humoris: -6, konfrontatif: -12, intim: -12 },
  posesif: { romantis: 24, intim: 18, hangat: 14, mendalam: 10, santai: -4, konfrontatif: -20, usil: -14 },
  setia: { hangat: 22, mendalam: 18, romantis: 16, intim: 10, religius: 10, konfrontatif: -18, usil: -8 },
  emosional: { hangat: 16, romantis: 16, intim: 10, kreatif: 10, konfrontatif: -24, usil: -18 },
  'pengaruh buruk': { usil: 24, intim: 16, humoris: 14, santai: 12, aktif: 8, religius: -20, mendalam: -10 },
  humoris: { humoris: 26, usil: 16, intim: 10, santai: 14, kreatif: 10, konfrontatif: -14 }
};

const FAMILY_GROUPS = new Set([
  'parents', 'step_parents', 'siblings', 'step_siblings',
  'grandparents', 'grandchildren', 'nieces', 'extended', 'in_laws',
  'children', 'step_children'
]);

const INTIMATE_PARTNER_ROLES = new Set(['Pacar', 'Tunangan', 'Calon Taaruf', 'Suami', 'Istri', 'Selingkuhan']);

function stableHash(str) {
  const s = String(str || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function getTasteMeta(tasteKey) {
  return TASTE_LEVELS[tasteKey] || TASTE_LEVELS.belum_dicoba;
}

export function ensureNpcInteractionFields(npc) {
  if (!npc || typeof npc !== 'object') return null;
  if (!npc.discoveredTastes || typeof npc.discoveredTastes !== 'object') {
    npc.discoveredTastes = {};
  }
  if (!['mati', 'santai', 'hangat'].includes(npc.autoMaintain)) {
    npc.autoMaintain = 'mati';
  }
  if (npc.lastInteraction !== null && typeof npc.lastInteraction !== 'object') {
    npc.lastInteraction = null;
  }
  if (typeof npc.interactionsThisYear !== 'number' || Number.isNaN(npc.interactionsThisYear) || npc.interactionsThisYear < 0) {
    npc.interactionsThisYear = 0;
  }
  return npc;
}

export function ensureSocialState(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.social || typeof state.social !== 'object') {
    state.social = {
      lastResetAge: Number(state.char?.age ?? 0),
      totalInteractions: 0,
      categoryCounts: {},
      lastAutoReport: []
    };
  }
  const soc = state.social;
  if (typeof soc.totalInteractions !== 'number' || Number.isNaN(soc.totalInteractions)) {
    soc.totalInteractions = 0;
  }
  if (!soc.categoryCounts || typeof soc.categoryCounts !== 'object') {
    soc.categoryCounts = {};
  }
  if (!Array.isArray(soc.lastAutoReport)) {
    soc.lastAutoReport = [];
  }
  return soc;
}

/**
 * Pereda Poin Alami (Soft Diminishing Returns) per NPC per Umur.
 * - Interaksi 1..4 : 100% poin
 * - Interaksi 5..8 : 40% poin
 * - Interaksi 9+   : 0..10% poin (tetap bisa ngobrol sepuasnya tanpa blokir!)
 */
export function getDiminishingReturnsInfo(npc) {
  const count = Math.max(0, Math.round(Number(npc?.interactionsThisYear || 0)));
  const nextCount = count + 1;
  if (nextCount <= 4) {
    return { count, nextCount, multiplier: 1.0, pct: 100, tier: 'full', label: 'Respons Penuh' };
  }
  if (nextCount <= 8) {
    return { count, nextCount, multiplier: 0.4, pct: 40, tier: 'reduced', label: 'Respons Menurun' };
  }
  return { count, nextCount, multiplier: 0.1, pct: 10, tier: 'minimal', label: 'Obrolan Santai' };
}

function applyDiminishingDelta(rawDelta, nextCount) {
  const val = Math.round(Number(rawDelta || 0));
  if (val === 0) return 0;
  if (val > 0) {
    if (nextCount <= 4) return val;
    if (nextCount <= 8) return Math.max(1, Math.round(val * 0.4));
    // Interaksi ke-9+: 0–10% poin (hanya aksi sangat berdampak yang memberi +1)
    return val >= 6 ? 1 : 0;
  }
  // Dampak negatif tetap terasa agar konflik tidak bebas konsekuensi
  if (nextCount <= 4) return val;
  if (nextCount <= 8) return Math.min(-1, Math.round(val * 0.6));
  return Math.min(-1, Math.round(val * 0.5));
}

export function hasWorkingPhone(state) {
  if (!state) return false;
  ensurePhoneState(state);
  if (state.phone?.owned) return true;
  return getOwnedPhonesList(state).length > 0;
}

export function isSameHouseWithNpc(state, npc) {
  if (!state || !npc) return false;
  if (!isSameLocationWithNpc(state, npc)) return false;
  if (npc.inHousehold) return true;
  if (npc.group === 'parents' && state.char?.livingWithParents !== false) return true;
  if (npc.group === 'partner' && ['Suami', 'Istri'].includes(npc.role)) return true;
  if (npc.group === 'children' && Number(npc.age || 0) < 20) return true;
  return false;
}

export function getNpcLocationBadge(state, npc) {
  if (!state || !npc) return { mode: 'in_person', label: 'Satu Kota', tone: 'cyan' };
  const sameLoc = isSameLocationWithNpc(state, npc);
  if (!sameLoc) {
    return { mode: 'ldr', label: 'LDR', tone: 'amber' };
  }
  if (isSameHouseWithNpc(state, npc)) {
    return { mode: 'same_house', label: 'Serumah', tone: 'mint' };
  }
  return { mode: 'in_person', label: 'Tatap Muka', tone: 'cyan' };
}

export function isMarriedNpc(npc) {
  return Boolean(npc && npc.group === 'partner' && (npc.role === 'Suami' || npc.role === 'Istri'));
}

export function isAffairNpc(npc) {
  return Boolean(npc && (npc.role === 'Selingkuhan' || npc.isAffairPartner === true || npc.exKind === 'affair'));
}

/**
 * Gerbang ketat kategori Intim (khusus dewasa 18+ & pasangan/selingkuhan).
 * Tidak pernah terbuka untuk keluarga, teman biasa, atau karakter < 18 tahun.
 */
export function isIntimatePartnerNpc(state, npc) {
  if (!state || !npc || !npc.alive) return false;
  if (Number(state.char?.age || 0) < 18) return false;
  if (Number(npc.age || 0) < 18) return false;
  if (FAMILY_GROUPS.has(npc.group) || npc.group === 'pets' || npc.petSpecies) return false;
  if (npc.group === 'partner' && INTIMATE_PARTNER_ROLES.has(npc.role)) return true;
  if (isAffairNpc(npc)) return true;
  return false;
}

export function isLowRelationshipPartner(npc) {
  if (!npc || npc.group !== 'partner') return false;
  return (npc.closeness ?? 50) < 55
    || (npc.trust ?? 50) < 55
    || Boolean(npc.cheatedOnByPlayer)
    || Boolean(npc.partnerCheatingDiscovered);
}

export function hasSharedChildWithNpc(state, npc) {
  if (!state || !npc) return false;
  if (npc.hasChildWithPlayer) return true;
  return (state.npcs || []).some(
    (c) => c && (c.group === 'children' || c.group === 'step_children') && c.otherParentId === npc.id
  );
}

export function getNpcContextMode(state, npc) {
  if (!npc || npc.group === 'pets' || npc.petSpecies) return 'pet';
  if (npc.group === 'exes') return 'ex';
  const targetAge = Number(npc.age ?? 0);
  if (targetAge <= 2) return 'baby';
  if (targetAge >= 3 && targetAge <= 5) return 'toddler';
  if (targetAge >= 6 && targetAge <= 12) return 'child';
  return 'standard';
}

export function getSocialActionCost(state, action) {
  const raw = Math.max(0, Number(action?.moneyCost || 0));
  if (raw <= 0) return 0;
  if (action?.useLiquidMoney) {
    return eraCost(raw, currentYear(state));
  }
  return raw;
}

export function getNpcRoleKeys(state, npc) {
  const keys = new Set(['any']);
  if (!npc) return keys;
  const g = npc.group || '';
  if (g === 'exes') {
    keys.add('ex');
    return keys;
  }
  if (g === 'parents' || g === 'step_parents') {
    keys.add('parent');
    keys.add('family');
  } else if (g === 'siblings' || g === 'step_siblings') {
    keys.add('sibling');
    keys.add('family');
  } else if (g === 'children' || g === 'step_children') {
    keys.add('child');
    keys.add('family');
  } else if (FAMILY_GROUPS.has(g)) {
    keys.add('family');
  }

  if (g === 'partner') {
    keys.add('partner');
    keys.add('crush');
  }
  if (g === 'friends' || g === 'classmates') {
    keys.add('friend');
  }
  if (g === 'coworkers' || g === 'teachers') {
    keys.add('colleague');
  }

  const isCoworkerList = Boolean(state?.career?.coworkers?.some((x) => x.id === npc.id));
  if (isCoworkerList) keys.add('colleague');

  if (isIntimatePartnerNpc(state, npc)) {
    keys.add('intimate_partner');
  }

  // Gebetan (crush): non-keluarga, tidak bermusuhan, valid berpacaran, cukup dekat, usia target >= 13
  if (
    !FAMILY_GROUPS.has(g)
    && g !== 'partner'
    && g !== 'pets'
    && !npc.isEnemy
    && Number(state?.char?.age || 0) >= 13
    && Number(npc.age || 0) >= 13
    && isValidDatingPair(state, npc)
    && Number(npc.closeness || 0) >= 35
  ) {
    keys.add('crush');
  }
  return keys;
}

export function isActionEligibleForNpc(state, npc, action) {
  if (!state || !npc || !action) return false;
  if (!npc.alive || npc.group === 'pets' || npc.petSpecies) return false;

  const ctxMode = getNpcContextMode(state, npc);
  if (ctxMode === 'baby') {
    if (action.category !== 'asuh_bayi') return false;
  } else if (ctxMode === 'toddler') {
    if (action.category !== 'asuh_balita') return false;
  } else if (ctxMode === 'ex') {
    if (action.category !== 'mantan') return false;
    if (npc.blocked && !action.allowWhenBlocked) return false;
    if (action.coParentingOnly && !hasSharedChildWithNpc(state, npc)) return false;
  } else {
    if (action.category === 'asuh_bayi' || action.category === 'asuh_balita' || action.category === 'mantan') {
      return false;
    }
  }

  const age = Number(state.char?.age ?? 0);
  const targetAge = Number(npc.age ?? 0);
  if (typeof action.minAge === 'number' && age < action.minAge) return false;
  if (typeof action.maxAge === 'number' && age > action.maxAge) return false;
  if (typeof action.targetMinAge === 'number' && targetAge < action.targetMinAge) return false;
  if (typeof action.targetMaxAge === 'number' && targetAge > action.targetMaxAge) return false;
  if (action.blockInPrison && Number(state.char?.inPrison || 0) > 0) return false;

  // Gerbang ekstra ketat untuk kategori Intim
  if (action.category === 'intim' && !isIntimatePartnerNpc(state, npc)) return false;

  const roleKeys = getNpcRoleKeys(state, npc);
  const actionRoles = Array.isArray(action.roles) && action.roles.length ? action.roles : ['any'];
  const roleOk = actionRoles.some((r) => roleKeys.has(r));
  if (!roleOk) return false;

  if (action.requiresLowRel && !isLowRelationshipPartner(npc)) return false;
  if (action.marriedOnly && !isMarriedNpc(npc)) return false;

  const sameLoc = isSameLocationWithNpc(state, npc);
  const sameHouse = isSameHouseWithNpc(state, npc);
  const locMode = action.locationMode || 'any';
  if (locMode === 'in_person' && !sameLoc) return false;
  if (locMode === 'same_house' && !sameHouse) return false;
  if (locMode === 'same_house_or_partner_in_person' && !(sameHouse || (npc.group === 'partner' && sameLoc))) return false;
  if (locMode === 'ldr' && sameLoc) return false;

  if (action.requiresHighIntimacyOrMarried) {
    const okHigh = isMarriedNpc(npc) || sameHouse || Number(npc.closeness ?? 0) >= 70;
    if (!okHigh) return false;
  }

  if (action.requiresSecretOrAffair) {
    const isBackstreet = npc.group === 'partner'
      && !isMarriedNpc(npc)
      && (!npc.familyBlessed || state.char?.livingWithParents);
    if (!(isAffairNpc(npc) || isBackstreet)) return false;
  }

  const hasPhone = hasWorkingPhone(state);
  if (action.requiresPhone && !hasPhone) return false;
  if (action.requiresPhoneForLdr && !sameLoc && !hasPhone) return false;

  return true;
}

// Penemuan selera deterministik per NPC x Aksi (termasuk pengaruh openMinded untuk Intim)
export function evaluateNpcActionTaste(npc, action) {
  if (!npc || !action) return 'biasa';
  ensureNpcInteractionFields(npc);

  const traitKey = String(npc.trait || 'suportif').toLowerCase();
  const affinityMap = TRAIT_TAG_AFFINITY[traitKey] || {};
  const tags = Array.isArray(action.tasteTags) ? action.tasteTags : [];

  let score = 52;
  if (action.category === 'konflik') score = 20;
  else if (action.category === 'usil') score = 40;
  else if (action.category === 'akrab' || action.category === 'berbagi') score = 58;
  else if (action.category === 'intim') score = 48;

  for (const tag of tags) {
    if (typeof affinityMap[tag] === 'number') {
      score += affinityMap[tag];
    }
    if (tag === 'religius') {
      score += Math.round(((Number(npc.religiosity ?? 50) - 50) / 50) * 24);
    }
    if (tag === 'usil') {
      score += Math.round(((Number(npc.craziness ?? 40) - 45) / 50) * 18);
      if (Number(npc.religiosity ?? 50) >= 75) score -= 8;
    }
    if (tag === 'kreatif' || tag === 'mendalam') {
      score += Math.round(((Number(npc.openMinded ?? 50) - 50) / 50) * 14);
    }
    if (tag === 'intim') {
      const om = Number(npc.openMinded ?? 50);
      const rel = Number(npc.religiosity ?? 50);
      score += Math.round(((om - 50) / 50) * 32);
      if (isMarriedNpc(npc)) {
        score += 12;
      } else if (rel >= 65) {
        score -= Math.round(((rel - 55) / 45) * 24);
      }
    }
    if (tag === 'konfrontatif') {
      if (action.id === 'konflik_debat_pendapat' && Number(npc.openMinded ?? 50) >= 65) {
        score += 18;
      }
      if (npc.group === 'parents') score -= 12;
    }
    if (tag === 'romantis' && npc.group === 'partner') {
      score += 12;
    }
  }

  // Variasi deterministik unik per kombinasi NPC + Aksi (-12 .. +12)
  const h = stableHash(`${npc.id || 'npc'}:${action.id}`);
  const jitter = (h % 25) - 12;
  score += jitter;

  if (score >= 76) return 'sangat_suka';
  if (score >= 58) return 'suka';
  if (score >= 42) return 'biasa';
  if (score >= 25) return 'kurang_suka';
  return 'benci';
}

export function getDiscoveredTaste(npc, actionId) {
  if (!npc || !actionId) return 'belum_dicoba';
  ensureNpcInteractionFields(npc);
  return npc.discoveredTastes[actionId] || 'belum_dicoba';
}

export function countLivingBestFriends(state) {
  if (!state?.npcs) return 0;
  return state.npcs.filter((n) => n.alive && n.isBestFriend).length;
}

export function getClosenessTierInfo(state, npc) {
  const c = clamp(Math.round(Number(npc?.closeness ?? 0)), 0, 100);
  if (!npc) {
    return { track: 'social', key: 'kenalan', label: 'Kenalan', rank: 0, progressPct: 0, nextLabel: 'Teman', nextTarget: 25, sahabatSlotFull: false };
  }

  if (npc.group === 'partner') {
    if (npc.role === 'Suami' || npc.role === 'Istri') {
      return { track: 'romantic', key: 'menikah', label: 'Menikah', rank: 4, progressPct: c, nextLabel: null, nextTarget: 100, sahabatSlotFull: false };
    }
    if (npc.role === 'Tunangan' || npc.role === 'Calon Taaruf') {
      return { track: 'romantic', key: 'tunangan', label: 'Tunangan', rank: 3, progressPct: c, nextLabel: 'Menikah', nextTarget: 100, sahabatSlotFull: false };
    }
    if (npc.role === 'Pacar') {
      if (c >= 80) {
        return { track: 'romantic', key: 'serius', label: 'Serius', rank: 2, progressPct: Math.round(((c - 80) / 20) * 100), nextLabel: 'Tunangan', nextTarget: 100, sahabatSlotFull: false };
      }
      return { track: 'romantic', key: 'pacar', label: 'Pacar', rank: 1, progressPct: Math.round((c / 80) * 100), nextLabel: 'Serius', nextTarget: 80, sahabatSlotFull: false };
    }
    return { track: 'romantic', key: 'dekat', label: 'Dekat', rank: 0, progressPct: c, nextLabel: 'Pacar', nextTarget: 65, sahabatSlotFull: false };
  }

  if (FAMILY_GROUPS.has(npc.group)) {
    if (c >= 85) return { track: 'family', key: 'sangat_akrab', label: 'Sangat Akrab', rank: 3, progressPct: 100, nextLabel: null, nextTarget: 100, sahabatSlotFull: false };
    if (c >= 55) return { track: 'family', key: 'dekat', label: 'Dekat', rank: 2, progressPct: Math.round(((c - 55) / 30) * 100), nextLabel: 'Sangat Akrab', nextTarget: 85, sahabatSlotFull: false };
    if (c >= 25) return { track: 'family', key: 'biasa', label: 'Biasa', rank: 1, progressPct: Math.round(((c - 25) / 30) * 100), nextLabel: 'Dekat', nextTarget: 55, sahabatSlotFull: false };
    return { track: 'family', key: 'renggang', label: 'Renggang', rank: 0, progressPct: Math.round((c / 25) * 100), nextLabel: 'Biasa', nextTarget: 25, sahabatSlotFull: false };
  }

  const bfCount = countLivingBestFriends(state);
  const canBeSahabat = npc.group === 'friends' && npc.inRelasi !== false && !npc.isEnemy;
  if (npc.isBestFriend && c >= 55) {
    return { track: 'social', key: 'sahabat', label: 'Sahabat', rank: 3, progressPct: 100, nextLabel: null, nextTarget: 100, sahabatSlotFull: false };
  }
  if (c >= 85 && canBeSahabat) {
    if (bfCount < MAX_BEST_FRIENDS) {
      return { track: 'social', key: 'sahabat', label: 'Sahabat', rank: 3, progressPct: 100, nextLabel: null, nextTarget: 100, sahabatSlotFull: false };
    }
    return { track: 'social', key: 'teman_dekat', label: 'Teman Dekat', rank: 2, progressPct: 100, nextLabel: null, nextTarget: 85, sahabatSlotFull: true };
  }
  if (c >= 55) {
    return {
      track: 'social',
      key: 'teman_dekat',
      label: 'Teman Dekat',
      rank: 2,
      progressPct: Math.round(((Math.min(c, 85) - 55) / 30) * 100),
      nextLabel: canBeSahabat && bfCount < MAX_BEST_FRIENDS ? 'Sahabat' : null,
      nextTarget: 85,
      sahabatSlotFull: canBeSahabat && bfCount >= MAX_BEST_FRIENDS
    };
  }
  if (c >= 25) {
    return { track: 'social', key: 'teman', label: 'Teman', rank: 1, progressPct: Math.round(((c - 25) / 30) * 100), nextLabel: 'Teman Dekat', nextTarget: 55, sahabatSlotFull: false };
  }
  return { track: 'social', key: 'kenalan', label: 'Kenalan', rank: 0, progressPct: Math.round((c / 25) * 100), nextLabel: 'Teman', nextTarget: 25, sahabatSlotFull: false };
}

export function getAvailableSocialCategories(state, npc) {
  if (!state || !npc) return [];
  ensureNpcInteractionFields(npc);
  const ctxMode = getNpcContextMode(state, npc);
  let catPool = SOCIAL_CATEGORIES;
  if (ctxMode === 'baby') {
    catPool = CONTEXTUAL_SOCIAL_CATEGORIES.filter((c) => c.id === 'asuh_bayi');
  } else if (ctxMode === 'toddler') {
    catPool = CONTEXTUAL_SOCIAL_CATEGORIES.filter((c) => c.id === 'asuh_balita');
  } else if (ctxMode === 'ex') {
    catPool = CONTEXTUAL_SOCIAL_CATEGORIES.filter((c) => c.id === 'mantan');
  }

  const all = getAllSocialInteractions();
  const categories = [];

  for (const cat of catPool) {
    if (cat.adultIntimateOnly && !isIntimatePartnerNpc(state, npc)) continue;
    const items = all
      .filter((a) => a.category === cat.id && isActionEligibleForNpc(state, npc, a))
      .map((a) => {
        const discoveredKey = a.mode === 'delegate' ? 'belum_dicoba' : getDiscoveredTaste(npc, a.id);
        const effectiveCost = getSocialActionCost(state, a);
        const quotaDone = Boolean(
          a.oncePerYear && a.quotaKey
          && getQuotaCount(state.quotas?.act || {}, `${a.quotaKey}_${npc.id}`) >= 1
        );
        let displayLabel = a.label;
        if (a.id === 'ex_blokir') {
          displayLabel = npc.blocked ? 'Buka Blokir Kontak' : 'Blokir Kontak';
        } else if (a.id === 'berbagi_beri_uang' && ctxMode === 'child') {
          displayLabel = 'Beri Uang Jajan';
        }
        return {
          ...a,
          label: displayLabel,
          effectiveCost,
          quotaDone,
          discoveredTaste: discoveredKey,
          tasteMeta: getTasteMeta(discoveredKey)
        };
      });
    if (!items.length) continue;
    const nativeItems = items.filter((it) => it.mode !== 'delegate');
    const discoveredCount = nativeItems.filter((it) => it.discoveredTaste !== 'belum_dicoba').length;
    categories.push({
      ...cat,
      items,
      discoveredCount,
      discoverableTotal: nativeItems.length,
      totalCount: items.length
    });
  }
  return categories;
}

function findNpcForSocial(state, npcId) {
  if (!state || !npcId) return null;
  const direct = (state.npcs || []).find((n) => n.id === npcId);
  if (direct) return direct;
  const cm = (state.edu?.classmates || []).find((n) => n.id === npcId);
  if (cm) return cm;
  const tc = (state.edu?.teachers || []).find((n) => n.id === npcId);
  if (tc) return tc;
  const cw = (state.career?.coworkers || []).find((n) => n.id === npcId);
  if (cw) return cw;
  return null;
}

function interpolateText(template, callName) {
  return String(template || '').replaceAll('{name}', callName || 'dia');
}

function pickInstantReaction(state, npc, action, tasteKey) {
  const pool = action?.reactions?.[tasteKey] || action?.reactions?.biasa || ['Kalian sempat berbincang sejenak.'];
  const idx = (Number(state.social?.totalInteractions || 0) + Number(state.char?.age || 0) + stableHash(npc.id)) % pool.length;
  return interpolateText(pool[idx], getNpcCallName(state, npc));
}

function buildStatDeltaBadges(closenessDelta, trustDelta, respectDelta, statDelta) {
  const badges = [];
  if (closenessDelta !== 0) {
    badges.push({ key: 'closeness', label: 'Kedekatan', delta: closenessDelta, goodWhenPos: true });
  }
  if (trustDelta) {
    badges.push({ key: 'trust', label: 'Percaya', delta: trustDelta, goodWhenPos: true });
  }
  if (respectDelta) {
    badges.push({ key: 'respect', label: 'Hormat', delta: respectDelta, goodWhenPos: true });
  }
  if (statDelta && typeof statDelta === 'object') {
    if (statDelta.kebahagiaan) badges.push({ key: 'happy', label: 'Bahagia', delta: statDelta.kebahagiaan, goodWhenPos: true });
    if (statDelta.stres) badges.push({ key: 'stress', label: 'Stres', delta: statDelta.stres, goodWhenPos: false });
    if (statDelta.kecerdasan) badges.push({ key: 'smart', label: 'Cerdas', delta: statDelta.kecerdasan, goodWhenPos: true });
    if (statDelta.kesehatan) badges.push({ key: 'health', label: 'Sehat', delta: statDelta.kesehatan, goodWhenPos: true });
  }
  return badges;
}

function finalizeSocialOutcome(state, npc, action, opts) {
  const soc = ensureSocialState(state);
  ensureNpcInteractionFields(npc);
  const beforeTier = getClosenessTierInfo(state, npc);

  const dimInfo = getDiminishingReturnsInfo(npc);
  const scaledDelta = opts.skipDiminishing
    ? Math.round(Number(opts.closenessDelta || 0))
    : applyDiminishingDelta(opts.closenessDelta, dimInfo.nextCount);
  const scaledTrust = opts.skipDiminishing
    ? Math.round(Number(opts.trustDelta || 0))
    : applyDiminishingDelta(opts.trustDelta || 0, dimInfo.nextCount);
  const scaledRespect = opts.skipDiminishing
    ? Math.round(Number(opts.respectDelta || 0))
    : applyDiminishingDelta(opts.respectDelta || 0, dimInfo.nextCount);

  npc.interactionsThisYear = dimInfo.nextCount;
  soc.totalInteractions += 1;
  soc.categoryCounts[action.category] = (soc.categoryCounts[action.category] || 0) + 1;

  const firstDiscovery = !npc.discoveredTastes[action.id];
  npc.discoveredTastes[action.id] = opts.tasteKey;

  const prevCloseness = Number(npc.closeness ?? 50);
  npc.closeness = clamp(Math.round(prevCloseness + scaledDelta), 0, 100);
  npc.trust = clamp(Math.round(Number(npc.trust ?? 60) + scaledTrust), 0, 100);
  npc.respect = clamp(Math.round(Number(npc.respect ?? 60) + scaledRespect), 0, 100);
  if (opts.npcStressDelta) {
    npc.stress = clamp(Math.round(Number(npc.stress ?? 30) + opts.npcStressDelta), 0, 100);
  }
  if (!opts.skipContactMark) {
    markNpcContact(state, npc);
  }
  if (opts.memoryText) {
    if (!Array.isArray(npc.memories)) npc.memories = [];
    npc.memories.unshift(`${currentYear(state)}: ${opts.memoryText}`);
    if (npc.memories.length > 20) npc.memories = npc.memories.slice(0, 20);
  }

  // Promosi otomatis ke Sahabat jika melewati 85 dan slot Sahabat masih < 2
  let sahabatSlotFull = false;
  const canPromoteSahabat = npc.group === 'friends' && npc.inRelasi !== false && !npc.isEnemy && !npc.isBestFriend;
  if (canPromoteSahabat && npc.closeness >= 85) {
    if (countLivingBestFriends(state) < MAX_BEST_FRIENDS) {
      npc.isBestFriend = true;
    } else {
      sahabatSlotFull = true;
    }
  }

  const afterTier = getClosenessTierInfo(state, npc);
  const tierUp = afterTier.rank > beforeTier.rank
    ? { from: beforeTier.label, to: afterTier.label, track: afterTier.track }
    : null;

  // Dampak stat pemain (skala lembut jika interaksi > 8 agar tidak exploit stres/bahagia tak terbatas)
  let effectiveStatDelta = opts.statDelta ? { ...opts.statDelta } : null;
  if (effectiveStatDelta && dimInfo.nextCount > 8) {
    for (const k of Object.keys(effectiveStatDelta)) {
      const v = effectiveStatDelta[k];
      if ((k === 'kebahagiaan' && v > 0) || (k === 'stres' && v < 0) || (k === 'kecerdasan' && v > 0)) {
        effectiveStatDelta[k] = v > 0 ? Math.min(1, Math.round(v * 0.1)) : Math.max(-1, Math.round(v * 0.1));
      }
    }
  }
  if (effectiveStatDelta) {
    applyStatDelta(state, effectiveStatDelta);
  }

  const signals = Array.isArray(opts.habitSignals) ? opts.habitSignals : [];
  for (const sig of signals) {
    if (sig && dimInfo.nextCount <= 6) {
      addHabitSignal(state, sig, 1, { reason: `${action.label} bersama ${getNpcCallName(state, npc)}`, silent: true });
    }
  }

  const ageNow = Number(state.char?.age ?? 0);
  const tasteMeta = getTasteMeta(opts.tasteKey);
  if (!opts.skipLastInteraction) {
    npc.lastInteraction = {
      actionId: action.id,
      label: action.label,
      category: action.category,
      age: ageNow,
      delta: scaledDelta,
      taste: opts.tasteKey,
      tasteLabel: tasteMeta.label,
      reaction: opts.reaction
    };
  }

  const callName = getNpcCallName(state, npc);
  const deltaSign = scaledDelta >= 0 ? `+${scaledDelta}` : `${scaledDelta}`;
  const logTone = opts.logTone || (scaledDelta >= 3 ? 'good' : scaledDelta < 0 ? 'warn' : 'info');
  const logLine = opts.customLog || `${action.label} bersama ${callName}: ${opts.reaction} (Kedekatan ${deltaSign}).`;
  addLog(state, logLine, { tone: logTone });

  if (tierUp) {
    addLog(
      state,
      `Kedekatan dengan ${callName} meningkat dari ${tierUp.from} menjadi ${tierUp.to}.`,
      { tone: 'good' }
    );
  }

  const statBadges = buildStatDeltaBadges(scaledDelta, scaledTrust, scaledRespect, effectiveStatDelta);

  return {
    ok: true,
    action,
    mode: action.mode,
    taste: opts.tasteKey,
    tasteMeta,
    firstDiscovery,
    delta: scaledDelta,
    rawDelta: opts.closenessDelta,
    diminishing: dimInfo,
    trustDelta: scaledTrust,
    respectDelta: scaledRespect,
    statDelta: effectiveStatDelta,
    statBadges,
    npcPrompt: opts.npcPrompt || null,
    playerBubble: opts.playerBubble || interpolateText(action.playerLine || action.label, callName),
    reaction: opts.reaction,
    extraNote: opts.extraNote || null,
    pregnancyOutcome: opts.pregnancyOutcome || null,
    reconciled: opts.reconciled ?? undefined,
    blocked: opts.blocked ?? undefined,
    blockedChanged: opts.blocked !== undefined ? true : undefined,
    tierBefore: beforeTier,
    tierAfter: afterTier,
    tierUp,
    sahabatSlotFull,
    moneySpent: opts.moneySpent || 0
  };
}

function validateInteractionPrerequisites(state, npc, action) {
  if (!npc || !npc.alive) {
    return { ok: false, reason: 'invalid_npc', msg: 'Karakter tidak dapat diajak berinteraksi saat ini.' };
  }
  if (!action) {
    return { ok: false, reason: 'invalid_action', msg: 'Interaksi tidak ditemukan.' };
  }
  if (!isActionEligibleForNpc(state, npc, action)) {
    return { ok: false, reason: 'not_eligible', msg: 'Interaksi ini tidak sesuai dengan kondisi, usia, atau lokasi saat ini.' };
  }
  if (action.oncePerYear && action.quotaKey) {
    const qKey = `${action.quotaKey}_${npc.id}`;
    if (getQuotaCount(state.quotas?.act || {}, qKey) >= 1) {
      return { ok: false, reason: 'quota_used', msg: `${action.label} sudah dilakukan tahun ini.` };
    }
  }
  const moneyCost = getSocialActionCost(state, action);
  if (moneyCost > 0) {
    ensureFinanceState(state);
    if (action.useLiquidMoney) {
      if (getLiquidFunds(state).total < moneyCost) {
        return {
          ok: false,
          reason: 'no_money',
          msg: `Dana tunai/bank tidak cukup (butuh ${rp(moneyCost)}).`
        };
      }
    } else if (Number(state.finance?.cash || 0) < moneyCost) {
      return {
        ok: false,
        reason: 'no_money',
        msg: `Uang tunai belum cukup (butuh Rp ${moneyCost.toLocaleString('id-ID')}).`
      };
    }
  }
  return { ok: true, moneyCost };
}

export function performInstantSocialInteraction(state, npcId, actionId, opts = {}) {
  const npc = findNpcForSocial(state, npcId);
  const action = getSocialInteractionById(actionId);
  const check = validateInteractionPrerequisites(state, npc, action);
  if (!check.ok) return check;
  if (action.mode !== 'instant') {
    return { ok: false, reason: 'requires_dialog', msg: 'Interaksi ini membutuhkan pilihan dialog.' };
  }

  const callName = getNpcCallName(state, npc);

  // Guard khusus Ajak Balikan: tolak bersih jika pemain sudah punya pasangan aktif (anti bigami)
  if (action.specialMechanic === 'ex_balikan') {
    const activePartner = getPartner(state);
    if (activePartner && activePartner.id !== npc.id) {
      return {
        ok: false,
        reason: 'has_partner',
        msg: `Kamu sudah memiliki pasangan aktif (${getNpcCallName(state, activePartner)}). Putus atau cerai dulu sebelum mengajak mantan balikan.`
      };
    }
  }

  let moneySpent = 0;
  if (check.moneyCost > 0) {
    const pay = action.useLiquidMoney
      ? spendLiquidMoney(state, 'Sosial & Keluarga', `${action.label} bersama ${callName}`, check.moneyCost, { mandatory: false })
      : spendMoney(state, 'Sosial & Keluarga', `${action.label} bersama ${callName}`, check.moneyCost);
    if (!pay?.ok) {
      return { ok: false, reason: 'no_money', msg: pay?.msg || 'Dana tunai/bank tidak mencukupi.' };
    }
    moneySpent = check.moneyCost;
  }

  const tasteKey = evaluateNpcActionTaste(npc, action);
  const tasteMeta = getTasteMeta(tasteKey);
  let closenessDelta = tasteMeta.baseDelta;
  let trustDelta = tasteMeta.trustDelta;
  let respectDelta = tasteMeta.respectDelta;
  let reaction = pickInstantReaction(state, npc, action, tasteKey);
  let statDelta = {};
  let extraNote = null;
  let customLog = null;
  let memoryText = null;
  let skipDiminishing = false;
  let skipContactMark = false;
  let skipLastInteraction = false;
  let reconciled;
  let blocked;
  let logTone = null;

  if (closenessDelta >= 5) {
    statDelta.kebahagiaan = 3;
    statDelta.stres = -2;
  } else if (closenessDelta >= 2) {
    statDelta.kebahagiaan = 1;
    statDelta.stres = -1;
  } else if (closenessDelta <= -4) {
    statDelta.kebahagiaan = -2;
    statDelta.stres = 2;
  } else if (closenessDelta < 0) {
    statDelta.stres = 1;
  }

  // ===== Mekanik khusus Asuh Bayi & Dunia Balita (RELASI-3) =====
  if (action.specialMechanic === 'care_bayi' || action.specialMechanic === 'care_balita' || action.specialMechanic === 'bayi_posyandu') {
    const cp = action.careProfile || {};
    closenessDelta = Math.max(3, Number(cp.closeness ?? 6));
    trustDelta = Number(cp.trust ?? 2);
    respectDelta = 0;
    statDelta = cp.statDelta ? { ...cp.statDelta } : { kebahagiaan: 2 };
    const positiveTaste = tasteKey === 'benci' || tasteKey === 'kurang_suka' ? 'suka' : tasteKey;
    reaction = pickInstantReaction(state, npc, action, positiveTaste);
    if (cp.memoryText) memoryText = cp.memoryText;
    if (cp.warmLog) customLog = interpolateText(cp.warmLog, callName);
    if (action.specialMechanic === 'bayi_posyandu') {
      if (!state.quotas) state.quotas = { act: {} };
      if (!state.quotas.act) state.quotas.act = {};
      bumpQuota(state.quotas.act, `${action.quotaKey}_${npc.id}`);
      skipDiminishing = true;
      logTone = 'good';
      extraNote = `Imunisasi & catatan tumbuh kembang ${callName} di Posyandu tahun ini tuntas.`;
    }
  }

  // ===== Mekanik khusus Dinamika Mantan & Co-Parenting (RELASI-3) =====
  if (action.specialMechanic === 'ex_sapa') {
    const rng = getRng(state);
    const warmChance = clamp(25 + (npc.closeness ?? 35) * 0.5 + (npc.trust ?? 40) * 0.25, 15, 75) / 100;
    const readOnlyChance = clamp(32 - (npc.closeness ?? 35) * 0.35, 10, 45) / 100;
    const roll = rng.next();
    if (roll < warmChance) {
      closenessDelta = 5;
      trustDelta = 3;
      statDelta = { kebahagiaan: 2, stres: -1 };
      reaction = `Hai, kabarku baik kok! Senang juga ternyata kita masih bisa saling sapa hangat tanpa canggung.`;
      extraNote = `${callName} membalas sapaanmu dengan cukup hangat.`;
    } else if (roll < warmChance + readOnlyChance) {
      closenessDelta = -1;
      trustDelta = 0;
      statDelta = { kebahagiaan: -1, stres: 2 };
      reaction = `Pesanmu hanya terbaca (centang biru) tanpa balasan dari ${callName}.`;
      extraNote = 'Sapaanmu cuma di-read. Mungkin memang belum waktunya mengobrol lagi.';
      logTone = 'warn';
    } else {
      closenessDelta = 2;
      trustDelta = 1;
      statDelta = {};
      reaction = `"Baik, terima kasih sudah tanya. Sehat selalu ya." Balasan ${callName} singkat dan sopan.`;
      extraNote = `${callName} membalas dengan singkat namun tetap sopan.`;
    }
  }

  if (action.specialMechanic === 'ex_stalk') {
    const rng = getRng(state);
    skipContactMark = true;
    skipLastInteraction = true;
    closenessDelta = 0;
    trustDelta = 0;
    respectDelta = 0;
    const exLooksHappy = Boolean(npc.npcMarried || npc.married) || rng.chance(0.55);
    const movedOn = opts.forceMovedOn !== undefined ? Boolean(opts.forceMovedOn) : rng.chance(exLooksHappy ? 0.38 : 0.68);
    if (movedOn) {
      statDelta = { kebahagiaan: 3, stres: -3 };
      reaction = exLooksHappy
        ? `Melihat ${callName} tampak bahagia dengan hidup barunya tidak lagi membuatmu sesak. Kamu justru merasa lega dan benar-benar move on.`
        : `Kamu melihat sekilas unggahan terbaru ${callName} lalu menutup aplikasi dengan hati tenang.`;
      extraNote = 'Tidak ada notifikasi terkirim ke mantan. Kamu merasa jauh lebih plong.';
      logTone = 'good';
    } else {
      statDelta = { kebahagiaan: -4, stres: 5 };
      reaction = exLooksHappy
        ? `Melihat ${callName} tersenyum cerah di unggahan barunya${npc.spouseName ? ` bersama ${npc.spouseName}` : ''} membuat dadamu sedikit sesak dan galau.`
        : `Kenangan lama tiba-tiba terputar lagi setelah kamu melihat foto lama di profil ${callName}.`;
      extraNote = 'Tidak ada notifikasi terkirim ke mantan, tetapi perasaanmu sempat galau.';
      logTone = 'warn';
    }
    customLog = `Aku sempat mengintip media sosial mantan (${callName}) diam-diam. ${reaction}`;
  }

  if (action.specialMechanic === 'ex_closure') {
    closenessDelta = 4;
    trustDelta = 8;
    respectDelta = 5;
    statDelta = { stres: -6, kebahagiaan: 3 };
    if (npc.sentiment?.negative) npc.sentiment = null;
    npc.mood = 'tenang';
    memoryText = 'Berdamai dan saling memaafkan masa lalu (closure)';
    reaction = `"Terima kasih sudah jujur dan minta maaf. Aku juga minta maaf ya, semoga kita sama-sama tenang ke depannya."`;
    extraNote = 'Luka lama mereda dan sentimen negatif perlahan terangkat.';
    logTone = 'good';
  }

  if (action.specialMechanic === 'ex_balikan') {
    const rng = getRng(state);
    const chance = clamp(18 + (npc.closeness ?? 35) * 0.48 + (npc.trust ?? 40) * 0.35, 10, 88) / 100;
    const accepted = opts.forceAccept !== undefined ? Boolean(opts.forceAccept) : rng.chance(chance);
    skipDiminishing = true;
    if (accepted) {
      npc.group = 'partner';
      npc.role = (state.char?.age || 0) < 18 ? 'Pacar Sekolah' : 'Pacar';
      npc.exKind = null;
      npc.blocked = false;
      closenessDelta = 12;
      trustDelta = 6;
      respectDelta = 2;
      statDelta = { kebahagiaan: 10, stres: -4 };
      reconciled = true;
      memoryText = 'Memutuskan balikan dan memberi kesempatan kedua bersama';
      reaction = `"Oke, kita coba mulai dari awal lagi ya dengan lebih dewasa." ${callName} menerima ajakan balikanmu!`;
      extraNote = `Kamu dan ${callName} kini resmi kembali berpasangan!`;
      logTone = 'good';
    } else {
      closenessDelta = -5;
      trustDelta = -2;
      respectDelta = 0;
      statDelta = { kebahagiaan: -4, stres: 3 };
      reconciled = false;
      reaction = `"Maaf, kayaknya kita memang lebih baik tetap jadi masa lalu saja." ${callName} menolak ajakan balikan.`;
      extraNote = 'Ajakan balikan ditolak. Tetap jaga harga diri dan batas sehat.';
      logTone = 'warn';
    }
  }

  if (action.specialMechanic === 'ex_ungkit') {
    closenessDelta = -10;
    trustDelta = -8;
    respectDelta = -5;
    statDelta = { stres: 6, kebahagiaan: -4 };
    npc.mood = 'sensitif';
    npc.sentiment = { id: 'masih_kesal', label: 'Kesal', negative: true, yearsLeft: 2 };
    reaction = `"Sudah lah! Kalau cuma mau mengungkit luka lama dan menyindir, lebih baik berhenti menghubungiku!"`;
    extraNote = 'Drama masa lalu kembali memanas dan menurunkan kepercayaan.';
    logTone = 'warn';
  }

  if (action.specialMechanic === 'ex_blokir') {
    npc.blocked = !npc.blocked;
    blocked = npc.blocked;
    skipDiminishing = true;
    skipContactMark = true;
    closenessDelta = npc.blocked ? -6 : 2;
    trustDelta = 0;
    respectDelta = 0;
    statDelta = npc.blocked ? { stres: -2 } : {};
    reaction = npc.blocked
      ? `Kamu memblokir kontak ${callName}. Ia tidak akan bisa mengirim pesan dan aksi lain dikunci sampai blokir dibuka.`
      : `Kamu membuka blokir kontak ${callName}. Komunikasi terbatas kini tersedia kembali.`;
    extraNote = npc.blocked ? 'Kontak berstatus Diblokir.' : 'Blokir kontak berhasil dibuka.';
    customLog = npc.blocked
      ? `Aku memblokir kontak mantan (${callName}) demi ketenangan diri.`
      : `Aku membuka blokir kontak mantan (${callName}).`;
  }

  if (action.specialMechanic === 'ex_bahas_anak') {
    closenessDelta = 4;
    trustDelta = 7;
    respectDelta = 4;
    statDelta = { kebahagiaan: 2, repKeluarga: 2 };
    const sharedKids = (state.npcs || []).filter(
      (c) => c && c.alive && (c.group === 'children' || c.group === 'step_children') && c.otherParentId === npc.id
    );
    for (const kid of sharedKids) {
      kid.closeness = clamp((kid.closeness ?? 55) + 6);
      markNpcContact(state, kid);
    }
    reaction = `"Terima kasih sudah aktif memantau sekolah dan tumbuh kembang anak kita. Aku jadi jauh lebih tenang."`;
    extraNote = sharedKids.length > 0
      ? `Koordinasi co-parenting lancar; kedekatan dengan ${sharedKids.length} anak bersama ikut meningkat (+6).`
      : 'Koordinasi pengasuhan berjalan dewasa dan saling menghargai.';
    logTone = 'good';
  }

  if (action.specialMechanic === 'ex_nafkah') {
    closenessDelta = 8;
    trustDelta = 10;
    respectDelta = 6;
    statDelta = { repKeluarga: 4, integritas: 4 };
    npc.supportGivenYear = currentYear(state);
    const sharedKids = (state.npcs || []).filter(
      (c) => c && c.alive && (c.group === 'children' || c.group === 'step_children') && c.otherParentId === npc.id
    );
    for (const kid of sharedKids) {
      kid.closeness = clamp((kid.closeness ?? 55) + 8);
    }
    skipDiminishing = true;
    memoryText = `Menerima kiriman biaya & nafkah anak sebesar ${rp(moneySpent)}`;
    reaction = `"Sudah kuterima ${rp(moneySpent)}. Terima kasih banyak tetap bertanggung jawab untuk kebutuhan anak kita."`;
    extraNote = `Nafkah anak ${rp(moneySpent)} terkirim. Kepercayaan mantan & reputasi keluarga meningkat.`;
    customLog = `Aku mengirim tambahan biaya/nafkah anak sebesar ${rp(moneySpent)} melalui ${callName}.`;
    logTone = 'good';
  }

  if (action.specialMechanic === 'ex_damai_anak') {
    closenessDelta = 6;
    trustDelta = 9;
    respectDelta = 5;
    statDelta = { stres: -5, repKeluarga: 3, kebahagiaan: 2 };
    if (npc.sentiment?.negative) npc.sentiment = null;
    npc.mood = 'tenang';
    memoryText = 'Sepakat berdamai dan menjaga hubungan sehat demi anak bersama';
    reaction = `"Setuju. Anak kita berhak tumbuh dengan tenang tanpa melihat orang tuanya terus bersitegang."`;
    extraNote = 'Ketegangan pasca-berpisah mereda demi kebahagiaan anak.';
    logTone = 'good';
  }

  // Mekanik khusus dewasa: Ciuman Panas
  if (action.specialMechanic === 'hot_kiss') {
    const coldRel = Number(npc.closeness ?? 50) < 45;
    const strictUnmarried = !isMarriedNpc(npc) && Number(npc.religiosity ?? 50) >= 75 && Number(npc.openMinded ?? 50) < 45;
    if (coldRel || strictUnmarried) {
      closenessDelta = -2;
      trustDelta = -1;
      statDelta = { kebahagiaan: -2, stres: 2 };
      reaction = coldRel
        ? 'Maaf, hubungan kita lagi agak dingin. Aku belum nyaman kalau langsung sedekat ini.'
        : 'Tunggu dulu, aku belum nyaman ciuman seintens ini sebelum kita lebih resmi. Maaf ya.';
      extraNote = 'Suasana sempat canggung karena pasangan sedang menahan diri.';
    } else if (closenessDelta >= 2) {
      statDelta = { kebahagiaan: 5, stres: -5 };
    }
  }

  // Mekanik khusus dewasa: Mandi Bareng
  if (action.specialMechanic === 'shower_together' && closenessDelta >= 2) {
    statDelta = { kebahagiaan: 7, stres: -10 };
  }

  // Sinergi Fitness Hub: kebugaran/atletisme tinggi meningkatkan daya tarik romantis
  const atletisme = Number(state.char?.hidden?.atletisme || 0);
  if (atletisme >= 70 && (action.category === 'romantis' || action.category === 'intim') && closenessDelta >= 0) {
    const bonusClose = atletisme >= 85 ? 3 : 2;
    closenessDelta = clamp(closenessDelta + bonusClose, -10, 14);
    statDelta.kebahagiaan = Number(statDelta.kebahagiaan || 0) + 1;
    const fitNote = `Stamina & penampilan bugarmu (Atletis ${Math.round(atletisme)}) membuat ${callName} makin terpesona (+${bonusClose} kedekatan).`;
    extraNote = extraNote ? `${extraNote} ${fitNote}` : fitNote;
  }

  return finalizeSocialOutcome(state, npc, action, {
    tasteKey,
    closenessDelta,
    trustDelta,
    respectDelta,
    npcStressDelta: closenessDelta >= 4 ? -4 : closenessDelta < 0 ? 4 : 0,
    statDelta,
    habitSignals: action.habitSignals || [],
    playerBubble: interpolateText(action.playerLine || action.label, callName),
    reaction,
    extraNote,
    customLog,
    memoryText,
    skipDiminishing,
    skipContactMark,
    skipLastInteraction,
    reconciled,
    blocked,
    logTone,
    moneySpent
  });
}

export function resolveMiniDialogSocialInteraction(state, npcId, actionId, choiceId, opts = {}) {
  const npc = findNpcForSocial(state, npcId);
  const action = getSocialInteractionById(actionId);
  const check = validateInteractionPrerequisites(state, npc, action);
  if (!check.ok) return check;
  if (action.mode !== 'mini_dialog' || !action.dialog?.choices?.length) {
    return { ok: false, reason: 'not_dialog', msg: 'Interaksi ini tidak memiliki mini-dialog.' };
  }
  const choice = action.dialog.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { ok: false, reason: 'invalid_choice', msg: 'Pilihan dialog tidak ditemukan.' };
  }

  let moneySpent = 0;
  if (check.moneyCost > 0) {
    const pay = spendMoney(state, 'Sosial & Keluarga', `${action.label} bersama ${getNpcCallName(state, npc)}`, check.moneyCost);
    if (!pay?.ok) {
      return { ok: false, reason: 'no_money', msg: pay?.msg || 'Dana tidak mencukupi.' };
    }
    moneySpent = check.moneyCost;
  }

  const rng = getRng(state);
  const callName = getNpcCallName(state, npc);
  const tasteKey = evaluateNpcActionTaste(npc, action);
  const tasteMeta = getTasteMeta(tasteKey);
  const rawDelta = tasteMeta.baseDelta + Number(choice.deltaBonus || 0);
  let closenessDelta = clamp(Math.round(rawDelta), -10, 14);
  let trustDelta = tasteMeta.trustDelta + Number(choice.trustBonus || 0);
  let respectDelta = tasteMeta.respectDelta + Number(choice.respectBonus || 0);
  let statDelta = choice.statDelta ? { ...choice.statDelta } : {};
  let extraNote = null;
  let pregnancyOutcome = null;
  let logTone = null;

  const polarity = closenessDelta >= 4 ? 'positive' : closenessDelta <= -1 ? 'negative' : 'neutral';
  const rawReaction = choice.reactions?.[polarity] || choice.reactions?.neutral || 'Kalian menyelesaikan pembicaraan.';
  let reaction = interpolateText(rawReaction, callName);

  // ===== Mekanik khusus dewasa 18+ =====
  if (action.specialMechanic === 'staycation') {
    if (!isMarriedNpc(npc) && state.char?.livingWithParents) {
      const suspected = opts.forceParentSuspicion !== undefined ? Boolean(opts.forceParentSuspicion) : rng.chance(0.45);
      if (suspected) {
        const parents = getParents(state);
        for (const p of parents) {
          p.trust = clamp((p.trust ?? 60) - 4);
          p.closeness = clamp((p.closeness ?? 60) - 2);
        }
        extraNote = 'Orang tuamu sempat menanyakan alasanmu menginap di luar semalam dan tampak agak curiga.';
        addLog(state, `Orang tuamu sempat curiga saat kamu meminta izin menginap di luar untuk staycation bersama ${callName}.`, { tone: 'warn' });
      } else {
        extraNote = 'Alasan izin menginapmu berjalan mulus tanpa menimbulkan kecurigaan di rumah.';
      }
    }
  }

  if (action.specialMechanic === 'bercinta') {
    const married = isMarriedNpc(npc);
    const strictDecline = !married
      && ((Number(npc.religiosity ?? 50) >= 68 && Number(npc.openMinded ?? 50) < 55) || Number(npc.closeness ?? 50) < 50);
    if (strictDecline && !opts.bypassDecline) {
      closenessDelta = 0;
      trustDelta = 2;
      respectDelta = 1;
      statDelta = { stres: 1 };
      reaction = 'Maaf, aku belum siap melangkah sejauh ini sebelum kita resmi menikah. Tolong hargai prinsipku ya.';
      extraNote = `${callName} menolak dengan sopan demi menjaga prinsip pribadinya.`;
    } else {
      if (!married) {
        statDelta.keimanan = -3;
      }
      const isProtected = Boolean(choice.protected);
      const charAge = Number(state.char?.age || 0);
      const npcAge = Number(npc.age || 0);
      const fert = evaluateBiologicalFertility(state, npc);
      const canConceive = fert.fertile && charAge >= 18 && npcAge >= 18 && !state.char.pregnant;

      let pregChance = 0;
      if (canConceive) {
        const base = isProtected ? 0.01 : (state.char.birthControl ? 0.04 : 0.28);
        pregChance = base * fert.ageMult;
      }

      const conceived = canConceive && (
        opts.forcePregnancy !== undefined ? Boolean(opts.forcePregnancy) : rng.chance(pregChance)
      );

      if (conceived) {
        state.char.pregnant = true;
        state.char.pregnantPartnerId = npc.id;
        state.char.pregnantOutOfWedlock = !married;
        const year = currentYear(state);
        if (married) {
          pregnancyOutcome = {
            pregnant: true,
            outOfWedlock: false,
            msg: `Beberapa minggu kemudian, kabar bahagia datang: kalian menantikan kehadiran buah hati!`
          };
          extraNote = pregnancyOutcome.msg;
          logTone = 'good';
          addLog(state, `Kabar bahagia! Aku dan ${callName} sedang menantikan kelahiran buah hati kami.`, { tone: 'good' });
        } else {
          const susp = triggerParentPregnancySuspicion(state, { year, otherParentName: npc.name });
          const suspTxt = susp?.suspected ? ' Orang tuamu mulai menaruh curiga pada perubahan kondisimu.' : '';
          pregnancyOutcome = {
            pregnant: true,
            outOfWedlock: true,
            parentSuspected: Boolean(susp?.suspected),
            msg: `Beberapa minggu kemudian, hasil tes menunjukkan kehamilan di luar pernikahan!${suspTxt}`
          };
          extraNote = pregnancyOutcome.msg;
          logTone = 'twist';
          addLog(state, `Hasil tes kehamilan positif di luar pernikahan bersama ${callName}!${suspTxt}`, { tone: 'twist' });
        }
      } else if (!isProtected && canConceive) {
        extraNote = 'Momen berlangsung sangat intens tanpa pengaman; syukurlah tidak terjadi kehamilan tak terduga kali ini.';
      }
    }
  }

  if (action.specialMechanic === 'risky_tease') {
    const panics = tasteKey === 'kurang_suka' || tasteKey === 'benci'
      || (Number(npc.openMinded ?? 50) < 45 && rng.chance(0.45));
    if (panics) {
      closenessDelta = -3;
      trustDelta = -1;
      statDelta = { kebahagiaan: -2, stres: 3 };
      reaction = 'Hampir saja kita dilihat orang lewat! Jantungku mau copot, jangan senekat itu di tempat terbuka!';
      extraNote = `${callName} sempat panik dan malu karena tempatnya terlalu terbuka.`;
    }
  }

  if (action.specialMechanic === 'secret_date') {
    const spotted = opts.forceSpotted !== undefined ? Boolean(opts.forceSpotted) : rng.chance(0.18);
    if (spotted) {
      statDelta.stres = (statDelta.stres || 0) + 5;
      extraNote = 'Seseorang yang familier sempat melintas di kejauhan dan melirik ke arah kalian. Jantung berdegup kencang!';
      const mainPartner = getPartner(state);
      if (isAffairNpc(npc) && mainPartner && mainPartner.id !== npc.id && mainPartner.alive) {
        mainPartner.trust = clamp((mainPartner.trust ?? 60) - 8);
        addLog(state, `Kencan rahasiamu bersama ${callName} hampir kepergok kenalan! Rasa curiga ${getNpcCallName(state, mainPartner)} mulai muncul.`, { tone: 'warn' });
      } else {
        addLog(state, `Kencan rahasia bersama ${callName} sempat hampir ketahuan kenalan di sekitar lokasi.`, { tone: 'warn' });
      }
    }
  }

  // Sinergi Fitness Hub: kebugaran/atletisme tinggi meningkatkan daya tarik romantis
  const atletisme = Number(state.char?.hidden?.atletisme || 0);
  if (atletisme >= 70 && (action.category === 'romantis' || action.category === 'intim') && closenessDelta >= 0) {
    const bonusClose = atletisme >= 85 ? 3 : 2;
    closenessDelta = clamp(closenessDelta + bonusClose, -10, 14);
    statDelta.kebahagiaan = Number(statDelta.kebahagiaan || 0) + 1;
    const fitNote = `Stamina & penampilan bugarmu (Atletis ${Math.round(atletisme)}) membuat ${callName} makin terpesona (+${bonusClose} kedekatan).`;
    extraNote = extraNote ? `${extraNote} ${fitNote}` : fitNote;
  }

  const habitSignals = [...(action.habitSignals || [])];
  if (choice.habitSignal) habitSignals.push(choice.habitSignal);

  return finalizeSocialOutcome(state, npc, action, {
    tasteKey,
    closenessDelta,
    trustDelta,
    respectDelta,
    npcStressDelta: closenessDelta >= 4 ? -4 : closenessDelta < 0 ? 4 : -1,
    statDelta,
    habitSignals,
    npcPrompt: interpolateText(action.dialog.prompt, callName),
    playerBubble: choice.label,
    reaction,
    extraNote,
    pregnancyOutcome,
    logTone,
    moneySpent
  });
}

export function setNpcAutoMaintain(state, npcId, mode) {
  const npc = findNpcForSocial(state, npcId);
  if (!npc || !npc.alive) return { ok: false, msg: 'Karakter tidak ditemukan.' };
  const normalized = ['mati', 'santai', 'hangat'].includes(mode) ? mode : 'mati';
  ensureNpcInteractionFields(npc);
  npc.autoMaintain = normalized;
  return {
    ok: true,
    mode: normalized,
    meta: AUTO_MAINTAIN_MODES[normalized],
    msg: normalized === 'mati'
      ? `Jaga Relasi Otomatis untuk ${getNpcCallName(state, npc)} dimatikan.`
      : `Jaga Relasi Otomatis (${AUTO_MAINTAIN_MODES[normalized].label}) diaktifkan untuk ${getNpcCallName(state, npc)}.`
  };
}

function pickBestAutoAction(state, npc) {
  ensureNpcInteractionFields(npc);
  const eligibleFree = getAllSocialInteractions().filter(
    (a) => a.mode !== 'delegate'
      && isActionEligibleForNpc(state, npc, a)
      && Number(a.moneyCost || 0) === 0
      && a.category !== 'konflik'
      && a.category !== 'usil'
      && a.category !== 'intim'
  );
  if (!eligibleFree.length) return null;

  const loved = eligibleFree.filter((a) => npc.discoveredTastes[a.id] === 'sangat_suka');
  if (loved.length) return loved[0];
  const liked = eligibleFree.filter((a) => npc.discoveredTastes[a.id] === 'suka');
  if (liked.length) return liked[0];

  const safe = eligibleFree.find((a) => a.category === 'santai' || a.category === 'akrab');
  return safe || eligibleFree[0];
}

// Dipanggil saat pergantian umur (sebelum evaluateRelationshipNeglect)
// Mereset pereda poin tahunan (interactionsThisYear = 0) & menjalankan Jaga Relasi Otomatis tanpa Energi Sosial
export function processAnnualSocialMaintenance(state) {
  const soc = ensureSocialState(state);
  const ageNow = Number(state.char?.age ?? 0);
  soc.lastResetAge = ageNow;
  soc.lastAutoReport = [];

  // Reset penghitung interaksi tahunan seluruh NPC
  const allLists = [
    ...(state.npcs || []),
    ...(state.edu?.classmates || []),
    ...(state.edu?.teachers || []),
    ...(state.career?.coworkers || [])
  ];
  for (const n of allLists) {
    if (n && typeof n === 'object') {
      ensureNpcInteractionFields(n);
      n.interactionsThisYear = 0;
    }
  }

  if (ageNow < 5 || Number(state.char?.inPrison || 0) > 0) {
    return { maintained: [] };
  }

  const candidates = (state.npcs || []).filter(
    (n) => n.alive && !n.blocked && n.group !== 'pets' && (n.autoMaintain === 'santai' || n.autoMaintain === 'hangat')
  );

  const maintained = [];
  for (const npc of candidates) {
    ensureNpcInteractionFields(npc);
    const mode = npc.autoMaintain;
    const action = pickBestAutoAction(state, npc);
    if (!action) continue;

    const tasteKey = npc.discoveredTastes[action.id] || evaluateNpcActionTaste(npc, action);
    npc.discoveredTastes[action.id] = tasteKey;

    const tasteBonus = tasteKey === 'sangat_suka' ? 2 : tasteKey === 'suka' ? 1 : 0;
    const delta = mode === 'hangat' ? (4 + tasteBonus) : (2 + Math.min(1, tasteBonus));
    npc.closeness = clamp(Math.round(Number(npc.closeness ?? 50) + delta), 0, 100);
    npc.trust = clamp(Math.round(Number(npc.trust ?? 60) + (mode === 'hangat' ? 2 : 1)), 0, 100);
    markNpcContact(state, npc);

    const callName = getNpcCallName(state, npc);
    npc.lastInteraction = {
      actionId: action.id,
      label: `${action.label} (Otomatis)`,
      category: action.category,
      age: ageNow,
      delta,
      taste: tasteKey,
      tasteLabel: getTasteMeta(tasteKey).label,
      reaction: `Menjaga komunikasi rutin secara ${mode === 'hangat' ? 'hangat' : 'santai'} dengan ${callName}.`
    };

    maintained.push({
      npcId: npc.id,
      name: callName,
      mode,
      actionId: action.id,
      actionLabel: action.label,
      taste: tasteKey,
      delta
    });
  }

  soc.lastAutoReport = maintained;

  if (maintained.length > 0) {
    const names = maintained.slice(0, 3).map((m) => m.name).join(', ');
    const more = maintained.length > 3 ? ` dan ${maintained.length - 3} lainnya` : '';
    addLog(
      state,
      `Jaga Relasi Otomatis merawat komunikasi tetap hangat bersama ${names}${more}.`,
      { tone: 'info' }
    );
  }

  return { maintained };
}

export function formatLastInteractionSummary(npc) {
  if (!npc?.lastInteraction) return 'Belum pernah berinteraksi';
  const li = npc.lastInteraction;
  const sign = Number(li.delta || 0) >= 0 ? `+${li.delta}` : `${li.delta}`;
  return `Umur ${li.age} th · ${li.label} (${sign})`;
}

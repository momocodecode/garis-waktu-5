/**
 * Garis Hidup — Engine Pasangan, Gerbang Lokasi LDR, Reunion, Boyong Pasangan, & Selingkuh Dua Arah
 * Bebas DOM & bebas impor relationship-engine / abroad-engine (mencegah circular dependency).
 */
import { eraCost, rp, getCity } from '../data/eras.js?v=v45';
import {
  PARTNER_QUOTAS,
  LDR_ACTIONS,
  LOCAL_PARTNER_ACTIONS,
  SPECIAL_DATE_OPTIONS,
  CARE_PACKAGE_OPTIONS,
  REUNION_ACTIVITY_OPTIONS,
  REUNION_TICKET_COST,
  RELOCATION_MOVE_COST,
  COUNSELING_BASE_COST,
  ANNIVERSARY_BASE_COST,
  DEPENDENT_VISA_BY_SPONSOR_CODE,
  DEFAULT_DEPENDENT_VISA_BY_COUNTRY,
  CHEATING_SOURCES,
  PARTNER_AFFAIR_HINT_MESSAGES,
  TEEN_JEALOUSY_TEMPLATES,
  PHYSICAL_ACTIONS_BLOCKED_IN_LDR
} from '../data/partner-interactions-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import { addLog, setStage } from './journal.js?v=v45';
import {
  currentYear, getQuotaCount, bumpQuota, applyStatDelta,
  getParents, getPartner, isInPrison, getNpcCallName, getNpcBarLabel
} from './rules.js?v=v45';
import { spendMoney, spendLiquidMoney, withdrawFromBank, getGoldUnitPrice } from './finance-engine.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { markNpcContact } from './systemic-logic.js?v=v45';
import { createNpc } from './state.js?v=v45';

function isAbroadPlayer(state) {
  return Boolean(state?.char?.country && state.char.country !== 'Indonesia');
}

function isInAbroadEdu(state) {
  return isAbroadPlayer(state) && state?.edu?.region === 'ABROAD' && state?.edu?.statusAktif === 'aktif_kuliah';
}

function normStr(val) {
  return String(val || '').trim().toLowerCase();
}

function isMarriedPartner(npc) {
  return Boolean(npc && (npc.role === 'Suami' || npc.role === 'Istri'));
}

function partnerCard(state, npc, title, body, opts = {}) {
  return {
    title,
    body,
    ribbonTone: opts.ribbonTone || 'mint',
    ico: opts.ico || 'rel',
    barLabel: opts.barLabel || (npc ? `Hubungan ${getNpcBarLabel(state, npc)}` : 'Kebahagiaan'),
    barValue: opts.barValue !== undefined ? opts.barValue : (npc ? (npc.closeness ?? 50) : (state?.char?.stats?.kebahagiaan ?? 50))
  };
}

export function ensurePartnerState(state) {
  if (!state) return state;
  if (!state.char) state.char = {};
  if (typeof state.char.cheatedCount !== 'number' || Number.isNaN(state.char.cheatedCount)) {
    state.char.cheatedCount = 0;
  }
  if (!Array.isArray(state.char.flags)) state.char.flags = [];
  if (!state.quotas) state.quotas = {};
  if (!state.quotas.partner || typeof state.quotas.partner !== 'object') state.quotas.partner = {};
  if (!Array.isArray(state.modalQueue)) state.modalQueue = [];
  (state.npcs || []).forEach((n) => {
    if (n && n.group === 'partner') ensurePartnerNpcFields(state, n);
  });
  return state;
}

export function ensurePartnerNpcFields(state, npc) {
  if (!npc || typeof npc !== 'object') return npc;
  if (npc.country === undefined) {
    if (isAbroadPlayer(state) && normStr(npc.cityId) === normStr(state.char.abroadCity || state.char.country)) {
      npc.country = state.char.country;
    } else {
      npc.country = 'Indonesia';
    }
  }
  if (npc.abroadCity === undefined) {
    npc.abroadCity = npc.country !== 'Indonesia' ? (npc.cityId || npc.country) : null;
  }
  if (npc.inHousehold === undefined) {
    npc.inHousehold = isMarriedPartner(npc) && isSameLocationRaw(state, npc);
  }
  if (npc.reunionActiveYear === undefined) npc.reunionActiveYear = null;
  if (npc.visa === undefined) npc.visa = null;
  if (typeof npc.jointSavings !== 'number' || Number.isNaN(npc.jointSavings)) npc.jointSavings = 0;
  if (npc.cheatedOnByPlayer === undefined) npc.cheatedOnByPlayer = false;
  if (npc.partnerCheatingActive === undefined) npc.partnerCheatingActive = false;
  if (npc.partnerCheatingDiscovered === undefined) npc.partnerCheatingDiscovered = false;
  if (npc.partnerCheatingHinted === undefined) npc.partnerCheatingHinted = false;
  if (typeof npc.ldrYears !== 'number' || Number.isNaN(npc.ldrYears)) npc.ldrYears = 0;
  if (!Array.isArray(npc.memories)) npc.memories = [];
  return npc;
}

function isSameLocationRaw(state, npc) {
  if (!state || !npc) return false;
  const playerAbroad = isAbroadPlayer(state);
  const playerCountry = normStr(state.char?.country || 'Indonesia');
  const playerAbroadCity = normStr(state.char?.abroadCity || state.char?.country);
  const npcCountry = normStr(npc.country || '');
  const npcAbroadCity = normStr(npc.abroadCity || '');
  const npcCity = normStr(npc.cityId || '');

  if (playerAbroad) {
    if (npcCountry && npcCountry !== 'indonesia') {
      if (npcCountry !== playerCountry) return false;
      if (npcAbroadCity && playerAbroadCity && npcAbroadCity !== playerAbroadCity) return false;
      return true;
    }
    if (npcCity && (npcCity === playerAbroadCity || npcCity === playerCountry)) {
      return true;
    }
    if (isInAbroadEdu(state)) {
      const inCurrentClass = (state.edu?.classmates || []).some((c) => c.id === npc.id)
        || (state.edu?.teachers || []).some((t) => t.id === npc.id);
      if (inCurrentClass) return true;
    }
    return false;
  }

  // Player di Indonesia
  if (npcCountry && npcCountry !== 'indonesia') return false;
  if (['aktif_sekolah', 'aktif_kuliah'].includes(state.edu?.statusAktif) && !isInAbroadEdu(state)) {
    const inCurrentClass = (state.edu?.classmates || []).some((c) => c && c.id === npc.id)
      || (state.edu?.teachers || []).some((t) => t && t.id === npc.id);
    if (inCurrentClass) return true;
  }
  // Backward compatibility: save/test lama tanpa cityId/country dianggap sekota saat pemain di Indonesia
  if (!npc.cityId && !npc.country && !npc.abroadCity) return true;
  return npcCity === normStr(state.char?.cityId || '');
}

/**
 * Gerbang Lokasi Fisik Terpusat: satu sumber kebenaran untuk aksi fisik NPC & pasangan.
 * Mendukung status kunjungan sementara (`npc.reunionActiveYear === currentYear(state)`).
 */
export function isSameLocationWithNpc(state, npc) {
  if (!state || !npc) return false;
  if (npc.reunionActiveYear != null && Number(npc.reunionActiveYear) === currentYear(state)) {
    return true;
  }
  return isSameLocationRaw(state, npc);
}

export function isReunionActive(state, npc) {
  if (!state || !npc) return false;
  return npc.reunionActiveYear != null && Number(npc.reunionActiveYear) === currentYear(state);
}

export function getLocationDisplayName(cityOrCountry, country = 'Indonesia') {
  if (country && country !== 'Indonesia') {
    return cityOrCountry && cityOrCountry !== country ? `${cityOrCountry}, ${country}` : country;
  }
  const c = getCity(cityOrCountry);
  return c?.name || cityOrCountry || 'Indonesia';
}

export function getPartnerLocationStatus(state, npc) {
  if (!state || !npc) {
    return {
      sameLoc: false,
      physicalSameLoc: false,
      isReunion: false,
      isAbroadPlayer: false,
      isAbroadNpc: false,
      crossCountry: false,
      inHousehold: false,
      playerLocLabel: '-',
      npcLocLabel: '-',
      label: 'Tidak Diketahui',
      badgeTone: 'amber'
    };
  }
  const playerAbroad = isAbroadPlayer(state);
  const npcCountry = npc.country || (
    playerAbroad && normStr(npc.cityId) === normStr(state.char.abroadCity || state.char.country)
      ? state.char.country
      : 'Indonesia'
  );
  const isAbroadNpc = Boolean(npcCountry && npcCountry !== 'Indonesia');
  const crossCountry = normStr(state.char?.country || 'Indonesia') !== normStr(npcCountry || 'Indonesia');
  const physicalSameLoc = isSameLocationRaw(state, npc);
  const reunion = isReunionActive(state, npc) && !physicalSameLoc;
  const sameLoc = physicalSameLoc || reunion;
  const playerLocLabel = playerAbroad
    ? getLocationDisplayName(state.char.abroadCity, state.char.country)
    : getLocationDisplayName(state.char.cityId, 'Indonesia');
  const npcLocLabel = isAbroadNpc
    ? getLocationDisplayName(npc.abroadCity || npc.cityId, npcCountry)
    : getLocationDisplayName(npc.cityId || state.char.cityId, 'Indonesia');

  let label = 'Sekota';
  let badgeTone = 'mint';
  if (reunion) {
    label = 'Sedang Reunion';
    badgeTone = 'cyan';
  } else if (!physicalSameLoc) {
    label = crossCountry ? 'LDR Beda Negara' : 'LDR Beda Kota';
    badgeTone = 'amber';
  } else if (npc.inHousehold || isMarriedPartner(npc)) {
    label = 'Tinggal Bareng';
    badgeTone = 'mint';
  }

  return {
    sameLoc,
    physicalSameLoc,
    isReunion: reunion,
    isAbroadPlayer: playerAbroad,
    isAbroadNpc,
    crossCountry,
    inHousehold: Boolean(npc.inHousehold),
    playerLocLabel,
    npcLocLabel,
    label,
    badgeTone
  };
}

export function isPhysicalActionBlockedInLdr(actionId) {
  return PHYSICAL_ACTIONS_BLOCKED_IN_LDR.has(actionId);
}

/**
 * Menerbitkan Dependent / Spouse Visa untuk pasangan yang diboyong ke luar negeri.
 */
export function buildDependentVisaForPartner(state, country = state?.char?.country) {
  if (!country || country === 'Indonesia') return null;
  const playerVisa = state?.char?.visa || {};
  const sponsorCode = String(playerVisa.code || '').trim();
  const mappedByCode = DEPENDENT_VISA_BY_SPONSOR_CODE[sponsorCode];
  const mappedByCountry = DEFAULT_DEPENDENT_VISA_BY_COUNTRY[country];
  const rule = getCountryRule(country);

  const chosen = mappedByCode || mappedByCountry || {
    code: 'Dependant',
    label: `Dependant Visa (${country})`,
    canWork: Boolean(playerVisa.category === 'work_sponsored' || playerVisa.category === 'pr'),
    note: 'Izin tinggal mengikuti masa berlaku visa sponsor.'
  };

  const yearsLeft = playerVisa.category === 'pr'
    ? 5
    : Math.max(1, Math.round(playerVisa.yearsLeft || state?.char?.visaYearsLeft || 2));

  return {
    code: chosen.code,
    label: chosen.label,
    category: 'dependent',
    country,
    canWork: Boolean(chosen.canWork),
    yearsLeft,
    note: chosen.note,
    linkedSponsorCode: sponsorCode || rule?.workVisaCode || 'Visa'
  };
}

function getPartnerQuotaUsed(state, npcId, key) {
  ensurePartnerState(state);
  return getQuotaCount(state.quotas.partner, `${npcId}:${key}`);
}

function bumpPartnerQuota(state, npcId, key) {
  ensurePartnerState(state);
  bumpQuota(state.quotas.partner, `${npcId}:${key}`);
}

function getPartnerNpcOrFail(state, npcId) {
  ensurePartnerState(state);
  const npc = (state.npcs || []).find((n) => n && n.id === npcId && n.alive && n.group === 'partner')
    || (state.npcs || []).find((n) => n && n.id === npcId && n.alive);
  if (!npc) return null;
  ensurePartnerNpcFields(state, npc);
  return npc;
}

export function getPartnerActionMenu(state, npc) {
  ensurePartnerState(state);
  if (!state?.char?.alive || !npc || npc.group !== 'partner' || !npc.alive) {
    return { mode: 'none', status: null, items: [] };
  }
  if (isInPrison(state)) {
    return { mode: 'none', status: getPartnerLocationStatus(state, npc), items: [], blockedByPrison: true };
  }
  ensurePartnerNpcFields(state, npc);
  const status = getPartnerLocationStatus(state, npc);
  const age = state.char?.age || 0;
  const isAdult = age >= 18 && (npc.age || 0) >= 18;
  const isMarried = isMarriedPartner(npc);
  const lowRel = (npc.closeness ?? 50) < 55 || (npc.trust ?? 50) < 55 || npc.cheatedOnByPlayer || npc.partnerCheatingDiscovered;

  const mapItem = (it) => {
    const maxQ = PARTNER_QUOTAS[it.quotaKey] ?? 99;
    const used = getPartnerQuotaUsed(state, npc.id, it.quotaKey);
    const adultLocked = Boolean(it.adultOnly && !isAdult);
    const marriedLocked = Boolean(it.marriedOnly && !isMarried);
    const quotaLocked = used >= maxQ;
    return {
      ...it,
      used,
      maxQ,
      locked: adultLocked || marriedLocked || quotaLocked,
      lockLabel: adultLocked ? 'Min 18 th' : marriedLocked ? 'Khusus Menikah' : quotaLocked ? `Kuota ${used}/${maxQ}` : null
    };
  };

  if (!status.sameLoc) {
    return {
      mode: 'ldr',
      status,
      items: LDR_ACTIONS.map(mapItem)
    };
  }

  const localItems = LOCAL_PARTNER_ACTIONS.filter((it) => {
    if (it.showWhenLow && !lowRel) return false;
    if (it.marriedOnly && !isMarried) return false;
    return true;
  }).map(mapItem);

  // Jika sedang Reunion (secara fisik masih beda kota), tetap tampilkan opsi boyong pasangan
  if (status.isReunion) {
    const reloc = LDR_ACTIONS.find((a) => a.id === 'relocate_partner');
    if (reloc) localItems.push(mapItem(reloc));
  }

  return {
    mode: status.isReunion ? 'reunion' : 'local',
    status,
    items: localItems
  };
}

export function getCarePackageTotalCost(state, optionId, npc) {
  const year = currentYear(state);
  const opt = CARE_PACKAGE_OPTIONS.find((x) => x.id === optionId) || CARE_PACKAGE_OPTIONS[0];
  const loc = getPartnerLocationStatus(state, npc);
  const shipBase = loc.crossCountry ? opt.shipAbroad : opt.shipDomestic;
  return {
    opt,
    baseCost: eraCost(opt.baseCost, year),
    shippingCost: eraCost(shipBase, year),
    totalCost: eraCost(opt.baseCost + shipBase, year),
    isInternational: loc.crossCountry
  };
}

export function getReunionTicketCost(state, npc) {
  const year = currentYear(state);
  const loc = getPartnerLocationStatus(state, npc);
  const base = loc.crossCountry ? REUNION_TICKET_COST.international : REUNION_TICKET_COST.domestic;
  return {
    cost: eraCost(base, year),
    isInternational: loc.crossCountry,
    fromLabel: loc.playerLocLabel,
    toLabel: loc.npcLocLabel
  };
}

export function getRelocationMoveCost(state, npc) {
  const year = currentYear(state);
  const loc = getPartnerLocationStatus(state, npc);
  const base = loc.crossCountry ? RELOCATION_MOVE_COST.international : RELOCATION_MOVE_COST.domestic;
  return {
    cost: eraCost(base, year),
    isInternational: loc.crossCountry,
    targetLabel: loc.playerLocLabel
  };
}

export function bookPartnerReunion(state, npcId, activityChoice = 'dinner') {
  ensurePartnerState(state);
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Tidak bisa membeli tiket kunjungan saat sedang menjalani masa tahanan.' };
  }
  const npc = getPartnerNpcOrFail(state, npcId);
  if (!npc) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  const year = currentYear(state);
  const maxQ = PARTNER_QUOTAS.ldr_visit;
  if (getPartnerQuotaUsed(state, npc.id, 'ldr_visit') >= maxQ) {
    const msg = `Kuota kunjungan reunion tahun ini sudah habis (${maxQ}/${maxQ}).`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Kuota Habis', msg, { ribbonTone: 'amber', ico: 'map' }) };
  }
  const { cost, isInternational, toLabel } = getReunionTicketCost(state, npc);
  const sp = spendMoney(state, 'Gaya Hidup', `Tiket kunjungan Reunion menemui ${npc.name}`, cost, { mandatory: false });
  if (!sp.ok) {
    return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
  }

  let act = REUNION_ACTIVITY_OPTIONS.find((a) => a.id === activityChoice) || REUNION_ACTIVITY_OPTIONS[0];
  if (act.adultOnly && ((state.char.age || 0) < 18 || (npc.age || 0) < 18)) {
    act = REUNION_ACTIVITY_OPTIONS[0];
  }

  npc.reunionActiveYear = year;
  npc.ldrYears = 0;
  markNpcContact(state, npc);
  bumpPartnerQuota(state, npc.id, 'ldr_visit');

  npc.closeness = clamp((npc.closeness ?? 50) + act.closeness);
  npc.trust = clamp((npc.trust ?? 50) + 8);
  npc.stress = clamp((npc.stress ?? 30) - 8);
  npc.memories = npc.memories || [];
  npc.memories.unshift(`Reunion tatap muka (${act.label}) (Umur ${state.char?.age ?? 0} th)`);
  applyStatDelta(state, { kebahagiaan: act.happy, stres: -8 });
  setStage(state, 'alun_alun', 'happy', `Reunion dengan ${npc.name}`, npc.id);

  const body = `Tiket ${isInternational ? 'internasional' : 'domestik'} (${rp(cost)}) berhasil dipesan! Kamu bertemu langsung dengan ${npc.name} di ${toLabel} dan menikmati ${act.label.toLowerCase()}. Selama tahun ini, seluruh aksi tatap muka kembali terbuka!`;
  addLog(state, `Aku terbang ${isInternational ? 'lintas negara' : 'lintas kota'} (${rp(cost)}) untuk Reunion bersama ${npc.name}. Kami melepas rindu dengan ${act.label.toLowerCase()}.`, { tone: 'good' });
  return {
    ok: true,
    reunionActiveYear: year,
    cost,
    msg: body,
    resultCard: partnerCard(state, npc, 'Reunion Penuh Rindu!', body, { ribbonTone: 'cyan', ico: 'spark' })
  };
}

export function runPartnerLdrAction(state, npcId, actionId, payload = {}) {
  ensurePartnerState(state);
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Aksi LDR dibatasi selama menjalani masa tahanan.' };
  }
  const npc = getPartnerNpcOrFail(state, npcId);
  if (!npc) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  const year = currentYear(state);
  const rng = getRng(state);
  const loc = getPartnerLocationStatus(state, npc);
  const pCall = getNpcCallName(state, npc);

  if (actionId === 'reunion_visit') {
    return bookPartnerReunion(state, npcId, payload.activityChoice || 'dinner');
  }
  if (actionId === 'relocate_partner') {
    return relocatePartnerToPlayer(state, npcId, payload);
  }

  const def = LDR_ACTIONS.find((a) => a.id === actionId);
  if (!def) return { ok: false, msg: 'Aksi LDR tidak dikenali.' };
  const maxQ = PARTNER_QUOTAS[def.quotaKey] ?? 3;
  if (getPartnerQuotaUsed(state, npc.id, def.quotaKey) >= maxQ) {
    const msg = `Kuota "${def.label}" tahun ini sudah habis (${maxQ}/${maxQ}).`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Kuota Habis', msg, { ribbonTone: 'amber', ico: 'chat' }) };
  }

  markNpcContact(state, npc);
  setStage(state, 'rumah_pagi', 'chat', `LDR dengan ${pCall}`, npc.id);

  if (actionId === 'video_call') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    const tzNote = loc.crossCountry ? ' Meski berbeda zona waktu hingga harus begadang sedikit,' : '';
    const tiredPenalty = loc.crossCountry ? 3 : 0;
    npc.closeness = clamp((npc.closeness ?? 50) + rng.int(6, 10));
    npc.trust = clamp((npc.trust ?? 50) + 4);
    applyStatDelta(state, { kebahagiaan: 6, stres: -5 + tiredPenalty });
    const body = `${tzNote} panggilan video malam dengan ${pCall} berjalan hangat. Kalian saling bertukar kabar dan menguatkan hati di tengah jarak.`;
    addLog(state, `Aku melakukan video call jarak jauh dengan ${pCall} (${loc.npcLocLabel}).`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Video Call Hangat', body, { ribbonTone: 'mint', ico: 'chat' }) };
  }

  if (actionId === 'watch_party') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + 8);
    npc.trust = clamp((npc.trust ?? 50) + 3);
    applyStatDelta(state, { kebahagiaan: 7, stres: -6 });
    const body = `Kalian menggelar watch party film favorit lalu sleep call sampai terlelap bersama di layar. Jarak terasa sedikit lebih dekat.`;
    addLog(state, `Aku dan ${pCall} menggelar watch party & sleep call online bersama.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Sleep Call Manis', body, { ribbonTone: 'cyan', ico: 'film' }) };
  }

  if (actionId === 'care_package') {
    const costInfo = getCarePackageTotalCost(state, payload.packageId || 'jajan_online', npc);
    const sp = spendMoney(
      state,
      'Gaya Hidup',
      `${costInfo.opt.label} + ongkir ${costInfo.isInternational ? 'internasional' : 'domestik'} untuk ${pCall}`,
      costInfo.totalCost,
      { mandatory: false }
    );
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + costInfo.opt.closeness);
    npc.trust = clamp((npc.trust ?? 50) + costInfo.opt.trust);
    npc.memories.unshift(`Menerima ${costInfo.opt.label} jarak jauh`);
    applyStatDelta(state, { kebahagiaan: costInfo.opt.happy });
    const body = `${costInfo.opt.label} telah tiba di ${loc.npcLocLabel}! (Barang ${rp(costInfo.baseCost)} + ongkir ${costInfo.isInternational ? 'internasional' : 'domestik'} ${rp(costInfo.shippingCost)}). ${pCall} sangat tersentuh.`;
    addLog(state, `Aku mengirim ${costInfo.opt.label} ke ${pCall} di ${loc.npcLocLabel} (total ${rp(costInfo.totalCost)}).`, { tone: 'good' });
    return {
      ok: true,
      cost: costInfo.totalCost,
      shippingCost: costInfo.shippingCost,
      msg: body,
      resultCard: partnerCard(state, npc, 'Paket Tiba dengan Aman!', body, { ribbonTone: 'mint', ico: 'gift' })
    };
  }

  if (actionId === 'ldr_commitment') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    const strong = (npc.closeness ?? 50) >= 60 && (npc.trust ?? 50) >= 55;
    if (strong) {
      npc.trust = clamp((npc.trust ?? 50) + 12);
      npc.closeness = clamp((npc.closeness ?? 50) + 6);
      npc.ldrYears = Math.max(0, (npc.ldrYears || 0) - 1);
      applyStatDelta(state, { kebahagiaan: 8, stres: -6 });
      const body = `Kalian menyepakati target waktu bertemu dan rencana menyatukan domisili bersama. Kepercayaan ${pCall} menguat pesat!`;
      addLog(state, `Aku dan ${pCall} memperbarui komitmen masa depan LDR kami.`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Komitmen Menguat', body, { ribbonTone: 'mint', ico: 'scroll', barLabel: 'Kepercayaan', barValue: npc.trust }) };
    }
    npc.trust = clamp((npc.trust ?? 50) - 4);
    applyStatDelta(state, { stres: 6, kebahagiaan: -4 });
    const body = `${pCall} mulai ragu: "Sampai kapan kita harus terus jauh seperti ini?" Kalian perlu segera bertemu atau merencanakan pindah bersama.`;
    addLog(state, `Pembahasan komitmen LDR dengan ${pCall} berlangsung berat dan penuh keraguan.`, { tone: 'warn' });
    return { ok: false, msg: body, resultCard: partnerCard(state, npc, 'Mulai Goyah', body, { ribbonTone: 'amber', ico: 'warn', barLabel: 'Kepercayaan', barValue: npc.trust }) };
  }

  return { ok: false, msg: 'Aksi LDR tidak didukung.' };
}

export function evaluateBiologicalFertility(state, partner) {
  if (!state?.char || !partner) {
    return { fertile: false, menopause: false, reason: 'Data pasangan tidak lengkap.', femaleAge: 0, maleAge: 0, ageMult: 0 };
  }
  const sameSex = partner.gender === state.char.gender;
  if (sameSex) {
    return { fertile: false, menopause: false, reason: 'Kehamilan alami tidak dimungkinkan untuk pasangan sesama jenis.', femaleAge: 0, maleAge: 0, ageMult: 0 };
  }
  if (state.char.sterilized) {
    return { fertile: false, menopause: false, reason: 'Kamu sudah menjalani prosedur sterilisasi permanen.', femaleAge: 0, maleAge: 0, ageMult: 0 };
  }
  const femaleAge = state.char.gender === 'P' ? (Number(state.char.age) || 0) : (Number(partner.age) || 0);
  const maleAge = state.char.gender === 'L' ? (Number(state.char.age) || 0) : (Number(partner.age) || 0);
  if (femaleAge < 16 || maleAge < 16) {
    return { fertile: false, menopause: false, reason: 'Usia biologis belum mencukupi untuk kehamilan.', femaleAge, maleAge, ageMult: 0 };
  }
  if (femaleAge > 45) {
    return {
      fertile: false,
      menopause: true,
      reason: `Di usia ${femaleAge} tahun, peluang kehamilan alami sudah sangat kecil karena memasuki masa menopause.`,
      femaleAge,
      maleAge,
      ageMult: 0
    };
  }
  const ageMult = femaleAge <= 34 ? 1.0 : femaleAge <= 39 ? 0.62 : 0.25;
  return { fertile: true, menopause: false, reason: null, femaleAge, maleAge, ageMult };
}

export function runPartnerLocalAction(state, npcId, actionId, payload = {}) {
  ensurePartnerState(state);
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Aktivitas pasangan tidak tersedia selama menjalani masa tahanan.' };
  }
  const npc = getPartnerNpcOrFail(state, npcId);
  if (!npc) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  const year = currentYear(state);
  const age = state.char?.age || 0;
  const pCall = getNpcCallName(state, npc);

  if (!isSameLocationWithNpc(state, npc)) {
    const msg = `${pCall} sedang berada di lokasi berbeda (${getPartnerLocationStatus(state, npc).npcLocLabel}). Gunakan aksi LDR atau beli tiket Reunion terlebih dahulu!`;
    return { ok: false, blockedByLdr: true, msg, resultCard: partnerCard(state, npc, 'Sedang LDR', msg, { ribbonTone: 'amber', ico: 'map' }) };
  }

  const def = LOCAL_PARTNER_ACTIONS.find((a) => a.id === actionId);
  if (!def) return { ok: false, msg: 'Aksi pasangan tidak dikenali.' };
  if (def.adultOnly && (age < 18 || (npc.age || 0) < 18)) {
    const msg = `"${def.label}" hanya tersedia untuk usia 18 tahun ke atas.`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Belum Cukup Umur', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }
  if (def.marriedOnly && !isMarriedPartner(npc)) {
    const msg = `"${def.label}" hanya tersedia setelah menikah sah.`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Khusus Menikah', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }

  const maxQ = PARTNER_QUOTAS[def.quotaKey] ?? 3;
  if (getPartnerQuotaUsed(state, npc.id, def.quotaKey) >= maxQ) {
    const msg = `Kuota "${def.label}" tahun ini sudah habis (${maxQ}/${maxQ}).`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Kuota Habis', msg, { ribbonTone: 'amber', ico: 'star' }) };
  }

  markNpcContact(state, npc);
  setStage(state, 'rumah_pagi', 'happy', `Bersama ${pCall}`, npc.id);

  if (actionId === 'date_night') {
    const opt = SPECIAL_DATE_OPTIONS.find((x) => x.id === payload.dateId) || SPECIAL_DATE_OPTIONS[0];
    const cost = eraCost(opt.cost, year);
    const sp = spendMoney(state, 'Gaya Hidup', `Kencan spesial (${opt.label}) bersama ${pCall}`, cost, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + opt.closeness);
    npc.trust = clamp((npc.trust ?? 50) + opt.trust);
    npc.stress = clamp((npc.stress ?? 30) + opt.stress);
    npc.memories.unshift(`Kencan ${opt.label}`);
    applyStatDelta(state, { kebahagiaan: opt.happy, stres: opt.stress });
    const body = `Kalian menikmati ${opt.label} (${rp(cost)}). Tawa dan kehangatan membuat hubungan makin erat!`;
    addLog(state, `Aku mengajak ${pCall} kencan spesial: ${opt.label} (${rp(cost)}).`, { tone: 'good' });
    return { ok: true, cost, msg: body, resultCard: partnerCard(state, npc, `${opt.label}!`, body, { ribbonTone: 'mint', ico: 'star' }) };
  }

  if (actionId === 'deep_talk') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.trust = clamp((npc.trust ?? 50) + 12);
    npc.closeness = clamp((npc.closeness ?? 50) + 7);
    npc.stress = clamp((npc.stress ?? 30) - 8);
    applyStatDelta(state, { stres: -10, kebahagiaan: 6 });
    const body = `Obrolan panjang dari hati ke hati di malam tenang membuat kalian lebih saling memahami. Kepercayaan melonjak (+12)!`;
    addLog(state, `Aku dan ${pCall} melakukan deep talk panjang untuk saling memahami isi hati.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Deep Talk Hangat', body, { ribbonTone: 'cyan', ico: 'chat', barLabel: 'Kepercayaan', barValue: npc.trust }) };
  }

  if (actionId === 'anniversary') {
    const cost = eraCost(ANNIVERSARY_BASE_COST, year);
    const sp = spendMoney(state, 'Gaya Hidup', `Perayaan anniversary/ulang tahun bersama ${pCall}`, cost, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + 18);
    npc.trust = clamp((npc.trust ?? 50) + 10);
    npc.memories.unshift(`Merayakan anniversary penuh kesan`);
    applyStatDelta(state, { kebahagiaan: 16, stres: -10 });
    const body = `Perayaan anniversary / ulang tahun (${rp(cost)}) berjalan penuh haru dan kejutan manis. Kedekatan +18, Bahagia +16!`;
    addLog(state, `Aku merayakan hari spesial anniversary bersama ${pCall} (${rp(cost)}).`, { tone: 'good' });
    return { ok: true, cost, msg: body, resultCard: partnerCard(state, npc, 'Happy Anniversary!', body, { ribbonTone: 'mint', ico: 'spark' }) };
  }

  if (actionId === 'cook_together') {
    const cost = eraCost(95000, year);
    const sp = spendMoney(state, 'Gaya Hidup', `Belanja bahan masak bareng ${pCall}`, cost, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + 9);
    npc.stress = clamp((npc.stress ?? 30) - 6);
    applyStatDelta(state, { kebahagiaan: 7, kesehatan: 2, stres: -6 });
    const body = `Dapur sempat sedikit berantakan, tapi masakan buatan kalian berdua (${rp(cost)}) terasa luar biasa hangat.`;
    addLog(state, `Aku dan ${pCall} masak bareng di rumah dan makan bersama.`, { tone: 'good' });
    return { ok: true, cost, msg: body, resultCard: partnerCard(state, npc, 'Masak Bareng Seru!', body, { ribbonTone: 'mint', ico: 'home' }) };
  }

  if (actionId === 'joint_save') {
    const rawAmt = Number(payload.amount);
    const amt = Number.isFinite(rawAmt) && rawAmt > 0 ? Math.round(rawAmt) : eraCost(500000, year);
    const sp = spendMoney(state, 'Lainnya', `Tabungan target bersama ${pCall}`, amt, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.jointSavings = Math.round((npc.jointSavings || 0) + amt);
    npc.trust = clamp((npc.trust ?? 50) + 6);
    npc.closeness = clamp((npc.closeness ?? 50) + 5);
    applyStatDelta(state, { kebahagiaan: 5, stres: -3 });
    addHabitSignal(state, 'hemat', 1);
    const body = `Kamu menyisihkan ${rp(amt)} ke tabungan target bersama! Total saldo bersama tercatat: ${rp(npc.jointSavings)}.`;
    addLog(state, `Aku menyetor ${rp(amt)} ke tabungan bersama ${pCall} (total ${rp(npc.jointSavings)}).`, { tone: 'good' });
    return {
      ok: true,
      jointSavings: npc.jointSavings,
      msg: body,
      resultCard: partnerCard(state, npc, 'Tabungan Bersama Bertambah', body, { ribbonTone: 'mint', ico: 'bank' })
    };
  }

  if (actionId === 'apologize') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.closeness = clamp((npc.closeness ?? 50) + 10);
    npc.trust = clamp((npc.trust ?? 50) + 8);
    applyStatDelta(state, { stres: -4, kebahagiaan: 4 });
    const body = `Dengan tulus kamu mengakui kesalahan dan meminta maaf. ${pCall} belum sepenuhnya lupa, tapi menghargai usahamu memperbaiki hubungan.`;
    addLog(state, `Aku meminta maaf dengan tulus kepada ${pCall} untuk memperbaiki hubungan kami.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Permintaan Maaf Diterima', body, { ribbonTone: 'cyan', ico: 'rel', barLabel: 'Kepercayaan', barValue: npc.trust }) };
  }

  if (actionId === 'counseling') {
    const cost = eraCost(COUNSELING_BASE_COST, year);
    const sp = spendMoney(state, 'Kesehatan', `Sesi konseling pasangan bersama ${pCall}`, cost, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    npc.trust = clamp((npc.trust ?? 50) + 22);
    npc.closeness = clamp((npc.closeness ?? 50) + 12);
    npc.stress = clamp((npc.stress ?? 30) - 10);
    npc.cheatedOnByPlayer = false;
    npc.partnerCheatingActive = false;
    npc.partnerCheatingDiscovered = false;
    npc.memories.unshift(`Menjalani konseling pasangan`);
    applyStatDelta(state, { stres: -12, kebahagiaan: 10 });
    const body = `Sesi konseling profesional (${rp(cost)}) membantu kalian mengurai luka lama secara dewasa. Kepercayaan pulih +22 dan kedekatan +12!`;
    addLog(state, `Aku dan ${pCall} menjalani konseling pasangan (${rp(cost)}) untuk memulihkan kepercayaan.`, { tone: 'good' });
    return { ok: true, cost, msg: body, resultCard: partnerCard(state, npc, 'Sesi Konseling Berhasil', body, { ribbonTone: 'mint', ico: 'med', barLabel: 'Kepercayaan', barValue: npc.trust }) };
  }

  if (actionId === 'baby_talk') {
    bumpPartnerQuota(state, npc.id, def.quotaKey);
    const rng = getRng(state);
    const willing = (npc.closeness ?? 50) >= 60 && (npc.trust ?? 50) >= 55;
    if (!willing) {
      applyStatDelta(state, { stres: 4 });
      const body = `${pCall} merasa hubungan kalian perlu lebih stabil dulu sebelum membicarakan kehadiran buah hati.`;
      addLog(state, `Diskusi soal rencana anak dengan ${pCall} ditunda hingga hubungan lebih mantap.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: partnerCard(state, npc, 'Belum Siap', body, { ribbonTone: 'amber', ico: 'baby' }) };
    }
    const fert = evaluateBiologicalFertility(state, npc);
    if (fert.menopause) {
      npc.closeness = clamp((npc.closeness ?? 50) + 4);
      const body = `Kalian berdiskusi dari hati ke hati. ${fert.reason} Kalian sepakat menikmati kebersamaan atau mempertimbangkan adopsi jika menginginkan anak.`;
      addLog(state, `Aku dan ${pCall} membicarakan rencana anak, namun usia biologis sudah melewati masa subur alami.`, { tone: 'normal' });
      return { ok: true, pregnant: false, menopauseBlocked: true, msg: body, resultCard: partnerCard(state, npc, 'Pertimbangan Usia', body, { ribbonTone: 'amber', ico: 'baby' }) };
    }
    state.char.birthControl = false;
    npc.closeness = clamp((npc.closeness ?? 50) + 10);
    applyStatDelta(state, { kebahagiaan: 10 });
    const chance = fert.fertile ? 0.42 * fert.ageMult : 0;
    if (fert.fertile && !state.char.pregnant && rng.chance(chance)) {
      state.char.pregnant = true;
      state.char.pregnantPartnerId = npc.id;
      const body = `Diskusi hangat tentang masa depan keluarga berujung kabar bahagia: kalian menantikan buah hati tahun depan!`;
      addLog(state, `Setelah bersepakat merencanakan momongan, kabar bahagia datang: kami menantikan buah hati!`, { tone: 'good' });
      return { ok: true, pregnant: true, msg: body, resultCard: partnerCard(state, npc, 'Kabar Bahagia!', body, { ribbonTone: 'mint', ico: 'baby' }) };
    }
    const body = `Kalian sepakat menyiapkan tabungan dan mental untuk kehadiran momongan. Kontrasepsi dinonaktifkan.`;
    addLog(state, `Aku dan ${pCall} sepakat mulai merencanakan kehadiran momongan.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: partnerCard(state, npc, 'Rencana Buah Hati', body, { ribbonTone: 'mint', ico: 'baby' }) };
  }

  return { ok: false, msg: 'Aksi pasangan tidak didukung.' };
}

/**
 * Hitung peluang pasangan bersedia diboyong ke kota/negara pemain.
 */
export function computePartnerRelocationChance(state, npc) {
  ensurePartnerState(state);
  ensurePartnerNpcFields(state, npc);
  const married = isMarriedPartner(npc);
  const loc = getPartnerLocationStatus(state, npc);
  const close = Number(npc.closeness ?? 50);
  const trust = Number(npc.trust ?? 50);
  const open = Number(npc.openMinded ?? 50);
  const rel = Number(npc.religiosity ?? 50);
  const hasGoodJob = (npc.monthlySalary || 0) >= eraCost(6500000, currentYear(state));
  const conservativeParents = getParents(state).some((p) => (p.religiosity ?? 50) >= 72 || (p.openMinded ?? 50) < 40);
  const isAbroadTarget = loc.isAbroadPlayer && loc.crossCountry;

  const factors = [];
  let chance = married ? 0.56 : 0.14;
  factors.push({ label: married ? 'Sudah Menikah Sah (Suami/Istri)' : 'Belum Menikah (Pacar/Tunangan)', delta: married ? +56 : +14 });

  if (close >= 75) { chance += 0.18; factors.push({ label: `Kedekatan tinggi (${close}%)`, delta: +18 }); }
  else if (close < 55) { chance -= 0.18; factors.push({ label: `Kedekatan kurang (${close}%)`, delta: -18 }); }

  if (trust >= 70) { chance += 0.14; factors.push({ label: `Kepercayaan tinggi (${trust}%)`, delta: +14 }); }
  else if (trust < 50) { chance -= 0.2; factors.push({ label: `Kepercayaan rendah (${trust}%)`, delta: -20 }); }

  if (open >= 65) { chance += 0.1; factors.push({ label: `Open-minded tinggi (${open}%)`, delta: +10 }); }
  else if (!married && open < 45) { chance -= 0.16; factors.push({ label: `Kurang terbuka pindah jauh (${open}%)`, delta: -16 }); }

  if (!married) {
    if (hasGoodJob) { chance -= 0.18; factors.push({ label: 'Pasangan sudah punya pekerjaan mapan', delta: -18 }); }
    if (rel >= 68) { chance -= 0.15; factors.push({ label: 'Religiusitas tinggi (sungkan tinggal sebelum sah)', delta: -15 }); }
    if (conservativeParents) { chance -= 0.12; factors.push({ label: 'Restu keluarga masih konservatif', delta: -12 }); }
    if (isAbroadTarget) { chance -= 0.22; factors.push({ label: 'Sulit dapat visa pasangan tanpa ikatan nikah', delta: -22 }); }
  } else if (isAbroadTarget) {
    chance += 0.08;
    factors.push({ label: 'Jalur Dependent / Spouse Visa tersedia', delta: +8 });
  }

  const minChance = married ? 0.25 : 0.03;
  const maxChance = married ? 0.96 : (isAbroadTarget ? 0.42 : 0.65);
  const finalChance = clamp(Math.round(chance * 100), Math.round(minChance * 100), Math.round(maxChance * 100)) / 100;

  return {
    chance: finalChance,
    percent: Math.round(finalChance * 100),
    married,
    isAbroadTarget,
    dependentVisaPreview: isAbroadTarget && married ? buildDependentVisaForPartner(state, state.char.country) : null,
    costInfo: getRelocationMoveCost(state, npc),
    factors
  };
}

export function relocatePartnerToPlayer(state, npcId, opts = {}) {
  ensurePartnerState(state);
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Tidak bisa memboyong pasangan saat sedang di tahanan.' };
  }
  const npc = getPartnerNpcOrFail(state, npcId);
  if (!npc) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  const year = currentYear(state);
  const rng = getRng(state);
  const pCall = getNpcCallName(state, npc);

  const info = computePartnerRelocationChance(state, npc);
  if (info.costInfo.cost > 0 && Math.max(0, Math.round(state.finance?.cash || 0)) < info.costInfo.cost) {
    const msg = `Uang kas belum cukup untuk biaya pindahan (butuh ${rp(info.costInfo.cost)}).`;
    return { ok: false, msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', msg, { ribbonTone: 'red', ico: 'warn' }) };
  }

  const accepted = opts.forceAccept === true ? true : opts.forceAccept === false ? false : rng.chance(info.chance);
  if (!accepted) {
    npc.closeness = clamp((npc.closeness ?? 50) - 3);
    applyStatDelta(state, { kebahagiaan: -5, stres: 4 });
    const reason = info.isAbroadTarget && !info.married
      ? `${pCall} menolak ikut pindah ke luar negeri sebelum ada ikatan pernikahan sah dan kepastian visa.`
      : `${pCall} masih berat meninggalkan kota asal, pekerjaan, dan keluarganya saat ini.`;
    addLog(state, `Aku mengajak ${pCall} pindah ke ${info.costInfo.targetLabel}, tetapi ia belum bersedia.`, { tone: 'warn' });
    return {
      ok: false,
      accepted: false,
      chance: info.chance,
      msg: reason,
      resultCard: partnerCard(state, npc, 'Belum Bersedia Pindah', reason, { ribbonTone: 'amber', ico: 'map' })
    };
  }

  if (info.costInfo.cost > 0) {
    const sp = spendMoney(state, 'Gaya Hidup', `Biaya tiket & pindahan ${pCall} ke ${info.costInfo.targetLabel}`, info.costInfo.cost, { mandatory: false });
    if (!sp.ok) {
      return { ok: false, msg: sp.msg, resultCard: partnerCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
  }

  const targetCountry = state.char.country || 'Indonesia';
  const targetAbroadCity = targetCountry !== 'Indonesia' ? (state.char.abroadCity || targetCountry) : null;
  npc.country = targetCountry;
  npc.abroadCity = targetAbroadCity;
  npc.cityId = targetCountry !== 'Indonesia' ? targetAbroadCity : state.char.cityId;
  npc.inHousehold = true;
  npc.reunionActiveYear = null;
  npc.ldrYears = 0;

  let visaNote = '';
  if (targetCountry !== 'Indonesia') {
    if (info.married) {
      npc.visa = buildDependentVisaForPartner(state, targetCountry);
      visaNote = ` Visa diterbitkan: ${npc.visa.label} (${npc.visa.code})${npc.visa.canWork ? ' — boleh bekerja.' : ' — tidak mengizinkan bekerja.'}`;
      if (!npc.visa.canWork) {
        npc.monthlySalary = 0;
      }
    } else {
      npc.visa = {
        code: 'Visitor/Temp',
        label: 'Izin Tinggal Sementara (Non-Spouse)',
        category: 'temporary',
        country: targetCountry,
        canWork: false,
        yearsLeft: 1,
        note: 'Bukan visa pasangan sah; tidak boleh bekerja.'
      };
      npc.monthlySalary = 0;
      visaNote = ` Karena belum menikah sah, ${pCall} hanya memakai izin tinggal sementara (tidak boleh bekerja).`;
    }
  } else {
    npc.visa = null;
  }

  npc.closeness = clamp((npc.closeness ?? 50) + 18);
  npc.trust = clamp((npc.trust ?? 50) + 14);
  npc.memories.unshift(`Resmi pindah bersama ke ${info.costInfo.targetLabel}`);
  applyStatDelta(state, { kebahagiaan: 16, stres: -10 });

  const body = `Kabar bahagia! ${pCall} sepakat pindah dan kini tinggal bersamamu di ${info.costInfo.targetLabel}. Mode LDR resmi berakhir!${visaNote}`;
  addLog(state, `${pCall} resmi kuboyong pindah ke ${info.costInfo.targetLabel}.${visaNote}`, { tone: 'good' });
  return {
    ok: true,
    accepted: true,
    chance: info.chance,
    visa: npc.visa,
    msg: body,
    resultCard: partnerCard(state, npc, 'Berhasil Boyong Pasangan!', body, { ribbonTone: 'mint', ico: 'home' })
  };
}

/**
 * Saat pemain pulang permanen ke Indonesia atau pindah kota dengan pasangan `inHousehold`.
 */
export function handlePartnerOnPlayerRelocate(state, decision = 'bring', targetLoc = {}) {
  ensurePartnerState(state);
  const partner = getPartner(state);
  if (!partner) return { ok: false, msg: 'Tidak ada pasangan aktif.' };
  ensurePartnerNpcFields(state, partner);
  const year = currentYear(state);
  const rng = getRng(state);
  const pCall = getNpcCallName(state, partner);
  const targetCountry = targetLoc.country || 'Indonesia';
  const targetCityId = targetLoc.cityId || state.char.cityId;
  const targetAbroadCity = targetCountry !== 'Indonesia' ? (targetLoc.abroadCity || targetCountry) : null;
  const destLabel = getLocationDisplayName(targetAbroadCity || targetCityId, targetCountry);

  if (decision === 'ldr') {
    partner.inHousehold = false;
    partner.ldrYears = 1;
    addLog(state, `Aku pindah ke ${destLabel}, sementara ${pCall} memilih menetap sementara. Kami kembali menjalani LDR.`, { tone: 'warn' });
    return { ok: true, outcome: 'ldr', msg: `Kamu dan ${pCall} kembali menjalani hubungan jarak jauh (LDR).` };
  }

  const married = isMarriedPartner(partner);
  const chance = married ? 0.92 : 0.45;
  const agrees = targetLoc.forceAccept === true ? true : rng.chance(chance);
  if (agrees) {
    partner.country = targetCountry;
    partner.cityId = targetCountry !== 'Indonesia' ? targetAbroadCity : targetCityId;
    partner.abroadCity = targetAbroadCity;
    partner.inHousehold = true;
    partner.reunionActiveYear = null;
    partner.ldrYears = 0;
    partner.visa = targetCountry !== 'Indonesia' && married ? buildDependentVisaForPartner(state, targetCountry) : null;
    partner.memories.unshift(`Ikut pindah bersama ke ${destLabel}`);
    addLog(state, `${pCall} setia ikut pindah bersamamu ke ${destLabel}.`, { tone: 'good' });
    return {
      ok: true,
      outcome: 'brought',
      msg: `${pCall} ikut pindah bersamamu ke ${destLabel}!`,
      resultCard: partnerCard(state, partner, 'Berangkat Bersama!', `${pCall} ikut pindah bersamamu ke ${destLabel}. Hubungan tetap utuh satu atap!`, { ribbonTone: 'mint', ico: 'home' })
    };
  }

  partner.inHousehold = false;
  partner.ldrYears = 1;
  partner.closeness = clamp((partner.closeness ?? 50) - 6);
  addLog(state, `${pCall} belum siap ikut pindah ke ${destLabel}, sehingga kalian kembali menjalani LDR.`, { tone: 'warn' });
  return {
    ok: true,
    outcome: 'ldr',
    msg: `${pCall} memilih bertahan dulu di lokasi sebelumnya. Kalian kembali LDR.`,
    resultCard: partnerCard(state, partner, 'Kembali LDR', `${pCall} belum siap ikut pindah ke ${destLabel}. Kalian kembali menjalani LDR.`, { ribbonTone: 'amber', ico: 'map' })
  };
}

/**
 * Selingkuh (18+ untuk kedua pihak).
 */
export function attemptCheating(state, opts = {}) {
  ensurePartnerState(state);
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const partner = getPartner(state);
  if (!partner) return { ok: false, msg: 'Kamu belum memiliki pasangan aktif.' };
  ensurePartnerNpcFields(state, partner);
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa dilakukan selama menjalani masa tahanan.' };

  const playerAge = Number(state.char?.age || 0);
  const targetAge = Number(opts.targetAge ?? 22);
  if (playerAge < 18 || targetAge < 18 || (partner.age || 0) < 18) {
    const msg = 'Perselingkuhan dewasa dikunci ketat hanya untuk karakter berusia 18 tahun ke atas.';
    return { ok: false, blockedByAge: true, msg, resultCard: partnerCard(state, partner, 'Khusus Dewasa (18+)', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }

  const rng = getRng(state);
  const year = currentYear(state);
  const sourceId = opts.sourceId || 'acquaintance';
  const sourceMeta = CHEATING_SOURCES.find((s) => s.id === sourceId) || CHEATING_SOURCES[1];

  let affairNpc = null;
  if (opts.targetNpcId) {
    affairNpc = (state.npcs || []).find((n) => n.id === opts.targetNpcId && n.alive)
      || (state.career?.coworkers || []).find((n) => n.id === opts.targetNpcId && n.alive);
  }
  const affairName = opts.targetName || affairNpc?.name || (sourceId === 'dating_app' ? 'Kenalan Dating App' : sourceId === 'coworker' ? 'Rekan Kantor' : 'Selingkuhan');

  state.char.cheatedCount = (state.char.cheatedCount || 0) + 1;
  partner.cheatedOnByPlayer = true;
  if (!state.char.flags.includes('pernah_selingkuh')) state.char.flags.push('pernah_selingkuh');

  applyStatDelta(state, { integritas: -12, keimanan: -8, stres: 10, kebahagiaan: 4 });
  addHabitSignal(state, 'licik', 2);

  // Risiko HRD jika rekan kerja
  let hrdTriggered = false;
  if (sourceMeta.hrdRisk && state.career?.jobId) {
    const hrdChance = opts.forceHrd === true ? 1 : 0.35;
    if (rng.chance(hrdChance)) {
      hrdTriggered = true;
      state.career.spKantor = Math.min(3, (state.career.spKantor || 0) + 1);
      applyStatDelta(state, { repSekolah: -12, stres: 8 });
      addLog(state, `Skandal cinlok gelap di kantor dengan ${affairName} tercium HRD! Kamu dijatuhi SP ${state.career.spKantor}/3.`, { tone: 'bad' });
    }
  }

  const loc = getPartnerLocationStatus(state, partner);
  const detectChance = computePartnerDetectChance(state, partner, {
    kind: 'cheat',
    detectBonus: sourceMeta.detectBonus || 0
  });

  const discovered = opts.forceDiscover === true ? true : opts.forceDiscover === false ? false : rng.chance(detectChance);
  const affairMeta = {
    sourceId,
    sourceLabel: sourceMeta.label,
    affairNpcId: affairNpc?.id || null,
    affairName,
    affairGender: affairNpc?.gender || (partner.gender === 'L' ? 'P' : 'L'),
    hrdTriggered
  };

  if (discovered) {
    partner.memories.unshift(`Mengetahui pengkhianatanmu dengan ${affairName}`);
    addLog(state, `Gawat! Perselingkuhanmu dengan ${affairName} ketahuan oleh ${partner.name}!`, { tone: 'bad' });
    return {
      ok: true,
      discovered: true,
      hrdTriggered,
      affairMeta,
      openConfrontation: true,
      msg: `${partner.name} memergoki perselingkuhanmu dengan ${affairName}!`,
      confrontationModal: {
        type: 'cheating_confrontation',
        partnerId: partner.id,
        partnerName: partner.name,
        affairMeta,
        isLdr: !loc.sameLoc,
        isMarried: isMarriedPartner(partner)
      }
    };
  }

  const body = `Hubungan gelapmu dengan ${affairName} (${sourceMeta.label}) sementara belum ketahuan, namun integritas dan ketenangan batinmu merosot.${hrdTriggered ? ' Di kantor, gosip cinlok sampai ke telinga HRD (SP +1)!' : ''}`;
  addLog(state, `Aku diam-diam berselingkuh dengan ${affairName} di belakang ${partner.name}. Untung sementara belum ketahuan.`, { tone: 'warn' });
  return {
    ok: true,
    discovered: false,
    hrdTriggered,
    affairMeta,
    msg: body,
    resultCard: partnerCard(state, partner, 'Sementara Aman...', body, { ribbonTone: 'amber', ico: 'alert', barLabel: 'Integritas', barValue: state.char.hidden?.integritas ?? 50 })
  };
}

export function setupChildSupportOnDivorce(state, exNpc) {
  if (!state || !exNpc) return { active: false, count: 0 };
  const minorKids = (state.npcs || []).filter((n) => (
    n && n.alive && n.group === 'children'
    && (Number(n.age) || 0) < 18
    && !n.abandoned
    && n.acknowledged !== false
    && (!n.otherParentId || n.otherParentId === exNpc.id)
  ));
  if (minorKids.length > 0) {
    exNpc.childSupportActive = true;
    exNpc.childSupportChildIds = minorKids.map((k) => k.id);
    return { active: true, count: minorKids.length, childIds: exNpc.childSupportChildIds };
  }
  exNpc.childSupportActive = false;
  exNpc.childSupportChildIds = [];
  return { active: false, count: 0, childIds: [] };
}

export function splitDivorceAssets(state, partnerName, opts = {}) {
  const fin = state.finance;
  const year = currentYear(state);
  const ratio = typeof opts.ratio === 'number'
    ? opts.ratio
    : (opts.fault === 'player' ? 0.40 : opts.fault === 'partner' ? 0.25 : 0.35);

  const cashNow = Math.max(0, Math.round(fin.cash || 0));
  const acc = fin.bankAccount;
  const bankNow = ((state.char.age || 0) >= 17 && acc?.opened && acc.type === 'reguler' && !acc.dormant)
    ? Math.max(0, Math.round(acc.balance || 0))
    : 0;

  const inv = fin.investments || {};
  const invKeys = ['deposito', 'reksadana', 'saham', 'sbn'];
  const invTotal = invKeys.reduce((s, k) => s + Math.max(0, Math.round(inv[k] || 0)), 0);

  const marketCryptoCoins = fin.market?.crypto && typeof fin.market.crypto === 'object'
    ? Object.values(fin.market.crypto).filter((c) => c && (Number(c.ownedUnits) || 0) > 0 && (Number(c.price) || 0) > 0)
    : [];
  const marketCryptoVal = marketCryptoCoins.reduce(
    (s, c) => s + Math.round(Math.max(0, Number(c.ownedUnits || 0)) * Math.max(0, Number(c.price || 0))),
    0
  );
  const invKriptoRaw = Math.max(0, Math.round(inv.kripto || 0));
  const cryptoValNow = marketCryptoVal > 0 ? marketCryptoVal : invKriptoRaw;

  const goldUnit = getGoldUnitPrice(state, year);
  const goldGramsNow = Math.max(0, Number(fin.goldGrams || 0));
  const goldValNow = Math.round(goldGramsNow * goldUnit);

  const totalDivisible = cashNow + bankNow + invTotal + cryptoValNow + goldValNow;
  const split = Math.round(totalDivisible * ratio);
  if (split <= 0) return 0;

  // 1. Potong dulu dari kas + rekening bank reguler aktif (hormati rekening dormant!)
  const liquidTarget = Math.min(split, cashNow + bankNow);
  if (liquidTarget > cashNow && bankNow > 0) {
    withdrawFromBank(state, Math.min(bankNow, liquidTarget - cashNow));
  }
  if (liquidTarget > 0) {
    spendMoney(state, 'Lainnya', `Pembagian harta gana-gini cerai (${partnerName})`, liquidTarget, { mandatory: true });
  }

  // 2. Bila likuiditas tidak cukup, potong proporsional dari investasi, kripto, dan emas
  let rem = split - liquidTarget;
  const nonLiquidTotal = invTotal + cryptoValNow + goldValNow;

  const deductCryptoAmount = (targetTake) => {
    const need = Math.max(0, Math.round(targetTake));
    if (need <= 0) return 0;
    const activeCoins = fin.market?.crypto && typeof fin.market.crypto === 'object'
      ? Object.values(fin.market.crypto).filter((c) => c && (Number(c.ownedUnits) || 0) > 0 && (Number(c.price) || 0) > 0)
      : [];
    const curMarketVal = activeCoins.reduce(
      (s, c) => s + Math.round(Math.max(0, Number(c.ownedUnits || 0)) * Math.max(0, Number(c.price || 0))),
      0
    );
    if (curMarketVal > 0) {
      const coinCut = Math.min(1, need / curMarketVal);
      for (const coin of activeCoins) {
        const units = Math.max(0, Number(coin.ownedUnits || 0));
        const takeUnits = Math.min(units, Math.round(units * coinCut * 1_000_000) / 1_000_000);
        coin.ownedUnits = Math.max(0, Math.round((units - takeUnits) * 1_000_000) / 1_000_000);
        if (coin.ownedUnits === 0) coin.avgBuyPrice = 0;
      }
      const nextMarketVal = Object.values(fin.market.crypto).reduce(
        (s, c) => s + Math.round(Math.max(0, Number(c?.ownedUnits || 0)) * Math.max(0, Number(c?.price || 0))),
        0
      );
      if (fin.investments) fin.investments.kripto = nextMarketVal;
      return Math.min(need, Math.max(0, curMarketVal - nextMarketVal));
    }
    const curKripto = Math.max(0, Math.round(inv.kripto || 0));
    const taken = Math.min(curKripto, need);
    if (fin.investments) fin.investments.kripto = Math.max(0, curKripto - taken);
    return taken;
  };

  if (rem > 0 && nonLiquidTotal > 0) {
    const cutRatio = Math.min(1, rem / nonLiquidTotal);

    if (fin.investments) {
      for (const k of invKeys) {
        if (rem <= 0) break;
        const cur = Math.max(0, Math.round(inv[k] || 0));
        if (cur <= 0) continue;
        const take = Math.min(cur, rem, Math.round(cur * cutRatio));
        inv[k] = cur - take;
        rem -= take;
      }
    }

    if (rem > 0 && cryptoValNow > 0) {
      const cryptoTake = Math.min(cryptoValNow, rem, Math.round(cryptoValNow * cutRatio));
      rem -= deductCryptoAmount(cryptoTake);
    }

    if (rem > 0 && goldGramsNow > 0 && goldUnit > 0) {
      const goldTargetTake = Math.min(goldValNow, rem, Math.round(goldValNow * cutRatio));
      const gramsNeeded = Math.min(goldGramsNow, Number((goldTargetTake / goldUnit).toFixed(2)));
      const takenVal = Math.min(rem, Math.round(gramsNeeded * goldUnit));
      fin.goldGrams = Math.max(0, Number((goldGramsNow - gramsNeeded).toFixed(2)));
      rem -= takenVal;
    }

    // Sapu sisa pembulatan kecil bila masih ada kewajiban gono-gini tersisa
    if (rem > 0 && fin.investments) {
      for (const k of invKeys) {
        if (rem <= 0) break;
        const cur = Math.max(0, Math.round(inv[k] || 0));
        if (cur <= 0) continue;
        const take = Math.min(cur, rem);
        inv[k] = cur - take;
        rem -= take;
      }
    }
    if (rem > 0) {
      rem -= deductCryptoAmount(rem);
    }
    if (rem > 0 && (fin.goldGrams || 0) > 0 && goldUnit > 0) {
      const curGrams = Math.max(0, Number(fin.goldGrams || 0));
      const gramsNeeded = Math.min(curGrams, Number((rem / goldUnit).toFixed(2)));
      const takenVal = Math.min(rem, Math.round(gramsNeeded * goldUnit));
      fin.goldGrams = Math.max(0, Number((curGrams - gramsNeeded).toFixed(2)));
      rem -= takenVal;
    }
  }

  return split;
}

export function resolveCheatingConfrontation(state, choice, affairMeta = {}) {
  ensurePartnerState(state);
  const partner = getPartner(state);
  if (!partner) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  ensurePartnerNpcFields(state, partner);
  const rng = getRng(state);
  const year = currentYear(state);
  const married = isMarriedPartner(partner);
  const affairName = affairMeta.affairName || 'Selingkuhan';

  if (married) {
    applyStatDelta(state, { repKeluarga: -14 });
    state.npcs.filter((n) => n.alive && (n.group === 'parents' || n.group === 'in_laws')).forEach((fam) => {
      fam.closeness = clamp((fam.closeness ?? 50) - 10);
      fam.memories = fam.memories || [];
      fam.memories.unshift(`Kecewa karena skandal perselingkuhan`);
    });
  }

  if (choice === 'apologize') {
    const trustDrop = rng.int(40, 50);
    partner.trust = clamp((partner.trust ?? 50) - trustDrop);
    partner.closeness = clamp((partner.closeness ?? 50) - 22);
    const keepTogether = partner.trust > 10 || (married && rng.chance(0.55));
    if (keepTogether) {
      const nextTrait = rng.chance(0.5) ? 'posesif' : 'emosional';
      partner.trait = nextTrait;
      partner.lastTraitChangeYear = year;
      partner.memories.unshift(`Memberi kesempatan kedua pasca selingkuh`);
      const body = `Kamu mengakui kesalahan dan memohon ampun. ${partner.name} memilih bertahan dengan syarat ketat, namun kepercayaannya anjlok (-${trustDrop}) dan sikapnya berubah menjadi lebih ${nextTrait}.`;
      addLog(state, body, { tone: 'warn' });
      return { ok: true, outcome: 'forgiven_scarred', msg: body, resultCard: partnerCard(state, partner, 'Kesempatan Kedua yang Berat', body, { ribbonTone: 'amber', ico: 'alert', barLabel: 'Kepercayaan', barValue: partner.trust }) };
    }
    const split = married ? splitDivorceAssets(state, partner.name, { fault: 'player' }) : 0;
    partner.group = 'exes';
    partner.role = married ? 'Mantan Pasangan' : 'Mantan Pacar';
    partner.inHousehold = false;
    partner.financeShared = false;
    const cs = married ? setupChildSupportOnDivorce(state, partner) : { active: false, count: 0 };
    applyStatDelta(state, { kebahagiaan: -14, stres: 12 });
    const csNote = cs.active ? ` Kewajiban nafkah untuk ${cs.count} anak aktif hingga dewasa.` : '';
    const body = `Permintaan maafmu tak cukup menghapus luka. ${partner.name} memilih mengakhiri hubungan${married ? ` (pembagian harta: ${rp(split)})` : ''}.${csNote}`;
    addLog(state, body, { tone: 'bad' });
    return { ok: true, outcome: 'dumped', split, msg: body, resultCard: partnerCard(state, partner, married ? 'Resmi Bercerai' : 'Diputus!', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  if (choice === 'gaslight') {
    const fooled = rng.chance(0.2);
    if (fooled) {
      partner.trust = clamp((partner.trust ?? 50) - 18);
      applyStatDelta(state, { integritas: -6 });
      addHabitSignal(state, 'licik', 1);
      const body = `Entah bagaimana, bantahanmu sementara membuat ${partner.name} ragu dan menunda konflik. Meski begitu kepercayaannya retak (-18).`;
      addLog(state, body, { tone: 'warn' });
      return { ok: true, outcome: 'escaped', msg: body, resultCard: partnerCard(state, partner, 'Sementara Lolos', body, { ribbonTone: 'amber', ico: 'chat', barLabel: 'Kepercayaan', barValue: partner.trust }) };
    }
    partner.trust = 0;
    partner.closeness = clamp((partner.closeness ?? 50) - 45);
    applyStatDelta(state, { repKeluarga: -10, repKampung: -10, stres: 12 });
    const split = married ? splitDivorceAssets(state, partner.name, { fault: 'player' }) : 0;
    partner.group = 'exes';
    partner.role = married ? 'Mantan Pasangan' : 'Mantan Pacar';
    partner.inHousehold = false;
    partner.financeShared = false;
    const cs = married ? setupChildSupportOnDivorce(state, partner) : { active: false, count: 0 };
    const csNote = cs.active ? ` Kewajiban nafkah untuk ${cs.count} anak aktif hingga dewasa.` : '';
    const body = `Bukti terlalu kuat! ${partner.name} murka karena merasa dibohongi, membeberkan masalah ke keluarga dan lingkungan, lalu langsung mengakhiri hubungan${married ? ` (pembagian harta: ${rp(split)})` : ''}.${csNote}`;
    addLog(state, body, { tone: 'bad' });
    return { ok: true, outcome: 'busted_hard', split, msg: body, resultCard: partnerCard(state, partner, 'Skandal Terbongkar!', body, { ribbonTone: 'red', ico: 'bolt' }) };
  }

  if (choice === 'leave_for_affair') {
    const split = married ? splitDivorceAssets(state, partner.name, { fault: 'player' }) : 0;
    partner.group = 'exes';
    partner.role = married ? 'Mantan Pasangan' : 'Mantan Pacar';
    partner.inHousehold = false;
    partner.financeShared = false;
    if (married) setupChildSupportOnDivorce(state, partner);
    partner.trust = 0;
    partner.closeness = 0;

    let newPartner = affairMeta.affairNpcId
      ? (state.npcs.find((n) => n.id === affairMeta.affairNpcId) || (state.career?.coworkers || []).find((n) => n.id === affairMeta.affairNpcId))
      : null;

    if (!newPartner) {
      const targetCountry = state.char.country || 'Indonesia';
      newPartner = createNpc(rng, {
        name: affairName !== 'Selingkuhan' && affairName !== 'Rekan Kantor' && affairName !== 'Kenalan Dating App' ? affairName : undefined,
        role: 'Pacar',
        group: 'partner',
        gender: affairMeta.affairGender || (partner.gender === 'L' ? 'P' : 'L'),
        age: Math.max(18, (state.char.age || 22) + rng.int(-3, 3)),
        birthYear: year - Math.max(18, state.char.age || 22),
        cityId: targetCountry !== 'Indonesia' ? (state.char.abroadCity || targetCountry) : state.char.cityId,
        religion: state.char.religion,
        closeness: 72,
        trust: 50
      });
      newPartner.country = targetCountry;
      newPartner.abroadCity = targetCountry !== 'Indonesia' ? (state.char.abroadCity || targetCountry) : null;
      state.npcs.push(newPartner);
    } else {
      if (!state.npcs.some((n) => n.id === newPartner.id)) state.npcs.push(newPartner);
      newPartner.group = 'partner';
      newPartner.role = 'Pacar';
      newPartner.inRelasi = true;
      newPartner.closeness = Math.max(65, newPartner.closeness ?? 65);
      newPartner.trust = Math.min(60, newPartner.trust ?? 50);
    }
    ensurePartnerNpcFields(state, newPartner);
    applyStatDelta(state, { repKeluarga: -12, stres: 8 });
    const body = `Kamu memilih meninggalkan ${partner.name}${married ? ` (cerai & pembagian harta ${rp(split)})` : ''} dan resmi berpacaran dengan ${newPartner.name}.`;
    addLog(state, body, { tone: 'twist' });
    return {
      ok: true,
      outcome: 'left_for_affair',
      split,
      newPartnerId: newPartner.id,
      msg: body,
      resultCard: partnerCard(state, newPartner, 'Pindah ke Pasangan Baru', body, { ribbonTone: 'amber', ico: 'rel' })
    };
  }

  return { ok: false, msg: 'Pilihan konfrontasi tidak dikenali.' };
}

/**
 * Evaluasi tahunan perselingkuhan balik oleh pasangan + akumulasi tahun LDR.
 */
export function evaluateAnnualPartnerCheating(state, year = currentYear(state)) {
  ensurePartnerState(state);
  const partner = getPartner(state);
  if (!partner || !partner.alive) return { triggered: false };
  ensurePartnerNpcFields(state, partner);

  const playerAge = state.char?.age || 0;
  if (playerAge < 18 || (partner.age || 0) < 18) return { triggered: false, teenLocked: true };
  if (isInPrison(state)) return { triggered: false, inPrison: true };

  const loc = getPartnerLocationStatus(state, partner);
  if (!loc.sameLoc) partner.ldrYears = (partner.ldrYears || 0) + 1;
  else partner.ldrYears = 0;

  if (partner.partnerCheatingActive) {
    // Jika sudah aktif sejak tahun lalu, peluang terungkap tahun ini meningkat
    const rng = getRng(state);
    if (!partner.partnerCheatingDiscovered && rng.chance(0.45)) {
      partner.partnerCheatingDiscovered = true;
      state.modalQueue.push({
        type: 'partner_affair_confront',
        partnerId: partner.id,
        partnerName: partner.name,
        isMarried: isMarriedPartner(partner),
        via: 'annual_event'
      });
      addLog(state, `Kabar menyakitkan! Perselingkuhan ${partner.name} akhirnya terbongkar tahun ini.`, { tone: 'bad' });
      return { triggered: true, revealed: true };
    }
    return { triggered: false, alreadyActive: true };
  }

  const gapYrs = Math.max(0, playerAge - (partner.lastContactAge ?? playerAge));
  const isImpulsive = ['craziness', 'emosional', 'gengsian'].some((k) => String(partner.trait || '').toLowerCase().includes(k)) || (partner.craziness || 0) >= 72;
  let risk = 0;
  if (partner.ldrYears >= 2) risk += 0.14;
  if (gapYrs >= 2) risk += 0.12;
  if ((partner.closeness ?? 50) < 40) risk += 0.16;
  if ((partner.trust ?? 50) < 40) risk += 0.1;
  if (isImpulsive) risk += 0.08;
  if (partner.cheatedOnByPlayer) risk += 0.12;

  if (risk <= 0) return { triggered: false };
  const rng = getRng(state);
  if (rng.chance(clamp(Math.round(risk * 100), 0, 55) / 100)) {
    partner.partnerCheatingActive = true;
    partner.partnerCheatingDiscovered = false;
    partner.partnerCheatingHinted = false;
    if (rng.chance(0.35)) {
      partner.partnerCheatingDiscovered = true;
      state.modalQueue.push({
        type: 'partner_affair_confront',
        partnerId: partner.id,
        partnerName: partner.name,
        isMarried: isMarriedPartner(partner),
        via: 'annual_event'
      });
      addLog(state, `Hatimu hancur mengetahui ${partner.name} kedapatan berselingkuh di belakangmu.`, { tone: 'bad' });
      return { triggered: true, revealed: true, risk };
    }
    return { triggered: true, revealed: false, risk };
  }

  return { triggered: false, risk };
}

export function getRandomPartnerAffairHint(state) {
  const rng = getRng(state);
  return rng.pick(PARTNER_AFFAIR_HINT_MESSAGES);
}

export function resolvePartnerAffairEvent(state, choice) {
  ensurePartnerState(state);
  const partner = getPartner(state);
  if (!partner) return { ok: false, msg: 'Pasangan tidak ditemukan.' };
  ensurePartnerNpcFields(state, partner);
  const year = currentYear(state);
  const married = isMarriedPartner(partner);

  if (choice === 'forgive_counsel') {
    const cost = eraCost(COUNSELING_BASE_COST, year);
    const hasCash = (state.finance?.cash || 0) >= cost;
    if (hasCash) {
      spendMoney(state, 'Kesehatan', `Konseling pemulihan bersama ${partner.name}`, cost, { mandatory: false });
    }
    partner.partnerCheatingActive = false;
    partner.partnerCheatingDiscovered = false;
    partner.partnerCheatingHinted = false;
    partner.trust = clamp((partner.trust ?? 50) - (hasCash ? 12 : 25));
    partner.closeness = clamp((partner.closeness ?? 50) + (hasCash ? 6 : -4));
    partner.memories.unshift(`Dimaafkan setelah perselingkuhan terungkap`);
    applyStatDelta(state, { stres: 6, kebahagiaan: -4 });
    const body = hasCash
      ? `Kamu memilih memaafkan ${partner.name} dan langsung menjalani konseling pasangan (${rp(cost)}). Luka belum hilang sepenuhnya, namun kalian bertekad memperbaiki semuanya.`
      : `Kamu memaafkan ${partner.name} tanpa sesi konseling berbayar. Kepercayaan masih terasa goyah.`;
    addLog(state, body, { tone: 'warn' });
    return { ok: true, outcome: 'forgiven', msg: body, resultCard: partnerCard(state, partner, 'Memilih Memaafkan', body, { ribbonTone: 'amber', ico: 'rel', barLabel: 'Kepercayaan', barValue: partner.trust }) };
  }

  if (choice === 'confront') {
    partner.partnerCheatingActive = false;
    partner.partnerCheatingDiscovered = false;
    partner.closeness = clamp((partner.closeness ?? 50) - 20);
    partner.trust = clamp((partner.trust ?? 50) - 30);
    partner.respect = clamp((partner.respect ?? 50) + 5);
    applyStatDelta(state, { stres: 10, kebahagiaan: -8 });
    const body = `Kamu mengonfrontasi ${partner.name} dengan tegas. Ia mengakui kesalahannya sambil menangis dan berjanji memutus kontak dengan orang ketiga.`;
    addLog(state, `Aku mengonfrontasi perselingkuhan ${partner.name}. Hubungan kami masih sangat tegang.`, { tone: 'warn' });
    return { ok: true, outcome: 'confronted', msg: body, resultCard: partnerCard(state, partner, 'Konfrontasi Panas', body, { ribbonTone: 'red', ico: 'bolt', barLabel: 'Kepercayaan', barValue: partner.trust }) };
  }

  if (choice === 'break_up_divorce') {
    const split = married ? splitDivorceAssets(state, partner.name, { fault: 'partner' }) : 0;
    partner.group = 'exes';
    partner.role = married ? 'Mantan Pasangan' : 'Mantan Pacar';
    partner.inHousehold = false;
    partner.financeShared = false;
    partner.partnerCheatingActive = false;
    partner.partnerCheatingDiscovered = false;
    const cs = married ? setupChildSupportOnDivorce(state, partner) : { active: false, count: 0 };
    applyStatDelta(state, { kebahagiaan: -10, stres: 8 });
    const csNote = cs.active ? ` Kewajiban nafkah untuk ${cs.count} anak tetap berjalan.` : '';
    const body = `Cukup sudah! Kamu resmi ${married ? `bercerai dari ${partner.name} (pembagian harta lebih ringan 25%: ${rp(split)})` : `memutus hubungan dengan ${partner.name}`}.${csNote}`;
    addLog(state, body, { tone: 'bad' });
    return { ok: true, outcome: 'ended', split, msg: body, resultCard: partnerCard(state, partner, married ? 'Resmi Bercerai' : 'Hubungan Berakhir', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  return { ok: false, msg: 'Pilihan tidak dikenali.' };
}

/**
 * Drama cemburu ringan khusus pacaran remaja (13–17 th). Tidak pernah memicu selingkuh dewasa.
 */
export function triggerTeenJealousyDrama(state, npcId) {
  ensurePartnerState(state);
  const npc = getPartnerNpcOrFail(state, npcId);
  if (!npc) return { ok: false, msg: 'Pasangan sekolah tidak ditemukan.' };
  const rng = getRng(state);
  const text = rng.pick(TEEN_JEALOUSY_TEMPLATES);
  npc.closeness = clamp((npc.closeness ?? 50) - 6);
  applyStatDelta(state, { stres: 5, kebahagiaan: -4 });
  addLog(state, `[Drama Remaja] ${text}`, { tone: 'warn' });
  return {
    ok: true,
    teenDrama: true,
    msg: text,
    resultCard: partnerCard(state, npc, 'Cemburu Remaja!', text, { ribbonTone: 'amber', ico: 'chat' })
  };
}

/**
 * Hitung peluang pasangan mengetahui flirting atau perselingkuhan.
 * Satu kota (non-LDR) jauh lebih mudah ketahuan dibanding LDR beda kota/negara.
 */
export function computePartnerDetectChance(state, partner, { kind = 'flirt', detectBonus = 0 } = {}) {
  if (!partner) return 0;
  const loc = getPartnerLocationStatus(state, partner);
  const isPosesif = String(partner.trait || '').toLowerCase() === 'posesif';
  const cheats = Math.max(0, Number(state.char?.cheatedCount || 0));
  let chance;
  if (loc.sameLoc) {
    chance = kind === 'cheat'
      ? 0.48 + Math.max(0, cheats - 1) * 0.12 + detectBonus
      : 0.50 + detectBonus;
    if (isPosesif) chance += 0.18;
  } else {
    chance = kind === 'cheat'
      ? 0.12 + Math.max(0, cheats - 1) * 0.06 + detectBonus * 0.4
      : 0.14 + detectBonus * 0.4;
    if (isPosesif) chance += 0.08;
  }
  return clamp(Math.round(chance * 100), 6, 94) / 100;
}

export function resolveFlirtConfrontation(state, choice, meta = {}) {
  ensurePartnerState(state);
  const partner = getPartner(state);
  if (!partner) return { ok: false, msg: 'Pasangan aktif tidak ditemukan.' };
  ensurePartnerNpcFields(state, partner);
  const rng = getRng(state);
  const year = currentYear(state);
  const targetName = meta.targetName || 'orang lain';
  const married = isMarriedPartner(partner);

  if (choice === 'apologize_cut') {
    partner.trust = clamp((partner.trust ?? 50) - 14);
    partner.closeness = clamp((partner.closeness ?? 50) - 10);
    partner.mood = 'sensitif';
    partner.sentiment = { id: 'masih_kesal', label: 'Cemburu', negative: true, yearsLeft: 1 };
    partner.memories = partner.memories || [];
    partner.memories.unshift(`Cemburu karena memergokimu menggoda ${targetName}`);
    applyStatDelta(state, { stres: 6, kebahagiaan: -4 });
    const body = `Kamu meminta maaf dan berjanji menjaga jarak dari ${targetName}. ${partner.name} masih cemburu dan butuh waktu untuk percaya lagi.`;
    addLog(state, `Aku meminta maaf kepada ${partner.name} setelah ketahuan menggoda ${targetName}.`, { tone: 'warn' });
    return { ok: true, outcome: 'apologized', msg: body, resultCard: partnerCard(state, partner, 'Cemburu Mereda', body, { ribbonTone: 'amber', ico: 'rel', barLabel: 'Kepercayaan', barValue: partner.trust }) };
  }

  if (choice === 'deny') {
    const isPosesif = String(partner.trait || '').toLowerCase() === 'posesif';
    if (!isPosesif && rng.chance(0.3)) {
      partner.trust = clamp((partner.trust ?? 50) - 6);
      applyStatDelta(state, { stres: 4 });
      const body = `Kamu berdalih bahwa obrolan dengan ${targetName} hanya bercanda biasa. ${partner.name} tampak ragu namun akhirnya diam.`;
      addLog(state, `Aku berhasil menepis kecurigaan ${partner.name} soal ${targetName}.`, { tone: 'warn' });
      return { ok: true, outcome: 'denied_ok', msg: body, resultCard: partnerCard(state, partner, 'Berhasil Ngeles', body, { ribbonTone: 'amber', ico: 'chat', barLabel: 'Kepercayaan', barValue: partner.trust }) };
    }
    partner.trust = clamp((partner.trust ?? 50) - 26);
    partner.closeness = clamp((partner.closeness ?? 50) - 20);
    partner.mood = 'sensitif';
    partner.sentiment = { id: 'terluka', label: 'Kecewa & Cemburu', negative: true, yearsLeft: 2 };
    applyStatDelta(state, { stres: 10, kebahagiaan: -8 });
    const body = `${partner.name} tidak percaya alasanmu soal ${targetName}! Pertengkaran hebat pun pecah.`;
    addLog(state, `Alibiku soal ${targetName} gagal! ${partner.name} sangat marah dan kepercayaannya anjlok.`, { tone: 'bad' });
    return { ok: true, outcome: 'denied_fail', msg: body, resultCard: partnerCard(state, partner, 'Alibi Gagal!', body, { ribbonTone: 'red', ico: 'bolt', barLabel: 'Kepercayaan', barValue: partner.trust }) };
  }

  if (choice === 'break_up') {
    const split = married ? splitDivorceAssets(state, partner.name) : 0;
    partner.group = 'exes';
    partner.exKind = married ? 'mantan_pasangan' : 'mantan_pacar';
    partner.role = married ? 'Mantan Pasangan' : 'Mantan Pacar';
    partner.inHousehold = false;
    partner.financeShared = false;
    const cs = married ? setupChildSupportOnDivorce(state, partner) : { active: false, count: 0 };
    applyStatDelta(state, { kebahagiaan: -8, stres: 8 });
    const csNote = cs.active ? ` Kewajiban nafkah untuk ${cs.count} anak aktif hingga dewasa.` : '';
    const body = married
      ? `Kamu memilih berpisah dari ${partner.name} setelah pertengkaran soal ${targetName} (pembagian harta: ${rp(split)}).${csNote}`
      : `Kamu memilih mengakhiri hubungan dengan ${partner.name} setelah ketahuan menggoda ${targetName}.`;
    addLog(state, body, { tone: 'bad' });
    return { ok: true, outcome: 'ended', split, msg: body, resultCard: partnerCard(state, partner, married ? 'Resmi Bercerai' : 'Hubungan Berakhir', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  return { ok: false, msg: 'Pilihan tidak dikenali.' };
}

export function triggerParentPregnancySuspicion(state, { year = currentYear(state), otherParentName = null } = {}) {
  const parents = getParents(state);
  if (!parents.length) return { suspected: false, parents: [] };
  const sameCity = Boolean(state.char.livingWithParents || parents.some((p) => p.cityId === state.char.cityId));
  state.char.outOfWedlockStage = Math.max(1, Number(state.char.outOfWedlockStage || 0));
  if (sameCity) {
    parents.forEach((p) => {
      p.mood = 'cemas';
      p.sentiment = { id: 'canggung', label: 'Mulai Curiga', negative: true, yearsLeft: 2 };
      p.memories = p.memories || [];
      p.memories.unshift(`Mulai curiga soal kehamilan di luar nikah${otherParentName ? ` (${otherParentName})` : ''}`);
    });
    return { suspected: true, sameCity: true, parents };
  }
  return { suspected: false, sameCity: false, parents };
}

export function resolveParentPregnancyConfrontation(state, choice, meta = {}) {
  const parents = getParents(state);
  const year = currentYear(state);
  const child = meta.childId ? state.npcs.find((n) => n && n.id === meta.childId) : null;
  const otherParent = meta.otherParentId ? state.npcs.find((n) => n && n.id === meta.otherParentId) : null;
  const tone = meta.parentTone || 'demand_marriage';
  state.char.outOfWedlockStage = 2;
  state.char.outOfWedlockExposed = true;

  if (choice === 'accept_marry') {
    const canMarry = Boolean(otherParent && otherParent.alive && (otherParent.age || 0) >= 18 && (state.char.age || 0) >= 18 && !getPartner(state));
    if (canMarry) {
      otherParent.group = 'partner';
      otherParent.role = otherParent.gender === 'P' ? 'Istri' : 'Suami';
      otherParent.inHousehold = true;
      otherParent.cityId = state.char.cityId;
      otherParent.marriedYear = year;
      if (child) {
        child.isOutOfWedlock = false;
        child.acknowledged = true;
        child.birthStatus = 'resmi';
        child.closeness = clamp((child.closeness ?? 62) + 22);
      }
      parents.forEach((p) => {
        p.closeness = clamp((p.closeness ?? 50) + 10);
        p.sentiment = { id: 'lega', label: 'Lega', negative: false, yearsLeft: 1 };
        p.memories = p.memories || [];
        p.memories.unshift(`Lega karena kamu bertanggung jawab menikahi ${otherParent.name}`);
      });
      applyStatDelta(state, { repKeluarga: 10, kebahagiaan: 6, stres: -6 });
      const body = `Kamu bertanggung jawab dan menikahi ${otherParent.name} demi keluarga. Orang tuamu merasa lega dan status ${child?.name || 'anakmu'} kini resmi.`;
      addLog(state, body, { tone: 'good' });
      return { ok: true, outcome: 'married', msg: body, resultCard: { title: 'Resmi Menikah!', ribbonTone: 'mint', ico: 'rel', body } };
    }
    choice = 'apologize_single';
  }

  if (choice === 'apologize_single') {
    if (child) {
      child.acknowledged = true;
      child.closeness = clamp((child.closeness ?? 62) + 10);
    }
    const accepted = tone === 'accept';
    parents.forEach((p) => {
      p.closeness = clamp((p.closeness ?? 50) + (accepted ? 4 : -10));
      p.sentiment = accepted
        ? { id: 'mendukung', label: 'Mendukung', negative: false, yearsLeft: 2 }
        : { id: 'masih_kesal', label: 'Kecewa', negative: true, yearsLeft: 2 };
      p.memories = p.memories || [];
      p.memories.unshift(`${accepted ? 'Menerima' : 'Kecewa namun menerima tanggung jawabmu atas'} kelahiran ${child?.name || 'anak di luar nikah'}`);
    });
    applyStatDelta(state, { repKeluarga: accepted ? 2 : -8, stres: accepted ? -2 : 8 });
    const body = accepted
      ? `Meski sempat terkejut, orang tuamu memilih merangkulmu dan membantu membesarkan ${child?.name || 'cucu mereka'}.`
      : `Orang tuamu tampak kecewa karena kamu belum menikah, namun menghargai niatmu untuk bertanggung jawab membesarkan ${child?.name || 'anakmu'}.`;
    addLog(state, body, { tone: accepted ? 'good' : 'warn' });
    return { ok: true, outcome: accepted ? 'accepted' : 'apologized_single', msg: body, resultCard: { title: accepted ? 'Keluarga Menerima' : 'Orang Tua Kecewa', ribbonTone: accepted ? 'mint' : 'amber', ico: 'people', body } };
  }

  // defiant
  parents.forEach((p) => {
    p.closeness = clamp((p.closeness ?? 50) - 22);
    p.trust = clamp((p.trust ?? 50) - 20);
    p.sentiment = { id: 'terluka', label: 'Marah Besar', negative: true, yearsLeft: 3 };
    p.memories = p.memories || [];
    p.memories.unshift(`Bertengkar hebat soal kelahiran ${child?.name || 'anak di luar nikah'}`);
  });
  let kickedOut = false;
  if (state.char.livingWithParents && (state.char.age || 0) >= 18) {
    state.char.livingWithParents = false;
    kickedOut = true;
  }
  applyStatDelta(state, { repKeluarga: -16, kebahagiaan: -10, stres: 16 });
  const body = kickedOut
    ? `Kamu membantah keras orang tuamu hingga mereka murka dan memintamu keluar dari rumah untuk hidup mandiri.`
    : `Kamu membantah keras orang tuamu. Hubungan keluarga merenggang tajam akibat keputusanmu.`;
  addLog(state, body, { tone: 'bad' });
  return { ok: true, outcome: 'defiant', kickedOut, msg: body, resultCard: { title: kickedOut ? 'Diminta Keluar Rumah!' : 'Keluarga Murka!', ribbonTone: 'red', ico: 'bolt', body } };
}

// =====================================================================
// SPRINT 8: APP KENCAN "MATCH SWIPE" & MUDIK / KUNJUNGI KONTAK LDR
// =====================================================================

export const MATCH_SWIPE_BIOS = [
  'Pecinta kopi susu gula aren, tim bubur diaduk, dan siap diajak cari bakso jam 10 malam.',
  'Suka baca buku di kedai sunyi, anti ghosting, dan bisa diajak patungan KPR.',
  'Anak rumahan yang hobi lari CFD hari Minggu — asal habis itu makan soto bareng.',
  'Kalau chat balas cepat kecuali pas lagi rapat Zoom atau keasyikan main kucing.',
  'Suka jalan-jalan naik kereta, koleksi parfum lokal, dan selalu bawa payung lipat.',
  'Kerja keras bagai kuda, tapi weekend wajib istirahat sambil nonton film komedi.',
  'Jago masak nasi goreng dadakan. Syarat pacaran: jangan pelit kasih tahu lokasi makan enak.',
  'Bukan anak senja, tapi selalu suka langit sore habis hujan sambil dengerin lagu indie.',
  'Sedang mencari partner ngobrol serius sampai tua yang sama-sama suka martabak keju.',
  'Katanya mirip orang kalem, padahal kalau sudah akrab cerewetnya ngalahin penyiar radio.'
];

export const MATCH_SWIPE_BACKGROUNDS = [
  './assets/backgrounds/angkringan_malam.jpg',
  './assets/backgrounds/alun_alun.jpg',
  './assets/backgrounds/kantor.jpg',
  './assets/backgrounds/rumah_pagi.jpg',
  './assets/backgrounds/warnet.jpg'
];

const MATCH_SWIPE_JOBS = [
  'Desainer Produk', 'Analis Data', 'Dokter Umum', 'Barista & Pemilik Kedai',
  'Arsitek Muda', 'Guru Bahasa', 'Software Engineer', 'Akuntan Publik',
  'Jurnalis Media', 'Pengusaha UMKM', 'Apoteker', 'Kreator Konten'
];

export function generateMatchSwipeCandidate(state) {
  const rng = getRng(state);
  const year = currentYear(state);
  const pAge = Math.max(18, Number(state?.char?.age || 22));
  const pGender = state?.char?.orientation === 'Gay/Lesbian'
    ? (state?.char?.gender || 'L')
    : (state?.char?.gender === 'L' ? 'P' : 'L');
  const candAge = clamp(pAge + rng.int(-4, 5), 18, 58);
  const cityObj = getCity(state?.char?.cityId || 'jakarta');
  const candCityName = state?.char?.country && state.char.country !== 'Indonesia'
    ? (state.char.abroadCity || state.char.country)
    : (cityObj?.name || 'Jakarta');

  const npcProto = createNpc(rng, {
    gender: pGender,
    role: 'Pacar',
    group: 'partner',
    age: candAge,
    birthYear: year - candAge,
    cityId: state?.char?.cityId || 'jakarta',
    country: state?.char?.country || 'Indonesia',
    abroadCity: state?.char?.abroadCity || null,
    religion: state?.char?.religion || 'Islam',
    job: rng.pick(MATCH_SWIPE_JOBS),
    monthlySalary: eraCost(rng.int(5_500_000, 18_500_000), year),
    closeness: rng.int(54, 72)
  });

  const compat = clamp(
    Math.round(52 + ((state?.char?.stats?.penampilan || 55) - 50) * 0.35 + rng.int(-12, 24)),
    32,
    98
  );

  return {
    ...npcProto,
    cityName: candCityName,
    bio: rng.pick(MATCH_SWIPE_BIOS),
    bgUrl: rng.pick(MATCH_SWIPE_BACKGROUNDS),
    compatibility: compat
  };
}

export function swipeMatchCandidate(state, candidate, decision = 'like', opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter tidak aktif.' };
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menggunakan aplikasi kencan di dalam Lapas.' };
  if ((state.char.age || 0) < 18) return { ok: false, msg: 'Aplikasi JodohIn hanya untuk usia 18+ tahun.' };
  if (!candidate) return { ok: false, msg: 'Profil kandidat tidak valid.' };

  if (decision === 'pass') {
    return { ok: true, passed: true, matched: false, msg: `Melewati profil ${candidate.name}.` };
  }

  if (getPartner(state)) {
    return { ok: false, msg: 'Kamu sudah memiliki pasangan aktif! Tidak bisa match baru lewat JodohIn.' };
  }

  const rng = getRng(state);
  const looks = state.char.stats?.penampilan ?? 55;
  const fame = state.char.hidden?.ketenaran ?? 10;
  const matchChance = clamp(
    Math.round(38 + (looks - 50) * 0.45 + fame * 0.2 + ((candidate.compatibility || 65) - 50) * 0.45),
    20,
    92
  );
  const roll = typeof opts.forcedRoll === 'number' ? opts.forcedRoll : rng.int(1, 100);
  if (roll > matchChance) {
    applyStatDelta(state, { stres: 1 });
    return {
      ok: true,
      passed: false,
      matched: false,
      matchChance,
      msg: `${candidate.name} belum membalas Suka-mu kali ini. Geser kandidat berikutnya!`
    };
  }

  const year = currentYear(state);
  const newPartner = {
    ...candidate,
    group: 'partner',
    role: 'Pacar',
    alive: true,
    metYear: year,
    closeness: clamp(candidate.closeness || 62, 50, 82),
    memories: [`Match di aplikasi JodohIn (Umur ${state.char.age} th)`]
  };
  delete newPartner.bgUrl;
  state.npcs.push(newPartner);
  applyStatDelta(state, { kebahagiaan: 12, stres: -5 });
  addLog(state, `It's a Match! Aku dan ${newPartner.name} (${newPartner.job}, ${newPartner.cityName}) cocok di JodohIn dan resmi mulai berpacaran.`, { tone: 'good' });
  return {
    ok: true,
    passed: false,
    matched: true,
    matchChance,
    npc: newPartner,
    msg: `It's a Match dengan ${newPartner.name}!`,
    resultCard: {
      title: `It's a Match! ❤️`,
      body: `${newPartner.name} (${newPartner.age} th · ${newPartner.job}) juga menyukaimu! Kalian sepakat mulai berpacaran.`,
      ribbonTone: 'mint',
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function getDistantRelativesForMudik(state) {
  if (!state?.npcs) return [];
  const pCountry = state.char?.country || 'Indonesia';
  const pCity = state.char?.cityId || 'jakarta';
  const year = currentYear(state);
  const out = [];

  for (const n of state.npcs) {
    if (!n || !n.alive) continue;
    if (n.group !== 'parents' && n.group !== 'partner') continue;
    if (n.group === 'partner') {
      const loc = getPartnerLocationStatus(state, n);
      if (!loc.sameLoc) {
        out.push({
          npc: n,
          kind: 'partner',
          crossCountry: loc.crossCountry,
          destLabel: loc.npcLocLabel,
          cost: getReunionTicketCost(state, n)
        });
      }
    } else {
      const nCountry = n.country || 'Indonesia';
      const nCity = n.cityId || state.char?.birthCityId || pCity;
      const crossCountry = normStr(nCountry) !== normStr(pCountry);
      const diffCity = !crossCountry && normStr(nCity) !== normStr(pCity);
      const livingApartAbroad = pCountry !== 'Indonesia';
      if (crossCountry || diffCity || livingApartAbroad) {
        const destCity = getCity(nCity);
        const destLabel = nCountry !== 'Indonesia' ? (n.abroadCity || nCountry) : (destCity?.name || 'Kampung Halaman');
        const baseFare = crossCountry || livingApartAbroad ? 11_500_000 : 1_850_000;
        out.push({
          npc: n,
          kind: 'parent',
          crossCountry: crossCountry || livingApartAbroad,
          destLabel,
          cost: eraCost(baseFare, year)
        });
      }
    }
  }
  return out;
}

export function visitDistantContact(state, npcId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mudik/bepergian saat di dalam Lapas.' };
  const targets = getDistantRelativesForMudik(state);
  const entry = targets.find((t) => t.npc.id === npcId);
  if (!entry) return { ok: false, msg: 'Kontak tersebut sedang satu kota denganmu atau tidak ditemukan.' };

  if (entry.kind === 'partner') {
    return bookPartnerReunion(state, npcId);
  }

  const used = getQuotaCount(state.quotas?.act || {}, `mudik_${npcId}`);
  if (used >= 1) {
    return { ok: false, msg: `Kamu sudah mudik mengunjungi ${getNpcCallName(state, entry.npc)} tahun ini.` };
  }

  const cost = entry.cost;
  const paid = spendLiquidMoney(
    state,
    'Transportasi',
    `Tiket mudik mengunjungi ${entry.npc.name} (${entry.destLabel})`,
    cost,
    { mandatory: false }
  );
  if (!paid?.ok) {
    return { ok: false, msg: `Dana tunai/bank tidak cukup untuk tiket mudik (${rp(cost)}).` };
  }

  bumpQuota(state.quotas.act, `mudik_${npcId}`);
  const npc = entry.npc;
  const year = currentYear(state);
  npc.closeness = clamp((npc.closeness ?? 55) + 14, 0, 100);
  npc.trust = clamp((npc.trust ?? 55) + 8, 0, 100);
  markNpcContact(state, npc, year);
  npc.memories = npc.memories || [];
  npc.memories.unshift(`Kamu mudik jauh-jauh ke ${entry.destLabel} untuk melepas rindu (Umur ${state.char.age} th)`);
  applyStatDelta(state, { kebahagiaan: 12, stres: -9, repKeluarga: 10 });
  const callName = getNpcCallName(state, npc);
  addLog(state, `Aku mudik ke ${entry.destLabel} mengunjungi ${callName} (tiket ${rp(cost)}). Melepas rindu di rumah membuat hatiku hangat.`, { tone: 'good' });
  return {
    ok: true,
    cost,
    msg: `Mudik menemui ${callName} sukses!`,
    resultCard: {
      title: `Mudik ke ${entry.destLabel}`,
      body: `Kepulanganmu disambut pelukan hangat ${callName}. Hubungan keluarga makin erat (+14 Kedekatan, +12 Bahagia).`,
      ribbonTone: 'mint',
      barLabel: `Kedekatan ${callName}`,
      barValue: npc.closeness
    }
  };
}


// Engine Menu HP Modular & Ekosistem Era Modern (Kloter 3)
import { getEraInfo, eraCost, rp, getSeason } from '../data/eras.js?v=v45';
import { clamp, getRng, makeUniqueId } from './rng.js?v=v45';
import { addLog } from './journal.js?v=v45';
import { currentYear, isInPrison, applyStatDelta, getParents, getPartner, getNpcCallName, isFamilyKinshipNpc, applyPrisonConsequences, addLegalGrievance } from './rules.js?v=v45';
import {
  ensureFinanceState, addIncome, spendMoney, spendLiquidMoney, recordBankTx, isLivingWithParents,
  ensureMarketState, getMarketPortfolioSummary
} from './finance-engine.js?v=v45';
import { MARKET_NEWS_TEMPLATES } from '../data/finance-data.js?v=v45';
import {
  ensureCreditState, canApproveOfficialCredit, createInstallmentLoan, payLoanInstallment
} from './credit-pinjol-engine.js?v=v45';
import {
  payPropertyPbb, createSocialAccount, postSocialContent, monetizeSocial
} from './assets-shop-engine.js?v=v45';
import { hasSim, checkSkckEligibility, getSimMeta, switchPhoneDevice } from './license-engine.js?v=v45';
import { markNpcContact, getYearsSinceContact } from './systemic-logic.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { hasEduLevel, getAvailableJobsForState, evaluateJobAcademicEligibility } from './career-assets-engine.js?v=v45';
import {
  payBpjsArrears, syncSocialMediaState, isDoxxedActive, ensureWniAdultState
} from './wni-adult-engine.js?v=v45';
import {
  PHONE_APPS, FOOD_DELIVERY_MENU, RIDE_OPTIONS, ONLINE_SHOP_CATALOG, CHAT_TEMPLATES,
  PHONE_WALLPAPERS, CARRIER_POOL, SOCIAL_CAPTIONS, SOCIAL_COMMENT_POOLS, TWT_POST_STYLES,
  getOnlineShopCatalogForYear, LAPTOP_FREELANCE_PROJECTS, LAPTOP_DARKWEB_OPS
} from '../data/phone-apps-data.js?v=v45';
import {
  ELECTRONICS_PHONES, LEGACY_PHONE_ALIASES,
  resolvePhoneMeta, isPhonePossession, isModernSmartphoneMeta
} from '../data/assets-shop-data.js?v=v45';
import { CHAT_REPLY_TONES, NPC_SENTIMENTS } from '../data/social-sims-data.js?v=v45';
import { ADULT_JOBS, CERTIFICATIONS } from '../data/career-assets-data.js?v=v45';
import { getAbroadEconomyProfile, checkAbroadLanguageReq, getAbroadVisaLabel } from '../data/abroad-jobs-data.js?v=v45';
import { FUTURE_PLANS_CATALOG } from '../data/future-plans-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import { getRandomPartnerAffairHint, isSameLocationWithNpc } from './partner-engine.js?v=v45';

const PHONE_TIER_RANK = {
  flagship: 5,
  midrange: 4,
  smartphone: 4,
  entry: 3,
  qwerty: 2,
  jadul: 1,
  none: 0
};

const PHONE_QUOTAS = {
  ojolShift: 3,
  foodOrder: 6,
  rideOrder: 6,
  onlineShop: 6,
  mbankingTransfer: 4
};

function getQuotaBucket(state) {
  if (!state.quotas) state.quotas = {};
  if (!state.quotas.phone || typeof state.quotas.phone !== 'object') {
    state.quotas.phone = {};
  }
  return state.quotas.phone;
}

function isDomesticIndonesia(state) {
  return !state?.char?.country || state.char.country === 'Indonesia';
}

function requireInternet(state, access) {
  const p = ensurePhoneState(state);
  if (access?.isSmartphone && !p.internetActive) {
    return {
      ok: false,
      reason: 'no_internet',
      msg: 'Paket data internet belum aktif tahun ini. Isi kuota terlebih dahulu di Beranda HP.'
    };
  }
  return { ok: true };
}

const MAX_PHONE_TX_LOG = 80;
const MAX_SOCIAL_POSTS = 40;

export function isColdWalletActive(state) {
  return Boolean(state?.laptop?.coldWalletActive || state?.phone?.laptop?.coldWalletActive);
}

export function prunePhoneSaveBloat(state) {
  if (!state) return;
  const p = state.phone;
  if (p && typeof p === 'object') {
    if (Array.isArray(p.txLog) && p.txLog.length > MAX_PHONE_TX_LOG) {
      p.txLog = p.txLog.slice(0, MAX_PHONE_TX_LOG);
    }
    if (Array.isArray(p.bankTxLog) && p.bankTxLog.length > MAX_PHONE_TX_LOG) {
      p.bankTxLog = p.bankTxLog.slice(0, MAX_PHONE_TX_LOG);
    }
    if (Array.isArray(p.notifications) && p.notifications.length > 30) {
      p.notifications = p.notifications.slice(0, 30);
    }
    if (Array.isArray(p.socialFeed) && p.socialFeed.length > MAX_SOCIAL_POSTS) {
      p.socialFeed = p.socialFeed.slice(0, MAX_SOCIAL_POSTS);
    }
    if (p.social && typeof p.social === 'object') {
      for (const key of ['x', 'ig', 'tiktok', 'tt']) {
        if (Array.isArray(p.social[key]?.posts) && p.social[key].posts.length > MAX_SOCIAL_POSTS) {
          p.social[key].posts = p.social[key].posts.slice(0, MAX_SOCIAL_POSTS);
        }
      }
    }
  }
  const smList = [state.finance?.socialMedia, state.char?.socialMedia];
  for (const sm of smList) {
    if (!sm || typeof sm !== 'object') continue;
    if (Array.isArray(sm.feed) && sm.feed.length > MAX_SOCIAL_POSTS) {
      sm.feed = sm.feed.slice(0, MAX_SOCIAL_POSTS);
    }
    if (Array.isArray(sm.accounts)) {
      for (const acc of sm.accounts) {
        if (Array.isArray(acc?.posts) && acc.posts.length > MAX_SOCIAL_POSTS) {
          acc.posts = acc.posts.slice(0, MAX_SOCIAL_POSTS);
        }
      }
    }
  }
}

function logPhoneTx(state, { channel = 'mbanking', kind = 'tx', desc = '', amount = 0, dir = 'out' } = {}) {
  recordBankTx(state, { channel, kind, desc, amount, dir });
  const p = state?.phone;
  if (p && typeof p === 'object') {
    if (!Array.isArray(p.txLog)) p.txLog = [];
    p.txLog.unshift({
      year: currentYear(state),
      channel,
      kind,
      desc: String(desc || ''),
      amount: Math.max(0, Math.round(Number(amount) || 0)),
      dir: dir === 'in' ? 'in' : 'out'
    });
    if (p.txLog.length > MAX_PHONE_TX_LOG) p.txLog = p.txLog.slice(0, MAX_PHONE_TX_LOG);
  }
}

export function getFoodDeliveryBrand(state) {
  const country = state?.char?.country || 'Indonesia';
  if (!country || country === 'Indonesia') {
    return {
      name: 'Ngojek',
      foodLabel: 'PesanMakan',
      rideLabel: 'Ngojek',
      isAbroad: false,
      country: 'Indonesia',
      livingCostMult: 1
    };
  }
  const lower = String(country).toLowerCase();
  let brand = 'UberEats';
  if (/singap|malays|thailand|vietnam|filipin|philippin/.test(lower)) brand = 'Grab';
  else if (/inggris|uk|belanda|jerman|prancis|spanyol|italia|irland|eropa|europe/.test(lower)) brand = 'Deliveroo';
  const econ = getAbroadEconomyProfile(country);
  return {
    name: brand,
    foodLabel: `${brand} Food`,
    rideLabel: brand === 'Grab' ? 'GrabCar' : 'Ride-Hailing',
    isAbroad: true,
    country,
    livingCostMult: Math.max(1, Number(econ?.livingCostMult) || 1.8)
  };
}

export function pickAffordablePhonePayMethod(state, totalCost = 0, { preferred = null, includePaylater = false } = {}) {
  const year = currentYear(state);
  const p = ensurePhoneState(state);
  const fin = state?.finance || {};
  const need = Math.max(0, Math.round(Number(totalCost) || 0));
  const hasAdultBank = Boolean(
    (state?.char?.age || 0) >= 17
    && fin.bankAccount?.opened
    && fin.bankAccount?.type === 'reguler'
    && !fin.bankAccount?.dormant
  );
  const bankBal = hasAdultBank ? Math.max(0, Math.round(fin.bankAccount.balance || 0)) : 0;
  const ewBal = Math.max(0, Math.round(p?.eWalletBalance || 0));
  const cashBal = Math.max(0, Math.round(fin.cash || 0));

  const candidates = [];
  if (isModernSmartphoneMeta(p)) {
    candidates.push({ id: 'ewallet', bal: ewBal });
  }
  if (hasAdultBank) {
    candidates.push({ id: 'mbanking', bal: bankBal });
  }
  candidates.push({ id: 'cod', bal: cashBal });

  if (preferred) {
    const normPref = preferred === 'cash' ? 'cod' : preferred;
    if (includePaylater && normPref === 'paylater') return 'paylater';
    const match = candidates.find((c) => c.id === normPref);
    if (match && match.bal >= need) return match.id;
  }

  const firstAffordable = candidates.find((c) => c.bal >= need);
  if (firstAffordable) return firstAffordable.id;
  if (preferred) {
    const normPref = preferred === 'cash' ? 'cod' : preferred;
    if (candidates.some((c) => c.id === normPref)) return normPref;
  }
  const richest = candidates.slice().sort((a, b) => b.bal - a.bal)[0];
  return richest ? richest.id : 'cod';
}

export function syncPhoneOwnership(state) {
  const empty = {
    owned: false, activePhoneId: null, brand: null, tier: 'none', os: 'none',
    deviceName: null, cameraScore: 0, perfScore: 0
  };
  if (!state) return empty;
  const possessions = state.finance?.possessions || [];
  const phones = possessions
    .filter((pos) => isPhonePossession(pos))
    .map((pos) => ({ pos, meta: resolvePhoneMeta(pos) }))
    .filter((x) => Boolean(x.meta));

  if (!phones.length) {
    if (state.phone) Object.assign(state.phone, empty);
    return empty;
  }

  let picked = null;
  const activeId = state.phone?.activePhoneId || null;
  if (activeId) {
    picked = phones.find((x) => x.pos.id === activeId || x.pos.itemId === activeId) || null;
  }
  if (!picked) {
    picked = phones.slice().sort((a, b) => {
      const rankDiff = (PHONE_TIER_RANK[b.meta.phoneTier] || 0) - (PHONE_TIER_RANK[a.meta.phoneTier] || 0);
      if (rankDiff !== 0) return rankDiff;
      const camDiff = (b.meta.cameraScore || 0) - (a.meta.cameraScore || 0);
      if (camDiff !== 0) return camDiff;
      return (b.meta.perfScore || 0) - (a.meta.perfScore || 0);
    })[0];
  }

  const m = picked.meta;
  const info = {
    owned: true,
    activePhoneId: picked.pos.id,
    brand: m.brand,
    tier: m.phoneTier,
    os: m.phoneOs,
    deviceName: picked.pos.name || m.name,
    cameraScore: m.cameraScore,
    perfScore: m.perfScore
  };
  if (state.phone) {
    Object.assign(state.phone, info);
  }
  return info;
}

export function setActivePhone(state, possessionId) {
  if (!state || !possessionId) return { ok: false, msg: 'HP tidak ditemukan.' };
  const p = ensurePhoneState(state);
  const possessions = state.finance?.possessions || [];
  const target = possessions.find((x) => x && (x.id === possessionId || x.itemId === possessionId));
  if (!target || !isPhonePossession(target)) {
    return { ok: false, msg: 'Barang ini bukan perangkat HP.' };
  }
  const prevActiveId = p.activePhoneId;
  const switched = Boolean(prevActiveId && prevActiveId !== target.id);
  p.activePhoneId = target.id;
  const info = syncPhoneOwnership(state);

  let ikdRes = null;
  if (switched || (state.char?.licenses?.ikd && state.char.licenses.ikdDeviceId !== target.id)) {
    ikdRes = switchPhoneDevice(state, target.id);
  }
  const msg = ikdRes?.needsReverify
    ? `${info.deviceName} aktif. ${ikdRes.msg}`
    : `${info.deviceName} sekarang menjadi HP aktifmu.`;
  return { ok: true, phone: info, ikdNeedsReverify: Boolean(ikdRes?.needsReverify), msg };
}

export function getPhoneCarrierName(state) {
  const rawCountry = String(state?.char?.country || 'Indonesia').toLowerCase();
  let code = 'DEFAULT';
  if (!rawCountry || rawCountry.includes('indonesia')) code = 'ID';
  else if (rawCountry.includes('singap')) code = 'SG';
  else if (rawCountry.includes('malays')) code = 'MY';
  else if (rawCountry.includes('jepang') || rawCountry.includes('japan')) code = 'JP';
  else if (rawCountry.includes('inggris') || rawCountry.includes('uk') || rawCountry.includes('brit')) code = 'GB';
  else if (rawCountry.includes('amerika') || rawCountry.includes('usa') || rawCountry.includes('united states')) code = 'US';
  else if (rawCountry.includes('austra')) code = 'AU';
  else if (rawCountry.includes('jerman') || rawCountry.includes('german')) code = 'DE';
  const list = CARRIER_POOL[code] || CARRIER_POOL.DEFAULT;
  const seedKey = String(state?.meta?.seed ?? state?.char?.name ?? '0');
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) hash = ((hash * 31) + seedKey.charCodeAt(i)) >>> 0;
  return list[hash % list.length];
}

export function getOwnedPhonesList(state) {
  const possessions = state?.finance?.possessions || [];
  return possessions
    .filter((pos) => isPhonePossession(pos))
    .map((pos) => ({ pos, meta: resolvePhoneMeta(pos) }))
    .filter((x) => Boolean(x.meta))
    .map(({ pos, meta }) => ({
      id: pos.id,
      itemId: pos.itemId || meta.id,
      name: pos.name || meta.name,
      brand: pos.brand || meta.brand,
      tier: pos.phoneTier || meta.phoneTier,
      os: pos.phoneOs || meta.phoneOs,
      cameraScore: Number(pos.cameraScore ?? meta.cameraScore ?? 0),
      perfScore: Number(pos.perfScore ?? meta.perfScore ?? 0),
      condition: Math.round(Number(pos.condition ?? 100)),
      isActive: state?.phone?.activePhoneId === pos.id
    }));
}

export function ensurePhoneState(state) {
  if (!state) return null;
  ensureFinanceState(state);
  if (!state.phone || typeof state.phone !== 'object') {
    state.phone = {
      owned: false,
      activePhoneId: null,
      brand: null,
      tier: 'none',
      os: 'none',
      deviceName: null,
      cameraScore: 0,
      perfScore: 0,
      internetActive: false,
      eWalletBalance: 0,
      unreadMessages: 0,
      pendingOrders: [],
      messages: [],
      txLog: [],
      bankTxLog: [],
      scamClickedThisYear: false,
      foodOrdersThisYear: 0,
      ojolEarningsThisYear: 0,
      promoSeason: null,
      wallpaper: 'sky',
      skipLockscreen: false,
      carrier: null,
      notifications: []
    };
  }
  const p = state.phone;
  if (typeof p.eWalletBalance !== 'number' || Number.isNaN(p.eWalletBalance)) p.eWalletBalance = 0;
  p.eWalletBalance = Math.max(0, Math.round(p.eWalletBalance));
  if (!Array.isArray(p.pendingOrders)) p.pendingOrders = [];
  if (!Array.isArray(p.messages)) p.messages = [];
  if (!Array.isArray(p.txLog)) p.txLog = [];
  if (!Array.isArray(p.bankTxLog)) p.bankTxLog = [];
  if (!Array.isArray(p.notifications)) p.notifications = [];
  if (p.bankTxLog.length === 0 && Array.isArray(state.finance?.bankTxLog) && state.finance.bankTxLog.length > 0) {
    p.bankTxLog = state.finance.bankTxLog.slice(0, 40).map((x) => ({ ...x }));
  }
  if (typeof p.scamClickedThisYear !== 'boolean') p.scamClickedThisYear = false;
  if (typeof p.internetActive !== 'boolean') p.internetActive = false;
  if (typeof p.foodOrdersThisYear !== 'number') p.foodOrdersThisYear = 0;
  if (typeof p.ojolEarningsThisYear !== 'number') p.ojolEarningsThisYear = 0;
  if (!p.wallpaper || !PHONE_WALLPAPERS.some((w) => w.id === p.wallpaper)) p.wallpaper = 'sky';
  if (typeof p.skipLockscreen !== 'boolean') p.skipLockscreen = false;
  p.carrier = getPhoneCarrierName(state);
  if (state.laptop && typeof state.laptop === 'object') {
    p.laptop = state.laptop;
  }

  prunePhoneSaveBloat(state);
  recoverGhostPhoneFromLedger(state);
  syncPhoneOwnership(state);
  p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;
  return p;
}

function recoverGhostPhoneFromLedger(state) {
  if (!state || !state.phone || state.phone._recoveredGhostPhone) return;
  if ((state.finance?.possessions || []).some((pos) => isPhonePossession(pos))) return;
  const ledger = state.finance?.ledger;
  if (!ledger || typeof ledger !== 'object') return;

  const years = Object.keys(ledger).sort((a, b) => Number(a) - Number(b));
  const flat = [];
  for (const yr of years) {
    const entries = ledger[yr]?.entries;
    if (!Array.isArray(entries)) continue;
    for (const e of entries) {
      if (e && typeof e === 'object') flat.push(e);
    }
  }
  if (!flat.length) return;

  const catalog = [...ELECTRONICS_PHONES, ...Object.values(LEGACY_PHONE_ALIASES)]
    .sort((a, b) => b.name.length - a.name.length);

  const journalEntries = (state.journal || [])
    .flatMap((g) => (Array.isArray(g?.entries) ? g.entries : []))
    .map((e) => String(typeof e === 'string' ? e : (e?.text || '')).toLowerCase());

  let found = null;
  for (let i = flat.length - 1; i >= 0; i--) {
    const e = flat[i];
    if (e.type !== 'out') continue;
    const desc = String(e.desc || '');
    const descLow = desc.toLowerCase();
    let matched = null;
    if (/(tetap beli tanpa izin)/i.test(desc)) {
      matched = catalog.find((item) => descLow.includes(item.name.toLowerCase())) || null;
    } else if (/beli smartphone \/ gadget/i.test(desc)) {
      matched = LEGACY_PHONE_ALIASES.gd_hp_mid;
    } else if (/^(beli tunai |beli |dp paylater ojk |belanjaaja:\s*)/i.test(desc)) {
      matched = catalog.find((item) => descLow.includes(item.name.toLowerCase())) || null;
    }
    if (!matched) continue;
    const mLow = matched.name.toLowerCase();
    const soldOrPawnedLater = flat.slice(i + 1).some((later) => {
      if (later.type !== 'in') return false;
      const lDesc = String(later.desc || '').toLowerCase();
      return lDesc.includes(`jual ${mLow}`) || (lDesc.includes('gadai') && lDesc.includes(mLow));
    });
    const giftedLater = journalEntries.some((txt) => txt.includes(`menghadiahkan ${mLow}`));
    if (!soldOrPawnedLater && !giftedLater) {
      found = { matched, amount: Number(e.amount) || matched.price };
      break;
    }
  }

  if (!found) return;
  const { matched, amount } = found;
  if (!Array.isArray(state.finance.possessions)) state.finance.possessions = [];
  state.finance.possessions.push({
    id: makeUniqueId('pos_rec_hp'),
    itemId: matched.id,
    name: matched.name,
    brand: matched.brand,
    subCategory: 'smartphone',
    phoneTier: matched.phoneTier,
    phoneOs: matched.phoneOs,
    cameraScore: matched.cameraScore,
    perfScore: matched.perfScore,
    category: 'gadget',
    ico: 'chat',
    value: amount,
    condition: 100,
    prestige: matched.prestige || 3,
    isFake: false,
    inMuseum: false,
    desc: matched.desc || ''
  });
  state.phone._recoveredGhostPhone = true;
}

export function setPhoneWallpaper(state, wallpaperId) {
  const p = ensurePhoneState(state);
  const found = PHONE_WALLPAPERS.find((w) => w.id === wallpaperId);
  if (!found) return { ok: false, msg: 'Wallpaper tidak ditemukan.' };
  p.wallpaper = found.id;
  return { ok: true, wallpaper: found.id, msg: `Wallpaper diubah ke ${found.name}.` };
}

export function setPhoneSkipLockscreen(state, enabled) {
  const p = ensurePhoneState(state);
  p.skipLockscreen = Boolean(enabled);
  return {
    ok: true,
    skipLockscreen: p.skipLockscreen,
    msg: p.skipLockscreen
      ? 'Layar kunci dilewati. Menu HP langsung terbuka ke Beranda.'
      : 'Layar kunci diaktifkan saat membuka Menu HP.'
  };
}

export function pushPhoneNotification(state, { appId = 'notes', modalType = 'phone_home', title = '', text = '', tone = 'info' } = {}) {
  const p = ensurePhoneState(state);
  if (!p || !title) return null;
  const item = {
    id: makeUniqueId('notif'),
    appId,
    modalType,
    title: String(title),
    text: String(text || ''),
    tone,
    age: state.char?.age || 0,
    read: false
  };
  p.notifications.unshift(item);
  if (p.notifications.length > 12) p.notifications = p.notifications.slice(0, 12);
  return item;
}

export function markPhoneNotificationsRead(state, appId = null) {
  const p = ensurePhoneState(state);
  if (!p) return;
  p.notifications.forEach((n) => {
    if (!appId || n.appId === appId) n.read = true;
  });
}

export function getPhoneLockscreenNotifications(state) {
  const p = ensurePhoneState(state);
  if (!p) return [];
  const items = [];

  const unreadChat = p.messages.filter((m) => !m.read && !m.resolved);
  if (unreadChat.length > 0) {
    const latest = unreadChat[0];
    items.push({
      id: `lock_chat_${latest.id}`,
      appLabel: 'ChatAja',
      modalType: 'phone_chataja',
      title: unreadChat.length > 1 ? `${latest.sender} (+${unreadChat.length - 1} lainnya)` : latest.sender,
      text: latest.kind === 'scam_apk' ? `File mencurigakan: ${latest.title}` : latest.text,
      tone: latest.kind === 'scam_apk' ? 'bad' : 'info'
    });
  }

  const socialNotif = p.notifications.find((n) => !n.read) || p.notifications[0];
  if (socialNotif) {
    const labelMap = { twt: 'Twt (X)', ig: 'Instagram', tiktok: 'TikTok', mbanking: 'M-Banking', pinjol: 'Pinjol', notes: 'Catatan' };
    items.push({
      id: socialNotif.id,
      appLabel: labelMap[socialNotif.appId] || 'Notifikasi',
      modalType: socialNotif.modalType || 'phone_home',
      title: socialNotif.title,
      text: socialNotif.text,
      tone: socialNotif.tone || 'info'
    });
  }

  const bills = getPhonePendingBills(state);
  if (bills.length > 0) {
    const firstBill = bills[0];
    items.push({
      id: `lock_bill_${firstBill.kind}_${firstBill.refId}`,
      appLabel: firstBill.isIllegal ? 'Pinjol' : 'M-Banking',
      modalType: firstBill.isIllegal ? 'phone_pinjol' : 'phone_mbanking',
      title: bills.length > 1 ? `${bills.length} Tagihan Aktif` : firstBill.label,
      text: `${firstBill.label} · ${rp(firstBill.amount)}`,
      tone: firstBill.isIllegal ? 'bad' : 'warn'
    });
  }

  return items.slice(0, 3);
}

export function getPhoneNotesSummary(state) {
  const c = state?.char || {};
  const age = c.age || 0;
  const year = currentYear(state);
  const season = getSeason(year, c.ageMonths || 0, c.religion || 'Islam');
  const journalGroups = Array.isArray(state?.journal) ? state.journal : [];
  const ageGroup = journalGroups.find((g) => g.age === age) || journalGroups[journalGroups.length - 1];
  const entries = (ageGroup?.entries || [])
    .slice(-5)
    .reverse()
    .map((e) => ({
      text: typeof e === 'string' ? e : (e.text || e.summary || ''),
      tone: typeof e === 'object' ? (e.tone || 'info') : 'info'
    }))
    .filter((e) => Boolean(e.text));

  const bills = getPhonePendingBills(state);
  const agenda = [];
  const edu = state?.edu || {};
  const isActivelyStudying = ['aktif_sekolah', 'aktif_kuliah'].includes(edu.statusAktif) || Boolean(edu.active && edu.level);
  if (isActivelyStudying) {
    const instLabel = edu.institusi?.name || edu.schoolName || edu.jenjangAktif || edu.level || 'Sekolah';
    const majorLabel = edu.peminatanAtauJurusan || edu.major || edu.jurusan || '';
    const stageExtra = edu.statusAktif === 'aktif_kuliah'
      ? (edu.kelasAtauSemester ? `Sem ${edu.kelasAtauSemester}` : '')
      : (edu.kelasAtauSemester ? `Kelas ${edu.kelasAtauSemester}` : '');
    const parts = [instLabel, majorLabel, stageExtra].filter(Boolean);
    agenda.push({ label: 'Pendidikan', detail: parts.join(' · ') });
  }
  if (state?.career?.jobId && state.career.title) {
    agenda.push({ label: 'Pekerjaan', detail: `${state.career.title}${state.career.company ? ` di ${state.career.company}` : ''}` });
  }
  const pinnedIds = Array.isArray(state?.plans?.pinnedIds) ? state.plans.pinnedIds : [];
  if (pinnedIds.length > 0) {
    const planNames = pinnedIds
      .map((pid) => FUTURE_PLANS_CATALOG.find((pl) => pl.id === pid)?.title || pid)
      .filter(Boolean);
    if (planNames.length > 0) {
      agenda.push({ label: 'Rencana Aktif', detail: planNames.join(' · ') });
    }
  } else if (state?.plan?.activeGoal) {
    agenda.push({ label: 'Rencana Aktif', detail: String(state.plan.activeGoal) });
  }
  if (c.country && c.country !== 'Indonesia') {
    const visaLbl = getAbroadVisaLabel(c.visaStatus, c.visaYearsLeft, c.visa);
    agenda.push({ label: 'Domisili & Visa', detail: `${c.abroadCity ? `${c.abroadCity}, ` : ''}${c.country}${visaLbl ? ` · ${visaLbl}` : ''}` });
  }
  if (isDoxxedActive(state)) {
    agenda.push({ label: 'Peringatan Privasi', detail: 'Status doxxing masih aktif. Hindari opini provokatif.' });
  }
  if (c.bpjsStatus === 'menunggak') {
    agenda.push({ label: 'BPJS Kesehatan', detail: `Status menunggak (${rp(c.bpjsArrears || 0)}).` });
  }

  const mktInfo = getMarketNewsForPhone(state);
  return { age, season, entries, bills, agenda, marketNews: mktInfo.news, cryptoSentiment: mktInfo.cryptoSentiment };
}

export function getMarketNewsForPhone(state) {
  const m = ensureMarketState(state);
  const year = currentYear(state);
  if (!Array.isArray(m.marketNews) || m.marketNews.length === 0) {
    const rng = getRng(state);
    const stockPool = MARKET_NEWS_TEMPLATES.filter((t) => t.targetType === 'stock_sector');
    const cryptoPool = MARKET_NEWS_TEMPLATES.filter((t) => t.targetType !== 'stock_sector');
    const picked = [];
    if (stockPool.length) picked.push(rng.pick(stockPool));
    if (cryptoPool.length) picked.push(rng.pick(cryptoPool));
    const seeded = picked.map((tpl) => ({
      id: makeUniqueId('mktnews'),
      year,
      targetType: tpl.targetType,
      targetKey: tpl.targetKey,
      direction: tpl.direction,
      accurate: rng.chance(0.70),
      source: tpl.source,
      headline: tpl.headline
    }));
    m.pendingSignals = seeded;
    m.marketNews = seeded.map(({ accurate, ...pub }) => pub);
  }
  const sum = getMarketPortfolioSummary(state);
  return {
    news: m.marketNews,
    cryptoSentiment: m.cryptoSentiment || 'normal',
    stocksValue: sum.stocksValue,
    cryptoValue: sum.cryptoValue,
    topMover: sum.topMover,
    worstDrop: sum.worstDrop
  };
}

export function isBigSaleActive(state) {
  const year = currentYear(state);
  const p = ensurePhoneState(state);
  if (p.promoSeason) return p.promoSeason;
  const mod = Math.abs((year * 7) + (state.char?.age || 0)) % 4;
  if (mod === 0) return { label: 'Promo 11.11', discount: 0.25 };
  if (mod === 2) return { label: 'Promo 12.12', discount: 0.30 };
  return null;
}

export function getPhoneAccessStatus(state) {
  const year = currentYear(state);
  const era = getEraInfo(year);
  const p = ensurePhoneState(state);
  if (isInPrison(state)) {
    return { allowed: false, reason: 'prison', msg: 'HP disita selama menjalani masa tahanan di Lapas.' };
  }
  if (!p.owned) {
    return { allowed: false, reason: 'no_phone', msg: 'Kamu belum memiliki HP. Beli di Sentra Elektronik terlebih dahulu.' };
  }
  return {
    allowed: true,
    tier: p.tier,
    os: p.os,
    brand: p.brand,
    cameraScore: p.cameraScore || 0,
    perfScore: p.perfScore || 0,
    isSmartphone: isModernSmartphoneMeta(p),
    era
  };
}

export function getAvailablePhoneApps(state) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return [];
  const year = currentYear(state);
  const age = state.char?.age || 0;
  const era = access.era;
  const isSmart = access.isSmartphone;

  return PHONE_APPS.map((app) => {
    const needsSmart = app.requiresSmartphone && !isSmart;
    const ageLocked = age < app.minAge;
    const unlocked = !needsSmart && !ageLocked;
    let lockReason = '';
    if (needsSmart) lockReason = 'Butuh Smartphone';
    else if (ageLocked) lockReason = `Minimal usia ${app.minAge} th`;

    return {
      ...app,
      displayName: app.id === 'chataja' && !isSmart ? app.smsName : app.name,
      unlocked,
      lockReason
    };
  });
}

export function getPhonePendingBills(state) {
  ensureWniAdultState(state);
  const fin = ensureCreditState(state);
  const bills = [];
  if ((state.char?.bpjsArrears || 0) > 0) {
    bills.push({ kind: 'bpjs', refId: 'bpjs', label: 'Tunggakan BPJS Kesehatan', amount: Math.round(state.char.bpjsArrears) });
  }
  for (const prop of fin.properties || []) {
    if ((prop.pbbArrears || 0) > 0) {
      bills.push({ kind: 'pbb', refId: prop.id, label: `Tunggakan PBB ${prop.name}`, amount: Math.round(prop.pbbArrears) });
    }
  }
  for (const loan of fin.loans || []) {
    const remaining = Math.round(loan.amount || 0);
    const due = remaining > 0 ? Math.round(Math.min(remaining, loan.annualInstallment || remaining)) : 0;
    if (due > 0) {
      bills.push({
        kind: 'loan',
        refId: loan.id,
        label: `Cicilan ${loan.label || loan.kind}`,
        amount: due,
        isIllegal: loan.kind === 'pinjol_ilegal'
      });
    }
  }
  return bills;
}

export function getPhoneBadgeCount(state) {
  if (!state || isInPrison(state)) return 0;
  const p = ensurePhoneState(state);
  if (!p.owned) return 0;
  const year = currentYear(state);
  if (!getEraInfo(year).featurePhone) return 0;
  const unread = p.messages.filter((m) => !m.read && !m.resolved).length;
  p.unreadMessages = unread;
  const billCount = getPhonePendingBills(state).filter((b) => b.kind !== 'loan' || b.isIllegal).length;
  return unread + billCount;
}

export function buyInternetQuota(state) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  const year = currentYear(state);
  const cost = eraCost(access.isSmartphone ? 360000 : 120000, year);
  const p = ensurePhoneState(state);
  const method = p.eWalletBalance >= cost ? 'ewallet' : 'cod';
  const pay = payPhoneOrder(state, {
    itemPrice: access.isSmartphone ? 360000 : 120000,
    shippingFee: 0,
    serviceFee: 0,
    method,
    category: 'Gaya Hidup',
    desc: access.isSmartphone ? 'Paket data internet HP setahun' : 'Pulsa SMS & telepon setahun'
  });
  if (!pay.ok) return pay;
  p.internetActive = true;
  addLog(state, `Aku mengisi ${access.isSmartphone ? 'kuota internet HP' : 'pulsa ponsel'} untuk setahun (${rp(pay.totalCost)}).`, { tone: 'good' });
  return { ok: true, totalCost: pay.totalCost, msg: 'Pulsa & paket data aktif untuk tahun ini!' };
}

export function activateLaptopInternet(state) {
  if (isInPrison(state)) {
    return { ok: false, msg: 'Akses internet diblokir selama berada di dalam Lapas.' };
  }
  const own = getOwnedLaptopInfo(state);
  const access = getPhoneAccessStatus(state);
  if (!own.owned && !access.allowed) {
    return { ok: false, msg: 'Kamu belum memiliki Laptop atau HP untuk mengaktifkan paket internet.' };
  }
  const p = ensurePhoneState(state);
  if (p.internetActive) {
    return { ok: true, alreadyActive: true, totalCost: 0, msg: 'Koneksi internet sudah aktif tahun ini.' };
  }
  const year = currentYear(state);
  const cost = eraCost(360000, year);
  if (p.eWalletBalance >= cost) {
    p.eWalletBalance = Math.max(0, Math.round(p.eWalletBalance - cost));
    logPhoneTx(state, { channel: 'ewallet', kind: 'payment', desc: 'Paket internet Laptop & HP setahun', amount: cost, dir: 'out' });
  } else {
    const sp = spendLiquidMoney(state, 'Gaya Hidup', 'Paket internet Laptop & HP setahun', cost, { mandatory: false });
    if (!sp?.ok) {
      return { ok: false, msg: `Dana tunai/bank tidak cukup untuk paket internet (${rp(cost)}).` };
    }
    logPhoneTx(state, { channel: 'mbanking', kind: 'payment', desc: 'Paket internet Laptop & HP setahun', amount: cost, dir: 'out' });
  }
  p.internetActive = true;
  addLog(state, `Aku mengaktifkan paket internet untuk Laptop & HP setahun (${rp(cost)}).`, { tone: 'good' });
  return { ok: true, totalCost: cost, msg: `Paket internet aktif (${rp(cost)})! Kini Laptop siap online.` };
}

/**
 * Validasi pembayaran ketat (anti-minus) untuk semua transaksi HP.
 * itemPrice, shippingFee, serviceFee dalam basis rupiah 2026 lalu disesuaikan eraCost.
 */
export function payPhoneOrder(state, {
  itemPrice = 0,
  shippingFee = 0,
  serviceFee = 0,
  method = 'cod',
  category = 'Gaya Hidup',
  desc = 'Transaksi HP',
  allowPaylater = false,
  paylaterLabel = null,
  alreadyScaled = false
} = {}) {
  if (isInPrison(state)) {
    return { ok: false, msg: 'Transaksi HP diblokir selama berada di dalam Lapas.' };
  }
  const year = currentYear(state);
  const p = ensurePhoneState(state);
  const fin = ensureCreditState(state);
  const rawTotal = Math.max(0, Math.round(itemPrice) + Math.round(shippingFee) + Math.round(serviceFee));
  const totalCost = alreadyScaled ? rawTotal : eraCost(rawTotal, year);
  const era = getEraInfo(year);

  if (totalCost <= 0) {
    return { ok: false, msg: 'Nominal transaksi tidak valid.' };
  }

  if (method === 'ewallet') {
    if (!era.ewallet) return { ok: false, msg: 'E-Wallet hanya tersedia di smartphone.' };
    if (p.eWalletBalance < totalCost) {
      return { ok: false, msg: `Saldo E-Wallet tidak cukup (butuh ${rp(totalCost)}, tersedia ${rp(p.eWalletBalance)}).` };
    }
    p.eWalletBalance = Math.round(p.eWalletBalance - totalCost);
    logPhoneTx(state, { channel: 'ewallet', kind: 'payment', desc, amount: totalCost, dir: 'out' });
    return { ok: true, method: 'ewallet', totalCost };
  }

  if (method === 'mbanking' || method === 'bank') {
    if (!fin.bankAccount?.opened || fin.bankAccount.type !== 'reguler') {
      return { ok: false, msg: 'M-Banking / Debit membutuhkan rekening bank reguler dewasa (e-KTP 17+).' };
    }
    if (fin.bankAccount.dormant) {
      return { ok: false, msg: 'Rekening bank sedang pasif (dormant). Aktifkan kembali lewat setor/tarik di Bank.' };
    }
    if ((fin.bankAccount.balance || 0) < totalCost) {
      return { ok: false, msg: `Saldo rekening tidak cukup (butuh ${rp(totalCost)}, tersedia ${rp(fin.bankAccount.balance || 0)}).` };
    }
    fin.bankAccount.balance = Math.round(fin.bankAccount.balance - totalCost);
    fin.bankAccount.dormantYears = 0;
    const ch = 'mbanking';
    logPhoneTx(state, { channel: ch, kind: 'payment', desc, amount: totalCost, dir: 'out' });
    return { ok: true, method, channel: ch, totalCost };
  }

  if (method === 'cod' || method === 'cash') {
    if (fin.cash < totalCost) {
      return { ok: false, msg: `Uang tunai (COD) tidak cukup (butuh ${rp(totalCost)}, tersedia ${rp(fin.cash)}).` };
    }
    const sp = spendMoney(state, category, desc, totalCost, { mandatory: false });
    if (!sp.ok) return sp;
    return { ok: true, method: 'cod', totalCost };
  }

  if (method === 'paylater') {
    if (!allowPaylater) {
      return { ok: false, msg: 'Metode PayLater tidak tersedia untuk item ini.' };
    }
    const gate = canApproveOfficialCredit(state, 3, { kind: 'paylater' });
    if (!gate.ok) return gate;
    const loan = createInstallmentLoan(state, {
      kind: 'paylater',
      label: paylaterLabel || `PayLater: ${desc}`,
      principal: totalCost,
      rate: 0.24,
      tenorYears: 1
    });
    return { ok: true, method: 'paylater', totalCost, loan };
  }

  return { ok: false, msg: 'Metode pembayaran tidak dikenali.' };
}

export function orderFoodDelivery(state, menuId, method = 'auto') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone || !access.era.foodDelivery) {
    return { ok: false, msg: 'PesanMakan hanya tersedia di smartphone.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  const q = getQuotaBucket(state);
  if ((q.foodOrder || 0) >= PHONE_QUOTAS.foodOrder) {
    return { ok: false, msg: `Kuota PesanMakan tahun ini sudah habis (maks ${PHONE_QUOTAS.foodOrder}x/tahun).` };
  }
  const item = FOOD_DELIVERY_MENU.find((m) => m.id === menuId);
  if (!item) return { ok: false, msg: 'Menu makanan tidak ditemukan.' };

  const brand = getFoodDeliveryBrand(state);
  const mult = brand.isAbroad ? brand.livingCostMult : 1;
  const scaledItem = Math.round(item.basePrice * mult);
  const scaledShip = Math.round(item.shippingFee * mult);
  const scaledSvc = Math.round(item.serviceFee * mult);
  const previewTotal = eraCost(scaledItem + scaledShip + scaledSvc, currentYear(state));
  const resolvedMethod = (!method || method === 'auto')
    ? pickAffordablePhonePayMethod(state, previewTotal)
    : method;

  const pay = payPhoneOrder(state, {
    itemPrice: scaledItem,
    shippingFee: scaledShip,
    serviceFee: scaledSvc,
    method: resolvedMethod,
    category: 'Gaya Hidup',
    desc: `${brand.foodLabel}: ${item.name}${brand.isAbroad ? ` (${brand.country})` : ''}`
  });
  if (!pay.ok) return pay;

  q.foodOrder = (q.foodOrder || 0) + 1;
  const p = ensurePhoneState(state);
  p.foodOrdersThisYear = (p.foodOrdersThisYear || 0) + 1;
  applyStatDelta(state, {
    kesehatan: item.health,
    kebahagiaan: item.happy,
    stres: item.stress
  }, { funCategory: 'food_delivery' });

  if (p.foodOrdersThisYear >= 3) {
    addHabitSignal(state, 'boros', 2, { source: 'phone_food_delivery' });
  }
  const methodLabel = resolvedMethod === 'ewallet' ? 'E-Wallet' : resolvedMethod === 'mbanking' ? 'M-Banking' : resolvedMethod === 'bank' ? 'ATM/Debit' : 'Tunai';
  addLog(state, `Aku memesan ${item.name} lewat ${brand.name}${brand.isAbroad ? ` (${brand.country})` : ''} (${rp(pay.totalCost)}, ${methodLabel}).`, { tone: 'info' });
  return {
    ok: true,
    brand: brand.name,
    abroad: brand.isAbroad,
    method: resolvedMethod,
    totalCost: pay.totalCost,
    msg: `${item.name} dari ${brand.name} tiba! (${rp(pay.totalCost)} · ${methodLabel}) Bahagia ${item.happy >= 0 ? `+${item.happy}` : item.happy}, Stres ${item.stress}.`
  };
}

export function orderRide(state, rideId, method = 'ewallet') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone || !access.era.ojol) {
    return { ok: false, msg: 'Layanan Ngojek hanya tersedia di smartphone.' };
  }
  if (!isDomesticIndonesia(state)) {
    return { ok: false, msg: 'Layanan Ngojek hanya tersedia di wilayah Indonesia.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  const q = getQuotaBucket(state);
  if ((q.rideOrder || 0) >= PHONE_QUOTAS.rideOrder) {
    return { ok: false, msg: `Kuota perjalanan Ngojek tahun ini sudah habis (maks ${PHONE_QUOTAS.rideOrder}x/tahun).` };
  }
  const opt = RIDE_OPTIONS.find((r) => r.id === rideId);
  if (!opt) return { ok: false, msg: 'Pilihan kendaraan tidak ditemukan.' };

  const pay = payPhoneOrder(state, {
    itemPrice: opt.basePrice,
    shippingFee: 0,
    serviceFee: opt.serviceFee,
    method,
    category: 'Transportasi',
    desc: opt.name
  });
  if (!pay.ok) return pay;

  q.rideOrder = (q.rideOrder || 0) + 1;
  applyStatDelta(state, { stres: opt.stress, kebahagiaan: opt.happy });
  return { ok: true, totalCost: pay.totalCost, msg: `Perjalanan dengan ${opt.name} selesai (${rp(pay.totalCost)}).` };
}

export function checkOjolDriverEligibility(state) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.era.ojol || !access.isSmartphone) {
    return { ok: false, msg: 'Mode Mitra Driver Ngojek hanya tersedia di smartphone.' };
  }
  if (!isDomesticIndonesia(state)) {
    return { ok: false, msg: 'Mode Mitra Driver Ngojek hanya beroperasi di Indonesia.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  if ((state.char?.age || 0) < 17) return { ok: false, msg: 'Minimal usia 17 tahun untuk menjadi mitra driver.' };
  if (!state.char?.licenses?.ktp) return { ok: false, msg: 'Wajib memiliki e-KTP aktif untuk mendaftar mitra driver.' };
  if (!hasSim(state, 'C')) return { ok: false, msg: 'Wajib memiliki SIM C aktif untuk narik ojek online.' };
  const hasMotor = (state.finance?.vehicles || []).some((v) =>
    v.type === 'motor' || /motor|matic|bebek|vespa|skuter|nmax|beat|vario|pcx/i.test(`${v.id || ''} ${v.name || ''}`)
  );
  if (!hasMotor) return { ok: false, msg: 'Kamu harus memiliki sepeda motor pribadi untuk menjadi mitra driver Ngojek.' };

  const q = getQuotaBucket(state);
  if ((q.ojolShift || 0) >= PHONE_QUOTAS.ojolShift) {
    return { ok: false, msg: `Kuota narik Ngojek ekstra tahun ini sudah habis (maks ${PHONE_QUOTAS.ojolShift}x/tahun).` };
  }
  return { ok: true, remaining: PHONE_QUOTAS.ojolShift - (q.ojolShift || 0) };
}

export function runOjolDriverShift(state, runnerResult = null) {
  const elig = checkOjolDriverEligibility(state);
  if (!elig.ok) return elig;

  const q = getQuotaBucket(state);
  q.ojolShift = (q.ojolShift || 0) + 1;

  const rng = getRng(state);
  const year = currentYear(state);
  const p = ensurePhoneState(state);
  if (typeof p.ojolRating !== 'number' || !Number.isFinite(p.ojolRating)) p.ojolRating = 4.75;
  if (typeof p.ojolTripsTotal !== 'number' || !Number.isFinite(p.ojolTripsTotal)) p.ojolTripsTotal = 0;

  let earned = eraCost(rng.int(420000, 980000), year);
  let ratingDelta = 0.02;
  let happyDelta = 2;
  let stressDelta = 5;
  let summaryTag = '';

  if (runnerResult && typeof runnerResult === 'object' && runnerResult.mode === 'arcade') {
    const score = clamp(Math.round(Number(runnerResult.score) || 60), 20, 160);
    const orders = Math.max(0, Math.round(Number(runnerResult.ordersDelivered) || 0));
    const stars = Math.max(0, Math.round(Number(runnerResult.starsCollected) || 0));
    const hits = Math.max(0, Math.round(Number(runnerResult.hitsTaken) || 0));
    const scoreMult = 0.72 + (score / 100) * 0.95; // skor 100 -> ~1.67x!
    const tipBonus = eraCost(orders * 35000 + stars * 55000, year);
    earned = Math.max(eraCost(320000, year), Math.round(eraCost(540000, year) * scoreMult + tipBonus));
    ratingDelta = hits === 0 && score >= 85 ? 0.08 : hits >= 3 ? -0.05 : 0.03;
    happyDelta = score >= 85 ? 5 : 2;
    stressDelta = hits >= 3 ? 7 : 4;
    p.ojolTripsTotal += Math.max(1, orders);
    summaryTag = ` (Skor ${score} · ${orders} order · ${stars} tip bintang)`;
  } else {
    p.ojolTripsTotal += 4;
  }

  p.ojolRating = Math.round(Math.max(3.5, Math.min(5.0, p.ojolRating + ratingDelta)) * 100) / 100;

  addIncome(state, 'Kerja Sampingan', `Hasil narik Mitra Driver Ngojek${summaryTag}`, earned);
  applyStatDelta(state, { kesehatan: -3, stres: stressDelta, kebahagiaan: happyDelta });
  p.ojolEarningsThisYear = (p.ojolEarningsThisYear || 0) + earned;
  addLog(state, `Aku mengambil shift sebagai Mitra Driver Ngojek${summaryTag} dan mengantongi bersih ${rp(earned)} (Rating ${p.ojolRating.toFixed(2)}★).`, { tone: 'good' });
  return {
    ok: true,
    earned,
    rating: p.ojolRating,
    mode: runnerResult?.mode || 'skip',
    msg: `Mantap! Penghasilan bersih narik Ngojek: ${rp(earned)} · Rating ${p.ojolRating.toFixed(2)}★.${summaryTag}`
  };
}

export function buyOnlineShopItem(state, shopItemId, method = 'ewallet', opts = {}) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone || !access.era.onlineShop) {
    return { ok: false, msg: 'BelanjaAja hanya tersedia di smartphone.' };
  }
  if (!isDomesticIndonesia(state)) {
    return { ok: false, msg: 'BelanjaAja hanya melayani pengiriman domestik di Indonesia.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  const year = currentYear(state);
  const eraCatalog = getOnlineShopCatalogForYear(year);
  const item = ONLINE_SHOP_CATALOG.find((x) => x.id === shopItemId)
    || eraCatalog.find((x) => x.id === shopItemId);
  if (!item) return { ok: false, msg: 'Barang tidak ditemukan.' };
  if ((state.char?.age || 0) < item.minAge) return { ok: false, msg: `Minimal usia ${item.minAge} th untuk membeli barang ini.` };

  // Pre-validasi sebelum memotong uang
  const finPre = ensureFinanceState(state);
  if (item.possessionId && item.category === 'gadget' && (finPre.possessions || []).some((x) => x && (x.itemId === item.possessionId || x.id === item.possessionId))) {
    return { ok: false, msg: `Kamu sudah memiliki ${item.name}.` };
  }
  if (item.giftGroup === 'parents' && getParents(state).length === 0) {
    return { ok: false, msg: 'Tidak ada orang tua aktif untuk dikirimi kado.' };
  }
  if (item.giftGroup === 'partner' && !getPartner(state)) {
    return { ok: false, msg: 'Kamu belum memiliki pasangan hidup untuk dikirimi kado.' };
  }
  const q = getQuotaBucket(state);
  if ((q.onlineShop || 0) >= PHONE_QUOTAS.onlineShop) {
    return { ok: false, msg: `Kuota belanja di BelanjaAja tahun ini sudah habis (maks ${PHONE_QUOTAS.onlineShop}x/tahun).` };
  }

  const promo = isBigSaleActive(state);
  const discountRate = promo ? promo.discount : 0;
  const discountedPrice = Math.round(item.basePrice * (1 - discountRate));

  const pay = payPhoneOrder(state, {
    itemPrice: discountedPrice,
    shippingFee: item.shippingFee,
    serviceFee: item.serviceFee,
    method,
    category: 'Belanja Online',
    desc: `BelanjaAja: ${item.name}${promo ? ` (${promo.label})` : ''}`,
    allowPaylater: Boolean(item.paylaterEligible),
    paylaterLabel: `PayLater ${item.name}`
  });
  if (!pay.ok) return pay;

  q.onlineShop = (q.onlineShop || 0) + 1;
  const rng = getRng(state);
  const zonk = opts.forceZonk === true || (opts.forceZonk !== false && !item.possessionId && rng.chance(0.06));
  if (zonk) {
    applyStatDelta(state, { stres: 6, kebahagiaan: -5 });
    addLog(state, `Apes! Paket ${item.name} dari BelanjaAja ternyata zonk/tidak sesuai foto.`, { tone: 'bad' });
    return {
      ok: true,
      zonk: true,
      totalCost: pay.totalCost,
      msg: `Aduh, paket ${item.name} yang datang ternyata ZONK! Stres naik.`
    };
  }

  if (item.possessionId) {
    const fin = ensureFinanceState(state);
    fin.possessions = fin.possessions || [];
    const isGadgetItem = item.category === 'gadget';
    const phMeta = isGadgetItem ? resolvePhoneMeta({ ...item, itemId: item.possessionId }) : null;
    const posCategory = item.possessionCategory || (isGadgetItem ? 'gadget' : item.category || 'lainnya');
    const newPos = {
      id: makeUniqueId('pos'),
      itemId: item.possessionId,
      name: item.name.replace(/ \(.*\)$/, ''),
      brand: item.brand || phMeta?.brand || null,
      subCategory: item.subCategory || (phMeta ? 'smartphone' : posCategory),
      phoneTier: item.phoneTier || phMeta?.phoneTier || null,
      phoneOs: item.phoneOs || phMeta?.phoneOs || null,
      cameraScore: item.cameraScore ?? phMeta?.cameraScore ?? null,
      perfScore: item.perfScore ?? phMeta?.perfScore ?? null,
      category: posCategory,
      ico: item.possessionIco || (isGadgetItem ? 'chat' : 'bag'),
      purchaseYear: year,
      value: pay.totalCost,
      condition: 100,
      prestige: item.prestige ?? phMeta?.prestige ?? 3,
      isFake: false,
      inMuseum: false,
      desc: item.desc || ''
    };
    fin.possessions.push(newPos);
    if (pay.method === 'paylater' && pay.loan) {
      pay.loan.linkedAssetId = newPos.id;
      pay.loan.linkedAssetType = 'possession';
      pay.loan.linkedAssetName = newPos.name;
    }
    if (isPhonePossession(newPos)) {
      setActivePhone(state, newPos.id);
    } else {
      syncPhoneOwnership(state);
    }
  }

  if (item.effect) {
    applyStatDelta(state, item.effect);
  }

  if (item.giftGroup === 'parents') {
    const parents = getParents(state);
    parents.forEach((par) => {
      par.closeness = clamp((par.closeness ?? 50) + 9);
      markNpcContact(state, par);
    });
    addHabitSignal(state, 'berbakti', 2, { source: 'phone_gift_parents' });
  } else if (item.giftGroup === 'partner') {
    const partner = getPartner(state);
    if (partner) {
      partner.closeness = clamp((partner.closeness ?? 50) + 12);
      markNpcContact(state, partner);
    }
  }

  const p = ensurePhoneState(state);
  p.pendingOrders.push({
    id: makeUniqueId('ord'),
    name: item.name,
    year,
    totalCost: pay.totalCost,
    status: 'tiba'
  });
  addLog(state, `Pesanan BelanjaAja "${item.name}" tiba dengan aman (${rp(pay.totalCost)}${promo ? `, ${promo.label}` : ''}).`, { tone: 'good' });
  return {
    ok: true,
    zonk: false,
    promo,
    totalCost: pay.totalCost,
    loan: pay.loan || null,
    msg: `${item.name} berhasil dibeli (${rp(pay.totalCost)})${promo ? ` dengan diskon ${Math.round(discountRate * 100)}%` : ''}!`
  };
}

export function topUpEwallet(state, amount, source = 'bank') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.era.ewallet || !access.isSmartphone) {
    return { ok: false, msg: 'E-Wallet hanya tersedia di smartphone.' };
  }
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { ok: false, msg: 'Nominal top-up harus lebih dari 0.' };
  const p = ensurePhoneState(state);
  const fin = ensureFinanceState(state);

  if (source === 'bank') {
    const net = requireInternet(state, access);
    if (!net.ok) return net;
    if (!fin.bankAccount?.opened || fin.bankAccount.type !== 'reguler') {
      return { ok: false, msg: 'Top-up dari M-Banking butuh rekening bank reguler dewasa.' };
    }
    if (fin.bankAccount.dormant) {
      return { ok: false, msg: 'Rekening bank sedang pasif (dormant). Aktifkan kembali lewat setor/tarik di Bank.' };
    }
    if ((fin.bankAccount.balance || 0) < amt) {
      return { ok: false, msg: `Saldo bank tidak cukup (tersedia ${rp(fin.bankAccount.balance || 0)}).` };
    }
    fin.bankAccount.balance = Math.round(fin.bankAccount.balance - amt);
    fin.bankAccount.dormantYears = 0;
    logPhoneTx(state, { channel: 'mbanking', kind: 'topup', desc: 'Top-up E-Wallet', amount: amt, dir: 'out' });
    logPhoneTx(state, { channel: 'ewallet', kind: 'topup', desc: 'Top-up dari M-Banking', amount: amt, dir: 'in' });
  } else {
    if (fin.cash < amt) {
      return { ok: false, msg: `Uang tunai tidak cukup (tersedia ${rp(fin.cash)}).` };
    }
    const sp = spendMoney(state, 'Lainnya', 'Top-up E-Wallet tunai', amt, { mandatory: false, isInternalTransfer: true });
    if (!sp.ok) return sp;
    logPhoneTx(state, { channel: 'ewallet', kind: 'topup', desc: 'Top-up tunai', amount: amt, dir: 'in' });
  }
  p.eWalletBalance = Math.round(p.eWalletBalance + amt);
  return { ok: true, eWalletBalance: p.eWalletBalance, msg: `Top-up E-Wallet ${rp(amt)} berhasil!` };
}

export function transferViaMbanking(state, targetType = 'parents', amount = 0) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone || !access.era.mbanking) {
    return { ok: false, msg: 'M-Banking hanya tersedia di smartphone.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  const q = getQuotaBucket(state);
  if ((q.mbankingTransfer || 0) >= PHONE_QUOTAS.mbankingTransfer) {
    return { ok: false, msg: `Kuota transfer keluarga M-Banking tahun ini sudah habis (maks ${PHONE_QUOTAS.mbankingTransfer}x/tahun).` };
  }
  const fin = ensureFinanceState(state);
  if (!fin.bankAccount?.opened || fin.bankAccount.type !== 'reguler') {
    return { ok: false, msg: 'M-Banking membutuhkan rekening bank reguler dewasa (e-KTP 17+).' };
  }
  if (fin.bankAccount.dormant) {
    return { ok: false, msg: 'Rekening bank sedang pasif (dormant). Aktifkan kembali lewat setor/tarik di Bank.' };
  }
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { ok: false, msg: 'Nominal transfer harus lebih dari 0.' };
  if ((fin.bankAccount.balance || 0) < amt) {
    return { ok: false, msg: `Saldo rekening tidak cukup (tersedia ${rp(fin.bankAccount.balance || 0)}).` };
  }

  let targets = [];
  let label = '';
  if (targetType === 'parents') {
    targets = getParents(state);
    label = 'orang tua';
  } else if (targetType === 'partner') {
    const partner = getPartner(state);
    if (partner) targets = [partner];
    label = 'pasangan';
  }
  if (!targets.length) return { ok: false, msg: `Tidak ada kontak ${label} yang aktif.` };

  q.mbankingTransfer = (q.mbankingTransfer || 0) + 1;
  fin.bankAccount.balance = Math.round(fin.bankAccount.balance - amt);
  fin.bankAccount.dormantYears = 0;

  const share = Math.round(amt / targets.length);
  targets.forEach((npc) => {
    npc.closeness = clamp((npc.closeness ?? 50) + (targetType === 'parents' ? 7 : 8));
    npc.trust = clamp((npc.trust ?? 60) + 4);
    npc.savings = Math.round((npc.savings || 0) + share);
    npc.stress = clamp((npc.stress ?? 40) - 5);
    markNpcContact(state, npc);
  });
  logPhoneTx(state, { channel: 'mbanking', kind: 'transfer', desc: `Transfer ke ${label}`, amount: amt, dir: 'out' });
  if (targetType === 'parents') {
    addHabitSignal(state, 'berbakti', 2, { source: 'mbanking_transfer_parents' });
  }
  addLog(state, `Aku mentransfer ${rp(amt)} kepada ${label} lewat M-Banking.`, { tone: 'good' });
  return { ok: true, balance: fin.bankAccount.balance, msg: `Transfer ${rp(amt)} ke ${label} berhasil!` };
}

export function payBillViaPhone(state, billKind, refId = null, source = 'mbanking') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone || !access.era.mbanking) {
    return { ok: false, msg: 'Pembayaran tagihan lewat HP butuh M-Banking di smartphone.' };
  }
  const net = requireInternet(state, access);
  if (!net.ok) return net;
  const fin = ensureCreditState(state);
  if (source === 'mbanking' && (!fin.bankAccount?.opened || fin.bankAccount.type !== 'reguler')) {
    return { ok: false, msg: 'M-Banking membutuhkan rekening bank reguler dewasa (e-KTP 17+).' };
  }
  if (source === 'mbanking' && fin.bankAccount.dormant) {
    return { ok: false, msg: 'Rekening bank sedang pasif (dormant). Aktifkan kembali lewat setor/tarik di Bank.' };
  }

  // Helper: tarik dana dari bank ke kas sementara tanpa memicu auto-repay fin.debt
  const settleWithBankOrCash = (amount, label, runner) => {
    const need = Math.max(0, Math.round(amount));
    if (need <= 0) return { ok: false, msg: 'Tidak ada tagihan yang perlu dibayar.' };
    if (source === 'mbanking') {
      if ((fin.bankAccount.balance || 0) < need) {
        return { ok: false, msg: `Saldo rekening tidak cukup (butuh ${rp(need)}, tersedia ${rp(fin.bankAccount.balance || 0)}).` };
      }
      const debtBefore = Math.max(0, Math.round(fin.debt || 0));
      const bankBefore = Math.round(fin.bankAccount.balance || 0);
      fin.bankAccount.balance = Math.round(bankBefore - need);
      fin.bankAccount.dormantYears = 0;
      addIncome(state, 'Lainnya', 'Penarikan pembayaran tagihan M-Banking', need, {
        skipAutoDebtRepay: true,
        isInternalTransfer: true
      });
      const res = runner();
      if (!res?.ok) {
        spendMoney(state, 'Lainnya', 'Pembatalan pembayaran tagihan M-Banking', need, {
          mandatory: false,
          skipAutoDebtRepay: true,
          isInternalTransfer: true
        });
        fin.bankAccount.balance = bankBefore;
        fin.debt = debtBefore;
      } else {
        logPhoneTx(state, { channel: 'mbanking', kind: 'bill', desc: label, amount: need, dir: 'out' });
      }
      return res;
    }
    return runner();
  };

  if (billKind === 'pbb') {
    const prop = (fin.properties || []).find((x) => x.id === refId);
    if (!prop) return { ok: false, msg: 'Properti tidak ditemukan.' };
    return settleWithBankOrCash(prop.pbbArrears || 0, `Bayar PBB ${prop.name}`, () => payPropertyPbb(state, refId));
  }
  if (billKind === 'bpjs') {
    return settleWithBankOrCash(state.char?.bpjsArrears || 0, 'Bayar tunggakan BPJS Kesehatan', () => payBpjsArrears(state, currentYear(state)));
  }
  if (billKind === 'loan') {
    const loan = (fin.loans || []).find((x) => x.id === refId);
    if (!loan) return { ok: false, msg: 'Pinjaman tidak ditemukan.' };
    const remaining = Math.round(loan.amount || 0);
    const due = remaining > 0 ? Math.round(Math.min(remaining, loan.annualInstallment || remaining)) : 0;
    return settleWithBankOrCash(due, `Bayar cicilan ${loan.label || loan.kind}`, () => payLoanInstallment(state, refId, 'installment'));
  }
  return { ok: false, msg: 'Jenis tagihan tidak dikenali.' };
}

export function pushWorkChatMessage(state, { sender, text, title = null, callbackId = null, group = 'boss' } = {}) {
  const access = getPhoneAccessStatus(state);
  const p = ensurePhoneState(state);
  if (!access.allowed) return { ok: false, delivered: false };
  const year = currentYear(state);
  const rng = getRng(state);
  const msg = {
    id: `msg_work_${state.char?.age || 0}_${Math.floor(rng.next() * 100000)}`,
    year,
    age: state.char?.age || 0,
    kind: 'work_followup',
    group,
    callbackId: callbackId || null,
    sender: sender || 'Kantor',
    title: title || null,
    text: text || '',
    read: false,
    replied: false,
    resolved: false
  };
  p.messages.unshift(msg);
  if (p.messages.length > 40) p.messages.length = 40;
  return { ok: true, delivered: true, msg };
}

export function generateIncomingMessages(state, year = currentYear(state)) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return [];
  const p = ensurePhoneState(state);
  const rng = getRng(state);
  const created = [];

  const candidates = [];
  getParents(state)
    .filter((n) => n && n.alive !== false && !n.blocked)
    .slice(0, 1)
    .forEach((n) => candidates.push({ npc: n, group: 'parents' }));
  const partner = getPartner(state);
  if (partner && partner.alive !== false && !partner.blocked) candidates.push({ npc: partner, group: 'partner' });
  const friend = (state.npcs || []).find((n) => n && n.group === 'friends' && n.alive && !n.isEnemy && !n.blocked);
  if (friend) candidates.push({ npc: friend, group: 'friends' });
  if (state.career?.jobId) {
    const boss = (state.career.coworkers || []).find((cw) => cw && cw.alive !== false && !cw.blocked && (cw.isBoss || /atasan|boss|manajer/i.test(cw.role || '')));
    if (boss) candidates.push({ npc: boss, group: 'boss' });
  }

  // Rotasi kandidat agar teman & atasan ikut mengirim pesan meski ortu & pasangan sama-sama hidup
  let selected = candidates;
  if (candidates.length > 2) {
    const startIdx = Math.abs(year) % candidates.length;
    selected = [
      candidates[startIdx],
      candidates[(startIdx + 1) % candidates.length]
    ];
  } else {
    selected = candidates.slice(0, 2);
  }

  selected.forEach(({ npc, group }) => {
    if (!npc || npc.alive === false || npc.blocked) return;
    const sameLoc = isSameLocationWithNpc(state, npc);
    let tplKey = group;
    if (group === 'parents') {
      const liveWithParents = isLivingWithParents(state) && sameLoc;
      if (liveWithParents) {
        tplKey = (state.char?.age || 0) < 18
          ? 'parents_living_together_minor'
          : 'parents_living_together_adult';
      } else {
        tplKey = 'parents_away';
      }
    } else if (group === 'partner') {
      tplKey = sameLoc ? 'partner_same_city' : 'partner_ldr';
    } else if (group === 'friends') {
      const yrsGap = getYearsSinceContact(state, npc);
      const curSchoolId = state.edu?.institusi?.id || state.edu?.schoolId || null;
      const isClassmate = Boolean(
        state.edu?.classmates?.some((c) => c && c.id === npc.id)
        || (curSchoolId && npc.schoolId && npc.schoolId === curSchoolId)
        || (npc.group === 'friends' && npc.isBestFriend)
      );
      tplKey = (yrsGap <= 1 || isClassmate) ? 'friends_recent' : 'friends_long_time';
    }
    const tplList = CHAT_TEMPLATES[tplKey] || CHAT_TEMPLATES[group] || CHAT_TEMPLATES.friends_recent;
    const senderLabel = isFamilyKinshipNpc(npc)
      ? getNpcCallName(state, npc)
      : `${npc.name} (${npc.role || (group === 'boss' ? 'Atasan' : group)})`;
    const msg = {
      id: `msg_${year}_${group}_${Math.floor(rng.next() * 100000)}`,
      year,
      kind: 'npc',
      group,
      contextKey: tplKey,
      npcId: npc.id,
      sender: senderLabel,
      text: rng.pick(tplList),
      read: false,
      replied: false,
      resolved: false
    };
    p.messages.unshift(msg);
    created.push(msg);
  });

  if (access.isSmartphone && !p.messages.some((m) => m.kind === 'scam_apk' && !m.resolved)) {
    if (rng.chance(0.28)) {
      const inIndonesia = isDomesticIndonesia(state);
      const scam = inIndonesia
        ? {
            id: `msg_scam_${year}_${Math.floor(rng.next() * 100000)}`,
            year,
            kind: 'scam_apk',
            sender: CHAT_TEMPLATES.scam_apk.sender,
            title: CHAT_TEMPLATES.scam_apk.title,
            text: CHAT_TEMPLATES.scam_apk.text,
            isInternationalPhishing: false,
            read: false,
            replied: false,
            resolved: false
          }
        : {
            id: `msg_scam_${year}_${Math.floor(rng.next() * 100000)}`,
            year,
            kind: 'scam_apk',
            sender: 'International Customs / Bank Alert',
            title: 'Customs_Parcel_Fee_Verify.link',
            text: 'Your international parcel is held at customs. Tap this Bank Verify Link within 24 hours to pay the clearance fee and unlock delivery.',
            isInternationalPhishing: true,
            read: false,
            replied: false,
            resolved: false
          };
      p.messages.unshift(scam);
      created.push(scam);
    }
  }

  if (partner && partner.partnerCheatingActive && !partner.partnerCheatingDiscovered && !partner.partnerCheatingHinted) {
    partner.partnerCheatingHinted = true;
    const hintMsg = {
      id: `msg_affair_hint_${year}_${Math.floor(rng.next() * 100000)}`,
      year,
      kind: 'partner_affair_hint',
      npcId: partner.id,
      sender: friend ? `${friend.name} (Teman)` : 'Nomor Tidak Dikenal',
      text: getRandomPartnerAffairHint(state),
      read: false,
      replied: false,
      resolved: false
    };
    p.messages.unshift(hintMsg);
    created.push(hintMsg);
  }

  // Simpan maks 20 pesan terbaru
  if (p.messages.length > 20) p.messages = p.messages.slice(0, 20);
  p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;
  return created;
}

export function processAnnualPhoneTurn(state, year = currentYear(state)) {
  const p = ensurePhoneState(state);
  p.scamClickedThisYear = false;
  p.foodOrdersThisYear = 0;
  p.ojolEarningsThisYear = 0;
  p.internetActive = false;
  p.promoSeason = null;
  if (!isInPrison(state) && p.owned && getEraInfo(year).featurePhone) {
    generateIncomingMessages(state, year);
  }
  return p;
}

export function replyChatMessage(state, messageId, tone = 'warm') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  const p = ensurePhoneState(state);
  const msg = p.messages.find((m) => m.id === messageId);
  if (!msg) return { ok: false, msg: 'Pesan tidak ditemukan.' };
  if (msg.kind === 'scam_apk') {
    return { ok: false, msg: 'Ini pesan mencurigakan. Pilih Blokir atau berisiko mengklik file .apk.' };
  }
  msg.read = true;
  msg.replied = true;
  msg.resolved = true;

  if (msg.kind === 'partner_affair_hint') {
    msg.read = true;
    msg.replied = true;
    msg.resolved = true;
    const partner = getPartner(state);
    if (partner && partner.partnerCheatingActive) {
      partner.partnerCheatingDiscovered = true;
      p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;
      addLog(state, `Menindaklanjuti pesan mencurigakan di ChatAja, aku memergoki perselingkuhan ${partner.name}!`, { tone: 'bad' });
      return {
        ok: true,
        openAffairModal: true,
        openModal: {
          type: 'partner_affair_confront',
          partnerId: partner.id,
          partnerName: partner.name,
          isMarried: partner.role === 'Suami' || partner.role === 'Istri',
          via: 'chataja'
        },
        msg: `Dugaanmu benar! ${partner.name} ketahuan berselingkuh.`
      };
    }
    p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;
    return { ok: true, msg: 'Pesan sudah ditandai selesai.' };
  }

  const npc = (state.npcs || []).find((n) => n.id === msg.npcId)
    || (state.career?.coworkers || []).find((n) => n.id === msg.npcId);
  const toneGroup = msg.group || (npc?.group === 'parents' ? 'parents' : npc?.group === 'partner' ? 'partner' : npc?.isBoss ? 'boss' : 'friends');
  const toneList = CHAT_REPLY_TONES[toneGroup] || CHAT_REPLY_TONES.friends;
  const pickedTone = toneList.find((t) => t.id === tone) || toneList[0];
  msg.replyTone = pickedTone.id;
  msg.replyText = pickedTone.replyText;

  if (npc) {
    markNpcContact(state, npc);
    npc.closeness = clamp((npc.closeness ?? 50) + pickedTone.closeDelta);
    if (pickedTone.trustDelta) npc.trust = clamp((npc.trust ?? 60) + pickedTone.trustDelta);
    if (pickedTone.mood) npc.mood = pickedTone.mood;
    if (pickedTone.sentiment && NPC_SENTIMENTS[pickedTone.sentiment]) {
      const sMeta = NPC_SENTIMENTS[pickedTone.sentiment];
      npc.sentiment = {
        id: sMeta.id,
        label: sMeta.label,
        tone: sMeta.tone,
        negative: Boolean(sMeta.negative),
        yearsLeft: sMeta.defaultYears || 1
      };
    }
  }
  if (pickedTone.habit) {
    addHabitSignal(state, pickedTone.habit, 1, { source: `chataja_${pickedTone.id}` });
  }
  if (pickedTone.id === 'short') {
    applyStatDelta(state, { stres: 0 }, { funCategory: 'chat_reply' });
  } else {
    applyStatDelta(state, { stres: -1, kebahagiaan: 1 }, { funCategory: 'chat_reply' });
  }
  p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;
  const logTone = pickedTone.id === 'short' ? 'warn' : 'good';
  addLog(state, `Aku membalas pesan ${msg.sender} dengan nada ${pickedTone.label.toLowerCase()}.`, { tone: logTone });
  return {
    ok: true,
    npc,
    tone: pickedTone.id,
    msg: pickedTone.id === 'short'
      ? `Balasan singkat terkirim ke ${msg.sender}. Ia tampak agak cuek/sensitif.`
      : `Balasan ${pickedTone.label.toLowerCase()} terkirim ke ${msg.sender}!`
  };
}

export function handleApkScam(state, messageId, action = 'block') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  const p = ensurePhoneState(state);
  const fin = ensureFinanceState(state);
  const msg = p.messages.find((m) => m.id === messageId);
  if (!msg || msg.kind !== 'scam_apk') return { ok: false, msg: 'Pesan scam tidak ditemukan.' };
  if (msg.resolved) return { ok: false, msg: 'Pesan ini sudah ditangani.' };

  msg.read = true;
  msg.resolved = true;
  p.unreadMessages = p.messages.filter((m) => !m.read && !m.resolved).length;

  const scamLabel = msg.isInternationalPhishing
    ? (msg.title || 'tautan phishing internasional')
    : 'file Undangan_Nikah.apk';

  if (action === 'block') {
    applyStatDelta(state, { disiplin: 2, stres: -1 });
    addLog(state, `Aku langsung memblokir pengirim penipuan (${scamLabel}).`, { tone: 'good' });
    return { ok: true, safe: true, drained: 0, msg: 'Bagus! Nomor penipu berhasil diblokir dan saldo aman.' };
  }

  // action === 'click' -> cek proteksi Dompet Dingin Laptop OS terlebih dahulu!
  if (isColdWalletActive(state)) {
    applyStatDelta(state, { stres: 2 });
    addLog(state, `Proteksi Dompet Dingin & Firewall Laptop OS otomatis menahan serangan ${scamLabel}! Seluruh saldo bank, e-wallet, dan kripto tetap 100% aman.`, { tone: 'good' });
    return {
      ok: true,
      safe: true,
      blockedByColdWallet: true,
      drained: 0,
      bankLoss: 0,
      ewLoss: 0,
      msg: 'Aman! Firewall & Dompet Dingin Laptop OS langsung mencegat tautan/file scam sehingga saldomu terselamatkan.'
    };
  }

  p.scamClickedThisYear = true;
  const bankBal = Math.max(0, Math.round(fin.bankAccount?.balance || 0));
  const ewBal = Math.max(0, Math.round(p.eWalletBalance || 0));
  const bankLoss = Math.min(bankBal, Math.round(bankBal * 0.45));
  const ewLoss = Math.min(ewBal, Math.round(ewBal * 0.6));
  const totalLoss = bankLoss + ewLoss;

  if (fin.bankAccount && bankLoss > 0) {
    fin.bankAccount.balance = Math.max(0, bankBal - bankLoss);
    logPhoneTx(state, { channel: 'mbanking', kind: 'scam', desc: `Debit ilegal (${scamLabel})`, amount: bankLoss, dir: 'out' });
  }
  if (ewLoss > 0) {
    p.eWalletBalance = Math.max(0, ewBal - ewLoss);
    logPhoneTx(state, { channel: 'ewallet', kind: 'scam', desc: `Debit ilegal (${scamLabel})`, amount: ewLoss, dir: 'out' });
  }

  if (totalLoss > 0) {
    addLegalGrievance(state, {
      kind: 'penipuan_digital',
      title: msg.isInternationalPhishing ? 'Penipuan Phishing Internasional' : 'Penipuan Digital / APK Scam',
      defendant: msg.sender || 'Sindikat Penipuan Siber',
      maxPayout: Math.max(eraCost(12000000, currentYear(state)), Math.round(totalLoss * 1.15))
    });
  }
  applyStatDelta(state, { stres: 18, kebahagiaan: -14 });
  addLog(state, `WASPADA! Mengklik ${scamLabel} membuat saldo rekening/e-wallet terkuras ${rp(totalLoss)}!`, { tone: 'bad' });
  return {
    ok: true,
    safe: false,
    drained: totalLoss,
    bankLoss,
    ewLoss,
    msg: totalLoss > 0
      ? `Tautan/file scam berbahaya! Saldo terkuras ${rp(totalLoss)} (Bank: ${rp(bankLoss)}, E-Wallet: ${rp(ewLoss)}).`
      : 'Tautan/file scam berbahaya dicegah menguras saldo karena saldo digitalmu kosong, tapi data HP sempat terancam!'
  };
}

export function getLokerListings(state) {
  const year = currentYear(state);
  const c = state.char || {};
  const age = c.age || 0;
  const retired = Boolean(c.retired || state.career?.retired);
  const inIndonesia = isDomesticIndonesia(state);
  const hasKtp = Boolean(c.licenses?.ktp);
  const skckClean = c.skckClean !== false;
  const doxxed = isDoxxedActive(state);
  const hasEnglish = Boolean(
    (c.languages?.inggris || 0) >= 40
    || state.edu?.region === 'ABROAD'
    || (c.traits || []).includes('Wawasan Global')
  );

  const sourceList = inIndonesia ? ADULT_JOBS : getAvailableJobsForState(state);
  const econ = inIndonesia ? null : getAbroadEconomyProfile(c.country);

  return sourceList.map((job) => {
    const isStateUniformJob = Boolean(job.isAsn || job.isMil);
    const isAsnBumnJob = Boolean(
      job.isAsn || job.sector === 'asn' || job.sector === 'bumn'
      || job.cat === 'asn' || job.cat === 'bumn'
      || /\b(ASN|PNS|CPNS|PPPK|BUMN)\b/i.test(`${job.title || ''} ${job.company || ''} ${job.sector || ''}`)
    );
    const effectiveMaxAge = job.maxAge ?? (retired && !isStateUniformJob ? 70 : null);
    const reqEduOk = !job.reqEdu || hasEduLevel(state, job.reqEdu);
    const acadElig = evaluateJobAcademicEligibility(state, job);
    const reqCertOk = !job.reqCert || Boolean(state.career?.certifications?.includes(job.reqCert));
    const skckOk = !job.skckClean || (skckClean && (!inIndonesia || checkSkckEligibility(state).ok));
    const simOk = (!job.reqSim || hasSim(state, job.reqSim)) && (!job.reqSimC || hasSim(state, 'C'));
    const motorOk = !job.reqMotor || Boolean((state.finance?.vehicles || []).some((v) => v.type === 'motor'));
    const intelOk = !job.minIntel || (c.stats?.kecerdasan || 0) >= job.minIntel;
    const abroadLangCheck = job.isAbroadJob ? checkAbroadLanguageReq(state, job) : { ok: !job.reqEnglish || hasEnglish, missingLabel: 'Butuh Bahasa Inggris' };
    const langOk = abroadLangCheck.ok;
    const ageOk = (!job.minAge || age >= job.minAge) && (!effectiveMaxAge || age <= effectiveMaxAge);
    const atletOk = !job.minAtlet || (c.hidden?.atletisme || 0) >= job.minAtlet;
    const repOk = !job.minRepKampung || (c.reputation?.kampung || 0) >= job.minRepKampung;
    const blacklisted = Boolean(
      state.career?.blacklist?.includes(job.id)
      || (isAsnBumnJob && state.career?.blacklist?.includes('asn_bumn'))
    );
    const retiredBlocked = retired && isStateUniformJob;
    const docOk = inIndonesia ? hasKtp : true;
    const countryRule = inIndonesia ? null : getCountryRule(c.country);
    const j1Blocked = Boolean(!inIndonesia && !job.isRemote && countryRule?.id === 'us' && c.visa?.homeResidency2Y);
    const vioBlocked = Boolean(!inIndonesia && !job.isRemote && (c.visa?.violationCount || 0) >= 4);

    const eligible = docOk && !blacklisted && !retiredBlocked && !j1Blocked && !vioBlocked
      && ageOk && reqEduOk && acadElig.ok && reqCertOk && skckOk && simOk && motorOk
      && intelOk && langOk && atletOk && repOk;

    let reason = '';
    if (inIndonesia && !hasKtp) reason = 'Wajib memiliki e-KTP';
    else if (j1Blocked) reason = `Terblokir wajib pulang J-1 (${c.visa?.homeResidencyYearsLeft || 2} th tersisa)`;
    else if (vioBlocked) reason = `Pelanggaran visa terlalu tinggi (${c.visa?.violationCount || 0}×)`;
    else if (blacklisted) reason = 'Masuk daftar hitam perusahaan/ASN';
    else if (retiredBlocked) reason = 'Pensiunan diblokir dari ASN/TNI/Polri';
    else if (!ageOk) reason = age < (job.minAge || 0) ? `Usia min ${job.minAge} th` : `Usia maks ${effectiveMaxAge} th`;
    else if (!skckOk) reason = !skckClean ? 'Butuh SKCK bersih' : (checkSkckEligibility(state).reason || 'SKCK belum memenuhi syarat');
    else if (!reqEduOk) reason = !acadElig.ok && acadElig.reason ? acadElig.reason : `Minimal ${job.reqEdu}`;
    else if (!acadElig.ok) reason = acadElig.reason || 'Gelar/jurusan belum sesuai';
    else if (!reqCertOk) {
      const certObj = CERTIFICATIONS.find((x) => x.id === job.reqCert);
      reason = `Butuh ${certObj?.name || job.reqCert}`;
    } else if (!simOk) {
      const sId = job.reqSim || 'C';
      reason = `Wajib ${getSimMeta(sId)?.label || `SIM ${sId}`}`;
    } else if (!motorOk) reason = 'Wajib memiliki sepeda motor';
    else if (!intelOk) reason = `Kecerdasan min ${job.minIntel}`;
    else if (!langOk) reason = abroadLangCheck.missingLabel || 'Butuh Bahasa Inggris';
    else if (!atletOk) reason = `Atletisme min ${job.minAtlet}%`;
    else if (!repOk) reason = `Reputasi Kampung min ${job.minRepKampung}%`;

    const estSalary = job.isAbroadJob
      ? eraCost(job.salary * (econ?.salaryMult || 2.0), year)
      : eraCost(job.salary, year);

    return {
      ...job,
      estSalary: Math.round(estSalary * (acadElig.salaryMult || 1)),
      eligible,
      reason,
      acadBadge: acadElig.badgeLabel,
      acadTone: acadElig.badgeTone,
      needsAdaptation: acadElig.needsAdaptation || null,
      overqualified: Boolean(acadElig.overqualified),
      doxxedWarning: doxxed ? 'Catatan: Rekam jejak doxxing aktif dapat menurunkan peluang lolos seleksi.' : ''
    };
  });
}

export function getMedsosSummary(state) {
  const sm = syncSocialMediaState(state);
  return {
    ...sm,
    doxxed: isDoxxedActive(state)
  };
}

function normSocialPlatformId(platformId) {
  const s = String(platformId || '').trim().toLowerCase();
  if (s === 'twt' || s === 'twitter' || s === 'x') return 'x';
  if (s === 'instagram' || s === 'ig') return 'ig';
  if (s === 'tiktok' || s === 'tt') return 'tt';
  return s;
}

function socialAppMeta(normId) {
  if (normId === 'x') return { appId: 'twt', modalType: 'phone_twt', label: 'Twt (X)' };
  if (normId === 'ig') return { appId: 'ig', modalType: 'phone_ig', label: 'Instagram' };
  return { appId: 'tiktok', modalType: 'phone_tiktok', label: 'TikTok' };
}

function pickComments(rng, poolKey, count = 2) {
  const pool = SOCIAL_COMMENT_POOLS[poolKey] || SOCIAL_COMMENT_POOLS.positive;
  const copy = pool.slice();
  const out = [];
  for (let i = 0; i < count && copy.length > 0; i++) {
    const idx = Math.floor(rng.next() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function createNativeSocialAccount(state, platformId) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone) return { ok: false, msg: 'Aplikasi media sosial hanya tersedia di smartphone.' };
  const normId = normSocialPlatformId(platformId);
  const res = createSocialAccount(state, normId);
  if (res.ok) {
    const meta = socialAppMeta(normId);
    pushPhoneNotification(state, {
      appId: meta.appId,
      modalType: meta.modalType,
      title: `Selamat datang di ${meta.label}!`,
      text: 'Akun barumu aktif dengan 120 pengikut awal.',
      tone: 'good'
    });
  }
  return res;
}

const SOCIAL_FAME_MILESTONES = [
  { followers: 10_000, fame: 6, label: '10rb pengikut' },
  { followers: 100_000, fame: 12, label: '100rb pengikut' },
  { followers: 500_000, fame: 16, label: '500rb pengikut' },
  { followers: 1_000_000, fame: 22, label: '1 juta pengikut' }
];

function applySocialFameMilestones(state, sm, totalFollowers, { isViral = false, gain = 0, isEndorse = false, platformLabel = 'Medsos', appId = 'x', modalType = 'phone_home' } = {}) {
  if (!Array.isArray(sm.claimedFameMilestones)) sm.claimedFameMilestones = [];
  let fameGain = 0;
  const milestonesHit = [];

  if (isViral) {
    fameGain += gain >= 5000 ? 12 : 8;
  } else if (isEndorse) {
    fameGain += totalFollowers >= 1_000_000 ? 6 : totalFollowers >= 100_000 ? 4 : totalFollowers >= 10_000 ? 2 : 1;
  }

  for (const ms of SOCIAL_FAME_MILESTONES) {
    if (totalFollowers >= ms.followers && !sm.claimedFameMilestones.includes(ms.followers)) {
      sm.claimedFameMilestones.push(ms.followers);
      fameGain += ms.fame;
      milestonesHit.push(ms.label);
      addLog(state, `Tonggak populer! Total pengikut media sosialku tembus ${ms.label} (+${ms.fame} Ketenaran).`, { tone: 'good' });
      pushPhoneNotification(state, {
        appId,
        modalType,
        title: `Milestone ${ms.label}!`,
        text: `Selamat! Popularitasmu di ${platformLabel} menembus ${ms.label} (+${ms.fame} Ketenaran).`,
        tone: 'good'
      });
    }
  }

  if (fameGain > 0) {
    applyStatDelta(state, { ketenaran: fameGain });
  }
  const eliteUnlockedNote = (state.char?.hidden?.ketenaran || 0) >= 65
    ? ' Popularitasmu kini cukup untuk membuka pintu Lingkar Elite!'
    : '';
  return { fameGain, milestonesHit, eliteUnlockedNote };
}

export function claimNativeSocialEndorse(state, platformId = 'x') {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone) return { ok: false, msg: 'Endorse hanya tersedia melalui smartphone.' };
  const net = requireInternet(state, access);
  if (!net.ok) return net;

  const normId = normSocialPlatformId(platformId);
  const meta = socialAppMeta(normId);
  const res = monetizeSocial(state);
  if (!res.ok) return res;

  const sm = syncSocialMediaState(state);
  const fameRes = applySocialFameMilestones(state, sm, sm.followers || 0, {
    isEndorse: true,
    platformLabel: meta.label,
    appId: meta.appId,
    modalType: meta.modalType
  });
  const rng = getRng(state);
  const captions = SOCIAL_CAPTIONS.x.endorse;
  const card = {
    id: makeUniqueId('post'),
    platformId: normId,
    platformLabel: meta.label,
    style: 'endorse',
    styleLabel: 'Promosi / Endorse',
    caption: rng.pick(captions),
    likes: rng.int(180, 1400) + Math.round((sm.followers || 0) * 0.04),
    reposts: rng.int(20, 240),
    gain: 0,
    outcome: 'endorse',
    outcomeLabel: 'Endorse Cair',
    comments: pickComments(rng, 'endorse', 2),
    age: state.char?.age || 0,
    year: currentYear(state)
  };
  sm.feed = [card, ...(sm.feed || [])].slice(0, 24);
  const accEndorse = (sm.accounts || []).find((a) => a.id === normId);
  if (accEndorse) {
    if (!Array.isArray(accEndorse.posts)) accEndorse.posts = [];
    accEndorse.posts.unshift({ id: card.id, year: card.year, style: card.style, outcome: card.outcome, likes: card.likes, caption: card.caption });
    if (accEndorse.posts.length > MAX_SOCIAL_POSTS) accEndorse.posts = accEndorse.posts.slice(0, MAX_SOCIAL_POSTS);
  }
  prunePhoneSaveBloat(state);
  pushPhoneNotification(state, {
    appId: meta.appId,
    modalType: meta.modalType,
    title: `Endorse ${meta.label} Cair!`,
    text: `${res.resultCard?.body || 'Pembayaran kerja sama konten telah masuk.'}${fameRes.fameGain > 0 ? ` (+${fameRes.fameGain} Ketenaran)` : ''}`,
    tone: 'good'
  });
  return {
    ...res,
    fameGain: fameRes.fameGain,
    milestonesHit: fameRes.milestonesHit,
    feedCard: card,
    msg: `${res.resultCard?.body || 'Endorse berhasil dicairkan!'}${fameRes.fameGain > 0 ? ` (+${fameRes.fameGain} Ketenaran)` : ''}${fameRes.eliteUnlockedNote}`
  };
}

export function publishNativeSocialPost(state, platformId, style = 'keseharian', opts = {}) {
  const access = getPhoneAccessStatus(state);
  if (!access.allowed) return { ok: false, msg: access.msg };
  if (!access.isSmartphone) return { ok: false, msg: 'Aplikasi media sosial hanya tersedia di smartphone.' };
  const net = requireInternet(state, access);
  if (!net.ok) return net;

  const normId = normSocialPlatformId(platformId);
  if (style === 'endorse') {
    return claimNativeSocialEndorse(state, normId);
  }

  const smPre = syncSocialMediaState(state);
  const accPre = smPre.accounts.find((a) => a.id === normId);
  if (!accPre) return { ok: false, msg: 'Buat akun terlebih dahulu di aplikasi ini.' };

  const res = postSocialContent(state, normId, style);
  if (!res.ok) return res;

  const sm = syncSocialMediaState(state);
  const acc = sm.accounts.find((a) => a.id === normId);
  const meta = socialAppMeta(normId);
  const rng = getRng(state);
  const year = currentYear(state);
  const forceOutcome = opts.forceOutcome || null;

  const styleInfo = TWT_POST_STYLES.find((t) => t.id === style);
  const styleLabel = styleInfo?.label || (style === 'vlog' ? (normId === 'tt' ? 'Video FYP' : 'Foto / Reels') : style === 'edukasi' ? 'Edukasi' : 'Opini / Hot Take');
  const capPool = SOCIAL_CAPTIONS[normId]?.[style] || SOCIAL_CAPTIONS[normId]?.edukasi || SOCIAL_CAPTIONS.x.keseharian;
  const caption = rng.pick(capPool);

  let outcome = 'normal';
  let outcomeLabel = 'Ramai Wajar';
  let commentKey = 'positive';
  let extraMsg = '';
  let finePaid = 0;

  if (forceOutcome) {
    outcome = forceOutcome;
  } else if (normId === 'x' && style === 'kontroversi') {
    const roll = rng.next();
    if (roll < 0.14) outcome = 'uu_ite';
    else if (roll < 0.28) outcome = 'doxxed';
    else if (roll < 0.50 || (res.gain || 0) < 0) outcome = 'cancel';
    else if ((res.gain || 0) >= 900) outcome = 'viral';
  } else if ((res.gain || 0) >= (normId === 'tt' ? 1100 : 900)) {
    outcome = 'viral';
  } else if ((res.gain || 0) < 0) {
    outcome = 'cancel';
  }

  let fameRes = { fameGain: 0, milestonesHit: [], eliteUnlockedNote: '' };
  if (outcome === 'viral' || outcome === 'normal') {
    fameRes = applySocialFameMilestones(state, sm, sm.followers || 0, {
      isViral: outcome === 'viral',
      gain: Math.max(0, res.gain || 0),
      platformLabel: meta.label,
      appId: meta.appId,
      modalType: meta.modalType
    });
  }

  if (outcome === 'viral') {
    outcomeLabel = 'Viral!';
    commentKey = 'viral';
    extraMsg = `Postinganmu di ${meta.label} viral! +${Math.max(0, res.gain || 0).toLocaleString('id-ID')} pengikut${fameRes.fameGain > 0 ? ` (+${fameRes.fameGain} Ketenaran)` : ''}.${fameRes.eliteUnlockedNote}`;
  } else if (outcome === 'cancel') {
    outcomeLabel = 'Kena Cancel';
    commentKey = 'cancel';
    const loss = forceOutcome ? Math.max(80, Math.round((acc?.followers || 200) * 0.15)) : 0;
    if (loss > 0 && acc) {
      acc.followers = Math.max(0, acc.followers - loss);
      sm.followers = Math.max(0, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));
    }
    applyStatDelta(state, { stres: 8, repKampung: -6, kebahagiaan: -4 });
    extraMsg = `Opini panasmu dihujat warganet dan kena cancel di ${meta.label}!`;
    addLog(state, `Cuitan kontroversialku di ${meta.label} viral negatif hingga terkena cancel warganet.`, { tone: 'bad' });
  } else if (outcome === 'doxxed') {
    outcomeLabel = 'Kena Doxxing!';
    commentKey = 'cancel';
    sm.doxxed = true;
    sm.doxxedUntilYear = year + 2;
    addLegalGrievance(state, {
      kind: 'pencemaran_nama',
      title: `Pencemaran Nama Baik & Doxxing (${meta.label})`,
      defendant: `Penyebar Data (${meta.label})`,
      maxPayout: eraCost(35000000, year)
    });
    applyStatDelta(state, { stres: 14, repKampung: -10, kebahagiaan: -8 });
    extraMsg = `WASPADA! Identitas pribadimu disebar (doxxed) selama 2 tahun akibat cuitan di ${meta.label}.`;
    addLog(state, `WASPADA! Akibat debat panas di ${meta.label}, data pribadiku mengalami doxxing selama 2 tahun.`, { tone: 'bad' });
  } else if (outcome === 'uu_ite') {
    outcomeLabel = 'Denda UU ITE';
    commentKey = 'uu_ite';
    sm.doxxed = true;
    sm.doxxedUntilYear = year + 2;
    const fineTarget = eraCost(rng.int(3500000, 12000000), year);
    const fin = ensureFinanceState(state);
    if ((fin.cash || 0) >= fineTarget) {
      spendMoney(state, 'Lainnya', 'Denda penyelesaian kasus UU ITE', fineTarget, { mandatory: true });
      finePaid = fineTarget;
    } else if ((fin.bankAccount?.balance || 0) >= fineTarget) {
      fin.bankAccount.balance = Math.max(0, Math.round(fin.bankAccount.balance - fineTarget));
      logPhoneTx(state, { channel: 'mbanking', kind: 'fine', desc: 'Denda kasus UU ITE', amount: fineTarget, dir: 'out' });
      finePaid = fineTarget;
    } else {
      const cashAvail = Math.max(0, Math.round(fin.cash || 0));
      if (cashAvail > 0) spendMoney(state, 'Lainnya', 'Sebagian denda UU ITE', cashAvail, { mandatory: true });
      const rem = fineTarget - cashAvail;
      fin.debt = Math.round((fin.debt || 0) + rem);
      finePaid = fineTarget;
    }
    state.char.skckClean = false;
    applyStatDelta(state, { stres: 20, repKampung: -14, kebahagiaan: -12 });
    extraMsg = `Cuitanmu dilaporkan melanggar UU ITE! Kena denda ${rp(finePaid)}, doxxing 2 th, & catatan SKCK tercoreng.`;
    addLog(state, `MASALAH HUKUM! Cuitanku di ${meta.label} berujung jerat UU ITE dengan denda ${rp(finePaid)} dan catatan SKCK kotor.`, { tone: 'bad' });
  } else {
    extraMsg = `Konten berhasil diunggah di ${meta.label} (+${Math.max(0, res.gain || 0).toLocaleString('id-ID')} pengikut${res.hasProGear ? ', bonus perangkat pro!' : ''}${fameRes.fameGain > 0 ? `, +${fameRes.fameGain} Ketenaran` : ''}).${fameRes.eliteUnlockedNote}`;
  }

  const baseLikes = Math.max(12, Math.round((Math.abs(res.gain || 80) * (outcome === 'viral' ? 3.2 : 1.4)) + ((acc?.followers || 0) * 0.03)));
  const card = {
    id: makeUniqueId('post'),
    platformId: normId,
    platformLabel: meta.label,
    style,
    styleLabel,
    caption,
    likes: outcome === 'uu_ite' ? Math.round(baseLikes * 0.6) : baseLikes,
    reposts: Math.max(3, Math.round(baseLikes * (outcome === 'viral' ? 0.35 : outcome === 'cancel' || outcome === 'doxxed' || outcome === 'uu_ite' ? 0.42 : 0.14))),
    gain: res.gain || 0,
    outcome,
    outcomeLabel,
    finePaid,
    comments: pickComments(rng, commentKey, 2),
    age: state.char?.age || 0,
    year
  };
  sm.feed = [card, ...(sm.feed || [])].slice(0, 24);
  if (acc) {
    if (!Array.isArray(acc.posts)) acc.posts = [];
    acc.posts.unshift({ id: card.id, year: card.year, style: card.style, outcome: card.outcome, likes: card.likes, caption: card.caption });
    if (acc.posts.length > MAX_SOCIAL_POSTS) acc.posts = acc.posts.slice(0, MAX_SOCIAL_POSTS);
  }
  prunePhoneSaveBloat(state);

  if (outcome !== 'normal') {
    pushPhoneNotification(state, {
      appId: meta.appId,
      modalType: meta.modalType,
      title: `${meta.label}: ${outcomeLabel}`,
      text: extraMsg,
      tone: outcome === 'viral' ? 'good' : 'bad'
    });
  }

  return {
    ok: true,
    outcome,
    outcomeLabel,
    finePaid,
    doxxed: Boolean(sm.doxxed),
    gain: res.gain,
    fameGain: fameRes.fameGain,
    milestonesHit: fameRes.milestonesHit,
    accFollowers: acc?.followers || 0,
    totalFollowers: sm.followers,
    hasProGear: Boolean(res.hasProGear),
    feedCard: card,
    msg: extraMsg
  };
}

// ===== SPRINT 5: DUAL-DEVICE "LAPTOP OS" ENGINE =====
const COMPUTER_ITEM_IDS = new Set([
  'lp_netbook', 'gd_laptop', 'lp_ultrabook', 'lp_gaming', 'pc_harian', 'pc_workstation'
]);

export function isLaptopOrPcPossession(pos) {
  if (!pos || typeof pos !== 'object') return false;
  const itemId = String(pos.itemId || pos.id || '').toLowerCase();
  if (itemId === 'gd_konsol') return false;
  if (COMPUTER_ITEM_IDS.has(itemId)) return true;
  if (pos.subCategory === 'laptop') return true;
  if (pos.subCategory === 'pc_gaming' && !/konsol|playstation|xbox|nintendo/i.test(String(pos.name || ''))) return true;
  return /\b(laptop|macbook|ultrabook|netbook|pc rakitan|pc workstation|komputer)\b/i.test(String(pos.name || ''));
}

export function getOwnedLaptopInfo(state) {
  const possessions = state?.finance?.possessions || [];
  const devices = possessions.filter((p) => isLaptopOrPcPossession(p));
  if (!devices.length) {
    return { owned: false, device: null, devices: [], perfScore: 0, deviceName: null };
  }
  const best = devices.slice().sort((a, b) => (Number(b.perfScore || 55) - Number(a.perfScore || 55)))[0];
  return {
    owned: true,
    device: best,
    devices,
    perfScore: Math.max(40, Math.round(Number(best.perfScore || 65))),
    deviceName: best.name || 'Laptop Pribadi'
  };
}

export function ensureLaptopState(state) {
  if (!state) return null;
  if (!state.laptop || typeof state.laptop !== 'object') {
    state.laptop = {
      coldWalletActive: false,
      coldWalletActivatedYear: null,
      securityScore: 35,
      emails: [],
      lastEmailYear: null,
      minefieldWins: 0,
      freelanceCountTotal: 0,
      darkOpsCountTotal: 0,
      wallpaper: 'aurora'
    };
  }
  const lp = state.laptop;
  if (state.phone?.laptop?.coldWalletActive && !lp.coldWalletActive) {
    lp.coldWalletActive = true;
    lp.securityScore = 100;
  }
  if (typeof lp.coldWalletActive !== 'boolean') lp.coldWalletActive = false;
  if (typeof lp.securityScore !== 'number' || !Number.isFinite(lp.securityScore)) {
    lp.securityScore = lp.coldWalletActive ? 100 : 35;
  }
  if (!Array.isArray(lp.emails)) lp.emails = [];
  if (typeof lp.minefieldWins !== 'number') lp.minefieldWins = 0;
  if (typeof lp.freelanceCountTotal !== 'number') lp.freelanceCountTotal = 0;
  if (typeof lp.darkOpsCountTotal !== 'number') lp.darkOpsCountTotal = 0;
  if (!lp.wallpaper) lp.wallpaper = 'aurora';
  if (state.phone && typeof state.phone === 'object') {
    state.phone.laptop = lp;
  }
  return lp;
}

export function getLaptopEmails(state) {
  const lp = ensureLaptopState(state);
  const year = currentYear(state);
  const age = state?.char?.age || 0;
  if (lp.lastEmailYear !== year || lp.emails.length === 0) {
    const fresh = [];
    if (age >= 15 && state.edu?.statusAktif && state.edu.statusAktif !== 'lulus') {
      fresh.push({
        id: `mail_beasiswa_${year}`,
        kind: 'beasiswa',
        sender: 'Portal Beasiswa Nusantara',
        subject: `Info Beasiswa & Magang Riset ${year}`,
        body: 'Pendaftaran beasiswa prestasi dan program pelatihan riset terbuka bulan ini. Baca panduan untuk meningkatkan wawasan & disiplin belajar.',
        rewardType: 'study',
        read: false,
        resolved: false
      });
    }
    if (state.career?.jobId) {
      fresh.push({
        id: `mail_hrd_${year}`,
        kind: 'hrd',
        sender: `HRD ${state.career.company || 'Perusahaan'}`,
        subject: 'Undangan Pelatihan Internal & Evaluasi KPI',
        body: 'Manajemen mengundangmu menyelesaikan modul evaluasi KPI daring via Laptop. Menyelesaikannya menaikkan performa kerja (+4%).',
        rewardType: 'work_perf',
        read: false,
        resolved: false
      });
    }
    if ((state.career?.businesses || []).length > 0) {
      const bz = state.career.businesses[0];
      fresh.push({
        id: `mail_biz_${year}`,
        kind: 'bisnis',
        sender: 'Ventura Capital Nusantara',
        subject: `Minat Kemitraan & Promosi untuk ${bz.name}`,
        body: `Investor melihat potensi pertumbuhan ${bz.name}. Kirim proposal digital via email untuk meraih suntikan dana promosi & +4 reputasi usaha.`,
        bizId: bz.id,
        rewardType: 'biz_promo',
        read: false,
        resolved: false
      });
    }
    fresh.push({
      id: `mail_proj_${year}`,
      kind: 'proyek',
      sender: 'Klien Remote Asia',
      subject: `Tawaran Proyek Kilat Digital (${year})`,
      body: 'Klien mencari kontributor remote untuk riset & dokumentasi produk digital. Terima lewat email untuk bonus honor cepat.',
      rewardType: 'quick_gig',
      amount: eraCost(age >= 18 ? 1600000 : 450000, year),
      read: false,
      resolved: false
    });
    const unresolvedOld = lp.emails.filter((m) => !m.resolved).slice(0, 2);
    lp.emails = [...fresh, ...unresolvedOld].slice(0, 8);
    lp.lastEmailYear = year;
  }
  return lp.emails;
}

export function resolveLaptopEmail(state, emailId, action = 'accept') {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Laptop OS tidak tersedia selama di penjara.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu belum memiliki Laptop atau PC.' };
  const lp = ensureLaptopState(state);
  const mail = lp.emails.find((m) => m.id === emailId);
  if (!mail) return { ok: false, msg: 'Email tidak ditemukan.' };
  if (mail.resolved) return { ok: false, msg: 'Email ini sudah ditindaklanjuti.' };

  mail.read = true;
  mail.resolved = true;
  if (action === 'archive') {
    return { ok: true, inline: true, msg: `Email "${mail.subject}" diarsipkan.` };
  }

  if (mail.rewardType === 'study') {
    applyStatDelta(state, { kecerdasan: 3, disiplin: 2 });
    addLog(state, `Aku membaca info beasiswa & riset lewat Email Laptop (+3 Cerdas, +2 Disiplin).`, { tone: 'good' });
    return { ok: true, inline: true, msg: 'Panduan beasiswa selesai dipelajari (+3 Cerdas, +2 Disiplin).' };
  }
  if (mail.rewardType === 'work_perf' && state.career?.jobId) {
    state.career.performance = clamp((state.career.performance || 65) + 4, 0, 100);
    applyStatDelta(state, { disiplin: 2 });
    addLog(state, `Aku menuntaskan evaluasi KPI daring dari HRD lewat Laptop (+4% Performa Kerja).`, { tone: 'good' });
    return { ok: true, inline: true, msg: `Evaluasi HRD selesai! Performa kerja naik ke ${state.career.performance}%.` };
  }
  if (mail.rewardType === 'biz_promo') {
    const bz = (state.career?.businesses || []).find((b) => b.id === mail.bizId) || state.career?.businesses?.[0];
    if (bz) {
      const grant = eraCost(3500000, currentYear(state));
      bz.cashBox = Math.round((bz.cashBox || 0) + grant);
      bz.reputation = clamp((bz.reputation || 55) + 4, 0, 100);
      addLog(state, `Proposal digital untuk ${bz.name} disetujui mitra! Dana promosi ${rp(grant)} masuk kas usaha (+4 Reputasi).`, { tone: 'good' });
      return { ok: true, inline: true, msg: `Mitra setuju! +${rp(grant)} ke kas ${bz.name} & +4 Reputasi.` };
    }
  }
  const honor = Math.max(150000, Math.round(mail.amount || eraCost(1200000, currentYear(state))));
  addIncome(state, 'Kerja Sampingan', `Proyek email remote: ${mail.subject}`, honor);
  applyStatDelta(state, { stres: 2, kecerdasan: 1 });
  addLog(state, `Aku menyelesaikan proyek kilat dari Email Laptop dan menerima honor ${rp(honor)}.`, { tone: 'good' });
  return { ok: true, inline: true, earned: honor, msg: `Honor proyek email ${rp(honor)} masuk kas!` };
}

function readLaptopTalentScore(t) {
  if (t && typeof t === 'object') {
    const pot = Number(t.potential);
    const sk = Number(t.skill);
    if (Number.isFinite(pot) && Number.isFinite(sk)) return Math.round(pot * 0.5 + sk * 0.5);
    if (Number.isFinite(sk)) return sk;
    if (Number.isFinite(pot)) return pot;
    return 50;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : 50;
}

export function computeLaptopFreelanceSynergy(state, proj) {
  const talents = state?.char?.talents || {};
  const skills = state?.char?.skills || {};
  const logika = readLaptopTalentScore(talents.logika);
  const keteramp = readLaptopTalentScore(talents.keterampilan);
  const seni = readLaptopTalentScore(talents.seni);
  const bahasa = readLaptopTalentScore(talents.bahasa);

  const primaryTalent = proj?.skillFocus === 'kreativitas'
    ? Math.max(seni, keteramp, Math.round((seni + bahasa) / 2))
    : Math.max(logika, keteramp, Math.round((logika + keteramp) / 2));

  const safeMax = (obj) => {
    if (!obj || typeof obj !== 'object') return 0;
    let m = 0;
    for (const v of Object.values(obj)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > m) m = n;
    }
    return m;
  };
  const langMax = Math.max(safeMax(skills.languages), safeMax(state?.char?.languages));
  const instMax = safeMax(skills.instruments);
  const cookMax = safeMax(skills.cooking);
  const relevantSkill = proj?.skillFocus === 'kreativitas'
    ? Math.max(langMax, instMax, cookMax)
    : langMax;

  // Pengali bayaran dari bakat genetik, skill, & reputasi freelance lintas perangkat
  const flRep = clamp(Number(state?.career?.freelanceReputation || 0), 0, 100);
  const repBonus = Math.min(0.28, (flRep / 100) * 0.28);
  const talentBonus = Math.max(-0.08, (primaryTalent - 50) * 0.0055);
  const skillBonus = Math.min(0.20, (relevantSkill / 100) * 0.20);
  const mult = Math.round(clamp((1 + talentBonus + skillBonus + repBonus) * 100, 90, 176)) / 100;
  const successPct = clamp(Math.round(74 + (primaryTalent - 50) * 0.32 + (relevantSkill * 0.16) + Math.min(10, flRep / 10)), 60, 99);

  const labelParts = [];
  if (talentBonus + skillBonus > 0.02) {
    labelParts.push(talentBonus + skillBonus >= 0.18 ? `Bakat & Skill +${Math.round((talentBonus + skillBonus) * 100)}%` : `Sinergi +${Math.round((talentBonus + skillBonus) * 100)}%`);
  }
  if (repBonus > 0.01) {
    labelParts.push(`Reputasi Freelance +${Math.round(repBonus * 100)}%`);
  }
  const label = labelParts.join(' · ');
  return { mult, successPct, primaryTalent, relevantSkill, freelanceReputation: flRep, label };
}

export function runLaptopFreelanceProject(state, projectId, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Laptop OS tidak tersedia selama di penjara.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu harus memiliki Laptop atau PC terlebih dahulu.' };
  if (!state.phone?.internetActive) {
    return {
      ok: false,
      needInternet: true,
      msg: 'Butuh koneksi internet aktif untuk proyek/operasi online di Laptop.'
    };
  }
  const proj = LAPTOP_FREELANCE_PROJECTS.find((p) => p.id === projectId);
  if (!proj) return { ok: false, msg: 'Proyek freelance tidak ditemukan.' };
  const age = state.char?.age || 0;
  if (age < proj.minAge) return { ok: false, msg: `Minimal usia ${proj.minAge} tahun untuk mengambil proyek ini.` };

  const intel = Number(state.char?.stats?.kecerdasan || 50);
  if (intel < proj.minIntel) {
    return { ok: false, msg: `Butuh Kecerdasan minimal ${proj.minIntel} untuk proyek ini (saat ini ${intel}).` };
  }
  const flRep = clamp(Number(state.career?.freelanceReputation || 0), 0, 100);
  if ((proj.minRep || 0) > 0 && flRep < proj.minRep) {
    return { ok: false, msg: `Butuh Reputasi Freelance minimal ${proj.minRep} untuk proyek tier ${proj.tier || 'lanjut'} (saat ini ${flRep}).` };
  }
  const logikaScore = readLaptopTalentScore(state.char?.talents?.logika);
  if ((proj.minLogic || 0) > 0 && logikaScore < proj.minLogic) {
    return { ok: false, msg: `Butuh bakat Logika minimal ${proj.minLogic} untuk proyek ini (saat ini ${logikaScore}).` };
  }
  const skillScore = readLaptopTalentScore(state.char?.talents?.keterampilan);
  if ((proj.minSkill || 0) > 0 && skillScore < proj.minSkill) {
    return { ok: false, msg: `Butuh bakat Keterampilan minimal ${proj.minSkill} untuk proyek ini (saat ini ${skillScore}).` };
  }

  const q = getQuotaBucket(state);
  if ((q.laptopFreelance || 0) >= 3) {
    return { ok: false, msg: 'Kuota proyek freelance Laptop tahun ini sudah penuh (maks 3×/tahun).' };
  }
  q.laptopFreelance = (q.laptopFreelance || 0) + 1;

  const year = currentYear(state);
  const lp = ensureLaptopState(state);
  const kreativitas = Number(state.char?.hidden?.kreativitas || 50);
  const disiplin = Number(state.char?.hidden?.disiplin || 50);
  const skillVal = proj.skillFocus === 'kreativitas' ? kreativitas : intel;
  const skillMult = 0.85 + (skillVal / 100) * 0.55 + (disiplin / 250);
  const deviceMult = 0.85 + (own.perfScore / 220);
  const syn = computeLaptopFreelanceSynergy(state, proj);
  const rng = getRng(state);
  const roll = typeof opts.forcedRoll === 'number' ? opts.forcedRoll : rng.int(1, 100);
  const succeeded = opts.forceSuccess === true || roll <= syn.successPct;

  if (!succeeded) {
    const partial = eraCost(Math.round(proj.basePay * 0.35), year);
    addIncome(state, 'Kerja Sampingan', `Uang muka revisi freelance: ${proj.title}`, partial);
    applyStatDelta(state, { stres: Math.max(2, proj.stress + 2), kecerdasan: 1 });
    addLog(state, `Proyek "${proj.title}" melewati banyak revisi klien (Peluang sukses ${syn.successPct}%). Aku hanya mengantongi uang muka ${rp(partial)}.`, { tone: 'warn' });
    return {
      ok: true,
      inline: true,
      succeeded: false,
      payout: partial,
      talentSkillMult: syn.mult,
      successPct: syn.successPct,
      freelanceReputation: syn.freelanceReputation,
      synergyLabel: syn.label,
      msg: `Banyak revisi! Hanya dapat uang muka ${rp(partial)} (peluang ${syn.successPct}%).`
    };
  }

  const payout = eraCost(Math.round(proj.basePay * skillMult * deviceMult * syn.mult), year);

  addIncome(state, 'Kerja Sampingan', `Freelance Laptop: ${proj.title}`, payout);
  applyStatDelta(state, { kecerdasan: 2, stres: proj.stress, kebahagiaan: 3 });
  lp.freelanceCountTotal += 1;
  if (state.career && typeof state.career === 'object') {
    state.career.freelanceReputation = clamp(Number(state.career.freelanceReputation || 0) + 6, 0, 100);
  }
  const newRep = state.career?.freelanceReputation ?? syn.freelanceReputation;
  const synNote = syn.label ? ` (${syn.label})` : '';
  addLog(state, `Aku menuntaskan proyek "${proj.title}" lewat ${own.deviceName} dan dibayar ${rp(payout)}${synNote} · Reputasi Freelance: ${newRep}/100!`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    succeeded: true,
    payout,
    talentSkillMult: syn.mult,
    successPct: syn.successPct,
    freelanceReputation: newRep,
    synergyLabel: syn.label,
    msg: `Proyek selesai! Bayaran ${rp(payout)}${synNote} masuk kas (+2 Cerdas · Reputasi Freelance ${newRep}/100).`,
    resultCard: {
      title: 'Proyek Freelance Selesai!',
      body: `Klien puas dengan hasil "${proj.title}" di ${own.deviceName}. Honor ${rp(payout)}${synNote} masuk kasmu. Reputasi Freelance: ${newRep}/100.`,
      barLabel: 'Reputasi Freelance',
      barValue: newRep
    }
  };
}

export function activateColdWalletSecurity(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Laptop OS tidak tersedia selama di penjara.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu harus memiliki Laptop atau PC untuk mengatur Dompet Dingin.' };
  const lp = ensureLaptopState(state);
  if (lp.coldWalletActive) {
    return { ok: false, msg: 'Proteksi Dompet Dingin & 2FA sudah aktif melindungi seluruh aset digitalmu.' };
  }
  const year = currentYear(state);
  const cost = eraCost(750000, year);
  const sp = spendLiquidMoney(state, 'Lainnya', 'Aktivasi Hardware Cold Wallet & Firewall Laptop OS', cost, { mandatory: false });
  if (!sp?.ok) return sp || { ok: false, msg: `Dana tunai/bank tidak cukup untuk Dompet Dingin (${rp(cost)}).` };

  lp.coldWalletActive = true;
  lp.coldWalletActivatedYear = year;
  lp.securityScore = 100;
  const p = ensurePhoneState(state);
  if (p) p.laptop = lp;
  applyStatDelta(state, { stres: -4, disiplin: 3 });
  addLog(state, `Aku mengaktifkan Dompet Dingin (Cold Wallet) & Firewall 2FA di ${own.deviceName} (${rp(cost)}). Aset kripto, bank, & data kini kebal dari peretasan bursa & penipuan .apk!`, { tone: 'good' });
  return {
    ok: true,
    coldWalletActive: true,
    msg: `Dompet Dingin aktif (${rp(cost)})! Saldo & kriptomu kini terlindungi dari peretasan bursa & scam .apk.`,
    resultCard: {
      title: 'Dompet Dingin Aktif!',
      ribbonTone: 'mint',
      body: `Perangkat keamanan 2FA & Cold Wallet terpasang di ${own.deviceName}. Aset kripto kini kebal peretasan bursa & penipuan .apk otomatis dicegat!`,
      barLabel: 'Keamanan Aset',
      barValue: 100
    }
  };
}

export function runLaptopShredder(state, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Laptop OS tidak tersedia selama di penjara.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu harus memiliki Laptop atau PC.' };

  const uw = state.underworld;
  const heatBefore = Math.max(0, Math.round(Number(uw?.heat || 0)));
  if (!uw || heatBefore <= 0) {
    return { ok: false, msg: 'Tidak ada jejak digital / Heat aparat yang perlu dihapus saat ini.' };
  }

  const q = getQuotaBucket(state);
  if ((q.laptopShredder || 0) >= 1) {
    return { ok: false, msg: 'Shredder (Hapus Jejak) sudah digunakan tahun ini (maks 1×/tahun).' };
  }
  q.laptopShredder = (q.laptopShredder || 0) + 1;

  const rng = getRng(state);
  const logika = readLaptopTalentScore(state.char?.talents?.logika);
  const intel = Number(state.char?.stats?.kecerdasan || 50);
  const failChance = clamp(0.14 - ((logika - 50) * 0.0016 + (intel - 50) * 0.0008), 0.04, 0.16);
  const failed = opts.forceFail === true || (opts.forceSuccess !== true && rng.chance(failChance));

  if (failed) {
    const heatAfter = clamp(heatBefore + 2, 0, 100);
    uw.heat = heatAfter;
    applyStatDelta(state, { stres: 4 });
    addLog(state, `Aku menjalankan Shredder di ${own.deviceName}, namun sisa metadata sempat memicu alarm ringan (+2% Heat, kini ${heatAfter}%).`, { tone: 'warn' });
    return {
      ok: true,
      inline: true,
      success: false,
      cost: 0,
      heatBefore,
      heatAfter,
      heatReduced: 0,
      logika,
      msg: `Pembersihan kurang sempurna! Sisa log memicu +2% Heat (kini ${heatAfter}%) & +4 Stres.`
    };
  }

  const minDrop = logika >= 75 ? 11 : logika >= 60 ? 9 : 8;
  const rawDrop = typeof opts.forcedDrop === 'number'
    ? clamp(Math.round(opts.forcedDrop), 8, 16)
    : rng.int(minDrop, 16);
  const heatAfter = Math.max(0, heatBefore - rawDrop);
  const heatReduced = heatBefore - heatAfter;
  uw.heat = heatAfter;
  applyStatDelta(state, { stres: -2 });
  addLog(state, `Aku menjalankan Penghancur Bukti (Shredder) di ${own.deviceName} dan menghapus jejak digital (-${heatReduced}% Heat, kini ${heatAfter}%).`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    success: true,
    cost: 0,
    heatBefore,
    heatAfter,
    heatReduced,
    rawDrop,
    logika,
    msg: `Jejak digital berhasil dihancurkan! Heat aparat turun -${heatReduced}% (kini ${heatAfter}%) tanpa biaya.`
  };
}

export function runLaptopDarkwebOp(state, opId, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu harus memiliki Laptop atau PC.' };
  if (!state.phone?.internetActive) {
    return {
      ok: false,
      needInternet: true,
      msg: 'Butuh koneksi internet aktif untuk proyek/operasi online di Laptop.'
    };
  }
  const op = LAPTOP_DARKWEB_OPS.find((o) => o.id === opId);
  if (!op) return { ok: false, msg: 'Operasi dunia bawah tidak dikenal.' };
  if ((state.char?.age || 0) < op.minAge) return { ok: false, msg: `Akses Retas / Info Gelap hanya untuk usia ${op.minAge}+ tahun.` };

  const q = getQuotaBucket(state);
  if ((q.laptopDarkOp || 0) >= 2) {
    return { ok: false, msg: 'Terlalu berisiko melancarkan operasi gelap lagi tahun ini (maks 2×/tahun).' };
  }
  q.laptopDarkOp = (q.laptopDarkOp || 0) + 1;

  const rng = getRng(state);
  const year = currentYear(state);
  const lp = ensureLaptopState(state);
  const intel = Number(state.char?.stats?.kecerdasan || 50);
  const coldBonus = lp.coldWalletActive ? 0.05 : 0;
  const puzzleWon = Boolean(opts?.puzzleWon);
  const puzzleBonus = puzzleWon ? 0.15 : 0;
  const baseRisk = Math.max(0.10, op.risk - (intel - 50) * 0.002 - coldBonus);
  const effRisk = puzzleWon ? Math.max(0.05, baseRisk - puzzleBonus) : baseRisk;

  const caught = typeof opts?.forcedCaught === 'boolean'
    ? opts.forcedCaught
    : (typeof opts?.forcedRoll === 'number' ? opts.forcedRoll < effRisk : rng.chance(effRisk));

  if (caught) {
    applyPrisonConsequences(state, op.prisonYears, `kejahatan siber (${op.title})`);
    applyStatDelta(state, { integritas: op.integrityLoss, kebahagiaan: -20, repKeluarga: -18, repKampung: -20, stres: 22 });
    addLog(state, `TERBONGKAR! Jejak digitalku pada "${op.title}" dilacak aparat siber. Aku divonis ${op.prisonYears} tahun penjara & SKCK kotor permanen!`, { tone: 'bad' });
    return {
      ok: true,
      caught: true,
      puzzleWon,
      effRisk,
      prisonYears: op.prisonYears,
      msg: `Tertangkap unit siber! Divonis ${op.prisonYears} tahun penjara.`,
      resultCard: {
        title: 'Tertangkap Unit Siber!',
        ribbonTone: 'red',
        body: `Alamat IP-mu terlacak saat menjalankan "${op.title}". Kamu divonis ${op.prisonYears} tahun penjara & SKCK kotor!`,
        barLabel: 'Integritas',
        barValue: state.char.hidden.integritas
      }
    };
  }

  const lootMult = (0.9 + (own.perfScore / 250)) * (puzzleWon ? 1.15 : 1);
  const loot = eraCost(Math.round(op.lootBase * lootMult), year);
  addIncome(state, 'Lainnya', `Hasil operasi gelap: ${op.title}`, loot);
  applyStatDelta(state, { integritas: op.integrityLoss, keimanan: -6, stres: 9 });
  lp.darkOpsCountTotal += 1;

  let tipNote = '';
  if (op.id === 'dw_insider_leak') {
    const m = ensureMarketState(state);
    const newsItem = (m.marketNews || [])[0];
    if (newsItem) tipNote = ` Bocoran pasar: ${newsItem.headline}`;
  }
  const bypassNote = puzzleWon ? ' (Bypass Hex sukses: +15% peluang & bonus hasil!)' : '';
  addLog(state, `Operasi bawah tanah "${op.title}" lolos tanpa terdeteksi (+${rp(loot)}, integritas turun).${bypassNote}${tipNote}`, { tone: 'twist' });
  return {
    ok: true,
    caught: false,
    puzzleWon,
    effRisk,
    loot,
    msg: `Lolos! Mengantongi ${rp(loot)} dari dunia bawah.${bypassNote}${tipNote}`,
    resultCard: {
      title: 'Operasi Gelap Berhasil',
      ribbonTone: 'amber',
      body: `Kamu berhasil mengantongi ${rp(loot)} dari "${op.title}" tanpa terlacak, namun integritas merosot.${bypassNote}${tipNote}`,
      barLabel: 'Integritas',
      barValue: state.char.hidden.integritas
    }
  };
}

export function completeLaptopMinefield(state, arg = { won: true, cellsCleared: 12 }) {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Laptop OS tidak tersedia selama di penjara.' };
  const own = getOwnedLaptopInfo(state);
  if (!own.owned) return { ok: false, msg: 'Kamu belum memiliki Laptop atau PC.' };
  const won = typeof arg === 'boolean' ? arg : (arg?.won !== false);
  const cellsCleared = typeof arg === 'object' && arg !== null ? (Number(arg.cellsCleared) || 12) : 12;
  const q = getQuotaBucket(state);
  if ((q.laptopMinefield || 0) >= 2) {
    return {
      ok: true,
      inline: true,
      won,
      rewardCapped: true,
      stressDrop: 0,
      intelGain: 0,
      happyGain: 0,
      msg: 'Sesi Minefield selesai! (Bonus stat maks 2×/tahun sudah tercapai; tetap bisa main santai).'
    };
  }
  q.laptopMinefield = (q.laptopMinefield || 0) + 1;

  const lp = ensureLaptopState(state);
  const stressDrop = won ? -9 : -4;
  const intelGain = won ? 3 : (cellsCleared >= 10 ? 1 : 0);
  const happyGain = won ? 5 : 1;
  if (won) lp.minefieldWins += 1;

  applyStatDelta(state, { stres: stressDrop, kecerdasan: intelGain, kebahagiaan: happyGain });
  addLog(state, won
    ? `Aku menamatkan papan Minefield di Laptop OS! Pikiran terasa lebih rileks (${stressDrop} Stres, +${intelGain} Cerdas).`
    : `Aku bermain santai Minefield di Laptop OS (${stressDrop} Stres).`, { tone: 'good' });
  return {
    ok: true,
    inline: true,
    won,
    rewardCapped: false,
    stressDrop,
    intelGain,
    happyGain,
    msg: won
      ? `Menang Minefield! ${stressDrop} Stres, +${intelGain} Cerdas, +${happyGain} Bahagia.`
      : `Sesi Minefield selesai (${stressDrop} Stres${intelGain ? `, +${intelGain} Cerdas` : ''}).`
  };
}



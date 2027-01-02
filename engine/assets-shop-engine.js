import {
  SHOP_STORES, AUCTION_CATALOG, PREMIUM_ASSETS_CATALOG,
  VIP_PERKS_CATALOG, RECIPES_CATALOG, SOCIAL_PLATFORMS,
  LEGACY_PHONE_ALIASES, isPhonePossession, resolvePhoneMeta,
  KPR_SCHEMES, PROPERTY_UPGRADES_CATALOG, LAND_BUILD_PLANS,
  RENTAL_HOME_CATALOG, RENT_PRICING_STRATEGIES
} from '../data/assets-shop-data.js?v=v45';
import { eraCost, rp } from '../data/eras.js?v=v45';
import { clamp, clampFloat, getRng } from './rng.js?v=v45';
import { addLog, setStage } from './journal.js?v=v45';
import { currentYear, getQuotaCount, bumpQuota, applyStatDelta, isInPrison, addIllness } from './rules.js?v=v45';
import { processPayment } from './funding.js?v=v45';
import { addIncome, spendMoney, getLiquidFunds, spendLiquidMoney } from './finance-engine.js?v=v45';
import { ensureCreditState, canApproveOfficialCredit, createInstallmentLoan } from './credit-pinjol-engine.js?v=v45';
import { markActivityDone } from './lifestyle-decay.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { getCity } from '../data/eras.js?v=v45';
import { canApplyFlpp, syncSocialMediaState } from './wni-adult-engine.js?v=v45';
import { switchPhoneDevice } from './license-engine.js?v=v45';
import { evaluateSmartGiftMatch, formatGiftTraitReaction } from './relationship-engine.js?v=v45';

const LOCAL_PHONE_TIER_RANK = { flagship: 5, midrange: 4, smartphone: 4, entry: 3, qwerty: 2, jadul: 1, none: 0 };

function ensurePhoneFields(state) {
  if (!state.phone || typeof state.phone !== 'object') state.phone = {};
  const p = state.phone;
  if (typeof p.eWalletBalance !== 'number' || Number.isNaN(p.eWalletBalance)) p.eWalletBalance = 0;
  if (!Array.isArray(p.pendingOrders)) p.pendingOrders = [];
  if (!Array.isArray(p.messages)) p.messages = [];
  if (!Array.isArray(p.bankTxLog)) p.bankTxLog = [];
  if (!Array.isArray(p.notifications)) p.notifications = [];
  if (typeof p.unreadMessages !== 'number') p.unreadMessages = 0;
  if (typeof p.internetActive !== 'boolean') p.internetActive = false;
  if (typeof p.scamClickedThisYear !== 'boolean') p.scamClickedThisYear = false;
  if (typeof p.foodOrdersThisYear !== 'number') p.foodOrdersThisYear = 0;
  if (typeof p.ojolEarningsThisYear !== 'number') p.ojolEarningsThisYear = 0;
  if (!p.wallpaper) p.wallpaper = 'sky';
  if (typeof p.skipLockscreen !== 'boolean') p.skipLockscreen = false;
  return p;
}

function initOrSyncPhoneObj(state, pos, phMeta) {
  const p = ensurePhoneFields(state);
  const meta = phMeta || resolvePhoneMeta(pos);
  p.owned = true;
  p.activePhoneId = pos.id;
  p.brand = meta?.brand || pos.brand || 'Android';
  p.tier = meta?.phoneTier || pos.phoneTier || 'entry';
  p.os = meta?.phoneOs || pos.phoneOs || 'android';
  p.deviceName = pos.name || meta?.name || 'Smartphone';
  p.cameraScore = meta?.cameraScore ?? pos.cameraScore ?? 0;
  p.perfScore = meta?.perfScore ?? pos.perfScore ?? 0;
}

function resyncPhoneAfterRemoval(state, removedItem) {
  if (!removedItem || !isPhonePossession(removedItem)) return;
  const p = ensurePhoneFields(state);
  p._recoveredGhostPhone = true;
  const remaining = (state.finance?.possessions || [])
    .filter((x) => isPhonePossession(x))
    .map((x) => ({ pos: x, meta: resolvePhoneMeta(x) }))
    .filter((x) => Boolean(x.meta));
  if (!remaining.length) {
    Object.assign(p, {
      owned: false,
      activePhoneId: null,
      brand: null,
      tier: 'none',
      os: 'none',
      deviceName: null,
      cameraScore: 0,
      perfScore: 0
    });
    return;
  }
  const activeMatch = remaining.find((x) => x.pos.id === p.activePhoneId);
  const next = activeMatch || remaining.sort((a, b) => (LOCAL_PHONE_TIER_RANK[b.meta.phoneTier] || 0) - (LOCAL_PHONE_TIER_RANK[a.meta.phoneTier] || 0))[0];
  initOrSyncPhoneObj(state, next.pos, next.meta);
}

export function getStoreById(storeId) {
  return SHOP_STORES.find((s) => s.id === storeId) || null;
}

export function getShopItem(storeId, itemId) {
  const store = getStoreById(storeId);
  if (!store) return null;
  let item = (store.items || []).find((i) => i.id === itemId);
  if (!item && storeId === 'toko_elektronik' && LEGACY_PHONE_ALIASES[itemId]) {
    item = LEGACY_PHONE_ALIASES[itemId];
  }
  return item ? { store, item } : null;
}

export function getInstallmentPreview(item, year, storeType, opts = {}) {
  const fullPrice = eraCost(item.price, year);
  if (storeType === 'property') {
    if (item.isLand || (item.dp && item.dp >= item.price)) return null;
    const requestedScheme = opts.useFlpp ? 'flpp' : (opts.kprScheme || 'konvensional');
    const schemeKey = (requestedScheme === 'flpp' && item.id === 'rumah_kpr')
      ? 'flpp'
      : requestedScheme === 'syariah'
        ? 'syariah'
        : 'konvensional';
    if (schemeKey === 'flpp') {
      const dp = Math.round(fullPrice * 0.05);
      const principal = Math.max(0, fullPrice - dp);
      const tenorYears = clamp(Number(opts.tenorYears) || 20, 5, 20);
      const rate = 0.05;
      const annualInstallment = Math.round((principal * (1 + rate * Math.min(2, tenorYears * 0.45))) / tenorYears);
      return { kind: 'kpr', kindLabel: 'KPR Subsidi FLPP', kprScheme: 'flpp', isFlpp: true, flatMargin: true, dp, principal, tenorYears, rate, annualInstallment };
    }
    if (schemeKey === 'syariah') {
      const dpRatio = opts.dpRatio ? clampFloat(Number(opts.dpRatio), 0.15, 0.5) : 0.2;
      const dp = Math.round(fullPrice * dpRatio);
      const principal = Math.max(0, fullPrice - dp);
      const tenorYears = clamp(Number(opts.tenorYears) || 10, 5, 15);
      const rate = 0.075;
      const annualInstallment = Math.round((principal * (1 + rate * Math.min(1.6, tenorYears * 0.38))) / tenorYears);
      return { kind: 'kpr', kindLabel: 'KPR Syariah', kprScheme: 'syariah', isFlpp: false, flatMargin: true, dp, principal, tenorYears, rate, annualInstallment };
    }
    const dp = opts.dpRatio
      ? Math.round(fullPrice * clampFloat(Number(opts.dpRatio), 0.15, 0.5))
      : eraCost(item.dp || Math.round(item.price * 0.2), year);
    const principal = Math.max(0, fullPrice - dp);
    const tenorYears = opts.tenorYears ? clamp(Number(opts.tenorYears), 5, 20) : 10;
    const rate = 0.09;
    const annualInstallment = Math.round((principal * (1 + rate * Math.min(2, tenorYears * 0.45))) / tenorYears);
    return { kind: 'kpr', kindLabel: 'KPR Bank', kprScheme: 'konvensional', isFlpp: false, flatMargin: false, dp, principal, tenorYears, rate, annualInstallment };
  }
  if (!item.allowInstallment) return null;
  const kind = item.creditKind || 'paylater';
  const dp = Math.round(fullPrice * (item.dpRatio || 0.2));
  const principal = Math.max(0, fullPrice - dp);
  const tenorYears = item.tenorYears || (kind === 'leasing' ? 3 : 1);
  const rate = kind === 'leasing' ? 0.14 : 0.22;
  const annualInstallment = Math.round((principal * (1 + rate * Math.min(2, tenorYears * 0.45))) / tenorYears);
  return {
    kind,
    kindLabel: kind === 'leasing' ? 'Leasing Resmi' : 'PayLater OJK',
    dp,
    principal,
    tenorYears,
    rate,
    annualInstallment
  };
}

// ===== 1. BELANJA BARANG (TUNAI & CICILAN) =====
export function buyShopItem(state, storeId, itemId, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const found = getShopItem(storeId, itemId);
  if (!found) return { ok: false, msg: 'Barang tidak ditemukan di toko.' };
  const { store, item } = found;
  const age = state.char.age;
  const year = currentYear(state);

  if (age < 6) return { ok: false, msg: 'Belanja barang baru terbuka mulai usia 6 tahun.' };
  const minAge = item.minAge ?? (store.itemType === 'property' ? 18 : 6);
  if (age < minAge) return { ok: false, msg: `${item.name} baru bisa dibeli mulai usia ${minAge}+ tahun.` };

  const payMode = opts.payMode === 'installment' ? 'installment' : 'cash';
  const useFlpp = Boolean((opts.useFlpp || opts.kprScheme === 'flpp') && store.itemType === 'property' && item.id === 'rumah_kpr');
  const fullPrice = eraCost(item.price, year);
  let plan = payMode === 'installment'
    ? getInstallmentPreview(item, year, store.itemType, {
      kprScheme: opts.kprScheme,
      useFlpp,
      dpRatio: opts.dpRatio,
      tenorYears: opts.tenorYears
    })
    : null;

  // Pre-validate recipe unlock BEFORE charging money
  if (item.unlocksRecipe) {
    const locked = RECIPES_CATALOG.filter((r) => !fin.cookbook.includes(r.id));
    if (!locked.length) {
      return { ok: false, msg: 'Semua resep di Buku Resep Nusantara sudah kamu miliki!' };
    }
  }

  if (useFlpp && payMode === 'installment') {
    if (state.char.country && state.char.country !== 'Indonesia') {
      return { ok: false, msg: 'KPR Subsidi FLPP hanya tersedia untuk WNI yang berdomisili di Indonesia.' };
    }
    const cityObj = getCity(state.char.cityId);
    const flppCheck = canApplyFlpp(state, cityObj?.region || 'Jawa');
    if (!flppCheck.ok) {
      return { ok: false, msg: flppCheck.reason };
    }
    plan = getInstallmentPreview(item, year, store.itemType, { kprScheme: 'flpp', useFlpp: true, tenorYears: opts.tenorYears || 20 });
  }

  if (payMode === 'installment') {
    if (!plan) return { ok: false, msg: `${item.name} hanya bisa dibeli secara tunai.` };
    const estAnnualInst = Math.max(100000, Math.round((plan.principal * (1 + plan.rate * Math.min(2, plan.tenorYears * 0.45))) / Math.max(1, plan.tenorYears)));
    const check = canApproveOfficialCredit(state, 3, {
      kind: plan.kind,
      newAnnualInstallment: estAnnualInst,
      newPrincipal: plan.principal
    });
    if (!check.ok) {
      addLog(state, `Pengajuan cicilan (${plan.kindLabel}) untuk ${item.name} ditolak SLIK OJK / syarat kredit!`, {
        tone: 'warn',
        originSummary: 'Syarat KTP, rekening bank, atau SLIK OJK memblokir cicilan resmi'
      });
      return { ok: false, msg: check.reason };
    }
    const cat = store.itemType === 'property' ? 'Properti dan KPR' : store.itemType === 'vehicle' ? 'Kendaraan' : 'Lainnya';
    const spDp = spendLiquidMoney(state, cat, `DP ${plan.kindLabel} ${item.name}`, plan.dp, { mandatory: false, paymentMethod: opts.paymentMethod || null });
    if (!spDp.ok) return spDp;
  } else {
    // Pembelian tunai mengikuti aturan umur 6-16 (bisa ortu/patungan/sendiri) vs 17+ (uang sendiri lintas saldo)
    if (age >= 17) {
      const cat = store.itemType === 'property' ? 'Properti dan KPR' : store.itemType === 'vehicle' ? 'Kendaraan' : 'Lainnya';
      const spCash = spendLiquidMoney(state, cat, `Beli tunai ${item.name}`, fullPrice, { mandatory: false, paymentMethod: opts.paymentMethod || null });
      if (!spCash.ok) return spCash;
    } else {
      const pay = processPayment(state, fullPrice, opts.fundingMode || 'self', opts.selfAmount, `Beli ${item.name}`);
      if (!pay.ok) {
        if (pay.parentRefusal) {
          pay.parentRefusal._onDefyConfirm = () => buyShopItem(state, storeId, itemId, {
            ...opts,
            payMode: 'cash',
            fundingMode: 'defy_self'
          });
        }
        addLog(state, `Aku ingin membeli ${item.name}, tetapi ${pay.msg.toLowerCase()}`, { tone: 'warn' });
        return pay;
      }
    }
  }

  let createdAssetId = null;
  let extraBody = '';

  if (store.itemType === 'vehicle') {
    const veh = {
      id: `v_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      itemId: item.id,
      name: item.name,
      type: item.type || 'motor',
      vehicleClass: item.vehicleClass || item.type || 'motor',
      reqSim: item.reqSim ?? null,
      value: fullPrice,
      upkeep: eraCost(item.upkeep || 500000, year),
      condition: 100,
      racePower: item.racePower || null,
      ico: store.ico || item.type || 'motor'
    };
    fin.vehicles.push(veh);
    createdAssetId = veh.id;
    applyStatDelta(state, { kebahagiaan: 10 });
    setStage(state, 'alun_alun', 'happy', item.name);
  } else if (store.itemType === 'property') {
    const isFlppProp = Boolean(plan?.isFlpp);
    const startRented = isFlppProp
      ? false
      : item.isProductiveLand || item.haunted
        ? false
        : opts.occupyNow
          ? false
          : (!item.isLand && (item.monthlyRent || 0) > 0);
    const hasExistingPrimary = fin.properties.some((x) => x && !x.isLand && !x.isProductiveLand && x.isPrimaryHome);
    const makePrimary = !item.isLand && !item.isProductiveLand && !item.haunted && !startRented && !hasExistingPrimary;
    const cityLabel = getCity(state.char?.cityId)?.name || 'Indonesia';
    const resolvedLocation = (item.location && item.location !== 'Kota Domisili') ? item.location : cityLabel;
    const resolvedCountry = item.country || (state.char?.country || 'Indonesia');
    const prop = {
      id: `p_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      itemId: item.id,
      name: isFlppProp ? `${item.name} (FLPP)` : item.name,
      segment: item.segment || (item.isLand ? 'lahan_produktif' : (item.monthlyRent || 0) > 0 ? 'komersial' : 'hunian'),
      location: resolvedLocation,
      country: resolvedCountry,
      isInternational: Boolean(item.isInternational),
      value: fullPrice,
      monthlyRent: eraCost(item.monthlyRent || 0, year),
      upkeep: eraCost(item.upkeep || 1500000, year),
      isLand: Boolean(item.isLand),
      isProductiveLand: Boolean(item.isProductiveLand),
      harvestLabel: item.harvestLabel || null,
      haunted: Boolean(item.haunted),
      cleansed: false,
      tenantArrears: 0,
      condition: item.haunted ? 68 : 100,
      rented: startRented,
      occupied: !item.isLand && !item.isProductiveLand && !startRented,
      isPrimaryHome: makePrimary,
      upgrades: [],
      insured: false,
      rentStrategy: 'standar',
      housewarmingDone: false,
      kprScheme: plan?.kprScheme || null,
      isFlpp: isFlppProp,
      flppEmptyYears: 0,
      pbbArrears: 0,
      pbbMissedYears: 0
    };
    fin.properties.push(prop);
    if (!prop.isLand && !prop.isProductiveLand) fin.everOwnedHouse = true;
    if (makePrimary) {
      state.char.livingWithParents = false;
      if (fin.rentedHome) fin.rentedHome = null;
    }
    createdAssetId = prop.id;
    applyStatDelta(state, { kebahagiaan: item.haunted ? 4 : 12, repKeluarga: 6 });
  } else {
    // Possession / Buku Resep
    if (item.unlocksRecipe) {
      const locked = RECIPES_CATALOG.filter((r) => !fin.cookbook.includes(r.id));
      if (locked.length) {
        const picked = getRng(state).pick(locked);
        fin.cookbook.push(picked.id);
        extraBody = ` Resep baru terbuka di Buku Resep Nusantara: ${picked.name} (${picked.origin})!`;
      } else {
        extraBody = ' Semua resep di Buku Resep Nusantara sudah kamu miliki!';
      }
      applyStatDelta(state, { kebahagiaan: 6, kecerdasan: 2 });
    } else {
      const phMeta = isPhonePossession(item) ? resolvePhoneMeta(item) : null;
      const pos = {
        id: `pos_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        itemId: item.id,
        name: item.name,
        brand: item.brand || phMeta?.brand || null,
        subCategory: item.subCategory || (phMeta ? 'smartphone' : null),
        phoneTier: item.phoneTier || phMeta?.phoneTier || null,
        phoneOs: item.phoneOs || phMeta?.phoneOs || null,
        cameraScore: item.cameraScore ?? phMeta?.cameraScore ?? null,
        perfScore: item.perfScore ?? phMeta?.perfScore ?? null,
        shortBonus: item.shortBonus || null,
        category: item.category || 'koleksi',
        ico: item.ico || store.ico || 'bag',
        value: fullPrice,
        condition: 100,
        prestige: item.prestige || 4,
        isFake: Boolean(item.isFake),
        inMuseum: false,
        desc: item.desc || ''
      };
      fin.possessions.push(pos);
      createdAssetId = pos.id;
      if (isPhonePossession(pos)) {
        const hadPrevPhone = Boolean(state.phone?.owned || state.phone?.activePhoneId);
        initOrSyncPhoneObj(state, pos, phMeta);
        if ((hadPrevPhone || state.char.licenses?.ikd) && state.char.licenses?.ikd) {
          switchPhoneDevice(state, pos.id);
        }
      }
      applyStatDelta(state, { kebahagiaan: Math.min(14, 4 + Math.floor((item.prestige || 4) / 2)) });
    }
  }

  let loan = null;
  if (payMode === 'installment' && plan && plan.principal > 0) {
    loan = createInstallmentLoan(state, {
      kind: plan.kind,
      label: `${plan.kindLabel} · ${item.name}`,
      principal: plan.principal,
      rate: plan.rate,
      tenorYears: plan.tenorYears,
      linkedAssetId: createdAssetId,
      linkedAssetType: store.itemType,
      linkedAssetName: item.name
    });
    addHabitSignal(state, 'boros', 1);
    addLog(state, `Aku membeli ${item.name} secara cicilan (${plan.kindLabel}: DP ${rp(plan.dp)}, cicilan ±${rp(loan.annualInstallment)}/th selama ${plan.tenorYears} th).${extraBody}`, {
      tone: 'good',
      originSummary: 'Pembelian cicilan tercatat di SLIK OJK dan dipotong setiap tahun'
    });
  } else {
    addLog(state, `Aku membeli ${item.name} dari ${store.name} seharga ${rp(fullPrice)}.${extraBody}`, { tone: 'good' });
  }

  return {
    ok: true,
    assetId: createdAssetId,
    loan,
    resultCard: {
      title: payMode === 'installment' ? 'Cicilan Disetujui!' : 'Pembelian Berhasil!',
      ribbonTone: 'mint',
      body: payMode === 'installment'
        ? `${item.name} resmi menjadi milikmu! DP ${rp(plan.dp)}, cicilan ±${rp(loan.annualInstallment)}/th (${plan.kindLabel}).`
        : `${item.name} resmi masuk ke daftar asetmu seharga ${rp(fullPrice)}.${extraBody}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

// ===== 2. AKSI DETAIL KENDARAAN =====
export function serviceVehicle(state, vehicleId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const v = fin.vehicles.find((x) => x.id === vehicleId);
  if (!v) return { ok: false, msg: 'Kendaraan tidak ditemukan.' };
  if ((v.condition ?? 100) >= 98) return { ok: false, msg: 'Kondisi kendaraan sudah prima (98%+).' };
  const cost = Math.max(eraCost(120000, currentYear(state)), Math.round((v.value || 1000000) * 0.04));
  const sp = spendLiquidMoney(state, 'Kendaraan', `Servis & perawatan ${v.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;
  v.condition = 100;
  applyStatDelta(state, { kebahagiaan: 3 });
  addLog(state, `Aku membawa ${v.name} ke bengkel untuk servis menyeluruh (${rp(cost)}). Kondisinya kembali 100%!`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Servis Selesai!', body: `Kondisi ${v.name} kembali 100% prima (${rp(cost)}).`, barLabel: 'Kondisi', barValue: 100 } };
}

export function driveVehicle(state, vehicleId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const v = fin.vehicles.find((x) => x.id === vehicleId);
  if (!v) return { ok: false, msg: 'Kendaraan tidak ditemukan.' };
  if (getQuotaCount(state.quotas.act, `drive_${vehicleId}`) >= 2) {
    return { ok: false, msg: 'Sudah berkeliling dengan kendaraan ini 2× tahun ini.' };
  }
  bumpQuota(state.quotas.act, `drive_${vehicleId}`);
  markActivityDone(state, 'leisure');
  v.condition = clamp((v.condition ?? 95) - 3, 10, 100);
  const isSpecial = ['kapal', 'helikopter', 'pesawat', 'balap'].includes(v.vehicleClass || v.type);
  applyStatDelta(state, { kebahagiaan: isSpecial ? 10 : 6, stres: isSpecial ? -8 : -5 });
  addLog(state, `Aku menikmati perjalanan santai menggunakan ${v.name}. Pikiran langsung segar kembali!`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Perjalanan Seru!', body: `Kamu berkeliling dengan ${v.name}. Stres berkurang dan suasana hati membaik.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function sellVehicleItem(state, vehicleId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const idx = fin.vehicles.findIndex((v) => v.id === vehicleId);
  if (idx < 0) return { ok: false, msg: 'Kendaraan tidak ditemukan.' };
  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === vehicleId);
  if (linkedLoan && linkedLoan.amount > 0) {
    return { ok: false, msg: `Kendaraan ini masih terikat ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}). Lunasi dulu di menu Pinjaman & Cicilan.` };
  }
  const v = fin.vehicles.splice(idx, 1)[0];
  const condFactor = 0.45 + 0.35 * ((v.condition ?? 85) / 100);
  const sellVal = Math.round((v.value || 0) * condFactor);
  addIncome(state, 'Jual Aset', `Jual ${v.name}`, sellVal);
  addLog(state, `Aku menjual ${v.name} (kondisi ${v.condition ?? 85}%) seharga ${rp(sellVal)}.`);
  return { ok: true, resultCard: { title: 'Kendaraan Terjual', body: `Dana ${rp(sellVal)} dari penjualan ${v.name} masuk ke kas.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

// ===== 3. AKSI DETAIL PROPERTI =====
export function renovateProperty(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if ((p.condition ?? 100) >= 98) return { ok: false, msg: 'Kondisi properti sudah sangat terawat.' };
  const cost = Math.max(eraCost(2500000, currentYear(state)), Math.round((p.value || 100000000) * 0.04));
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Renovasi ${p.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;
  p.condition = 100;
  p.value = Math.round(p.value * 1.07);
  p.renovCount = (p.renovCount || 0) + 1;
  let rentNote = '';
  if ((p.monthlyRent || 0) > 0) {
    p.monthlyRent = Math.round(p.monthlyRent * 1.08);
    rentNote = ` Tarif ${p.isProductiveLand ? 'hasil lahan' : 'sewa'} naik +8% menjadi ${rp(p.monthlyRent)}/bln!`;
  }
  addLog(state, `Aku merenovasi ${p.name} (${rp(cost)}). Kondisi kembali 100% dan nilai pasarnya ikut naik!${rentNote}`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Renovasi Tuntas!', body: `${p.name} tampil baru. Nilai pasar kini ${rp(p.value)}.${rentNote}`, barLabel: 'Kondisi', barValue: 100 } };
}

export function toggleRentProperty(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Lahan kosong tidak bisa disewakan sebagai hunian.' };
  p.rented = !p.rented;
  p.occupied = !p.rented;
  if (p.rented) p.isPrimaryHome = false;
  const flppWarn = (p.isFlpp && p.rented)
    ? ' Peringatan: rumah subsidi FLPP dilarang disewakan — jika dibiarkan melebihi 1 tahun, subsidi dapat dicabut & terkena denda clawback.'
    : '';
  addLog(state, p.rented
    ? `Aku menyewakan ${p.name} (${rp(p.monthlyRent || 0)}/bln) sebagai pemasukan pasif.${flppWarn}`
    : `Aku menghentikan sewa ${p.name} untuk dipakai sendiri bersama keluarga.`, { tone: (p.isFlpp && p.rented) ? 'warn' : 'normal' });
  return {
    ok: true,
    flppWarning: Boolean(p.isFlpp && p.rented),
    resultCard: {
      title: p.rented ? (p.isFlpp ? 'Peringatan FLPP: Disewakan!' : 'Properti Disewakan') : 'Dipakai Sendiri',
      ribbonTone: (p.isFlpp && p.rented) ? 'amber' : undefined,
      body: p.rented ? `${p.name} kini menghasilkan sewa ±${rp((p.monthlyRent || 0) * 12)}/th.${flppWarn}` : `${p.name} tidak lagi disewakan.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function payPropertyPbb(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  const arrears = Math.max(0, Math.round(p.pbbArrears || 0));
  if (arrears <= 0) return { ok: false, msg: `Tidak ada tunggakan PBB untuk ${p.name}.` };
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Pelunasan tunggakan PBB ${p.name}`, arrears, { mandatory: false });
  if (!sp.ok) return sp;
  p.pbbArrears = 0;
  p.pbbMissedYears = 0;
  addLog(state, `Aku melunasi tunggakan PBB ${p.name} sebesar ${rp(arrears)}. Properti kembali bebas tunggakan pajak.`, { tone: 'good' });
  return { ok: true, paid: arrears, resultCard: { title: 'PBB Lunas!', body: `Tunggakan PBB ${p.name} (${rp(arrears)}) sudah dibayar penuh.`, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin } };
}

export function sellPropertyItem(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const idx = fin.properties.findIndex((p) => p.id === propId);
  if (idx < 0) return { ok: false, msg: 'Properti tidak ditemukan.' };
  const targetProp = fin.properties[idx];
  if ((targetProp.pbbArrears || 0) > 0) {
    return { ok: false, msg: `Tidak bisa menjual ${targetProp.name} karena masih ada tunggakan PBB sebesar ${rp(targetProp.pbbArrears)}. Lunasi PBB terlebih dahulu.` };
  }

  const condFactor = 0.72 + 0.23 * ((targetProp.condition ?? 90) / 100);
  const isBoom = state.meta?.lastMacroCondition === 'boom' || state.meta?.macroCondition === 'boom';
  const boomMult = isBoom ? 1.22 : 1.0;
  const saleProceeds = Math.round((targetProp.value || 0) * condFactor * boomMult);

  const loanIdx = fin.loans.findIndex((l) => l.linkedAssetId === propId && (l.amount || 0) > 0);
  const linkedLoan = loanIdx >= 0 ? fin.loans[loanIdx] : null;
  const remainingKpr = linkedLoan ? Math.round(linkedLoan.amount || 0) : 0;

  if (linkedLoan && saleProceeds < remainingKpr) {
    const shortfall = remainingKpr - saleProceeds;
    const liquid = getLiquidFunds(state).total;
    if (liquid < shortfall) {
      return {
        ok: false,
        shortfall,
        msg: `Hasil jual ${targetProp.name} (${rp(saleProceeds)}) lebih kecil dari sisa KPR (${rp(remainingKpr)}). Kekurangan ${rp(shortfall)} tidak mencukupi dari dana likuidmu (${rp(liquid)}).`
      };
    }
    const payShort = spendLiquidMoney(state, 'Lainnya', `Tutup selisih pelunasan KPR ${targetProp.name}`, shortfall, { mandatory: false });
    if (!payShort?.ok) return payShort;
    const p = fin.properties.splice(idx, 1)[0];
    fin.loans.splice(loanIdx, 1);
    addLog(state, `Menjual ${p.name} seharga ${rp(saleProceeds)}, menutup selisih kekurangan KPR sebesar ${rp(shortfall)} dari dana likuid hingga KPR lunas.`, { tone: 'warn' });
    return {
      ok: true,
      sellVal: saleProceeds,
      netProceeds: -shortfall,
      kprPaidOff: remainingKpr,
      boomBonus: isBoom,
      resultCard: {
        title: 'Properti Terjual & KPR Lunas',
        body: `${p.name} terjual ${rp(saleProceeds)}. Sisa KPR ${rp(remainingKpr)} dilunasi penuh (selisih ${rp(shortfall)} dipotong dari dana likuidmu).`,
        barLabel: 'Stres',
        barValue: state.char.hidden.stres
      }
    };
  }

  const p = fin.properties.splice(idx, 1)[0];
  let netProceeds = saleProceeds;
  if (linkedLoan) {
    fin.loans.splice(loanIdx, 1);
    netProceeds = saleProceeds - remainingKpr;
    if (netProceeds > 0) {
      addIncome(state, 'Jual Aset', `Jual properti ${p.name} (bersih setelah pelunasan KPR)`, netProceeds);
    }
    addLog(state, `Menjual ${p.name} seharga ${rp(saleProceeds)}, otomatis melunasi sisa KPR ${rp(remainingKpr)}, sisa bersih ${rp(netProceeds)} masuk kas.`, { tone: 'good' });
    return {
      ok: true,
      sellVal: saleProceeds,
      netProceeds,
      kprPaidOff: remainingKpr,
      boomBonus: isBoom,
      resultCard: {
        title: isBoom ? 'Terjual Mahal & KPR Lunas!' : 'Properti Terjual & KPR Lunas!',
        ribbonTone: 'mint',
        body: `${p.name} terjual ${rp(saleProceeds)}. Sisa KPR ${rp(remainingKpr)} otomatis lunas, sisa bersih ${rp(netProceeds)} masuk ke kas.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  addIncome(state, 'Jual Aset', isBoom ? `Jual properti ${p.name} (Bonus Boom +22%)` : `Jual properti ${p.name}`, saleProceeds);
  addLog(state, isBoom
    ? `Momentum Ekonomi Boom! Aku menjual ${p.name} di harga premium (+22%) dan menerima ${rp(saleProceeds)}.`
    : `Aku menjual ${p.name} dan menerima dana ${rp(saleProceeds)}.`, { tone: 'good' });
  return {
    ok: true,
    sellVal: saleProceeds,
    netProceeds: saleProceeds,
    kprPaidOff: 0,
    boomBonus: isBoom,
    resultCard: {
      title: isBoom ? 'Terjual Mahal (Boom +22%)!' : 'Properti Terjual!',
      ribbonTone: isBoom ? 'mint' : undefined,
      body: `Hasil penjualan ${p.name} sebesar ${rp(saleProceeds)} masuk ke kas.${isBoom ? ' Pasar properti sedang booming!' : ''}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

// ===== 3C. SPRINT 4: TUNGGAKAN PENYEWA & SINERGI PROPERTI ANGKER (MISTIS <-> TIKTOK/IG) =====
export function collectTenantArrears(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  const arrears = Math.max(0, Math.round(p.tenantArrears || 0));
  if (arrears <= 0) return { ok: false, msg: `Tidak ada tunggakan penyewa di ${p.name}.` };
  const rng = getRng(state);
  const paidRatio = rng.chance(0.75) ? 1 : 0.6;
  const collected = Math.round(arrears * paidRatio);
  p.tenantArrears = 0;
  addIncome(state, 'Sewa Kos', `Penagihan tunggakan penyewa ${p.name}`, collected);
  if (paidRatio < 1) {
    applyStatDelta(state, { stres: 3 });
    addLog(state, `Aku menagih penyewa ${p.name} dan berhasil mengamankan ${rp(collected)} (60% dari tunggakan) sebelum penyewa lama pindah.`, { tone: 'warn' });
    return { ok: true, collected, resultCard: { title: 'Tunggakan Tertagih Sebagian', body: `Kamu menerima ${rp(collected)} dari tunggakan sewa ${p.name}. Penyewa lama diganti dengan penyewa baru.`, barLabel: 'Stres', barValue: state.char.hidden.stres } };
  }
  addLog(state, `Penagihan berhasil! Penyewa ${p.name} melunasi seluruh tunggakan sebesar ${rp(collected)}.`, { tone: 'good' });
  return { ok: true, inline: true, collected, msg: `Tunggakan sewa ${rp(collected)} lunas!`, resultCard: { title: 'Tunggakan Sewa Lunas!', ribbonTone: 'mint', body: `Penyewa ${p.name} melunasi ${rp(collected)} ke kasmu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function cleanseHauntedProperty(state, propId, method = 'ustadz') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (!p.haunted) return { ok: false, msg: `${p.name} sudah bersih dan tidak berstatus angker.` };
  const qKey = `cleanse_${p.id}`;
  if (getQuotaCount(state.quotas.act, qKey) >= 1) {
    return { ok: false, msg: 'Ruwatan / pembersihan properti ini sudah dicoba tahun ini (1/1).' };
  }

  const year = currentYear(state);
  const isUstadz = method !== 'orang_pintar';
  const cost = eraCost(isUstadz ? 2500000 : 4500000, year);
  const sp = spendLiquidMoney(state, 'Lainnya', isUstadz ? `Doa & ruqyah properti ${p.name}` : `Ruwatan orang pintar ${p.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;
  bumpQuota(state.quotas.act, qKey);

  const rng = getRng(state);
  const faith = Number(state.char?.hidden?.keimanan || 50);
  const successProb = isUstadz
    ? clampFloat(0.76 + (faith - 50) * 0.003, 0.62, 0.94)
    : 0.70;
  const succeeded = rng.chance(successProb);

  if (succeeded) {
    const oldVal = Math.round(p.value || 160000000);
    p.haunted = false;
    p.cleansed = true;
    p.value = Math.round(oldVal * 2);
    p.condition = clamp((p.condition ?? 68) + 15, 0, 100);
    if ((p.monthlyRent || 0) > 0) p.monthlyRent = Math.round(p.monthlyRent * 1.4);
    p.name = p.name.replace(/\s*\(Angker\)/i, ' (Asri & Bersih)');
    applyStatDelta(state, { kebahagiaan: 12, stres: -8, keimanan: isUstadz ? 6 : 0 });
    addLog(state, `${isUstadz ? 'Ustadz & pemuka agama' : 'Orang pintar'} berhasil membersihkan aura mistis ${p.name}! Rumor angker sirna dan nilai jual properti melonjak 2x lipat menjadi ${rp(p.value)}!`, { tone: 'good' });
    return {
      ok: true,
      cleansed: true,
      newValue: p.value,
      resultCard: {
        title: 'Rumah Berhasil Dibersihkan!',
        ribbonTone: 'mint',
        body: `Aura angker sirna! Nilai pasar ${p.name} melonjak 2x lipat dari ${rp(oldVal)} menjadi ${rp(p.value)} dan tarif sewa ikut naik.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  applyStatDelta(state, { stres: 7, kesehatan: isUstadz ? 0 : -4 });
  addLog(state, `Proses pembersihan mistis di ${p.name} belum tuntas tahun ini. Suasana masih terasa dingin dan angker — kamu bisa mencoba lagi tahun depan.`, { tone: 'warn' });
  return {
    ok: true,
    cleansed: false,
    resultCard: {
      title: 'Aura Mistis Masih Kuat',
      ribbonTone: 'amber',
      body: `Upaya pembersihan belum sepenuhnya berhasil. Nilai ${p.name} masih di bawah pasar; coba lagi tahun depan atau manfaatkan untuk konten uji nyali!`,
      barLabel: 'Stres',
      barValue: state.char.hidden.stres
    }
  };
}

export function filmHauntedContent(state, propId, platformId = 'tt') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (!p.haunted) return { ok: false, msg: `Konten uji nyali mistis hanya bisa dibuat di properti yang masih berstatus angker.` };
  if ((state.char?.age || 0) < 13) return { ok: false, msg: 'Konten media sosial terbuka mulai usia 13+ tahun.' };

  const qKey = `uji_nyali_${p.id}`;
  if (getQuotaCount(state.quotas.act, qKey) >= 1) {
    return { ok: false, msg: `Konten uji nyali di ${p.name} sudah dibuat tahun ini (1/1).` };
  }
  bumpQuota(state.quotas.act, qKey);

  const year = currentYear(state);
  const rng = getRng(state);
  const plat = platformId === 'ig' ? 'ig' : 'tt';
  const platLabel = plat === 'ig' ? 'Instagram Reels' : 'TikTok Live';
  const sm = syncSocialMediaState(state);
  let acc = (sm.accounts || []).find((a) => a.id === plat);
  if (!acc) {
    acc = { id: plat, name: plat === 'ig' ? 'Instagram' : 'TikTok', followers: 180, verified: false, viralPosts: 0 };
    sm.accounts.push(acc);
  }

  const gainedFollowers = rng.int(2800, 16500);
  acc.followers = Math.max(0, Math.round((acc.followers || 0) + gainedFollowers));
  acc.viralPosts = (acc.viralPosts || 0) + 1;
  if (acc.followers >= 10000) acc.verified = true;
  sm.followers = sm.accounts.reduce((sum, a) => sum + (a.followers || 0), 0);

  const endorsePay = eraCost(rng.int(4000000, 16000000), year);
  addIncome(state, 'Gaji', `Endorse konten uji nyali ${platLabel} (${p.name})`, endorsePay);

  // Catat langsung di feed HP agar sinkron dengan phone-engine.js
  const ph = ensurePhoneFields(state);
  if (!Array.isArray(ph.socialFeed)) ph.socialFeed = [];
  ph.socialFeed.unshift({
    id: `post_horor_${Date.now()}`,
    platformId: plat,
    platformLabel: plat === 'ig' ? 'Instagram' : 'TikTok',
    age: state.char?.age || 18,
    style: 'viral',
    styleLabel: 'Uji Nyali Mistis',
    outcome: 'viral',
    outcomeLabel: 'Viral Horor!',
    caption: `Uji nyali tengah malam di ${p.name}! Pintu lemari mendadak terbuka sendiri saat kamera masih merekam...`,
    likes: Math.round(gainedFollowers * rng.int(2, 5)),
    reposts: Math.round(gainedFollowers * 0.45),
    comments: [
      { user: '@pecintahoror_id', text: 'Merinding banget pas menit 03:12 ada bayangan lewat!' },
      { user: '@brandkopi_official', text: 'Cek DM kak, kami tertarik sponsor episode berikutnya!' }
    ]
  });
  ph.socialFeed = ph.socialFeed.slice(0, 24);

  const stressAdd = rng.int(10, 16);
  const healthDrop = rng.int(5, 11);
  applyStatDelta(state, { stres: stressAdd, kesehatan: -healthDrop, kebahagiaan: 6 });

  let sickNote = '';
  if (rng.chance(0.24)) {
    addIllness(state, 'Flu Demam', 'ringan');
    sickNote = ' Karena begadang dan tegang di rumah lembap, kamu sempat terkena Flu Demam.';
  }

  addLog(state, `Konten uji nyali di ${p.name} meledak di ${platLabel}! Pengikut melonjak +${gainedFollowers.toLocaleString('id-ID')} dan sponsor mencairkan ${rp(endorsePay)} (Stres +${stressAdd}, Kesehatan −${healthDrop}).${sickNote}`, { tone: 'good' });
  return {
    ok: true,
    gainedFollowers,
    endorsePay,
    platform: plat,
    resultCard: {
      title: `Uji Nyali Viral di ${platLabel}!`,
      ribbonTone: 'mint',
      body: `Pengikut naik +${gainedFollowers.toLocaleString('id-ID')} (total ${sm.followers.toLocaleString('id-ID')}) dan uang endorse ${rp(endorsePay)} masuk kas! Risiko: Stres +${stressAdd}, Kesehatan −${healthDrop}.${sickNote}`,
      barLabel: 'Stres',
      barValue: state.char.hidden.stres
    }
  };
}

// ===== 3B. KLOTER 7: KEHIDUPAN & MEKANISME RUMAH / PROPERTI =====
export function setPrimaryHome(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if (state.char?.country && state.char.country !== 'Indonesia') {
    return { ok: false, msg: 'Kamu sedang berada di luar negeri sehingga belum bisa menempati rumah di Indonesia.' };
  }
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Lahan kosong harus dibangun terlebih dahulu sebelum dijadikan rumah utama.' };

  fin.properties.forEach((other) => {
    if (other) other.isPrimaryHome = false;
  });
  p.isPrimaryHome = true;
  p.rented = false;
  p.occupied = true;
  state.char.livingWithParents = false;

  let rentalNote = '';
  if (fin.rentedHome) {
    rentalNote = ` Kontrak sewa ${fin.rentedHome.name} otomatis diakhiri.`;
    fin.rentedHome = null;
  }
  applyStatDelta(state, { kebahagiaan: 5, stres: -3 });
  addLog(state, `Aku pindah dan menetapkan ${p.name} sebagai rumah utama tempat tinggalku.${rentalNote}`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Rumah Utama Ditetapkan!',
      ribbonTone: 'mint',
      body: `${p.name} kini menjadi hunian utamamu. Biaya gaya hidup bebas porsi sewa dan fasilitas rumah aktif memberi manfaat tahunan.${rentalNote}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function installPropertyUpgrade(state, propId, upgradeId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Bangun rumah atau kontrakan terlebih dahulu di atas lahan ini.' };
  const upg = PROPERTY_UPGRADES_CATALOG.find((u) => u.id === upgradeId);
  if (!upg) return { ok: false, msg: 'Fasilitas properti tidak ditemukan.' };
  if (!Array.isArray(p.upgrades)) p.upgrades = [];
  if (p.upgrades.includes(upg.id)) return { ok: false, msg: `${upg.name} sudah terpasang di ${p.name}.` };

  const year = currentYear(state);
  const cost = eraCost(upg.cost, year);
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Pasang ${upg.name} (${p.name})`, cost, { mandatory: false });
  if (!sp.ok) return sp;

  p.upgrades.push(upg.id);
  p.value = Math.round((p.value || 0) + cost * (upg.valueAddRatio || 0.75));
  if (upg.rentBoostPct && (p.monthlyRent || 0) > 0) {
    p.monthlyRent = Math.round(p.monthlyRent * (1 + upg.rentBoostPct));
  }
  p.condition = clamp((p.condition ?? 90) + 8, 0, 100);
  applyStatDelta(state, { kebahagiaan: 5 });
  addLog(state, `Aku memasang ${upg.name} di ${p.name} (${rp(cost)}). Nilai pasar properti kini ${rp(p.value)}.`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Fasilitas Terpasang!',
      ribbonTone: 'mint',
      body: `${upg.name} selesai dipasang di ${p.name}. ${upg.desc}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function buildOnLand(state, propId, planId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if ((state.char?.age || 0) < 18) return { ok: false, msg: 'Membangun properti di atas lahan terbuka mulai usia 18 tahun.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (!p.isLand) return { ok: false, msg: 'Properti ini sudah berupa bangunan, bukan lahan kosong.' };
  const plan = LAND_BUILD_PLANS.find((pl) => pl.id === planId);
  if (!plan) return { ok: false, msg: 'Rencana pembangunan tidak ditemukan.' };

  const year = currentYear(state);
  const cost = eraCost(plan.cost, year);
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `${plan.name} di ${p.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;

  const oldName = p.name;
  const hasExistingPrimary = fin.properties.some((x) => x && x.id !== p.id && !x.isLand && x.isPrimaryHome);
  p.isLand = false;
  p.name = plan.newName;
  p.monthlyRent = eraCost(plan.monthlyRent, year);
  p.upkeep = eraCost(plan.upkeep, year);
  p.value = Math.round(((p.value || 0) + cost) * (plan.valueMult || 1.15));
  p.condition = 100;
  p.rented = Boolean(plan.defaultRented);
  p.occupied = !p.rented;
  p.builtFromLand = true;
  p.upgrades = Array.isArray(p.upgrades) ? p.upgrades : [];
  p.rentStrategy = 'standar';
  p.housewarmingDone = false;
  fin.everOwnedHouse = true;

  if (!p.rented && !hasExistingPrimary) {
    p.isPrimaryHome = true;
    state.char.livingWithParents = false;
    if (fin.rentedHome) fin.rentedHome = null;
  }

  applyStatDelta(state, { kebahagiaan: 12, repKeluarga: 6, repKampung: 4 });
  addLog(state, `Pembangunan rampung! ${oldName} kini berubah menjadi ${p.name} dengan biaya ${rp(cost)} (nilai taksir ${rp(p.value)}).`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Pembangunan Rampung!',
      ribbonTone: 'mint',
      body: `${p.name} berdiri megah di atas lahanmu! Nilai properti melonjak menjadi ${rp(p.value)}.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function setPropertyRentStrategy(state, propId, strategyId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Lahan kosong tidak memiliki strategi tarif sewa.' };
  const strat = RENT_PRICING_STRATEGIES[strategyId];
  if (!strat) return { ok: false, msg: 'Strategi sewa tidak dikenal.' };

  p.rentStrategy = strat.id;
  addLog(state, `Strategi sewa ${p.name} diubah ke ${strat.label} (${Math.round(strat.rentMult * 100)}% dari tarif standar).`);
  return {
    ok: true,
    resultCard: {
      title: `Strategi: ${strat.label}`,
      ribbonTone: 'mint',
      body: `${strat.desc} Estimasi sewa efektif ±${rp(Math.round((p.monthlyRent || 0) * strat.rentMult))}/bln.`,
      barLabel: 'Kondisi',
      barValue: Math.round(p.condition ?? 95)
    }
  };
}

export function togglePropertyInsurance(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Asuransi bangunan hanya berlaku untuk properti yang sudah memiliki bangunan.' };

  const year = currentYear(state);
  const annualPremium = Math.max(eraCost(450000, year), Math.round((p.value || 150000000) * 0.0035));

  if (p.insured) {
    p.insured = false;
    addLog(state, `Aku menonaktifkan polis asuransi bangunan untuk ${p.name}.`);
    return {
      ok: true,
      insured: false,
      resultCard: {
        title: 'Asuransi Dinonaktifkan',
        body: `${p.name} tidak lagi diproteksi asuransi bangunan.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  if (p.insuredYearPaid !== year) {
    const sp = spendLiquidMoney(state, 'Properti dan KPR', `Premi asuransi properti ${p.name}`, annualPremium, { mandatory: false });
    if (!sp.ok) return sp;
    p.insuredYearPaid = year;
  }
  p.insured = true;
  addLog(state, `Aku mengaktifkan asuransi bangunan untuk ${p.name} (premi ±${rp(annualPremium)}/th). Risiko banjir, atap bocor, dan korsleting kini ditanggung hingga 80%!`, { tone: 'good' });
  return {
    ok: true,
    insured: true,
    premium: annualPremium,
    resultCard: {
      title: 'Asuransi Properti Aktif!',
      ribbonTone: 'mint',
      body: `Polis asuransi ${p.name} aktif (${rp(annualPremium)}/th). Kerusakan musiman akan ditanggung asuransi sebesar 80%.`,
      barLabel: 'Kondisi',
      barValue: Math.round(p.condition ?? 95)
    }
  };
}

export function hostHomeGathering(state, propId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if (state.char?.country && state.char.country !== 'Indonesia') {
    return { ok: false, msg: 'Tidak bisa menggelar acara rumah saat sedang berada di luar negeri.' };
  }
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  if (p.isLand) return { ok: false, msg: 'Lahan kosong belum bisa dipakai untuk acara syukuran rumah.' };
  if (p.rented) return { ok: false, msg: 'Properti sedang ditempati penyewa. Hentikan sewa terlebih dahulu untuk menggelar acara.' };

  const quotaKey = `home_gathering_${p.id}`;
  if (getQuotaCount(state.quotas.act, quotaKey) >= 1) {
    return { ok: false, msg: `Acara kumpul keluarga di ${p.name} sudah digelar tahun ini.` };
  }

  const year = currentYear(state);
  const isHousewarming = !p.housewarmingDone;
  const cost = eraCost(isHousewarming ? 2500000 : 1200000, year);
  const sp = spendLiquidMoney(state, 'Gaya Hidup', isHousewarming ? `Syukuran rumah baru ${p.name}` : `Kumpul keluarga di ${p.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;

  bumpQuota(state.quotas.act, quotaKey);
  markActivityDone(state, 'social');
  if (isHousewarming) p.housewarmingDone = true;

  const boost = isHousewarming ? 6 : 4;
  (state.npcs || []).filter((n) => n.alive && ['parents', 'partner', 'children', 'siblings', 'friends'].includes(n.group)).forEach((n) => {
    if (!isHousewarming && n.group === 'friends') return;
    n.closeness = clamp((n.closeness ?? 50) + boost);
  });

  if (isHousewarming) {
    applyStatDelta(state, { kebahagiaan: 10, stres: -6, repKeluarga: 8, repKampung: 6 });
    addLog(state, `Aku menggelar syukuran rumah baru di ${p.name} (${rp(cost)}). Keluarga, sahabat, dan tetangga ikut mendoakan berkah!`, { tone: 'good' });
  } else {
    applyStatDelta(state, { kebahagiaan: 7, stres: -5, repKeluarga: 4 });
    addLog(state, `Aku mengadakan kumpul keluarga hangat dan makan bersama di ${p.name} (${rp(cost)}).`, { tone: 'good' });
  }

  return {
    ok: true,
    isHousewarming,
    resultCard: {
      title: isHousewarming ? 'Syukuran Rumah Baru!' : 'Kumpul Keluarga Hangat',
      ribbonTone: 'mint',
      body: isHousewarming
        ? `Acara selamatan ${p.name} berlangsung meriah! Keharmonisan keluarga (+${boost}) dan reputasi kampung ikut meningkat.`
        : `Suasana ${p.name} terasa hangat penuh tawa. Kedekatan keluarga bertambah +${boost} dan stres mereda.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function takeHomeEquityLoan(state, propId, ratio = 0.5) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if ((state.char?.age || 0) < 18) return { ok: false, msg: 'Kredit agunan SHM terbuka mulai usia 18 tahun.' };
  const fin = ensureCreditState(state);
  const p = fin.properties.find((x) => x.id === propId);
  if (!p) return { ok: false, msg: 'Properti tidak ditemukan.' };
  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === p.id && l.amount > 0);
  if (linkedLoan) {
    return { ok: false, msg: `Sertifikat ${p.name} masih dijaminkan pada ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}).` };
  }
  if ((p.pbbArrears || 0) > 0) {
    return { ok: false, msg: `Lunasi tunggakan PBB ${p.name} (${rp(p.pbbArrears)}) terlebih dahulu sebelum mengajukan kredit agunan SHM.` };
  }

  const safeRatio = clampFloat(Number(ratio) || 0.5, 0.25, 0.6);
  const principal = Math.round((p.value || 0) * safeRatio);
  if (principal < 5000000) return { ok: false, msg: 'Nilai taksir properti terlalu kecil untuk diagunkan.' };

  const tenorYears = 5;
  const rate = 0.1;
  const estAnnualInst = Math.max(100000, Math.round((principal * (1 + rate * Math.min(2, tenorYears * 0.45))) / tenorYears));
  const check = canApproveOfficialCredit(state, 3, {
    kind: 'kpr',
    newAnnualInstallment: estAnnualInst,
    newPrincipal: principal
  });
  if (!check.ok) {
    return { ok: false, msg: check.reason };
  }

  const loan = createInstallmentLoan(state, {
    kind: 'kpr',
    label: `Agunan SHM · ${p.name}`,
    principal,
    rate,
    tenorYears,
    linkedAssetId: p.id,
    linkedAssetType: 'property',
    linkedAssetName: p.name
  });
  addIncome(state, 'Lainnya', `Pencairan Kredit Agunan SHM (${p.name})`, principal);
  applyStatDelta(state, { stres: 5 });
  addLog(state, `Aku menjaminkan SHM ${p.name} untuk Kredit Multiguna sebesar ${rp(principal)} (cicilan ±${rp(loan.annualInstallment)}/th selama ${tenorYears} th).`, { tone: 'warn' });
  return {
    ok: true,
    loan,
    principal,
    resultCard: {
      title: 'Kredit Agunan SHM Cair!',
      ribbonTone: 'amber',
      body: `Dana ${rp(principal)} masuk ke kas dengan jaminan ${p.name}. Cicilan tahunan ±${rp(loan.annualInstallment)}/th (${tenorYears} tahun).`,
      barLabel: 'Stres',
      barValue: state.char.hidden.stres
    }
  };
}

export function rentHomeContract(state, tierId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  if ((state.char?.age || 0) < 18) return { ok: false, msg: 'Kontrak sewa rumah tahunan terbuka mulai usia 18 tahun.' };
  if (state.char?.country && state.char.country !== 'Indonesia') {
    return { ok: false, msg: 'Kontrak rumah tahunan ini khusus untuk domisili di Indonesia.' };
  }
  const fin = ensureCreditState(state);
  const tier = RENTAL_HOME_CATALOG.find((t) => t.id === tierId);
  if (!tier) return { ok: false, msg: 'Pilihan rumah sewa tidak ditemukan.' };
  if (fin.rentedHome?.id === tier.id) return { ok: false, msg: `Kamu sudah menyewa ${tier.name}.` };

  const year = currentYear(state);
  const annualRent = eraCost(tier.annualRent, year);
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Kontrak sewa tahunan ${tier.name}`, annualRent, { mandatory: false });
  if (!sp.ok) return sp;

  fin.rentedHome = {
    id: tier.id,
    name: tier.name,
    annualRent,
    startedYear: year,
    paidYear: year,
    happinessBonus: tier.happinessBonus || 0,
    stressDelta: tier.stressDelta || 0
  };
  state.char.livingWithParents = false;
  fin.properties.forEach((p) => { if (p) p.isPrimaryHome = false; });

  applyStatDelta(state, { kebahagiaan: 4 + (tier.happinessBonus || 0), stres: tier.stressDelta || 0 });
  addLog(state, `Aku menandatangani kontrak sewa tahunan ${tier.name} sebesar ${rp(annualRent)} per tahun dan mulai tinggal mandiri.`, { tone: 'good' });
  return {
    ok: true,
    rentedHome: fin.rentedHome,
    resultCard: {
      title: 'Kontrak Rumah Aktif!',
      ribbonTone: 'mint',
      body: `Kamu kini menempati ${tier.name} (${rp(annualRent)}/th). Biaya gaya hidup otomatis menyesuaikan agar tidak kena tagihan sewa ganda.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function endHomeRental(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  if (!fin.rentedHome) return { ok: false, msg: 'Kamu sedang tidak menyewa rumah tahunan.' };
  const oldName = fin.rentedHome.name;
  fin.rentedHome = null;
  addLog(state, `Aku mengakhiri kontrak sewa ${oldName}.`);
  return {
    ok: true,
    resultCard: {
      title: 'Kontrak Sewa Berakhir',
      body: `Kontrak ${oldName} telah dihentikan dan tidak akan diperpanjang tahun depan.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

// ===== 4. AKSI DETAIL BARANG BERHARGA & KOLEKSI =====
export function usePossession(state, itemId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const item = fin.possessions.find((x) => x.id === itemId);
  if (!item) return { ok: false, msg: 'Barang tidak ditemukan.' };
  if (getQuotaCount(state.quotas.act, `use_${itemId}`) >= 2) {
    return { ok: false, msg: 'Barang ini sudah digunakan 2× tahun ini.' };
  }
  bumpQuota(state.quotas.act, `use_${itemId}`);
  markActivityDone(state, 'leisure');
  item.condition = clamp((item.condition ?? 95) - 3, 15, 100);

  if (item.category === 'musik') {
    applyStatDelta(state, { kebahagiaan: 7, stres: -7, kreativitas: 4 });
    addLog(state, `Aku memainkan ${item.name} untuk melepas penat. Bakat seni & kreativitasku makin terasah!`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Bermain Musik', body: `Kamu memainkan ${item.name}. Stres turun & kreativitas meningkat.`, barLabel: 'Kreativitas', barValue: state.char.hidden.kreativitas } };
  }
  if (item.category === 'gadget') {
    applyStatDelta(state, { kebahagiaan: 6, stres: -5, kecerdasan: 2 });
    addLog(state, `Aku memanfaatkan ${item.name} untuk berkarya & hiburan.`, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Asyik Berkarya', body: `${item.name} membuat aktivitas & hiburanmu makin seru.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }
  if (item.category === 'perhiasan' || item.category === 'imitasi') {
    applyStatDelta(state, { penampilan: item.isFake ? 1 : 4, kebahagiaan: 4 });
    addLog(state, `Aku mengenakan ${item.name} saat menghadiri acara keluarga & pergaulan.`);
    return { ok: true, resultCard: { title: 'Tampil Memikat', body: `Penampilanmu makin percaya diri saat memakai ${item.name}.`, barLabel: 'Penampilan', barValue: state.char.stats.penampilan } };
  }
  applyStatDelta(state, { kebahagiaan: 5, stres: -3 });
  addLog(state, `Aku mengagumi dan merawat koleksi ${item.name}.`);
  return { ok: true, resultCard: { title: 'Menikmati Koleksi', body: `Melihat ${item.name} membuatmu bangga dan rileks.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function maintainPossession(state, itemId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const item = fin.possessions.find((x) => x.id === itemId);
  if (!item) return { ok: false, msg: 'Barang tidak ditemukan.' };
  if ((item.condition ?? 100) >= 98) return { ok: false, msg: 'Kondisi barang sudah mulus (98%+).' };
  const cost = Math.max(eraCost(65000, currentYear(state)), Math.round((item.value || 500000) * 0.05));
  const sp = spendLiquidMoney(state, 'Lainnya', `Perawatan / poles ${item.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;
  item.condition = 100;
  addLog(state, `Aku membersihkan dan merawat ${item.name} (${rp(cost)}) hingga kembali 100% mulus.`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Kembali Kinclong!', body: `Kondisi ${item.name} pulih menjadi 100%.`, barLabel: 'Kondisi', barValue: 100 } };
}

export function toggleMuseumDisplay(state, itemId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  if (!fin.premiumAssets?.museum) {
    return { ok: false, msg: 'Kamu belum memiliki Galeri / Museum Pribadi (buka di Aset Premium).' };
  }
  const item = fin.possessions.find((x) => x.id === itemId);
  if (!item) return { ok: false, msg: 'Barang tidak ditemukan.' };
  if (item.isFake) {
    return { ok: false, msg: 'Kurator Galeri menolak memajang barang imitasi (KW) karena merusak reputasi museum!' };
  }
  item.inMuseum = !item.inMuseum;
  addLog(state, item.inMuseum
    ? `Aku memajang ${item.name} di Galeri / Museum Pribadi untuk menarik lebih banyak pengunjung.`
    : `Aku menurunkan ${item.name} dari ruang pamer Galeri Pribadi.`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: item.inMuseum ? 'Dipajang di Galeri!' : 'Diturunkan dari Galeri',
      body: item.inMuseum ? `${item.name} kini ikut menambah pendapatan tiket tahunan museum.` : `${item.name} kembali ke penyimpanan pribadi.`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function giftPossessionToNpc(state, itemId, npcId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const idx = fin.possessions.findIndex((x) => x.id === itemId);
  if (idx < 0) return { ok: false, msg: 'Barang tidak ditemukan.' };
  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === itemId && l.amount > 0);
  if (linkedLoan) {
    return { ok: false, msg: `Barang ini masih dalam cicilan ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}). Lunasi dulu sebelum dihadiahkan.` };
  }
  const npc = (state.npcs || []).find((n) => n.id === npcId);
  if (!npc) return { ok: false, msg: 'Penerima hadiah tidak ditemukan.' };
  if (!npc.alive) return { ok: false, msg: `${npc.name} sudah wafat dan tidak dapat menerima hadiah.` };

  const item = fin.possessions.splice(idx, 1)[0];
  resyncPhoneAfterRemoval(state, item);
  const rng = getRng(state);

  if (item.isFake && rng.chance(0.68)) {
    npc.closeness = clamp((npc.closeness ?? 50) - 18);
    npc.respect = clamp((npc.respect ?? 60) - 15);
    npc.trust = clamp((npc.trust ?? 60) - 12);
    npc.memories = npc.memories || [];
    npc.memories.unshift(`Diberi hadiah barang imitasi (${item.name}) (Umur ${state.char?.age ?? 0} th)`);
    applyStatDelta(state, { kebahagiaan: -8, stres: 6, integritas: -6 });
    addLog(state, `Malu besar! ${npc.name} langsung sadar bahwa ${item.name} yang kuhadiahkan ternyata barang imitasi (KW)!`, {
      tone: 'bad',
      originSummary: 'Menghadiahkan barang imitasi merusak kepercayaan relasi'
    });
    return {
      ok: true,
      detectedFake: true,
      smartGiftMatch: false,
      smartGiftBonus: 0,
      resultCard: {
        title: 'Ketahuan Barang KW!',
        ribbonTone: 'red',
        body: `${npc.name} tersinggung berat setelah tahu ${item.name} itu imitasi! Kedekatan anjlok −18.`,
        barLabel: `Kedekatan ${npc.name}`,
        barValue: npc.closeness
      }
    };
  }

  const smartMatch = evaluateSmartGiftMatch(npc, item);
  const baseBoost = item.isFake ? 6 : clamp(10 + Math.round((item.prestige || 4) * 1.1), 10, 28);
  const smartBonus = smartMatch.matched ? smartMatch.extraBonus : 0;
  const totalBoost = baseBoost + smartBonus;
  const trustBoost = (item.isFake ? 2 : 4) + (smartMatch.matched ? 4 : 0);

  npc.closeness = clamp((npc.closeness ?? 50) + totalBoost);
  npc.trust = clamp((npc.trust ?? 60) + trustBoost);
  npc.respect = clamp((npc.respect ?? 60) + Math.round(totalBoost * 0.6));
  npc.memories = npc.memories || [];
  npc.memories.unshift(
    `Menerima hadiah ${item.name}${smartMatch.matched ? ' (kado favorit!)' : ''} (Umur ${state.char?.age ?? 0} th)`
  );

  const traitReaction = formatGiftTraitReaction(npc, item, smartMatch);
  const body = `${traitReaction} Kedekatan +${totalBoost}, Kepercayaan +${trustBoost}.`;
  applyStatDelta(state, { kebahagiaan: smartMatch.matched ? 8 : 6 });
  addLog(
    state,
    `Aku menghadiahkan ${item.name} kepada ${npc.name}.${smartMatch.matched ? ` Kado tepat sasaran sesuai sifatnya (+${totalBoost} kedekatan, +${smartBonus} bonus kecocokan)!` : ` Ia sangat senang (+${totalBoost} kedekatan)!`}`,
    { tone: 'good' }
  );
  return {
    ok: true,
    detectedFake: false,
    smartGiftMatch: smartMatch.matched,
    smartGiftBonus: smartBonus,
    closenessGain: totalBoost,
    trustGain: trustBoost,
    traitReaction,
    msg: body,
    resultCard: {
      title: smartMatch.matched ? `${npc.name} Terkesan Banget!` : 'Hadiah Berkesan!',
      ribbonTone: 'mint',
      body,
      barLabel: `Kedekatan ${npc.name}`,
      barValue: npc.closeness
    }
  };
}

export function pawnPossession(state, itemId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const idx = fin.possessions.findIndex((x) => x.id === itemId);
  if (idx < 0) return { ok: false, msg: 'Barang tidak ditemukan.' };
  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === itemId && l.amount > 0);
  if (linkedLoan) {
    return { ok: false, msg: `Barang ini masih terikat cicilan ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}). Lunasi dulu sebelum digadaikan.` };
  }
  const item = fin.possessions[idx];
  if (item.isFake) {
    return { ok: false, msg: 'Petugas Pegadaian menolak barang imitasi (KW)!' };
  }
  fin.possessions.splice(idx, 1);
  resyncPhoneAfterRemoval(state, item);
  const cashVal = Math.round((item.value || 0) * 0.58 * (0.5 + 0.5 * ((item.condition ?? 85) / 100)));
  addIncome(state, 'Jual Aset', `Gadai / lepas di Pegadaian (${item.name})`, cashVal);
  addLog(state, `Aku menggadaikan & mencairkan ${item.name} di Pegadaian sebesar ${rp(cashVal)}.`);
  return { ok: true, resultCard: { title: 'Cair di Pegadaian', body: `Kamu menerima uang tunai cepat ${rp(cashVal)} dari ${item.name}.`, barLabel: 'Kas Tunai', barValue: Math.min(100, Math.round(fin.cash / 1000000)) } };
}

export function sellPossession(state, itemId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const idx = fin.possessions.findIndex((x) => x.id === itemId);
  if (idx < 0) return { ok: false, msg: 'Barang tidak ditemukan.' };
  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === itemId && l.amount > 0);
  if (linkedLoan) {
    return { ok: false, msg: `Barang ini masih terikat cicilan ${linkedLoan.label} (sisa ${rp(linkedLoan.amount)}). Lunasi dulu sebelum dijual.` };
  }
  const item = fin.possessions.splice(idx, 1)[0];
  resyncPhoneAfterRemoval(state, item);
  const baseMult = item.isFake ? 0.15 : item.category === 'antik' ? 0.92 : item.category === 'perhiasan' ? 0.85 : 0.68;
  const sellVal = Math.round((item.value || 0) * baseMult * (0.55 + 0.45 * ((item.condition ?? 85) / 100)));
  addIncome(state, 'Jual Aset', `Jual ${item.name}`, sellVal);
  addLog(state, `Aku menjual ${item.name} dan menerima ${rp(sellVal)}.`);
  return { ok: true, resultCard: { title: 'Barang Terjual', body: `Kamu menerima ${rp(sellVal)} dari penjualan ${item.name}.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

// ===== 5. BALAI LELANG & ASET PREMIUM NUSANTARA =====
export function bidAuctionItem(state, auctionItemId, bidMult = 1.15) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  if (state.char.age < 18) return { ok: false, msg: 'Balai Lelang Nusantara terbuka mulai usia 18+.' };
  if (getQuotaCount(state.quotas.act, 'lelang_tahun') >= 2) {
    return { ok: false, msg: 'Batas ikut lelang 2× per tahun sudah habis.' };
  }
  const auc = AUCTION_CATALOG.find((a) => a.id === auctionItemId);
  if (!auc) return { ok: false, msg: 'Lot lelang tidak ditemukan.' };
  const year = currentYear(state);
  const bidPrice = Math.round(eraCost(auc.basePrice, year) * bidMult);
  const liquid = getLiquidFunds(state).total;
  if (liquid < bidPrice) {
    return { ok: false, msg: `Kas & saldo rekening tidak cukup untuk penawaran ${rp(bidPrice)} (kurang ${rp(bidPrice - liquid)}).` };
  }
  bumpQuota(state.quotas.act, 'lelang_tahun');
  const rng = getRng(state);
  const winProb = bidMult >= 1.35 ? 0.92 : bidMult >= 1.15 ? 0.72 : 0.46;

  if (!rng.chance(winProb)) {
    applyStatDelta(state, { kebahagiaan: -2 });
    addLog(state, `Tawaranku (${rp(bidPrice)}) untuk ${auc.name} di Balai Lelang Nusantara kalah tipis oleh kolektor lain.`, { tone: 'warn' });
    return {
      ok: true,
      won: false,
      resultCard: {
        title: 'Kalah Lelang!',
        ribbonTone: 'amber',
        body: `Kolektor lain menawar lebih tinggi untuk ${auc.name}. Kasmu tidak terpotong.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  const sp = spendLiquidMoney(state, 'Lainnya', `Menang lelang ${auc.name}`, bidPrice, { mandatory: false });
  if (!sp.ok) return sp;
  const pos = {
    id: `auc_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    itemId: auc.id,
    name: auc.name,
    category: 'antik',
    ico: auc.ico || 'trophy',
    value: Math.round(bidPrice * 1.08),
    condition: 98,
    prestige: auc.prestige || 16,
    isFake: false,
    inMuseum: false,
    desc: auc.desc
  };
  fin.possessions.push(pos);
  applyStatDelta(state, { kebahagiaan: 10, ketenaran: 3 });
  addLog(state, `Palu diketuk! Aku memenangkan lelang ${auc.name} seharga ${rp(bidPrice)} di Balai Lelang Nusantara!`, { tone: 'good' });
  return {
    ok: true,
    won: true,
    item: pos,
    resultCard: {
      title: 'Menang Lelang!',
      ribbonTone: 'mint',
      body: `${auc.name} resmi masuk koleksimu (${rp(bidPrice)}). Bisa dipajang di Galeri / Museum Pribadi!`,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function buyPremiumAsset(state, assetKey) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const spec = PREMIUM_ASSETS_CATALOG[assetKey];
  if (!spec) return { ok: false, msg: 'Aset premium tidak ditemukan.' };
  if (state.char.age < spec.minAge) return { ok: false, msg: `${spec.name} terbuka mulai usia ${spec.minAge}+ tahun.` };
  if (fin.premiumAssets[assetKey]) return { ok: false, msg: `Kamu sudah memiliki ${spec.name}.` };

  const year = currentYear(state);
  const cost = eraCost(spec.cost, year);
  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Akuisisi ${spec.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;

  fin.premiumAssets[assetKey] = {
    id: assetKey,
    name: spec.name,
    value: cost,
    level: 1,
    annualIncome: eraCost(spec.annualIncome, year),
    annualUpkeep: eraCost(spec.annualUpkeep, year),
    trophies: 0,
    visitors: assetKey === 'museum' || assetKey === 'zoo' ? 1200 : 0
  };
  applyStatDelta(state, { kebahagiaan: 16, ketenaran: 10, repKampung: 8 });
  addLog(state, `Tonggak besar! Aku resmi mengakuisisi ${spec.name} seharga ${rp(cost)}!`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: 'Aset Premium Dimiliki!',
      ribbonTone: 'mint',
      body: `Selamat! Kamu kini pemilik resmi ${spec.name}.`,
      barLabel: 'Ketenaran',
      barValue: state.char.hidden.ketenaran
    }
  };
}

export function managePremiumAsset(state, assetKey, action) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const asset = fin.premiumAssets?.[assetKey];
  if (!asset) return { ok: false, msg: 'Kamu belum memiliki aset premium ini.' };
  const year = currentYear(state);
  const rng = getRng(state);

  if (action === 'upgrade') {
    if (asset.level >= 5) return { ok: false, msg: `${asset.name} sudah mencapai level puncak (Lv 5).` };
    const upCost = Math.round(asset.value * 0.22);
    const sp = spendLiquidMoney(state, 'Lainnya', `Ekspansi ${asset.name} Lv ${asset.level + 1}`, upCost, { mandatory: false });
    if (!sp.ok) return sp;
    asset.level += 1;
    asset.value = Math.round(asset.value + upCost * 0.9);
    asset.annualIncome = Math.round(asset.annualIncome * 1.28);
    asset.annualUpkeep = Math.round(asset.annualUpkeep * 1.15);
    applyStatDelta(state, { kebahagiaan: 8, ketenaran: 5 });
    addLog(state, `Aku menaikkan fasilitas ${asset.name} ke Level ${asset.level} (${rp(upCost)}).`, { tone: 'good' });
    return { ok: true, resultCard: { title: `${asset.name} Lv ${asset.level}`, body: `Fasilitas meningkat! Potensi omzet tahunan naik signifikan.`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran } };
  }

  if (action === 'promote') {
    if (getQuotaCount(state.quotas.act, `promo_${assetKey}`) >= 1) return { ok: false, msg: 'Promosi sudah dilakukan tahun ini.' };
    const cost = eraCost(15000000, year);
    const sp = spendLiquidMoney(state, 'Lainnya', `Promosi acara ${asset.name}`, cost, { mandatory: false });
    if (!sp.ok) return sp;
    bumpQuota(state.quotas.act, `promo_${assetKey}`);
    const bonus = Math.round(cost * (rng.int(60, 135) / 100));
    const profit = bonus - cost;
    addIncome(state, 'Lainnya', `Tiket event khusus ${asset.name}`, bonus);
    applyStatDelta(state, { ketenaran: 4, repKampung: profit >= 0 ? 4 : 1 });
    addLog(state, profit >= 0
      ? `Acara promosi di ${asset.name} cukup ramai! Pemasukan event mencapai ${rp(bonus)} (untung bersih ${rp(profit)}).`
      : `Promosi di ${asset.name} agak sepi pengunjung. Pemasukan event hanya ${rp(bonus)} dari biaya ${rp(cost)}.`, { tone: profit >= 0 ? 'good' : 'warn' });
    return { ok: true, resultCard: { title: profit >= 0 ? 'Event Sukses!' : 'Promosi Kurang Balik Modal', body: `Pemasukan event ${rp(bonus)} (biaya ${rp(cost)}).`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran } };
  }

  if (action === 'race_event' && assetKey === 'garage') {
    if (getQuotaCount(state.quotas.act, 'garage_race') >= 1) return { ok: false, msg: 'Kejuaraan sirkuit hanya 1× per tahun.' };
    const raceCars = fin.vehicles.filter((v) => v.vehicleClass === 'balap' || v.type === 'mobil');
    if (!raceCars.length) return { ok: false, msg: 'Kamu butuh minimal 1 mobil (ideal: mobil balap Sentul) di Garasi.' };
    bumpQuota(state.quotas.act, 'garage_race');
    const best = raceCars.slice().sort((a, b) => (b.racePower || 50) - (a.racePower || 50))[0];
    const power = (best.racePower || 52) + asset.level * 5 + Math.round((best.condition ?? 80) * 0.15);
    const winChance = clamp(power, 25, 92) / 100;
    best.condition = clamp((best.condition ?? 90) - 10, 15, 100);
    if (rng.chance(winChance)) {
      const prize = eraCost(85000000 * asset.level, year);
      asset.trophies = (asset.trophies || 0) + 1;
      addIncome(state, 'Lainnya', `Hadiah juara balap sirkuit (${best.name})`, prize);
      applyStatDelta(state, { kebahagiaan: 12, ketenaran: 8 });
      addLog(state, `JUARA! Mobil ${best.name} menjuarai ajang balap sirkuit Nusantara (+${rp(prize)} & trofi ke-${asset.trophies})!`, { tone: 'good' });
      return { ok: true, resultCard: { title: 'Juara Balap Sirkuit!', ribbonTone: 'mint', body: `${best.name} finis pertama! Hadiah ${rp(prize)} masuk ke kas.`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran } };
    }
    applyStatDelta(state, { stres: 4 });
    addLog(state, `Aku turun balap dengan ${best.name}, namun belum naik podium tahun ini.`, { tone: 'warn' });
    return { ok: true, resultCard: { title: 'Belum Naik Podium', ribbonTone: 'amber', body: `Lawan sirkuit lebih kencang kali ini. Tingkatkan level garasi atau beli mobil balap lebih bertenaga.`, barLabel: 'Stres', barValue: state.char.hidden.stres } };
  }

  if (action === 'sell') {
    const val = Math.round(asset.value * 0.82);
    fin.premiumAssets[assetKey] = null;
    if (assetKey === 'museum') {
      fin.possessions.forEach((p) => { p.inMuseum = false; });
    }
    addIncome(state, 'Jual Aset', `Jual ${asset.name}`, val);
    addLog(state, `Aku menjual ${asset.name} dan mencairkan dana ${rp(val)}.`);
    return { ok: true, resultCard: { title: 'Aset Premium Terjual', body: `Dana ${rp(val)} dari penjualan ${asset.name} masuk ke kas.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }

  return { ok: false, msg: 'Aksi tidak dikenal.' };
}

// ===== 6. KLUB VIP, BUKU RESEP, & MEDIA SOSIAL =====
export function buyVipPerk(state, perkId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const perk = VIP_PERKS_CATALOG.find((p) => p.id === perkId);
  if (!perk) return { ok: false, msg: 'Keanggotaan VIP tidak ditemukan.' };
  if (state.char.age < perk.minAge) return { ok: false, msg: `Keanggotaan ini terbuka mulai usia ${perk.minAge}+ tahun.` };
  if (fin.vipPerks.includes(perk.id)) return { ok: false, msg: 'Kamu sudah aktif di keanggotaan ini.' };
  const cost = eraCost(perk.cost, currentYear(state));
  const sp = spendLiquidMoney(state, 'Gaya Hidup', `Keanggotaan VIP: ${perk.name}`, cost, { mandatory: false });
  if (!sp.ok) return sp;
  fin.vipPerks.push(perk.id);
  applyStatDelta(state, { kebahagiaan: 8, penampilan: 4 });
  addLog(state, `Aku resmi bergabung dalam ${perk.name} (${rp(cost)}).`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'VIP Aktif!', ribbonTone: 'mint', body: `${perk.name} aktif. ${perk.desc}`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function cookRecipe(state, recipeId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  if (!fin.cookbook.includes(recipeId)) return { ok: false, msg: 'Resep ini belum terbuka di Buku Resepmu.' };
  if (getQuotaCount(state.quotas.act, 'cook_recipe') >= 2) return { ok: false, msg: 'Batas memasak spesial 2× per tahun sudah habis.' };
  const rec = RECIPES_CATALOG.find((r) => r.id === recipeId);
  if (!rec) return { ok: false, msg: 'Resep tidak ditemukan.' };
  bumpQuota(state.quotas.act, 'cook_recipe');
  markActivityDone(state, 'leisure');

  if (recipeId === 'nasi_liwet') {
    (state.npcs || []).filter((n) => n.alive && ['parents', 'partner', 'children', 'siblings'].includes(n.group)).forEach((n) => {
      n.closeness = clamp(n.closeness + 3);
    });
    applyStatDelta(state, { kebahagiaan: 5, stres: -3 });
  } else {
    applyStatDelta(state, { kebahagiaan: 5, kesehatan: 4, stres: -3 });
  }
  addLog(state, `Aku memasak ${rec.name} (${rec.origin}) dari Buku Resep Nusantara. Aromanya bikin suasana rumah hangat!`, { tone: 'good' });
  return { ok: true, resultCard: { title: `Masak ${rec.name}`, ribbonTone: 'mint', body: `Masakan lezat siap disantap! Efek: ${rec.effect}.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

export function createSocialAccount(state, platformId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengakses media sosial selama menjalani masa tahanan.' };
  ensureCreditState(state);
  const sm = syncSocialMediaState(state);
  const plat = SOCIAL_PLATFORMS.find((p) => p.id === platformId);
  if (!plat) return { ok: false, msg: 'Platform tidak ditemukan.' };
  const year = currentYear(state);
  if (state.char.age < plat.minAge) return { ok: false, msg: `${plat.name} terbuka mulai usia ${plat.minAge}+ tahun.` };
  if (sm.accounts.some((a) => a.id === plat.id || a.platform === plat.name || a.name === plat.name)) {
    return { ok: false, msg: `Kamu sudah punya akun ${plat.name}.` };
  }

  const prevTotal = Math.max(sm.followers || 0, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));
  sm.accounts.push({ id: plat.id, name: plat.name, platform: plat.name, followers: 120, verified: false });
  sm.active = true;
  if (!sm.platform) sm.platform = plat.name;
  sm.followers = Math.max(prevTotal + 120, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));
  addLog(state, `Aku membuat akun ${plat.name} baru untuk membangun jejaring & identitas digital.`);
  return { ok: true, resultCard: { title: `Akun ${plat.name} Aktif!`, body: `Kamu mulai dengan 120 pengikut awal. Unggah konten rutin agar pengikut berkembang!`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran } };
}

export function postSocialContent(state, platformId, style = 'edukasi') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengakses media sosial selama menjalani masa tahanan.' };
  const fin = ensureCreditState(state);
  const sm = syncSocialMediaState(state);
  const acc = sm.accounts.find((a) => a.id === platformId || a.platform === platformId || a.name === platformId);
  if (!acc) return { ok: false, msg: 'Akun belum dibuat.' };
  if (getQuotaCount(state.quotas.act, `post_${acc.id}`) >= 2) return { ok: false, msg: `Batas unggah konten ${acc.name} 2× per tahun sudah habis.` };
  bumpQuota(state.quotas.act, `post_${acc.id}`);
  const rng = getRng(state);

  const prevTotal = Math.max(sm.followers || 0, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));
  const activeCamScore = Number(state.phone?.cameraScore || 0);
  const bestPhoneCam = fin.possessions
    .filter((p) => isPhonePossession(p))
    .reduce((mx, p) => Math.max(mx, Number(p.cameraScore ?? resolvePhoneMeta(p)?.cameraScore ?? 0)), activeCamScore);
  const bestDedicatedCam = fin.possessions
    .filter((p) => p.subCategory === 'kamera' || p.itemId === 'gd_kamera' || p.itemId === 'cam_pocket' || p.itemId === 'cam_dslr_pro')
    .reduce((mx, p) => Math.max(mx, Number(p.cameraScore ?? (p.itemId === 'cam_dslr_pro' ? 94 : p.itemId === 'gd_kamera' ? 88 : 60))), 0);
  const hasEditingGear = fin.possessions.some((p) =>
    p.subCategory === 'laptop' || p.itemId === 'pc_workstation' || p.itemId === 'gd_laptop'
  );
  const topCam = Math.max(bestPhoneCam, bestDedicatedCam);
  let gearMult = 1.0;
  if (topCam >= 90) gearMult += 0.45;
  else if (topCam >= 75) gearMult += 0.25;
  else if (topCam >= 60) gearMult += 0.1;
  if (hasEditingGear) gearMult += 0.15;
  const hasProGear = gearMult >= 1.35;

  const isTt = acc.id === 'tt' || /tiktok/i.test(acc.name || '');
  const baseGain = style === 'kontroversi'
    ? rng.int(-150, 2600)
    : style === 'vlog'
      ? (isTt ? rng.int(260, 2100) : rng.int(180, 1400))
      : style === 'keseharian'
        ? rng.int(80, 620)
        : rng.int(120, 950);
  const gain = Math.round(baseGain * gearMult * (1 + (state.char.hidden.ketenaran || 0) * 0.02));
  const prevAcc = acc.followers || 0;
  acc.followers = Math.max(0, prevAcc + gain);
  const delta = acc.followers - prevAcc;
  if (acc.followers >= 50000) acc.verified = true;
  sm.followers = Math.max(0, prevTotal + delta, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));

  if (style === 'kontroversi' && gain < 0) {
    applyStatDelta(state, { stres: 6, repKampung: -5 });
    addLog(state, `Unggahan sensasionalku di ${acc.name} justru menuai hujatan warganet (${gain} pengikut).`, { tone: 'warn' });
    return {
      ok: true,
      gain,
      accFollowers: acc.followers,
      totalFollowers: sm.followers,
      hasProGear,
      resultCard: { title: 'Kena Hujatan!', ribbonTone: 'red', body: `Kontenmu memicu pro-kontra dan kehilangan ${Math.abs(gain)} pengikut.`, barLabel: 'Stres', barValue: state.char.hidden.stres }
    };
  }

  const fameAdd = gain >= 1200 ? 4 : gain >= 500 ? 2 : 1;
  applyStatDelta(state, { kebahagiaan: 3, ketenaran: fameAdd });
  addLog(state, `Unggahan ${style} di ${acc.name} menarik +${gain.toLocaleString('id-ID')} pengikut baru${hasProGear ? ' (terbantu kamera/perangkat konten)' : ''}!`, { tone: 'good' });
  return {
    ok: true,
    gain,
    accFollowers: acc.followers,
    totalFollowers: sm.followers,
    hasProGear,
    resultCard: { title: 'Konten Ramai!', ribbonTone: 'mint', body: `+${gain.toLocaleString('id-ID')} pengikut baru di ${acc.name} (total ${acc.followers.toLocaleString('id-ID')}).`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran }
  };
}

export function monetizeSocial(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menerima endorse selama menjalani masa tahanan.' };
  ensureCreditState(state);
  const sm = syncSocialMediaState(state);
  const year = currentYear(state);
  const total = Math.max(sm.followers || 0, sm.accounts.reduce((s, a) => s + (a.followers || 0), 0));
  if (total < 1000) return { ok: false, msg: 'Butuh minimal 1.000 total pengikut untuk mulai menerima endorse / monetisasi.' };
  if (getQuotaCount(state.quotas.act, 'social_endorse') >= 1) return { ok: false, msg: 'Kontrak endorse sudah diambil tahun ini (1/1).' };
  bumpQuota(state.quotas.act, 'social_endorse');
  const cap = eraCost(250000000, year);
  const pay = Math.round(Math.min(cap, eraCost(total * 450, year)));
  addIncome(state, 'Gaji', `Endorse & monetisasi media sosial (${total.toLocaleString('id-ID')} pengikut)`, pay);
  applyStatDelta(state, { kebahagiaan: 5 });
  addLog(state, `Aku menerima bayaran endorse & monetisasi media sosial sebesar ${rp(pay)}!`, { tone: 'good' });
  return { ok: true, resultCard: { title: 'Endorse Cair!', ribbonTone: 'mint', body: `Kamu menerima ${rp(pay)} dari kerja sama konten digital.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

// ===== 7. PROSES TAHUNAN ASET, KONDISI, SBN, VIP & ASET PREMIUM =====
export function processAnnualAssetsAndPremium(state, closedYear) {
  const fin = ensureCreditState(state);
  const rng = getRng(state);

  // SBN / ORI kupon tetap ~6.5%/th
  if ((fin.investments.sbn || 0) > 0) {
    fin.investments.sbn = Math.round(fin.investments.sbn * 1.065);
  }
  // Bonus deposito +1.5% jika punya Nasabah Prioritas Bank
  if (fin.vipPerks.includes('vip_prioritas')) {
    if ((fin.investments.deposito || 0) > 0) {
      fin.investments.deposito = Math.round(fin.investments.deposito * 1.015);
    }
    applyStatDelta(state, { kebahagiaan: 3 });
  }
  if (fin.vipPerks.includes('vip_medis')) {
    applyStatDelta(state, { kesehatan: 4 });
  }

  // Penurunan kondisi kendaraan, properti, dan barang koleksi tiap tahun
  fin.vehicles.forEach((v) => {
    v.condition = clamp((v.condition ?? 95) - rng.int(4, 8), 10, 100);
  });
  fin.properties.forEach((p) => {
    p.condition = clamp((p.condition ?? 95) - rng.int(2, 5), 20, 100);
  });
  fin.possessions.forEach((item) => {
    const wear = item.category === 'antik' || item.category === 'perhiasan' ? rng.int(1, 3) : rng.int(3, 6);
    item.condition = clamp((item.condition ?? 95) - wear, 15, 100);
    // Barang antik asli & emas/berlian nilainya perlahan naik bila kondisi terawat
    if (!item.isFake && (item.category === 'antik' || item.category === 'perhiasan') && item.condition >= 65) {
      item.value = Math.round((item.value || 0) * (item.category === 'antik' ? 1.06 : 1.04));
    }
  });

  // Pemasukan & perawatan Aset Premium Nusantara
  for (const key of ['resort', 'museum', 'garage', 'zoo']) {
    const asset = fin.premiumAssets?.[key];
    if (!asset) continue;
    let annualRev = asset.annualIncome || 0;
    if (key === 'museum') {
      const displayed = fin.possessions.filter((p) => p.inMuseum && !p.isFake);
      const exhibitUnit = eraCost(1500000, closedYear);
      const exhibitBonus = displayed.reduce((sum, p) => sum + Math.round((p.value || 0) * 0.08 + (p.prestige || 5) * exhibitUnit), 0);
      annualRev += exhibitBonus;
    }
    if (annualRev > 0) {
      const revFinal = Math.round(annualRev * (rng.int(85, 118) / 100));
      addIncome(state, 'Lainnya', `Pendapatan tahunan ${asset.name}`, revFinal, { year: closedYear });
    }
    if ((asset.annualUpkeep || 0) > 0) {
      spendMoney(state, 'Properti dan KPR', `Operasional & perawatan ${asset.name}`, asset.annualUpkeep, { mandatory: true, year: closedYear });
    }
    asset.value = Math.round(asset.value * 1.03);
  }
}

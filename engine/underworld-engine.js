// =====================================================================
// MESIN SANDBOX SPRINT 6:
// 1. DUNIA BAWAH & DOUBLE LIFE (Peringkat, Koneksi, Wilayah, Heat, Cuci Uang)
// 2. KERATON / NINGRAT (Gelar, Tunjangan Adat, Pengaruh, Privasi, Wibawa, Simpati)
// 3. LINGKAR ELITE / HIGH SOCIETY (Money Sink, Filantropi, Klub Golf VIP, Lobi)
// =====================================================================

import { eraCost, rp, getCity } from '../data/eras.js?v=v45';
import { pickNameProfile } from '../data/names.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import {
  currentYear, applyStatDelta, isInPrison, applyPrisonConsequences
} from './rules.js?v=v45';
import { addLog, setStage } from './journal.js?v=v45';
import {
  addIncome, spendMoney, spendLiquidMoney, getFinanceSnapshot, coverShortfallFromAdultBank
} from './finance-engine.js?v=v45';
import { isCharacterAbroad } from './abroad-engine.js?v=v45';
import { syncSocialMediaState, isDoxxedActive } from './wni-adult-engine.js?v=v45';
import { createNpc } from './state.js?v=v45';
import { pushPhoneNotification } from './phone-engine.js?v=v45';
import { getLuxuryAttireBuff } from './career-assets-engine.js?v=v45';

function sendUnderworldRiskAlert(state, title, text, tone = 'warn') {
  pushPhoneNotification(state, {
    appId: 'chataja',
    modalType: 'phone_home',
    title,
    text,
    tone
  });
  if (state?.laptop && Array.isArray(state.laptop.emails)) {
    const id = `em_uw_${currentYear(state)}_${Math.random().toString(36).slice(2, 7)}`;
    state.laptop.emails.unshift({
      id,
      sender: 'Info Orang Dalam (Anonim)',
      subject: title,
      body: text,
      type: 'alert',
      tone,
      year: currentYear(state),
      read: false,
      resolved: true
    });
    if (state.laptop.emails.length > 25) state.laptop.emails.length = 25;
  }
}

// =====================================================================
// 1. DUNIA BAWAH & DOUBLE LIFE
// =====================================================================

export const UNDERWORLD_RANKS = [
  { idx: 0, id: 'anak_baru', label: 'Anak Baru', minRep: 0, minConn: 0 },
  { idx: 1, id: 'preman', label: 'Preman', minRep: 20, minConn: 15 },
  { idx: 2, id: 'koordinator', label: 'Koordinator', minRep: 50, minConn: 40 },
  { idx: 3, id: 'bos_sindikat', label: 'Bos Sindikat', minRep: 80, minConn: 70 }
];

export const UNDERWORLD_RISK_MODES = [
  {
    id: 'hati_hati',
    label: 'Hati-Hati',
    shortDesc: 'Risiko tertangkap turun drastis, hasil lebih kecil.',
    successBonus: 12,
    caughtMult: 0.55,
    lootMult: 0.72,
    heatMult: 0.65
  },
  {
    id: 'seimbang',
    label: 'Terukur',
    shortDesc: 'Keseimbangan antara hasil dan keamanan operasi.',
    successBonus: 0,
    caughtMult: 1.0,
    lootMult: 1.0,
    heatMult: 1.0
  },
  {
    id: 'nekat',
    label: 'Agresif',
    shortDesc: 'Hasil melonjak tajam, namun radar polisi & KPK meningkat.',
    successBonus: -10,
    caughtMult: 1.45,
    lootMult: 1.45,
    heatMult: 1.4
  }
];

export const UNDERWORLD_BRANCHES = [
  { id: 'jalanan', label: 'Kriminal Jalanan', desc: 'Aksi cepat modal nekat di jalanan dan pasar.' },
  { id: 'ormas', label: 'Ormas & Wilayah', desc: 'Bangun posko, tarik uang keamanan, dan kuasai wilayah.' },
  { id: 'mafia', label: 'Mafia Proyek (Double Life)', desc: 'Main proyek & suap diam-diam sambil pegang karier/bisnis resmi.' },
  { id: 'cuci', label: 'Cuci Uang & Pengacara', desc: 'Dinginkan radar polisi/KPK lewat pengacara dan pencucian dana.' }
];

export const UNDERWORLD_ACTIONS = [
  {
    id: 'street_copet',
    branch: 'jalanan',
    label: 'Copet & Pungli Jalanan',
    desc: 'Aksi cepat di keramaian pasar atau terminal.',
    minAge: 8,
    minRank: 0,
    baseLoot: 850000,
    baseSuccess: 72,
    baseCaught: 22,
    heatGain: 10,
    darkRepGain: 7,
    connGain: 4,
    prisonYears: 1
  },
  {
    id: 'street_curanmor',
    branch: 'jalanan',
    label: 'Jaringan Curanmor Cepat',
    desc: 'Operasi pencurian kendaraan terorganisir untuk penadah.',
    minAge: 14,
    minRank: 0,
    baseLoot: 11500000,
    baseSuccess: 62,
    baseCaught: 30,
    heatGain: 16,
    darkRepGain: 12,
    connGain: 7,
    prisonYears: 2
  },
  {
    id: 'ormas_keamanan',
    branch: 'ormas',
    label: 'Tarik Uang Keamanan Wilayah',
    desc: 'Pungut setoran rutin dari lapak dan parkir di wilayah binaan.',
    minAge: 16,
    minRank: 0,
    baseLoot: 14000000,
    baseSuccess: 70,
    baseCaught: 24,
    heatGain: 14,
    darkRepGain: 11,
    connGain: 9,
    territoryGain: 0,
    prisonYears: 2
  },
  {
    id: 'ormas_ekspansi',
    branch: 'ormas',
    label: 'Ekspansi Posko & Wilayah Baru',
    desc: 'Perluas cengkeraman wilayah untuk setoran pasif tahunan.',
    minAge: 17,
    minRank: 1,
    baseLoot: 8000000,
    baseSuccess: 64,
    baseCaught: 28,
    heatGain: 18,
    darkRepGain: 15,
    connGain: 12,
    territoryGain: 1,
    prisonYears: 2
  },
  {
    id: 'mafia_tender',
    branch: 'mafia',
    label: 'Mark-up Tender & Suap Proyek',
    desc: 'Mainkan kuota & suap proyek. Hasil +35% jika menjalankan Double Life.',
    minAge: 18,
    minRank: 0,
    doubleLifeBoost: true,
    baseLoot: 58000000,
    baseSuccess: 64,
    baseCaught: 28,
    heatGain: 22,
    darkRepGain: 16,
    connGain: 14,
    prisonYears: 4
  },
  {
    id: 'mafia_kartel',
    branch: 'mafia',
    label: 'Kartel Pengadaan & Jalur Belakang',
    desc: 'Kendalikan jaringan broker proyek bernilai ratusan juta.',
    minAge: 20,
    minRank: 2,
    doubleLifeBoost: true,
    baseLoot: 135000000,
    baseSuccess: 58,
    baseCaught: 34,
    heatGain: 26,
    darkRepGain: 20,
    connGain: 16,
    territoryGain: 1,
    prisonYears: 5
  },
  {
    id: 'clean_pengacara',
    branch: 'cuci',
    label: 'Sewa Pengacara Hitam & Hapus Jejak',
    desc: 'Bayar tim pengacara untuk meredam penyelidikan polisi/KPK.',
    minAge: 16,
    minRank: 0,
    isCleanup: true,
    baseCost: 12000000,
    heatReduction: 26
  },
  {
    id: 'clean_launder',
    branch: 'cuci',
    label: 'Cuci Uang Lewat Bisnis / Aset',
    desc: 'Samarkan aliran dana lewat pembukuan usaha (diskon 40% jika punya bisnis).',
    minAge: 18,
    minRank: 0,
    isCleanup: true,
    baseCost: 22000000,
    heatReduction: 38
  }
];

export const UNDERWORLD_MAX_OPS_PER_YEAR = 3;

export function hasDoubleLifeCover(state) {
  const hasJob = Boolean(state?.career?.jobId);
  const hasBiz = Array.isArray(state?.career?.businesses) && state.career.businesses.length > 0;
  return hasJob || hasBiz;
}

export function computeUnderworldRank(darkRep = 0, connections = 0) {
  let matched = UNDERWORLD_RANKS[0];
  for (const r of UNDERWORLD_RANKS) {
    if (darkRep >= r.minRep && connections >= r.minConn) {
      matched = r;
    }
  }
  return matched;
}

export function ensureUnderworldState(state) {
  if (!state.underworld || typeof state.underworld !== 'object') {
    state.underworld = {
      rankIdx: 0,
      rankLabel: UNDERWORLD_RANKS[0].label,
      connections: 0,
      territory: 0,
      heat: 0,
      darkRep: 0,
      totalEarned: 0,
      opsThisYear: 0,
      doubleLifeActive: false,
      lastRiskMode: 'seimbang',
      activeBranch: 'jalanan'
    };
  }
  const uw = state.underworld;
  uw.connections = clamp(Number(uw.connections) || 0, 0, 100);
  uw.territory = clamp(Number(uw.territory) || 0, 0, 12);
  uw.heat = clamp(Number(uw.heat) || 0, 0, 100);
  uw.darkRep = clamp(Number(uw.darkRep) || 0, 0, 100);
  uw.totalEarned = Math.max(0, Math.round(Number(uw.totalEarned) || 0));
  uw.opsThisYear = Math.max(0, Math.round(Number(uw.opsThisYear) || 0));
  if (!['hati_hati', 'seimbang', 'nekat'].includes(uw.lastRiskMode)) uw.lastRiskMode = 'seimbang';
  if (!UNDERWORLD_BRANCHES.some((b) => b.id === uw.activeBranch)) uw.activeBranch = 'jalanan';
  const rank = computeUnderworldRank(uw.darkRep, uw.connections);
  uw.rankIdx = rank.idx;
  uw.rankLabel = rank.label;
  uw.doubleLifeActive = Boolean(hasDoubleLifeCover(state) && (uw.darkRep > 0 || uw.connections > 0 || uw.heat > 0));
  uw.fugitive = Boolean(state.char?.fugitive || uw.fugitive);
  if (state.char) state.char.fugitive = uw.fugitive;
  return uw;
}

export function estimateUnderworldOpOdds(state, actionId, riskMode = null) {
  const uw = ensureUnderworldState(state);
  const action = UNDERWORLD_ACTIONS.find((a) => a.id === actionId);
  if (!action) return null;
  const mode = UNDERWORLD_RISK_MODES.find((m) => m.id === (riskMode || uw.lastRiskMode)) || UNDERWORLD_RISK_MODES[1];
  const year = currentYear(state);

  if (action.isCleanup) {
    const hasBiz = Array.isArray(state?.career?.businesses) && state.career.businesses.length > 0;
    const rawCost = eraCost(action.baseCost, year);
    const finalCost = action.id === 'clean_launder' && hasBiz ? Math.round(rawCost * 0.6) : rawCost;
    const heatDrop = Math.min(uw.heat, action.heatReduction + (action.id === 'clean_launder' && hasBiz ? 8 : 0));
    return {
      isCleanup: true,
      cost: finalCost,
      heatReduction: heatDrop,
      hasBizDiscount: Boolean(action.id === 'clean_launder' && hasBiz)
    };
  }

  const intel = state?.char?.stats?.kecerdasan || 50;
  const skill = state?.char?.skills?.keterampilan || 10;
  const doubleCover = hasDoubleLifeCover(state);

  const successPct = clamp(
    Math.round(
      action.baseSuccess
      + mode.successBonus
      + (intel - 50) * 0.28
      + uw.connections * 0.22
      + skill * 0.12
      - uw.heat * 0.30
    ),
    15,
    95
  );

  const caughtPct = clamp(
    Math.round(
      (action.baseCaught + uw.heat * 0.42 - uw.connections * 0.18 - (intel - 50) * 0.15)
      * mode.caughtMult
    ),
    4,
    82
  );

  const territoryMult = 1 + uw.territory * 0.12;
  const rankMult = 1 + uw.rankIdx * 0.22;
  const doubleMult = (action.doubleLifeBoost && doubleCover) ? 1.35 : 1.0;
  const estLoot = Math.round(eraCost(action.baseLoot, year) * mode.lootMult * territoryMult * rankMult * doubleMult);
  const heatGain = Math.max(4, Math.round(action.heatGain * mode.heatMult));

  return {
    isCleanup: false,
    modeId: mode.id,
    modeLabel: mode.label,
    successPct,
    caughtPct,
    estLoot,
    heatGain,
    doubleLifeBonus: Boolean(action.doubleLifeBoost && doubleCover)
  };
}

export function runUnderworldAction(state, actionId, opts = {}) {
  if (isInPrison(state)) return { ok: false, msg: 'Kamu sedang berada di dalam Lapas.' };
  const uw = ensureUnderworldState(state);
  const action = UNDERWORLD_ACTIONS.find((a) => a.id === actionId);
  if (!action) return { ok: false, msg: 'Aksi Dunia Bawah tidak dikenal.' };

  const age = state.char?.age || 0;
  if (age < action.minAge) {
    return { ok: false, msg: `Aksi ini baru terbuka di usia ${action.minAge} tahun.` };
  }
  if ((action.minRank || 0) > uw.rankIdx) {
    const reqRank = UNDERWORLD_RANKS[action.minRank]?.label || 'Lebih Tinggi';
    return { ok: false, msg: `Butuh peringkat minimal "${reqRank}" untuk aksi ini.` };
  }
  if (uw.opsThisYear >= UNDERWORLD_MAX_OPS_PER_YEAR) {
    return { ok: false, msg: `Kuota operasi Dunia Bawah tahun ini sudah habis (${UNDERWORLD_MAX_OPS_PER_YEAR}/${UNDERWORLD_MAX_OPS_PER_YEAR}).` };
  }

  if (action.branch === 'ormas' && isCharacterAbroad(state)) {
    return { ok: false, msg: 'Aksi Ormas & penguasaan wilayah lokal hanya bisa dijalankan di Indonesia. Kembali ke Indonesia terlebih dahulu.' };
  }

  const modeId = opts.riskMode || uw.lastRiskMode || 'seimbang';
  uw.lastRiskMode = modeId;
  uw.activeBranch = action.branch;
  const odds = estimateUnderworldOpOdds(state, actionId, modeId);
  const year = currentYear(state);
  const rng = getRng(state);

  // Cuci uang / Pengacara
  if (action.isCleanup) {
    if (uw.heat <= 0) {
      return { ok: false, msg: 'Radar Polisi/KPK (Heat) sudah 0%. Tidak perlu biaya pembersihan.' };
    }
    const paid = spendLiquidMoney(state, 'Lainnya', action.label, odds.cost, { mandatory: false });
    if (!paid?.ok) {
      return { ok: false, msg: paid?.msg || `Dana tunai/rekening tidak cukup (butuh ${rp(odds.cost)}).` };
    }
    const prevHeat = uw.heat;
    uw.heat = clamp(uw.heat - odds.heatReduction, 0, 100);
    uw.opsThisYear += 1;
    uw.connections = clamp(uw.connections + 3, 0, 100);
    applyStatDelta(state, { stres: -6 });
    ensureUnderworldState(state);
    addLog(state, `Aku memakai jasa ${action.label} (${rp(odds.cost)}). Radar polisi/KPK turun dari ${prevHeat}% ke ${uw.heat}%.`, { tone: 'twist' });
    return {
      ok: true,
      msg: `Heat turun ke ${uw.heat}%!`,
      resultCard: {
        title: action.label,
        body: `Jejak berhasil diredam dengan biaya ${rp(odds.cost)}. Radar Polisi/KPK turun dari ${prevHeat}% menjadi ${uw.heat}%.`,
        barLabel: 'Radar Polisi/KPK (Heat)',
        barValue: uw.heat
      }
    };
  }

  uw.opsThisYear += 1;
  const roll = typeof opts.forcedRoll === 'number' ? opts.forcedRoll : rng.int(1, 100);
  const wasDoubleLife = hasDoubleLifeCover(state);

  // 1. Tertangkap Polisi / KPK
  if (roll <= odds.caughtPct) {
    const yrs = Math.max(1, action.prisonYears + (uw.heat >= 70 ? 1 : 0));
    const prevJobTitle = state.career?.title || null;
    applyPrisonConsequences(state, yrs, action.label);
    applyStatDelta(state, { kebahagiaan: -22, repKeluarga: -20, repKampung: -24, integritas: -15 });
    uw.heat = clamp(uw.heat - 35, 10, 100);
    const sm = syncSocialMediaState(state);
    if (sm) {
      sm.doxxed = true;
      sm.doxxedUntilYear = year + 2;
    }
    setStage(state, 'penjara', 'crime', `Ditahan ${yrs} Tahun`);
    const doubleMsg = wasDoubleLife && prevJobTitle
      ? ` Kehidupan ganda (Double Life) saat menjabat sebagai ${prevJobTitle} terbongkar ke publik!`
      : '';
    addLog(state, `Operasi "${action.label}" (${odds.modeLabel}) gagal total dan aku diciduk aparat! Vonis ${yrs} tahun penjara + SKCK kotor permanen.${doubleMsg}`, { tone: 'bad' });
    ensureUnderworldState(state);
    return {
      ok: true,
      caught: true,
      msg: `Tertangkap! Vonis ${yrs} tahun.`,
      resultCard: {
        title: action.branch === 'mafia' ? 'OTT KPK / Polisi!' : 'Tertangkap Aparat!',
        body: `Operasi "${action.label}" terbongkar. Kamu divonis ${yrs} tahun kurungan, catatan SKCK kotor permanen, dan namamu viral di media.${doubleMsg}`,
        barLabel: 'Radar Polisi/KPK (Heat)',
        barValue: uw.heat
      }
    };
  }

  // 2. Operasi Berhasil
  const successThreshold = odds.caughtPct + Math.round((100 - odds.caughtPct) * (odds.successPct / 100));
  if (roll <= successThreshold) {
    const loot = odds.estLoot;
    addIncome(state, 'Lainnya', `Operasi bawah tanah (${action.label})`, loot);
    uw.totalEarned += loot;
    uw.heat = clamp(uw.heat + odds.heatGain, 0, 100);
    uw.darkRep = clamp(uw.darkRep + (action.darkRepGain || 8), 0, 100);
    uw.connections = clamp(uw.connections + (action.connGain || 5), 0, 100);
    if (action.territoryGain) {
      uw.territory = clamp(uw.territory + action.territoryGain, 0, 12);
    }
    const prevRank = uw.rankLabel;
    ensureUnderworldState(state);
    const promoted = uw.rankLabel !== prevRank;
    applyStatDelta(state, { integritas: -10, keimanan: -5, stres: 6 });
    const dlTag = odds.doubleLifeBonus ? ' (Bonus Double Life aktif!)' : '';
    const promoNote = promoted ? ` Peringkat Dunia Bawah naik menjadi ${uw.rankLabel}!` : '';
    if (uw.heat >= 60) {
      sendUnderworldRiskAlert(
        state,
        `Peringatan Panas: Radar Aparat ${uw.heat}%`,
        `Jejak operasi "${action.label}" mulai tercium! Segera sewa pengacara atau cuci uang sebelum kena gerebek.`,
        uw.heat >= 80 ? 'bad' : 'warn'
      );
    }
    addLog(state, `Operasi "${action.label}" dengan taktik ${odds.modeLabel} sukses! Mengantongi ${rp(loot)}, Radar Heat kini ${uw.heat}%.${dlTag}${promoNote}`, { tone: 'twist' });
    return {
      ok: true,
      caught: false,
      succeeded: true,
      loot,
      promoted,
      msg: `Sukses +${rp(loot)}!`,
      resultCard: {
        title: promoted ? `Naik Peringkat: ${uw.rankLabel}!` : 'Operasi Berhasil!',
        body: `Kamu mengantongi ${rp(loot)} dari "${action.label}"${dlTag}. Radar Polisi/KPK naik ke ${uw.heat}%.${promoNote}`,
        barLabel: 'Reputasi Gelap',
        barValue: uw.darkRep
      }
    };
  }

  // 3. Batal / Kabur Nyaris Tertangkap (tidak masuk penjara, tapi heat naik)
  const smallHeat = Math.max(4, Math.round(odds.heatGain * 0.55));
  uw.heat = clamp(uw.heat + smallHeat, 0, 100);
  applyStatDelta(state, { stres: 8, integritas: -4 });
  ensureUnderworldState(state);
  if (uw.heat >= 60) {
    sendUnderworldRiskAlert(
      state,
      `Sinyal Bahaya: Radar Aparat ${uw.heat}%`,
      `Pembatalan "${action.label}" membuat posisimu diawasi aparat. Pertimbangkan meredam jejak segera.`,
      uw.heat >= 80 ? 'bad' : 'warn'
    );
  }
  addLog(state, `Operasi "${action.label}" terpaksa dibatalkan di tengah jalan karena situasi terlalu panas. Untung lolos, namun Radar Heat naik ke ${uw.heat}%.`, { tone: 'warn' });
  return {
    ok: true,
    caught: false,
    succeeded: false,
    msg: 'Operasi batal, lolos dari aparat.',
    resultCard: {
      title: 'Nyaris Terbongkar!',
      body: `Situasi di lapangan tidak aman sehingga kamu membatalkan "${action.label}". Tidak ada hasil, dan Radar Polisi/KPK naik menjadi ${uw.heat}%.`,
      barLabel: 'Radar Polisi/KPK (Heat)',
      barValue: uw.heat
    }
  };
}

export function processAnnualUnderworldTurn(state, closedYear = currentYear(state)) {
  if (!state?.underworld) return { tribute: 0, raided: false };
  const uw = ensureUnderworldState(state);
  const hadOps = uw.opsThisYear > 0;
  uw.opsThisYear = 0;

  if (!state.char?.alive || isInPrison(state)) {
    uw.heat = clamp(uw.heat - 8, 0, 100);
    return { tribute: 0, raided: false };
  }

  let tribute = 0;
  if (uw.territory > 0 && uw.rankIdx >= 2) {
    tribute = Math.round(eraCost(6500000, closedYear) * uw.territory * (uw.rankIdx === 3 ? 1.45 : 1.0));
    addIncome(state, 'Lainnya', `Setoran wilayah sindikat (${uw.territory} sektor)`, tribute, { year: closedYear });
    uw.totalEarned += tribute;
    uw.heat = clamp(uw.heat + 4, 0, 100);
    addLog(state, `Jaringan ${uw.rankLabel}-ku di ${uw.territory} wilayah menyetor uang keamanan tahunan sebesar ${rp(tribute)}.`, { tone: 'twist' });
  }

  const isFugitive = Boolean(state.char?.fugitive || uw.fugitive);

  // Pendinginan pasif heat jika tidak beroperasi tahun lalu (buronan lebih sulit dingin otomatis)
  if (!hadOps && uw.heat > 0) {
    uw.heat = clamp(uw.heat - (isFugitive ? 4 : 8), 0, 100);
  } else if (uw.heat > 0) {
    uw.heat = clamp(uw.heat - (isFugitive ? 1 : 3), 0, 100);
  }

  // Jika buronan berhasil mendinginkan heat hingga <= 25 (via pengacara/shredder), status buronan mereda
  if (isFugitive && uw.heat <= 25) {
    state.char.fugitive = false;
    uw.fugitive = false;
    addLog(state, 'Jejak pelarianku berhasil diredam lewat jalur gelap dan pengacara. Status buronan resmiku tidak lagi aktif diburu.', { tone: 'twist' });
  }

  // Risiko penggerebekan jika Heat >= 82 atau berstatus Buronan (Heat >= 55)
  let raided = false;
  const raidTriggeredThreshold = isFugitive ? uw.heat >= 55 : uw.heat >= 82;
  if (raidTriggeredThreshold) {
    const rng = getRng(state);
    const raidChance = isFugitive
      ? Math.min(0.78, Math.max(0.38, (uw.heat - 35) / 80))
      : Math.min(0.65, (uw.heat - 70) / 50);
    if (rng.chance(raidChance)) {
      raided = true;
      const baseYrs = uw.rankIdx >= 2 ? 3 : 2;
      const yrs = baseYrs + (isFugitive ? 2 : 0);
      state.char.fugitive = false;
      uw.fugitive = false;
      applyPrisonConsequences(state, yrs, isFugitive ? 'penangkapan buronan lapas' : 'penggerebekan sindikat (Heat terlalu tinggi)');
      uw.heat = clamp(uw.heat - 45, 15, 100);
      applyStatDelta(state, { kebahagiaan: -20, repKampung: -20 });
      setStage(state, 'penjara', 'crime', `Ditahan ${yrs} Tahun`);
      addLog(
        state,
        isFugitive
          ? `Aparat gabungan melacak tempat persembunyian buronanmu! Kamu kembali ditangkap dan divonis ${yrs} tahun penjara.`
          : `Karena Radar Polisi/KPK terlalu panas tanpa dibersihkan, markasmu digerebek aparat! Kamu divonis ${yrs} tahun penjara.`,
        { tone: 'bad' }
      );
    }
  }

  if (!raided && (uw.heat >= 60 || state.char?.fugitive)) {
    sendUnderworldRiskAlert(
      state,
      state.char?.fugitive ? `Status Buronan Aktif (Heat ${uw.heat}%)` : `Radar Polisi/KPK Tinggi (${uw.heat}%)`,
      state.char?.fugitive
        ? 'Aparat masih menyebar foto buronanmu! Segera dinginkan Heat lewat Cuci Uang/Pengacara atau Shredder Laptop agar tidak tertangkap lagi.'
        : 'Sumber anonim mengabarkan namamu masuk pantauan tahun ini. Bersihkan jejak lewat pengacara atau lobi tertutup.',
      uw.heat >= 80 || state.char?.fugitive ? 'bad' : 'warn'
    );
  }

  ensureUnderworldState(state);
  return { tribute, raided };
}

// =====================================================================
// 2. DASHBOARD KERATON / NINGRAT
// =====================================================================

export const KERATON_MAX_ACTS_PER_YEAR = 3;

export function getKeratonTitle(state) {
  if (!state?.char?.isRoyal) return 'Warga Biasa';
  const city = getCity(state.char.cityId);
  const female = state.char.gender === 'P';
  if (city?.isBali) {
    return female ? 'Anak Agung Istri' : 'Cokorda Putra';
  }
  const age = state.char.age || 0;
  if (age >= 25) return female ? 'Gusti Kanjeng Ratu' : 'Gusti Pangeran';
  return female ? 'Raden Ajeng' : 'Raden Mas';
}

export function ensureKeratonState(state) {
  const year = currentYear(state);
  if (!state.keraton || typeof state.keraton !== 'object') {
    state.keraton = {
      influence: 55,
      privacy: 62,
      wibawa: 60,
      simpati: 58,
      actsThisYear: 0,
      totalAllowance: 0
    };
  }
  const k = state.keraton;
  k.influence = clamp(Number(k.influence) || 0, 0, 100);
  k.privacy = clamp(Number(k.privacy) || 0, 0, 100);
  k.wibawa = clamp(Number(k.wibawa) || 0, 0, 100);
  k.simpati = clamp(Number(k.simpati) || 0, 0, 100);
  k.actsThisYear = Math.max(0, Math.round(Number(k.actsThisYear) || 0));
  k.totalAllowance = Math.max(0, Math.round(Number(k.totalAllowance) || 0));
  k.title = getKeratonTitle(state);
  const mult = 0.75 + (k.wibawa / 100) * 0.75;
  k.allowance = state.char?.isRoyal ? Math.round(eraCost(24000000, year) * mult) : 0;
  return k;
}

export const KERATON_ACTIONS = [
  {
    id: 'kirab',
    label: 'Kirab Budaya Keraton',
    desc: 'Pimpin prosesi adat tahunan dan sapa rakyat sepanjang jalan.',
    minAge: 6,
    baseCost: 0
  },
  {
    id: 'baksos',
    label: 'Bakti Sosial Keraton',
    desc: 'Bagikan sembako & santunan adat untuk mendongkrak Simpati Rakyat.',
    minAge: 10,
    baseCost: 5000000
  },
  {
    id: 'mediasi',
    label: 'Mediasi Tokoh & Patronase Bisnis',
    desc: 'Gunakan wibawa ningrat untuk mediasi elite lokal & raih honor patronase.',
    minAge: 17,
    baseCost: 0
  },
  {
    id: 'skandal',
    label: 'Manajemen Privasi & Sorotan Istana',
    desc: 'Jika privasi rendah: tutup akses media; jika tinggi: gelar sorotan pers berisiko drama.',
    minAge: 15,
    baseCost: 0
  },
  {
    id: 'lepas_gelar',
    label: 'Lepas Gelar Adat (Jadi Warga Biasa)',
    desc: 'Bebas penuh dari protokol keraton, namun Tunjangan Adat berhenti permanen.',
    minAge: 17,
    baseCost: 0,
    danger: true
  }
];

export function runKeratonAction(state, actionId) {
  if (!state?.char?.isRoyal) return { ok: false, msg: 'Fitur ini khusus keluarga Trah Keraton.' };
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menjalankan tugas adat saat di Lapas.' };
  if (actionId !== 'lepas_gelar' && isCharacterAbroad(state)) {
    return { ok: false, msg: 'Tugas adat dan kegiatan Keraton hanya bisa dijalankan di Indonesia. Kembali ke Indonesia terlebih dahulu.' };
  }
  const k = ensureKeratonState(state);
  const act = KERATON_ACTIONS.find((a) => a.id === actionId);
  if (!act) return { ok: false, msg: 'Aksi Keraton tidak dikenal.' };
  if ((state.char.age || 0) < act.minAge) {
    return { ok: false, msg: `Aksi ini baru terbuka di usia ${act.minAge} tahun.` };
  }
  if (actionId !== 'lepas_gelar' && k.actsThisYear >= KERATON_MAX_ACTS_PER_YEAR) {
    return { ok: false, msg: `Agenda Keraton tahun ini sudah penuh (${KERATON_MAX_ACTS_PER_YEAR}/${KERATON_MAX_ACTS_PER_YEAR}).` };
  }

  const year = currentYear(state);
  const rng = getRng(state);

  if (actionId === 'lepas_gelar') {
    state.char.isRoyal = false;
    k.privacy = 100;
    k.allowance = 0;
    applyStatDelta(state, { kebahagiaan: 14, stres: -12, repKeluarga: -20 });
    addLog(state, 'Aku secara resmi melepas gelar adat keraton demi kebebasan penuh menentukan jalan hidup sendiri.', { tone: 'twist' });
    return {
      ok: true,
      msg: 'Gelar adat dilepas.',
      resultCard: {
        title: 'Gelar Adat Dilepas',
        body: 'Kamu kini menjalani hidup bebas sebagai warga biasa dengan privasi 100%, tanpa tunjangan adat lagi.',
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  if (actionId === 'baksos') {
    const cost = eraCost(act.baseCost, year);
    const paid = spendLiquidMoney(state, 'Lainnya', 'Bakti Sosial Keraton', cost, { mandatory: false });
    if (!paid?.ok) return { ok: false, msg: paid?.msg || `Dana tunai/rekening tidak cukup (butuh ${rp(cost)}).` };
    k.actsThisYear += 1;
    k.simpati = clamp(k.simpati + 14, 0, 100);
    k.wibawa = clamp(k.wibawa + 6, 0, 100);
    k.influence = clamp(k.influence + 6, 0, 100);
    applyStatDelta(state, { repKampung: 12, kebahagiaan: 8, keimanan: 5 });
    ensureKeratonState(state);
    addLog(state, `Aku menggelar Bakti Sosial Keraton (${rp(cost)}). Simpati rakyat melesat menjadi ${k.simpati}%.`, { tone: 'good' });
    return {
      ok: true,
      msg: 'Bakti Sosial sukses!',
      resultCard: {
        title: 'Bakti Sosial Keraton',
        body: `Bantuan ${rp(cost)} disalurkan langsung ke warga. Simpati Rakyat kini ${k.simpati}% dan Wibawa Adat ${k.wibawa}%.`,
        barLabel: 'Simpati Rakyat',
        barValue: k.simpati
      }
    };
  }

  k.actsThisYear += 1;

  if (actionId === 'kirab') {
    k.wibawa = clamp(k.wibawa + 7, 0, 100);
    k.simpati = clamp(k.simpati + 9, 0, 100);
    k.influence = clamp(k.influence + 5, 0, 100);
    k.privacy = clamp(k.privacy - 6, 0, 100);
    applyStatDelta(state, { repKampung: 10, kebahagiaan: 6, ketenaran: 4 });
    ensureKeratonState(state);
    addLog(state, `Aku memimpin Kirab Budaya sebagai ${k.title}. Warga menyambut penuh hormat (+Wibawa & Simpati).`, { tone: 'good' });
    return {
      ok: true,
      msg: 'Kirab Budaya sukses!',
      resultCard: {
        title: 'Kirab Budaya Keraton',
        body: 'Prosesi adat berlangsung khidmat. Wibawa Adat dan Simpati Rakyat meningkat pesat.',
        barLabel: 'Simpati Rakyat',
        barValue: k.simpati
      }
    };
  }

  if (actionId === 'mediasi') {
    const honor = Math.round(eraCost(14000000, year) * (0.8 + k.influence / 100));
    addIncome(state, 'Lainnya', 'Patronase bisnis & mediasi tokoh Keraton', honor);
    k.influence = clamp(k.influence + 10, 0, 100);
    k.wibawa = clamp(k.wibawa + 5, 0, 100);
    k.privacy = clamp(k.privacy - 4, 0, 100);
    let bizBonusMsg = '';
    if (Array.isArray(state.career?.businesses) && state.career.businesses.length > 0) {
      state.career.businesses.forEach((b) => {
        b.reputation = clamp((b.reputation || 50) + 6, 0, 100);
      });
      bizBonusMsg = ' Reputasi seluruh usahamu juga ikut naik berkat restu patronase!';
    }
    applyStatDelta(state, { ketenaran: 5, kecerdasan: 3 });
    ensureKeratonState(state);
    addLog(state, `Aku memediasi tokoh daerah dan membuka patronase bisnis (+${rp(honor)}). Pengaruh Keraton kini ${k.influence}%.${bizBonusMsg}`, { tone: 'good' });
    return {
      ok: true,
      msg: `Mediasi sukses (+${rp(honor)})!`,
      resultCard: {
        title: 'Patronase & Mediasi Tokoh',
        body: `Kewibawaanmu mendamaikan konflik bisnis lokal dan menghasilkan imbalan ${rp(honor)}.${bizBonusMsg}`,
        barLabel: 'Pengaruh Keraton',
        barValue: k.influence
      }
    };
  }

  if (actionId === 'skandal') {
    if (k.privacy < 50) {
      k.privacy = clamp(k.privacy + 20, 0, 100);
      k.wibawa = clamp(k.wibawa + 3, 0, 100);
      applyStatDelta(state, { stres: -8, ketenaran: -3 });
      ensureKeratonState(state);
      addLog(state, `Aku menertibkan akses media di lingkungan istana. Privasi pulih menjadi ${k.privacy}%.`, { tone: 'good' });
      return {
        ok: true,
        msg: `Privasi pulih ke ${k.privacy}%!`,
        resultCard: {
          title: 'Protokol Privasi Diperketat',
          body: `Wartawan dan kamera dijauhkan dari urusan keluarga. Privasi naik ke ${k.privacy}% dan stres menurun.`,
          barLabel: 'Privasi',
          barValue: k.privacy
        }
      };
    }
    const backfired = rng.chance(0.42);
    k.privacy = clamp(k.privacy - 18, 0, 100);
    if (backfired) {
      k.wibawa = clamp(k.wibawa - 10, 0, 100);
      k.simpati = clamp(k.simpati - 7, 0, 100);
      applyStatDelta(state, { ketenaran: 12, stres: 9, repKeluarga: -8 });
      ensureKeratonState(state);
      addLog(state, 'Sorotan media tentang kehidupan pribadiku di keraton memicu gosip dan skandal privasi! Wibawa menurun namun namaku makin viral.', { tone: 'bad' });
      return {
        ok: true,
        msg: 'Skandal privasi mencuat!',
        resultCard: {
          title: 'Skandal Privasi Istana',
          body: `Wawancara terbuka justru dipelintir tabloid. Privasi turun ke ${k.privacy}% dan Wibawa Adat berkurang, meski ketenaran naik.`,
          barLabel: 'Wibawa Adat',
          barValue: k.wibawa
        }
      };
    }
    k.simpati = clamp(k.simpati + 10, 0, 100);
    applyStatDelta(state, { ketenaran: 10, kebahagiaan: 6 });
    ensureKeratonState(state);
    addLog(state, 'Dokumenter eksklusif tentang keseharianku di keraton menuai pujian luas (+Simpati & Ketenaran).', { tone: 'good' });
    return {
      ok: true,
      msg: 'Sorotan media positif!',
      resultCard: {
        title: 'Sorotan Istana Memikat Publik',
        body: `Publik terpesona oleh sisi humanismu. Simpati Rakyat naik ke ${k.simpati}% (Privasi turun ke ${k.privacy}%).`,
        barLabel: 'Simpati Rakyat',
        barValue: k.simpati
      }
    };
  }

  return { ok: false, msg: 'Aksi Keraton tidak tersedia.' };
}

export function processAnnualKeratonTurn(state, closedYear = currentYear(state)) {
  if (!state?.char?.isRoyal) return { allowance: 0 };
  const k = ensureKeratonState(state);
  k.actsThisYear = 0;
  if (!state.char.alive || isInPrison(state)) return { allowance: 0 };

  k.privacy = clamp(k.privacy + 4, 0, 100);
  let allowance = 0;
  if ((state.char.age || 0) >= 17) {
    allowance = k.allowance;
    if (allowance > 0) {
      addIncome(state, 'Pemberian Keluarga', `Tunjangan adat Keraton (${k.title})`, allowance, { year: closedYear });
      k.totalAllowance += allowance;
      addLog(state, `Tunjangan adat tahunan sebagai ${k.title} cair sebesar ${rp(allowance)}.`, { tone: 'good' });
    }
  }
  return { allowance };
}

// =====================================================================
// 3. LINGKAR ELITE / HIGH SOCIETY (MONEY SINK SULTAN & MILIARDER)
// =====================================================================

export const ELITE_NET_WORTH_THRESHOLD = 5_000_000_000;
export const ELITE_FAME_THRESHOLD = 65;
export const ELITE_PHILANTHROPY_RIBBON_THRESHOLD = 1_000_000_000;
export const ELITE_MAX_ACTS_PER_YEAR = 3;

export function isHighSocietyUnlocked(state) {
  if (!state?.char || (state.char.age || 0) < 18) return false;
  const net = getFinanceSnapshot(state).netWorth || 0;
  const fame = state.char.hidden?.ketenaran || 0;
  const strata = state.char.strata;
  const royal = Boolean(state.char.isRoyal);
  return net >= ELITE_NET_WORTH_THRESHOLD || fame >= ELITE_FAME_THRESHOLD || strata === 'konglomerat' || royal;
}

export function ensureEliteState(state) {
  if (!state.elite || typeof state.elite !== 'object') {
    state.elite = {
      connections: state.char?.strata === 'konglomerat' ? 35 : state.char?.isRoyal ? 25 : 10,
      vipEvents: 0,
      totalPhilanthropy: 0,
      socialInfluence: state.char?.strata === 'konglomerat' ? 30 : 12,
      actsThisYear: 0,
      eliteContactCount: 0
    };
  }
  const el = state.elite;
  el.connections = clamp(Number(el.connections) || 0, 0, 100);
  el.vipEvents = Math.max(0, Math.round(Number(el.vipEvents) || 0));
  el.totalPhilanthropy = Math.max(0, Math.round(Number(el.totalPhilanthropy) || 0));
  el.socialInfluence = clamp(Number(el.socialInfluence) || 0, 0, 100);
  el.actsThisYear = Math.max(0, Math.round(Number(el.actsThisYear) || 0));
  el.eliteContactCount = Math.max(0, Math.round(Number(el.eliteContactCount) || 0));
  return el;
}

export const ELITE_ACTIONS = [
  {
    id: 'donasi_beasiswa',
    label: 'Donasi Beasiswa & Fasilitas Umum',
    desc: 'Danai beasiswa & bangun fasilitas publik. Mengubah gelar akhir hayat menjadi Filantropis Nusantara!',
    baseCost: 250_000_000
  },
  {
    id: 'arisan_golf',
    label: 'Arisan Konglomerat & Klub Golf VIP',
    desc: 'Perluas relasi miliarder, dongkrak bisnis, dan kenali calon relasi/pasangan elite baru.',
    baseCost: 150_000_000
  },
  {
    id: 'gala_pribadi',
    label: 'Gelar Gala Pribadi & Lelang Amal',
    desc: 'Tuan rumah malam gala mewah di hotel bintang lima (+Acara VIP, Ketenaran, & Pengaruh).',
    baseCost: 400_000_000
  },
  {
    id: 'lobi_tertutup',
    label: 'Lobi Lingkar Tertutup',
    desc: 'Rapat eksklusif untuk meredam Heat/Risiko OTT, menaikkan valuasi bisnis & dukungan politik.',
    baseCost: 500_000_000
  }
];

export function getEliteActionCost(state, actionId) {
  const act = ELITE_ACTIONS.find((a) => a.id === actionId);
  if (!act) return 0;
  return eraCost(act.baseCost, currentYear(state));
}

export function runEliteAction(state, actionId) {
  if (isInPrison(state)) return { ok: false, msg: 'Akses Lingkar Elite dibekukan selama di Lapas.' };
  if (!isHighSocietyUnlocked(state)) {
    return { ok: false, msg: 'Lingkar Elite terbuka saat Net Worth >= Rp 5 Miliar, Ketenaran >= 65, Konglomerat, atau Trah Keraton.' };
  }
  const el = ensureEliteState(state);
  const act = ELITE_ACTIONS.find((a) => a.id === actionId);
  if (!act) return { ok: false, msg: 'Aksi Lingkar Elite tidak dikenal.' };
  if (el.actsThisYear >= ELITE_MAX_ACTS_PER_YEAR) {
    return { ok: false, msg: `Agenda VIP tahun ini sudah penuh (${ELITE_MAX_ACTS_PER_YEAR}/${ELITE_MAX_ACTS_PER_YEAR}).` };
  }

  const year = currentYear(state);
  const cost = getEliteActionCost(state, actionId);
  const paid = spendLiquidMoney(state, 'Gaya Hidup', act.label, cost, { mandatory: false });
  if (!paid?.ok) {
    return { ok: false, msg: paid?.msg || `Dana tunai/rekening tidak cukup (butuh ${rp(cost)}).` };
  }

  el.actsThisYear += 1;
  const rng = getRng(state);
  const attireBuff = getLuxuryAttireBuff(state);
  const attireNote = attireBuff.eliteBonus > 0
    ? ` Penampilan berkelas (${(attireBuff.labels || []).join(', ')}) menambah +${attireBuff.eliteBonus} Pengaruh Sosial.`
    : '';
  if (attireBuff.eliteBonus > 0) {
    el.socialInfluence = clamp(el.socialInfluence + attireBuff.eliteBonus, 0, 100);
  }

  if (actionId === 'donasi_beasiswa') {
    el.totalPhilanthropy += cost;
    el.socialInfluence = clamp(el.socialInfluence + 14, 0, 100);
    el.connections = clamp(el.connections + 6, 0, 100);
    applyStatDelta(state, { repKampung: 16, repKeluarga: 10, kebahagiaan: 12, keimanan: 8, ketenaran: 9 });
    const legacyHit = el.totalPhilanthropy >= ELITE_PHILANTHROPY_RIBBON_THRESHOLD;
    const legacyNote = legacyHit ? ' Kontribusimu menembus ambang gelar akhir hayat "Filantropis Nusantara"!' : '';
    addLog(state, `Aku menyalurkan donasi beasiswa & fasilitas umum sebesar ${rp(cost)} (Total Filantropi: ${rp(el.totalPhilanthropy)}).${legacyNote}`, { tone: 'good' });
    return {
      ok: true,
      msg: `Filantropi +${rp(cost)}!`,
      resultCard: {
        title: 'Warisan Kebaikan Elite',
        body: `Donasi ${rp(cost)} mengharumkan namamu di masyarakat. Total Filantropi: ${rp(el.totalPhilanthropy)}.${legacyNote}${attireNote}`,
        barLabel: 'Pengaruh Sosial',
        barValue: el.socialInfluence
      }
    };
  }

  if (actionId === 'arisan_golf') {
    el.connections = clamp(el.connections + 14, 0, 100);
    el.socialInfluence = clamp(el.socialInfluence + 9, 0, 100);
    el.vipEvents += 1;
    applyStatDelta(state, { kebahagiaan: 8, stres: -7, ketenaran: 6 });

    let extraNotes = [];
    if (Array.isArray(state.career?.businesses) && state.career.businesses.length > 0) {
      state.career.businesses.forEach((b) => {
        b.reputation = clamp((b.reputation || 50) + 8, 0, 100);
        b.valuation = Math.round((b.valuation || 100000000) * 1.06);
      });
      extraNotes.push('Valuasi & reputasi bisnismu naik +6% dari obrolan di lapangan golf.');
    }

    // Kenalkan relasi konglomerat / calon pasangan elite baru (maks 3 NPC elite)
    if (el.eliteContactCount < 3 && Array.isArray(state.npcs)) {
      const gender = state.char.gender === 'L' ? (rng.chance(0.65) ? 'P' : 'L') : (rng.chance(0.65) ? 'L' : 'P');
      const city = getCity(state.char.cityId);
      const prof = pickNameProfile(rng, city?.culture || 'jawa', gender);
      const eliteNpc = createNpc(rng, {
        name: prof.fullName,
        gender,
        age: clamp((state.char.age || 28) + rng.int(-4, 5), 21, 55),
        role: 'Koneksi Konglomerat',
        group: 'friends',
        job: rng.pick(['Direktur Investasi', 'Pewaris Grup Bisnis', 'Komisaris Bank', 'Founder Unicorn']),
        monthlySalary: eraCost(rng.int(45_000_000, 110_000_000), year),
        c: rng.int(55, 72),
        t: rng.int(52, 70),
        r: rng.int(58, 76),
        isEliteContact: true
      });
      state.npcs.push(eliteNpc);
      el.eliteContactCount += 1;
      extraNotes.push(`Kamu berkenalan akrab dengan ${eliteNpc.name} (${eliteNpc.job})!`);
    }

    const extraText = extraNotes.length ? ` ${extraNotes.join(' ')}` : '';
    addLog(state, `Aku menghadiri Arisan Konglomerat & Klub Golf VIP (${rp(cost)}). Koneksi Elite naik menjadi ${el.connections}%.${extraText}`, { tone: 'good' });
    return {
      ok: true,
      msg: 'Koneksi Elite meningkat!',
      resultCard: {
        title: 'Klub Golf & Arisan Konglomerat',
        body: `Pertemuan eksklusif membuka pintu jaringan papan atas.${extraText}${attireNote}`,
        barLabel: 'Koneksi Elite',
        barValue: el.connections
      }
    };
  }

  if (actionId === 'gala_pribadi') {
    el.vipEvents += 1;
    el.socialInfluence = clamp(el.socialInfluence + 16, 0, 100);
    el.connections = clamp(el.connections + 10, 0, 100);
    el.totalPhilanthropy += Math.round(cost * 0.25);
    applyStatDelta(state, { ketenaran: 14, kebahagiaan: 10, repKeluarga: 8, repKampung: 8 });
    addLog(state, `Aku menggelar Gala Pribadi & Lelang Amal mewah (${rp(cost)}). Acara VIP ke-${el.vipEvents} sukses besar!`, { tone: 'good' });
    return {
      ok: true,
      msg: `Gala VIP #${el.vipEvents} sukses!`,
      resultCard: {
        title: 'Gala Pribadi Bintang Lima',
        body: `Seluruh tokoh papan atas dan media menyorot kemewahan malam galamu. Pengaruh Sosial melonjak ke ${el.socialInfluence}%.${attireNote}`,
        barLabel: 'Pengaruh Sosial',
        barValue: el.socialInfluence
      }
    };
  }

  if (actionId === 'lobi_tertutup') {
    el.connections = clamp(el.connections + 12, 0, 100);
    el.socialInfluence = clamp(el.socialInfluence + 11, 0, 100);
    const effects = [];
    if (state.underworld && (state.underworld.heat || 0) > 0) {
      state.underworld.heat = clamp(state.underworld.heat - 25, 0, 100);
      effects.push(`Radar Dunia Bawah turun ke ${state.underworld.heat}%`);
    }
    if (state.politics && state.career?.isPolitik) {
      state.politics.ottRisk = clamp((state.politics.ottRisk || 0) - 20, 0, 100);
      state.politics.partySupport = clamp((state.politics.partySupport || 50) + 12, 0, 100);
      effects.push(`Dukungan Partai naik ke ${state.politics.partySupport}% & Risiko OTT turun ke ${state.politics.ottRisk}%`);
    }
    if (Array.isArray(state.career?.businesses) && state.career.businesses.length > 0) {
      state.career.businesses.forEach((b) => {
        b.valuation = Math.round((b.valuation || 100000000) * 1.08);
        b.reputation = clamp((b.reputation || 50) + 6, 0, 100);
      });
      effects.push('Valuasi portofolio bisnis naik +8%');
    }
    const effMsg = effects.length ? ` Hasil nyata: ${effects.join('; ')}.` : ' Jaringan belakang layarmu makin solid.';
    addLog(state, `Aku menggelar Lobi Lingkar Tertutup (${rp(cost)}).${effMsg}`, { tone: 'twist' });
    return {
      ok: true,
      msg: 'Lobi Lingkar Tertutup tuntas!',
      resultCard: {
        title: 'Lobi Lingkar Tertutup',
        body: `Kesepakatan strategis tercapai di ruang tertutup.${effMsg}${attireNote}`,
        barLabel: 'Koneksi Elite',
        barValue: el.connections
      }
    };
  }

  return { ok: false, msg: 'Aksi Lingkar Elite tidak tersedia.' };
}

export function processAnnualEliteTurn(state) {
  if (!state?.elite) return;
  const el = ensureEliteState(state);
  el.actsThisYear = 0;
  if (!state.char?.alive || isInPrison(state)) return;
  if (el.connections >= 60 && Array.isArray(state.career?.businesses) && state.career.businesses.length > 0) {
    state.career.businesses.forEach((b) => {
      b.reputation = clamp((b.reputation || 50) + 2, 0, 100);
    });
  }
}

// =====================================================================
// 4. DASHBOARD KETENARAN (FAME) 2x2 — AKT-3
// =====================================================================

export const FAME_MAX_ACTS_PER_YEAR = 2;

export const FAME_TIERS = [
  { id: 'selebgram', minScore: 0, label: 'Selebgram Lokal' },
  { id: 'figur_publik', minScore: 35, label: 'Figur Publik' },
  { id: 'artis_nasional', minScore: 60, label: 'Artis Nasional' },
  { id: 'ikon_nusantara', minScore: 85, label: 'Ikon Nusantara' }
];

export const FAME_ACTIONS = [
  {
    id: 'fame_podcast',
    label: 'Tampil di Podcast / Talkshow Viral',
    desc: 'Bintang tamu podcast populer untuk mendongkrak ketenaran, follower medsos & honor.',
    baseCost: 0
  },
  {
    id: 'fame_brand_deal',
    label: 'Kontrak Brand Ambassador / Iklan',
    desc: 'Teken kontrak iklan nasional dengan bayaran besar sesuai skor ketenaranmu.',
    baseCost: 0
  },
  {
    id: 'fame_memoir',
    label: 'Tulis Buku / Memoar',
    desc: 'Terbitkan kisah perjalanan hidupmu untuk royalti, kecerdasan & reputasi publik.',
    baseCost: 0
  },
  {
    id: 'fame_personal_brand',
    label: 'Luncurkan Brand Pribadi',
    desc: 'Bangun lini produk personal (fashion/skincare/kuliner) yang mengalirkan royalti tahunan.',
    baseCost: 65_000_000
  },
  {
    id: 'fame_clarify',
    label: 'Konferensi Pers Klarifikasi',
    desc: 'Gelar klarifikasi terbuka untuk meredam badai doxxing dan memulihkan citra publik.',
    baseCost: 0,
    scandalOnly: true
  }
];

export function getTotalSocialFollowers(state) {
  const sm = syncSocialMediaState(state);
  if (!sm) return 0;
  const accSum = (sm.accounts || []).reduce((sum, a) => sum + Math.max(0, Math.round(Number(a?.followers) || 0)), 0);
  return Math.max(accSum, Math.max(0, Math.round(Number(sm.followers) || 0)));
}

export function getFameTier(score = 0) {
  const s = clamp(Number(score) || 0, 0, 100);
  let chosen = FAME_TIERS[0];
  for (const t of FAME_TIERS) {
    if (s >= t.minScore) chosen = t;
  }
  return chosen;
}

export function isFameUnlocked(state) {
  const age = Number(state?.char?.age) || 0;
  if (age < 16) return false;
  const score = Number(state?.char?.hidden?.ketenaran) || 0;
  const followers = getTotalSocialFollowers(state);
  return score >= 20 || followers >= 10_000;
}

export function ensureFameState(state) {
  if (!state.fame || typeof state.fame !== 'object') {
    state.fame = {
      actsThisYear: 0,
      totalEarned: 0,
      booksPublished: 0,
      scandalLevel: 0,
      personalBrand: null
    };
  }
  const f = state.fame;
  f.actsThisYear = Math.max(0, Math.round(Number(f.actsThisYear) || 0));
  f.totalEarned = Math.max(0, Math.round(Number(f.totalEarned) || 0));
  f.booksPublished = Math.max(0, Math.round(Number(f.booksPublished) || 0));
  f.scandalLevel = clamp(Math.round(Number(f.scandalLevel) || 0), 0, 100);
  if (f.personalBrand && typeof f.personalBrand === 'object') {
    f.personalBrand.active = Boolean(f.personalBrand.active);
    f.personalBrand.level = Math.max(1, Math.round(Number(f.personalBrand.level) || 1));
    f.personalBrand.name = String(f.personalBrand.name || 'Brand Pribadi');
  } else {
    f.personalBrand = null;
  }

  const doxxed = isDoxxedActive(state);
  const rep = Number(state?.char?.reputation?.kampung ?? 55);
  let imageStatus = 'Positif';
  if (doxxed || f.scandalLevel >= 60) imageStatus = 'Skandal';
  else if (f.scandalLevel >= 25 || rep < 35) imageStatus = 'Kontroversial';

  const score = clamp(Math.round(Number(state?.char?.hidden?.ketenaran) || 0), 0, 100);
  const followers = getTotalSocialFollowers(state);
  const tier = getFameTier(score);

  f.imageStatus = imageStatus;
  f.totalFollowers = followers;
  f.tierLabel = tier.label;
  f.score = score;
  return f;
}

export function getFameActionCost(state, actionId) {
  const act = FAME_ACTIONS.find((a) => a.id === actionId);
  if (!act || !act.baseCost) return 0;
  const f = ensureFameState(state);
  const year = currentYear(state);
  if (actionId === 'fame_personal_brand' && f.personalBrand?.active) {
    return eraCost(Math.round(act.baseCost * (0.75 + 0.35 * (f.personalBrand.level || 1))), year);
  }
  return eraCost(act.baseCost, year);
}

function addSocialFollowersBroadcast(state, totalGain) {
  const gain = Math.max(0, Math.round(Number(totalGain) || 0));
  if (gain <= 0) return 0;
  const sm = syncSocialMediaState(state);
  if (!sm) return 0;
  if (!Array.isArray(sm.accounts) || sm.accounts.length === 0) {
    sm.accounts = [
      { id: 'ig', name: 'Instagram', platform: 'Instagram', followers: 0, verified: false },
      { id: 'tt', name: 'TikTok', platform: 'TikTok', followers: 0, verified: false },
      { id: 'x', name: 'Twt', platform: 'Twt', followers: 0, verified: false }
    ];
    sm.active = true;
    sm.platform = 'Instagram';
  }
  const count = sm.accounts.length;
  const each = Math.floor(gain / count);
  let rem = gain - each * count;
  for (const acc of sm.accounts) {
    const add = each + (rem > 0 ? 1 : 0);
    if (rem > 0) rem -= 1;
    acc.followers = Math.max(0, Math.round((Number(acc.followers) || 0) + add));
    if (acc.followers >= 50000) acc.verified = true;
  }
  sm.followers = sm.accounts.reduce((s, a) => s + (Number(a.followers) || 0), 0);
  syncSocialMediaState(state);
  return gain;
}

export function runFameAction(state, actionId, opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) return { ok: false, msg: 'Aktivitas Ketenaran tidak tersedia selama di lapas.' };
  if (!isFameUnlocked(state)) {
    return { ok: false, msg: 'Dashboard Ketenaran terbuka mulai usia 16+ dengan Ketenaran >= 20 atau Total Follower >= 10.000.' };
  }
  const f = ensureFameState(state);
  const act = FAME_ACTIONS.find((a) => a.id === actionId);
  if (!act) return { ok: false, msg: 'Aksi Ketenaran tidak ditemukan.' };
  if (f.actsThisYear >= FAME_MAX_ACTS_PER_YEAR) {
    return { ok: false, msg: `Agenda Ketenaran tahun ini sudah penuh (${f.actsThisYear}/${FAME_MAX_ACTS_PER_YEAR}).` };
  }

  const doxxedNow = isDoxxedActive(state);
  if (actionId === 'fame_clarify' && !doxxedNow && f.imageStatus === 'Positif') {
    return { ok: false, msg: 'Citra publikmu sedang positif — tidak perlu konferensi pers klarifikasi saat ini.' };
  }

  const year = currentYear(state);
  const rng = getRng(state);
  const fameScore = clamp(Number(state.char?.hidden?.ketenaran) || 20, 0, 100);
  const scandalMult = f.imageStatus === 'Skandal' ? 0.58 : f.imageStatus === 'Kontroversial' ? 0.82 : 1.0;

  // 1. Tampil di Podcast / Talkshow Viral
  if (actionId === 'fame_podcast') {
    f.actsThisYear += 1;
    const honor = Math.round(eraCost(6_500_000 + fameScore * 240_000, year) * scandalMult);
    const fameGain = rng.int(7, 12);
    const folGain = Math.round((rng.int(4500, 14500)) * (1 + fameScore / 80));
    addIncome(state, 'Gaji', 'Honor bintang tamu Podcast / Talkshow Viral', honor);
    f.totalEarned += honor;
    addSocialFollowersBroadcast(state, folGain);
    applyStatDelta(state, { ketenaran: fameGain, kebahagiaan: 6, karisma: 2, stres: -2 });
    const updated = ensureFameState(state);
    addLog(state, `Aku tampil di Podcast & Talkshow Viral, meraih +${folGain.toLocaleString('id-ID')} follower baru dan honor ${rp(honor)}.`, { tone: 'good' });
    return {
      ok: true,
      honor,
      followersGained: folGain,
      msg: `Viral! +${folGain.toLocaleString('id-ID')} follower & +${rp(honor)}`,
      resultCard: {
        title: 'Podcast & Talkshow Viral!',
        ribbonTone: 'mint',
        body: `Cuplikan obrolanmu ramai dibagikan warganet (+${folGain.toLocaleString('id-ID')} follower medsos) dan kamu mengantongi honor ${rp(honor)}.`,
        barLabel: `Ketenaran (${updated.tierLabel})`,
        barValue: updated.score
      }
    };
  }

  // 2. Kontrak Brand Ambassador / Iklan
  if (actionId === 'fame_brand_deal') {
    f.actsThisYear += 1;
    const rawPay = eraCost(18_000_000 + fameScore * 680_000, year);
    const pay = Math.round(rawPay * scandalMult);
    addIncome(state, 'Gaji', 'Kontrak Brand Ambassador & Iklan Nasional', pay);
    f.totalEarned += pay;
    applyStatDelta(state, { ketenaran: 5, kebahagiaan: 7, penampilan: 2 });
    const updated = ensureFameState(state);
    const scandalNote = scandalMult < 1 ? ' (nilai kontrak sedikit terpotong karena citra sedang kurang prima)' : '';
    addLog(state, `Aku menandatangani kontrak Brand Ambassador & iklan nasional senilai ${rp(pay)}${scandalNote}.`, { tone: 'good' });
    return {
      ok: true,
      honor: pay,
      msg: `Kontrak BA cair +${rp(pay)}!`,
      resultCard: {
        title: 'Kontrak Brand Ambassador!',
        ribbonTone: 'mint',
        body: `Brand besar menggandengmu sebagai wajah kampanye tahun ini dengan bayaran ${rp(pay)}${scandalNote}.`,
        barLabel: `Ketenaran (${updated.tierLabel})`,
        barValue: updated.score
      }
    };
  }

  // 3. Tulis Buku / Memoar
  if (actionId === 'fame_memoir') {
    f.actsThisYear += 1;
    f.booksPublished += 1;
    const royalty = Math.round(eraCost(14_000_000 + fameScore * 340_000, year) * (0.9 + Math.min(0.4, f.booksPublished * 0.1)));
    addIncome(state, 'Lainnya', `Royalti Buku / Memoar ke-${f.booksPublished}`, royalty);
    f.totalEarned += royalty;
    applyStatDelta(state, { ketenaran: 6, kecerdasan: 4, repKampung: 6, kebahagiaan: 6 });
    const updated = ensureFameState(state);
    addLog(state, `Buku memoar ke-${f.booksPublished}-ku terbit dan laris di pasaran! Royalti awal ${rp(royalty)} masuk kas.`, { tone: 'good' });
    return {
      ok: true,
      honor: royalty,
      msg: `Memoar terbit! Royalti +${rp(royalty)}`,
      resultCard: {
        title: `Buku Memoar #${f.booksPublished} Terbit!`,
        ribbonTone: 'mint',
        body: `Kisah hidupmu menginspirasi pembaca (+Kecerdasan, +Reputasi) dan menghasilkan royalti ${rp(royalty)}.`,
        barLabel: `Ketenaran (${updated.tierLabel})`,
        barValue: updated.score
      }
    };
  }

  // 4. Luncurkan Brand Pribadi (Modal via spendLiquidMoney)
  if (actionId === 'fame_personal_brand') {
    const cost = getFameActionCost(state, actionId);
    const isUpgrade = Boolean(f.personalBrand?.active);
    const brandName = f.personalBrand?.name || `${String(state.char.name || 'Bintang').split(' ')[0]} Signature`;
    const sp = spendLiquidMoney(
      state,
      'Investasi',
      isUpgrade ? `Ekspansi Brand Pribadi (${brandName})` : `Peluncuran Brand Pribadi (${brandName})`,
      cost,
      { mandatory: false }
    );
    if (!sp?.ok) {
      return { ok: false, msg: sp?.msg || `Dana tunai/bank tidak cukup untuk modal Brand Pribadi (${rp(cost)}).` };
    }
    f.actsThisYear += 1;
    if (isUpgrade) {
      f.personalBrand.level = clamp((f.personalBrand.level || 1) + 1, 1, 5);
    } else {
      f.personalBrand = {
        active: true,
        name: brandName,
        level: 1,
        launchedYear: year
      };
    }
    const folBoost = rng.int(6000, 15000);
    addSocialFollowersBroadcast(state, folBoost);
    applyStatDelta(state, { ketenaran: 9, kebahagiaan: 10, repKampung: 5 });
    const updated = ensureFameState(state);
    addLog(
      state,
      isUpgrade
        ? `Aku mengekspansi lini Brand Pribadi "${brandName}" ke Level ${f.personalBrand.level} (${rp(cost)}). Royalti tahunan kini lebih besar!`
        : `Aku resmi meluncurkan Brand Pribadi "${brandName}" dengan modal ${rp(cost)}! Mulai tahun depan, royalti brand akan mengalir tiap tahun.`,
      { tone: 'good' }
    );
    return {
      ok: true,
      cost,
      brand: f.personalBrand,
      msg: isUpgrade ? `Brand ${brandName} naik ke Lv ${f.personalBrand.level}!` : `Brand Pribadi ${brandName} resmi meluncur!`,
      resultCard: {
        title: isUpgrade ? `Ekspansi ${brandName} (Lv ${f.personalBrand.level})` : `Brand Pribadi Meluncur!`,
        ribbonTone: 'mint',
        body: isUpgrade
          ? `Lini produk "${brandName}" makin besar (+${folBoost.toLocaleString('id-ID')} follower) dan meningkatkan royalti tahunanmu.`
          : `"${brandName}" langsung mencuri perhatian penggemar (+${folBoost.toLocaleString('id-ID')} follower) dan siap menyetor royalti tahunan setiap tutup tahun!`,
        barLabel: `Ketenaran (${updated.tierLabel})`,
        barValue: updated.score
      }
    };
  }

  // 5. Konferensi Pers Klarifikasi (Meredam doxxing / citra buruk)
  if (actionId === 'fame_clarify') {
    f.actsThisYear += 1;
    const karisma = Number(state.char?.hidden?.karisma ?? 50);
    const cerdas = Number(state.char?.stats?.kecerdasan ?? 50);
    const successChance = clamp((45 + (karisma - 45) * 0.45 + (cerdas - 45) * 0.35) / 100, 0.35, 0.90);
    const succeeded = opts.forceSuccess === true
      ? true
      : (opts.forceFail === true ? false : rng.chance(successChance));

    const sm = syncSocialMediaState(state);
    if (succeeded) {
      if (sm) {
        sm.doxxed = false;
        sm.doxxedUntilYear = 0;
        syncSocialMediaState(state);
      }
      f.scandalLevel = clamp(f.scandalLevel - 50, 0, 100);
      applyStatDelta(state, { repKampung: 10, kebahagiaan: 8, stres: -12, ketenaran: 3 });
      const updated = ensureFameState(state);
      addLog(state, 'Konferensi pers klarifikasiku berjalan lugas dan menyentuh publik! Badai doxxing mereda dan citra publikku kembali pulih.', { tone: 'good' });
      return {
        ok: true,
        clarified: true,
        msg: 'Klarifikasi sukses! Skandal & doxxing mereda.',
        resultCard: {
          title: 'Klarifikasi Publik Berhasil!',
          ribbonTone: 'mint',
          body: 'Pernyataan resmimu diterima positif oleh media dan warganet. Status doxxing langsung dicabut dan citramu berangsur pulih!',
          barLabel: `Citra Publik: ${updated.imageStatus}`,
          barValue: updated.score
        }
      };
    }

    if (sm && sm.doxxedUntilYear > year) {
      sm.doxxedUntilYear = Math.max(year, sm.doxxedUntilYear - 1);
      syncSocialMediaState(state);
    }
    f.scandalLevel = clamp(f.scandalLevel - 15, 0, 100);
    applyStatDelta(state, { stres: 5, kebahagiaan: -4 });
    const updated = ensureFameState(state);
    addLog(state, 'Konferensi pers klarifikasiku masih menuai pro-kontra di media sosial, namun setidaknya tekanan publik sedikit berkurang.', { tone: 'warn' });
    return {
      ok: true,
      clarified: false,
      msg: 'Klarifikasi kurang meyakinkan, tekanan sedikit mereda.',
      resultCard: {
        title: 'Klarifikasi Masih Tuai Pro-Kontra',
        ribbonTone: 'amber',
        body: 'Sebagian warganet belum sepenuhnya puas, namun durasi krisis sedikit terpangkas. Coba perkuat karisma atau klarifikasi ulang.',
        barLabel: `Citra Publik: ${updated.imageStatus}`,
        barValue: updated.score
      }
    };
  }

  return { ok: false, msg: 'Aksi Ketenaran tidak tersedia.' };
}

export function processAnnualFameTurn(state, closedYear = currentYear(state)) {
  if (!state?.fame && !isFameUnlocked(state)) return { royalty: 0 };
  const f = ensureFameState(state);
  f.actsThisYear = 0;

  if (!state.char?.alive || isInPrison(state)) return { royalty: 0 };

  if (!isDoxxedActive(state) && f.scandalLevel > 0) {
    f.scandalLevel = clamp(f.scandalLevel - 14, 0, 100);
  }

  let royalty = 0;
  if (f.personalBrand?.active) {
    const score = clamp(Number(state.char?.hidden?.ketenaran) || 20, 0, 100);
    const lvl = Math.max(1, Number(f.personalBrand.level) || 1);
    const scandalMult = f.imageStatus === 'Skandal' ? 0.65 : 1.0;
    royalty = Math.round(eraCost(18_000_000 + score * 480_000, closedYear) * (0.75 + 0.35 * lvl) * scandalMult);
    addIncome(state, 'Usaha', `Royalti tahunan Brand Pribadi (${f.personalBrand.name})`, royalty, { year: closedYear });
    f.totalEarned += royalty;
    addLog(state, `Brand Pribadi "${f.personalBrand.name}" (Lv ${lvl}) menyetor royalti tahunan sebesar ${rp(royalty)}.`, { tone: 'good' });
  }

  ensureFameState(state);
  return { royalty };
}

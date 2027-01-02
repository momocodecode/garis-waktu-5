import {
  INCOME_CATEGORIES, EXPENSE_CATEGORIES, LIFESTYLE_DEFAULT_ID, getLifestyleById,
  IDX_STOCKS_CATALOG, CRYPTO_COINS_CATALOG
} from '../data/finance-data.js?v=v45';
import { rp, eraCost, getSeason } from '../data/eras.js?v=v45';
import { getAbroadEconomyProfile } from '../data/abroad-jobs-data.js?v=v45';
import { currentYear, applyStatDelta, getParents, isInPrison } from './rules.js?v=v45';
import { addLog } from './journal.js?v=v45';
import { isPhonePossession, resolvePhoneMeta, isModernSmartphoneMeta } from '../data/assets-shop-data.js?v=v45';

function normalizeCategory(type, category) {
  const list = type === 'in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (list.includes(category)) return category;
  return 'Lainnya';
}

function makeTxId(year, indexOneBased) {
  return `TRX-${year}-${String(indexOneBased).padStart(3, '0')}`;
}

function getTxContext(state, year) {
  const age = state?.char?.age ?? 0;
  const ageMonths = state?.char?.ageMonths ?? 0;
  const religion = state?.char?.religion || 'Islam';
  return {
    age,
    season: getSeason(year, ageMonths, religion)
  };
}

export function ensureFinanceState(state, targetYear = null) {
  if (!state || !state.finance) return null;
  const fin = state.finance;
  const year = targetYear ?? currentYear(state);

  if (typeof fin.cash !== 'number' || Number.isNaN(fin.cash)) fin.cash = 0;
  if (typeof fin.debt !== 'number' || Number.isNaN(fin.debt)) fin.debt = 0;
  if (!fin.bankAccount || typeof fin.bankAccount !== 'object') {
    fin.bankAccount = {
      opened: false,
      type: 'none', // 'none' | 'simpel' | 'reguler'
      bankName: null,
      balance: 0,
      openedYear: null,
      dormantYears: 0
    };
  }
  if (typeof fin.bankAccount.balance !== 'number' || Number.isNaN(fin.bankAccount.balance)) fin.bankAccount.balance = 0;
  if (typeof fin.bankAccount.dormantYears !== 'number' || Number.isNaN(fin.bankAccount.dormantYears)) fin.bankAccount.dormantYears = 0;
  if (typeof fin.jhtBalance !== 'number' || Number.isNaN(fin.jhtBalance)) fin.jhtBalance = 0;
  if (typeof fin.everOwnedHouse !== 'boolean') {
    fin.everOwnedHouse = Array.isArray(fin.properties) && fin.properties.some((p) => p && !p.isLand);
  }

  // Migrasi save lama bila kas sempat minus: pindahkan minus ke Utang tanpa mengarang riwayat lama
  if (fin.cash < 0) {
    fin.debt += Math.abs(Math.round(fin.cash));
    fin.cash = 0;
  }

  if (!fin.ledger || typeof fin.ledger !== 'object') {
    fin.ledger = {};
  }
  if (!Array.isArray(fin.bankTxLog)) {
    fin.bankTxLog = Array.isArray(state?.phone?.bankTxLog) ? state.phone.bankTxLog.slice(0, 40) : [];
  }
  if (!fin.lifestyle) fin.lifestyle = LIFESTYLE_DEFAULT_ID;
  if (!fin.lastCashflow) fin.lastCashflow = { income: 0, expense: 0, net: 0 };
  if (fin.lastYearSummary === undefined) fin.lastYearSummary = null;
  if (!Array.isArray(fin.vehicles)) fin.vehicles = [];
  if (!Array.isArray(fin.properties)) fin.properties = [];
  if (!Array.isArray(fin.possessions)) fin.possessions = [];
  if (!Array.isArray(fin.loans)) fin.loans = [];
  if (typeof fin.slikCol !== 'number' || Number.isNaN(fin.slikCol)) fin.slikCol = 1;
  if (typeof fin.slikCleanYears !== 'number' || Number.isNaN(fin.slikCleanYears)) fin.slikCleanYears = 0;
  if (!Array.isArray(fin.vipPerks)) fin.vipPerks = [];
  if (!Array.isArray(fin.cookbook)) fin.cookbook = [];
  if (!fin.premiumAssets || typeof fin.premiumAssets !== 'object') {
    fin.premiumAssets = { resort: null, museum: null, garage: null, zoo: null };
  }
  if (!fin.socialMedia || typeof fin.socialMedia !== 'object') {
    fin.socialMedia = { accounts: [], followers: 0, postsThisYear: 0, doxxed: false };
  }
  if (!fin.investments || typeof fin.investments !== 'object') {
    fin.investments = { deposito: 0, reksadana: 0, saham: 0, sbn: 0, kripto: 0 };
  }
  if (typeof fin.investments.sbn !== 'number' || Number.isNaN(fin.investments.sbn)) fin.investments.sbn = 0;
  if (typeof fin.investments.kripto !== 'number' || Number.isNaN(fin.investments.kripto)) fin.investments.kripto = 0;
  if (typeof fin.investments.deposito !== 'number' || Number.isNaN(fin.investments.deposito)) fin.investments.deposito = 0;
  if (typeof fin.investments.reksadana !== 'number' || Number.isNaN(fin.investments.reksadana)) fin.investments.reksadana = 0;
  if (typeof fin.investments.saham !== 'number' || Number.isNaN(fin.investments.saham)) fin.investments.saham = 0;
  if (typeof fin.goldGrams !== 'number' || Number.isNaN(fin.goldGrams)) fin.goldGrams = 0;
  if (typeof fin.goldAvgBuyPrice !== 'number' || Number.isNaN(fin.goldAvgBuyPrice) || fin.goldAvgBuyPrice < 0) fin.goldAvgBuyPrice = 0;

  ensureYearLedger(state, year);
  return fin;
}

export function ensureYearLedger(state, year) {
  const fin = state.finance;
  const key = String(year);
  if (!fin.ledger[key]) {
    fin.ledger[key] = {
      year,
      openingBalance: Math.round(fin.cash || 0),
      totalIn: 0,
      totalOut: 0,
      closingBalance: Math.round(fin.cash || 0),
      debtAdded: 0,
      entries: []
    };
  }
  return fin.ledger[key];
}

/**
 * SATU FUNGSI PENCATAT TUNGGAL untuk semua perubahan uang di seluruh game.
 * Menjamin invarian: openingBalance + totalIn - totalOut === closingBalance === state.finance.cash
 *
 * opts:
 *  - type: 'in' | 'out'
 *  - category: salah satu INCOME_CATEGORIES / EXPENSE_CATEGORIES
 *  - desc: keterangan singkat
 *  - amount: nominal positif (>= 0)
 *  - mandatory: boolean (true = wajib -> kurangnya masuk Utang; false = pilihan -> ditolak jika kas kurang)
 *  - skipAutoDebtRepay: boolean (internal saat melunasi utang)
 */
export function recordCashTransaction(state, opts = {}) {
  const year = opts.year ?? currentYear(state);
  const fin = ensureFinanceState(state, year);
  const rec = ensureYearLedger(state, year);
  const type = opts.type === 'in' ? 'in' : 'out';
  const cat = normalizeCategory(type, opts.category || 'Lainnya');
  const desc = opts.desc || cat;
  const rawAmount = Math.max(0, Math.round(Number(opts.amount) || 0));
  const ctxMeta = getTxContext(state, year);

  if (rawAmount === 0) {
    return { ok: true, amount: 0, paidCash: 0, debtAdded: 0, debtRepaid: 0 };
  }

  if (type === 'in') {
    fin.cash += rawAmount;
    rec.totalIn += rawAmount;
    rec.closingBalance = fin.cash;
    rec.entries.push({
      id: makeTxId(year, rec.entries.length + 1),
      year,
      age: ctxMeta.age,
      season: ctxMeta.season,
      type: 'in',
      category: cat,
      desc,
      amount: rawAmount,
      billedAmount: rawAmount,
      debtAdded: 0,
      mandatory: Boolean(opts.mandatory),
      isInternalTransfer: Boolean(opts.isInternalTransfer),
      balanceAfter: fin.cash
    });

    // Potong Utang otomatis dari pemasukan berikutnya [default]
    let debtRepaid = 0;
    if (!opts.skipAutoDebtRepay && !opts.isInternalTransfer && fin.debt > 0 && fin.cash > 0) {
      debtRepaid = Math.min(fin.cash, fin.debt);
      fin.cash -= debtRepaid;
      fin.debt -= debtRepaid;
      rec.totalOut += debtRepaid;
      rec.closingBalance = fin.cash;
      rec.entries.push({
        id: makeTxId(year, rec.entries.length + 1),
        year,
        age: ctxMeta.age,
        season: ctxMeta.season,
        type: 'out',
        category: 'Lainnya',
        desc: `Potong otomatis pelunasan Utang (dari ${desc})`,
        amount: debtRepaid,
        billedAmount: debtRepaid,
        debtAdded: 0,
        mandatory: true,
        isAutoDebtRepay: true,
        balanceAfter: fin.cash
      });
    }
    syncCurrentCashflowMirror(state, year);
    return { ok: true, amount: rawAmount, paidCash: rawAmount, debtAdded: 0, debtRepaid };
  }

  // type === 'out'
  if (!opts.mandatory) {
    if (fin.cash < rawAmount) {
      const kurang = rawAmount - fin.cash;
      return {
        ok: false,
        shortfall: kurang,
        msg: `Kas tidak cukup (butuh ${rp(rawAmount)}, kurang ${rp(kurang)}).`
      };
    }
    fin.cash -= rawAmount;
    rec.totalOut += rawAmount;
    rec.closingBalance = fin.cash;
    rec.entries.push({
      id: makeTxId(year, rec.entries.length + 1),
      year,
      age: ctxMeta.age,
      season: ctxMeta.season,
      type: 'out',
      category: cat,
      desc,
      amount: rawAmount,
      billedAmount: rawAmount,
      debtAdded: 0,
      mandatory: false,
      isManualDebtRepay: Boolean(opts.isManualDebtRepay),
      isInternalTransfer: Boolean(opts.isInternalTransfer),
      balanceAfter: fin.cash
    });
    syncCurrentCashflowMirror(state, year);
    return { ok: true, amount: rawAmount, paidCash: rawAmount, debtAdded: 0, debtRepaid: 0 };
  }

  // Mandatory expense: potong kas yang ada, kekurangannya dicatat sebagai Utang!
  const paidCash = Math.min(fin.cash, rawAmount);
  const shortfall = rawAmount - paidCash;
  if (paidCash > 0) {
    fin.cash -= paidCash;
    rec.totalOut += paidCash;
  }
  if (shortfall > 0) {
    fin.debt += shortfall;
    rec.debtAdded = (rec.debtAdded || 0) + shortfall;
  }
  rec.closingBalance = fin.cash;
  rec.entries.push({
    id: makeTxId(year, rec.entries.length + 1),
    year,
    age: ctxMeta.age,
    season: ctxMeta.season,
    type: 'out',
    category: cat,
    desc: shortfall > 0 ? `${desc} (kurang ${rp(shortfall)} → masuk Utang)` : desc,
    amount: paidCash,
    billedAmount: rawAmount,
    debtAdded: shortfall,
    mandatory: true,
    balanceAfter: fin.cash
  });
  syncCurrentCashflowMirror(state, year);
  return { ok: true, amount: rawAmount, paidCash, debtAdded: shortfall, debtRepaid: 0 };
}

export function addIncome(state, category, desc, amount, opts = {}) {
  return recordCashTransaction(state, { ...opts, type: 'in', category, desc, amount });
}

export function spendMoney(state, category, desc, amount, opts = {}) {
  return recordCashTransaction(state, { ...opts, type: 'out', category, desc, amount });
}

export function recordBankTx(state, {
  channel = 'bank',
  kind = 'payment',
  desc = '',
  amount = 0,
  dir = 'out',
  year = null
} = {}) {
  const fin = ensureFinanceState(state);
  if (!fin) return null;
  const txYear = year ?? currentYear(state);
  const entry = {
    id: `btx_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    year: txYear,
    channel,
    kind,
    desc,
    amount: Math.max(0, Math.round(Number(amount) || 0)),
    dir: dir === 'in' ? 'in' : 'out'
  };
  if (!Array.isArray(fin.bankTxLog)) fin.bankTxLog = [];
  fin.bankTxLog.unshift(entry);
  if (fin.bankTxLog.length > 40) fin.bankTxLog = fin.bankTxLog.slice(0, 40);
  if (state.phone && typeof state.phone === 'object') {
    if (!Array.isArray(state.phone.bankTxLog)) state.phone.bankTxLog = [];
    state.phone.bankTxLog.unshift({ ...entry });
    if (state.phone.bankTxLog.length > 40) state.phone.bankTxLog = state.phone.bankTxLog.slice(0, 40);
  }
  return entry;
}

export function getBankTxLog(state) {
  const fin = ensureFinanceState(state);
  const finLog = Array.isArray(fin?.bankTxLog) ? fin.bankTxLog : [];
  const phoneLog = Array.isArray(state?.phone?.bankTxLog) ? state.phone.bankTxLog : [];
  if (finLog.length >= phoneLog.length) return finLog;
  return phoneLog;
}

function getPaymentCapabilities(state, year = currentYear(state)) {
  const fin = ensureFinanceState(state, year);
  const age = state?.char?.age || 0;
  const acc = fin?.bankAccount;
  const cash = Math.max(0, Math.round(fin?.cash || 0));
  const hasAnyPhone = Boolean(
    state?.phone?.owned
    || (fin?.possessions || []).some((p) => isPhonePossession(p))
  );
  const hasSmartphone = Boolean(
    (state?.phone?.owned && isModernSmartphoneMeta(state.phone))
    || (fin?.possessions || []).some((p) => isPhonePossession(p) && isModernSmartphoneMeta(resolvePhoneMeta(p)))
  );
  const isAdultRegBank = Boolean(age >= 17 && acc?.opened && acc.type === 'reguler' && !acc.dormant);
  const canUseBank = isAdultRegBank;
  const canUseMbanking = Boolean(isAdultRegBank && hasAnyPhone);
  const canUseEwallet = hasSmartphone;
  const bank = canUseBank ? Math.max(0, Math.round(acc.balance || 0)) : 0;
  const ewallet = canUseEwallet ? Math.max(0, Math.round(state?.phone?.eWalletBalance || 0)) : 0;
  return { fin, year, age, cash, bank, ewallet, hasAnyPhone, hasSmartphone, isAdultRegBank, canUseBank, canUseMbanking, canUseEwallet };
}

export function getAvailablePaymentMethods(state, amount = 0) {
  const need = Math.max(0, Math.round(Number(amount) || 0));
  const cap = getPaymentCapabilities(state);
  const methods = [
    {
      id: 'cash',
      label: 'Tunai / Dompet',
      shortLabel: 'Tunai',
      balance: cap.cash,
      affordable: cap.cash >= need,
      channel: 'cash'
    }
  ];

  if (cap.canUseBank) {
    const isMbank = cap.canUseMbanking;
    methods.push({
      id: 'bank',
      label: isMbank ? 'M-Banking / Debit' : 'ATM / Kartu Debit',
      shortLabel: isMbank ? 'M-Banking' : 'ATM/Debit',
      balance: cap.bank,
      affordable: cap.bank >= need,
      channel: isMbank ? 'mbanking' : 'bank'
    });
  }

  if (cap.canUseEwallet) {
    methods.push({
      id: 'ewallet',
      label: 'E-Wallet / QRIS',
      shortLabel: 'E-Wallet',
      balance: cap.ewallet,
      affordable: cap.ewallet >= need,
      channel: 'ewallet'
    });
  }

  if (cap.canUseBank && need > 0 && cap.cash > 0 && cap.bank > 0 && cap.cash < need && cap.bank < need && (cap.cash + cap.bank) >= need) {
    methods.push({
      id: 'split_cash_bank',
      label: 'Gabungan Tunai + Rekening',
      shortLabel: 'Gabungan',
      balance: cap.cash + cap.bank,
      affordable: true,
      channel: 'split',
      cashPart: cap.cash,
      bankPart: need - cap.cash
    });
  }

  return methods;
}

export function spendWithPaymentMethod(state, {
  method = 'auto',
  category = 'Lainnya',
  desc = 'Transaksi',
  amount = 0,
  year = null,
  mandatory = false
} = {}) {
  const txYear = year ?? currentYear(state);
  const cap = getPaymentCapabilities(state, txYear);
  const fin = cap.fin;
  const rawAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (!fin) return { ok: false, msg: 'Status keuangan tidak ditemukan.' };
  if (rawAmount === 0) {
    return { ok: true, method: method || 'cash', amount: 0, paidCash: 0, paidBank: 0, paidEwallet: 0, debtAdded: 0, debtRepaid: 0 };
  }

  const normalized = method === 'mbanking' ? 'bank' : (method === 'cod' ? 'cash' : (method || 'auto'));

  if (normalized === 'cash') {
    const sp = spendMoney(state, category, desc, rawAmount, { mandatory, year: txYear });
    return sp.ok ? { ...sp, method: 'cash', paidBank: 0, paidEwallet: 0 } : sp;
  }

  if (normalized === 'bank') {
    if (!cap.isAdultRegBank) {
      return { ok: false, msg: 'Pembayaran bank membutuhkan rekening bank reguler dewasa (e-KTP 17+).' };
    }
    if (cap.bank < rawAmount) {
      return { ok: false, shortfall: rawAmount - cap.bank, msg: `Saldo rekening tidak cukup (butuh ${rp(rawAmount)}, tersedia ${rp(cap.bank)}).` };
    }
    fin.bankAccount.balance = Math.round(cap.bank - rawAmount);
    fin.bankAccount.dormantYears = 0;
    fin.bankAccount.dormant = false;
    const ch = cap.canUseMbanking ? 'mbanking' : 'bank';
    recordBankTx(state, { channel: ch, kind: 'payment', desc, amount: rawAmount, dir: 'out', year: txYear });
    return { ok: true, method: 'bank', channel: ch, amount: rawAmount, paidCash: 0, paidBank: rawAmount, paidEwallet: 0, debtAdded: 0, debtRepaid: 0 };
  }

  if (normalized === 'ewallet') {
    if (!cap.hasSmartphone) {
      return { ok: false, msg: 'E-Wallet / QRIS membutuhkan smartphone aktif.' };
    }
    if (cap.ewallet < rawAmount) {
      return { ok: false, shortfall: rawAmount - cap.ewallet, msg: `Saldo E-Wallet tidak cukup (butuh ${rp(rawAmount)}, tersedia ${rp(cap.ewallet)}).` };
    }
    state.phone.eWalletBalance = Math.round(cap.ewallet - rawAmount);
    recordBankTx(state, { channel: 'ewallet', kind: 'payment', desc, amount: rawAmount, dir: 'out', year: txYear });
    return { ok: true, method: 'ewallet', channel: 'ewallet', amount: rawAmount, paidCash: 0, paidBank: 0, paidEwallet: rawAmount, debtAdded: 0, debtRepaid: 0 };
  }

  if (normalized === 'split_cash_bank') {
    if (!cap.isAdultRegBank) {
      return { ok: false, msg: 'Pembayaran gabungan Tunai + Rekening membutuhkan rekening bank reguler dewasa.' };
    }
    const total = cap.cash + cap.bank;
    if (total < rawAmount) {
      const kurang = rawAmount - total;
      return { ok: false, shortfall: kurang, msg: `Gabungan tunai & rekening tidak cukup (butuh ${rp(rawAmount)}, kurang ${rp(kurang)}).` };
    }
    const payCash = Math.min(cap.cash, rawAmount);
    const payBank = rawAmount - payCash;
    if (payCash > 0) {
      const sp = spendMoney(state, category, `${desc} (porsi tunai)`, payCash, { mandatory: false, year: txYear });
      if (!sp.ok) return sp;
    }
    if (payBank > 0) {
      fin.bankAccount.balance = Math.round(cap.bank - payBank);
      fin.bankAccount.dormantYears = 0;
      fin.bankAccount.dormant = false;
      const ch = cap.canUseMbanking ? 'mbanking' : 'bank';
      recordBankTx(state, { channel: ch, kind: 'payment', desc: `${desc} (porsi rekening)`, amount: payBank, dir: 'out', year: txYear });
    }
    return { ok: true, method: 'split_cash_bank', amount: rawAmount, paidCash: payCash, paidBank: payBank, paidEwallet: 0, debtAdded: 0, debtRepaid: 0 };
  }

  // mode === 'auto': cash -> bank -> split_cash_bank -> ewallet
  if (cap.cash >= rawAmount) {
    const sp = spendMoney(state, category, desc, rawAmount, { mandatory, year: txYear });
    return sp.ok ? { ...sp, method: 'cash', paidBank: 0, paidEwallet: 0 } : sp;
  }
  if (cap.canUseBank && cap.bank >= rawAmount) {
    return spendWithPaymentMethod(state, { method: 'bank', category, desc, amount: rawAmount, year: txYear, mandatory });
  }
  if (cap.canUseBank && (cap.cash + cap.bank) >= rawAmount) {
    return spendWithPaymentMethod(state, { method: 'split_cash_bank', category, desc, amount: rawAmount, year: txYear, mandatory });
  }
  if (cap.canUseEwallet && cap.ewallet >= rawAmount) {
    return spendWithPaymentMethod(state, { method: 'ewallet', category, desc, amount: rawAmount, year: txYear, mandatory });
  }

  if (mandatory) {
    const sp = spendMoney(state, category, desc, rawAmount, { mandatory: true, year: txYear });
    return sp.ok ? { ...sp, method: 'cash', paidBank: 0, paidEwallet: 0 } : sp;
  }

  const maxAvail = cap.cash + cap.bank;
  const kurang = Math.max(0, rawAmount - maxAvail);
  return {
    ok: false,
    shortfall: kurang,
    msg: cap.canUseBank
      ? `Kas & saldo rekening tidak cukup (butuh ${rp(rawAmount)}, kurang ${rp(kurang)}).`
      : `Kas tidak cukup (butuh ${rp(rawAmount)}, kurang ${rp(Math.max(0, rawAmount - cap.cash))}).`
  };
}

export function getLiquidFunds(state) {
  const fin = ensureFinanceState(state);
  if (!fin) return { cash: 0, bank: 0, ewallet: 0, total: 0 };
  const cap = getPaymentCapabilities(state);
  return {
    cash: cap.cash,
    bank: cap.bank,
    ewallet: cap.ewallet,
    total: cap.cash + cap.bank
  };
}

export function spendLiquidMoney(state, category, desc, amount, opts = {}) {
  const fin = ensureFinanceState(state);
  const rawAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (rawAmount === 0) return { ok: true, amount: 0, paidCash: 0, paidBank: 0, debtAdded: 0, debtRepaid: 0 };
  const year = opts.year ?? currentYear(state);

  if (opts.paymentMethod) {
    return spendWithPaymentMethod(state, {
      method: opts.paymentMethod,
      category,
      desc,
      amount: rawAmount,
      year,
      mandatory: Boolean(opts.mandatory)
    });
  }

  if (!opts.mandatory) {
    return spendWithPaymentMethod(state, {
      method: 'auto',
      category,
      desc,
      amount: rawAmount,
      year,
      mandatory: false
    });
  }

  const { cash, bank } = getLiquidFunds(state);
  let paidBank = 0;
  const cashShortfall = Math.max(0, rawAmount - cash);
  if (cashShortfall > 0 && bank > 0) {
    const pull = Math.min(bank, cashShortfall);
    const wd = withdrawFromBank(state, pull, { year, desc: `Tarik otomatis rekening untuk ${desc}`, systemAuto: true });
    if (wd.ok) {
      paidBank = pull;
      recordBankTx(state, { channel: state?.phone?.owned ? 'mbanking' : 'bank', kind: 'payment', desc, amount: pull, dir: 'out', year });
    }
  }

  const sp = spendMoney(state, category, desc, rawAmount, opts);
  return { ...sp, paidBank };
}

export function payAutoDebt(state) {
  const fin = ensureFinanceState(state);
  if (fin.debt <= 0) return { ok: false, msg: 'Tidak memiliki Utang.' };
  const liquid = getLiquidFunds(state).total;
  if (liquid <= 0) return { ok: false, msg: 'Dana likuid (kas & rekening) masih kosong untuk membayar Utang.' };
  const pay = Math.min(liquid, fin.debt);
  const res = spendLiquidMoney(state, 'Lainnya', 'Pembayaran Utang manual', pay, { mandatory: false, isManualDebtRepay: true });
  if (!res.ok) return res;
  fin.debt = Math.max(0, Math.round(fin.debt - pay));
  const viaBank = (res.paidBank || 0) > 0;
  addLog(state, `Aku membayar Utang sebesar ${rp(pay)}${viaBank ? ' (termasuk penarikan otomatis rekening bank)' : ''}${fin.debt === 0 ? ' hingga LUNAS!' : ` (sisa Utang ${rp(fin.debt)})`}.`, { tone: 'good' });
  return {
    ok: true,
    paid: pay,
    paidBank: res.paidBank || 0,
    msg: fin.debt === 0 ? 'Utang LUNAS!' : `Membayar Utang ${rp(pay)}.`,
    resultCard: {
      title: fin.debt === 0 ? 'Utang Lunas!' : 'Cicilan Utang Dibayar',
      body: fin.debt === 0 ? `Seluruh Utang sebesar ${rp(pay)} telah dilunasi.` : `Dibayar ${rp(pay)}. Sisa Utang: ${rp(fin.debt)}.`,
      barLabel: 'Stres',
      barValue: state.char.hidden.stres
    }
  };
}

function syncCurrentCashflowMirror(state, year) {
  const rec = state.finance.ledger?.[String(year)];
  if (!rec) return;
  if (!state.finance.lastYearSummary) {
    state.finance.lastCashflow = {
      income: rec.totalIn,
      expense: rec.totalOut,
      net: rec.totalIn - rec.totalOut
    };
  }
}

function enrichYearEntries(rec) {
  let running = Math.round(rec.openingBalance || 0);
  return (rec.entries || []).map((e, idx) => {
    const amt = Math.round(e.amount || 0);
    if (e.type === 'in') running += amt;
    else running -= amt;
    const balanceAfter = typeof e.balanceAfter === 'number' ? e.balanceAfter : running;
    return {
      ...e,
      id: e.id || makeTxId(rec.year, idx + 1),
      seq: idx + 1,
      year: e.year ?? rec.year,
      billedAmount: e.billedAmount ?? amt,
      debtAdded: e.debtAdded || 0,
      balanceAfter
    };
  });
}

export function getYearBreakdown(state, year) {
  ensureFinanceState(state, year);
  const rec = state.finance.ledger?.[String(year)];
  if (!rec) return null;

  const inByCat = {};
  const outByCat = {};
  const outBilledByCat = {};
  for (const c of INCOME_CATEGORIES) inByCat[c] = 0;
  for (const c of EXPENSE_CATEGORIES) { outByCat[c] = 0; outBilledByCat[c] = 0; }

  const entries = enrichYearEntries(rec);
  for (const e of entries) {
    if (e.type === 'in') {
      inByCat[e.category] = (inByCat[e.category] || 0) + (e.amount || 0);
    } else {
      outByCat[e.category] = (outByCat[e.category] || 0) + (e.amount || 0);
      outBilledByCat[e.category] = (outBilledByCat[e.category] || 0) + (e.billedAmount ?? e.amount ?? 0);
    }
  }

  let topExpenseCat = null;
  let topExpenseAmt = 0;
  for (const [cat, amt] of Object.entries(outBilledByCat)) {
    if (amt > topExpenseAmt) {
      topExpenseAmt = amt;
      topExpenseCat = cat;
    }
  }

  const extIn = entries.filter((e) => e.type === 'in' && !e.isInternalTransfer).reduce((s, e) => s + (e.amount || 0), 0);
  const extOut = entries.filter((e) => e.type === 'out' && !e.isInternalTransfer).reduce((s, e) => s + (e.amount || 0), 0);
  const net = rec.totalIn - rec.totalOut;
  const savingRate = extIn > 0 ? Math.round(((extIn - extOut) / extIn) * 100) : null;
  const prevRec = state.finance.ledger?.[String(year - 1)] || null;
  const prevClosing = prevRec ? prevRec.closingBalance : null;
  const vsPrev = prevClosing !== null ? (rec.closingBalance - prevClosing) : null;

  return {
    year: rec.year,
    isAllYears: false,
    openingBalance: rec.openingBalance,
    totalIn: rec.totalIn,
    totalOut: rec.totalOut,
    closingBalance: rec.closingBalance,
    net,
    savingRate,
    vsPrev,
    prevYear: prevRec ? prevRec.year : null,
    debtAdded: rec.debtAdded || 0,
    inByCat,
    outByCat,
    outBilledByCat,
    topExpenseCat,
    topExpenseAmt,
    entries
  };
}

export function getAllTimeBreakdown(state) {
  ensureFinanceState(state);
  const yearsAsc = listLedgerYears(state).slice().sort((a, b) => a - b);
  if (!yearsAsc.length) return null;

  const first = state.finance.ledger[String(yearsAsc[0])];
  const last = state.finance.ledger[String(yearsAsc[yearsAsc.length - 1])];

  const inByCat = {};
  const outByCat = {};
  const outBilledByCat = {};
  for (const c of INCOME_CATEGORIES) inByCat[c] = 0;
  for (const c of EXPENSE_CATEGORIES) { outByCat[c] = 0; outBilledByCat[c] = 0; }

  let totalIn = 0;
  let totalOut = 0;
  let debtAdded = 0;
  const entries = [];

  for (const y of yearsAsc) {
    const rec = state.finance.ledger[String(y)];
    if (!rec) continue;
    totalIn += rec.totalIn || 0;
    totalOut += rec.totalOut || 0;
    debtAdded += rec.debtAdded || 0;
    const enriched = enrichYearEntries(rec);
    for (const e of enriched) {
      entries.push(e);
      if (e.type === 'in') {
        inByCat[e.category] = (inByCat[e.category] || 0) + (e.amount || 0);
      } else {
        outByCat[e.category] = (outByCat[e.category] || 0) + (e.amount || 0);
        outBilledByCat[e.category] = (outBilledByCat[e.category] || 0) + (e.billedAmount ?? e.amount ?? 0);
      }
    }
  }

  let topExpenseCat = null;
  let topExpenseAmt = 0;
  for (const [cat, amt] of Object.entries(outBilledByCat)) {
    if (amt > topExpenseAmt) {
      topExpenseAmt = amt;
      topExpenseCat = cat;
    }
  }

  const net = totalIn - totalOut;
  const savingRate = totalIn > 0 ? Math.round((net / totalIn) * 100) : null;

  return {
    year: `${yearsAsc[0]}–${yearsAsc[yearsAsc.length - 1]}`,
    isAllYears: true,
    yearCount: yearsAsc.length,
    openingBalance: first.openingBalance,
    totalIn,
    totalOut,
    closingBalance: last.closingBalance,
    net,
    savingRate,
    vsPrev: null,
    prevYear: null,
    debtAdded,
    inByCat,
    outByCat,
    outBilledByCat,
    topExpenseCat,
    topExpenseAmt,
    entries
  };
}

export function ensureMarketState(state, { migrateLegacySaham = false } = {}) {
  const fin = ensureFinanceState(state);
  const year = currentYear(state);
  if (!fin.market || typeof fin.market !== 'object') {
    fin.market = {
      initializedYear: year,
      stocks: {},
      crypto: {},
      cryptoSentiment: 'normal',
      marketNews: [],
      pendingSignals: [],
      lastAnnualSummary: null,
      legacySahamMigrated: false
    };
  }
  const m = fin.market;
  if (!m.stocks || typeof m.stocks !== 'object') m.stocks = {};
  if (!m.crypto || typeof m.crypto !== 'object') m.crypto = {};
  if (!Array.isArray(m.marketNews)) m.marketNews = [];
  if (!Array.isArray(m.pendingSignals)) m.pendingSignals = [];
  if (!['bull', 'normal', 'bear'].includes(m.cryptoSentiment)) m.cryptoSentiment = 'normal';

  // Dynamic gold price (safe-haven asset) with annual history capped at 40 points
  const goldBase = Math.max(50000, Math.round(eraCost(1450000, year)));
  if (!Number.isFinite(m.goldPrice) || m.goldPrice < 10000) {
    const seedFactors = [0.86, 0.89, 0.91, 0.95, 0.97, 1.0];
    m.goldHistory = seedFactors.map((f) => Math.max(50000, Math.round(goldBase * f)));
    m.goldPrice = m.goldHistory[m.goldHistory.length - 1];
    m.goldPrevPrice = m.goldHistory[m.goldHistory.length - 2];
    m.goldLastChangePct = Math.round(((m.goldPrice - m.goldPrevPrice) / Math.max(1, m.goldPrevPrice)) * 1000) / 10;
  } else {
    m.goldPrice = Math.round(m.goldPrice);
    if (!Number.isFinite(m.goldPrevPrice) || m.goldPrevPrice < 10000) m.goldPrevPrice = m.goldPrice;
    if (!Number.isFinite(m.goldLastChangePct)) m.goldLastChangePct = 0;
    if (!Array.isArray(m.goldHistory) || m.goldHistory.length === 0) m.goldHistory = [m.goldPrice];
    if (m.goldHistory.length > 40) m.goldHistory = m.goldHistory.slice(-40);
  }

  // Seed deterministic initial 6-point price history so SVG chart looks rich right away
  for (const tpl of IDX_STOCKS_CATALOG) {
    const existing = m.stocks[tpl.code];
    const eraBase = Math.max(50, Math.round(eraCost(tpl.basePrice, year)));
    if (!existing || typeof existing !== 'object') {
      const seedFactors = [0.84, 0.89, 0.93, 0.91, 0.97, 1.0];
      const hist = seedFactors.map((f) => Math.max(50, Math.round(eraBase * f)));
      m.stocks[tpl.code] = {
        code: tpl.code,
        name: tpl.name,
        sector: tpl.sector,
        sectorLabel: tpl.sectorLabel,
        riskLevel: tpl.riskLevel,
        riskLabel: tpl.riskLabel,
        dividendYield: tpl.dividendYield,
        price: hist[hist.length - 1],
        prevPrice: hist[hist.length - 2],
        lastChangePct: Math.round(((hist[hist.length - 1] - hist[hist.length - 2]) / Math.max(1, hist[hist.length - 2])) * 1000) / 10,
        history: hist,
        ownedShares: 0,
        avgBuyPrice: 0
      };
    } else {
      existing.code = tpl.code;
      existing.name = tpl.name;
      existing.sector = tpl.sector;
      existing.sectorLabel = tpl.sectorLabel;
      existing.riskLevel = tpl.riskLevel;
      existing.riskLabel = tpl.riskLabel;
      existing.dividendYield = tpl.dividendYield;
      if (!Number.isFinite(existing.price) || existing.price < 1) existing.price = eraBase;
      if (!Number.isFinite(existing.prevPrice) || existing.prevPrice < 1) existing.prevPrice = existing.price;
      if (!Number.isFinite(existing.lastChangePct)) existing.lastChangePct = 0;
      if (!Array.isArray(existing.history) || existing.history.length === 0) existing.history = [existing.price];
      if (existing.history.length > 40) existing.history = existing.history.slice(-40);
      if (!Number.isFinite(existing.ownedShares) || existing.ownedShares < 0) existing.ownedShares = 0;
      if (!Number.isFinite(existing.avgBuyPrice) || existing.avgBuyPrice < 0) existing.avgBuyPrice = 0;
    }
  }

  for (const tpl of CRYPTO_COINS_CATALOG) {
    const existing = m.crypto[tpl.code];
    const eraBase = Math.max(10, Math.round(eraCost(tpl.basePrice, year)));
    if (!existing || typeof existing !== 'object') {
      const seedFactors = [0.62, 0.95, 0.72, 1.12, 0.88, 1.0];
      const hist = seedFactors.map((f) => Math.max(10, Math.round(eraBase * f)));
      m.crypto[tpl.code] = {
        code: tpl.code,
        name: tpl.name,
        riskLevel: tpl.riskLevel,
        riskLabel: tpl.riskLabel,
        price: hist[hist.length - 1],
        prevPrice: hist[hist.length - 2],
        lastChangePct: Math.round(((hist[hist.length - 1] - hist[hist.length - 2]) / Math.max(1, hist[hist.length - 2])) * 1000) / 10,
        history: hist,
        ownedUnits: 0,
        avgBuyPrice: 0
      };
    } else {
      existing.code = tpl.code;
      existing.name = tpl.name;
      existing.riskLevel = tpl.riskLevel;
      existing.riskLabel = tpl.riskLabel;
      if (!Number.isFinite(existing.price) || existing.price < 1) existing.price = eraBase;
      if (!Number.isFinite(existing.prevPrice) || existing.prevPrice < 1) existing.prevPrice = existing.price;
      if (!Number.isFinite(existing.lastChangePct)) existing.lastChangePct = 0;
      if (!Array.isArray(existing.history) || existing.history.length === 0) existing.history = [existing.price];
      if (existing.history.length > 40) existing.history = existing.history.slice(-40);
      if (!Number.isFinite(existing.ownedUnits) || existing.ownedUnits < 0) existing.ownedUnits = 0;
      if (!Number.isFinite(existing.avgBuyPrice) || existing.avgBuyPrice < 0) existing.avgBuyPrice = 0;
    }
  }

  // Safely migrate legacy lump-sum `finance.investments.saham` into BCNA blue-chip shares on save load / market open
  const currentStocksVal = Object.values(m.stocks).reduce((s, st) => s + Math.round((st.ownedShares || 0) * (st.price || 0)), 0);
  const legacySaham = Math.max(0, Math.round(Number(fin.investments?.saham) || 0));
  if (migrateLegacySaham && legacySaham > 0 && currentStocksVal === 0 && !m.legacySahamMigrated) {
    const bcna = m.stocks.BCNA;
    if (bcna && bcna.price > 0) {
      bcna.ownedShares = Math.round((legacySaham / bcna.price) * 10000) / 10000;
      bcna.avgBuyPrice = bcna.price;
      m.legacySahamMigrated = true;
    }
  }

  return m;
}

export function getMarketPortfolioSummary(state) {
  const m = ensureMarketState(state);
  const catalogCodes = new Set(IDX_STOCKS_CATALOG.map((tpl) => tpl.code));
  const catalogStocks = IDX_STOCKS_CATALOG.map((tpl) => m.stocks[tpl.code]).filter(Boolean);
  const ipoStocks = Object.values(m.stocks || {}).filter((st) => st && st.isPlayerIpo && !catalogCodes.has(st.code));
  const stocksList = [...ipoStocks, ...catalogStocks];
  const cryptoList = CRYPTO_COINS_CATALOG.map((tpl) => m.crypto[tpl.code]).filter(Boolean);

  let stocksValue = 0;
  let stocksCost = 0;
  for (const st of stocksList) {
    const val = Math.round((st.ownedShares || 0) * (st.price || 0));
    const cost = Math.round((st.ownedShares || 0) * (st.avgBuyPrice || 0));
    stocksValue += val;
    stocksCost += cost;
  }

  let cryptoValue = 0;
  let cryptoCost = 0;
  for (const c of cryptoList) {
    const val = Math.round((c.ownedUnits || 0) * (c.price || 0));
    const cost = Math.round((c.ownedUnits || 0) * (c.avgBuyPrice || 0));
    cryptoValue += val;
    cryptoCost += cost;
  }

  const sortedCrypto = [...cryptoList].sort((a, b) => (b.lastChangePct || 0) - (a.lastChangePct || 0));
  const topMover = sortedCrypto[0] || null;
  const worstDrop = sortedCrypto[sortedCrypto.length - 1] || null;

  return {
    stocks: stocksList,
    crypto: cryptoList,
    stocksValue,
    stocksCost,
    stocksPnlPct: stocksCost > 0 ? Math.round(((stocksValue - stocksCost) / stocksCost) * 1000) / 10 : 0,
    cryptoValue,
    cryptoCost,
    cryptoPnlPct: cryptoCost > 0 ? Math.round(((cryptoValue - cryptoCost) / cryptoCost) * 1000) / 10 : 0,
    cryptoSentiment: m.cryptoSentiment || 'normal',
    topMover,
    worstDrop,
    marketNews: m.marketNews || []
  };
}

export function getGoldUnitPrice(state, targetYear = null) {
  const fin = state?.finance;
  const live = Number(fin?.market?.goldPrice);
  if (Number.isFinite(live) && live >= 10000) return Math.round(live);
  const year = targetYear ?? currentYear(state);
  return Math.max(50000, Math.round(eraCost(1450000, year)));
}

export function getFinanceSnapshot(state) {
  const fin = ensureFinanceState(state);
  const year = currentYear(state);
  const goldUnitPrice = getGoldUnitPrice(state, year);

  const cash = Math.round(fin.cash || 0);
  const bankBalance = Math.round(fin.bankAccount?.balance || 0);
  const eWalletBalance = Math.max(0, Math.round(state?.phone?.eWalletBalance || 0));
  const jhtBalance = Math.round(fin.jhtBalance || 0);
  const vehiclesTotal = (fin.vehicles || []).reduce((s, v) => s + Math.round(v.value || 0), 0);
  const propertiesTotal = (fin.properties || []).reduce((s, p) => s + Math.round(p.value || 0), 0);
  const possessionsTotal = (fin.possessions || []).reduce((s, x) => s + Math.round(x.value || 0), 0);
  const premiumAssetsTotal = Object.values(fin.premiumAssets || {}).reduce((s, a) => s + Math.round(a?.value || 0), 0);
  const goldValue = Math.round((fin.goldGrams || 0) * goldUnitPrice);
  const deposito = Math.round(fin.investments?.deposito || 0);
  const reksadana = Math.round(fin.investments?.reksadana || 0);
  const sbn = Math.round(fin.investments?.sbn || 0);
  let marketStocksVal = 0;
  let marketCryptoVal = 0;
  if (fin.market?.stocks) {
    marketStocksVal = Object.values(fin.market.stocks).reduce((s, st) => s + Math.round((st?.ownedShares || 0) * (st?.price || 0)), 0);
  }
  if (fin.market?.crypto) {
    marketCryptoVal = Object.values(fin.market.crypto).reduce((s, c) => s + Math.round((c?.ownedUnits || 0) * (c?.price || 0)), 0);
  }
  const saham = marketStocksVal > 0 ? marketStocksVal : Math.round(fin.investments?.saham || 0);
  const kripto = marketCryptoVal > 0 ? marketCryptoVal : Math.round(fin.investments?.kripto || 0);
  const investmentsTotal = deposito + reksadana + saham + sbn + kripto;
  const businesses = state?.career?.businesses || [];
  const businessCashTotal = businesses.reduce((s, b) => s + Math.max(0, Math.round(b.cashBox || 0)), 0);
  const businessEquityTotal = businesses.reduce((s, b) => {
    if (!b || !b.valuation) return s;
    const hasListedIpoStock = Boolean(b.ipoListed && b.ipoCode && (fin.market?.stocks?.[b.ipoCode]?.ownedShares || 0) > 0);
    if (hasListedIpoStock) return s; // sudah dihitung lewat nilai saham IPO di Bursa IDX
    const pct = typeof b.shareOwnedPct === 'number' ? b.shareOwnedPct : 100;
    return s + Math.max(0, Math.round(b.valuation * (pct / 100)));
  }, 0);
  const blockedAccountAmount = Math.max(0, Math.round(state?.char?.visa?.blockedAccountAmount || 0));

  const totalAssets = cash + bankBalance + eWalletBalance + jhtBalance + vehiclesTotal + propertiesTotal + possessionsTotal + premiumAssetsTotal + goldValue + investmentsTotal + businessCashTotal + businessEquityTotal + blockedAccountAmount;

  const autoDebt = Math.round(fin.debt || 0);
  const loansTotal = (fin.loans || []).reduce((s, l) => s + Math.round(l.amount || 0), 0);
  const totalLiabilities = autoDebt + loansTotal;
  const netWorth = totalAssets - totalLiabilities;
  const debtRatio = totalAssets > 0 ? Math.round((totalLiabilities / totalAssets) * 100) : (totalLiabilities > 0 ? 100 : 0);

  return {
    year,
    cash,
    bankAccount: fin.bankAccount,
    bankBalance,
    eWalletBalance,
    jhtBalance,
    vehicles: fin.vehicles || [],
    vehiclesTotal,
    properties: fin.properties || [],
    propertiesTotal,
    possessions: fin.possessions || [],
    possessionsTotal,
    premiumAssets: fin.premiumAssets || {},
    premiumAssetsTotal,
    goldGrams: fin.goldGrams || 0,
    goldUnitPrice,
    goldAvgBuyPrice: Math.round(fin.goldAvgBuyPrice || 0),
    goldHistory: Array.isArray(fin.market?.goldHistory) && fin.market.goldHistory.length ? fin.market.goldHistory : [goldUnitPrice],
    goldValue,
    investments: { deposito, reksadana, saham, sbn, kripto },
    investmentsTotal,
    businesses,
    businessCashTotal,
    businessEquityTotal,
    blockedAccountAmount,
    totalAssets,
    autoDebt,
    loans: fin.loans || [],
    loansTotal,
    totalLiabilities,
    netWorth,
    debtRatio,
    slikCol: fin.slikCol || 1
  };
}

// ===== REKENING BANK (SIMPEL PELAJAR 6–16 / REGULER 17+ DENGAN e-KTP) =====
export function openBankAccount(state, { bankName = 'Bank Nusantara', initialDeposit = null, type = null, parentConsent = false } = {}) {
  const fin = ensureFinanceState(state);
  const age = state?.char?.age || 0;
  const year = currentYear(state);
  const hasKtp = Boolean(state?.char?.licenses?.ktp);

  if (fin.bankAccount.opened && fin.bankAccount.type === 'reguler') {
    return { ok: false, msg: 'Kamu sudah memiliki rekening bank reguler aktif.' };
  }

  // Pisahkan jalur SimPel (usia 6-16) vs Reguler (17+ wajib e-KTP)
  const explicitSimpel = type === 'simpel';
  const explicitReguler = type === 'reguler';
  const wantSimpel = explicitSimpel || (!explicitReguler && age < 17);

  if (fin.bankAccount.opened && fin.bankAccount.type === 'simpel' && (wantSimpel || (explicitReguler && age < 17))) {
    return { ok: false, msg: 'Kamu sudah memiliki Tabungan Pelajar (SimPel) aktif.' };
  }

  if (explicitReguler && age >= 17 && !hasKtp) {
    return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu untuk membuka rekening bank reguler.' };
  }
  if (explicitReguler && age < 17) {
    // Tetap dukung fallback SimPel jika diminta reguler di usia <17, tetapi tetap cek parentConsent!
    if (age < 6) {
      return { ok: false, msg: 'Tabungan Pelajar (SimPel) baru terbuka mulai usia 6 tahun.' };
    }
    if (state.char.kkStatus === 'dicoret' && !parentConsent) {
      return { ok: false, msg: 'Tidak bisa membuka Tabungan Pelajar (SimPel) tanpa wali/izin orang tua.' };
    }
    if (getParents(state).length > 0 && !parentConsent) {
      return { ok: false, msg: 'Tabungan Pelajar (SimPel) memerlukan izin orang tua/wali.' };
    }
    const minInitFb = eraCost(50000, year);
    const depFb = initialDeposit == null ? minInitFb : Math.max(0, Math.round(initialDeposit));
    if (depFb < minInitFb) return { ok: false, msg: `Setoran awal minimal Tabungan Pelajar ${rp(minInitFb)}.` };
    if (fin.cash < depFb) return { ok: false, msg: `Uang tunai tidak cukup untuk setoran awal ${rp(depFb)}.` };
    spendMoney(state, 'Lainnya', `Setoran awal Tabungan Pelajar (${bankName})`, depFb, { mandatory: false, isInternalTransfer: true });
    fin.bankAccount = { opened: true, type: 'simpel', bankName, balance: depFb, openedYear: year, dormantYears: 0, dormant: false };
    addLog(state, `Aku membuka Tabungan Pelajar (SimPel) di ${bankName} dengan setoran awal ${rp(depFb)}.`, { tone: 'good' });
    return { ok: true, bankAccount: fin.bankAccount, msg: `Tabungan Pelajar ${bankName} aktif!` };
  }

  if (wantSimpel) {
    if (age < 6 || age >= 17) {
      return { ok: false, msg: 'Tabungan Pelajar (SimPel) hanya untuk usia 6–16 tahun. Usia 17+ wajib membuka rekening reguler dengan e-KTP.' };
    }
    if (state.char.kkStatus === 'dicoret' && !parentConsent) {
      return { ok: false, msg: 'Tidak bisa membuka Tabungan Pelajar (SimPel) saat dicoret dari KK tanpa wali/izin resmi.' };
    }
    if (getParents(state).length > 0 && !parentConsent) {
      return { ok: false, msg: 'Tabungan Pelajar (SimPel) memerlukan izin orang tua/wali.' };
    }
    const minInit = eraCost(50000, year);
    const dep = initialDeposit == null ? minInit : Math.max(0, Math.round(initialDeposit));
    if (dep < minInit) return { ok: false, msg: `Setoran awal minimal Tabungan Pelajar ${rp(minInit)}.` };
    if (fin.cash < dep) return { ok: false, msg: `Uang tunai tidak cukup untuk setoran awal ${rp(dep)}.` };
    spendMoney(state, 'Lainnya', `Setoran awal Tabungan Pelajar (${bankName})`, dep, { mandatory: false, isInternalTransfer: true });
    fin.bankAccount = { opened: true, type: 'simpel', bankName, balance: dep, openedYear: year, dormantYears: 0, dormant: false };
    addLog(state, `Aku membuka Tabungan Pelajar (SimPel) di ${bankName} dengan setoran awal ${rp(dep)}.`, { tone: 'good' });
    return { ok: true, bankAccount: fin.bankAccount, msg: `Tabungan Pelajar ${bankName} aktif!` };
  }

  if (!hasKtp) {
    return { ok: false, msg: 'Wajib memiliki e-KTP terlebih dahulu untuk membuka rekening bank reguler.' };
  }
  const minInit = eraCost(250000, year);
  const dep = initialDeposit == null ? minInit : Math.max(0, Math.round(initialDeposit));
  if (dep < minInit) return { ok: false, msg: `Setoran awal minimal rekening reguler ${rp(minInit)}.` };
  if (fin.cash < dep) return { ok: false, msg: `Uang tunai tidak cukup untuk setoran awal ${rp(dep)}.` };
  const carryOver = fin.bankAccount.opened ? Math.round(fin.bankAccount.balance || 0) : 0;
  spendMoney(state, 'Lainnya', `Setoran awal rekening ${bankName}`, dep, { mandatory: false, isInternalTransfer: true });
  fin.bankAccount = { opened: true, type: 'reguler', bankName, balance: carryOver + dep, openedYear: year, dormantYears: 0, dormant: false };
  addLog(state, `Aku membuka rekening tabungan reguler di ${bankName} dengan saldo awal ${rp(fin.bankAccount.balance)}.`, { tone: 'good' });
  return { ok: true, bankAccount: fin.bankAccount, msg: `Rekening reguler ${bankName} aktif!` };
}

export function depositToBank(state, amount, opts = {}) {
  if (!opts?.systemAuto && isInPrison(state)) {
    return { ok: false, msg: 'Tidak dapat melakukan transaksi rekening bank selama menjalani masa tahanan.' };
  }
  const fin = ensureFinanceState(state);
  if (!fin.bankAccount.opened) return { ok: false, msg: 'Kamu belum memiliki rekening bank.' };
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { ok: false, msg: 'Nominal setor harus lebih dari 0.' };
  if (fin.cash < amt) return { ok: false, msg: `Uang tunai tidak cukup (tersedia ${rp(fin.cash)}).` };
  spendMoney(state, 'Lainnya', opts.desc || `Setor tunai ke ${fin.bankAccount.bankName || 'bank'}`, amt, { mandatory: false, isInternalTransfer: true, year: opts.year });
  fin.bankAccount.balance = Math.round((fin.bankAccount.balance || 0) + amt);
  fin.bankAccount.dormantYears = 0;
  fin.bankAccount.dormant = false;
  return { ok: true, balance: fin.bankAccount.balance, msg: `Berhasil setor ${rp(amt)}.` };
}

export function withdrawFromBank(state, amount, opts = {}) {
  if (!opts?.systemAuto && isInPrison(state)) {
    return { ok: false, msg: 'Tidak dapat melakukan transaksi rekening bank selama menjalani masa tahanan.' };
  }
  const fin = ensureFinanceState(state);
  if (!fin.bankAccount.opened) return { ok: false, msg: 'Kamu belum memiliki rekening bank.' };
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { ok: false, msg: 'Nominal tarik harus lebih dari 0.' };
  if ((fin.bankAccount.balance || 0) < amt) return { ok: false, msg: `Saldo rekening tidak cukup (tersedia ${rp(fin.bankAccount.balance || 0)}).` };
  fin.bankAccount.balance = Math.round(fin.bankAccount.balance - amt);
  fin.bankAccount.dormantYears = 0;
  fin.bankAccount.dormant = false;
  addIncome(state, 'Lainnya', opts.desc || `Tarik tunai dari ${fin.bankAccount.bankName || 'bank'}`, amt, { isInternalTransfer: true, year: opts.year, skipAutoDebtRepay: true });
  return { ok: true, balance: fin.bankAccount.balance, msg: `Berhasil tarik ${rp(amt)}.` };
}

export function coverShortfallFromAdultBank(state, neededAmount, desc, year) {
  const fin = state?.finance;
  if (!fin) return false;
  const need = Math.max(0, Math.round(Number(neededAmount) || 0));
  const cash = Math.max(0, Math.round(fin.cash || 0));
  if (cash >= need) return true;
  if (Number(state?.char?.age || 0) < 17) return false;
  const acc = fin.bankAccount;
  if (!acc?.opened || !['reguler', 'simpel'].includes(acc.type) || acc.dormant) return false;
  const bankBal = Math.max(0, Math.round(acc.balance || 0));
  if (cash + bankBal < need) return false;
  const res = withdrawFromBank(state, need - cash, { desc, year });
  return Boolean(res.ok);
}

export function processAnnualBankAccount(state, closedYear = currentYear(state)) {
  const fin = ensureFinanceState(state, closedYear);
  const acc = fin.bankAccount;
  if (!acc?.opened) return { skipped: true };
  acc.dormantYears = (acc.dormantYears || 0) + 1;
  const interestRate = acc.type === 'simpel' ? 0.01 : 0.018;
  const interest = Math.round((acc.balance || 0) * interestRate);
  const adminFee = acc.type === 'simpel' ? 0 : eraCost(120000, closedYear);
  acc.balance = Math.max(0, Math.round((acc.balance || 0) + interest - adminFee));
  if (acc.dormantYears >= 5 && acc.balance === 0 && !acc.dormant) {
    acc.dormant = true;
    addLog(state, `Rekening ${acc.bankName || 'bank'} berubah menjadi pasif/dormant karena tidak aktif selama ${acc.dormantYears} tahun dengan saldo Rp 0.`, { tone: 'warn' });
  }
  return { interest, adminFee, balance: acc.balance, dormant: Boolean(acc.dormant) };
}

export function getYearlyTrend(state) {
  ensureFinanceState(state);
  const yearsAsc = listLedgerYears(state).slice().sort((a, b) => a - b);
  return yearsAsc.map((y) => {
    const rec = state.finance.ledger[String(y)];
    const net = (rec.totalIn || 0) - (rec.totalOut || 0);
    return {
      year: y,
      openingBalance: rec.openingBalance || 0,
      totalIn: rec.totalIn || 0,
      totalOut: rec.totalOut || 0,
      net,
      closingBalance: rec.closingBalance || 0,
      debtAdded: rec.debtAdded || 0,
      txCount: (rec.entries || []).length,
      savingRate: rec.totalIn > 0 ? Math.round((net / rec.totalIn) * 100) : null
    };
  });
}

export function finalizeYearSummary(state, closedYear) {
  ensureFinanceState(state, closedYear);
  const bd = getYearBreakdown(state, closedYear);
  if (!bd) return null;
  const summary = {
    year: closedYear,
    openingBalance: bd.openingBalance,
    totalIn: bd.totalIn,
    totalOut: bd.totalOut,
    closingBalance: bd.closingBalance,
    net: bd.totalIn - bd.totalOut,
    debtAdded: bd.debtAdded,
    topExpenseCat: bd.topExpenseCat,
    topExpenseAmt: bd.topExpenseAmt
  };
  state.finance.lastYearSummary = summary;
  state.finance.lastCashflow = {
    income: summary.totalIn,
    expense: summary.totalOut,
    net: summary.net
  };
  return summary;
}

export function listLedgerYears(state) {
  ensureFinanceState(state);
  return Object.keys(state.finance.ledger || {})
    .map((k) => Number(k))
    .filter((n) => !Number.isNaN(n))
    .sort((a, b) => b - a);
}

// ===== 3.2 GAYA HIDUP =====
export function isLivingWithParents(state) {
  const hasParents = getParents(state).length > 0;
  if (state.char.age < 18) return hasParents && state.char.kkStatus !== 'dicoret';
  return Boolean(state.char.livingWithParents && hasParents && state.char.kkStatus !== 'dicoret');
}

export function setLifestyle(state, tierId) {
  ensureFinanceState(state);
  if (isLivingWithParents(state)) {
    return { ok: false, msg: 'Gaya hidup terkunci: masih mengikuti orang tua.' };
  }
  const tier = getLifestyleById(tierId);
  const scaledCost = eraCost(tier.cost, currentYear(state));
  state.finance.lifestyle = tier.id;
  addLog(state, `Aku mengubah gaya hidup menjadi ${tier.name} (${rp(scaledCost)}/tahun).`);
  return { ok: true, msg: `Gaya hidup diubah ke ${tier.name} (${rp(scaledCost)}/th).` };
}

function hasActiveStudentHousingLocal(state) {
  const h = state?.edu?.housing;
  if (!h || !h.active || h.type === 'rumah_ortu') return false;
  return ['aktif_sekolah', 'aktif_kuliah', 'cuti_kuliah'].includes(state?.edu?.statusAktif);
}

export function hasOwnedOccupiedHome(state) {
  const abroadNow = Boolean(state?.char?.country && state.char.country !== 'Indonesia');
  if (abroadNow) return false;
  const props = state?.finance?.properties || [];
  return props.some((p) => p && !p.isLand && (p.isPrimaryHome || (p.rented === false && p.occupied !== false)));
}

export function hasActiveRentedHome(state) {
  const abroadNow = Boolean(state?.char?.country && state.char.country !== 'Indonesia');
  if (abroadNow) return false;
  const rh = state?.finance?.rentedHome;
  return Boolean(rh && Number(rh.annualRent) > 0);
}

/**
 * Mencatat gaji/pensiun rutin dan menyalurkan porsi utama (80%) otomatis ke Rekening Bank reguler
 * bila aktif (17+, non-dormant), sehingga rekening pekerja tidak menjadi pasif dan tabungan berbunga alami.
 */
export function creditPayrollIncome(state, category, desc, amount, opts = {}) {
  const fin = ensureFinanceState(state, opts.year ?? currentYear(state));
  const res = addIncome(state, category, desc, amount, opts);
  if (!res.ok || !amount || amount <= 0) return { ...res, routedToBank: 0 };

  const age = Number(state?.char?.age || 0);
  const acc = fin?.bankAccount;
  const hasActiveRegBank = Boolean(age >= 17 && acc?.opened && acc.type === 'reguler' && !acc.dormant);
  if (!hasActiveRegBank) return { ...res, routedToBank: 0 };

  const year = opts.year ?? currentYear(state);
  const netCashAfterDebt = Math.max(0, Math.round(amount - (res.debtRepaid || 0)));
  const bankShare = Math.min(fin.cash, Math.round(netCashAfterDebt * 0.8));
  if (bankShare <= 0) return { ...res, routedToBank: 0 };

  const dep = depositToBank(state, bankShare, {
    year,
    desc: `Transfer payroll ke ${acc.bankName || 'rekening bank'}`
  });
  if (dep.ok) {
    recordBankTx(state, {
      channel: 'bank',
      kind: 'payroll',
      desc,
      amount: bankShare,
      dir: 'in',
      year
    });
    return { ...res, routedToBank: bankShare };
  }
  return { ...res, routedToBank: 0 };
}

export function applyAnnualLifestyle(state, year, opts = {}) {
  ensureFinanceState(state, year);
  const tier = getLifestyleById(state.finance.lifestyle || LIFESTYLE_DEFAULT_ID);
  const abroadNow = Boolean(state.char?.country && state.char.country !== 'Indonesia');
  const macroCondition = opts.macroCondition || state?.meta?.macroCondition || 'normal';
  const macroMult = macroCondition === 'recession' ? 1.1 : 1.0;
  const macroNote = macroCondition === 'recession' ? ' (inflasi +10%)' : '';

  if (isLivingWithParents(state)) {
    const isMarriedOrParentAdult = (state.char?.age || 0) >= 18 && (state.npcs || []).some((n) => (
      n && n.alive && (
        (n.group === 'partner' && (n.role === 'Suami' || n.role === 'Istri'))
        || (n.group === 'children' && (Number(n.age) || 0) < 22 && !n.abandoned && n.acknowledged !== false)
      )
    ));
    if (!isMarriedOrParentAdult) {
      // Biaya hidup ditanggung orang tua, karakter lajang/di bawah umur tidak membayar
      return { coveredByParents: true, cost: 0, macroMult };
    }
    // Sudah menikah atau punya anak tapi masih menumpang di rumah orang tua -> tetap ikut patungan belanja & listrik (35%)
    const contribCost = Math.round(eraCost(tier.cost, year) * 0.35 * macroMult);
    coverShortfallFromAdultBank(state, contribCost, `Tarik rekening untuk patungan rumah tangga (${tier.name})`, year);
    const res = spendMoney(state, 'Gaya Hidup', `Patungan belanja rumah tangga dan listrik (${tier.name})${macroNote}`, contribCost, { mandatory: true, year });
    if (tier.effects && Object.keys(tier.effects).length) {
      applyStatDelta(state, tier.effects);
    }
    if (res.debtAdded > 0) {
      addLog(state, `Kas tidak cukup untuk patungan rumah tangga di rumah orang tua (${rp(contribCost)}). Kekurangan ${rp(res.debtAdded)} dicatat ke Utang.`, { tone: 'warn' });
    }
    return { coveredByParents: false, sharedWithParents: true, ownedHomeDiscount: false, tier, cost: contribCost, debtAdded: res.debtAdded, abroadMult: 1, macroMult };
  }

  const colMult = abroadNow ? (getAbroadEconomyProfile(state.char.country).livingCostMult || 1) : 1;
  // Hindari double-charge sewa tempat tinggal saat pelajar/mahasiswa membayar kos/asrama terpisah di edu.housing
  const studentHousingActive = !abroadNow && hasActiveStudentHousingLocal(state);
  // Pemilik rumah yang dihuni sendiri bebas porsi sewa rumah/kontrakan (~38% lebih hemat)
  const ownedHomeActive = !abroadNow && !studentHousingActive && hasOwnedOccupiedHome(state);
  // Penyewa rumah kontrak tahunan sudah membayar sewa di rentedHome sehingga tidak ditagih sewa ganda di gaya hidup
  const rentedHomeActive = !abroadNow && !studentHousingActive && !ownedHomeActive && hasActiveRentedHome(state);
  const baseScaled = Math.round(eraCost(tier.cost, year) * colMult * macroMult);
  const scaledCost = studentHousingActive
    ? Math.round(baseScaled * 0.45)
    : (ownedHomeActive || rentedHomeActive)
      ? Math.round(baseScaled * 0.62)
      : baseScaled;
  const desc = abroadNow
    ? `Biaya gaya hidup ${tier.name} (${state.char.country})${macroNote}`
    : studentHousingActive
      ? `Biaya harian non-hunian ${tier.name} (tanpa sewa ganda)${macroNote}`
      : ownedHomeActive
        ? `Biaya harian pemilik rumah ${tier.name} (bebas sewa)${macroNote}`
        : rentedHomeActive
          ? `Biaya harian penghuni kontrakan ${tier.name} (tanpa sewa ganda)${macroNote}`
          : `Biaya gaya hidup ${tier.name}${macroNote}`;
  coverShortfallFromAdultBank(state, scaledCost, `Tarik rekening untuk ${desc}`, year);
  const res = spendMoney(state, 'Gaya Hidup', desc, scaledCost, { mandatory: true, year });
  if (tier.effects && Object.keys(tier.effects).length) {
    applyStatDelta(state, tier.effects);
  }
  if (res.debtAdded > 0) {
    addLog(state, `Kas tidak cukup untuk gaya hidup ${tier.name} (${rp(scaledCost)}). Kekurangan ${rp(res.debtAdded)} dicatat ke Utang.`, { tone: 'warn' });
  }
  return {
    coveredByParents: false,
    coveredByStudentHousing: studentHousingActive,
    ownedHomeDiscount: ownedHomeActive,
    rentedHomeDiscount: rentedHomeActive,
    tier,
    cost: scaledCost,
    debtAdded: res.debtAdded,
    abroadMult: colMult,
    macroMult
  };
}

// ===== SPRINT 1: 1-KLIK BAYAR SEMUA TAGIHAN & RAWAT ASET =====
export function getPendingBillsAndUpkeepSummary(state) {
  const fin = ensureFinanceState(state);
  const year = currentYear(state);
  const items = [];

  const bpjsArrears = Math.max(0, Math.round(state?.char?.bpjsArrears || 0));
  if (bpjsArrears > 0) {
    items.push({ kind: 'bpjs', label: 'Tunggakan BPJS Kesehatan', cost: bpjsArrears });
  }

  for (const p of (fin.properties || [])) {
    if (!p) continue;
    const pbb = Math.max(0, Math.round(p.pbbArrears || 0));
    if (pbb > 0) {
      items.push({ kind: 'pbb', id: p.id, label: `Tunggakan PBB (${p.name})`, cost: pbb });
    }
    const cond = Math.round(p.condition ?? 100);
    if (cond < 95) {
      const cost = Math.max(eraCost(2500000, year), Math.round((p.value || 100000000) * 0.04));
      items.push({ kind: 'property_care', id: p.id, label: `Perawatan ${p.name} (${cond}%)`, cost });
    }
  }

  for (const v of (fin.vehicles || [])) {
    if (!v) continue;
    const cond = Math.round(v.condition ?? 100);
    if (cond < 95) {
      const cost = Math.max(eraCost(120000, year), Math.round((v.value || 1000000) * 0.04));
      items.push({ kind: 'vehicle_care', id: v.id, label: `Servis ${v.name} (${cond}%)`, cost });
    }
  }

  const totalCost = items.reduce((s, it) => s + it.cost, 0);
  return { items, count: items.length, totalCost };
}

export function payAllBillsAndMaintainAssets(state) {
  if (Number(state?.char?.inPrison || 0) > 0) {
    return { ok: false, msg: 'Tidak tersedia selama menjalani masa tahanan.' };
  }
  const fin = ensureFinanceState(state);
  const year = currentYear(state);
  const summary = getPendingBillsAndUpkeepSummary(state);
  if (summary.count === 0 || summary.totalCost <= 0) {
    return { ok: false, msg: 'Semua tagihan BPJS/PBB & kondisi aset sudah beres.' };
  }
  const liquid = getLiquidFunds(state).total;
  if (liquid < summary.totalCost) {
    return {
      ok: false,
      shortfall: summary.totalCost - liquid,
      msg: `Dana cair (Kas + Bank) belum cukup untuk melunasi semua tagihan & perawatan (butuh ${rp(summary.totalCost)}, tersedia ${rp(liquid)}).`
    };
  }

  const sp = spendLiquidMoney(state, 'Properti dan KPR', `Bayar semua tagihan & rawat aset (${summary.count} pos)`, summary.totalCost, { mandatory: false, year });
  if (!sp.ok) return sp;

  if ((state.char.bpjsArrears || 0) > 0) {
    state.char.bpjsArrears = 0;
    state.char.bpjsPartialRestriction = false;
    state.char.bpjsSwitchedWithArrears = false;
    if (state.char.bpjsStatus === 'menunggak' || state.char.bpjsStatus === 'nonaktif') {
      state.char.bpjsStatus = 'mandiri_aktif';
    }
  }
  for (const p of (fin.properties || [])) {
    if (!p) continue;
    if ((p.pbbArrears || 0) > 0) {
      p.pbbArrears = 0;
      p.pbbMissedYears = 0;
    }
    if ((p.condition ?? 100) < 95) {
      p.condition = 100;
      p.value = Math.round((p.value || 0) * 1.05);
    }
  }
  for (const v of (fin.vehicles || [])) {
    if (!v) continue;
    if ((v.condition ?? 100) < 95) {
      v.condition = 100;
    }
  }

  applyStatDelta(state, { disiplin: 3, stres: -3 });
  const labels = summary.items.slice(0, 3).map((i) => i.label).join(', ');
  const more = summary.items.length > 3 ? ` +${summary.items.length - 3} lainnya` : '';
  addLog(state, `Aku melunasi seluruh tagihan & merawat aset sekaligus (${labels}${more}) senilai ${rp(summary.totalCost)}.`, { tone: 'good' });
  const msg = `Semua tagihan & perawatan aset (${summary.count} pos · ${rp(summary.totalCost)}) lunas!`;
  return {
    ok: true,
    inline: true,
    totalPaid: summary.totalCost,
    itemsCount: summary.count,
    breakdown: summary.items,
    msg,
    resultCard: {
      title: 'Tagihan & Rawat Aset Lunas',
      body: msg,
      barLabel: 'Disiplin',
      barValue: state.char.hidden.disiplin
    }
  };
}


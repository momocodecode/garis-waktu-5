import {
  SHOP_GROUPS, SHOP_STORES, AUCTION_CATALOG, PREMIUM_ASSETS_CATALOG,
  VIP_PERKS_CATALOG, RECIPES_CATALOG, LOAN_PRODUCTS, getSlikMeta,
  ELECTRONICS_SUBCATEGORIES, PHONE_TIER_LABELS, PHONE_OS_LABELS,
  isElectronicsItemInEra, isPhonePossession, resolvePhoneMeta, formatPhoneShortSpec, isModernSmartphoneMeta,
  KPR_SCHEMES, PROPERTY_UPGRADES_CATALOG, LAND_BUILD_PLANS,
  RENTAL_HOME_CATALOG, RENT_PRICING_STRATEGIES
} from '../data/assets-shop-data.js?v=v45';
import { LIFESTYLE_TIERS, getLifestyleById } from '../data/finance-data.js?v=v45';
import { eraCost, rp, getEraInfo } from '../data/eras.js?v=v45';
import { currentYear, getParents } from '../engine/rules.js?v=v45';
import { ensureFinanceState, getFinanceSnapshot, getLiquidFunds, getAvailablePaymentMethods, isLivingWithParents, setLifestyle, openBankAccount, depositToBank, withdrawFromBank, ensureMarketState, getMarketPortfolioSummary } from '../engine/finance-engine.js?v=v45';
import { claimJhtBalance } from '../engine/wni-adult-engine.js?v=v45';
import {
  ensureCreditState, canApproveOfficialCredit, takeLoanProduct,
  payLoanInstallment, restructureLoan, reportIllegalPinjol, resolveCreditIncident
} from '../engine/credit-pinjol-engine.js?v=v45';
import {
  getStoreById, getShopItem, getInstallmentPreview, buyShopItem,
  serviceVehicle, driveVehicle, sellVehicleItem,
  renovateProperty, toggleRentProperty, payPropertyPbb, sellPropertyItem,
  setPrimaryHome, installPropertyUpgrade, buildOnLand,
  setPropertyRentStrategy, togglePropertyInsurance, hostHomeGathering,
  takeHomeEquityLoan, rentHomeContract, endHomeRental,
  usePossession, maintainPossession, toggleMuseumDisplay, giftPossessionToNpc,
  pawnPossession, sellPossession, bidAuctionItem,
  buyPremiumAsset, managePremiumAsset, buyVipPerk,
  cookRecipe, collectTenantArrears, cleanseHauntedProperty, filmHauntedContent
} from '../engine/assets-shop-engine.js?v=v45';
import { setActivePhone, getPhoneAccessStatus, getMarketNewsForPhone } from '../engine/phone-engine.js?v=v45';
import { tradeGold, investMoney, ensureRegularBankForInvest, buyStock, sellStock, buyCrypto, sellCrypto, resolveBusinessAnnualEvent } from '../engine/career-assets-engine.js?v=v45';
import { pxIcon, vehicleIcon, propertyIcon } from './pixel-icons.js?v=v45';
import { esc } from './ui-config.js?v=v45';

function condColor(val) {
  const n = Math.max(0, Math.min(100, Math.round(val ?? 95)));
  return n >= 65 ? 'var(--stat-green)' : n >= 35 ? 'var(--stat-amber)' : 'var(--stat-red)';
}

function getItemEffectBadges(item, { itemType = 'possession', max = 3 } = {}) {
  if (!item) return [];
  const badges = [];
  const push = (label, tone = 'cyan') => {
    if (!badges.some((b) => b.label === label)) badges.push({ label, tone });
  };
  const id = String(item.itemId || item.id || '').toLowerCase();
  const name = String(item.name || '').toLowerCase();
  const cat = String(item.category || '').toLowerCase();
  const sub = String(item.subCategory || '').toLowerCase();
  const hay = `${id} ${name} ${cat}`;
  const isFake = Boolean(item.isFake);

  if (itemType === 'vehicle') {
    if (item.vehicleClass === 'balap') push('Balap Sirkuit', 'amber');
    if (item.reqSim) push(`SIM ${item.reqSim}`, 'cyan');
    return badges.slice(0, max);
  }
  if (itemType === 'property') {
    if (item.location) push(`📍 ${item.location}`, 'cyan');
    if (item.haunted) push('Angker', 'bad');
    if (item.isProductiveLand) push('Hasil Panen', 'mint');
    return badges.slice(0, max);
  }

  // Possession / Electronics / Luxury real systemic effects
  const isConsole = /konsol|playstation|xbox|nintendo/i.test(name) || id === 'gd_konsol';
  if (sub === 'laptop' || (sub === 'pc_gaming' && !isConsole)) {
    push('💻 Buka Laptop OS', 'cyan');
  } else if (isPhonePossession(item)) {
    push('📱 Menu HP', 'cyan');
    if (Number(item.cameraScore || 0) >= 80) push('📸 Konten Viral +', 'mint');
  } else if (sub === 'kamera') {
    push('📸 Kualitas Konten +', 'mint');
  } else if (isConsole) {
    push('🎮 Stres −', 'mint');
  } else if (sub === 'audio_wearable') {
    push(id === 'wr_smartwatch' ? '⌚ Gaya & Bugar' : '🎧 Mood +', 'cyan');
  }

  if (item.unlocksRecipe || cat === 'resep') push('🍳 +1 Resep', 'amber');
  if (cat === 'musik') push('🎵 Kreativitas +', 'mint');

  if (isFake) {
    push('⚠️ Barang KW', 'bad');
  } else {
    const isFormal = /(jas|blazer|setelan|kemeja|batik|gaun|formal|suit|tuxedo|dress|sepatu kulit|pakaian)/.test(hay);
    const isLuxury = id === 'jwl_jam_mewah' || /(jam tangan mekanik|swiss|rolex|tas mewah|berlian|kalung emas|cincin berlian|perhiasan)/.test(hay);
    if (isFormal || isLuxury) {
      push('👔 Wawancara +5%', 'mint');
      push('💎 Lingkar Elite +', 'violet');
    }
    if (cat === 'antik' || id === 'mus_gamelan' || item.inMuseum || Number(item.prestige || 0) >= 16) {
      push(item.inMuseum ? '🏛️ Dipajang Galeri' : '🏛️ Galeri', 'amber');
    }
    if (cat === 'perhiasan' || cat === 'antik' || Number(item.prestige || 0) >= 9) {
      push('🎁 Kado Favorit', 'rose');
    }
  }

  return badges.slice(0, max);
}

function renderItemEffectBadgesHtml(item, opts = {}) {
  const badges = getItemEffectBadges(item, opts);
  if (!badges.length) return '';
  return `<div class="item-effect-badges">${badges.map((b) => `<span class="eff-badge is-${b.tone}">${esc(b.label)}</span>`).join('')}</div>`;
}

function handleResult(res, ctx, nextModal = null) {
  if (!res) return;
  if (!res.ok) {
    ctx.toast(res.msg || 'Aksi tidak dapat dilakukan.');
    if (res.resultCard || res.parentRefusal) {
      ctx.showActionOutcome(res);
    }
    return;
  }
  if (nextModal) {
    ctx.tempModal = nextModal;
  } else {
    ctx.tempModal = null;
    if (Array.isArray(ctx.modalStack)) ctx.modalStack = [];
  }
  ctx.showActionOutcome(res);
}

export function renderAssetsModal(root, modal, state, ctx, nav) {
  if (!modal || !state) return false;
  const { closeTemp, closeTempAndRefresh, closeQueue } = nav;
  const year = currentYear(state);
  const age = state.char.age;
  ensureFinanceState(state);
  ensureCreditState(state);
  const fin = state.finance;
  const liquid = getLiquidFunds(state).total;

  // ===== 0. REKENING BANK & JHT =====
  if (modal.type === 'bank_account_modal') {
    const snap = getFinanceSnapshot(state);
    const acc = fin.bankAccount || {};
    const opened = Boolean(acc.opened);
    const isReg = opened && acc.type === 'reguler';
    const isSimpel = opened && acc.type === 'simpel';
    const hasKtp = Boolean(state.char.licenses?.ktp);
    const defaultDep = eraCost(age < 17 ? 50000 : 250000, year);
    const statusLabel = !opened
      ? 'Belum Memiliki Rekening'
      : acc.dormant
        ? `${acc.bankName || 'Bank'} (${isReg ? 'Reguler' : 'SimPel'}) · Dormant`
        : `${acc.bankName || 'Bank'} (${isReg ? 'Reguler Dewasa' : 'SimPel Pelajar'})`;
    const canClaimJht = snap.jhtBalance > 0 && (!state.career?.jobId || state.career?.retired);
    const p250 = eraCost(250000, year);
    const p1m = eraCost(1000000, year);
    const p5m = eraCost(5000000, year);

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('bank', 15)} REKENING BANK</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="margin:0 0 10px;">
              <div class="fin-row"><span>Status Rekening</span><strong>${statusLabel}</strong></div>
              <div class="fin-row"><span>Kas Tunai</span><strong style="color:var(--mint);">${rp(fin.cash)}</strong></div>
              <div class="fin-row"><span>Saldo Rekening Bank</span><strong>${rp(snap.bankBalance)}</strong></div>
              <div class="fin-row"><span>Saldo E-Wallet</span><strong>${rp(snap.eWalletBalance)}</strong></div>
              ${snap.jhtBalance > 0 ? `<div class="fin-row"><span>Saldo JHT BPJS TK</span><strong>${rp(snap.jhtBalance)}</strong></div>` : ''}
            </div>

            ${snap.jhtBalance > 0 ? `
              <div class="panel-card" style="margin:0 0 10px;">
                <div style="font-size:12px;font-weight:800;margin-bottom:4px;">Klaim JHT BPJS Ketenagakerjaan</div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
                  ${canClaimJht ? 'Kamu berhak mencairkan seluruh saldo JHT ke kas tunai.' : 'Klaim JHT penuh baru terbuka setelah resign, PHK, atau pensiun.'}
                </div>
                <button class="btn-sec" id="btn-claim-jht" style="width:100%;" ${canClaimJht ? '' : 'disabled'}>Klaim JHT (${rp(snap.jhtBalance)})</button>
              </div>
            ` : ''}

            ${(!opened || (isSimpel && age >= 17)) ? `
              <div class="panel-card" style="margin:0 0 10px;">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">
                  ${isSimpel ? 'Upgrade ke Rekening Bank Reguler' : age >= 17 ? 'Buka Rekening Bank Reguler Dewasa' : 'Buka Tabungan Pelajar (SimPel)'}
                </div>
                ${age < 6 ? `
                  <div style="font-size:12px;color:var(--text-muted);">Tabungan Pelajar (SimPel) baru terbuka mulai usia 6 tahun.</div>
                ` : (age >= 17 && !hasKtp) ? `
                  <div style="font-size:12px;color:var(--danger);margin-bottom:8px;">
                    Wajib memiliki e-KTP terlebih dahulu untuk membuka rekening bank reguler dewasa.
                  </div>
                  <button class="btn-primary" id="btn-goto-ktp" style="width:100%;">Urus e-KTP di Lisensi →</button>
                ` : `
                  <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
                    ${age >= 17
                      ? 'Rekening reguler membuka akses M-Banking, Emas, Deposito, Investasi, dan Kredit/Cicilan resmi.'
                      : 'Tabungan Pelajar (SimPel) bebas biaya admin tahunan dan memerlukan izin orang tua/wali.'}
                  </div>
                  <div class="form-row" style="margin-bottom:8px;">
                    <label class="form-label" for="bank-name-sel">Pilih Bank</label>
                    <select class="select-input" id="bank-name-sel">
                      ${['Bank Nusantara', 'Bank Mandiri', 'BRI', 'BCA', 'BNI', 'BSI'].map((b) => `<option value="${b}">${b}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-row" style="margin-bottom:8px;">
                    <label class="form-label" for="bank-init-dep">Setoran Awal (min ${rp(defaultDep)})</label>
                    <input class="text-input" id="bank-init-dep" type="number" min="${defaultDep}" value="${defaultDep}" />
                  </div>
                  ${age < 17
                    ? `<button class="btn-primary" id="btn-open-simpel" style="width:100%;">Buka Tabungan Pelajar (SimPel)</button>`
                    : `<button class="btn-primary" id="btn-open-reguler" style="width:100%;">${isSimpel ? 'Upgrade ke Rekening Reguler' : 'Buka Rekening Bank Reguler'}</button>`}
                `}
              </div>
            ` : ''}

            ${opened ? `
              <div class="panel-card" style="margin:0 0 10px;">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">Setor & Tarik Tunai</div>
                <div class="form-row" style="margin-bottom:8px;">
                  <label class="form-label" for="bank-tx-amt">Nominal Transaksi</label>
                  <input class="text-input" id="bank-tx-amt" type="number" min="1000" value="${Math.min(Math.max(0, fin.cash), p250) || p250}" />
                </div>
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Setor Tunai ke Rekening</div>
                <div class="seg-row" style="margin-bottom:6px;flex-wrap:wrap;">
                  <button class="btn-sec" data-bank-dep="${p250}">${rp(p250)}</button>
                  <button class="btn-sec" data-bank-dep="${p1m}">${rp(p1m)}</button>
                  <button class="btn-sec" data-bank-dep="${p5m}">${rp(p5m)}</button>
                  <button class="btn-sec" data-bank-dep="${Math.floor(fin.cash * 0.5)}" ${fin.cash <= 0 ? 'disabled' : ''}>50% Kas</button>
                </div>
                <button class="btn-primary" id="btn-bank-deposit" style="width:100%;margin-bottom:10px;" ${fin.cash <= 0 ? 'disabled' : ''}>Setor Sesuai Nominal</button>

                <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Tarik Tunai ke Kas</div>
                <div class="seg-row" style="margin-bottom:6px;flex-wrap:wrap;">
                  <button class="btn-sec" data-bank-wd="${p250}" ${snap.bankBalance <= 0 ? 'disabled' : ''}>${rp(p250)}</button>
                  <button class="btn-sec" data-bank-wd="${p1m}" ${snap.bankBalance <= 0 ? 'disabled' : ''}>${rp(p1m)}</button>
                  <button class="btn-sec" data-bank-wd="${p5m}" ${snap.bankBalance <= 0 ? 'disabled' : ''}>${rp(p5m)}</button>
                  <button class="btn-sec" data-bank-wd="${snap.bankBalance}" ${snap.bankBalance <= 0 ? 'disabled' : ''}>Tarik Semua</button>
                </div>
                <button class="btn-sec" id="btn-bank-withdraw" style="width:100%;" ${snap.bankBalance <= 0 ? 'disabled' : ''}>Tarik Sesuai Nominal</button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>`;

    const rerenderBank = (res) => {
      if (!res) return;
      ctx.toast(res.msg || (res.ok ? 'Berhasil.' : 'Gagal.'));
      if (res.ok) {
        ctx.save();
        ctx.openModal({ type: 'bank_account_modal' }, { replace: true });
        ctx.refresh();
      }
    };
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#btn-goto-ktp')?.addEventListener('click', () => ctx.navigateTo({ tab: 'act', actCat: 'hukum' }));
    root.querySelector('#btn-claim-jht')?.addEventListener('click', () => {
      const res = claimJhtBalance(state, state.career?.retired ? 'pensiun' : 'resign');
      rerenderBank({ ok: res.ok, msg: res.ok ? `Klaim JHT ${rp(res.amount)} berhasil cair!` : res.msg });
    });
    root.querySelector('#btn-open-simpel')?.addEventListener('click', () => {
      const bankName = root.querySelector('#bank-name-sel')?.value || 'Bank Nusantara';
      const initialDeposit = Number(root.querySelector('#bank-init-dep')?.value) || defaultDep;
      const parents = getParents(state);
      const parentConsent = state.char.kkStatus !== 'dicoret' && parents.every((p) => (p.closeness ?? 50) >= 25);
      rerenderBank(openBankAccount(state, { bankName, initialDeposit, type: 'simpel', parentConsent }));
    });
    root.querySelector('#btn-open-reguler')?.addEventListener('click', () => {
      const bankName = root.querySelector('#bank-name-sel')?.value || 'Bank Nusantara';
      const initialDeposit = Number(root.querySelector('#bank-init-dep')?.value) || defaultDep;
      rerenderBank(openBankAccount(state, { bankName, initialDeposit, type: 'reguler' }));
    });
    root.querySelector('#btn-bank-deposit')?.addEventListener('click', () => {
      const amt = Number(root.querySelector('#bank-tx-amt')?.value) || 0;
      rerenderBank(depositToBank(state, amt));
    });
    root.querySelector('#btn-bank-withdraw')?.addEventListener('click', () => {
      const amt = Number(root.querySelector('#bank-tx-amt')?.value) || 0;
      rerenderBank(withdrawFromBank(state, amt));
    });
    root.querySelectorAll('[data-bank-dep]').forEach((b) => b.addEventListener('click', () => {
      rerenderBank(depositToBank(state, Number(b.dataset.bankDep)));
    }));
    root.querySelectorAll('[data-bank-wd]').forEach((b) => b.addEventListener('click', () => {
      rerenderBank(withdrawFromBank(state, Number(b.dataset.bankWd)));
    }));
    return true;
  }

  // ===== 1. PUSAT BELANJA (SHOPPING HUB) =====
  if (modal.type === 'shopping_hub') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('shop', 15)} BELANJA</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px;color:var(--text-muted);">
            <span>Kas tunai: <strong style="color:var(--mint);">${rp(fin.cash)}</strong></span>
            <span>${age >= 18 ? `SLIK: <strong>${getSlikMeta(fin.slikCol).label}</strong>` : age >= 17 ? 'Belanja tunai mandiri' : 'Usia 6–16: bisa patungan/ortu'}</span>
          </div>
          <div class="modal-scroll">
            ${SHOP_GROUPS.map((grp) => {
              const stores = SHOP_STORES.filter((s) => s.group === grp.id);
              return `
                <div class="section-bar" style="margin-top:8px;"><span class="section-title">${grp.title}</span></div>
                <div class="menu-list">
                  ${stores.map((st) => `
                    <button class="menu-row assets-row" data-open-store="${st.id}">
                      <div class="menu-left">
                        <span class="menu-ico">${pxIcon(st.ico, 18)}</span>
                        <div class="assets-row-text">
                          <div class="menu-label">${esc(st.name)}</div>
                          <div class="assets-row-sub">${st.sub}</div>
                        </div>
                      </div>
                      <span class="chev">${pxIcon('chev', 12)}</span>
                    </button>
                  `).join('')}
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-open-store]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'shop_store', storeId: b.dataset.openStore });
    }));
    return true;
  }

  // ===== 2. ETALASE TOKO / DEALER =====
  if (modal.type === 'shop_store') {
    const store = getStoreById(modal.storeId);
    if (!store) { closeTemp(); return true; }

    if (store.hasSubCategories) {
      const subCats = ELECTRONICS_SUBCATEGORIES.map((sc) => ({
        ...sc,
        displayLabel: sc.label
      }));
      const activeSub = subCats.some((sc) => sc.id === modal.subCat) ? modal.subCat : 'smartphone';
      const eraSubItems = store.items.filter((it) => it.subCategory === activeSub && isElectronicsItemInEra(it, year));
      const availableTiers = activeSub === 'smartphone'
        ? ['entry', 'midrange', 'flagship'].filter((t) => eraSubItems.some((it) => it.phoneTier === t))
        : [];
      const activeTier = activeSub === 'smartphone' && availableTiers.includes(modal.phoneTier) ? modal.phoneTier : 'all';
      const shownItems = activeTier === 'all' ? eraSubItems : eraSubItems.filter((it) => it.phoneTier === activeTier);
      const extraItems = store.items.filter((it) => it.subCategory === 'lainnya' && isElectronicsItemInEra(it, year));
      const ownedIds = new Set((fin.possessions || []).map((p) => p?.itemId || p?.id));

      const renderElecRow = (it) => {
        const fullPrice = eraCost(it.price, year);
        const minAge = it.minAge ?? 6;
        const ageLocked = age < minAge;
        const plan = getInstallmentPreview(it, year, store.itemType);
        const specLine = ageLocked ? `Minimal usia ${minAge}+ tahun` : (formatPhoneShortSpec(it) || it.desc || '');
        const alreadyOwned = ownedIds.has(it.id);
        return `
          <button class="menu-row assets-row ${ageLocked ? 'locked' : ''}" data-pick-item="${it.id}" ${ageLocked ? 'disabled' : ''}>
            <div class="menu-left" style="flex:1;min-width:0;">
              <span class="menu-ico">${pxIcon(it.ico || store.ico, 18)}</span>
              <div class="assets-row-text" style="flex:1;min-width:0;">
                <div class="menu-label">${esc(it.name)}${alreadyOwned ? ' <span class="assets-loan-flag ok">Dimiliki</span>' : ''}</div>
                <div class="assets-row-sub">${esc(specLine)}</div>
                ${ageLocked ? '' : renderItemEffectBadgesHtml(it, { itemType: 'possession', max: 3 })}
              </div>
            </div>
            <div class="shop-price-col">
              <span class="shop-price-main">${rp(fullPrice)}</span>
              ${plan && age >= 18 && !ageLocked ? `<span class="shop-price-sub">Bisa Cicil</span>` : ''}
            </div>
          </button>`;
      };

      const groupedHtml = activeSub === 'smartphone' && activeTier === 'all' && availableTiers.length > 1
        ? availableTiers.map((tKey) => `
            <div class="section-bar" style="margin-top:8px;"><span class="section-title">${PHONE_TIER_LABELS[tKey] || tKey}</span></div>
            <div class="menu-list">${shownItems.filter((it) => it.phoneTier === tKey).map(renderElecRow).join('')}</div>
          `).join('')
        : `<div class="menu-list">${shownItems.map(renderElecRow).join('')}</div>`;

      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-head">
              <button class="modal-back-btn" id="am-back">${pxIcon('back', 12)} Pasar</button>
              <div class="modal-title" style="font-size:10.5px;">${store.name}</div>
              <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
              Kas: <strong style="color:var(--mint);">${rp(fin.cash)}</strong>
            </div>
            <div class="chip-row" style="margin-bottom:8px;flex-wrap:wrap;">
              ${subCats.map((sc) => `<button class="chip-btn ${activeSub === sc.id ? 'active' : ''}" data-elec-sub="${sc.id}">${sc.displayLabel}</button>`).join('')}
            </div>
            ${activeSub === 'smartphone' && availableTiers.length > 1 ? `
              <div class="chip-row" style="margin-bottom:8px;flex-wrap:wrap;">
                <button class="chip-btn ${activeTier === 'all' ? 'active' : ''}" data-elec-tier="all">Semua</button>
                ${availableTiers.map((tKey) => `<button class="chip-btn ${activeTier === tKey ? 'active' : ''}" data-elec-tier="${tKey}">${PHONE_TIER_LABELS[tKey] || tKey}</button>`).join('')}
              </div>
            ` : ''}
            <div class="modal-scroll">
              ${shownItems.length ? groupedHtml : `
                <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">
                  Belum ada produk tersedia di kategori ini.
                </div>
              `}
              ${extraItems.length ? `
                <div class="section-bar" style="margin-top:10px;"><span class="section-title">Buku Resep</span></div>
                <div class="menu-list">${extraItems.map(renderElecRow).join('')}</div>
              ` : ''}
            </div>
          </div>
        </div>`;

      root.querySelector('#am-close')?.addEventListener('click', closeTemp);
      root.querySelector('#am-back')?.addEventListener('click', () => ctx.openModal({ type: 'shopping_hub' }));
      root.querySelectorAll('[data-elec-sub]').forEach((b) => b.addEventListener('click', () => {
        ctx.openModal({ type: 'shop_store', storeId: store.id, subCat: b.dataset.elecSub, phoneTier: 'all' });
      }));
      root.querySelectorAll('[data-elec-tier]').forEach((b) => b.addEventListener('click', () => {
        ctx.openModal({ type: 'shop_store', storeId: store.id, subCat: activeSub, phoneTier: b.dataset.elecTier });
      }));
      root.querySelectorAll('[data-pick-item]').forEach((b) => b.addEventListener('click', () => {
        ctx.openModal({ type: 'shop_buy_confirm', storeId: store.id, itemId: b.dataset.pickItem, _backSubCat: activeSub, _backPhoneTier: activeTier });
      }));
      return true;
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <button class="modal-back-btn" id="am-back">${pxIcon('back', 12)} Pasar</button>
            <div class="modal-title" style="font-size:10.5px;">${store.name}</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            Kas: <strong style="color:var(--mint);">${rp(fin.cash)}</strong> · ${store.sub}
          </div>
          <div class="modal-scroll">
            <div class="menu-list">
              ${store.items.map((it) => {
                const fullPrice = eraCost(it.price, year);
                const minAge = it.minAge ?? (store.itemType === 'property' ? 18 : 6);
                const ageLocked = age < minAge;
                const locked = ageLocked;
                const plan = getInstallmentPreview(it, year, store.itemType);
                const subInfo = ageLocked
                  ? `Minimal usia ${minAge}+ tahun`
                  : (it.desc || (store.itemType === 'property'
                    ? (it.isLand ? 'Lahan investasi jangka panjang' : `Potensi sewa ${rp(eraCost(it.monthlyRent || 0, year))}/bln`)
                    : `Perawatan ${rp(eraCost(it.upkeep || 0, year))}/th${it.reqSim ? ` · SIM ${it.reqSim}` : ''}`));
                return `
                  <button class="menu-row assets-row ${locked ? 'locked' : ''}" data-pick-item="${it.id}" ${locked ? 'disabled' : ''}>
                    <div class="menu-left" style="flex:1;min-width:0;">
                      <span class="menu-ico">${store.itemType === 'vehicle' ? vehicleIcon(it.vehicleClass || it.type, 18) : store.itemType === 'property' ? propertyIcon(it, 18) : pxIcon(it.ico || store.ico, 18)}</span>
                      <div class="assets-row-text" style="flex:1;min-width:0;">
                        <div class="menu-label">${esc(it.name)}</div>
                        <div class="assets-row-sub">${esc(subInfo)}</div>
                        ${ageLocked ? '' : renderItemEffectBadgesHtml(it, { itemType: store.itemType, max: 3 })}
                      </div>
                    </div>
                    <div class="shop-price-col">
                      <span class="shop-price-main">${rp(fullPrice)}</span>
                      ${plan && age >= 18 && !locked ? `<span class="shop-price-sub">Bisa Cicil</span>` : ''}
                    </div>
                  </button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-back')?.addEventListener('click', () => ctx.openModal({ type: 'shopping_hub' }));
    root.querySelectorAll('[data-pick-item]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'shop_buy_confirm', storeId: store.id, itemId: b.dataset.pickItem });
    }));
    return true;
  }

  // ===== 3. KONFIRMASI BELI (TUNAI VS CICIL & SKEMA KPR) =====
  if (modal.type === 'shop_buy_confirm') {
    const found = getShopItem(modal.storeId, modal.itemId);
    if (!found) { closeTemp(); return true; }
    const { store, item } = found;
    const fullPrice = eraCost(item.price, year);
    const isPropertyBuilding = store.itemType === 'property' && !item.isLand;
    const availSchemes = isPropertyBuilding
      ? Object.values(KPR_SCHEMES).filter((sc) => !sc.onlyItemIds || sc.onlyItemIds.includes(item.id))
      : [];
    const activeSchemeId = isPropertyBuilding && availSchemes.some((sc) => sc.id === modal.kprScheme)
      ? modal.kprScheme
      : 'konvensional';
    const activeScheme = KPR_SCHEMES[activeSchemeId] || KPR_SCHEMES.konvensional;
    const activeDpRatio = isPropertyBuilding && activeScheme.dpOptions.includes(modal.dpRatio)
      ? modal.dpRatio
      : activeScheme.defaultDpRatio;
    const activeTenor = isPropertyBuilding && activeScheme.tenorOptions.includes(modal.tenorYears)
      ? modal.tenorYears
      : activeScheme.tenorOptions[Math.min(1, activeScheme.tenorOptions.length - 1)];
    const occupyNow = isPropertyBuilding
      ? (activeSchemeId === 'flpp' ? true : modal.occupyNow !== undefined ? Boolean(modal.occupyNow) : true)
      : false;

    const plan = getInstallmentPreview(item, year, store.itemType, isPropertyBuilding
      ? { kprScheme: activeSchemeId, dpRatio: activeDpRatio, tenorYears: activeTenor }
      : {});
    const creditCheck = plan
      ? canApproveOfficialCredit(state, 3, {
        kind: plan.kind,
        newAnnualInstallment: plan.annualInstallment,
        newPrincipal: plan.principal
      })
      : { ok: false, reason: 'Hanya tersedia tunai.' };
    const hasParents = getParents(state).length > 0 && state.char.kkStatus !== 'dicoret';
    const isMinor = age >= 6 && age <= 16;

    const payMethods = age >= 17 ? getAvailablePaymentMethods(state, fullPrice) : [];
    const defaultMethod = payMethods.find((m) => m.affordable)?.id || payMethods[0]?.id || 'cash';
    const anyAffordable = age >= 17 ? payMethods.some((m) => m.affordable) : fin.cash >= fullPrice;
    const bankShown = age >= 17 && fin.bankAccount?.opened && fin.bankAccount?.type === 'reguler';
    const ewShown = age >= 17 && isModernSmartphoneMeta(state.phone);

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            <button class="modal-back-btn" id="am-back" style="background:rgba(255,255,255,0.2);color:inherit;border-color:rgba(255,255,255,0.45);">← Toko</button>
            <span class="bl-ribbon-title">KONFIRMASI BELI</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;max-height:76vh;overflow-y:auto;">
            <div class="bl-item-head" style="justify-content:flex-start;">
              ${store.itemType === 'vehicle' ? vehicleIcon(item.vehicleClass || item.type, 20) : store.itemType === 'property' ? propertyIcon(item, 20) : pxIcon(item.ico || store.ico, 20)}
              <span>${esc(item.name)}</span>
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Harga Tunai</span><strong>${rp(fullPrice)}</strong></div>
              ${item.location ? `<div class="fin-row"><span>Lokasi Properti</span><strong>📍 ${esc(item.location)}${item.isInternational ? ' · Internasional' : ''}</strong></div>` : ''}
              <div class="fin-row"><span>Tunai</span><strong style="color:${fin.cash >= fullPrice ? 'var(--mint)' : 'var(--text-main)'};">${rp(fin.cash)}</strong></div>
              ${bankShown ? `<div class="fin-row"><span>Rekening Bank</span><strong>${rp(fin.bankAccount.balance || 0)}</strong></div>` : ''}
              ${ewShown ? `<div class="fin-row"><span>E-Wallet</span><strong>${rp(state.phone?.eWalletBalance || 0)}</strong></div>` : ''}
              ${item.upkeep ? `<div class="fin-row"><span>Biaya Rawat Tahunan</span><strong>${rp(eraCost(item.upkeep, year))}</strong></div>` : ''}
              ${item.reqSim ? `<div class="fin-row"><span>Syarat Mengemudi</span><strong>SIM ${item.reqSim}</strong></div>` : ''}
              ${item.isFake ? `<div style="margin-top:6px;font-size:11.5px;color:var(--amber);font-weight:700;">Catatan: Barang imitasi (KW) — rawan ketahuan jika dihadiahkan ke orang lain.</div>` : ''}
              ${age >= 17 && payMethods.length > 1 ? `
                <div style="margin-top:8px;">
                  <label class="form-label" style="margin-bottom:3px;display:block;">Metode Pembayaran</label>
                  <select class="text-input" id="shop-pay-method" style="width:100%;">
                    ${payMethods.map((m) => `<option value="${m.id}"${m.id === defaultMethod ? ' selected' : ''}>${m.label} (${rp(m.balance)})${m.affordable ? '' : ' — kurang'}</option>`).join('')}
                  </select>
                </div>
              ` : ''}
              ${isPropertyBuilding && age >= 18 ? `
                <div style="margin-top:8px;">
                  <label class="form-label" style="margin-bottom:4px;display:block;">Rencana Penggunaan Properti</label>
                  <div class="chip-row" style="flex-wrap:wrap;">
                    <button class="chip-btn ${occupyNow ? 'active' : ''}" data-prop-use="occupy">Huni Sendiri</button>
                    <button class="chip-btn ${!occupyNow ? 'active' : ''}" data-prop-use="rent" ${activeSchemeId === 'flpp' ? 'disabled' : ''}>Disewakan</button>
                  </div>
                </div>
              ` : ''}
            </div>

            ${plan && age >= 18 ? `
              <div class="bl-cost-box" style="border-color:${creditCheck.ok ? 'var(--mint)' : 'var(--danger)'};">
                <div style="font-size:11px;font-weight:800;color:${creditCheck.ok ? 'var(--mint)' : 'var(--danger)'};margin-bottom:6px;">
                  OPSI CICILAN (${plan.kindLabel.toUpperCase()})
                </div>
                ${isPropertyBuilding && availSchemes.length > 1 ? `
                  <div style="margin-bottom:6px;">
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px;">Pilih Skema KPR</div>
                    <div class="chip-row" style="flex-wrap:wrap;">
                      ${availSchemes.map((sc) => `<button class="chip-btn ${sc.id === activeSchemeId ? 'active' : ''}" data-kpr-scheme="${sc.id}">${sc.label}</button>`).join('')}
                    </div>
                  </div>
                  ${activeScheme.dpOptions.length > 1 ? `
                    <div style="margin-bottom:6px;">
                      <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px;">Uang Muka (DP)</div>
                      <div class="chip-row" style="flex-wrap:wrap;">
                        ${activeScheme.dpOptions.map((r) => `<button class="chip-btn ${r === activeDpRatio ? 'active' : ''}" data-kpr-dp="${r}">${Math.round(r * 100)}%</button>`).join('')}
                      </div>
                    </div>
                  ` : ''}
                  <div style="margin-bottom:6px;">
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px;">Tenor Cicilan</div>
                    <div class="chip-row" style="flex-wrap:wrap;">
                      ${activeScheme.tenorOptions.map((t) => `<button class="chip-btn ${t === activeTenor ? 'active' : ''}" data-kpr-tenor="${t}">${t} Tahun</button>`).join('')}
                    </div>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;">${activeScheme.desc}</div>
                ` : ''}
                <div class="fin-row"><span>Uang Muka (DP)</span><strong>${rp(plan.dp)}</strong></div>
                <div class="fin-row"><span>Cicilan Tahunan</span><strong>±${rp(plan.annualInstallment)} per tahun × ${plan.tenorYears} th</strong></div>
                <div class="fin-row"><span>Status SLIK OJK</span><strong>${getSlikMeta(fin.slikCol).label}</strong></div>
                ${!creditCheck.ok ? `<div style="margin-top:5px;font-size:11.5px;color:var(--danger);">${creditCheck.reason}</div>` : `<div style="margin-top:5px;font-size:11px;color:var(--text-muted);">Telat bayar akan menurunkan SLIK OJK${plan.kind === 'leasing' ? ' dan kendaraan bisa ditarik Mata Elang' : plan.kind === 'kpr' ? ' dan properti bisa disita bank' : ''}.</div>`}
              </div>
            ` : ''}

            <div class="choice-stack">
              <button class="btn-primary" id="buy-cash-self" ${!anyAffordable ? 'disabled' : ''}>
                Beli Lunas (${rp(fullPrice)})
              </button>
              ${isMinor && hasParents ? `
                <button class="choice-btn" id="buy-parent">Minta Dibelikan Orang Tua (${rp(fullPrice)})</button>
                ${fin.cash > 0 && fin.cash < fullPrice ? `<button class="choice-btn" id="buy-split">Patungan (Uangku ${rp(fin.cash)} + Ortu ${rp(fullPrice - fin.cash)})</button>` : ''}
              ` : ''}
              ${plan && age >= 18 ? `
                <button class="choice-btn" id="buy-installment" ${!creditCheck.ok || liquid < plan.dp ? 'disabled' : ''}>
                  Beli Cicil (${plan.kindLabel} · DP ${rp(plan.dp)})
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>`;

    const reopenConfirm = (patch) => {
      ctx.openModal({
        ...modal,
        kprScheme: activeSchemeId,
        dpRatio: activeDpRatio,
        tenorYears: activeTenor,
        occupyNow,
        ...patch
      }, { replace: true });
    };
    const selectedShopPay = () => root.querySelector('#shop-pay-method')?.value || null;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-back')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: store.id, subCat: modal._backSubCat, phoneTier: modal._backPhoneTier }));
    root.querySelectorAll('[data-kpr-scheme]').forEach((b) => b.addEventListener('click', () => {
      const nextScheme = KPR_SCHEMES[b.dataset.kprScheme] || KPR_SCHEMES.konvensional;
      reopenConfirm({
        kprScheme: nextScheme.id,
        dpRatio: nextScheme.defaultDpRatio,
        tenorYears: nextScheme.tenorOptions[Math.min(1, nextScheme.tenorOptions.length - 1)],
        occupyNow: nextScheme.id === 'flpp' ? true : occupyNow
      });
    }));
    root.querySelectorAll('[data-kpr-dp]').forEach((b) => b.addEventListener('click', () => reopenConfirm({ dpRatio: Number(b.dataset.kprDp) })));
    root.querySelectorAll('[data-kpr-tenor]').forEach((b) => b.addEventListener('click', () => reopenConfirm({ tenorYears: Number(b.dataset.kprTenor) })));
    root.querySelectorAll('[data-prop-use]').forEach((b) => b.addEventListener('click', () => reopenConfirm({ occupyNow: b.dataset.propUse === 'occupy' })));
    root.querySelector('#buy-cash-self')?.addEventListener('click', () => {
      handleResult(buyShopItem(state, store.id, item.id, { payMode: 'cash', fundingMode: 'self', occupyNow, paymentMethod: selectedShopPay() }), ctx);
    });
    root.querySelector('#buy-parent')?.addEventListener('click', () => {
      handleResult(buyShopItem(state, store.id, item.id, { payMode: 'cash', fundingMode: 'parent' }), ctx);
    });
    root.querySelector('#buy-split')?.addEventListener('click', () => {
      handleResult(buyShopItem(state, store.id, item.id, { payMode: 'cash', fundingMode: 'split', selfAmount: fin.cash }), ctx);
    });
    root.querySelector('#buy-installment')?.addEventListener('click', () => {
      handleResult(buyShopItem(state, store.id, item.id, {
        payMode: 'installment',
        kprScheme: activeSchemeId,
        useFlpp: activeSchemeId === 'flpp',
        dpRatio: activeDpRatio,
        tenorYears: activeTenor,
        occupyNow,
        paymentMethod: selectedShopPay()
      }), ctx);
    });
    return true;
  }

  // ===== 4. INVESTASI, MINI-BURSA SAHAM IDX & KRIPTO (KOINLOKA) =====
  if (modal.type === 'investments_modal') {
    ensureMarketState(state, { migrateLegacySaham: true });
    const snap = getFinanceSnapshot(state);
    const mkt = getMarketPortfolioSummary(state);
    const phoneMkt = getMarketNewsForPhone(state);
    const hasKtp = Boolean(state.char.licenses?.ktp);
    const acc = fin.bankAccount;
    const hasRegBank = Boolean(acc?.opened && acc.type === 'reguler' && !acc.dormant);
    const bankBal = hasRegBank ? Math.max(0, Math.round(acc.balance || 0)) : 0;
    const liquidTotal = Math.max(0, Math.round(fin.cash || 0)) + bankBal;
    const prereqMissing = [];
    if (age >= 18 && !hasKtp) prereqMissing.push('e-KTP belum aktif');
    if (age >= 18 && !hasRegBank) {
      prereqMissing.push(acc?.opened ? (acc.dormant ? 'rekening bank sedang dorman' : 'rekening masih berstatus Pelajar (SimPel), butuh Rekening Reguler') : 'belum memiliki Rekening Bank Reguler');
    }
    const prereqOk = age >= 18 && hasKtp && hasRegBank;
    const invStatus = modal._invStatus || null;
    const activeTab = modal._invTab || 'saham'; // 'saham' | 'kripto' | 'aman'
    const tf = modal._mktTf || '10y'; // '5y' | '10y' | 'all'
    const stockList = Array.isArray(mkt.stocks) ? mkt.stocks : Object.values(mkt.stocks || {});
    const cryptoList = Array.isArray(mkt.crypto) ? mkt.crypto : Object.values(mkt.crypto || {});
    const selStock = stockList.find((s) => s.code === modal._selStock) || stockList[0] || null;
    const selCoin = cryptoList.find((c) => c.code === modal._selCoin) || cryptoList[0] || null;

    const fmtPct = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return '0%';
      return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
    };
    const renderMarketSparklineSvg = (history = [], timeframe = '10y', gradId = 'mktGrad') => {
      const raw = Array.isArray(history) ? history.filter((v) => Number.isFinite(Number(v)) && Number(v) > 0).map(Number) : [];
      const sliceCount = timeframe === '5y' ? 6 : timeframe === '10y' ? 11 : 40;
      const pts = raw.length > sliceCount ? raw.slice(-sliceCount) : raw;
      if (pts.length < 2) {
        return `<div class="mkt-chart-empty">Belum cukup data historis untuk grafik.</div>`;
      }
      const w = 360;
      const h = 112;
      const padX = 12;
      const padY = 14;
      const minV = Math.min(...pts);
      const maxV = Math.max(...pts);
      const span = Math.max(1, maxV - minV);
      const coords = pts.map((val, idx) => {
        const x = padX + ((w - padX * 2) * idx) / Math.max(1, pts.length - 1);
        const y = h - padY - ((val - minV) / span) * (h - padY * 2);
        return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
      });
      const firstV = pts[0];
      const lastV = pts[pts.length - 1];
      const isUp = lastV >= firstV;
      const strokeCol = isUp ? '#10B981' : '#EF4444';
      const fillTop = isUp ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.24)';
      const linePts = coords.map((c) => `${c[0]},${c[1]}`).join(' ');
      const areaPts = `${coords[0][0]},${h - 8} ${linePts} ${coords[coords.length - 1][0]},${h - 8}`;
      const lastC = coords[coords.length - 1];
      const periodPct = firstV > 0 ? ((lastV - firstV) / firstV) * 100 : 0;
      return `
        <div class="mkt-svg-wrap">
          <svg class="mkt-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Grafik pergerakan harga">
            <defs>
              <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${fillTop}"/>
                <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
              </linearGradient>
            </defs>
            <line x1="${padX}" y1="${padY}" x2="${w - padX}" y2="${padY}" class="mkt-grid-line" />
            <line x1="${padX}" y1="${Math.round(h / 2)}" x2="${w - padX}" y2="${Math.round(h / 2)}" class="mkt-grid-line" />
            <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" class="mkt-grid-line" />
            <polygon points="${areaPts}" fill="url(#${gradId})" />
            <polyline points="${linePts}" fill="none" stroke="${strokeCol}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
            <circle cx="${lastC[0]}" cy="${lastC[1]}" r="4.5" fill="${strokeCol}" stroke="#FFFFFF" stroke-width="2" />
          </svg>
          <div class="mkt-chart-axis">
            <span>Terendah: <strong>${rp(minV)}</strong></span>
            <span class="${isUp ? 'mkt-up' : 'mkt-down'}">Periode (${pts.length - 1} th): <strong>${fmtPct(periodPct)}</strong></span>
            <span>Tertinggi: <strong>${rp(maxV)}</strong></span>
          </div>
        </div>
      `;
    };

    const renderNewsStrip = () => {
      const items = phoneMkt.news || [];
      if (!items.length) return '';
      return `
        <div class="mkt-news-strip">
          <div class="mkt-news-head">${pxIcon('journal', 13)} <strong>Sinyal Berita Ekonomi (HP Twt &amp; M-Banking)</strong></div>
          ${items.map((n) => `
            <div class="mkt-news-item">
              <span class="mkt-news-tag ${n.direction === 'up' ? 'is-bull' : 'is-bear'}">${n.direction === 'up' ? '↑' : '↓'}</span>
              <span><strong>${esc(n.source)}:</strong> ${esc(n.headline)}</span>
            </div>
          `).join('')}
        </div>
      `;
    };

    const invRows = [
      { id: 'deposito', name: 'Deposito Bank', rate: '+5%/th (aman)', ico: 'bank', val: snap.investments.deposito },
      { id: 'sbn', name: 'SBN / ORI Negara', rate: '+6,5%/th (dijamin negara)', ico: 'shield', val: snap.investments.sbn },
      { id: 'reksadana', name: 'Reksadana', rate: '−3% s/d +12%/th', ico: 'chart', val: snap.investments.reksadana }
    ];

    const stockPresets = [eraCost(500000, year), eraCost(2000000, year), eraCost(10000000, year)];
    const cryptoPresets = [eraCost(250000, year), eraCost(1000000, year), eraCost(5000000, year)];
    const riskLabelMap = { defensif: 'Defensif', siklikal: 'Siklikal', agresif: 'Agresif', volatil: 'Volatil', ekstrem: 'Ekstrem', meme: 'Meme' };
    const sentMeta = mkt.cryptoSentiment === 'bull'
      ? { cls: 'is-bull', label: 'Bull Market (Euforia)' }
      : mkt.cryptoSentiment === 'bear'
        ? { cls: 'is-bear', label: 'Bear Market (Koreksi)' }
        : { cls: 'is-flat', label: 'Sideways (Waspada)' };

    let tabBodyHtml = '';
    if (activeTab === 'saham' && selStock) {
      const posVal = Math.round((selStock.ownedShares || 0) * selStock.price);
      const posCost = Math.round((selStock.ownedShares || 0) * (selStock.avgBuyPrice || 0));
      const posPnlPct = posCost > 0 ? ((posVal - posCost) / posCost) * 100 : 0;
      const divPct = ((selStock.dividendYield || 0) * 100).toFixed(1).replace('.0', '');
      tabBodyHtml = `
        <div class="mkt-summary-strip">
          <div><span class="mkt-lbl">Portofolio Saham</span><strong>${rp(mkt.stocksValue)}</strong></div>
          <div><span class="mkt-lbl">Untung/Rugi</span><strong class="${mkt.stocksPnlPct >= 0 ? 'mkt-up' : 'mkt-down'}">${mkt.stocksCost > 0 ? fmtPct(mkt.stocksPnlPct) : '0%'}</strong></div>
          <div><span class="mkt-lbl">Emiten IDX</span><strong>${stockList.length} Saham</strong></div>
        </div>

        <div class="panel-card mkt-chart-card">
          <div class="mkt-card-top">
            <div>
              <div class="mkt-code-row">
                <strong class="mkt-code">${esc(selStock.code)}</strong>
                <span class="tag-pill ${selStock.riskLevel === 'defensif' ? 'mint' : selStock.riskLevel === 'agresif' ? 'red' : 'amber'}">${riskLabelMap[selStock.riskLevel] || selStock.riskLevel}</span>
                ${selStock.dividendYield > 0 ? `<span class="tag-pill cyan">Div ${divPct}%/th</span>` : ''}
              </div>
              <div class="mkt-name-sub">${esc(selStock.name)}</div>
            </div>
            <div class="mkt-price-box">
              <strong>${rp(selStock.price)}</strong>
              <span class="${(selStock.lastChangePct || 0) >= 0 ? 'mkt-up' : 'mkt-down'}">${fmtPct(selStock.lastChangePct || 0)}/th</span>
            </div>
          </div>

          <div class="mkt-tf-row">
            <span class="mkt-tf-hint">${esc(selStock.desc || 'Riwayat Harga')}</span>
            <div class="mkt-tf-btns">
              <button type="button" class="mkt-tf-btn ${tf === '5y' ? 'active' : ''}" data-mkt-tf="5y">5 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === '10y' ? 'active' : ''}" data-mkt-tf="10y">10 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === 'all' ? 'active' : ''}" data-mkt-tf="all">Semua</button>
            </div>
          </div>

          ${renderMarketSparklineSvg(selStock.history, tf, 'idxGrad')}

          <div class="mkt-pos-grid">
            <div><span>Nilai Posisi</span><strong>${rp(posVal)}</strong></div>
            <div><span>Rata-rata Beli</span><strong>${selStock.ownedShares > 0 ? rp(selStock.avgBuyPrice) : '—'}</strong></div>
            <div><span>Untung/Rugi</span><strong class="${posPnlPct >= 0 ? 'mkt-up' : 'mkt-down'}">${selStock.ownedShares > 0 ? fmtPct(posPnlPct) : '—'}</strong></div>
          </div>

          <div class="mkt-trade-section">
            <div class="mkt-trade-label">Beli ${esc(selStock.code)}</div>
            <div class="mkt-btn-grid-3">
              ${stockPresets.map((amt) => `<button type="button" class="btn-sec mkt-action-btn" data-buy-stock="${esc(selStock.code)}" data-amt="${amt}" ${!prereqOk ? 'disabled' : ''}>+${rp(amt)}</button>`).join('')}
            </div>
            <div class="mkt-custom-row">
              <input type="number" class="mkt-input" id="mkt-stock-custom" min="10000" step="50000" placeholder="Nominal bebas (Rp)" ${!prereqOk ? 'disabled' : ''} />
              <button type="button" class="btn-primary mkt-custom-btn" id="btn-buy-stock-custom" data-code="${esc(selStock.code)}" ${!prereqOk ? 'disabled' : ''}>Beli</button>
            </div>
          </div>

          ${selStock.ownedShares > 0 ? `
            <div class="mkt-trade-section">
              <div class="mkt-trade-label">Jual Posisi (${selStock.ownedShares.toFixed(2)} lbr · ${rp(posVal)})</div>
              <div class="mkt-btn-grid-3">
                <button type="button" class="btn-sec mkt-action-btn" data-sell-stock="${esc(selStock.code)}" data-frac="0.25" ${!prereqOk ? 'disabled' : ''}>Jual 25%</button>
                <button type="button" class="btn-sec mkt-action-btn" data-sell-stock="${esc(selStock.code)}" data-frac="0.5" ${!prereqOk ? 'disabled' : ''}>Jual 50%</button>
                <button type="button" class="btn-sec mkt-action-btn is-sell-all" data-sell-stock="${esc(selStock.code)}" data-frac="1" ${!prereqOk ? 'disabled' : ''}>Jual 100%</button>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="mkt-list-title">Daftar Emiten Mini-Bursa IDX</div>
        <div class="mkt-ticker-list">
          ${stockList.map((st) => {
            const val = Math.round((st.ownedShares || 0) * st.price);
            const active = st.code === selStock.code;
            return `
              <button type="button" class="mkt-ticker-row ${active ? 'is-selected' : ''}" data-sel-stock="${esc(st.code)}">
                <div class="mkt-ticker-left">
                  <div class="mkt-ticker-code">${esc(st.code)} <span class="mkt-ticker-risk">${st.isPlayerIpo ? 'IPO Sendiri' : (riskLabelMap[st.riskLevel] || st.riskLevel)}</span></div>
                  <div class="mkt-ticker-name">${esc(st.name)}${val > 0 ? ` · Posisi ${rp(val)}` : ''}</div>
                </div>
                <div class="mkt-ticker-right">
                  <strong>${rp(st.price)}</strong>
                  <span class="${(st.lastChangePct || 0) >= 0 ? 'mkt-up' : 'mkt-down'}">${fmtPct(st.lastChangePct || 0)}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
        ${renderNewsStrip()}
      `;
    } else if (activeTab === 'kripto' && selCoin) {
      const posVal = Math.round((selCoin.ownedUnits || 0) * selCoin.price);
      const posCost = Math.round((selCoin.ownedUnits || 0) * (selCoin.avgBuyPrice || 0));
      const posPnlPct = posCost > 0 ? ((posVal - posCost) / posCost) * 100 : 0;
      tabBodyHtml = `
        <div class="mkt-sentiment-bar ${sentMeta.cls}">
          <div class="mkt-sent-main">
            <span class="mkt-sent-title">KoinLoka / CoinScope · <strong>${sentMeta.label}</strong></span>
            <span class="mkt-sent-val">Portofolio: <strong>${rp(mkt.cryptoValue)}</strong> (${mkt.cryptoCost > 0 ? fmtPct(mkt.cryptoPnlPct) : '0%'})</span>
          </div>
          <div class="mkt-movers-row">
            ${mkt.topMover ? `<span class="mkt-mover-pill is-bull">Top Mover: <strong>${esc(mkt.topMover.code)}</strong> ${fmtPct(mkt.topMover.lastChangePct)}</span>` : ''}
            ${mkt.worstDrop ? `<span class="mkt-mover-pill is-bear">Anjlok Terdalam: <strong>${esc(mkt.worstDrop.code)}</strong> ${fmtPct(mkt.worstDrop.lastChangePct)}</span>` : ''}
          </div>
        </div>

        <div class="panel-card mkt-chart-card">
          <div class="mkt-card-top">
            <div>
              <div class="mkt-code-row">
                <strong class="mkt-code">${esc(selCoin.code)}</strong>
                <span class="tag-pill red">${riskLabelMap[selCoin.riskLevel] || 'Volatil'}</span>
              </div>
              <div class="mkt-name-sub">${esc(selCoin.name)}</div>
            </div>
            <div class="mkt-price-box">
              <strong>${rp(selCoin.price)}</strong>
              <span class="${(selCoin.lastChangePct || 0) >= 0 ? 'mkt-up' : 'mkt-down'}">${fmtPct(selCoin.lastChangePct || 0)}/th</span>
            </div>
          </div>

          <div class="mkt-tf-row">
            <span class="mkt-tf-hint">${esc(selCoin.desc || 'Riwayat Harga')}</span>
            <div class="mkt-tf-btns">
              <button type="button" class="mkt-tf-btn ${tf === '5y' ? 'active' : ''}" data-mkt-tf="5y">5 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === '10y' ? 'active' : ''}" data-mkt-tf="10y">10 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === 'all' ? 'active' : ''}" data-mkt-tf="all">Semua</button>
            </div>
          </div>

          ${renderMarketSparklineSvg(selCoin.history, tf, 'cryptoGrad')}

          <div class="mkt-pos-grid">
            <div><span>Nilai Posisi</span><strong>${rp(posVal)}</strong></div>
            <div><span>Rata-rata Beli</span><strong>${selCoin.ownedUnits > 0 ? rp(selCoin.avgBuyPrice) : '—'}</strong></div>
            <div><span>Untung/Rugi</span><strong class="${posPnlPct >= 0 ? 'mkt-up' : 'mkt-down'}">${selCoin.ownedUnits > 0 ? fmtPct(posPnlPct) : '—'}</strong></div>
          </div>

          <div class="mkt-trade-section">
            <div class="mkt-trade-label">Beli ${esc(selCoin.name)} (${esc(selCoin.code)})</div>
            <div class="mkt-btn-grid-3">
              ${cryptoPresets.map((amt) => `<button type="button" class="btn-sec mkt-action-btn" data-buy-crypto="${esc(selCoin.code)}" data-amt="${amt}" ${!prereqOk ? 'disabled' : ''}>+${rp(amt)}</button>`).join('')}
            </div>
            <div class="mkt-custom-row">
              <input type="number" class="mkt-input" id="mkt-crypto-custom" min="10000" step="50000" placeholder="Nominal bebas (Rp)" ${!prereqOk ? 'disabled' : ''} />
              <button type="button" class="btn-primary mkt-custom-btn" id="btn-buy-crypto-custom" data-code="${esc(selCoin.code)}" ${!prereqOk ? 'disabled' : ''}>Beli</button>
            </div>
          </div>

          ${selCoin.ownedUnits > 0 ? `
            <div class="mkt-trade-section">
              <div class="mkt-trade-label">Jual Posisi (${selCoin.ownedUnits.toFixed(4)} koin · ${rp(posVal)})</div>
              <div class="mkt-btn-grid-3">
                <button type="button" class="btn-sec mkt-action-btn" data-sell-crypto="${esc(selCoin.code)}" data-frac="0.25" ${!prereqOk ? 'disabled' : ''}>Jual 25%</button>
                <button type="button" class="btn-sec mkt-action-btn" data-sell-crypto="${esc(selCoin.code)}" data-frac="0.5" ${!prereqOk ? 'disabled' : ''}>Jual 50%</button>
                <button type="button" class="btn-sec mkt-action-btn is-sell-all" data-sell-crypto="${esc(selCoin.code)}" data-frac="1" ${!prereqOk ? 'disabled' : ''}>Jual 100%</button>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="mkt-list-title">Pasar Kripto KoinLoka</div>
        <div class="mkt-ticker-list">
          ${cryptoList.map((cn) => {
            const val = Math.round((cn.ownedUnits || 0) * cn.price);
            const active = cn.code === selCoin.code;
            return `
              <button type="button" class="mkt-ticker-row ${active ? 'is-selected' : ''}" data-sel-coin="${esc(cn.code)}">
                <div class="mkt-ticker-left">
                  <div class="mkt-ticker-code">${esc(cn.code)} <span class="mkt-ticker-risk">${riskLabelMap[cn.riskLevel] || cn.riskLevel}</span></div>
                  <div class="mkt-ticker-name">${esc(cn.name)}${val > 0 ? ` · Posisi ${rp(val)}` : ''}</div>
                </div>
                <div class="mkt-ticker-right">
                  <strong>${rp(cn.price)}</strong>
                  <span class="${(cn.lastChangePct || 0) >= 0 ? 'mkt-up' : 'mkt-down'}">${fmtPct(cn.lastChangePct || 0)}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
        ${renderNewsStrip()}
      `;
    } else {
      const goldChangePct = Number(fin.market?.goldLastChangePct || 0);
      const goldAvg = Math.round(snap.goldAvgBuyPrice || 0);
      const goldCost = fin.goldGrams > 0 && goldAvg > 0 ? Math.round(fin.goldGrams * goldAvg) : 0;
      const goldPnl = goldCost > 0 ? snap.goldValue - goldCost : 0;
      const goldPnlPct = goldCost > 0 ? (goldPnl / goldCost) * 100 : 0;
      tabBodyHtml = `
        <div class="panel-card mkt-chart-card">
          <div class="mkt-card-top">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <span class="menu-ico">${pxIcon('gold', 17)}</span>
              <div style="min-width:0;">
                <div class="mkt-code-row">
                  <strong class="mkt-code">EMAS</strong>
                  <span class="tag-pill amber">Safe Haven</span>
                </div>
                <div class="mkt-name-sub">Emas Batangan · Saldo ${fin.goldGrams}g</div>
              </div>
            </div>
            <div class="mkt-price-box">
              <strong>${rp(snap.goldUnitPrice)}/g</strong>
              <span class="${goldChangePct >= 0 ? 'mkt-up' : 'mkt-down'}">${fmtPct(goldChangePct)}/th</span>
            </div>
          </div>

          <div class="mkt-tf-row">
            <span class="mkt-tf-hint">Aset lindung nilai (inflasi &amp; krisis)</span>
            <div class="mkt-tf-btns">
              <button type="button" class="mkt-tf-btn ${tf === '5y' ? 'active' : ''}" data-mkt-tf="5y">5 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === '10y' ? 'active' : ''}" data-mkt-tf="10y">10 Th</button>
              <button type="button" class="mkt-tf-btn ${tf === 'all' ? 'active' : ''}" data-mkt-tf="all">Semua</button>
            </div>
          </div>

          ${renderMarketSparklineSvg(snap.goldHistory, tf, 'goldGrad')}

          <div class="mkt-pos-grid">
            <div><span>Nilai Posisi (${fin.goldGrams}g)</span><strong>${rp(snap.goldValue)}</strong></div>
            <div><span>Rata-rata Beli</span><strong>${goldCost > 0 ? `${rp(goldAvg)}/g` : '—'}</strong></div>
            <div><span>Untung/Rugi</span><strong class="${goldPnl >= 0 ? 'mkt-up' : 'mkt-down'}">${goldCost > 0 ? `${fmtPct(goldPnlPct)}` : '—'}</strong></div>
          </div>

          <div class="mkt-trade-section">
            <div class="mkt-trade-label">Beli Emas Batangan${goldCost > 0 ? ` · Selisih ${goldPnl >= 0 ? '+' : '−'}${rp(Math.abs(goldPnl))}` : ''}</div>
            <div class="mkt-btn-grid-3">
              <button type="button" class="btn-sec mkt-action-btn" data-gold="1" ${!prereqOk ? 'disabled' : ''}>Beli +1g</button>
              <button type="button" class="btn-sec mkt-action-btn" data-gold="5" ${!prereqOk ? 'disabled' : ''}>Beli +5g</button>
              <button type="button" class="btn-sec mkt-action-btn" data-gold="10" ${!prereqOk ? 'disabled' : ''}>Beli +10g</button>
            </div>
            <div class="mkt-custom-row">
              <input type="number" class="mkt-input" id="mkt-gold-custom" min="0.1" step="0.5" placeholder="Jumlah gram bebas (g)" ${!prereqOk ? 'disabled' : ''} />
              <button type="button" class="btn-primary mkt-custom-btn" id="btn-buy-gold-custom" ${!prereqOk ? 'disabled' : ''}>Beli</button>
            </div>
          </div>

          ${fin.goldGrams > 0 ? `
            <div class="mkt-trade-section">
              <div class="mkt-trade-label">Jual Posisi (${fin.goldGrams}g · ${rp(snap.goldValue)})</div>
              <div class="mkt-btn-grid-3">
                <button type="button" class="btn-sec mkt-action-btn" data-gold="${-Math.max(0.01, Number((fin.goldGrams * 0.25).toFixed(4)))}" ${!prereqOk ? 'disabled' : ''}>Jual 25%</button>
                <button type="button" class="btn-sec mkt-action-btn" data-gold="${-Math.max(0.01, Number((fin.goldGrams * 0.5).toFixed(4)))}" ${!prereqOk ? 'disabled' : ''}>Jual 50%</button>
                <button type="button" class="btn-sec mkt-action-btn is-sell-all" data-gold="${-fin.goldGrams}" ${!prereqOk ? 'disabled' : ''}>Jual 100%</button>
              </div>
              <div class="mkt-custom-row">
                <input type="number" class="mkt-input" id="mkt-gold-sell-custom" min="0.1" step="0.5" max="${fin.goldGrams}" placeholder="Jual gram (maks ${fin.goldGrams}g)" ${!prereqOk ? 'disabled' : ''} />
                <button type="button" class="btn-sec mkt-custom-btn is-sell-all" id="btn-sell-gold-custom" ${!prereqOk ? 'disabled' : ''}>Jual</button>
              </div>
            </div>
          ` : ''}
        </div>
        ${invRows.map((row) => {
          const locked = !prereqOk;
          const r25 = row.val > 0 ? Math.max(1, Math.round(row.val * 0.25)) : 0;
          const r50 = row.val > 0 ? Math.max(1, Math.round(row.val * 0.5)) : 0;
          const r100 = row.val > 0 ? Math.round(row.val) : 0;
          return `
            <div class="panel-card" style="margin:0 0 8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                  <span class="menu-ico">${pxIcon(row.ico, 17)}</span>
                  <div style="min-width:0;">
                    <strong>${esc(row.name)}</strong>
                    <div style="font-size:11.5px;color:var(--text-muted);">${esc(row.rate)} · Saldo <strong style="color:var(--mint);">${rp(row.val)}</strong></div>
                  </div>
                </div>
              </div>
              <div class="mkt-trade-section" style="margin-top:8px;">
                <div class="mkt-trade-label">Setor ${esc(row.name)}</div>
                <div class="mkt-btn-grid-3">
                  <button type="button" class="btn-sec mkt-action-btn" data-inv="${row.id}" data-amt="2000000" ${locked ? 'disabled' : ''}>+${rp(eraCost(2000000, year))}</button>
                  <button type="button" class="btn-sec mkt-action-btn" data-inv="${row.id}" data-amt="10000000" ${locked ? 'disabled' : ''}>+${rp(eraCost(10000000, year))}</button>
                  <button type="button" class="btn-sec mkt-action-btn" data-inv="${row.id}" data-amt="50000000" ${locked ? 'disabled' : ''}>+${rp(eraCost(50000000, year))}</button>
                </div>
                <div class="mkt-custom-row">
                  <input type="number" class="mkt-input" data-inv-custom-inp="${row.id}" min="5000" step="100000" placeholder="Nominal bebas (Rp)" ${locked ? 'disabled' : ''} />
                  <button type="button" class="btn-primary mkt-custom-btn" data-inv-custom-btn="${row.id}" ${locked ? 'disabled' : ''}>Setor</button>
                </div>
              </div>
              ${row.val > 0 ? `
                <div class="mkt-trade-section" style="margin-top:8px;">
                  <div class="mkt-trade-label">Cairkan Sebagian / Penuh (${rp(row.val)})</div>
                  <div class="mkt-btn-grid-3">
                    <button type="button" class="btn-sec mkt-action-btn" data-inv="${row.id}" data-amt="-${r25}" ${locked ? 'disabled' : ''}>Cairkan 25%</button>
                    <button type="button" class="btn-sec mkt-action-btn" data-inv="${row.id}" data-amt="-${r50}" ${locked ? 'disabled' : ''}>Cairkan 50%</button>
                    <button type="button" class="btn-sec mkt-action-btn is-sell-all" data-inv="${row.id}" data-amt="-${r100}" ${locked ? 'disabled' : ''}>Cairkan 100%</button>
                  </div>
                  <div class="mkt-custom-row">
                    <input type="number" class="mkt-input" data-inv-redeem-inp="${row.id}" min="5000" step="100000" max="${row.val}" placeholder="Cairkan nominal (Rp)" ${locked ? 'disabled' : ''} />
                    <button type="button" class="btn-sec mkt-custom-btn is-sell-all" data-inv-redeem-btn="${row.id}" ${locked ? 'disabled' : ''}>Cairkan</button>
                  </div>
                </div>
              ` : ''}
            </div>`;
        }).join('')}
      `;
    }

    const ewBal = Math.max(0, Math.round(snap.eWalletBalance || 0));
    const hasSmartphoneEw = isModernSmartphoneMeta(state.phone);
    const invPayOptions = [];
    if (hasRegBank) invPayOptions.push({ id: 'bank', label: `Rekening Bank · ${rp(bankBal)}` });
    invPayOptions.push({ id: 'cash', label: `Kas Tunai · ${rp(fin.cash)}` });
    if (hasRegBank) invPayOptions.push({ id: 'auto', label: `Otomatis (Kas + Bank · ${rp(liquidTotal)})` });
    if (hasSmartphoneEw) invPayOptions.push({ id: 'ewallet', label: `E-Wallet · ${rp(ewBal)}` });
    const defaultPayMethod = hasRegBank && bankBal > 0 ? 'bank' : (invPayOptions[0]?.id || 'cash');
    const activePayMethod = invPayOptions.some((o) => o.id === modal._invPayMethod)
      ? modal._invPayMethod
      : defaultPayMethod;
    modal._invPayMethod = activePayMethod;
    const paidMethodLabels = {
      bank: 'Rekening Bank',
      cash: 'Kas Tunai',
      ewallet: 'E-Wallet',
      split_cash_bank: 'Kas + Rekening Bank'
    };

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box inv-modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('chart', 15)} INVESTASI &amp; BURSA</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="panel-card inv-top-summary">
            <div class="inv-top-grid">
              <div><span class="mkt-lbl">Kas Tunai</span><strong style="color:var(--mint);">${rp(fin.cash)}</strong></div>
              <div><span class="mkt-lbl">Rekening Bank</span><strong style="color:${hasRegBank ? 'var(--mint)' : 'var(--text-muted)'};">${hasRegBank ? rp(bankBal) : (acc?.opened ? 'SimPel' : 'Belum Ada')}</strong></div>
              <div><span class="mkt-lbl">Aset Investasi</span><strong>${rp(snap.investmentsTotal + snap.goldValue)}</strong></div>
            </div>
            ${prereqOk ? `
              <div class="inv-pay-row">
                <label class="inv-pay-lbl" for="inv-pay-method">Sumber Dana Beli</label>
                <select class="select-input inv-pay-select" id="inv-pay-method">
                  ${invPayOptions.map((opt) => `<option value="${opt.id}" ${opt.id === activePayMethod ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            ${age >= 18 ? `
              <div class="inv-status-row">
                <span class="inv-status-chip ${hasKtp ? 'is-ok' : 'is-bad'}">e-KTP: ${hasKtp ? 'Aktif' : 'Belum Ada'}</span>
                <span class="inv-status-chip ${hasRegBank ? 'is-ok' : 'is-bad'}">Bank Reguler: ${hasRegBank ? 'Aktif' : (acc?.opened ? 'Non-Reguler' : 'Belum Ada')}</span>
                ${prereqOk ? `<span class="inv-status-chip is-info">Kas + Bank: ${rp(liquidTotal)}</span>` : ''}
              </div>
            ` : ''}
          </div>
          ${invStatus ? `
            <div class="panel-card" style="margin:0 0 8px;padding:8px 10px;font-size:12px;border-color:${invStatus.ok ? 'var(--mint)' : 'var(--danger)'};color:${invStatus.ok ? 'var(--mint)' : 'var(--danger)'};">
              <strong>${invStatus.ok ? 'Berhasil' : 'Transaksi Ditolak'}:</strong> ${esc(invStatus.msg)}
            </div>
          ` : ''}
          ${age < 18 ? `
            <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">${pxIcon('lock', 14)} Investasi emas, saham IDX &amp; kripto terbuka mulai usia 18+ tahun.</div>
          ` : `
            ${!prereqOk ? `
              <div class="panel-card" style="margin:0 0 8px;padding:8px 10px;font-size:12px;border-color:var(--amber);color:var(--amber);">
                <div>${pxIcon('warn', 13)} <strong>Syarat belum lengkap:</strong> ${prereqMissing.join(' · ')}. Aktifkan terlebih dahulu agar transaksi bisa digunakan.</div>
                ${age >= 18 && hasKtp && !hasRegBank ? `
                  <button class="btn-primary" id="btn-inv-quick-bank" style="width:100%;margin-top:8px;">
                    ${pxIcon('bank', 14)} ${acc?.opened && acc.dormant ? 'Aktifkan Rekening Reguler & Lanjut' : acc?.opened ? 'Upgrade & Buka Rekening Reguler & Lanjut' : `Buka Rekening Reguler & Lanjut (${rp(eraCost(250000, year))})`}
                  </button>
                ` : ''}
              </div>
            ` : ''}
            <div class="inv-tab-bar" role="tablist">
              <button type="button" class="inv-tab-btn ${activeTab === 'saham' ? 'active' : ''}" data-inv-tab="saham">Bursa IDX</button>
              <button type="button" class="inv-tab-btn ${activeTab === 'kripto' ? 'active' : ''}" data-inv-tab="kripto">Kripto</button>
              <button type="button" class="inv-tab-btn ${activeTab === 'aman' ? 'active' : ''}" data-inv-tab="aman">Aman &amp; Emas</button>
            </div>
            <div class="modal-scroll">
              ${tabBodyHtml}
            </div>
          `}
        </div>
      </div>`;

    const selectedInvPay = () => root.querySelector('#inv-pay-method')?.value || modal._invPayMethod || activePayMethod;
    const applyMarketRes = (res) => {
      const baseMsg = res.ok ? (res.msg || res.resultCard?.body || res.resultCard?.title || 'Berhasil.') : (res.msg || 'Gagal.');
      const viaLbl = res.ok && res.paidMethod ? paidMethodLabels[res.paidMethod] : '';
      const msg = viaLbl && !baseMsg.toLowerCase().includes('via ') ? `${baseMsg} (via ${viaLbl})` : baseMsg;
      modal._invStatus = { ok: Boolean(res.ok), msg };
      ctx.toast(res.ok ? (res.resultCard?.title || msg) : msg, { inline: Boolean(res.ok) });
      ctx.save();
      ctx.refresh();
    };

    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#inv-pay-method')?.addEventListener('change', (e) => {
      modal._invPayMethod = e.target.value;
    });
    root.querySelector('#btn-inv-quick-bank')?.addEventListener('click', () => {
      const res = ensureRegularBankForInvest(state);
      applyMarketRes(res);
    });
    root.querySelectorAll('[data-inv-tab]').forEach((b) => b.addEventListener('click', () => {
      modal._invTab = b.dataset.invTab;
      modal._invStatus = null;
      ctx.refresh();
    }));
    root.querySelectorAll('[data-mkt-tf]').forEach((b) => b.addEventListener('click', () => {
      modal._mktTf = b.dataset.mktTf;
      ctx.refresh();
    }));
    root.querySelectorAll('[data-sel-stock]').forEach((b) => b.addEventListener('click', () => {
      modal._selStock = b.dataset.selStock;
      modal._invStatus = null;
      ctx.refresh();
    }));
    root.querySelectorAll('[data-sel-coin]').forEach((b) => b.addEventListener('click', () => {
      modal._selCoin = b.dataset.selCoin;
      modal._invStatus = null;
      ctx.refresh();
    }));
    root.querySelectorAll('[data-buy-stock]').forEach((b) => b.addEventListener('click', () => {
      applyMarketRes(buyStock(state, b.dataset.buyStock, Number(b.dataset.amt), { paymentMethod: selectedInvPay() }));
    }));
    root.querySelector('#btn-buy-stock-custom')?.addEventListener('click', () => {
      const inp = root.querySelector('#mkt-stock-custom');
      const val = Number(inp?.value || 0);
      applyMarketRes(buyStock(state, root.querySelector('#btn-buy-stock-custom').dataset.code, val, { paymentMethod: selectedInvPay() }));
    });
    root.querySelectorAll('[data-sell-stock]').forEach((b) => b.addEventListener('click', () => {
      applyMarketRes(sellStock(state, b.dataset.sellStock, { fraction: Number(b.dataset.frac) }));
    }));
    root.querySelectorAll('[data-buy-crypto]').forEach((b) => b.addEventListener('click', () => {
      applyMarketRes(buyCrypto(state, b.dataset.buyCrypto, Number(b.dataset.amt), { paymentMethod: selectedInvPay() }));
    }));
    root.querySelector('#btn-buy-crypto-custom')?.addEventListener('click', () => {
      const inp = root.querySelector('#mkt-crypto-custom');
      const val = Number(inp?.value || 0);
      applyMarketRes(buyCrypto(state, root.querySelector('#btn-buy-crypto-custom').dataset.code, val, { paymentMethod: selectedInvPay() }));
    });
    root.querySelectorAll('[data-sell-crypto]').forEach((b) => b.addEventListener('click', () => {
      applyMarketRes(sellCrypto(state, b.dataset.sellCrypto, { fraction: Number(b.dataset.frac) }));
    }));
    root.querySelectorAll('[data-gold]').forEach((b) => b.addEventListener('click', () => {
      const g = Number(b.dataset.gold);
      applyMarketRes(g > 0 ? tradeGold(state, g, { paymentMethod: selectedInvPay() }) : tradeGold(state, g));
    }));
    root.querySelector('#btn-buy-gold-custom')?.addEventListener('click', () => {
      const inp = root.querySelector('#mkt-gold-custom');
      const g = Number(inp?.value || 0);
      applyMarketRes(tradeGold(state, g, { paymentMethod: selectedInvPay() }));
    });
    root.querySelector('#btn-sell-gold-custom')?.addEventListener('click', () => {
      const inp = root.querySelector('#mkt-gold-sell-custom');
      const g = Number(inp?.value || 0);
      applyMarketRes(tradeGold(state, g > 0 ? -g : 0));
    });
    root.querySelectorAll('[data-inv]').forEach((b) => b.addEventListener('click', () => {
      const amt = Number(b.dataset.amt);
      applyMarketRes(amt > 0 ? investMoney(state, b.dataset.inv, amt, { paymentMethod: selectedInvPay() }) : investMoney(state, b.dataset.inv, amt));
    }));
    root.querySelectorAll('[data-inv-custom-btn]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.invCustomBtn;
      const inp = root.querySelector(`[data-inv-custom-inp="${id}"]`);
      const amt = Number(inp?.value || 0);
      applyMarketRes(investMoney(state, id, amt, { paymentMethod: selectedInvPay() }));
    }));
    root.querySelectorAll('[data-inv-redeem-btn]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.invRedeemBtn;
      const inp = root.querySelector(`[data-inv-redeem-inp="${id}"]`);
      const amt = Number(inp?.value || 0);
      applyMarketRes(investMoney(state, id, amt > 0 ? -amt : 0));
    }));
    return true;
  }

  // ===== 5. GAYA HIDUP & KLUB VIP =====
  if (modal.type === 'luxury_vip_modal') {
    const withParents = isLivingWithParents(state);
    const curLife = getLifestyleById(fin.lifestyle);
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('diamond', 15)} GAYA HIDUP</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="section-bar" style="margin-top:0;"><span class="section-title">Tingkat Gaya Hidup</span><span class="tag-pill">${withParents ? 'Ikut Ortu' : curLife.name}</span></div>
            ${withParents ? `
              <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">${pxIcon('lock', 14)} Gaya hidup masih ditanggung orang tua (Rp 0/th). Pisah rumah di usia 18+ untuk mengatur sendiri.</div>
            ` : `
              <div class="menu-list">
                ${LIFESTYLE_TIERS.map((t) => {
                  const active = fin.lifestyle === t.id;
                  return `
                    <button class="menu-row assets-row" data-set-life="${t.id}" style="${active ? 'border-color:var(--mint);background:var(--mint-soft);' : ''}">
                      <div class="menu-left">
                        <span class="menu-ico">${pxIcon(t.id === 'hemat' ? 'gold' : t.id === 'sederhana' ? 'rumah' : 'crown', 16)}</span>
                        <div class="assets-row-text">
                          <div class="menu-label">${t.name} (${rp(t.cost)}/th)</div>
                          <div class="assets-row-sub">${t.desc}</div>
                        </div>
                      </div>
                      <span class="tag-pill ${active ? 'mint' : ''}">${active ? 'Aktif' : 'Pilih'}</span>
                    </button>`;
                }).join('')}
              </div>
            `}

            <div class="section-bar"><span class="section-title">Keanggotaan Klub VIP</span></div>
            <div class="menu-list">
              ${VIP_PERKS_CATALOG.map((p) => {
                const owned = fin.vipPerks.includes(p.id);
                const cost = eraCost(p.cost, year);
                const locked = age < p.minAge;
                return `
                  <button class="menu-row assets-row ${locked ? 'locked' : ''}" data-buy-vip="${p.id}" ${owned || locked ? 'disabled' : ''}>
                    <div class="menu-left" style="flex:1;min-width:0;">
                      <span class="menu-ico">${pxIcon('crown', 16)}</span>
                      <div class="assets-row-text" style="flex:1;min-width:0;">
                        <div class="menu-label">${esc(p.name)}</div>
                        <div class="assets-row-sub">${locked ? `Usia ${p.minAge}+ tahun` : p.desc}</div>
                      </div>
                    </div>
                    <span class="tag-pill ${owned ? 'mint' : ''}">${owned ? 'Aktif' : rp(cost)}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-set-life]').forEach((b) => b.addEventListener('click', () => {
      const res = setLifestyle(state, b.dataset.setLife);
      ctx.toast(res.msg);
      ctx.save(); ctx.refresh();
    }));
    root.querySelectorAll('[data-buy-vip]').forEach((b) => b.addEventListener('click', () => {
      handleResult(buyVipPerk(state, b.dataset.buyVip), ctx, { type: 'luxury_vip_modal' });
    }));
    return true;
  }

  // ===== 6. PINJAMAN, CICILAN & SLIK OJK =====
  if (modal.type === 'loans_slik_modal') {
    const slik = getSlikMeta(fin.slikCol);
    const era = getEraInfo(year);
    const colTone = fin.slikCol <= 1 ? 'ok' : fin.slikCol <= 3 ? 'warn' : 'danger';

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('card', 15)} PINJAMAN</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="margin:0 0 10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:12.5px;">Kolektibilitas SLIK OJK</strong>
                <span class="tag-pill ${colTone === 'ok' ? 'mint' : colTone === 'warn' ? 'amber' : 'red'}">${slik.label}</span>
              </div>
              <div class="slik-meter">
                ${[1, 2, 3, 4, 5].map((c) => {
                  const t = c <= 1 ? 'ok' : c <= 3 ? 'warn' : 'danger';
                  return `<div class="slik-step ${c === fin.slikCol ? `active ${t}` : ''}">Kol ${c}</div>`;
                }).join('')}
              </div>
              <div style="font-size:11.5px;color:var(--text-muted);line-height:1.4;">${slik.desc}</div>
            </div>

            <div class="section-bar" style="margin-top:4px;"><span class="section-title">Cicilan & Pinjaman Aktif (${fin.loans.length})</span></div>
            ${fin.loans.length ? `
              <div class="menu-list" style="margin-bottom:10px;">
                ${fin.loans.map((ln) => {
                  const isIllegal = ln.kind === 'pinjol_ilegal';
                  return `
                    <div class="panel-card" style="margin:0;border-color:${isIllegal ? 'var(--danger)' : (ln.missedCount > 0 ? 'var(--amber)' : 'var(--border)')};">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                        <div>
                          <strong>${ln.label}</strong>
                          <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                            Sisa: <strong style="color:var(--danger);">${rp(ln.amount)}</strong> · Cicilan: ${rp(ln.annualInstallment || ln.amount)}/th
                          </div>
                          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                            ${isIllegal
                              ? (ln.reportedOjk ? 'Sudah dilaporkan ke Satgas Pasti OJK (teror dihentikan).' : 'Tanpa izin OJK · Bunga liar & risiko sebar data kontak!')
                              : (ln.ojkCapped ? `Berizin OJK · Batas total maks ${rp((ln.principal || ln.amount) * 2)} (100% pokok)` : 'Tercatat SLIK OJK')}
                            ${ln.missedCount > 0 ? ` · <strong style="color:var(--danger);white-space:nowrap;">Menunggak ${ln.missedCount}×</strong>` : ''}
                          </div>
                        </div>
                      </div>
                      <div class="seg-row" style="margin-top:8px;">
                        <button class="btn-sec" data-pay-loan="${ln.id}" data-mode="installment" ${liquid <= 0 ? 'disabled' : ''}>Bayar Cicilan</button>
                        <button class="btn-sec" data-pay-loan="${ln.id}" data-mode="full" ${liquid <= 0 ? 'disabled' : ''}>Lunasi</button>
                        ${ln.reportsSlik && !ln.restructured ? `<button class="btn-sec" data-restruct="${ln.id}">Restrukturisasi</button>` : ''}
                        ${isIllegal && !ln.reportedOjk ? `<button class="btn-danger" data-report-ojk="${ln.id}">Lapor OJK</button>` : ''}
                      </div>
                    </div>`;
                }).join('')}
              </div>
            ` : `<div class="panel-card" style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">Tidak ada cicilan atau pinjaman aktif.</div>`}

            <div class="section-bar"><span class="section-title">Ajukan Pinjaman Baru</span></div>
            ${age < 18 ? `
              <div class="panel-card" style="font-size:12px;color:var(--text-muted);">${pxIcon('lock', 14)} Pinjaman hanya tersedia mulai usia 18+ tahun.</div>
            ` : `
              <div class="menu-list">
                ${['bank', 'pinjol_legal', 'pinjol_ilegal'].map((pid) => {
                  const p = LOAN_PRODUCTS[pid];
                  const amt = eraCost(p.amount, year);
                  const eraBlocked = false;
                  return `
                    <div class="panel-card" style="margin:0;border-color:${pid === 'pinjol_ilegal' ? 'var(--danger)' : 'var(--border)'};">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          <span class="menu-ico">${pxIcon(p.ico, 17)}</span>
                          <div>
                            <strong>${esc(p.name)}</strong>
                            <div style="font-size:11.5px;color:var(--mint);font-weight:700;">Plafon ${rp(amt)} · Bunga ${Math.round(p.rate * 100)}%/th</div>
                          </div>
                        </div>
                      </div>
                      <div style="font-size:11.5px;color:var(--text-muted);margin:6px 0 8px;line-height:1.4;">${p.desc}</div>
                      <button class="${pid === 'pinjol_ilegal' ? 'btn-danger' : 'btn-sec'}" style="width:100%;" data-take-loan="${pid}" ${eraBlocked ? 'disabled' : ''}>
                        Ajukan ${esc(p.name)}
                      </button>
                    </div>`;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>`;

    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-take-loan]').forEach((b) => b.addEventListener('click', () => {
      handleResult(takeLoanProduct(state, b.dataset.takeLoan), ctx, { type: 'loans_slik_modal' });
    }));
    root.querySelectorAll('[data-pay-loan]').forEach((b) => b.addEventListener('click', () => {
      handleResult(payLoanInstallment(state, b.dataset.payLoan, b.dataset.mode), ctx, { type: 'loans_slik_modal' });
    }));
    root.querySelectorAll('[data-restruct]').forEach((b) => b.addEventListener('click', () => {
      handleResult(restructureLoan(state, b.dataset.restruct), ctx, { type: 'loans_slik_modal' });
    }));
    root.querySelectorAll('[data-report-ojk]').forEach((b) => b.addEventListener('click', () => {
      handleResult(reportIllegalPinjol(state, b.dataset.reportOjk), ctx, { type: 'loans_slik_modal' });
    }));
    return true;
  }

  // ===== 7. TAS BARANG PRIBADI (BELONGINGS) =====
  if (modal.type === 'belongings_modal') {
    const snap = getFinanceSnapshot(state);
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('bag', 15)} TAS BARANG PRIBADI</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="margin:0 0 8px;">
              <div class="fin-row"><span>Kendaraan (${fin.vehicles.length})</span><strong>${rp(snap.vehiclesTotal)}</strong></div>
              <div class="fin-row"><span>Properti (${fin.properties.length})</span><strong>${rp(snap.propertiesTotal)}</strong></div>
              <div class="fin-row"><span>Barang Berharga & Koleksi (${fin.possessions.length})</span><strong>${rp(snap.possessionsTotal)}</strong></div>
              <div class="fin-row"><span>Aset Premium</span><strong>${rp(snap.premiumAssetsTotal)}</strong></div>
            </div>
            ${fin.possessions.length ? `
              <div class="section-bar"><span class="section-title">Isi Tas & Koleksi</span></div>
              <div class="menu-list">
                ${fin.possessions.map((it) => `
                  <button class="menu-row assets-row" data-open-pos="${esc(it.id)}">
                    <div class="menu-left" style="flex:1;min-width:0;">
                      <span class="menu-ico">${pxIcon(it.ico || 'diamond', 16)}</span>
                      <div class="assets-row-text" style="flex:1;min-width:0;">
                        <div class="menu-label">${esc(it.name)}</div>
                        <div class="assets-row-sub">Nilai ${rp(it.value)} · Kondisi ${it.condition ?? 95}%</div>
                        ${renderItemEffectBadgesHtml(it, { itemType: 'possession', max: 3 })}
                      </div>
                    </div>
                    <span class="chev">${pxIcon('chev', 12)}</span>
                  </button>`).join('')}
              </div>
            ` : `<div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">Belum ada barang koleksi. Kunjungi Belanja & Pasar atau Balai Lelang Nusantara!</div>`}
            <button class="btn-primary" id="am-go-shop" style="margin-top:10px;width:100%;" ${age < 6 ? 'disabled' : ''}>Buka Belanja & Pasar</button>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-go-shop')?.addEventListener('click', () => ctx.openModal({ type: 'shopping_hub' }));
    root.querySelectorAll('[data-open-pos]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'possession_detail_modal', itemId: b.dataset.openPos });
    }));
    return true;
  }

  // ===== 8. DAFTAR PROPERTI & KONTRAK RUMAH =====
  if (modal.type === 'properties_modal') {
    const primaryProp = fin.properties.find((p) => p && !p.isLand && p.isPrimaryHome)
      || fin.properties.find((p) => p && !p.isLand && p.rented === false && p.occupied !== false)
      || null;
    const rentedHome = fin.rentedHome || null;
    const abroadNow = Boolean(state.char?.country && state.char.country !== 'Indonesia');
    const livingStatusLabel = abroadNow
      ? `Berdomisili di ${state.char.country}`
      : primaryProp
        ? `Rumah Sendiri (${esc(primaryProp.name)})`
        : rentedHome
          ? `Sewa Tahunan (${esc(rentedHome.name)})`
          : isLivingWithParents(state)
            ? 'Tinggal Bersama Orang Tua'
            : 'Sewa Harian dan Indekos';

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('rumah', 15)} HUNIAN DAN PROPERTI</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="margin:0 0 10px;">
              <div class="fin-row"><span>Status Tempat Tinggal</span><strong>${livingStatusLabel}</strong></div>
              <div class="fin-row"><span>Dana Cair Tersedia</span><strong style="color:var(--mint);">${rp(liquid)}</strong></div>
              ${rentedHome ? `
                <div class="fin-row"><span>Sewa Kontrak Aktif</span><strong>${rp(rentedHome.annualRent)} per tahun</strong></div>
                <button class="btn-sec" id="am-end-rental" style="width:100%;margin-top:8px;">Akhiri Kontrak Rumah Sewa</button>
              ` : ''}
            </div>

            <div class="section-bar"><span class="section-title">Aset Properti Dimiliki (${fin.properties.length})</span></div>
            ${fin.properties.length ? `
              <div class="menu-list" style="margin-bottom:10px;">
                ${fin.properties.map((p) => {
                  const upgCount = Array.isArray(p.upgrades) ? p.upgrades.length : 0;
                  const linkedLoan = fin.loans.find((l) => l.linkedAssetId === p.id && (l.amount || 0) > 0);
                  const remainingKpr = linkedLoan ? Math.round(linkedLoan.amount || 0) : 0;
                  const netEquity = Math.round((p.value || 0) - remainingKpr);
                  const propLoc = p.location || (p.isInternational ? 'Luar Negeri' : 'Indonesia');
                  const badges = [];
                  badges.push(`<span class="eff-badge is-cyan">📍 ${esc(propLoc)}</span>`);
                  if (p.isPrimaryHome) badges.push('<span class="assets-loan-flag ok">Hunian Utama</span>');
                  else if (p.rented && !p.isProductiveLand && !p.isLand) badges.push('<span class="assets-loan-flag ok">Disewakan</span>');
                  if (p.haunted) badges.push('<span class="assets-loan-flag bad">Angker</span>');
                  if (p.isProductiveLand) badges.push('<span class="assets-loan-flag ok">Lahan Produktif</span>');
                  if (p.insured) badges.push('<span class="assets-loan-flag ok">Asuransi</span>');
                  if ((p.tenantArrears || 0) > 0) badges.push('<span class="assets-loan-flag bad">Tunggakan Sewa</span>');
                  if ((p.pbbArrears || 0) > 0) badges.push('<span class="assets-loan-flag bad">Tunggakan PBB</span>');
                  if (p.isInternational) badges.push('<span class="eff-badge is-violet">Luar Negeri</span>');
                  const statusSub = p.isProductiveLand
                    ? `${p.harvestLabel || 'Panen'} ±${rp((p.monthlyRent || 0) * 12)}/th`
                    : p.isLand
                      ? 'Lahan kosong · bisa dibangun'
                      : p.rented
                        ? `Disewakan ${rp(p.monthlyRent || 0)}/bln`
                        : 'Ditempati sendiri';
                  return `
                    <button class="menu-row assets-row" data-open-prop="${esc(p.id)}">
                      <div class="menu-left" style="flex:1;min-width:0;">
                        <span class="menu-ico">${propertyIcon(p, 18)}</span>
                        <div class="assets-row-text" style="flex:1;min-width:0;">
                          <div class="menu-label">${esc(p.name)}</div>
                          <div class="item-effect-badges">${badges.join('')}</div>
                          <div class="assets-row-sub">Nilai ${rp(p.value)} · ${statusSub} · Kondisi ${p.condition ?? 95}%${upgCount ? ` · ${upgCount} fasilitas` : ''}</div>
                          <div class="prop-equity-line">
                            <span>Ekuitas Bersih: <strong class="${netEquity < 0 ? 'mkt-down' : 'mkt-up'}">${rp(netEquity)}</strong></span>
                            ${linkedLoan ? `<span class="prop-kpr-tag">Sisa KPR ${rp(remainingKpr)}</span>` : '<span class="prop-paid-tag">Lunas</span>'}
                          </div>
                        </div>
                      </div>
                      <span class="chev">${pxIcon('chev', 12)}</span>
                    </button>`;
                }).join('')}
              </div>
            ` : `<div class="panel-card" style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">Kamu belum memiliki properti. Beli rumah, lahan produktif, kontrakan, vila, atau properti lintas kota &amp; luar negeri melalui agen di bawah.</div>`}

            <div class="seg-row" style="margin-bottom:8px;">
              <button class="btn-sec" id="am-agen-kpr">Developer Rumah &amp; KPR</button>
              <button class="btn-sec" id="am-agen-vila">Komersial, Kos &amp; Vila</button>
            </div>
            <div class="seg-row" style="margin-bottom:12px;">
              <button class="btn-sec" id="am-agen-lahan">Lahan &amp; Rumah Angker</button>
              <button class="btn-sec" id="am-agen-global">🌍 Lintas Kota &amp; Luar Negeri</button>
            </div>

            ${age >= 18 && !abroadNow ? `
              <div class="section-bar"><span class="section-title">Kontrak Rumah Tahunan</span></div>
              <div class="menu-list">
                ${RENTAL_HOME_CATALOG.map((tier) => {
                  const annualCost = eraCost(tier.annualRent, year);
                  const isCurrent = rentedHome?.id === tier.id;
                  return `
                    <div class="panel-card" style="margin:0 0 8px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong>${tier.name}</strong>
                        <strong style="color:var(--accent);">${rp(annualCost)} per tahun</strong>
                      </div>
                      <div style="font-size:11.5px;color:var(--text-muted);margin:4px 0 8px;">${tier.desc}</div>
                      <button class="${isCurrent ? 'btn-sec' : 'btn-primary'}" style="width:100%;" data-rent-home="${tier.id}" ${isCurrent ? 'disabled' : ''}>
                        ${isCurrent ? 'Sedang Ditempati' : `Kontrak Sekarang (${rp(annualCost)})`}
                      </button>
                    </div>`;
                }).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-end-rental')?.addEventListener('click', () => handleResult(endHomeRental(state), ctx, { type: 'properties_modal' }));
    root.querySelectorAll('[data-open-prop]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'property_detail_modal', propId: b.dataset.openProp });
    }));
    root.querySelectorAll('[data-rent-home]').forEach((b) => b.addEventListener('click', () => {
      handleResult(rentHomeContract(state, b.dataset.rentHome), ctx, { type: 'properties_modal' });
    }));
    root.querySelector('#am-agen-kpr')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'agen_rumah_kpr' }));
    root.querySelector('#am-agen-vila')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'agen_komersial_vila' }));
    root.querySelector('#am-agen-lahan')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'agen_lahan_angker' }));
    root.querySelector('#am-agen-global')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'agen_properti_global' }));
    return true;
  }

  // ===== 9. DETAIL PROPERTI & KEHIDUPAN RUMAH =====
  if (modal.type === 'property_detail_modal') {
    const p = fin.properties.find((x) => x.id === modal.propId);
    if (!p) { closeTempAndRefresh(); return true; }
    const linkedLoan = fin.loans.find((l) => l.linkedAssetId === p.id && l.amount > 0);
    const cond = Math.round(p.condition ?? 95);
    const upgrades = Array.isArray(p.upgrades) ? p.upgrades : [];
    const hasSolar = upgrades.includes('panel_surya');
    const effUpkeep = hasSolar ? Math.round((p.upkeep || 0) * 0.65) : (p.upkeep || 0);
    const activeStrat = RENT_PRICING_STRATEGIES[p.rentStrategy] || RENT_PRICING_STRATEGIES.standar;
    const estInsPremium = Math.max(eraCost(450000, year), Math.round((p.value || 150000000) * 0.0035));
    const estShmPrincipal = Math.round((p.value || 0) * 0.5);
    const availableUpgrades = PROPERTY_UPGRADES_CATALOG.filter((u) => !upgrades.includes(u.id));
    const installedUpgradeNames = PROPERTY_UPGRADES_CATALOG.filter((u) => upgrades.includes(u.id)).map((u) => u.name);
    const isBoomNow = state.meta?.lastMacroCondition === 'boom' || state.meta?.macroCondition === 'boom';
    const segLabelMap = { hunian: 'Hunian', komersial: 'Komersial / Sewa', lahan_produktif: 'Lahan Produktif', angker: 'Properti Angker' };
    const segLabel = p.haunted ? 'Properti Angker' : (segLabelMap[p.segment] || (p.isProductiveLand ? 'Lahan Produktif' : p.isLand ? 'Lahan Kosong' : 'Hunian'));

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon ${p.haunted ? 'red' : ''}">
            <button class="modal-back-btn" id="am-back" style="background:rgba(255,255,255,0.2);color:inherit;border-color:rgba(255,255,255,0.45);">← Properti</button>
            <span class="bl-ribbon-title">KELOLA PROPERTI</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;max-height:76vh;overflow-y:auto;">
            <div class="bl-item-head" style="justify-content:flex-start;">
              ${propertyIcon(p, 20)}<span>${esc(p.name)}${p.isPrimaryHome ? ' <span class="assets-loan-flag ok">Rumah Utama</span>' : ''}${p.haunted ? ' <span class="assets-loan-flag bad">Angker</span>' : ''}${p.cleansed ? ' <span class="assets-loan-flag ok">Sudah Diruwat</span>' : ''}</span>
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Lokasi</span><strong>📍 ${esc(p.location || 'Indonesia')}${p.isInternational ? ' · Internasional' : ''}</strong></div>
              <div class="fin-row"><span>Segmen Aset</span><strong>${segLabel === 'Hunian' && p.segment === 'internasional' ? 'Investasi Internasional' : segLabel}</strong></div>
              <div class="fin-row"><span>Nilai Pasar</span><strong>${rp(p.value)}</strong></div>
              ${linkedLoan ? `<div class="fin-row"><span>Ekuitas Bersih</span><strong class="${(p.value - linkedLoan.amount) < 0 ? 'mkt-down' : 'mkt-up'}">${rp(Math.round((p.value || 0) - linkedLoan.amount))}</strong></div>` : ''}
              <div class="fin-row"><span>Kondisi ${p.isProductiveLand ? 'Lahan' : 'Bangunan'}</span><strong style="color:${condColor(cond)};">${cond}%</strong></div>
              <div class="fin-row"><span>Perawatan Tahunan</span><strong>${rp(effUpkeep)}${hasSolar ? ' (hemat 35%)' : ''}</strong></div>
              ${p.isProductiveLand
                ? `<div class="fin-row"><span>Estimasi Hasil</span><strong style="color:var(--mint);">${p.harvestLabel || 'Panen'} ±${rp((p.monthlyRent || 0) * 12)}/th</strong></div>`
                : (!p.isLand
                  ? `<div class="fin-row"><span>Status Hunian</span><strong>${p.isPrimaryHome ? 'Hunian Utama' : p.rented ? `Disewakan (${rp(Math.round((p.monthlyRent || 0) * activeStrat.rentMult))} per bulan)` : 'Dipakai Sendiri'}</strong></div>`
                  : '<div class="fin-row"><span>Tipe Aset</span><strong>Lahan Kosong Siap Bangun</strong></div>')}
              ${!p.isLand && !p.isProductiveLand ? `<div class="fin-row"><span>Asuransi Bangunan</span><strong style="color:${p.insured ? 'var(--mint)' : 'var(--text-muted)'};">${p.insured ? 'Aktif · Proteksi 80%' : 'Belum Aktif'}</strong></div>` : ''}
              ${(p.tenantArrears || 0) > 0 ? `<div class="fin-row"><span>Tunggakan Penyewa</span><strong style="color:var(--danger);">${rp(p.tenantArrears)}</strong></div>` : ''}
              ${(p.pbbArrears || 0) > 0 ? `<div class="fin-row"><span>Tunggakan PBB</span><strong style="color:var(--danger);">${rp(p.pbbArrears)}</strong></div>` : ''}
              ${linkedLoan ? `<div class="fin-row"><span>Pinjaman Terikat</span><strong style="color:var(--danger);">${esc(linkedLoan.label)} · ${rp(linkedLoan.amount)}</strong></div>` : ''}
              ${installedUpgradeNames.length ? `<div style="margin-top:6px;font-size:11.5px;color:var(--mint);"><strong>Fasilitas Terpasang:</strong> ${installedUpgradeNames.join(' · ')}</div>` : ''}
            </div>

            ${isBoomNow ? `
              <div class="panel-card" style="margin:0 0 8px;padding:7px 10px;border-color:var(--mint);font-size:11.5px;color:var(--mint);">
                <strong>Momentum Ekonomi Boom!</strong> Jual properti sekarang untuk harga jual premium <strong>+22%</strong>!
              </div>
            ` : ''}

            ${p.haunted ? `
              <div class="panel-card haunted-panel">
                <div class="haunted-panel-title">${pxIcon('warn', 14)} Sinergi Mistis &amp; Konten Horor</div>
                <div class="haunted-panel-sub">Properti ini berstatus angker. Bersihkan aura mistisnya agar nilai pasar melonjak <strong>2× lipat</strong>, atau manfaatkan untuk konten uji nyali viral di TikTok / IG!</div>
                <div class="choice-stack" style="margin-top:8px;">
                  <button class="btn-primary" id="prop-cleanse-ustadz">Panggil Ustadz / Pemuka Agama (${rp(eraCost(2500000, year))}) — Nilai 2×</button>
                  <button class="choice-btn" id="prop-cleanse-paranormal">Panggil Orang Pintar (${rp(eraCost(4500000, year))}) — Nilai 2×</button>
                  <button class="choice-btn" id="prop-uji-tt">Rekam Konten Uji Nyali TikTok Live (Follower + Endorse)</button>
                  <button class="choice-btn" id="prop-uji-ig">Rekam Konten Uji Nyali IG Reels (Follower + Endorse)</button>
                </div>
              </div>
            ` : ''}

            <div class="choice-stack">
              ${(p.tenantArrears || 0) > 0 ? `
                <button class="btn-primary" id="prop-collect-arrears">Tagih Tunggakan Penyewa (${rp(p.tenantArrears)})</button>
              ` : ''}
              ${(p.pbbArrears || 0) > 0 ? `
                <button class="btn-primary" id="prop-pay-pbb">Lunasi Tunggakan PBB (${rp(p.pbbArrears)})</button>
              ` : ''}

              ${p.isProductiveLand ? `
                <button class="choice-btn" id="prop-renov">Rawat &amp; Revitalisasi Lahan (Kondisi 100% + Hasil +8%)</button>
              ` : p.isLand ? `
                <div class="section-bar" style="margin-top:4px;"><span class="section-title">Bangun di Atas Lahan Ini</span></div>
                ${LAND_BUILD_PLANS.map((pl) => {
                  const buildCost = eraCost(pl.cost, year);
                  return `
                    <button class="choice-btn" data-build-land="${pl.id}">
                      <div style="font-weight:800;">${pl.name} (${rp(buildCost)})</div>
                      <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${pl.desc}</div>
                    </button>`;
                }).join('')}
              ` : `
                ${!p.isPrimaryHome ? `<button class="btn-primary" id="prop-set-primary">Jadikan Rumah Utama</button>` : ''}
                ${!p.rented ? `<button class="choice-btn" id="prop-gathering">${p.housewarmingDone ? 'Gelar Kumpul Keluarga di Rumah' : 'Gelar Syukuran Rumah Baru'}</button>` : ''}
                <button class="choice-btn" id="prop-renov">Renovasi Bangunan (Kondisi 100% + Sewa +8%)</button>
                <button class="choice-btn" id="prop-rent">${p.rented ? 'Hentikan Sewa (Pakai Sendiri)' : `Sewakan Properti (${rp(p.monthlyRent || 0)} per bulan)`}</button>

                ${p.rented ? `
                  <div class="panel-card" style="margin:2px 0;">
                    <div style="font-size:11.5px;font-weight:800;margin-bottom:5px;">Strategi Tarif Sewa</div>
                    <div class="chip-row" style="flex-wrap:wrap;margin-bottom:5px;">
                      ${Object.values(RENT_PRICING_STRATEGIES).map((st) => `
                        <button class="chip-btn ${st.id === activeStrat.id ? 'active' : ''}" data-rent-strat="${st.id}">${st.label}</button>
                      `).join('')}
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);">${activeStrat.desc}</div>
                  </div>
                ` : ''}

                <button class="choice-btn" id="prop-insure">
                  ${p.insured ? 'Nonaktifkan Asuransi Bangunan' : `Aktifkan Asuransi Bangunan (${rp(estInsPremium)} per tahun)`}
                </button>

                ${availableUpgrades.length ? `
                  <div class="section-bar" style="margin-top:4px;"><span class="section-title">Tingkatkan Fasilitas Rumah</span></div>
                  ${availableUpgrades.map((u) => {
                    const upgCost = eraCost(u.cost, year);
                    return `
                      <button class="choice-btn" data-prop-upg="${u.id}">
                        <div style="font-weight:800;">${u.name} (${rp(upgCost)})</div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${u.desc}</div>
                      </button>`;
                  }).join('')}
                ` : ''}
              `}

              ${!linkedLoan && age >= 18 ? `
                <button class="choice-btn" id="prop-shm-loan">Agunan SHM Kredit Multiguna (Cair ${rp(estShmPrincipal)})</button>
              ` : ''}
              ${(() => {
                const condFactor = 0.72 + 0.23 * ((p.condition ?? 90) / 100);
                const estSale = Math.round((p.value || 0) * condFactor * (isBoomNow ? 1.22 : 1.0));
                if (linkedLoan) {
                  const estNet = estSale - Math.round(linkedLoan.amount || 0);
                  const sellLabel = estNet >= 0
                    ? `Jual & Lunasi KPR (Sisa Bersih ~${rp(estNet)})`
                    : `Jual & Tutup KPR (Kurang ~${rp(Math.abs(estNet))})`;
                  return `<button class="btn-danger" id="prop-sell">${sellLabel}${isBoomNow ? ' · Boom +22%' : ''}</button>`;
                }
                return `<button class="btn-danger" id="prop-sell">${isBoomNow ? `Jual Properti (Bonus Boom +22% · ~${rp(estSale)})` : `Jual Properti (~${rp(estSale)})`}</button>`;
              })()}
            </div>
          </div>
        </div>
      </div>`;

    const backDetail = { type: 'property_detail_modal', propId: p.id };
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-back')?.addEventListener('click', () => ctx.openModal({ type: 'properties_modal' }));
    root.querySelector('#prop-collect-arrears')?.addEventListener('click', () => handleResult(collectTenantArrears(state, p.id), ctx, backDetail));
    root.querySelector('#prop-cleanse-ustadz')?.addEventListener('click', () => handleResult(cleanseHauntedProperty(state, p.id, 'ustadz'), ctx, backDetail));
    root.querySelector('#prop-cleanse-paranormal')?.addEventListener('click', () => handleResult(cleanseHauntedProperty(state, p.id, 'orang_pintar'), ctx, backDetail));
    root.querySelector('#prop-uji-tt')?.addEventListener('click', () => handleResult(filmHauntedContent(state, p.id, 'tt'), ctx, backDetail));
    root.querySelector('#prop-uji-ig')?.addEventListener('click', () => handleResult(filmHauntedContent(state, p.id, 'ig'), ctx, backDetail));
    root.querySelector('#prop-pay-pbb')?.addEventListener('click', () => handleResult(payPropertyPbb(state, p.id), ctx, backDetail));
    root.querySelector('#prop-set-primary')?.addEventListener('click', () => handleResult(setPrimaryHome(state, p.id), ctx, backDetail));
    root.querySelector('#prop-gathering')?.addEventListener('click', () => handleResult(hostHomeGathering(state, p.id), ctx, backDetail));
    root.querySelector('#prop-renov')?.addEventListener('click', () => handleResult(renovateProperty(state, p.id), ctx, backDetail));
    root.querySelector('#prop-rent')?.addEventListener('click', () => handleResult(toggleRentProperty(state, p.id), ctx, backDetail));
    root.querySelector('#prop-insure')?.addEventListener('click', () => handleResult(togglePropertyInsurance(state, p.id), ctx, backDetail));
    root.querySelector('#prop-shm-loan')?.addEventListener('click', () => handleResult(takeHomeEquityLoan(state, p.id, 0.5), ctx, backDetail));
    root.querySelectorAll('[data-rent-strat]').forEach((b) => b.addEventListener('click', () => {
      handleResult(setPropertyRentStrategy(state, p.id, b.dataset.rentStrat), ctx, backDetail);
    }));
    root.querySelectorAll('[data-prop-upg]').forEach((b) => b.addEventListener('click', () => {
      handleResult(installPropertyUpgrade(state, p.id, b.dataset.propUpg), ctx, backDetail);
    }));
    root.querySelectorAll('[data-build-land]').forEach((b) => b.addEventListener('click', () => {
      handleResult(buildOnLand(state, p.id, b.dataset.buildLand), ctx, backDetail);
    }));
    root.querySelector('#prop-sell')?.addEventListener('click', () => handleResult(sellPropertyItem(state, p.id), ctx));
    return true;
  }

  // ===== 10. DETAIL KENDARAAN =====
  if (modal.type === 'vehicle_detail_modal') {
    const v = fin.vehicles.find((x) => x.id === modal.vehicleId);
    if (!v) { closeTempAndRefresh(); return true; }
    const linkedLoan = fin.loans.find((l) => l.linkedAssetId === v.id);
    const cond = Math.round(v.condition ?? 95);
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">DETAIL KENDARAAN</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${vehicleIcon(v.vehicleClass || v.type, 20)}<span>${esc(v.name)}</span></div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Nilai Pasar</span><strong>${rp(v.value)}</strong></div>
              <div class="fin-row"><span>Kondisi</span><strong style="color:${condColor(cond)};">${cond}%</strong></div>
              <div class="fin-row"><span>Pajak & Servis/Th</span><strong>${rp(v.upkeep || 0)}</strong></div>
              ${v.reqSim ? `<div class="fin-row"><span>Syarat SIM</span><strong>SIM ${v.reqSim}</strong></div>` : ''}
              ${linkedLoan ? `<div class="fin-row"><span>Cicilan Leasing</span><strong style="color:var(--danger);">Sisa ${rp(linkedLoan.amount)}</strong></div>` : ''}
            </div>
            <div class="choice-stack">
              <button class="choice-btn" id="veh-drive">Bawa Jalan-Jalan / Nikmati Perjalanan</button>
              <button class="choice-btn" id="veh-service">Servis & Perawatan Bengkel (Pulihkan 100%)</button>
              ${linkedLoan ? `<button class="choice-btn" id="veh-loan">Kelola Cicilan Leasing →</button>` : ''}
              ${age >= 17 ? `<button class="btn-danger" id="veh-sell">Jual Kendaraan</button>` : ''}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#veh-drive')?.addEventListener('click', () => handleResult(driveVehicle(state, v.id), ctx));
    root.querySelector('#veh-service')?.addEventListener('click', () => handleResult(serviceVehicle(state, v.id), ctx));
    root.querySelector('#veh-loan')?.addEventListener('click', () => ctx.openModal({ type: 'loans_slik_modal' }));
    root.querySelector('#veh-sell')?.addEventListener('click', () => handleResult(sellVehicleItem(state, v.id), ctx));
    return true;
  }

  // ===== 11. DETAIL BARANG BERHARGA & KOLEKSI =====
  if (modal.type === 'possession_detail_modal') {
    const item = fin.possessions.find((x) => x.id === modal.itemId);
    if (!item) { closeTempAndRefresh(); return true; }
    const cond = Math.round(item.condition ?? 95);
    const hasMuseum = Boolean(fin.premiumAssets?.museum);
    const isPhone = isPhonePossession(item);
    const phMeta = isPhone ? resolvePhoneMeta(item) : null;
    const isActivePhone = isPhone && state.phone?.activePhoneId === item.id;
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">${isPhone ? 'DETAIL PONSEL' : 'BARANG BERHARGA'}</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon(item.ico || 'diamond', 20)}<span>${esc(item.name)}${isActivePhone ? ' <span class="assets-loan-flag ok">HP Aktif</span>' : ''}</span></div>
            ${renderItemEffectBadgesHtml(item, { itemType: 'possession', max: 5 })}
            ${item.desc ? `<div class="bl-prompt" style="text-align:left;margin:6px 0 8px;">${esc(item.desc)}</div>` : ''}
            <div class="bl-cost-box">
              <div class="fin-row"><span>Nilai Taksiran</span><strong>${rp(item.value)}</strong></div>
              <div class="fin-row"><span>Kondisi</span><strong style="color:${condColor(cond)};">${cond}%</strong></div>
              ${phMeta ? `<div class="fin-row"><span>Merk & OS</span><strong>${phMeta.brand} · ${PHONE_OS_LABELS[phMeta.phoneOs] || phMeta.phoneOs}</strong></div>` : ''}
              ${phMeta ? `<div class="fin-row"><span>Kelas</span><strong>${PHONE_TIER_LABELS[phMeta.phoneTier] || phMeta.phoneTier}</strong></div>` : ''}
              ${phMeta ? `<div class="fin-row"><span>Kamera / Performa</span><strong>${phMeta.cameraScore} / ${phMeta.perfScore}</strong></div>` : ''}
              ${!isPhone ? `<div class="fin-row"><span>Keaslian</span><strong>${item.isFake ? 'Imitasi (KW)' : 'Asli / Bersertifikat'}</strong></div>` : ''}
              ${item.inMuseum ? `<div class="fin-row"><span>Status Galeri</span><strong style="color:var(--mint);">Sedang Dipajang</strong></div>` : ''}
            </div>
            <div class="choice-stack">
              ${isPhone && !isActivePhone ? `<button class="btn-primary" id="pos-set-active-phone">Jadikan HP Aktif</button>` : ''}
              ${isPhone ? `<button class="choice-btn" id="pos-open-phone">Buka Menu HP</button>` : ''}
              <button class="choice-btn" id="pos-use">${item.category === 'musik' ? 'Mainkan Alat Musik' : item.category === 'perhiasan' || item.category === 'imitasi' ? 'Kenakan Perhiasan' : 'Gunakan / Nikmati Barang'}</button>
              <button class="choice-btn" id="pos-clean">Rawat & Poles (Pulihkan 100%)</button>
              ${hasMuseum ? `<button class="choice-btn" id="pos-museum">${item.inMuseum ? 'Turunkan dari Galeri Pribadi' : 'Pajang di Galeri / Museum Pribadi'}</button>` : ''}
              <button class="choice-btn" id="pos-gift">Hadiahkan ke Orang Tua / Pasangan / Teman →</button>
              ${age >= 17 ? `<button class="choice-btn" id="pos-pawn">Gadai / Lepas Cepat di Pegadaian</button>` : ''}
              ${age >= 17 ? `<button class="btn-danger" id="pos-sell">Jual Barang</button>` : ''}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#pos-set-active-phone')?.addEventListener('click', () => handleResult(setActivePhone(state, item.id), ctx, { type: 'possession_detail_modal', itemId: item.id }));
    root.querySelector('#pos-open-phone')?.addEventListener('click', () => ctx.openModal({ type: 'phone_home' }));
    root.querySelector('#pos-use')?.addEventListener('click', () => handleResult(usePossession(state, item.id), ctx));
    root.querySelector('#pos-clean')?.addEventListener('click', () => handleResult(maintainPossession(state, item.id), ctx));
    root.querySelector('#pos-museum')?.addEventListener('click', () => handleResult(toggleMuseumDisplay(state, item.id), ctx));
    root.querySelector('#pos-gift')?.addEventListener('click', () => ctx.openModal({ type: 'gift_possession_npc', itemId: item.id }));
    root.querySelector('#pos-pawn')?.addEventListener('click', () => handleResult(pawnPossession(state, item.id), ctx));
    root.querySelector('#pos-sell')?.addEventListener('click', () => handleResult(sellPossession(state, item.id), ctx));
    return true;
  }

  // ===== 12. PILIH PENERIMA HADIAH BARANG =====
  if (modal.type === 'gift_possession_npc') {
    const item = fin.possessions.find((x) => x.id === modal.itemId);
    if (!item) { closeTemp(); return true; }
    const candidates = (state.npcs || []).filter((n) => n.alive && !['late', 'pets', 'exes'].includes(n.group));
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <button class="modal-back-btn" id="am-back">← Kembali</button>
            <div class="modal-title">HADIAHKAN KE SIAPA?</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            Barang: <strong>${esc(item.name)}</strong>${item.isFake ? ' · <span style="color:var(--danger);">Awas ketahuan KW!</span>' : ''}
          </div>
          <div class="modal-scroll">
            ${candidates.length ? `
              <div class="menu-list">
                ${candidates.map((n) => `
                  <button class="menu-row assets-row" data-gift-to="${esc(n.id)}">
                    <div class="menu-left">
                      <span class="menu-ico">${pxIcon('gift', 16)}</span>
                      <div class="assets-row-text">
                        <div class="menu-label">${esc(n.name)} (${esc(n.role)})</div>
                        <div class="assets-row-sub">Kedekatan ${n.closeness}%</div>
                      </div>
                    </div>
                    <span class="tag-pill">Kirim</span>
                  </button>`).join('')}
              </div>
            ` : `<div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">Belum ada relasi aktif yang bisa diberi hadiah.</div>`}
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-back')?.addEventListener('click', () => ctx.openModal({ type: 'possession_detail_modal', itemId: item.id }));
    root.querySelectorAll('[data-gift-to]').forEach((b) => b.addEventListener('click', () => {
      handleResult(giftPossessionToNpc(state, item.id, b.dataset.giftTo), ctx);
    }));
    return true;
  }

  // ===== 13. BALAI LELANG NUSANTARA =====
  if (modal.type === 'auction_modal') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('scale', 15)} BALAI LELANG NUSANTARA</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            Kas: <strong style="color:var(--mint);">${rp(fin.cash)}</strong> · Menangkan artefak langka untuk koleksi atau pajangan Galeri Pribadi (maks 2×/th).
          </div>
          ${age < 18 ? `
            <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">${pxIcon('lock', 14)} Balai Lelang Nusantara terbuka mulai usia 18+ tahun.</div>
          ` : `
            <div class="modal-scroll">
              ${AUCTION_CATALOG.map((auc) => {
                const base = eraCost(auc.basePrice, year);
                return `
                  <div class="panel-card" style="margin:0 0 8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="menu-ico">${pxIcon(auc.ico, 17)}</span>
                      <div>
                        <strong>${auc.name}</strong>
                        <div style="font-size:11.5px;color:var(--text-muted);">${auc.desc}</div>
                      </div>
                    </div>
                    <div class="seg-row" style="margin-top:8px;">
                      <button class="btn-sec" data-bid="${auc.id}" data-mult="1.0">Hemat (${rp(base)})</button>
                      <button class="btn-sec" data-bid="${auc.id}" data-mult="1.15">Standar (${rp(Math.round(base * 1.15))})</button>
                      <button class="btn-sec" data-bid="${auc.id}" data-mult="1.35">Agresif (${rp(Math.round(base * 1.35))})</button>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          `}
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-bid]').forEach((b) => b.addEventListener('click', () => {
      handleResult(bidAuctionItem(state, b.dataset.bid, Number(b.dataset.mult)), ctx);
    }));
    return true;
  }

  // ===== 13.5 HUB ASET PREMIUM =====
  if (modal.type === 'premium_hub_modal') {
    const backRef = { type: 'premium_hub_modal' };
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('crown', 15)} ASET PREMIUM</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div class="modal-scroll">
            <div class="menu-list">
              ${['resort', 'museum', 'garage', 'zoo'].map((key) => {
                const spec = PREMIUM_ASSETS_CATALOG[key];
                const owned = fin.premiumAssets?.[key];
                const subText = owned ? `Lv ${owned.level} · ${rp(owned.value)}` : '';
                return `
                  <button class="menu-row assets-row" data-hub-premium="${key}">
                    <div class="menu-left">
                      <span class="menu-ico">${pxIcon(spec.ico, 18)}</span>
                      <div class="assets-row-text">
                        <div class="menu-label">${spec.name}</div>
                        ${subText ? `<div class="assets-row-sub">${subText}</div>` : ''}
                      </div>
                    </div>
                    <span class="chev">${pxIcon('chev', 12)}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-hub-modal]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: b.dataset.hubModal, _backModal: backRef });
    }));
    root.querySelectorAll('[data-hub-premium]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'premium_asset_modal', assetKey: b.dataset.hubPremium, _backModal: backRef });
    }));
    return true;
  }

  // ===== 14. ASET PREMIUM (RESOR, MUSEUM, GARASI BALAP, TAMAN SATWA) =====
  if (modal.type === 'premium_asset_modal') {
    const key = modal.assetKey;
    const spec = PREMIUM_ASSETS_CATALOG[key];
    if (!spec) { closeTemp(); return true; }
    const owned = fin.premiumAssets?.[key];
    const buyCost = eraCost(spec.cost, year);
    const exhibited = key === 'museum' ? fin.possessions.filter((p) => p.inMuseum && !p.isFake) : [];
    const raceCars = key === 'garage' ? fin.vehicles.filter((v) => v.vehicleClass === 'balap' || v.type === 'mobil') : [];

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            ${modal._backModal ? `<button class="modal-back-btn" id="am-back" style="background:rgba(255,255,255,0.2);color:inherit;border-color:rgba(255,255,255,0.45);">← Kembali</button>` : '<span style="width:26px;"></span>'}
            <span class="bl-ribbon-title">ASET PREMIUM</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon(spec.ico, 20)}<span>${spec.name}</span></div>
            <div class="bl-prompt" style="text-align:left;margin-bottom:8px;">${spec.desc}</div>
            ${!owned ? `
              <div class="bl-cost-box">
                <div class="fin-row"><span>Harga Akuisisi</span><strong>${rp(buyCost)}</strong></div>
                <div class="fin-row"><span>Estimasi Pendapatan/Th</span><strong style="color:var(--mint);">${spec.annualIncome ? rp(eraCost(spec.annualIncome, year)) : 'Hadiah Balap Sirkuit'}</strong></div>
                <div class="fin-row"><span>Biaya Operasional/Th</span><strong>${rp(eraCost(spec.annualUpkeep, year))}</strong></div>
                <div class="fin-row"><span>Syarat Usia</span><strong>${spec.minAge}+ tahun</strong></div>
              </div>
              <button class="btn-primary" id="prem-buy" style="width:100%;" ${age < spec.minAge || liquid < buyCost ? 'disabled' : ''}>
                ${age < spec.minAge ? `Terbuka Usia ${spec.minAge}+` : `Beli ${spec.name} (${rp(buyCost)})`}
              </button>
            ` : `
              <div class="bl-cost-box">
                <div class="fin-row"><span>Level Fasilitas</span><strong>Level ${owned.level} / 5</strong></div>
                <div class="fin-row"><span>Nilai Aset</span><strong>${rp(owned.value)}</strong></div>
                <div class="fin-row"><span>Operasional/Th</span><strong>${rp(owned.annualUpkeep)}</strong></div>
                ${key === 'museum' ? `<div class="fin-row"><span>Koleksi Dipajang</span><strong style="color:var(--mint);">${exhibited.length} barang asli</strong></div>` : ''}
                ${key === 'garage' ? `<div class="fin-row"><span>Mobil Siap Balap</span><strong>${raceCars.length} unit · ${owned.trophies || 0} Trofi</strong></div>` : ''}
              </div>
              <div class="choice-stack">
                ${key === 'garage' ? `<button class="btn-primary" id="prem-race">Ikut Kejuaraan Balap Sirkuit Nusantara</button>` : ''}
                ${key === 'garage' ? `<button class="choice-btn" id="prem-shop-race">Belanja Mobil Balap Sentul →</button>` : ''}
                ${key === 'museum' ? `<button class="choice-btn" id="prem-open-bag">Pilih Koleksi untuk Dipajang →</button>` : ''}
                <button class="choice-btn" id="prem-promote">Gelar Acara Promosi Spesial</button>
                <button class="choice-btn" id="prem-upgrade" ${owned.level >= 5 ? 'disabled' : ''}>Ekspansi ke Level ${owned.level + 1} (${rp(Math.round(owned.value * 0.22))})</button>
                <button class="btn-danger" id="prem-sell">Jual ${spec.name}</button>
              </div>
            `}
          </div>
        </div>
      </div>`;

    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#am-back')?.addEventListener('click', () => {
      if (nav.goBack) nav.goBack();
      else if (modal._backModal) ctx.openModal(modal._backModal, { replace: true });
      else closeTemp();
    });
    root.querySelector('#prem-buy')?.addEventListener('click', () => handleResult(buyPremiumAsset(state, key), ctx, { type: 'premium_asset_modal', assetKey: key }));
    root.querySelector('#prem-race')?.addEventListener('click', () => handleResult(managePremiumAsset(state, key, 'race_event'), ctx));
    root.querySelector('#prem-shop-race')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'dealer_balap' }));
    root.querySelector('#prem-open-bag')?.addEventListener('click', () => ctx.openModal({ type: 'belongings_modal' }));
    root.querySelector('#prem-promote')?.addEventListener('click', () => handleResult(managePremiumAsset(state, key, 'promote'), ctx));
    root.querySelector('#prem-upgrade')?.addEventListener('click', () => handleResult(managePremiumAsset(state, key, 'upgrade'), ctx));
    root.querySelector('#prem-sell')?.addEventListener('click', () => handleResult(managePremiumAsset(state, key, 'sell'), ctx));
    return true;
  }

  // ===== 15. BUKU RESEP NUSANTARA =====
  if (modal.type === 'cookbook_modal') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('cook', 15)} BUKU RESEP NUSANTARA</div>
            <button class="bl-close-x" id="am-close" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            Terbuka ${fin.cookbook.length}/${RECIPES_CATALOG.length} resep · Masak untuk bonus kesehatan & kebahagiaan (maks 2×/th). Buka resep baru di Sentra Elektronik & Buku Resep!
          </div>
          <div class="modal-scroll">
            <div class="menu-list">
              ${RECIPES_CATALOG.map((r) => {
                const unlocked = fin.cookbook.includes(r.id);
                return `
                  <button class="menu-row assets-row ${unlocked ? '' : 'locked'}" data-cook="${r.id}" ${unlocked ? '' : 'disabled'}>
                    <div class="menu-left" style="flex:1;min-width:0;">
                      <span class="menu-ico">${pxIcon(unlocked ? 'cook' : 'lock', 16)}</span>
                      <div class="assets-row-text" style="flex:1;min-width:0;">
                        <div class="menu-label">${r.name}</div>
                        <div class="assets-row-sub">${r.origin} · ${unlocked ? r.effect : 'Terkunci (beli Paket Buku Resep di Pasar)'}</div>
                      </div>
                    </div>
                    <span class="tag-pill ${unlocked ? 'mint' : ''}">${unlocked ? 'Masak' : 'Kunci'}</span>
                  </button>`;
              }).join('')}
            </div>
            <button class="btn-sec" id="cb-buy-more" style="width:100%;margin-top:10px;" ${age < 8 ? 'disabled' : ''}>Beli Paket Buku Resep Baru →</button>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#cb-buy-more')?.addEventListener('click', () => ctx.openModal({ type: 'shop_store', storeId: 'toko_elektronik' }));
    root.querySelectorAll('[data-cook]').forEach((b) => b.addEventListener('click', () => {
      handleResult(cookRecipe(state, b.dataset.cook), ctx);
    }));
    return true;
  }

  // ===== 16. MEDIA SOSIAL (KHUSUS LEWAT MENU HP) =====
  if (modal.type === 'social_media_modal') {
    const phoneAccess = getPhoneAccessStatus(state);
    if (phoneAccess.allowed && phoneAccess.isSmartphone) {
      ctx.openModal({ type: 'phone_twt' }, { replace: true });
      return true;
    }
    const reasonText = phoneAccess.reason === 'prison'
      ? 'HP sedang disita selama menjalani masa tahanan, sehingga media sosial tidak dapat diakses.'
      : 'Semua aplikasi media sosial (Twt, Instagram, dan TikTok) hanya dapat diakses melalui Menu HP di perangkat smartphone.';
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">MEDIA SOSIAL</span>
            <button class="bl-close-x" id="am-close">×</button>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon('chat', 20)}<span>Akses Khusus Melalui HP</span></div>
            <div class="bl-prompt" style="text-align:left;margin-bottom:12px;">${reasonText}</div>
            <div class="choice-stack">
              ${phoneAccess.reason !== 'prison' ? `<button class="btn-primary" id="sm-go-shop">Beli Smartphone di Sentra Elektronik</button>` : ''}
              <button class="btn-sec" id="sm-dismiss">Tutup</button>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#am-close')?.addEventListener('click', closeTemp);
    root.querySelector('#sm-dismiss')?.addEventListener('click', closeTemp);
    root.querySelector('#sm-go-shop')?.addEventListener('click', () => {
      ctx.openModal({ type: 'shop_store', storeId: 'toko_elektronik', subCat: 'smartphone' }, { replace: true });
    });
    return true;
  }

  // ===== 17A. INSIDEN DC RESMI AFPI / BANK (PINJOL LEGAL OJK / PAYLATER) =====
  if (modal.type === 'debt_collector_incident') {
    const slik = getSlikMeta(modal.slikCol || fin.slikCol);
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon amber">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">PENAGIHAN RESMI OJK</span>
            <span style="width:26px;"></span>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon('shield', 20)}<span>Kunjungan DC Resmi (AFPI)</span></div>
            <div class="bl-prompt" style="text-align:left;color:var(--text-main);">
              Petugas penagihan bersertifikat AFPI datang sopan pada jam kerja membawa surat tugas resmi untuk tunggakan <strong>${modal.loanLabel}</strong>. Status SLIK OJK-mu kini <strong>${slik.label}</strong>.
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Tunggakan Tahun Ini</span><strong style="color:var(--danger);">${rp(modal.due || 0)}</strong></div>
              <div class="fin-row"><span>Total Sisa Pinjaman</span><strong>${rp(modal.remaining || 0)}</strong></div>
              <div class="fin-row"><span>Kas + Rekening Tersedia</span><strong>${rp(liquid)}</strong></div>
            </div>
            <div class="choice-stack">
              <button class="choice-btn" data-dc-choice="pay_partial" ${liquid <= 0 ? 'disabled' : ''}>Bayar Sebagian dengan Dana Tersedia</button>
              ${modal.canRestructure ? `<button class="choice-btn" data-dc-choice="restructure">Ajukan Restrukturisasi Resmi (Cicilan −35%)</button>` : ''}
              <button class="btn-danger" data-dc-choice="ignore">Abaikan Tagihan (SLIK Makin Turun)</button>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-dc-choice]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveCreditIncident(state, 'debt_collector_incident', modal.loanId, b.dataset.dcChoice);
      if (!res.ok) { ctx.toast(res.msg); return; }
      ctx.toast(res.msg || 'Ditangani.');
      closeQueue();
    }));
    return true;
  }

  // ===== 17B. INSIDEN MATA ELANG (TARIK KENDARAAN LEASING) =====
  if (modal.type === 'leasing_repo_incident') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon red">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">PENARIKAN LEASING</span>
            <span style="width:26px;"></span>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon('warn', 20)}<span>Kendaraan Dihadang Mata Elang!</span></div>
            <div class="bl-prompt" style="text-align:left;color:var(--text-main);">
              Karena cicilan <strong>${modal.assetName}</strong> menunggak 2 tahun berturut-turut, pihak leasing mendatangi rumahmu membawa surat fidusia untuk menarik kendaraan!
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Tunggakan Wajib Dibayar</span><strong style="color:var(--danger);">${rp(modal.due || 0)}</strong></div>
              <div class="fin-row"><span>Kas + Rekening Kamu</span><strong>${rp(liquid)}</strong></div>
            </div>
            <div class="choice-stack">
              <button class="btn-primary" data-repo="pay_arrears" ${liquid < (modal.due || 0) ? 'disabled' : ''}>Lunasi Tunggakan Sekarang (${rp(modal.due || 0)})</button>
              <button class="btn-danger" data-repo="surrender">Serahkan Kendaraan ke Leasing (Aset Hilang)</button>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-repo]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveCreditIncident(state, 'leasing_repo_incident', modal.loanId, b.dataset.repo);
      if (!res.ok) { ctx.toast(res.msg); return; }
      ctx.toast(res.msg);
      closeQueue();
    }));
    return true;
  }

  // ===== 17C. INSIDEN SITA LELANG KPR =====
  if (modal.type === 'kpr_foreclosure_incident') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon red">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">SITA LELANG KPR</span>
            <span style="width:26px;"></span>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon('rumah', 20)}<span>Peringatan Akhir Bank KPR</span></div>
            <div class="bl-prompt" style="text-align:left;color:var(--text-main);">
              Cicilan KPR untuk <strong>${modal.assetName}</strong> macet 3 tahun. Bank siap menyita & melelang properti ini bila tunggakan tidak dibayar hari ini!
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Tunggakan Minimal</span><strong style="color:var(--danger);">${rp(modal.due || 0)}</strong></div>
              <div class="fin-row"><span>Kas + Rekening Kamu</span><strong>${rp(liquid)}</strong></div>
            </div>
            <div class="choice-stack">
              <button class="btn-primary" data-kpr-inc="pay_arrears" ${liquid < (modal.due || 0) ? 'disabled' : ''}>Lunasi Tunggakan (${rp(modal.due || 0)})</button>
              <button class="btn-danger" data-kpr-inc="surrender">Relakan Properti Disita Bank (SLIK Kol 5)</button>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-kpr-inc]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveCreditIncident(state, 'kpr_foreclosure_incident', modal.loanId, b.dataset.kprInc);
      if (!res.ok) { ctx.toast(res.msg); return; }
      ctx.toast(res.msg);
      closeQueue();
    }));
    return true;
  }

  // ===== 17D. INSIDEN TEROR & SEBAR DATA PINJOL ILEGAL =====
  if (modal.type === 'pinjol_illegal_doxxing') {
    const names = modal.affectedNames || [];
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon red">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">TEROR PINJOL ILEGAL</span>
            <span style="width:26px;"></span>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">${pxIcon('warn', 20)}<span>Data Kontakmu Disebar!</span></div>
            <div class="bl-prompt" style="text-align:left;color:var(--text-main);">
              Penagih <strong>${modal.loanLabel}</strong> mengirim pesan ancaman & fotomu ke ${names.length ? `<strong>${names.join(', ')}</strong>` : 'daftar kontak ponselmu'}!${modal.bossWarn || ''}
            </div>
            <div class="bl-cost-box">
              <div class="fin-row"><span>Pokok Awal</span><strong>${rp(modal.principal || 0)}</strong></div>
              <div class="fin-row"><span>Tagihan Liar Saat Ini</span><strong style="color:var(--danger);">${rp(modal.remaining || 0)}</strong></div>
              <div class="fin-row"><span>Dampak SLIK OJK</span><strong>Tidak Masuk SLIK (Ilegal)</strong></div>
            </div>
            <div class="choice-stack">
              <button class="btn-primary" data-ill="report_ojk">Lapor Satgas Pasti OJK & Polisi (Hentikan Teror)</button>
              <button class="choice-btn" data-ill="pay_principal" ${liquid < (modal.principal || 0) ? 'disabled' : ''}>Negosiasi Bayar Pokok Saja (${rp(modal.principal || 0)})</button>
              <button class="btn-danger" data-ill="ignore">Ganti Nomor & Diamkan (Bunga Terus Membengkak)</button>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-ill]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveCreditIncident(state, 'pinjol_illegal_doxxing', modal.loanId, b.dataset.ill);
      if (!res.ok) { ctx.toast(res.msg); return; }
      ctx.toast(res.msg || res.resultCard?.title || 'Ditangani.');
      closeQueue();
    }));
    return true;
  }

  // ===== 18. EVENT BISNIS TAHUNAN (SPRINT 4) =====
  if (modal.type === 'business_event_modal') {
    const choices = Array.isArray(modal.choices) ? modal.choices : [];
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon">
            <span style="width:26px;"></span>
            <span class="bl-ribbon-title">EVENT BISNIS TAHUNAN</span>
            <span style="width:26px;"></span>
          </div>
          <div class="bl-body" style="text-align:left;">
            <div class="bl-item-head" style="justify-content:flex-start;">
              ${pxIcon('shop', 20)}<span>${esc(modal.title || 'Dinamika Bisnis')}</span>
            </div>
            <div style="font-size:11.5px;color:var(--mint);font-weight:800;margin-bottom:6px;">
              ${esc(modal.bizName || 'Usahamu')}${modal.valuation ? ` · Valuasi ${rp(modal.valuation)}` : ''}
            </div>
            <div class="bl-prompt" style="text-align:left;color:var(--text-main);margin-bottom:10px;">
              ${esc(modal.desc || '')}
            </div>
            <div class="choice-stack">
              ${choices.map((ch, idx) => `
                <button type="button" class="${idx === 0 ? 'btn-primary' : 'choice-btn'}" data-biz-ev-choice="${esc(ch.id)}">${esc(ch.label)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-biz-ev-choice]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveBusinessAnnualEvent(state, modal.bizId, modal.eventId, b.dataset.bizEvChoice);
      closeQueue();
      if (res) ctx.showActionOutcome(res);
    }));
    return true;
  }

  return false;
}

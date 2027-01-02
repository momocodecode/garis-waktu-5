import { rp } from '../../data/eras.js?v=v45';
import { getLifestyleById } from '../../data/finance-data.js?v=v45';
import { getSlikMeta, RECIPES_CATALOG } from '../../data/assets-shop-data.js?v=v45';
import { currentYear } from '../../engine/rules.js?v=v45';
import {
  ensureFinanceState, getFinanceSnapshot, getLiquidFunds, isLivingWithParents, payAutoDebt,
  getPendingBillsAndUpkeepSummary, payAllBillsAndMaintainAssets
} from '../../engine/finance-engine.js?v=v45';
import { ensureCreditState } from '../../engine/credit-pinjol-engine.js?v=v45';
import { askParentVehicle } from '../../engine/career-assets-engine.js?v=v45';
import { syncPhoneOwnership, getOwnedLaptopInfo } from '../../engine/phone-engine.js?v=v45';
import { renderFocusHintStripHtml, bindFocusHintLinks } from './plans-tab.js?v=v45';
import { pxIcon, vehicleIcon } from '../pixel-icons.js?v=v45';
import { esc } from '../ui-config.js?v=v45';

function condColor(val) {
  const n = Math.max(0, Math.min(100, Math.round(val ?? 95)));
  if (n >= 65) return 'var(--stat-green)';
  if (n >= 35) return 'var(--stat-amber)';
  return 'var(--stat-red)';
}

function renderConditionBar(val) {
  const n = Math.max(0, Math.min(100, Math.round(val ?? 95)));
  return `
    <div class="cond-row">
      <span class="cond-lbl">Kondisi</span>
      <div class="cond-bar"><div class="cond-fill" style="width:${n}%;background:${condColor(n)};"></div></div>
      <span class="cond-num">${n}%</span>
    </div>`;
}

function chevRight() {
  return `<span class="chev">${pxIcon('chev', 12)}</span>`;
}

function menuRowHtml({ icon, label, sub = '', attrs = '', extraClass = '', disabled = false }) {
  return `
    <button class="menu-row assets-row ${extraClass}" ${attrs} ${disabled ? 'disabled' : ''}>
      <div class="menu-left">
        <span class="menu-ico">${icon}</span>
        <div class="assets-row-text">
          <div class="menu-label">${label}</div>
          ${sub ? `<div class="assets-row-sub">${sub}</div>` : ''}
        </div>
      </div>
      ${chevRight()}
    </button>`;
}

export function renderAssetsTabScreen(el, state, ctx) {
  ensureFinanceState(state);
  ensureCreditState(state);
  const age = state.char.age;
  const year = currentYear(state);
  const fin = state.finance;
  const snap = getFinanceSnapshot(state);
  const slik = getSlikMeta(fin.slikCol);
  const withParents = isLivingWithParents(state);
  const curLife = getLifestyleById(fin.lifestyle);
  const hasMotor = fin.vehicles.some((v) => v.type === 'motor');
  const totalLoanCount = fin.loans.length;
  const overdueCount = fin.loans.filter((l) => (l.missedCount || 0) > 0).length;
  const totalItemsCount = fin.vehicles.length + fin.properties.length + fin.possessions.length;
  const ownedPremiumCount = ['resort', 'museum', 'garage', 'zoo'].filter((k) => Boolean(fin.premiumAssets?.[k])).length;
  syncPhoneOwnership(state);
  const laptopInfo = getOwnedLaptopInfo(state);

  const investTotal = (snap.investmentsTotal || 0) + (snap.goldValue || 0);
  const showInvest = age >= 18 || investTotal > 0;
  const showLoans = age >= 18 || totalLoanCount > 0 || fin.slikCol > 1;
  const showProperty = age >= 18 || fin.properties.length > 0;
  const showPremiumGroup = age >= 18 || ownedPremiumCount > 0;

  const bankSub = fin.bankAccount?.opened
    ? fin.bankAccount.type === 'reguler'
      ? `${fin.bankAccount.bankName || 'Bank'} · ${rp(snap.bankBalance)}`
      : `${fin.bankAccount.bankName || 'Bank'} SimPel · ${rp(snap.bankBalance)}`
    : age >= 6
      ? 'Belum dibuka'
      : 'Usia 6+';

  const lifeSub = withParents
    ? 'Ikut orang tua'
    : `${curLife.name}${fin.vipPerks.length ? ` · ${fin.vipPerks.length} VIP` : ''}`;

  const billsSummary = getPendingBillsAndUpkeepSummary(state);
  const showBillsQol = billsSummary.count > 0 || age >= 17 || fin.properties.length > 0 || fin.vehicles.length > 0;

  const allocLiquid = Math.max(0, (snap.cash || 0) + (snap.bankBalance || 0) + (snap.eWalletBalance || 0));
  const allocInvest = Math.max(0, (snap.investmentsTotal || 0) + (snap.goldValue || 0));
  const allocPropBig = Math.max(0, (snap.propertiesTotal || 0) + (snap.vehiclesTotal || 0) + (snap.possessionsTotal || 0) + (snap.premiumAssetsTotal || 0));
  const allocBiz = Math.max(0, (snap.businessCashTotal || 0) + (snap.businessEquityTotal || 0));
  const allocTotal = allocLiquid + allocInvest + allocPropBig + allocBiz;
  const allocItems = [
    { key: 'liquid', label: 'Likuid', value: allocLiquid, color: '#10B981' },
    { key: 'invest', label: 'Investasi', value: allocInvest, color: '#3B82F6' },
    { key: 'prop', label: 'Properti & Aset Besar', value: allocPropBig, color: '#F59E0B' },
    { key: 'biz', label: 'Bisnis', value: allocBiz, color: '#8B5CF6' }
  ].map((b) => ({
    ...b,
    pct: allocTotal > 0 ? Math.round((b.value / allocTotal) * 100) : 0,
    rawPct: allocTotal > 0 ? (b.value / allocTotal) * 100 : 0
  }));

  const nonLiquidAssets = allocInvest + allocPropBig + allocBiz;

  el.innerHTML = `
    <div class="panel-card assets-hero-card">
      <div class="kv-grid assets-kv-grid">
        <div class="kv-box clickable" data-open-modal="finance_detail">
          <div class="kv-k">Kas Tunai</div>
          <div class="kv-v" style="color:var(--mint);">${rp(snap.cash)}</div>
          <div class="kv-sub">Uang di dompet</div>
        </div>
        <div class="kv-box clickable" data-open-modal="bank_account_modal">
          <div class="kv-k">Rekening Bank</div>
          <div class="kv-v" style="color:${fin.bankAccount?.opened ? 'var(--mint)' : 'var(--text-muted)'};">${fin.bankAccount?.opened ? rp(snap.bankBalance) : 'Belum Ada'}</div>
          <div class="kv-sub">${fin.bankAccount?.opened ? (fin.bankAccount.type === 'reguler' ? 'Saldo tabungan aktif' : 'Tabungan SimPel') : 'Klik untuk buka rekening'}</div>
        </div>
        <div class="kv-box clickable" data-open-modal="finance_detail">
          <div class="kv-k">Nilai Aset</div>
          <div class="kv-v" style="color:var(--text-main);">${rp(nonLiquidAssets)}</div>
          <div class="kv-sub">Rumah, emas, investasi &amp; bisnis</div>
        </div>
        <div class="kv-box clickable" data-open-modal="finance_detail">
          <div class="kv-k">Kekayaan Bersih</div>
          <div class="kv-v" style="color:${snap.netWorth < 0 ? 'var(--danger)' : 'var(--text-main)'};">${rp(snap.netWorth)}</div>
          <div class="kv-sub">Kas + bank + aset − utang</div>
        </div>
      </div>

      ${allocTotal > 0 ? `
        <div class="wealth-alloc-wrap" aria-label="Alokasi Kekayaan">
          <div class="wealth-alloc-head">
            <span class="wealth-alloc-title">Alokasi Kekayaan</span>
            <span class="wealth-alloc-total">${rp(allocTotal)}</span>
          </div>
          <div class="wealth-alloc-bar">
            ${allocItems.filter((b) => b.value > 0).map((b) => `
              <span class="wealth-alloc-seg" style="width:${b.rawPct.toFixed(2)}%;background:${b.color};" title="${b.label}: ${rp(b.value)} (${b.pct}%)"></span>
            `).join('')}
          </div>
          <div class="wealth-alloc-legend">
            ${allocItems.map((b) => `
              <div class="wealth-alloc-item ${b.value <= 0 ? 'is-zero' : ''}" title="${b.label}: ${rp(b.value)}">
                <span class="wealth-alloc-dot" style="background:${b.color};"></span>
                <span class="wealth-alloc-name">${b.label}</span>
                <strong class="wealth-alloc-pct">${b.value > 0 && b.pct === 0 ? '<1%' : `${b.pct}%`}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${showBillsQol ? `
        <button class="assets-qol-btn ${billsSummary.count === 0 ? 'is-clean' : ''}" id="btn-pay-all-bills" ${billsSummary.count === 0 ? 'disabled' : ''}>
          <span class="assets-qol-left">
            ${pxIcon(billsSummary.count > 0 ? 'spark' : 'shield', 14)}
            <span>${billsSummary.count > 0 ? `Bayar Semua Tagihan & Rawat Aset (${billsSummary.count})` : 'Semua Tagihan & Aset Terawat'}</span>
          </span>
          <span class="assets-qol-cost">${billsSummary.count > 0 ? rp(billsSummary.totalCost) : 'Beres'}</span>
        </button>
      ` : ''}

      ${showLoans ? `
        <button class="slik-strip ${fin.slikCol >= 4 ? 'danger' : fin.slikCol >= 2 ? 'warn' : 'ok'}" data-open-modal="loans_slik_modal">
          <div class="slik-strip-left">
            ${pxIcon(fin.slikCol >= 4 ? 'warn' : 'shield', 14)}
            <span>SLIK OJK: <strong>${slik.label}</strong></span>
          </div>
          <span class="slik-strip-right">${totalLoanCount ? `${totalLoanCount} cicilan${overdueCount ? ` · ${overdueCount} telat` : ''}` : 'Bersih'}</span>
        </button>
      ` : ''}

      ${fin.debt > 0 ? `
        <div class="assets-debt-alert">
          <div>
            <div style="font-size:10.5px;font-weight:800;color:var(--danger);letter-spacing:0.4px;">UTANG OTOMATIS AKTIF</div>
            <div style="font-size:13.5px;font-weight:800;color:var(--text-main);font-variant-numeric:tabular-nums;">${rp(fin.debt)}</div>
          </div>
          <button class="btn-sec" id="btn-pay-debt" ${getLiquidFunds(state).total <= 0 ? 'disabled' : ''}>Bayar</button>
        </div>
      ` : ''}
    </div>

    ${renderFocusHintStripHtml(state, 'aset')}

    <div class="section-bar"><span class="section-title">Keuangan</span></div>
    <div class="menu-list">
      ${menuRowHtml({
        icon: pxIcon('bank', 18),
        label: 'Rekening Bank',
        sub: bankSub,
        attrs: 'data-open-modal="bank_account_modal"'
      })}
      ${menuRowHtml({
        icon: pxIcon('assets', 18),
        label: 'Arus Kas',
        sub: fin.debt > 0 ? `Utang ${rp(fin.debt)}` : '',
        attrs: 'data-open-modal="finance_detail"'
      })}
      ${showInvest ? menuRowHtml({
        icon: pxIcon('chart', 18),
        label: 'Investasi',
        sub: investTotal > 0 ? rp(investTotal) : '',
        attrs: 'data-open-modal="investments_modal"'
      }) : ''}
      ${showLoans ? menuRowHtml({
        icon: pxIcon('card', 18),
        label: 'Pinjaman',
        sub: `${slik.label} · ${totalLoanCount} cicilan`,
        attrs: 'data-open-modal="loans_slik_modal"'
      }) : ''}
      ${menuRowHtml({
        icon: pxIcon('diamond', 18),
        label: 'Gaya Hidup',
        sub: lifeSub,
        attrs: 'data-open-modal="luxury_vip_modal"'
      })}
    </div>

    <div class="section-bar"><span class="section-title">Kepemilikan</span></div>
    <div class="menu-list">
      ${laptopInfo.owned ? menuRowHtml({
        icon: '<span style="font-size:17px;line-height:1;">💻</span>',
        label: 'Buka Laptop',
        sub: `${laptopInfo.deviceName} · Desktop OS Mini (Performa ${laptopInfo.perfScore})`,
        attrs: 'data-open-modal="laptop_desktop"'
      }) : ''}
      ${menuRowHtml({
        icon: pxIcon('shop', 18),
        label: 'Belanja',
        sub: age < 6 ? 'Usia 6+' : '',
        attrs: 'id="btn-go-shopping"',
        disabled: age < 6
      })}
      ${showProperty ? menuRowHtml({
        icon: pxIcon('rumah', 18),
        label: 'Properti',
        sub: fin.properties.length ? `${fin.properties.length} unit · ${rp(snap.propertiesTotal)}` : '',
        attrs: 'data-open-modal="properties_modal"'
      }) : ''}
      ${menuRowHtml({
        icon: pxIcon('bag', 18),
        label: 'Tas Barang',
        sub: totalItemsCount ? `${totalItemsCount} barang` : '',
        attrs: 'data-open-modal="belongings_modal"'
      })}
      ${fin.cookbook.length > 0 ? menuRowHtml({
        icon: pxIcon('cook', 18),
        label: 'Buku Resep',
        sub: `${fin.cookbook.length}/${RECIPES_CATALOG.length} resep`,
        attrs: 'data-open-modal="cookbook_modal"'
      }) : ''}
      ${age >= 6 && age <= 14 ? menuRowHtml({
        icon: pxIcon('sepeda', 18),
        label: 'Minta Sepeda',
        attrs: 'data-askv="sepeda"'
      }) : ''}
      ${age >= 15 && age <= 16 ? menuRowHtml({
        icon: pxIcon('motor', 18),
        label: 'Minta Motor',
        sub: hasMotor ? 'Sudah punya' : '',
        attrs: 'data-askv="motor_15"'
      }) : ''}
      ${age >= 15 && age <= 16 && hasMotor && !state.char.licenses?.simC ? menuRowHtml({
        icon: pxIcon('idcard', 18),
        label: 'Izin Nembak SIM C',
        attrs: 'data-askv="nembak_sim"'
      }) : ''}
      ${fin.vehicles.map((v) => {
        const linkedLoan = fin.loans.find((l) => l.linkedAssetId === v.id);
        return `
          <button class="menu-row assets-row" data-open-vehicle="${v.id}">
            <div class="menu-left" style="flex:1;min-width:0;">
              <span class="menu-ico">${vehicleIcon(v.vehicleClass || v.type, 18)}</span>
              <div class="assets-row-text" style="flex:1;min-width:0;">
                <div class="menu-label">${esc(v.name)}${linkedLoan ? ' <span class="assets-loan-flag">Cicil</span>' : ''}</div>
                ${renderConditionBar(v.condition)}
              </div>
            </div>
            ${chevRight()}
          </button>`;
      }).join('')}
      ${fin.possessions.map((item) => `
        <button class="menu-row assets-row" data-open-pos="${esc(item.id)}">
          <div class="menu-left" style="flex:1;min-width:0;">
            <span class="menu-ico">${pxIcon(item.ico || 'diamond', 18)}</span>
            <div class="assets-row-text" style="flex:1;min-width:0;">
              <div class="menu-label">${esc(item.name)}${item.inMuseum ? ' <span class="assets-loan-flag ok">Galeri</span>' : ''}</div>
              ${renderConditionBar(item.condition)}
            </div>
          </div>
          ${chevRight()}
        </button>
      `).join('')}
    </div>

    ${showPremiumGroup ? `
      <div class="section-bar"><span class="section-title">Aset Besar</span></div>
      <div class="menu-list">
        ${menuRowHtml({
          icon: pxIcon('scale', 18),
          label: 'Balai Lelang',
          attrs: 'data-open-modal="auction_modal"'
        })}
        ${menuRowHtml({
          icon: pxIcon('crown', 18),
          label: 'Aset Premium',
          sub: `${ownedPremiumCount}/4 dimiliki`,
          attrs: 'data-open-modal="premium_hub_modal"'
        })}
      </div>
    ` : ''}
  `;

  bindFocusHintLinks(el, ctx);
  el.querySelectorAll('[data-open-modal]').forEach((btn) => btn.addEventListener('click', () => {
    ctx.openModal({ type: btn.dataset.openModal });
  }));
  el.querySelectorAll('[data-open-vehicle]').forEach((btn) => btn.addEventListener('click', () => {
    ctx.openModal({ type: 'vehicle_detail_modal', vehicleId: btn.dataset.openVehicle });
  }));
  el.querySelectorAll('[data-open-pos]').forEach((btn) => btn.addEventListener('click', () => {
    ctx.openModal({ type: 'possession_detail_modal', itemId: btn.dataset.openPos });
  }));
  el.querySelector('#btn-go-shopping')?.addEventListener('click', () => {
    ctx.openModal({ type: 'shopping_hub' });
  });
  el.querySelector('#btn-pay-debt')?.addEventListener('click', () => {
    ctx.showActionOutcome(payAutoDebt(state));
  });
  el.querySelector('#btn-pay-all-bills')?.addEventListener('click', () => {
    const summary = getPendingBillsAndUpkeepSummary(state);
    if (!summary.count) {
      ctx.toast('Semua tagihan & perawatan aset sudah beres.', { inline: true });
      return;
    }
    const detailLines = summary.items.map((it) => `• ${it.label}: ${rp(it.cost)}`).join('<br/>');
    ctx.confirmAction({
      category: 'TAGIHAN & RAWAT ASET',
      ribbonTone: 'mint',
      ico: 'spark',
      title: 'Bayar Semua Tagihan & Rawat Aset',
      prompt: `Selesaikan ${summary.count} pos sekaligus:<br/><br/>${detailLines}<br/><br/><strong>Total Biaya: ${rp(summary.totalCost)}</strong>`,
      cost: summary.totalCost,
      cta: `Bayar Semua (${rp(summary.totalCost)})`,
      onConfirm: () => payAllBillsAndMaintainAssets(state)
    });
  });
  el.querySelectorAll('[data-askv]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.askv;
    const lbl = k === 'sepeda' ? 'Minta Sepeda' : k === 'motor_15' ? 'Minta Motor' : 'Minta Izin Nembak SIM C';
    ctx.confirmAction({
      category: 'ORANG TUA',
      ico: k === 'sepeda' ? 'sepeda' : k === 'motor_15' ? 'motor' : 'idcard',
      title: lbl,
      prompt: `Ajukan permintaan "${lbl}" ke orang tua?`,
      cost: 0,
      cta: 'Minta ke Orang Tua',
      onConfirm: () => askParentVehicle(state, k)
    });
  }));
}

// UI Menu HP Realistis Modular (Smartphone Modern)
import { eraCost, rp, getSeason } from '../data/eras.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { doodleIcon } from './doodle-icons.js?v=v45';
import {
  FOOD_DELIVERY_MENU, RIDE_OPTIONS, PHONE_WALLPAPERS, getOnlineShopCatalogForYear,
  LOCAL_PARODY_TRACKS, getWeatherWidgetForLocation
} from '../data/phone-apps-data.js?v=v45';
import { isMusicPlaying, toggleMusicPlayback } from './sound-engine.js?v=v45';
import {
  ensurePhoneState,
  getPhoneAccessStatus,
  getAvailablePhoneApps,
  getPhonePendingBills,
  getPhoneBadgeCount,
  getPhoneLockscreenNotifications,
  isBigSaleActive,
  buyInternetQuota,
  orderFoodDelivery,
  orderRide,
  checkOjolDriverEligibility,
  runOjolDriverShift,
  buyOnlineShopItem,
  topUpEwallet,
  transferViaMbanking,
  payBillViaPhone,
  replyChatMessage,
  handleApkScam,
  getLokerListings,
  getFoodDeliveryBrand,
  pickAffordablePhonePayMethod,
  getMarketNewsForPhone,
  getOwnedLaptopInfo
} from '../engine/phone-engine.js?v=v45';
import { getBankTxLog } from '../engine/finance-engine.js?v=v45';
import { ensureCreditState, takeLoanProduct, payLoanInstallment } from '../engine/credit-pinjol-engine.js?v=v45';
import { getSlikMeta, isModernSmartphoneMeta } from '../data/assets-shop-data.js?v=v45';
import { getAbroadVisaLabel } from '../data/abroad-jobs-data.js?v=v45';
import { initiateJobApplication } from '../engine/career-assets-engine.js?v=v45';
import { renderPhoneSocialOrUtilityView } from './phone-social-views.js?v=v45';

function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function appGradient(appId, baseColor) {
  const map = {
    chataja: 'linear-gradient(145deg, #25D366 0%, #075E54 100%)',
    twt: 'linear-gradient(145deg, #1E293B 0%, #020617 100%)',
    ig: 'linear-gradient(145deg, #F58529 0%, #DD2A7B 52%, #8134AF 100%)',
    tiktok: 'linear-gradient(145deg, #09090B 0%, #1F2937 65%, #111827 100%)',
    ngojek: 'linear-gradient(145deg, #00D118 0%, #00850E 100%)',
    belanjaaja: 'linear-gradient(145deg, #FF7043 0%, #EE4D2D 100%)',
    mbanking: 'linear-gradient(145deg, #2563EB 0%, #0B1F4D 100%)',
    lokerku: 'linear-gradient(145deg, #38BDF8 0%, #0A66C2 100%)',
    pinjol: 'linear-gradient(145deg, #F87171 0%, #991B1B 100%)',
    jodohin: 'linear-gradient(145deg, #F472B6 0%, #DB2777 100%)',
    pasar_modal: 'linear-gradient(145deg, #10B981 0%, #047857 100%)',
    usaha: 'linear-gradient(145deg, #F59E0B 0%, #B45309 100%)',
    notes: 'linear-gradient(145deg, #FBBF24 0%, #D97706 100%)',
    settings: 'linear-gradient(145deg, #64748B 0%, #334155 100%)'
  };
  return map[appId] || baseColor || 'linear-gradient(145deg, #64748B 0%, #334155 100%)';
}

function appGlyph(ico, size = 22) {
  if (ico === 'twt') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
  }
  if (ico === 'ig') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
  }
  if (ico === 'tiktok') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`;
  }
  if (ico === 'chart') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-6"/><path d="M16 7h4v4"/></svg>`;
  }
  if (ico === 'store') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M9 20v-5h6v5"/></svg>`;
  }
  return doodleIcon(ico, size);
}

function signalSvg() {
  return `<svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor" aria-hidden="true"><rect x="0" y="7" width="2.5" height="3" rx="0.6"/><rect x="3.8" y="5" width="2.5" height="5" rx="0.6"/><rect x="7.6" y="2.5" width="2.5" height="7.5" rx="0.6"/><rect x="11.4" y="0" width="2.5" height="10" rx="0.6"/></svg>`;
}

function batterySvg() {
  return `<svg width="20" height="10" viewBox="0 0 20 10" fill="none" aria-hidden="true"><rect x="0.8" y="1" width="16" height="8" rx="2" stroke="currentColor" stroke-width="1.2"/><rect x="2.5" y="2.6" width="11.5" height="4.8" rx="1" fill="currentColor"/><rect x="17.8" y="3.2" width="1.6" height="3.6" rx="0.6" fill="currentColor"/></svg>`;
}

function feedbackHtml(ctx) {
  const fb = ctx._phoneFeedback;
  if (!fb || !fb.msg) return '';
  return `
    <div class="phone-feedback ${fb.ok ? 'is-ok' : 'is-err'}" role="status">
      <span>${esc(fb.msg)}</span>
      <button type="button" class="phone-feedback-close" id="phone-fb-close" aria-label="Tutup pesan">×</button>
    </div>
  `;
}

function paymentSelectHtml(state, ctx, { targetAmount = 0, includePaylater = false } = {}) {
  const year = currentYear(state);
  const p = ensurePhoneState(state);
  const hasBank = Boolean(state.finance?.bankAccount?.opened && state.finance?.bankAccount?.type === 'reguler' && !state.finance?.bankAccount?.dormant);
  const bankBal = Math.max(0, Math.round(state.finance?.bankAccount?.balance || 0));
  const selected = pickAffordablePhonePayMethod(state, targetAmount, {
    preferred: ctx.phonePayMethod || null,
    includePaylater
  });
  ctx.phonePayMethod = selected;

  const opts = [];
  if (isModernSmartphoneMeta(p)) {
    opts.push(`<option value="ewallet"${selected === 'ewallet' ? ' selected' : ''}>E-Wallet (${esc(rp(p.eWalletBalance))})</option>`);
  }
  if (hasBank) {
    opts.push(`<option value="mbanking"${selected === 'mbanking' ? ' selected' : ''}>M-Banking (${esc(rp(bankBal))})</option>`);
  }
  opts.push(`<option value="cod"${selected === 'cod' ? ' selected' : ''}>Tunai / COD (${esc(rp(state.finance?.cash || 0))})</option>`);
  if (includePaylater) {
    opts.push(`<option value="paylater"${selected === 'paylater' ? ' selected' : ''}>PayLater (1 th)</option>`);
  }
  return `<select class="phone-select" id="phone-pay-method" aria-label="Metode pembayaran">${opts.join('')}</select>`;
}

function quotaBannerHtml(state, access, year) {
  const p = ensurePhoneState(state);
  if (p.internetActive) return '';
  const quotaCost = eraCost(access.isSmartphone ? 360000 : 120000, year);
  return `
    <div class="phone-inline-banner">
      <span>${access.isSmartphone ? 'Kuota internet belum aktif tahun ini.' : 'Pulsa SMS/telepon belum aktif.'}</span>
      <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" id="phone-buy-quota">Isi ${esc(rp(quotaCost))}</button>
    </div>
  `;
}

function resolveWallpaper(wallpaperId, isNight) {
  const wp = PHONE_WALLPAPERS.find((w) => w.id === wallpaperId) || PHONE_WALLPAPERS[0];
  return {
    homeBg: isNight ? wp.dark : wp.light,
    lockBg: wp.lockBg
  };
}

function shellHtml({
  title,
  subtitle = '',
  body,
  footer = '',
  dock = '',
  backToHome = false,
  badge = 0,
  isJadul = false,
  isHome = false,
  isLockscreen = false,
  hdrClass = '',
  deviceLabel = 'Smartphone',
  os = 'android',
  carrier = 'TelkomSel',
  wallpaperId = 'sky'
}) {
  const isNight = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'album-night';
  const clock = isNight ? '20:42' : '09:41';
  const netLabel = isJadul ? '4G' : '5G';
  const isIos = !isJadul && os === 'ios';
  const osClass = isJadul ? 'is-jadul' : (isIos ? 'is-ios is-smartphone' : 'is-android is-smartphone');
  const hasDarkHdr = Boolean(hdrClass) || isLockscreen;
  const wp = resolveWallpaper(wallpaperId, isNight);
  const frameStyle = isLockscreen
    ? `background:${wp.lockBg};`
    : (isHome && !isJadul ? `background:${wp.homeBg};` : '');

  const cutoutHtml = isIos
    ? `<span class="phone-island" aria-hidden="true"><span class="phone-island-cam"></span></span>`
    : `<span class="phone-punchhole" aria-hidden="true"></span>`;

  const statusBar = isJadul
    ? `<div class="phone-status-bar"><span>${esc(carrier)} ${esc(netLabel)}</span><span>${clock}</span><span>${badge > 0 ? `${badge}*` : 'BAT OK'}</span></div>`
    : `
      <div class="phone-status-bar ${hasDarkHdr ? 'is-dark-header' : ''}">
        <span class="phone-status-left">${isHome || isLockscreen ? esc(carrier) : clock}</span>
        ${cutoutHtml}
        <span class="phone-status-right">${esc(netLabel)}<span class="phone-sig-icon">${signalSvg()}</span><span class="phone-bat-icon">${batterySvg()}</span></span>
      </div>
    `;

  const topHeader = (isHome || isLockscreen) && !isJadul ? '' : `
    <div class="phone-app-header ${esc(hdrClass)}">
      ${backToHome
        ? `<button type="button" class="phone-hdr-round-btn" id="phone-back-home" aria-label="Kembali">←</button>`
        : `<span style="width:32px;display:inline-block;"></span>`}
      <div class="phone-head-title-wrap">
        <h3 class="phone-head-title">${esc(title)}</h3>
        ${subtitle ? `<p class="phone-head-sub">${esc(subtitle)}</p>` : ''}
      </div>
      <button type="button" class="phone-hdr-round-btn" id="phone-close" aria-label="Tutup Menu HP">×</button>
    </div>
  `;

  const homeNav = isJadul
    ? `
      <div class="phone-jadul-keypad" aria-label="Tombol Ponsel Jadul">
        <button type="button" class="jadul-key is-fn" id="phone-key-ok">${backToHome ? 'MENU' : 'PILIH'}</button>
        <button type="button" class="jadul-key" id="phone-key-home">HOME</button>
        <button type="button" class="jadul-key is-end" id="phone-key-close">TUTUP</button>
        <button type="button" class="jadul-key" disabled>1</button>
        <button type="button" class="jadul-key" disabled>2</button>
        <button type="button" class="jadul-key" disabled>3</button>
        <button type="button" class="jadul-key" disabled>4</button>
        <button type="button" class="jadul-key" disabled>5</button>
        <button type="button" class="jadul-key" disabled>6</button>
        <button type="button" class="jadul-key" disabled>7</button>
        <button type="button" class="jadul-key" disabled>8</button>
        <button type="button" class="jadul-key" disabled>9</button>
        <button type="button" class="jadul-key" disabled>*</button>
        <button type="button" class="jadul-key" disabled>0</button>
        <button type="button" class="jadul-key" disabled>#</button>
      </div>
    `
    : isIos
      ? `
        <div class="phone-home-nav is-ios ${isLockscreen ? 'is-on-lock' : ''}">
          <button type="button" class="phone-nav-ghost" id="phone-nav-back" aria-label="Kembali">${backToHome ? '← Kembali' : ''}</button>
          <button type="button" class="phone-gesture-bar" id="phone-gesture-home" aria-label="Ke Beranda HP" title="Beranda HP"></button>
          <button type="button" class="phone-nav-ghost is-right" id="phone-nav-close" aria-label="Tutup HP">Tutup</button>
        </div>
      `
      : `
        <div class="phone-home-nav is-android ${isLockscreen ? 'is-on-lock' : ''}">
          <button type="button" class="phone-android-btn" id="phone-nav-back" aria-label="Kembali">◁</button>
          <button type="button" class="phone-android-btn" id="phone-gesture-home" aria-label="Ke Beranda HP">○</button>
          <button type="button" class="phone-android-btn" id="phone-nav-close" aria-label="Tutup HP">□</button>
        </div>
      `;

  return `
    <div class="modal-backdrop phone-backdrop" id="phone-backdrop">
      <div class="phone-shell ${osClass}" role="dialog" aria-modal="true" aria-label="${esc(title)} · ${esc(deviceLabel)}">
        <div class="phone-screen-frame ${isHome ? 'is-home' : ''} ${isLockscreen ? 'is-lockscreen' : ''}" style="${frameStyle}">
          <div class="${hasDarkHdr && !isJadul && !isLockscreen ? `phone-app-header-bg ${esc(hdrClass)}` : ''}" style="flex-shrink:0;">
            ${statusBar}
            ${topHeader}
          </div>
          <div class="phone-screen-body ${isLockscreen ? 'is-lock-body' : ''}">${body}</div>
          ${footer}
          ${dock}
          ${isJadul ? '' : homeNav}
        </div>
        ${isJadul ? homeNav : ''}
      </div>
    </div>
  `;
}

export function renderPhoneModal(modalRoot, state, ctx) {
  const modal = ctx.tempModal;
  if (!modal || !String(modal.type || '').startsWith('phone_')) return false;

  const year = currentYear(state);
  const p = ensurePhoneState(state);
  const access = getPhoneAccessStatus(state);
  const badge = getPhoneBadgeCount(state);
  const isJadul = !access.isSmartphone;
  const deviceLabel = p.deviceName || (isJadul ? 'HP Jadul' : 'Smartphone');
  const phoneOs = p.os === 'ios' ? 'ios' : 'android';
  const carrier = p.carrier || 'TelkomSel';
  const wallpaperId = p.wallpaper || 'sky';
  const baseShell = (opts) => shellHtml({
    ...opts,
    year,
    badge,
    isJadul,
    deviceLabel,
    os: phoneOs,
    carrier,
    wallpaperId
  });

  const closePhone = () => {
    ctx._phoneFeedback = null;
    if (ctx.closeAllModals) ctx.closeAllModals();
    else { ctx.tempModal = null; ctx.renderModalOnly(); }
  };

  const goHome = () => {
    ctx._phoneFeedback = null;
    if (ctx.modalStack?.length && ctx.modalStack[ctx.modalStack.length - 1]?.type === 'phone_home') {
      ctx.goBack();
    } else {
      ctx.openModal({ type: 'phone_home' }, { replace: true });
    }
  };

  const finishAction = (res, stayType = modal.type) => {
    ctx.save();
    const feedback = res?.resultCard?.body || res?.resultCard?.title || res?.msg;
    if (feedback) {
      ctx._phoneFeedback = { ok: res?.ok !== false, msg: feedback };
      ctx.toast(feedback);
    }
    if (res?.openModal) {
      if (typeof res.openModal === 'object' && res.openModal.type) {
        ctx.openModal(res.openModal, { replace: true });
      } else {
        ctx.showActionOutcome(res);
      }
      return;
    }
    ctx.tempModal = { type: stayType };
    ctx.refresh();
  };

  const bindCommon = () => {
    modalRoot.querySelector('#phone-close')?.addEventListener('click', closePhone);
    modalRoot.querySelector('#phone-nav-close')?.addEventListener('click', closePhone);
    modalRoot.querySelector('#phone-key-close')?.addEventListener('click', closePhone);
    modalRoot.querySelector('#phone-back-home')?.addEventListener('click', goHome);
    modalRoot.querySelector('#phone-nav-back')?.addEventListener('click', () => {
      if (modal.type === 'phone_home' || modal.type === 'phone_lockscreen') closePhone();
      else goHome();
    });
    modalRoot.querySelector('#phone-gesture-home')?.addEventListener('click', () => {
      if (modal.type === 'phone_lockscreen') goHome();
      else if (modal.type !== 'phone_home') goHome();
      else closePhone();
    });
    modalRoot.querySelector('#phone-key-ok')?.addEventListener('click', goHome);
    modalRoot.querySelector('#phone-key-home')?.addEventListener('click', goHome);
    modalRoot.querySelector('#phone-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'phone-backdrop') closePhone();
    });
    modalRoot.querySelector('#phone-fb-close')?.addEventListener('click', () => {
      ctx._phoneFeedback = null;
      modalRoot.querySelector('.phone-feedback')?.remove();
    });
    modalRoot.querySelector('#phone-buy-quota')?.addEventListener('click', () => {
      finishAction(buyInternetQuota(state), modal.type);
    });
    modalRoot.querySelector('#phone-pay-method')?.addEventListener('change', (e) => {
      ctx.phonePayMethod = e.target.value;
    });
  };

  if (!access.allowed || modal.type === 'phone_locked') {
    const body = `
      <div class="phone-lock-card">
        <div>${doodleIcon(access.reason === 'prison' ? 'lock' : 'chat', 34)}</div>
        <h4 style="margin:4px 0;">${access.reason === 'prison' ? 'Akses HP Disita' : 'Belum Memiliki HP'}</h4>
        <p class="phone-card-sub">${esc(access.msg || 'Menu HP tidak tersedia saat ini.')}</p>
        ${access.reason === 'no_phone'
          ? `<button type="button" class="phone-btn phone-btn-primary" id="phone-go-shop">Buka Sentra Elektronik</button>`
          : ''}
      </div>
    `;
    modalRoot.innerHTML = shellHtml({
      title: 'Ponsel Tidak Tersedia',
      body,
      year,
      badge: 0,
      isJadul: false,
      deviceLabel: 'Offline'
    });
    bindCommon();
    modalRoot.querySelector('#phone-go-shop')?.addEventListener('click', () => ctx.navigateTo({
      tab: 'assets',
      openModal: { type: 'shop_store', storeId: 'toko_elektronik', subCat: 'smartphone' }
    }));
    return true;
  }

  // === LOCKSCREEN ===
  if (modal.type === 'phone_lockscreen') {
    const isNight = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'album-night';
    const clock = isNight ? '20:42' : '09:41';
    const season = getSeason(year, state.char?.ageMonths || 0, state.char?.religion || 'Islam');
    const locTxt = state.char?.country && state.char.country !== 'Indonesia'
      ? `${state.char.abroadCity || state.char.country}`
      : 'Indonesia';
    const notifs = getPhoneLockscreenNotifications(state);

    const body = `
      <div class="lockscreen-wrap">
        <div class="lockscreen-hero">
          <div class="lockscreen-date">Umur ${state.char?.age || 0} th · ${esc(season)}</div>
          <div class="lockscreen-clock">${clock}</div>
          <div class="lockscreen-loc">${esc(locTxt)} · ${esc(deviceLabel)}</div>
        </div>

        <div class="lockscreen-notifs">
          ${notifs.length === 0 ? `
            <div class="lockscreen-empty">Tidak ada notifikasi baru</div>
          ` : notifs.map((n) => `
            <button type="button" class="lockscreen-notif-card is-${esc(n.tone || 'info')}" data-lock-open="${esc(n.modalType)}">
              <div class="lockscreen-notif-top">
                <span>${esc(n.appLabel)}</span>
                <span>Baru</span>
              </div>
              <strong>${esc(n.title)}</strong>
              <p>${esc(n.text)}</p>
            </button>
          `).join('')}
        </div>

        <button type="button" class="lockscreen-unlock-btn" id="phone-unlock-btn">
          <span>Ketuk untuk Buka Kunci</span>
        </button>
      </div>
    `;

    modalRoot.innerHTML = baseShell({
      title: 'Layar Kunci',
      body,
      isLockscreen: true
    });
    bindCommon();
    modalRoot.querySelector('#phone-unlock-btn')?.addEventListener('click', () => {
      ctx._phoneFeedback = null;
      ctx.openModal({ type: 'phone_home' }, { replace: true });
    });
    modalRoot.querySelectorAll('[data-lock-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx._phoneFeedback = null;
        ctx.openModal({ type: btn.dataset.lockOpen }, { replace: true });
      });
    });
    return true;
  }

  // === BERANDA HP ===
  if (modal.type === 'phone_home') {
    const apps = getAvailablePhoneApps(state);
    const bills = getPhonePendingBills(state);
    const unread = p.messages.filter((m) => !m.read && !m.resolved).length;
    const socialUnread = {
      twt: p.notifications.filter((n) => !n.read && n.appId === 'twt').length,
      ig: p.notifications.filter((n) => !n.read && n.appId === 'ig').length,
      tiktok: p.notifications.filter((n) => !n.read && n.appId === 'tiktok').length
    };
    const isNight = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'album-night';
    const clock = isNight ? '20:42' : '09:41';
    const inIndonesia = !state.char?.country || state.char.country === 'Indonesia';
    const locTxt = !inIndonesia
      ? `${state.char.abroadCity || state.char.country} · ${state.char.country}`
      : 'Indonesia';
    const season = getSeason(year, state.char?.ageMonths || 0, state.char?.religion || 'Islam');

    const getAppBadge = (app) => {
      if (app.id === 'chataja') return unread;
      if (app.id === 'mbanking') return bills.filter((b) => b.kind !== 'loan').length;
      if (app.id === 'pinjol') return bills.filter((b) => b.isIllegal).length;
      return socialUnread[app.id] || 0;
    };

    const dockIds = ['chataja', 'mbanking', 'twt', 'notes'];
    const dockApps = dockIds.map((id) => apps.find((a) => a.id === id)).filter(Boolean);
    const searchQuery = String(ctx._phoneAppQuery || '').trim().toLowerCase();
    const baseGridApps = isJadul ? apps : apps.filter((a) => !dockIds.includes(a.id));
    const gridApps = searchQuery
      ? apps.filter((a) => `${a.displayName} ${a.desc || ''}`.toLowerCase().includes(searchQuery))
      : baseGridApps;

    const weather = getWeatherWidgetForLocation(state);
    const trackIdx = Math.abs(Number(ctx._phoneTrackIdx || 0)) % LOCAL_PARODY_TRACKS.length;
    const curTrack = LOCAL_PARODY_TRACKS[trackIdx];
    const musicOn = isMusicPlaying();

    const dockHtml = isJadul || dockApps.length === 0 ? '' : `
      <div class="phone-dock-wrap">
        <div class="phone-dock">
          ${dockApps.map((app) => {
            const appBadge = getAppBadge(app);
            return `
              <button type="button" class="phone-app-tile ${app.unlocked ? '' : 'is-locked'}" data-app-modal="${esc(app.modalType)}" aria-label="${esc(app.displayName)}" ${app.unlocked ? '' : `disabled title="${esc(app.lockReason)}"`}>
                <span class="phone-app-ico" style="background:${appGradient(app.id, app.color)};">${appGlyph(app.ico, 22)}</span>
                <span class="phone-dock-lbl">${esc(app.displayName)}</span>
                ${appBadge > 0 ? `<span class="phone-tile-badge">${appBadge}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const bankBal = Math.max(0, Math.round(state.finance?.bankAccount?.balance || 0));
    const laptopOwn = getOwnedLaptopInfo(state);
    const body = `
      ${feedbackHtml(ctx)}
      ${!isJadul ? `
        <div class="phone-dual-widgets">
          <div class="phone-mini-widget is-weather">
            <div class="pmw-top">
              <span class="pmw-ico">${weather.ico}</span>
              <strong class="pmw-temp">${weather.temp}°C</strong>
            </div>
            <div class="pmw-title">${esc(weather.locName)}</div>
            <div class="pmw-sub">${esc(weather.desc)}</div>
          </div>
          <div class="phone-mini-widget is-music">
            <div class="pmw-top">
              <span class="pmw-ico">🎵</span>
              <div class="pmw-music-btns">
                <button type="button" class="pmw-ctl-btn" id="phone-music-toggle" aria-label="${musicOn ? 'Jeda Musik' : 'Putar Musik'}" title="${musicOn ? 'Jeda Musik' : 'Putar Musik'}">${musicOn ? '⏸' : '▶'}</button>
                <button type="button" class="pmw-ctl-btn" id="phone-music-next" aria-label="Lagu Berikutnya" title="Lagu Berikutnya">⏭</button>
              </div>
            </div>
            <div class="pmw-title">${esc(curTrack.title)}</div>
            <div class="pmw-sub">${esc(curTrack.artist)} · ${musicOn ? 'Diputar' : 'Jeda'}</div>
          </div>
        </div>
      ` : ''}

      <div class="phone-home-widget">
        <div class="phone-widget-top">
          <div class="phone-widget-clock">${clock}</div>
          <div class="phone-widget-meta">
            <div>${esc(season)} · Umur ${state.char?.age || 0} th</div>
            <div>${esc(locTxt)}</div>
          </div>
        </div>
        <div class="phone-wallet-pills">
          <div class="phone-wallet-pill">
            <span class="phone-mini-lbl">Tunai</span>
            <strong>${esc(rp(state.finance?.cash || 0))}</strong>
          </div>
          <div class="phone-wallet-pill">
            <span class="phone-mini-lbl">Bank</span>
            <strong>${esc(rp(bankBal))}</strong>
          </div>
          <div class="phone-wallet-pill">
            <span class="phone-mini-lbl">${isJadul ? 'Pulsa' : 'E-Wallet'}</span>
            <strong>${isJadul ? (p.internetActive ? 'Aktif' : 'Kosong') : esc(rp(p.eWalletBalance))}</strong>
          </div>
        </div>
      </div>

      ${!isJadul ? `
        <div class="phone-search-wrap">
          <input type="search" class="phone-search-input" id="phone-app-search" placeholder="Cari aplikasi..." value="${esc(ctx._phoneAppQuery || '')}" aria-label="Cari aplikasi HP" />
        </div>
      ` : ''}

      ${laptopOwn.owned ? `
        <button type="button" class="phone-laptop-shortcut" id="phone-open-laptop">
          <span>💻 Buka Laptop OS (${esc(laptopOwn.deviceName)})</span>
          <span>→</span>
        </button>
      ` : ''}

      ${quotaBannerHtml(state, access, year)}

      <div class="phone-app-grid" id="phone-app-grid">
        ${gridApps.length === 0 ? `<div class="phone-home-note" style="grid-column:1/-1;text-align:center;">Aplikasi "${esc(ctx._phoneAppQuery || '')}" tidak ditemukan.</div>` : gridApps.map((app) => {
          const appBadge = getAppBadge(app);
          const pinjolRiOnly = app.id === 'pinjol' && !inIndonesia;
          return `
            <button type="button" class="phone-app-tile ${app.unlocked ? '' : 'is-locked'}" data-app-modal="${esc(app.modalType)}" ${app.unlocked ? '' : `title="${esc(app.lockReason)}" disabled`}>
              <span class="phone-app-ico" style="background:${appGradient(app.id, app.color)};">${appGlyph(app.ico, 22)}</span>
              <span class="phone-app-name">${esc(app.displayName)}</span>
              ${!app.unlocked ? `<span class="phone-app-lock">${esc(app.lockReason)}</span>` : pinjolRiOnly ? `<span class="phone-app-lock">Khusus RI</span>` : ''}
              ${appBadge > 0 ? `<span class="phone-tile-badge">${appBadge}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${bills.length > 0 ? `
        <div class="phone-home-note" style="text-align:center;">
          ${bills.length} tagihan aktif (${esc(bills[0].label)}) · lihat di Catatan / M-Banking.
        </div>
      ` : ''}
    `;

    modalRoot.innerHTML = baseShell({
      title: isJadul ? 'Menu Ponsel' : 'Layar Utama',
      subtitle: deviceLabel,
      body,
      dock: dockHtml,
      isHome: true
    });
    bindCommon();
    modalRoot.querySelector('#phone-music-toggle')?.addEventListener('click', () => {
      const nowOn = toggleMusicPlayback();
      ctx.toast(nowOn ? `Memutar: ${curTrack.title} — ${curTrack.artist}` : 'Musik dijeda.');
      ctx.openModal({ type: 'phone_home' }, { replace: true });
    });
    modalRoot.querySelector('#phone-music-next')?.addEventListener('click', () => {
      ctx._phoneTrackIdx = (trackIdx + 1) % LOCAL_PARODY_TRACKS.length;
      const nextT = LOCAL_PARODY_TRACKS[ctx._phoneTrackIdx];
      ctx.toast(`Now Playing: ${nextT.title} — ${nextT.artist}`);
      ctx.openModal({ type: 'phone_home' }, { replace: true });
    });
    const launchAppModal = (targetType) => {
      ctx._phoneFeedback = null;
      if (targetType === 'nav_career_business') {
        if (typeof ctx.navigateTo === 'function') {
          ctx.navigateTo({ tab: 'school', karirMain: 'pekerjaan', jobSub: 'umkm' });
        } else {
          ctx.tab = 'school';
          ctx.karirMain = 'pekerjaan';
          ctx.jobSub = 'umkm';
          ctx.tempModal = null;
          ctx.render?.();
        }
        return;
      }
      ctx.openModal({ type: targetType });
    };
    const searchInput = modalRoot.querySelector('#phone-app-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        ctx._phoneAppQuery = e.target.value;
        const q = String(ctx._phoneAppQuery || '').trim().toLowerCase();
        const filtered = q
          ? apps.filter((a) => `${a.displayName} ${a.desc || ''}`.toLowerCase().includes(q))
          : baseGridApps;
        const gridEl = modalRoot.querySelector('#phone-app-grid');
        if (gridEl) {
          gridEl.innerHTML = filtered.length === 0
            ? `<div class="phone-home-note" style="grid-column:1/-1;text-align:center;">Aplikasi "${esc(ctx._phoneAppQuery || '')}" tidak ditemukan.</div>`
            : filtered.map((app) => {
                const appBadge = getAppBadge(app);
                const pinjolRiOnly = app.id === 'pinjol' && !inIndonesia;
                return `
                  <button type="button" class="phone-app-tile ${app.unlocked ? '' : 'is-locked'}" data-app-modal="${esc(app.modalType)}" ${app.unlocked ? '' : `title="${esc(app.lockReason)}" disabled`}>
                    <span class="phone-app-ico" style="background:${appGradient(app.id, app.color)};">${appGlyph(app.ico, 22)}</span>
                    <span class="phone-app-name">${esc(app.displayName)}</span>
                    ${!app.unlocked ? `<span class="phone-app-lock">${esc(app.lockReason)}</span>` : pinjolRiOnly ? `<span class="phone-app-lock">Khusus RI</span>` : ''}
                    ${appBadge > 0 ? `<span class="phone-tile-badge">${appBadge}</span>` : ''}
                  </button>
                `;
              }).join('');
          gridEl.querySelectorAll('[data-app-modal]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (!btn.disabled) launchAppModal(btn.dataset.appModal);
            });
          });
        }
      });
    }
    modalRoot.querySelector('#phone-open-laptop')?.addEventListener('click', () => {
      ctx._phoneFeedback = null;
      ctx.openModal({ type: 'laptop_desktop' }, { replace: true });
    });
    modalRoot.querySelectorAll('[data-app-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!btn.disabled) launchAppModal(btn.dataset.appModal);
      });
    });
    return true;
  }

  // === APLIKASI NATIVE MEDSOS, CATATAN & PENGATURAN ===
  if (renderPhoneSocialOrUtilityView({
    modalRoot,
    modal,
    state,
    ctx,
    year,
    access,
    badge,
    isJadul,
    deviceLabel,
    shellHtml: baseShell,
    bindCommon,
    finishAction,
    feedbackHtml,
    quotaBannerHtml,
    appGlyph,
    renderPhoneModal
  })) {
    return true;
  }

  // === NGOJEK / FOOD DELIVERY INTERNASIONAL ===
  if (modal.type === 'phone_ngojek') {
    const brand = getFoodDeliveryBrand(state);
    const inIndonesia = !brand.isAbroad;
    const activeTab = ctx.ngojekTab || 'food';
    const minSampleCost = eraCost(Math.round((FOOD_DELIVERY_MENU[0].basePrice + FOOD_DELIVERY_MENU[0].shippingFee + FOOD_DELIVERY_MENU[0].serviceFee) * brand.livingCostMult), year);
    const hdrClass = brand.name === 'Deliveroo' ? 'hdr-deliveroo' : brand.name === 'UberEats' ? 'hdr-ubereats' : 'hdr-ngojek';

    const tabContent = activeTab === 'food'
      ? `
        <div class="phone-list">
          ${FOOD_DELIVERY_MENU.map((m) => {
            const pItem = eraCost(Math.round(m.basePrice * brand.livingCostMult), year);
            const pShip = eraCost(Math.round(m.shippingFee * brand.livingCostMult), year);
            const pSvc = eraCost(Math.round(m.serviceFee * brand.livingCostMult), year);
            const total = pItem + pShip + pSvc;
            return `
              <div class="phone-item-row">
                <div class="phone-item-main">
                  <div class="phone-item-title">${esc(m.name)}</div>
                  <div class="phone-item-price">${esc(rp(total))}</div>
                  <div class="food-card-breakdown">Makan ${esc(rp(pItem))} + Ongkir ${esc(rp(pShip))} + Layanan ${esc(rp(pSvc))}</div>
                  <div class="phone-item-meta">Sehat ${m.health >= 0 ? `+${m.health}` : m.health} · Bahagia +${m.happy} · Stres ${m.stress}</div>
                </div>
                <button type="button" class="phone-btn phone-btn-green phone-btn-sm" data-food-id="${esc(m.id)}">Pesan</button>
              </div>
            `;
          }).join('')}
        </div>
      `
      : activeTab === 'ride'
        ? `
          ${!inIndonesia ? `<div class="phone-inline-banner"><span>Layanan ojek/ride lokal saat ini hanya aktif di Indonesia. Pesan makanan ${esc(brand.name)} tetap tersedia!</span></div>` : ''}
          <div class="phone-list">
            ${RIDE_OPTIONS.map((r) => {
              const total = eraCost(r.basePrice + r.serviceFee, year);
              return `
                <div class="phone-item-row">
                  <div class="phone-item-main">
                    <div class="phone-item-title">${esc(r.name)}</div>
                    <div class="phone-item-price">${esc(rp(total))}</div>
                    <div class="phone-item-meta">Stres ${r.stress} · Cepat sampai tujuan</div>
                  </div>
                  <button type="button" class="phone-btn phone-btn-green phone-btn-sm" data-ride-id="${esc(r.id)}" ${inIndonesia ? '' : 'disabled'}>Naik</button>
                </div>
              `;
            }).join('')}
          </div>
        `
        : `
          <div class="phone-card">
            <div class="phone-card-title">Mode Mitra Driver · ★ ${Number(p.ojolRating || 4.75).toFixed(2)}</div>
            <p class="phone-card-sub">Syarat: 17+, e-KTP, SIM C, motor pribadi, smartphone. Total ${Math.max(0, Math.round(p.ojolTripsTotal || 0))} order · Sisa kuota tahun ini: <strong>${Math.max(0, 3 - (state.quotas?.phone?.ojolShift || 0))}x</strong>.</p>
            <div style="display:flex;flex-direction:column;gap:7px;">
              <button type="button" class="phone-btn phone-btn-green" id="phone-ojol-arcade" ${inIndonesia ? '' : 'disabled'}>🏍️ Mulai Shift Arcade (3-Jalur)</button>
              <button type="button" class="phone-btn" id="phone-ojol-shift" ${inIndonesia ? '' : 'disabled'}>Selesaikan Instan (Skip Minigame)</button>
            </div>
          </div>
        `;

    const body = `
      ${feedbackHtml(ctx)}
      ${quotaBannerHtml(state, access, year)}
      ${brand.isAbroad ? `<div class="phone-card" style="background:rgba(16,185,129,0.1);"><div class="phone-card-title">${esc(brand.name)} (${esc(brand.country)})</div><p class="phone-card-sub">Mode pesan makanan internasional aktif dengan penyesuaian biaya hidup ×${brand.livingCostMult.toFixed(1)}.</p></div>` : ''}
      <div class="phone-tabs">
        <button type="button" class="phone-tab-btn ${activeTab === 'food' ? 'active' : ''}" data-ngojek-tab="food">${esc(brand.foodLabel)}</button>
        <button type="button" class="phone-tab-btn ${activeTab === 'ride' ? 'active' : ''}" data-ngojek-tab="ride">Ngojek</button>
        <button type="button" class="phone-tab-btn ${activeTab === 'driver' ? 'active' : ''}" data-ngojek-tab="driver">Mitra Driver</button>
      </div>
      ${tabContent}
    `;

    const footer = `
      <div class="phone-checkout-bar">
        <span>Bayar:</span>
        ${paymentSelectHtml(state, ctx, { targetAmount: minSampleCost })}
      </div>
    `;

    modalRoot.innerHTML = baseShell({
      title: brand.name,
      subtitle: brand.isAbroad ? `Food Delivery · ${brand.country}` : 'PesanMakan, Ojek & Mitra Driver',
      body,
      footer,
      backToHome: true,
      hdrClass
    });
    bindCommon();
    const getMethod = () => {
      const val = modalRoot.querySelector('#phone-pay-method')?.value || ctx.phonePayMethod || 'auto';
      ctx.phonePayMethod = val;
      return val;
    };
    modalRoot.querySelectorAll('[data-ngojek-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        ctx.ngojekTab = b.dataset.ngojekTab;
        renderPhoneModal(modalRoot, state, ctx);
      });
    });
    modalRoot.querySelector('#phone-ojol-arcade')?.addEventListener('click', () => {
      const elig = checkOjolDriverEligibility(state);
      if (!elig.ok) {
        finishAction(elig);
        return;
      }
      ctx._phoneFeedback = null;
      ctx.openModal({ type: 'ojol_runner_modal' }, { replace: true });
    });
    modalRoot.querySelector('#phone-ojol-shift')?.addEventListener('click', () => finishAction(runOjolDriverShift(state, { mode: 'skip' })));
    modalRoot.querySelectorAll('[data-food-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(orderFoodDelivery(state, b.dataset.foodId, getMethod())));
    });
    modalRoot.querySelectorAll('[data-ride-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(orderRide(state, b.dataset.rideId, getMethod())));
    });
    return true;
  }

  // === M-BANKING ===
  if (modal.type === 'phone_mbanking') {
    const acc = state.finance?.bankAccount;
    const isAdultReg = Boolean(acc?.opened && acc.type === 'reguler');
    const bills = getPhonePendingBills(state);
    const activeTab = ctx.mbankTab || 'home';
    const hideBal = Boolean(ctx.phoneHideBalance);
    const txList = getBankTxLog(state);
    const mktInfo = getMarketNewsForPhone(state);
    const sentLbl = mktInfo.cryptoSentiment === 'bull' ? 'Bull Market' : mktInfo.cryptoSentiment === 'bear' ? 'Bear Market' : 'Sideways';

    const body = !isAdultReg ? `
      ${feedbackHtml(ctx)}
      <div class="phone-lock-card">
        <h4 style="margin:0;">Butuh Rekening Reguler Dewasa</h4>
        <p class="phone-card-sub">M-Banking aktif jika kamu punya e-KTP (17+) dan rekening bank bertipe reguler. Buka rekening di Tab Aset → Keuangan.</p>
        <button type="button" class="phone-btn phone-btn-primary" id="phone-open-fin">Buka Tab Keuangan</button>
      </div>
    ` : `
      ${feedbackHtml(ctx)}
      <div class="mbank-card">
        <div class="mbank-card-top">
          <span>${esc(acc.bankName || 'Bank Nusantara')}</span>
          <span class="mbank-chip" aria-hidden="true"></span>
        </div>
        <div class="mbank-balance-row">
          <div class="mbank-balance">${hideBal ? 'Rp ••••••••' : esc(rp(acc.balance || 0))}</div>
          <button type="button" class="mbank-eye-btn" id="mbank-toggle-bal">${hideBal ? 'Tampil' : 'Sembunyi'}</button>
        </div>
        <div class="mbank-num-row">
          <span>•••• •••• •••• 4821</span>
          <span>DEBIT</span>
        </div>
      </div>

      <div class="mbank-quick-grid">
        <button type="button" class="mbank-quick-btn" data-mbank-act="topup"><span class="mbank-quick-ico">${doodleIcon('cash', 19)}</span><span>Top-Up</span></button>
        <button type="button" class="mbank-quick-btn" data-mbank-act="transfer"><span class="mbank-quick-ico">${doodleIcon('rel', 19)}</span><span>Transfer</span></button>
        <button type="button" class="mbank-quick-btn" data-mbank-act="bills"><span class="mbank-quick-ico">${doodleIcon('journal', 19)}</span><span>Tagihan</span></button>
        <button type="button" class="mbank-quick-btn" data-mbank-act="mutasi"><span class="mbank-quick-ico">${doodleIcon('assets', 19)}</span><span>Mutasi</span></button>
      </div>

      <div class="phone-tabs cols-2">
        <button type="button" class="phone-tab-btn ${activeTab === 'home' ? 'active' : ''}" data-mbank-tab="home">Layanan &amp; Tagihan</button>
        <button type="button" class="phone-tab-btn ${activeTab === 'mutasi' ? 'active' : ''}" data-mbank-tab="mutasi">Mutasi (${txList.length})</button>
      </div>

      ${activeTab === 'mutasi' ? `
        ${txList.length === 0 ? `<div class="phone-card"><p class="phone-empty">Belum ada mutasi rekening atau e-wallet tercatat.</p></div>` : `
          <div class="phone-list">
            ${txList.slice(0, 15).map((tx) => `
              <div class="phone-item-row">
                <div class="phone-item-main">
                  <div class="phone-item-title">${esc(tx.desc)}</div>
                  <div class="phone-item-meta">${esc(String(tx.channel || 'bank').toUpperCase())} · Umur ${Math.max(0, (tx.year || year) - (state.char?.birthYear || 2026))} th</div>
                </div>
                <strong class="${tx.dir === 'in' ? 'is-ok' : 'is-bad'}" style="font-size:12px;">${tx.dir === 'in' ? '+' : '−'}${esc(rp(tx.amount))}</strong>
              </div>
            `).join('')}
          </div>
        `}
      ` : `
        <div class="phone-card" id="mbank-sec-topup">
          <div class="phone-card-title">Top-Up E-Wallet (Saldo: ${esc(rp(p.eWalletBalance))})</div>
          <div class="phone-btn-row">
            <button type="button" class="phone-btn phone-btn-sm" data-topup="100000">100rb</button>
            <button type="button" class="phone-btn phone-btn-sm" data-topup="250000">250rb</button>
            <button type="button" class="phone-btn phone-btn-sm" data-topup="500000">500rb</button>
          </div>
        </div>
        <div class="phone-card" id="mbank-sec-transfer">
          <div class="phone-card-title">Transfer Keluarga</div>
          <div class="phone-btn-row">
            <button type="button" class="phone-btn phone-btn-sm" data-xfer="parents" data-amt="500000">Ortu 500rb</button>
            <button type="button" class="phone-btn phone-btn-sm" data-xfer="partner" data-amt="500000">Pasangan 500rb</button>
          </div>
        </div>
        <div class="phone-section-title" id="mbank-sec-bills">Tagihan Aktif</div>
        ${bills.length === 0 ? `<div class="phone-empty">Tidak ada tagihan atau cicilan aktif.</div>` : `
          <div class="phone-list">
            ${bills.map((b) => `
              <div class="phone-item-row">
                <div class="phone-item-main">
                  <div class="phone-item-title">${esc(b.label)}</div>
                  <div class="phone-item-meta">${esc(rp(b.amount))}</div>
                </div>
                <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" data-bill-kind="${esc(b.kind)}" data-bill-ref="${esc(b.refId)}">Bayar</button>
              </div>
            `).join('')}
          </div>
        `}
        <div class="phone-section-title">Info Pasar &amp; Berita Ekonomi</div>
        <div class="phone-card phone-market-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
            <span class="phone-card-title" style="margin:0;">Radar Bursa &amp; Kripto</span>
            <span class="phone-mkt-badge ${mktInfo.cryptoSentiment === 'bull' ? 'is-bull' : mktInfo.cryptoSentiment === 'bear' ? 'is-bear' : ''}">${esc(sentLbl)}</span>
          </div>
          ${(mktInfo.news || []).map((n) => `
            <p class="phone-card-sub" style="margin:4px 0;opacity:1;"><strong>${esc(n.source)}:</strong> ${esc(n.headline)}</p>
          `).join('')}
          <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" id="mbank-open-invest" style="width:100%;margin-top:6px;">Buka Mini-Bursa &amp; Kripto</button>
        </div>
      `}
    `;

    modalRoot.innerHTML = baseShell({
      title: 'M-Banking',
      subtitle: isAdultReg ? 'Rekening Reguler Aktif' : 'Terkunci',
      body,
      backToHome: true,
      hdrClass: 'hdr-mbanking'
    });
    bindCommon();
    modalRoot.querySelector('#phone-open-fin')?.addEventListener('click', () => ctx.navigateTo({ tab: 'assets', openModal: { type: 'bank_account_modal' } }));
    modalRoot.querySelector('#mbank-open-invest')?.addEventListener('click', () => ctx.navigateTo({ tab: 'assets', openModal: { type: 'investments_modal' } }));
    modalRoot.querySelector('#mbank-toggle-bal')?.addEventListener('click', () => {
      ctx.phoneHideBalance = !ctx.phoneHideBalance;
      renderPhoneModal(modalRoot, state, ctx);
    });
    modalRoot.querySelectorAll('[data-mbank-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        ctx.mbankTab = b.dataset.mbankTab;
        renderPhoneModal(modalRoot, state, ctx);
      });
    });
    modalRoot.querySelectorAll('[data-mbank-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.mbankAct;
        if (act === 'mutasi') {
          ctx.mbankTab = 'mutasi';
          renderPhoneModal(modalRoot, state, ctx);
          return;
        }
        ctx.mbankTab = 'home';
        renderPhoneModal(modalRoot, state, ctx);
        modalRoot.querySelector(`#mbank-sec-${act}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    modalRoot.querySelectorAll('[data-topup]').forEach((b) => {
      b.addEventListener('click', () => finishAction(topUpEwallet(state, eraCost(Number(b.dataset.topup), year), 'bank')));
    });
    modalRoot.querySelectorAll('[data-xfer]').forEach((b) => {
      b.addEventListener('click', () => finishAction(transferViaMbanking(state, b.dataset.xfer, eraCost(Number(b.dataset.amt), year))));
    });
    modalRoot.querySelectorAll('[data-bill-kind]').forEach((b) => {
      b.addEventListener('click', () => finishAction(payBillViaPhone(state, b.dataset.billKind, b.dataset.billRef, 'mbanking')));
    });
    return true;
  }

  // === BELANJAAJA ===
  if (modal.type === 'phone_belanjaaja') {
    const promo = isBigSaleActive(state);
    const inIndonesia = !state.char?.country || state.char.country === 'Indonesia';
    const visibleItems = getOnlineShopCatalogForYear(year);
    const firstTotal = visibleItems.length ? eraCost(visibleItems[0].basePrice + visibleItems[0].shippingFee + visibleItems[0].serviceFee, year) : 0;

    const body = `
      ${feedbackHtml(ctx)}
      ${quotaBannerHtml(state, access, year)}
      ${!inIndonesia ? `<div class="phone-scam-card"><p style="margin:0;font-size:11.5px;">Kamu sedang berada di ${esc(state.char.country)}. Pengiriman BelanjaAja hanya melayani Indonesia.</p></div>` : ''}
      ${promo ? `<div class="phone-promo-banner"><span>${esc(promo.label)} aktif! Diskon ${Math.round(promo.discount * 100)}% semua barang.</span></div>` : ''}
      <div class="shop-grid-2">
        ${visibleItems.map((it) => {
          const base = promo ? Math.round(it.basePrice * (1 - promo.discount)) : it.basePrice;
          const total = eraCost(base + it.shippingFee + it.serviceFee, year);
          const metaLine = it.shortSpec || it.desc;
          return `
            <div class="shop-card">
              <div>
                <div class="phone-item-title">${esc(it.name)}</div>
                <p class="phone-item-meta" style="margin-top:2px;">${esc(metaLine)}</p>
                ${it.effectTag ? `<div class="shop-effect-tag">${esc(it.effectTag)}</div>` : ''}
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;">
                ${it.paylaterEligible ? `<span class="shop-paylater-tag">Bisa PayLater</span>` : ''}
                <div class="phone-item-price" style="color:#EE4D2D;">${esc(rp(total))}</div>
                <button type="button" class="phone-btn phone-btn-orange phone-btn-sm" data-shop-id="${esc(it.id)}" ${inIndonesia ? '' : 'disabled'}>Beli</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const footer = `
      <div class="phone-checkout-bar">
        <span>Bayar:</span>
        ${paymentSelectHtml(state, ctx, { targetAmount: firstTotal, includePaylater: true })}
      </div>
    `;

    modalRoot.innerHTML = baseShell({
      title: 'BelanjaAja',
      subtitle: 'Belanja Online & Promo Tanggal Kembar',
      body,
      footer,
      backToHome: true,
      hdrClass: 'hdr-belanjaaja'
    });
    bindCommon();
    const getMethod = () => {
      const val = modalRoot.querySelector('#phone-pay-method')?.value || ctx.phonePayMethod || 'cod';
      ctx.phonePayMethod = val;
      return val;
    };
    modalRoot.querySelectorAll('[data-shop-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(buyOnlineShopItem(state, b.dataset.shopId, getMethod())));
    });
    return true;
  }

  // === CHATAJA / SMS ===
  if (modal.type === 'phone_chataja') {
    const msgs = p.messages || [];
    const body = `
      ${feedbackHtml(ctx)}
      ${msgs.length === 0 ? `<div class="phone-empty" style="text-align:center;padding:24px 12px;">Belum ada pesan masuk tahun ini. Pesan baru akan masuk tiap pergantian tahun.</div>` : `
        <div class="phone-list">
          ${msgs.map((m) => {
            const initial = String(m.sender || '?').trim().charAt(0).toUpperCase() || '?';
            if (m.kind === 'scam_apk') {
              return `
                <div class="phone-scam-card ${m.resolved ? 'is-done' : ''}">
                  <div class="chat-row">
                    <span class="chat-avatar is-scam">!</span>
                    <div class="phone-item-main">
                      <div class="phone-item-title">${esc(m.sender)} · ${esc(m.title)}</div>
                      <p class="phone-chat-bubble is-scam">${esc(m.text)}</p>
                      ${m.resolved ? `<span class="phone-resolved-tag">Sudah ditangani</span>` : `
                        <div class="phone-btn-row">
                          <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" data-scam-id="${esc(m.id)}" data-scam-act="block">Blokir Nomor</button>
                          <button type="button" class="phone-btn phone-btn-danger phone-btn-sm" data-scam-id="${esc(m.id)}" data-scam-act="click">Buka .apk</button>
                        </div>
                      `}
                    </div>
                  </div>
                </div>
              `;
            }
            const isHint = m.kind === 'partner_affair_hint';
            const grp = m.group || (/atasan|boss|manajer/i.test(m.sender || '') ? 'boss' : /ibu|ayah|bapak/i.test(m.sender || '') ? 'parents' : /pasangan|suami|istri|pacar|tunangan/i.test(m.sender || '') ? 'partner' : 'friends');
            const tones = grp === 'boss'
              ? [['warm', 'Sopan', 'phone-btn-green'], ['joke', 'Santai', ''], ['short', 'Singkat', '']]
              : [['warm', 'Hangat', 'phone-btn-green'], ['joke', 'Bercanda', ''], ['short', 'Singkat', '']];
            return `
              <div class="phone-card">
                <div class="chat-row">
                  <span class="chat-avatar">${esc(initial)}</span>
                  <div class="phone-item-main">
                    <div style="display:flex;justify-content:space-between;gap:6px;">
                      <strong class="phone-item-title">${esc(m.sender)}</strong>
                      <span class="phone-item-meta">Umur ${Math.max(0, (m.year || year) - (state.char?.birthYear || 2026))} th</span>
                    </div>
                    <p class="phone-chat-bubble">${esc(m.text)}</p>
                    ${m.replied && m.replyText ? `<p class="phone-chat-bubble is-mine">${esc(m.replyText)}</p>` : ''}
                    ${m.replied
                      ? `<span class="phone-resolved-tag">${isHint ? 'Sudah dicek ✓' : 'Dibalas ✓'}</span>`
                      : isHint
                        ? `<button type="button" class="phone-btn phone-btn-danger phone-btn-sm" data-reply-id="${esc(m.id)}" data-reply-tone="warm">Cek Kebenaran</button>`
                        : `<div class="phone-reply-tones">${tones.map(([id, lbl, cls]) => `<button type="button" class="phone-btn ${cls} phone-btn-sm" data-reply-id="${esc(m.id)}" data-reply-tone="${id}">${lbl}</button>`).join('')}</div>`}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    modalRoot.innerHTML = baseShell({
      title: isJadul ? 'SMS & Telepon' : 'ChatAja',
      subtitle: 'Jaga komunikasi tetap hangat',
      body,
      backToHome: true,
      hdrClass: isJadul ? '' : 'hdr-chataja'
    });
    bindCommon();
    modalRoot.querySelectorAll('[data-reply-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(replyChatMessage(state, b.dataset.replyId, b.dataset.replyTone || 'warm')));
    });
    modalRoot.querySelectorAll('[data-scam-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(handleApkScam(state, b.dataset.scamId, b.dataset.scamAct)));
    });
    return true;
  }

  // Legacy phone_medsos sudah dialihkan ke renderPhoneSocialOrUtilityView (phone_twt).

  // === LOKERKU ===
  if (modal.type === 'phone_lokerku') {
    const allJobs = getLokerListings(state);
    const matchOnly = Boolean(ctx.lokerMatchOnly);
    const jobs = matchOnly ? allJobs.filter((j) => j.eligible) : allJobs;
    const anyNeedsAdapt = allJobs.some((j) => j.needsAdaptation);
    const doxxedNote = allJobs.find((j) => j.doxxedWarning)?.doxxedWarning || '';
    const abroadNow = Boolean(state.char?.country && state.char.country !== 'Indonesia');
    const visaText = getAbroadVisaLabel(state.char?.visaStatus, state.char?.visaYearsLeft || 0, state.char?.visa || null);
    const body = `
      ${feedbackHtml(ctx)}
      ${abroadNow ? `
        <div class="phone-wallet-pills" style="grid-template-columns:repeat(2,1fr);">
          <div class="phone-wallet-pill"><span class="phone-mini-lbl">Lokasi Global</span><strong>${esc(state.char.country)}</strong></div>
          <div class="phone-wallet-pill"><span class="phone-mini-lbl">Status Visa</span><strong>${esc(visaText)}</strong></div>
        </div>
      ` : ''}
      ${doxxedNote ? `<div class="phone-scam-card"><p style="margin:0;font-size:11.5px;">${esc(doxxedNote)}</p></div>` : ''}
      <div class="phone-btn-row" style="margin-bottom:8px;flex-wrap:wrap;">
        <button type="button" class="phone-btn phone-btn-sm ${matchOnly ? 'phone-btn-primary' : ''}" id="loker-filter-match">
          ${matchOnly ? '✓ Sesuai Gelarku' : 'Sesuai Gelarku'}
        </button>
        ${anyNeedsAdapt ? `<button type="button" class="phone-btn phone-btn-sm" id="loker-open-adapt">Penyetaraan / Adaptasi</button>` : ''}
      </div>
      <div class="phone-list">
        ${jobs.length ? jobs.map((j) => `
          <div class="phone-item-row">
            <div class="phone-item-main">
              <div class="phone-item-title">${esc(j.title)}</div>
              <div class="phone-item-meta">${esc(j.company)} · ${esc(rp(j.estSalary))}/bln${j.isRemote ? ' · Remote' : ''}</div>
              ${j.acadBadge ? `<div style="margin-top:3px;"><span style="font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:999px;background:${j.acadTone === 'mint' ? 'rgba(16,185,129,0.16)' : j.acadTone === 'cyan' ? 'rgba(14,165,233,0.16)' : j.acadTone === 'amber' ? 'rgba(245,158,11,0.18)' : 'rgba(239,68,68,0.16)'};color:${j.acadTone === 'mint' ? '#047857' : j.acadTone === 'cyan' ? '#0369a1' : j.acadTone === 'amber' ? '#b45309' : '#b91c1c'};">${esc(j.acadBadge)}</span></div>` : ''}
              ${!j.eligible ? `<div class="phone-item-lock">${esc(j.reason)}</div>` : ''}
            </div>
            <button type="button" class="phone-btn ${j.eligible ? 'phone-btn-primary' : ''} phone-btn-sm" data-loker-id="${esc(j.id)}" ${j.eligible ? '' : 'disabled'}>Lamar</button>
          </div>
        `).join('') : `<div class="phone-empty">Belum ada lowongan yang cocok dengan gelarmu saat ini.</div>`}
      </div>
    `;
    modalRoot.innerHTML = baseShell({
      title: 'LokerKu',
      subtitle: abroadNow ? `Lowongan global · ${state.char.country}` : 'Sesuai gelar, ijazah, SKCK & status kerja',
      body,
      backToHome: true,
      hdrClass: 'hdr-lokerku'
    });
    bindCommon();
    modalRoot.querySelector('#loker-filter-match')?.addEventListener('click', () => {
      ctx.lokerMatchOnly = !ctx.lokerMatchOnly;
      ctx.openModal({ type: 'phone_lokerku' }, { replace: true });
    });
    modalRoot.querySelector('#loker-open-adapt')?.addEventListener('click', () => {
      closePhone();
      ctx.openModal({ type: 'adaptation_hub' });
    });
    modalRoot.querySelectorAll('[data-loker-id]').forEach((b) => {
      b.addEventListener('click', () => finishAction(initiateJobApplication(state, b.dataset.lokerId)));
    });
    return true;
  }

  // === PINJOL & SLIK ===
  if (modal.type === 'phone_pinjol') {
    const fin = ensureCreditState(state);
    const slik = getSlikMeta(fin.slikCol || 1);
    const loans = fin.loans || [];
    const inIndonesia = !state.char?.country || state.char.country === 'Indonesia';
    const body = `
      ${feedbackHtml(ctx)}
      ${!inIndonesia ? `<div class="phone-scam-card"><p style="margin:0;font-size:11.5px;">Pinjol lokal hanya tersedia saat berdomisili di Indonesia.</p></div>` : ''}
      <div class="phone-wallet-pills" style="grid-template-columns:repeat(2,1fr);">
        <div class="phone-wallet-pill"><span class="phone-mini-lbl">SLIK OJK</span><strong>Kol ${esc(fin.slikCol || 1)}</strong></div>
        <div class="phone-wallet-pill"><span class="phone-mini-lbl">Status</span><strong>${esc(slik.label)}</strong></div>
      </div>
      <div class="phone-card">
        <div class="phone-card-title">Ajukan Dana Cepat</div>
        <div class="phone-btn-row">
          <button type="button" class="phone-btn phone-btn-sm" data-loan-prod="pinjol_legal" ${inIndonesia ? '' : 'disabled'}>Pinjol Legal OJK</button>
          <button type="button" class="phone-btn phone-btn-danger phone-btn-sm" data-loan-prod="pinjol_ilegal" ${inIndonesia ? '' : 'disabled'}>Pinjol Ilegal</button>
        </div>
      </div>
      <div class="phone-section-title">Cicilan &amp; Pinjaman Aktif</div>
      ${loans.length === 0 ? `<div class="phone-empty">Tidak ada pinjaman aktif. Pertahankan SLIK Kol 1!</div>` : `
        <div class="phone-list">
          ${loans.map((l) => `
            <div class="phone-item-row">
              <div class="phone-item-main">
                <div class="phone-item-title">${esc(l.label || l.kind)}</div>
                <div class="phone-item-meta">Sisa ${esc(rp(l.amount || l.principal || 0))} · ${esc(rp(l.annualInstallment || 0))}/th</div>
              </div>
              <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" data-pay-loan="${esc(l.id)}">Bayar</button>
            </div>
          `).join('')}
        </div>
      `}
    `;
    modalRoot.innerHTML = baseShell({ title: 'Pinjol & SLIK', subtitle: 'Pengawasan OJK & kewajiban kredit', body, backToHome: true, hdrClass: 'hdr-pinjol' });
    bindCommon();
    modalRoot.querySelectorAll('[data-loan-prod]').forEach((b) => {
      b.addEventListener('click', () => finishAction(takeLoanProduct(state, b.dataset.loanProd)));
    });
    modalRoot.querySelectorAll('[data-pay-loan]').forEach((b) => {
      b.addEventListener('click', () => finishAction(payLoanInstallment(state, b.dataset.payLoan, 'installment')));
    });
    return true;
  }

  return false;
}

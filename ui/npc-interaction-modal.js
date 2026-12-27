// Antarmuka Interaksi Relasi NPC — Chat Bubble 2 Arah, 9 Kategori Akordeon, Tanpa Energi Sosial & Tanpa Emoji
import { rp } from '../data/eras.js?v=v45';
import { getSocialInteractionById } from '../data/social-interactions-core.js?v=v45';
import {
  AUTO_MAINTAIN_MODES,
  ensureNpcInteractionFields,
  formatLastInteractionSummary,
  getAvailableSocialCategories,
  getClosenessTierInfo,
  getDiminishingReturnsInfo,
  getNpcLocationBadge,
  performInstantSocialInteraction,
  resolveMiniDialogSocialInteraction,
  setNpcAutoMaintain
} from '../engine/social-interaction-engine.js?v=v45';
import { getNpcCallName, snapshotMetrics } from '../engine/rules.js?v=v45';
import {
  getPartnerActionMenu,
  getPartnerLocationStatus,
  runPartnerLdrAction,
  runPartnerLocalAction,
  triggerTeenJealousyDrama
} from '../engine/partner-engine.js?v=v45';
import { performRoleRelAction } from '../engine/relationship-engine.js?v=v45';
import { renderPartnerProfileSection } from './partner-modals.js?v=v45';
import { drawPixelAvatar } from './pixel-avatar.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { playGood, playBad, playStamp } from './sound-engine.js?v=v45';

// Ikon garis SVG monokrom minimalis (tanpa emoji)
export function socialSvgIcon(key, size = 15) {
  const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (key) {
    case 'chat':
      return `<svg ${s}><path d="M21 12a8 8 0 0 1-8 8H6l-3 2 1-4a8 8 0 1 1 17-6Z"/></svg>`;
    case 'heart':
      return `<svg ${s}><path d="M12 20s-7-4.4-9-8.6A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9 5.4C19 15.6 12 20 12 20Z"/></svg>`;
    case 'smile':
      return `<svg ${s}><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.2 4.2 0 0 0 7 0"/><line x1="9" y1="9.5" x2="9.01" y2="9.5"/><line x1="15" y1="9.5" x2="15.01" y2="9.5"/></svg>`;
    case 'compass':
      return `<svg ${s}><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>`;
    case 'gift':
      return `<svg ${s}><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8H8.5a2 2 0 1 1 0-4C10.8 4 12 8 12 8Z"/><path d="M12 8h3.5a2 2 0 1 0 0-4C13.2 4 12 8 12 8Z"/></svg>`;
    case 'spark':
      return `<svg ${s}><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z"/></svg>`;
    case 'flame':
      return `<svg ${s}><path d="M12 2.5c2.2 3 5.5 5.4 5.5 9.6a5.5 5.5 0 1 1-11 0c0-2.5 1.3-4.6 2.8-6.4 0 1.8.8 2.9 1.9 3.2-.5-2.1-.4-4.2.8-6.4Z"/></svg>`;
    case 'dice':
      return `<svg ${s}><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/></svg>`;
    case 'bolt':
      return `<svg ${s}><polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/></svg>`;
    case 'phone':
      return `<svg ${s}><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/></svg>`;
    case 'auto':
      return `<svg ${s}><path d="M21 12a9 9 0 0 1-15.4 6.3"/><path d="M3 12a9 9 0 0 1 15.4-6.3"/><polyline points="16 5 19 5.5 18.5 8.5"/><polyline points="8 19 5 18.5 5.5 15.5"/></svg>`;
    case 'chev':
      return `<svg ${s}><polyline points="6 9 12 15 18 9"/></svg>`;
    default:
      return `<svg ${s}><circle cx="12" cy="12" r="8"/></svg>`;
  }
}

function barColor(v) {
  return v <= 20 ? 'var(--stat-red)' : v <= 45 ? 'var(--stat-amber)' : 'var(--stat-green)';
}

function getPartnerQuotaLockMap(state, npc) {
  const map = new Map();
  if (!npc || npc.group !== 'partner') return map;
  const pMenu = getPartnerActionMenu(state, npc);
  for (const item of pMenu.items || []) {
    map.set(item.id, item);
  }
  return map;
}

function renderStatBadgesHtml(res) {
  const parts = [];
  if (res.tasteMeta) {
    parts.push(`<span class="soc-taste-badge ${res.tasteMeta.tone}">${res.firstDiscovery ? 'Selera Baru: ' : ''}${res.tasteMeta.label}</span>`);
  }
  for (const b of res.statBadges || []) {
    const sign = b.delta > 0 ? `+${b.delta}` : `${b.delta}`;
    const isGood = b.goodWhenPos ? b.delta > 0 : b.delta < 0;
    const cls = isGood ? 'good' : 'bad';
    parts.push(`<span class="soc-delta-pill ${cls}">${b.label} ${sign}</span>`);
  }
  return parts.length ? `<div class="soc-stat-badges">${parts.join('')}</div>` : '';
}

function renderJuiceOverlayHtml(juice) {
  if (!juice) return '';
  const sign = juice.delta > 0 ? `+${juice.delta}` : `${juice.delta}`;
  const cls = juice.delta > 0 ? 'pos' : juice.delta < 0 ? 'neg' : 'neu';
  const sparkTone = `tone-${juice.visualTone || 'warm'}`;
  return `
    <div class="soc-juice-layer" id="soc-juice-layer">
      <span class="soc-float-delta ${cls}">${sign}</span>
      ${juice.delta >= 0 ? `
        <span class="soc-spark-dot ${sparkTone} s1"></span>
        <span class="soc-spark-dot ${sparkTone} s2"></span>
        <span class="soc-spark-dot ${sparkTone} s3"></span>
        <span class="soc-spark-dot ${sparkTone} s4"></span>
        <span class="soc-spark-dot ${sparkTone} s5"></span>
        <span class="soc-spark-dot ${sparkTone} s6"></span>
      ` : ''}
    </div>
  `;
}

/**
 * Kartu ringkas Perubahan Status Permanen (paling bawah modal).
 * Tidak ada lagi aksi rutin duplikat — hanya tombol transisi status relevan saat ini.
 */
function renderPermanentStatusCardHtml(state, npc, flags) {
  const { inRelasi, canBefriend, canAskOut } = flags;
  const btns = [];
  const age = Number(state.char?.age || 0);
  const npcAge = Number(npc?.age || 0);
  const isAdultPair = age >= 18 && npcAge >= 18;

  if (npc.group === 'parents' && state.char.kkStatus === 'dicoret') {
    btns.push(`<button class="soc-status-btn primary" data-roleact="reconcile_kk">Rekonsiliasi KK</button>`);
  }
  if (canBefriend) {
    btns.push(`<button class="soc-status-btn primary" data-roleact="add_friend">Ajak Berteman</button>`);
  }
  if (canAskOut) {
    btns.push(`<button class="soc-status-btn primary" data-roleact="ask_out">${age < 18 ? 'Ajak Pacar Sekolah' : 'Nyatakan Cinta'}</button>`);
  }
  if (inRelasi && npc.group === 'friends' && !npc.isBestFriend && !npc.isEnemy) {
    btns.push(`<button class="soc-status-btn" data-roleact="best_friend">Jadikan Sahabat</button>`);
  }
  if (inRelasi && npc.isBestFriend) {
    btns.push(`<button class="soc-status-btn" data-roleact="demote_best_friend">Lepas Sahabat</button>`);
  }

  if (npc.group === 'partner') {
    const loc = getPartnerLocationStatus(state, npc);
    if (!loc.physicalSameLoc) {
      btns.push(`<button class="soc-status-btn primary" data-picker="partner_relocate_modal">Boyong Pasangan</button>`);
    }
    if (npc.role !== 'Suami' && npc.role !== 'Istri' && isAdultPair) {
      btns.push(`<button class="soc-status-btn" data-roleact="minta_restu">Kenalkan ke Keluarga</button>`);
    }
    if (npc.role === 'Pacar' && isAdultPair) {
      btns.push(`<button class="soc-status-btn primary" data-roleact="propose">Lamar</button>`);
    }
    if ((npc.role === 'Tunangan' || npc.role === 'Calon Taaruf') && isAdultPair) {
      btns.push(`<button class="soc-status-btn primary" data-roleact="wedding">Menikah</button>`);
    }
    if (npc.role !== 'Suami' && npc.role !== 'Istri' && isAdultPair) {
      btns.push(`<button class="soc-status-btn" data-roleact="elope">Nikah Siri</button>`);
    }
    if (isAdultPair) {
      btns.push(`<button class="soc-status-btn danger" data-picker="partner_cheating_picker">Selingkuh</button>`);
    }
    btns.push(`<button class="soc-status-btn danger" data-roleact="break_up">${npc.role === 'Suami' || npc.role === 'Istri' ? 'Cerai' : 'Putus Hubungan'}</button>`);
  }

  if (inRelasi && npc.group === 'friends' && !npc.isEnemy) {
    btns.push(`<button class="soc-status-btn danger" data-roleact="unfriend">Putus Pertemanan</button>`);
  }

  if (!btns.length) return '';
  return `
    <div class="soc-status-card">
      <div class="soc-status-label">Status Hubungan</div>
      <div class="soc-status-strip">${btns.join('')}</div>
    </div>
  `;
}

function renderMiniDialogStageHtml(state, npc, modal, action, completedRes, juice) {
  const callName = getNpcCallName(state, npc);
  const promptTxt = String(action.dialog?.prompt || '').replaceAll('{name}', callName);
  const isIntimate = action.category === 'intim';

  if (completedRes) {
    const extraTone = completedRes.pregnancyOutcome?.pregnant && !completedRes.pregnancyOutcome?.outOfWedlock ? 'good' : '';
    return `
      <div class="soc-chat-stage ${isIntimate ? 'tone-intimate' : ''}">
        ${renderJuiceOverlayHtml(juice)}
        <div class="soc-chat-head">
          <span class="soc-chat-title">${action.label}</span>
          <span class="soc-mode-tag ${isIntimate ? 'intimate' : ''}">${isIntimate ? 'Intim 18+' : 'Percakapan'}</span>
        </div>
        <div class="soc-chat-thread">
          <div class="soc-bubble-row left">
            <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">${callName}</div>
              <div class="soc-bubble left">${completedRes.npcPrompt || promptTxt}</div>
            </div>
          </div>
          <div class="soc-bubble-row right">
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">Kamu</div>
              <div class="soc-bubble right">${completedRes.playerBubble}</div>
            </div>
          </div>
          <div class="soc-bubble-row left">
            <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">${callName}</div>
              <div class="soc-bubble left">${completedRes.reaction}</div>
            </div>
          </div>
        </div>
        ${completedRes.extraNote ? `<div class="soc-extra-note ${extraTone}">${completedRes.extraNote}</div>` : ''}
        ${renderStatBadgesHtml(completedRes)}
        ${completedRes.tierUp ? `<div class="soc-tierup-banner">Naik Tingkat Kedekatan: ${completedRes.tierUp.from} menjadi ${completedRes.tierUp.to}</div>` : ''}
        ${completedRes.sahabatSlotFull ? `<div class="soc-auto-desc">Kedekatan sudah maksimal, namun slot Sahabat 2 dari 2 sedang penuh.</div>` : ''}
        <div class="soc-chat-actions">
          <button class="btn-sec" data-soc-repeat="${action.id}" data-soc-mode="mini_dialog">Ulangi</button>
          <button class="btn-sec" id="btn-soc-back-list">Kembali ke Daftar</button>
        </div>
      </div>
    `;
  }

  // Belum memilih balasan: tampilkan gelembung kiri NPC + 3 pilihan balasan membulat
  const choices = action.dialog?.choices || [];
  return `
    <div class="soc-chat-stage ${isIntimate ? 'tone-intimate' : ''}">
      <div class="soc-chat-head">
        <span class="soc-chat-title">${action.label}${action.moneyCost ? ` · ${rp(action.moneyCost)}` : ''}</span>
        <span class="soc-mode-tag ${isIntimate ? 'intimate' : ''}">${isIntimate ? 'Intim 18+' : 'Pilih Balasan'}</span>
      </div>
      <div class="soc-chat-thread">
        <div class="soc-bubble-row left">
          <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">${callName}</div>
            <div class="soc-bubble left">${promptTxt}</div>
          </div>
        </div>
      </div>
      <div class="soc-choice-list">
        ${choices.map((ch) => `
          <button class="soc-choice-card" data-soc-choice="${ch.id}" data-soc-act="${action.id}">
            <span>${ch.label}</span>
            <span class="chev">${pxIcon('chev', 12)}</span>
          </button>
        `).join('')}
      </div>
      <div class="soc-chat-actions">
        <button class="btn-sec" id="btn-soc-back-list">Kembali ke Daftar</button>
      </div>
    </div>
  `;
}

function renderInstantBubbleCardHtml(state, npc, res, juice) {
  if (!res) return '';
  const callName = getNpcCallName(state, npc);
  const isIntimate = res.action?.category === 'intim';
  return `
    <div class="soc-chat-stage ${isIntimate ? 'tone-intimate' : ''}">
      ${renderJuiceOverlayHtml(juice)}
      <div class="soc-chat-head">
        <span class="soc-chat-title">${res.action.label}</span>
        <button class="btn-sec" data-soc-repeat="${res.action.id}" data-soc-mode="instant" style="padding:3px 9px;font-size:11px;">Ulangi</button>
      </div>
      <div class="soc-chat-thread">
        <div class="soc-bubble-row right">
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">Kamu</div>
            <div class="soc-bubble right">${res.playerBubble}</div>
          </div>
        </div>
        <div class="soc-bubble-row left">
          <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">${callName}</div>
            <div class="soc-bubble left">${res.reaction}</div>
          </div>
        </div>
      </div>
      ${res.extraNote ? `<div class="soc-extra-note">${res.extraNote}</div>` : ''}
      ${renderStatBadgesHtml(res)}
      ${res.tierUp ? `<div class="soc-tierup-banner">Naik Tingkat Kedekatan: ${res.tierUp.from} menjadi ${res.tierUp.to}</div>` : ''}
      ${res.sahabatSlotFull ? `<div class="soc-auto-desc">Kedekatan sudah maksimal, namun slot Sahabat 2 dari 2 sedang penuh.</div>` : ''}
    </div>
  `;
}

export function renderNpcInteractionSectionHtml(state, npc, modal, flags) {
  ensureNpcInteractionFields(npc);
  const tier = getClosenessTierInfo(state, npc);
  const locBadge = getNpcLocationBadge(state, npc);
  const dim = getDiminishingReturnsInfo(npc);
  const categories = getAvailableSocialCategories(state, npc);
  const lastSummary = formatLastInteractionSummary(npc);
  const partnerLocks = getPartnerQuotaLockMap(state, npc);

  if (modal._openSocCat === undefined && categories.length > 0) {
    modal._openSocCat = categories[0].id;
  }

  const tierPillClass = tier.track === 'romantic'
    ? 'romantic'
    : tier.key === 'sahabat'
      ? 'sahabat'
      : '';

  const juice = modal._pendingJuice || null;
  const activeDialogAction = modal._activeDialogActionId
    ? getSocialInteractionById(modal._activeDialogActionId)
    : null;
  const completedDialogRes = modal._dialogCompletedResult || null;
  const instantRes = modal._instantBubbleResult || null;

  let mainBodyHtml = '';

  if (activeDialogAction && activeDialogAction.mode === 'mini_dialog') {
    // Mode fokus percakapan mini-dialog (pilihan atau hasil balasan 2 arah)
    mainBodyHtml = renderMiniDialogStageHtml(state, npc, modal, activeDialogAction, completedDialogRes, juice);
  } else {
    const cashNow = Number(state.finance?.cash || 0);
    const instantCardHtml = instantRes ? renderInstantBubbleCardHtml(state, npc, instantRes, juice) : '';
    const accordionHtml = `
      <div class="soc-acc-list">
        ${categories.map((cat) => {
          const isOpen = modal._openSocCat === cat.id;
          const subTxt = cat.discoverableTotal > 0
            ? `${cat.discoveredCount} dari ${cat.discoverableTotal} selera ditemukan`
            : `${cat.totalCount} aksi tersedia`;
          return `
            <div class="soc-acc-item ${isOpen ? 'open' : ''} ${cat.id === 'intim' ? 'cat-intimate' : ''}">
              <button class="soc-acc-head" data-soc-cat="${cat.id}" aria-expanded="${isOpen ? 'true' : 'false'}">
                <div class="soc-acc-left">
                  <span class="soc-cat-ico tone-${cat.visualTone}">${socialSvgIcon(cat.iconKey, 15)}</span>
                  <div>
                    <div class="soc-acc-name">
                      <span>${cat.label}</span>
                      ${cat.id === 'intim' ? '<span class="soc-mode-tag intimate">18+</span>' : ''}
                    </div>
                    <div class="soc-acc-sub">${subTxt}</div>
                  </div>
                </div>
                <div class="soc-acc-right">
                  <span class="soc-acc-chev">${socialSvgIcon('chev', 15)}</span>
                </div>
              </button>
              ${isOpen ? `
                <div class="soc-acc-body">
                  ${cat.items.map((it) => {
                    const mCost = Number(it.moneyCost || 0);
                    const notEnoughCash = mCost > 0 && cashNow < mCost;
                    const pLockItem = it.delegate?.id ? partnerLocks.get(it.delegate.id)
                      : it.delegate?.picker === 'partner_date_picker' ? partnerLocks.get('date_night')
                        : it.delegate?.picker === 'partner_joint_save_modal' ? partnerLocks.get('joint_save')
                          : it.delegate?.picker === 'partner_reunion_modal' ? partnerLocks.get('reunion_visit')
                            : it.delegate?.picker === 'partner_care_picker' ? partnerLocks.get('care_package')
                              : null;
                    const quotaLocked = Boolean(pLockItem?.locked);
                    const disabled = notEnoughCash || quotaLocked;
                    const lockHint = quotaLocked
                      ? (pLockItem.lockLabel || 'Kuota habis')
                      : notEnoughCash
                        ? 'Uang kurang'
                        : '';
                    const isDelegate = it.mode === 'delegate';
                    const rightBadge = isDelegate
                      ? (quotaLocked
                        ? `<span class="soc-taste-badge amber">${lockHint}</span>`
                        : `<span class="chev">${pxIcon('chev', 12)}</span>`)
                      : `<span class="soc-taste-badge ${it.tasteMeta.tone}">${it.tasteMeta.label}</span>`;
                    return `
                      <button class="soc-act-btn" data-soc-run="${it.id}" data-soc-mode="${it.mode}" ${disabled ? 'disabled' : ''}>
                        <div class="soc-act-main">
                          <div class="soc-act-label">
                            <span>${it.label}</span>
                            ${it.mode === 'mini_dialog' ? '<span class="soc-mode-tag">Dialog</span>' : ''}
                          </div>
                          ${(mCost > 0 || lockHint) ? `
                            <div class="soc-act-meta">
                              ${mCost > 0 ? `<span>${rp(mCost)}</span>` : ''}
                              ${lockHint && !isDelegate ? `<span>${mCost > 0 ? '· ' : ''}${lockHint}</span>` : ''}
                            </div>
                          ` : ''}
                        </div>
                        ${rightBadge}
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
    mainBodyHtml = `${instantCardHtml}${accordionHtml}`;
  }

  const autoMode = npc.autoMaintain || 'mati';
  const autoMeta = AUTO_MAINTAIN_MODES[autoMode] || AUTO_MAINTAIN_MODES.mati;

  return `
    ${npc.group === 'partner' ? renderPartnerProfileSection(state, npc) : ''}
    <div class="soc-panel">
      <div class="soc-summary-card ${juice?.tierUp ? 'soc-tier-celebrate' : ''}">
        <div class="soc-summary-top">
          <div class="soc-tier-group">
            <span class="soc-tier-pill ${tierPillClass}">${tier.label}</span>
            <span class="soc-loc-badge ${locBadge.tone}">${locBadge.label}</span>
          </div>
          <span class="soc-pace-chip ${dim.tier}">${dim.label}</span>
        </div>
        <div class="soc-progress-row">
          <div class="soc-progress-track">
            <div class="soc-progress-fill" style="width:${npc.closeness}%;background:${barColor(npc.closeness)};"></div>
          </div>
          <span class="soc-progress-num">${npc.closeness}%</span>
        </div>
        <div class="soc-meta-line">
          <span>${tier.nextLabel ? `Target berikut: ${tier.nextLabel} (${tier.nextTarget}%)` : (tier.sahabatSlotFull ? 'Slot Sahabat 2 dari 2 penuh' : 'Tingkat kedekatan puncak')}</span>
          <span>Percaya ${npc.trust ?? 60}% · Hormat ${npc.respect ?? 60}%</span>
        </div>
        <div class="soc-last-line">Terakhir: ${lastSummary}</div>
      </div>

      ${mainBodyHtml}

      <div class="soc-auto-card">
        <div class="soc-auto-head">
          <span class="soc-auto-title">${socialSvgIcon('auto', 14)} <span>Jaga Relasi Otomatis</span></span>
          <span class="tag-pill ${autoMode === 'mati' ? '' : 'cyan'}">${autoMeta.label}</span>
        </div>
        <div class="seg-row">
          <button class="seg-btn ${autoMode === 'mati' ? 'active' : ''}" data-soc-auto="mati">Mati</button>
          <button class="seg-btn ${autoMode === 'santai' ? 'active' : ''}" data-soc-auto="santai">Santai</button>
          <button class="seg-btn ${autoMode === 'hangat' ? 'active' : ''}" data-soc-auto="hangat">Hangat</button>
        </div>
        <div class="soc-auto-desc">${autoMeta.desc}</div>
      </div>

      ${renderPermanentStatusCardHtml(state, npc, flags)}
    </div>
  `;
}

function executeDelegatedAction(state, npc, modal, action, ctx) {
  const del = action?.delegate;
  if (!del) return;
  if (del.kind === 'picker') {
    ctx.openModal({
      type: del.picker,
      npcId: npc.id,
      npcName: getNpcCallName(state, npc),
      npcGroup: npc.group,
      _backModal: { type: 'profile_npc', npcId: npc.id, _backModal: modal._backModal || null }
    });
    return;
  }
  const snap = snapshotMetrics(state, npc.id);
  if (del.kind === 'partner_local') {
    const res = runPartnerLocalAction(state, npc.id, del.id);
    ctx.showActionOutcome(res, snap);
    return;
  }
  if (del.kind === 'partner_ldr') {
    const res = runPartnerLdrAction(state, npc.id, del.id);
    ctx.showActionOutcome(res, snap);
    return;
  }
  if (del.kind === 'role') {
    const res = performRoleRelAction(state, npc.id, del.id);
    ctx.showActionOutcome(res, snap);
    return;
  }
  if (del.kind === 'teen_jealousy') {
    const res = triggerTeenJealousyDrama(state, npc.id);
    ctx.showActionOutcome(res, snap);
  }
}

export function bindNpcInteractionEvents(root, state, npc, modal, ctx, rerenderModal) {
  // Gambar avatar mini NPC pada setiap gelembung kiri
  root.querySelectorAll('.soc-chat-av-cv').forEach((cv) => {
    try {
      drawPixelAvatar(cv, npc);
    } catch (_) {
      // Aman di lingkungan uji non-canvas
    }
  });

  // Hapus animasi partikel sekali pakai setelah selesai
  if (modal._pendingJuice) {
    setTimeout(() => {
      modal._pendingJuice = null;
    }, 560);
  }

  // Toggle akordeon 9 kategori
  root.querySelectorAll('[data-soc-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = btn.dataset.socCat;
      modal._openSocCat = modal._openSocCat === catId ? null : catId;
      rerenderModal();
    });
  });

  // Eksekusi aksi dari dalam akordeon (instant, mini_dialog, atau delegate aksi lama)
  const triggerAction = (actionId, mode) => {
    const action = getSocialInteractionById(actionId);
    if (!action) return;
    if (mode === 'delegate' || action.mode === 'delegate') {
      executeDelegatedAction(state, npc, modal, action, ctx);
      return;
    }
    if (mode === 'mini_dialog' || action.mode === 'mini_dialog') {
      modal._activeDialogActionId = actionId;
      modal._dialogCompletedResult = null;
      rerenderModal();
      return;
    }
    const res = performInstantSocialInteraction(state, npc.id, actionId);
    if (!res.ok) {
      ctx.toast(res.msg || 'Interaksi tidak dapat dijalankan.');
      return;
    }
    modal._instantBubbleResult = res;
    modal._pendingJuice = {
      delta: res.delta,
      visualTone: res.action.visualTone,
      tierUp: Boolean(res.tierUp)
    };
    if (res.tierUp) playStamp();
    else if (res.delta >= 2) playGood();
    else if (res.delta < 0) playBad();
    ctx.save();
    rerenderModal();
  };

  root.querySelectorAll('[data-soc-run]').forEach((btn) => {
    btn.addEventListener('click', () => triggerAction(btn.dataset.socRun, btn.dataset.socMode));
  });

  // Tombol Ulangi pada instant maupun mini_dialog
  root.querySelectorAll('[data-soc-repeat]').forEach((btn) => {
    btn.addEventListener('click', () => triggerAction(btn.dataset.socRepeat, btn.dataset.socMode));
  });

  // Pilihan balasan pada mini_dialog 3 pilihan
  root.querySelectorAll('[data-soc-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const actionId = btn.dataset.socAct;
      const choiceId = btn.dataset.socChoice;
      const res = resolveMiniDialogSocialInteraction(state, npc.id, actionId, choiceId);
      if (!res.ok) {
        ctx.toast(res.msg || 'Dialog tidak dapat diselesaikan.');
        modal._activeDialogActionId = null;
        modal._dialogCompletedResult = null;
        rerenderModal();
        return;
      }
      modal._activeDialogActionId = actionId;
      modal._dialogCompletedResult = res;
      modal._pendingJuice = {
        delta: res.delta,
        visualTone: res.action.visualTone,
        tierUp: Boolean(res.tierUp)
      };
      if (res.tierUp) playStamp();
      else if (res.delta >= 2) playGood();
      else if (res.delta < 0) playBad();
      ctx.save();
      rerenderModal();
    });
  });

  // Tombol Kembali ke Daftar
  root.querySelector('#btn-soc-back-list')?.addEventListener('click', () => {
    modal._activeDialogActionId = null;
    modal._dialogCompletedResult = null;
    rerenderModal();
  });

  // Sakelar Jaga Relasi Otomatis
  root.querySelectorAll('[data-soc-auto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = setNpcAutoMaintain(state, npc.id, btn.dataset.socAuto);
      if (res.ok) {
        ctx.save();
        ctx.toast(res.msg);
        rerenderModal();
      }
    });
  });
}

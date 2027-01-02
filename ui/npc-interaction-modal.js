// Antarmuka Interaksi Relasi NPC — Kartu Identitas Hidup, Kado Inventaris, Kenangan Bersama, Chat Bubble 2 Arah & Inline Toast
import { eraCost, rp, getCity } from '../data/eras.js?v=v45';
import { getSocialInteractionById } from '../data/social-interactions-core.js?v=v45';
import {
  AUTO_MAINTAIN_MODES,
  ensureNpcInteractionFields,
  formatLastInteractionSummary,
  getAvailableSocialCategories,
  getClosenessTierInfo,
  getDiminishingReturnsInfo,
  getNpcContextMode,
  getNpcLocationBadge,
  hasSharedChildWithNpc,
  performInstantSocialInteraction,
  resolveMiniDialogSocialInteraction,
  setNpcAutoMaintain
} from '../engine/social-interaction-engine.js?v=v45';
import { getLiquidFunds } from '../engine/finance-engine.js?v=v45';
import { currentYear, getNpcCallName, getQuotaCount, snapshotMetrics, isInPrison } from '../engine/rules.js?v=v45';
import {
  getPartnerActionMenu,
  getPartnerLocationStatus,
  isSameLocationWithNpc,
  runPartnerLdrAction,
  runPartnerLocalAction,
  triggerTeenJealousyDrama
} from '../engine/partner-engine.js?v=v45';
import {
  performRoleRelAction,
  evaluateSmartGiftMatch,
  ensureNpcSocialFields
} from '../engine/relationship-engine.js?v=v45';
import { giftPossessionToNpc } from '../engine/assets-shop-engine.js?v=v45';
import { renderPartnerProfileSection } from './partner-modals.js?v=v45';
import { drawPixelAvatar } from './pixel-avatar.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { playGood, playBad, playStamp } from './sound-engine.js?v=v45';
import { esc } from './ui-config.js?v=v45';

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
    case 'book':
      return `<svg ${s}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    case 'chev':
      return `<svg ${s}><polyline points="6 9 12 15 18 9"/></svg>`;
    default:
      return `<svg ${s}><circle cx="12" cy="12" r="8"/></svg>`;
  }
}

function capFirst(str) {
  const s = String(str || '').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '-';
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

function resolveNpcDomicileInfo(state, npc) {
  const sameLoc = isSameLocationWithNpc(state, npc);
  const npcCountry = npc.country || 'Indonesia';
  let label = '';
  if (npcCountry !== 'Indonesia') {
    const abCity = npc.abroadCity || npc.cityName || '';
    label = abCity && abCity.toLowerCase() !== npcCountry.toLowerCase()
      ? `${abCity}, ${npcCountry}`
      : npcCountry;
  } else {
    const fallbackCityId = npc.cityId || state.char?.cityId || 'jakarta';
    const cityName = npc.cityName || getCity(fallbackCityId)?.name || 'Indonesia';
    label = `${cityName}, Indonesia`;
  }
  return {
    sameLoc,
    label,
    badgeText: sameLoc ? 'Satu Kota' : 'LDR / Beda Kota',
    badgeClass: sameLoc ? 'is-local' : 'is-ldr'
  };
}

export function renderPetInteractionSectionHtml(state, npc) {
  const year = currentYear(state);
  const vetCost = eraCost(250_000, year);
  const contestCost = eraCost(150_000, year);
  const qPet = state.quotas?.pet || {};
  const feedUsed = getQuotaCount(qPet, `${npc.id}:feed`);
  const walkUsed = getQuotaCount(qPet, `${npc.id}:walk`);
  const vetUsed = getQuotaCount(qPet, `${npc.id}:vet`);
  const contestUsed = getQuotaCount(qPet, `${npc.id}:contest`);
  const closeness = Math.max(0, Math.min(100, Math.round(Number(npc.closeness ?? 60))));
  const species = npc.petSpecies || npc.role || 'Hewan Peliharaan';
  const sick = Boolean(npc.illness);

  return `
    <div class="npc-id-card" style="margin-bottom:10px;">
      <div class="npc-id-grid">
        <div class="npc-id-cell">
          <div class="npc-id-k">Jenis Peliharaan</div>
          <div class="npc-id-v">🐾 ${esc(species)}</div>
        </div>
        <div class="npc-id-cell">
          <div class="npc-id-k">Kondisi Kesehatan</div>
          <div class="npc-id-v" style="color:${sick ? 'var(--red)' : 'var(--green)'};">${sick ? `Sakit (${esc(npc.illness)})` : 'Sehat & Ceria'}</div>
        </div>
      </div>
      <div style="margin-top:8px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
          <span>Ikatan &amp; Kasih Sayang</span>
          <strong>${closeness}%</strong>
        </div>
        <div style="height:6px;border-radius:99px;background:rgba(100,116,139,0.2);overflow:hidden;">
          <div style="height:100%;width:${closeness}%;background:${barColor(closeness)};"></div>
        </div>
      </div>
    </div>
    <div class="choice-stack">
      <button type="button" class="choice-btn ${feedUsed >= 2 ? 'locked' : ''}" data-roleact="pet_feed_pet" ${feedUsed >= 2 ? 'disabled' : ''}>
        <div class="choice-btn-row">
          <span><strong>🥣 Beri Makan &amp; Elus</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">+Bahagia, −Stres, +Kedekatan</div></span>
          <span class="tag-pill ${feedUsed >= 2 ? '' : 'mint'}">${feedUsed}/2</span>
        </div>
      </button>
      <button type="button" class="choice-btn ${walkUsed >= 2 ? 'locked' : ''}" data-roleact="pet_walk_play" ${walkUsed >= 2 ? 'disabled' : ''}>
        <div class="choice-btn-row">
          <span><strong>🎾 Ajak Jalan / Main</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">+Kesehatan, +Bahagia, +Kedekatan</div></span>
          <span class="tag-pill ${walkUsed >= 2 ? '' : 'mint'}">${walkUsed}/2</span>
        </div>
      </button>
      <button type="button" class="choice-btn ${vetUsed >= 2 ? 'locked' : ''}" data-roleact="pet_vet" ${vetUsed >= 2 ? 'disabled' : ''}>
        <div class="choice-btn-row">
          <span><strong>🩺 Bawa ke Dokter Hewan</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${sick ? `Sembuhkan ${esc(npc.illness)} segera!` : 'Cek kesehatan rutin & vitamin'}</div></span>
          <span class="tag-pill ${sick ? 'red' : 'amber'}">${vetUsed >= 2 ? '2/2' : rp(vetCost)}</span>
        </div>
      </button>
      <button type="button" class="choice-btn ${contestUsed >= 1 || sick ? 'locked' : ''}" data-roleact="pet_contest" ${contestUsed >= 1 || sick ? 'disabled' : ''}>
        <div class="choice-btn-row">
          <span><strong>🏆 Ikutkan Kontes Hewan</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Peluang menang piala, hadiah tunai &amp; kebanggaan</div></span>
          <span class="tag-pill ${contestUsed >= 1 || sick ? '' : 'mint'}">${sick ? 'Sedang Sakit' : contestUsed >= 1 ? '1/1' : rp(contestCost)}</span>
        </div>
      </button>
      <button type="button" class="choice-btn" data-roleact="pet_bathe">
        <div class="choice-btn-row">
          <span><strong>🫧 Mandikan &amp; Grooming</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Jaga bulu/sayap tetap bersih &amp; wangi</div></span>
          <span class="tag-pill">Gratis</span>
        </div>
      </button>
      <button type="button" class="choice-btn" data-roleact="pet_release" style="border-color:rgba(220,38,38,0.35);color:var(--red);">
        <div class="choice-btn-row">
          <span><strong>Lepaskan Peliharaan</strong></span>
          <span class="tag-pill red">Permanen</span>
        </div>
      </button>
    </div>
  `;
}

export function getNpcContextPhaseBadge(state, npc) {
  if (!npc || !npc.alive || npc.group === 'pets' || npc.petSpecies) return null;
  const mode = getNpcContextMode(state, npc);
  const age = Math.max(0, Number(npc.age || 0));
  if (mode === 'baby') {
    return {
      mode,
      label: `Bayi · ${age} th`,
      tone: 'mint',
      note: 'Interaksi khusus perawatan & ikatan hangat bayi'
    };
  }
  if (mode === 'toddler') {
    return {
      mode,
      label: `Balita · ${age} th`,
      tone: 'cyan',
      note: 'Dunia bermain, dongeng & tumbuh kembang balita'
    };
  }
  if (mode === 'ex') {
    if (npc.blocked) {
      return {
        mode,
        label: 'Mantan · Diblokir',
        tone: 'red',
        note: 'Kontak sedang diblokir · buka blokir untuk mulai berkomunikasi lagi'
      };
    }
    if (hasSharedChildWithNpc(state, npc)) {
      return {
        mode,
        label: 'Mantan · Co-Parenting',
        tone: 'amber',
        note: 'Kalian punya anak bersama · jalur komunikasi & nafkah anak tersedia'
      };
    }
    return {
      mode,
      label: 'Mantan',
      tone: '',
      note: 'Dinamika mantan pasangan'
    };
  }
  return null;
}

function resolveNpcFamilyStatusText(state, npc) {
  if (npc.group === 'exes') {
    if (npc.blocked) return 'Mantan · Kontak Diblokir';
    if (hasSharedChildWithNpc(state, npc)) return 'Mantan · Co-Parenting';
    return npc.role || 'Mantan';
  }
  if (npc.npcMarried || npc.married) {
    return npc.spouseName ? `Menikah dengan ${npc.spouseName}` : 'Sudah Menikah';
  }
  if (npc.group === 'partner') {
    if (npc.role === 'Suami' || npc.role === 'Istri') {
      return `Menikah denganmu (${npc.role})`;
    }
    return `${npc.role || 'Pasangan'} bersamamu`;
  }
  if (npc.group === 'parents') {
    const otherParent = (state.npcs || []).find((p) => p && p.group === 'parents' && p.id !== npc.id && p.alive);
    if (otherParent && state.char?.familyDynamic !== 'cerai') {
      return `Orang Tua · Menikah dengan ${otherParent.name}`;
    }
    return `Orang Tua (${npc.role || 'Keluarga'})`;
  }
  if (npc.group === 'children' || npc.group === 'step_children') {
    return npc.otherParentName ? `${npc.role || 'Anak'} · Bersama ${npc.otherParentName}` : (npc.role || 'Anak');
  }
  if (npc.group === 'grandchildren') {
    return 'Cucu Tercinta';
  }
  if (npc.isBestFriend) return 'Sahabat Dekat';
  if (npc.isEnemy) return 'Bermusuhan';
  return npc.role || 'Kenalan';
}

export function renderNpcIdentityCardHtml(state, npc) {
  ensureNpcSocialFields(state, npc);
  const ctxMode = getNpcContextMode(state, npc);
  const phaseBadge = getNpcContextPhaseBadge(state, npc);
  const jobFallback = ctxMode === 'baby' ? 'Bayi' : ctxMode === 'toddler' ? 'Balita' : 'Warga';
  const jobBase = (!npc.job || (npc.job === 'Warga' && (ctxMode === 'baby' || ctxMode === 'toddler')))
    ? jobFallback
    : npc.job;
  const showSalary = Boolean(
    ctxMode !== 'baby' && ctxMode !== 'toddler'
    && (npc.financeShared || npc.group === 'partner' || npc.group === 'parents')
    && Number(npc.monthlySalary || 0) > 0
  );
  const jobDisplay = showSalary ? `${jobBase} · ~${rp(npc.monthlySalary)}/bln` : jobBase;
  const dom = resolveNpcDomicileInfo(state, npc);
  const familyStatus = resolveNpcFamilyStatusText(state, npc);
  const traitText = capFirst(npc.trait || 'Biasa');
  const moodText = capFirst(npc.mood || 'Tenang');
  const moodTone = npc.mood === 'senang' || npc.mood === 'bangga'
    ? 'mint'
    : npc.mood === 'sensitif'
      ? 'red'
      : npc.mood === 'lelah' || npc.mood === 'cemas'
        ? 'amber'
        : 'cyan';

  return `
    <div class="npc-id-card" id="npc-identity-card">
      ${phaseBadge ? `
        <div class="npc-phase-banner tone-${esc(phaseBadge.tone || 'neutral')}">
          <span class="tag-pill ${esc(phaseBadge.tone)}">${esc(phaseBadge.label)}</span>
          <span class="npc-phase-note">${esc(phaseBadge.note)}</span>
        </div>
      ` : ''}
      <div class="npc-id-grid">
        <div class="npc-id-cell">
          <div class="npc-id-k">${ctxMode === 'baby' || ctxMode === 'toddler' ? 'Fase Tumbuh' : 'Pekerjaan'}</div>
          <div class="npc-id-v">${esc(jobDisplay)}</div>
        </div>
        <div class="npc-id-cell">
          <div class="npc-id-k">Domisili</div>
          <div class="npc-id-v npc-id-dom-row">
            <span class="npc-id-dom-txt">${esc(dom.label)}</span>
            <span class="npc-id-badge ${dom.badgeClass}">${esc(dom.badgeText)}</span>
          </div>
        </div>
        <div class="npc-id-cell">
          <div class="npc-id-k">Status Keluarga</div>
          <div class="npc-id-v">${esc(familyStatus)}</div>
        </div>
        <div class="npc-id-cell">
          <div class="npc-id-k">Sifat &amp; Mood</div>
          <div class="npc-id-v npc-id-pills">
            <span class="tag-pill">${esc(traitText)}</span>
            <span class="tag-pill ${moodTone}">${esc(moodText)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function getGiftablePossessions(state, npc) {
  const fin = state?.finance;
  if (!fin || !Array.isArray(fin.possessions) || fin.possessions.length === 0) return [];
  const activeLoans = Array.isArray(fin.loans) ? fin.loans : [];
  return fin.possessions
    .filter((item) => item && !activeLoans.some((l) => l.linkedAssetId === item.id && (l.amount || 0) > 0))
    .map((item) => ({
      item,
      smart: evaluateSmartGiftMatch(npc, item)
    }))
    .sort((a, b) => Number(b.smart.matched) - Number(a.smart.matched) || (b.item.value || 0) - (a.item.value || 0));
}

function renderInventoryQuickGiftHtml(state, npc, modal) {
  if (isInPrison(state) || !npc?.alive || npc.blocked || Number(npc.age ?? 0) <= 5) return '';
  const giftables = getGiftablePossessions(state, npc);
  if (giftables.length === 0) return '';
  const isOpen = modal._invGiftOpen === true;
  const matchCount = giftables.filter((g) => g.smart.matched).length;

  return `
    <div class="npc-quick-gift-card ${isOpen ? 'open' : ''}">
      <button type="button" class="npc-quick-gift-head" id="btn-npc-inv-gift-toggle" aria-expanded="${isOpen ? 'true' : 'false'}">
        <div class="soc-acc-left">
          <span class="soc-cat-ico tone-gift">${socialSvgIcon('gift', 15)}</span>
          <div>
            <div class="soc-acc-name">
              <span>Beri Kado dari Barangku</span>
              ${matchCount > 0 ? `<span class="soc-taste-badge mint">${matchCount} Cocok Sifat!</span>` : ''}
            </div>
            <div class="soc-acc-sub">${giftables.length} barang inventaris siap dihadiahkan</div>
          </div>
        </div>
        <span class="soc-acc-chev">${socialSvgIcon('chev', 15)}</span>
      </button>
      ${isOpen ? `
        <div class="npc-quick-gift-list">
          ${giftables.slice(0, 6).map(({ item, smart }) => `
            <button type="button" class="npc-inv-gift-item" data-inv-gift="${esc(item.id)}">
              <div class="npc-inv-gift-main">
                <div class="npc-inv-gift-name">${esc(item.name)}</div>
                <div class="npc-inv-gift-meta">${esc(rp(item.value || 0))}${item.category ? ` · ${esc(capFirst(item.category))}` : ''}</div>
              </div>
              <div class="npc-inv-gift-tags">
                ${smart.matched ? '<span class="soc-taste-badge mint">Cocok Sifat!</span>' : ''}
                ${item.isFake ? '<span class="soc-taste-badge amber">KW</span>' : ''}
                <span class="npc-inv-gift-cta">Beri</span>
              </div>
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderNpcMemoriesSectionHtml(npc, modal) {
  const mems = Array.isArray(npc?.memories) ? npc.memories.slice(0, 6) : [];
  const isOpen = modal._openMemories !== undefined ? Boolean(modal._openMemories) : mems.length > 0;
  return `
    <div class="npc-mem-card ${isOpen ? 'open' : ''}">
      <button type="button" class="npc-mem-head" id="btn-npc-mem-toggle" aria-expanded="${isOpen ? 'true' : 'false'}">
        <div class="soc-acc-left">
          <span class="soc-cat-ico tone-warm">${socialSvgIcon('book', 14)}</span>
          <div>
            <div class="soc-acc-name"><span>Kenangan Bersama</span></div>
            <div class="soc-acc-sub">${mems.length > 0 ? `${mems.length} momen terbaru terekam` : 'Belum ada kenangan tercatat'}</div>
          </div>
        </div>
        <span class="soc-acc-chev">${socialSvgIcon('chev', 15)}</span>
      </button>
      ${isOpen ? `
        <div class="npc-mem-body">
          ${mems.length > 0 ? `
            <ul class="npc-mem-list">
              ${mems.map((m) => `<li>${esc(m)}</li>`).join('')}
            </ul>
          ` : `<div class="npc-mem-empty">Ajak mengobrol, beraktivitas, atau beri kado untuk mulai menorehkan kenangan bersama.</div>`}
        </div>
      ` : ''}
    </div>
  `;
}

function renderStatBadgesHtml(res) {
  const parts = [];
  if (res.tasteMeta) {
    parts.push(`<span class="soc-taste-badge ${esc(res.tasteMeta.tone)}">${res.firstDiscovery ? 'Selera Baru: ' : ''}${esc(res.tasteMeta.label)}</span>`);
  }
  for (const b of res.statBadges || []) {
    const sign = b.delta > 0 ? `+${b.delta}` : `${b.delta}`;
    const isGood = b.goodWhenPos ? b.delta > 0 : b.delta < 0;
    const cls = isGood ? 'good' : 'bad';
    parts.push(`<span class="soc-delta-pill ${cls}">${esc(b.label)} ${esc(sign)}</span>`);
  }
  return parts.length ? `<div class="soc-stat-badges">${parts.join('')}</div>` : '';
}

function renderJuiceOverlayHtml(juice) {
  if (!juice) return '';
  const sign = juice.delta > 0 ? `+${juice.delta}` : `${juice.delta}`;
  const cls = juice.delta > 0 ? 'pos' : juice.delta < 0 ? 'neg' : 'neu';
  const sparkTone = `tone-${esc(juice.visualTone || 'warm')}`;
  return `
    <div class="soc-juice-layer" id="soc-juice-layer">
      <span class="soc-float-delta ${cls}">${esc(sign)}</span>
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

function formatSocialInlineToast(actionLabel, res) {
  const parts = [];
  if (typeof res?.delta === 'number' && res.delta !== 0) {
    parts.push(`Kedekatan ${res.delta > 0 ? '+' : ''}${res.delta}`);
  }
  for (const b of (res?.statBadges || []).slice(0, 2)) {
    if (!b || !b.delta) continue;
    parts.push(`${b.label} ${b.delta > 0 ? '+' : ''}${b.delta}`);
  }
  const detail = parts.length ? parts.join(' · ') : 'Tersapa hangat';
  return `${actionLabel}: ${detail}`;
}

const ROUTINE_INLINE_DELEGATE_IDS = new Set([
  'video_call', 'watch_party', 'deep_talk', 'apologize', 'ex_reconnect'
]);

/**
 * Kartu ringkas Perubahan Status Permanen (paling bawah modal).
 * Tidak ada lagi aksi rutin duplikat — hanya tombol transisi status relevan saat ini.
 */
function renderPermanentStatusCardHtml(state, npc, flags = {}) {
  const { inRelasi = false, canBefriend = false, canAskOut = false } = flags || {};
  const ctxMode = getNpcContextMode(state, npc);
  if (ctxMode === 'ex') return '';
  if (ctxMode === 'baby' || ctxMode === 'toddler') {
    if (npc.group === 'children' && npc.isOutOfWedlock && !npc.acknowledged) {
      return `
        <div class="soc-status-card">
          <div class="soc-status-label">Status Hukum Anak</div>
          <div class="soc-status-strip">
            <button class="soc-status-btn primary" data-roleact="child_acknowledge">Akui Anak Secara Hukum</button>
          </div>
        </div>
      `;
    }
    return '';
  }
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
  if (canAskOut && npcAge >= 13) {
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
          <span class="soc-chat-title">${esc(action.label)}</span>
          <span class="soc-mode-tag ${isIntimate ? 'intimate' : ''}">${isIntimate ? 'Intim 18+' : 'Percakapan'}</span>
        </div>
        <div class="soc-chat-thread">
          <div class="soc-bubble-row left">
            <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">${esc(callName)}</div>
              <div class="soc-bubble left">${esc(completedRes.npcPrompt || promptTxt)}</div>
            </div>
          </div>
          <div class="soc-bubble-row right">
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">Kamu</div>
              <div class="soc-bubble right">${esc(completedRes.playerBubble)}</div>
            </div>
          </div>
          <div class="soc-bubble-row left">
            <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
            <div class="soc-bubble-col">
              <div class="soc-bubble-sender">${esc(callName)}</div>
              <div class="soc-bubble left">${esc(completedRes.reaction)}</div>
            </div>
          </div>
        </div>
        ${completedRes.extraNote ? `<div class="soc-extra-note ${extraTone}">${esc(completedRes.extraNote)}</div>` : ''}
        ${renderStatBadgesHtml(completedRes)}
        ${completedRes.tierUp ? `<div class="soc-tierup-banner">Naik Tingkat Kedekatan: ${esc(completedRes.tierUp.from)} menjadi ${esc(completedRes.tierUp.to)}</div>` : ''}
        ${completedRes.sahabatSlotFull ? `<div class="soc-auto-desc">Kedekatan sudah maksimal, namun slot Sahabat 2 dari 2 sedang penuh.</div>` : ''}
        <div class="soc-chat-actions">
          <button class="btn-sec" data-soc-repeat="${esc(action.id)}" data-soc-mode="mini_dialog">Ulangi</button>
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
        <span class="soc-chat-title">${esc(action.label)}${action.moneyCost ? ` · ${esc(rp(action.moneyCost))}` : ''}</span>
        <span class="soc-mode-tag ${isIntimate ? 'intimate' : ''}">${isIntimate ? 'Intim 18+' : 'Pilih Balasan'}</span>
      </div>
      <div class="soc-chat-thread">
        <div class="soc-bubble-row left">
          <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">${esc(callName)}</div>
            <div class="soc-bubble left">${esc(promptTxt)}</div>
          </div>
        </div>
      </div>
      <div class="soc-choice-list">
        ${choices.map((ch) => `
          <button class="soc-choice-card" data-soc-choice="${esc(ch.id)}" data-soc-act="${esc(action.id)}">
            <span>${esc(ch.label)}</span>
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
        <span class="soc-chat-title">${esc(res.action.label)}</span>
        <button class="btn-sec" data-soc-repeat="${esc(res.action.id)}" data-soc-mode="instant" style="padding:3px 9px;font-size:11px;">Ulangi</button>
      </div>
      <div class="soc-chat-thread">
        <div class="soc-bubble-row right">
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">Kamu</div>
            <div class="soc-bubble right">${esc(res.playerBubble)}</div>
          </div>
        </div>
        <div class="soc-bubble-row left">
          <div class="soc-chat-av"><canvas class="soc-chat-av-cv"></canvas></div>
          <div class="soc-bubble-col">
            <div class="soc-bubble-sender">${esc(callName)}</div>
            <div class="soc-bubble left">${esc(res.reaction)}</div>
          </div>
        </div>
      </div>
      ${res.extraNote ? `<div class="soc-extra-note">${esc(res.extraNote)}</div>` : ''}
      ${renderStatBadgesHtml(res)}
      ${res.tierUp ? `<div class="soc-tierup-banner">Naik Tingkat Kedekatan: ${esc(res.tierUp.from)} menjadi ${esc(res.tierUp.to)}</div>` : ''}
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

  const catHasCurrent = modal._openSocCat && categories.some((c) => c.id === modal._openSocCat);
  if ((modal._openSocCat === undefined || (modal._openSocCat !== null && !catHasCurrent)) && categories.length > 0) {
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
    mainBodyHtml = renderMiniDialogStageHtml(state, npc, modal, activeDialogAction, completedDialogRes, juice);
  } else {
    const cashNow = Number(state.finance?.cash || 0);
    const liquidNow = getLiquidFunds(state).total;
    const instantCardHtml = instantRes ? renderInstantBubbleCardHtml(state, npc, instantRes, juice) : '';
    const giftFeedbackHtml = modal._lastGiftNote
      ? `<div class="soc-extra-note ${modal._lastGiftTone === 'bad' ? '' : 'good'}">${esc(modal._lastGiftNote)}</div>`
      : '';
    const accordionHtml = `
      <div class="soc-acc-list">
        ${categories.map((cat) => {
          const isOpen = modal._openSocCat === cat.id;
          const isContextCat = cat.id === 'asuh_bayi' || cat.id === 'asuh_balita' || cat.id === 'mantan';
          const subTxt = isContextCat
            ? (cat.subtitle || `${cat.totalCount} aksi tersedia`)
            : cat.discoverableTotal > 0
              ? `${cat.discoveredCount} dari ${cat.discoverableTotal} selera ditemukan`
              : `${cat.totalCount} aksi tersedia`;
          let renderedCoParentHeader = false;
          const itemsHtml = cat.items.map((it) => {
            let sectionBanner = '';
            if (it.subSection === 'coparenting' && !renderedCoParentHeader) {
              renderedCoParentHeader = true;
              sectionBanner = `<div class="soc-subsec-title">Co-Parenting · Anak Bersama</div>`;
            }
            const mCost = Number(it.effectiveCost ?? it.moneyCost ?? 0);
            const availFunds = it.useLiquidMoney ? liquidNow : cashNow;
            const notEnoughCash = mCost > 0 && availFunds < mCost;
            const pLockItem = it.delegate?.id ? partnerLocks.get(it.delegate.id)
              : it.delegate?.picker === 'partner_date_picker' ? partnerLocks.get('date_night')
                : it.delegate?.picker === 'partner_joint_save_modal' ? partnerLocks.get('joint_save')
                  : it.delegate?.picker === 'partner_reunion_modal' ? partnerLocks.get('reunion_visit')
                    : it.delegate?.picker === 'partner_care_picker' ? partnerLocks.get('care_package')
                      : null;
            const quotaLocked = Boolean(pLockItem?.locked) || Boolean(it.quotaDone);
            const disabled = notEnoughCash || quotaLocked;
            const lockHint = it.quotaDone
              ? 'Sudah tahun ini'
              : pLockItem?.locked
                ? (pLockItem.lockLabel || 'Kuota habis')
                : notEnoughCash
                  ? (it.useLiquidMoney ? 'Dana tunai/bank kurang' : 'Uang kurang')
                  : '';
            const isDelegate = it.mode === 'delegate';
            let rightBadge = '';
            if (isDelegate) {
              rightBadge = quotaLocked
                ? `<span class="soc-taste-badge amber">${esc(lockHint)}</span>`
                : `<span class="chev">${pxIcon('chev', 12)}</span>`;
            } else if (it.quotaDone) {
              rightBadge = `<span class="soc-taste-badge amber">Sudah th ini</span>`;
            } else if (it.id === 'ex_blokir') {
              rightBadge = `<span class="soc-taste-badge ${npc.blocked ? 'mint' : 'red'}">${npc.blocked ? 'Buka' : 'Blokir'}</span>`;
            } else {
              rightBadge = `<span class="soc-taste-badge ${esc(it.tasteMeta.tone)}">${esc(it.tasteMeta.label)}</span>`;
            }
            return `${sectionBanner}
              <button class="soc-act-btn" data-soc-run="${esc(it.id)}" data-soc-mode="${esc(it.mode)}" ${disabled ? 'disabled' : ''}>
                <div class="soc-act-main">
                  <div class="soc-act-label">
                    <span>${esc(it.label)}</span>
                    ${it.mode === 'mini_dialog' ? '<span class="soc-mode-tag">Dialog</span>' : ''}
                    ${it.oncePerYear ? '<span class="soc-mode-tag">1x/Th</span>' : ''}
                  </div>
                  ${(mCost > 0 || lockHint) ? `
                    <div class="soc-act-meta">
                      ${mCost > 0 ? `<span>${esc(rp(mCost))}</span>` : ''}
                      ${lockHint && !isDelegate ? `<span>${mCost > 0 ? '· ' : ''}${esc(lockHint)}</span>` : ''}
                    </div>
                  ` : ''}
                </div>
                ${rightBadge}
              </button>
            `;
          }).join('');
          return `
            <div class="soc-acc-item ${isOpen ? 'open' : ''} ${cat.id === 'intim' ? 'cat-intimate' : ''}">
              <button class="soc-acc-head" data-soc-cat="${esc(cat.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                <div class="soc-acc-left">
                  <span class="soc-cat-ico tone-${esc(cat.visualTone)}">${socialSvgIcon(cat.iconKey, 15)}</span>
                  <div>
                    <div class="soc-acc-name">
                      <span>${esc(cat.label)}</span>
                      ${cat.id === 'intim' ? '<span class="soc-mode-tag intimate">18+</span>' : ''}
                    </div>
                    <div class="soc-acc-sub">${esc(subTxt)}</div>
                  </div>
                </div>
                <div class="soc-acc-right">
                  <span class="soc-acc-chev">${socialSvgIcon('chev', 15)}</span>
                </div>
              </button>
              ${isOpen ? `
                <div class="soc-acc-body">
                  ${itemsHtml}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
    mainBodyHtml = `${giftFeedbackHtml}${instantCardHtml}${accordionHtml}`;
  }

  const autoMode = npc.autoMaintain || 'mati';
  const autoMeta = AUTO_MAINTAIN_MODES[autoMode] || AUTO_MAINTAIN_MODES.mati;

  return `
    ${renderNpcIdentityCardHtml(state, npc)}
    ${npc.group === 'partner' ? renderPartnerProfileSection(state, npc) : ''}
    <div class="soc-panel">
      <div class="soc-summary-card ${juice?.tierUp ? 'soc-tier-celebrate' : ''}">
        <div class="soc-summary-top">
          <div class="soc-tier-group">
            <span class="soc-tier-pill ${tierPillClass}">${esc(tier.label)}</span>
            <span class="soc-loc-badge ${esc(locBadge.tone)}">${esc(locBadge.label)}</span>
          </div>
          <span class="soc-pace-chip ${esc(dim.tier)}">${esc(dim.label)}</span>
        </div>
        <div class="soc-progress-row">
          <div class="soc-progress-track">
            <div class="soc-progress-fill" style="width:${npc.closeness}%;background:${barColor(npc.closeness)};"></div>
          </div>
          <span class="soc-progress-num">${npc.closeness}%</span>
        </div>
        <div class="soc-meta-line">
          <span>${esc(tier.nextLabel ? `Target berikut: ${tier.nextLabel} (${tier.nextTarget}%)` : (tier.sahabatSlotFull ? 'Slot Sahabat 2 dari 2 penuh' : 'Tingkat kedekatan puncak'))}</span>
          <span>Percaya ${npc.trust ?? 60}% · Hormat ${npc.respect ?? 60}%</span>
        </div>
        <div class="soc-last-line">Terakhir: ${esc(lastSummary)}</div>
      </div>

      ${renderInventoryQuickGiftHtml(state, npc, modal)}

      ${mainBodyHtml}

      ${renderNpcMemoriesSectionHtml(npc, modal)}

      ${!npc.blocked ? `
        <div class="soc-auto-card">
          <div class="soc-auto-head">
            <span class="soc-auto-title">${socialSvgIcon('auto', 14)} <span>Jaga Relasi Otomatis</span></span>
            <span class="tag-pill ${autoMode === 'mati' ? '' : 'cyan'}">${esc(autoMeta.label)}</span>
          </div>
          <div class="seg-row">
            <button class="seg-btn ${autoMode === 'mati' ? 'active' : ''}" data-soc-auto="mati">Mati</button>
            <button class="seg-btn ${autoMode === 'santai' ? 'active' : ''}" data-soc-auto="santai">Santai</button>
            <button class="seg-btn ${autoMode === 'hangat' ? 'active' : ''}" data-soc-auto="hangat">Hangat</button>
          </div>
          <div class="soc-auto-desc">${esc(autoMeta.desc)}</div>
        </div>
      ` : ''}

      ${renderPermanentStatusCardHtml(state, npc, flags)}
    </div>
  `;
}

function executeDelegatedAction(state, npc, modal, action, ctx, rerenderModal) {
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
  const closeBefore = Number(npc.closeness ?? 50);
  const isRoutine = ROUTINE_INLINE_DELEGATE_IDS.has(del.id);
  let res = null;
  if (del.kind === 'partner_local') {
    res = runPartnerLocalAction(state, npc.id, del.id);
  } else if (del.kind === 'partner_ldr') {
    res = runPartnerLdrAction(state, npc.id, del.id);
  } else if (del.kind === 'role') {
    res = performRoleRelAction(state, npc.id, del.id);
  } else if (del.kind === 'teen_jealousy') {
    res = triggerTeenJealousyDrama(state, npc.id);
  }
  if (!res) return;

  // Anti modal-fatigue: aksi rutin ringan langsung toast inline + re-render modal NPC
  if (isRoutine && res.ok && !res.openConfrontation && !res.openAffairModal && !res.openModal && !res.parentRefusal) {
    const closeDelta = Number(npc.closeness ?? 50) - closeBefore;
    const deltaStr = closeDelta !== 0 ? ` · Kedekatan ${closeDelta > 0 ? '+' : ''}${closeDelta}` : '';
    ctx.toast(`${action.label}${deltaStr}`, { inline: true });
    if (closeDelta >= 0) playGood();
    else playBad();
    ctx.save();
    rerenderModal();
    return;
  }
  ctx.showActionOutcome(res, snap);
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

  // Toggle panel "Beri Kado dari Barangku"
  root.querySelector('#btn-npc-inv-gift-toggle')?.addEventListener('click', () => {
    modal._invGiftOpen = !modal._invGiftOpen;
    rerenderModal();
  });

  // Eksekusi pemberian kado langsung dari inventaris pemain
  root.querySelectorAll('[data-inv-gift]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const itemId = btn.dataset.invGift;
      const res = giftPossessionToNpc(state, itemId, npc.id);
      if (!res?.ok) {
        ctx.toast(res?.msg || 'Hadiah tidak dapat diberikan.');
        return;
      }
      if (res.detectedFake) {
        playBad();
        modal._lastGiftNote = res.resultCard?.body || `${npc.name} sadar barang imitasi!`;
        modal._lastGiftTone = 'bad';
        ctx.toast(`${npc.name}: Ketahuan KW! Kedekatan -18`, { inline: true });
      } else {
        playGood();
        modal._lastGiftNote = res.msg || res.resultCard?.body || '';
        modal._lastGiftTone = 'good';
        const matchTag = res.smartGiftMatch ? ' · Cocok Sifat!' : '';
        ctx.toast(`${npc.name}: Kedekatan +${res.closenessGain}, Percaya +${res.trustGain}${matchTag}`, { inline: true });
      }
      ctx.save();
      rerenderModal();
    });
  });

  // Toggle akordeon Kenangan Bersama
  root.querySelector('#btn-npc-mem-toggle')?.addEventListener('click', () => {
    const curOpen = modal._openMemories !== undefined
      ? Boolean(modal._openMemories)
      : (Array.isArray(npc?.memories) && npc.memories.length > 0);
    modal._openMemories = !curOpen;
    rerenderModal();
  });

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
      executeDelegatedAction(state, npc, modal, action, ctx, rerenderModal);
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
    if (res.reconciled || res.blockedChanged) {
      modal._openSocCat = undefined;
    }
    modal._instantBubbleResult = res;
    modal._lastGiftNote = null;
    modal._pendingJuice = {
      delta: res.delta,
      visualTone: res.action.visualTone,
      tierUp: Boolean(res.tierUp)
    };
    if (res.tierUp || res.reconciled) playStamp();
    else if (res.delta >= 2) playGood();
    else if (res.delta < 0) playBad();
    ctx.toast(formatSocialInlineToast(res.action?.label || action.label, res), { inline: true });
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
      ctx.toast(formatSocialInlineToast(res.action?.label || 'Percakapan', res), { inline: true });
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

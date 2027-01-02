import { ageLabel, rp } from '../data/eras.js?v=v45';
import { SafeStorage, SLOT_KEYS, THEME_KEY, loadSlot, saveSlot } from '../engine/storage.js?v=v45';
import { createNewGame, createLegacyChildState } from '../engine/state.js?v=v45';
import { advanceTurn, getFeatureUnlockFlags, getNationalNewsDigest } from '../engine/time-loop.js?v=v45';
import { pickAgeUpEvents } from '../engine/phase-events-engine.js?v=v45';
import {
  loadSettings, updateSettings, resolveEffectiveTheme, getTextScaleForSize, ensureLegacySaveInSlot1
} from '../engine/settings-engine.js?v=v45';
import { syncMusicPlayback } from './sound-engine.js?v=v45';
import {
  getCompactStatItems, statBarColor, shouldShowInlineOutcome, formatInlineOutcomeToast,
  getContextualQuickAction
} from './sticky-bar.js?v=v45';
import { snapshotMetrics, computeDeltaList } from '../engine/rules.js?v=v45';
import { getWeeklySummary } from '../engine/schedule-engine.js?v=v45';
import { getFinanceSnapshot } from '../engine/finance-engine.js?v=v45';
import { stopStageLoop } from './pixel-stage.js?v=v45';
import { doodleIcon } from './doodle-icons.js?v=v45';
import { getLifeStageInfo, renderPolaroidCard } from './polaroid-portrait.js?v=v45';
import {
  captureVisualSnapshot, computeVisualDeltas, getTabSlideDirection,
  createAnimationSession, animateCashRoll, animateStatDeltas,
  runYearTurnAnimation, runTabSlideAnimation, bindGlobalTactileAndSkip
} from './album-animator.js?v=v45';
import { UI_DEFAULTS, esc } from './ui-config.js?v=v45';
import { renderBirthScreen, cleanupBirthScreen } from './screens/birth.js?v=v45';
import { renderJournalTab, renderSchoolCareerTab, renderAssetsTab, renderRelTab, renderActivitiesTab } from './screens/tabs.js?v=v45';
import { renderActiveModal, isMandatoryModal, stopAllModalLoops } from './modals.js?v=v45';
import { renderPhoneModal } from './phone-modals.js?v=v45';
import { ensurePhoneState, getPhoneBadgeCount, getOwnedLaptopInfo } from '../engine/phone-engine.js?v=v45';

let animSession = createAnimationSession();

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

function makeDefaultBirthDraft() {
  return {
    name: '', gender: 'L', birthYear: 2026, cityId: 'madiun', startStage: 'birth',
    strata: '', familyDynamic: '', religion: '', mode: 'santai', orientation: 'alami',
    avatarConfig: null,
    avatar: { skin: 'sawo_muda', hairColor: 'hitam', hairStyle: 'lurus', headgear: 'none', glasses: false }
  };
}

const ctx = {
  activeSlot: SLOT_KEYS[0],
  state: null,
  screen: 'play', // 'play' | 'birth'
  tab: 'journal', // 'journal' | 'school' | 'assets' | 'rel' | 'act'
  karirMain: null,
  planPhase: 'semua',
  scSub: null,
  schedCat: null,
  lesCat: null,
  jobSub: null,
  workSub: 'agenda',
  jobSector: 'semua',
  _lastViewKey: '',
  _lastJournalCount: 0,
  actCat: 'semua',
  actSearch: '',
  journalPhase: 'semua',
  activeActId: null,
  reverseJournal: false,
  tempModal: null,
  modalStack: [],
  viewHistory: [],
  birthDraft: makeDefaultBirthDraft(),
  save(force = false) {
    if (!ctx.state) return;
    if (force || loadSettings().autoSave) {
      const res = saveSlot(ctx.activeSlot, ctx.state);
      if (res && !res.ok && res.reason === 'quota') {
        ctx.toast('Penyimpanan browser hampir penuh! Hapus slot lama atau ekspor save.');
      }
    }
  },
  applySettingsToApp(settings) {
    applySettingsToApp(settings);
  },
  toast(msg, opts = {}) {
    if (!msg) return;
    const div = document.createElement('div');
    div.className = `toast-item${opts.inline ? ' is-inline-pill' : ''}`;
    div.textContent = msg;
    toastRoot.appendChild(div);
    setTimeout(() => div.remove(), opts.duration || (opts.inline ? 3000 : 2600));
  },
  refresh() { render(); },
  recordViewHistory() {
    if (ctx.screen !== 'play') return;
    const snap = {
      tab: ctx.tab,
      karirMain: ctx.karirMain,
      planPhase: ctx.planPhase,
      scSub: ctx.scSub,
      schedCat: ctx.schedCat,
      lesCat: ctx.lesCat,
      jobSub: ctx.jobSub,
      jobSector: ctx.jobSector,
      actCat: ctx.actCat
    };
    const last = ctx.viewHistory[ctx.viewHistory.length - 1];
    if (last
      && last.tab === snap.tab
      && last.karirMain === snap.karirMain
      && last.planPhase === snap.planPhase
      && last.scSub === snap.scSub
      && last.schedCat === snap.schedCat
      && last.lesCat === snap.lesCat
      && last.jobSub === snap.jobSub
      && last.jobSector === snap.jobSector
      && last.actCat === snap.actCat) {
      return;
    }
    ctx.viewHistory.push(snap);
    if (ctx.viewHistory.length > 30) ctx.viewHistory.shift();
  },
  closeAllModals() {
    ctx.tempModal = null;
    ctx.modalStack = [];
    ctx.renderModalOnly();
  },
  goBack() {
    if (ctx.screen !== 'play' || !ctx.state) return false;
    const activeModal = ctx.tempModal || ctx.state?.modalQueue?.[0] || null;
    if (activeModal && isMandatoryModal(activeModal, ctx.state, Boolean(ctx.tempModal))) {
      return false;
    }
    if (ctx.tempModal && ctx.modalStack.length > 0) {
      ctx.tempModal = ctx.modalStack.pop();
      ctx.renderModalOnly();
      return true;
    }
    if (ctx.tempModal && ctx.tempModal._backModal) {
      ctx.tempModal = ctx.tempModal._backModal;
      ctx.renderModalOnly();
      return true;
    }
    if (ctx.tempModal) {
      ctx.tempModal = null;
      ctx.modalStack = [];
      ctx.renderModalOnly();
      return true;
    }
    if (ctx.viewHistory.length > 0) {
      const prev = ctx.viewHistory.pop();
      const prevTab = ctx.tab;
      ctx.tab = prev.tab || 'journal';
      ctx.karirMain = prev.karirMain ?? null;
      ctx.planPhase = prev.planPhase ?? 'semua';
      ctx.scSub = prev.scSub ?? null;
      ctx.schedCat = prev.schedCat ?? null;
      ctx.lesCat = prev.lesCat ?? null;
      ctx.jobSub = prev.jobSub ?? null;
      ctx.jobSector = prev.jobSector ?? 'semua';
      ctx.actCat = prev.actCat ?? 'semua';
      if (ctx.tab !== prevTab) {
        ctx._pendingTabSlide = getTabSlideDirection(prevTab, ctx.tab);
      }
      render();
      return true;
    }
    if (ctx.tab !== 'journal') {
      const prevTab = ctx.tab;
      ctx.tab = 'journal';
      ctx._pendingTabSlide = getTabSlideDirection(prevTab, 'journal');
      render();
      return true;
    }
    return false;
  },
  renderModalOnly() {
    if (ctx.state) {
      if (ctx.tempModal?.type?.startsWith('phone_')) {
        stopAllModalLoops();
        renderPhoneModal(modalRoot, ctx.state, ctx);
      } else renderActiveModal(modalRoot, ctx.state, ctx);
    } else {
      stopAllModalLoops();
      modalRoot.innerHTML = '';
    }
    syncFloatingBackBtn();
    if (modalRoot.children.length === 0 && (ctx._deferredYearFlip || ctx._deferredFromSnap)) {
      render();
    }
  },
  openModal(modalObj, opts = {}) {
    if (!opts.replace && ctx.tempModal && ctx.tempModal !== modalObj && ctx.tempModal.type !== modalObj.type) {
      const isPhoneBackToHome = (modalObj.type === 'phone_home' || modalObj.type === 'phone_lockscreen') && String(ctx.tempModal.type || '').startsWith('phone_');
      if (!isPhoneBackToHome) {
        ctx.modalStack.push(ctx.tempModal);
        if (ctx.modalStack.length > 20) ctx.modalStack.shift();
      }
    }
    ctx.tempModal = modalObj;
    ctx.renderModalOnly();
  },
  navigateTo(dest = {}) {
    if (!dest) return;
    ctx.recordViewHistory();
    const prevTab = ctx.tab;
    if (dest.tab) ctx.tab = dest.tab;
    if (dest.tab && dest.tab !== prevTab) {
      ctx._pendingTabSlide = getTabSlideDirection(prevTab, dest.tab);
    }
    if (dest.karirMain !== undefined) ctx.karirMain = dest.karirMain;
    if (dest.planPhase !== undefined) ctx.planPhase = dest.planPhase;
    if (dest.scSub !== undefined) ctx.scSub = dest.scSub;
    if (dest.jobSub !== undefined) ctx.jobSub = dest.jobSub;
    if (dest.actCat !== undefined) ctx.actCat = dest.actCat;
    ctx.tempModal = null;
    ctx.modalStack = [];
    render();
    if (dest.lesCat) {
      ctx.openModal({ type: 'les_category_modal', catId: dest.lesCat });
    } else if (dest.openModal) {
      ctx.openModal(dest.openModal);
    }
  },
  confirmAction(cfg) {
    if (ctx.tempModal && ctx.tempModal.type !== 'action_confirm') {
      ctx.modalStack.push(ctx.tempModal);
      if (ctx.modalStack.length > 20) ctx.modalStack.shift();
    }
    ctx.tempModal = { type: 'action_confirm', ...cfg };
    ctx.renderModalOnly();
  },
  runAction(fn, npcId = null) {
    if (typeof fn !== 'function') return null;
    const beforeSnap = ctx.state ? snapshotMetrics(ctx.state, npcId) : null;
    const res = fn();
    ctx.showActionOutcome(res, beforeSnap);
    return res;
  },
  showActionOutcome(res, beforeSnap = null) {
    if (!res) { ctx.save(); render(); return; }
    if (res.parentRefusal) {
      ctx.tempModal = { type: 'parent_refusal', ...res.parentRefusal };
      ctx.save(); render();
      return;
    }
    if (res.openModal) {
      ctx.tempModal = {
        type: res.openModal,
        simType: res.simType,
        studyGameKind: res.studyGameKind,
        bookId: res.bookId,
        sourceLabel: res.sourceLabel,
        jobId: res.jobId,
        question: res.question,
        questions: res.questions,
        nextTitle: res.nextTitle,
        simId: res.simId,
        simLabel: res.simLabel,
        vehicle: res.vehicle,
        compId: res.compId,
        stageIdx: res.stageIdx,
        compName: res.compName,
        stageName: res.stageName,
        won: res.won,
        resultLabel: res.resultLabel,
        medal: res.medal,
        canAdvance: res.canAdvance,
        nextStageName: res.nextStageName,
        body: res.body,
        _backModal: res._backModal || null
      };
      ctx.renderModalOnly();
      return;
    }
    if (res.rewindSteps) {
      ctx.rewindTime(res.rewindSteps);
      ctx.activeActId = null;
      return;
    }
    const deltas = beforeSnap ? computeDeltaList(beforeSnap, ctx.state, beforeSnap.npcId) : [];
    ctx.save();
    if (shouldShowInlineOutcome(res)) {
      const TRANSIENT_OUTCOME_MODALS = new Set([
        'action_confirm',
        'minigame_book_quiz',
        'minigame_study',
        'minigame_memory',
        'minigame_sim',
        'minigame_judol',
        'sim_exam_modal',
        'job_interview',
        'promo_quiz'
      ]);
      if (ctx.tempModal && TRANSIENT_OUTCOME_MODALS.has(ctx.tempModal.type)) {
        ctx.tempModal = ctx.tempModal._backModal
          || (ctx.modalStack.length > 0 ? ctx.modalStack.pop() : null);
      }
      ctx.toast(formatInlineOutcomeToast(res, deltas), { inline: true });
      render();
      return;
    }
    if (res.resultCard) {
      ctx.tempModal = { type: 'action_result', ...res.resultCard, deltas };
      render();
      return;
    }
    if (res.msg) {
      ctx.tempModal = {
        type: 'action_result',
        title: res.ok === false ? 'Belum Bisa Dilakukan' : 'Selesai',
        body: res.msg,
        deltas
      };
      render();
      return;
    }
    render();
  },
  openBirthScreen() {
    stopStageLoop();
    ctx.birthDraft = makeDefaultBirthDraft();
    ctx.screen = 'birth';
    ctx.tempModal = null;
    ctx.modalStack = [];
    ctx.viewHistory = [];
    render();
  },
  switchSlot(slotKey) {
    animSession.skipAll();
    ctx._prevVisualSnap = null;
    ctx._deferredFromSnap = null;
    ctx._deferredYearFlip = false;
    ctx.activeSlot = slotKey;
    const loaded = loadSlot(slotKey);
    ctx.tempModal = null;
    ctx.modalStack = [];
    ctx.viewHistory = [];
    ctx.activeActId = null;
    if (loaded) {
      ctx.state = loaded;
      ctx.screen = 'play';
      ctx.tab = 'journal';
      render();
    } else {
      ctx.openBirthScreen();
    }
  },
  beginYearAdvance() {
    if (!ctx.state || !ctx.state.char.alive) return;
    if (ctx.state.modalQueue && ctx.state.modalQueue.length > 0) {
      ctx.renderModalOnly();
      return;
    }
    const events = pickAgeUpEvents(ctx.state);
    if (events && events.length > 0) {
      ctx.openModal({
        type: 'age_up_diary',
        events,
        idx: 0,
        phase: 'choose',
        result: null
      });
      return;
    }
    ctx.forceAdvanceTurn();
  },
  forceAdvanceTurn() {
    if (!ctx.state) return;
    ctx.tab = 'journal';
    ctx.journalPhase = 'semua';
    ctx.activeActId = null;
    ctx.tempModal = null;
    ctx.modalStack = [];
    ctx.viewHistory = [];
    ctx._pendingYearFlip = true;
    advanceTurn(ctx.state);
    ctx.save();
    render();
  },
  stepTurn() {
    if (!ctx.state) return;
    advanceTurn(ctx.state);
    ctx.save();
  },
  rewindTime(steps) {
    const s = ctx.state;
    if (!s || s.meta.mode !== 'santai' || s.meta.timeMachineLeft <= 0 || s.snapshots.length < steps) return;
    animSession.skipAll();
    ctx._prevVisualSnap = null;
    ctx._deferredFromSnap = null;
    ctx._deferredYearFlip = false;
    const target = s.snapshots[s.snapshots.length - steps];
    const remainingSnaps = s.snapshots.slice(0, s.snapshots.length - steps);
    const left = s.meta.timeMachineLeft - 1;
    ctx.state = target;
    ctx.state.snapshots = remainingSnaps;
    ctx.state.meta.timeMachineLeft = left;
    ctx.save();
    ctx.toast(`Waktu diputar mundur ${steps} langkah!`);
    render();
  },
  startChildLegacy(heir, inheritedNet) {
    animSession.skipAll();
    ctx._prevVisualSnap = null;
    ctx._deferredFromSnap = null;
    ctx._deferredYearFlip = false;
    const prev = ctx.state;
    const next = createLegacyChildState(prev, heir, inheritedNet);
    ctx.state = next;
    ctx.screen = 'play';
    ctx.tab = 'journal';
    ctx.tempModal = null;
    ctx.save(true);
    ctx.toast(`Melanjutkan generasi ${next.meta.generation} sebagai ${heir.name}!`);
    render();
  }
};

function applyTheme(t) {
  const isNight = t === 'album-night' || t === 'sepia-night' || t === 'retro-light';
  const mapped = isNight ? 'album-night' : 'album-light';
  document.documentElement.setAttribute('data-theme', mapped);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', isNight ? '#121833' : '#FAFBFF');
  SafeStorage.set(THEME_KEY, mapped);
}

function applySettingsToApp(settings = loadSettings()) {
  const effectiveTheme = resolveEffectiveTheme(settings.themeMode);
  applyTheme(effectiveTheme);
  document.documentElement.style.setProperty('--text-scale', String(getTextScaleForSize(settings.textSize)));
  document.documentElement.setAttribute('data-reduce-motion', settings.reduceMotion ? '1' : '0');
}

function render() {
  try {
    stopStageLoop();
    appEl.classList.add('album-shell');

    if (ctx.screen === 'birth' || !ctx.state) {
      document.documentElement.setAttribute('data-life-stage', 'bayi');
      appEl.classList.add('is-birth');
      renderBirthScreen(
        appEl,
        ctx.birthDraft,
        (cfg) => {
          ctx.state = createNewGame(cfg);
          ctx.screen = 'play';
          ctx.tab = 'journal';
          ctx.activeActId = null;
          ctx.scSub = null;
          ctx.save(true);
          render();
        },
        ctx.state ? () => { ctx.screen = 'play'; render(); } : null
      );
      modalRoot.innerHTML = '';
      syncFloatingBackBtn();
      return;
    }

    cleanupBirthScreen();
    appEl.classList.remove('is-birth');
    const prevVp = appEl.querySelector('#main-vp');
    const prevScrollTop = prevVp ? prevVp.scrollTop : 0;
    const viewKey = `${ctx.tab}|${ctx.karirMain || ''}|${ctx.planPhase || ''}|${ctx.scSub || ''}|${ctx.jobSub || ''}|${ctx.actCat || ''}`;
    const sameView = (viewKey === ctx._lastViewKey);
    ctx._lastViewKey = viewKey;

    const s = ctx.state;
    const c = s.char;
    const year = c.birthYear + c.age;
    const stageInfo = getLifeStageInfo(s);
    document.documentElement.setAttribute('data-life-stage', stageInfo.key);

    const isNight = document.documentElement.getAttribute('data-theme') === 'album-night';
    const ageBtnTxt = !c.alive ? 'Wafat' : '+1 Tahun';
    const careerTabLabel = stageInfo.isSchooling ? 'Sekolah' : 'Karir';
    const careerTabIco = stageInfo.isSchooling ? 'school' : 'career';
    const canTm = s.meta.mode === 'santai' && s.meta.timeMachineLeft > 0 && s.snapshots.length > 0 && c.alive;
    const journalCount = (s.journal || []).reduce((acc, g) => acc + (g.entries?.length || 0), 0);
    const journalGrew = journalCount !== ctx._lastJournalCount;
    ctx._lastJournalCount = journalCount;

    const portraitHtml = renderPolaroidCard(c, {
      size: 'xs',
      stageKey: stageInfo.key,
      isWorking: Boolean(s.career?.jobId || s.career?.title),
      isAsn: Boolean(s.career.isAsn),
      jobCat: s.career.cat,
      jobTitle: s.career.title,
      tape: true
    });

    const statItems = getCompactStatItems(s);
    const finSnap = getFinanceSnapshot(s);
    const unlocks = getFeatureUnlockFlags(c.age);
    const newsDigest = getNationalNewsDigest(s);
    const quickCtxAct = getContextualQuickAction(s);
    if (unlocks.isEarlyChild && (ctx.tab === 'school' || ctx.tab === 'assets')) {
      ctx.tab = 'journal';
    }

    appEl.innerHTML = `
      <div class="cover-spine-bar" aria-hidden="true"></div>
      <div class="album-top-sticky" data-sticky-status="1">
        <header class="album-header">
          <button class="album-profile-btn" id="btn-prof" aria-label="Profil ${esc(c.name)}">
            ${portraitHtml}
            <div class="album-id-text">
              <div class="album-char-name">${esc(c.name)}</div>
              <div class="album-char-meta">${c.age < 1 ? ageLabel(c.age, c.ageMonths) : `${c.age} th`}</div>
            </div>
          </button>
          <div class="album-header-actions">
            <div class="album-hdr-tools">
              ${unlocks.phoneAndChat ? `<button class="album-icon-btn phone-hdr-btn" id="btn-phone" aria-label="Menu HP" title="Menu HP">${doodleIcon('chat', 19)}${(() => { const b = getPhoneBadgeCount(s); return b > 0 ? `<span class="phone-hdr-badge">${b > 9 ? '9+' : b}</span>` : ''; })()}</button>` : ''}
              ${getOwnedLaptopInfo(s).owned && !c.inPrison ? `<button class="album-icon-btn laptop-hdr-btn" id="btn-laptop" aria-label="Buka Laptop OS" title="Buka Laptop OS">💻</button>` : ''}
              <button class="album-icon-btn" id="btn-theme" aria-label="${isNight ? 'Ganti ke Buku Terang' : 'Ganti ke Mode Malam'}" title="${isNight ? 'Mode Terang' : 'Mode Malam'}">${doodleIcon(isNight ? 'sun' : 'moon', 20)}</button>
              <button class="album-icon-btn" id="btn-menu" aria-label="Pengaturan dan Menu" title="Pengaturan &amp; Menu">${doodleIcon('menu', 20)}</button>
            </div>
            <div class="album-hdr-meta">
              ${(() => {
                const bankHdr = Math.max(0, Math.round(finSnap.bankBalance || 0));
                const showBankHdr = Boolean(finSnap.bankAccount?.opened || bankHdr > 0);
                const assetNonLiquidHdr = Math.max(0, Math.round((finSnap.totalAssets || 0) - (finSnap.cash || 0) - bankHdr - (finSnap.eWalletBalance || 0)));
                return `
                  <button class="album-cash-btn album-cash-dual" id="btn-cash-pill" title="Kas Tunai ${rp(finSnap.cash)} · Rekening Bank ${rp(bankHdr)} · Nilai Aset ${rp(assetNonLiquidHdr)} · Kekayaan Bersih ${rp(finSnap.netWorth)}" aria-label="Kas Tunai ${rp(finSnap.cash)}, Rekening Bank ${rp(bankHdr)}, Nilai Aset ${rp(assetNonLiquidHdr)}">
                    <span class="cash-dual-row"><span class="cash-dual-lbl">Kas</span><strong id="btn-cash-val">${rp(finSnap.cash)}</strong></span>
                    ${showBankHdr ? `<span class="cash-dual-row is-bank"><span class="cash-dual-lbl">Bank</span><strong>${rp(bankHdr)}</strong></span>` : ''}
                    <span class="cash-dual-row is-nw"><span class="cash-dual-lbl">Aset</span><strong>${rp(assetNonLiquidHdr)}</strong></span>
                  </button>
                `;
              })()}
              <button class="album-macro-pill is-${esc(newsDigest.macroCondition)}" id="btn-macro-news" title="Buka Kabar Nasional Tahun Ini" aria-label="Ekonomi ${esc(newsDigest.macroLabel)}">
                <span>📰</span>
                <span>Ekonomi: <strong>${esc(newsDigest.macroLabel)}</strong></span>
              </button>
            </div>
          </div>
        </header>

        <div class="album-stats-grid" aria-label="Kondisi Karakter">
          ${statItems.map((st) => `
            <div class="album-stat-row" data-stat-key="${st.key}">
              <span class="album-stat-lbl">${st.lbl}</span>
              <div class="album-stat-track"><div class="album-stat-fill" style="width:${st.val}%;background:${statBarColor(st.val, st.inv)};"></div></div>
              <span class="album-stat-val">${st.val}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <main class="album-page tab-${ctx.tab}" id="main-vp"></main>

      ${quickCtxAct ? `
        <div class="ctx-quick-bar">
          <button type="button" class="ctx-quick-pill is-${esc(quickCtxAct.tone)}" id="btn-ctx-quick" aria-label="${esc(quickCtxAct.label)}">
            <span class="ctx-quick-ico">${quickCtxAct.ico}</span>
            <span class="ctx-quick-lbl">${esc(quickCtxAct.label)}</span>
            ${quickCtxAct.hint ? `<span class="ctx-quick-hint">${esc(quickCtxAct.hint)}</span>` : ''}
          </button>
        </div>
      ` : ''}

      <footer class="album-dock-footer">
        <nav class="bookmark-nav ${unlocks.isEarlyChild ? 'is-early-child' : ''}" aria-label="Navigasi Album Kenangan">
          <button class="bookmark-tab ${unlocks.isEarlyChild ? '' : 'bookmark-journal-desktop'} ${ctx.tab === 'journal' ? 'active' : ''}" data-tab="journal">
            ${doodleIcon('journal', 18)}
            <span class="bookmark-lbl">Jurnal</span>
          </button>
          ${unlocks.schoolAndSchedule ? `
            <button class="bookmark-tab ${ctx.tab === 'school' ? 'active' : ''}" data-tab="school">
              ${doodleIcon(careerTabIco, 18)}
              <span class="bookmark-lbl">${careerTabLabel}</span>
            </button>
          ` : ''}
          ${unlocks.assetsBasic ? `
            <button class="bookmark-tab ${ctx.tab === 'assets' ? 'active' : ''}" data-tab="assets">
              ${doodleIcon('assets', 18)}
              <span class="bookmark-lbl">Aset</span>
            </button>
          ` : ''}
          <div class="age-cta-wrap">
            <button class="age-cta-btn ${!c.alive ? 'dead' : ''}" id="btn-age">
              <span>${ageBtnTxt}</span>
            </button>
            ${canTm ? `<button class="album-tm-btn" id="btn-tm" aria-label="Putar Balik Waktu" title="Putar Balik Waktu (Sisa ${s.meta.timeMachineLeft}×)">⏪</button>` : ''}
          </div>
          <button class="bookmark-tab ${ctx.tab === 'rel' ? 'active' : ''}" data-tab="rel">
            ${doodleIcon('rel', 18)}
            <span class="bookmark-lbl">${unlocks.isEarlyChild ? 'Keluarga' : 'Relasi'}</span>
          </button>
          <button class="bookmark-tab ${ctx.tab === 'act' ? 'active' : ''}" data-tab="act">
            ${doodleIcon('act', 18)}
            <span class="bookmark-lbl">${unlocks.isEarlyChild ? 'Aksi' : 'Aktivitas'}</span>
          </button>
        </nav>
      </footer>
    `;

    const vp = appEl.querySelector('#main-vp');
    if (ctx.tab === 'journal') renderJournalTab(vp, s, ctx);
    else if (ctx.tab === 'school') renderSchoolCareerTab(vp, s, ctx);
    else if (ctx.tab === 'assets') renderAssetsTab(vp, s, ctx);
    else if (ctx.tab === 'rel') renderRelTab(vp, s, ctx);
    else if (ctx.tab === 'act') renderActivitiesTab(vp, s, ctx);

    // Layar utama Jurnal selalu kronologis dan otomatis menggulir ke umur terbaru di bawah (kecuali saat memfilter babak hidup)
    const phaseChanged = ctx._lastJournalPhase !== ctx.journalPhase;
    ctx._lastJournalPhase = ctx.journalPhase;
    if (ctx.tab === 'journal') {
      if (phaseChanged && ctx.journalPhase && ctx.journalPhase !== 'semua') {
        vp.scrollTop = 0;
      } else if (!sameView || journalGrew || phaseChanged) {
        vp.scrollTop = vp.scrollHeight;
        requestAnimationFrame(() => {
          const curVp = appEl.querySelector('#main-vp');
          if (curVp && ctx.tab === 'journal') curVp.scrollTop = curVp.scrollHeight;
        });
      } else {
        vp.scrollTop = prevScrollTop;
      }
    } else if (sameView) {
      vp.scrollTop = prevScrollTop;
    }

    // Render modal terlebih dulu agar tahu apakah layar sedang tertutup dialog
    if (ctx.tempModal?.type?.startsWith('phone_')) {
      stopAllModalLoops();
      renderPhoneModal(modalRoot, s, ctx);
    } else renderActiveModal(modalRoot, s, ctx);
    syncFloatingBackBtn();
    const hasBlockingModal = modalRoot.children.length > 0;

    // ===== TAHAP 2: JALANKAN ANIMASI TERKENDALI (TAP UNTUK SKIP) =====
    animSession.skipAll();
    animSession = createAnimationSession();
    bindGlobalTactileAndSkip(appEl, () => animSession);

    const nextSnap = captureVisualSnapshot(s);
    const deltas = computeVisualDeltas(ctx._prevVisualSnap, nextSnap);
    const wantsYearFlip = Boolean((ctx._pendingYearFlip || deltas.ageAdvanced) && ctx.tab === 'journal');

    if (hasBlockingModal) {
      // Tahan animasi halaman, stat melayang, dan angka kas hingga modal ditutup agar tidak terlewat di balik layar
      if (wantsYearFlip) {
        ctx._deferredYearFlip = true;
        ctx._pendingYearFlip = false;
      }
      if (!ctx._deferredFromSnap && ctx._prevVisualSnap) {
        ctx._deferredFromSnap = ctx._prevVisualSnap;
      }
    } else {
      const baseSnap = ctx._deferredFromSnap || ctx._prevVisualSnap;
      const effectiveDeltas = ctx._deferredFromSnap
        ? computeVisualDeltas(baseSnap, nextSnap)
        : deltas;
      const runFlipNow = Boolean((ctx._deferredYearFlip || wantsYearFlip) && ctx.tab === 'journal');
      ctx._deferredFromSnap = null;
      ctx._deferredYearFlip = false;
      ctx._prevVisualSnap = nextSnap;

      if (runFlipNow) {
        ctx._pendingYearFlip = false;
        ctx._pendingTabSlide = null;
        runYearTurnAnimation(appEl, vp, effectiveDeltas.newEntryCount, animSession);
      } else if (ctx._pendingTabSlide) {
        const dir = ctx._pendingTabSlide;
        ctx._pendingTabSlide = null;
        runTabSlideAnimation(vp, dir, animSession);
      } else if (ctx.tab === 'journal' && effectiveDeltas.newEntryCount > 0) {
        // Momen baru di tengah tahun (mis. juara lomba / lulus ujian) -> stempel menghantam + getar layar
        const latestSection = vp.querySelector('.notebook-age-section.is-latest');
        const newStamps = latestSection ? Array.from(latestSection.querySelectorAll('.ink-stamp')) : [];
        if (newStamps.length > 0) {
          const lastStamp = newStamps[newStamps.length - 1];
          lastStamp.classList.add('stamp-slam-hit');
          appEl.classList.add('anim-screen-shake');
          animSession.schedule(() => {
            lastStamp.classList.remove('stamp-slam-hit');
            appEl.classList.remove('anim-screen-shake');
          }, 360);
        }
      }

      if (effectiveDeltas.cashDelta !== 0) {
        const cashEl = appEl.querySelector('#btn-cash-val') || appEl.querySelector('#btn-cash-pill');
        animateCashRoll(cashEl, nextSnap.cash - effectiveDeltas.cashDelta, nextSnap.cash, animSession);
      }
      if (effectiveDeltas.statDeltas.length > 0) {
        animateStatDeltas(appEl, effectiveDeltas.statDeltas, animSession);
      }
    }

    appEl.querySelector('#btn-prof').addEventListener('click', () => { ctx.openModal({ type: 'profile_char' }); });
    appEl.querySelector('#btn-macro-news')?.addEventListener('click', () => { ctx.openModal({ type: 'national_news_modal' }); });
    appEl.querySelector('#btn-ctx-quick')?.addEventListener('click', () => {
      if (!quickCtxAct) return;
      ctx.openModal(quickCtxAct.modal);
    });
    appEl.querySelector('#btn-cash-pill')?.addEventListener('click', () => { ctx.openModal({ type: 'finance_detail' }); });
    appEl.querySelector('#btn-phone')?.addEventListener('click', () => {
      if (ctx.state?.modalQueue?.length > 0) {
        ctx.toast('Selesaikan dulu peristiwa penting yang sedang menunggu sebelum membuka HP.');
        return;
      }
      const p = ensurePhoneState(ctx.state);
      ctx.openModal({ type: p?.skipLockscreen ? 'phone_home' : 'phone_lockscreen' });
    });
    appEl.querySelector('#btn-laptop')?.addEventListener('click', () => {
      if (ctx.state?.modalQueue?.length > 0) {
        ctx.toast('Selesaikan dulu peristiwa penting yang sedang menunggu sebelum membuka Laptop.');
        return;
      }
      ctx.openModal({ type: 'laptop_desktop' });
    });
    appEl.querySelector('#btn-menu').addEventListener('click', () => { ctx.openModal({ type: 'menu_slots' }); });
    appEl.querySelector('#btn-theme').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const nextMode = cur === 'album-night' ? 'light' : 'dark';
      const nextSettings = updateSettings({ themeMode: nextMode });
      applySettingsToApp(nextSettings);
      render();
    });
    appEl.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      const prevTab = ctx.tab;
      const nextTab = b.dataset.tab;
      let targetTab = nextTab;
      if (nextTab === 'journal') {
        targetTab = 'journal';
      } else if (ctx.tab === nextTab && window.innerWidth < UI_DEFAULTS.PC_BREAKPOINT_PX) {
        targetTab = 'journal';
      }
      if (targetTab !== prevTab) {
        ctx.recordViewHistory();
        ctx.tab = targetTab;
        ctx._pendingTabSlide = getTabSlideDirection(prevTab, ctx.tab);
      }
      render();
    }));
    appEl.querySelector('#btn-age').addEventListener('click', () => {
      if (!c.alive) {
        ctx.openModal({ type: 'death_summary', ribbon: 'Arsip', netWorth: getFinanceSnapshot(s).netWorth, cause: c.causeOfDeath || 'Wafat' });
        return;
      }
      if (c.age >= 6) {
        const wSum = getWeeklySummary(s);
        if (wSum.needsConfirm) {
          ctx.openModal({ type: 'schedule_overload_confirm', busyHours: wSum.busyHours });
          return;
        }
      }
      if (loadSettings().confirmAgeUp) {
        ctx.openModal({ type: 'confirm_age_up' });
        return;
      }
      ctx.beginYearAdvance();
    });
    appEl.querySelector('#btn-tm')?.addEventListener('click', () => {
      ctx.rewindTime(1);
    });
  } catch (err) {
    console.error(err);
    appEl.innerHTML = `<div class="panel-card" style="margin:20px;"><strong>Terjadi Kesalahan Render</strong><pre style="white-space:pre-wrap;font-size:11px;">${esc(err?.stack || err)}</pre><button class="btn-primary" onclick="location.reload()">Muat Ulang</button></div>`;
  }
}

function ensureFloatingBackBtn() {
  let btn = document.getElementById('btn-floating-back');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-floating-back';
    btn.className = 'floating-back-btn';
    btn.setAttribute('aria-label', 'Kembali');
    btn.textContent = '← Kembali';
    btn.hidden = true;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.goBack();
    });
    document.body.appendChild(btn);
  }
  return btn;
}

function syncFloatingBackBtn() {
  const btn = ensureFloatingBackBtn();
  if (ctx.screen !== 'play' || !ctx.state) {
    btn.hidden = true;
    btn.classList.remove('is-visible');
    return;
  }
  const activeModal = ctx.tempModal || ctx.state?.modalQueue?.[0] || null;
  if (activeModal) {
    btn.hidden = true;
    btn.classList.remove('is-visible');
    return;
  }
  const canGoBack = ctx.viewHistory.length > 0 || ctx.tab !== 'journal';
  btn.hidden = !canGoBack;
  btn.classList.toggle('is-visible', canGoBack);
}

function syncViewportHeight() {
  const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  if (h > 200) {
    document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
  }
}
syncViewportHeight();
window.addEventListener('resize', syncViewportHeight);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportHeight);
}

window.addEventListener('error', (e) => {
  console.error('Global error:', e.message);
});

// Boot: migrasi save lama ke Slot 1 + terapkan Pengaturan persisten
ensureLegacySaveInSlot1();
applySettingsToApp(loadSettings());

if (typeof window.matchMedia === 'function') {
  const sysDarkMq = window.matchMedia('(prefers-color-scheme: dark)');
  sysDarkMq.addEventListener?.('change', () => {
    const curSettings = loadSettings();
    if (curSettings.themeMode === 'system') {
      applySettingsToApp(curSettings);
      render();
    }
  });
}

const unlockAudioOnce = () => {
  syncMusicPlayback();
  window.removeEventListener('pointerdown', unlockAudioOnce);
  window.removeEventListener('keydown', unlockAudioOnce);
};
window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
window.addEventListener('keydown', unlockAudioOnce, { passive: true });

const saved = loadSlot(SLOT_KEYS[0]);
if (saved) {
  ctx.state = saved;
  ctx.screen = 'play';
} else {
  ctx.screen = 'birth';
}
window.__GH_BOOTED__ = true;
render();

if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) { refreshing = true; window.location.reload(); }
  });
  navigator.serviceWorker.register('./sw.js?v=v45').then((reg) => {
    reg.update().catch(() => {});
  }).catch(() => {});
}

import { getSeason, getEraInfo, rp, eraCost } from '../../data/eras.js?v=v45';
import { EKSKUL_CATALOG, CLIQUES } from '../../data/education-data.js?v=v45';
import { OLYMPIAD_LIST, getOlympiadsForLevel } from '../../data/olympiad-data.js?v=v45';
import { REL_GROUPS } from '../../data/relationships-data.js?v=v45';
import {
  ACTIVITIES_32, ACTIVITY_CATEGORIES, ACTIVITY_FILTER_TABS, ACTIVITY_HUB_SECTIONS,
  BABY_ACTIONS, TODDLER_ACTIONS
} from '../../data/activities-data.js?v=v45';
import { currentYear, getQuotaCount, bumpQuota, getParents, isInPrison, getActiveLegalGrievances } from '../../engine/rules.js?v=v45';
import { PRISON_ACTIONS, getPrisonActionCost, runPrisonAction } from '../../engine/activity-engine.js?v=v45';
import { renderCareerPanel } from './career-tab.js?v=v45';
import { renderWeeklySchedulePanel } from './schedule-tab.js?v=v45';
import { renderLesPanel, renderSkillsPanel } from './les-tab.js?v=v45';
import { renderAssetsTabScreen } from './assets-tab.js?v=v45';
import { renderFuturePlansPanel, renderFocusHintStripHtml, bindFocusHintLinks } from './plans-tab.js?v=v45';
import {
  actionStudyHard, actionUks, getCampusClinicCost, actionJoinEkskul, actionTrainEkskul,
  actionJoinClique, actionJoinKaderisasi, actionStartOlympiad, actionRequestDropOut,
  actionKejarPaket, actionCutiKuliah, actionResumeKuliah, ensureSchoolSocial,
  getOlympiadEligibility, ensureEduState, YEARLY_STUDY_FOCUS, setYearlyFocus,
  getCollegeProgressLabel, getDegreeRankValue, getAvailableEkskulForState, getEkskulLevelMeta,
  getAvailableAdaptations
} from '../../engine/education-engine.js?v=v45';
import { getEffectiveDegreeHistory } from '../../data/degree-career-rules.js?v=v45';
import {
  performBabyOrToddlerAction, gatherAndGreetFamily,
  isNpcInRelasi, canAskOutNpc, performRoleRelAction
} from '../../engine/relationship-engine.js?v=v45';
import { getYearsSinceContact, markNpcContact } from '../../engine/systemic-logic.js?v=v45';
import { getPartnerLocationStatus, getDistantRelativesForMudik } from '../../engine/partner-engine.js?v=v45';
import { getHousingOptionsForSchool } from '../../engine/student-housing-engine.js?v=v45';
import { getEffectiveTrackLabel } from '../../engine/admission-engine.js?v=v45';
import { renderPostGradRoadmapHtml } from '../admission-form-modal.js?v=v45';
import { drawPixelAvatar } from '../pixel-avatar.js?v=v45';
import { pxIcon, iconFor } from '../pixel-icons.js?v=v45';
import { getLifeStageInfo, classifyJournalMoment, renderMomentPolaroidHtml } from '../polaroid-portrait.js?v=v45';
import { getOwnedLaptopInfo } from '../../engine/phone-engine.js?v=v45';
import { isHighSocietyUnlocked, isFameUnlocked } from '../../engine/underworld-engine.js?v=v45';
import { esc } from '../ui-config.js?v=v45';

function barColor(v) {
  return v <= 15 ? 'var(--stat-red)' : v <= 35 ? 'var(--stat-amber)' : 'var(--stat-green)';
}

export const JOURNAL_PHASES = [
  { id: 'semua', label: 'Semua', minAge: -1, maxAge: 999 },
  { id: 'balita', label: 'Balita', minAge: 0, maxAge: 5 },
  { id: 'sekolah', label: 'Sekolah', minAge: 6, maxAge: 12 },
  { id: 'remaja', label: 'Remaja', minAge: 13, maxAge: 17 },
  { id: 'dewasa', label: 'Dewasa', minAge: 18, maxAge: 59 },
  { id: 'lansia', label: 'Lansia', minAge: 60, maxAge: 999 }
];

export function filterJournalGroupsByPhase(groups = [], phaseId = 'semua') {
  const list = Array.isArray(groups) ? groups : [];
  if (!phaseId || phaseId === 'semua') return list;
  const phase = JOURNAL_PHASES.find((p) => p.id === phaseId);
  if (!phase) return list;
  return list.filter((g) => {
    const rawAge = Number.isFinite(g?.age) ? g.age : parseInt(String(g?.ageKey ?? ''), 10);
    if (!Number.isFinite(rawAge)) return false;
    return rawAge >= phase.minAge && rawAge <= phase.maxAge;
  });
}

// ===== 1. JURNAL (ALBUM KENANGAN — HALAMAN BUKU TULIS UTAMA) =====
export function renderJournalTab(el, state, ctx) {
  const year = currentYear(state);
  const season = getSeason(year, state.char.ageMonths, state.char.religion);
  const stageInfo = getLifeStageInfo(state);
  const allGroups = state.journal || [];
  const activePhase = JOURNAL_PHASES.some((p) => p.id === ctx.journalPhase) ? ctx.journalPhase : 'semua';
  const groups = filterJournalGroupsByPhase(allGroups, activePhase);
  const lastIdx = groups.length - 1;
  const unlockNotice = state.meta?.lastUnlockNotice && state.meta.lastUnlockNotice.age === state.char.age
    && ctx._dismissedUnlockAge !== state.char.age
    ? state.meta.lastUnlockNotice
    : null;

  el.innerHTML = `
    <div class="notebook-sheet">
      <div class="notebook-head-bar">
        <div class="notebook-head-title">Album Kenangan · ${stageInfo.label}</div>
        <div class="notebook-head-meta">${season}</div>
      </div>

      ${unlockNotice ? `
        <div class="unlock-notice-banner" role="status">
          <span class="unlock-notice-txt">${pxIcon('spark', 13)} <strong>${esc(unlockNotice.title)}:</strong> ${esc(unlockNotice.summary.replace(/^Fitur Baru Terbuka:\s*/i, ''))}</span>
          <button type="button" class="unlock-notice-x" id="btn-dismiss-unlock" aria-label="Tutup">×</button>
        </div>
      ` : ''}

      <div class="journal-phase-bar" role="tablist" aria-label="Filter Babak Hidup">
        ${JOURNAL_PHASES.map((p) => {
          const count = p.id === 'semua' ? allGroups.length : filterJournalGroupsByPhase(allGroups, p.id).length;
          const isActive = activePhase === p.id;
          return `<button type="button" class="journal-phase-pill ${isActive ? 'active' : ''}" data-jphase="${p.id}" role="tab" aria-selected="${isActive ? 'true' : 'false'}">${p.label}${count > 0 && p.id !== 'semua' ? `<span class="jphase-cnt">${count}</span>` : ''}</button>`;
        }).join('')}
      </div>

      ${groups.length === 0 ? `
        <div class="journal-phase-empty">Belum ada catatan kenangan di babak <strong>${esc(JOURNAL_PHASES.find((p) => p.id === activePhase)?.label || '')}</strong>.</div>
      ` : groups.map((g, gi) => {
        const isLatest = gi === lastIdx && activePhase === 'semua';
        const ageNum = Number.isFinite(g.age) ? g.age : parseInt(String(g.ageKey), 10);
        const ageTitle = Number.isFinite(ageNum) ? `Umur ${ageNum} Tahun` : `Umur ${g.ageKey}`;
        const momentStageKey = Number.isFinite(ageNum)
          ? (ageNum < 6 ? 'bayi' : ageNum < 12 ? 'sd' : ageNum < 15 ? 'smp' : ageNum < 18 ? 'sma' : ageNum >= 60 ? 'lansia' : 'dewasa')
          : stageInfo.key;

        return `
          <section class="notebook-age-section ${isLatest ? 'is-latest' : ''}" data-age-section="${g.ageKey}">
            <h2 class="notebook-age-heading">
              <span class="notebook-age-label">${ageTitle}</span>
            </h2>
            <div class="notebook-notes-list">
              ${(g.entries || []).map((e) => {
                const moment = classifyJournalMoment(e, ageNum);
                const momentHtml = moment
                  ? renderMomentPolaroidHtml(moment, { ...state.char, age: Number.isFinite(ageNum) ? ageNum : state.char.age }, { stageKey: momentStageKey })
                  : '';
                return `
                  <article class="notebook-entry ${e.tone ? `tone-${e.tone}` : ''}">
                    <p class="notebook-entry-text">${esc(e.text)}</p>
                    ${momentHtml ? `<div class="notebook-entry-decor">${momentHtml}</div>` : ''}
                    ${(e.originId || e.originSummary) ? `<button class="notebook-causal-btn" data-orig-id="${esc(e.originId || '')}" data-orig-sum="${esc(e.originSummary || '')}" data-cur-txt="${esc(e.text || '')}">Lihat jejak keputusan ini</button>` : ''}
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }).join('')}
    </div>
  `;

  el.querySelector('#btn-dismiss-unlock')?.addEventListener('click', () => {
    ctx._dismissedUnlockAge = state.char.age;
    ctx.refresh();
  });

  el.querySelectorAll('[data-jphase]').forEach((b) => b.addEventListener('click', () => {
    const nextPhase = b.dataset.jphase || 'semua';
    if (ctx.journalPhase !== nextPhase) {
      ctx.journalPhase = nextPhase;
      ctx.refresh();
    }
  }));

  el.querySelectorAll('[data-orig-id]').forEach((b) => b.addEventListener('click', () => {
    ctx.openModal({
      type: 'causal_chain',
      originId: b.dataset.origId || null,
      originSummary: b.dataset.origSum || null,
      currentText: b.dataset.curTxt || ''
    });
  }));
}

// ===== 2. KARIR -> SEKOLAH & PEKERJAAN =====
export function renderSchoolCareerTab(el, state, ctx) {
  const age = state.char.age;
  const year = currentYear(state);
  const era = getEraInfo(year);
  const edu = state.edu;
  ensureSchoolSocial(state);

  const allowedKarirTabs = ['sekolah'];
  if (age >= 10) allowedKarirTabs.push('rencana');
  if (age >= 6) allowedKarirTabs.push('keahlian', 'jadwal');
  if (age >= 12) allowedKarirTabs.push('pekerjaan');

  if (!ctx.karirMain || !allowedKarirTabs.includes(ctx.karirMain)) {
    ctx.karirMain = (age >= 18 && !['aktif_sekolah', 'aktif_kuliah'].includes(edu.statusAktif)) ? 'pekerjaan' : 'sekolah';
  }
  if (!ctx.scSub || ctx.scSub === 'waktu') ctx.scSub = 'studi';

  el.innerHTML = `
    <div class="seg-row seg-row-karir" style="margin-bottom:8px;">
      <button class="seg-btn ${ctx.karirMain === 'sekolah' ? 'active' : ''}" data-kmain="sekolah">${pxIcon('grad', 15)} Sekolah</button>
      ${age >= 10 ? `<button class="seg-btn ${ctx.karirMain === 'rencana' ? 'active' : ''}" data-kmain="rencana">${pxIcon('scroll', 15)} Rencana</button>` : ''}
      ${age >= 6 ? `<button class="seg-btn ${ctx.karirMain === 'keahlian' ? 'active' : ''}" data-kmain="keahlian">${pxIcon('spark', 15)} Keahlian</button>` : ''}
      ${age >= 6 ? `<button class="seg-btn ${ctx.karirMain === 'jadwal' ? 'active' : ''}" data-kmain="jadwal">${pxIcon('clock', 15)} Jadwal</button>` : ''}
      ${age >= 12 ? `<button class="seg-btn ${ctx.karirMain === 'pekerjaan' ? 'active' : ''}" data-kmain="pekerjaan">${pxIcon('career', 15)} Pekerjaan</button>` : ''}
    </div>
    <div id="karir-panel-root"></div>
  `;

  el.querySelectorAll('[data-kmain]').forEach((b) => b.addEventListener('click', () => {
    if (ctx.karirMain !== b.dataset.kmain) ctx.recordViewHistory?.();
    ctx.karirMain = b.dataset.kmain;
    ctx.refresh();
  }));

  const root = el.querySelector('#karir-panel-root');

  if (ctx.karirMain === 'rencana') {
    renderFuturePlansPanel(root, state, ctx);
    return;
  }

  if (ctx.karirMain === 'keahlian') {
    renderSkillsPanel(root, state, ctx);
    return;
  }

  if (ctx.karirMain === 'pekerjaan') {
    renderCareerPanel(root, state, ctx);
    return;
  }

  if (ctx.karirMain === 'jadwal') {
    renderWeeklySchedulePanel(root, state, ctx);
    return;
  }

  ensureEduState(state);
  const isEnrolled = ['aktif_sekolah', 'aktif_kuliah'].includes(edu.statusAktif);
  const isPaud = edu.statusAktif === 'paud_tk';

  const hasRaporValue = edu.statusAktif === 'aktif_kuliah'
    ? (edu.ipk > 0)
    : (edu.nilaiRapor !== null && edu.nilaiRapor !== undefined && edu.nilaiRapor > 0 && Boolean(edu.lastReportCard));
  const raporDisp = edu.statusAktif === 'aktif_kuliah'
    ? (edu.ipk > 0 ? edu.ipk.toFixed(2) : '—')
    : (hasRaporValue ? edu.nilaiRapor : '—');

  root.innerHTML = `
    <div class="panel-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-weight:800;font-size:14px;">${edu.institusi ? edu.institusi.name : edu.jenjangAktif}</div>
          <div style="font-size:11.5px;color:var(--text-muted);">
            ${isEnrolled ? `${edu.statusAktif === 'aktif_kuliah' ? `${edu.degreeLevel || 'S1'} · ${getCollegeProgressLabel(edu).label}` : `${edu.jenjangAktif} · Kelas ${edu.kelasAtauSemester}`}` : edu.statusAktif === 'gap_year' ? `Gap Year (Tahun ke-${edu.gapYear.tahunKe})` : `Ijazah Terakhir: ${edu.ijazahTertinggi}`}
          </div>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
          ${((isEnrolled && ['SMA/MA', 'SMK'].includes(edu.jenjangAktif) && (edu.smaTrack || edu.jenjangAktif === 'SMK')) || (!isEnrolled && ['gap_year', 'lulus_tamat'].includes(edu.statusAktif) && (edu.smaTrack || edu.ijazahList?.includes('SMK'))) || (edu.statusAktif === 'aktif_kuliah' && (edu.smaTrack || edu.ijazahList?.includes('SMK')))) ? `<span class="tag-pill cyan">${getEffectiveTrackLabel(state)}</span>` : ''}
          ${edu.tkaScore !== null && edu.tkaScore !== undefined && ['SMA/MA', 'SMK'].includes(edu.jenjangAktif) ? `<span class="tag-pill">TKA ${edu.tkaScore}</span>` : ''}
          ${edu.utbkScore !== null && edu.utbkScore !== undefined && (edu.statusAktif === 'gap_year' || (edu.ijazahTertinggi === 'SMA' && !isEnrolled) || edu.statusAktif === 'aktif_kuliah') ? `<span class="tag-pill cyan">UTBK ${edu.utbkScore}</span>` : ''}
          ${edu.statusAktif === 'aktif_kuliah' && edu.studyMode === 'kelas_malam' ? `<span class="tag-pill amber">Kelas Malam</span>` : ''}
          ${edu.region === 'ABROAD' || edu.institusi?.isAbroad ? `<span class="tag-pill cyan">LN · ${edu.country || state.char.country}</span>` : ''}
          ${isEnrolled && edu.housing?.active && edu.housing.type !== 'rumah_ortu' ? `<span class="tag-pill cyan">${edu.housing.shortLabel}</span>` : ''}
          ${edu.beasiswa.aktif ? `<span class="tag-pill mint">Beasiswa</span>` : ''}
          ${edu.tuitionArrears ? `<span class="tag-pill red">Tunggakan</span>` : ''}
          ${state.char?.isBurnout ? `<span class="tag-pill red">Burnout</span>` : (state.char?.lowRestStreak === 1 ? `<span class="tag-pill amber">Tidur Tipis</span>` : '')}
        </div>
      </div>
      ${isEnrolled ? `
        <div class="kv-grid" style="margin-top:8px;">
          <div class="kv-box"><div class="kv-k">${edu.statusAktif === 'aktif_kuliah' ? 'IPK' : 'Nilai Rapor'}</div><div class="kv-v">${raporDisp}</div></div>
          <div class="kv-box"><div class="kv-k">Popularitas / BK</div><div class="kv-v">${edu.popularitas}% / ${edu.poinBK}</div></div>
        </div>
      ` : isPaud ? `
        <div class="kv-box" style="margin-top:8px;"><div class="kv-k">Keaktifan PAUD/TK</div><div class="kv-v">${edu.keaktifanPaud}%</div></div>
      ` : ''}
      ${state.char?.isBurnout ? `<div style="margin-top:8px;font-size:11.5px;color:var(--danger);font-weight:700;">Burnout aktif! Nilai rapor/IPK &amp; kesehatan terkena penalti sampai jam tidur ≥ 56 jam/minggu.</div>` : (state.char?.lowRestStreak === 1 ? `<div style="margin-top:8px;font-size:11.5px;color:var(--amber);font-weight:700;">Jam tidur tipis — rawan Burnout tahun depan bila tidak ditambah.</div>` : '')}
    </div>

    <div class="chip-row">
      <button class="chip-btn ${ctx.scSub === 'studi' ? 'active' : ''}" data-sc="studi">Studi</button>
      <button class="chip-btn ${ctx.scSub === 'les' ? 'active' : ''}" data-sc="les">Les</button>
      <button class="chip-btn ${ctx.scSub === 'ekskul' ? 'active' : ''}" data-sc="ekskul">Ekskul</button>
      <button class="chip-btn ${ctx.scSub === 'sosial' ? 'active' : ''}" data-sc="sosial">Sekolah & Geng</button>
    </div>
    ${ctx.scSub === 'studi' ? renderFocusHintStripHtml(state, 'sekolah') : ''}
    <div id="sc-body"></div>
  `;

  bindFocusHintLinks(root, ctx);
  root.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => {
    if (ctx.scSub !== b.dataset.sc) ctx.recordViewHistory?.();
    ctx.scSub = b.dataset.sc;
    ctx.refresh();
  }));
  const body = root.querySelector('#sc-body');

  if (ctx.scSub === 'studi') {
    const isSiswa = edu.statusAktif === 'aktif_sekolah';
    const isMahasiswa = edu.statusAktif === 'aktif_kuliah';
    const clinicCost = getCampusClinicCost(state);
    const canChooseSD = !isEnrolled && age >= 6 && edu.ijazahTertinggi === 'Belum Ada' && edu.statusAktif !== 'drop_out';
    const canChooseSMP = !isEnrolled && age >= 12 && edu.ijazahTertinggi === 'SD' && edu.statusAktif !== 'drop_out';
    const canChooseSMA = !isEnrolled && age >= 15 && edu.ijazahTertinggi === 'SMP' && edu.statusAktif !== 'drop_out';
    const canChooseKuliah = !isEnrolled && (edu.statusAktif === 'gap_year' || (age >= 18 && edu.ijazahTertinggi === 'SMA'));
    const curDegRank = getDegreeRankValue(edu.ijazahTertinggi);
    const canGradStudy = !isEnrolled && edu.statusAktif !== 'cuti_kuliah' && edu.statusAktif !== 'drop_out' && curDegRank >= 4;
    const hasS2Grad = (edu.ijazahList || []).some((x) => getDegreeRankValue(x) >= 5 && String(x).includes('S2'))
      || String(edu.ijazahTertinggi || '').includes('S2')
      || curDegRank >= 6;
    const hasHistoryRapor = Object.keys(edu.reportHistory || {}).length > 0;
    const degHistoryList = getEffectiveDegreeHistory(state);
    const pendingAdaptCount = getAvailableAdaptations(state).filter((a) => a.relevant && !a.owned).length;

    body.innerHTML = `
      <div class="menu-list">
        ${edu.tuitionArrears ? `
          <button class="menu-row" id="e-arrears"><div class="menu-left"><span class="menu-ico">${pxIcon('alert', 16)}</span><span class="menu-label">Selesaikan Tunggakan SPP/UKT</span></div><span class="tag-pill red">${rp(edu.tuitionArrears.amount)}</span></button>
        ` : ''}
        ${['pending', 'active', 'permit', 'exempt'].includes(edu.bondStatus) && edu.bondRule && edu.bondRule !== 'bebas' && edu.bondRule !== 'none' ? `
          <button class="menu-row" id="e-bond"><div class="menu-left"><span class="menu-ico">${pxIcon('scroll', 16)}</span><span class="menu-label">Ikatan Dinas (${edu.bondRule.startsWith('lpdp_') ? 'LPDP' : 'Wajib Pulang'})</span></div><span class="tag-pill amber">${edu.bondYearsLeft || 0} th</span></button>
        ` : ''}
        ${isEnrolled ? `
          <button class="menu-row" id="e-study"><div class="menu-left"><span class="menu-ico">${pxIcon('brain', 16)}</span><span class="menu-label">Belajar Lebih Giat</span></div><span class="chev">${pxIcon('chev', 12)}</span></button>
          <button class="menu-row" id="e-uks">
            <div class="menu-left"><span class="menu-ico">${pxIcon('med', 16)}</span><span class="menu-label">${isMahasiswa ? 'Klinik Kampus' : 'UKS'}</span></div>
            <span class="tag-pill ${isMahasiswa ? 'amber' : 'mint'}">${isMahasiswa ? rp(clinicCost) : 'Gratis'}</span>
          </button>
          <button class="menu-row" id="e-rapor">
            <div class="menu-left"><span class="menu-ico">${pxIcon('scroll', 16)}</span><span class="menu-label">${isMahasiswa ? 'Rapor / KHS per Semester' : 'Rapor & Laporan Sikap'}</span></div>
            <span class="tag-pill ${hasRaporValue ? 'cyan' : ''}">${hasRaporValue ? (isMahasiswa ? `IPK ${edu.ipk.toFixed(2)}` : `Rata ${edu.lastReportCard.avg}`) : 'Kosong'}</span>
          </button>
          ${isEnrolled && edu.institusi && !edu.institusi.isAbroad && edu.institusi.housingMode !== 'boarding_mandatory' && getHousingOptionsForSchool(state, edu.institusi).length > 1 ? `<button class="menu-row" id="e-housing"><div class="menu-left"><span class="menu-ico">${pxIcon('rumah', 16)}</span><span class="menu-label">Ganti Tempat Tinggal</span></div><span class="tag-pill cyan">${edu.housing?.shortLabel || 'Rumah Ortu'}</span></button>` : ''}
          ${isMahasiswa ? `<button class="menu-row" id="e-cuti"><div class="menu-left"><span class="menu-ico">${pxIcon('pause', 16)}</span><span class="menu-label">Ajukan Cuti Akademik</span></div><span class="chev">${pxIcon('chev', 12)}</span></button>` : ''}
          ${edu.jenjangAktif !== 'SD/MI' ? `<button class="menu-row" id="e-do"><div class="menu-left"><span class="menu-ico">${pxIcon('door', 16)}</span><span class="menu-label">Ajukan Drop Out (DO)</span></div><span class="tag-pill red">Risiko</span></button>` : ''}
        ` : edu.statusAktif === 'cuti_kuliah' ? `
          <button class="menu-row" id="e-resume"><div class="menu-left"><span class="menu-ico">${pxIcon('play', 16)}</span><span class="menu-label">Aktif Kuliah Kembali</span></div><span class="tag-pill mint">Lanjut</span></button>
        ` : edu.statusAktif === 'drop_out' ? `
          <button class="menu-row" id="e-paket"><div class="menu-left"><span class="menu-ico">${pxIcon('scroll', 16)}</span><span class="menu-label">Daftar Kejar Paket B / C</span></div><span class="tag-pill cyan">${rp(eraCost(1500000, year))}</span></button>
        ` : canChooseSD ? `
          <button class="menu-row" id="e-daftar-sd"><div class="menu-left"><span class="menu-ico">${pxIcon('school', 16)}</span><span class="menu-label">Pilih Sekolah Dasar (SD/MI)</span></div><span class="tag-pill mint">Pilih</span></button>
        ` : canChooseSMP ? `
          <button class="menu-row" id="e-daftar-smp"><div class="menu-left"><span class="menu-ico">${pxIcon('school', 16)}</span><span class="menu-label">Pilih Sekolah (SMP/MTs)</span></div><span class="tag-pill mint">Pilih</span></button>
        ` : canChooseSMA ? `
          <button class="menu-row" id="e-daftar-sma"><div class="menu-left"><span class="menu-ico">${pxIcon('school', 16)}</span><span class="menu-label">Pilih Sekolah (SMA/SMK/MA)</span></div><span class="tag-pill mint">Pilih</span></button>
        ` : canChooseKuliah ? `
          <button class="menu-row" id="e-daftar-kuliah"><div class="menu-left"><span class="menu-ico">${pxIcon('grad', 16)}</span><span class="menu-label">Pilih Perguruan Tinggi (${era.ptnName})</span></div><span class="tag-pill mint">Pilih</span></button>
        ` : canGradStudy ? `
          <button class="menu-row" id="e-grad-study"><div class="menu-left"><span class="menu-ico">${pxIcon('grad', 16)}</span><span class="menu-label">Lanjut Studi (Profesi / S2 / S3)</span></div><span class="tag-pill mint">${hasS2Grad ? 'S3 Buka' : 'Daftar'}</span></button>
        ` : `
          <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">${age < 6 ? 'SD dimulai usia 6 tahun.' : 'Pendidikan formal selesai.'}</div>
        `}
        ${!isEnrolled && hasHistoryRapor ? `
          <button class="menu-row" id="e-rapor"><div class="menu-left"><span class="menu-ico">${pxIcon('scroll', 16)}</span><span class="menu-label">Riwayat Rapor &amp; KHS</span></div><span class="chev">${pxIcon('chev', 12)}</span></button>
        ` : ''}
        ${degHistoryList.length > 0 ? `
          <button class="menu-row" id="e-diploma-archive"><div class="menu-left"><span class="menu-ico">${pxIcon('grad', 16)}</span><span class="menu-label">Arsip Ijazah</span></div><span class="tag-pill cyan">${degHistoryList.length} ijazah</span></button>
        ` : ''}
        ${pendingAdaptCount > 0 ? `
          <button class="menu-row" id="e-adapt-hub"><div class="menu-left"><span class="menu-ico">${pxIcon('globe', 16)}</span><span class="menu-label">Penyetaraan / Adaptasi Lintas Negara</span></div><span class="tag-pill amber">${pendingAdaptCount} jalur</span></button>
        ` : ''}
      </div>
      ${isEnrolled ? `
        <div class="section-bar" style="margin-top:8px;">
          <span class="section-title">Fokus Tahunan (Opsional)</span>
          <span class="tag-pill cyan">${edu.yearlyFocus ? (YEARLY_STUDY_FOCUS.find((f) => f.id === edu.yearlyFocus)?.label || 'Aktif') : 'Seimbang'}</span>
        </div>
        <div class="chip-row" style="flex-wrap:wrap;overflow:visible;">
          ${YEARLY_STUDY_FOCUS.map((f) => `
            <button class="chip-btn ${edu.yearlyFocus === f.id ? 'active' : ''}" data-yfocus="${f.id}" title="${f.shortDesc}">
              ${f.label} <span style="opacity:.72;font-weight:600;">(${f.shortDesc})</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
      ${isSiswa ? `
        <div class="section-bar">
          <span class="section-title">Olimpiade & Kompetisi</span>
        </div>
        <div class="menu-list">
          ${getOlympiadsForLevel(edu.jenjangAktif).map((comp) => {
            const elig = getOlympiadEligibility(state, comp.id);
            const entered = elig.alreadyEntered;
            const locked = !elig.canJoin;
            return `
              <button class="menu-row oly-card ${locked ? 'locked' : ''}" data-oly="${comp.id}" ${locked ? 'disabled' : ''}>
                <div class="oly-card-main">
                  <div class="oly-card-head">
                    <span class="menu-ico">${iconFor(comp.ico, 16)}</span>
                    <div style="min-width:0;flex:1;">
                      <div class="menu-label">${comp.name}</div>
                      ${!entered && locked ? `<div class="oly-lock-reason">${pxIcon('lock', 11)} ${elig.reason}</div>` : ''}
                      ${!entered && !locked ? `<div class="oly-ok-meta">${elig.subjectName}: ${elig.score}</div>` : ''}
                    </div>
                    ${!locked ? `<span class="chev">${pxIcon('chev', 12)}</span>` : ''}
                  </div>
                  ${entered ? `<div class="oly-stamp-wrap"><span class="oly-stamp ${elig.yearResult?.medal ? 'won' : ''}">${elig.yearResult.stampText}</span></div>` : ''}
                </div>
              </button>`;
          }).join('')}
        </div>
      ` : ''}
      ${((isSiswa && ['SMA/MA', 'SMK'].includes(edu.jenjangAktif) && (edu.kelasAtauSemester || 0) >= 10) || edu.statusAktif === 'gap_year') ? renderPostGradRoadmapHtml(state) : ''}
    `;

    body.querySelector('#rm-open-plans')?.addEventListener('click', () => {
      if (ctx.navigateTo) {
        ctx.navigateTo({ tab: 'school', karirMain: 'rencana' });
      } else {
        ctx.karirMain = 'rencana';
        ctx.refresh();
      }
    });
    body.querySelectorAll('[data-yfocus]').forEach((b) => b.addEventListener('click', () => {
      const next = edu.yearlyFocus === b.dataset.yfocus ? null : b.dataset.yfocus;
      const res = setYearlyFocus(state, next);
      ctx.toast(res.msg);
      ctx.save();
      ctx.refresh();
    }));
    body.querySelector('#e-arrears')?.addEventListener('click', () => { ctx.openModal({ type: 'tuition_arrears', arrears: edu.tuitionArrears }); });
    body.querySelector('#e-bond')?.addEventListener('click', () => { ctx.openModal({ type: 'abroad_bond_permit' }); });
    body.querySelector('#e-study')?.addEventListener('click', () => ctx.confirmAction({ category: 'BELAJAR', ribbonTone: 'mint', ico: 'brain', title: 'Belajar Lebih Giat', prompt: 'Selesaikan mini-game otak untuk menaikkan Kecerdasan & nilai?', cost: 0, cta: 'Mulai Mini-Game', onConfirm: () => actionStudyHard(state) }));
    body.querySelector('#e-rapor')?.addEventListener('click', () => { ctx.openModal({ type: 'report_card', report: edu.lastReportCard || null }); });
    body.querySelector('#e-uks')?.addEventListener('click', () => ctx.confirmAction({
      category: isMahasiswa ? 'KLINIK KAMPUS' : 'UKS SEKOLAH',
      ribbonTone: 'red',
      ico: 'med',
      title: isMahasiswa ? 'Klinik Kampus' : 'UKS Sekolah',
      prompt: isMahasiswa ? `Periksa kesehatan di Klinik Kampus (${rp(clinicCost)})?` : 'Istirahat dan periksa gratis di UKS sekolah?',
      cost: isMahasiswa ? clinicCost : 0,
      cta: isMahasiswa ? 'Berobat ke Klinik Kampus' : 'Pergi ke UKS',
      onConfirm: (pay) => actionUks(state, pay)
    }));
    body.querySelector('#e-housing')?.addEventListener('click', () => { ctx.openModal({ type: 'student_housing_change' }); });
    body.querySelector('#e-cuti')?.addEventListener('click', () => ctx.confirmAction({ category: 'PENDIDIKAN', ico: 'pause', title: 'Ajukan Cuti Akademik', prompt: 'Ambil cuti kuliah satu tahun?', cost: 0, cta: 'Ajukan Cuti', onConfirm: () => actionCutiKuliah(state) }));
    body.querySelector('#e-resume')?.addEventListener('click', () => ctx.confirmAction({ category: 'PENDIDIKAN', ico: 'play', title: 'Aktif Kuliah Kembali', prompt: 'Lanjutkan studi kuliahmu di semester baru?', cost: 0, cta: 'Aktif Kembali', onConfirm: () => actionResumeKuliah(state) }));
    body.querySelector('#e-do')?.addEventListener('click', () => ctx.confirmAction({ category: 'PENDIDIKAN', ribbonTone: 'red', ico: 'door', title: 'Ajukan Drop Out (DO)', prompt: 'Yakin ingin keluar permanen dari jenjang pendidikan ini?', cost: 0, cta: 'Ya, Drop Out', onConfirm: () => actionRequestDropOut(state) }));
    body.querySelector('#e-paket')?.addEventListener('click', () => ctx.confirmAction({ category: 'PENDIDIKAN', ico: 'scroll', title: 'Daftar Kejar Paket B / C', prompt: 'Ikuti ujian penyetaraan ijazah sekarang?', cost: 0, cta: 'Daftar Sekarang', onConfirm: () => actionKejarPaket(state) }));
    body.querySelector('#e-daftar-sd')?.addEventListener('click', () => {
      ctx.openModal({ type: 'edu_transition', nextLevel: 'SD', title: 'Pilih Sekolah Dasar (SD/MI)', closable: true });
    });
    body.querySelector('#e-daftar-smp')?.addEventListener('click', () => {
      ctx.openModal({ type: 'edu_transition', nextLevel: 'SMP', title: 'Pilih Sekolah (SMP/MTs)', closable: true });
    });
    body.querySelector('#e-daftar-sma')?.addEventListener('click', () => {
      ctx.openModal({ type: 'edu_transition', nextLevel: 'SMA', title: 'Pilih Sekolah (SMA/SMK/MA)', closable: true });
    });
    body.querySelector('#e-daftar-kuliah')?.addEventListener('click', () => {
      ctx.openModal({ type: 'edu_transition', nextLevel: 'KULIAH', title: `Pilih Perguruan Tinggi (${era.ptnName})`, closable: true });
    });
    body.querySelector('#e-grad-study')?.addEventListener('click', () => {
      ctx.openModal({ type: 'grad_study_hub', _degree: hasS2Grad ? 'S3' : 'S2' });
    });
    body.querySelector('#e-diploma-archive')?.addEventListener('click', () => {
      ctx.openModal({ type: 'diploma_archive' });
    });
    body.querySelector('#e-adapt-hub')?.addEventListener('click', () => {
      ctx.openModal({ type: 'adaptation_hub' });
    });
    body.querySelectorAll('[data-oly]').forEach((b) => b.addEventListener('click', () => {
      const comp = OLYMPIAD_LIST.find((x) => x.id === b.dataset.oly);
      if (!comp) return;
      const elig = getOlympiadEligibility(state, comp.id);
      if (!elig.canJoin) { ctx.toast(elig.reason); return; }
      ctx.confirmAction({
        category: 'OLIMPIADE & KOMPETISI', ribbonTone: 'mint', ico: comp.ico,
        title: `${comp.name} — Tingkat Kabupaten`,
        prompt: `Syarat terpenuhi (${elig.subjectName}: ${elig.score}). Menang juara 1–3 mendapat medali, hadiah uang, dan lanjut jenjang berikutnya.`,
        cost: 0, cta: 'Mulai Lomba',
        onConfirm: () => actionStartOlympiad(state, comp.id, 0)
      });
    }));
  }

  else if (ctx.scSub === 'les') {
    renderLesPanel(body, state, ctx);
  }

  else if (ctx.scSub === 'ekskul') {
    const isUni = edu.statusAktif === 'aktif_kuliah';
    const clubLabel = isUni ? 'UKM' : 'Ekskul';
    const locked = age < 12 || !isEnrolled || ['SD/MI', 'PAUD/TK'].includes(edu.jenjangAktif);
    const availableClubs = getAvailableEkskulForState(state);
    const activeClubs = isEnrolled ? (edu.ekskulAktif || []) : [];

    body.innerHTML = `
      ${!isEnrolled ? `
        <div class="panel-card" style="font-size:12px;">
          ${pxIcon('lock', 14)} Kamu sedang tidak aktif sekolah atau kuliah. Keanggotaan ekskul otomatis selesai saat lulus, tetapi level ekskul yang sudah dicapai tetap tersimpan.
        </div>
      ` : ''}
      ${activeClubs.length ? `
        <div class="section-bar"><span class="section-title">${clubLabel} Aktif (${activeClubs.length}/2)</span></div>
        <div class="menu-list">
          ${activeClubs.map((k) => {
            const meta = getEkskulLevelMeta(k.xp || 0);
            const xpTxt = meta.nextMinXp ? `${meta.xp}/${meta.nextMinXp} XP` : `${meta.xp} XP · MAX`;
            return `
              <div class="panel-card" style="margin:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong>${k.name}</strong>
                  <span class="tag-pill cyan">Lv. ${meta.level} · ${meta.label}</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;display:flex;justify-content:space-between;gap:6px;">
                  <span>${k.jabatan || meta.jabatan} · Tahun ke-${k.tahunAktif || 1}</span>
                  <span>${xpTxt}</span>
                </div>
                <div style="height:6px;background:var(--surface-2, #E6ECFA);border-radius:4px;overflow:hidden;margin-top:5px;">
                  <div style="height:100%;width:${meta.progressPct}%;background:var(--accent, #2D4ED8);transition:width 0.25s;"></div>
                </div>
                <div class="seg-row" style="margin-top:8px;">
                  <button class="btn-sec" data-train="${k.id}">Latihan (+XP)</button>
                  <button class="btn-danger" data-join="${k.id}">Keluar</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
      ${isUni ? `
        <div class="section-bar"><span class="section-title">Kaderisasi &amp; Alumni</span></div>
        <div class="menu-list">
          <button class="menu-row" id="e-kader"><div class="menu-left"><span class="menu-ico">${pxIcon('bank', 16)}</span><span class="menu-label">${edu.kaderisasiAlumni.aktif ? edu.kaderisasiAlumni.nama : 'Ikut Kaderisasi Kampus'}</span></div><span class="tag-pill ${edu.kaderisasiAlumni.aktif ? 'mint' : ''}">${edu.kaderisasiAlumni.aktif ? 'Aktif' : 'Daftar'}</span></button>
        </div>
      ` : ''}
      <div class="section-bar"><span class="section-title">Daftar ${clubLabel}</span></div>
      <div class="menu-list">
        ${availableClubs.map((e) => {
          const active = activeClubs.some((x) => x.id === e.id);
          return `<button class="menu-row ${locked ? 'locked' : ''}" data-join="${e.id}" ${locked ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('trophy', 16)}</span>
              <span class="menu-label">${e.name}${e.xp > 0 ? ` <span style="font-size:11px;color:var(--text-muted);font-weight:700;">· Lv.${e.level}</span>` : ''}</span>
            </div>
            <span class="tag-pill ${active ? 'mint' : ''}">${active ? 'Aktif' : locked ? (!isEnrolled ? 'Tamat' : 'SMP+') : 'Gabung'}</span>
          </button>`;
        }).join('')}
      </div>`;
    body.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => {
      const ex = availableClubs.find((x) => x.id === b.dataset.join) || EKSKUL_CATALOG.find((x) => x.id === b.dataset.join);
      const active = activeClubs.some((x) => x.id === b.dataset.join);
      ctx.confirmAction({
        category: clubLabel.toUpperCase(),
        ico: 'trophy',
        title: ex?.name || clubLabel,
        prompt: active
          ? `Keluar dari ${ex?.name}? Level yang sudah dicapai tetap tersimpan.`
          : `Bergabung di ${ex?.name}${ex?.xp > 0 ? ` (lanjut dari Lv. ${ex.level} · ${ex.levelLabel})` : ''}?`,
        cost: 0,
        cta: active ? `Keluar ${clubLabel}` : `Daftar ${clubLabel}`,
        onConfirm: () => actionJoinEkskul(state, b.dataset.join)
      });
    }));
    body.querySelectorAll('[data-train]').forEach((b) => b.addEventListener('click', () => {
      const k = activeClubs.find((x) => x.id === b.dataset.train);
      ctx.confirmAction({
        category: `LATIHAN ${clubLabel.toUpperCase()}`,
        ico: 'bolt',
        title: k?.name || 'Latihan',
        prompt: `Ikuti latihan ${k?.name} untuk menambah XP dan menaikkan level?`,
        cost: 0,
        cta: 'Mulai Latihan',
        onConfirm: () => actionTrainEkskul(state, b.dataset.train)
      });
    }));
    body.querySelector('#e-kader')?.addEventListener('click', () => ctx.confirmAction({ category: 'IKATAN ALUMNI', ico: 'bank', title: 'Kaderisasi Kampus', prompt: 'Ikuti seleksi kaderisasi organisasi kampus?', cost: 0, cta: 'Ikut Kaderisasi', onConfirm: () => actionJoinKaderisasi(state) }));
  }

  else if (ctx.scSub === 'sosial') {
    if (!isEnrolled) {
      body.innerHTML = `<div class="panel-card">${pxIcon('lock', 14)} Tersedia saat aktif di sekolah atau kampus.</div>`;
    } else {
      body.innerHTML = `
        <div class="section-bar"><span class="section-title">Guru / Dosen</span></div>
        <div class="menu-list">
          ${(edu.teachers || []).map((t) => `<button class="menu-row" data-open-npc="${t.id}"><div class="menu-left"><span class="menu-ico">${pxIcon('people', 16)}</span><span class="menu-label">${t.name} (${t.role})</span></div><span class="tag-pill">${t.closeness}%</span></button>`).join('')}
        </div>
        <div class="section-bar">
          <span class="section-title">Teman Sekelas</span>
          <span class="tag-pill cyan">${(edu.classmates || []).length} akrab${edu.classSize ? ` · ${edu.classSize} sekelas` : ''}</span>
        </div>
        <div class="menu-list">
          ${(edu.classmates || []).map((c) => {
            const linked = state.npcs.find((n) => n.id === c.id) || null;
            const ref = linked || c;
            const inRel = Boolean(linked);
            const relBadge = linked?.group === 'partner'
              ? '<span class="tag-pill mint">Pacar</span>'
              : linked?.isBestFriend
                ? '<span class="tag-pill cyan">Sahabat</span>'
                : linked?.isEnemy
                  ? '<span class="tag-pill red">Musuh</span>'
                  : inRel
                    ? '<span class="tag-pill mint">Teman</span>'
                    : '';
            const roleTag = ref.classRole || ref.role || 'Teman Sekelas';
            const metaParts = [roleTag, `${ref.age || age} th`];
            if (ref.nickname && ref.nickname !== ref.name) metaParts.push(`"${ref.nickname}"`);
            if (ref.religion) metaParts.push(ref.religion);
            const showAskOut = canAskOutNpc(state, ref);
            return `<div class="panel-card" style="padding:8px 10px;margin-bottom:6px;">
              <button class="menu-row" style="border:none;background:transparent;padding:0;box-shadow:none;" data-open-npc="${ref.id}">
                <div class="menu-left">
                  <span class="menu-ico">${pxIcon('school', 16)}</span>
                  <div style="min-width:0;text-align:left;">
                    <div class="menu-label">${ref.name} ${relBadge}${ref.isLegacyFriend ? ' <span class="tag-pill mint">Teman Lama</span>' : ''}</div>
                    <div style="font-size:11px;color:var(--text-muted);">${metaParts.join(' · ')}</div>
                  </div>
                </div>
                <span class="tag-pill">${ref.closeness}%</span>
              </button>
              ${!inRel || showAskOut ? `
                <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
                  ${!inRel ? `<button class="chip-btn" data-qfriend="${ref.id}">Ajak Berteman</button>` : ''}
                  ${showAskOut ? `<button class="chip-btn" data-qdate="${ref.id}">${age < 18 ? 'Ajak Pacaran' : 'Tembak / Pacaran'}</button>` : ''}
                </div>
              ` : ''}
            </div>`;
          }).join('')}
        </div>
        ${age >= 12 ? `
          <div class="section-bar"><span class="section-title">Lingkaran Pergaulan</span><span class="tag-pill cyan">${edu.clique || 'Belum Gabung'}</span></div>
          <div class="chip-row" style="flex-wrap:wrap;overflow:visible;">
            ${CLIQUES.map((cl) => `<button class="chip-btn ${edu.clique === cl.name ? 'active' : ''}" data-clq="${cl.id}">${cl.name}</button>`).join('')}
          </div>
        ` : ''}`;
      body.querySelectorAll('[data-open-npc]').forEach((b) => b.addEventListener('click', () => { ctx.openModal({ type: 'profile_npc', npcId: b.dataset.openNpc }); }));
      body.querySelectorAll('[data-qfriend]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.showActionOutcome(performRoleRelAction(state, b.dataset.qfriend, 'add_friend'));
      }));
      body.querySelectorAll('[data-qdate]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.showActionOutcome(performRoleRelAction(state, b.dataset.qdate, 'ask_out'));
      }));
      body.querySelectorAll('[data-clq]').forEach((b) => b.addEventListener('click', () => { ctx.showActionOutcome(actionJoinClique(state, b.dataset.clq)); }));
    }
  }
}

// ===== 3. ASET & KEUANGAN =====
export function renderAssetsTab(el, state, ctx) {
  renderAssetsTabScreen(el, state, ctx);
}

// ===== 4. RELASI =====
export function renderRelTab(el, state, ctx) {
  const npcs = Array.isArray(state.npcs) ? state.npcs : [];
  const hasLivingParents = getParents(state).length > 0;
  const coreFamGroups = new Set(['parents', 'step_parents', 'partner', 'children', 'step_children', 'siblings', 'step_siblings', 'grandparents', 'in_laws']);
  const livingCoreFam = npcs.filter((n) => n && n.alive && !n.abandoned && coreFamGroups.has(n.group));
  const extraGreetContacts = npcs.filter((n) => (
    n && n.alive && !n.abandoned && (
      n.group === 'grandchildren'
      || (n.group === 'friends' && n.inRelasi !== false && !n.isEnemy && (n.isBestFriend || (n.closeness ?? 0) >= 55))
    )
  ));
  const greetableCount = livingCoreFam.length + extraGreetContacts.length;
  const familyGatherUsed = getQuotaCount(state.quotas?.act || {}, 'family_gather') >= 1;
  const inJail = isInPrison(state);
  const distantTargets = getDistantRelativesForMudik(state);
  const descendants = npcs.filter((n) => n && (n.group === 'children' || n.group === 'step_children' || n.group === 'grandchildren'));
  const descendantsCount = descendants.length;
  const livingChildrenCount = descendants.filter((n) => n.alive && (n.group === 'children' || n.group === 'step_children')).length;
  const livingGrandchildrenCount = descendants.filter((n) => n.alive && n.group === 'grandchildren').length;
  const canSetLiving = state.char.age >= 18 && hasLivingParents && state.char.kkStatus !== 'dicoret';
  const relQuery = String(ctx._relQuery || '').trim().toLowerCase();
  const relCat = ctx._relCat || 'semua';

  const greetLocked = familyGatherUsed || inJail || greetableCount === 0;
  const greetBadge = inJail
    ? 'Di Lapas'
    : familyGatherUsed
      ? 'Sudah th ini'
      : greetableCount === 0
        ? 'Kosong'
        : '1×/th';
  const greetSub = greetableCount > 0
    ? `${greetableCount} keluarga & teman dekat`
    : 'Belum ada kontak dekat';

  el.innerHTML = `
    ${renderFocusHintStripHtml(state, 'relasi')}
    <div class="rel-filter-bar">
      <input type="search" class="rel-search-input" id="rel-search" placeholder="Cari kontak..." value="${esc(ctx._relQuery || '')}" aria-label="Cari kontak relasi" />
      <select class="rel-cat-select" id="rel-cat-filter" aria-label="Filter kategori relasi">
        <option value="semua"${relCat === 'semua' ? ' selected' : ''}>Semua Kategori</option>
        <option value="partner"${relCat === 'partner' ? ' selected' : ''}>Pasangan</option>
        <option value="children"${relCat === 'children' ? ' selected' : ''}>Anak</option>
        <option value="family"${relCat === 'family' ? ' selected' : ''}>Keluarga</option>
        <option value="friends"${relCat === 'friends' ? ' selected' : ''}>Sahabat &amp; Teman</option>
        <option value="exes"${relCat === 'exes' ? ' selected' : ''}>Mantan &amp; Fling</option>
        <option value="pets"${relCat === 'pets' ? ' selected' : ''}>Peliharaan</option>
        <option value="late"${relCat === 'late' ? ' selected' : ''}>Mendiang</option>
      </select>
    </div>
    <div class="rel-quick-grid" aria-label="Aksi Cepat Relasi">
      <button type="button" class="rel-quick-btn is-primary ${greetLocked ? 'locked' : ''}" id="rel-family-gather" ${greetLocked ? 'disabled' : ''}>
        <div class="rel-quick-top">
          <span class="menu-ico">${pxIcon('heart', 15)}</span>
          <span class="tag-pill ${greetLocked ? '' : 'mint'}">${esc(greetBadge)}</span>
        </div>
        <div class="rel-quick-title">Sapa Semua Kontak</div>
        <div class="rel-quick-sub">${esc(greetSub)}</div>
      </button>
      ${!inJail && distantTargets.length > 0 ? `
        <button type="button" class="rel-quick-btn is-accent" id="rel-mudik-btn">
          <div class="rel-quick-top">
            <span class="menu-ico">${pxIcon('map', 15)}</span>
            <span class="tag-pill amber">${distantTargets.length} LDR</span>
          </div>
          <div class="rel-quick-title">Mudik / Kunjungi (${distantTargets.length})</div>
          <div class="rel-quick-sub">Temui kontak beda kota/negara</div>
        </button>
      ` : ''}
      <button type="button" class="rel-quick-btn" id="rel-tree">
        <div class="rel-quick-top">
          <span class="menu-ico">${pxIcon('tree', 15)}</span>
          <span class="chev">${pxIcon('chev', 11)}</span>
        </div>
        <div class="rel-quick-title">Pohon Keluarga</div>
        <div class="rel-quick-sub">Lihat silsilah generasi</div>
      </button>
      ${descendantsCount > 0 ? `
        <button type="button" class="rel-quick-btn is-accent" id="rel-children-hub">
          <div class="rel-quick-top">
            <span class="menu-ico">${pxIcon('people', 15)}</span>
            <span class="tag-pill cyan">${descendantsCount}</span>
          </div>
          <div class="rel-quick-title">Hub Anak &amp; Cucu</div>
          <div class="rel-quick-sub">${livingChildrenCount} anak${livingGrandchildrenCount > 0 ? ` · ${livingGrandchildrenCount} cucu` : ''}</div>
        </button>
      ` : ''}
    </div>
    <div id="rel-sections-mount">
    ${(() => {
      const bfCount = npcs.filter((n) => n.alive && n.isBestFriend).length;
      const enemyCount = npcs.filter((n) => n.alive && n.group === 'friends' && n.isEnemy).length;
      const familyKeys = new Set([
        'parents', 'step_parents', 'siblings', 'step_siblings',
        'grandparents', 'grandchildren', 'nieces', 'extended', 'in_laws'
      ]);
      const matchQuery = (n) => {
        if (!relQuery) return true;
        return `${n.name || ''} ${n.nickname || ''} ${n.role || ''} ${n.classRole || ''} ${n.job || ''}`.toLowerCase().includes(relQuery);
      };
      const renderNpcRow = (n) => {
        const gapYrs = n.alive && n.group !== 'pets' && n.group !== 'late' ? getYearsSinceContact(state, n) : 0;
        let extraTags = '';
        if (n.alive && n.group === 'partner') {
          const loc = getPartnerLocationStatus(state, n);
          extraTags = `<span class="tag-pill ${esc(loc.badgeTone)}">${esc(loc.label)}</span>`;
          if (n.visa?.code) extraTags += `<span class="tag-pill cyan">${esc(n.visa.code)}</span>`;
        } else if (n.alive && n.group === 'children') {
          extraTags = (n.isOutOfWedlock && !n.acknowledged)
            ? '<span class="tag-pill amber">Luar Nikah</span>'
            : (n.birthStatus === 'resmi' ? '<span class="tag-pill mint">Resmi</span>' : '');
        } else if (n.alive && n.group === 'exes') {
          if (n.hasChildWithPlayer) extraTags += '<span class="tag-pill amber">Orang Tua Anak</span>';
          else if (n.exKind === 'fling') extraTags += '<span class="tag-pill cyan">Fling</span>';
        }
        if (n.alive && (n.autoMaintain === 'santai' || n.autoMaintain === 'hangat')) {
          extraTags += '<span class="tag-pill mint">Otomatis</span>';
        }
        const subMeta = n.group === 'children' && n.otherParentName
          ? ` · Bersama ${esc(n.otherParentName)}`
          : '';
        const closeVal = Math.max(0, Math.min(100, Math.round(Number(n.closeness ?? 50))));
        return `
        <button class="npc-row" data-npc="${esc(n.id)}">
          <div class="avatar-frame sm"><canvas data-npccv="${esc(n.id)}"></canvas></div>
          <div class="npc-info">
            <div class="npc-name">${esc(n.name)} ${n.isBestFriend ? '<span class="tag-pill cyan">Sahabat</span>' : ''}${n.isEnemy ? '<span class="tag-pill red">Musuh</span>' : ''}${extraTags}${gapYrs >= 2 ? `<span class="tag-pill amber">Tak disapa ${gapYrs} th</span>` : ''}</div>
            <div class="npc-role">${esc(n.classRole || n.role)}${n.nickname && n.nickname !== n.name ? ` ("${esc(n.nickname)}")` : ''} · ${n.age} th${subMeta}</div>
            ${n.alive ? `<div class="mini-bar"><div class="mini-fill" style="width:${closeVal}%;background:${barColor(closeVal)};"></div></div>` : ''}
          </div>
          <span class="chev">${pxIcon('chev', 12)}</span>
        </button>`;
      };
      const sections = [
        { key: 'partner', title: 'Pasangan', items: npcs.filter((n) => n.group === 'partner' && matchQuery(n)) },
        { key: 'children', title: 'Anak', items: npcs.filter((n) => (n.group === 'children' || n.group === 'step_children') && matchQuery(n)) },
        {
          key: 'family',
          title: 'Keluarga',
          actionHtml: canSetLiving
            ? `<button type="button" class="rel-living-chip" id="rel-living">${pxIcon(state.char.livingWithParents ? 'rumah' : 'bag', 12)} ${state.char.livingWithParents ? 'Ikut Ortu' : 'Mandiri'}</button>`
            : '',
          items: REL_GROUPS
            .filter((g) => familyKeys.has(g.key))
            .flatMap((g) => npcs.filter((n) => n.group === g.key && matchQuery(n)))
        },
        {
          key: 'friends',
          title: 'Sahabat & Teman',
          badge: `Sahabat ${bfCount}/2${enemyCount ? ` · ${enemyCount} Musuh` : ''}`,
          items: npcs
            .filter((n) => n.group === 'friends' && n.inRelasi !== false && matchQuery(n))
            .sort((a, b) => Number(Boolean(b.isBestFriend)) - Number(Boolean(a.isBestFriend)) || (b.closeness ?? 0) - (a.closeness ?? 0))
        },
        { key: 'exes', title: 'Mantan & Fling', items: npcs.filter((n) => n.group === 'exes' && matchQuery(n)) },
        { key: 'pets', title: 'Peliharaan', items: npcs.filter((n) => n.group === 'pets' && matchQuery(n)) },
        { key: 'late', title: 'Mendiang', items: npcs.filter((n) => n.group === 'late' && matchQuery(n)) }
      ].filter((sec) => relCat === 'semua' || sec.key === relCat);
      const html = sections.map((sec) => {
        if (!sec.items.length) return '';
        return `
          <div class="section-bar">
            <span class="section-title">${esc(sec.title)}</span>
            <div class="rel-sec-right">
              ${sec.badge ? `<span class="tag-pill cyan">${esc(sec.badge)}</span>` : ''}
              ${sec.actionHtml || ''}
            </div>
          </div>
          <div class="menu-list">${sec.items.map(renderNpcRow).join('')}</div>`;
      }).join('');
      return html || `<div class="panel-card" style="font-size:12px;color:var(--text-muted);text-align:center;">Tidak ada kontak yang cocok dengan pencarianmu.</div>`;
    })()}
    </div>
  `;

  bindFocusHintLinks(el, ctx);
  el.querySelector('#rel-search')?.addEventListener('input', (e) => {
    ctx._relQuery = e.target.value;
    renderRelTab(el, state, ctx);
    const inp = el.querySelector('#rel-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelector('#rel-cat-filter')?.addEventListener('change', (e) => {
    ctx._relCat = e.target.value;
    renderRelTab(el, state, ctx);
  });
  el.querySelector('#rel-mudik-btn')?.addEventListener('click', () => {
    ctx.openModal({ type: 'mudik_visit_modal' });
  });
  el.querySelector('#rel-family-gather')?.addEventListener('click', () => {
    ctx.runAction(() => {
      if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menyapa semua kontak selama di lapas.' };
      if (getQuotaCount(state.quotas?.act || {}, 'family_gather') >= 1) {
        return { ok: false, msg: 'Sapa Semua Kontak sudah dilakukan tahun ini.' };
      }
      const boostExtras = (list) => {
        for (const c of list) {
          c.closeness = Math.max(0, Math.min(100, (c.closeness ?? 50) + (c.isBestFriend ? 6 : 5)));
          c.trust = Math.max(0, Math.min(100, (c.trust ?? 55) + 2));
          markNpcContact(state, c);
        }
      };
      if (livingCoreFam.length > 0) {
        const res = gatherAndGreetFamily(state);
        if (!res?.ok) return res;
        if (extraGreetContacts.length > 0) {
          boostExtras(extraGreetContacts);
          const total = (res.count || livingCoreFam.length) + extraGreetContacts.length;
          res.count = total;
          res.msg = `Berhasil menyapa ${total} kontak (${livingCoreFam.length} keluarga inti & ${extraGreetContacts.length} teman/cucu)!`;
        } else {
          res.msg = `Berhasil menyapa ${res.count || livingCoreFam.length} kontak keluarga inti!`;
        }
        res.inline = true;
        return res;
      }
      if (extraGreetContacts.length === 0) {
        return { ok: false, msg: 'Belum ada kontak keluarga atau teman dekat yang bisa disapa.' };
      }
      if (!state.quotas) state.quotas = { act: {} };
      if (!state.quotas.act) state.quotas.act = {};
      bumpQuota(state.quotas.act, 'family_gather');
      boostExtras(extraGreetContacts);
      if (state.char?.stats) {
        state.char.stats.kebahagiaan = Math.max(0, Math.min(100, (state.char.stats.kebahagiaan ?? 50) + 5));
        state.char.stats.stres = Math.max(0, Math.min(100, (state.char.stats.stres ?? 20) - 3));
      }
      return {
        ok: true,
        inline: true,
        count: extraGreetContacts.length,
        msg: `Berhasil menyapa ${extraGreetContacts.length} teman dekat & cucu!`
      };
    });
  });
  el.querySelector('#rel-tree')?.addEventListener('click', () => { ctx.openModal({ type: 'family_tree' }); });
  el.querySelector('#rel-children-hub')?.addEventListener('click', () => { ctx.openModal({ type: 'children_hub_modal' }); });
  el.querySelector('#rel-living')?.addEventListener('click', () => { ctx.openModal({ type: 'living_choice' }); });
  el.querySelectorAll('[data-npccv]').forEach((cv) => {
    const npc = npcs.find((n) => n.id === cv.dataset.npccv);
    if (npc) drawPixelAvatar(cv, npc);
  });
  el.querySelectorAll('[data-npc]').forEach((b) => b.addEventListener('click', () => {
    ctx.openModal({ type: 'profile_npc', npcId: b.dataset.npc });
  }));
}

// ===== 5. AKTIVITAS (PILIHAN MUNCUL SEBAGAI POP UP — TANPA PINDAH HALAMAN) =====
let activeActHoldTimer = null;

export function renderActivitiesTab(el, state, ctx) {
  if (activeActHoldTimer) {
    clearTimeout(activeActHoldTimer);
    activeActHoldTimer = null;
  }
  const age = Number(state.char?.age) || 0;
  const cat = ctx.actCat || 'semua';
  const imprisoned = isInPrison(state);
  const abroadNow = Boolean(state?.char?.country && state.char.country !== 'Indonesia');
  const activeGrievances = getActiveLegalGrievances(state);
  const hauntedCount = (state.finance?.properties || []).filter((p) => p && p.haunted).length;
  const PRISON_ALLOWED_IDS = new Set(['doctor', 'spiritual_hub', 'pray', 'mind_body', 'will', 'surrender']);

  const allMenuItems = ACTIVITY_HUB_SECTIONS.flatMap((sec) => sec.items);

  const isLockedItem = (item) => {
    if (imprisoned && !PRISON_ALLOWED_IDS.has(item.id)) return 'Di Lapas';
    if (age < (item.minAge || 0)) return `Min ${item.minAge} th`;
    if (item.requireFame && !isFameUnlocked(state)) return 'Belum Terkenal';
    if (item.requireRoyal && !state.char?.isRoyal) return 'Khusus Trah';
    if (item.requireElite && !isHighSocietyUnlocked(state)) return 'Khusus Elite';
    return null;
  };

  const getItemTitle = (item) => {
    if (abroadNow && item.abroadTitle) return item.abroadTitle;
    return item.title || item.name || item.id;
  };

  const getItemSub = (item) => {
    if (abroadNow && item.id === 'cfd') return 'Jalan santai, lari pagi & kulineran taman kota';
    if (item.id === 'lawsuit') {
      return activeGrievances.length > 0
        ? `${activeGrievances.length} kasus hukum aktif siap diajukan ke pengadilan`
        : 'Belum ada sengketa aktif — kasus nyata muncul otomatis';
    }
    if (item.id === 'mystic_hub') {
      return hauntedCount > 0
        ? `${hauntedCount} properti angker siap diruwat atau dibuat konten uji nyali`
        : item.sub;
    }
    return item.sub || '';
  };

  const getItemBadgeHtml = (item, lockMsg) => {
    if (lockMsg) return `<span class="tag-pill">${esc(lockMsg)}</span>`;
    if (item.id === 'lawsuit' && activeGrievances.length > 0) {
      return `<span class="act-live-badge is-alert">${activeGrievances.length} Kasus</span>`;
    }
    if (item.id === 'mystic_hub' && hauntedCount > 0) {
      return `<span class="act-live-badge is-mystic">${hauntedCount} Angker</span>`;
    }
    return '';
  };

  const openActivityItem = (aid) => {
    const found = allMenuItems.find((x) => x.id === aid);
    if (aid === 'fitness' || aid === 'jogging' || aid === 'gym') { ctx.openModal({ type: 'fitness_hub' }); return; }
    if (aid === 'appearance_hub') { ctx.openModal({ type: 'appearance_hub' }); return; }
    if (aid === 'chance_hub') { ctx.openModal({ type: 'chance_hub' }); return; }
    if (aid === 'spiritual_hub') { ctx.openModal({ type: 'spiritual_hub' }); return; }
    if (aid === 'mystic_hub') { ctx.openModal({ type: 'mystic_hub' }); return; }
    if (aid === 'crime') { ctx.openModal({ type: 'underworld_dashboard' }); return; }
    if (aid === 'fame') { ctx.openModal({ type: 'fame_dashboard' }); return; }
    if (aid === 'royalty') { ctx.openModal({ type: 'keraton_dashboard' }); return; }
    if (aid === 'high_society') { ctx.openModal({ type: 'elite_dashboard' }); return; }
    if (aid === 'fishing') { ctx.openModal({ type: 'fishing_minigame_modal' }); return; }
    if (found?.openType && found.openType !== 'activity_options') {
      ctx.openModal({ type: found.openType });
      return;
    }
    ctx.openModal({ type: 'activity_options', actId: aid });
  };

  const renderActRow = (item) => {
    const lockMsg = isLockedItem(item);
    const title = getItemTitle(item);
    const sub = getItemSub(item);
    const badgeHtml = getItemBadgeHtml(item, lockMsg);
    return `
      <div class="menu-row act-pocket-row ${lockMsg ? 'locked' : ''}" data-open-act="${esc(item.id)}" data-locked="${lockMsg ? '1' : '0'}">
        <div class="menu-left act-pocket-left">
          <span class="menu-ico act-pocket-ico">${iconFor(item.ico, 16)}</span>
          <div class="act-pocket-text">
            <div class="menu-label act-pocket-title">${esc(title)}</div>
            ${sub ? `<div class="act-pocket-sub">${esc(sub)}</div>` : ''}
          </div>
        </div>
        <div class="menu-right">
          ${badgeHtml}
          <span class="chev">${pxIcon('chev', 12)}</span>
        </div>
      </div>`;
  };

  const renderInfluenceCard = (item) => {
    const lockMsg = isLockedItem(item);
    const title = getItemTitle(item);
    const sub = getItemSub(item);
    const toneClass = item.tone ? `tone-${item.tone}` : '';
    return `
      <div class="act-inf-card ${toneClass} ${lockMsg ? 'locked' : ''}" data-open-act="${esc(item.id)}" data-locked="${lockMsg ? '1' : '0'}">
        <div class="act-inf-top">
          <span class="act-inf-ico">${iconFor(item.ico, 18)}</span>
          ${lockMsg ? `<span class="act-inf-lock">${esc(lockMsg)}</span>` : `<span class="chev">${pxIcon('chev', 11)}</span>`}
        </div>
        <div class="act-inf-title">${esc(title)}</div>
        <div class="act-inf-sub">${esc(sub)}</div>
      </div>`;
  };

  const isEligibleForMenu = (item) => {
    if (age < (item.minAge || 0)) return false;
    if (item.hideIfNotRoyal && !state.char?.isRoyal) return false;
    return true;
  };

  const eligibleSections = ACTIVITY_HUB_SECTIONS.map((sec) => ({
    ...sec,
    items: sec.items.filter(isEligibleForMenu)
  })).filter((sec) => sec.items.length > 0);
  const ageEligibleActs = eligibleSections.flatMap((sec) => sec.items);

  const visibleFilterTabs = ACTIVITY_FILTER_TABS.filter((t) => (
    t.id === 'semua' || eligibleSections.some((sec) => sec.filterCat === t.id)
  ));
  const effectiveCat = visibleFilterTabs.some((t) => t.id === cat) ? cat : 'semua';

  const resolveFavoriteItem = (favId) => {
    const direct = allMenuItems.find((x) => x.id === favId && isEligibleForMenu(x));
    if (direct) return direct;
    const legacy = ACTIVITIES_32.find((a) => a.id === favId && age >= (a.minAge || 0));
    if (!legacy) return null;
    return {
      id: legacy.id,
      title: legacy.name,
      sub: '',
      ico: legacy.ico,
      minAge: legacy.minAge,
      requireFame: legacy.requireFame,
      requireRoyal: legacy.requireRoyal,
      requireElite: legacy.requireElite
    };
  };
  const favItems = (state.favorites || []).map(resolveFavoriteItem).filter(Boolean);

  const nextUnlockHint = age < 6
    ? 'Usia 6+ buka Olahraga, Hobi & Ibadah'
    : age < 10
      ? 'Usia 10+ buka Meditasi, Mistis & Taruhan'
      : age < 13
        ? 'Usia 13+ buka Asmara & Ketenaran'
        : age < 18
          ? 'Usia 18+ buka Gugatan Hukum, Kesuburan & Elite'
          : '';

  const buildSectionsHtml = (queryRaw) => {
    if (imprisoned) {
      const prisonItems = allMenuItems.filter((it) => PRISON_ALLOWED_IDS.has(it.id) && age >= (it.minAge || 0));
      return `<div class="menu-list">${prisonItems.map(renderActRow).join('')}</div>`;
    }

    const q = String(queryRaw || '').trim().toLowerCase();
    if (q) {
      const matched = ageEligibleActs.filter((item) => {
        const hay = `${getItemTitle(item)} ${item.title} ${item.abroadTitle || ''} ${item.sub || ''} ${item.keywords || ''} ${item.id}`.toLowerCase();
        return hay.includes(q);
      });
      if (!matched.length) {
        return `
          <div class="act-search-empty">
            <div>Tidak ada aktivitas yang cocok dengan "<strong>${esc(queryRaw.trim())}</strong>".</div>
            <button type="button" class="btn-sec" id="btn-act-reset-search" style="margin-top:8px;">Reset Pencarian</button>
          </div>`;
      }
      return `
        <div class="act-sec-label">HASIL PENCARIAN (${matched.length})</div>
        <div class="menu-list">${matched.map(renderActRow).join('')}</div>`;
    }

    const sectionsToShow = effectiveCat === 'semua'
      ? eligibleSections
      : eligibleSections.filter((sec) => sec.filterCat === effectiveCat);

    return sectionsToShow.map((sec) => {
      if (sec.highlight) {
        return `
          <div class="act-section-block is-influence" data-act-sec="${esc(sec.id)}">
            <div class="act-sec-label is-influence">${esc(sec.title)}</div>
            <div class="act-influence-grid">
              ${sec.items.map(renderInfluenceCard).join('')}
            </div>
          </div>`;
      }
      return `
        <div class="act-section-block" data-act-sec="${esc(sec.id)}">
          <div class="act-sec-label">${esc(sec.title)}</div>
          <div class="menu-list">
            ${sec.items.map(renderActRow).join('')}
          </div>
        </div>`;
    }).join('');
  };

  const canShowFooterTimeMachine = !imprisoned && state.meta?.mode === 'santai' && age >= 1;
  const tmLeft = Number(state.meta?.timeMachineLeft ?? 0);

  el.innerHTML = `
    ${imprisoned ? `
      <div class="section-bar" style="margin-top:0;">
        <span class="section-title">Aktivitas di Lapas (Sisa ${state.char.inPrison} Tahun)</span>
        <span class="tag-pill">${PRISON_ACTIONS.length} Aksi</span>
      </div>
      <div class="menu-list" style="margin-bottom:10px;">
        ${PRISON_ACTIONS.map((pa) => {
          const used = getQuotaCount(state.quotas.act, pa.id);
          const exhausted = used >= pa.limit;
          const cost = getPrisonActionCost(state, pa.id);
          const tagTxt = exhausted
            ? `${used}/${pa.limit} Habis`
            : cost > 0
              ? rp(cost)
              : pa.id === 'lapas_kabur'
                ? 'Risiko Ekstrem'
                : pa.highRisk
                  ? 'Risiko'
                  : `${used}/${pa.limit}`;
          const tagTone = exhausted ? '' : pa.highRisk ? 'red' : cost > 0 ? 'amber' : 'mint';
          return `
            <button class="menu-row act-pocket-row ${exhausted ? 'locked' : ''}" data-prison-act="${pa.id}" ${exhausted ? 'disabled' : ''}>
              <div class="menu-left act-pocket-left">
                <span class="menu-ico act-pocket-ico">${iconFor(pa.ico, 16)}</span>
                <div class="act-pocket-text">
                  <div class="menu-label act-pocket-title">${esc(pa.label)}</div>
                  <div class="act-pocket-sub">${esc(pa.desc)}</div>
                </div>
              </div>
              <div class="menu-right">
                <span class="tag-pill ${tagTone}">${esc(tagTxt)}</span>
                <span class="chev">${pxIcon('chev', 12)}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    ` : state.char?.fugitive ? `
      <div class="panel-card" style="border-color:var(--red);background:rgba(220,38,38,0.08);margin-bottom:10px;font-size:12px;">
        <strong>🚨 Status Buronan (DPO) Aktif!</strong> Aparat sedang memburumu (Heat ${state.underworld?.heat ?? 100}%). Segera dinginkan jejak lewat <strong>Dunia Bawah &rarr; Cuci Uang</strong> atau <strong>Shredder Laptop</strong>!
      </div>
    ` : ''}
    ${renderFocusHintStripHtml(state, 'aktivitas')}
    ${(() => {
      const lpOwn = !imprisoned ? getOwnedLaptopInfo(state) : { owned: false };
      if (!lpOwn.owned) return '';
      return `
        <div class="menu-list" style="margin-bottom:10px;">
          <button type="button" class="menu-row laptop-quick-row" id="btn-act-open-laptop">
            <div class="menu-left">
              <span class="menu-ico" style="font-size:17px;">💻</span>
              <div>
                <div class="menu-label">Buka Laptop (${esc(lpOwn.deviceName)})</div>
                <div style="font-size:11px;color:var(--text-muted);">Email, Terminal Saham, Freelance, Cold Wallet, Shredder &amp; Minefield</div>
              </div>
            </div>
            <span class="chev">${pxIcon('chev', 12)}</span>
          </button>
        </div>
      `;
    })()}
    ${!imprisoned && age < 6 ? `
      <div class="section-bar" style="margin-top:0;">
        <span class="section-title">${age < 3 ? 'Aksi Bayi' : 'Aksi Balita'}</span>
      </div>
      <div class="menu-list" style="margin-bottom:10px;">
        ${(age < 3 ? BABY_ACTIONS : TODDLER_ACTIONS).map((b) => `
          <button class="menu-row ${(state.quotas.babyTotal || 0) >= 5 ? 'locked' : ''}" data-baby-act="${b.id}" ${(state.quotas.babyTotal || 0) >= 5 ? 'disabled' : ''}>
            <div class="menu-left"><span class="menu-ico">${iconFor(b.ico, 16)}</span><span class="menu-label">${b.label}</span></div>
            <span class="chev">${pxIcon('chev', 12)}</span>
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${!imprisoned && favItems.length ? `
      <div class="act-sec-label">FAVORIT CEPAT</div>
      <div class="menu-list" style="margin-bottom:10px;">${favItems.map(renderActRow).join('')}</div>
    ` : ''}

    ${!imprisoned ? `
      <div class="act-search-bar">
        <span class="act-search-ico" aria-hidden="true">🔍</span>
        <input type="search" id="act-search-input" class="act-search-input" placeholder="Cari aktivitas... (mis. salon, judi, paspor, angker)" value="${esc(ctx.actSearch || '')}" autocomplete="off" />
        ${(ctx.actSearch || '').trim() ? `<button type="button" class="act-search-clear" id="act-search-clear" aria-label="Hapus pencarian">×</button>` : ''}
      </div>
    ` : ''}

    <div class="section-bar" style="margin-top:6px;">
      <span class="section-title">${imprisoned ? 'Layanan Dasar di Lapas' : age < 6 ? 'Aktivitas Dasar' : 'Daftar Aktivitas'}</span>
      ${!imprisoned ? `<span class="tag-pill">${nextUnlockHint || 'Tekan lama: favorit'}</span>` : ''}
    </div>

    ${!imprisoned && visibleFilterTabs.length > 2 ? `
      <div class="chip-row act-filter-row">
        ${visibleFilterTabs.map((c) => `<button type="button" class="chip-btn ${effectiveCat === c.id ? 'active' : ''}" data-acat="${c.id}">${esc(c.label)}</button>`).join('')}
      </div>
    ` : ''}

    <div id="act-sections-wrap">
      ${buildSectionsHtml(ctx.actSearch || '')}
    </div>

    ${canShowFooterTimeMachine ? `
      <div class="act-tm-footer">
        <button type="button" class="act-tm-link" id="btn-act-footer-tm">
          <span>⏪ Putar Balik Waktu</span>
          <span class="act-tm-count">${tmLeft > 0 ? `Sisa ${tmLeft}x` : 'Kuota habis'}</span>
        </button>
      </div>
    ` : ''}
  `;

  bindFocusHintLinks(el, ctx);
  el.querySelector('#btn-act-open-laptop')?.addEventListener('click', () => {
    ctx.openModal({ type: 'laptop_desktop' });
  });
  el.querySelector('#btn-act-footer-tm')?.addEventListener('click', () => {
    ctx.openModal({ type: 'activity_options', actId: 'time_machine' });
  });
  el.querySelectorAll('[data-prison-act]').forEach((b) => b.addEventListener('click', () => {
    const pa = PRISON_ACTIONS.find((x) => x.id === b.dataset.prisonAct);
    if (!pa) return;
    const cost = getPrisonActionCost(state, pa.id);
    ctx.confirmAction({
      category: 'AKTIVITAS LAPAS',
      ribbonTone: pa.highRisk ? 'red' : 'amber',
      ico: pa.ico,
      title: pa.label,
      prompt: cost > 0 ? `${pa.desc}. Biaya pengacara ${rp(cost)} dipotong dari dana tunai/bank.` : pa.desc,
      cost: 0,
      cta: pa.id === 'lapas_kabur' ? 'Nekat Kabur!' : cost > 0 ? 'Ajukan Banding' : 'Lakukan',
      onConfirm: () => runPrisonAction(state, pa.id)
    });
  }));
  el.querySelectorAll('[data-baby-act]').forEach((b) => b.addEventListener('click', () => {
    const ba = [...BABY_ACTIONS, ...TODDLER_ACTIONS].find((x) => x.id === b.dataset.babyAct);
    ctx.confirmAction({
      category: age < 3 ? 'AKSI BAYI' : 'AKSI BALITA',
      ribbonTone: 'mint',
      ico: ba?.ico || 'baby',
      title: ba?.label || 'Aksi',
      prompt: `Lakukan "${ba?.label}" bersama orang tua?`,
      cost: 0,
      cta: 'Lakukan',
      onConfirm: () => performBabyOrToddlerAction(state, b.dataset.babyAct)
    });
  }));
  el.querySelectorAll('[data-acat]').forEach((b) => b.addEventListener('click', () => {
    ctx.actCat = b.dataset.acat;
    ctx.actSearch = '';
    ctx.refresh();
  }));

  const toggleFavorite = (id) => {
    const item = allMenuItems.find((a) => a.id === id) || ACTIVITIES_32.find((a) => a.id === id);
    const label = item?.title || item?.name || 'Aktivitas';
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter((x) => x !== id);
      ctx.toast(`${label} dihapus dari Favorit.`);
    } else if (state.favorites.length < 5) {
      state.favorites.push(id);
      ctx.toast(`${label} ditambahkan ke Favorit.`);
    } else {
      ctx.toast('Maksimal 5 favorit.');
      return;
    }
    try { navigator.vibrate?.(18); } catch { /* ignore */ }
    ctx.save();
    ctx.refresh();
  };

  const bindActivityRows = (container) => {
    if (!container) return;
    container.querySelector('#btn-act-reset-search')?.addEventListener('click', () => {
      ctx.actSearch = '';
      ctx.refresh();
    });
    container.querySelectorAll('[data-open-act]').forEach((row) => {
      const aid = row.dataset.openAct;
      let holdTimer = null;
      let startX = 0;
      let startY = 0;
      let longPressed = false;

      const clearHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        if (activeActHoldTimer) {
          clearTimeout(activeActHoldTimer);
          activeActHoldTimer = null;
        }
        row.classList.remove('is-holding');
      };

      row.addEventListener('pointerdown', (ev) => {
        if (imprisoned) return;
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        clearHold();
        longPressed = false;
        startX = ev.clientX;
        startY = ev.clientY;
        row.classList.add('is-holding');
        holdTimer = setTimeout(() => {
          holdTimer = null;
          activeActHoldTimer = null;
          longPressed = true;
          row.classList.remove('is-holding');
          toggleFavorite(aid);
        }, 550);
        activeActHoldTimer = holdTimer;
      });

      row.addEventListener('pointermove', (ev) => {
        if (!holdTimer) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
          clearHold();
        }
      });

      ['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
        row.addEventListener(evt, clearHold);
      });

      row.addEventListener('contextmenu', (ev) => {
        if (!imprisoned) ev.preventDefault();
      });

      row.addEventListener('click', (ev) => {
        if (longPressed) {
          longPressed = false;
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        if (row.dataset.locked === '1') return;
        openActivityItem(aid);
      });
    });
  };

  bindActivityRows(el);

  const searchInput = el.querySelector('#act-search-input');
  const sectionsWrap = el.querySelector('#act-sections-wrap');
  if (searchInput && sectionsWrap) {
    searchInput.addEventListener('input', () => {
      ctx.actSearch = searchInput.value;
      sectionsWrap.innerHTML = buildSectionsHtml(ctx.actSearch);
      bindActivityRows(sectionsWrap);
      const bar = searchInput.closest('.act-search-bar');
      let clearBtn = bar?.querySelector('#act-search-clear');
      if (ctx.actSearch.trim()) {
        if (!clearBtn && bar) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.id = 'act-search-clear';
          clearBtn.className = 'act-search-clear';
          clearBtn.setAttribute('aria-label', 'Hapus pencarian');
          clearBtn.textContent = '×';
          clearBtn.addEventListener('click', () => {
            ctx.actSearch = '';
            searchInput.value = '';
            sectionsWrap.innerHTML = buildSectionsHtml('');
            bindActivityRows(sectionsWrap);
            clearBtn.remove();
            searchInput.focus();
          });
          bar.appendChild(clearBtn);
        }
      } else if (clearBtn) {
        clearBtn.remove();
      }
    });
  }
  el.querySelector('#act-search-clear')?.addEventListener('click', () => {
    ctx.actSearch = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    if (sectionsWrap) {
      sectionsWrap.innerHTML = buildSectionsHtml('');
      bindActivityRows(sectionsWrap);
    }
    el.querySelector('#act-search-clear')?.remove();
  });
}

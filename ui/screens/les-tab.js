import { LES_CONSTANTS, ACADEMIC_LES_CAT_IDS, SKILL_COURSE_CAT_IDS } from '../../data/les-data.js?v=v45';
import {
  ensureLesState, getCharacterEduStage, getHighestMedalTier, medalTierLabel,
  getAvailableLesCategories, getActiveLesEntries, buildAnnualLesRenewalCandidates,
  practiceLesSkill, getSkillScore, getSkillTierLabel
} from '../../engine/les-engine.js?v=v45';
import { snapshotMetrics } from '../../engine/rules.js?v=v45';
import { renderFocusHintStripHtml, bindFocusHintLinks } from './plans-tab.js?v=v45';
import { iconFor, pxIcon } from '../pixel-icons.js?v=v45';

function renderRenewalBanner(candidates, title, desc) {
  if (!candidates.length) return '';
  return `
    <div class="panel-card" style="border-color:var(--accent);font-size:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <strong>${title}</strong>
        <span class="tag-pill cyan">${candidates.length} program</span>
      </div>
      <div style="color:var(--text-muted);margin-bottom:8px;">${desc}</div>
      <button class="btn-primary" id="btn-open-les-renewal" style="width:100%;">Pilih &amp; Perpanjang Sekaligus</button>
    </div>`;
}

function renderCategoryList(cats, activeList, heading) {
  return `
    <div class="section-bar"><span class="section-title">${heading}</span></div>
    <div class="menu-list">
      ${cats.map((c) => {
        const enrolledCnt = activeList.filter((l) => l.catId === c.id).length;
        return `
          <button class="menu-row" data-lescat="${c.id}">
            <div class="menu-left">
              <span class="menu-ico">${iconFor(c.ico, 16)}</span>
              <span class="menu-label">${c.name}</span>
            </div>
            <div class="menu-right">
              ${enrolledCnt > 0 ? `<span class="tag-pill mint">${enrolledCnt} aktif</span>` : ''}
              <span class="chev">${pxIcon('chev', 12)}</span>
            </div>
          </button>`;
      }).join('')}
    </div>`;
}

function bindCommonHandlers(el, state, ctx) {
  bindFocusHintLinks(el, ctx);
  el.querySelectorAll('[data-qprac-id]').forEach((b) => b.addEventListener('click', () => {
    const snap = snapshotMetrics(state);
    const res = practiceLesSkill(state, b.dataset.qpracGrp, b.dataset.qpracId, b.dataset.qpracName);
    ctx.showActionOutcome(res, snap);
  }));
  el.querySelector('#btn-open-les-renewal')?.addEventListener('click', () => {
    ctx.openModal({ type: 'les_renewal', closable: true });
  });
  el.querySelectorAll('[data-lescat]').forEach((b) => b.addEventListener('click', () => {
    ctx.openModal({ type: 'les_category_modal', catId: b.dataset.lescat });
  }));
  el.querySelector('#btn-jump-keahlian')?.addEventListener('click', () => {
    ctx.navigateTo({ tab: 'school', karirMain: 'keahlian' });
  });
}

// ===== SUB-TAB SEKOLAH -> LES (KHUSUS AKADEMIK: BIMBEL & AKADEMIK DASAR) =====
export function renderLesPanel(el, state, ctx) {
  ensureLesState(state);
  const st = getCharacterEduStage(state);
  const cats = getAvailableLesCategories(state, 'akademik');
  const activeAcademic = getActiveLesEntries(state).filter((l) => ACADEMIC_LES_CAT_IDS.includes(l.catId));
  const renewalCandidates = buildAnnualLesRenewalCandidates(state).filter((c) => ACADEMIC_LES_CAT_IDS.includes(c.catId));
  const medalTier = getHighestMedalTier(state);
  const medalLbl = medalTierLabel(medalTier);

  el.innerHTML = `
    ${renderFocusHintStripHtml(state, 'les')}
    <div class="panel-card" style="font-size:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span>Jenjang: <strong>${st.label}</strong></span>
        ${activeAcademic.length ? `<span class="tag-pill cyan">Aktif: ${activeAcademic.length}</span>` : ''}
      </div>
      ${medalLbl && cats.length ? `<div style="margin-top:5px;color:var(--mint);font-weight:700;display:flex;align-items:center;gap:5px;">${pxIcon('medal', 14)} ${medalLbl} — Diskon Bimbel</div>` : ''}
    </div>

    ${renderRenewalBanner(
      renewalCandidates,
      'Perpanjang Les Tahun Lalu',
      'Centang les akademik yang ingin dilanjutkan sekaligus dalam satu pembayaran tanpa daftar ulang satu per satu.'
    )}

    ${activeAcademic.length ? `
      <div class="section-bar"><span class="section-title">Les Akademik Aktif</span></div>
      <div class="panel-card" style="font-size:12px;">
        ${activeAcademic.map((l) => `<span class="tag-pill mint" style="display:inline-block;margin:2px;">${l.name}</span>`).join('')}
      </div>
    ` : ''}

    ${cats.length ? renderCategoryList(cats, activeAcademic, 'Les Akademik') : `
      <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);line-height:1.5;">
        <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:var(--text-main);margin-bottom:4px;">
          ${pxIcon('lock', 14)} ${st.isDropOut ? 'Bimbel dan Akademik Dasar butuh status sekolah aktif' : 'Belum tersedia untuk jenjang saat ini'}
        </div>
        <div>
          ${st.isDropOut
            ? 'Selesaikan Kejar Paket jika ingin lanjut sekolah formal. Untuk kursus Bahasa, Musik, Seni, Keterampilan, Memasak, Olahraga, atau Bela Diri, buka menu Keahlian.'
            : 'Kursus non-akademik seperti Bahasa, Musik, Seni, Keterampilan, Memasak, Olahraga, dan Bela Diri bisa diakses kapan saja di menu Keahlian.'}
        </div>
        <button class="btn-sec" id="btn-jump-keahlian" style="margin-top:10px;width:100%;">Buka Menu Keahlian</button>
      </div>
    `}
  `;

  bindCommonHandlers(el, state, ctx);
}

// ===== TAB KARIR -> KEAHLIAN (TERBUKA WALAU DO, CUTI, ATAU DEWASA) =====
export function renderSkillsPanel(el, state, ctx) {
  ensureLesState(state);
  const st = getCharacterEduStage(state);
  const cats = getAvailableLesCategories(state, 'keahlian');
  const activeSkills = getActiveLesEntries(state).filter((l) => SKILL_COURSE_CAT_IDS.includes(l.catId));
  const renewalCandidates = buildAnnualLesRenewalCandidates(state).filter((c) => SKILL_COURSE_CAT_IDS.includes(c.catId));

  if (!cats.length) {
    el.innerHTML = `<div class="panel-card">${pxIcon('lock', 14)} Menu Keahlian terbuka mulai usia 4 tahun.</div>`;
    return;
  }

  const practiceableActive = activeSkills.filter((l) => ['instruments', 'martial', 'cooking', 'languages'].includes(l.skillGroup));
  const otherActive = activeSkills.filter((l) => !['instruments', 'martial', 'cooking', 'languages'].includes(l.skillGroup));

  el.innerHTML = `
    ${renderFocusHintStripHtml(state, 'les')}
    <div class="panel-card" style="font-size:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span>Status: <strong>${st.label}</strong></span>
        ${activeSkills.length ? `<span class="tag-pill cyan">Aktif: ${activeSkills.length}</span>` : ''}
      </div>
      <div style="margin-top:4px;font-size:11.5px;color:var(--text-muted);">
        Terbuka untuk semua usia mulai 4 tahun, termasuk saat putus sekolah, cuti, atau bekerja.
      </div>
    </div>

    ${renderRenewalBanner(
      renewalCandidates,
      'Perpanjang Kursus Tahun Lalu',
      'Centang kursus keahlian yang ingin dilanjutkan sekaligus dalam satu pembayaran.'
    )}

    ${practiceableActive.length ? `
      <div class="section-bar"><span class="section-title">Latihan Kursus Aktif</span></div>
      <div class="menu-list">
        ${practiceableActive.map((l) => {
          const sk = getSkillScore(state, l.skillGroup, l.skillId);
          const tl = getSkillTierLabel(l.skillGroup, l.skillId, sk);
          const pKey = `${l.skillGroup}:${l.skillId}`;
          const pUsed = state.quotas.lesPractice?.[pKey] || 0;
          const maxed = pUsed >= LES_CONSTANTS.MAX_PRACTICE_PER_ITEM_PER_YEAR;
          return `
            <div class="panel-card" style="margin:0;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="min-width:0;flex:1;">
                <div style="font-weight:800;font-size:13px;">${l.name}</div>
                <div style="font-size:11px;color:var(--accent);font-weight:700;">${tl} (${sk}/100)</div>
              </div>
              <button class="btn-primary" style="width:auto;padding:6px 12px;font-size:11px;" data-qprac-grp="${l.skillGroup}" data-qprac-id="${l.skillId}" data-qprac-name="${l.rawName || l.name}" ${maxed ? 'disabled' : ''}>
                ${maxed ? 'Selesai' : 'Latihan'}
              </button>
            </div>`;
        }).join('')}
      </div>
    ` : ''}

    ${otherActive.length ? `
      <div class="section-bar"><span class="section-title">Kursus Aktif Tahun Ini</span></div>
      <div class="panel-card" style="font-size:12px;">
        ${otherActive.map((l) => `<span class="tag-pill mint" style="display:inline-block;margin:2px;">${l.name}</span>`).join('')}
      </div>
    ` : ''}

    ${renderCategoryList(cats, activeSkills, 'Kategori Keahlian')}
  `;

  bindCommonHandlers(el, state, ctx);
}

// =====================================================================
// DASHBOARD PEKERJAAN AKTIF & MODAL EVENT KERJA (RAMAH 390px)
// 4 Sub-Tab Bebas Garis Miring: Agenda · Pangkat · Lingkaran · Pendapatan
// Mode Modern Abadi (Tampilkan Umur, Tanpa Tahun Kalender)
// =====================================================================

import {
  WORK_INTENSITY_MODES, COMP_REVIEW_TIERS, getIndustryReputationTier
} from '../data/career-progression-data.js?v=v45';
import { rp } from '../data/eras.js?v=v45';
import {
  ensureWorkProgressionState, setWorkIntensity, getProfessionActionsForState,
  runProfessionAction, getPromotionOverview, attemptTierPromotion,
  runCompensationReview, respondPoachOffer, interactWorkColleague,
  resolveWorkSituation, getActiveChallengeView, advanceWorkChallengeStage,
  clearCompletedChallenge
} from '../engine/work-events-engine.js?v=v45';
import { workAction, ensurePoliticsState, POLITICS_MAX_ACTS_PER_YEAR } from '../engine/career-assets-engine.js?v=v45';
import { isDoxxedActive } from '../engine/wni-adult-engine.js?v=v45';
import { drawPixelAvatar } from './pixel-avatar.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';

function barColor(v, invert = false) {
  if (invert) return v >= 75 ? 'var(--stat-red)' : v >= 45 ? 'var(--stat-amber)' : 'var(--stat-green)';
  return v <= 30 ? 'var(--stat-red)' : v <= 55 ? 'var(--stat-amber)' : 'var(--stat-green)';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderWorkDashboard(body, state, ctx) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return;
  const ov = getPromotionOverview(state);
  if (!ctx.workSub || !['agenda', 'pangkat', 'lingkaran', 'pendapatan'].includes(ctx.workSub)) {
    ctx.workSub = 'agenda';
  }

  const spBadgeTone = c.spCount >= 2 ? 'red' : c.spCount === 1 ? 'amber' : 'mint';
  const spBadgeLabel = c.spCount >= 2 ? 'SP2 Aktif' : c.spCount === 1 ? 'SP1 Aktif' : 'Catatan Bersih';
  const hasAlertAgenda = Boolean(c.pendingSituation || (c.pendingChallenge && !c.pendingChallenge.done));
  const hasAlertIncome = Boolean(c.poachOffer);
  const intensityMeta = WORK_INTENSITY_MODES.find((m) => m.id === c.workIntensity) || WORK_INTENSITY_MODES[1];
  const repTierTop = ov.reputationTier || getIndustryReputationTier(c.industryReputation);
  const perfNow = c.capaian ?? c.performance ?? 0;
  const activeBoostBadges = [];
  if (ov.talentBonusPct > 0) {
    activeBoostBadges.push(
      `${ov.talentLabels?.[0] || 'Bakat'} +${ov.talentBonusPct}%`
    );
  }
  if (ov.certBonusPct > 0) {
    activeBoostBadges.push(`Sertifikasi +${ov.certBonusPct}% promosi`);
  }
  if (Array.isArray(ov.certLabels)) {
    ov.certLabels.forEach((lbl) => {
      if (lbl && !activeBoostBadges.some((x) => x.includes(lbl.split('(')[0].trim()))) {
        activeBoostBadges.push(lbl);
      }
    });
  }
  const overtimeUsed = state.quotas?.overtime || 0;
  const overtimeLeft = Math.max(0, 2 - overtimeUsed);

  body.innerHTML = `
    <div class="panel-card career-kpi-card">
      <div class="career-kpi-head">
        <div style="min-width:0;">
          <div class="career-kpi-company">${escapeHtml(c.company || 'Instansi')}${c.isRemote ? ' · Remote Global' : ''}${c.golongan ? ` · Gol ${escapeHtml(c.golongan)}` : ''}</div>
        </div>
        <span class="tag-pill ${spBadgeTone}">${spBadgeLabel}</span>
      </div>
      <div class="career-kpi-grid">
        <div class="career-kpi-cell">
          <span class="career-kpi-lbl">Jabatan &amp; Tier</span>
          <strong class="career-kpi-val">${escapeHtml(c.title)}</strong>
          <span class="career-kpi-sub">Tingkat ${ov.currentLevel} · ${escapeHtml(ov.archetype.label)}</span>
        </div>
        <div class="career-kpi-cell">
          <span class="career-kpi-lbl">Gaji Bulanan</span>
          <strong class="career-kpi-val" style="color:var(--mint);">${rp(c.salary)}</strong>
          <span class="career-kpi-sub">${escapeHtml(ov.sectorLabel)}</span>
        </div>
        <div class="career-kpi-cell">
          <span class="career-kpi-lbl">Performa &amp; Intensitas</span>
          <strong class="career-kpi-val">${perfNow}% · ${escapeHtml(intensityMeta.label)}</strong>
          <div class="mini-bar" style="margin-top:2px;"><div class="mini-fill" style="width:${perfNow}%;background:${barColor(perfNow)};"></div></div>
        </div>
        <div class="career-kpi-cell">
          <span class="career-kpi-lbl">Masa Kerja &amp; Reputasi</span>
          <strong class="career-kpi-val">${c.years || 0} th · ${c.industryReputation || 0} Poin</strong>
          <span class="career-kpi-sub">${escapeHtml(repTierTop.label)} · Stres ${state.char.hidden.stres}%</span>
        </div>
      </div>
      ${activeBoostBadges.length ? `
        <div class="career-boost-strip">
          <span class="career-boost-lbl">Keahlian Aktif</span>
          <div class="career-boost-pills">
            ${activeBoostBadges.slice(0, 3).map((b) => `<span class="tag-pill mint job-fit-pill">${escapeHtml(b)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <div class="work-sub-nav" role="tablist" aria-label="Dashboard Pekerjaan">
      <button type="button" class="seg-btn ${ctx.workSub === 'agenda' ? 'active' : ''}" data-wsub="agenda">
        Agenda${hasAlertAgenda ? ' •' : ''}
      </button>
      <button type="button" class="seg-btn ${ctx.workSub === 'pangkat' ? 'active' : ''}" data-wsub="pangkat">
        Pangkat${ov.canPromote ? ' •' : ''}
      </button>
      <button type="button" class="seg-btn ${ctx.workSub === 'lingkaran' ? 'active' : ''}" data-wsub="lingkaran">
        Rekan
      </button>
      <button type="button" class="seg-btn ${ctx.workSub === 'pendapatan' ? 'active' : ''}" data-wsub="pendapatan">
        Gaji${hasAlertIncome ? ' •' : ''}
      </button>
    </div>
    <div id="work-dash-content"></div>
  `;

  body.querySelectorAll('[data-wsub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.workSub = btn.dataset.wsub;
      ctx.refresh();
    });
  });

  const content = body.querySelector('#work-dash-content');

  if (ctx.workSub === 'agenda') {
    const actions = getProfessionActionsForState(state);
    const activeCh = c.pendingChallenge && !c.pendingChallenge.done ? c.pendingChallenge : null;
    const polState = c.isPolitik ? ensurePoliticsState(state) : null;
    const polDoxxed = c.isPolitik ? isDoxxedActive(state) : false;
    content.innerHTML = `
      ${c.isPolitik && polState ? `
        <div class="sb-inline-pol" style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <div style="font-weight:900;font-size:13px;">🏛️ Dashboard Politik &amp; Kekuasaan</div>
            <span class="tag-pill ${polDoxxed ? 'red' : polState.ottRisk >= 60 ? 'amber' : 'cyan'}">
              ${polDoxxed ? 'Krisis Twt!' : `Sisa ${Math.max(0, POLITICS_MAX_ACTS_PER_YEAR - polState.actsThisYear)}/${POLITICS_MAX_ACTS_PER_YEAR}`}
            </span>
          </div>
          <div class="sb-kpi-grid" style="margin-bottom:8px;">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Jabatan</div>
              <div class="sb-kpi-v sb-kpi-sm">${escapeHtml(c.title || 'Pejabat Publik')}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Elektabilitas</div>
              <div class="sb-kpi-v">${polState.electability}%</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Dukungan Partai</div>
              <div class="sb-kpi-v">${polState.partySupport}%</div>
            </div>
            <div class="sb-kpi ${polState.ottRisk >= 60 ? 'is-alert' : ''}">
              <div class="sb-kpi-k">Risiko OTT KPK</div>
              <div class="sb-kpi-v">${polState.ottRisk}%</div>
            </div>
          </div>
          <button type="button" class="btn-primary" id="btn-open-politics-dash" style="width:100%;">Buka Dashboard Politik (Kebijakan, Blusukan &amp; Lobi)</button>
        </div>
      ` : ''}

      <div class="panel-card" style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;">
          <div style="font-weight:800;font-size:12.5px;">Aksi Cepat</div>
          <span class="meta-inline">Lembur ${overtimeLeft}/2</span>
        </div>
        <div class="career-quick-grid">
          <button type="button" class="btn-sec career-quick-btn" id="btn-quick-overtime" ${overtimeLeft <= 0 ? 'disabled' : ''}>
            <span>${pxIcon('bolt', 14)} Kerja Keras</span>
            <small>${overtimeLeft > 0 ? '+Performa & uang' : 'Penuh'}</small>
          </button>
          <button type="button" class="btn-sec career-quick-btn" id="btn-quick-raise" ${(!ov.archetype.allowCompReview || c.compReviewUsed || c.spCount >= 2) ? 'disabled' : ''}>
            <span>${pxIcon('chart', 14)} Minta Naik Gaji</span>
            <small>${!ov.archetype.allowCompReview ? 'Skala negara' : c.compReviewUsed ? 'Sudah diajukan' : '1× per tahun'}</small>
          </button>
          <button type="button" class="${ov.canPromote ? 'btn-primary' : 'btn-sec'} career-quick-btn" id="btn-quick-promo" ${ov.isMaxLevel ? 'disabled' : ''}>
            <span>${pxIcon('crown', 14)} Ajukan Promosi</span>
            <small>${ov.isMaxLevel ? 'Puncak' : ov.canPromote ? 'Syarat siap!' : 'Lihat syarat'}</small>
          </button>
          <button type="button" class="btn-sec career-quick-btn" id="btn-quick-relax">
            <span>${pxIcon('plant', 14)} Kerja Santai</span>
            <small>${c.workIntensity === 'santai' ? 'Mode aktif' : 'Hemat stres'}</small>
          </button>
        </div>
      </div>

      <div class="panel-card" style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div style="font-weight:800;font-size:12.5px;">Indikator Kinerja</div>
          ${c.lastEvalSummary ? `<span style="font-size:10.5px;color:var(--text-muted);">Eval ${c.lastEvalSummary.age} th: <strong>${escapeHtml(c.lastEvalSummary.label)}</strong> (${c.lastEvalSummary.score})</span>` : ''}
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
          <div class="kv-box">
            <div class="kv-k">Capaian</div>
            <div class="kv-v" style="font-size:13px;">${c.capaian}</div>
            <div class="mini-bar"><div class="mini-fill" style="width:${c.capaian}%;background:${barColor(c.capaian)};"></div></div>
          </div>
          <div class="kv-box">
            <div class="kv-k">Pengaruh</div>
            <div class="kv-v" style="font-size:13px;">${c.pengaruh}</div>
            <div class="mini-bar"><div class="mini-fill" style="width:${c.pengaruh}%;background:${barColor(c.pengaruh)};"></div></div>
          </div>
          <div class="kv-box">
            <div class="kv-k">Integritas</div>
            <div class="kv-v" style="font-size:13px;">${c.integritas}</div>
            <div class="mini-bar"><div class="mini-fill" style="width:${c.integritas}%;background:${barColor(c.integritas)};"></div></div>
          </div>
        </div>
      </div>

      ${c.pendingSituation ? `
        <div class="panel-card" style="border-color:var(--accent);margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="tag-pill cyan">Situasi Lapangan</span>
            <span style="font-size:11px;color:var(--text-muted);">Keputusan 1 Langkah</span>
          </div>
          <div style="font-weight:800;font-size:13.5px;margin-top:6px;">${escapeHtml(c.pendingSituation.title)}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;line-height:1.45;">${escapeHtml(c.pendingSituation.body)}</div>
          <button class="btn-primary" id="btn-open-situation" style="width:100%;margin-top:8px;">Tentukan Sikap</button>
        </div>
      ` : ''}

      ${activeCh ? `
        <div class="panel-card" style="border-color:var(--stat-amber);margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="tag-pill amber">Tantangan Utama</span>
            <span style="font-size:11px;font-weight:700;">Tahap ${activeCh.stageIdx + 1} dari 3 · Skor ${activeCh.score}</span>
          </div>
          <div style="font-weight:800;font-size:13.5px;margin-top:6px;">${escapeHtml(activeCh.title)}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;line-height:1.45;">${escapeHtml(activeCh.summary)}</div>
          <button class="btn-primary" id="btn-open-challenge" style="width:100%;margin-top:8px;">${activeCh.stageIdx > 0 ? 'Lanjutkan Tantangan Utama' : 'Hadapi Tantangan Utama'}</button>
        </div>
      ` : ''}

      <div class="panel-card" style="margin-bottom:10px;">
        <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;">Ritme Kerja Tahunan</div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;">
          ${WORK_INTENSITY_MODES.map((m) => `
            <button type="button" class="seg-btn ${c.workIntensity === m.id ? 'active' : ''}" data-wmode="${m.id}" style="font-size:12px;padding:7px 4px;">
              ${escapeHtml(m.label)}
            </button>
          `).join('')}
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">
          ${escapeHtml(intensityMeta.shortDesc)}
        </div>
      </div>

      <div class="section-bar">
        <span class="section-title">Aksi Profesi</span>
        <span class="meta-inline">Sisa ${c.actionQuota} dari 2</span>
      </div>
      <div class="menu-list" style="margin-bottom:10px;">
        ${actions.map((act) => `
          <button class="menu-row" data-prof-act="${act.id}" ${c.actionQuota <= 0 ? 'disabled' : ''}>
            <div class="menu-left" style="align-items:flex-start;">
              <span class="menu-ico">${pxIcon('bolt', 16)}</span>
              <div>
                <div class="menu-label">${escapeHtml(act.label)}</div>
                <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(act.desc)}</div>
              </div>
            </div>
            <span class="chev">${pxIcon('chev', 12)}</span>
          </button>
        `).join('')}
        <button class="menu-row" id="btn-work-leave">
          <div class="menu-left"><span class="menu-ico">${pxIcon('plant', 16)}</span><span class="menu-label">Ambil Cuti Tahunan</span></div>
          <span class="tag-pill mint">Pulih Stres</span>
        </button>
      </div>
    `;

    content.querySelector('#btn-open-politics-dash')?.addEventListener('click', () => {
      ctx.openModal({ type: 'politics_dashboard' });
    });
    content.querySelector('#btn-open-situation')?.addEventListener('click', () => {
      ctx.openModal({ type: 'work_situation' });
    });
    content.querySelector('#btn-open-challenge')?.addEventListener('click', () => {
      ctx.openModal({ type: 'work_challenge' });
    });
    content.querySelector('#btn-quick-overtime')?.addEventListener('click', () => {
      const beforePerf = c.performance || 0;
      const beforeStress = state.char.hidden.stres || 0;
      const res = workAction(state, 'overtime');
      ctx.save();
      if (res?.ok) {
        const dPerf = (c.performance || 0) - beforePerf;
        const dStress = (state.char.hidden.stres || 0) - beforeStress;
        ctx.toast?.(`Lembur tuntas! Performa +${dPerf}, Stres ${dStress >= 0 ? '+' : ''}${dStress}.`, { inline: true });
      } else if (res?.msg) {
        ctx.toast?.(res.msg, { inline: true });
      }
      ctx.refresh();
    });
    content.querySelector('#btn-quick-raise')?.addEventListener('click', () => {
      ctx.openModal({ type: 'work_comp_review' });
    });
    content.querySelector('#btn-quick-promo')?.addEventListener('click', () => {
      if (ov.canPromote) {
        ctx.confirmAction({
          category: 'KENAIKAN PANGKAT', ribbonTone: 'mint', ico: 'chart',
          title: `Ajukan Naik Pangkat ke ${ov.nextTier.title}`,
          prompt: 'Ajukan penilaian kenaikan jenjang karier berdasarkan capaian, pengaruh, dan dukungan Pembimbing?',
          cost: 0, cta: 'Ajukan Sekarang',
          onConfirm: () => attemptTierPromotion(state)
        });
      } else {
        ctx.workSub = 'pangkat';
        ctx.refresh();
      }
    });
    content.querySelector('#btn-quick-relax')?.addEventListener('click', () => {
      const res = setWorkIntensity(state, 'santai');
      ctx.save();
      ctx.toast?.(res?.msg || 'Ritme kerja diatur ke Santai.', { inline: true });
      ctx.refresh();
    });
    content.querySelectorAll('[data-wmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = setWorkIntensity(state, btn.dataset.wmode);
        ctx.save();
        if (res.msg) ctx.toast?.(res.msg, { inline: true });
        ctx.refresh();
      });
    });
    content.querySelectorAll('[data-prof-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.runAction(() => runProfessionAction(state, btn.dataset.profAct));
      });
    });
    content.querySelector('#btn-work-leave')?.addEventListener('click', () => {
      const beforeStress = state.char.hidden.stres || 0;
      const beforeHappy = state.char.stats.kebahagiaan || 0;
      const res = workAction(state, 'leave');
      ctx.save();
      if (res?.ok) {
        const dStress = (state.char.hidden.stres || 0) - beforeStress;
        const dHappy = (state.char.stats.kebahagiaan || 0) - beforeHappy;
        ctx.toast?.(`Cuti diambil! Stres ${dStress}, Bahagia +${dHappy}.`, { inline: true });
      } else if (res?.msg) {
        ctx.toast?.(res.msg, { inline: true });
      }
      ctx.refresh();
    });
    return;
  }

  if (ctx.workSub === 'pangkat') {
    const repTier = getIndustryReputationTier(c.industryReputation);
    content.innerHTML = `
      <div class="panel-card" style="margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <div style="font-weight:800;font-size:13px;">Portofolio Industri</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(repTier.label)} · Melekat saat pindah kerja</div>
          </div>
          <span class="tag-pill ${repTier.tone === 'good' ? 'mint' : 'cyan'}">${c.industryReputation} Poin</span>
        </div>
        <div class="mini-bar" style="margin-top:8px;"><div class="mini-fill" style="width:${c.industryReputation}%;background:${barColor(c.industryReputation)};"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11.5px;color:var(--text-muted);">
          <span>Jalur: <strong>${escapeHtml(ov.archetype.label)}</strong></span>
          ${c.meritToken ? '<span class="tag-pill mint">Tanda Prestasi Aktif</span>' : `<span>Masa di tingkat ini: ${c.yearsAtLevel} th</span>`}
        </div>
      </div>

      <div class="panel-card" style="margin-bottom:10px;">
        <div style="font-weight:800;font-size:13px;margin-bottom:8px;">Tangga Jenjang Karier (${ov.tiers.length} Tingkat)</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${ov.tiers.map((tier) => {
            const isCur = tier.level === ov.currentLevel;
            const isDone = tier.level < ov.currentLevel;
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 9px;border-radius:8px;border:1px solid ${isCur ? 'var(--accent)' : 'var(--border)'};background:${isCur ? 'rgba(59,130,246,0.08)' : 'transparent'};font-size:12px;">
                <div style="display:flex;align-items:center;gap:7px;">
                  <span style="font-weight:800;color:${isCur ? 'var(--accent)' : isDone ? 'var(--stat-green)' : 'var(--text-muted)'};">T${tier.level}</span>
                  <span style="font-weight:${isCur ? '800' : '600'};">${escapeHtml(tier.title)}</span>
                </div>
                <span style="font-size:11px;color:${isCur ? 'var(--accent)' : isDone ? 'var(--stat-green)' : 'var(--text-muted)'};font-weight:700;">
                  ${isCur ? 'Saat Ini' : isDone ? 'Terlewati' : `Min ${tier.minYears} th · Cap ${tier.minCapaian}`}
                </span>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="panel-card">
        ${ov.isMaxLevel ? `
          <div style="font-weight:800;font-size:13px;color:var(--stat-green);">Jabatan Puncak Tercapai</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">Kamu telah menempati tingkat tertinggi pada jalur ${escapeHtml(ov.archetype.label)}.</div>
        ` : `
          <div style="font-weight:800;font-size:13px;">Target Berikutnya: ${escapeHtml(ov.nextTier.title)} (Tingkat ${ov.nextTier.level})</div>
          ${ov.missing.length ? `
            <ul style="margin:8px 0 10px 16px;padding:0;font-size:11.5px;color:var(--text-muted);line-height:1.5;">
              ${ov.missing.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
            </ul>
          ` : `
            <div style="font-size:12px;color:var(--stat-green);margin:6px 0 10px;">Seluruh syarat naik pangkat telah terpenuhi!</div>
          `}
          <button class="btn-primary" id="btn-tier-promo" style="width:100%;" ${ov.canPromote ? '' : 'disabled'}>
            ${ov.promoUsed ? 'Pengajuan Promosi Tahun Ini Sudah Digunakan' : `Ajukan Naik Pangkat ke ${escapeHtml(ov.nextTier.title)}`}
          </button>
        `}
      </div>
    `;

    content.querySelector('#btn-tier-promo')?.addEventListener('click', () => {
      ctx.confirmAction({
        category: 'KENAIKAN PANGKAT', ribbonTone: 'mint', ico: 'chart',
        title: `Ajukan Naik Pangkat ke ${ov.nextTier.title}`,
        prompt: 'Ajukan penilaian kenaikan jenjang karier berdasarkan capaian, pengaruh, dan dukungan Pembimbing?',
        cost: 0, cta: 'Ajukan Sekarang',
        onConfirm: () => attemptTierPromotion(state)
      });
    });
    return;
  }

  if (ctx.workSub === 'lingkaran') {
    const list = (c.coworkers || []).filter(Boolean);
    content.innerHTML = `
      <div class="panel-card" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;font-size:12px;">
        <span>Catatan Kepegawaian</span>
        <span class="tag-pill ${spBadgeTone}">${spBadgeLabel}</span>
      </div>
      <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
        Anggota Lingkaran Kerja tidak otomatis masuk Tab Relasi. Gunakan tombol <strong>Ajak Berteman</strong> atau <strong>Dekati</strong> jika ingin menjalin hubungan pribadi.
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${list.map((cw) => {
          const linked = (state.npcs || []).find((n) => n && n.id === cw.id) || null;
          const relTag = linked
            ? (linked.group === 'partner' ? 'Pasangan' : linked.isBestFriend ? 'Sahabat' : 'Di Relasi')
            : '';
          const roleTone = cw.workRole === 'pembimbing' ? 'amber' : cw.workRole === 'pesaing' ? 'red' : cw.workRole === 'bawahan' ? 'cyan' : 'mint';
          return `
            <div class="panel-card" style="padding:10px;">
              <div style="display:flex;gap:10px;align-items:center;">
                <div class="avatar-frame sm"><canvas data-wcv="${cw.id}"></canvas></div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">${escapeHtml(cw.name)}</strong>
                    <span class="tag-pill ${roleTone}">${escapeHtml(cw.workRoleLabel || 'Rekan')}</span>
                    ${relTag ? `<span class="tag-pill mint">${relTag}</span>` : ''}
                  </div>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(cw.job || cw.role || 'Rekan Kerja')} · ${escapeHtml(cw.trait || 'Kooperatif')}</div>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px;">
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
                    <span>Kedekatan</span><strong>${cw.closeness || 0}</strong>
                  </div>
                  <div class="mini-bar"><div class="mini-fill" style="width:${cw.closeness || 0}%;background:${barColor(cw.closeness || 0)};"></div></div>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
                    <span>Penilaian Kerja</span><strong>${cw.workRating || 0}</strong>
                  </div>
                  <div class="mini-bar"><div class="mini-fill" style="width:${cw.workRating || 0}%;background:${barColor(cw.workRating || 0)};"></div></div>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                <button class="btn-sec" style="font-size:11.5px;padding:5px 8px;" data-cw-act="minta_masukan" data-cw-id="${cw.id}">Minta Masukan</button>
                <button class="btn-sec" style="font-size:11.5px;padding:5px 8px;" data-cw-act="kolaborasi" data-cw-id="${cw.id}">Kolaborasi</button>
                <button class="btn-sec" style="font-size:11.5px;padding:5px 8px;" data-cw-act="bantu_tugas" data-cw-id="${cw.id}">Bantu Tugas</button>
                ${!linked ? `<button class="btn-sec" style="font-size:11.5px;padding:5px 8px;border-color:var(--accent);color:var(--accent);" data-cw-act="add_friend" data-cw-id="${cw.id}">Ajak Berteman</button>` : ''}
                ${(!linked || linked.group !== 'partner') && (state.char.age >= 18) ? `<button class="btn-sec" style="font-size:11.5px;padding:5px 8px;" data-cw-act="approach" data-cw-id="${cw.id}">Dekati</button>` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>
    `;

    content.querySelectorAll('[data-wcv]').forEach((cv) => {
      const cw = list.find((x) => x.id === cv.dataset.wcv);
      if (cw) drawPixelAvatar(cv, cw);
    });
    content.querySelectorAll('[data-cw-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cwId = btn.dataset.cwId;
        const act = btn.dataset.cwAct;
        if (act === 'add_friend' || act === 'approach') {
          ctx.runAction(() => interactWorkColleague(state, cwId, act), cwId);
          return;
        }
        const cw = list.find((x) => x.id === cwId);
        const beforeClose = cw?.closeness || 0;
        const beforeRate = cw?.workRating || 0;
        const res = interactWorkColleague(state, cwId, act);
        ctx.save();
        if (res?.ok) {
          const dClose = (cw?.closeness || 0) - beforeClose;
          const dRate = (cw?.workRating || 0) - beforeRate;
          const title = res.resultCard?.title || `Interaksi ${cw?.name || ''}`;
          ctx.toast?.(`${title} · Dekat +${dClose}, Nilai Kerja +${dRate}.`, { inline: true });
        } else if (res?.msg) {
          ctx.toast?.(res.msg, { inline: true });
        }
        ctx.refresh();
      });
    });
    return;
  }

  // Sub-tab: Pendapatan
  const annualEst = Math.round((c.salary || 0) * 13);
  content.innerHTML = `
    <div class="panel-card" style="margin-bottom:10px;">
      <div style="font-weight:800;font-size:13px;margin-bottom:8px;">Rincian Kompensasi</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
        <div class="kv-box">
          <div class="kv-k">Gaji Bulanan</div>
          <div class="kv-v" style="font-size:13px;">${rp(c.salary)}</div>
        </div>
        <div class="kv-box">
          <div class="kv-k">Estimasi Tahunan + THR</div>
          <div class="kv-v" style="font-size:13px;">${rp(annualEst)}</div>
        </div>
      </div>
      <div style="margin-top:10px;">
        ${ov.archetype.allowCompReview ? `
          <button class="btn-primary" id="btn-open-comp" style="width:100%;" ${c.compReviewUsed || c.spCount >= 2 ? 'disabled' : ''}>
            ${c.compReviewUsed ? 'Tinjau Kompensasi Tahun Ini Sudah Digunakan' : c.spCount >= 2 ? 'Terkunci Saat SP2 Aktif' : 'Ajukan Tinjau Kompensasi'}
          </button>
        ` : `
          <div style="font-size:11.5px;color:var(--text-muted);padding:6px 8px;border:1px solid var(--border);border-radius:8px;">
            Skala kompensasi mengikuti ketentuan resmi negara. Kenaikan gaji berlangsung melalui kenaikan pangkat atau golongan.
          </div>
        `}
      </div>
    </div>

    ${c.poachOffer ? `
      <div class="panel-card" style="border-color:var(--stat-green);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="tag-pill mint">Bajak Talenta</span>
          <strong style="color:var(--stat-green);font-size:12px;">${escapeHtml(c.poachOffer.pctText)}</strong>
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-top:6px;">${escapeHtml(c.poachOffer.company)}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
          Tawaran posisi Tingkat ${c.poachOffer.level} (${escapeHtml(c.poachOffer.tierTitle)}) dengan gaji <strong>${rp(c.poachOffer.salary)}</strong> per bulan.
        </div>
        <button class="btn-primary" id="btn-open-poach" style="width:100%;margin-top:8px;">Tinjau Tawaran Bajak Talenta</button>
      </div>
    ` : ''}

    <div class="menu-list" style="margin-bottom:10px;">
      <button class="menu-row" id="btn-work-retire">
        <div class="menu-left"><span class="menu-ico">${pxIcon('shield', 16)}</span><span class="menu-label">Ajukan Pensiun</span></div>
        <span class="tag-pill">Min 56 th atau 20 th kerja</span>
      </button>
      <button class="menu-row" id="btn-work-resign">
        <div class="menu-left"><span class="menu-ico">${pxIcon('door', 16)}</span><span class="menu-label">Mengundurkan Diri</span></div>
        <span class="tag-pill red">Keluar</span>
      </button>
    </div>

    ${c.history?.length ? `
      <div class="section-bar"><span class="section-title">Riwayat Karier</span></div>
      <div class="panel-card" style="font-size:12px;line-height:1.6;">
        ${c.history.slice(-6).reverse().map((h) => `
          <div>• <strong>${escapeHtml(h.title)}</strong> — ${escapeHtml(h.company)} (${h.years} th)${h.fired ? ' [PHK]' : h.poached ? ' [Pindah Tawaran]' : ''}</div>
        `).join('')}
      </div>
    ` : ''}
  `;

  content.querySelector('#btn-open-comp')?.addEventListener('click', () => {
    ctx.openModal({ type: 'work_comp_review' });
  });
  content.querySelector('#btn-open-poach')?.addEventListener('click', () => {
    ctx.openModal({ type: 'work_poach_offer' });
  });
  content.querySelector('#btn-work-retire')?.addEventListener('click', () => {
    ctx.confirmAction({
      category: 'PURNA TUGAS', ribbonTone: 'mint', ico: 'shield',
      title: 'Ajukan Pensiun',
      prompt: 'Akhiri karier aktif dan terima pesangon serta manfaat pensiun jika memenuhi syarat?',
      cost: 0, cta: 'Ajukan Pensiun',
      onConfirm: () => workAction(state, 'retire')
    });
  });
  content.querySelector('#btn-work-resign')?.addEventListener('click', () => {
    ctx.confirmAction({
      category: 'PENGUNDURAN DIRI', ribbonTone: 'red', ico: 'door',
      title: 'Mengundurkan Diri',
      prompt: `Keluar dari ${c.company}? Portofolio Industri kamu tetap tersimpan untuk pekerjaan berikutnya.`,
      cost: 0, cta: 'Konfirmasi Keluar',
      onConfirm: () => workAction(state, 'resign')
    });
  });
}

// =====================================================================
// MODAL WORK SYSTEM: Situasi Lapangan, Tantangan Utama, Kompensasi, Bajak
// =====================================================================
export function renderWorkModal(root, modal, state, ctx, { closeTemp, closeTempAndRefresh }) {
  if (!modal) return false;

  if (modal.type === 'work_situation') {
    const c = ensureWorkProgressionState(state);
    const sit = c?.pendingSituation;
    if (!sit) { closeTemp(); return true; }
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box work-modal-box">
          <div class="modal-head">
            <div class="work-modal-head-text">
              <div class="modal-kicker">SITUASI LAPANGAN</div>
              <h3 class="modal-title">${escapeHtml(sit.title)}</h3>
            </div>
            <button type="button" class="icon-close" id="ws-close" aria-label="Tutup">×</button>
          </div>
          <p class="work-modal-body">${escapeHtml(sit.body)}</p>
          <div class="choice-stack">
            ${sit.choices.map((ch) => `
              <button type="button" class="choice-btn" data-ws-pick="${ch.idx}">${escapeHtml(ch.label)}</button>
            `).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#ws-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-ws-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.wsPick);
        ctx.tempModal = null;
        ctx.runAction(() => resolveWorkSituation(state, idx));
      });
    });
    return true;
  }

  if (modal.type === 'work_challenge') {
    const view = getActiveChallengeView(state);
    if (!view) { closeTemp(); return true; }
    const pct = Math.round((view.score / 9) * 100);
    const zoneLabel = view.score >= 7 ? 'CEMERLANG' : view.score >= 4 ? 'TUNTAS' : 'TERHAMBAT';
    const zoneColor = view.score >= 7 ? 'var(--stat-green)' : view.score >= 4 ? 'var(--accent)' : 'var(--stat-red)';
    const lastStep = view.history[view.history.length - 1] || null;

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box work-modal-box">
          <div class="modal-head">
            <div class="work-modal-head-text">
              <div class="modal-kicker">TANTANGAN UTAMA · 3 TAHAP</div>
              <h3 class="modal-title">${escapeHtml(view.title)}</h3>
            </div>
            <button type="button" class="icon-close" id="wc-close" aria-label="Tutup">×</button>
          </div>
          <div class="panel-card" style="padding:9px 10px;margin:8px 0 10px;">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px;">
              <span>Skor Tantangan: <strong>${view.score} dari 9</strong></span>
              <strong style="color:${zoneColor};">${zoneLabel}</strong>
            </div>
            <div class="mini-bar"><div class="mini-fill" style="width:${pct}%;background:${zoneColor};"></div></div>
          </div>
          ${lastStep ? `
            <div style="font-size:12px;padding:8px 10px;border-radius:8px;background:rgba(59,130,246,0.08);margin-bottom:10px;line-height:1.45;">
              <strong>Catatan Tahap Sebelumnya (+${lastStep.score}):</strong> ${escapeHtml(lastStep.feedback)}
            </div>
          ` : ''}
          ${!view.done && view.currentStage ? `
            <div style="font-weight:800;font-size:13px;margin-bottom:4px;">${escapeHtml(view.currentStage.stepTitle)}</div>
            <p style="font-size:12.5px;color:var(--text-muted);line-height:1.5;margin:0 0 12px;">${escapeHtml(view.currentStage.prompt)}</p>
            <div class="choice-stack">
              ${view.currentStage.choices.map((ch, idx) => `
                <button class="choice-btn" data-wc-pick="${idx}">${escapeHtml(ch.label)}</button>
              `).join('')}
            </div>
          ` : `
            <div class="panel-card" style="border-color:${zoneColor};margin-bottom:12px;">
              <div style="font-weight:800;font-size:14px;color:${zoneColor};">Hasil Akhir: ${escapeHtml(view.grade)}</div>
              <p style="font-size:12.5px;margin:6px 0 0;line-height:1.5;">${escapeHtml(view.summaryText)}</p>
            </div>
            <button class="btn-primary" id="wc-finish" style="width:100%;">Selesai</button>
          `}
        </div>
      </div>`;

    root.querySelector('#wc-close')?.addEventListener('click', () => {
      if (view.done) clearCompletedChallenge(state);
      closeTempAndRefresh();
    });
    root.querySelector('#wc-finish')?.addEventListener('click', () => {
      clearCompletedChallenge(state);
      ctx.save();
      closeTempAndRefresh();
    });
    root.querySelectorAll('[data-wc-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        advanceWorkChallengeStage(state, Number(btn.dataset.wcPick));
        ctx.save();
        renderWorkModal(root, modal, state, ctx, { closeTemp, closeTempAndRefresh });
      });
    });
    return true;
  }

  if (modal.type === 'work_comp_review') {
    const c = ensureWorkProgressionState(state);
    if (!c?.jobId) { closeTemp(); return true; }
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box work-modal-box">
          <div class="modal-head">
            <div class="work-modal-head-text">
              <div class="modal-kicker">TINJAU KOMPENSASI</div>
              <h3 class="modal-title">Ajukan Kenaikan Gaji</h3>
            </div>
            <button type="button" class="icon-close" id="wcr-close" aria-label="Tutup">×</button>
          </div>
          <p style="font-size:12.5px;color:var(--text-muted);margin:6px 0 12px;line-height:1.5;">
            Gaji saat ini <strong>${rp(c.salary)}</strong> per bulan. Pilih tingkat kenaikan yang ingin kamu ajukan (maks 1 kali per tahun).
          </p>
          <div class="choice-stack">
            ${COMP_REVIEW_TIERS.map((t) => `
              <button class="choice-btn" data-wcr-tier="${t.id}" style="text-align:left;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;">
                  <span>${escapeHtml(t.label)}</span>
                  <span style="color:var(--stat-green);">${escapeHtml(t.pctText)} (${rp(Math.round(c.salary * (1 + t.pct)))})</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;font-weight:500;">${escapeHtml(t.desc)}</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#wcr-close')?.addEventListener('click', closeTemp);
    root.querySelectorAll('[data-wcr-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tierId = btn.dataset.wcrTier;
        ctx.tempModal = null;
        ctx.runAction(() => runCompensationReview(state, tierId));
      });
    });
    return true;
  }

  if (modal.type === 'work_poach_offer') {
    const c = ensureWorkProgressionState(state);
    const offer = c?.poachOffer;
    if (!offer) { closeTemp(); return true; }
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box work-modal-box">
          <div class="modal-head">
            <div class="work-modal-head-text">
              <div class="modal-kicker">BAJAK TALENTA</div>
              <h3 class="modal-title">Tawaran dari ${escapeHtml(offer.company)}</h3>
            </div>
            <button type="button" class="icon-close" id="wpo-close" aria-label="Tutup">×</button>
          </div>
          <p style="font-size:12.5px;line-height:1.5;margin:6px 0 10px;">
            Rekam jejak dan Portofolio Industri kamu menarik perhatian <strong>${escapeHtml(offer.company)}</strong>.
          </p>
          <div class="panel-card" style="margin-bottom:12px;font-size:12.5px;line-height:1.6;">
            <div><strong>Saat Ini:</strong> ${escapeHtml(c.company)} · Tingkat ${c.level} · ${rp(c.salary)} per bulan</div>
            <div style="color:var(--stat-green);"><strong>Tawaran Baru:</strong> ${escapeHtml(offer.company)} · Tingkat ${offer.level} (${escapeHtml(offer.tierTitle)}) · ${rp(offer.salary)} per bulan (${escapeHtml(offer.pctText)})</div>
          </div>
          <div class="seg-row">
            <button class="btn-sec" id="wpo-decline">Tolak dan Bertahan</button>
            <button class="btn-primary" id="wpo-accept">Terima Tawaran</button>
          </div>
        </div>
      </div>`;
    root.querySelector('#wpo-close')?.addEventListener('click', closeTemp);
    root.querySelector('#wpo-decline')?.addEventListener('click', () => {
      ctx.tempModal = null;
      ctx.runAction(() => respondPoachOffer(state, false));
    });
    root.querySelector('#wpo-accept')?.addEventListener('click', () => {
      ctx.tempModal = null;
      ctx.runAction(() => respondPoachOffer(state, true));
    });
    return true;
  }

  return false;
}

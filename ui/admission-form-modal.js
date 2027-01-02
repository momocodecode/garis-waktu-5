// UI Modular Langkah 2: Penjurusan SMA (IPA/IPS), Kuis TKA & UTBK, Formulir Multi-Slot, Persimpangan Lulus SMA & Roadmap SIAP/BELUM
// Dirancang ramah mobile 390px & Mode Modern Abadi (hanya menampilkan Umur, tanpa tahun kalender).

import { rp } from '../data/eras.js?v=v45';
import { getAllowedMajorsForUniversity } from '../data/education-data.js?v=v45';
import { isDomesticPtn, isDomesticPts } from '../data/admission-rules-data.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { addLog } from '../engine/journal.js?v=v45';
import {
  getSchoolsForLevel, clearEkskulOnLeave, getFamilyYearlyEduBudget, getEducationLiquidFunds
} from '../engine/education-engine.js?v=v45';
import {
  getHousingOptionsForSchool, getDefaultHousingForSchool, isSchoolAtOriginCity
} from '../engine/student-housing-engine.js?v=v45';
import {
  ensureAdmissionFields, getEffectiveTrackLabel, setSmaTrack,
  pickAdmissionQuizQuestions, computeTkaScore, computeUtbkScore,
  isSnbpEligible, isSnbpLockedPtn, runSnbpSelection, rejectSnbpOffer,
  canAttemptKedinasan, runKedinasanSelection,
  canTakeGapYear, startAdmissionGapYear,
  evaluateSmaChance, evaluateCollegeChance, computeCombinedChance,
  validateCollegeFormSlots, evaluateMultiSlotAdmission,
  enrollFromAdmissionOffer, resolveOfferScholarshipPreview, getEstimatedHousingCostForOffer, findLocalSafetyNetSma
} from '../engine/admission-engine.js?v=v45';
import { getRng } from '../engine/rng.js?v=v45';
import { FUTURE_PLANS_CATALOG } from '../data/future-plans-data.js?v=v45';
import { evaluatePlan } from '../engine/future-plans-engine.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';

function toneColor(tone) {
  if (tone === 'mint') return 'var(--mint, #10b981)';
  if (tone === 'cyan') return 'var(--accent, #0284c7)';
  if (tone === 'amber') return 'var(--amber, #d97706)';
  if (tone === 'red') return 'var(--danger, #dc2626)';
  return 'var(--text-muted, #64748b)';
}

function bandStampCls(tone) {
  if (tone === 'mint' || tone === 'cyan') return 'aman';
  if (tone === 'amber' || tone === 'neutral') return 'berat';
  return 'tidak';
}

function renderChancePill(ev) {
  if (!ev) return '';
  if (ev.blockedReason) return `<span class="sch-stamp tidak" style="font-size:10px;">TERKUNCI</span>`;
  return `<span class="sch-stamp ${bandStampCls(ev.tone)}" style="font-size:10px;font-variant-numeric:tabular-nums;">${ev.label} ${ev.pct}%</span>`;
}

function getRiskWarnings(state) {
  const warns = [];
  const loans = state.finance?.loans || [];
  const highRateDebt = loans.some((l) => (l.rate || 0) >= 0.15 || String(l.kind || '').includes('pinjol'));
  if (highRateDebt) {
    warns.push('Kamu memiliki utang berbunga tinggi / pinjol aktif. Pertimbangkan biaya kuliah & IPI dengan hati-hati.');
  }
  if (state.char?.isBurnout) {
    warns.push('Status Burnout aktif! Skor TKA/UTBK terkena penalti (−8 / −45). Tambah jam tidur ≥ 56 jam/mgg sebelum ujian ulang.');
  } else if (state.char?.lowRestStreak === 1) {
    warns.push('Jam tidur tipis — rawan Burnout jika tidak ditambah.');
  }
  return warns;
}

// ===== MODAL PENJURUSAN SMA KELAS 11 (IPA vs IPS) =====
export function renderSmaTrackModal(root, state, ctx, modal, { closeQueue, closeTemp }) {
  const isFromQueue = !ctx.tempModal && state.modalQueue[0]?.type === 'sma_track_choice';
  const done = () => { if (isFromQueue) closeQueue(); else closeTemp(); };
  const age = Math.max(0, Math.round(state.char?.age || 0));

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('school', 15)} Penjurusan SMA (Kelas 11)</div>
          <span class="meta-inline">Usia ${age} th</span>
        </div>
        <div class="modal-scroll">
          <p style="font-size:12.5px;color:var(--text-muted);margin:0 0 10px;">
            Pilih peminatan belajarmu. Pilihan ini memengaruhi peluang masuk prodi kuliah dan aturan lintas jurusan saat seleksi PTN.
          </p>
          <div class="choice-stack">
            <button class="sch-card" data-pick-track="IPA" style="min-height:76px;text-align:left;">
              <div class="sch-card-left">
                <div class="sch-name">IPA (Sains &amp; Matematika)</div>
                <div class="sch-cost">Linier: Kedokteran, Farmasi, Keperawatan, Informatika, Teknik, Arsitektur, Agribisnis</div>
                <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Lintas ke prodi sosial hanya kena penalti ringan (−10).</div>
              </div>
              <div class="sch-card-right"><span class="sch-stamp aman">PILIH</span></div>
            </button>
            <button class="sch-card" data-pick-track="IPS" style="min-height:76px;text-align:left;">
              <div class="sch-card-left">
                <div class="sch-name">IPS (Sosial &amp; Humaniora)</div>
                <div class="sch-cost">Linier: Hukum, Ekonomi, Akuntansi, Manajemen, Psikologi, Komunikasi, Sastra, PGSD</div>
                <div style="font-size:11px;color:var(--amber);margin-top:2px;">Lintas ke Teknik/IT kena penalti −50; Kedokteran/Farmasi sangat ketat (−100).</div>
              </div>
              <div class="sch-card-right"><span class="sch-stamp berat">PILIH</span></div>
            </button>
          </div>
        </div>
      </div>
    </div>`;

  root.querySelectorAll('[data-pick-track]').forEach((b) => b.addEventListener('click', () => {
    const res = setSmaTrack(state, b.dataset.pickTrack);
    ctx.toast(res.msg);
    if (res.ok) { ctx.save(); done(); }
  }));
}

// ===== ROADMAP CHECKLIST SIAP / BELUM (untuk Tab Sekolah mulai SMA Kelas 10) =====
export function renderPostGradRoadmapHtml(state) {
  const targetIds = ['ptn_snbp_kip', 'ptn_utbk_top', 's1_luar_negeri_mext', 's1_luar_negeri_gks', 'akademi_akmil_akpol'];
  const items = targetIds
    .map((id) => FUTURE_PLANS_CATALOG.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => ({ plan: p, ev: evaluatePlan(state, p) }));

  if (!items.length) return '';
  return `
    <div class="section-bar" style="margin-top:10px;">
      <span class="section-title">Rencana Setelah Lulus (SIAP / BELUM)</span>
      <button class="btn-sec" id="rm-open-plans" style="font-size:11px;padding:4px 8px;min-height:30px;">Tab Rencana →</button>
    </div>
    <div class="choice-stack" style="gap:6px;">
      ${items.map(({ plan, ev }) => {
        const coreReqs = (ev.reqs || []).filter((r) => !r.isRegRow);
        const pct = Math.max(0, Math.min(100, Number(ev.chance?.pct) || 0));
        return `
          <div class="panel-card" style="padding:8px 10px;margin:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:12px;">${plan.title}</strong>
              <span class="tag-pill ${pct >= 78 ? 'mint' : pct >= 52 ? 'cyan' : 'amber'}" style="font-size:10px;font-variant-numeric:tabular-nums;">${pct}%</span>
            </div>
            <div style="height:5px;background:rgba(148,163,184,0.22);border-radius:99px;overflow:hidden;margin:5px 0 6px;">
              <div style="height:100%;width:${pct}%;background:${pct >= 78 ? 'var(--mint, #10b981)' : pct >= 52 ? 'var(--accent, #0284c7)' : 'var(--amber, #d97706)'};"></div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
              ${coreReqs.slice(0, 4).map((r) => `
                <span style="font-size:10.5px;padding:2px 6px;border-radius:6px;background:${r.met ? 'rgba(16,185,129,0.12)' : 'rgba(217,119,6,0.12)'};color:${r.met ? 'var(--mint, #059669)' : 'var(--amber, #b45309)'};font-weight:700;">
                  ${r.label} ${r.currentText}/${r.targetText} ${r.met ? 'SIAP' : 'BELUM'}
                </span>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>`;
}

// ===== HELPER: LANGKAH KUIS SINGKAT (TKA / UTBK) =====
function renderQuizStep(root, state, ctx, modal, kind, { canClose, dismissEdu, rerender, onComplete }) {
  if (!modal._qList || modal._qKind !== kind) {
    modal._qKind = kind;
    modal._qList = pickAdmissionQuizQuestions(kind, getRng(state), 5);
    modal._qIdx = 0;
    modal._qCorrect = 0;
  }
  const q = modal._qList[modal._qIdx];
  const age = Math.max(0, Math.round(state.char?.age || 0));
  const title = kind === 'TKA' ? 'Ujian Pemetaan TKA (SMP)' : 'Ujian UTBK (SNBT)';
  const desc = kind === 'TKA'
    ? 'Hasil TKA (skala 0–100) memengaruhi peluang masuk SMA Unggulan & Boarding Nasional.'
    : 'Hasil UTBK (skala 250–850) menentukan peluang PTN, Mandiri, & pemetaan seleksi kuliah.';

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('scroll', 15)} ${title}</div>
          <span class="meta-inline">Usia ${age} th · ${modal._qIdx + 1}/${modal._qList.length}</span>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:6px;">${desc}</div>
        ${state.char?.isBurnout ? `<div style="font-size:11px;color:var(--danger);font-weight:700;margin-bottom:6px;">Peringatan Burnout: skor akhir terkena penalti ${kind === 'TKA' ? '−8' : '−45'} poin.</div>` : ''}
        <div style="font-size:11px;color:var(--accent);font-weight:700;margin-bottom:4px;">Topik: ${q.topic}</div>
        <div class="modal-body"><strong>${q.q}</strong></div>
        <div class="choice-stack">
          ${q.opts.map((opt, idx) => `<button class="choice-btn" data-adm-opt="${idx}" style="min-height:46px;text-align:left;">${opt}</button>`).join('')}
        </div>
        ${canClose ? `<div style="margin-top:8px;"><button class="btn-sec" id="adm-close" style="min-height:40px;">Tutup</button></div>` : ''}
      </div>
    </div>`;

  root.querySelector('#adm-close')?.addEventListener('click', dismissEdu);
  root.querySelectorAll('[data-adm-opt]').forEach((b) => b.addEventListener('click', () => {
    if (Number(b.dataset.admOpt) === q.a) modal._qCorrect += 1;
    modal._qIdx += 1;
    if (modal._qIdx >= modal._qList.length) {
      const cor = modal._qCorrect;
      const tot = modal._qList.length;
      modal._qList = null;
      onComplete(cor, tot);
    } else {
      rerender();
    }
  }));
}

// ===== HELPER: LANGKAH PILIH TEMPAT TINGGAL (menggunakan student-housing-engine) =====
function renderOfferHousingStep(root, state, ctx, modal, offer, { canClose, dismissEdu, rerender }) {
  const sch = offer.school;
  const schol = resolveOfferScholarshipPreview(state, offer);
  const freeTuition = Boolean(schol.freeTuition);
  const freeBoarding = Boolean(schol.freeBoarding);
  const options = getHousingOptionsForSchool(state, sch, { freeBoarding });
  const preferredFreeOpt = freeBoarding
    ? options.find((o) => !o.locked && o.costYearly === 0)
    : null;
  const selectedHousing = (modal._housingId && options.some((o) => o.id === modal._housingId && !o.locked))
    ? modal._housingId
    : (preferredFreeOpt?.id || options.find((o) => !o.locked)?.id || getDefaultHousingForSchool(state, sch));
  modal._housingId = selectedHousing;
  const chosenOpt = options.find((o) => o.id === selectedHousing) || options[0];
  const famBudget = getFamilyYearlyEduBudget(state);
  const liquidNow = getEducationLiquidFunds(state);
  const rawAnnualTuition = schol.evalNow ? schol.evalNow.annualCost : Math.max(0, Number(sch.biaya) || 0);
  const effTuition = freeTuition ? 0 : rawAnnualTuition;
  const ipiCost = Math.max(0, Number(offer.ipiCost) || 0);
  const housingCost = chosenOpt?.costYearly || 0;

  const famCoversTuition = Math.min(effTuition, famBudget);
  const tuitionSelfNeed = Math.max(0, effTuition - famCoversTuition);
  const famAfterTuition = Math.max(0, famBudget - famCoversTuition);
  const famCoversIpi = Math.min(ipiCost, famAfterTuition);
  const ipiSelfNeed = Math.max(0, ipiCost - famCoversIpi);
  const famAfterIpi = Math.max(0, famAfterTuition - famCoversIpi);
  const housingSelfNeed = Math.max(0, housingCost - famAfterIpi);
  const totalUpfrontSelf = tuitionSelfNeed + ipiSelfNeed + housingSelfNeed;
  const canDeferBasic = ['asrama', 'numpang_saudara', 'kos_hemat'].includes(selectedHousing)
    && housingSelfNeed > 0
    && totalUpfrontSelf > liquidNow
    && liquidNow >= (tuitionSelfNeed + ipiSelfNeed);
  const hasFreeAltHousing = options.some((o) => !o.locked && o.costYearly === 0 && o.id !== selectedHousing);

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('home', 15)} Pilih Tempat Tinggal</div>
          <div class="modal-head-actions">
            <button class="btn-sec" id="adm-h-back" style="min-height:40px;">Kembali</button>
          </div>
        </div>
        <div class="modal-scroll">
          <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:8px;">
            Diterima di <strong style="color:var(--text);">${sch.name}</strong>${offer.majorName ? ` (${offer.majorName})` : ''} · ${sch.cityLabel || 'Lokal'}
          </div>
          ${freeTuition ? `
            <div class="panel-card" style="margin-bottom:8px;border-color:var(--mint);font-size:12px;color:var(--mint);font-weight:700;">
              🎓 ${schol.scholarshipLabel || 'Beasiswa Aktif'} — bebas biaya UKT/SPP${freeBoarding ? ' serta gratis Asrama & Numpang Saudara!' : '!'}
            </div>
          ` : ''}
          <div class="choice-stack">
            ${options.map((opt) => {
              const isSel = opt.id === selectedHousing;
              return `
                <button class="sch-card ${opt.locked ? 'locked' : ''} ${isSel ? 'active' : ''}" data-adm-h="${opt.id}" ${opt.locked ? 'disabled' : ''}
                  style="min-height:56px;border-width:${isSel ? '2px' : '1px'};border-color:${isSel ? 'var(--accent, #0284c7)' : ''};text-align:left;">
                  <div class="sch-card-left">
                    <div class="sch-name">${opt.label}</div>
                    <div class="sch-cost">${opt.costYearly > 0 ? `${rp(opt.costYearly)}/th` : (opt.freeViaScholarship ? 'Gratis (Beasiswa)' : 'Rp 0/th')} · ${opt.freeHoursNote}</div>
                    <div style="font-size:11px;color:${opt.locked ? 'var(--danger)' : 'var(--text-muted)'};">${opt.locked ? opt.reason : opt.desc}</div>
                  </div>
                  <div class="sch-card-right">
                    <span class="sch-stamp ${opt.locked ? 'tidak' : isSel ? 'aman' : ''}">${opt.locked ? 'TERKUNCI' : isSel ? 'DIPILIH' : 'PILIH'}</span>
                  </div>
                </button>`;
            }).join('')}
          </div>
          <div class="panel-card" style="margin-top:10px;font-size:12px;">
            <div class="fin-row"><span>SPP / UKT tahunan</span><strong>${effTuition > 0 ? rp(effTuition) : (freeTuition ? 'Gratis (Beasiswa)' : 'Gratis')}</strong></div>
            ${ipiCost > 0 ? `<div class="fin-row"><span>Uang Pangkal (IPI) Mandiri</span><strong>${rp(ipiCost)}</strong></div>` : ''}
            <div class="fin-row"><span>Hunian (${chosenOpt?.shortLabel || '-'})</span><strong>${housingCost > 0 ? rp(housingCost) : (chosenOpt?.freeViaScholarship ? 'Gratis (Beasiswa)' : 'Rp 0')}</strong></div>
            <div class="fin-row"><span>Anggaran keluarga</span><strong>${rp(famBudget)}/th</strong></div>
            <div class="fin-row"><span>Dana likuid (Kas + Bank)</span><strong style="font-variant-numeric:tabular-nums;">${rp(liquidNow)}</strong></div>
            <div class="fin-row" style="border-top:1px solid var(--border, #e2e8f0);padding-top:6px;margin-top:6px;">
              <span><strong>Bayar Sendiri Tahun ke-1</strong></span>
              <strong style="font-variant-numeric:tabular-nums;color:${totalUpfrontSelf > liquidNow ? 'var(--amber)' : 'var(--mint)'};">${totalUpfrontSelf > 0 ? rp(totalUpfrontSelf) : 'Gratis (Rp 0)'}</strong>
            </div>
          </div>
          ${hasFreeAltHousing && totalUpfrontSelf > liquidNow ? `
            <div class="panel-card" style="margin-top:8px;border-color:var(--mint);font-size:11.5px;color:var(--text-muted);">
              Tip: Kamu punya pilihan hunian <strong>Gratis (Rp 0)</strong> di atas agar langsung bisa mendaftar tanpa mengeluarkan dana awal.
            </div>
          ` : ''}
          ${modal._housingError ? `
            <div class="panel-card" style="margin-top:8px;border-color:var(--danger);font-size:11.5px;color:var(--danger);">
              ${modal._housingError}
            </div>
          ` : ''}
        </div>
        <div class="choice-stack" style="padding-top:8px;gap:6px;">
          ${canDeferBasic ? `
            <button class="btn-primary" id="adm-h-defer" style="width:100%;min-height:48px;">
              Daftar &amp; Bayar Hunian Bulanan (Tagihan Tahun Berjalan)
            </button>
            <button class="btn-sec" id="adm-h-go" style="width:100%;min-height:42px;font-size:12px;">
              Bayar Lunas 1 Tahun (${rp(totalUpfrontSelf)})
            </button>
          ` : `
            <button class="btn-primary" id="adm-h-go" style="width:100%;min-height:48px;">
              Konfirmasi &amp; Daftar (${totalUpfrontSelf > 0 ? rp(totalUpfrontSelf) : 'Gratis'})
            </button>
          `}
        </div>
      </div>
    </div>`;

  root.querySelector('#adm-h-back')?.addEventListener('click', () => {
    modal._pendingOffer = null;
    modal._housingError = null;
    rerender();
  });
  root.querySelectorAll('[data-adm-h]').forEach((b) => b.addEventListener('click', () => {
    modal._housingId = b.dataset.admH;
    modal._housingError = null;
    rerender();
  }));
  const submitHousing = (deferHousing = false) => {
    const res = enrollFromAdmissionOffer(state, offer, { housingId: selectedHousing, deferHousing });
    ctx.toast(res.msg);
    if (res.ok) {
      modal._housingError = null;
      ctx.save();
      dismissEdu();
    } else {
      modal._housingError = res.msg || 'Pendaftaran gagal.';
      rerender();
    }
  };
  root.querySelector('#adm-h-go')?.addEventListener('click', () => submitHousing(false));
  root.querySelector('#adm-h-defer')?.addEventListener('click', () => submitHousing(true));
}

function finalizeOfferOrHousing(state, ctx, modal, offer, { dismissEdu, rerender }) {
  const sch = offer.school;
  const schol = resolveOfferScholarshipPreview(state, offer);
  if (!sch.isAbroad && sch.housingMode !== 'boarding_mandatory') {
    const opts = getHousingOptionsForSchool(state, sch, { freeBoarding: Boolean(schol.freeBoarding) });
    if (opts.length > 1) {
      modal._pendingOffer = offer;
      modal._housingError = null;
      const freeOpt = schol.freeBoarding ? opts.find((o) => !o.locked && o.costYearly === 0) : null;
      modal._housingId = freeOpt?.id || getDefaultHousingForSchool(state, sch);
      rerender();
      return;
    }
  }
  const hId = sch.isAbroad ? null : (sch.housingMode === 'boarding_mandatory' ? 'asrama' : 'rumah_ortu');
  const res = enrollFromAdmissionOffer(state, offer, { housingId: hId });
  ctx.toast(res.msg);
  if (res.ok) {
    modal._enrollError = null;
    ctx.save();
    dismissEdu();
  } else {
    modal._enrollError = res.msg || 'Pendaftaran gagal.';
    rerender();
  }
}

// ===== ALUR UTAMA: SMA (TKA + FORMULIR 3 PILIHAN) & KULIAH (SNBP -> UTBK -> PERSIMPANGAN -> 4 SLOT / KEDINASAN / GAP YEAR) =====
export function renderAdmissionFlowModal(root, state, ctx, modal, { isFromQueue, canClose, dismissEdu, rerender }) {
  ensureAdmissionFields(state);
  const year = currentYear(state);
  const age = Math.max(0, Math.round(state.char?.age || 0));
  const level = modal.nextLevel || 'SMA';

  if (modal._pendingOffer) {
    renderOfferHousingStep(root, state, ctx, modal, modal._pendingOffer, { canClose, dismissEdu, rerender });
    return;
  }

  // ======================= JALUR SMA (TKA -> SPMB 3 PILIHAN) =======================
  if (level === 'SMA') {
    const allSma = getSchoolsForLevel('SMA', year, state.char?.cityId).filter((s) => !s.isAbroad);
    if (state.edu.tkaScore === null || modal._forceTka) {
      renderQuizStep(root, state, ctx, modal, 'TKA', {
        canClose, dismissEdu, rerender,
        onComplete: (cor, tot) => {
          modal._tkaDetail = computeTkaScore(state, cor, tot);
          modal._forceTka = false;
          modal._step = 'sma_score';
          rerender();
        }
      });
      return;
    }

    if (modal._step === 'sma_score') {
      const t = modal._tkaDetail || { score: state.edu.tkaScore, burnoutPen: 0 };
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-head">
              <div class="modal-title">${pxIcon('medal', 15)} Skor Pemetaan TKA</div>
              <span class="meta-inline">Usia ${age} th</span>
            </div>
            <div class="panel-card" style="text-align:center;padding:16px;">
              <div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">SKOR TKA AKHIR SMP</div>
              <div style="font-size:36px;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums;">${t.score}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">skala 0–100 · Rapor ${state.edu.nilaiRapor ?? '—'}</div>
              ${t.burnoutPen < 0 ? `<div style="margin-top:6px;font-size:11.5px;color:var(--danger);font-weight:700;">Terkena penalti Burnout ${t.burnoutPen} poin.</div>` : ''}
            </div>
            <button class="btn-primary" id="tka-next" style="width:100%;min-height:48px;margin-top:10px;">Lanjut ke Formulir SPMB (3 Pilihan)</button>
          </div>
        </div>`;
      root.querySelector('#tka-next')?.addEventListener('click', () => { modal._step = 'sma_form'; rerender(); });
      return;
    }

    if (modal._step === 'sma_result' && modal._smaOutcome) {
      const { outcomes, acceptedOffer, usedSafetyNet } = modal._smaOutcome;
      const scholLbl = acceptedOffer.scholarshipLabel || (acceptedOffer.freeTuition ? 'Beasiswa Penuh' : null);
      const goLabel = acceptedOffer.freeTuition && acceptedOffer.freeBoarding
        ? 'Lanjut Daftar (Beasiswa Penuh · Gratis)'
        : acceptedOffer.freeTuition
          ? 'Lanjut Daftar (Beasiswa · Gratis SPP)'
          : `Lanjut Daftar${acceptedOffer.school.housingMode === 'boarding_mandatory' ? ' (Asrama Wajib)' : ''}`;
      const safetyFallback = !usedSafetyNet ? findLocalSafetyNetSma(state) : null;
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box modal-box-wide">
            <div class="modal-head">
              <div class="modal-title">${pxIcon('scroll', 15)} Hasil Seleksi SMA/SMK</div>
              <span class="meta-inline">Usia ${age} th</span>
            </div>
            <div class="modal-scroll">
              <div class="choice-stack">
                ${outcomes.map((o, i) => `
                  <div class="panel-card" style="padding:10px;margin:0;border-color:${o.passed ? 'var(--mint)' : ''};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <div>
                        <strong style="font-size:12.5px;">Pilihan ${i + 1}: ${o.school.name}</strong>
                        <div style="font-size:11px;color:var(--text-muted);">Peluang ${o.pct}% · ${o.school.cityLabel || 'Lokal'}</div>
                      </div>
                      <span class="sch-stamp ${o.passed ? 'aman' : o.skipped ? 'berat' : 'tidak'}">${o.passed ? 'LOLOS' : o.skipped ? 'LEWATI' : 'GAGAL'}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
              ${usedSafetyNet ? `
                <div class="panel-card" style="margin-top:10px;border-color:var(--amber);font-size:12px;">
                  Seluruh 3 pilihan belum lolos. Sesuai jaring pengaman zonasi, kamu otomatis diterima di <strong>${acceptedOffer.school.name}</strong> (${acceptedOffer.school.cityLabel || 'Lokal'}).
                </div>
              ` : `
                <div class="panel-card" style="margin-top:10px;border-color:var(--mint);font-size:12.5px;">
                  Selamat! Kamu diterima di <strong>${acceptedOffer.school.name}</strong> (${acceptedOffer.label}).
                  ${scholLbl ? `<div style="margin-top:6px;font-size:11.5px;color:var(--mint);font-weight:700;">🎓 Jalur ${scholLbl} aktif — bebas biaya ${acceptedOffer.freeBoarding ? 'SPP & Asrama' : 'SPP'}!</div>` : ''}
                </div>
              `}
              ${modal._enrollError ? `
                <div class="panel-card" style="margin-top:8px;border-color:var(--danger);font-size:11.5px;color:var(--danger);">
                  ${modal._enrollError}
                </div>
              ` : ''}
            </div>
            <button class="btn-primary" id="sma-res-go" style="width:100%;min-height:48px;margin-top:8px;">${goLabel}</button>
            ${safetyFallback && safetyFallback.id !== acceptedOffer.school.id ? `
              <button class="btn-sec" id="sma-res-fallback" style="width:100%;min-height:42px;margin-top:6px;font-size:12px;">
                Tolak &amp; Masuk ${safetyFallback.name} (Zonasi Gratis)
              </button>
            ` : ''}
          </div>
        </div>`;
      root.querySelector('#sma-res-go')?.addEventListener('click', () => {
        finalizeOfferOrHousing(state, ctx, modal, acceptedOffer, { dismissEdu, rerender });
      });
      root.querySelector('#sma-res-fallback')?.addEventListener('click', () => {
        if (!safetyFallback) return;
        const fallbackOffer = {
          level: 'SMA',
          school: safetyFallback,
          majorId: null,
          pathway: 'zonasi_aman',
          label: 'Zonasi Negeri Gratis',
          ipiCost: 0,
          freeTuition: safetyFallback.biaya === 0
        };
        finalizeOfferOrHousing(state, ctx, modal, fallbackOffer, { dismissEdu, rerender });
      });
      return;
    }

    // Drawer pemilih sekolah untuk slot 0/1/2
    if (!Array.isArray(modal._smaSlots)) modal._smaSlots = [null, null, null];
    if (modal._pickSmaSlot !== undefined && modal._pickSmaSlot !== null) {
      const slotIdx = modal._pickSmaSlot;
      const tab = modal._smaFilterTab || 'local';
      const filtered = allSma.filter((s) => {
        if (tab === 'local') return isSchoolAtOriginCity(state, s);
        if (tab === 'out_of_city') return !isSchoolAtOriginCity(state, s);
        if (tab === 'boarding') return s.housingMode === 'boarding_mandatory' || s.schoolType === 'boarding' || s.schoolType === 'pesantren';
        if (tab === 'intl') return s.schoolType === 'internasional';
        return true;
      });
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box modal-box-wide">
            <div class="modal-head">
              <div class="modal-title">${pxIcon('school', 15)} Pilih SMA Slot #${slotIdx + 1}</div>
              <button class="btn-sec" id="sma-p-back" style="min-height:40px;">Kembali</button>
            </div>
            <div class="chip-row" style="margin-bottom:8px;overflow-x:auto;flex-wrap:nowrap;">
              ${[['local', 'Dalam Kota'], ['out_of_city', 'Luar Kota'], ['boarding', 'Asrama / Boarding'], ['intl', 'Internasional']].map(([id, lbl]) => `
                <button class="chip-btn ${tab === id ? 'active' : ''}" data-smf="${id}" style="white-space:nowrap;flex-shrink:0;min-height:40px;">${lbl}</button>
              `).join('')}
            </div>
            <div class="modal-scroll">
              <div class="choice-stack">
                ${filtered.map((s) => {
                  const ev = evaluateSmaChance(state, s);
                  const brd = s.housingMode === 'boarding_mandatory' ? ` · Asrama ${rp(s.boardingCostYearly || 0)}/th` : '';
                  const schBadge = ev.eligibleScholarshipTrack
                    ? `<div style="font-size:10.5px;color:var(--mint);font-weight:700;">🎓 ${ev.eligibleScholarshipTrack.label} (Gratis${ev.eligibleScholarshipTrack.coversBoarding ? ' SPP & Asrama' : ' SPP'})</div>`
                    : '';
                  return `
                    <button class="sch-card ${ev.blockedReason ? 'locked' : ''}" data-pick-sma="${s.id}" ${ev.blockedReason ? 'disabled' : ''} style="min-height:60px;text-align:left;">
                      <div class="sch-card-left">
                        <div class="sch-name">${s.nationalRank ? `#${s.nationalRank} ` : ''}${s.name}</div>
                        <div style="font-size:11px;color:var(--text-muted);">${s.cityLabel || 'Lokal'} · ${s.biaya > 0 ? rp(s.biaya) + '/th' : 'SPP Gratis'}${brd}</div>
                        ${schBadge}
                        <div style="font-size:10.5px;color:${ev.blockedReason ? 'var(--danger)' : 'var(--text-muted)'};">${ev.blockedReason || ev.factors.join(' · ')}</div>
                      </div>
                      <div class="sch-card-right">${renderChancePill(ev)}</div>
                    </button>`;
                }).join('')}
              </div>
            </div>
          </div>
        </div>`;
      root.querySelector('#sma-p-back')?.addEventListener('click', () => { modal._pickSmaSlot = null; rerender(); });
      root.querySelectorAll('[data-smf]').forEach((b) => b.addEventListener('click', () => { modal._smaFilterTab = b.dataset.smf; rerender(); }));
      root.querySelectorAll('[data-pick-sma]').forEach((b) => b.addEventListener('click', () => {
        modal._smaSlots[slotIdx] = b.dataset.pickSma;
        modal._pickSmaSlot = null;
        rerender();
      }));
      return;
    }

    const evalSlots = modal._smaSlots.map((id) => {
      if (!id) return null;
      const found = allSma.find((s) => s.id === id);
      return found ? evaluateSmaChance(state, found) : null;
    });
    const comb = computeCombinedChance(evalSlots.filter(Boolean));
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('school', 15)} Formulir SPMB SMA/SMK (3 Pilihan)</div>
            ${canClose ? '<button class="btn-sec" id="adm-close" style="min-height:40px;">Tutup</button>' : ''}
          </div>
          <div class="modal-scroll">
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
              Usia ${age} th · Skor TKA: <strong style="color:var(--accent);">${state.edu.tkaScore}</strong> · Rapor: <strong>${state.edu.nilaiRapor ?? '—'}</strong>
            </div>
            <div class="choice-stack">
              ${[0, 1, 2].map((i) => {
                const ev = evalSlots[i];
                return `
                  <button class="sch-card" data-open-sma="${i}" style="min-height:60px;text-align:left;">
                    <div class="sch-card-left">
                      <div class="sch-name">${ev ? `Pilihan ${i + 1}: ${ev.school.name}` : `Pilihan ${i + 1}: (Pilih Sekolah)`}</div>
                      <div style="font-size:11px;color:var(--text-muted);">
                        ${ev ? `${ev.school.cityLabel || 'Lokal'} · ${ev.factors.join(' · ')}` : 'Ketuk untuk memilih sekolah dalam/luar kota atau asrama'}
                      </div>
                    </div>
                    <div class="sch-card-right">${ev ? renderChancePill(ev) : '<span class="tag-pill cyan">PILIH</span>'}</div>
                  </button>`;
              }).join('')}
            </div>
            <div class="panel-card" style="margin-top:10px;font-size:12px;">
              <div class="fin-row"><span>Peluang dapat salah satu</span><strong style="color:${toneColor(comb.tone)};">${comb.label} (${comb.pct}%)</strong></div>
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:4px;">Jika seluruh 3 pilihan gagal, jaring pengaman zonasi otomatis menempatkanmu di SMA/SMK lokal.</div>
            </div>
          </div>
          <div style="padding-top:8px;">
            <button class="btn-primary" id="sma-submit" style="width:100%;min-height:48px;" ${evalSlots.some(Boolean) ? '' : 'disabled'}>Kirim Formulir &amp; Lihat Hasil</button>
          </div>
        </div>
      </div>`;

    root.querySelector('#adm-close')?.addEventListener('click', dismissEdu);
    root.querySelectorAll('[data-open-sma]').forEach((b) => b.addEventListener('click', () => {
      modal._pickSmaSlot = Number(b.dataset.openSma);
      rerender();
    }));
    root.querySelector('#sma-submit')?.addEventListener('click', () => {
      const valid = evalSlots.filter(Boolean);
      modal._smaOutcome = evaluateMultiSlotAdmission(state, valid, { level: 'SMA' });
      modal._step = 'sma_result';
      rerender();
    });
    return;
  }

  // ======================= JALUR KULIAH (SNBP -> UTBK -> PERSIMPANGAN -> 4 SLOT / KEDINASAN / GAP YEAR) =======================
  const allUnis = getSchoolsForLevel('KULIAH', year, state.char?.cityId);
  const ptnList = allUnis.filter((u) => isDomesticPtn(u));
  const mandiriList = allUnis.filter((u) => !u.isAbroad && u.group !== 'ikatan_dinas' && u.jenis !== 'kedinasan');
  const abroadList = allUnis.filter((u) => Boolean(u.isAbroad));
  const kedinasanList = allUnis.filter((u) => u.group === 'ikatan_dinas' || u.jenis === 'kedinasan');
  const trackLabel = getEffectiveTrackLabel(state);
  const snbpElig = isSnbpEligible(state);
  const snbpLocked = isSnbpLockedPtn(state);

  // Lock-in #2: Tawarkan tahap SNBP lebih dulu sebelum kuis UTBK bagi siswa yang eligible
  if (!modal._snbpSkipped && !modal._step && (Boolean(modal._snbpResult) || (snbpElig.eligible && !state.edu.snbpAccepted))) {
    const selUni = ptnList.find((u) => u.id === modal._snbpUniId) || ptnList[0];
    const allowed = getAllowedMajorsForUniversity(selUni);
    const selMajor = allowed.find((m) => m.id === modal._snbpMajorId) || allowed[0];
    const ev = evaluateCollegeChance(state, selUni, selMajor?.id, 'snbp');

    if (modal._snbpResult) {
      const sr = modal._snbpResult;
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-head">
              <div class="modal-title">${pxIcon('scroll', 15)} Pengumuman SNBP</div>
              <span class="meta-inline">Usia ${age} th</span>
            </div>
            ${sr.passed ? `
              <div class="panel-card" style="border-color:var(--mint);font-size:12.5px;">
                <strong>SELAMAT! Kamu LOLOS SNBP</strong> di <strong>${sr.offer.school.name}</strong> (${sr.offer.majorName}) tanpa perlu mengerjakan UTBK.
              </div>
              <div style="font-size:11.5px;color:var(--amber);margin:8px 0;">
                Aturan resmi SNPMB: jika kamu menolak/melepas kelulusan SNBP ini, jalur <strong>SNBT &amp; Mandiri PTN</strong> otomatis terkunci di usia ${age} tahun (PTS, LN, Kedinasan &amp; Kerja tetap terbuka).
              </div>
              <div class="choice-stack">
                <button class="btn-primary" id="snbp-accept" style="min-height:48px;">Terima &amp; Daftar ${sr.offer.school.name}</button>
                <button class="btn-sec" id="snbp-reject" style="min-height:44px;color:var(--danger);">Tolak (Kunci SNBT &amp; Mandiri PTN)</button>
              </div>
            ` : `
              <div class="panel-card" style="font-size:12.5px;">
                Belum lolos SNBP di ${selUni.name} (${sr.chance.pct}%). Kamu tetap bisa mengikuti kuis <strong>UTBK</strong> sekarang!
              </div>
              <button class="btn-primary" id="snbp-to-utbk" style="width:100%;min-height:48px;margin-top:10px;">Lanjut Kuis UTBK</button>
            `}
          </div>
        </div>`;
      root.querySelector('#snbp-accept')?.addEventListener('click', () => {
        finalizeOfferOrHousing(state, ctx, modal, sr.offer, { dismissEdu, rerender });
      });
      root.querySelector('#snbp-reject')?.addEventListener('click', () => {
        const rj = rejectSnbpOffer(state);
        ctx.toast(rj.msg);
        modal._snbpResult = null;
        modal._snbpSkipped = true;
        rerender();
      });
      root.querySelector('#snbp-to-utbk')?.addEventListener('click', () => {
        modal._snbpResult = null;
        modal._snbpSkipped = true;
        rerender();
      });
      return;
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('medal', 15)} Jalur SNBP (Sebelum UTBK)</div>
            <span class="meta-inline">Usia ${age} th · ${trackLabel}</span>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="font-size:12px;margin-bottom:8px;">
              Kamu <strong>Eligible SNBP</strong> (Rapor ${snbpElig.rapor}). Pilih 1 PTN + Prodi untuk jalur rapor sebelum kuis UTBK.
              <div style="color:var(--amber);margin-top:4px;">Jika diterima lalu menolak, jalur SNBT &amp; Mandiri PTN terkunci di usia ${age} tahun.</div>
            </div>
            <div class="form-row">
              <label class="form-label">Pilih PTN</label>
              <select class="select-input" id="snbp-uni" style="min-height:42px;">
                ${ptnList.map((u) => `<option value="${u.id}" ${u.id === selUni.id ? 'selected' : ''}>${u.nationalRank ? `#${u.nationalRank} ` : ''}${u.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-row" style="margin-top:8px;">
              <label class="form-label">Pilih Prodi</label>
              <select class="select-input" id="snbp-major" style="min-height:42px;">
                ${allowed.map((m) => `<option value="${m.id}" ${m.id === selMajor.id ? 'selected' : ''}>${m.name}</option>`).join('')}
              </select>
            </div>
            <div class="panel-card" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:11.5px;color:var(--text-muted);">${ev.factors.join(' · ')}</div>
              ${renderChancePill(ev)}
            </div>
          </div>
          <div class="choice-stack" style="padding-top:8px;">
            <button class="btn-primary" id="snbp-go" style="min-height:48px;">Kirim SNBP &amp; Lihat Hasil</button>
            <button class="btn-sec" id="snbp-skip" style="min-height:44px;">Lewati, Langsung Kuis UTBK</button>
          </div>
        </div>
      </div>`;

    root.querySelector('#snbp-uni')?.addEventListener('change', (e) => { modal._snbpUniId = e.target.value; modal._snbpMajorId = null; rerender(); });
    root.querySelector('#snbp-major')?.addEventListener('change', (e) => { modal._snbpMajorId = e.target.value; rerender(); });
    root.querySelector('#snbp-go')?.addEventListener('click', () => {
      const res = runSnbpSelection(state, selUni, selMajor?.id);
      if (!res.ok) { ctx.toast(res.msg); return; }
      modal._snbpResult = res;
      rerender();
    });
    root.querySelector('#snbp-skip')?.addEventListener('click', () => {
      modal._snbpSkipped = true;
      rerender();
    });
    return;
  }

  // Kuis UTBK (bila belum ada skor di usia ini dan kuota maks 3x percobaan belum habis)
  if ((state.edu.utbkScore === null || (state.edu.utbkTakenAge !== age && (state.edu.utbkAttempts || 0) < 3)) && !modal._step) {
    renderQuizStep(root, state, ctx, modal, 'UTBK', {
      canClose, dismissEdu, rerender,
      onComplete: (cor, tot) => {
        modal._utbkDetail = computeUtbkScore(state, cor, tot);
        modal._step = 'utbk_score';
        rerender();
      }
    });
    return;
  }

  if (modal._step === 'utbk_score') {
    const u = modal._utbkDetail || { score: state.edu.utbkScore, burnoutPen: 0, gapBonus: 0 };
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('medal', 15)} Hasil Skor UTBK</div>
            <span class="meta-inline">Usia ${age} th · ${trackLabel}</span>
          </div>
          <div class="panel-card" style="text-align:center;padding:16px;">
            <div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">SKOR UTBK (PERCOBAAN KE-${state.edu.utbkAttempts || 1})</div>
            <div style="font-size:38px;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums;">${u.score}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">skala 250–850 · rata-rata nasional ~535</div>
            ${u.gapBonus > 0 ? `<div style="margin-top:4px;font-size:11.5px;color:var(--mint);font-weight:700;">Termasuk bonus Gap Year +${u.gapBonus}</div>` : ''}
            ${u.burnoutPen < 0 ? `<div style="margin-top:4px;font-size:11.5px;color:var(--danger);font-weight:700;">Terkena penalti Burnout ${u.burnoutPen} poin.</div>` : ''}
          </div>
          <button class="btn-primary" id="utbk-next" style="width:100%;min-height:48px;margin-top:10px;">Masuk Persimpangan Lulus SMA</button>
        </div>
      </div>`;
    root.querySelector('#utbk-next')?.addEventListener('click', () => { modal._step = 'crossroads'; rerender(); });
    return;
  }

  // ===== FORMULIR KULIAH 4 SLOT =====
  if (modal._step === 'college_form') {
    if (!modal._cSlots) {
      modal._cSlots = {
        snbt1: !snbpLocked && ptnList[0] ? { schoolId: ptnList[0].id, majorId: getAllowedMajorsForUniversity(ptnList[0])[0]?.id } : null,
        snbt2: !snbpLocked && ptnList[1] ? { schoolId: ptnList[1].id, majorId: getAllowedMajorsForUniversity(ptnList[1])[0]?.id } : null,
        mandiri: null,
        luar_negeri: null
      };
    }

    const evals = [];
    const slotDefs = [
      { key: 'snbt1', label: 'SNBT 1 (PTN)', pool: ptnList, pathway: 'snbt', locked: snbpLocked },
      { key: 'snbt2', label: 'SNBT 2 (PTN)', pool: ptnList, pathway: 'snbt', locked: snbpLocked },
      { key: 'mandiri', label: snbpLocked ? 'Mandiri (PTS Saja)' : 'Mandiri (PTN / PTS)', pool: snbpLocked ? mandiriList.filter((u) => isDomesticPts(u)) : mandiriList, pathway: 'mandiri', locked: false },
      { key: 'luar_negeri', label: 'Luar Negeri (17 Negara)', pool: abroadList, pathway: modal._abroadPathway || 'luar_negeri_mandiri', locked: false }
    ];

    const slotCards = slotDefs.map((sd) => {
      const val = modal._cSlots[sd.key];
      const u = val?.schoolId ? sd.pool.find((x) => x.id === val.schoolId) : null;
      const allowed = u ? getAllowedMajorsForUniversity(u) : [];
      const mjId = u && allowed.some((m) => m.id === val?.majorId) ? val.majorId : (allowed[0]?.id || null);
      if (val && u) val.majorId = mjId;
      const ev = u ? evaluateCollegeChance(state, u, mjId, sd.key === 'luar_negeri' ? (val.pathway || 'luar_negeri_mandiri') : sd.pathway) : null;
      if (ev) evals.push(ev);
      const kosEst = u ? getEstimatedHousingCostForOffer(state, u, 'kos_standar') : 0;

      return `
        <div class="panel-card" style="padding:10px;margin:0;opacity:${sd.locked ? '0.65' : '1'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
            <strong style="font-size:12px;">${sd.label}</strong>
            ${ev ? renderChancePill(ev) : (sd.locked ? `<span class="sch-stamp tidak" style="font-size:10px;">TERKUNCI SNPMB</span>` : '')}
          </div>
          <select class="select-input" data-cs-uni="${sd.key}" ${sd.locked ? 'disabled' : ''} style="min-height:40px;margin-bottom:6px;">
            <option value="">— Kosongkan slot —</option>
            ${sd.pool.map((x) => `<option value="${x.id}" ${u?.id === x.id ? 'selected' : ''}>${x.nationalRank ? `#${x.nationalRank} ` : ''}${x.name}</option>`).join('')}
          </select>
          ${u ? `
            <select class="select-input" data-cs-maj="${sd.key}" style="min-height:40px;margin-bottom:6px;">
              ${allowed.map((m) => `<option value="${m.id}" ${mjId === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
            </select>
            ${sd.key === 'luar_negeri' ? `
              <div class="chip-row" style="margin-bottom:6px;">
                <button class="chip-btn ${(val.pathway || 'luar_negeri_mandiri') === 'luar_negeri_mandiri' ? 'active' : ''}" data-ln-mode="luar_negeri_mandiri" style="min-height:36px;">Mandiri</button>
                <button class="chip-btn ${val.pathway === 'luar_negeri_beasiswa' ? 'active' : ''}" data-ln-mode="luar_negeri_beasiswa" style="min-height:36px;">Beasiswa Penuh</button>
              </div>
            ` : ''}
            <div style="font-size:11px;color:var(--text-muted);font-variant-numeric:tabular-nums;">
              ${ev?.factors?.join(' · ') || ''}<br/>
              UKT/Biaya: <strong>${u.biaya > 0 ? rp(u.biaya) + '/th' : 'Gratis'}</strong>
              ${ev?.ipiCost > 0 ? ` · IPI: <strong>${rp(ev.ipiCost)}</strong>` : ''}
              · Est. ${u.isAbroad ? 'Hidup' : 'Kos'}: <strong>${rp(kosEst)}/th</strong>
            </div>
            ${ev?.costWarning ? `<div style="font-size:11px;color:var(--amber);font-weight:700;margin-top:3px;">${ev.costWarning}</div>` : ''}
            ${ev?.blockedReason ? `<div style="font-size:11px;color:var(--danger);font-weight:700;margin-top:3px;">${ev.blockedReason}</div>` : ''}
          ` : ''}
        </div>`;
    }).join('');

    const comb = computeCombinedChance(evals);
    const valCheck = validateCollegeFormSlots(state, modal._cSlots);

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('grad', 15)} Formulir Kuliah (4 Slot)</div>
            <button class="btn-sec" id="cf-back" style="min-height:40px;">Kembali</button>
          </div>
          <div class="modal-scroll">
            <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
              Usia ${age} th · Jalur <strong>${trackLabel}</strong> · UTBK <strong>${state.edu.utbkScore}</strong>
            </div>
            <div class="choice-stack" style="gap:8px;">${slotCards}</div>
            <div class="panel-card" style="margin-top:10px;font-size:12px;">
              <div class="fin-row"><span>Peluang dapat salah satu</span><strong style="color:${toneColor(comb.tone)};">${comb.label} (${comb.pct}%)</strong></div>
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:4px;">${comb.note}</div>
            </div>
            ${!valCheck.ok ? `<div class="panel-card" style="margin-top:8px;border-color:var(--danger);font-size:11.5px;color:var(--danger);">${valCheck.errors.join('<br/>')}</div>` : ''}
          </div>
          <div style="padding-top:8px;">
            <button class="btn-primary" id="cf-submit" style="width:100%;min-height:48px;" ${valCheck.ok ? '' : 'disabled'}>Kirim Formulir &amp; Evaluasi</button>
          </div>
        </div>
      </div>`;

    root.querySelector('#cf-back')?.addEventListener('click', () => { modal._step = 'crossroads'; rerender(); });
    root.querySelectorAll('[data-cs-uni]').forEach((sel) => sel.addEventListener('change', (e) => {
      const k = sel.dataset.csUni;
      const id = e.target.value;
      modal._cSlots[k] = id ? { schoolId: id, majorId: null, pathway: k === 'luar_negeri' ? (modal._cSlots[k]?.pathway || 'luar_negeri_mandiri') : undefined } : null;
      rerender();
    }));
    root.querySelectorAll('[data-cs-maj]').forEach((sel) => sel.addEventListener('change', (e) => {
      const k = sel.dataset.csMaj;
      if (modal._cSlots[k]) modal._cSlots[k].majorId = e.target.value;
      rerender();
    }));
    root.querySelectorAll('[data-ln-mode]').forEach((b) => b.addEventListener('click', () => {
      if (modal._cSlots.luar_negeri) modal._cSlots.luar_negeri.pathway = b.dataset.lnMode;
      rerender();
    }));
    root.querySelector('#cf-submit')?.addEventListener('click', () => {
      const check = validateCollegeFormSlots(state, modal._cSlots);
      if (!check.ok) { ctx.toast(check.errors[0]); return; }
      const slotsToEval = slotDefs.map((sd) => {
        const val = modal._cSlots[sd.key];
        if (!val?.schoolId) return null;
        const u = sd.pool.find((x) => x.id === val.schoolId);
        if (!u) return null;
        return evaluateCollegeChance(state, u, val.majorId, sd.key === 'luar_negeri' ? (val.pathway || 'luar_negeri_mandiri') : sd.pathway);
      }).filter(Boolean);
      modal._collegeRes = evaluateMultiSlotAdmission(state, slotsToEval, { level: 'KULIAH' });
      modal._step = 'college_results';
      rerender();
    });
    return;
  }

  // ===== HASIL FORMULIR KULIAH (multi-offer picker bila lolos > 1 jalur berbeda) =====
  if (modal._step === 'college_results' && modal._collegeRes) {
    const { outcomes, acceptedOffers } = modal._collegeRes;
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('scroll', 15)} Hasil Seleksi Kuliah</div>
            <span class="meta-inline">Usia ${age} th</span>
          </div>
          <div class="modal-scroll">
            <div class="choice-stack">
              ${outcomes.map((o) => `
                <div class="panel-card" style="padding:10px;margin:0;border-color:${o.passed ? 'var(--mint)' : ''};">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <div>
                      <strong style="font-size:12px;">${o.pathway.replace(/_/g, ' ').toUpperCase()}: ${o.school.name}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${o.majorName || ''} · Peluang ${o.pct}%${o.ipiCost > 0 ? ` · IPI ${rp(o.ipiCost)}` : ''}</div>
                    </div>
                    <span class="sch-stamp ${o.passed ? 'aman' : o.skipped ? 'berat' : 'tidak'}">${o.passed ? 'LOLOS' : o.skipped ? 'LEWATI' : 'GAGAL'}</span>
                  </div>
                </div>
              `).join('')}
            </div>
            ${acceptedOffers.length > 0 ? `
              <div class="section-bar" style="margin-top:10px;"><span class="section-title">${acceptedOffers.length > 1 ? 'Lolos Lebih dari 1 Jalur — Pilih Satu' : 'Terima Tawaran'}</span></div>
              <div class="choice-stack">
                ${acceptedOffers.map((off, idx) => `
                  <button class="btn-primary" data-take-off="${idx}" style="min-height:48px;">
                    Pilih ${off.school.name} (${off.majorName}${off.ipiCost > 0 ? ` · IPI ${rp(off.ipiCost)}` : ''}${off.freeTuition ? ' · Beasiswa' : ''})
                  </button>
                `).join('')}
                <button class="btn-sec" id="cr-back" style="width:100%;min-height:42px;margin-top:4px;font-size:12px;">Kembali ke Persimpangan (Ganti Jalur / Gap Year / Kerja)</button>
              </div>
            ` : `
              <div class="panel-card" style="margin-top:10px;border-color:var(--amber);font-size:12px;">
                Belum ada pilihan yang lolos di seleksi ini. Kamu bisa mencoba jalur cadangan (Kedinasan, Gap Year, atau Kerja).
              </div>
              <button class="btn-primary" id="cr-back" style="width:100%;min-height:48px;margin-top:8px;">Kembali ke Persimpangan</button>
            `}
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-take-off]').forEach((b) => b.addEventListener('click', () => {
      const off = acceptedOffers[Number(b.dataset.takeOff)];
      finalizeOfferOrHousing(state, ctx, modal, off, { dismissEdu, rerender });
    }));
    root.querySelector('#cr-back')?.addEventListener('click', () => { modal._step = 'crossroads'; rerender(); });
    return;
  }

  // ===== SELEKSI KEDINASAN / AKMIL / AKPOL (maks 1× per usia) =====
  if (modal._step === 'kedinasan') {
    const kGate = canAttemptKedinasan(state);
    const selKd = kedinasanList.find((k) => k.id === modal._kdId) || kedinasanList[0];
    const allowedKd = getAllowedMajorsForUniversity(selKd);
    const evKd = evaluateCollegeChance(state, selKd, allowedKd[0]?.id, 'kedinasan');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('shield', 15)} Kedinasan / Akmil / Akpol</div>
            <button class="btn-sec" id="kd-back" style="min-height:40px;">Kembali</button>
          </div>
          <div class="modal-scroll">
            ${!kGate.ok ? `<div class="panel-card" style="border-color:var(--amber);font-size:12px;color:var(--amber);margin-bottom:8px;">${kGate.reason}</div>` : ''}
            <div class="form-row">
              <label class="form-label">Pilih Sekolah Kedinasan / Akademi</label>
              <select class="select-input" id="kd-sel" style="min-height:42px;">
                ${kedinasanList.map((k) => `<option value="${k.id}" ${k.id === selKd.id ? 'selected' : ''}>${k.name} (${k.cityLabel || 'Lokal'})</option>`).join('')}
              </select>
            </div>
            <div class="panel-card" style="margin-top:10px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${allowedKd[0]?.name || 'Program Kedinasan'}</strong>
                ${renderChancePill(evKd)}
              </div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">${evKd.factors.join(' · ')} · Gratis biaya pendidikan</div>
              ${evKd.blockedReason ? `<div style="font-size:11px;color:var(--danger);font-weight:700;margin-top:4px;">Syarat gagal: ${evKd.blockedReason}</div>` : ''}
            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:6px;">Batas maksimal 1× seleksi Kedinasan/Akademi per usia. Bila gagal, kamu kembali ke Persimpangan.</div>
          </div>
          <div style="padding-top:8px;">
            <button class="btn-primary" id="kd-go" style="width:100%;min-height:48px;" ${kGate.ok ? '' : 'disabled'}>Ikut Seleksi ${selKd.name}</button>
          </div>
        </div>
      </div>`;

    root.querySelector('#kd-back')?.addEventListener('click', () => { modal._step = 'crossroads'; rerender(); });
    root.querySelector('#kd-sel')?.addEventListener('change', (e) => { modal._kdId = e.target.value; rerender(); });
    root.querySelector('#kd-go')?.addEventListener('click', () => {
      const res = runKedinasanSelection(state, selKd, allowedKd[0]?.id);
      if (!res.ok) { ctx.toast(res.msg); return; }
      if (res.passed) {
        finalizeOfferOrHousing(state, ctx, modal, res.offer, { dismissEdu, rerender });
      } else {
        ctx.toast(`Belum lolos ${selKd.name} (${res.chance.pct}%). Silakan pilih jalur cadangan.`);
        modal._step = 'crossroads';
        rerender();
      }
    });
    return;
  }

  // ===== PERSIMPANGAN LULUS SMA (4 cabang utama + peringatan risiko) =====
  const gapGate = canTakeGapYear(state);
  const kGate = canAttemptKedinasan(state);
  const warns = getRiskWarnings(state);

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('grad', 15)} Persimpangan Lulus SMA</div>
          ${canClose ? '<button class="btn-sec" id="adm-close" style="min-height:40px;">Tutup</button>' : ''}
        </div>
        <div class="modal-scroll">
          <div class="panel-card" style="font-size:12px;margin-bottom:8px;">
            Usia <strong>${age} th</strong> · Jalur <strong>${trackLabel}</strong> · UTBK <strong>${state.edu.utbkScore ?? '—'}</strong> · Rapor <strong>${state.edu.nilaiRapor ?? '—'}</strong>
            ${snbpLocked ? `<div style="color:var(--danger);font-weight:700;margin-top:4px;">Aturan SNPMB aktif: SNBT &amp; Mandiri PTN terkunci di usia ini (PTS, LN, Kedinasan &amp; Kerja tetap buka).</div>` : ''}
          </div>
          ${warns.length ? `
            <div class="panel-card" style="border-color:var(--amber);font-size:11.5px;color:var(--amber);margin-bottom:8px;">
              <strong>Peringatan Risiko:</strong><br/>${warns.map((w) => `• ${w}`).join('<br/>')}
            </div>
          ` : ''}
          <div class="choice-stack">
            <button class="sch-card" id="cr-college" style="min-height:60px;text-align:left;">
              <div class="sch-card-left">
                <div class="sch-name">1. Daftar Kuliah (Formulir 4 Slot)</div>
                <div class="sch-cost">SNBT 1 · SNBT 2 · Mandiri (PTN/PTS + IPI) · Luar Negeri (17 Negara)</div>
              </div>
              <div class="sch-card-right"><span class="sch-stamp aman">BUKA</span></div>
            </button>
            <button class="sch-card ${kGate.ok ? '' : 'locked'}" id="cr-kedinasan" style="min-height:60px;text-align:left;" ${kGate.ok ? '' : 'disabled'}>
              <div class="sch-card-left">
                <div class="sch-name">2. Seleksi Kedinasan / Akmil / Akpol</div>
                <div class="sch-cost">${kGate.ok ? 'STAN · STIS · IPDN · Akmil · AAL · AAU · Akpol (maks 1× per usia)' : kGate.reason}</div>
              </div>
              <div class="sch-card-right"><span class="sch-stamp ${kGate.ok ? 'berat' : 'tidak'}">${kGate.ok ? '1× KUOTA' : 'HABIS'}</span></div>
            </button>
            <button class="sch-card ${gapGate.ok ? '' : 'locked'}" id="cr-gap" style="min-height:60px;text-align:left;" ${gapGate.ok ? '' : 'disabled'}>
              <div class="sch-card-left">
                <div class="sch-name">3. Gap Year (Coba Lagi Tahun Depan)</div>
                <div class="sch-cost">${gapGate.ok ? `Sisa ${gapGate.attemptsLeft}× percobaan UTBK (batas usia 21 th) · Naikkan skor lewat bimbel` : gapGate.reason}</div>
              </div>
              <div class="sch-card-right"><span class="sch-stamp ${gapGate.ok ? 'berat' : 'tidak'}">${gapGate.ok ? 'TUNDA' : 'TERKUNCI'}</span></div>
            </button>
            <button class="sch-card" id="cr-work" style="min-height:60px;text-align:left;">
              <div class="sch-card-left">
                <div class="sch-name">4. Langsung Kerja / Merantau / Wirausaha</div>
                <div class="sch-cost">Mulai karier atau usaha mandiri tanpa menunggu kuliah</div>
              </div>
              <div class="sch-card-right"><span class="tag-pill">KERJA</span></div>
            </button>
          </div>
        </div>
      </div>
    </div>`;

  root.querySelector('#adm-close')?.addEventListener('click', dismissEdu);
  root.querySelector('#cr-college')?.addEventListener('click', () => { modal._step = 'college_form'; rerender(); });
  root.querySelector('#cr-kedinasan')?.addEventListener('click', () => { modal._step = 'kedinasan'; rerender(); });
  root.querySelector('#cr-gap')?.addEventListener('click', () => {
    const res = startAdmissionGapYear(state, 'utbk');
    ctx.toast(res.msg);
    if (res.ok) { ctx.save(); dismissEdu(); }
  });
  root.querySelector('#cr-work')?.addEventListener('click', () => {
    state.edu.statusAktif = 'lulus_tamat';
    clearEkskulOnLeave(state);
    addLog(state, `Di usia ${age} tahun aku memilih langsung bekerja / merantau setelah lulus sekolah.`);
    ctx.save();
    dismissEdu();
  });
}

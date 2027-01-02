import { MAJORS, getAllowedMajorsForUniversity } from '../data/education-data.js?v=v45';
import { rp } from '../data/eras.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import {
  getSchoolsForLevel, evaluateSchoolAdmission, enrollInstitution,
  getEducationLiquidFunds, startGapYear, clearEkskulOnLeave
} from '../engine/education-engine.js?v=v45';
import {
  getHousingOptionsForSchool, getDefaultHousingForSchool,
  changeStudentHousing, isSchoolAtOriginCity, getActiveStudentHousing
} from '../engine/student-housing-engine.js?v=v45';
import { addLog } from '../engine/journal.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { renderRegionFilterChipsHtml, getRegionTabForSchool } from './abroad-emigration-ui.js?v=v45';

const SCHOOL_TYPE_LABELS = {
  negeri: 'Negeri',
  swasta: 'Swasta',
  boarding: 'Boarding',
  pesantren: 'Pesantren',
  smk: 'SMK',
  internasional: 'Internasional',
  kedinasan: 'Kedinasan'
};

function formatTradeoffLine(school) {
  const tr = school?.tradeoffs || {};
  const parts = [];
  if (tr.gradingStrictness) {
    if (tr.gradingStrictness <= -4) parts.push(`Penilaian Ketat (${tr.gradingStrictness})`);
    else parts.push(`Nilai ${tr.gradingStrictness > 0 ? `+${tr.gradingStrictness}` : tr.gradingStrictness}`);
  }
  if (tr.freeHoursPenalty > 0) parts.push(`Jam Bebas -${tr.freeHoursPenalty}j`);
  if (tr.alumniBonus > 0) parts.push(`Alumni +${tr.alumniBonus}`);
  if (tr.disciplineBonus >= 4) parts.push(`Disiplin +${tr.disciplineBonus}`);
  if (tr.langBoost?.inggris) parts.push(`Inggris +${tr.langBoost.inggris}`);
  if (tr.langBoost?.jerman_arab) parts.push(`Arab/Jerman +${tr.langBoost.jerman_arab}`);
  if (!parts.length) return 'Ritme belajar seimbang';
  return parts.slice(0, 3).join(' · ');
}

function mapStatusDisplay(ev) {
  if (ev.status === 'AMAN') return { text: 'AMAN', cls: 'aman' };
  if (ev.status === 'BERAT') return { text: 'BERAT', cls: 'berat' };
  const r = String(ev.reason || '').toLowerCase();
  if (r.includes('kurang rp')) return { text: 'TERLALU MAHAL', cls: 'tidak' };
  return { text: 'TIDAK BISA', cls: 'tidak' };
}

function buildFilterTabs(allSchools, state) {
  const hasLocal = allSchools.some((s) => !s.isAbroad && isSchoolAtOriginCity(state, s));
  const hasOutOfCity = allSchools.some((s) => !s.isAbroad && !isSchoolAtOriginCity(state, s));
  const hasBoarding = allSchools.some((s) => !s.isAbroad && (s.housingMode === 'boarding_mandatory' || s.schoolType === 'boarding' || s.schoolType === 'pesantren'));
  const hasIntl = allSchools.some((s) => !s.isAbroad && s.schoolType === 'internasional');
  const hasAbroad = allSchools.some((s) => Boolean(s.isAbroad));

  const tabs = [];
  if (hasLocal) tabs.push({ id: 'local', label: 'Dalam Kota' });
  if (hasOutOfCity) tabs.push({ id: 'out_of_city', label: 'Luar Kota' });
  if (hasBoarding) tabs.push({ id: 'boarding', label: 'Asrama / Boarding' });
  if (hasIntl) tabs.push({ id: 'international', label: 'Internasional' });
  // Koreksi #5: Tab Luar Negeri hanya tampil bila jenjang ini memang memiliki institusi isAbroad
  if (hasAbroad) tabs.push({ id: 'abroad', label: 'Luar Negeri' });
  return tabs;
}

function filterSchoolsByTab(allSchools, tabId, state) {
  if (tabId === 'local') return allSchools.filter((s) => !s.isAbroad && isSchoolAtOriginCity(state, s));
  if (tabId === 'out_of_city') return allSchools.filter((s) => !s.isAbroad && !isSchoolAtOriginCity(state, s));
  if (tabId === 'boarding') return allSchools.filter((s) => !s.isAbroad && (s.housingMode === 'boarding_mandatory' || s.schoolType === 'boarding' || s.schoolType === 'pesantren'));
  if (tabId === 'international') return allSchools.filter((s) => !s.isAbroad && s.schoolType === 'internasional');
  if (tabId === 'abroad') return allSchools.filter((s) => Boolean(s.isAbroad));
  return allSchools;
}

export function renderEduSchoolPickerModal(root, state, ctx, modal, { isFromQueue, canClose, dismissEdu, rerender }) {
  const year = currentYear(state);
  const level = modal.nextLevel || 'SD';
  const allSchools = getSchoolsForLevel(level, year, state.char.cityId);
  const filterTabs = buildFilterTabs(allSchools, state);
  const activeTab = (modal._filterTab && filterTabs.some((t) => t.id === modal._filterTab))
    ? modal._filterTab
    : (filterTabs[0]?.id || 'local');
  const majorSel = modal._majorId || MAJORS[6].id;

  // === LANGKAH 3: PILIH TEMPAT TINGGAL (bila non-LN & tidak dipaksa rumah_ortu / boarding_mandatory) ===
  if (modal._housingStep && modal._detailSchoolId) {
    const sch = allSchools.find((s) => s.id === modal._detailSchoolId);
    if (!sch) { modal._housingStep = false; modal._detailSchoolId = null; rerender(); return; }
    const ev = evaluateSchoolAdmission(state, level, sch);
    const pickedTrack = modal._selectedTrackId ? ev.altTracks.find((t) => t.id === modal._selectedTrackId) : null;
    const freeTuition = Boolean(pickedTrack?.freeTuition || ev.hasActiveScholarship);
    const freeBoarding = Boolean(pickedTrack?.coversBoarding || ev.hasBoardingScholarship);
    const options = getHousingOptionsForSchool(state, sch, { freeBoarding });
    const selectedHousing = (modal._housingId && options.some((o) => o.id === modal._housingId && !o.locked))
      ? modal._housingId
      : (options.find((o) => !o.locked)?.id || getDefaultHousingForSchool(state, sch));
    modal._housingId = selectedHousing;
    const chosenOpt = options.find((o) => o.id === selectedHousing) || options[0];
    const effTuition = freeTuition ? 0 : ev.annualCost;
    const housingCost = chosenOpt?.costYearly || 0;
    const totalYearly = effTuition + housingCost;
    const famBudget = Math.max(0, Number(ev.familyYearlyEdu) || 0);
    const liquidNow = getEducationLiquidFunds(state);
    const combinedFunds = famBudget + liquidNow;
    const tuitionSelfNeed = Math.max(0, effTuition - famBudget);
    const famLeftAfterTuition = Math.max(0, famBudget - effTuition);
    const housingSelfNeed = Math.max(0, housingCost - famLeftAfterTuition);
    const selfUpfrontNeed = tuitionSelfNeed + housingSelfNeed;
    const canDeferBasic = ['asrama', 'numpang_saudara', 'kos_hemat'].includes(selectedHousing)
      && housingSelfNeed > 0
      && selfUpfrontNeed > liquidNow
      && liquidNow >= tuitionSelfNeed;
    const hStatus = totalYearly <= 0 || famBudget >= totalYearly
      ? { text: 'AMAN', cls: 'aman' }
      : combinedFunds >= totalYearly
        ? { text: 'BERAT', cls: 'berat' }
        : canDeferBasic
          ? { text: 'CICIL BULANAN', cls: 'berat' }
          : { text: 'TERLALU MAHAL', cls: 'tidak' };

    root.innerHTML = `
      <div class="modal-backdrop" id="edutr-bd">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('home', 15)} Pilih Tempat Tinggal</div>
            <div class="modal-head-actions">
              <button class="btn-sec" id="ed-h-back" style="min-height:40px;">Kembali</button>
              ${canClose ? '<button class="btn-sec" id="m-close" style="min-height:40px;">Tutup</button>' : ''}
            </div>
          </div>
          <div class="modal-scroll">
            <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">
              <strong style="color:var(--text);">${sch.name}</strong> · ${sch.cityLabel || 'Lokal'}
              ${pickedTrack ? ` · Jalur: ${pickedTrack.label.replace(/^Daftar\s+/i, '')}` : ''}
            </div>
            <div class="choice-stack">
              ${options.map((opt) => {
                const isSel = opt.id === selectedHousing;
                return `
                  <button class="sch-card ${opt.locked ? 'locked' : ''} ${isSel ? 'active' : ''}" data-pick-h="${opt.id}" ${opt.locked ? 'disabled' : ''}
                    style="min-height:56px;border-width:${isSel ? '2px' : '1px'};border-color:${isSel ? 'var(--accent, #2E6F95)' : ''};text-align:left;">
                    <div class="sch-card-left">
                      <div class="sch-name">${opt.label}</div>
                      <div class="sch-cost">${opt.costYearly > 0 ? `${rp(opt.costYearly)} / tahun` : (opt.freeViaScholarship ? 'Gratis (Beasiswa)' : 'Rp 0 / tahun')} · ${opt.freeHoursNote}</div>
                      <div style="font-size:11px;color:${opt.locked ? 'var(--danger)' : 'var(--text-muted)'};margin-top:2px;">
                        ${opt.locked ? opt.reason : opt.desc}
                      </div>
                    </div>
                    <div class="sch-card-right">
                      <span class="sch-stamp ${opt.locked ? 'tidak' : isSel ? 'aman' : ''}">${opt.locked ? 'TERKUNCI' : isSel ? 'DIPILIH' : 'PILIH'}</span>
                    </div>
                  </button>`;
              }).join('')}
            </div>
            <div class="panel-card" style="margin-top:10px;font-size:12.5px;">
              <div class="fin-row"><span>SPP / UKT tahunan</span><strong>${effTuition > 0 ? rp(effTuition) : 'Gratis'}</strong></div>
              <div class="fin-row"><span>Hunian (${chosenOpt?.shortLabel || '-'})</span><strong>${housingCost > 0 ? rp(housingCost) : (chosenOpt?.freeViaScholarship ? 'Gratis (Beasiswa)' : 'Rp 0')}</strong></div>
              <div class="fin-row"><span>Anggaran keluarga / tabungan</span><strong style="font-variant-numeric:tabular-nums;">${rp(famBudget)} / ${rp(liquidNow)}</strong></div>
              <div class="fin-row" style="border-top:1px solid var(--border, #e2e8f0);padding-top:6px;margin-top:6px;align-items:center;">
                <span><strong>Total Gabungan / Tahun</strong></span>
                <span style="display:flex;align-items:center;gap:6px;">
                  <strong style="font-variant-numeric:tabular-nums;">${totalYearly > 0 ? rp(totalYearly) : 'Gratis'}</strong>
                  <span class="sch-stamp ${hStatus.cls}" style="font-size:10px;padding:2px 6px;">${hStatus.text}</span>
                </span>
              </div>
            </div>
          </div>
          <div class="choice-stack" style="padding-top:10px;gap:6px;">
            ${canDeferBasic ? `
              <button class="btn-primary" id="ed-h-defer" style="width:100%;min-height:48px;">
                Daftar &amp; Bayar Hunian Bulanan (Tagihan Tahun Berjalan)
              </button>
              <button class="btn-sec" id="ed-h-confirm" style="width:100%;min-height:42px;font-size:12px;">
                Bayar Lunas 1 Tahun (${rp(selfUpfrontNeed)})
              </button>
            ` : `
              <button class="btn-primary" id="ed-h-confirm" style="width:100%;min-height:48px;">
                Konfirmasi &amp; Daftar (${totalYearly > 0 ? rp(totalYearly) + '/th' : 'Gratis'})
              </button>
            `}
          </div>
        </div>
      </div>`;

    root.querySelector('#ed-h-back')?.addEventListener('click', () => {
      modal._housingStep = false;
      rerender();
    });
    root.querySelector('#m-close')?.addEventListener('click', dismissEdu);
    root.querySelectorAll('[data-pick-h]').forEach((b) => b.addEventListener('click', () => {
      modal._housingId = b.dataset.pickH;
      rerender();
    }));
    const doEnroll = (deferHousing = false) => {
      const res = enrollInstitution(state, level, sch.id, modal._majorId || majorSel, modal._selectedTrackId || null, {
        housingId: selectedHousing,
        deferHousing
      });
      ctx.toast(res.msg);
      if (res.ok) { ctx.save(); dismissEdu(); }
    };
    root.querySelector('#ed-h-confirm')?.addEventListener('click', () => doEnroll(false));
    root.querySelector('#ed-h-defer')?.addEventListener('click', () => doEnroll(true));
    return;
  }

  // === LANGKAH 2: DETAIL SEKOLAH & JALUR MASUK ===
  if (modal._detailSchoolId) {
    const sch = allSchools.find((s) => s.id === modal._detailSchoolId);
    if (!sch) { modal._detailSchoolId = null; rerender(); return; }
    const ev = evaluateSchoolAdmission(state, level, sch);
    const stamp = mapStatusDisplay(ev);
    const typeLbl = SCHOOL_TYPE_LABELS[sch.schoolType] || sch.schoolType || sch.group;
    const housingOptions = !sch.isAbroad ? getHousingOptionsForSchool(state, sch) : [];
    const needsHousingStep = !sch.isAbroad && sch.housingMode !== 'boarding_mandatory' && housingOptions.length > 1;
    const goEnrollOrHousing = (trackId = null) => {
      const tr = trackId ? ev.altTracks.find((t) => t.id === trackId) : null;
      const freeBoard = Boolean(tr?.coversBoarding);
      const opts = !sch.isAbroad ? getHousingOptionsForSchool(state, sch, { freeBoarding: freeBoard }) : [];
      if (!sch.isAbroad && sch.housingMode !== 'boarding_mandatory' && opts.length > 1) {
        modal._selectedTrackId = trackId;
        modal._housingStep = true;
        rerender();
        return;
      }
      const res = enrollInstitution(state, level, sch.id, modal._majorId || majorSel, trackId, {
        housingId: sch.housingMode === 'boarding_mandatory' ? 'asrama' : (opts[0]?.id || 'rumah_ortu')
      });
      ctx.toast(res.msg);
      if (res.ok) { ctx.save(); dismissEdu(); }
    };

    root.innerHTML = `
      <div class="modal-backdrop" id="edutr-bd">
        <div class="modal-box modal-box-wide">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('school', 15)} ${sch.nationalRank ? `#${sch.nationalRank} ` : ''}${sch.name}</div>
            <div class="modal-head-actions">
              <button class="btn-sec" id="ed-back" style="min-height:40px;">Kembali</button>
              ${canClose ? '<button class="btn-sec" id="m-close" style="min-height:40px;">Tutup</button>' : ''}
            </div>
          </div>
          <div class="modal-scroll">
            <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <div style="font-size:12px;color:var(--text-muted);">${typeLbl} · ${sch.cityLabel || 'Lokal'} · Akreditasi ${sch.akreditasi} · ${ev.durationYears} th</div>
                <div style="font-weight:800;font-size:14px;margin-top:2px;font-variant-numeric:tabular-nums;">
                  ${ev.annualCost > 0 ? `${rp(ev.annualCost)} / tahun` : 'SPP Gratis'}
                  ${ev.mandatoryBoardingCost > 0 ? ` + Asrama ${rp(ev.mandatoryBoardingCost)}/th` : ''}
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                  Total ${ev.durationYears} th: ${ev.totalMandatoryWithBoarding > 0 ? rp(ev.totalMandatoryWithBoarding) : 'Gratis'} · ${formatTradeoffLine(sch)}
                </div>
              </div>
              <span class="sch-stamp ${stamp.cls}">${stamp.text}</span>
            </div>

            ${sch.note ? `<div style="font-size:12px;color:var(--text-muted);margin:6px 2px 10px;">${sch.note}</div>` : ''}

            <div class="panel-card" style="font-size:12px;">
              <div class="fin-row"><span>Anggaran keluarga</span><strong>${rp(ev.familyCoversPerYear)}/th</strong></div>
              <div class="fin-row"><span>Dari tabunganmu</span><strong>${rp(ev.selfPerYearNeed)}/th</strong></div>
              ${!sch.isAbroad && sch.housingMode === 'boarding_mandatory' ? `<div class="fin-row"><span>Hunian</span><strong>Asrama Wajib (${ev.boardingCostYearly > 0 ? rp(ev.boardingCostYearly) + '/th' : 'Gratis'})</strong></div>` : ''}
              ${!sch.isAbroad && sch.housingMode !== 'boarding_mandatory' && !ev.isLocal ? `<div class="fin-row"><span>Est. Kos Standar</span><strong>${rp(ev.estKosStandarYearly)}/th</strong></div>` : ''}
              ${sch.isAbroad ? `<div class="fin-row"><span>Est. biaya hidup LN</span><strong>${rp(ev.livingCostYearly)}/th</strong></div>` : ''}
              ${!sch.isAbroad && ev.parentConsent?.required ? `<div class="fin-row"><span>Restu orang tua (&lt;18 th)</span><strong style="color:${ev.parentConsent.approved ? 'var(--mint)' : 'var(--danger)'};">${ev.parentConsent.approved ? 'Disetujui' : 'Belum'} (${ev.parentConsent.score}/${ev.parentConsent.minScore})</strong></div>` : ''}
              ${sch.isAbroad && ev.mandiriAbroad?.parentApproval ? `<div class="fin-row"><span>Restu orang tua (Mandiri)</span><strong style="color:${ev.mandiriAbroad.parentApproval.approved ? 'var(--mint)' : 'var(--danger)'};">${ev.mandiriAbroad.parentApproval.approved ? 'Disetujui' : 'Belum'} (${ev.mandiriAbroad.parentApproval.score})</strong></div>` : ''}
              ${ev.annualCost > 0 || ev.mandatoryBoardingCost > 0 ? `<div class="fin-row"><span>Tabunganmu cukup untuk</span><strong style="color:${ev.yearsCoveredBySavings >= ev.durationYears ? 'var(--mint)' : ev.yearsCoveredBySavings > 0 ? 'var(--amber)' : 'var(--danger)'};">${Math.min(ev.durationYears, ev.yearsCoveredBySavings)} dari ${ev.durationYears} tahun</strong></div>` : ''}
              ${ev.hasActiveScholarship ? `<div style="color:var(--mint);font-weight:700;margin-top:4px;">Beasiswa aktif menanggung biaya sekolah ini.</div>` : ''}
            </div>

            ${level === 'KULIAH' ? (() => {
              const allowedMjs = getAllowedMajorsForUniversity(sch);
              const validMajorSel = allowedMjs.some((mj) => mj.id === modal._majorId) ? modal._majorId : allowedMjs[0].id;
              modal._majorId = validMajorSel;
              const isKed = sch.group === 'ikatan_dinas' || sch.jenis === 'kedinasan';
              return `
              <div class="form-row">
                <label class="form-label">${isKed ? 'Program Studi Kedinasan' : 'Jurusan Pilihan'}</label>
                ${allowedMjs.length === 1
                  ? `<div class="panel-card" style="margin:0;padding:8px 10px;font-weight:700;font-size:12.5px;">${allowedMjs[0].name} <span class="meta-inline">(${allowedMjs[0].gelar})</span></div>`
                  : `<select class="select-input" id="sel-major-det">
                      ${allowedMjs.map((mj) => `<option value="${mj.id}" ${mj.id === validMajorSel ? 'selected' : ''}>${mj.name}</option>`).join('')}
                    </select>`}
              </div>`;
            })() : ''}

            ${ev.reason ? `<div class="panel-card" style="border-color:${ev.status === 'BERAT' ? 'var(--amber)' : 'var(--danger)'};font-size:12px;color:${ev.status === 'BERAT' ? 'var(--amber)' : 'var(--danger)'};font-weight:700;">${ev.reason}</div>` : ''}

            <div class="choice-stack" style="margin-top:8px;">
              <button class="btn-primary" id="ed-reg-go" style="width:100%;min-height:48px;" ${!ev.regularOk ? 'disabled' : ''}>
                ${ev.regularOk ? (needsHousingStep ? 'Lanjut Pilih Tempat Tinggal' : `Daftar Jalur Reguler (${ev.annualCost + ev.mandatoryBoardingCost > 0 && !ev.hasActiveScholarship ? rp(ev.annualCost + ev.mandatoryBoardingCost) + '/th' : 'Gratis'})`) : 'Jalur Reguler Belum Memenuhi Syarat'}
              </button>
            </div>

            ${ev.altTracks.length ? `
              <div class="section-bar"><span class="section-title">Jalur Lain (Beasiswa, Prestasi &amp; Luar Zonasi)</span></div>
              <div class="choice-stack">
                ${ev.altTracks.map((tr) => `
                  <button class="choice-btn ${!tr.eligible ? 'locked' : ''}" data-alttrack="${tr.id}" ${!tr.eligible ? 'disabled' : ''} style="min-height:48px;">
                    <div class="choice-btn-row">
                      <span class="choice-btn-main">
                        ${pxIcon(tr.kind === 'beasiswa' ? 'medal' : 'trophy', 15)}
                        <span>
                          <strong>${tr.label}</strong>
                          <div style="font-size:11px;font-weight:600;color:${tr.eligible ? 'var(--mint)' : 'var(--amber)'};margin-top:2px;">
                            ${tr.eligible ? tr.desc : tr.reason}
                          </div>
                        </span>
                      </span>
                      <span class="tag-pill ${tr.eligible ? 'mint' : ''}">${tr.eligible ? 'Buka' : 'Terkunci'}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>`;

    root.querySelector('#ed-back')?.addEventListener('click', () => { modal._detailSchoolId = null; rerender(); });
    root.querySelector('#m-close')?.addEventListener('click', dismissEdu);
    root.querySelector('#sel-major-det')?.addEventListener('change', (e) => { modal._majorId = e.target.value; });
    root.querySelector('#ed-reg-go')?.addEventListener('click', () => goEnrollOrHousing(null));
    root.querySelectorAll('[data-alttrack]').forEach((b) => b.addEventListener('click', () => goEnrollOrHousing(b.dataset.alttrack)));
    return;
  }

  // === LANGKAH 1: DAFTAR SEKOLAH / KAMPUS DENGAN TAB FILTER 390PX ===
  const activeRegEdu = activeTab === 'abroad' ? (modal._regTab || 'semua') : 'semua';
  let filteredSchools = filterSchoolsByTab(allSchools, activeTab, state);
  if (activeTab === 'abroad' && activeRegEdu !== 'semua') {
    filteredSchools = filteredSchools.filter((s) => getRegionTabForSchool(s) === activeRegEdu);
  }
  const evaluated = filteredSchools.map((s) => evaluateSchoolAdmission(state, level, s));

  root.innerHTML = `
    <div class="modal-backdrop" id="edutr-bd">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('school', 15)} ${modal.title}</div>
          ${canClose ? '<button class="btn-sec" id="m-close" style="min-height:40px;">Tutup</button>' : ''}
        </div>

        <div class="chip-row" style="margin-bottom:8px;overflow-x:auto;flex-wrap:nowrap;-webkit-overflow-scrolling:touch;padding-bottom:2px;">
          ${filterTabs.map((t) => `<button class="chip-btn ${t.id === activeTab ? 'active' : ''}" data-ftab="${t.id}" style="min-height:40px;white-space:nowrap;flex-shrink:0;">${t.label}</button>`).join('')}
        </div>
        ${activeTab === 'abroad' ? renderRegionFilterChipsHtml(activeRegEdu, 'data-edureg') : ''}

        ${level === 'KULIAH' ? (() => {
          const generalMajors = MAJORS.filter((mj) => !mj.kedinasanOnly);
          const genSel = generalMajors.some((mj) => mj.id === majorSel) ? majorSel : (generalMajors[6]?.id || generalMajors[0].id);
          modal._majorId = genSel;
          return `
          <div class="form-row" style="margin-bottom:8px;">
            <label class="form-label">Pilih Jurusan (disesuaikan per kampus)</label>
            <select class="select-input" id="sel-major" style="min-height:42px;">
              ${generalMajors.map((mj) => `<option value="${mj.id}" ${mj.id === genSel ? 'selected' : ''}>${mj.name}</option>`).join('')}
            </select>
          </div>`;
        })() : ''}

        <div class="modal-scroll">
          <div class="sch-list-head">
            <span>SEKOLAH (${evaluated.length})</span>
            <span>STATUS</span>
          </div>
          <div class="choice-stack">
            ${evaluated.length ? evaluated.map((ev) => {
              const s = ev.school;
              const stamp = mapStatusDisplay(ev);
              const typeLbl = SCHOOL_TYPE_LABELS[s.schoolType] || s.schoolType || s.group;
              const rankPrefix = s.nationalRank ? `#${s.nationalRank} ` : '';
              const costLine = s.isAbroad
                ? `${rp(ev.annualCost)}/th · Hidup ${rp(ev.livingCostYearly)}/th`
                : ev.mandatoryBoardingCost > 0
                  ? `${ev.annualCost > 0 ? `${rp(ev.annualCost)}/th · Total ${rp(ev.totalCost)}` : 'SPP Gratis'} · Asrama ${rp(ev.mandatoryBoardingCost)}/th`
                  : `${ev.annualCost > 0 ? `${rp(ev.annualCost)}/th · Total ${rp(ev.totalCost)}` : 'SPP Gratis'}${!ev.isLocal ? ` · Est. Kos ${rp(ev.estKosStandarYearly)}/th` : ''}`;
              return `
                <button class="sch-card ${ev.selectable ? '' : 'locked'}" data-inst="${s.id}" ${ev.selectable ? '' : 'disabled'} style="min-height:60px;text-align:left;">
                  <div class="sch-card-left" style="min-width:0;">
                    <div class="sch-name">${rankPrefix}${s.name}</div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:1px;">
                      ${s.cityLabel || 'Lokal'} · ${typeLbl}${s.housingMode === 'boarding_mandatory' ? ' · Asrama Wajib' : ''}
                    </div>
                    <div class="sch-cost" style="font-variant-numeric:tabular-nums;">${costLine}</div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:1px;">${formatTradeoffLine(s)}</div>
                    ${ev.reason ? `<div class="sch-reason ${stamp.cls}">${ev.reason}</div>` : ''}
                  </div>
                  <div class="sch-card-right">
                    <span class="sch-stamp ${stamp.cls}">${stamp.text}</span>
                  </div>
                </button>`;
            }).join('') : `<div class="panel-card" style="font-size:12.5px;color:var(--text-muted);text-align:center;">Tidak ada institusi pada filter ini.</div>`}

            ${level === 'KULIAH' ? `
              <div class="section-bar" style="margin-top:8px;"><span class="section-title">Pilihan Lain</span></div>
              <button class="choice-btn" id="btn-gap" style="min-height:44px;">Ambil Gap Year (Tunda Kuliah)</button>
              <button class="choice-btn" id="btn-work-now" style="min-height:44px;">Langsung Kerja / Wirausaha</button>
            ` : ''}
          </div>
        </div>
      </div>
    </div>`;

  root.querySelector('#m-close')?.addEventListener('click', dismissEdu);
  if (canClose) {
    root.querySelector('#edutr-bd')?.addEventListener('click', (e) => { if (e.target.id === 'edutr-bd') dismissEdu(); });
  }
  root.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => {
    modal._filterTab = b.dataset.ftab;
    modal._regTab = 'semua';
    rerender();
  }));
  root.querySelectorAll('[data-edureg]').forEach((b) => b.addEventListener('click', () => {
    modal._regTab = b.dataset.edureg;
    rerender();
  }));
  root.querySelector('#sel-major')?.addEventListener('change', (e) => { modal._majorId = e.target.value; });
  root.querySelectorAll('[data-inst]').forEach((b) => b.addEventListener('click', () => {
    modal._detailSchoolId = b.dataset.inst;
    modal._selectedTrackId = null;
    modal._housingStep = false;
    rerender();
  }));
  root.querySelector('#btn-gap')?.addEventListener('click', () => {
    const res = startGapYear(state);
    ctx.toast(res.msg);
    ctx.save(); dismissEdu();
  });
  root.querySelector('#btn-work-now')?.addEventListener('click', () => {
    state.edu.statusAktif = 'lulus_tamat';
    clearEkskulOnLeave(state);
    addLog(state, 'Aku memutuskan langsung bekerja setelah lulus SMA/SMK tanpa menempuh kuliah dulu.');
    ctx.save(); dismissEdu();
  });
}

export function renderStudentHousingChangeModal(root, state, ctx, closeTemp) {
  const school = state.edu?.institusi;
  const active = getActiveStudentHousing(state);
  if (!school || school.isAbroad) {
    closeTemp();
    return;
  }
  const freeBoarding = Boolean(active?.freeViaScholarship || state.edu?.beasiswa?.coversBoarding);
  const options = getHousingOptionsForSchool(state, school, { freeBoarding });

  root.innerHTML = `
    <div class="modal-backdrop" id="sh-bd">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('home', 15)} Ganti Tempat Tinggal</div>
          <button class="btn-sec" id="sh-close" style="min-height:40px;">Tutup</button>
        </div>
        <div class="modal-scroll">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
            Aktif saat ini: <strong style="color:var(--text);">${active?.label || 'Rumah Orang Tua'}</strong>
            · ${school.name} (${school.cityLabel || 'Lokal'})
          </div>
          ${school.housingMode === 'boarding_mandatory' ? `
            <div class="panel-card" style="font-size:12.5px;color:var(--amber);">
              ${school.name} mewajibkan siswa tinggal di asrama selama masa studi.
            </div>
          ` : `
            <div class="choice-stack">
              ${options.map((opt) => {
                const isCur = active?.type === opt.id;
                return `
                  <button class="sch-card ${opt.locked ? 'locked' : ''}" data-ch-h="${opt.id}" ${opt.locked || isCur ? 'disabled' : ''} style="min-height:56px;text-align:left;">
                    <div class="sch-card-left">
                      <div class="sch-name">${opt.label}</div>
                      <div class="sch-cost">${opt.costYearly > 0 ? `${rp(opt.costYearly)} / tahun` : (opt.freeViaScholarship ? 'Gratis (Beasiswa)' : 'Rp 0 / tahun')} · ${opt.freeHoursNote}</div>
                      <div style="font-size:11px;color:${opt.locked ? 'var(--danger)' : 'var(--text-muted)'};margin-top:2px;">
                        ${opt.locked ? opt.reason : opt.desc}
                      </div>
                    </div>
                    <div class="sch-card-right">
                      <span class="sch-stamp ${isCur ? 'aman' : opt.locked ? 'tidak' : ''}">${isCur ? 'AKTIF' : opt.locked ? 'TERKUNCI' : 'PINDAH'}</span>
                    </div>
                  </button>`;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    </div>`;

  root.querySelector('#sh-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sh-bd')?.addEventListener('click', (e) => { if (e.target.id === 'sh-bd') closeTemp(); });
  root.querySelectorAll('[data-ch-h]').forEach((b) => b.addEventListener('click', () => {
    const res = changeStudentHousing(state, b.dataset.chH);
    ctx.toast(res.msg);
    if (res.ok) { ctx.save(); closeTemp(); ctx.refresh(); }
  }));
}

import { UNIVERSITIES } from '../data/education-data.js?v=v13';
import { rp } from '../data/eras.js?v=v13';
import { pxIcon } from './pixel-icons.js?v=v13';
import { getAvailableGradPrograms, enrollGradProgram, getDegreeRankValue } from '../engine/education-engine.js?v=v13';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function captureSnapshot(state) {
  return {
    stats: { ...(state?.char?.stats || {}) },
    cash: Number(state?.finance?.cash || 0)
  };
}

export function renderGradStudyModal(root, state, ctx, modal, { closeTemp, rerender }) {
  const edu = state.edu || {};
  const curRank = getDegreeRankValue(edu.ijazahTertinggi);
  const hasS2 = (edu.ijazahList || []).some((x) => getDegreeRankValue(x) >= 5 && String(x).includes('S2'))
    || String(edu.ijazahTertinggi || '').includes('S2')
    || curRank >= 6;
  const tabs = [
    { id: 'Profesi', label: 'Profesi' },
    { id: 'S2', label: 'S2 (Magister)' },
    { id: 'S3', label: 'S3 (Doktor)' }
  ];
  const activeDeg = modal._degree || (hasS2 ? 'S3' : 'S2');
  const studyMode = modal._studyMode || (state.career?.jobId ? 'kelas_malam' : 'penuh_waktu');
  const abroadCampuses = UNIVERSITIES.filter((u) => u.isAbroad);
  const regionFilter = modal._region || 'semua';
  const pickedCampusId = modal._campusId || null;
  const allPrograms = getAvailableGradPrograms(state, activeDeg, { campusId: pickedCampusId });
  const hasAbroadChoice = allPrograms.some((p) => p.supportsAbroadCampusChoice);
  const programs = allPrograms.filter((p) => {
    if (regionFilter === 'dn') return !p.isAbroad;
    if (regionFilter === 'ln') return Boolean(p.isAbroad);
    return true;
  });

  root.innerHTML = `
    <div class="modal-backdrop" id="grad-bd">
      <div class="modal-box modal-box-wide">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('grad', 15)} Lanjut Studi (Profesi / S2 / S3)</div>
          <button class="btn-sec" id="grad-close">Tutup</button>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
          Ijazah terakhir: <strong>${esc(edu.ijazahTertinggi || 'Belum Ada')}</strong>
          ${(edu.ipk || 0) > 0 ? ` · IPK terakhir: <strong>${Number(edu.ipk).toFixed(2)}</strong>` : ''}
          ${state.career?.jobId ? ` · Sedang bekerja: <strong>${esc(state.career.title || 'Karyawan')}</strong>` : ''}
        </div>
        <div class="chip-row" style="margin-bottom:6px;">
          ${tabs.map((t) => `
            <button class="chip-btn ${activeDeg === t.id ? 'active' : ''}" data-gdeg="${t.id}">${esc(t.label)}</button>
          `).join('')}
        </div>
        <div class="chip-row" style="margin-bottom:8px;">
          <button class="chip-btn ${regionFilter === 'semua' ? 'active' : ''}" data-greg="semua">Semua Lokasi</button>
          <button class="chip-btn ${regionFilter === 'dn' ? 'active' : ''}" data-greg="dn">Dalam Negeri</button>
          <button class="chip-btn ${regionFilter === 'ln' ? 'active' : ''}" data-greg="ln">Luar Negeri (17 Negara)</button>
        </div>
        ${hasAbroadChoice && regionFilter !== 'dn' ? `
          <div class="panel-card" style="padding:7px 10px;margin-bottom:8px;">
            <label style="font-size:11px;font-weight:700;display:block;margin-bottom:4px;">Kampus Tujuan LN (opsional, untuk program LN lintas negara):</label>
            <select id="grad-campus-sel" style="width:100%;padding:6px 8px;border-radius:6px;border:1px solid var(--border);background:var(--card-bg, #fff);color:var(--text-main, #111);font-size:12px;">
              <option value="">Kampus Default Program</option>
              ${abroadCampuses.map((u) => `
                <option value="${esc(u.id)}" ${pickedCampusId === u.id ? 'selected' : ''}>${esc(u.name)} (${esc(u.country)})</option>
              `).join('')}
            </select>
          </div>
        ` : ''}
        ${state.career?.jobId ? `
          <div class="panel-card" style="padding:7px 10px;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-size:11.5px;font-weight:700;">Mode Kuliah:</span>
            <div style="display:flex;gap:6px;">
              <button class="chip-btn ${studyMode === 'kelas_malam' ? 'active' : ''}" data-gmode="kelas_malam">Kelas Malam (Tetap Kerja)</button>
              <button class="chip-btn ${studyMode === 'penuh_waktu' ? 'active' : ''}" data-gmode="penuh_waktu">Penuh Waktu</button>
            </div>
          </div>
        ` : ''}
        <div class="modal-scroll">
          ${programs.length ? programs.map((p) => {
            const canMalam = Boolean(p.allowWorkWhileStudy && !p.isAbroad);
            const effMode = (studyMode === 'kelas_malam' && canMalam) ? 'kelas_malam' : 'penuh_waktu';
            const titleCode = p.targetTitleSpec?.titleCode || p.gelar || '';
            const tagTone = p.eligible ? (p.tagTone || 'mint') : (p.needsAdaptation ? 'amber' : '');
            const tagLabel = p.eligible ? (p.tagLabel || p.degreeLevel) : (p.needsAdaptation ? 'Wajib Adaptasi' : (p.tagLabel || 'Terkunci'));
            return `
              <div class="panel-card" style="margin-bottom:10px;padding:10px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                  <div style="min-width:0;flex:1;">
                    <div style="font-weight:800;font-size:13px;">${esc(p.name)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                      ${esc(p.instName)} · <strong>${p.durationYears} tahun</strong>
                      ${p.isAbroad ? ` · LN (${esc(p.country)})` : ' · Dalam Negeri'}
                      ${canMalam ? ' · Kelas Malam' : ''}
                    </div>
                    ${titleCode ? `<div style="font-size:11px;font-weight:700;color:var(--accent);margin-top:2px;">Gelar Ijazah: ${esc(titleCode)}</div>` : ''}
                  </div>
                  <span class="tag-pill ${esc(tagTone)}">${esc(tagLabel)}</span>
                </div>
                <div style="font-size:11.5px;margin-top:6px;line-height:1.45;">
                  Biaya kuliah: <strong>${rp(p.annualCost)}/th</strong>
                  ${p.isAbroad ? ` · Biaya hidup: <strong>${rp(p.livingYearly)}/th</strong> (total ${rp(p.totalYearly)}/th)` : ''}
                  ${p.minIpk ? ` · Min IPK ${Number(p.minIpk).toFixed(2)}` : ''}
                  ${p.minIntel ? ` · Min Cerdas ${p.minIntel}` : ''}
                </div>
                ${p.eligible && p.isMatriculation ? `
                  <div style="font-size:11px;color:var(--amber);font-weight:700;margin-top:4px;">
                    Lintas jurusan: wajib Matrikulasi Tahun ke-1 (stres &amp; beban belajar lebih tinggi).
                  </div>
                ` : ''}
                ${!p.eligible && p.reason ? `
                  <div style="font-size:11px;color:var(--amber);font-weight:700;margin-top:5px;">
                    ${pxIcon('lock', 11)} ${esc(p.reason)}
                  </div>
                  ${p.needsAdaptation ? `
                    <button class="btn-sec" data-gadapt="1" style="margin-top:6px;width:100%;">Buka Penyetaraan / Adaptasi</button>
                  ` : ''}
                ` : `
                  <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
                    <button class="btn-primary" data-genroll="${esc(p.id)}" data-gmode-eff="${effMode}">
                      Daftar ${p.isAbroad ? 'Mandiri' : 'Reguler'}${effMode === 'kelas_malam' ? ' (Kelas Malam)' : ''} — ${rp(p.totalYearly)}/th
                    </button>
                    ${(p.altTracks || []).map((tr) => `
                      <button class="choice-btn ${tr.eligible ? '' : 'locked'}" data-genroll="${esc(p.id)}" data-gtrack="${esc(tr.id)}" data-gmode-eff="${effMode}" ${tr.eligible ? '' : 'disabled'}>
                        <div class="choice-btn-row">
                          <span class="choice-btn-main">
                            ${pxIcon('medal', 14)}
                            <span>
                              <strong>${esc(tr.label)}</strong>
                              <div style="font-size:10.5px;font-weight:600;color:${tr.eligible ? 'var(--mint)' : 'var(--amber)'};margin-top:2px;">
                                ${esc(tr.eligible ? tr.desc : tr.reason)}
                              </div>
                            </span>
                          </span>
                          <span class="tag-pill ${tr.eligible ? 'cyan' : ''}">${tr.eligible ? 'Beasiswa' : 'Terkunci'}</span>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                `}
              </div>
            `;
          }).join('') : `
            <div class="panel-card" style="text-align:center;padding:18px;font-size:12.5px;color:var(--text-muted);">
              Belum ada program studi untuk filter lokasi/jenjang ini.
            </div>
          `}
        </div>
      </div>
    </div>
  `;

  root.querySelector('#grad-close')?.addEventListener('click', closeTemp);
  root.querySelector('#grad-bd')?.addEventListener('click', (e) => {
    if (e.target.id === 'grad-bd') closeTemp();
  });
  root.querySelectorAll('[data-gdeg]').forEach((b) => b.addEventListener('click', () => {
    modal._degree = b.dataset.gdeg;
    rerender();
  }));
  root.querySelectorAll('[data-greg]').forEach((b) => b.addEventListener('click', () => {
    modal._region = b.dataset.greg;
    rerender();
  }));
  root.querySelector('#grad-campus-sel')?.addEventListener('change', (e) => {
    modal._campusId = e.target.value || null;
    rerender();
  });
  root.querySelectorAll('[data-gmode]').forEach((b) => b.addEventListener('click', () => {
    modal._studyMode = b.dataset.gmode;
    rerender();
  }));
  root.querySelectorAll('[data-gadapt]').forEach((b) => b.addEventListener('click', () => {
    closeTemp();
    ctx.openModal?.({ type: 'adaptation_hub' });
  }));
  root.querySelectorAll('[data-genroll]').forEach((b) => b.addEventListener('click', () => {
    const snap = captureSnapshot(state);
    const res = enrollGradProgram(state, b.dataset.genroll, {
      trackId: b.dataset.gtrack || null,
      studyMode: b.dataset.gmodeEff || 'penuh_waktu',
      campusId: modal._campusId || null
    });
    if (res.ok) {
      closeTemp();
      if (ctx.showActionOutcome) ctx.showActionOutcome(res, snap);
      else ctx.toast(res.msg || 'Berhasil mendaftar studi lanjutan.');
      ctx.save();
      ctx.refresh();
    } else if (res.needsAdaptation) {
      ctx.toast(res.msg || 'Perlu menyelesaikan adaptasi terlebih dahulu.');
      closeTemp();
      ctx.openModal?.({ type: 'adaptation_hub' });
    } else {
      ctx.toast(res.msg || 'Belum dapat mendaftar program ini.');
    }
  }));
}

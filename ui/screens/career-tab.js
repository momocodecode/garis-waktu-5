import {
  CAREER_SECTORS, ADULT_JOBS, STATE_TRACKS, TEEN_JOBS,
  FREELANCE_GIGS, BUSINESS_CATALOG, CERTIFICATIONS, BUSINESS_STRATEGIES
} from '../../data/career-assets-data.js?v=v45';
import {
  ABROAD_SECTORS, ABROAD_JOBS, getAbroadEconomyProfile, getAbroadVisaLabel, checkAbroadLanguageReq
} from '../../data/abroad-jobs-data.js?v=v45';
import {
  ensureAbroadEduFields, isCharacterAbroad, canUpgradeToPermanentResident,
  upgradeToPermanentResident, returnCharacterToIndonesia,
  startAusbildungGermany, startWhvAustralia, extendWhvAustralia
} from '../../engine/abroad-engine.js?v=v45';
import { getCountryRule, getVisaCategoryBadge } from '../../data/visa-rules-data.js?v=v45';
import { eraCost, rp } from '../../data/eras.js?v=v45';
import { currentYear } from '../../engine/rules.js?v=v45';
import {
  getCareerStatusLabel, initiateJobApplication, applyPartTimeJob, quitPartTimeJob,
  initiatePromotion, workAction, takeCertification, enterH1bLottery,
  openBusiness, withdrawBusinessDividend, injectBusinessCapital, closeBusiness,
  ensureBusinessFields, openBusinessBranch, setBusinessStrategy, mergeIntoHoldingGroup, launchBusinessIpo,
  evaluateJobAcademicEligibility
} from '../../engine/career-assets-engine.js?v=v45';
import {
  FREELANCE_ACADEMIC_RULES, BUSINESS_DEGREE_BONUSES, hasMajorInHistory, hasDegreeLevel, hasProfessionCredential
} from '../../data/degree-career-rules.js?v=v45';
import { drawPixelAvatar } from '../pixel-avatar.js?v=v45';
import { renderFocusHintStripHtml, bindFocusHintLinks } from './plans-tab.js?v=v45';
import { iconFor, pxIcon } from '../pixel-icons.js?v=v45';
import { esc } from '../ui-config.js?v=v45';
import { renderWorkDashboard } from '../work-dashboard.js?v=v45';
import { ensureWorkProgressionState } from '../../engine/work-events-engine.js?v=v45';

function barColor(v, invert = false) {
  if (invert) return v >= 75 ? 'var(--stat-red)' : v >= 45 ? 'var(--stat-amber)' : 'var(--stat-green)';
  return v <= 20 ? 'var(--stat-red)' : v <= 45 ? 'var(--stat-amber)' : 'var(--stat-green)';
}

export function renderCareerPanel(el, state, ctx) {
  const age = state.char.age;
  const year = currentYear(state);
  const c = state.career;

  if (age < 12) {
    el.innerHTML = `
      <div class="panel-card" style="text-align:center;padding:18px 14px;">
        <div style="margin-bottom:8px;">${pxIcon('lock', 28)}</div>
        <div style="font-family:var(--font-pixel);font-size:12px;color:var(--accent);margin-bottom:6px;">BELUM CUKUP UMUR</div>
        <div style="font-size:12.5px;color:var(--text-muted);">
          Paruh waktu mulai <strong>12 th</strong> · Penuh waktu & wirausaha mulai <strong>18 th</strong>
        </div>
      </div>`;
    return;
  }

  ensureAbroadEduFields(state);
  ensureWorkProgressionState(state);
  const abroadNow = isCharacterAbroad(state);
  const econ = abroadNow ? getAbroadEconomyProfile(state.char.country) : null;
  const prCheck = abroadNow ? canUpgradeToPermanentResident(state) : { ok: false, reason: '' };
  if (abroadNow && ctx.jobSub === 'negara') ctx.jobSub = 'bursa';

  if (ctx.jobSub === 'kantor') {
    ctx.jobSub = c.jobId ? 'aktif' : 'bursa';
    ctx.workSub = 'lingkaran';
  }
  if (!ctx.jobSub) {
    ctx.jobSub = age < 18 ? 'sidejob' : (c.jobId ? 'aktif' : 'bursa');
  }
  if (ctx.jobSub === 'parttime') ctx.jobSub = 'sidejob';
  if (age < 18 && !['sidejob', 'freelance'].includes(ctx.jobSub)) ctx.jobSub = 'sidejob';
  const sector = ctx.jobSector || 'semua';

  const visaObj = state.char.visa || {};
  const countryRule = abroadNow ? getCountryRule(state.char.country) : null;
  const vBadge = getVisaCategoryBadge(visaObj);
  const effectiveTaxPct = Math.round(((typeof visaObj.taxRate === 'number' && abroadNow) ? visaObj.taxRate : (econ?.taxRate ?? 0.18)) * 100);
  const prMinYears = countryRule?.prMinWorkYears || 5;
  const prAllowed = countryRule ? countryRule.prAllowed !== false : true;
  const canTryH1b = abroadNow && countryRule?.id === 'us' && !['work_sponsored', 'pr'].includes(visaObj.category) && !visaObj.homeResidency2Y;
  const h1bUsed = (state.quotas?.h1bLottery || 0) >= 1;
  const canExtendWhv = abroadNow && visaObj.category === 'whv' && !visaObj.whvExtended;
  const showJ1Banner = Boolean(visaObj.homeResidency2Y);

  el.innerHTML = `
    ${renderFocusHintStripHtml(state, 'pekerjaan')}
    ${showJ1Banner ? `
      <div class="panel-card" style="border-color:var(--stat-amber);">
        <div style="font-weight:800;font-size:12.5px;">Kewajiban Pulang Visa J-1 (Fulbright)</div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
          Wajib menetap di Indonesia selama <strong>${visaObj.homeResidencyYearsLeft || 2} th lagi</strong> sebelum dapat melamar kerja / lotre H-1B di Amerika Serikat.
        </div>
      </div>
    ` : ''}
    ${abroadNow ? `
      <div class="panel-card" style="border-color:var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div>
            <div style="font-weight:800;font-size:13px;">Domisili Global: ${state.char.country}${state.char.abroadCity && state.char.abroadCity !== state.char.country ? ` (${state.char.abroadCity})` : ''}</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
              ${getAbroadVisaLabel(state.char.visaStatus, state.char.visaYearsLeft, visaObj)} · Kerja LN: <strong>${state.char.foreignWorkYears || 0} th</strong> · Pajak: <strong>${effectiveTaxPct === 0 ? '0% (Bebas Pajak)' : `${effectiveTaxPct}%`}</strong>
            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">
              Batas Part-Time: <strong>${visaObj.maxPartTimeHours || 20} jam/mgg</strong>
              ${visaObj.violationCount > 0 ? ` · <span style="color:var(--stat-red);">Pelanggaran: ${visaObj.violationCount}×</span>` : ''}
              ${visaObj.blockedAccountAmount > 0 ? ` · Blocked Account: <strong>${rp(visaObj.blockedAccountAmount)}</strong>` : ''}
              ${visaObj.sponsorCompany ? ` · Sponsor: <strong>${visaObj.sponsorCompany}</strong>` : ''}
            </div>
          </div>
          <span class="tag-pill ${vBadge.tone === 'danger' ? 'red' : vBadge.tone === 'warn' ? 'amber' : vBadge.tone === 'good' ? 'mint' : 'cyan'}">${vBadge.label}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
          ${canTryH1b ? `
            <button class="btn-primary" id="btn-h1b-lottery" ${h1bUsed ? 'disabled' : ''}>
              ${h1bUsed ? 'Lotre H-1B Sudah Dicoba Tahun Ini' : 'Ikut Lotre H-1B (1×/th)'}
            </button>
          ` : ''}
          ${canExtendWhv ? `
            <button class="btn-primary" id="btn-extend-whv">Perpanjang WHV 462 (+1 th)</button>
          ` : ''}
          ${state.char.visaStatus !== 'pr' ? `
            <button class="btn-sec" id="btn-upgrade-pr" ${prCheck.ok ? '' : 'disabled'} title="${prCheck.reason}">
              ${!prAllowed ? 'PR Tidak Tersedia' : `Ajukan PR (${state.char.foreignWorkYears || 0}/${prMinYears} th)`}
            </button>
          ` : ''}
          <button class="btn-danger" id="btn-return-id">Pulang Permanen ke Indonesia</button>
        </div>
      </div>
    ` : ''}
    <div class="panel-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <div style="font-weight:800;font-size:14px;">${c.jobId ? c.title : (c.partTime ? c.partTime.title : getCareerStatusLabel(state))}</div>
          <div style="font-size:11.5px;color:var(--text-muted);">
            ${c.jobId
              ? `${c.company || 'Instansi'} · ${c.years} th${c.isRemote ? ' · Remote Global' : ''}${c.golongan ? ` · Gol ${c.golongan}` : ''}${c.spKantor ? ` · SP ${c.spKantor}/3` : ''}`
              : c.retired ? `Pensiun ${rp(c.pension)}/bln` : `Ijazah: ${state.edu.ijazahTertinggi} · ${state.char.skckClean ? 'SKCK Bersih' : 'SKCK Kotor'}`}
          </div>
        </div>
        <span class="tag-pill ${c.jobId ? 'mint' : 'cyan'}">${c.jobId ? rp(c.salary) + '/bln' : getCareerStatusLabel(state)}</span>
      </div>
      ${c.jobId ? `
        <div class="kv-grid" style="margin-top:8px;">
          <div class="kv-box">
            <div class="kv-k">Capaian Kerja</div>
            <div class="mini-bar"><div class="mini-fill" style="width:${c.capaian ?? c.performance}%;background:${barColor(c.capaian ?? c.performance)};"></div></div>
          </div>
          <div class="kv-box">
            <div class="kv-k">Portofolio Industri · Stres</div>
            <div class="kv-v">${c.industryReputation || 0} Poin · ${state.char.hidden.stres}%</div>
          </div>
        </div>
      ` : ''}
    </div>

    <div class="chip-row">
      ${age >= 18 && c.jobId ? `<button class="chip-btn ${ctx.jobSub === 'aktif' ? 'active' : ''}" data-jsub="aktif">Pekerjaan Aktif</button>` : ''}
      ${age >= 18 ? `<button class="chip-btn ${ctx.jobSub === 'bursa' ? 'active' : ''}" data-jsub="bursa">${abroadNow ? 'Bursa Kerja LN' : 'Bursa Kerja'}</button>` : ''}
      ${age >= 18 && !abroadNow ? `<button class="chip-btn ${ctx.jobSub === 'negara' ? 'active' : ''}" data-jsub="negara">ASN TNI Politik</button>` : ''}
      <button class="chip-btn ${ctx.jobSub === 'sidejob' ? 'active' : ''}" data-jsub="sidejob">Kerja Sampingan</button>
      <button class="chip-btn ${ctx.jobSub === 'freelance' ? 'active' : ''}" data-jsub="freelance">Freelancer</button>
      ${age >= 18 ? `<button class="chip-btn ${ctx.jobSub === 'diklat' ? 'active' : ''}" data-jsub="diklat">Pelatihan</button>` : ''}
      ${age >= 18 ? `<button class="chip-btn ${ctx.jobSub === 'umkm' ? 'active' : ''}" data-jsub="umkm">Wirausaha</button>` : ''}
    </div>
    <div id="career-body"></div>
  `;

  bindFocusHintLinks(el, ctx);
  el.querySelectorAll('[data-jsub]').forEach((b) => b.addEventListener('click', () => { ctx.jobSub = b.dataset.jsub; ctx.refresh(); }));
  el.querySelector('#btn-h1b-lottery')?.addEventListener('click', () => {
    ctx.confirmAction({
      category: 'LOTRE H-1B', ribbonTone: 'amber', ico: 'shield',
      title: 'Daftar Lotre Visa H-1B (AS)',
      prompt: 'Ajukan 1 kali undian H-1B tahun ini? Jika belum lolos selama OPT masih aktif, kamu tetap bisa bekerja & menerima gaji lalu mencoba lagi tahun depan.',
      cost: 0, cta: 'Ikut Lotre H-1B',
      onConfirm: () => {
        const res = enterH1bLottery(state);
        return {
          ok: res.ok,
          msg: res.msg,
          resultCard: res.ok ? {
            title: res.won ? 'Lolos Lotre H-1B!' : 'Belum Lolos Lotre H-1B',
            ribbonTone: res.won ? 'mint' : 'amber',
            body: res.msg,
            barLabel: 'Kebahagiaan',
            barValue: state.char.stats.kebahagiaan
          } : undefined
        };
      }
    });
  });
  el.querySelector('#btn-extend-whv')?.addEventListener('click', () => {
    ctx.confirmAction({
      category: 'WHV 462 AUSTRALIA', ribbonTone: 'mint', ico: 'shield',
      title: 'Perpanjang WHV 462 (+1 th)',
      prompt: 'Ajukan perpanjangan 1 tahun karena bekerja aktif di sektor layanan/hospitality Australia?',
      cost: 0, cta: 'Ajukan Perpanjangan',
      onConfirm: () => extendWhvAustralia(state)
    });
  });
  el.querySelector('#btn-upgrade-pr')?.addEventListener('click', () => {
    ctx.confirmAction({
      category: 'VISA & IMIGRASI', ribbonTone: 'mint', ico: 'shield',
      title: `Ajukan Permanent Resident (${state.char.country})`,
      prompt: `Setelah ${state.char.foreignWorkYears || 0} tahun bekerja di ${state.char.country} dengan SKCK bersih, ajukan status Permanent Resident (PR)?`,
      cost: 0, cta: 'Ajukan PR',
      onConfirm: () => upgradeToPermanentResident(state)
    });
  });
  el.querySelector('#btn-return-id')?.addEventListener('click', () => {
    const remoteNote = c.isRemote ? ' Pekerjaan remote globalmu tetap berjalan!' : (c.isAbroadJob ? ' Pekerjaan lokal luar negerimu akan berakhir.' : '');
    const householdPartner = (state.npcs || []).find((n) => n && n.alive && n.group === 'partner' && n.inHousehold);
    if (householdPartner) {
      ctx.openModal({
        type: 'partner_return_home_modal',
        partnerId: householdPartner.id,
        prevCountry: state.char.country,
        remoteNote
      });
      return;
    }
    ctx.confirmAction({
      category: 'KEPULANGAN', ribbonTone: 'red', ico: 'door',
      title: 'Pulang Permanen ke Indonesia',
      prompt: `Akhiri masa tinggal & visa di ${state.char.country} lalu kembali ke Indonesia?${remoteNote}`,
      cost: 0, cta: 'Pulang ke Indonesia',
      onConfirm: () => {
        const prev = state.char.country;
        returnCharacterToIndonesia(state, {
          log: `Aku memutuskan pulang permanen dari ${prev} ke Indonesia.${remoteNote}`,
          tone: 'normal'
        });
        return {
          ok: true,
          resultCard: {
            title: 'Kembali ke Indonesia',
            body: `Selamat datang kembali di tanah air! Visa di ${prev} ditutup.${remoteNote}`,
            barLabel: 'Kebahagiaan',
            barValue: state.char.stats.kebahagiaan
          }
        };
      }
    });
  });
  const body = el.querySelector('#career-body');

  if (ctx.jobSub === 'aktif' && c.jobId) {
    renderWorkDashboard(body, state, ctx);
  }

  else if (ctx.jobSub === 'bursa') {
    const sectorTabs = abroadNow
      ? ABROAD_SECTORS
      : [...CAREER_SECTORS, { id: 'remote', label: 'Remote Global' }];
    const validSectorIds = new Set(sectorTabs.map((s) => s.id));
    const activeSector = validSectorIds.has(sector) ? sector : 'semua';
    const jobSource = abroadNow
      ? ABROAD_JOBS
      : [...ADULT_JOBS, ...ABROAD_JOBS.filter((j) => j.isRemote)];
    const matchOnly = Boolean(ctx.jobFilterMatch);
    const enriched = jobSource
      .filter((j) => activeSector === 'semua' || j.sector === activeSector)
      .map((j) => ({ j, acad: evaluateJobAcademicEligibility(state, j) }));
    const anyNeedsAdapt = enriched.some(({ acad }) => acad.needsAdaptation);
    const filtered = matchOnly ? enriched.filter(({ acad }) => acad.ok) : enriched;
    body.innerHTML = `
      <div class="section-bar" style="margin-top:0;"><span class="section-title">${abroadNow ? `Lowongan Kerja di ${state.char.country}` : 'Bursa Lowongan Penuh Waktu'}</span></div>
      <div class="chip-row">
        <button class="chip-btn ${matchOnly ? 'active' : ''}" id="btn-job-match-filter">${matchOnly ? '✓ Sesuai Gelarku' : 'Sesuai Gelarku'}</button>
        ${anyNeedsAdapt ? `<button class="chip-btn" id="btn-job-open-adapt">Penyetaraan / Adaptasi</button>` : ''}
      </div>
      <div class="chip-row">
        ${sectorTabs.map((sc) => `<button class="chip-btn ${activeSector === sc.id ? 'active' : ''}" data-sec="${sc.id}">${sc.label}</button>`).join('')}
      </div>
      <div class="menu-list">
        ${filtered.length ? filtered.map(({ j, acad }) => {
          const bl = c.blacklist?.includes(j.id);
          const locked = bl || !acad.ok;
          const basePay = j.isAbroadJob
            ? eraCost(j.salary * (abroadNow ? (econ?.salaryMult || 2.0) : getAbroadEconomyProfile('DEFAULT').salaryMult), year)
            : eraCost(j.salary, year);
          const estPay = Math.round(basePay * (acad.salaryMult || 1));
          const langCheck = j.isAbroadJob && abroadNow ? checkAbroadLanguageReq(state, j) : { ok: true, missingLabel: '' };
          const subTags = [
            j.reqEdu || 'Umum',
            j.isRemote ? 'Remote' : '',
            j.lpdpExemptEligible ? 'Bebas LPDP' : '',
            !langCheck.ok ? langCheck.missingLabel : ''
          ].filter(Boolean).join(' · ');
          const badgeTone = acad.badgeTone === 'mint' ? 'mint' : acad.badgeTone === 'cyan' ? 'cyan' : acad.badgeTone === 'amber' ? 'amber' : 'red';
          return `<button class="menu-row ${locked ? 'locked' : ''}" data-apply="${j.id}" ${bl ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('career', 16)}</span>
              <div>
                <div class="menu-label">${j.title}</div>
                <div style="font-size:11px;color:var(--text-muted);">${subTags}</div>
                <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
                  <span class="tag-pill ${badgeTone}" style="font-size:9.5px;padding:1px 6px;">${acad.badgeLabel}</span>
                  ${acad.salaryMult > 1 ? `<span class="tag-pill mint" style="font-size:9.5px;padding:1px 6px;">+${Math.round((acad.salaryMult - 1) * 100)}% Gelar</span>` : ''}
                </div>
                ${!acad.ok && acad.reason ? `<div style="font-size:10.5px;color:var(--stat-amber);font-weight:700;margin-top:2px;">${acad.reason}</div>` : ''}
              </div>
            </div>
            <div class="menu-right">
              <span class="tag-pill">${bl ? 'Blacklist' : rp(estPay) + '/bln'}</span>
              <span class="chev">${pxIcon('chev', 12)}</span>
            </div>
          </button>`;
        }).join('') : `<div class="panel-card" style="text-align:center;font-size:12px;color:var(--text-muted);">Belum ada lowongan yang cocok dengan gelarmu pada sektor ini.</div>`}
      </div>
      ${!abroadNow && age >= 17 ? `
        <div class="section-bar" style="margin-top:12px;"><span class="section-title">Jalur Vokasi & Kerja Luar Negeri</span></div>
        <div class="menu-list">
          <button class="menu-row" id="btn-career-ausbildung">
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('school', 16)}</span>
              <div>
                <div class="menu-label">Ausbildung Jerman (3 th, Digaji)</div>
                <div style="font-size:11px;color:var(--text-muted);">Min. SMA/SMK · Jerman/Arab ≥35 · SKCK bersih</div>
              </div>
            </div>
            <span class="tag-pill">${rp(eraCost(32000000, year))}</span>
          </button>
          <button class="menu-row" id="btn-career-whv">
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('career', 16)}</span>
              <div>
                <div class="menu-label">WHV 462 Australia (1+1 th)</div>
                <div style="font-size:11px;color:var(--text-muted);">Usia 18–30 · Inggris ≥35 · SKCK bersih</div>
              </div>
            </div>
            <span class="tag-pill">${rp(eraCost(42000000, year))}</span>
          </button>
        </div>
      ` : ''}`;
    body.querySelector('#btn-job-match-filter')?.addEventListener('click', () => { ctx.jobFilterMatch = !ctx.jobFilterMatch; ctx.refresh(); });
    body.querySelector('#btn-job-open-adapt')?.addEventListener('click', () => { ctx.openModal({ type: 'adaptation_hub' }); });
    body.querySelector('#btn-career-ausbildung')?.addEventListener('click', () => {
      ctx.confirmAction({
        category: 'AUSBILDUNG JERMAN', ribbonTone: 'mint', ico: 'school',
        title: 'Daftar Ausbildung Jerman (3 th)',
        prompt: 'Program vokasi berbayar di Jerman selama 3 tahun, lalu lanjut Job-Seeker 2 tahun. Pekerjaan/sekolah lokal non-remote akan ditutup.',
        cost: 0, cta: 'Daftar Ausbildung',
        onConfirm: () => startAusbildungGermany(state)
      });
    });
    body.querySelector('#btn-career-whv')?.addEventListener('click', () => {
      ctx.confirmAction({
        category: 'WHV 462 AUSTRALIA', ribbonTone: 'mint', ico: 'career',
        title: 'Daftar WHV 462 Australia',
        prompt: 'Working Holiday Visa 462 (usia 18–30, 1 th, bisa perpanjang +1 th di sektor layanan). Pekerjaan/sekolah lokal non-remote akan ditutup.',
        cost: 0, cta: 'Daftar WHV 462',
        onConfirm: () => startWhvAustralia(state)
      });
    });
    body.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => { ctx.jobSector = b.dataset.sec; ctx.refresh(); }));
    body.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => {
      const jb = jobSource.find((x) => x.id === b.dataset.apply);
      if (!jb) return;
      const acad = evaluateJobAcademicEligibility(state, jb);
      if (!acad.ok && acad.needsAdaptation) {
        ctx.openModal({ type: 'adaptation_hub' });
        ctx.toast?.(acad.reason || 'Selesaikan penyetaraan/adaptasi terlebih dahulu.');
        return;
      }
      ctx.confirmAction({
        category: abroadNow ? 'KARIER GLOBAL' : 'LOWONGAN KERJA', ico: 'career', title: jb.title,
        prompt: `${jb.company} · Syarat: ${jb.reqEdu || 'Umum'}${jb.skckClean ? ' · SKCK Bersih' : ''}${jb.isRemote ? ' · Remote (tetap aktif saat pulang)' : ''}${jb.lpdpExemptEligible ? ' · Pengecualian LPDP' : ''}${!acad.ok && acad.reason ? ` · Catatan: ${acad.reason}` : ''}.`,
        cost: 0, cta: 'Lamar & Wawancara',
        onConfirm: () => initiateJobApplication(state, jb.id)
      });
    }));
  }

  else if (ctx.jobSub === 'negara') {
    const matchOnly = Boolean(ctx.jobFilterMatch);
    const stateEnriched = STATE_TRACKS.map((st) => ({ st, acad: evaluateJobAcademicEligibility(state, st) }));
    const anyNeedsAdapt = stateEnriched.some(({ acad }) => acad.needsAdaptation);
    const shown = matchOnly ? stateEnriched.filter(({ acad, st }) => acad.ok && !((st.minAge && age < st.minAge) || (st.maxAge && age > st.maxAge))) : stateEnriched;
    body.innerHTML = `
      <div class="section-bar" style="margin-top:0;"><span class="section-title">Jalur Negara & Publik</span></div>
      <div class="chip-row">
        <button class="chip-btn ${matchOnly ? 'active' : ''}" id="btn-state-match-filter">${matchOnly ? '✓ Sesuai Gelarku' : 'Sesuai Gelarku'}</button>
        ${anyNeedsAdapt ? `<button class="chip-btn" id="btn-state-open-adapt">Penyetaraan / Adaptasi</button>` : ''}
      </div>
      <div class="menu-list">
        ${shown.length ? shown.map(({ st, acad }) => {
          const ageLock = (st.minAge && age < st.minAge) || (st.maxAge && age > st.maxAge);
          const locked = ageLock || !acad.ok;
          const badgeTone = acad.badgeTone === 'mint' ? 'mint' : acad.badgeTone === 'cyan' ? 'cyan' : acad.badgeTone === 'amber' ? 'amber' : 'red';
          return `<button class="menu-row ${locked ? 'locked' : ''}" data-state-job="${st.id}" ${ageLock ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${pxIcon(st.isAsn ? 'bank' : st.isMil ? 'shield' : 'flag', 16)}</span>
              <div>
                <div class="menu-label">${st.title}</div>
                <div style="margin-top:3px;"><span class="tag-pill ${badgeTone}" style="font-size:9.5px;padding:1px 6px;">${acad.badgeLabel}</span></div>
                ${!ageLock && !acad.ok && acad.reason ? `<div style="font-size:10.5px;color:var(--stat-amber);font-weight:700;margin-top:2px;">${acad.reason}</div>` : ''}
              </div>
            </div>
            <div class="menu-right">
              <span class="tag-pill">${ageLock ? `${st.minAge || 18}–${st.maxAge || 60} th` : rp(Math.round(eraCost(st.salary, year) * (acad.salaryMult || 1))) + '/bln'}</span>
              <span class="chev">${pxIcon('chev', 12)}</span>
            </div>
          </button>`;
        }).join('') : `<div class="panel-card" style="text-align:center;font-size:12px;color:var(--text-muted);">Belum ada formasi negara yang sesuai gelarmu saat ini.</div>`}
      </div>`;
    body.querySelector('#btn-state-match-filter')?.addEventListener('click', () => { ctx.jobFilterMatch = !ctx.jobFilterMatch; ctx.refresh(); });
    body.querySelector('#btn-state-open-adapt')?.addEventListener('click', () => { ctx.openModal({ type: 'adaptation_hub' }); });
    body.querySelectorAll('[data-state-job]').forEach((b) => b.addEventListener('click', () => {
      const st = STATE_TRACKS.find((x) => x.id === b.dataset.stateJob);
      if (!st) return;
      const acad = evaluateJobAcademicEligibility(state, st);
      if (!acad.ok && acad.needsAdaptation) {
        ctx.openModal({ type: 'adaptation_hub' });
        ctx.toast?.(acad.reason || 'Selesaikan penyetaraan/adaptasi terlebih dahulu.');
        return;
      }
      ctx.confirmAction({
        category: 'JALUR NEGARA', ico: st.isAsn ? 'bank' : st.isMil ? 'shield' : 'flag', title: st.title,
        prompt: `Syarat: ${st.reqEdu || 'SMA'} · SKCK Bersih${st.minAtlet ? ` · Atletisme ≥${st.minAtlet}%` : ''}${st.modal ? ` · Modal ${rp(eraCost(st.modal, year))}` : ''}${!acad.ok && acad.reason ? ` · Catatan: ${acad.reason}` : ''}.`,
        cost: 0, cta: 'Daftar Seleksi',
        onConfirm: () => initiateJobApplication(state, st.id)
      });
    }));
  }

  else if (ctx.jobSub === 'sidejob') {
    body.innerHTML = `
      <div class="panel-card" style="font-size:11.5px;color:var(--text-muted);">
        Kerja sampingan dibayar <strong>bulanan</strong> dan otomatis mengisi slot jam di <strong>Jadwal Mingguan</strong> (pengalaman kerja ikut mendongkrak peluang diterima kerja tetap usia 18+).
      </div>
      ${c.partTime ? `
        <div class="panel-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <strong>Aktif: ${c.partTime.title}</strong>
            <div style="font-size:11.5px;color:var(--mint);">${rp(c.partTime.salary)}/bln · ${c.partTime.weeklyHours || (c.partTime.hours || 2) * 7} jam/minggu</div>
          </div>
          <button class="btn-danger" id="btn-quit-pt">Berhenti</button>
        </div>
      ` : ''}
      <div class="section-bar" style="margin-top:0;"><span class="section-title">Pilihan Kerja Sampingan Bulanan</span></div>
      <div class="menu-list">
        ${TEEN_JOBS.map((j) => {
          const locked = age < j.minAge || (j.studentOnly && state.edu.statusAktif !== 'aktif_kuliah');
          const wkHrs = j.weeklyHours || (j.hours || 2) * 7;
          const active = c.partTime?.id === j.id;
          return `<button class="menu-row ${locked ? 'locked' : ''}" data-pt="${j.id}" ${locked ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('coffee', 16)}</span>
              <div>
                <div class="menu-label">${j.title}</div>
                <div style="font-size:11px;color:var(--text-muted);">${j.desc || `${wkHrs} jam/mgg rutin`}</div>
              </div>
            </div>
            <span class="tag-pill ${active ? 'mint' : ''}">${active ? 'Aktif' : locked ? (j.studentOnly ? 'Mahasiswa' : `${j.minAge}+ th`) : `${rp(eraCost(j.salary, year))}/bln · ${wkHrs}j/mgg`}</span>
          </button>`;
        }).join('')}
      </div>`;
    body.querySelector('#btn-quit-pt')?.addEventListener('click', () => {
      ctx.confirmAction({ category: 'KERJA SAMPINGAN', ico: 'door', title: 'Berhenti Kerja Sampingan', prompt: 'Berhenti dari kerja sampingan bulanan sekarang?', cost: 0, cta: 'Berhenti', onConfirm: () => quitPartTimeJob(state) });
    });
    body.querySelectorAll('[data-pt]').forEach((b) => b.addEventListener('click', () => {
      const jb = TEEN_JOBS.find((x) => x.id === b.dataset.pt);
      const wkHrs = jb.weeklyHours || (jb.hours || 2) * 7;
      ctx.confirmAction({ category: 'KERJA SAMPINGAN', ico: 'coffee', title: jb.title, prompt: `Ambil kerja sampingan bulanan ${jb.title}? Gaji ${rp(eraCost(jb.salary, year))}/bln dan otomatis mengisi ${wkHrs} jam/minggu di Jadwal Mingguan.`, cost: 0, cta: 'Mulai Kerja', onConfirm: () => applyPartTimeJob(state, jb.id) });
    }));
  }

  else if (ctx.jobSub === 'freelance') {
    body.innerHTML = `
      <div class="panel-card" style="font-size:11.5px;color:var(--text-muted);">
        Freelancer dibayar <strong>per jam / per order</strong> secara fleksibel dan <strong>tidak mengikat</strong> jam di Jadwal Mingguan (maks. 8 order/tahun, terpakai ${state.quotas.freelance || 0}/8).
      </div>
      <div class="section-bar" style="margin-top:0;"><span class="section-title">Order Freelancer Fleksibel</span></div>
      <div class="menu-list">
        ${FREELANCE_GIGS.map((g) => {
          const locked = age < g.minAge;
          const fRule = FREELANCE_ACADEMIC_RULES[g.id];
          let tagText = 'Semua Jurusan';
          let tagTone = 'cyan';
          if (fRule) {
            const hasMaj = hasMajorInHistory(state, fRule.majors || [], { allowLegacyUnspecified: false, minRank: 3.5 });
            const hasProf = Boolean(fRule.altProf && hasProfessionCredential(state, fRule.altProf, { targetCountry: 'Indonesia' }).ok);
            const hasCert = Boolean(fRule.altCert && c.certifications?.includes(fRule.altCert));
            if (hasMaj || hasProf) {
              tagText = 'Bonus +25% Gelar';
              tagTone = 'mint';
            } else if (hasCert) {
              tagText = 'Cocok Sertifikasi';
              tagTone = 'cyan';
            } else {
              tagText = `Wajib ${fRule.label}`;
              tagTone = 'amber';
            }
          }
          return `<button class="menu-row ${locked ? 'locked' : ''}" data-fl-open="${g.id}" ${locked ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${iconFor(g.ico || 'wrench', 16)}</span>
              <div>
                <div class="menu-label">${g.title}</div>
                <div style="margin-top:2px;"><span class="tag-pill ${tagTone}" style="font-size:9.5px;padding:1px 6px;">${tagText}</span></div>
              </div>
            </div>
            <div class="menu-right">
              <span class="tag-pill">${locked ? `${g.minAge}+ th` : `${rp(eraCost(g.basePay, year))}/${g.unit}`}</span>
              <span class="chev">${pxIcon('chev', 12)}</span>
            </div>
          </button>`;
        }).join('')}
      </div>`;
    body.querySelectorAll('[data-fl-open]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'freelance_rate_modal', gigId: b.dataset.flOpen });
    }));
  }

  else if (ctx.jobSub === 'diklat') {
    body.innerHTML = `
      <div class="section-bar" style="margin-top:0;"><span class="section-title">Pelatihan & Sertifikasi</span></div>
      <div class="menu-list">
        ${CERTIFICATIONS.map((ct) => {
          if (ct.movedToEducation) {
            return `<button class="menu-row" data-cert-edu="${ct.targetGradTab || 'Profesi'}">
              <div class="menu-left">
                <span class="menu-ico">${pxIcon('grad', 16)}</span>
                <div>
                  <div class="menu-label">${ct.name}</div>
                  <div style="font-size:10.5px;color:var(--accent);font-weight:700;">Buka Tab Sekolah → Lanjut Studi (${ct.targetGradTab || 'Profesi'})</div>
                </div>
              </div>
              <span class="tag-pill cyan">Studi</span>
            </button>`;
          }
          const owned = c.certifications?.includes(ct.id);
          return `<button class="menu-row ${owned ? 'locked' : ''}" data-cert="${ct.id}" ${owned ? 'disabled' : ''}>
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('scroll', 16)}</span>
              <div>
                <div class="menu-label">${ct.name}</div>
                ${ct.reqMajors?.length ? `<div style="font-size:10.5px;color:var(--text-muted);">Wajib S1 ${ct.reqMajors.join('/')}</div>` : ''}
              </div>
            </div>
            <span class="tag-pill ${owned ? 'mint' : ''}">${owned ? 'Dimiliki' : rp(eraCost(ct.cost, year))}</span>
          </button>`;
        }).join('')}
      </div>`;
    body.querySelectorAll('[data-cert-edu]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'grad_study_hub', _degree: b.dataset.certEdu || 'Profesi' });
    }));
    body.querySelectorAll('[data-cert]').forEach((b) => b.addEventListener('click', () => {
      const ct = CERTIFICATIONS.find((x) => x.id === b.dataset.cert);
      if (!ct) return;
      ctx.confirmAction({
        category: 'SERTIFIKASI', ico: 'scroll', title: ct.name,
        prompt: ct.desc, cost: eraCost(ct.cost, year), cta: 'Ikuti Pelatihan',
        onConfirm: (pay) => takeCertification(state, ct.id, pay)
      });
    }));
  }

  else if (ctx.jobSub === 'umkm') {
    const hasBizDeg = hasMajorInHistory(state, BUSINESS_DEGREE_BONUSES.majors, { minRank: 4 });
    const hasBizS2 = hasDegreeLevel(state, 'S2') && hasMajorInHistory(state, ['manajemen', 'ekonomi', 'akuntansi', 'agribisnis'], { minRank: 5 });
    const bizList = Array.isArray(c.businesses) ? c.businesses : [];
    bizList.forEach((bz) => ensureBusinessFields(bz, year));
    const minHoldVal = eraCost(200000000, year);
    const eligibleHolding = bizList.filter((b) => !b.ipoListed && (b.branches >= 2 || b.level !== 'UMKM' || b.valuation >= minHoldVal));
    const holdingFee = eraCost(45000000, year);
    const minIpoVal = eraCost(450000000, year);

    body.innerHTML = `
      ${bizList.length ? `
        <div class="section-bar" style="margin-top:0;">
          <span class="section-title">Dashboard Bisnis (${bizList.length})</span>
          <span class="tag-pill">UMKM → Holding → IPO</span>
        </div>
        ${eligibleHolding.length >= 2 ? `
          <div class="panel-card biz-holding-banner">
            <div style="font-size:12px;font-weight:800;margin-bottom:3px;">${pxIcon('crown', 14)} Siap Membentuk Holding Group!</div>
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;">
              Gabungkan ${eligibleHolding.length} bisnis matangmu menjadi satu Holding Group (+15% sinergi laba, valuasi melonjak & siap IPO). Biaya akta ${rp(holdingFee)}.
            </div>
            <button type="button" class="btn-primary" id="btn-merge-holding" style="width:100%;">Gabungkan ke Holding Group (${rp(holdingFee)})</button>
          </div>
        ` : ''}
        <div class="menu-list">
          ${bizList.map((bz) => {
            const branchCost = Math.max(eraCost(25000000, year), Math.round(eraCost(32000000, year) * (1 + ((bz.branches || 1) - 1) * 0.22)));
            const canIpo = !bz.ipoListed && (bz.level === 'PT Menengah' || bz.level === 'Holding Group' || (bz.branches || 1) >= 3 || (bz.valuation || 0) >= minIpoVal);
            const estIpoCash = Math.round((bz.valuation || 0) * 0.25);
            const lvlTone = bz.ipoListed ? 'mint' : bz.isHolding ? 'cyan' : bz.level === 'PT Menengah' ? 'amber' : '';
            return `
              <div class="panel-card biz-dash-card">
                <div class="biz-dash-head">
                  <div style="min-width:0;">
                    <div class="biz-dash-name">${esc(bz.name)}</div>
                    <div class="biz-dash-badges">
                      <span class="tag-pill ${lvlTone}">${esc(bz.level)}</span>
                      <span class="tag-pill">Sahammu ${Math.round(bz.shareOwnedPct ?? 100)}%</span>
                      ${bz.ipoListed && bz.ipoCode ? `<span class="tag-pill mint">IDX: ${esc(bz.ipoCode)}</span>` : ''}
                    </div>
                  </div>
                </div>
                ${bz.isHolding && bz.subsidiaries?.length ? `<div class="biz-sub-note">Anak usaha: ${esc(bz.subsidiaries.join(', '))}</div>` : ''}
                <div class="biz-kpi-grid">
                  <div class="biz-kpi-cell">
                    <span class="biz-kpi-lbl">Valuasi</span>
                    <strong class="biz-kpi-val">${rp(bz.valuation || 0)}</strong>
                  </div>
                  <div class="biz-kpi-cell">
                    <span class="biz-kpi-lbl">Laba / Th</span>
                    <strong class="biz-kpi-val" style="color:${(bz.lastAnnualProfit || 0) >= 0 ? 'var(--mint)' : 'var(--danger)'};">${rp(bz.lastAnnualProfit || 0)}</strong>
                  </div>
                  <div class="biz-kpi-cell">
                    <span class="biz-kpi-lbl">Cabang &amp; Staf</span>
                    <strong class="biz-kpi-val">${bz.branches || 1} cbg · ${bz.staff || 1} staf</strong>
                  </div>
                  <div class="biz-kpi-cell">
                    <span class="biz-kpi-lbl">Reputasi</span>
                    <strong class="biz-kpi-val">${bz.reputation ?? 55}% <small>(Moral ${bz.morale ?? 72}%)</small></strong>
                  </div>
                </div>

                <div class="biz-cash-strip">
                  <span>Kas / Laba Ditahan</span>
                  <strong style="color:var(--mint);">${rp(bz.cashBox || 0)}</strong>
                </div>

                <div class="biz-strat-block">
                  <div class="biz-strat-lbl">Strategi Tahun Ini</div>
                  <div class="biz-strat-row">
                    ${BUSINESS_STRATEGIES.map((st) => `
                      <button type="button" class="biz-strat-btn ${bz.strategy === st.id ? 'active' : ''}" data-biz-strat="${bz.id}" data-strat-id="${st.id}">${esc(st.label)}</button>
                    `).join('')}
                  </div>
                </div>

                <div class="biz-actions-grid">
                  <button type="button" class="btn-sec" data-branchbiz="${bz.id}" data-cost="${branchCost}">Buka Cabang (${rp(branchCost)})</button>
                  <button type="button" class="btn-sec" data-wdbiz="${bz.id}" ${(bz.cashBox || 0) <= 0 ? 'disabled' : ''}>Tarik Dividen</button>
                  <button type="button" class="btn-sec" data-injbiz="${bz.id}">+ Modal (${rp(eraCost(5000000, year))})</button>
                  ${bz.ipoListed && bz.ipoCode
                    ? `<button type="button" class="btn-primary" data-view-ipo="${esc(bz.ipoCode)}">Saham ${esc(bz.ipoCode)} di IDX →</button>`
                    : `<button type="button" class="${canIpo ? 'btn-primary' : 'btn-sec'}" data-ipobiz="${bz.id}" data-ipo-est="${estIpoCash}" ${canIpo ? '' : 'title="Butuh PT Menengah / Holding / 3+ cabang"'}>Ajukan IPO ke Bursa</button>`}
                  <button type="button" class="btn-danger" data-clsbiz="${bz.id}">Tutup</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
      <div class="section-bar"><span class="section-title">Buka Usaha Baru</span></div>
      ${hasBizDeg ? `<div class="panel-card" style="font-size:11px;color:var(--mint);margin-bottom:8px;">Semua usaha terbuka untuk semua ijazah. Gelarmu memberi bonus efisiensi laba (${hasBizS2 ? '+10% S2' : '+8% S1 relevan'}) pada bidang yang cocok!</div>` : ''}
      <div class="menu-list">
        ${BUSINESS_CATALOG.map((bz) => `<button class="menu-row" data-openbiz="${bz.id}">
            <div class="menu-left">
              <span class="menu-ico">${pxIcon('shop', 16)}</span>
              <div>
                <div class="menu-label">${bz.name}</div>
                ${hasBizDeg ? `<div style="font-size:10px;color:var(--mint);font-weight:700;">Bonus Efisiensi Gelar</div>` : ''}
              </div>
            </div>
            <span class="tag-pill">${rp(eraCost(bz.modal, year))}</span>
          </button>`).join('')}
      </div>`;

    body.querySelector('#btn-merge-holding')?.addEventListener('click', () => {
      ctx.confirmAction({
        category: 'HOLDING GROUP', ico: 'crown', title: 'Gabungkan ke Holding Group',
        prompt: `Gabungkan ${eligibleHolding.length} bisnis matang ke dalam 1 Holding Group dengan biaya akta ${rp(holdingFee)}? Laba sinergi naik +15% dan valuasi melonjak.`,
        cost: 0, cta: 'Bentuk Holding',
        onConfirm: () => mergeIntoHoldingGroup(state)
      });
    });
    body.querySelectorAll('[data-biz-strat]').forEach((b) => b.addEventListener('click', () => {
      const res = setBusinessStrategy(state, b.dataset.bizStrat, b.dataset.stratId);
      ctx.showActionOutcome(res);
    }));
    body.querySelectorAll('[data-branchbiz]').forEach((b) => b.addEventListener('click', () => {
      const bz = bizList.find((x) => x.id === b.dataset.branchbiz);
      ctx.confirmAction({
        category: 'EKSPANSI CABANG', ico: 'shop', title: `Buka Cabang ${bz?.name || ''}`,
        prompt: `Buka cabang ke-${(bz?.branches || 1) + 1} dengan biaya ${rp(Number(b.dataset.cost || 0))}? Omzet bulanan naik +28% dan reputasi meningkat.`,
        cost: 0, cta: 'Buka Cabang',
        onConfirm: () => openBusinessBranch(state, b.dataset.branchbiz)
      });
    }));
    body.querySelectorAll('[data-ipobiz]').forEach((b) => b.addEventListener('click', () => {
      const bz = bizList.find((x) => x.id === b.dataset.ipobiz);
      const est = Number(b.dataset.ipoEst || 0);
      ctx.confirmAction({
        category: 'IPO BURSA IDX', ico: 'chart', title: `Ajukan IPO: ${bz?.name || ''}`,
        prompt: `Lepas 25% saham ke publik untuk dana segar estimasi ${rp(est)}! Sisa 75% saham perusahaanmu akan muncul langsung di portofolio Bursa IDX.`,
        cost: 0, cta: 'Resmikan IPO (25%)',
        onConfirm: () => launchBusinessIpo(state, b.dataset.ipobiz, 25)
      });
    }));
    body.querySelectorAll('[data-view-ipo]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({ type: 'investments_modal', _invTab: 'saham', _selStock: b.dataset.viewIpo });
    }));
    body.querySelectorAll('[data-openbiz]').forEach((b) => b.addEventListener('click', () => {
      const bz = BUSINESS_CATALOG.find((x) => x.id === b.dataset.openbiz);
      ctx.confirmAction({ category: 'WIRAUSAHA', ico: 'shop', title: bz.name, prompt: `Buka ${bz.name} (${bz.staff} karyawan) · Modal ${rp(eraCost(bz.modal, year))}.`, cost: 0, cta: 'Buka Usaha', onConfirm: () => openBusiness(state, bz.id) });
    }));
    body.querySelectorAll('[data-wdbiz]').forEach((b) => b.addEventListener('click', () => {
      const res = withdrawBusinessDividend(state, b.dataset.wdbiz);
      ctx.showActionOutcome(res);
    }));
    body.querySelectorAll('[data-injbiz]').forEach((b) => b.addEventListener('click', () => {
      ctx.confirmAction({ category: 'WIRAUSAHA', ico: 'chart', title: 'Tambah Modal', prompt: `Suntikkan modal ${rp(eraCost(5000000, year))}?`, cost: 0, cta: 'Tambah Modal', onConfirm: () => injectBusinessCapital(state, b.dataset.injbiz) });
    }));
    body.querySelectorAll('[data-clsbiz]').forEach((b) => b.addEventListener('click', () => {
      ctx.confirmAction({ category: 'WIRAUSAHA', ribbonTone: 'red', ico: 'door', title: 'Tutup Usaha', prompt: 'Tutup usaha ini dan cairkan sisa saldonya?', cost: 0, cta: 'Tutup Usaha', onConfirm: () => closeBusiness(state, b.dataset.clsbiz) });
    }));
  }
}

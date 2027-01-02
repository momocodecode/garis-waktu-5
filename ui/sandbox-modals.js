// =====================================================================
// SPRINT 6: DASHBOARD 2x2 SANDBOX MODALS
// 1. underworld_dashboard — Dunia Bawah & Double Life (Slate / Crimson)
// 2. politics_dashboard   — Jalur Politik & Kekuasaan (Navy / Red)
// 3. keraton_dashboard    — Dashboard Keraton / Ningrat (Classic Gold)
// 4. elite_dashboard      — Lingkar Elite / High Society (Purple / Gold)
// =====================================================================

import { eraCost, rp } from '../data/eras.js?v=v45';
import { currentYear, isInPrison } from '../engine/rules.js?v=v45';
import { getFinanceSnapshot } from '../engine/finance-engine.js?v=v45';
import { isDoxxedActive } from '../engine/wni-adult-engine.js?v=v45';
import {
  UNDERWORLD_BRANCHES, UNDERWORLD_ACTIONS, UNDERWORLD_RISK_MODES, UNDERWORLD_MAX_OPS_PER_YEAR,
  ensureUnderworldState, estimateUnderworldOpOdds, runUnderworldAction, hasDoubleLifeCover,
  KERATON_ACTIONS, KERATON_MAX_ACTS_PER_YEAR, ensureKeratonState, runKeratonAction,
  ELITE_ACTIONS, ELITE_MAX_ACTS_PER_YEAR, ELITE_PHILANTHROPY_RIBBON_THRESHOLD,
  isHighSocietyUnlocked, ensureEliteState, getEliteActionCost, runEliteAction,
  FAME_ACTIONS, FAME_MAX_ACTS_PER_YEAR, isFameUnlocked, ensureFameState, getFameActionCost, runFameAction
} from '../engine/underworld-engine.js?v=v45';
import {
  POLITICS_ACTIONS, POLITICS_MAX_ACTS_PER_YEAR,
  ensurePoliticsState, estimatePoliticsOttChance, runPoliticsAction
} from '../engine/career-assets-engine.js?v=v45';
import { esc } from './ui-config.js?v=v45';
import { playClick, playGood, playBad } from './sound-engine.js?v=v45';

function safePlay(fn) {
  try { fn(); } catch { /* ignore */ }
}

function pctBarTone(val, invert = false) {
  if (invert) {
    if (val >= 70) return 'danger';
    if (val >= 40) return 'warn';
    return 'good';
  }
  if (val >= 70) return 'good';
  if (val >= 40) return 'warn';
  return 'danger';
}

function renderProgressBar(label, value, subRight = '', invert = false) {
  const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const tone = pctBarTone(v, invert);
  return `
    <div class="sb-bar-wrap">
      <div class="sb-bar-head">
        <span>${esc(label)}</span>
        <strong>${subRight ? esc(subRight) : `${v}%`}</strong>
      </div>
      <div class="sb-bar-track">
        <div class="sb-bar-fill is-${tone}" style="width:${v}%;"></div>
      </div>
    </div>
  `;
}

// =====================================================================
// 1. DUNIA BAWAH & DOUBLE LIFE
// =====================================================================

function renderUnderworldDashboard(root, modal, state, ctx, { closeTemp, goBack }) {
  const uw = ensureUnderworldState(state);
  const age = state.char?.age || 0;
  const imprisoned = isInPrison(state);
  const activeBranch = modal._branch || uw.activeBranch || 'jalanan';
  const activeRisk = modal._risk || uw.lastRiskMode || 'seimbang';
  const doubleCover = hasDoubleLifeCover(state);
  const leftOps = Math.max(0, UNDERWORLD_MAX_OPS_PER_YEAR - uw.opsThisYear);
  const branchActions = UNDERWORLD_ACTIONS.filter((a) => a.branch === activeBranch);

  root.innerHTML = `
    <div class="modal-backdrop" id="sb-uw-bd">
      <div class="modal-box sb-card theme-underworld">
        <div class="modal-head sb-head">
          <div class="modal-title">🕶️ Dunia Bawah${doubleCover ? ' · Double Life' : ''}</div>
          <div class="modal-head-actions">
            ${modal._backModal ? '<button class="btn-sec" id="sb-back">Kembali</button>' : ''}
            <button class="btn-sec" id="sb-close">Tutup</button>
          </div>
        </div>
        <div class="modal-scroll sb-scroll">
          ${doubleCover ? `
            <div class="sb-banner is-accent">
              <strong>🎭 Mode Double Life Aktif:</strong> Kamu memegang ${state.career?.jobId ? esc(state.career.title || 'pekerjaan resmi') : 'bisnis resmi'}. Jalur <strong>Mafia Proyek</strong> memberi hasil +35%, namun jika tertangkap kehidupan gandamu langsung terbongkar!
            </div>
          ` : ''}

          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Peringkat</div>
              <div class="sb-kpi-v">${esc(uw.rankLabel)}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Koneksi</div>
              <div class="sb-kpi-v">${uw.connections}/100</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Wilayah</div>
              <div class="sb-kpi-v">${uw.territory} Sektor</div>
            </div>
            <div class="sb-kpi ${uw.heat >= 70 ? 'is-alert' : ''}">
              <div class="sb-kpi-k">Radar Polisi/KPK</div>
              <div class="sb-kpi-v">${uw.heat}%</div>
            </div>
          </div>

          ${renderProgressBar('Reputasi Gelap', uw.darkRep, `${uw.darkRep}/100 · Sisa Kuota ${leftOps}/${UNDERWORLD_MAX_OPS_PER_YEAR}`)}
          ${renderProgressBar('Radar Polisi / KPK (Heat)', uw.heat, uw.heat >= 80 ? `${uw.heat}% (SIAGA GEREBEK!)` : `${uw.heat}%`, true)}

          <div class="sb-branch-tabs">
            ${UNDERWORLD_BRANCHES.map((b) => `
              <button type="button" class="sb-tab-btn ${activeBranch === b.id ? 'active' : ''}" data-uw-branch="${b.id}">
                ${esc(b.label)}
              </button>
            `).join('')}
          </div>

          ${activeBranch !== 'cuci' ? `
            <div class="sb-stance-box">
              <div class="sb-stance-title">Taktik Risiko Terukur</div>
              <div class="sb-stance-row">
                ${UNDERWORLD_RISK_MODES.map((m) => `
                  <button type="button" class="sb-stance-btn ${activeRisk === m.id ? 'active' : ''}" data-uw-risk="${m.id}">
                    ${esc(m.label)}
                  </button>
                `).join('')}
              </div>
              <div class="sb-stance-desc">
                ${esc((UNDERWORLD_RISK_MODES.find((m) => m.id === activeRisk) || UNDERWORLD_RISK_MODES[1]).shortDesc)}
              </div>
            </div>
          ` : ''}

          <div class="sb-action-list">
            ${branchActions.map((act) => {
              const odds = estimateUnderworldOpOdds(state, act.id, activeRisk);
              const ageLocked = age < act.minAge;
              const rankLocked = (act.minRank || 0) > uw.rankIdx;
              const heatZeroLock = Boolean(act.isCleanup && uw.heat <= 0);
              const disabled = imprisoned || leftOps <= 0 || ageLocked || rankLocked || heatZeroLock;
              let lockReason = '';
              if (imprisoned) lockReason = 'Di Lapas';
              else if (ageLocked) lockReason = `Min ${act.minAge} th`;
              else if (rankLocked) lockReason = 'Butuh Peringkat Lebih Tinggi';
              else if (heatZeroLock) lockReason = 'Heat sudah 0%';
              else if (leftOps <= 0) lockReason = 'Kuota habis';

              const metaLine = act.isCleanup
                ? `Biaya ${rp(odds.cost)}${odds.hasBizDiscount ? ' (Diskon Bisnis)' : ''} · Turunkan Heat -${odds.heatReduction}%`
                : `Sukses ${odds.successPct}% · Risiko Ciduk ${odds.caughtPct}% · Est. ${rp(odds.estLoot)} · +${odds.heatGain}% Heat`;

              return `
                <button type="button" class="sb-action-btn ${disabled ? 'locked' : ''}" data-uw-act="${act.id}" ${disabled ? 'disabled' : ''}>
                  <div class="sb-action-top">
                    <span class="sb-action-title">${esc(act.label)}</span>
                    ${lockReason ? `<span class="sb-badge">${esc(lockReason)}</span>` : `<span class="sb-badge is-live">${act.isCleanup ? 'Dinginkan' : 'Jalankan'}</span>`}
                  </div>
                  <div class="sb-action-desc">${esc(act.desc)}</div>
                  <div class="sb-action-meta">${esc(metaLine)}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#sb-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sb-back')?.addEventListener('click', goBack);
  root.querySelectorAll('[data-uw-branch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      safePlay(playClick);
      modal._branch = btn.dataset.uwBranch;
      uw.activeBranch = modal._branch;
      ctx.openModal(modal);
    });
  });
  root.querySelectorAll('[data-uw-risk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      safePlay(playClick);
      modal._risk = btn.dataset.uwRisk;
      uw.lastRiskMode = modal._risk;
      ctx.openModal(modal);
    });
  });
  root.querySelectorAll('[data-uw-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = runUnderworldAction(state, btn.dataset.uwAct, { riskMode: activeRisk });
      if (res?.ok && !res.caught) safePlay(playGood);
      else safePlay(playBad);
      if (res?.ok) {
        if (!res.caught) res._backModal = { type: 'underworld_dashboard', _branch: activeBranch, _risk: activeRisk };
        ctx.save();
        ctx.showActionOutcome(res);
      } else if (res?.msg) {
        ctx.toast(res.msg);
      }
    });
  });
}

// =====================================================================
// 2. JALUR POLITIK & KEKUASAAN
// =====================================================================

function renderPoliticsDashboard(root, modal, state, ctx, { closeTemp, goBack }) {
  const p = ensurePoliticsState(state);
  const year = currentYear(state);
  const doxxed = isDoxxedActive(state);
  const imprisoned = isInPrison(state);
  const leftActs = Math.max(0, POLITICS_MAX_ACTS_PER_YEAR - p.actsThisYear);
  const ottChanceNow = estimatePoliticsOttChance(state);
  const politicalPower = Math.round((p.electability + p.partySupport) / 2);

  root.innerHTML = `
    <div class="modal-backdrop" id="sb-pol-bd">
      <div class="modal-box sb-card theme-politics">
        <div class="modal-head sb-head">
          <div class="modal-title">🏛️ Dashboard Politik &amp; Kekuasaan</div>
          <div class="modal-head-actions">
            ${modal._backModal ? '<button class="btn-sec" id="sb-back">Kembali</button>' : ''}
            <button class="btn-sec" id="sb-close">Tutup</button>
          </div>
        </div>
        <div class="modal-scroll sb-scroll">
          ${doxxed ? `
            <div class="sb-banner is-danger">
              <strong>🔥 Krisis Twt Aktif!</strong> Warganet sedang men-doxxing dan merujak namamu. Gunakan <strong>Hadapi Serangan Netizen di Twt</strong> sebelum elektabilitas terus anjlok!
            </div>
          ` : ''}

          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Jabatan</div>
              <div class="sb-kpi-v sb-kpi-sm">${esc(state.career?.title || 'Pejabat Publik')}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Elektabilitas</div>
              <div class="sb-kpi-v">${p.electability}%</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Dukungan Partai</div>
              <div class="sb-kpi-v">${p.partySupport}%</div>
            </div>
            <div class="sb-kpi ${p.ottRisk >= 60 ? 'is-alert' : ''}">
              <div class="sb-kpi-k">Risiko OTT KPK</div>
              <div class="sb-kpi-v">${p.ottRisk}%</div>
            </div>
          </div>

          ${renderProgressBar('Modal Politik & Kepercayaan Publik', politicalPower, `${politicalPower}% · Sisa Agenda ${leftActs}/${POLITICS_MAX_ACTS_PER_YEAR}`)}
          ${renderProgressBar('Radar OTT KPK', p.ottRisk, p.ottRisk >= 75 ? `${p.ottRisk}% (RAWAN OTT!)` : `${p.ottRisk}%`, true)}

          <div class="sb-action-list">
            ${POLITICS_ACTIONS.map((act) => {
              const cost = act.baseCost > 0 ? eraCost(act.baseCost, year) : 0;
              const disabled = imprisoned || leftActs <= 0 || !state.career?.isPolitik;
              let meta = cost > 0 ? `Biaya operasional ${rp(cost)}` : 'Tanpa biaya kas';
              if (act.id === 'lobi_anggaran') {
                meta = `Peluang OTT KPK saat ini: ~${ottChanceNow}% · Dana besar`;
              } else if (act.id === 'hadapi_netizen' && doxxed) {
                meta = `Status Doxxing AKTIF · Biaya tim krisis ${rp(cost)}`;
              }
              return `
                <button type="button" class="sb-action-btn ${act.highRisk ? 'is-risk' : ''} ${disabled ? 'locked' : ''}" data-pol-act="${act.id}" ${disabled ? 'disabled' : ''}>
                  <div class="sb-action-top">
                    <span class="sb-action-title">${esc(act.label)}</span>
                    <span class="sb-badge ${act.highRisk ? 'is-warn' : 'is-live'}">${disabled ? 'Terkunci' : (act.highRisk ? `OTT ~${ottChanceNow}%` : 'Jalankan')}</span>
                  </div>
                  <div class="sb-action-desc">${esc(act.desc)}</div>
                  <div class="sb-action-meta">${esc(meta)}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#sb-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sb-back')?.addEventListener('click', goBack);
  root.querySelectorAll('[data-pol-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = runPoliticsAction(state, btn.dataset.polAct);
      if (res?.ok && !res.caughtOtt) safePlay(playGood);
      else safePlay(playBad);
      if (res?.ok) {
        if (!res.caughtOtt && state.career?.isPolitik) {
          res._backModal = { type: 'politics_dashboard' };
        }
        ctx.save();
        ctx.showActionOutcome(res);
      } else if (res?.msg) {
        ctx.toast(res.msg);
      }
    });
  });
}

// =====================================================================
// 3. DASHBOARD KERATON / NINGRAT
// =====================================================================

function renderKeratonDashboard(root, modal, state, ctx, { closeTemp, goBack }) {
  const k = ensureKeratonState(state);
  const year = currentYear(state);
  const age = state.char?.age || 0;
  const imprisoned = isInPrison(state);
  const leftActs = Math.max(0, KERATON_MAX_ACTS_PER_YEAR - k.actsThisYear);

  root.innerHTML = `
    <div class="modal-backdrop" id="sb-ker-bd">
      <div class="modal-box sb-card theme-keraton">
        <div class="modal-head sb-head">
          <div class="modal-title">👑 Dashboard Keraton &amp; Trah Ningrat</div>
          <div class="modal-head-actions">
            ${modal._backModal ? '<button class="btn-sec" id="sb-back">Kembali</button>' : ''}
            <button class="btn-sec" id="sb-close">Tutup</button>
          </div>
        </div>
        <div class="modal-scroll sb-scroll">
          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Gelar Adat</div>
              <div class="sb-kpi-v sb-kpi-sm">${esc(k.title)}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Tunjangan Adat/Th</div>
              <div class="sb-kpi-v sb-kpi-sm">${rp(k.allowance)}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Pengaruh</div>
              <div class="sb-kpi-v">${k.influence}/100</div>
            </div>
            <div class="sb-kpi ${k.privacy < 35 ? 'is-alert' : ''}">
              <div class="sb-kpi-k">Privasi</div>
              <div class="sb-kpi-v">${k.privacy}%</div>
            </div>
          </div>

          ${renderProgressBar('Wibawa Adat', k.wibawa, `${k.wibawa}% · Sisa Agenda ${leftActs}/${KERATON_MAX_ACTS_PER_YEAR}`)}
          ${renderProgressBar('Simpati Rakyat', k.simpati, `${k.simpati}%`)}

          <div class="sb-action-list">
            ${KERATON_ACTIONS.map((act) => {
              const cost = act.baseCost > 0 ? eraCost(act.baseCost, year) : 0;
              const ageLocked = age < act.minAge;
              const quotaLocked = act.id !== 'lepas_gelar' && leftActs <= 0;
              const disabled = imprisoned || !state.char?.isRoyal || ageLocked || quotaLocked;
              let titleText = act.label;
              let metaText = cost > 0 ? `Biaya sosial ${rp(cost)}` : 'Agenda protokol istana';
              if (act.id === 'skandal') {
                titleText = k.privacy < 50 ? 'Tutup Akses Media & Pulihkan Privasi' : 'Konferensi Pers & Sorotan Istana';
                metaText = k.privacy < 50 ? 'Privasi rendah: perketat protokol (+20% Privasi)' : 'Privasi tinggi: sorotan pers (berisiko skandal)';
              }
              return `
                <button type="button" class="sb-action-btn ${act.danger ? 'is-risk' : ''} ${disabled ? 'locked' : ''}" data-ker-act="${act.id}" ${disabled ? 'disabled' : ''}>
                  <div class="sb-action-top">
                    <span class="sb-action-title">${esc(titleText)}</span>
                    <span class="sb-badge ${act.danger ? 'is-warn' : 'is-live'}">${ageLocked ? `Min ${act.minAge} th` : quotaLocked ? 'Kuota habis' : (act.danger ? 'Permanen' : 'Jalankan')}</span>
                  </div>
                  <div class="sb-action-desc">${esc(act.desc)}</div>
                  <div class="sb-action-meta">${esc(metaText)}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#sb-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sb-back')?.addEventListener('click', goBack);
  root.querySelectorAll('[data-ker-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.kerAct;
      const res = runKeratonAction(state, id);
      if (res?.ok) {
        safePlay(playGood);
        if (id !== 'lepas_gelar' && state.char?.isRoyal) {
          res._backModal = { type: 'keraton_dashboard' };
        }
        ctx.save();
        ctx.showActionOutcome(res);
      } else {
        safePlay(playBad);
        if (res?.msg) ctx.toast(res.msg);
      }
    });
  });
}

// =====================================================================
// 4. LINGKAR ELITE / HIGH SOCIETY (MONEY SINK SULTAN & MILIARDER)
// =====================================================================

function renderEliteDashboard(root, modal, state, ctx, { closeTemp, goBack }) {
  const el = ensureEliteState(state);
  const unlocked = isHighSocietyUnlocked(state);
  const net = getFinanceSnapshot(state).netWorth || 0;
  const imprisoned = isInPrison(state);
  const leftActs = Math.max(0, ELITE_MAX_ACTS_PER_YEAR - el.actsThisYear);
  const philPct = Math.min(100, Math.round((el.totalPhilanthropy / ELITE_PHILANTHROPY_RIBBON_THRESHOLD) * 100));

  root.innerHTML = `
    <div class="modal-backdrop" id="sb-el-bd">
      <div class="modal-box sb-card theme-elite">
        <div class="modal-head sb-head">
          <div class="modal-title">💎 Lingkar Elite &amp; High Society</div>
          <div class="modal-head-actions">
            ${modal._backModal ? '<button class="btn-sec" id="sb-back">Kembali</button>' : ''}
            <button class="btn-sec" id="sb-close">Tutup</button>
          </div>
        </div>
        <div class="modal-scroll sb-scroll">
          ${!unlocked ? `
            <div class="sb-banner is-danger">
              <strong>Akses Terbatas:</strong> Lingkar Elite terbuka saat Net Worth &ge; Rp 5 Miliar, Ketenaran &ge; 65, Strata Konglomerat, atau Trah Keraton (usia 18+).
            </div>
          ` : ''}

          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Net Worth</div>
              <div class="sb-kpi-v sb-kpi-sm">${rp(net)}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Koneksi Elite</div>
              <div class="sb-kpi-v">${el.connections}/100</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Acara VIP</div>
              <div class="sb-kpi-v">${el.vipEvents}×</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Total Filantropi</div>
              <div class="sb-kpi-v sb-kpi-sm">${rp(el.totalPhilanthropy)}</div>
            </div>
          </div>

          ${renderProgressBar('Pengaruh Sosial Elite', el.socialInfluence, `${el.socialInfluence}% · Sisa Agenda ${leftActs}/${ELITE_MAX_ACTS_PER_YEAR}`)}
          ${renderProgressBar(
            'Warisan Gelar "Filantropis Nusantara"',
            philPct,
            philPct >= 100 ? 'TERCAPAI!' : `${rp(el.totalPhilanthropy)} / Rp 1 M`
          )}

          <div class="sb-action-list">
            ${ELITE_ACTIONS.map((act) => {
              const cost = getEliteActionCost(state, act.id);
              const disabled = !unlocked || imprisoned || leftActs <= 0;
              return `
                <button type="button" class="sb-action-btn ${disabled ? 'locked' : ''}" data-el-act="${act.id}" ${disabled ? 'disabled' : ''}>
                  <div class="sb-action-top">
                    <span class="sb-action-title">${esc(act.label)}</span>
                    <span class="sb-badge is-live">${rp(cost)}</span>
                  </div>
                  <div class="sb-action-desc">${esc(act.desc)}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#sb-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sb-back')?.addEventListener('click', goBack);
  root.querySelectorAll('[data-el-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = runEliteAction(state, btn.dataset.elAct);
      if (res?.ok) {
        safePlay(playGood);
        res._backModal = { type: 'elite_dashboard' };
        ctx.save();
        ctx.showActionOutcome(res);
      } else {
        safePlay(playBad);
        if (res?.msg) ctx.toast(res.msg);
      }
    });
  });
}

// =====================================================================
// 5. DASHBOARD KETENARAN / FAME 2x2 (GOLD / MAGENTA)
// =====================================================================

function formatFollowersCompact(n) {
  const num = Math.max(0, Math.round(Number(n) || 0));
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace('.', ',')} rb`;
  return String(num);
}

function renderFameDashboard(root, modal, state, ctx, { closeTemp, goBack }) {
  const f = ensureFameState(state);
  const unlocked = isFameUnlocked(state);
  const doxxed = isDoxxedActive(state);
  const imprisoned = isInPrison(state);
  const leftActs = Math.max(0, FAME_MAX_ACTS_PER_YEAR - f.actsThisYear);
  const imageAlert = doxxed || f.imageStatus === 'Skandal';

  const visibleActions = FAME_ACTIONS.filter((act) => {
    if (act.scandalOnly) return doxxed || f.imageStatus !== 'Positif';
    return true;
  });

  root.innerHTML = `
    <div class="modal-backdrop" id="sb-fame-bd">
      <div class="modal-box sb-card theme-fame">
        <div class="modal-head sb-head">
          <div class="modal-title">🌟 Dashboard Ketenaran &amp; Sorotan</div>
          <div class="modal-head-actions">
            ${modal._backModal ? '<button class="btn-sec" id="sb-back">Kembali</button>' : ''}
            <button class="btn-sec" id="sb-close">Tutup</button>
          </div>
        </div>
        <div class="modal-scroll sb-scroll">
          ${!unlocked ? `
            <div class="sb-banner is-danger">
              <strong>Belum Terbuka:</strong> Ketenaran terbuka mulai usia 16+ saat Skor Ketenaran &ge; 20 atau Total Follower Medsos &ge; 10.000.
            </div>
          ` : ''}

          ${doxxed ? `
            <div class="sb-banner is-danger">
              <strong>🔥 Skandal &amp; Doxxing Aktif!</strong> Citra publikmu sedang disorot tajam dan nilai iklan terpotong. Segera gelar <strong>Konferensi Pers Klarifikasi</strong>!
            </div>
          ` : f.personalBrand?.active ? `
            <div class="sb-banner is-accent">
              <strong>✨ Brand Pribadi Aktif:</strong> ${esc(f.personalBrand.name)} (Lv ${f.personalBrand.level}) mengalirkan royalti tahunan otomatis setiap tutup tahun.
            </div>
          ` : ''}

          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-k">Skor &amp; Tier Fame</div>
              <div class="sb-kpi-v">${f.score}/100</div>
              <div class="sb-kpi-sub">${esc(f.tierLabel)}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Total Follower Medsos</div>
              <div class="sb-kpi-v">${esc(formatFollowersCompact(f.totalFollowers))}</div>
              <div class="sb-kpi-sub">Twt + IG + TikTok</div>
            </div>
            <div class="sb-kpi ${imageAlert ? 'is-alert' : ''}">
              <div class="sb-kpi-k">Citra Publik</div>
              <div class="sb-kpi-v sb-kpi-sm">${esc(f.imageStatus)}</div>
              <div class="sb-kpi-sub">${doxxed ? 'Doxxing Aktif' : 'Pantauan Media'}</div>
            </div>
            <div class="sb-kpi">
              <div class="sb-kpi-k">Total Pendapatan Fame</div>
              <div class="sb-kpi-v sb-kpi-sm">${rp(f.totalEarned)}</div>
              <div class="sb-kpi-sub">${f.booksPublished > 0 ? `${f.booksPublished} Buku Terbit` : 'Honor & Royalti'}</div>
            </div>
          </div>

          ${renderProgressBar('Popularitas & Sorotan Publik', f.score, `${f.tierLabel} · Sisa Agenda ${leftActs}/${FAME_MAX_ACTS_PER_YEAR}`)}

          <div class="sb-action-list">
            ${visibleActions.map((act) => {
              const cost = getFameActionCost(state, act.id);
              const disabled = !unlocked || imprisoned || leftActs <= 0;
              let titleText = act.label;
              if (act.id === 'fame_personal_brand' && f.personalBrand?.active) {
                titleText = `Ekspansi Brand Pribadi (${f.personalBrand.name} · Lv ${f.personalBrand.level + 1})`;
              }
              let badgeText = 'Jalankan';
              if (imprisoned) badgeText = 'Di Lapas';
              else if (!unlocked) badgeText = 'Terkunci';
              else if (leftActs <= 0) badgeText = 'Kuota habis';
              else if (cost > 0) badgeText = rp(cost);
              else if (act.id === 'fame_clarify') badgeText = 'Redam Krisis';

              const metaLine = act.id === 'fame_personal_brand'
                ? `Modal ${rp(cost)} (tunai/bank) · Royalti tahunan & +Follower`
                : act.id === 'fame_clarify'
                  ? 'Peluang sukses dipengaruhi Karisma & Kecerdasan'
                  : 'Honor masuk rekening & naikkan skor Ketenaran';

              return `
                <button type="button" class="sb-action-btn ${act.scandalOnly ? 'is-risk' : ''} ${disabled ? 'locked' : ''}" data-fame-act="${act.id}" ${disabled ? 'disabled' : ''}>
                  <div class="sb-action-top">
                    <span class="sb-action-title">${esc(titleText)}</span>
                    <span class="sb-badge ${act.scandalOnly ? 'is-warn' : 'is-live'}">${esc(badgeText)}</span>
                  </div>
                  <div class="sb-action-desc">${esc(act.desc)}</div>
                  <div class="sb-action-meta">${esc(metaLine)}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  root.querySelector('#sb-close')?.addEventListener('click', closeTemp);
  root.querySelector('#sb-back')?.addEventListener('click', goBack);
  root.querySelector('#sb-fame-bd')?.addEventListener('click', (e) => { if (e.target.id === 'sb-fame-bd') closeTemp(); });
  root.querySelectorAll('[data-fame-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = runFameAction(state, btn.dataset.fameAct);
      if (res?.ok) {
        safePlay(playGood);
        res._backModal = { type: 'fame_dashboard' };
        ctx.save();
        ctx.showActionOutcome(res);
      } else {
        safePlay(playBad);
        if (res?.msg) ctx.toast(res.msg);
      }
    });
  });
}

// =====================================================================
// ROUTER UTAMA MODAL SANDBOX SPRINT 6 & AKT-3
// =====================================================================

export function renderSandboxModal(root, modal, state, ctx, helpers) {
  if (!modal) return false;
  if (modal.type === 'underworld_dashboard') {
    renderUnderworldDashboard(root, modal, state, ctx, helpers);
    return true;
  }
  if (modal.type === 'politics_dashboard') {
    renderPoliticsDashboard(root, modal, state, ctx, helpers);
    return true;
  }
  if (modal.type === 'keraton_dashboard') {
    renderKeratonDashboard(root, modal, state, ctx, helpers);
    return true;
  }
  if (modal.type === 'elite_dashboard') {
    renderEliteDashboard(root, modal, state, ctx, helpers);
    return true;
  }
  if (modal.type === 'fame_dashboard') {
    renderFameDashboard(root, modal, state, ctx, helpers);
    return true;
  }
  return false;
}

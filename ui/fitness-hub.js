// Hub Kebugaran Mandiri (Tahap 1 — Batch 1A + Batch 1B)
// Tata letak mobile-first 390px: 4 Sub-tab (Kekuatan, Ketahanan, Klub, Toko) + tombol Ringkasan di header.
// Bebas karakter garis miring (/), bebas simbol &, bebas emoji, dan konsisten Mode Modern Abadi (Umur).

import { rp } from '../data/eras.js?v=v45';
import {
  AUTO_ROUTINE_FOCUSES,
  BUILD_STAGES,
  FITNESS_CONSTANTS,
  GYM_MEMBERSHIP_TIERS,
  getBuildStageMeta,
  getFitnessExerciseById,
  getFitnessLocationById,
  getGymTierMeta
} from '../data/fitness-data.js?v=v45';
import {
  CLUB_RANK_TIERS,
  FITNESS_B1B_CONSTANTS,
  HOME_EQUIPMENT_CATALOG,
  OUTDOOR_ACTIVITIES,
  SPORTS_CLUB_CATALOG,
  getOutdoorActivityById
} from '../data/fitness-shop-clubs-data.js?v=v45';
import {
  askParentForEquipment,
  buyHomeEquipment,
  canAffordCoach,
  cancelGymMembership,
  completeFitnessSession,
  completeOutdoorSession,
  computeBuildFromStats,
  computeExerciseTargetValue,
  ensureFitnessState,
  evaluateAskParentChance,
  getAvailableFitnessExercises,
  getAvailableLoadLevelsForExercise,
  getAvailableLocations,
  getClubSnapshot,
  getCoachSessionCost,
  getEquipmentPrice,
  getFitnessAccessContext,
  getFuelRefillCost,
  getGymTierCost,
  getHomeEquipmentBonuses,
  getParentAskStatus,
  getRemainingClubQuota,
  getRemainingFitnessQuotas,
  getRemainingOutdoorQuota,
  hasHomeEquipment,
  joinFitnessClub,
  leaveFitnessClub,
  refillFitnessFuel,
  setAutoFitnessRoutine,
  subscribeGymMembership,
  trainFitnessClub
} from '../engine/fitness-engine.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { esc } from './ui-config.js?v=v45';
import { playClick, playGood, playBad } from './sound-engine.js?v=v45';
import { mountFitnessMiniGame, stopFitnessLoops as stopMiniGameLoops } from './fitness-minigames.js?v=v45';
import { mountFitnessRunnerGame, stopRunnerLoop } from './fitness-runner-game.js?v=v45';

export function stopFitnessLoops() {
  stopMiniGameLoops();
  stopRunnerLoop();
}

function fitSvg(key, size = 16) {
  const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (key) {
    case 'dumbbell':
      return `<svg ${s}><path d="M4.5 9.5v5M7 7.5v9M17 7.5v9M19.5 9.5v5M7 12h10"/></svg>`;
    case 'pulse':
      return `<svg ${s}><polyline points="3 12 7 12 10 5 14 19 17 12 21 12"/></svg>`;
    case 'shield':
      return `<svg ${s}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z"/></svg>`;
    case 'fuel':
      return `<svg ${s}><path d="M12 3c3.5 4.2 6 7 6 10.5a6 6 0 1 1-12 0C6 10 8.5 7.2 12 3Z"/></svg>`;
    case 'trophy':
      return `<svg ${s}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>`;
    case 'auto':
      return `<svg ${s}><path d="M21 12a9 9 0 0 1-15.4 6.3"/><path d="M3 12a9 9 0 0 1 15.4-6.3"/><polyline points="16 5 19 5.5 18.5 8.5"/><polyline points="8 19 5 18.5 5.5 15.5"/></svg>`;
    case 'bag':
      return `<svg ${s}><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`;
    case 'flag':
      return `<svg ${s}><path d="M5 21V4"/><path d="M5 5h12l-2 4 2 4H5"/></svg>`;
    case 'run':
      return `<svg ${s}><circle cx="15" cy="5" r="2"/><path d="M9 19l2-5 3-2 2 3 3 1"/><path d="M10 11l3-2 3 2"/></svg>`;
    default:
      return `<svg ${s}><circle cx="12" cy="12" r="8"/></svg>`;
  }
}

function makeSessionToken(prefix = 'fit') {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function renderResultViewHtml(res) {
  const d = res.deltas || {};
  const badges = [];
  if (d.strength > 0) badges.push(`<span class="fit-delta-chip good">Kekuatan +${d.strength}</span>`);
  if (d.endurance > 0) badges.push(`<span class="fit-delta-chip good">Ketahanan +${d.endurance}</span>`);
  if (d.kesehatan > 0) badges.push(`<span class="fit-delta-chip good">Kesehatan +${d.kesehatan}</span>`);
  if (d.kebahagiaan > 0) badges.push(`<span class="fit-delta-chip good">Kebahagiaan +${d.kebahagiaan}</span>`);
  if (d.penampilan > 0) badges.push(`<span class="fit-delta-chip good">Penampilan +${d.penampilan}</span>`);
  if (d.atletisme > 0) badges.push(`<span class="fit-delta-chip good">Atletisme +${d.atletisme}</span>`);
  if (d.disiplin > 0) badges.push(`<span class="fit-delta-chip good">Disiplin +${d.disiplin}</span>`);
  if (d.stres < 0) badges.push(`<span class="fit-delta-chip good">Stres ${d.stres}</span>`);

  if (res.isOutdoor) {
    return `
      <div class="fit-result-card">
        <div class="fit-result-head">
          <span class="fit-result-ico">${fitSvg(res.isNewStreakRecord || res.isNewDistanceRecord ? 'trophy' : 'run', 18)}</span>
          <div>
            <div class="fit-result-title">Sesi Selesai · ${esc(res.activity.name)}</div>
            <div class="fit-result-sub">${res.mode === 'skip' ? 'Langsung Selesai' : `Skor ${res.score} · Streak ${res.bestStreak}`}</div>
          </div>
        </div>
        <div class="fit-result-metric">
          <span class="fit-result-val">${res.distanceMeters} m</span>
          ${res.isNewDistanceRecord ? '<span class="fit-badge good">Rekor Jarak</span>' : '<span class="fit-badge">Tercatat</span>'}
        </div>
        ${res.coinReward > 0 ? `<div class="fit-banner-good">Menemukan uang receh di jalan sebesar ${rp(res.coinReward)}</div>` : ''}
        ${res.newBuildUnlocked ? `<div class="fit-banner-good">Postur meningkat menjadi ${esc(res.newBuildUnlocked.name)} (Penampilan +${d.penampilan})</div>` : ''}
        <div class="fit-delta-row">${badges.join('')}</div>
        <button class="btn-primary" id="btn-fit-result-done" style="width:100%;">Kembali ke Hub</button>
      </div>
    `;
  }

  return `
    <div class="fit-result-card">
      <div class="fit-result-head">
        <span class="fit-result-ico">${fitSvg(res.isNewRecord ? 'trophy' : 'dumbbell', 18)}</span>
        <div>
          <div class="fit-result-title">Sesi Selesai · ${esc(res.exerciseLabel)}</div>
          <div class="fit-result-sub">${esc(res.location.name)} · ${res.mode === 'skip' ? 'Ringkas' : `Skor ${res.perfScore}`}</div>
        </div>
      </div>
      <div class="fit-result-metric">
        <span class="fit-result-val">${res.resultValue} ${res.unit}</span>
        ${res.isNewRecord ? '<span class="fit-badge good">Rekor Baru</span>' : '<span class="fit-badge">Tercatat</span>'}
      </div>
      ${res.newBuildUnlocked ? `<div class="fit-banner-good">Postur meningkat menjadi ${res.newBuildUnlocked.name} (Penampilan +${d.penampilan})</div>` : ''}
      ${res.coachUsed ? `<div class="fit-muted-line">Biaya Pelatih tercatat ${rp(res.coachCost)}</div>` : ''}
      <div class="fit-delta-row">${badges.join('')}</div>
      <button class="btn-primary" id="btn-fit-result-done" style="width:100%;">Kembali ke Hub</button>
    </div>
  `;
}

function renderPrepViewHtml(state, modal, exercise, loc) {
  const access = getFitnessAccessContext(state);
  const f = ensureFitnessState(state);
  const loadLevels = getAvailableLoadLevelsForExercise(state, exercise);
  const unlockedLevels = loadLevels.filter((l) => !l.locked);

  let loadPct = modal._loadPct || 100;
  if (!unlockedLevels.some((l) => l.pct === loadPct)) {
    loadPct = 100;
    modal._loadPct = 100;
  }
  const unlockedIdx = Math.max(0, unlockedLevels.findIndex((l) => l.pct === loadPct));
  const loadMeta = unlockedLevels[unlockedIdx] || unlockedLevels[0];

  const lockedHints = loadLevels.filter((l) => l.locked).map((l) => `${l.label} (${l.lockReason})`);
  const exLabel = (access.isChild && exercise.childLabel) ? exercise.childLabel : exercise.name;
  const targetVal = computeExerciseTargetValue(state, exercise, loadMeta.pct);
  const pb = f.personalBests[exercise.id] || null;
  const coachCost = getCoachSessionCost(state);
  const coachCheck = canAffordCoach(state);
  const useCoach = Boolean(modal._useCoach && coachCheck.ok);

  return `
    <div class="fit-prep-card">
      <div class="fit-prep-head">
        <div>
          <div class="fit-prep-title">${esc(exLabel)}</div>
          <div class="fit-prep-sub">${esc(loc.name)} · ${exercise.category === 'kekuatan' ? 'Kekuatan' : 'Ketahanan'}</div>
        </div>
        <button class="btn-sec" id="btn-fit-prep-back" style="padding:5px 10px;font-size:12px;">Kembali</button>
      </div>

      <div class="fit-prep-row">
        <div>
          <div class="fit-row-title">Beban dan Intensitas</div>
          <div class="fit-row-sub">${loadMeta.label} dari target · ${loadMeta.tag} (${targetVal} ${exercise.unit})</div>
        </div>
        <div class="fit-stepper">
          <button class="fit-step-btn" id="btn-fit-load-dec" ${unlockedIdx <= 0 ? 'disabled' : ''}>−</button>
          <span class="fit-step-val">${loadMeta.label}</span>
          <button class="fit-step-btn" id="btn-fit-load-inc" ${unlockedIdx >= unlockedLevels.length - 1 ? 'disabled' : ''}>+</button>
        </div>
      </div>

      ${lockedHints.length ? `<div class="fit-muted-line">Beban terkunci: ${lockedHints.join(', ')}. Buka di tab Toko.</div>` : ''}
      ${pb ? `<div class="fit-muted-line">Rekor Pribadi: ${pb.value} ${pb.unit} · Umur ${pb.age} th</div>` : '<div class="fit-muted-line">Belum ada rekor untuk latihan ini.</div>'}

      <div class="fit-prep-row">
        <div>
          <div class="fit-row-title">Sewa Pelatih</div>
          <div class="fit-row-sub">
            ${access.inPrison
              ? 'Nonaktif di lapas'
              : !access.canHireCoach
                ? `Min ${FITNESS_CONSTANTS.COACH_MIN_AGE} th`
                : `${rp(coachCost)} · Progres 1.25x dan zona lega`}
          </div>
        </div>
        <button class="fit-toggle-btn ${useCoach ? 'active' : ''}" id="btn-fit-coach-toggle" ${!coachCheck.ok ? 'disabled' : ''}>
          ${useCoach ? 'Aktif' : 'Mati'}
        </button>
      </div>
      ${access.canHireCoach && !coachCheck.ok ? `<div class="fit-warn-line">${coachCheck.msg}</div>` : ''}

      <div class="fit-prep-actions">
        <button class="btn-primary" id="btn-fit-start-game" style="flex:1;">Mulai Latihan</button>
        <button class="btn-sec" id="btn-fit-skip-now">Lewati</button>
      </div>
      <div class="fit-muted-line">Lewati menyelesaikan sesi secara ringkas sekitar 75% dari latihan manual.</div>
    </div>
  `;
}

function renderOutdoorSectionHtml(state) {
  const access = getFitnessAccessContext(state);
  const outQuota = getRemainingOutdoorQuota(state);

  if (access.inPrison) {
    return `
      <div class="fit-card fit-outdoor-card">
        <div class="fit-card-head">
          <span class="fit-card-title">${fitSvg('run', 15)} <span>Aktivitas Luar Ruang</span></span>
          <span class="fit-badge">Terkunci</span>
        </div>
        <div class="fit-muted-line">Jalan Santai dan Lari Pagi nonaktif selama masa tahanan. Gunakan Halaman Lapas di bawah.</div>
      </div>
    `;
  }

  return `
    <div class="fit-card fit-outdoor-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('run', 15)} <span>Aktivitas Luar Ruang</span></span>
        <span class="fit-badge ${outQuota.left > 0 ? 'good' : ''}">Sisa ${outQuota.left} sesi</span>
      </div>
      <div class="fit-outdoor-grid">
        ${OUTDOOR_ACTIVITIES.map((act) => {
          const ageLocked = access.age < act.minAge;
          const disabled = ageLocked || outQuota.left <= 0;
          return `
            <button class="fit-outdoor-btn ${disabled ? 'locked' : ''}" data-fit-outdoor="${esc(act.id)}" ${disabled ? 'disabled' : ''}>
              <div class="fit-row-title">${esc(act.name)}</div>
              <div class="fit-row-sub">${ageLocked ? `Min ${act.minAge} th` : esc(act.tag)}</div>
              <div class="fit-outdoor-cta">${ageLocked ? 'Terkunci' : outQuota.left <= 0 ? 'Kuota Habis' : 'Mulai 15 dtk'}</div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderHomeEquipmentStripHtml(state, category) {
  const eq = getHomeEquipmentBonuses(state);
  const bonusPct = Math.round((eq.homeAllBonus + (category === 'kekuatan' ? eq.homeStrengthBonus : eq.homeEnduranceBonus)) * 100);
  return `
    <div class="fit-home-strip">
      <div class="fit-home-strip-top">
        <span class="fit-row-title" style="font-size:12px;">Alat Rumah Aktif (${eq.ownedItems.length} dari ${HOME_EQUIPMENT_CATALOG.length})</span>
        <button class="fit-link-btn" id="btn-fit-goto-toko">Buka Toko</button>
      </div>
      ${eq.ownedItems.length ? `
        <div class="fit-eq-badges">
          ${eq.ownedItems.map((item) => `<span class="fit-eq-badge">${esc(item.name)}</span>`).join('')}
        </div>
        ${bonusPct > 0 ? `<div class="fit-muted-line">Bonus progres Rumah aktif: +${bonusPct}%</div>` : ''}
      ` : '<div class="fit-muted-line">Belum ada alat rumah. Beli di Toko atau minta orang tua untuk membuka latihan baru.</div>'}
    </div>
  `;
}

function renderExerciseListTabHtml(state, modal, category) {
  const f = ensureFitnessState(state);
  const access = getFitnessAccessContext(state);
  const quotas = getRemainingFitnessQuotas(state);
  const locations = getAvailableLocations(state);

  let selectedLocId = modal._locId || (access.inPrison ? 'lapas' : 'taman');
  if (access.inPrison) selectedLocId = 'lapas';
  else if (!locations.some((l) => l.id === selectedLocId)) selectedLocId = 'taman';
  modal._locId = selectedLocId;

  const selectedLoc = locations.find((l) => l.id === selectedLocId) || locations[0];
  const isStrength = category === 'kekuatan';
  const quotaLeft = isStrength ? quotas.strengthLeft : quotas.enduranceLeft;
  const exercises = getAvailableFitnessExercises(state, selectedLocId, category, { includeLockedByEquipment: true });

  const locChipsHtml = locations.map((loc) => `
    <button class="fit-loc-chip ${selectedLocId === loc.id ? 'active' : ''} ${loc.locked ? 'locked' : ''}" data-fit-loc="${loc.id}">
      <span>${loc.shortName}</span>
      ${loc.locked ? `<span class="fit-lock-mini">${loc.lockReason}</span>` : ''}
    </button>
  `).join('');

  const homeStripHtml = (!access.inPrison && selectedLocId === 'rumah')
    ? renderHomeEquipmentStripHtml(state, category)
    : '';

  let bodyHtml = '';
  if (selectedLoc.locked) {
    const canSub = selectedLoc.id === 'gym' && access.canUseGym && !f.gymMembership.active;
    bodyHtml = `
      <div class="fit-empty-card">
        <div class="fit-row-title">${selectedLoc.name} Terkunci</div>
        <div class="fit-row-sub">${selectedLoc.id === 'gym' ? (access.canUseGym ? 'Aktifkan keanggotaan tahunan di Ringkasan.' : `Terbuka mulai usia ${FITNESS_CONSTANTS.GYM_MIN_AGE} th.`) : selectedLoc.desc}</div>
        ${canSub ? '<button class="btn-primary" id="btn-fit-goto-ringkasan" style="margin-top:8px;">Buka Pendaftaran Gym</button>' : ''}
      </div>
    `;
  } else if (quotaLeft <= 0) {
    bodyHtml = `
      <div class="fit-empty-card">
        <div class="fit-row-title">Kuota ${isStrength ? 'Kekuatan' : 'Ketahanan'} Habis</div>
        <div class="fit-row-sub">Sisa 0 sesi untuk umur ini. Kuota akan terisi kembali saat tambah umur.</div>
      </div>
    `;
  } else if (!exercises.length) {
    bodyHtml = `
      <div class="fit-empty-card">
        <div class="fit-row-title">Belum Ada Latihan</div>
        <div class="fit-row-sub">Pilih lokasi lain yang sesuai dengan usiamu saat ini.</div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="fit-ex-list">
        ${exercises.map((ex) => {
          if (ex.lockedByEquipment) {
            return `
              <button class="fit-ex-card locked" data-fit-goto-toko-item="${ex.requiredEquipmentId}">
                <div class="fit-ex-main">
                  <div class="fit-ex-name">${ex.displayName}</div>
                  <div class="fit-ex-sub">Butuh ${ex.requiredEquipmentName || 'Alat Rumah'}</div>
                </div>
                <div class="fit-ex-right">
                  <span class="fit-lock-mini">Toko</span>
                </div>
              </button>
            `;
          }
          const pbTxt = ex.pb
            ? `Rekor ${ex.pb.value} ${ex.pb.unit} · Umur ${ex.pb.age} th`
            : `Target awal ${ex.targetStandar} ${ex.unit}`;
          return `
            <button class="fit-ex-card" data-fit-ex="${ex.id}">
              <div class="fit-ex-main">
                <div class="fit-ex-name">${ex.displayName}</div>
                <div class="fit-ex-sub">${pbTxt}</div>
              </div>
              <div class="fit-ex-right">
                <span class="fit-start-tag">Pilih</span>
                <span class="chev">${pxIcon('chev', 12)}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  return `
    ${!isStrength ? renderOutdoorSectionHtml(state) : ''}
    <div class="fit-section-label">
      <span>${isStrength ? 'Latihan Kekuatan' : 'Latihan Ketahanan'}</span>
      <span class="fit-mini-chip">Sisa ${quotaLeft} sesi</span>
    </div>
    <div class="fit-loc-row">${locChipsHtml}</div>
    ${homeStripHtml}
    ${bodyHtml}
  `;
}

function renderClubTabHtml(state) {
  const f = ensureFitnessState(state);
  const access = getFitnessAccessContext(state);
  const clubQuota = getRemainingClubQuota(state);

  if (access.inPrison) {
    return `
      <div class="fit-empty-card">
        <div class="fit-row-title">Klub Olahraga Terkunci</div>
        <div class="fit-row-sub">Kegiatan klub tim tidak tersedia selama masa tahanan. Kemahiran cabangmu sebelumnya tetap tersimpan aman.</div>
      </div>
    `;
  }

  if (access.age < FITNESS_B1B_CONSTANTS.CLUB_MIN_AGE) {
    return `
      <div class="fit-empty-card">
        <div class="fit-row-title">Belum Terbuka</div>
        <div class="fit-row-sub">Klub Olahraga Tim terbuka mulai usia ${FITNESS_B1B_CONSTANTS.CLUB_MIN_AGE} th.</div>
      </div>
    `;
  }

  const activeSnap = f.activeClubId ? getClubSnapshot(state, f.activeClubId) : null;
  const activeHtml = activeSnap ? `
    <div class="fit-card fit-club-active-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('flag', 15)} <span>Klub Aktif · ${activeSnap.name}</span></span>
        <span class="fit-badge good">${activeSnap.rankMeta.name}</span>
      </div>
      <div class="fit-stat-head">
        <span>Kemahiran Cabang</span>
        <strong>${activeSnap.skill} dari 100</strong>
      </div>
      <div class="fit-bar-track">
        <div class="fit-bar-fill end" style="width:${activeSnap.skill}%;"></div>
      </div>
      <div class="fit-stage-strip fit-club-ranks">
        ${CLUB_RANK_TIERS.map((rt) => `
          <span class="fit-stage-dot ${rt.rank === activeSnap.rankMeta.rank ? 'current' : rt.rank < activeSnap.rankMeta.rank ? 'done' : ''}">${rt.name}</span>
        `).join('')}
      </div>
      <div class="fit-muted-line">
        ${activeSnap.regionAchieved
          ? 'Predikat Atlet Daerah sudah tercatat sebagai fondasi karier Atlet dan TNI Polri.'
          : 'Capai kemahiran 65 untuk meraih predikat Atlet Daerah (Atletisme +6 dan Prestasi).'}
      </div>
      <div class="fit-prep-actions">
        <button class="btn-primary" id="btn-fit-club-train" style="flex:1;" ${clubQuota.left <= 0 ? 'disabled' : ''}>
          ${clubQuota.left > 0 ? `Latihan Klub (Sisa ${clubQuota.left} sesi)` : 'Kuota Latihan Habis'}
        </button>
        <button class="btn-sec" id="btn-fit-club-leave">Berhenti</button>
      </div>
    </div>
  ` : `
    <div class="fit-empty-card">
      <div class="fit-row-title">Belum Tergabung di Klub</div>
      <div class="fit-row-sub">Pilih 1 cabang di bawah ini. Pindah klub tidak menghapus kemahiran cabang lama yang pernah kamu latih.</div>
    </div>
  `;

  const listHtml = SPORTS_CLUB_CATALOG.map((c) => {
    const snap = getClubSnapshot(state, c.id);
    const feeLabel = snap.lastPaidAge === access.age
      ? 'Lunas di umur ini'
      : snap.parentCanCover
        ? 'Ditanggung Orang Tua'
        : `${rp(snap.fee)} per tahun`;
    return `
      <div class="fit-club-row ${snap.active ? 'is-active' : ''}">
        <div class="fit-club-info">
          <div class="fit-club-head">
            <span class="fit-ex-name">${snap.name}</span>
            <span class="fit-badge ${snap.active ? 'good' : ''}">${snap.skill > 0 ? `${snap.rankMeta.name} (${snap.skill})` : 'Baru'}</span>
          </div>
          <div class="fit-row-sub">${snap.focusLabel} · ${feeLabel}</div>
        </div>
        ${snap.active
          ? '<span class="fit-mini-chip good">Aktif</span>'
          : `<button class="btn-sec fit-compact-btn" data-fit-join-club="${snap.id}">${f.activeClubId ? 'Pindah' : 'Gabung'}</button>`}
      </div>
    `;
  }).join('');

  return `
    ${activeHtml}
    <div class="fit-section-label">
      <span>Daftar ${SPORTS_CLUB_CATALOG.length} Cabang Olahraga</span>
      <span class="fit-mini-chip">Sisa ${clubQuota.left} sesi</span>
    </div>
    <div class="fit-club-list">${listHtml}</div>
  `;
}

function renderShopTabHtml(state) {
  const access = getFitnessAccessContext(state);
  const askStatus = getParentAskStatus(state);

  if (access.inPrison) {
    return `
      <div class="fit-empty-card">
        <div class="fit-row-title">Toko Perlengkapan Terkunci</div>
        <div class="fit-row-sub">Pembelian perlengkapan rumah tidak tersedia selama masa tahanan.</div>
      </div>
    `;
  }

  const askBanner = askStatus.eligible ? `
    <div class="fit-card fit-ask-banner">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('bag', 15)} <span>Minta Orang Tua</span></span>
        <span class="fit-badge ${askStatus.canAskNow ? 'good' : ''}">${askStatus.canAskNow ? `Sisa ${askStatus.attemptsLeft} kali` : 'Batas Tercapai'}</span>
      </div>
      <div class="fit-muted-line">
        Usia 6 sampai 17 th bisa meminta orang tua membelikan 1 alat per umur. Peluang dipengaruhi kedekatan, ekonomi keluarga, dan rapor.
      </div>
    </div>
  ` : '';

  const itemsHtml = HOME_EQUIPMENT_CATALOG.map((item) => {
    const owned = hasHomeEquipment(state, item.id);
    const price = getEquipmentPrice(state, item.id);
    const ageLocked = access.age < item.minAge;
    const askEval = (!owned && !ageLocked && askStatus.eligible)
      ? evaluateAskParentChance(state, item.id)
      : null;

    return `
      <div class="fit-shop-card ${owned ? 'owned' : ''}">
        <div class="fit-card-head">
          <div>
            <div class="fit-ex-name">${esc(item.name)}</div>
            <div class="fit-row-sub">${esc(item.tierLabel)} · Min ${item.minAge} th</div>
          </div>
          <span class="fit-badge ${owned ? 'good' : ''}">${owned ? 'Dimiliki' : rp(price)}</span>
        </div>
        <div class="fit-muted-line">${esc(item.desc)}</div>
        ${owned ? '' : ageLocked ? `
          <div class="fit-warn-line">Terbuka mulai usia ${item.minAge} th.</div>
        ` : `
          <div class="fit-shop-actions">
            <button class="btn-primary fit-compact-btn" data-fit-buy-eq="${item.id}" style="flex:1;">Beli · ${rp(price)}</button>
            ${askStatus.eligible ? `
              <button class="btn-sec fit-compact-btn" data-fit-ask-eq="${item.id}" ${!askStatus.canAskNow ? 'disabled' : ''}>
                Minta Orang Tua${askEval?.ok ? ` (${Math.round(askEval.chance * 100)}%)` : ''}
              </button>
            ` : ''}
          </div>
        `}
      </div>
    `;
  }).join('');

  return `
    ${askBanner}
    <div class="fit-shop-list">${itemsHtml}</div>
  `;
}

function renderSummaryTabHtml(state) {
  const f = ensureFitnessState(state);
  const access = getFitnessAccessContext(state);
  const build = computeBuildFromStats(f.strength, f.endurance);
  const fuelCost = getFuelRefillCost(state);
  const activeTier = f.gymMembership.active ? getGymTierMeta(f.gymMembership.tier) : null;

  const pbEntries = Object.entries(f.personalBests || {})
    .map(([exId, rec]) => {
      const ex = getFitnessExerciseById(exId);
      if (!ex || !rec) return null;
      return {
        label: ex.name,
        value: rec.value,
        unit: rec.unit,
        age: rec.age
      };
    })
    .filter(Boolean);

  return `
    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('shield', 15)} <span>Postur Tubuh</span></span>
        <span class="fit-badge good">${build.stageMeta.name}</span>
      </div>
      <div class="fit-bar-track">
        <div class="fit-bar-fill" style="width:${build.buildProgress}%;"></div>
      </div>
      <div class="fit-muted-line">
        ${build.nextStageMeta
          ? `Menuju ${build.nextStageMeta.name} (${build.buildProgress}%)`
          : 'Tingkatan postur puncak tercapai'}
      </div>
      <div class="fit-stage-strip">
        ${BUILD_STAGES.map((st) => `
          <span class="fit-stage-dot ${st.stage === f.buildStage ? 'current' : st.stage < f.buildStage ? 'done' : ''}">${st.name}</span>
        `).join('')}
      </div>
    </div>

    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('fuel', 15)} <span>Asupan Nutrisi</span></span>
        <span class="fit-badge ${f.fueled ? 'good' : ''}">${f.fueled ? 'Terpenuhi' : 'Belum Diisi'}</span>
      </div>
      <div class="fit-row-sub" style="margin-bottom:8px;">
        ${access.inPrison
          ? 'Tidak tersedia di lapas.'
          : f.fueled
            ? 'Bonus efektivitas latihan +15% aktif sepanjang umur ini.'
            : fuelCost === 0
              ? 'Gratis di rumah orang tua (+15% efektivitas).'
              : `Biaya ${rp(fuelCost)} untuk bonus efektivitas +15%.`}
      </div>
      <button class="btn-primary" id="btn-fit-fuel" style="width:100%;" ${(f.fueled || access.inPrison) ? 'disabled' : ''}>
        ${f.fueled ? 'Nutrisi Aktif' : (fuelCost === 0 ? 'Isi Nutrisi Gratis' : `Isi Nutrisi · ${rp(fuelCost)}`)}
      </button>
    </div>

    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('dumbbell', 15)} <span>Pusat Kebugaran</span></span>
        <span class="fit-badge ${activeTier ? 'good' : ''}">${activeTier ? activeTier.shortName : 'Nonaktif'}</span>
      </div>
      ${access.inPrison ? `
        <div class="fit-row-sub">Pendaftaran keanggotaan dinonaktifkan selama di lapas.</div>
      ` : !access.canUseGym ? `
        <div class="fit-row-sub">Keanggotaan Pusat Kebugaran terbuka mulai usia ${FITNESS_CONSTANTS.GYM_MIN_AGE} th.</div>
      ` : activeTier ? `
        <div class="fit-row-sub" style="margin-bottom:8px;">Aktif · ${rp(getGymTierCost(state, activeTier.id))} per tahun${access.abroad ? ` (${access.country})` : ''}</div>
        <button class="btn-sec" id="btn-fit-gym-cancel" style="width:100%;">Hentikan Keanggotaan</button>
      ` : `
        <div class="fit-tier-grid">
          ${GYM_MEMBERSHIP_TIERS.map((t) => {
            const c = getGymTierCost(state, t.id);
            return `
              <button class="fit-tier-btn" data-fit-sub-gym="${t.id}">
                <div class="fit-row-title">${t.shortName}</div>
                <div class="fit-row-sub">${rp(c)} per tahun</div>
              </button>
            `;
          }).join('')}
        </div>
      `}
    </div>

    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('auto', 15)} <span>Latihan Rutin</span></span>
        <button class="fit-toggle-btn ${f.autoRoutine.enabled ? 'active' : ''}" id="btn-fit-auto-toggle">
          ${f.autoRoutine.enabled ? 'Aktif' : 'Mati'}
        </button>
      </div>
      <div class="seg-row" style="margin-top:6px;">
        ${AUTO_ROUTINE_FOCUSES.map((fc) => `
          <button class="seg-btn ${f.autoRoutine.focus === fc.id ? 'active' : ''}" data-fit-auto-focus="${fc.id}">${fc.label}</button>
        `).join('')}
      </div>
      <div class="fit-muted-line" style="margin-top:6px;">
        Berjalan otomatis tiap ganti umur sesuai sisa kuota yang belum terpakai.
      </div>
    </div>

    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('run', 15)} <span>Rekor Luar Ruang</span></span>
        <span class="fit-badge">${f.outdoorBestDistance > 0 ? 'Tercatat' : 'Kosong'}</span>
      </div>
      <div class="fit-pb-list">
        <div class="fit-pb-row">
          <span class="fit-pb-name">Jarak Terjauh</span>
          <span class="fit-pb-val">${f.outdoorBestDistance > 0 ? `${f.outdoorBestDistance} m · Umur ${f.outdoorBestDistanceAge} th` : 'Belum ada'}</span>
        </div>
        <div class="fit-pb-row">
          <span class="fit-pb-name">Streak Terbaik</span>
          <span class="fit-pb-val">${f.outdoorBestStreak > 0 ? `${f.outdoorBestStreak} kombo · Umur ${f.outdoorBestStreakAge} th` : 'Belum ada'}</span>
        </div>
      </div>
    </div>

    <div class="fit-card">
      <div class="fit-card-head">
        <span class="fit-card-title">${fitSvg('trophy', 15)} <span>Rekor Pribadi</span></span>
        <span class="fit-badge">${pbEntries.length} catatan</span>
      </div>
      ${pbEntries.length ? `
        <div class="fit-pb-list">
          ${pbEntries.map((p) => `
            <div class="fit-pb-row">
              <span class="fit-pb-name">${p.label}</span>
              <span class="fit-pb-val">${p.value} ${p.unit} · Umur ${p.age} th</span>
            </div>
          `).join('')}
        </div>
      ` : '<div class="fit-muted-line">Selesaikan sesi latihan untuk mulai mencatat rekor.</div>'}
    </div>
  `;
}

export function renderFitnessModal(root, modal, state, ctx, helpers) {
  if (!modal || modal.type !== 'fitness_hub') return false;
  stopFitnessLoops();

  const f = ensureFitnessState(state);
  const access = getFitnessAccessContext(state);
  const buildMeta = getBuildStageMeta(f.buildStage);
  const tab = modal._tab || 'kekuatan';
  const rerender = () => renderFitnessModal(root, modal, state, ctx, helpers);

  if (!access.unlocked) {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="bl-card">
          <div class="bl-ribbon mint">
            <span class="bl-ribbon-title">OLAHRAGA</span>
            <button class="btn-sec" id="btn-fit-close" style="padding:4px 10px;font-size:12px;">Tutup</button>
          </div>
          <div class="bl-body">
            <div class="fit-empty-card">
              <div class="fit-row-title">Belum Terbuka</div>
              <div class="fit-row-sub">Hub Kebugaran baru bisa diakses mulai usia ${FITNESS_CONSTANTS.MIN_AGE} th.</div>
            </div>
          </div>
        </div>
      </div>
    `;
    root.querySelector('#btn-fit-close')?.addEventListener('click', () => helpers.closeTemp());
    return true;
  }

  let contentHtml = '';
  const isPlayingMini = Boolean(modal._playingExerciseId);
  const isPlayingRunner = Boolean(modal._playingOutdoorId);
  const isPlaying = isPlayingMini || isPlayingRunner;
  const activeResult = modal._lastResult || null;
  const prepEx = (!isPlaying && !activeResult && modal._prepExerciseId)
    ? getFitnessExerciseById(modal._prepExerciseId)
    : null;

  if (isPlaying) {
    contentHtml = '<div id="fit-mg-slot"></div>';
  } else if (activeResult) {
    contentHtml = renderResultViewHtml(activeResult);
  } else if (prepEx) {
    const loc = getFitnessLocationById(prepEx.locationId);
    contentHtml = renderPrepViewHtml(state, modal, prepEx, loc);
  } else if (tab === 'kekuatan') {
    contentHtml = renderExerciseListTabHtml(state, modal, 'kekuatan');
  } else if (tab === 'ketahanan') {
    contentHtml = renderExerciseListTabHtml(state, modal, 'ketahanan');
  } else if (tab === 'klub') {
    contentHtml = renderClubTabHtml(state);
  } else if (tab === 'toko') {
    contentHtml = renderShopTabHtml(state);
  } else {
    contentHtml = renderSummaryTabHtml(state);
  }

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="bl-card fit-modal-card">
        <div class="bl-ribbon mint">
          <span class="bl-ribbon-title">OLAHRAGA${access.inPrison ? ' · LAPAS' : ''}</span>
          <button class="btn-sec" id="btn-fit-close" style="padding:4px 10px;font-size:12px;">Tutup</button>
        </div>
        <div class="bl-body fit-body">
          <div class="fit-header-card">
            <div class="fit-header-top">
              <div class="fit-posture-pill">
                <span class="fit-posture-ico">${fitSvg('shield', 14)}</span>
                <span>Postur ${buildMeta.name}</span>
              </div>
              <div class="fit-header-chips">
                <span class="fit-mini-chip ${f.fueled ? 'good' : ''}">Nutrisi ${f.fueled ? 'Siap' : 'Kosong'}</span>
                ${!isPlaying ? `
                  <button class="fit-summary-btn ${tab === 'ringkasan' ? 'active' : ''}" id="btn-fit-summary-tab">Ringkasan</button>
                ` : ''}
              </div>
            </div>
            <div class="fit-dual-bars">
              <div class="fit-stat-col">
                <div class="fit-stat-head"><span>Kekuatan</span><strong>${f.strength}</strong></div>
                <div class="fit-bar-track"><div class="fit-bar-fill str" style="width:${f.strength}%;"></div></div>
              </div>
              <div class="fit-stat-col">
                <div class="fit-stat-head"><span>Ketahanan</span><strong>${f.endurance}</strong></div>
                <div class="fit-bar-track"><div class="fit-bar-fill end" style="width:${f.endurance}%;"></div></div>
              </div>
            </div>
          </div>

          ${!isPlaying && !activeResult && !prepEx ? `
            <div class="fit-tab-bar">
              <button class="fit-tab-btn ${tab === 'kekuatan' ? 'active' : ''}" data-fit-tab="kekuatan">Kekuatan</button>
              <button class="fit-tab-btn ${tab === 'ketahanan' ? 'active' : ''}" data-fit-tab="ketahanan">Ketahanan</button>
              <button class="fit-tab-btn ${tab === 'klub' ? 'active' : ''}" data-fit-tab="klub">Klub</button>
              <button class="fit-tab-btn ${tab === 'toko' ? 'active' : ''}" data-fit-tab="toko">Toko</button>
            </div>
          ` : ''}

          ${contentHtml}
        </div>
      </div>
    </div>
  `;

  root.querySelector('#btn-fit-close')?.addEventListener('click', () => {
    stopFitnessLoops();
    helpers.closeTempAndRefresh();
  });

  if (isPlayingRunner) {
    const slot = root.querySelector('#fit-mg-slot');
    const actId = modal._playingOutdoorId;
    if (slot && getOutdoorActivityById(actId)) {
      const token = modal._sessionToken || makeSessionToken('run');
      modal._sessionToken = token;
      mountFitnessRunnerGame(slot, {
        state,
        activityId: actId,
        onFinish: ({ mode, score, bestStreak, coinsCollected, distanceMeters }) => {
          const res = completeOutdoorSession(state, {
            activityId: actId,
            mode,
            score,
            bestStreak,
            coinsCollected,
            distanceMeters,
            sessionToken: token
          });
          modal._playingOutdoorId = null;
          modal._sessionToken = null;
          if (!res.ok) {
            ctx.toast(res.msg || 'Sesi luar ruang tidak dapat diselesaikan.');
            rerender();
            return;
          }
          modal._lastResult = res;
          ctx.save();
          rerender();
        }
      });
    }
    return true;
  }

  if (isPlayingMini) {
    const ex = getFitnessExerciseById(modal._playingExerciseId);
    const loc = getFitnessLocationById(ex?.locationId || 'taman');
    const slot = root.querySelector('#fit-mg-slot');
    if (ex && slot) {
      const token = modal._sessionToken || makeSessionToken('fit');
      modal._sessionToken = token;
      const exLabel = (access.isChild && ex.childLabel) ? ex.childLabel : ex.name;
      const loadLevels = getAvailableLoadLevelsForExercise(state, ex);
      const chosen = loadLevels.find((l) => l.pct === (modal._loadPct || 100));
      mountFitnessMiniGame(slot, {
        state,
        exercise: ex,
        exerciseLabel: exLabel,
        location: loc,
        loadPct: modal._loadPct || 100,
        useCoach: Boolean(modal._useCoach),
        extraZoneBonus: chosen?.extraZoneBonus || 0,
        onFinish: ({ mode, performanceScore }) => {
          const res = completeFitnessSession(state, {
            exerciseId: ex.id,
            locationId: ex.locationId,
            category: ex.category,
            loadPct: modal._loadPct || 100,
            useCoach: Boolean(modal._useCoach),
            mode,
            performanceScore,
            sessionToken: token
          });
          modal._playingExerciseId = null;
          modal._prepExerciseId = null;
          modal._sessionToken = null;
          if (!res.ok) {
            ctx.toast(res.msg || 'Sesi tidak dapat diselesaikan.');
            rerender();
            return;
          }
          modal._lastResult = res;
          ctx.save();
          rerender();
        }
      });
    }
    return true;
  }

  // Navigasi 4 sub-tab + tombol Ringkasan
  root.querySelectorAll('[data-fit-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal._tab = btn.dataset.fitTab;
      modal._prepExerciseId = null;
      modal._lastResult = null;
      playClick();
      rerender();
    });
  });

  root.querySelector('#btn-fit-summary-tab')?.addEventListener('click', () => {
    modal._tab = tab === 'ringkasan' ? 'kekuatan' : 'ringkasan';
    modal._prepExerciseId = null;
    modal._lastResult = null;
    playClick();
    rerender();
  });

  // Event pemilih lokasi
  root.querySelectorAll('[data-fit-loc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal._locId = btn.dataset.fitLoc;
      playClick();
      rerender();
    });
  });

  root.querySelector('#btn-fit-goto-ringkasan')?.addEventListener('click', () => {
    modal._tab = 'ringkasan';
    playClick();
    rerender();
  });

  root.querySelector('#btn-fit-goto-toko')?.addEventListener('click', () => {
    modal._tab = 'toko';
    playClick();
    rerender();
  });

  root.querySelectorAll('[data-fit-goto-toko-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal._tab = 'toko';
      playClick();
      rerender();
    });
  });

  // Aktivitas Luar Ruang (Jalan Santai & Lari Pagi)
  root.querySelectorAll('[data-fit-outdoor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal._playingOutdoorId = btn.dataset.fitOutdoor;
      modal._sessionToken = makeSessionToken('run');
      playClick();
      rerender();
    });
  });

  // Pilih latihan -> masuk panel persiapan
  root.querySelectorAll('[data-fit-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal._prepExerciseId = btn.dataset.fitEx;
      modal._loadPct = 100;
      modal._useCoach = false;
      playClick();
      rerender();
    });
  });

  // Panel persiapan sesi
  root.querySelector('#btn-fit-prep-back')?.addEventListener('click', () => {
    modal._prepExerciseId = null;
    playClick();
    rerender();
  });

  root.querySelector('#btn-fit-load-dec')?.addEventListener('click', () => {
    const ex = getFitnessExerciseById(modal._prepExerciseId);
    const unlocked = getAvailableLoadLevelsForExercise(state, ex).filter((l) => !l.locked);
    const idx = Math.max(0, unlocked.findIndex((l) => l.pct === (modal._loadPct || 100)));
    if (idx > 0) {
      modal._loadPct = unlocked[idx - 1].pct;
      playClick();
      rerender();
    }
  });

  root.querySelector('#btn-fit-load-inc')?.addEventListener('click', () => {
    const ex = getFitnessExerciseById(modal._prepExerciseId);
    const unlocked = getAvailableLoadLevelsForExercise(state, ex).filter((l) => !l.locked);
    const idx = Math.max(0, unlocked.findIndex((l) => l.pct === (modal._loadPct || 100)));
    if (idx < unlocked.length - 1) {
      modal._loadPct = unlocked[idx + 1].pct;
      playClick();
      rerender();
    }
  });

  root.querySelector('#btn-fit-coach-toggle')?.addEventListener('click', () => {
    const check = canAffordCoach(state);
    if (!check.ok) {
      ctx.toast(check.msg);
      return;
    }
    modal._useCoach = !modal._useCoach;
    playClick();
    rerender();
  });

  root.querySelector('#btn-fit-start-game')?.addEventListener('click', () => {
    if (modal._useCoach) {
      const check = canAffordCoach(state);
      if (!check.ok) {
        ctx.toast(check.msg);
        return;
      }
    }
    modal._playingExerciseId = modal._prepExerciseId;
    modal._sessionToken = makeSessionToken('fit');
    playClick();
    rerender();
  });

  root.querySelector('#btn-fit-skip-now')?.addEventListener('click', () => {
    const ex = getFitnessExerciseById(modal._prepExerciseId);
    if (!ex) return;
    const res = completeFitnessSession(state, {
      exerciseId: ex.id,
      locationId: ex.locationId,
      category: ex.category,
      loadPct: modal._loadPct || 100,
      useCoach: Boolean(modal._useCoach),
      mode: 'skip',
      performanceScore: 75,
      sessionToken: makeSessionToken('fit')
    });
    if (!res.ok) {
      playBad();
      ctx.toast(res.msg || 'Sesi gagal dijalankan.');
      return;
    }
    playGood();
    modal._prepExerciseId = null;
    modal._lastResult = res;
    ctx.save();
    rerender();
  });

  // Tombol selesai pada kartu hasil
  root.querySelector('#btn-fit-result-done')?.addEventListener('click', () => {
    modal._lastResult = null;
    playClick();
    rerender();
  });

  // Event tab Klub
  root.querySelectorAll('[data-fit-join-club]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = joinFitnessClub(state, btn.dataset.fitJoinClub);
      if (res.ok) {
        playGood();
        ctx.save();
      } else {
        playBad();
      }
      ctx.toast(res.msg);
      rerender();
    });
  });

  root.querySelector('#btn-fit-club-leave')?.addEventListener('click', () => {
    const res = leaveFitnessClub(state);
    if (res.ok) {
      playClick();
      ctx.save();
    }
    ctx.toast(res.msg);
    rerender();
  });

  root.querySelector('#btn-fit-club-train')?.addEventListener('click', () => {
    const res = trainFitnessClub(state);
    if (res.ok) {
      playGood();
      ctx.save();
      const extra = res.daerahUnlocked
        ? ` Predikat Atlet Daerah ${res.club.name} tercapai.`
        : res.rankUp
          ? ` Naik tingkat ke ${res.rankUp.name}.`
          : '';
      ctx.toast(`Latihan ${res.club.name} selesai (+${res.skillGain} kemahiran).${extra}`);
    } else {
      playBad();
      ctx.toast(res.msg);
    }
    rerender();
  });

  // Event tab Toko
  root.querySelectorAll('[data-fit-buy-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = buyHomeEquipment(state, btn.dataset.fitBuyEq);
      if (res.ok) {
        playGood();
        ctx.save();
      } else {
        playBad();
      }
      ctx.toast(res.msg);
      rerender();
    });
  });

  root.querySelectorAll('[data-fit-ask-eq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = askParentForEquipment(state, btn.dataset.fitAskEq);
      if (res.ok && res.approved) {
        playGood();
        ctx.save();
      } else {
        playBad();
        if (res.ok) ctx.save();
      }
      ctx.toast(res.msg);
      rerender();
    });
  });

  // Event panel Ringkasan
  root.querySelector('#btn-fit-fuel')?.addEventListener('click', () => {
    const res = refillFitnessFuel(state);
    if (res.ok) {
      playGood();
      ctx.save();
    } else {
      playBad();
    }
    ctx.toast(res.msg);
    rerender();
  });

  root.querySelectorAll('[data-fit-sub-gym]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = subscribeGymMembership(state, btn.dataset.fitSubGym);
      if (res.ok) {
        playGood();
        ctx.save();
      } else {
        playBad();
      }
      ctx.toast(res.msg);
      rerender();
    });
  });

  root.querySelector('#btn-fit-gym-cancel')?.addEventListener('click', () => {
    const res = cancelGymMembership(state);
    if (res.ok) {
      playClick();
      ctx.save();
    }
    ctx.toast(res.msg);
    rerender();
  });

  root.querySelector('#btn-fit-auto-toggle')?.addEventListener('click', () => {
    const res = setAutoFitnessRoutine(state, { enabled: !f.autoRoutine.enabled });
    if (res.ok) {
      playClick();
      ctx.save();
      ctx.toast(res.msg);
      rerender();
    }
  });

  root.querySelectorAll('[data-fit-auto-focus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = setAutoFitnessRoutine(state, { focus: btn.dataset.fitAutoFocus });
      if (res.ok) {
        playClick();
        ctx.save();
        ctx.toast(res.msg);
        rerender();
      }
    });
  });

  return true;
}

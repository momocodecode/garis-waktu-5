// Mini-Game 2D Pixel Kebugaran: Cincin Ritme (Kekuatan) & Zona Detak (Ketahanan)
// Kanvas crisp 320x150, karakter chibi pixel mewarisi state.char.avatar, tempo 5 dtk per set/interval,
// dilengkapi tombol Lewati, cleanup() penuh, dan pengunci anti double-reward sessionFinished.

import { SKIN_TONES, HAIR_COLORS } from '../data/names.js?v=v45';
import { FITNESS_CONSTANTS, getLoadLevelMeta } from '../data/fitness-data.js?v=v45';
import { playClick, playGood, playBad, playStamp } from './sound-engine.js?v=v45';

let activeCleanup = null;

export function stopFitnessLoops() {
  if (typeof activeCleanup === 'function') {
    const fn = activeCleanup;
    activeCleanup = null;
    try { fn(); } catch { /* ignore */ }
  }
}

function safeSound(fn) {
  try { fn(); } catch { /* ignore */ }
}

function resolveAvatarPalette(state) {
  const av = state?.char?.avatar || {};
  const age = Number(state?.char?.age || 18);
  const inPrison = Number(state?.char?.inPrison || 0) > 0;
  const skin = SKIN_TONES.find((s) => s.id === av.skin) || SKIN_TONES[2];
  const hair = age >= 58
    ? { c: '#C7CFD9', hi: '#E6ECF4' }
    : (HAIR_COLORS.find((h) => h.id === av.hairColor) || HAIR_COLORS[0]);
  return {
    skin,
    hair,
    hairStyle: av.hairStyle || 'pendek',
    headgear: av.headgear || 'none',
    glasses: Boolean(av.glasses),
    inPrison,
    shirt: inPrison ? '#7D8794' : '#2B59C3',
    shirtShade: inPrison ? '#586270' : '#1C3F94',
    shorts: inPrison ? '#4A5360' : '#1C2566',
    shoe: inPrison ? '#373F4A' : '#E0343C'
  };
}

function drawSceneBackground(ctx, W, H, bgTheme, tick) {
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  if (bgTheme === 'park') {
    px(0, 0, W, 94, '#D9ECFF');
    px(0, 74, W, 20, '#BCE0C8');
    // Awan pixel lembut
    const cx = Math.floor((tick * 6) % (W + 60)) - 40;
    px(cx, 16, 36, 10, '#FAFBFF');
    px(cx + 8, 10, 20, 8, '#FAFBFF');
    // Pohon pixel
    px(22, 54, 10, 42, '#7C5438');
    px(8, 28, 38, 30, '#2B936B');
    px(14, 20, 26, 14, '#3EB082');
    // Bangku taman
    px(250, 78, 46, 6, '#9B6B43');
    px(254, 84, 4, 12, '#5F4128');
    px(288, 84, 4, 12, '#5F4128');
    // Lintasan lari & rumput
    px(0, 94, W, 14, '#43A67C');
    px(0, 108, W, H - 108, '#D7A376');
    for (let x = 10; x < W; x += 28) px(x, 126, 14, 3, '#FAFBFF');
    return;
  }

  if (bgTheme === 'home') {
    px(0, 0, W, 98, '#F4EFE4');
    px(0, 94, W, 4, '#D6C8B0');
    // Jendela pagi
    px(22, 18, 52, 42, '#C8E6FF');
    px(22, 18, 52, 4, '#8E6B47');
    px(22, 56, 52, 4, '#8E6B47');
    px(46, 18, 4, 42, '#8E6B47');
    // Rak kecil
    px(244, 44, 52, 6, '#A67C52');
    px(252, 32, 12, 12, '#2B59C3');
    px(268, 35, 16, 9, '#E0343C');
    // Lantai kayu & matras olahraga
    px(0, 98, W, H - 98, '#E3D3B8');
    for (let y = 108; y < H; y += 14) px(0, y, W, 2, '#D2BF9E');
    px(54, 112, 118, 20, '#2B59C3');
    px(56, 114, 114, 16, '#3B6FD8');
    return;
  }

  if (bgTheme === 'gym') {
    px(0, 0, W, 98, '#E6ECF8');
    // Cermin studio
    px(16, 16, 172, 66, '#D1E3FA');
    px(22, 22, 16, 54, '#E7F1FE');
    px(16, 14, 172, 3, '#4A548A');
    px(16, 82, 172, 3, '#4A548A');
    // Rak dumbel
    px(210, 62, 86, 36, '#3D486B');
    for (let i = 0; i < 4; i++) {
      px(218 + i * 20, 68, 12, 8, '#1C2566');
      px(218 + i * 20, 82, 12, 8, '#1C2566');
    }
    // Lantai karet gym
    px(0, 98, W, H - 98, '#414D73');
    for (let x = 0; x < W; x += 24) px(x, 98, 2, H - 98, '#343F61');
    return;
  }

  // Halaman Lapas
  px(0, 0, W, 62, '#C8D3E0');
  px(0, 62, W, 36, '#9AA6B5');
  // Garis bata dinding beton
  for (let x = 0; x < W; x += 32) {
    px(x, 62, 2, 36, '#8490A0');
    px(x + 14, 78, 2, 20, '#8490A0');
  }
  px(0, 78, W, 2, '#8490A0');
  // Kawat pagar atas
  for (let x = 8; x < W; x += 20) {
    px(x, 52, 2, 12, '#4A5360');
    px(x, 54, 12, 2, '#4A5360');
  }
  // Lapangan beton lapas
  px(0, 98, W, H - 98, '#B8C0C9');
  px(0, 118, W, 2, '#9CA5B0');
}

function drawChibiHead(ctx, ox, oy, pal, effort) {
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + x), Math.round(oy + y), w, h); };

  // Rambut belakang jika panjang
  if (pal.headgear !== 'hijab' && (pal.hairStyle === 'panjang' || pal.hairStyle === 'ikal')) {
    px(-2, 4, 24, 18, pal.hair.c);
  }
  // Wajah
  px(0, 0, 20, 18, pal.skin.base);
  px(0, 2, 2, 14, pal.skin.shade);
  px(18, 2, 2, 14, pal.skin.shade);
  px(2, 16, 16, 2, pal.skin.shade);

  // Mata & ekspresi
  px(4, 7, 3, 3, '#18141E');
  px(13, 7, 3, 3, '#18141E');
  px(4, 7, 1, 1, '#FFFFFF');
  px(13, 7, 1, 1, '#FFFFFF');

  // Mulut (serius/tersenyum sesuai frame effort)
  if (effort === 2) {
    px(8, 13, 4, 2, '#B34C4C');
  } else {
    px(8, 13, 4, 1, '#8D4949');
  }

  // Rambut atau tutup kepala
  if (pal.headgear === 'hijab') {
    px(-2, -2, 24, 6, '#2C5C78');
    px(-2, 2, 4, 18, '#2C5C78');
    px(18, 2, 4, 18, '#2C5C78');
    px(0, 16, 20, 4, '#1E4156');
  } else {
    px(-1, -3, 22, 6, pal.hair.c);
    px(2, -2, 8, 2, pal.hair.hi);
    if (pal.headgear === 'peci') {
      px(0, -6, 20, 5, '#141720');
    } else if (pal.headgear === 'topi') {
      px(-1, -5, 22, 4, '#1D6B8C');
      px(-2, -2, 25, 2, '#134961');
    } else if (pal.headgear === 'udeng') {
      px(-1, -5, 22, 5, '#F2EFE6');
    }
  }

  // Kacamata
  if (pal.glasses) {
    ctx.strokeStyle = '#181E2B';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(ox + 3), Math.round(oy + 6), 5, 4);
    ctx.strokeRect(Math.round(ox + 12), Math.round(oy + 6), 5, 4);
    px(8, 8, 4, 1, '#181E2B');
  }
}

function drawChibiExercisePose(ctx, state, exercise, frame, tick) {
  const pal = resolveAvatarPalette(state);
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const anim = exercise?.anim || 'pushup';
  const bx = 92;
  const by = 64;

  // Bayangan bawah karakter
  px(bx - 12, 124, 52, 6, 'rgba(28, 37, 102, 0.22)');

  if (anim === 'pushup') {
    const dy = frame === 2 ? -6 : frame === 1 ? 3 : 0;
    // Tubuh horizontal
    px(bx - 16, 110 + dy, 38, 10, pal.shirt);
    px(bx - 30, 114 + dy, 16, 6, pal.shorts);
    px(bx - 36, 118, 8, 5, pal.shoe);
    // Lengan penopang
    px(bx + 14, 116 + dy, 5, 11 - dy, pal.skin.base);
    drawChibiHead(ctx, bx + 20, 96 + dy, pal, frame);
    return;
  }

  if (anim === 'situp') {
    const lift = frame === 2 ? -10 : frame === 1 ? -4 : 0;
    px(bx - 12, 114, 24, 8, pal.shorts);
    px(bx + 12, 106, 8, 16, pal.skin.base);
    px(bx + 16, 119, 10, 5, pal.shoe);
    px(bx - 24, 108 + lift, 22, 10, pal.shirt);
    drawChibiHead(ctx, bx - 32 + Math.abs(lift), 90 + lift, pal, frame);
    return;
  }

  if (anim === 'pullup' || anim === 'dip') {
    // Palang besi
    px(bx - 24, 34, 4, 92, '#3D486B');
    px(bx + 44, 34, 4, 92, '#3D486B');
    px(bx - 24, 34, 72, 5, '#1C2566');
    const dy = frame === 2 ? -14 : frame === 1 ? -6 : 2;
    // Lengan memegang palang
    px(bx - 2, 38, 5, 22 + dy, pal.skin.base);
    px(bx + 21, 38, 5, 22 + dy, pal.skin.base);
    // Torso & kaki
    px(bx + 2, 60 + dy, 20, 22, pal.shirt);
    px(bx + 3, 82 + dy, 18, 10, pal.shorts);
    px(bx + 5, 92 + dy, 5, 14, pal.skin.base);
    px(bx + 14, 92 + dy, 5, 14, pal.skin.base);
    drawChibiHead(ctx, bx + 2, 42 + dy, pal, frame);
    return;
  }

  if (anim === 'bench') {
    // Bangku bench
    px(bx - 24, 108, 66, 8, '#1C2566');
    px(bx - 18, 116, 6, 12, '#3D486B');
    px(bx + 30, 116, 6, 12, '#3D486B');
    // Karakter berbaring
    px(bx - 16, 100, 34, 9, pal.shirt);
    px(bx - 28, 102, 14, 7, pal.shorts);
    drawChibiHead(ctx, bx + 18, 88, pal, frame);
    // Barbel naik turun
    const barY = frame === 2 ? 70 : frame === 1 ? 82 : 90;
    px(bx + 2, barY + 4, 5, 100 - barY, pal.skin.base);
    px(bx - 18, barY, 46, 4, '#2B3553');
    px(bx - 22, barY - 6, 7, 16, '#E0343C');
    px(bx + 24, barY - 6, 7, 16, '#E0343C');
    return;
  }

  // Pose berdiri (squat, barbell_squat, row, curl, run, rope, treadmill, bike, row_cardio)
  const isRun = anim === 'run' || anim === 'treadmill' || anim === 'bike';
  const isRope = anim === 'rope';
  const bob = isRun
    ? (Math.sin(tick * 12) > 0 ? -3 : 0)
    : isRope
      ? (frame === 2 ? -10 : frame === 1 ? -4 : 0)
      : (anim === 'squat' || anim === 'barbell_squat')
        ? (frame === 1 ? 8 : frame === 2 ? -2 : 0)
        : (frame === 2 ? -3 : 0);

  if (anim === 'treadmill') {
    px(bx - 20, 116, 66, 10, '#2A3452');
    px(bx + 36, 76, 6, 42, '#3D486B');
    px(bx + 26, 72, 18, 8, '#1C2566');
  } else if (anim === 'bike') {
    px(bx - 12, 102, 42, 18, '#3D486B');
    px(bx + 24, 82, 5, 24, '#1C2566');
  } else if (anim === 'row_cardio') {
    px(bx - 22, 116, 72, 7, '#3D486B');
  }

  const stride = isRun ? Math.round(Math.sin(tick * 12) * 5) : 0;

  // Kaki
  px(bx + 5 - stride, by + 38 + bob, 6, 18 - Math.max(0, bob), pal.skin.base);
  px(bx + 15 + stride, by + 38 + bob, 6, 18 - Math.max(0, bob), pal.skin.base);
  px(bx + 4 - stride, by + 54, 8, 5, pal.shoe);
  px(bx + 14 + stride, by + 54, 8, 5, pal.shoe);

  // Celana & Kaus
  px(bx + 4, by + 29 + bob, 18, 10, pal.shorts);
  px(bx + 3, by + 11 + bob, 20, 19, pal.shirt);
  px(bx + 3, by + 11 + bob, 4, 19, pal.shirtShade);

  // Lengan & Alat
  const armUp = frame === 2 ? -12 : frame === 1 ? -4 : 2;
  px(bx - 3, by + 14 + bob + Math.min(0, armUp), 6, 12, pal.skin.base);
  px(bx + 23, by + 14 + bob + Math.min(0, armUp), 6, 12, pal.skin.base);

  if (anim === 'barbell_squat' || anim === 'row') {
    const wy = anim === 'row' ? (by + 24 + armUp) : (by + 10 + bob);
    px(bx - 18, wy, 62, 4, '#2A3452');
    px(bx - 22, wy - 5, 7, 14, '#E0343C');
    px(bx + 41, wy - 5, 7, 14, '#E0343C');
  } else if (anim === 'curl') {
    const dy = by + 22 + armUp;
    px(bx - 7, dy, 10, 6, '#1C2566');
    px(bx + 23, dy, 10, 6, '#1C2566');
  } else if (isRope) {
    const ropeArc = frame === 2 ? 124 : 52;
    ctx.strokeStyle = '#FFD43B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 2, by + 22 + bob);
    ctx.quadraticCurveTo(bx + 13, ropeArc, bx + 28, by + 22 + bob);
    ctx.stroke();
  }

  // Kepala Chibi
  drawChibiHead(ctx, bx + 3, by - 8 + bob, pal, frame);
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    ctx.restore();
  }
}

function drawRhythmRingHud(ctx, radius, targetMin, targetMax, feedbackText, feedbackTone) {
  const cx = 248;
  const cy = 74;
  // Latar lingkaran target
  ctx.fillStyle = 'rgba(250, 251, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1C2566';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pita Zona Hijau
  ctx.strokeStyle = 'rgba(23, 147, 107, 0.35)';
  ctx.lineWidth = Math.max(4, targetMax - targetMin);
  ctx.beginPath();
  ctx.arc(cx, cy, (targetMin + targetMax) / 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#17936B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, targetMin, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, targetMax, 0, Math.PI * 2);
  ctx.stroke();

  // Cincin aktif yang menyusut
  const inGreen = radius >= targetMin && radius <= targetMax;
  ctx.strokeStyle = inGreen ? '#17936B' : '#E0343C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(4, radius), 0, Math.PI * 2);
  ctx.stroke();

  // Titik pusat
  ctx.fillStyle = '#1C2566';
  ctx.fillRect(cx - 3, cy - 3, 6, 6);

  if (feedbackText) {
    ctx.fillStyle = feedbackTone === 'good' ? '#17936B' : feedbackTone === 'bad' ? '#E0343C' : '#1C2566';
    ctx.font = 'bold 11px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(feedbackText, cx, 134);
  }
}

function drawHeartbeatBarHud(ctx, needlePos, zoneStart, zoneWidth, feedbackText) {
  const bx = 188;
  const by = 56;
  const bw = 118;
  const bh = 22;

  ctx.fillStyle = 'rgba(250, 251, 255, 0.94)';
  ctx.fillRect(bx - 6, by - 22, bw + 12, 74);
  ctx.strokeStyle = '#1C2566';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 6, by - 22, bw + 12, 74);

  ctx.fillStyle = '#1C2566';
  ctx.font = 'bold 10px Nunito, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ZONA DETAK', bx, by - 8);

  // Track bilah
  ctx.fillStyle = '#E6ECF8';
  ctx.fillRect(bx, by, bw, bh);

  // Zona Hijau
  const gx = bx + zoneStart * bw;
  const gw = zoneWidth * bw;
  ctx.fillStyle = '#17936B';
  ctx.fillRect(gx, by, gw, bh);

  // Bingkai track
  ctx.strokeStyle = '#1C2566';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  // Jarum detak
  const nx = bx + Math.max(0, Math.min(1, needlePos)) * bw;
  const inZone = needlePos >= zoneStart && needlePos <= (zoneStart + zoneWidth);
  ctx.fillStyle = inZone ? '#FFD43B' : '#E0343C';
  ctx.fillRect(nx - 3, by - 4, 6, bh + 8);
  ctx.strokeStyle = '#1C2566';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(nx - 3, by - 4, 6, bh + 8);

  ctx.fillStyle = inZone ? '#17936B' : '#4A548A';
  ctx.font = 'bold 11px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(feedbackText || (inZone ? 'Ritme Stabil' : 'Ketuk Pacu'), bx + bw / 2, by + bh + 19);
}

/**
 * Mount mini-game 2D pixel ke container DOM.
 * callbacks:
 *  - onFinish({ mode: 'manual' | 'skip', performanceScore: 0..100 })
 *  - onCancel()
 */
export function mountFitnessMiniGame(container, {
  state,
  exercise,
  exerciseLabel,
  location,
  loadPct = 100,
  useCoach = false,
  extraZoneBonus = 0,
  onFinish
}) {
  stopFitnessLoops();

  const isStrength = exercise.category === 'kekuatan';
  const totalSets = FITNESS_CONSTANTS.MINIGAME_SETS;
  const setDuration = FITNESS_CONSTANTS.MINIGAME_SET_SECONDS; // 5 detik per set/interval
  const restDuration = FITNESS_CONSTANTS.MINIGAME_REST_SECONDS;
  const loadMeta = getLoadLevelMeta(loadPct);
  const coachZoneBonus = (useCoach ? (1 + FITNESS_CONSTANTS.COACH_GREEN_ZONE_BONUS) : 1) + Math.max(0, Number(extraZoneBonus) || 0);

  container.innerHTML = `
    <div class="fit-mg-wrap">
      <div class="fit-mg-top">
        <div>
          <div class="fit-mg-title">${isStrength ? 'Cincin Ritme' : 'Zona Detak'} · ${exerciseLabel || exercise.name}</div>
          <div class="fit-mg-sub">${location.name} · Beban ${loadPct}%${useCoach ? ' · Pelatih Aktif' : ''}</div>
        </div>
        <button class="fit-skip-btn" id="btn-fit-mg-skip">Lewati</button>
      </div>

      <div class="fit-mg-hud">
        <span class="fit-mg-pill" id="fit-mg-set">${isStrength ? 'Set' : 'Interval'} 1 dari ${totalSets}</span>
        <span class="fit-mg-pill" id="fit-mg-timer">${setDuration.toFixed(1)} dtk</span>
        <span class="fit-mg-pill good" id="fit-mg-score">Skor 0</span>
      </div>

      <div class="fit-cv-frame">
        <canvas id="fit-mg-canvas" width="320" height="150" class="fit-pixel-cv"></canvas>
        <div class="fit-rest-overlay" id="fit-rest-overlay" hidden>
          <div class="fit-rest-label" id="fit-rest-text">Istirahat singkat 2 dtk</div>
          <button class="btn-sec" id="btn-fit-skip-rest">Lewati Istirahat</button>
        </div>
      </div>

      <div class="fit-mg-hint" id="fit-mg-hint">
        ${isStrength
          ? 'Ketuk tombol Angkat tepat saat cincin menyentuh Zona Hijau.'
          : 'Ketuk tombol Pacu berirama agar jarum tetap di dalam Zona Hijau.'}
      </div>

      <button class="fit-action-pad" id="btn-fit-action">
        ${isStrength ? 'ANGKAT' : 'PACU'}
      </button>
    </div>
  `;

  const canvas = container.querySelector('#fit-mg-canvas');
  const ctx2d = canvas.getContext('2d');
  const setEl = container.querySelector('#fit-mg-set');
  const timerEl = container.querySelector('#fit-mg-timer');
  const scoreEl = container.querySelector('#fit-mg-score');
  const restOverlay = container.querySelector('#fit-rest-overlay');
  const restText = container.querySelector('#fit-rest-text');
  const skipRestBtn = container.querySelector('#btn-fit-skip-rest');
  const actionBtn = container.querySelector('#btn-fit-action');
  const skipBtn = container.querySelector('#btn-fit-mg-skip');

  let sessionFinished = false;
  let rafId = null;
  let restIntervalId = null;
  let currentSet = 1;
  let phase = 'active'; // 'active' | 'rest'
  let timeLeft = setDuration;
  let lastTs = 0;
  let tick = 0;
  let chibiFrame = 0;
  let poseTimer = 0;
  let particles = [];
  let feedbackText = '';
  let feedbackTone = 'neu';
  let feedbackTimer = 0;

  // State Cincin Ritme (Kekuatan)
  const baseHalfBand = 6.5 * loadMeta.zoneMult * coachZoneBonus;
  const targetCenter = 22;
  const targetMin = Math.max(10, targetCenter - baseHalfBand);
  const targetMax = Math.min(36, targetCenter + baseHalfBand);
  let ringRadius = 42;
  const ringSpeed = 28 * loadMeta.speedMult;
  let hitCount = 0;
  let hitQualitySum = 0;
  let perfectHits = 0;

  // State Zona Detak (Ketahanan)
  const zoneWidth = Math.min(0.46, 0.27 * loadMeta.zoneMult * coachZoneBonus);
  let zoneStart = 0.36;
  let needlePos = 0.45;
  const needleGravity = 0.32 * loadMeta.speedMult;
  const needleBoost = 0.145;
  let totalActiveTime = 0;
  let inZoneTime = 0;

  const spawnSparks = (x, y, color, count = 6) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() * 0.4);
      const spd = 24 + Math.random() * 34;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        life: 1,
        size: 3,
        color
      });
    }
  };

  const computeLiveScore = () => {
    if (isStrength) {
      if (hitCount === 0) return 0;
      const avgQuality = hitQualitySum / hitCount;
      const expectedHits = totalSets * 3;
      const volumeFactor = Math.min(1, hitCount / Math.max(1, expectedHits * 0.72));
      return Math.max(0, Math.min(100, Math.round(avgQuality * (0.45 + 0.55 * volumeFactor))));
    }
    if (totalActiveTime <= 0.05) return 0;
    const ratio = inZoneTime / totalActiveTime;
    return Math.max(0, Math.min(100, Math.round(ratio * 100)));
  };

  const cleanup = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (restIntervalId !== null) {
      clearInterval(restIntervalId);
      restIntervalId = null;
    }
    window.removeEventListener('keydown', onKeyDown);
    if (activeCleanup === cleanup) activeCleanup = null;
  };

  const finishOnce = (mode, finalScore) => {
    if (sessionFinished) return;
    sessionFinished = true;
    cleanup();
    safeSound(mode === 'skip' ? playClick : (finalScore >= 65 ? playStamp : playGood));
    if (typeof onFinish === 'function') {
      onFinish({
        mode,
        performanceScore: Math.max(0, Math.min(100, Math.round(finalScore)))
      });
    }
  };

  const startNextSet = () => {
    if (sessionFinished) return;
    if (restIntervalId !== null) {
      clearInterval(restIntervalId);
      restIntervalId = null;
    }
    currentSet += 1;
    phase = 'active';
    timeLeft = setDuration;
    ringRadius = 42;
    needlePos = Math.max(0.25, Math.min(0.75, zoneStart + zoneWidth * 0.5));
    restOverlay.hidden = true;
    actionBtn.disabled = false;
    setEl.textContent = `${isStrength ? 'Set' : 'Interval'} ${currentSet} dari ${totalSets}`;
    lastTs = performance.now();
  };

  const beginRest = () => {
    phase = 'rest';
    restOverlay.hidden = false;
    actionBtn.disabled = true;
    let restLeft = restDuration;
    restText.textContent = `Istirahat singkat ${restLeft} dtk`;
    safeSound(playGood);
    restIntervalId = setInterval(() => {
      if (sessionFinished) {
        clearInterval(restIntervalId);
        restIntervalId = null;
        return;
      }
      restLeft -= 1;
      if (restLeft <= 0) {
        startNextSet();
      } else {
        restText.textContent = `Istirahat singkat ${restLeft} dtk`;
      }
    }, 1000);
  };

  const handleActionPress = () => {
    if (sessionFinished || phase !== 'active') return;
    if (isStrength) {
      hitCount += 1;
      if (ringRadius >= targetMin && ringRadius <= targetMax) {
        hitQualitySum += 100;
        perfectHits += 1;
        feedbackText = 'Sempurna';
        feedbackTone = 'good';
        chibiFrame = 2;
        poseTimer = 0.28;
        spawnSparks(106, 62, '#FFD43B', 7);
        spawnSparks(248, 74, '#17936B', 6);
        safeSound(playGood);
      } else if (ringRadius >= targetMin - 7 && ringRadius <= targetMax + 7) {
        hitQualitySum += 74;
        feedbackText = 'Bagus';
        feedbackTone = 'neu';
        chibiFrame = 1;
        poseTimer = 0.22;
        spawnSparks(106, 66, '#2B59C3', 4);
        safeSound(playClick);
      } else {
        hitQualitySum += 36;
        feedbackText = 'Kurang Tepat';
        feedbackTone = 'bad';
        chibiFrame = 1;
        poseTimer = 0.18;
        safeSound(playBad);
      }
      feedbackTimer = 0.6;
      ringRadius = 43;
      scoreEl.textContent = `Skor ${computeLiveScore()}`;
    } else {
      needlePos = Math.min(0.96, needlePos + needleBoost);
      chibiFrame = chibiFrame === 2 ? 1 : 2;
      poseTimer = 0.2;
      if (needlePos >= zoneStart && needlePos <= zoneStart + zoneWidth) {
        spawnSparks(110, 62, '#FFD43B', 3);
      }
      safeSound(playClick);
    }
  };

  const onKeyDown = (ev) => {
    if (sessionFinished) return;
    if (ev.code === 'Space' || ev.key === ' ') {
      ev.preventDefault();
      if (phase === 'rest') startNextSet();
      else handleActionPress();
    }
  };

  actionBtn.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    handleActionPress();
  });
  skipRestBtn.addEventListener('click', () => startNextSet());
  skipBtn.addEventListener('click', () => finishOnce('skip', 75));
  window.addEventListener('keydown', onKeyDown);

  const loop = (ts) => {
    if (sessionFinished) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.08, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    tick += dt;

    if (poseTimer > 0) {
      poseTimer -= dt;
      if (poseTimer <= 0) chibiFrame = 0;
    }
    if (feedbackTimer > 0) {
      feedbackTimer -= dt;
      if (feedbackTimer <= 0) feedbackText = '';
    }

    // Update partikel
    particles = particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      p.life -= dt * 1.9;
      return p.life > 0;
    });

    if (phase === 'active') {
      timeLeft = Math.max(0, timeLeft - dt);
      timerEl.textContent = `${timeLeft.toFixed(1)} dtk`;

      if (isStrength) {
        ringRadius -= ringSpeed * dt;
        if (ringRadius < 6) {
          ringRadius = 43;
        }
      } else {
        totalActiveTime += dt;
        needlePos = Math.max(0.04, needlePos - needleGravity * dt);
        // Pergeseran halus zona hijau antar interval
        const drift = Math.sin(tick * 1.15 + currentSet) * 0.14;
        zoneStart = Math.max(0.14, Math.min(0.86 - zoneWidth, 0.38 + drift));
        if (needlePos >= zoneStart && needlePos <= zoneStart + zoneWidth) {
          inZoneTime += dt;
          feedbackText = 'Ritme Stabil';
        } else {
          feedbackText = needlePos < zoneStart ? 'Tambah Pacu' : 'Tahan Sebentar';
        }
        scoreEl.textContent = `Skor ${computeLiveScore()}`;
      }

      if (timeLeft <= 0) {
        if (currentSet < totalSets) {
          beginRest();
        } else {
          const finalScore = isStrength
            ? Math.min(100, computeLiveScore() + (perfectHits >= 5 ? 6 : 0))
            : computeLiveScore();
          finishOnce('manual', finalScore);
          return;
        }
      }
    }

    // Gambar kanvas 2D pixel
    ctx2d.imageSmoothingEnabled = false;
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    drawSceneBackground(ctx2d, canvas.width, canvas.height, location.bgTheme || 'park', tick);
    drawChibiExercisePose(ctx2d, state, exercise, chibiFrame, tick);
    drawParticles(ctx2d, particles);
    if (isStrength) {
      drawRhythmRingHud(ctx2d, ringRadius, targetMin, targetMax, feedbackText, feedbackTone);
    } else {
      drawHeartbeatBarHud(ctx2d, needlePos, zoneStart, zoneWidth, feedbackText);
    }

    rafId = requestAnimationFrame(loop);
  };

  activeCleanup = cleanup;
  rafId = requestAnimationFrame(loop);

  return { cleanup };
}

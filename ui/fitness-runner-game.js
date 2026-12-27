// Mini-Game 2D Pixel Side-Scroller: Jalan Santai & Lari Pagi (Tahap 1 — Batch 1B)
// Kanvas crisp 320x150, karakter chibi pixel mewarisi state.char.avatar, durasi 15 dtk,
// kontrol sentuh anti double-fire (touch-action: none), kombo Streak, tombol Langsung Selesai,
// cleanup() mutlak, dan pengunci anti double-reward sessionFinished.

import { SKIN_TONES, HAIR_COLORS } from '../data/names.js?v=v45';
import { FITNESS_B1B_CONSTANTS, getOutdoorActivityById } from '../data/fitness-shop-clubs-data.js?v=v45';
import { isCharacterAbroad } from '../engine/abroad-engine.js?v=v45';
import { playClick, playGood, playBad, playStamp } from './sound-engine.js?v=v45';

let activeRunnerCleanup = null;

export function stopRunnerLoop() {
  if (typeof activeRunnerCleanup === 'function') {
    const fn = activeRunnerCleanup;
    activeRunnerCleanup = null;
    try { fn(); } catch { /* ignore */ }
  }
}

function safeSound(fn) {
  try { fn(); } catch { /* ignore */ }
}

function resolveRunnerPalette(state) {
  const av = state?.char?.avatar || {};
  const age = Number(state?.char?.age || 18);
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
    shirt: '#17936B',
    shirtShade: '#0E6E4E',
    shorts: '#1C2566',
    shoe: '#E0343C'
  };
}

function drawRunnerBackground(ctx, W, H, scrollX, abroad, isJog) {
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Langit pagi cerah
  px(0, 0, W, 94, isJog ? '#CFE8FF' : '#DDF0FF');
  px(0, 68, W, 26, abroad ? '#DCE6F5' : '#CBE9D8');

  // Matahari pagi pixel
  px(274, 14, 18, 18, '#FFE066');
  px(277, 17, 12, 12, '#FFF3B0');

  // Awan lapis belakang (parallax 0.16x)
  const cloudShift = (scrollX * 0.16) % (W + 80);
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 130 - cloudShift) % (W + 80) + (W + 80)) % (W + 80) - 40;
    const cy = 18 + (i % 2) * 14;
    px(cx, cy, 34, 9, '#FAFBFF');
    px(cx + 8, cy - 5, 18, 6, '#FAFBFF');
  }

  // Lapis tengah: Komplek / Alun-Alun (Indonesia) vs Gedung Rantau (LN)
  const midShift = (scrollX * 0.42) % 160;
  if (abroad) {
    for (let x = -midShift; x < W + 160; x += 80) {
      // Gedung modern
      px(x + 6, 36, 36, 58, '#8DA0C2');
      px(x + 10, 42, 6, 8, '#D9ECFF');
      px(x + 22, 42, 6, 8, '#D9ECFF');
      px(x + 10, 56, 6, 8, '#D9ECFF');
      px(x + 22, 56, 6, 8, '#D9ECFF');
      // Lampu jalan
      px(x + 56, 52, 3, 42, '#3D486B');
      px(x + 53, 50, 9, 4, '#FFD43B');
    }
  } else {
    for (let x = -midShift; x < W + 160; x += 160) {
      // Rumah komplek beratap genteng
      px(x + 10, 58, 48, 36, '#F4EFE4');
      px(x + 6, 46, 56, 13, '#C75B39');
      px(x + 14, 41, 40, 6, '#B04A2B');
      px(x + 20, 68, 12, 12, '#88C4F4');
      px(x + 38, 70, 10, 24, '#8A5B36');
      // Pohon angsana hijau
      px(x + 92, 64, 8, 30, '#7C5438');
      px(x + 78, 40, 36, 26, '#2B936B');
      px(x + 84, 32, 24, 12, '#3EB082');
      // Gapura / pagar taman
      px(x + 132, 72, 18, 22, '#E5DCCB');
      px(x + 130, 68, 22, 5, '#2B59C3');
    }
  }

  // Jalur rumput, trotoar, dan aspal lintasan (parallax 1.0x)
  px(0, 94, W, 8, '#43A67C');
  px(0, 102, W, 8, '#D8DCE6');
  px(0, 110, W, H - 110, '#6B748A');

  const roadShift = scrollX % 36;
  for (let x = -roadShift; x < W + 36; x += 36) {
    px(x, 128, 16, 3, '#FAFBFF');
    px(x + 4, 102, 16, 2, '#B6BECE');
  }
}

function drawRunnerChibi(ctx, x, y, pal, tick, inAir, invulnTimer) {
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
  }
  const px = (dx, dy, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + dx), Math.round(y + dy), w, h);
  };

  // Bayangan di tanah (y tanah = 122)
  const shadowScale = Math.max(0.45, 1 - Math.max(0, (86 - y) / 60));
  const sw = Math.round(22 * shadowScale);
  ctx.fillStyle = 'rgba(28, 37, 102, 0.24)';
  ctx.fillRect(Math.round(x + 12 - sw / 2), 120, sw, 4);

  const stride = inAir ? 4 : Math.round(Math.sin(tick * 16) * 4);
  const bob = inAir ? 0 : (Math.sin(tick * 16) > 0 ? -1 : 0);

  // Kaki & sepatu
  px(5 - stride, 24 + bob, 5, 10, pal.skin.base);
  px(13 + stride, 24 + bob, 5, 10, pal.skin.base);
  px(4 - stride, 32 + bob, 7, 4, pal.shoe);
  px(12 + stride, 32 + bob, 7, 4, pal.shoe);

  // Celana & Kaus
  px(5, 19 + bob, 14, 6, pal.shorts);
  px(4, 9 + bob, 16, 11, pal.shirt);
  px(4, 9 + bob, 3, 11, pal.shirtShade);

  // Lengan mengayun
  px(1 + stride * 0.4, 11 + bob, 4, 8, pal.skin.base);
  px(19 - stride * 0.4, 11 + bob, 4, 8, pal.skin.base);

  // Kepala chibi menghadap kanan
  if (pal.headgear !== 'hijab' && (pal.hairStyle === 'panjang' || pal.hairStyle === 'ikal')) {
    px(1, -2 + bob, 16, 12, pal.hair.c);
  }
  px(4, -5 + bob, 16, 14, pal.skin.base);
  px(4, -3 + bob, 2, 10, pal.skin.shade);
  px(6, 7 + bob, 14, 2, pal.skin.shade);

  // Mata
  px(14, 0 + bob, 3, 3, '#18141E');
  px(15, 0 + bob, 1, 1, '#FFFFFF');

  // Rambut / Hijab / Penutup kepala
  if (pal.headgear === 'hijab') {
    px(2, -7 + bob, 19, 5, '#2C5C78');
    px(2, -3 + bob, 5, 13, '#2C5C78');
    px(4, 7 + bob, 16, 3, '#1E4156');
  } else {
    px(3, -8 + bob, 18, 5, pal.hair.c);
    px(6, -7 + bob, 7, 2, pal.hair.hi);
    if (pal.headgear === 'peci') px(4, -10 + bob, 16, 4, '#141720');
    else if (pal.headgear === 'topi') {
      px(3, -10 + bob, 18, 3, '#1D6B8C');
      px(10, -7 + bob, 14, 2, '#134961');
    } else if (pal.headgear === 'udeng') {
      px(3, -10 + bob, 18, 4, '#F2EFE6');
    }
  }

  if (pal.glasses) {
    ctx.strokeStyle = '#181E2B';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x + 12), Math.round(y - 1 + bob), 6, 4);
  }

  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.restore();
  }
}

function drawObstacle(ctx, ob) {
  const x = Math.round(ob.x);
  const y = Math.round(ob.y);
  if (ob.kind === 'puddle') {
    ctx.fillStyle = '#4A90D9';
    ctx.fillRect(x, y + 6, ob.w, 6);
    ctx.fillStyle = '#8CC4FF';
    ctx.fillRect(x + 4, y + 7, ob.w - 10, 2);
  } else if (ob.kind === 'cone') {
    ctx.fillStyle = '#E8652B';
    ctx.fillRect(x + 4, y + 2, ob.w - 8, ob.h - 4);
    ctx.fillRect(x + 1, y + ob.h - 4, ob.w - 2, 4);
    ctx.fillStyle = '#FAFBFF';
    ctx.fillRect(x + 5, y + 7, ob.w - 10, 3);
  } else {
    // Batu kecil
    ctx.fillStyle = '#7E8696';
    ctx.fillRect(x + 2, y + 4, ob.w - 4, ob.h - 4);
    ctx.fillStyle = '#A7B0C0';
    ctx.fillRect(x + 4, y + 5, ob.w - 10, 3);
  }
}

function drawPickup(ctx, pk, tick) {
  const x = Math.round(pk.x);
  const y = Math.round(pk.y + Math.sin(tick * 7 + pk.phase) * 2.5);
  if (pk.kind === 'coin') {
    ctx.fillStyle = '#E09F1F';
    ctx.fillRect(x + 1, y + 1, 12, 12);
    ctx.fillStyle = '#FFD43B';
    ctx.fillRect(x + 3, y + 3, 8, 8);
    ctx.fillStyle = '#FFF7C2';
    ctx.fillRect(x + 5, y + 4, 3, 6);
  } else if (pk.kind === 'heart') {
    ctx.fillStyle = '#E0343C';
    ctx.fillRect(x + 2, y + 2, 4, 4);
    ctx.fillRect(x + 8, y + 2, 4, 4);
    ctx.fillRect(x + 1, y + 5, 12, 4);
    ctx.fillRect(x + 3, y + 9, 8, 3);
    ctx.fillRect(x + 5, y + 12, 4, 2);
  } else {
    // Tetes air segar
    ctx.fillStyle = '#2B59C3';
    ctx.fillRect(x + 5, y + 1, 4, 3);
    ctx.fillRect(x + 3, y + 4, 8, 5);
    ctx.fillRect(x + 2, y + 7, 10, 5);
    ctx.fillStyle = '#92C5FF';
    ctx.fillRect(x + 4, y + 6, 3, 4);
  }
}

export function mountFitnessRunnerGame(container, {
  state,
  activityId = 'jalan_santai',
  onFinish
}) {
  stopRunnerLoop();

  const act = getOutdoorActivityById(activityId) || getOutdoorActivityById('jalan_santai');
  const isJog = act.id === 'lari_pagi';
  const duration = act.durationSeconds || FITNESS_B1B_CONSTANTS.RUNNER_DURATION_SECONDS;
  const abroad = isCharacterAbroad(state);
  const pal = resolveRunnerPalette(state);

  container.innerHTML = `
    <div class="fit-mg-wrap">
      <div class="fit-mg-top">
        <div>
          <div class="fit-mg-title">${act.name}</div>
          <div class="fit-mg-sub">${abroad ? `Trotoar ${state.char?.country || 'Luar Negeri'}` : 'Lintasan Komplek dan Alun-Alun'} · ${act.tag}</div>
        </div>
        <button class="fit-skip-btn" id="btn-fit-runner-skip">Langsung Selesai</button>
      </div>

      <div class="fit-mg-hud">
        <span class="fit-mg-pill" id="fit-run-timer">${duration.toFixed(1)} dtk</span>
        <span class="fit-mg-pill good" id="fit-run-streak">Streak x1</span>
        <span class="fit-mg-pill" id="fit-run-coins">Koin 0</span>
      </div>

      <div class="fit-cv-frame">
        <canvas id="fit-runner-canvas" width="320" height="150" class="fit-pixel-cv fit-runner-cv"></canvas>
      </div>

      <div class="fit-mg-hint">
        Ketuk LOMPAT atau area lintasan untuk melompati rintangan dan memungut ikon kebugaran serta koin receh.
      </div>

      <button class="fit-action-pad fit-runner-pad" id="btn-fit-runner-jump" type="button">
        LOMPAT
      </button>
    </div>
  `;

  const canvas = container.querySelector('#fit-runner-canvas');
  const ctx2d = canvas.getContext('2d');
  const timerEl = container.querySelector('#fit-run-timer');
  const streakEl = container.querySelector('#fit-run-streak');
  const coinsEl = container.querySelector('#fit-run-coins');
  const jumpBtn = container.querySelector('#btn-fit-runner-jump');
  const skipBtn = container.querySelector('#btn-fit-runner-skip');

  const GROUND_Y = 86;
  const PLAYER_X = 48;
  const PLAYER_W = 24;
  const PLAYER_H = 36;
  const JUMP_VEL = -255;
  const GRAVITY = 720;

  let sessionFinished = false;
  let rafId = null;
  let lastTs = 0;
  let tick = 0;
  let timeLeft = duration;
  let scrollX = 0;
  let distanceMeters = 0;

  let playerY = GROUND_Y;
  let playerVy = 0;
  let jumpBufferTimer = 0;
  let invulnTimer = 0;
  let lastJumpTriggerTs = 0;

  let streak = 0;
  let bestStreak = 0;
  let healthPickups = 0;
  let coinsCollected = 0;
  let rawPoints = 0;
  let hitsTaken = 0;

  let obstacles = [];
  let pickups = [];
  let floatingTags = [];
  let nextObstacleIn = 1.1;
  let nextPickupIn = 0.55;

  const getStreakMult = (st) => (st >= 6 ? 3 : st >= 3 ? 2 : 1);

  const spawnTag = (x, y, text, color) => {
    floatingTags.push({ x, y, text, color, life: 0.75 });
  };

  const triggerJump = () => {
    if (sessionFinished) return;
    const now = performance.now();
    if (now - lastJumpTriggerTs < 45) return; // Anti double-fire
    lastJumpTriggerTs = now;
    jumpBufferTimer = 0.11; // 110ms input buffer
  };

  const onJumpPointerDown = (ev) => {
    ev.preventDefault();
    triggerJump();
  };

  const onCanvasPointerDown = (ev) => {
    ev.preventDefault();
    triggerJump();
  };

  const onKeyDown = (ev) => {
    if (sessionFinished) return;
    if (ev.code === 'Space' || ev.key === ' ' || ev.code === 'ArrowUp') {
      ev.preventDefault();
      triggerJump();
    }
  };

  const cleanup = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('keydown', onKeyDown);
    jumpBtn?.removeEventListener('pointerdown', onJumpPointerDown);
    canvas?.removeEventListener('pointerdown', onCanvasPointerDown);
    if (activeRunnerCleanup === cleanup) activeRunnerCleanup = null;
  };

  const finishOnce = (mode) => {
    if (sessionFinished) return;
    sessionFinished = true;
    cleanup();
    const score = mode === 'skip'
      ? 75
      : Math.max(35, Math.min(100, Math.round(52 + rawPoints * 2.2 + bestStreak * 2 - hitsTaken * 6)));
    safeSound(mode === 'skip' ? playClick : (score >= 70 ? playStamp : playGood));
    if (typeof onFinish === 'function') {
      onFinish({
        mode,
        score,
        bestStreak: mode === 'skip' ? 0 : bestStreak,
        coinsCollected: mode === 'skip' ? 0 : coinsCollected,
        distanceMeters: Math.max(150, Math.round(distanceMeters))
      });
    }
  };

  // Hanya pakai pointerdown dengan preventDefault (bukan click) untuk mencegah double-fire sentuh mobile
  jumpBtn.addEventListener('pointerdown', onJumpPointerDown);
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  skipBtn.addEventListener('click', () => finishOnce('skip'));
  window.addEventListener('keydown', onKeyDown);

  const loop = (ts) => {
    if (sessionFinished) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.06, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    tick += dt;

    timeLeft = Math.max(0, timeLeft - dt);
    timerEl.textContent = `${timeLeft.toFixed(1)} dtk`;

    const speed = act.scrollSpeed;
    scrollX += speed * dt;
    distanceMeters += act.metersPerSecond * dt;

    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

    // Eksekusi lompat jika di tanah dan ada jump buffer
    if (jumpBufferTimer > 0 && playerY >= GROUND_Y - 0.5) {
      playerVy = JUMP_VEL;
      jumpBufferTimer = 0;
      safeSound(playClick);
    }

    // Fisika vertikal karakter
    playerVy += GRAVITY * dt;
    playerY += playerVy * dt;
    if (playerY >= GROUND_Y) {
      playerY = GROUND_Y;
      playerVy = 0;
    }

    // Spawn rintangan ringan
    nextObstacleIn -= dt;
    if (nextObstacleIn <= 0 && timeLeft > 1.2) {
      const [minI, maxI] = act.obstacleInterval;
      nextObstacleIn = minI + Math.random() * (maxI - minI);
      const roll = Math.random();
      const kind = roll < 0.38 ? 'puddle' : roll < 0.72 ? 'cone' : 'rock';
      const w = kind === 'puddle' ? 24 : kind === 'cone' ? 16 : 18;
      const h = kind === 'puddle' ? 12 : kind === 'cone' ? 18 : 13;
      obstacles.push({
        kind,
        x: 332,
        y: 122 - h,
        w,
        h,
        hit: false
      });
    }

    // Spawn ikon pungut (jantung, air, dan koin receh)
    nextPickupIn -= dt;
    if (nextPickupIn <= 0 && timeLeft > 0.8) {
      const [minP, maxP] = act.pickupInterval;
      nextPickupIn = minP + Math.random() * (maxP - minP);
      const wantCoin = coinsCollected < 3 && Math.random() < 0.28;
      const kind = wantCoin ? 'coin' : (Math.random() < 0.5 ? 'heart' : 'water');
      const high = Math.random() < 0.55;
      pickups.push({
        kind,
        x: 332,
        y: high ? 62 : 96,
        w: 14,
        h: 14,
        phase: Math.random() * Math.PI * 2,
        taken: false
      });
    }

    // Hitbox pemain yang adil (lebih ramping dari sprite visual)
    const pLeft = PLAYER_X + 5;
    const pRight = PLAYER_X + PLAYER_W - 5;
    const pTop = playerY + 5;
    const pBottom = playerY + PLAYER_H - 3;

    // Gerakkan & cek tabrakan rintangan (hitbox rintangan diperkecil ~22%)
    for (const ob of obstacles) {
      ob.x -= speed * dt;
      if (!ob.hit && invulnTimer <= 0) {
        const insetX = ob.w * 0.22;
        const insetY = ob.h * 0.22;
        const oLeft = ob.x + insetX;
        const oRight = ob.x + ob.w - insetX;
        const oTop = ob.y + insetY;
        const oBottom = ob.y + ob.h;
        if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
          ob.hit = true;
          invulnTimer = 0.7;
          streak = 0;
          hitsTaken += 1;
          streakEl.textContent = 'Streak x1';
          spawnTag(PLAYER_X + 8, playerY - 6, 'Tersandung', '#E0343C');
          safeSound(playBad);
        }
      }
    }
    obstacles = obstacles.filter((ob) => ob.x + ob.w > -10);

    // Gerakkan & cek pungut ikon (hitbox pungut diperbesar ~18%)
    for (const pk of pickups) {
      pk.x -= speed * dt;
      if (!pk.taken) {
        const pad = 4;
        if (
          pRight + pad > pk.x &&
          pLeft - pad < pk.x + pk.w &&
          pBottom + pad > pk.y &&
          pTop - pad < pk.y + pk.h
        ) {
          pk.taken = true;
          streak += 1;
          if (streak > bestStreak) bestStreak = streak;
          const mult = getStreakMult(streak);
          if (pk.kind === 'coin') {
            coinsCollected += 1;
            rawPoints += mult;
            coinsEl.textContent = `Koin ${coinsCollected}`;
            spawnTag(pk.x, pk.y - 4, '+Koin', '#D48806');
          } else {
            healthPickups += 1;
            rawPoints += mult * 2;
            spawnTag(pk.x, pk.y - 4, mult > 1 ? `+Bugar x${mult}` : '+Bugar', '#17936B');
          }
          streakEl.textContent = `Streak x${mult}`;
          safeSound(playGood);
        }
      }
    }
    pickups = pickups.filter((pk) => !pk.taken && pk.x + pk.w > -10);

    // Update teks melayang
    floatingTags = floatingTags.filter((t) => {
      t.y -= 26 * dt;
      t.life -= dt;
      return t.life > 0;
    });

    // Gambar kanvas 2D pixel
    ctx2d.imageSmoothingEnabled = false;
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    drawRunnerBackground(ctx2d, canvas.width, canvas.height, scrollX, abroad, isJog);
    for (const ob of obstacles) drawObstacle(ctx2d, ob);
    for (const pk of pickups) drawPickup(ctx2d, pk, tick);
    drawRunnerChibi(ctx2d, PLAYER_X, playerY, pal, tick, playerY < GROUND_Y - 1, invulnTimer);

    for (const t of floatingTags) {
      ctx2d.save();
      ctx2d.globalAlpha = Math.max(0, Math.min(1, t.life / 0.75));
      ctx2d.fillStyle = t.color;
      ctx2d.font = 'bold 10px Nunito, sans-serif';
      ctx2d.textAlign = 'center';
      ctx2d.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx2d.restore();
    }

    // Indikator jarak tempuh di pojok kiri atas kanvas
    ctx2d.fillStyle = 'rgba(250, 251, 255, 0.88)';
    ctx2d.fillRect(6, 6, 78, 16);
    ctx2d.strokeStyle = '#1C2566';
    ctx2d.lineWidth = 1;
    ctx2d.strokeRect(6, 6, 78, 16);
    ctx2d.fillStyle = '#1C2566';
    ctx2d.font = 'bold 10px Nunito, sans-serif';
    ctx2d.textAlign = 'left';
    ctx2d.fillText(`${Math.round(distanceMeters)} m`, 11, 17);

    if (timeLeft <= 0) {
      finishOnce('manual');
      return;
    }

    rafId = requestAnimationFrame(loop);
  };

  activeRunnerCleanup = cleanup;
  rafId = requestAnimationFrame(loop);

  return { cleanup };
}

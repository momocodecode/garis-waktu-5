// Minigame Arcade "Ngojek 3-Jalur" (Sprint 5)
// Adaptasi kanvas 3-jalur dari fitness-runner-game.js:
// - Pengendara motor hijau + potret mini Avatar v2 karakter
// - 3 jalur jalanan kota (siang/malam), paket/orderan & tip bintang
// - Rintangan lokal: Lubang Jalan, Angkot Ngetem, Razia Tilang
// - Durasi singkat (22 detik), tombol sentuh besar Atas/Bawah/Ngebut + keyboard panah
// - Wajib menyediakan tombol "Selesaikan Instan (Skip Minigame)" sebelum mulai & saat main
// - Pembersihan requestAnimationFrame & event listener mutlak lewat stopOjolRunnerLoop()

import { renderAvatarToCanvas } from './avatar-v2-renderer.js?v=v45';
import { migrateLegacyAvatar } from '../engine/avatar-v2-engine.js?v=v45';
import { playClick, playGood, playBad, playStamp } from './sound-engine.js?v=v45';
import { esc } from './ui-config.js?v=v45';

const DURATION_SECONDS = 22;
const LANE_CENTERS = [64, 102, 140]; // 3 jalur jalanan kota di kanvas 320x168
const PLAYER_X = 52;

let activeOjolCleanup = null;

export function stopOjolRunnerLoop() {
  if (typeof activeOjolCleanup === 'function') {
    const fn = activeOjolCleanup;
    activeOjolCleanup = null;
    try { fn(); } catch { /* ignore */ }
  }
}

function safeSound(fn) {
  try { fn(); } catch { /* ignore */ }
}

function buildMiniAvatarCanvas(state) {
  if (typeof document === 'undefined') return null;
  try {
    const avCanvas = document.createElement('canvas');
    avCanvas.width = 40;
    avCanvas.height = 40;
    const c = state?.char || {};
    const avCfg = c.avatarConfig || migrateLegacyAvatar(c.avatar || {}, c.gender || 'L');
    renderAvatarToCanvas(avCanvas, avCfg, {
      age: c.age || 22,
      gender: c.gender || 'L',
      mood: 'happy',
      headgear: 'none'
    }, { size: 40 });
    return avCanvas;
  } catch {
    return null;
  }
}

function drawCityRoadBackground(g, W, H, scrollX, isNight, boostActive) {
  const px = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Langit & gedung kota (y: 0..40)
  px(0, 0, W, 40, isNight ? '#0F172A' : '#8ED1FC');
  if (isNight) {
    // Bulan & bintang
    px(282, 8, 12, 12, '#FEF08A');
    px(285, 8, 8, 8, '#0F172A');
    px(36, 9, 2, 2, '#E2E8F0');
    px(114, 14, 2, 2, '#E2E8F0');
    px(210, 7, 2, 2, '#E2E8F0');
  } else {
    px(278, 7, 16, 16, '#FDE047');
    px(281, 10, 10, 10, '#FEF9C3');
  }

  // Siluet gedung & ruko kota parallax
  const bldgShift = (scrollX * 0.28) % 160;
  for (let x = -bldgShift; x < W + 160; x += 160) {
    // Gedung tinggi
    px(x + 6, 12, 30, 28, isNight ? '#1E293B' : '#64748B');
    px(x + 11, 16, 5, 5, isNight ? '#FACC15' : '#E0F2FE');
    px(x + 22, 16, 5, 5, isNight ? '#FACC15' : '#E0F2FE');
    px(x + 11, 25, 5, 5, isNight ? '#38BDF8' : '#E0F2FE');
    px(x + 22, 25, 5, 5, isNight ? '#FACC15' : '#E0F2FE');
    // Ruko lokal
    px(x + 48, 20, 44, 20, isNight ? '#334155' : '#D97757');
    px(x + 46, 17, 48, 4, isNight ? '#0F766E' : '#15803D');
    px(x + 54, 25, 10, 8, isNight ? '#FDE68A' : '#FFF7ED');
    px(x + 70, 25, 16, 8, isNight ? '#BAE6FD' : '#FFF7ED');
    // Pohon pinggir jalan
    px(x + 118, 28, 5, 12, '#78350F');
    px(x + 110, 15, 21, 15, isNight ? '#14532D' : '#16A34A');
    // Lampu jalan
    px(x + 146, 14, 2, 26, '#475569');
    px(x + 142, 13, 10, 3, isNight ? '#FDE047' : '#CBD5E1');
  }

  // Trotoar atas & bawah
  px(0, 40, W, 6, isNight ? '#475569' : '#CBD5E1');
  px(0, 158, W, 10, isNight ? '#334155' : '#94A3B8');

  // Aspal 3 jalur (y: 46..158)
  px(0, 46, W, 112, isNight ? '#1F2937' : '#374151');
  // Strip zebra trotoar atas
  const curbShift = scrollX % 24;
  for (let x = -curbShift; x < W + 24; x += 24) {
    px(x, 44, 12, 2, '#F8FAFC');
    px(x + 12, 44, 12, 2, '#1E293B');
  }

  // Garis pemisah 3 jalur (y=83 dan y=121)
  const dashShift = scrollX % 38;
  for (let x = -dashShift; x < W + 38; x += 38) {
    px(x, 82, 20, 3, isNight ? '#FDE047' : '#F8FAFC');
    px(x, 120, 20, 3, isNight ? '#FDE047' : '#F8FAFC');
  }

  // Garis kecepatan saat Boost aktif
  if (boostActive) {
    g.fillStyle = 'rgba(74, 222, 128, 0.25)';
    for (let i = 0; i < 6; i++) {
      const sy = 50 + ((i * 21 + Math.floor(scrollX * 0.2)) % 102);
      const sx = W - ((scrollX * 2.4 + i * 73) % (W + 60));
      g.fillRect(Math.round(sx), sy, 28, 2);
    }
  }
}

function drawOjolRider(g, x, centerY, avatarCanvas, tick, invulnTimer, boostActive) {
  g.save();
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    g.globalAlpha = 0.45;
  }

  const bob = Math.sin(tick * (boostActive ? 28 : 18)) * 1.4;
  const y = Math.round(centerY + bob);

  // Bayangan motor
  g.fillStyle = 'rgba(2, 6, 23, 0.36)';
  g.beginPath();
  g.ellipse(x + 4, y + 14, 22, 5, 0, 0, Math.PI * 2);
  g.fill();

  // Api knalpot / garis angin saat Ngebut
  if (boostActive) {
    g.fillStyle = '#4ADE80';
    g.fillRect(x - 28, y + 4, 12, 4);
    g.fillStyle = '#FEF08A';
    g.fillRect(x - 23, y + 5, 8, 2);
  }

  // Roda belakang & depan
  const wheelAngle = (tick * (boostActive ? 24 : 14)) % (Math.PI * 2);
  for (const wx of [x - 10, x + 17]) {
    g.fillStyle = '#0F172A';
    g.beginPath();
    g.arc(wx, y + 10, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#CBD5E1';
    g.beginPath();
    g.arc(wx, y + 10, 3, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#64748B';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(wx + Math.cos(wheelAngle) * 5, y + 10 + Math.sin(wheelAngle) * 5);
    g.lineTo(wx - Math.cos(wheelAngle) * 5, y + 10 - Math.sin(wheelAngle) * 5);
    g.stroke();
  }

  // Bodi motor bebek/matic hijau khas ojol
  g.fillStyle = '#15803D';
  g.fillRect(x - 12, y + 1, 28, 8);
  g.fillStyle = '#22C55E';
  g.fillRect(x + 8, y - 6, 11, 13);
  // Lampu depan kuning
  g.fillStyle = '#FEF08A';
  g.fillRect(x + 19, y - 3, 4, 5);
  // Stang
  g.fillStyle = '#0F172A';
  g.fillRect(x + 11, y - 9, 4, 3);

  // Tas boks pesanan Ngojek di jok belakang
  g.fillStyle = '#16A34A';
  g.fillRect(x - 18, y - 10, 13, 12);
  g.strokeStyle = '#DCFCE7';
  g.lineWidth = 1;
  g.strokeRect(x - 18, y - 10, 13, 12);

  // Jaket hijau pengemudi
  g.fillStyle = '#00AA13';
  g.fillRect(x - 4, y - 10, 14, 12);
  g.fillStyle = '#0F172A';
  g.fillRect(x - 4, y - 4, 14, 2); // strip jaket
  // Lengan ke stang
  g.fillStyle = '#00AA13';
  g.fillRect(x + 6, y - 8, 8, 4);

  // Potret mini Avatar v2 di atas jaket (bingkai helm ojol hijau)
  const avX = x + 3;
  const avY = y - 17;
  const avR = 11;
  g.fillStyle = '#00AA13';
  g.beginPath();
  g.arc(avX, avY, avR + 2, 0, Math.PI * 2);
  g.fill();

  if (avatarCanvas) {
    g.save();
    g.beginPath();
    g.arc(avX, avY, avR, 0, Math.PI * 2);
    g.clip();
    g.drawImage(avatarCanvas, avX - avR, avY - avR, avR * 2, avR * 2);
    g.restore();
  } else {
    g.fillStyle = '#F6D3B3';
    g.beginPath();
    g.arc(avX, avY, avR - 1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1E293B';
    g.fillRect(avX + 2, avY - 2, 3, 3);
  }

  // Rim helm hijau bagian atas agar terlihat jelas pengendara Ngojek
  g.strokeStyle = '#15803D';
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(avX, avY, avR + 1, Math.PI * 1.05, Math.PI * 1.95);
  g.stroke();

  g.restore();
}

function drawOjolObstacle(g, ob) {
  const x = Math.round(ob.x);
  const cy = Math.round(LANE_CENTERS[ob.lane]);

  if (ob.kind === 'lubang') {
    // Lubang jalan berair
    g.fillStyle = '#111827';
    g.beginPath();
    g.ellipse(x + 14, cy + 4, 14, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#9CA3AF';
    g.lineWidth = 1.2;
    g.stroke();
    g.fillStyle = '#38BDF8';
    g.beginPath();
    g.ellipse(x + 15, cy + 5, 8, 3.5, 0, 0, Math.PI * 2);
    g.fill();
  } else if (ob.kind === 'angkot') {
    // Angkot ngetem biru muda khas jalanan kota
    g.fillStyle = 'rgba(2, 6, 23, 0.35)';
    g.fillRect(x + 2, cy + 10, 36, 4);
    g.fillStyle = '#0EA5E9';
    g.fillRect(x, cy - 11, 38, 21);
    g.fillStyle = '#F8FAFC';
    g.fillRect(x, cy - 11, 38, 4); // atap putih
    g.fillStyle = '#BAE6FD';
    g.fillRect(x + 4, cy - 6, 10, 7);
    g.fillRect(x + 17, cy - 6, 10, 7);
    g.fillRect(x + 30, cy - 6, 6, 7);
    // Lampu sein hazard menyala
    g.fillStyle = '#F59E0B';
    g.fillRect(x, cy + 3, 3, 4);
    g.fillStyle = '#EF4444';
    g.fillRect(x, cy - 1, 3, 3);
    // Roda angkot
    g.fillStyle = '#0F172A';
    g.beginPath();
    g.arc(x + 9, cy + 10, 4.5, 0, Math.PI * 2);
    g.arc(x + 29, cy + 10, 4.5, 0, Math.PI * 2);
    g.fill();
  } else {
    // Razia tilang: cone oranye + papan RAZIA
    g.fillStyle = '#F97316';
    g.beginPath();
    g.moveTo(x + 8, cy - 10);
    g.lineTo(x + 16, cy + 10);
    g.lineTo(x, cy + 10);
    g.closePath();
    g.fill();
    g.fillStyle = '#F8FAFC';
    g.fillRect(x + 4, cy - 1, 8, 3);
    // Papan rambu kecil di sebelah cone
    g.fillStyle = '#EF4444';
    g.fillRect(x + 17, cy - 11, 14, 14);
    g.fillStyle = '#FFFFFF';
    g.fillRect(x + 19, cy - 6, 10, 4);
    g.fillStyle = '#CBD5E1';
    g.fillRect(x + 23, cy + 3, 2, 8);
  }
}

function drawOjolPickup(g, pk, tick) {
  const x = Math.round(pk.x);
  const bob = Math.sin(tick * 7 + pk.phase) * 2.5;
  const cy = Math.round(LANE_CENTERS[pk.lane] + bob);

  if (pk.kind === 'star') {
    // Tip bintang emas
    g.save();
    g.translate(x + 10, cy);
    g.fillStyle = '#FACC15';
    g.strokeStyle = '#B45309';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const r = 9;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  } else {
    // Paket / Orderan kardus dengan pita hijau
    g.fillStyle = '#D97706';
    g.fillRect(x + 2, cy - 8, 16, 16);
    g.fillStyle = '#F59E0B';
    g.fillRect(x + 3, cy - 7, 14, 7);
    g.fillStyle = '#22C55E';
    g.fillRect(x + 8, cy - 8, 4, 16);
    g.fillRect(x + 2, cy - 2, 16, 3);
    g.strokeStyle = '#78350F';
    g.lineWidth = 1;
    g.strokeRect(x + 2, cy - 8, 16, 16);
  }
}

export function mountOjolRunnerGame(container, {
  state,
  onFinish,
  onCancel
}) {
  stopOjolRunnerLoop();

  const rating = Number(state?.phone?.ojolRating || 4.75).toFixed(2);
  const trips = Math.max(0, Math.round(state?.phone?.ojolTripsTotal || 0));
  const isNightInit = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'album-night';

  const renderBriefing = () => {
    container.innerHTML = `
      <div class="ojol-wrap">
        <div class="ojol-brief-head">
          <div>
            <div class="ojol-title">Shift Mitra Ngojek (3-Jalur)</div>
            <div class="ojol-sub">Rating Driver ★ ${esc(rating)} · Total ${trips} order · Durasi ${DURATION_SECONDS} dtk</div>
          </div>
          ${typeof onCancel === 'function' ? `<button type="button" class="btn-sec ojol-close-x" id="btn-ojol-cancel" aria-label="Batal">×</button>` : ''}
        </div>

        <div class="ojol-legend-grid">
          <div class="ojol-legend-card is-good">
            <strong>Kumpulkan</strong>
            <span>📦 Paket/Orderan (+Skor &amp; Bonus)</span>
            <span>⭐ Tip Bintang (+Tip Tinggi)</span>
          </div>
          <div class="ojol-legend-card is-bad">
            <strong>Hindari</strong>
            <span>🕳️ Lubang Jalan · 🚐 Angkot Ngetem</span>
            <span>🚧 Razia Tilang (Kurangi Skor)</span>
          </div>
        </div>

        <div class="ojol-brief-note">
          Gunakan tombol sentuh <strong>Atas</strong>, <strong>Bawah</strong>, &amp; <strong>Ngebut (Boost)</strong> (atau tombol panah / Spasi). Skor tinggi menaikkan penghasilan &amp; rating driver!
        </div>

        <div class="ojol-brief-actions">
          <button type="button" class="btn-primary ojol-start-btn" id="btn-ojol-start">Mulai Shift Arcade (${DURATION_SECONDS} dtk)</button>
          <button type="button" class="btn-sec ojol-skip-btn" id="btn-ojol-skip-pre">Selesaikan Instan (Skip Minigame)</button>
        </div>
      </div>
    `;

    container.querySelector('#btn-ojol-cancel')?.addEventListener('click', () => {
      stopOjolRunnerLoop();
      if (typeof onCancel === 'function') onCancel();
    });
    container.querySelector('#btn-ojol-skip-pre')?.addEventListener('click', () => {
      stopOjolRunnerLoop();
      safeSound(playClick);
      if (typeof onFinish === 'function') onFinish({ mode: 'skip' });
    });
    container.querySelector('#btn-ojol-start')?.addEventListener('click', () => {
      safeSound(playClick);
      startArcadeRun();
    });
  };

  const startArcadeRun = () => {
    stopOjolRunnerLoop();
    let isNight = isNightInit;
    const avatarCanvas = buildMiniAvatarCanvas(state);

    container.innerHTML = `
      <div class="ojol-wrap">
        <div class="ojol-top-bar">
          <div>
            <div class="ojol-title">Ngojek 3-Jalur</div>
            <div class="ojol-sub" id="ojol-scene-lbl">${isNight ? 'Shift Malam Kota' : 'Shift Siang Kota'}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="fit-skip-btn" id="btn-ojol-time-toggle" title="Ganti Siang/Malam">${isNight ? '☀️' : '🌙'}</button>
            <button type="button" class="fit-skip-btn" id="btn-ojol-skip-live">Selesaikan Instan</button>
          </div>
        </div>

        <div class="ojol-hud">
          <span class="fit-mg-pill" id="ojol-hud-time">${DURATION_SECONDS.toFixed(1)} dtk</span>
          <span class="fit-mg-pill good" id="ojol-hud-score">Skor 60</span>
          <span class="fit-mg-pill" id="ojol-hud-orders">📦 0 · ⭐ 0</span>
        </div>

        <div class="ojol-cv-frame">
          <canvas id="ojol-runner-canvas" width="320" height="168" class="ojol-cv"></canvas>
        </div>

        <div class="ojol-controls">
          <button type="button" class="ojol-btn ojol-btn-lane" id="btn-ojol-up">▲ Atas</button>
          <button type="button" class="ojol-btn ojol-btn-lane" id="btn-ojol-down">▼ Bawah</button>
          <button type="button" class="ojol-btn ojol-btn-boost" id="btn-ojol-boost">⚡ Ngebut (Boost)</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#ojol-runner-canvas');
    const ctx2d = canvas.getContext('2d');
    const timeEl = container.querySelector('#ojol-hud-time');
    const scoreEl = container.querySelector('#ojol-hud-score');
    const ordersEl = container.querySelector('#ojol-hud-orders');
    const sceneEl = container.querySelector('#ojol-scene-lbl');
    const btnUp = container.querySelector('#btn-ojol-up');
    const btnDown = container.querySelector('#btn-ojol-down');
    const btnBoost = container.querySelector('#btn-ojol-boost');
    const btnSkip = container.querySelector('#btn-ojol-skip-live');
    const btnTimeToggle = container.querySelector('#btn-ojol-time-toggle');

    let sessionFinished = false;
    let rafId = null;
    let lastTs = 0;
    let tick = 0;
    let timeLeft = DURATION_SECONDS;
    let scrollX = 0;

    let lane = 1; // 0 = atas, 1 = tengah, 2 = bawah
    let playerY = LANE_CENTERS[lane];
    let invulnTimer = 0;
    let boostTimer = 0;
    let boostCooldown = 0;
    let lastInputTs = 0;

    let rawScore = 60;
    let ordersDelivered = 0;
    let starsCollected = 0;
    let hitsTaken = 0;

    let obstacles = [];
    let pickups = [];
    let floatingTags = [];
    let nextObstacleIn = 0.95;
    let nextPickupIn = 0.55;

    const spawnTag = (x, y, text, color) => {
      floatingTags.push({ x, y, text, color, life: 0.78 });
    };

    const moveLane = (delta) => {
      if (sessionFinished) return;
      const now = performance.now();
      if (now - lastInputTs < 55) return;
      lastInputTs = now;
      const next = Math.max(0, Math.min(2, lane + delta));
      if (next !== lane) {
        lane = next;
        safeSound(playClick);
      }
    };

    const triggerBoost = () => {
      if (sessionFinished) return;
      if (boostTimer > 0 || boostCooldown > 0) return;
      boostTimer = 1.6;
      boostCooldown = 3.2;
      spawnTag(PLAYER_X + 8, playerY - 22, 'NGEBUT x2!', '#4ADE80');
      safeSound(playGood);
    };

    const onUpDown = (ev) => { ev.preventDefault(); moveLane(-1); };
    const onDownDown = (ev) => { ev.preventDefault(); moveLane(1); };
    const onBoostDown = (ev) => { ev.preventDefault(); triggerBoost(); };

    const onKeyDown = (ev) => {
      if (sessionFinished) return;
      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        ev.preventDefault();
        moveLane(-1);
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        ev.preventDefault();
        moveLane(1);
      } else if (ev.code === 'Space' || ev.code === 'ArrowRight' || ev.code === 'KeyD') {
        ev.preventDefault();
        triggerBoost();
      }
    };

    const cleanup = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('keydown', onKeyDown);
      btnUp?.removeEventListener('pointerdown', onUpDown);
      btnDown?.removeEventListener('pointerdown', onDownDown);
      btnBoost?.removeEventListener('pointerdown', onBoostDown);
      if (activeOjolCleanup === cleanup) activeOjolCleanup = null;
    };

    const finishOnce = (mode) => {
      if (sessionFinished) return;
      sessionFinished = true;
      cleanup();
      const finalScore = mode === 'skip'
        ? 70
        : Math.max(25, Math.min(160, Math.round(rawScore)));
      safeSound(mode === 'skip' ? playClick : (finalScore >= 95 ? playStamp : playGood));
      if (typeof onFinish === 'function') {
        onFinish({
          mode,
          score: finalScore,
          ordersDelivered: mode === 'skip' ? 0 : ordersDelivered,
          starsCollected: mode === 'skip' ? 0 : starsCollected,
          hitsTaken: mode === 'skip' ? 0 : hitsTaken
        });
      }
    };

    btnUp.addEventListener('pointerdown', onUpDown);
    btnDown.addEventListener('pointerdown', onDownDown);
    btnBoost.addEventListener('pointerdown', onBoostDown);
    btnSkip.addEventListener('click', () => finishOnce('skip'));
    btnTimeToggle?.addEventListener('click', () => {
      isNight = !isNight;
      if (sceneEl) sceneEl.textContent = isNight ? 'Shift Malam Kota' : 'Shift Siang Kota';
      btnTimeToggle.textContent = isNight ? '☀️' : '🌙';
    });
    window.addEventListener('keydown', onKeyDown);

    const loop = (ts) => {
      if (sessionFinished) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.06, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      tick += dt;

      timeLeft = Math.max(0, timeLeft - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
      if (boostCooldown > 0 && boostTimer <= 0) boostCooldown = Math.max(0, boostCooldown - dt);

      const boostActive = boostTimer > 0;
      const baseSpeed = 148 + ((DURATION_SECONDS - timeLeft) * 2.2);
      const speed = boostActive ? baseSpeed * 1.55 : baseSpeed;
      scrollX += speed * dt;

      // Interpolasi perpindahan jalur yang mulus
      const targetY = LANE_CENTERS[lane];
      playerY += (targetY - playerY) * Math.min(1, dt * 18);

      // Update label tombol boost
      if (btnBoost) {
        if (boostActive) {
          btnBoost.textContent = `⚡ NGEBUT (${boostTimer.toFixed(1)}s)`;
          btnBoost.disabled = true;
        } else if (boostCooldown > 0) {
          btnBoost.textContent = `⚡ Isi (${boostCooldown.toFixed(1)}s)`;
          btnBoost.disabled = true;
        } else {
          btnBoost.textContent = '⚡ Ngebut (Boost)';
          btnBoost.disabled = false;
        }
      }

      // Spawn rintangan lokal
      nextObstacleIn -= dt;
      if (nextObstacleIn <= 0 && timeLeft > 1.3) {
        nextObstacleIn = 0.82 + Math.random() * 0.58;
        const obLane = Math.floor(Math.random() * 3);
        const r = Math.random();
        const kind = r < 0.36 ? 'lubang' : r < 0.72 ? 'angkot' : 'razia';
        const w = kind === 'angkot' ? 38 : kind === 'razia' ? 30 : 28;
        obstacles.push({ kind, lane: obLane, x: 336, w, hit: false });
      }

      // Spawn paket/orderan & tip bintang di jalur yang aman
      nextPickupIn -= dt;
      if (nextPickupIn <= 0 && timeLeft > 0.7) {
        nextPickupIn = 0.62 + Math.random() * 0.42;
        const busyLanes = new Set(obstacles.filter((o) => o.x > 250).map((o) => o.lane));
        const freeLanes = [0, 1, 2].filter((l) => !busyLanes.has(l));
        const pkLane = freeLanes.length
          ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
          : Math.floor(Math.random() * 3);
        const kind = Math.random() < 0.32 ? 'star' : 'paket';
        pickups.push({
          kind,
          lane: pkLane,
          x: 336,
          w: 20,
          phase: Math.random() * Math.PI * 2,
          taken: false
        });
      }

      // Cek tabrakan rintangan
      const pLeft = PLAYER_X - 10;
      const pRight = PLAYER_X + 18;
      for (const ob of obstacles) {
        const obSpeed = ob.kind === 'angkot' ? speed * 0.84 : speed;
        ob.x -= obSpeed * dt;
        if (!ob.hit && invulnTimer <= 0 && Math.abs(playerY - LANE_CENTERS[ob.lane]) < 15) {
          if (pRight > ob.x + 5 && pLeft < ob.x + ob.w - 5) {
            ob.hit = true;
            invulnTimer = 0.85;
            hitsTaken += 1;
            const penalty = ob.kind === 'razia' ? 12 : ob.kind === 'angkot' ? 10 : 8;
            rawScore = Math.max(20, rawScore - penalty);
            const tagTxt = ob.kind === 'razia' ? 'Kena Razia!' : ob.kind === 'angkot' ? 'Ngerem Angkot!' : 'Hantam Lubang!';
            spawnTag(PLAYER_X + 12, playerY - 18, tagTxt, '#F87171');
            safeSound(playBad);
          }
        }
      }
      obstacles = obstacles.filter((ob) => ob.x + ob.w > -20);

      // Cek pungut paket & bintang
      for (const pk of pickups) {
        pk.x -= speed * dt;
        if (!pk.taken && Math.abs(playerY - LANE_CENTERS[pk.lane]) < 19) {
          if (pRight + 6 > pk.x && pLeft - 4 < pk.x + pk.w) {
            pk.taken = true;
            const mult = boostActive ? 2 : 1;
            if (pk.kind === 'star') {
              starsCollected += 1;
              rawScore += 10 * mult;
              spawnTag(pk.x + 8, LANE_CENTERS[pk.lane] - 12, boostActive ? '+Tip ★ x2' : '+Tip ★', '#FACC15');
            } else {
              ordersDelivered += 1;
              rawScore += 7 * mult;
              spawnTag(pk.x + 8, LANE_CENTERS[pk.lane] - 12, boostActive ? '+Order x2' : '+Order', '#4ADE80');
            }
            safeSound(playGood);
          }
        }
      }
      pickups = pickups.filter((pk) => !pk.taken && pk.x + pk.w > -16);

      // Floating tags
      floatingTags = floatingTags.filter((t) => {
        t.y -= 28 * dt;
        t.life -= dt;
        return t.life > 0;
      });

      // Update HUD
      if (timeEl) timeEl.textContent = `${timeLeft.toFixed(1)} dtk`;
      if (scoreEl) scoreEl.textContent = `Skor ${Math.round(rawScore)}`;
      if (ordersEl) ordersEl.textContent = `📦 ${ordersDelivered} · ⭐ ${starsCollected}`;

      // Render kanvas
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      drawCityRoadBackground(ctx2d, canvas.width, canvas.height, scrollX, isNight, boostActive);

      // Gambar entitas berurutan berdasarkan jalur (top -> bottom) agar depth rapi
      for (let l = 0; l < 3; l++) {
        for (const ob of obstacles) {
          if (ob.lane === l) drawOjolObstacle(ctx2d, ob);
        }
        for (const pk of pickups) {
          if (pk.lane === l) drawOjolPickup(ctx2d, pk, tick);
        }
        if (lane === l) {
          drawOjolRider(ctx2d, PLAYER_X, playerY, avatarCanvas, tick, invulnTimer, boostActive);
        }
      }

      for (const t of floatingTags) {
        ctx2d.save();
        ctx2d.globalAlpha = Math.max(0, Math.min(1, t.life / 0.78));
        ctx2d.font = 'bold 10.5px Nunito, sans-serif';
        ctx2d.textAlign = 'center';
        ctx2d.fillStyle = '#0F172A';
        ctx2d.fillText(t.text, Math.round(t.x) + 1, Math.round(t.y) + 1);
        ctx2d.fillStyle = t.color;
        ctx2d.fillText(t.text, Math.round(t.x), Math.round(t.y));
        ctx2d.restore();
      }

      if (timeLeft <= 0) {
        finishOnce('arcade');
        return;
      }

      rafId = requestAnimationFrame(loop);
    };

    activeOjolCleanup = cleanup;
    rafId = requestAnimationFrame(loop);
  };

  renderBriefing();
  return { cleanup: stopOjolRunnerLoop };
}

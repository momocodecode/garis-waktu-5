// =====================================================================
// MICRO-GAME MANCING GALATAMA (~15 DETIK TIMING BAR + OPSI AUTO/LEWATI)
// =====================================================================

let activeFishingRaf = null;
let activeFishingTimer = null;

export function stopFishingLoop() {
  if (activeFishingRaf) {
    cancelAnimationFrame(activeFishingRaf);
    activeFishingRaf = null;
  }
  if (activeFishingTimer) {
    clearInterval(activeFishingTimer);
    activeFishingTimer = null;
  }
}

export function mountFishingMinigame(container, { state, onFinish, onCancel } = {}) {
  stopFishingLoop();
  if (!container) return;

  const MAX_TIME_SEC = 15;
  const TOTAL_CASTS = 3;
  let timeLeft = MAX_TIME_SEC;
  let castIdx = 0;
  let hits = 0;
  let perfects = 0;
  let finished = false;

  // Bar position 0..100 oscillating
  let pos = 12;
  let dir = 1;
  let speed = 78; // units per sec
  let zoneStart = 34;
  let zoneEnd = 66;
  let perfectStart = 45;
  let perfectEnd = 55;
  let lastTs = 0;

  const randomizeZone = (castNumber) => {
    const width = Math.max(22, 32 - castNumber * 4);
    const center = 26 + Math.floor(Math.random() * 48);
    zoneStart = Math.max(10, center - Math.floor(width / 2));
    zoneEnd = Math.min(90, zoneStart + width);
    const mid = (zoneStart + zoneEnd) / 2;
    perfectStart = mid - 5;
    perfectEnd = mid + 5;
    speed = 76 + castNumber * 18;
  };
  randomizeZone(0);

  const isAbroadFish = Boolean(state?.char?.country && state.char.country !== 'Indonesia');
  const fishHeading = isAbroadFish ? '🎣 Memancing Danau / Laut' : '🎣 Mancing Galatama';

  container.innerHTML = `
    <div class="fishing-wrap">
      <div class="fishing-head">
        <div>
          <div class="fishing-title">${fishHeading}</div>
          <div class="fishing-sub">Tarik kail saat pelampung masuk zona hijau atau emas!</div>
        </div>
        <button type="button" class="bl-close-x" id="fish-cancel" style="color:var(--text-main);border-color:var(--border);background:var(--bg-card-2);">×</button>
      </div>

      <div class="fishing-hud">
        <span class="fishing-pill">⏱️ <strong id="fish-timer">${MAX_TIME_SEC} dtk</strong></span>
        <span class="fishing-pill">🎯 Lemparan <strong id="fish-cast">1/${TOTAL_CASTS}</strong></span>
        <span class="fishing-pill">🐟 Strike <strong id="fish-hits">0</strong></span>
      </div>

      <div class="fishing-pond">
        <div class="fishing-water-wave"></div>
        <div class="fishing-bobber" id="fish-bobber">🎣</div>
        <div class="fishing-feedback" id="fish-feedback">Tunggu momen tepat lalu tekan Tarik Kail!</div>
      </div>

      <div class="fishing-track-wrap">
        <div class="fishing-track" id="fish-track">
          <div class="fishing-zone-ok" id="fish-zone-ok"></div>
          <div class="fishing-zone-gold" id="fish-zone-gold"></div>
          <div class="fishing-cursor" id="fish-cursor"></div>
        </div>
        <div class="fishing-legend">
          <span>🟢 Tangkap</span>
          <span>🟡 Jackpot Babon</span>
        </div>
      </div>

      <div class="fishing-actions">
        <button type="button" class="btn-primary fishing-pull-btn" id="fish-pull">🎣 Tarik Kail! (Spasi)</button>
        <button type="button" class="btn-sec" id="fish-auto">⚡ Lewati / Auto Mancing</button>
      </div>
    </div>
  `;

  const timerEl = container.querySelector('#fish-timer');
  const castEl = container.querySelector('#fish-cast');
  const hitsEl = container.querySelector('#fish-hits');
  const bobberEl = container.querySelector('#fish-bobber');
  const feedbackEl = container.querySelector('#fish-feedback');
  const zoneOkEl = container.querySelector('#fish-zone-ok');
  const zoneGoldEl = container.querySelector('#fish-zone-gold');
  const cursorEl = container.querySelector('#fish-cursor');
  const pullBtn = container.querySelector('#fish-pull');
  const autoBtn = container.querySelector('#fish-auto');
  const cancelBtn = container.querySelector('#fish-cancel');

  const paintZones = () => {
    if (zoneOkEl) {
      zoneOkEl.style.left = `${zoneStart}%`;
      zoneOkEl.style.width = `${zoneEnd - zoneStart}%`;
    }
    if (zoneGoldEl) {
      zoneGoldEl.style.left = `${perfectStart}%`;
      zoneGoldEl.style.width = `${perfectEnd - perfectStart}%`;
    }
  };
  paintZones();

  const keyHandler = (ev) => {
    if (finished) return;
    if (ev.code === 'Space' || ev.key === ' ') {
      ev.preventDefault();
      handlePull();
    }
  };

  const cleanup = () => {
    stopFishingLoop();
    window.removeEventListener('keydown', keyHandler);
  };

  const finishGame = (isAuto = false) => {
    if (finished) return;
    finished = true;
    cleanup();
    if (typeof onFinish === 'function') {
      onFinish({
        hits,
        perfects,
        casts: Math.max(castIdx, isAuto ? TOTAL_CASTS : castIdx),
        auto: Boolean(isAuto)
      });
    }
  };

  const handlePull = () => {
    if (finished) return;
    castIdx += 1;
    if (pos >= perfectStart && pos <= perfectEnd) {
      hits += 1;
      perfects += 1;
      if (feedbackEl) feedbackEl.textContent = '✨ STRIKE BABON! Tarikan sempurna di zona emas!';
      if (bobberEl) bobberEl.textContent = '🐠';
    } else if (pos >= zoneStart && pos <= zoneEnd) {
      hits += 1;
      if (feedbackEl) feedbackEl.textContent = '🐟 Kena! Ikan berhasil ditarik ke jaring!';
      if (bobberEl) bobberEl.textContent = '🐟';
    } else {
      if (feedbackEl) feedbackEl.textContent = '💦 Meleset! Umpan cuma disenggol ikan kecil.';
      if (bobberEl) bobberEl.textContent = '💦';
    }
    if (hitsEl) hitsEl.textContent = String(hits);

    if (castIdx >= TOTAL_CASTS) {
      if (pullBtn) pullBtn.disabled = true;
      setTimeout(() => finishGame(false), 380);
      return;
    }

    if (castEl) castEl.textContent = `${castIdx + 1}/${TOTAL_CASTS}`;
    randomizeZone(castIdx);
    paintZones();
  };

  const tick = (ts) => {
    if (finished) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    pos += dir * speed * dt;
    if (pos >= 98) {
      pos = 98;
      dir = -1;
    } else if (pos <= 2) {
      pos = 2;
      dir = 1;
    }
    if (cursorEl) cursorEl.style.left = `${pos}%`;
    activeFishingRaf = requestAnimationFrame(tick);
  };

  activeFishingTimer = setInterval(() => {
    if (finished) return;
    timeLeft = Math.max(0, timeLeft - 1);
    if (timerEl) timerEl.textContent = `${timeLeft} dtk`;
    if (timeLeft <= 0) {
      finishGame(false);
    }
  }, 1000);

  activeFishingRaf = requestAnimationFrame(tick);
  window.addEventListener('keydown', keyHandler);

  pullBtn?.addEventListener('click', handlePull);
  autoBtn?.addEventListener('click', () => finishGame(true));
  cancelBtn?.addEventListener('click', () => {
    if (finished) return;
    finished = true;
    cleanup();
    if (typeof onCancel === 'function') onCancel();
  });
}

const CACHE_NAME = 'garis-hidup-assets-v45';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/backgrounds/alun_alun.jpg',
  './assets/backgrounds/angkringan_malam.jpg',
  './assets/backgrounds/ibadah.jpg',
  './assets/backgrounds/kamar_bayi.jpg',
  './assets/backgrounds/kantor.jpg',
  './assets/backgrounds/kelas_lama.jpg',
  './assets/backgrounds/kelas_modern.jpg',
  './assets/backgrounds/penjara.jpg',
  './assets/backgrounds/puskesmas.jpg',
  './assets/backgrounds/rumah_pagi.jpg',
  './assets/backgrounds/warnet.jpg',
  './styles/album.css',
  './styles/app.css',
  './styles/fitness.css',
  './styles/phone.css',
  './styles/social-juice.css',
  './styles/tokens.css',
  './data/abroad-jobs-data.js',
  './data/activities-data.js',
  './data/admission-rules-data.js',
  './data/assets-shop-data.js',
  './data/avatar-v2-data.js',
  './data/birth-quiz-data.js',
  './data/career-assets-data.js',
  './data/career-edu-config.js',
  './data/career-progression-data.js',
  './data/cities-data.js',
  './data/degree-career-rules.js',
  './data/education-data.js',
  './data/eras.js',
  './data/family-dynamics-data.js',
  './data/finance-data.js',
  './data/fitness-data.js',
  './data/fitness-shop-clubs-data.js',
  './data/future-plans-data.js',
  './data/gameplay-config.js',
  './data/journal-templates-data.js',
  './data/les-data.js',
  './data/names.js',
  './data/olympiad-data.js',
  './data/partner-interactions-data.js',
  './data/phase-events-bank-a.js',
  './data/phase-events-bank-b.js',
  './data/phone-apps-data.js',
  './data/preturn-questions-data.js',
  './data/quiz-base-kuliah.js',
  './data/quiz-base-sekolah.js',
  './data/quiz-extra-kuliah-a.js',
  './data/quiz-extra-kuliah-b.js',
  './data/quiz-extra-sd.js',
  './data/quiz-extra-sma-smk.js',
  './data/quiz-extra-smp.js',
  './data/random-events-data.js',
  './data/relationships-data.js',
  './data/schedule-data.js',
  './data/schools-national-data.js',
  './data/sim-data.js',
  './data/skills-data.js',
  './data/social-interactions-core.js',
  './data/social-sims-data.js',
  './data/stat-balance-config.js',
  './data/subject-quiz-bank.js',
  './data/visa-rules-data.js',
  './data/work-events-data.js',
  './engine/abroad-engine.js',
  './engine/activity-engine.js',
  './engine/admission-engine.js',
  './engine/assets-shop-engine.js',
  './engine/avatar-v2-engine.js',
  './engine/career-assets-engine.js',
  './engine/causal-engine.js',
  './engine/credit-pinjol-engine.js',
  './engine/education-engine.js',
  './engine/events-engine.js',
  './engine/finance-engine.js',
  './engine/fitness-engine.js',
  './engine/funding.js',
  './engine/future-plans-engine.js',
  './engine/journal.js',
  './engine/les-engine.js',
  './engine/license-engine.js',
  './engine/lifestyle-decay.js',
  './engine/npc-evolution.js',
  './engine/partner-engine.js',
  './engine/phase-events-engine.js',
  './engine/phone-engine.js',
  './engine/quiz-assist.js',
  './engine/relationship-engine.js',
  './engine/report-card-engine.js',
  './engine/rng.js',
  './engine/rules.js',
  './engine/schedule-engine.js',
  './engine/settings-engine.js',
  './engine/social-interaction-engine.js',
  './engine/stat-balance-engine.js',
  './engine/state.js',
  './engine/storage.js',
  './engine/student-housing-engine.js',
  './engine/systemic-logic.js',
  './engine/time-loop.js',
  './engine/underworld-engine.js',
  './engine/wni-adult-engine.js',
  './engine/work-events-engine.js',
  './ui/abroad-emigration-ui.js',
  './ui/abroad-tuition-modals.js',
  './ui/admission-form-modal.js',
  './ui/album-animator.js',
  './ui/app.js',
  './ui/assets-modals.js',
  './ui/avatar-customizer-modal.js',
  './ui/avatar-v2-renderer.js',
  './ui/city-banner-canvas.js',
  './ui/diploma-modal.js',
  './ui/doodle-icons.js',
  './ui/edu-school-picker.js',
  './ui/event-illustrations.js',
  './ui/fishing-minigame.js',
  './ui/fitness-hub.js',
  './ui/fitness-minigames.js',
  './ui/fitness-runner-game.js',
  './ui/grad-study-modal.js',
  './ui/indonesia-map.js',
  './ui/laptop-modal.js',
  './ui/modals.js',
  './ui/npc-interaction-modal.js',
  './ui/ojol-runner-game.js',
  './ui/olympiad-games.js',
  './ui/partner-modals.js',
  './ui/phone-modals.js',
  './ui/phone-social-views.js',
  './ui/pixel-avatar.js',
  './ui/pixel-icons.js',
  './ui/pixel-stage.js',
  './ui/polaroid-portrait.js',
  './ui/profile-modal.js',
  './ui/report-card-modal.js',
  './ui/sandbox-modals.js',
  './ui/screens/assets-tab.js',
  './ui/screens/birth.js',
  './ui/screens/career-tab.js',
  './ui/screens/les-tab.js',
  './ui/screens/plans-tab.js',
  './ui/screens/schedule-tab.js',
  './ui/screens/tabs.js',
  './ui/settings-modal.js',
  './ui/sound-engine.js',
  './ui/sticky-bar.js',
  './ui/ui-config.js',
  './ui/work-dashboard.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./index.html', clone)).catch(() => {});
        }
        return res;
      }).catch(() =>
        caches.match('./index.html', { ignoreSearch: true })
          .then((hit) => hit || caches.match('./', { ignoreSearch: true }))
      )
    );
    return;
  }

  const isAssetPath = url.pathname.includes('/assets/');
  const isCodePath =
    url.pathname.includes('/data/')
    || url.pathname.includes('/engine/')
    || url.pathname.includes('/ui/')
    || url.pathname.includes('/styles/')
    || url.pathname.endsWith('/manifest.json');

  if (isAssetPath) {
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      }))
    );
  } else if (isCodePath) {
    e.respondWith(
      fetch(e.request).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
  }
});

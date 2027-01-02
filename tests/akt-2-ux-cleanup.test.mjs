import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { ACTIVITIES_32, ACTIVITY_FILTER_TABS, ACTIVITY_HUB_SECTIONS } from '../data/activities-data.js?v=v45';
import { getActivitySubOptions, runActivityOption } from '../engine/activity-engine.js?v=v45';
import { addLegalGrievance } from '../engine/rules.js?v=v45';
import { shouldShowInlineOutcome } from '../ui/sticky-bar.js?v=v45';
import { renderActivitiesTab } from '../ui/screens/tabs.js?v=v45';
import { renderActiveModal } from '../ui/modals.js?v=v45';

function createMockElement() {
  const listeners = new Map();
  let html = '';
  const el = {
    style: {},
    dataset: {},
    value: '',
    children: [],
    classList: {
      add() {},
      remove() {},
      toggle() {}
    },
    set innerHTML(v) {
      html = String(v || '');
    },
    get innerHTML() {
      return html;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild() {},
    remove() {},
    focus() {},
    setAttribute() {}
  };
  return el;
}

function makeAdultState(overrides = {}) {
  const state = createNewGame({ name: 'Bima', gender: 'L', birthYear: 2000, cityId: 'bandung', mode: 'santai' });
  state.char.age = 24;
  state.finance.cash = 50000000;
  state.finance.bank = 100000000;
  Object.assign(state.char, overrides);
  return state;
}

test('AKT-2: ACTIVITY_HUB_SECTIONS memiliki 4 hierarki PocketLife tanpa duplikasi & ACTIVITIES_32 tetap kompatibel', () => {
  assert.equal(ACTIVITY_HUB_SECTIONS.length, 4);
  assert.deepEqual(
    ACTIVITY_HUB_SECTIONS.map((s) => s.id),
    ['status_pengaruh', 'kesehatan_diri', 'sosial_hiburan_mistis', 'hukum_merantau_risiko']
  );
  assert.equal(ACTIVITY_FILTER_TABS.length, 5);

  const visibleIds = ACTIVITY_HUB_SECTIONS.flatMap((s) => s.items.map((it) => it.id));
  // Tidak ada duplikasi menu mini yang sudah dilebur
  for (const removedId of ['jogging', 'gym', 'salon', 'plastic_surgery', 'accessories', 'gamble', 'animal_race', 'lottery', 'sweepstakes', 'identity', 'pray', 'time_machine']) {
    assert.ok(!visibleIds.includes(removedId), `Item terpecah/duplikat "${removedId}" tidak boleh muncul di menu utama`);
  }
  // Hub terpadu hadir
  for (const hubId of ['fitness', 'appearance_hub', 'chance_hub', 'spiritual_hub', 'mystic_hub']) {
    assert.ok(visibleIds.includes(hubId), `Hub terpadu "${hubId}" harus ada di menu utama`);
  }
  // Backward compatibility ACTIVITIES_32 tetap terjaga (tanpa '&')
  for (const act of ACTIVITIES_32) {
    assert.doesNotMatch(act.name, /&/, `ACTIVITIES_32 "${act.name}" tidak boleh memakai "&"`);
  }
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'jogging'));
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'gym'));
});

test('AKT-2: Asmara -> dating_app membuka match_swipe_modal untuk 18+ single dan tetap terkunci untuk remaja/berpasangan', () => {
  const adult = makeAdultState({ age: 23 });
  const adultOpts = getActivitySubOptions(adult, 'love');
  const datingOpt = adultOpts.find((o) => o.id === 'dating_app');
  assert.ok(datingOpt, 'Opsi dating_app harus ada');
  assert.equal(datingOpt.locked, false);
  assert.equal(datingOpt.directModal, true);

  const resAdult = runActivityOption(adult, 'love', 'dating_app');
  assert.equal(resAdult.ok, true);
  assert.equal(resAdult.openModal, 'match_swipe_modal');

  // Remaja < 18 wajib diblokir
  const teen = makeAdultState({ age: 16 });
  const teenOpts = getActivitySubOptions(teen, 'love');
  assert.equal(teenOpts.find((o) => o.id === 'dating_app')?.locked, true);
  const resTeen = runActivityOption(teen, 'love', 'dating_app');
  assert.equal(resTeen.ok, false);

  // Sudah punya pasangan aktif -> ditolak
  adult.npcs.push({ id: 'p1', name: 'Sari', group: 'partner', role: 'Pacar', alive: true, age: 23 });
  const resTaken = runActivityOption(adult, 'love', 'dating_app');
  assert.equal(resTaken.ok, false);
});

test('AKT-2: Aksi ringan (ibadah harian, meditasi, CFD, warkop) memakai inline: true; merokok & klub malam tetap non-inline', () => {
  const state = makeAdultState({ age: 25 });

  const rPray = runActivityOption(state, 'pray', 'ibadah_harian');
  assert.equal(rPray.ok, true);
  assert.equal(rPray.inline, true);
  assert.equal(shouldShowInlineOutcome(rPray), true);

  const rPray2 = runActivityOption(state, 'pray', 'rumah_ibadah');
  assert.equal(rPray2.ok, true);
  assert.equal(rPray2.inline, true);
  assert.equal(shouldShowInlineOutcome(rPray2), true);

  const medOpts = getActivitySubOptions(state, 'meditation');
  const rMed = runActivityOption(state, 'meditation', medOpts[0].id);
  assert.equal(rMed.ok, true);
  assert.equal(rMed.inline, true);
  assert.equal(shouldShowInlineOutcome(rMed), true);

  const rCfd = runActivityOption(state, 'cfd', 'cfd_olahraga');
  assert.equal(rCfd.ok, true);
  assert.equal(rCfd.inline, true);
  assert.equal(shouldShowInlineOutcome(rCfd), true);

  const rWarkop = runActivityOption(state, 'nightlife', 'warkop');
  assert.equal(rWarkop.ok, true);
  assert.equal(rWarkop.inline, true);
  assert.equal(shouldShowInlineOutcome(rWarkop), true);

  // Reset nightlife quota untuk uji merokok & klub_malam
  state.quotas.act.nightlife = 0;
  const rSmoke = runActivityOption(state, 'nightlife', 'merokok');
  assert.equal(rSmoke.ok, true);
  assert.equal(rSmoke.inline, false);
  assert.equal(shouldShowInlineOutcome(rSmoke), false);

  const rClub = runActivityOption(state, 'nightlife', 'klub_malam');
  assert.equal(rClub.ok, true);
  assert.equal(rClub.inline, false);
  assert.equal(shouldShowInlineOutcome(rClub), false);
});

test('AKT-2: renderActivitiesTab menampilkan search bar, 4 seksi PocketLife, badge kasus & properti angker, adaptasi LN & footer Putar Waktu', () => {
  const state = makeAdultState({ age: 26, country: 'Jepang', cityId: 'tokyo', isRoyal: true });
  addLegalGrievance(state, {
    kind: 'malapraktik',
    title: 'Malapraktik Klinik',
    defendant: 'Klinik Estetika X',
    maxPayout: 40000000
  });
  state.finance.properties.push({
    id: 'prop_angker_1',
    name: 'Rumah Tua Kolonial (Angker)',
    value: 150000000,
    condition: 65,
    haunted: true
  });

  const el = createMockElement();
  const ctx = {
    actCat: 'semua',
    actSearch: '',
    openModal() {},
    confirmAction() {},
    toast() {},
    save() {},
    refresh() {}
  };

  renderActivitiesTab(el, state, ctx);
  const html = el.innerHTML;

  assert.match(html, /id="act-search-input"/, 'Harus ada kolom pencarian aktivitas');
  assert.match(html, /STATUS &amp; PENGARUH|STATUS & PENGARUH/);
  assert.match(html, /KESEHATAN &amp; PENGEMBANGAN DIRI|KESEHATAN & PENGEMBANGAN DIRI/);
  assert.match(html, /SOSIAL, HIBURAN &amp; MISTIS|SOSIAL, HIBURAN & MISTIS/);
  assert.match(html, /HUKUM, MERANTAU &amp; RISIKO|HUKUM, MERANTAU & RISIKO/);
  assert.match(html, /1 Kasus/, 'Badge jumlah kasus aktif Gugatan Hukum harus tampil');
  assert.match(html, /1 Angker/, 'Badge jumlah properti angker harus tampil');
  assert.match(html, /Lari Pagi \/ Taman Kota/, 'Label CFD di luar negeri harus beradaptasi');
  assert.match(html, /Memancing Danau \/ Laut/, 'Label Mancing di luar negeri harus beradaptasi');
  assert.match(html, /btn-act-footer-tm/, 'Mode Santai harus punya link footer Putar Balik Waktu yang halus');

  // Mode Ironman tidak menampilkan link footer Putar Waktu
  state.meta.mode = 'ironman';
  const elIron = createMockElement();
  renderActivitiesTab(elIron, state, ctx);
  assert.doesNotMatch(elIron.innerHTML, /btn-act-footer-tm/);
});

test('AKT-2: Hub modals (appearance_hub, chance_hub, spiritual_hub, mystic_hub) merender dengan rapi', () => {
  const state = makeAdultState({ age: 25 });
  state.finance.properties.push({
    id: 'prop_h_1',
    name: 'Vila Tua Puncak (Angker)',
    value: 320000000,
    condition: 60,
    haunted: true
  });

  const makeCtx = (tempModal) => ({
    tempModal,
    modalStack: [],
    openModal() {},
    closeTemp() {},
    confirmAction() {},
    showActionOutcome() {},
    toast() {},
    save() {},
    refresh() {},
    renderModalOnly() {}
  });

  for (const [modalType, expectedPattern] of [
    ['appearance_hub', /Gaya &amp; Aksesori Avatar[\s\S]*Salon &amp; Spa[\s\S]*Klinik Kecantikan &amp; Bedah Plastik/],
    ['chance_hub', /Judi &amp; Slot[\s\S]*Lomba &amp; Balap[\s\S]*Undian &amp; Giveaway/],
    ['spiritual_hub', /Ibadah &amp; Spiritualitas[\s\S]*Identitas &amp; Nama Resmi/],
    ['mystic_hub', /Vila Tua Puncak \(Angker\)[\s\S]*Ruqyah[\s\S]*Ruwatan[\s\S]*Uji Nyali/]
  ]) {
    const root = createMockElement();
    renderActiveModal(root, state, makeCtx({ type: modalType }));
    assert.match(root.innerHTML, expectedPattern, `Modal ${modalType} harus merender semua bagian utamanya`);
  }
});

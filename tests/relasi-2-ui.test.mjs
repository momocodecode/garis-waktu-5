import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createInitialState } from '../engine/state.js?v=v45';
import {
  renderNpcIdentityCardHtml,
  renderNpcInteractionSectionHtml
} from '../ui/npc-interaction-modal.js?v=v45';
import { renderPartnerModal } from '../ui/partner-modals.js?v=v45';
import { renderRelTab } from '../ui/screens/tabs.js?v=v45';

function makeMockElement() {
  const listeners = new Map();
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (ev, fn) => listeners.set(ev, fn)
  };
}

test('RELASI-2: renderNpcIdentityCardHtml displays job+salary, domicile badge, family status, trait/mood and escapes HTML', () => {
  const state = createInitialState({
    name: 'Raka',
    gender: 'L',
    birthYear: 1995,
    cityId: 'jakarta',
    seed: 202601
  });
  state.char.age = 28;
  state.char.cityId = 'jakarta';
  state.char.country = 'Indonesia';

  const localPartner = {
    id: 'npc-partner-local',
    name: 'Dina <script>alert(1)</script>',
    role: 'Istri',
    group: 'partner',
    age: 27,
    alive: true,
    closeness: 82,
    trust: 80,
    job: 'Arsitek "Senior"',
    monthlySalary: 14500000,
    financeShared: true,
    country: 'Indonesia',
    cityId: 'jakarta',
    cityName: 'Jakarta',
    trait: 'setia',
    mood: 'senang',
    memories: []
  };

  const localHtml = renderNpcIdentityCardHtml(state, localPartner);
  assert.match(localHtml, /id="npc-identity-card"/);
  assert.match(localHtml, /Arsitek &quot;Senior&quot;/);
  assert.match(localHtml, /\/bln/);
  assert.match(localHtml, /Jakarta, Indonesia/);
  assert.match(localHtml, /is-local/);
  assert.match(localHtml, /Satu Kota/);
  assert.match(localHtml, /Menikah denganmu/);
  assert.match(localHtml, /Setia/);
  assert.match(localHtml, /Senang/);
  assert.doesNotMatch(localHtml, /<script>/);

  const ldrSibling = {
    id: 'npc-sib-ldr',
    name: 'Bagas',
    role: 'Kakak',
    group: 'siblings',
    age: 31,
    alive: true,
    closeness: 65,
    job: 'Insinyur',
    country: 'Jepang',
    abroadCity: 'Tokyo',
    npcMarried: true,
    spouseName: 'Yuki <img src=x onerror=1>',
    trait: 'ambisius',
    mood: 'tenang',
    memories: []
  };

  const ldrHtml = renderNpcIdentityCardHtml(state, ldrSibling);
  assert.match(ldrHtml, /Tokyo, Jepang/);
  assert.match(ldrHtml, /is-ldr/);
  assert.match(ldrHtml, /LDR \/ Beda Kota/);
  assert.match(ldrHtml, /Menikah dengan Yuki &lt;img src=x onerror=1&gt;/);
  assert.doesNotMatch(ldrHtml, /<img src=x/);
});

test('RELASI-2: renderNpcInteractionSectionHtml includes Beri Kado dari Barangku (Cocok Sifat!) and max 6 Kenangan Bersama', () => {
  const state = createInitialState({
    name: 'Ayu',
    gender: 'P',
    birthYear: 1998,
    cityId: 'bandung',
    seed: 202602
  });
  state.char.age = 26;
  state.finance.possessions = [
    { id: 'pos-jam', name: 'Jam Tangan <Luxury>', category: 'fashion', value: 6500000 },
    { id: 'pos-buku', name: 'Novel Klasik', category: 'hobi', value: 180000 }
  ];

  const npc = {
    id: 'npc-teman-1',
    name: 'Rani',
    role: 'Sahabat',
    group: 'friends',
    age: 26,
    alive: true,
    closeness: 74,
    trust: 70,
    job: 'Desainer',
    country: 'Indonesia',
    cityId: 'bandung',
    trait: 'ambisius',
    mood: 'senang',
    memories: [
      'Kenangan 1 <script>x</script>',
      'Kenangan 2',
      'Kenangan 3',
      'Kenangan 4',
      'Kenangan 5',
      'Kenangan 6',
      'Kenangan 7 (harus terpotong)'
    ]
  };
  state.npcs.push(npc);

  const html = renderNpcInteractionSectionHtml(state, npc, { _invGiftOpen: true, _openMemories: true });
  assert.match(html, /Beri Kado dari Barangku/);
  assert.match(html, /Cocok Sifat!/);
  assert.match(html, /Jam Tangan &lt;Luxury&gt;/);
  assert.match(html, /Kenangan Bersama/);
  assert.match(html, /Kenangan 1 &lt;script&gt;x&lt;\/script&gt;/);
  assert.match(html, /Kenangan 6/);
  assert.doesNotMatch(html, /Kenangan 7/);
  assert.doesNotMatch(html, /<script>x<\/script>/);
});

test('RELASI-2: renderRelTab cleans up quick actions (max 3-4 buttons, no #rel-all, has Hub Anak & Cucu) and escapes dynamic names', () => {
  const tabsSrc = fs.readFileSync(new URL('../ui/screens/tabs.js', import.meta.url), 'utf8');
  assert.match(tabsSrc, /id="rel-family-gather"/);
  assert.match(tabsSrc, /id="rel-mudik-btn"/);
  assert.match(tabsSrc, /id="rel-tree"/);
  assert.match(tabsSrc, /id="rel-children-hub"/);
  assert.doesNotMatch(tabsSrc, /id="rel-all"/);

  const state = createInitialState({
    name: 'Budi',
    gender: 'L',
    birthYear: 1988,
    cityId: 'surabaya',
    seed: 202603
  });
  state.char.age = 38;
  state.char.cityId = 'surabaya';
  state.char.country = 'Indonesia';

  // Ensure a distant parent exists so Mudik button shows
  const parent = state.npcs.find((n) => n.group === 'parents' && n.alive);
  if (parent) {
    parent.cityId = 'medan';
    parent.country = 'Indonesia';
  }

  state.npcs.push(
    {
      id: 'child-1',
      name: 'Nadia <b>Cerdas</b>',
      role: 'Anak',
      group: 'children',
      age: 11,
      alive: true,
      closeness: 88,
      otherParentName: 'Siti <script>1</script>'
    },
    {
      id: 'grand-1',
      name: 'Cucu Kecil',
      role: 'Cucu',
      group: 'grandchildren',
      age: 2,
      alive: true,
      closeness: 90
    }
  );

  const el = makeMockElement();
  const ctx = {
    _relQuery: '',
    _relCat: 'semua',
    openModal: () => {},
    runAction: () => {}
  };
  renderRelTab(el, state, ctx);

  assert.match(el.innerHTML, /id="rel-family-gather"/);
  assert.match(el.innerHTML, /Sapa Semua Kontak/);
  assert.match(el.innerHTML, /id="rel-mudik-btn"/);
  assert.match(el.innerHTML, /id="rel-tree"/);
  assert.match(el.innerHTML, /Pohon Keluarga/);
  assert.match(el.innerHTML, /id="rel-children-hub"/);
  assert.match(el.innerHTML, /Hub Anak &amp; Cucu/);
  assert.doesNotMatch(el.innerHTML, /id="rel-all"/);
  assert.match(el.innerHTML, /Nadia &lt;b&gt;Cerdas&lt;\/b&gt;/);
  assert.match(el.innerHTML, /Bersama Siti &lt;script&gt;1&lt;\/script&gt;/);
  assert.doesNotMatch(el.innerHTML, /<script>1<\/script>/);
});

test('RELASI-2: renderPartnerModal renders Hub Anak & Cucu with escaped details, stage/job, marital status, and quick buttons', () => {
  const state = createInitialState({
    name: 'Hendra',
    gender: 'L',
    birthYear: 1972,
    cityId: 'yogyakarta',
    seed: 202604
  });
  state.char.age = 55;
  state.npcs.push(
    {
      id: 'anak-dewasa',
      name: 'Farhan <script>xss</script>',
      role: 'Anak',
      group: 'children',
      age: 27,
      alive: true,
      closeness: 84,
      job: 'Dokter Umum',
      npcMarried: true,
      spouseName: 'Laras "Baik"',
      trait: 'ramah'
    },
    {
      id: 'cucu-sd',
      name: 'Kira',
      role: 'Cucu',
      group: 'grandchildren',
      age: 7,
      alive: true,
      closeness: 92,
      job: 'Warga',
      trait: 'ceria'
    }
  );

  const root = makeMockElement();
  const handled = renderPartnerModal(
    root,
    { type: 'children_hub_modal' },
    state,
    { openModal: () => {}, save: () => {}, toast: () => {} },
    { closeTemp: () => {}, closeTempAndRefresh: () => {}, goBack: () => {}, closeQueue: () => {} }
  );

  assert.equal(handled, true);
  assert.match(root.innerHTML, /Hub Anak &amp; Cucu/);
  assert.match(root.innerHTML, /Farhan &lt;script&gt;xss&lt;\/script&gt;/);
  assert.match(root.innerHTML, /Dokter Umum/);
  assert.match(root.innerHTML, /Menikah · Laras &quot;Baik&quot;/);
  assert.match(root.innerHTML, /Pelajar SD/);
  assert.match(root.innerHTML, /data-chub-open="anak-dewasa"/);
  assert.match(root.innerHTML, /data-chub-money="anak-dewasa"/);
  assert.match(root.innerHTML, /Beri Uang Saku/);
  assert.doesNotMatch(root.innerHTML, /<script>xss<\/script>/);
});

test('RELASI-2: npc-interaction-modal keeps routine interactions inline without modal fatigue', () => {
  const src = fs.readFileSync(new URL('../ui/npc-interaction-modal.js', import.meta.url), 'utf8');
  assert.match(src, /ROUTINE_INLINE_DELEGATE_IDS/);
  assert.match(src, /formatSocialInlineToast/);
  assert.match(src, /giftPossessionToNpc/);
  assert.match(src, /rerenderModal\(\)/);
});

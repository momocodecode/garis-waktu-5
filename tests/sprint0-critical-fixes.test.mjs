import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame, createLegacyChildState, createNpc } from '../engine/state.js?v=v45';
import { processParentInheritance, advanceTurn } from '../engine/time-loop.js?v=v45';
import { SafeStorage, saveSlot } from '../engine/storage.js?v=v45';
import { renderModalStickyStatusHtml } from '../ui/sticky-bar.js?v=v45';
import { makeUniqueId, SeededRNG } from '../engine/rng.js?v=v45';
import { addIllness, currentYear } from '../engine/rules.js?v=v45';
import { generateRandomAvatar } from '../engine/avatar-v2-engine.js?v=v45';

function makeBaseState(overrides = {}) {
  const s = createNewGame({
    name: overrides.name ?? 'Budi Santoso',
    gender: overrides.gender ?? 'L',
    birthYear: overrides.birthYear ?? 2000,
    cityId: overrides.cityId ?? 'jakarta',
    strata: overrides.strata ?? 'menengah',
    religion: overrides.religion ?? 'Islam',
    mode: overrides.mode ?? 'santai',
    seed: overrides.seed ?? 20270101
  });
  return s;
}

test('FIX 1: processParentInheritance gives larger estate for atas & konglomerat than menengah (plus legacy fallback)', () => {
  const runForStrata = (strata) => {
    const s = makeBaseState({ strata: 'menengah', seed: 4242 });
    s.char.strata = strata;
    s.char.age = 35;
    s.char.parentInheritanceClaimed = false;
    s.npcs = s.npcs.filter((n) => n.group !== 'siblings');
    s.npcs.filter((n) => n.group === 'parents').forEach((p) => {
      p.alive = false;
      p.savings = 0;
    });
    return processParentInheritance(s, 2026);
  };

  const rMiskin = runForStrata('miskin');
  const rMenengah = runForStrata('menengah');
  const rAtas = runForStrata('atas');
  const rKonglo = runForStrata('konglomerat');
  const rLegacyKaya = runForStrata('kaya');
  const rLegacySultan = runForStrata('sultan');

  assert.equal(rMenengah.distributed, true);
  assert.ok(rAtas.share > rMenengah.share, `Expected atas (${rAtas.share}) > menengah (${rMenengah.share})`);
  assert.ok(rKonglo.share > rAtas.share, `Expected konglomerat (${rKonglo.share}) > atas (${rAtas.share})`);
  assert.ok(rMenengah.share > rMiskin.share, `Expected menengah (${rMenengah.share}) > miskin (${rMiskin.share})`);
  assert.equal(rLegacyKaya.share, rAtas.share, 'Legacy kaya fallback should match atas');
  assert.equal(rLegacySultan.share, rKonglo.share, 'Legacy sultan fallback should match konglomerat');
});

test('FIX 2: Child age 1-16 with Maag / GERD or Demam Musiman living with parents is treated automatically and never dies prematurely', () => {
  const s = makeBaseState({ age: 0, birthYear: 2010, seed: 998877 });
  s.char.age = 8;
  s.char.livingWithParents = true;
  // Ensure at least one living parent
  assert.ok(s.npcs.some((n) => n.group === 'parents' && n.alive), 'Child must have living parents');

  // Inject untreated Demam Musiman (1 year ago) & low health
  const diagYear = currentYear(s);
  addIllness(s, 'Demam Musiman', { diagnosedYear: diagYear, severity: 'ringan', treated: false });
  addIllness(s, 'Maag / GERD', { diagnosedYear: diagYear, severity: 'ringan', treated: false });
  s.char.stats.kesehatan = 42;
  s.modalQueue = [];

  // Advance across childhood years (ages 9..16)
  for (let i = 0; i < 8; i++) {
    s.modalQueue = [];
    advanceTurn(s);
    assert.equal(s.char.alive, true, `Child should not die prematurely at age ${s.char.age}`);
  }

  // Demam Musiman must have been cured by automatic parental care
  const hasDemam = s.char.illnesses.some((ill) => ill.name === 'Demam Musiman');
  assert.equal(hasDemam, false, 'Demam Musiman should be cured by parent care');

  // Maag / GERD must be treated and never escalate to berat
  const maag = s.char.illnesses.find((ill) => ill.name === 'Maag / GERD');
  if (maag) {
    assert.equal(maag.treated, true, 'Maag / GERD should be marked treated by parents');
    assert.notEqual(maag.severity, 'berat', 'Maag / GERD must never become berat');
  }

  // Journal must log parent taking child to puskesmas/dokter
  const allTexts = s.journal.flatMap((g) => (Array.isArray(g.entries) ? g.entries.map((e) => e.text) : [g.text || '']));
  assert.ok(
    allTexts.some((t) => /puskesmas\/dokter/i.test(t)),
    'Journal should mention parents taking child to puskesmas/dokter'
  );
});

test('FIX 2b: Maag / GERD never escalates to berat even when untreated for 6+ years without parents', () => {
  const s = makeBaseState({ birthYear: 1995, seed: 112233 });
  s.char.age = 24;
  s.char.livingWithParents = false;
  s.npcs.filter((n) => n.group === 'parents').forEach((p) => { p.alive = false; });
  s.char.stats.kesehatan = 80;
  addIllness(s, 'Maag / GERD', { diagnosedYear: currentYear(s) - 6, severity: 'sedang', treated: false });
  s.modalQueue = [];

  advanceTurn(s);

  const maag = s.char.illnesses.find((ill) => ill.name === 'Maag / GERD');
  assert.ok(maag, 'Maag / GERD should remain present');
  assert.equal(maag.severity, 'sedang', 'Maag / GERD must cap at sedang and never escalate to berat');
});

test('FIX 3: createLegacyChildState preserves real age, avatarConfig, authentic family tree, willType, and physical assets', () => {
  const prev = makeBaseState({ name: 'Hendra Wijaya', gender: 'L', birthYear: 1980, cityId: 'surabaya', strata: 'atas', religion: 'Islam', seed: 5555 });
  prev.char.age = 62;
  prev.char.alive = false;
  prev.char.causeOfDeath = 'Serangan jantung';
  prev.meta.generation = 2;

  const rng = new SeededRNG(777);
  const spouse = createNpc(rng, {
    id: 'npc_spouse_1',
    name: 'Siti Rahmawati',
    gender: 'P',
    role: 'Istri',
    group: 'partner',
    age: 59,
    cityId: 'surabaya',
    religion: 'Islam'
  });
  spouse.alive = true;

  const heirAvatarCfg = generateRandomAvatar({ age: 25, gender: 'P', religion: 'Islam', seed: 'heir_rania_25' });
  const heir = createNpc(rng, {
    id: 'npc_child_1',
    name: 'Rania Wijaya',
    gender: 'P',
    role: 'Anak',
    group: 'children',
    age: 25,
    cityId: 'surabaya',
    religion: 'Islam',
    avatarConfig: heirAvatarCfg
  });

  const brother = createNpc(rng, {
    id: 'npc_child_2',
    name: 'Bagas Wijaya',
    gender: 'L',
    role: 'Anak',
    group: 'children',
    age: 21,
    cityId: 'surabaya',
    religion: 'Islam'
  });

  prev.npcs = [spouse, heir, brother];
  prev.finance.cash = 400000000;
  prev.finance.bankAccount = { active: true, balance: 200000000 };
  prev.finance.debt = 0;
  prev.finance.goldGrams = 50;
  prev.finance.properties = [
    { id: 'prop_1', name: 'Rumah Darmo Surabaya', value: 1800000000, cityId: 'surabaya' },
    { id: 'prop_2', name: 'Ruko Tunjungan', value: 900000000, cityId: 'surabaya' }
  ];
  prev.finance.vehicles = [
    { id: 'veh_1', name: 'SUV Keluarga', type: 'mobil', value: 350000000 }
  ];
  prev.career.businesses = [
    { id: 'biz_1', name: 'Kedai Kopi Nusantara', status: 'aktif', monthlyProfit: 18000000 }
  ];

  // Case A: bagi_rata (2 living children -> 50% liquid, 50% gold, proportional assets)
  prev.char.willType = 'bagi_rata';
  const nextEqual = createLegacyChildState(prev, heir, 3000000000);
  assert.equal(nextEqual.char.age, 25, 'Heir real age must be preserved');
  assert.equal(nextEqual.char.name, 'Rania Wijaya');
  assert.equal(nextEqual.meta.generation, 3, 'Generation should increment to 3');
  assert.equal(nextEqual.char.licenses.ktp, true, 'Adult heir should already hold KTP');
  assert.equal(nextEqual.char.livingChoicePrompted, true, 'Adult heir should not re-prompt living choice');
  assert.equal(nextEqual.char.avatarConfig.v, 2);
  assert.equal(nextEqual.char.avatarConfig.genes.skinTone, heirAvatarCfg.genes.skinTone, 'Heir avatarConfig v2 must be preserved');

  // Authentic family tree
  const lateDad = nextEqual.npcs.find((n) => n.group === 'parents' && n.name === 'Hendra Wijaya');
  const livingMom = nextEqual.npcs.find((n) => n.group === 'parents' && n.name === 'Siti Rahmawati');
  const sib = nextEqual.npcs.find((n) => n.group === 'siblings' && n.name === 'Bagas Wijaya');
  assert.ok(lateDad && lateDad.alive === false && lateDad.causeOfDeath === 'Serangan jantung', 'Previous player should appear as deceased parent');
  assert.ok(livingMom && livingMom.alive === true, 'Surviving spouse should appear as living parent');
  assert.ok(sib && sib.age === 21 && sib.role === 'Adik Laki-laki', 'Other child should appear as authentic sibling');

  // Inheritance & physical assets (bagi_rata -> 50% of 600jt = 300jt, 25g gold, 1 property, 1 vehicle, 1 business)
  assert.equal(nextEqual.finance.cash, 300000000);
  assert.equal(nextEqual.finance.goldGrams, 25);
  assert.equal(nextEqual.finance.properties.length, 1);
  assert.equal(nextEqual.finance.vehicles.length, 1);
  assert.equal(nextEqual.career.businesses.length, 1);
  const legacyTexts = nextEqual.journal.flatMap((g) => (Array.isArray(g.entries) ? g.entries.map((e) => e.text) : [g.text || '']));
  assert.ok(legacyTexts.some((t) => /mewarisi/i.test(t) && /properti/i.test(t)), 'Journal should detail inherited assets');

  // Case B: satu_ahli (sole heir gets 100% cash and ALL physical assets)
  prev.char.willType = 'satu_ahli';
  prev.char.willHeirId = heir.id;
  const nextSole = createLegacyChildState(prev, heir, 3000000000);
  assert.equal(nextSole.finance.cash, 600000000);
  assert.equal(nextSole.finance.goldGrams, 50);
  assert.equal(nextSole.finance.properties.length, 2);

  // Case C: wakaf (0% cash & 0 assets)
  prev.char.willType = 'wakaf';
  const nextWakaf = createLegacyChildState(prev, heir, 3000000000);
  assert.equal(nextWakaf.finance.cash, 0);
  assert.equal(nextWakaf.finance.goldGrams, 0);
  assert.equal(nextWakaf.finance.properties.length, 0);
  assert.equal(nextWakaf.career.businesses.length, 0);
});

test('FIX 4: SafeStorage.set & saveSlot handle QuotaExceededError safely with snapshot trim fallback', () => {
  const prevWindow = globalThis.window;
  try {
    let attempts = 0;
    let savedPayload = null;
    // Mock localStorage that rejects payloads containing non-empty snapshots (simulating quota tight limit)
    globalThis.window = {
      localStorage: {
        getItem: () => null,
        removeItem: () => {},
        setItem: (_k, val) => {
          attempts += 1;
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed.snapshots) && parsed.snapshots.length > 0) {
            const err = new Error('Storage quota exceeded');
            err.name = 'QuotaExceededError';
            throw err;
          }
          savedPayload = parsed;
        }
      }
    };

    const s = makeBaseState({ seed: 3030 });
    s.snapshots = [{ dummy: 1 }, { dummy: 2 }];
    const resRetry = saveSlot('gh_slot_1', s);
    assert.equal(resRetry.ok, true, 'saveSlot should succeed after trimming snapshots');
    assert.equal(resRetry.trimmedSnapshots, true);
    assert.equal(attempts, 2);
    assert.equal(s.snapshots.length, 0);
    assert.ok(savedPayload && Array.isArray(savedPayload.snapshots) && savedPayload.snapshots.length === 0);

    // Now mock localStorage that ALWAYS throws QuotaExceededError
    globalThis.window.localStorage.setItem = () => {
      const err = new Error('Disk full');
      err.name = 'QuotaExceededError';
      throw err;
    };
    const directRes = SafeStorage.set('gh_slot_2', { hello: 'world' });
    assert.equal(directRes.ok, false);
    assert.equal(directRes.reason, 'quota');

    const failSlot = saveSlot('gh_slot_2', s);
    assert.equal(failSlot.ok, false);
    assert.equal(failSlot.reason, 'quota');
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('FIX 4b: advanceTurn caps snapshots at 3 and trims snapshot journal to 80 entries', () => {
  const s = makeBaseState({ mode: 'santai', seed: 6060 });
  s.journal = [
    {
      ageKey: '0 th',
      age: 0,
      ageMonths: 0,
      year: 2000,
      entries: Array.from({ length: 120 }, (_, idx) => ({ id: `log_${idx + 1}`, text: `Catatan ${idx + 1}`, tone: 'normal' }))
    }
  ];
  s._prevVisualSnap = { fake: true };

  for (let i = 0; i < 5; i++) {
    s.modalQueue = [];
    advanceTurn(s);
  }

  assert.ok(s.snapshots.length <= 3, `Expected snapshots.length <= 3, got ${s.snapshots.length}`);
  for (const snap of s.snapshots) {
    const totalEntries = snap.journal.reduce((acc, g) => acc + (Array.isArray(g.entries) ? g.entries.length : 1), 0);
    assert.ok(totalEntries <= 80, `Expected snapshot journal entries <= 80, got ${totalEntries}`);
    assert.equal(snap.snapshots.length, 0, 'Nested snapshots must be empty');
    assert.equal(snap._prevVisualSnap, undefined, 'Transient visual cache must be stripped');
  }
});

test('FIX 5: renderModalStickyStatusHtml escapes <script> in character name', () => {
  const s = makeBaseState({ name: '<script>alert("xss")</script>Budi', seed: 7070 });
  const html = renderModalStickyStatusHtml(s);
  assert.doesNotMatch(html, /<script>/i, 'Sticky status HTML must not contain raw <script> tag');
  assert.match(html, /&lt;script&gt;alert\(&quot;xss&quot;\)&lt;\/script&gt;Budi/, 'Character name must be HTML-escaped');
});

test('FIX 6: makeUniqueId produces unique IDs in tight synchronous bursts', () => {
  const ids = new Set();
  for (let i = 0; i < 500; i++) {
    ids.add(makeUniqueId('test'));
  }
  assert.equal(ids.size, 500, 'All 500 rapidly generated IDs must be strictly unique');
});

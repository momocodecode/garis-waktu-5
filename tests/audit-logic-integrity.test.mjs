import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import {
  createDefaultAvatarConfig,
  resolveEffectiveAppearance,
  buildAppearanceCacheKey
} from '../engine/avatar-v2-engine.js?v=v45';
import { createAvatarCustomizerSession } from '../ui/avatar-customizer-modal.js?v=v45';
import {
  getActivitySubOptions,
  runActivityOption,
  runInstrumentSession,
  runJoggingSession,
  runPrisonAction
} from '../engine/activity-engine.js?v=v45';
import {
  performUniversalRelAction,
  performRoleRelAction,
  performBabyOrToddlerAction
} from '../engine/relationship-engine.js?v=v45';
import {
  getPartnerActionMenu,
  runPartnerLocalAction,
  runPartnerLdrAction,
  bookPartnerReunion
} from '../engine/partner-engine.js?v=v45';

test('Avatar LRU cache key isolates gender and hairGrayingStage', () => {
  const cfg = createDefaultAvatarConfig();
  cfg.style.haircut = 'cepak';
  cfg.style.outfit = 'kaus';

  const effL = resolveEffectiveAppearance(cfg, { age: 24, gender: 'L', isWorking: false });
  const effP = resolveEffectiveAppearance(cfg, { age: 24, gender: 'P', isWorking: false });
  assert.notEqual(
    buildAppearanceCacheKey(effL, { size: 256 }),
    buildAppearanceCacheKey(effP, { size: 256 }),
    'Cache key must differ between L and P so neck/shoulder proportions never collide'
  );

  const effPartialGray = resolveEffectiveAppearance(cfg, { age: 58, gender: 'L', isWorking: false });
  const effFullGray = resolveEffectiveAppearance(cfg, { age: 72, gender: 'L', isWorking: false });
  assert.equal(effPartialGray.hairGrayingStage, 'uban_parsial');
  assert.equal(effFullGray.hairGrayingStage, 'uban_penuh');
  assert.notEqual(
    buildAppearanceCacheKey(effPartialGray, { size: 256 }),
    buildAppearanceCacheKey(effFullGray, { size: 256 }),
    'Cache key must isolate uban_parsial from uban_penuh'
  );
});

test('Customizer randomize() uses preview stage age when previewing Dewasa from Bayi start', () => {
  const cfg = createDefaultAvatarConfig();
  const session = createAvatarCustomizerSession(cfg, {
    startAge: 0,
    startStage: 'birth',
    gender: 'L',
    religion: 'Islam'
  });
  session.setPreviewStage('dewasa');

  let sawAdultStyle = false;
  for (let i = 0; i < 20; i++) {
    const r = session.randomize(`adult_seed_${i}`);
    if (r.style.eyewear !== 'none' || r.style.facialHair !== 'none' || r.style.headwear !== 'none') {
      sawAdultStyle = true;
      break;
    }
  }
  assert.equal(sawAdultStyle, true, 'Randomizing while previewing Dewasa should allow adult eyewear/headwear/facialHair');
});

test('runActivityOption blocks dead characters, unknown options, locked underage/passport gates, and enforces prison allowlist', () => {
  // 1. Dead character blocked across activity entry points
  const dead = createNewGame({ seed: 7001, birthYear: 2000, cityId: 'jakarta' });
  dead.char.age = 25;
  dead.char.alive = false;
  dead.finance.cash = 50_000_000;
  assert.equal(runActivityOption(dead, 'pray', 'ibadah_harian').ok, false);
  assert.equal(runJoggingSession(dead, 'santai', 'singkat').ok, false);
  assert.equal(runInstrumentSession(dead, 'gitar').ok, false);
  dead.char.inPrison = 2;
  assert.equal(runPrisonAction(dead, 'lapas_olahraga').ok, false);

  // 2. Unknown actId / optId rejected instead of silent ok:true
  const adult = createNewGame({ seed: 7002, birthYear: 2000, cityId: 'jakarta' });
  adult.char.age = 24;
  adult.finance.cash = 50_000_000;
  assert.equal(runActivityOption(adult, 'nonexistent_activity', 'fake_opt').ok, false);
  assert.equal(runActivityOption(adult, 'gamble', 'fake_casino').ok, false);

  // 3. Underage 16yo without passport cannot bypass locked casino, gaple, togel, sabung_ayam, or korupsi
  const teen = createNewGame({ seed: 7003, birthYear: 2010, cityId: 'jakarta' });
  teen.char.age = 16;
  teen.char.licenses.paspor = false;
  teen.finance.cash = 50_000_000;
  assert.equal(runActivityOption(teen, 'gamble', 'kasino_ln', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(teen, 'gamble', 'gaple', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(teen, 'animal_race', 'sabung_ayam', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(teen, 'lottery', 'togel', { mode: 'self' }).ok, false);
  assert.equal(runActivityOption(teen, 'crime', 'korupsi').ok, false);

  // 4. Prison allowlist blocks outside activities & instruments, while keeping permitted lapas/health/pray options open
  const pris = createNewGame({ seed: 7004, birthYear: 1998, cityId: 'jakarta' });
  pris.char.age = 28;
  pris.char.inPrison = 3;
  pris.finance.cash = 50_000_000;
  assert.equal(runActivityOption(pris, 'gamble', 'gaple').ok, false);
  assert.equal(runActivityOption(pris, 'travel', 'bali').ok, false);
  assert.equal(runInstrumentSession(pris, 'gitar').ok, false);
  assert.equal(runActivityOption(pris, 'pray', 'ibadah_harian').ok, true);
  assert.equal(runActivityOption(pris, 'mind_body', 'perpus').openModal, 'library_picker');

  // 5. Crime labels contain no "/" character
  const crimeOpts = getActivitySubOptions(adult, 'crime');
  for (const opt of crimeOpts) {
    assert.equal(opt.label.includes('/'), false, `Crime label must not contain '/': ${opt.label}`);
  }
});

test('Relationship & partner engines guard deceased player and outside physical actions during imprisonment', () => {
  const s = createNewGame({ seed: 7005, birthYear: 2000, cityId: 'jakarta' });
  s.char.age = 24;
  s.char.inPrison = 2;
  const partner = {
    id: 'p_audit',
    name: 'Nadia',
    group: 'partner',
    role: 'Pacar',
    gender: 'P',
    age: 23,
    alive: true,
    cityId: 'jakarta',
    country: 'Indonesia',
    closeness: 80,
    trust: 80
  };
  s.npcs.push(partner);

  assert.equal(performUniversalRelAction(s, partner.id, 'spend_time').ok, false);
  assert.equal(performUniversalRelAction(s, partner.id, 'assault', { move: 'Pukul', target: 'Bahu' }).ok, false);
  assert.equal(performUniversalRelAction(s, partner.id, 'flirt').ok, false);
  assert.equal(performRoleRelAction(s, partner.id, 'minta_restu').ok, false);

  const menuInPrison = getPartnerActionMenu(s, partner);
  assert.equal(menuInPrison.mode, 'none');
  assert.equal(menuInPrison.items.length, 0);
  assert.equal(menuInPrison.blockedByPrison, true);

  // Dead player rejected across relationship and partner APIs
  s.char.inPrison = 0;
  s.char.alive = false;
  assert.equal(performBabyOrToddlerAction(s, 'hug').ok, false);
  assert.equal(performUniversalRelAction(s, partner.id, 'chat').ok, false);
  assert.equal(performRoleRelAction(s, partner.id, 'break_up').ok, false);
  assert.equal(runPartnerLocalAction(s, partner.id, 'deep_talk').ok, false);
  assert.equal(runPartnerLdrAction(s, partner.id, 'video_call').ok, false);
  assert.equal(bookPartnerReunion(s, partner.id).ok, false);
  assert.equal(getPartnerActionMenu(s, partner).items.length, 0);
});

test('advanceTurn does not prompt living_choice modal at age 18 while imprisoned', () => {
  const s = createNewGame({ seed: 7006, birthYear: 2008, cityId: 'jakarta' });
  s.char.age = 17;
  s.char.inPrison = 2;
  s.char.licenses.ktp = true;
  s.char.livingChoicePrompted = false;
  s.modalQueue = [];

  advanceTurn(s);
  assert.equal(s.char.age, 18);
  assert.equal(
    s.modalQueue.some((m) => m.type === 'living_choice'),
    false,
    'Imprisoned 18-year-old must not be prompted to move out / choose housing'
  );
});

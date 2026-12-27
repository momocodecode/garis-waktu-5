import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createNewGame } from '../engine/state.js?v=v45';
import { currentYear, checkRepeatInteractionAnger } from '../engine/rules.js?v=v45';
import { ensureFinanceState, openBankAccount } from '../engine/finance-engine.js?v=v45';
import { ensureCreditState, processAnnualLoansAndCredit } from '../engine/credit-pinjol-engine.js?v=v45';
import { ensurePhoneState, payPhoneOrder } from '../engine/phone-engine.js?v=v45';
import { performUniversalRelAction, performBabyOrToddlerAction } from '../engine/relationship-engine.js?v=v45';
import { giftPossessionToNpc } from '../engine/assets-shop-engine.js?v=v45';
import { defyParentPurchase } from '../engine/funding.js?v=v45';
import { getActivitySubOptions } from '../engine/activity-engine.js?v=v45';

function makeState(opts = {}) {
  const s = createNewGame({
    name: 'Nadia Putri',
    gender: 'P',
    birthYear: opts.birthYear ?? 2000,
    cityId: 'bandung',
    religion: 'Islam',
    mode: 'santai',
    seed: opts.seed ?? 20260430
  });
  s.char.age = opts.age ?? 24;
  s.char.country = 'Indonesia';
  s.char.licenses.ktp = true;
  s.finance.cash = opts.cash ?? 10_000_000;
  ensureFinanceState(s);
  ensureCreditState(s);
  return s;
}

test('P2.1: Olympiad AudioContext reuses singleton and modal exit paths stop all loops uniformly', () => {
  const olySrc = fs.readFileSync(new URL('../ui/olympiad-games.js', import.meta.url), 'utf8');
  assert.ok(olySrc.includes('let gamelanAudioCtx = null;'), 'playGamelanTone must reuse a shared AudioContext');
  assert.ok(olySrc.includes("gamelanAudioCtx.state === 'closed'"), 'playGamelanTone must guard closed state');

  const modalsSrc = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  assert.ok(modalsSrc.includes('function stopAllModalLoops()'), 'modals.js must unify loop cleanup');
  assert.ok(modalsSrc.includes('stopOlympiadLoops();'), 'stopAllModalLoops must stop olympiad timers');
  assert.ok(modalsSrc.includes('stopFitnessLoops();'), 'stopAllModalLoops must stop fitness loops');
  assert.ok(modalsSrc.includes('stopQuizTimer();'), 'stopAllModalLoops must stop quiz timers');
  const stopAllCalls = (modalsSrc.match(/stopAllModalLoops\(\)/g) || []).length;
  assert.ok(stopAllCalls >= 6, `Expected stopAllModalLoops() in all modal exit paths, found ${stopAllCalls}`);
});

test('P2.2: Dynamic NPC/coworker names and memories are HTML-escaped and change_name prevents no-op charge', () => {
  const modalsSrc = fs.readFileSync(new URL('../ui/modals.js', import.meta.url), 'utf8');
  assert.ok(modalsSrc.includes('${esc(cw.name)}'), 'Coworker title must escape cw.name');
  assert.ok(modalsSrc.includes('Beri Hadiah — ${esc(modal.npcName)}'), 'gift_picker must escape npcName');
  assert.ok(modalsSrc.includes('Ajak <strong>${esc(modal.npcName)}</strong>'), 'movie_picker must escape npcName');
  assert.ok(modalsSrc.includes('Nego / Kesepakatan — ${esc(modal.npcName)}'), 'deal_picker must escape npcName');
  assert.ok(modalsSrc.includes('Kasih / Kirim Uang — ${esc(modal.npcName)}'), 'give_money_picker must escape npcName');
  assert.ok(modalsSrc.includes('Serang — ${esc(modal.npcName)}'), 'assault_picker must escape npcName');
  assert.ok(modalsSrc.includes('• ${esc(m)}'), 'NPC memories must be escaped before innerHTML');
  assert.ok(modalsSrc.includes('val === state.char.name'), 'change_name must reject unchanged name before charging');
  assert.ok(modalsSrc.includes('maxlength="48"'), 'change_name input must bound maxlength');

  const assetsModalsSrc = fs.readFileSync(new URL('../ui/assets-modals.js', import.meta.url), 'utf8');
  assert.ok(assetsModalsSrc.includes("import { esc } from './ui-config.js?v=v45"), 'assets-modals.js must import esc');
  assert.ok(assetsModalsSrc.includes('${esc(n.name)} (${esc(n.role)})'), 'gift_possession_npc must escape NPC name & role');
  assert.ok(!assetsModalsSrc.includes('era 2018+'), 'assets-modals.js must not contain legacy era 2018+ copy');
});

test('P2.3: payPhoneOrder blocks dormant bank accounts and phone/activity messages contain zero legacy calendar-year era leaks', () => {
  const s = makeState({ cash: 5_000_000 });
  assert.equal(openBankAccount(s, { initialDeposit: 2_000_000 }).ok, true);
  s.finance.bankAccount.balance = 3_000_000;
  s.finance.bankAccount.dormant = true;
  ensurePhoneState(s);

  const payRes = payPhoneOrder(s, { itemPrice: 100_000, method: 'mbanking', desc: 'Tes order' });
  assert.equal(payRes.ok, false, 'payPhoneOrder must reject dormant bank account');
  assert.equal(s.finance.bankAccount.dormant, true, 'Rejected payPhoneOrder must not silently un-dormant bank');
  assert.equal(s.finance.bankAccount.balance, 3_000_000, 'Dormant bank balance must stay unchanged');

  const phoneSrc = fs.readFileSync(new URL('../engine/phone-engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(phoneSrc, /era\s+20\d\d\+/i, 'phone-engine.js must not expose legacy calendar era strings');

  const gambleOpts = getActivitySubOptions(s, 'gamble');
  const judol = gambleOpts.find((o) => o.id === 'slot_judol');
  assert.ok(judol);
  assert.doesNotMatch(judol.tag, /20\d\d/, 'Judol tag must not expose legacy calendar year');
});

test('P2.4: Runtime NPC memories follow Mode Modern Abadi without 4-digit calendar years', () => {
  const s = makeState({ age: 25, cash: 20_000_000 });
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent);
  parent.memories = [];

  // 1. Repeat interaction anger memory
  checkRepeatInteractionAnger(s, parent, 'test_act', 'Mengobrol');
  checkRepeatInteractionAnger(s, parent, 'test_act', 'Mengobrol');
  checkRepeatInteractionAnger(s, parent, 'test_act', 'Mengobrol');

  // 2. Universal gift & insult memories
  performUniversalRelAction(s, parent.id, 'gift', { giftId: 'cokelat' });
  performUniversalRelAction(s, parent.id, 'insult');

  // 3. Gift possession memory
  s.finance.possessions.push({ id: 'pos_p2', name: 'Syal Batik', category: 'perhiasan', value: 500_000, condition: 95 });
  giftPossessionToNpc(s, 'pos_p2', parent.id);

  // 4. Defy parent purchase memory
  defyParentPurchase(s, 100_000, 'Sepatu Baru');

  // 5. Illegal pinjol doxxing memory
  s.finance.cash = 0;
  s.finance.loans = [{
    id: 'ln_p2_illegal',
    kind: 'pinjol_ilegal',
    label: 'Pinjol Gelap',
    principal: 1_000_000,
    amount: 1_000_000,
    rate: 0.25,
    tenorLeft: 1,
    annualInstallment: 1_000_000,
    reportsSlik: false,
    ojkCapped: false,
    missedCount: 0
  }];
  processAnnualLoansAndCredit(s, currentYear(s));

  // 6. Baby action memory
  const baby = makeState({ age: 1, cash: 0, seed: 20260431 });
  const bParent = baby.npcs.find((n) => n.group === 'parents' && n.alive);
  bParent.memories = [];
  performBabyOrToddlerAction(baby, bParent.id, 'babble');

  const allMemories = [...parent.memories, ...bParent.memories];
  assert.ok(allMemories.length >= 6, `Expected at least 6 memories recorded, got ${allMemories.length}`);
  for (const mem of allMemories) {
    assert.doesNotMatch(mem, /\b(19|20)\d\d\b/, `NPC memory must not contain calendar year: ${mem}`);
    assert.match(mem, /Umur \d+ th/, `NPC memory should use Umur X th: ${mem}`);
  }
});

test('P2.5: Exported catalog arrays across data/*.js have zero duplicate IDs', async () => {
  const dataDir = new URL('../data/', import.meta.url);
  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 30);
  for (const f of files) {
    const mod = await import(path.join(dataDir.pathname, f));
    for (const [expName, val] of Object.entries(mod)) {
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && val[0] !== null && 'id' in val[0]) {
        const seen = new Set();
        for (const item of val) {
          if (!item || typeof item !== 'object' || !item.id) continue;
          assert.equal(seen.has(item.id), false, `Duplicate id "${item.id}" in data/${f}.${expName}`);
          seen.add(item.id);
        }
      }
    }
  }
});

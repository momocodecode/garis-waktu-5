import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { clamp, clampFloat } from '../engine/rng.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { ensureFitnessState, evaluateAskParentChance, computeExerciseTargetValue } from '../engine/fitness-engine.js?v=v45';
import { pickAgeUpEvents, resolveAgeUpChoice } from '../engine/phase-events-engine.js?v=v45';
import {
  completeStudyMiniGame, enrollInstitution, enrollGradProgram, resolveQuizResult, ensureEduState
} from '../engine/education-engine.js?v=v45';
import { relocatePartnerToPlayer } from '../engine/partner-engine.js?v=v45';
import { acceptPlanSelectionOffer, ensurePlansState, evaluatePlan } from '../engine/future-plans-engine.js?v=v45';
import { FUTURE_PLANS_CATALOG } from '../data/future-plans-data.js?v=v45';
import { performRoleRelAction } from '../engine/relationship-engine.js?v=v45';
import { validateImportedSave } from '../engine/settings-engine.js?v=v45';
import { esc } from '../ui/ui-config.js?v=v45';
import { UNIVERSITIES, GRAD_PROGRAMS } from '../data/education-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';

function makeSeededState(overrides = {}) {
  const state = createNewGame({
    name: 'Budi Santoso',
    gender: 'L',
    birthYear: 2026,
    cityId: 'jakarta',
    strata: 'menengah',
    religion: 'Islam',
    seed: 123456,
    ...overrides
  });
  return state;
}

test('1. clampFloat preserves fractional precision while clamp remains integer', () => {
  assert.equal(clamp(0.45, 0, 1), 0);
  assert.equal(clampFloat(0.45, 0, 1), 0.45);
  assert.equal(clampFloat(-0.2, 0.08, 0.92), 0.08);
  assert.equal(clampFloat(1.5, 0.08, 0.92), 0.92);
  assert.equal(clampFloat(NaN, 0.1, 0.9), 0.1);
});

test('2. Fitness float probability & target value are non-binary and smooth', () => {
  const state = makeSeededState();
  state.char.age = 12;
  ensureFitnessState(state);
  const parents = state.npcs.filter((n) => n.group === 'parents' && n.alive);
  for (const p of parents) {
    p.closeness = 65;
    p.monthlySalary = 8_000_000;
  }
  const askRes = evaluateAskParentChance(state, 'matras_latihan');
  assert.equal(askRes.ok, true);
  assert.ok(askRes.chance > 0.08 && askRes.chance < 0.92, `expected fractional probability, got ${askRes.chance}`);
  assert.notEqual(askRes.chance, 0);
  assert.notEqual(askRes.chance, 1);

  // Strength target progression across levels should be monotonic & smooth, not binary
  const pushUp = { id: 'push_up', category: 'kekuatan', basePb: 10, maxPb: 80, unit: 'rep' };
  state.fitness.strength = 20;
  const t20 = computeExerciseTargetValue(state, pushUp, 100);
  state.fitness.strength = 50;
  const t50 = computeExerciseTargetValue(state, pushUp, 100);
  state.fitness.strength = 85;
  const t85 = computeExerciseTargetValue(state, pushUp, 100);
  assert.ok(t20 < t50 && t50 < t85, `expected smooth progression, got ${t20}, ${t50}, ${t85}`);
});

test('3. Phase events: prison guard, real mandatory deduction, valid originId, and causal signal inference', () => {
  const state = makeSeededState();
  state.char.age = 24;
  state.char.inPrison = 2;

  // Prison guard
  assert.deepEqual(pickAgeUpEvents(state, { count: 2 }), []);

  // Release from prison and test mandatory payment + originId + causal signals
  state.char.inPrison = 0;
  state.finance.cash = 1_000_000;
  state.finance.debt = 0;

  const syntheticEvent = {
    id: 'test_evt_pay_and_chain',
    title: 'Perbaikan Motor Mendadak',
    phase: 'dewasa_muda',
    choices: [
      {
        label: 'Bayar perbaikan bengkel',
        scaledCash: -1_500_000,
        raw: {
          stats: { disiplin: 6, stres: 2 },
          cash: -1_500_000,
          cashCat: 'Gaya Hidup',
          outcome: 'Aku membayar biaya perbaikan motor meski saldo kas menipis.',
          tone: 'warn',
          chain: {
            eventId: 'chain_balita_rakit_sd',
            delayYears: 2,
            originSummary: 'Menanggung biaya perbaikan sendiri'
          }
        }
      }
    ]
  };

  const beforeDisciplin = state.char?.habitScore?.disiplin || 0;
  const res = resolveAgeUpChoice(state, syntheticEvent, 0);

  // Cash was exhausted and shortfall recorded as debt (no free skip!)
  assert.equal(state.finance.cash, 0);
  assert.ok((state.finance.debt || 0) >= 500_000, `expected debt >= 500000, got ${state.finance.debt}`);

  // Chain follow-up queued & decisionLog originId must be a real string log id, not null
  const queued = state.phaseChainQueue.find((q) => q.eventId === 'chain_balita_rakit_sd');
  assert.ok(queued, 'expected follow-up event to be queued');
  const latestDecision = (state.char?.decisionLog || [])[0];
  assert.ok(latestDecision, 'expected decisionLog entry to be recorded');
  assert.equal(typeof latestDecision.originId, 'string');
  assert.ok(latestDecision.originId.length > 0);

  // Causal habit signals inferred from raw.stats
  const afterDisciplin = state.char?.habitScore?.disiplin || 0;
  assert.ok(afterDisciplin > beforeDisciplin, `expected disiplin habitScore to grow (${beforeDisciplin} -> ${afterDisciplin})`);
  assert.ok(res.deltas.length > 0);
});

test('4. Education: study mini-game enforces 2x/year quota and active enrollment', () => {
  const state = makeSeededState();
  state.char.age = 15;
  ensureEduState(state);
  state.edu.statusAktif = 'tidak_sekolah';
  const blockedInactive = completeStudyMiniGame(state, true, 'Tes');
  assert.equal(blockedInactive.ok, false);

  state.edu.statusAktif = 'aktif_sekolah';
  state.edu.institusi = { id: 'sma_test', name: 'SMA Negeri 1' };
  state.edu.nilaiRapor = 75;
  assert.equal(completeStudyMiniGame(state, true, 'Cepat Hitung').ok, true);
  assert.equal(completeStudyMiniGame(state, true, 'Pola Grid').ok, true);
  const third = completeStudyMiniGame(state, true, 'Cepat Hitung');
  assert.equal(third.ok, false);
  assert.match(third.msg, /habis|maksimal/i);
});

test('5. Education: enrollInstitution & enrollGradProgram are atomic when Blocked Account funds are insufficient', () => {
  // 5a. Undergraduate Germany (Sperrkonto)
  const state = makeSeededState();
  state.char.age = 18;
  state.char.stats.kecerdasan = 90;
  ensureEduState(state);
  state.edu.statusAktif = 'lulus_sma';
  state.edu.ijazahList.push('SMA');
  const germanUni = UNIVERSITIES.find((u) => u.country === 'Jerman');
  assert.ok(germanUni, 'expected a German university in catalog');
  const ruleDe = getCountryRule('Jerman');
  assert.ok((ruleDe?.blockedAccountCost || 0) > 0);

  // Give enough for tuition/living but NOT enough for blocked account deposit too
  state.finance.cash = Math.max(10_000_000, Math.floor((ruleDe.blockedAccountCost || 180_000_000) * 0.5));
  const cashBefore = state.finance.cash;
  const resUg = enrollInstitution(state, 'KULIAH', germanUni.id, 'ti', {
    fundingType: 'mandiri',
    bypassParentGate: true
  });
  assert.equal(resUg.ok, false);
  assert.equal(state.finance.cash, cashBefore, 'cash must not be deducted when Blocked Account funds are insufficient');
  assert.notEqual(state.edu.statusAktif, 'aktif_kuliah');

  // 5b. Graduate program Germany (Sperrkonto)
  const stateGrad = makeSeededState();
  stateGrad.char.age = 23;
  stateGrad.char.stats.kecerdasan = 92;
  ensureEduState(stateGrad);
  stateGrad.edu.statusAktif = 'lulus_tamat';
  stateGrad.edu.ijazahList.push('SMA', 'S1');
  stateGrad.edu.degreeHistory = [{
    level: 'KULIAH',
    degree: 'S1',
    instName: 'Universitas Indonesia',
    majorId: 'ti',
    ipk: 3.8
  }];
  const germanGrad = GRAD_PROGRAMS.find((p) => p.country === 'Jerman' || p.isAbroad);
  assert.ok(germanGrad, 'expected an abroad grad program');
  stateGrad.finance.cash = 25_000_000; // Not enough for tuition + living + blocked account
  const gradCashBefore = stateGrad.finance.cash;
  const resGrad = enrollGradProgram(stateGrad, germanGrad.id, {
    campusOverride: { id: germanUni.id, name: germanUni.name, country: 'Jerman', abroadCity: 'Berlin', biaya: 15_000_000, livingCostYearly: 10_000_000 },
    bypassAdmissionRoll: true
  });
  assert.equal(resGrad.ok, false);
  assert.equal(stateGrad.finance.cash, gradCashBefore, 'grad cash must remain intact on failed affordability/Blocked Account check');
});

test('6. Education: resolveQuizResult passes edu object to getHigherEduDurationYears without crash', () => {
  const state = makeSeededState();
  state.char.age = 21;
  ensureEduState(state);
  state.edu.statusAktif = 'aktif_kuliah';
  state.edu.level = 'KULIAH';
  state.edu.degree = 'S1';
  state.edu.kelasAtauTahun = 4;
  state.edu.ipk = 3.5;
  state.edu.institusi = { id: 'ui', name: 'Universitas Indonesia', level: 'KULIAH', country: 'Indonesia' };
  state.edu.major = { id: 'ti', name: 'Teknik Informatika' };
  const res = resolveQuizResult(state, 'ujian_akhir', 5, 5);
  assert.equal(res.ok, true);
  assert.equal(state.edu.statusAktif, 'lulus_tamat');
});

test('7. Partner relocation does not charge cash when partner declines', () => {
  const state = makeSeededState();
  state.char.age = 26;
  state.char.country = 'Indonesia';
  state.char.cityId = 'jakarta';
  state.finance.cash = 50_000_000;
  const partner = {
    id: 'npc_partner_reloc',
    name: 'Sari Dewi',
    gender: 'P',
    role: 'Pacar',
    group: 'partner',
    age: 25,
    alive: true,
    country: 'Indonesia',
    cityId: 'surabaya',
    closeness: 75,
    trust: 70,
    inHousehold: false,
    memories: []
  };
  state.npcs.push(partner);

  const cashBefore = state.finance.cash;
  const declined = relocatePartnerToPlayer(state, partner.id, { forceAccept: false });
  assert.equal(declined.ok, false);
  assert.equal(declined.accepted, false);
  assert.equal(state.finance.cash, cashBefore, 'cash must remain untouched when partner declines relocation');

  const accepted = relocatePartnerToPlayer(state, partner.id, { forceAccept: true });
  assert.equal(accepted.ok, true);
  assert.ok(state.finance.cash < cashBefore, 'cash should be charged when partner accepts relocation');
});

test('8. Future Plans: karier_cpns_bumn does not mark plan completed if finalizeJobApplication fails', () => {
  const state = makeSeededState({ seed: 99999 });
  state.char.age = 24;
  state.char.stats.kecerdasan = 5;
  state.char.hidden.disiplin = 5;
  state.finance.slikCol = 5;
  ensurePlansState(state);
  state.plans.pinnedIds = ['karier_cpns_bumn'];
  state.plans.registrations.karier_cpns_bumn = {
    planId: 'karier_cpns_bumn',
    status: 'passed',
    accepted: false
  };

  // Run until finalizeJobApplication fails (with SLIK Col 5 & low stats, ~94% chance to fail on 1st try)
  let res = acceptPlanSelectionOffer(state, 'karier_cpns_bumn');
  assert.equal(res.ok, false, 'expected CPNS finalization to fail under severe SLIK Col 5 + low stats');
  assert.equal(state.plans.registrations.karier_cpns_bumn.accepted, false);
  assert.equal(state.plans.completedIds.includes('karier_cpns_bumn'), false);
  assert.equal(state.plans.pinnedIds.includes('karier_cpns_bumn'), true);

  // Also verify float readiness ratio in evaluatePlan is smooth, not snapped to 0 or 1
  state.char.stats.kecerdasan = 35;
  const planObj = FUTURE_PLANS_CATALOG.find((p) => p.id === 'sekolah_unggulan');
  const ev = evaluatePlan(state, planObj);
  const intelReq = ev.reqs.find((r) => /Kecerdasan/i.test(r.label));
  assert.ok(intelReq && intelReq.ratio > 0.2 && intelReq.ratio < 0.8, `expected fractional ratio, got ${intelReq?.ratio}`);
});

test('9. Pregnancy: make_love blocks conception outside female biological fertility window (age > 45)', () => {
  const state = makeSeededState({ gender: 'L' });
  state.char.age = 52;
  state.char.pregnant = false;
  state.char.birthControl = false;
  state.char.sterilized = false;
  const wife = {
    id: 'npc_wife_50',
    name: 'Ratna Sari',
    gender: 'P',
    role: 'Istri',
    group: 'partner',
    age: 50,
    alive: true,
    country: state.char.country || 'Indonesia',
    cityId: state.char.cityId,
    inHousehold: true,
    closeness: 95,
    trust: 95,
    religiosity: 30,
    memories: []
  };
  state.npcs.push(wife);

  // Run 40 trials; with 28% base chance, probability of 0 pregnancies if buggy is (0.72^40) < 0.000002
  for (let i = 0; i < 40; i += 1) {
    if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${wife.id}:r_make_love`];
    const r = performRoleRelAction(state, wife.id, 'make_love');
    assert.equal(r.ok, true);
    assert.equal(state.char.pregnant, false, 'female partner age 50 must not conceive via make_love');
  }
});

test('10. Security & Toast: validateImportedSave blocks prototype pollution, esc() escapes HTML, index.html has toast-wrap & safe error display', () => {
  // Prototype pollution payload
  const protoPayload = '{"char":{"name":"Budi"},"finance":{"cash":1000},"__proto__":{"polluted":true}}';
  const badProto = validateImportedSave(protoPayload);
  assert.equal(badProto.ok, false);
  assert.match(badProto.error, /berbahaya|ditolak/i);

  // Nested constructor payload
  const nestedPayload = '{"char":{"name":"Budi","nested":{"constructor":{"x":1}}},"finance":{"cash":1000}}';
  assert.equal(validateImportedSave(nestedPayload).ok, false);

  // Overly long name
  const longNamePayload = JSON.stringify({ char: { name: 'A'.repeat(120) }, finance: { cash: 100 } });
  assert.equal(validateImportedSave(longNamePayload).ok, false);

  // Valid save accepted
  const validSave = JSON.stringify({ char: { name: 'Budi Santoso', age: 20 }, finance: { cash: 500000 } });
  assert.equal(validateImportedSave(validSave).ok, true);

  // esc() helper
  assert.equal(esc(`<img src=x onerror="alert('xss')">&`), '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;');

  // index.html checks
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.match(html, /id="toast-root"\s+class="toast-wrap"/);
  assert.doesNotMatch(html, /el\.innerHTML\s*=\s*['"][^'"]*e\.message/);
});

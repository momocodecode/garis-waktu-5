import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame, createNpc } from '../engine/state.js?v=v13';
import { getRng } from '../engine/rng.js?v=v13';
import { applyStatDelta, currentYear } from '../engine/rules.js?v=v13';
import { ensureFinanceState, addIncome, openBankAccount } from '../engine/finance-engine.js?v=v13';
import { tradeGold, investMoney } from '../engine/career-assets-engine.js?v=v13';
import { advanceTurn } from '../engine/time-loop.js?v=v13';
import {
  computePartnerDetectChance,
  resolveFlirtConfrontation,
  resolveParentPregnancyConfrontation,
  triggerParentPregnancySuspicion
} from '../engine/partner-engine.js?v=v13';
import {
  performUniversalRelAction,
  performRoleRelAction,
  getNpcInteractionMenu
} from '../engine/relationship-engine.js?v=v13';

function makeAdult({ age = 24, birthYear = 2000, cash = 30_000_000, bankBalance = 20_000_000, ktp = true, regBank = true, seed = 42 } = {}) {
  const s = createNewGame({ name: 'Damar', gender: 'L', birthYear, cityId: 'jakarta', strata: 'menengah', mode: 'santai', seed });
  s.char.age = age;
  s.edu.statusAktif = 'lulus';
  s.char.licenses.ktp = ktp;
  ensureFinanceState(s);
  const need = Math.max(0, (cash + bankBalance) - s.finance.cash);
  if (need > 0) addIncome(s, 'Gaji', 'Modal uji', need);
  if (regBank) {
    const res = openBankAccount(s, { bankName: 'Bank Nusantara', initialDeposit: bankBalance, type: 'reguler' });
    assert.equal(res.ok, true, res.msg);
  }
  return s;
}

test('Kebahagiaan bisa naik wajar ke 95-100 dan tidak terpental turun ke 72 saat ganti tahun', () => {
  const s = makeAdult({ seed: 7 });
  s.char.hidden.stres = 10;
  s.char.stats.kebahagiaan = 72;
  applyStatDelta(s, { kebahagiaan: 12 });
  assert.equal(s.char.stats.kebahagiaan, 84);
  applyStatDelta(s, { kebahagiaan: 16 });
  assert.ok(s.char.stats.kebahagiaan >= 94, `Harus bisa tembus 94+, dapat ${s.char.stats.kebahagiaan}`);

  s.char.lastDone.leisure = s.char.age;
  s.char.stats.kebahagiaan = 88;
  advanceTurn(s);
  assert.ok(s.char.stats.kebahagiaan >= 85, `Kebahagiaan 88 dengan hiburan tidak boleh jatuh ke 72, dapat ${s.char.stats.kebahagiaan}`);
});

test('Investasi & emas menolak jelas tanpa KTP / bank reguler, lalu berhasil memakai saldo bank bila kas Rp 0', () => {
  const noKtp = makeAdult({ ktp: false, regBank: false });
  const r1 = investMoney(noKtp, 'deposito', 2_000_000);
  assert.equal(r1.ok, false);
  assert.match(r1.msg, /e-KTP/i);

  const noBank = makeAdult({ ktp: true, regBank: false });
  const r2 = tradeGold(noBank, 1);
  assert.equal(r2.ok, false);
  assert.match(r2.msg, /rekening bank reguler/i);

  const ready = makeAdult({ ktp: true, regBank: true, cash: 0, bankBalance: 25_000_000 });
  ready.finance.cash = 0;
  const rInv = investMoney(ready, 'deposito', 2_000_000);
  assert.equal(rInv.ok, true, rInv.msg);
  assert.ok(ready.finance.investments.deposito > 0);
});

test('Flirting memicu peluang ketahuan tinggi saat satu kota & rendah saat LDR, serta konfrontasi cemburu berjalan', () => {
  const s = makeAdult({ seed: 33 });
  const rng = getRng(s);
  const partner = createNpc(rng, { gender: 'P', role: 'Pacar', group: 'partner', age: 23, cityId: 'jakarta', closeness: 80 });
  const friend = createNpc(rng, { gender: 'P', role: 'Teman', group: 'friends', age: 23, cityId: 'jakarta', closeness: 50 });
  s.npcs.push(partner, friend);

  const chanceLocal = computePartnerDetectChance(s, partner, { kind: 'flirt' });
  partner.cityId = 'bandung';
  const chanceLdr = computePartnerDetectChance(s, partner, { kind: 'flirt' });
  assert.ok(chanceLocal > chanceLdr * 2.5, `Non-LDR (${chanceLocal}) harus jauh lebih besar dari LDR (${chanceLdr})`);

  partner.cityId = 'jakarta';
  const menu = getNpcInteractionMenu(s, friend);
  assert.ok(menu.some((it) => it.act === 'flirt'), 'Teman sebaya harus memiliki aksi Rayu / Goda');

  const flirtRes = performUniversalRelAction(s, friend.id, 'flirt', { forceDiscover: true });
  assert.equal(flirtRes.caughtFlirting, true);
  assert.equal(flirtRes.openFlirtModal, true);

  const trustBefore = partner.trust ?? 50;
  const confRes = resolveFlirtConfrontation(s, 'apologize_cut', flirtRes.flirtModal);
  assert.equal(confRes.ok, true);
  assert.ok(partner.trust < trustBefore);
});

test('Kelahiran luar nikah menautkan ibu/ayah biologis di Mantan & Fling, antre konfrontasi ortu, dan mendukung aksi Akui Anak / Mantan', () => {
  const s = makeAdult({ seed: 81 });
  const rng = getRng(s);
  const fling = createNpc(rng, { gender: 'P', role: 'Ibu Calon Anakmu (Fling)', group: 'exes', age: 22, cityId: 'jakarta', closeness: 55 });
  fling.exKind = 'fling';
  fling.hasChildWithPlayer = true;
  s.npcs.push(fling);

  s.char.pregnant = true;
  s.char.pregnantPartnerId = fling.id;
  s.char.pregnantOutOfWedlock = true;
  s.char.outOfWedlockExposed = false;

  const susp = triggerParentPregnancySuspicion(s, { year: currentYear(s), otherParentName: fling.name });
  assert.equal(susp.suspected, true);
  assert.equal(s.char.outOfWedlockStage, 1);

  advanceTurn(s);

  const child = s.npcs.find((n) => n.group === 'children');
  assert.ok(child, 'Bayi harus lahir');
  assert.equal(child.otherParentId, fling.id);
  assert.equal(child.otherParentName, fling.name);
  assert.equal(child.isOutOfWedlock, true);
  assert.equal(child.acknowledged, false);
  assert.equal(s.char.pregnantPartnerId, null);
  assert.equal(fling.role, 'Ibu dari Anakmu');

  const qItem = s.modalQueue.find((m) => m.type === 'parent_pregnancy_confrontation');
  assert.ok(qItem, 'Konfrontasi orang tua harus diantrekan saat lahir di luar nikah');

  // Menu mantan berbeda dari pasangan
  const exMenu = getNpcInteractionMenu(s, fling);
  assert.ok(exMenu.some((it) => it.act === 'ex_child_support'));
  assert.ok(exMenu.some((it) => it.act === 'ex_reconcile'));
  assert.equal(exMenu.some((it) => it.act === 'flirt'), false);

  // Menu anak luar nikah punya opsi Akui Anak
  const childMenu = getNpcInteractionMenu(s, child);
  assert.ok(childMenu.some((it) => it.act === 'child_acknowledge'));
  const ackRes = performRoleRelAction(s, child.id, 'child_acknowledge');
  assert.equal(ackRes.ok, true, ackRes.msg);
  assert.equal(child.isOutOfWedlock, false);
  assert.equal(child.acknowledged, true);
  assert.equal(child.birthStatus, 'resmi');

  // Resolusi konfrontasi orang tua (opsi bertanggung jawab)
  const ppRes = resolveParentPregnancyConfrontation(s, 'apologize_single', qItem);
  assert.equal(ppRes.ok, true);
});

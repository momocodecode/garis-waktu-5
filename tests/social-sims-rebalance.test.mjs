import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame } from '../engine/state.js?v=v45';
import { applyStatDelta, currentYear } from '../engine/rules.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { ensureFinanceState } from '../engine/finance-engine.js?v=v45';
import {
  ensurePhoneState,
  generateIncomingMessages,
  replyChatMessage
} from '../engine/phone-engine.js?v=v45';
import {
  ensureNpcSocialFields,
  setNpcSentiment,
  computeNpcCompatibility,
  getNpcInteractionMenu,
  performUniversalRelAction
} from '../engine/relationship-engine.js?v=v45';

function makePhonePlayer({ birthYear = 2012, age = 12, cityId = 'jakarta', livingWithParents = true, seed = 77 } = {}) {
  const s = createNewGame({ name: 'Nadia', gender: 'P', birthYear, cityId, strata: 'menengah', mode: 'santai', seed });
  s.char.age = age;
  s.char.cityId = cityId;
  s.char.livingWithParents = livingWithParents;
  s.char.livingArrangement = livingWithParents ? 'orang_tua' : 'kos';
  ensureFinanceState(s);
  s.finance.possessions.push({ id: 'gd_hp_mid', name: 'Smartphone Pelajar', category: 'gadget', value: 2_500_000, condition: 100 });
  const p = ensurePhoneState(s);
  p.internetActive = true;
  (s.npcs || []).forEach((n) => {
    if (n.group === 'parents') n.cityId = cityId;
  });
  return s;
}

test('ChatAja sadar konteks: anak 12 th serumah tidak mendapat chat anak rantau', () => {
  const s = makePhonePlayer({ birthYear: 2012, age: 12, cityId: 'jakarta', livingWithParents: true, seed: 21 });
  // Pastikan hanya orang tua & teman agar deterministik
  s.npcs = (s.npcs || []).filter((n) => n.group === 'parents' || n.group === 'friends');
  const friend = s.npcs.find((n) => n.group === 'friends');
  if (friend) {
    friend.cityId = s.char.cityId;
    friend.lastContactYear = currentYear(s);
    s.edu.classmates = [{ ...friend }];
  }

  // Jalankan pada tahun yang memastikan parents & friends masuk giliran
  const msgs = generateIncomingMessages(s, 2024);
  const parentMsg = msgs.find((m) => m.group === 'parents');
  assert.ok(parentMsg, 'Harus ada pesan dari orang tua');
  assert.equal(parentMsg.contextKey, 'parents_living_together_minor');
  assert.doesNotMatch(parentMsg.text, /kapan (sempat )?main|uang cukup di sana|di rantau/i);

  const friendMsg = msgs.find((m) => m.group === 'friends');
  if (friendMsg) {
    assert.equal(friendMsg.contextKey, 'friends_recent');
    assert.doesNotMatch(friendMsg.text, /lama (nggak|tidak) ngobrol/i);
  }
});

test('ChatAja sadar konteks: anak dewasa pisah rumah mendapat chat parents_away', () => {
  const s = makePhonePlayer({ birthYear: 1998, age: 26, cityId: 'bandung', livingWithParents: false, seed: 22 });
  s.npcs = (s.npcs || []).filter((n) => n.group === 'parents');
  s.npcs[0].cityId = 'jakarta';

  const msgs = generateIncomingMessages(s, 2024);
  const parentMsg = msgs.find((m) => m.group === 'parents');
  assert.ok(parentMsg);
  assert.equal(parentMsg.contextKey, 'parents_away');
});

test('ChatAja 3 nada balasan menghasilkan kedekatan, mood, sentiment, dan teks balasan berbeda', () => {
  const sWarm = makePhonePlayer({ seed: 30 });
  sWarm.npcs = sWarm.npcs.filter((n) => n.group === 'parents');
  const pWarm = sWarm.npcs[0];
  pWarm.closeness = 50;
  pWarm.mood = 'tenang';
  const msgWarm = generateIncomingMessages(sWarm, 2024).find((m) => m.group === 'parents');
  const resWarm = replyChatMessage(sWarm, msgWarm.id, 'warm');
  assert.equal(resWarm.ok, true);
  assert.equal(msgWarm.replyTone, 'warm');
  assert.ok(msgWarm.replyText.length > 5);
  assert.equal(pWarm.closeness, 55);
  assert.equal(pWarm.mood, 'senang');
  assert.equal(pWarm.sentiment?.id, 'merasa_dihargai');

  const sShort = makePhonePlayer({ seed: 30 });
  sShort.npcs = sShort.npcs.filter((n) => n.group === 'parents');
  const pShort = sShort.npcs[0];
  pShort.closeness = 50;
  pShort.mood = 'tenang';
  const msgShort = generateIncomingMessages(sShort, 2024).find((m) => m.group === 'parents');
  const resShort = replyChatMessage(sShort, msgShort.id, 'short');
  assert.equal(resShort.ok, true);
  assert.equal(msgShort.replyTone, 'short');
  assert.equal(pShort.closeness, 48);
  assert.equal(pShort.mood, 'sensitif');
  assert.ok(pWarm.closeness > pShort.closeness);

  // Backward-compatible: tanpa argumen tone tetap jalan (default 'warm')
  const sDefault = makePhonePlayer({ seed: 31 });
  sDefault.npcs = sDefault.npcs.filter((n) => n.group === 'parents');
  const msgDef = generateIncomingMessages(sDefault, 2024).find((m) => m.group === 'parents');
  const resDef = replyChatMessage(sDefault, msgDef.id);
  assert.equal(resDef.ok, true);
  assert.equal(msgDef.replyTone, 'warm');
});

test('Sentiment masih_kesal memblokir compliment & joke, menampilkan apologize, dan bisa dipulihkan', () => {
  const s = makePhonePlayer({ age: 18, birthYear: 2006, seed: 45 });
  const parent = s.npcs.find((n) => n.group === 'parents');
  assert.ok(parent);
  parent.closeness = 80;
  parent.trait = 'hangat';
  ensureNpcSocialFields(s, parent);
  setNpcSentiment(parent, 'masih_kesal', 1);

  const menu = getNpcInteractionMenu(s, parent);
  assert.ok(menu.some((item) => item.act === 'apologize'), 'Menu harus menampilkan tombol Minta Maaf saat NPC masih kesal');

  const compRes = performUniversalRelAction(s, parent.id, 'compliment');
  assert.equal(compRes.ok, false);
  assert.equal(compRes.blockedBySentiment, true);

  const jokeRes = performUniversalRelAction(s, parent.id, 'joke');
  assert.equal(jokeRes.ok, false);
  assert.equal(jokeRes.blockedBySentiment, true);

  // Coba minta maaf sampai diterima (atau verifikasi cleared saat ok: true)
  let cleared = false;
  for (let i = 0; i < 6; i++) {
    s.quotas.npcInteract = {};
    const apRes = performUniversalRelAction(s, parent.id, 'apologize');
    if (apRes.ok && apRes.apologized) {
      cleared = true;
      break;
    }
  }
  assert.equal(cleared, true, 'Permintaan maaf pada NPC hangat dengan closeness tinggi harus bisa menghapus sentiment negatif');
  assert.equal(parent.sentiment, null);

  // Setelah sentiment hilang, compliment tidak lagi diblokir oleh sentiment
  s.quotas.npcInteract = {};
  const compAfter = performUniversalRelAction(s, parent.id, 'compliment');
  assert.notEqual(compAfter.blockedBySentiment, true);
});

test('Mood lelah pada NPC memperkuat efek help_task dan compatibility terbaca dari sifat', () => {
  const s1 = makePhonePlayer({ age: 20, birthYear: 2004, seed: 88 });
  s1.char.traits = ['berbakti'];
  const npcTired = s1.npcs.find((n) => n.group === 'parents');
  npcTired.trait = 'hangat';
  npcTired.closeness = 50;
  npcTired.stress = 70;
  npcTired.mood = 'lelah';
  assert.equal(computeNpcCompatibility(s1, npcTired).label, 'Cocok');

  const resTired = performUniversalRelAction(s1, npcTired.id, 'help_task');
  assert.equal(resTired.ok, true);
  assert.equal(npcTired.mood, 'senang');
  assert.equal(npcTired.sentiment?.id, 'merasa_dihargai');
  assert.ok(npcTired.closeness >= 57, `Diharapkan lonjakan besar saat lelah, dapat ${npcTired.closeness}`);
  assert.equal(npcTired.stress, 58);

  const s2 = makePhonePlayer({ age: 20, birthYear: 2004, seed: 88 });
  s2.char.traits = ['berbakti'];
  const npcCalm = s2.npcs.find((n) => n.group === 'parents');
  npcCalm.trait = 'hangat';
  npcCalm.closeness = 50;
  npcCalm.stress = 20;
  npcCalm.mood = 'tenang';
  performUniversalRelAction(s2, npcCalm.id, 'help_task');
  assert.ok(npcTired.closeness > npcCalm.closeness, 'help_task harus lebih berdampak pada NPC yang lelah dibanding yang tenang');
});

test('applyStatDelta: diminishing returns lembut, milestone bypass, perlambatan stres berat tanpa mentok 72, dan funRepeat', () => {
  const s = createNewGame({ name: 'Arif', gender: 'L', birthYear: 2000, cityId: 'jakarta', strata: 'menengah', mode: 'santai', seed: 12 });
  s.char.hidden.stres = 10;
  s.finance.slikCol = 1;
  s.char.illnesses = [];

  // Di 70-84: +10 melambat lembut jadi +7 (round(10 * 0.72) = 7)
  s.char.stats.kebahagiaan = 82;
  applyStatDelta(s, { kebahagiaan: 10 });
  assert.equal(s.char.stats.kebahagiaan, 89);

  // Di >= 92: +10 jadi +5 (bukan mentok +1)
  s.char.stats.kecerdasan = 92;
  applyStatDelta(s, { kecerdasan: 10 });
  assert.equal(s.char.stats.kecerdasan, 97);

  // Milestone mem-bypass diminishing returns
  s.char.stats.kebahagiaan = 85;
  applyStatDelta(s, { kebahagiaan: 12 }, { isMilestone: true });
  assert.equal(s.char.stats.kebahagiaan, 97);

  // Stres berat (>= 85) hanya memperlambat kenaikan, TIDAK mengunci di 72
  s.char.hidden.stres = 88;
  s.char.stats.kebahagiaan = 72;
  applyStatDelta(s, { kebahagiaan: 10 });
  assert.ok(s.char.stats.kebahagiaan > 72 && s.char.stats.kebahagiaan < 82, `Stres berat memperlambat kenaikan tanpa mentok 72, dapat ${s.char.stats.kebahagiaan}`);

  // funRepeat decay lembut: ke-1..3 penuh, ke-4 setengah, ke-6+ tetap +1 (diuji terpisah dari anggaran tahunan sebelumnya)
  s.char.annualStatGain = {};
  s.char.hidden.stres = 10;
  s.char.stats.kebahagiaan = 40;
  applyStatDelta(s, { kebahagiaan: 5 }, { funCategory: 'cfd' }); // ke-1: +5 -> 45
  applyStatDelta(s, { kebahagiaan: 5 }, { funCategory: 'cfd' }); // ke-2: +5 -> 50
  applyStatDelta(s, { kebahagiaan: 5 }, { funCategory: 'cfd' }); // ke-3: +5 -> 55
  applyStatDelta(s, { kebahagiaan: 5 }, { funCategory: 'cfd' }); // ke-4: +3 -> 58
  assert.equal(s.char.stats.kebahagiaan, 58);
});

test('Hedonic treadmill tahunan menurunkan kebahagiaan > 90 tanpa rekreasi, kecerdasan > 80 tanpa belajar, dan penampilan > 75 tanpa perawatan', () => {
  const s = createNewGame({ name: 'Rina', gender: 'P', birthYear: 1998, cityId: 'jakarta', strata: 'menengah', mode: 'santai', seed: 19 });
  s.char.age = 24;
  s.edu.statusAktif = 'lulus';
  s.weeklySchedule = { ...(s.weeklySchedule || {}), belajar_mandiri: 0, les: 0, hobi: 0 };
  s.char.stats.kebahagiaan = 95;
  s.char.stats.kecerdasan = 90;
  s.char.stats.penampilan = 88;
  s.char.lastDone = { studyOrRead: -1, grooming: -1, leisure: -1 };
  s.char.hidden.stres = 20;
  ensureFinanceState(s);

  advanceTurn(s);

  assert.ok(s.char.stats.kebahagiaan < 95, `Kebahagiaan > 90 tanpa rekreasi meluruh lembut saat ganti tahun, dapat ${s.char.stats.kebahagiaan}`);
  assert.ok(s.char.stats.kecerdasan < 90, `Kecerdasan > 80 tanpa belajar harus meluruh, dapat ${s.char.stats.kecerdasan}`);
  assert.ok(s.char.stats.penampilan < 88, `Penampilan > 75 tanpa perawatan harus meluruh, dapat ${s.char.stats.penampilan}`);
});

test('Teman sekelas & pacar sekolah di Indonesia tidak pernah dianggap LDR meski beda originRegion', async () => {
  const { ensureSchoolSocial } = await import('../engine/education-engine.js?v=v45');
  const { isSameLocationWithNpc, getPartnerLocationStatus } = await import('../engine/partner-engine.js?v=v45');
  const { migrateState } = await import('../engine/storage.js?v=v45');

  const s = createNewGame({ name: 'Ahmad', gender: 'L', birthYear: 2010, cityId: 'surabaya', strata: 'menengah', mode: 'santai', seed: 55 });
  s.char.age = 14;
  s.edu.statusAktif = 'aktif_sekolah';
  s.edu.jenjangAktif = 'SMP/MTs';
  s.edu.institusi = { id: 'smp_test', name: 'SMP Santa Maria', cityId: 'surabaya', scope: 'nasional' };
  s.edu.classmates = [];
  ensureSchoolSocial(s);
  assert.ok(s.edu.classmates.length >= 8);
  for (const c of s.edu.classmates) {
    assert.equal(c.cityId, 'surabaya', `Teman sekelas ${c.name} harus sekota di Surabaya, bukan ${c.cityId}`);
    assert.equal(isSameLocationWithNpc(s, c), true);
  }

  // Simulasi save lama: Pacar Sekolah punya cityId: 'medan' padahal satu sekolah di Surabaya
  const gf = {
    id: 'cls_old_gf', name: 'Sarah Putri Nasution', role: 'Pacar Sekolah', classRole: 'Teman Sebangku',
    group: 'partner', age: 13, cityId: 'medan', country: 'Indonesia', alive: true
  };
  s.edu.classmates.push(gf);
  s.npcs.push({ ...gf });
  assert.equal(isSameLocationWithNpc(s, gf), true);
  assert.equal(getPartnerLocationStatus(s, gf).sameLoc, true);

  const migrated = migrateState(JSON.parse(JSON.stringify(s)));
  const migratedGf = migrated.npcs.find((n) => n.id === 'cls_old_gf');
  assert.equal(migratedGf.cityId, 'surabaya');
});

test('Buku Resep mulai dari 0, label menu tanpa pola A & B, dan Pindah Agama di menu Ibadah', async () => {
  const { ensureFinanceState } = await import('../engine/finance-engine.js?v=v45');
  const { ensureCreditState } = await import('../engine/credit-pinjol-engine.js?v=v45');
  const { ACTIVITIES_32 } = await import('../data/activities-data.js?v=v45');
  const { PREMIUM_ASSETS_CATALOG } = await import('../data/assets-shop-data.js?v=v45');
  const { getActivitySubOptions, runActivityOption } = await import('../engine/activity-engine.js?v=v45');

  const s = createNewGame({ name: 'Dina', gender: 'P', birthYear: 2002, cityId: 'bandung', strata: 'menengah', mode: 'santai', seed: 91 });
  s.char.age = 22;
  ensureFinanceState(s);
  ensureCreditState(s);
  assert.deepEqual(s.finance.cookbook, []);

  for (const act of ACTIVITIES_32) {
    assert.doesNotMatch(act.name, /&/, `Nama aktivitas "${act.name}" tidak boleh memakai "&"`);
  }
  for (const spec of Object.values(PREMIUM_ASSETS_CATALOG)) {
    assert.doesNotMatch(spec.name, /&/, `Nama aset premium "${spec.name}" tidak boleh memakai "&"`);
  }

  assert.equal(getActivitySubOptions(s, 'identity').some((o) => o.id === 'pindah_agama'), false);
  assert.equal(getActivitySubOptions(s, 'pray').some((o) => o.id === 'pindah_agama'), true);
  assert.equal(runActivityOption(s, 'pray', 'pindah_agama').openModal, 'convert_religion');
});


import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewGame } from '../engine/state.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import {
  performUniversalRelAction,
  performRoleRelAction,
  isSameLocationWithNpc
} from '../engine/relationship-engine.js?v=v45';
import {
  getPartnerLocationStatus,
  getPartnerActionMenu,
  runPartnerLdrAction,
  runPartnerLocalAction,
  bookPartnerReunion,
  computePartnerRelocationChance,
  relocatePartnerToPlayer,
  handlePartnerOnPlayerRelocate,
  attemptCheating,
  resolveCheatingConfrontation,
  evaluateAnnualPartnerCheating,
  resolvePartnerAffairEvent,
  triggerTeenJealousyDrama
} from '../engine/partner-engine.js?v=v45';
import { buildDependentVisaForPartner, returnCharacterToIndonesia } from '../engine/abroad-engine.js?v=v45';
import { generateIncomingMessages, replyChatMessage } from '../engine/phone-engine.js?v=v45';

function makeAdultWithPartner({
  playerCountry = 'Indonesia',
  playerCityId = 'jakarta',
  playerAbroadCity = null,
  playerAge = 26,
  partnerRole = 'Pacar',
  partnerCountry = 'Indonesia',
  partnerCityId = 'surabaya',
  partnerAbroadCity = null,
  partnerAge = 25,
  closeness = 75,
  trust = 75,
  cash = 250_000_000,
  visa = null
} = {}) {
  const s = createNewGame({ seed: 4242, cityId: playerCityId, birthYear: 1998, strata: 'atas' });
  s.char.age = playerAge;
  s.char.country = playerCountry;
  s.char.abroadCity = playerAbroadCity;
  if (visa) {
    s.char.visa = visa;
    s.char.visaStatus = visa.category === 'student' ? 'student' : visa.category === 'work_sponsored' ? 'work' : 'none';
    s.char.visaYearsLeft = visa.yearsLeft || 0;
  }
  s.finance.cash = cash;
  s.char.inPrison = 0;

  const partner = {
    id: 'npc_partner_test',
    name: 'Rani Kusuma',
    nickname: 'Rani',
    gender: 'P',
    role: partnerRole,
    group: 'partner',
    inRelasi: true,
    age: partnerAge,
    alive: true,
    cityId: partnerCityId,
    country: partnerCountry,
    abroadCity: partnerAbroadCity,
    inHousehold: partnerRole === 'Suami' || partnerRole === 'Istri'
      ? (partnerCountry === playerCountry && partnerCityId === playerCityId)
      : false,
    closeness,
    trust,
    respect: 70,
    openMinded: 65,
    religiosity: 45,
    stress: 20,
    trait: 'hangat',
    monthlySalary: 5_000_000,
    savings: 20_000_000,
    lastContactAge: playerAge,
    memories: []
  };
  s.npcs.push(partner);
  return { state: s, partner };
}

test('1. LDR gate blocks movie, make_love, assault, spend_time while allowing insult, video_call, watch_party, and online gift with shipping', () => {
  const { state, partner } = makeAdultWithPartner({
    playerCountry: 'Jepang',
    playerAbroadCity: 'Tokyo',
    partnerCountry: 'Indonesia',
    partnerCityId: 'jakarta'
  });

  assert.equal(isSameLocationWithNpc(state, partner), false);
  const loc = getPartnerLocationStatus(state, partner);
  assert.equal(loc.crossCountry, true);
  assert.equal(loc.label, 'LDR Beda Negara');

  const mv = performUniversalRelAction(state, partner.id, 'movie');
  assert.equal(mv.ok, false);
  assert.equal(mv.blockedByLdr, true);

  const ml = performRoleRelAction(state, partner.id, 'make_love');
  assert.equal(ml.ok, false);
  assert.equal(ml.blockedByLdr, true);

  const as = performUniversalRelAction(state, partner.id, 'assault', { move: 'Pukul', target: 'Bahu' });
  assert.equal(as.ok, false);
  assert.equal(as.blockedByLdr, true);

  const st = performUniversalRelAction(state, partner.id, 'spend_time');
  assert.equal(st.ok, false);
  assert.equal(st.blockedByLdr, true);

  // Remote insult allowed with remote narrative
  const ins = performUniversalRelAction(state, partner.id, 'insult');
  assert.equal(ins.ok, true);
  assert.equal(ins.remoteArgument, true);
  assert.match(ins.msg, /chat\/telepon/i);

  // Online gift allowed with international shipping cost
  const gf = performUniversalRelAction(state, partner.id, 'gift', { giftId: 'cokelat' });
  assert.equal(gf.ok, true);
  assert.equal(gf.isOnlineDelivery, true);
  assert.ok(gf.shippingCost > 0);

  // LDR actions work
  const vc = runPartnerLdrAction(state, partner.id, 'video_call');
  assert.equal(vc.ok, true);
  const wp = runPartnerLdrAction(state, partner.id, 'watch_party');
  assert.equal(wp.ok, true);
  const cp = runPartnerLdrAction(state, partner.id, 'care_package', { packageId: 'snack_box' });
  assert.equal(cp.ok, true);
  assert.ok(cp.shippingCost > 0);
});

test('2. Abroad assault against local foreign NPC uses local law/visa sanctions without domestic SKCK text', () => {
  const { state } = makeAdultWithPartner({
    playerCountry: 'Amerika Serikat',
    playerAbroadCity: 'Boston',
    visa: { code: 'F-1', label: 'Visa Pelajar F-1', category: 'student', country: 'Amerika Serikat', yearsLeft: 3, violationCount: 0 }
  });
  const localNpc = {
    id: 'npc_local_us',
    name: 'Mike Carter',
    role: 'Kenalan',
    group: 'friends',
    age: 25,
    alive: true,
    country: 'Amerika Serikat',
    abroadCity: 'Boston',
    cityId: 'Boston',
    closeness: 40,
    trust: 40,
    memories: []
  };
  state.npcs.push(localNpc);
  assert.equal(isSameLocationWithNpc(state, localNpc), true);

  const res = performUniversalRelAction(state, localNpc.id, 'assault', {
    move: 'Pukul',
    target: 'Bahu',
    forcePolice: true,
    forceDeport: true
  });
  assert.equal(res.ok, true);
  assert.equal(res.abroadLegal, true);
  assert.equal(res.deported, true);
  assert.equal(state.char.country, 'Indonesia');
  assert.doesNotMatch(res.msg, /SKCK/i);
  assert.match(res.msg, /deportasi/i);
});

test('3. Reunion visit unlocks movie & make_love for reunionActiveYear', () => {
  const { state, partner } = makeAdultWithPartner({
    playerCountry: 'Indonesia',
    playerCityId: 'jakarta',
    partnerCountry: 'Indonesia',
    partnerCityId: 'bali'
  });
  assert.equal(isSameLocationWithNpc(state, partner), false);

  const re = bookPartnerReunion(state, partner.id, 'dinner');
  assert.equal(re.ok, true);
  assert.equal(partner.reunionActiveYear, currentYear(state));
  assert.equal(isSameLocationWithNpc(state, partner), true);
  assert.equal(getPartnerLocationStatus(state, partner).label, 'Sedang Reunion');

  const mv = performUniversalRelAction(state, partner.id, 'movie');
  assert.equal(mv.ok, true);
  partner.religiosity = 20;
  partner.closeness = 85;
  const ml = performRoleRelAction(state, partner.id, 'make_love');
  assert.equal(ml.ok, true);
});

test('4. Relocate partner: harder unmarried, easier married + Dependent Visa F-2 non-working & return home handling', () => {
  const unmarried = makeAdultWithPartner({
    playerCountry: 'Amerika Serikat',
    playerAbroadCity: 'New York',
    partnerRole: 'Pacar',
    partnerCountry: 'Indonesia',
    partnerCityId: 'bandung',
    closeness: 70,
    trust: 65,
    visa: { code: 'F-1', label: 'Visa Pelajar F-1', category: 'student', country: 'Amerika Serikat', yearsLeft: 3 }
  });
  unmarried.partner.openMinded = 35;
  unmarried.partner.religiosity = 80;
  unmarried.partner.monthlySalary = 15_000_000;

  const married = makeAdultWithPartner({
    playerCountry: 'Amerika Serikat',
    playerAbroadCity: 'New York',
    partnerRole: 'Istri',
    partnerCountry: 'Indonesia',
    partnerCityId: 'bandung',
    closeness: 85,
    trust: 85,
    visa: { code: 'F-1', label: 'Visa Pelajar F-1', category: 'student', country: 'Amerika Serikat', yearsLeft: 3 }
  });

  const cUn = computePartnerRelocationChance(unmarried.state, unmarried.partner);
  const cMa = computePartnerRelocationChance(married.state, married.partner);
  assert.ok(cMa.chance > cUn.chance + 0.35, `Expected married chance (${cMa.chance}) >> unmarried chance (${cUn.chance})`);

  const depVisa = buildDependentVisaForPartner(married.state, 'Amerika Serikat');
  assert.equal(depVisa.code, 'F-2');
  assert.equal(depVisa.canWork, false);

  const relRes = relocatePartnerToPlayer(married.state, married.partner.id, { forceAccept: true });
  assert.equal(relRes.ok, true);
  assert.equal(married.partner.country, 'Amerika Serikat');
  assert.equal(married.partner.inHousehold, true);
  assert.equal(married.partner.visa.code, 'F-2');
  assert.equal(married.partner.visa.canWork, false);
  assert.equal(isSameLocationWithNpc(married.state, married.partner), true);

  // Pulang permanen ke Indonesia membawa pasangan
  const retInfo = returnCharacterToIndonesia(married.state);
  assert.equal(retInfo.householdPartner?.id, married.partner.id);
  const bringRes = handlePartnerOnPlayerRelocate(married.state, 'bring', { country: 'Indonesia', cityId: 'jakarta', forceAccept: true });
  assert.equal(bringRes.outcome, 'brought');
  assert.equal(married.partner.country, 'Indonesia');
  assert.equal(married.partner.visa, null);
});

test('5. New local partner interactions work and enforce annual quotas', () => {
  const { state, partner } = makeAdultWithPartner({
    playerCountry: 'Indonesia',
    playerCityId: 'jakarta',
    partnerRole: 'Istri',
    partnerCountry: 'Indonesia',
    partnerCityId: 'jakarta',
    closeness: 70,
    trust: 70
  });

  assert.equal(runPartnerLocalAction(state, partner.id, 'date_night', { dateId: 'piknik' }).ok, true);
  assert.equal(runPartnerLocalAction(state, partner.id, 'deep_talk').ok, true);
  assert.equal(runPartnerLocalAction(state, partner.id, 'anniversary').ok, true);
  // Anniversary capped at 1x/year
  assert.equal(runPartnerLocalAction(state, partner.id, 'anniversary').ok, false);

  const js = runPartnerLocalAction(state, partner.id, 'joint_save', { amount: 2_000_000 });
  assert.equal(js.ok, true);
  assert.equal(partner.jointSavings, 2_000_000);

  partner.trust = 35;
  assert.equal(runPartnerLocalAction(state, partner.id, 'apologize').ok, true);
  assert.equal(runPartnerLocalAction(state, partner.id, 'counseling').ok, true);
  assert.equal(runPartnerLocalAction(state, partner.id, 'baby_talk').ok, true);

  const menu = getPartnerActionMenu(state, partner);
  assert.equal(menu.mode, 'local');
});

test('6. Cheating system: locked <18, adult player cheating + HRD + confrontation 3 choices, and partner cheating back + ChatAja hint', () => {
  // Teen locked
  const teen = makeAdultWithPartner({
    playerAge: 16,
    partnerAge: 16,
    partnerRole: 'Pacar Sekolah',
    partnerCityId: 'jakarta'
  });
  const teenCheat = attemptCheating(teen.state, { sourceId: 'dating_app', targetAge: 16 });
  assert.equal(teenCheat.ok, false);
  assert.equal(teenCheat.blockedByAge, true);
  const teenDrama = triggerTeenJealousyDrama(teen.state, teen.partner.id);
  assert.equal(teenDrama.ok, true);
  assert.equal(teenDrama.teenDrama, true);

  // Adult cheating with coworker + forced HRD + caught
  const adult = makeAdultWithPartner({
    playerAge: 28,
    partnerAge: 27,
    partnerRole: 'Istri',
    partnerCityId: 'jakarta',
    cash: 100_000_000
  });
  adult.state.career.jobId = 'staff_it';
  adult.state.career.coworkers = [{ id: 'cw_1', name: 'Dina Sari', gender: 'P', age: 25, alive: true, closeness: 60 }];
  const prevIntegritas = adult.state.char.hidden.integritas;
  const ch = attemptCheating(adult.state, {
    sourceId: 'coworker',
    targetNpcId: 'cw_1',
    targetAge: 25,
    forceDiscover: true,
    forceHrd: true
  });
  assert.equal(ch.ok, true);
  assert.equal(ch.discovered, true);
  assert.equal(ch.hrdTriggered, true);
  assert.equal(adult.state.career.spKantor, 1);
  assert.equal(adult.state.char.cheatedCount, 1);
  assert.ok(adult.state.char.flags.includes('pernah_selingkuh'));
  assert.ok(adult.state.char.habitScore.licik >= 2);
  assert.ok(adult.state.char.hidden.integritas < prevIntegritas);

  // Leave for affair splits married assets & promotes coworker
  const conf = resolveCheatingConfrontation(adult.state, 'leave_for_affair', ch.affairMeta);
  assert.equal(conf.ok, true);
  assert.equal(conf.outcome, 'left_for_affair');
  assert.ok(conf.split > 0);
  const newP = adult.state.npcs.find((n) => n.group === 'partner' && n.alive);
  assert.equal(newP?.id, 'cw_1');

  // Partner cheating back via ChatAja hint
  const back = makeAdultWithPartner({
    playerAge: 29,
    partnerAge: 28,
    partnerRole: 'Pacar',
    partnerCityId: 'jakarta',
    partnerCountry: 'Indonesia',
    playerCityId: 'surabaya',
    closeness: 25,
    trust: 25
  });
  back.partner.ldrYears = 3;
  back.partner.partnerCheatingActive = true;
  back.partner.partnerCheatingDiscovered = false;
  back.partner.partnerCheatingHinted = false;
  back.state.finance.possessions = [{ id: 'p_hp', itemId: 'gd_hp_mid', name: 'Smartphone Harian' }];
  back.state.phone = { owned: true, tier: 'smartphone', deviceName: 'Smartphone Harian', internetActive: true, messages: [], unreadMessages: 0 };
  back.state.char.birthYear = 1995; // year 2024 -> smartphone era
  const msgs = generateIncomingMessages(back.state, 2024);
  const hintMsg = msgs.find((m) => m.kind === 'partner_affair_hint');
  assert.ok(hintMsg, 'Expected ChatAja hint message when partner is secretly cheating');
  const rep = replyChatMessage(back.state, hintMsg.id);
  assert.equal(rep.openAffairModal, true);
  assert.equal(back.partner.partnerCheatingDiscovered, true);

  const endRes = resolvePartnerAffairEvent(back.state, 'break_up_divorce');
  assert.equal(endRes.outcome, 'ended');
  assert.equal(back.partner.group, 'exes');

  // migrateState compatibility
  const legacy = createNewGame({ seed: 100 });
  delete legacy.char.cheatedCount;
  delete legacy.quotas.partner;
  migrateState(legacy);
  assert.equal(legacy.char.cheatedCount, 0);
  assert.deepEqual(legacy.quotas.partner, {});

  // annual cheating evaluator runs safely
  const evalRes = evaluateAnnualPartnerCheating(adult.state, currentYear(adult.state));
  assert.equal(typeof evalRes.triggered, 'boolean');
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame, createLegacyChildState } from '../engine/state.js?v=v45';
import {
  publishNativeSocialPost,
  claimNativeSocialEndorse,
  computeLaptopFreelanceSynergy,
  runLaptopFreelanceProject,
  ensureLaptopState,
  ensurePhoneState,
  createNativeSocialAccount
} from '../engine/phone-engine.js?v=v45';
import { syncSocialMediaState } from '../engine/wni-adult-engine.js?v=v45';
import {
  evaluateSmartGiftMatch,
  performUniversalRelAction,
  performRoleRelAction
} from '../engine/relationship-engine.js?v=v45';
import {
  computeCareerTalentSkillBonus,
  getLuxuryAttireBuff,
  estimateJobInterviewPassChance,
  estimatePromoQuizPassChance,
  workAction,
  runPoliticsAction,
  ensurePoliticsState
} from '../engine/career-assets-engine.js?v=v45';
import { completeFitnessSession, ensureFitnessState } from '../engine/fitness-engine.js?v=v45';
import { applyWeeklyScheduleOnNewYear, ensureWeeklySchedule } from '../engine/schedule-engine.js?v=v45';
import { performInstantSocialInteraction } from '../engine/social-interaction-engine.js?v=v45';
import {
  runUnderworldAction,
  processAnnualUnderworldTurn,
  runEliteAction,
  ensureUnderworldState,
  ensureEliteState
} from '../engine/underworld-engine.js?v=v45';
import { LAPTOP_FREELANCE_PROJECTS } from '../data/phone-apps-data.js?v=v45';

function makeAdultState(seed = 'tahap_b_test') {
  const s = createNewGame({ seed, startYear: 2022, name: 'Bima', gender: 'L', cityId: 'jakarta' });
  s.char.age = 26;
  s.char.alive = true;
  s.char.inPrison = 0;
  s.char.skckClean = true;
  s.char.licenses.ktp = true;
  s.char.hidden.ketenaran = 10;
  s.char.hidden.atletisme = 35;
  s.char.stats.kesehatan = 80;
  s.char.stats.kebahagiaan = 70;
  s.char.stats.kecerdasan = 70;
  s.char.stats.energi = 100;
  s.char.stats.stres = 20;
  s.finance.cash = 2_000_000_000;
  s.finance.bank = 10_000_000_000;
  s.edu.ijazahTertinggi = 'S1';
  s.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
  s.edu.statusAktif = 'lulus';
  s.finance.possessions = [
    { id: 'hp_iphone_pro', itemId: 'hp_iphone_pro', name: 'iPhone Pro', category: 'gadget', subCategory: 'smartphone', phoneTier: 'flagship', phoneOs: 'ios', cameraScore: 96, perfScore: 96, value: 19_800_000, isFake: false },
    { id: 'gd_laptop', itemId: 'gd_laptop', name: 'Laptop Kerja', category: 'gadget', subCategory: 'laptop', perfScore: 70, value: 10_500_000, isFake: false }
  ];
  ensurePhoneState(s);
  s.phone.internetActive = true;
  s.phone.mobileDataOn = true;
  s.phone.wifiOn = true;
  s.phone.dataQuotaGb = 20;
  ensureLaptopState(s);
  return s;
}

test('Synergy 1: Medsos viral & milestone follower menaikkan ketenaran dan membantu PDKT', () => {
  const s = makeAdultState('syn_social');
  const openRes = createNativeSocialAccount(s, 'x');
  assert.equal(openRes.ok, true);
  const sm = syncSocialMediaState(s);
  const acc = sm.accounts.find((a) => a.id === 'x');
  assert.ok(acc, 'x account should exist');
  acc.followers = 9800;
  sm.followers = 9800;
  s.char.hidden.ketenaran = 15;
  const beforeFame = s.char.hidden.ketenaran;

  const postRes = publishNativeSocialPost(s, 'x', 'keseharian', { forceOutcome: 'viral' });
  assert.equal(postRes.ok, true, postRes.msg);
  assert.ok(s.char.hidden.ketenaran > beforeFame, 'viral post should raise ketenaran');
  assert.ok((postRes.fameGain || 0) >= 8, 'viral post should return fameGain');
  assert.ok((postRes.milestonesHit || []).some((m) => /10rb/i.test(String(m))), '10k milestone should be recorded when crossing 10k');
  assert.ok((s.phone?.notifications || []).some((n) => /10rb|Milestone|pengikut/i.test(`${n.title} ${n.text}`)), 'milestone notification should be pushed');

  // Endorse also grants fameGain
  const endRes = claimNativeSocialEndorse(s, 'x');
  assert.equal(endRes.ok, true);
  assert.ok((endRes.fameGain || 0) > 0, 'endorse should grant fameGain');

  // Asmara bonus when ketenaran >= 45
  const lowFame = makeAdultState('syn_pdkt_low');
  const highFame = makeAdultState('syn_pdkt_high');
  for (const st of [lowFame, highFame]) {
    st.npcs.push({
      id: 'npc_crush',
      name: 'Nadia',
      gender: 'P',
      age: 24,
      role: 'Teman',
      group: 'friends',
      alive: true,
      closeness: 55,
      trust: 60,
      respect: 60,
      relStatus: 'single'
    });
  }
  lowFame.char.hidden.ketenaran = 10;
  highFame.char.hidden.ketenaran = 75;

  const rLow = performRoleRelAction(lowFame, 'npc_crush', 'ask_out');
  const rHigh = performRoleRelAction(highFame, 'npc_crush', 'ask_out');
  assert.equal(rHigh.fameBonusApplied, true);
  assert.ok((rHigh.acceptChancePct || 0) > (rLow.acceptChancePct || 0), 'high ketenaran should boost ask_out acceptance chance');
});

test('Synergy 2: Bakat genetik & skill memengaruhi karier dan laptop freelance', () => {
  const low = makeAdultState('syn_talent_low');
  const high = makeAdultState('syn_talent_high');
  low.char.talents = { logika: 25, keterampilan: 20, seni: 20, bahasa: 20, sosial: 20, olahraga: 20, musik: 20 };
  low.char.skills = { languages: {}, instruments: {}, cooking: {}, gardening: 0 };
  low.char.languages = {};
  high.char.talents = { logika: 92, keterampilan: 90, seni: 85, bahasa: 88, sosial: 85, olahraga: 50, musik: 50 };
  high.char.skills = { languages: { inggris: 85, jepang: 70 }, instruments: { piano: 75 }, cooking: { nusantara: 80 }, gardening: 40 };
  high.char.languages = { inggris: 85, jepang: 70 };

  const techJob = { id: 'it_dev', title: 'Software Engineer', sector: 'teknologi', cat: 'tech', quizCat: 'tek' };
  const bLow = computeCareerTalentSkillBonus(low, techJob);
  const bHigh = computeCareerTalentSkillBonus(high, techJob);
  assert.ok(bHigh.chanceBonus > bLow.chanceBonus, 'high talents should boost job interview bonus');
  assert.ok(bHigh.perfBonus > bLow.perfBonus, 'high talents should boost perf bonus');

  const ivLow = estimateJobInterviewPassChance(low, 'swe');
  const ivHigh = estimateJobInterviewPassChance(high, 'swe');
  assert.ok(ivHigh.pct > ivLow.pct, `interview chance should reflect talent bonus (${ivHigh.pct} vs ${ivLow.pct})`);
  assert.ok((ivHigh.talentBonusPct || 0) > (ivLow.talentBonusPct || 0));

  // Career promo quiz & overtime bonus
  for (const st of [low, high]) {
    st.career.jobId = 'swe';
    st.career.title = 'Junior Software Engineer';
    st.career.sector = 'korporat';
    st.career.company = 'PT Teknologi Digital Indonesia';
    st.career.salary = 15_000_000;
    st.career.performance = 60;
    st.career.level = 0;
    st.career.ladder = ['Junior Software Engineer', 'Senior Software Engineer'];
  }
  const promoLow = estimatePromoQuizPassChance(low);
  const promoHigh = estimatePromoQuizPassChance(high);
  assert.ok((promoHigh.talentPerfBonus || 0) > (promoLow.talentPerfBonus || 0), 'promo quiz should grant talentPerfBonus');

  const otLow = workAction(low, 'overtime');
  const otHigh = workAction(high, 'overtime');
  assert.equal(otLow.ok, true);
  assert.equal(otHigh.ok, true);
  assert.ok(high.career.performance >= low.career.performance, 'overtime perf should benefit from talent/skill');

  // Laptop freelance synergy
  const proj = LAPTOP_FREELANCE_PROJECTS[0];
  const synLow = computeLaptopFreelanceSynergy(low, proj);
  const synHigh = computeLaptopFreelanceSynergy(high, proj);
  assert.ok(synHigh.mult > synLow.mult, 'high talent/skill should increase freelance payout multiplier');
  assert.ok(synHigh.successPct > synLow.successPct, 'high talent/skill should increase freelance success chance');

  const fLow = runLaptopFreelanceProject(low, proj.id, { forceSuccess: true });
  const fHigh = runLaptopFreelanceProject(high, proj.id, { forceSuccess: true });
  assert.equal(fLow.ok, true);
  assert.equal(fHigh.ok, true);
  assert.ok(fHigh.talentSkillMult > fLow.talentSkillMult);
});

test('Synergy 3: Fitness Hub terhubung ke Jadwal 168 Jam & daya tarik romantis', () => {
  const s = makeAdultState('syn_fitness');
  ensureFitnessState(s);
  ensureWeeklySchedule(s);
  s.weeklySchedule.olahraga = 0;

  const fitRes = completeFitnessSession(s, { exerciseId: 'rumah_pushup', loadPct: 100, hits: 10, total: 10, score: 90 });
  assert.equal(fitRes.ok, true);
  assert.equal(s.fitness.lastActiveYear, s.char.age);
  assert.ok((s.fitness.sessionsThisYear || 0) >= 1);

  const healthBefore = s.char.stats.kesehatan;
  applyWeeklyScheduleOnNewYear(s);
  assert.ok(s.char.stats.kesehatan >= healthBefore, 'active Fitness Hub should prevent lack-of-exercise penalty even when ws.olahraga is 0');
  assert.equal(s.fitness.sessionsThisYear, 0, 'sessionsThisYear resets on new year');
  assert.match(JSON.stringify(s.journal), /Fitness Hub/i, 'journal should credit Fitness Hub');

  // Romantic attraction bonus when atletisme >= 70
  const lowFit = makeAdultState('syn_rom_low');
  const highFit = makeAdultState('syn_rom_high');
  for (const st of [lowFit, highFit]) {
    st.npcs.push({
      id: 'npc_partner',
      name: 'Raka',
      gender: 'P',
      age: 25,
      role: 'Pacar',
      group: 'partner',
      alive: true,
      closeness: 60,
      trust: 65,
      respect: 65,
      relStatus: 'dating',
      personality: 'hangat',
      openMinded: 70
    });
  }
  lowFit.char.hidden.atletisme = 40;
  highFit.char.hidden.atletisme = 88;
  const iLow = performInstantSocialInteraction(lowFit, 'npc_partner', 'romantis_gandeng_tangan');
  const iHigh = performInstantSocialInteraction(highFit, 'npc_partner', 'romantis_gandeng_tangan');
  assert.equal(iLow.ok, true);
  assert.equal(iHigh.ok, true);
  const cLow = lowFit.npcs.find((n) => n.id === 'npc_partner').closeness;
  const cHigh = highFit.npcs.find((n) => n.id === 'npc_partner').closeness;
  assert.ok(cHigh > cLow, `high atletisme should boost romantic closeness (${cHigh} vs ${cLow})`);
});

test('Synergy 4: Barang BelanjaAja (pakaian formal & jam mewah) dan Kado Cerdas NPC', () => {
  const plain = makeAdultState('syn_attire_plain');
  const luxury = makeAdultState('syn_attire_lux');
  luxury.finance.possessions.push(
    { id: 'jas_formal', itemId: 'jas_formal', name: 'Setelan Jas Formal', category: 'fashion', value: 4_500_000, isFake: false },
    { id: 'jwl_jam_mewah', itemId: 'jwl_jam_mewah', name: 'Jam Tangan Mekanik Swiss', category: 'perhiasan', value: 165_000_000, isFake: false }
  );

  const buffPlain = getLuxuryAttireBuff(plain);
  const buffLux = getLuxuryAttireBuff(luxury);
  assert.equal(buffPlain.bonusChance, 0);
  assert.equal(buffLux.hasFormal, true);
  assert.equal(buffLux.hasLuxury, true);
  assert.ok(Math.abs(buffLux.bonusChance - 0.10) < 0.001, 'formal + luxury watch should give +10% interview buff');
  assert.equal(buffLux.eliteBonus, 6, 'formal + luxury watch should give +6 Elite buff');

  // Fake watch must NOT grant buff
  const fake = makeAdultState('syn_attire_fake');
  fake.finance.possessions.push({ id: 'kw_jam', itemId: 'kw_jam', name: 'Jam Tangan Sultan Replika', category: 'imitasi', isFake: true });
  assert.equal(getLuxuryAttireBuff(fake).bonusChance, 0);

  // Elite action applies attire.eliteBonus without throwing
  for (const st of [plain, luxury]) {
    st.finance.bank = 20_000_000_000;
    st.char.hidden.ketenaran = 80;
    ensureEliteState(st);
    st.elite.socialInfluence = 20;
  }
  const ePlain = runEliteAction(plain, 'donasi_beasiswa');
  const eLux = runEliteAction(luxury, 'donasi_beasiswa');
  assert.equal(ePlain.ok, true);
  assert.equal(eLux.ok, true);
  assert.equal(luxury.elite.socialInfluence - plain.elite.socialInfluence, 6, 'luxury attire should add +6 socialInfluence in Elite action');
  assert.match(eLux.resultCard.body, /Penampilan berkelas/);

  // Smart gift matching
  const ibuHangat = { id: 'npc_ibu', name: 'Siti', role: 'Ibu', group: 'family', trait: 'hangat', age: 52, alive: true, closeness: 60, trust: 60, job: 'Ibu Rumah Tangga' };
  const devFriend = { id: 'npc_dev', name: 'Dimas', role: 'Teman', group: 'friends', trait: 'kreatif', age: 27, alive: true, closeness: 50, trust: 50, job: 'Programmer Backend' };
  const matchDapur = evaluateSmartGiftMatch(ibuHangat, { id: 'dapur', name: 'Peralatan Kopi / Masak Rumah' });
  const matchGadget = evaluateSmartGiftMatch(devFriend, { id: 'gadget', name: 'Smartphone / Laptop Baru' });
  assert.equal(matchDapur.matched, true);
  assert.equal(matchGadget.matched, true);

  plain.npcs.push(ibuHangat);
  const giftRes = performUniversalRelAction(plain, 'npc_ibu', 'gift', { giftId: 'dapur' });
  assert.equal(giftRes.ok, true);
  assert.equal(giftRes.smartGiftMatch, true);
  assert.ok((giftRes.smartGiftBonus || 0) > 0);
});

test('Synergy 5: Dunia Bawah & Politik -> Notifikasi HP/Laptop & Warisan Stigma/Koneksi Gen-2', () => {
  // Underworld heat >= 60 alert -> phone notification + laptop email
  const uwState = makeAdultState('syn_uw_alert');
  ensureUnderworldState(uwState);
  uwState.underworld.heat = 72;
  uwState.underworld.opsThisYear = 0;
  uwState.phone.notifications = [];
  uwState.laptop.emails = [];

  processAnnualUnderworldTurn(uwState);
  assert.ok(uwState.phone.notifications.some((n) => /Radar|Polisi|KPK/i.test(`${n.title} ${n.text}`)), 'annual underworld turn should push heat warning to phone');
  assert.ok(uwState.laptop.emails.some((e) => /Radar|Polisi|KPK/i.test(`${e.subject} ${e.body}`)), 'annual underworld turn should push heat warning to laptop email');

  // Political OTT risk >= 60 alert
  const polState = makeAdultState('syn_pol_alert');
  polState.career.isPolitik = true;
  polState.career.title = 'Anggota DPRD';
  polState.career.jobId = 'pol_dprd';
  ensurePoliticsState(polState);
  polState.politics.ottRisk = 58;
  polState.phone.notifications = [];
  polState.laptop.emails = [];

  runPoliticsAction(polState, 'lobi_anggaran', { forcedRoll: 99 });
  assert.ok(polState.phone.notifications.length >= 1, 'high political ottRisk should push phone notification');
  assert.ok(polState.laptop.emails.length >= 1, 'high political ottRisk should push laptop email');

  // Gen-2 clean Elite inheritance
  const cleanParent = makeAdultState('syn_gen2_clean');
  cleanParent.char.age = 72;
  cleanParent.char.alive = false;
  cleanParent.char.skckClean = true;
  ensureEliteState(cleanParent);
  cleanParent.elite.connections = 80;
  cleanParent.elite.socialInfluence = 75;
  const heirClean = { id: 'heir_1', name: 'Arya', gender: 'L', age: 24, role: 'Anak Kandung', group: 'family', alive: true, closeness: 85 };
  cleanParent.npcs.push(heirClean);
  const childClean = createLegacyChildState(cleanParent, heirClean, 500_000_000);
  assert.equal(childClean.meta.legacyConnection, 'elite_bersih');
  assert.ok((childClean.elite?.connections || 0) >= 20, 'child should inherit partial elite connections');
  assert.match(JSON.stringify(childClean.journal), /nama bersih|elite/i, 'journal should mention clean legacy connection');

  // Gen-2 dark stigma inheritance
  const darkParent = makeAdultState('syn_gen2_dark');
  darkParent.char.age = 68;
  darkParent.char.alive = false;
  darkParent.char.skckClean = false;
  ensureUnderworldState(darkParent);
  darkParent.underworld.darkRep = 75;
  darkParent.underworld.connections = 60;
  darkParent.underworld.rankIdx = 2;
  const heirDark = { id: 'heir_2', name: 'Rina', gender: 'P', age: 22, role: 'Anak Kandung', group: 'family', alive: true, closeness: 80 };
  darkParent.npcs.push(heirDark);
  const childDark = createLegacyChildState(darkParent, heirDark, 200_000_000);
  assert.equal(childDark.char.legacyStigma, true);
  assert.ok(childDark.char.flags.includes('anak_mafia_stigma'));
  assert.ok((childDark.underworld?.connections || 0) >= 12, 'child should inherit partial underworld connections');
  assert.match(JSON.stringify(childDark.journal), /kelam|kontak jalanan/i, 'journal should mention dark legacy stigma');
});

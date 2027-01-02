import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame, createNpc } from '../engine/state.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { getRng } from '../engine/rng.js?v=v45';
import { syncSocialMediaState, isDoxxedActive } from '../engine/wni-adult-engine.js?v=v45';
import {
  FAME_ACTIONS,
  FAME_MAX_ACTS_PER_YEAR,
  getTotalSocialFollowers,
  getFameTier,
  isFameUnlocked,
  ensureFameState,
  getFameActionCost,
  runFameAction,
  processAnnualFameTurn,
  ensureUnderworldState,
  processAnnualUnderworldTurn
} from '../engine/underworld-engine.js?v=v45';
import {
  PRISON_ACTIONS,
  getPrisonActionCost,
  runPrisonAction
} from '../engine/activity-engine.js?v=v45';
import {
  getNpcInteractionMenu,
  performRoleRelAction
} from '../engine/relationship-engine.js?v=v45';
import { renderSandboxModal } from '../ui/sandbox-modals.js?v=v45';
import { renderPetInteractionSectionHtml } from '../ui/npc-interaction-modal.js?v=v45';
import { renderActivitiesTab } from '../ui/screens/tabs.js?v=v45';

function makeAdultState(seed = 773101, age = 26) {
  const numericSeed = typeof seed === 'number'
    ? seed
    : Array.from(String(seed)).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7) >>> 0;
  const s = createNewGame({
    name: 'Bima Nusantara',
    gender: 'L',
    cityId: 'jakarta',
    birthYear: 1998,
    religion: 'Islam',
    strata: 'menengah',
    mode: 'santai',
    seed: numericSeed
  });
  s.char.age = age;
  s.finance.cash = 150_000_000;
  s.finance.bankAccount = { opened: true, type: 'reguler', dormant: false, balance: 200_000_000 };
  return s;
}

function makeMockRoot() {
  return {
    innerHTML: '',
    children: [],
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

// =====================================================================
// 1. DASHBOARD KETENARAN (FAME) 2x2
// =====================================================================

test('AKT-3 Fame: unlock via ketenaran >= 20 OR total followers >= 10.000 at age 16+', () => {
  const s = makeAdultState('fame-unlock', 15);
  s.char.hidden.ketenaran = 50;
  assert.equal(isFameUnlocked(s), false, 'Usia < 16 tetap terkunci');

  s.char.age = 16;
  s.char.hidden.ketenaran = 10;
  assert.equal(isFameUnlocked(s), false, 'Skor rendah & follower 0 tetap terkunci');

  const sm = syncSocialMediaState(s);
  sm.accounts = [
    { id: 'ig', name: 'Instagram', platform: 'Instagram', followers: 4000, verified: false },
    { id: 'tt', name: 'TikTok', platform: 'TikTok', followers: 4500, verified: false },
    { id: 'x', name: 'Twt', platform: 'Twt', followers: 2000, verified: false }
  ];
  assert.equal(getTotalSocialFollowers(s), 10500);
  assert.equal(isFameUnlocked(s), true, 'Follower >= 10.000 membuka Ketenaran');

  // Cek seluruh 4 tier
  assert.equal(getFameTier(15).label, 'Selebgram Lokal');
  assert.equal(getFameTier(40).label, 'Figur Publik');
  assert.equal(getFameTier(65).label, 'Artis Nasional');
  assert.equal(getFameTier(90).label, 'Ikon Nusantara');
});

test('AKT-3 Fame: podcast, brand deal, memoir, quota 2x/tahun, personal brand spendLiquidMoney & annual royalty', () => {
  const s = makeAdultState('fame-acts', 24);
  s.char.hidden.ketenaran = 45;
  assert.equal(FAME_ACTIONS.length, 5);

  const cashBefore = s.finance.cash;
  const r1 = runFameAction(s, 'fame_podcast');
  assert.equal(r1.ok, true);
  assert.ok(r1.honor > 0);
  assert.ok(r1.followersGained > 0);
  assert.ok(getTotalSocialFollowers(s) >= r1.followersGained);
  assert.ok(s.finance.cash > cashBefore);

  const r2 = runFameAction(s, 'fame_brand_deal');
  assert.equal(r2.ok, true);
  assert.ok(r2.honor > 0);

  // Kuota 2x/tahun penuh
  const rBlocked = runFameAction(s, 'fame_memoir');
  assert.equal(rBlocked.ok, false);
  assert.equal(s.fame.actsThisYear, FAME_MAX_ACTS_PER_YEAR);

  // Tutup tahun reset kuota
  processAnnualFameTurn(s, currentYear(s));
  assert.equal(s.fame.actsThisYear, 0);

  // Uji personal brand gagal bila dana tunai & bank Rp 0 (tanpa kurangi kuota!)
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  const rBroke = runFameAction(s, 'fame_personal_brand');
  assert.equal(rBroke.ok, false);
  assert.equal(s.fame.actsThisYear, 0, 'Gagal bayar tidak boleh memotong kuota Fame');

  // Bayar dari bankAccount saja (cash 0) -> sukses via spendLiquidMoney
  const brandCost = getFameActionCost(s, 'fame_personal_brand');
  s.finance.bankAccount.balance = brandCost + 5_000_000;
  const rBrand = runFameAction(s, 'fame_personal_brand');
  assert.equal(rBrand.ok, true);
  assert.equal(s.fame.personalBrand?.active, true);
  assert.equal(s.fame.personalBrand?.level, 1);
  assert.equal(s.finance.bankAccount.balance, 5_000_000);

  // Memoir masih bisa (aksi ke-2 di tahun ini)
  const rMem = runFameAction(s, 'fame_memoir');
  assert.equal(rMem.ok, true);
  assert.equal(s.fame.booksPublished, 1);

  // Royalti tahunan mengalir di processAnnualFameTurn
  const earnedBefore = s.fame.totalEarned;
  const turnRes = processAnnualFameTurn(s, currentYear(s));
  assert.ok(turnRes.royalty > 0, 'Brand Pribadi harus mengalirkan royalti tahunan');
  assert.equal(s.fame.totalEarned, earnedBefore + turnRes.royalty);
  assert.equal(s.fame.actsThisYear, 0);
});

test('AKT-3 Fame: doxxing triggers Skandal & fame_clarify clears doxxing + UI renders theme-fame 2x2 KPI', () => {
  const s = makeAdultState('fame-doxx', 25);
  s.char.hidden.ketenaran = 62;
  const sm = syncSocialMediaState(s);
  sm.doxxed = true;
  sm.doxxedUntilYear = currentYear(s) + 2;

  assert.equal(isDoxxedActive(s), true);
  assert.equal(ensureFameState(s).imageStatus, 'Skandal');

  // Render fame_dashboard saat skandal
  const root = makeMockRoot();
  const rendered = renderSandboxModal(
    root,
    { type: 'fame_dashboard' },
    s,
    { save() {}, toast() {}, showActionOutcome() {} },
    { closeTemp() {}, goBack() {} }
  );
  assert.equal(rendered, true);
  assert.ok(root.innerHTML.includes('theme-fame'));
  assert.ok(root.innerHTML.includes('Skor &amp; Tier Fame'));
  assert.ok(root.innerHTML.includes('Total Follower Medsos'));
  assert.ok(root.innerHTML.includes('Citra Publik'));
  assert.ok(root.innerHTML.includes('Total Pendapatan Fame'));
  assert.ok(root.innerHTML.includes('fame_clarify'), 'Konferensi Pers Klarifikasi harus muncul saat Skandal');

  // Jalankan klarifikasi sukses -> hapus status doxxing
  const rClarify = runFameAction(s, 'fame_clarify', { forceSuccess: true });
  assert.equal(rClarify.ok, true);
  assert.equal(rClarify.clarified, true);
  assert.equal(isDoxxedActive(s), false);
  assert.equal(ensureFameState(s).imageStatus, 'Positif');
});

// =====================================================================
// 2. LAPAS DINAMIS (4 -> 8 AKSI) & STATUS BURONAN (FUGITIVE)
// =====================================================================

test('AKT-3 Prison: 8 actions registered, lapas_banding Rp 0 guard & sentence cut, lapas_bengkel wage & remission boost', () => {
  assert.equal(PRISON_ACTIONS.length, 8);
  const ids = PRISON_ACTIONS.map((a) => a.id);
  for (const expected of [
    'lapas_olahraga', 'lapas_baca', 'lapas_jenguk', 'lapas_remisi',
    'lapas_banding', 'lapas_bengkel', 'lapas_geng', 'lapas_kabur'
  ]) {
    assert.ok(ids.includes(expected), `Aksi lapas ${expected} harus tersedia`);
  }

  const s = makeAdultState('prison-banding', 28);
  s.char.inPrison = 4;
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;

  // Banding Rp 0 gagal tanpa memotong kuota
  const rBroke = runPrisonAction(s, 'lapas_banding', { forceSuccess: true });
  assert.equal(rBroke.ok, false);
  assert.equal(s.quotas?.prison?.lapas_banding || 0, 0, 'Gagal bayar banding tidak boleh potong kuota');

  // Bayar banding lewat bankAccount -> potong vonis 1–2 tahun
  const cost = getPrisonActionCost(s, 'lapas_banding');
  assert.ok(cost > 0);
  s.finance.bankAccount.balance = cost + 2_000_000;
  const rOk = runPrisonAction(s, 'lapas_banding', { forceSuccess: true });
  assert.equal(rOk.ok, true);
  assert.equal(rOk.accepted, true);
  assert.ok(s.char.inPrison <= 3 && s.char.inPrison >= 2);
  assert.equal(s.finance.bankAccount.balance, 2_000_000);

  // Kuota 1x/tahun
  const rDup = runPrisonAction(s, 'lapas_banding', { forceSuccess: true });
  assert.equal(rDup.ok, false);

  // Kerja bengkel: upah + keterampilan + disiplin + prisonWorkshopBonus
  const cashBefore = s.finance.cash;
  const skillBefore = s.char.hidden.keterampilan || 0;
  const rWork = runPrisonAction(s, 'lapas_bengkel');
  assert.equal(rWork.ok, true);
  assert.ok(rWork.wage > 0);
  assert.ok(s.finance.cash > cashBefore);
  assert.ok(s.char.hidden.keterampilan > skillBefore);
  assert.equal(s.char.prisonWorkshopBonus, 1);
});

test('AKT-3 Prison: lapas_geng (brawl & guard +1 yr) and lapas_kabur (fail +3 yrs vs escape -> fugitive & heat 100)', () => {
  const s = makeAdultState('prison-geng', 29);
  s.char.inPrison = 3;
  const uw = ensureUnderworldState(s);
  const connBefore = uw.connections;

  // Geng: guard -> +1 tahun
  const rGuard = runPrisonAction(s, 'lapas_geng', { forceRiskOutcome: 'guard' });
  assert.equal(rGuard.ok, true);
  assert.equal(rGuard.incident, 'guard');
  assert.equal(s.char.inPrison, 4);
  assert.ok(s.underworld.connections > connBefore);

  // Geng di state lain: brawl -> kesehatan turun
  const s2 = makeAdultState('prison-brawl', 29);
  s2.char.inPrison = 3;
  const hpBefore = s2.char.stats.kesehatan;
  const rBrawl = runPrisonAction(s2, 'lapas_geng', { forceRiskOutcome: 'brawl' });
  assert.equal(rBrawl.ok, true);
  assert.equal(rBrawl.incident, 'brawl');
  assert.ok(s2.char.stats.kesehatan < hpBefore);

  // Kabur gagal -> +3 tahun & kesehatan turun
  const hp2 = s2.char.stats.kesehatan;
  const rEscFail = runPrisonAction(s2, 'lapas_kabur', { forceFail: true });
  assert.equal(rEscFail.ok, true);
  assert.equal(rEscFail.escaped, false);
  assert.equal(s2.char.inPrison, 6);
  assert.ok(s2.char.stats.kesehatan < hp2);

  // Kabur sukses -> bebas dari lapas tapi status Buronan (DPO) + Heat 100
  const s3 = makeAdultState('prison-escape', 29);
  s3.char.inPrison = 5;
  const rEscOk = runPrisonAction(s3, 'lapas_kabur', { forceSuccess: true });
  assert.equal(rEscOk.ok, true);
  assert.equal(rEscOk.escaped, true);
  assert.equal(s3.char.inPrison, 0);
  assert.equal(s3.char.fugitive, true);
  assert.equal(s3.underworld.heat, 100);
  assert.equal(s3.underworld.fugitive, true);

  // Render Tab Aktivitas saat dipenjara (8 aksi) & saat buronan bebas (banner DPO)
  const rootPrison = makeMockRoot();
  renderActivitiesTab(rootPrison, s2, { openTempModal() {}, save() {}, toast() {}, render() {}, showActionOutcome() {} });
  assert.ok(rootPrison.innerHTML.includes('lapas_banding'));
  assert.ok(rootPrison.innerHTML.includes('lapas_bengkel'));
  assert.ok(rootPrison.innerHTML.includes('lapas_geng'));
  assert.ok(rootPrison.innerHTML.includes('lapas_kabur'));

  const rootFugitive = makeMockRoot();
  renderActivitiesTab(rootFugitive, s3, { openTempModal() {}, save() {}, toast() {}, render() {}, showActionOutcome() {} });
  assert.ok(rootFugitive.innerHTML.includes('Status Buronan (DPO) Aktif'));

  // Jika Heat turun rendah (<= 25), status buronan mereda di processAnnualUnderworldTurn
  s3.underworld.heat = 20;
  processAnnualUnderworldTurn(s3);
  assert.equal(s3.char.fugitive, false);
  assert.equal(s3.underworld.fugitive, false);
});

// =====================================================================
// 3. INTERAKSI PELIHARAAN NYATA (PETS)
// =====================================================================

test('AKT-3 Pets: menu ONLY returns 4 pet actions (no human actions), feed/walk/vet/contest & UI HTML', () => {
  const s = makeAdultState('pets-akt3', 24);
  const rng = getRng(s);
  const pet = createNpc(rng, {
    id: 'pet_kucing_1',
    name: 'Mochi',
    role: 'Kucing Peliharaan',
    group: 'pets',
    age: 2,
    closeness: 55,
    health: 60
  });
  s.npcs.push(pet);

  // 1. Menu khusus peliharaan: HANYA 4 aksi hewan, bebas aksi manusia
  const menu = getNpcInteractionMenu(s, pet);
  const ids = menu.map((m) => m.act);
  assert.deepEqual(ids, ['pet_feed_pet', 'pet_walk_play', 'pet_vet', 'pet_contest']);
  assert.equal(ids.includes('chat'), false);
  assert.equal(ids.includes('give_money'), false);

  // 2. Beri Makan & Elus (kuota 2/th)
  s.char.hidden.stres = 40;
  const closeBefore = pet.closeness;
  const rFeed1 = performRoleRelAction(s, pet.id, 'pet_feed_pet');
  assert.equal(rFeed1.ok, true);
  assert.ok(pet.closeness > closeBefore);
  assert.ok(s.char.hidden.stres < 40);
  assert.equal(performRoleRelAction(s, pet.id, 'pet_feed_pet').ok, true);
  assert.equal(performRoleRelAction(s, pet.id, 'pet_feed_pet').ok, false, 'Maks 2x/tahun');

  // 3. Ajak Jalan / Main (kuota 2/th)
  const hpBefore = s.char.stats.kesehatan;
  const rWalk1 = performRoleRelAction(s, pet.id, 'pet_walk_play');
  assert.equal(rWalk1.ok, true);
  assert.ok(s.char.stats.kesehatan >= hpBefore);
  assert.equal(performRoleRelAction(s, pet.id, 'pet_walk_play').ok, true);
  assert.equal(performRoleRelAction(s, pet.id, 'pet_walk_play').ok, false, 'Maks 2x/tahun');

  // 4. Dokter Hewan: gagal Rp 0, sembuhkan penyakit bila dibayar dari bankAccount
  pet.illness = 'Flu Kucing';
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  const rVetBroke = performRoleRelAction(s, pet.id, 'pet_vet');
  assert.equal(rVetBroke.ok, false);
  assert.equal(pet.illness, 'Flu Kucing');

  // Kontes ditolak saat hewan masih sakit
  s.finance.bankAccount.balance = 5_000_000;
  const rContestSick = performRoleRelAction(s, pet.id, 'pet_contest', { forceWin: true });
  assert.equal(rContestSick.ok, false);

  // Sembuhkan via bankAccount (cash 0) -> sukses via spendLiquidMoney
  const rVetOk = performRoleRelAction(s, pet.id, 'pet_vet');
  assert.equal(rVetOk.ok, true);
  assert.equal(pet.illness, null);
  assert.ok(s.finance.bankAccount.balance < 5_000_000);

  // 5. Kontes Hewan: gagal Rp 0, lalu menang dapat hadiah & memory (kuota 1x/th)
  s.finance.cash = 0;
  s.finance.bankAccount.balance = 0;
  const rContestBroke = performRoleRelAction(s, pet.id, 'pet_contest', { forceWin: true });
  assert.equal(rContestBroke.ok, false);

  s.finance.bankAccount.balance = 2_000_000;
  const cashBeforeWin = s.finance.cash;
  const rContestWin = performRoleRelAction(s, pet.id, 'pet_contest', { forceWin: true });
  assert.equal(rContestWin.ok, true);
  assert.equal(rContestWin.won, true);
  assert.ok(rContestWin.prize > 0);
  assert.ok(s.finance.cash > cashBeforeWin);
  assert.equal(performRoleRelAction(s, pet.id, 'pet_contest', { forceWin: true }).ok, false, 'Kontes maks 1x/tahun');

  // 6. UI HTML khusus peliharaan memuat 4 aksi & info status hewan
  const petHtml = renderPetInteractionSectionHtml(s, pet);
  assert.ok(petHtml.includes('pet_feed_pet'));
  assert.ok(petHtml.includes('pet_walk_play'));
  assert.ok(petHtml.includes('pet_vet'));
  assert.ok(petHtml.includes('pet_contest'));
  assert.ok(petHtml.includes('Kucing Peliharaan'));
  assert.ok(petHtml.includes('Sehat'));
});

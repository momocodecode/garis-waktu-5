import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createInitialState } from '../engine/state.js?v=v45';
import { advanceTurn, computeRibbon } from '../engine/time-loop.js?v=v45';
import {
  UNDERWORLD_RANKS,
  ensureUnderworldState,
  estimateUnderworldOpOdds,
  runUnderworldAction,
  hasDoubleLifeCover,
  processAnnualUnderworldTurn,
  ensureKeratonState,
  runKeratonAction,
  processAnnualKeratonTurn,
  isHighSocietyUnlocked,
  ensureEliteState,
  runEliteAction,
  ELITE_PHILANTHROPY_RIBBON_THRESHOLD
} from '../engine/underworld-engine.js?v=v45';
import {
  ensurePoliticsState,
  estimatePoliticsOttChance,
  runPoliticsAction,
  processAnnualPoliticsTurn
} from '../engine/career-assets-engine.js?v=v45';
import { isDoxxedActive, syncSocialMediaState } from '../engine/wni-adult-engine.js?v=v45';
import { ACTIVITIES_32 } from '../data/activities-data.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: overrides.name || 'Bima Sakti',
    gender: overrides.gender || 'L',
    cityId: overrides.cityId || 'yogya',
    strataId: overrides.strataId || 'menengah',
    birthYear: 1995,
    mode: 'normal',
    isRoyal: Boolean(overrides.isRoyal)
  });
  s.char.age = overrides.age ?? 28;
  s.char.stats.kecerdasan = 72;
  s.char.stats.kesehatan = 85;
  s.char.stats.kebahagiaan = 75;
  s.finance.cash = overrides.cash ?? 500_000_000;
  return s;
}

// =====================================================================
// 1. DUNIA BAWAH & DOUBLE LIFE
// =====================================================================

test('Sprint 6: Dunia Bawah ranks, measured risk tactics, Double Life bonus, cleanup, and capture consequences', () => {
  const s = makeAdultState({ cash: 200_000_000 });
  s.career.jobId = 'swasta_manajer';
  s.career.title = 'Manajer Operasional';

  const uw = ensureUnderworldState(s);
  assert.equal(uw.rankLabel, UNDERWORLD_RANKS[0].label);
  assert.equal(hasDoubleLifeCover(s), true);

  // Taktik risiko terukur: hati_hati harus lebih aman & loot lebih rendah dari nekat
  const cautious = estimateUnderworldOpOdds(s, 'mafia_tender', 'hati_hati');
  const reckless = estimateUnderworldOpOdds(s, 'mafia_tender', 'nekat');
  assert.ok(cautious.caughtPct < reckless.caughtPct, 'hati_hati harus menurunkan risiko tertangkap');
  assert.ok(cautious.estLoot < reckless.estLoot, 'nekat harus memberi potensi loot lebih besar');
  assert.equal(cautious.doubleLifeBonus, true, 'Double Life bonus aktif saat punya pekerjaan resmi');

  // Operasi sukses (forcedRoll aman di tengah zona sukses)
  const cashBefore = s.finance.cash;
  const resOk = runUnderworldAction(s, 'mafia_tender', { riskMode: 'seimbang', forcedRoll: 40 });
  assert.equal(resOk.ok, true);
  assert.equal(resOk.caught, false);
  assert.equal(resOk.succeeded, true);
  assert.ok(s.finance.cash > cashBefore, 'uang hasil mafia tender masuk kas');
  assert.ok(s.underworld.heat > 0, 'heat naik setelah operasi');
  assert.ok(s.underworld.darkRep > 0, 'reputasi gelap naik');
  assert.equal(s.underworld.doubleLifeActive, true);

  // Cuci uang / Pengacara menurunkan Heat
  const heatBeforeClean = s.underworld.heat;
  const resClean = runUnderworldAction(s, 'clean_pengacara');
  assert.equal(resClean.ok, true);
  assert.ok(s.underworld.heat < heatBeforeClean, 'pengacara hitam menurunkan heat');

  // Jika tertangkap (forcedRoll = 1): penjara, SKCK kotor, jabatan dicopot
  const resCaught = runUnderworldAction(s, 'mafia_tender', { riskMode: 'nekat', forcedRoll: 1 });
  assert.equal(resCaught.ok, true);
  assert.equal(resCaught.caught, true);
  assert.ok(s.char.inPrison > 0, 'masuk penjara');
  assert.equal(s.char.skckClean, false, 'SKCK menjadi kotor');
  assert.equal(s.career.jobId, null, 'Double Life terbongkar mencopot pekerjaan resmi');
});

test('Sprint 6: Dunia Bawah rank progression & annual passive territory tribute', () => {
  const s = makeAdultState();
  const uw = ensureUnderworldState(s);
  uw.darkRep = 85;
  uw.connections = 75;
  uw.territory = 3;
  uw.heat = 20;
  ensureUnderworldState(s);
  assert.equal(uw.rankLabel, 'Bos Sindikat');

  const cashBefore = s.finance.cash;
  const annual = processAnnualUnderworldTurn(s, 2023);
  assert.ok(annual.tribute > 0, 'Bos Sindikat dengan wilayah mendapat setoran pasif tahunan');
  assert.ok(s.finance.cash > cashBefore);
});

// =====================================================================
// 2. JALUR POLITIK & KEKUASAAN
// =====================================================================

test('Sprint 6: Jalur Politik KPIs, Populis vs Pro-Investor, Blusukan, Twt doxxing defense, and OTT KPK', () => {
  const s = makeAdultState({ cash: 150_000_000 });
  s.career.jobId = 'politik';
  s.career.title = 'Anggota DPRD Daerah';
  s.career.isPolitik = true;
  s.career.tier = 0;

  const p = ensurePoliticsState(s);
  const elBefore = p.electability;
  const r1 = runPoliticsAction(s, 'kebijakan_populis');
  assert.equal(r1.ok, true);
  assert.ok(p.electability > elBefore, 'kebijakan populis menaikkan elektabilitas');

  const psBefore = p.partySupport;
  const r2 = runPoliticsAction(s, 'kebijakan_investor');
  assert.equal(r2.ok, true);
  assert.ok(p.partySupport > psBefore, 'kebijakan pro-investor menaikkan dukungan partai');

  // Simulasi serangan netizen / doxxing di Twt lalu hadapi
  const sm = syncSocialMediaState(s);
  sm.doxxed = true;
  sm.doxxedUntilYear = 2026;
  assert.equal(isDoxxedActive(s), true);
  const r3 = runPoliticsAction(s, 'hadapi_netizen', { forcedRoll: 10 });
  assert.equal(r3.ok, true);
  assert.equal(r3.clearedDoxx, true);
  assert.equal(isDoxxedActive(s), false, 'klarifikasi Twt berhasil mencabut status doxxing');

  // Reset kuota tahunan untuk uji Lobi Anggaran & OTT KPK
  processAnnualPoliticsTurn(s, 2023);
  assert.equal(p.actsThisYear, 0);

  const ottChance = estimatePoliticsOttChance(s);
  assert.ok(ottChance >= 8 && ottChance <= 88);

  const cashBeforeLobby = s.finance.cash;
  const rLobbyOk = runPoliticsAction(s, 'lobi_anggaran', { forcedRoll: 99 });
  assert.equal(rLobbyOk.ok, true);
  assert.equal(rLobbyOk.caughtOtt, false);
  assert.ok(s.finance.cash > cashBeforeLobby);
  assert.ok(p.ottRisk > 15, 'lobi anggaran menaikkan risiko OTT KPK');

  const rOtt = runPoliticsAction(s, 'lobi_anggaran', { forcedRoll: 1 });
  assert.equal(rOtt.ok, true);
  assert.equal(rOtt.caughtOtt, true);
  assert.equal(s.career.isPolitik, false, 'OTT KPK mencopot jabatan politik');
  assert.ok(s.char.inPrison >= 4, 'vonis penjara OTT KPK');
  assert.equal(s.char.skckClean, false);
});

// =====================================================================
// 3. DASHBOARD KERATON / NINGRAT
// =====================================================================

test('Sprint 6: Dashboard Keraton 2x2 KPIs, 5 actions, annual allowance, and lepas gelar', () => {
  const s = makeAdultState({ isRoyal: true, cityId: 'yogya', cash: 100_000_000 });
  const k = ensureKeratonState(s);
  assert.equal(k.title, 'Gusti Pangeran');
  assert.ok(k.allowance > 0);

  const rKirab = runKeratonAction(s, 'kirab');
  assert.equal(rKirab.ok, true);
  assert.ok(k.wibawa > 60);

  const rBaksos = runKeratonAction(s, 'baksos');
  assert.equal(rBaksos.ok, true);
  assert.ok(k.simpati > 65);

  const cashBeforeMed = s.finance.cash;
  const rMed = runKeratonAction(s, 'mediasi');
  assert.equal(rMed.ok, true);
  assert.ok(s.finance.cash > cashBeforeMed, 'mediasi tokoh menghasilkan honor patronase');

  // Tunjangan adat tahunan cair
  const cashBeforeAllow = s.finance.cash;
  const ann = processAnnualKeratonTurn(s, 2023);
  assert.ok(ann.allowance > 0);
  assert.ok(s.finance.cash > cashBeforeAllow);
  assert.equal(k.actsThisYear, 0);

  // Privasi rendah -> tutup akses media memulihkan privasi
  k.privacy = 30;
  const rPriv = runKeratonAction(s, 'skandal');
  assert.equal(rPriv.ok, true);
  assert.ok(k.privacy > 30);

  // Lepas gelar adat
  const rLepas = runKeratonAction(s, 'lepas_gelar');
  assert.equal(rLepas.ok, true);
  assert.equal(s.char.isRoyal, false);
  assert.equal(k.allowance, 0);
});

// =====================================================================
// 4. LINGKAR ELITE / HIGH SOCIETY & END-OF-LIFE EPITAPH
// =====================================================================

test('Sprint 6: Lingkar Elite unlock gate, money sinks, cross-sandbox lobby, and Filantropis Nusantara epitaph', () => {
  const lockedState = makeAdultState({ strataId: 'menengah', cash: 50_000_000 });
  lockedState.char.hidden.ketenaran = 10;
  lockedState.char.isRoyal = false;
  assert.equal(isHighSocietyUnlocked(lockedState), false);

  const richState = makeAdultState({ strataId: 'menengah', cash: 6_000_000_000 });
  assert.equal(isHighSocietyUnlocked(richState), true, 'Net Worth >= 5 Miliar membuka Lingkar Elite');

  // Test Ketenaran >= 65 unlock
  const famousState = makeAdultState({ strataId: 'menengah', cash: 10_000_000 });
  famousState.char.hidden.ketenaran = 70;
  assert.equal(isHighSocietyUnlocked(famousState), true, 'Ketenaran >= 65 membuka Lingkar Elite');

  // Arisan Konglomerat / Klub Golf VIP -> tambah NPC elite & koneksi
  const npcCountBefore = richState.npcs.length;
  const rGolf = runEliteAction(richState, 'arisan_golf');
  assert.equal(rGolf.ok, true);
  assert.ok(richState.npcs.length > npcCountBefore, 'Klub Golf VIP memperkenalkan koneksi konglomerat baru');
  assert.ok(richState.elite.connections > 10);

  // Lobi Lingkar Tertutup meredam Heat Dunia Bawah
  ensureUnderworldState(richState).heat = 60;
  const rLobi = runEliteAction(richState, 'lobi_tertutup');
  assert.equal(rLobi.ok, true);
  assert.ok(richState.underworld.heat < 60, 'Lobi Lingkar Tertutup menurunkan Heat Dunia Bawah');

  // Donasi Beasiswa -> mempengaruhi gelar akhir hayat Filantropis Nusantara
  const el = ensureEliteState(richState);
  el.totalPhilanthropy = ELITE_PHILANTHROPY_RIBBON_THRESHOLD - 100_000_000;
  const rDon = runEliteAction(richState, 'donasi_beasiswa');
  assert.equal(rDon.ok, true);
  assert.ok(el.totalPhilanthropy >= ELITE_PHILANTHROPY_RIBBON_THRESHOLD);
  assert.equal(computeRibbon(richState), 'Filantropis Nusantara');
});

test('Sprint 6: Activity catalog, sw.js registration, and advanceTurn stability', () => {
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'high_society' && a.requireElite === true));
  const swText = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(swText.includes('./engine/underworld-engine.js'));
  assert.ok(swText.includes('./ui/sandbox-modals.js'));

  const s = makeAdultState({ isRoyal: true, cash: 6_000_000_000 });
  ensureUnderworldState(s);
  ensureKeratonState(s);
  ensureEliteState(s);
  s.career.jobId = 'politik';
  s.career.title = 'Anggota DPRD Daerah';
  s.career.isPolitik = true;
  ensurePoliticsState(s);

  const prevAge = s.char.age;
  advanceTurn(s);
  assert.equal(s.char.age, prevAge + 1);
});

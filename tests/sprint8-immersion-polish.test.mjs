import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createInitialState } from '../engine/state.js?v=v45';
import { getNationalNewsDigest } from '../engine/time-loop.js?v=v45';
import { getContextualQuickAction } from '../ui/sticky-bar.js?v=v45';
import { PHONE_APPS, LOCAL_PARODY_TRACKS, getWeatherWidgetForLocation } from '../data/phone-apps-data.js?v=v45';
import { isMusicPlaying, toggleMusicPlayback } from '../ui/sound-engine.js?v=v45';
import {
  generateMatchSwipeCandidate, swipeMatchCandidate,
  getDistantRelativesForMudik, visitDistantContact
} from '../engine/partner-engine.js?v=v45';
import { PROPERTIES } from '../data/career-assets-data.js?v=v45';
import { SHOP_STORES } from '../data/assets-shop-data.js?v=v45';
import { buyProperty } from '../engine/career-assets-engine.js?v=v45';
import { COMEDY_PROFESSION_EVENTS } from '../data/work-events-data.js?v=v45';
import { resolveWorkSituation } from '../engine/work-events-engine.js?v=v45';
import { pickComedyProfessionEvent, resolveMultiOutcomeChoice } from '../engine/events-engine.js?v=v45';
import { ACTIVITIES_32 } from '../data/activities-data.js?v=v45';
import { FISHING_CATCH_CATALOG, resolveFishingGalatama } from '../engine/activity-engine.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: 'Raka Pratama',
    gender: 'L',
    religion: overrides.religion || 'Islam',
    cityId: overrides.cityId || 'jakarta',
    strataId: 'atas',
    mode: 'santai',
    seed: 8888
  });
  s.char.age = overrides.age ?? 27;
  s.char.licenses.ktp = true;
  s.finance.cash = overrides.cash ?? 25000000000;
  return s;
}

test('Sprint 8.1: Kabar Nasional digest & Pill Aksi Kontekstual', () => {
  const s = makeAdultState({ religion: 'Islam' });
  s.meta.macroCondition = 'boom';
  const digest = getNationalNewsDigest(s);
  assert.equal(digest.macroCondition, 'boom');
  assert.equal(digest.macroLabel, 'Boom');
  assert.ok(typeof digest.inflationPct === 'string' && digest.inflationPct.includes('%'));
  assert.ok(digest.stockTrend && digest.cryptoTrend && digest.headline);

  // Kondisi normal -> Ibadah / Doa sesuai agama
  const actNormal = getContextualQuickAction(s);
  assert.equal(actNormal.id, 'pray');
  assert.match(actNormal.label, /Shalat|Doa|Ibadah/i);

  // Ada tagihan / utang -> Bayar Tagihan
  s.finance.loans.push({ id: 'ln_1', label: 'Cicilan KPR', amount: 5000000, annualPayment: 1200000 });
  const actBills = getContextualQuickAction(s);
  assert.equal(actBills.id, 'bills');
  assert.match(actBills.label, /Tagihan/i);

  // Sedang sakit -> prioritas tertinggi Periksa Dokter
  s.char.illnesses.push({ name: 'Demam Musiman', severity: 'ringan', years: 1 });
  const actSick = getContextualQuickAction(s);
  assert.equal(actSick.id, 'doctor');
  assert.match(actSick.label, /Dokter/i);

  // Agama lain menyesuaikan label doa
  const sHindu = makeAdultState({ religion: 'Hindu' });
  const actHindu = getContextualQuickAction(sHindu);
  assert.equal(actHindu.id, 'pray');
  assert.match(actHindu.label, /Sembahyang/i);
});

test('Sprint 8.2: Phone Home Widgets (Cuaca, Musik, JodohIn & Sound Toggle)', () => {
  const s = makeAdultState({ cityId: 'bandung' });
  const wBandung = getWeatherWidgetForLocation(s);
  assert.ok(wBandung.locName && typeof wBandung.temp === 'number' && wBandung.desc);
  assert.ok(wBandung.temp <= 26, 'Bandung harus lebih sejuk');

  s.char.country = 'Jepang';
  s.char.abroadCity = 'Tokyo';
  const wTokyo = getWeatherWidgetForLocation(s);
  assert.match(wTokyo.locName, /Tokyo|Jepang/i);

  assert.ok(LOCAL_PARODY_TRACKS.length >= 4, 'Harus ada daftar lagu parodi lokal');
  assert.ok(PHONE_APPS.some((a) => a.id === 'jodohin' && a.modalType === 'match_swipe_modal'), 'Aplikasi JodohIn harus terdaftar di PHONE_APPS');

  const beforePlay = isMusicPlaying();
  const toggled = toggleMusicPlayback();
  assert.equal(typeof toggled, 'boolean');
  assert.notEqual(toggled, beforePlay);
  // Restore state
  toggleMusicPlayback();
});

test('Sprint 8.3: Match Swipe Card (JodohIn) & Mudik / Kunjungi Kontak', () => {
  const s = makeAdultState({ age: 25, cityId: 'jakarta' });
  const cand = generateMatchSwipeCandidate(s);
  assert.ok(cand.name && cand.age >= 18 && cand.job && cand.cityName && cand.bio);
  assert.ok(cand.avatar && cand.bgUrl && cand.bgUrl.includes('assets/backgrounds/'));

  const passRes = swipeMatchCandidate(s, cand, 'pass');
  assert.equal(passRes.ok, true);
  assert.equal(passRes.matched, false);

  const likeRes = swipeMatchCandidate(s, cand, 'like', { forcedRoll: 1 });
  assert.equal(likeRes.ok, true);
  assert.equal(likeRes.matched, true);
  assert.ok(s.npcs.some((n) => n.name === cand.name && n.group === 'partner'), 'Match berhasil harus menambahkan pasangan ke state.npcs');

  // Setup orang tua di kota berbeda untuk Mudik / Kunjungi Kontak
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent);
  parent.cityId = 'yogyakarta';
  parent.cityName = 'Yogyakarta';
  const distant = getDistantRelativesForMudik(s);
  assert.ok(distant.some((d) => d.npc.id === parent.id), 'Orang tua beda kota harus muncul di daftar Mudik');

  const closeBefore = parent.closeness;
  const visitRes = visitDistantContact(s, parent.id);
  assert.equal(visitRes.ok, true);
  assert.ok(parent.closeness > closeBefore, 'Kunjungan mudik harus meningkatkan kedekatan');
});

test('Sprint 8.4: Properti Lintas Kota & Internasional serta 10+ Event Komedi Profesi Multi-Outcome', () => {
  const s = makeAdultState({ age: 30, cash: 50000000000 });

  // Pastikan agen global dan properti lintas kota + luar negeri tersedia
  const globalStore = SHOP_STORES.find((st) => st.id === 'agen_properti_global');
  assert.ok(globalStore, 'agen_properti_global harus ada di SHOP_STORES');
  for (const reqId of ['vila_canggu_bali', 'townhouse_bandung', 'homestay_jogja', 'apartemen_scbd_jakarta', 'kondo_singapura', 'apt_tokyo_shibuya', 'flat_london_zone2']) {
    assert.ok(PROPERTIES.some((p) => p.id === reqId), `Properti ${reqId} harus ada di PROPERTIES`);
  }

  const buyBali = buyProperty(s, 'vila_canggu_bali', false);
  assert.equal(buyBali.ok, true);
  const baliProp = s.finance.properties.find((p) => p.itemId === 'vila_canggu_bali');
  assert.equal(baliProp.location, 'Bali');
  assert.equal(baliProp.isInternational, false);

  const buySg = buyProperty(s, 'kondo_singapura', false);
  assert.equal(buySg.ok, true);
  const sgProp = s.finance.properties.find((p) => p.itemId === 'kondo_singapura');
  assert.equal(sgProp.location, 'Singapura');
  assert.equal(sgProp.country, 'Singapura');
  assert.equal(sgProp.isInternational, true);

  // Verifikasi >= 10 event komedi profesi dengan >= 2 variasi outcomes per pilihan
  assert.ok(COMEDY_PROFESSION_EVENTS.length >= 10, `Minimal 10 event komedi profesi, ditemukan ${COMEDY_PROFESSION_EVENTS.length}`);
  const tags = new Set(COMEDY_PROFESSION_EVENTS.map((e) => e.professionTag));
  for (const reqTag of ['ASN', 'Startup', 'Dokter', 'Guru', 'Driver Ojol', 'Kreator', 'Pemilik Kos']) {
    assert.ok(tags.has(reqTag), `Harus ada event komedi untuk profesi ${reqTag}`);
  }
  for (const ev of COMEDY_PROFESSION_EVENTS) {
    assert.ok(ev.choices.length >= 2, `Event ${ev.id} harus punya minimal 2 pilihan`);
    for (const ch of ev.choices) {
      assert.ok(Array.isArray(ch.outcomes) && ch.outcomes.length >= 2, `Pilihan "${ch.label}" pada ${ev.id} wajib punya >= 2 variasi outcomes[]`);
    }
  }

  // Uji resolusi variasi outcome 0 vs 1 via events-engine dan work-events-engine
  const pickedEv = pickComedyProfessionEvent(s);
  assert.ok(pickedEv && pickedEv.id);
  const out0 = resolveMultiOutcomeChoice(s, 'com_asn_zoom_mute', 0, { forcedOutcomeIdx: 0 });
  const out1 = resolveMultiOutcomeChoice(s, 'com_asn_zoom_mute', 0, { forcedOutcomeIdx: 1 });
  assert.equal(out0.ok, true);
  assert.equal(out1.ok, true);
  assert.notEqual(out0.story, out1.story, 'Variasi hasil 0 dan 1 harus menghasilkan cerita berbeda');

  s.career.jobId = 'pns_staf';
  s.career.pendingSituation = { id: 'com_asn_zoom_mute', title: 'Rapat Zoom Lupa Mute Mic', body: 'Test', choices: [{ idx: 0, label: 'A' }] };
  const workRes = resolveWorkSituation(s, 0, { forcedOutcomeIdx: 1 });
  assert.equal(workRes.ok, true);
  assert.equal(workRes.outcomeIndex, 1);
  assert.ok(workRes.story.length > 10);
});

test('Sprint 8.5: Micro-Game Mancing Galatama & PWA Service Worker', () => {
  assert.ok(ACTIVITIES_32.some((a) => a.id === 'fishing' && a.cat === 'hiburan'));
  assert.ok(FISHING_CATCH_CATALOG.length >= 5);

  const s = makeAdultState({ age: 22, cash: 500000 });
  const cashBefore = s.finance.cash;
  const resJackpot = resolveFishingGalatama(s, { hits: 3, perfects: 2, auto: false });
  assert.equal(resJackpot.ok, true);
  assert.equal(resJackpot.catchItem.id, 'gurame_emas');
  assert.ok(resJackpot.prizeCash > 0);
  assert.ok(s.finance.cash > cashBefore);

  const resAuto = resolveFishingGalatama(s, { auto: true });
  assert.equal(resAuto.ok, true);
  assert.equal(resAuto.auto, true);

  // Percobaan ke-3 di tahun yang sama ditolak kuota (maks 2/th)
  const resBlocked = resolveFishingGalatama(s, { auto: true });
  assert.equal(resBlocked.ok, false);

  const swContent = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(swContent.includes('./ui/fishing-minigame.js'), 'sw.js harus mendaftarkan ./ui/fishing-minigame.js');
});

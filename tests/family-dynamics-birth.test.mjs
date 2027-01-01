import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STRATA } from '../data/eras.js?v=v45';
import { NPC_TRAITS, PARENTING_STYLES } from '../data/names.js?v=v45';
import {
  FAMILY_DYNAMICS,
  getFamilyDynamicsByStrata,
  getFamilyDynamicById,
  isValidDynamicForStrata,
  resolveFamilyDynamic,
  getDefaultFamilyDynamicForStrata,
  getFamilyDynamicNarrative,
  hasFamilyDynamic,
  formatFamilyDynamicEffects
} from '../data/family-dynamics-data.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';
import { evaluateAnnualNpcEvolution } from '../engine/npc-evolution.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';

const EXPECTED_IDS = [
  'pejuang_harian',
  'usaha_rumahan_kecil',
  'tanggungan_berlapis',
  'irit_demi_sekolah',
  'gaji_bulanan_teratur',
  'perintis_usaha_mandiri',
  'disiplin_konservatif',
  'hangat_suportif',
  'profesional_spesialis',
  'pebisnis_daerah',
  'keluarga_intelektual',
  'baru_naik_kelas',
  'pewaris_lintas_generasi',
  'lingkar_koneksi_kuat',
  'sorotan_publik',
  'berwawasan_global'
];

test('1. Validitas 16 opsi Dinamika Keluarga, pemetaan strata eksisting, trade-off seimbang, dan profil orang tua', () => {
  assert.equal(FAMILY_DYNAMICS.length, 16, 'Wajib ada tepat 16 opsi Dinamika Keluarga');

  const strataIdSet = new Set(STRATA.map((s) => s.id));
  const npcTraitSet = new Set(NPC_TRAITS);
  const parentingSet = new Set(PARENTING_STYLES);
  const actualIds = FAMILY_DYNAMICS.map((d) => d.id);
  assert.deepEqual(actualIds, EXPECTED_IDS, 'Seluruh 16 ID snake_case harus sesuai spesifikasi');

  for (const dyn of FAMILY_DYNAMICS) {
    assert.ok(dyn.name && typeof dyn.name === 'string');
    assert.ok(dyn.shortDesc && typeof dyn.shortDesc === 'string');
    assert.ok(strataIdSet.has(dyn.strataId), `strataId ${dyn.strataId} pada ${dyn.id} harus valid`);
    assert.ok(Array.isArray(dyn.strataIds) && dyn.strataIds.length >= 1);
    for (const sid of dyn.strataIds) {
      assert.ok(strataIdSet.has(sid), `strataIds ${sid} pada ${dyn.id} harus ada di STRATA`);
    }

    // Trade-off seimbang: setiap opsi wajib punya efek positif DAN negatif
    const fx = formatFamilyDynamicEffects(dyn);
    assert.ok(fx.pros.length >= 1, `${dyn.id} wajib memiliki keunggulan`);
    assert.ok(fx.cons.length >= 1, `${dyn.id} wajib memiliki konsekuensi / kekurangan`);

    // Profil orang tua valid dengan engine NPC & npc-evolution.js
    const prof = dyn.parentProfile;
    assert.ok(prof && typeof prof === 'object');
    assert.ok(Array.isArray(prof.preferredTraits) && prof.preferredTraits.length >= 2);
    for (const tr of prof.preferredTraits) {
      assert.ok(npcTraitSet.has(tr), `trait "${tr}" pada ${dyn.id} harus ada di NPC_TRAITS`);
    }
    for (const pb of prof.parentingBias) {
      assert.ok(parentingSet.has(pb), `parentingBias "${pb}" pada ${dyn.id} harus ada di PARENTING_STYLES`);
    }
    assert.ok(Array.isArray(prof.parentJobs) && prof.parentJobs.length >= 4, `${dyn.id} wajib punya daftar pekerjaan orang tua realistis`);
    for (const pj of prof.parentJobs) {
      assert.ok(pj.title && typeof pj.title === 'string');
      assert.ok(Number(pj.salary) > 0, `gaji ${pj.title} pada ${dyn.id} harus > 0`);
    }

    // Narasi lahir adaptif 4 titik mulai
    for (const st of ['birth', 'sd', 'smp', 'sma']) {
      const narr = getFamilyDynamicNarrative(dyn, st);
      assert.ok(narr && narr.length > 20, `${dyn.id} wajib punya birthNarrative untuk tahap ${st}`);
    }

    // eventTags terstruktur
    assert.ok(Array.isArray(dyn.eventTags) && dyn.eventTags.length >= 2, `${dyn.id} wajib punya eventTags`);
  }
});

test('2. Filtering per Strata (5 ID eksisting) & resolusi otomatis saat Strata Acak atau kombinasi tidak cocok', () => {
  for (const s of STRATA) {
    const list = getFamilyDynamicsByStrata(s.id);
    assert.equal(list.length, 4, `Strata ${s.id} harus memfilter tepat 4 Dinamika Keluarga`);
    for (const d of list) {
      assert.equal(isValidDynamicForStrata(d.id, s.id), true);
    }
  }

  // Cross-strata tidak valid (mis. sorotan_publik tidak valid untuk miskin)
  assert.equal(isValidDynamicForStrata('sorotan_publik', 'miskin'), false);
  assert.equal(isValidDynamicForStrata('pejuang_harian', 'konglomerat'), false);

  // Saat requestedId tidak cocok dengan strata, resolveFamilyDynamic memilih yang valid untuk strata tsb
  const rng = new SeededRNG(4242);
  const resolvedMismatch = resolveFamilyDynamic('miskin', 'sorotan_publik', rng);
  assert.ok(resolvedMismatch && isValidDynamicForStrata(resolvedMismatch.id, 'miskin'));

  // Saat Strata Acak (''), createNewGame menyelesaikan strata & dinamika yang cocok
  for (let i = 0; i < 12; i++) {
    const st = createNewGame({ seed: 9100 + i, strata: '', familyDynamic: '' });
    assert.ok(st.char.strata, 'Strata harus terisi otomatis');
    assert.ok(st.char.familyDynamic, 'familyDynamic harus terisi otomatis');
    assert.equal(
      isValidDynamicForStrata(st.char.familyDynamic, st.char.strata),
      true,
      `Dinamika ${st.char.familyDynamic} harus valid untuk strata ${st.char.strata}`
    );
  }
});

test('3. Penerapan & clamping statModifiers lintas 4 Titik Mulai Kehidupan (Lahir, SD, SMP, SMA)', () => {
  const stages = ['birth', 'sd', 'smp', 'sma'];
  const expectedAge = { birth: 0, sd: 6, smp: 12, sma: 15 };

  for (const stage of stages) {
    for (const dyn of FAMILY_DYNAMICS) {
      const state = createNewGame({
        seed: 5500,
        cityId: 'bandung',
        strata: dyn.strataId,
        familyDynamic: dyn.id,
        startStage: stage
      });

      assert.equal(state.char.age, expectedAge[stage], `Usia awal tahap ${stage}`);
      assert.equal(state.char.familyDynamic, dyn.id, `familyDynamic tetap ${dyn.id} pada tahap ${stage}`);

      // Pastikan seluruh stat utama, hidden, reputation, iq, dan cash ter-clamp dengan aman
      for (const [k, v] of Object.entries(state.char.stats)) {
        assert.ok(v >= 0 && v <= 100, `stats.${k}=${v} keluar batas 0..100 (${dyn.id}, ${stage})`);
      }
      for (const [k, v] of Object.entries(state.char.hidden)) {
        assert.ok(v >= 0 && v <= 100, `hidden.${k}=${v} keluar batas 0..100 (${dyn.id}, ${stage})`);
      }
      for (const [k, v] of Object.entries(state.char.reputation)) {
        assert.ok(v >= 0 && v <= 100, `reputation.${k}=${v} keluar batas 0..100 (${dyn.id}, ${stage})`);
      }
      assert.ok(state.char.iq >= 70 && state.char.iq <= 160, `iq=${state.char.iq} keluar batas`);
      assert.ok(state.finance.cash >= 0, `cash=${state.finance.cash} tidak boleh negatif`);
    }
  }

  // Bandingkan dampak nyata dua dinamika berbeda pada strata & seed sama
  const hangat = createNewGame({ seed: 7001, cityId: 'madiun', strata: 'menengah', familyDynamic: 'hangat_suportif' });
  const disiplin = createNewGame({ seed: 7001, cityId: 'madiun', strata: 'menengah', familyDynamic: 'disiplin_konservatif' });
  assert.ok(hangat.char.stats.kebahagiaan > disiplin.char.stats.kebahagiaan, 'Hangat & Suportif harus lebih bahagia dari Disiplin & Konservatif');
  assert.ok(disiplin.char.hidden.disiplin > hangat.char.hidden.disiplin, 'Disiplin & Konservatif harus lebih disiplin dari Hangat & Suportif');
  assert.ok(disiplin.char.hidden.stres > hangat.char.hidden.stres, 'Disiplin & Konservatif harus memiliki stres awal lebih tinggi');
});

test('4. Integrasi birthNarrative, sifat orang tua, pekerjaan orang tua, dan kompatibilitas npc-evolution.js', () => {
  const dyn = getFamilyDynamicById('keluarga_intelektual');
  const jobTitles = new Set([...dyn.parentProfile.parentJobs.map((j) => j.title), 'Ibu Rumah Tangga']);

  const stBirth = createNewGame({
    seed: 3030,
    cityId: 'yogyakarta',
    strata: 'atas',
    familyDynamic: 'keluarga_intelektual',
    startStage: 'birth'
  });

  const allLogsBirth = stBirth.journal.flatMap((g) => g.entries.map((e) => e.text)).join(' ');
  assert.ok(allLogsBirth.includes(dyn.birthNarrative.birth), 'Jurnal awal lahir harus memuat birthNarrative');
  assert.ok(allLogsBirth.includes(dyn.name), 'Jurnal awal harus mencantumkan nama Dinamika Keluarga');

  const parents = stBirth.npcs.filter((n) => n.group === 'parents');
  assert.ok(parents.length >= 1, 'Minimal ada 1 orang tua');
  for (const p of parents) {
    assert.ok(jobTitles.has(p.job), `Pekerjaan orang tua "${p.job}" harus berasal dari pool realistis dinamika`);
    assert.ok(NPC_TRAITS.includes(p.trait), `Sifat orang tua "${p.trait}" harus valid di NPC_TRAITS`);
  }

  // Pastikan orang tua kompatibel penuh dengan evolusi tahunan NPC
  const evo = evaluateAnnualNpcEvolution(stBirth, stBirth.char.birthYear + 1);
  assert.ok(evo.evaluated >= parents.length);

  // Pastikan tahap SMA juga menyisipkan narasi adaptif tahap SMA di jurnal
  const stSma = createNewGame({
    seed: 3031,
    cityId: 'jakarta',
    strata: 'konglomerat',
    familyDynamic: 'berwawasan_global',
    startStage: 'sma'
  });
  const smaLogs = stSma.journal.flatMap((g) => g.entries.map((e) => e.text)).join(' ');
  const globalDyn = getFamilyDynamicById('berwawasan_global');
  assert.ok(smaLogs.includes(globalDyn.birthNarrative.sma), 'Tahap SMA harus menyisipkan narasi Dinamika Keluarga tahap SMA');
});

test('5. Helper hasFamilyDynamic(state, idOrTag) & migrasi aman save lama tanpa familyDynamic', () => {
  const st = createNewGame({ seed: 8800, strata: 'miskin', familyDynamic: 'tanggungan_berlapis' });
  assert.equal(hasFamilyDynamic(st, 'tanggungan_berlapis'), true);
  assert.equal(hasFamilyDynamic(st, 'sandwich_generation'), true);
  assert.equal(hasFamilyDynamic(st, 'family_debt_pressure'), true);
  assert.equal(hasFamilyDynamic(st, 'public_scrutiny'), false);

  // Aman terhadap state null atau rusak
  assert.equal(hasFamilyDynamic(null, 'sandwich_generation'), false);
  assert.equal(hasFamilyDynamic({ char: {} }, 'sandwich_generation'), false);

  // Simulasikan save lama yang belum punya field familyDynamic / familyDynamicTags / familyProfile
  const legacySave = structuredClone(st);
  delete legacySave.char.familyDynamic;
  delete legacySave.char.familyDynamicTags;
  delete legacySave.char.familyProfile;
  legacySave.char.strata = 'atas';

  const migrated = migrateState(legacySave);
  const expectedDef = getDefaultFamilyDynamicForStrata('atas');
  assert.equal(migrated.char.familyDynamic, expectedDef.id, 'Save lama harus dihidrasi ke default valid sesuai strata');
  assert.equal(hasFamilyDynamic(migrated, expectedDef.id), true);
  assert.equal(hasFamilyDynamic(migrated, expectedDef.eventTags[0]), true);

  // Simulasikan save lama dengan strata tidak dikenal -> tidak melempar error
  const weirdLegacy = structuredClone(st);
  delete weirdLegacy.char.familyDynamic;
  delete weirdLegacy.char.familyDynamicTags;
  weirdLegacy.char.strata = 'tidak_dikenal';
  const migratedWeird = migrateState(weirdLegacy);
  assert.equal(migratedWeird.char.familyDynamic, null);
  assert.equal(hasFamilyDynamic(migratedWeird, 'pejuang_harian'), false);
});

test('6. Kepatuhan UI: nol karakter "/" pada label, shortDesc, tag Dinamika Keluarga, STRATA, dan label birth.js', () => {
  for (const s of STRATA) {
    assert.equal(s.label.includes('/'), false, `STRATA.label "${s.label}" tidak boleh mengandung "/"`);
  }
  for (const dyn of FAMILY_DYNAMICS) {
    assert.equal(dyn.name.includes('/'), false, `dyn.name "${dyn.name}" mengandung "/"`);
    assert.equal(dyn.groupLabel.includes('/'), false, `dyn.groupLabel "${dyn.groupLabel}" mengandung "/"`);
    assert.equal(dyn.shortDesc.includes('/'), false, `dyn.shortDesc "${dyn.shortDesc}" mengandung "/"`);
    for (const t of dyn.eventTags) {
      assert.equal(t.includes('/'), false, `eventTag "${t}" mengandung "/"`);
    }
    const fx = formatFamilyDynamicEffects(dyn);
    for (const lbl of [...fx.pros, ...fx.cons]) {
      assert.equal(lbl.includes('/'), false, `label efek "${lbl}" mengandung "/"`);
    }
    for (const pj of dyn.parentProfile.parentJobs) {
      assert.equal(pj.title.includes('/'), false, `parentJob "${pj.title}" mengandung "/"`);
    }
  }

  // Periksa label teks UI yang tampil di ui/screens/birth.js tidak memakai "/"
  const birthSrc = fs.readFileSync(new URL('../ui/screens/birth.js', import.meta.url), 'utf8');
  const visibleOptionLabels = [...birthSrc.matchAll(/<option[^>]*>([^<]+)<\/option>/g)].map((m) => m[1]);
  const visibleButtons = [...birthSrc.matchAll(/<(?:button|label|h1|span)[^>]*>([^<]+)<\/(?:button|label|h1|span)>/g)].map((m) => m[1]);
  for (const txt of [...visibleOptionLabels, ...visibleButtons]) {
    if (txt.includes('${')) continue;
    assert.equal(txt.includes('/'), false, `Teks UI birth.js "${txt.trim()}" tidak boleh mengandung "/"`);
  }
});

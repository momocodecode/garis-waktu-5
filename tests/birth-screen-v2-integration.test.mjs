import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FACE_SHAPES,
  EYE_STYLES,
  NOSE_STYLES,
  MOUTH_STYLES,
  HAIRCUTS,
  HEADWEARS,
  OUTFITS,
  EYEWEARS,
  FACIAL_HAIRS,
  EARRINGS,
  MAKEUPS
} from '../data/avatar-v2-data.js?v=v45';
import { FAMILY_DYNAMICS, isValidDynamicForStrata } from '../data/family-dynamics-data.js?v=v45';
import { INDONESIA_REGIONS, getBirthCities, getCity } from '../data/cities-data.js?v=v45';
import {
  createDefaultAvatarConfig,
  resolveEffectiveAppearance,
  sanitizeAvatarForGender,
  inheritAvatar
} from '../engine/avatar-v2-engine.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { saveSlot, loadSlot, deleteSlot } from '../engine/storage.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import {
  CUSTOMIZER_TABS,
  PREVIEW_STAGES,
  createAvatarCustomizerSession
} from '../ui/avatar-customizer-modal.js?v=v45';
import {
  START_STAGE_OPTIONS,
  ensureDraftAvatarConfig,
  buildBirthPreviewContext,
  randomizeBirthDraft
} from '../ui/screens/birth.js?v=v45';
import { renderPolaroidCard, renderPolaroidPhotoHtml } from '../ui/polaroid-portrait.js?v=v45';

test('Batch 4: sesi customizer hybrid mendukung edit, Batal (rollback penuh), Simpan, dan pratinjau usia tanpa mengubah startAge', () => {
  const initial = createDefaultAvatarConfig({ gender: 'L' });
  initial.genes.skinTone = 0.25;
  initial.genes.faceShape = 'oval';
  initial.style.facialHair = 'none';

  const session = createAvatarCustomizerSession(initial, {
    startAge: 6,
    startStage: 'sd',
    startStageLabel: 'Masuk SD',
    gender: 'L',
    religion: 'Islam'
  });

  // Awalnya pratinjau mengikuti titik mulai (6 th, SD)
  const startCtx = session.getPreviewContext();
  assert.equal(startCtx.age, 6);
  assert.equal(startCtx.eduStage, 'sd');
  assert.equal(session.getStartAge(), 6);

  // Edit wajah, gaya, dan ganti pratinjau ke Dewasa & Lansia
  session.setGene('skinTone', 0.88);
  session.setGene('faceShape', 'kotak');
  session.setGene('eyeSize', 1);
  session.setStyle('facialHair', 'jenggot_penuh');
  session.setStyle('headwear', 'peci');

  const adultCtx = session.setPreviewStage('dewasa');
  assert.equal(adultCtx.age, 27);
  assert.equal(session.getStartAge(), 6, 'Pratinjau Dewasa tidak boleh mengubah startAge karakter');
  assert.equal(session.getStartStage(), 'sd');

  const effAdult = resolveEffectiveAppearance(session.getDraft(), adultCtx);
  assert.equal(effAdult.facialHair, 'jenggot_penuh', 'Kumis dan jenggot tampil pada pratinjau Dewasa');

  const elderCtx = session.setPreviewStage('lansia');
  const effElder = resolveEffectiveAppearance(session.getDraft(), elderCtx);
  assert.equal(effElder.showWrinkles, true, 'Pratinjau Lansia menampilkan kerutan');
  assert.ok(effElder.grayingFactor > 0.5, 'Pratinjau Lansia menampilkan uban');
  assert.equal(session.getStartAge(), 6, 'Pratinjau Lansia tidak boleh mengubah startAge');

  // Batal mengembalikan snapshot asli secara utuh
  const cancelled = session.cancel();
  assert.equal(cancelled.genes.skinTone, 0.25);
  assert.equal(cancelled.genes.faceShape, 'oval');
  assert.equal(cancelled.style.facialHair, 'none');
  assert.equal(cancelled.style.headwear, 'none');

  // Edit ulang lalu Simpan
  session.setGene('skinTone', 0.72);
  session.setGene('noseStyle', 'mancung');
  session.setStyle('eyewear', 'bulat');
  const saved = session.save();
  assert.equal(saved.v, 2);
  assert.equal(saved.genes.skinTone, 0.72);
  assert.equal(saved.genes.noseStyle, 'mancung');
  assert.equal(saved.style.eyewear, 'bulat');
});

test('Batch 4: keempat titik mulai (0, 6, 12, 15 th) tersinkron antara pratinjau birth screen dan createNewGame', () => {
  const expectedOutfit = {
    birth: 'bayi',
    sd: 'sd',
    smp: 'smp',
    sma: 'sma'
  };

  for (const stage of START_STAGE_OPTIONS) {
    const draft = {
      name: 'Bima Pratama',
      gender: 'L',
      birthYear: 2026,
      cityId: 'bandung',
      startStage: stage.id,
      strata: 'menengah',
      familyDynamic: '',
      religion: 'Islam',
      mode: 'santai',
      orientation: 'alami',
      avatarConfig: null,
      avatar: { skin: 'sawo_muda', hairColor: 'hitam' }
    };
    ensureDraftAvatarConfig(draft);
    const previewCtx = buildBirthPreviewContext(draft);
    assert.equal(previewCtx.age, stage.age);
    const eff = resolveEffectiveAppearance(draft.avatarConfig, previewCtx);
    assert.equal(eff.outfit, expectedOutfit[stage.id], `Seragam titik mulai ${stage.id} harus ${expectedOutfit[stage.id]}`);

    const state = createNewGame({
      ...draft,
      seed: 9100 + stage.age
    });
    assert.equal(state.char.age, stage.age);
    assert.equal(state.char.avatarConfig.v, 2);
    assert.equal(state.char.avatarConfig.genes.skinTone, draft.avatarConfig.genes.skinTone);
    assert.equal(state.char.avatarConfig.genes.faceShape, draft.avatarConfig.genes.faceShape);
  }
});

test('Batch 4: tombol Acak Semua menyinkronkan gender, kota Nusantara, strata, dinamika keluarga valid, nama, dan avatar V2', () => {
  const validCityIds = new Set(getBirthCities().map((c) => c.id));
  for (let i = 0; i < 12; i++) {
    const draft = {
      name: '',
      gender: 'L',
      birthYear: 2026,
      cityId: 'jakarta',
      startStage: START_STAGE_OPTIONS[i % START_STAGE_OPTIONS.length].id,
      strata: '',
      familyDynamic: '',
      religion: '',
      mode: 'santai',
      orientation: 'alami',
      avatarConfig: null,
      avatar: {}
    };
    randomizeBirthDraft(draft, new SeededRNG(42000 + i));
    assert.ok(draft.gender === 'L' || draft.gender === 'P');
    assert.ok(validCityIds.has(draft.cityId), `cityId ${draft.cityId} harus ada di katalog 23 kota`);
    assert.ok(draft.name.trim().length > 2);
    assert.ok(draft.strata.length > 0);
    assert.equal(isValidDynamicForStrata(draft.familyDynamic, draft.strata), true);
    assert.equal(draft.avatarConfig.v, 2);
    assert.equal(draft._mapZoomed, true);

    if (draft.gender === 'P') {
      assert.equal(draft.avatarConfig.style.facialHair, 'none');
      assert.notEqual(draft.avatarConfig.style.headwear, 'peci');
    } else {
      assert.equal(draft.avatarConfig.style.makeup, 'none');
      assert.equal(draft.avatarConfig.style.earrings, 'none');
    }
  }
});

test('Batch 4: sanitasi gender mencegah atribut lintas gender tertinggal saat ganti L ke P atau sebaliknya sambil membolehkan rambut uniseks (termasuk cepak)', () => {
  const maleCfg = createDefaultAvatarConfig({ gender: 'L' });
  maleCfg.style.facialHair = 'jenggot_penuh';
  maleCfg.style.headwear = 'peci';
  maleCfg.style.haircut = 'cepak';

  const asFemale = sanitizeAvatarForGender(maleCfg, 'P');
  assert.equal(asFemale.style.facialHair, 'none');
  assert.equal(asFemale.style.headwear, 'none');
  assert.equal(asFemale.style.haircut, 'cepak', 'Karakter perempuan boleh memakai potongan cepak');

  asFemale.style.headwear = 'hijab_pashmina';
  asFemale.style.makeup = 'natural';
  asFemale.style.earrings = 'bulat';

  const backToMale = sanitizeAvatarForGender(asFemale, 'L');
  assert.equal(backToMale.style.headwear, 'none');
  assert.equal(backToMale.style.makeup, 'none');
  assert.equal(backToMale.style.earrings, 'none');
});

test('Batch 4: kemiripan genetik keluarga awal (orang tua & kakak) selaras dengan avatar kustom pemain', () => {
  const customAvatar = createDefaultAvatarConfig({ gender: 'P' });
  customAvatar.genes.skinTone = 0.86;
  customAvatar.genes.hairColor = '#3E271E';
  customAvatar.genes.hairTexture = 'ikal';
  customAvatar.genes.faceShape = 'kotak';
  customAvatar.genes.eyeStyle = 'almond';
  customAvatar.style.haircut = 'ikal';

  const state = createNewGame({
    name: 'Sari Wulandari',
    gender: 'P',
    birthYear: 2026,
    cityId: 'makassar',
    startStage: 'birth',
    strata: 'menengah',
    familyDynamic: 'sederhana_bahagia',
    religion: 'Islam',
    avatarConfig: customAvatar,
    seed: 778899
  });

  const dad = state.npcs.find((n) => n.id === 'npc_ayah');
  const mom = state.npcs.find((n) => n.id === 'npc_ibu');
  assert.ok(dad && mom);
  assert.equal(dad.avatarConfig.v, 2);
  assert.equal(mom.avatarConfig.v, 2);

  // Warna kulit orang tua berada dalam rentang genetik dekat (±0.15) dari pemain kustom
  assert.ok(Math.abs(dad.avatarConfig.genes.skinTone - 0.86) <= 0.16, 'Warna kulit ayah harus selaras secara genetik');
  assert.ok(Math.abs(mom.avatarConfig.genes.skinTone - 0.86) <= 0.16, 'Warna kulit ibu harus selaras secara genetik');

  // Saudara kandung (jika ada) juga memiliki avatar V2 valid dengan kulit dekat orang tua
  const siblings = state.npcs.filter((n) => n.group === 'siblings');
  for (const sib of siblings) {
    assert.equal(sib.avatarConfig.v, 2);
    assert.ok(Math.abs(sib.avatarConfig.genes.skinTone - 0.86) <= 0.25);
  }

  // Kelahiran anak in-game via inheritAvatar menghasilkan anak genetik valid
  const baby = inheritAvatar(dad.avatarConfig, mom.avatarConfig, {
    gender: 'L',
    age: 0,
    religion: 'Islam',
    seed: 'child_test_7788'
  });
  assert.equal(baby.v, 2);
  assert.ok(baby.genes.skinTone >= 0 && baby.genes.skinTone <= 1);
  assert.ok(Math.abs(baby.genes.skinTone - 0.86) <= 0.28);
});

test('Batch 4: migrasi save lama (tanpa familyDynamic, tanpa avatarConfig, kota ID lama) aman terhidrasi & melaju ke giliran berikutnya', () => {
  const base = createNewGame({
    name: 'Raka Lama',
    gender: 'L',
    cityId: 'sumberrejo',
    startStage: 'sd',
    strata: 'miskin',
    seed: 331122
  });

  // Simulasikan save lama dari pra-Batch 1/2/3
  const legacySave = JSON.parse(JSON.stringify(base));
  delete legacySave.char.avatarConfig;
  delete legacySave.char.familyDynamic;
  delete legacySave.char.familyDynamicId;
  for (const npc of legacySave.npcs) {
    delete npc.avatarConfig;
  }
  legacySave.char.cityId = 'sumberrejo';

  const slotKey = 'gh_test_legacy_batch4';
  saveSlot(slotKey, legacySave);
  const hydrated = loadSlot(slotKey);
  deleteSlot(slotKey);
  assert.equal(hydrated.char.avatarConfig.v, 2, 'Save lama harus mendapat avatarConfig V2 otomatis');
  assert.ok(hydrated.char.familyDynamic, 'Save lama harus mendapat familyDynamic default sesuai strata');
  assert.ok(getCity(hydrated.char.cityId), 'ID kota lama sumberrejo tetap valid');
  for (const npc of hydrated.npcs) {
    if (npc.group !== 'pets') {
      assert.equal(npc.avatarConfig?.v, 2, `NPC ${npc.id} harus terhidrasi ke avatar V2`);
    }
  }

  // Polaroid card & photo render tanpa error di lingkungan Node.js
  const photoHtml = renderPolaroidPhotoHtml(hydrated.char, { stageKey: 'sd' });
  const cardHtml = renderPolaroidCard(hydrated.char, { stageKey: 'sd', caption: '6 th' });
  assert.ok(photoHtml.length > 40);
  assert.ok(cardHtml.includes('polaroid-frame'));

  // Melaju 2 giliran setelah hidrasi tanpa error
  hydrated.modalQueue = [];
  advanceTurn(hydrated);
  hydrated.modalQueue = [];
  advanceTurn(hydrated);
  assert.equal(hydrated.char.age, base.char.age + 2);
});

test('Batch 4: audit nol karakter "/" pada seluruh label UI Batch 1 hingga Batch 4', () => {
  const allLabels = [
    ...CUSTOMIZER_TABS.map((t) => t.label),
    ...PREVIEW_STAGES.map((s) => s.label),
    ...START_STAGE_OPTIONS.flatMap((o) => [o.label, o.desc]),
    ...FACE_SHAPES.map((x) => x.label),
    ...EYE_STYLES.map((x) => x.label),
    ...NOSE_STYLES.map((x) => x.label),
    ...MOUTH_STYLES.map((x) => x.label),
    ...HAIRCUTS.map((x) => x.label),
    ...HEADWEARS.map((x) => x.label),
    ...OUTFITS.map((x) => x.label),
    ...EYEWEARS.map((x) => x.label),
    ...FACIAL_HAIRS.map((x) => x.label),
    ...EARRINGS.map((x) => x.label),
    ...MAKEUPS.map((x) => x.label),
    ...FAMILY_DYNAMICS.map((d) => d.name),
    ...INDONESIA_REGIONS.flatMap((r) => [r.name, r.shortName]),
    ...getBirthCities().flatMap((c) => [c.name, c.costLabel || ''])
  ];

  for (const lbl of allLabels) {
    assert.equal(String(lbl).includes('/'), false, `Label UI tidak boleh mengandung "/": "${lbl}"`);
  }
});

test('Batch 4: Studio Aksesoris Avatar in-game mengubah avatarConfig V2 dan menghormati warna hijab kustom saat berseragam sekolah', () => {
  const initCfg = createDefaultAvatarConfig({ gender: 'P' });
  const studioSession = createAvatarCustomizerSession(initCfg, {
    startAge: 10,
    startStage: 'sd',
    startStageLabel: '10 th',
    gender: 'P',
    religion: 'Islam',
    initialTab: 'pakaian',
    baseContext: { eduStage: 'sd', isWorking: false, happiness: 80 }
  });

  assert.equal(studioSession.getActiveTab(), 'pakaian');
  studioSession.setStyle('eyewear', 'bulat');
  studioSession.setStyle('headwear', 'hijab_pashmina');
  studioSession.setStyle('headwearColor', '#7E2A38');
  const saved = studioSession.save();

  const eff = resolveEffectiveAppearance(saved, studioSession.getPreviewContext());
  assert.equal(eff.eyewear, 'bulat');
  assert.equal(eff.headwear, 'hijab_pashmina');
  assert.equal(eff.headwearColor, '#7E2A38', 'Warna hijab pilihan pengguna harus langsung tampil meski berseragam sekolah');
});

test('Batch 4: warna pakaian kustom langsung aktif saat outfit auto, batik default sogan, dan anting tampil di rambut panjang', () => {
  const cfg = createDefaultAvatarConfig({ gender: 'P' });
  cfg.style.outfit = 'auto';
  cfg.style.outfitColor = '#2E6295';
  cfg.style.haircut = 'lurus_panjang';
  cfg.style.earrings = 'bulat';

  const effAutoAdult = resolveEffectiveAppearance(cfg, { age: 24, gender: 'P', isWorking: true });
  assert.equal(effAutoAdult.outfit, 'kerja');
  assert.equal(effAutoAdult.outfitColor, '#2E6295', 'Warna pakaian kustom harus dihormati meski outfit masih auto');
  assert.equal(effAutoAdult.showEarrings, true, 'Anting tetap tampil pada rambut lurus panjang');

  // Batik default cream -> sogan coklat; batik warna kustom -> dihormati
  const batikDefault = createDefaultAvatarConfig({ gender: 'L' });
  batikDefault.style.outfit = 'batik';
  batikDefault.style.outfitColor = '#F4EFE6';
  const effBatikDef = resolveEffectiveAppearance(batikDefault, { age: 30, gender: 'L' });
  assert.equal(effBatikDef.outfitColor, '#734729');

  batikDefault.style.outfitColor = '#2F6B55';
  const effBatikCustom = resolveEffectiveAppearance(batikDefault, { age: 30, gender: 'L' });
  assert.equal(effBatikCustom.outfitColor, '#2F6B55');

  // Hijab tetap menyembunyikan anting
  cfg.style.headwear = 'hijab_segiempat';
  const effHijab = resolveEffectiveAppearance(cfg, { age: 24, gender: 'P' });
  assert.equal(effHijab.showEarrings, false);
});


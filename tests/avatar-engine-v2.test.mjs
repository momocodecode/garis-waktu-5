import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AVATAR_SCHEMA_VERSION,
  AVATAR_GRID_SIZE,
  FACE_SHAPES,
  EYE_STYLES,
  NOSE_STYLES,
  MOUTH_STYLES,
  HAIR_TEXTURES,
  HAIRCUTS,
  HEADWEARS,
  OUTFITS,
  EYEWEARS,
  FACIAL_HAIRS,
  EARRINGS,
  MAKEUPS,
  HAIR_COLOR_PRESETS,
  HEADWEAR_COLOR_PRESETS,
  OUTFIT_COLOR_PRESETS,
  getRelativeLuminance,
  generatePaletteRamp,
  generateSkinPalette,
  generateHijabPalette,
  generateHairPalette
} from '../data/avatar-v2-data.js?v=v45';

import {
  normalizeSliderValue,
  createDefaultAvatarConfig,
  normalizeAvatarConfig,
  resolveEffectiveAppearance,
  generateRandomAvatar,
  inheritAvatar,
  migrateLegacyAvatar
} from '../engine/avatar-v2-engine.js?v=v45';

import {
  drawEffectiveAppearance,
  renderAvatarToCanvas,
  clearAvatarRenderCache,
  getAvatarCacheStats
} from '../ui/avatar-v2-renderer.js?v=v45';

import { drawPixelAvatar } from '../ui/pixel-avatar.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';

const HEX_RE = /^#[0-9A-F]{6}$/;

function createMockCanvas() {
  const ops = [];
  const g = {
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    imageSmoothingEnabled: true,
    createLinearGradient(x0, y0, x1, y1) {
      const stops = [];
      return {
        x0, y0, x1, y1, stops,
        addColorStop(offset, color) { stops.push([offset, color]); }
      };
    },
    clearRect(x, y, w, h) {
      ops.push({ op: 'clearRect', x, y, w, h });
    },
    fillRect(x, y, w, h) {
      ops.push({ op: 'fillRect', x, y, w, h, color: this.fillStyle });
    },
    save() { ops.push({ op: 'save' }); },
    restore() { ops.push({ op: 'restore' }); },
    beginPath() { ops.push({ op: 'beginPath' }); },
    moveTo(x, y) { ops.push({ op: 'moveTo', x, y }); },
    lineTo(x, y) { ops.push({ op: 'lineTo', x, y }); },
    quadraticCurveTo(cx, cy, x, y) { ops.push({ op: 'quadraticCurveTo', cx, cy, x, y }); },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { ops.push({ op: 'bezierCurveTo', c1x, c1y, c2x, c2y, x, y }); },
    arc(x, y, r, sa, ea) { ops.push({ op: 'arc', x, y, r, sa, ea }); },
    ellipse(x, y, rx, ry, rot, sa, ea) { ops.push({ op: 'ellipse', x, y, rx, ry, rot, sa, ea }); },
    closePath() { ops.push({ op: 'closePath' }); },
    clip() { ops.push({ op: 'clip' }); },
    fill(rule) { ops.push({ op: 'fill', rule: rule || 'nonzero', color: this.fillStyle }); },
    stroke() { ops.push({ op: 'stroke', color: this.strokeStyle, lineWidth: this.lineWidth }); }
  };
  return {
    width: 0,
    height: 0,
    ops,
    getContext(kind) {
      return kind === '2d' ? g : null;
    }
  };
}

test('Avatar V2 Palette: 4-tone Nusantara skinTone 0.0, 0.5, 1.0 valid hex & kontras monoton + hijab ciput gelap', () => {
  for (const tone of [0.0, 0.5, 1.0]) {
    const pal = generateSkinPalette(tone);
    for (const key of ['highlight', 'base', 'shadow', 'outline']) {
      assert.match(pal[key], HEX_RE, `skinTone ${tone} ${key} harus hex valid: ${pal[key]}`);
    }
    const lHi = getRelativeLuminance(pal.highlight);
    const lBase = getRelativeLuminance(pal.base);
    const lSh = getRelativeLuminance(pal.shadow);
    const lOut = getRelativeLuminance(pal.outline);
    assert.ok(lHi > lBase, `skinTone ${tone}: highlight (${lHi}) harus lebih terang dari base (${lBase})`);
    assert.ok(lBase > lSh, `skinTone ${tone}: base (${lBase}) harus lebih terang dari shadow (${lSh})`);
    assert.ok(lSh > lOut, `skinTone ${tone}: shadow (${lSh}) harus lebih terang dari outline (${lOut})`);
  }

  // SkinTone 0.0 harus lebih terang dari 0.5, dan 0.5 lebih terang dari 1.0
  assert.ok(
    getRelativeLuminance(generateSkinPalette(0.0).base) > getRelativeLuminance(generateSkinPalette(0.5).base),
    'skinTone 0.0 lebih terang dari 0.5'
  );
  assert.ok(
    getRelativeLuminance(generateSkinPalette(0.5).base) > getRelativeLuminance(generateSkinPalette(1.0).base),
    'skinTone 0.5 lebih terang dari 1.0'
  );

  // Generator ramp warna ekstrem (rambut hitam pekat & kain putih) tetap menjaga kontras 4-tone
  for (const hex of ['#1C1B22', '#1E2952', '#F4EFE6', '#FFFFFF']) {
    const r = generatePaletteRamp(hex);
    assert.ok(getRelativeLuminance(r.highlight) > getRelativeLuminance(r.base));
    assert.ok(getRelativeLuminance(r.base) > getRelativeLuminance(r.shadow));
    assert.ok(getRelativeLuminance(r.shadow) > getRelativeLuminance(r.outline));
  }

  // Warna ciput hijab otomatis lebih gelap daripada kain utama
  const hj = generateHijabPalette('#3D6354');
  assert.match(hj.inner, HEX_RE);
  assert.ok(
    getRelativeLuminance(hj.inner) < getRelativeLuminance(hj.base),
    'ciput/inner hijab wajib lebih gelap dari warna kain utama'
  );

  // Semua label preset bebas karakter "/"
  const allPresetLists = [
    FACE_SHAPES, EYE_STYLES, NOSE_STYLES, MOUTH_STYLES, HAIR_TEXTURES,
    HAIRCUTS, HEADWEARS, OUTFITS, EYEWEARS, FACIAL_HAIRS, EARRINGS, MAKEUPS,
    HAIR_COLOR_PRESETS, HEADWEAR_COLOR_PRESETS, OUTFIT_COLOR_PRESETS
  ];
  for (const list of allPresetLists) {
    for (const item of list) {
      assert.equal(item.label.includes('/'), false, `Preset label tidak boleh mengandung "/": ${item.label}`);
    }
  }
});

test('Avatar V2 Sliders: normalisasi & snapping integer -1..1 maupun float skala 0.85..1.15', () => {
  // Integer -1, 0, +1
  assert.equal(normalizeSliderValue(-1), -1);
  assert.equal(normalizeSliderValue(0), 0);
  assert.equal(normalizeSliderValue(1), 1);

  // Float -1..1 snapping
  assert.equal(normalizeSliderValue(-0.75), -1);
  assert.equal(normalizeSliderValue(-0.15), 0);
  assert.equal(normalizeSliderValue(0.2), 0);
  assert.equal(normalizeSliderValue(0.65), 1);

  // Skala faceWidth (0.88..1.12)
  assert.equal(normalizeSliderValue(0.88, { scaleMin: 0.88, scaleMax: 1.12 }), -1);
  assert.equal(normalizeSliderValue(0.99, { scaleMin: 0.88, scaleMax: 1.12 }), 0);
  assert.equal(normalizeSliderValue(1.01, { scaleMin: 0.88, scaleMax: 1.12 }), 0);
  assert.equal(normalizeSliderValue(1.12, { scaleMin: 0.88, scaleMax: 1.12 }), 1);
  assert.equal(normalizeSliderValue(1.0, { scaleMin: 0.88, scaleMax: 1.12, fromScale: true }), 0);

  // Skala eyeSize (0.85..1.15)
  assert.equal(normalizeSliderValue(0.85, { scaleMin: 0.85, scaleMax: 1.15 }), -1);
  assert.equal(normalizeSliderValue(1.15, { scaleMin: 0.85, scaleMax: 1.15 }), 1);

  // Melalui normalizeAvatarConfig
  const normalized = normalizeAvatarConfig({
    v: 2,
    genes: {
      faceWidth: 0.88,
      eyeSize: 1.15,
      eyeGap: -0.9,
      browY: 0.8,
      browTilt: -0.5,
      noseScale: 0.1,
      mouthScale: 1
    }
  });
  assert.equal(normalized.genes.faceWidth, -1);
  assert.equal(normalized.genes.eyeSize, 1);
  assert.equal(normalized.genes.eyeGap, -1);
  assert.equal(normalized.genes.browY, 1);
  assert.equal(normalized.genes.browTilt, -1);
  assert.equal(normalized.genes.noseScale, 0);
  assert.equal(normalized.genes.mouthScale, 1);
});

test('Avatar V2 Auto-Aging: bayi (0), SD (7), SMP (13), SMA (16 + jerawat), dewasa (28), lansia (60 & 70 uban + kerutan)', () => {
  const baseCfg = createDefaultAvatarConfig();
  baseCfg.genes.acneProne = 0.78;
  baseCfg.genes.hairColor = '#1C1B22';
  baseCfg.style.facialHair = 'kumis';
  baseCfg.style.makeup = 'natural';
  baseCfg.style.outfit = 'auto';

  // 1. Bayi (0 th)
  const baby = resolveEffectiveAppearance(baseCfg, { age: 0, gender: 'L', happiness: 80 });
  assert.equal(baby.lifePhase, 'bayi');
  assert.equal(baby.headProportion, 'baby');
  assert.equal(baby.haircut, 'bayi_tipis');
  assert.equal(baby.outfit, 'bayi');
  assert.equal(baby.facialHair, 'none');
  assert.equal(baby.makeup, 'none');
  assert.equal(baby.showAcne, false);
  assert.equal(baby.showWrinkles, false);

  // 2. Anak SD (7 th)
  const sd = resolveEffectiveAppearance(baseCfg, { age: 7, gender: 'L', eduStage: 'SD/MI', happiness: 72 });
  assert.equal(sd.lifePhase, 'anak');
  assert.equal(sd.outfit, 'sd');
  assert.equal(sd.facialHair, 'none');
  assert.equal(sd.showAcne, false);

  // 3. Remaja SMP (13 th)
  const smp = resolveEffectiveAppearance(baseCfg, { age: 13, gender: 'L', eduStage: 'SMP/MTs', happiness: 65 });
  assert.equal(smp.lifePhase, 'remaja');
  assert.equal(smp.outfit, 'smp');
  assert.equal(smp.showAcne, true);

  // 4. Remaja SMA (16 th + jerawat aktif saat acneProne tinggi, nonaktif saat rendah)
  const smaAcne = resolveEffectiveAppearance(baseCfg, { age: 16, gender: 'L', eduStage: 'SMA/MA', happiness: 60 });
  assert.equal(smaAcne.lifePhase, 'remaja');
  assert.equal(smaAcne.outfit, 'sma');
  assert.equal(smaAcne.showAcne, true);
  assert.equal(smaAcne.acneLevel, 2);

  const lowAcneCfg = { ...baseCfg, genes: { ...baseCfg.genes, acneProne: 0.2 } };
  const smaClear = resolveEffectiveAppearance(lowAcneCfg, { age: 16, gender: 'L', eduStage: 'SMA/MA' });
  assert.equal(smaClear.showAcne, false);

  // 5. Dewasa (28 th)
  const adultM = resolveEffectiveAppearance(baseCfg, { age: 28, gender: 'L', isWorking: true, careerTrack: 'korporat' });
  assert.equal(adultM.lifePhase, 'dewasa');
  assert.equal(adultM.facialHair, 'kumis');
  assert.equal(adultM.outfit, 'kerja');
  assert.equal(adultM.showAcne, false);
  assert.equal(adultM.showWrinkles, false);

  const adultF = resolveEffectiveAppearance(baseCfg, { age: 28, gender: 'P', isWorking: false });
  assert.equal(adultF.facialHair, 'none', 'Perempuan dewasa tidak menampilkan kumis');
  assert.equal(adultF.makeup, 'natural');

  // 6. Lansia (60 th -> uban parsial & kerutan halus; 70 th -> uban penuh & kerutan jelas)
  const elder60 = resolveEffectiveAppearance(baseCfg, { age: 60, gender: 'L' });
  assert.equal(elder60.lifePhase, 'lansia');
  assert.equal(elder60.hairGrayingStage, 'uban_parsial');
  assert.equal(elder60.showWrinkles, true);
  assert.equal(elder60.wrinkleLevel, 1);
  assert.ok(
    getRelativeLuminance(elder60.palettes.hair.base) > getRelativeLuminance(adultM.palettes.hair.base),
    'Rambut usia 60 harus lebih terang/memudar menjadi uban dibanding usia 28'
  );

  const elder70 = resolveEffectiveAppearance(baseCfg, { age: 70, gender: 'L' });
  assert.equal(elder70.hairGrayingStage, 'uban_penuh');
  assert.equal(elder70.wrinkleLevel, 2);
  assert.ok(
    getRelativeLuminance(elder70.palettes.hair.base) > getRelativeLuminance(elder60.palettes.hair.base),
    'Rambut usia 70 harus lebih putih perak dibanding usia 60'
  );
  assert.match(generateHairPalette('#1C1B22', 1).base, HEX_RE);
});

test('Avatar V2 Expressions: 4 rentang happiness (<35, 35-64, 65-84, >=85)', () => {
  const cfg = createDefaultAvatarConfig();
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 20 }).expression, 'murung');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 34 }).expression, 'murung');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 35 }).expression, 'netral');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 64 }).expression, 'netral');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 65 }).expression, 'senyum');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 84 }).expression, 'senyum');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 85 }).expression, 'ceria');
  assert.equal(resolveEffectiveAppearance(cfg, { age: 22, happiness: 100 }).expression, 'ceria');
});

test('Avatar V2 Masking Rules: hijab sembunyikan rambut luar & anting + tampilkan ciput; peci pangkas rambut atas', () => {
  for (const hijabType of ['hijab_segiempat', 'hijab_pashmina', 'hijab_bergo']) {
    const cfg = createDefaultAvatarConfig();
    cfg.style.haircut = 'lurus_panjang';
    cfg.style.headwear = hijabType;
    cfg.style.headwearColor = '#7E2A38';
    cfg.style.earrings = 'bulat';

    const eff = resolveEffectiveAppearance(cfg, { age: 24, gender: 'P' });
    assert.equal(eff.isHijab, true);
    assert.equal(eff.showOuterHair, false, `${hijabType}: rambut luar wajib tersembunyi`);
    assert.equal(eff.showFrontHair, false, `${hijabType}: rambut depan wajib tersembunyi`);
    assert.equal(eff.showBackHair, false, `${hijabType}: rambut belakang wajib tersembunyi`);
    assert.equal(eff.showEarrings, false, `${hijabType}: anting wajib tersembunyi`);
    assert.equal(eff.earrings, 'none', `${hijabType}: earrings efektif harus none`);
    assert.equal(eff.showCiput, true, `${hijabType}: ciput wajib tampil`);
    assert.ok(eff.palettes.hijab?.inner, `${hijabType}: palet ciput harus tersedia`);
  }

  // Peci
  const peciCfg = createDefaultAvatarConfig();
  peciCfg.style.haircut = 'lurus_pendek';
  peciCfg.style.headwear = 'peci';
  const effPeci = resolveEffectiveAppearance(peciCfg, { age: 30, gender: 'L' });
  assert.equal(effPeci.isPeci, true);
  assert.equal(effPeci.trimTopHairForPeci, true, 'Peci wajib memangkas layer rambut atas agar tidak menembus');
  assert.equal(effPeci.isHijab, false);
});

test('Avatar V2 Randomizer: hasil valid, sesuai usia/gender, deterministik per seed & bervariasi antar seed', () => {
  const child = generateRandomAvatar({ age: 7, gender: 'L', religion: 'Islam', seed: 1001 });
  assert.equal(child.v, AVATAR_SCHEMA_VERSION);
  assert.equal(child.style.facialHair, 'none', 'Anak 7 tahun tidak boleh mendapat kumis');
  assert.equal(child.style.makeup, 'none');

  // Deterministik dengan seed sama
  const detA = generateRandomAvatar({ age: 25, gender: 'P', religion: 'Islam', seed: 'uji-deterministik' });
  const detB = generateRandomAvatar({ age: 25, gender: 'P', religion: 'Islam', seed: 'uji-deterministik' });
  assert.deepEqual(detA, detB);

  // Variatif lintas 20 seed
  const shapes = new Set();
  const eyes = new Set();
  const tones = new Set();
  for (let i = 1; i <= 20; i++) {
    const av = generateRandomAvatar({ age: 26, gender: i % 2 === 0 ? 'P' : 'L', religion: 'Islam', seed: 500 + i });
    assert.equal(av.v, 2);
    assert.ok(av.genes.skinTone >= 0 && av.genes.skinTone <= 1);
    shapes.add(av.genes.faceShape);
    eyes.add(av.genes.eyeStyle);
    tones.add(av.genes.skinTone);
  }
  assert.ok(shapes.size >= 3, 'Randomizer harus menghasilkan variasi bentuk wajah');
  assert.ok(eyes.size >= 3, 'Randomizer harus menghasilkan variasi bentuk mata');
  assert.ok(tones.size >= 10, 'Randomizer harus menghasilkan variasi skinTone kontinu');
});

test('Avatar V2 Genetic Inheritance: genes terwaris rata-rata + mutasi ter-clamp, style tidak ikut kumis/cepak ayah ke bayi/perempuan', () => {
  const ayah = normalizeAvatarConfig({
    v: 2,
    genes: {
      skinTone: 0.2,
      faceShape: 'kotak',
      faceWidth: 1,
      eyeStyle: 'sipit',
      eyeSize: -1,
      eyeGap: 1,
      browY: -1,
      browTilt: 1,
      noseStyle: 'mancung',
      noseScale: 1,
      mouthStyle: 'tipis',
      mouthScale: -1,
      hairColor: '#1C1B22',
      hairTexture: 'lurus',
      acneProne: 0.2
    },
    style: {
      haircut: 'cepak',
      headwear: 'peci',
      facialHair: 'jenggot_penuh',
      eyewear: 'kotak'
    }
  });

  const ibu = normalizeAvatarConfig({
    v: 2,
    genes: {
      skinTone: 0.8,
      faceShape: 'bulat',
      faceWidth: -1,
      eyeStyle: 'bulat',
      eyeSize: 1,
      eyeGap: -1,
      browY: 1,
      browTilt: -1,
      noseStyle: 'kecil',
      noseScale: -1,
      mouthStyle: 'penuh',
      mouthScale: 1,
      hairColor: '#3E271E',
      hairTexture: 'gelombang',
      acneProne: 0.7
    },
    style: {
      haircut: 'gelombang',
      headwear: 'hijab_pashmina',
      earrings: 'bulat',
      makeup: 'natural'
    }
  });

  // Anak perempuan usia 14 th
  for (let s = 1; s <= 15; s++) {
    const daughter = inheritAvatar(ayah, ibu, { gender: 'P', age: 14, religion: 'Islam', seed: 900 + s });
    assert.equal(daughter.v, 2);
    // Rata-rata berbobot 0.2..0.8 plus mutasi <= 0.08 -> pasti berada di rentang wajar [0.25, 0.75]
    assert.ok(daughter.genes.skinTone >= 0.2 && daughter.genes.skinTone <= 0.85, `skinTone anak (${daughter.genes.skinTone}) di luar rentang pewarisan wajar`);
    assert.equal(daughter.style.facialHair, 'none', 'Anak perempuan tidak boleh mewarisi jenggot/kumis ayah');
    assert.notEqual(daughter.style.haircut, 'cepak', 'Anak perempuan tidak boleh mewarisi potongan cepak ayah');
    assert.notEqual(daughter.style.headwear, 'peci', 'Anak perempuan tidak boleh mewarisi peci ayah');
  }

  // Bayi laki-laki usia 0 th
  const babyBoy = inheritAvatar(ayah, ibu, { gender: 'L', age: 0, religion: 'Islam', seed: 1234 });
  assert.equal(babyBoy.style.facialHair, 'none', 'Bayi tidak boleh mewarisi kumis/jenggot ayah');
  assert.equal(babyBoy.style.headwear, 'none', 'Bayi tidak memakai peci/hijab');
  assert.notEqual(babyBoy.style.haircut, 'cepak', 'Bayi tidak mewarisi potongan cepak ayah');
  const effBaby = resolveEffectiveAppearance(babyBoy, { age: 0, gender: 'L' });
  assert.equal(effBaby.haircut, 'bayi_tipis');
});

test('Avatar V2 Legacy Migration & State/Storage Integration: save lama bermigrasi tanpa error', () => {
  // Format objek legacy string
  const mig1 = migrateLegacyAvatar(
    { skin: 'sawo_matang', hairColor: 'cokelat_tua', hairStyle: 'ikal', headgear: 'hijab', glasses: true },
    { age: 25, gender: 'P', seed: 'legacy_1' }
  );
  assert.equal(mig1.v, 2);
  assert.equal(mig1.genes.skinTone, 0.66);
  assert.equal(mig1.genes.hairColor, '#3E271E');
  assert.equal(mig1.genes.hairTexture, 'ikal');
  assert.equal(mig1.style.headwear, 'hijab_segiempat');
  assert.equal(mig1.style.eyewear, 'bulat');

  // Format indeks numerik & objek parsial
  const mig2 = migrateLegacyAvatar({ skin: 2, hairColor: 0, headgear: 'peci', facialHair: true }, { age: 40, gender: 'L', seed: 'legacy_2' });
  assert.equal(mig2.v, 2);
  assert.ok(mig2.genes.skinTone >= 0 && mig2.genes.skinTone <= 1);
  assert.equal(mig2.style.headwear, 'peci');
  assert.equal(mig2.style.facialHair, 'kumis');

  // Integrasi createNewGame & migrateState (save lama tanpa avatarConfig)
  const game = createNewGame({ name: 'Bima Pratama', gender: 'L', cityId: 'yogyakarta', seed: 4242 });
  assert.equal(game.char.avatarConfig?.v, 2, 'Karakter baru wajib memiliki avatarConfig V2');
  const humanNpcs = game.npcs.filter((n) => n.group !== 'pets');
  assert.ok(humanNpcs.length > 0);
  for (const npc of humanNpcs) {
    assert.equal(npc.avatarConfig?.v, 2, `NPC ${npc.name} wajib memiliki avatarConfig V2`);
  }

  // Simulasi save lama (hapus avatarConfig lalu jalankan migrateState)
  const legacySave = structuredClone(game);
  delete legacySave.char.avatarConfig;
  legacySave.npcs.forEach((n) => { delete n.avatarConfig; });
  const migrated = migrateState(legacySave);
  assert.equal(migrated.char.avatarConfig?.v, 2, 'migrateState wajib memulihkan avatarConfig karakter utama');
  for (const npc of migrated.npcs.filter((n) => n.group !== 'pets')) {
    assert.equal(npc.avatarConfig?.v, 2, `migrateState wajib memulihkan avatarConfig NPC ${npc.name}`);
  }
});

test('Avatar V2 Renderer 256x256 Kartun Vektor: seluruh layer & kurva tergambar seimbang, & kompatibilitas drawPixelAvatar', () => {
  clearAvatarRenderCache();
  assert.equal(AVATAR_GRID_SIZE, 256, 'Grid avatar vektor harus 256x256');
  const cfg = generateRandomAvatar({ age: 26, gender: 'P', religion: 'Islam', seed: 777 });
  cfg.style.headwear = 'hijab_pashmina';
  cfg.style.eyewear = 'bulat';

  const canvas = createMockCanvas();
  const eff = renderAvatarToCanvas(canvas, cfg, { age: 26, gender: 'P', happiness: 90, isWorking: true });
  assert.equal(canvas.width, AVATAR_GRID_SIZE);
  assert.equal(canvas.height, AVATAR_GRID_SIZE);
  assert.equal(eff.expression, 'ceria');
  assert.ok(canvas.ops.length > 60, 'Renderer harus menggambar layer vektor lengkap ke canvas');

  // Pastikan save/restore seimbang & ada operasi vektor fill + stroke + kurva
  const saves = canvas.ops.filter((o) => o.op === 'save').length;
  const restores = canvas.ops.filter((o) => o.op === 'restore').length;
  assert.equal(saves, restores, 'Jumlah save() dan restore() wajib seimbang');
  assert.ok(canvas.ops.some((o) => o.op === 'bezierCurveTo' || o.op === 'quadraticCurveTo'), 'Renderer vektor harus memakai kurva halus');
  assert.ok(canvas.ops.some((o) => o.op === 'stroke' && o.lineWidth >= 4), 'Renderer harus memakai garis tinta tegas');

  // Adapter mundur drawPixelAvatar (manusia + pet)
  const legacyCanvas = createMockCanvas();
  drawPixelAvatar(legacyCanvas, { age: 16, gender: 'L', avatar: { skin: 'kuning', hairColor: 'hitam' } }, { eduLevel: 'SMA/MA' });
  assert.equal(legacyCanvas.width, AVATAR_GRID_SIZE);
  assert.ok(legacyCanvas.ops.length > 50);

  const petCanvas = createMockCanvas();
  drawPixelAvatar(petCanvas, { group: 'pets', petSpecies: 'Kucing Kampung' });
  assert.equal(petCanvas.width, AVATAR_GRID_SIZE);
  assert.ok(petCanvas.ops.length >= 20);

  // drawEffectiveAppearance langsung + cek statistik cache
  const directCanvas = createMockCanvas();
  drawEffectiveAppearance(directCanvas.getContext('2d'), eff, { transparent: true });
  assert.ok(directCanvas.ops.length > 50);
  const stats = getAvatarCacheStats();
  assert.equal(stats.maxEntries, 160);
});

test('Avatar V2 Regresi Customizer: 19 gaya rambut uniseks (cepak & botak bisa di P), bebas slash, alias lama aman, & slider hidung/mulut/mouthStyle berbeda nyata', () => {
  clearAvatarRenderCache();
  assert.equal(HAIRCUTS.length, 19, 'Harus tersedia tepat 19 pilihan gaya rambut (17 rambut referensi + Kribo + Plontos)');

  // Pastikan seluruh label bebas tanda garis miring "/" & seluruh 19 gaya rambut menghasilkan render berbeda nyata
  const haircutSigs = new Set();
  for (const hc of HAIRCUTS) {
    assert.ok(!String(hc.label || '').includes('/'), `Label rambut ${hc.id} tidak boleh memakai garis miring`);
    for (const gender of ['L', 'P']) {
      clearAvatarRenderCache();
      const cfg = createDefaultAvatarConfig();
      cfg.style.haircut = hc.id;
      const cv = createMockCanvas();
      const eff = renderAvatarToCanvas(cv, cfg, { age: 22, gender, happiness: 55 });
      assert.equal(eff.haircut, hc.id, `Rambut ${hc.id} tidak boleh diblokir untuk gender ${gender}`);
      const saves = cv.ops.filter((o) => o.op === 'save').length;
      const restores = cv.ops.filter((o) => o.op === 'restore').length;
      assert.equal(saves, restores, `save/restore wajib seimbang untuk ${hc.id} (${gender})`);
      if (gender === 'L') haircutSigs.add(JSON.stringify(cv.ops));
    }
  }
  assert.equal(haircutSigs.size, HAIRCUTS.length, 'Setiap dari 19 gaya rambut harus memiliki kurva render unik');

  // Migrasi alias lama (save sebelum pembaruan katalog 19 rambut)
  assert.equal(normalizeAvatarConfig({ style: { haircut: 'belah_tengah' } }).style.haircut, 'two_block');
  assert.equal(normalizeAvatarConfig({ style: { haircut: 'sisir_belakang' } }).style.haircut, 'side_part');
  assert.equal(normalizeAvatarConfig({ style: { haircut: 'pixie' } }).style.haircut, 'lurus_pendek');
  assert.equal(normalizeAvatarConfig({ style: { haircut: 'layer_bahu' } }).style.haircut, 'bob_pendek');

  const renderSig = (patch) => {
    clearAvatarRenderCache();
    const cfg = createDefaultAvatarConfig();
    Object.assign(cfg.genes, patch);
    const cv = createMockCanvas();
    renderAvatarToCanvas(cv, cfg, { age: 22, gender: 'L', happiness: 55 });
    return JSON.stringify(cv.ops);
  };

  // Slider hidung (-1 vs 0 vs +1) harus menghasilkan kurva render berbeda nyata
  const nSmall = renderSig({ noseStyle: 'sedang', noseScale: -1 });
  const nMed = renderSig({ noseStyle: 'sedang', noseScale: 0 });
  const nBig = renderSig({ noseStyle: 'sedang', noseScale: 1 });
  assert.notEqual(nSmall, nMed, 'noseScale -1 vs 0 wajib berbeda');
  assert.notEqual(nMed, nBig, 'noseScale 0 vs +1 wajib berbeda');

  // Pilihan bentuk mulut (tipis vs sedang vs penuh) TANPA riasan wajib menghasilkan kurva render berbeda nyata
  const mThin = renderSig({ mouthStyle: 'tipis', mouthScale: 0 });
  const mMed = renderSig({ mouthStyle: 'sedang', mouthScale: 0 });
  const mFull = renderSig({ mouthStyle: 'penuh', mouthScale: 0 });
  assert.notEqual(mThin, mMed, 'mouthStyle tipis vs sedang wajib berbeda');
  assert.notEqual(mMed, mFull, 'mouthStyle sedang vs penuh wajib berbeda');
  assert.notEqual(mThin, mFull, 'mouthStyle tipis vs penuh wajib berbeda');

  // Slider lebar mulut (-1 vs 0 vs +1) wajib menghasilkan kurva render berbeda nyata
  const mwSmall = renderSig({ mouthStyle: 'sedang', mouthScale: -1 });
  const mwMed = renderSig({ mouthStyle: 'sedang', mouthScale: 0 });
  const mwWide = renderSig({ mouthStyle: 'sedang', mouthScale: 1 });
  assert.notEqual(mwSmall, mwMed, 'mouthScale -1 vs 0 wajib berbeda');
  assert.notEqual(mwMed, mwWide, 'mouthScale 0 vs +1 wajib berbeda');
});

// Mesin Logika Avatar V2 (Murni / Zero-DOM)
// Menangani normalisasi skema & slider diskrit, Auto-Aging, ekspresi dinamis,
// aturan masking hijab/peci, randomizer variatif, pewarisan genetik, dan migrasi save lama.

import { SeededRNG } from './rng.js?v=v45';
import {
  AVATAR_SCHEMA_VERSION,
  FACE_SHAPES,
  EYE_STYLES,
  NOSE_STYLES,
  MOUTH_STYLES,
  HAIR_TEXTURES,
  HAIRCUTS,
  HEADWEARS,
  HIJAB_IDS,
  OUTFITS,
  EYEWEARS,
  FACIAL_HAIRS,
  EARRINGS,
  MAKEUPS,
  HAIR_COLOR_PRESETS,
  HEADWEAR_COLOR_PRESETS,
  OUTFIT_COLOR_PRESETS,
  LEGACY_SKIN_TO_TONE,
  LEGACY_HAIR_COLOR_TO_HEX,
  LEGACY_HAIR_STYLE_MAP,
  clampNum,
  normalizeHex,
  generateSkinPalette,
  generateHairPalette,
  generateHijabPalette,
  generateOutfitPalette
} from '../data/avatar-v2-data.js?v=v45';

const VALID_FACE_SHAPES = new Set(FACE_SHAPES.map((x) => x.id));
const VALID_EYE_STYLES = new Set(EYE_STYLES.map((x) => x.id));
const VALID_NOSE_STYLES = new Set(NOSE_STYLES.map((x) => x.id));
const VALID_MOUTH_STYLES = new Set(MOUTH_STYLES.map((x) => x.id));
const VALID_HAIR_TEXTURES = new Set(HAIR_TEXTURES.map((x) => x.id));
const VALID_HAIRCUTS = new Set(HAIRCUTS.map((x) => x.id));
const VALID_HEADWEARS = new Set(HEADWEARS.map((x) => x.id));
const VALID_OUTFITS = new Set(OUTFITS.map((x) => x.id));
const VALID_EYEWEARS = new Set(EYEWEARS.map((x) => x.id));
const VALID_FACIAL_HAIRS = new Set(FACIAL_HAIRS.map((x) => x.id));
const VALID_EARRINGS = new Set(EARRINGS.map((x) => x.id));
const VALID_MAKEUPS = new Set(MAKEUPS.map((x) => x.id));

const HAIRCUT_LEGACY_ALIASES = {
  belah_tengah: 'two_block',
  sisir_belakang: 'side_part',
  pixie: 'lurus_pendek',
  layer_bahu: 'bob_pendek'
};

const HAIRCUTS_BY_TEXTURE = {
  lurus: {
    L: ['lurus_pendek', 'two_block', 'french_crop', 'side_part', 'spiky', 'mullet', 'cepak'],
    P: ['lurus_panjang', 'bob_pendek', 'poni_depan', 'kuncir_kuda', 'cepol_atas', 'kepang_dua']
  },
  gelombang: {
    L: ['gondrong', 'wolf_cut', 'lurus_pendek', 'two_block', 'mullet'],
    P: ['gelombang', 'wolf_cut', 'bob_pendek', 'kuncir_kuda']
  },
  ikal: {
    L: ['ikal', 'two_block', 'cepak', 'lurus_pendek'],
    P: ['ikal', 'gelombang', 'cepol_atas']
  },
  kribo: {
    L: ['kribo', 'cepak', 'ikal'],
    P: ['kribo', 'ikal', 'cepol_atas']
  }
};

function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (Math.floor(Math.abs(input)) % 2147483647) || 1337;
  }
  const str = String(input || 'garis-hidup-avatar');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1337;
}

function resolveRng(seedOrRng) {
  if (seedOrRng && typeof seedOrRng.next === 'function') return seedOrRng;
  if (seedOrRng !== undefined && seedOrRng !== null) return new SeededRNG(hashSeed(seedOrRng));
  return new SeededRNG(Date.now() ^ Math.floor(Math.random() * 1e9));
}

function pickFrom(rng, arr) {
  return arr[Math.floor(rng.next() * arr.length) % arr.length];
}

function validId(val, set, fallback) {
  return set.has(val) ? val : fallback;
}

/**
 * Menormalkan input slider proporsi (baik integer -1..1, float -1..1, maupun
 * faktor skala misal 0.88..1.12 / 0.85..1.15) lalu mengunci (snap) ke {-1, 0, +1}.
 */
export function normalizeSliderValue(raw, opts = {}) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;

  const scaleMin = opts.scaleMin ?? null;
  const scaleMax = opts.scaleMax ?? null;
  const fromScale = Boolean(opts.fromScale);

  let normalized = n;
  if (scaleMin !== null && scaleMax !== null) {
    const span = (scaleMax - scaleMin) / 2;
    const isExplicitScaleFloat = fromScale || (n > 1.0 && n <= 1.5) || (n >= Math.min(0.8, scaleMin - 0.05) && n < 1.0);
    if (isExplicitScaleFloat && span > 0) {
      normalized = (n - 1.0) / span;
    }
  }

  const clamped = clampNum(normalized, -1, 1);
  if (clamped <= -0.33) return -1;
  if (clamped >= 0.33) return 1;
  return 0;
}

export function createDefaultAvatarConfig() {
  return {
    v: AVATAR_SCHEMA_VERSION,
    genes: {
      skinTone: 0.45,
      faceShape: 'oval',
      faceWidth: 0,
      eyeStyle: 'almond',
      eyeSize: 0,
      eyeGap: 0,
      browY: 0,
      browTilt: 0,
      noseStyle: 'sedang',
      noseScale: 0,
      mouthStyle: 'sedang',
      mouthScale: 0,
      hairColor: '#1C1B22',
      hairTexture: 'lurus',
      acneProne: 0.35
    },
    style: {
      haircut: 'lurus_pendek',
      headwear: 'none',
      headwearColor: '#1E2952',
      outfit: 'auto',
      outfitColor: '#F4EFE6',
      eyewear: 'none',
      facialHair: 'none',
      earrings: 'none',
      makeup: 'none'
    }
  };
}

export function normalizeAvatarConfig(input) {
  const def = createDefaultAvatarConfig();
  if (!input || typeof input !== 'object') return def;
  const srcGenes = input.genes && typeof input.genes === 'object' ? input.genes : {};
  const srcStyle = input.style && typeof input.style === 'object' ? input.style : {};

  return {
    v: AVATAR_SCHEMA_VERSION,
    genes: {
      skinTone: Math.round(clampNum(srcGenes.skinTone ?? def.genes.skinTone, 0, 1) * 1000) / 1000,
      faceShape: validId(srcGenes.faceShape, VALID_FACE_SHAPES, def.genes.faceShape),
      faceWidth: normalizeSliderValue(srcGenes.faceWidth ?? def.genes.faceWidth, { scaleMin: 0.88, scaleMax: 1.12 }),
      eyeStyle: validId(srcGenes.eyeStyle, VALID_EYE_STYLES, def.genes.eyeStyle),
      eyeSize: normalizeSliderValue(srcGenes.eyeSize ?? def.genes.eyeSize, { scaleMin: 0.85, scaleMax: 1.15 }),
      eyeGap: normalizeSliderValue(srcGenes.eyeGap ?? def.genes.eyeGap),
      browY: normalizeSliderValue(srcGenes.browY ?? def.genes.browY),
      browTilt: normalizeSliderValue(srcGenes.browTilt ?? def.genes.browTilt),
      noseStyle: validId(srcGenes.noseStyle, VALID_NOSE_STYLES, def.genes.noseStyle),
      noseScale: normalizeSliderValue(srcGenes.noseScale ?? def.genes.noseScale),
      mouthStyle: validId(srcGenes.mouthStyle, VALID_MOUTH_STYLES, def.genes.mouthStyle),
      mouthScale: normalizeSliderValue(srcGenes.mouthScale ?? def.genes.mouthScale),
      hairColor: normalizeHex(srcGenes.hairColor, def.genes.hairColor),
      hairTexture: validId(srcGenes.hairTexture, VALID_HAIR_TEXTURES, def.genes.hairTexture),
      acneProne: Math.round(clampNum(srcGenes.acneProne ?? def.genes.acneProne, 0, 1) * 1000) / 1000
    },
    style: {
      haircut: validId(HAIRCUT_LEGACY_ALIASES[srcStyle.haircut] || srcStyle.haircut, VALID_HAIRCUTS, def.style.haircut),
      headwear: validId(srcStyle.headwear, VALID_HEADWEARS, def.style.headwear),
      headwearColor: normalizeHex(srcStyle.headwearColor, def.style.headwearColor),
      outfit: validId(srcStyle.outfit, VALID_OUTFITS, def.style.outfit),
      outfitColor: normalizeHex(srcStyle.outfitColor, def.style.outfitColor),
      eyewear: validId(srcStyle.eyewear, VALID_EYEWEARS, def.style.eyewear),
      facialHair: validId(srcStyle.facialHair, VALID_FACIAL_HAIRS, def.style.facialHair),
      earrings: validId(srcStyle.earrings, VALID_EARRINGS, def.style.earrings),
      makeup: validId(srcStyle.makeup, VALID_MAKEUPS, def.style.makeup)
    }
  };
}

function resolveAutoOutfit(age, lifePhase, context) {
  if (lifePhase === 'bayi') return 'bayi';

  const eduStr = String(context.eduStage || context.eduLevel || '').toUpperCase();
  if (eduStr) {
    if (eduStr.includes('SD') || eduStr.includes('MI') || eduStr.includes('TK') || eduStr.includes('PAUD')) {
      return 'sd';
    }
    if (eduStr.includes('SMP') || eduStr.includes('MTS')) {
      return 'smp';
    }
    if (eduStr.includes('SMA') || eduStr.includes('SMK') || eduStr.includes('MA')) {
      return 'sma';
    }
    if (eduStr.includes('S1') || eduStr.includes('S2') || eduStr.includes('S3') || eduStr.includes('D3') || eduStr.includes('D4') || eduStr.includes('KULIAH')) {
      return 'kaus';
    }
    if (eduStr.includes('KEDINASAN')) {
      return 'kerja';
    }
  }

  if (lifePhase === 'anak') {
    return age >= 6 ? 'sd' : 'kaus';
  }
  if (lifePhase === 'remaja') {
    return age < 15 ? 'smp' : 'sma';
  }

  const track = String(context.careerTrack || context.jobCat || context.jobTitle || '').toLowerCase();
  if (context.isAsn || /(asn|pns|guru|dosen|pejabat|notaris|budaya)/.test(track)) {
    return 'batik';
  }
  if (context.isWorking || /(korporat|formal|kantor|manajer|direktur|dokter|medis|bank|staf|karyawan|teknik|it)/.test(track)) {
    return 'kerja';
  }
  if (lifePhase === 'lansia' || age >= 38) {
    return 'batik';
  }
  return 'kaus';
}

function resolveExpression(happiness) {
  const h = Number.isFinite(Number(happiness)) ? Number(happiness) : 70;
  if (h < 35) return 'murung';
  if (h < 65) return 'netral';
  if (h < 85) return 'senyum';
  return 'ceria';
}

function resolveLifePhase(age) {
  const a = Math.max(0, Number(age) || 0);
  if (a <= 2) return 'bayi';
  if (a <= 11) return 'anak';
  if (a <= 17) return 'remaja';
  if (a <= 50) return 'dewasa';
  return 'lansia';
}

/**
 * Menggabungkan avatarConfig V2 dengan konteks dinamis (usia, gender, happiness, pendidikan, profesi)
 * menjadi tampilan efektif siap render (pure function, zero DOM).
 */
export function resolveEffectiveAppearance(avatarConfig, context = {}) {
  const cfg = avatarConfig && avatarConfig.v === AVATAR_SCHEMA_VERSION
    ? normalizeAvatarConfig(avatarConfig)
    : migrateLegacyAvatar(avatarConfig, context);

  const age = Math.max(0, Number(context.age ?? 20) || 0);
  const gender = context.gender === 'P' ? 'P' : 'L';
  const happiness = Number.isFinite(Number(context.happiness)) ? Number(context.happiness) : 70;
  const lifePhase = resolveLifePhase(age);
  const expression = resolveExpression(happiness);

  // Proporsi wajah tersnap ke langkah piksel bulat (-1, 0, +1)
  const faceWidth = normalizeSliderValue(cfg.genes.faceWidth, { scaleMin: 0.88, scaleMax: 1.12 });
  const eyeSize = normalizeSliderValue(cfg.genes.eyeSize, { scaleMin: 0.85, scaleMax: 1.15 });
  const eyeGap = normalizeSliderValue(cfg.genes.eyeGap);
  const browY = normalizeSliderValue(cfg.genes.browY);
  const browTilt = normalizeSliderValue(cfg.genes.browTilt);
  const noseScale = normalizeSliderValue(cfg.genes.noseScale);
  const mouthScale = normalizeSliderValue(cfg.genes.mouthScale);

  // Auto-Aging: rambut uban bertahap 51-65 -> penuh 66+
  let grayingFactor = 0;
  let hairGrayingStage = 'normal';
  if (age >= 66) {
    grayingFactor = 1;
    hairGrayingStage = 'uban_penuh';
  } else if (age >= 51) {
    grayingFactor = clampNum(0.38 + ((age - 51) / 14) * 0.42, 0.38, 0.82);
    hairGrayingStage = 'uban_parsial';
  }

  // Overlay usia: jerawat remaja (13-17) & kerutan lansia (51+)
  const acneLevel = (age >= 13 && age <= 17 && cfg.genes.acneProne >= 0.45)
    ? (cfg.genes.acneProne >= 0.72 ? 2 : 1)
    : 0;
  const showAcne = acneLevel > 0;
  const wrinkleLevel = age >= 66 ? 2 : age >= 51 ? 1 : 0;
  const showWrinkles = wrinkleLevel > 0;

  // Penutup kepala & rambut sesuai fase usia
  let headwear = cfg.style.headwear;
  let haircut = cfg.style.haircut;
  let eyewear = cfg.style.eyewear;
  let facialHair = cfg.style.facialHair;
  let earrings = cfg.style.earrings;
  let makeup = cfg.style.makeup;

  if (lifePhase === 'bayi') {
    headwear = 'none';
    haircut = 'bayi_tipis';
    eyewear = 'none';
    facialHair = 'none';
    earrings = 'none';
    makeup = 'none';
  } else if (lifePhase === 'anak') {
    facialHair = 'none';
    makeup = 'none';
  } else if (lifePhase === 'remaja') {
    facialHair = 'none';
    if (gender === 'L') makeup = 'none';
  } else {
    // Dewasa & lansia
    if (gender !== 'L') facialHair = 'none';
  }

  // Aturan Masking Layer Wajib
  const isHijab = HIJAB_IDS.has(headwear);
  const isPeci = headwear === 'peci';
  const showOuterHair = !isHijab && haircut !== 'botak';
  const showFrontHair = showOuterHair;
  const hairMeta = HAIRCUTS.find((h) => h.id === haircut);
  const showBackHair = showOuterHair && Boolean(hairMeta?.hasBack);
  const trimTopHairForPeci = isPeci && showOuterHair;
  const showEarrings = !isHijab && earrings !== 'none';
  const showCiput = isHijab;

  // Pakaian efektif
  const outfit = cfg.style.outfit === 'auto'
    ? resolveAutoOutfit(age, lifePhase, context)
    : cfg.style.outfit;

  // Warna hijab sekolah otomatis cerah bila seragam sekolah & warna masih default dongker
  let effectiveHeadwearColor = cfg.style.headwearColor;
  if (isHijab && ['sd', 'smp', 'sma'].includes(outfit) && cfg.style.outfit === 'auto' && cfg.style.headwearColor === '#1E2952') {
    effectiveHeadwearColor = '#EAEFF7';
  } else if (isPeci && cfg.style.headwearColor === '#1E2952') {
    effectiveHeadwearColor = '#1A1D29';
  }

  // Warna pakaian kontekstual bila warna masih default (#F4EFE6); warna pilihan pemain selalu dihormati
  let effectiveOutfitColor = cfg.style.outfitColor;
  const isDefaultCream = String(cfg.style.outfitColor || '').toUpperCase() === '#F4EFE6';
  if (outfit === 'sd' || outfit === 'smp' || outfit === 'sma') {
    effectiveOutfitColor = '#F8FAFF';
  } else if (outfit === 'batik' && isDefaultCream) {
    effectiveOutfitColor = context.isAsn ? '#9E8558' : '#734729';
  } else if (cfg.style.outfit === 'auto' && isDefaultCream) {
    if (outfit === 'bayi') effectiveOutfitColor = '#F3DFB8';
    else if (outfit === 'kerja') effectiveOutfitColor = '#F4EFE6';
  }

  const skinPalette = generateSkinPalette(cfg.genes.skinTone);
  const hairPalette = generateHairPalette(cfg.genes.hairColor, grayingFactor);
  const hijabPalette = isHijab ? generateHijabPalette(effectiveHeadwearColor) : null;
  const headwearPalette = isHijab
    ? hijabPalette
    : generateOutfitPalette(effectiveHeadwearColor);
  const outfitPalette = generateOutfitPalette(effectiveOutfitColor);

  return {
    v: AVATAR_SCHEMA_VERSION,
    age,
    gender,
    happiness,
    lifePhase,
    expression,
    headProportion: lifePhase === 'bayi' ? 'baby' : lifePhase === 'anak' ? 'child' : 'standard',
    skinTone: cfg.genes.skinTone,
    faceShape: lifePhase === 'bayi' ? 'bulat' : cfg.genes.faceShape,
    faceWidth: lifePhase === 'bayi' ? 1 : faceWidth,
    eyeStyle: cfg.genes.eyeStyle,
    eyeSize,
    eyeGap,
    browY,
    browTilt,
    noseStyle: cfg.genes.noseStyle,
    noseScale,
    mouthStyle: cfg.genes.mouthStyle,
    mouthScale,
    hairColor: hairPalette.base,
    hairTexture: cfg.genes.hairTexture,
    hairGrayingStage,
    grayingFactor,
    acneProne: cfg.genes.acneProne,
    showAcne,
    acneLevel,
    showWrinkles,
    wrinkleLevel,
    haircut,
    headwear,
    headwearColor: effectiveHeadwearColor,
    isHijab,
    isPeci,
    showOuterHair,
    showFrontHair,
    showBackHair,
    trimTopHairForPeci,
    showCiput,
    outfit,
    outfitColor: effectiveOutfitColor,
    eyewear,
    facialHair,
    earrings: showEarrings ? earrings : 'none',
    showEarrings,
    makeup,
    showBlush: lifePhase === 'bayi' || lifePhase === 'anak' || makeup === 'natural',
    palettes: {
      skin: skinPalette,
      hair: hairPalette,
      hijab: hijabPalette,
      headwear: headwearPalette,
      outfit: outfitPalette
    }
  };
}

function chooseHaircutForStyle(rng, gender, age, hairTexture) {
  if (age <= 2) return 'lurus_pendek';
  const pool = HAIRCUTS_BY_TEXTURE[hairTexture]?.[gender] || HAIRCUTS_BY_TEXTURE.lurus[gender];
  if (gender === 'L' && age >= 46 && rng.next() < 0.14) return 'botak';
  return pickFrom(rng, pool);
}

function chooseHeadwearForStyle(rng, gender, age, religion) {
  if (age <= 2) return 'none';
  const isMuslim = religion === 'Islam' || (!religion && rng.next() < 0.65);
  if (gender === 'P' && isMuslim) {
    const hijabChance = age < 12 ? 0.22 : age < 18 ? 0.42 : 0.56;
    if (rng.next() < hijabChance) {
      return pickFrom(rng, ['hijab_segiempat', 'hijab_pashmina', 'hijab_bergo']);
    }
  }
  if (gender === 'L' && isMuslim && age >= 15) {
    const peciChance = age >= 50 ? 0.34 : 0.12;
    if (rng.next() < peciChance) return 'peci';
  }
  return 'none';
}

/**
 * Menghasilkan konfigurasi avatarConfig V2 acak yang natural, variatif, dan peka usia/gender/agama.
 */
export function generateRandomAvatar({ age = 0, gender = 'L', religion = null, seed = null } = {}) {
  const rng = resolveRng(seed);
  const g = gender === 'P' ? 'P' : 'L';
  const a = Math.max(0, Number(age) || 0);

  // Distribusi warna kulit Nusantara natural (mayoritas 0.15 - 0.85, tetap bisa ujung 0.05 - 0.98)
  const skinRoll = (rng.next() + rng.next()) / 2;
  const skinTone = Math.round(clampNum(0.05 + skinRoll * 0.92, 0, 1) * 1000) / 1000;

  const faceShape = pickFrom(rng, FACE_SHAPES).id;
  const eyeStyle = pickFrom(rng, EYE_STYLES).id;
  const noseStyle = pickFrom(rng, NOSE_STYLES).id;
  const mouthStyle = pickFrom(rng, MOUTH_STYLES).id;

  // Warna rambut dominan hitam/cokelat tua alami WNI, tetap beri peluang variasi
  const hairColorRoll = rng.next();
  const hairColor = hairColorRoll < 0.58
    ? '#1C1B22'
    : hairColorRoll < 0.82
      ? '#282220'
      : hairColorRoll < 0.94
        ? '#3E271E'
        : pickFrom(rng, HAIR_COLOR_PRESETS).hex;

  const texRoll = rng.next();
  const hairTexture = texRoll < 0.46 ? 'lurus' : texRoll < 0.72 ? 'gelombang' : texRoll < 0.9 ? 'ikal' : 'kribo';
  const acneProne = Math.round(clampNum(rng.next(), 0.05, 0.95) * 1000) / 1000;

  const sliderTri = () => {
    const r = rng.next();
    return r < 0.28 ? -1 : r > 0.72 ? 1 : 0;
  };

  const headwear = chooseHeadwearForStyle(rng, g, a, religion);
  const haircut = chooseHaircutForStyle(rng, g, a, hairTexture);
  const headwearColor = headwear === 'peci'
    ? '#1A1D29'
    : pickFrom(rng, HEADWEAR_COLOR_PRESETS.filter((p) => p.id !== 'hitam_peci')).hex;

  const eyewearChance = a < 6 ? 0 : a < 18 ? 0.14 : a >= 50 ? 0.42 : 0.24;
  const eyewear = rng.next() < eyewearChance
    ? pickFrom(rng, ['bulat', 'kotak', 'tipis'])
    : 'none';

  let facialHair = 'none';
  if (g === 'L' && a >= 20) {
    const fhChance = a >= 40 ? 0.42 : 0.24;
    if (rng.next() < fhChance) {
      facialHair = pickFrom(rng, ['kumis', 'jenggot_tipis', 'jenggot_penuh']);
    }
  }

  let earrings = 'none';
  if (g === 'P' && a >= 6 && !HIJAB_IDS.has(headwear) && rng.next() < 0.45) {
    earrings = pickFrom(rng, ['stud', 'bulat']);
  }

  let makeup = 'none';
  if (g === 'P' && a >= 18 && rng.next() < 0.42) {
    makeup = 'natural';
  }

  const outfitColor = pickFrom(rng, OUTFIT_COLOR_PRESETS).hex;

  return normalizeAvatarConfig({
    v: AVATAR_SCHEMA_VERSION,
    genes: {
      skinTone,
      faceShape,
      faceWidth: sliderTri(),
      eyeStyle,
      eyeSize: sliderTri(),
      eyeGap: sliderTri(),
      browY: sliderTri(),
      browTilt: sliderTri(),
      noseStyle,
      noseScale: sliderTri(),
      mouthStyle,
      mouthScale: sliderTri(),
      hairColor,
      hairTexture,
      acneProne
    },
    style: {
      haircut,
      headwear,
      headwearColor,
      outfit: 'auto',
      outfitColor,
      eyewear,
      facialHair,
      earrings,
      makeup
    }
  });
}

function blendNumericGene(rng, aVal, bVal, min, max, jitter) {
  const weight = 0.35 + rng.next() * 0.3; // 0.35..0.65 berbobot
  const base = aVal * weight + bVal * (1 - weight);
  const delta = (rng.next() * 2 - 1) * jitter;
  return clampNum(base + delta, min, max);
}

function inheritPresetGene(rng, aVal, bVal, allPresets, mutationChance = 0.08) {
  if (rng.next() < mutationChance) {
    return pickFrom(rng, allPresets);
  }
  return rng.next() < 0.5 ? aVal : bVal;
}

/**
 * Mewariskan genes dari kedua orang tua secara biologis (rata-rata berbobot + mutasi kecil ter-clamp),
 * dan membentuk style baru sesuai gender, usia, dan tekstur rambut anak (tidak mewariskan kumis/cepak mentah).
 */
export function inheritAvatar(ayahConfig, ibuConfig, { gender = 'L', age = 0, religion = null, seed = null } = {}) {
  const rng = resolveRng(seed);
  const g = gender === 'P' ? 'P' : 'L';
  const a = Math.max(0, Number(age) || 0);

  const dad = ayahConfig
    ? normalizeAvatarConfig(ayahConfig.v === AVATAR_SCHEMA_VERSION ? ayahConfig : migrateLegacyAvatar(ayahConfig, { gender: 'L', age: 30 }))
    : generateRandomAvatar({ age: 30, gender: 'L', religion, seed: Math.floor(rng.next() * 1e9) });
  const mom = ibuConfig
    ? normalizeAvatarConfig(ibuConfig.v === AVATAR_SCHEMA_VERSION ? ibuConfig : migrateLegacyAvatar(ibuConfig, { gender: 'P', age: 28 }))
    : generateRandomAvatar({ age: 28, gender: 'P', religion, seed: Math.floor(rng.next() * 1e9) });

  const dg = dad.genes;
  const mg = mom.genes;

  const skinTone = Math.round(blendNumericGene(rng, dg.skinTone, mg.skinTone, 0, 1, 0.08) * 1000) / 1000;
  const acneProne = Math.round(blendNumericGene(rng, dg.acneProne, mg.acneProne, 0.05, 0.95, 0.14) * 1000) / 1000;

  const inheritSlider = (v1, v2) => {
    const raw = blendNumericGene(rng, v1, v2, -1, 1, 0.45);
    return normalizeSliderValue(raw);
  };

  const faceShape = inheritPresetGene(rng, dg.faceShape, mg.faceShape, FACE_SHAPES.map((x) => x.id), 0.1);
  const eyeStyle = inheritPresetGene(rng, dg.eyeStyle, mg.eyeStyle, EYE_STYLES.map((x) => x.id), 0.1);
  const noseStyle = inheritPresetGene(rng, dg.noseStyle, mg.noseStyle, NOSE_STYLES.map((x) => x.id), 0.1);
  const mouthStyle = inheritPresetGene(rng, dg.mouthStyle, mg.mouthStyle, MOUTH_STYLES.map((x) => x.id), 0.1);
  const hairColor = inheritPresetGene(rng, dg.hairColor, mg.hairColor, HAIR_COLOR_PRESETS.slice(0, 4).map((x) => x.hex), 0.06);
  const hairTexture = inheritPresetGene(rng, dg.hairTexture, mg.hairTexture, HAIR_TEXTURES.map((x) => x.id), 0.08);

  // Style dibentuk baru sesuai gender, usia, dan hairTexture anak (tidak mewariskan kumis/cepak/hijab orang tua)
  const haircut = chooseHaircutForStyle(rng, g, a, hairTexture);
  const headwear = chooseHeadwearForStyle(rng, g, a, religion);
  const headwearColor = headwear === 'peci'
    ? '#1A1D29'
    : pickFrom(rng, HEADWEAR_COLOR_PRESETS.filter((p) => p.id !== 'hitam_peci')).hex;
  const outfitColor = pickFrom(rng, OUTFIT_COLOR_PRESETS).hex;
  const facialHair = (g === 'L' && a >= 20 && rng.next() < 0.22)
    ? pickFrom(rng, ['kumis', 'jenggot_tipis', 'jenggot_penuh'])
    : 'none';
  const earrings = (g === 'P' && a >= 6 && !HIJAB_IDS.has(headwear) && rng.next() < 0.35)
    ? pickFrom(rng, ['stud', 'bulat'])
    : 'none';
  const makeup = (g === 'P' && a >= 18 && rng.next() < 0.35) ? 'natural' : 'none';
  const eyewear = (a >= 10 && rng.next() < 0.14) ? pickFrom(rng, ['bulat', 'kotak', 'tipis']) : 'none';

  return normalizeAvatarConfig({
    v: AVATAR_SCHEMA_VERSION,
    genes: {
      skinTone,
      faceShape,
      faceWidth: inheritSlider(dg.faceWidth, mg.faceWidth),
      eyeStyle,
      eyeSize: inheritSlider(dg.eyeSize, mg.eyeSize),
      eyeGap: inheritSlider(dg.eyeGap, mg.eyeGap),
      browY: inheritSlider(dg.browY, mg.browY),
      browTilt: inheritSlider(dg.browTilt, mg.browTilt),
      noseStyle,
      noseScale: inheritSlider(dg.noseScale, mg.noseScale),
      mouthStyle,
      mouthScale: inheritSlider(dg.mouthScale, mg.mouthScale),
      hairColor,
      hairTexture,
      acneProne
    },
    style: {
      haircut,
      headwear,
      headwearColor,
      outfit: 'auto',
      outfitColor,
      eyewear,
      facialHair,
      earrings,
      makeup
    }
  });
}

/**
 * Menyesuaikan atribut gaya (facialHair, headwear, earrings, makeup) saat pemain mengganti jenis kelamin.
 */
export function sanitizeAvatarForGender(avatarConfig, gender = 'L') {
  const cfg = normalizeAvatarConfig(avatarConfig);
  const g = gender === 'P' ? 'P' : 'L';
  if (g === 'P') {
    cfg.style.facialHair = 'none';
    if (cfg.style.headwear === 'peci') cfg.style.headwear = 'none';
  } else {
    if (HIJAB_IDS.has(cfg.style.headwear)) cfg.style.headwear = 'none';
    cfg.style.makeup = 'none';
    cfg.style.earrings = 'none';
  }
  return normalizeAvatarConfig(cfg);
}

/**
 * Menghasilkan avatarConfig V2 orang tua (Ayah / Ibu) yang selaras secara biologis
 * dengan avatarConfig karakter pemain (skinTone & hairColor berada di rentang dekat,
 * sebagian fitur wajah diturunkan/selaras), sementara gaya tetap wajar untuk orang tua dewasa.
 */
export function generateParentAvatarFromChild(childConfig, { gender = 'L', age = 32, religion = null, seed = null } = {}) {
  const rng = resolveRng(seed);
  const g = gender === 'P' ? 'P' : 'L';
  const a = Math.max(20, Number(age) || 32);
  const child = normalizeAvatarConfig(childConfig);
  const cg = child.genes;
  const fresh = generateRandomAvatar({ age: a, gender: g, religion, seed: hashSeed(`${seed || 'parent'}_${g}_${a}`) });

  // Rentang skinTone orang tua berada di dekat anak (±0.13 ter-clamp 0..1)
  const skinShift = (rng.next() * 2 - 1) * 0.13;
  const skinTone = Math.round(clampNum(cg.skinTone + skinShift, 0, 1) * 1000) / 1000;

  // Warna rambut & tekstur sangat besar peluangnya serumpun
  const hairColor = rng.next() < 0.82 ? cg.hairColor : fresh.genes.hairColor;
  const hairTexture = rng.next() < 0.72 ? cg.hairTexture : fresh.genes.hairTexture;
  const faceShape = rng.next() < 0.58 ? cg.faceShape : fresh.genes.faceShape;
  const eyeStyle = rng.next() < 0.62 ? cg.eyeStyle : fresh.genes.eyeStyle;
  const noseStyle = rng.next() < 0.58 ? cg.noseStyle : fresh.genes.noseStyle;
  const mouthStyle = rng.next() < 0.58 ? cg.mouthStyle : fresh.genes.mouthStyle;

  const nearSlider = (cVal, fVal) => {
    const raw = rng.next() < 0.65 ? cVal : Math.round((cVal + fVal) / 2);
    return normalizeSliderValue(raw);
  };

  const haircut = chooseHaircutForStyle(rng, g, a, hairTexture);
  return normalizeAvatarConfig({
    v: AVATAR_SCHEMA_VERSION,
    genes: {
      skinTone,
      faceShape,
      faceWidth: nearSlider(cg.faceWidth, fresh.genes.faceWidth),
      eyeStyle,
      eyeSize: nearSlider(cg.eyeSize, fresh.genes.eyeSize),
      eyeGap: nearSlider(cg.eyeGap, fresh.genes.eyeGap),
      browY: nearSlider(cg.browY, fresh.genes.browY),
      browTilt: nearSlider(cg.browTilt, fresh.genes.browTilt),
      noseStyle,
      noseScale: nearSlider(cg.noseScale, fresh.genes.noseScale),
      mouthStyle,
      mouthScale: nearSlider(cg.mouthScale, fresh.genes.mouthScale),
      hairColor,
      hairTexture,
      acneProne: Math.round(clampNum(cg.acneProne + (rng.next() * 2 - 1) * 0.18, 0.05, 0.95) * 1000) / 1000
    },
    style: {
      ...fresh.style,
      haircut
    }
  });
}

/**
 * Mengonversi format avatar lama (atau objek parsial / V2 tak lengkap) menjadi avatarConfig V2 valid.
 */
export function migrateLegacyAvatar(legacyInput, context = {}) {
  const gender = context.gender === 'P' ? 'P' : 'L';
  const age = Math.max(0, Number(context.age ?? 20) || 0);
  const seedKey = context.seed ?? context.id ?? context.name ?? `${gender}_${age}_${legacyInput?.skin || ''}_${legacyInput?.hairStyle || ''}`;

  // Jika sudah v: 2, isi kekurangan secara aman tanpa menimpa field existing
  if (legacyInput && typeof legacyInput === 'object' && legacyInput.v === AVATAR_SCHEMA_VERSION) {
    const base = generateRandomAvatar({ age, gender, religion: context.religion || null, seed: seedKey });
    return normalizeAvatarConfig({
      v: AVATAR_SCHEMA_VERSION,
      genes: { ...base.genes, ...(legacyInput.genes || {}) },
      style: { ...base.style, ...(legacyInput.style || {}) }
    });
  }

  const base = generateRandomAvatar({ age, gender, religion: context.religion || null, seed: seedKey });
  if (!legacyInput || typeof legacyInput !== 'object') {
    return base;
  }

  const genes = { ...base.genes };
  const style = { ...base.style };

  // Kulit: string id lama ('terang'..'gelap') atau indeks angka (0..5) atau float (0..1)
  if (typeof legacyInput.skin === 'string' && legacyInput.skin in LEGACY_SKIN_TO_TONE) {
    genes.skinTone = LEGACY_SKIN_TO_TONE[legacyInput.skin];
  } else if (typeof legacyInput.skin === 'number' && Number.isFinite(legacyInput.skin)) {
    genes.skinTone = legacyInput.skin > 1
      ? clampNum(legacyInput.skin / 5, 0, 1)
      : clampNum(legacyInput.skin, 0, 1);
  } else if (typeof legacyInput.skinTone === 'number') {
    genes.skinTone = clampNum(legacyInput.skinTone, 0, 1);
  }

  // Warna rambut: string id lama ('hitam'..'abu') atau hex atau indeks angka
  if (typeof legacyInput.hairColor === 'string') {
    if (legacyInput.hairColor.startsWith('#')) {
      genes.hairColor = normalizeHex(legacyInput.hairColor, genes.hairColor);
    } else if (legacyInput.hairColor in LEGACY_HAIR_COLOR_TO_HEX) {
      genes.hairColor = LEGACY_HAIR_COLOR_TO_HEX[legacyInput.hairColor];
    }
  } else if (typeof legacyInput.hairColor === 'number' && Number.isFinite(legacyInput.hairColor)) {
    const idx = clampNum(Math.round(legacyInput.hairColor), 0, HAIR_COLOR_PRESETS.length - 1);
    genes.hairColor = HAIR_COLOR_PRESETS[idx].hex;
  }

  // Gaya rambut lama
  if (typeof legacyInput.hairStyle === 'string') {
    if (legacyInput.hairStyle in LEGACY_HAIR_STYLE_MAP) {
      const mapped = LEGACY_HAIR_STYLE_MAP[legacyInput.hairStyle];
      style.haircut = mapped.haircut;
      genes.hairTexture = mapped.texture;
    } else if (VALID_HAIRCUTS.has(legacyInput.hairStyle)) {
      style.haircut = legacyInput.hairStyle;
    }
  }

  // Penutup kepala lama
  if (typeof legacyInput.headgear === 'string') {
    if (legacyInput.headgear === 'hijab') {
      style.headwear = 'hijab_segiempat';
    } else if (legacyInput.headgear === 'peci') {
      style.headwear = 'peci';
      style.headwearColor = '#1A1D29';
    } else if (VALID_HEADWEARS.has(legacyInput.headgear)) {
      style.headwear = legacyInput.headgear;
    } else {
      style.headwear = 'none';
    }
  }

  // Kacamata lama
  if (legacyInput.glasses === true) {
    style.eyewear = 'bulat';
  } else if (legacyInput.glasses === false) {
    style.eyewear = 'none';
  }

  // Kumis / jenggot lama
  if (legacyInput.facialHair === true) {
    style.facialHair = gender === 'L' ? 'kumis' : 'none';
  } else if (typeof legacyInput.facialHair === 'string' && VALID_FACIAL_HAIRS.has(legacyInput.facialHair)) {
    style.facialHair = legacyInput.facialHair;
  } else if (legacyInput.facialHair === false) {
    style.facialHair = 'none';
  }

  return normalizeAvatarConfig({ v: AVATAR_SCHEMA_VERSION, genes, style });
}

/**
 * Membuat objek avatar legacy yang tersinkronisasi dari avatarConfig V2
 * agar kode lama yang membaca `char.avatar.skin` / `hairColor` / `headgear` tetap akurat.
 */
export function avatarConfigToLegacy(avatarConfig) {
  const cfg = normalizeAvatarConfig(avatarConfig);
  const t = cfg.genes.skinTone;
  const skin = t < 0.17 ? 'terang'
    : t < 0.37 ? 'kuning'
      : t < 0.57 ? 'sawo_muda'
        : t < 0.75 ? 'sawo_matang'
          : t < 0.91 ? 'cokelat'
            : 'gelap';

  const hc = cfg.genes.hairColor.toUpperCase();
  const hairColor = hc === '#3E271E' ? 'cokelat_tua'
    : hc === '#68422B' ? 'cokelat'
      : hc === '#B88940' ? 'pirang'
        : hc === '#7D2C32' ? 'merah'
          : 'hitam';

  const hairStyle = cfg.style.haircut === 'cepak' ? 'cepak'
    : (cfg.style.haircut === 'lurus_panjang' || cfg.style.haircut === 'gelombang' || cfg.style.haircut === 'gondrong' || cfg.style.haircut === 'poni_depan' || cfg.style.haircut === 'kepang_dua') ? 'panjang'
      : cfg.style.haircut === 'ikal' ? 'ikal'
        : cfg.style.haircut === 'kribo' ? 'keriting'
          : 'lurus';

  const headgear = HIJAB_IDS.has(cfg.style.headwear) ? 'hijab'
    : cfg.style.headwear === 'peci' ? 'peci'
      : 'none';

  return {
    skin,
    hairColor,
    hairStyle,
    headgear,
    glasses: cfg.style.eyewear !== 'none',
    facialHair: cfg.style.facialHair !== 'none',
    mole: false
  };
}

/**
 * Kunci serialisasi deterministik untuk LRU render cache berdasarkan tampilan efektif + ukuran + latar.
 */
export function buildAppearanceCacheKey(effective, renderOpts = {}) {
  const bg = renderOpts.transparent ? 'tr' : (renderOpts.bgColor || 'def');
  const size = Number(renderOpts.size) || 256;
  return [
    effective.v,
    size,
    bg,
    effective.gender,
    effective.lifePhase,
    effective.expression,
    effective.headProportion,
    effective.faceShape,
    effective.faceWidth,
    effective.eyeStyle,
    effective.eyeSize,
    effective.eyeGap,
    effective.browY,
    effective.browTilt,
    effective.noseStyle,
    effective.noseScale,
    effective.mouthStyle,
    effective.mouthScale,
    effective.palettes.skin.base,
    effective.palettes.hair.base,
    effective.hairGrayingStage,
    effective.showBlush ? 1 : 0,
    effective.haircut,
    effective.headwear,
    effective.headwearColor,
    effective.outfit,
    effective.outfitColor,
    effective.eyewear,
    effective.facialHair,
    effective.earrings,
    effective.makeup,
    effective.acneLevel,
    effective.wrinkleLevel
  ].join('|');
}

// Data & Generator Palet 4-Tone Nusantara untuk Mesin Avatar Kartun Vektor V2
// Bebas ketergantungan DOM agar dapat dijalankan dan diuji langsung di Node.js.

export const AVATAR_SCHEMA_VERSION = 2;
export const AVATAR_GRID_SIZE = 256;

export const FACE_SHAPES = [
  { id: 'oval', label: 'Oval' },
  { id: 'bulat', label: 'Bulat' },
  { id: 'kotak', label: 'Kotak' },
  { id: 'tirus', label: 'Tirus' }
];

export const EYE_STYLES = [
  { id: 'sipit', label: 'Sipit' },
  { id: 'almond', label: 'Almond' },
  { id: 'normal', label: 'Normal' },
  { id: 'bulat', label: 'Bulat' }
];

export const NOSE_STYLES = [
  { id: 'kecil', label: 'Kecil' },
  { id: 'sedang', label: 'Sedang' },
  { id: 'mancung', label: 'Mancung' },
  { id: 'lebar', label: 'Lebar' }
];

export const MOUTH_STYLES = [
  { id: 'tipis', label: 'Tipis' },
  { id: 'sedang', label: 'Sedang' },
  { id: 'penuh', label: 'Penuh' }
];

export const HAIR_TEXTURES = [
  { id: 'lurus', label: 'Lurus' },
  { id: 'gelombang', label: 'Bergelombang' },
  { id: 'ikal', label: 'Ikal' },
  { id: 'kribo', label: 'Kribo' }
];

export const HAIRCUTS = [
  { id: 'lurus_pendek', label: 'Comma Hair', texture: 'lurus', hasBack: false },
  { id: 'cepak', label: 'Buzz Cut', texture: 'lurus', hasBack: false },
  { id: 'french_crop', label: 'French Crop', texture: 'lurus', hasBack: false },
  { id: 'two_block', label: 'Two Block', texture: 'lurus', hasBack: false },
  { id: 'side_part', label: 'Side Part', texture: 'lurus', hasBack: false },
  { id: 'ikal', label: 'Ikal Mengembang', texture: 'ikal', hasBack: true },
  { id: 'spiky', label: 'Spiky Jabrik', texture: 'lurus', hasBack: false },
  { id: 'mullet', label: 'Mullet Skena', texture: 'lurus', hasBack: true },
  { id: 'gondrong', label: 'Gondrong', texture: 'gelombang', hasBack: true },
  { id: 'bob_pendek', label: 'Bob Pendek', texture: 'lurus', hasBack: true },
  { id: 'kuncir_kuda', label: 'Kuncir Kuda', texture: 'lurus', hasBack: true },
  { id: 'lurus_panjang', label: 'Lurus Panjang', texture: 'lurus', hasBack: true },
  { id: 'gelombang', label: 'Ikal Bergelombang', texture: 'gelombang', hasBack: true },
  { id: 'kepang_dua', label: 'Kepang Dua', texture: 'lurus', hasBack: true },
  { id: 'cepol_atas', label: 'Cepol Atas', texture: 'lurus', hasBack: true },
  { id: 'poni_depan', label: 'Poni Depan', texture: 'lurus', hasBack: true },
  { id: 'wolf_cut', label: 'Wolf Cut', texture: 'gelombang', hasBack: true },
  { id: 'kribo', label: 'Kribo Natural', texture: 'kribo', hasBack: true },
  { id: 'botak', label: 'Plontos', texture: 'lurus', hasBack: false }
];

export const HEADWEARS = [
  { id: 'none', label: 'Tanpa Penutup', isHijab: false },
  { id: 'peci', label: 'Peci', isHijab: false },
  { id: 'hijab_segiempat', label: 'Hijab Segi Empat', isHijab: true },
  { id: 'hijab_pashmina', label: 'Hijab Pashmina', isHijab: true },
  { id: 'hijab_bergo', label: 'Hijab Bergo', isHijab: true }
];

export const HIJAB_IDS = new Set(['hijab_segiempat', 'hijab_pashmina', 'hijab_bergo']);

export const OUTFITS = [
  { id: 'auto', label: 'Otomatis' },
  { id: 'bayi', label: 'Baju Bayi' },
  { id: 'sd', label: 'Seragam SD' },
  { id: 'smp', label: 'Seragam SMP' },
  { id: 'sma', label: 'Seragam SMA' },
  { id: 'kaus', label: 'Kaus Kasual' },
  { id: 'batik', label: 'Batik Nusantara' },
  { id: 'kerja', label: 'Kemeja Kerja' }
];

export const EYEWEARS = [
  { id: 'none', label: 'Tanpa Kacamata' },
  { id: 'bulat', label: 'Kacamata Bulat' },
  { id: 'kotak', label: 'Kacamata Kotak' },
  { id: 'tipis', label: 'Kacamata Tipis' }
];

export const FACIAL_HAIRS = [
  { id: 'none', label: 'Bersih' },
  { id: 'kumis', label: 'Kumis' },
  { id: 'jenggot_tipis', label: 'Jenggot Tipis' },
  { id: 'jenggot_penuh', label: 'Jenggot Penuh' }
];

export const EARRINGS = [
  { id: 'none', label: 'Tanpa Anting' },
  { id: 'stud', label: 'Anting Tindik' },
  { id: 'bulat', label: 'Anting Bulat' }
];

export const MAKEUPS = [
  { id: 'none', label: 'Tanpa Riasan' },
  { id: 'natural', label: 'Riasan Natural' }
];

export const HAIR_COLOR_PRESETS = [
  { id: 'hitam_pekat', label: 'Hitam Pekat', hex: '#1C1B22' },
  { id: 'hitam_hangat', label: 'Hitam Hangat', hex: '#282220' },
  { id: 'cokelat_tua', label: 'Cokelat Tua', hex: '#3E271E' },
  { id: 'cokelat_hangat', label: 'Cokelat Hangat', hex: '#68422B' },
  { id: 'cokelat_karamel', label: 'Cokelat Karamel', hex: '#8B5A36' },
  { id: 'pirang_madu', label: 'Pirang Madu', hex: '#B88940' },
  { id: 'merah_marun', label: 'Merah Marun', hex: '#7D2C32' },
  { id: 'abu_ash', label: 'Abu Ash', hex: '#7A818E' }
];

export const HEADWEAR_COLOR_PRESETS = [
  { id: 'dongker', label: 'Biru Dongker', hex: '#1E2952' },
  { id: 'hitam_peci', label: 'Hitam Klasik', hex: '#1A1D29' },
  { id: 'marun', label: 'Merah Marun', hex: '#7E2A38' },
  { id: 'zaitun', label: 'Hijau Zaitun', hex: '#3D6354' },
  { id: 'moka', label: 'Cokelat Moka', hex: '#7A5441' },
  { id: 'abu_sejuk', label: 'Abu Sejuk', hex: '#5D6B82' },
  { id: 'krem', label: 'Krem Lembut', hex: '#D8C7B0' },
  { id: 'putih_sekolah', label: 'Putih Bersih', hex: '#EAEFF7' }
];

export const OUTFIT_COLOR_PRESETS = [
  { id: 'krem', label: 'Krem Gading', hex: '#F4EFE6' },
  { id: 'biru_laut', label: 'Biru Laut', hex: '#2E6295' },
  { id: 'hijau_daun', label: 'Hijau Daun', hex: '#2D7D5B' },
  { id: 'terakota', label: 'Terakota', hex: '#B8533E' },
  { id: 'batik_sogan', label: 'Batik Sogan', hex: '#734729' },
  { id: 'dongker_jas', label: 'Dongker Formal', hex: '#23325B' },
  { id: 'kuning_cerah', label: 'Kuning Hangat', hex: '#E5B942' },
  { id: 'khaki_asn', label: 'Khaki Dinas', hex: '#9E8558' }
];

// Titik interpolasi kulit Nusantara kontinu (0.0 putih cerah -> 1.0 cokelat tua)
export const NUSANTARA_SKIN_STOPS = [
  { t: 0.0, hex: '#F6DEC9' },  // Putih cerah hangat
  { t: 0.25, hex: '#EBC3A2' }, // Kuning langsat natural
  { t: 0.5, hex: '#D6A17B' },  // Sawo matang cerah
  { t: 0.75, hex: '#A9734E' }, // Sawo matang gelap
  { t: 1.0, hex: '#73482E' }   // Cokelat tua hangat
];

// Peta migrasi warna kulit lama -> skinTone kontinu (0.0 - 1.0)
export const LEGACY_SKIN_TO_TONE = {
  terang: 0.08,
  kuning: 0.26,
  sawo_muda: 0.48,
  sawo_matang: 0.66,
  cokelat: 0.84,
  gelap: 0.98
};

export const LEGACY_HAIR_COLOR_TO_HEX = {
  hitam: '#1C1B22',
  cokelat_tua: '#3E271E',
  cokelat: '#68422B',
  pirang: '#B88940',
  merah: '#7D2C32',
  abu: '#9AA4B4'
};

export const LEGACY_HAIR_STYLE_MAP = {
  cepak: { haircut: 'cepak', texture: 'lurus' },
  lurus: { haircut: 'lurus_pendek', texture: 'lurus' },
  panjang: { haircut: 'lurus_panjang', texture: 'lurus' },
  ikal: { haircut: 'ikal', texture: 'ikal' },
  keriting: { haircut: 'kribo', texture: 'kribo' },
  sanggul: { haircut: 'gelombang', texture: 'gelombang' }
};

export function clampNum(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function hexToRgb(hex) {
  const clean = String(hex || '#808080').trim().replace(/^#/, '');
  let full = clean;
  if (full.length === 3) {
    full = full.split('').map((ch) => ch + ch).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 128, g: 128, b: 128 };
  }
  const int = parseInt(full, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255
  };
}

export function rgbToHex(r, g, b) {
  const toByte = (n) => clampNum(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function normalizeHex(hex, fallback = '#1C1B22') {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const exp = clean.split('').map((ch) => ch + ch).join('');
    return `#${exp.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  return fallback;
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      case bn: h = ((rn - gn) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s, l };
}

export function hslToRgb(h, s, l) {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = clampNum(s, 0, 1);
  const ln = clampNum(l, 0, 1);
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255)
  };
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function mixHex(hexA, hexB, t) {
  const f = clampNum(t, 0, 1);
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * f,
    a.g + (b.g - a.g) * f,
    a.b + (b.b - a.b) * f
  );
}

/**
 * Interpolasi warna kulit Nusantara kontinu dari skinTone (0.0 .. 1.0).
 */
export function interpolateSkinColor(skinTone = 0.45) {
  const t = clampNum(skinTone, 0, 1);
  for (let i = 0; i < NUSANTARA_SKIN_STOPS.length - 1; i++) {
    const a = NUSANTARA_SKIN_STOPS[i];
    const b = NUSANTARA_SKIN_STOPS[i + 1];
    if (t >= a.t && t <= b.t) {
      const localT = (t - a.t) / (b.t - a.t || 1);
      return mixHex(a.hex, b.hex, localT);
    }
  }
  return NUSANTARA_SKIN_STOPS[NUSANTARA_SKIN_STOPS.length - 1].hex;
}

/**
 * Generator palet 4-tone pixel art dengan hue-shifting halus:
 * { highlight, base, shadow, outline } dengan jaminan kontras monoton:
 * luminance(highlight) > luminance(base) > luminance(shadow) > luminance(outline).
 */
export function generatePaletteRamp(baseColor, opts = {}) {
  const baseHex = normalizeHex(baseColor, '#D59C6C');
  const { r, g, b } = hexToRgb(baseHex);
  const hsl = rgbToHsl(r, g, b);

  // Cegah warna ekstrem mentok 1.0 atau 0.0 agar 4 level tetap punya kontras nyata
  const safeBaseL = clampNum(hsl.l, 0.11, 0.92);
  const effectiveBaseRgb = safeBaseL === hsl.l ? { r, g, b } : hslToRgb(hsl.h, hsl.s, safeBaseL);
  const base = rgbToHex(effectiveBaseRgb.r, effectiveBaseRgb.g, effectiveBaseRgb.b);

  const warmShift = opts.warmShift ?? 6;
  const coolShift = opts.coolShift ?? -8;

  const hiL = clampNum(safeBaseL + Math.max(0.07, (1 - safeBaseL) * 0.34), safeBaseL + 0.05, 0.99);
  const hiS = clampNum(hsl.s * 0.88, 0, 1);
  const hiRgb = hslToRgb(hsl.h + warmShift, hiS, hiL);
  let highlight = rgbToHex(hiRgb.r, hiRgb.g, hiRgb.b);

  const shL = clampNum(safeBaseL - Math.max(0.055, safeBaseL * 0.24), 0.05, safeBaseL - 0.04);
  const shS = clampNum(hsl.s * 1.12 + 0.04, 0, 0.95);
  const shRgb = hslToRgb(hsl.h + coolShift, shS, shL);
  let shadow = rgbToHex(shRgb.r, shRgb.g, shRgb.b);

  const outL = clampNum(shL - Math.max(0.04, shL * 0.48), 0.02, shL - 0.025);
  const outS = clampNum(hsl.s * 1.05 + 0.06, 0, 0.92);
  const outRgb = hslToRgb(hsl.h + coolShift * 1.5, outS, outL);
  let outline = rgbToHex(outRgb.r, outRgb.g, outRgb.b);

  // Guard akhir untuk memastikan urutan luminance ketat
  if (getRelativeLuminance(highlight) <= getRelativeLuminance(base)) {
    highlight = mixHex(base, '#FFFFFF', 0.38);
  }
  if (getRelativeLuminance(shadow) >= getRelativeLuminance(base)) {
    shadow = mixHex(base, '#121626', 0.32);
  }
  if (getRelativeLuminance(outline) >= getRelativeLuminance(shadow)) {
    outline = mixHex(shadow, '#0B0E1A', 0.55);
  }

  return { highlight, base, shadow, outline };
}

export function generateSkinPalette(skinTone = 0.45) {
  const baseHex = interpolateSkinColor(skinTone);
  const { r, g, b } = hexToRgb(baseHex);
  const hsl = rgbToHsl(r, g, b);

  // Shading lembut bergaya ilustrasi pixel editorial (tidak oranye menyala)
  const hiRgb = hslToRgb(hsl.h + 3, clampNum(hsl.s * 0.78, 0, 1), clampNum(hsl.l + 0.065, hsl.l + 0.03, 0.97));
  let highlight = rgbToHex(hiRgb.r, hiRgb.g, hiRgb.b);

  const shRgb = hslToRgb(hsl.h - 4, clampNum(hsl.s * 0.92, 0.14, 0.58), clampNum(hsl.l - 0.105, 0.12, hsl.l - 0.06));
  let shadow = rgbToHex(shRgb.r, shRgb.g, shRgb.b);

  const deepRgb = hslToRgb(hsl.h - 7, clampNum(hsl.s * 0.85, 0.12, 0.52), clampNum(hsl.l - 0.20, 0.08, hsl.l - 0.12));
  const deepShadow = rgbToHex(deepRgb.r, deepRgb.g, deepRgb.b);

  const outRgb = hslToRgb(hsl.h - 8, clampNum(hsl.s * 0.65, 0.08, 0.40), clampNum(hsl.l - 0.34, 0.05, hsl.l - 0.20));
  let outline = rgbToHex(outRgb.r, outRgb.g, outRgb.b);

  if (getRelativeLuminance(highlight) <= getRelativeLuminance(baseHex)) {
    highlight = mixHex(baseHex, '#FFF7F0', 0.28);
  }
  if (getRelativeLuminance(shadow) >= getRelativeLuminance(baseHex)) {
    shadow = mixHex(baseHex, '#8E5B45', 0.28);
  }
  if (getRelativeLuminance(outline) >= getRelativeLuminance(shadow)) {
    outline = mixHex(shadow, '#2D1C17', 0.48);
  }

  const blush = mixHex(baseHex, '#DF8085', 0.24);
  const lipBase = mixHex(shadow, '#B56B62', 0.46);
  const lipShade = mixHex(lipBase, '#6E3C38', 0.38);
  return { highlight, base: baseHex, shadow, deepShadow, outline, blush, lipBase, lipShade };
}

export function generateHairPalette(hairHex = '#1C1B22', grayingFactor = 0) {
  const f = clampNum(grayingFactor, 0, 1);
  const baseSource = normalizeHex(hairHex, '#1C1B22');
  const agedHex = f <= 0
    ? baseSource
    : f < 0.7
      ? mixHex(baseSource, '#A4AEBC', f / 0.7 * 0.78)
      : mixHex('#B4BECB', '#DCE2EC', (f - 0.7) / 0.3);

  const { r, g, b } = hexToRgb(agedHex);
  const hsl = rgbToHsl(r, g, b);
  const safeBaseL = clampNum(hsl.l, 0.13, 0.88);
  const baseRgb = safeBaseL === hsl.l ? { r, g, b } : hslToRgb(hsl.h, hsl.s, safeBaseL);
  const base = rgbToHex(baseRgb.r, baseRgb.g, baseRgb.b);

  // Kilau rambut halus (tidak belang abu-abu terang pada rambut hitam)
  const hiL = clampNum(safeBaseL + Math.max(0.06, (1 - safeBaseL) * 0.14), safeBaseL + 0.05, 0.96);
  const hiRgb = hslToRgb(hsl.h - 2, clampNum(hsl.s * 0.85, 0, 1), hiL);
  let highlight = rgbToHex(hiRgb.r, hiRgb.g, hiRgb.b);

  const shL = clampNum(safeBaseL - Math.max(0.045, safeBaseL * 0.28), 0.06, safeBaseL - 0.035);
  const shRgb = hslToRgb(hsl.h - 4, clampNum(hsl.s * 1.05, 0, 0.9), shL);
  let shadow = rgbToHex(shRgb.r, shRgb.g, shRgb.b);

  const outL = clampNum(shL - Math.max(0.03, shL * 0.45), 0.02, shL - 0.02);
  const outRgb = hslToRgb(hsl.h - 6, clampNum(hsl.s * 0.9, 0, 0.85), outL);
  let outline = rgbToHex(outRgb.r, outRgb.g, outRgb.b);

  if (getRelativeLuminance(highlight) <= getRelativeLuminance(base)) {
    highlight = mixHex(base, '#FFFFFF', 0.16);
  }
  if (getRelativeLuminance(shadow) >= getRelativeLuminance(base)) {
    shadow = mixHex(base, '#121318', 0.34);
  }
  if (getRelativeLuminance(outline) >= getRelativeLuminance(shadow)) {
    outline = mixHex(shadow, '#0C0D12', 0.55);
  }

  return { highlight, base, shadow, outline };
}

export function generateHijabPalette(headwearHex = '#1E2952') {
  const ramp = generatePaletteRamp(normalizeHex(headwearHex, '#1E2952'), { warmShift: 4, coolShift: -6 });
  // Warna ciput (inner) diturunkan lebih gelap dari kain utama agar kontras rapi
  const inner = mixHex(ramp.shadow, ramp.outline, 0.45);
  const innerShadow = mixHex(ramp.outline, '#0C1020', 0.35);
  return { ...ramp, inner, innerShadow };
}

export function generateOutfitPalette(outfitHex = '#F4EFE6') {
  const baseHex = normalizeHex(outfitHex, '#F4EFE6');
  const ramp = generatePaletteRamp(baseHex, { warmShift: 3, coolShift: -5 });
  // Lipatan kain halus untuk kemeja cerah (seperti kemeja krem/putih editorial)
  const fold = mixHex(ramp.base, ramp.shadow, 0.65);
  return { ...ramp, fold };
}

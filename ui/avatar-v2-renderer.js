// Mesin Renderer Avatar Kartun Vektor V2 (256x256 Bold-Outline Illustration)
// Menggambar 11 layer vektor halus dengan garis tinta tegas (clean bold-outline cartoon),
// latar belakang Polaroid netral, pewarnaan 4-tone Nusantara, dan LRU cache ringan.

import { AVATAR_GRID_SIZE } from '../data/avatar-v2-data.js?v=v45';
import { resolveEffectiveAppearance, buildAppearanceCacheKey } from '../engine/avatar-v2-engine.js?v=v45';

const MAX_CACHE_ENTRIES = 160;
const canvasCache = new Map();
const dataUrlCache = new Map();
let cacheHits = 0;
let cacheMisses = 0;

// Garis tinta utama khas ilustrasi kartun modern (tegas, bulat, seragam)
const INK = '#141418';
const STROKE_MAIN = 5.5;
const STROKE_MED = 4.0;
const STROKE_FINE = 3.0;
const POLAROID_BG_TOP = '#F8F7F2';
const POLAROID_BG_BOT = '#EFECE4';

function lruGet(cache, key) {
  if (!cache.has(key)) return null;
  const val = cache.get(key);
  cache.delete(key);
  cache.set(key, val);
  return val;
}

function lruSet(cache, key, val) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, val);
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

export function clearAvatarRenderCache() {
  canvasCache.clear();
  dataUrlCache.clear();
  cacheHits = 0;
  cacheMisses = 0;
}

export function getAvatarCacheStats() {
  return {
    canvasEntries: canvasCache.size,
    dataUrlEntries: dataUrlCache.size,
    hits: cacheHits,
    misses: cacheMisses,
    maxEntries: MAX_CACHE_ENTRIES
  };
}

function setStrokeStyle(g, width = STROKE_MAIN, color = INK) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
}

function fillAndStroke(g, fillColor, strokeWidth = STROKE_MAIN, strokeColor = INK) {
  if (fillColor) {
    g.fillStyle = fillColor;
    g.fill();
  }
  if (strokeWidth > 0 && strokeColor) {
    setStrokeStyle(g, strokeWidth, strokeColor);
    g.stroke();
  }
}

function drawRoundedRectPath(g, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + rad, y);
  g.lineTo(x + w - rad, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rad);
  g.lineTo(x + w, y + h - rad);
  g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  g.lineTo(x + rad, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rad);
  g.lineTo(x, y + rad);
  g.quadraticCurveTo(x, y, x + rad, y);
  g.closePath();
}

function buildHeadGeometry(effective) {
  const cx = 128;
  const isBaby = effective.headProportion === 'baby';
  const isChild = effective.headProportion === 'child';
  const fw = Number(effective.faceWidth) || 0; // -1, 0, +1
  const shape = effective.faceShape || 'oval';

  let halfW = 54 + fw * 5.0;
  let jawHalfW = 46 + fw * 4.5;
  let topY = 50;
  let chinY = 166;
  let cheekY = 128;

  if (shape === 'bulat') {
    halfW += 4;
    jawHalfW += 4;
    chinY = 164;
  } else if (shape === 'kotak') {
    halfW += 1.5;
    jawHalfW += 6;
    chinY = 166;
  } else if (shape === 'tirus') {
    halfW -= 2.5;
    jawHalfW -= 6;
    chinY = 168;
  }

  if (isBaby) {
    halfW += 5;
    jawHalfW += 6;
    topY = 58;
    chinY = 164;
    cheekY = 130;
  } else if (isChild) {
    halfW += 2;
    jawHalfW += 2;
    topY = 54;
    chinY = 165;
  }

  const eyeY = isBaby ? 118 : 114;
  const earY = eyeY + 14;
  const shoulderTop = isBaby ? 182 : 178;
  const neckHalfW = isBaby ? 14 : (effective.gender === 'P' ? 15.5 : 17.5);
  const bodyHalfW = isBaby ? 58 : isChild ? 74 : (effective.gender === 'P' ? 80 : 86);

  return {
    cx,
    halfW,
    jawHalfW,
    topY,
    chinY,
    cheekY,
    eyeY,
    earY,
    shoulderTop,
    neckHalfW,
    bodyHalfW,
    isBaby,
    isChild,
    shape
  };
}

function traceHeadPath(g, head) {
  const { cx, halfW, jawHalfW, topY, chinY, cheekY, shape } = head;
  const templeY = topY + 34;
  const jawY = chinY - 18;
  const chinFlat = shape === 'kotak' ? 18 : shape === 'tirus' ? 9 : 13;

  g.beginPath();
  // Mulai puncak kepala
  g.moveTo(cx, topY);
  // Sisi kanan dahi -> pelipis -> pipi
  g.bezierCurveTo(cx + halfW * 0.68, topY, cx + halfW, topY + 14, cx + halfW, templeY);
  g.bezierCurveTo(cx + halfW, cheekY - 12, cx + halfW + 1, cheekY + 6, cx + jawHalfW, jawY);
  // Rahang kanan -> dagu
  g.bezierCurveTo(cx + jawHalfW * 0.72, chinY - 2, cx + chinFlat, chinY, cx, chinY);
  // Dagu -> rahang kiri
  g.bezierCurveTo(cx - chinFlat, chinY, cx - jawHalfW * 0.72, chinY - 2, cx - jawHalfW, jawY);
  // Pipi kiri -> pelipis kiri -> puncak kepala
  g.bezierCurveTo(cx - halfW - 1, cheekY + 6, cx - halfW, cheekY - 12, cx - halfW, templeY);
  g.bezierCurveTo(cx - halfW, topY + 14, cx - halfW * 0.68, topY, cx, topY);
  g.closePath();
}

function traceTorsoPath(g, head) {
  const { cx, neckHalfW, bodyHalfW, shoulderTop } = head;
  const bottomY = AVATAR_GRID_SIZE + 8;
  const sleeveOut = bodyHalfW * 1.12;
  const shoulderMidY = shoulderTop + 16;

  g.beginPath();
  g.moveTo(cx - neckHalfW - 4, shoulderTop);
  g.bezierCurveTo(
    cx - bodyHalfW * 0.52, shoulderTop + 4,
    cx - bodyHalfW * 0.88, shoulderMidY - 2,
    cx - bodyHalfW * 0.96, shoulderMidY + 18
  );
  g.lineTo(cx - sleeveOut, bottomY);
  g.lineTo(cx + sleeveOut, bottomY);
  g.lineTo(cx + bodyHalfW * 0.96, shoulderMidY + 18);
  g.bezierCurveTo(
    cx + bodyHalfW * 0.88, shoulderMidY - 2,
    cx + bodyHalfW * 0.52, shoulderTop + 4,
    cx + neckHalfW + 4, shoulderTop
  );
  g.closePath();
}

// ============================================================
// LAYER 1: LATAR BELAKANG POLAROID NETRAL
// ============================================================
function drawLayerBackground(g, effective, opts = {}) {
  if (opts.transparent) return;
  if (opts.bgColor) {
    g.fillStyle = opts.bgColor;
    g.fillRect(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE);
    return;
  }
  if (typeof g.createLinearGradient === 'function') {
    const grad = g.createLinearGradient(0, 0, 0, AVATAR_GRID_SIZE);
    grad.addColorStop(0, POLAROID_BG_TOP);
    grad.addColorStop(1, POLAROID_BG_BOT);
    g.fillStyle = grad;
  } else {
    g.fillStyle = POLAROID_BG_TOP;
  }
  g.fillRect(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE);
}

// ============================================================
// LAYER 2: RAMBUT BELAKANG (UNTUK GAYA BERLAPIS / PANJANG / IKAT / IKAL)
// ============================================================
const STROKE_HAIR = 4.6;

function drawHairStrand(g, hp, drawFn, width = 2.3) {
  g.save();
  setStrokeStyle(g, width, hp.outline || INK);
  g.globalAlpha = 0.56;
  drawFn();
  g.restore();
}

function drawHairShine(g, hp, drawFn, width = 2.8) {
  g.save();
  setStrokeStyle(g, width, hp.highlight);
  g.globalAlpha = 0.72;
  drawFn();
  g.restore();
}

function drawLayerBackHair(g, effective, head) {
  if (effective.isHijab || !effective.showBackHair) return;
  const hp = effective.palettes.hair;
  const { cx, halfW, topY, chinY, earY, shoulderTop } = head;
  const cut = effective.haircut;

  // 1. Ikal Mengembang (Curly #6): seluruh halo ikal digambar menyatu di layer rambut depan agar bersih di atas telinga
  if (cut === 'ikal') {
    return;
  }

  // 2. Mullet Skena (#8): ekor shaggy berbulu ramping di belakang telinga & tengkuk
  if (cut === 'mullet') {
    const w = halfW + 5;
    const botY = shoulderTop + 18;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 4);
    g.quadraticCurveTo(cx - w, earY + 14, cx - w - 12, chinY + 8);
    g.quadraticCurveTo(cx - w + 3, chinY + 12, cx - w - 2, chinY + 20);
    g.quadraticCurveTo(cx - w - 8, botY + 2, cx - 42, botY - 2);
    g.quadraticCurveTo(cx - 34, botY + 8, cx - 22, botY - 8);
    g.lineTo(cx + 22, botY - 8);
    g.quadraticCurveTo(cx + 34, botY + 8, cx + 42, botY - 2);
    g.quadraticCurveTo(cx + w + 8, botY + 2, cx + w + 2, chinY + 20);
    g.quadraticCurveTo(cx + w - 3, chinY + 12, cx + w + 12, chinY + 8);
    g.quadraticCurveTo(cx + w, earY + 14, cx + halfW - 1, earY - 4);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    g.beginPath();
    g.moveTo(cx - 34, chinY - 2);
    g.lineTo(cx + 34, chinY - 2);
    g.lineTo(cx + 38, botY - 8);
    g.lineTo(cx - 38, botY - 8);
    g.closePath();
    g.fillStyle = hp.shadow;
    g.fill();
    return;
  }

  // 3. Gondrong (#9): rambut panjang sebahu bergelombang ringan dengan ujung mencuat keluar
  if (cut === 'gondrong') {
    const w = halfW + 14;
    const botY = shoulderTop + 28;
    g.beginPath();
    g.moveTo(cx - halfW - 2, topY + 42);
    g.bezierCurveTo(cx - w - 4, earY - 4, cx - w + 2, chinY - 4, cx - w - 12, chinY + 14);
    g.quadraticCurveTo(cx - w + 4, chinY + 18, cx - w - 4, botY - 4);
    g.quadraticCurveTo(cx - w - 14, botY + 8, cx - w + 10, botY + 4);
    g.quadraticCurveTo(cx - 42, botY + 12, cx - 28, botY - 4);
    g.lineTo(cx + 28, botY - 4);
    g.quadraticCurveTo(cx + 42, botY + 12, cx + w - 10, botY + 4);
    g.quadraticCurveTo(cx + w + 14, botY + 8, cx + w + 4, botY - 4);
    g.quadraticCurveTo(cx + w - 4, chinY + 18, cx + w + 12, chinY + 14);
    g.bezierCurveTo(cx + w - 2, chinY - 4, cx + w + 4, earY - 4, cx + halfW + 2, topY + 42);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    g.beginPath();
    g.moveTo(cx - 40, chinY - 4);
    g.lineTo(cx + 40, chinY - 4);
    g.lineTo(cx + 44, botY - 6);
    g.lineTo(cx - 44, botY - 6);
    g.closePath();
    g.fillStyle = hp.shadow;
    g.fill();
    return;
  }

  // 4. Bob Pendek (Cewek #1): dasar bob bulat lembut setinggi dagu melengkung ke dalam
  if (cut === 'bob_pendek') {
    const w = halfW + 17;
    const bobBot = chinY + 10;
    g.beginPath();
    g.moveTo(cx - halfW - 6, topY + 34);
    g.bezierCurveTo(cx - w - 8, earY - 6, cx - w - 8, chinY - 4, cx - w + 8, bobBot);
    g.quadraticCurveTo(cx - halfW + 2, bobBot + 8, cx - 20, bobBot - 2);
    g.lineTo(cx + 20, bobBot - 2);
    g.quadraticCurveTo(cx + halfW - 2, bobBot + 8, cx + w - 8, bobBot);
    g.bezierCurveTo(cx + w + 8, chinY - 4, cx + w + 8, earY - 6, cx + halfW + 6, topY + 34);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    g.beginPath();
    g.moveTo(cx - 38, chinY - 8);
    g.lineTo(cx + 38, chinY - 8);
    g.lineTo(cx + 42, bobBot - 2);
    g.lineTo(cx - 42, bobBot - 2);
    g.closePath();
    g.fillStyle = hp.shadow;
    g.fill();
    return;
  }

  // 5. Kuncir Kuda (Cewek #2): ponytail tinggi mengembang elegan di sisi kanan-belakang
  if (cut === 'kuncir_kuda') {
    g.beginPath();
    g.moveTo(cx + 2, topY - 16);
    g.bezierCurveTo(cx + 44, topY - 38, cx + 88, topY - 8, cx + 88, earY - 4);
    g.bezierCurveTo(cx + 88, chinY - 4, cx + 96, chinY + 15, cx + 104, chinY + 17);
    g.bezierCurveTo(cx + 90, chinY + 31, cx + 68, chinY + 26, cx + 60, chinY + 5);
    g.bezierCurveTo(cx + 54, earY + 10, cx + 52, topY + 30, cx + 44, topY + 8);
    g.quadraticCurveTo(cx + 26, topY - 6, cx + 2, topY - 16);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx + 26, topY - 18);
      g.bezierCurveTo(cx + 64, topY - 12, cx + 74, earY + 14, cx + 80, chinY + 16);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + 44, topY + 4);
      g.bezierCurveTo(cx + 64, topY + 34, cx + 66, earY + 20, cx + 72, chinY + 19);
      g.stroke();
    }, 2.3);

    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx + 40, topY - 22);
      g.quadraticCurveTo(cx + 70, topY - 8, cx + 78, topY + 24);
      g.stroke();
    }, 2.8);
    return;
  }

  // 6. Lurus Panjang (Cewek #3): rambut belakang halus penuh sampai bawah
  if (cut === 'lurus_panjang') {
    const w = halfW + 17;
    const bottomY = AVATAR_GRID_SIZE + 4;
    g.beginPath();
    g.moveTo(cx - halfW - 3, topY + 38);
    g.bezierCurveTo(cx - w - 2, 122, cx - w - 5, 186, cx - w - 8, bottomY);
    g.lineTo(cx + w + 8, bottomY);
    g.bezierCurveTo(cx + w + 5, 186, cx + w + 2, 122, cx + halfW + 3, topY + 38);
    g.closePath();
    fillAndStroke(g, hp.shadow, STROKE_HAIR, INK);
    return;
  }

  // 7. Ikal Bergelombang (Cewek #4): rambut belakang berombak lebar lembut sampai bawah
  if (cut === 'gelombang') {
    const w = halfW + 22;
    const bottomY = AVATAR_GRID_SIZE + 4;
    g.beginPath();
    g.moveTo(cx - halfW - 4, topY + 38);
    g.bezierCurveTo(cx - w - 12, 110, cx - w + 4, 146, cx - w - 14, 184);
    g.bezierCurveTo(cx - w - 20, 212, cx - w + 2, 232, cx - w - 12, bottomY);
    g.lineTo(cx + w + 12, bottomY);
    g.bezierCurveTo(cx + w - 2, 232, cx + w + 20, 212, cx + w + 14, 184);
    g.bezierCurveTo(cx + w - 4, 146, cx + w + 12, 110, cx + halfW + 4, topY + 38);
    g.closePath();
    fillAndStroke(g, hp.shadow, STROKE_HAIR, INK);
    return;
  }

  // 8. Kepang Dua (Cewek #5): bagian bawah mahkota rapi di belakang telinga
  if (cut === 'kepang_dua') {
    g.beginPath();
    g.moveTo(cx - halfW - 2, earY - 12);
    g.quadraticCurveTo(cx - halfW - 6, earY + 18, cx - 36, chinY + 4);
    g.lineTo(cx + 36, chinY + 4);
    g.quadraticCurveTo(cx + halfW + 6, earY + 18, cx + halfW + 2, earY - 12);
    g.closePath();
    fillAndStroke(g, hp.shadow, STROKE_HAIR, INK);
    return;
  }

  // 9. Cepol Atas (Cewek #6): cepol atas lembut membulat alami persis referensi
  if (cut === 'cepol_atas') {
    g.beginPath();
    g.moveTo(cx - 24, topY - 10);
    g.bezierCurveTo(cx - 31, topY - 28, cx - 18, topY - 40, cx, topY - 38);
    g.bezierCurveTo(cx + 18, topY - 40, cx + 31, topY - 28, cx + 24, topY - 10);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 18, topY - 23);
      g.quadraticCurveTo(cx, topY - 33, cx + 18, topY - 21);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 14, topY - 14);
      g.quadraticCurveTo(cx + 2, topY - 23, cx + 19, topY - 15);
      g.stroke();
    }, 2.1);

    drawHairShine(g, hp, () => {
      g.beginPath();
      g.arc(cx - 3, topY - 26, 10, Math.PI * 1.15, Math.PI * 1.82);
      g.stroke();
    }, 2.6);
    return;
  }

  // 10. Poni Depan (Cewek #8): rambut lurus rapi sebahu panjang di belakang leher
  if (cut === 'poni_depan') {
    const w = halfW + 16;
    const botY = 238;
    g.beginPath();
    g.moveTo(cx - halfW - 3, topY + 38);
    g.bezierCurveTo(cx - w - 3, 122, cx - w - 4, 184, cx - w - 2, botY);
    g.quadraticCurveTo(cx - 38, botY + 8, cx - 22, botY - 2);
    g.lineTo(cx + 22, botY - 2);
    g.quadraticCurveTo(cx + 38, botY + 8, cx + w + 2, botY);
    g.bezierCurveTo(cx + w + 4, 184, cx + w + 3, 122, cx + halfW + 3, topY + 38);
    g.closePath();
    fillAndStroke(g, hp.shadow, STROKE_HAIR, INK);
    return;
  }

  // 11. Wolf Cut (Cewek #9): ekor shaggy berlayer melengkung keluar anggun di bahu
  if (cut === 'wolf_cut') {
    const w = halfW + 14;
    const botY = shoulderTop + 30;
    g.beginPath();
    g.moveTo(cx - halfW - 3, earY - 8);
    g.bezierCurveTo(cx - w - 4, earY + 14, cx - w, chinY + 2, cx - w - 16, chinY + 14);
    g.quadraticCurveTo(cx - w + 2, chinY + 18, cx - w - 6, botY - 4);
    g.quadraticCurveTo(cx - w - 12, botY + 6, cx - w + 8, botY + 2);
    g.quadraticCurveTo(cx - 38, botY + 8, cx - 22, botY - 6);
    g.lineTo(cx + 22, botY - 6);
    g.quadraticCurveTo(cx + 38, botY + 8, cx + w - 8, botY + 2);
    g.quadraticCurveTo(cx + w + 12, botY + 6, cx + w + 6, botY - 4);
    g.quadraticCurveTo(cx + w - 2, chinY + 18, cx + w + 16, chinY + 14);
    g.bezierCurveTo(cx + w, chinY + 2, cx + w + 4, earY + 14, cx + halfW + 3, earY - 8);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    g.beginPath();
    g.moveTo(cx - 38, chinY - 2);
    g.lineTo(cx + 38, chinY - 2);
    g.lineTo(cx + 42, botY - 8);
    g.lineTo(cx - 42, botY - 8);
    g.closePath();
    g.fillStyle = hp.shadow;
    g.fill();
    return;
  }

  // 12. Kribo Natural: awan kribo bulat organik bertekstur keriting halus
  if (cut === 'kribo') {
    const lobes = [
      [cx, topY - 26, 26],
      [cx - 28, topY - 22, 24],
      [cx + 28, topY - 22, 24],
      [cx - 52, topY - 6, 23],
      [cx + 52, topY - 6, 23],
      [cx - 66, topY + 20, 22],
      [cx + 66, topY + 20, 22],
      [cx - 68, earY - 4, 21],
      [cx + 68, earY - 4, 21],
      [cx - 58, earY + 20, 19],
      [cx + 58, earY + 20, 19]
    ];
    // Outline hitam luar semua lobe dulu
    g.fillStyle = INK;
    for (const [lx, ly, r] of lobes) {
      g.beginPath();
      g.arc(lx, ly, r + 4.4, 0, Math.PI * 2);
      g.fill();
    }
    // Isi dasar bulat tengah + semua lobe
    g.fillStyle = hp.base;
    g.beginPath();
    g.ellipse(cx, topY + 34, halfW + 24, 62, 0, 0, Math.PI * 2);
    g.fill();
    for (const [lx, ly, r] of lobes) {
      g.beginPath();
      g.arc(lx, ly, r, 0, Math.PI * 2);
      g.fill();
    }
    // Tekstur keriting dalam lembut
    drawHairStrand(g, hp, () => {
      const curls = [
        [cx - 32, topY - 12, 8], [cx + 24, topY - 14, 9], [cx - 2, topY - 20, 8],
        [cx - 54, topY + 12, 8], [cx + 54, topY + 10, 8],
        [cx - 60, earY + 2, 7], [cx + 60, earY + 2, 7]
      ];
      for (const [ax, ay, r] of curls) {
        g.beginPath();
        g.arc(ax, ay, r, 0.4, 4.4);
        g.stroke();
      }
    }, 2.3);
    return;
  }
}

// ============================================================
// LAYER 3: BAHU, LEHER & 7 GAYA PAKAIAN VEKTOR TEGAS
// ============================================================
function drawBatikPatternInsideTorso(g, head, op) {
  g.save();
  traceTorsoPath(g, head);
  g.clip();

  const { cx, bodyHalfW, shoulderTop } = head;
  const motifDark = op.shadow;
  const motifLight = op.highlight;
  const stepX = 24;
  const stepY = 22;

  for (let row = 0; row < 5; row++) {
    const y = shoulderTop + 14 + row * stepY;
    const xOff = (row % 2) * (stepX / 2);
    for (let x = cx - bodyHalfW - 12 + xOff; x <= cx + bodyHalfW + 12; x += stepX) {
      // Motif kawung Nusantara (4 kelopak berlian kecil + titik tengah)
      g.fillStyle = motifDark;
      g.beginPath();
      g.moveTo(x, y - 6);
      g.lineTo(x + 6, y);
      g.lineTo(x, y + 6);
      g.lineTo(x - 6, y);
      g.closePath();
      g.fill();

      g.fillStyle = motifLight;
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();

      g.beginPath();
      g.arc(x + stepX / 2, y + stepY / 2, 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

function drawCollaredShirtDetails(g, head, op, opts = {}) {
  const { cx, neckHalfW, shoulderTop } = head;
  const collarFill = opts.collarFill || op.base;
  const vBottomY = shoulderTop + 26;

  // Plaket kancing tengah (atau dasi sekolah)
  if (opts.tieColor) {
    // Dasi sekolah rapi (simpul + badan dasi)
    g.beginPath();
    g.moveTo(cx - 7, shoulderTop + 20);
    g.lineTo(cx + 7, shoulderTop + 20);
    g.lineTo(cx + 5, shoulderTop + 31);
    g.lineTo(cx - 5, shoulderTop + 31);
    g.closePath();
    fillAndStroke(g, opts.tieColor, 3.2, INK);

    g.beginPath();
    g.moveTo(cx - 5, shoulderTop + 31);
    g.lineTo(cx + 5, shoulderTop + 31);
    g.lineTo(cx + 8, AVATAR_GRID_SIZE + 4);
    g.lineTo(cx - 8, AVATAR_GRID_SIZE + 4);
    g.closePath();
    fillAndStroke(g, opts.tieColor, 3.4, INK);

    // Aksen bayangan simpul dasi
    setStrokeStyle(g, 2.2, opts.tieShade || INK);
    g.beginPath();
    g.moveTo(cx - 4, shoulderTop + 26);
    g.lineTo(cx + 4, shoulderTop + 26);
    g.stroke();
  } else {
    // Garis belahan kemeja & 3 kancing
    setStrokeStyle(g, 3.4, INK);
    g.beginPath();
    g.moveTo(cx, vBottomY - 2);
    g.lineTo(cx, AVATAR_GRID_SIZE + 4);
    g.stroke();

    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(cx + 6, vBottomY + 14 + i * 18, 2.3, 0, Math.PI * 2);
      g.fillStyle = op.shadow;
      g.fill();
    }
  }

  // Kerah kiri & kanan tegas
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + dir * (neckHalfW + 3), shoulderTop - 2);
    g.lineTo(cx + dir * (neckHalfW + 17), shoulderTop + 14);
    g.lineTo(cx + dir * (neckHalfW + 6), shoulderTop + 28);
    g.lineTo(cx, vBottomY);
    g.lineTo(cx + dir * (neckHalfW - 1), shoulderTop + 8);
    g.closePath();
    fillAndStroke(g, collarFill, 3.8, INK);
  }

  // Saku dada rapi (kemeja kerja & seragam sekolah)
  if (opts.showPocket) {
    const px = cx + 24;
    const py = shoulderTop + 38;
    const pw = 24;
    const ph = 24;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + pw, py);
    g.lineTo(px + pw, py + ph - 6);
    g.quadraticCurveTo(px + pw, py + ph, px + pw - 6, py + ph);
    g.lineTo(px + 6, py + ph);
    g.quadraticCurveTo(px, py + ph, px, py + ph - 6);
    g.closePath();
    fillAndStroke(g, collarFill, 3.0, op.outline || INK);

    if (opts.pocketBadge) {
      drawRoundedRectPath(g, px + 6, py + 7, 12, 8, 2.5);
      g.fillStyle = opts.pocketBadge;
      g.fill();
    }
  }
}

function drawLayerBodyAndOutfit(g, effective, head) {
  const { cx, neckHalfW, bodyHalfW, shoulderTop, chinY, isBaby } = head;
  const sp = effective.palettes.skin;
  const op = effective.palettes.outfit;
  const outfit = effective.outfit;

  // 1. Bentuk tubuh & bahu penuh (persis siluet lembut bertinta tebal referensi)
  traceTorsoPath(g, head);
  g.fillStyle = op.base;
  g.fill();

  // Motif batik terklip rapi di dalam siluet baju
  if (outfit === 'batik') {
    drawBatikPatternInsideTorso(g, head, op);
  }

  // Bayangan lembut bahu / lipatan lengan (di dalam siluet baju)
  const isWhiteSchool = outfit === 'sd' || outfit === 'smp' || outfit === 'sma';
  const sleeveShadowColor = isWhiteSchool ? '#E2E9F4' : op.shadow;
  g.save();
  traceTorsoPath(g, head);
  g.clip();
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + dir * (bodyHalfW * 0.66), shoulderTop + 34);
    g.quadraticCurveTo(cx + dir * (bodyHalfW * 0.62), shoulderTop + 58, cx + dir * (bodyHalfW * 0.68), AVATAR_GRID_SIZE + 8);
    g.lineTo(cx + dir * (bodyHalfW * 1.18), AVATAR_GRID_SIZE + 8);
    g.lineTo(cx + dir * (bodyHalfW * 0.94), shoulderTop + 26);
    g.closePath();
    g.fillStyle = sleeveShadowColor;
    g.fill();
  }
  g.restore();

  // Garis outline bahu utama + garis jahitan lengan kiri & kanan (persis referensi!)
  traceTorsoPath(g, head);
  setStrokeStyle(g, STROKE_MAIN, INK);
  g.stroke();

  if (!isBaby) {
    setStrokeStyle(g, 3.8, INK);
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + dir * (bodyHalfW * 0.66), shoulderTop + 42);
      g.lineTo(cx + dir * (bodyHalfW * 0.68), AVATAR_GRID_SIZE + 6);
      g.stroke();
    }
  }

  // 2. Leher anatomis + bukaan kerah kulit
  const neckTopY = chinY - 12;
  const neckBaseY = outfit === 'kaus' ? shoulderTop + 17 : shoulderTop + 23;

  g.beginPath();
  g.moveTo(cx - neckHalfW, neckTopY);
  g.quadraticCurveTo(cx - neckHalfW + 1, shoulderTop - 2, cx - neckHalfW - 4, shoulderTop + 4);
  if (outfit === 'kaus') {
    g.quadraticCurveTo(cx, neckBaseY + 12, cx + neckHalfW + 4, shoulderTop + 4);
  } else {
    g.lineTo(cx, neckBaseY + 4);
    g.lineTo(cx + neckHalfW + 4, shoulderTop + 4);
  }
  g.quadraticCurveTo(cx + neckHalfW - 1, shoulderTop - 2, cx + neckHalfW, neckTopY);
  g.closePath();
  g.fillStyle = sp.base;
  g.fill();

  // Bayangan dagu melengkung lembut di leher (persis seperti di referensi!)
  g.save();
  g.clip();
  g.beginPath();
  g.ellipse(cx, chinY - 2, neckHalfW + 9, 14, 0, 0, Math.PI * 2);
  g.fillStyle = sp.shadow;
  g.fill();
  g.restore();

  // Outline kiri & kanan leher
  setStrokeStyle(g, STROKE_MAIN, INK);
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + dir * neckHalfW, chinY - 6);
    g.quadraticCurveTo(cx + dir * (neckHalfW - 1), shoulderTop - 3, cx + dir * (neckHalfW + 3), shoulderTop + 4);
    g.stroke();
  }

  // 3. Detail Spesifik 7 Pakaian
  if (outfit === 'bayi') {
    // Celemek bayi putih membulat rapi + pita mungil
    g.beginPath();
    g.moveTo(cx - 22, shoulderTop + 4);
    g.quadraticCurveTo(cx, shoulderTop + 14, cx + 22, shoulderTop + 4);
    g.bezierCurveTo(cx + 38, shoulderTop + 14, cx + 36, shoulderTop + 48, cx, shoulderTop + 50);
    g.bezierCurveTo(cx - 36, shoulderTop + 48, cx - 38, shoulderTop + 14, cx - 22, shoulderTop + 4);
    g.closePath();
    fillAndStroke(g, '#FFFFFF', 4.2, INK);

    // Pita biru lembut di leher bayi
    g.beginPath();
    g.moveTo(cx, shoulderTop + 14);
    g.lineTo(cx - 12, shoulderTop + 8);
    g.lineTo(cx - 12, shoulderTop + 20);
    g.closePath();
    fillAndStroke(g, '#6CB4E4', 2.6, INK);
    g.beginPath();
    g.moveTo(cx, shoulderTop + 14);
    g.lineTo(cx + 12, shoulderTop + 8);
    g.lineTo(cx + 12, shoulderTop + 20);
    g.closePath();
    fillAndStroke(g, '#6CB4E4', 2.6, INK);
    g.beginPath();
    g.arc(cx, shoulderTop + 14, 3.8, 0, Math.PI * 2);
    fillAndStroke(g, '#3B82C4', 2.4, INK);
    return;
  }

  if (outfit === 'kaus') {
    // Crew-neck ribbed t-shirt persis gambar referensi!
    // Band rib kaus melengkung halus
    g.beginPath();
    g.moveTo(cx - neckHalfW - 4, shoulderTop + 3);
    g.quadraticCurveTo(cx, shoulderTop + 29, cx + neckHalfW + 4, shoulderTop + 3);
    g.lineTo(cx + neckHalfW + 10, shoulderTop + 6);
    g.quadraticCurveTo(cx, shoulderTop + 38, cx - neckHalfW - 10, shoulderTop + 6);
    g.closePath();
    fillAndStroke(g, op.shadow, 3.8, INK);

    // Garis tepi atas rib kerah bulat
    setStrokeStyle(g, 4.2, INK);
    g.beginPath();
    g.moveTo(cx - neckHalfW - 4, shoulderTop + 3);
    g.quadraticCurveTo(cx, shoulderTop + 29, cx + neckHalfW + 4, shoulderTop + 3);
    g.stroke();
    return;
  }

  if (outfit === 'sd' || outfit === 'smp' || outfit === 'sma') {
    const tieColor = outfit === 'sd' ? '#D62834' : outfit === 'smp' ? '#1E3A7A' : '#64748B';
    const tieShade = outfit === 'sd' ? '#961923' : outfit === 'smp' ? '#122452' : '#3E4B5E';
    // Strip bahu seragam tipis
    for (const dir of [-1, 1]) {
      setStrokeStyle(g, 4.0, tieColor);
      g.beginPath();
      g.moveTo(cx + dir * 32, shoulderTop + 8);
      g.lineTo(cx + dir * 56, shoulderTop + 14);
      g.stroke();
    }
    drawCollaredShirtDetails(g, head, op, {
      collarFill: '#FFFFFF',
      tieColor,
      tieShade,
      showPocket: true,
      pocketBadge: tieColor
    });
    return;
  }

  if (outfit === 'batik') {
    drawCollaredShirtDetails(g, head, op, {
      collarFill: op.base,
      showPocket: false
    });
    return;
  }

  // Default: Kemeja Kerja rapi berkerah & bersaku
  drawCollaredShirtDetails(g, head, op, {
    collarFill: op.highlight || op.base,
    showPocket: true
  });
}

// ============================================================
// LAYER 4: TELINGA & KEPALA (BULAT BERSIH BERTINTA TEGAS)
// ============================================================
function drawLayerHeadAndEars(g, effective, head) {
  const { cx, halfW, earY, eyeY } = head;
  const sp = effective.palettes.skin;

  // 1. Telinga kiri & kanan melengkung lucu dengan detail lekuk dalam (persis referensi!)
  if (!effective.isHijab) {
    for (const dir of [-1, 1]) {
      const ex = cx + dir * (halfW - 1);
      g.beginPath();
      g.ellipse(ex + dir * 5, earY, 12, 16, dir * -0.14, 0, Math.PI * 2);
      fillAndStroke(g, sp.base, STROKE_MAIN, INK);

      // Bayangan daun telinga dalam
      g.beginPath();
      g.ellipse(ex + dir * 4, earY + 1, 6.5, 9.5, dir * -0.12, 0, Math.PI * 2);
      g.fillStyle = sp.shadow;
      g.fill();

      // Garis lengkung telinga dalam khas kartun referensi
      setStrokeStyle(g, 3.0, INK);
      g.beginPath();
      g.arc(ex + dir * 4, earY + 2, 5.5, dir === -1 ? -1.1 : 1.7, dir === -1 ? 1.4 : 4.2);
      g.stroke();
    }
  }

  // 2. Wajah utama halus + outline tinta tegas
  traceHeadPath(g, head);
  fillAndStroke(g, sp.base, STROKE_MAIN, INK);

  // 3. Rona pipi halus (anak/bayi atau riasan natural)
  if (effective.showBlush) {
    const blushY = eyeY + 18;
    const isMakeup = effective.makeup === 'natural';
    g.fillStyle = isMakeup ? 'rgba(232, 120, 134, 0.36)' : 'rgba(232, 134, 134, 0.24)';
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + dir * 31, blushY, isMakeup ? 11 : 9, isMakeup ? 6.5 : 5, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
}

// ============================================================
// LAYER 5: OVERLAY USIA (JERAWAT REMAJA / KERUTAN LANSIA)
// ============================================================
function drawLayerAgeOverlay(g, effective, head) {
  const { cx, eyeY, topY } = head;
  const sp = effective.palettes.skin;

  if (effective.showAcne) {
    g.fillStyle = '#CE787D';
    for (const [ax, ay, r] of [[cx - 28, eyeY + 20, 2.2], [cx + 25, eyeY + 16, 2.0]]) {
      g.beginPath();
      g.arc(ax, ay, r, 0, Math.PI * 2);
      g.fill();
    }
    if (effective.acneLevel >= 2) {
      for (const [ax, ay, r] of [[cx - 16, topY + 32, 2.0], [cx + 22, eyeY + 26, 1.9]]) {
        g.beginPath();
        g.arc(ax, ay, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  if (effective.showWrinkles) {
    setStrokeStyle(g, 2.2, sp.deepShadow || sp.shadow);
    // Garis senyum pipi halus
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + dir * 20, eyeY + 24);
      g.quadraticCurveTo(cx + dir * 24, eyeY + 32, cx + dir * 19, eyeY + 38);
      g.stroke();
      // Sudut mata halus
      g.beginPath();
      g.moveTo(cx + dir * 37, eyeY + 2);
      g.lineTo(cx + dir * 43, eyeY + 4);
      g.stroke();
    }
    if (effective.wrinkleLevel >= 2) {
      g.beginPath();
      g.moveTo(cx - 18, topY + 34);
      g.quadraticCurveTo(cx, topY + 31, cx + 18, topY + 34);
      g.stroke();
    }
  }
}

// ============================================================
// LAYER 6: FITUR WAJAH KARTUN VEKTOR (MATA, ALIS, HIDUNG, MULUT)
// ============================================================
function drawLayerFaceFeatures(g, effective, head) {
  const { cx, eyeY } = head;
  const sp = effective.palettes.skin;
  const hp = effective.palettes.hair;

  const gapX = 24 + (Number(effective.eyeGap) || 0) * 4.2;
  const sizeScale = effective.eyeSize === -1 ? 0.84 : effective.eyeSize === 1 ? 1.16 : 1.0;
  const eyeRx = 14.2 * sizeScale;
  const eyeStyle = effective.eyeStyle || 'normal';
  const eyeRy = (eyeStyle === 'sipit' ? 6.8 : eyeStyle === 'almond' ? 8.6 : eyeStyle === 'bulat' ? 12.2 : 10.2) * sizeScale;
  const pupilR = (eyeStyle === 'sipit' ? 5.6 : eyeStyle === 'bulat' ? 8.2 : 7.6) * sizeScale;

  // --- 1. MATA VEKTOR EKSPRESIF ---
  for (const dir of [-1, 1]) {
    const ex = cx + dir * gapX;
    const lidY = eyeY - eyeRy * 0.42;

    if (eyeStyle === 'bulat') {
      g.beginPath();
      g.ellipse(ex, eyeY, eyeRx * 0.94, eyeRy, 0, 0, Math.PI * 2);
      g.fillStyle = '#FFFFFF';
      g.fill();

      g.save();
      g.clip();
      g.beginPath();
      g.arc(ex - dir * 1, eyeY, pupilR, 0, Math.PI * 2);
      g.fillStyle = INK;
      g.fill();
      g.beginPath();
      g.arc(ex - dir * 3.2, eyeY - 3.0, 2.6 * sizeScale, 0, Math.PI * 2);
      g.fillStyle = '#FFFFFF';
      g.fill();
      g.restore();

      setStrokeStyle(g, 4.8, INK);
      g.beginPath();
      g.ellipse(ex, eyeY, eyeRx * 0.96, eyeRy, 0, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(ex - eyeRx, lidY);
      g.lineTo(ex + eyeRx, lidY);
      g.bezierCurveTo(
        ex + eyeRx * 0.95, eyeY + eyeRy * 1.18,
        ex - eyeRx * 0.95, eyeY + eyeRy * 1.18,
        ex - eyeRx, lidY
      );
      g.closePath();
      g.fillStyle = '#FFFFFF';
      g.fill();

      g.save();
      g.clip();
      g.beginPath();
      g.arc(ex - dir * 0.8, lidY + pupilR * 0.45, pupilR, 0, Math.PI * 2);
      g.fillStyle = INK;
      g.fill();
      if (effective.expression === 'ceria') {
        g.beginPath();
        g.arc(ex - dir * 3.0, lidY + 2.8, 2.2 * sizeScale, 0, Math.PI * 2);
        g.fillStyle = '#FFFFFF';
        g.fill();
      }
      g.restore();

      setStrokeStyle(g, 5.2, INK);
      g.beginPath();
      const innerLift = eyeStyle === 'almond' ? 1.4 : 0;
      const outerLift = eyeStyle === 'almond' ? -1.6 : 0;
      const leftLift = dir === -1 ? outerLift : innerLift;
      const rightLift = dir === -1 ? innerLift : outerLift;
      g.moveTo(ex - eyeRx - 1.5, lidY + leftLift);
      g.quadraticCurveTo(ex, lidY - 1.4, ex + eyeRx + 1.5, lidY + rightLift);
      g.stroke();
    }

    if (effective.makeup === 'natural') {
      setStrokeStyle(g, 3.2, INK);
      const outerX = ex + dir * (eyeRx + 0.5);
      const lashY = eyeStyle === 'bulat' ? eyeY - 3 : lidY;
      g.beginPath();
      g.moveTo(outerX, lashY);
      g.quadraticCurveTo(outerX + dir * 4.5, lashY - 1, outerX + dir * 6.5, lashY - 4.5);
      g.stroke();
    }
  }

  // --- 2. ALIS KARTUN BULAT TEBAL ---
  const browY = eyeY - 17.5 + (Number(effective.browY) || 0) * 4.0;
  const tilt = (Number(effective.browTilt) || 0) * 3.6;
  const moodTilt = effective.expression === 'murung' ? -2.4 : effective.expression === 'ceria' ? 1.5 : 0;
  const browColor = effective.grayingFactor >= 0.6 ? hp.base : INK;
  setStrokeStyle(g, 6.2, browColor);

  for (const dir of [-1, 1]) {
    const bx = cx + dir * gapX;
    const innerX = bx - dir * 11;
    const outerX = bx + dir * 12;
    const innerY = browY - tilt - moodTilt;
    const outerY = browY + tilt + (effective.expression === 'murung' ? 2.0 : 0.8);
    g.beginPath();
    g.moveTo(innerX, innerY);
    g.quadraticCurveTo(bx, browY - 2.8, outerX, outerY);
    g.stroke();
  }

  // --- 3. HIDUNG EKSPRESIF & RESPONSIF PENUH TERHADAP noseStyle + noseScale ---
  const ny = eyeY + 12;
  const ns = Number(effective.noseScale) || 0;
  const noseMult = ns === -1 ? 0.65 : ns === 1 ? 1.42 : 1.0;

  if (effective.noseStyle === 'kecil') {
    // Hidung mungil/button: mungil bersih, membesar proporsional sesuai noseScale
    const h = 7.5 * noseMult;
    const w = 4.6 * noseMult;
    g.beginPath();
    g.ellipse(cx, ny + h * 0.72, w * 0.9, 2.2 * noseMult, 0, 0, Math.PI * 2);
    g.fillStyle = sp.shadow;
    g.fill();

    setStrokeStyle(g, 3.0 + (ns === 1 ? 0.5 : 0), INK);
    g.beginPath();
    g.moveTo(cx - w * 0.45, ny + h * 0.35);
    g.quadraticCurveTo(cx, ny + h, cx + w * 0.65, ny + h * 0.45);
    g.stroke();
  } else if (effective.noseStyle === 'mancung') {
    // Hidung mancung tegas dengan batang hidung & sudut runcing elegan
    const topOff = -5.5 * noseMult;
    const h = 11.5 * noseMult;
    const tipX = 4.2 * noseMult;
    // Bayangan lembut sisi batang hidung
    g.beginPath();
    g.moveTo(cx + 1, ny + topOff + 2);
    g.lineTo(cx + tipX * 0.85, ny + h);
    g.lineTo(cx - tipX * 0.4, ny + h + 2);
    g.closePath();
    g.fillStyle = sp.shadow;
    g.fill();

    setStrokeStyle(g, 3.2 + (ns === 1 ? 0.5 : 0), INK);
    g.beginPath();
    g.moveTo(cx - 1.5, ny + topOff);
    g.lineTo(cx - tipX, ny + h * 0.85);
    g.quadraticCurveTo(cx - tipX * 0.4, ny + h + 2.2, cx + tipX * 0.7, ny + h * 0.92);
    g.stroke();
  } else if (effective.noseStyle === 'lebar') {
    // Hidung lebar Nusantara: cuping seimbang & ujung membulat jelas
    const wingW = 8.2 * noseMult;
    const h = 9.5 * noseMult;
    g.beginPath();
    g.ellipse(cx, ny + h * 0.8, wingW * 0.92, 3.6 * noseMult, 0, 0, Math.PI * 2);
    g.fillStyle = sp.shadow;
    g.fill();

    setStrokeStyle(g, 3.2 + (ns === 1 ? 0.4 : 0), INK);
    g.beginPath();
    g.moveTo(cx - wingW, ny + h * 0.55);
    g.quadraticCurveTo(cx - wingW * 0.55, ny + h + 2.2, cx, ny + h + 1.4);
    g.quadraticCurveTo(cx + wingW * 0.55, ny + h + 2.2, cx + wingW, ny + h * 0.55);
    g.stroke();

    // Titik cuping lembut
    g.fillStyle = INK;
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.arc(cx + dir * (wingW * 0.58), ny + h * 0.72, 1.4 * Math.max(0.85, noseMult * 0.85), 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Sedang (gaya referensi): kurva bersih yang skalanya kentara jelas (-1 kecil -> +1 besar)
    const topOff = -2.0 * noseMult;
    const h = 10.5 * noseMult;
    const curveW = 4.6 * noseMult;
    g.beginPath();
    g.ellipse(cx + 0.5, ny + h * 0.88, curveW * 0.75, 2.2 * noseMult, 0, 0, Math.PI * 2);
    g.fillStyle = sp.shadow;
    g.fill();

    setStrokeStyle(g, 3.1 + (ns === 1 ? 0.6 : 0), INK);
    g.beginPath();
    g.moveTo(cx - 0.5, ny + topOff);
    g.quadraticCurveTo(cx - curveW, ny + h * 0.55, cx + curveW * 0.35, ny + h);
    g.stroke();
  }

  // --- 4. MULUT EKSPRESIF & RESPONSIF PENUH TERHADAP mouthStyle + mouthScale ---
  drawMouthShape(g, effective, head, cx, eyeY + 32);
}

function drawMouthShape(g, effective, head, cx, my, overrideWidthScale = 1) {
  const sp = effective.palettes.skin;
  const ms = Number(effective.mouthScale) || 0;
  const baseHalfW = ms === -1 ? 8.5 : ms === 1 ? 21.5 : 14.5;
  const mw = baseHalfW * overrideWidthScale;
  const expr = effective.expression;
  const style = effective.mouthStyle || 'sedang'; // 'tipis' | 'sedang' | 'penuh'
  const hasMakeup = effective.makeup === 'natural';
  const lipColor = hasMakeup ? '#D86A78' : sp.lipBase;
  const lipShade = hasMakeup ? '#B04A59' : sp.shadow;

  if (expr === 'ceria') {
    const openDepth = style === 'tipis' ? 9.5 : style === 'penuh' ? 15.5 : 12.5;
    const openW = mw + (style === 'penuh' ? 2.5 : style === 'tipis' ? -0.5 : 1.0);

    // Bibir luar penuh saat mouthStyle === 'penuh' atau riasan aktif
    if (style === 'penuh' || hasMakeup) {
      g.beginPath();
      g.ellipse(cx, my + openDepth * 0.46, openW + 3.2, openDepth * 0.72 + (style === 'penuh' ? 2.5 : 1.0), 0, 0, Math.PI * 2);
      g.fillStyle = lipColor;
      g.fill();
    }

    g.beginPath();
    g.moveTo(cx - openW, my - 1);
    g.lineTo(cx + openW, my - 1);
    g.quadraticCurveTo(cx + openW * 0.92, my + openDepth, cx, my + openDepth);
    g.quadraticCurveTo(cx - openW * 0.92, my + openDepth, cx - openW, my - 1);
    g.closePath();
    fillAndStroke(g, '#C4535E', style === 'tipis' ? 3.0 : 3.8, INK);

    g.save();
    g.clip();
    g.beginPath();
    g.ellipse(cx, my + openDepth - 1, openW * 0.62, Math.max(4.5, openDepth * 0.45), 0, 0, Math.PI * 2);
    g.fillStyle = '#EA8690';
    g.fill();
    g.restore();
    return;
  }

  // Kurva ekspresi utama (senyum / murung / netral)
  const curveMidY = expr === 'senyum' ? my + 6.5 : expr === 'murung' ? my - 4.5 : my;
  const endY = expr === 'senyum' ? my - 1.2 : expr === 'murung' ? my + 3.2 : my;

  if (style === 'penuh') {
    // Bibir penuh berisi: bibir atas cupid's bow halus + bibir bawah bulat rapi + garis tengah tegas
    const upperH = 4.2;
    const lowerH = 5.4;
    const midY = (endY + curveMidY) * 0.5;
    // Bibir atas
    g.beginPath();
    g.moveTo(cx - mw, endY);
    g.quadraticCurveTo(cx - mw * 0.42, endY - upperH, cx, midY - upperH * 0.55);
    g.quadraticCurveTo(cx + mw * 0.42, endY - upperH, cx + mw, endY);
    g.quadraticCurveTo(cx, curveMidY, cx - mw, endY);
    g.closePath();
    g.fillStyle = lipColor;
    g.fill();

    // Bibir bawah penuh
    g.beginPath();
    g.moveTo(cx - mw * 0.90, endY);
    g.quadraticCurveTo(cx, curveMidY, cx + mw * 0.90, endY);
    g.quadraticCurveTo(cx + mw * 0.45, curveMidY + lowerH, cx, curveMidY + lowerH);
    g.quadraticCurveTo(cx - mw * 0.45, curveMidY + lowerH, cx - mw * 0.90, endY);
    g.closePath();
    g.fillStyle = lipColor;
    g.fill();

    // Garis bawah bibir lembut
    setStrokeStyle(g, 2.0, lipShade);
    g.beginPath();
    g.moveTo(cx - mw * 0.52, curveMidY + lowerH * 0.88);
    g.quadraticCurveTo(cx, curveMidY + lowerH + 0.6, cx + mw * 0.52, curveMidY + lowerH * 0.88);
    g.stroke();

    // Kilau mungil di bibir bawah
    g.beginPath();
    g.ellipse(cx - mw * 0.22, curveMidY + lowerH * 0.44, Math.max(2.0, mw * 0.14), 1.2, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255, 255, 255, 0.42)';
    g.fill();

    // Garis belahan bibir tengah
    setStrokeStyle(g, 3.3, INK);
    g.beginPath();
    g.moveTo(cx - mw, endY);
    g.quadraticCurveTo(cx, curveMidY, cx + mw, endY);
    g.stroke();
    return;
  }

  if (style === 'sedang') {
    // Bibir sedang: rona halus saat riasan, garis kartun tegas + bayangan bibir bawah lembut
    if (hasMakeup) {
      g.beginPath();
      g.ellipse(cx, (endY + curveMidY) * 0.5 + 1.2, mw * 0.88, 4.4, 0, 0, Math.PI * 2);
      g.fillStyle = lipColor;
      g.fill();
    }
    setStrokeStyle(g, 4.2, INK);
    g.beginPath();
    g.moveTo(cx - mw, endY);
    g.quadraticCurveTo(cx, curveMidY, cx + mw, endY);
    g.stroke();

    // Garis bayangan bibir bawah lembut (membedakan Sedang vs Tipis secara instan!)
    setStrokeStyle(g, 2.6, lipShade);
    g.beginPath();
    g.moveTo(cx - mw * 0.42, curveMidY + 4.8);
    g.quadraticCurveTo(cx, curveMidY + 6.4, cx + mw * 0.42, curveMidY + 4.8);
    g.stroke();
    return;
  }

  // 'tipis': garis mulut ramping & bersih (minimalis elegan)
  if (hasMakeup) {
    g.beginPath();
    g.ellipse(cx, (endY + curveMidY) * 0.5 + 0.4, mw * 0.82, 2.4, 0, 0, Math.PI * 2);
    g.fillStyle = lipColor;
    g.fill();
  }
  setStrokeStyle(g, 2.7, INK);
  g.beginPath();
  g.moveTo(cx - mw, endY);
  g.quadraticCurveTo(cx, curveMidY, cx + mw, endY);
  g.stroke();
}

// ============================================================
// LAYER 7: KUMIS & JENGGOT VEKTOR RAPI
// ============================================================
function drawLayerFacialHair(g, effective, head) {
  if (!effective.facialHair || effective.facialHair === 'none') return;
  const { cx, eyeY, jawHalfW, chinY } = head;
  const hp = effective.palettes.hair;
  const sp = effective.palettes.skin;
  const my = eyeY + 23;

  if (effective.facialHair === 'kumis' || effective.facialHair === 'jenggot_tipis') {
    g.beginPath();
    g.moveTo(cx - 17, my + 2);
    g.quadraticCurveTo(cx - 8, my - 5, cx, my - 2);
    g.quadraticCurveTo(cx + 8, my - 5, cx + 17, my + 2);
    g.quadraticCurveTo(cx + 8, my + 4.5, cx, my + 2.5);
    g.quadraticCurveTo(cx - 8, my + 4.5, cx - 17, my + 2);
    g.closePath();
    fillAndStroke(g, hp.base, 2.8, INK);
  }

  if (effective.facialHair === 'jenggot_tipis') {
    g.beginPath();
    g.moveTo(cx - 12, chinY - 12);
    g.quadraticCurveTo(cx, chinY - 9, cx + 12, chinY - 12);
    g.quadraticCurveTo(cx + 11, chinY + 2, cx, chinY + 3);
    g.quadraticCurveTo(cx - 11, chinY + 2, cx - 12, chinY - 12);
    g.closePath();
    fillAndStroke(g, hp.base, 3.0, INK);
  }

  if (effective.facialHair === 'jenggot_penuh') {
    const bw = jawHalfW + 3;
    g.beginPath();
    g.moveTo(cx - bw, eyeY + 12);
    g.bezierCurveTo(cx - bw - 2, chinY - 8, cx - 26, chinY + 8, cx, chinY + 9);
    g.bezierCurveTo(cx + 26, chinY + 8, cx + bw + 2, chinY - 8, cx + bw, eyeY + 12);
    g.lineTo(cx + bw - 10, eyeY + 16);
    g.quadraticCurveTo(cx + 22, chinY - 14, cx + 16, my);
    g.quadraticCurveTo(cx, my - 5, cx - 16, my);
    g.quadraticCurveTo(cx - 22, chinY - 14, cx - bw + 10, eyeY + 16);
    g.closePath();
    fillAndStroke(g, hp.base, 3.6, INK);

    // Bukaan bibir rapi di tengah jenggot penuh — tetap mematuhi mouthStyle & mouthScale!
    const mouthY = eyeY + 32;
    const ms = Number(effective.mouthScale) || 0;
    const openRx = ms === -1 ? 12 : ms === 1 ? 22 : 16;
    g.beginPath();
    g.ellipse(cx, mouthY + 1, openRx, 8.5, 0, 0, Math.PI * 2);
    g.fillStyle = sp.base;
    g.fill();
    drawMouthShape(g, effective, head, cx, mouthY, 0.85);
  }
}

// ============================================================
// LAYER 8: RAMBUT DEPAN & PONI (19 GAYA REFERENSI BERSIH & IKONIK)
// ============================================================
function drawTempleGrayAccents(g, effective, head) {
  if (effective.hairGrayingStage !== 'uban_parsial') return;
  const { cx, halfW, earY } = head;
  setStrokeStyle(g, 3.2, '#C8CDD6');
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + dir * (halfW + 1), earY - 26);
    g.lineTo(cx + dir * (halfW - 1), earY - 14);
    g.stroke();
  }
}

function drawSideWispsForUpdo(g, hp, head) {
  const { cx, halfW, earY } = head;
  for (const dir of [-1, 1]) {
    setStrokeStyle(g, 2.5, INK);
    g.beginPath();
    g.moveTo(cx + dir * (halfW - 2), earY - 12);
    g.bezierCurveTo(cx + dir * (halfW + 4), earY + 2, cx + dir * (halfW + 6), earY + 14, cx + dir * (halfW - 3), earY + 22);
    g.stroke();
  }
}

function drawBraidChain(g, hp, x, startY, segments, dir) {
  const segH = 13.0;
  const segW = 11.2;
  for (let i = 0; i < segments; i++) {
    const y = startY + i * segH;
    const tilt = (i % 2 === 0 ? 1 : -1) * 0.36;
    const ox = (i % 2 === 0 ? -2.0 : 2.0) * dir;
    g.beginPath();
    g.ellipse(x + ox, y, segW, 8.8, tilt, 0, Math.PI * 2);
    fillAndStroke(g, hp.base, 3.0, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(x + ox - 5, y - 1.5);
      g.quadraticCurveTo(x + ox, y + 3.2, x + ox + 5, y - 1);
      g.stroke();
    }, 1.8);
  }

  const tieY = startY + segments * segH - 2;
  drawRoundedRectPath(g, x - 8.5, tieY - 3.0, 17, 6.0, 3.0);
  fillAndStroke(g, '#3A3E4C', 2.2, INK);

  g.beginPath();
  g.moveTo(x - 7.5, tieY + 3.0);
  g.quadraticCurveTo(x - 10, tieY + 14, x, tieY + 21);
  g.quadraticCurveTo(x + 10, tieY + 14, x + 7.5, tieY + 3.0);
  g.closePath();
  fillAndStroke(g, hp.base, 3.0, INK);
}

function drawLayerFrontHair(g, effective, head) {
  if (effective.isHijab || !effective.showFrontHair) return;
  const hp = effective.palettes.hair;
  const sp = effective.palettes.skin;
  const { cx, halfW, topY, earY, eyeY, chinY } = head;
  const cut = effective.haircut;

  // Peci: pangkas bagian atas, tampilkan cambang samping rapi di bawah peci
  if (effective.trimTopHairForPeci) {
    for (const dir of [-1, 1]) {
      const sx = cx + dir * (halfW - 2);
      g.beginPath();
      g.moveTo(sx - dir * 5, topY + 26);
      g.lineTo(sx + dir * 4, topY + 26);
      g.quadraticCurveTo(sx + dir * 5, earY - 8, sx + dir * 1, earY - 4);
      g.lineTo(sx - dir * 4, earY - 10);
      g.closePath();
      fillAndStroke(g, hp.base, 3.6, INK);
    }
    return;
  }

  // Bayi tipis: jambul lucu melengkung
  if (cut === 'bayi_tipis') {
    g.beginPath();
    g.moveTo(cx - 8, topY + 2);
    g.bezierCurveTo(cx - 12, topY - 18, cx + 14, topY - 20, cx + 12, topY - 2);
    g.bezierCurveTo(cx + 10, topY + 6, cx - 2, topY + 4, cx + 2, topY - 4);
    setStrokeStyle(g, 5.2, hp.base === '#1C1B22' ? INK : hp.base);
    g.stroke();
    return;
  }

  // Plontos (Botak): kilau halus di dahi atas
  if (cut === 'botak') {
    setStrokeStyle(g, 3.4, 'rgba(255, 255, 255, 0.55)');
    g.beginPath();
    g.arc(cx - 14, topY + 20, 14, Math.PI * 1.12, Math.PI * 1.48);
    g.stroke();
    return;
  }

  // =========================================================================
  // 2. BUZZ CUT / CEPAK (Referensi 1 #2): cepak super bersih + fade halus pelipis!
  // =========================================================================
  if (cut === 'cepak') {
    const hw = halfW + 2.5;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.bezierCurveTo(cx - hw - 1, topY + 22, cx - hw * 0.72, topY - 7, cx, topY - 8);
    g.bezierCurveTo(cx + hw * 0.72, topY - 7, cx + hw + 1, topY + 22, cx + halfW - 1, earY - 10);
    g.lineTo(cx + halfW - 6, earY - 16);
    g.quadraticCurveTo(cx + halfW - 8, topY + 22, cx + 28, topY + 19);
    g.quadraticCurveTo(cx, topY + 17, cx - 28, topY + 19);
    g.quadraticCurveTo(cx - halfW + 8, topY + 22, cx - halfW + 6, earY - 16);
    g.closePath();

    if (typeof g.createLinearGradient === 'function') {
      const grad = g.createLinearGradient(0, topY - 8, 0, earY - 8);
      grad.addColorStop(0, hp.base);
      grad.addColorStop(0.56, hp.base);
      grad.addColorStop(0.92, sp.shadow);
      grad.addColorStop(1, sp.base);
      g.fillStyle = grad;
    } else {
      g.fillStyle = hp.base;
    }
    g.fill();

    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 22, topY + 2);
      g.quadraticCurveTo(cx, topY - 3, cx + 22, topY + 2);
      g.stroke();
    }, 2.4);

    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.bezierCurveTo(cx - hw - 1, topY + 22, cx - hw * 0.72, topY - 7, cx, topY - 8);
    g.bezierCurveTo(cx + hw * 0.72, topY - 7, cx + hw + 1, topY + 22, cx + halfW - 1, earY - 10);
    setStrokeStyle(g, STROKE_HAIR, INK);
    g.stroke();

    setStrokeStyle(g, 2.0, hp.outline || INK);
    g.beginPath();
    g.moveTo(cx - halfW + 6, earY - 16);
    g.quadraticCurveTo(cx - halfW + 8, topY + 22, cx - 28, topY + 19);
    g.quadraticCurveTo(cx, topY + 17, cx + 28, topY + 19);
    g.quadraticCurveTo(cx + halfW - 8, topY + 22, cx + halfW - 6, earY - 16);
    g.stroke();
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 3. FRENCH CROP (Referensi 1 #3): mahkota membulat lembut + poni rata pendek bergerigi halus + fade!
  // =========================================================================
  if (cut === 'french_crop') {
    const hw = halfW + 5;
    const fringeY = topY + 29;

    // Fade pelipis halus di sisi atas telinga
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + dir * (halfW - 1), earY - 10);
      g.lineTo(cx + dir * (halfW + 1), topY + 34);
      g.lineTo(cx + dir * (halfW - 9), topY + 34);
      g.lineTo(cx + dir * (halfW - 6), earY - 16);
      g.closePath();
      g.fillStyle = sp.shadow;
      g.globalAlpha = 0.7;
      g.fill();
      g.fillStyle = hp.shadow;
      g.globalAlpha = 0.42;
      g.fill();
      g.globalAlpha = 1;
    }

    // Mahkota membulat natural + poni micro-choppy rapi persis Referensi 1 #3!
    g.beginPath();
    g.moveTo(cx - halfW + 2, earY - 16);
    g.bezierCurveTo(cx - hw - 1, topY + 24, cx - hw + 2, topY - 4, cx - 26, topY - 14);
    g.quadraticCurveTo(cx - 10, topY - 18, cx, topY - 16);
    g.quadraticCurveTo(cx + 12, topY - 19, cx + 28, topY - 13);
    g.bezierCurveTo(cx + hw - 2, topY - 4, cx + hw + 1, topY + 24, cx + halfW - 2, earY - 16);
    g.lineTo(cx + halfW - 8, fringeY);
    // Poni pendek lurus dengan 8 takik halus (±3px)
    const notches = [38, 30, 22, 14, 6, -2, -10, -18, -26, -34, -42];
    for (let i = 0; i < notches.length; i++) {
      g.lineTo(cx + notches[i], fringeY + (i % 2 === 0 ? 3.2 : -2.6));
    }
    g.lineTo(cx - halfW + 8, fringeY);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      for (const tx of [-28, -12, 4, 20, 32]) {
        g.beginPath();
        g.moveTo(cx + tx, topY + 6);
        g.lineTo(cx + tx + 1, fringeY - 5);
        g.stroke();
      }
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 24, topY + 2);
      g.quadraticCurveTo(cx, topY - 7, cx + 24, topY + 2);
      g.stroke();
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 4. TWO-BLOCK / BELAH TENGAH (Referensi 1 #4): tirai simetris halus + undercut tipis!
  // =========================================================================
  if (cut === 'two_block') {
    const hw = halfW + 13;
    const bangY = eyeY - 18;

    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + dir * (halfW - 1), earY - 8);
      g.lineTo(cx + dir * (halfW + 1), earY - 24);
      g.lineTo(cx + dir * (halfW - 7), earY - 24);
      g.lineTo(cx + dir * (halfW - 5), earY - 10);
      g.closePath();
      fillAndStroke(g, hp.shadow, 2.8, INK);
    }

    g.beginPath();
    g.moveTo(cx - halfW - 3, earY - 14);
    g.bezierCurveTo(cx - hw - 5, topY + 34, cx - hw - 1, topY - 4, cx - 26, topY - 17);
    g.quadraticCurveTo(cx - 10, topY - 21, cx, topY - 12);
    g.quadraticCurveTo(cx + 10, topY - 21, cx + 26, topY - 17);
    g.bezierCurveTo(cx + hw + 1, topY - 4, cx + hw + 5, topY + 34, cx + halfW + 3, earY - 14);
    g.quadraticCurveTo(cx + halfW - 6, bangY + 6, cx + 26, bangY + 2);
    g.quadraticCurveTo(cx + 14, bangY - 1, cx + 8, bangY - 12);
    g.quadraticCurveTo(cx + 4, topY + 22, cx, topY + 13);
    g.quadraticCurveTo(cx - 4, topY + 22, cx - 8, bangY - 12);
    g.quadraticCurveTo(cx - 14, bangY - 1, cx - 26, bangY + 2);
    g.quadraticCurveTo(cx - halfW + 6, bangY + 6, cx - halfW - 3, earY - 14);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx, topY - 12);
      g.lineTo(cx, topY + 13);
      g.stroke();
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 6, topY + 4);
        g.quadraticCurveTo(cx + dir * 24, topY + 12, cx + dir * 36, bangY - 2);
        g.stroke();
      }
    }, 2.2);
    drawHairShine(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 12, topY - 6);
        g.quadraticCurveTo(cx + dir * 30, topY - 4, cx + dir * 44, topY + 14);
        g.stroke();
      }
    }, 2.8);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 5. SIDE PART / BELAH SAMPING (Referensi 1 #5): sisir samping elegan rapi!
  // =========================================================================
  if (cut === 'side_part') {
    const hw = halfW + 8;
    const partX = cx + 28;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.bezierCurveTo(cx - hw - 3, topY + 26, cx - hw + 2, topY - 6, cx - 22, topY - 16);
    g.bezierCurveTo(cx + 2, topY - 22, cx + 24, topY - 16, partX + 4, topY - 5);
    g.quadraticCurveTo(cx + hw + 2, topY - 3, cx + hw + 1, topY + 28);
    g.lineTo(cx + halfW - 1, earY - 10);
    g.lineTo(cx + halfW - 6, earY - 22);
    g.quadraticCurveTo(cx + halfW - 8, topY + 26, partX, topY + 18);
    g.quadraticCurveTo(cx + 8, topY + 26, cx - 26, topY + 22);
    g.quadraticCurveTo(cx - halfW + 8, topY + 26, cx - halfW + 6, earY - 20);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(partX + 3, topY - 5);
      g.quadraticCurveTo(partX - 4, topY + 6, partX, topY + 18);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 38, topY + 10);
      g.quadraticCurveTo(cx - 8, topY - 7, partX - 4, topY + 6);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 30, topY + 18);
      g.quadraticCurveTo(cx - 2, topY + 4, partX - 8, topY + 14);
      g.stroke();
    }, 2.2);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 32, topY + 2);
      g.quadraticCurveTo(cx - 6, topY - 12, cx + 20, topY - 7);
      g.stroke();
    }, 2.8);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 6. IKAL MENGEMBANG / CURLY (Referensi 1 #6): halo ikal rapat alami + poni ikal manis tanpa bola telinga!
  // =========================================================================
  if (cut === 'ikal') {
    const outerPuffs = [
      [cx - 52, topY + 34, 11],
      [cx - 56, topY + 18, 13.5],
      [cx - 48, topY + 2, 14.5],
      [cx - 32, topY - 10, 14.5],
      [cx - 12, topY - 15, 15],
      [cx + 12, topY - 15, 15],
      [cx + 32, topY - 10, 14.5],
      [cx + 48, topY + 2, 14.5],
      [cx + 56, topY + 18, 13.5],
      [cx + 52, topY + 34, 11]
    ];
    const bangPuffs = [
      [cx - 40, topY + 32, 9.5],
      [cx - 24, topY + 34, 10.5],
      [cx - 6, topY + 30, 10.5],
      [cx + 12, topY + 34, 10.5],
      [cx + 28, topY + 32, 10],
      [cx + 42, topY + 32, 9.5]
    ];

    // 1. Outline hitam menyatu mulus
    g.fillStyle = INK;
    for (const [px, py, r] of [...outerPuffs, ...bangPuffs]) {
      g.beginPath();
      g.arc(px, py, r + 4.0, 0, Math.PI * 2);
      g.fill();
    }
    // Cambang tipis turun rapi ke depan atas telinga (menyatu, bukan bola terpisah)
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + dir * (halfW - 1), topY + 32);
      g.lineTo(cx + dir * (halfW + 1), earY - 12);
      g.lineTo(cx + dir * (halfW - 6), earY - 16);
      g.lineTo(cx + dir * (halfW - 8), topY + 32);
      g.closePath();
      fillAndStroke(g, hp.base, 3.2, INK);
    }

    // 2. Isi warna utama menyatukan seluruh halo ikal
    g.fillStyle = hp.base;
    g.beginPath();
    g.ellipse(cx, topY + 10, halfW + 3, 24, 0, 0, Math.PI * 2);
    g.fill();
    for (const [px, py, r] of [...outerPuffs, ...bangPuffs]) {
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    }

    // 3. Spiral ikal halus & variatif di dalam mahkota (persis Referensi 1 #6!)
    g.save();
    setStrokeStyle(g, 2.0, hp.outline || INK);
    g.globalAlpha = 0.48;
    const spirals = [
      [cx - 38, topY + 10, 6.8, 0.2, 4.1],
      [cx - 18, topY - 2, 7.5, 1.1, 5.0],
      [cx + 6, topY - 4, 7.5, 0.5, 4.4],
      [cx + 30, topY + 6, 6.8, 1.4, 5.2],
      [cx - 24, topY + 24, 6.2, 0.8, 4.5],
      [cx + 2, topY + 18, 6.5, 2.0, 5.8],
      [cx + 22, topY + 24, 6.2, 0.4, 4.1],
      [cx - 46, topY + 24, 5.5, 1.2, 4.9],
      [cx + 46, topY + 24, 5.5, 0.6, 4.4]
    ];
    for (const [sx, sy, r, a0, a1] of spirals) {
      g.beginPath();
      g.arc(sx, sy, r, a0, a1);
      g.stroke();
    }
    g.restore();

    drawHairShine(g, hp, () => {
      for (const [sx, sy, r] of [[cx - 24, topY - 6, 6.5], [cx + 2, topY - 10, 7], [cx + 26, topY - 6, 6.5]]) {
        g.beginPath();
        g.arc(sx, sy, r, 3.4, 5.4);
        g.stroke();
      }
    }, 2.2);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 7. SPIKY / JABRIK (Referensi 1 #7): helai melengkung dinamis naik rapi!
  // =========================================================================
  if (cut === 'spiky') {
    const hw = halfW + 6;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.quadraticCurveTo(cx - halfW - 3, topY + 34, cx - hw - 1, topY + 20);
    g.quadraticCurveTo(cx - hw - 9, topY + 10, cx - hw - 6, topY + 2);
    g.quadraticCurveTo(cx - 48, topY + 2, cx - 44, topY - 15);
    g.quadraticCurveTo(cx - 32, topY - 8, cx - 24, topY - 29);
    g.quadraticCurveTo(cx - 10, topY - 18, cx + 6, topY - 28);
    g.quadraticCurveTo(cx + 18, topY - 15, cx + 34, topY - 20);
    g.quadraticCurveTo(cx + 38, topY - 7, cx + 50, topY - 7);
    g.quadraticCurveTo(cx + hw + 6, topY + 4, cx + hw + 2, topY + 24);
    g.lineTo(cx + halfW - 1, earY - 10);
    g.lineTo(cx + halfW - 6, earY - 20);
    g.quadraticCurveTo(cx + halfW - 8, topY + 24, cx + 22, topY + 20);
    g.quadraticCurveTo(cx + 10, topY + 24, cx, topY + 18);
    g.quadraticCurveTo(cx - 12, topY + 24, cx - 24, topY + 20);
    g.quadraticCurveTo(cx - halfW + 8, topY + 24, cx - halfW + 6, earY - 20);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 22, topY - 20);
      g.quadraticCurveTo(cx - 16, topY - 2, cx - 10, topY + 12);
      g.moveTo(cx + 4, topY - 20);
      g.quadraticCurveTo(cx + 6, topY - 2, cx + 6, topY + 12);
      g.moveTo(cx + 30, topY - 14);
      g.quadraticCurveTo(cx + 26, topY + 2, cx + 22, topY + 12);
      g.stroke();
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 32, topY + 4);
      g.quadraticCurveTo(cx - 8, topY - 12, cx + 20, topY - 4);
      g.stroke();
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 8. MULLET SKENA (Referensi 1 #8): mahkota SHAGGY MEMBULAT BERTEKSTUR + poni choppy + ekor leher!
  // =========================================================================
  if (cut === 'mullet') {
    const hw = halfW + 5;
    const bangY = eyeY - 18;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 8);
    // Mahkota shaggy berhelai tipis mengikuti lengkung kepala (tidak kotak!) persis Referensi 1 #8!
    g.quadraticCurveTo(cx - hw - 1, topY + 28, cx - hw - 4, topY + 18);
    g.quadraticCurveTo(cx - hw + 2, topY + 12, cx - hw + 1, topY + 4);
    g.quadraticCurveTo(cx - 46, topY - 4, cx - 36, topY - 12);
    g.quadraticCurveTo(cx - 28, topY - 11, cx - 18, topY - 20);
    g.quadraticCurveTo(cx - 8, topY - 16, cx + 2, topY - 22);
    g.quadraticCurveTo(cx + 12, topY - 16, cx + 22, topY - 19);
    g.quadraticCurveTo(cx + 30, topY - 11, cx + 38, topY - 11);
    g.quadraticCurveTo(cx + 46, topY - 2, cx + hw - 1, topY + 5);
    g.quadraticCurveTo(cx + hw - 2, topY + 12, cx + hw + 4, topY + 18);
    g.quadraticCurveTo(cx + hw + 1, topY + 28, cx + halfW - 1, earY - 8);
    // Poni wispy choppy melengkung persis Referensi 1 #8
    g.lineTo(cx + halfW - 6, earY - 18);
    g.quadraticCurveTo(cx + 38, bangY + 4, cx + 30, bangY - 9);
    g.quadraticCurveTo(cx + 22, bangY + 7, cx + 14, bangY - 10);
    g.quadraticCurveTo(cx + 6, bangY + 7, cx - 2, bangY - 10);
    g.quadraticCurveTo(cx - 10, bangY + 7, cx - 20, bangY - 10);
    g.quadraticCurveTo(cx - 28, bangY + 7, cx - 36, bangY - 8);
    g.quadraticCurveTo(cx - 44, bangY + 4, cx - halfW + 6, earY - 18);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      for (const tx of [-28, -10, 8, 26]) {
        g.beginPath();
        g.moveTo(cx + tx, topY - 2);
        g.quadraticCurveTo(cx + tx + (tx < 0 ? -3 : 3), topY + 18, cx + tx, bangY - 6);
        g.stroke();
      }
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 28, topY + 2);
      g.quadraticCurveTo(cx, topY - 10, cx + 28, topY + 2);
      g.stroke();
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 9. GONDRONG (Referensi 1 #9): kubah belah tengah penuh membulat + mengalir sebahu bergelombang!
  // =========================================================================
  if (cut === 'gondrong') {
    const hw = halfW + 15;
    g.beginPath();
    g.moveTo(cx - hw + 2, chinY + 12);
    g.bezierCurveTo(cx - hw - 6, earY + 10, cx - hw - 2, topY + 14, cx - 44, topY - 10);
    g.bezierCurveTo(cx - 32, topY - 23, cx - 12, topY - 24, cx, topY - 15);
    g.bezierCurveTo(cx + 12, topY - 24, cx + 32, topY - 23, cx + 44, topY - 10);
    g.bezierCurveTo(cx + hw + 2, topY + 14, cx + hw + 6, earY + 10, cx + hw - 2, chinY + 12);
    g.quadraticCurveTo(cx + halfW + 6, chinY - 4, cx + halfW + 2, earY - 6);
    g.bezierCurveTo(cx + halfW - 2, eyeY - 14, cx + 22, topY + 24, cx, topY + 14);
    g.bezierCurveTo(cx - 22, topY + 24, cx - halfW + 2, eyeY - 14, cx - halfW - 2, earY - 6);
    g.quadraticCurveTo(cx - halfW - 6, chinY - 4, cx - hw + 2, chinY + 12);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx, topY - 15);
      g.lineTo(cx, topY + 14);
      g.stroke();
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 14, topY - 6);
        g.bezierCurveTo(cx + dir * 46, topY + 10, cx + dir * 58, earY - 8, cx + dir * 61, chinY + 4);
        g.stroke();
      }
    }, 2.1);
    drawHairShine(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 14, topY - 8);
        g.quadraticCurveTo(cx + dir * 36, topY - 2, cx + dir * 50, topY + 22);
        g.stroke();
      }
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 10. BOB PENDEK (Referensi 2 #1): kubah bulat mulus + bob C-curl dagu + poni samping!
  // =========================================================================
  if (cut === 'bob_pendek') {
    const hw = halfW + 15;
    const bobY = chinY + 9;
    g.beginPath();
    g.moveTo(cx - hw + 10, bobY);
    g.bezierCurveTo(cx - hw - 10, chinY - 6, cx - hw - 4, topY + 18, cx - 34, topY - 12);
    g.bezierCurveTo(cx - 18, topY - 22, cx + 18, topY - 22, cx + 34, topY - 12);
    g.bezierCurveTo(cx + hw + 4, topY + 18, cx + hw + 10, chinY - 6, cx + hw - 10, bobY);
    g.quadraticCurveTo(cx + halfW + 1, bobY - 5, cx + halfW + 1, earY - 2);
    g.quadraticCurveTo(cx + halfW - 6, topY + 40, cx + 16, topY + 20);
    g.quadraticCurveTo(cx + 6, topY + 38, cx - 6, eyeY - 20);
    g.quadraticCurveTo(cx - 26, eyeY - 16, cx - halfW + 2, earY - 16);
    g.quadraticCurveTo(cx - halfW - 1, earY + 10, cx - halfW - 1, bobY - 5);
    g.quadraticCurveTo(cx - halfW - 6, bobY + 2, cx - hw + 10, bobY);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx + 18, topY);
      g.quadraticCurveTo(cx - 4, topY + 20, cx - 34, eyeY - 21);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + 22, topY + 10);
      g.quadraticCurveTo(cx + 50, topY + 32, cx + hw - 6, chinY - 6);
      g.stroke();
    }, 2.1);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 32, topY);
      g.quadraticCurveTo(cx - 4, topY - 13, cx + 26, topY - 4);
      g.stroke();
    }, 2.8);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 11. KUNCIR KUDA (Referensi 2 #2) & 15. CEPOL ATAS (Referensi 2 #6):
  //     mahkota licin rapi ditarik ke belakang + 2 helai tipis manis di depan telinga!
  // =========================================================================
  if (cut === 'kuncir_kuda' || cut === 'cepol_atas') {
    const hw = halfW + 5;
    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.bezierCurveTo(cx - hw - 2, topY + 20, cx - hw * 0.76, topY - 12, cx, topY - 14);
    g.bezierCurveTo(cx + hw * 0.76, topY - 12, cx + hw + 2, topY + 20, cx + halfW - 1, earY - 10);
    g.lineTo(cx + halfW - 5, earY - 18);
    g.quadraticCurveTo(cx + halfW - 6, topY + 26, cx + 18, topY + 19);
    g.quadraticCurveTo(cx, topY + 16, cx - 18, topY + 19);
    g.quadraticCurveTo(cx - halfW + 6, topY + 26, cx - halfW + 5, earY - 18);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      for (const ox of [-24, -8, 10, 26]) {
        g.beginPath();
        g.moveTo(cx + ox, topY + 18);
        g.quadraticCurveTo(cx + ox * 0.65, topY + 2, cx + (cut === 'kuncir_kuda' ? 14 : 0) + ox * 0.25, topY - 10);
        g.stroke();
      }
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 26, topY + 2);
      g.quadraticCurveTo(cx, topY - 7, cx + 26, topY + 2);
      g.stroke();
    }, 2.6);

    drawSideWispsForUpdo(g, hp, head);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 12. LURUS PANJANG (Referensi 2 #3): kubah melengkung halus + belah tengah lembut + jatuh di DEPAN BAHU!
  // =========================================================================
  if (cut === 'lurus_panjang') {
    const hw = halfW + 12;
    const botY = AVATAR_GRID_SIZE + 4;
    g.beginPath();
    g.moveTo(cx - hw - 8, botY);
    g.bezierCurveTo(cx - hw - 4, 174, cx - hw - 1, topY + 42, cx - hw + 8, topY + 12);
    g.bezierCurveTo(cx - hw + 18, topY - 14, cx - 28, topY - 22, cx, topY - 22);
    g.bezierCurveTo(cx + 28, topY - 22, cx + hw - 18, topY - 14, cx + hw - 8, topY + 12);
    g.bezierCurveTo(cx + hw + 1, topY + 42, cx + hw + 4, 174, cx + hw + 8, botY);
    g.lineTo(cx + halfW - 10, botY);
    g.bezierCurveTo(cx + halfW - 6, 200, cx + halfW + 1, chinY - 4, cx + halfW - 1, earY - 14);
    g.bezierCurveTo(cx + halfW - 4, topY + 46, cx + 20, topY + 22, cx, topY + 10);
    g.bezierCurveTo(cx - 20, topY + 22, cx - halfW + 4, topY + 46, cx - halfW + 1, earY - 14);
    g.bezierCurveTo(cx - halfW - 1, chinY - 4, cx - halfW + 6, 200, cx - halfW + 10, botY);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    // Garis belahan tengah halus persis Referensi 2 #3
    setStrokeStyle(g, 1.5, sp.shadow);
    g.beginPath();
    g.moveTo(cx, topY - 17);
    g.lineTo(cx, topY + 10);
    g.stroke();

    drawHairStrand(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 24, topY + 4);
        g.bezierCurveTo(cx + dir * 55, topY + 40, cx + dir * 58, 170, cx + dir * 58, botY - 8);
        g.stroke();
      }
    }, 2.1);
    drawHairShine(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 12, topY - 8);
        g.quadraticCurveTo(cx + dir * 34, topY, cx + dir * 46, topY + 26);
        g.stroke();
      }
    }, 2.6);
    return;
  }

  // =========================================================================
  // 13. IKAL BERGELOMBANG / LONG WAVY (Referensi 2 #4): kubah penuh + gelombang S-wave rapat tanpa celah pelipis!
  // =========================================================================
  if (cut === 'gelombang') {
    const hw = halfW + 16;
    const botY = AVATAR_GRID_SIZE + 4;
    g.beginPath();
    g.moveTo(cx - hw - 10, botY);
    g.bezierCurveTo(cx - hw + 6, 232, cx - hw - 20, 208, cx - hw - 10, 182);
    g.bezierCurveTo(cx - hw + 6, 152, cx - hw - 10, 114, cx - hw + 4, topY + 30);
    g.bezierCurveTo(cx - hw + 12, topY - 8, cx - 30, topY - 22, cx - 4, topY - 21);
    g.bezierCurveTo(cx + 20, topY - 24, cx + hw - 10, topY - 10, cx + hw - 4, topY + 30);
    g.bezierCurveTo(cx + hw + 10, 114, cx + hw - 6, 152, cx + hw + 10, 182);
    g.bezierCurveTo(cx + hw + 20, 208, cx + hw - 6, 232, cx + hw + 10, botY);
    g.lineTo(cx + halfW - 14, botY);
    g.bezierCurveTo(cx + halfW - 4, 224, cx + halfW - 18, 198, cx + halfW - 4, 174);
    g.bezierCurveTo(cx + halfW + 2, 152, cx + halfW - 4, earY - 4, cx + halfW - 4, eyeY - 12);
    g.bezierCurveTo(cx + 38, topY + 26, cx + 16, topY + 18, cx - 4, topY + 12);
    g.bezierCurveTo(cx - 24, topY + 22, cx - halfW + 6, topY + 38, cx - halfW + 4, eyeY - 12);
    g.bezierCurveTo(cx - halfW + 4, earY - 4, cx - halfW - 2, 152, cx - halfW + 4, 174);
    g.bezierCurveTo(cx - halfW + 18, 198, cx - halfW + 4, 224, cx - halfW + 14, botY);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 22, topY + 6);
        g.bezierCurveTo(cx + dir * 56, topY + 36, cx + dir * 46, 148, cx + dir * 62, 182);
        g.bezierCurveTo(cx + dir * 70, 208, cx + dir * 48, 228, cx + dir * 58, botY - 8);
        g.stroke();
      }
    }, 2.2);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 32, topY + 2);
      g.bezierCurveTo(cx - 12, topY - 12, cx + 12, topY - 12, cx + 32, topY + 2);
      g.stroke();
    }, 2.6);
    return;
  }

  // =========================================================================
  // 14. KEPANG DUA / TWIN BRAIDS (Referensi 2 #5): mahkota belah tengah + 2 kepang rapat di dada!
  // =========================================================================
  if (cut === 'kepang_dua') {
    const hw = halfW + 8;
    drawBraidChain(g, hp, cx - 44, chinY - 4, 6, -1);
    drawBraidChain(g, hp, cx + 44, chinY - 4, 6, 1);

    g.beginPath();
    g.moveTo(cx - halfW + 1, earY - 10);
    g.bezierCurveTo(cx - hw - 2, topY + 26, cx - hw * 0.78, topY - 14, cx, topY - 16);
    g.bezierCurveTo(cx + hw * 0.78, topY - 14, cx + hw + 2, topY + 26, cx + halfW - 1, earY - 10);
    g.lineTo(cx + halfW - 4, earY - 18);
    g.quadraticCurveTo(cx + 34, topY + 44, cx + 18, eyeY - 19);
    g.quadraticCurveTo(cx + 10, topY + 34, cx, topY + 14);
    g.quadraticCurveTo(cx - 10, topY + 34, cx - 18, eyeY - 19);
    g.quadraticCurveTo(cx - 34, topY + 44, cx - halfW + 4, earY - 18);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx, topY - 16);
      g.lineTo(cx, topY + 14);
      g.stroke();
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 10, topY - 4);
        g.quadraticCurveTo(cx + dir * 32, topY + 10, cx + dir * 44, topY + 36);
        g.stroke();
      }
    }, 2.1);
    drawHairShine(g, hp, () => {
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 12, topY - 6);
        g.quadraticCurveTo(cx + dir * 28, topY, cx + dir * 40, topY + 18);
        g.stroke();
      }
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 16. PONI DEPAN / BLUNT BANGS (Referensi 2 #8): kubah melengkung halus + poni rata + rambut depan bahu!
  // =========================================================================
  if (cut === 'poni_depan') {
    const hw = halfW + 12;
    const bangY = eyeY - 20;
    const botY = 238;

    g.beginPath();
    g.moveTo(cx - hw - 2, botY);
    g.bezierCurveTo(cx - hw - 4, 174, cx - hw - 1, topY + 42, cx - hw + 8, topY + 12);
    g.bezierCurveTo(cx - hw + 18, topY - 14, cx - 28, topY - 22, cx, topY - 22);
    g.bezierCurveTo(cx + 28, topY - 22, cx + hw - 18, topY - 14, cx + hw - 8, topY + 12);
    g.bezierCurveTo(cx + hw + 1, topY + 42, cx + hw + 4, 174, cx + hw + 2, botY);
    g.quadraticCurveTo(cx + halfW - 6, botY + 4, cx + halfW - 10, botY - 8);
    g.bezierCurveTo(cx + halfW - 8, 190, cx + halfW + 1, chinY - 4, cx + halfW - 1, earY - 14);
    g.lineTo(cx + halfW - 5, bangY + 2);
    g.lineTo(cx + 22, bangY + 2);
    g.lineTo(cx + 18, bangY - 5);
    g.lineTo(cx + 14, bangY + 2);
    g.lineTo(cx - 2, bangY + 2);
    g.lineTo(cx - 6, bangY - 5);
    g.lineTo(cx - 10, bangY + 2);
    g.lineTo(cx - 26, bangY + 2);
    g.lineTo(cx - 30, bangY - 5);
    g.lineTo(cx - 34, bangY + 2);
    g.lineTo(cx - halfW + 5, bangY + 2);
    g.lineTo(cx - halfW + 1, earY - 14);
    g.bezierCurveTo(cx - halfW - 1, chinY - 4, cx - halfW + 8, 190, cx - halfW + 10, botY - 8);
    g.quadraticCurveTo(cx - halfW + 6, botY + 4, cx - hw - 2, botY);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      for (const tx of [-28, -8, 14, 32]) {
        g.beginPath();
        g.moveTo(cx + tx, topY + 2);
        g.lineTo(cx + tx, bangY - 4);
        g.stroke();
      }
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 55, earY - 10);
        g.lineTo(cx + dir * 55, botY - 10);
        g.stroke();
      }
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 34, topY + 4);
      g.quadraticCurveTo(cx, topY - 7, cx + 34, topY + 4);
      g.stroke();
    }, 2.6);
    return;
  }

  // =========================================================================
  // 17. WOLF CUT (Referensi 2 #9): shaggy berlayer organik + helai pipi melengkung lembut!
  // =========================================================================
  if (cut === 'wolf_cut') {
    const hw = halfW + 12;
    const bangY = eyeY - 17;
    g.beginPath();
    g.moveTo(cx - hw + 4, chinY - 6);
    g.quadraticCurveTo(cx - hw - 8, earY + 12, cx - hw - 10, earY + 6);
    g.quadraticCurveTo(cx - hw, earY - 2, cx - hw - 10, earY - 18);
    g.bezierCurveTo(cx - hw + 2, topY + 22, cx - hw + 10, topY - 8, cx - 26, topY - 16);
    g.quadraticCurveTo(cx - 10, topY - 21, cx, topY - 16);
    g.quadraticCurveTo(cx + 10, topY - 21, cx + 26, topY - 16);
    g.bezierCurveTo(cx + hw - 10, topY - 8, cx + hw - 2, topY + 22, cx + hw + 10, earY - 18);
    g.quadraticCurveTo(cx + hw, earY - 2, cx + hw + 10, earY + 6);
    g.quadraticCurveTo(cx + hw + 8, earY + 12, cx + hw - 4, chinY - 6);
    // Poni wispy shaggy melengkung lembut persis Referensi 2 #9!
    g.quadraticCurveTo(cx + halfW + 2, earY + 4, cx + halfW - 3, earY - 14);
    g.quadraticCurveTo(cx + 38, bangY + 4, cx + 28, bangY - 10);
    g.quadraticCurveTo(cx + 20, bangY + 6, cx + 10, bangY - 6);
    g.quadraticCurveTo(cx + 4, topY + 22, cx, topY + 20);
    g.quadraticCurveTo(cx - 6, bangY + 8, cx - 14, bangY - 8);
    g.quadraticCurveTo(cx - 24, bangY + 6, cx - 32, bangY - 8);
    g.quadraticCurveTo(cx - 42, bangY + 4, cx - halfW + 3, earY - 14);
    g.quadraticCurveTo(cx - halfW - 2, earY + 4, cx - hw + 4, chinY - 6);
    g.closePath();
    fillAndStroke(g, hp.base, STROKE_HAIR, INK);

    drawHairStrand(g, hp, () => {
      g.beginPath();
      g.moveTo(cx, topY - 15);
      g.lineTo(cx, topY + 19);
      g.stroke();
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + dir * 16, topY - 4);
        g.quadraticCurveTo(cx + dir * 42, topY + 14, cx + dir * 54, earY - 8);
        g.stroke();
      }
    }, 2.0);
    drawHairShine(g, hp, () => {
      g.beginPath();
      g.moveTo(cx - 30, topY + 2);
      g.quadraticCurveTo(cx, topY - 10, cx + 30, topY + 2);
      g.stroke();
    }, 2.6);
    drawTempleGrayAccents(g, effective, head);
    return;
  }

  // =========================================================================
  // 18. KRIBO NATURAL: garis dahi keriting lembut menyatu rapat dengan mahkota!
  // =========================================================================
  if (cut === 'kribo') {
    const bangY = topY + 26;
    g.beginPath();
    g.moveTo(cx - halfW - 4, earY - 10);
    g.quadraticCurveTo(cx - 40, bangY + 8, cx - 22, bangY - 2);
    g.quadraticCurveTo(cx, bangY + 8, cx + 22, bangY - 2);
    g.quadraticCurveTo(cx + 40, bangY + 8, cx + halfW + 4, earY - 10);
    g.quadraticCurveTo(cx + halfW + 12, topY + 4, cx + 44, topY - 16);
    g.quadraticCurveTo(cx, topY - 28, cx - 44, topY - 16);
    g.quadraticCurveTo(cx - halfW - 12, topY + 4, cx - halfW - 4, earY - 10);
    g.closePath();
    g.fillStyle = hp.base;
    g.fill();

    setStrokeStyle(g, 4.0, INK);
    g.beginPath();
    g.moveTo(cx - halfW, earY - 12);
    g.quadraticCurveTo(cx - 38, bangY + 8, cx - 22, bangY - 2);
    g.quadraticCurveTo(cx, bangY + 8, cx + 22, bangY - 2);
    g.quadraticCurveTo(cx + 38, bangY + 8, cx + halfW, earY - 12);
    g.stroke();
    return;
  }

  // =========================================================================
  // 1. DEFAULT ('lurus_pendek' — COMMA HAIR, Referensi 1 #1):
  //    mahkota bertekstur ringan + poni koma C-curve ikonik + celah dahi bersih!
  // =========================================================================
  const hw = halfW + 9;
  const bangY = eyeY - 17;
  g.beginPath();
  g.moveTo(cx - halfW + 1, earY - 8);
  g.bezierCurveTo(cx - hw - 2, earY - 22, cx - hw - 1, topY + 24, cx - hw + 2, topY + 12);
  g.quadraticCurveTo(cx - hw - 6, topY + 2, cx - 44, topY - 6);
  g.quadraticCurveTo(cx - 38, topY - 18, cx - 22, topY - 18);
  g.quadraticCurveTo(cx - 12, topY - 25, cx, topY - 19);
  g.quadraticCurveTo(cx + 14, topY - 25, cx + 28, topY - 16);
  g.quadraticCurveTo(cx + 44, topY - 12, cx + hw - 2, topY + 4);
  g.quadraticCurveTo(cx + hw + 7, topY + 10, cx + hw, topY + 20);
  g.bezierCurveTo(cx + hw + 2, topY + 32, cx + hw - 1, earY - 20, cx + halfW - 1, earY - 8);
  // Sisi kanan poni ringan -> celah dahi koma bersih terbuka -> poni koma C-curve!
  g.lineTo(cx + halfW - 6, earY - 18);
  g.quadraticCurveTo(cx + 38, bangY + 4, cx + 28, bangY - 8);
  g.quadraticCurveTo(cx + 22, topY + 26, cx + 10, topY + 16);
  // Celah dahi berbentuk kubah koma -> helai koma besar melengkung ke kanan-bawah
  g.quadraticCurveTo(cx - 4, topY + 18, cx + 4, bangY + 2);
  g.quadraticCurveTo(cx - 6, bangY + 7, cx - 14, bangY - 6);
  g.quadraticCurveTo(cx - 20, bangY + 6, cx - 30, bangY - 5);
  g.quadraticCurveTo(cx - 40, bangY + 6, cx - halfW + 5, earY - 18);
  g.closePath();
  fillAndStroke(g, hp.base, STROKE_HAIR, INK);

  drawHairStrand(g, hp, () => {
    g.beginPath();
    g.moveTo(cx - 18, topY - 8);
    g.quadraticCurveTo(cx - 6, topY + 8, cx + 2, bangY);
    g.stroke();
    g.beginPath();
    g.moveTo(cx + 12, topY - 8);
    g.quadraticCurveTo(cx + 24, topY + 4, cx + 34, bangY - 4);
    g.stroke();
  }, 2.1);
  drawHairShine(g, hp, () => {
    g.beginPath();
    g.moveTo(cx - 30, topY + 2);
    g.quadraticCurveTo(cx - 8, topY - 12, cx + 18, topY - 6);
    g.stroke();
  }, 2.6);
  drawTempleGrayAccents(g, effective, head);
}

// ============================================================
// LAYER 9: ANTING (TAMPIL DI SEMUA RAMBUT, SEMBUNYI HANYA DI HIJAB)
// ============================================================
function drawLayerEarrings(g, effective, head) {
  if (!effective.showEarrings || effective.isHijab) return;
  const { cx, halfW, earY } = head;
  const ey = earY + 13;

  for (const dir of [-1, 1]) {
    const ex = cx + dir * (halfW + 4);
    if (effective.earrings === 'bulat') {
      // Anting bulat emas mencolok & rapi
      g.beginPath();
      g.arc(ex, ey + 5, 6.8, 0, Math.PI * 2);
      setStrokeStyle(g, 4.4, INK);
      g.stroke();
      setStrokeStyle(g, 2.8, '#F2C94C');
      g.stroke();
    } else if (effective.earrings === 'stud') {
      // Anting tindik emas berkilau
      g.beginPath();
      g.arc(ex, ey, 4.2, 0, Math.PI * 2);
      fillAndStroke(g, '#F2C94C', 2.4, INK);
      g.beginPath();
      g.arc(ex - 1.2, ey - 1.2, 1.3, 0, Math.PI * 2);
      g.fillStyle = '#FFFFFF';
      g.fill();
    }
  }
}

// ============================================================
// LAYER 10: PENUTUP KEPALA (HIJAB 3 GAYA & PECI NUSANTARA)
// ============================================================
function drawLayerHeadwear(g, effective, head) {
  if (!effective.headwear || effective.headwear === 'none') return;
  const { cx, halfW, topY, chinY, shoulderTop } = head;

  if (effective.isPeci) {
    const pw = (halfW + 6) * 2;
    const px = cx - pw / 2;
    const py = topY - 22;
    const ph = 46;
    const pCol = effective.palettes.headwear.base;
    const pHi = effective.palettes.headwear.highlight;

    // Bentuk peci beludru klasik melengkung halus di atas dahi
    g.beginPath();
    g.moveTo(px + 12, py);
    g.quadraticCurveTo(cx, py - 4, px + pw - 12, py);
    g.quadraticCurveTo(px + pw, py, px + pw, py + 12);
    g.lineTo(px + pw - 2, py + ph - 4);
    g.quadraticCurveTo(cx, py + ph + 3, px + 2, py + ph - 4);
    g.lineTo(px, py + 12);
    g.quadraticCurveTo(px, py, px + 12, py);
    g.closePath();
    fillAndStroke(g, pCol, STROKE_MAIN, INK);

    // Kilau beludru lembut
    setStrokeStyle(g, 3.6, pHi);
    g.beginPath();
    g.moveTo(px + 22, py + 14);
    g.quadraticCurveTo(cx, py + 12, px + pw - 22, py + 14);
    g.stroke();
    return;
  }

  if (effective.isHijab) {
    const hp = effective.palettes.hijab;
    const outerW = halfW + (effective.headwear === 'hijab_bergo' ? 18 : 14);
    const domeTop = topY - 18;

    // 1. Ciput gelap lembut terlihat tipis di dahi atas (persis Referensi Cewek #7!)
    g.beginPath();
    g.moveTo(cx - halfW + 6, topY + 38);
    g.quadraticCurveTo(cx, topY + 21, cx + halfW - 6, topY + 38);
    g.lineTo(cx + halfW - 2, topY + 14);
    g.quadraticCurveTo(cx, topY - 2, cx - halfW + 2, topY + 14);
    g.closePath();
    g.fillStyle = hp.inner;
    g.fill();

    // 2. Kain utama hijab membingkai wajah + drape proporsional (baju di bahu tetap jelas terlihat!)
    const drapeY = effective.headwear === 'hijab_bergo' ? shoulderTop + 34 : shoulderTop + 32;
    const drapeW = effective.headwear === 'hijab_bergo' ? outerW + 10 : outerW + 4;

    g.beginPath();
    // Luar: mahkota membulat anggun -> sisi pipi -> bahu/dada
    g.moveTo(cx, domeTop);
    g.bezierCurveTo(cx + outerW * 0.72, domeTop, cx + outerW, topY + 10, cx + outerW, topY + 42);
    g.bezierCurveTo(cx + outerW + 2, chinY - 10, cx + drapeW, shoulderTop + 4, cx + drapeW - 6, drapeY - 8);
    if (effective.headwear === 'hijab_segiempat') {
      g.quadraticCurveTo(cx + 24, drapeY + 8, cx, drapeY + 14);
      g.quadraticCurveTo(cx - 24, drapeY + 8, cx - drapeW + 6, drapeY - 8);
    } else if (effective.headwear === 'hijab_pashmina') {
      g.bezierCurveTo(cx + 30, drapeY + 6, cx - 12, drapeY + 14, cx - drapeW - 4, drapeY - 2);
    } else {
      g.quadraticCurveTo(cx, drapeY + 14, cx - drapeW + 6, drapeY - 8);
    }
    g.bezierCurveTo(cx - drapeW, shoulderTop + 4, cx - outerW - 2, chinY - 10, cx - outerW, topY + 42);
    g.bezierCurveTo(cx - outerW, topY + 10, cx - outerW * 0.72, domeTop, cx, domeTop);
    g.closePath();

    // Lubang wajah (aturan evenodd) agar wajah bersih & kain membingkai rahang mulus
    g.moveTo(cx, topY + 18);
    g.bezierCurveTo(cx - halfW * 0.74, topY + 18, cx - halfW + 2, topY + 44, cx - halfW + 4, 128);
    g.bezierCurveTo(cx - halfW + 8, chinY - 6, cx - 18, chinY + 1, cx, chinY + 1);
    g.bezierCurveTo(cx + 18, chinY + 1, cx + halfW - 8, chinY - 6, cx + halfW - 4, 128);
    g.bezierCurveTo(cx + halfW - 2, topY + 44, cx + halfW * 0.74, topY + 18, cx, topY + 18);
    g.closePath();

    g.fillStyle = hp.base;
    g.fill('evenodd');

    // Lipatan kain tonal lembut di leher/dada
    setStrokeStyle(g, 3.2, hp.shadow);
    if (effective.headwear === 'hijab_pashmina') {
      g.beginPath();
      g.moveTo(cx + 42, chinY + 4);
      g.quadraticCurveTo(cx + 6, chinY + 24, cx - 50, drapeY - 6);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + 28, chinY + 18);
      g.quadraticCurveTo(cx - 4, chinY + 30, cx - 44, drapeY + 2);
      g.stroke();
    } else if (effective.headwear === 'hijab_bergo') {
      // Pet/visor lembut di dahi bergo
      g.beginPath();
      g.moveTo(cx - halfW + 2, topY + 24);
      g.quadraticCurveTo(cx, topY + 8, cx + halfW - 2, topY + 24);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(cx - 34, chinY + 14);
      g.quadraticCurveTo(cx, chinY + 24, cx + 34, chinY + 14);
      g.stroke();
    }

    // Outline luar hijab tebal + garis tepi dalam membingkai wajah
    g.beginPath();
    g.moveTo(cx, domeTop);
    g.bezierCurveTo(cx + outerW * 0.72, domeTop, cx + outerW, topY + 10, cx + outerW, topY + 42);
    g.bezierCurveTo(cx + outerW + 2, chinY - 10, cx + drapeW, shoulderTop + 4, cx + drapeW - 6, drapeY - 8);
    if (effective.headwear === 'hijab_segiempat') {
      g.quadraticCurveTo(cx + 24, drapeY + 8, cx, drapeY + 14);
      g.quadraticCurveTo(cx - 24, drapeY + 8, cx - drapeW + 6, drapeY - 8);
    } else if (effective.headwear === 'hijab_pashmina') {
      g.bezierCurveTo(cx + 30, drapeY + 6, cx - 12, drapeY + 14, cx - drapeW - 4, drapeY - 2);
    } else {
      g.quadraticCurveTo(cx, drapeY + 14, cx - drapeW + 6, drapeY - 8);
    }
    g.bezierCurveTo(cx - drapeW, shoulderTop + 4, cx - outerW - 2, chinY - 10, cx - outerW, topY + 42);
    g.bezierCurveTo(cx - outerW, topY + 10, cx - outerW * 0.72, domeTop, cx, domeTop);
    g.closePath();
    setStrokeStyle(g, STROKE_MAIN, INK);
    g.stroke();

    // Garis tepi bingkai wajah hijab + lipatan rapi di leher (persis Referensi Cewek #7)
    g.beginPath();
    g.moveTo(cx, topY + 18);
    g.bezierCurveTo(cx - halfW * 0.74, topY + 18, cx - halfW + 2, topY + 44, cx - halfW + 4, 128);
    g.bezierCurveTo(cx - halfW + 8, chinY - 6, cx - 18, chinY + 1, cx, chinY + 1);
    g.bezierCurveTo(cx + 18, chinY + 1, cx + halfW - 8, chinY - 6, cx + halfW - 4, 128);
    g.bezierCurveTo(cx + halfW - 2, topY + 44, cx + halfW * 0.74, topY + 18, cx, topY + 18);
    g.closePath();
    setStrokeStyle(g, 3.8, INK);
    g.stroke();

    if (effective.headwear === 'hijab_segiempat') {
      // Lipatan rapi melengkung di bawah dagu persis Hijab Segi Empat referensi
      setStrokeStyle(g, 3.0, INK);
      g.beginPath();
      g.moveTo(cx - 46, chinY + 4);
      g.quadraticCurveTo(cx - 4, chinY + 26, cx + 48, chinY + 14);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 32, drapeY - 12);
      g.quadraticCurveTo(cx + 4, drapeY - 2, cx + 38, drapeY - 16);
      g.stroke();
    }
  }
}

// ============================================================
// LAYER 11: KACAMATA VEKTOR RAMPING & TRANSPARAN
// ============================================================
function drawLayerEyewear(g, effective, head) {
  if (!effective.eyewear || effective.eyewear === 'none') return;
  const { cx, eyeY, halfW } = head;
  const gapX = 24 + (Number(effective.eyeGap) || 0) * 3.0;
  const lensW = 36;
  const lensH = 26;
  const ly = eyeY - 10;

  const isThin = effective.eyewear === 'tipis';
  const frameCol = isThin ? '#5A647A' : '#1D202A';
  const frameW = isThin ? 2.6 : 4.0;
  const lensFill = 'rgba(225, 242, 255, 0.28)';

  // Gagang samping tipis menuju telinga
  setStrokeStyle(g, isThin ? 2.4 : 3.4, frameCol);
  g.beginPath();
  g.moveTo(cx - gapX - lensW / 2, eyeY - 1);
  g.lineTo(cx - halfW - 1, eyeY + 1);
  g.moveTo(cx + gapX + lensW / 2, eyeY - 1);
  g.lineTo(cx + halfW + 1, eyeY + 1);
  g.stroke();

  // Jembatan hidung
  g.beginPath();
  g.moveTo(cx - gapX + lensW / 2, eyeY);
  g.quadraticCurveTo(cx, eyeY - 4, cx + gapX - lensW / 2, eyeY);
  g.stroke();

  // Dua lensa kiri & kanan
  for (const dir of [-1, 1]) {
    const lx = cx + dir * gapX - lensW / 2;
    if (effective.eyewear === 'bulat') {
      g.beginPath();
      g.ellipse(cx + dir * gapX, eyeY + 3, lensW * 0.50, lensH * 0.54, 0, 0, Math.PI * 2);
      fillAndStroke(g, lensFill, frameW, frameCol);
    } else if (effective.eyewear === 'kotak') {
      drawRoundedRectPath(g, lx, ly, lensW, lensH, 6);
      fillAndStroke(g, lensFill, frameW, frameCol);
    } else {
      // Kacamata tipis semi-rimless elegan
      drawRoundedRectPath(g, lx, ly + 1, lensW, lensH - 2, 7);
      g.fillStyle = lensFill;
      g.fill();
      setStrokeStyle(g, frameW, frameCol);
      g.beginPath();
      g.moveTo(lx + 2, ly + 4);
      g.quadraticCurveTo(lx + lensW / 2, ly, lx + lensW - 2, ly + 4);
      g.stroke();
      setStrokeStyle(g, 1.5, 'rgba(90, 100, 122, 0.55)');
      drawRoundedRectPath(g, lx, ly + 1, lensW, lensH - 2, 7);
      g.stroke();
    }

    // Kilau kaca diagonal lembut
    setStrokeStyle(g, 2.2, 'rgba(255, 255, 255, 0.65)');
    g.beginPath();
    g.moveTo(lx + 7, ly + 11);
    g.lineTo(lx + 13, ly + 5);
    g.stroke();
  }
}

/**
 * Fallback ringan bila dijalankan pada mock canvas uji yang hanya memiliki fillRect.
 */
function hasVectorApi(g) {
  return typeof g.beginPath === 'function'
    && typeof g.bezierCurveTo === 'function'
    && typeof g.arc === 'function';
}

function drawMinimalFallbackForMock(g, effective, opts = {}) {
  const fill = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (!opts.transparent) {
    fill(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE, opts.bgColor || POLAROID_BG_TOP);
  }
  const sp = effective.palettes.skin;
  const op = effective.palettes.outfit;
  const hp = effective.palettes.hair;
  fill(48, 178, 160, 78, op.base);
  fill(112, 154, 32, 34, sp.base);
  fill(74, 52, 108, 114, sp.base);
  fill(96, 108, 24, 14, INK);
  fill(136, 108, 24, 14, INK);
  fill(118, 146, 20, 4, INK);
  if (!effective.isHijab && effective.showFrontHair) {
    fill(68, 36, 120, 44, hp.base);
  }
  if (effective.isHijab && effective.palettes.hijab) {
    fill(62, 34, 132, 150, effective.palettes.hijab.base);
  }
}

/**
 * Menggambar seluruh 11 layer kartun vektor bertinta tegas ke konteks 2D `g` (256x256).
 */
export function drawEffectiveAppearance(g, effective, opts = {}) {
  if (!g || !effective) return;
  if ('imageSmoothingEnabled' in g) g.imageSmoothingEnabled = true;
  if (typeof g.clearRect === 'function') {
    g.clearRect(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE);
  }

  if (!hasVectorApi(g)) {
    drawMinimalFallbackForMock(g, effective, opts);
    return;
  }

  const head = buildHeadGeometry(effective);
  drawLayerBackground(g, effective, opts);
  drawLayerBackHair(g, effective, head);
  drawLayerBodyAndOutfit(g, effective, head);
  drawLayerHeadAndEars(g, effective, head);
  drawLayerAgeOverlay(g, effective, head);
  drawLayerFaceFeatures(g, effective, head);
  drawLayerFacialHair(g, effective, head);
  drawLayerFrontHair(g, effective, head);
  drawLayerEarrings(g, effective, head);
  drawLayerHeadwear(g, effective, head);
  drawLayerEyewear(g, effective, head);
}

function createOffscreenCanvas(size) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }
  return null;
}

/**
 * Merender avatar V2 ke elemen <canvas> target menggunakan LRU render cache (256x256 vektor tajam).
 */
export function renderAvatarToCanvas(canvas, avatarConfig, context = {}, opts = {}) {
  if (!canvas) return null;
  const effective = resolveEffectiveAppearance(avatarConfig, context);
  const size = AVATAR_GRID_SIZE;
  canvas.width = size;
  canvas.height = size;

  const g = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!g) return effective;
  if ('imageSmoothingEnabled' in g) g.imageSmoothingEnabled = true;

  const key = buildAppearanceCacheKey(effective, {
    size,
    transparent: Boolean(opts.transparent),
    bgColor: opts.bgColor || ''
  });

  const cachedCanvas = lruGet(canvasCache, key);
  if (cachedCanvas && typeof g.drawImage === 'function') {
    cacheHits += 1;
    if (typeof g.clearRect === 'function') g.clearRect(0, 0, size, size);
    g.drawImage(cachedCanvas, 0, 0);
    return effective;
  }

  cacheMisses += 1;
  const offscreen = createOffscreenCanvas(size);
  if (offscreen && typeof g.drawImage === 'function') {
    const offG = offscreen.getContext('2d');
    drawEffectiveAppearance(offG, effective, opts);
    lruSet(canvasCache, key, offscreen);
    if (typeof g.clearRect === 'function') g.clearRect(0, 0, size, size);
    g.drawImage(offscreen, 0, 0);
  } else {
    drawEffectiveAppearance(g, effective, opts);
  }

  return effective;
}

/**
 * Merender avatar V2 ke string data URL PNG (berbasis LRU cache) dengan resolusi vektor tajam.
 */
export function renderAvatarDataURL(avatarConfig, context = {}, size = 256, opts = {}) {
  const effective = resolveEffectiveAppearance(avatarConfig, context);
  const targetSize = Math.max(64, Math.min(512, Math.round(Number(size) || AVATAR_GRID_SIZE)));
  const key = buildAppearanceCacheKey(effective, {
    size: targetSize,
    transparent: Boolean(opts.transparent),
    bgColor: opts.bgColor || ''
  });

  const cached = lruGet(dataUrlCache, key);
  if (cached) {
    cacheHits += 1;
    return cached;
  }

  cacheMisses += 1;
  const baseCanvas = createOffscreenCanvas(AVATAR_GRID_SIZE);
  if (!baseCanvas || typeof baseCanvas.getContext !== 'function' || typeof baseCanvas.toDataURL !== 'function') {
    return '';
  }
  renderAvatarToCanvas(baseCanvas, avatarConfig, context, opts);

  let url = '';
  if (targetSize === AVATAR_GRID_SIZE) {
    url = baseCanvas.toDataURL('image/png');
  } else {
    const out = createOffscreenCanvas(targetSize);
    const outG = out && typeof out.getContext === 'function' ? out.getContext('2d') : null;
    if (outG && typeof out.toDataURL === 'function') {
      outG.imageSmoothingEnabled = true;
      outG.drawImage(baseCanvas, 0, 0, targetSize, targetSize);
      url = out.toDataURL('image/png');
    }
  }
  if (url) lruSet(dataUrlCache, key, url);
  return url;
}

/**
 * Helper markup <img> halus dari renderAvatarDataURL.
 */
export function renderAvatarImgHtml(avatarConfig, context = {}, size = 128, opts = {}) {
  const url = renderAvatarDataURL(avatarConfig, context, Math.max(128, size), opts);
  const pxSize = Math.max(24, Math.round(Number(size) || 128));
  const alt = String(opts.alt || 'Avatar Karakter').replace(/"/g, '&quot;');
  const cls = String(opts.className || 'avatar-v2-img').replace(/"/g, '&quot;');
  if (!url) return '';
  return `<img class="${cls}" src="${url}" width="${pxSize}" height="${pxSize}" alt="${alt}" />`;
}

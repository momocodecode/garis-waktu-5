// Modular Pixel Art Scene Composer untuk Banner Landmark 23 Kota Indonesia
// Resolusi internal mikro 160x44 px, image-rendering: pixelated, throttled 12-15 FPS.

import { getCity } from '../data/cities-data.js?v=v45';

export const BANNER_WIDTH = 160;
export const BANNER_HEIGHT = 44;
export const BANNER_FPS = 14;
export const FRAME_INTERVAL_MS = Math.round(1000 / BANNER_FPS);

export const SUPPORTED_LANDMARKS = [
  'monas',
  'tugu_pahlawan',
  'gedung_sate',
  'tugu_jogja',
  'lawang_sewu',
  'tugu_malang',
  'alun_madiun',
  'sawah_sumberrejo',
  'gunung_kalibening',
  'istana_maimun',
  'jembatan_ampera',
  'rumah_gadang',
  'jembatan_barelang',
  'pura_gapura',
  'rinjani_pantai',
  'pesisir_kupang',
  'kilang_balikpapan',
  'pasar_terapung',
  'tugu_khatulistiwa',
  'phinisi_losari',
  'jembatan_soekarno',
  'gong_perdamaian',
  'jembatan_youtefa'
];

const SKY_PALETTES = {
  dusk_metro: { bands: ['#1C2559', '#313F7C', '#5C4D8C', '#B65E79', '#F09A6E'], sun: '#FFD43B', sunX: 126, sunY: 13, stars: true, cloud: '#6F6399' },
  warm_day: { bands: ['#3D8EE6', '#65AEF2', '#95C9F9', '#CBE4FC', '#F7E7C6'], sun: '#FFE066', sunX: 132, sunY: 10, stars: false, cloud: '#FFFFFF' },
  cool_morning: { bands: ['#4C8CE0', '#7AB4F2', '#A8D3FA', '#D6ECFF', '#EEF7FF'], sun: '#FFF3BF', sunX: 28, sunY: 10, stars: false, cloud: '#FFFFFF' },
  golden_hour: { bands: ['#34427D', '#6E5A8A', '#C96D68', '#F29F58', '#FFD875'], sun: '#FFF3A1', sunX: 128, sunY: 16, stars: false, cloud: '#FAD390' },
  coastal_day: { bands: ['#2A85E0', '#53A8F2', '#86C8FA', '#BCE2FF', '#E4F4FF'], sun: '#FFE066', sunX: 124, sunY: 9, stars: false, cloud: '#FFFFFF' },
  sunny_calm: { bands: ['#4EA1EB', '#7CC0F5', '#A9D8FA', '#D5ECFF', '#F2FAFF'], sun: '#FFE066', sunX: 134, sunY: 9, stars: false, cloud: '#FFFFFF' },
  sunset_river: { bands: ['#2B2E66', '#64447A', '#B85469', '#EB8456', '#FFD071'], sun: '#FFE885', sunX: 122, sunY: 16, stars: true, cloud: '#F29F77' },
  coastal_dusk: { bands: ['#263A73', '#49639E', '#887CA8', '#DC8E75', '#FAD089'], sun: '#FFE066', sunX: 26, sunY: 15, stars: false, cloud: '#F6C79E' },
  twilight_sea: { bands: ['#152048', '#22356B', '#35538F', '#5176AD', '#7DA4CC'], sun: '#FFF3BF', sunX: 130, sunY: 10, stars: true, cloud: '#49689E' },
  sunset_bali: { bands: ['#382863', '#7E3D6E', '#CE585D', '#F38D53', '#FFD166'], sun: '#FFF099', sunX: 80, sunY: 20, stars: false, cloud: '#F8A978' },
  sunny_bright: { bands: ['#2E90EB', '#59B1F6', '#8BCEFB', '#C2E7FF', '#EBF7FF'], sun: '#FFE066', sunX: 80, sunY: 8, stars: false, cloud: '#FFFFFF' }
};

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawSky(g, theme, tick) {
  const pal = SKY_PALETTES[theme.sky] || SKY_PALETTES.sunny_calm;
  const bandH = [7, 7, 7, 7, 16];
  let curY = 0;
  for (let i = 0; i < pal.bands.length; i++) {
    px(g, 0, curY, BANNER_WIDTH, bandH[i], pal.bands[i]);
    // Pixel dither seam between sky bands
    if (i < pal.bands.length - 1) {
      const nextColor = pal.bands[i + 1];
      const seamY = curY + bandH[i] - 1;
      for (let x = (i % 2); x < BANNER_WIDTH; x += 2) {
        px(g, x, seamY, 1, 1, nextColor);
      }
    }
    curY += bandH[i];
  }

  // Stars on dusk/twilight skies
  if (pal.stars) {
    const starCoords = [[12, 4], [28, 7], [46, 3], [67, 6], [94, 4], [112, 8], [146, 5], [154, 9]];
    for (let i = 0; i < starCoords.length; i++) {
      const [sx, sy] = starCoords[i];
      const twinkle = ((tick + i * 5) % 18) < 12;
      px(g, sx, sy, 1, 1, twinkle ? '#FFF9DB' : '#9EB3E8');
    }
  }

  // Sun or Moon disc
  const sx = pal.sunX;
  const sy = pal.sunY;
  px(g, sx - 2, sy - 3, 5, 7, pal.sun);
  px(g, sx - 3, sy - 2, 7, 5, pal.sun);
  px(g, sx - 1, sy - 2, 3, 3, '#FFFDF0');

  if (theme.ambient === 'sun_rays') {
    const pulse = (tick % 16) < 8 ? 1 : 0;
    px(g, sx, sy - 5 - pulse, 1, 2, '#FFE066');
    px(g, sx - 6 - pulse, sy, 2, 1, '#FFE066');
    px(g, sx + 5 + pulse, sy, 2, 1, '#FFE066');
  }

  // Drifting retro-pixel clouds
  const cloudColor = pal.cloud;
  const clouds = [
    { x: 14, y: 6, w: 14, spd: 0.14 },
    { x: 64, y: 9, w: 18, spd: 0.10 },
    { x: 118, y: 5, w: 12, spd: 0.16 }
  ];
  for (const cl of clouds) {
    const cx = Math.floor((cl.x + tick * cl.spd) % (BANNER_WIDTH + 24)) - 18;
    px(g, cx, cl.y + 1, cl.w, 2, cloudColor);
    px(g, cx + 2, cl.y, cl.w - 4, 1, cloudColor);
    px(g, cx + 4, cl.y - 1, Math.max(3, cl.w - 9), 1, cloudColor);
  }
}

function drawMountainRange(g, colorBack, colorFront, baseY) {
  // Back ridge
  const peaksBack = [
    [0, 10, 26], [18, 14, 34], [46, 11, 30], [74, 15, 38], [108, 12, 34], [134, 10, 32]
  ];
  for (const [startX, h, w] of peaksBack) {
    for (let row = 0; row < h; row++) {
      const span = Math.max(2, Math.floor((w * (row + 1)) / h));
      const x = startX + Math.floor((w - span) / 2);
      px(g, x, baseY - h + row, span, 1, colorBack);
    }
  }
  // Front ridge
  const peaksFront = [
    [-4, 7, 30], [28, 9, 36], [66, 8, 34], [102, 10, 38], [136, 7, 30]
  ];
  for (const [startX, h, w] of peaksFront) {
    for (let row = 0; row < h; row++) {
      const span = Math.max(2, Math.floor((w * (row + 1)) / h));
      const x = startX + Math.floor((w - span) / 2);
      px(g, x, baseY - h + row, span, 1, colorFront);
    }
  }
}

function drawPalmTree(g, x, y, trunkColor = '#3E2B26', leafColor = '#1E5B3A') {
  px(g, x, y - 9, 2, 9, trunkColor);
  px(g, x - 1, y - 10, 2, 2, trunkColor);
  px(g, x - 5, y - 11, 5, 1, leafColor);
  px(g, x - 6, y - 10, 3, 1, leafColor);
  px(g, x + 1, y - 11, 5, 1, leafColor);
  px(g, x + 4, y - 10, 3, 1, leafColor);
  px(g, x - 3, y - 13, 6, 2, leafColor);
}

function drawWaterStrip(g, topY, height, baseColor, shimmerColor, tick) {
  px(g, 0, topY, BANNER_WIDTH, height, baseColor);
  for (let row = 0; row < height; row += 2) {
    const shift = Math.floor(tick * (0.4 + row * 0.08)) % 18;
    for (let x = -shift; x < BANNER_WIDTH; x += 18) {
      const segW = (row % 4 === 0) ? 5 : 3;
      px(g, x + (row * 3) % 10, topY + row, segW, 1, shimmerColor);
    }
  }
}

function drawNature(g, theme, tick) {
  const n = theme.nature || 'fields';
  const horizonY = 31;

  if (n === 'skyline') {
    const bldgs = [
      [4, 15, 9], [15, 20, 10], [27, 13, 8], [37, 23, 11], [50, 16, 9],
      [96, 18, 10], [108, 24, 11], [121, 15, 9], [132, 21, 10], [144, 14, 12]
    ];
    for (const [bx, bh, bw] of bldgs) {
      px(g, bx, horizonY - bh + 4, bw, bh, '#202B54');
      px(g, bx + 1, horizonY - bh + 3, bw - 2, 1, '#2D3C70');
      // Tiny lit windows
      for (let wy = horizonY - bh + 6; wy < horizonY + 1; wy += 3) {
        for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
          const blink = ((wx + wy + Math.floor(tick / 6)) % 5) !== 0;
          if (blink) px(g, wx, wy, 1, 1, '#FFE066');
        }
      }
    }
    px(g, 0, 34, BANNER_WIDTH, 10, '#1B2444');
    px(g, 0, 35, BANNER_WIDTH, 1, '#313F73');
    return;
  }

  if (n === 'harbor') {
    drawMountainRange(g, '#7398C9', '#4F74A8', 30);
    drawWaterStrip(g, 30, 14, '#2A63A8', '#80C2F7', tick);
    px(g, 0, 29, 52, 4, '#273859');
    px(g, 110, 29, 50, 4, '#273859');
    return;
  }

  if (n === 'hills' || n === 'mountains' || n === 'highland') {
    const back = n === 'highland' ? '#6D9DC5' : '#6A94C4';
    const front = n === 'highland' ? '#3C7A57' : '#356E52';
    drawMountainRange(g, back, front, 32);
    px(g, 0, 32, BANNER_WIDTH, 12, '#2D5E43');
    px(g, 0, 35, BANNER_WIDTH, 9, '#244C36');
    return;
  }

  if (n === 'volcano') {
    // Classic central-left volcanic cone (Merapi)
    for (let r = 0; r < 18; r++) {
      const w = 6 + r * 3;
      px(g, 32 - Math.floor(w / 2), 14 + r, w, 1, '#5A5585');
    }
    // Gentle volcanic smoke puff
    const puffShift = Math.floor((tick * 0.2) % 6);
    px(g, 31 + puffShift, 11, 4, 2, '#E8ECF7');
    px(g, 34 + puffShift, 9, 3, 2, '#F7F9FF');
    px(g, 0, 31, BANNER_WIDTH, 13, '#2D3A5E');
    px(g, 0, 34, BANNER_WIDTH, 10, '#202B4A');
    return;
  }

  if (n === 'sawah') {
    drawMountainRange(g, '#7DA8D6', '#548C6A', 27);
    px(g, 0, 27, BANNER_WIDTH, 4, '#4CA65A');
    px(g, 0, 31, BANNER_WIDTH, 4, '#3D914C');
    px(g, 0, 35, BANNER_WIDTH, 4, '#2F7D3E');
    px(g, 0, 39, BANNER_WIDTH, 5, '#256934');
    // Terraced bund lines
    for (let y = 30; y <= 38; y += 4) {
      px(g, 0, y, BANNER_WIDTH, 1, '#7CD47A');
    }
    return;
  }

  if (n === 'fields') {
    drawMountainRange(g, '#81ABD6', '#568B6B', 29);
    px(g, 0, 29, BANNER_WIDTH, 6, '#3F8A52');
    px(g, 0, 35, BANNER_WIDTH, 9, '#2C6B3D');
    return;
  }

  if (n === 'palm_city') {
    px(g, 0, 28, BANNER_WIDTH, 5, '#3E5E7A');
    px(g, 0, 33, BANNER_WIDTH, 11, '#2D6344');
    drawPalmTree(g, 14, 34);
    drawPalmTree(g, 142, 34);
    return;
  }

  if (n === 'river') {
    px(g, 0, 25, BANNER_WIDTH, 6, '#2F4D47');
    px(g, 0, 28, 38, 4, '#233B37');
    px(g, 122, 28, 38, 4, '#233B37');
    drawWaterStrip(g, 30, 14, '#265E96', '#F4C27F', tick);
    return;
  }

  if (n === 'coast_hills' || n === 'bay_hills' || n === 'bay_mountains') {
    drawMountainRange(g, '#5B88BD', '#356E55', 29);
    drawWaterStrip(g, 29, 15, '#1F6BA8', '#89CFF0', tick);
    return;
  }

  if (n === 'sea' || n === 'bay') {
    drawMountainRange(g, '#385282', '#263B63', 28);
    drawWaterStrip(g, 28, 16, '#1E528C', '#74C0FC', tick);
    return;
  }

  if (n === 'beach_palm') {
    drawWaterStrip(g, 28, 9, '#C45558', '#FFD166', tick);
    px(g, 0, 36, BANNER_WIDTH, 8, '#D9A05B');
    px(g, 0, 36, BANNER_WIDTH, 1, '#F7D794');
    drawPalmTree(g, 16, 37, '#422820', '#1D4D32');
    drawPalmTree(g, 144, 37, '#422820', '#1D4D32');
    return;
  }

  if (n === 'volcano_sea') {
    // Tall coastal volcano (Rinjani / Manado Tua)
    for (let r = 0; r < 16; r++) {
      const w = 5 + r * 3;
      px(g, 38 - Math.floor(w / 2), 14 + r, w, 1, '#4C76A6');
    }
    drawMountainRange(g, '#6997C9', '#3D7858', 29);
    drawWaterStrip(g, 29, 15, '#1D74B3', '#8CE9F7', tick);
    return;
  }

  if (n === 'savanna_sea') {
    drawMountainRange(g, '#C79B59', '#9B7B42', 29);
    drawWaterStrip(g, 29, 15, '#1B78B8', '#8BE0FA', tick);
    return;
  }
}

function drawLandmark(g, theme, tick) {
  const lm = theme.landmark || 'monas';
  const acc = theme.accentColor || '#FFD43B';

  switch (lm) {
    case 'monas': {
      // Iconic Jakarta Monas centered at x=80
      px(g, 64, 32, 32, 3, '#E9EEF9');
      px(g, 68, 29, 24, 3, '#CFD9EE');
      px(g, 73, 27, 14, 2, '#E9EEF9');
      // Needle shaft
      px(g, 78, 12, 4, 15, '#F5F7FC');
      px(g, 79, 12, 1, 15, '#CBD5EA');
      // Top cup & golden flame
      px(g, 76, 11, 8, 2, '#E9EEF9');
      px(g, 79, 7, 2, 4, acc);
      px(g, 78, 9, 4, 2, '#FF922B');
      if ((tick % 10) < 5) px(g, 79, 6, 2, 1, '#FFF9DB');
      break;
    }
    case 'tugu_pahlawan': {
      // Surabaya Tugu Pahlawan + harbor silhouette
      px(g, 71, 30, 18, 4, '#D9E2F2');
      px(g, 75, 26, 10, 4, '#EFF3FC');
      px(g, 77, 15, 6, 11, '#F8FAFF');
      px(g, 78, 8, 4, 7, '#FFFFFF');
      px(g, 79, 6, 2, 2, acc);
      // Fluted vertical lines
      px(g, 79, 11, 1, 18, '#B8C7E0');
      // Port cranes in distance
      px(g, 120, 21, 2, 9, '#2B3A61');
      px(g, 116, 21, 12, 1, '#2B3A61');
      px(g, 124, 22, 1, 4, acc);
      break;
    }
    case 'gedung_sate': {
      // Bandung Gedung Sate
      px(g, 52, 24, 56, 10, '#F4F6FA');
      px(g, 50, 22, 60, 2, '#2F3F6B');
      // Symmetrical wings & arches
      for (let wx = 55; wx <= 101; wx += 6) {
        px(g, wx, 27, 3, 4, '#243259');
      }
      // Central tiered tower + tusuk sate spire
      px(g, 73, 17, 14, 7, '#FFFFFF');
      px(g, 71, 16, 18, 2, '#1E2952');
      px(g, 76, 12, 8, 4, '#E8EEF9');
      px(g, 74, 11, 12, 2, '#1E2952');
      px(g, 79, 6, 2, 6, '#1E2952');
      px(g, 78, 7, 4, 1, acc);
      px(g, 78, 9, 4, 1, acc);
      break;
    }
    case 'tugu_jogja': {
      // Tugu Pal Putih Yogyakarta
      px(g, 72, 31, 16, 4, '#E6EAF2');
      px(g, 75, 27, 10, 4, '#F7F9FD');
      px(g, 77, 16, 6, 11, '#FFFFFF');
      px(g, 76, 15, 8, 2, acc);
      px(g, 78, 11, 4, 4, '#FFFFFF');
      px(g, 79, 8, 2, 3, acc);
      // Warm street lanterns
      for (const lx of [44, 58, 102, 116]) {
        px(g, lx, 27, 1, 7, '#1E2952');
        px(g, lx - 1, 26, 3, 2, acc);
      }
      break;
    }
    case 'lawang_sewu': {
      // Semarang Lawang Sewu twin towers & arches
      px(g, 50, 22, 60, 10, '#F2F4F8');
      px(g, 48, 20, 64, 2, '#B84A39');
      // Twin corner dome towers
      px(g, 52, 14, 8, 8, '#FFFFFF');
      px(g, 51, 12, 10, 3, '#A63A2E');
      px(g, 55, 9, 2, 3, '#1E2952');
      px(g, 100, 14, 8, 8, '#FFFFFF');
      px(g, 99, 12, 10, 3, '#A63A2E');
      px(g, 103, 9, 2, 3, '#1E2952');
      // Arched doors/windows (Lawang Sewu)
      for (let ax = 63; ax <= 95; ax += 4) {
        px(g, ax, 25, 2, 5, '#253357');
      }
      break;
    }
    case 'tugu_malang': {
      // Tugu Malang & lotus pond
      px(g, 62, 32, 36, 3, '#4DABF7');
      px(g, 64, 31, 32, 1, '#E6EEF8');
      px(g, 74, 28, 12, 4, '#DCE5F2');
      px(g, 78, 14, 4, 14, '#FFFFFF');
      px(g, 77, 12, 6, 3, acc);
      px(g, 79, 9, 2, 3, '#FFD43B');
      // Pine silhouettes
      for (const tx of [36, 44, 114, 122]) {
        px(g, tx, 27, 2, 6, '#2F241E');
        px(g, tx - 2, 23, 6, 5, '#1D5C38');
        px(g, tx - 1, 20, 4, 3, '#257045');
      }
      break;
    }
    case 'alun_madiun': {
      // Pendopo Joglo + Banyan tree
      px(g, 54, 26, 34, 8, '#E8DFCF');
      px(g, 50, 24, 42, 3, '#8C3B2B');
      px(g, 58, 20, 26, 4, '#A84A36');
      px(g, 66, 17, 10, 3, '#8C3B2B');
      px(g, 69, 15, 4, 2, acc);
      // Banyan tree on right
      px(g, 108, 26, 4, 8, '#4A3123');
      px(g, 98, 18, 24, 9, '#236339');
      px(g, 102, 15, 16, 4, '#2F7D49');
      break;
    }
    case 'sawah_sumberrejo': {
      // Saung (rustic rice-field hut) + palms
      px(g, 72, 26, 16, 6, '#6E4B32');
      px(g, 70, 24, 20, 3, '#B8763C');
      px(g, 74, 22, 12, 2, '#D18E4B');
      px(g, 76, 28, 8, 4, '#3D2719');
      drawPalmTree(g, 42, 30);
      drawPalmTree(g, 118, 30);
      break;
    }
    case 'gunung_kalibening': {
      // Highland cozy homes + pine grove + mist band
      const huts = [[56, 28], [72, 27], [90, 28]];
      for (const [hx, hy] of huts) {
        px(g, hx, hy, 10, 5, '#F0ECE1');
        px(g, hx - 1, hy - 2, 12, 3, '#9C4435');
        px(g, hx + 4, hy + 2, 2, 2, '#FFD43B');
      }
      for (const tx of [24, 34, 44, 112, 122, 134]) {
        px(g, tx, 27, 2, 5, '#3E2B20');
        px(g, tx - 2, 22, 6, 5, '#1F593A');
        px(g, tx - 1, 19, 4, 3, '#2A734B');
      }
      break;
    }
    case 'istana_maimun': {
      // Medan Istana Maimun (yellow palace with domes)
      px(g, 42, 24, 76, 10, '#F5C542');
      px(g, 40, 22, 80, 2, '#B86E1D');
      // Arches
      for (let ax = 46; ax <= 110; ax += 6) {
        px(g, ax, 28, 3, 5, '#4A3114');
      }
      // Central & side domes
      px(g, 72, 17, 16, 6, '#FFD966');
      px(g, 75, 13, 10, 4, '#2B4C3F');
      px(g, 78, 10, 4, 3, '#2B4C3F');
      px(g, 79, 8, 2, 2, '#FFF3BF');
      px(g, 50, 17, 8, 5, '#2B4C3F');
      px(g, 102, 17, 8, 5, '#2B4C3F');
      break;
    }
    case 'jembatan_ampera': {
      // Palembang Jembatan Ampera (iconic red twin-pylon bridge)
      px(g, 8, 26, 144, 3, '#C9302C');
      px(g, 8, 28, 144, 1, '#8F1D1B');
      // Left & right twin towers
      for (const tx of [54, 98]) {
        px(g, tx, 11, 8, 20, '#E0343C');
        px(g, tx + 2, 13, 4, 13, '#A11D24');
        px(g, tx - 1, 10, 10, 2, '#FF6B6B');
      }
      // Suspension cables
      for (let i = 0; i < 16; i++) {
        px(g, 54 - i * 2, 13 + Math.floor(i * 0.8), 2, 1, '#FF8787');
        px(g, 106 + i * 2, 13 + Math.floor(i * 0.8), 2, 1, '#FF8787');
      }
      px(g, 62, 15, 36, 1, '#FFD43B');
      break;
    }
    case 'rumah_gadang': {
      // Padang Rumah Gadang with sweeping curved gonjong peaks
      px(g, 52, 23, 56, 8, '#4F2D21');
      px(g, 56, 25, 48, 4, '#8A4B30');
      for (let wx = 60; wx <= 96; wx += 8) {
        px(g, wx, 26, 4, 3, acc);
      }
      // Sweeping multi-horn roof (gonjong)
      px(g, 48, 20, 64, 4, '#20263B');
      px(g, 44, 18, 12, 3, '#20263B');
      px(g, 104, 18, 12, 3, '#20263B');
      // 4 iconic pointed spires
      for (const gx of [44, 64, 92, 112]) {
        px(g, gx, 15, 4, 4, '#20263B');
        px(g, gx + 1, 11, 2, 4, '#2E3654');
        px(g, gx + 1, 10, 2, 1, acc);
      }
      break;
    }
    case 'jembatan_barelang': {
      // Batam cable-stayed Barelang Bridge
      px(g, 6, 27, 148, 2, '#DCE6F5');
      px(g, 56, 10, 4, 21, '#EEF3FC');
      px(g, 100, 10, 4, 21, '#EEF3FC');
      // Stay cables fanning from pylons
      for (let step = 1; step <= 8; step++) {
        px(g, 56 - step * 3, 12 + step * 2, 3, 1, '#99C5F5');
        px(g, 60 + step * 2, 12 + step * 2, 2, 1, '#99C5F5');
        px(g, 100 - step * 2, 12 + step * 2, 2, 1, '#99C5F5');
        px(g, 104 + step * 3, 12 + step * 2, 3, 1, '#99C5F5');
      }
      // Beacon lights
      if ((tick % 12) < 6) {
        px(g, 57, 9, 2, 1, '#FF595E');
        px(g, 101, 9, 2, 1, '#FF595E');
      }
      break;
    }
    case 'pura_gapura': {
      // Denpasar Candi Bentar split gate + tiered Meru
      // Left & right split gate towers
      px(g, 56, 20, 10, 16, '#3B2838');
      px(g, 58, 16, 7, 4, '#3B2838');
      px(g, 60, 13, 4, 3, '#3B2838');
      px(g, 94, 20, 10, 16, '#3B2838');
      px(g, 95, 16, 7, 4, '#3B2838');
      px(g, 96, 13, 4, 3, '#3B2838');
      // Distant Meru tiers in center
      px(g, 74, 29, 12, 7, '#2A1D2B');
      px(g, 73, 27, 14, 2, '#2A1D2B');
      px(g, 75, 24, 10, 2, '#2A1D2B');
      px(g, 77, 21, 6, 2, '#2A1D2B');
      px(g, 79, 18, 2, 3, acc);
      break;
    }
    case 'rinjani_pantai': {
      // Lombok coastal mosque dome + sailing jukung
      px(g, 76, 23, 24, 7, '#F5F7FA');
      px(g, 82, 17, 12, 6, '#2B8A6E');
      px(g, 85, 14, 6, 3, acc);
      px(g, 87, 11, 2, 3, '#FFF3BF');
      // Minaret
      px(g, 104, 14, 4, 16, '#FFFFFF');
      px(g, 105, 12, 2, 2, acc);
      break;
    }
    case 'pesisir_kupang': {
      // Kupang coastal lighthouse + Sasando-inspired shoreline arch
      px(g, 68, 24, 24, 6, '#F2EDE4');
      px(g, 76, 14, 6, 12, '#FFFFFF');
      px(g, 76, 17, 6, 2, '#E0343C');
      px(g, 76, 21, 6, 2, '#E0343C');
      px(g, 75, 12, 8, 2, '#1E2952');
      px(g, 78, 10, 2, 2, acc);
      // Warm beacon beam
      if ((tick % 14) < 7) {
        px(g, 83, 11, 14, 2, 'rgba(255,224,102,0.55)');
      }
      break;
    }
    case 'kilang_balikpapan': {
      // Balikpapan coastal refinery & bay lights
      px(g, 42, 24, 76, 6, '#1E2B4D');
      px(g, 50, 15, 5, 12, '#344775');
      px(g, 60, 12, 4, 15, '#465D94');
      px(g, 72, 18, 14, 9, '#CBD5E8');
      px(g, 90, 18, 14, 9, '#CBD5E8');
      px(g, 108, 13, 3, 14, '#344775');
      // Refinery flare flame
      const fl = (tick % 8) < 4 ? 0 : 1;
      px(g, 108, 10 - fl, 3, 3, '#FF922B');
      px(g, 109, 9 - fl, 2, 2, acc);
      break;
    }
    case 'pasar_terapung': {
      // Banjarmasin wooden riverfront stilts (Rumah Bubungan Tinggi)
      px(g, 54, 21, 52, 8, '#6B4226');
      px(g, 50, 19, 60, 3, '#3D2516');
      px(g, 74, 12, 12, 8, '#3D2516');
      px(g, 78, 9, 4, 3, acc);
      for (let sx = 58; sx <= 102; sx += 8) {
        px(g, sx, 29, 2, 4, '#3D2516');
      }
      break;
    }
    case 'tugu_khatulistiwa': {
      // Pontianak Equator Monument
      px(g, 68, 28, 24, 4, '#DCE4F2');
      px(g, 74, 16, 2, 12, '#1E2952');
      px(g, 84, 16, 2, 12, '#1E2952');
      px(g, 77, 13, 6, 15, '#FFFFFF');
      // Equator ring & arrow
      px(g, 73, 11, 14, 2, acc);
      px(g, 75, 9, 10, 2, '#1E2952');
      px(g, 79, 6, 2, 6, acc);
      break;
    }
    case 'phinisi_losari': {
      // Makassar Losari pier + iconic twin-masted Phinisi ship
      px(g, 0, 29, 44, 4, '#243052');
      for (let lx = 6; lx <= 38; lx += 8) {
        px(g, lx, 25, 1, 4, '#1B2444');
        px(g, lx - 1, 24, 3, 1, acc);
      }
      const shipX = 76 + Math.round(Math.sin(tick * 0.14) * 3);
      // Hull
      px(g, shipX - 12, 31, 26, 3, '#3B2316');
      px(g, shipX - 15, 30, 32, 2, '#5C3824');
      // Masts & white-cream sails
      px(g, shipX - 5, 15, 1, 15, '#2A1810');
      px(g, shipX + 5, 17, 1, 13, '#2A1810');
      px(g, shipX - 11, 18, 6, 10, '#FFF8E7');
      px(g, shipX - 3, 17, 7, 11, '#FFF1D0');
      px(g, shipX + 6, 19, 6, 9, '#FFF8E7');
      break;
    }
    case 'jembatan_soekarno': {
      // Manado cable-stayed Soekarno Bridge
      px(g, 18, 27, 128, 2, '#E8EFFA');
      // Sweeping twin-pylon A-frame
      px(g, 77, 11, 3, 18, '#FFFFFF');
      px(g, 82, 11, 3, 18, '#FFFFFF');
      px(g, 76, 10, 10, 2, acc);
      for (let i = 1; i <= 7; i++) {
        px(g, 77 - i * 4, 13 + i * 2, 4, 1, '#A5D8FF');
        px(g, 84 + i * 4, 13 + i * 2, 4, 1, '#A5D8FF');
      }
      break;
    }
    case 'gong_perdamaian': {
      // Ambon World Peace Gong monument
      px(g, 64, 29, 32, 4, '#E8EEF9');
      px(g, 70, 26, 20, 3, '#CFD9EE');
      px(g, 72, 14, 2, 12, '#1E2952');
      px(g, 86, 14, 2, 12, '#1E2952');
      px(g, 71, 12, 18, 2, '#1E2952');
      // Golden Gong disc
      px(g, 76, 15, 8, 8, '#D99B00');
      px(g, 77, 16, 6, 6, acc);
      px(g, 79, 18, 2, 2, '#FFF9DB');
      break;
    }
    case 'jembatan_youtefa': {
      // Jayapura iconic bright-red twin-arch Youtefa Bridge
      px(g, 10, 27, 140, 2, '#DCE6F5');
      // Twin red steel arches
      for (const center of [62, 98]) {
        for (let dx = -16; dx <= 16; dx += 2) {
          const norm = dx / 16;
          const archY = Math.round(15 + norm * norm * 12);
          px(g, center + dx, archY, 2, 2, '#E0343C');
          if (dx % 4 === 0 && archY < 26) {
            px(g, center + dx, archY + 2, 1, 27 - archY - 2, '#FF8787');
          }
        }
      }
      break;
    }
  }
}

function drawForegroundAmbient(g, theme, tick) {
  const amb = theme.ambient || 'drifting_clouds';

  if (amb === 'traffic_lights') {
    const car1 = Math.floor((tick * 1.4) % (BANNER_WIDTH + 12)) - 6;
    const car2 = BANNER_WIDTH - Math.floor((tick * 1.1 + 40) % (BANNER_WIDTH + 12));
    px(g, car1, 38, 4, 2, '#FF595E');
    px(g, car1 + 4, 38, 2, 1, '#FFF3BF');
    px(g, car2, 41, 4, 2, '#FFD43B');
    px(g, car2 - 2, 41, 2, 1, '#FFFFFF');
  } else if (amb === 'river_boats') {
    const b1 = Math.floor((tick * 0.55) % (BANNER_WIDTH + 18)) - 10;
    const b2 = BANNER_WIDTH - Math.floor((tick * 0.4 + 35) % (BANNER_WIDTH + 18));
    // Jukung / ketek river boats with colorful hats/canopy
    px(g, b1, 36, 9, 2, '#5C3824');
    px(g, b1 + 3, 34, 3, 2, '#FFD43B');
    px(g, b2, 40, 10, 2, '#4A2B1B');
    px(g, b2 + 3, 38, 4, 2, '#FF6B6B');
  } else if (amb === 'birds_clouds' || amb === 'harbor_birds') {
    const bx = Math.floor((tick * 0.65) % (BANNER_WIDTH + 20)) - 10;
    const flap = (tick % 8) < 4 ? 0 : 1;
    px(g, bx, 12 + flap, 2, 1, '#1E2952');
    px(g, bx + 2, 13 - flap, 2, 1, '#1E2952');
    px(g, bx + 10, 15 - flap, 2, 1, '#1E2952');
    px(g, bx + 12, 16 + flap, 2, 1, '#1E2952');
  } else if (amb === 'lantern_glow') {
    const sparkle = (tick % 10) < 5 ? '#FFF9DB' : '#FFD43B';
    px(g, 44, 25, 1, 1, sparkle);
    px(g, 58, 25, 1, 1, sparkle);
    px(g, 102, 25, 1, 1, sparkle);
    px(g, 116, 25, 1, 1, sparkle);
  } else if (amb === 'harbor_lights' || amb === 'sea_lights') {
    for (let x = 18; x <= 142; x += 24) {
      const lit = ((tick + x) % 14) < 9;
      if (lit) px(g, x, 31, 2, 1, '#FFE066');
    }
  } else if (amb === 'drifting_mist') {
    const mx = Math.floor((tick * 0.25) % (BANNER_WIDTH + 40)) - 20;
    px(g, mx, 30, 26, 2, 'rgba(255,255,255,0.35)');
    px(g, (mx + 78) % BANNER_WIDTH, 28, 20, 2, 'rgba(255,255,255,0.28)');
  }
}

export function renderCityBannerFrame(g, city, tick = 0) {
  if (!g) return;
  const resolved = typeof city === 'string' ? getCity(city) : (city || getCity('jakarta'));
  const theme = resolved?.bannerTheme || {
    sky: 'sunny_calm',
    nature: 'fields',
    landmark: 'monas',
    accentColor: '#FFD43B',
    ambient: 'drifting_clouds'
  };

  if (typeof g.clearRect === 'function') {
    g.clearRect(0, 0, BANNER_WIDTH, BANNER_HEIGHT);
  }
  drawSky(g, theme, tick);
  drawNature(g, theme, tick);
  drawLandmark(g, theme, tick);
  drawForegroundAmbient(g, theme, tick);
}

function isReducedMotionPreferred() {
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-reduce-motion') === '1') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function createCityBannerController(canvas, initialCity, opts = {}) {
  let currentCity = typeof initialCity === 'string' ? getCity(initialCity) : (initialCity || getCity('jakarta'));
  let rafId = null;
  let running = false;
  let destroyed = false;
  let tick = 0;
  let frameCount = 0;
  let lastTs = 0;

  const raf = opts.requestAnimationFrame
    || (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame.bind(globalThis) : null);
  const caf = opts.cancelAnimationFrame
    || (typeof globalThis.cancelAnimationFrame === 'function' ? globalThis.cancelAnimationFrame.bind(globalThis) : null);

  if (canvas) {
    canvas.width = BANNER_WIDTH;
    canvas.height = BANNER_HEIGHT;
  }
  const g = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (g && 'imageSmoothingEnabled' in g) {
    g.imageSmoothingEnabled = false;
  }

  const drawNow = () => {
    if (!g || destroyed) return;
    renderCityBannerFrame(g, currentCity, tick);
    frameCount += 1;
  };

  const loop = (ts) => {
    if (!running || destroyed) return;
    if (!lastTs || (ts - lastTs) >= FRAME_INTERVAL_MS) {
      lastTs = ts;
      tick += 1;
      drawNow();
    }
    if (running && !destroyed && raf) {
      rafId = raf(loop);
    }
  };

  const start = () => {
    if (destroyed) return;
    drawNow();
    if (opts.staticOnly || isReducedMotionPreferred() || !raf) {
      running = false;
      return;
    }
    if (running) return;
    running = true;
    lastTs = 0;
    rafId = raf(loop);
  };

  const stop = () => {
    running = false;
    if (rafId !== null && caf) {
      caf(rafId);
    }
    rafId = null;
  };

  const destroy = () => {
    stop();
    destroyed = true;
  };

  const setCity = (nextCity) => {
    if (destroyed) return;
    currentCity = typeof nextCity === 'string' ? getCity(nextCity) : (nextCity || getCity('jakarta'));
    drawNow();
  };

  return {
    start,
    stop,
    destroy,
    setCity,
    isRunning: () => running,
    isDestroyed: () => destroyed,
    getFrameCount: () => frameCount,
    getCityId: () => currentCity?.id || null
  };
}

let activeBannerController = null;

export function stopCityBanner() {
  if (activeBannerController) {
    activeBannerController.destroy();
    activeBannerController = null;
  }
}

export function mountCityBanner(canvas, city, opts = {}) {
  stopCityBanner();
  if (!canvas) return null;
  const ctrl = createCityBannerController(canvas, city, opts);
  activeBannerController = ctrl;
  ctrl.start();
  return ctrl;
}

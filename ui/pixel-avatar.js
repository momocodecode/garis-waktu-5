// Adapter Kompatibilitas Mundur untuk Mesin Avatar Kartun Vektor V2 (256x256)
// Menjaga seluruh pemanggil eksisting `drawPixelAvatar(canvas, charOrNpc, opts)`
// tetap mulus sambil merender menggunakan renderer V2 berlapis & ber-cache.

import { AVATAR_GRID_SIZE } from '../data/avatar-v2-data.js?v=v45';
import { migrateLegacyAvatar } from '../engine/avatar-v2-engine.js?v=v45';
import {
  renderAvatarToCanvas,
  renderAvatarDataURL,
  renderAvatarImgHtml,
  clearAvatarRenderCache,
  getAvatarCacheStats
} from './avatar-v2-renderer.js?v=v45';

export {
  renderAvatarToCanvas,
  renderAvatarDataURL,
  renderAvatarImgHtml,
  clearAvatarRenderCache,
  getAvatarCacheStats
};

function buildContextFromEntity(charOrNpc, opts = {}) {
  const happiness = charOrNpc.stats?.kebahagiaan
    ?? (typeof charOrNpc.closeness === 'number' ? charOrNpc.closeness : 70);

  return {
    age: charOrNpc.age ?? 20,
    gender: charOrNpc.gender || 'L',
    religion: charOrNpc.religion || null,
    happiness,
    eduStage: opts.eduStage || opts.eduLevel || null,
    eduLevel: opts.eduLevel || null,
    careerTrack: opts.careerTrack || opts.jobCat || opts.jobTitle || charOrNpc.job || null,
    isWorking: opts.isWorking ?? Boolean(opts.jobId || opts.jobCat || opts.isAsn || (charOrNpc.monthlySalary > 0)),
    isAsn: Boolean(opts.isAsn),
    jobCat: opts.jobCat || null,
    jobId: opts.jobId || null,
    jobTitle: opts.jobTitle || null,
    id: charOrNpc.id || null,
    name: charOrNpc.name || null
  };
}

export function drawPixelAvatar(canvas, charOrNpc, opts = {}) {
  if (!canvas || !charOrNpc) return;

  // Shortcut ilustrasi hewan peliharaan (selaras gaya kartun vektor bertinta tegas)
  if (charOrNpc.group === 'pets' || charOrNpc.petSpecies) {
    const g = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!g) return;
    canvas.width = AVATAR_GRID_SIZE;
    canvas.height = AVATAR_GRID_SIZE;
    if ('imageSmoothingEnabled' in g) g.imageSmoothingEnabled = true;
    g.clearRect(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE);
    drawPetVectorPortrait(g, charOrNpc.petSpecies || 'Kucing Kampung', opts);
    return;
  }

  const context = buildContextFromEntity(charOrNpc, opts);
  let avatarConfig = charOrNpc.avatarConfig && charOrNpc.avatarConfig.v === 2
    ? charOrNpc.avatarConfig
    : null;
  if (!avatarConfig) {
    avatarConfig = migrateLegacyAvatar(charOrNpc.avatar || {}, {
      age: context.age,
      gender: context.gender,
      religion: context.religion,
      seed: charOrNpc.id || charOrNpc.name || 'birth_preview'
    });
    if (charOrNpc.id) {
      charOrNpc.avatarConfig = avatarConfig;
    }
  }

  renderAvatarToCanvas(canvas, avatarConfig, context, {
    transparent: Boolean(opts.transparent),
    bgColor: opts.bgColor || ''
  });
}

function drawPetVectorPortrait(g, species, opts = {}) {
  const INK = '#141418';
  if (!opts.transparent) {
    g.fillStyle = opts.bgColor || '#F6F5F0';
    g.fillRect(0, 0, AVATAR_GRID_SIZE, AVATAR_GRID_SIZE);
  }
  if (typeof g.beginPath !== 'function' || typeof g.arc !== 'function') {
    g.fillStyle = '#E29E56';
    g.fillRect(72, 80, 112, 112);
    g.fillStyle = INK;
    g.fillRect(98, 120, 16, 16);
    g.fillRect(142, 120, 16, 16);
    return;
  }

  const fillStroke = (fill, w = 5.5) => {
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  };

  const low = String(species || '').toLowerCase();
  if (low.includes('burung')) {
    g.beginPath();
    g.ellipse(124, 154, 48, 42, 0, 0, Math.PI * 2);
    fillStroke('#E8C547');
    g.beginPath();
    g.arc(138, 108, 34, 0, Math.PI * 2);
    fillStroke('#F5DC73');
    g.beginPath();
    g.moveTo(166, 100);
    g.lineTo(192, 110);
    g.lineTo(166, 120);
    g.closePath();
    fillStroke('#E87A35', 4.5);
    g.beginPath();
    g.arc(148, 104, 6.5, 0, Math.PI * 2);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(146, 102, 2.2, 0, Math.PI * 2);
    g.fillStyle = '#FFFFFF';
    g.fill();
  } else if (low.includes('ikan')) {
    g.beginPath();
    g.moveTo(90, 128);
    g.lineTo(44, 92);
    g.lineTo(56, 128);
    g.lineTo(44, 164);
    g.closePath();
    fillStroke('#D86272');
    g.beginPath();
    g.ellipse(142, 128, 62, 38, 0, 0, Math.PI * 2);
    fillStroke('#38BDF8');
    g.beginPath();
    g.arc(174, 120, 7, 0, Math.PI * 2);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(172, 118, 2.4, 0, Math.PI * 2);
    g.fillStyle = '#FFFFFF';
    g.fill();
  } else {
    // Kucing kampung kartun bertinta tebal yang menggemaskan
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(128 + dir * 24, 94);
      g.lineTo(128 + dir * 56, 62);
      g.lineTo(128 + dir * 60, 116);
      g.closePath();
      fillStroke('#D98F47');
    }
    g.beginPath();
    g.ellipse(128, 138, 62, 54, 0, 0, Math.PI * 2);
    fillStroke('#E6A45B');
    g.beginPath();
    g.ellipse(128, 158, 34, 22, 0, 0, Math.PI * 2);
    g.fillStyle = '#F7E2C5';
    g.fill();
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.arc(128 + dir * 24, 130, 8.5, 0, Math.PI * 2);
      g.fillStyle = INK;
      g.fill();
      g.beginPath();
      g.arc(128 + dir * 24 - 2.5, 127.5, 2.8, 0, Math.PI * 2);
      g.fillStyle = '#FFFFFF';
      g.fill();
    }
    g.beginPath();
    g.moveTo(121, 146);
    g.lineTo(135, 146);
    g.lineTo(128, 154);
    g.closePath();
    fillStroke('#E07A85', 3.0);
  }
}

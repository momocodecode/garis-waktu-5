// Panel Customizer Avatar V2 Hybrid (Preset & Slider Terkuantisasi)
// Tema Buku Tulis Crisp, Mobile-First 390px, Bebas Karakter "/" pada Label UI.

import {
  FACE_SHAPES,
  EYE_STYLES,
  NOSE_STYLES,
  MOUTH_STYLES,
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
  interpolateSkinColor
} from '../data/avatar-v2-data.js?v=v45';
import {
  normalizeAvatarConfig,
  resolveEffectiveAppearance,
  generateRandomAvatar,
  sanitizeAvatarForGender
} from '../engine/avatar-v2-engine.js?v=v45';
import { renderAvatarToCanvas } from './avatar-v2-renderer.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { esc } from './ui-config.js?v=v45';

export const CUSTOMIZER_TABS = [
  { id: 'wajah', label: 'Wajah' },
  { id: 'rambut', label: 'Rambut & Kepala' },
  { id: 'pakaian', label: 'Pakaian & Aksesori' }
];

export const PREVIEW_STAGES = [
  { id: 'start', label: 'Sesuai Mulai' },
  { id: 'remaja', label: 'Remaja' },
  { id: 'dewasa', label: 'Dewasa' },
  { id: 'lansia', label: 'Lansia' }
];

const START_STAGE_EDU_MAP = {
  birth: null,
  sd: 'sd',
  smp: 'smp',
  sma: 'sma'
};

const SLIDER_STEP_LABELS = {
  faceWidth: { '-1': 'Tirus', '0': 'Sedang', '1': 'Lebar' },
  eyeSize: { '-1': 'Kecil', '0': 'Sedang', '1': 'Besar' },
  eyeGap: { '-1': 'Rapat', '0': 'Sedang', '1': 'Lebar' },
  browY: { '-1': 'Tinggi', '0': 'Sedang', '1': 'Rendah' },
  browTilt: { '-1': 'Lembut', '0': 'Datar', '1': 'Tegas' },
  noseScale: { '-1': 'Kecil', '0': 'Sedang', '1': 'Besar' },
  mouthScale: { '-1': 'Mungil', '0': 'Sedang', '1': 'Lebar' }
};

function deepCloneConfig(cfg) {
  const norm = normalizeAvatarConfig(cfg);
  return {
    v: norm.v,
    genes: { ...norm.genes },
    style: { ...norm.style }
  };
}

export function getSkinToneLabel(skinTone = 0.45) {
  const t = Number(skinTone);
  if (!Number.isFinite(t) || t < 0.16) return 'Putih Cerah';
  if (t < 0.36) return 'Kuning Langsat';
  if (t < 0.58) return 'Sawo Matang Cerah';
  if (t < 0.80) return 'Sawo Matang';
  return 'Cokelat Tua';
}

/**
 * Sesi state murni untuk Avatar Customizer Hybrid (mudah diuji tanpa DOM).
 * Menjamin Batal mengembalikan snapshot asli dan pengubah usia pratinjau
 * tidak pernah mengubah usia mulai (startAge / startStage) karakter.
 */
export function createAvatarCustomizerSession(initialConfig, options = {}) {
  const gender = options.gender === 'P' ? 'P' : 'L';
  const startAge = Number.isFinite(Number(options.startAge)) ? Math.max(0, Math.round(Number(options.startAge))) : 0;
  const startStage = options.startStage || (startAge >= 15 ? 'sma' : startAge >= 12 ? 'smp' : startAge >= 6 ? 'sd' : 'birth');
  const startStageLabel = options.startStageLabel || (startAge === 0 ? 'Lahir' : `Usia ${startAge} th`);
  const religion = options.religion || '';
  const baseContext = options.baseContext && typeof options.baseContext === 'object' ? options.baseContext : null;

  const original = deepCloneConfig(sanitizeAvatarForGender(initialConfig, gender));
  let draft = deepCloneConfig(original);
  let activeTab = CUSTOMIZER_TABS.some((t) => t.id === options.initialTab)
    ? options.initialTab
    : CUSTOMIZER_TABS[0].id;
  let previewStage = 'start';

  function getPreviewContext() {
    if (previewStage === 'remaja') {
      return {
        stageId: 'remaja',
        stageLabel: 'Remaja',
        age: 16,
        gender,
        religion,
        eduStage: 'sma',
        isWorking: false,
        happiness: 78
      };
    }
    if (previewStage === 'dewasa') {
      return {
        stageId: 'dewasa',
        stageLabel: 'Dewasa',
        age: 27,
        gender,
        religion,
        eduStage: null,
        isWorking: true,
        happiness: 78
      };
    }
    if (previewStage === 'lansia') {
      return {
        stageId: 'lansia',
        stageLabel: 'Lansia',
        age: 66,
        gender,
        religion,
        eduStage: null,
        isWorking: false,
        happiness: 78
      };
    }
    return {
      stageId: 'start',
      stageLabel: startStageLabel,
      age: startAge,
      gender,
      religion,
      eduStage: baseContext?.eduStage ?? (START_STAGE_EDU_MAP[startStage] ?? null),
      isWorking: baseContext?.isWorking ?? false,
      isAsn: Boolean(baseContext?.isAsn),
      jobCat: baseContext?.jobCat || null,
      jobTitle: baseContext?.jobTitle || null,
      happiness: baseContext?.happiness ?? 78
    };
  }

  return {
    getGender: () => gender,
    getStartAge: () => startAge,
    getStartStage: () => startStage,
    getStartStageLabel: () => startStageLabel,
    getActiveTab: () => activeTab,
    setActiveTab(tabId) {
      if (CUSTOMIZER_TABS.some((t) => t.id === tabId)) {
        activeTab = tabId;
      }
      return activeTab;
    },
    getPreviewStage: () => previewStage,
    setPreviewStage(stageId) {
      if (PREVIEW_STAGES.some((s) => s.id === stageId)) {
        previewStage = stageId;
      }
      return getPreviewContext();
    },
    getPreviewContext,
    getOriginal: () => deepCloneConfig(original),
    getDraft: () => deepCloneConfig(draft),
    setGene(key, value) {
      const next = deepCloneConfig(draft);
      next.genes[key] = value;
      draft = deepCloneConfig(sanitizeAvatarForGender(next, gender));
      return deepCloneConfig(draft);
    },
    setStyle(key, value) {
      const next = deepCloneConfig(draft);
      next.style[key] = value;
      if (key === 'haircut') {
        const cutObj = HAIRCUTS.find((h) => h.id === value);
        if (cutObj?.texture) {
          next.genes.hairTexture = cutObj.texture;
        }
      }
      draft = deepCloneConfig(sanitizeAvatarForGender(next, gender));
      return deepCloneConfig(draft);
    },
    randomize(seed) {
      const previewAge = Math.max(startAge, getPreviewContext().age);
      const rand = generateRandomAvatar({
        gender,
        age: previewAge,
        religion,
        seed: seed ?? `custom_rand_${Date.now()}_${Math.random()}`
      });
      draft = deepCloneConfig(sanitizeAvatarForGender(rand, gender));
      return deepCloneConfig(draft);
    },
    cancel() {
      draft = deepCloneConfig(original);
      return deepCloneConfig(original);
    },
    save() {
      return deepCloneConfig(draft);
    }
  };
}

let activeModalEl = null;
let activeKeyHandler = null;

export function closeAvatarCustomizerModal() {
  if (activeKeyHandler && typeof document !== 'undefined') {
    document.removeEventListener('keydown', activeKeyHandler);
    activeKeyHandler = null;
  }
  if (activeModalEl) {
    activeModalEl.remove();
    activeModalEl = null;
  }
}

function renderPresetButtonsHtml(attrName, items, activeValue) {
  return `
    <div class="avc-preset-grid">
      ${items.map((item) => `
        <button
          type="button"
          class="avc-preset-btn ${item.id === activeValue ? 'active' : ''}"
          data-${attrName}="${esc(item.id)}"
        >${esc(item.label)}</button>
      `).join('')}
    </div>
  `;
}

function renderStepSliderHtml(geneKey, label, currentVal) {
  const clamped = Math.max(-1, Math.min(1, Math.round(Number(currentVal) || 0)));
  const stepMap = SLIDER_STEP_LABELS[geneKey] || { '-1': 'Kecil', '0': 'Sedang', '1': 'Besar' };
  const valText = stepMap[String(clamped)] || 'Sedang';
  return `
    <div class="avc-slider-row">
      <div class="avc-slider-head">
        <label class="avc-slider-label" for="avc-sl-${geneKey}">${esc(label)}</label>
        <span class="avc-slider-val" data-avc-val="${geneKey}">${esc(valText)}</span>
      </div>
      <input
        type="range"
        id="avc-sl-${geneKey}"
        class="avc-range"
        min="-1"
        max="1"
        step="1"
        value="${clamped}"
        data-avc-gene-slider="${geneKey}"
      />
      <div class="avc-slider-ticks">
        <span>${esc(stepMap['-1'])}</span>
        <span>${esc(stepMap['0'])}</span>
        <span>${esc(stepMap['1'])}</span>
      </div>
    </div>
  `;
}

function renderSwatchesHtml(attrName, presets, activeHex) {
  const normActive = String(activeHex || '').toUpperCase();
  return `
    <div class="avc-swatch-row">
      ${presets.map((p) => {
        const isAct = p.hex.toUpperCase() === normActive;
        return `
          <button
            type="button"
            class="avc-swatch ${isAct ? 'active' : ''}"
            style="background:${esc(p.hex)};"
            data-${attrName}="${esc(p.hex)}"
            title="${esc(p.label)}"
            aria-label="${esc(p.label)}"
          ></button>
        `;
      }).join('')}
    </div>
  `;
}

function renderTabBodyHtml(session) {
  const tab = session.getActiveTab();
  const cfg = session.getDraft();
  const gender = session.getGender();
  const previewCtx = session.getPreviewContext();
  const isHijab = HIJAB_IDS.has(cfg.style.headwear);

  if (tab === 'wajah') {
    const skinPct = Math.round((cfg.genes.skinTone ?? 0.45) * 100);
    const skinHex = interpolateSkinColor(cfg.genes.skinTone);
    return `
      <div class="avc-group">
        <div class="avc-group-head">
          <span class="avc-group-title">Warna Kulit Nusantara</span>
          <span class="avc-skin-pill" id="avc-skin-pill">
            <span class="avc-skin-dot" id="avc-skin-dot" style="background:${skinHex};"></span>
            <span id="avc-skin-label">${esc(getSkinToneLabel(cfg.genes.skinTone))}</span>
          </span>
        </div>
        <input
          type="range"
          id="avc-skin-slider"
          class="avc-skin-slider"
          min="0"
          max="100"
          step="1"
          value="${skinPct}"
          aria-label="Warna Kulit Nusantara"
        />
        <div class="avc-slider-ticks">
          <span>Putih Cerah</span>
          <span>Sawo Matang</span>
          <span>Cokelat Tua</span>
        </div>
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Bentuk Wajah</div>
        ${renderPresetButtonsHtml('avc-gene-faceShape', FACE_SHAPES, cfg.genes.faceShape)}
        ${renderStepSliderHtml('faceWidth', 'Lebar Wajah', cfg.genes.faceWidth)}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Mata &amp; Alis</div>
        ${renderPresetButtonsHtml('avc-gene-eyeStyle', EYE_STYLES, cfg.genes.eyeStyle)}
        ${renderStepSliderHtml('eyeSize', 'Ukuran Mata', cfg.genes.eyeSize)}
        ${renderStepSliderHtml('eyeGap', 'Jarak Mata', cfg.genes.eyeGap)}
        ${renderStepSliderHtml('browY', 'Tinggi Alis', cfg.genes.browY)}
        ${renderStepSliderHtml('browTilt', 'Kemiringan Alis', cfg.genes.browTilt)}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Hidung</div>
        ${renderPresetButtonsHtml('avc-gene-noseStyle', NOSE_STYLES, cfg.genes.noseStyle)}
        ${renderStepSliderHtml('noseScale', 'Skala Hidung', cfg.genes.noseScale)}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Mulut</div>
        ${renderPresetButtonsHtml('avc-gene-mouthStyle', MOUTH_STYLES, cfg.genes.mouthStyle)}
        ${renderStepSliderHtml('mouthScale', 'Lebar Mulut', cfg.genes.mouthScale)}
      </div>
    `;
  }

  if (tab === 'rambut') {
    const allowedHeadwears = HEADWEARS.filter((h) => {
      if (gender === 'L') return !h.isHijab;
      return h.id !== 'peci';
    });
    const allowedHaircuts = HAIRCUTS;

    return `
      <div class="avc-group">
        <div class="avc-group-title">Warna Rambut</div>
        ${renderSwatchesHtml('avc-hair-color', HAIR_COLOR_PRESETS, cfg.genes.hairColor)}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Gaya Rambut (${allowedHaircuts.length} Pilihan)</div>
        ${renderPresetButtonsHtml('avc-style-haircut', allowedHaircuts, cfg.style.haircut)}
        ${isHijab ? `<div class="avc-note">Rambut tertutup rapi saat memakai hijab, tetapi tetap tersimpan bila penutup kepala dilepas.</div>` : ''}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Penutup Kepala</div>
        ${renderPresetButtonsHtml('avc-style-headwear', allowedHeadwears, cfg.style.headwear)}
        ${previewCtx.age < 3 && cfg.style.headwear !== 'none'
          ? `<div class="avc-note">Saat bayi, penutup kepala tampil penuh mulai usia anak hingga dewasa. Cek lewat pratinjau Remaja atau Dewasa.</div>`
          : ''}
      </div>

      ${cfg.style.headwear !== 'none' ? `
        <div class="avc-group">
          <div class="avc-group-title">Warna Penutup Kepala</div>
          ${renderSwatchesHtml('avc-headwear-color', HEADWEAR_COLOR_PRESETS, cfg.style.headwearColor)}
        </div>
      ` : ''}
    `;
  }

  // Tab 3: Pakaian & Aksesori
  const resolvedOutfit = resolveEffectiveAppearance(cfg, previewCtx).outfit;
  const isSchoolUniform = resolvedOutfit === 'sd' || resolvedOutfit === 'smp' || resolvedOutfit === 'sma';
  return `
    <div class="avc-group">
      <div class="avc-group-title">Gaya Pakaian</div>
      ${renderPresetButtonsHtml('avc-style-outfit', OUTFITS, cfg.style.outfit)}
    </div>

    <div class="avc-group">
      <div class="avc-group-title">Warna Pakaian</div>
      ${renderSwatchesHtml('avc-outfit-color', OUTFIT_COLOR_PRESETS, cfg.style.outfitColor)}
      ${isSchoolUniform && cfg.style.outfit !== 'auto'
        ? `<div class="avc-note">Seragam sekolah memakai kemeja putih; pilih Kaus Kasual, Batik Nusantara, atau Kemeja Kerja untuk memakai warna pilihan ini.</div>`
        : ''}
    </div>

    <div class="avc-group">
      <div class="avc-group-title">Kacamata</div>
      ${renderPresetButtonsHtml('avc-style-eyewear', EYEWEARS, cfg.style.eyewear)}
      ${previewCtx.age < 3 && cfg.style.eyewear !== 'none'
        ? `<div class="avc-note">Kacamata mulai terlihat sejak masa anak hingga lansia.</div>`
        : ''}
    </div>

    ${gender === 'L' ? `
      <div class="avc-group">
        <div class="avc-group-title">Kumis &amp; Jenggot</div>
        ${renderPresetButtonsHtml('avc-style-facialHair', FACIAL_HAIRS, cfg.style.facialHair)}
        ${previewCtx.age < 18
          ? `<div class="avc-note">Kumis dan jenggot akan muncul saat usia dewasa (18 tahun ke atas). Pilih pratinjau Dewasa untuk melihatnya.</div>`
          : ''}
      </div>
    ` : `
      <div class="avc-group">
        <div class="avc-group-title">Anting</div>
        ${renderPresetButtonsHtml('avc-style-earrings', EARRINGS, cfg.style.earrings)}
        ${isHijab ? `<div class="avc-note">Anting tidak terlihat saat memakai hijab.</div>` : ''}
      </div>

      <div class="avc-group">
        <div class="avc-group-title">Riasan Wajah</div>
        ${renderPresetButtonsHtml('avc-style-makeup', MAKEUPS, cfg.style.makeup)}
        ${previewCtx.age < 15 && cfg.style.makeup !== 'none'
          ? `<div class="avc-note">Riasan tampil mulai usia remaja hingga dewasa.</div>`
          : ''}
      </div>
    `}
  `;
}

/**
 * Membuka modal Customizer Avatar Hybrid (Sticky Preview + 3 Tab + Sticky Footer).
 */
export function openAvatarCustomizerModal({
  container = null,
  title = 'Kustom Penampilan',
  initialTab = 'wajah',
  startStageButtonLabel = 'Sesuai Mulai',
  baseContext = null,
  initialConfig,
  startAge = 0,
  startStage = 'birth',
  startStageLabel = 'Lahir',
  gender = 'L',
  religion = '',
  onSave,
  onCancel
} = {}) {
  closeAvatarCustomizerModal();
  if (typeof document === 'undefined') return null;

  const session = createAvatarCustomizerSession(initialConfig, {
    startAge,
    startStage,
    startStageLabel,
    gender,
    religion,
    initialTab,
    baseContext
  });

  const backdrop = document.createElement('div');
  backdrop.className = 'avc-backdrop';
  backdrop.id = 'avc-modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', title);

  const mountRoot = container || document.getElementById('modal-root') || document.body;
  mountRoot.appendChild(backdrop);
  activeModalEl = backdrop;

  const doCancel = () => {
    const reverted = session.cancel();
    closeAvatarCustomizerModal();
    if (typeof onCancel === 'function') onCancel(reverted);
  };

  const doSave = () => {
    const saved = session.save();
    closeAvatarCustomizerModal();
    if (typeof onSave === 'function') onSave(saved);
  };

  activeKeyHandler = (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      doCancel();
    }
  };
  document.addEventListener('keydown', activeKeyHandler);

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) {
      doCancel();
    }
  });

  let isZoomed = false;

  const syncStageButtons = () => {
    const curStage = session.getPreviewStage();
    backdrop.querySelectorAll('[data-avc-stage]').forEach((el) => {
      el.classList.toggle('active', el.dataset.avcStage === curStage);
    });
  };

  const syncZoomUi = () => {
    const bar = backdrop.querySelector('#avc-preview-bar');
    const zoomBtn = backdrop.querySelector('#avc-zoom-btn');
    if (bar) bar.classList.toggle('is-zoomed', isZoomed);
    if (zoomBtn) {
      zoomBtn.textContent = isZoomed ? 'Perkecil Bingkai' : 'Perbesar Bingkai';
      zoomBtn.setAttribute('aria-pressed', isZoomed ? 'true' : 'false');
    }
  };

  const ensureVisiblePreviewForStyle = (styleKey, val) => {
    if (!val || val === 'none') return;
    const curCtx = session.getPreviewContext();
    if ((styleKey === 'haircut' || styleKey === 'headwear' || styleKey === 'eyewear' || styleKey === 'earrings') && curCtx.age < 3) {
      session.setPreviewStage('remaja');
      syncStageButtons();
    } else if (styleKey === 'makeup' && curCtx.age < 15) {
      session.setPreviewStage('dewasa');
      syncStageButtons();
    } else if (styleKey === 'facialHair' && curCtx.age < 18) {
      session.setPreviewStage('dewasa');
      syncStageButtons();
    }
  };

  const drawPreview = () => {
    const canvas = backdrop.querySelector('#avc-preview-canvas');
    const previewCtx = session.getPreviewContext();
    if (canvas) {
      renderAvatarToCanvas(canvas, session.getDraft(), previewCtx);
    }
    const capEl = backdrop.querySelector('#avc-preview-caption');
    if (capEl) {
      const ageTxt = `${previewCtx.age} th`;
      const lbl = String(previewCtx.stageLabel || '').trim();
      capEl.textContent = lbl && lbl !== ageTxt && !lbl.includes(ageTxt)
        ? `${ageTxt} · ${lbl}`
        : ageTxt;
    }
    const hintEl = backdrop.querySelector('#avc-preview-hint');
    if (hintEl) {
      hintEl.textContent = previewCtx.stageId === 'start'
        ? `Pratinjau ${startStageButtonLabel.toLowerCase()} (${session.getStartAge()} th)`
        : `Pratinjau usia ${previewCtx.age} th · Usia karakter tetap ${session.getStartAge()} th`;
    }
  };

  const bindBodyEvents = () => {
    const bodyEl = backdrop.querySelector('#avc-body');
    if (!bodyEl) return;

    // Slider kulit kontinu Nusantara (update langsung tanpa rebuild DOM)
    const skinSlider = bodyEl.querySelector('#avc-skin-slider');
    if (skinSlider) {
      const onSkinUpdate = (ev) => {
        const tone = Number(ev.target.value) / 100;
        session.setGene('skinTone', tone);
        const dotEl = bodyEl.querySelector('#avc-skin-dot');
        const lblEl = bodyEl.querySelector('#avc-skin-label');
        if (dotEl) dotEl.style.background = interpolateSkinColor(tone);
        if (lblEl) lblEl.textContent = getSkinToneLabel(tone);
        drawPreview();
      };
      skinSlider.addEventListener('input', onSkinUpdate);
      skinSlider.addEventListener('change', onSkinUpdate);
    }

    // Slider terkuantisasi (-1, 0, +1) -> update preview pada input & change tanpa hilangkan fokus drag
    bodyEl.querySelectorAll('[data-avc-gene-slider]').forEach((inp) => {
      const onGeneSlide = (ev) => {
        const key = inp.dataset.avcGeneSlider;
        const val = Number(ev.target.value);
        session.setGene(key, val);
        if (key === 'faceWidth' && session.getPreviewContext().age < 3) {
          session.setPreviewStage('remaja');
          syncStageButtons();
        }
        const valSpan = bodyEl.querySelector(`[data-avc-val="${key}"]`);
        const stepMap = SLIDER_STEP_LABELS[key];
        if (valSpan && stepMap) {
          valSpan.textContent = stepMap[String(val)] || 'Sedang';
        }
        drawPreview();
      };
      inp.addEventListener('input', onGeneSlide);
      inp.addEventListener('change', onGeneSlide);
    });

    // Preset genes
    const genePresetKeys = ['faceShape', 'eyeStyle', 'noseStyle', 'mouthStyle'];
    for (const geneKey of genePresetKeys) {
      const attr = `data-avc-gene-${geneKey.toLowerCase()}`;
      bodyEl.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.getAttribute(attr);
          if (!picked) return;
          session.setGene(geneKey, picked);
          if (geneKey === 'faceShape' && session.getPreviewContext().age < 3) {
            session.setPreviewStage('remaja');
            syncStageButtons();
          }
          renderBodyOnly();
          drawPreview();
        });
      });
    }

    // Swatch warna rambut
    bodyEl.querySelectorAll('[data-avc-hair-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        session.setGene('hairColor', btn.dataset.avcHairColor);
        renderBodyOnly();
        drawPreview();
      });
    });

    // Preset style (dengan perpindahan pratinjau otomatis bila fitur terkunci usia bayi/anak)
    const styleKeys = ['haircut', 'headwear', 'outfit', 'eyewear', 'facialHair', 'earrings', 'makeup'];
    for (const styleKey of styleKeys) {
      const attr = `data-avc-style-${styleKey}`;
      bodyEl.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute(attr);
          session.setStyle(styleKey, val);
          ensureVisiblePreviewForStyle(styleKey, val);
          renderBodyOnly();
          drawPreview();
        });
      });
    }

    // Swatch warna penutup kepala
    bodyEl.querySelectorAll('[data-avc-headwear-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        session.setStyle('headwearColor', btn.dataset.avcHeadwearColor);
        renderBodyOnly();
        drawPreview();
      });
    });

    // Swatch warna pakaian (langsung mengubah warna baju, termasuk saat sedang memakai seragam sekolah)
    bodyEl.querySelectorAll('[data-avc-outfit-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickedHex = btn.dataset.avcOutfitColor;
        const curDraft = session.getDraft();
        const curResolved = resolveEffectiveAppearance(curDraft, session.getPreviewContext()).outfit;
        if (curResolved === 'sd' || curResolved === 'smp' || curResolved === 'sma') {
          session.setStyle('outfit', 'kaus');
        }
        session.setStyle('outfitColor', pickedHex);
        renderBodyOnly();
        drawPreview();
      });
    });
  };

  const renderBodyOnly = () => {
    const bodyEl = backdrop.querySelector('#avc-body');
    if (!bodyEl) return;
    const prevScroll = bodyEl.scrollTop;
    bodyEl.innerHTML = renderTabBodyHtml(session);
    bindBodyEvents();
    bodyEl.scrollTop = prevScroll;
  };

  const renderShell = () => {
    const activeTab = session.getActiveTab();
    const activeStageId = session.getPreviewStage();
    const previewCtx = session.getPreviewContext();

    backdrop.innerHTML = `
      <div class="avc-sheet">
        <div class="avc-top">
          <div class="avc-head-row">
            <div class="avc-title-wrap">
              <span class="avc-title-tag">${esc(title)}</span>
            </div>
            <button type="button" class="avc-close-btn" id="avc-close" aria-label="Tutup">&times;</button>
          </div>

          <div class="avc-preview-bar ${isZoomed ? 'is-zoomed' : ''}" id="avc-preview-bar">
            <div class="avc-preview-polaroid" id="avc-polaroid-toggle" title="Ketuk untuk perbesar atau perkecil bingkai">
              <span class="avc-polaroid-tape" aria-hidden="true"></span>
              <div class="avc-canvas-box">
                <canvas id="avc-preview-canvas" width="256" height="256"></canvas>
              </div>
              <span class="avc-polaroid-caption" id="avc-preview-caption">${previewCtx.age} th · ${esc(previewCtx.stageLabel)}</span>
            </div>

            <div class="avc-preview-side">
              <div class="avc-preview-hint" id="avc-preview-hint"></div>
              <div class="avc-stage-grid">
                ${PREVIEW_STAGES.map((st) => `
                  <button
                    type="button"
                    class="avc-stage-btn ${st.id === activeStageId ? 'active' : ''}"
                    data-avc-stage="${st.id}"
                  >${esc(st.id === 'start' ? startStageButtonLabel : st.label)}</button>
                `).join('')}
              </div>
              <div class="avc-action-row">
                <button type="button" class="avc-rand-btn" id="avc-rand-btn">
                  ${pxIcon('dice', 14)} Acak Cepat
                </button>
                <button type="button" class="avc-zoom-btn" id="avc-zoom-btn" aria-pressed="${isZoomed ? 'true' : 'false'}">
                  ${isZoomed ? 'Perkecil Bingkai' : 'Perbesar Bingkai'}
                </button>
              </div>
            </div>
          </div>

          <div class="avc-tabs" role="tablist">
            ${CUSTOMIZER_TABS.map((t) => `
              <button
                type="button"
                role="tab"
                aria-selected="${t.id === activeTab ? 'true' : 'false'}"
                class="avc-tab-btn ${t.id === activeTab ? 'active' : ''}"
                data-avc-tab="${t.id}"
              >${esc(t.label)}</button>
            `).join('')}
          </div>
        </div>

        <div class="avc-body" id="avc-body">
          ${renderTabBodyHtml(session)}
        </div>

        <div class="avc-footer">
          <button type="button" class="avc-btn-cancel" id="avc-cancel">Batal</button>
          <button type="button" class="avc-btn-save" id="avc-save">Simpan Penampilan</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#avc-close')?.addEventListener('click', doCancel);
    backdrop.querySelector('#avc-cancel')?.addEventListener('click', doCancel);
    backdrop.querySelector('#avc-save')?.addEventListener('click', doSave);

    const toggleZoom = () => {
      isZoomed = !isZoomed;
      syncZoomUi();
    };
    backdrop.querySelector('#avc-zoom-btn')?.addEventListener('click', toggleZoom);
    backdrop.querySelector('#avc-polaroid-toggle')?.addEventListener('click', toggleZoom);

    backdrop.querySelector('#avc-rand-btn')?.addEventListener('click', () => {
      session.randomize(`avc_rand_${Date.now()}_${Math.floor(Math.random() * 100000)}`);
      renderBodyOnly();
      drawPreview();
    });

    backdrop.querySelectorAll('[data-avc-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextStage = btn.dataset.avcStage;
        session.setPreviewStage(nextStage);
        syncStageButtons();
        renderBodyOnly();
        drawPreview();
      });
    });

    backdrop.querySelectorAll('[data-avc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.avcTab;
        session.setActiveTab(nextTab);
        backdrop.querySelectorAll('[data-avc-tab]').forEach((el) => {
          const act = el.dataset.avcTab === nextTab;
          el.classList.toggle('active', act);
          el.setAttribute('aria-selected', act ? 'true' : 'false');
        });
        const bodyEl = backdrop.querySelector('#avc-body');
        if (bodyEl) {
          bodyEl.innerHTML = renderTabBodyHtml(session);
          bodyEl.scrollTop = 0;
          bindBodyEvents();
        }
      });
    });

    bindBodyEvents();
    drawPreview();
  };

  renderShell();
  return { session, close: closeAvatarCustomizerModal };
}

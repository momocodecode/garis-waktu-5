import { RELIGIONS, STRATA, rp } from '../../data/eras.js?v=v45';
import { getBirthCities, getCity } from '../../data/cities-data.js?v=v45';
import { pickRandomName } from '../../data/names.js?v=v45';
import { pickBirthQuiz, evaluateBirthQuiz } from '../../data/birth-quiz-data.js?v=v45';
import {
  getFamilyDynamicsByStrata,
  getFamilyDynamicById,
  getStrataGroupInfo,
  isValidDynamicForStrata,
  formatFamilyDynamicEffects
} from '../../data/family-dynamics-data.js?v=v45';
import { SeededRNG } from '../../engine/rng.js?v=v45';
import { getIqProfile, DEFAULT_IQ_MIN, DEFAULT_IQ_MAX } from '../../engine/quiz-assist.js?v=v45';
import {
  migrateLegacyAvatar,
  generateRandomAvatar,
  sanitizeAvatarForGender,
  avatarConfigToLegacy,
  normalizeAvatarConfig
} from '../../engine/avatar-v2-engine.js?v=v45';
import { renderAvatarToCanvas } from '../avatar-v2-renderer.js?v=v45';
import { openAvatarCustomizerModal, closeAvatarCustomizerModal } from '../avatar-customizer-modal.js?v=v45';
import { pxIcon } from '../pixel-icons.js?v=v45';
import { esc } from '../ui-config.js?v=v45';
import { mountIndonesiaMap } from '../indonesia-map.js?v=v45';
import { mountCityBanner, stopCityBanner, BANNER_WIDTH, BANNER_HEIGHT } from '../city-banner-canvas.js?v=v45';

let activeMapController = null;

export const START_STAGE_OPTIONS = [
  { id: 'birth', label: 'Lahir', age: 0, eduStage: null, desc: 'Mulai dari bayi' },
  { id: 'sd', label: 'Masuk SD', age: 6, eduStage: 'sd', desc: 'Pilih SD langsung' },
  { id: 'smp', label: 'Masuk SMP', age: 12, eduStage: 'smp', desc: 'Lulus SD, pilih SMP' },
  { id: 'sma', label: 'Masuk SMA', age: 15, eduStage: 'sma', desc: 'Lulus SMP, SPMB SMA' }
];

export function cleanupBirthScreen() {
  closeAvatarCustomizerModal();
  stopCityBanner();
  if (activeMapController) {
    activeMapController.destroy();
    activeMapController = null;
  }
}

export function getStartStageOption(startStageId) {
  return START_STAGE_OPTIONS.find((o) => o.id === startStageId) || START_STAGE_OPTIONS[0];
}

export function ensureDraftAvatarConfig(draft) {
  if (!draft) return null;
  const stage = getStartStageOption(draft.startStage);
  const gender = draft.gender === 'P' ? 'P' : 'L';
  if (draft.avatarConfig && draft.avatarConfig.v === 2) {
    draft.avatarConfig = sanitizeAvatarForGender(normalizeAvatarConfig(draft.avatarConfig), gender);
  } else {
    draft.avatarConfig = sanitizeAvatarForGender(
      migrateLegacyAvatar(draft.avatar || {}, {
        gender,
        age: stage.age,
        religion: draft.religion || undefined,
        seed: `birth_draft_${gender}_${draft.cityId || 'madiun'}`
      }),
      gender
    );
  }
  draft.avatar = avatarConfigToLegacy(draft.avatarConfig);
  return draft.avatarConfig;
}

export function buildBirthPreviewContext(draft) {
  const stage = getStartStageOption(draft?.startStage);
  return {
    age: stage.age,
    gender: draft?.gender === 'P' ? 'P' : 'L',
    religion: draft?.religion || undefined,
    eduStage: stage.eduStage,
    isWorking: false,
    happiness: 78
  };
}

export function randomizeBirthDraft(draft, rng) {
  const r = rng || new SeededRNG(Date.now() + Math.floor(Math.random() * 99999));
  const birthCities = getBirthCities();
  const stage = getStartStageOption(draft.startStage);
  draft.gender = r.chance(0.5) ? 'L' : 'P';
  draft.birthYear = 2026;
  draft.cityId = r.pick(birthCities).id;
  draft._mapZoomed = true;
  const pickedStrata = r.pick(STRATA).id;
  draft.strata = pickedStrata;
  const validDyns = getFamilyDynamicsByStrata(pickedStrata);
  draft.familyDynamic = validDyns.length ? r.pick(validDyns).id : '';
  draft.religion = r.pick(RELIGIONS);
  draft.name = pickRandomName(r, draft.gender, draft.birthYear, { cityId: draft.cityId, religion: draft.religion });
  draft.avatarConfig = sanitizeAvatarForGender(
    generateRandomAvatar({
      gender: draft.gender,
      age: stage.age,
      religion: draft.religion,
      seed: `rand_all_${draft.name}_${draft.cityId}_${r.int(1, 999999)}`
    }),
    draft.gender
  );
  draft.avatar = avatarConfigToLegacy(draft.avatarConfig);
  return draft;
}

const CLEAN_STRATA_DISPLAY = {
  miskin: 'Ekonomi Terbatas (Miskin)',
  menengah_bawah: 'Ekonomi Terbatas (Menengah Bawah)',
  menengah: 'Kelas Menengah',
  atas: 'Mapan',
  konglomerat: 'Elite'
};

function getStrataDisplayLabel(strataObj) {
  if (!strataObj) return '';
  return CLEAN_STRATA_DISPLAY[strataObj.id] || String(strataObj.label || '').replace(/\s*\/\s*/g, ' & ');
}

function renderCityCardHtml(city) {
  if (!city) return '';
  const pros = Array.isArray(city.pros) ? city.pros : [];
  const cons = Array.isArray(city.cons) ? city.cons : [];
  const costLabel = city.costLabel || (city.costIdx >= 1.15 ? 'Biaya Tinggi' : city.costIdx >= 0.95 ? 'Biaya Sedang' : 'Biaya Hemat');
  const desc = city.description || city.summary || '';
  const province = city.province || city.region || 'Indonesia';
  return `
    <div class="city-banner-wrap">
      <canvas
        class="city-banner-canvas"
        id="b-city-banner"
        width="${BANNER_WIDTH}"
        height="${BANNER_HEIGHT}"
        aria-label="Ilustrasi landmark pixel art ${esc(city.name)}"
      ></canvas>
      <span class="city-banner-badge">${esc(costLabel)}</span>
    </div>
    <div class="city-card-body">
      <div class="city-card-head">
        <div class="city-card-title">${esc(city.name)}</div>
        <div class="city-card-meta">${esc(province)} · UMK ${rp(city.umk)}</div>
      </div>
      ${desc ? `<div class="city-card-summary">${esc(desc)}</div>` : ''}
      <div class="city-card-cols">
        <div>
          <div class="city-col-label good">Kelebihan (+)</div>
          <ul class="city-perk-list">
            ${pros.map((p) => `<li>${esc(p)}</li>`).join('')}
          </ul>
        </div>
        <div>
          <div class="city-col-label warn">Kekurangan (−)</div>
          <ul class="city-perk-list">
            ${cons.map((c) => `<li>${esc(c)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>`;
}

function renderDynamicOptionsHtml(strataId, selectedDynId) {
  if (!strataId) {
    return `<option value="" selected>Acak (Mengikuti Strata)</option>`;
  }
  const groupInfo = getStrataGroupInfo(strataId);
  const options = getFamilyDynamicsByStrata(strataId);
  const validSel = isValidDynamicForStrata(selectedDynId, strataId) ? selectedDynId : '';
  return `
    <option value="" ${!validSel ? 'selected' : ''}>Acak (${esc(groupInfo.label)})</option>
    ${options.map((d) => `<option value="${d.id}" ${d.id === validSel ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
  `;
}

function renderDynamicSummaryHtml(strataId, selectedDynId) {
  if (!strataId) {
    return `<div class="birth-dyn-summary is-muted">Strata acak aktif. Dinamika keluarga akan dipilih otomatis mengikuti strata saat mulai.</div>`;
  }
  const dyn = isValidDynamicForStrata(selectedDynId, strataId) ? getFamilyDynamicById(selectedDynId) : null;
  if (!dyn) {
    const groupInfo = getStrataGroupInfo(strataId);
    return `<div class="birth-dyn-summary is-muted">Acak dari 4 dinamika keluarga kelompok ${esc(groupInfo.label)}.</div>`;
  }
  const fx = formatFamilyDynamicEffects(dyn);
  return `
    <div class="birth-dyn-summary">
      <div class="birth-dyn-desc">${esc(dyn.shortDesc)}</div>
      ${(fx.pros.length || fx.cons.length) ? `
        <div class="birth-dyn-effects">
          ${fx.pros.map((p) => `<span class="birth-dyn-pro">${esc(p)}</span>`).join('')}
          ${fx.cons.map((c) => `<span class="birth-dyn-con">${esc(c)}</span>`).join('')}
        </div>` : ''}
    </div>`;
}

export function renderBirthScreen(container, draft, onStart, onCancel) {
  cleanupBirthScreen();
  const rng = new SeededRNG(Date.now());
  const birthCities = getBirthCities();
  if (!draft.cityId || !birthCities.some((c) => c.id === draft.cityId)) {
    draft.cityId = birthCities[0]?.id || 'jakarta';
  }
  if (!draft.startStage) draft.startStage = 'birth';
  if (draft.familyDynamic === undefined) draft.familyDynamic = '';
  if (!draft.strata) {
    draft.familyDynamic = '';
  } else if (draft.familyDynamic && !isValidDynamicForStrata(draft.familyDynamic, draft.strata)) {
    draft.familyDynamic = '';
  }
  if (!draft.name) draft.name = pickRandomName(rng, draft.gender, draft.birthYear, { cityId: draft.cityId, religion: draft.religion || undefined });
  ensureDraftAvatarConfig(draft);

  const activeStage = getStartStageOption(draft.startStage);

  if (draft._quiz) {
    const qz = draft._quiz;
    if (qz.done) {
      const res = qz.result;
      const iqProf = getIqProfile(res.iq);
      container.innerHTML = `
        <div class="birth-top-bar">
          <div class="birth-header-title-wrap">
            <h1 class="birth-header-title">Hasil Tes Awal</h1>
          </div>
          <button class="birth-btn-sec" id="q-back">Ubah Data</button>
        </div>
        <div class="birth-notebook-wrap">
          <div class="birth-notebook-inner">
            <div class="birth-card" style="text-align:center;padding:18px 14px;">
              <div class="birth-sec-tag" style="margin-bottom:8px;">${esc(iqProf.label)}</div>
              <div style="font-size:32px;font-weight:800;color:var(--birth-green);font-family:var(--font-mono);">IQ ${res.iq}</div>
              <div style="font-size:12.5px;color:var(--birth-muted);margin-top:6px;line-height:1.5;font-weight:700;">
                Skor nalar: ${qz.iqCorrect} dari 5 benar · Kecerdasan awal: ${res.smarts}
              </div>
              <div style="font-size:12.5px;color:var(--birth-ink);margin-top:10px;padding-top:10px;border-top:1.5px dashed rgba(30,41,82,0.22);line-height:1.5;">
                ${esc(iqProf.summary)}
              </div>
            </div>
            <div class="birth-card" style="font-size:13px;line-height:1.5;">
              <strong>Bakat masih tersimpan</strong><br/>
              Potensi bakat yang terbentuk dari tes insting akan terbuka seiring sekolah, les, dan kegiatanmu nanti.
            </div>
            <button class="birth-cta-start" id="q-launch">Mulai (${activeStage.label}) sebagai ${esc(draft.name)}</button>
          </div>
        </div>`;
      container.querySelector('#q-back').addEventListener('click', () => { draft._quiz = null; renderBirthScreen(container, draft, onStart, onCancel); });
      container.querySelector('#q-launch').addEventListener('click', () => {
        ensureDraftAvatarConfig(draft);
        cleanupBirthScreen();
        const finalCfg = {
          ...draft,
          avatarConfig: normalizeAvatarConfig(draft.avatarConfig),
          avatar: avatarConfigToLegacy(draft.avatarConfig),
          quizResult: res
        };
        delete finalCfg._mapZoomed;
        delete finalCfg._avZoomed;
        draft._quiz = null;
        onStart(finalCfg);
      });
      return;
    }

    const cur = qz.items[qz.idx];
    const isIq = cur.kind === 'iq';
    container.innerHTML = `
      <div class="birth-top-bar">
        <div class="birth-header-title-wrap">
          <h1 class="birth-header-title">${isIq ? 'Tes Nalar' : 'Tes Insting'}</h1>
        </div>
        <span class="birth-sec-tag">Soal ${qz.idx + 1} dari ${qz.items.length}</span>
      </div>
      <div class="birth-notebook-wrap">
        <div class="birth-notebook-inner">
          <div class="birth-card" style="font-size:14px;font-weight:700;line-height:1.5;">${esc(cur.q)}</div>
          <div class="choice-stack">
            ${isIq
              ? cur.opts.map((o, i) => `<button class="birth-quiz-choice" data-qa="${i}">${esc(o)}</button>`).join('')
              : cur.opts.map((o, i) => `<button class="birth-quiz-choice" data-qa="${i}">${esc(o.text)}</button>`).join('')
            }
          </div>
          <div style="margin-top:6px;text-align:center;">
            <button class="birth-btn-sec" id="q-cancel">Batal &amp; Kembali</button>
          </div>
        </div>
      </div>`;
    container.querySelector('#q-cancel').addEventListener('click', () => { draft._quiz = null; renderBirthScreen(container, draft, onStart, onCancel); });
    container.querySelectorAll('[data-qa]').forEach((b) => b.addEventListener('click', () => {
      const pick = Number(b.dataset.qa);
      if (isIq) {
        if (pick === cur.a) qz.iqCorrect += 1;
      } else {
        const bonus = cur.opts[pick]?.bonus || {};
        for (const [k, v] of Object.entries(bonus)) {
          qz.talentBonus[k] = (qz.talentBonus[k] || 0) + v;
        }
      }
      qz.idx += 1;
      if (qz.idx >= qz.items.length) {
        qz.done = true;
        qz.result = evaluateBirthQuiz(new SeededRNG(Date.now()), qz.iqCorrect, qz.talentBonus);
      }
      renderBirthScreen(container, draft, onStart, onCancel);
    }));
    return;
  }

  const selectedCity = getCity(draft.cityId);

  container.innerHTML = `
    <div class="birth-top-bar">
      <div class="birth-header-title-wrap">
        <h1 class="birth-header-title">Catatan Awal Karakter</h1>
      </div>
      ${onCancel ? `<button type="button" class="birth-btn-sec" id="b-cancel">Kembali</button>` : ''}
    </div>
    <div class="birth-notebook-wrap">
      <div class="birth-notebook-inner">

        <!-- KARTU PENAMPILAN AWAL RINGKAS (AVATAR PIXEL ART V2 + CUSTOMIZER HYBRID) -->
        <section class="birth-card birth-appearance-card" id="b-appearance-card">
          <div class="birth-sec-head">
            <span class="birth-sec-tag">Penampilan Awal</span>
            <span class="birth-sec-meta" id="b-appearance-meta">Potret Usia ${activeStage.age} th · ${esc(activeStage.label)}</span>
          </div>
          <div class="birth-appearance-main">
            <div class="birth-polaroid-slot">
              <div class="birth-polaroid">
                <span class="birth-polaroid-tape" aria-hidden="true"></span>
                <div class="birth-polaroid-canvas-box" id="b-polaroid-zoom-box" title="Ketuk untuk perbesar atau perkecil bingkai">
                  <canvas id="birth-av" width="256" height="256"></canvas>
                </div>
                <span class="birth-polaroid-caption" id="b-polaroid-caption">${activeStage.age} th</span>
              </div>
            </div>
            <div class="birth-appearance-controls">
              <div class="birth-appearance-title">Potret Karakter Nusantara</div>
              <div class="birth-appearance-sub">Wajah &amp; gaya ikut menua otomatis mengikuti perjalanan hidup dan seragam sekolahmu.</div>
              <div class="birth-appearance-btns">
                <button type="button" class="birth-btn-sec birth-btn-face-rand" id="b-rand-face">${pxIcon('dice', 14)} Acak Wajah</button>
                <button type="button" class="birth-btn-face-custom" id="b-custom-face">Kustom Wajah</button>
                <button type="button" class="birth-btn-sec" id="b-zoom-face">${draft._avZoomed ? 'Perkecil' : 'Perbesar'}</button>
              </div>
            </div>
          </div>
        </section>

        <!-- KARTU TITIK MULAI & IDENTITAS -->
        <section class="birth-card">
          <div class="birth-sec-head">
            <span class="birth-sec-tag">Identitas &amp; Titik Mulai</span>
          </div>

          <div class="birth-field">
            <label class="birth-label">Titik Mulai Kehidupan</label>
            <div class="birth-stage-grid">
              ${START_STAGE_OPTIONS.map((opt) => {
                const isSel = draft.startStage === opt.id;
                return `
                  <button type="button" class="birth-stage-btn ${isSel ? 'active' : ''}" data-bstage="${opt.id}">
                    <span class="birth-stage-btn-top">
                      <span class="birth-stage-name">${opt.label}</span>
                      <span class="birth-stage-age">${opt.age} th</span>
                    </span>
                    <span class="birth-stage-desc">${opt.desc}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>

          <div class="birth-field">
            <label class="birth-label" for="b-name">Nama Karakter</label>
            <div class="birth-input-row">
              <input class="birth-input" id="b-name" value="${esc(draft.name)}" placeholder="Ketik nama..." />
              <button type="button" class="birth-btn-sec" id="b-rand-name">${pxIcon('dice', 14)} Acak</button>
            </div>
          </div>

          <div class="birth-field">
            <label class="birth-label">Jenis Kelamin</label>
            <div class="birth-seg-row">
              <button type="button" class="birth-seg-btn ${draft.gender === 'L' ? 'active' : ''}" data-bg="L">Laki-laki</button>
              <button type="button" class="birth-seg-btn ${draft.gender === 'P' ? 'active' : ''}" data-bg="P">Perempuan</button>
            </div>
          </div>
        </section>

        <!-- KARTU PETA INDONESIA INTERAKTIF & DETAIL KOTA -->
        <section class="birth-card">
          <div class="birth-sec-head">
            <span class="birth-sec-tag">Kota atau Desa Asal</span>
            <span class="birth-sec-meta">23 Lokasi Nusantara</span>
          </div>
          <div id="b-indonesia-map"></div>
          <div class="city-card" id="b-city-card">${renderCityCardHtml(selectedCity)}</div>
        </section>

        <!-- KARTU LATAR KELUARGA & DINAMIKA -->
        <section class="birth-card">
          <div class="birth-sec-head">
            <span class="birth-sec-tag">Latar Keluarga</span>
          </div>

          <div class="birth-two-col">
            <div class="birth-field">
              <label class="birth-label" for="b-strata">Strata Ekonomi</label>
              <select class="birth-select" id="b-strata">
                <option value="" ${!draft.strata ? 'selected' : ''}>Acak</option>
                ${STRATA.map((s) => `<option value="${s.id}" ${s.id === draft.strata ? 'selected' : ''}>${esc(getStrataDisplayLabel(s))}</option>`).join('')}
              </select>
            </div>

            <div class="birth-field">
              <label class="birth-label" for="b-family-dyn">Dinamika Keluarga</label>
              <select class="birth-select" id="b-family-dyn" ${!draft.strata ? 'disabled' : ''}>
                ${renderDynamicOptionsHtml(draft.strata, draft.familyDynamic)}
              </select>
            </div>
          </div>

          <div id="b-family-dyn-summary">
            ${renderDynamicSummaryHtml(draft.strata, draft.familyDynamic)}
          </div>

          <div class="birth-two-col" style="margin-top:10px;">
            <div class="birth-field">
              <label class="birth-label" for="b-rel">Agama Keluarga</label>
              <select class="birth-select" id="b-rel">
                <option value="" ${!draft.religion ? 'selected' : ''}>Acak</option>
                ${RELIGIONS.map((r) => `<option value="${r}" ${r === draft.religion ? 'selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </div>

            <div class="birth-field">
              <label class="birth-label" for="b-ori">Orientasi</label>
              <select class="birth-select" id="b-ori">
                <option value="alami" ${draft.orientation === 'alami' ? 'selected' : ''}>Alami (Pubertas)</option>
                <option value="Heteroseksual" ${draft.orientation === 'Heteroseksual' ? 'selected' : ''}>Heteroseksual</option>
                <option value="Gay/Lesbian" ${draft.orientation === 'Gay/Lesbian' ? 'selected' : ''}>Gay atau Lesbian</option>
                <option value="Biseksual" ${draft.orientation === 'Biseksual' ? 'selected' : ''}>Biseksual</option>
              </select>
            </div>
          </div>

          <div class="birth-field" style="margin-top:10px;">
            <label class="birth-label" for="b-mode">Mode Main</label>
            <select class="birth-select" id="b-mode">
              <option value="santai" ${draft.mode === 'santai' ? 'selected' : ''}>Santai (3× Putar Waktu)</option>
              <option value="ironman" ${draft.mode === 'ironman' ? 'selected' : ''}>Realistis (Tanpa Ulang)</option>
            </select>
          </div>
        </section>

        <!-- AKSI UTAMA -->
        <section class="birth-card" style="display:flex;flex-direction:column;gap:9px;">
          <button type="button" class="birth-btn-quiz" id="b-quiz">${pxIcon('brain', 15)} Tes IQ &amp; Bakat Awal</button>
          <div class="birth-cta-row">
            <button type="button" class="birth-btn-sec" id="b-rand-all">${pxIcon('dice', 14)} Acak Semua</button>
            <button type="button" class="birth-cta-start" id="b-start">Mulai (${activeStage.label})</button>
          </div>
          <div class="birth-iq-note">
            Tanpa tes awal, IQ dimulai pada kisaran standar ${DEFAULT_IQ_MIN}–${DEFAULT_IQ_MAX}. Jika IQ tinggi dari hasil tes, ujian memberi waktu ekstra dan petunjuk logika singkat.
          </div>
        </section>

      </div>
    </div>`;

  const redrawBirthPolaroid = () => {
    ensureDraftAvatarConfig(draft);
    const avCanvas = container.querySelector('#birth-av');
    if (avCanvas) {
      renderAvatarToCanvas(avCanvas, draft.avatarConfig, buildBirthPreviewContext(draft));
    }
  };
  redrawBirthPolaroid();

  const refreshCityDetailAndBanner = (cityObj) => {
    const card = container.querySelector('#b-city-card');
    if (!card) return;
    card.innerHTML = renderCityCardHtml(cityObj);
    const bannerCanvas = card.querySelector('#b-city-banner');
    if (bannerCanvas) {
      mountCityBanner(bannerCanvas, cityObj);
    }
  };

  // Mount initial pixel art banner for selected city
  const initBannerCanvas = container.querySelector('#b-city-banner');
  if (initBannerCanvas) {
    mountCityBanner(initBannerCanvas, selectedCity);
  }

  // Mount interactive Indonesia SVG Map
  const mapHost = container.querySelector('#b-indonesia-map');
  if (mapHost) {
    activeMapController = mountIndonesiaMap(mapHost, {
      selectedCityId: draft.cityId,
      initialZoomed: Boolean(draft._mapZoomed),
      onSelectCity: (cityId, cityObj) => {
        draft.cityId = cityId;
        draft._mapZoomed = Boolean(activeMapController?.getState()?.zoomedRegionId);
        refreshCityDetailAndBanner(cityObj || getCity(cityId));
      }
    });
  }

  const updateDynamicControl = () => {
    const dynSel = container.querySelector('#b-family-dyn');
    const dynSum = container.querySelector('#b-family-dyn-summary');
    if (!draft.strata) {
      draft.familyDynamic = '';
    } else if (draft.familyDynamic && !isValidDynamicForStrata(draft.familyDynamic, draft.strata)) {
      draft.familyDynamic = '';
    }
    if (dynSel) {
      dynSel.innerHTML = renderDynamicOptionsHtml(draft.strata, draft.familyDynamic);
      dynSel.disabled = !draft.strata;
      dynSel.value = draft.familyDynamic || '';
    }
    if (dynSum) {
      dynSum.innerHTML = renderDynamicSummaryHtml(draft.strata, draft.familyDynamic);
    }
  };

  const syncInputs = () => {
    draft.name = container.querySelector('#b-name').value;
    draft.birthYear = 2026;
    if (activeMapController) {
      const mState = activeMapController.getState();
      if (mState.selectedCityId) draft.cityId = mState.selectedCityId;
      draft._mapZoomed = Boolean(mState.zoomedRegionId);
    }
    draft.strata = container.querySelector('#b-strata').value;
    const dynEl = container.querySelector('#b-family-dyn');
    draft.familyDynamic = (draft.strata && dynEl && isValidDynamicForStrata(dynEl.value, draft.strata))
      ? dynEl.value
      : '';
    draft.religion = container.querySelector('#b-rel').value;
    draft.mode = container.querySelector('#b-mode').value;
    draft.orientation = container.querySelector('#b-ori').value;
  };

  container.querySelector('#b-strata').addEventListener('change', (e) => {
    draft.strata = e.target.value;
    updateDynamicControl();
  });

  container.querySelector('#b-family-dyn').addEventListener('change', (e) => {
    const val = e.target.value;
    draft.familyDynamic = (draft.strata && isValidDynamicForStrata(val, draft.strata)) ? val : '';
    const dynSum = container.querySelector('#b-family-dyn-summary');
    if (dynSum) dynSum.innerHTML = renderDynamicSummaryHtml(draft.strata, draft.familyDynamic);
  });

  container.querySelector('#b-cancel')?.addEventListener('click', () => {
    cleanupBirthScreen();
    onCancel();
  });

  const syncBirthZoom = () => {
    const row = container.querySelector('.birth-appearance-main');
    const btn = container.querySelector('#b-zoom-face');
    if (row) row.classList.toggle('is-zoomed', Boolean(draft._avZoomed));
    if (btn) btn.textContent = draft._avZoomed ? 'Perkecil' : 'Perbesar';
  };
  syncBirthZoom();
  const toggleBirthZoom = () => {
    draft._avZoomed = !draft._avZoomed;
    syncBirthZoom();
  };
  container.querySelector('#b-zoom-face')?.addEventListener('click', toggleBirthZoom);
  container.querySelector('#b-polaroid-zoom-box')?.addEventListener('click', toggleBirthZoom);

  container.querySelector('#b-rand-face')?.addEventListener('click', () => {
    syncInputs();
    const curStage = getStartStageOption(draft.startStage);
    draft.avatarConfig = sanitizeAvatarForGender(
      generateRandomAvatar({
        gender: draft.gender,
        age: curStage.age,
        religion: draft.religion || undefined,
        seed: `face_rand_${Date.now()}_${Math.floor(Math.random() * 100000)}`
      }),
      draft.gender
    );
    draft.avatar = avatarConfigToLegacy(draft.avatarConfig);
    redrawBirthPolaroid();
  });

  container.querySelector('#b-custom-face')?.addEventListener('click', () => {
    syncInputs();
    ensureDraftAvatarConfig(draft);
    const curStage = getStartStageOption(draft.startStage);
    openAvatarCustomizerModal({
      initialConfig: draft.avatarConfig,
      startAge: curStage.age,
      startStage: curStage.id,
      startStageLabel: curStage.label,
      gender: draft.gender,
      religion: draft.religion || '',
      onSave: (savedConfig) => {
        draft.avatarConfig = sanitizeAvatarForGender(savedConfig, draft.gender);
        draft.avatar = avatarConfigToLegacy(draft.avatarConfig);
        redrawBirthPolaroid();
      }
    });
  });

  container.querySelector('#b-rand-name').addEventListener('click', () => {
    syncInputs();
    draft.name = pickRandomName(new SeededRNG(Date.now() + Math.random() * 9999), draft.gender, draft.birthYear, { cityId: draft.cityId, religion: draft.religion || undefined });
    renderBirthScreen(container, draft, onStart, onCancel);
  });

  container.querySelectorAll('[data-bstage]').forEach((b) => b.addEventListener('click', () => {
    syncInputs();
    draft.startStage = b.dataset.bstage || 'birth';
    renderBirthScreen(container, draft, onStart, onCancel);
  }));

  container.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => {
    syncInputs();
    const nextGender = b.dataset.bg === 'P' ? 'P' : 'L';
    if (draft.gender !== nextGender) {
      draft.gender = nextGender;
      draft.avatarConfig = sanitizeAvatarForGender(draft.avatarConfig, draft.gender);
      draft.avatar = avatarConfigToLegacy(draft.avatarConfig);
    }
    renderBirthScreen(container, draft, onStart, onCancel);
  }));

  container.querySelector('#b-rand-all').addEventListener('click', () => {
    syncInputs();
    randomizeBirthDraft(draft, new SeededRNG(Date.now() + Math.floor(Math.random() * 99999)));
    renderBirthScreen(container, draft, onStart, onCancel);
  });

  container.querySelector('#b-quiz').addEventListener('click', () => {
    syncInputs();
    const r = new SeededRNG(Date.now() + Math.random() * 9999);
    draft._quiz = { items: pickBirthQuiz(r), idx: 0, iqCorrect: 0, talentBonus: {}, done: false, result: null };
    renderBirthScreen(container, draft, onStart, onCancel);
  });

  container.querySelector('#b-start').addEventListener('click', () => {
    syncInputs();
    ensureDraftAvatarConfig(draft);
    cleanupBirthScreen();
    const finalCfg = {
      ...draft,
      avatarConfig: normalizeAvatarConfig(draft.avatarConfig),
      avatar: avatarConfigToLegacy(draft.avatarConfig)
    };
    delete finalCfg._mapZoomed;
    delete finalCfg._avZoomed;
    onStart(finalCfg);
  });
}

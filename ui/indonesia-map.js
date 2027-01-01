// Peta Indonesia Interaktif (Clean Retro-Pixel SVG) untuk Layar Catatan Awal Karakter
// 6 Wilayah klikabel, zoom viewBox halus, pin kota tersinkron dengan daftar chip & tombol Acak.

import {
  INDONESIA_OVERVIEW_VIEWBOX,
  INDONESIA_REGIONS,
  getCity,
  getBirthCities,
  getCitiesByRegion,
  getRegionById,
  getCityRegion
} from '../data/cities-data.js?v=v45';
import { esc } from './ui-config.js?v=v45';

// Poligon retro-pixel bergerigi rapi untuk 6 wilayah kepulauan Indonesia (viewBox 400x176)
const REGION_ISLAND_POLYGONS = {
  sumatera: [
    // Daratan utama Sumatera (Aceh ke Lampung)
    '22,22 30,22 30,26 36,26 36,32 44,32 44,38 54,38 54,44 62,44 62,50 70,50 70,56 78,56 78,64 84,64 84,72 90,72 90,80 96,80 96,86 102,86 102,94 108,94 108,104 112,104 112,114 104,114 104,110 96,110 96,104 88,104 88,96 80,96 80,90 72,90 72,84 62,84 62,76 54,76 54,68 48,68 48,58 40,58 40,48 32,48 32,38 26,38 26,30 22,30',
    // Kepulauan Riau & Batam
    '96,62 104,62 104,68 96,68',
    // Bangka & Belitung
    '106,84 114,84 114,90 106,90',
    '116,88 122,88 122,93 116,93'
  ],
  jawa: [
    // Pulau Jawa (Banten hingga Banyuwangi)
    '108,118 122,118 122,120 144,120 144,118 160,118 160,122 186,122 186,126 198,126 198,132 202,132 202,137 190,137 190,139 170,139 170,136 146,136 146,134 128,134 128,130 112,130 112,124 108,124',
    // Pulau Madura
    '188,119 200,119 200,123 188,123'
  ],
  bali_nusra: [
    // Bali
    '204,130 214,130 214,138 204,138',
    // Lombok
    '218,132 228,132 228,139 218,139',
    // Sumbawa
    '232,133 250,133 250,140 232,140',
    // Flores
    '254,134 278,134 278,140 254,140',
    // Sumba
    '246,146 260,146 260,152 246,152',
    // Timor Barat (Kupang)
    '268,146 290,146 290,154 268,154'
  ],
  kalimantan: [
    // Wilayah Kalimantan Indonesia
    '142,66 154,66 154,58 168,58 168,50 184,50 184,42 204,42 204,48 214,48 214,58 220,58 220,70 214,70 214,82 208,82 208,94 198,94 198,104 182,104 182,98 166,98 166,94 152,94 152,84 142,84'
  ],
  sulawesi: [
    // Bentuk huruf K khas Sulawesi
    '234,62 248,62 248,54 262,54 262,48 274,48 274,56 266,56 266,62 254,62 254,70 264,70 264,76 250,76 250,86 260,86 260,104 252,104 252,94 242,94 242,110 230,110 230,90 236,90 236,74 234,74'
  ],
  maluku_papua: [
    // Halmahera (Maluku Utara)
    '282,52 292,52 292,60 296,60 296,68 288,68 288,74 282,74',
    // Seram & Ambon
    '290,86 312,86 312,94 290,94',
    // Buru
    '280,88 288,88 288,94 280,94',
    // Papua (Kepala Burung hingga Merauke & Jayapura)
    '318,74 334,74 334,82 344,82 344,78 362,78 362,80 388,80 388,130 374,130 374,122 362,122 362,112 348,112 348,102 336,102 336,94 322,94 322,84 318,84'
  ]
};

// Offset label singkat saat mode zoom agar tidak saling tumpang tindih di layar 390px
const PIN_LABEL_OFFSETS = {
  jakarta: { dx: 0, dy: -6, anchor: 'middle', short: 'Jakarta' },
  bandung: { dx: -2, dy: 8, anchor: 'middle', short: 'Bandung' },
  desa_jateng: { dx: -3, dy: 8, anchor: 'middle', short: 'Kalibening' },
  semarang: { dx: 0, dy: -6, anchor: 'middle', short: 'Semarang' },
  yogyakarta: { dx: 0, dy: 8, anchor: 'middle', short: 'Jogja' },
  madiun: { dx: 0, dy: 8, anchor: 'middle', short: 'Madiun' },
  desa_jatim: { dx: 0, dy: -6, anchor: 'middle', short: 'Sumberrejo' },
  surabaya: { dx: 5, dy: -5, anchor: 'start', short: 'Surabaya' },
  malang: { dx: 5, dy: 7, anchor: 'start', short: 'Malang' },
  medan: { dx: 0, dy: -7, anchor: 'middle', short: 'Medan' },
  batam: { dx: 6, dy: -5, anchor: 'start', short: 'Batam' },
  padang: { dx: -6, dy: 5, anchor: 'end', short: 'Padang' },
  palembang: { dx: 6, dy: 6, anchor: 'start', short: 'Palembang' },
  denpasar: { dx: -2, dy: -7, anchor: 'middle', short: 'Denpasar' },
  mataram: { dx: 4, dy: 9, anchor: 'start', short: 'Mataram' },
  kupang: { dx: 0, dy: -7, anchor: 'middle', short: 'Kupang' },
  pontianak: { dx: 0, dy: -7, anchor: 'middle', short: 'Pontianak' },
  banjarmasin: { dx: 0, dy: 10, anchor: 'middle', short: 'Banjarmasin' },
  balikpapan: { dx: 6, dy: -6, anchor: 'start', short: 'Balikpapan' },
  manado: { dx: -4, dy: -7, anchor: 'middle', short: 'Manado' },
  makassar: { dx: 6, dy: 4, anchor: 'start', short: 'Makassar' },
  ambon: { dx: 0, dy: -7, anchor: 'middle', short: 'Ambon' },
  jayapura: { dx: -4, dy: -7, anchor: 'end', short: 'Jayapura' }
};

export function parseViewBox(vbStr) {
  const parts = String(vbStr || INDONESIA_OVERVIEW_VIEWBOX).trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return [0, 0, 400, 176];
  }
  return parts;
}

export function getRegionZoomViewBox(regionId) {
  if (!regionId) return INDONESIA_OVERVIEW_VIEWBOX;
  const reg = getRegionById(regionId);
  return reg ? reg.viewBox : INDONESIA_OVERVIEW_VIEWBOX;
}

export function getPinLabelOffset(cityId) {
  return PIN_LABEL_OFFSETS[cityId] || { dx: 0, dy: -7, anchor: 'middle', short: getCity(cityId)?.name || '' };
}

export function getMapStateForCity(cityId, zoomed = false) {
  const city = getCity(cityId);
  const region = getCityRegion(city.id);
  const activeRegionId = zoomed ? region.id : null;
  return {
    selectedCityId: city.id,
    regionId: region.id,
    zoomedRegionId: activeRegionId,
    viewBox: getRegionZoomViewBox(activeRegionId),
    regionCities: getCitiesByRegion(region.id)
  };
}

function isReducedMotion() {
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-reduce-motion') === '1') {
    return true;
  }
  return false;
}

function buildMapMarkup(state) {
  const birthCities = getBirthCities();
  const activeCity = getCity(state.selectedCityId);
  const activeRegion = getRegionById(state.focusedRegionId) || getCityRegion(activeCity.id);
  const isZoomed = Boolean(state.zoomedRegionId);
  const visiblePinCities = isZoomed
    ? getCitiesByRegion(state.zoomedRegionId)
    : birthCities;
  const chipCities = getCitiesByRegion(activeRegion.id);
  const pinScale = isZoomed ? 0.56 : 1;

  return `
    <div class="id-map-shell">
      <div class="id-map-toolbar">
        <div class="id-map-status">
          <span class="id-map-status-region">${esc(activeRegion.name)}</span>
          <span class="id-map-status-city">${esc(activeCity.name)}</span>
        </div>
        <div class="id-map-toolbar-actions">
          ${isZoomed ? `<button type="button" class="id-map-mini-btn" data-map-reset="1">Lihat Semua Indonesia</button>` : ''}
          <button type="button" class="id-map-mini-btn is-accent" data-map-random="1">Acak Kota</button>
        </div>
      </div>

      <div class="id-map-stage ${isZoomed ? 'is-zoomed' : ''}">
        <svg class="id-map-svg" viewBox="${esc(state.currentViewBox)}" role="img" aria-label="Peta Interaktif Indonesia">
          <defs>
            <pattern id="id-map-sea-grid" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(30,41,82,0.06)" stroke-width="0.6" />
            </pattern>
          </defs>
          <rect x="-40" y="-20" width="480" height="220" fill="url(#id-map-sea-grid)" class="id-map-sea-bg" />

          ${INDONESIA_REGIONS.map((reg) => {
            const isActiveReg = reg.id === activeRegion.id;
            const polys = REGION_ISLAND_POLYGONS[reg.id] || [];
            return `
              <g class="id-map-region ${isActiveReg ? 'is-active' : ''}" data-region-group="${reg.id}" tabindex="0" role="button" aria-label="Wilayah ${esc(reg.name)}">
                ${polys.map((pts) => `<polygon points="${pts}" class="id-map-island" />`).join('')}
              </g>`;
          }).join('')}

          <g class="id-map-pins">
            ${visiblePinCities.map((c) => {
              const isSel = c.id === activeCity.id;
              const pos = c.mapPos || { x: 160, y: 120 };
              const lbl = getPinLabelOffset(c.id);
              const r = (isSel ? 4.4 : 3.0) * pinScale;
              const hitR = 9 * pinScale;
              const fontSize = isZoomed ? 4.6 : 6.2;
              const showLabel = isZoomed || isSel;
              return `
                <g class="id-map-pin ${isSel ? 'is-selected' : ''}" data-map-city="${c.id}" tabindex="0" role="button" aria-label="Pilih ${esc(c.name)}">
                  <circle cx="${pos.x}" cy="${pos.y}" r="${hitR}" class="id-map-pin-hit" />
                  ${isSel ? `<circle cx="${pos.x}" cy="${pos.y}" r="${r * 1.9}" class="id-map-pin-pulse" />` : ''}
                  <circle cx="${pos.x}" cy="${pos.y}" r="${r}" class="id-map-pin-dot" />
                  ${showLabel ? `
                    <text
                      x="${pos.x + (lbl.dx * (isZoomed ? 0.65 : 1))}"
                      y="${pos.y + (lbl.dy * (isZoomed ? 0.65 : 1))}"
                      text-anchor="${lbl.anchor}"
                      font-size="${fontSize}"
                      class="id-map-pin-label ${isSel ? 'is-selected' : ''}"
                    >${esc(lbl.short)}</text>` : ''}
                </g>`;
            }).join('')}
          </g>
        </svg>
        <div class="id-map-hint">${isZoomed ? 'Ketuk pin atau chip kota di bawah' : 'Ketuk pulau atau tombol wilayah untuk memperbesar'}</div>
      </div>

      <div class="id-map-region-pills" role="tablist" aria-label="Pilih Wilayah Indonesia">
        ${INDONESIA_REGIONS.map((reg) => {
          const isAct = reg.id === activeRegion.id;
          return `<button type="button" class="id-map-region-pill ${isAct ? 'active' : ''}" data-map-region="${reg.id}" role="tab" aria-selected="${isAct ? 'true' : 'false'}">${esc(reg.shortName)}</button>`;
        }).join('')}
      </div>

      <div class="id-map-city-chips" aria-label="Daftar Kota di ${esc(activeRegion.name)}">
        ${chipCities.map((c) => {
          const isSel = c.id === activeCity.id;
          return `<button type="button" class="id-map-city-chip ${isSel ? 'active' : ''}" data-chip-city="${c.id}">${esc(c.name)}</button>`;
        }).join('')}
      </div>
    </div>
  `;
}

export function mountIndonesiaMap(container, opts = {}) {
  if (!container) return null;
  const initialCity = getCity(opts.selectedCityId || 'madiun');
  const initialRegion = getCityRegion(initialCity.id);
  const startZoomed = Boolean(opts.initialZoomed);

  const state = {
    selectedCityId: initialCity.id,
    focusedRegionId: initialRegion.id,
    zoomedRegionId: startZoomed ? initialRegion.id : null,
    currentViewBox: startZoomed ? initialRegion.viewBox : INDONESIA_OVERVIEW_VIEWBOX
  };

  let viewBoxRafId = null;
  let destroyed = false;

  const cancelViewBoxAnim = () => {
    if (viewBoxRafId !== null && typeof globalThis.cancelAnimationFrame === 'function') {
      globalThis.cancelAnimationFrame(viewBoxRafId);
    }
    viewBoxRafId = null;
  };

  const animateSvgViewBox = (svgEl, fromStr, toStr) => {
    cancelViewBoxAnim();
    if (!svgEl || fromStr === toStr || isReducedMotion() || typeof globalThis.requestAnimationFrame !== 'function') {
      state.currentViewBox = toStr;
      if (svgEl) svgEl.setAttribute('viewBox', toStr);
      return;
    }
    const from = parseViewBox(fromStr);
    const to = parseViewBox(toStr);
    const duration = 230;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const step = (now) => {
      if (destroyed) return;
      const elapsed = Math.max(0, (now || Date.now()) - t0);
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const cur = from.map((v, i) => (v + (to[i] - v) * ease).toFixed(2)).join(' ');
      state.currentViewBox = cur;
      svgEl.setAttribute('viewBox', cur);
      if (t < 1) {
        viewBoxRafId = globalThis.requestAnimationFrame(step);
      } else {
        state.currentViewBox = toStr;
        svgEl.setAttribute('viewBox', toStr);
        viewBoxRafId = null;
      }
    };
    viewBoxRafId = globalThis.requestAnimationFrame(step);
  };

  const renderMap = (prevViewBox = state.currentViewBox) => {
    if (destroyed) return;
    const targetViewBox = getRegionZoomViewBox(state.zoomedRegionId);
    const renderViewBox = prevViewBox || targetViewBox;
    state.currentViewBox = renderViewBox;
    container.innerHTML = buildMapMarkup(state);

    const svgEl = container.querySelector('.id-map-svg');
    if (svgEl && renderViewBox !== targetViewBox) {
      animateSvgViewBox(svgEl, renderViewBox, targetViewBox);
    } else {
      state.currentViewBox = targetViewBox;
    }

    container.querySelectorAll('[data-region-group]').forEach((g) => {
      const handleRegion = () => {
        const regId = g.getAttribute('data-region-group');
        focusRegion(regId, true);
      };
      g.addEventListener('click', handleRegion);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleRegion();
        }
      });
    });

    container.querySelectorAll('[data-map-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const regId = btn.getAttribute('data-map-region');
        focusRegion(regId, true);
      });
    });

    container.querySelectorAll('[data-map-city]').forEach((pin) => {
      const handlePin = (e) => {
        e.stopPropagation();
        const cid = pin.getAttribute('data-map-city');
        selectCity(cid, { zoomToRegion: true, notify: true });
      };
      pin.addEventListener('click', handlePin);
      pin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePin(e);
        }
      });
    });

    container.querySelectorAll('[data-chip-city]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cid = chip.getAttribute('data-chip-city');
        selectCity(cid, { zoomToRegion: true, notify: true });
      });
    });

    container.querySelector('[data-map-reset]')?.addEventListener('click', () => {
      resetOverview();
    });

    container.querySelector('[data-map-random]')?.addEventListener('click', () => {
      randomizeCity();
    });
  };

  const focusRegion = (regionId, zoom = true) => {
    const reg = getRegionById(regionId);
    if (!reg) return;
    const prevVb = state.currentViewBox;
    state.focusedRegionId = reg.id;
    state.zoomedRegionId = zoom ? reg.id : null;
    const regCities = getCitiesByRegion(reg.id);
    let cityChanged = false;
    if (regCities.length && !regCities.some((c) => c.id === state.selectedCityId)) {
      state.selectedCityId = regCities[0].id;
      cityChanged = true;
    }
    renderMap(prevVb);
    if (cityChanged && typeof opts.onSelectCity === 'function') {
      opts.onSelectCity(state.selectedCityId, getCity(state.selectedCityId));
    }
  };

  const selectCity = (cityId, { zoomToRegion = false, notify = true } = {}) => {
    const city = getCity(cityId);
    if (!city || city.birthSelectable === false) return;
    const prevVb = state.currentViewBox;
    state.selectedCityId = city.id;
    state.focusedRegionId = city.regionId;
    if (zoomToRegion) {
      state.zoomedRegionId = city.regionId;
    }
    renderMap(prevVb);
    if (notify && typeof opts.onSelectCity === 'function') {
      opts.onSelectCity(city.id, city);
    }
  };

  const resetOverview = () => {
    const prevVb = state.currentViewBox;
    state.zoomedRegionId = null;
    renderMap(prevVb);
  };

  const randomizeCity = (rng = null) => {
    const birthCities = getBirthCities();
    if (!birthCities.length) return null;
    const pool = birthCities.length > 1
      ? birthCities.filter((c) => c.id !== state.selectedCityId)
      : birthCities;
    const picked = rng && typeof rng.pick === 'function'
      ? rng.pick(pool)
      : pool[Math.floor(Math.random() * pool.length)];
    selectCity(picked.id, { zoomToRegion: true, notify: true });
    return picked;
  };

  renderMap(state.currentViewBox);

  return {
    selectCity,
    focusRegion,
    resetOverview,
    randomizeCity,
    getState: () => ({ ...state }),
    destroy: () => {
      destroyed = true;
      cancelViewBoxAnim();
    }
  };
}

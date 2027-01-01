import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INDONESIA_OVERVIEW_VIEWBOX,
  INDONESIA_REGIONS,
  CITIES,
  getCity,
  getBirthCities,
  getCitiesByRegion,
  getRegionById,
  getCityRegion
} from '../data/cities-data.js?v=v45';
import { CITIES as ERAS_CITIES, getCity as erasGetCity } from '../data/eras.js?v=v45';
import { getSchoolCityLabel } from '../data/schools-national-data.js?v=v45';
import { getSchoolsForLevel } from '../engine/education-engine.js?v=v45';
import { isSchoolAtOriginCity, computeHousingCostYearly } from '../engine/student-housing-engine.js?v=v45';
import { createNewGame } from '../engine/state.js?v=v45';
import { migrateState } from '../engine/storage.js?v=v45';
import {
  BANNER_WIDTH,
  BANNER_HEIGHT,
  BANNER_FPS,
  FRAME_INTERVAL_MS,
  SUPPORTED_LANDMARKS,
  renderCityBannerFrame,
  createCityBannerController,
  mountCityBanner,
  stopCityBanner
} from '../ui/city-banner-canvas.js?v=v45';
import {
  parseViewBox,
  getRegionZoomViewBox,
  getPinLabelOffset,
  getMapStateForCity
} from '../ui/indonesia-map.js?v=v45';

const LEGACY_BIRTH_CITY_IDS = [
  'jakarta', 'surabaya', 'bandung', 'yogyakarta', 'semarang',
  'madiun', 'denpasar', 'medan', 'makassar', 'desa_jatim', 'desa_jateng'
];

const EXPECTED_REGION_COUNTS = {
  sumatera: 4,
  jawa: 9,
  bali_nusra: 3,
  kalimantan: 3,
  sulawesi: 2,
  maluku_papua: 2
};

test('1. Cities Data: 23 lokasi lahir lengkap lintas 6 wilayah, ID lama utuh, zero "/", dan sinkron re-export eras.js', () => {
  assert.equal(CITIES, ERAS_CITIES, 'eras.js harus me-re-export CITIES langsung dari cities-data.js');
  assert.equal(getCity, erasGetCity, 'eras.js harus me-re-export getCity langsung dari cities-data.js');

  const birthCities = getBirthCities();
  assert.equal(birthCities.length, 23, 'Harus ada tepat 23 lokasi kelahiran');
  assert.equal(INDONESIA_REGIONS.length, 6, 'Harus ada tepat 6 wilayah Indonesia');

  // Cek distribusi per wilayah
  for (const [regId, expectedCount] of Object.entries(EXPECTED_REGION_COUNTS)) {
    const reg = getRegionById(regId);
    assert.ok(reg, `Wilayah ${regId} harus ada`);
    assert.equal(reg.name.includes('/'), false, `Nama wilayah ${reg.name} tidak boleh mengandung '/'`);
    const list = getCitiesByRegion(regId);
    assert.equal(list.length, expectedCount, `Wilayah ${regId} harus punya ${expectedCount} lokasi (dapat ${list.length})`);
  }

  // Cek seluruh ID lama tetap utuh
  for (const legacyId of LEGACY_BIRTH_CITY_IDS) {
    const city = getCity(legacyId);
    assert.equal(city.id, legacyId, `ID kota lama '${legacyId}' wajib dipertahankan`);
    assert.equal(city.birthSelectable, true);
  }

  // Cek kelengkapan metadata & kebersihan teks (tanpa '/') di semua 23 kota lahir
  const seenIds = new Set();
  for (const c of birthCities) {
    assert.equal(seenIds.has(c.id), false, `Duplikat city id: ${c.id}`);
    seenIds.add(c.id);

    assert.ok(c.name && !c.name.includes('/'), `Nama kota invalid: ${c.name}`);
    assert.ok(c.province && c.province === c.region, `Province & alias region harus sinkron: ${c.id}`);
    assert.ok(getRegionById(c.regionId), `regionId valid untuk ${c.id}`);
    assert.ok(['metropolitan', 'kota_besar', 'kota_kecil', 'pedesaan'].includes(c.tier), `tier valid untuk ${c.id}`);
    assert.ok(c.umk >= 2000000 && c.umk <= 6000000, `UMK realistis untuk ${c.id}`);
    assert.ok(c.costIndex >= 0.6 && c.costIndex <= 1.5, `costIndex realistis untuk ${c.id}`);
    assert.equal(c.costIdx, c.costIndex, `Alias costIdx harus sama dengan costIndex untuk ${c.id}`);
    assert.ok(c.costLabel && !c.costLabel.includes('/'), `costLabel bersih tanpa '/' untuk ${c.id}`);
    assert.ok(c.description && !c.description.includes('/'), `description bersih tanpa '/' untuk ${c.id}`);
    assert.equal(c.summary, c.description, `Alias summary harus sama dengan description untuk ${c.id}`);
    assert.equal(Array.isArray(c.pros) && c.pros.length, 3, `${c.id} wajib punya 3 kelebihan`);
    assert.equal(Array.isArray(c.cons) && c.cons.length, 3, `${c.id} wajib punya 3 kekurangan`);
    for (const txt of [...c.pros, ...c.cons]) {
      assert.equal(txt.includes('/'), false, `Teks pro/con ${c.id} tidak boleh mengandung '/': ${txt}`);
    }
    assert.ok(
      c.mapPos && Number.isFinite(c.mapPos.x) && Number.isFinite(c.mapPos.y)
      && c.mapPos.x >= 10 && c.mapPos.x <= 395 && c.mapPos.y >= 10 && c.mapPos.y <= 170,
      `mapPos ${c.id} harus berada di dalam viewBox peta Indonesia`
    );
    assert.ok(
      c.bannerTheme && c.bannerTheme.sky && c.bannerTheme.nature && c.bannerTheme.landmark && c.bannerTheme.accentColor,
      `bannerTheme lengkap untuk ${c.id}`
    );
    assert.ok(
      SUPPORTED_LANDMARKS.includes(c.bannerTheme.landmark),
      `Landmark '${c.bannerTheme.landmark}' untuk ${c.id} wajib didukung oleh city-banner-canvas`
    );
  }
});

test('2. Sinkronisasi Lintas Modul: Sekolah (SD/SMP/SMA/KULIAH), Housing Cost, 4 Titik Mulai, dan migrasi save lama', () => {
  const birthCities = getBirthCities();
  const stages = ['birth', 'sd', 'smp', 'sma'];

  for (const c of birthCities) {
    assert.equal(getCity(c.id).id, c.id);
    const label = getSchoolCityLabel(c.id);
    assert.notEqual(label, 'Lokal', `getSchoolCityLabel('${c.id}') tidak boleh jatuh ke 'Lokal'`);
    assert.equal(label.includes('/'), false, `Label kota sekolah '${label}' tidak boleh mengandung '/'`);

    // Pastikan semua jenjang punya sekolah lokal
    for (const level of ['SD', 'SMP', 'SMA', 'KULIAH']) {
      const st = { char: { cityId: c.id, originCityId: c.id } };
      const schools = getSchoolsForLevel(level, 2026, c.id);
      const local = schools.filter((s) => !s.isAbroad && isSchoolAtOriginCity(st, s));
      const minExpected = (level === 'KULIAH' && c.type === 'desa') ? 1 : 2;
      assert.ok(local.length >= minExpected, `${level} di ${c.id} minimal ${minExpected} lokal (dapat ${local.length})`);
    }

    // Pastikan biaya kos/hunian ikut costIdx kota tanpa error
    const kosYearly = computeHousingCostYearly({ housingMode: 'day_school' }, 'kos_standar', c.id);
    assert.ok(kosYearly > 0, `computeHousingCostYearly harus > 0 untuk ${c.id}`);
  }

  // Verifikasi 4 Titik Mulai untuk sampel kota baru lintas 6 wilayah
  const sampleNewCities = ['palembang', 'batam', 'malang', 'mataram', 'kupang', 'balikpapan', 'banjarmasin', 'pontianak', 'manado', 'ambon', 'jayapura', 'padang'];
  for (const cid of sampleNewCities) {
    for (const stage of stages) {
      const st = createNewGame({ cityId: cid, startStage: stage, seed: 4242, strata: 'menengah', familyDynamic: 'gaji_bulanan_teratur' });
      assert.equal(st.char.cityId, cid, `cityId harus ${cid} untuk stage ${stage}`);
      assert.equal(st.char.originCityId, cid);
      assert.equal(st.char.familyDynamic, 'gaji_bulanan_teratur', 'Batch 1 Dinamika Keluarga wajib tetap sinkron');
      const expectedAge = stage === 'birth' ? 0 : stage === 'sd' ? 6 : stage === 'smp' ? 12 : 15;
      assert.equal(st.char.age, expectedAge);
    }
  }

  // Migrasi save lama (kota lama seperti desa_jatim & madiun) tidak rusak
  const legacySave = createNewGame({ cityId: 'desa_jatim', startStage: 'birth', seed: 101 });
  delete legacySave.char.familyDynamic;
  const migrated = migrateState(legacySave);
  assert.equal(migrated.char.cityId, 'desa_jatim');
  assert.equal(getCity(migrated.char.cityId).id, 'desa_jatim');
});

test('3. Peta Indonesia Interaktif: zoom viewBox per wilayah, koordinat pin, dan 2-way state sync', () => {
  const overview = parseViewBox(INDONESIA_OVERVIEW_VIEWBOX);
  assert.deepEqual(overview, [0, 0, 400, 176]);
  assert.equal(getRegionZoomViewBox(null), INDONESIA_OVERVIEW_VIEWBOX);

  for (const reg of INDONESIA_REGIONS) {
    const vb = parseViewBox(getRegionZoomViewBox(reg.id));
    assert.equal(vb.length, 4);
    assert.ok(vb[2] < 400 && vb[3] < 176, `Zoom wilayah ${reg.id} harus lebih rapat daripada overview`);
  }

  const stateZoomed = getMapStateForCity('jayapura', true);
  assert.equal(stateZoomed.selectedCityId, 'jayapura');
  assert.equal(stateZoomed.regionId, 'maluku_papua');
  assert.equal(stateZoomed.zoomedRegionId, 'maluku_papua');
  assert.equal(stateZoomed.viewBox, getRegionById('maluku_papua').viewBox);
  assert.ok(stateZoomed.regionCities.some((c) => c.id === 'ambon'));
  assert.ok(stateZoomed.regionCities.some((c) => c.id === 'jayapura'));

  for (const c of getBirthCities()) {
    const off = getPinLabelOffset(c.id);
    assert.ok(off.short && !off.short.includes('/'), `Label pin ${c.id} harus bersih tanpa '/'`);
    const reg = getCityRegion(c.id);
    assert.equal(reg.id, c.regionId);
  }
});

test('4. Pixel Art Scene Composer: 23 landmark ter-render bebas error, throttle 12-15 FPS, dan destroy() idempotent', () => {
  assert.equal(BANNER_WIDTH, 160);
  assert.equal(BANNER_HEIGHT, 44);
  assert.ok(BANNER_FPS >= 12 && BANNER_FPS <= 15, `FPS banner harus di rentang 12-15 (saat ini ${BANNER_FPS})`);

  // Mock 2D canvas context
  const makeMockCanvas = () => {
    const ops = [];
    const ctx = {
      fillStyle: '#000',
      imageSmoothingEnabled: true,
      clearRect(x, y, w, h) { ops.push(['clear', x, y, w, h]); },
      fillRect(x, y, w, h) { ops.push(['fill', x, y, w, h, this.fillStyle]); }
    };
    return {
      width: 0,
      height: 0,
      ops,
      getContext(kind) { return kind === '2d' ? ctx : null; }
    };
  };

  // Render seluruh 23 kota di berbagai frame tick
  for (const c of getBirthCities()) {
    const mockCanvas = makeMockCanvas();
    const ctx = mockCanvas.getContext('2d');
    renderCityBannerFrame(ctx, c, 0);
    renderCityBannerFrame(ctx, c, 15);
    assert.ok(mockCanvas.ops.length > 40, `Banner ${c.id} (${c.bannerTheme.landmark}) harus menggambar banyak layer pixel`);
  }

  // Uji throttling FPS dan pembersihan requestAnimationFrame / cancelAnimationFrame
  let nextId = 1;
  const scheduled = new Map();
  const cancelled = [];
  const fakeRaf = (cb) => {
    const id = nextId++;
    scheduled.set(id, cb);
    return id;
  };
  const fakeCaf = (id) => {
    cancelled.push(id);
    scheduled.delete(id);
  };

  const mockCanvas = makeMockCanvas();
  const ctrl = createCityBannerController(mockCanvas, 'palembang', {
    requestAnimationFrame: fakeRaf,
    cancelAnimationFrame: fakeCaf
  });

  ctrl.start();
  assert.equal(ctrl.isRunning(), true);
  assert.equal(ctrl.getFrameCount(), 1, 'Frame pertama langsung tergambar saat start()');
  assert.equal(scheduled.size, 1);

  // Simulasi 16ms (60Hz) — harus di-throttle (tidak menambah frame sebelum FRAME_INTERVAL_MS)
  const firstCb = [...scheduled.values()][0];
  scheduled.clear();
  firstCb(100);
  const framesAfterFirstTick = ctrl.getFrameCount();
  const cb2 = [...scheduled.values()][0];
  scheduled.clear();
  cb2(100 + 16);
  assert.equal(ctrl.getFrameCount(), framesAfterFirstTick, 'Frame dalam < FRAME_INTERVAL_MS harus di-throttle');

  // Simulasi setelah interval 14 FPS terlewati — frame bertambah
  const cb3 = [...scheduled.values()][0];
  scheduled.clear();
  cb3(100 + FRAME_INTERVAL_MS + 5);
  assert.equal(ctrl.getFrameCount(), framesAfterFirstTick + 1, 'Frame baru harus tergambar setelah interval FPS');

  // Ganti kota secara dinamis
  ctrl.setCity('jayapura');
  assert.equal(ctrl.getCityId(), 'jayapura');

  // Destroy harus menghentikan rAF dan aman dipanggil berkali-kali (idempotent)
  ctrl.destroy();
  assert.equal(ctrl.isRunning(), false);
  assert.equal(ctrl.isDestroyed(), true);
  assert.ok(cancelled.length >= 1, 'destroy() wajib memanggil cancelAnimationFrame');
  assert.doesNotThrow(() => {
    ctrl.destroy();
    ctrl.stop();
    stopCityBanner();
  });

  // Singleton mountCityBanner -> stopCityBanner
  const singletonCanvas = makeMockCanvas();
  const sCtrl = mountCityBanner(singletonCanvas, 'jakarta', {
    requestAnimationFrame: fakeRaf,
    cancelAnimationFrame: fakeCaf
  });
  assert.equal(sCtrl.isRunning(), true);
  stopCityBanner();
  assert.equal(sCtrl.isDestroyed(), true);
});

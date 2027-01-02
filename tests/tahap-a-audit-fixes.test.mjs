import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createNewGame, createLegacyChildState, createNpc } from '../engine/state.js?v=v45';
import { advanceTurn } from '../engine/time-loop.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import { ensureFinanceState, ensureMarketState } from '../engine/finance-engine.js?v=v45';
import {
  runPoliticsAction,
  buyProperty,
  openBusiness
} from '../engine/career-assets-engine.js?v=v45';
import {
  runUnderworldAction,
  runKeratonAction,
  runEliteAction
} from '../engine/underworld-engine.js?v=v45';
import { completeLaptopMinefield } from '../engine/phone-engine.js?v=v45';
import { getActivitySubOptions, runActivityOption } from '../engine/activity-engine.js?v=v45';
import { takeLoanProduct } from '../engine/credit-pinjol-engine.js?v=v45';
import { performRoleRelAction } from '../engine/relationship-engine.js?v=v45';
import { RANDOM_ANNUAL_EVENTS } from '../data/random-events-data.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createNewGame({
    name: overrides.name || 'Bima Nusantara',
    gender: overrides.gender || 'L',
    cityId: overrides.cityId || 'jakarta',
    strata: overrides.strata || 'menengah',
    birthYear: overrides.birthYear || 1995,
    religion: overrides.religion || 'Islam',
    seed: overrides.seed || 202701
  });
  s.char.age = overrides.age ?? 28;
  s.char.licenses.ktp = true;
  s.char.livingWithParents = overrides.livingWithParents ?? false;
  ensureFinanceState(s);
  s.finance.cash = overrides.cash ?? 0;
  s.finance.debt = 0;
  s.finance.bankAccount = {
    opened: true,
    type: 'reguler',
    bankName: 'Bank Nusantara',
    balance: overrides.bankBalance ?? 0,
    openedYear: 2015,
    dormant: false,
    dormantYears: 0,
    lastActiveYear: 2023
  };
  return s;
}

test('Tahap A.1: Aksi berbayar Politik, Dunia Bawah, Keraton & Lingkar Elite ditolak bersih saat saldo Rp 0 tanpa utang tersembunyi', () => {
  // 1. Politik (blusukan berbayar)
  const sPol = makeAdultState({ cash: 0, bankBalance: 0, age: 35 });
  sPol.career.jobId = 'dprd';
  sPol.career.isPolitik = true;
  sPol.career.title = 'Anggota DPRD';
  const beforeElec = sPol.politics?.electability;
  const rPol = runPoliticsAction(sPol, 'blusukan');
  assert.equal(rPol.ok, false, 'Politik blusukan harus ditolak saat saldo Rp 0');
  assert.equal(sPol.finance.debt, 0, 'Tidak boleh menambah utang tersembunyi');
  assert.equal(sPol.politics.actsThisYear, 0, 'Kuota aksi politik tidak terpakai saat gagal bayar');
  if (beforeElec !== undefined) assert.equal(sPol.politics.electability, beforeElec);

  // 2. Dunia Bawah (clean_pengacara berbayar)
  const sUw = makeAdultState({ cash: 0, bankBalance: 0, age: 27 });
  sUw.underworld = { heat: 50, rep: 30, connections: 20, territory: 10, actsThisYear: 0 };
  const rUw = runUnderworldAction(sUw, 'clean_pengacara');
  assert.equal(rUw.ok, false, 'Pengacara Dunia Bawah harus ditolak saat saldo Rp 0');
  assert.equal(sUw.finance.debt, 0, 'Tidak boleh menambah utang tersembunyi di Dunia Bawah');
  assert.equal(sUw.underworld.heat, 50, 'Heat tidak boleh turun bila pembayaran ditolak');

  // 3. Keraton (baksos berbayar)
  const sKer = makeAdultState({ cash: 0, bankBalance: 0, age: 30, cityId: 'yogyakarta' });
  sKer.char.isRoyal = true;
  const rKer = runKeratonAction(sKer, 'baksos');
  assert.equal(rKer.ok, false, 'Baksos Keraton harus ditolak saat saldo Rp 0');
  assert.equal(sKer.finance.debt, 0, 'Tidak boleh menambah utang tersembunyi di Keraton');
  assert.equal(sKer.keraton.actsThisYear, 0, 'Kuota Keraton tidak boleh terpotong bila baksos gagal bayar');

  // 4. Lingkar Elite (donasi_beasiswa berbayar)
  const sEl = makeAdultState({ cash: 0, bankBalance: 0, age: 38, strata: 'konglomerat' });
  sEl.finance.properties = [{ id: 'p_elite', name: 'Mansion', value: 15000000000, isLand: false }];
  const rEl = runEliteAction(sEl, 'donasi_beasiswa');
  assert.equal(rEl.ok, false, 'Donasi Lingkar Elite harus ditolak saat saldo Rp 0');
  assert.equal(sEl.finance.debt, 0, 'Tidak boleh menambah utang tersembunyi di Lingkar Elite');
  assert.equal(sEl.elite.totalPhilanthropy, 0, 'Total filantropi tidak boleh bertambah bila gagal bayar');
});

test('Tahap A.2: Kuota reward Minefield di Laptop dibatasi maksimal 2x per tahun', () => {
  const s = makeAdultState({ age: 24, cash: 5000000 });
  s.char.stats.kecerdasan = 50;
  s.char.stats.kebahagiaan = 50;
  s.char.hidden.stres = 50;
  s.finance.possessions = [{ id: 'pos_lp_1', itemId: 'lp_ultrabook', name: 'Laptop Ultrabook', subCategory: 'laptop', value: 12000000, condition: 95 }];

  const r1 = completeLaptopMinefield(s, true);
  assert.equal(r1.ok, true);
  assert.ok(r1.intelGain > 0 || r1.happyGain > 0, 'Kemenangan ke-1 harus memberi reward stat');

  const r2 = completeLaptopMinefield(s, { won: true, cellsCleared: 20 });
  assert.equal(r2.ok, true);
  assert.ok(r2.intelGain > 0 || r2.happyGain > 0, 'Kemenangan ke-2 harus masih memberi reward stat');

  const snapIntel = s.char.stats.kecerdasan;
  const snapHappy = s.char.stats.kebahagiaan;
  const snapStress = s.char.hidden.stres;

  const r3 = completeLaptopMinefield(s, true);
  assert.equal(r3.ok, true, 'Kemenangan ke-3 tetap boleh dimainkan santai');
  assert.equal(r3.rewardCapped, true, 'Kemenangan ke-3 harus ditandai rewardCapped');
  assert.equal(r3.intelGain, 0);
  assert.equal(r3.happyGain, 0);
  assert.equal(r3.stressDrop, 0);
  assert.equal(s.char.stats.kecerdasan, snapIntel, 'Kecerdasan tidak boleh naik setelah kuota habis');
  assert.equal(s.char.stats.kebahagiaan, snapHappy, 'Kebahagiaan tidak boleh naik setelah kuota habis');
  assert.equal(s.char.hidden.stres, snapStress, 'Stres tidak boleh turun setelah kuota habis');
});

test('Tahap A.3: Warisan Gen-2 mewariskan kripto tanpa saham, auto-buka rekening reguler, dan sinkronisasi S1/karier dewasa', () => {
  const parent = makeAdultState({ age: 68, cash: 120000000, bankBalance: 80000000, seed: 8801 });
  parent.char.willType = 'bagi_rata';
  ensureMarketState(parent);
  // Pastikan TIDAK punya saham, HANYA punya kripto
  for (const st of Object.values(parent.finance.market.stocks)) {
    st.ownedShares = 0;
  }
  const btc = parent.finance.market.crypto.BTC || Object.values(parent.finance.market.crypto)[0];
  assert.ok(btc, 'Katalog kripto harus tersedia');
  btc.ownedUnits = 2;
  btc.price = 500000000;
  parent.finance.investments.saham = 0;
  parent.finance.investments.kripto = 1000000000;

  const rng = new SeededRNG(42);
  const heir = createNpc(rng, {
    name: 'Raka Pratama',
    gender: 'L',
    role: 'Anak Laki-laki',
    group: 'children',
    age: 26,
    birthYear: (parent.char.birthYear + parent.char.age) - 26,
    job: 'Dokter Umum',
    monthlySalary: 14000000,
    cityId: 'jakarta'
  });
  parent.npcs.push(heir);

  const childState = createLegacyChildState(parent, heir, 0);
  const inheritedBtc = childState.finance.market?.crypto?.[btc.code] || Object.values(childState.finance.market?.crypto || {})[0];

  assert.ok(inheritedBtc && inheritedBtc.ownedUnits > 0, 'Kripto harus diwariskan walau orang tua tidak memiliki saham');
  assert.equal(inheritedBtc.ownedUnits, 2, 'Pewaris tunggal (1 anak) harus menerima 100% unit kripto');
  assert.ok(childState.finance.investments.kripto > 0, 'investments.kripto harus sinkron dengan nilai kripto warisan');

  // Auto-open rekening bank reguler aktif untuk ahli waris dewasa (>= 18)
  assert.equal(childState.finance.bankAccount?.opened, true, 'Ahli waris dewasa wajib otomatis memiliki rekening terbuka');
  assert.equal(childState.finance.bankAccount?.type, 'reguler', 'Rekening warisan dewasa harus bertipe reguler');
  assert.equal(childState.finance.bankAccount?.dormant, false, 'Rekening warisan dewasa harus aktif (tidak dorman)');

  // Sinkronisasi pendidikan S1 & karier dewasa (usia >= 22 dengan profesi sarjana)
  assert.equal(childState.edu.ijazahTertinggi, 'S1', 'Anak usia 26 berprofesi Dokter harus minimal S1');
  assert.ok(childState.career.jobId, 'Anak usia 26 berprofesi dewasa harus membawa jobId awal');
  assert.equal(childState.career.title, 'Dokter Umum');
  assert.ok(childState.career.history.length >= 1, 'Riwayat karier awal Gen-2 harus tercatat');

  // Hormati wasiat wakaf (kripto tidak diwariskan)
  parent.char.willType = 'wakaf';
  const wakafState = createLegacyChildState(parent, heir, 0);
  assert.equal(wakafState.finance.investments.kripto, 0, 'Wasiat wakaf tidak boleh mewariskan kripto');
});

test('Tahap A.4: Guard menopause perempuan usia >= 48 & pensiun strata atas/konglomerat + semua grup NPC dewasa', () => {
  // Menopause female 62
  const fem62 = makeAdultState({ gender: 'P', age: 62, cash: 200000000 });
  const rng = new SeededRNG(77);
  fem62.npcs.push(createNpc(rng, {
    name: 'Hendra', gender: 'L', role: 'Suami', group: 'partner', age: 64, birthYear: 1960, cityId: 'jakarta'
  }));
  const opts = getActivitySubOptions(fem62, 'fertility');
  for (const id of ['toggle_kb', 'ivf', 'steril']) {
    const o = opts.find((x) => x.id === id);
    assert.equal(o?.locked, true, `Opsi ${id} harus terkunci di usia 62 (menopause)`);
    const res = runActivityOption(fem62, 'fertility', id);
    assert.equal(res.ok, false, `Aksi ${id} harus ditolak di usia 62`);
    assert.match(res.msg, /menopause/i);
  }

  // Pensiun strata 'atas' & 'konglomerat' + NPC bukan parents/partner (misal siblings & friends)
  const sRet = makeAdultState({ age: 35, strata: 'atas', cash: 50000000, seed: 5511 });
  const sib62 = createNpc(rng, {
    name: 'Budi Kakak', gender: 'L', role: 'Kakak Laki-laki', group: 'siblings',
    age: 61, birthYear: 1965, job: 'Wiraswasta', monthlySalary: 10000000, strata: 'atas', cityId: 'jakarta'
  });
  const friend62 = createNpc(rng, {
    name: 'Sari Teman', gender: 'P', role: 'Sahabat', group: 'friends',
    age: 61, birthYear: 1965, job: 'Pengusaha', monthlySalary: 20000000, strata: 'konglomerat', cityId: 'jakarta'
  });
  sRet.npcs.push(sib62, friend62);
  advanceTurn(sRet);
  assert.equal(sib62.retired, true, 'NPC saudara usia 62 wajib bisa pensiun');
  assert.equal(sib62.job, 'Pensiunan', 'NPC strata atas wajib menerima pensiun formal (Pensiunan)');
  assert.equal(sib62.monthlySalary, 3500000, 'Uang pensiun formal harus 35% dari gaji');
  assert.equal(friend62.retired, true, 'NPC teman usia 62 wajib bisa pensiun');
  assert.equal(friend62.job, 'Pensiunan', 'NPC strata konglomerat wajib menerima pensiun formal');
  assert.equal(friend62.monthlySalary, 7000000);
});

test('Tahap A.5: Abroad guards di Jepang, sinkronisasi livingWithParents, dan promosi Pacar Sekolah -> Pacar', () => {
  // Abroad guards in Japan
  const jp = makeAdultState({ age: 29, cash: 500000000, bankBalance: 500000000 });
  jp.char.country = 'Jepang';
  jp.char.abroadCity = 'Tokyo';
  jp.char.isRoyal = true;

  const rPinjolLegal = takeLoanProduct(jp, 'pinjol_legal');
  assert.equal(rPinjolLegal.ok, false, 'Pinjol legal domestik harus diblokir saat di luar negeri');
  const rPinjolIlegal = takeLoanProduct(jp, 'pinjol_ilegal');
  assert.equal(rPinjolIlegal.ok, false, 'Pinjol ilegal domestik harus diblokir saat di luar negeri');

  const rKeraton = runKeratonAction(jp, 'kirab');
  assert.equal(rKeraton.ok, false, 'Aksi Keraton harus diblokir saat di luar negeri');
  const rOrmas = runUnderworldAction(jp, 'ormas_keamanan');
  assert.equal(rOrmas.ok, false, 'Aksi Ormas lokal harus diblokir saat di luar negeri');

  const rKpr = buyProperty(jp, 'rumah_kpr', false);
  assert.equal(rKpr.ok, false, 'KPR Subsidi domestik harus diblokir saat di luar negeri');
  const rWarung = openBusiness(jp, 'warung_kopi');
  assert.equal(rWarung.ok, false, 'UMKM fisik kaki lima domestik harus diblokir saat di luar negeri');

  // Beli rumah hunian saat livingWithParents === true -> auto livingWithParents = false
  const homeBuyer = makeAdultState({ age: 26, cash: 900000000, livingWithParents: true });
  const rBuy = buyProperty(homeBuyer, 'rumah_kota', false);
  assert.equal(rBuy.ok, true);
  assert.equal(homeBuyer.char.livingWithParents, false, 'Membeli rumah hunian harus mengubah livingWithParents menjadi false');

  // Menikah dengan penghasilan tetap saat livingWithParents === true -> auto livingWithParents = false
  const wedState = makeAdultState({ age: 27, cash: 200000000, livingWithParents: true });
  wedState.career.jobId = 'admin_swasta';
  wedState.career.salary = 8000000;
  const rng = new SeededRNG(99);
  const fiance = createNpc(rng, {
    name: 'Dina', gender: 'P', role: 'Tunangan', group: 'partner', age: 26, birthYear: 1998, cityId: 'jakarta', closeness: 95
  });
  wedState.npcs.push(fiance);
  const rWed = performRoleRelAction(wedState, fiance.id, 'wedding');
  assert.equal(rWed.ok, true);
  assert.equal(wedState.char.livingWithParents, false, 'Menikah dengan penghasilan tetap harus keluar dari status numpang orang tua');

  // Orang tua wafat semua -> livingWithParents = false + Pacar Sekolah usia 19 -> Pacar
  const sTurn = makeAdultState({ age: 18, cash: 10000000, livingWithParents: true, seed: 3030 });
  sTurn.npcs.forEach((n) => {
    if (n.group === 'parents') {
      n.alive = false;
      n.group = 'late';
    }
  });
  const schoolGf = createNpc(rng, {
    name: 'Nadia', gender: 'P', role: 'Pacar Sekolah', group: 'partner', age: 18, birthYear: 2005, cityId: 'jakarta', closeness: 80
  });
  sTurn.npcs.push(schoolGf);
  advanceTurn(sTurn);
  assert.equal(sTurn.char.livingWithParents, false, 'Jika seluruh orang tua tiada, livingWithParents wajib false');
  assert.equal(schoolGf.role, 'Pacar', 'Pacar Sekolah usia >= 19 wajib naik menjadi Pacar');
});

test('Tahap A.6: Audit sanitasi esc() minor & penghapusan kunci mati minYear', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const assetsModals = fs.readFileSync(path.join(root, 'ui/assets-modals.js'), 'utf8');
  const lesTab = fs.readFileSync(path.join(root, 'ui/screens/les-tab.js'), 'utf8');

  assert.doesNotMatch(assetsModals, /\$\{p\.name\}/, 'ui/assets-modals.js tidak boleh menyisakan ${p.name} mentah tanpa esc()');
  assert.match(lesTab, /\$\{esc\(c\.name\)\}/, 'ui/screens/les-tab.js harus membungkus c.name dengan esc()');

  const withMinYear = RANDOM_ANNUAL_EVENTS.filter((e) => e?.cond && Object.prototype.hasOwnProperty.call(e.cond, 'minYear'));
  assert.equal(withMinYear.length, 0, 'Tidak boleh ada lagi kunci kondisi mati minYear di random-events-data.js');
});

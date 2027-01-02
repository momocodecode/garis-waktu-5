import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../engine/state.js?v=v45';
import { openBankAccount } from '../engine/finance-engine.js?v=v45';
import {
  getAvailableSocialCategories,
  getNpcContextMode,
  hasSharedChildWithNpc,
  performInstantSocialInteraction,
  processAnnualSocialMaintenance
} from '../engine/social-interaction-engine.js?v=v45';
import {
  getNpcInteractionMenu,
  requestNpcFinanceAccess
} from '../engine/relationship-engine.js?v=v45';
import {
  getNpcContextPhaseBadge,
  renderNpcInteractionSectionHtml
} from '../ui/npc-interaction-modal.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: 'Raka Pratama',
    gender: 'L',
    religion: 'Islam',
    cityId: overrides.cityId || 'jakarta',
    strataId: 'menengah',
    mode: 'santai',
    seed: overrides.seed || 45301
  });
  s.char.age = overrides.age ?? 29;
  s.char.licenses.ktp = true;
  s.finance.cash = overrides.cash ?? 5_000_000;
  s.finance.debt = 0;
  return s;
}

function addTestNpc(state, props) {
  const npc = {
    id: props.id || `npc_test_${Math.random().toString(36).slice(2, 8)}`,
    name: props.name || 'Sinta Dewi',
    gender: props.gender || 'P',
    group: props.group || 'children',
    role: props.role || 'Anak',
    age: props.age ?? 1,
    alive: true,
    closeness: props.closeness ?? 65,
    trust: props.trust ?? 65,
    respect: props.respect ?? 65,
    trait: props.trait || 'Hangat',
    mood: props.mood || 'tenang',
    job: props.job || 'Bayi',
    cityId: props.cityId || state.char.cityId,
    country: props.country || 'Indonesia',
    memories: [],
    ...props
  };
  state.npcs.push(npc);
  return npc;
}

test('RELASI-3.1: Bayi (age <= 2) & Balita (age 3-5) hanya menerima kategori asuh_bayi/asuh_balita dan memblokir semua aksi dewasa', () => {
  const s = makeAdultState({ cash: 0, seed: 45301 });
  const baby = addTestNpc(s, {
    id: 'child_baby_1',
    name: 'Bening Kecil',
    group: 'children',
    role: 'Anak',
    age: 1,
    job: 'Bayi'
  });
  const toddler = addTestNpc(s, {
    id: 'child_toddler_4',
    name: 'Bima Balita',
    group: 'children',
    role: 'Anak',
    age: 4,
    job: 'Balita'
  });

  // 1) Bayi (usia 1)
  assert.equal(getNpcContextMode(s, baby), 'baby');
  const babyCats = getAvailableSocialCategories(s, baby);
  assert.deepEqual(babyCats.map((c) => c.id), ['asuh_bayi'], 'Bayi wajib HANYA menampilkan kategori asuh_bayi');
  const babyIds = babyCats[0].items.map((i) => i.id);
  for (const expected of ['bayi_gendong', 'bayi_susu', 'bayi_popok', 'bayi_cilukba', 'bayi_jemur', 'bayi_posyandu', 'bayi_ninabobo']) {
    assert.ok(babyIds.includes(expected), `Bayi harus punya aksi ${expected}`);
  }
  const babyMenuIds = getNpcInteractionMenu(s, baby).map((m) => m.id);
  for (const forbidden of ['akrab_minta_nasihat', 'akrab_curhat_rencana', 'konflik_serang_fisik', 'konflik_debat_pendapat', 'deal', 'recruit', 'bazaar', 'give_money']) {
    assert.ok(!babyIds.includes(forbidden), `Bayi tidak boleh punya aksi sosial ${forbidden}`);
    assert.ok(!babyMenuIds.includes(forbidden), `Bayi tidak boleh punya menu aksi ${forbidden}`);
  }

  // Eksekusi aksi bayi: gendong & posyandu (1x/tahun + kenangan)
  const closeBefore = baby.closeness;
  const gendongRes = performInstantSocialInteraction(s, baby.id, 'bayi_gendong');
  assert.equal(gendongRes.ok, true, gendongRes.msg);
  assert.ok(baby.closeness > closeBefore, 'Gendong bayi harus menaikkan kedekatan');

  const pos1 = performInstantSocialInteraction(s, baby.id, 'bayi_posyandu');
  assert.equal(pos1.ok, true, pos1.msg);
  assert.ok(baby.memories.some((m) => /posyandu|imunisasi/i.test(m)), 'Posyandu harus tercatat di npc.memories');
  const pos2 = performInstantSocialInteraction(s, baby.id, 'bayi_posyandu');
  assert.equal(pos2.ok, false, 'Posyandu harus dibatasi 1x per tahun');

  // 2) Balita (usia 4)
  assert.equal(getNpcContextMode(s, toddler), 'toddler');
  const toddlerCats = getAvailableSocialCategories(s, toddler);
  assert.deepEqual(toddlerCats.map((c) => c.id), ['asuh_balita'], 'Balita wajib HANYA menampilkan kategori asuh_balita');
  const toddlerIds = toddlerCats[0].items.map((i) => i.id);
  for (const expected of ['balita_dongeng', 'balita_gambar', 'balita_taman', 'balita_jajan', 'balita_calistung', 'balita_doa', 'balita_tantrum']) {
    assert.ok(toddlerIds.includes(expected), `Balita harus punya aksi ${expected}`);
  }
  const toddlerMenuIds = getNpcInteractionMenu(s, toddler).map((m) => m.id);
  for (const forbidden of ['akrab_minta_nasihat', 'akrab_curhat_rencana', 'konflik_serang_fisik', 'konflik_debat_pendapat', 'deal', 'recruit', 'bazaar', 'give_money']) {
    assert.ok(!toddlerIds.includes(forbidden), `Balita tidak boleh punya aksi sosial ${forbidden}`);
    assert.ok(!toddlerMenuIds.includes(forbidden), `Balita tidak boleh punya menu aksi ${forbidden}`);
  }

  // balita_jajan: ditolak jika kas & bank = 0 (tanpa utang), sukses jika bank cukup
  s.finance.cash = 0;
  s.finance.debt = 0;
  const jajanFail = performInstantSocialInteraction(s, toddler.id, 'balita_jajan');
  assert.equal(jajanFail.ok, false, 'Belikan jajan balita harus gagal saat kas & bank Rp 0');
  assert.equal(s.finance.debt, 0, 'Jajan gagal tidak boleh membuat utang');

  s.finance.cash = 2_000_000;
  openBankAccount(s, { initialDeposit: 1_500_000 });
  s.finance.cash = 0;
  const bankBefore = s.finance.bankAccount.balance;
  const jajanOk = performInstantSocialInteraction(s, toddler.id, 'balita_jajan');
  assert.equal(jajanOk.ok, true, jajanOk.msg);
  assert.ok(s.finance.bankAccount.balance < bankBefore, 'balita_jajan harus menarik dari rekening bank saat kas = 0');
  assert.equal(s.finance.debt, 0, 'Tidak boleh ada utang setelah beli jajan dari bank');

  // Minta izin lihat keuangan ditolak untuk bayi & balita
  assert.equal(requestNpcFinanceAccess(s, baby.id).ok, false);
  assert.equal(requestNpcFinanceAccess(s, toddler.id).ok, false);
});

test('RELASI-3.2: Anak sekolah (age 6-12) memblokir aksi dewasa dan mempertahankan aksi ramah anak', () => {
  const s = makeAdultState({ seed: 45302 });
  const kid = addTestNpc(s, {
    id: 'child_school_9',
    name: 'Nadia SD',
    group: 'children',
    role: 'Anak',
    age: 9,
    job: 'Pelajar SD'
  });

  assert.equal(getNpcContextMode(s, kid), 'child');
  const cats = getAvailableSocialCategories(s, kid);
  const allIds = cats.flatMap((c) => c.items.map((i) => i.id));
  const menuIds = getNpcInteractionMenu(s, kid).map((m) => m.id);

  // Aksi dewasa wajib terblokir
  for (const blocked of [
    'akrab_minta_nasihat',
    'akrab_curhat_rencana',
    'santai_nongkrong_sore',
    'konflik_debat_pendapat',
    'konflik_serang_fisik',
    'berbagi_kirim_paket'
  ]) {
    assert.ok(!allIds.includes(blocked), `Anak usia 9 tidak boleh punya aksi dewasa ${blocked}`);
  }
  for (const blockedMenu of ['deal', 'recruit', 'assault']) {
    assert.ok(!menuIds.includes(blockedMenu), `Anak usia 9 tidak boleh punya menu dewasa ${blockedMenu}`);
  }

  // Aksi anak yang sesuai wajib tetap tersedia
  for (const allowed of ['aktivitas_bantu_pr', 'aktivitas_main_gim', 'akrab_puji_tulus', 'aktivitas_jalan_santai']) {
    assert.ok(allIds.includes(allowed), `Anak usia 9 harus punya aksi ramah anak ${allowed}`);
  }
  const pocketItem = cats.flatMap((c) => c.items).find((i) => i.id === 'berbagi_beri_uang');
  assert.ok(pocketItem, 'Beri uang saku tetap tersedia untuk anak sekolah');
  assert.equal(pocketItem.label, 'Beri Uang Jajan', 'Label uang untuk anak sekolah harus kontekstual (Beri Uang Jajan)');

  const prRes = performInstantSocialInteraction(s, kid.id, 'aktivitas_bantu_pr');
  assert.equal(prRes.ok, true, prRes.msg);
  assert.equal(requestNpcFinanceAccess(s, kid.id).ok, false, 'Anak 9 tahun tidak bisa dimintai izin lihat keuangan');
});

test('RELASI-3.3: Mantan (exes) hanya mendapat kategori mantan, Co-Parenting kondisional, stalk tanpa kontak, dan blokir membatasi aksi', () => {
  const s = makeAdultState({ seed: 45303 });
  const exNoKid = addTestNpc(s, {
    id: 'ex_solo_1',
    name: 'Clara Mantan',
    group: 'exes',
    role: 'Mantan Pacar',
    age: 27,
    job: 'Desainer Grafis',
    closeness: 40,
    lastContactYear: 2020
  });
  const exWithKid = addTestNpc(s, {
    id: 'ex_coparent_2',
    name: 'Dina Mantan Istri',
    group: 'exes',
    role: 'Mantan Istri',
    age: 30,
    job: 'Akuntan',
    closeness: 45,
    hasChildWithPlayer: true
  });
  addTestNpc(s, {
    id: 'child_of_dina',
    name: 'Reno Putra',
    group: 'children',
    role: 'Anak',
    age: 6,
    otherParentId: exWithKid.id,
    otherParentName: exWithKid.name
  });

  // 1) Ex tanpa anak: hanya kategori 'mantan', tanpa romantis, tanpa Co-Parenting
  const catsNoKid = getAvailableSocialCategories(s, exNoKid);
  assert.deepEqual(catsNoKid.map((c) => c.id), ['mantan'], 'Mantan hanya boleh punya kategori mantan');
  const idsNoKid = catsNoKid[0].items.map((i) => i.id);
  for (const forbidden of ['romantis_gandeng_tangan', 'romantis_makan_malam', 'romantis_rayuan_manis', 'intim_malam_hangat']) {
    assert.ok(!idsNoKid.includes(forbidden), `Mantan tidak boleh punya aksi romantis ${forbidden}`);
  }
  for (const mainEx of ['ex_sapa', 'ex_stalk', 'ex_closure', 'ex_balikan', 'ex_ungkit', 'ex_blokir']) {
    assert.ok(idsNoKid.includes(mainEx), `Mantan harus punya aksi ${mainEx}`);
  }
  for (const coParentAct of ['ex_bahas_anak', 'ex_nafkah', 'ex_damai_anak']) {
    assert.ok(!idsNoKid.includes(coParentAct), `Mantan tanpa anak tidak boleh punya aksi Co-Parenting ${coParentAct}`);
  }

  // 2) ex_stalk tidak mengubah lastContactYear dan tidak memberi notifikasi/kontak
  const lastContactBefore = exNoKid.lastContactYear;
  const stalkRes = performInstantSocialInteraction(s, exNoKid.id, 'ex_stalk');
  assert.equal(stalkRes.ok, true, stalkRes.msg);
  assert.equal(exNoKid.lastContactYear, lastContactBefore, 'Intip media sosial mantan tidak boleh dianggap kontak langsung');

  // 3) ex_blokir toggle blocked -> hanya Buka Blokir Kontak yang tersisa, tidak kena auto-maintain
  exNoKid.autoMaintain = 'hangat';
  const blkOn = performInstantSocialInteraction(s, exNoKid.id, 'ex_blokir');
  assert.equal(blkOn.ok, true);
  assert.equal(exNoKid.blocked, true);
  assert.equal(blkOn.blockedChanged, true);

  const catsBlocked = getAvailableSocialCategories(s, exNoKid);
  assert.equal(catsBlocked.length, 1);
  assert.deepEqual(catsBlocked[0].items.map((i) => i.id), ['ex_blokir'], 'Mantan diblokir hanya boleh menampilkan tombol Buka Blokir Kontak');
  assert.equal(catsBlocked[0].items[0].label, 'Buka Blokir Kontak');

  const blockedChat = performInstantSocialInteraction(s, exNoKid.id, 'ex_sapa');
  assert.equal(blockedChat.ok, false, 'Tidak bisa menyapa mantan yang sedang diblokir');

  const closeBlockedBefore = exNoKid.closeness;
  processAnnualSocialMaintenance(s);
  assert.equal(exNoKid.closeness, closeBlockedBefore, 'Mantan yang diblokir tidak boleh dirawat otomatis');

  const blkOff = performInstantSocialInteraction(s, exNoKid.id, 'ex_blokir');
  assert.equal(blkOff.ok, true);
  assert.equal(exNoKid.blocked, false);

  // 4) Ex dengan anak bersama: muncul sub-bagian Co-Parenting
  assert.equal(hasSharedChildWithNpc(s, exWithKid), true);
  const catsCoParent = getAvailableSocialCategories(s, exWithKid);
  assert.deepEqual(catsCoParent.map((c) => c.id), ['mantan']);
  const idsCoParent = catsCoParent[0].items.map((i) => i.id);
  for (const coParentAct of ['ex_bahas_anak', 'ex_nafkah', 'ex_damai_anak']) {
    assert.ok(idsCoParent.includes(coParentAct), `Mantan Co-Parenting wajib punya aksi ${coParentAct}`);
  }
});

test('RELASI-3.4: ex_nafkah anti-exploit Rp 0 (pakai spendLiquidMoney) dan ex_balikan anti-bigami', () => {
  const s = makeAdultState({ cash: 0, seed: 45304 });
  const exCo = addTestNpc(s, {
    id: 'ex_nafkah_1',
    name: 'Lia Mantan',
    group: 'exes',
    role: 'Mantan Istri',
    age: 29,
    closeness: 70,
    hasChildWithPlayer: true
  });

  // 1) ex_nafkah saat kas=0 & bank=0 -> ditolak & utang tetap 0
  s.finance.cash = 0;
  s.finance.debt = 0;
  const nafkahFail = performInstantSocialInteraction(s, exCo.id, 'ex_nafkah');
  assert.equal(nafkahFail.ok, false, 'Kirim nafkah harus gagal saat kas & bank Rp 0');
  assert.equal(s.finance.debt, 0, 'Kirim nafkah gagal tidak boleh membuat utang');

  // 2) ex_nafkah saat kas=0 & bank cukup -> sukses tarik dari bank tanpa utang
  s.finance.cash = 10_000_000;
  openBankAccount(s, { initialDeposit: 8_000_000 });
  s.finance.cash = 0;
  const bankBefore = s.finance.bankAccount.balance;
  const nafkahOk = performInstantSocialInteraction(s, exCo.id, 'ex_nafkah');
  assert.equal(nafkahOk.ok, true, nafkahOk.msg);
  assert.ok(s.finance.bankAccount.balance < bankBefore, 'Nafkah harus ditarik dari rekening bank saat kas 0');
  assert.equal(s.finance.debt, 0, 'Tidak boleh ada utang dari pembayaran nafkah');

  // 3) ex_balikan ditolak bersih bila pemain sudah punya pasangan aktif (anti bigami!)
  const activePartner = addTestNpc(s, {
    id: 'partner_active_1',
    name: 'Tari Pasangan',
    group: 'partner',
    role: 'Istri',
    age: 28,
    closeness: 80
  });
  const bigamyTry = performInstantSocialInteraction(s, exCo.id, 'ex_balikan', { forceAccept: true });
  assert.equal(bigamyTry.ok, false, 'Balikan wajib ditolak jika pemain sudah punya pasangan aktif');
  assert.equal(bigamyTry.reason, 'has_partner');
  assert.equal(exCo.group, 'exes', 'Status mantan tidak boleh berubah saat balikan ditolak');

  // 4) Setelah pemain lajang, ex_balikan berhasil memulihkan mantan ke pasangan
  activePartner.group = 'friends';
  activePartner.role = 'Teman';
  const reconcileOk = performInstantSocialInteraction(s, exCo.id, 'ex_balikan', { forceAccept: true });
  assert.equal(reconcileOk.ok, true, reconcileOk.msg);
  assert.equal(reconcileOk.reconciled, true);
  assert.equal(exCo.group, 'partner', 'Mantan harus kembali ke group partner setelah balikan diterima');
});

test('RELASI-3.5: UI modal menampilkan badge fase Bayi/Balita/Mantan Co-Parenting/Diblokir & menyembunyikan kado barang pada bayi/balita/diblokir', () => {
  const s = makeAdultState({ seed: 45305 });
  s.finance.possessions = [
    { id: 'pos_watch_1', name: 'Jam Tangan Klasik', category: 'aksesoris', value: 2_500_000 }
  ];
  const baby = addTestNpc(s, { id: 'ui_baby', name: 'Alika', group: 'children', role: 'Anak', age: 1 });
  const toddler = addTestNpc(s, { id: 'ui_toddler', name: 'Gibran', group: 'children', role: 'Anak', age: 4 });
  const exCo = addTestNpc(s, { id: 'ui_ex_co', name: 'Nia', group: 'exes', role: 'Mantan Istri', age: 30, hasChildWithPlayer: true });
  const exBlk = addTestNpc(s, { id: 'ui_ex_blk', name: 'Rina', group: 'exes', role: 'Mantan Pacar', age: 28, blocked: true });

  assert.equal(getNpcContextPhaseBadge(s, baby)?.label, 'Bayi · 1 th');
  assert.equal(getNpcContextPhaseBadge(s, toddler)?.label, 'Balita · 4 th');
  assert.equal(getNpcContextPhaseBadge(s, exCo)?.label, 'Mantan · Co-Parenting');
  assert.equal(getNpcContextPhaseBadge(s, exBlk)?.label, 'Mantan · Diblokir');

  const babyHtml = renderNpcInteractionSectionHtml(s, baby, {}, {});
  assert.ok(babyHtml.includes('Bayi · 1 th'));
  assert.ok(babyHtml.includes('Rawat &amp; Ajak Main Bayi'));
  assert.ok(!babyHtml.includes('Beri Kado dari Barangku'), 'Bayi tidak boleh menerima kado barang inventaris dewasa');

  const toddlerHtml = renderNpcInteractionSectionHtml(s, toddler, {}, {});
  assert.ok(toddlerHtml.includes('Balita · 4 th'));
  assert.ok(toddlerHtml.includes('Dunia Balita'));
  assert.ok(!toddlerHtml.includes('Beri Kado dari Barangku'), 'Balita tidak boleh menerima kado barang inventaris dewasa');

  const exCoHtml = renderNpcInteractionSectionHtml(s, exCo, {}, {});
  assert.ok(exCoHtml.includes('Mantan · Co-Parenting'));
  assert.ok(exCoHtml.includes('Co-Parenting · Anak Bersama'));

  const exBlkHtml = renderNpcInteractionSectionHtml(s, exBlk, {}, {});
  assert.ok(exBlkHtml.includes('Mantan · Diblokir'));
  assert.ok(exBlkHtml.includes('Buka Blokir Kontak'));
  assert.ok(!exBlkHtml.includes('Beri Kado dari Barangku'), 'Mantan diblokir tidak boleh diberi kado');
  assert.ok(!exBlkHtml.includes('Jaga Relasi Otomatis'), 'Mantan diblokir tidak menampilkan sakelar Jaga Relasi Otomatis');
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { createNewGame, createNpc } from '../engine/state.js?v=v45';
import { SeededRNG } from '../engine/rng.js?v=v45';
import {
  SOCIAL_CATEGORIES,
  CORE_SOCIAL_INTERACTIONS,
  registerSocialInteractionPack,
  getAllSocialInteractions
} from '../data/social-interactions-core.js?v=v45';
import {
  MAX_BEST_FRIENDS,
  ensureSocialState,
  evaluateNpcActionTaste,
  getAvailableSocialCategories,
  getClosenessTierInfo,
  getDiminishingReturnsInfo,
  isIntimatePartnerNpc,
  performInstantSocialInteraction,
  resolveMiniDialogSocialInteraction,
  setNpcAutoMaintain,
  processAnnualSocialMaintenance,
  formatLastInteractionSummary
} from '../engine/social-interaction-engine.js?v=v45';
import { renderNpcInteractionSectionHtml } from '../ui/npc-interaction-modal.js?v=v45';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

test('Katalog 9 kategori bersih (termasuk Intim 18+), tanpa slash, tanpa emoji, dan tanpa biaya Energi Sosial', () => {
  assert.equal(SOCIAL_CATEGORIES.length, 9);
  const catIds = SOCIAL_CATEGORIES.map((c) => c.id);
  assert.ok(catIds.includes('intim'), 'Kategori Intim harus terdaftar sebagai kategori ke-9');

  for (const cat of SOCIAL_CATEGORIES) {
    assert.ok(!cat.label.includes('/'), `Kategori tidak boleh mengandung slash: ${cat.label}`);
    assert.ok(!EMOJI_RE.test(cat.label), `Kategori tidak boleh mengandung emoji: ${cat.label}`);
    assert.ok(!EMOJI_RE.test(cat.desc), `Deskripsi kategori tidak boleh mengandung emoji: ${cat.desc}`);
  }

  const intimActions = CORE_SOCIAL_INTERACTIONS.filter((a) => a.category === 'intim');
  assert.equal(intimActions.length, 9, 'Kategori Intim harus memiliki tepat 9 aksi dewasa');

  const ids = new Set();
  for (const act of CORE_SOCIAL_INTERACTIONS) {
    assert.ok(!ids.has(act.id), `Duplikat ID interaksi: ${act.id}`);
    ids.add(act.id);
    assert.ok(!act.label.includes('/'), `Label aksi tidak boleh mengandung slash: ${act.label}`);
    assert.ok(!EMOJI_RE.test(act.label), `Label aksi tidak boleh mengandung emoji: ${act.label}`);
    assert.equal(act.emoji, undefined, `Interaksi tidak boleh memiliki properti emoji: ${act.id}`);
    assert.equal(act.energyCost, undefined, `Interaksi tidak boleh lagi memakai energyCost: ${act.id}`);

    if (act.mode === 'mini_dialog') {
      assert.equal(act.dialog?.choices?.length, 3, `Mini-dialog ${act.id} harus memiliki tepat 3 pilihan`);
      assert.ok(!EMOJI_RE.test(act.dialog.prompt), `Prompt dialog mengandung emoji: ${act.id}`);
      for (const ch of act.dialog.choices) {
        assert.ok(!ch.label.includes('/'), `Pilihan dialog tidak boleh mengandung slash: ${ch.label}`);
        assert.ok(!EMOJI_RE.test(ch.label), `Pilihan dialog mengandung emoji: ${ch.label}`);
      }
    } else if (act.mode === 'instant') {
      assert.ok(typeof act.playerLine === 'string' && act.playerLine.length > 0, `Aksi instant ${act.id} harus punya playerLine untuk chat bubble`);
      for (const lvl of ['sangat_suka', 'suka', 'biasa', 'kurang_suka', 'benci']) {
        const pool = act.reactions?.[lvl];
        assert.ok(Array.isArray(pool) && pool.length >= 2, `Aksi ${act.id} butuh >=2 variasi reaksi untuk ${lvl}`);
        for (const txt of pool) {
          assert.ok(!EMOJI_RE.test(txt), `Reaksi ${act.id}.${lvl} mengandung emoji`);
        }
      }
    }
  }

  // Registrasi paket tambahan tetap berjalan
  const beforeLen = getAllSocialInteractions().length;
  registerSocialInteractionPack('test_ext_pack', [
    {
      id: 'ext_test_sapa',
      category: 'santai',
      label: 'Sapa Uji Paket',
      visualTone: 'calm',
      iconKey: 'chat',
      minAge: 5,
      maxAge: 100,
      roles: ['any'],
      locationMode: 'any',
      tasteTags: ['santai'],
      mode: 'instant',
      playerLine: 'Halo uji.',
      reactions: {
        sangat_suka: ['A', 'B'],
        suka: ['A', 'B'],
        biasa: ['A', 'B'],
        kurang_suka: ['A', 'B'],
        benci: ['A', 'B']
      }
    }
  ]);
  assert.equal(getAllSocialInteractions().length, beforeLen + 1);
  registerSocialInteractionPack('test_ext_pack', []);
});

test('Aksi lama (Beri Uang, Kencan Spesial, Masak Bareng di Rumah, Konseling, Serang Fisik, dll.) terintegrasi penuh di akordeon tanpa slash', () => {
  const s = createNewGame({ seed: 202610, startStage: 'sma' });
  s.char.age = 24;
  s.finance.possessions = s.finance.possessions || [];
  s.finance.possessions.push({
    id: 'pos_hp_1', itemId: 'hp_redmi_13c', name: 'Redmi 13C', category: 'elektronik', phoneTier: 'entry', phoneOs: 'android', condition: 100
  });
  const rng = new SeededRNG(12);
  const partner = createNpc(rng, {
    id: 'npc_partner_merge', name: 'Nadia Putri', role: 'Pacar', group: 'partner',
    age: 23, cityId: s.char.cityId, trait: 'hangat', openMinded: 75, closeness: 48, trust: 48
  });
  s.npcs.push(partner);

  const cats = getAvailableSocialCategories(s, partner);
  const byCat = Object.fromEntries(cats.map((c) => [c.id, c.items.map((i) => i.label)]));

  assert.ok(byCat.akrab.includes('Obrolan Mendalam'));
  assert.ok(byCat.akrab.includes('Konseling Pasangan'));
  assert.ok(byCat.aktivitas.includes('Masak Bareng di Rumah'));
  assert.ok(byCat.berbagi.includes('Beri Uang'));
  assert.ok(byCat.berbagi.includes('Nabung Target Bersama'));
  assert.ok(byCat.romantis.includes('Kencan Spesial'));
  assert.ok(byCat.romantis.includes('Rayakan Hari Jadi'));
  assert.ok(byCat.romantis.includes('Rayakan Ulang Tahun'));
  assert.ok(byCat.romantis.includes('Jalan Malam Berdua'));
  assert.ok(byCat.romantis.includes('Foto Berdua Estetik'));
  assert.ok(byCat.konflik.includes('Serang Fisik'));

  // Pastikan UI tidak lagi menampilkan blok "Aksi Status dan Khusus" maupun "Energi Sosial"
  const html = renderNpcInteractionSectionHtml(s, partner, {}, { inRelasi: true, canBefriend: false, canAskOut: false });
  assert.ok(!html.includes('Aksi Status dan Khusus'), 'Blok lama Aksi Status dan Khusus harus sudah dihapus');
  assert.ok(!html.includes('Energi Sosial'), 'Teks Energi Sosial harus sudah dihapus total');
  assert.ok(html.includes('Status Hubungan'), 'Kartu ringkas Status Hubungan harus tampil di bagian bawah');
  assert.ok(!EMOJI_RE.test(html), 'Output HTML tidak boleh mengandung emoji');

  // Pastikan akordeon (termasuk Santai) bisa di-minimize (modal._openSocCat = null tetap tertutup)
  const collapsedModal = { _openSocCat: null };
  const collapsedHtml = renderNpcInteractionSectionHtml(s, partner, collapsedModal, { inRelasi: true, canBefriend: false, canAskOut: false });
  assert.equal(collapsedModal._openSocCat, null);
  assert.ok(!collapsedHtml.includes('class="soc-acc-body"'), 'Semua kategori akordeon termasuk Santai harus tertutup saat di-minimize');
});

test('Tanpa Energi Sosial: pemain bisa berinteraksi berkali-kali tanpa diblokir dengan pereda poin alami (100% -> 40% -> 0-10%)', () => {
  const s = createNewGame({ seed: 202611, startStage: 'sma' });
  const rng = new SeededRNG(21);
  const friend = createNpc(rng, {
    id: 'npc_dim', name: 'Rendi Pratama', role: 'Teman', group: 'friends',
    age: 16, cityId: s.char.cityId, trait: 'hangat', closeness: 20
  });
  s.npcs.push(friend);

  const deltas = [];
  for (let i = 0; i < 12; i++) {
    const res = performInstantSocialInteraction(s, friend.id, 'akrab_puji_tulus');
    assert.equal(res.ok, true, `Interaksi ke-${i + 1} tidak boleh pernah diblokir oleh Energi Sosial`);
    assert.ok(res.playerBubble && res.reaction, 'Harus mengembalikan teks chat bubble 2 arah');
    deltas.push(res.delta);
  }

  assert.equal(friend.interactionsThisYear, 12);
  // 4 pertama = 100% poin (full), 5..8 = 40% poin (lebih kecil), 9..12 = 0..1 poin (minimal)
  assert.ok(deltas[0] >= 5, `Interaksi 1 harus memberi poin penuh (dapat ${deltas[0]})`);
  assert.ok(deltas[4] < deltas[0] && deltas[4] >= 1, `Interaksi 5 harus diredam ~40% (dapat ${deltas[4]})`);
  assert.ok(deltas[8] <= 1, `Interaksi 9+ harus 0..10% poin (dapat ${deltas[8]})`);
  assert.equal(getDiminishingReturnsInfo(friend).tier, 'minimal');

  // Reset saat pergantian umur mengembalikan ke Respons Penuh
  processAnnualSocialMaintenance(s);
  assert.equal(friend.interactionsThisYear, 0);
  assert.equal(getDiminishingReturnsInfo(friend).tier, 'full');
});

test('Gerbang ketat Kategori Intim: terkunci untuk <18, keluarga, dan teman biasa; terbuka untuk pasangan >=18 + Bercinta & openMinded', () => {
  const s = createNewGame({ seed: 202612, startStage: 'sma' });
  const rng = new SeededRNG(33);
  s.finance.possessions = s.finance.possessions || [];
  s.finance.possessions.push({
    id: 'pos_hp_2', itemId: 'hp_redmi_13c', name: 'Redmi 13C', category: 'elektronik', phoneTier: 'entry', phoneOs: 'android', condition: 100
  });

  // 1) Usia 16 (remaja): Pacar remaja TIDAK boleh melihat kategori Intim
  s.char.age = 16;
  const teenPartner = createNpc(rng, {
    id: 'npc_teen_p', name: 'Tari Wulandari', role: 'Pacar', group: 'partner',
    age: 16, cityId: s.char.cityId, trait: 'hangat', openMinded: 85, closeness: 85
  });
  s.npcs.push(teenPartner);
  assert.equal(isIntimatePartnerNpc(s, teenPartner), false);
  assert.ok(!getAvailableSocialCategories(s, teenPartner).some((c) => c.id === 'intim'), 'Intim wajib terkunci untuk usia < 18');

  // Drama Cemburu Remaja tersedia di Konflik untuk pasangan 13-17
  const teenKonflik = getAvailableSocialCategories(s, teenPartner).find((c) => c.id === 'konflik');
  assert.ok(teenKonflik.items.some((i) => i.label === 'Drama Cemburu Remaja'));

  // 2) Usia 25 (dewasa): Keluarga & Teman Biasa TETAP terkunci dari Intim
  s.char.age = 25;
  s.char.gender = 'L';
  s.char.livingWithParents = true;
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.equal(isIntimatePartnerNpc(s, parent), false);
  assert.ok(!getAvailableSocialCategories(s, parent).some((c) => c.id === 'intim'), 'Intim tidak boleh muncul untuk keluarga');

  const adultFriend = createNpc(rng, {
    id: 'npc_adult_f', name: 'Bagas Santoso', role: 'Teman', group: 'friends',
    age: 25, cityId: s.char.cityId, trait: 'hangat', openMinded: 90, closeness: 90
  });
  s.npcs.push(adultFriend);
  assert.equal(isIntimatePartnerNpc(s, adultFriend), false);
  assert.ok(!getAvailableSocialCategories(s, adultFriend).some((c) => c.id === 'intim'), 'Intim tidak boleh muncul untuk teman biasa');

  // 3) Pasangan dewasa 18+ membuka kategori Intim dan selera dipengaruhi openMinded
  const openPartner = createNpc(rng, {
    id: 'npc_adult_open', name: 'Clara Wijaya', gender: 'P', role: 'Pacar', group: 'partner',
    age: 24, cityId: s.char.cityId, trait: 'hangat', openMinded: 92, religiosity: 30, closeness: 82
  });
  const conservativePartner = createNpc(rng, {
    id: 'npc_adult_cons', name: 'Dina Lestari', gender: 'P', role: 'Pacar', group: 'partner',
    age: 24, cityId: s.char.cityId, trait: 'gengsian', openMinded: 18, religiosity: 85, closeness: 82
  });
  s.npcs.push(openPartner, conservativePartner);

  assert.equal(isIntimatePartnerNpc(s, openPartner), true);
  const openCats = getAvailableSocialCategories(s, openPartner);
  const intimCat = openCats.find((c) => c.id === 'intim');
  assert.ok(intimCat, 'Kategori Intim harus muncul untuk pasangan 18+');
  assert.equal(intimCat.items.length, 9, 'Semua 9 aksi Intim muncul saat sekota, punya HP, closeness>=70, dan backstreet/livingWithParents');

  // Uji perbedaan Penemuan Selera berdasarkan openMinded pada Main Peran
  const mainPeranAct = CORE_SOCIAL_INTERACTIONS.find((a) => a.id === 'intim_main_peran');
  const tasteOpen = evaluateNpcActionTaste(openPartner, mainPeranAct);
  const tasteCons = evaluateNpcActionTaste(conservativePartner, mainPeranAct);
  assert.notEqual(tasteOpen, tasteCons, 'Selera aksi Intim harus berbeda jelas antara openMinded tinggi vs rendah');

  // 4) Uji Bercinta (Pakai Pengaman) menurunkan stres signifikan tanpa kehamilan
  s.char.hidden.stres = 60;
  const safeRes = resolveMiniDialogSocialInteraction(
    s, openPartner.id, 'intim_bercinta', 'bercinta_hangat_aman', { forcePregnancy: false }
  );
  assert.equal(safeRes.ok, true);
  assert.ok(s.char.hidden.stres <= 50, 'Bercinta harus menurunkan stres secara signifikan');
  assert.equal(s.char.pregnant, false);

  // 5) Uji Bercinta (Tanpa Pengaman) memicu kehamilan realistis di luar nikah + kecurigaan ortu
  const riskyRes = resolveMiniDialogSocialInteraction(
    s, openPartner.id, 'intim_bercinta', 'bercinta_spontan_tanpa_pengaman', { forcePregnancy: true }
  );
  assert.equal(riskyRes.ok, true);
  assert.equal(s.char.pregnant, true);
  assert.equal(s.char.pregnantPartnerId, openPartner.id);
  assert.equal(s.char.pregnantOutOfWedlock, true);
  assert.equal(riskyRes.pregnancyOutcome?.outOfWedlock, true);

  // 6) Uji Staycation Berdua dengan livingWithParents memicu dinamika kecurigaan orang tua
  s.finance.cash = 2000000;
  const stayRes = resolveMiniDialogSocialInteraction(
    s, openPartner.id, 'intim_staycation', 'stay_relaksasi', { forceParentSuspicion: true }
  );
  assert.equal(stayRes.ok, true);
  assert.ok(stayRes.extraNote && stayRes.extraNote.includes('curiga'));
});

test('Tangga kedekatan, batas maksimal 2 Sahabat, Jaga Relasi Otomatis tanpa energi, dan kompatibilitas save lama', () => {
  const s = createNewGame({ seed: 202613, startStage: 'sma' });
  // Simulasikan save lama dengan field lama maxEnergy/energyLeft dan tanpa interactionsThisYear
  s.social = { maxEnergy: 8, energyLeft: 0 };
  for (const n of s.npcs) {
    delete n.discoveredTastes;
    delete n.autoMaintain;
    delete n.lastInteraction;
    delete n.interactionsThisYear;
  }

  ensureSocialState(s);
  const rng = new SeededRNG(88);
  const f1 = createNpc(rng, { id: 'npc_bf1', name: 'Andi', role: 'Teman', group: 'friends', age: 16, cityId: s.char.cityId, trait: 'hangat', closeness: 83 });
  const f2 = createNpc(rng, { id: 'npc_bf2', name: 'Sinta', role: 'Teman', group: 'friends', age: 16, cityId: s.char.cityId, trait: 'suportif', closeness: 92 });
  f2.isBestFriend = true;
  const f3 = createNpc(rng, { id: 'npc_bf3', name: 'Doni', role: 'Teman', group: 'friends', age: 16, cityId: s.char.cityId, trait: 'hangat', closeness: 83 });
  s.npcs.push(f1, f2, f3);

  // Walaupun save lama punya energyLeft: 0, aksi tetap berjalan mulus!
  const up1 = performInstantSocialInteraction(s, f1.id, 'akrab_puji_tulus');
  assert.equal(up1.ok, true);
  assert.equal(f1.isBestFriend, true);
  assert.equal(up1.tierUp?.to, 'Sahabat');

  // Teman ke-3 tidak boleh melanggar batas 2 Sahabat
  const up3 = performInstantSocialInteraction(s, f3.id, 'akrab_puji_tulus');
  assert.equal(up3.ok, true);
  assert.equal(f3.isBestFriend, false);
  assert.equal(up3.sahabatSlotFull, true);
  assert.equal(s.npcs.filter((n) => n.alive && n.isBestFriend).length, MAX_BEST_FRIENDS);

  // Jaga Relasi Otomatis bekerja untuk semua NPC yang mengaktifkannya tanpa batasan energi
  setNpcAutoMaintain(s, f1.id, 'hangat');
  setNpcAutoMaintain(s, f2.id, 'santai');
  setNpcAutoMaintain(s, f3.id, 'hangat');
  const report = processAnnualSocialMaintenance(s);
  assert.equal(report.maintained.length, 3);
  assert.equal(f1.interactionsThisYear, 0);
  assert.ok(formatLastInteractionSummary(f1).includes(`Umur ${s.char.age} th`));
  assert.equal(getClosenessTierInfo(s, f1).label, 'Sahabat');
});

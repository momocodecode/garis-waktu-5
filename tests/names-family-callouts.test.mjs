import test from 'node:test';
import assert from 'node:assert/strict';

import { getNameNickname, getPrimaryGivenName, pickNameProfile } from '../data/names.js?v=v13';
import { SeededRNG } from '../engine/rng.js?v=v13';
import { createNewGame } from '../engine/state.js?v=v13';
import { getNpcCallName, getNpcBarLabel, checkRepeatInteractionAnger, buildParentRefusal } from '../engine/rules.js?v=v13';
import { performBabyOrToddlerAction, performUniversalRelAction, performRoleRelAction } from '../engine/relationship-engine.js?v=v13';
import { getStoryEventView } from '../engine/events-engine.js?v=v13';
import { migrateState } from '../engine/storage.js?v=v13';

function makeBaseState() {
  return createNewGame({
    name: 'I Gusti Komang Bagus Lesmana',
    gender: 'L',
    birthYear: 2005,
    cityId: 'denpasar',
    religion: 'Hindu',
    strata: 'menengah',
    mode: 'santai',
    seed: 20260707
  });
}

test('Nama panggilan tidak terpotong 4 huruf untuk nama Bali maupun nama Indonesia umum', () => {
  assert.equal(getPrimaryGivenName('I Gusti Komang Bagus Lesmana'), 'Bagus');
  assert.equal(getNameNickname('I Gusti Komang Bagus Lesmana'), 'Bagus');
  assert.equal(getNameNickname('Bagus'), 'Bagus');
  assert.equal(getNameNickname('Bagus Pratama'), 'Bagus');
  assert.equal(getNameNickname('Ayu Lestari'), 'Ayu');
  assert.equal(getNameNickname('Ni Luh Ketut Dewi Mahendra'), 'Dewi');
  assert.equal(getNameNickname('I Wayan'), 'Wayan');
  assert.equal(getNameNickname('Dimas Saputra'), 'Dimas');
  assert.equal(getNameNickname('Gilang Ramadhan'), 'Gilang');
  assert.equal(getNameNickname('Surya Wijaya'), 'Surya');
  assert.equal(getNameNickname('Putri Handayani'), 'Putri');
  assert.equal(getNameNickname('Komang Lesmana'), 'Komang');

  // Kamus panggilan natural tetap bekerja
  assert.equal(getNameNickname('Rizky Pratama'), 'Iki');
  assert.equal(getNameNickname('Wulandari Kusuma'), 'Wulan');
  assert.equal(getNameNickname('Fadhilah Nur'), 'Dila');
});

test('pickNameProfile menghasilkan nama panggilan utuh tanpa terpotong acak', () => {
  const rng = new SeededRNG(998877);
  for (let i = 0; i < 60; i++) {
    const p = pickNameProfile(rng, i % 2 === 0 ? 'L' : 'P', 2004, { cityId: i % 3 === 0 ? 'denpasar' : 'jakarta', religion: i % 3 === 0 ? 'Hindu' : 'Islam' });
    assert.ok(p.nickname && p.nickname.length >= 2, `Nickname kosong untuk ${p.fullName}`);
    assert.notEqual(p.nickname, 'I', `Nickname tidak boleh hanya prefix "I" (${p.fullName})`);
    assert.notEqual(p.nickname, 'Ni', `Nickname tidak boleh hanya prefix "Ni" (${p.fullName})`);
    // Pastikan bukan potongan 4 huruf aneh seperti "Bagu", "Koma", "Dima", "Gila"
    assert.ok(!['Bagu', 'Koma', 'Dima', 'Gila', 'Sury', 'Putr'].includes(p.nickname), `Nickname terpotong: ${p.nickname} dari ${p.fullName}`);
  }
});

test('migrateState memperbaiki nickname lama yang terpotong 4 huruf', () => {
  const s = makeBaseState();
  s.npcs.push({
    id: 'npc_test_balinese',
    name: 'I Gusti Komang Bagus Lesmana',
    nickname: 'Bagu',
    role: 'Kakak Laki-laki',
    group: 'siblings',
    alive: true,
    age: 18
  });
  const migrated = migrateState(s);
  const fixed = migrated.npcs.find((n) => n.id === 'npc_test_balinese');
  assert.equal(fixed.nickname, 'Bagus');
});

test('Panggilan keluarga memakai Ayah/Ibu/Kakek/Nenek/Kakak/Adik, dan menambahkan nama depan jika saudara sejenis > 1', () => {
  const s = makeBaseState();
  s.char.age = 10;
  s.npcs = [
    { id: 'dad', name: 'I Gusti Wayan Putra Lesmana', role: 'Ayah', group: 'parents', gender: 'L', alive: true, age: 40, closeness: 75 },
    { id: 'mom', name: 'Ni Luh Made Ratih Dewi', role: 'Ibu', group: 'parents', gender: 'P', alive: true, age: 38, closeness: 80 },
    { id: 'gp1', name: 'I Gusti Nyoman Dharma', role: 'Kakek', group: 'grandparents', gender: 'L', alive: true, age: 68, closeness: 70 },
    { id: 'gp2', name: 'Ni Ketut Sari', role: 'Nenek', group: 'grandparents', gender: 'P', alive: true, age: 65, closeness: 70 },
    { id: 'sib_k1', name: 'I Gusti Komang Bagus Lesmana', role: 'Kakak Laki-laki', group: 'siblings', gender: 'L', alive: true, age: 15, closeness: 70 },
    { id: 'sib_a1', name: 'Dimas Lesmana', role: 'Adik Laki-laki', group: 'siblings', gender: 'L', alive: true, age: 6, closeness: 70 },
    { id: 'ext_om1', name: 'Budi Santoso', role: 'Om', group: 'extended', gender: 'L', alive: true, age: 35, closeness: 60 },
    { id: 'fr1', name: 'Rizky Pratama', role: 'Teman', group: 'friends', gender: 'L', alive: true, age: 10, closeness: 65 }
  ];

  // Tunggal: langsung panggilan kekerabatan
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'dad')), 'Ayah');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'mom')), 'Ibu');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'gp1')), 'Kakek');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'gp2')), 'Nenek');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_k1')), 'Kakak');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_a1')), 'Adik');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'ext_om1')), 'Om');
  // Non-keluarga tetap nama lengkap
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'fr1')), 'Rizky Pratama');

  // Tambah Kakak ke-2 & Adik ke-2 -> berubah menjadi "Kakak <NamaDepan>" dan "Adik <NamaDepan>"
  s.npcs.push(
    { id: 'sib_k2', name: 'Ni Luh Made Nadia Lesmana', role: 'Kakak Perempuan', group: 'siblings', gender: 'P', alive: true, age: 13, closeness: 70 },
    { id: 'sib_a2', name: 'Surya Lesmana', role: 'Adik Laki-laki', group: 'siblings', gender: 'L', alive: true, age: 4, closeness: 70 }
  );

  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_k1')), 'Kakak Bagus');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_k2')), 'Kakak Nadia');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_a1')), 'Adik Dimas');
  assert.equal(getNpcCallName(s, s.npcs.find((n) => n.id === 'sib_a2')), 'Adik Surya');
  assert.equal(getNpcBarLabel(s, s.npcs.find((n) => n.id === 'sib_k1')), 'Kakak Bagus');
  assert.equal(getNpcBarLabel(s, s.npcs.find((n) => n.id === 'dad')), 'Ayah');
});

test('Interaksi bayi, relasi universal, repeat anger, parent refusal, dan event memakai panggilan keluarga', () => {
  const s = makeBaseState();
  s.char.age = 1;
  const dad = s.npcs.find((n) => n.group === 'parents' && n.gender === 'L');
  const mom = s.npcs.find((n) => n.group === 'parents' && n.gender === 'P');
  dad.name = 'I Gusti Wayan Putra Lesmana';
  mom.name = 'Ni Luh Made Ratih Dewi';

  // 1. Interaksi bayi memanggil Ayah/Ibu, bukan nama lengkap
  const babyRes = performBabyOrToddlerAction(s, 'babble', mom.id);
  assert.equal(babyRes.ok, true);
  assert.ok(babyRes.resultCard.title.includes('Ibu'), `Expected Ibu in title, got: ${babyRes.resultCard.title}`);
  assert.ok(!babyRes.resultCard.title.includes('Ni Luh'), `Should not use full name: ${babyRes.resultCard.title}`);
  assert.equal(babyRes.resultCard.barLabel, 'Hubungan Ibu');

  // 2. Story event fmt({ibu}, {ayah}) memakai Ibu & Ayah
  const evView = getStoryEventView(s, 'bayi_tedak_siten');
  assert.ok(evView.body.includes('Ibu') && evView.body.includes('Ayah'), `Event body should use Ibu/Ayah: ${evView.body}`);
  assert.ok(!evView.body.includes('Ni Luh') && !evView.body.includes('I Gusti'), `Event body should not use full names: ${evView.body}`);

  // 3. Interaksi universal dengan banyak Adik memakai "Adik <NamaDepan>"
  s.char.age = 12;
  const adik1 = { id: 'a1', name: 'I Gusti Komang Bagus Lesmana', role: 'Adik Laki-laki', group: 'siblings', gender: 'L', alive: true, age: 8, closeness: 75, trust: 70, trait: 'hangat', cityId: s.char.cityId, memories: [] };
  const adik2 = { id: 'a2', name: 'Dimas Lesmana', role: 'Adik Laki-laki', group: 'siblings', gender: 'L', alive: true, age: 5, closeness: 75, trust: 70, trait: 'hangat', cityId: s.char.cityId, memories: [] };
  s.npcs.push(adik1, adik2);

  const chatRes = performUniversalRelAction(s, adik1.id, 'chat');
  assert.equal(chatRes.ok, true);
  assert.ok(chatRes.msg.includes('Adik Bagus'), `Expected Adik Bagus in msg: ${chatRes.msg}`);
  assert.ok(!chatRes.msg.includes('I Gusti'), `Should not use full Balinese name: ${chatRes.msg}`);
  assert.equal(chatRes.resultCard.barLabel, 'Hubungan Adik Bagus');

  // 4. Repeat anger memakai panggilan keluarga
  const repeatRes = checkRepeatInteractionAnger(s, adik1, 'u_chat', 'Mengobrol');
  assert.ok(repeatRes);
  assert.ok(repeatRes.resultCard.title.includes('Adik Bagus'), `Expected Adik Bagus in repeat anger title: ${repeatRes.resultCard.title}`);

  // 5. buildParentRefusal memakai Ayah/Ibu
  const ref = buildParentRefusal(s, 'Sepeda Baru', 'Anggaran terbatas', 500000);
  assert.ok(ref.parentName === 'Ayah' || ref.parentName === 'Ibu', `Expected Ayah/Ibu, got ${ref.parentName}`);

  // 6. Role action (ask_money) ke Ayah memakai "Ayah"
  dad.closeness = 85;
  dad.trait = 'hangat';
  s.char.strata = 'kaya';
  const moneyRes = performRoleRelAction(s, dad.id, 'ask_money');
  assert.ok(moneyRes.msg.includes('Ayah'), `Expected Ayah in ask_money msg: ${moneyRes.msg}`);
  assert.ok(!moneyRes.msg.includes('I Gusti'), `Should not include full name: ${moneyRes.msg}`);
});

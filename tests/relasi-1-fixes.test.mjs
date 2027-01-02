import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../engine/state.js?v=v45';
import { currentYear } from '../engine/rules.js?v=v45';
import { openBankAccount, getGoldUnitPrice, ensureMarketState } from '../engine/finance-engine.js?v=v45';
import { getDistantRelativesForMudik, visitDistantContact, splitDivorceAssets } from '../engine/partner-engine.js?v=v45';
import { giftPossessionToNpc } from '../engine/assets-shop-engine.js?v=v45';
import { evaluateSmartGiftMatch } from '../engine/relationship-engine.js?v=v45';

function makeAdultState(overrides = {}) {
  const s = createInitialState({
    name: 'Bima Nusantara',
    gender: 'L',
    religion: 'Islam',
    cityId: overrides.cityId || 'jakarta',
    strataId: 'menengah',
    mode: 'santai',
    seed: overrides.seed || 45101
  });
  s.char.age = overrides.age ?? 28;
  s.char.licenses.ktp = true;
  s.finance.cash = overrides.cash ?? 0;
  s.finance.debt = 0;
  return s;
}

test('RELASI-1.1: visitDistantContact menolak Rp 0 saat kas & bank kosong, blokir penjara, dan tarik dari bank jika kas 0 & bank cukup', () => {
  const s = makeAdultState({ cityId: 'jakarta', cash: 0, seed: 45101 });
  const parent = s.npcs.find((n) => n.group === 'parents' && n.alive);
  assert.ok(parent, 'Harus ada orang tua hidup');
  parent.cityId = 'surabaya';
  parent.country = 'Indonesia';
  const closeBefore = parent.closeness;

  const distant = getDistantRelativesForMudik(s);
  const entry = distant.find((d) => d.npc.id === parent.id);
  assert.ok(entry && entry.cost > 0, 'Orang tua beda kota harus punya biaya tiket mudik > 0');

  // 1) Kas 0 & bank 0 -> harus DITOLAK, utang tetap 0, kedekatan tidak naik
  const failRes = visitDistantContact(s, parent.id);
  assert.equal(failRes.ok, false, 'Mudik wajib ditolak jika kas=0 dan bank=0');
  assert.equal(s.finance.debt, 0, 'Mudik gagal tidak boleh menambah utang');
  assert.equal(parent.closeness, closeBefore, 'Kedekatan tidak boleh berubah saat mudik gagal');

  // 2) Buka rekening reguler dengan saldo >= cost, tapi kas = 0
  s.finance.cash = entry.cost + 5_000_000;
  openBankAccount(s, { initialDeposit: entry.cost + 3_000_000 });
  s.finance.cash = 0;
  const bankBefore = s.finance.bankAccount.balance;
  assert.ok(bankBefore >= entry.cost);

  // 3) Blokir saat sedang di penjara
  s.char.inPrison = 2;
  const prisonRes = visitDistantContact(s, parent.id);
  assert.equal(prisonRes.ok, false, 'Mudik wajib diblokir saat pemain di penjara');
  assert.equal(s.finance.bankAccount.balance, bankBefore, 'Saldo bank tidak boleh terpotong saat diblokir penjara');
  s.char.inPrison = 0;

  // 4) Bebas, kas 0, bank >= cost -> berhasil menarik dari bank tanpa utang
  const okRes = visitDistantContact(s, parent.id);
  assert.equal(okRes.ok, true, okRes.msg);
  assert.equal(s.finance.cash, 0, 'Kas tetap 0 karena dibayar dari rekening bank');
  assert.equal(s.finance.bankAccount.balance, bankBefore - entry.cost, 'Saldo bank harus terpotong sesuai harga tiket mudik');
  assert.equal(s.finance.debt, 0, 'Tidak boleh ada utang tambahan');
  assert.ok(parent.closeness > closeBefore, 'Kedekatan orang tua harus meningkat setelah mudik');
});

test('RELASI-1.2: splitDivorceAssets memakai harga emas dinamis & memotong kripto/investasi/emas secara proporsional', () => {
  const s = makeAdultState({ age: 34, cash: 0, seed: 45102 });
  const year = currentYear(s);
  ensureMarketState(s);

  // Set harga emas dinamis berbeda jauh dari eraCost flat (misal Rp 3.000.000/gram)
  s.finance.market.goldPrice = 3_000_000;
  assert.equal(getGoldUnitPrice(s, year), 3_000_000);
  s.finance.goldGrams = 10; // nilai emas = Rp 30.000.000

  // Simpan harta di kripto (market.crypto) + deposito, sementara kas & bank = 0
  s.finance.market.crypto = {
    BTC: {
      code: 'BTC',
      name: 'Bitcoin',
      price: 1_000_000_000,
      ownedUnits: 0.1, // nilai kripto = Rp 100.000.000
      avgBuyPrice: 800_000_000
    }
  };
  s.finance.investments = {
    deposito: 70_000_000,
    reksadana: 0,
    saham: 0,
    sbn: 0,
    kripto: 100_000_000
  };

  // Total harta terbagi = 0 (kas) + 0 (bank) + 70jt (deposito) + 100jt (kripto) + 30jt (emas dinamis) = 200jt
  // Fault player (40%) -> split = 80jt
  const split = splitDivorceAssets(s, 'Dinda', { fault: 'player' });
  assert.equal(split, 80_000_000, 'Gono-gini harus menghitung harga emas dinamis & kripto (40% dari 200jt = 80jt)');

  // Pemotongan proporsional 40% dari tiap bucket non-likuid:
  // deposito: 70jt -> 42jt, kripto: 0.1 BTC -> 0.06 BTC (60jt), emas: 10g -> 6g (18jt)
  assert.equal(s.finance.investments.deposito, 42_000_000, 'Deposito harus terpotong proporsional 40%');
  assert.ok(s.finance.market.crypto.BTC.ownedUnits < 0.1, 'Unit kripto harus terpotong saat cerai');
  assert.equal(s.finance.market.crypto.BTC.ownedUnits, 0.06, 'Unit BTC harus tersisa 0.06 BTC');
  assert.equal(s.finance.investments.kripto, 60_000_000, 'Mirror investments.kripto harus sinkron dengan sisa pasar kripto');
  assert.equal(s.finance.goldGrams, 6, 'Emas harus terpotong proporsional sesuai harga emas dinamis (10g -> 6g)');

  // Uji juga fallback legacy fin.investments.kripto tanpa fin.market.crypto
  const sLegacy = makeAdultState({ age: 32, cash: 0, seed: 45103 });
  sLegacy.finance.market = { goldPrice: 2_000_000, crypto: {} };
  sLegacy.finance.investments = { deposito: 0, reksadana: 0, saham: 0, sbn: 0, kripto: 50_000_000 };
  sLegacy.finance.goldGrams = 0;

  const splitLegacy = splitDivorceAssets(sLegacy, 'Nadia', { ratio: 0.4 });
  assert.equal(splitLegacy, 20_000_000, 'Saldo investments.kripto harus ikut dihitung dalam totalDivisible');
  assert.equal(sLegacy.finance.investments.kripto, 30_000_000, 'investments.kripto harus terpotong saat kas tidak cukup');
});

test('RELASI-1.3: giftPossessionToNpc terhubung ke evaluateSmartGiftMatch, memberi reaksi sesuai trait, catat memories, & blokir NPC wafat/penjara', () => {
  const s = makeAdultState({ age: 26, cash: 50_000_000, seed: 45104 });

  const npcMatched = {
    id: 'npc_dev_match',
    name: 'Dimas',
    role: 'Teman',
    group: 'friends',
    trait: 'kreatif',
    job: 'Programmer Backend',
    age: 26,
    alive: true,
    closeness: 40,
    trust: 50,
    respect: 55,
    memories: []
  };
  const npcNeutral = {
    id: 'npc_pelit_plain',
    name: 'Budi',
    role: 'Kenalan',
    group: 'friends',
    trait: 'pelit',
    job: 'Staf Administrasi',
    age: 30,
    alive: true,
    closeness: 40,
    trust: 50,
    respect: 55,
    memories: []
  };
  const npcDead = {
    id: 'npc_wafat',
    name: 'Pak Slamet',
    role: 'Paman',
    group: 'late',
    trait: 'hangat',
    age: 68,
    alive: false,
    closeness: 70,
    trust: 70,
    memories: []
  };
  s.npcs.push(npcMatched, npcNeutral, npcDead);

  const laptopA = {
    id: 'pos_laptop_a',
    itemId: 'lp_gaming',
    name: 'Laptop Gaming RTX',
    category: 'gadget',
    subCategory: 'laptop',
    value: 23_500_000,
    condition: 100,
    prestige: 9,
    isFake: false
  };
  const laptopB = { ...laptopA, id: 'pos_laptop_b' };
  const ringDead = {
    id: 'pos_ring_guard',
    itemId: 'jwl_cincin_emas',
    name: 'Cincin Emas 24K (5g)',
    category: 'perhiasan',
    value: 8_200_000,
    condition: 100,
    prestige: 5,
    isFake: false
  };
  s.finance.possessions = s.finance.possessions || [];
  s.finance.possessions.push(laptopA, laptopB, ringDead);

  // Verifikasi evaluateSmartGiftMatch langsung mengenali item inventaris
  const directMatch = evaluateSmartGiftMatch(npcMatched, laptopA);
  assert.equal(directMatch.matched, true, 'evaluateSmartGiftMatch harus cocok untuk gadget + NPC programmer kreatif');
  assert.ok(directMatch.extraBonus > 0);
  const directNeutral = evaluateSmartGiftMatch(npcNeutral, laptopB);
  assert.equal(directNeutral.matched, false, 'NPC pelit/admin tidak seharusnya mendapat smart match untuk laptop gaming');

  // 1) Blokir pemberian ke NPC wafat
  const deadRes = giftPossessionToNpc(s, ringDead.id, npcDead.id);
  assert.equal(deadRes.ok, false, 'Pemberian kado ke NPC wafat wajib ditolak');
  assert.ok(s.finance.possessions.some((p) => p.id === ringDead.id), 'Barang tidak boleh hilang saat ditolak untuk NPC wafat');

  // 2) Blokir pemberian saat di penjara
  s.char.inPrison = 3;
  const jailRes = giftPossessionToNpc(s, ringDead.id, npcMatched.id);
  assert.equal(jailRes.ok, false, 'Pemberian kado saat di penjara wajib ditolak');
  assert.ok(s.finance.possessions.some((p) => p.id === ringDead.id), 'Barang tidak boleh hilang saat ditolak di penjara');
  s.char.inPrison = 0;

  // 3) Kado inventaris cocok vs tidak cocok
  const matchRes = giftPossessionToNpc(s, laptopA.id, npcMatched.id);
  const plainRes = giftPossessionToNpc(s, laptopB.id, npcNeutral.id);

  assert.equal(matchRes.ok, true);
  assert.equal(matchRes.smartGiftMatch, true);
  assert.equal(matchRes.smartGiftBonus, directMatch.extraBonus);
  assert.equal(plainRes.ok, true);
  assert.equal(plainRes.smartGiftMatch, false);
  assert.equal(plainRes.smartGiftBonus, 0);

  assert.ok(matchRes.closenessGain > plainRes.closenessGain, 'Bonus kedekatan kado cocok harus lebih besar daripada kado biasa');
  assert.ok(matchRes.trustGain > plainRes.trustGain, 'Bonus kepercayaan kado cocok harus lebih besar daripada kado biasa');
  assert.ok(npcMatched.closeness > npcNeutral.closeness);
  assert.ok(npcMatched.trust > npcNeutral.trust);

  // Teks reaksi spesifik sesuai trait
  assert.match(matchRes.resultCard.body, /inspirasi/i, 'Reaksi trait kreatif harus muncul di hasil kado');
  assert.match(plainRes.resultCard.body, /cuma-cuma/i, 'Reaksi trait pelit harus muncul di hasil kado');

  // Tercatat di npc.memories
  assert.ok(
    npcMatched.memories.some((m) => m.includes('Laptop Gaming RTX') && m.includes('kado favorit')),
    'Kenangan kado favorit harus tercatat di npc.memories'
  );
  assert.ok(
    npcNeutral.memories.some((m) => m.includes('Laptop Gaming RTX')),
    'Kenangan kado harus tercatat di npc.memories'
  );
});

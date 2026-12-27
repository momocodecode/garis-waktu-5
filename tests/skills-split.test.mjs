import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewGame } from '../engine/state.js?v=v45';
import {
  ACADEMIC_LES_CAT_IDS, SKILL_COURSE_CAT_IDS, LES_CATEGORIES
} from '../data/les-data.js?v=v45';
import {
  getCharacterEduStage, getAvailableLesCategories,
  getAvailableItemsInCategory, enrollLesProgram, practiceLesSkill
} from '../engine/les-engine.js?v=v45';
import { evaluatePlan } from '../engine/future-plans-engine.js?v=v45';
import { FUTURE_PLANS_CATALOG } from '../data/future-plans-data.js?v=v45';

test('Skills split: LES_CATEGORIES strictly partitions into akademik (2) and keahlian (7)', () => {
  assert.deepEqual(ACADEMIC_LES_CAT_IDS, ['bimbel', 'akademik_dasar']);
  assert.equal(SKILL_COURSE_CAT_IDS.length, 7);
  for (const cat of LES_CATEGORIES) {
    const inAkad = ACADEMIC_LES_CAT_IDS.includes(cat.id);
    const inSkill = SKILL_COURSE_CAT_IDS.includes(cat.id);
    assert.ok(inAkad !== inSkill, `Category ${cat.id} must belong to exactly one domain`);
    assert.equal(cat.domain, inAkad ? 'akademik' : 'keahlian');
  }
});

test('Skills split: DO teenager (age 15) is locked from Bimbel/Akademik Dasar but can access, enroll, and practice all 7 Keahlian categories', () => {
  const s = createNewGame({ name: 'Bima', gender: 'L', birthYear: 2010, cityId: 'jakarta', startStage: 'birth' });
  s.char.age = 15;
  s.edu.statusAktif = 'drop_out';
  s.edu.jenjangAktif = 'SMP/MTs';
  s.edu.ijazahTertinggi = 'SD';
  s.finance.cash = 50_000_000;

  const st = getCharacterEduStage(s);
  assert.equal(st.isDropOut, true);
  assert.equal(st.skillBand, 'sma_plus');
  assert.equal(st.label, 'Putus Sekolah');

  const acadCats = getAvailableLesCategories(s, 'akademik');
  const skillCats = getAvailableLesCategories(s, 'keahlian');
  assert.deepEqual(acadCats, []);
  assert.deepEqual(skillCats.map((c) => c.id), SKILL_COURSE_CAT_IDS);
  assert.deepEqual(getAvailableItemsInCategory(s, 'bimbel'), []);
  assert.deepEqual(getAvailableItemsInCategory(s, 'akademik_dasar'), []);

  const bahasa = getAvailableItemsInCategory(s, 'bahasa').find((x) => x.langId === 'inggris');
  assert.ok(bahasa && bahasa.finalPrice > 0 && bahasa.scheduleGroup === 'kursus');

  const enrollRes = enrollLesProgram(s, bahasa, { mode: 'defy_self' });
  assert.equal(enrollRes.ok, true);

  const pracRes = practiceLesSkill(s, 'languages', 'inggris', bahasa.name);
  assert.equal(pracRes.ok, true);
});

test('Skills split: DO child (age 10) gets age-appropriate Keahlian courses (no memasak yet)', () => {
  const s = createNewGame({ name: 'Sari', gender: 'P', birthYear: 2015, cityId: 'bandung', startStage: 'birth' });
  s.char.age = 10;
  s.edu.statusAktif = 'drop_out';
  s.edu.jenjangAktif = 'SD/MI';
  s.edu.ijazahTertinggi = 'Belum Ada';

  assert.deepEqual(getAvailableLesCategories(s, 'akademik'), []);
  const ids = getAvailableLesCategories(s, 'keahlian').map((c) => c.id);
  assert.ok(ids.includes('bahasa'));
  assert.ok(ids.includes('musik'));
  assert.ok(ids.includes('bela_diri'));
  assert.ok(!ids.includes('memasak'));
});

test('Skills split: DO adult (age 20) remains locked from academic Les while keeping all Keahlian', () => {
  const s = createNewGame({ name: 'Raka', gender: 'L', birthYear: 2005, cityId: 'surabaya', startStage: 'birth' });
  s.char.age = 20;
  s.edu.statusAktif = 'drop_out';
  s.edu.ijazahTertinggi = 'SMP';

  assert.deepEqual(getAvailableLesCategories(s, 'akademik'), []);
  assert.deepEqual(getAvailableLesCategories(s, 'keahlian').map((c) => c.id), SKILL_COURSE_CAT_IDS);
});

test('Skills split: Future Plans bahasa links point to karirMain keahlian while bimbel stays in sekolah/les', () => {
  const s = createNewGame({ name: 'Dina', gender: 'P', birthYear: 2010, cityId: 'jogja', startStage: 'birth' });
  s.char.age = 16;
  s.edu.statusAktif = 'aktif_sekolah';
  s.edu.jenjangAktif = 'SMA/MA';

  const mext = FUTURE_PLANS_CATALOG.find((p) => p.id === 's1_luar_negeri_mext');
  const mextEval = evaluatePlan(s, mext);
  const engReq = mextEval.reqs.find((r) => r.label === 'Bahasa Inggris');
  assert.equal(engReq.shortcut.nav.karirMain, 'keahlian');
  assert.equal(engReq.shortcut.nav.lesCat, 'bahasa');

  const stan = FUTURE_PLANS_CATALOG.find((p) => p.id === 'kedinasan_stan_ipdn');
  const stanEval = evaluatePlan(s, stan);
  const skdReq = stanEval.reqs.find((r) => r.label === 'Kecerdasan (SKD)');
  assert.equal(skdReq.shortcut.nav.karirMain, 'sekolah');
  assert.equal(skdReq.shortcut.nav.scSub, 'les');
  assert.equal(skdReq.shortcut.nav.lesCat, 'bimbel');
});

test('Skills split: tabs.js places Keahlian menu right after Rencana', () => {
  const tabsJs = fs.readFileSync('ui/screens/tabs.js', 'utf8');
  const rencanaIdx = tabsJs.indexOf('data-kmain="rencana"');
  const keahlianIdx = tabsJs.indexOf('data-kmain="keahlian"');
  const jadwalIdx = tabsJs.indexOf('data-kmain="jadwal"');
  assert.ok(rencanaIdx > -1 && keahlianIdx > rencanaIdx && jadwalIdx > keahlianIdx);
});

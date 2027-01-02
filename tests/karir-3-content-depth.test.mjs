import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../engine/state.js?v=v45';
import {
  INTERVIEW_QUESTIONS,
  BUSINESS_ANNUAL_EVENTS
} from '../data/career-assets-data.js?v=v45';
import { SECTOR_WORK_SITUATIONS } from '../data/work-events-data.js?v=v45';
import {
  initiateJobApplication,
  resolveInterviewSector,
  openBusiness,
  resolveBusinessAnnualEvent,
  runFreelanceGig
} from '../engine/career-assets-engine.js?v=v45';
import { resolveWorkSituation } from '../engine/work-events-engine.js?v=v45';
import { runLaptopFreelanceProject, computeLaptopFreelanceSynergy } from '../engine/phone-engine.js?v=v45';
import { LAPTOP_FREELANCE_PROJECTS } from '../data/phone-apps-data.js?v=v45';

function makeAdultState(seed = 9301) {
  const s = createInitialState({
    seed,
    preset: {
      name: 'Bima Karier',
      gender: 'L',
      birthYear: 2000,
      city: 'Jakarta'
    }
  });
  s.char.age = 26;
  s.char.country = 'Indonesia';
  s.char.skckClean = true;
  s.char.licenses.ktp = true;
  s.char.licenses.simC = true;
  s.char.licenses.simA = true;
  s.char.stats.kecerdasan = 88;
  s.char.hidden.atletisme = 85;
  s.char.hidden.disiplin = 82;
  s.char.hidden.kreativitas = 80;
  s.edu.ijazahTertinggi = 'S1';
  s.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
  s.edu.jurusan = 'teknik_informatika';
  s.edu.riwayatJurusan = [
    { degree: 'S1', major: 'teknik_informatika', majorId: 'teknik_informatika', institution: 'ITB', year: 2022 }
  ];
  s.finance.cash = 900_000_000;
  s.finance.bank = 200_000_000;
  s.finance.possessions = [
    { id: 'laptop_1', itemId: 'laptop_pro', name: 'Laptop Pro 16', category: 'elektronik', value: 25_000_000, condition: 100 }
  ];
  s.quotas.jobApply = 0;
  s.quotas.freelance = 0;
  return s;
}

test('KARIR-3.1: INTERVIEW_QUESTIONS has >= 18 sector-tagged questions across 10 sectors', () => {
  assert.ok(INTERVIEW_QUESTIONS.length >= 18, `Expected >= 18 questions, got ${INTERVIEW_QUESTIONS.length}`);
  const requiredSectors = [
    'korporat', 'teknik', 'medis', 'pendidikan', 'hukum',
    'asn', 'tni_polri', 'media', 'kuliner', 'umum'
  ];
  for (const sec of requiredSectors) {
    const count = INTERVIEW_QUESTIONS.filter((q) => q.sector === sec).length;
    assert.ok(count >= 2, `Sector "${sec}" must have >= 2 interview questions, got ${count}`);
  }
  for (const q of INTERVIEW_QUESTIONS) {
    assert.ok(typeof q.q === 'string' && q.q.length > 10);
    assert.ok(Array.isArray(q.opts) && q.opts.length >= 3);
    assert.equal(typeof q.good, 'number');
  }
});

test('KARIR-3.2: initiateJobApplication selects sector-matched questions and preserves auto-answer preview', () => {
  const s = makeAdultState(9302);
  const resSwe = initiateJobApplication(s, 'swe');
  assert.equal(resSwe.ok, true);
  assert.equal(resSwe.interviewSector, 'teknik');
  assert.equal(resSwe.question.sector, 'teknik');
  assert.ok(resSwe.interviewPreview && typeof resSwe.interviewPreview.pct === 'number');

  // Ensure resolveInterviewSector routes key professions cleanly
  assert.equal(resolveInterviewSector({ id: 'cpns_umum', isAsn: true, sector: 'publik', title: 'ASN' }), 'asn');
  assert.equal(resolveInterviewSector({ id: 'perwira_tni', isMil: true, title: 'Perwira TNI' }), 'tni_polri');
  assert.equal(resolveInterviewSector({ id: 'dokter', sector: 'medis', title: 'Dokter Umum' }), 'medis');
  assert.equal(resolveInterviewSector({ id: 'guru', sector: 'pendidikan', title: 'Guru SMA' }), 'pendidikan');
  assert.equal(resolveInterviewSector({ id: 'advokat', sector: 'hukum', title: 'Advokat' }), 'hukum');
  assert.equal(resolveInterviewSector({ id: 'jurnalis', sector: 'media', title: 'Jurnalis' }), 'media');
  assert.equal(resolveInterviewSector({ id: 'chef', sector: 'kuliner', title: 'Chef Restoran' }), 'kuliner');
  assert.equal(resolveInterviewSector({ id: 'staff_bank', sector: 'bank', title: 'Analis Bank' }), 'korporat');

  // Apply twice to same sector should avoid repeating identical question
  const firstQ = resSwe.question.q;
  const resSwe2 = initiateJobApplication(s, 'swe');
  assert.equal(resSwe2.ok, true);
  assert.notEqual(resSwe2.question.q, firstQ);
});

test('KARIR-3.3: SECTOR_WORK_SITUATIONS has >= 12 new multi-outcome comedy events resolving distinct punchlines', () => {
  const allSituations = Object.values(SECTOR_WORK_SITUATIONS).flat();
  const multiOutcomeEvents = allSituations.filter(
    (sit) => sit.choices.length === 3 && sit.choices.every((ch) => Array.isArray(ch.outcomes) && ch.outcomes.length >= 2)
  );
  assert.ok(multiOutcomeEvents.length >= 12, `Expected >= 12 multi-outcome comedy events, got ${multiOutcomeEvents.length}`);

  // Pick a newly added event and verify both outcome indices return distinct punchlines
  const target = allSituations.find((sit) => sit.id === 'sit_tech_fitur_besok');
  assert.ok(target, 'sit_tech_fitur_besok must exist');

  for (let i = 0; i < multiOutcomeEvents.length; i += 1) {
    const ev = multiOutcomeEvents[i];
    const s0 = makeAdultState(9310 + i * 2);
    s0.career.jobId = 'swe';
    s0.career.title = 'Software Engineer';
    s0.career.company = 'PT Nusantara Digital';
    s0.career.pendingSituation = {
      id: ev.id,
      title: ev.title,
      body: ev.body,
      choices: ev.choices.map((ch, idx) => ({ idx, label: ch.label }))
    };
    const r0 = resolveWorkSituation(s0, 0, { forcedOutcomeIdx: 0 });
    assert.equal(r0.ok, true, `${ev.id} outcome 0 failed`);
    assert.equal(r0.outcomeCount >= 2, true);

    const s1 = makeAdultState(9311 + i * 2);
    s1.career.jobId = 'swe';
    s1.career.title = 'Software Engineer';
    s1.career.company = 'PT Nusantara Digital';
    s1.career.pendingSituation = {
      id: ev.id,
      title: ev.title,
      body: ev.body,
      choices: ev.choices.map((ch, idx) => ({ idx, label: ch.label }))
    };
    const r1 = resolveWorkSituation(s1, 0, { forcedOutcomeIdx: 1 });
    assert.equal(r1.ok, true, `${ev.id} outcome 1 failed`);
    assert.notEqual(r0.story, r1.story, `${ev.id} should return distinct punchline stories`);
  }
});

test('KARIR-3.4: BUSINESS_ANNUAL_EVENTS has >= 12 events and all new events resolve cleanly', () => {
  assert.ok(BUSINESS_ANNUAL_EVENTS.length >= 12, `Expected >= 12 events, got ${BUSINESS_ANNUAL_EVENTS.length}`);
  const s = makeAdultState(9350);
  const openRes = openBusiness(s, 'pt_besar');
  assert.equal(openRes.ok, true);
  const biz = s.career.businesses[0];

  const newEventIds = [
    'food_vlogger',
    'supplier_naik',
    'kompetitor_banting',
    'tawaran_franchise',
    'karyawan_dibajak',
    'audit_bpom',
    'kolaborasi_brand'
  ];
  for (const id of newEventIds) {
    const def = BUSINESS_ANNUAL_EVENTS.find((e) => e.id === id);
    assert.ok(def, `Missing business event ${id}`);
    assert.ok(def.choices.length >= 2);
    for (const ch of def.choices) {
      const res = resolveBusinessAnnualEvent(s, biz.id, id, ch.id);
      assert.equal(res.ok, true, `Failed resolving ${id} / ${ch.id}`);
    }
  }
});

test('KARIR-3.5: freelanceReputation syncs bidirectionally between Career Menu and Laptop OS', () => {
  const proj = LAPTOP_FREELANCE_PROJECTS[0];
  const low = makeAdultState(9360);
  const high = makeAdultState(9360);
  low.phone = { ...(low.phone || {}), internetActive: true };
  high.phone = { ...(high.phone || {}), internetActive: true };
  low.career.freelanceReputation = 0;
  high.career.freelanceReputation = 80;

  const synLow = computeLaptopFreelanceSynergy(low, proj);
  const synHigh = computeLaptopFreelanceSynergy(high, proj);
  assert.ok(synHigh.mult > synLow.mult, 'Higher freelanceReputation should raise Laptop OS pay multiplier');
  assert.ok(synHigh.successPct >= synLow.successPct);

  const lapLow = runLaptopFreelanceProject(low, proj.id, { forceSuccess: true });
  const lapHigh = runLaptopFreelanceProject(high, proj.id, { forceSuccess: true });
  assert.equal(lapLow.ok, true);
  assert.equal(lapHigh.ok, true);
  assert.ok(lapHigh.payout > lapLow.payout, 'Higher freelanceReputation should increase Laptop OS payout');
  assert.equal(low.career.freelanceReputation, 6, 'Laptop freelance project should raise freelanceReputation by +6');

  // Career Menu freelance gig reads synced reputation and increments it further
  const gigBefore = low.career.freelanceReputation;
  const gigRes = runFreelanceGig(low, 'fl_desain', 0.8, 2);
  assert.equal(gigRes.ok, true);
  if (gigRes.payout > 0) {
    assert.equal(low.career.freelanceReputation, gigBefore + 4);
  }
  // Ensure high rep pays more than 0 rep on Career Menu too
  const g0 = makeAdultState(9361);
  const g1 = makeAdultState(9361);
  g0.career.freelanceReputation = 0;
  g1.career.freelanceReputation = 80;
  const r0 = runFreelanceGig(g0, 'fl_desain', 0.8, 2);
  const r1 = runFreelanceGig(g1, 'fl_desain', 0.8, 2);
  if (r0.payout > 0 && r1.payout > 0) {
    assert.ok(r1.payout > r0.payout, 'Higher freelanceReputation should increase Career Menu gig payout');
  }
});

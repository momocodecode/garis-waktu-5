// =====================================================================
// MESIN DINAMIKA PROFESI, JENJANG KARIER BERTAHAP & EVENT KERJA
// Mode Modern Abadi · Backward-Compatible · Zero Auto-Relasi Leak
// =====================================================================

import {
  CAREER_ARCHETYPES, WORK_INTENSITY_MODES, PROFESSION_ACTIONS,
  ANNUAL_EVAL_GRADES, COMP_REVIEW_TIERS, JOB_TIER_SPECIAL_REQUIREMENTS,
  resolveJobArchetype, resolveWorkSectorKey, SECTOR_LABELS, getIndustryReputationTier
} from '../data/career-progression-data.js?v=v45';
import {
  SECTOR_WORK_SITUATIONS, ABROAD_COUNTRY_SITUATIONS, WORK_CHALLENGES,
  WORK_DELAYED_CALLBACKS, COMEDY_PROFESSION_EVENTS
} from '../data/work-events-data.js?v=v45';
import { CERTIFICATIONS } from '../data/career-assets-data.js?v=v45';
import { rp } from '../data/eras.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import { hasDegreeLevel } from '../data/degree-career-rules.js?v=v45';
import { clamp, clampFloat, getRng } from './rng.js?v=v45';
import { addLog, setStage, pickVariedTemplate } from './journal.js?v=v45';
import { applyStatDelta, isInPrison } from './rules.js?v=v45';
import { addIncome } from './finance-engine.js?v=v45';
import { performRoleRelAction } from './relationship-engine.js?v=v45';
import { pushWorkChatMessage } from './phone-engine.js?v=v45';
import { isCharacterAbroad, setActiveVisa } from './abroad-engine.js?v=v45';
import {
  firePlayer, generateCoworkers,
  getCareerTalentAndSkillBonus, getCertificationCareerBonus
} from './career-assets-engine.js?v=v45';

const WORK_ROLE_MAP = {
  pembimbing: 'Pembimbing',
  pesaing: 'Pesaing',
  bawahan: 'Bawahan',
  rekan: 'Rekan'
};

function assignWorkRolesToCoworkers(coworkers = []) {
  if (!Array.isArray(coworkers)) return;
  let assignedRival = false;
  let assignedSub = false;
  coworkers.forEach((cw, idx) => {
    if (!cw) return;
    if (!cw.workRole) {
      if (cw.isBoss || /atasan|komandan|bos|manajer/i.test(cw.role || '')) {
        cw.workRole = 'pembimbing';
      } else if (!assignedRival && (/senior|sejawat/i.test(cw.role || '') || idx === 1)) {
        cw.workRole = 'pesaing';
        assignedRival = true;
      } else if (!assignedSub && (/junior|anggota muda/i.test(cw.role || '') || idx >= 3)) {
        cw.workRole = 'bawahan';
        assignedSub = true;
      } else {
        cw.workRole = 'rekan';
      }
    }
    cw.workRoleLabel = WORK_ROLE_MAP[cw.workRole] || 'Rekan';
    if (typeof cw.workRating !== 'number') {
      cw.workRating = cw.workRole === 'pesaing' ? 48 : cw.workRole === 'pembimbing' ? 60 : 58;
    }
    cw.workRating = clamp(cw.workRating, 0, 100);
    // Pastikan tetap patuh aturan selektif Relasi (jangan auto masuk state.npcs)
    if (cw.inRelasi === undefined) cw.inRelasi = false;
  });
}

export function ensureWorkProgressionState(state) {
  if (!state) return null;
  if (!state.career) state.career = {};
  const c = state.career;

  if (typeof c.industryReputation !== 'number') c.industryReputation = 0;
  c.industryReputation = clamp(c.industryReputation, 0, 100);

  if (!c.workIntensity || !WORK_INTENSITY_MODES.some((m) => m.id === c.workIntensity)) {
    c.workIntensity = 'standar';
  }
  if (typeof c.actionQuota !== 'number') c.actionQuota = 2;
  c.actionQuota = clamp(c.actionQuota, 0, 2);

  if (typeof c.compReviewUsed !== 'boolean') c.compReviewUsed = false;
  if (typeof c.promoUsed !== 'boolean') c.promoUsed = false;
  if (typeof c.meritToken !== 'boolean') c.meritToken = false;
  if (c.poachOffer === undefined) c.poachOffer = null;
  if (c.pendingSituation === undefined) c.pendingSituation = null;
  if (c.pendingChallenge === undefined) c.pendingChallenge = null;
  if (c.lastEvalSummary === undefined) c.lastEvalSummary = null;
  if (!Array.isArray(c.usedWorkEvents)) c.usedWorkEvents = [];

  // Sinkronkan field lama <-> baru
  const baseSp = Math.max(Number(c.spKantor) || 0, Number(c.spCount) || 0);
  c.spCount = clamp(baseSp, 0, 3);
  c.spKantor = c.spCount;

  if (typeof c.capaian !== 'number') c.capaian = clamp(Number(c.performance) || 65, 0, 100);
  else c.capaian = clamp(c.capaian, 0, 100);
  c.performance = c.capaian;

  if (typeof c.pengaruh !== 'number') c.pengaruh = clamp(25 + Math.round(c.industryReputation * 0.35), 0, 100);
  c.pengaruh = clamp(c.pengaruh, 0, 100);

  if (typeof c.integritas !== 'number') {
    c.integritas = clamp(Number(state.char?.hidden?.integritas) || 65, 0, 100);
  }
  c.integritas = clamp(c.integritas, 0, 100);

  if (c.jobId) {
    c.archetype = resolveJobArchetype(c);
    const arch = CAREER_ARCHETYPES[c.archetype] || CAREER_ARCHETYPES.corporate;
    const maxLvl = arch.tiers.length;
    const syncedIdx = clamp(Number(c.levelIndex) || 0, 0, maxLvl - 1);
    c.levelIndex = syncedIdx;
    c.level = syncedIdx + 1;
    c.yearsInLevel = Math.max(0, Number(c.yearsInLevel) || 0);
    c.yearsAtLevel = c.yearsInLevel;
    assignWorkRolesToCoworkers(c.coworkers);
  } else {
    c.archetype = null;
    c.level = 0;
    c.yearsAtLevel = 0;
    c.pendingSituation = null;
    c.pendingChallenge = null;
  }

  return c;
}

export function syncCareerOnJobStart(state, { startLevel = 1 } = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return c;
  c.archetype = resolveJobArchetype(c);
  const arch = CAREER_ARCHETYPES[c.archetype] || CAREER_ARCHETYPES.corporate;
  const lvl = clamp(startLevel, 1, arch.tiers.length);
  c.level = lvl;
  c.levelIndex = lvl - 1;
  c.yearsInLevel = 0;
  c.yearsAtLevel = 0;
  c.capaian = clamp(68 + Math.round((c.industryReputation || 0) * 0.12), 62, 84);
  c.performance = c.capaian;
  c.pengaruh = clamp(24 + Math.round((c.industryReputation || 0) * 0.35), 20, 70);
  c.integritas = clamp(Number(state.char?.hidden?.integritas) || 68, 30, 95);
  c.spCount = 0;
  c.spKantor = 0;
  c.actionQuota = 2;
  c.compReviewUsed = false;
  c.promoUsed = false;
  c.meritToken = false;
  c.poachOffer = null;
  c.pendingSituation = null;
  c.pendingChallenge = null;
  c.lastEvalSummary = null;
  assignWorkRolesToCoworkers(c.coworkers);
  return c;
}

export function syncWorkMetrics(state, deltas = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c) return;
  if (deltas.capaian) {
    c.capaian = clamp(c.capaian + deltas.capaian, 0, 100);
    c.performance = c.capaian;
  }
  if (deltas.pengaruh) {
    c.pengaruh = clamp(c.pengaruh + deltas.pengaruh, 0, 100);
  }
  if (deltas.integritas) {
    c.integritas = clamp(c.integritas + deltas.integritas, 0, 100);
    if (state.char?.hidden) {
      state.char.hidden.integritas = clamp((state.char.hidden.integritas || 60) + Math.round(deltas.integritas * 0.5), 0, 100);
    }
  }
  if (deltas.industryReputation) {
    c.industryReputation = clamp(c.industryReputation + deltas.industryReputation, 0, 100);
  }
  if (deltas.meritToken) {
    c.meritToken = true;
  }
  const statDelta = {};
  if (deltas.stres) statDelta.stres = deltas.stres;
  if (deltas.kesehatan) statDelta.kesehatan = deltas.kesehatan;
  if (deltas.kebahagiaan) statDelta.kebahagiaan = deltas.kebahagiaan;
  if (Object.keys(statDelta).length > 0) applyStatDelta(state, statDelta);
  if (deltas.cash && deltas.cash > 0) {
    addIncome(state, 'Gaji', 'Insentif dan tambahan pekerjaan', deltas.cash);
  }
}

export function setWorkIntensity(state, modeId) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan penuh waktu aktif.' };
  const mode = WORK_INTENSITY_MODES.find((m) => m.id === modeId);
  if (!mode) return { ok: false, msg: 'Pilihan ritme kerja tidak dikenali.' };
  c.workIntensity = mode.id;
  addLog(state, pickVariedTemplate(state, 'work_intensity', { label: mode.label }, getRng(state)), { tone: 'neutral' });
  return { ok: true, mode, msg: `Ritme kerja diubah menjadi ${mode.label}.` };
}

export function getProfessionActionsForState(state) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return [];
  const secKey = resolveWorkSectorKey(c);
  return PROFESSION_ACTIONS[secKey] || PROFESSION_ACTIONS.korporat;
}

export function runProfessionAction(state, actionId) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa menjalankan aksi profesi saat menjalani masa tahanan.' };
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan aktif.' };
  if (c.actionQuota <= 0) {
    return { ok: false, msg: 'Kuota Aksi Profesi tahun ini sudah habis (maks 2 kali per tahun).' };
  }
  const list = getProfessionActionsForState(state);
  const act = list.find((a) => a.id === actionId);
  if (!act) return { ok: false, msg: 'Aksi profesi tidak ditemukan.' };

  c.actionQuota = Math.max(0, c.actionQuota - 1);
  syncWorkMetrics(state, act.effects || {});

  // Perbaiki penilaian kerja Pembimbing jika aksi menaikkan capaian
  const mentor = (c.coworkers || []).find((cw) => cw && cw.workRole === 'pembimbing');
  if (mentor && (act.effects?.capaian || 0) >= 6) {
    mentor.workRating = clamp((mentor.workRating || 55) + 4, 0, 100);
  }

  setStage(state, 'kantor', 'work', act.label);
  const age = Math.round(state.char?.age || 0);
  addLog(state, pickVariedTemplate(state, 'work_action', { label: act.label, company: c.company }, getRng(state)), { tone: 'good' });
  return {
    ok: true,
    action: act,
    remainingQuota: c.actionQuota,
    resultCard: {
      title: act.label,
      body: `${act.desc} Sisa kuota Aksi Profesi tahun ini: ${c.actionQuota} kali.`,
      barLabel: 'Capaian Kerja',
      barValue: c.capaian
    }
  };
}

export function getPromotionOverview(state) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return null;
  const arch = CAREER_ARCHETYPES[c.archetype] || CAREER_ARCHETYPES.corporate;
  const tiers = arch.tiers;
  const curIdx = clamp(c.level - 1, 0, tiers.length - 1);
  const curTier = tiers[curIdx];
  const nextTier = tiers[curIdx + 1] || null;
  const sectorKey = resolveWorkSectorKey(c);

  const missing = [];
  if (nextTier) {
    const reqYears = c.meritToken ? Math.max(0, nextTier.minYears - 1) : nextTier.minYears;
    if (c.yearsAtLevel < reqYears) missing.push(`Masa kerja di pangkat saat ini minimal ${reqYears} th (kini ${c.yearsAtLevel} th)`);
    if (c.capaian < nextTier.minCapaian) missing.push(`Capaian minimal ${nextTier.minCapaian} (kini ${c.capaian})`);
    if (c.pengaruh < nextTier.minPengaruh) missing.push(`Pengaruh minimal ${nextTier.minPengaruh} (kini ${c.pengaruh})`);
    if (c.integritas < nextTier.minIntegritas) missing.push(`Integritas minimal ${nextTier.minIntegritas} (kini ${c.integritas})`);

    if (nextTier.reqCert) {
      const hasCert = (c.certifications || []).includes(nextTier.reqCert);
      const hasAltDeg = nextTier.altDegree ? hasDegreeLevel(state, nextTier.altDegree) : false;
      if (!hasCert && !hasAltDeg) {
        const certObj = CERTIFICATIONS.find((x) => x.id === nextTier.reqCert);
        const certName = certObj ? certObj.name : nextTier.reqCert;
        missing.push(nextTier.altDegree ? `Wajib ${certName} atau gelar ${nextTier.altDegree}` : `Wajib menyelesaikan ${certName}`);
      }
    }

    const special = JOB_TIER_SPECIAL_REQUIREMENTS[c.jobId]?.[nextTier.level];
    if (special) {
      let okSpec = true;
      if (special.cert) {
        const hasCert = (c.certifications || []).includes(special.cert);
        const hasAlt = special.altDegree ? hasDegreeLevel(state, special.altDegree) : false;
        okSpec = hasCert || hasAlt;
      } else if (special.degree) {
        okSpec = hasDegreeLevel(state, special.degree);
      }
      if (!okSpec) missing.push(`Syarat profesi: ${special.label}`);
    }

    if (c.spCount >= 2) {
      missing.push('Teguran SP2 aktif memblokir pengajuan promosi tahun ini');
    }
  }

  const tsBonus = getCareerTalentAndSkillBonus(state, c);
  const certBonus = getCertificationCareerBonus(state, c);
  const promoUsedSynced = Boolean(c.promoUsed || (state.quotas?.promo || 0) >= 1);

  return {
    archetype: arch,
    sectorKey,
    sectorLabel: SECTOR_LABELS[sectorKey] || 'Umum',
    tiers,
    currentLevel: curTier.level,
    currentTier: curTier,
    nextTier,
    isMaxLevel: !nextTier,
    canPromote: Boolean(nextTier && missing.length === 0 && !promoUsedSynced),
    promoUsed: promoUsedSynced,
    certBonusPct: Math.round(certBonus.promoBonus * 100),
    certLabels: certBonus.labels,
    talentBonusPct: Math.round(tsBonus.chanceBonus * 100),
    talentLabels: tsBonus.matchedLabels,
    missing,
    reputationTier: getIndustryReputationTier(c.industryReputation)
  };
}

export function attemptTierPromotion(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa mengajukan promosi saat menjalani masa tahanan.' };
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan aktif.' };
  const ov = getPromotionOverview(state);
  if (!ov || ov.isMaxLevel) return { ok: false, msg: 'Kamu sudah berada pada tingkat puncak karier ini.' };
  if (c.promoUsed || (state.quotas?.promo || 0) >= 1) return { ok: false, msg: 'Pengajuan naik pangkat hanya bisa dilakukan 1 kali per tahun.' };
  if (ov.missing.length > 0) {
    return { ok: false, msg: `Syarat belum lengkap: ${ov.missing[0]}.`, missing: ov.missing };
  }

  c.promoUsed = true;
  if (!state.quotas) state.quotas = {};
  state.quotas.promo = 1;
  const rng = getRng(state);
  const mode = WORK_INTENSITY_MODES.find((m) => m.id === c.workIntensity) || WORK_INTENSITY_MODES[1];
  const mentor = (c.coworkers || []).find((cw) => cw && cw.workRole === 'pembimbing');
  const mentorBonus = mentor ? ((mentor.workRating || 55) - 55) * 0.004 : 0;
  const scoreMargin = ((c.capaian - ov.nextTier.minCapaian) + (c.pengaruh - ov.nextTier.minPengaruh)) * 0.006;
  const meritBonus = c.meritToken ? 0.25 : 0;
  const certBonus = getCertificationCareerBonus(state, c);
  const tsBonus = getCareerTalentAndSkillBonus(state, c);
  const chance = clampFloat(
    0.62 + scoreMargin + mentorBonus + meritBonus + certBonus.promoBonus + (tsBonus.chanceBonus * 0.5) + (mode.promoBonus || 0),
    0.3,
    0.98
  );

  const age = Math.round(state.char?.age || 0);
  if (rng.chance(chance)) {
    const prevMult = ov.currentTier.salaryMult || 1;
    const nextMult = ov.nextTier.salaryMult || (prevMult * 1.25);
    const ratio = clampFloat(nextMult / prevMult, 1.15, 1.45);
    c.level = ov.nextTier.level;
    c.levelIndex = ov.nextTier.level - 1;
    c.yearsInLevel = 0;
    c.yearsAtLevel = 0;
    c.meritToken = false;
    c.salary = Math.round(c.salary * ratio);
    const ladderTitle = Array.isArray(c.ladder) && c.ladder[c.levelIndex] ? c.ladder[c.levelIndex] : null;
    c.title = ladderTitle || `${ov.nextTier.title} (${c.company})`;
    syncWorkMetrics(state, { industryReputation: 6, pengaruh: 5, kebahagiaan: 10, stres: -4 });
    addLog(
      state,
      `Usia ${age} th: selamat! Aku resmi naik pangkat ke Tingkat ${c.level} (${ov.nextTier.title} · ${c.title}) dengan gaji baru ${rp(c.salary)} per bulan.`,
      { tone: 'good' }
    );
    return {
      ok: true,
      promoted: true,
      newLevel: c.level,
      newTitle: c.title,
      newSalary: c.salary,
      resultCard: {
        title: `Naik Pangkat: ${ov.nextTier.title}`,
        body: `Kamu resmi melangkah ke Tingkat ${c.level} (${c.title}) dengan gaji ${rp(c.salary)} per bulan.`,
        barLabel: 'Portofolio Industri',
        barValue: c.industryReputation
      }
    };
  }

  syncWorkMetrics(state, { stres: 5, kebahagiaan: -4 });
  addLog(
    state,
    `Usia ${age} th: pengajuan naik pangkat ke ${ov.nextTier.title} belum disetujui tahun ini. Pimpinan menyarankan memperkuat capaian dan dukungan Pembimbing.`,
    { tone: 'warn' }
  );
  return {
    ok: true,
    promoted: false,
    resultCard: {
      title: 'Promosi Tertunda',
      body: `Komite evaluasi menilai kandidat lain sedikit lebih siap tahun ini. Pertahankan capaian dan ajukan kembali tahun depan.`,
      barLabel: 'Capaian Kerja',
      barValue: c.capaian
    }
  };
}

export function issueWorkWarning(state, amount = 1, reason = 'Pelanggaran disiplin atau kinerja di bawah standar') {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, fired: false };
  const add = Math.max(1, Number(amount) || 1);
  c.spCount = clamp(c.spCount + add, 0, 3);
  c.spKantor = c.spCount;
  const age = Math.round(state.char?.age || 0);

  if (c.spCount >= 3) {
    const res = firePlayer(state, `${reason} (SP3 otomatis PHK)`);
    return { ok: true, fired: true, spCount: 3, fireResult: res };
  }

  const label = c.spCount === 1 ? 'SP1' : 'SP2';
  applyStatDelta(state, { stres: 9, kebahagiaan: -7 });
  addLog(
    state,
    `Usia ${age} th: aku menerima surat teguran ${label} di ${c.company} karena ${reason}.${c.spCount === 2 ? ' Satu teguran lagi akan langsung berujung PHK!' : ''}`,
    { tone: 'bad' }
  );
  return { ok: true, fired: false, spCount: c.spCount, label };
}

export function runCompensationReview(state, tierId = 'konservatif') {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa meninjau kompensasi saat menjalani masa tahanan.' };
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan aktif.' };
  const arch = CAREER_ARCHETYPES[c.archetype] || CAREER_ARCHETYPES.corporate;
  if (!arch.allowCompReview) {
    return { ok: false, msg: 'Tinjau Kompensasi tidak tersedia untuk ASN, TNI, atau Polri karena mengikuti skala gaji negara.' };
  }
  if (c.compReviewUsed) {
    return { ok: false, msg: 'Tinjau Kompensasi hanya bisa diajukan 1 kali per tahun.' };
  }
  if (c.spCount >= 2) {
    return { ok: false, msg: 'Tidak bisa mengajukan kenaikan gaji saat teguran SP2 aktif.' };
  }
  const tier = COMP_REVIEW_TIERS.find((t) => t.id === tierId) || COMP_REVIEW_TIERS[0];
  c.compReviewUsed = true;

  const rng = getRng(state);
  const mentor = (c.coworkers || []).find((cw) => cw && cw.workRole === 'pembimbing');
  const mentorFactor = mentor ? ((mentor.workRating || 55) - 55) * 0.004 : 0;
  const perfFactor = ((c.capaian - 60) * 0.007) + ((c.industryReputation - 25) * 0.003);
  const meritBonus = c.meritToken ? 0.14 : 0;
  const spPenalty = c.spCount * 0.16;
  const chance = clampFloat(tier.baseChance + perfFactor + mentorFactor + meritBonus - spPenalty, 0.08, 0.95);
  const age = Math.round(state.char?.age || 0);

  if (rng.chance(chance)) {
    const oldSal = c.salary;
    c.salary = Math.round(c.salary * (1 + tier.pct));
    syncWorkMetrics(state, { kebahagiaan: 7, pengaruh: 3, stres: -3 });
    addLog(
      state,
      `Usia ${age} th: Tinjau Kompensasi (${tier.label} ${tier.pctText}) disetujui! Gajiku naik dari ${rp(oldSal)} menjadi ${rp(c.salary)} per bulan.`,
      { tone: 'good' }
    );
    return {
      ok: true,
      approved: true,
      oldSalary: oldSal,
      newSalary: c.salary,
      tier,
      resultCard: {
        title: `Kompensasi Naik ${tier.pctText}`,
        body: `Usulan ${tier.label} disetujui manajemen. Gaji barumu kini ${rp(c.salary)} per bulan.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  if (mentor) mentor.workRating = clamp((mentor.workRating || 55) - (tier.id === 'agresif' ? 8 : 4), 0, 100);
  let extraMsg = '';
  if (tier.id === 'agresif' && c.capaian < 62 && rng.chance(tier.riskSp)) {
    issueWorkWarning(state, 1, 'Negosiasi gaji terlalu agresif saat capaian rendah');
    extraMsg = ' Sikap negosiasi yang terlalu keras saat capaian menurun memicu surat teguran.';
  }
  syncWorkMetrics(state, { stres: 6, kebahagiaan: -4 });
  addLog(
    state,
    `Usia ${age} th: pengajuan Tinjau Kompensasi (${tier.label} ${tier.pctText}) ditolak perusahaan.${extraMsg}`,
    { tone: 'warn' }
  );
  return {
    ok: true,
    approved: false,
    tier,
    resultCard: {
      title: 'Usulan Kompensasi Ditolak',
      body: `Manajemen belum menyetujui kenaikan ${tier.pctText} tahun ini.${extraMsg}`,
      barLabel: 'Capaian Kerja',
      barValue: c.capaian
    }
  };
}

export function rollPoachOffer(state, { force = false } = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return null;
  const arch = CAREER_ARCHETYPES[c.archetype] || CAREER_ARCHETYPES.corporate;
  if (!arch.allowPoach) return null;

  const eligible = force || (c.level >= 2 && (c.capaian >= 75 || c.industryReputation >= 45));
  if (!eligible) return null;

  const rng = getRng(state);
  const chance = force ? 1 : clampFloat(0.18 + (c.industryReputation >= 60 ? 0.14 : 0) + (c.capaian >= 82 ? 0.12 : 0), 0.15, 0.52);
  if (!rng.chance(chance)) return null;

  const pctJump = rng.int(20, 35) / 100;
  const newSalary = Math.round(c.salary * (1 + pctJump));
  const bumpLevel = c.industryReputation >= 65 && c.level < arch.tiers.length ? 1 : 0;
  const targetLevel = clamp(c.level + bumpLevel, 1, arch.tiers.length);
  const tierObj = arch.tiers[targetLevel - 1];
  const companies = c.isAbroadJob
    ? ['Aurelia Global Partners', 'Meridian International Group', 'Solstice Global Holdings', 'Nordic Pacific Ventures']
    : ['PT Cakrawala Utama Tbk', 'PT Prima Sentosa Group', 'Nusantara Mitra Holdings', 'PT Aksara Karya Persada'];
  const pickedCompany = companies.find((x) => x !== c.company) || companies[0];

  c.poachOffer = {
    id: `poach_${state.char.age}_${Math.floor(rng.next() * 10000)}`,
    company: pickedCompany,
    level: targetLevel,
    tierTitle: tierObj.title,
    salary: newSalary,
    pctText: `+${Math.round(pctJump * 100)}%`,
    offeredAtAge: Math.round(state.char.age || 0)
  };
  return c.poachOffer;
}

export function respondPoachOffer(state, accept = false) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.poachOffer) return { ok: false, msg: 'Tidak ada tawaran Bajak Talenta yang aktif.' };
  const offer = c.poachOffer;
  const age = Math.round(state.char?.age || 0);

  if (!accept) {
    c.poachOffer = null;
    const mentor = (c.coworkers || []).find((cw) => cw && cw.workRole === 'pembimbing');
    if (mentor) mentor.workRating = clamp((mentor.workRating || 55) + 6, 0, 100);
    syncWorkMetrics(state, { pengaruh: 4, integritas: 3 });
    addLog(state, `Usia ${age} th: aku menolak tawaran Bajak Talenta dari ${offer.company} dan memilih bertahan di ${c.company}.`, { tone: 'neutral' });
    return {
      ok: true,
      accepted: false,
      resultCard: {
        title: 'Tetap Bertahan',
        body: `Kamu menolak tawaran dari ${offer.company}. Loyalitasmu menaikkan penilaian Pembimbing di kantor saat ini.`,
        barLabel: 'Pengaruh',
        barValue: c.pengaruh
      }
    };
  }

  const prevCompany = c.company;
  const prevRep = c.industryReputation;
  if (!Array.isArray(c.history)) c.history = [];
  c.history.push({ title: c.title, company: prevCompany, years: c.years || 1, poached: true });

  c.company = offer.company;
  c.salary = offer.salary;
  c.level = offer.level;
  c.levelIndex = offer.level - 1;
  c.yearsInLevel = 0;
  c.yearsAtLevel = 0;
  c.spCount = 0;
  c.spKantor = 0;
  c.poachOffer = null;
  c.industryReputation = clamp(prevRep + 5, 0, 100);
  const ladderTitle = Array.isArray(c.ladder) && c.ladder[c.levelIndex] ? c.ladder[c.levelIndex] : null;
  c.title = ladderTitle || `${offer.tierTitle} (${offer.company})`;
  c.coworkers = generateCoworkers(state, offer.company, Boolean(c.isMil), {
    isAbroadJob: Boolean(c.isAbroadJob),
    country: c.abroadCountry || state.char?.country
  });
  assignWorkRolesToCoworkers(c.coworkers);

  if (c.isAbroadJob && !c.isRemote && isCharacterAbroad(state) && state.char.visa?.category === 'work_sponsored') {
    setActiveVisa(state, { ...state.char.visa, sponsorCompany: offer.company });
  }

  syncWorkMetrics(state, { kebahagiaan: 12, pengaruh: 5, stres: -3 });
  addLog(
    state,
    `Usia ${age} th: aku menerima tawaran Bajak Talenta ke ${offer.company} sebagai ${c.title} dengan gaji ${rp(offer.salary)} per bulan (${offer.pctText}). Portofolio Industri tetap terjaga di ${c.industryReputation}.`,
    { tone: 'good' }
  );
  return {
    ok: true,
    accepted: true,
    resultCard: {
      title: `Pindah ke ${offer.company}`,
      body: `Selamat bergabung di ${offer.company} sebagai ${c.title} dengan gaji ${rp(offer.salary)} per bulan (${offer.pctText}).`,
      barLabel: 'Portofolio Industri',
      barValue: c.industryReputation
    }
  };
}

export function interactWorkColleague(state, cwId, action) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa berinteraksi dengan lingkaran kerja saat menjalani masa tahanan.' };
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return { ok: false, msg: 'Belum memiliki pekerjaan aktif.' };
  const cw = (c.coworkers || []).find((x) => x && x.id === cwId);
  if (!cw) return { ok: false, msg: 'Anggota lingkaran kerja tidak ditemukan.' };

  // Patuh aturan selektif Relasi (BitLife): hanya masuk state.npcs jika pemain klik Ajak Berteman / Dekati
  if (action === 'add_friend') {
    return performRoleRelAction(state, cw.id, 'befriend');
  }
  if (action === 'approach') {
    return performRoleRelAction(state, cw.id, 'ask_out');
  }

  const age = Math.round(state.char?.age || 0);
  if (action === 'minta_masukan') {
    cw.closeness = clamp((cw.closeness || 45) + 5, 0, 100);
    cw.workRating = clamp((cw.workRating || 55) + 6, 0, 100);
    syncWorkMetrics(state, { capaian: 4, stres: 2 });
    addLog(state, `Usia ${age} th: aku meminta masukan kerja kepada ${cw.name} (${cw.workRoleLabel}).`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: `Masukan dari ${cw.name}`,
        body: `${cw.name} membagikan arahan konkret untuk meningkatkan mutu pekerjaanmu.`,
        barLabel: 'Penilaian Kerja',
        barValue: cw.workRating
      }
    };
  }
  if (action === 'kolaborasi') {
    cw.closeness = clamp((cw.closeness || 45) + 6, 0, 100);
    cw.workRating = clamp((cw.workRating || 55) + 5, 0, 100);
    syncWorkMetrics(state, { pengaruh: 4, capaian: 3, stres: 3 });
    addLog(state, `Usia ${age} th: aku berkolaborasi menyelesaikan tugas bersama ${cw.name} (${cw.workRoleLabel}).`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: `Kolaborasi Bersama ${cw.name}`,
        body: `Kerja sama kalian berjalan lancar dan mempererat kepercayaan di tim.`,
        barLabel: 'Kedekatan',
        barValue: cw.closeness
      }
    };
  }
  if (action === 'bantu_tugas') {
    cw.closeness = clamp((cw.closeness || 45) + 8, 0, 100);
    cw.workRating = clamp((cw.workRating || 55) + 7, 0, 100);
    syncWorkMetrics(state, { pengaruh: 5, integritas: 3, stres: 4 });
    addLog(state, `Usia ${age} th: aku membantu pekerjaan ${cw.name} (${cw.workRoleLabel}) saat beban tim padat.`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: `Membantu ${cw.name}`,
        body: `${cw.name} sangat menghargai bantuanmu dan memberi catatan positif atas kekompakanmu.`,
        barLabel: 'Penilaian Kerja',
        barValue: cw.workRating
      }
    };
  }

  return { ok: false, msg: 'Aksi lingkaran kerja tidak dikenali.' };
}

export function rollWorkSituation(state, { force = false } = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return null;
  if (c.pendingSituation && !force) return c.pendingSituation;
  const rng = getRng(state);

  const pool = [];
  // Prioritaskan skenario khas 17 Negara LN bila bekerja di luar negeri
  if (c.isAbroadJob && isCharacterAbroad(state)) {
    const rule = getCountryRule(state.char.country);
    if (rule?.id && ABROAD_COUNTRY_SITUATIONS[rule.id]) {
      pool.push(ABROAD_COUNTRY_SITUATIONS[rule.id]);
    }
  }
  const secKey = resolveWorkSectorKey(c);
  const secList = SECTOR_WORK_SITUATIONS[secKey] || SECTOR_WORK_SITUATIONS.korporat;
  pool.push(...secList);
  // Sprint 8: sertakan event komedi profesi yang relevan dengan sektor/kondisi pemain
  const hasKosProp = (state.finance?.properties || []).some((p) => /kos|kontrakan/i.test(p.name || '') || p.segment === 'komersial');
  const matchingComedy = COMEDY_PROFESSION_EVENTS.filter((ev) => {
    if (ev.sectorKeys?.includes(secKey)) return true;
    if (ev.professionTag === 'Pemilik Kos' && hasKosProp) return true;
    return false;
  });
  pool.push(...matchingComedy);

  const unused = pool.filter((s) => !c.usedWorkEvents.includes(s.id));
  const picked = unused.length ? rng.pick(unused) : rng.pick(pool);
  if (!picked) return null;

  c.pendingSituation = {
    id: picked.id,
    title: picked.title,
    body: picked.body,
    countryId: picked.countryId || null,
    professionTag: picked.professionTag || null,
    choices: picked.choices.map((ch, idx) => ({ idx, label: ch.label }))
  };
  return c.pendingSituation;
}

function findSituationDefinition(situationId) {
  for (const list of Object.values(SECTOR_WORK_SITUATIONS)) {
    const found = list.find((s) => s.id === situationId);
    if (found) return found;
  }
  for (const item of Object.values(ABROAD_COUNTRY_SITUATIONS)) {
    if (item.id === situationId) return item;
  }
  const comedyFound = COMEDY_PROFESSION_EVENTS.find((s) => s.id === situationId);
  if (comedyFound) return comedyFound;
  return null;
}

export function resolveWorkSituation(state, choiceIdx, opts = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.pendingSituation) return { ok: false, msg: 'Tidak ada Situasi Lapangan aktif.' };
  const def = findSituationDefinition(c.pendingSituation.id);
  if (!def) {
    c.pendingSituation = null;
    return { ok: false, msg: 'Data situasi tidak ditemukan.' };
  }
  const ch = def.choices[Number(choiceIdx)] || def.choices[0];
  let resolvedStory = ch.story || '';
  let resolvedEffects = ch.effects || {};
  let outcomeIndex = 0;
  if (Array.isArray(ch.outcomes) && ch.outcomes.length > 0) {
    const rng = getRng(state);
    outcomeIndex = Number.isInteger(opts.forcedOutcomeIdx)
      ? Math.max(0, Math.min(ch.outcomes.length - 1, opts.forcedOutcomeIdx))
      : rng.int(0, ch.outcomes.length - 1);
    const chosenOut = ch.outcomes[outcomeIndex] || ch.outcomes[0];
    resolvedStory = chosenOut.story || resolvedStory;
    resolvedEffects = chosenOut.effects || resolvedEffects;
  }
  syncWorkMetrics(state, resolvedEffects);
  const statDelta = {};
  for (const k of ['kebahagiaan', 'kesehatan', 'kecerdasan', 'stres']) {
    if (typeof resolvedEffects[k] === 'number' && resolvedEffects[k] !== 0) statDelta[k] = resolvedEffects[k];
  }
  if (Object.keys(statDelta).length) applyStatDelta(state, statDelta);
  if (typeof resolvedEffects.cash === 'number' && resolvedEffects.cash > 0) {
    addIncome(state, 'Bonus & Tip', def.title, resolvedEffects.cash);
  }
  if (resolvedEffects?.addSp) {
    issueWorkWarning(state, resolvedEffects.addSp, def.title);
  }
  if (!c.usedWorkEvents.includes(def.id)) c.usedWorkEvents.push(def.id);
  c.pendingSituation = null;

  if (ch.delayed && ch.delayed.callbackId) {
    if (!Array.isArray(state.delayedQueue)) state.delayedQueue = [];
    const exists = state.delayedQueue.some((d) => d.kind === 'work_callback' && d.callbackId === ch.delayed.callbackId);
    if (!exists) {
      state.delayedQueue.push({
        kind: 'work_callback',
        callbackId: ch.delayed.callbackId,
        triggerAge: Math.round(state.char.age || 0) + Math.max(1, Number(ch.delayed.years) || 1),
        originId: def.id,
        originSummary: ch.delayed.summary || def.title
      });
    }
  }

  const age = Math.round(state.char?.age || 0);
  addLog(state, `Usia ${age} th: [Situasi Lapangan · ${def.title}] ${resolvedStory}`, { tone: (resolvedEffects?.addSp || (resolvedEffects?.integritas || 0) < -5) ? 'warn' : 'good' });
  return {
    ok: true,
    story: resolvedStory,
    effects: resolvedEffects,
    outcomeIndex,
    outcomeCount: Array.isArray(ch.outcomes) && ch.outcomes.length ? ch.outcomes.length : 1,
    scheduledDelayed: Boolean(ch.delayed),
    resultCard: {
      title: def.title,
      body: resolvedStory,
      barLabel: 'Capaian Kerja',
      barValue: c.capaian
    }
  };
}

export function rollWorkChallenge(state, { force = false } = {}) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.jobId) return null;
  if (c.pendingChallenge && !c.pendingChallenge.done && !force) return c.pendingChallenge;
  const rng = getRng(state);
  if (!force && (c.years < 1 || !rng.chance(0.45))) return null;

  const secKey = resolveWorkSectorKey(c);
  const pool = WORK_CHALLENGES[secKey] || WORK_CHALLENGES.korporat;
  const picked = rng.pick(pool);
  if (!picked) return null;

  c.pendingChallenge = {
    challengeId: picked.id,
    title: picked.title,
    summary: picked.summary,
    stageIdx: 0,
    score: 0,
    maxScore: 9,
    history: [],
    done: false,
    grade: null
  };
  return c.pendingChallenge;
}

export function getActiveChallengeView(state) {
  const c = ensureWorkProgressionState(state);
  if (!c || !c.pendingChallenge) return null;
  const chState = c.pendingChallenge;
  let def = null;
  for (const list of Object.values(WORK_CHALLENGES)) {
    const f = list.find((x) => x.id === chState.challengeId);
    if (f) { def = f; break; }
  }
  if (!def) return null;
  const stage = def.stages[chState.stageIdx] || null;
  return { ...chState, def, currentStage: stage };
}

export function advanceWorkChallengeStage(state, choiceIdx) {
  const c = ensureWorkProgressionState(state);
  const view = getActiveChallengeView(state);
  if (!view || view.done || !view.currentStage) {
    return { ok: false, msg: 'Tidak ada tahap Tantangan Utama yang aktif.' };
  }
  const chState = c.pendingChallenge;
  const picked = view.currentStage.choices[Number(choiceIdx)] || view.currentStage.choices[0];
  chState.score = clamp(chState.score + (Number(picked.score) || 0), 0, 9);
  chState.history.push({
    stepTitle: view.currentStage.stepTitle,
    chosen: picked.label,
    score: picked.score,
    feedback: picked.feedback
  });
  chState.stageIdx += 1;

  if (chState.stageIdx < view.def.stages.length) {
    return {
      ok: true,
      done: false,
      feedback: picked.feedback,
      score: chState.score,
      nextStageIdx: chState.stageIdx
    };
  }

  // Tahap 3 selesai -> tentukan hasil TERHAMBAT (<4), TUNTAS (4-6), CEMERLANG (>=7)
  chState.done = true;
  const age = Math.round(state.char?.age || 0);
  let grade = 'TUNTAS';
  let summaryText = '';
  if (chState.score < 4) {
    grade = 'TERHAMBAT';
    syncWorkMetrics(state, { capaian: -8, pengaruh: -5, industryReputation: -3, stres: 8 });
    if (chState.score <= 2) {
      issueWorkWarning(state, 1, `Gagal menuntaskan Tantangan Utama: ${chState.title}`);
    }
    summaryText = `Skor ${chState.score}/9 (${grade}). Penanganan tantangan utama kurang meyakinkan sehingga capaian kerja terkoreksi.`;
  } else if (chState.score <= 6) {
    grade = 'TUNTAS';
    const bonus = Math.round((c.salary || 0) * 0.35);
    syncWorkMetrics(state, { capaian: 8, pengaruh: 5, industryReputation: 3, cash: bonus, kebahagiaan: 5 });
    summaryText = `Skor ${chState.score}/9 (${grade}). Tantangan utama selesai baik dan kamu menerima bonus ${rp(bonus)}.`;
  } else {
    grade = 'CEMERLANG';
    const bonus = Math.round((c.salary || 0) * 0.85);
    syncWorkMetrics(state, { capaian: 14, pengaruh: 9, industryReputation: 7, cash: bonus, meritToken: true, kebahagiaan: 10 });
    summaryText = `Skor ${chState.score}/9 (${grade})! Kinerja luar biasa memberimu bonus ${rp(bonus)}, lonjakan Portofolio Industri, serta Tanda Prestasi promosi.`;
  }

  chState.grade = grade;
  chState.summaryText = summaryText;
  addLog(state, `Usia ${age} th: [Tantangan Utama · ${chState.title}] ${summaryText}`, { tone: grade === 'TERHAMBAT' ? 'bad' : 'good' });
  return {
    ok: true,
    done: true,
    grade,
    score: chState.score,
    feedback: picked.feedback,
    summaryText
  };
}

export function clearCompletedChallenge(state) {
  const c = ensureWorkProgressionState(state);
  if (c && c.pendingChallenge?.done) c.pendingChallenge = null;
}

export function processWorkDelayedEffects(state) {
  if (!state || !Array.isArray(state.delayedQueue) || !state.delayedQueue.length) return [];
  const ageNow = Math.round(state.char?.age || 0);
  const triggered = [];
  const remaining = [];

  for (const item of state.delayedQueue) {
    if (item && item.kind === 'work_callback' && item.triggerAge <= ageNow) {
      const cb = WORK_DELAYED_CALLBACKS[item.callbackId];
      if (cb) {
        const fx = cb.effects || {};
        syncWorkMetrics(state, fx);
        if (fx.addSp && state.career?.jobId) {
          issueWorkWarning(state, fx.addSp, cb.title);
        }
        if (fx.triggerPoach && state.career?.jobId) {
          rollPoachOffer(state, { force: true });
        }
        pushWorkChatMessage(state, {
          sender: cb.sender,
          title: cb.title,
          text: cb.chatText,
          callbackId: cb.id
        });
        addLog(
          state,
          `Usia ${ageNow} th: [Dampak Lintas Tahun · ${cb.title}] ${cb.story}`,
          { tone: fx.addSp ? 'bad' : 'good', originSummary: item.originSummary }
        );
        triggered.push({ callbackId: cb.id, title: cb.title });
      }
    } else {
      remaining.push(item);
    }
  }

  state.delayedQueue = remaining;
  return triggered;
}

export function runAnnualWorkCycle(state) {
  const c = ensureWorkProgressionState(state);
  if (!c) return null;

  // 1. Jalankan efek tertunda lintas tahun lebih dulu (termasuk ChatAja)
  const delayedTriggered = processWorkDelayedEffects(state);

  if (!c.jobId || isInPrison(state)) {
    return { delayedTriggered, evaluated: false };
  }

  // 2. Terapkan ritme kerja tahunan + bonus bakat/skill yang relevan
  const mode = WORK_INTENSITY_MODES.find((m) => m.id === c.workIntensity) || WORK_INTENSITY_MODES[1];
  const tsAnnual = getCareerTalentAndSkillBonus(state, c);
  syncWorkMetrics(state, {
    capaian: mode.capaianDelta + (tsAnnual.annualPerfDelta || 0),
    pengaruh: mode.pengaruhDelta,
    stres: mode.stressDelta,
    kesehatan: mode.healthDelta
  });

  // 3. Evaluasi Tahunan
  const evalScore = Math.round(c.capaian * 0.65 + c.integritas * 0.2 + c.pengaruh * 0.15);
  const grade = ANNUAL_EVAL_GRADES.find((g) => evalScore >= g.min) || ANNUAL_EVAL_GRADES[ANNUAL_EVAL_GRADES.length - 1];
  const bonus = grade.bonusMonths > 0 ? Math.round((c.salary || 0) * grade.bonusMonths) : 0;
  if (bonus > 0) {
    addIncome(state, 'Gaji', `Bonus Evaluasi Tahunan (${grade.label})`, bonus);
  }
  syncWorkMetrics(state, {
    industryReputation: grade.repGain,
    meritToken: Boolean(grade.merit)
  });

  const age = Math.round(state.char?.age || 0);
  c.lastEvalSummary = {
    age,
    score: evalScore,
    gradeId: grade.id,
    label: grade.label,
    tone: grade.tone,
    bonus
  };

  addLog(
    state,
    `Usia ${age} th: Evaluasi Tahunan di ${c.company} mencatat predikat "${grade.label}" (skor ${evalScore}).${bonus > 0 ? ` Bonus kinerja cair ${rp(bonus)}.` : ''}`,
    { tone: grade.tone === 'neutral' ? 'neutral' : grade.tone }
  );

  if (grade.id === 'kritis') {
    const warn = issueWorkWarning(state, 1, 'Hasil Evaluasi Tahunan di bawah standar');
    if (warn.fired) {
      return { delayedTriggered, evaluated: true, fired: true, grade };
    }
  } else if (grade.id === 'istimewa' && c.spCount > 0) {
    c.spCount = Math.max(0, c.spCount - 1);
    c.spKantor = c.spCount;
    addLog(state, `Usia ${age} th: kinerja istimewa menghapus satu catatan surat teguran lamaku.`, { tone: 'good' });
  }

  // 4. Reset kuota tahunan & gulir agenda baru
  c.actionQuota = 2;
  c.compReviewUsed = false;
  c.promoUsed = false;
  c.yearsAtLevel = c.yearsInLevel;
  c.level = (c.levelIndex || 0) + 1;

  rollWorkSituation(state, { force: true });
  if (!c.pendingChallenge || c.pendingChallenge.done) {
    c.pendingChallenge = null;
    rollWorkChallenge(state);
  }
  if (!c.poachOffer) {
    rollPoachOffer(state);
  }

  return { delayedTriggered, evaluated: true, grade, evalScore, bonus };
}

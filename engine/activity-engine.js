import { CITIES, RELIGIONS, eraCost, getEraInfo, rp } from '../data/eras.js?v=v45';
import { EMIGRATION_COUNTRIES, BOOK_CATALOG, ACTIVITIES_32 } from '../data/activities-data.js?v=v45';
import { LEGACY_PHONE_ALIASES } from '../data/assets-shop-data.js?v=v45';
import {
  getSkillLevel, JOGGING_PACES, JOGGING_DURATIONS, CFD_OPTIONS,
  MARTIAL_ARTS, getMartialBelt, INSTRUMENTS_24, GYM_TIERS,
  COOKING_LESSONS, MEDITATION_OPTIONS
} from '../data/skills-data.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import { addLog, setStage, pickVariedTemplate } from './journal.js?v=v45';
import {
  currentYear, getQuotaCount, bumpQuota, evaluateHealthcareAccess,
  requestBpjsOrSktm, applyStatDelta, getParents, getPartner,
  isInPrison, applyPrisonConsequences, hasIllness, addIllness, removeIllness, getIllnessNames, getNpcCallName,
  ensureLegalGrievances, getActiveLegalGrievances, addLegalGrievance
} from './rules.js?v=v45';
import { processPayment } from './funding.js?v=v45';
import { addIncome, spendLiquidMoney } from './finance-engine.js?v=v45';

export { addLegalGrievance, getActiveLegalGrievances };
import {
  relocateCharacterAbroad, returnCharacterToIndonesia, triggerBondBreachPenalty,
  isCharacterAbroad, isInAbroadCollege, startAusbildungGermany, startWhvAustralia,
  extendWhvAustralia, ensureAbroadEduFields
} from './abroad-engine.js?v=v45';
import { getAbroadEconomyProfile } from '../data/abroad-jobs-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import { markActivityDone, ensureLifestyleState } from './lifestyle-decay.js?v=v45';
import { createNpc } from './state.js?v=v45';
import { issueKtp, issueKia, activateIkd, rehabilitateSkck } from './license-engine.js?v=v45';
import {
  syncSocialMediaState, registerNpwpCoretax, switchBpjsSegment, resolveDtsenMisclassification
} from './wni-adult-engine.js?v=v45';
import { ensureWeeklySchedule } from './schedule-engine.js?v=v45';
import { cleanseHauntedProperty, filmHauntedContent } from './assets-shop-engine.js?v=v45';
import {
  ensureUnderworldState, ensureKeratonState,
  FAME_ACTIONS, FAME_MAX_ACTS_PER_YEAR, FAME_TIERS,
  isFameUnlocked, ensureFameState, getFameActionCost, runFameAction,
  getTotalSocialFollowers, getFameTier
} from './underworld-engine.js?v=v45';

export {
  FAME_ACTIONS, FAME_MAX_ACTS_PER_YEAR, FAME_TIERS,
  isFameUnlocked, ensureFameState, getFameActionCost, runFameAction,
  getTotalSocialFollowers, getFameTier
};


function ensureSkills(state) {
  if (!state.char.skills) {
    state.char.skills = { jogging: 0, gym: 0, meditation: 0, gardening: 0, martial: {}, instruments: {}, cooking: {} };
  }
  const sk = state.char.skills;
  if (!sk.martial) sk.martial = {};
  if (!sk.instruments) sk.instruments = {};
  if (!sk.cooking) sk.cooking = {};
  return sk;
}

function scaledActCost(state, baseRp) {
  const base = eraCost(baseRp, currentYear(state));
  if (!base || base <= 0) return 0;
  if (!isCharacterAbroad(state)) return base;
  const mult = Math.max(0.45, Number(getAbroadEconomyProfile(state.char.country)?.livingCostMult) || 1.6);
  return Math.round(base * mult);
}

function boostSocialCompanion(state, delta, rng, opts = {}) {
  if (isInPrison(state) || !Array.isArray(state.npcs)) return '';
  const livingPartner = getPartner(state);
  const friends = state.npcs.filter((n) => n && n.alive && n.group === 'friends');
  const parents = getParents(state);
  let target = null;
  if (livingPartner && opts.preferPartner !== false) {
    target = livingPartner;
  } else if (friends.length && (opts.preferFriend || (state.char?.age || 0) >= 12)) {
    target = rng.pick(friends);
  } else if (parents.length) {
    target = rng.pick(parents);
  }
  if (!target) return '';
  const d = target.group === 'partner' ? delta : Math.max(2, delta - 1);
  target.closeness = clamp((target.closeness ?? 50) + d);
  const callName = getNpcCallName(state, target) || target.name;
  return ` bersama ${callName} (kedekatan +${d})`;
}

export function getActivitySubOptions(state, actId) {
  ensureLifestyleState(state);
  const age = state.char.age;
  const year = currentYear(state);
  const era = getEraInfo(year);
  const bpjsMap = {
    ppu: 'Aktif (PPU Askes)', mandiri_aktif: 'Aktif (Mandiri)',
    pbi_aktif: 'Aktif (PBI SKTM)', menunggak: 'Menunggak', tidak_punya: 'Tidak Punya',
    nonaktif_ln: 'Nonaktif (Di Luar Negeri)'
  };
  const abroadNow = isCharacterAbroad(state);
  const imprisonedNow = isInPrison(state);
  const hasBpjs = !abroadNow && ((era.bpjs && ['ppu', 'mandiri_aktif', 'pbi_aktif'].includes(state.char.bpjsStatus)) || (!era.bpjs && state.char.bpjsStatus === 'ppu'));

  switch (actId) {
    case 'doctor': {
      const needMed = state.char.illnesses.length > 0 || state.char.stats.kesehatan < 65;
      const needPsych = state.char.hidden.stres >= 40 || state.char.stats.kebahagiaan < 45;
      const docUsed = getQuotaCount(state.quotas?.act, 'doctor');
      const optikUsed = getQuotaCount(state.quotas?.act, 'doctor_optik');
      const optikLocked = age < 6 || optikUsed >= 1 || docUsed >= 2;
      const optikTag = age < 6
        ? 'Min 6 th'
        : optikUsed >= 1
          ? 'Sudah 1x/th'
          : docUsed >= 2
            ? 'Kuota 2/2'
            : rp(scaledActCost(state, 450000));
      const altLocked = docUsed >= 2;
      const altTag = altLocked
        ? 'Kuota 2/2'
        : (!needMed ? 'Sehat' : rp(scaledActCost(state, 120000)));
      const docOpts = [
        { id: 'mcu', label: 'Medical Check Up (Periksa Rutin)', tag: rp(scaledActCost(state, 350000)), cost: scaledActCost(state, 350000), isMedical: true },
        { id: 'puskesmas', label: abroadNow ? 'Klinik Umum Lokal' : 'Puskesmas Dokter Umum', tag: !needMed ? 'Sehat' : (abroadNow ? rp(scaledActCost(state, 160000)) : (bpjsMap[state.char.bpjsStatus] || 'Tidak Punya')), cost: hasBpjs ? 0 : scaledActCost(state, 160000), isMedical: true },
        { id: 'swasta', label: 'Dokter Spesialis dan RS Swasta', tag: !needMed ? 'Sehat' : rp(scaledActCost(state, 950000)), cost: scaledActCost(state, 950000), isMedical: true },
        { id: 'igd', label: 'Instalasi Gawat Darurat (IGD)', tag: state.char.stats.kesehatan < 35 || state.char.illnesses.length > 0 ? (hasBpjs ? 'BPJS' : rp(scaledActCost(state, 1400000))) : 'Darurat Saja', cost: hasBpjs ? 0 : scaledActCost(state, 1400000), isMedical: true },
        { id: 'optik', label: 'Dokter Mata dan Optik', tag: optikTag, cost: scaledActCost(state, 450000), locked: optikLocked },
        { id: 'psikolog', label: 'Psikolog Psikiater', tag: age < 13 ? 'Min 13 th' : !needPsych ? 'Mental Stabil' : rp(scaledActCost(state, 400000)), cost: scaledActCost(state, 400000), locked: age < 13 },
        { id: 'donor_pmi', label: abroadNow ? 'Donor Darah Palang Merah' : 'Donor Darah PMI', tag: age < 17 || age > 60 ? '17–60 th' : 'Gratis', cost: 0, locked: age < 17 || age > 60 },
        { id: 'alternatif', label: 'Pengobatan Alternatif Urut', tag: altTag, cost: scaledActCost(state, 120000), locked: altLocked },
        { id: 'dukun', label: 'Orang Pintar Dukun', tag: age < 18 ? 'Min 18 th' : !needMed ? 'Sehat' : rp(scaledActCost(state, 600000)), cost: scaledActCost(state, 600000), locked: age < 18 },
        { id: 'urus_bpjs', label: age < 17 ? 'Minta Ortu Urus BPJS' : 'Aktifkan BPJS Mandiri', tag: abroadNow ? 'Di Luar Negeri' : (bpjsMap[state.char.bpjsStatus] || 'Tidak Punya'), cost: 0, locked: abroadNow },
        ...(!abroadNow && (state.char.dtsen?.misclassified || state.char.dtsen?.disputePending) ? [
          { id: 'sanggah_dtsen', label: 'Sanggah Desil DTSEN di Kelurahan', tag: `Desil ${state.char.dtsen?.desil || 6}`, cost: 0 }
        ] : []),
        ...(!abroadNow && age >= 17 && ['mandiri_aktif', 'pbi_aktif'].includes(state.char.bpjsStatus) ? [
          { id: 'ganti_kelas_bpjs', label: 'Ubah Kelas Segmen BPJS', tag: state.char.bpjsTier || 'Aktif', cost: 0 }
        ] : [])
      ];
      return imprisonedNow ? docOpts.filter((o) => ['mcu', 'puskesmas', 'swasta', 'igd'].includes(o.id)) : docOpts;
    }
    case 'fertility': {
      const isMenopause = state.char.gender === 'P' && age >= 48;
      const menoReason = 'Masa subur telah berakhir (menopause)';
      return [
        { id: 'toggle_kb', label: state.char.birthControl ? 'Hentikan Program KB' : 'Gunakan Kontrasepsi KB', tag: isMenopause ? 'Menopause (48+ th)' : (state.char.birthControl ? 'Aktif' : 'Nonaktif'), cost: 0, locked: isMenopause, lockReason: isMenopause ? menoReason : null },
        { id: 'ivf', label: 'Program Hamil IVF', tag: isMenopause ? 'Menopause (48+ th)' : (age < 20 ? 'Min 20 th' : rp(scaledActCost(state, 65000000))), cost: scaledActCost(state, 65000000), locked: isMenopause || age < 20, lockReason: isMenopause ? menoReason : null },
        { id: 'steril', label: 'Sterilisasi KB Permanen', tag: isMenopause ? 'Menopause (48+ th)' : (age < 25 ? 'Min 25 th' : rp(scaledActCost(state, 4500000))), cost: scaledActCost(state, 4500000), locked: isMenopause || age < 25, lockReason: isMenopause ? menoReason : null }
      ];
    }
    case 'rehab': {
      const hasAddiction = Array.isArray(state.char.addictions) && state.char.addictions.length > 0;
      return [
        { id: 'konseling', label: 'Konseling Mental & Lepas Kecanduan', tag: rp(scaledActCost(state, 350000)), cost: scaledActCost(state, 350000), locked: false },
        {
          id: 'bnn',
          label: abroadNow ? 'Klinik Rehabilitasi Medis' : 'Rehabilitasi Medis BNN',
          tag: !hasAddiction ? 'Tidak ada kecanduan aktif' : 'Gratis',
          cost: 0,
          locked: !hasAddiction
        },
        {
          id: 'pesantren_rehab',
          label: abroadNow ? 'Pusat Pemulihan & Terapi' : 'Panti / Pesantren Rehabilitasi',
          tag: !hasAddiction ? 'Tidak ada kecanduan aktif' : rp(scaledActCost(state, 3200000)),
          cost: scaledActCost(state, 3200000),
          locked: !hasAddiction
        }
      ];
    }
    case 'identity':
      return [
        { id: 'coming_out', label: 'Terbuka soal Orientasi Seksual', tag: state.char.outStatus, cost: 0, locked: age < 13 },
        { id: 'gender_expr', label: 'Sesuaikan Ekspresi Gender', tag: state.char.genderIdentity, cost: 0, locked: age < 12 },
        { id: 'ganti_nama', label: 'Ganti Nama Resmi', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 2500000)), cost: 0, directModal: true, locked: age < 18 }
      ];
    case 'pray': {
      const hauntedProps = (state.finance?.properties || []).filter((p) => p && p.haunted);
      const prayOpts = [
        { id: 'ibadah_harian', label: 'Ibadah dan Doa Pribadi', tag: `Iman ${state.char.hidden.keimanan}%`, cost: 0 },
        { id: 'rumah_ibadah', label: 'Ke Rumah Ibadah', tag: state.char.religion, cost: 0 },
        { id: 'sedekah', label: 'Sedekah dan Zakat', tag: age < 15 ? 'Min 15 th' : rp(scaledActCost(state, 200000)), cost: scaledActCost(state, 200000), locked: age < 15 },
        { id: 'ziarah', label: 'Wisata Religi dan Ziarah', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 28000000)), cost: scaledActCost(state, 28000000), locked: age < 18 },
        { id: 'pindah_agama', label: 'Pindah Agama Resmi', tag: age < 17 ? 'Min 17 th' : state.char.religion, cost: 0, directModal: true, locked: age < 17 },
        ...(hauntedProps.length > 0 ? [
          { id: 'ruwatan_angker', label: `Mistis: Panggil Ustadz / Pemuka Agama (${hauntedProps[0].name})`, tag: rp(scaledActCost(state, 2500000)), cost: 0 },
          { id: 'paranormal_angker', label: `Mistis: Panggil Orang Pintar (${hauntedProps[0].name})`, tag: rp(scaledActCost(state, 4500000)), cost: 0 },
          { id: 'uji_nyali_angker', label: `Mistis: Konten Uji Nyali TikTok / IG (${hauntedProps[0].name})`, tag: 'Viral & Endorse', cost: 0 }
        ] : [])
      ];
      return imprisonedNow ? prayOpts.filter((o) => o.id === 'ibadah_harian') : prayOpts;
    }
    case 'accessories':
      return [{ id: 'open_studio', label: 'Studio Aksesoris Avatar', tag: 'Kustomisasi', cost: 0, directModal: true }];
    case 'mind_body': {
      const ownedCount = (state.char.ownedBooks || []).length;
      const sk = ensureSkills(state);
      const gardLv = getSkillLevel(sk.gardening).short;
      const mbOpts = [
        { id: 'bookstore', label: 'Toko Buku Koleksi', tag: `Koleksi ${ownedCount} dari ${BOOK_CATALOG.length}`, cost: 0, directModal: true },
        { id: 'perpus', label: 'Perpustakaan Gratis', tag: 'Gratis', cost: 0, directModal: true },
        { id: 'memory_game', label: 'Tes Daya Ingat', tag: 'Gratis', cost: 0, directModal: true },
        { id: 'berkebun', label: 'Berkebun Tanaman Hias', tag: age < 12 ? 'Min 12 th' : `${gardLv}`, cost: 0, locked: age < 12 },
        { id: 'diet', label: 'Pola Makan Seimbang', tag: age < 16 ? 'Min 16 th' : rp(scaledActCost(state, 400000)), cost: scaledActCost(state, 400000), locked: age < 16 }
      ];
      return imprisonedNow ? mbOpts.filter((o) => ['perpus', 'memory_game'].includes(o.id)) : mbOpts;
    }
    case 'jogging': {
      const sk = ensureSkills(state);
      return [
        { id: 'open_jogging', label: 'Atur Pace Jogging', tag: getSkillLevel(sk.jogging).short, cost: 0, directModal: true }
      ];
    }
    case 'cfd': {
      const abroadCfdLabels = {
        cfd_olahraga: 'Lari Pagi / Taman Kota',
        cfd_main: 'Jalan Santai di Taman Kota',
        cfd_ngemil: 'Jajan Kuliner Taman Kota'
      };
      return CFD_OPTIONS.map((c) => {
        const sc = c.cost > 0 ? scaledActCost(state, c.cost) : 0;
        return {
          id: c.id,
          label: abroadNow ? (abroadCfdLabels[c.id] || c.label) : c.label,
          ico: c.ico,
          tag: sc > 0 ? rp(sc) : 'Gratis',
          cost: sc
        };
      });
    }
    case 'gym': {
      const sk = ensureSkills(state);
      const gymLv = getSkillLevel(sk.gym).short;
      return GYM_TIERS.map((g) => {
        const c = g.cost > 0 ? scaledActCost(state, g.cost) : 0;
        return {
          id: g.id,
          label: `${g.ico} ${g.name}`,
          tag: c > 0 ? `${rp(c)} · ${gymLv}` : `Gratis · ${gymLv}`,
          cost: c
        };
      });
    }
    case 'meditation': {
      const sk = ensureSkills(state);
      const medLv = getSkillLevel(sk.meditation).short;
      return MEDITATION_OPTIONS.map((m) => {
        const c = m.cost > 0 ? scaledActCost(state, m.cost) : 0;
        const locked = Boolean(m.minAge && age < m.minAge);
        return {
          id: m.id,
          label: `${m.ico} ${m.name}`,
          tag: locked ? `Min ${m.minAge} th` : c > 0 ? `${rp(c)} · ${medLv}` : `Gratis · ${medLv}`,
          cost: c,
          locked
        };
      });
    }
    case 'salon':
      return [
        { id: 'pangkas', label: 'Pangkas Rambut Barbershop', tag: rp(scaledActCost(state, 45000)), cost: scaledActCost(state, 45000) },
        { id: 'creambath', label: 'Creambath dan Kuku', tag: age < 14 ? 'Min 14 th' : rp(scaledActCost(state, 180000)), cost: scaledActCost(state, 180000), locked: age < 14 },
        { id: 'cat_rambut', label: 'Cat Rambut Berwarna', tag: age < 15 ? 'Min 15 th' : rp(scaledActCost(state, 250000)), cost: scaledActCost(state, 250000), locked: age < 15 },
        { id: 'pijat_spa', label: 'Pijat Refleksi Spa', tag: age < 16 ? 'Min 16 th' : rp(scaledActCost(state, 220000)), cost: scaledActCost(state, 220000), locked: age < 16 }
      ];
    case 'plastic_surgery':
      return [
        { id: 'skincare_klinik', label: 'Laser Klinik Kecantikan', tag: rp(scaledActCost(state, 4500000)), cost: scaledActCost(state, 4500000), locked: false },
        { id: 'bedah_plastik', label: 'Bedah Plastik Estetika', tag: age < 21 ? 'Min 21 th' : rp(scaledActCost(state, 45000000)), cost: scaledActCost(state, 45000000), locked: age < 21 }
      ];
    case 'love':
      return [
        { id: 'cari_pacar', label: age < 18 ? 'Cari Pacar Sebaya' : 'Cari Pasangan Sekitar', tag: age < 18 ? 'Sekolah' : 'Gratis', cost: 0 },
        { id: 'taaruf', label: "Ta'aruf Keluarga", tag: age < 19 ? 'Min 19 th' : 'Keluarga', cost: 0, locked: age < 19 },
        { id: 'dating_app', label: 'Aplikasi Kencan Daring (JodohIn)', tag: age < 18 ? 'Min 18 th' : 'Swipe Match', cost: 0, directModal: age >= 18, locked: age < 18 },
        { id: 'hookup', label: 'Hubungan Singkat', tag: age < 18 ? 'Min 18 th' : 'Risiko', cost: 0, locked: age < 18 }
      ];
    case 'adoption':
      return [
        {
          id: 'adopsi_kerabat',
          label: abroadNow ? 'Adopsi Lintas Negara (Keluarga Tanah Air)' : 'Angkat Anak Kerabat',
          tag: rp(scaledActCost(state, abroadNow ? 5500000 : 2500000)),
          cost: scaledActCost(state, abroadNow ? 5500000 : 2500000)
        },
        { id: 'adopsi_resmi', label: abroadNow ? 'Adopsi Lembaga Resmi' : 'Adopsi Resmi Dinas Sosial', tag: age < 30 ? 'Min 30 th' : rp(scaledActCost(state, 12000000)), cost: scaledActCost(state, 12000000), locked: age < 30 }
      ];
    case 'social_media':
      return [
        { id: 'open_hp_medsos', label: 'Akses Media Sosial lewat Menu HP', tag: 'Khusus HP', cost: 0, locked: true }
      ];
    case 'fame':
      return [
        { id: 'iklan_ba', label: 'Bintang Iklan Brand', tag: 'Bayaran Tinggi', cost: 0 },
        { id: 'talkshow', label: 'Bintang Tamu Podcast', tag: 'Popularitas+', cost: 0 },
        { id: 'tulis_buku', label: 'Tulis Buku Memoar', tag: 'Royalti', cost: 0 }
      ];
    case 'royalty':
      return [
        { id: 'kirab', label: 'Ikut Kirab Budaya', tag: 'Reputasi+', cost: 0 },
        { id: 'lepas_gelar', label: 'Lepas Gelar Adat', tag: age < 18 ? 'Min 18 th' : 'Permanen', cost: 0, locked: age < 18 }
      ];
    case 'movie':
      return [
        { id: 'film_keluarga', label: abroadNow ? 'Nonton Film Keluarga' : 'Nonton Film Keluarga XXI', tag: rp(scaledActCost(state, 55000)), cost: scaledActCost(state, 55000) },
        { id: 'film_horor', label: 'Nonton Film Horor', tag: age < 17 ? 'Min 17 th' : rp(scaledActCost(state, 65000)), cost: scaledActCost(state, 65000), locked: age < 17 }
      ];
    case 'zoo':
      return [
        { id: 'ragunan', label: abroadNow ? 'Wisata Kebun Binatang' : 'Kebun Binatang Safari', tag: rp(scaledActCost(state, 180000)), cost: scaledActCost(state, 180000) }
      ];
    case 'nightlife':
      return [
        { id: 'warkop', label: abroadNow ? 'Nongkrong Kafe Malam' : 'Nongkrong di Warkop', tag: rp(scaledActCost(state, 45000)), cost: scaledActCost(state, 45000) },
        { id: 'merokok', label: 'Merokok di Tongkrongan', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 35000)), cost: scaledActCost(state, 35000), locked: age < 18 },
        { id: 'karaoke', label: 'Karaoke dan Musik', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 250000)), cost: scaledActCost(state, 250000), locked: age < 18 },
        { id: 'klub_malam', label: 'Klub Malam Diskotek', tag: age < 21 ? 'Min 21 th' : rp(scaledActCost(state, 1200000)), cost: scaledActCost(state, 1200000), locked: age < 21 }
      ];
    case 'vacation':
      return [
        { id: 'libur_domestik', label: abroadNow ? 'Liburan Lokal' : 'Liburan Domestik', tag: rp(scaledActCost(state, 4500000)), cost: scaledActCost(state, 4500000) },
        { id: 'libur_ln', label: 'Liburan Luar Negeri', tag: !state.char.licenses.paspor ? 'Butuh Paspor' : rp(scaledActCost(state, 19000000)), cost: scaledActCost(state, 19000000), locked: age < 18 || !state.char.licenses.paspor }
      ];
    case 'pets':
      return [
        { id: 'adopsi_kucing', label: 'Adopsi Kucing Kampung', tag: 'Gratis', cost: 0 },
        { id: 'beli_burung', label: 'Beli Burung Kicau', tag: rp(scaledActCost(state, 650000)), cost: scaledActCost(state, 650000) },
        { id: 'beli_ras', label: 'Beli Kucing Ras', tag: age < 15 ? 'Min 15 th' : rp(scaledActCost(state, 2800000)), cost: scaledActCost(state, 2800000), locked: age < 15 }
      ];
    case 'race':
      return [
        { id: 'balap_liar', label: 'Balap Liar Jalanan', tag: 'Risiko Tinggi', cost: 0 },
        { id: 'sirkuit_resmi', label: abroadNow ? 'Track Day Sirkuit' : 'Track Day Sentul', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 2500000)), cost: scaledActCost(state, 2500000), locked: age < 18 }
      ];
    case 'shopping':
      return [
        { id: 'beli_baju', label: 'Belanja Pakaian Baru', tag: rp(scaledActCost(state, 280000)), cost: scaledActCost(state, 280000) },
        { id: 'beli_buku_toko', label: 'Beli Buku Bacaan', tag: rp(scaledActCost(state, 95000)), cost: scaledActCost(state, 95000) },
        { id: 'beli_hobi', label: 'Beli Perlengkapan Hobi', tag: rp(scaledActCost(state, 450000)), cost: scaledActCost(state, 450000) },
        { id: 'beli_gawai', label: 'Beli Smartphone Baru', tag: age < 10 ? 'Min 10 th' : rp(scaledActCost(state, 3200000)), cost: scaledActCost(state, 3200000), locked: age < 10 }
      ];
    case 'licences': {
      const lic = state.char.licenses || {};
      const ownedSimsCount = Object.keys(lic.sims || {}).length;
      const ktpLabel = 'e-KTP';
      const pasporLocked = Boolean(lic.paspor) || age < 17 || !lic.ktp;
      const pasporTag = lic.paspor
        ? 'Sudah Punya'
        : age < 17 || !lic.ktp
          ? `17+ dan ${ktpLabel}`
          : rp(eraCost(650000, year));
      const ikdLocked = !lic.ktp || (lic.ikd && !lic.ikdNeedsReverify);
      const ikdTag = !lic.ktp
        ? (abroadNow ? 'Khusus RI / KBRI' : `Wajib ${ktpLabel}`)
        : lic.ikdNeedsReverify
          ? 'Perlu Scan Ulang'
          : lic.ikd
            ? 'Aktif'
            : (abroadNow ? 'Khusus RI / KBRI' : 'Gratis');
      const npwpLocked = !lic.ktp || Boolean(lic.npwp);
      const npwpTag = lic.npwp
        ? 'NIK=NPWP'
        : (abroadNow ? 'Khusus RI / KBRI' : (!lic.ktp ? `Wajib ${ktpLabel}` : 'Gratis'));
      const kiaTag = age >= 17
        ? 'Khusus <17 th'
        : (lic.kia ? 'Sudah Punya' : (abroadNow ? 'Khusus RI / KBRI' : 'Gratis'));
      const ktpTag = lic.ktp
        ? 'Sudah Punya'
        : (abroadNow ? 'Khusus RI / KBRI' : 'Wajib 17+');
      const simTag = abroadNow
        ? (ownedSimsCount > 0 ? `${ownedSimsCount}/11 · Khusus RI / KBRI` : 'Khusus RI / KBRI')
        : `${ownedSimsCount} dari 11 Dimiliki`;
      return [
        { id: 'kia', label: 'Buat KIA Anak', tag: kiaTag, cost: 0, locked: age >= 17 || Boolean(lic.kia) },
        { id: 'ktp', label: 'Buat KTP Elektronik', tag: ktpTag, cost: 0, locked: Boolean(lic.ktp) || age < 17 },
        { id: 'ikd', label: lic.ikdNeedsReverify ? 'Verifikasi Ulang IKD' : 'Aktivasi IKD Digital', tag: ikdTag, cost: 0, locked: ikdLocked },
        { id: 'npwp', label: 'Aktivasi NPWP Coretax', tag: npwpTag, cost: 0, locked: npwpLocked },
        { id: 'open_sim_hub', label: 'Kelola SIM (11 Golongan)', tag: simTag, cost: 0, directModal: true, locked: age < 17 },
        { id: 'paspor', label: 'Buat Paspor Imigrasi', tag: pasporTag, cost: eraCost(650000, year), locked: pasporLocked },
        ...(state.char.skckClean === false ? [
          {
            id: 'rehabilitate_skck',
            label: 'Ajukan Pemulihan SKCK',
            tag: !lic.ktp ? `Wajib ${ktpLabel}` : 'Syarat 10+ th Bersih',
            cost: 0,
            locked: !lic.ktp || isInPrison(state)
          }
        ] : [])
      ];
    }
    case 'lawsuit': {
      const activeGrievances = getActiveLegalGrievances(state);
      if (activeGrievances.length === 0) {
        return [
          {
            id: 'gugat_lbh',
            label: abroadNow ? 'Gugat via Bantuan Hukum Publik' : 'Gugat via LBH (Gratis)',
            tag: 'Tidak ada kasus/sengketa hukum aktif untuk digugat.',
            cost: 0,
            locked: true
          },
          {
            id: 'gugat_kondang',
            label: 'Gugat via Pengacara Kondang',
            tag: 'Tidak ada kasus/sengketa hukum aktif untuk digugat.',
            cost: 0,
            locked: true
          }
        ];
      }
      const list = [];
      for (const g of activeGrievances) {
        const kondangFee = Math.min(
          scaledActCost(state, 25000000),
          Math.max(scaledActCost(state, 2500000), Math.round((g.maxPayout || eraCost(20000000, year)) * 0.25))
        );
        list.push({
          id: `gugat_lbh:${g.id}`,
          lawyerType: 'lbh',
          grievanceId: g.id,
          label: `${g.title} vs ${g.defendant} (${abroadNow ? 'Bantuan Hukum Publik' : 'LBH Gratis'})`,
          tag: `Gratis · Maks ${rp(g.maxPayout)}`,
          cost: 0,
          lawyerFee: 0,
          locked: false
        });
        list.push({
          id: `gugat_kondang:${g.id}`,
          lawyerType: 'kondang',
          grievanceId: g.id,
          label: `${g.title} vs ${g.defendant} (Pengacara Kondang)`,
          tag: `${rp(kondangFee)} · Maks ${rp(g.maxPayout)}`,
          cost: 0,
          lawyerFee: kondangFee,
          locked: false
        });
      }
      return list;
    }
    case 'will':
      return [
        { id: 'bagi_rata', label: 'Bagi Rata Keluarga', tag: state.char.willType === 'bagi_rata' ? 'Aktif' : 'Pilih', cost: 0 },
        { id: 'faraid', label: 'Hukum Waris Agama', tag: state.char.willType === 'faraid' ? 'Aktif' : 'Pilih', cost: 0 },
        { id: 'satu_ahli', label: 'Hibah Anak Tertua', tag: state.char.willType === 'satu_ahli' ? 'Aktif' : 'Pilih', cost: 0 },
        { id: 'wakaf', label: 'Wakaf Panti Asuhan', tag: state.char.willType === 'wakaf' ? 'Aktif' : 'Pilih', cost: 0 }
      ];
    case 'emigrate': {
      ensureAbroadEduFields(state);
      const curVisa = state.char.visa || {};
      const maxPtHrs = curVisa.maxPartTimeHours || getCountryRule(state.char.country)?.maxPartTimeHours || 20;
      const ptBaseEarn = eraCost(Math.round(2500000 * (maxPtHrs / 20)), year);
      const overEarn = eraCost(Math.round(4100000 * (maxPtHrs / 20)), year);
      const canPartTime = isInAbroadCollege(state) || ['post_study_open', 'post_study_limited', 'grace_period', 'student'].includes(curVisa.category) || state.char.visaStatus === 'post_study';
      const inPrison = isInPrison(state);
      const langDe = Number(state.char.languages?.jerman_arab || 0);
      const langEn = Number(state.char.languages?.inggris || 0);
      const ausCost = eraCost(32000000, year);
      const whvCost = eraCost(42000000, year);

      return [
        ...(isCharacterAbroad(state) ? [
          { id: 'abroad_ppi', label: `Komunitas PPI ${state.char.country}`, tag: 'Obati Homesick', cost: 0, section: 'abroad_now' },
          ...(canPartTime ? [
            { id: 'abroad_parttime_visa', label: `Part-Time Legal (≤${maxPtHrs} jam)`, tag: `+${rp(ptBaseEarn)}`, cost: 0, section: 'abroad_now' },
            { id: 'abroad_parttime_overtime', label: 'Lembur Batas Visa', tag: `+${rp(overEarn)} · Risiko`, cost: 0, section: 'abroad_now' }
          ] : []),
          ...(curVisa.category === 'whv' && !curVisa.whvExtended ? [
            { id: 'extend_whv_au', label: 'Perpanjang WHV 462', tag: state.career?.abroadGroup === 'layanan' ? 'Siap Ajukan' : 'Kerja Layanan', cost: 0, section: 'abroad_now' }
          ] : []),
          ...(isInAbroadCollege(state) ? [
            { id: 'abroad_internship', label: 'Magang Riset Internasional', tag: 'Cerdas dan Karier', cost: 0, section: 'abroad_now' }
          ] : [])
        ] : []),
        // Program Khusus Luar Negeri (Ausbildung Jerman & WHV 462 Australia)
        {
          id: 'prog_ausbildung_de',
          label: 'Ausbildung Jerman',
          tag: inPrison ? 'Ditahan' : (langDe < 35 ? 'Jerman Arab ≥35' : rp(ausCost)),
          cost: 0,
          locked: inPrison || age < 17 || !state.char.skckClean,
          section: 'special',
          regionTab: 'eropa'
        },
        {
          id: 'prog_whv_au',
          label: 'WHV 462 Australia',
          tag: inPrison ? 'Ditahan' : ((age < 18 || age > 30) ? 'Usia 18–30' : (langEn < 35 ? 'Inggris ≥35' : rp(whvCost))),
          cost: 0,
          locked: inPrison || age < 18 || age > 30 || !state.char.skckClean,
          section: 'special',
          regionTab: 'amerika_oseania'
        },
        ...CITIES.filter((c) => c.id !== state.char.cityId).slice(0, 5).map((c) => ({
          id: `move_${c.id}`, label: abroadNow ? `Pulang ke ${c.name}` : `Merantau ke ${c.name}`, tag: rp(eraCost(1800000, year)), cost: eraCost(1800000, year), section: 'domestic'
        })),
        ...EMIGRATION_COUNTRIES.map((co) => ({
          id: `emi_${co.id}`,
          label: `Emigrasi ke ${co.name}`,
          tag: !state.char.licenses.paspor
            ? 'Butuh Paspor'
            : (co.taxRate === 0 ? `${rp(eraCost(co.cost, year))} · Pajak 0%` : rp(eraCost(co.cost, year))),
          cost: eraCost(co.cost, year),
          locked: age < 18 || !state.char.licenses.paspor,
          section: 'country',
          countryId: co.id,
          countryName: co.name,
          region: co.region,
          regionTab: co.regionTab,
          visaArchetype: co.visaArchetype,
          prAllowed: co.prAllowed,
          taxRate: co.taxRate,
          visaSummary: co.visaSummary
        }))
      ];
    }
    case 'gamble':
      return [
        { id: 'gaple', label: 'Judi Kartu Gaple', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 250000)), cost: scaledActCost(state, 250000), locked: age < 18 },
        { id: 'slot_judol', label: 'Slot Judi Online', tag: age < 18 ? 'Min 18 th' : 'Risiko Candu', cost: 0, directModal: true, locked: age < 18 },
        { id: 'kasino_ln', label: 'Kasino Legal LN', tag: age < 21 || !state.char.licenses.paspor ? '21+ dan Paspor' : rp(scaledActCost(state, 8000000)), cost: scaledActCost(state, 8000000), locked: age < 21 || !state.char.licenses.paspor }
      ];
    case 'animal_race':
      return [
        { id: 'lomba_kicau', label: abroadNow ? 'Kontes Hewan Peliharaan' : 'Kontes Burung Kicau', tag: rp(scaledActCost(state, 120000)), cost: scaledActCost(state, 120000) },
        { id: 'sabung_ayam', label: abroadNow ? 'Taruhan Balap Kuda / Derby' : 'Taruhan Sabung Ayam', tag: age < 17 ? 'Min 17 th' : rp(scaledActCost(state, 500000)), cost: scaledActCost(state, 500000), locked: age < 17 }
      ];
    case 'lottery':
      return [
        { id: 'undian_bank', label: 'Undian Tabungan Bank', tag: 'Legal', cost: 0 },
        { id: 'togel', label: abroadNow ? 'Lotere Nasional / Jackpot' : 'Pasang Togel Gelap', tag: age < 18 ? 'Min 18 th' : rp(scaledActCost(state, 100000)), cost: scaledActCost(state, 100000), locked: age < 18 }
      ];
    case 'sweepstakes':
      return [
        { id: 'doorprize', label: abroadNow ? 'Kupon Undian Acara' : 'Kupon Doorprize Acara', tag: rp(scaledActCost(state, 25000)), cost: scaledActCost(state, 25000) },
        { id: 'giveaway', label: 'Giveaway Media Sosial', tag: age < 15 ? 'Min 15 th' : 'Gratis', cost: 0, locked: age < 15 }
      ];
    case 'crime':
      return [
        { id: 'mengutil', label: 'Mengutil di Warung atau Minimarket', tag: '8+ th', cost: 0 },
        { id: 'copet', label: 'Mencopet di Pasar atau Terminal', tag: age < 13 ? 'Min 13 th' : '13+ th', cost: 0, locked: age < 13 },
        { id: 'curanmor', label: 'Curanmor (Curi Motor)', tag: age < 15 ? 'Min 15 th' : '15+ th', cost: 0, locked: age < 15 },
        { id: 'korupsi', label: 'Penggelapan Kas dan Korupsi', tag: age < 18 || !state.career.jobId ? '18+ & Kerja' : 'Berat', cost: 0, locked: age < 18 || !state.career.jobId }
      ];
    case 'time_machine':
      return [
        { id: 'tm_1', label: 'Mundur 1 Tahun', tag: state.meta.mode === 'santai' ? `Sisa ${state.meta.timeMachineLeft}` : 'Ironman', cost: 0, locked: state.meta.mode !== 'santai' || state.meta.timeMachineLeft <= 0 || state.snapshots.length < 1 },
        { id: 'tm_3', label: 'Mundur 3 Tahun', tag: state.meta.mode === 'santai' ? `Sisa ${state.meta.timeMachineLeft}` : 'Ironman', cost: 0, locked: state.meta.mode !== 'santai' || state.meta.timeMachineLeft <= 0 || state.snapshots.length < 3 }
      ];
    case 'surrender':
      return [{ id: 'confirm_surrender', label: 'Konfirmasi Akhiri Kehidupan Ini', tag: 'Permanen', cost: 0, directModal: true }];
    default:
      return [];
  }
}

export function runActivityOption(state, actId, optId, payment = {}) {
  if (!state?.char?.alive) {
    return { ok: false, msg: 'Karakter sudah wafat dan tidak dapat melakukan aktivitas.' };
  }
  ensureLifestyleState(state);
  const PRISON_ALLOWED_ACTIVITIES = new Set(['doctor', 'pray', 'mind_body', 'will', 'time_machine', 'surrender']);
  if (isInPrison(state) && !PRISON_ALLOWED_ACTIVITIES.has(actId)) {
    return { ok: false, msg: 'Aktivitas ini tidak tersedia selama menjalani masa tahanan di lapas.' };
  }
  if (isInPrison(state) && actId === 'doctor' && !['mcu', 'puskesmas', 'swasta', 'igd'].includes(optId)) {
    return { ok: false, msg: 'Layanan kesehatan ini tidak tersedia selama masa tahanan.' };
  }
  if (isInPrison(state) && actId === 'pray' && optId !== 'ibadah_harian') {
    return { ok: false, msg: 'Hanya ibadah dan doa pribadi yang tersedia selama masa tahanan.' };
  }
  if (isInPrison(state) && actId === 'mind_body' && !['perpus', 'memory_game'].includes(optId)) {
    return { ok: false, msg: 'Hanya perpustakaan dan tes daya ingat yang tersedia selama masa tahanan.' };
  }
  if (actId === 'social_media') {
    return { ok: false, msg: 'Semua media sosial (Twt, Instagram, TikTok) diakses langsung melalui Menu HP.' };
  }

  const rng = getRng(state);
  const year = currentYear(state);
  const era = getEraInfo(year);
  const opts = getActivitySubOptions(state, actId);
  let metaOpt = opts.find((o) => o.id === optId);
  if (!metaOpt && actId === 'emigrate' && optId.startsWith('emi_')) {
    const rAlias = getCountryRule(optId.replace('emi_', ''));
    if (rAlias) metaOpt = opts.find((o) => o.id === `emi_${rAlias.id}`);
  }
  if (!metaOpt && actId === 'emigrate' && optId.startsWith('move_')) {
    const targetCity = CITIES.find((c) => c.id === optId.replace('move_', ''));
    if (targetCity) {
      metaOpt = {
        id: optId,
        label: isCharacterAbroad(state) ? `Pulang ke ${targetCity.name}` : `Merantau ke ${targetCity.name}`,
        cost: eraCost(1800000, year)
      };
    }
  }
  if (!metaOpt && actId === 'mind_body' && optId.startsWith('book_')) {
    const bk = BOOK_CATALOG.find((b) => `book_${b.id}` === optId);
    if (bk) {
      metaOpt = { id: optId, label: bk.name, cost: scaledActCost(state, bk.cost || 0) };
    }
  }
  if (!metaOpt && actId === 'identity' && optId === 'pindah_agama') {
    metaOpt = { id: 'pindah_agama', label: 'Pindah Agama Resmi', tag: (state.char.age || 0) < 17 ? 'Min 17 th' : '', cost: 0, locked: (state.char.age || 0) < 17 };
  }
  if (!metaOpt && actId === 'lawsuit' && (optId === 'gugat_lbh' || optId === 'gugat_kondang')) {
    metaOpt = opts.find((o) => !o.locked && o.id.startsWith(`${optId}:`)) || opts.find((o) => o.id === optId);
  }
  if (!metaOpt) {
    return { ok: false, msg: 'Aktivitas atau pilihan tidak valid.' };
  }
  if (metaOpt.locked) {
    const reason = metaOpt.tag ? ` (${metaOpt.tag})` : '';
    return { ok: false, msg: `Pilihan "${metaOpt.label || optId}" masih terkunci${reason}.` };
  }

  // Special direct modal triggers (enforce underage gates before opening modal)
  if (actId === 'gamble' && optId === 'slot_judol' && state.char.age < 18) {
    return { ok: false, msg: 'Slot judi online hanya untuk usia 18 tahun ke atas.' };
  }
  if (actId === 'accessories' && optId === 'open_studio') return { ok: true, openModal: 'avatar_studio' };
  if (actId === 'mind_body' && optId === 'memory_game') return { ok: true, openModal: 'minigame_memory' };
  if (actId === 'mind_body' && optId === 'perpus') return { ok: true, openModal: 'library_picker' };
  if (actId === 'mind_body' && optId === 'bookstore') return { ok: true, openModal: 'bookstore_picker' };
  if (actId === 'jogging' && optId === 'open_jogging') return { ok: true, openModal: 'jogging_modal' };
  if (actId === 'licences' && optId === 'open_sim_hub') return { ok: true, openModal: 'sim_hub' };
  if (actId === 'gamble' && optId === 'slot_judol') return { ok: true, openModal: 'minigame_judol' };
  if ((actId === 'pray' || actId === 'identity') && optId === 'pindah_agama') return { ok: true, openModal: 'convert_religion' };
  if (actId === 'identity' && optId === 'ganti_nama') return { ok: true, openModal: 'change_name' };
  if (actId === 'love' && optId === 'dating_app') {
    if ((Number(state.char.age) || 0) < 18) {
      return { ok: false, msg: 'Interaksi romantis dewasa dan aplikasi kencan hanya tersedia untuk usia 18 tahun ke atas.' };
    }
    if (getPartner(state)) {
      return { ok: false, msg: 'Kamu sudah memiliki pasangan aktif.' };
    }
    return { ok: true, openModal: 'match_swipe_modal' };
  }
  if (actId === 'surrender' && optId === 'confirm_surrender') return { ok: true, openModal: 'confirm_surrender' };

  // Healthcare (BPJS / PBI / SKTM aware + KTP funding for non-covered!)
  if (actId === 'doctor') {
    setStage(state, 'puskesmas', 'doctor', 'Layanan Kesehatan');
    if (optId === 'urus_bpjs') {
      const r = requestBpjsOrSktm(state);
      if (r.ok) r.resultCard = { title: 'Kepesertaan Aktif!', body: r.msg, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan };
      return r;
    }
    if (optId === 'sanggah_dtsen') {
      const r = resolveDtsenMisclassification(state, 'sanggah');
      if (r.ok) r.resultCard = { title: 'Sanggahan Disetujui!', body: r.msg, barLabel: 'Stres', barValue: state.char.hidden.stres };
      return r;
    }
    if (optId === 'ganti_kelas_bpjs') {
      const curTier = state.char.bpjsTier || 'KRIS_B';
      const nextTier = curTier === 'KRIS_A' ? 'KRIS_B' : curTier === 'KRIS_B' ? 'KRIS_C' : 'KRIS_A';
      const r = switchBpjsSegment(state, 'mandiri_aktif', nextTier);
      if (r.ok) r.resultCard = { title: 'Kelas BPJS Diperbarui', body: r.msg || `Kepesertaan BPJS beralih ke ${nextTier}.`, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan };
      return r;
    }

    const hasIllnessIndication = state.char.illnesses.length > 0 || state.char.stats.kesehatan < 65;
    const hasMentalIndication = state.char.hidden.stres >= 40 || state.char.stats.kebahagiaan < 45;

    // Poin 7: Tidak bisa berobat jika tidak ada indikasi sakit!
    if (['puskesmas', 'swasta', 'alternatif', 'dukun'].includes(optId) && !hasIllnessIndication) {
      return {
        ok: false,
        msg: 'Kamu sedang sehat (Kesehatan ≥ 65% dan tidak ada penyakit aktif). Tidak ada indikasi sakit untuk berobat—gunakan Medical Check Up (MCU) jika ingin pemeriksaan rutin.'
      };
    }
    if (optId === 'igd' && state.char.stats.kesehatan >= 35 && state.char.illnesses.length === 0) {
      return {
        ok: false,
        msg: 'IGD khusus kondisi gawat darurat atau saat ada keluhan penyakit aktif. Saat ini kamu dalam kondisi sehat.'
      };
    }
    if (optId === 'psikolog' && !hasMentalIndication) {
      return {
        ok: false,
        msg: 'Kondisi mental dan stresmu saat ini stabil (Stres < 40%). Belum ada indikasi klinis untuk konsultasi.'
      };
    }

    if (optId === 'mcu') {
      if (getQuotaCount(state.quotas.act, 'mcu') >= 1) return { ok: false, msg: 'Medical Check Up cukup dilakukan 1x setahun.' };
      const mcuCost = scaledActCost(state, 350000);
      const payM = processPayment(state, mcuCost, payment.mode, payment.selfAmount, 'Medical Check Up', null, payment.paymentMethod || null);
      if (!payM.ok) return payM;
      bumpQuota(state.quotas.act, 'mcu');
      markActivityDone(state, 'healthCheck');
      applyStatDelta(state, { kesehatan: 3, stres: -3 });
      const statusTxt = state.char.illnesses.length ? `Terdeteksi keluhan aktif: ${getIllnessNames(state).join(', ')}.` : 'Seluruh indikator tekanan darah dan gula darahmu dalam batas normal.';
      addLog(state, pickVariedTemplate(state, 'self_care_mcu', { payLabel: payM.label, statusTxt }, rng), { tone: 'good' });
      return {
        ok: true,
        msg: 'MCU selesai.',
        resultCard: { title: 'Hasil Medical Check Up', body: `${statusTxt} (${payM.label})`, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan }
      };
    }

    const isSick = state.char.illnesses.length > 0 || state.char.stats.kesehatan < 35;
    if (optId === 'optik') {
      if (getQuotaCount(state.quotas.act, 'doctor_optik') >= 1) {
        return { ok: false, msg: 'Pemeriksaan mata & optik dibatasi maksimal 1x per tahun.' };
      }
      if (getQuotaCount(state.quotas.act, 'doctor') >= 2) {
        return { ok: false, msg: 'Kuota layanan kesehatan tahun ini sudah habis (2/2).' };
      }
    }
    if (optId === 'alternatif' && getQuotaCount(state.quotas.act, 'doctor') >= 2) {
      return { ok: false, msg: 'Kuota pengobatan alternatif tahun ini sudah habis (2/2).' };
    }
    if (!isSick && optId !== 'donor_pmi' && getQuotaCount(state.quotas.act, 'doctor') >= 2) {
      return { ok: false, msg: 'Sudah cukup berobat tahun ini (2/2).' };
    }

    if (optId === 'donor_pmi') {
      if (getQuotaCount(state.quotas.act, 'donor') >= 2) return { ok: false, msg: 'Maksimal donor darah 2x/tahun.' };
      if (state.char.stats.kesehatan < 55) return { ok: false, msg: 'Kesehatan minimal 55 untuk donor darah.' };
      bumpQuota(state.quotas.act, 'donor');
      markActivityDone(state, 'healthCheck');
      applyStatDelta(state, { kebahagiaan: 6, kesehatan: 2, repKampung: 6 });
      addLog(state, pickVariedTemplate(state, 'self_care_donor', {}, rng), { tone: 'good' });
      return { ok: true, msg: 'Donor darah berhasil!', resultCard: { title: 'Donor Darah PMI', body: 'Kamu mendonorkan darah di PMI dan menerima susu serta roti hangat.', barLabel: 'Reputasi Sosial', barValue: state.char.reputation.kampung } };
    }

    const baseCost = optId === 'swasta' ? 950000 : optId === 'igd' ? 1400000 : optId === 'optik' ? 450000 : optId === 'psikolog' ? 400000 : optId === 'alternatif' ? 120000 : optId === 'dukun' ? 600000 : 160000;
    const mode = optId === 'swasta' || optId === 'optik' || optId === 'psikolog' ? 'swasta' : optId === 'alternatif' ? 'alternatif' : optId === 'dukun' ? 'dukun' : 'puskesmas';

    let coveredLabel = '';
    const abroadNowHealth = isCharacterAbroad(state);
    const hasAbroadEmployerIns = abroadNowHealth && Boolean(state.career?.jobId && state.career?.isAbroadJob);
    const hasBpjsCov = !abroadNowHealth && mode === 'puskesmas' && ((era.bpjs && ['ppu', 'mandiri_aktif', 'pbi_aktif'].includes(state.char.bpjsStatus)) || (!era.bpjs && state.char.bpjsStatus === 'ppu'));
    if (hasBpjsCov) {
      coveredLabel = era.bpjs ? 'BPJS Aktif' : 'Askes Aktif';
    } else {
      let costNow = eraCost(baseCost, year);
      let insNote = '';
      if (abroadNowHealth) {
        const econ = getAbroadEconomyProfile(state.char.country);
        costNow = Math.round(costNow * (econ.livingCostMult || 1.8));
        if (hasAbroadEmployerIns) {
          costNow = Math.round(costNow * (1 - (econ.healthInsuranceDiscount || 0.78)));
          insNote = ' (Asuransi Kantor LN)';
        }
      }
      const pay = processPayment(state, costNow, payment.mode, payment.selfAmount, metaOpt.label, null, payment.paymentMethod || null);
      if (!pay.ok) {
        const bpjsNote = abroadNowHealth
          ? (hasAbroadEmployerIns ? 'Asuransi kantor LN tidak menutup sisa biaya. ' : `Tanpa asuransi kantor di ${state.char.country}. `)
          : (mode === 'puskesmas' ? (state.char.bpjsStatus === 'menunggak' ? 'BPJS menunggak. ' : 'Belum punya BPJS/SKTM aktif. ') : '');
        addLog(state, `Aku berniat berobat (${metaOpt.label}), tetapi gagal karena ${bpjsNote}${pay.msg.toLowerCase()}`, { tone: 'warn' });
        if (pay.parentRefusal) pay.parentRefusal.reason = bpjsNote + pay.parentRefusal.reason;
        return pay;
      }
      coveredLabel = `${pay.label}${insNote}`;
    }

    bumpQuota(state.quotas.act, 'doctor');
    markActivityDone(state, 'healthCheck');

    if (optId === 'optik') {
      bumpQuota(state.quotas.act, 'doctor_optik');
      state.char.avatar.glasses = true;
      if (state.char.avatarConfig?.v === 2 && state.char.avatarConfig.style) {
        if (!state.char.avatarConfig.style.eyewear || state.char.avatarConfig.style.eyewear === 'none') {
          state.char.avatarConfig.style.eyewear = 'kotak';
        }
      }
      applyStatDelta(state, { kecerdasan: 2, kesehatan: 3 });
      addLog(state, `Aku memeriksakan mata di optik (${coveredLabel}) dan memilih bingkai kacamata baru.`, { tone: 'good' });
      return { ok: true, msg: 'Kacamata terpasang!', resultCard: { title: 'Kacamata Baru', body: `Pemeriksaan mata selesai (${coveredLabel}) dan kacamata langsung terpasang di avatarmu.`, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    if (optId === 'psikolog') {
      applyStatDelta(state, { stres: -22, kebahagiaan: 10 });
      addLog(state, `Sesi konseling bersama psikolog (${coveredLabel}) membuat beban di dadaku terasa jauh lebih ringan.`, { tone: 'good' });
      return { ok: true, msg: 'Stres menurun drastis!', resultCard: { title: 'Pikiran Lebih Tenang', body: `Sesi konseling psikolog selesai (${coveredLabel}).`, barLabel: 'Efektivitas', barValue: rng.int(72, 95) } };
    }
    if (optId === 'dukun') {
      applyStatDelta(state, { keimanan: -14, repKeluarga: -6 });
      const okD = rng.chance(0.18);
      if (okD) {
        state.char.illnesses = [];
        applyStatDelta(state, { kesehatan: 10 });
        addLog(state, 'Entah kebetulan atau sugesti, keluhanku mereda setelah meminum ramuan dari orang pintar.', { tone: 'twist' });
      } else {
        applyStatDelta(state, { kesehatan: -12 });
        addLog(state, 'Ramuan aneh dari dukun itu malah membuat perutku melilit parah dan uangku melayang percuma.', { tone: 'bad' });
      }
      return { ok: true, msg: 'Kunjungan selesai.', resultCard: { title: okD ? 'Sugesti Berhasil?' : 'Ramuan Mencurigakan', body: okD ? 'Keluhanmu mereda setelah minum ramuan.' : 'Perutmu malah melilit setelah minum ramuan orang pintar.', barLabel: 'Efektivitas', barValue: okD ? 70 : 12 } };
    }
    if (optId === 'alternatif') {
      const okHeal = rng.chance(0.5);
      applyStatDelta(state, { kesehatan: okHeal ? 9 : -4, stres: -4 });
      addLog(state, okHeal ? `Badanku terasa lebih enteng setelah pengobatan alternatif (${coveredLabel}).` : 'Pengobatan alternatif belum banyak membantu keluhanku.');
      return { ok: true, msg: okHeal ? 'Kondisi membaik.' : 'Belum banyak berubah.', resultCard: { title: okHeal ? 'Badan Lebih Enteng' : 'Kurang Manjur', body: okHeal ? 'Pijatan dan jamu tradisional membuat badanmu terasa segar.' : 'Keluhanmu belum banyak berubah.', barLabel: 'Efektivitas', barValue: okHeal ? rng.int(65, 85) : rng.int(18, 38) } };
    }

    const cureRate = optId === 'swasta' || optId === 'igd' ? 0.92 : 0.68;
    const gain = optId === 'igd' ? 24 : optId === 'swasta' ? 16 : 10;
    const eff = optId === 'swasta' ? rng.int(78, 96) : optId === 'igd' ? rng.int(65, 92) : rng.int(55, 80);
    applyStatDelta(state, { kesehatan: gain });
    let curedText = '';
    if (state.char.illnesses.length && rng.chance(cureRate)) {
      const cured = removeIllness(state, 0);
      curedText = ` Penyakit ${cured?.name || 'keluhan'}-ku dinyatakan sembuh!`;
    }
    addLog(state, `Aku ditangani di ${metaOpt.label} (${coveredLabel}).${curedText}`, { tone: 'good' });
    return {
      ok: true,
      msg: `Berobat berhasil (${coveredLabel}).`,
      resultCard: {
        title: curedText ? 'Sembuh Total!' : 'Penanganan Medis Selesai',
        body: `Kamu telah ditangani di ${metaOpt.label} (${coveredLabel}).${curedText}`,
        barLabel: 'Efektivitas',
        barValue: eff
      }
    };
  }

  // Pre-validate requirements BEFORE quota check, payment, or consuming quota!
  if (actId === 'fertility' && ['ivf', 'toggle_kb', 'steril'].includes(optId) && state.char.gender === 'P' && (state.char.age || 0) >= 48) {
    return { ok: false, msg: 'Masa subur telah berakhir (menopause).' };
  }
  if (actId === 'fertility' && optId === 'toggle_kb' && state.char.sterilized) {
    return { ok: false, msg: 'Sterilisasi KB bersifat permanen dan tidak bisa dibatalkan.' };
  }
  if (actId === 'fertility' && optId === 'ivf') {
    if (state.char.pregnant) {
      return { ok: false, msg: 'Saat ini sedang dalam masa kehamilan aktif.' };
    }
    const partnerPre = getPartner(state);
    if (!partnerPre || (partnerPre.role !== 'Suami' && partnerPre.role !== 'Istri')) {
      return { ok: false, msg: 'Sesuai hukum RI, IVF hanya untuk pasangan menikah sah.' };
    }
  }
  if (actId === 'race' && optId === 'balap_liar' && !state.finance.vehicles.some((v) => v.type === 'motor')) {
    return { ok: false, msg: 'Butuh sepeda motor untuk balap liar.' };
  }
  if (actId === 'love') {
    const pAgePre = Number(state.char.age) || 0;
    const isTeenPre = pAgePre < 18;
    if (pAgePre < 13) return { ok: false, msg: 'PDKT remaja baru terbuka mulai usia 13 tahun.' };
    if (isTeenPre && optId !== 'cari_pacar') {
      return { ok: false, msg: 'Interaksi romantis dewasa dan intim hanya tersedia untuk usia 18 tahun ke atas.' };
    }
    if (optId === 'taaruf' && pAgePre < 19) {
      return { ok: false, msg: "Ta'aruf hanya tersedia mulai usia 19 tahun." };
    }
    if ((optId === 'cari_pacar' || optId === 'taaruf' || optId === 'dating_app') && getPartner(state)) {
      return { ok: false, msg: 'Kamu sudah memiliki pasangan aktif.' };
    }
  }
  if (actId === 'nightlife' && optId === 'merokok' && state.char.age < 18) {
    return { ok: false, msg: 'Membeli rokok hanya untuk usia 18 tahun ke atas.' };
  }
  if (actId === 'gamble' && optId === 'gaple' && state.char.age < 18) {
    return { ok: false, msg: 'Judi kartu hanya untuk usia 18 tahun ke atas.' };
  }
  if (actId === 'licences' && optId === 'paspor') {
    if (state.char.age < 17 || !state.char.licenses?.ktp) {
      return { ok: false, msg: 'Pembuatan Paspor RI mewajibkan usia 17+ tahun dan sudah memiliki e-KTP.' };
    }
  }
  if (actId === 'emigrate' && optId.startsWith('emi_')) {
    const coIdPre = optId.replace('emi_', '');
    const rulePre = getCountryRule(coIdPre);
    const coPre = EMIGRATION_COUNTRIES.find((x) => x.id === coIdPre || (rulePre && x.id === rulePre.id));
    if (!coPre) return { ok: false, msg: 'Negara tidak ditemukan.' };
    if (!state.char.skckClean) return { ok: false, msg: 'Visa ditolak karena catatan SKCK kotor.' };
    if (coPre.id === 'us' && state.char.visa?.homeResidency2Y) {
      return { ok: false, msg: `Terblokir kewajiban pulang J-1 Fulbright (${state.char.visa.homeResidencyYearsLeft || 2} th tersisa di Indonesia).` };
    }
  }

  if (actId === 'social_media') {
    return { ok: false, msg: 'Semua media sosial (Twt, Instagram, TikTok) diakses langsung melalui Menu HP.' };
  }

  if (actId === 'rehab' && ['bnn', 'pesantren_rehab'].includes(optId) && !(state.char.addictions || []).length) {
    return { ok: false, msg: 'Tidak ada kecanduan aktif untuk menjalani rehabilitasi intensif.' };
  }
  if (actId === 'lawsuit') {
    const activeGrievances = getActiveLegalGrievances(state);
    if (activeGrievances.length === 0) {
      return { ok: false, msg: 'Tidak ada kasus/sengketa hukum aktif untuk digugat.' };
    }
    const targetId = metaOpt.grievanceId || (optId.includes(':') ? optId.split(':')[1] : activeGrievances[0].id);
    const grievance = activeGrievances.find((g) => g.id === targetId) || activeGrievances[0];
    if (!grievance) {
      return { ok: false, msg: 'Kasus hukum yang dipilih sudah kedaluwarsa atau telah diselesaikan.' };
    }
    const actDefLaw = ACTIVITIES_32.find((a) => a.id === 'lawsuit');
    const qLimitLaw = actDefLaw?.limit ?? 1;
    if (getQuotaCount(state.quotas.act, 'lawsuit') >= qLimitLaw) {
      return { ok: false, msg: `Batas pengajuan gugatan hukum tahun ini sudah tercapai (${qLimitLaw} dari ${qLimitLaw}).` };
    }
    const isKondang = metaOpt.lawyerType === 'kondang' || optId === 'gugat_kondang' || optId.startsWith('gugat_kondang:');
    let lawyerFee = 0;
    if (isKondang) {
      lawyerFee = metaOpt.lawyerFee || Math.min(
        scaledActCost(state, 25000000),
        Math.max(scaledActCost(state, 2500000), Math.round((grievance.maxPayout || eraCost(20000000, year)) * 0.25))
      );
      const sp = spendLiquidMoney(state, 'Lainnya', `Jasa Pengacara Kondang (${grievance.title})`, lawyerFee, { mandatory: false });
      if (!sp?.ok) {
        return { ok: false, msg: sp?.msg || `Dana tunai/bank tidak cukup untuk menyewa Pengacara Kondang (${rp(lawyerFee)}).` };
      }
    }
    bumpQuota(state.quotas.act, 'lawsuit');
    const list = ensureLegalGrievances(state);
    state.char.legalGrievances = list.filter((g) => g && g.id !== grievance.id);

    const winChance = isKondang ? 0.74 : 0.42;
    const wonCase = payment?.forceWin === true
      ? true
      : (payment?.forceLose === true ? false : rng.chance(winChance));

    if (wonCase) {
      const ratio = isKondang ? (0.75 + rng.next() * 0.25) : (0.45 + rng.next() * 0.30);
      const won = Math.max(eraCost(2500000, year), Math.round((grievance.maxPayout || eraCost(20000000, year)) * ratio));
      addIncome(state, 'Lainnya', `Ganti rugi gugatan: ${grievance.title}`, won);
      applyStatDelta(state, { kebahagiaan: 10, stres: -10 });
      addLog(state, `Gugatan "${grievance.title}" melawan ${grievance.defendant} dikabulkan! Aku menerima ganti rugi ${rp(won)}.`, { tone: 'good' });
      return {
        ok: true,
        won: true,
        payout: won,
        lawyerFee,
        grievance,
        msg: `Menang gugatan +${rp(won)}!`,
        resultCard: {
          title: 'Gugatan Hukum Menang!',
          body: `Pengadilan mengabulkan gugatan "${grievance.title}" melawan ${grievance.defendant} dengan ganti rugi ${rp(won)}.`,
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
    applyStatDelta(state, { stres: 8, kebahagiaan: -5 });
    addLog(state, `Gugatan "${grievance.title}" melawan ${grievance.defendant} ditolak majelis hakim.`, { tone: 'warn' });
    return {
      ok: true,
      won: false,
      payout: 0,
      lawyerFee,
      grievance,
      msg: 'Gugatan ditolak pengadilan.',
      resultCard: {
        title: 'Gugatan Ditolak',
        body: `Majelis hakim menolak gugatan "${grievance.title}" melawan ${grievance.defendant}. Kasus ditutup.`,
        barLabel: 'Stres',
        barValue: state.char.hidden.stres
      }
    };
  }

  // Quota guard synced to ACTIVITIES_32 (skip book purchases so buying a book doesn't consume mind_body quota)
  const skipGeneralQuota = actId === 'mind_body' && optId.startsWith('book_');
  const actDef = ACTIVITIES_32.find((a) => a.id === actId);
  const qLimit = actDef?.limit ?? (actId === 'shopping' ? 5 : 2);
  if (!skipGeneralQuota && getQuotaCount(state.quotas.act, actId) >= qLimit) {
    return { ok: false, msg: `Batas efektif aktivitas ini tahun ini sudah tercapai (${qLimit} dari ${qLimit}).` };
  }

  // Unified KTP payment check BEFORE consuming quota!
  const itemCost = metaOpt.cost || 0;
  let payRes = { ok: true, paidSelf: 0, paidParent: 0, label: 'Gratis' };
  if (itemCost > 0) {
    payRes = processPayment(state, itemCost, payment.mode, payment.selfAmount, metaOpt.label, null, payment.paymentMethod || null);
    if (!payRes.ok) {
      if (payRes.parentRefusal) {
        payRes.parentRefusal._onDefyConfirm = () => runActivityOption(state, actId, optId, {
          ...payment,
          mode: 'defy_self',
          selfAmount: itemCost
        });
      }
      addLog(state, `Aku ingin melakukan ${metaOpt.label}, tetapi ${payRes.msg.toLowerCase()}`, { tone: 'warn' });
      return payRes;
    }
  }
  if (!skipGeneralQuota) bumpQuota(state.quotas.act, actId);

  if (actId === 'fertility') {
    if (optId === 'toggle_kb') {
      if (state.char.sterilized) {
        return { ok: false, msg: 'Sterilisasi KB bersifat permanen dan tidak bisa dibatalkan.' };
      }
      state.char.birthControl = !state.char.birthControl;
      const t = state.char.birthControl ? 'Aku mulai menggunakan alat kontrasepsi / program KB.' : 'Aku menghentikan penggunaan kontrasepsi / KB.';
      addLog(state, t);
      return { ok: true, msg: t, resultCard: { title: 'Status KB Diperbarui', body: t, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    if (optId === 'ivf') {
      const partner = getPartner(state);
      if (!partner || (partner.role !== 'Suami' && partner.role !== 'Istri')) return { ok: false, msg: 'Sesuai hukum RI, IVF hanya untuk pasangan menikah sah.' };
      state.char.pregnant = true;
      state.char.pregnantPartnerId = partner.id;
      addLog(state, `Program bayi tabung (IVF) kami berhasil (${payRes.label})! Dokter mengonfirmasi kehamilan.`, { tone: 'good' });
      return { ok: true, msg: 'Program IVF berhasil!', resultCard: { title: 'Program Hamil Berhasil!', body: 'Dokter mengonfirmasi kabar bahagia kehamilan.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'steril') {
      state.char.birthControl = true;
      state.char.sterilized = true;
      addLog(state, `Aku menjalani prosedur sterilisasi KB permanen (${payRes.label}).`);
      return { ok: true, msg: 'Sterilisasi selesai.', resultCard: { title: 'Sterilisasi Selesai', body: 'Prosedur KB permanen berjalan lancar.', barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
  }

  if (actId === 'rehab') {
    markActivityDone(state, 'healthCheck');
    if (state.char.addictions.length) {
      const cured = state.char.addictions.shift();
      applyStatDelta(state, { kesehatan: 10, kebahagiaan: 8, stres: -10, keimanan: optId === 'pesantren_rehab' ? 12 : 2 });
      addLog(state, `Aku menjalani rehabilitasi (${payRes.label}) dan berhasil lepas dari kecanduan ${cured}.`, { tone: 'good' });
      return { ok: true, msg: `Sembuh dari ${cured}!`, resultCard: { title: 'Bebas Kecanduan!', body: `Kamu berhasil lepas dari kecanduan ${cured}.`, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    applyStatDelta(state, { stres: -6, keimanan: optId === 'pesantren_rehab' ? 8 : 0 });
    addLog(state, 'Aku mengikuti sesi konseling pencegahan kecanduan.');
    return { ok: true, msg: 'Sesi selesai.', resultCard: { title: 'Konseling Selesai', body: 'Mentalmu terasa jauh lebih jernih.', barLabel: 'Stres', barValue: state.char.hidden.stres } };
  }

  if (actId === 'identity') {
    if (optId === 'coming_out') {
      state.char.orientationRevealed = true;
      state.char.outStatus = 'penuh';
      const parents = getParents(state);
      const openAvg = parents.length ? parents.reduce((a, b) => a + b.openMinded, 0) / parents.length : 60;
      if (state.char.orientation === 'Heteroseksual' || openAvg >= 58) {
        applyStatDelta(state, { stres: -15, kebahagiaan: 12 });
        addLog(state, `Aku berbicara jujur soal jati diri dan orientasiku (${state.char.orientation}). Keluargaku berusaha menerima dengan lapang dada.`, { tone: 'good' });
        return { ok: true, msg: 'Keluarga menerima!', resultCard: { title: 'Lega & Diterima', body: 'Keluargamu berusaha memahami dan mendukung jati dirimu.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
      }
      parents.forEach((p) => { p.closeness = clamp(p.closeness - 25); });
      applyStatDelta(state, { stres: 12, repKeluarga: -18 });
      addLog(state, `Aku terbuka soal orientasiku (${state.char.orientation}), tetapi keluargaku yang konservatif menentang keras.`, { tone: 'bad' });
      return { ok: true, msg: 'Konflik keluarga.', resultCard: { title: 'Penolakan Keluarga', body: 'Keluargamu yang konservatif menentang keras pengakuanmu.', barLabel: 'Reputasi Keluarga', barValue: state.char.reputation.keluarga } };
    }
    if (optId === 'gender_expr') {
      state.char.genderIdentity = state.char.genderIdentity === 'Non-Biner' ? (state.char.gender === 'L' ? 'Laki-laki' : 'Perempuan') : 'Non-Biner';
      applyStatDelta(state, { kebahagiaan: 5, stres: -4 });
      addLog(state, `Aku menyesuaikan ekspresi genderku (${state.char.genderIdentity}).`);
      return { ok: true, msg: `Ekspresi: ${state.char.genderIdentity}`, resultCard: { title: 'Identitas Diperbarui', body: `Ekspresi gendermu kini tercatat sebagai ${state.char.genderIdentity}.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
  }

  if (actId === 'pray') {
    if (optId === 'ruwatan_angker' || optId === 'paranormal_angker' || optId === 'uji_nyali_angker') {
      const targetHaunted = (state.finance?.properties || []).find((p) => p && p.haunted);
      if (!targetHaunted) return { ok: false, msg: 'Kamu tidak memiliki properti berstatus angker saat ini.' };
      if (optId === 'uji_nyali_angker') return filmHauntedContent(state, targetHaunted.id, 'tt');
      return cleanseHauntedProperty(state, targetHaunted.id, optId === 'paranormal_angker' ? 'orang_pintar' : 'ustadz');
    }
    setStage(state, 'ibadah', 'pray', 'Ibadah & Doa');
    markActivityDone(state, 'worship');
    if (optId === 'sedekah' || optId === 'ziarah') {
      applyStatDelta(state, { keimanan: optId === 'ziarah' ? 24 : 8, kebahagiaan: optId === 'ziarah' ? 16 : 6, empati: 5, stres: -10, repKampung: 5 });
      const t = optId === 'ziarah' ? `Aku menunaikan perjalanan ibadah/ziarah suci (${payRes.label}). Hatiku sangat damai.` : `Aku bersedekah (${payRes.label}) kepada yang membutuhkan.`;
      addLog(state, t, { tone: 'good' });
      return { ok: true, msg: 'Keimanan meningkat!', resultCard: { title: 'Hati Penuh Syukur', body: t, barLabel: 'Keimanan', barValue: state.char.hidden.keimanan } };
    }
    applyStatDelta(state, { keimanan: 7, stres: -7, kebahagiaan: 4, repKampung: optId === 'rumah_ibadah' ? 3 : 0 });
    const t = optId === 'rumah_ibadah' ? `Aku mengikuti kegiatan ibadah bersama warga (${state.char.religion}).` : 'Aku meluangkan waktu beribadah dan berdoa dengan khusyuk.';
    addLog(state, t);
    return { ok: true, inline: true, msg: 'Hati lebih tenang.', resultCard: { title: 'Ketenangan Batin', body: t, barLabel: 'Keimanan', barValue: state.char.hidden.keimanan } };
  }

  if (actId === 'mind_body') {
    setStage(state, 'rumah_pagi', 'happy', 'Pengembangan Diri');
    // Beli / Baca Buku (Fiksi -> Kreativitas via Kuis, Non-Fiksi -> Kecerdasan via Kuis, Komik Brainrot -> penalti 2 th berturut!)
    if (optId.startsWith('book_')) {
      const bkid = optId.replace('book_', '');
      const bk = BOOK_CATALOG.find((b) => b.id === bkid) || BOOK_CATALOG[0];
      const newlyBought = !state.char.ownedBooks.includes(bk.id);
      if (newlyBought) state.char.ownedBooks.push(bk.id);
      return startReadingBook(state, bk, newlyBought ? payRes.label : 'Dari Rak Bukumu', { isNewPurchase: newlyBought });
    }
    if (optId === 'berkebun') {
      const sk = ensureSkills(state);
      markActivityDone(state, 'leisure');
      sk.gardening = clamp((sk.gardening || 0) + rng.int(6, 11));
      const lv = getSkillLevel(sk.gardening);
      applyStatDelta(state, { kebahagiaan: 6, stres: -8, kesehatan: 2, kreativitas: 2 }, { funCategory: 'leisure' });
      addLog(state, `Aku merawat tanaman di pekarangan. Skill berkebunku kini ${lv.short} (${sk.gardening}%).`, { tone: 'good' });
      return { ok: true, resultCard: { title: `Berkebun (${lv.short})`, body: 'Merawat tanaman membuat pikiranmu terasa jauh lebih tenang.', barLabel: 'Skill Berkebun', barValue: sk.gardening } };
    }
    applyStatDelta(state, { kesehatan: 6, penampilan: 4, stres: -5, kebahagiaan: 3 });
    const txt = `Aku mengatur pola makan gizi seimbang (${payRes.label}).`;
    addLog(state, txt, { tone: 'good' });
    return { ok: true, resultCard: { title: 'Pola Makan Sehat', body: txt, barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
  }

  // ===== CAR FREE DAY (CFD) / LARI PAGI TAMAN KOTA =====
  if (actId === 'cfd') {
    const abroadCfd = isCharacterAbroad(state);
    const placeLabel = abroadCfd ? 'Taman Kota' : 'Car Free Day';
    setStage(state, 'alun_alun', 'happy', abroadCfd ? 'Lari Pagi / Taman Kota' : 'Car Free Day');
    const sk = ensureSkills(state);
    markActivityDone(state, 'leisure');
    if (optId === 'cfd_olahraga') {
      markActivityDone(state, 'exercise');
      sk.jogging = clamp((sk.jogging || 0) + 4);
      applyStatDelta(state, { kesehatan: 7, atletisme: 5, kebahagiaan: 5, stres: -8 });
      addLog(state, `Aku bangun pagi ikut olahraga di ${placeLabel} (${getSkillLevel(sk.jogging).short}). Badan terasa segar bugar!`, { tone: 'good' });
      return { ok: true, inline: true, resultCard: { title: abroadCfd ? 'Lari Pagi di Taman Kota!' : 'Olahraga Pagi di CFD!', body: abroadCfd ? 'Berlari santai di taman kota menyegarkan tubuh dan pikiranmu.' : 'Berlari santai di jalanan bebas kendaraan menyegarkan tubuh dan pikiranmu.', barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    if (optId === 'cfd_main') {
      markActivityDone(state, 'social');
      applyStatDelta(state, { kebahagiaan: 10, stres: -10, repKampung: 3 }, { funCategory: 'cfd' });
      const compNote = boostSocialCompanion(state, 4, rng, { preferFriend: true });
      addLog(state, `Aku jalan-jalan, berfoto, dan bersantai di keramaian ${placeLabel}${compNote} (${payRes.label}).`, { tone: 'good' });
      return { ok: true, inline: true, resultCard: { title: abroadCfd ? 'Santai di Taman Kota!' : 'Main Seru di CFD!', body: `Suasana akhir pekan di ${placeLabel} bikin mood-mu melonjak${compNote} (${payRes.label}).`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    // cfd_ngemil
    const snackCount = bumpQuota(state.quotas.act, 'cfd_ngemil_cnt');
    applyStatDelta(state, { kebahagiaan: 11, stres: -6, kesehatan: snackCount >= 2 ? -3 : -1 }, { funCategory: 'cfd' });
    addLog(state, `Aku berburu jajanan lokal di ${placeLabel} (${payRes.label}). Perut kenyang dan hati senang!`, { tone: 'good' });
    return { ok: true, inline: true, resultCard: { title: abroadCfd ? 'Kuliner Taman Kota!' : 'Ngemil Kuliner CFD!', body: `Kamu puas menyantap jajanan favorit di ${placeLabel} (${payRes.label}).`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }

  // ===== GYM (4 TIER + RISIKO CIDERA & PENYAKIT ALAT KOTOR + SKILL GYM) =====
  if (actId === 'gym') {
    const tier = GYM_TIERS.find((g) => g.id === optId);
    if (!tier) return { ok: false, msg: 'Gym tidak ditemukan.' };
    setStage(state, 'alun_alun', 'happy', tier.name);
    const sk = ensureSkills(state);
    markActivityDone(state, 'exercise');

    const gymSkill = sk.gym || 0;
    // Skill tinggi sedikit menekan risiko cidera, tapi alat murah/gratis tetap rawan
    const injProb = Math.max(0.01, tier.injuryChance - (gymSkill / 400));
    const illProb = tier.illnessChance;

    const injured = rng.chance(injProb);
    const gotIll = rng.chance(illProb);

    if (injured) {
      applyStatDelta(state, { kesehatan: -10, kebahagiaan: -6, stres: 6 });
      sk.gym = clamp(gymSkill + 2);
      addLog(state, `Sial! Saat berlatih di ${tier.name} (${payRes.label}), alat yang kurang stabil membuat ototku terkilir dan cidera.`, { tone: 'bad' });
      return {
        ok: true,
        resultCard: {
          title: `Cidera di ${tier.name}!`,
          body: `Latihan di ${tier.name} berujung keseleo/cidera otot karena alat kurang aman atau teknik belum matang.`,
          barLabel: 'Kesehatan',
          barValue: state.char.stats.kesehatan
        }
      };
    }

    sk.gym = clamp(gymSkill + tier.skillGain);
    const lv = getSkillLevel(sk.gym);
    applyStatDelta(state, { kesehatan: tier.health, penampilan: tier.looks, atletisme: tier.atlet, stres: -6, kebahagiaan: 4 });

    let illMsg = '';
    if (gotIll) {
      const ill = rng.pick(tier.illnesses);
      if (!hasIllness(state, ill)) addIllness(state, ill, { diagnosedYear: year, severity: 'ringan' });
      applyStatDelta(state, { kesehatan: -6, stres: 4 });
      illMsg = ` Namun karena alatnya kurang higienis, kamu tertular ${ill}!`;
    }

    addLog(state, `Aku berlatih beban dan kardio di ${tier.name} (${payRes.label}). Skill Gym-ku kini ${lv.short}.${illMsg}`, { tone: gotIll ? 'warn' : 'good' });
    return {
      ok: true,
      resultCard: {
        title: gotIll ? `${tier.name} — Tertular Penyakit!` : `${tier.name} (${lv.short})`,
        body: `Sesi fitness selesai (${payRes.label}). Tubuh terasa makin terbentuk!${illMsg}`,
        barLabel: `Skill Gym (${lv.short})`,
        barValue: sk.gym
      }
    };
  }

  // ===== MEDITASI (5 CABANG + SKILL MEDITASI) =====
  if (actId === 'meditation') {
    const m = MEDITATION_OPTIONS.find((x) => x.id === optId);
    if (!m) return { ok: false, msg: 'Jenis meditasi tidak ditemukan.' };
    setStage(state, 'ibadah', 'pray', m.name);
    const sk = ensureSkills(state);
    markActivityDone(state, 'leisure');
    if (m.faith > 0) markActivityDone(state, 'worship');
    sk.meditation = clamp((sk.meditation || 0) + m.skillGain);
    const lv = getSkillLevel(sk.meditation);
    const lvBonus = Math.floor(lv.lv * 1.5);
    applyStatDelta(state, {
      stres: m.stress - lvBonus,
      kebahagiaan: m.happy,
      keimanan: m.faith || 0,
      kesehatan: m.health || 0,
      disiplin: m.disiplin || 0
    });
    addLog(state, `Aku menjalani sesi ${m.name} (${payRes.label}). Batin terasa jauh lebih tenang (${lv.short}).`, { tone: 'good' });
    return {
      ok: true,
      inline: true,
      resultCard: {
        title: `${m.ico} ${m.name}`,
        body: `Pikiranmu terasa jernih dan beban stres jauh berkurang (${lv.short}).`,
        barLabel: `Skill Meditasi (${lv.short})`,
        barValue: sk.meditation
      }
    };
  }

  if (actId === 'salon') {
    markActivityDone(state, 'grooming');
    if (optId === 'cat_rambut' && state.edu.statusAktif === 'aktif_sekolah') {
      state.edu.poinBK = clamp(state.edu.poinBK + 25);
      addLog(state, `Aku mengecat rambut (${payRes.label}) saat masih berseragam sekolah dan langsung kena razia guru BK!`, { tone: 'warn' });
      return { ok: true, msg: 'Kena razia BK!', resultCard: { title: 'Kena Razia Guru BK!', body: 'Rambut barumu langsung dicatat poin pelanggaran BK di gerbang sekolah.', barLabel: 'Poin Pelanggaran BK', barValue: state.edu.poinBK } };
    }
    applyStatDelta(state, { penampilan: 8, kebahagiaan: 5, stres: -5 }, { funCategory: 'grooming' });
    addLog(state, pickVariedTemplate(state, 'self_care_salon', { label: `${metaOpt.label} (${payRes.label})` }, rng), { tone: 'good' });
    return { ok: true, msg: 'Penampilan meningkat!', resultCard: { title: 'Tampil Lebih Segar!', body: `Sesi ${metaOpt.label} selesai (${payRes.label}).`, barLabel: 'Penampilan', barValue: state.char.stats.penampilan } };
  }

  if (actId === 'plastic_surgery') {
    markActivityDone(state, 'grooming');
    const failed = payment?.forceFail === true || !rng.chance(0.84);
    if (!failed) {
      applyStatDelta(state, { penampilan: optId === 'bedah_plastik' ? 22 : 10, kebahagiaan: 10 });
      addLog(state, `Perawatan estetika (${payRes.label}) berjalan mulus dan membuatku makin percaya diri.`, { tone: 'good' });
      return { ok: true, msg: 'Perawatan berhasil!', resultCard: { title: 'Hasil Memuaskan!', body: `Prosedur estetika berjalan lancar (${payRes.label}).`, barLabel: 'Penampilan', barValue: state.char.stats.penampilan } };
    }
    applyStatDelta(state, { penampilan: -16, kesehatan: -12, stres: 15 });
    addLegalGrievance(state, {
      kind: 'malapraktik',
      title: optId === 'bedah_plastik' ? 'Malapraktik Bedah Plastik' : 'Malapraktik Klinik Kecantikan',
      defendant: isCharacterAbroad(state) ? 'Klinik Estetika Lokal' : 'Klinik Estetika',
      maxPayout: eraCost(optId === 'bedah_plastik' ? 90000000 : 18000000, year)
    });
    addLog(state, 'Tindakan estetika mengalami komplikasi (botched)! Kamu dapat mengajukan Gugatan Hukum malapraktik dalam 2 tahun.', { tone: 'bad' });
    return { ok: true, botched: true, msg: 'Komplikasi! Kasus malapraktik tercatat untuk Gugatan Hukum.', resultCard: { title: 'Prosedur Gagal (Botched)!', body: 'Terjadi komplikasi pada prosedur estetikamu. Kasus malapraktik kini tercatat di menu Gugatan Hukum.', barLabel: 'Penampilan', barValue: state.char.stats.penampilan } };
  }

  if (actId === 'love') {
    const pAge = Number(state.char.age) || 0;
    const isTeen = pAge < 18;
    if (pAge < 13) return { ok: false, msg: 'PDKT remaja baru terbuka mulai usia 13 tahun.' };
    if (isTeen && optId !== 'cari_pacar') {
      return { ok: false, msg: 'Interaksi romantis dewasa dan intim hanya tersedia untuk usia 18 tahun ke atas.' };
    }
    if (optId === 'taaruf' && pAge < 19) {
      return { ok: false, msg: "Ta'aruf hanya tersedia mulai usia 19 tahun." };
    }
    markActivityDone(state, 'social');
    if (optId === 'hookup') {
      applyStatDelta(state, { kebahagiaan: 6, keimanan: -8 });
      const flingGender = state.char.orientation === 'Gay/Lesbian'
        ? state.char.gender
        : (state.char.gender === 'L' ? 'P' : 'L');
      const flingAge = clamp(pAge + rng.int(-3, 4), 18, 55);
      const flingNpc = createNpc(rng, {
        gender: flingGender,
        role: 'Fling',
        group: 'exes',
        age: flingAge,
        birthYear: year - flingAge,
        cityId: state.char.cityId,
        religion: state.char.religion,
        job: rng.pick(['Karyawan Swasta', 'Mahasiswa', 'Barista', 'Desainer', 'Wiraswasta', 'Freelancer']),
        closeness: rng.int(35, 58)
      });
      flingNpc.exKind = 'fling';
      flingNpc.hasChildWithPlayer = false;
      flingNpc.metYear = year;
      flingNpc.memories = [`Pernah menjalani kencan singkat bersamamu (Umur ${pAge} th)`];
      state.npcs.push(flingNpc);

      const canGetPregnant = state.char.orientation !== 'Gay/Lesbian'
        && !state.char.sterilized
        && !(state.char.gender === 'P' && state.char.age >= 50);
      if (canGetPregnant && rng.chance(0.25) && !state.char.birthControl && !state.char.pregnant) {
        state.char.pregnant = true;
        state.char.pregnantPartnerId = flingNpc.id;
        state.char.pregnantOutOfWedlock = true;
        state.char.outOfWedlockStage = 1;
        state.char.outOfWedlockExposed = false;
        flingNpc.hasChildWithPlayer = true;
        flingNpc.role = flingGender === 'P' ? 'Ibu Calon Anakmu (Fling)' : 'Ayah Calon Anakmu (Fling)';
        flingNpc.memories = flingNpc.memories || [];
        flingNpc.memories.unshift(`Hamil/menghamili dari kencan singkat bersamamu (Umur ${state.char?.age ?? 0} th)`);

        const livingParents = getParents(state);
        let suspicionNote = '';
        if (livingParents.length > 0) {
          const sameCity = Boolean(state.char.livingWithParents || livingParents.some((p) => p.cityId === state.char.cityId));
          if (sameCity) {
            livingParents.forEach((p) => {
              p.mood = 'cemas';
              p.sentiment = { id: 'canggung', label: 'Mulai Curiga', negative: true, yearsLeft: 2 };
              p.memories = p.memories || [];
              p.memories.unshift(`Mulai curiga ada yang kamu sembunyikan soal hubunganmu (Umur ${state.char?.age ?? 0} th)`);
            });
            suspicionNote = ' Orang tuamu mulai curiga karena sikapmu tampak gelisah.';
          } else {
            suspicionNote = ' Kamu menyembunyikannya dulu, tapi kabar ini bisa sampai ke orang tuamu.';
          }
        }
        const msg = state.char.gender === 'L'
          ? `Hubungan singkat dengan ${flingNpc.name} tanpa pengaman membuatnya hamil! ${flingNpc.name} kini tercatat di daftar Mantan & Fling.${suspicionNote}`
          : `Hubungan singkat dengan ${flingNpc.name} tanpa pengaman berujung garis dua positif! ${flingNpc.name} kini tercatat di daftar Mantan & Fling.${suspicionNote}`;
        addLog(state, msg, { tone: 'twist' });
        return { ok: true, flingNpcId: flingNpc.id, pregnant: true, msg: 'Kehamilan di luar nikah!', resultCard: { title: 'Kabar Mengejutkan!', body: msg, barLabel: 'Stres', barValue: state.char.hidden.stres } };
      }
      addLog(state, `Aku menjalani kencan singkat malam ini dengan ${flingNpc.name} tanpa ikatan.`);
      return { ok: true, flingNpcId: flingNpc.id, pregnant: false, msg: 'Kencan singkat selesai.', resultCard: { title: 'Kencan Singkat', body: `Kamu melewatkan malam singkat bersama ${flingNpc.name} tanpa komitmen. Ia tercatat di Mantan & Fling.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (getPartner(state)) return { ok: false, msg: 'Kamu sudah memiliki pasangan aktif.' };
    const pGender = state.char.orientation === 'Gay/Lesbian' ? state.char.gender : (state.char.gender === 'L' ? 'P' : 'L');
    const diffRel = rng.chance(0.22);
    const partnerRel = diffRel ? rng.pick(RELIGIONS.filter((r) => r !== state.char.religion)) : state.char.religion;
    const candAge = isTeen
      ? clamp(pAge + rng.int(-2, 2), Math.max(13, pAge - 2), Math.min(17, pAge + 2))
      : clamp(pAge + rng.int(-2, 3), 18, 65);
    const candJob = isTeen
      ? 'Pelajar'
      : (candAge <= 22 && rng.chance(0.45)
        ? 'Mahasiswa'
        : rng.pick(['Karyawan Swasta', 'Staf Kantor', 'Guru', 'Wiraswasta', 'Perawat', 'Desainer', 'Teknisi']));
    const cand = createNpc(rng, {
      gender: pGender,
      role: optId === 'taaruf' ? 'Calon Taaruf' : (isTeen ? 'Pacar Sekolah' : 'Pacar'),
      group: 'partner',
      age: candAge,
      birthYear: year - candAge,
      cityId: state.char.cityId,
      religion: partnerRel,
      job: candJob,
      strata: rng.pick(['miskin', 'menengah_bawah', 'menengah', 'atas']),
      closeness: rng.int(60, 82)
    });
    state.npcs.push(cand);
    setStage(state, isTeen ? 'alun_alun' : 'angkringan_malam', 'love', `Bersama ${cand.name}`, cand.id);
    if (isTeen) {
      addLog(state, `Aku kenalan dengan ${cand.name} (${cand.age} th), teman sebaya yang asyik diajak ngobrol, belajar bareng, dan nonton bioskop. Kami resmi jadi pacar sekolah!`, { tone: 'good' });
      return { ok: true, msg: `Berkenalan dengan ${cand.name}!`, resultCard: { title: 'Pacar Sekolah Baru!', body: `Kamu dan ${cand.name} (${cand.age} th) cocok mengobrol dan sepakat jadi pacar sekolah.`, barLabel: 'Kedekatan', barValue: cand.closeness } };
    }
    addLog(state, `Aku berkenalan dengan ${cand.name} (${cand.age} th, ${cand.religion}). Kami langsung cocok!`, { tone: 'good' });
    return { ok: true, msg: `Berkenalan dengan ${cand.name}!`, resultCard: { title: 'Bertemu Seseorang!', body: `Kamu resmi menjalin kedekatan dengan ${cand.name} (${cand.age} th, ${cand.religion}).`, barLabel: 'Kedekatan', barValue: cand.closeness } };
  }

  if (actId === 'adoption') {
    const adoptAge = rng.int(1, 5);
    const abroadAdopt = isCharacterAbroad(state);
    const child = createNpc(rng, {
      role: 'Anak Angkat', group: 'children', age: adoptAge, birthYear: year - adoptAge,
      cityId: state.char.cityId, religion: state.char.religion, job: 'Anak-anak', closeness: 78
    });
    state.npcs.push(child);
    applyStatDelta(state, { kebahagiaan: 14, repKampung: 6 });
    const adoptNote = (abroadAdopt && optId === 'adopsi_kerabat')
      ? `Aku menuntaskan administrasi adopsi lintas negara dari keluarga di tanah air dan resmi mengangkat ${child.name} (${child.age} th) (${payRes.label}).`
      : `Aku resmi mengadopsi anak bernama ${child.name} (${child.age} th) (${payRes.label}).`;
    addLog(state, adoptNote, { tone: 'good' });
    return { ok: true, msg: `Mengadopsi ${child.name}!`, resultCard: { title: 'Anggota Keluarga Baru!', body: `${child.name} (${child.age} th) resmi masuk ke keluargamu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }

  if (actId === 'social_media') {
    return { ok: false, msg: 'Semua media sosial (Twt, Instagram, TikTok) diakses langsung melalui Menu HP.' };
  }

  if (actId === 'fame') {
    const pay = eraCost(optId === 'iklan_ba' ? 32000000 : optId === 'tulis_buku' ? 18000000 : 8000000, year);
    addIncome(state, 'Gaji', `Honor publik (${metaOpt.label})`, pay);
    applyStatDelta(state, { ketenaran: 10, kebahagiaan: 8 });
    addLog(state, `Aku tampil di ${metaOpt.label} dan mengantongi honor ${rp(pay)}.`, { tone: 'good' });
    return { ok: true, msg: `+${rp(pay)}!`, resultCard: { title: 'Sorotan Publik!', body: `Kamu mengantongi honor ${rp(pay)}.`, barLabel: 'Ketenaran', barValue: state.char.hidden.ketenaran } };
  }

  if (actId === 'royalty') {
    const k = ensureKeratonState(state);
    if (optId === 'lepas_gelar') {
      state.char.isRoyal = false;
      k.privacy = 100;
      k.allowance = 0;
      applyStatDelta(state, { kebahagiaan: 12, repKeluarga: -20 });
      addLog(state, 'Aku melepas gelar adat keraton agar bebas menentukan jalan hidup sendiri.', { tone: 'twist' });
      return { ok: true, msg: 'Gelar dilepas.', resultCard: { title: 'Gelar Adat Dilepas', body: 'Kamu resmi menjalani hidup sebagai warga biasa.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    k.wibawa = clamp((k.wibawa || 60) + 6, 0, 100);
    k.simpati = clamp((k.simpati || 58) + 8, 0, 100);
    applyStatDelta(state, { repKampung: 10, kebahagiaan: 6 });
    addLog(state, 'Aku menghadiri kirab budaya dan menyapa warga.');
    return { ok: true, msg: 'Kirab selesai.', resultCard: { title: 'Kirab Budaya', body: 'Warga menyambut kehadiranmu dengan hormat.', barLabel: 'Reputasi Kampung', barValue: state.char.reputation.kampung } };
  }

  if (actId === 'movie' || actId === 'zoo' || actId === 'nightlife' || actId === 'vacation' || actId === 'shopping') {
    markActivityDone(state, 'leisure');
    if (actId === 'nightlife') markActivityDone(state, 'social');
    if (optId === 'beli_baju') markActivityDone(state, 'grooming');
    if (optId === 'beli_buku_toko') {
      markActivityDone(state, 'studyOrRead');
      applyStatDelta(state, { kecerdasan: 5, kebahagiaan: 5 });
      addLog(state, `Aku mampir ke toko buku dan membeli buku bacaan baru (${payRes.label}).`, { tone: 'good' });
      return { ok: true, msg: 'Buku dibeli!', resultCard: { title: 'Buku Baru di Tangan!', body: `Kamu membeli buku bacaan (${payRes.label}) dan membacanya di rumah.`, barLabel: 'Kecerdasan', barValue: state.char.stats.kecerdasan } };
    }
    if (optId === 'beli_gawai') {
      const basePhone = LEGACY_PHONE_ALIASES.gd_hp_mid;
      if (!Array.isArray(state.finance.possessions)) state.finance.possessions = [];
      const pos = {
        id: `pos_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        itemId: basePhone.id,
        name: basePhone.name,
        brand: basePhone.brand,
        subCategory: 'smartphone',
        phoneTier: basePhone.phoneTier,
        phoneOs: basePhone.phoneOs,
        cameraScore: basePhone.cameraScore,
        perfScore: basePhone.perfScore,
        shortBonus: null,
        category: 'gadget',
        ico: 'chat',
        value: metaOpt.cost,
        condition: 100,
        prestige: basePhone.prestige,
        isFake: false,
        inMuseum: false,
        desc: basePhone.desc
      };
      state.finance.possessions.push(pos);
      if (!state.phone || typeof state.phone !== 'object') state.phone = {};
      if (typeof state.phone.eWalletBalance !== 'number' || Number.isNaN(state.phone.eWalletBalance)) state.phone.eWalletBalance = 0;
      if (!Array.isArray(state.phone.messages)) state.phone.messages = [];
      if (!Array.isArray(state.phone.notifications)) state.phone.notifications = [];
      if (!Array.isArray(state.phone.pendingOrders)) state.phone.pendingOrders = [];
      if (!Array.isArray(state.phone.bankTxLog)) state.phone.bankTxLog = [];
      if (!state.phone.wallpaper) state.phone.wallpaper = 'sky';
      if (typeof state.phone.skipLockscreen !== 'boolean') state.phone.skipLockscreen = false;
      state.phone.owned = true;
      state.phone.activePhoneId = pos.id;
      state.phone.brand = basePhone.brand;
      state.phone.tier = basePhone.phoneTier;
      state.phone.os = basePhone.phoneOs;
      state.phone.deviceName = pos.name;
      state.phone.cameraScore = basePhone.cameraScore;
      state.phone.perfScore = basePhone.perfScore;
      applyStatDelta(state, { kebahagiaan: 9, stres: -6 });
      setStage(state, 'alun_alun', 'happy', pos.name);
      addLog(state, `Aku membeli ${pos.name} (${payRes.label}). HP kini aktif dan siap dipakai di Menu HP!`, { tone: 'good' });
      return { ok: true, assetId: pos.id, msg: `${pos.name} aktif di Menu HP!`, resultCard: { title: 'Smartphone Baru Aktif!', body: `${pos.name} berhasil dibeli (${payRes.label}) dan kini sudah aktif di Menu HP serta daftar asetmu.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'merokok') {
      applyStatDelta(state, { kesehatan: -6, stres: -4, penampilan: -2 });
      if (!state.char.addictions.includes('Rokok') && rng.chance(0.55)) {
        state.char.addictions.push('Rokok');
        addLog(state, `Aku merokok di tongkrongan (${payRes.label}) dan kini mulai kecanduan Rokok!`, { tone: 'bad' });
      } else {
        addLog(state, `Aku menghabiskan beberapa batang rokok di tongkrongan (${payRes.label}).`, { tone: 'warn' });
      }
      return { ok: true, inline: false, msg: 'Merokok menurunkan kesehatan.', resultCard: { title: 'Asap Rokok', body: 'Stres sesaat mereda, namun paru-paru dan kesehatanmu mulai menurun.', barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    setStage(state, optId === 'warkop' || optId === 'klub_malam' ? 'angkringan_malam' : 'alun_alun', 'happy', metaOpt.label);
    let compNote = '';
    if (optId === 'klub_malam') {
      applyStatDelta(state, { kebahagiaan: 10, keimanan: -8, kesehatan: -4 });
      if (rng.chance(0.24) && !state.char.addictions.includes('Alkohol')) state.char.addictions.push('Alkohol');
      addLog(state, `Aku berpesta sampai larut di klub malam (${payRes.label}).`, { tone: 'warn' });
    } else {
      applyStatDelta(state, { kebahagiaan: optId.startsWith('libur') ? 16 : 9, penampilan: optId === 'beli_baju' ? 5 : 0, stres: -10 });
      if (['movie', 'zoo', 'vacation', 'nightlife'].includes(actId)) {
        const delta = optId.startsWith('libur') ? 5 : 4;
        compNote = boostSocialCompanion(state, delta, rng, { preferPartner: actId !== 'nightlife' || optId === 'karaoke' });
      }
      addLog(state, `Aku menikmati ${metaOpt.label}${compNote} (${payRes.label}). Pikiran terasa segar kembali.`, { tone: 'good' });
    }
    const isLightWarkop = actId === 'nightlife' && optId === 'warkop';
    const isRiskyClub = actId === 'nightlife' && optId === 'klub_malam';
    return {
      ok: true,
      ...(isLightWarkop ? { inline: true } : isRiskyClub ? { inline: false } : {}),
      msg: 'Menyenangkan!',
      resultCard: { title: metaOpt.label, body: `Aktivitas selesai${compNote} (${payRes.label}). Suasana hatimu membaik!`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan }
    };
  }

  if (actId === 'pets') {
    markActivityDone(state, 'leisure');
    const sp = optId === 'beli_burung' ? 'Burung Kicau' : optId === 'beli_ras' ? 'Kucing Ras' : 'Kucing Kampung';
    const petName = rng.pick(['Milo', 'Bubu', 'Kiko', 'Cimeng', 'Oyen', 'Neko']);
    state.npcs.push(createNpc(rng, { name: petName, role: sp, group: 'pets', age: 1, petSpecies: sp, isFamilyPet: false, closeness: 76 }));
    applyStatDelta(state, { kebahagiaan: 10 });
    addLog(state, `Aku membawa pulang seekor ${sp.toLowerCase()} lucu bernama ${petName} (${payRes.label}).`, { tone: 'good' });
    return { ok: true, msg: `${petName} jadi peliharaanmu!`, resultCard: { title: `Halo, ${petName}!`, body: `Seekor ${sp} resmi menemani hari-harimu (${payRes.label}).`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }

  if (actId === 'race') {
    markActivityDone(state, 'leisure');
    if (optId === 'balap_liar') {
      if (!state.finance.vehicles.some((v) => v.type === 'motor')) return { ok: false, msg: 'Butuh sepeda motor untuk balap liar.' };
      if (rng.chance(0.42)) {
        const win = eraCost(1500000, year);
        addIncome(state, 'Lainnya', 'Menang taruhan balap liar', win);
        addLog(state, `Aku menang taruhan balap liar malam ini dan mengantongi ${rp(win)}!`, { tone: 'twist' });
        return { ok: true, msg: `Menang +${rp(win)}!`, resultCard: { title: 'Menang Balap Liar!', body: `Kamu mengantongi ${rp(win)}, namun risikonya tetap besar.`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
      }
      applyStatDelta(state, { kesehatan: -18 });
      state.char.skckClean = false;
      state.char.lastCrimeYear = year;
      addLog(state, 'Balap liar berakhir kacau! Aku terjatuh lalu kena razia polisi.', { tone: 'bad' });
      return { ok: true, msg: 'Kecelakaan & razia!', resultCard: { title: 'Kecelakaan & Razia!', body: 'Kamu terjatuh dan diamankan polisi (SKCK kotor).', barLabel: 'Kesehatan', barValue: state.char.stats.kesehatan } };
    }
    applyStatDelta(state, { kebahagiaan: 12, atletisme: 5 });
    addLog(state, `Aku memacu kendaraan di lintasan sirkuit resmi (${payRes.label}).`, { tone: 'good' });
    return { ok: true, msg: 'Sesi sirkuit selesai!', resultCard: { title: 'Sirkuit Resmi!', body: `Sesi lintasan berjalan seru dan aman (${payRes.label}).`, barLabel: 'Atletisme', barValue: state.char.hidden.atletisme } };
  }

  if (actId === 'licences') {
    if (optId === 'kia') {
      const r = issueKia(state);
      if (!r.ok) return r;
      return { ok: true, msg: r.msg, resultCard: { title: 'KIA Terbit!', body: 'Kartu Identitas Anak (KIA) resmi diterbitkan oleh Dukcapil.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'ktp') {
      const r = issueKtp(state, true);
      if (!r.ok) return r;
      if (r.openSimAfter) state.modalQueue.push({ type: 'sim_hub', afterKtp: true });
      return {
        ok: true,
        resultCard: {
          title: r.late ? 'Dimarahi Petugas Dukcapil!' : 'e-KTP Resmi Terbit!',
          body: r.late
            ? 'Petugas Dukcapil memarahimu karena terlambat mengurus e-KTP (Stres +10, Bahagia -5), namun akhirnya jadi! Setelah ini kamu bisa langsung membuat SIM dan membuka rekening bank reguler.'
            : 'e-KTP resmimu terbit! Sekarang kamu bisa membuka Rekening Bank reguler, melamar pekerjaan, dan membuat SIM.',
          barLabel: r.late ? 'Stres' : 'Kebahagiaan',
          barValue: r.late ? state.char.hidden.stres : state.char.stats.kebahagiaan
        }
      };
    }
    if (optId === 'ikd') {
      const r = activateIkd(state, { scannedAtDukcapil: true });
      if (!r.ok) return r;
      return { ok: true, msg: r.msg, resultCard: { title: 'IKD Aktif!', body: r.msg, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'npwp') {
      const r = registerNpwpCoretax(state);
      if (!r.ok) return r;
      return { ok: true, msg: `Pajak terdaftar: ${r.label}.`, resultCard: { title: 'NPWP dan Coretax Aktif!', body: r.label, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin } };
    }
    if (optId === 'paspor') {
      state.char.licenses.paspor = true;
      addLog(state, `Aku mengurus wawancara imigrasi (${payRes.label}) dan resmi mengantongi Paspor RI.`, { tone: 'good' });
      return { ok: true, msg: 'Paspor terbit!', resultCard: { title: 'Paspor RI Terbit!', body: 'Pintu liburan luar negeri dan emigrasi kini terbuka.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'rehabilitate_skck') {
      const r = rehabilitateSkck(state);
      if (!r.ok) return r;
      return { ok: true, msg: r.msg, resultCard: { title: 'SKCK Dipulihkan!', body: 'Catatan SKCK kamu resmi kembali bersih setelah bertahun-tahun berkelakuan baik.', barLabel: 'Reputasi Kampung', barValue: state.char.reputation.kampung } };
    }
  }

  if (actId === 'lawsuit') {
    return { ok: false, msg: 'Tidak ada kasus/sengketa hukum aktif untuk digugat.' };
  }

  if (actId === 'will') {
    state.char.willType = optId;
    addLog(state, `Aku memperbarui surat wasiat (${metaOpt.label}).`);
    return { ok: true, msg: 'Wasiat diperbarui.', resultCard: { title: 'Surat Wasiat Tercatat', body: `Skema aktif: ${metaOpt.label}.`, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin } };
  }

  if (actId === 'emigrate') {
    if (optId.startsWith('move_')) {
      const cid = optId.replace('move_', '');
      const prevCityId = state.char.cityId;
      const wasAbroad = isCharacterAbroad(state);
      state.char.cityId = cid;
      const c = CITIES.find((x) => x.id === cid);
      let relocNote = '';
      if (wasAbroad) {
        returnCharacterToIndonesia(state, { tone: 'good' });
      } else {
        state.char.country = 'Indonesia';
        if (cid !== prevCityId) {
          // Jika sebelumnya tinggal bersama orang tua di kota asal, merantau ke kota lain otomatis pisah rumah
          if (state.char.livingWithParents) {
            const parentInTarget = getParents(state).some((p) => (p.cityId || prevCityId) === cid);
            if (!parentInTarget) {
              state.char.livingWithParents = false;
              getParents(state).forEach((p) => {
                if ((p.cityId || prevCityId) !== cid) p.inHousehold = false;
              });
            }
          }
          // Pekerjaan domestik non-remote terdampak pindah kota: ASN/Mil mutasi dinas, swasta non-remote mengundurkan diri
          if (state.career?.jobId && !state.career.isRemote && !state.career.isAbroadJob) {
            if (state.career.isAsn || state.career.isMil) {
              applyStatDelta(state, { stres: 4 });
              relocNote = ` Surat mutasi dinas ${state.career.title} ke ${c?.name || cid} turut diproses.`;
            } else {
              const oldTitle = state.career.title || 'pekerjaan lama';
              const oldComp = state.career.company || 'perusahaan lama';
              if (!Array.isArray(state.career.history)) state.career.history = [];
              state.career.history.push({
                title: state.career.title,
                company: state.career.company,
                years: state.career.years || 0,
                relocated: true
              });
              state.career.jobId = null;
              state.career.title = null;
              state.career.company = null;
              state.career.salary = 0;
              state.career.isAsn = null;
              state.career.asnProbation = false;
              state.career.isMil = null;
              state.career.isPolitik = false;
              state.career.coworkers = [];
              state.career.spKantor = 0;
              state.career.spCount = 0;
              state.career.pendingSituation = null;
              state.career.pendingChallenge = null;
              state.career.poachOffer = null;
              if (state.char.bpjsStatus === 'ppu') {
                state.char.bpjsStatus = 'mandiri_aktif';
              }
              ensureWeeklySchedule(state);
              relocNote = ` Karena kantor tidak mendukung kerja jarak jauh, aku mengundurkan diri dari ${oldTitle} di ${oldComp}.`;
            }
          }
        }
      }
      setStage(state, 'alun_alun', 'happy', `Merantau ke ${c?.name}`);
      addLog(state, wasAbroad
        ? `Aku pulang dari luar negeri dan menetap di ${c?.name} (${payRes.label}).`
        : `Aku merantau ke ${c?.name} (${payRes.label}).${relocNote}`, { tone: 'good' });
      return { ok: true, msg: `Pindah ke ${c?.name}!`, resultCard: { title: `Selamat Datang di ${c?.name}!`, body: `Perjalanan ${wasAbroad ? 'kepulanganmu' : 'merantaumu'} resmi dimulai (${payRes.label}).${relocNote}`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'abroad_ppi') {
      if (state.edu) state.edu.homesick = Math.max(0, (state.edu.homesick || 0) - 25);
      applyStatDelta(state, { kebahagiaan: 8, stres: -6 });
      addLog(state, `Aku ikut kumpul komunitas PPI di ${state.char.country}; suasana hangat mengobati rasa rindu Indonesia.`, { tone: 'good' });
      return { ok: true, msg: 'Rindu rumah terobati di komunitas PPI.', resultCard: { title: 'Kumpul PPI', body: 'Kebahagiaan naik dan stres turun berkat komunitas perantau Indonesia.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (optId === 'abroad_parttime_visa') {
      ensureAbroadEduFields(state);
      const maxPtHrs = state.char.visa?.maxPartTimeHours || getCountryRule(state.char.country)?.maxPartTimeHours || 20;
      const earn = eraCost(Math.round(2500000 * (maxPtHrs / 20)), year);
      const visaKind = state.char.visaStatus === 'post_study' ? 'post-study' : 'pelajar';
      addIncome(state, 'Gaji', `Kerja part-time legal ${maxPtHrs} jam/mgg (${state.char.country})`, earn);
      applyStatDelta(state, { stres: 4, disiplin: 4 });
      addLog(state, `Aku menjalani kerja paruh waktu sesuai batas jam visa ${visaKind} (≤${maxPtHrs} jam/mgg) di ${state.char.country} dan menerima ${rp(earn)}.`, { tone: 'good' });
      return { ok: true, msg: `Dapat ${rp(earn)} dari kerja part-time legal.`, resultCard: { title: 'Part-Time Visa Aman', body: `Kamu memperoleh ${rp(earn)} tanpa melanggar batas ${maxPtHrs} jam/mgg.`, barLabel: 'Disiplin', barValue: state.char.hidden.disiplin } };
    }
    if (optId === 'abroad_parttime_overtime') {
      ensureAbroadEduFields(state);
      const maxPtHrs = state.char.visa?.maxPartTimeHours || getCountryRule(state.char.country)?.maxPartTimeHours || 20;
      const earn = eraCost(Math.round(4100000 * (maxPtHrs / 20)), year);
      addIncome(state, 'Gaji', `Lembur melebihi jam visa (${state.char.country})`, earn);
      state.char.visa.violationCount = (state.char.visa.violationCount || 0) + 1;
      applyStatDelta(state, { stres: 9, integritas: -6 });
      const vCount = state.char.visa.violationCount;
      addLog(state, `Aku menerima ${rp(earn)} dari lembur ilegal melebihi batas ${maxPtHrs} jam/mgg di ${state.char.country}. Catatan pelanggaran visa bertambah (${vCount}×).`, { tone: 'bad' });
      return {
        ok: true,
        violationCount: vCount,
        msg: `Dapat ${rp(earn)}, tapi pelanggaran visa tercatat (${vCount}×)!`,
        resultCard: {
          title: 'Pelanggaran Jam Kerja Visa!',
          ribbonTone: 'red',
          body: `Kamu memperoleh ${rp(earn)}, namun melanggar batas ${maxPtHrs} jam/mgg. Total pelanggaran visa: ${vCount}× (memperberat peluang sponsor kerja & PR).`,
          barLabel: 'Integritas',
          barValue: state.char.hidden.integritas
        }
      };
    }
    if (optId === 'prog_ausbildung_de') {
      const res = startAusbildungGermany(state);
      if (!res.ok) return res;
      return {
        ok: true,
        msg: res.msg,
        resultCard: {
          title: 'Ausbildung Jerman Dimulai!',
          ribbonTone: 'mint',
          body: 'Kamu berangkat ke Jerman mengikuti pendidikan vokasi 3 tahun dengan uang saku bulanan. Setelah lulus akan lanjut Job-Seeker 2 tahun.',
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
    if (optId === 'prog_whv_au') {
      const res = startWhvAustralia(state);
      if (!res.ok) return res;
      return {
        ok: true,
        msg: res.msg,
        resultCard: {
          title: 'WHV 462 Australia Aktif!',
          ribbonTone: 'mint',
          body: 'Kamu tiba di Australia dengan WHV 462 (1 tahun). Bekerja di sektor layanan membuka peluang perpanjangan +1 tahun.',
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
    if (optId === 'extend_whv_au') {
      const res = extendWhvAustralia(state);
      if (!res.ok) return res;
      return {
        ok: true,
        msg: res.msg,
        resultCard: {
          title: 'WHV 462 Diperpanjang!',
          ribbonTone: 'mint',
          body: 'Masa tinggal Working Holiday Visa 462 Australia bertambah +1 tahun.',
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
    if (optId === 'abroad_internship') {
      applyStatDelta(state, { kecerdasan: 6, repSekolah: 6, kebahagiaan: 5, stres: 4 });
      addLog(state, `Aku menyelesaikan program magang/riset internasional di ${state.char.country}.`, { tone: 'good' });
      return { ok: true, msg: 'Magang internasional selesai!', resultCard: { title: 'Magang Internasional', body: 'Portofolio globalmu makin kuat!', barLabel: 'Kecerdasan', barValue: state.char.stats.kecerdasan } };
    }
    if (optId.startsWith('emi_')) {
      const coId = optId.replace('emi_', '');
      const ruleHit = getCountryRule(coId);
      const co = EMIGRATION_COUNTRIES.find((x) => x.id === coId || (ruleHit && x.id === ruleHit.id));
      if (!co) return { ok: false, msg: 'Negara tidak ditemukan.' };
      if (!state.char.skckClean) return { ok: false, msg: 'Visa ditolak karena catatan SKCK kotor.' };
      const edu = state.edu || {};
      const hasActiveBond = Boolean(
        edu.bondRule
        && !['none', 'bebas'].includes(edu.bondRule)
        && ['active', 'pending'].includes(edu.bondStatus)
      );
      let bondPenalty = null;
      if (hasActiveBond) {
        bondPenalty = triggerBondBreachPenalty(state, `beremigrasi ke ${co.name} saat masih terikat kewajiban pulang beasiswa`);
      }
      const reloc = relocateCharacterAbroad(state, {
        country: co.name,
        abroadCity: co.abroadCity || co.name,
        preserveSchool: false,
        reason: 'emigrasi'
      });
      const vObj = state.char.visa || {};
      const notes = [];
      if (reloc.terminatedJob) notes.push(`pekerjaan lokal (${reloc.terminatedJob}) berakhir`);
      if (reloc.terminatedSchool) notes.push(`studi lokal (${reloc.terminatedSchool}) dihentikan`);
      if (bondPenalty?.breached) notes.push(`kena sanksi pelanggaran ikatan dinas (${rp(bondPenalty.penaltyDebt)})`);
      const extraNote = notes.length ? ` (${notes.join(', ')})` : '';
      const visaNote = vObj.label ? ` dengan ${vObj.label} (${vObj.yearsLeft} th)` : '';
      addLog(state, `Aku resmi beremigrasi ke ${co.name} — ${reloc.abroadCity}${visaNote} (${payRes.label})${extraNote}. Segera cari pekerjaan di tab Karir atau LokerKu untuk naik ke sponsor kerja.`, { tone: bondPenalty?.breached ? 'bad' : 'good' });
      return {
        ok: true,
        bondBreached: Boolean(bondPenalty?.breached),
        penaltyDebt: bondPenalty?.penaltyDebt || 0,
        msg: `Emigrasi ke ${co.name}!`,
        resultCard: {
          title: `Resmi di ${co.name}!`,
          ribbonTone: bondPenalty?.breached ? 'red' : 'mint',
          body: `Babak baru kehidupanmu di ${reloc.abroadCity} dimulai${visaNote}${extraNote}.`,
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
  }

  if (actId === 'gamble' || actId === 'animal_race' || actId === 'lottery' || actId === 'sweepstakes') {
    const abroadBet = isCharacterAbroad(state);
    const illegal = abroadBet
      ? (optId === 'gaple')
      : ['gaple', 'sabung_ayam', 'togel'].includes(optId);
    if (illegal && rng.chance(0.16)) {
      state.char.skckClean = false;
      state.char.lastCrimeYear = year;
      applyStatDelta(state, { repKampung: -15, keimanan: -8 });
      addLog(state, 'Arena taruhan digerebek aparat! Aku diamankan dan catatan SKCK-ku kotor.', { tone: 'bad' });
      return { ok: true, msg: 'Digerebek polisi!', resultCard: { title: 'Digerebek Aparat!', body: 'Catatan SKCK-mu kini tercoreng.', barLabel: 'Reputasi Kampung', barValue: state.char.reputation.kampung } };
    }
    const winProb = optId === 'togel' ? 0.08 : optId === 'giveaway' || optId === 'doorprize' ? 0.18 : 0.36;
    if (rng.chance(winProb)) {
      const mult = optId === 'togel' ? 30 : optId === 'kasino_ln' ? 2.5 : 3;
      const prize = itemCost > 0 ? Math.round(itemCost * mult) : eraCost(1500000, year);
      addIncome(state, 'Hadiah Lomba', `Hadiah ${metaOpt.label}`, prize);
      applyStatDelta(state, { kebahagiaan: 12 });
      addLog(state, `Keberuntungan memihakku! Aku memenangkan hadiah ${rp(prize)} dari ${metaOpt.label}.`, { tone: 'good' });
      return { ok: true, msg: `Menang ${rp(prize)}!`, resultCard: { title: 'Menang Undian dan Taruhan!', body: `Kamu mengantongi hadiah ${rp(prize)}!`, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
    }
    if (illegal) applyStatDelta(state, { keimanan: -5, stres: 4 });
    addLog(state, `Belum beruntung pada ${metaOpt.label} kali ini.`);
    return { ok: true, msg: 'Belum beruntung.', resultCard: { title: 'Belum Beruntung', body: 'Keberuntungan belum memihakmu kali ini.', barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
  }

  if (actId === 'crime') {
    const uw = ensureUnderworldState(state);
    const risk = optId === 'korupsi' ? 0.45 : optId === 'curanmor' ? 0.48 : 0.34;
    const lootMap = { mengutil: 150000, copet: 650000, curanmor: 9500000, korupsi: 65000000 };
    if (rng.chance(risk)) {
      const yrs = optId === 'korupsi' ? 4 : optId === 'curanmor' ? 2 : 1;
      applyPrisonConsequences(state, yrs, optId);
      uw.heat = clamp((uw.heat || 0) - 20, 0, 100);
      applyStatDelta(state, { kebahagiaan: -22, repKeluarga: -20, repKampung: -25 });
      setStage(state, 'penjara', 'crime', `Ditahan ${yrs} Tahun`);
      addLog(state, `Aksi ${optId}-ku ketahuan! Aku divonis ${yrs} tahun kurungan dan SKCK kotor permanen.`, { tone: 'bad' });
      return { ok: true, msg: `Ditahan ${yrs} tahun!`, resultCard: { title: 'Tertangkap Polisi!', body: `Kamu divonis ${yrs} tahun kurungan dan catatan SKCK kotor.`, barLabel: 'Reputasi Keluarga', barValue: state.char.reputation.keluarga } };
    }
    const loot = eraCost(lootMap[optId] || 200000, year);
    addIncome(state, 'Lainnya', `Hasil aksi ${optId}`, loot);
    uw.totalEarned += loot;
    uw.darkRep = clamp((uw.darkRep || 0) + 8, 0, 100);
    uw.connections = clamp((uw.connections || 0) + 5, 0, 100);
    uw.heat = clamp((uw.heat || 0) + 12, 0, 100);
    ensureUnderworldState(state);
    applyStatDelta(state, { integritas: -15, keimanan: -8, stres: 8 });
    addLog(state, `Aku lolos dari aksi ${optId} dan mengantongi ${rp(loot)}.`, { tone: 'twist' });
    return { ok: true, msg: `Lolos (+${rp(loot)}).`, resultCard: { title: 'Lolos dari Pengawasan', body: `Kamu mengantongi ${rp(loot)}, namun rasa was-was terus membayangi.`, barLabel: 'Integritas', barValue: state.char.hidden.integritas } };
  }

  if (actId === 'time_machine') {
    const steps = optId === 'tm_3' ? 3 : 1;
    if (state.meta.mode !== 'santai' || state.meta.timeMachineLeft <= 0 || state.snapshots.length < steps) {
      return { ok: false, msg: 'Putar balik waktu tidak tersedia.' };
    }
    return { ok: true, rewindSteps: steps };
  }

  return { ok: false, msg: 'Aktivitas atau pilihan tidak didukung.' };
}


export function startReadingBook(state, bk, sourceLabel = 'Perpustakaan Gratis', opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  ensureLifestyleState(state);
  if (!opts.isNewPurchase) {
    if (getQuotaCount(state.quotas.act, 'book_read') >= 3) {
      return { ok: false, msg: 'Batas membaca buku tahun ini sudah tercapai (3 dari 3).' };
    }
    bumpQuota(state.quotas.act, 'book_read');
  }
  markActivityDone(state, 'leisure');

  if (bk.genre === 'brainrot') {
    const alreadyCounted = state.char.brainrotReadThisYear;
    state.char.brainrotReadThisYear = true;
    if (!alreadyCounted) {
      state.char.brainrotStreak = (state.char.brainrotStreak || 0) + 1;
    }
    applyStatDelta(state, { kebahagiaan: bk.happy });
    if (state.char.brainrotStreak >= 2) {
      applyStatDelta(state, { kecerdasan: -5 });
      addLog(state, `Aku kembali membaca ${bk.name} (${sourceLabel}) selama ${state.char.brainrotStreak} tahun berturut-turut. Fokus dan kecerdasanku malah menurun (-5)!`, { tone: 'bad' });
      return {
        ok: true,
        resultCard: {
          title: 'Kebanyakan Konten Brainrot!',
          body: `Kamu membaca komik/buku brainrot ${state.char.brainrotStreak} tahun berturut-turut! Tidak menambah ilmu dan kecerdasanmu justru berkurang.`,
          barLabel: 'Kecerdasan',
          barValue: state.char.stats.kecerdasan
        }
      };
    }
    addLog(state, `Aku membaca ${bk.name} (${sourceLabel}). Cukup menghibur sejenak, tapi tidak menambah kecerdasan maupun kreativitas.`);
    return {
      ok: true,
      resultCard: {
        title: bk.name,
        body: `Bacaan ringan (${sourceLabel}). Tidak menambah Kecerdasan atau Kreativitas. Hati-hati jika dibaca 2 tahun berturut-turut!`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  // Fiksi atau Non-Fiksi -> Wajib selesaikan Kuis Buku untuk mendapat Kreativitas / Kecerdasan!
  return {
    ok: true,
    openModal: 'minigame_book_quiz',
    bookId: bk.id,
    sourceLabel
  };
}

export function estimateBookQuizPassChance(state, bookId) {
  const bk = BOOK_CATALOG.find((b) => b.id === bookId);
  const intel = Number(state?.char?.stats?.kecerdasan ?? 50);
  const disiplin = Number(state?.char?.hidden?.disiplin ?? 50);
  const kreatif = Number(state?.char?.hidden?.kreativitas ?? 50);
  const edu = state?.edu || {};
  const acadPerf = edu.statusAktif === 'aktif_kuliah'
    ? Math.round((Number(edu.ipk) || 2.8) * 25)
    : edu.statusAktif === 'aktif_sekolah'
      ? Number(edu.nilaiRapor || 70)
      : 65;
  const weighted = bk?.genre === 'fiksi'
    ? (intel * 0.35 + kreatif * 0.30 + disiplin * 0.20 + acadPerf * 0.15)
    : (intel * 0.45 + disiplin * 0.25 + acadPerf * 0.30);
  const pct = clamp(Math.round(weighted * 0.90 + 12), 25, 94);
  return { pct, prob: pct / 100 };
}

export function autoResolveBookQuiz(state, bookId, sourceLabel = '') {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const bk = BOOK_CATALOG.find((b) => b.id === bookId);
  if (!bk || !bk.quiz?.length) return { ok: false, msg: 'Buku tidak ditemukan.' };
  const est = estimateBookQuizPassChance(state, bookId);
  const rng = getRng(state);
  const total = bk.quiz.length;
  const passMin = Math.ceil(total / 2);
  const passed = rng.chance(est.prob);
  let correct = 0;
  if (passed) {
    correct = (est.prob >= 0.84 && rng.chance(0.55)) ? total : Math.max(passMin, total - 1);
  } else {
    correct = Math.max(0, passMin - 1);
  }
  const res = completeBookQuiz(state, bookId, correct, total, sourceLabel, {
    autoResolved: true,
    chancePct: est.pct
  });
  return { ...res, autoResolved: true, chancePct: est.pct, correct, total };
}

export function completeBookQuiz(state, bookId, correct, total, sourceLabel = '', opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const bk = BOOK_CATALOG.find((b) => b.id === bookId);
  if (!bk) return { ok: false, msg: 'Buku tidak ditemukan.' };
  markActivityDone(state, 'studyOrRead');
  markActivityDone(state, 'leisure');
  const passed = correct >= Math.ceil(total / 2);
  const manualBonus = Boolean(opts?.manual) && passed;
  const autoNote = opts?.autoResolved ? ` (Selesai Otomatis · Peluang ~${opts.chancePct || 50}%)` : '';
  const manualNote = manualBonus ? ' Bonus kepuasan main manual (+2 Bahagia).' : '';

  if (bk.genre === 'fiksi') {
    if (passed) {
      const gain = correct === total ? bk.gain : Math.max(2, Math.round(bk.gain * 0.6));
      applyStatDelta(state, { kreativitas: gain, kebahagiaan: bk.happy + (manualBonus ? 2 : 0), stres: -4 });
      if (state.char.talents.seni) state.char.talents.seni.skill = clamp(state.char.talents.seni.skill + 3);
      addLog(state, `Aku menamatkan buku fiksi "${bk.name}" (${sourceLabel}) dan lolos kuis pemahaman (${correct}/${total}). Kreativitasku meningkat (+${gain})!`, { tone: 'good' });
      return {
        ok: true,
        resultCard: {
          title: 'Kreativitas Meningkat!',
          body: `Kamu memahami isi buku fiksi "${bk.name}" (${correct}/${total} benar).${manualNote}${autoNote}`,
          barLabel: 'Kreativitas',
          barValue: state.char.hidden.kreativitas
        }
      };
    }
    applyStatDelta(state, { kebahagiaan: 1 });
    addLog(state, `Aku membaca "${bk.name}", tetapi gagal menjawab kuis pemahamannya (${correct}/${total}) sehingga kreativitasku belum bertambah.`, { tone: 'warn' });
    return {
      ok: true,
      resultCard: {
        title: 'Kurang Fokus Membaca',
        body: `Skor kuismu (${correct}/${total}) belum cukup untuk menambah Kreativitas.${autoNote}`,
        barLabel: 'Kreativitas',
        barValue: state.char.hidden.kreativitas
      }
    };
  }

  // Non-Fiksi -> Kecerdasan (+ dorongan bahasa asing)
  if (passed) {
    const gain = correct === total ? bk.gain : Math.max(2, Math.round(bk.gain * 0.6));
    applyStatDelta(state, { kecerdasan: gain, disiplin: 2, stres: -2, ...(manualBonus ? { kebahagiaan: 2 } : {}) });
    if (!state.char.languages) state.char.languages = { inggris: 8, jepang: 0, korea: 0, mandarin: 0, jerman_arab: 0 };
    const focusLang = state.plans?.extraLangFocus || 'inggris';
    const langGain = correct === total ? 3 : 2;
    state.char.languages[focusLang] = clamp((state.char.languages[focusLang] || 0) + langGain);
    let eduBonusTxt = '';
    if (state.edu?.statusAktif === 'aktif_sekolah') {
      state.edu.nilaiRapor = clamp((Number(state.edu.nilaiRapor) || 70) + (correct === total ? 2 : 1), 0, 100);
      applyStatDelta(state, { repSekolah: 2 });
      eduBonusTxt = ' Performa akademik sekolahmu ikut terdongkrak.';
    } else if (state.edu?.statusAktif === 'aktif_kuliah') {
      state.edu.ipk = Math.min(4.0, Math.round(((Number(state.edu.ipk) || 2.8) + (correct === total ? 0.05 : 0.03)) * 100) / 100);
      eduBonusTxt = ' IPK kuliahmu ikut terbantu.';
    }
    addLog(state, `Aku menamatkan buku non-fiksi "${bk.name}" (${sourceLabel}) dan lolos kuis (${correct}/${total}). Kecerdasanku bertambah (+${gain})!${eduBonusTxt}`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Kecerdasan Bertambah!',
        body: `Kamu menuntaskan kuis buku non-fiksi "${bk.name}" (${correct}/${total} benar). Wawasan bahasamu juga ikut terasah (+${langGain}).${eduBonusTxt}${manualNote}${autoNote}`,
        barLabel: 'Kecerdasan',
        barValue: state.char.stats.kecerdasan
      }
    };
  }
  addLog(state, `Aku membaca "${bk.name}", tetapi keliru menjawab kuis (${correct}/${total}) sehingga kecerdasanku tidak bertambah.`, { tone: 'warn' });
  return {
    ok: true,
    resultCard: {
      title: 'Belum Memahami Materi',
      body: `Skor kuis (${correct}/${total}) belum memenuhi syarat untuk menambah Kecerdasan.${autoNote}`,
      barLabel: 'Kecerdasan',
      barValue: state.char.stats.kecerdasan
    }
  };
}


export function runJoggingSession(state, paceId, durationId) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Jogging tidak tersedia selama masa tahanan. Gunakan Olahraga di Halaman Lapas.' };
  }
  if (getQuotaCount(state.quotas.act, 'jogging') >= 2) {
    return { ok: false, msg: 'Batas efektif Jogging tahun ini sudah tercapai (2 dari 2).' };
  }
  const pace = JOGGING_PACES.find((p) => p.id === paceId) || JOGGING_PACES[0];
  const dur = JOGGING_DURATIONS.find((d) => d.id === durationId) || JOGGING_DURATIONS[0];
  const sk = ensureSkills(state);
  const rng = getRng(state);
  const curSkill = sk.jogging || 0;

  bumpQuota(state.quotas.act, 'jogging');
  markActivityDone(state, 'exercise');
  setStage(state, 'alun_alun', 'happy', `Jogging ${pace.label}`);

  // Risiko cidera besar jika masih pemula/amatir (< riskMinSkill) langsung lari kencang / durasi lama!
  let injuryProb = pace.baseRisk + dur.riskAdd;
  if (curSkill < pace.riskMinSkill) {
    injuryProb += (pace.riskMinSkill - curSkill) * 0.015;
  } else {
    injuryProb = Math.max(0.01, injuryProb - (curSkill - pace.riskMinSkill) * 0.005);
  }

  if (rng.chance(Math.min(0.88, injuryProb))) {
    const dmg = pace.intensity >= 4 ? rng.int(10, 16) : rng.int(5, 10);
    applyStatDelta(state, { kesehatan: -dmg, kebahagiaan: -5, stres: 6 });
    sk.jogging = clamp(curSkill + 2);
    const lv = getSkillLevel(sk.jogging);
    const bodyTxt = curSkill < 25 && pace.intensity >= 3
      ? `Karena masih ${lv.label.toLowerCase()} (${curSkill}%) lalu langsung memaksakan ${pace.label} selama ${dur.label}, otot kakimu kram dan keseleo!`
      : `Saat ${pace.label} selama ${dur.label}, kakimu sempat salah tumpuan dan mengalami cidera ringan.`;
    addLog(state, `Cidera Jogging! ${bodyTxt}`, { tone: 'bad' });
    return {
      ok: true,
      resultCard: {
        title: 'Cidera Saat Jogging!',
        body: bodyTxt,
        barLabel: `Skill Jogging (${lv.short})`,
        barValue: sk.jogging
      }
    };
  }

  const gainSkill = Math.max(2, Math.round(pace.skillGain * dur.mult));
  sk.jogging = clamp(curSkill + gainSkill);
  const lv = getSkillLevel(sk.jogging);
  applyStatDelta(state, {
    kesehatan: Math.round(pace.health * dur.mult),
    atletisme: Math.round(pace.atlet * dur.mult),
    stres: -Math.round(5 * dur.mult),
    kebahagiaan: 4
  });
  addLog(state, `Aku selesai jogging (${pace.label}, ${dur.label}). Staminaku makin kuat (${lv.short} · ${sk.jogging}%).`, { tone: 'good' });
  return {
    ok: true,
    resultCard: {
      title: `Jogging Selesai (${lv.short})`,
      body: `Sesi ${pace.label} selama ${dur.label} berjalan lancar tanpa cidera!`,
      barLabel: `Skill Jogging (${lv.short})`,
      barValue: sk.jogging
    }
  };
}

export function runInstrumentSession(state, instId, payment = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (isInPrison(state)) {
    return { ok: false, msg: 'Latihan alat musik tidak tersedia selama menjalani masa tahanan.' };
  }
  const used = state.quotas.musicPractice || 0;
  if (used >= 3) {
    return { ok: false, msg: 'Batas latihan alat musik maksimal 3 kali per tahun sudah tercapai (3/3).' };
  }
  const inst = INSTRUMENTS_24.find((x) => x.id === instId);
  if (!inst) return { ok: false, msg: 'Alat musik tidak ditemukan.' };
  const year = currentYear(state);

  const cost = eraCost(inst.cost, year);
  const pay = processPayment(state, cost, payment.mode, payment.selfAmount, `Latihan ${inst.name}`, null, payment.paymentMethod || null);
  if (!pay.ok) {
    addLog(state, `Aku ingin berlatih ${inst.name}, tetapi ${pay.msg.toLowerCase()}`, { tone: 'warn' });
    return pay;
  }

  state.quotas.musicPractice = used + 1;
  const sk = ensureSkills(state);
  const rng = getRng(state);
  markActivityDone(state, 'leisure');
  setStage(state, 'rumah_pagi', 'happy', `Latihan ${inst.name}`);

  const cur = sk.instruments[inst.id] || 0;
  const tPot = state.char.talents?.musik?.potential ?? 50;
  if (state.char.talents?.musik) state.char.talents.musik.revealed = true;

  // Gaya BitLife: bisa bertambah, bisa tidak bertambah (+0)!
  const improveChance = clamp(45 + Math.round((tPot - 40) * 0.65) + Math.round((state.char.hidden.disiplin - 50) * 0.25), 25, 88) / 100;
  if (rng.chance(improveChance)) {
    const gain = Math.round(rng.int(6, 13) * (tPot >= 75 ? 1.35 : tPot <= 35 ? 0.75 : 1.0));
    const next = clamp(cur + gain);
    sk.instruments[inst.id] = next;
    if (state.char.talents?.musik) state.char.talents.musik.skill = clamp(Math.max(state.char.talents.musik.skill, next));
    const lv = getSkillLevel(next);
    applyStatDelta(state, { kebahagiaan: 5, kreativitas: 4, stres: -4 });
    addLog(state, `Sesi latihan ${inst.name} (${pay.label}) berjalan mulus! Kemahiranku naik menjadi ${next}% (${lv.short}).`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: `Skill ${inst.name} Naik!`,
        body: `Latihanmu membuahkan hasil (+${next - cur}% · ${lv.short}). Sisa latihan musik tahun ini: ${3 - state.quotas.musicPractice}/3.`,
        barLabel: `${inst.name} (${lv.short})`,
        barValue: next
      }
    };
  }

  const lv = getSkillLevel(cur);
  applyStatDelta(state, { stres: 2 });
  addLog(state, `Aku berlatih ${inst.name} (${pay.label}), tapi hari ini temponya sering meleset sehingga skill-ku belum bertambah (+0%).`, { tone: 'warn' });
  return {
    ok: true,
    resultCard: {
      title: `Belum Ada Kemajuan (+0%)`,
      body: `Jari dan fokusmu kurang pas saat latihan ${inst.name} hari ini sehingga skill tetap ${cur}% (${lv.short}). Sisa latihan tahun ini: ${3 - state.quotas.musicPractice}/3.`,
      barLabel: `${inst.name} (${lv.short})`,
      barValue: cur
    }
  };
}

export const PRISON_ACTIONS = [
  { id: 'lapas_olahraga', label: 'Olahraga Lapas', ico: 'bolt', desc: 'Senam dan latihan fisik di halaman blok (Sehat+, Atletisme+, Stres−)', limit: 2 },
  { id: 'lapas_baca', label: 'Baca Buku Lapas', ico: 'school', desc: 'Mengisi waktu dengan buku di perpustakaan lapas (Cerdas+, Disiplin+, Stres−)', limit: 2 },
  { id: 'lapas_jenguk', label: 'Jenguk Keluarga', ico: 'rel', desc: 'Menerima kunjungan keluarga atau pasangan di ruang besuk (Relasi+, Bahagia+, Stres−)', limit: 2 },
  { id: 'lapas_remisi', label: 'Ajukan Remisi', ico: 'scroll', desc: 'Permohonan pengurangan masa tahanan 1 tahun (1x setahun)', limit: 1 },
  { id: 'lapas_banding', label: 'Ajukan Banding & Sewa Pengacara', ico: 'scale', desc: 'Sewa pengacara kasasi (biaya besar) — jika dikabulkan potong vonis 1–2 tahun', limit: 1, baseCost: 25_000_000 },
  { id: 'lapas_bengkel', label: 'Kerja Bengkel / Keterampilan Lapas', ico: 'wrench', desc: 'Upah kerja bengkel, naikkan Keterampilan & Disiplin, perbesar peluang remisi', limit: 1 },
  { id: 'lapas_geng', label: 'Jalin Koneksi Geng Lapas', ico: 'crime', desc: 'Naikkan Koneksi & Reputasi Dunia Bawah, berisiko bentrok atau +1 th vonis', limit: 1, highRisk: true },
  { id: 'lapas_kabur', label: 'Rencana Kabur dari Lapas', ico: 'warn', desc: 'Risiko ekstrem! Sukses: bebas tapi Buronan (Heat 100%). Gagal: +3 th & Sehat−', limit: 1, highRisk: true }
];

export function getPrisonActionCost(state, actionId) {
  const meta = PRISON_ACTIONS.find((a) => a.id === actionId);
  if (!meta?.baseCost) return 0;
  return eraCost(meta.baseCost, currentYear(state));
}

export function runPrisonAction(state, actionId, opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  if (!isInPrison(state)) {
    return { ok: false, msg: 'Aksi ini hanya tersedia saat sedang menjalani masa tahanan.' };
  }
  const meta = PRISON_ACTIONS.find((a) => a.id === actionId);
  if (!meta) return { ok: false, msg: 'Aksi lapas tidak dikenali.' };

  if (!state.quotas) state.quotas = {};
  if (!state.quotas.act) state.quotas.act = {};
  const used = getQuotaCount(state.quotas.act, actionId);
  if (used >= meta.limit) {
    return { ok: false, msg: `Batas "${meta.label}" tahun ini sudah habis (${used}/${meta.limit}).` };
  }

  const rng = getRng(state);
  const year = currentYear(state);

  // 5. Ajukan Banding & Sewa Pengacara — cek & potong dana SEBELUM konsumsi kuota!
  if (actionId === 'lapas_banding') {
    const cost = getPrisonActionCost(state, actionId);
    const sp = spendLiquidMoney(state, 'Lainnya', 'Biaya pengacara & banding kasasi', cost, { mandatory: false });
    if (!sp?.ok) {
      return { ok: false, msg: sp?.msg || `Dana tunai/bank tidak cukup untuk menyewa pengacara banding (${rp(cost)}).` };
    }
    bumpQuota(state.quotas.act, actionId);
    const intel = Number(state.char.stats?.kecerdasan ?? 50);
    const appealChance = clamp((52 + (intel - 50) * 0.25) / 100, 0.42, 0.72);
    const succeeded = opts.forceSuccess === true
      ? true
      : (opts.forceFail === true ? false : rng.chance(appealChance));

    if (succeeded) {
      const cutYears = rng.int(1, 2);
      state.char.inPrison = Math.max(0, (Number(state.char.inPrison) || 0) - cutYears);
      applyStatDelta(state, { kebahagiaan: 14, stres: -12 });
      if (state.char.inPrison === 0) {
        setStage(state, 'rumah_pagi', 'happy', 'Bebas Lewat Banding');
        addLog(state, `Banding kasasiku bersama pengacara (${rp(cost)}) dikabulkan majelis hakim! Vonis dipotong ${cutYears} tahun dan aku langsung bebas!`, { tone: 'good' });
        return {
          ok: true,
          accepted: true,
          cutYears,
          cost,
          resultCard: {
            title: 'Banding Dikabulkan — Bebas!',
            ribbonTone: 'mint',
            body: `Pengacara berhasil memangkas vonismu ${cutYears} tahun (${rp(cost)}). Kamu resmi bebas dari lapas hari ini!`,
            barLabel: 'Kebahagiaan',
            barValue: state.char.stats.kebahagiaan
          }
        };
      }
      addLog(state, `Banding hukumku (${rp(cost)}) dikabulkan! Masa tahanan dipotong ${cutYears} tahun (sisa ${state.char.inPrison} tahun).`, { tone: 'good' });
      return {
        ok: true,
        accepted: true,
        cutYears,
        cost,
        resultCard: {
          title: `Banding Dikabulkan (−${cutYears} Tahun)!`,
          ribbonTone: 'mint',
          body: `Majelis hakim menerima pembelaan pengacaramu (${rp(cost)}). Sisa masa tahananmu kini ${state.char.inPrison} tahun.`,
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }

    applyStatDelta(state, { kebahagiaan: -5, stres: 6 });
    addLog(state, `Banding hukumku bersama pengacara (${rp(cost)}) ditolak oleh pengadilan tinggi. Sisa vonis tetap ${state.char.inPrison} tahun.`, { tone: 'warn' });
    return {
      ok: true,
      accepted: false,
      cutYears: 0,
      cost,
      resultCard: {
        title: 'Banding Ditolak',
        ribbonTone: 'amber',
        body: `Permohonan banding (${rp(cost)}) belum dikabulkan hakim tahun ini. Sisa tahanan tetap ${state.char.inPrison} tahun.`,
        barLabel: 'Stres',
        barValue: state.char.hidden.stres
      }
    };
  }

  bumpQuota(state.quotas.act, actionId);

  if (actionId === 'lapas_olahraga') {
    applyStatDelta(state, { kesehatan: 6, atletisme: 5, stres: -6, disiplin: 2 });
    addLog(state, 'Aku rutin ikut senam dan olahraga pagi di halaman lapas agar tubuh tetap bugar.', { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Olahraga Lapas',
        ribbonTone: 'mint',
        body: 'Tubuh terasa lebih bugar dan pikiran lebih lapang di balik jeruji.',
        barLabel: 'Kesehatan',
        barValue: state.char.stats.kesehatan
      }
    };
  }

  if (actionId === 'lapas_baca') {
    applyStatDelta(state, { kecerdasan: 5, disiplin: 5, stres: -5 });
    addLog(state, 'Aku menghabiskan waktu di perpustakaan lapas membaca buku untuk menata ulang masa depan.', { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Perpustakaan Lapas',
        ribbonTone: 'mint',
        body: 'Wawasan dan kedisiplinanmu bertambah selama masa pembinaan.',
        barLabel: 'Kecerdasan',
        barValue: state.char.stats.kecerdasan
      }
    };
  }

  if (actionId === 'lapas_jenguk') {
    const family = (state.npcs || []).filter((n) => n.alive && ['parents', 'siblings', 'partner', 'children'].includes(n.group));
    family.forEach((n) => {
      n.closeness = clamp((n.closeness ?? 50) + 6);
    });
    applyStatDelta(state, { kebahagiaan: 10, stres: -8 });
    const names = family.length ? family.slice(0, 2).map((n) => getNpcCallName(state, n)).join(' dan ') : 'keluarga jauh';
    addLog(state, `Aku dikunjungi ${names} di ruang besuk lapas. Kehadiran mereka menguatkan tekadku.`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Kunjungan Keluarga',
        ribbonTone: 'mint',
        body: `Pertemuan di ruang besuk dengan ${names} menghangatkan hatimu dan menjaga kedekatan keluarga.`,
        barLabel: 'Kebahagiaan',
        barValue: state.char.stats.kebahagiaan
      }
    };
  }

  // 6. Kerja Bengkel / Keterampilan Lapas
  if (actionId === 'lapas_bengkel') {
    const wage = eraCost(1_250_000, year);
    addIncome(state, 'Gaji', 'Upah kerja bengkel pembinaan lapas', wage);
    const sk = ensureSkills(state);
    sk.crafting = clamp((sk.crafting || 0) + 8, 0, 100);
    state.char.hidden.keterampilan = clamp((state.char.hidden.keterampilan || 30) + 8, 0, 100);
    state.char.prisonWorkshopBonus = Math.min(3, (Number(state.char.prisonWorkshopBonus) || 0) + 1);
    applyStatDelta(state, { disiplin: 7, kesehatan: 2, stres: -4, kebahagiaan: 3 });
    addLog(state, `Aku bekerja tekun di bengkel keterampilan lapas, mendapat upah premi ${rp(wage)}, +Keterampilan, +Disiplin, dan nilai plus untuk pengajuan remisi.`, { tone: 'good' });
    return {
      ok: true,
      wage,
      resultCard: {
        title: 'Kerja Bengkel Lapas',
        ribbonTone: 'mint',
        body: `Kamu menerima upah premi ${rp(wage)}, keterampilan & disiplin meningkat, serta peluang remisi tahunanmu kini lebih besar!`,
        barLabel: 'Keterampilan',
        barValue: state.char.hidden.keterampilan
      }
    };
  }

  // 7. Jalin Koneksi Geng Lapas
  if (actionId === 'lapas_geng') {
    const uw = ensureUnderworldState(state);
    const connGain = rng.int(8, 14);
    const repGain = rng.int(6, 11);
    uw.connections = clamp(uw.connections + connGain, 0, 100);
    uw.darkRep = clamp(uw.darkRep + repGain, 0, 100);
    ensureUnderworldState(state);

    const outcome = opts.forceRiskOutcome
      || (rng.chance(0.32) ? (rng.chance(0.55) ? 'brawl' : 'guard') : 'safe');

    if (outcome === 'brawl') {
      applyStatDelta(state, { kesehatan: -12, stres: 8, kebahagiaan: -4 });
      addLog(state, `Aku menjalin koneksi geng lapas (+${connGain} Koneksi Dunia Bawah), namun sempat terlibat bentrok fisik dengan blok lawan (-Kesehatan).`, { tone: 'warn' });
      return {
        ok: true,
        incident: 'brawl',
        resultCard: {
          title: 'Koneksi Geng — Sempat Bentrok!',
          ribbonTone: 'amber',
          body: `Koneksi Dunia Bawah naik +${connGain} (${uw.connections}/100) dan Reputasi Gelap +${repGain}, tetapi kamu lebam akibat bentrok antarnapi.`,
          barLabel: 'Koneksi Dunia Bawah',
          barValue: uw.connections
        }
      };
    }

    if (outcome === 'guard') {
      state.char.inPrison = (Number(state.char.inPrison) || 1) + 1;
      applyStatDelta(state, { disiplin: -10, stres: 10, kebahagiaan: -6 });
      addLog(state, `Pertemuanku dengan jaringan geng lapas dipergoki sipir! Koneksi naik +${connGain}, tetapi masa tahananku ditambah +1 tahun (sisa ${state.char.inPrison} tahun).`, { tone: 'bad' });
      return {
        ok: true,
        incident: 'guard',
        resultCard: {
          title: 'Dipergoki Sipir (+1 Tahun Vonis)!',
          ribbonTone: 'red',
          body: `Koneksi Dunia Bawah naik +${connGain}, namun catatan pelanggaran menambah masa tahananmu +1 tahun menjadi ${state.char.inPrison} tahun.`,
          barLabel: 'Koneksi Dunia Bawah',
          barValue: uw.connections
        }
      };
    }

    applyStatDelta(state, { stres: -2 });
    addLog(state, `Aku membangun jaringan strategis dengan geng berpengaruh di dalam lapas (+${connGain} Koneksi, +${repGain} Reputasi Gelap).`, { tone: 'twist' });
    return {
      ok: true,
      incident: 'safe',
      resultCard: {
        title: 'Koneksi Geng Lapas Terjalin',
        ribbonTone: 'amber',
        body: `Jaringan Dunia Bawahmu menguat tanpa terendus sipir (+${connGain} Koneksi, +${repGain} Reputasi Gelap).`,
        barLabel: 'Koneksi Dunia Bawah',
        barValue: uw.connections
      }
    };
  }

  // 8. Rencana Kabur dari Lapas (Risiko Ekstrem)
  if (actionId === 'lapas_kabur') {
    const uw = ensureUnderworldState(state);
    const atlet = Number(state.char.hidden?.atletisme ?? 40);
    const logika = Number(state.char.hidden?.logika ?? 40);
    const escapeChance = clamp((22 + (atlet - 40) * 0.2 + (logika - 40) * 0.15 + uw.connections * 0.14) / 100, 0.16, 0.44);
    const escaped = opts.forceSuccess === true
      ? true
      : (opts.forceFail === true ? false : rng.chance(escapeChance));

    if (escaped) {
      state.char.inPrison = 0;
      state.char.fugitive = true;
      uw.heat = 100;
      uw.fugitive = true;
      ensureUnderworldState(state);
      applyStatDelta(state, { kebahagiaan: 12, stres: 14, repKampung: -15 });
      setStage(state, 'angkringan_malam', 'crime', 'Buronan Lapas');
      addLog(state, 'Aku nekat melarikan diri dari lapas saat pergantian jaga dan berhasil lolos! Namun namaku kini masuk DPO Buronan Nasional (Radar Polisi 100%).', { tone: 'twist' });
      return {
        ok: true,
        escaped: true,
        resultCard: {
          title: 'Berhasil Kabur — Status Buronan!',
          ribbonTone: 'amber',
          body: 'Kamu bebas dari balik jeruji, tetapi Radar Polisi langsung menyentuh 100% dengan status Buronan (DPO). Segera dinginkan Heat lewat Cuci Uang atau Shredder Laptop!',
          barLabel: 'Radar Polisi (Heat)',
          barValue: uw.heat
        }
      };
    }

    state.char.inPrison = (Number(state.char.inPrison) || 1) + 3;
    applyStatDelta(state, { kesehatan: -18, kebahagiaan: -15, stres: 16, disiplin: -12 });
    addLog(state, `Rencana kaburku dari lapas gagal total dan digagalkan regu jaga! Aku babak belur dan divonis tambahan +3 tahun (sisa ${state.char.inPrison} tahun).`, { tone: 'bad' });
    return {
      ok: true,
      escaped: false,
      resultCard: {
        title: 'Gagal Kabur (+3 Tahun Vonis)!',
        ribbonTone: 'red',
        body: `Regu sipir menangkapmu di pagar luar! Kesehatanmu turun tajam dan vonis diperberat +3 tahun menjadi ${state.char.inPrison} tahun.`,
        barLabel: 'Kesehatan',
        barValue: state.char.stats.kesehatan
      }
    };
  }

  // 4. lapas_remisi (terhubung dengan bonus kerja bengkel lapas!)
  const disiplin = state.char.hidden?.disiplin ?? 50;
  const workshopBoost = Math.min(0.24, (Number(state.char.prisonWorkshopBonus) || 0) * 0.14);
  const chance = clamp((disiplin >= 50 ? 0.72 : 0.30) + workshopBoost, 0.25, 0.94);
  if (opts.forceSuccess === true || (opts.forceFail !== true && rng.chance(chance))) {
    state.char.inPrison = Math.max(0, (Number(state.char.inPrison) || 0) - 1);
    applyStatDelta(state, { kebahagiaan: 12, stres: -10, disiplin: 4 });
    if (state.char.inPrison === 0) {
      setStage(state, 'rumah_pagi', 'happy', 'Bebas Bersyarat');
      addLog(state, 'Permohonan remisi berkelakuan baikku dikabulkan! Aku resmi bebas lebih cepat dari lapas.', { tone: 'good' });
      return {
        ok: true,
        resultCard: {
          title: 'Remisi Dikabulkan — Bebas!',
          ribbonTone: 'mint',
          body: 'Sisa masa tahananmu habis berkat remisi berkelakuan baik. Kamu kembali menghirup udara bebas!',
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      };
    }
    addLog(state, `Remisi berkelakuan baikku dikabulkan! Sisa masa tahananku berkurang menjadi ${state.char.inPrison} tahun.`, { tone: 'good' });
    return {
      ok: true,
      resultCard: {
        title: 'Remisi Dikabulkan!',
        ribbonTone: 'mint',
        body: `Masa tahananmu dipotong 1 tahun (sisa ${state.char.inPrison} tahun).`,
        barLabel: 'Disiplin',
        barValue: state.char.hidden.disiplin
      }
    };
  }

  applyStatDelta(state, { stres: 4, kebahagiaan: -4 });
  addLog(state, 'Pengajuan remisi berkelakuan baikku belum disetujui tahun ini. Aku harus menjaga kedisiplinan di lapas.', { tone: 'warn' });
  return {
    ok: true,
    resultCard: {
      title: 'Remisi Belum Disetujui',
      ribbonTone: 'amber',
      body: 'Catatan kedisiplinan dinilai belum cukup. Tingkatkan disiplin lewat olahraga, membaca, atau kerja bengkel di lapas.',
      barLabel: 'Disiplin',
      barValue: state.char.hidden.disiplin
    }
  };
}

// =====================================================================
// SPRINT 8: MICRO-GAME MANCING GALATAMA
// =====================================================================
export const FISHING_CATCH_CATALOG = [
  { id: 'zonk_sandal', tier: 0, name: 'Sandal Jepit Nyangkut', ico: '🩴', baseCash: 0, happy: 2, stress: -4, flavor: 'Bukan ikan yang naik, malah sandal jepit sebelah—tapi bapak-bapak sebelah kolam ikut ngakak bareng!' },
  { id: 'ikan_lele', tier: 1, name: 'Ikan Lele Dumbo 1,2 Kg', ico: '🐟', baseCash: 85000, happy: 6, stress: -7, flavor: 'Tarikan mantap! Lumayan buat lauk pecel lele sekeluarga atau dijual ke lapak kolam.' },
  { id: 'ikan_mas', tier: 2, name: 'Ikan Mas Merah 2,4 Kg', ico: '🐠', baseCash: 220000, happy: 9, stress: -10, flavor: 'Sisiknya berkilau kena matahari sore! Panitia galatama langsung mencatat beratnya di papan skor.' },
  { id: 'ikan_patin', tier: 3, name: 'Patin Babon 4,8 Kg', ico: '🐋', baseCash: 550000, happy: 12, stress: -13, flavor: 'Joran sempat melengkung nyaris patah sebelum akhirnya patin jumbo masuk serokan!' },
  { id: 'gurame_emas', tier: 4, name: 'Gurame Emas Jackpot Galatama (6,5 Kg)', ico: '🏆', baseCash: 1650000, happy: 16, stress: -16, flavor: 'JACKPOT GALATAMA! Seluruh pemancing di pinggir kolam bertepuk tangan dan hadiah amplop tunai langsung berpindah ke tanganmu!' }
];

export function resolveFishingGalatama(state, opts = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat dan tidak dapat memancing.' };
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa memancing saat menjalani masa tahanan.' };
  const abroadNow = isCharacterAbroad(state);
  const fishTitle = abroadNow ? 'Memancing Danau / Laut' : 'Mancing Galatama';
  const age = Math.round(state?.char?.age || 0);
  if (age < 8) return { ok: false, msg: `${fishTitle} baru terbuka mulai usia 8+ tahun.` };
  if (!state.quotas) state.quotas = {};
  if (!state.quotas.act) state.quotas.act = {};
  if (getQuotaCount(state.quotas.act, 'fishing') >= 2) {
    return { ok: false, msg: `Batas ${fishTitle} tahun ini sudah habis (2x/tahun).` };
  }

  const ticketCost = Math.max(0, Math.round(Number(opts.ticketCost) || 0));
  if (ticketCost > 0) {
    const sp = spendLiquidMoney(state, 'Hiburan & Hadiah', `Tiket ${fishTitle}`, ticketCost, { mandatory: false });
    if (!sp?.ok) {
      return { ok: false, msg: sp?.msg || `Dana tunai/bank tidak cukup untuk tiket ${fishTitle} (${rp(ticketCost)}).` };
    }
  }

  const rng = getRng(state);
  const year = currentYear(state);
  const isAuto = Boolean(opts.auto);
  let hits = Math.max(0, Math.min(3, Number(opts.hits) || 0));
  let perfects = Math.max(0, Math.min(hits, Number(opts.perfects) || 0));

  if (isAuto) {
    const focus = ((state.char?.hidden?.disiplin ?? 50) + (state.char?.stats?.kecerdasan ?? 50)) / 2;
    const hitChance = clamp(0.45 + (focus / 220), 0.4, 0.86);
    hits = 0;
    perfects = 0;
    for (let i = 0; i < 3; i++) {
      if (rng.chance(hitChance)) {
        hits += 1;
        if (rng.chance(0.32)) perfects += 1;
      }
    }
  }

  let tier = 0;
  if (perfects >= 2 || (perfects >= 1 && hits >= 3)) tier = 4;
  else if (hits >= 3 || (perfects >= 1 && hits >= 2)) tier = 3;
  else if (hits === 2) tier = 2;
  else if (hits === 1) tier = 1;

  const catchItem = FISHING_CATCH_CATALOG.find((c) => c.tier === tier) || FISHING_CATCH_CATALOG[0];
  const prizeCash = catchItem.baseCash > 0 ? eraCost(catchItem.baseCash, year) : 0;

  bumpQuota(state.quotas.act, 'fishing');
  if (prizeCash > 0) {
    addIncome(state, 'Hiburan & Hadiah', `Hadiah ${fishTitle} (${catchItem.name})`, prizeCash);
  }
  applyStatDelta(state, {
    kebahagiaan: catchItem.happy,
    stres: catchItem.stress
  });

  const modeTag = isAuto ? 'Auto Mancing' : `Strike ${hits}/3${perfects > 0 ? ` (${perfects} sempurna)` : ''}`;
  const cashNote = prizeCash > 0 ? ` dan membawa pulang hadiah ${rp(prizeCash)}` : '';
  addLog(state, `Aku ikut ${fishTitle} (${modeTag}) dan mendapatkan ${catchItem.name}${cashNote}.`, { tone: tier >= 2 ? 'good' : 'normal' });

  return {
    ok: true,
    activityLabel: fishTitle,
    cost: ticketCost,
    auto: isAuto,
    hits,
    perfects,
    catchItem,
    prizeCash,
    happyDelta: catchItem.happy,
    stressDelta: catchItem.stress,
    resultCard: {
      title: `${catchItem.ico} ${catchItem.name}`,
      ribbonTone: tier >= 3 ? 'mint' : tier >= 1 ? 'cyan' : 'amber',
      body: `${catchItem.flavor}${prizeCash > 0 ? ` Hadiah tunai: ${rp(prizeCash)}.` : ''}`,
      barLabel: 'Kebahagiaan',
      barValue: state.char?.stats?.kebahagiaan ?? 60
    }
  };
}


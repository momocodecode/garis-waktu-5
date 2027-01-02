import { CITIES, STRATA, RELIGIONS, BALI_CASTES, getCity, getEraInfo, eraCost, rp } from '../data/eras.js?v=v45';
import { ADULT_JOBS } from '../data/career-assets-data.js?v=v45';
import {
  pickRandomName, pickGivenName, pickNameProfile, getNameNickname, NPC_TRAITS, PARENTING_STYLES, PARENT_JOBS,
  SKIN_TONES, HAIR_COLORS, HAIR_STYLES
} from '../data/names.js?v=v45';
import { SeededRNG, clamp } from './rng.js?v=v45';
import { addLog } from './journal.js?v=v45';
import { DEFAULT_IQ_MIN, DEFAULT_IQ_MAX } from './quiz-assist.js?v=v45';
import { ensureCausalState, grantTrait } from './causal-engine.js?v=v45';
import { ensureFitnessState } from './fitness-engine.js?v=v45';
import {
  resolveFamilyDynamic,
  getFamilyDynamicById,
  getFamilyDynamicNarrative
} from '../data/family-dynamics-data.js?v=v45';
import {
  generateRandomAvatar,
  inheritAvatar,
  generateParentAvatarFromChild,
  migrateLegacyAvatar,
  normalizeAvatarConfig,
  avatarConfigToLegacy
} from './avatar-v2-engine.js?v=v45';

const TALENT_KEYS = ['logika', 'bahasa', 'seni', 'musik', 'olahraga', 'sosial', 'keterampilan'];

export function createAvatar(rng, gender, opts = {}) {
  const skin = opts.skin || rng.pick(SKIN_TONES).id;
  const hairColor = opts.hairColor || (rng.chance(0.8) ? 'hitam' : rng.pick(HAIR_COLORS.slice(0, 3)).id);
  const hairStyle = opts.hairStyle || (gender === 'P' ? rng.pick(['lurus', 'ikal', 'panjang']) : rng.pick(['cepak', 'lurus', 'ikal']));
  const headgear = opts.headgear || 'none';
  return {
    skin,
    hairColor,
    hairStyle,
    headgear,
    glasses: Boolean(opts.glasses),
    facialHair: false,
    mole: rng.chance(0.25)
  };
}

function makeTalentGenes(rng) {
  const out = {};
  for (const k of TALENT_KEYS) out[k] = rng.int(18, 88);
  return out;
}

function inheritTalents(rng, dadGenes, momGenes) {
  const isProdigy = rng.chance(0.06);
  const talents = {};
  const prodigyKey = isProdigy ? rng.pick(TALENT_KEYS) : null;
  for (const k of TALENT_KEYS) {
    const avg = Math.round(((dadGenes[k] || 50) + (momGenes[k] || 50)) / 2);
    let pot = clamp(avg + rng.int(-24, 24), 10, 96);
    if (k === prodigyKey) pot = rng.int(90, 99);
    talents[k] = { potential: pot, skill: rng.int(2, 10), revealed: false };
  }
  return talents;
}

export function createNpc(rng, cfg) {
  const gender = cfg.gender || (rng.chance(0.5) ? 'L' : 'P');
  const year = cfg.birthYear || 1995;
  const generatedProfile = cfg.name
    ? null
    : pickNameProfile(rng, gender, year, {
      cityId: cfg.cityId || null,
      religion: cfg.religion || null,
      culture: cfg.culture || null,
      usedNames: cfg.usedNames || null,
      birthOrder: cfg.birthOrder,
      caste: cfg.caste || null,
      familySurname: cfg.familySurname || null
    });
  const finalName = cfg.name || generatedProfile.fullName;
  const finalNickname = cfg.nickname || generatedProfile?.nickname || getNameNickname(finalName, rng);
  return {
    id: cfg.id || `npc_${Math.floor(rng.next() * 1e9)}`,
    name: finalName,
    nickname: finalNickname,
    gender,
    role: cfg.role || 'Teman',
    classRole: cfg.classRole || null,
    originRegion: cfg.originRegion || cfg.cityId || null,
    culture: cfg.culture || generatedProfile?.culture || null,
    isLegacyFriend: Boolean(cfg.isLegacyFriend),
    simulatedScore: typeof cfg.simulatedScore === 'number' ? cfg.simulatedScore : null,
    group: cfg.group || 'friends',
    inRelasi: cfg.inRelasi !== undefined
      ? Boolean(cfg.inRelasi)
      : !['classmates', 'teachers', 'coworkers'].includes(cfg.group || 'friends'),
    age: cfg.age ?? 20,
    ...(cfg.birthYear != null ? { birthYear: cfg.birthYear } : {}),
    alive: true,
    causeOfDeath: null,
    job: cfg.job || 'Pelajar',
    monthlySalary: cfg.monthlySalary ?? ((cfg.age ?? 20) >= 22 && cfg.group !== 'pets' ? eraCost(rng.int(2800000, 7500000), year) : 0),
    savings: cfg.savings ?? ((cfg.age ?? 20) >= 22 && cfg.group !== 'pets' ? eraCost(rng.int(5000000, 65000000), year) : 0),
    financeShared: cfg.financeShared ?? (cfg.group === 'parents'),
    careerYears: cfg.careerYears ?? 0,
    careerLevel: cfg.careerLevel || 'Reguler',
    cityId: cfg.cityId || 'madiun',
    religion: cfg.religion || generatedProfile?.religion || 'Islam',
    strata: cfg.strata || 'menengah',
    caste: cfg.caste || generatedProfile?.caste || null,
    trait: cfg.trait || rng.pick(NPC_TRAITS),
    openMinded: cfg.openMinded ?? rng.int(25, 85),
    religiosity: cfg.religiosity ?? rng.int(25, 88),
    craziness: cfg.craziness ?? rng.int(10, 75),
    professionalism: cfg.professionalism ?? rng.int(35, 90),
    popularity: cfg.popularity ?? rng.int(25, 85),
    stress: cfg.stress ?? rng.int(15, 55),
    closeness: cfg.closeness ?? rng.int(55, 88),
    trust: cfg.trust ?? rng.int(55, 85),
    respect: cfg.respect ?? rng.int(50, 82),
    utangBudi: cfg.utangBudi ?? 0,
    reconcileScore: 0,
    abandoned: false,
    isBestFriend: false,
    isEnemy: false,
    isFamilyPet: Boolean(cfg.isFamilyPet),
    petSpecies: cfg.petSpecies || null,
    illness: null,
    illnessYears: 0,
    lastContactAge: cfg.lastContactAge ?? 0,
    dependentCount: cfg.dependentCount ?? 0,
    traitHistory: Array.isArray(cfg.traitHistory) ? cfg.traitHistory : [],
    lastTraitChangeYear: cfg.lastTraitChangeYear ?? null,
    genes: cfg.genes || makeTalentGenes(rng),
    ...(() => {
      const npcAge = cfg.age ?? 20;
      const npcRel = cfg.religion || generatedProfile?.religion || 'Islam';
      const legacyAv = cfg.avatar || createAvatar(rng, gender);
      if (cfg.group === 'pets' || cfg.petSpecies) {
        return {
          avatar: legacyAv,
          avatarConfig: null
        };
      }
      const avSeed = `${finalName}|${gender}|${npcAge}|${rng.state}`;
      let avCfg;
      if (cfg.avatarConfig && cfg.avatarConfig.v === 2) {
        avCfg = normalizeAvatarConfig(cfg.avatarConfig);
      } else if (cfg.avatar) {
        avCfg = migrateLegacyAvatar(cfg.avatar, {
          age: npcAge,
          gender,
          religion: npcRel,
          seed: avSeed
        });
      } else {
        avCfg = generateRandomAvatar({
          age: npcAge,
          gender,
          religion: npcRel,
          seed: avSeed
        });
      }
      return {
        avatar: cfg.avatar ? legacyAv : { ...legacyAv, ...avatarConfigToLegacy(avCfg) },
        avatarConfig: avCfg
      };
    })(),
    memories: cfg.memories || [],
    discoveredTastes: cfg.discoveredTastes && typeof cfg.discoveredTastes === 'object' ? { ...cfg.discoveredTastes } : {},
    autoMaintain: ['mati', 'santai', 'hangat'].includes(cfg.autoMaintain) ? cfg.autoMaintain : 'mati',
    lastInteraction: cfg.lastInteraction || null,
    interactionsThisYear: Number(cfg.interactionsThisYear || 0)
  };
}

export function createNewGame(config = {}) {
  const seed = config.seed || Date.now();
  const rng = new SeededRNG(seed);

  const gender = config.gender || (rng.chance(0.5) ? 'L' : 'P');
  const birthYear = config.birthYear ? clamp(Number(config.birthYear), 1970, 2030) : 2026;
  const birthCities = CITIES.filter((c) => c.birthSelectable !== false);
  const city = getCity(config.cityId || rng.pick(birthCities.length ? birthCities : CITIES).id);
  const strataObj = STRATA.find((s) => s.id === config.strata) || rng.pick(STRATA);
  const religion = config.religion || (city.isBali ? 'Hindu' : rng.pick(['Islam', 'Islam', 'Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha']));
  const caste = city.isBali ? (config.caste || rng.pick(BALI_CASTES)) : null;
  const isRoyal = Boolean(config.isRoyal) || ((city.hasKeraton || city.isBali) && strataObj.id === 'konglomerat');
  const usedFamilyNames = new Set();
  const charNameProfile = (config.name && config.name.trim())
    ? null
    : pickNameProfile(rng, gender, birthYear, { cityId: city.id, religion, caste, usedNames: usedFamilyNames });
  const name = (config.name && config.name.trim()) ? config.name.trim() : charNameProfile.fullName;
  usedFamilyNames.add(name.toLowerCase());
  const rawParts = name.split(/\s+/).filter(Boolean);
  const rawLast = rawParts.length >= 2 ? rawParts[rawParts.length - 1] : '';
  const validManualSurname = /^[A-Za-zÀ-ÿ.'-]{2,}$/.test(rawLast) ? rawLast : null;
  let surname = charNameProfile?.surname || validManualSurname || null;
  let familyCulture = charNameProfile?.culture || (city.isBali ? 'bali' : null);

  const dynRng = new SeededRNG((Number(seed) ^ 0x51a7b3d9) >>> 0);
  const familyDynamicObj = resolveFamilyDynamic(strataObj.id, config.familyDynamic || '', dynRng);
  const dynProfile = familyDynamicObj?.parentProfile || null;
  const dynMod = familyDynamicObj?.statModifiers || null;

  const baseParenting = rng.pick(PARENTING_STYLES);
  const parenting = config.parenting
    || (dynProfile?.parentingBias?.length && dynRng.chance(0.8) ? dynRng.pick(dynProfile.parentingBias) : baseParenting);
  const baseHousing = strataObj.id === 'miskin' ? 'kontrak' : strataObj.id === 'menengah_bawah' ? rng.pick(['kontrak', 'numpang_mertua']) : 'rumah_sendiri';
  const housing = config.housing || dynProfile?.housingBias || baseHousing;
  const harmony = config.harmony || rng.pick(['akur', 'akur', 'sering_ribut', 'ldr']);
  const birthCond = config.birthCond || (rng.chance(0.82) ? 'sehat' : rng.pick(['prematur', 'alergi_bawaan']));
  const mode = config.mode || 'santai';

  const dadGenes = makeTalentGenes(rng);
  const momGenes = makeTalentGenes(rng);
  const baseDadJobObj = rng.pick(PARENT_JOBS[strataObj.id]);
  const baseMomWorks = !rng.chance(0.42);
  const baseMomJobObj = baseMomWorks ? rng.pick(PARENT_JOBS[strataObj.id]) : { title: 'Ibu Rumah Tangga', salary: 0 };
  const hasDynJobs = Boolean(dynProfile?.parentJobs && dynProfile.parentJobs.length > 0);
  const dadJobObj = hasDynJobs ? dynRng.pick(dynProfile.parentJobs) : baseDadJobObj;
  const momWorks = typeof dynProfile?.momWorksChance === 'number' ? dynRng.chance(dynProfile.momWorksChance) : baseMomWorks;
  const momJobObj = momWorks ? (hasDynJobs ? dynRng.pick(dynProfile.parentJobs) : baseMomJobObj) : { title: 'Ibu Rumah Tangga', salary: 0 };
  const dadJob = dadJobObj.title;
  const momJob = momJobObj.title;
  const dadSalary = eraCost(dadJobObj.salary, birthYear);
  const momSalary = momWorks ? eraCost(momJobObj.salary, birthYear) : 0;

  const pickParentTrait = () => (
    dynProfile?.preferredTraits?.length && dynRng.chance(0.85)
      ? dynRng.pick(dynProfile.preferredTraits)
      : dynRng.pick(NPC_TRAITS)
  );
  const openBase = clamp(Math.max(15, 100 - city.conservative + rng.int(-20, 20)) + (dynProfile?.openMindedBonus || 0), 10, 95);
  const relBase = clamp(city.conservative + rng.int(-15, 20) + (dynProfile?.religiosityBonus || 0), 15, 95);
  const parentStressBonus = Number(dynProfile?.stressBonus || 0);
  const parentCloseBonus = Number(dynProfile?.closenessBonus || 0);
  const parentDepBonus = Math.max(0, Number(dynProfile?.dependentCountBonus || 0));

  const dadNameProf = pickNameProfile(rng, 'L', birthYear - 28, {
    cityId: city.id, religion, culture: familyCulture, familySurname: surname, caste, birthOrder: rng.int(0, 2), usedNames: usedFamilyNames
  });
  if (!surname) surname = dadNameProf.surname;
  if (!familyCulture) familyCulture = dadNameProf.culture;
  const dad = createNpc(rng, {
    id: 'npc_ayah',
    name: dadNameProf.fullName,
    nickname: dadNameProf.nickname,
    culture: dadNameProf.culture,
    gender: 'L',
    role: 'Ayah',
    group: 'parents',
    age: rng.int(24, 38),
    job: dadJob,
    monthlySalary: dadSalary,
    savings: eraCost(Math.round(strataObj.parentCap * (0.9 + rng.next() * 1.4)), birthYear),
    financeShared: true,
    careerYears: rng.int(2, 12),
    careerLevel: strataObj.id === 'atas' || strataObj.id === 'konglomerat' ? 'Senior' : 'Reguler',
    cityId: city.id,
    religion,
    strata: strataObj.id,
    caste,
    openMinded: clamp(openBase + rng.int(-12, 12)),
    religiosity: clamp(relBase + rng.int(-12, 12)),
    stress: clamp((strataObj.id === 'miskin' ? rng.int(45, 72) : rng.int(20, 50)) + parentStressBonus, 5, 95),
    closeness: clamp((parenting === 'hangat' ? rng.int(75, 92) : parenting === 'cuek' ? rng.int(45, 65) : rng.int(58, 78)) + parentCloseBonus, 20, 98),
    dependentCount: parentDepBonus,
    genes: dadGenes
  });
  dad.trait = pickParentTrait();

  const momNameProf = pickNameProfile(rng, 'P', birthYear - 25, {
    cityId: city.id, religion, culture: familyCulture, caste, birthOrder: rng.int(0, 2), usedNames: usedFamilyNames
  });
  const mom = createNpc(rng, {
    id: 'npc_ibu',
    name: momNameProf.fullName,
    nickname: momNameProf.nickname,
    culture: momNameProf.culture,
    gender: 'P',
    role: 'Ibu',
    group: 'parents',
    age: rng.int(22, 35),
    job: momJob,
    monthlySalary: momSalary,
    savings: eraCost(Math.round(strataObj.parentCap * (0.4 + rng.next() * 0.8)), birthYear),
    financeShared: true,
    careerYears: momWorks ? rng.int(1, 10) : 0,
    careerLevel: momWorks ? 'Reguler' : 'Rumah Tangga',
    cityId: city.id,
    religion,
    strata: strataObj.id,
    caste,
    openMinded: clamp(openBase + rng.int(-10, 15)),
    religiosity: clamp(relBase + rng.int(-10, 15)),
    stress: clamp((strataObj.id === 'miskin' ? rng.int(48, 76) : rng.int(24, 52)) + parentStressBonus, 5, 95),
    closeness: clamp((parenting === 'hangat' ? rng.int(80, 95) : parenting === 'cuek' ? rng.int(50, 70) : rng.int(65, 85)) + parentCloseBonus, 20, 98),
    dependentCount: parentDepBonus,
    genes: momGenes,
    avatar: createAvatar(rng, 'P', { headgear: religion === 'Islam' && rng.chance(0.55) ? 'hijab' : 'none' })
  });
  mom.trait = pickParentTrait();

  // Acak komposisi keluarga inti & rumah tangga (bisa lengkap atau orang tua tunggal, plus nenek/kakek/om/tante)
  const npcs = [];
  const familyRoll = rng.next();
  const isSingleMom = familyRoll < 0.16;
  const isSingleDad = familyRoll >= 0.16 && familyRoll < 0.23;

  dad.inHousehold = true;
  mom.inHousehold = true;
  if (!isSingleMom) npcs.push(dad);
  if (!isSingleDad) npcs.push(mom);
  const actualDad = isSingleMom ? null : dad;
  const actualMom = isSingleDad ? null : mom;

  // Optional Kakak (0–2)
  const siblingCount = rng.chance(0.55) ? (rng.chance(0.28) ? 2 : 1) : 0;
  for (let si = 0; si < siblingCount; si++) {
    const sGender = rng.chance(0.5) ? 'L' : 'P';
    const sibProf = pickNameProfile(rng, sGender, birthYear - (3 + si * 2), {
      cityId: city.id, religion, culture: familyCulture, familySurname: surname, caste, birthOrder: si, usedNames: usedFamilyNames
    });
    const sibAge = rng.int(2 + si * 2, 5 + si * 2);
    const sibAvatarCfg = inheritAvatar(dad.avatarConfig, mom.avatarConfig, {
      gender: sGender,
      age: sibAge,
      religion,
      seed: `${sibProf.fullName}|${sGender}|${sibAge}|${rng.state}`
    });
    npcs.push(createNpc(rng, {
      id: `npc_kakak_${si + 1}`,
      name: sibProf.fullName,
      nickname: sibProf.nickname,
      culture: sibProf.culture,
      gender: sGender,
      role: sGender === 'L' ? 'Kakak Laki-laki' : 'Kakak Perempuan',
      group: 'siblings',
      age: sibAge,
      job: 'Anak-anak',
      inHousehold: true,
      cityId: city.id,
      religion,
      strata: strataObj.id,
      caste,
      closeness: rng.int(58, 86),
      avatarConfig: sibAvatarCfg
    }));
  }

  // Optional Nenek / Kakek serumah (sering di Indonesia)
  if (rng.chance(0.42)) {
    const gmProf = pickNameProfile(rng, 'P', birthYear - 54, {
      cityId: city.id, religion, culture: familyCulture, caste, birthOrder: rng.int(0, 3), usedNames: usedFamilyNames
    });
    npcs.push(createNpc(rng, {
      id: 'npc_nenek',
      name: gmProf.fullName,
      nickname: gmProf.nickname,
      culture: gmProf.culture,
      gender: 'P',
      role: 'Nenek',
      group: 'grandparents',
      age: rng.int(52, 68),
      job: 'Pensiunan / Ibu Rumah Tangga',
      monthlySalary: rng.chance(0.4) ? eraCost(1600000, birthYear) : 0,
      savings: eraCost(rng.int(12000000, 60000000), birthYear),
      inHousehold: rng.chance(0.65),
      cityId: city.id,
      religion,
      strata: strataObj.id,
      caste,
      closeness: rng.int(68, 92),
      avatar: createAvatar(rng, 'P', { headgear: religion === 'Islam' && rng.chance(0.6) ? 'hijab' : 'none' })
    }));
  }
  if (rng.chance(0.26)) {
    const gpProf = pickNameProfile(rng, 'L', birthYear - 58, {
      cityId: city.id, religion, culture: familyCulture, familySurname: surname, caste, birthOrder: rng.int(0, 2), usedNames: usedFamilyNames
    });
    npcs.push(createNpc(rng, {
      id: 'npc_kakek',
      name: gpProf.fullName,
      nickname: gpProf.nickname,
      culture: gpProf.culture,
      gender: 'L',
      role: 'Kakek',
      group: 'grandparents',
      age: rng.int(55, 72),
      job: 'Pensiunan',
      monthlySalary: rng.chance(0.45) ? eraCost(2200000, birthYear) : 0,
      savings: eraCost(rng.int(15000000, 75000000), birthYear),
      inHousehold: rng.chance(0.55),
      cityId: city.id,
      religion,
      strata: strataObj.id,
      caste,
      closeness: rng.int(64, 88),
      avatar: createAvatar(rng, 'L', { headgear: religion === 'Islam' && rng.chance(0.5) ? 'peci' : 'none' })
    }));
  }

  // Optional Om / Tante
  if (rng.chance(0.36)) {
    const omProf = pickNameProfile(rng, 'L', birthYear - 24, {
      cityId: city.id, religion, culture: familyCulture, familySurname: surname, caste, birthOrder: rng.int(1, 3), usedNames: usedFamilyNames
    });
    npcs.push(createNpc(rng, {
      id: 'npc_om',
      name: omProf.fullName,
      nickname: omProf.nickname,
      culture: omProf.culture,
      gender: 'L',
      role: 'Om',
      group: 'extended',
      age: rng.int(21, 36),
      job: rng.pick(PARENT_JOBS[strataObj.id]).title,
      inHousehold: rng.chance(0.45),
      cityId: city.id,
      religion,
      strata: strataObj.id,
      caste,
      closeness: rng.int(52, 82)
    }));
  }
  if (rng.chance(0.36)) {
    const tnProf = pickNameProfile(rng, 'P', birthYear - 22, {
      cityId: city.id, religion, culture: familyCulture, caste, birthOrder: rng.int(1, 3), usedNames: usedFamilyNames
    });
    npcs.push(createNpc(rng, {
      id: 'npc_tante',
      name: tnProf.fullName,
      nickname: tnProf.nickname,
      culture: tnProf.culture,
      gender: 'P',
      role: 'Tante',
      group: 'extended',
      age: rng.int(20, 35),
      job: rng.pick(PARENT_JOBS[strataObj.id]).title,
      inHousehold: rng.chance(0.45),
      cityId: city.id,
      religion,
      strata: strataObj.id,
      caste,
      closeness: rng.int(55, 84)
    }));
  }

  // Optional family pet
  if (rng.chance(0.38)) {
    const sp = rng.pick(['Kucing Kampung', 'Burung Kenari', 'Ikan Cupang']);
    npcs.push(createNpc(rng, {
      id: 'npc_pet_keluarga',
      name: rng.pick(['Mochi', 'Oyen', 'Ciko', 'Belang', 'Bubu']),
      gender: rng.chance(0.5) ? 'L' : 'P',
      role: sp,
      group: 'pets',
      age: rng.int(1, 3),
      job: 'Hewan Peliharaan',
      isFamilyPet: true,
      petSpecies: sp,
      closeness: rng.int(65, 88)
    }));
  }

  // Realistic BPJS / Healthcare status tied to parent job, economy, and traits
  const era = getEraInfo(birthYear);
  const ppuJobRe = /(PNS|Guru|Bank|Manajer|Direktur)/;
  const activeParentJobs = [actualDad ? dadJob : '', actualMom ? momJob : ''].filter(Boolean);
  const activeParentTraits = [actualDad?.trait, actualMom?.trait].filter(Boolean);
  let bpjsStatus = 'tidak_punya';
  if (activeParentJobs.some((j) => ppuJobRe.test(j))) {
    bpjsStatus = 'ppu';
  } else if (strataObj.id === 'atas' || strataObj.id === 'konglomerat') {
    bpjsStatus = 'mandiri_aktif';
  } else if (strataObj.id === 'menengah') {
    bpjsStatus = rng.chance(0.65) ? 'mandiri_aktif' : 'menunggak';
  } else {
    // Miskin / Menengah bawah: NOT automatically free! Depends on active parent traits
    const badTrait = activeParentTraits.some((t) => ['gengsian', 'cuek', 'pelit'].includes(t));
    bpjsStatus = !badTrait && rng.chance(0.35) ? 'pbi_aktif' : rng.chance(0.45) ? 'menunggak' : 'tidak_punya';
  }

  const orientPreset = config.orientation && config.orientation !== 'alami'
    ? config.orientation
    : (rng.chance(0.88) ? 'Heteroseksual' : rng.pick(['Gay/Lesbian', 'Biseksual', 'Aseksual']));

  const quiz = config.quizResult || null;
  const initSmarts = quiz ? clamp(quiz.smarts, 30, 96) : clamp(rng.int(45, 78) + Math.round((city.eduBonus || 0) * 0.4));
  const initIq = quiz ? clamp(quiz.iq, 80, 148) : rng.int(DEFAULT_IQ_MIN, DEFAULT_IQ_MAX);
  const initTalents = inheritTalents(rng, dadGenes, momGenes);
  if (city.talentBoost && typeof city.talentBoost === 'object') {
    if (typeof city.talentBoost.key === 'string' && initTalents[city.talentBoost.key]) {
      const val = Number(city.talentBoost.val) || 0;
      initTalents[city.talentBoost.key].potential = clamp(initTalents[city.talentBoost.key].potential + val, 15, 99);
    } else {
      for (const [tk, boost] of Object.entries(city.talentBoost)) {
        if (initTalents[tk] && typeof boost === 'number') {
          initTalents[tk].potential = clamp(initTalents[tk].potential + boost, 15, 99);
        }
      }
    }
  }
  if (quiz && quiz.talentBonusMap) {
    for (const [tk, delta] of Object.entries(quiz.talentBonusMap)) {
      if (initTalents[tk]) {
        initTalents[tk].potential = clamp(initTalents[tk].potential + Math.round(delta * 0.85), 15, 99);
        initTalents[tk].revealed = false; // Tetap kejutan!
      }
    }
  }

  const state = {
    versiData: 8,
    rngState: rng.state,
    journalCounter: 1,
    meta: {
      mode,
      timeMachineLeft: mode === 'santai' ? 3 : 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      generation: config.generation || 1,
      recentJournalKeys: []
    },
    char: {
      name,
      gender,
      birthYear,
      age: 0,
      ageMonths: 0,
      alive: true,
      causeOfDeath: null,
      cityId: city.id,
      originCityId: city.id,
      country: 'Indonesia',
      abroadCity: null,
      strata: strataObj.id,
      familyDynamic: familyDynamicObj?.id || null,
      familyDynamicTags: familyDynamicObj ? [...familyDynamicObj.eventTags] : [],
      familyProfile: dynProfile ? {
        strictness: dynProfile.strictness,
        support: dynProfile.support,
        academicPressure: dynProfile.academicPressure,
        sandwichLoad: dynProfile.sandwichLoad
      } : null,
      caste,
      isRoyal,
      religion,
      religionHistory: [religion],
      kkStatus: 'tercatat', // tercatat | dicoret | mandiri
      bpjsStatus, // ppu | mandiri_aktif | pbi_aktif | menunggak | tidak_punya
      orientation: orientPreset,
      orientationRevealed: config.orientation && config.orientation !== 'alami',
      outStatus: 'tersembunyi', // tersembunyi | sebagian | penuh
      genderIdentity: gender === 'L' ? 'Laki-laki' : 'Perempuan',
      parenting,
      housing,
      harmony,
      birthCond,
      ...(() => {
        const legacyAv = createAvatar(rng, gender, config.avatar || {});
        const charSeed = `${name}|${gender}|${seed}|${rng.state}`;
        const hasCustomAvatar = Boolean(
          (config.avatarConfig && config.avatarConfig.v === 2)
          || (config.avatar && (config.avatar.skin || config.avatar.hairColor || config.avatar.headgear || config.avatar.hairStyle))
        );
        let charAvCfg;
        if (config.avatarConfig && config.avatarConfig.v === 2) {
          charAvCfg = normalizeAvatarConfig(config.avatarConfig);
        } else {
          const inherited = inheritAvatar(dad.avatarConfig, mom.avatarConfig, {
            gender,
            age: 0,
            religion,
            seed: charSeed
          });
          // Terapkan pilihan kulit/rambut dari layar kelahiran (bila dipilih pemain) di atas gen warisan
          if (config.avatar && (config.avatar.skin || config.avatar.hairColor || config.avatar.headgear || config.avatar.hairStyle)) {
            const migratedOverrides = migrateLegacyAvatar(config.avatar, { age: 0, gender, religion, seed: charSeed });
            if (config.avatar.skin) inherited.genes.skinTone = migratedOverrides.genes.skinTone;
            if (config.avatar.hairColor) inherited.genes.hairColor = migratedOverrides.genes.hairColor;
            if (config.avatar.hairStyle) {
              inherited.style.haircut = migratedOverrides.style.haircut;
              inherited.genes.hairTexture = migratedOverrides.genes.hairTexture;
            }
            if (config.avatar.headgear) inherited.style.headwear = migratedOverrides.style.headwear;
          }
          charAvCfg = normalizeAvatarConfig(inherited);
        }
        // Selaraskan genetik Ayah, Ibu & Kakak agar satu keluarga tampak mirip secara biologis
        if (hasCustomAvatar) {
          dad.avatarConfig = generateParentAvatarFromChild(charAvCfg, {
            gender: 'L',
            age: dad.age,
            religion,
            seed: `dad_align|${dad.name}|${seed}`
          });
          dad.avatar = { ...dad.avatar, ...avatarConfigToLegacy(dad.avatarConfig) };
          const momAligned = generateParentAvatarFromChild(charAvCfg, {
            gender: 'P',
            age: mom.age,
            religion,
            seed: `mom_align|${mom.name}|${seed}`
          });
          if (mom.avatar?.headgear === 'hijab' && !String(momAligned.style.headwear || '').startsWith('hijab_')) {
            momAligned.style.headwear = 'hijab_segiempat';
          }
          mom.avatarConfig = momAligned;
          mom.avatar = { ...mom.avatar, ...avatarConfigToLegacy(mom.avatarConfig) };
          npcs.filter((n) => n.group === 'siblings').forEach((sib, idx) => {
            sib.avatarConfig = inheritAvatar(dad.avatarConfig, mom.avatarConfig, {
              gender: sib.gender,
              age: sib.age,
              religion,
              seed: `sib_align|${sib.name}|${idx}|${seed}`
            });
            sib.avatar = { ...sib.avatar, ...avatarConfigToLegacy(sib.avatarConfig) };
          });
        }
        return {
          avatar: { ...legacyAv, ...avatarConfigToLegacy(charAvCfg), ...(config.avatar || {}) },
          avatarConfig: charAvCfg
        };
      })(),
      stats: {
        kebahagiaan: clamp(rng.int(64, 88) + (dynMod?.stats?.kebahagiaan || 0), 0, 100),
        kesehatan: clamp((birthCond === 'prematur' ? rng.int(55, 72) : rng.int(74, 94)) + Math.round((city.healthDelta || 0) * 1.5) + (dynMod?.stats?.kesehatan || 0), 0, 100),
        kecerdasan: clamp(initSmarts + (dynMod?.stats?.kecerdasan || 0), 0, 100),
        penampilan: clamp(rng.int(42, 84) + (dynMod?.stats?.penampilan || 0), 0, 100)
      },
      hidden: {
        disiplin: clamp(rng.int(35, 65) + (dynMod?.hidden?.disiplin || 0), 0, 100),
        stres: clamp(8 + (dynMod?.hidden?.stres || 0), 0, 100),
        keberuntungan: clamp(rng.int(30, 75) + (dynMod?.hidden?.keberuntungan || 0), 0, 100),
        empati: clamp(rng.int(40, 75) + (dynMod?.hidden?.empati || 0), 0, 100),
        integritas: clamp(rng.int(55, 85) + (dynMod?.hidden?.integritas || 0), 0, 100),
        keimanan: clamp(relBase - rng.int(5, 20) + (dynMod?.hidden?.keimanan || 0), 0, 100),
        ketenaran: clamp(0 + (dynMod?.hidden?.ketenaran || 0), 0, 100),
        atletisme: clamp(rng.int(30, 65) + (dynMod?.hidden?.atletisme || 0), 0, 100),
        kreativitas: clamp(rng.int(35, 72) + (dynMod?.hidden?.kreativitas || 0), 0, 100),
        kelekatan: clamp(60 + (dynMod?.hidden?.kelekatan || 0), 0, 100)
      },
      reputation: {
        keluarga: clamp(72 + (dynMod?.reputation?.keluarga || 0), 0, 100),
        sekolahKantor: clamp(60 + (dynMod?.reputation?.sekolahKantor || 0), 0, 100),
        kampung: clamp(62 + (dynMod?.reputation?.kampung || 0), 0, 100)
      },
      iq: clamp(initIq + (dynMod?.iqDelta || 0), 70, 160),
      usedEvents: [],
      eventCooldowns: {},
      questionCooldowns: {},
      lastTwistAge: -10,
      talents: initTalents,
      traits: birthCond === 'alergi_bawaan' ? ['Alergi Bawaan'] : [],
      traitLog: [],
      decisionLog: [],
      habitScore: {
        jujur: 0, licik: 0, disiplin: 0, penunda: 0,
        hemat: 0, boros: 0, peduli: 0, cuek: 0,
        berbakti: 0, mandiri: 0, gengsian: 0, tangguh: 0
      },
      habits: { belajar: 0, olahraga: 0, ibadah: 0, hemat: 0, begadang: 0 },
      illnesses: [],
      addictions: [],
      legalGrievances: [],
      licenses: { ktp: false, ktpYear: null, ktpMissed: false, simC: false, simCTembak: false, simA: false, paspor: false, sims: {}, simFailedYear: {} },
      livingWithParents: true,
      livingChoicePrompted: false,
      jalurPrestasi: false,
      achievements: [],
      skckClean: true,
      inPrison: 0,
      pregnant: false,
      pregnantPartnerId: null,
      pregnantOutOfWedlock: false,
      outOfWedlockStage: 0,
      outOfWedlockExposed: false,
      birthControl: false,
      socialMedia: { active: false, platform: null, followers: 0 },
      willType: 'bagi_rata',
      willHeirId: null,
      avgHealthSum: 80,
      avgHealthCount: 1,
      lastDone: { exercise: 0, studyOrRead: 0, grooming: 0, leisure: 0, worship: 0, social: 0, healthCheck: 0 },
      ownedBooks: [],
      skills: {
        jogging: 0,
        gym: 0,
        meditation: 0,
        gardening: 0,
        martial: {},
        instruments: {},
        cooking: {},
        otherCourses: {}
      },
      languages: {
        inggris: clamp(Math.round((initTalents.bahasa?.potential || 45) * 0.14) + (dynMod?.englishDelta || 0), 2, 100),
        jepang: 0,
        korea: 0,
        mandarin: 0,
        jerman_arab: 0
      },
      brainrotStreak: 0,
      brainrotReadThisYear: false,
      activeDeals: [],
      cheatedCount: 0,
      flags: [],
      annualStatGain: {}
    },
    plans: {
      pinnedIds: [],
      extraLangFocus: null,
      registrations: {},
      completedIds: []
    },
    weeklySchedule: {
      version: 2, tidur: 56, belajar_mandiri: 10, les: 0, ekskul: 5, keluarga: 7, teman: 7, ibadah: 5, olahraga: 5, hobi: 5, kursus: 0, kerja_sampingan: 0, kursusTarget: null
    },
    edu: {
      statusAktif: 'belum_sekolah',
      jenjangAktif: 'Belum Sekolah',
      ijazahTertinggi: 'Belum Ada',
      ijazahList: [],
      institusi: null,
      kelasAtauSemester: 0,
      degreeLevel: null,
      studyYear: 0,
      targetDurationYears: 0,
      studyMode: 'penuh_waktu',
      workWhileStudy: false,
      peminatanAtauJurusan: null,
      nilaiRapor: 0,
      ipk: 0,
      keaktifanPaud: 0,
      popularitas: 50,
      poinBK: 0,
      region: 'DOMESTIC',
      country: 'Indonesia',
      fundingType: 'mandiri',
      bondRule: 'none',
      bondStatus: 'none',
      bondYearsLeft: 0,
      bondTotalDisbursed: 0,
      livingAllowanceYearly: 0,
      homesick: 0,
      permitYearsUsed: 0,
      permitYearsLeft: 0,
      tuitionDiscountRatio: 0,
      entryYear: null,
      pendingAbroadGradDecision: null,
      tuitionArrears: null,
      gapYear: { aktif: false, tahunKe: 0, sisaPTN: 3, alasan: null },
      beasiswa: { aktif: false, nama: null, jenis: null, fundingType: null, cakupan: null, syaratMin: 0, peringatan: 0 },
      lesAktif: [],
      lastYearLes: [],
      lastYearLesYear: null,
      ekskulAktif: [],
      ekskulLevels: {},
      riwayatEkskul: [],
      medaliOlimpiade: [],
      kaderisasiAlumni: { aktif: false, nama: null },
      clique: null,
      classmates: [],
      teachers: [],
      yearlyFocus: null,
      classSize: null,
      cutiUsed: 0,
      usedQuizIds: [],
      prevSubjectScores: {},
      lastReportCard: null,
      reportHistory: {},
      olympiadYearResults: {},
      attitudeTracker: { disiplin: 0, tanggungJawab: 0, kejujuran: 0, sopanSantun: 0, kerjaSama: 0 }
    },
    career: {
      jobId: null,
      title: null,
      company: null,
      sector: null,
      cat: null,
      levelIndex: 0,
      ladder: [],
      promoRules: [],
      quizCat: 'korporat',
      salary: 0,
      years: 0,
      postS1WorkYears: 0,
      yearsInLevel: 0,
      performance: 65,
      isAsn: null,
      asnProbation: false,
      golongan: null,
      bup: 58,
      contractLeft: 0,
      isMil: null,
      isPolitik: false,
      fameAtTop: false,
      reqMotor: false,
      coworkers: [],
      partTime: null,
      sideJobYears: 0,
      certifications: [],
      blacklist: [],
      spKantor: 0,
      spCount: 0,
      archetype: null,
      level: 0,
      yearsAtLevel: 0,
      capaian: 65,
      pengaruh: 25,
      integritas: clamp(rng.int(55, 85)),
      industryReputation: 0,
      workIntensity: 'standar',
      meritToken: false,
      poachOffer: null,
      pendingSituation: null,
      pendingChallenge: null,
      actionQuota: 2,
      compReviewUsed: false,
      promoUsed: false,
      lastEvalSummary: null,
      firedLastJob: null,
      history: [],
      businesses: [],
      retired: false,
      pension: 0
    },
    finance: {
      cash: Math.max(0, Math.round(eraCost(strataObj.startCash * 0.15, birthYear) * (dynMod?.cashMult || 1) + (dynMod?.cashDelta || 0))),
      parentBudgetYearly: Math.max(
        eraCost(4000000, birthYear),
        Math.round(Math.max(eraCost(10000000, birthYear) * strataObj.mult, ((actualDad ? dadSalary : 0) + (actualMom ? momSalary : 0)) * 12) * (dynMod?.parentBudgetMult || 1))
      ),
      vehicles: [],
      properties: [],
      goldGrams: 0,
      investments: { deposito: 0, reksadana: 0, saham: 0 },
      loans: [], // { id, label, amount, rate, isPinjol }
      debt: 0,
      lifestyle: 'sederhana',
      ledger: {},
      lastYearSummary: null,
      lastCashflow: { income: 0, expense: 0, net: 0 }
    },
    npcs,
    journal: [],
    modalQueue: [],
    delayedQueue: [],
    pendingPreTurnAnswers: [],
    snapshots: [],
    quotas: { act: {}, npc: {}, npcActionMap: {}, edu: {}, coworker: {}, pet: {}, phone: {}, babyTotal: 0, jobApply: 0, raise: 0, overtime: 0, promo: 0, freelance: 0, boss: 0, studyGame: 0, lesPractice: {}, spendAll: 0, askMoney: {}, reconcile: {} },
    social: { lastResetAge: 0, totalInteractions: 0, categoryCounts: {}, lastAutoReport: [] },
    favorites: ['doctor', 'pray', 'mind_body', 'accessories'],
    stage: { bg: 'kamar_bayi', anim: 'baby', partnerId: actualMom ? 'npc_ibu' : 'npc_ayah', caption: 'Kamar Bayi', collapsed: false }
  };

  // Sinkronkan integritas karier awal dengan integritas karakter
  state.career.integritas = state.char.hidden.integritas;

  // Rich first-person birth paragraph
  const rumahTxt = housing === 'kontrak' ? 'sebuah rumah kontrakan sederhana' : housing === 'numpang_mertua' ? 'rumah keluarga besar kakek-nenek' : 'rumah keluarga sendiri';
  const kakaks = npcs.filter((n) => n.group === 'siblings');
  const extFam = npcs.filter((n) => (n.group === 'grandparents' || n.group === 'extended') && n.inHousehold);
  const pet = npcs.find((n) => n.group === 'pets');

  const parentIntro = (actualDad && actualMom)
    ? `Ayahku ${actualDad.name} (${actualDad.age} th) bekerja sebagai ${actualDad.job} (${dadSalary ? `Rp ${dadSalary.toLocaleString('id-ID')}/bln` : 'tidak tetap'}), sementara ibuku ${actualMom.name} (${actualMom.age} th) adalah ${actualMom.job}${momSalary ? ` (Rp ${momSalary.toLocaleString('id-ID')}/bln)` : ''}.`
    : actualMom
      ? `Aku dibesarkan oleh orang tua tunggal: ibuku ${actualMom.name} (${actualMom.age} th) yang bekerja sebagai ${actualMom.job}${momSalary ? ` (Rp ${momSalary.toLocaleString('id-ID')}/bln)` : ''}.`
      : `Aku dibesarkan oleh orang tua tunggal: ayahku ${actualDad.name} (${actualDad.age} th) yang bekerja sebagai ${actualDad.job} (${dadSalary ? `Rp ${dadSalary.toLocaleString('id-ID')}/bln` : 'tidak tetap'}).`;

  ensureCausalState(state);
  if (initIq >= 115) {
    grantTrait(state, 'cerdas_nalar', { reason: `Hasil tes nalar awal menunjukkan IQ ${initIq}.`, silent: true });
  }

  const dynamicBirthLine = getFamilyDynamicNarrative(familyDynamicObj, 'birth');
  addLog(state,
    `Aku lahir sebagai ${gender === 'L' ? 'bayi laki-laki' : 'bayi perempuan'} bernama ${name} di ${city.name}, ${city.region}. ` +
    `${parentIntro} ` +
    `Kami tinggal di ${rumahTxt} dengan latar keluarga ${strataObj.label.toLowerCase()}${familyDynamicObj ? ` (${familyDynamicObj.name})` : ''} beragama ${religion}${caste ? ` berkasta ${caste}` : ''}.` +
    (dynamicBirthLine ? ` ${dynamicBirthLine}` : '') +
    (city.summary ? ` ${city.summary}` : '') +
    (kakaks.length ? ` Di rumah sudah ada ${kakaks.map((k) => `${k.role.toLowerCase()}ku ${k.name} (${k.age} th)`).join(' dan ')}.` : ' Aku lahir sebagai anak pertama di keluarga ini.') +
    (extFam.length ? ` Di rumah yang sama juga tinggal ${extFam.map((e) => `${e.role} ${e.name}`).join(', ')}.` : '') +
    (pet ? ` Seekor ${pet.petSpecies.toLowerCase()} bernama ${pet.name} juga ikut menghuni teras rumah.` : ''),
    { tone: 'good' }
  );

  if (state.char.iq >= 115) {
    addLog(state, `Hasil tes awal mencatat IQ ${state.char.iq}. Waktu ujian dan petunjuk logika akan lebih bersahabat bagiku.`, { tone: 'good' });
  }
  if (birthCond === 'prematur') {
    addLog(state, 'Aku lahir sedikit prematur sehingga dokter menyarankan perawatan ekstra di bulan-bulan pertama.', { tone: 'warn' });
  } else if (birthCond === 'alergi_bawaan') {
    addLog(state, 'Sejak baru lahir kulitku tampak sensitif; dokter menduga aku punya alergi bawaan.', { tone: 'warn' });
  }

  state.finance.ledger[String(birthYear)] = {
    year: birthYear,
    openingBalance: state.finance.cash,
    totalIn: 0,
    totalOut: 0,
    closingBalance: state.finance.cash,
    debtAdded: 0,
    entries: []
  };

  if (config.startStage && config.startStage !== 'birth') {
    applyStartingStage(state, config.startStage);
  }
  ensureFitnessState(state);
  return state;
}

export const STARTING_STAGES = [
  { id: 'birth', label: 'Lahir', age: 0, shortDesc: 'Mulai dari bayi' },
  { id: 'sd', label: 'Masuk SD', age: 6, shortDesc: 'Langsung pilih SD' },
  { id: 'smp', label: 'Masuk SMP', age: 12, shortDesc: 'Lulus SD, pilih SMP' },
  { id: 'sma', label: 'Masuk SMA', age: 15, shortDesc: 'Lulus SMP, SPMB SMA' }
];

function computeStartingPredicate(score) {
  const n = Number(score) || 75;
  if (n >= 90) return 'Sangat Memuaskan';
  if (n >= 80) return 'Memuaskan';
  if (n >= 70) return 'Baik';
  return 'Cukup';
}

function buildStartingDiploma(state, { level, schoolName, avgScore, graduatedAge }) {
  state.edu.diplomaSeq = (Number(state.edu.diplomaSeq) || 1000) + 1;
  const seq = state.edu.diplomaSeq;
  return {
    id: `deg_start_${level.toLowerCase()}_${seq}`,
    serialNo: `IJ-${3000 + seq}`,
    level,
    majorId: null,
    majorLabel: level === 'SD' ? 'Sekolah Dasar' : 'Sekolah Menengah Pertama',
    programId: null,
    titleCode: '',
    titleFullName: '',
    titlePosition: null,
    campusId: `start_${level.toLowerCase()}_${state.char.cityId || 'id'}`,
    campusName: schoolName,
    country: 'Indonesia',
    isAbroad: false,
    gpaOrAvg: avgScore,
    predicate: computeStartingPredicate(avgScore),
    graduatedAge,
    displayNameWithTitles: state.char.name
  };
}

export function applyStartingStage(state, startStage = 'birth') {
  if (!state || !state.char) return state;
  const stageKey = String(startStage || 'birth').toLowerCase();
  const stageAgeMap = { sd: 6, smp: 12, sma: 15 };
  const startAge = stageAgeMap[stageKey];
  if (!startAge) return state;

  const rng = new SeededRNG((state.rngState || 1337) ^ (startAge * 2654435761));
  const city = getCity(state.char.cityId);
  const strataObj = STRATA.find((s) => s.id === state.char.strata) || STRATA[2];
  const smarts = clamp(Number(state.char.stats?.kecerdasan) || 60, 20, 99);

  // 1. Geser usia karakter & status domisili keluarga
  state.char.age = startAge;
  state.char.ageMonths = 0;
  state.char.originCityId = state.char.cityId;
  state.char.livingWithParents = true;
  state.meta = state.meta || {};
  state.meta.startStage = stageKey;

  // 2. Geser usia seluruh NPC keluarga agar selisih usia tetap realistis
  if (Array.isArray(state.npcs)) {
    state.npcs.forEach((npc) => {
      if (!npc) return;
      if (npc.group === 'pets') {
        npc.age = Math.min(13, (Number(npc.age) || 1) + Math.min(startAge, 6));
      } else {
        npc.age = (Number(npc.age) || 0) + startAge;
      }
    });
  }

  // Pastikan struktur pendidikan siap
  state.edu = state.edu || {};
  if (!Array.isArray(state.edu.degreeHistory)) state.edu.degreeHistory = [];
  if (!Array.isArray(state.edu.ijazahList)) state.edu.ijazahList = [];
  if (!Array.isArray(state.modalQueue)) state.modalQueue = [];

  // Sinkronisasi panggung visual & jadwal dasar usia sekolah
  state.stage = {
    bg: 'rumah_pagi',
    anim: 'idle',
    partnerId: state.npcs?.find((n) => n.id === 'npc_ibu')?.id || state.npcs?.find((n) => n.id === 'npc_ayah')?.id || null,
    caption: stageKey === 'sd' ? 'Siap Masuk SD' : stageKey === 'smp' ? 'Lulus SD' : 'Lulus SMP',
    collapsed: false
  };

  const dynObj = getFamilyDynamicById(state.char.familyDynamic);
  const dynStageNote = getFamilyDynamicNarrative(dynObj, stageKey);
  const dynCashMult = Number(dynObj?.statModifiers?.cashMult) || 1;

  if (stageKey === 'sd') {
    state.weeklySchedule = {
      version: 2, tidur: 63, belajar_mandiri: 5, les: 0, ekskul: 0, keluarga: 12, teman: 10, ibadah: 5, olahraga: 6, hobi: 7, kursus: 0, kerja_sampingan: 0, kursusTarget: null
    };
    state.edu.statusAktif = 'paud_tk';
    state.edu.jenjangAktif = 'PAUD';
    state.edu.keaktifanPaud = clamp(64 + Math.round((smarts - 55) * 0.25), 55, 92);

    addLog(
      state,
      `Usia 6 tahun: masa balitaku di ${city.name} berlalu bersama keluarga.${dynStageNote ? ` ${dynStageNote}` : ''} Setelah bermain dan belajar dasar di PAUD, kini tiba waktuku memilih Sekolah Dasar.`,
      { tone: 'good' }
    );
    state.modalQueue.push({
      type: 'edu_transition',
      nextLevel: 'SD',
      title: 'Pilih Sekolah Dasar'
    });
  } else if (stageKey === 'smp') {
    const sdAvg = clamp(Math.round(69 + (smarts - 50) * 0.42 + rng.int(-3, 4)), 68, 96);
    const sdName = `SD Negeri 1 ${city.name}`;
    const sdDip = buildStartingDiploma(state, { level: 'SD', schoolName: sdName, avgScore: sdAvg, graduatedAge: 12 });
    state.edu.degreeHistory.push(sdDip);
    state.edu.ijazahTertinggi = 'SD';
    if (!state.edu.ijazahList.includes('SD')) state.edu.ijazahList.push('SD');
    state.edu.statusAktif = 'lulus_sd';
    state.edu.jenjangAktif = 'Lulus SD';
    state.edu.kelasAtauSemester = 6;
    state.edu.nilaiRapor = sdAvg;
    state.edu.institusi = { id: sdDip.campusId, name: sdName, level: 'SD', type: 'negeri', cityId: city.id };

    state.weeklySchedule = {
      version: 2, tidur: 56, belajar_mandiri: 10, les: 0, ekskul: 4, keluarga: 8, teman: 8, ibadah: 5, olahraga: 6, hobi: 6, kursus: 0, kerja_sampingan: 0, kursusTarget: null
    };

    const pocketMoney = Math.round(clamp(75000 * (strataObj.mult || 1) * dynCashMult, 45000, 520000));
    state.finance.cash = Math.max(Number(state.finance.cash) || 0, pocketMoney);
    state.char.languages.inggris = Math.max(Number(state.char.languages?.inggris) || 0, clamp(8 + Math.round(smarts * 0.1), 10, 22));

    addLog(
      state,
      `Usia 12 tahun: aku baru saja menamatkan pendidikan di ${sdName} dengan rata-rata rapor ${sdAvg} (${sdDip.predicate}).${dynStageNote ? ` ${dynStageNote}` : ''} Ijazah SD sudah tersimpan di Arsip Ijazah, dan kini aku bersiap memilih SMP.`,
      { tone: 'good' }
    );
    state.modalQueue.push({
      type: 'edu_transition',
      nextLevel: 'SMP',
      title: 'Pilih Sekolah Menengah Pertama'
    });
  } else if (stageKey === 'sma') {
    const sdAvg = clamp(Math.round(69 + (smarts - 50) * 0.40 + rng.int(-3, 4)), 68, 95);
    const smpAvg = clamp(Math.round(70 + (smarts - 50) * 0.44 + rng.int(-3, 4)), 68, 96);
    const sdName = `SD Negeri 1 ${city.name}`;
    const smpName = `SMP Negeri 1 ${city.name}`;

    const sdDip = buildStartingDiploma(state, { level: 'SD', schoolName: sdName, avgScore: sdAvg, graduatedAge: 12 });
    const smpDip = buildStartingDiploma(state, { level: 'SMP', schoolName: smpName, avgScore: smpAvg, graduatedAge: 15 });
    state.edu.degreeHistory.push(sdDip, smpDip);
    state.edu.ijazahTertinggi = 'SMP';
    if (!state.edu.ijazahList.includes('SD')) state.edu.ijazahList.push('SD');
    if (!state.edu.ijazahList.includes('SMP')) state.edu.ijazahList.push('SMP');
    state.edu.statusAktif = 'lulus_smp';
    state.edu.jenjangAktif = 'Lulus SMP';
    state.edu.kelasAtauSemester = 9;
    state.edu.nilaiRapor = smpAvg;
    state.edu.institusi = { id: smpDip.campusId, name: smpName, level: 'SMP', type: 'negeri', cityId: city.id };

    // Hitung skor TKA awal realistis untuk SPMB SMA
    const tkaScore = clamp(Math.round(smpAvg * 0.62 + smarts * 0.34 + rng.int(-4, 4)), 56, 96);
    state.edu.tkaScore = tkaScore;
    state.edu.tkaTakenAge = 15;

    state.weeklySchedule = {
      version: 2, tidur: 54, belajar_mandiri: 12, les: 0, ekskul: 5, keluarga: 7, teman: 8, ibadah: 5, olahraga: 6, hobi: 6, kursus: 0, kerja_sampingan: 0, kursusTarget: null
    };

    // Beri dasar bahasa, 1 hobi ringan, & tabungan pelajar (SimPel)
    state.char.languages.inggris = Math.max(Number(state.char.languages?.inggris) || 0, clamp(14 + Math.round(smarts * 0.14), 16, 30));
    state.char.skills = state.char.skills || { jogging: 0, gym: 0, meditation: 0, gardening: 0, martial: {}, instruments: {}, cooking: {}, otherCourses: {} };
    state.char.skills.jogging = Math.max(Number(state.char.skills.jogging) || 0, 14);
    state.char.skills.instruments = state.char.skills.instruments || {};
    state.char.skills.instruments.gitar = Math.max(Number(state.char.skills.instruments.gitar) || 0, 12);

    const cashPocket = Math.round(clamp(150000 * (strataObj.mult || 1) * dynCashMult, 90000, 850000));
    const simpelBalance = Math.round(clamp(300000 * (strataObj.mult || 1) * dynCashMult, 150000, 1950000));
    state.finance.cash = Math.max(Number(state.finance.cash) || 0, cashPocket);
    state.finance.bankAccount = state.finance.bankAccount || {
      active: true,
      tier: 'simpel',
      bankName: 'Bank Pelajar SimPel',
      balance: simpelBalance,
      openedAge: 13
    };

    addLog(
      state,
      `Usia 15 tahun: masa SD di ${sdName} dan SMP di ${smpName} telah kutuntaskan dengan rata-rata rapor akhir ${smpAvg} serta skor TKA ${tkaScore}.${dynStageNote ? ` ${dynStageNote}` : ''} Dengan tabungan pelajar SimPel dan bekal bahasa dasar, saatnya mengisi Formulir SPMB SMA 3 Pilihan.`,
      { tone: 'good' }
    );
    state.modalQueue.push({
      type: 'edu_transition',
      nextLevel: 'SMA',
      title: 'Formulir SPMB SMA 3 Pilihan'
    });
  }

  state.rngState = rng.state;
  return state;
}

export function createLegacyChildState(prevState, heirNpc, inheritedNet = 0) {
  if (!prevState?.char || !heirNpc) {
    return createNewGame({});
  }
  const prevChar = prevState.char;
  const heirAge = Math.max(0, Math.round(Number(heirNpc.age) || 0));
  const prevDeathYear = (Number(prevChar.birthYear) || 2000) + (Number(prevChar.age) || 0);
  const heirBirthYear = prevDeathYear - heirAge;
  const heirCityId = heirNpc.cityId || prevChar.cityId || 'madiun';
  const heirReligion = heirNpc.religion || prevChar.religion || 'Islam';
  const heirCaste = heirNpc.caste ?? prevChar.caste ?? null;
  const heirGender = heirNpc.gender === 'P' ? 'P' : 'L';
  const nextGen = (Number(prevState.meta?.generation) || 1) + 1;

  // Bangun kerangka state valid memakai createNewGame, lalu timpa dengan data otentik anak
  const next = createNewGame({
    name: heirNpc.name,
    gender: heirGender,
    birthYear: clamp(heirBirthYear, 1970, 2030),
    cityId: heirCityId,
    strata: prevChar.strata,
    familyDynamic: prevChar.familyDynamic || '',
    religion: heirReligion,
    caste: heirCaste,
    mode: prevState.meta?.mode || 'santai',
    generation: nextGen,
    avatar: heirNpc.avatar,
    avatarConfig: heirNpc.avatarConfig && heirNpc.avatarConfig.v === 2 ? heirNpc.avatarConfig : undefined
  });

  // 1. Pertahankan usia asli, tahun lahir otentik, identitas, dan avatarConfig v2 anak
  next.char.birthYear = heirBirthYear;
  next.char.age = heirAge;
  next.char.ageMonths = 0;
  next.char.name = heirNpc.name;
  next.char.gender = heirGender;
  next.char.genderIdentity = heirGender === 'L' ? 'Laki-laki' : 'Perempuan';
  next.char.religion = heirReligion;
  next.char.religionHistory = [heirReligion];
  next.char.cityId = heirCityId;
  next.char.originCityId = heirCityId;
  next.char.caste = heirCaste;
  next.char.strata = prevChar.strata;
  next.meta.generation = nextGen;

  if (heirNpc.avatarConfig && heirNpc.avatarConfig.v === 2) {
    next.char.avatarConfig = normalizeAvatarConfig(JSON.parse(JSON.stringify(heirNpc.avatarConfig)));
    next.char.avatar = { ...(heirNpc.avatar || next.char.avatar), ...avatarConfigToLegacy(next.char.avatarConfig) };
  } else if (heirNpc.avatar) {
    next.char.avatar = { ...next.char.avatar, ...heirNpc.avatar };
    next.char.avatarConfig = migrateLegacyAvatar(next.char.avatar, {
      age: heirAge,
      gender: heirGender,
      religion: heirReligion,
      seed: `${heirNpc.name}|${heirGender}|${heirAge}|gen${nextGen}`
    });
  }

  // 2. Bangun relasi keluarga autentik dari prevState
  const rng = new SeededRNG((Number(next.rngState) || 1337) ^ (nextGen * 9973));
  const cloneObj = (o) => (o ? JSON.parse(JSON.stringify(o)) : null);
  const rebuiltNpcs = [];

  // 2a. Karakter pemain sebelumnya -> orang tua (almarhum/almarhumah)
  const latePlayerParent = createNpc(rng, {
    id: `npc_parent_prev_gen${nextGen - 1}`,
    name: prevChar.name,
    gender: prevChar.gender === 'P' ? 'P' : 'L',
    role: prevChar.gender === 'P' ? 'Ibu' : 'Ayah',
    group: 'parents',
    age: Number(prevChar.age) || 0,
    birthYear: prevChar.birthYear,
    job: prevState.career?.title || 'Warga',
    monthlySalary: 0,
    savings: 0,
    cityId: prevChar.cityId,
    religion: prevChar.religion,
    strata: prevChar.strata,
    caste: prevChar.caste,
    closeness: clamp(Number(heirNpc.closeness) || 80, 20, 100),
    avatar: cloneObj(prevChar.avatar),
    avatarConfig: prevChar.avatarConfig && prevChar.avatarConfig.v === 2 ? cloneObj(prevChar.avatarConfig) : undefined
  });
  latePlayerParent.alive = false;
  latePlayerParent.inHousehold = false;
  latePlayerParent.causeOfDeath = prevChar.causeOfDeath || 'Tutup usia';
  rebuiltNpcs.push(latePlayerParent);

  // 2b. Pasangan hidup karakter sebelumnya -> orang tua kedua (jika masih hidup atau tercatat)
  const prevNpcs = Array.isArray(prevState.npcs) ? prevState.npcs : [];
  const livingSpouse = prevNpcs.find((n) => n && n.alive && n.group === 'partner' && (n.role === 'Suami' || n.role === 'Istri'))
    || (heirNpc.otherParentId ? prevNpcs.find((n) => n && n.id === heirNpc.otherParentId && n.alive) : null);
  const deceasedSpouse = !livingSpouse
    ? prevNpcs.find((n) => n && !n.alive && (n.id === heirNpc.otherParentId || n.role === 'Suami' || n.role === 'Istri'))
    : null;

  const secondParentSrc = livingSpouse || deceasedSpouse;
  if (secondParentSrc) {
    const spGender = secondParentSrc.gender === 'P' ? 'P' : 'L';
    const secondParent = createNpc(rng, {
      id: secondParentSrc.id || `npc_parent_spouse_gen${nextGen - 1}`,
      name: secondParentSrc.name,
      nickname: secondParentSrc.nickname,
      culture: secondParentSrc.culture,
      gender: spGender,
      role: spGender === 'P' ? 'Ibu' : 'Ayah',
      group: 'parents',
      age: Number(secondParentSrc.age) || Math.max(heirAge + 22, 40),
      birthYear: secondParentSrc.birthYear,
      job: secondParentSrc.job || 'Warga',
      monthlySalary: Number(secondParentSrc.monthlySalary) || 0,
      savings: Number(secondParentSrc.savings) || 0,
      cityId: secondParentSrc.cityId || prevChar.cityId,
      religion: secondParentSrc.religion || prevChar.religion,
      strata: secondParentSrc.strata || prevChar.strata,
      caste: secondParentSrc.caste ?? prevChar.caste,
      trait: secondParentSrc.trait,
      closeness: clamp(Number(secondParentSrc.closeness) || 75, 20, 100),
      avatar: cloneObj(secondParentSrc.avatar),
      avatarConfig: secondParentSrc.avatarConfig && secondParentSrc.avatarConfig.v === 2 ? cloneObj(secondParentSrc.avatarConfig) : undefined
    });
    secondParent.alive = Boolean(secondParentSrc.alive);
    secondParent.causeOfDeath = secondParentSrc.alive ? null : (secondParentSrc.causeOfDeath || 'Tutup usia');
    secondParent.inHousehold = Boolean(secondParent.alive && heirAge < 18);
    rebuiltNpcs.push(secondParent);
  }

  // 2c. Anak-anak lain dari prevState -> saudara kandung (siblings)
  const otherChildren = prevNpcs.filter((n) => n && n.group === 'children' && n.id !== heirNpc.id);
  for (const sib of otherChildren) {
    const sibAge = Math.max(0, Math.round(Number(sib.age) || 0));
    const sibGender = sib.gender === 'P' ? 'P' : 'L';
    const isOlder = sibAge >= heirAge;
    const sibNpc = createNpc(rng, {
      id: sib.id || `npc_sib_${rebuiltNpcs.length + 1}`,
      name: sib.name,
      nickname: sib.nickname,
      culture: sib.culture,
      gender: sibGender,
      role: isOlder ? (sibGender === 'P' ? 'Kakak Perempuan' : 'Kakak Laki-laki') : (sibGender === 'P' ? 'Adik Perempuan' : 'Adik Laki-laki'),
      group: 'siblings',
      age: sibAge,
      birthYear: sib.birthYear ?? (prevDeathYear - sibAge),
      job: sib.job || (sibAge < 6 ? 'Balita' : sibAge < 18 ? 'Pelajar' : 'Warga'),
      monthlySalary: Number(sib.monthlySalary) || 0,
      savings: Number(sib.savings) || 0,
      cityId: sib.cityId || heirCityId,
      religion: sib.religion || heirReligion,
      strata: sib.strata || prevChar.strata,
      caste: sib.caste ?? heirCaste,
      trait: sib.trait,
      closeness: clamp(Number(sib.closeness) || 70, 15, 100),
      avatar: cloneObj(sib.avatar),
      avatarConfig: sib.avatarConfig && sib.avatarConfig.v === 2 ? cloneObj(sib.avatarConfig) : undefined
    });
    sibNpc.alive = sib.alive !== false;
    sibNpc.causeOfDeath = sibNpc.alive ? null : (sib.causeOfDeath || 'Tutup usia');
    sibNpc.inHousehold = Boolean(sibNpc.alive && sibAge < 18 && heirAge < 18 && Boolean(livingSpouse));
    rebuiltNpcs.push(sibNpc);
  }

  next.npcs = rebuiltNpcs;
  next.rngState = rng.state;
  const hasLivingParent = rebuiltNpcs.some((n) => n && n.group === 'parents' && n.alive);
  next.char.parentInheritanceClaimed = !hasLivingParent;

  // 3. Hitung pembagian warisan sesuai Surat Wasiat (willType) & wariskan aset nyata
  const willType = prevChar.willType || 'bagi_rata';
  const livingChildren = prevNpcs.filter((n) => n && n.group === 'children' && n.alive !== false);
  const effectiveChildren = livingChildren.some((c) => c.id === heirNpc.id)
    ? livingChildren
    : [heirNpc, ...livingChildren];

  let shareRatio = 0;
  let willLabel = 'Bagi Rata';
  if (willType === 'wakaf') {
    shareRatio = 0;
    willLabel = 'Wakaf Panti Asuhan';
  } else if (willType === 'satu_ahli' || willType === 'tunggal') {
    willLabel = 'Pewaris Tunggal';
    const designated = (prevChar.willHeirId && effectiveChildren.find((c) => c.id === prevChar.willHeirId))
      || effectiveChildren.slice().sort((a, b) => (Number(b.age) || 0) - (Number(a.age) || 0))[0];
    shareRatio = designated && designated.id === heirNpc.id ? 1 : 0;
  } else if (willType === 'faraid') {
    willLabel = 'Hukum Faraid';
    const poolFactor = livingSpouse ? 0.875 : 1; // 1/8 untuk pasangan yang masih hidup
    const weightOf = (c) => (c.gender === 'P' ? 1 : 2);
    const totalW = effectiveChildren.reduce((s, c) => s + weightOf(c), 0) || 1;
    shareRatio = poolFactor * (weightOf(heirNpc) / totalW);
  } else {
    willLabel = 'Bagi Rata';
    shareRatio = 1 / Math.max(1, effectiveChildren.length);
  }

  // Hitung kas/likuid bersih orang tua
  const prevFin = prevState.finance || {};
  const prevInv = prevFin.investments || {};
  const prevMarketStocks = prevFin.market?.stocks || {};
  const prevMarketCrypto = prevFin.market?.crypto || {};
  const hasMarketStockHoldings = Object.values(prevMarketStocks).some((st) => (st?.ownedShares || 0) > 0);
  const hasMarketCryptoHoldings = Object.values(prevMarketCrypto).some((cr) => (cr?.ownedUnits || 0) > 0);
  const prevLegacyCryptoVal = hasMarketCryptoHoldings ? 0 : Math.max(0, Number(prevInv.kripto) || 0);
  const prevLiquidGross = Math.max(0, Number(prevFin.cash) || 0)
    + Math.max(0, Number(prevFin.bankAccount?.balance) || 0)
    + Math.max(0, Number(prevInv.deposito) || 0)
    + Math.max(0, Number(prevInv.sbn) || 0)
    + Math.max(0, Number(prevInv.reksadana) || 0)
    + (hasMarketStockHoldings ? 0 : Math.max(0, Number(prevInv.saham) || 0));
  const prevDebt = Math.max(0, Number(prevFin.debt) || 0);
  let liquidPool = Math.max(0, Math.round(prevLiquidGross - prevDebt));
  if (liquidPool === 0 && Number(inheritedNet) > 0 && prevLiquidGross === 0) {
    liquidPool = Math.max(0, Math.round(Number(inheritedNet)));
  }

  const cashShare = Math.max(0, Math.round(liquidPool * shareRatio));

  // Wariskan aset nyata sesuai porsi kepemilikan
  const prevProps = Array.isArray(prevFin.properties) ? prevFin.properties.filter(Boolean) : [];
  const prevVehicles = Array.isArray(prevFin.vehicles) ? prevFin.vehicles.filter(Boolean) : [];
  const prevGold = Math.max(0, Number(prevFin.goldGrams) || 0);
  const prevBusinesses = Array.isArray(prevState.career?.businesses)
    ? prevState.career.businesses.filter((b) => b && !b.closed && b.status !== 'bangkrut')
    : [];

  const sliceAssets = (arr) => {
    if (!arr.length || shareRatio <= 0) return [];
    if (shareRatio >= 0.99) return arr.map((item) => cloneObj(item));
    const count = Math.min(arr.length, Math.max(1, Math.round(arr.length * shareRatio)));
    return arr.slice(0, count).map((item) => cloneObj(item));
  };

  const inheritedProps = sliceAssets(prevProps);
  const inheritedVehicles = sliceAssets(prevVehicles);
  const inheritedGold = shareRatio > 0 ? Math.round(prevGold * shareRatio * 100) / 100 : 0;
  const inheritedBusinesses = sliceAssets(prevBusinesses);

  // Wariskan portofolio saham IDX & kripto milik orang tua secara terpisah sesuai shareRatio
  let inheritedStockVal = 0;
  let inheritedCryptoVal = 0;
  next.finance.investments = next.finance.investments || { deposito: 0, reksadana: 0, saham: 0, sbn: 0, kripto: 0 };
  if ((hasMarketStockHoldings || hasMarketCryptoHoldings || prevLegacyCryptoVal > 0) && shareRatio > 0) {
    const inheritedStocks = {};
    for (const [code, st] of Object.entries(prevMarketStocks)) {
      if (!st) continue;
      const cloned = cloneObj(st);
      const shares = Number(cloned.ownedShares || 0);
      cloned.ownedShares = shares > 0 ? Math.round(shares * shareRatio * 10000) / 10000 : 0;
      inheritedStocks[code] = cloned;
      if (cloned.ownedShares > 0) {
        inheritedStockVal += Math.round(cloned.ownedShares * (cloned.price || 0));
      }
    }

    const inheritedCrypto = {};
    for (const [code, cr] of Object.entries(prevMarketCrypto)) {
      if (!cr) continue;
      const cloned = cloneObj(cr);
      const units = Number(cloned.ownedUnits || 0);
      cloned.ownedUnits = units > 0 ? Math.round(units * shareRatio * 1000000) / 1000000 : 0;
      inheritedCrypto[code] = cloned;
      if (cloned.ownedUnits > 0) {
        inheritedCryptoVal += Math.round(cloned.ownedUnits * (cloned.price || 0));
      }
    }
    if (!hasMarketCryptoHoldings && prevLegacyCryptoVal > 0) {
      inheritedCryptoVal = Math.round(prevLegacyCryptoVal * shareRatio);
    }

    const baseMarket = prevFin.market ? cloneObj(prevFin.market) : {};
    next.finance.market = {
      ...baseMarket,
      stocks: Object.keys(inheritedStocks).length ? inheritedStocks : (baseMarket.stocks || {}),
      crypto: Object.keys(inheritedCrypto).length ? inheritedCrypto : (baseMarket.crypto || {}),
      legacySahamMigrated: true
    };
    next.finance.investments.saham = inheritedStockVal;
    next.finance.investments.kripto = inheritedCryptoVal;
  } else {
    next.finance.investments.saham = 0;
    next.finance.investments.kripto = 0;
  }

  next.finance.cash = cashShare;
  next.finance.properties = inheritedProps;
  next.finance.vehicles = inheritedVehicles;
  next.finance.goldGrams = inheritedGold;
  next.career.businesses = inheritedBusinesses;

  // Auto-buka rekening bank reguler aktif jika ahli waris sudah dewasa (>= 18) dan menerima warisan likuid/investasi/emas
  if (heirAge >= 18 && (cashShare > 0 || inheritedStockVal > 0 || inheritedCryptoVal > 0 || inheritedGold > 0)) {
    next.finance.bankAccount = {
      opened: true,
      type: 'reguler',
      bankName: 'Bank Nusantara',
      balance: 0,
      openedYear: prevDeathYear,
      dormant: false,
      dormantYears: 0,
      lastActiveYear: prevDeathYear
    };
  }

  next.finance.ledger = {
    [String(prevDeathYear)]: {
      year: prevDeathYear,
      openingBalance: 0,
      totalIn: cashShare,
      totalOut: 0,
      closingBalance: cashShare,
      debtAdded: 0,
      entries: cashShare > 0
        ? [{
          type: 'in',
          category: 'Pemberian Keluarga',
          label: `Warisan dari ${prevChar.name} (${willLabel})`,
          amount: cashShare,
          year: prevDeathYear
        }]
        : []
    }
  };

  next.meta.legacyInheritance = {
    fromName: prevChar.name,
    willType,
    willLabel,
    shareRatio,
    cashShare,
    goldGrams: inheritedGold,
    stockValue: inheritedStockVal,
    cryptoValue: inheritedCryptoVal,
    propertyCount: inheritedProps.length,
    vehicleCount: inheritedVehicles.length,
    businessCount: inheritedBusinesses.length
  };

  // 4. Sesuaikan pendidikan, dokumen (KTP), tempat tinggal, & stage sesuai usia anak
  const city = getCity(heirCityId);
  next.modalQueue = [];
  next.journal = [];
  next.char.lastDone = {
    exercise: heirAge,
    studyOrRead: heirAge,
    grooming: heirAge,
    leisure: heirAge,
    worship: heirAge,
    social: heirAge,
    healthCheck: heirAge
  };

  if (heirAge >= 18) {
    next.char.licenses.ktp = true;
    next.char.licenses.ktpYear = heirBirthYear + 17;
    next.char.livingChoicePrompted = true;
    next.char.livingWithParents = Boolean(hasLivingParent && heirAge < 22 && inheritedProps.length === 0);
    next.char.kkStatus = next.char.livingWithParents ? 'tercatat' : 'mandiri';

    const heirJobRaw = String(heirNpc.job || '').trim();
    const isAdultJob = heirAge >= 22
      && heirJobRaw.length > 0
      && !/^(belum|balita|bayi|pelajar|mahasiswa|pengangguran|warga|tidak bekerja|belum bekerja|mahasiswa atau pekerja)/i.test(heirJobRaw);
    const isGraduateJob = isAdultJob
      && /(dokter|insinyur|arsitek|pengacara|advokat|akuntan|apoteker|dosen|guru|programmer|developer|engineer|analis|manajer|direktur|pns|asn|konsultan|psikolog|perawat|bidan|ekonom|hakim|jaksa|spesialis|auditor|notaris|peneliti|ilmuwan|bumn|bankir)/i.test(heirJobRaw);

    if (isGraduateJob) {
      next.edu.ijazahTertinggi = 'S1';
      next.edu.ijazahList = ['SD', 'SMP', 'SMA', 'S1'];
      next.edu.statusAktif = 'lulus_kuliah';
      next.edu.jenjangAktif = 'Lulus S1';
      next.edu.degreeLevel = 'S1';
      next.edu.kelasAtauSemester = 8;
      next.edu.nilaiRapor = 84;
      next.edu.ipk = 3.35;
      next.edu.institusi = { id: `legacy_univ_${heirCityId}`, name: `Universitas Negeri ${city.name}`, level: 'S1', type: 'negeri', cityId: heirCityId };
    } else {
      next.edu.ijazahTertinggi = 'SMA';
      next.edu.ijazahList = ['SD', 'SMP', 'SMA'];
      next.edu.statusAktif = 'lulus_sma';
      next.edu.jenjangAktif = 'Lulus SMA';
      next.edu.kelasAtauSemester = 12;
      next.edu.nilaiRapor = 80;
      next.edu.institusi = { id: `legacy_sma_${heirCityId}`, name: `SMA Negeri 1 ${city.name}`, level: 'SMA', type: 'negeri', cityId: heirCityId };
    }

    if (isAdultJob) {
      const lowJob = heirJobRaw.toLowerCase();
      const matchedJob = ADULT_JOBS.find((j) =>
        j.title.toLowerCase() === lowJob
        || (Array.isArray(j.ladder) && j.ladder.some((l) => l.toLowerCase() === lowJob))
        || lowJob.includes(j.title.toLowerCase())
      ) || ADULT_JOBS.find((j) => {
        if (/dokter|perawat|bidan|apoteker/i.test(heirJobRaw)) return j.sector === 'medis';
        if (/guru|dosen/i.test(heirJobRaw)) return j.sector === 'pendidikan';
        if (/pengacara|advokat|hakim|jaksa|notaris/i.test(heirJobRaw)) return j.sector === 'hukum';
        if (/pns|asn/i.test(heirJobRaw)) return j.sector === 'publik';
        if (/programmer|developer|engineer|software/i.test(heirJobRaw)) return j.id === 'swe';
        if (/bank|akuntan|analis|ekonom/i.test(heirJobRaw)) return j.sector === 'bank';
        return false;
      }) || ADULT_JOBS.find((j) => j.id === 'admin_swasta') || ADULT_JOBS[0];

      const tenureYears = Math.max(1, Math.min(10, heirAge - 21));
      const baseSalary = Number(heirNpc.monthlySalary) > 0
        ? Math.round(Number(heirNpc.monthlySalary))
        : eraCost(matchedJob?.salary || 5500000, prevDeathYear);
      next.career.jobId = matchedJob?.id || 'admin_swasta';
      next.career.title = heirJobRaw;
      next.career.company = matchedJob?.company || `Perusahaan ${city.name}`;
      next.career.sector = matchedJob?.sector || 'korporat';
      next.career.ladder = Array.isArray(matchedJob?.ladder) ? [...matchedJob.ladder] : [heirJobRaw];
      next.career.promoRules = Array.isArray(matchedJob?.promoRules) ? [...matchedJob.promoRules] : [];
      next.career.quizCat = matchedJob?.quizCat || 'korporat';
      next.career.salary = baseSalary;
      next.career.years = tenureYears;
      next.career.yearsInLevel = Math.min(2, tenureYears);
      next.career.postS1WorkYears = isGraduateJob ? Math.max(1, heirAge - 22) : 0;
      next.career.performance = 70;
      next.career.history = [{
        jobId: next.career.jobId,
        title: heirJobRaw,
        company: next.career.company,
        startYear: prevDeathYear - tenureYears,
        endYear: null,
        note: 'Karier awal generasi penerus'
      }];
    }
    next.stage = { bg: 'rumah_pagi', anim: 'idle', partnerId: null, caption: 'Babak Dewasa', collapsed: false };
  } else if (heirAge >= 15) {
    next.char.licenses.ktp = heirAge >= 17;
    next.char.licenses.ktpYear = heirAge >= 17 ? prevDeathYear : null;
    next.char.livingWithParents = hasLivingParent;
    next.edu.ijazahTertinggi = 'SMP';
    next.edu.ijazahList = ['SD', 'SMP'];
    next.edu.statusAktif = 'aktif_sekolah';
    next.edu.jenjangAktif = 'SMA';
    next.edu.kelasAtauSemester = Math.min(12, Math.max(10, heirAge - 5));
    next.edu.nilaiRapor = 78;
    next.edu.institusi = { id: `legacy_sma_${heirCityId}`, name: `SMA Negeri 1 ${city.name}`, level: 'SMA', type: 'negeri', cityId: heirCityId };
    next.stage = { bg: 'rumah_pagi', anim: 'idle', partnerId: livingSpouse ? livingSpouse.id : null, caption: 'Masa SMA', collapsed: false };
  } else if (heirAge >= 12) {
    next.char.livingWithParents = hasLivingParent;
    next.edu.ijazahTertinggi = 'SD';
    next.edu.ijazahList = ['SD'];
    next.edu.statusAktif = 'aktif_sekolah';
    next.edu.jenjangAktif = 'SMP';
    next.edu.kelasAtauSemester = Math.min(9, Math.max(7, heirAge - 5));
    next.edu.nilaiRapor = 78;
    next.edu.institusi = { id: `legacy_smp_${heirCityId}`, name: `SMP Negeri 1 ${city.name}`, level: 'SMP', type: 'negeri', cityId: heirCityId };
    next.stage = { bg: 'rumah_pagi', anim: 'idle', partnerId: livingSpouse ? livingSpouse.id : null, caption: 'Masa SMP', collapsed: false };
  } else if (heirAge >= 6) {
    next.char.livingWithParents = hasLivingParent;
    next.edu.ijazahTertinggi = 'Belum Ada';
    next.edu.ijazahList = [];
    next.edu.statusAktif = 'aktif_sekolah';
    next.edu.jenjangAktif = 'SD';
    next.edu.kelasAtauSemester = Math.min(6, Math.max(1, heirAge - 5));
    next.edu.nilaiRapor = 78;
    next.edu.institusi = { id: `legacy_sd_${heirCityId}`, name: `SD Negeri 1 ${city.name}`, level: 'SD', type: 'negeri', cityId: heirCityId };
    next.stage = { bg: 'rumah_pagi', anim: 'idle', partnerId: livingSpouse ? livingSpouse.id : null, caption: 'Masa SD', collapsed: false };
  } else {
    next.char.livingWithParents = hasLivingParent;
    next.edu.statusAktif = heirAge >= 4 ? 'paud_tk' : 'belum_sekolah';
    next.edu.jenjangAktif = heirAge >= 4 ? 'PAUD' : 'Belum Sekolah';
    next.stage = { bg: 'kamar_bayi', anim: heirAge <= 2 ? 'baby' : 'idle', partnerId: livingSpouse ? livingSpouse.id : null, caption: 'Masa Kecil', collapsed: false };
  }

  // Catat jurnal pembuka generasi baru & rincian warisan
  const lateRole = prevChar.gender === 'P' ? 'Ibuku' : 'Ayahku';
  addLog(
    next,
    `Generasi ke-${nextGen} dimulai. Di usia ${heirAge} tahun, aku (${heirNpc.name}) melanjutkan kisah keluarga di ${city.name} setelah berpulangnya ${lateRole}, ${prevChar.name} (${prevChar.causeOfDeath || 'tutup usia'}).` +
    (livingSpouse ? ` ${livingSpouse.gender === 'P' ? 'Ibuku' : 'Ayahku'}, ${livingSpouse.name}, masih setia mendampingi.` : '') +
    (otherChildren.length ? ` Aku memiliki ${otherChildren.length} saudara kandung.` : ''),
    { tone: 'good' }
  );

  if (willType === 'wakaf') {
    addLog(
      next,
      `Sesuai Surat Wasiat (${willLabel}) dari ${prevChar.name}, seluruh harta peninggalan diwakafkan untuk Panti Asuhan dan kegiatan sosial.`,
      { tone: 'normal' }
    );
  } else if (shareRatio <= 0) {
    addLog(
      next,
      `Sesuai Surat Wasiat (${willLabel}) dari ${prevChar.name}, aku tidak tercantum sebagai penerima bagian harta warisan.`,
      { tone: 'warn' }
    );
  } else {
    const assetParts = [];
    if (cashShare > 0) assetParts.push(`dana tunai ${rp(cashShare)}`);
    if (inheritedStockVal > 0) assetParts.push(`portofolio saham ${rp(inheritedStockVal)}`);
    if (inheritedCryptoVal > 0) assetParts.push(`aset kripto ${rp(inheritedCryptoVal)}`);
    if (inheritedProps.length > 0) assetParts.push(`${inheritedProps.length} properti (${inheritedProps.map((p) => p.name).join(', ')})`);
    if (inheritedVehicles.length > 0) assetParts.push(`${inheritedVehicles.length} kendaraan (${inheritedVehicles.map((v) => v.name).join(', ')})`);
    if (inheritedGold > 0) assetParts.push(`${inheritedGold} gram emas`);
    if (inheritedBusinesses.length > 0) assetParts.push(`${inheritedBusinesses.length} bisnis aktif (${inheritedBusinesses.map((b) => b.name).join(', ')})`);
    if (assetParts.length > 0) {
      addLog(
        next,
        `Berdasarkan Surat Wasiat (${willLabel}) dari ${prevChar.name}, aku mewarisi: ${assetParts.join('; ')}.`,
        { tone: 'good' }
      );
    } else {
      addLog(
        next,
        `Berdasarkan Surat Wasiat (${willLabel}) dari ${prevChar.name}, tidak ada sisa harta bersih yang dibagikan namun perjuangan keluarga tetap kulanjutkan.`,
        { tone: 'normal' }
      );
    }
  }

  // Warisan nama baik (Elite/Pejabat bersih) atau stigma/koneksi gelap (Dunia Bawah/SKCK kotor)
  const hadCleanElite = (Number(prevState.elite?.connections || 0) >= 45)
    || (Boolean(prevState.career?.isPolitik) && prevChar.skckClean !== false && Number(prevState.politics?.ottRisk || 0) < 50 && Number(prevState.politics?.electability || 0) >= 65);
  const hadDarkStigma = prevChar.skckClean === false
    || Number(prevState.underworld?.rankIdx || 0) >= 2
    || Number(prevState.underworld?.darkRep || 0) >= 50;

  if (hadCleanElite) {
    const inheritedConn = clamp(Math.round(Math.max(20, Number(prevState.elite?.connections || 0) * 0.45)), 20, 45);
    const inheritedInf = clamp(Math.round(Math.max(18, Number(prevState.elite?.socialInfluence || 0) * 0.4)), 18, 40);
    next.elite = {
      connections: inheritedConn,
      vipEvents: 0,
      totalPhilanthropy: 0,
      socialInfluence: inheritedInf,
      actsThisYear: 0,
      eliteContactCount: 0
    };
    next.meta = { ...(next.meta || {}), legacyConnection: 'elite_bersih' };
    next.char.stats.repKeluarga = clamp((next.char.stats.repKeluarga ?? 60) + 12, 0, 100);
    next.char.stats.repKampung = clamp((next.char.stats.repKampung ?? 60) + 10, 0, 100);
    addLog(
      next,
      `Warisan nama bersih ${prevChar.name} membuka banyak pintu! Relasi kalangan elite & pejabat tetap menyambutku hangat (Koneksi Elite awal ${inheritedConn}%, Pengaruh Sosial ${inheritedInf}%).`,
      { tone: 'good' }
    );
  }

  if (hadDarkStigma) {
    const seedConn = clamp(Math.round(Math.max(12, Number(prevState.underworld?.connections || 0) * 0.4)), 12, 38);
    const seedRep = clamp(Math.round(Math.max(15, Number(prevState.underworld?.darkRep || 0) * 0.35)), 15, 35);
    next.char.legacyStigma = true;
    next.char.flags = Array.isArray(next.char.flags) ? next.char.flags : [];
    if (!next.char.flags.includes('anak_mafia_stigma')) {
      next.char.flags.push('anak_mafia_stigma');
    }
    next.underworld = {
      rankIdx: 0,
      rankLabel: 'Anak Baru',
      connections: seedConn,
      territory: 0,
      heat: 8,
      darkRep: seedRep,
      totalEarned: 0,
      opsThisYear: 0,
      doubleLifeActive: false,
      lastRiskMode: 'seimbang',
      activeBranch: 'jalanan'
    };
    next.meta = { ...(next.meta || {}), legacyStigma: true };
    next.char.stats.repKampung = clamp((next.char.stats.repKampung ?? 60) - 8, 0, 100);
    addLog(
      next,
      `Bayang-bayang masa lalu kelam ${prevChar.name} masih menghantuiku. Tetangga berbisik soal reputasi lama keluarga, sementara kontak jalanan diam-diam menghubungiku (Koneksi Gelap awal ${seedConn}%).`,
      { tone: 'twist' }
    );
  }

  ensureFitnessState(next);
  return next;
}

export { createNewGame as createInitialState };



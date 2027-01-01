import { CITIES, STRATA, RELIGIONS, BALI_CASTES, getCity, getEraInfo, eraCost } from '../data/eras.js?v=v45';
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

export { createNewGame as createInitialState };


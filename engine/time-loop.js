import { getCity, getEraInfo, eraCost, rp, getSeason } from '../data/eras.js?v=v45';
import { pickNameProfile } from '../data/names.js?v=v45';
import { clamp, getRng } from './rng.js?v=v45';
import { addLog, setStage, pickVariedTemplate, resolveAnnualOpenerPoolKey } from './journal.js?v=v45';
import { currentYear, resetAnnualQuotas, applyStatDelta, getParents, getPartner, isInPrison, addIllness, canParentsSupport, getNpcCallName } from './rules.js?v=v45';
import { firePlayer } from './career-assets-engine.js?v=v45';
import { GAMEPLAY_CONSTANTS } from '../data/sim-data.js?v=v45';
import { checkAnnualTilang } from './license-engine.js?v=v45';
import { applyWeeklyScheduleOnNewYear } from './schedule-engine.js?v=v45';
import { expireAnnualLesOnNewYear, captureLastYearLesBeforeExpire } from './les-engine.js?v=v45';
import { ensureFinanceState, ensureYearLedger, addIncome, spendMoney, applyAnnualLifestyle, finalizeYearSummary, getFinanceSnapshot, processAnnualBankAccount, coverShortfallFromAdultBank } from './finance-engine.js?v=v45';
import { queueEducationTurnModals, applyAnnualEkskulProgress } from './education-engine.js?v=v45';
import { pickAnnualEventsForTurn, triggerRandomAnnualScenario, applyPendingPreTurnConsequences } from './events-engine.js?v=v45';
import { evaluateLifestyleDecay } from './lifestyle-decay.js?v=v45';
import { createNpc } from './state.js?v=v45';
import { addToCemetery } from './storage.js?v=v45';
import { applyAnnualCityEffect, getActiveTraitEffects, addHabitSignal } from './causal-engine.js?v=v45';
import {
  ensureSystemicState, evaluateRelationshipNeglect,
  evaluateSocialCircleDynamics, getCrossSectionModifiers
} from './systemic-logic.js?v=v45';
import { ensureCreditState, processAnnualLoansAndCredit } from './credit-pinjol-engine.js?v=v45';
import { processAnnualAssetsAndPremium } from './assets-shop-engine.js?v=v45';
import { processAnnualFuturePlans } from './future-plans-engine.js?v=v45';
import { TUITION_CONSTANTS } from '../data/career-edu-config.js?v=v45';
import { ensureAbroadEduFields, isCharacterAbroad, returnCharacterToIndonesia, setActiveVisa } from './abroad-engine.js?v=v45';
import { getAbroadEconomyProfile } from '../data/abroad-jobs-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import { BUSINESS_DEGREE_BONUSES, hasMajorInHistory, hasDegreeLevel } from '../data/degree-career-rules.js?v=v45';
import {
  ensureWniAdultState, computeAnnualPbb, processAnnualBpjs,
  isFormalJobForBpjsTk, accrueAnnualJht, getJpPensionAge, computeAnnualPph21
} from './wni-adult-engine.js?v=v45';
import { processAnnualPhoneTurn } from './phone-engine.js?v=v45';
import { evaluateAnnualNpcEvolution } from './npc-evolution.js?v=v45';
import { evaluateAnnualPartnerCheating, getPartnerLocationStatus } from './partner-engine.js?v=v45';
import { processAnnualStudentHousing } from './student-housing-engine.js?v=v45';
import { runAnnualWorkCycle } from './work-events-engine.js?v=v45';
import { processAnnualSocialMaintenance } from './social-interaction-engine.js?v=v45';
import { processAnnualFitnessTurn } from './fitness-engine.js?v=v45';
import { processAnnualStatRebalance, resetAnnualStatGain } from './stat-balance-engine.js?v=v45';

function getIbu(s) { return s.npcs.find((n) => n.group === 'parents' && n.gender === 'P' && n.alive) || null; }
function getAyah(s) { return s.npcs.find((n) => n.group === 'parents' && n.gender === 'L' && n.alive) || null; }
function getSib(s) { return s.npcs.find((n) => n.group === 'siblings' && n.alive) || null; }
function getFriend(s) { return s.npcs.find((n) => n.group === 'friends' && n.alive && !n.isEnemy) || null; }
function touchNpc(npc, d = {}, mem = null, yr = null) {
  if (!npc) return;
  if (d.c) npc.closeness = clamp(npc.closeness + d.c);
  if (d.t) npc.trust = clamp((npc.trust ?? 60) + d.t);
  if (d.r) npc.respect = clamp((npc.respect ?? 60) + d.r);
  if (d.s) npc.stress = clamp((npc.stress ?? 30) + d.s);
  if (mem) {
    npc.memories = npc.memories || [];
    npc.memories.unshift(mem);
  }
}

// Narasi random yang SELALU berdampak nyata ke hubungan & ingatan NPC yang disebut!
function runSliceOfLife(state, rng) {
  const age = state.char.age;
  const year = currentYear(state);
  const ibu = getIbu(state);
  const ayah = getAyah(state);
  const sib = getSib(state);
  const friend = getFriend(state);
  const partner = getPartner(state);
  const ibuCall = ibu ? getNpcCallName(state, ibu) : 'Ibu';
  const ayahCall = ayah ? getNpcCallName(state, ayah) : 'Ayah';
  const sibCall = sib ? getNpcCallName(state, sib) : 'saudaraku';

  const pools = {
    baby: [
      () => {
        touchNpc(ibu, { s: 6, c: -2 }, 'Jari tergigit saat imunisasi', year);
        applyStatDelta(state, { kesehatan: 2 });
        addLog(state, `Aku menggigit jari ${ibuCall} tanpa sengaja saat diajak imunisasi ke posyandu. Ia sempat meringis kaget.`, { tone: 'warn' });
      },
      () => {
        touchNpc(ayah, { c: 6, s: -5 }, 'Tertawa bersama di depan boks bayi', year);
        applyStatDelta(state, { kebahagiaan: 5, kelekatan: 4 });
        addLog(state, `Aku tertawa terbahak-bahak melihat ${ayahCall} membuat wajah lucu di depan boks bayiku.`, { tone: 'good' });
      },
      () => {
        touchNpc(ibu, { c: 5, s: -4 }, 'Mengucapkan kata pertama dengan jelas', year);
        touchNpc(ayah, { c: 5, s: -4 }, null);
        applyStatDelta(state, { kecerdasan: 3, kebahagiaan: 5 });
        addLog(state, `Aku berhasil mengucapkan kata pertamaku dengan jelas sampai ${ibuCall} dan ${ayahCall} langsung bertepuk tangan haru.`, { tone: 'good' });
      },
      () => {
        touchNpc(ibu, { s: 5, c: -1 }, 'Menjatuhkan mangkuk bubur ke lantai', year);
        addLog(state, `Aku menjatuhkan mangkuk bubur ke lantai lalu menatap polos ke arah ${ibuCall} yang menghela napas mengambil lap.`);
      }
    ],
    toddler: [
      () => {
        touchNpc(ibu, { c: -5, t: -4, s: 7 }, 'Memecahkan vas lalu menutupinya', year);
        applyStatDelta(state, { integritas: -2 });
        addLog(state, `Aku memecahkan vas bunga ruang tamu lalu berusaha menutupinya dengan bantal sofa, tapi ${ibuCall} langsung mengetahuinya.`, { tone: 'warn' });
      },
      () => {
        touchNpc(ibu, { c: 6, r: 4, s: -3 }, 'Duduk manis saat ikut arisan RT', year);
        applyStatDelta(state, { kebahagiaan: 5, repKampung: 4 });
        addLog(state, `Aku ikut ${ibuCall} ke arisan RT dan duduk manis sehingga tetangga memujiku. Kami pulang membawa dua kotak kue basah.`, { tone: 'good' });
      },
      () => {
        if (sib) {
          touchNpc(sib, { c: -5 }, 'Berebut mainan di ruang tengah', year);
          touchNpc(ayah, { s: 4 }, null);
          addLog(state, `Aku dan ${sibCall} bertengkar memperebutkan mainan di ruang tamu sampai ${ayahCall} turun melerai kami.`, { tone: 'warn' });
        } else {
          touchNpc(ayah, { c: 6, s: -4 }, 'Main susun balok bareng', year);
          applyStatDelta(state, { kecerdasan: 2, kebahagiaan: 5 });
          addLog(state, `Aku mengajak ${ayahCall} menyusun menara balok tinggi sambil bercerita ingin jadi insinyur.`, { tone: 'good' });
        }
      }
    ],
    child: [
      () => {
        if (friend) {
          touchNpc(friend, { c: 7 }, 'Main petak umpet sampai sore', year);
          applyStatDelta(state, { kebahagiaan: 6, atletisme: 2 });
          addLog(state, `Aku dan ${friend.name} main petak umpet keliling gang sampai azan magrib berkumandang.`, { tone: 'good' });
        } else {
          touchNpc(ibu, { c: 5 }, 'Membantu belanja di warung', year);
          applyStatDelta(state, { disiplin: 3, kebahagiaan: 4 });
          addLog(state, `Aku menemani ${ibuCall} belanja ke warung dekat rumah dan dibelikan es potong sebagai hadiah.`, { tone: 'good' });
        }
      },
      () => {
        if (sib) {
          touchNpc(sib, { c: 6 }, 'Patungan jajan cilok sepulang sekolah', year);
          applyStatDelta(state, { kebahagiaan: 5 });
          addLog(state, `Sepulang sekolah aku dan ${sibCall} patungan membeli cilok di gerbang depan sambil tertawa-tawa.`, { tone: 'good' });
        } else {
          touchNpc(ayah, { c: 5, s: -3 }, 'Bersepeda sore bersama', year);
          applyStatDelta(state, { kesehatan: 3, kebahagiaan: 5 });
          addLog(state, `Sore ini ${ayahCall} mengajariku bersepeda keliling lapangan hingga aku makin lancar.`, { tone: 'good' });
        }
      }
    ],
    teen: [
      () => {
        touchNpc(ibu, { c: -4, s: 5 }, 'Sempat beda pendapat soal jam pulang', year);
        applyStatDelta(state, { stres: 3 });
        addLog(state, `Aku dan ${ibuCall} sempat berdebat kecil soal jam pulang dan rencana masa depanku.`, { tone: 'warn' });
      },
      () => {
        if (friend) {
          touchNpc(friend, { c: 7, t: 4 }, 'Curhat panjang malam hari', year);
          applyStatDelta(state, { kebahagiaan: 5, stres: -4 });
          addLog(state, `Aku curhat panjang dengan ${friend.name} soal sekolah dan impian kami beberapa tahun lagi.`, { tone: 'good' });
        } else {
          touchNpc(ayah, { c: 5, r: 3 }, 'Ngobrol serius di teras malam', year);
          applyStatDelta(state, { kecerdasan: 2, stres: -3 });
          addLog(state, `Malam ini aku duduk berdua di teras bersama ${ayahCall} membahas rencana selepas sekolah.`, { tone: 'good' });
        }
      }
    ],
    adult: [
      () => {
        if (partner) {
          touchNpc(partner, { c: 7, s: -4 }, 'Makan malam hangat berdua', year);
          applyStatDelta(state, { kebahagiaan: 6, stres: -5 });
          addLog(state, `Di tengah kesibukan tahun ini, aku dan ${partner.name} menyempatkan makan malam tenang berdua tanpa menyentuh ponsel.`, { tone: 'good' });
        } else if (ibu) {
          touchNpc(ibu, { c: 7, s: -4 }, 'Membungkuskan lauk kesukaan', year);
          applyStatDelta(state, { kebahagiaan: 6, stres: -4 });
          addLog(state, `Saat mampir ke rumah, ${ibuCall} diam-diam membungkuskan lauk kesukaanku untuk kubawa pulang.`, { tone: 'good' });
        } else {
          applyStatDelta(state, { stres: -4, kebahagiaan: 4 });
          addLog(state, 'Aku menyempatkan sore tenang menyeruput teh hangat sambil menata ulang rencana hidupku.');
        }
      },
      () => {
        if (friend) {
          touchNpc(friend, { c: 6 }, 'Ngopi reuni singkat', year);
          applyStatDelta(state, { kebahagiaan: 5, stres: -4 });
          addLog(state, `Aku bertemu ${friend.name} untuk ngopi singkat sambil tertawa mengingat cerita masa sekolah dulu.`, { tone: 'good' });
        } else {
          applyStatDelta(state, { disiplin: 2 });
          addLog(state, 'Kesibukan kerja dan tagihan rutin membuat satu tahun terasa melesat begitu cepat.');
        }
      }
    ],
    elder: [
      () => {
        const kid = state.npcs.find((n) => n.group === 'children' && n.alive);
        if (kid) {
          touchNpc(kid, { c: 7, r: 4 }, 'Menjenguk dan minum teh di beranda', year);
          applyStatDelta(state, { kebahagiaan: 8, stres: -6 });
          addLog(state, `${getNpcCallName(state, kid)} datang berkunjung membawa buah tangan dan kami mengobrol lama di beranda rumah.`, { tone: 'good' });
        } else {
          applyStatDelta(state, { kebahagiaan: 4, stres: -5 });
          addLog(state, 'Pagi yang cerah di teras rumah terasa begitu menenangkan sambil merapikan album foto lama.');
        }
      }
    ]
  };

  const key = age < 3 ? 'baby' : age < 6 ? 'toddler' : age < 13 ? 'child' : age < 19 ? 'teen' : age < 58 ? 'adult' : 'elder';
  const fn = rng.pick(pools[key]);
  if (fn) fn();
}

const NPC_ILLNESSES = ['intoleransi laktosa', 'tipes ringan', 'demam berdarah', 'radang tenggorokan', 'asam lambung'];

export function computeRibbon(state) {
  if (state.char.causeOfDeath === 'Sesi diakhiri lebih awal') return 'Hidup Terhenti';
  const net = getFinanceSnapshot(state).netWorth;
  if (net >= 1_500_000_000) return 'Sultan Nusantara';
  if (state.career.isAsn && state.career.years >= 12) return 'Abdi Negara';
  if (state.npcs.filter((n) => n.group === 'children').length >= 4) return 'Banyak Anak Banyak Rezeki';
  if (!state.char.skckClean) return 'Pembuat Onar';
  if (state.char.hidden.ketenaran >= 50) return 'Bintang Publik';
  if (state.char.age >= 90) return 'Panjang Umur';
  if (state.char.age >= 20 && state.npcs.some((n) => ['partner', 'children'].includes(n.group)) && state.char.stats.kebahagiaan >= 75 && state.char.reputation.keluarga >= 75) return 'Kepala Keluarga Teladan';
  if (state.char.age < 18 && state.char.stats.kebahagiaan >= 75 && state.char.reputation.keluarga >= 75) return 'Anak Kesayangan Keluarga';
  return 'Perintis Mandiri';
}

export function triggerDeath(state, cause) {
  state.char.alive = false;
  state.char.causeOfDeath = cause;
  const ribbon = computeRibbon(state);
  addLog(state, `Aku berpulang dengan tenang di usia ${state.char.age} tahun (${cause}). Gelar akhir hayat: ${ribbon}.`, { tone: 'bad' });
  const net = getFinanceSnapshot(state).netWorth;
  addToCemetery({
    id: `cem_${Date.now()}`,
    name: state.char.name,
    birthYear: state.char.birthYear,
    deathYear: currentYear(state),
    age: state.char.age,
    cause,
    ribbon,
    netWorth: net,
    ijazah: state.edu.ijazahTertinggi,
    job: state.career.title || 'Warga',
    generation: state.meta.generation
  });
  state.modalQueue.push({ type: 'death_summary', ribbon, netWorth: net, cause });
}

export function advanceTurn(state) {
  if (!state.char.alive) return;
  if (state.modalQueue.length > 0) return;

  // Save snapshot for Time Machine (max 6)
  if (state.meta.mode === 'santai') {
    const snap = JSON.parse(JSON.stringify({ ...state, snapshots: [] }));
    state.snapshots.push(snap);
    if (state.snapshots.length > 6) state.snapshots.shift();
  }

  ensureFinanceState(state);
  ensureCreditState(state);
  const closedYear = currentYear(state);
  const rng = getRng(state);
  // Step 1 (Bagian 2.1): Setiap tambah umur selalu +1 tahun, termasuk saat balita
  state.char.age += 1;
  state.char.ageMonths = 0;

  const age = state.char.age;
  const year = currentYear(state);
  const era = getEraInfo(year);
  resetAnnualQuotas(state);
  resetAnnualStatGain(state);
  ensureSystemicState(state);
  if (!state.char.brainrotReadThisYear) state.char.brainrotStreak = 0;
  state.char.brainrotReadThisYear = false;

  // Simpan status tahanan SEBELUM dikurangi 1 agar tahun terakhir tahanan tetap terkunci
  const imprisonedNow = isInPrison(state);

  // Pembuka Tahun Kontekstual (Annual Vibe Opener — anti-repetisi, bebas tahun kalender)
  const openerPartner = getPartner(state);
  const openerIsLdr = Boolean(openerPartner && openerPartner.alive && !getPartnerLocationStatus(state, openerPartner).sameLoc);
  const openerPool = resolveAnnualOpenerPoolKey(state, { inPrison: imprisonedNow, isLdrPartner: openerIsLdr });
  const openerText = pickVariedTemplate(state, openerPool, {
    age,
    country: state.char.country || 'Indonesia',
    cityName: getCity(state.char.cityId)?.name || 'kotaku',
    season: getSeason(year, state.char.ageMonths, state.char.religion),
    partnerName: openerPartner ? getNpcCallName(state, openerPartner) : 'pasangan',
    campusName: state.edu?.institusi?.name || state.edu?.jenjangAktif || 'kampus',
    schoolName: state.edu?.institusi?.name || state.edu?.jenjangAktif || 'sekolah',
    jobTitle: state.career?.title || 'pekerja'
  }, rng);
  if (openerText) addLog(state, openerText, { tone: imprisonedNow || state.char.isBurnout ? 'warn' : 'normal' });

  // Update stage background naturally by age & status
  if (imprisonedNow) {
    state.char.inPrison = Math.max(0, (Number(state.char.inPrison) || 0) - 1);
    setStage(state, 'penjara', 'crime', state.char.inPrison > 0 ? `Sisa Tahanan ${state.char.inPrison} Th` : 'Bebas dari Tahanan');
    if (state.char.inPrison === 0) addLog(state, 'Masa tahananku selesai dan aku resmi menghirup udara bebas kembali.', { tone: 'good' });
  } else if (age < 3) {
    setStage(state, 'kamar_bayi', 'baby', 'Kamar Bayi');
  } else if (state.edu.statusAktif === 'aktif_sekolah' || state.edu.statusAktif === 'aktif_kuliah') {
    setStage(state, 'kelas_modern', 'study', state.edu.institusi?.name || state.edu.jenjangAktif);
  } else if (state.career.jobId) {
    setStage(state, 'kantor', 'work', state.career.title);
  } else {
    setStage(state, 'rumah_pagi', 'idle', getCity(state.char.cityId).name);
  }

  // Step 2 (Bagian 2.1): Tedak Siten disesuaikan ke usia 1 tahun (tanpa hitungan bulan)
  if (age === 1 && !(state.char.usedEvents || []).includes('bayi_tedak_siten')) {
    state.modalQueue.push({ type: 'story_event', eventId: 'bayi_tedak_siten' });
  }

  // Step 2.5: Wajib Pop-Up KTP saat umur 17 (Bagian 1.1)
  if (age === GAMEPLAY_CONSTANTS.KTP_MIN_AGE && !state.char.licenses?.ktp) {
    state.modalQueue.push({ type: 'ktp_mandatory' });
  }

  // Step 2.6: Pilihan tinggal bersama orang tua vs pisah rumah mulai umur 18 (Bagian 1.5)
  const livingParents = getParents(state);
  if (age === 18 && livingParents.length > 0 && !state.char.livingChoicePrompted && state.char.kkStatus !== 'dicoret') {
    state.modalQueue.push({ type: 'living_choice' });
  } else if (age >= 18 && livingParents.length > 0) {
    const delta = state.char.livingWithParents ? GAMEPLAY_CONSTANTS.LIVING_TOGETHER_REL_DELTA : GAMEPLAY_CONSTANTS.LIVING_SEPARATE_REL_DELTA;
    state.npcs.filter((n) => n.alive && ['parents', 'siblings', 'grandparents', 'extended'].includes(n.group) && (n.group === 'parents' || n.inHousehold))
      .forEach((n) => { n.closeness = clamp(n.closeness + delta); });
  }

  // Peluang lahir Adik baru saat orang tua masih produktif (Bagian 1.5)
  const momAlive = getIbu(state);
  const dadAlive = getAyah(state);
  if (age >= 1 && age <= 9 && momAlive && dadAlive && momAlive.age <= 42 && state.npcs.filter((n) => n.group === 'siblings').length < 3 && rng.chance(0.11)) {
    const gAdik = rng.chance(0.5) ? 'L' : 'P';
    const surname = state.char.name.split(' ').slice(-1)[0] || 'Pratama';
    const existingSibs = state.npcs.filter((n) => n.group === 'siblings').length;
    const adikProfile = pickNameProfile(rng, gAdik, year, {
      cityId: state.char.cityId,
      religion: state.char.religion,
      culture: dadAlive.culture || momAlive.culture || null,
      familySurname: surname,
      caste: state.char.caste || null,
      birthOrder: Math.min(3, existingSibs + 1),
      usedNames: state.npcs.map((n) => n.name)
    });
    const adik = createNpc(rng, {
      id: `npc_adik_${Date.now()}`,
      name: adikProfile.fullName,
      nickname: adikProfile.nickname,
      culture: adikProfile.culture,
      gender: gAdik,
      role: gAdik === 'L' ? 'Adik Laki-laki' : 'Adik Perempuan',
      group: 'siblings',
      age: 0,
      birthYear: year,
      inHousehold: true,
      cityId: state.char.cityId,
      religion: state.char.religion,
      job: 'Bayi',
      closeness: 82,
      _bornThisTurn: true
    });
    adik._bornThisTurn = true;
    state.npcs.push(adik);
    addLog(state, `Kabar bahagia di rumah! Aku punya ${adik.role.toLowerCase()} baru bernama ${adik.name}.`, { tone: 'good' });
  }

  // Step 3: Orientation discovery at puberty (13)
  if (age === 13 && !state.char.orientationRevealed) {
    state.char.orientationRevealed = true;
    addLog(state, `Memasuki masa remaja, aku mulai menyadari perasaanku dan ketertarikanku (${state.char.orientation}).`);
  }

  // Step 4: Jadwal Mingguan 168 Jam -> Efek Stat, evaluasi dinamika lingkar sosial SEBELUM les tahun lalu kedaluwarsa, lalu perbarui pendaftaran Les tahunan (nonaktif saat dipenjara)
  let prevYearLes = [];
  if (!imprisonedNow) {
    const lesEntries = state.edu?.lesAktif || [];
    const shiftedLes = [];
    for (const l of lesEntries) {
      if (l && l.enrolledYear === closedYear) {
        l.enrolledYear = year;
        shiftedLes.push(l);
      }
    }
    applyWeeklyScheduleOnNewYear(state);
    evaluateSocialCircleDynamics(state);
    for (const l of shiftedLes) l.enrolledYear = closedYear;
    prevYearLes = captureLastYearLesBeforeExpire(state, closedYear);
    expireAnnualLesOnNewYear(state);
  }

  // Step 5: Random modern macro economic pressure (no calendar year triggers)
  if (state.char.age >= 18 && rng.chance(0.04)) {
    addLog(state, 'Tekanan inflasi dan gelombang PHK terasa di berbagai sektor ekonomi. Biaya hidup sedikit meningkat dan dunia kerja lebih kompetitif.', { tone: 'twist' });
    applyStatDelta(state, { stres: 6 });
  }

  // Step 6: Risiko Tilang (15%/tahun jika mengemudikan kendaraan tanpa SIM sesuai golongan — nonaktif di penjara)
  if (!imprisonedNow) checkAnnualTilang(state);

  // Step 7: Keuangan Tahunan Terpusat (Bagian 3.1 & 3.2 — Semua Tercatat di Tracker!)
  // Semua pemasukan & pengeluaran tahun berjalan dicatat di `closedYear` sebelum membuka buku tahun `year`
  ensureWniAdultState(state);
  if (!imprisonedNow && state.career.partTime) {
    if (state.career.partTime.studentOnly && state.edu.statusAktif !== 'aktif_kuliah') {
      addLog(state, `Kontrak paruh waktu kampus (${state.career.partTime.title}) otomatis berakhir karena masa kuliah selesai.`);
      state.career.partTime = null;
    } else {
      state.career.sideJobYears = (state.career.sideJobYears || 0) + 1;
      addIncome(state, 'Gaji', `Upah paruh waktu 12 bln (${state.career.partTime.title})`, state.career.partTime.salary * 12, { year: closedYear });
      if (state.career.jobId) applyStatDelta(state, { stres: 8, kesehatan: -2 });
    }
  }

  if (!imprisonedNow && state.career.jobId) {
    if (state.career.reqMotor && !state.finance.vehicles.some((v) => v.type === 'motor')) {
      firePlayer(state, 'kehilangan sepeda motor wajib operasional');
    } else if ((state.career.spKantor || 0) >= 3 || (state.career.performance || 65) < 20) {
      firePlayer(state, (state.career.spKantor || 0) >= 3 ? 'mencapai batas SP 3 HRD' : 'performa kerja di bawah ambang batas (<20%)');
    }
  }

  const sysMods = getCrossSectionModifiers(state);
  const annualTraitFx = getActiveTraitEffects(state);

  let retiredThisTurn = false;
  if (!imprisonedNow && state.career.jobId) {
    state.career.years += 1;
    state.career.yearsInLevel = (state.career.yearsInLevel || 0) + 1;
    const hasS1OrHigherNow = /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(state.edu?.ijazahTertinggi || '')
      || (state.edu?.ijazahList || []).some((x) => /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(x || ''));
    if (hasS1OrHigherNow) {
      state.career.postS1WorkYears = (state.career.postS1WorkYears || 0) + 1;
    }
    if (state.edu?.statusAktif === 'aktif_kuliah' && state.edu?.workWhileStudy) {
      applyStatDelta(state, { stres: 3, disiplin: 2 });
    }
    if (sysMods.careerPerfDelta !== 0) {
      state.career.performance = clamp((state.career.performance || 65) + sysMods.careerPerfDelta);
      if (sysMods.careerPerfDelta < 0) {
        addLog(state, 'Stres berat / kondisi kesehatan kurang prima menurunkan performa kerjaku di kantor.', { tone: 'warn', originSummary: 'Stres & kesehatan memengaruhi performa kerja' });
      }
    }
    // 12x gaji + 1x THR tahunan
    const annualGross = state.career.salary * 13;
    addIncome(state, 'Gaji', `Gaji & THR tahunan (${state.career.title})`, annualGross, { year: closedYear });
    const abroadNow = isCharacterAbroad(state);
    if (abroadNow && state.career.isAbroadJob) {
      state.char.foreignWorkYears = (state.char.foreignWorkYears || 0) + 1;
      const econ = getAbroadEconomyProfile(state.char.country);
      const effectiveTaxRate = (state.char.visa && typeof state.char.visa.taxRate === 'number')
        ? state.char.visa.taxRate
        : (econ?.taxRate ?? 0.18);
      const foreignTax = Math.round(annualGross * Math.max(0, effectiveTaxRate));
      state.finance.lastForeignTaxPaid = foreignTax;
      if (foreignTax > 0) {
        spendMoney(state, 'Lainnya', `Pajak Penghasilan ${state.char.country}`, foreignTax, { mandatory: true, year: closedYear });
      }
    } else {
      // Akumulasi JHT BPJS Ketenagakerjaan (pekerjaan formal domestik)
      if (isFormalJobForBpjsTk(state.career)) {
        accrueAnnualJht(state, annualGross);
      }
      // PPh 21 progresif domestik di atas PTKP (lewati saat berdomisili di luar negeri)
      if (!abroadNow) {
        const hasSpouse = state.npcs.some((n) => n.alive && (n.role === 'Suami' || n.role === 'Istri'));
        const numDeps = state.npcs.filter((n) => n.alive && n.group === 'children' && (n.age || 0) < 21).length;
        const pph21 = computeAnnualPph21(annualGross, closedYear, { married: hasSpouse, dependents: numDeps });
        if (pph21 > 0) {
          spendMoney(state, 'Lainnya', state.char.licenses?.npwpMode === 'nik_coretax' ? 'PPh 21 Tahunan (Coretax DJP)' : 'PPh 21 Tahunan', pph21, { mandatory: true, year: closedYear });
          state.finance.lastPph21Paid = pph21;
        }
      }
    }
    const seenCw = new Set();
    (state.career.coworkers || []).forEach((cw) => {
      if (!cw || seenCw.has(cw)) return;
      seenCw.add(cw);
      cw.closeness = clamp(cw.closeness - 2);
    });
    if (state.career.asnProbation && state.career.years >= 1) {
      state.career.asnProbation = false;
      state.career.levelIndex = 1;
      state.career.yearsInLevel = 0;
      state.career.title = state.career.ladder?.[1] || 'PNS Pertama (III/a)';
      state.career.salary = Math.round(state.career.salary * 1.25);
      addLog(state, `Aku lulus Latsar CPNS dan resmi dilantik menjadi PNS penuh (gaji 100%: ${rp(state.career.salary)}/bulan)!`, { tone: 'good' });
    }
    if (state.career.isAsn === 'pppk') {
      state.career.contractLeft -= 1;
      if (state.career.contractLeft <= 0) {
        if (state.career.performance >= 60) {
          state.career.contractLeft = 5;
          addLog(state, 'Evaluasi kinerja PPPK-ku memuaskan sehingga perjanjian kerja diperpanjang 5 tahun.', { tone: 'good' });
        } else {
          if (!Array.isArray(state.career.history)) state.career.history = [];
          const hasS1Now = /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(state.edu?.ijazahTertinggi || '')
            || (state.edu?.ijazahList || []).some((x) => /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(x || ''));
          state.career.history.push({ title: state.career.title, company: state.career.company, years: state.career.years || 0, postS1: hasS1Now, contractEnded: true });
          state.career.jobId = null;
          state.career.title = null;
          state.career.company = null;
          state.career.salary = 0;
          state.career.isAsn = null;
          state.career.asnProbation = false;
          state.career.coworkers = [];
          if (state.char.bpjsStatus === 'ppu') state.char.bpjsStatus = 'mandiri_aktif';
          addLog(state, 'Kontrak PPPK-ku tidak diperpanjang karena penilaian kinerja kurang memenuhi target.', { tone: 'bad' });
        }
      }
    }
    const pnsBup = state.career.bup || 58;
    const hasS1ForRetire = /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(state.edu?.ijazahTertinggi || '')
      || (state.edu?.ijazahList || []).some((x) => /(S1|Kedinasan|D4|Profesi|S2|S3|Doktor|Magister)/i.test(x || ''));
    const finalizeAutoRetirement = (retireTitle, pensionMonthly) => {
      retiredThisTurn = true;
      if (!Array.isArray(state.career.history)) state.career.history = [];
      state.career.history.push({ title: state.career.title, company: state.career.company, years: state.career.years || 0, postS1: hasS1ForRetire, retired: true });
      state.career.retired = true;
      state.career.pension = pensionMonthly;
      state.career.jobId = null;
      state.career.title = retireTitle;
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
      if ((!state.char.country || state.char.country === 'Indonesia') && state.char.bpjsStatus === 'ppu') {
        state.char.bpjsStatus = 'mandiri_aktif';
      }
    };
    if (state.career.isAsn === 'cpns' && age >= pnsBup) {
      const pnsPension = Math.round(state.career.salary * 0.55);
      finalizeAutoRetirement('Pensiunan PNS', pnsPension);
      addLog(state, `Memasuki usia ${pnsBup} tahun (BUP), aku resmi purna tugas sebagai PNS dengan uang pensiun ${rp(state.career.pension)}/bulan.`, { tone: 'good' });
    }
    const jpAge = getJpPensionAge(closedYear);
    if (!retiredThisTurn && !state.career.isAsn && !state.career.retired && isFormalJobForBpjsTk(state.career) && age >= jpAge) {
      const jpPension = Math.round(state.career.salary * 0.25);
      finalizeAutoRetirement('Pensiunan Swasta (JP BPJS TK)', jpPension);
      addLog(state, `Memasuki usia pensiun JP BPJS TK (${jpAge} tahun), aku resmi pensiun dengan manfaat berkala ${rp(state.career.pension)}/bulan.`, { tone: 'good' });
    }
  }
  if (state.career.pension > 0 && !retiredThisTurn) {
    addIncome(state, 'Gaji', 'Uang pensiun tahunan', state.career.pension * 12, { year: closedYear });
  }
  if (!imprisonedNow && !retiredThisTurn) {
    runAnnualWorkCycle(state);
  }

  if (!imprisonedNow) {
    const hasBizS2 = hasDegreeLevel(state, 'S2') && hasMajorInHistory(state, ['manajemen', 'ekonomi', 'akuntansi', 'agribisnis'], { minRank: 5 });
    const hasBizS1 = hasMajorInHistory(state, BUSINESS_DEGREE_BONUSES.majors, { minRank: 4 });
    const bizDegreeMult = hasBizS2 ? BUSINESS_DEGREE_BONUSES.s2BonusMult : (hasBizS1 ? BUSINESS_DEGREE_BONUSES.s1BonusMult : 1);
    state.career.businesses = state.career.businesses.filter((biz) => {
      const helperMult = 1 + Math.min(0.3, (biz.helpers?.length || 0) * 0.1);
      const mult = (rng.int(75, 135) / 100) * helperMult * bizDegreeMult;
      const annualProfit = Math.round(biz.monthlyNet * 12 * mult - biz.monthlyNet * 3);
      biz.cashBox += annualProfit;
      if (annualProfit < 0) biz.lossStreak += 1; else biz.lossStreak = 0;
      if (biz.lossStreak >= 2 || biz.cashBox < -biz.monthlyNet * 6) {
        addLog(state, `Usaha ${biz.name} terpaksa tutup karena terus merugi dua tahun berturut-turut.`, { tone: 'bad' });
        return false;
      }
      return true;
    });
  }

  state.finance.properties.forEach((p) => {
    if ((p.monthlyRent || 0) > 0 && p.rented !== false && !p.isLand) {
      addIncome(state, 'Sewa Kos', `Sewa tahunan ${p.name}`, p.monthlyRent * 12, { year: closedYear });
    }
    // Cek kewajiban hunian FLPP (tidak boleh kosong > 1 th atau disewakan ilegal)
    if (p.isFlpp) {
      if (!p.occupied || p.rented) {
        p.flppEmptyYears = (p.flppEmptyYears || 0) + 1;
        if (p.flppEmptyYears > 1 && !p.flppClawbackDone) {
          p.flppClawbackDone = true;
          const clawback = Math.round((p.value || 150000000) * 0.15);
          spendMoney(state, 'Properti dan KPR', `Penalti pelanggaran hunian FLPP (${p.name})`, clawback, { mandatory: true, year: closedYear });
          addLog(state, `Rumah subsidi FLPP (${p.name}) ketahuan kosong/disewakan melebihi batas! Subsidi dicabut & terkena penalti ${rp(clawback)}.`, { tone: 'bad' });
        }
      } else {
        p.flppEmptyYears = 0;
      }
    }
    if ((p.upkeep || 0) > 0) {
      spendMoney(state, 'Properti dan KPR', `Perawatan ${p.name}`, p.upkeep, { mandatory: true, year: closedYear });
    }
    // PBB terpisah dari perawatan: dukung saldo rekening dewasa bila kas kurang, sisanya tunggakan + denda
    const pbb = computeAnnualPbb(p);
    if (pbb > 0) {
      const canPayPbb = coverShortfallFromAdultBank(state, pbb, `Tarik rekening untuk PBB ${p.name}`, closedYear);
      if (canPayPbb) {
        spendMoney(state, 'Properti dan KPR', `PBB tahunan ${p.name}`, pbb, { mandatory: false, year: closedYear });
      } else {
        const penalty = Math.round(pbb * 0.02);
        p.pbbArrears = (p.pbbArrears || 0) + pbb + penalty;
        p.pbbMissedYears = (p.pbbMissedYears || 0) + 1;
        addLog(state, `Kas & saldo rekening tidak cukup membayar PBB ${p.name} (${rp(pbb)}). Tercatat tunggakan + denda menjadi ${rp(p.pbbArrears)}.`, { tone: 'warn' });
      }
    }
    p.value = Math.round(p.value * 1.045);
  });
  state.finance.vehicles.forEach((v) => {
    if ((v.upkeep || 0) > 0) {
      spendMoney(state, 'Kendaraan', `Pajak & servis ${v.name}`, v.upkeep, { mandatory: true, year: closedYear });
    }
    v.value = Math.round(v.value * 0.91);
  });

  // Bunga & biaya admin tahunan rekening bank
  processAnnualBankAccount(state, closedYear);
  // Iuran & status tahunan BPJS Kesehatan (termasuk transisi KRIS 2026)
  processAnnualBpjs(state, closedYear);

  const rawSaveBonus = Number(annualTraitFx.saveBonus || 0);
  const saveAdj = Math.max(-0.015, Math.min(0.015, rawSaveBonus > 0 ? 0.015 : rawSaveBonus < 0 ? -0.015 : 0));
  const depRate = 1.05 + saveAdj;
  state.finance.investments.deposito = Math.round((state.finance.investments.deposito || 0) * depRate);
  state.finance.investments.reksadana = Math.round((state.finance.investments.reksadana || 0) * (1 + rng.int(-3, 12) / 100));
  state.finance.investments.saham = Math.round((state.finance.investments.saham || 0) * (1 + rng.int(-16, 26) / 100));

  // Pembaruan kondisi aset, SBN/ORI, VIP perks, dan Aset Premium Nusantara
  processAnnualAssetsAndPremium(state, closedYear);

  // Bagian 3.2: Gaya Hidup (Hanya dipotong jika sudah pisah rumah & tidak dipenjara!)
  if (!imprisonedNow) {
    applyAnnualLifestyle(state, closedYear);
    if (age >= 17) {
      if (state.finance.lifestyle === 'mewah' || state.finance.lifestyle === 'sultan' || state.finance.loans.length > 0) {
        addHabitSignal(state, 'boros', 1);
      } else if (state.finance.lifestyle === 'hemat' || (state.finance.lifestyle === 'sederhana' && state.finance.cash > 0)) {
        addHabitSignal(state, 'hemat', 1);
      }
    }
  }

  // Sistem Cicilan, SLIK OJK, Leasing/Mata Elang, Pinjol Legal OJK vs Pinjol Ilegal
  processAnnualLoansAndCredit(state, closedYear);

  // Step 7.8 (dipindahkan sebelum tutup buku tahunan): Pendidikan Tahunan — Ekskul tahunAktif, Pengawasan Beasiswa, SPP/UKT Tahun ke-2+, Tunjangan LN, Ikatan Dinas & Homesick LN
  ensureAbroadEduFields(state);
  if (!imprisonedNow) {
    const edu = state.edu;
    applyAnnualEkskulProgress(state);

    const isEnrolledNow = ['aktif_sekolah', 'aktif_kuliah'].includes(edu.statusAktif);
    if (isEnrolledNow) {
      const isUni = edu.statusAktif === 'aktif_kuliah';
      // Pengawasan Beasiswa (peringatan dulu sebelum dicabut!)
      if (edu.beasiswa?.aktif && (edu.beasiswa.syaratMin || 0) > 0) {
        const curScore = isUni ? Number(edu.ipk || 0) : Number(edu.nilaiRapor ?? 0);
        const hasEvaluated = isUni ? curScore > 0 : (edu.lastReportCard !== null && curScore > 0);
        if (hasEvaluated && curScore < edu.beasiswa.syaratMin) {
          edu.beasiswa.peringatan = (Number(edu.beasiswa.peringatan) || 0) + 1;
          if (edu.beasiswa.peringatan >= TUITION_CONSTANTS.MAX_SCHOLARSHIP_WARNINGS) {
            const lostName = edu.beasiswa.nama || 'Beasiswa';
            edu.beasiswa.aktif = false;
            addLog(state, `${lostName} resmi dicabut karena nilai akademikku (${curScore}) terus di bawah syarat minimal (${edu.beasiswa.syaratMin}).`, { tone: 'bad' });
          } else {
            addLog(state, `Peringatan beasiswa (${edu.beasiswa.peringatan}/${TUITION_CONSTANTS.MAX_SCHOLARSHIP_WARNINGS}): nilai akademikku (${curScore}) turun di bawah syarat minimal ${edu.beasiswa.syaratMin}.`, { tone: 'warn' });
          }
        } else if (hasEvaluated && edu.beasiswa.peringatan > 0) {
          edu.beasiswa.peringatan = Math.max(0, edu.beasiswa.peringatan - 1);
        }
      }

      // Tagihan SPP/UKT Tahunan (Tahun ke-2 dst.)
      const effStudyYear = Number(edu.studyYear) > 0
        ? Number(edu.studyYear)
        : Math.floor((Math.max(1, Number(edu.kelasAtauSemester) || 1) - 1) / 2) + 1;
      if (isUni && edu.isMatriculationYear && effStudyYear >= 2) {
        edu.isMatriculationYear = false;
      }
      const isYear2Plus = isUni
        ? effStudyYear >= 2
        : ((edu.entryYear !== null && year > edu.entryYear) || (edu.jenjangAktif === 'SD/MI' && edu.kelasAtauSemester >= 2) || (edu.jenjangAktif === 'SMP/MTs' && edu.kelasAtauSemester >= 8) || ((edu.jenjangAktif === 'SMA/MA' || edu.jenjangAktif === 'SMK') && edu.kelasAtauSemester >= 11));
      const rawTuition = Number(edu.institusi?.biaya || 0);
      if (isYear2Plus && rawTuition > 0 && !edu.beasiswa?.aktif) {
        const discount = Math.min(0.9, Math.max(0, Number(edu.tuitionDiscountRatio) || 0));
        const annualTuition = Math.round(eraCost(rawTuition, year) * (1 - discount));
        if (annualTuition > 0) {
          const canPayTuition = coverShortfallFromAdultBank(
            state,
            annualTuition,
            `Tarik rekening untuk SPP/UKT ${edu.institusi?.name || edu.jenjangAktif}`,
            closedYear
          );
          if (canPayTuition) {
            spendMoney(state, 'Pendidikan', `SPP/UKT tahunan ${edu.institusi?.name || edu.jenjangAktif}`, annualTuition, { mandatory: true, year: closedYear });
            addLog(state, `Tagihan SPP/UKT tahunan ${edu.institusi?.name || edu.jenjangAktif} sebesar ${rp(annualTuition)} telah terbayar.`);
          } else if (!isUni && age < 17 && state.char.kkStatus !== 'dicoret' && canParentsSupport(state, annualTuition).ok) {
            edu.tuitionArrears = null;
            addLog(state, `Orang tuaku melunasi SPP tahunan ${edu.institusi?.name || edu.jenjangAktif} sebesar ${rp(annualTuition)}.`, { tone: 'good' });
          } else {
            edu.tuitionArrears = {
              amount: annualTuition,
              year,
              instName: edu.institusi?.name || edu.jenjangAktif,
              isSD: edu.jenjangAktif === 'SD/MI',
              isUni,
              warnings: (edu.tuitionArrears?.warnings || 0) + 1
            };
            addLog(state, `Peringatan tunggakan SPP/UKT! Tagihan ${rp(annualTuition)} di ${edu.tuitionArrears.instName} belum tercukupi. Segera pilih solusi penyelesaian.`, { tone: 'bad' });
            state.modalQueue.push({ type: 'tuition_arrears', arrears: edu.tuitionArrears });
          }
        }
      }

      // Bonus disiplin & bahasa otomatis dari tipe sekolah (boarding/pesantren/internasional/LN)
      const tradeoffs = edu.institusi?.tradeoffs;
      if (tradeoffs?.disciplineBonus > 0) {
        applyStatDelta(state, { disiplin: Math.round(tradeoffs.disciplineBonus) });
      }
      if (tradeoffs?.langBoost && typeof tradeoffs.langBoost === 'object') {
        state.char.languages = state.char.languages || {};
        for (const [lk, lv] of Object.entries(tradeoffs.langBoost)) {
          if (lv > 0) {
            state.char.languages[lk] = clamp((Number(state.char.languages[lk]) || 0) + Math.round(lv), 0, 100);
          }
        }
      }

      // Tagihan Kos / Asrama tahunan (hanya tahun ke-2+ agar tidak double-charge saat tahun masuk)
      const isHousingYear2Plus = isYear2Plus || (edu.entryYear !== null && closedYear > edu.entryYear);
      if (isHousingYear2Plus && edu.housing?.active && edu.housing.type !== 'rumah_ortu') {
        processAnnualStudentHousing(state, closedYear);
      }

      // Homesick & tunjangan hidup beasiswa saat kuliah di luar negeri
      if (edu.region === 'ABROAD' || edu.institusi?.isAbroad) {
        edu.homesick = clamp((edu.homesick || 0) + rng.int(-5, 8), 0, 100);
        if (edu.livingAllowanceYearly > 0) {
          addIncome(state, 'Lainnya', `Tunjangan hidup beasiswa (${edu.beasiswa?.nama || 'LN'})`, edu.livingAllowanceYearly, { year: closedYear });
        }
      }
    }

    // Progres masa ikatan dinas LPDP / wajib pulang
    if (edu.bondStatus === 'active' && (edu.bondYearsLeft || 0) > 0 && !isCharacterAbroad(state)) {
      edu.bondYearsLeft = Math.max(0, edu.bondYearsLeft - 1);
      if (edu.bondYearsLeft === 0) {
        edu.bondStatus = 'fulfilled';
        addLog(state, 'Selamat! Masa pengabdian wajib di Indonesia telah selesai sepenuhnya.', { tone: 'good' });
      }
    } else if (edu.bondStatus === 'permit' && (edu.permitYearsLeft || 0) > 0) {
      edu.permitYearsLeft = Math.max(0, edu.permitYearsLeft - 1);
      if (edu.permitYearsLeft === 0) {
        edu.bondStatus = 'active';
        addLog(state, 'Masa izin magang/riset sementara LPDP telah berakhir; aku harus kembali melanjutkan pengabdian di Indonesia.', { tone: 'warn' });
      }
    }

    // Lock #3: Pelunasan kewajiban pulang J-1 Fulbright (homeResidency2Y) saat berdomisili di Indonesia
    if (!isCharacterAbroad(state) && state.char.visa?.homeResidency2Y) {
      state.char.visa.homeResidencyYearsLeft = Math.max(0, Math.round(state.char.visa.homeResidencyYearsLeft || 0) - 1);
      if (state.char.visa.homeResidencyYearsLeft === 0) {
        state.char.visa.homeResidency2Y = false;
        addLog(state, 'Kewajiban pulang 2 tahun visa J-1 Fulbright telah lunas! Pintu kerja & lotre H-1B ke Amerika Serikat kini terbuka kembali.', { tone: 'good' });
      } else {
        addLog(state, `Kewajiban pulang J-1 di Indonesia berjalan (${state.char.visa.homeResidencyYearsLeft} th tersisa).`, { tone: 'normal' });
      }
    }

    // Lock #5: Progres program Ausbildung Jerman (stipend bulanan selama 3 th → lulus → Job-Seeker 2 th)
    let ausbildungCompletedThisTurn = false;
    if (isCharacterAbroad(state) && state.char.visa?.category === 'ausbildung') {
      const stipendYearly = eraCost(185000000, closedYear);
      addIncome(state, 'Gaji', 'Uang saku tahunan Ausbildung Jerman', stipendYearly, { year: closedYear });
      const nextYrs = Math.max(0, Math.round((state.char.visa.ausbildungYearsLeft || state.char.visa.yearsLeft || 1) - 1));
      state.char.visa.ausbildungYearsLeft = nextYrs;
      state.char.visa.yearsLeft = nextYrs;
      state.char.visaYearsLeft = nextYrs;
      if (nextYrs === 0) {
        ausbildungCompletedThisTurn = true;
        if (state.edu) {
          state.edu.ijazahList = state.edu.ijazahList || [];
          if (!state.edu.ijazahList.includes('Sertifikat Vokasi Ausbildung Jerman')) {
            state.edu.ijazahList.push('Sertifikat Vokasi Ausbildung Jerman');
          }
          if (!['S1', 'Profesi', 'S2', 'S3', 'Kedinasan'].includes(state.edu.ijazahTertinggi)) {
            state.edu.ijazahTertinggi = 'D3';
          }
        }
        setActiveVisa(state, {
          code: 'Job-Seeker',
          label: 'Job-Seeker Visa (2 th)',
          archetype: 'open_post_study',
          category: 'post_study_open',
          country: 'Jerman',
          yearsLeft: 2,
          ausbildungYearsLeft: 0,
          partTimeOnly: false
        });
        addLog(state, 'Selamat! Kamu lulus Ausbildung Jerman (3 th) dan mengantongi Sertifikat Vokasi Jerman. Visa beralih ke Job-Seeker (2 th).', { tone: 'good' });
      } else {
        addLog(state, `Ausbildung Jerman berjalan lancar (stipend ${rp(stipendYearly)}/th · sisa ${nextYrs} th).`, { tone: 'good' });
      }
    }

    // Hitung mundur Visa Sementara (post_study_open / post_study_limited / whv / grace_period)
    const curVisaCat = state.char.visa?.category || 'none';
    const isTemporaryVisa = ['post_study_open', 'post_study_limited', 'whv', 'grace_period'].includes(curVisaCat)
      || state.char.visaStatus === 'post_study';
    const curCountryRule = getCountryRule(state.char.country);
    const isUsOptVisa = curCountryRule?.id === 'us' || state.char.visa?.code === 'OPT';
    const activeRoleSafe = curVisaCat === 'whv'
      ? false // WHV tetap menghitung mundur walau bekerja
      : Boolean(isUsOptVisa && state.career?.jobId && state.career.isAbroadJob && !state.career.isRemote && curVisaCat === 'post_study_open'); // Hanya AS OPT yang memakai narasi khusus lotre H-1B

    const shouldTickVisa = !ausbildungCompletedThisTurn
      && isCharacterAbroad(state)
      && isTemporaryVisa
      && state.edu?.statusAktif !== 'aktif_kuliah'
      && (curVisaCat === 'whv' || curVisaCat === 'post_study_open' || !state.career?.jobId || curVisaCat === 'grace_period' || curVisaCat === 'post_study_limited')
      && curVisaCat !== 'ausbildung'
      && curVisaCat !== 'pr'
      && curVisaCat !== 'work_sponsored';

    if (shouldTickVisa && !activeRoleSafe) {
      const prevCountry = state.char.country;
      const vRule = getCountryRule(prevCountry);
      const nextLeft = Math.max(0, Math.round((state.char.visa?.yearsLeft ?? state.char.visaYearsLeft ?? 0) - 1));
      if (state.char.visa) state.char.visa.yearsLeft = nextLeft;
      state.char.visaYearsLeft = nextLeft;
      if (nextLeft === 0) {
        returnCharacterToIndonesia(state, {
          refundReason: 'visa habis',
          log: `Masa berlaku ${state.char.visa?.label || 'visa sementara'} di ${prevCountry} telah habis tanpa sponsor kerja tetap / PR. Aku harus pulang ke Indonesia.`,
          tone: 'warn'
        });
      } else if (vRule?.id === 'de' && curVisaCat === 'post_study_open' && nextLeft === 1) {
        addLog(state, `Peringatan akhir! Job-Seeker Visa Jerman tersisa 1 tahun lagi. Segera dapatkan kontrak sponsor EU Blue Card agar tidak dipulangkan.`, { tone: 'warn' });
      } else {
        addLog(state, `Sisa masa berlaku ${state.char.visa?.label || 'Visa Sementara'} di ${prevCountry}: ${nextLeft} tahun lagi.`, { tone: 'warn' });
      }
    } else if (shouldTickVisa && activeRoleSafe) {
      // AS OPT saat sudah bekerja: tetap hitung mundur agar pemain terdorong ikut lotre H-1B
      const prevCountry = state.char.country;
      const nextLeft = Math.max(0, Math.round((state.char.visa?.yearsLeft ?? state.char.visaYearsLeft ?? 0) - 1));
      if (state.char.visa) state.char.visa.yearsLeft = nextLeft;
      state.char.visaYearsLeft = nextLeft;
      if (nextLeft === 0) {
        returnCharacterToIndonesia(state, {
          refundReason: 'OPT habis',
          log: `Masa OPT di ${prevCountry} telah habis tanpa lolos sponsor H-1B. Aku harus pulang ke Indonesia.`,
          tone: 'warn'
        });
      } else {
        addLog(state, `Sisa masa OPT di ${prevCountry}: ${nextLeft} tahun lagi. Jangan lupa coba lotre H-1B (1×/th) di Tab Karir!`, { tone: 'warn' });
      }
    }
  }

  // Siklus tahunan Hub Kebugaran (perpanjang Gym anti-minus, Latihan Rutin anti-dobel, reset kuota & nutrisi)
  processAnnualFitnessTurn(state, closedYear, { inPrison: imprisonedNow });

  // Finalisasi Ringkasan Keuangan Tahun Lalu & buka buku tahun baru dengan saldo awal === saldo akhir!
  const yrSum = finalizeYearSummary(state, closedYear);
  const nextRec = ensureYearLedger(state, year);
  if (yrSum && nextRec && (!nextRec.entries || nextRec.entries.length === 0)) {
    nextRec.openingBalance = yrSum.closingBalance;
    nextRec.closingBalance = yrSum.closingBalance;
  }
  if (yrSum && (yrSum.totalIn > 0 || yrSum.totalOut > 0 || yrSum.debtAdded > 0)) {
    const topNote = yrSum.topExpenseCat ? ` (pos terbesar: ${yrSum.topExpenseCat} ${rp(yrSum.topExpenseAmt)})` : '';
    const debtNote = yrSum.debtAdded > 0 ? `, dengan tambahan utang ${rp(yrSum.debtAdded)}` : '';
    const finTxt = pickVariedTemplate(state, 'finance_summary', {
      closedAge: Math.max(0, state.char.age - 1),
      totalIn: rp(yrSum.totalIn),
      totalOut: rp(yrSum.totalOut),
      topNote,
      debtNote
    }, rng);
    addLog(state, finTxt);
  }

  // Step 8: Pregnancy delivery
  if (state.char.pregnant) {
    state.char.pregnant = false;
    const otherParentId = state.char.pregnantPartnerId || null;
    const otherParent = otherParentId
      ? state.npcs.find((n) => n && n.id === otherParentId)
      : getPartner(state);
    const marriedToOther = Boolean(
      otherParent
      && otherParent.group === 'partner'
      && (otherParent.role === 'Suami' || otherParent.role === 'Istri')
    );
    const isOutOfWedlock = Boolean(state.char.pregnantOutOfWedlock || !marriedToOther);

    const childGender = rng.chance(0.5) ? 'L' : 'P';
    const childCityId = isCharacterAbroad(state)
      ? (state.char.abroadCity || state.char.country)
      : state.char.cityId;
    const child = createNpc(rng, {
      role: childGender === 'L' ? 'Anak Laki-laki' : 'Anak Perempuan',
      group: 'children',
      gender: childGender,
      age: 0,
      birthYear: year,
      cityId: childCityId,
      religion: state.char.religion,
      job: 'Bayi',
      closeness: isOutOfWedlock ? 62 : 90
    });
    child.otherParentId = otherParent?.id || null;
    child.otherParentName = otherParent?.name || null;
    child.isOutOfWedlock = isOutOfWedlock;
    child.acknowledged = !isOutOfWedlock;
    child.birthStatus = isOutOfWedlock ? 'luar_nikah' : 'resmi';
    child._bornThisTurn = true;
    state.npcs.push(child);

    if (otherParent) {
      otherParent.hasChildWithPlayer = true;
      if (otherParent.group === 'exes') {
        otherParent.role = otherParent.gender === 'P' ? 'Ibu dari Anakmu' : 'Ayah dari Anakmu';
        otherParent.memories = otherParent.memories || [];
        otherParent.memories.unshift(`Melahirkan/memiliki anak bernama ${child.name} bersamamu (Usia ${state.char.age} th)`);
      }
    }

    state.char.pregnantPartnerId = null;
    state.char.pregnantOutOfWedlock = false;

    const livingParents = getParents(state);
    if (isOutOfWedlock) {
      applyStatDelta(state, { kebahagiaan: 6, stres: 14 }, { isMilestone: true });
      const parentLine = otherParent ? ` bersama ${otherParent.name}` : '';
      addLog(state, `${child.role}ku lahir di luar pernikahan${parentLine}. Kuberi nama ${child.name}.`, { tone: 'twist' });
      if (livingParents.length > 0 && !state.char.outOfWedlockExposed) {
        state.char.outOfWedlockStage = 2;
        state.char.outOfWedlockExposed = true;
        const sumClose = livingParents.reduce((a, p) => a + (p.closeness ?? 50), 0) / livingParents.length;
        const parentTone = livingParents.some((p) => ['keras kepala', 'galak', 'kolot'].includes(String(p.trait || '').toLowerCase()))
          ? 'angry'
          : (sumClose >= 72 ? 'accept' : 'demand_marriage');
        state.modalQueue.push({
          type: 'parent_pregnancy_confrontation',
          childId: child.id,
          childName: child.name,
          otherParentId: otherParent?.id || null,
          otherParentName: otherParent?.name || null,
          parentTone,
          stage: 'birth'
        });
      }
    } else {
      applyStatDelta(state, { kebahagiaan: 14, stres: 4 }, { isMilestone: true });
      addLog(state, `Tangisan bayi memecah ruangan! ${child.role}ku lahir dengan selamat dan kuberi nama ${child.name}.`, { tone: 'good' });
    }
  }

  // Step 9: NPC Aging, Life Milestones & Medical Mini-Arcs
  state.npcs.forEach((n) => {
    if (!n.alive) return;
    if (n._bornThisTurn) {
      delete n._bornThisTurn;
      return;
    }
    n.age += 1;
    if (n.group !== 'late' && n.group !== 'exes') {
      n.stress = clamp(n.stress + rng.int(-4, 4));
      if (n.sentiment && typeof n.sentiment === 'object') {
        n.sentiment.yearsLeft = (Number(n.sentiment.yearsLeft) || 1) - 1;
        if (n.sentiment.yearsLeft <= 0) n.sentiment = null;
      }
      if (n._hadCrisis || (n.stress ?? 30) >= 72) {
        n.mood = 'cemas';
        delete n._hadCrisis;
      } else if (n.illness || (n.stress ?? 30) >= 58) {
        n.mood = 'lelah';
      } else if (n.sentiment?.negative) {
        n.mood = 'sensitif';
      } else if (n.sentiment?.id === 'bangga') {
        n.mood = 'bangga';
      } else if ((n.closeness ?? 50) >= 76 && (n.stress ?? 30) < 45 && rng.chance(0.45)) {
        n.mood = 'senang';
      } else {
        n.mood = 'tenang';
      }
    }
    if ((n.group === 'siblings' || n.group === 'children') && n.age === 6) {
      n.job = 'Pelajar SD';
      addLog(state, `${n.role}ku, ${n.name}, mulai masuk sekolah dasar tahun ini.`);
    } else if ((n.group === 'siblings' || n.group === 'children') && n.age === 12) {
      n.job = 'Pelajar SMP';
      addLog(state, `${n.role}ku, ${n.name}, resmi melanjutkan ke bangku SMP.`);
    } else if ((n.group === 'siblings' || n.group === 'children') && n.age === 18) {
      n.job = 'Mahasiswa / Pekerja';
      addLog(state, `${n.role}ku, ${n.name}, telah lulus SMA dan mulai menata kehidupan dewasanya.`);
    }
    if (n.illness) {
      n.illnessYears += 1;
      if (n.illnessYears >= 1 && rng.chance(0.72)) {
        addLog(state, `${n.role}ku, ${n.name}, sudah sembuh dari ${n.illness}.`, { tone: 'good' });
        n._recentlyRecovered = true;
        n.illness = null;
        n.illnessYears = 0;
      }
    } else if (n.group !== 'pets' && n.group !== 'exes' && rng.chance(0.04)) {
      n.illness = rng.pick(NPC_ILLNESSES);
      n.illnessYears = 0;
      addLog(state, `${n.role}ku, ${n.name}, didiagnosis mengalami ${n.illness}.`, { tone: 'warn' });
    }
    const maxAge = n.group === 'pets' ? 14 : 84;
    if (n.age > maxAge - 12 && rng.chance((n.age - (maxAge - 15)) * 0.04)) {
      n.alive = false;
      n.causeOfDeath = n.group === 'pets' ? 'Usia tua' : 'Sebab alami di usia lanjut';
      const oldGroup = n.group;
      n.group = 'late';
      if (oldGroup !== 'exes') {
        const isFamily = ['parents', 'step_parents', 'siblings', 'step_siblings', 'grandparents', 'extended', 'in_laws', 'partner', 'children', 'step_children', 'grandchildren', 'nieces'].includes(oldGroup);
        const isFriend = oldGroup === 'friends';
        let happyLoss = 0;
        if (n.closeness >= GAMEPLAY_CONSTANTS.GRIEF_REL_THRESHOLD) {
          happyLoss = isFamily ? GAMEPLAY_CONSTANTS.GRIEF_FAMILY_HAPPY : isFriend ? GAMEPLAY_CONSTANTS.GRIEF_FRIEND_HAPPY : -6;
          applyStatDelta(state, { kebahagiaan: happyLoss, stres: 8 });
        } else {
          applyStatDelta(state, { stres: 3 });
        }
        const lossNote = happyLoss < 0 ? ` (Bahagia ${happyLoss})` : '';
        addLog(state, `Kabar duka: ${n.role}ku, ${n.name} (${n.age} th), meninggal dunia karena ${n.causeOfDeath.toLowerCase()}.${lossNote}`, { tone: 'bad' });
        if (isFamily) {
          state.npcs.forEach((other) => {
            if (other.alive && ['parents', 'siblings', 'partner', 'children'].includes(other.group)) {
              other._hadCrisis = true;
            }
          });
        }
      }
    }
  });

  // Step 9.05: Evolusi Kepribadian NPC Tahunan (cooldown 4 tahun)
  evaluateAnnualNpcEvolution(state, year);

  // Step 9.08: Dinamika Pasangan — akumulasi LDR, risiko selingkuh balik, & biaya pasangan Dependent Visa
  if (!imprisonedNow) {
    evaluateAnnualPartnerCheating(state, year);
    const activePartner = getPartner(state);
    if (activePartner && activePartner.alive) {
      const pLoc = getPartnerLocationStatus(state, activePartner);
      if (pLoc.isAbroadPlayer && activePartner.inHousehold && activePartner.visa && activePartner.visa.canWork === false) {
        const depLiving = eraCost(8500000, year);
        spendMoney(state, 'Kebutuhan Harian', `Biaya hidup tambahan pasangan (${activePartner.visa.code}) di ${state.char.country}`, depLiving, { mandatory: true });
        activePartner.stress = clamp((activePartner.stress ?? 30) + 5);
        addLog(state, `${activePartner.name} (visa ${activePartner.visa.code}, tidak boleh bekerja) sempat merasa homesick di ${state.char.country}. Biaya hidup tambahan tercatat ${rp(depLiving)}.`, { tone: 'warn' });
      }
    }
  }

  // Step 9.1: Siklus tahunan HP (sinkronisasi kepemilikan, pesan masuk & reset kuota)
  processAnnualPhoneTurn(state, year);

  // Step 9.15: Reset pereda poin interaksi tahunan & jalankan Jaga Relasi Otomatis sebelum cek relasi terabaikan
  processAnnualSocialMaintenance(state);

  // Step 9.2: Timbal Balik Lintas Bagian — Hubungan renggang bila lama tak disapa
  evaluateRelationshipNeglect(state);

  // Update total anggaran orang tua dari penghasilan aktif mereka (otomatis 0 bila sudah tiada/tanpa penghasilan)
  const liveParentIncome = state.npcs.filter((n) => n.group === 'parents' && n.alive).reduce((a, p) => a + (p.monthlySalary || 0), 0);
  state.finance.parentBudgetYearly = liveParentIncome * 12;

  // Step 9.5: Penurunan status kebiasaan & dampak tahunan kota domisili (kota nonaktif di penjara)
  evaluateLifestyleDecay(state);
  if (!imprisonedNow) applyAnnualCityEffect(state);

  // Step 9.6 & Step 10: Rebalancing Stat Tahunan (usia, stres, burnout, utang, sosial, hedonic, kebugaran pasif, & penyakit)
  const traitFx = getActiveTraitEffects(state);
  processAnnualStatRebalance(state, {
    rng,
    inPrison: imprisonedNow,
    closedAge: Math.max(0, age - 1),
    traitFx
  });
  state.char.avgHealthSum += state.char.stats.kesehatan;
  state.char.avgHealthCount += 1;

  if (state.char.illnesses.length === 0 && rng.chance(0.08)) {
    const ill = rng.pick(age > 45 ? ['Hipertensi', 'Asam Urat', 'Maag Kronis', 'Flu Berat'] : ['Flu Demam', 'Tipes Ringan', 'Maag / GERD', 'DBD']);
    addIllness(state, ill, { diagnosedYear: year, severity: 'ringan' });
    addLog(state, `Badanku terasa tidak enak; dokter menduga aku terkena ${ill}.`, { tone: 'warn' });
  }

  const baseP = 0.0004 + 0.0001 * Math.exp(0.084 * age);
  let pDeath = baseP * Math.pow(2, (50 - state.char.stats.kesehatan) / 25);
  if (state.char.stats.kesehatan < 15) pDeath += 0.25 * Math.pow((15 - state.char.stats.kesehatan) / 15, 2);
  if (age >= 1 && rng.chance(Math.min(0.9, pDeath))) {
    triggerDeath(state, state.char.stats.kesehatan <= 15 ? 'Komplikasi kesehatan berat' : 'Usia lanjut dan sebab alami');
    return;
  }

  // Step 10.8: Queue Education Turn Modals dulu agar Ujian Akhir SMA (Kelas 12) selalu berjalan sebelum tawaran kuliah
  if (!imprisonedNow) {
    queueEducationTurnModals(state);
    if (prevYearLes.length > 0 && !state.modalQueue.some((m) => m?.type === 'les_renewal')) {
      state.modalQueue.push({
        type: 'les_renewal',
        fromYear: closedYear,
        year
      });
    }
  }

  // Step 11: Evaluasi seleksi berkala & target Rencana Masa Depan (MEXT/GKS/Akmil/STAN/CPNS) — nonaktif di penjara
  if (!imprisonedNow) processAnnualFuturePlans(state);

  // Step 12A (Bagian 2.4): Terapkan akibat jawaban pertanyaan wajib di tahun yang baru
  const decisionOutcomes = applyPendingPreTurnConsequences(state);

  // Step 12B (Bagian 2.3): Jalankan kejadian acak tahunan dari bank 180 skenario (cooldown 5 th)
  const randomScenario = triggerRandomAnnualScenario(state);

  // Tampilkan pop up kejadian & akibat jawaban di awal tahun baru
  if (decisionOutcomes.length > 0 || randomScenario) {
    state.modalQueue.unshift({
      type: 'turn_outcomes',
      year,
      age,
      outcomes: decisionOutcomes,
      scenario: randomScenario
    });
  }

  // Step 12C: Queue Delayed Causal Callbacks + Random Plot Twists + One-off Story Events
  const annualEvents = pickAnnualEventsForTurn(state);
  for (const evModal of annualEvents) {
    state.modalQueue.push(evModal);
  }
}

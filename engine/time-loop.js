import { CITIES, getCity, getEraInfo, eraCost, rp, getSeason } from '../data/eras.js?v=v45';
import { pickNameProfile } from '../data/names.js?v=v45';
import { clamp, clampFloat, getRng, makeUniqueId } from './rng.js?v=v45';
import { addLog, setStage, pickVariedTemplate, resolveAnnualOpenerPoolKey } from './journal.js?v=v45';
import { currentYear, resetAnnualQuotas, applyStatDelta, getParents, getPartner, isInPrison, addIllness, removeIllness, canParentsSupport, getNpcCallName, addLegalGrievance } from './rules.js?v=v45';
import { firePlayer, processAnnualMarketTurn, processAnnualBusinessesTurn, processAnnualPoliticsTurn } from './career-assets-engine.js?v=v45';
import { GAMEPLAY_CONSTANTS } from '../data/sim-data.js?v=v45';
import { checkAnnualTilang } from './license-engine.js?v=v45';
import { applyWeeklyScheduleOnNewYear } from './schedule-engine.js?v=v45';
import { expireAnnualLesOnNewYear, captureLastYearLesBeforeExpire } from './les-engine.js?v=v45';
import { ensureFinanceState, ensureYearLedger, addIncome, spendMoney, applyAnnualLifestyle, isLivingWithParents, finalizeYearSummary, getFinanceSnapshot, processAnnualBankAccount, coverShortfallFromAdultBank, creditPayrollIncome } from './finance-engine.js?v=v45';
import { queueEducationTurnModals, applyAnnualEkskulProgress, clearEkskulOnLeave } from './education-engine.js?v=v45';
import { pickAnnualEventsForTurn, triggerRandomAnnualScenario, applyPendingPreTurnConsequences } from './events-engine.js?v=v45';
import { evaluateLifestyleDecay } from './lifestyle-decay.js?v=v45';
import { createNpc } from './state.js?v=v45';
import { inheritAvatar } from './avatar-v2-engine.js?v=v45';
import { addToCemetery } from './storage.js?v=v45';
import { applyAnnualCityEffect, getActiveTraitEffects, addHabitSignal } from './causal-engine.js?v=v45';
import {
  ensureSystemicState, evaluateRelationshipNeglect,
  evaluateSocialCircleDynamics, getCrossSectionModifiers
} from './systemic-logic.js?v=v45';
import { ensureCreditState, processAnnualLoansAndCredit, processAnnualAutoDebt } from './credit-pinjol-engine.js?v=v45';
import { processAnnualAssetsAndPremium } from './assets-shop-engine.js?v=v45';
import { RENT_PRICING_STRATEGIES } from '../data/assets-shop-data.js?v=v45';
import { processAnnualFuturePlans } from './future-plans-engine.js?v=v45';
import { TUITION_CONSTANTS } from '../data/career-edu-config.js?v=v45';
import { ensureAbroadEduFields, isCharacterAbroad, returnCharacterToIndonesia, setActiveVisa, refundBlockedAccount } from './abroad-engine.js?v=v45';
import { getAbroadEconomyProfile } from '../data/abroad-jobs-data.js?v=v45';
import { getCountryRule } from '../data/visa-rules-data.js?v=v45';
import {
  ensureWniAdultState, computeAnnualPbb, processAnnualBpjs, isBpjsActive,
  isFormalJobForBpjsTk, accrueAnnualJht, computeFormalPayrollDeductions, getJpPensionAge, computeAnnualPph21
} from './wni-adult-engine.js?v=v45';
import { processAnnualPhoneTurn } from './phone-engine.js?v=v45';
import { evaluateAnnualNpcEvolution } from './npc-evolution.js?v=v45';
import { evaluateAnnualPartnerCheating, getPartnerLocationStatus } from './partner-engine.js?v=v45';
import { processAnnualStudentHousing, clearStudentHousingOnLeave } from './student-housing-engine.js?v=v45';
import { runAnnualWorkCycle } from './work-events-engine.js?v=v45';
import { processAnnualSocialMaintenance } from './social-interaction-engine.js?v=v45';
import { processAnnualFitnessTurn } from './fitness-engine.js?v=v45';
import { processAnnualStatRebalance, resetAnnualStatGain } from './stat-balance-engine.js?v=v45';
import {
  processAnnualUnderworldTurn, processAnnualKeratonTurn, processAnnualEliteTurn,
  processAnnualFameTurn, ELITE_PHILANTHROPY_RIBBON_THRESHOLD
} from './underworld-engine.js?v=v45';

export const PROGRESSIVE_UNLOCK_MILESTONES = [
  { age: 6, id: 'school_schedule', title: 'Sekolah & Jadwal', summary: 'Fitur Baru Terbuka: Sekolah, Jadwal 168 Jam, dan Belanja Anak kini aktif.' },
  { age: 10, id: 'phone_chat', title: 'HP & ChatAja', summary: 'Fitur Baru Terbuka: Menu HP & ChatAja kini terbuka untuk menyapa keluarga dan teman.' },
  { age: 13, id: 'social_romance', title: 'Medsos & Asmara', summary: 'Fitur Baru Terbuka: Media Sosial, Asmara Remaja, dan Lingkaran Pergaulan kini aktif.' },
  { age: 18, id: 'adult_career_finance', title: 'Karier Dewasa, Investasi, Bisnis & Pinjol', summary: 'Fitur Baru Terbuka: Karier Dewasa, Bisnis, Investasi, Properti & Pinjaman kini terbuka.' }
];

export function getFeatureUnlockFlags(age) {
  const a = Number(age) || 0;
  return {
    isEarlyChild: a < 6,
    schoolAndSchedule: a >= 6,
    assetsBasic: a >= 6,
    phoneAndChat: a >= 10,
    partTimeWork: a >= 12,
    medsosAndRomance: a >= 13,
    adultFinanceAndCareer: a >= 18
  };
}

export const NATIONAL_NEWS_HEADLINES = [
  { tag: 'Ekonomi', title: 'Harga beras & bahan pokok stabil usai panen raya di sentra pangan Jawa–Sumatera.' },
  { tag: 'Infrastruktur', title: 'Jalur kereta cepat antarkota mencatat lonjakan penumpang saat akhir pekan panjang.' },
  { tag: 'Teknologi', title: 'Startup AI dan pembayaran QR lintas negara makin ramai dipakai pedagang UMKM.' },
  { tag: 'Budaya', title: 'Festival kuliner kaki lima Nusantara menembus daftar wisata favorit Asia Tenggara.' },
  { tag: 'Pendidikan', title: 'Kuota beasiswa riset dan vokasi nasional tahun ini bertambah bagi mahasiswa berprestasi.' },
  { tag: 'Lingkungan', title: 'Gerakan panel surya atap dan transportasi listrik mulai populer di kota-kota besar.' },
  { tag: 'Olahraga', title: 'Tim bulu tangkis dan sepak bola muda mencetak prestasi gemilang di turnamen regional.' },
  { tag: 'Kesehatan', title: 'Layanan skrining kesehatan gratis di puskesmas digital mendapat antusiasme tinggi warga.' },
  { tag: 'Pasar Kerja', title: 'Tren kerja jarak jauh (remote) dan ekonomi kreatif membuka ribuan peluang karier baru.' },
  { tag: 'Properti', title: 'Minat hunian dekat stasiun dan kota wisata melonjak tajam sepanjang tahun ini.' }
];

export function getNationalNewsDigest(state) {
  const year = currentYear(state);
  const macro = state?.meta?.macroCondition || state?.meta?.lastMacroCondition || 'normal';
  const macroLabel = macro === 'boom' ? 'Boom' : macro === 'recession' ? 'Resesi' : 'Normal';
  const macroTone = macro === 'boom' ? 'good' : macro === 'recession' ? 'bad' : 'neutral';
  const inflationPct = macro === 'recession' ? '7,4%' : macro === 'boom' ? '4,1%' : '2,9%';
  const inflationNote = macro === 'recession'
    ? 'Harga kebutuhan naik (+10% biaya hidup), suku bunga ketat, sektor defensif lebih tahan banting.'
    : macro === 'boom'
      ? 'Ekspansi bisnis kuat, valuasi properti & saham melonjak (+22% momentum jual properti).'
      : 'Pertumbuhan stabil, inflasi terkendali, peluang seimbang di pasar kerja & investasi.';

  const mkt = state?.finance?.market || {};
  const cryptoSent = mkt.cryptoSentiment || 'normal';
  const cryptoTrend = cryptoSent === 'bull'
    ? 'Bullish (Reli Kuat)'
    : cryptoSent === 'bear'
      ? 'Bearish (Koreksi Dalam)'
      : 'Sideways (Volatil Terukur)';
  const stockTrend = macro === 'boom'
    ? 'IDX Menguat — Sektor Siklikal & Teknologi Memimpin'
    : macro === 'recession'
      ? 'IDX Tertekan — Saham Defensif & Dividen Jadi Incaran'
      : 'IDX Stabil — Rotasi Sektor Perbankan & Konsumer';

  const seedNum = Math.abs((year * 31) + String(state?.char?.name || 'id').length * 7);
  const newsItem = NATIONAL_NEWS_HEADLINES[seedNum % NATIONAL_NEWS_HEADLINES.length];
  const marketRumors = Array.isArray(mkt.marketNews) ? mkt.marketNews.slice(0, 2) : [];

  return {
    year,
    macroCondition: macro,
    macroLabel,
    macroTone,
    inflationPct,
    inflationNote,
    stockTrend,
    cryptoTrend,
    headline: newsItem,
    marketRumors
  };
}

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
  if ((state.elite?.totalPhilanthropy || 0) >= ELITE_PHILANTHROPY_RIBBON_THRESHOLD) return 'Filantropis Nusantara';
  const net = getFinanceSnapshot(state).netWorth;
  if (net >= 1_500_000_000) return 'Sultan Nusantara';
  if (state.career.isAsn && state.career.years >= 12) return 'Abdi Negara';
  if (state.npcs.filter((n) => n.group === 'children').length >= 4) return 'Banyak Anak Banyak Rezeki';
  if ((state.underworld?.rankIdx || 0) >= 3 && !state.char.skckClean) return 'Bos Sindikat Legendaris';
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
    id: makeUniqueId('cem'),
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

function getChildAnnualCostBase(childAge) {
  const a = Number(childAge) || 0;
  if (a < 6) return 4200000;   // Susu, popok, imunisasi, PAUD/TK
  if (a < 12) return 3600000;  // Seragam, buku, uang jajan SD
  if (a < 15) return 4800000;  // Kebutuhan sekolah & jajan SMP
  if (a < 18) return 6000000;  // Kebutuhan SMA/SMK & kegiatan
  if (a < 22) return 7500000;  // Dukungan kuliah / dewasa muda
  return 0;
}

export function processAnnualHouseholdEconomy(state, closedYear) {
  if (!state?.char?.alive || isInPrison(state)) {
    return { partnerContribution: 0, spouseUpkeep: 0, childCost: 0, childSupportCost: 0 };
  }
  const abroadNow = isCharacterAbroad(state);
  const colMult = abroadNow ? (getAbroadEconomyProfile(state.char.country).livingCostMult || 1.5) : 1;
  let partnerContribution = 0;
  let spouseUpkeep = 0;
  let childCost = 0;
  let childSupportCost = 0;

  // 1. Kontribusi ekonomi pasangan sah (Suami / Istri) yang tinggal serumah
  const activePartner = getPartner(state);
  const marriedHome = Boolean(
    activePartner && activePartner.alive
    && (activePartner.role === 'Suami' || activePartner.role === 'Istri')
    && activePartner.inHousehold
  );
  if (marriedHome) {
    const pSal = Math.max(0, Math.round(Number(activePartner.monthlySalary) || 0));
    if (pSal > 0) {
      const shareRatio = activePartner.financeShared ? 0.45 : 0.30;
      partnerContribution = Math.round(pSal * 12 * shareRatio);
      activePartner.savings = Math.round((activePartner.savings || 0) + pSal * 12 * 0.20);
      addIncome(state, 'Pemberian Keluarga', `Kontribusi nafkah rumah tangga (${activePartner.name})`, partnerContribution, { year: closedYear });
      addLog(state, `${activePartner.name} ikut menyumbang ${rp(partnerContribution)} tahun ini untuk kebutuhan rumah tangga kami.`, { tone: 'good' });
    } else if (!isLivingWithParents(state) && !(abroadNow && activePartner.visa && activePartner.visa.canWork === false)) {
      spouseUpkeep = Math.round(eraCost(3600000, closedYear) * colMult);
      coverShortfallFromAdultBank(state, spouseUpkeep, `Tarik rekening untuk kebutuhan ${activePartner.name}`, closedYear);
      spendMoney(state, 'Kebutuhan Harian', `Kebutuhan harian pasangan (${activePartner.name})`, spouseUpkeep, { mandatory: true, year: closedYear });
    }
  }

  // 2. Nafkah anak pasca cerai (untuk mantan pasangan yang memegang hak asuh anak <18 th)
  const childSupportBilledIds = new Set();
  const exWithSupport = (state.npcs || []).filter((n) => n && n.alive && n.group === 'exes' && n.childSupportActive);
  for (const ex of exWithSupport) {
    const eligibleIds = Array.isArray(ex.childSupportChildIds) ? ex.childSupportChildIds : [];
    const minorKids = (state.npcs || []).filter((c) => (
      c && c.alive && c.group === 'children'
      && (Number(c.age) || 0) < 18
      && !c.abandoned && c.acknowledged !== false
      && (eligibleIds.includes(c.id) || c.otherParentId === ex.id)
    ));
    if (!minorKids.length) {
      ex.childSupportActive = false;
      continue;
    }
    minorKids.forEach((k) => childSupportBilledIds.add(k.id));
    const billCount = Math.min(3, minorKids.length);
    const supportAmt = Math.round(eraCost(3600000 * billCount, closedYear) * colMult);
    coverShortfallFromAdultBank(state, supportAmt, `Tarik rekening untuk nafkah anak (${ex.name})`, closedYear);
    const sp = spendMoney(state, 'Kebutuhan Harian', `Nafkah anak pasca cerai (${ex.name}, ${minorKids.length} anak)`, supportAmt, { mandatory: true, year: closedYear });
    childSupportCost += supportAmt;
    if (sp.debtAdded > 0) {
      minorKids.forEach((k) => { k.closeness = clamp((k.closeness ?? 50) - 4); });
      ex.closeness = clamp((ex.closeness ?? 30) - 5);
      addLog(state, `Kewajiban nafkah anak kepada ${ex.name} (${rp(supportAmt)}) tidak tercukupi dari kas sehingga masuk Utang dan membuat hubungan merenggang.`, { tone: 'warn' });
    } else {
      addLog(state, `Aku menyalurkan nafkah tahunan sebesar ${rp(supportAmt)} untuk ${minorKids.length} anak bersama ${ex.name}.`);
    }
  }

  // 3. Biaya pengasuhan & pendidikan anak tanggungan (usia 0-21 th, untuk orang tua dewasa 18+)
  if ((state.char.age || 0) >= 18) {
    const depKids = (state.npcs || []).filter((c) => (
      c && c.alive && c.group === 'children'
      && (Number(c.age) || 0) < 22
      && !c.abandoned && c.acknowledged !== false
      && !childSupportBilledIds.has(c.id)
    ));
    if (depKids.length > 0) {
      const busyWithoutPartner = !marriedHome && Boolean(state.career?.jobId || state.edu?.statusAktif === 'aktif_kuliah');
      let totalBase = 0;
      for (const kid of depKids) {
        totalBase += getChildAnnualCostBase(kid.age);
        if ((Number(kid.age) || 0) < 6 && busyWithoutPartner) {
          totalBase += 2400000; // Penitipan anak / pengasuh ringan bagi orang tua tunggal yang bekerja/kuliah
        }
      }
      childCost = Math.round(eraCost(totalBase, closedYear) * colMult);
      if (childCost > 0) {
        coverShortfallFromAdultBank(state, childCost, 'Tarik rekening untuk biaya pengasuhan anak', closedYear);
        const spKid = spendMoney(state, 'Kebutuhan Harian', `Biaya pengasuhan dan pendidikan (${depKids.length} anak)`, childCost, { mandatory: true, year: closedYear });
        const kidNames = depKids.slice(0, 3).map((k) => k.name.split(' ')[0]).join(', ');
        addLog(
          state,
          `Biaya pengasuhan dan pendidikan ${depKids.length} anak (${kidNames}) tahun ini tercatat ${rp(childCost)}.${spKid.debtAdded > 0 ? ` Kekurangan ${rp(spKid.debtAdded)} masuk ke Utang.` : ''}`,
          { tone: spKid.debtAdded > 0 ? 'warn' : 'normal' }
        );
      }
    }
  }

  return { partnerContribution, spouseUpkeep, childCost, childSupportCost };
}

export function processParentInheritance(state, year) {
  if (!state?.char || state.char.parentInheritanceClaimed) return { distributed: false, share: 0 };
  const livingParents = (state.npcs || []).filter((n) => n && n.alive && n.group === 'parents');
  if (livingParents.length > 0) return { distributed: false, share: 0 };

  state.char.parentInheritanceClaimed = true;
  const strataEstateMap = {
    miskin: 15000000,
    menengah_bawah: 60000000,
    menengah: 200000000,
    atas: 900000000,
    konglomerat: 3200000000,
    kaya: 900000000,
    sultan: 3200000000
  };
  const deceasedParents = (state.npcs || []).filter((n) => (
    n && !n.alive && (n.role === 'Ayah' || n.role === 'Ibu' || n.group === 'parents')
  ));
  const savedSum = deceasedParents.reduce((s, p) => s + Math.max(0, Math.round(p.savings || 0)), 0);
  const strataBase = eraCost(strataEstateMap[state.char.strata] || 150000000, year);
  const totalEstate = Math.max(strataBase, savedSum + Math.round(strataBase * 0.65));

  if (state.char.kkStatus === 'dicoret') {
    addLog(state, 'Setelah kedua orang tua berpulang, pembagian harta warisan keluarga tidak mencantumkan namaku karena statusku masih dicoret dari Kartu Keluarga.', { tone: 'warn' });
    return { distributed: true, disinherited: true, totalEstate, share: 0 };
  }

  const livingSibs = (state.npcs || []).filter((n) => n && n.alive && n.group === 'siblings').length;
  const heirCount = 1 + livingSibs;
  const share = Math.max(0, Math.round(totalEstate / heirCount));
  if (share > 0) {
    addIncome(state, 'Pemberian Keluarga', 'Warisan peninggalan orang tua', share, { year });
    const sibNote = livingSibs > 0 ? ` (dibagi rata bersama ${livingSibs} saudara kandung)` : ' sebagai ahli waris tunggal';
    addLog(state, `Setelah kedua orang tua berpulang, aku menerima harta warisan keluarga sebesar ${rp(share)}${sibNote}.`, { tone: 'good' });
  }
  return { distributed: true, disinherited: false, totalEstate, heirCount, share };
}

export function advanceTurn(state) {
  if (!state.char.alive) return;
  if (state.modalQueue.length > 0) return;

  // Save snapshot for Time Machine (max 3, trimmed to prevent localStorage bloat)
  if (state.meta.mode === 'santai') {
    const trimJournalToMaxEntries = (journal, maxEntries = 80) => {
      if (!Array.isArray(journal) || journal.length === 0) return [];
      // Handle both grouped journal [{ ageKey, entries: [...] }] and flat entries safely
      if (journal[0] && Array.isArray(journal[0].entries)) {
        const keptGroups = [];
        let remaining = maxEntries;
        for (let i = journal.length - 1; i >= 0 && remaining > 0; i--) {
          const g = journal[i];
          if (!g || !Array.isArray(g.entries) || g.entries.length === 0) continue;
          if (g.entries.length <= remaining) {
            keptGroups.push(g);
            remaining -= g.entries.length;
          } else {
            keptGroups.push({ ...g, entries: g.entries.slice(-remaining) });
            remaining = 0;
          }
        }
        return keptGroups.reverse();
      }
      return journal.slice(-maxEntries);
    };
    const trimmedSource = {
      ...state,
      snapshots: [],
      journal: trimJournalToMaxEntries(state.journal, 80)
    };
    delete trimmedSource._prevVisualSnap;
    delete trimmedSource._deferredFromSnap;
    delete trimmedSource._uiCache;
    const snap = JSON.parse(JSON.stringify(trimmedSource));
    state.snapshots.push(snap);
    while (state.snapshots.length > 3) state.snapshots.shift();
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

  // Progressive Feature Unlocking: 1-line summary banner & log at key age milestones (no modal spam)
  const unlockMilestone = PROGRESSIVE_UNLOCK_MILESTONES.find((m) => m.age === age) || null;
  if (state.meta) {
    state.meta.lastUnlockNotice = unlockMilestone ? { ...unlockMilestone } : null;
  }
  if (unlockMilestone) {
    addLog(state, unlockMilestone.summary, { tone: 'good' });
  }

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
  if (!imprisonedNow && age === 18 && livingParents.length > 0 && !state.char.livingChoicePrompted && state.char.kkStatus !== 'dicoret') {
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
      id: makeUniqueId('npc_adik'),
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

  // Step 5: Siklus Ekonomi Makro (Resesi / Normal / Boom) terhubung ke investasi, biaya hidup, UMKM, dan pasar kerja
  let macroCondition = 'normal';
  if (state.meta?.nextMacroCondition) {
    macroCondition = state.meta.nextMacroCondition;
    delete state.meta.nextMacroCondition;
  } else if (state.char.age >= 18) {
    const macroRoll = rng.next();
    if (macroRoll < 0.06) macroCondition = 'recession';
    else if (macroRoll < 0.12) macroCondition = 'boom';
  }
  state.meta.macroCondition = macroCondition;
  state.meta.lastMacroCondition = macroCondition;
  if (macroCondition === 'recession') {
    addLog(state, 'Tekanan resesi dan inflasi melanda perekonomian. Biaya hidup melonjak +10%, pasar modal tertekan, dan dunia kerja lebih ketat.', { tone: 'twist' });
    applyStatDelta(state, { stres: 5 });
  } else if (macroCondition === 'boom') {
    addLog(state, 'Pertumbuhan ekonomi sedang menguat! Pasar modal bergairah, omzet UMKM ramai, dan prospek penyesuaian gaji lebih baik.', { tone: 'good' });
    applyStatDelta(state, { kebahagiaan: 3 });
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
    } else if (
      macroCondition === 'recession'
      && !state.career.isAsn && !state.career.isMil && !state.career.isPolitik
      && (state.career.performance || 65) < 50
      && rng.chance(0.35)
    ) {
      const pesangon = Math.round((state.career.salary || 0) * 2);
      if (pesangon > 0) {
        creditPayrollIncome(state, 'Gaji', `Pesangon PHK efisiensi (${state.career.company || 'perusahaan'})`, pesangon, { year: closedYear });
      }
      firePlayer(state, 'efisiensi perusahaan akibat resesi ekonomi');
    }
  }

  const sysMods = getCrossSectionModifiers(state);
  const annualTraitFx = getActiveTraitEffects(state);

  let retiredThisTurn = false;
  if (!imprisonedNow && state.career.jobId) {
    state.career.years += 1;
    state.career.yearsInLevel = (state.career.yearsInLevel || 0) + 1;
    state.career.unemployedYears = 0;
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
    // 12x gaji + 1x THR tahunan (otomatis masuk rekening payroll bila rekening reguler dewasa aktif)
    const annualGross = state.career.salary * 13;
    creditPayrollIncome(state, 'Gaji', `Gaji & THR tahunan (${state.career.title})`, annualGross, { year: closedYear });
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
        coverShortfallFromAdultBank(state, foreignTax, `Tarik rekening untuk Pajak Penghasilan ${state.char.country}`, closedYear);
        spendMoney(state, 'Lainnya', `Pajak Penghasilan ${state.char.country}`, foreignTax, { mandatory: true, year: closedYear });
      }
    } else {
      // Akumulasi JHT BPJS Ketenagakerjaan & potongan iuran pekerja formal (JHT 2% + BPJS Kesehatan PPU 1%)
      if (isFormalJobForBpjsTk(state.career)) {
        accrueAnnualJht(state, annualGross);
        if (!abroadNow) {
          const ded = computeFormalPayrollDeductions(annualGross, closedYear, {
            hasBpjsPpu: state.char.bpjsStatus === 'ppu'
          });
          state.finance.lastPayrollDeduction = ded.total;
          if (ded.total > 0) {
            coverShortfallFromAdultBank(state, ded.total, 'Tarik rekening untuk potongan iuran JHT dan BPJS PPU', closedYear);
            spendMoney(state, 'Lainnya', 'Potongan karyawan JHT 2% dan BPJS PPU 1%', ded.total, { mandatory: true, year: closedYear });
          }
        }
      }
      // PPh 21 progresif domestik di atas PTKP (lewati saat berdomisili di luar negeri)
      if (!abroadNow) {
        const hasSpouse = state.npcs.some((n) => n.alive && (n.role === 'Suami' || n.role === 'Istri'));
        const numDeps = state.npcs.filter((n) => n.alive && n.group === 'children' && (n.age || 0) < 21).length;
        const pph21 = computeAnnualPph21(annualGross, closedYear, { married: hasSpouse, dependents: numDeps });
        if (pph21 > 0) {
          coverShortfallFromAdultBank(state, pph21, 'Tarik rekening untuk PPh 21 Tahunan', closedYear);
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
    let justGraduatedCpns = false;
    if (state.career.asnProbation && state.career.years >= 1) {
      justGraduatedCpns = true;
      state.career.asnProbation = false;
      state.career.levelIndex = 1;
      state.career.yearsInLevel = 0;
      state.career.title = state.career.ladder?.[1] || 'PNS Pertama (III/a)';
      state.career.salary = Math.round(state.career.salary * 1.25);
      addLog(state, `Aku lulus Latsar CPNS dan resmi dilantik menjadi PNS penuh (gaji 100%: ${rp(state.career.salary)}/bulan)!`, { tone: 'good' });
    }
    // Penyesuaian gaji tahunan mengikuti inflasi/UMP & performa (membeku saat resesi atau performa < 50)
    if (!justGraduatedCpns && !state.career.asnProbation && state.career.salary > 0) {
      const perf = Number(state.career.performance || 65);
      let raiseRate = 0;
      if (macroCondition !== 'recession') {
        if (perf >= 75) raiseRate = macroCondition === 'boom' ? 0.055 : 0.045;
        else if (perf >= 50) raiseRate = macroCondition === 'boom' ? 0.04 : 0.03;
      }
      if (raiseRate > 0) {
        const inc = Math.round(state.career.salary * raiseRate);
        state.career.salary += inc;
        state.career.lastAnnualRaise = inc;
      } else {
        state.career.lastAnnualRaise = 0;
      }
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
    creditPayrollIncome(state, 'Gaji', 'Uang pensiun tahunan', state.career.pension * 12, { year: closedYear });
  }
  if (!imprisonedNow) {
    const isProductiveAdult = Boolean(
      state.career.jobId
      || state.career.partTime
      || (state.career.businesses?.length || 0) > 0
      || state.career.retired
      || ['aktif_sekolah', 'aktif_kuliah'].includes(state.edu?.statusAktif)
    );
    if (isProductiveAdult) {
      state.career.unemployedYears = 0;
    } else if (age >= 19) {
      state.career.unemployedYears = (state.career.unemployedYears || 0) + 1;
    }
  }
  if (!imprisonedNow && !retiredThisTurn) {
    runAnnualWorkCycle(state);
  }

  if (!imprisonedNow) {
    processAnnualBusinessesTurn(state, closedYear, macroCondition);
  }

  const abroadForProps = isCharacterAbroad(state);
  state.finance.properties.forEach((p) => {
    const propCond = typeof p.condition === 'number' && !Number.isNaN(p.condition) ? p.condition : 95;
    const upgrades = Array.isArray(p.upgrades) ? p.upgrades : [];
    const strat = RENT_PRICING_STRATEGIES[p.rentStrategy] || RENT_PRICING_STRATEGIES.standar;

    // Lahan Produktif (Sawah / Kebun Sawit / Tambak Udang): hasil panen tahunan
    if (p.isProductiveLand && (p.monthlyRent || 0) > 0) {
      const condHarvestMult = propCond >= 75 ? 1.0 : propCond >= 45 ? 0.82 : 0.6;
      const macroHarvestMult = macroCondition === 'boom' ? 1.18 : macroCondition === 'recession' ? 0.86 : 1.0;
      const seasonMult = rng.int(88, 118) / 100;
      const annualHarvest = Math.round(p.monthlyRent * 12 * condHarvestMult * macroHarvestMult * seasonMult);
      if (annualHarvest > 0) {
        addIncome(state, 'Lainnya', `${p.harvestLabel || 'Hasil panen'} ${p.name}`, annualHarvest, { year: closedYear });
      }
      p.condition = clamp(propCond - rng.int(3, 6), 20, 100);
    }

    if ((p.monthlyRent || 0) > 0 && p.rented !== false && !p.isLand && !p.isProductiveLand) {
      const condRentMult = propCond >= 75 ? 1.0 : propCond >= 45 ? 0.80 : 0.55;
      const baseVacancy = (propCond >= 75 ? 0.08 : propCond >= 45 ? 0.18 : 0.35) + (p.haunted ? 0.20 : 0);
      const vacancyRisk = clampFloat(baseVacancy + (strat.vacancyDelta || 0), 0.02, 0.65);
      const paidMonths = rng.chance(vacancyRisk) ? rng.int(6, 10) : 12;
      const annualRent = Math.round(p.monthlyRent * paidMonths * condRentMult * (strat.rentMult || 1));
      if (annualRent > 0) {
        addIncome(state, 'Sewa Kos', `Sewa tahunan ${p.name} (${strat.label})`, annualRent, { year: closedYear });
      }
      if (paidMonths < 12) {
        addLog(state, `Properti ${p.name} sempat kosong ${12 - paidMonths} bulan tahun ini (${p.haunted ? 'karena rumor angker, ' : ''}strategi ${strat.label}, kondisi ${propCond}%).`, { tone: 'warn' });
      }
      // Penyewa sesekali nunggak sewa -> bisa ditagih 1-klik di detail properti
      if (rng.chance(0.14) && (p.tenantArrears || 0) === 0) {
        const overdue = Math.round(p.monthlyRent * 2);
        p.tenantArrears = overdue;
        addLegalGrievance(state, {
          kind: 'sengketa_properti',
          title: `Sengketa Tunggakan Sewa (${p.name})`,
          defendant: `Penyewa ${p.name}`,
          maxPayout: Math.max(eraCost(12000000, closedYear), Math.round(overdue * 1.5))
        });
        addLog(state, `Penyewa di ${p.name} menunggak 2 bulan sewa (${rp(overdue)}). Kelola dan tagih di menu Properti atau gugat di Pengadilan.`, { tone: 'warn' });
      }
      if (rng.chance(strat.incidentRisk || 0.06)) {
        const dmg = rng.int(5, 10);
        p.condition = clamp(propCond - dmg, 15, 100);
        addLog(state, `Penyewa di ${p.name} meninggalkan kerusakan ringan pada interior (kondisi turun −${dmg}%).`, { tone: 'warn' });
      }
    }

    // Properti Angker yang ditempati sendiri menimbulkan gangguan tidur ringan
    if (p.haunted && !p.isLand && !p.rented && !abroadForProps) {
      applyStatDelta(state, { stres: 4, kebahagiaan: -2 });
      addLog(state, `Suara aneh di malam hari dari ${p.name} membuat tidurku agak terganggu. Pertimbangkan ruwatan atau jadikan konten uji nyali!`, { tone: 'warn' });
    }
    // Cek kewajiban hunian FLPP (tidak boleh kosong > 1 th, ditinggal ke luar negeri, atau disewakan ilegal)
    if (p.isFlpp) {
      if (abroadForProps) p.occupied = false;
      if (!p.occupied || p.rented) {
        p.flppEmptyYears = (p.flppEmptyYears || 0) + 1;
        if (p.flppEmptyYears > 1 && !p.flppClawbackDone) {
          p.flppClawbackDone = true;
          const clawback = Math.round((p.value || 150000000) * 0.15);
          coverShortfallFromAdultBank(state, clawback, `Tarik rekening untuk penalti FLPP ${p.name}`, closedYear);
          spendMoney(state, 'Properti dan KPR', `Penalti pelanggaran hunian FLPP (${p.name})`, clawback, { mandatory: true, year: closedYear });
          addLog(state, `Rumah subsidi FLPP (${p.name}) ketahuan kosong/disewakan melebihi batas! Subsidi dicabut & terkena penalti ${rp(clawback)}.`, { tone: 'bad' });
        }
      } else {
        p.flppEmptyYears = 0;
      }
    }
    if ((p.upkeep || 0) > 0) {
      const hasSolar = upgrades.includes('panel_surya');
      const effUpkeep = hasSolar ? Math.round(p.upkeep * 0.65) : p.upkeep;
      coverShortfallFromAdultBank(state, effUpkeep, `Tarik rekening untuk perawatan ${p.name}`, closedYear);
      spendMoney(state, 'Properti dan KPR', hasSolar ? `Perawatan ${p.name} (hemat Panel Surya)` : `Perawatan ${p.name}`, effUpkeep, { mandatory: true, year: closedYear });
    }
    // Premi Asuransi Properti tahunan
    if (p.insured && !p.isLand && p.insuredYearPaid !== closedYear) {
      const premium = Math.max(eraCost(450000, closedYear), Math.round((p.value || 150000000) * 0.0035));
      const canPayPrem = coverShortfallFromAdultBank(state, premium, `Tarik rekening untuk premi asuransi ${p.name}`, closedYear);
      if (canPayPrem) {
        spendMoney(state, 'Properti dan KPR', `Premi asuransi properti ${p.name}`, premium, { mandatory: false, year: closedYear });
        p.insuredYearPaid = closedYear;
      } else {
        p.insured = false;
        addLog(state, `Premi asuransi ${p.name} (${rp(premium)}) tidak terbayar sehingga polis proteksi berakhir.`, { tone: 'warn' });
      }
    }
    // Risiko musiman (atap bocor, korsleting, banjir ringan) & proteksi asuransi 80%
    if (!p.isLand) {
      const hazardChance = propCond < 55 ? 0.14 : 0.05;
      if (rng.chance(hazardChance)) {
        const repairCost = Math.max(eraCost(1800000, closedYear), Math.round((p.value || 150000000) * 0.022));
        if (p.insured) {
          const ownShare = Math.round(repairCost * 0.2);
          coverShortfallFromAdultBank(state, ownShare, `Tarik rekening untuk biaya klaim asuransi ${p.name}`, closedYear);
          spendMoney(state, 'Properti dan KPR', `Biaya sendiri klaim perbaikan ${p.name}`, ownShare, { mandatory: true, year: closedYear });
          addLog(state, `Hujan deras memicu kerusakan atap dan kelistrikan di ${p.name}, tetapi asuransi menanggung 80%! Kamu cukup membayar ${rp(ownShare)}.`, { tone: 'good' });
        } else {
          const canPayRep = coverShortfallFromAdultBank(state, repairCost, `Tarik rekening untuk perbaikan darurat ${p.name}`, closedYear);
          if (canPayRep) {
            spendMoney(state, 'Properti dan KPR', `Perbaikan darurat musiman ${p.name}`, repairCost, { mandatory: false, year: closedYear });
            addLog(state, `Atap bocor dan korsleting musiman melanda ${p.name}! Tanpa asuransi, biaya perbaikan darurat menelan ${rp(repairCost)}.`, { tone: 'warn' });
          } else {
            p.condition = clamp((p.condition ?? propCond) - 12, 10, 100);
            addLog(state, `Kerusakan musiman melanda ${p.name}, tetapi kas tidak cukup untuk perbaikan darurat (kondisi turun −12%).`, { tone: 'bad' });
          }
        }
      }
    }
    // Manfaat fasilitas hunian tahunan bila ditempati sendiri di Indonesia
    if (!p.isLand && !p.rented && p.occupied !== false && !abroadForProps) {
      if (upgrades.includes('wfh_studio')) {
        if (state.career?.jobId) {
          state.career.performance = clamp((state.career.performance ?? 60) + 3, 0, 100);
        }
        applyStatDelta(state, { stres: -3 });
      }
      if (upgrades.includes('taman_interior')) {
        applyStatDelta(state, { kebahagiaan: 4, stres: -3 });
      }
      if (upgrades.includes('ekspansi_kamar')) {
        (state.npcs || []).filter((n) => n.alive && ((n.group === 'partner' && n.inHousehold) || (n.group === 'children' && !n.abandoned))).forEach((n) => {
          n.closeness = clamp((n.closeness ?? 50) + 3);
        });
      }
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
        if (p.pbbMissedYears >= 3) {
          const chronicFine = Math.round(p.pbbArrears * 0.05);
          p.pbbArrears += chronicFine;
          applyStatDelta(state, { repKampung: -3, stres: 4 });
          addLog(state, `Surat teguran keras Pemda! Tunggakan PBB ${p.name} sudah ${p.pbbMissedYears} tahun dan dikenai denda administrasi tambahan ${rp(chronicFine)} (total ${rp(p.pbbArrears)}).`, { tone: 'bad' });
        } else {
          addLog(state, `Kas & saldo rekening tidak cukup membayar PBB ${p.name} (${rp(pbb)}). Tercatat tunggakan + denda menjadi ${rp(p.pbbArrears)}.`, { tone: 'warn' });
        }
      }
    }
    const hasPbbArrears = (p.pbbArrears || 0) > 0;
    const baseAppMult = propCond < 45 ? 0.98 : (propCond >= 75 && !hasPbbArrears ? 1.045 : 1.018);
    const propAppMult = baseAppMult + (macroCondition === 'boom' ? 0.045 : 0);
    p.value = Math.round(p.value * propAppMult);
  });

  // Perpanjangan tahunan Kontrak Rumah Sewa (rentedHome)
  if (state.finance.rentedHome && !abroadForProps) {
    const rh = state.finance.rentedHome;
    if (rh.happinessBonus || rh.stressDelta) {
      applyStatDelta(state, { kebahagiaan: rh.happinessBonus || 0, stres: rh.stressDelta || 0 });
    }
    if (rh.paidYear !== closedYear) {
      const rentCost = Math.max(0, Math.round(rh.annualRent || 0));
      const canPayRent = rentCost <= 0 || coverShortfallFromAdultBank(state, rentCost, `Tarik rekening untuk sewa ${rh.name}`, closedYear);
      if (canPayRent && rentCost > 0) {
        spendMoney(state, 'Properti dan KPR', `Perpanjangan kontrak ${rh.name}`, rentCost, { mandatory: false, year: closedYear });
        rh.paidYear = closedYear;
      } else if (rentCost > 0) {
        state.finance.rentedHome = null;
        applyStatDelta(state, { stres: 8, kebahagiaan: -6 });
        addLog(state, `Kas dan saldo rekening tidak cukup memperpanjang kontrak ${rh.name} (${rp(rentCost)}). Pemilik rumah mengakhiri kontrak sewa.`, { tone: 'bad' });
      }
    }
  }
  state.finance.vehicles.forEach((v) => {
    if ((v.upkeep || 0) > 0) {
      coverShortfallFromAdultBank(state, v.upkeep, `Tarik rekening untuk servis ${v.name}`, closedYear);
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
  const rekRange = macroCondition === 'recession' ? [-10, 2] : macroCondition === 'boom' ? [4, 16] : [-3, 12];
  const sahRange = macroCondition === 'recession' ? [-26, -4] : macroCondition === 'boom' ? [8, 34] : [-16, 26];
  state.finance.investments.deposito = Math.round((state.finance.investments.deposito || 0) * depRate);
  state.finance.investments.reksadana = Math.round((state.finance.investments.reksadana || 0) * (1 + rng.int(rekRange[0], rekRange[1]) / 100));
  const hasIndividualStocks = Boolean(
    state.finance.market?.legacySahamMigrated
    || Object.values(state.finance.market?.stocks || {}).some((st) => Number(st?.ownedShares || 0) > 0)
  );
  if (!hasIndividualStocks) {
    state.finance.investments.saham = Math.round((state.finance.investments.saham || 0) * (1 + rng.int(sahRange[0], sahRange[1]) / 100));
  }
  // Sprint 3: Mini-bursa saham IDX, dividen otomatis, kripto KoinLoka & sinyal berita ekonomi
  processAnnualMarketTurn(state, closedYear, macroCondition);

  // Pembaruan kondisi aset, SBN/ORI, VIP perks, dan Aset Premium Nusantara
  processAnnualAssetsAndPremium(state, closedYear);

  // Sprint 6: Siklus tahunan Sandbox (Dunia Bawah, Politik, Keraton, & Lingkar Elite)
  processAnnualUnderworldTurn(state, closedYear);
  processAnnualPoliticsTurn(state, closedYear);
  processAnnualKeratonTurn(state, closedYear);
  processAnnualEliteTurn(state);
  processAnnualFameTurn(state, closedYear);

  // Bagian 3.2: Tunjangan hidup beasiswa LN cair lebih dulu sebelum SPP/UKT & gaya hidup dipotong
  if (!imprisonedNow) {
    const eduPre = state.edu;
    if (
      eduPre
      && ['aktif_sekolah', 'aktif_kuliah'].includes(eduPre.statusAktif)
      && (eduPre.region === 'ABROAD' || eduPre.institusi?.isAbroad)
      && (eduPre.livingAllowanceYearly || 0) > 0
    ) {
      addIncome(state, 'Lainnya', `Tunjangan hidup beasiswa (${eduPre.beasiswa?.nama || 'LN'})`, eduPre.livingAllowanceYearly, { year: closedYear });
    }
  }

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
            const isSD = edu.jenjangAktif === 'SD/MI';
            const instName = edu.institusi?.name || edu.jenjangAktif;
            const nextWarnings = (edu.tuitionArrears?.warnings || 0) + 1;
            if (!isSD && nextWarnings >= 3) {
              const wasAbroadStudent = isUni && (edu.region === 'ABROAD' || Boolean(edu.institusi?.isAbroad) || isCharacterAbroad(state));
              edu.tuitionArrears = null;
              edu.statusAktif = 'drop_out';
              edu.cutiConsecutiveYears = 0;
              if (edu.beasiswa) edu.beasiswa.aktif = false;
              clearEkskulOnLeave(state);
              clearStudentHousingOnLeave(state, { returnToOrigin: true });
              if ((state.char?.visa?.blockedAccountAmount || 0) > 0) {
                refundBlockedAccount(state, 'drop out tunggakan');
              }
              if (wasAbroadStudent && state.char?.visa?.category === 'student') {
                setActiveVisa(state, {
                  code: 'Grace Period',
                  label: 'Masa Tenggang Pasca-DO',
                  category: 'grace_period',
                  country: state.char.country,
                  yearsLeft: 1,
                  partTimeOnly: true
                });
              }
              applyStatDelta(state, { repKeluarga: -12, stres: 8, kebahagiaan: -8 });
              addLog(state, `Karena tunggakan SPP/UKT berturut-turut di ${instName} tidak kunjung dilunasi, aku resmi dikeluarkan (Drop Out).`, { tone: 'bad' });
            } else {
              edu.tuitionArrears = {
                amount: annualTuition,
                year,
                instName,
                isSD,
                isUni,
                warnings: nextWarnings
              };
              addLog(state, `Peringatan tunggakan SPP/UKT! Tagihan ${rp(annualTuition)} di ${edu.tuitionArrears.instName} belum tercukupi. Segera pilih solusi penyelesaian.`, { tone: 'bad' });
              state.modalQueue.push({ type: 'tuition_arrears', arrears: edu.tuitionArrears });
            }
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

      // Homesick & pertumbuhan bahasa organik negara tuan rumah saat kuliah di luar negeri
      if (edu.region === 'ABROAD' || edu.institusi?.isAbroad) {
        const activePartnerAbroad = getPartner(state);
        const hasPartnerWithPlayer = Boolean(activePartnerAbroad && activePartnerAbroad.alive && activePartnerAbroad.inHousehold);
        const homesickDelta = rng.int(-5, 8) + (hasPartnerWithPlayer ? -4 : 0);
        edu.homesick = clamp((edu.homesick || 0) + homesickDelta, 0, 100);
        if (edu.homesick >= 70) {
          applyStatDelta(state, { stres: 8, kebahagiaan: -6 });
          addLog(state, `Rasa rindu kampung halaman (homesick) di ${state.char.country || 'luar negeri'} makin berat dan mulai mengganggu fokus belajarku.`, { tone: 'warn' });
        } else if (edu.homesick >= 50) {
          applyStatDelta(state, { stres: 4, kebahagiaan: -3 });
        }
        // Imersi bahasa organik sesuai negara tempat kuliah
        state.char.languages = state.char.languages || {};
        const abroadProf = getAbroadEconomyProfile(state.char.country);
        const hostLangKey = abroadProf?.langKey || 'inggris';
        const hostGain = rng.int(4, 6);
        state.char.languages[hostLangKey] = clamp((Number(state.char.languages[hostLangKey]) || 0) + hostGain, 0, 100);
        if (hostLangKey !== 'inggris') {
          state.char.languages.inggris = clamp((Number(state.char.languages.inggris) || 0) + 2, 0, 100);
        }
      }
    } else if (edu.statusAktif === 'cuti_kuliah') {
      // Kloter 4: Batas cuti akademik berturut-turut (maks 2 tahun tanpa registrasi ulang -> DO otomatis PDDIKTI)
      edu.cutiConsecutiveYears = (Number(edu.cutiConsecutiveYears) || 0) + 1;
      if (edu.cutiConsecutiveYears >= 2) {
        const wasAbroadUni = edu.region === 'ABROAD' || Boolean(edu.institusi?.isAbroad) || isCharacterAbroad(state);
        const instName = edu.institusi?.name || edu.jenjangAktif || 'kampus';
        edu.statusAktif = 'drop_out';
        edu.cutiConsecutiveYears = 0;
        if (edu.beasiswa) edu.beasiswa.aktif = false;
        clearEkskulOnLeave(state);
        clearStudentHousingOnLeave(state, { returnToOrigin: true });
        if ((state.char?.visa?.blockedAccountAmount || 0) > 0) {
          refundBlockedAccount(state, 'drop out cuti terlalu lama');
        }
        if (wasAbroadUni && state.char?.visa?.category === 'student') {
          setActiveVisa(state, {
            code: 'Grace Period',
            label: 'Masa Tenggang Pasca-DO',
            category: 'grace_period',
            country: state.char.country,
            yearsLeft: 1,
            partTimeOnly: true
          });
        }
        applyStatDelta(state, { repKeluarga: -10, stres: 6, kebahagiaan: -6 });
        addLog(state, `Karena tidak mendaftar ulang selama 2 tahun cuti berturut-turut, ${instName} menetapkan statusku Drop Out (DO).`, { tone: 'bad' });
      } else {
        addLog(state, `Masa cuti kuliahku berjalan (tahun ke-${edu.cutiConsecutiveYears}/2). Segera aktif kembali tahun depan agar tidak terkena DO otomatis.`, { tone: 'warn' });
      }
    }

    // Bagian 3.2: Gaya Hidup & Ekonomi Rumah Tangga (setelah SPP/UKT & tunjangan hidup LN diproses)
    applyAnnualLifestyle(state, closedYear, { macroCondition });
    processAnnualHouseholdEconomy(state, closedYear);
    if (age >= 17) {
      if (state.finance.lifestyle === 'mewah' || state.finance.lifestyle === 'sultan' || state.finance.loans.length > 0) {
        addHabitSignal(state, 'boros', 1);
      } else if (state.finance.lifestyle === 'hemat' || (state.finance.lifestyle === 'sederhana' && state.finance.cash > 0)) {
        addHabitSignal(state, 'hemat', 1);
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

  // Sistem Cicilan, SLIK OJK, Leasing/Mata Elang, Pinjol Legal OJK vs Pinjol Ilegal & Bunga Utang Berjalan
  processAnnualLoansAndCredit(state, closedYear);
  processAnnualAutoDebt(state, closedYear);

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
    const ayahCfg = state.char.gender === 'L' ? state.char.avatarConfig : (otherParent?.avatarConfig || null);
    const ibuCfg = state.char.gender === 'P' ? state.char.avatarConfig : (otherParent?.avatarConfig || null);
    const childAvatarConfig = inheritAvatar(ayahCfg, ibuCfg, {
      gender: childGender,
      age: 0,
      religion: state.char.religion,
      seed: `child|${year}|${childGender}|${rng.state}`
    });
    const child = createNpc(rng, {
      role: childGender === 'L' ? 'Anak Laki-laki' : 'Anak Perempuan',
      group: 'children',
      gender: childGender,
      age: 0,
      birthYear: year,
      cityId: childCityId,
      religion: state.char.religion,
      job: 'Bayi',
      closeness: isOutOfWedlock ? 62 : 90,
      avatarConfig: childAvatarConfig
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
    // Biaya persalinan & perlengkapan bayi sesuai status BPJS / asuransi LN
    const abroadBirth = isCharacterAbroad(state);
    const hasAbroadInsBirth = abroadBirth && Boolean(state.career?.jobId && state.career?.isAbroadJob);
    const hasBpjsBirth = !abroadBirth && isBpjsActive(state);
    const birthMult = abroadBirth ? (getAbroadEconomyProfile(state.char.country).livingCostMult || 1.6) : 1;
    const rawBirthCost = (hasBpjsBirth || hasAbroadInsBirth) ? 650000 : 6500000;
    const deliveryCost = Math.round(eraCost(rawBirthCost, year) * birthMult);
    if ((state.char.age || 0) >= 17 && deliveryCost > 0) {
      coverShortfallFromAdultBank(state, deliveryCost, 'Tarik rekening untuk biaya persalinan', year);
      spendMoney(state, 'Kesehatan', 'Biaya persalinan dan perlengkapan bayi', deliveryCost, { mandatory: true, year });
    }
    const birthCostNote = (state.char.age || 0) >= 17
      ? ` Biaya persalinan dan perlengkapan bayi tercatat ${rp(deliveryCost)}${hasBpjsBirth ? ' (terbantu BPJS aktif)' : hasAbroadInsBirth ? ' (terbantu asuransi kantor)' : ''}.`
      : '';

    // Risiko kesehatan bila karakter perempuan tetap merokok / konsumsi alkohol saat hamil
    if (state.char.gender === 'P' && (state.char.addictions || []).some((a) => a === 'Rokok' || a === 'Alkohol')) {
      applyStatDelta(state, { kesehatan: -6, stres: 6 });
      addLog(state, 'Dokter memperingatkan adanya komplikasi ringan saat persalinan akibat kebiasaan merokok atau alkohol selama masa kehamilan.', { tone: 'warn' });
    }

    if (isOutOfWedlock) {
      applyStatDelta(state, { kebahagiaan: 6, stres: 14 }, { isMilestone: true });
      const parentLine = otherParent ? ` bersama ${otherParent.name}` : '';
      addLog(state, `${child.role}ku lahir di luar pernikahan${parentLine}. Kuberi nama ${child.name}.${birthCostNote}`, { tone: 'twist' });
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
      addLog(state, `Tangisan bayi memecah ruangan! ${child.role}ku lahir dengan selamat dan kuberi nama ${child.name}.${birthCostNote}`, { tone: 'good' });
    }
  }

  // Step 9: NPC Aging, Life Milestones & Medical Mini-Arcs
  const autonomousNewborns = [];
  state.npcs.forEach((n) => {
    if (!n.alive) return;
    if (n._bornThisTurn) {
      delete n._bornThisTurn;
      return;
    }
    n.age += 1;
    if (n.group === 'partner' && n.role === 'Pacar Sekolah' && n.age >= 19) {
      n.role = 'Pacar';
    }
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
      n.job = 'Mahasiswa atau Pekerja';
      addLog(state, `${n.role}ku, ${n.name}, telah lulus SMA dan mulai menata kehidupan dewasanya.`);
    }
    // Pensiun otomatis untuk SEMUA grup NPC dewasa saat memasuki usia 58-62+
    const eligibleRetirement = !['pets', 'late'].includes(n.group)
      && !n.retired
      && (n.monthlySalary || 0) > 0
      && (n.age >= 62 || (n.age >= 58 && (['parents', 'partner'].includes(n.group) || rng.chance(0.45))));
    if (eligibleRetirement) {
      n.retired = true;
      const isFormalNpc = /(PNS|ASN|Guru|Dosen|Dokter|BUMN|Manajer|Direktur|TNI|Polri|Pegawai|Karyawan|Bank|Hakim|Jaksa|Insinyur|Akuntan|Apoteker)/i.test(n.job || '')
        || ['atas', 'konglomerat', 'kaya', 'sultan'].includes(n.strata || state.char.strata);
      if (isFormalNpc) {
        n.monthlySalary = Math.round(n.monthlySalary * 0.35);
        n.job = 'Pensiunan';
        addLog(state, `${n.role}ku, ${n.name} (${n.age} th), resmi memasuki masa pensiun dengan uang pensiun ${rp(n.monthlySalary)}/bln.`);
      } else {
        n.monthlySalary = 0;
        n.job = 'Purna Tugas';
        addLog(state, `${n.role}ku, ${n.name} (${n.age} th), sudah berhenti bekerja karena usia lanjut.`);
      }
    }
    // Milestone otonom ringan untuk saudara, anak, & sahabat (menikah, punya anak, pindah kota)
    if (n.group === 'siblings' || n.group === 'children' || n.isBestFriend) {
      if (n.age >= 23 && n.age <= 36 && !n.married && rng.chance(0.08)) {
        n.married = true;
        n.inHousehold = false;
        addLog(state, `${n.role}ku, ${n.name} (${n.age} th), resmi melangsungkan pernikahan tahun ini!`, { tone: 'good' });
      }
      if ((n.group === 'siblings' || n.group === 'children') && n.married && n.age >= 24 && n.age <= 38 && (n.kidsCount || 0) < 2 && rng.chance(0.1)) {
        const isSib = n.group === 'siblings';
        const babyGender = rng.chance(0.5) ? 'L' : 'P';
        const baby = createNpc(rng, {
          role: isSib ? 'Keponakan' : 'Cucu',
          group: isSib ? 'nieces' : 'grandchildren',
          gender: babyGender,
          age: 0,
          birthYear: year,
          cityId: n.cityId || state.char.cityId,
          religion: n.religion || state.char.religion,
          strata: n.strata || state.char.strata,
          closeness: 58,
          job: 'Bayi'
        });
        baby._bornThisTurn = true;
        baby.inHousehold = false;
        autonomousNewborns.push(baby);
        n.kidsCount = (n.kidsCount || 0) + 1;
        addLog(state, `Kabar bahagia! ${n.role}ku, ${n.name}, dikaruniai buah hati bernama ${baby.name} (${baby.role} baruku).`, { tone: 'good' });
      }
      if (n.age >= 19 && n.group !== 'partner' && Array.isArray(CITIES) && CITIES.length > 1 && rng.chance(0.04)) {
        const curCityId = n.cityId || state.char.cityId;
        const otherCities = CITIES.filter((c) => c && c.id !== curCityId);
        if (otherCities.length) {
          const destCity = rng.pick(otherCities);
          n.cityId = destCity.id;
          n.cityName = destCity.name;
          n.inHousehold = false;
          addLog(state, `${n.role}ku, ${n.name}, memutuskan pindah merantau ke ${destCity.name} demi peluang baru.`);
        }
      }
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
        if (oldGroup === 'parents') {
          processParentInheritance(state, year);
        }
      }
    }
  });

  if (autonomousNewborns.length) {
    state.npcs.push(...autonomousNewborns);
  }
  if (state.char.livingWithParents && getParents(state).length === 0) {
    state.char.livingWithParents = false;
  }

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

  // Kloter 5 & Sprint 0: Progresi penyakit tidak diobati, pemulihan alami, & perawatan otomatis orang tua
  const ACUTE_MILD_ILLNESSES = new Set(['Flu Demam', 'Demam Musiman', 'Tipes Ringan', 'Flu Berat']);
  const NON_FATAL_CHRONIC_ILLNESSES = new Set(['Maag / GERD', 'Maag Kronis', 'Asam Lambung']);
  const parentsCanCareChild = Boolean(!imprisonedNow && age < 17 && state.char.livingWithParents && livingParents.length > 0);
  let parentCareDoneThisYear = false;
  const activeIllnessesSnapshot = Array.isArray(state.char.illnesses) ? [...state.char.illnesses] : [];
  for (const ill of activeIllnessesSnapshot) {
    if (!ill || typeof ill !== 'object') continue;
    const yrsSinceDiag = Math.max(0, year - (Number(ill.diagnosedYear) || year));
    if (ACUTE_MILD_ILLNESSES.has(ill.name) && ill.severity === 'ringan' && yrsSinceDiag >= 1 && state.char.stats.kesehatan >= 65) {
      removeIllness(state, ill.name);
      addLog(state, `Daya tahan tubuhku membaik; ${ill.name} yang sempat kualami akhirnya pulih sendiri.`, { tone: 'good' });
      continue;
    }
    if (parentsCanCareChild && !ill.treated && (yrsSinceDiag >= 1 || state.char.stats.kesehatan < 50)) {
      const careParent = getIbu(state) || getAyah(state) || livingParents[0];
      const pCall = careParent ? getNpcCallName(state, careParent) : 'Orang tua';
      if (ACUTE_MILD_ILLNESSES.has(ill.name) && ill.severity !== 'berat') {
        removeIllness(state, ill.name);
        addLog(state, `${pCall} membawaku berobat ke puskesmas/dokter hingga ${ill.name} sembuh total.`, { tone: 'good' });
      } else {
        ill.treated = true;
        addLog(state, `${pCall} membawaku memeriksakan ${ill.name} ke puskesmas/dokter sehingga kondisiku tertangani dengan baik.`, { tone: 'good' });
      }
      if (!parentCareDoneThisYear) {
        applyStatDelta(state, { kesehatan: state.char.stats.kesehatan < 50 ? 22 : 12 });
        parentCareDoneThisYear = true;
      }
      continue;
    }
    if (!ill.treated) {
      if (ill.severity === 'ringan' && yrsSinceDiag >= 2) {
        ill.severity = 'sedang';
        addLog(state, `${ill.name} yang tidak kunjung diobati selama ${yrsSinceDiag} tahun kini memburuk menjadi tingkat sedang.`, { tone: 'bad' });
      } else if (ill.severity === 'sedang' && yrsSinceDiag >= 4 && !NON_FATAL_CHRONIC_ILLNESSES.has(ill.name)) {
        ill.severity = 'berat';
        addLog(state, `Kondisi ${ill.name} yang dibiarkan tanpa pengobatan memburuk menjadi berat dan mulai mengancam keselamatan!`, { tone: 'bad' });
      }
    }
  }
  if (parentsCanCareChild && !parentCareDoneThisYear && state.char.stats.kesehatan < 50) {
    const careParent = getIbu(state) || getAyah(state) || livingParents[0];
    const pCall = careParent ? getNpcCallName(state, careParent) : 'Orang tua';
    applyStatDelta(state, { kesehatan: 18 });
    addLog(state, `${pCall} melihat kondisiku melemah dan segera membawaku periksa ke puskesmas/dokter hingga kesehatanku membaik.`, { tone: 'good' });
  }

  // Kloter 5: Kesepian lansia (usia 70+ tinggal sendiri & jarang bersosialisasi)
  if (!imprisonedNow && age >= 70) {
    const hasHouseholdCompanion = Boolean(
      state.char.livingWithParents
      || (Array.isArray(state.npcs) && state.npcs.some((n) => n && n.alive && n.inHousehold && ['partner', 'children', 'step_children', 'parents', 'siblings'].includes(n.group)))
    );
    const noSocYears = age - (state.char.lastDone?.social ?? age);
    if (!hasHouseholdCompanion && noSocYears >= 2) {
      applyStatDelta(state, { kebahagiaan: -4, stres: 3 });
      if (noSocYears === 2 || noSocYears % 2 === 0) {
        addLog(state, 'Di usia senja yang sunyi tanpa banyak kunjungan, rasa kesepian terasa begitu mendalam.', { tone: 'warn' });
      }
    }
  }

  if (state.char.illnesses.length === 0 && rng.chance(0.08)) {
    const ill = rng.pick(age > 45 ? ['Hipertensi', 'Asam Urat', 'Maag Kronis', 'Flu Berat'] : ['Flu Demam', 'Tipes Ringan', 'Maag / GERD', 'DBD']);
    addIllness(state, ill, { diagnosedYear: year, severity: 'ringan' });
    addLog(state, `Badanku terasa tidak enak; dokter menduga aku terkena ${ill}.`, { tone: 'warn' });
  }

  const baseP = 0.0004 + 0.0001 * Math.exp(0.084 * age);
  let pDeath = baseP * Math.pow(2, (50 - state.char.stats.kesehatan) / 25);
  const severeUntreatedCount = (state.char.illnesses || []).filter((ill) => ill && typeof ill === 'object' && ill.severity === 'berat' && !ill.treated).length;
  if (severeUntreatedCount > 0) {
    pDeath += severeUntreatedCount * (age >= 45 ? 0.04 : 0.015);
  }
  if (age >= 55 && Array.isArray(state.char.addictions)) {
    if (state.char.addictions.includes('Rokok')) pDeath += 0.015;
    if (state.char.addictions.includes('Alkohol')) pDeath += 0.012;
  }
  if (age >= 60 && state.char.stats.kesehatan >= 75 && state.char.illnesses.length === 0) {
    pDeath *= 0.78;
  }
  if (state.char.stats.kesehatan < 15) pDeath += 0.25 * Math.pow((15 - state.char.stats.kesehatan) / 15, 2);
  const allowRandomDeath = age >= 18 || state.char.stats.kesehatan <= 5;
  if (age >= 1 && allowRandomDeath && rng.chance(Math.min(0.9, pDeath))) {
    const deathCause = state.char.stats.kesehatan <= 15
      ? 'Komplikasi kesehatan berat'
      : severeUntreatedCount > 0
        ? 'Komplikasi penyakit berat yang tidak tertangani'
        : 'Usia lanjut dan sebab alami';
    triggerDeath(state, deathCause);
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

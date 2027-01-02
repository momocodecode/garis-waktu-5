import {
  COMPLIMENTS, COMPLIMENTS_PARENTS, CHAT_TOPICS_CHILD, CHAT_TOPICS_TEEN, CHAT_TOPICS_GENERAL,
  INSULTS, INSULTS_PARENTS, GIFT_CATALOG, SPEND_TIME_CHILD, SPEND_TIME_PARENTS, SPEND_TIME_ADULT,
  MOVIE_GENRES, PARENT_DEALS, SPY_DISCOVERIES
} from '../data/relationships-data.js?v=v45';
import { getEraInfo, eraCost, rp } from '../data/eras.js?v=v45';
import { clamp, getRng, makeUniqueId } from './rng.js?v=v45';
import { addLog, setStage } from './journal.js?v=v45';
import {
  currentYear, getQuotaCount, bumpQuota, applyStatDelta, evaluateRestu,
  getParents, getPartner, buildParentRefusal, isGoodPersonality, canParentsSupport,
  checkRepeatInteractionAnger, isBothAdults, isValidDatingPair, isInPrison, applyPrisonConsequences,
  reconcileSharedNpcs, getNpcCallName, getNpcBarLabel
} from './rules.js?v=v45';
import { createNpc } from './state.js?v=v45';
import { markActivityDone } from './lifestyle-decay.js?v=v45';
import { addIncome, spendMoney, spendLiquidMoney, withdrawFromBank, getLiquidFunds } from './finance-engine.js?v=v45';
import { processPayment, hasGraduatedCollege } from './funding.js?v=v45';
import { addHabitSignal } from './causal-engine.js?v=v45';
import { ensureSystemicState, markNpcContact } from './systemic-logic.js?v=v45';
import { isCharacterAbroad, returnCharacterToIndonesia } from './abroad-engine.js?v=v45';
import {
  isSameLocationWithNpc, getPartnerLocationStatus, ensurePartnerNpcFields,
  computePartnerDetectChance, triggerParentPregnancySuspicion,
  evaluateBiologicalFertility, splitDivorceAssets, setupChildSupportOnDivorce
} from './partner-engine.js?v=v45';
import { REMOTE_INSULTS } from '../data/partner-interactions-data.js?v=v45';
import {
  NPC_MOODS, NPC_SENTIMENTS, TRAIT_COMPATIBILITY, SOCIAL_SIM_NARRATIVES
} from '../data/social-sims-data.js?v=v45';

export { isSameLocationWithNpc };

export function ensureNpcSocialFields(state, npc) {
  if (!npc) return null;
  if (!npc.mood || !NPC_MOODS[npc.mood]) {
    if ((npc.stress ?? 30) >= 72) npc.mood = 'cemas';
    else if ((npc.stress ?? 30) >= 58 || npc.illness) npc.mood = 'lelah';
    else if ((npc.closeness ?? 50) >= 78) npc.mood = 'senang';
    else npc.mood = 'tenang';
  }
  if (npc.sentiment && typeof npc.sentiment === 'object') {
    if (typeof npc.sentiment.yearsLeft !== 'number' || npc.sentiment.yearsLeft <= 0) {
      npc.sentiment = null;
    } else if (!npc.sentiment.label && NPC_SENTIMENTS[npc.sentiment.id]) {
      npc.sentiment = { ...NPC_SENTIMENTS[npc.sentiment.id], yearsLeft: npc.sentiment.yearsLeft };
    }
  } else {
    npc.sentiment = null;
  }
  return npc;
}

export function setNpcSentiment(npc, sentimentId, years = null) {
  if (!npc) return;
  if (!sentimentId) {
    npc.sentiment = null;
    return;
  }
  const meta = NPC_SENTIMENTS[sentimentId];
  if (!meta) return;
  npc.sentiment = {
    id: meta.id,
    label: meta.label,
    tone: meta.tone,
    negative: Boolean(meta.negative),
    yearsLeft: years ?? meta.defaultYears ?? 1
  };
}

export function computeNpcCompatibility(state, npc) {
  if (!state?.char || !npc) return { score: 0, label: 'Netral', tone: '' };
  const playerTraits = Array.isArray(state.char.traits) ? state.char.traits : [];
  const npcTrait = String(npc.trait || '').toLowerCase();
  let score = 0;
  for (const pt of playerTraits) {
    const key = String(pt || '').toLowerCase();
    const rule = TRAIT_COMPATIBILITY[key];
    if (!rule) continue;
    if (rule.good.includes(npcTrait)) score += 1;
    if (rule.clash.includes(npcTrait)) score -= 1;
  }
  if (score > 0) return { score, label: 'Cocok', tone: 'mint' };
  if (score < 0) return { score, label: 'Mudah Gesekan', tone: 'amber' };
  return { score: 0, label: 'Netral', tone: '' };
}

export const FAMILY_GROUPS = new Set([
  'parents', 'step_parents', 'siblings', 'step_siblings',
  'grandparents', 'extended', 'in_laws', 'children',
  'step_children', 'grandchildren', 'nieces'
]);

const NON_DATABLE_GROUPS = new Set([
  ...FAMILY_GROUPS, 'teachers', 'pets', 'late'
]);

export function evaluateSmartGiftMatch(npc, gift) {
  if (!npc || !gift || gift.tier === 'zonk' || gift.isFake) {
    return { matched: false, extraBonus: 0, quote: '' };
  }
  const cat = String(gift.category || '').toLowerCase();
  if (cat === 'imitasi') return { matched: false, extraBonus: 0, quote: '' };

  const trait = String(npc.trait || '').toLowerCase();
  const job = String(npc.job || '').toLowerCase();
  const role = String(npc.role || '').toLowerCase();
  const hobby = String(npc.hobby || '').toLowerCase();
  const hay = `${trait} ${job} ${role} ${hobby}`;
  const age = Number(npc.age) || 0;
  const relig = Number(npc.religiosity) || 50;

  const gid = String(gift.id || '').toLowerCase();
  const itemId = String(gift.itemId || '').toLowerCase();
  const subCat = String(gift.subCategory || '').toLowerCase();
  const gName = String(gift.name || '').toLowerCase();
  const giftHay = `${gid} ${itemId} ${cat} ${subCat} ${gName}`;

  if ((gid === 'dapur' || cat === 'resep' || /(dapur|kopi|masak|resep)/.test(giftHay))
    && /(hangat|penyayang|sabar|ibu|chef|koki|memasak|kopi|kuliner)/.test(hay)) {
    return { matched: true, extraBonus: 8, quote: 'Ya ampun, kamu tahu banget aku suka bikin kopi dan masak di rumah!' };
  }
  if ((gid === 'jam' || gid === 'emas' || cat === 'perhiasan' || /(jwl_|cincin|kalung|berlian|mutiara|jam tangan|jam saku|emas)/.test(giftHay))
    && (/(gengsian|perfeksionis|sombong|ambisius|elegan|direktur|manajer|komisaris|pewaris|founder|bankir|hakim|pengacara|romantis)/.test(hay)
      || (cat === 'perhiasan' && (npc.group === 'partner' || /(setia|hangat|posesif|ibu)/.test(hay))))) {
    return { matched: true, extraBonus: 9, quote: 'Wah, elegan dan berkelas sekali! Selera kamu memang jempolan.' };
  }
  if ((gid === 'batik' || cat === 'antik' || /(batik|tenun|keris|guci|lukisan|gamelan|angklung)/.test(giftHay))
    && (relig >= 65 || /(tradisional|sopan|kolot|religius|guru|dosen|ayah|ibu|nenek|kakek|keraton|seniman|kurator|kolektor|sejarah|budaya|keras kepala|bijak)/.test(hay))) {
    const quote = gid === 'batik' || /batik|tenun/.test(giftHay)
      ? 'Motif dan bahannya sopan banget, pas sekali buat acara pentingku!'
      : 'Wah, karya budaya bernilai tinggi sekali! Aku sangat menghargai koleksi seperti ini.';
    return { matched: true, extraBonus: 8, quote };
  }
  if ((gid === 'buah' || gid === 'herbal' || /(buah|herbal|smartwatch)/.test(giftHay))
    && (age >= 50 || /(sehat|olahraga|atlet|dokter|perawat|kakek|nenek|orang tua|ayah|ibu|suportif)/.test(hay))) {
    return { matched: true, extraBonus: 7, quote: 'Perhatian kecil yang bikin badan terasa segar, terima kasih sudah peduli kesehatanku!' };
  }
  if ((gid === 'gadget' || cat === 'gadget' || ['smartphone', 'laptop', 'pc_gaming', 'kamera', 'audio_wearable'].includes(subCat)
      || /^(hp_|lp_|pc_|cam_|aud_|wr_|gd_)/.test(itemId)
      || /(iphone|samsung|xiaomi|laptop|macbook|kamera|konsol|headphone|earphone|smartphone)/.test(giftHay))
    && /(modern|gila kerja|gamer|tech|programmer|developer|engineer|pelajar|mahasiswa|konten|kreatif|humoris|ambisius|desainer|fotografer|kreator|pengaruh buruk)/.test(hay)) {
    return { matched: true, extraBonus: 10, quote: 'Gila, ini spek impianku! Kerja dan hobiku bakal makin ngebut!' };
  }
  if ((cat === 'musik' || /^mus_/.test(itemId) || /(gitar|bass|keyboard|piano|drum|angklung|gamelan|musik)/.test(giftHay))
    && /(musik|musisi|seniman|kreatif|humoris|ceria|hangat|suportif|emosional|romantis|pelajar|mahasiswa)/.test(hay)) {
    return { matched: true, extraBonus: 8, quote: 'Wah, aku langsung pengen mainin alat musik ini! Kamu tahu banget cara bikin mood-ku naik!' };
  }
  if (gid === 'wisata' && (npc.group === 'partner' || /(humoris|ceria|petualang|romantis|suportif)/.test(hay))) {
    return { matched: true, extraBonus: 9, quote: 'Akhirnya bisa liburan bareng melepas penat! Ini kado paling berkesan!' };
  }
  if (['martabak', 'gorengan', 'hampers'].includes(gid) && /(ramah|humoris|santai|ceria|sahabat|teman)/.test(hay)) {
    return { matched: true, extraBonus: 6, quote: 'Nah ini baru camilan juara! Cocok banget buat nemenin ngobrol santai!' };
  }
  return { matched: false, extraBonus: 0, quote: '' };
}

export function formatGiftTraitReaction(npc, item, smartMatch = null) {
  const name = npc?.name || 'Ia';
  const itemName = item?.name || 'hadiah ini';
  const trait = String(npc?.trait || '').toLowerCase().trim();
  const byTrait = {
    hangat: `${name} memelukmu penuh rasa syukur saat menerima ${itemName}.`,
    suportif: `${name} tersenyum tulus dan mendoakan rezekimu makin lancar karena ${itemName}.`,
    gengsian: `${name} berusaha tetap tenang, namun matanya berbinar bangga memandangi ${itemName}.`,
    humoris: `${name} tertawa senang sambil bercanda bahwa ${itemName} membuatnya merasa seperti sultan.`,
    pelit: `${name} kaget sekaligus girang menerima ${itemName} secara cuma-cuma dan berjanji merawatnya baik-baik.`,
    'keras kepala': `Sikap kaku ${name} langsung melunak setelah melihat niat baikmu lewat ${itemName}.`,
    posesif: `${name} menyimpan ${itemName} erat-erat sebagai tanda betapa dekatnya kalian berdua.`,
    setia: `${name} tampak terharu dan berjanji akan selalu menjaga ${itemName} sebagai kenangan berharga.`,
    emosional: `Mata ${name} berkaca-kaca terharu saat membuka ${itemName} darimu.`,
    'pengaruh buruk': `${name} bersorak antusias dan langsung ingin memamerkan ${itemName} ke tongkrongan.`,
    perfeksionis: `${name} memeriksa detail ${itemName} dengan teliti lalu mengangguk sangat puas.`,
    ambisius: `${name} mengapresiasi kelas dan kualitas ${itemName} yang mendukung gaya hidupnya.`,
    kreatif: `${name} langsung mendapat banyak inspirasi baru begitu memegang ${itemName}.`,
    sombong: `${name} tersenyum puas mengakui bahwa ${itemName} sepadan dengan seleranya.`
  };
  const traitLine = byTrait[trait] || `${name} menerima ${itemName} dengan senyum gembira.`;
  if (smartMatch?.matched && smartMatch.quote) {
    return `"${smartMatch.quote}" ${traitLine}`;
  }
  return traitLine;
}

export function findAnyNpcById(state, npcId) {
  if (!state || !npcId) return null;
  return state.npcs?.find((n) => n && n.id === npcId)
    || state.edu?.classmates?.find((n) => n && n.id === npcId)
    || state.edu?.teachers?.find((n) => n && n.id === npcId)
    || state.career?.coworkers?.find((n) => n && n.id === npcId)
    || null;
}

export function isNpcInRelasi(state, npcId) {
  return Boolean(npcId && state?.npcs?.some((n) => n && n.id === npcId));
}

export function canAskOutNpc(state, npc) {
  if (!state || !npc || npc.alive === false) return false;
  if (NON_DATABLE_GROUPS.has(npc.group)) return false;
  if (state.npcs?.some((n) => n.group === 'partner' && n.alive)) return false;
  if (npc.group === 'partner' || npc.isEnemy) return false;
  if (state.edu?.teachers?.some((t) => t.id === npc.id)) return false;
  return isValidDatingPair(state, npc);
}

export function resolveFriendRequest(state, candidate, accepted) {
  if (!state || !candidate) return { ok: false, msg: 'Ajakan berteman tidak valid.' };
  if (!Array.isArray(state.npcs)) state.npcs = [];
  if (!accepted) {
    applyStatDelta(state, { kebahagiaan: -1 });
    addLog(state, `Aku menolak halus ajakan berteman dari ${candidate.name}.`);
    return { ok: true, accepted: false, msg: `Kamu menolak ajakan berteman dari ${candidate.name}.` };
  }
  candidate.group = 'friends';
  candidate.inRelasi = true;
  candidate.alive = true;
  candidate.lastContactAge = state.char?.age || 0;
  if (!state.npcs.some((n) => n.id === candidate.id)) {
    state.npcs.push(candidate);
  }
  reconcileSharedNpcs(state);
  applyStatDelta(state, { kebahagiaan: 5 });
  addLog(state, `Aku menerima ajakan berteman dari ${candidate.name} (${candidate.role}). Kini ia masuk daftar Relasi!`, { tone: 'good' });
  return { ok: true, accepted: true, msg: `${candidate.name} resmi menjadi temanmu!` };
}

// isSameLocationWithNpc diimpor & diekspor ulang dari ./partner-engine.js agar satu sumber kebenaran.

function npcCard(state, npc, title, body, opts = {}) {
  return {
    title,
    body,
    ribbonTone: opts.ribbonTone || 'mint',
    ico: opts.ico || 'chat',
    barLabel: opts.barLabel || `Hubungan ${getNpcBarLabel(state, npc)}`,
    barValue: opts.barValue !== undefined ? opts.barValue : npc.closeness
  };
}

export function performBabyOrToddlerAction(state, actionId, targetParentId = null) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const rng = getRng(state);
  const parents = getParents(state);
  const parent = parents.find((p) => p.id === targetParentId) || parents[0];
  if (!parent) {
    return {
      ok: false,
      msg: 'Tidak ada orang tua di rumah.',
      resultCard: { title: 'Tidak Tersedia', ribbonTone: 'red', ico: 'warn', body: 'Tidak ada orang tua di rumah.' }
    };
  }

  const pCall = getNpcCallName(state, parent);

  const labelMap = {
    cry_milk: 'Menangis minta susu', crawl: 'Merangkak', hug: 'Minta digendong',
    babble: 'Berceloteh', blocks: 'Main balok', nap: 'Tidur siang',
    play_yard: 'Main di teras', ask_why: 'Bertanya terus', story_book: 'Minta dongeng',
    tidy_toys: 'Bereskan mainan', tantrum_snack: 'Minta jajan', draw_paper: 'Menggambar'
  };
  const actLbl = labelMap[actionId] || 'Interaksi ini';

  if ((state.quotas.babyTotal || 0) >= 5) {
    return {
      ok: false,
      msg: `${pCall} sudah kelelahan menemanimu bermain tahun ini.`,
      resultCard: npcCard(state, parent, `${pCall} Sedang Lelah`, `"Nanti lagi ya nak, ${parent.role.toLowerCase()} istirahat dulu sebentar."`, { ribbonTone: 'amber', ico: 'moon' })
    };
  }

  // Bagian 2.2: Mengulang interaksi yang sama ke orang yang sama di tahun yang sama -> marah (-10)
  const angryRes = checkRepeatInteractionAnger(state, parent, `baby_${actionId}`, actLbl);
  if (angryRes) {
    setStage(state, state.char.age < 3 ? 'kamar_bayi' : 'rumah_pagi', 'insult', `${pCall} Marah`, parent.id);
    return angryRes;
  }

  state.quotas.babyTotal = (state.quotas.babyTotal || 0) + 1;

  const isStressed = parent.stress >= 68;
  const isWarm = state.char.parenting === 'hangat' || parent.trait === 'hangat' || parent.trait === 'suportif';
  const isStrict = state.char.parenting === 'keras' || parent.trait === 'keras kepala' || parent.trait === 'emosional';
  const isCuek = state.char.parenting === 'cuek';

  setStage(state, state.char.age < 3 ? 'kamar_bayi' : 'rumah_pagi', 'baby', `Bersama ${pCall}`, parent.id);

  let reactionTitle = `Reaksi ${pCall}`;
  let reactionBody = '';
  let reactionTone = 'mint';

  const narratives = {
    cry_milk: () => {
      if (isStressed || isStrict) {
        parent.stress = clamp(parent.stress + 6);
        applyStatDelta(state, { kebahagiaan: 1, kelekatan: -1 });
        reactionBody = `${pCall} tampak kelelahan dan menghela napas sebelum membuatkanku sebotol susu hangat.`;
        reactionTone = 'amber';
        addLog(state, `Aku menangis kencang meminta susu. ${reactionBody}`, { tone: 'warn' });
      } else {
        parent.stress = clamp(parent.stress + 3);
        parent.closeness = clamp(parent.closeness + 3);
        applyStatDelta(state, { kebahagiaan: 5, kesehatan: 2, kelekatan: 4 });
        reactionBody = `"Sini sayang, sudah lapar ya." ${pCall} segera menggendong dan menyusuiku dengan lembut.`;
        addLog(state, `Begitu aku menangis lapar, ${pCall} segera menggendongku dengan lembut dan menyusuiku.`, { tone: 'good' });
      }
    },
    crawl: () => {
      applyStatDelta(state, { kecerdasan: 2, kesehatan: 2, atletisme: 3 });
      parent.closeness = clamp(parent.closeness + 2);
      reactionBody = `${pCall} bertepuk tangan menyemangatiku merangkak mengelilingi tikar ruang tamu.`;
      addLog(state, `Aku merangkak mengelilingi tikar ruang tamu sementara ${pCall} mengawasiku dengan bangga.`, { tone: 'good' });
    },
    hug: () => {
      if (isCuek && isStressed) {
        applyStatDelta(state, { kebahagiaan: -2, kelekatan: -2 });
        reactionTitle = `${pCall} Sedang Sibuk`;
        reactionBody = `"Sebentar ya, lagi repot." ${pCall} hanya menepuk pundakku sebentar lalu kembali sibuk.`;
        reactionTone = 'red';
        addLog(state, `Aku minta digendong, tetapi ${pCall} sedang sibuk dan menolaknya pelan.`, { tone: 'warn' });
      } else {
        parent.closeness = clamp(parent.closeness + 4);
        parent.stress = clamp(parent.stress - 3);
        applyStatDelta(state, { kebahagiaan: 6, kelekatan: 5 });
        reactionBody = `${pCall} langsung mengangkatku ke pelukannya sambil tersenyum hangat.`;
        addLog(state, `${pCall} mengangkatku ke pelukannya. Rasa hangat itu membuatku tenang.`, { tone: 'good' });
      }
    },
    babble: () => {
      parent.stress = clamp(parent.stress - 5);
      parent.closeness = clamp(parent.closeness + 4);
      applyStatDelta(state, { kebahagiaan: 5, kecerdasan: 2 });
      reactionBody = `Lelah di wajah ${pCall} seketika mencair ikut tertawa mendengar celotehanku.`;
      addLog(state, `Aku tertawa cekikikan ke arah ${pCall}. Ia ikut tertawa gembira bersamaku.`, { tone: 'good' });
    },
    blocks: () => {
      applyStatDelta(state, { kecerdasan: 3, kebahagiaan: 4 });
      if (state.char.talents.logika) state.char.talents.logika.skill = clamp(state.char.talents.logika.skill + 2);
      reactionBody = `${pCall} ikut menumpuk balok warna-warni bersamaku dan tertawa saat menaranya roboh.`;
      addLog(state, `Aku menyusun balok warna-warni bersama ${pCall} di atas tikar.`);
    },
    nap: () => {
      parent.stress = clamp(parent.stress - 6);
      applyStatDelta(state, { kesehatan: 4, stres: -4 });
      reactionBody = `${pCall} menyelimutiku pelan dan tampak lega akhirnya bisa ikut beristirahat siang.`;
      addLog(state, `Aku tertidur pulas sepanjang siang, memberi waktu bagi ${pCall} untuk ikut beristirahat.`);
    },
    play_yard: () => {
      applyStatDelta(state, { kebahagiaan: 6, kesehatan: 3, atletisme: 3 });
      reactionBody = `${pCall} tersenyum mengawasiku dari kursi teras saat aku mengejar kupu-kupu.`;
      addLog(state, `Aku berlarian kecil di teras rumah sementara ${pCall} mengawasi dari dekat.`);
    },
    ask_why: () => {
      if (isStrict || isStressed) {
        applyStatDelta(state, { kecerdasan: 1, kebahagiaan: -2 });
        parent.stress = clamp(parent.stress + 4);
        reactionTitle = `${pCall} Kurang Sabar`;
        reactionBody = `"Sudah ah, jangan tanya terus, ${parent.role.toLowerCase()} lagi pusing." ${pCall} memintaku main sendiri dulu.`;
        reactionTone = 'red';
        addLog(state, `Aku bertanya "kenapa?" berkali-kali hingga ${pCall} memintaku diam dulu.`, { tone: 'warn' });
      } else {
        applyStatDelta(state, { kecerdasan: 4, kebahagiaan: 4 });
        parent.closeness = clamp(parent.closeness + 3);
        reactionBody = `Dengan sabar ${pCall} menjawab rasa penasaranku satu per satu sambil tersenyum.`;
        addLog(state, `Aku menghujani ${pCall} dengan pertanyaan "kenapa?" dan ia menjawab semuanya dengan sabar.`, { tone: 'good' });
      }
    },
    story_book: () => {
      applyStatDelta(state, { kecerdasan: 4, kebahagiaan: 5, kelekatan: 4 });
      if (state.char.talents.bahasa) state.char.talents.bahasa.skill = clamp(state.char.talents.bahasa.skill + 3);
      parent.closeness = clamp(parent.closeness + 4);
      reactionBody = `${pCall} membacakanku dongeng Kancil dengan suara karakter yang lucu-lucu.`;
      addLog(state, `${pCall} membacakanku dongeng sebelum tidur dengan penuh semangat.`, { tone: 'good' });
    },
    tidy_toys: () => {
      applyStatDelta(state, { disiplin: 4, repKeluarga: 3 });
      parent.stress = clamp(parent.stress - 4);
      parent.closeness = clamp(parent.closeness + 4);
      reactionBody = `"Wah, pintar sekali mau bantu bereskan mainan!" ${pCall} memujiku sambil mengelus kepalaku.`;
      addLog(state, `Aku membantu merapikan mainan ke keranjang. ${pCall} memujiku bangga.`, { tone: 'good' });
    },
    tantrum_snack: () => {
      if (isWarm && rng.chance(0.6)) {
        applyStatDelta(state, { kebahagiaan: 5, disiplin: -2 });
        reactionBody = `"Iya deh, beli satu saja ya." ${pCall} akhirnya menuruti rengekanku.`;
        addLog(state, `Aku merajuk minta jajan dan ${pCall} akhirnya menuruti keinginanku.`);
      } else {
        parent.stress = clamp(parent.stress + 5);
        applyStatDelta(state, { kebahagiaan: -4, disiplin: 2 });
        reactionTitle = `${pCall} Menolak`;
        reactionBody = `"Tidak boleh jajan sembarangan ya, makan di rumah saja." ${pCall} menolak tegas rengekanku.`;
        reactionTone = 'red';
        addLog(state, `Aku merajuk minta jajan, tetapi ${pCall} tegas menolak.`, { tone: 'warn' });
      }
    },
    draw_paper: () => {
      applyStatDelta(state, { kebahagiaan: 5, kecerdasan: 2 });
      if (state.char.talents.seni) {
        state.char.talents.seni.skill = clamp(state.char.talents.seni.skill + 3);
        if (state.char.talents.seni.potential >= 70) state.char.talents.seni.revealed = true;
      }
      reactionBody = `"Bagus sekali gambar gunungnya!" ${pCall} menempel hasil gambarku di dinding kamar.`;
      addLog(state, `Aku menggambar gunung dan rumah di kertas; ${pCall} memujinya antusias.`, { tone: 'good' });
    }
  };

  const otherParent = parents.find((p) => p.id !== parent.id) || null;
  if (narratives[actionId]) narratives[actionId]();

  if (actionId === 'cry_milk' || actionId === 'tantrum_snack') {
    if (otherParent) otherParent.stress = clamp(otherParent.stress + 4);
  } else if (actionId === 'hug' || actionId === 'story_book') {
    parent.trust = clamp((parent.trust ?? 60) + 3);
    if (otherParent && state.char.harmony === 'akur') otherParent.closeness = clamp(otherParent.closeness + 2);
  } else if (actionId === 'babble' || actionId === 'tidy_toys' || actionId === 'nap') {
    parent.memories = parent.memories || [];
    parent.memories.unshift(`Momen manis masa kecil (Umur ${state.char?.age ?? 0} th)`);
    if (otherParent) {
      otherParent.closeness = clamp(otherParent.closeness + 3);
      otherParent.stress = clamp(otherParent.stress - 3);
    }
  }

  markNpcContact(state, parent);
  if (otherParent && state.char.harmony === 'akur') markNpcContact(state, otherParent);
  markActivityDone(state, 'leisure');
  return {
    ok: reactionTone !== 'red',
    msg: reactionBody,
    resultCard: npcCard(state, parent, reactionTitle, reactionBody, { ribbonTone: reactionTone, ico: 'baby' })
  };
}

export function performUniversalRelAction(state, npcId, actionType, payload = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const npc = findAnyNpcById(state, npcId);
  if (!npc || !npc.alive) return { ok: false, msg: 'Karakter tidak ditemukan.' };

  const npcCall = getNpcCallName(state, npc);

  if (isInPrison(state) && ['movie', 'gift', 'spy', 'spend_time', 'assault', 'flirt'].includes(actionType)) {
    const msg = 'Aktivitas ini tidak tersedia selama menjalani masa tahanan.';
    return { ok: false, msg, resultCard: npcCard(state, npc, 'Sedang di Tahanan', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }
  ensureNpcSocialFields(state, npc);
  const compat = computeNpcCompatibility(state, npc);
  const negSentiment = Boolean(npc.sentiment && ['masih_kesal', 'terluka'].includes(npc.sentiment.id));

  const actLabels = {
    compliment: 'Memuji', chat: 'Mengobrol', gift: 'Memberi hadiah',
    spend_time: 'Menghabiskan waktu', movie: 'Mengajak nonton bioskop',
    spy: 'Mengintip diam-diam', insult: 'Menyindir', assault: 'Menyerang',
    help_task: 'Membantu urusan kecil', ask_advice: 'Meminta nasihat',
    joke: 'Melempar candaan', deep_talk: 'Obrolan hati ke hati',
    tease: 'Meledek bercanda', apologize: 'Meminta maaf', flirt: 'Merayu / menggoda'
  };
  const age = state.char.age || 0;
  const ageReqs = {
    chat: 3, spend_time: 3, compliment: 4, insult: 6, movie: 6, gift: 8, assault: 8, spy: 9,
    help_task: 5, ask_advice: 6, joke: 5, deep_talk: 12, tease: 7, apologize: 4, flirt: 13
  };
  if (ageReqs[actionType] && age < ageReqs[actionType]) {
    const msg = `Interaksi "${actLabels[actionType] || actionType}" baru terbuka mulai usia ${ageReqs[actionType]} tahun.`;
    return { ok: false, msg, resultCard: npcCard(state, npc, 'Belum Cukup Umur', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }

  const angryRes = checkRepeatInteractionAnger(state, npc, `u_${actionType}`, actLabels[actionType] || actionType);
  if (angryRes) {
    setNpcSentiment(npc, 'masih_kesal', 1);
    npc.mood = 'sensitif';
    setStage(state, 'rumah_pagi', 'insult', `${npcCall} Marah`, npc.id);
    return angryRes;
  }

  const rng = getRng(state);
  const year = currentYear(state);
  const isParent = npc.group === 'parents';
  const sameLoc = isSameLocationWithNpc(state, npc);
  setStage(state, !sameLoc ? 'alun_alun' : 'rumah_pagi', actionType, `${npcCall}`, npc.id);

  if (actionType !== 'spy') markNpcContact(state, npc);

  if (actionType === 'apologize') {
    if (!npc.sentiment || !['masih_kesal', 'canggung', 'terluka'].includes(npc.sentiment.id)) {
      const body = `${npcCall} tersenyum bingung, "Nggak ada yang perlu dimaafin kok, kita baik-baik saja."`;
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Suasana Aman', body, { ribbonTone: 'cyan', ico: 'chat' }) };
    }
    const baseOk = 0.62 + (compat.score * 0.1) + ((npc.closeness - 40) * 0.005) - (npc.trait === 'keras kepala' ? 0.18 : 0);
    if (rng.chance(clamp(baseOk * 100, 22, 94) / 100)) {
      setNpcSentiment(npc, null);
      npc.mood = 'tenang';
      npc.closeness = clamp(npc.closeness + 4);
      npc.trust = clamp((npc.trust ?? 60) + 3);
      applyStatDelta(state, { stres: -2, kebahagiaan: 2 }, { funCategory: 'social' });
      const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.apologize_ok)}`;
      addLog(state, `Aku meminta maaf dengan tulus kepada ${npcCall}. Suasana akhirnya kembali cair.`, { tone: 'good' });
      markActivityDone(state, 'social');
      return { ok: true, apologized: true, msg: body, resultCard: npcCard(state, npc, 'Maaf Diterima', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    npc.mood = 'sensitif';
    const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.apologize_fail)}`;
    addLog(state, `Aku meminta maaf kepada ${npcCall}, tetapi ia masih butuh waktu.`, { tone: 'warn' });
    return { ok: false, apologized: false, msg: body, resultCard: npcCard(state, npc, 'Belum Sepenuhnya Luluh', body, { ribbonTone: 'amber', ico: 'chat' }) };
  }

  if (actionType === 'help_task') {
    const isTired = npc.mood === 'lelah' || npc.mood === 'cemas' || (npc.stress ?? 30) >= 60;
    const bonusClose = isTired ? rng.int(7, 11) : rng.int(4, 7);
    npc.closeness = clamp(npc.closeness + bonusClose + Math.max(0, compat.score));
    npc.stress = clamp((npc.stress ?? 30) - (isTired ? 12 : 6));
    npc.trust = clamp((npc.trust ?? 60) + (isTired ? 4 : 2));
    if (isTired) {
      npc.mood = 'senang';
      setNpcSentiment(npc, 'merasa_dihargai', 2);
    }
    applyStatDelta(state, { kebahagiaan: isTired ? 3 : 2, stres: -1 }, { funCategory: 'social' });
    if (isParent) addHabitSignal(state, 'berbakti', 1);
    else addHabitSignal(state, 'peduli', 1);
    const body = `Kamu ${rng.pick(isTired ? SOCIAL_SIM_NARRATIVES.help_task_tired : SOCIAL_SIM_NARRATIVES.help_task_normal)}`;
    addLog(state, `Aku membantu ${npcCall} urusan kecil hari ini.${isTired ? ' Ia tampak sangat lega karena sedang lelah.' : ''}`, { tone: 'good' });
    markActivityDone(state, 'social');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npcCall} Merasa Terbantu`, body, { ribbonTone: 'mint', ico: 'spark' }) };
  }

  if (actionType === 'ask_advice') {
    const grumpy = negSentiment || npc.mood === 'sensitif' || npc.mood === 'lelah';
    if (grumpy && rng.chance(0.55)) {
      const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.ask_advice_grumpy)}`;
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Kurang Kondusif', body, { ribbonTone: 'amber', ico: 'chat' }) };
    }
    npc.closeness = clamp(npc.closeness + rng.int(3, 5));
    npc.respect = clamp((npc.respect ?? 60) + 3);
    applyStatDelta(state, { kecerdasan: 1, stres: -2, kebahagiaan: 1 }, { funCategory: 'social' });
    const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.ask_advice_good)}`;
    addLog(state, `Aku meminta nasihat dari ${npcCall}. Ia berbagi pandangan yang menenangkan.`, { tone: 'good' });
    markActivityDone(state, 'social');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Nasihat Berharga', body, { ribbonTone: 'mint', ico: 'brain' }) };
  }

  if (actionType === 'joke') {
    if (negSentiment) {
      npc.closeness = clamp(npc.closeness - 2);
      const body = `${npcCall} sedang kesal dan menatapmu datar: "Sekarang bukan waktu buat bercanda." Selesaikan masalah dengan Minta Maaf dulu!`;
      addLog(state, `Candaanku ditolak ${npcCall} karena ia masih menyimpan kesal.`, { tone: 'warn' });
      return { ok: false, blockedBySentiment: true, msg: body, resultCard: npcCard(state, npc, 'Candaan Ditolak', body, { ribbonTone: 'red', ico: 'warn' }) };
    }
    const isHumorOk = ['humoris', 'hangat', 'suportif'].includes(npc.trait);
    const badMood = ['sensitif', 'lelah', 'cemas'].includes(npc.mood) || npc.trait === 'keras kepala';
    let chance = 0.65 + (isHumorOk ? 0.22 : 0) + (compat.score * 0.1) - (badMood ? 0.32 : 0);
    if (rng.chance(clamp(chance * 100, 18, 95) / 100)) {
      npc.closeness = clamp(npc.closeness + rng.int(4, 7));
      npc.mood = 'senang';
      npc.stress = clamp((npc.stress ?? 30) - 4);
      applyStatDelta(state, { kebahagiaan: 3, stres: -2 }, { funCategory: 'social' });
      const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.joke_hit)}`;
      addLog(state, `Aku melempar candaan dan ${npcCall} tertawa lepas.`, { tone: 'good' });
      markActivityDone(state, 'social');
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Candaan Berhasil', body, { ribbonTone: 'mint', ico: 'spark' }) };
    }
    setNpcSentiment(npc, 'canggung', 1);
    const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.joke_awkward)}`;
    addLog(state, `Candaanku kepada ${npcCall} terasa garing dan canggung.`, { tone: 'warn' });
    return { ok: false, awkward: true, msg: body, resultCard: npcCard(state, npc, 'Suasana Canggung', body, { ribbonTone: 'amber', ico: 'chat' }) };
  }

  if (actionType === 'deep_talk') {
    if (negSentiment || npc.closeness < 45) {
      const body = negSentiment
        ? `${npcCall} masih belum mau bicara dari hati ke hati selama suasana masih tegang. Coba Minta Maaf dulu.`
        : `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.deep_talk_miss)}`;
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Belum Terbuka', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
    const okDeep = rng.chance(clamp((0.68 + compat.score * 0.14 + ((npc.trust ?? 50) - 50) * 0.004) * 100, 30, 96) / 100);
    if (okDeep) {
      npc.closeness = clamp(npc.closeness + rng.int(5, 8));
      npc.trust = clamp((npc.trust ?? 60) + 5);
      npc.stress = clamp((npc.stress ?? 30) - 8);
      npc.mood = 'tenang';
      setNpcSentiment(npc, 'merasa_dihargai', 2);
      applyStatDelta(state, { stres: -4, kebahagiaan: 2 }, { funCategory: 'social' });
      const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.deep_talk_hit)}`;
      addLog(state, `Aku dan ${npcCall} mengobrol dari hati ke hati hingga suasana terasa lega.`, { tone: 'good' });
      markActivityDone(state, 'social');
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Obrolan Mendalam', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.deep_talk_miss)}`;
    return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Obrolan Tertahan', body, { ribbonTone: 'amber', ico: 'chat' }) };
  }

  if (actionType === 'tease') {
    const canTease = npc.closeness >= 60 && !negSentiment && !['sensitif', 'cemas'].includes(npc.mood) && ['humoris', 'hangat', 'suportif'].includes(npc.trait);
    const chance = canTease ? 0.78 + compat.score * 0.1 : 0.28 + compat.score * 0.08 - (negSentiment ? 0.2 : 0);
    if (rng.chance(clamp(chance * 100, 10, 92) / 100)) {
      npc.closeness = clamp(npc.closeness + rng.int(3, 6));
      npc.mood = 'senang';
      applyStatDelta(state, { kebahagiaan: 3 }, { funCategory: 'social' });
      const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.tease_hit)}`;
      addLog(state, `Aku meledek bercanda dengan ${npcCall} dan kami malah tertawa bersama.`, { tone: 'good' });
      markActivityDone(state, 'social');
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Jahil Berujung Tawa', body, { ribbonTone: 'mint', ico: 'spark' }) };
    }
    npc.closeness = clamp(npc.closeness - 6);
    npc.mood = 'sensitif';
    setNpcSentiment(npc, 'masih_kesal', 1);
    applyStatDelta(state, { stres: 2 });
    const body = `${npcCall} ${rng.pick(SOCIAL_SIM_NARRATIVES.tease_backfire)}`;
    addLog(state, `Ledekanku ke ${npcCall} justru membuatnya tersinggung dan kesal.`, { tone: 'bad' });
    return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Tersinggung`, body, { ribbonTone: 'red', ico: 'warn' }) };
  }

  if (actionType === 'compliment') {
    const word = isParent ? rng.pick(COMPLIMENTS_PARENTS) : rng.pick(COMPLIMENTS);
    if (negSentiment) {
      const body = `${npcCall} masih menyimpan kesal dan menolak pujianmu: "Nggak usah manis-manis dulu sebelum masalahnya beres." Coba Minta Maaf terlebih dahulu!`;
      addLog(state, `Pujianku ditolak ${npcCall} karena ia masih menyimpan kesal.`, { tone: 'warn' });
      return { ok: false, blockedBySentiment: true, msg: body, resultCard: npcCard(state, npc, `${npcCall} Masih Kesal`, body, { ribbonTone: 'red', ico: 'warn' }) };
    }
    const rejectChance = (npc.closeness < 25 ? 0.55 : 0) + (compat.score < 0 ? 0.15 : 0) + (npc.mood === 'sensitif' ? 0.2 : 0);
    if (rejectChance > 0 && rng.chance(clamp(rejectChance * 100, 0, 85) / 100)) {
      const body = `${npcCall} melirik sinis dan berkata, "Jangan basa-basi deh." Pujianmu diabaikan.`;
      addLog(state, `Aku memuji ${npcCall} bahwa ${word}, tetapi ia mengabaikanku dengan sinis.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Mengabaikanmu`, body, { ribbonTone: 'red', ico: 'chat' }) };
    }
    npc.closeness = clamp(npc.closeness + rng.int(4, 7));
    npc.respect = clamp((npc.respect ?? 60) + 2);
    const mutual = rng.chance(0.45);
    if (mutual) {
      npc.mood = 'senang';
      applyStatDelta(state, { kebahagiaan: 3 }, { funCategory: 'social' });
    } else {
      applyStatDelta(state, { kebahagiaan: 2 }, { funCategory: 'social' });
    }
    if (isParent) addHabitSignal(state, 'berbakti', 1);
    const body = mutual
      ? `${npcCall} tersenyum lebar: "Makasih banyak ya${isParent ? ' nak' : ''}! Kamu juga bikin bangga kok."`
      : `${npcCall} tampak senang mendengar pujianmu bahwa ${word}.`;
    addLog(state, `Aku memuji ${npcCall} bahwa ${word}.${mutual ? ' Ia tersenyum lebar dan balik memujiku!' : ' Ia tampak senang.'}`, { tone: 'good' });
    markActivityDone(state, 'social');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npcCall} Tersenyum`, body, { ribbonTone: 'mint', ico: 'spark' }) };
  }

  if (actionType === 'flirt') {
    if (NON_DATABLE_GROUPS.has(npc.group) || npc.group === 'partner' || state.edu?.teachers?.some((t) => t.id === npc.id)) {
      const body = 'Tidak bisa menggoda keluarga, pengajar, hewan peliharaan, atau pasangan aktif lewat menu ini.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Tidak Diizinkan', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
    if (!isValidDatingPair(state, npc)) {
      const body = age < 18
        ? 'Menggoda ringan remaja (13–17 th) hanya boleh dengan sesama sebaya.'
        : 'Interaksi romantis dewasa hanya tersedia untuk sesama usia 18+ tahun.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Usia Tidak Sesuai', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }

    npc.closeness = clamp((npc.closeness ?? 50) + rng.int(4, 8));
    npc.mood = 'senang';
    applyStatDelta(state, { kebahagiaan: 3 }, { funCategory: 'social' });
    markActivityDone(state, 'social');

    const activePartner = getPartner(state);
    if (activePartner) {
      const loc = getPartnerLocationStatus(state, activePartner);
      const detectChance = computePartnerDetectChance(state, activePartner, {
        kind: 'flirt',
        detectBonus: isSameLocationWithNpc(state, npc) ? 0.05 : -0.04
      });
      const caught = payload.forceDiscover === true
        ? true
        : payload.forceDiscover === false
          ? false
          : rng.chance(detectChance);
      if (caught) {
        activePartner.memories = activePartner.memories || [];
        activePartner.memories.unshift(`Curiga & cemburu karena melihatmu menggoda ${npc.name}`);
        addLog(state, `Gawat! ${activePartner.name} memergokimu menggoda ${npc.name}!`, { tone: 'bad' });
        return {
          ok: true,
          caughtFlirting: true,
          detectChance,
          isLdr: !loc.sameLoc,
          openFlirtModal: true,
          flirtModal: {
            type: 'flirt_confrontation',
            partnerId: activePartner.id,
            partnerName: activePartner.name,
            targetNpcId: npc.id,
            targetName: npc.name,
            isLdr: !loc.sameLoc,
            isMarried: activePartner.role === 'Suami' || activePartner.role === 'Istri'
          },
          msg: `${activePartner.name} cemburu karena memergokimu menggoda ${npc.name}!`
        };
      }
      const body = `Kamu melontarkan rayuan manis kepada ${npcCall}. Ia tersipu malu! Beruntung ${activePartner.name} (${loc.sameLoc ? 'satu kota' : 'sedang LDR'}) tidak mengetahuinya.`;
      addLog(state, `Aku diam-diam menggoda ${npcCall} di belakang ${activePartner.name}.`, { tone: 'warn' });
      return { ok: true, caughtFlirting: false, detectChance, isLdr: !loc.sameLoc, msg: body, resultCard: npcCard(state, npc, 'Lolos Sementara', body, { ribbonTone: 'amber', ico: 'spark' }) };
    }

    const body = `Kamu melontarkan rayuan kepada ${npcCall}. Ia tersenyum tersipu dan suasana terasa semakin akrab!`;
    addLog(state, `Aku menggoda ${npcCall} dan ia menyambut dengan senyum malu-malu.`, { tone: 'good' });
    return { ok: true, caughtFlirting: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Tersipu`, body, { ribbonTone: 'mint', ico: 'spark' }) };
  }

  if (actionType === 'chat') {
    const topic = age < 12 ? rng.pick(CHAT_TOPICS_CHILD) : age < 18 ? rng.pick(CHAT_TOPICS_TEEN) : rng.pick(CHAT_TOPICS_GENERAL);
    const far = !isSameLocationWithNpc(state, npc);
    const channel = !far ? 'mengobrol langsung' : 'video call';
    const clashChance = ((npc.trait === 'keras kepala' || npc.closeness < 30) ? 0.28 : 0) + (compat.score < 0 ? 0.12 : 0) + (negSentiment ? 0.22 : 0);
    if (clashChance > 0 && rng.chance(clamp(clashChance * 100, 0, 75) / 100)) {
      npc.closeness = clamp(npc.closeness - 4);
      npc.mood = 'sensitif';
      applyStatDelta(state, { stres: 3 });
      const body = `Saat membahas ${topic}, ${npcCall} menyahut ketus dan obrolan sempat memanas karena beda pendapat.`;
      addLog(state, `Aku dan ${npcCall} ${channel} soal ${topic}, tetapi obrolan sempat memanas.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Obrolan Memanas', body, { ribbonTone: 'red', ico: 'chat' }) };
    }
    npc.closeness = clamp(npc.closeness + rng.int(3, 6));
    npc.trust = clamp((npc.trust ?? 60) + 2);
    applyStatDelta(state, { kebahagiaan: 2 }, { funCategory: 'social' });
    const body = `${npcCall} antusias ${channel} bersamamu membahas ${topic}. Suasananya akrab dan hangat.`;
    addLog(state, `Aku dan ${npcCall} ${channel} membahas ${topic}. Suasananya akrab dan hangat.`, { tone: 'good' });
    markActivityDone(state, 'social');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Obrolan Akrab', body, { ribbonTone: 'mint', ico: 'chat' }) };
  }

  if (actionType === 'gift') {
    const gift = GIFT_CATALOG.find((g) => g.id === payload.giftId) || GIFT_CATALOG[0];
    const far = !isSameLocationWithNpc(state, npc);
    const loc = far ? getPartnerLocationStatus(state, npc) : null;
    const shipBase = far ? (loc?.crossCountry ? 160000 : 25000) : 0;
    const shipCost = eraCost(shipBase, year);
    const baseCost = eraCost(gift.cost, year);
    const cost = baseCost + shipCost;
    const spendFn = age >= 17 ? spendLiquidMoney : spendMoney;
    const spGift = spendFn(
      state,
      'Gaya Hidup',
      far
        ? `Kirim kado online ${gift.name} + ongkir ${loc?.crossCountry ? 'internasional' : 'domestik'} untuk ${npcCall}`
        : `Hadiah ${gift.name} untuk ${npcCall}`,
      cost,
      { mandatory: false, paymentMethod: payload.paymentMethod || null }
    );
    if (!spGift.ok) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_gift`];
      return { ok: false, msg: spGift.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', spGift.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    if (gift.tier === 'zonk' || (npc.closeness < 20 && rng.chance(0.5))) {
      npc.closeness = clamp(npc.closeness - 14);
      npc.memories = npc.memories || [];
      npc.memories.unshift(`Diberi kado buruk (${gift.name}) (Umur ${state.char?.age ?? 0} th)`);
      const body = `"Maksudmu apa kasih ${gift.name}?" ${npcCall} langsung cemberut dan tersinggung!`;
      addLog(state, `Aku ${far ? 'mengirim' : 'memberi'} ${gift.name} kepada ${npcCall}. Dia langsung tersinggung!`, { tone: 'bad' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Tersinggung!`, body, { ribbonTone: 'red', ico: 'gift' }) };
    }
    const smartMatch = evaluateSmartGiftMatch(npc, gift);
    const totalBonus = gift.bonus + smartMatch.extraBonus;
    npc.closeness = clamp(npc.closeness + totalBonus);
    npc.trust = clamp((npc.trust ?? 60) + 4 + (smartMatch.matched ? 3 : 0));
    npc.memories = npc.memories || [];
    npc.memories.unshift(`Menerima ${gift.name}${smartMatch.matched ? ' (kado favorit!)' : ''}${far ? ' (kado online)' : ''} (Umur ${state.char?.age ?? 0} th)`);
    applyStatDelta(state, { kebahagiaan: smartMatch.matched ? 7 : 5, repKeluarga: isParent ? 4 : 0 });
    if (isParent) addHabitSignal(state, 'berbakti', 1);
    const shipTxt = far ? ` (termasuk ongkir ${loc?.crossCountry ? 'internasional' : 'domestik'} ${rp(shipCost)})` : '';
    const reactionTxt = smartMatch.matched
      ? `"${smartMatch.quote}" ${npcCall} sangat tersentuh karena ${gift.name} cocok banget dengan seleranya (+${totalBonus} Kedekatan)!`
      : `"Wah, makasih banyak ya!" ${npcCall} menerima ${gift.name} ${far ? 'kiriman online ' : ''}(${rp(cost)})${shipTxt} dengan penuh suka cita.`;
    addLog(state, `Aku ${far ? 'mengirim kado online' : 'membelikan'} ${gift.name} (${rp(cost)})${shipTxt} untuk ${npcCall}.${smartMatch.matched ? ` Kado tepat sasaran (+${smartMatch.extraBonus} bonus kecocokan)!` : ' Dia menerimanya dengan gembira.'}`, { tone: 'good' });
    return {
      ok: true,
      shippingCost: shipCost,
      cost,
      isOnlineDelivery: far,
      smartGiftMatch: smartMatch.matched,
      smartGiftBonus: smartMatch.extraBonus,
      closenessGain: totalBonus,
      msg: reactionTxt,
      resultCard: npcCard(state, npc, smartMatch.matched ? `${npcCall} Terkesan Banget!` : `${npcCall} Menyukai Hadiahmu`, reactionTxt, { ribbonTone: 'mint', ico: 'gift' })
    };
  }

  if (actionType === 'spend_time') {
    const far = !isSameLocationWithNpc(state, npc);
    if (far) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_spend_time`];
      const loc = getPartnerLocationStatus(state, npc);
      const msg = npc.group === 'partner'
        ? `${npcCall} berada di ${loc.npcLocLabel} (${loc.label}). Gunakan menu LDR atau beli tiket Reunion untuk bertemu langsung!`
        : `${npcCall} berada di ${loc.npcLocLabel} (${loc.label}) sehingga tidak bisa nongkrong langsung saat ini.`;
      return { ok: false, blockedByLdr: true, msg, resultCard: npcCard(state, npc, loc.label, msg, { ribbonTone: 'amber', ico: 'map' }) };
    }
    if (npc.closeness < 18 && rng.chance(0.6)) {
      const body = `"Maaf, aku lagi nggak mood ketemu sekarang." ${npcCall} menolak ajakanmu.`;
      addLog(state, `Aku mengajak ${npcCall} menghabiskan waktu bersama, tetapi ia menolak.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Menolak`, body, { ribbonTone: 'red', ico: 'people' }) };
    }
    const act = isParent
      ? (age < 11 ? rng.pick(SPEND_TIME_CHILD) : rng.pick(SPEND_TIME_PARENTS))
      : (age < 13 ? rng.pick(SPEND_TIME_CHILD) : rng.pick(SPEND_TIME_ADULT));
    npc.closeness = clamp(npc.closeness + rng.int(7, 13));
    npc.stress = clamp((npc.stress ?? 30) - 5);
    applyStatDelta(state, { kebahagiaan: 6, stres: -4, repKeluarga: isParent ? 3 : 0 });
    if (isParent) addHabitSignal(state, 'berbakti', 1);
    const body = `${npcCall} tampak sangat gembira menghabiskan waktu bersamamu dengan ${act}.`;
    addLog(state, `Aku menghabiskan waktu bersama ${npcCall} dengan ${act}.`, { tone: 'good' });
    markActivityDone(state, 'social'); markActivityDone(state, 'leisure');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Waktu Berkualitas', body, { ribbonTone: 'mint', ico: 'people' }) };
  }

  if (actionType === 'movie') {
    if (!isSameLocationWithNpc(state, npc)) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_movie`];
      const loc = getPartnerLocationStatus(state, npc);
      const msg = `${npcCall} berada di ${loc.npcLocLabel} (${loc.label}) sehingga belum bisa diajak nonton langsung. ${npc.group === 'partner' ? 'Coba Watch Party online atau beli tiket Reunion!' : ''}`.trim();
      return { ok: false, blockedByLdr: true, msg, resultCard: npcCard(state, npc, loc.label, msg, { ribbonTone: 'amber', ico: 'map' }) };
    }
    const genre = MOVIE_GENRES.find((g) => g.id === payload.genreId) || MOVIE_GENRES[0];
    const venue = 'Bioskop XXI / CGV';
    const ticketCost = eraCost(110000, year);
    if (npc.closeness < 20 && rng.chance(0.55)) {
      const body = `${npcCall} menolak ajakanmu menonton di ${venue} karena masih kesal padamu.`;
      addLog(state, `Aku mengajak ${npcCall} nonton ${genre.name} di ${venue}, tetapi ditolak.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Ajakan Ditolak', body, { ribbonTone: 'red', ico: 'star' }) };
    }
    let paidByParent = false;
    if (age < 17 && isParent) {
      const sup = canParentsSupport(state, ticketCost);
      if (sup.ok && npc.closeness >= 40) {
        paidByParent = true;
      } else {
        const sp = spendMoney(state, 'Gaya Hidup', `Tiket ${venue} bersama ${npcCall}`, ticketCost, { mandatory: false });
        if (!sp.ok) {
          if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_movie`];
          return { ok: false, msg: `Orang tua sedang berhemat dan kas pribadimu belum cukup (${rp(ticketCost)}).`, resultCard: npcCard(state, npc, 'Belum Bisa Nonton', `Orang tua sedang berhemat dan kas pribadimu belum cukup (${rp(ticketCost)}).`, { ribbonTone: 'red', ico: 'cash' }) };
        }
      }
    } else {
      const sp = (age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Gaya Hidup', `Tiket ${venue} & popcorn bersama ${npcCall}`, ticketCost, { mandatory: false, paymentMethod: payload.paymentMethod || null });
      if (!sp.ok) {
        if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_movie`];
        return { ok: false, msg: sp.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
      }
    }
    const bonus = genre.baseBonus + (genre.id === 'horor' && rng.chance(0.3) ? -3 : rng.int(0, 4));
    npc.closeness = clamp(npc.closeness + bonus);
    npc.stress = clamp((npc.stress ?? 30) - 6);
    npc.memories.unshift(`Nonton ${genre.name} di ${venue}`);
    applyStatDelta(state, { kebahagiaan: 8, stres: -6 });
    const payTxt = paidByParent ? ' (ditraktir orang tua)' : ` (${rp(ticketCost)})`;
    const body = `Kamu dan ${npcCall} menonton film ${genre.name} di ${venue}${payTxt}. Sepanjang jalan pulang kalian asyik membahas adegannya!`;
    addLog(state, `Aku mengajak ${npcCall} nonton ${genre.name} di ${venue}${payTxt}. Suasana jadi hangat dan seru.`, { tone: 'good' });
    markActivityDone(state, 'social'); markActivityDone(state, 'leisure');
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `Seru di ${venue}!`, body, { ribbonTone: 'mint', ico: 'star' }) };
  }

  if (actionType === 'spy') {
    const iqBoost = ((state.char.iq || 90) - 90) * 0.004;
    const stealthChance = clamp(Math.round((0.52 + (state.char.stats.kecerdasan - 50) * 0.005 + iqBoost) * 100), 22, 88) / 100;
    if (rng.chance(stealthChance)) {
      if (npc.group === 'partner' && npc.partnerCheatingActive) {
        npc.partnerCheatingDiscovered = true;
        npc.memories.unshift(`Perselingkuhannya terbongkar saat kamu menyelidiki`);
        const body = `Jantungmu berdegup kencang! Dari jejak pesan dan aktivitasnya, ${npcCall} terbukti sedang berselingkuh di belakangmu!`;
        addLog(state, `Aku diam-diam menyelidiki ${npcCall} dan memergoki bukti perselingkuhannya!`, { tone: 'bad' });
        return {
          ok: true,
          discoveredAffair: true,
          openAffairModal: true,
          affairModal: {
            type: 'partner_affair_confront',
            partnerId: npc.id,
            partnerName: npc.name,
            isMarried: npc.role === 'Suami' || npc.role === 'Istri',
            via: 'spy'
          },
          msg: body,
          resultCard: npcCard(state, npc, 'Perselingkuhan Terbongkar!', body, { ribbonTone: 'red', ico: 'alert', barLabel: 'Kepercayaan', barValue: npc.trust ?? 40 })
        };
      }
      const prevShared = Boolean(npc.financeShared);
      npc.financeShared = true;
      const secret = rng.pick(SPY_DISCOVERIES);
      const finTxt = !prevShared
        ? ` Kamu juga mengintip catatan tabungan (${rp(npc.savings || 0)}) & penghasilannya—kini terbuka di tab Profil NPC.`
        : '';
      const body = `Tanpa ketahuan, kamu memperhatikan kebiasaan ${npcCall}. Ternyata ia ${secret} (Sifat: ${npc.trait}, Stres: ${npc.stress ?? 30}%).${finTxt}`;
      addLog(state, `Aku diam-diam memperhatikan ${npcCall} dan tahu ia ${secret}.`, { tone: 'twist' });
      return {
        ok: true,
        msg: body,
        resultCard: npcCard(state, npc, 'Info Rahasia Terungkap', body, { ribbonTone: 'cyan', ico: 'search', barLabel: 'Kepercayaan', barValue: npc.trust ?? 60 })
      };
    }
    // Ketahuan!
    npc.closeness = clamp(npc.closeness - 10);
    npc.trust = clamp((npc.trust ?? 60) - 15);
    npc.memories.unshift(`Kepergok mengintip/kepo diam-diam`);
    applyStatDelta(state, { stres: 5, repKeluarga: isParent ? -5 : 0 });
    addHabitSignal(state, 'licik', 1);
    const body = `"Lho, kamu ngapain ngintip-ngintip?!" ${npcCall} memergokimu secara langsung. Kepercayaannya merosot tajam (−15)!`;
    addLog(state, `Aku kepergok sedang kepo/mengintip urusan pribadi ${npcCall}! Kepercayaannya menurun drastis.`, { tone: 'bad', originSummary: 'Kepergok mengintip privasi orang terdekat' });
    return {
      ok: false,
      msg: body,
      resultCard: npcCard(state, npc, 'Ketahuan Mengintip!', body, { ribbonTone: 'red', ico: 'alert', barLabel: 'Kepercayaan', barValue: npc.trust })
    };
  }

  if (actionType === 'insult') {
    const far = !isSameLocationWithNpc(state, npc);
    const ins = isParent ? rng.pick(INSULTS_PARENTS) : (far ? rng.pick(REMOTE_INSULTS) : rng.pick(INSULTS));
    npc.closeness = clamp(npc.closeness - rng.int(14, 24));
    npc.respect = clamp((npc.respect ?? 60) - 10);
    npc.memories = npc.memories || [];
    npc.memories.unshift(`${far ? 'Adu argumen lewat chat/telepon' : 'Dibantah/disindir'} "${ins}" (Umur ${state.char?.age ?? 0} th)`);
    applyStatDelta(state, { stres: 4, repKeluarga: isParent ? -6 : 0 });
    if (isParent) addHabitSignal(state, 'cuek', 1);
    const body = far
      ? `Kamu dan ${npcCall} terlibat adu argumen panas lewat chat/telepon: "${ins}". Suasana hubungan jarak jauh langsung memburuk!`
      : isParent
        ? `Raut wajah ${npcCall} langsung kecewa mendengar bantahan kasarmu ("${ins}"). "Jaga sopan santunmu sama orang tua!"`
        : `Raut muka ${npcCall} langsung mengeras mendengar sindiranmu ("${ins}"). "Jaga omonganmu!"`;
    addLog(state, `Aku ${far ? 'beradu argumen jarak jauh dengan' : (isParent ? 'membantah kasar' : 'menyindir')} ${npcCall}: "${ins}". Hubungan kami memburuk.`, { tone: 'bad' });
    if (npc.closeness <= 5 && npc.group === 'friends') npc.isEnemy = true;
    return { ok: true, remoteArgument: far, msg: body, resultCard: npcCard(state, npc, far ? 'Adu Argumen Jarak Jauh' : `${npcCall} Murka`, body, { ribbonTone: 'red', ico: 'bolt' }) };
  }

  if (actionType === 'assault') {
    if (!isSameLocationWithNpc(state, npc)) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:u_assault`];
      const loc = getPartnerLocationStatus(state, npc);
      const msg = `Tidak bisa menyerang fisik ${npcCall} karena berbeda lokasi (${loc.npcLocLabel} vs ${loc.playerLocLabel}).`;
      return { ok: false, blockedByLdr: true, msg, resultCard: npcCard(state, npc, 'Beda Lokasi', msg, { ribbonTone: 'amber', ico: 'map' }) };
    }
    const educatorRoles = new Set(['Guru', 'Wali Kelas', 'Guru BK', 'Dosen Pembimbing', 'Kaprodi', 'Academic Advisor', 'Department Chair', 'Homeroom Teacher', 'Counselor']);
    if (educatorRoles.has(npc.role)) {
      if (state.edu?.jenjangAktif === 'SD/MI') {
        state.edu.poinBK = clamp((state.edu.poinBK || 0) + 45, 0, 100);
        applyStatDelta(state, { repKeluarga: -12, repSekolah: -18, stres: 10 });
        getParents(state).forEach((p) => {
          p.closeness = clamp((p.closeness ?? 60) - 10);
          p.stress = clamp((p.stress ?? 30) + 12);
          p.memories = p.memories || [];
          p.memories.unshift(`Dipanggil ke sekolah karena tindakan agresif terhadap ${npcCall}`);
        });
        const body = `Karena masih jenjang SD, pihak sekolah tidak menjatuhkan Drop Out, melainkan memberi SP Keras, +45 Poin BK, dan memanggil orang tuaku menghadap terkait insiden dengan ${npcCall}.`;
        addLog(state, body, { tone: 'bad' });
        return { ok: true, msg: body, resultCard: npcCard(state, npc, 'SP Keras & Panggilan Ortu', body, { ribbonTone: 'red', ico: 'alert' }) };
      }
      state.edu.statusAktif = 'drop_out';
      state.edu.ekskulAktif = [];
      const body = `Menyerang ${npcCall} langsung membuatmu dijatuhi sanksi Drop Out mutlak dari instansi pendidikan!`;
      addLog(state, `Aku menyerang ${npcCall} di lingkungan pendidikan! Aku langsung di-DO.`, { tone: 'bad' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Langsung Drop Out!', body, { ribbonTone: 'red', ico: 'alert' }) };
    }
    const move = payload.move || 'Pukul';
    const target = payload.target || 'Bahu';
    npc.closeness = 0;
    npc.trust = 0;
    if (npc.group === 'friends') npc.isEnemy = true;
    const retal = rng.chance(0.5);
    if (retal) applyStatDelta(state, { kesehatan: -rng.int(8, 20) });
    const abroad = isCharacterAbroad(state);
    const police = age >= 15 && (payload.forcePolice === true || rng.chance(0.45));
    if (police) {
      if (abroad) {
        const curCountry = state.char.country;
        if (!state.char.visa) state.char.visa = {};
        state.char.visa.violationCount = (state.char.visa.violationCount || 0) + 1;
        applyPrisonConsequences(state, 1, `pelanggaran pidana lokal di ${curCountry} atas penyerangan`);
        setStage(state, 'penjara', 'crime', `Ditahan Polisi ${curCountry}`);
        const deported = payload.forceDeport === true || state.char.visa.violationCount >= 2 || rng.chance(0.45);
        if (deported) {
          returnCharacterToIndonesia(state, {
            log: `Visa di ${curCountry} dicabut akibat kasus penyerangan lokal! Aku dideportasi paksa kembali ke Indonesia.`,
            tone: 'bad',
            refundReason: 'deportasi akibat pelanggaran hukum lokal'
          });
        }
        const body = `${npcCall} melaporkanku ke kepolisian lokal ${curCountry} atas serangan (${move.toLowerCase()} ke ${target.toLowerCase()}). Aku dijatuhi tahanan lokal 1 tahun, catatan kriminal setempat, dan pelanggaran visa (${state.char.visa.violationCount})${deported ? ' hingga dideportasi ke Indonesia!' : ' dengan risiko deportasi!'}`;
        addLog(state, body, { tone: 'bad' });
        return {
          ok: true,
          abroadLegal: true,
          deported,
          visaViolationCount: state.char.visa?.violationCount || 1,
          msg: body,
          resultCard: npcCard(state, npc, deported ? 'Ditahan & Dideportasi!' : `Ditahan Polisi ${curCountry}!`, body, { ribbonTone: 'red', ico: 'alert' })
        };
      }
      applyPrisonConsequences(state, 1, 'dilaporkan polisi atas penyerangan');
      setStage(state, 'penjara', 'crime', 'Dilaporkan Polisi');
      const body = `${npcCall} langsung melaporkanku ke polisi atas serangan (${move.toLowerCase()} ke ${target.toLowerCase()}). Aku ditahan 1 tahun dan SKCK kotor!`;
      addLog(state, body, { tone: 'bad' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Dilaporkan ke Polisi!', body, { ribbonTone: 'red', ico: 'alert' }) };
    }
    const body = `Kamu melayangkan ${move.toLowerCase()} ke ${target.toLowerCase()} ${npcCall}.${retal ? ` ${npcCall} membalas seranganku hingga aku ikut memar.` : ` ${npcCall} mundur dengan tatapan penuh amarah.`}`;
    addLog(state, body, { tone: 'bad' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Pertikaian Fisik', body, { ribbonTone: 'red', ico: 'fire' }) };
  }

  return { ok: false, msg: 'Aksi tidak dikenal.' };
}

export function performRoleRelAction(state, npcId, actionType, payload = {}) {
  if (!state?.char?.alive) return { ok: false, msg: 'Karakter sudah wafat.' };
  const npc = findAnyNpcById(state, npcId);
  if (!npc || !npc.alive) return { ok: false, msg: 'Karakter tidak ditemukan.' };

  const rng = getRng(state);
  const year = currentYear(state);
  const npcCall = getNpcCallName(state, npc);

  // Bagian 2.2: Interaksi romantis & intim HANYA jika KEDUA karakter >= 18 tahun!
  if (isInPrison(state) && ['wedding', 'elope', 'propose', 'make_love', 'recruit', 'pet_treat', 'pet_feed_pet', 'pet_walk_play', 'pet_contest', 'pet_bathe', 'pet_vet', 'pet_release', 'ask_out', 'minta_restu', 'child_secret_visit', 'ex_reconnect', 'ex_reconcile'].includes(actionType)) {
    const body = 'Aksi ini tidak bisa dilakukan saat menjalani masa tahanan.';
    return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Sedang di Tahanan', body, { ribbonTone: 'amber', ico: 'lock' }) };
  }
  const adultOnlyRomanticActions = ['make_love', 'propose', 'wedding', 'elope', 'minta_restu'];
  if (adultOnlyRomanticActions.includes(actionType) && !isBothAdults(state, npc)) {
    const body = 'Interaksi romantis dewasa dan intim hanya tersedia jika kedua karakter berusia 18 tahun ke atas.';
    return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Belum Memenuhi Syarat Usia', body, { ribbonTone: 'amber', ico: 'lock' }) };
  }
  if (actionType === 'ask_out') {
    if (NON_DATABLE_GROUPS.has(npc.group) || state.edu?.teachers?.some((t) => t.id === npc.id)) {
      const body = 'Tidak bisa mengajak pacaran keluarga, pengajar, atau hewan peliharaan.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Tidak Diizinkan', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
    if (!isValidDatingPair(state, npc)) {
      const body = (state.char.age || 0) < 18
        ? 'Di usia remaja (13–17 th), pacaran sekolah hanya bisa dengan sebaya usia 13–17 tahun (selisih maksimal 2 tahun).'
        : 'Orang dewasa (18+ th) hanya dapat berpacaran dengan sesama usia 18 tahun ke atas.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Usia Tidak Sesuai', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
  }

  const roleLabels = {
    add_friend: 'Mengajak berteman', ask_money: 'Meminta uang', give_money: 'Mengirim uang',
    deal: 'Mengajukan kesepakatan', recruit: 'Mengajak kerja sama / rekrut',
    reconcile_kk: 'Membujuk rekonsiliasi KK', ask_out: 'Mengajak berpacaran',
    minta_restu: 'Meminta restu keluarga', make_love: 'Mengajak berhubungan intim',
    propose: 'Melamar', wedding: 'Merencanakan pernikahan', elope: 'Mengajak nikah siri',
    break_up: 'Mengakhiri hubungan', divorce: 'Menggugat cerai',
    best_friend: 'Mengajak jadi sahabat', demote_best_friend: 'Menurunkan dari sahabat',
    unfriend: 'Memutus pertemanan',
    pet_treat: 'Memberi camilan', pet_feed_pet: 'Memberi makan & elus', pet_walk_play: 'Mengajak jalan / main',
    pet_contest: 'Mengikutkan kontes hewan', pet_bathe: 'Memandikan', pet_vet: 'Ke dokter hewan', pet_release: 'Melepaskan',
    ex_reconnect: 'Menyapa mantan', ex_reconcile: 'Mengajak balikan', ex_argue: 'Mengungkit masa lalu',
    ex_cut_contact: 'Menjaga jarak dari mantan', ex_child_support: 'Mengirim nafkah anak',
    child_acknowledge: 'Mengakui & melegalkan status anak', child_support: 'Mengirim nafkah anak',
    child_secret_visit: 'Mengunjungi diam-diam', child_dna_test: 'Tes DNA anak', child_distance: 'Menjaga jarak dari anak'
  };

  const roleAgeReqs = { ask_money: 7, deal: 10, give_money: 12, recruit: 15 };
  if (roleAgeReqs[actionType] && (state.char.age || 0) < roleAgeReqs[actionType]) {
    const msg = `Interaksi "${roleLabels[actionType] || actionType}" baru terbuka mulai usia ${roleAgeReqs[actionType]} tahun.`;
    return { ok: false, msg, resultCard: npcCard(state, npc, 'Belum Cukup Umur', msg, { ribbonTone: 'amber', ico: 'lock' }) };
  }

  // Bagian 2.2: Mengulang interaksi yang sama ke orang yang sama di tahun yang sama -> marah (-10)
  const skipRepeatFor = [
    'pet_treat', 'pet_feed_pet', 'pet_walk_play', 'pet_contest', 'pet_bathe', 'pet_vet', 'pet_release',
    'break_up', 'divorce', 'unfriend', 'demote_best_friend',
    'child_acknowledge', 'child_dna_test', 'ex_cut_contact', 'child_distance'
  ];
  if (!skipRepeatFor.includes(actionType)) {
    const angryRes = checkRepeatInteractionAnger(state, npc, `r_${actionType}`, roleLabels[actionType] || actionType);
    if (angryRes) return angryRes;
  }

  markNpcContact(state, npc);

  if (actionType === 'add_friend') {
    if (state.npcs.some((n) => n.id === npc.id)) {
      return { ok: false, msg: `${npcCall} sudah ada di daftar Relasimu.`, resultCard: npcCard(state, npc, 'Sudah Terhubung', `${npcCall} sudah resmi masuk di Tab Relasi.`, { ribbonTone: 'amber', ico: 'people' }) };
    }
    if (FAMILY_GROUPS.has(npc.group) || npc.group === 'pets' || npc.group === 'teachers' || state.edu?.teachers?.some((t) => t.id === npc.id)) {
      return { ok: false, msg: 'Aksi ini hanya untuk kenalan, teman sekelas, atau rekan kantor.' };
    }
    const isCoworker = Boolean(state.career?.coworkers?.some((x) => x.id === npc.id));
    const tr = String(npc.trait || '').toLowerCase();
    const warmTraits = ['hangat', 'suportif', 'humoris', 'penyayang', 'sabar', 'ceria', 'ramah'];
    const coldTraits = ['sombong', 'cuek', 'keras kepala', 'pelit', 'posesif', 'judes', 'sinis'];
    const traitBonus = warmTraits.some((t) => tr.includes(t)) ? 0.22 : (coldTraits.some((t) => tr.includes(t)) ? -0.22 : 0);
    const closeBase = Number(npc.closeness ?? 40);
    const acceptChance = clamp((28 + (closeBase - 25) * 1.35 + traitBonus * 100), 10, 96) / 100;
    const minClosenessHard = coldTraits.some((t) => tr.includes(t)) ? 40 : 25;

    if (closeBase >= minClosenessHard && (payload.forceAccept || rng.chance(acceptChance))) {
      npc.group = 'friends';
      npc.inRelasi = true;
      npc.lastContactAge = state.char.age || 0;
      if (isCoworker && !npc.role?.includes('Teman')) npc.role = 'Teman Kantor';
      npc.cityId = npc.cityId || state.char.cityId;
      npc.religion = npc.religion || state.char.religion;
      state.npcs.push(npc);
      reconcileSharedNpcs(state);
      npc.closeness = clamp((npc.closeness ?? 40) + 8);
      applyStatDelta(state, { kebahagiaan: 4 });
      const body = `"Boleh banget! Yuk main bareng lagi kapan-kapan." ${npcCall} menyambut hangat ajakan bertemanmu dan kini resmi masuk ke Tab Relasi.`;
      addLog(state, `Aku dan ${npcCall} resmi berteman akrab (masuk ke Tab Relasi).`, { tone: 'good' });
      return { ok: true, accepted: true, msg: body, resultCard: npcCard(state, npc, 'Teman Baru!', body, { ribbonTone: 'mint', ico: 'people' }) };
    }
    npc.closeness = clamp((npc.closeness ?? 40) - 4);
    applyStatDelta(state, { kebahagiaan: -3 });
    const body = closeBase < minClosenessHard
      ? `"Kita baru kenal sebatas rutinitas aja, belum terlalu akrab." ${npcCall} belum mau berteman dekat dulu.`
      : `"Hmm, maaf ya, aku lagi sibuk dan lebih nyaman kenal seperlunya dulu." ${npcCall} menolak ajakan bertemanmu.`;
    addLog(state, `${npcCall} menolak halus ajakan bertemanku.`, { tone: 'warn' });
    return { ok: false, accepted: false, msg: body, resultCard: npcCard(state, npc, `${npcCall} Menolak`, body, { ribbonTone: 'red', ico: 'people' }) };
  }

  if (actionType === 'ask_money') {
    if (state.char.kkStatus === 'dicoret' && npc.group === 'parents') {
      const rsn = 'Statusmu masih dicoret dari KK sehingga orang tua menolak memberimu uang.';
      return { ok: false, msg: rsn, resultCard: npcCard(state, npc, `${npcCall} Menolak`, rsn, { ribbonTone: 'red', ico: 'warn' }) };
    }
    const gradEmergencyCheck = npc.group === 'parents' && hasGraduatedCollege(state);
    if (gradEmergencyCheck) {
      const liq = getLiquidFunds(state).total;
      const crisisCap = eraCost(1000000, year);
      if (liq >= crisisCap) {
        const rsnGrad = `"Kamu sudah lulus kuliah dan mampu berdiri sendiri ya, waktunya belajar mandiri." ${npcCall} tidak lagi memberi uang jajan rutin.`;
        return { ok: false, msg: rsnGrad, resultCard: npcCard(state, npc, 'Sudah Mandiri', rsnGrad, { ribbonTone: 'amber', ico: 'cash' }) };
      }
    }
    if (npc.group === 'parents') {
      if (!state.quotas.askMoney) state.quotas.askMoney = {};
      const totalAsk = state.quotas.askMoney.parentsTotal || 0;
      if (totalAsk >= 2) {
        const rsnCap = 'Kamu sudah meminta uang ke orang tua 2× tahun ini. Coba lagi tahun depan.';
        return { ok: false, msg: rsnCap, resultCard: npcCard(state, npc, 'Kuota Habis', rsnCap, { ribbonTone: 'amber', ico: 'cash' }) };
      }
      state.quotas.askMoney.parentsTotal = totalAsk + 1;
    }
    const refuse = npc.trait === 'pelit' || npc.closeness < 40 || (state.char.strata === 'miskin' && rng.chance(0.5));
    if (refuse) {
      npc.respect = clamp((npc.respect ?? 60) - 4);
      const rsnM = `"Maaf ya, uang sedang pas-pasan dan belum bisa ngasih dulu." ${npcCall} menolak permintaan uangmu.`;
      addLog(state, `Aku meminta uang kepada ${npcCall}, tetapi ia menolak.`, { tone: 'warn' });
      return {
        ok: false,
        msg: rsnM,
        resultCard: npcCard(state, npc, `${npcCall} Menolak`, rsnM, { ribbonTone: 'red', ico: 'cash' })
      };
    }
    const amt = eraCost(state.char.age < 15 ? 75000 : 350000, year);
    addIncome(state, 'Pemberian Keluarga', gradEmergencyCheck ? `Bantuan darurat dari ${npcCall}` : `Pemberian dari ${npcCall}`, amt);
    npc.utangBudi = clamp((npc.utangBudi ?? 0) + (gradEmergencyCheck ? 10 : 5));
    if (gradEmergencyCheck) {
      npc.respect = clamp((npc.respect ?? 60) - 4);
    }
    const body = gradEmergencyCheck
      ? `"Untuk kebutuhan darurat dulu ya, semoga cepat bangkit lagi." ${npcCall} membantumu ${rp(amt)}.`
      : `"Ini pakai seperlunya ya, jangan lupa ditabung." ${npcCall} memberimu ${rp(amt)}.`;
    addLog(state, gradEmergencyCheck ? `${npcCall} memberiku bantuan darurat sebesar ${rp(amt)} saat keuanganku sedang tipis.` : `${npcCall} memberiku uang sebesar ${rp(amt)}.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `Menerima ${rp(amt)}`, body, { ribbonTone: 'mint', ico: 'cash' }) };
  }

  if (actionType === 'give_money') {
    const rawAmt = Number(payload.amount);
    const amt = Number.isFinite(rawAmt) && rawAmt > 0 ? Math.round(rawAmt) : eraCost(500000, year);
    const spSend = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Lainnya', `Kirim uang ke ${npcCall}`, amt, { mandatory: false, paymentMethod: payload.paymentMethod || null });
    if (!spSend.ok) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_give_money`];
      return { ok: false, msg: spSend.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', spSend.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    const tierBoost = amt >= eraCost(2000000, year) ? 18 : amt >= eraCost(750000, year) ? 13 : amt >= eraCost(250000, year) ? 9 : 6;
    npc.closeness = clamp(npc.closeness + tierBoost);
    npc.respect = clamp((npc.respect ?? 60) + Math.round(tierBoost * 0.6));
    npc.stress = clamp((npc.stress ?? 30) - Math.min(14, tierBoost));
    npc.savings = (npc.savings || 0) + amt;
    applyStatDelta(state, { repKeluarga: npc.group === 'parents' ? 6 : 2, kebahagiaan: 5 });
    if (npc.group === 'parents') addHabitSignal(state, 'berbakti', 2);
    const body = npc.group === 'parents'
      ? `"Alhamdulillah, terima kasih banyak nak. Semoga rezekimu makin lancar." ${npcCall} tampak terharu menerima ${rp(amt)}.`
      : `"Wah, makasih banyak ya!" ${npcCall} sangat menghargai bantuan uang ${rp(amt)} darimu.`;
    addLog(state, `Aku memberikan uang ${rp(amt)} kepada ${npcCall}.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npcCall} Terharu`, body, { ribbonTone: 'mint', ico: 'cash' }) };
  }

  if (actionType === 'deal') {
    ensureSystemicState(state);
    const dealId = payload.dealId || (npc.group === 'parents' && state.char.age < 18 ? 'bantu_rumah' : 'kerja_sama_lain');
    const dealDef = PARENT_DEALS.find((d) => d.id === dealId) || PARENT_DEALS[PARENT_DEALS.length - 1];
    const isParent = npc.group === 'parents';

    if (dealId === 'rapor_target') {
      const isStudent = state.edu?.statusAktif === 'aktif_sekolah';
      if (!isStudent) {
        if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_deal`];
        const msg = 'Kesepakatan target rapor hanya berlaku saat masih bersekolah.';
        return { ok: false, msg, resultCard: npcCard(state, npc, 'Tidak Berlaku', msg, { ribbonTone: 'amber', ico: 'warn' }) };
      }
      if ((state.char.activeDeals || []).some((d) => d.type === 'rapor_target')) {
        if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_deal`];
        const msg = 'Kamu sudah punya kesepakatan target rapor aktif tahun ini.';
        return { ok: false, msg, resultCard: npcCard(state, npc, 'Sudah Ada Janji', msg, { ribbonTone: 'amber', ico: 'warn' }) };
      }
      if (npc.closeness < 30) {
        const msg = `"Buktikan dulu sikapmu baik di rumah baru bikin janji." ${npcCall} belum mau membuat kesepakatan.`;
        return { ok: false, msg, resultCard: npcCard(state, npc, 'Kesepakatan Ditolak', msg, { ribbonTone: 'red', ico: 'warn' }) };
      }
      const rewardCash = eraCost(state.char.age < 14 ? 250000 : 600000, year);
      state.char.activeDeals.push({
        type: 'rapor_target',
        npcId: npc.id,
        npcName: npcCall,
        targetScore: 85,
        rewardCash,
        createdAge: state.char.age
      });
      npc.closeness = clamp(npc.closeness + 4);
      npc.respect = clamp((npc.respect ?? 60) + 4);
      const body = `"Oke deal! Kalau rapormu tahun ini minimal 85, ${npc.role.toLowerCase()} kasih bonus ${rp(rewardCash)}!"`;
      addLog(state, `Aku membuat kesepakatan dengan ${npcCall}: jika rata-rata raporku ≥ 85, aku dapat bonus ${rp(rewardCash)}.`, { tone: 'good', originSummary: 'Kesepakatan target rapor diaktifkan' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Kesepakatan Tercapai!', body, { ribbonTone: 'mint', ico: 'star' }) };
    }

    if (dealId === 'bantu_rumah') {
      const okChance = clamp(Math.round((0.55 + (npc.closeness - 40) * 0.008) * 100), 25, 92) / 100;
      if (!rng.chance(okChance)) {
        const body = `"Bantu rumah itu kewajiban anak, bukan transaksi ya." ${npcCall} tersenyum tegas menolak negosiasimu.`;
        addLog(state, `Aku menawar bantu beres rumah demi uang jajan ke ${npcCall}, tetapi ditolak halus.`, { tone: 'warn' });
        return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Nego Ditolak', body, { ribbonTone: 'amber', ico: 'chat' }) };
      }
      const reward = eraCost(120000, year);
      addIncome(state, 'Pemberian Keluarga', `Upah bantu rumah dari ${npcCall}`, reward);
      npc.closeness = clamp(npc.closeness + 7);
      npc.stress = clamp((npc.stress ?? 30) - 6);
      applyStatDelta(state, { disiplin: 3, stres: 2 });
      addHabitSignal(state, 'mandiri', 1);
      const body = `"Bagus! Kalau rajin bantu cuci piring dan sapu halaman, ini uang jajan tambahannya ${rp(reward)}."`;
      addLog(state, `Aku sepakat membantu pekerjaan rumah ${npcCall} dan menerima tambahan uang jajan ${rp(reward)}.`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Deal Disetujui!', body, { ribbonTone: 'mint', ico: 'cash' }) };
    }

    if (dealId === 'izin_main') {
      const ok = npc.closeness >= 50 && (state.char.parenting !== 'keras' || rng.chance(0.45));
      if (!ok) {
        applyStatDelta(state, { stres: 3 });
        const body = `"Belum boleh pulang malam dulu ya, bahaya di luar." ${npcCall} tidak melonggarkan jam malam.`;
        addLog(state, `Aku mencoba nego izin main akhir pekan ke ${npcCall}, tetapi belum diizinkan.`, { tone: 'warn' });
        return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Belum Diizinkan', body, { ribbonTone: 'red', ico: 'lock' }) };
      }
      npc.trust = clamp((npc.trust ?? 60) + 5);
      applyStatDelta(state, { kebahagiaan: 8, stres: -8 });
      const body = `"Boleh main akhir pekan asal tetap kabari dan jaga diri ya." Kamu merasa jauh lebih lega!`;
      addLog(state, `${npcCall} melonggarkan izin bermain akhir pekan setelah aku berjanji menjaga kepercayaan.`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Izin Disetujui!', body, { ribbonTone: 'mint', ico: 'spark' }) };
    }

    if (dealId === 'patungan_rumah') {
      const amt = eraCost(600000, year);
      const sp = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Lainnya', `Patungan biaya rumah bersama ${npcCall}`, amt, { mandatory: false, paymentMethod: payload.paymentMethod || null });
      if (!sp.ok) {
        if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_deal`];
        return { ok: false, msg: sp.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
      }
      npc.closeness = clamp(npc.closeness + 12);
      npc.respect = clamp((npc.respect ?? 60) + 12);
      npc.stress = clamp((npc.stress ?? 30) - 10);
      applyStatDelta(state, { repKeluarga: 8, kebahagiaan: 6 });
      addHabitSignal(state, 'berbakti', 2);
      const body = `"Terima kasih nak, sangat meringankan tagihan rumah bulan ini." ${npcCall} merasa sangat dihargai.`;
      addLog(state, `Aku ikut patungan biaya listrik & belanja rumah (${rp(amt)}) bersama ${npcCall}.`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Keluarga Makin Guyub', body, { ribbonTone: 'mint', ico: 'home' }) };
    }

    if (dealId === 'modal_usaha') {
      const reqAmt = eraCost(3500000, year);
      const sup = isParent ? canParentsSupport(state, reqAmt) : { ok: (npc.savings || 0) >= reqAmt };
      const ok = sup.ok && npc.closeness >= 60 && (npc.trust ?? 50) >= 60 && npc.trait !== 'pelit';
      if (!ok) {
        const body = `"Maaf, dana keluarga sedang belum longgar atau butuh bukti kesiapan dulu." ${npcCall} menolak pinjaman modal.`;
        addLog(state, `Aku mengajukan patungan modal usaha ke ${npcCall}, tetapi belum disetujui.`, { tone: 'warn' });
        return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Modal Belum Disetujui', body, { ribbonTone: 'red', ico: 'cash' }) };
      }
      addIncome(state, 'Pemberian Keluarga', `Dukungan modal keluarga dari ${npcCall}`, reqAmt);
      npc.utangBudi = clamp((npc.utangBudi ?? 0) + 18);
      npc.savings = Math.max(0, (npc.savings || 0) - reqAmt);
      const body = `"Ini ${rp(reqAmt)} buat tambahan modalmu. Kelola baik-baik ya, jangan sampai sia-sia."`;
      addLog(state, `${npcCall} menyetujui dukungan modal keluarga sebesar ${rp(reqAmt)} berkat kepercayaan yang tinggi.`, { tone: 'good', originSummary: 'Kepercayaan tinggi membuka dukungan modal keluarga' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Modal Disetujui!', body, { ribbonTone: 'mint', ico: 'cash' }) };
    }

    // Default deal (kerja_sama_lain)
    if (npc.closeness < 35) {
      const body = `${npcCall} merasa belum cukup akrab untuk membuat kesepakatan bersama.`;
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Belum Sepakat', body, { ribbonTone: 'amber', ico: 'chat' }) };
    }
    npc.closeness = clamp(npc.closeness + 6);
    npc.trust = clamp((npc.trust ?? 60) + 6);
    applyStatDelta(state, { kebahagiaan: 4 });
    const body = `Kamu dan ${npcCall} sepakat (${dealDef.title}) untuk saling bantu dan menjaga kabar.`;
    addLog(state, `Aku membuat kesepakatan saling bantu dengan ${npcCall}. Hubungan kami makin solid.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Kesepakatan Solid', body, { ribbonTone: 'mint', ico: 'rel' }) };
  }

  if (actionType === 'recruit') {
    const businesses = state.career?.businesses || [];
    const targetBiz = businesses.find((b) => !(b.helpers || []).some((h) => h.id === npc.id) && (b.helpers?.length || 0) < 3);

    if (targetBiz) {
      if (npc.closeness < 55 || (npc.trust ?? 50) < 50) {
        const body = `"Aku belum yakin bisa ikut bantu usahamu sekarang." ${npcCall} menolak tawaran bergabung ke ${targetBiz.name}.`;
        addLog(state, `Aku mengajak ${npcCall} ikut membantu ${targetBiz.name}, tetapi ia menolak.`, { tone: 'warn' });
        return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Rekrut Ditolak', body, { ribbonTone: 'red', ico: 'shop' }) };
      }
      if (!Array.isArray(targetBiz.helpers)) targetBiz.helpers = [];
      targetBiz.helpers.push({ id: npc.id, name: npc.name, role: npc.role });
      targetBiz.staff = (targetBiz.staff || 1) + 1;
      npc.closeness = clamp(npc.closeness + 8);
      npc.respect = clamp((npc.respect ?? 60) + 6);
      applyStatDelta(state, { kebahagiaan: 6 });
      const body = `"Siap, ayo kita besarkan bareng!" ${npcCall} resmi ikut membantu ${targetBiz.name} (+10% proyeksi laba usaha tahunan).`;
      addLog(state, `Aku merekrut ${npcCall} ikut membantu usaha ${targetBiz.name}. Omzet tahunan ikut terdorong +10%!`, { tone: 'good', originSummary: 'Rekrut relasi akrab ke usaha UMKM' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Bergabung ke Usaha!', body, { ribbonTone: 'mint', ico: 'shop' }) };
    }

    // Jika belum punya UMKM -> ajak kerja sama bazar/jualan komunitas/proyek bareng!
    if (npc.closeness < 45) {
      const body = `"Lain kali aja ya, aku masih sibuk." ${npcCall} belum mau diajak kerja sama bazar/proyek bareng.`;
      addLog(state, `Aku mengajak ${npcCall} patungan proyek/bazar kecil bersama, tetapi ia menolak.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Ajakan Ditolak', body, { ribbonTone: 'amber', ico: 'briefcase' }) };
    }
    const earn = eraCost(state.char.age < 18 ? 220000 : 520000, year);
    addIncome(state, 'Gaji', `Hasil bazar / proyek bareng ${npcCall}`, earn);
    npc.closeness = clamp(npc.closeness + 7);
    npc.trust = clamp((npc.trust ?? 60) + 5);
    applyStatDelta(state, { disiplin: 3, kebahagiaan: 5, stres: 3 });
    addHabitSignal(state, 'mandiri', 1);
    const body = `Kerja sama jualan bazar & proyek kecil bareng ${npcCall} berjalan laris! Bagian keuntunganmu: ${rp(earn)}.`;
    addLog(state, `Aku mengajak ${npcCall} kerja sama bazar/proyek kecil dan meraih bagi hasil ${rp(earn)}.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Kerja Sama Laris!', body, { ribbonTone: 'mint', ico: 'briefcase' }) };
  }

  if (actionType === 'reconcile_kk') {
    npc.reconcileScore = (npc.reconcileScore || 0) + 25 + Math.round((npc.openMinded ?? 50) * 0.25);
    if (npc.reconcileScore >= 75) {
      state.char.kkStatus = 'tercatat';
      npc.closeness = clamp(npc.closeness + 25);
      applyStatDelta(state, { repKeluarga: 18, kebahagiaan: 14, stres: -10 });
      const body = `"Sudahlah, yang lalu biar berlalu. Pulanglah nak." Hati ${npcCall} luluh dan status KK-mu kembali pulih!`;
      addLog(state, `Hati ${npcCall} akhirnya luluh dan status KK-ku kembali pulih!`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Rekonsiliasi Berhasil!', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    const body = `${npcCall} mendengarkan permintaan maafmu dengan tenang. "Beri aku waktu dulu ya, tapi aku hargai itikad baikmu."`;
    addLog(state, `Aku menemui ${npcCall} untuk meminta maaf. Sikapnya mulai sedikit melunak.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Mulai Melunak', body, { ribbonTone: 'amber', ico: 'chat' }) };
  }

  if (actionType === 'ask_out') {
    const isTeen = (state.char.age || 0) < 18;
    const isCoworker = Boolean(state.career?.coworkers?.some((x) => x.id === npc.id));
    if (state.npcs.some((n) => n.group === 'partner' && n.alive)) {
      const body = 'Kamu sudah memiliki pasangan aktif saat ini.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Sudah Punya Pasangan', body, { ribbonTone: 'amber', ico: 'warn' }) };
    }
    if (isCoworker && (npc.professionalism ?? 50) >= 75 && (npc.closeness ?? 0) < 65 && !payload.forceAccept) {
      state.career.spKantor = Math.min(3, (state.career.spKantor || 0) + 1);
      applyStatDelta(state, { repSekolah: -12, stres: 10 });
      const body = `${npc.name} merasa tidak nyaman dan melaporkan ajakanmu ke HRD (SP ${state.career.spKantor}/3)!`;
      addLog(state, `Rayuanku ditolak mentah-mentah oleh ${npc.name} dan dilaporkan ke HRD (SP ${state.career.spKantor}/3)!`, { tone: 'bad' });
      return { ok: false, reportedHrd: true, msg: body, resultCard: npcCard(state, npc, `Dilaporkan HRD (SP ${state.career.spKantor})!`, body, { ribbonTone: 'red', ico: 'warn' }) };
    }
    const fame = Number(state.char?.hidden?.ketenaran || 0);
    const fameBonus = fame >= 85 ? 0.24 : fame >= 65 ? 0.18 : fame >= 45 ? 0.12 : 0;
    const fameMinDrop = fame >= 65 ? 8 : fame >= 45 ? 5 : 0;
    const minReq = Math.max(30, (isCoworker ? 55 : 45) - fameMinDrop);
    const acceptChance = clamp(((isCoworker ? 0.68 : 0.72) + fameBonus) * 100, 10, 95) / 100;
    if ((npc.closeness ?? 0) >= minReq && (payload.forceAccept || rng.chance(acceptChance))) {
      if (!state.npcs.some((n) => n.id === npc.id)) state.npcs.push(npc);
      npc.group = 'partner';
      npc.inRelasi = true;
      npc.isBestFriend = false;
      npc.role = isTeen ? 'Pacar Sekolah' : 'Pacar';
      npc.cityId = npc.cityId || state.char.cityId;
      npc.country = npc.country || (isCharacterAbroad(state) && isSameLocationWithNpc(state, npc) ? state.char.country : 'Indonesia');
      npc.abroadCity = npc.country !== 'Indonesia' ? (state.char.abroadCity || npc.country) : null;
      ensurePartnerNpcFields(state, npc);
      npc.religion = npc.religion || state.char.religion;
      npc.closeness = clamp((npc.closeness ?? 50) + 15);
      reconcileSharedNpcs(state);
      applyStatDelta(state, { kebahagiaan: 12 });
      const fameNote = fameBonus > 0 ? ` Popularitasmu (${fame}) membuat ${npc.name} makin terkesan!` : '';
      const body = (isTeen
        ? `"Aku juga nyaman banget ngobrol dan belajar bareng kamu. Ayo kita jadi pacar sekolah!" ${npc.name} tersenyum malu menerima ajakanmu.`
        : isCoworker
          ? `"Sebenarnya aku juga suka kerja bareng kamu. Ayo kita coba jalani bersama!" ${npc.name} menerima ajakan cinlokmu!`
          : `"Sebenarnya aku juga sudah lama punya perasaan yang sama. Ayo kita jalani bersama." ${npc.name} menerima ajakanmu!`) + fameNote;
      addLog(
        state,
        (isTeen
          ? `Aku dan ${npc.name} resmi jadi pacar sekolah! Serunya ngobrol santai, belajar bareng, dan nonton bioskop bersama.`
          : isCoworker
            ? `Cinta lokasi (Cinlok)! Aku dan ${npc.name} resmi berpacaran dan masuk ke Tab Relasi.`
            : `Aku mengungkapkan perasaanku kepada ${npc.name} dan dia menerimaku! Kami resmi berpacaran.`) + fameNote,
        { tone: 'good' }
      );
      return {
        ok: true,
        accepted: true,
        fameBonusApplied: fameBonus > 0,
        acceptChancePct: Math.round(acceptChance * 100),
        msg: body,
        resultCard: npcCard(state, npc, isTeen ? 'Jadi Pacar Sekolah!' : (isCoworker ? 'Cinlok Berhasil!' : 'Diterima!'), body, { ribbonTone: 'mint', ico: 'rel' })
      };
    }
    npc.closeness = clamp((npc.closeness ?? 50) - 10);
    applyStatDelta(state, { kebahagiaan: -6 });
    const body = isTeen
      ? `"Hehe maaf ya, kita tetap berteman sekelas dan nongkrong bareng dulu aja." ${npc.name} menolak dengan halus.`
      : isCoworker
        ? `"Maaf ya, aku lebih nyaman menjaga hubungan sebatas rekan kerja profesional." ${npc.name} menolak halus ajakanmu.`
        : `"Maaf ya, aku lebih nyaman kita berteman saja dulu." ${npc.name} menolak ajakan pacaranmu dengan halus.`;
    addLog(state, `Aku menyatakan perasaan ke ${npc.name}, tetapi dia ingin tetap berteman saja.`, { tone: 'warn' });
    return {
      ok: false,
      accepted: false,
      fameBonusApplied: fameBonus > 0,
      acceptChancePct: Math.round(acceptChance * 100),
      msg: body,
      resultCard: npcCard(state, npc, `${npc.name} Menolak`, body, { ribbonTone: 'red', ico: 'rel' })
    };
  }

  if (actionType === 'minta_restu') {
    const res = evaluateRestu(state, npc);
    if (res.approved) {
      npc.restu = 'disetujui';
      applyStatDelta(state, { kebahagiaan: 10, repKeluarga: 6 });
      const body = `${res.reason} ${npc.name} tersenyum lega setelah bertemu keluargamu.`;
      addLog(state, `Aku mengenalkan ${npc.name} ke orang tuaku. ${res.reason}`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Restu Diberikan!', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    npc.restu = 'ditolak';
    applyStatDelta(state, { stres: 10, kebahagiaan: -8 });
    const body = `${res.reason} ${npc.name} tampak terpukul namun berusaha tetap tegar.`;
    addLog(state, `Aku mengenalkan ${npc.name} ke rumah, namun ${res.reason.toLowerCase()}`, { tone: 'warn' });
    return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Restu Belum Diberikan', body, { ribbonTone: 'red', ico: 'warn' }) };
  }

  if (actionType === 'make_love') {
    if (!isSameLocationWithNpc(state, npc)) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_make_love`];
      const loc = getPartnerLocationStatus(state, npc);
      const body = `Tidak bisa berhubungan intim karena kamu dan ${npc.name} sedang berbeda lokasi (${loc.npcLocLabel} vs ${loc.playerLocLabel}). Beli tiket Reunion atau boyong pasangan terlebih dahulu!`;
      return { ok: false, blockedByLdr: true, msg: body, resultCard: npcCard(state, npc, loc.label, body, { ribbonTone: 'amber', ico: 'map' }) };
    }
    const isMarried = npc.role === 'Suami' || npc.role === 'Istri';
    if (!isMarried && ((npc.religiosity ?? 50) >= 62 || npc.closeness < 60) && rng.chance(0.7)) {
      npc.trust = clamp((npc.trust ?? 60) + 2);
      const body = `"Maaf, aku tidak mau berhubungan sebelum kita menikah sah. Tolong hargai prinsipku." ${npc.name} menolak ajakanmu.`;
      addLog(state, `${npc.name} menolak berhubungan intim sebelum menikah sah.`, { tone: 'warn' });
      return {
        ok: false,
        msg: body,
        resultCard: npcCard(state, npc, `${npc.name} Menolak`, body, { ribbonTone: 'red', ico: 'rel' })
      };
    }
    applyStatDelta(state, { kebahagiaan: 8, keimanan: isMarried ? 0 : -4 });
    npc.closeness = clamp(npc.closeness + 6);
    const fert = evaluateBiologicalFertility(state, npc);
    const pregChance = fert.fertile ? ((state.char.birthControl ? 0.03 : 0.28) * fert.ageMult) : 0;
    if (rng.chance(pregChance) && !state.char.pregnant) {
      state.char.pregnant = true;
      state.char.pregnantPartnerId = npc.id;
      state.char.pregnantOutOfWedlock = !isMarried;
      let suspMsg = '';
      if (!isMarried) {
        const susp = triggerParentPregnancySuspicion(state, { year, otherParentName: npc.name });
        if (susp.suspected) suspMsg = ' Orang tuamu tampak mulai curiga dengan perubahan sikapmu.';
      }
      const body = isMarried
        ? `${npc.name} menyambutmu dengan penuh kasih. Beberapa minggu kemudian, kabar bahagia datang: kalian menantikan buah hati!`
        : `${npc.name} menerima ajakanmu. Namun beberapa minggu kemudian, hasil tes menunjukkan kehamilan di luar pernikahan!${suspMsg}`;
      addLog(state, isMarried
        ? 'Kabar bahagia! Pasanganku sedang mengandung buah hati kami.'
        : `Hasil tes kehamilan menunjukkan positif di luar ikatan pernikahan!${suspMsg}`,
        { tone: isMarried ? 'good' : 'twist' });
      if (!isMarried && state.edu.statusAktif === 'aktif_sekolah') {
        state.edu.poinBK = clamp(state.edu.poinBK + 65, 0, 100);
      }
      return { ok: true, msg: body, resultCard: npcCard(state, npc, isMarried ? 'Kabar Bahagia!' : 'Hamil di Luar Nikah!', body, { ribbonTone: isMarried ? 'mint' : 'amber', ico: 'rel' }) };
    }
    const body = `${npc.name} menyambutmu dengan hangat. Kalian melewatkan malam yang intim dan penuh kedekatan.`;
    addLog(state, `Aku dan ${npc.name} melewatkan malam yang intim bersama.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Momen Hangat', body, { ribbonTone: 'mint', ico: 'rel' }) };
  }

  if (actionType === 'propose') {
    const ringCost = eraCost(3500000, year);
    const spRing = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Gaya Hidup', `Cincin lamaran untuk ${npc.name}`, ringCost, { mandatory: false, paymentMethod: payload.paymentMethod || null });
    if (!spRing.ok) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_propose`];
      return { ok: false, msg: spRing.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', spRing.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    if (npc.closeness >= 60) {
      npc.role = 'Tunangan';
      applyStatDelta(state, { kebahagiaan: 14 });
      const body = `"Iya, aku mau!" Dengan mata berkaca-kaca, ${npc.name} menerima cincin lamaranmu (${rp(ringCost)}).`;
      addLog(state, `Aku melamar ${npc.name} dengan cincin (${rp(ringCost)}) dan dia berkata "Ya"!`, { tone: 'good' });
      return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Lamaran Diterima!', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    applyStatDelta(state, { kebahagiaan: -10 });
    if (!Array.isArray(state.finance.possessions)) state.finance.possessions = [];
    state.finance.possessions.push({
      id: makeUniqueId('pos_ring'),
      itemId: 'jwl_cincin_lamaran',
      name: 'Cincin Lamaran',
      category: 'perhiasan',
      ico: 'diamond',
      value: ringCost,
      condition: 100,
      prestige: 10,
      isFake: false,
      inMuseum: false,
      desc: 'Cincin lamaran yang disimpan kembali setelah lamaran ditolak.'
    });
    const body = `"Maaf, aku rasa kita masih butuh waktu lebih lama sebelum menikah." ${npc.name} menolak lamaranmu. Cincin lamaran (${rp(ringCost)}) disimpan kembali ke daftar asetmu.`;
    addLog(state, `Aku melamar ${npc.name}, tetapi dia merasa belum siap. Cincin lamaran kusimpan kembali di aset pribadi.`, { tone: 'warn' });
    return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Lamaran Ditolak', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  if (actionType === 'wedding' || actionType === 'elope') {
    const isElope = actionType === 'elope';
    if (state.char.country === 'Indonesia' && npc.gender === state.char.gender) {
      const body = 'Pernikahan sesama jenis tidak tersedia secara hukum di Indonesia (terbuka jika beremigrasi).';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Tidak Tersedia', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
    const cost = isElope ? eraCost(2500000, year) : eraCost(28000000, year);
    const spWed = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Gaya Hidup', isElope ? `Biaya nikah siri dengan ${npc.name}` : `Biaya pernikahan dengan ${npc.name}`, cost, { mandatory: false, paymentMethod: payload.paymentMethod || null });
    if (!spWed.ok) {
      if (state.quotas?.npcActionMap) delete state.quotas.npcActionMap[`${npc.id}:r_${actionType}`];
      return { ok: false, msg: spWed.msg, resultCard: npcCard(state, npc, 'Kas Tidak Cukup', spWed.msg, { ribbonTone: 'red', ico: 'warn' }) };
    }
    npc.role = npc.gender === 'L' ? 'Suami' : 'Istri';
    npc.inHousehold = isSameLocationWithNpc(state, npc);
    ensurePartnerNpcFields(state, npc);
    state.char.kkStatus = 'mandiri';
    let housingNote = '';
    if (state.char.livingWithParents) {
      const ownsHouse = (state.finance?.properties || []).some((p) => p && !p.isLand);
      const hasStableIncome = Boolean(
        state.career?.jobId
        || (state.career?.salary || 0) > 0
        || (state.career?.businesses || []).some((b) => b && !b.closed && b.status !== 'bangkrut')
      );
      if (ownsHouse || hasStableIncome) {
        state.char.livingWithParents = false;
        state.char.livingChoicePrompted = true;
        housingNote = ownsHouse
          ? ' Kami langsung pindah menempati rumah sendiri.'
          : ' Karena sudah berpenghasilan tetap, kami memutuskan pindah mandiri dari rumah orang tua.';
      } else {
        housingNote = ' Sambil menabung rumah sendiri, kami ikut patungan belanja rumah tangga di rumah orang tua.';
      }
    }
    if (isElope) {
      applyStatDelta(state, { repKeluarga: -18, kebahagiaan: 10 });
      addLog(state, `Aku dan ${npc.name} menikah secara sederhana tanpa resepsi besar. Keluargaku murka mendengar kabar ini.${housingNote}`, { tone: 'twist' });
    } else {
      applyStatDelta(state, { kebahagiaan: 18, repKeluarga: 10, repKampung: 8 });
      addLog(state, `Akad dan resepsi pernikahanku dengan ${npc.name} berlangsung khidmat! Kami resmi membangun Kartu Keluarga mandiri.${housingNote}`, { tone: 'good' });
    }
    if (!state.npcs.some((n) => n.group === 'in_laws')) {
      state.npcs.push(createNpc(rng, {
        role: 'Ibu Mertua', group: 'in_laws', gender: 'P', age: npc.age + 25,
        birthYear: year - (npc.age + 25), cityId: npc.cityId, religion: npc.religion, closeness: isElope ? 25 : 62
      }));
      if (rng.chance(0.82)) {
        state.npcs.push(createNpc(rng, {
          role: 'Bapak Mertua', group: 'in_laws', gender: 'L', age: npc.age + 28,
          birthYear: year - (npc.age + 28), cityId: npc.cityId, religion: npc.religion, closeness: isElope ? 22 : 58
        }));
      }
    }
    const body = isElope
      ? `Kamu dan ${npc.name} resmi menikah sederhana, meski keluarga sempat keberatan.${housingNote}`
      : `Selamat! Kamu dan ${npc.name} resmi menjadi pasangan suami istri yang sah.${housingNote}`;
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Resmi Menikah!', body, { ribbonTone: 'mint', ico: 'rel' }) };
  }

  if (actionType === 'break_up' || actionType === 'divorce') {
    const wasMarried = npc.role === 'Suami' || npc.role === 'Istri';
    npc.group = 'exes';
    npc.exKind = wasMarried ? 'mantan_pasangan' : 'mantan_pacar';
    npc.role = wasMarried ? 'Mantan Pasangan' : 'Mantan Pacar';
    npc.inHousehold = false;
    npc.financeShared = false;
    let body = '';
    if (wasMarried) {
      const split = splitDivorceAssets(state, npc.name, { ratio: 0.35 });
      const cs = setupChildSupportOnDivorce(state, npc);
      const csNote = cs.active ? ` Kewajiban nafkah untuk ${cs.count} anak aktif hingga dewasa.` : '';
      body = `"Kalau memang ini jalan terbaik, biarlah kita berpisah." Pernikahan berakhir dan pembagian harta memotong ${rp(split)}.${csNote}`;
      addLog(state, `Pernikahanku dengan ${npc.name} resmi berakhir. Pembagian harta memotong ${rp(split)}.${csNote}`, { tone: 'bad' });
    } else {
      body = `${npc.name} terdiam sejenak lalu mengangguk pelan. Hubungan pacaran kalian resmi berakhir.`;
      addLog(state, `Aku dan ${npc.name} memutuskan mengakhiri hubungan pacaran kami.`, { tone: 'warn' });
    }
    applyStatDelta(state, { kebahagiaan: -10, stres: 8 });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, wasMarried ? 'Resmi Bercerai' : 'Hubungan Berakhir', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  if (actionType === 'best_friend') {
    if (npc.isBestFriend) {
      return { ok: false, msg: `${npc.name} sudah menjadi sahabat karibmu.` };
    }
    if ((npc.closeness ?? 0) < 60) {
      const body = `"Kita memang berteman, tapi kayaknya belum sedekat itu deh (butuh kedekatan ≥ 60%)." ${npc.name} belum siap menjadi sahabat karib.`;
      return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npc.name} Belum Siap`, body, { ribbonTone: 'amber', ico: 'people' }) };
    }
    const currentBfs = (state.npcs || []).filter((n) => n.alive && n.isBestFriend && n.id !== npc.id);
    if (currentBfs.length >= 2) {
      const names = currentBfs.map((b) => b.name).join(' dan ');
      const body = `Kamu sudah punya maksimal 2 Sahabat (${names}). Turunkan salah satu menjadi Teman Biasa terlebih dahulu jika ingin mengganti.`;
      return { ok: false, maxReached: true, msg: body, resultCard: npcCard(state, npc, 'Maksimal 2 Sahabat', body, { ribbonTone: 'amber', ico: 'people' }) };
    }
    if (!state.npcs.some((n) => n.id === npc.id)) {
      npc.group = 'friends';
      npc.inRelasi = true;
      state.npcs.push(npc);
      reconcileSharedNpcs(state);
    }
    npc.isBestFriend = true;
    npc.role = 'Sahabat';
    npc.closeness = clamp(npc.closeness + 10);
    const body = `"Siap, sahabat sejati sampai tua!" ${npc.name} menyambut gembira ajakanmu.`;
    addLog(state, `Aku dan ${npc.name} sekarang resmi menjadi sahabat karib! (${currentBfs.length + 1}/2)`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Sahabat Karib!', body, { ribbonTone: 'mint', ico: 'people' }) };
  }

  if (actionType === 'demote_best_friend') {
    if (!npc.isBestFriend) {
      return { ok: false, msg: `${npc.name} bukan Sahabat saat ini.` };
    }
    npc.isBestFriend = false;
    npc.role = 'Teman';
    if (npc.classRole === 'Sahabat & Sebangku') npc.classRole = 'Teman Sebangku';
    npc.closeness = clamp((npc.closeness ?? 50) - 12);
    const body = `${npc.name} tampak sedikit kecewa, tetapi menerima keputusanmu untuk kembali menjadi teman biasa.`;
    addLog(state, `Aku menurunkan status ${npc.name} dari Sahabat menjadi Teman biasa.`, { tone: 'warn' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Kembali Jadi Teman Biasa', body, { ribbonTone: 'amber', ico: 'people' }) };
  }

  if (actionType === 'unfriend') {
    if (npc.isEnemy) return { ok: false, msg: 'Musuh tidak bisa dihapus lewat Putus Pertemanan.', resultCard: npcCard(state, npc, 'Tidak Bisa', 'Musuh tidak bisa dihapus lewat Putus Pertemanan.', { ribbonTone: 'amber', ico: 'warn' }) };
    state.npcs = state.npcs.filter((n) => n.id !== npc.id);
    const body = `${npc.name} tampak terkejut namun tidak menahanmu. Pertemanan kalian berakhir.`;
    addLog(state, `Aku memutus pertemanan dengan ${npc.name}.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Pertemanan Berakhir', body, { ribbonTone: 'red', ico: 'people' }) };
  }

  // Hewan peliharaan (4 aksi utama AKT-3 + aksi klasik dengan kuota tahunan)
  if (!state.quotas.pet) state.quotas.pet = {};
  if (actionType === 'pet_feed_pet') {
    const qKey = `${npc.id}:feed`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 2) {
      const msg = `${npc.name} sudah kenyang dan puas dielus tahun ini (2/2).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Sudah Kenyang', msg, { ribbonTone: 'amber', ico: 'pet' }) };
    }
    bumpQuota(state.quotas.pet, qKey);
    npc.closeness = clamp((npc.closeness ?? 60) + 10);
    applyStatDelta(state, { kebahagiaan: 7, stres: -6 });
    const species = String(npc.petSpecies || npc.role || 'hewan peliharaan').toLowerCase();
    const cuteLine = species.includes('burung')
      ? `${npc.name} berkicau merdu sambil menyantap pakan favoritnya dari tanganmu!`
      : `${npc.name} langsung mendengkur manja sambil menyantap makanan dan menikmati elusanmu!`;
    addLog(state, `Aku memberi makan dan mengelus ${npc.name}. ${cuteLine}`, { tone: 'good' });
    return { ok: true, msg: cuteLine, resultCard: npcCard(state, npc, `${npc.name} Makin Manja!`, cuteLine, { ribbonTone: 'mint', ico: 'pet' }) };
  }
  if (actionType === 'pet_walk_play') {
    const qKey = `${npc.id}:walk`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 2) {
      const msg = `${npc.name} sudah cukup lelah bermain tahun ini (2/2).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Butuh Istirahat', msg, { ribbonTone: 'amber', ico: 'pet' }) };
    }
    bumpQuota(state.quotas.pet, qKey);
    markActivityDone(state, 'leisure');
    npc.closeness = clamp((npc.closeness ?? 60) + 9);
    applyStatDelta(state, { kesehatan: 6, kebahagiaan: 6, stres: -5 });
    const body = `Kamu mengajak ${npc.name} jalan santai dan main bersama di taman sekitar rumah. Badanmu ikut bugar dan ${npc.name} tampak super ceria!`;
    addLog(state, `Aku mengajak ${npc.name} jalan-jalan dan bermain sore (+Kesehatan, +Kedekatan).`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `Main Seru Bareng ${npc.name}!`, body, { ribbonTone: 'mint', ico: 'pet' }) };
  }
  if (actionType === 'pet_contest') {
    const qKey = `${npc.id}:contest`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 1) {
      const msg = `${npc.name} sudah mengikuti kontes hewan tahun ini (1/1).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Kuota Kontes Habis', msg, { ribbonTone: 'amber', ico: 'pet' }) };
    }
    if (npc.illness) {
      const msg = `${npc.name} sedang sakit (${npc.illness}) — bawa ke Dokter Hewan dulu sebelum ikut kontes!`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Belum Fit untuk Kontes', msg, { ribbonTone: 'amber', ico: 'med' }) };
    }
    const fee = eraCost(150_000, year);
    const sp = spendLiquidMoney(state, 'Hiburan', `Biaya daftar Kontes Hewan (${npc.name})`, fee, { mandatory: false });
    if (!sp?.ok) {
      return {
        ok: false,
        msg: sp?.msg || `Dana tunai/bank tidak cukup untuk biaya daftar kontes (${rp(fee)}).`,
        resultCard: npcCard(state, npc, 'Dana Tidak Cukup', sp?.msg || `Butuh ${rp(fee)} untuk daftar kontes.`, { ribbonTone: 'red', ico: 'warn' })
      };
    }
    bumpQuota(state.quotas.pet, qKey);
    const winProb = clamp(0.32 + ((npc.closeness ?? 60) / 100) * 0.40, 0.30, 0.76);
    const won = payload.forceWin === true ? true : (payload.forceLose === true ? false : rng.chance(winProb));
    if (won) {
      const prize = eraCost(rng.int(900_000, 2_200_000), year);
      addIncome(state, 'Lainnya', `Hadiah Juara Kontes Hewan (${npc.name})`, prize);
      npc.closeness = clamp((npc.closeness ?? 60) + 10);
      applyStatDelta(state, { kebahagiaan: 12, repKampung: 5, stres: -6 });
      if (!Array.isArray(npc.memories)) npc.memories = [];
      npc.memories.unshift(`Juara Kontes Hewan Peliharaan (${year})`);
      const body = `Luar biasa! ${npc.name} mencuri perhatian juri dan meraih juara Kontes Hewan! Kamu membawa pulang piala dan hadiah ${rp(prize)}!`;
      addLog(state, `${npc.name} menjuarai Kontes Hewan Peliharaan dan memenangkan hadiah ${rp(prize)}!`, { tone: 'good' });
      return { ok: true, won: true, prize, msg: body, resultCard: npcCard(state, npc, `${npc.name} Juara Kontes!`, body, { ribbonTone: 'mint', ico: 'pet' }) };
    }
    npc.closeness = clamp((npc.closeness ?? 60) + 4);
    applyStatDelta(state, { kebahagiaan: 4, stres: -2 });
    const body = `${npc.name} tampil menggemaskan di panggung kontes! Meski belum naik podium tahun ini, kalian tetap pulang dengan hati senang.`;
    addLog(state, `Aku mengikutkan ${npc.name} ke Kontes Hewan Peliharaan — belum juara, tapi pengalamannya seru!`);
    return { ok: true, won: false, prize: 0, msg: body, resultCard: npcCard(state, npc, `Pengalaman Seru ${npc.name}`, body, { ribbonTone: 'mint', ico: 'pet' }) };
  }
  if (actionType === 'pet_treat') {
    const qKey = `${npc.id}:treat`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 2) {
      const msg = `${npc.name} sudah terlalu sering diberi camilan tahun ini (2/2).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Kuota Tahunan Habis', msg, { ribbonTone: 'amber', ico: 'pet' }) };
    }
    bumpQuota(state.quotas.pet, qKey);
    npc.closeness = clamp(npc.closeness + 9);
    applyStatDelta(state, { kebahagiaan: 5, stres: -4 });
    const body = `${npc.name} langsung melahap camilan kesukaannya dengan sangat gembira!`;
    addLog(state, `Aku memberi camilan kesukaan untuk ${npc.name}.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npc.name} Senang!`, body, { ribbonTone: 'mint', ico: 'pet' }) };
  }
  if (actionType === 'pet_bathe') {
    const qKey = `${npc.id}:bathe`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 2) {
      const msg = `${npc.name} sudah cukup dimandikan tahun ini (2/2).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Kuota Tahunan Habis', msg, { ribbonTone: 'amber', ico: 'pet' }) };
    }
    bumpQuota(state.quotas.pet, qKey);
    if (npc.closeness < 35 && rng.chance(0.5)) {
      applyStatDelta(state, { kesehatan: -3 });
      const body = `${npc.name} meronta panik saat terkena air dan sempat mencakarmu!`;
      addLog(state, `${npc.name} meronta saat dimandikan dan sempat mencakarku.`, { tone: 'warn' });
      return { ok: false, msg: body, resultCard: npcCard(state, npc, `${npc.name} Meronta!`, body, { ribbonTone: 'red', ico: 'pet' }) };
    }
    npc.closeness = clamp(npc.closeness + 7);
    const body = `${npc.name} kini bersih, wangi, dan tampak nyaman di dekatmu.`;
    addLog(state, `Aku memandikan ${npc.name} sampai bersih dan wangi.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npc.name} Bersih!`, body, { ribbonTone: 'mint', ico: 'pet' }) };
  }
  if (actionType === 'pet_vet') {
    const qKey = `${npc.id}:vet`;
    if (getQuotaCount(state.quotas.pet, qKey) >= 2) {
      const msg = `Pemeriksaan dokter hewan ${npc.name} sudah maksimal tahun ini (2/2).`;
      return { ok: false, msg, resultCard: npcCard(state, npc, 'Kuota Tahunan Habis', msg, { ribbonTone: 'amber', ico: 'med' }) };
    }
    const cost = eraCost(250000, year);
    let payLabel = '';
    if (payload.mode === 'parent') {
      const payVet = processPayment(state, cost, 'parent', payload.selfAmount || 0, `Dokter hewan untuk ${npc.name}`);
      if (!payVet.ok) {
        return {
          ...payVet,
          resultCard: npcCard(state, npc, 'Belum Bisa ke Dokter Hewan', payVet.msg || 'Pendanaan belum tersedia.', { ribbonTone: 'red', ico: 'warn' })
        };
      }
      payLabel = payVet.label;
    } else {
      const spVet = spendLiquidMoney(state, 'Kesehatan', `Dokter hewan untuk ${npc.name}`, cost, { mandatory: false });
      if (!spVet?.ok) {
        return {
          ok: false,
          msg: spVet?.msg || `Dana tunai/bank tidak cukup untuk biaya dokter hewan (${rp(cost)}).`,
          resultCard: npcCard(state, npc, 'Belum Bisa ke Dokter Hewan', spVet?.msg || `Butuh ${rp(cost)} untuk dokter hewan.`, { ribbonTone: 'red', ico: 'warn' })
        };
      }
      payLabel = rp(cost);
    }
    bumpQuota(state.quotas.pet, qKey);
    const wasSick = Boolean(npc.illness);
    npc.illness = null;
    npc.closeness = clamp(npc.closeness + 8);
    applyStatDelta(state, { kebahagiaan: wasSick ? 7 : 3, stres: wasSick ? -6 : -2 });
    const body = wasSick
      ? `Dokter hewan merawat ${npc.name} (${payLabel}) hingga sembuh total dan kembali lincah!`
      : `Dokter hewan memeriksa ${npc.name} (${payLabel}) dan menyatakan kondisinya sehat dan bugar.`;
    addLog(state, `Aku membawa ${npc.name} ke dokter hewan (${payLabel}) hingga kondisinya kembali bugar.`, { tone: 'good' });
    return { ok: true, cured: wasSick, cost, msg: body, resultCard: npcCard(state, npc, wasSick ? `${npc.name} Sembuh!` : 'Pemeriksaan Selesai', body, { ribbonTone: 'mint', ico: 'med' }) };
  }
  if (actionType === 'pet_release') {
    let body = `Kamu melepaskan ${npc.name} dan berharap ia menemukan rumah baru.`;
    if (npc.isFamilyPet) {
      getParents(state).forEach((p) => { p.closeness = clamp(p.closeness - 18); });
      body = `Kamu melepas ${npc.name} yang merupakan peliharaan keluarga. Orang tuamu sangat marah!`;
      addLog(state, body, { tone: 'bad' });
    } else {
      addLog(state, `Aku melepas ${npc.name}.`);
    }
    state.npcs = state.npcs.filter((n) => n.id !== npc.id);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, `${npc.name} Dilepaskan`, body, { ribbonTone: npc.isFamilyPet ? 'red' : 'amber', ico: 'pet' }) };
  }

  // ===== INTERAKSI KHUSUS MANTAN & FLING (ala BitLife) =====
  if (actionType === 'ex_reconnect') {
    const delta = rng.int(4, 9);
    npc.closeness = clamp((npc.closeness ?? 40) + delta);
    npc.mood = 'senang';
    const body = `${npc.name} membalas sapaanmu dengan ramah. Kalian bertukar kabar singkat tanpa membuka luka lama.`;
    addLog(state, `Aku menyapa mantan/fling-ku ${npc.name} dan hubungan terasa sedikit lebih cair.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Sapaan Dibalas', body, { ribbonTone: 'mint', ico: 'chat' }) };
  }

  if (actionType === 'ex_reconcile') {
    if (getPartner(state)) {
      const body = 'Kamu masih memiliki pasangan aktif. Putus terlebih dahulu jika ingin balikan.';
      return { ok: false, msg: body, resultCard: npcCard(state, npc, 'Masih Berpasangan', body, { ribbonTone: 'amber', ico: 'lock' }) };
    }
    const chance = clamp(25 + (npc.closeness ?? 35) * 0.7, 15, 88) / 100;
    if (rng.chance(chance) || payload.forceAccept === true) {
      npc.group = 'partner';
      npc.role = (state.char.age || 0) < 18 ? 'Pacar Sekolah' : 'Pacar';
      npc.exKind = null;
      npc.closeness = clamp((npc.closeness ?? 50) + 12);
      applyStatDelta(state, { kebahagiaan: 10 });
      const body = `"Oke, kita coba mulai dari awal lagi ya." ${npc.name} menerima ajakan balikanmu!`;
      addLog(state, `Aku dan ${npc.name} resmi balikan sebagai pasangan!`, { tone: 'good' });
      return { ok: true, reconciled: true, msg: body, resultCard: npcCard(state, npc, 'Resmi Balikan!', body, { ribbonTone: 'mint', ico: 'rel' }) };
    }
    npc.closeness = clamp((npc.closeness ?? 40) - 6);
    applyStatDelta(state, { kebahagiaan: -5 });
    const body = `"Maaf, kayaknya kita lebih baik tetap jadi masa lalu saja." ${npc.name} menolak ajakan balikan.`;
    addLog(state, `Ajakan balikanku ditolak oleh ${npc.name}.`, { tone: 'warn' });
    return { ok: false, reconciled: false, msg: body, resultCard: npcCard(state, npc, 'Ditolak Balikan', body, { ribbonTone: 'red', ico: 'rel' }) };
  }

  if (actionType === 'ex_argue') {
    npc.closeness = clamp((npc.closeness ?? 40) - 12);
    npc.mood = 'sensitif';
    npc.sentiment = { id: 'masih_kesal', label: 'Kesal', negative: true, yearsLeft: 2 };
    applyStatDelta(state, { stres: 8, kebahagiaan: -4 });
    const body = `Obrolan dengan ${npc.name} berubah panas saat membahas masalah masa lalu.`;
    addLog(state, `Aku bertengkar dengan ${npc.name} karena mengungkit masa lalu.`, { tone: 'warn' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Debat Panas', body, { ribbonTone: 'red', ico: 'bolt' }) };
  }

  if (actionType === 'ex_cut_contact') {
    npc.closeness = clamp((npc.closeness ?? 40) - 18);
    npc.blocked = true;
    const body = `Kamu memutuskan menjaga jarak dan membatasi komunikasi dengan ${npc.name}.`;
    addLog(state, `Aku memilih memutus kontak dengan ${npc.name}.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Jaga Jarak', body, { ribbonTone: 'amber', ico: 'lock' }) };
  }

  if (actionType === 'ex_child_support' || actionType === 'child_support') {
    const amt = eraCost(actionType === 'ex_child_support' ? 1500000 : 1200000, year);
    const sp = spendLiquidMoney(state, 'Keluarga', `Nafkah anak melalui ${npc.name}`, amt, { mandatory: false });
    if (!sp?.ok) return { ok: false, msg: sp?.msg || `Dana tunai/bank tidak cukup (${rp(amt)}).`, resultCard: npcCard(state, npc, 'Dana Tidak Cukup', sp?.msg || `Dana tunai/bank tidak cukup (${rp(amt)}).`, { ribbonTone: 'red', ico: 'warn' }) };
    npc.closeness = clamp((npc.closeness ?? 50) + 10);
    npc.supportGivenYear = year;
    if (npc.group === 'exes') {
      state.npcs
        .filter((c) => c.group === 'children' && c.otherParentId === npc.id)
        .forEach((c) => { c.closeness = clamp((c.closeness ?? 55) + 8); });
    }
    applyStatDelta(state, { integritas: 4, repKeluarga: 3 });
    const body = `Kamu mengirimkan nafkah anak sebesar ${rp(amt)}. ${npc.name} tampak menghargai tanggung jawabmu.`;
    addLog(state, `Aku mengirim nafkah anak sebesar ${rp(amt)} untuk ${npc.name}.`, { tone: 'good' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Nafkah Terkirim', body, { ribbonTone: 'mint', ico: 'cash' }) };
  }

  // ===== INTERAKSI KHUSUS ANAK LUAR NIKAH (ala BitLife) =====
  if (actionType === 'child_acknowledge') {
    if (!npc.isOutOfWedlock && npc.acknowledged !== false) {
      return { ok: false, msg: `${npc.name} sudah berstatus anak resmi.` };
    }
    const fee = eraCost(750000, year);
    const sp = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Lainnya', `Pengurusan akta & pengakuan resmi ${npc.name}`, fee, { mandatory: false });
    if (!sp.ok) return { ok: false, msg: sp.msg, resultCard: npcCard(state, npc, 'Dana Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    npc.isOutOfWedlock = false;
    npc.acknowledged = true;
    npc.birthStatus = 'resmi';
    npc.closeness = clamp((npc.closeness ?? 60) + 20);
    const activePartner = getPartner(state);
    let partnerNote = '';
    if (activePartner && activePartner.id !== npc.otherParentId) {
      activePartner.trust = clamp((activePartner.trust ?? 50) - 10);
      partnerNote = ` ${activePartner.name} sempat terkejut namun menghormati kejujuranmu.`;
    }
    applyStatDelta(state, { integritas: 10, kebahagiaan: 6, repKeluarga: 4 });
    const body = `Kamu resmi mengakui dan melegalkan status ${npc.name} (${rp(fee)}). Kini ia tercatat sebagai anak resmi.${partnerNote}`;
    addLog(state, `Aku resmi mengakui dan melegalkan status anakku, ${npc.name}.`, { tone: 'good' });
    return { ok: true, acknowledged: true, msg: body, resultCard: npcCard(state, npc, 'Status Anak Resmi!', body, { ribbonTone: 'mint', ico: 'shield' }) };
  }

  if (actionType === 'child_secret_visit') {
    npc.closeness = clamp((npc.closeness ?? 55) + rng.int(6, 11));
    applyStatDelta(state, { kebahagiaan: 4, stres: 3 });
    const body = `Kamu mengunjungi ${npc.name} secara diam-diam dan menghabiskan waktu singkat penuh kehangatan.`;
    addLog(state, `Aku diam-diam menjenguk ${npc.name} di luar pengetahuan banyak orang.`);
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Kunjungan Singkat', body, { ribbonTone: 'amber', ico: 'people' }) };
  }

  if (actionType === 'child_dna_test') {
    const fee = eraCost(1500000, year);
    const sp = (state.char.age >= 17 ? spendLiquidMoney : spendMoney)(state, 'Kesehatan', `Tes DNA untuk ${npc.name}`, fee, { mandatory: false });
    if (!sp.ok) return { ok: false, msg: sp.msg, resultCard: npcCard(state, npc, 'Dana Tidak Cukup', sp.msg, { ribbonTone: 'red', ico: 'warn' }) };
    npc.dnaVerified = true;
    npc.closeness = clamp((npc.closeness ?? 55) - 4);
    const body = `Hasil tes DNA (${rp(fee)}) memastikan 99,9% bahwa ${npc.name} adalah anak biologismu.`;
    addLog(state, `Aku melakukan tes DNA untuk ${npc.name}: 99,9% cocok biologis.`);
    return { ok: true, dnaMatch: true, msg: body, resultCard: npcCard(state, npc, 'Hasil DNA: 99,9% Cocok', body, { ribbonTone: 'cyan', ico: 'shield' }) };
  }

  if (actionType === 'child_distance') {
    npc.closeness = clamp((npc.closeness ?? 55) - 18);
    npc.sentiment = { id: 'terluka', label: 'Merasa Terabaikan', negative: true, yearsLeft: 3 };
    applyStatDelta(state, { integritas: -6, stres: 4 });
    const body = `Kamu memilih menjaga jarak dari ${npc.name}. Hubungan kalian semakin dingin.`;
    addLog(state, `Aku memilih menjauh dari kehidupan ${npc.name}.`, { tone: 'warn' });
    return { ok: true, msg: body, resultCard: npcCard(state, npc, 'Jaga Jarak', body, { ribbonTone: 'red', ico: 'warn' }) };
  }

  return { ok: false, msg: 'Aksi belum didukung.' };
}

export function spendTimeWithAll(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa berkumpul bersama selama menjalani masa tahanan.' };
  if (state.char.age < 12) return { ok: false, msg: 'Terbuka mulai usia 12 tahun.' };
  if (state.quotas.spendAll >= 1) return { ok: false, msg: 'Sudah digunakan tahun ini.' };
  state.quotas.spendAll = 1;
  let count = 0;
  state.npcs.forEach((n) => {
    if (n.alive && n.group !== 'late' && n.group !== 'exes' && !n.isEnemy && isSameLocationWithNpc(state, n)) {
      n.closeness = clamp(n.closeness + 6);
      markNpcContact(state, n);
      count++;
    }
  });
  applyStatDelta(state, { kebahagiaan: 7, stres: -5 });
  setStage(state, 'rumah_pagi', 'happy', 'Kumpul Bersama');
  const body = `Acara kumpul bersama ${count} kerabat dan teman terdekat berlangsung hangat penuh tawa.`;
  addLog(state, `Aku menyempatkan waktu berkumpul dan makan bersama ${count} orang terdekat di sekitarku.`, { tone: 'good' });
  return { ok: true, inline: true, count, msg: body, resultCard: { title: 'Kumpul Bersama!', ribbonTone: 'mint', ico: 'rel', body, barLabel: 'Kebahagiaan', barValue: state.char.stats.kebahagiaan } };
}

const CORE_FAMILY_GROUPS = new Set([
  'parents', 'step_parents', 'partner', 'children', 'step_children',
  'siblings', 'step_siblings', 'grandparents', 'in_laws'
]);

export function gatherAndGreetFamily(state) {
  if (isInPrison(state)) return { ok: false, msg: 'Tidak bisa berkumpul bersama keluarga selama di lapas.' };
  if (getQuotaCount(state.quotas?.act || {}, 'family_gather') >= 1) {
    return { ok: false, msg: 'Kumpul & Sapa Semua Keluarga sudah dilakukan tahun ini.' };
  }
  const family = (state.npcs || []).filter((n) => (
    n && n.alive && !n.abandoned && CORE_FAMILY_GROUPS.has(n.group)
  ));
  if (family.length === 0) {
    return { ok: false, msg: 'Belum ada anggota keluarga inti yang masih hidup untuk disapa.' };
  }
  if (!state.quotas) state.quotas = { act: {} };
  if (!state.quotas.act) state.quotas.act = {};
  bumpQuota(state.quotas.act, 'family_gather');

  let localCount = 0;
  let remoteCount = 0;
  for (const member of family) {
    const sameLoc = isSameLocationWithNpc(state, member);
    member.closeness = clamp((member.closeness ?? 50) + (sameLoc ? 7 : 5));
    member.trust = clamp((member.trust ?? 55) + 2);
    markNpcContact(state, member);
    if (sameLoc) localCount++;
    else remoteCount++;
  }

  applyStatDelta(state, { kebahagiaan: 6, stres: -4, repKeluarga: 4 });
  setStage(state, 'rumah_pagi', 'happy', 'Kumpul Keluarga');
  const remoteNote = remoteCount > 0 ? ` (${remoteCount} lewat telepon/video call)` : '';
  addLog(state, `Aku menyempatkan waktu untuk berkumpul dan menyapa ${family.length} anggota keluarga inti${remoteNote}. Suasana rumah terasa hangat dan akrab.`, { tone: 'good' });
  const msg = `Berhasil menyapa ${family.length} keluarga inti${remoteNote}!`;
  return {
    ok: true,
    inline: true,
    count: family.length,
    localCount,
    remoteCount,
    msg,
    resultCard: {
      title: `Kumpul Keluarga (${family.length} org)`,
      ribbonTone: 'mint',
      ico: 'rel',
      body: msg,
      barLabel: 'Kebahagiaan',
      barValue: state.char.stats.kebahagiaan
    }
  };
}

export function getNpcInteractionMenu(state, npc) {
  const age = state.char?.age || 0;
  const targetAge = Number(npc?.age ?? 0);
  const year = currentYear(state);
  ensureNpcSocialFields(state, npc);
  const isParent = npc.group === 'parents';
  const sameLoc = isSameLocationWithNpc(state, npc);
  const loc = !sameLoc ? getPartnerLocationStatus(state, npc) : null;
  const venueShort = 'Bioskop';
  const hasBiz = (state.career?.businesses || []).length > 0;
  const hasNegSentiment = Boolean(npc.sentiment && ['masih_kesal', 'canggung', 'terluka'].includes(npc.sentiment.id));
  const isPet = npc.group === 'pets' || Boolean(npc.petSpecies);
  const isUnackChild = npc.group === 'children' && Boolean(npc.isOutOfWedlock) && !npc.acknowledged;
  const unackItems = isUnackChild ? [
    { kind: 'r', act: 'child_acknowledge', label: 'Akui & Legalkan Status Anak', ico: 'shield', minAge: 17 },
    { kind: 'r', act: 'child_support', label: 'Kirim Nafkah Anak', ico: 'cash', minAge: 17 },
    { kind: 'r', act: 'child_secret_visit', label: 'Kunjungi Diam-Diam', ico: 'people', minAge: 13 },
    { kind: 'r', act: 'child_dna_test', label: 'Tes DNA / Pastikan Status', ico: 'search', minAge: 18, show: !npc.dnaVerified },
    { kind: 'r', act: 'child_distance', label: 'Jaga Jarak / Abaikan', ico: 'warn', minAge: 13, danger: true }
  ] : [];

  // Menu khusus Hewan Peliharaan (bukan menu manusia!)
  if (isPet) {
    return [
      { kind: 'r', act: 'pet_feed_pet', label: 'Beri Makan & Elus', ico: 'heart', minAge: 0, locked: false, blockedByLdr: false, lockLabel: null },
      { kind: 'r', act: 'pet_walk_play', label: 'Ajak Jalan / Main', ico: 'compass', minAge: 0, locked: false, blockedByLdr: false, lockLabel: null },
      { kind: 'r', act: 'pet_vet', label: 'Bawa ke Dokter Hewan', ico: 'med', minAge: 0, locked: false, blockedByLdr: false, lockLabel: null },
      { kind: 'r', act: 'pet_contest', label: 'Ikutkan Kontes Hewan', ico: 'spark', minAge: 0, locked: false, blockedByLdr: false, lockLabel: null }
    ];
  }

  // Menu khusus Bayi (0-2 th): blokir total aksi dewasa/umum
  if (!isPet && npc.group !== 'exes' && targetAge <= 2) {
    const babyItems = [
      ...unackItems,
      { kind: 's', act: 'bayi_gendong', label: 'Gendong & Timang-Timang', ico: 'heart', minAge: 4 },
      { kind: 's', act: 'bayi_susu', label: 'Beri Susu / MPASI', ico: 'heart', minAge: 6 },
      { kind: 's', act: 'bayi_popok', label: 'Ganti Popok & Mandikan', ico: 'heart', minAge: 10 },
      { kind: 's', act: 'bayi_cilukba', label: 'Main Cilukba & Berceloteh', ico: 'smile', minAge: 3 },
      { kind: 's', act: 'bayi_jemur', label: 'Ajak Berjemur / Jalan Pagi', ico: 'compass', minAge: 6 },
      { kind: 's', act: 'bayi_posyandu', label: 'Bawa Imunisasi / Posyandu', ico: 'heart', minAge: 12 },
      { kind: 's', act: 'bayi_ninabobo', label: 'Bacakan Doa / Nina Bobo', ico: 'heart', minAge: 5 }
    ];
    return babyItems
      .filter((it) => it.show !== false)
      .map((it) => ({
        ...it,
        locked: age < it.minAge,
        blockedByLdr: false,
        lockLabel: age < it.minAge ? `Min ${it.minAge} th` : null
      }));
  }

  // Menu khusus Balita (3-5 th): blokir total aksi dewasa/tidak masuk akal
  if (!isPet && npc.group !== 'exes' && targetAge >= 3 && targetAge <= 5) {
    const toddlerItems = [
      ...unackItems,
      { kind: 's', act: 'balita_dongeng', label: 'Bacakan Buku Dongeng', ico: 'book', minAge: 6 },
      { kind: 's', act: 'balita_gambar', label: 'Main Balok / Menggambar Bareng', ico: 'smile', minAge: 4 },
      { kind: 's', act: 'balita_taman', label: 'Ajak Main di Taman / Ayunan', ico: 'compass', minAge: 6 },
      { kind: 's', act: 'balita_jajan', label: 'Belikan Es Krim / Jajan', ico: 'gift', minAge: 8 },
      { kind: 's', act: 'balita_calistung', label: 'Ajari Huruf & Angka Ringan', ico: 'book', minAge: 8 },
      { kind: 's', act: 'balita_doa', label: 'Ajari Sopan Santun & Berdoa', ico: 'heart', minAge: 8 },
      { kind: 's', act: 'balita_tantrum', label: 'Tenangkan Saat Merajuk / Tantrum', ico: 'heart', minAge: 8 }
    ];
    return toddlerItems
      .filter((it) => it.show !== false)
      .map((it) => ({
        ...it,
        locked: age < it.minAge,
        blockedByLdr: false,
        lockLabel: age < it.minAge ? `Min ${it.minAge} th` : null
      }));
  }

  // Menu khusus Mantan & Fling (berbeda dari pasangan aktif)
  if (npc.group === 'exes') {
    const hasSharedChild = Boolean(npc.hasChildWithPlayer)
      || (state.npcs || []).some((c) => c && (c.group === 'children' || c.group === 'step_children') && c.otherParentId === npc.id);
    if (npc.blocked) {
      return [{
        kind: 's',
        act: 'ex_blokir',
        label: 'Buka Blokir Kontak',
        ico: 'lock',
        minAge: 13,
        locked: age < 13,
        blockedByLdr: false,
        lockLabel: age < 13 ? 'Min 13 th' : null
      }];
    }
    const exItems = [
      { kind: 'r', act: 'ex_reconnect', label: 'Sapa Canggung / Tanya Kabar', ico: 'chat', minAge: 13 },
      { kind: 's', act: 'ex_stalk', label: 'Intip Medsos Mantan', ico: 'search', minAge: 13 },
      { kind: 's', act: 'ex_closure', label: 'Minta Maaf & Berdamai (Closure)', ico: 'heart', minAge: 13 },
      { kind: 'r', act: 'ex_reconcile', label: 'Ajak Balikan', ico: 'rel', minAge: 13, show: !getPartner(state) && !npc.blocked },
      { kind: 'r', act: 'ex_argue', label: 'Ungkit Masa Lalu / Sindir', ico: 'bolt', minAge: 13, danger: true },
      { kind: 'r', act: 'ex_cut_contact', label: 'Blokir Kontak', ico: 'lock', minAge: 13, show: !npc.blocked },
      { kind: 's', act: 'ex_bahas_anak', label: 'Bahas Sekolah & Perkembangan Anak', ico: 'book', minAge: 15, show: hasSharedChild },
      { kind: 'r', act: 'ex_child_support', label: 'Kirim Tambahan Biaya / Nafkah Anak', ico: 'cash', minAge: 15, show: hasSharedChild },
      { kind: 's', act: 'ex_damai_anak', label: 'Berdamai Demi Anak', ico: 'heart', minAge: 15, show: hasSharedChild }
    ];
    return exItems
      .filter((it) => it.show !== false)
      .map((it) => ({
        ...it,
        locked: age < it.minAge,
        blockedByLdr: false,
        lockLabel: age < it.minAge ? `Min ${it.minAge} th` : null
      }));
  }

  const isTargetChild = !isPet && targetAge >= 6 && targetAge <= 12;
  const canFlirt = !NON_DATABLE_GROUPS.has(npc.group)
    && npc.group !== 'partner'
    && targetAge >= 13
    && !state.edu?.teachers?.some((t) => t.id === npc.id)
    && isValidDatingPair(state, npc);

  const items = [
    ...unackItems,
    ...(hasNegSentiment ? [{ kind: 'u', act: 'apologize', label: 'Minta Maaf (Perbaiki Suasana)', ico: 'rel', minAge: 4 }] : []),
    { kind: 'u', act: 'chat', label: sameLoc ? (isTargetChild ? 'Ngobrol Santai' : 'Ngobrol / Curhat') : 'Chat / Telepon', ico: 'chat', minAge: 3 },
    { kind: 'u', act: 'help_task', label: isTargetChild ? 'Bantu PR / Belajar' : (npc.mood === 'lelah' ? 'Bikin Teh / Bantu Ringan' : 'Bantu Pekerjaan Kecil'), ico: 'spark', minAge: 5, physicalOnly: true },
    { kind: 'u', act: 'ask_advice', label: 'Minta Nasihat', ico: 'brain', minAge: 6, targetMinAge: 13 },
    { kind: 'u', act: 'joke', label: 'Lempar Candaan', ico: 'smile', minAge: 5 },
    { kind: 'u', act: 'deep_talk', label: 'Obrolan Hati ke Hati', ico: 'rel', minAge: 12, targetMinAge: 13 },
    { kind: 'u', act: 'tease', label: 'Ledek Bercanda', ico: 'spark', minAge: 7, targetMinAge: 10 },
    { kind: 'u', act: 'spend_time', label: isTargetChild ? 'Main Gim / Sepeda Bareng' : 'Luangkan Waktu', ico: 'people', minAge: 3, physicalOnly: true },
    { kind: 'u', act: 'compliment', label: 'Puji / Sanjung', ico: 'spark', minAge: 4 },
    ...(canFlirt ? [{ kind: 'u', act: 'flirt', label: age < 18 ? 'Goda Ringan (Remaja)' : 'Rayu / Goda', ico: 'rel', minAge: 13, targetMinAge: 13 }] : []),
    { kind: 'u', act: 'movie', label: `Ajak Nonton ${venueShort}`, ico: 'film', minAge: 6, targetMinAge: 6, picker: 'movie_picker', physicalOnly: true },
    ...(() => {
      if (targetAge < 13) return [];
      if (isParent && hasGraduatedCollege(state)) {
        const isBroke = getLiquidFunds(state).total < eraCost(1000000, year);
        return isBroke ? [{ kind: 'r', act: 'ask_money', label: 'Minta Bantuan Darurat', ico: 'cash', minAge: 7 }] : [];
      }
      if (isParent || ['grandparents', 'extended', 'partner'].includes(npc.group)) {
        return [{ kind: 'r', act: 'ask_money', label: 'Minta Uang', ico: 'cash', minAge: 7 }];
      }
      return [];
    })(),
    { kind: 'u', act: 'gift', label: sameLoc ? 'Beri Hadiah' : 'Kirim Kado Online (+Ongkir)', ico: 'gift', minAge: 8, picker: 'gift_picker' },
    { kind: 'u', act: 'spy', label: 'Kepo / Intip Diam-Diam', ico: 'search', minAge: 9, targetMinAge: 13 },
    { kind: 'r', act: 'deal', label: isParent ? 'Nego / Kesepakatan' : 'Buat Kesepakatan', ico: 'scroll', minAge: 10, targetMinAge: 13, picker: 'deal_picker' },
    { kind: 'r', act: 'give_money', label: isTargetChild ? 'Beri Uang Jajan' : (isParent ? 'Kasih / Kirim Uang' : 'Beri Uang'), ico: 'bank', minAge: 12, targetMinAge: 6, picker: 'give_money_picker' },
    { kind: 'r', act: 'recruit', label: hasBiz ? 'Rekrut Bantu Usaha' : 'Ajak Kerja Sama / Bazar', ico: 'briefcase', minAge: 15, targetMinAge: 13 },
    { kind: 'u', act: 'insult', label: !sameLoc ? 'Adu Argumen (Chat/Telepon)' : (isParent ? 'Bantah Kasar / Sindir' : 'Sindir / Hina'), ico: 'bolt', minAge: 6, targetMinAge: 13, danger: true }
  ];

  return items
    .filter((it) => it.show !== false)
    .filter((it) => typeof it.targetMinAge !== 'number' || targetAge >= it.targetMinAge)
    .filter((it) => typeof it.targetMaxAge !== 'number' || targetAge <= it.targetMaxAge)
    .map((it) => {
      const ageLock = age < it.minAge;
      const ldrLock = !sameLoc && Boolean(it.physicalOnly);
      return {
        ...it,
        locked: ageLock || ldrLock,
        blockedByLdr: ldrLock,
        lockLabel: ageLock ? `Min ${it.minAge} th` : ldrLock ? (loc?.label || 'Beda Kota') : null
      };
    });
}

export function requestNpcFinanceAccess(state, npcId) {
  const npc = findAnyNpcById(state, npcId);
  if (!npc || !npc.alive) return { ok: false, msg: 'Karakter tidak ditemukan.' };
  if (Number(npc.age || 0) <= 12) {
    return { ok: false, msg: 'Anak di bawah 13 tahun belum memiliki catatan keuangan pribadi.' };
  }
  if (npc.group === 'parents' || npc.financeShared) {
    npc.financeShared = true;
    return { ok: true, msg: 'Rincian keuangan sudah dapat dilihat.' };
  }

  const angryRes = checkRepeatInteractionAnger(state, npc, 'fin_access', 'meminta izin lihat keuangan');
  if (angryRes) return angryRes;

  markNpcContact(state, npc);
  const rng = getRng(state);
  const year = currentYear(state);
  let chance = 0.25 + (npc.closeness - 40) * 0.01 + ((npc.trust ?? 50) - 40) * 0.008;
  if (npc.group === 'partner' && (npc.role === 'Suami' || npc.role === 'Istri')) chance += 0.45;
  else if (npc.group === 'partner') chance += 0.2;
  else if (npc.group === 'siblings' || npc.group === 'children') chance += 0.12;
  if (isGoodPersonality(npc)) chance += 0.16;
  if (['pelit', 'posesif', 'gengsian', 'sombong'].includes(npc.trait)) chance -= 0.28;

  const npcCall = getNpcCallName(state, npc);

  if (rng.chance(clamp(chance * 100, 8, 95) / 100)) {
    npc.financeShared = true;
    npc.memories.unshift(`Mengizinkan melihat catatan keuangan`);
    addLog(state, `${npcCall} bersedia terbuka dan mengizinkanku melihat kondisi keuangannya.`, { tone: 'good' });
    return {
      ok: true,
      msg: `${npcCall} mengizinkan kamu melihat keuangannya!`,
      resultCard: npcCard(state, npc, 'Izin Diberikan!', `"Boleh, aku percaya padamu." ${npcCall} membuka rincian penghasilan serta tabungannya di tab Profil NPC.`, { ribbonTone: 'mint', ico: 'cash', barLabel: 'Kepercayaan', barValue: npc.trust ?? 65 })
    };
  }

  npc.closeness = clamp(npc.closeness - (npc.closeness < 50 ? 4 : 1));
  addLog(state, `Aku meminta izin melihat keuangan ${npcCall}, tetapi ia menolak dengan sopan.`, { tone: 'warn' });
  return {
    ok: false,
    msg: `${npcCall} menolak membuka catatan keuangannya.`,
    resultCard: npcCard(state, npc, 'Izin Ditolak', `"Maaf ya, urusan keuangan masih bersifat pribadi." ${npcCall} belum bersedia membukanya.`, { ribbonTone: 'red', ico: 'lock', barLabel: 'Kepercayaan', barValue: npc.trust ?? 55 })
  };
}

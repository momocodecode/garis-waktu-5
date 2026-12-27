import { ageLabel } from '../data/eras.js?v=v45';
import { JOURNAL_TEMPLATE_POOLS } from '../data/journal-templates-data.js?v=v45';
import { RECENT_JOURNAL_KEY_LIMIT } from '../data/stat-balance-config.js?v=v45';

export function ensureJournalMeta(state) {
  if (!state || typeof state !== 'object') return [];
  if (!state.meta || typeof state.meta !== 'object') state.meta = {};
  if (!Array.isArray(state.meta.recentJournalKeys)) {
    state.meta.recentJournalKeys = [];
  }
  return state.meta.recentJournalKeys;
}

function interpolateTemplate(tpl, vars = {}) {
  return String(tpl || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => {
    const val = vars[k];
    return val === undefined || val === null ? '' : String(val);
  });
}

/**
 * Pilih 1 variasi narasi dari poolKey dengan menghindari recentJournalKeys terakhir.
 * Aman untuk save lama (recentJournalKeys terhidrasi otomatis) dan mendukung rng opsional.
 */
export function pickVariedTemplate(state, poolKey, vars = {}, rng = null) {
  const pool = JOURNAL_TEMPLATE_POOLS[poolKey];
  if (!Array.isArray(pool) || pool.length === 0) return '';

  const recent = ensureJournalMeta(state);
  const fresh = pool.filter((item) => item && !recent.includes(item.id));
  const candidates = fresh.length > 0 ? fresh : pool;

  const roll = rng && typeof rng.next === 'function' ? rng.next() : Math.random();
  const idx = Math.max(0, Math.min(candidates.length - 1, Math.floor(roll * candidates.length)));
  const picked = candidates[idx];

  if (picked?.id) {
    const next = recent.filter((k) => k !== picked.id);
    next.push(picked.id);
    if (next.length > RECENT_JOURNAL_KEY_LIMIT) {
      state.meta.recentJournalKeys = next.slice(-RECENT_JOURNAL_KEY_LIMIT);
    } else {
      state.meta.recentJournalKeys = next;
    }
  }

  return interpolateTemplate(picked?.text || '', vars);
}

/**
 * Prioritas berjenjang Pembuka Tahun Kontekstual (Annual Vibe Opener).
 */
export function resolveAnnualOpenerPoolKey(state, ctx = {}) {
  const age = Number(state?.char?.age || 0);
  if (ctx.inPrison || Number(state?.char?.inPrison || 0) > 0) return 'opener_lapas';
  if (state?.char?.isBurnout || Number(state?.char?.stats?.kesehatan || 100) < 35) return 'opener_burnout';
  if (state?.char?.country && state.char.country !== 'Indonesia') return 'opener_abroad';
  if (ctx.isLdrPartner) return 'opener_ldr';
  const eduSt = state?.edu?.statusAktif;
  if (eduSt === 'aktif_kuliah') return 'opener_college';
  if (eduSt === 'aktif_sekolah') return 'opener_school';
  if (eduSt === 'gap_year') return 'opener_gap_year';
  if (state?.career?.retired) return 'opener_retired';
  if (state?.career?.jobId) return 'opener_working';
  const fit = state?.fitness;
  if (fit && (Number(fit.strength) || 0) >= 65 && (Number(fit.endurance) || 0) >= 65) return 'opener_fit_prime';
  const cash = Number(state?.finance?.cash || 0);
  const debt = Number(state?.finance?.debt || 0);
  if (age >= 18 && (cash < 250000 || (debt > 0 && debt > cash * 2))) return 'opener_tight_money';
  return 'opener_season_default';
}

export function addLog(state, text, opts = {}) {
  const key = ageLabel(state.char.age, state.char.ageMonths);
  const year = state.char.birthYear + state.char.age;
  let group = state.journal[state.journal.length - 1];
  if (!group || group.ageKey !== key) {
    group = { ageKey: key, age: state.char.age, ageMonths: state.char.ageMonths, year, entries: [] };
    state.journal.push(group);
  }
  const id = `log_${state.journalCounter++}`;
  group.entries.push({
    id,
    text,
    tone: opts.tone || 'normal',
    originId: opts.originId || null,
    originSummary: opts.originSummary || null
  });
  return id;
}

export function findLogById(state, id) {
  for (const g of state.journal) {
    for (const e of g.entries) {
      if (e.id === id) return { ...e, ageKey: g.ageKey, year: g.year };
    }
  }
  return null;
}

export function setStage(state, bg, anim = 'idle', caption = '', partnerId = null) {
  state.stage.bg = bg || state.stage.bg;
  state.stage.anim = anim;
  if (caption) state.stage.caption = caption;
  state.stage.partnerId = partnerId;
}

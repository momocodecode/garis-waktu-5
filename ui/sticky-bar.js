// Blok Status Sticky Ringkas (Maksimal 1/4 tinggi layar)
// Digunakan di bagian paling atas layar utama maupun di semua modal yang bisa di-scroll.

import { ageLabel, rp } from '../data/eras.js?v=v45';
import { getFinanceSnapshot } from '../engine/finance-engine.js?v=v45';
import { getPhonePendingBills } from '../engine/phone-engine.js?v=v45';
import { getLifeStageInfo, renderPolaroidCard } from './polaroid-portrait.js?v=v45';
import { esc } from './ui-config.js?v=v45';

const MAJOR_MILESTONE_RE = /(lulus|wisuda|diterima|menikah|lamaran|cerai|properti baru|beli rumah|terjual|vonis|penjara|lapas|wafat|meninggal|naik jabatan|promosi|dipecat|phk|resign|usaha resmi|usaha ditutup|ditolak|krisis|bencana|hamil|lahir|medali|juara|beasiswa|visa|pindah negara|skck|ktp|sim\s|paspor)/i;
const ROUTINE_ACTION_RE = /(olahraga|jogging|gym|meditasi|ibadah|shalat|doa|berkebun|laba usaha|transfer|setor|tarik|sapa|ngobrol|obrol|puji|nongkrong|makan|kopi|kumpul|bersantai|baca buku|servis|rawat|tagihan|pbb|bpjs|masak|diet|salon|pangkas|perjalanan seru|peliharaan)/i;

export function shouldShowInlineOutcome(res) {
  if (!res || typeof res !== 'object') return false;
  if (res.ok === false || res.parentRefusal || res.openModal || res.rewindSteps || res.forceModal) return false;
  if (res.inline === true) return true;
  if (res.inline === false) return false;
  const title = String(res.resultCard?.title || '');
  const body = String(res.resultCard?.body || res.msg || '');
  const combined = `${title} ${body}`;
  if (MAJOR_MILESTONE_RE.test(combined)) return false;
  if (ROUTINE_ACTION_RE.test(combined)) return true;
  return false;
}

export function formatInlineOutcomeToast(res, deltas = []) {
  const baseTitle = String(res?.resultCard?.title || '').trim();
  const baseMsg = String(res?.msg || res?.resultCard?.body || '').trim();
  const headline = baseTitle || (baseMsg.length > 72 ? `${baseMsg.slice(0, 69)}...` : baseMsg) || 'Selesai';
  const deltaParts = (Array.isArray(deltas) ? deltas : [])
    .slice(0, 4)
    .map((d) => {
      if (d?.text) return d.text;
      if (!d?.label || !d?.diff) return '';
      return `${d.diff > 0 ? '+' : ''}${d.diff} ${d.label}`;
    })
    .filter(Boolean);
  return deltaParts.length ? `${headline} · ${deltaParts.join(', ')}` : headline;
}

export function statBarColor(v, invert = false) {
  if (invert) return v >= 70 ? 'var(--red)' : v >= 36 ? 'var(--highlighter)' : 'var(--green)';
  return v <= 25 ? 'var(--red)' : v <= 55 ? 'var(--highlighter)' : 'var(--green)';
}

export function getCompactStatItems(state) {
  const c = state?.char;
  if (!c) return [];
  const items = [
    { key: 'bahagia', lbl: 'Bahagia', short: 'Bhg', val: Math.round(c.stats?.kebahagiaan ?? 0), inv: false },
    { key: 'sehat', lbl: 'Sehat', short: 'Sht', val: Math.round(c.stats?.kesehatan ?? 0), inv: false },
    { key: 'cerdas', lbl: 'Cerdas', short: 'Crd', val: Math.round(c.stats?.kecerdasan ?? 0), inv: false },
    { key: 'penampilan', lbl: 'Penampilan', short: 'Tmp', val: Math.round(c.stats?.penampilan ?? 0), inv: false }
  ];
  if ((c.age || 0) >= 6) {
    items.push({ key: 'stres', lbl: 'Stres', short: 'Str', val: Math.round(c.hidden?.stres ?? 0), inv: true });
  }
  return items;
}

/**
 * Merender blok stat sticky ringkas untuk modal yang dapat digulir.
 * Tinggi terjaga sangat padat (~68-78px) sehingga bersama judul modal tetap <= 1/4 tinggi layar.
 */
export function renderModalStickyStatusHtml(state) {
  if (!state?.char) return '';
  const c = state.char;
  const stageInfo = getLifeStageInfo(state);
  const stats = getCompactStatItems(state);
  const finSnap = getFinanceSnapshot(state);
  const miniPortrait = renderPolaroidCard(c, {
    size: 'xs',
    stageKey: stageInfo.key,
    isWorking: Boolean(state.career?.jobId || state.career?.title),
    isAsn: Boolean(state.career?.isAsn),
    jobCat: state.career?.cat,
    jobTitle: state.career?.title,
    tape: false
  });

  return `
    <div class="modal-sticky-status" data-sticky-status="1">
      <div class="mss-top">
        <div class="mss-id">
          <div class="mss-pic">${miniPortrait}</div>
          <div class="mss-txt">
            <span class="mss-name">${esc(c.name)}</span>
            <span class="mss-age">${c.age < 1 ? ageLabel(c.age, c.ageMonths) : `${c.age} th`}</span>
          </div>
        </div>
        <div class="mss-cash" aria-label="Kas Tunai ${rp(finSnap.cash)}, Total Kekayaan ${rp(finSnap.netWorth)}">
          <span class="mss-cash-line"><span class="mss-cash-k">Kas</span><strong>${rp(finSnap.cash)}</strong></span>
          <span class="mss-cash-line is-nw"><span class="mss-cash-k">Aset</span><strong>${rp(finSnap.netWorth)}</strong></span>
        </div>
      </div>
      <div class="mss-stats" aria-label="Ringkasan Stat Karakter">
        ${stats.map((st) => `
          <div class="mss-stat" data-stat-key="${st.key}">
            <div class="mss-stat-head">
              <span>${st.lbl}</span>
              <strong>${st.val}</strong>
            </div>
            <div class="mss-track"><div class="mss-fill" style="width:${st.val}%;background:${statBarColor(st.val, st.inv)};"></div></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Otomatis menyematkan blok status sticky di semua `.modal-box` yang belum memiliki sticky status
 * dan memastikan hanya isi di bawah header yang menggulir (scroll).
 */
export function enhanceModalWithStickyBar(root, state) {
  if (!root || !state?.char) return;
  const box = root.querySelector('.modal-box');
  if (!box) return;
  if (box.dataset.stickyApplied === '1' || box.querySelector('[data-sticky-status="1"]')) return;
  box.dataset.stickyApplied = '1';

  // Pastikan semua konten di bawah `.modal-head` berada dalam `.modal-scroll` agar blok atas diam
  if (!box.querySelector('.modal-scroll')) {
    const head = box.querySelector(':scope > .modal-head');
    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'modal-scroll';
    const children = Array.from(box.children);
    for (const ch of children) {
      if (ch === head) continue;
      scrollWrap.appendChild(ch);
    }
    if (scrollWrap.children.length > 0) {
      box.appendChild(scrollWrap);
    }
  }

  const tpl = document.createElement('template');
  tpl.innerHTML = renderModalStickyStatusHtml(state).trim();
  const stickyNode = tpl.content.firstElementChild;
  if (stickyNode) {
    box.insertBefore(stickyNode, box.firstChild);
  }
}

export function getContextualQuickAction(state) {
  if (!state?.char?.alive) return null;
  const c = state.char;
  const illnesses = Array.isArray(c.illnesses) ? c.illnesses : [];
  if (illnesses.length > 0) {
    const firstName = typeof illnesses[0] === 'string' ? illnesses[0] : (illnesses[0]?.name || 'Sakit');
    return {
      id: 'doctor',
      label: 'Periksa Dokter',
      hint: firstName,
      ico: '🏥',
      tone: 'danger',
      modal: { type: 'activity_options', actId: 'doctor' }
    };
  }

  const bills = typeof getPhonePendingBills === 'function' ? getPhonePendingBills(state) : [];
  const autoDebt = Math.max(0, Math.round(state.finance?.autoDebt || 0));
  const pbbArrears = (state.finance?.properties || []).reduce((sum, p) => sum + Math.max(0, Number(p?.pbbArrears || 0)), 0);
  const totalBillAlerts = bills.length + (autoDebt > 0 ? 1 : 0) + (pbbArrears > 0 ? 1 : 0);
  if (totalBillAlerts > 0 && !c.inPrison) {
    return {
      id: 'bills',
      label: 'Bayar Tagihan',
      hint: bills[0]?.label || (autoDebt > 0 ? `Utang ${rp(autoDebt)}` : 'Tunggakan PBB'),
      ico: '🧾',
      tone: 'warn',
      modal: bills.length > 0 ? { type: 'phone_mbanking' } : { type: 'finance_detail' }
    };
  }

  if ((c.age || 0) >= 5) {
    const rel = String(c.religion || 'Islam');
    const relMap = {
      Islam: { label: 'Shalat & Doa', ico: '🕌' },
      Kristen: { label: 'Ibadah & Doa', ico: '⛪' },
      Katolik: { label: 'Misa & Doa', ico: '⛪' },
      Hindu: { label: 'Sembahyang & Doa', ico: '🛕' },
      Buddha: { label: 'Meditasi & Doa', ico: '☸️' },
      Konghucu: { label: 'Sembahyang & Doa', ico: '🏮' }
    };
    const meta = relMap[rel] || { label: 'Ibadah / Doa', ico: '🙏' };
    return {
      id: 'pray',
      label: meta.label,
      hint: rel,
      ico: meta.ico,
      tone: 'calm',
      modal: { type: 'activity_options', actId: 'pray' }
    };
  }
  return null;
}


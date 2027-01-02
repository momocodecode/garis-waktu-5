/**
 * Garis Hidup — Modal Modular Khusus Pasangan, LDR, Reunion, Boyong Pasangan & Selingkuh (18+)
 * Menjaga ui/modals.js tetap ramping.
 */
import { eraCost, rp } from '../data/eras.js?v=v45';
import {
  SPECIAL_DATE_OPTIONS,
  CARE_PACKAGE_OPTIONS,
  REUNION_ACTIVITY_OPTIONS,
  JOINT_SAVE_PRESETS,
  CHEATING_SOURCES
} from '../data/partner-interactions-data.js?v=v45';
import { currentYear, getPartner, getNpcCallName, isInPrison } from '../engine/rules.js?v=v45';
import {
  getPartnerLocationStatus,
  getCarePackageTotalCost,
  getReunionTicketCost,
  computePartnerRelocationChance,
  runPartnerLdrAction,
  runPartnerLocalAction,
  bookPartnerReunion,
  relocatePartnerToPlayer,
  handlePartnerOnPlayerRelocate,
  attemptCheating,
  resolveCheatingConfrontation,
  resolvePartnerAffairEvent,
  resolveFlirtConfrontation,
  resolveParentPregnancyConfrontation,
  generateMatchSwipeCandidate,
  swipeMatchCandidate,
  getDistantRelativesForMudik,
  visitDistantContact
} from '../engine/partner-engine.js?v=v45';
import { returnCharacterToIndonesia } from '../engine/abroad-engine.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';
import { drawPixelAvatar } from './pixel-avatar.js?v=v45';

function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderPartnerProfileSection(state, npc) {
  if (!npc || npc.group !== 'partner' || !npc.alive) return '';
  const loc = getPartnerLocationStatus(state, npc);
  const age = state.char?.age || 0;
  const isAdult = age >= 18 && (npc.age || 0) >= 18;
  const visaTag = npc.visa
    ? `<span class="tag-pill cyan">${esc(npc.visa.code)}${npc.visa.canWork ? '' : ' · Non-Kerja'}</span>`
    : '';
  const saveTag = (npc.jointSavings || 0) > 0
    ? `<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Tabungan bersama: <strong>${esc(rp(npc.jointSavings))}</strong></div>`
    : '';
  const ldrHint = !loc.sameLoc
    ? `<div style="font-size:11px;color:var(--amber);margin-top:4px;">Kamu di <strong>${esc(loc.playerLocLabel)}</strong> · ${esc(getNpcCallName(state, npc))} di <strong>${esc(loc.npcLocLabel)}</strong>. Aksi fisik terkunci sampai Reunion atau pindah bersama.</div>`
    : (loc.isReunion
      ? `<div style="font-size:11px;color:var(--cyan);margin-top:4px;">Tahun kunjungan Reunion aktif — seluruh aksi tatap muka terbuka tahun ini!</div>`
      : '');
  return `
    <div class="panel-card" style="margin-bottom:8px;padding:8px 10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span class="tag-pill ${esc(loc.badgeTone)}">${esc(loc.label)}</span>
        ${visaTag}
        ${npc.cheatedOnByPlayer ? '<span class="tag-pill red">Pernah Dikhianati</span>' : ''}
        ${!isAdult ? '<span class="tag-pill amber">Pacaran Remaja</span>' : ''}
      </div>
      ${ldrHint}
      ${saveTag}
    </div>
  `;
}

export function renderPartnerModal(root, modal, state, ctx, helpers = {}) {
  const { closeTemp, closeTempAndRefresh, goBack, closeQueue } = helpers;
  if (!modal) return false;

  const year = currentYear(state);
  const finishWithOutcome = (res) => {
    if (res?.openConfrontation && res.confrontationModal) {
      ctx.save();
      ctx.openModal(res.confrontationModal, { replace: true });
      return;
    }
    if (res?.openAffairModal && res.affairModal) {
      ctx.save();
      ctx.openModal(res.affairModal, { replace: true });
      return;
    }
    ctx.showActionOutcome(res);
  };

  // === 1. SUBMENU KENCAN SPESIAL ===
  if (modal.type === 'partner_date_picker') {
    const npc = state.npcs.find((n) => n.id === modal.npcId) || getPartner(state);
    if (!npc) { closeTemp(); return true; }
    root.innerHTML = `
      <div class="modal-backdrop" id="pdp-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('star', 15)} Kencan Spesial — ${esc(getNpcCallName(state, npc))}</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Tutup</button></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">Kas tersedia: <strong>${esc(rp(state.finance.cash || 0))}</strong></div>
          <div class="choice-stack">
            ${SPECIAL_DATE_OPTIONS.map((o) => {
              const c = eraCost(o.cost, year);
              const ok = (state.finance.cash || 0) >= c;
              return `<button class="choice-btn ${ok ? '' : 'locked'}" data-date-id="${esc(o.id)}" ${ok ? '' : 'disabled'}>
                <div class="choice-btn-row">
                  <span><strong>${esc(o.label)}</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${esc(o.desc)} (+${o.closeness} Dekat, +${o.happy} Bahagia)</div></span>
                  <span class="tag-pill ${ok ? 'mint' : ''}">${esc(rp(c))}</span>
                </div>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#pdp-bd')?.addEventListener('click', (e) => { if (e.target.id === 'pdp-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-date-id]').forEach((b) => b.addEventListener('click', () => {
      finishWithOutcome(runPartnerLocalAction(state, npc.id, 'date_night', { dateId: b.dataset.dateId }));
    }));
    return true;
  }

  // === 2. SUBMENU CARE PACKAGE / JAJANIN ONLINE (LDR) ===
  if (modal.type === 'partner_care_picker') {
    const npc = state.npcs.find((n) => n.id === modal.npcId) || getPartner(state);
    if (!npc) { closeTemp(); return true; }
    const loc = getPartnerLocationStatus(state, npc);
    root.innerHTML = `
      <div class="modal-backdrop" id="pcp-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('gift', 15)} Care Package Online</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Tutup</button></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">Tujuan: <strong>${esc(loc.npcLocLabel)}</strong> (${loc.crossCountry ? 'Ongkir Internasional' : 'Ongkir Domestik'}) · Kas: <strong>${esc(rp(state.finance.cash || 0))}</strong></div>
          <div class="choice-stack">
            ${CARE_PACKAGE_OPTIONS.map((o) => {
              const info = getCarePackageTotalCost(state, o.id, npc);
              const ok = (state.finance.cash || 0) >= info.totalCost;
              return `<button class="choice-btn ${ok ? '' : 'locked'}" data-pkg-id="${esc(o.id)}" ${ok ? '' : 'disabled'}>
                <div class="choice-btn-row">
                  <span><strong>${esc(o.label)}</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Barang ${esc(rp(info.baseCost))} + ongkir ${esc(rp(info.shippingCost))}</div></span>
                  <span class="tag-pill ${ok ? 'mint' : ''}">${esc(rp(info.totalCost))}</span>
                </div>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#pcp-bd')?.addEventListener('click', (e) => { if (e.target.id === 'pcp-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-pkg-id]').forEach((b) => b.addEventListener('click', () => {
      finishWithOutcome(runPartnerLdrAction(state, npc.id, 'care_package', { packageId: b.dataset.pkgId }));
    }));
    return true;
  }

  // === 3. KUNJUNGAN / REUNION (LDR) ===
  if (modal.type === 'partner_reunion_modal') {
    const npc = state.npcs.find((n) => n.id === modal.npcId) || getPartner(state);
    if (!npc) { closeTemp(); return true; }
    const ticket = getReunionTicketCost(state, npc);
    const canAfford = (state.finance.cash || 0) >= ticket.cost;
    const isAdult = (state.char.age || 0) >= 18 && (npc.age || 0) >= 18;
    root.innerHTML = `
      <div class="modal-backdrop" id="prm-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('map', 15)} Tiket Reunion — ${esc(getNpcCallName(state, npc))}</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Tutup</button></div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:8px;">
            Rute: <strong>${esc(ticket.fromLabel)} → ${esc(ticket.toLabel)}</strong> (${ticket.isInternational ? 'Internasional' : 'Domestik'})<br/>
            Biaya Tiket: <strong>${esc(rp(ticket.cost))}</strong> · Kas: <strong>${esc(rp(state.finance.cash || 0))}</strong><br/>
            <span style="color:var(--text-muted);font-size:11px;">Setelah membeli tiket, status Reunion aktif sepanjang tahun ini dan membuka semua interaksi tatap muka!</span>
          </div>
          <div class="choice-stack">
            ${REUNION_ACTIVITY_OPTIONS.filter((a) => !a.adultOnly || isAdult).map((a) => `
              <button class="choice-btn ${canAfford ? '' : 'locked'}" data-ract="${esc(a.id)}" ${canAfford ? '' : 'disabled'}>
                <div class="choice-btn-row">
                  <span><strong>${esc(a.label)}</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${esc(a.desc)}</div></span>
                  <span class="tag-pill ${canAfford ? 'cyan' : ''}">+${a.closeness} Dekat</span>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#prm-bd')?.addEventListener('click', (e) => { if (e.target.id === 'prm-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-ract]').forEach((b) => b.addEventListener('click', () => {
      finishWithOutcome(bookPartnerReunion(state, npc.id, b.dataset.ract));
    }));
    return true;
  }

  // === 4. BOYONG PASANGAN ===
  if (modal.type === 'partner_relocate_modal') {
    const npc = state.npcs.find((n) => n.id === modal.npcId) || getPartner(state);
    if (!npc) { closeTemp(); return true; }
    const info = computePartnerRelocationChance(state, npc);
    const canAfford = (state.finance.cash || 0) >= info.costInfo.cost;
    root.innerHTML = `
      <div class="modal-backdrop" id="prl-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('home', 15)} Boyong Pasangan</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Tutup</button></div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:8px;">
            Tujuan: <strong>${esc(info.costInfo.targetLabel)}</strong> (${info.isAbroadTarget ? 'Lintas Negara' : 'Lintas Kota'})<br/>
            Estimasi Peluang Setuju: <strong style="color:${info.percent >= 60 ? 'var(--mint)' : info.percent >= 35 ? 'var(--amber)' : 'var(--danger)'};">${info.percent}%</strong><br/>
            Biaya Pindahan & Tiket: <strong>${esc(rp(info.costInfo.cost))}</strong> (Kas: ${esc(rp(state.finance.cash || 0))})
            ${info.dependentVisaPreview ? `<div style="margin-top:6px;padding:6px;border-radius:6px;background:rgba(0,150,180,0.08);font-size:11px;"><strong>Dependent Visa:</strong> ${esc(info.dependentVisaPreview.label)} (${esc(info.dependentVisaPreview.code)}) — ${esc(info.dependentVisaPreview.note)}</div>` : ''}
          </div>
          <div class="panel-card" style="font-size:11.5px;margin-bottom:10px;">
            <strong>Faktor Pertimbangan:</strong><br/>
            ${info.factors.map((f) => `• ${esc(f.label)} <strong style="color:${f.delta >= 0 ? 'var(--mint)' : 'var(--danger)'};">(${f.delta >= 0 ? `+${f.delta}` : f.delta}%)</strong>`).join('<br/>')}
          </div>
          <button class="btn-primary" id="btn-confirm-relocate" ${canAfford ? '' : 'disabled'}>${canAfford ? `Ajak Pindah (${rp(info.costInfo.cost)})` : 'Kas Belum Cukup'}</button>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#prl-bd')?.addEventListener('click', (e) => { if (e.target.id === 'prl-bd') closeTempAndRefresh(); });
    root.querySelector('#btn-confirm-relocate')?.addEventListener('click', () => {
      finishWithOutcome(relocatePartnerToPlayer(state, npc.id));
    });
    return true;
  }

  // === 5. TABUNGAN TARGET BERSAMA ===
  if (modal.type === 'partner_joint_save_modal') {
    const npc = state.npcs.find((n) => n.id === modal.npcId) || getPartner(state);
    if (!npc) { closeTemp(); return true; }
    root.innerHTML = `
      <div class="modal-backdrop" id="pjs-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('bank', 15)} Nabung Target Bersama</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Tutup</button></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">Saldo bersama saat ini: <strong>${esc(rp(npc.jointSavings || 0))}</strong> · Kas: <strong>${esc(rp(state.finance.cash || 0))}</strong></div>
          <div class="choice-stack">
            ${JOINT_SAVE_PRESETS.map((raw) => {
              const amt = eraCost(raw, year);
              const ok = (state.finance.cash || 0) >= amt;
              return `<button class="choice-btn ${ok ? '' : 'locked'}" data-js-amt="${amt}" ${ok ? '' : 'disabled'}>Setor ${esc(rp(amt))}</button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#pjs-bd')?.addEventListener('click', (e) => { if (e.target.id === 'pjs-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-js-amt]').forEach((b) => b.addEventListener('click', () => {
      finishWithOutcome(runPartnerLocalAction(state, npc.id, 'joint_save', { amount: Number(b.dataset.jsAmt) }));
    }));
    return true;
  }

  // === 6. DIALOG PULANG PERMANEN DENGAN PASANGAN SERUMAH ===
  if (modal.type === 'partner_return_home_modal') {
    const partner = state.npcs.find((n) => n.id === modal.partnerId) || getPartner(state);
    const prevCountry = modal.prevCountry || state.char.country;
    const remoteNote = modal.remoteNote || '';
    const married = partner && (partner.role === 'Suami' || partner.role === 'Istri');
    root.innerHTML = `
      <div class="modal-backdrop" id="prh-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('door', 15)} Pulang ke Indonesia</div>
            <div class="modal-head-actions"><button class="btn-sec" id="m-close">Batal</button></div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:10px;">
            Kamu tinggal bersama <strong>${esc(partner?.name || 'pasangan')}</strong> (${esc(partner?.role || 'Pasangan')}) di ${esc(prevCountry)}.<br/>
            Pilih cara melanjutkan hubungan saat pulang permanen ke Indonesia:
          </div>
          <div class="choice-stack">
            <button class="choice-btn" data-ret-dec="bring">
              <strong>Ajak Ikut Pulang ke Indonesia</strong>
              <div style="font-size:11px;color:var(--text-muted);">${married ? 'Peluang sangat tinggi (~92%) karena sudah menikah sah.' : 'Peluang sedang (~45%) karena belum menikah sah.'}</div>
            </button>
            <button class="choice-btn" data-ret-dec="ldr">
              <strong>Pulang Sendiri (Kembali LDR)</strong>
              <div style="font-size:11px;color:var(--text-muted);">Pasangan tetap tinggal di ${esc(prevCountry)} sementara waktu.</div>
            </button>
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#prh-bd')?.addEventListener('click', (e) => { if (e.target.id === 'prh-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-ret-dec]').forEach((b) => b.addEventListener('click', () => {
      const dec = b.dataset.retDec;
      returnCharacterToIndonesia(state, {
        log: `Aku memutuskan pulang permanen dari ${prevCountry} ke Indonesia.${remoteNote}`,
        tone: 'normal'
      });
      const pRes = handlePartnerOnPlayerRelocate(state, dec, { country: 'Indonesia', cityId: state.char.cityId });
      finishWithOutcome({
        ok: true,
        resultCard: pRes.resultCard || {
          title: 'Kembali ke Indonesia',
          body: `Selamat datang kembali di tanah air! ${pRes.msg || ''}${remoteNote}`,
          ribbonTone: dec === 'bring' ? 'mint' : 'amber',
          ico: 'home',
          barLabel: 'Kebahagiaan',
          barValue: state.char.stats.kebahagiaan
        }
      });
    }));
    return true;
  }

  // === 7. PILIH TARGET SELINGKUH (18+) ===
  if (modal.type === 'partner_cheating_picker') {
    const partner = getPartner(state);
    if (!partner) { closeTemp(); return true; }
    const coworkers = (state.career?.coworkers || []).filter((c) => c && c.alive !== false && (c.age || 20) >= 18 && c.id !== partner.id);
    const hasCoworker = coworkers.length > 0;
    const exes = (state.npcs || []).filter((n) => n && n.group === 'exes' && n.alive && (n.age || 20) >= 18);
    root.innerHTML = `
      <div class="modal-backdrop" id="pch-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('alert', 15)} Selingkuh (18+)</div>
            <div class="modal-head-actions">${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}<button class="btn-sec" id="m-close">Batal</button></div>
          </div>
          <div class="panel-card" style="font-size:11.5px;color:var(--danger);margin-bottom:8px;">
            Peringatan: Menurunkan integritas & keimanan, memicu sifat <strong>Suka Berkelit</strong>, serta berisiko merusak hubungan, keluarga, harta (bila cerai), dan SP HRD kantor!
          </div>
          <div class="choice-stack">
            ${CHEATING_SOURCES.map((s) => {
              const disabled = s.id === 'coworker' && !hasCoworker;
              return `<button class="choice-btn ${disabled ? 'locked' : ''}" data-ch-src="${esc(s.id)}" ${disabled ? 'disabled' : ''}>
                <div class="choice-btn-row">
                  <span><strong>${esc(s.label)}</strong><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${esc(disabled ? 'Belum ada rekan kerja aktif.' : s.desc)}</div></span>
                  <span class="chev">${pxIcon('chev', 12)}</span>
                </div>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>`;
    root.querySelector('#m-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#pch-bd')?.addEventListener('click', (e) => { if (e.target.id === 'pch-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-ch-src]').forEach((b) => b.addEventListener('click', () => {
      const src = b.dataset.chSrc;
      const targetNpc = src === 'coworker' ? coworkers[0] : (src === 'ex' ? exes[0] : null);
      finishWithOutcome(attemptCheating(state, {
        sourceId: src,
        targetNpcId: targetNpc?.id || null,
        targetName: targetNpc?.name || null,
        targetAge: targetNpc?.age || 23
      }));
    }));
    return true;
  }

  // === 8. KONFRONTASI SELINGKUH PEMAIN (3 PILIHAN) ===
  if (modal.type === 'cheating_confrontation') {
    const affairName = modal.affairMeta?.affairName || 'orang lain';
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('bolt', 15)} Perselingkuhan Ketahuan!</div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:10px;">
            <strong>${esc(modal.partnerName || 'Pasanganmu')}</strong> memergoki hubungan gelapmu dengan <strong>${esc(affairName)}</strong>!
            ${modal.isMarried ? '<div style="color:var(--danger);font-size:11px;margin-top:4px;">Kabar ini juga sampai ke keluarga & mertua (reputasi keluarga merosot).</div>' : ''}
          </div>
          <div class="choice-stack">
            <button class="choice-btn" data-cc="apologize">
              <strong>1. Akui & Minta Maaf</strong>
              <div style="font-size:11px;color:var(--text-muted);">Peluang kesempatan kedua dengan kepercayaan anjlok (-40 s.d. -50) & pasangan bisa berubah posesif/emosional.</div>
            </button>
            <button class="choice-btn" data-cc="gaslight">
              <strong>2. Bantah / Gaslighting</strong>
              <div style="font-size:11px;color:var(--text-muted);">Peluang lolos sangat kecil. Bila gagal, langsung putus/cerai & reputasi keluarga/lingkungan jatuh!</div>
            </button>
            <button class="choice-btn" data-cc="leave_for_affair">
              <strong>3. Pilih Selingkuhan</strong>
              <div style="font-size:11px;color:var(--text-muted);">Putus/cerai (bagi harta 35% bila menikah) dan resmi jadian dengan ${esc(affairName)}.</div>
            </button>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-cc]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveCheatingConfrontation(state, b.dataset.cc, modal.affairMeta || {});
      if (state.modalQueue?.[0]?.type === 'cheating_confrontation') closeQueue(true);
      ctx.showActionOutcome(res);
    }));
    return true;
  }

  // === 9. KONFRONTASI SELINGKUH BALIK OLEH PASANGAN ===
  if (modal.type === 'partner_affair_confront') {
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('alert', 15)} Pengkhianatan Pasangan!</div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:10px;">
            Bukti tak terbantahkan menunjukkan <strong>${esc(modal.partnerName || 'Pasanganmu')}</strong> berselingkuh di belakangmu! Bagaimana keputusanmu?
          </div>
          <div class="choice-stack">
            <button class="choice-btn" data-pa="forgive_counsel">
              <strong>Maafkan & Konseling Pasangan</strong>
              <div style="font-size:11px;color:var(--text-muted);">Coba pulihkan hubungan lewat konseling berbayar (bila kas cukup).</div>
            </button>
            <button class="choice-btn" data-pa="confront">
              <strong>Konfrontasi Keras</strong>
              <div style="font-size:11px;color:var(--text-muted);">Hadapi langsung agar ia memutus kontak dengan orang ketiga.</div>
            </button>
            <button class="choice-btn" data-pa="break_up_divorce">
              <strong>${modal.isMarried ? 'Gugat Cerai' : 'Putus Hubungan'}</strong>
              <div style="font-size:11px;color:var(--text-muted);">Akhiri hubungan secara tegas${modal.isMarried ? ' (pembagian harta gana-gini berlaku)' : ''}.</div>
            </button>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-pa]').forEach((b) => b.addEventListener('click', () => {
      const res = resolvePartnerAffairEvent(state, b.dataset.pa);
      if (state.modalQueue?.[0]?.type === 'partner_affair_confront') closeQueue(true);
      ctx.showActionOutcome(res);
    }));
    return true;
  }

  // === 10. KONFRONTASI CEMBURU KARENA FLIRTING ===
  if (modal.type === 'flirt_confrontation') {
    const targetName = modal.targetName || 'orang lain';
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('bolt', 15)} Pasangan Cemburu!</div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:10px;">
            <strong>${esc(modal.partnerName || 'Pasanganmu')}</strong> memergoki kamu sedang menggoda <strong>${esc(targetName)}</strong>${modal.isLdr ? ' meski kalian sedang LDR' : ''}!
          </div>
          <div class="choice-stack">
            <button class="choice-btn" data-fc="apologize_cut">
              <strong>1. Minta Maaf & Jaga Jarak</strong>
              <div style="font-size:11px;color:var(--text-muted);">Kepercayaan turun ringan, hubungan tetap berlanjut.</div>
            </button>
            <button class="choice-btn" data-fc="deny">
              <strong>2. Ngeles / Bilang Cuma Bercanda</strong>
              <div style="font-size:11px;color:var(--text-muted);">Berisiko memperparah pertengkaran bila tidak dipercaya.</div>
            </button>
            <button class="choice-btn" data-fc="break_up">
              <strong>3. ${modal.isMarried ? 'Pilih Bercerai' : 'Akhiri Hubungan'}</strong>
              <div style="font-size:11px;color:var(--text-muted);">Berpisah baik-baik (atau cerai sesuai aturan harta).</div>
            </button>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-fc]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveFlirtConfrontation(state, b.dataset.fc, modal);
      if (state.modalQueue?.[0]?.type === 'flirt_confrontation') closeQueue(true);
      ctx.showActionOutcome(res);
    }));
    return true;
  }

  // === 11. KONFRONTASI ORANG TUA: KEHAMILAN / ANAK DI LUAR NIKAH ===
  if (modal.type === 'parent_pregnancy_confrontation') {
    const tone = modal.parentTone || 'demand_marriage';
    const otherParent = modal.otherParentId ? state.npcs.find((n) => n && n.id === modal.otherParentId) : null;
    const canMarry = Boolean(otherParent && otherParent.alive && (otherParent.age || 0) >= 18 && (state.char.age || 0) >= 18 && !getPartner(state));
    const intro = tone === 'angry'
      ? `Orang tuamu murka setelah mengetahui kelahiran <strong>${esc(modal.childName || 'anakmu')}</strong> di luar pernikahan!`
      : tone === 'accept'
        ? `Orang tuamu terkejut mendengar kabar <strong>${esc(modal.childName || 'anakmu')}</strong> di luar nikah, namun tetap siap mendampingimu.`
        : `Orang tuamu menuntut kejelasan dan tanggung jawab setelah kelahiran <strong>${esc(modal.childName || 'anakmu')}</strong> di luar pernikahan.`;
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('people', 15)} Konfrontasi Orang Tua</div>
          </div>
          <div class="panel-card" style="font-size:12px;margin-bottom:10px;">
            ${intro}
            ${modal.otherParentName ? `<div style="margin-top:4px;font-size:11px;color:var(--text-muted);">Bersama: <strong>${esc(modal.otherParentName)}</strong></div>` : ''}
          </div>
          <div class="choice-stack">
            ${canMarry ? `
              <button class="choice-btn" data-pp="accept_marry">
                <strong>1. Nikahi ${esc(otherParent.name)} & Legalkan Anak</strong>
                <div style="font-size:11px;color:var(--text-muted);">Status anak menjadi Resmi dan keluarga lega.</div>
              </button>
            ` : ''}
            <button class="choice-btn" data-pp="apologize_single">
              <strong>${canMarry ? '2.' : '1.'} Minta Maaf & Tanggung Jawab Sendiri</strong>
              <div style="font-size:11px;color:var(--text-muted);">Mengakui anak sebagai orang tua tunggal.</div>
            </button>
            <button class="choice-btn" data-pp="defiant">
              <strong>${canMarry ? '3.' : '2.'} Membantah / Tetap pada Pilihan</strong>
              <div style="font-size:11px;color:var(--text-muted);">Hubungan keluarga memanas (bisa diminta keluar rumah).</div>
            </button>
          </div>
        </div>
      </div>`;
    root.querySelectorAll('[data-pp]').forEach((b) => b.addEventListener('click', () => {
      const res = resolveParentPregnancyConfrontation(state, b.dataset.pp, modal);
      if (state.modalQueue?.[0]?.type === 'parent_pregnancy_confrontation') closeQueue(true);
      ctx.showActionOutcome(res);
    }));
    return true;
  }

  // === 12. APP KENCAN "MATCH SWIPE CARD" (SPRINT 8) ===
  if (modal.type === 'match_swipe_modal') {
    const hasPartner = Boolean(getPartner(state));
    if (!modal._candidate) {
      modal._candidate = generateMatchSwipeCandidate(state);
    }
    const cand = modal._candidate;
    const statusMsg = modal._lastMsg || '';
    root.innerHTML = `
      <div class="modal-backdrop" id="ms-bd">
        <div class="modal-box match-swipe-box">
          <div class="modal-head">
            <div class="modal-title">💘 JodohIn · Match Swipe</div>
            <div class="modal-head-actions">
              <button class="btn-sec" id="ms-close">Tutup</button>
            </div>
          </div>
          <div class="modal-scroll">
            ${hasPartner ? `
              <div class="panel-card" style="text-align:center;padding:16px;">
                <div style="font-weight:800;margin-bottom:4px;">Kamu Sudah Memiliki Pasangan Aktif</div>
                <div style="font-size:12px;color:var(--text-muted);">Setialah dengan pasanganmu saat ini. Profil baru di JodohIn dinonaktifkan.</div>
              </div>
            ` : `
              ${statusMsg ? `<div class="panel-card" style="margin-bottom:8px;padding:7px 10px;font-size:12px;border-color:var(--accent);">${esc(statusMsg)}</div>` : ''}
              <div class="match-card">
                <div class="match-card-hero" style="background-image:linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.82) 100%), url('${esc(cand.bgUrl)}');">
                  <span class="match-compat-pill">Cocok ${cand.compatibility}%</span>
                  <div class="match-avatar-frame">
                    <canvas id="match-avatar-cv" width="96" height="96"></canvas>
                  </div>
                  <div class="match-hero-info">
                    <div class="match-name">${esc(cand.name)}, ${cand.age}</div>
                    <div class="match-meta">💼 ${esc(cand.job)} · 📍 ${esc(cand.cityName)}</div>
                  </div>
                </div>
                <div class="match-card-body">
                  <div class="match-bio">"${esc(cand.bio)}"</div>
                  <div class="match-tags">
                    <span class="tag-pill cyan">${esc(cand.religion)}</span>
                    <span class="tag-pill mint">${esc(rp(cand.monthlySalary || 0))}/bln</span>
                  </div>
                </div>
              </div>
              <div class="match-swipe-actions">
                <button type="button" class="match-btn is-pass" id="ms-pass">✕ Lewati</button>
                <button type="button" class="match-btn is-like" id="ms-like">♥ Suka</button>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
    const cv = root.querySelector('#match-avatar-cv');
    if (cv && cand) drawPixelAvatar(cv, cand);
    root.querySelector('#ms-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#ms-pass')?.addEventListener('click', () => {
      swipeMatchCandidate(state, cand, 'pass');
      modal._candidate = generateMatchSwipeCandidate(state);
      modal._lastMsg = `Melewati ${cand.name}. Ini kandidat berikutnya!`;
      ctx.openModal(modal, { replace: true });
    });
    root.querySelector('#ms-like')?.addEventListener('click', () => {
      const res = swipeMatchCandidate(state, cand, 'like');
      if (res?.matched) {
        ctx.save();
        ctx.showActionOutcome(res);
      } else {
        modal._candidate = generateMatchSwipeCandidate(state);
        modal._lastMsg = res?.msg || 'Belum cocok, coba geser kandidat lain!';
        ctx.openModal(modal, { replace: true });
      }
    });
    return true;
  }

  // === 13. MUDIK / KUNJUNGI KONTAK BEDA KOTA ATAU NEGARA (SPRINT 8) ===
  if (modal.type === 'mudik_visit_modal') {
    const targets = getDistantRelativesForMudik(state);
    root.innerHTML = `
      <div class="modal-backdrop" id="mk-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">🚆 Mudik &amp; Kunjungi Kontak</div>
            <div class="modal-head-actions">
              <button class="btn-sec" id="mk-close">Tutup</button>
            </div>
          </div>
          <div class="modal-scroll">
            ${targets.length === 0 ? `
              <div class="panel-card" style="font-size:12.5px;color:var(--text-muted);">
                Saat ini orang tua dan pasanganmu masih berada di kota/negara yang sama denganmu. Fitur Mudik otomatis aktif saat kamu merantau ke kota atau negara berbeda (LDR).
              </div>
            ` : `
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
                Kunjungi orang tua atau pasangan yang sedang terpisah jarak (beda kota / LDR lintas negara):
              </div>
              <div class="choice-stack">
                ${targets.map((t) => `
                  <button type="button" class="choice-btn" data-mudik-id="${esc(t.npc.id)}">
                    <div class="choice-btn-row">
                      <span>
                        <strong>${esc(getNpcCallName(state, t.npc))} (${esc(t.npc.role)})</strong>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                          📍 ${esc(t.destLabel)} · ${t.crossCountry ? 'Penerbangan Internasional' : 'Perjalanan Antar Kota'}
                        </div>
                      </span>
                      <span class="tag-pill mint">${esc(rp(t.cost))}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
    root.querySelector('#mk-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelectorAll('[data-mudik-id]').forEach((b) => b.addEventListener('click', () => {
      const res = visitDistantContact(state, b.dataset.mudikId);
      if (res?.ok) {
        ctx.save();
        ctx.showActionOutcome(res);
      } else if (res?.msg) {
        ctx.toast(res.msg);
      }
    }));
    return true;
  }

  // === 14. HUB ANAK & CUCU (RELASI-2 ALA POCKETLIFE) ===
  if (modal.type === 'children_hub_modal') {
    const allNpcs = Array.isArray(state.npcs) ? state.npcs : [];
    const children = allNpcs.filter((n) => n && (n.group === 'children' || n.group === 'step_children'));
    const grandchildren = allNpcs.filter((n) => n && n.group === 'grandchildren');
    const livingAll = [...children, ...grandchildren].filter((n) => n.alive);
    const avgCloseness = livingAll.length
      ? Math.round(livingAll.reduce((sum, n) => sum + Number(n.closeness ?? 50), 0) / livingAll.length)
      : 0;
    const inJail = isInPrison(state);
    const canGiveMoney = !inJail && (state.char?.age || 0) >= 12;

    const getStageLabel = (n) => {
      if (!n.alive) return `Almarhum (${n.causeOfDeath || 'Wafat'})`;
      const a = Number(n.age || 0);
      if (n.job && !/^warga$/i.test(String(n.job).trim())) return n.job;
      if (a < 4) return 'Balita';
      if (a < 6) return 'PAUD / TK';
      if (a < 12) return 'Pelajar SD';
      if (a < 15) return 'Pelajar SMP';
      if (a < 18) return 'Pelajar SMA/SMK';
      if (a < 22) return 'Mahasiswa / Dewasa Muda';
      return n.job || 'Dewasa Mandiri';
    };

    const getMaritalInfo = (n) => {
      if (!n.alive) return { label: 'Wafat', tone: '' };
      if (n.npcMarried || n.married) {
        return {
          label: n.spouseName ? `Menikah · ${n.spouseName}` : 'Sudah Menikah',
          tone: 'mint'
        };
      }
      if ((n.age || 0) >= 18) return { label: 'Belum Menikah', tone: 'cyan' };
      return { label: 'Masa Tumbuh', tone: '' };
    };

    const barTone = (v) => (v <= 20 ? 'var(--stat-red)' : v <= 45 ? 'var(--stat-amber)' : 'var(--stat-green)');

    const renderDescendantCard = (n) => {
      const stage = getStageLabel(n);
      const marital = getMaritalInfo(n);
      const closeVal = Math.max(0, Math.min(100, Math.round(Number(n.closeness ?? 50))));
      return `
        <div class="chub-card ${n.alive ? '' : 'is-late'}">
          <div class="chub-top">
            <div class="avatar-frame sm"><canvas data-chub-av="${esc(n.id)}"></canvas></div>
            <div class="chub-info">
              <div class="chub-name-row">
                <strong class="chub-name">${esc(n.name)}</strong>
                <span class="tag-pill">${esc(n.role || 'Anak')} · ${n.age} th</span>
              </div>
              <div class="chub-sub">${esc(stage)}${n.otherParentName ? ` · Bersama ${esc(n.otherParentName)}` : ''}</div>
              <div class="chub-tags">
                <span class="tag-pill ${esc(marital.tone)}">${esc(marital.label)}</span>
                ${n.trait ? `<span class="tag-pill">${esc(String(n.trait))}</span>` : ''}
              </div>
            </div>
          </div>
          ${n.alive ? `
            <div class="chub-bar-row">
              <span class="chub-bar-lbl">Kedekatan</span>
              <div class="mini-bar chub-bar"><div class="mini-fill" style="width:${closeVal}%;background:${barTone(closeVal)};"></div></div>
              <span class="chub-bar-num">${closeVal}%</span>
            </div>
            <div class="chub-actions">
              <button type="button" class="btn-sec chub-btn" data-chub-open="${esc(n.id)}">Interaksi</button>
              <button type="button" class="btn-sec chub-btn is-money" data-chub-money="${esc(n.id)}" ${canGiveMoney ? '' : 'disabled'}>Beri Uang Saku</button>
            </div>
          ` : ''}
        </div>
      `;
    };

    root.innerHTML = `
      <div class="modal-backdrop" id="chub-bd">
        <div class="modal-box">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('people', 15)} Hub Anak &amp; Cucu</div>
            <div class="modal-head-actions">
              ${modal._backModal ? '<button class="btn-sec" id="m-back">Kembali</button>' : ''}
              <button class="btn-sec" id="chub-close">Tutup</button>
            </div>
          </div>
          <div class="chub-kpi-row">
            <div class="chub-kpi"><div class="chub-kpi-k">Anak</div><div class="chub-kpi-v">${children.filter((x) => x.alive).length}/${children.length}</div></div>
            <div class="chub-kpi"><div class="chub-kpi-k">Cucu</div><div class="chub-kpi-v">${grandchildren.filter((x) => x.alive).length}/${grandchildren.length}</div></div>
            <div class="chub-kpi"><div class="chub-kpi-k">Rata-rata Dekat</div><div class="chub-kpi-v">${avgCloseness}%</div></div>
          </div>
          <div class="modal-scroll">
            ${children.length === 0 && grandchildren.length === 0 ? `
              <div class="panel-card" style="font-size:12px;color:var(--text-muted);text-align:center;">
                Kamu belum memiliki anak atau cucu saat ini.
              </div>
            ` : `
              ${children.length > 0 ? `
                <div class="chub-sec-title">Anak (${children.length})</div>
                <div class="chub-list">${children.map(renderDescendantCard).join('')}</div>
              ` : ''}
              ${grandchildren.length > 0 ? `
                <div class="chub-sec-title">Cucu (${grandchildren.length})</div>
                <div class="chub-list">${grandchildren.map(renderDescendantCard).join('')}</div>
              ` : ''}
            `}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-chub-av]').forEach((cv) => {
      const target = allNpcs.find((n) => n && n.id === cv.dataset.chubAv);
      if (target) {
        try { drawPixelAvatar(cv, target); } catch (_) { /* non-canvas env */ }
      }
    });
    root.querySelector('#chub-close')?.addEventListener('click', closeTempAndRefresh);
    root.querySelector('#m-back')?.addEventListener('click', goBack);
    root.querySelector('#chub-bd')?.addEventListener('click', (e) => { if (e.target.id === 'chub-bd') closeTempAndRefresh(); });
    root.querySelectorAll('[data-chub-open]').forEach((b) => b.addEventListener('click', () => {
      ctx.openModal({
        type: 'profile_npc',
        npcId: b.dataset.chubOpen,
        _backModal: { type: 'children_hub_modal' }
      });
    }));
    root.querySelectorAll('[data-chub-money]').forEach((b) => b.addEventListener('click', () => {
      const target = allNpcs.find((n) => n && n.id === b.dataset.chubMoney);
      if (!target || !target.alive) return;
      ctx.openModal({
        type: 'give_money_picker',
        npcId: target.id,
        npcName: getNpcCallName(state, target),
        _backModal: { type: 'children_hub_modal' }
      });
    }));
    return true;
  }

  return false;
}

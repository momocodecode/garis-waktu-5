// Dual-Device "Laptop OS" Mini Desktop Modal (Sprint 5 + HP-2)
// Menampilkan antarmuka Desktop OS Mini (wallpaper, taskbar tahun, 7 ikon desktop):
// 1. Email Kerja & Bisnis
// 2. Terminal Saham & Kripto (akses cepat ke Mini-Bursa IDX / Kripto)
// 3. Proyek Freelance & Coding (8 proyek bertingkat)
// 4. Dompet Dingin / Keamanan Aset
// 5. Retas / Info Gelap (dengan Micro-Puzzle Hex Bypass + Skip)
// 6. Minefield (Minesweeper Mini 6x6 interaktif)
// 7. Shredder (Hapus Jejak Digital)

import { eraCost, rp } from '../data/eras.js?v=v45';
import { LAPTOP_FREELANCE_PROJECTS, LAPTOP_DARKWEB_OPS } from '../data/phone-apps-data.js?v=v45';
import { currentYear, isInPrison } from '../engine/rules.js?v=v45';
import {
  getOwnedLaptopInfo,
  ensureLaptopState,
  getLaptopEmails,
  resolveLaptopEmail,
  runLaptopFreelanceProject,
  computeLaptopFreelanceSynergy,
  activateColdWalletSecurity,
  activateLaptopInternet,
  runLaptopShredder,
  runLaptopDarkwebOp,
  completeLaptopMinefield,
  getMarketNewsForPhone
} from '../engine/phone-engine.js?v=v45';
import { ensureMarketState, getMarketPortfolioSummary } from '../engine/finance-engine.js?v=v45';
import { esc } from './ui-config.js?v=v45';
import { playClick, playGood, playBad } from './sound-engine.js?v=v45';

let activeLaptopTimer = null;

export function stopLaptopLoops() {
  if (activeLaptopTimer) {
    clearInterval(activeLaptopTimer);
    activeLaptopTimer = null;
  }
}

function safeSound(fn) {
  try { fn(); } catch { /* ignore */ }
}

function readTalentVal(t) {
  if (t && typeof t === 'object') {
    const pot = Number(t.potential);
    const sk = Number(t.skill);
    if (Number.isFinite(pot) && Number.isFinite(sk)) return Math.round(pot * 0.5 + sk * 0.5);
    if (Number.isFinite(sk)) return sk;
    if (Number.isFinite(pot)) return pot;
    return 50;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : 50;
}

const HEX_CODE_POOL = ['A4', '7F', 'C2', '9E', '3B', 'D1', '5C', 'E8', '2A', 'F0', '6D', 'B7'];

function buildDarkwebHexPuzzle(op) {
  const pool = HEX_CODE_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const targetSeq = pool.slice(0, 4);
  const nodes = pool.slice(0, 6);
  for (let i = nodes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nodes[i], nodes[j]] = [nodes[j], nodes[i]];
  }
  return {
    opId: op.id,
    opTitle: op.title,
    targetSeq,
    nodes,
    matched: [],
    timeLeft: 10,
    mistakes: 0,
    lastErr: ''
  };
}

function buildMinefieldBoard(size = 6, minesCount = 5) {
  const total = size * size;
  const mines = new Set();
  while (mines.size < minesCount) {
    mines.add(Math.floor(Math.random() * total));
  }
  const cells = [];
  for (let i = 0; i < total; i++) {
    const r = Math.floor(i / size);
    const c = i % size;
    let adj = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && mines.has(nr * size + nc)) {
          adj += 1;
        }
      }
    }
    cells.push({
      idx: i,
      isMine: mines.has(i),
      adj,
      revealed: false,
      flagged: false
    });
  }
  return {
    size,
    minesCount,
    cells,
    flagMode: false,
    status: 'playing', // 'playing' | 'won' | 'lost'
    rewardClaimed: false,
    elapsed: 0
  };
}

function floodRevealMinefield(board, startIdx) {
  const { size, cells } = board;
  const queue = [startIdx];
  const visited = new Set();
  while (queue.length > 0) {
    const idx = queue.shift();
    if (visited.has(idx)) continue;
    visited.add(idx);
    const cell = cells[idx];
    if (!cell || cell.revealed || cell.flagged || cell.isMine) continue;
    cell.revealed = true;
    if (cell.adj === 0) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const ni = nr * size + nc;
            if (!visited.has(ni) && !cells[ni].revealed && !cells[ni].isMine) {
              queue.push(ni);
            }
          }
        }
      }
    }
  }
}

export function renderLaptopModal(root, modal, state, ctx, { closeTemp }) {
  if (!modal || !String(modal.type || '').startsWith('laptop_')) return false;
  stopLaptopLoops();

  const year = currentYear(state);
  const age = state.char?.age || 0;
  const own = getOwnedLaptopInfo(state);
  const lp = ensureLaptopState(state);
  const imprisoned = isInPrison(state);

  if (!own.owned || imprisoned) {
    root.innerHTML = `
      <div class="modal-backdrop" id="lp-bd">
        <div class="modal-card laptop-os-window">
          <div class="laptop-titlebar">
            <span class="laptop-dots"><i></i><i></i><i></i></span>
            <span class="laptop-win-title">Laptop OS · Tidak Tersedia</span>
            <button type="button" class="laptop-close-btn" id="lp-close" aria-label="Tutup">×</button>
          </div>
          <div class="laptop-screen-body" style="padding:18px;text-align:center;">
            <div style="font-size:30px;margin-bottom:6px;">💻</div>
            <h3 style="margin:0 0 6px;font-size:15px;">${imprisoned ? 'Perangkat Disita Sementara' : 'Belum Memiliki Laptop / PC'}</h3>
            <p style="font-size:12px;color:var(--text-muted);margin:0 0 12px;">
              ${imprisoned
                ? 'Akses Laptop OS tidak tersedia selama menjalani masa tahanan.'
                : 'Beli Laptop atau PC di Toko Elektronik atau aplikasi BelanjaAja untuk membuka Desktop OS Mini.'}
            </p>
            ${!imprisoned ? `<button type="button" class="btn-primary" id="lp-go-shop">Buka Toko Elektronik</button>` : ''}
          </div>
        </div>
      </div>
    `;
    root.querySelector('#lp-close')?.addEventListener('click', closeTemp);
    root.querySelector('#lp-bd')?.addEventListener('click', (e) => { if (e.target.id === 'lp-bd') closeTemp(); });
    root.querySelector('#lp-go-shop')?.addEventListener('click', () => ctx.navigateTo({
      tab: 'assets',
      openModal: { type: 'shop_store', storeId: 'toko_elektronik', subCat: 'laptop' }
    }));
    return true;
  }

  const activeApp = modal.app || 'desktop';
  const emails = getLaptopEmails(state);
  const unreadMailCount = emails.filter((m) => !m.resolved).length;
  const freelanceUsed = state.quotas?.phone?.laptopFreelance || 0;
  const darkOpsUsed = state.quotas?.phone?.laptopDarkOp || 0;
  const shredderUsed = state.quotas?.phone?.laptopShredder || 0;
  const heatVal = Math.max(0, Math.round(Number(state.underworld?.heat || 0)));

  const isOnline = Boolean(state.phone?.internetActive);
  const netCost = eraCost(360000, year);

  const openApp = (appName) => {
    stopLaptopLoops();
    if (appName !== 'darkweb') ctx._darkwebPuzzle = null;
    ctx.tempModal = { type: 'laptop_desktop', app: appName };
    renderLaptopModal(root, ctx.tempModal, state, ctx, { closeTemp });
  };

  const renderOfflineNetBanner = () => {
    if (isOnline) return '';
    return `
      <div class="laptop-feedback is-err" style="flex-direction:column;align-items:stretch;gap:6px;">
        <span>📡 Koneksi internet sedang mati. Aktifkan paket internet setahun agar proyek &amp; operasi online di Laptop bisa berjalan.</span>
        <button type="button" class="btn-primary laptop-sm-btn" id="lp-enable-internet" style="width:100%;">
          Aktifkan Paket Internet &amp; Lanjut (${esc(rp(netCost))})
        </button>
      </div>
    `;
  };

  const renderFeedbackBanner = () => {
    const fb = ctx._laptopFeedback;
    if (!fb || !fb.msg) return '';
    return `
      <div class="laptop-feedback ${fb.ok ? 'is-ok' : 'is-err'}">
        <span>${esc(fb.msg)}</span>
        <button type="button" class="laptop-fb-x" id="lp-fb-close">×</button>
      </div>
    `;
  };

  let appBodyHtml = '';
  let windowTitle = `${own.deviceName} · NusantaraOS`;

  if (activeApp === 'desktop') {
    const icons = [
      { id: 'email', icon: '📧', label: 'Email Kerja & Bisnis', badge: unreadMailCount, tone: 'blue' },
      { id: 'terminal', icon: '📈', label: 'Terminal Saham & Kripto', badge: 0, tone: 'emerald' },
      { id: 'freelance', icon: '💻', label: 'Freelance & Coding', badge: Math.max(0, 3 - freelanceUsed), tone: 'violet' },
      { id: 'security', icon: '🛡️', label: 'Dompet Dingin', badge: lp.coldWalletActive ? 'ON' : '!', tone: lp.coldWalletActive ? 'mint' : 'amber' },
      { id: 'darkweb', icon: '🕶️', label: 'Retas / Info Gelap', badge: 0, tone: 'dark' },
      { id: 'minefield', icon: '💣', label: 'Minefield Mini', badge: 0, tone: 'slate' },
      { id: 'shredder', icon: '🧹', label: 'Shredder (Hapus Jejak)', badge: heatVal > 0 ? `${heatVal}%` : 0, tone: 'rose' }
    ];

    appBodyHtml = `
      <div class="laptop-wallpaper">
        ${renderFeedbackBanner()}
        <div class="laptop-welcome-chip">
          <span><strong>${esc(own.deviceName)}</strong> · Performa ${own.perfScore}/100</span>
          <span>${lp.coldWalletActive ? '🛡️ Cold Wallet Aktif' : '⚠️ Belum 2FA'}</span>
        </div>
        <div class="laptop-desktop-grid">
          ${icons.map((ic) => `
            <button type="button" class="laptop-icon-btn tone-${ic.tone}" data-lp-app="${ic.id}">
              <span class="laptop-icon-glyph">${ic.icon}</span>
              <span class="laptop-icon-lbl">${esc(ic.label)}</span>
              ${ic.badge ? `<span class="laptop-icon-badge ${ic.badge === 'ON' ? 'is-on' : ''}">${esc(ic.badge)}</span>` : ''}
            </button>
          `).join('')}
        </div>
        <div class="laptop-desktop-tip">
          Pilih ikon aplikasi untuk kerja remote, pantau pasar modal, hapus jejak digital, amankan kripto, atau rehat main Minefield.
        </div>
      </div>
    `;
  } else if (activeApp === 'email') {
    windowTitle = 'Email Kerja & Bisnis';
    appBodyHtml = `
      <div class="laptop-app-pane">
        ${renderFeedbackBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>Kotak Masuk (${unreadMailCount} aktif)</strong>
            <div class="laptop-pane-sub">Tawaran proyek, info beasiswa, evaluasi HRD &amp; kemitraan bisnis.</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>
        <div class="laptop-list">
          ${emails.length === 0 ? `<div class="laptop-empty">Kotak masuk kosong tahun ini.</div>` : emails.map((m) => `
            <div class="laptop-card ${m.resolved ? 'is-done' : ''}">
              <div class="laptop-card-top">
                <span class="laptop-sender">${esc(m.sender)}</span>
                <span class="tag-pill ${m.resolved ? '' : 'mint'}">${m.resolved ? 'Selesai' : 'Baru'}</span>
              </div>
              <div class="laptop-card-title">${esc(m.subject)}</div>
              <p class="laptop-card-body">${esc(m.body)}</p>
              ${!m.resolved ? `
                <div class="laptop-btn-row">
                  <button type="button" class="btn-primary laptop-sm-btn" data-mail-act="accept" data-mail-id="${esc(m.id)}">Tindak Lanjuti</button>
                  <button type="button" class="btn-sec laptop-sm-btn" data-mail-act="archive" data-mail-id="${esc(m.id)}">Arsipkan</button>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (activeApp === 'terminal') {
    windowTitle = 'Terminal Saham & Kripto';
    ensureMarketState(state);
    const mkt = getMarketPortfolioSummary(state);
    const newsInfo = getMarketNewsForPhone(state);
    const stockArr = Array.isArray(mkt.stocks) ? mkt.stocks : Object.values(mkt.stocks || {});
    const cryptoArr = Array.isArray(mkt.crypto) ? mkt.crypto : Object.values(mkt.crypto || {});
    const topStocks = stockArr.slice(0, 4);
    const topCoins = cryptoArr.slice(0, 4);
    const sentLbl = newsInfo.cryptoSentiment === 'bull' ? 'Bull Market 🚀' : newsInfo.cryptoSentiment === 'bear' ? 'Bear Market 🐻' : 'Sideways';
    const canInvest = age >= 18;

    appBodyHtml = `
      <div class="laptop-app-pane is-terminal">
        ${renderFeedbackBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>Terminal Bursa IDX &amp; CoinScope</strong>
            <div class="laptop-pane-sub">Sentimen Kripto: <strong>${esc(sentLbl)}</strong> · Tahun ${year}</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        ${newsInfo.news?.length ? `
          <div class="laptop-term-news">
            <div class="laptop-term-lbl">SINYAL PASAR TAHUN INI</div>
            ${newsInfo.news.slice(0, 2).map((n) => `<div class="laptop-term-line">• ${esc(n.headline || n)}</div>`).join('')}
          </div>
        ` : ''}

        <div class="laptop-term-grid">
          <div class="laptop-term-box">
            <div class="laptop-term-lbl">IDX MINI-BURSA</div>
            ${topStocks.map((st) => {
              const hist = st.history || [];
              const prev = hist.length >= 2 ? hist[hist.length - 2] : st.price;
              const pct = prev > 0 ? Math.round(((st.price - prev) / prev) * 100) : 0;
              return `
                <div class="laptop-ticker-row">
                  <span><strong>${esc(st.code || st.ticker)}</strong></span>
                  <span>${esc(rp(st.price))}</span>
                  <span class="${pct >= 0 ? 'is-up' : 'is-dn'}">${pct >= 0 ? `+${pct}%` : `${pct}%`}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="laptop-term-box">
            <div class="laptop-term-lbl">COINSCOPE KRIPTO</div>
            ${topCoins.map((co) => {
              const hist = co.history || [];
              const prev = hist.length >= 2 ? hist[hist.length - 2] : co.price;
              const pct = prev > 0 ? Math.round(((co.price - prev) / prev) * 100) : 0;
              return `
                <div class="laptop-ticker-row">
                  <span><strong>${esc(co.code || co.ticker)}</strong></span>
                  <span>${esc(rp(co.price))}</span>
                  <span class="${pct >= 0 ? 'is-up' : 'is-dn'}">${pct >= 0 ? `+${pct}%` : `${pct}%`}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="laptop-btn-row" style="margin-top:8px;">
          <button type="button" class="btn-primary laptop-sm-btn" id="lp-jump-stocks" ${canInvest ? '' : 'disabled'}>Buka Mini-Bursa IDX</button>
          <button type="button" class="btn-sec laptop-sm-btn" id="lp-jump-crypto" ${canInvest ? '' : 'disabled'}>Buka Pasar Kripto</button>
        </div>
        ${!canInvest ? `<div class="laptop-pane-sub" style="margin-top:6px;">Eksekusi jual-beli saham &amp; kripto terbuka penuh mulai usia 18 tahun.</div>` : ''}
      </div>
    `;
  } else if (activeApp === 'freelance') {
    windowTitle = 'Proyek Freelance & Coding';
    const intel = Number(state.char?.stats?.kecerdasan || 50);
    const kreativitas = Number(state.char?.hidden?.kreativitas || 50);
    const logika = readTalentVal(state.char?.talents?.logika);
    const keteramp = readTalentVal(state.char?.talents?.keterampilan);
    const flRep = Math.max(0, Math.round(Number(state.career?.freelanceReputation || 0)));
    const remaining = Math.max(0, 3 - freelanceUsed);

    appBodyHtml = `
      <div class="laptop-app-pane">
        ${renderFeedbackBanner()}
        ${renderOfflineNetBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>Portal Freelance &amp; Coding</strong>
            <div class="laptop-pane-sub">Reputasi ${flRep}/100 · Cerdas ${intel} · Logika ${logika} · Skill ${keteramp} · Sisa ${remaining}/3.</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        <div class="laptop-list">
          ${LAPTOP_FREELANCE_PROJECTS.map((pr) => {
            const syn = computeLaptopFreelanceSynergy(state, pr);
            const estPay = eraCost(Math.round(pr.basePay * (0.85 + ((pr.skillFocus === 'kreativitas' ? kreativitas : intel) / 100) * 0.55) * (0.85 + (own.perfScore / 220)) * syn.mult), year);
            const needRep = (pr.minRep || 0) > 0 && flRep < pr.minRep;
            const needLogic = (pr.minLogic || 0) > 0 && logika < pr.minLogic;
            const needSkill = (pr.minSkill || 0) > 0 && keteramp < pr.minSkill;
            const locked = age < pr.minAge || intel < pr.minIntel || needRep || needLogic || needSkill || remaining <= 0;
            const reason = age < pr.minAge
              ? `Min ${pr.minAge} th`
              : intel < pr.minIntel
                ? `Cerdas ${pr.minIntel}`
                : needRep
                  ? `Rep ${pr.minRep}`
                  : needLogic
                    ? `Logika ${pr.minLogic}`
                    : needSkill
                      ? `Skill ${pr.minSkill}`
                      : remaining <= 0
                        ? 'Kuota Habis'
                        : '';
            const reqBits = [`Cerdas ${pr.minIntel}`];
            if (pr.minRep > 0) reqBits.push(`Rep ${pr.minRep}`);
            if (pr.minLogic > 0) reqBits.push(`Logika ${pr.minLogic}`);
            if (pr.minSkill > 0) reqBits.push(`Skill ${pr.minSkill}`);
            const tierCls = pr.tier === 'Principal' ? 'is-principal' : pr.tier === 'Senior' ? 'is-senior' : pr.tier === 'Menengah' ? 'is-mid' : 'is-entry';
            return `
              <div class="laptop-card">
                <div class="laptop-card-top">
                  <div class="laptop-card-title">
                    ${pr.tier ? `<span class="laptop-tier-badge ${tierCls}">${esc(pr.tier)}</span>` : ''}
                    ${esc(pr.title)}
                  </div>
                  <span class="tag-pill mint">~${esc(rp(estPay))}</span>
                </div>
                <p class="laptop-card-body">${esc(pr.desc)}</p>
                <div class="laptop-card-foot">
                  <span class="laptop-pane-sub">Min ${esc(reqBits.join(' · '))} · Sukses ${syn.successPct}%${syn.label ? ` · ${esc(syn.label)}` : ''} · Stres +${pr.stress}</span>
                  <button type="button" class="btn-primary laptop-sm-btn" data-lp-freelance="${esc(pr.id)}" ${locked ? 'disabled' : ''}>
                    ${locked ? esc(reason) : 'Kerjakan'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (activeApp === 'security') {
    windowTitle = 'Dompet Dingin & Keamanan Aset';
    const cost = eraCost(750000, year);
    appBodyHtml = `
      <div class="laptop-app-pane">
        ${renderFeedbackBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>Keamanan Aset Digital</strong>
            <div class="laptop-pane-sub">Lindungi rekening bank, e-wallet, dan kripto dari penipuan .apk.</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        <div class="laptop-sec-hero ${lp.coldWalletActive ? 'is-safe' : 'is-warn'}">
          <div style="font-size:28px;">${lp.coldWalletActive ? '🛡️' : '🔓'}</div>
          <div>
            <div style="font-weight:800;font-size:14px;">${lp.coldWalletActive ? 'Dompet Dingin & 2FA Aktif (100/100)' : 'Proteksi Dasar (35/100)'}</div>
            <div class="laptop-pane-sub">
              ${lp.coldWalletActive
                ? `Diaktifkan tahun ${lp.coldWalletActivatedYear || year}. Jika tidak sengaja mengklik file .apk penipu di ChatAja, firewall otomatis memblokir pengurasan saldo!`
                : 'Tanpa Dompet Dingin & 2FA, mengklik tautan/file .apk berbahaya bisa menguras hingga 45–60% saldo digitalmu.'}
            </div>
          </div>
        </div>

        ${!lp.coldWalletActive ? `
          <button type="button" class="btn-primary" style="width:100%;margin-top:10px;" id="lp-activate-cold">
            Aktifkan Dompet Dingin &amp; 2FA (${esc(rp(cost))})
          </button>
        ` : `
          <div class="laptop-card" style="margin-top:10px;">
            <div class="laptop-card-title">Status Proteksi Aktif</div>
            <p class="laptop-card-body">• Anti-Phishing .APK: <strong>AKTIF</strong><br>• Cold Storage Kripto: <strong>TERKUNCI AMAN</strong><br>• Bonus Pengurangan Risiko Jejak Digital: <strong>-5%</strong></p>
          </div>
        `}
      </div>
    `;
  } else if (activeApp === 'shredder') {
    windowTitle = 'Shredder · Penghancur Bukti';
    const logika = readTalentVal(state.char?.talents?.logika);
    const remShred = Math.max(0, 1 - shredderUsed);
    const canRunShredder = heatVal > 0 && remShred > 0;
    const heatTone = heatVal >= 65 ? 'is-danger' : heatVal >= 30 ? 'is-warn' : 'is-safe';

    appBodyHtml = `
      <div class="laptop-app-pane is-darkweb">
        ${renderFeedbackBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>🧹 Penghancur Bukti (Shredder)</strong>
            <div class="laptop-pane-sub">Hapus log, metadata, &amp; jejak digital secara mandiri tanpa biaya.</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        <div class="laptop-card is-dark-card">
          <div class="laptop-card-top">
            <div class="laptop-card-title">Status Jejak Digital (Heat Aparat)</div>
            <span class="tag-pill ${heatVal > 0 ? 'red' : 'mint'}">${heatVal}%</span>
          </div>
          <div class="laptop-shredder-meter">
            <div class="laptop-shredder-fill ${heatTone}" style="width:${Math.min(100, heatVal)}%;"></div>
          </div>
          <p class="laptop-card-body" style="margin-top:8px;">
            Bakat Logika: <strong>${logika}/100</strong> · Biaya: <strong>Rp 0</strong> · Kuota: <strong>${remShred}/1 tahun ini</strong>.<br>
            Berhasil menurunkan Heat aparat sebesar <strong>8–16%</strong> (risiko gagal sangat kecil bila Logika tinggi).
          </p>
          <button type="button" class="btn-primary" id="lp-run-shredder" style="width:100%;" ${canRunShredder ? '' : 'disabled'}>
            ${heatVal <= 0 ? 'Jejak Digital Sudah Bersih (Heat 0%)' : remShred <= 0 ? 'Kuota Shredder Tahun Ini Habis' : '🧹 Jalankan Shredder Sekarang (Rp 0)'}
          </button>
        </div>
      </div>
    `;
  } else if (activeApp === 'darkweb') {
    windowTitle = 'Terminal Gelap (Dunia Bawah)';
    const remaining = Math.max(0, 2 - darkOpsUsed);
    const intel = Number(state.char?.stats?.kecerdasan || 50);
    const puzzle = ctx._darkwebPuzzle;

    appBodyHtml = `
      <div class="laptop-app-pane is-darkweb">
        ${renderFeedbackBanner()}
        ${renderOfflineNetBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>root@shadow-node:~#</strong>
            <div class="laptop-pane-sub">Jalur ilegal berisiko tinggi · Sisa operasi ${remaining}/2 tahun ini.</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        ${puzzle ? `
          <div class="laptop-hex-stage">
            <div class="laptop-hex-head">
              <div>
                <div class="laptop-term-lbl">⚡ BYPASS FIREWALL · COCOKKAN 4 KODE HEX</div>
                <div class="laptop-pane-sub">Target: <strong>${esc(puzzle.opTitle)}</strong> · Menang = <strong>+15% peluang lolos</strong> &amp; bonus hasil!</div>
              </div>
              <span class="laptop-hex-timer ${puzzle.timeLeft <= 3 ? 'is-low' : ''}" id="lp-hex-timer">${puzzle.timeLeft} dtk</span>
            </div>

            <div class="laptop-hex-seq" aria-label="Urutan target 4 kode hex">
              ${puzzle.targetSeq.map((code, idx) => {
                const isDone = idx < puzzle.matched.length;
                const isCur = idx === puzzle.matched.length;
                return `<span class="laptop-hex-slot ${isDone ? 'is-done' : isCur ? 'is-cur' : ''}">${isDone ? '✓ ' : ''}${esc(code)}</span>`;
              }).join('')}
            </div>

            ${puzzle.lastErr ? `<div class="laptop-hex-err">${esc(puzzle.lastErr)}</div>` : ''}

            <div class="laptop-hex-grid">
              ${puzzle.nodes.map((code) => {
                const used = puzzle.matched.includes(code);
                return `
                  <button type="button" class="laptop-hex-node ${used ? 'is-used' : ''}" data-hex-code="${esc(code)}" ${used ? 'disabled' : ''}>
                    0x${esc(code)}
                  </button>
                `;
              }).join('')}
            </div>

            <div class="laptop-hex-actions">
              <button type="button" class="btn-danger laptop-sm-btn" id="lp-hex-skip">Eksekusi Instan (Skip)</button>
              <button type="button" class="btn-sec laptop-sm-btn" id="lp-hex-cancel">Batal</button>
            </div>
          </div>
        ` : `
          <div class="laptop-dark-warn">
            ⚠️ PERINGATAN: Aktivitas siber ilegal menurunkan Integritas &amp; jika terlacak aparat langsung divonis penjara + SKCK kotor permanen!
          </div>
          <button type="button" class="btn-sec" id="lp-jump-underworld" style="width:100%;margin-bottom:8px;">🕶️ Buka Dashboard Dunia Bawah (Sindikat &amp; Double Life)</button>

          <div class="laptop-list">
            ${LAPTOP_DARKWEB_OPS.map((op) => {
              const effRisk = Math.round(Math.max(0.10, op.risk - (intel - 50) * 0.002 - (lp.coldWalletActive ? 0.05 : 0)) * 100);
              const estLoot = eraCost(Math.round(op.lootBase * (0.9 + (own.perfScore / 250))), year);
              const locked = age < op.minAge || remaining <= 0;
              return `
                <div class="laptop-card is-dark-card">
                  <div class="laptop-card-top">
                    <div class="laptop-card-title">${esc(op.title)}</div>
                    <span class="tag-pill red">Risiko ${effRisk}%</span>
                  </div>
                  <p class="laptop-card-body">${esc(op.desc)}</p>
                  <div class="laptop-card-foot">
                    <span class="laptop-pane-sub">Potensi ${esc(rp(estLoot))} · Penjara ${op.prisonYears} th · Bypass -15% risiko</span>
                    <button type="button" class="btn-danger laptop-sm-btn" data-lp-dark="${esc(op.id)}" ${locked ? 'disabled' : ''}>
                      ${age < op.minAge ? `Min ${op.minAge} th` : remaining <= 0 ? 'Batas Habis' : 'Retas'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  } else if (activeApp === 'minefield') {
    windowTitle = 'Minefield (Minesweeper Mini)';
    if (!ctx._minefieldBoard) {
      ctx._minefieldBoard = buildMinefieldBoard(6, 5);
    }
    const board = ctx._minefieldBoard;
    const safeTotal = board.size * board.size - board.minesCount;
    const cleared = board.cells.filter((c) => c.revealed && !c.isMine).length;
    const flagsUsed = board.cells.filter((c) => c.flagged).length;

    appBodyHtml = `
      <div class="laptop-app-pane">
        ${renderFeedbackBanner()}
        <div class="laptop-pane-head">
          <div>
            <strong>Minefield 6×6</strong>
            <div class="laptop-pane-sub">Aman dibuka: ${cleared}/${safeTotal} · 🚩 ${flagsUsed}/${board.minesCount} · Menang total: ${lp.minefieldWins || 0}</div>
          </div>
          <button type="button" class="btn-sec laptop-back-btn" id="lp-go-desktop">Desktop</button>
        </div>

        <div class="minefield-toolbar">
          <button type="button" class="btn-sec laptop-sm-btn ${board.flagMode ? 'is-flag-active' : ''}" id="mf-toggle-flag">
            ${board.flagMode ? '🚩 Mode Bendera: AKTIF' : '🔍 Mode Buka Kotak'}
          </button>
          <span class="minefield-timer" id="mf-timer">${board.elapsed} dtk</span>
          <button type="button" class="btn-sec laptop-sm-btn" id="mf-reset">Ulang</button>
        </div>

        <div class="minefield-grid" style="grid-template-columns:repeat(${board.size}, minmax(0, 1fr));">
          ${board.cells.map((cell) => {
            let txt = '';
            let cls = 'minefield-cell';
            if (cell.revealed) {
              cls += ' is-open';
              if (cell.isMine) {
                cls += ' is-mine';
                txt = '💣';
              } else if (cell.adj > 0) {
                cls += ` n-${Math.min(4, cell.adj)}`;
                txt = String(cell.adj);
              }
            } else if (cell.flagged) {
              cls += ' is-flag';
              txt = '🚩';
            }
            return `<button type="button" class="${cls}" data-mf-idx="${cell.idx}" ${board.status !== 'playing' ? 'disabled' : ''}>${txt}</button>`;
          }).join('')}
        </div>

        ${board.status !== 'playing' ? `
          <div class="laptop-feedback ${board.status === 'won' ? 'is-ok' : 'is-err'}" style="margin-top:8px;">
            <span>${board.status === 'won' ? '🎉 Papan bersih! Stres turun & kecerdasan meningkat!' : '💥 Kena ranjau! Sesi santai tetap membantu menyegarkan pikiran.'}</span>
          </div>
        ` : `<div class="laptop-pane-sub" style="margin-top:6px;text-align:center;">Buka semua kotak aman tanpa menyentuh ranjau untuk menurunkan stres &amp; melatih logika.</div>`}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="modal-backdrop" id="lp-bd">
      <div class="modal-card laptop-os-window" role="dialog" aria-modal="true" aria-label="${esc(windowTitle)}">
        <div class="laptop-titlebar">
          <span class="laptop-dots"><i></i><i></i><i></i></span>
          <span class="laptop-win-title">${esc(windowTitle)}</span>
          <button type="button" class="laptop-close-btn" id="lp-close" aria-label="Tutup Laptop">×</button>
        </div>

        <div class="laptop-screen-body">
          ${appBodyHtml}
        </div>

        <div class="laptop-taskbar">
          <button type="button" class="laptop-start-btn" id="lp-taskbar-home">⊞ Desktop</button>
          <span class="laptop-taskbar-meta">Tahun ${year} · ${age} th · ${lp.coldWalletActive ? '🛡️ Aman · ' : ''}${isOnline ? '🌐 Online' : '📡 Offline'}</span>
        </div>
      </div>
    </div>
  `;

  // Bind common chrome
  const handleClose = () => {
    stopLaptopLoops();
    ctx._laptopFeedback = null;
    ctx._darkwebPuzzle = null;
    closeTemp();
  };
  root.querySelector('#lp-close')?.addEventListener('click', handleClose);
  root.querySelector('#lp-bd')?.addEventListener('click', (e) => { if (e.target.id === 'lp-bd') handleClose(); });
  root.querySelector('#lp-taskbar-home')?.addEventListener('click', () => { ctx._laptopFeedback = null; ctx._darkwebPuzzle = null; openApp('desktop'); });
  root.querySelector('#lp-go-desktop')?.addEventListener('click', () => { ctx._laptopFeedback = null; ctx._darkwebPuzzle = null; openApp('desktop'); });
  root.querySelector('#lp-fb-close')?.addEventListener('click', () => {
    ctx._laptopFeedback = null;
    root.querySelector('.laptop-feedback')?.remove();
  });

  // Bind Desktop icons
  root.querySelectorAll('[data-lp-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      safeSound(playClick);
      ctx._laptopFeedback = null;
      openApp(btn.dataset.lpApp);
    });
  });

  // Bind Email actions
  root.querySelectorAll('[data-mail-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = resolveLaptopEmail(state, btn.dataset.mailId, btn.dataset.mailAct);
      ctx._laptopFeedback = { ok: Boolean(res?.ok), msg: res?.msg || '' };
      if (res?.ok) { safeSound(playGood); ctx.save(); }
      else safeSound(playBad);
      openApp('email');
    });
  });

  // Bind Terminal quick jumps
  root.querySelector('#lp-jump-stocks')?.addEventListener('click', () => {
    stopLaptopLoops();
    ctx.openModal({ type: 'investments_modal', _invTab: 'saham' });
  });
  root.querySelector('#lp-jump-crypto')?.addEventListener('click', () => {
    stopLaptopLoops();
    ctx.openModal({ type: 'investments_modal', _invTab: 'kripto' });
  });

  // Helper eksekusi Darkweb Op (baik via Bypass Puzzle menang, Skip, maupun 1-klik internet)
  const executeDarkwebOp = (opId, puzzleWon = false) => {
    stopLaptopLoops();
    ctx._darkwebPuzzle = null;
    const dRes = runLaptopDarkwebOp(state, opId, { puzzleWon });
    if (dRes?.needInternet) {
      ctx._pendingLaptopAction = { kind: 'darkweb', id: opId };
    } else {
      ctx._pendingLaptopAction = null;
    }
    if (dRes?.caught) {
      ctx._laptopFeedback = null;
      ctx.save();
      ctx.showActionOutcome(dRes);
      return;
    }
    ctx._laptopFeedback = { ok: Boolean(dRes?.ok), needInternet: Boolean(dRes?.needInternet), msg: dRes?.msg || '' };
    if (dRes?.ok) { safeSound(playGood); ctx.save(); ctx.toast(dRes.msg, { inline: true }); }
    else safeSound(playBad);
    openApp('darkweb');
  };

  // Bind 1-klik Aktifkan Paket Internet & Lanjut
  root.querySelector('#lp-enable-internet')?.addEventListener('click', () => {
    const netRes = activateLaptopInternet(state);
    if (!netRes?.ok) {
      safeSound(playBad);
      ctx._laptopFeedback = { ok: false, msg: netRes?.msg || 'Gagal mengaktifkan paket internet.' };
      openApp(activeApp);
      return;
    }
    safeSound(playGood);
    ctx.save();
    const pending = ctx._pendingLaptopAction;
    ctx._pendingLaptopAction = null;
    if (pending && pending.kind === 'freelance' && activeApp === 'freelance') {
      const fRes = runLaptopFreelanceProject(state, pending.id);
      ctx._laptopFeedback = { ok: Boolean(fRes?.ok), msg: fRes?.msg || netRes.msg };
      if (fRes?.ok) { ctx.save(); ctx.toast(fRes.msg, { inline: true }); }
      else safeSound(playBad);
      openApp('freelance');
      return;
    }
    if (pending && pending.kind === 'darkweb' && activeApp === 'darkweb') {
      const opObj = LAPTOP_DARKWEB_OPS.find((o) => o.id === pending.id);
      if (opObj) {
        ctx._laptopFeedback = { ok: true, msg: `${netRes.msg} Selesaikan Bypass Hex atau pilih Eksekusi Instan.` };
        ctx._darkwebPuzzle = buildDarkwebHexPuzzle(opObj);
        openApp('darkweb');
        return;
      }
      executeDarkwebOp(pending.id, false);
      return;
    }
    ctx._laptopFeedback = { ok: true, msg: netRes.msg };
    ctx.toast(netRes.msg, { inline: true });
    openApp(activeApp);
  });

  // Bind Freelance projects
  root.querySelectorAll('[data-lp-freelance]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = runLaptopFreelanceProject(state, btn.dataset.lpFreelance);
      if (res?.needInternet) {
        ctx._pendingLaptopAction = { kind: 'freelance', id: btn.dataset.lpFreelance };
      } else {
        ctx._pendingLaptopAction = null;
      }
      ctx._laptopFeedback = { ok: Boolean(res?.ok), needInternet: Boolean(res?.needInternet), msg: res?.msg || '' };
      if (res?.ok) { safeSound(playGood); ctx.save(); ctx.toast(res.msg, { inline: true }); }
      else safeSound(playBad);
      openApp('freelance');
    });
  });

  // Bind Cold Wallet security
  root.querySelector('#lp-activate-cold')?.addEventListener('click', () => {
    const res = activateColdWalletSecurity(state);
    ctx._laptopFeedback = { ok: Boolean(res?.ok), msg: res?.msg || '' };
    if (res?.ok) { safeSound(playGood); ctx.save(); ctx.toast(res.msg, { inline: true }); }
    else safeSound(playBad);
    openApp('security');
  });

  // Bind Shredder (Hapus Jejak)
  root.querySelector('#lp-run-shredder')?.addEventListener('click', () => {
    const res = runLaptopShredder(state);
    ctx._laptopFeedback = { ok: Boolean(res?.ok && res?.success !== false), msg: res?.msg || '' };
    if (res?.ok) {
      safeSound(res.success ? playGood : playBad);
      ctx.save();
      ctx.toast(res.msg, { inline: true });
    } else {
      safeSound(playBad);
    }
    openApp('shredder');
  });

  // Bind Darkweb ops, Micro-Puzzle Hex & jump to Underworld Dashboard
  root.querySelector('#lp-jump-underworld')?.addEventListener('click', () => {
    stopLaptopLoops();
    ctx._darkwebPuzzle = null;
    ctx.openModal({ type: 'underworld_dashboard' });
  });
  root.querySelectorAll('[data-lp-dark]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const opId = btn.dataset.lpDark;
      if (!state.phone?.internetActive) {
        executeDarkwebOp(opId, false);
        return;
      }
      const opObj = LAPTOP_DARKWEB_OPS.find((o) => o.id === opId);
      if (!opObj) {
        executeDarkwebOp(opId, false);
        return;
      }
      safeSound(playClick);
      ctx._laptopFeedback = null;
      ctx._darkwebPuzzle = buildDarkwebHexPuzzle(opObj);
      openApp('darkweb');
    });
  });

  if (activeApp === 'darkweb' && ctx._darkwebPuzzle) {
    const puzzle = ctx._darkwebPuzzle;
    activeLaptopTimer = setInterval(() => {
      if (!ctx._darkwebPuzzle || ctx._darkwebPuzzle !== puzzle) {
        stopLaptopLoops();
        return;
      }
      puzzle.timeLeft -= 1;
      const tEl = root.querySelector('#lp-hex-timer');
      if (tEl) {
        tEl.textContent = `${Math.max(0, puzzle.timeLeft)} dtk`;
        if (puzzle.timeLeft <= 3) tEl.classList.add('is-low');
      }
      if (puzzle.timeLeft <= 0) {
        stopLaptopLoops();
        executeDarkwebOp(puzzle.opId, false);
      }
    }, 1000);

    root.querySelector('#lp-hex-skip')?.addEventListener('click', () => {
      safeSound(playClick);
      executeDarkwebOp(puzzle.opId, false);
    });
    root.querySelector('#lp-hex-cancel')?.addEventListener('click', () => {
      stopLaptopLoops();
      ctx._darkwebPuzzle = null;
      safeSound(playClick);
      openApp('darkweb');
    });
    root.querySelectorAll('[data-hex-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.hexCode;
        const expected = puzzle.targetSeq[puzzle.matched.length];
        if (picked === expected) {
          puzzle.matched.push(picked);
          puzzle.lastErr = '';
          safeSound(playClick);
          if (puzzle.matched.length >= puzzle.targetSeq.length) {
            safeSound(playGood);
            executeDarkwebOp(puzzle.opId, true);
            return;
          }
          openApp('darkweb');
        } else {
          puzzle.mistakes += 1;
          puzzle.timeLeft = Math.max(1, puzzle.timeLeft - 1);
          puzzle.lastErr = `Node 0x${picked} salah! Cari 0x${expected} (-1 dtk).`;
          safeSound(playBad);
          openApp('darkweb');
        }
      });
    });
  }

  // Bind Minefield
  if (activeApp === 'minefield' && ctx._minefieldBoard) {
    const board = ctx._minefieldBoard;
    if (board.status === 'playing') {
      activeLaptopTimer = setInterval(() => {
        if (!ctx._minefieldBoard || ctx._minefieldBoard.status !== 'playing') {
          stopLaptopLoops();
          return;
        }
        ctx._minefieldBoard.elapsed += 1;
        const tEl = root.querySelector('#mf-timer');
        if (tEl) tEl.textContent = `${ctx._minefieldBoard.elapsed} dtk`;
      }, 1000);
    }

    root.querySelector('#mf-toggle-flag')?.addEventListener('click', () => {
      board.flagMode = !board.flagMode;
      safeSound(playClick);
      openApp('minefield');
    });

    root.querySelector('#mf-reset')?.addEventListener('click', () => {
      ctx._minefieldBoard = buildMinefieldBoard(6, 5);
      ctx._laptopFeedback = null;
      safeSound(playClick);
      openApp('minefield');
    });

    root.querySelectorAll('[data-mf-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (board.status !== 'playing') return;
        const idx = Number(btn.dataset.mfIdx);
        const cell = board.cells[idx];
        if (!cell || cell.revealed) return;

        if (board.flagMode) {
          cell.flagged = !cell.flagged;
          safeSound(playClick);
          openApp('minefield');
          return;
        }
        if (cell.flagged) return;

        if (cell.isMine) {
          cell.revealed = true;
          board.cells.forEach((c) => { if (c.isMine) c.revealed = true; });
          board.status = 'lost';
          safeSound(playBad);
          if (!board.rewardClaimed) {
            board.rewardClaimed = true;
            const cleared = board.cells.filter((c) => c.revealed && !c.isMine).length;
            const res = completeLaptopMinefield(state, { won: false, cellsCleared: cleared });
            if (res?.ok) {
              ctx._laptopFeedback = { ok: true, msg: res.msg };
              ctx.save();
            }
          }
          openApp('minefield');
          return;
        }

        floodRevealMinefield(board, idx);
        const safeLeft = board.cells.filter((c) => !c.isMine && !c.revealed).length;
        if (safeLeft === 0) {
          board.status = 'won';
          safeSound(playGood);
          if (!board.rewardClaimed) {
            board.rewardClaimed = true;
            const res = completeLaptopMinefield(state, { won: true, cellsCleared: board.size * board.size - board.minesCount });
            if (res?.ok) {
              ctx._laptopFeedback = { ok: true, msg: res.msg };
              ctx.save();
              ctx.toast(res.msg, { inline: true });
            }
          }
        } else {
          safeSound(playClick);
        }
        openApp('minefield');
      });
    });
  }

  return true;
}

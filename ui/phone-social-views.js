// Tampilan aplikasi native HP: Twt (X), Instagram, TikTok, Catatan/Kalender, dan Pengaturan HP
import { rp } from '../data/eras.js?v=v45';
import { PHONE_WALLPAPERS, TWT_POST_STYLES } from '../data/phone-apps-data.js?v=v45';
import {
  ensurePhoneState,
  getMedsosSummary,
  getOwnedPhonesList,
  getPhoneNotesSummary,
  getMarketNewsForPhone,
  setActivePhone,
  setPhoneWallpaper,
  setPhoneSkipLockscreen,
  markPhoneNotificationsRead,
  createNativeSocialAccount,
  publishNativeSocialPost,
  claimNativeSocialEndorse
} from '../engine/phone-engine.js?v=v45';

function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtCount(n) {
  const num = Math.max(0, Math.round(Number(n) || 0));
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.0', '')}jt`;
  if (num >= 10_000) return `${(num / 1000).toFixed(1).replace('.0', '')}rb`;
  return num.toLocaleString('id-ID');
}

function handleName(state) {
  const raw = String(state?.char?.name || 'warga').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return `@${raw || 'warga'}`;
}

function renderCommentsHtml(comments = []) {
  if (!Array.isArray(comments) || comments.length === 0) return '';
  return `
    <div class="social-comments">
      ${comments.slice(0, 2).map((c) => `
        <div class="social-comment-row">
          <strong class="social-comment-user">${esc(c.user || '@warganet')}</strong>
          <span>${esc(c.text || '')}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function outcomeToneClass(outcome) {
  if (outcome === 'viral' || outcome === 'endorse') return 'is-ok';
  if (outcome === 'cancel' || outcome === 'doxxed' || outcome === 'uu_ite') return 'is-bad';
  return '';
}

function igTileGradient(idx, outcome) {
  if (outcome === 'cancel' || outcome === 'doxxed' || outcome === 'uu_ite') {
    return 'linear-gradient(145deg, #991B1B 0%, #450A0A 100%)';
  }
  const palette = [
    'linear-gradient(145deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
    'linear-gradient(145deg, #0EA5E9 0%, #6366F1 100%)',
    'linear-gradient(145deg, #10B981 0%, #0F766E 100%)',
    'linear-gradient(145deg, #F43F5E 0%, #FB923C 100%)',
    'linear-gradient(145deg, #6366F1 0%, #312E81 100%)',
    'linear-gradient(145deg, #EC4899 0%, #8B5CF6 100%)'
  ];
  return palette[Math.abs(idx) % palette.length];
}

function ttCardGradient(idx, outcome) {
  if (outcome === 'cancel' || outcome === 'doxxed' || outcome === 'uu_ite') {
    return 'linear-gradient(165deg, #450A0A 0%, #1F2937 58%, #09090B 100%)';
  }
  const palette = [
    'linear-gradient(165deg, #0F172A 0%, #1E1B4B 52%, #0C4A6E 100%)',
    'linear-gradient(165deg, #111827 0%, #4C1D95 55%, #BE123C 100%)',
    'linear-gradient(165deg, #022C22 0%, #115E59 55%, #0F172A 100%)',
    'linear-gradient(165deg, #172554 0%, #1D4ED8 50%, #09090B 100%)'
  ];
  return palette[Math.abs(idx) % palette.length];
}

function socialLockedGateHtml({ title, desc, platformId, age, minAge = 13, hasAccount, access }) {
  if (!access.isSmartphone) {
    return `
      <div class="phone-lock-card">
        <h4 style="margin:0;">Butuh Smartphone</h4>
        <p class="phone-card-sub">Aplikasi ${esc(title)} hanya dapat dijalankan di perangkat smartphone Android atau iOS.</p>
      </div>
    `;
  }
  if (age < minAge) {
    return `
      <div class="phone-lock-card">
        <h4 style="margin:0;">Minimal Usia ${minAge} Tahun</h4>
        <p class="phone-card-sub">Akun ${esc(title)} baru bisa dibuat saat berusia ${minAge} tahun ke atas.</p>
      </div>
    `;
  }
  if (!hasAccount) {
    return `
      <div class="phone-lock-card">
        <h4 style="margin:0;">Belum Punya Akun ${esc(title)}</h4>
        <p class="phone-card-sub">${esc(desc)}</p>
        <button type="button" class="phone-btn phone-btn-primary" id="social-create-acc" data-plat="${esc(platformId)}" style="min-height:44px;width:100%;">Buat Akun ${esc(title)}</button>
      </div>
    `;
  }
  return '';
}

function gearBonusNote(state) {
  const cam = Number(state.phone?.cameraScore || 0);
  const hasDedicatedCam = (state.finance?.possessions || []).some((x) =>
    x && (x.subCategory === 'kamera' || x.itemId === 'gd_kamera' || x.itemId === 'cam_pocket' || x.itemId === 'cam_dslr_pro')
  );
  const hasLaptop = (state.finance?.possessions || []).some((x) =>
    x && (x.subCategory === 'laptop' || x.itemId === 'pc_workstation' || x.itemId === 'gd_laptop')
  );
  const parts = [`Kamera HP ${cam}%`];
  if (hasDedicatedCam) parts.push('Kamera Pro aktif');
  if (hasLaptop) parts.push('Perangkat edit aktif');
  return parts.join(' · ');
}

function postsLeftFor(state, platformId) {
  const used = Number(state.quotas?.act?.[`post_${platformId}`] || 0);
  return Math.max(0, 2 - used);
}

function endorseLeftFor(state) {
  const used = Number(state.quotas?.act?.social_endorse || 0);
  return Math.max(0, 1 - used);
}

export function renderPhoneSocialOrUtilityView({
  modalRoot,
  modal,
  state,
  ctx,
  year,
  access,
  badge,
  isJadul,
  deviceLabel,
  shellHtml,
  bindCommon,
  finishAction,
  feedbackHtml,
  quotaBannerHtml,
  appGlyph,
  renderPhoneModal
}) {
  const p = ensurePhoneState(state);
  const age = state.char?.age || 0;
  const isSmartphone = Boolean(access?.isSmartphone);
  const normalizedType = modal.type === 'phone_medsos' ? 'phone_twt' : modal.type;

  // === TWT (X) ===
  if (normalizedType === 'phone_twt') {
    markPhoneNotificationsRead(state, 'twt');
    const sm = getMedsosSummary(state);
    const acc = (sm.accounts || []).find((a) => a.id === 'x');
    const activeTab = ctx.twtTab || 'home';
    const xFeed = (sm.feed || []).filter((it) => it.platformId === 'x');
    const allFeed = sm.feed || [];
    const displayFeed = activeTab === 'profile' ? xFeed : allFeed;
    const postsLeft = postsLeftFor(state, 'x');
    const endorseLeft = endorseLeftFor(state);
    const mktFeed = getMarketNewsForPhone(state);
    const marketNews = mktFeed.news || [];

    const gateHtml = socialLockedGateHtml({
      title: 'Twt (X)',
      desc: 'Bagikan keseharian, thread edukasi, atau opini panas langsung dari ponsel. Mulai dengan 120 pengikut.',
      platformId: 'x',
      age,
      minAge: 13,
      hasAccount: Boolean(acc),
      access
    });

    const body = gateHtml ? `${feedbackHtml(ctx)}${gateHtml}` : `
      ${feedbackHtml(ctx)}
      ${quotaBannerHtml(state, access, year)}
      ${sm.doxxed ? `
        <div class="phone-scam-card">
          <div class="phone-item-title">Status Doxxed Aktif</div>
          <p class="phone-card-sub" style="opacity:1;">Data pribadimu sedang tersebar di linimasa. Peluang lolos kerja bisa terdampak dan risiko hujatan meningkat.</p>
        </div>
      ` : ''}

      <div class="twt-profile-bar">
        <div class="twt-avatar">${esc(String(state.char?.name || 'W').charAt(0).toUpperCase())}</div>
        <div class="phone-item-main">
          <div class="twt-name-row">
            <strong>${esc(state.char?.name || 'Warga')}</strong>
            ${acc.verified ? `<span class="social-verified-dot" title="Terverifikasi">✓</span>` : ''}
          </div>
          <div class="phone-item-meta">${esc(handleName(state))} · ${fmtCount(acc.followers)} pengikut · Total ${fmtCount(sm.followers)}</div>
        </div>
      </div>

      <div class="phone-tabs cols-2">
        <button type="button" class="phone-tab-btn ${activeTab === 'home' ? 'active' : ''}" data-twt-tab="home">Beranda</button>
        <button type="button" class="phone-tab-btn ${activeTab === 'profile' ? 'active' : ''}" data-twt-tab="profile">Profil (${xFeed.length})</button>
      </div>

      <div class="phone-card">
        <div class="phone-card-title" style="display:flex;justify-content:space-between;align-items:center;">
          <span>Buat Cuitan Baru</span>
          <span class="phone-item-meta">Sisa ${postsLeft}/2 · Endorse ${endorseLeft}/1</span>
        </div>
        <div class="twt-style-grid">
          ${TWT_POST_STYLES.map((st) => {
            const isEndorse = st.id === 'endorse';
            const disabled = isEndorse
              ? (endorseLeft <= 0 || sm.followers < 1000)
              : postsLeft <= 0;
            const riskCls = st.risk === 'tinggi' ? 'is-risk' : isEndorse ? 'is-endorse' : '';
            return `
              <button type="button" class="twt-style-btn ${riskCls}" data-twt-style="${esc(st.id)}" ${disabled ? 'disabled' : ''}>
                <strong>${esc(st.label)}</strong>
                <span>${esc(isEndorse && sm.followers < 1000 ? 'Butuh 1.000 pengikut' : st.hint)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      ${activeTab === 'home' && marketNews.length > 0 ? `
        <div class="phone-section-title">Sinyal Berita Ekonomi &amp; Pasar</div>
        <div class="phone-list">
          ${marketNews.map((item) => `
            <article class="twt-post-card phone-market-card">
              <div class="twt-post-head">
                <strong>${esc(item.source || '@EkonomiNusantara')}</strong>
                <span class="phone-mkt-badge ${item.direction === 'up' ? 'is-bull' : 'is-bear'}">${item.direction === 'up' ? 'Sinyal Positif' : 'Waspada'}</span>
              </div>
              <p class="twt-post-text">${esc(item.headline)}</p>
              <div class="twt-post-stats">
                <span>Rumor pasar untuk tahun depan (~70% akurasi)</span>
              </div>
            </article>
          `).join('')}
        </div>
      ` : ''}

      <div class="phone-section-title">${activeTab === 'profile' ? 'Cuitan Kamu' : 'Linimasa Terbaru'}</div>
      ${displayFeed.length === 0 ? `
        <div class="phone-card"><p class="phone-empty">Belum ada cuitan. Pilih gaya di atas untuk mulai memposting di Twt (X).</p></div>
      ` : `
        <div class="phone-list">
          ${displayFeed.map((post) => `
            <article class="twt-post-card">
              <div class="twt-post-head">
                <strong>${esc(state.char?.name || 'Kamu')}</strong>
                <span class="phone-item-meta">${esc(post.platformLabel || 'Twt (X)')} · Umur ${post.age ?? age} th</span>
              </div>
              <p class="twt-post-text">${esc(post.caption)}</p>
              <div class="twt-post-stats">
                <span>${fmtCount(post.likes)} Suka</span>
                <span>·</span>
                <span>${fmtCount(post.reposts)} Repost</span>
                <span>·</span>
                <span class="social-outcome-txt ${outcomeToneClass(post.outcome)}">${esc(post.outcomeLabel || post.styleLabel || '')}</span>
              </div>
              ${renderCommentsHtml(post.comments)}
            </article>
          `).join('')}
        </div>
      `}
    `;

    modalRoot.innerHTML = shellHtml({
      title: 'Twt (X)',
      subtitle: acc ? `${fmtCount(acc.followers)} pengikut · ${sm.doxxed ? 'Doxxed!' : 'Aktif'}` : 'Linimasa & Opini',
      body,
      backToHome: true,
      year,
      badge,
      isJadul,
      hdrClass: 'hdr-twt',
      deviceLabel
    });
    bindCommon();
    modalRoot.querySelector('#social-create-acc')?.addEventListener('click', () => {
      finishAction(createNativeSocialAccount(state, 'x'), 'phone_twt');
    });
    modalRoot.querySelectorAll('[data-twt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.twtTab = btn.dataset.twtTab;
        renderPhoneModal(modalRoot, state, ctx);
      });
    });
    modalRoot.querySelectorAll('[data-twt-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = btn.dataset.twtStyle;
        const res = st === 'endorse'
          ? claimNativeSocialEndorse(state, 'x')
          : publishNativeSocialPost(state, 'x', st);
        finishAction(res, 'phone_twt');
      });
    });
    return true;
  }

  // === INSTAGRAM ===
  if (normalizedType === 'phone_ig') {
    markPhoneNotificationsRead(state, 'ig');
    const sm = getMedsosSummary(state);
    const acc = (sm.accounts || []).find((a) => a.id === 'ig');
    const igFeed = (sm.feed || []).filter((it) => it.platformId === 'ig');
    const postsLeft = postsLeftFor(state, 'ig');
    const endorseLeft = endorseLeftFor(state);

    const gateHtml = socialLockedGateHtml({
      title: 'Instagram',
      desc: 'Bangun galeri foto, unggah Reels, dan terima endorse brand langsung dari HP.',
      platformId: 'ig',
      age,
      minAge: 13,
      hasAccount: Boolean(acc),
      access
    });

    const body = gateHtml ? `${feedbackHtml(ctx)}${gateHtml}` : `
      ${feedbackHtml(ctx)}
      ${quotaBannerHtml(state, access, year)}

      <div class="ig-profile-head">
        <div class="ig-avatar-ring">
          <div class="ig-avatar">${esc(String(state.char?.name || 'W').charAt(0).toUpperCase())}</div>
        </div>
        <div class="ig-stats-row">
          <div><strong>${igFeed.length}</strong><span>Post</span></div>
          <div><strong>${fmtCount(acc.followers)}</strong><span>Pengikut</span></div>
          <div><strong>${fmtCount(sm.followers)}</strong><span>Total</span></div>
        </div>
      </div>

      <div class="phone-item-meta" style="padding:0 2px;">${esc(handleName(state))}${acc.verified ? ' · Terverifikasi ✓' : ''} · ${esc(gearBonusNote(state))}</div>

      <div class="social-action-pair">
        <button type="button" class="phone-btn ig-btn-primary" id="ig-post-vlog" ${postsLeft <= 0 ? 'disabled' : ''}>Unggah Foto / Reels (${postsLeft}/2)</button>
        <button type="button" class="phone-btn" id="ig-endorse" ${endorseLeft <= 0 || sm.followers < 1000 ? 'disabled' : ''}>${sm.followers < 1000 ? 'Endorse (1rb+)' : `Endorse (${endorseLeft}/1)`}</button>
      </div>

      <div class="phone-section-title">Galeri Foto &amp; Reels</div>
      <div class="ig-photo-grid">
        ${Array.from({ length: Math.max(3, Math.min(9, Math.max(3, igFeed.length))) }).map((_, idx) => {
          const post = igFeed[idx];
          if (!post) {
            return `<div class="ig-grid-tile is-empty"><span>Belum ada</span></div>`;
          }
          return `
            <div class="ig-grid-tile" style="background:${igTileGradient(idx, post.outcome)};" title="${esc(post.caption)}">
              <span class="ig-tile-tag">${esc(post.style === 'endorse' ? 'AD' : 'REELS')}</span>
              <strong class="ig-tile-metric">${fmtCount(post.likes)}</strong>
            </div>
          `;
        }).join('')}
      </div>

      ${igFeed.length > 0 ? `
        <div class="phone-section-title">Unggahan Terbaru</div>
        <div class="phone-list">
          ${igFeed.slice(0, 4).map((post) => `
            <article class="twt-post-card">
              <div class="twt-post-head">
                <strong>${esc(handleName(state))}</strong>
                <span class="phone-item-meta">Umur ${post.age ?? age} th · ${fmtCount(post.likes)} suka</span>
              </div>
              <p class="twt-post-text">${esc(post.caption)}</p>
              ${renderCommentsHtml(post.comments)}
            </article>
          `).join('')}
        </div>
      ` : ''}
    `;

    modalRoot.innerHTML = shellHtml({
      title: 'Instagram',
      subtitle: acc ? `${fmtCount(acc.followers)} pengikut` : 'Foto & Reels',
      body,
      backToHome: true,
      year,
      badge,
      isJadul,
      hdrClass: 'hdr-medsos',
      deviceLabel
    });
    bindCommon();
    modalRoot.querySelector('#social-create-acc')?.addEventListener('click', () => {
      finishAction(createNativeSocialAccount(state, 'ig'), 'phone_ig');
    });
    modalRoot.querySelector('#ig-post-vlog')?.addEventListener('click', () => {
      finishAction(publishNativeSocialPost(state, 'ig', 'vlog'), 'phone_ig');
    });
    modalRoot.querySelector('#ig-endorse')?.addEventListener('click', () => {
      finishAction(claimNativeSocialEndorse(state, 'ig'), 'phone_ig');
    });
    return true;
  }

  // === TIKTOK ===
  if (normalizedType === 'phone_tiktok') {
    markPhoneNotificationsRead(state, 'tiktok');
    const sm = getMedsosSummary(state);
    const acc = (sm.accounts || []).find((a) => a.id === 'tt');
    const ttFeed = (sm.feed || []).filter((it) => it.platformId === 'tt');
    const postsLeft = postsLeftFor(state, 'tt');
    const endorseLeft = endorseLeftFor(state);

    const gateHtml = socialLockedGateHtml({
      title: 'TikTok',
      desc: 'Buat video vertikal FYP & siaran langsung dengan potensi viral tinggi.',
      platformId: 'tt',
      age,
      minAge: 13,
      hasAccount: Boolean(acc),
      access
    });

    const body = gateHtml ? `${feedbackHtml(ctx)}${gateHtml}` : `
      ${feedbackHtml(ctx)}
      ${quotaBannerHtml(state, access, year)}

      <div class="twt-profile-bar">
        <div class="tt-avatar">${esc(String(state.char?.name || 'W').charAt(0).toUpperCase())}</div>
        <div class="phone-item-main">
          <div class="twt-name-row">
            <strong>${esc(handleName(state))}</strong>
            ${acc.verified ? `<span class="social-verified-dot" title="Terverifikasi">✓</span>` : ''}
          </div>
          <div class="phone-item-meta">${fmtCount(acc.followers)} pengikut · ${esc(gearBonusNote(state))}</div>
        </div>
      </div>

      <div class="social-action-pair">
        <button type="button" class="phone-btn tt-btn-primary" id="tt-post-fyp" ${postsLeft <= 0 ? 'disabled' : ''}>Buat Konten FYP / Live (${postsLeft}/2)</button>
        <button type="button" class="phone-btn" id="tt-endorse" ${endorseLeft <= 0 || sm.followers < 1000 ? 'disabled' : ''}>${sm.followers < 1000 ? 'Endorse (1rb+)' : `Endorse (${endorseLeft}/1)`}</button>
      </div>

      <div class="phone-section-title">Feed Video Vertikal (FYP)</div>
      ${ttFeed.length === 0 ? `
        <div class="phone-card"><p class="phone-empty">Belum ada video FYP. Rekam konten pertamamu untuk menguji peluang viral!</p></div>
      ` : `
        <div class="tt-fyp-stack">
          ${ttFeed.slice(0, 5).map((post, idx) => `
            <article class="tt-video-card" style="background:${ttCardGradient(idx, post.outcome)};">
              <div class="tt-video-top">
                <span class="tt-fyp-label">FYP · Umur ${post.age ?? age} th</span>
                <span class="tt-outcome-label">${esc(post.outcomeLabel || 'Tayang')}</span>
              </div>
              <div class="tt-video-bottom">
                <div class="tt-video-info">
                  <strong>${esc(handleName(state))}</strong>
                  <p>${esc(post.caption)}</p>
                  ${post.comments?.[0] ? `<div class="tt-mini-comment">${esc(post.comments[0].user)}: ${esc(post.comments[0].text)}</div>` : ''}
                </div>
                <div class="tt-video-rail">
                  <div><strong>${fmtCount(post.likes)}</strong><span>Suka</span></div>
                  <div><strong>${fmtCount(post.reposts)}</strong><span>Share</span></div>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `}
    `;

    modalRoot.innerHTML = shellHtml({
      title: 'TikTok',
      subtitle: acc ? `${fmtCount(acc.followers)} pengikut · FYP` : 'Video Vertikal',
      body,
      backToHome: true,
      year,
      badge,
      isJadul,
      hdrClass: 'hdr-tiktok',
      deviceLabel
    });
    bindCommon();
    modalRoot.querySelector('#social-create-acc')?.addEventListener('click', () => {
      finishAction(createNativeSocialAccount(state, 'tt'), 'phone_tiktok');
    });
    modalRoot.querySelector('#tt-post-fyp')?.addEventListener('click', () => {
      finishAction(publishNativeSocialPost(state, 'tt', 'vlog'), 'phone_tiktok');
    });
    modalRoot.querySelector('#tt-endorse')?.addEventListener('click', () => {
      finishAction(claimNativeSocialEndorse(state, 'tt'), 'phone_tiktok');
    });
    return true;
  }

  // === CATATAN & KALENDER ===
  if (normalizedType === 'phone_notes') {
    const notes = getPhoneNotesSummary(state);
    const body = `
      ${feedbackHtml(ctx)}
      <div class="notes-hero-card">
        <div class="phone-item-title">Umur ${notes.age} th · ${esc(notes.season)}</div>
        <p class="phone-card-sub">Ringkasan otomatis aktivitas, tagihan, dan agenda aktifmu.</p>
      </div>

      <div class="phone-section-title">Tagihan Aktif (${notes.bills.length})</div>
      ${notes.bills.length === 0 ? `
        <div class="phone-card"><p class="phone-empty">Tidak ada tunggakan atau cicilan aktif.</p></div>
      ` : `
        <div class="phone-list">
          ${notes.bills.map((b) => `
            <div class="phone-item-row">
              <div class="phone-item-main">
                <div class="phone-item-title">${esc(b.label)}</div>
                <div class="phone-item-meta">${esc(rp(b.amount))}</div>
              </div>
              <button type="button" class="phone-btn phone-btn-primary phone-btn-sm" data-note-jump="${b.isIllegal ? 'phone_pinjol' : 'phone_mbanking'}">${b.isIllegal ? 'Pinjol' : 'Bayar'}</button>
            </div>
          `).join('')}
        </div>
      `}

      <div class="phone-section-title">Agenda &amp; Status Aktif</div>
      ${notes.agenda.length === 0 ? `
        <div class="phone-card"><p class="phone-empty">Belum ada agenda sekolah, kerja, atau rencana khusus.</p></div>
      ` : `
        <div class="phone-list">
          ${notes.agenda.map((ag) => `
            <div class="phone-card">
              <div class="phone-item-title">${esc(ag.label)}</div>
              <p class="phone-card-sub">${esc(ag.detail)}</p>
            </div>
          `).join('')}
        </div>
      `}

      ${Array.isArray(notes.marketNews) && notes.marketNews.length > 0 ? `
        <div class="phone-section-title">Sinyal Pasar &amp; Ekonomi</div>
        <div class="phone-list">
          ${notes.marketNews.map((mn) => `
            <div class="phone-card phone-market-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <div class="phone-item-title">${esc(mn.source || '@EkonomiNusantara')}</div>
                <span class="phone-mkt-badge ${mn.direction === 'up' ? 'is-bull' : 'is-bear'}">${mn.direction === 'up' ? 'Positif' : 'Waspada'}</span>
              </div>
              <p class="phone-card-sub" style="margin-top:4px;">${esc(mn.headline)}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="phone-section-title">Catatan Umur ${notes.age} th</div>
      ${notes.entries.length === 0 ? `
        <div class="phone-card"><p class="phone-empty">Belum ada catatan jurnal pada umur ini.</p></div>
      ` : `
        <div class="phone-list">
          ${notes.entries.map((entry) => `
            <div class="phone-card">
              <p class="notes-entry-text">${esc(entry.text)}</p>
            </div>
          `).join('')}
        </div>
      `}
    `;

    modalRoot.innerHTML = shellHtml({
      title: 'Catatan',
      subtitle: `Umur ${notes.age} th · ${notes.season}`,
      body,
      backToHome: true,
      year,
      badge,
      isJadul,
      hdrClass: 'hdr-notes',
      deviceLabel
    });
    bindCommon();
    modalRoot.querySelectorAll('[data-note-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx._phoneFeedback = null;
        ctx.openModal({ type: btn.dataset.noteJump });
      });
    });
    return true;
  }

  // === PENGATURAN HP ===
  if (normalizedType === 'phone_settings') {
    const phones = getOwnedPhonesList(state);
    const activePhone = phones.find((ph) => ph.isActive) || phones[0];
    const osLabel = p.os === 'ios' ? 'iOS' : 'Android';
    const ikd = state.char?.licenses?.ikd
      ? (state.char?.licenses?.ikdNeedsReverify ? 'Perlu verifikasi ulang' : 'Aktif')
      : 'Belum aktif';

    const body = `
      ${feedbackHtml(ctx)}
      <div class="phone-card">
        <div class="phone-card-title">${esc(activePhone?.name || deviceLabel)}</div>
        <div class="phone-item-meta">${esc(activePhone?.brand || p.brand || '-')} · ${esc(osLabel)} · Kamera ${esc(activePhone?.cameraScore ?? p.cameraScore ?? 0)}% · Kondisi ${esc(activePhone?.condition ?? 100)}%</div>
        <div class="phone-item-meta">Operator: ${esc(p.carrier || 'TelkomSel')} ${isSmartphone ? '5G' : '4G'} · IKD: ${esc(ikd)}</div>
      </div>

      ${phones.length > 1 ? `
        <div class="phone-section-title">Ganti HP Aktif (${phones.length})</div>
        <div class="phone-list">
          ${phones.map((ph) => `
            <div class="phone-item-row">
              <div class="phone-item-main">
                <div class="phone-item-title">${esc(ph.name)}</div>
                <div class="phone-item-meta">${esc(ph.os === 'ios' ? 'iOS' : 'Android')} · Kamera ${ph.cameraScore}% · Kondisi ${ph.condition}%</div>
              </div>
              <button type="button" class="phone-btn ${ph.isActive ? '' : 'phone-btn-primary'} phone-btn-sm" data-switch-phone="${esc(ph.id)}" ${ph.isActive ? 'disabled' : ''}>${ph.isActive ? 'Aktif' : 'Pakai'}</button>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="phone-section-title">Wallpaper Layar</div>
      <div class="phone-card">
        <div class="wallpaper-grid">
          ${PHONE_WALLPAPERS.map((wp) => `
            <button type="button" class="wallpaper-swatch-btn ${p.wallpaper === wp.id ? 'active' : ''}" data-wp-id="${esc(wp.id)}" aria-label="Pilih wallpaper ${esc(wp.name)}">
              <span class="wallpaper-swatch-dot" style="background:${wp.swatch};"></span>
              <span class="wallpaper-swatch-lbl">${esc(wp.name)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="phone-section-title">Preferensi &amp; Jaringan</div>
      <div class="phone-card">
        <div class="phone-toggle-row">
          <div>
            <div class="phone-item-title">Lewati Layar Kunci</div>
            <div class="phone-item-meta">Langsung buka Beranda saat menekan tombol HP.</div>
          </div>
          <button type="button" class="phone-switch ${p.skipLockscreen ? 'is-on' : ''}" id="phone-toggle-lockscreen" role="switch" aria-checked="${p.skipLockscreen ? 'true' : 'false'}" aria-label="Lewati Layar Kunci">
            <span class="phone-switch-thumb"></span>
          </button>
        </div>
      </div>

      ${quotaBannerHtml(state, access, year)}
      ${p.internetActive ? `
        <div class="phone-card">
          <div class="phone-item-title">Paket Data Aktif</div>
          <p class="phone-card-sub">Koneksi internet dan pulsa ponsel siap digunakan sepanjang umur ${age} th.</p>
        </div>
      ` : ''}
    `;

    modalRoot.innerHTML = shellHtml({
      title: 'Pengaturan',
      subtitle: `${osLabel} · ${p.carrier || 'TelkomSel'}`,
      body,
      backToHome: true,
      year,
      badge,
      isJadul,
      hdrClass: 'hdr-settings',
      deviceLabel
    });
    bindCommon();
    modalRoot.querySelectorAll('[data-switch-phone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        finishAction(setActivePhone(state, btn.dataset.switchPhone), 'phone_settings');
      });
    });
    modalRoot.querySelectorAll('[data-wp-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        finishAction(setPhoneWallpaper(state, btn.dataset.wpId), 'phone_settings');
      });
    });
    modalRoot.querySelector('#phone-toggle-lockscreen')?.addEventListener('click', () => {
      finishAction(setPhoneSkipLockscreen(state, !p.skipLockscreen), 'phone_settings');
    });
    return true;
  }

  return false;
}

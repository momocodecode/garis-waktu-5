import { rp } from '../data/eras.js?v=v45';
import {
  getEffectiveDegreeHistory,
  formatNameWithTitles
} from '../data/degree-career-rules.js?v=v45';
import {
  getAvailableAdaptations,
  pickAdaptationQuiz,
  runAdaptationProcess
} from '../engine/education-engine.js?v=v45';
import { pxIcon } from './pixel-icons.js?v=v45';

function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isCollegeLevel(level) {
  return ['D3', 'D4', 'S1', 'Kedinasan', 'Profesi', 'S2', 'S3'].includes(String(level || ''));
}

function getDiplomaHeading(diploma) {
  const lv = String(diploma?.level || '');
  const abroad = Boolean(diploma?.isAbroad);
  if (lv === 'SD' || lv === 'SD/MI') return 'IJAZAH SEKOLAH DASAR';
  if (lv === 'SMP' || lv === 'SMP/MTs') return 'IJAZAH SEKOLAH MENENGAH PERTAMA';
  if (lv === 'SMK') return 'IJAZAH SEKOLAH MENENGAH KEJURUAN';
  if (lv === 'SMA' || lv === 'SMA/MA') return 'IJAZAH SEKOLAH MENENGAH ATAS';
  if (lv === 'D3') return abroad ? 'DIPLOMA CERTIFICATE' : 'IJAZAH AHLI MADYA';
  if (lv === 'Kedinasan') return 'IJAZAH PENDIDIKAN KEDINASAN';
  if (lv === 'Profesi') {
    if (diploma?.programId === 'prof_ppds') return 'IJAZAH DOKTER SPESIALIS';
    return abroad ? 'PROFESSIONAL DEGREE DIPLOMA' : 'IJAZAH PROFESI';
  }
  if (lv === 'S2') return abroad ? "DIPLOMA OF MASTER'S DEGREE" : 'IJAZAH MAGISTER';
  if (lv === 'S3') return abroad ? 'DOCTOR OF PHILOSOPHY (Ph.D.)' : 'IJAZAH DOKTOR';
  return abroad ? "BACHELOR'S DEGREE DIPLOMA" : 'IJAZAH SARJANA';
}

function formatScoreLine(diploma) {
  const val = Number(diploma?.gpaOrAvg);
  if (!Number.isFinite(val) || val <= 0) return diploma?.predicate ? esc(diploma.predicate) : 'Lulus';
  if (isCollegeLevel(diploma?.level)) {
    return `IPK ${val.toFixed(2)} · ${esc(diploma?.predicate || 'Memuaskan')}`;
  }
  return `Rata-rata ${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} · ${esc(diploma?.predicate || 'Lulus')}`;
}

export function buildDiplomaCardHtml(state, diploma) {
  if (!diploma) return '';
  const college = isCollegeLevel(diploma.level);
  const heading = getDiplomaHeading(diploma);
  const fullName = diploma.displayNameWithTitles
    || (college ? formatNameWithTitles(state, diploma) : (state?.char?.name || 'Nama Lengkap'));
  const campusLine = diploma.isAbroad && diploma.country && diploma.country !== 'Indonesia'
    ? `${diploma.campusName || 'Universitas Luar Negeri'} · ${diploma.country}`
    : (diploma.campusName || 'Institusi Pendidikan');
  const progLabel = college
    ? `Program Studi ${diploma.majorLabel || diploma.level}`
    : (diploma.majorLabel && diploma.majorLabel !== diploma.level
      ? `Peminatan ${diploma.majorLabel}`
      : `Jenjang ${diploma.level}`);
  const ageVal = Math.max(0, Math.round(diploma.graduatedAge ?? state?.char?.age ?? 0));
  const serialText = diploma.serialNo || 'IJ-0000';
  const showDegreeDecl = college && (diploma.titleFullName || diploma.titleCode);
  const degreeDecl = diploma.titleCode && diploma.titleFullName
    ? `${diploma.titleFullName} (${diploma.titleCode})`
    : (diploma.titleFullName || diploma.titleCode || '');

  return `
    <div style="
      position:relative;
      border:2px solid #b58d3d;
      border-radius:10px;
      padding:6px;
      background:linear-gradient(160deg,#fdf8e8 0%,#f6ebd1 100%);
      color:#2c2212;
      box-shadow:0 4px 14px rgba(0,0,0,0.16);
      font-family:var(--font-serif, Georgia, 'Times New Roman', serif);
      text-align:center;
    ">
      <div style="
        border:1px solid #c9a65a;
        border-radius:6px;
        padding:16px 12px 14px;
        position:relative;
      ">
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--font-sans,system-ui,sans-serif);font-size:10px;color:#7a6029;letter-spacing:0.04em;margin-bottom:8px;">
          <span>No. ${esc(serialText)}</span>
          <span style="font-weight:800;">${diploma.isAbroad ? 'INTERNASIONAL' : 'NASIONAL'}</span>
        </div>
        <div style="font-family:var(--font-sans,system-ui,sans-serif);font-size:11px;font-weight:700;color:#6c5220;text-transform:uppercase;letter-spacing:0.04em;">
          ${esc(campusLine)}
        </div>
        <div style="font-size:14.5px;font-weight:800;color:#3d2b0d;letter-spacing:0.06em;margin:6px 0 10px;line-height:1.25;">
          ${esc(heading)}
        </div>
        <div style="height:1px;background:linear-gradient(90deg,transparent,#c49a45,transparent);margin:0 auto 10px;width:85%;"></div>
        <div style="font-family:var(--font-sans,system-ui,sans-serif);font-size:10.5px;color:#6e5d40;">
          Diberikan kepada:
        </div>
        <div style="font-size:19px;font-weight:800;color:#1d1508;line-height:1.25;margin:6px 0 8px;word-break:break-word;">
          ${esc(fullName)}
        </div>
        <div style="font-family:var(--font-sans,system-ui,sans-serif);font-size:12px;font-weight:700;color:#3c2d17;">
          ${esc(progLabel)}
        </div>
        <div style="font-family:var(--font-sans,system-ui,sans-serif);font-size:11.5px;color:#5a492e;margin-top:4px;">
          ${formatScoreLine(diploma)}
        </div>
        ${showDegreeDecl ? `
          <div style="
            margin-top:10px;
            padding:7px 8px;
            border-radius:6px;
            background:rgba(181,141,61,0.12);
            border:1px dashed #b89140;
            font-family:var(--font-sans,system-ui,sans-serif);
            font-size:11.5px;
            color:#3a280b;
            line-height:1.35;
          ">
            Berhak menyandang gelar<br><strong>${esc(degreeDecl)}</strong>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;padding-top:10px;border-top:1px solid rgba(181,141,61,0.35);">
          <div style="text-align:left;font-family:var(--font-sans,system-ui,sans-serif);font-size:10.5px;color:#5c4b30;line-height:1.3;">
            Diterbitkan pada<br><strong>Usia ${ageVal} Tahun</strong>
          </div>
          <div style="
            border:2px solid #9f2d20;
            color:#9f2d20;
            border-radius:999px;
            padding:4px 10px;
            font-family:var(--font-sans,system-ui,sans-serif);
            font-size:10px;
            font-weight:900;
            letter-spacing:0.08em;
            transform:rotate(-6deg);
            background:rgba(159,45,32,0.06);
          ">
            LULUS · DISAHKAN
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderDiplomaAwardModal(root, state, ctx, modal, { closeQueue, closeTemp }) {
  const diploma = modal?.diploma || null;
  const finish = () => {
    if (modal?._fromQueue === false) closeTemp();
    else closeQueue();
    ctx.save?.();
    ctx.refresh?.();
  };

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box" style="max-width:390px;">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('grad', 15)} Ijazah Resmi Diterbitkan</div>
        </div>
        <div style="padding:2px 0 12px;">
          ${diploma ? buildDiplomaCardHtml(state, diploma) : `
            <div class="panel-card" style="text-align:center;font-size:12.5px;color:var(--text-muted);">
              Data ijazah tidak ditemukan.
            </div>
          `}
        </div>
        <button class="btn-primary" id="dip-save-next" style="width:100%;">Simpan Ijazah &amp; Lanjut</button>
      </div>
    </div>
  `;
  root.querySelector('#dip-save-next')?.addEventListener('click', finish);
}

export function renderDiplomaArchiveModal(root, state, ctx, modal, { closeTemp, rerender }) {
  const history = [...getEffectiveDegreeHistory(state)].reverse();
  const preview = modal._previewId
    ? history.find((h) => h.id === modal._previewId) || null
    : null;

  if (preview) {
    root.innerHTML = `
      <div class="modal-backdrop" id="dip-arch-bd">
        <div class="modal-box" style="max-width:390px;">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('scroll', 15)} Detail Ijazah</div>
            <button class="btn-sec" id="dip-back-arch">Kembali</button>
          </div>
          <div style="padding:2px 0 12px;">
            ${buildDiplomaCardHtml(state, preview)}
          </div>
          <button class="btn-primary" id="dip-arch-back-btn" style="width:100%;">Kembali ke Arsip</button>
        </div>
      </div>
    `;
    const goBack = () => {
      modal._previewId = null;
      rerender();
    };
    root.querySelector('#dip-back-arch')?.addEventListener('click', goBack);
    root.querySelector('#dip-arch-back-btn')?.addEventListener('click', goBack);
    root.querySelector('#dip-arch-bd')?.addEventListener('click', (e) => {
      if (e.target.id === 'dip-arch-bd') closeTemp();
    });
    return;
  }

  root.innerHTML = `
    <div class="modal-backdrop" id="dip-arch-bd">
      <div class="modal-box" style="max-width:410px;">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('scroll', 15)} Arsip Ijazah (${history.length})</div>
          <button class="btn-sec" id="dip-arch-close">Tutup</button>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">
          Seluruh gelar resmi tersimpan di sini tanpa mengubah nama panggilan karakter.
        </div>
        <div class="modal-scroll">
          ${history.length ? history.map((d) => `
            <button class="panel-card" data-dip-open="${esc(d.id)}" style="width:100%;text-align:left;margin-bottom:8px;padding:10px 11px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="min-width:0;flex:1;">
                <div style="font-weight:800;font-size:12.5px;">${esc(d.level)}${d.titleCode ? ` · ${esc(d.titleCode)}` : ''}</div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${esc(d.campusName || d.level)}${d.isAbroad ? ` (${esc(d.country)})` : ''}
                </div>
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">
                  ${esc(d.majorLabel || d.level)} · Lulus Usia ${Math.round(d.graduatedAge || 0)} th
                </div>
              </div>
              <span class="tag-pill cyan">Lihat</span>
            </button>
          `).join('') : `
            <div class="panel-card" style="text-align:center;padding:18px;font-size:12.5px;color:var(--text-muted);">
              Belum ada ijazah yang diterbitkan.
            </div>
          `}
        </div>
      </div>
    </div>
  `;
  root.querySelector('#dip-arch-close')?.addEventListener('click', closeTemp);
  root.querySelector('#dip-arch-bd')?.addEventListener('click', (e) => {
    if (e.target.id === 'dip-arch-bd') closeTemp();
  });
  root.querySelectorAll('[data-dip-open]').forEach((b) => {
    b.addEventListener('click', () => {
      modal._previewId = b.dataset.dipOpen;
      rerender();
    });
  });
}

export function renderAdaptationHubModal(root, state, ctx, modal, { closeTemp, rerender }) {
  const activeQuiz = modal._quiz || null;

  if (activeQuiz) {
    const { adaptId, adaptName, questions, idx, correct } = activeQuiz;
    const q = questions[idx];
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box" style="max-width:400px;">
          <div class="modal-head">
            <div class="modal-title">${pxIcon('shield', 15)} ${esc(adaptName)}</div>
            <span class="tag-pill cyan">Soal ${idx + 1}/${questions.length}</span>
          </div>
          <div class="panel-card" style="margin-bottom:10px;padding:12px;">
            <div style="font-size:13px;font-weight:700;line-height:1.45;">${esc(q.q)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${q.opts.map((opt, oi) => `
              <button class="choice-btn" data-adq-opt="${oi}" style="text-align:left;padding:10px 12px;font-size:12.5px;">
                ${esc(opt)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-adq-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const picked = Number(b.dataset.adqOpt);
        const nextCorrect = correct + (picked === q.a ? 1 : 0);
        if (idx + 1 < questions.length) {
          modal._quiz = { ...activeQuiz, idx: idx + 1, correct: nextCorrect };
          rerender();
          return;
        }
        const res = runAdaptationProcess(state, adaptId, {
          correct: nextCorrect,
          total: questions.length
        });
        modal._quiz = null;
        if (res.ok) {
          if (ctx.showActionOutcome) {
            ctx.showActionOutcome({
              ...res,
              resultCard: {
                title: res.passed ? 'Lulus Uji Adaptasi / Lisensi!' : 'Belum Lulus Ujian',
                ribbonTone: res.passed ? 'mint' : 'amber',
                body: `${res.msg} (Skor: ${nextCorrect}/${questions.length})`,
                barLabel: 'Kebahagiaan',
                barValue: state.char?.stats?.kebahagiaan ?? 50
              }
            });
          } else {
            ctx.toast?.(res.msg);
          }
          ctx.save?.();
          ctx.refresh?.();
          rerender();
        } else {
          ctx.toast?.(res.msg || 'Proses adaptasi gagal.');
          rerender();
        }
      });
    });
    return;
  }

  const items = getAvailableAdaptations(state);
  const visible = modal._showAll ? items : items.filter((a) => a.relevant || a.owned);
  const listToShow = visible.length ? visible : items;

  root.innerHTML = `
    <div class="modal-backdrop" id="adapt-bd">
      <div class="modal-box modal-box-wide" style="max-width:420px;">
        <div class="modal-head">
          <div class="modal-title">${pxIcon('globe', 15)} Penyetaraan &amp; Adaptasi Profesi</div>
          <button class="btn-sec" id="adapt-close">Tutup</button>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;line-height:1.4;">
          Pembayaran memakai saldo likuid (tunai / rekening bank / M-Banking). Maksimal 2× percobaan uji per usia.
        </div>
        <div class="chip-row" style="margin-bottom:8px;">
          <button class="chip-btn ${!modal._showAll ? 'active' : ''}" data-adfilter="rel">Relevan</button>
          <button class="chip-btn ${modal._showAll ? 'active' : ''}" data-adfilter="all">Semua Jalur</button>
        </div>
        <div class="modal-scroll">
          ${listToShow.map((a) => `
            <div class="panel-card" style="margin-bottom:9px;padding:10px 11px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;font-size:12.5px;">${esc(a.name)}</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;line-height:1.35;">${esc(a.desc || '')}</div>
                </div>
                <span class="tag-pill ${a.owned ? 'mint' : a.eligible ? 'cyan' : ''}">
                  ${a.owned ? 'Selesai' : a.eligible ? 'Tersedia' : 'Terkunci'}
                </span>
              </div>
              <div style="font-size:11px;margin-top:6px;color:var(--text-muted);">
                Biaya: <strong>${rp(a.cost)}</strong>
                ${a.needsQuiz ? ` · Ujian ${a.quizCount || 3} soal (min benar ${a.passMin}) · Sisa ${a.attemptsLeft}× di usia ini` : ' · Administrasi 1-klik'}
              </div>
              ${!a.owned && !a.eligible && a.reason ? `
                <div style="font-size:11px;color:var(--amber);font-weight:700;margin-top:5px;">
                  ${pxIcon('lock', 11)} ${esc(a.reason)}
                </div>
              ` : ''}
              ${a.eligible ? `
                <button class="btn-primary" data-ad-start="${esc(a.id)}" style="margin-top:8px;width:100%;">
                  ${a.needsQuiz ? `Mulai Ujian — ${rp(a.cost)}` : `Sahkan Sekarang — ${rp(a.cost)}`}
                </button>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  root.querySelector('#adapt-close')?.addEventListener('click', closeTemp);
  root.querySelector('#adapt-bd')?.addEventListener('click', (e) => {
    if (e.target.id === 'adapt-bd') closeTemp();
  });
  root.querySelectorAll('[data-adfilter]').forEach((b) => {
    b.addEventListener('click', () => {
      modal._showAll = b.dataset.adfilter === 'all';
      rerender();
    });
  });
  root.querySelectorAll('[data-ad-start]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.adStart;
      const item = items.find((x) => x.id === id);
      if (!item) return;
      if (!item.needsQuiz) {
        const res = runAdaptationProcess(state, id);
        if (res.ok) {
          ctx.toast?.(res.msg);
          ctx.save?.();
          ctx.refresh?.();
          rerender();
        } else {
          ctx.toast?.(res.msg || 'Gagal memproses penyetaraan.');
        }
        return;
      }
      const questions = pickAdaptationQuiz(id);
      if (!questions.length) {
        const res = runAdaptationProcess(state, id);
        ctx.toast?.(res.msg || '');
        ctx.save?.();
        ctx.refresh?.();
        rerender();
        return;
      }
      modal._quiz = {
        adaptId: id,
        adaptName: item.name,
        questions,
        idx: 0,
        correct: 0
      };
      rerender();
    });
  });
}

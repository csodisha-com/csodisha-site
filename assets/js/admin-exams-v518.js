/**
 * Admin Studio — Exam Updates Studio (v546 Overhaul)
 * 3-Tab Odisha Exam Lifecycle Command Center · IST Countdown Pills · Rich Mobile/Dark Preview
 * Interactive 100% SEO Auto-Fix Checklist · Login Credential Presets · Upload PDF-to-Post R2
 * Parent Job Two-Way Lifecycle Sync · Inline Link Verification · Strict CSP · X-CSO-CSRF: 1
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function todayIsoIst() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch {
      const d = new Date(Date.now() + 330 * 60 * 1000);
      return d.toISOString().slice(0, 10);
    }
  }

  function istDaysRemaining(isoDate) {
    const clean = String(isoDate || '').trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
    const targetMs = Date.parse(`${clean}T00:00:00+05:30`);
    const todayMs = Date.parse(`${todayIsoIst()}T00:00:00+05:30`);
    if (!Number.isFinite(targetMs) || !Number.isFinite(todayMs)) return null;
    return Math.round((targetMs - todayMs) / 86400000);
  }

  function formatShortDate(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(iso || '');
    const mon = MONTHS_SHORT[parseInt(m[2], 10) - 1] || m[2];
    return `${parseInt(m[3], 10)} ${mon} ${m[1]}`;
  }

  function formatIstSync(isoStr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return `Synced ${String(isoStr).slice(11, 19)} IST`;
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d);
      return `Synced ${formatted} IST`;
    } catch {
      return `Synced ${String(isoStr).slice(11, 19)} IST`;
    }
  }

  function buildCountdownBadgeSpec(item) {
    const objEnd = String(item.objection_end || '').trim().slice(0, 10);
    const examD = String(item.exam_date || '').trim().slice(0, 10);
    const resD = String(item.result_dv_date || '').trim().slice(0, 10);
    if (item.update_type === 'answer_key' && objEnd) {
      const d = istDaysRemaining(objEnd);
      if (d !== null) {
        if (d < 0) return { text: 'Objection Closed', tone: 'err' };
        if (d === 0) return { text: 'Objection Closes Today', tone: 'warn' };
        return { text: `Objection Closing in ${d}d`, tone: d <= 3 ? 'warn' : 'ok' };
      }
    }
    if (examD) {
      const d = istDaysRemaining(examD);
      const nice = formatShortDate(examD);
      if (d !== null) {
        if (d < 0) return { text: `${nice} · Completed`, tone: 'neutral' };
        if (d === 0) return { text: `${nice} · Today (IST)`, tone: 'warn' };
        return { text: `${nice} · ${d}d left`, tone: d <= 7 ? 'warn' : 'ok' };
      }
    }
    if (item.update_type === 'result' || item.update_type === 'dv_counselling') {
      return { text: resD ? `Result / DV · ${formatShortDate(resD)}` : 'Result Out', tone: 'ok' };
    }
    if (item.update_type === 'admit_card' || item.update_type === 'city_slip') {
      return { text: 'Download Live', tone: 'ok' };
    }
    return null;
  }

  const LOGIN_CREDENTIAL_PRESETS = [
    'Application No. + DOB',
    'Roll No. + Password',
    'OTR ID + Password',
    'Registration No. + DOB + Captcha'
  ];

  const TYPES = [
    ['admit_card', 'Admit Card'],
    ['city_slip', 'City Slip'],
    ['mock_test', 'Mock Test'],
    ['answer_key', 'Answer Key / Objection'],
    ['result', 'Result / Merit List'],
    ['exam_schedule', 'Exam Schedule'],
    ['dv_counselling', 'DV / Counselling']
  ];
  const TYPE_LABEL = Object.fromEntries(TYPES);
  const BOARDS = ['All Boards', 'OPSC', 'OSSC', 'OSSSC', 'BSE Odisha', 'CHSE', 'OJEE', 'CBSE', 'NTA', 'SSB', 'UPSC'];
  const ODISHA_CUTOFF_PRESET = [
    { category: 'UR', marks: '', remarks: 'Unreserved' },
    { category: 'SEBC', marks: '', remarks: 'SEBC Odisha' },
    { category: 'SC', marks: '', remarks: 'Scheduled Caste' },
    { category: 'ST', marks: '', remarks: 'Scheduled Tribe' },
    { category: 'Women', marks: '', remarks: 'UR (Women)' },
    { category: 'PwD', marks: '', remarks: 'Persons with Disabilities' }
  ];

  function parseCutoffs(raw) {
    if (!raw) return [];
    let arr = raw;
    if (typeof raw === 'string') {
      try { arr = JSON.parse(raw); } catch { return []; }
    }
    if (!Array.isArray(arr)) return [];
    return arr.map((item) => {
      if (typeof item === 'string') return { category: item.trim(), marks: '', remarks: '' };
      if (!item || typeof item !== 'object') return null;
      return {
        category: String(item.category || item.cat || item.name || '').trim(),
        marks: String(item.marks ?? item.cutoff ?? item.score ?? '').trim(),
        remarks: String(item.remarks || item.note || item.sub_category || '').trim()
      };
    }).filter((r) => r && (r.category || r.marks || r.remarks));
  }

  function serializeCutoffs(rows) {
    const clean = (rows || [])
      .map((r) => ({
        category: String(r.category || '').trim(),
        marks: String(r.marks || '').trim(),
        remarks: String(r.remarks || '').trim()
      }))
      .filter((r) => r.category || r.marks || r.remarks);
    return JSON.stringify(clean);
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const state = {
    mountEl: null,
    tab: 'updates', // updates | portal | seo
    queueTab: 'activeObjections',
    windowFilter: '', // '' | activeObjections | upcomingExams7d | liveAdmitCards | recentResults
    typeFilter: 'all',
    boardFilter: 'All Boards',
    statusFilter: 'all',
    search: '',
    selectedId: null,
    pdfDraft: null,
    pdfUploading: false,
    seoFixing: false,
    seoChecklistOpen: false,
    checkedIds: new Set(),
    linkResults: {},
    previewLang: 'en',
    previewTheme: 'light',
    previewViewport: 'desktop',
    dirty: false,
    data: null,
    error: '',
    toast: '',
    toastKind: 'ok'
  };

  async function loadStudio() {
    state.error = '';
    try {
      const qs = state.selectedId && state.selectedId !== '__new__' ? `?examId=${encodeURIComponent(state.selectedId)}` : '';
      const r = await fetch(`/api/admin/exams-studio${qs}`, { credentials: 'same-origin' });
      if (!r.ok) {
        state.error = `Exams Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.dirty = false;
          if (window.CSOStudio && typeof window.CSOStudio.setExamUpdatesCount === 'function' && d.kpis) {
            window.CSOStudio.setExamUpdatesCount(Number(d.kpis.totalUpdates || 0));
          }
          if (!state.selectedId && d.items && d.items.length) {
            state.selectedId = d.items[0].id;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load Exams Studio.';
        }
      }
    } catch {
      state.error = 'Network error contacting /api/admin/exams-studio.';
    }
    render();
  }

  async function postStudio(payload, okMsg) {
    try {
      const r = await fetch('/api/admin/exams-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res.ok !== false) {
        if (payload.action === 'verify_links' && res.results) {
          state.linkResults = res.results;
          state.toastKind = 'ok';
          state.toast = `Verified ${res.checked || 0} portal & PDF links (${res.okCount || 0} OK · ${res.brokenCount || 0} broken).`;
          render();
          return;
        }
        if (payload.action === 'empty_trash') {
          state.toastKind = 'ok';
          state.toast = `Permanently emptied ${res.deleted || 0} trashed exam update(s).`;
          await loadStudio();
          return;
        }
        if (payload.action === 'auto_fix_seo' && res.batch) {
          state.toastKind = 'ok';
          state.toast = `Batch SEO Auto-Fix upgraded ${res.fixedCount || 0} exam update(s) via ${res.provider || '$0 AI'}.`;
          await loadStudio();
          return;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow queued for ${res.indexNow?.url || '/exam-updates/'}.`;
          render();
          return;
        }
        if (payload.action === 'save_exam') {
          state.pdfDraft = null;
        }
        if (res.id) state.selectedId = res.id;
        state.checkedIds.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        const syncNote = res.parentSyncedStage ? ` · Parent Job stage synced to "${res.parentSyncedStage}".` : '';
        state.toast = (okMsg || 'Saved & synced live.') + syncNote;
        await loadStudio();
      } else {
        state.toastKind = 'err';
        state.toast = `Action failed (HTTP ${r.status}${res.error ? ': ' + res.error : ''}).`;
        render();
      }
    } catch {
      state.toastKind = 'err';
      state.toast = 'Network error saving to D1.';
      render();
    }
  }

  async function uploadPdfToPost(file) {
    if (!file) return;
    state.pdfUploading = true;
    state.toastKind = 'ok';
    state.toast = `Uploading "${file.name}" to R2 & extracting exam fields via $0 AI…`;
    render();
    try {
      const fd = new FormData();
      fd.append('action', 'pdf_to_post');
      fd.append('file', file);
      const r = await fetch('/api/admin/exams-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' },
        body: fd
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok || !res.extracted) throw new Error((res && res.error) || `HTTP ${r.status}`);
      state.pdfDraft = res.extracted;
      state.tab = 'updates';
      state.selectedId = '__new__';
      state.dirty = true;
      state.toastKind = 'ok';
      state.toast = `PDF attached to R2 (${res.pdfUrl}) & extracted ${res.extractedChars || 0} chars via ${res.provider || '$0 AI'}. Review & Save.`;
    } catch (err) {
      state.toastKind = 'err';
      state.toast = `PDF-to-Post failed: ${(err && err.message) || 'Unknown error'}`;
    } finally {
      state.pdfUploading = false;
      render();
    }
  }

  function copyBroadcast(item) {
    const url = `https://csodisha.com/exam-updates/${item.slug ? encodeURIComponent(item.slug) : ''}`;
    const txt = [
      `📢 ${item.title_en}`,
      item.title_or ? `🇮🇳 ${item.title_or}` : '',
      `🏛️ Board: ${item.conducting_body}${item.advt_no ? ' · ' + item.advt_no : ''}`,
      item.exam_date ? `📅 Exam Date: ${item.exam_date}` : '',
      item.objection_end ? `⏳ Objection Ends: ${item.objection_end}` : '',
      item.login_credentials ? `🔑 Required: ${item.login_credentials}` : '',
      `🔗 Direct Link: ${url}`
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        state.toastKind = 'ok';
        state.toast = 'Copied EN + ଓଡ଼ିଆ Exam Update alert!';
        render();
      }).catch(() => {});
    }
  }

  function makeField(label, type, val, options, full) {
    const f = el('div', `ex518-field${full ? ' ex518-field--full' : ''}`);
    f.appendChild(el('label', '', label));
    let inp;
    if (options) {
      inp = el('select', 'ex518-input');
      options.forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (String(v) === String(val ?? '')) o.selected = true;
        inp.appendChild(o);
      });
    } else if (type === 'textarea') {
      inp = el('textarea', 'ex518-textarea');
      inp.value = val || '';
    } else {
      inp = el('input', 'ex518-input');
      inp.type = type || 'text';
      inp.value = val || '';
    }
    inp.addEventListener('input', () => { state.dirty = true; });
    inp.addEventListener('change', () => { state.dirty = true; });
    f.appendChild(inp);
    return { f, inp };
  }

  function renderUpdatesTab(wrap, d) {
    // 6-Card Real KPI Strip
    const kpis = el('section', 'ex518-kpis');
    [
      ['Total Updates', d.kpis.totalUpdates, 'all', 'all'],
      ['Admit & City Slips', d.kpis.liveAdmitCards, 'admit_card', 'all'],
      ['Open Objections', d.kpis.openObjections, 'answer_key', 'all'],
      ['Results & DV', d.kpis.publishedResults, 'result', 'all'],
      ['Draft / Scheduled', d.kpis.draftScheduled, 'all', 'draft'],
      ['Missing ଓଡ଼ିଆ', d.kpis.missingOdia, 'all', 'missing_or']
    ].forEach(([lbl, val, tF, sF]) => {
      const k = el('button', 'ex518-kpi');
      k.type = 'button';
      k.append(el('div', 'ex518-kpi__lbl', lbl), el('div', 'ex518-kpi__val', String(val)));
      k.addEventListener('click', () => { state.typeFilter = tF; state.statusFilter = sF; render(); });
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // Urgent Windows Health Strip (clicking filters list immediately)
    const qCard = el('section', 'ex518-card');
    const qTabs = el('div', 'ex518-group');
    qTabs.appendChild(el('strong', '', 'Urgent Exam Windows:'));
    [
      ['activeObjections', `Open Objections (${d.queues.activeObjections.length})`],
      ['upcomingExams7d', `Upcoming <=7d (${d.queues.upcomingExams7d.length})`],
      ['liveAdmitCards', `Live Admit Cards (${d.queues.liveAdmitCards.length})`],
      ['recentResults', `Recent Results/DV (${d.queues.recentResults.length})`]
    ].forEach(([k, lbl]) => {
      const activeWin = state.windowFilter === k || (!state.windowFilter && state.queueTab === k);
      const b = el('button', `ex518-btn${activeWin ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.queueTab = k;
        state.windowFilter = state.windowFilter === k ? '' : k;
        if (state.statusFilter === 'trash') state.statusFilter = 'all';
        render();
      });
      qTabs.appendChild(b);
    });
    if (state.windowFilter) {
      const clr = el('button', 'ex518-btn ex518-btn--sm', '✕ Clear Window Filter');
      clr.type = 'button';
      clr.addEventListener('click', () => { state.windowFilter = ''; render(); });
      qTabs.appendChild(clr);
    }
    qCard.appendChild(qTabs);

    const qRows = (d.queues[state.queueTab] || []).slice(0, 5);
    if (qRows.length) {
      const ql = el('div', 'ex518-list');
      qRows.forEach((it) => {
        const row = el('div', 'ex518-row');
        const m = el('div', 'ex518-row__main');
        m.appendChild(el('div', 'ex518-row__title', it.title_en));
        const cdSpec = buildCountdownBadgeSpec(it);
        m.appendChild(el('div', 'ex518-row__meta', `${it.conducting_body} · Exam: ${it.exam_date || '—'} · Objection End: ${it.objection_end || '—'}${cdSpec ? ' · ' + cdSpec.text : ''}`));
        const acts = el('div', 'ex518-group');
        if (it.update_type === 'answer_key') {
          const ext = el('button', 'ex518-btn', '+2d Extend');
          ext.type = 'button';
          ext.addEventListener('click', () => postStudio({ action: 'extend_objection', id: it.id }, 'Extended objection window +2d.'));
          const cls = el('button', 'ex518-btn ex518-btn--danger', 'Close Window');
          cls.type = 'button';
          cls.addEventListener('click', () => postStudio({ action: 'extend_objection', id: it.id, mode: 'mark_closed' }, 'Closed objection window.'));
          acts.append(ext, cls);
        }
        const ed = el('button', 'ex518-btn', 'Edit');
        ed.type = 'button';
        ed.addEventListener('click', () => { state.selectedId = it.id; state.pdfDraft = null; loadStudio(); });
        acts.appendChild(ed);
        row.append(m, acts);
        ql.appendChild(row);
      });
      qCard.appendChild(ql);
    }
    wrap.appendChild(qCard);

    // Split-Screen Master-Detail
    const split = el('div', 'ex518-split');
    const left = el('div', 'ex518-card');

    // Type Pills + Dedicated Trash Bin Tab
    const tRow = el('div', 'ex518-group');
    [['all', 'All Types'], ...TYPES].forEach(([k, lbl]) => {
      const b = el('button', `ex518-btn${state.statusFilter !== 'trash' && state.typeFilter === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.typeFilter = k; if (state.statusFilter === 'trash') state.statusFilter = 'all'; state.windowFilter = ''; render(); });
      tRow.appendChild(b);
    });
    const trashTabBtn = el('button', `ex518-btn${state.statusFilter === 'trash' ? ' is-active' : ''}`, `Trash Bin (${d.kpis.trashCount})`);
    trashTabBtn.type = 'button';
    trashTabBtn.addEventListener('click', () => { state.statusFilter = state.statusFilter === 'trash' ? 'all' : 'trash'; state.windowFilter = ''; render(); });
    tRow.appendChild(trashTabBtn);
    left.appendChild(tRow);

    // Board + Status + Search
    const fRow = el('div', 'ex518-group');
    const bSel = el('select', 'ex518-input');
    BOARDS.forEach((b) => {
      const o = document.createElement('option');
      o.value = b;
      o.textContent = b;
      if (b === state.boardFilter) o.selected = true;
      bSel.appendChild(o);
    });
    bSel.addEventListener('change', () => { state.boardFilter = bSel.value; render(); });

    const sSel = el('select', 'ex518-input');
    [['all', 'All Status'], ['live', 'Live'], ['draft', 'Draft / Review'], ['closed', 'Closed'], ['missing_or', 'Missing ଓଡ଼ିଆ'], ['trash', `Trash (${d.kpis.trashCount})`]].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.statusFilter) o.selected = true;
      sSel.appendChild(o);
    });
    sSel.addEventListener('change', () => { state.statusFilter = sSel.value; render(); });

    const qIn = el('input', 'ex518-input');
    qIn.type = 'search';
    qIn.placeholder = 'Search exam updates...';
    qIn.value = state.search;
    qIn.addEventListener('input', () => { state.search = qIn.value.trim().toLowerCase(); render(); });
    fRow.append(bSel, sSel, qIn);
    left.appendChild(fRow);

    // Bulk Bar
    if (state.checkedIds.size > 0 && state.statusFilter !== 'trash') {
      const bulk = el('div', 'ex518-group');
      const ids = Array.from(state.checkedIds);
      [['publish', 'Publish'], ['draft', 'Draft'], ['close_window', 'Close Window'], ['trash', 'Trash']].forEach(([op, lbl]) => {
        const b = el('button', `ex518-btn${op === 'trash' ? ' ex518-btn--danger' : ''}`, `${lbl} (${ids.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', ids, op }, `Bulk ${op} applied.`));
        bulk.appendChild(b);
      });
      const exp = el('button', 'ex518-btn', 'Export CSV');
      exp.type = 'button';
      exp.addEventListener('click', () => {
        const sel = d.items.filter((x) => state.checkedIds.has(x.id));
        downloadCsv('cso-exam-updates.csv', ['Title', 'Board', 'Type', 'Exam Date', 'Status'], sel.map((x) => [x.title_en, x.conducting_body, x.update_type, x.exam_date, x.lifecycle_status]));
      });
      bulk.appendChild(exp);
      left.appendChild(bulk);
    }

    const list = el('div', 'ex518-list');
    if (state.statusFilter === 'trash') {
      if (!d.trashedExams.length) {
        list.appendChild(el('div', 'ex518-empty', 'Trash Bin is empty.'));
      } else {
        const trashHead = el('div', 'ex518-group');
        trashHead.appendChild(el('span', 'ex518-row__meta', `${d.trashedExams.length} exam update(s) in Trash Bin.`));
        const emptyBtn = el('button', 'ex518-btn ex518-btn--danger', `Empty Trash (${d.trashedExams.length})`);
        emptyBtn.type = 'button';
        emptyBtn.addEventListener('click', () => {
          if (window.confirm(`Permanently delete all ${d.trashedExams.length} trashed exam update(s)?`)) {
            postStudio({ action: 'empty_trash' });
          }
        });
        trashHead.appendChild(emptyBtn);
        list.appendChild(trashHead);

        d.trashedExams.forEach((it) => {
          const row = el('div', 'ex518-row');
          const m = el('div', 'ex518-row__main');
          m.appendChild(el('div', 'ex518-row__title', it.title_en));
          m.appendChild(el('div', 'ex518-row__meta', `${it.conducting_body} · Trashed ${String(it.deleted_at || '').slice(0, 10)}`));
          const acts = el('div', 'ex518-group');
          const res = el('button', 'ex518-btn ex518-btn--primary', 'Restore to Draft');
          res.type = 'button';
          res.addEventListener('click', () => postStudio({ action: 'restore_item', id: it.id }, 'Restored exam update to Draft.'));
          const del = el('button', 'ex518-btn ex518-btn--danger', 'Delete Permanently');
          del.type = 'button';
          del.addEventListener('click', () => {
            if (window.confirm(`Permanently delete "${it.title_en}"?`)) postStudio({ action: 'delete_permanent', id: it.id }, 'Permanently deleted.');
          });
          acts.append(res, del);
          row.append(m, acts);
          list.appendChild(row);
        });
      }
    } else {
      const winIds = state.windowFilter && d.queues && Array.isArray(d.queues[state.windowFilter])
        ? new Set(d.queues[state.windowFilter].map((x) => x.id))
        : null;
      const filtered = d.items.filter((it) => {
        if (winIds && !winIds.has(it.id)) return false;
        if (state.typeFilter !== 'all' && it.update_type !== state.typeFilter) return false;
        if (state.boardFilter !== 'All Boards' && String(it.conducting_body || '').toLowerCase() !== state.boardFilter.toLowerCase()) return false;
        if (state.statusFilter === 'live' && it.status !== 'published') return false;
        if (state.statusFilter === 'draft' && it.status === 'published') return false;
        if (state.statusFilter === 'closed' && it.lifecycle_status !== 'closed') return false;
        if (state.statusFilter === 'missing_or' && String(it.title_or || '').trim()) return false;
        if (state.search && !`${it.title_en} ${it.title_or} ${it.conducting_body} ${it.advt_no}`.toLowerCase().includes(state.search)) return false;
        return true;
      });
      if (!filtered.length) {
        list.appendChild(el('div', 'ex518-empty', 'No exam updates match this filter.'));
      } else {
        filtered.forEach((it) => {
          const row = el('div', `ex518-row${state.selectedId === it.id ? ' is-selected' : ''}`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = state.checkedIds.has(it.id);
          chk.addEventListener('change', () => {
            if (chk.checked) state.checkedIds.add(it.id);
            else state.checkedIds.delete(it.id);
            render();
          });
          const main = el('div', 'ex518-row__main');
          main.appendChild(el('div', 'ex518-row__title', `${it.is_pinned ? '📌 ' : ''}${it.title_en}`));
          const meta = el('div', 'ex518-row__meta');
          meta.append(
            el('span', 'ex518-pill', TYPE_LABEL[it.update_type] || it.update_type),
            el('span', 'ex518-pill', it.conducting_body),
            el('span', 'ex518-pill', it.title_or ? 'EN+ଓଡ଼ିଆ' : 'EN only')
          );
          const cd = buildCountdownBadgeSpec(it);
          if (cd) {
            const toneCls = cd.tone === 'err' ? 'ex518-pill--err' : (cd.tone === 'warn' ? 'ex518-pill--warn' : (cd.tone === 'ok' ? 'ex518-pill--ok' : ''));
            meta.appendChild(el('span', `ex518-pill ${toneCls}`.trim(), cd.text));
          }
          const seoBtn = el('button', `ex518-pill ex518-pill-btn ${it.seo_score >= 95 ? 'ex518-pill--ok' : 'ex518-pill--warn'}`, `SEO ${it.seo_score}%`);
          seoBtn.type = 'button';
          seoBtn.title = 'Click to inspect & auto-fix missing SEO fields to 100%';
          seoBtn.addEventListener('click', () => {
            state.selectedId = it.id;
            state.pdfDraft = null;
            state.seoChecklistOpen = true;
            loadStudio();
          });
          meta.appendChild(seoBtn);
          if (state.linkResults[it.id]) {
            const lr = state.linkResults[it.id];
            const okLink = lr.ok === true || (lr.status >= 200 && lr.status < 400);
            const ms = lr.latencyMs || lr.ms || 1;
            const lBadge = el(
              'span',
              `ex518-pill ${okLink ? 'ex518-pill--ok' : 'ex518-pill--err'}`,
              okLink ? `✓ ${lr.status} · ${ms}ms` : `✕ Broken (${lr.status || 'ERR'})`
            );
            if (lr.url) lBadge.title = lr.url;
            meta.appendChild(lBadge);
          }
          main.appendChild(meta);

          const acts = el('div', 'ex518-group');
          const onOff = el('button', `ex518-btn${it.status === 'published' ? ' ex518-btn--primary' : ''}`, it.status === 'published' ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', id: it.id }, 'Live visibility toggled.'));
          const pin = el('button', 'ex518-btn', it.is_pinned ? 'Unpin' : 'Pin');
          pin.type = 'button';
          pin.addEventListener('click', () => postStudio({ action: 'toggle_pin', id: it.id }, 'Pin toggled.'));
          const ed = el('button', 'ex518-btn', 'Edit');
          ed.type = 'button';
          ed.addEventListener('click', () => { state.selectedId = it.id; loadStudio(); });
          const bc = el('button', 'ex518-btn', 'Broadcast');
          bc.type = 'button';
          bc.addEventListener('click', () => copyBroadcast(it));
          const dup = el('button', 'ex518-btn', 'Duplicate');
          dup.type = 'button';
          dup.addEventListener('click', () => postStudio({ action: 'duplicate_exam', id: it.id }, 'Duplicated as draft.'));
          const tr = el('button', 'ex518-btn ex518-btn--danger', 'Trash');
          tr.type = 'button';
          tr.addEventListener('click', () => postStudio({ action: 'trash_exam', id: it.id }, 'Moved to Trash.'));
          acts.append(onOff, pin, ed, bc, dup, tr);

          row.append(chk, main, acts);
          list.appendChild(row);
        });
      }
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Exam Composer + Rich Mobile/Dark Live Preview + Interactive 100% SEO Checklist
    const right = el('div', 'ex518-card ex518-sticky');
    const blankExam = {
      id: '', title_en: '', title_or: '', summary_en: '', summary_or: '', update_type: 'admit_card', conducting_body: 'OSSC',
      advt_no: '', parent_job_id: '', lifecycle_status: 'live', exam_date: '', city_slip_date: '',
      admit_release_date: '', objection_start: '', objection_end: '', objection_fee: '', result_dv_date: '',
      login_credentials: '', direct_portal_url: '', mirror_url: '', official_pdf_url: '', cutoffs_json: '[]', seo_score: 0
    };
    const foundItem = d.items.find((x) => x.id === state.selectedId);
    const active = foundItem || (state.pdfDraft ? { ...blankExam, ...state.pdfDraft } : blankExam);

    const pHead = el('div', 'ex518-group');
    pHead.appendChild(el('strong', '', active.id ? 'Edit Exam Update' : (state.pdfDraft ? 'New Draft from PDF' : 'New Exam Update')));
    const seoBadgeBtn = el('button', `ex518-pill ex518-pill-btn ${active.seo_score >= 95 ? 'ex518-pill--ok' : 'ex518-pill--warn'}`, `NewsArticle ${active.seo_score || 0}%`);
    seoBadgeBtn.type = 'button';
    seoBadgeBtn.title = 'Click to open interactive SEO checklist';
    pHead.appendChild(seoBadgeBtn);
    const pView = el('button', `ex518-btn${state.previewViewport === 'mobile' ? ' is-active' : ''}`, state.previewViewport === 'mobile' ? '📱 Mobile (390px)' : '🖥 Desktop');
    pView.type = 'button';
    pView.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });
    const pLang = el('button', `ex518-btn${state.previewLang === 'or' ? ' is-active' : ''}`, state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', `ex518-btn${state.previewTheme === 'dark' ? ' is-active' : ''}`, state.previewTheme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pView, pLang, pTheme);
    right.appendChild(pHead);

    // Rich Mini-Preview (Countdown Badge + Title + Login Credentials Callout + Portal/Mirror CTAs + Cut-Offs)
    const prev = el('div', `ex518-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    const prevPills = el('div', 'ex518-row__meta');
    const prevTitle = el('div', 'ex518-row__title');
    const prevMeta = el('div', 'ex518-row__meta');
    const prevCredsBox = el('div', 'ex518-prev-creds');
    const prevCtas = el('div', 'ex518-prev-ctas');
    const prevCutoffsBox = el('div', 'ex518-prev-cutoffs');
    prev.append(prevPills, prevTitle, prevMeta, prevCredsBox, prevCtas, prevCutoffsBox);
    right.appendChild(prev);

    // Interactive NewsArticle SEO 100% Checklist + 1-Click Auto-Fix
    const seoBar = el('div', 'ex518-seo-bar');
    const seoHead = el('div', 'ex518-seo-head');
    const seoDet = el('details', 'ex518-seo-det');
    if (state.seoChecklistOpen) seoDet.open = true;
    const seoSummary = el('summary', '', 'NewsArticle + Event + FAQPage SEO Checklist');
    const seoList = el('ul', 'ex518-seo-list');
    seoDet.append(seoSummary, seoList);
    const autoFixSeoBtn = el('button', 'ex518-btn ex518-btn--ok', state.seoFixing ? 'Auto-Fixing…' : '✦ Auto-Fix SEO to 100%');
    autoFixSeoBtn.type = 'button';
    autoFixSeoBtn.disabled = state.seoFixing;
    const seoToast = el('div', 'ex518-row__meta');
    seoHead.append(seoDet, autoFixSeoBtn);
    seoBar.append(seoHead, seoToast);
    right.appendChild(seoBar);
    seoBadgeBtn.addEventListener('click', () => {
      seoDet.open = !seoDet.open;
      state.seoChecklistOpen = seoDet.open;
    });

    const form = el('form', 'ex518-form');
    form.setAttribute('data-cso-native-actions', '1');
    const fTitleEn = makeField('Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fSumEn = makeField('Summary (EN — NewsArticle Snippet)', 'textarea', active.summary_en || '', null, true);
    const fSumOr = makeField('Summary (ଓଡ଼ିଆ)', 'textarea', active.summary_or || '', null, true);
    const fType = makeField('Update Type', 'select', active.update_type, TYPES);
    const fBoard = makeField('Conducting Body', 'text', active.conducting_body);
    const fAdvt = makeField('Advt. / Notice No.', 'text', active.advt_no);
    const fStatus = makeField('Lifecycle Status', 'select', active.lifecycle_status, [['live', 'Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['closed', 'Closed']]);
    const parentOpts = [['', 'None'], ...(d.parentJobs || []).map((j) => [j.id, `${j.title_en}${j.advt_number ? ' (' + j.advt_number + ')' : ''}`])];
    const fParent = makeField('Link Parent Job Drive', 'select', active.parent_job_id, parentOpts, true);

    // Two-Way Parent Job Sync Toggle
    const syncParentWrap = el('label', 'ex518-sync-check ex518-field--full');
    const syncParentChk = document.createElement('input');
    syncParentChk.type = 'checkbox';
    syncParentChk.checked = Boolean(active.parent_job_id);
    syncParentWrap.append(syncParentChk, document.createTextNode('Also advance linked Parent Job 7-Stage Lifecycle (Admit Card Out / Answer Key / Result Out) on Save'));

    const fExamDate = makeField('Exam Date', 'date', active.exam_date);
    const fCityDate = makeField('City Slip Date', 'date', active.city_slip_date);
    const fAdmitDate = makeField('Admit Card Release', 'date', active.admit_release_date);
    const fObjStart = makeField('Objection Start', 'date', active.objection_start);
    const fObjEnd = makeField('Objection End', 'date', active.objection_end);
    const fObjFee = makeField('Objection Fee (e.g. ₹100/Q)', 'text', active.objection_fee);
    const fResDate = makeField('Result / DV Date', 'date', active.result_dv_date);
    const fLogin = makeField('Login Credentials Required', 'text', active.login_credentials, null, true);
    // 1-Click Login Credentials Quick-Preset Chips
    const credPresetsRow = el('div', 'ex518-presets');
    LOGIN_CREDENTIAL_PRESETS.forEach((preset) => {
      const chip = el('button', 'ex518-btn ex518-btn--sm', `+ ${preset}`);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        fLogin.inp.value = preset;
        state.dirty = true;
        syncPreviewLive();
      });
      credPresetsRow.appendChild(chip);
    });
    fLogin.f.appendChild(credPresetsRow);

    const fPortal = makeField('Direct Official Portal URL', 'url', active.direct_portal_url, null, true);
    const fMirror = makeField('Backup Mirror URL', 'url', active.mirror_url, null, true);

    // Two-Way Auto-Fill when selecting a Link Parent Job Drive
    fParent.inp.addEventListener('change', () => {
      const chosen = (d.parentJobs || []).find((j) => String(j.id) === String(fParent.inp.value));
      if (!chosen) return;
      if (!fBoard.inp.value.trim() || fBoard.inp.value.trim() === 'OSSC') {
        if (chosen.organisation_en) fBoard.inp.value = chosen.organisation_en;
      }
      if (!fAdvt.inp.value.trim() && chosen.advt_number) fAdvt.inp.value = chosen.advt_number;
      if (!fTitleOr.inp.value.trim() && chosen.title_or) fTitleOr.inp.value = chosen.title_or;
      if (!fPortal.inp.value.trim() && (chosen.official_apply_url || chosen.official_website_url)) {
        fPortal.inp.value = chosen.official_apply_url || chosen.official_website_url;
      }
      syncParentChk.checked = true;
      state.dirty = true;
      syncPreviewLive();
    });

    // Official Notice / Result PDF URL + Direct R2 Upload
    const fPdfWrap = el('div', 'ex518-field ex518-field--full');
    const pdfLabel = el('label', '', 'Official Notice / Result PDF URL');
    const pdfInputId = 'ex518-pdf-url-input';
    pdfLabel.setAttribute('for', pdfInputId);
    const pdfRow = el('div', 'ex518-pdf-row');
    const pdfInp = el('input', 'ex518-input ex518-pdf-input');
    pdfInp.type = 'text';
    pdfInp.id = pdfInputId;
    pdfInp.placeholder = 'https://... or upload directly to R2 (/files/...)';
    pdfInp.value = active.official_pdf_url || '';

    const pdfFileInp = el('input', 'ex518-file-hidden');
    pdfFileInp.type = 'file';
    pdfFileInp.accept = 'application/pdf,.pdf';
    const pdfUploadBtn = el('button', 'ex518-btn ex518-btn--primary', '⬆ Upload PDF to R2');
    pdfUploadBtn.type = 'button';
    const pdfOpenLink = el('a', 'ex518-btn ex518-pdf-open', 'Open PDF ↗');
    pdfOpenLink.target = '_blank';
    pdfOpenLink.rel = 'noopener noreferrer';
    const pdfStatus = el('div', 'ex518-pdf-status');

    function syncPdfOpenLink() {
      const val = pdfInp.value.trim();
      if (val) {
        pdfOpenLink.href = val;
        pdfOpenLink.classList.remove('is-hidden');
      } else {
        pdfOpenLink.removeAttribute('href');
        pdfOpenLink.classList.add('is-hidden');
      }
    }
    syncPdfOpenLink();
    pdfInp.addEventListener('input', () => { state.dirty = true; syncPdfOpenLink(); });
    pdfInp.addEventListener('change', () => { state.dirty = true; syncPdfOpenLink(); });
    pdfUploadBtn.addEventListener('click', () => { pdfFileInp.click(); });
    pdfFileInp.addEventListener('change', async () => {
      const file = pdfFileInp.files && pdfFileInp.files[0];
      pdfFileInp.value = '';
      if (!file) return;
      pdfUploadBtn.disabled = true;
      pdfUploadBtn.textContent = 'Uploading…';
      pdfStatus.className = 'ex518-pdf-status ex518-pill';
      pdfStatus.textContent = `Uploading "${file.name}" to Cloudflare R2…`;
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'Jobs');
        const res = await fetch('/api/admin/files', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-CSO-CSRF': '1' },
          body: fd
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok || !out.item) {
          throw new Error((out && out.error) || `Upload failed (HTTP ${res.status})`);
        }
        const r2Url = out.item.clean_url || (out.item.file_key ? `/files/${out.item.file_key}` : '');
        if (!r2Url) throw new Error('Upload succeeded without a public URL.');
        pdfInp.value = r2Url;
        state.dirty = true;
        syncPdfOpenLink();
        pdfStatus.className = 'ex518-pdf-status ex518-pill ex518-pill--ok';
        pdfStatus.textContent = `Uploaded to R2: ${r2Url}`;
      } catch (err) {
        pdfStatus.className = 'ex518-pdf-status ex518-pill ex518-pill--err';
        pdfStatus.textContent = err && err.message ? err.message : 'PDF upload to R2 failed.';
      } finally {
        pdfUploadBtn.disabled = false;
        pdfUploadBtn.textContent = '⬆ Upload PDF to R2';
      }
    });

    pdfRow.append(pdfInp, pdfFileInp, pdfUploadBtn, pdfOpenLink);
    fPdfWrap.append(pdfLabel, pdfRow, pdfStatus);

    // Visual Category Cut-Offs Builder
    let cutoffRows = parseCutoffs(active.cutoffs_json);
    const cutoffsWrap = el('div', 'ex518-field ex518-field--full ex518-cutoffs');
    const cutoffsHead = el('div', 'ex518-cutoffs__head');
    cutoffsHead.appendChild(el('span', 'ex518-cutoffs__title', 'Category Cut-Offs'));
    const cutoffsBtns = el('div', 'ex518-group');
    const presetBtn = el('button', 'ex518-btn', '+ Odisha Preset (UR/SEBC/SC/ST/Women/PwD)');
    presetBtn.type = 'button';
    const addRowBtn = el('button', 'ex518-btn ex518-btn--primary', '+ Add Row');
    addRowBtn.type = 'button';
    cutoffsBtns.append(presetBtn, addRowBtn);
    cutoffsHead.appendChild(cutoffsBtns);
    const cutoffsBody = el('div', 'ex518-cutoffs__rows');
    cutoffsWrap.append(cutoffsHead, cutoffsBody);

    const seoTargets = {
      title_en: fTitleEn,
      title_or: fTitleOr,
      summary_en: fSumEn,
      conducting_body: fBoard,
      official_url: fPortal,
      exam_date: fExamDate
    };

    function focusSeoField(key) {
      const target = seoTargets[key];
      if (!target) return;
      target.f.classList.remove('is-seo-focus');
      void target.f.offsetWidth;
      target.f.classList.add('is-seo-focus');
      target.f.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => target.f.classList.remove('is-seo-focus'), 2200);
      if (target.inp && typeof target.inp.focus === 'function') target.inp.focus();
    }

    function refreshSeoChecklist() {
      const items = [
        { field: 'title_en', label: 'Headline / Title (EN) >= 8 chars', passed: fTitleEn.inp.value.trim().length >= 8, weight: 20 },
        { field: 'title_or', label: 'Odia Headline Parity (title_or)', passed: fTitleOr.inp.value.trim().length >= 4, weight: 15 },
        { field: 'summary_en', label: 'NewsArticle Summary (EN >= 25 chars)', passed: fSumEn.inp.value.trim().length >= 25, weight: 15 },
        { field: 'conducting_body', label: 'Conducting Body (OPSC / OSSC / OSSSC)', passed: Boolean(fBoard.inp.value.trim()), weight: 15 },
        { field: 'official_url', label: 'Official Portal or PDF URL', passed: Boolean(fPortal.inp.value.trim() || pdfInp.value.trim()), weight: 15 },
        { field: 'exam_date', label: 'Exam / Objection / Result Date (Event JSON-LD)', passed: Boolean(fExamDate.inp.value || fObjEnd.inp.value || fResDate.inp.value || fAdmitDate.inp.value), weight: 15 },
        { field: 'updated_at', label: 'Freshness & NewsArticle Timestamps', passed: true, weight: 5 }
      ];
      const passedCount = items.filter((c) => c.passed).length;
      const missingCount = items.length - passedCount;
      const liveScore = Math.min(100, items.reduce((s, c) => s + (c.passed ? c.weight : 0), 0));

      seoBadgeBtn.className = `ex518-pill ex518-pill-btn ${liveScore >= 95 ? 'ex518-pill--ok' : 'ex518-pill--warn'}`;
      seoBadgeBtn.textContent = `NewsArticle ${liveScore}%`;
      seoSummary.textContent = `NewsArticle SEO Checklist (${passedCount}/${items.length} passed${missingCount ? ` · ${missingCount} missing` : ' · 100% Ready'})`;
      autoFixSeoBtn.disabled = state.seoFixing || missingCount === 0;

      seoList.replaceChildren();
      items.forEach((c) => {
        const li = document.createElement('li');
        if (c.passed) {
          li.textContent = `✅ ${c.label}`;
        } else {
          const btn = el('button', 'ex518-seo-item-btn', `⚠️ ${c.label} — Click to highlight field`);
          btn.type = 'button';
          btn.addEventListener('click', () => focusSeoField(c.field));
          li.appendChild(btn);
        }
        seoList.appendChild(li);
      });
    }

    function syncPreviewLive() {
      const t = (state.previewLang === 'or' && fTitleOr.inp.value.trim()) ? fTitleOr.inp.value.trim() : (fTitleEn.inp.value.trim() || 'Untitled Exam Update');
      prevTitle.textContent = t;
      const bVal = fBoard.inp.value.trim() || 'OSSC';
      const tpVal = TYPE_LABEL[fType.inp.value] || fType.inp.value;
      const lgVal = fLogin.inp.value.trim();

      const liveCd = buildCountdownBadgeSpec({
        update_type: fType.inp.value,
        exam_date: fExamDate.inp.value,
        objection_end: fObjEnd.inp.value,
        result_dv_date: fResDate.inp.value
      });
      prevPills.replaceChildren(
        el('span', 'ex518-pill', tpVal),
        el('span', 'ex518-pill', bVal)
      );
      if (liveCd) {
        const tCls = liveCd.tone === 'err' ? 'ex518-pill--err' : (liveCd.tone === 'warn' ? 'ex518-pill--warn' : (liveCd.tone === 'ok' ? 'ex518-pill--ok' : ''));
        prevPills.appendChild(el('span', `ex518-pill ${tCls}`.trim(), liveCd.text));
      }
      prevMeta.textContent = [
        fAdvt.inp.value.trim() ? `Advt: ${fAdvt.inp.value.trim()}` : '',
        fExamDate.inp.value ? `Exam: ${formatShortDate(fExamDate.inp.value)}` : '',
        fObjEnd.inp.value ? `Objection End: ${formatShortDate(fObjEnd.inp.value)}` : ''
      ].filter(Boolean).join(' · ') || 'Live public card preview';

      if (lgVal) {
        prevCredsBox.classList.remove('is-hidden');
        prevCredsBox.textContent = `🔑 Login Credentials Required: ${lgVal}`;
      } else {
        prevCredsBox.classList.add('is-hidden');
        prevCredsBox.textContent = '';
      }

      prevCtas.replaceChildren();
      prevCtas.appendChild(el('span', 'ex518-btn ex518-btn--primary ex518-btn--sm', fPortal.inp.value.trim() ? 'Direct Official Portal ↗' : 'Official Portal ↗'));
      if (fMirror.inp.value.trim()) {
        prevCtas.appendChild(el('span', 'ex518-btn ex518-btn--sm', 'Backup Mirror ↗'));
      }
      if (pdfInp.value.trim()) {
        prevCtas.appendChild(el('span', 'ex518-btn ex518-btn--sm', '📄 Official PDF ↗'));
      }

      const populated = cutoffRows.filter((r) => r.category.trim() || r.marks.trim() || r.remarks.trim());
      prevCutoffsBox.replaceChildren();
      if (!populated.length) {
        prevCutoffsBox.classList.add('is-hidden');
      } else {
        prevCutoffsBox.classList.remove('is-hidden');
        prevCutoffsBox.appendChild(el('div', 'ex518-prev-cutoffs__lbl', 'Category Cut-Off Marks'));
        const grid = el('div', 'ex518-prev-cutoffs__grid');
        populated.forEach((r) => {
          const chip = el('div', 'ex518-prev-cutoffs__item');
          chip.append(
            el('span', 'ex518-prev-cutoffs__cat', r.category || 'Category'),
            el('strong', 'ex518-prev-cutoffs__val', r.marks || 'TBA')
          );
          if (r.remarks) chip.appendChild(el('span', 'ex518-prev-cutoffs__rem', r.remarks));
          grid.appendChild(chip);
        });
        prevCutoffsBox.appendChild(grid);
      }
      refreshSeoChecklist();
    }

    function renderCutoffRows() {
      cutoffsBody.replaceChildren();
      if (!cutoffRows.length) {
        cutoffsBody.appendChild(el('div', 'ex518-cutoffs__empty', 'No cut-offs added yet. Click "+ Odisha Preset" or "+ Add Row" to add UR / SEBC / SC / ST / Women / PwD cut-off marks.'));
        syncPreviewLive();
        return;
      }
      const cols = el('div', 'ex518-cutoffs__cols');
      cols.append(el('span', '', 'Category'), el('span', '', 'Cut-Off Marks'), el('span', '', 'Remarks / Sub-category'), el('span', '', ''));
      cutoffsBody.appendChild(cols);
      cutoffRows.forEach((rowObj, idx) => {
        const rEl = el('div', 'ex518-cutoffs__row');
        const cIn = el('input', 'ex518-input');
        cIn.type = 'text';
        cIn.placeholder = 'e.g. UR, SEBC, SC';
        cIn.value = rowObj.category;
        cIn.setAttribute('aria-label', 'Cut-off category');
        cIn.addEventListener('input', () => { rowObj.category = cIn.value; state.dirty = true; syncPreviewLive(); });

        const mIn = el('input', 'ex518-input');
        mIn.type = 'text';
        mIn.placeholder = 'e.g. 142.50';
        mIn.value = rowObj.marks;
        mIn.setAttribute('aria-label', 'Cut-off marks');
        mIn.addEventListener('input', () => { rowObj.marks = mIn.value; state.dirty = true; syncPreviewLive(); });

        const remIn = el('input', 'ex518-input');
        remIn.type = 'text';
        remIn.placeholder = 'e.g. Male / Women / Ex-SM';
        remIn.value = rowObj.remarks;
        remIn.setAttribute('aria-label', 'Cut-off remarks');
        remIn.addEventListener('input', () => { rowObj.remarks = remIn.value; state.dirty = true; syncPreviewLive(); });

        const rmBtn = el('button', 'ex518-btn ex518-btn--danger ex518-cutoffs__rm', '×');
        rmBtn.type = 'button';
        rmBtn.setAttribute('aria-label', `Remove cut-off row ${idx + 1}`);
        rmBtn.addEventListener('click', () => {
          cutoffRows.splice(idx, 1);
          state.dirty = true;
          renderCutoffRows();
        });

        rEl.append(cIn, mIn, remIn, rmBtn);
        cutoffsBody.appendChild(rEl);
      });
      syncPreviewLive();
    }

    presetBtn.addEventListener('click', () => {
      const existingCats = new Set(cutoffRows.map((r) => r.category.trim().toLowerCase()));
      ODISHA_CUTOFF_PRESET.forEach((p) => {
        if (!existingCats.has(p.category.toLowerCase())) {
          cutoffRows.push({ category: p.category, marks: p.marks, remarks: p.remarks });
        }
      });
      state.dirty = true;
      renderCutoffRows();
    });
    addRowBtn.addEventListener('click', () => {
      cutoffRows.push({ category: '', marks: '', remarks: '' });
      state.dirty = true;
      renderCutoffRows();
    });

    [
      fTitleEn.inp, fTitleOr.inp, fSumEn.inp, fSumOr.inp, fType.inp, fBoard.inp, fAdvt.inp,
      fExamDate.inp, fAdmitDate.inp, fObjEnd.inp, fResDate.inp, fLogin.inp, fPortal.inp, fMirror.inp, pdfInp
    ].forEach((inp) => {
      inp.addEventListener('input', syncPreviewLive);
      inp.addEventListener('change', syncPreviewLive);
    });
    renderCutoffRows();

    form.append(fTitleEn.f, fTitleOr.f, fSumEn.f, fSumOr.f, fType.f, fBoard.f, fAdvt.f, fStatus.f, fParent.f, syncParentWrap, fExamDate.f, fCityDate.f, fAdmitDate.f, fObjStart.f, fObjEnd.f, fObjFee.f, fResDate.f, fLogin.f, fPortal.f, fMirror.f, fPdfWrap, cutoffsWrap);

    const buildPayload = (overrideStatus) => ({
      action: 'save_exam',
      id: active.id || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      summary_en: fSumEn.inp.value.trim(),
      summary_or: fSumOr.inp.value.trim(),
      update_type: fType.inp.value,
      conducting_body: fBoard.inp.value.trim() || 'OSSC',
      advt_no: fAdvt.inp.value.trim(),
      lifecycle_status: overrideStatus || fStatus.inp.value,
      parent_job_id: fParent.inp.value,
      sync_parent_job_stage: Boolean(syncParentChk.checked && fParent.inp.value),
      exam_date: fExamDate.inp.value,
      city_slip_date: fCityDate.inp.value,
      admit_release_date: fAdmitDate.inp.value,
      objection_start: fObjStart.inp.value,
      objection_end: fObjEnd.inp.value,
      objection_fee: fObjFee.inp.value.trim(),
      result_dv_date: fResDate.inp.value,
      login_credentials: fLogin.inp.value.trim(),
      direct_portal_url: fPortal.inp.value.trim(),
      mirror_url: fMirror.inp.value.trim(),
      official_pdf_url: pdfInp.value.trim(),
      cutoffs_json: serializeCutoffs(cutoffRows)
    });

    autoFixSeoBtn.addEventListener('click', async () => {
      if (!fTitleEn.inp.value.trim()) {
        seoToast.textContent = '✕ Enter Title (EN) first before auto-fixing SEO.';
        return;
      }
      state.seoFixing = true;
      autoFixSeoBtn.disabled = true;
      autoFixSeoBtn.textContent = 'Auto-Fixing…';
      try {
        const r = await fetch('/api/admin/exams-studio', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
          body: JSON.stringify({ action: 'auto_fix_seo', exam: buildPayload(fStatus.inp.value) })
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.ok || !res.filled) throw new Error((res && res.error) || `HTTP ${r.status}`);
        const fl = res.filled;
        let count = 0;
        if (fl.title_or && !fTitleOr.inp.value.trim()) { fTitleOr.inp.value = fl.title_or; count += 1; }
        if (fl.conducting_body && !fBoard.inp.value.trim()) { fBoard.inp.value = fl.conducting_body; count += 1; }
        if (fl.summary_en && fSumEn.inp.value.trim().length < 25) { fSumEn.inp.value = fl.summary_en; count += 1; }
        if (fl.summary_or && !fSumOr.inp.value.trim()) { fSumOr.inp.value = fl.summary_or; count += 1; }
        if (fl.exam_date && !fExamDate.inp.value) { fExamDate.inp.value = fl.exam_date; count += 1; }
        if (fl.login_credentials && !fLogin.inp.value.trim()) { fLogin.inp.value = fl.login_credentials; count += 1; }
        if (fl.direct_portal_url && !fPortal.inp.value.trim()) { fPortal.inp.value = fl.direct_portal_url; count += 1; }
        if (count > 0) state.dirty = true;
        syncPreviewLive();
        seoToast.textContent = `✓ Auto-filled ${count} SEO field(s) via ${res.provider || '$0 AI'}. Click Save & Sync Live.`;
      } catch (err) {
        seoToast.textContent = `✕ Auto-Fix failed: ${(err && err.message) || 'Unknown error'}`;
      } finally {
        state.seoFixing = false;
        autoFixSeoBtn.textContent = '✦ Auto-Fix SEO to 100%';
        refreshSeoChecklist();
      }
    });

    const acts = el('div', 'ex518-form-actions ex518-field--full');
    const savePub = el('button', 'ex518-btn ex518-btn--primary', 'Save & Sync Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'ex518-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload('draft'), 'Saved as draft.'));
    acts.append(savePub, saveDraft);
    if (active.slug) {
      const viewLive = el('a', 'ex518-btn', 'View Live ↗');
      viewLive.href = `https://csodisha.com/exam-updates/${encodeURIComponent(active.slug)}`;
      viewLive.target = '_blank';
      viewLive.rel = 'noopener noreferrer';
      acts.appendChild(viewLive);
    }
    form.appendChild(acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload('live'), 'Exam update synced live.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._ex518Form = form;

    // 5-Version Revision Rollback
    const revs = (d.revisions || []).filter((r) => String(r.exam_id) === String(active.id)).slice(0, 5);
    if (revs.length) {
      const revBox = el('div', 'ex518-revisions');
      revBox.appendChild(el('strong', 'ex518-revisions__title', '5-Version Revision Rollback'));
      const revCtrl = el('div', 'ex518-group');
      const revSel = el('select', 'ex518-input ex518-revisions__sel');
      revSel.setAttribute('aria-label', 'Select revision to restore');
      revs.forEach((rv) => {
        const op = document.createElement('option');
        op.value = String(rv.id);
        op.textContent = `${rv.label} · ${String(rv.created_at || '').slice(0, 16)}`;
        revSel.appendChild(op);
      });
      const rbBtn = el('button', 'ex518-btn', 'Rollback Selected');
      rbBtn.type = 'button';
      rbBtn.addEventListener('click', () => {
        if (revSel.value) postStudio({ action: 'rollback_revision', revision_id: revSel.value }, 'Rolled back revision.');
      });
      revCtrl.append(revSel, rbBtn);
      revBox.appendChild(revCtrl);
      right.appendChild(revBox);
    }

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalTab(wrap, d) {
    const card = el('section', 'ex518-card');
    card.appendChild(el('h2', '', 'Portal Features & Homepage Admit/Keys/Results Sync'));
    const cfg = d.portalConfig || {};
    const form = el('form', 'ex518-form');
    form.setAttribute('data-cso-native-actions', '1');
    const f1 = makeField('Category Tabs Visible', 'select', String(cfg.show_category_tabs !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const f2 = makeField('Board Filter Chips', 'select', String(cfg.show_board_chips !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const f3 = makeField('Urgent Objection Ribbon', 'select', String(cfg.urgent_objection_ribbon !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const f4 = makeField('Auto-Archive Closed Objections', 'select', String(cfg.auto_archive_closed_objections !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    const f5 = makeField('On-Device Tool Cross-Links', 'select', String(cfg.show_tool_crosslinks !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    const f6 = makeField('Sync Homepage Admit/Keys/Results Widget', 'select', String(cfg.sync_homepage_widget !== false), [['true', 'Synced Live'], ['false', 'Paused']]);
    const save = el('button', 'ex518-btn ex518-btn--primary', 'Save Portal Features');
    save.type = 'submit';
    form.append(f1.f, f2.f, f3.f, f4.f, f5.f, f6.f, save);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_portal_config',
        config: {
          show_category_tabs: f1.inp.value === 'true',
          show_board_chips: f2.inp.value === 'true',
          urgent_objection_ribbon: f3.inp.value === 'true',
          auto_archive_closed_objections: f4.inp.value === 'true',
          show_tool_crosslinks: f5.inp.value === 'true',
          sync_homepage_widget: f6.inp.value === 'true'
        }
      }, 'Portal features synced.');
    });
    card.appendChild(form);
    wrap.appendChild(card);
  }

  function renderSeoTab(wrap, d) {
    const card = el('section', 'ex518-card');
    card.appendChild(el('h2', '', 'NewsArticle + Event + FAQPage SEO & Instant Indexing'));
    const avgSeo = d.items.length ? Math.round(d.items.reduce((s, x) => s + (x.seo_score || 0), 0) / d.items.length) : 0;
    const lowCount = d.items.filter((x) => (x.seo_score || 0) < 100).length;
    card.appendChild(el('p', 'ex518-row__meta', `Average NewsArticle + Event + FAQPage Readiness: ${avgSeo}% across ${d.items.length} exam updates (${lowCount} below 100%).`));
    const g = el('div', 'ex518-group');
    [['Sitemap XML', '/sitemap.xml'], ['RSS Feed', '/feed.xml']].forEach(([lbl, href]) => {
      const a = el('a', 'ex518-btn', `${lbl} ↗`);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      g.appendChild(a);
    });
    if (lowCount > 0) {
      const fixAll = el('button', 'ex518-btn ex518-btn--ok', `✦ Batch Auto-Fix ${lowCount} Updates to 100% SEO`);
      fixAll.type = 'button';
      fixAll.addEventListener('click', () => postStudio({ action: 'auto_fix_seo', batch: true }));
      g.appendChild(fixAll);
    }
    const ping = el('button', 'ex518-btn ex518-btn--primary', 'Ping IndexNow for Active Exam Updates');
    ping.type = 'button';
    ping.addEventListener('click', () => postStudio({ action: 'ping_indexing' }));
    g.appendChild(ping);
    card.appendChild(g);
    wrap.appendChild(card);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'ex518-wrap');
    wrap.setAttribute('data-cso-active-view', 'exams-v546');
    const d = state.data;

    // Sticky Top Action Bar
    const bar = el('section', 'ex518-bar');
    const barL = el('div', 'ex518-group');
    const addBtn = el('button', 'ex518-btn ex518-btn--primary', '+ Add Exam Update');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => { state.tab = 'updates'; state.selectedId = '__new__'; state.pdfDraft = null; render(); });
    const pdfPostInput = el('input', 'ex518-file-hidden');
    pdfPostInput.type = 'file';
    pdfPostInput.accept = 'application/pdf,.pdf';
    pdfPostInput.addEventListener('change', () => {
      const f = pdfPostInput.files && pdfPostInput.files[0];
      pdfPostInput.value = '';
      if (f) uploadPdfToPost(f);
    });
    const pdfPostBtn = el('button', 'ex518-btn ex518-btn--info', state.pdfUploading ? '📄 Extracting PDF…' : '📄 Upload PDF-to-Post');
    pdfPostBtn.type = 'button';
    pdfPostBtn.disabled = state.pdfUploading;
    pdfPostBtn.addEventListener('click', () => pdfPostInput.click());
    const verBtn = el('button', 'ex518-btn', 'Verify Portal & PDF Links');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const prevDraft = el('a', 'ex518-btn', 'Preview Draft Portal ↗');
    prevDraft.href = 'https://csodisha.com/exam-updates/?preview=draft';
    prevDraft.target = '_blank';
    prevDraft.rel = 'noopener noreferrer';
    const liveUrl = el('a', 'ex518-btn', 'Open Live Exam Updates ↗');
    liveUrl.href = 'https://csodisha.com/exam-updates/';
    liveUrl.target = '_blank';
    liveUrl.rel = 'noopener noreferrer';
    barL.append(addBtn, pdfPostInput, pdfPostBtn, verBtn, prevDraft, liveUrl);

    const barR = el('div', 'ex518-group');
    if (d && d.syncedAt) {
      const syncPill = el('span', 'ex518-pill', formatIstSync(d.syncedAt));
      syncPill.title = `Raw UTC: ${d.syncedAt}`;
      barR.appendChild(syncPill);
    }
    const refBtn = el('button', 'ex518-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadStudio);
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `ex518-pill ${state.toastKind === 'err' ? 'ex518-pill--err' : 'ex518-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'ex518-empty', state.error || 'Loading Exam Updates Studio...');
      if (state.error) {
        const retry = el('button', 'ex518-btn ex518-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    // 3-Tab Navigation
    const tabs = el('div', 'ex518-tabs');
    [
      ['updates', 'Exam Updates & Windows'],
      ['portal', 'Portal Features & Homepage Sync'],
      ['seo', 'SEO & Instant Indexing']
    ].forEach(([k, lbl]) => {
      const b = el('button', `ex518-btn${state.tab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.tab = k; render(); });
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'updates') renderUpdatesTab(wrap, d);
    else if (state.tab === 'portal') renderPortalTab(wrap, d);
    else renderSeoTab(wrap, d);

    root.replaceChildren(wrap);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      if (state.mountEl && state.mountEl._ex518Form && document.body.contains(state.mountEl._ex518Form)) {
        e.preventDefault();
        state.mountEl._ex518Form.requestSubmit();
      }
    }
  });

  window.CSOExamsStudioV518 = {
    render(container, _headerActions, extraId) {
      state.mountEl = container;
      if (extraId === 'new') state.selectedId = '__new__';
      loadStudio();
    }
  };
})();

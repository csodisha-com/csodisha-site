/**
 * Admin Studio — Exam Updates Studio (v518)
 * 3-Tab Odisha Exam Lifecycle Command Center · Strict CSP · X-CSO-CSRF: 1
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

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
    typeFilter: 'all',
    boardFilter: 'All Boards',
    statusFilter: 'all',
    search: '',
    selectedId: null,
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
          state.toast = 'Verified official portal & PDF server status.';
          render();
          return;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow queued for ${res.indexNow?.url || '/exam-updates/'}.`;
          render();
          return;
        }
        if (res.id) state.selectedId = res.id;
        state.checkedIds.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = okMsg || 'Saved & synced live.';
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
        if (v === val) o.selected = true;
        inp.appendChild(o);
      });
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

    // Urgent Windows Health Strip
    const qCard = el('section', 'ex518-card');
    const qTabs = el('div', 'ex518-group');
    qTabs.appendChild(el('strong', '', 'Urgent Exam Windows:'));
    [
      ['activeObjections', `Open Objections (${d.queues.activeObjections.length})`],
      ['upcomingExams7d', `Upcoming <=7d (${d.queues.upcomingExams7d.length})`],
      ['liveAdmitCards', `Live Admit Cards (${d.queues.liveAdmitCards.length})`],
      ['recentResults', `Recent Results/DV (${d.queues.recentResults.length})`]
    ].forEach(([k, lbl]) => {
      const b = el('button', `ex518-btn${state.queueTab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.queueTab = k; render(); });
      qTabs.appendChild(b);
    });
    qCard.appendChild(qTabs);

    const qRows = (d.queues[state.queueTab] || []).slice(0, 5);
    if (qRows.length) {
      const ql = el('div', 'ex518-list');
      qRows.forEach((it) => {
        const row = el('div', 'ex518-row');
        const m = el('div', 'ex518-row__main');
        m.appendChild(el('div', 'ex518-row__title', it.title_en));
        m.appendChild(el('div', 'ex518-row__meta', `${it.conducting_body} · Exam: ${it.exam_date || '—'} · Objection End: ${it.objection_end || '—'}`));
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
        ed.addEventListener('click', () => { state.selectedId = it.id; loadStudio(); });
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

    // Type Pills
    const tRow = el('div', 'ex518-group');
    [['all', 'All Types'], ...TYPES].forEach(([k, lbl]) => {
      const b = el('button', `ex518-btn${state.typeFilter === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.typeFilter = k; render(); });
      tRow.appendChild(b);
    });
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
        d.trashedExams.forEach((it) => {
          const row = el('div', 'ex518-row');
          row.appendChild(el('div', 'ex518-row__title', it.title_en));
          const acts = el('div', 'ex518-group');
          const res = el('button', 'ex518-btn ex518-btn--primary', 'Restore');
          res.type = 'button';
          res.addEventListener('click', () => postStudio({ action: 'restore_exam', id: it.id }, 'Restored exam update.'));
          const del = el('button', 'ex518-btn ex518-btn--danger', 'Delete Permanently');
          del.type = 'button';
          del.addEventListener('click', () => {
            if (window.confirm(`Permanently delete "${it.title_en}"?`)) postStudio({ action: 'delete_permanent', id: it.id }, 'Permanently deleted.');
          });
          acts.append(res, del);
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
    } else {
      const filtered = d.items.filter((it) => {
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
            el('span', 'ex518-pill', it.title_or ? 'EN+ଓଡ଼ିଆ' : 'EN only'),
            el('span', `ex518-pill ${it.seo_score >= 70 ? 'ex518-pill--ok' : 'ex518-pill--warn'}`, `SEO ${it.seo_score}%`)
          );
          if (state.linkResults[it.id]) {
            const lr = state.linkResults[it.id];
            meta.appendChild(el('span', `ex518-pill ${lr.status >= 200 && lr.status < 400 ? 'ex518-pill--ok' : 'ex518-pill--err'}`, `HTTP ${lr.status} (${lr.ms}ms)`));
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

    // Right Pane: Sticky Exam Composer + Responsive Live Preview + Revisions
    const right = el('div', 'ex518-card ex518-sticky');
    const active = d.items.find((x) => x.id === state.selectedId) || {
      id: '', title_en: '', title_or: '', summary_en: '', update_type: 'admit_card', conducting_body: 'OSSC',
      advt_no: '', parent_job_id: '', lifecycle_status: 'live', exam_date: '', city_slip_date: '',
      admit_release_date: '', objection_start: '', objection_end: '', objection_fee: '', result_dv_date: '',
      login_credentials: '', direct_portal_url: '', mirror_url: '', official_pdf_url: '', cutoffs_json: '[]', seo_score: 0
    };

    const pHead = el('div', 'ex518-group');
    pHead.appendChild(el('strong', '', active.id ? 'Edit Exam Update' : 'New Exam Update'));
    pHead.appendChild(el('span', `ex518-pill ${active.seo_score >= 70 ? 'ex518-pill--ok' : 'ex518-pill--warn'}`, `NewsArticle ${active.seo_score || 0}%`));
    const pView = el('button', 'ex518-btn', state.previewViewport === 'mobile' ? 'Mobile 390px' : 'Desktop');
    pView.type = 'button';
    pView.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });
    const pLang = el('button', 'ex518-btn', state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', 'ex518-btn', state.previewTheme === 'dark' ? 'Dark' : 'Light');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pView, pLang, pTheme);
    right.appendChild(pHead);

    const prev = el('div', `ex518-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    prev.append(
      el('div', 'ex518-row__title', (state.previewLang === 'or' && active.title_or) ? active.title_or : (active.title_en || 'Untitled Exam Update')),
      el('div', 'ex518-row__meta', `${active.conducting_body} · ${TYPE_LABEL[active.update_type] || active.update_type}${active.login_credentials ? ' · 🔑 ' + active.login_credentials : ''}`)
    );
    right.appendChild(prev);

    const form = el('form', 'ex518-form');
    const fTitleEn = makeField('Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fType = makeField('Update Type', 'select', active.update_type, TYPES);
    const fBoard = makeField('Conducting Body', 'text', active.conducting_body);
    const fAdvt = makeField('Advt. / Notice No.', 'text', active.advt_no);
    const fStatus = makeField('Lifecycle Status', 'select', active.lifecycle_status, [['live', 'Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['closed', 'Closed']]);
    const parentOpts = [['', 'None'], ...(d.parentJobs || []).map((j) => [j.id, `${j.title_en}${j.advt_number ? ' (' + j.advt_number + ')' : ''}`])];
    const fParent = makeField('Link Parent Job Drive', 'select', active.parent_job_id, parentOpts, true);
    const fExamDate = makeField('Exam Date', 'date', active.exam_date);
    const fCityDate = makeField('City Slip Date', 'date', active.city_slip_date);
    const fAdmitDate = makeField('Admit Card Release', 'date', active.admit_release_date);
    const fObjStart = makeField('Objection Start', 'date', active.objection_start);
    const fObjEnd = makeField('Objection End', 'date', active.objection_end);
    const fObjFee = makeField('Objection Fee (e.g. ₹100/Q)', 'text', active.objection_fee);
    const fResDate = makeField('Result / DV Date', 'date', active.result_dv_date);
    const fLogin = makeField('Login Credentials Required', 'text', active.login_credentials, null, true);
    const fPortal = makeField('Direct Official Portal URL', 'url', active.direct_portal_url, null, true);
    const fMirror = makeField('Backup Mirror URL', 'url', active.mirror_url, null, true);
    const fPdf = makeField('Official Notice / Result PDF URL', 'url', active.official_pdf_url, null, true);
    const fCutoffs = makeField('Category Cut-Offs JSON (UR/SEBC/SC/ST/Women/PwD)', 'text', active.cutoffs_json || '[]', null, true);
    form.append(fTitleEn.f, fTitleOr.f, fType.f, fBoard.f, fAdvt.f, fStatus.f, fParent.f, fExamDate.f, fCityDate.f, fAdmitDate.f, fObjStart.f, fObjEnd.f, fObjFee.f, fResDate.f, fLogin.f, fPortal.f, fMirror.f, fPdf.f, fCutoffs.f);

    const buildPayload = (overrideStatus) => ({
      action: 'save_exam',
      id: active.id || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      update_type: fType.inp.value,
      conducting_body: fBoard.inp.value.trim() || 'OSSC',
      advt_no: fAdvt.inp.value.trim(),
      lifecycle_status: overrideStatus || fStatus.inp.value,
      parent_job_id: fParent.inp.value,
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
      official_pdf_url: fPdf.inp.value.trim(),
      cutoffs_json: fCutoffs.inp.value.trim() || '[]'
    });

    const acts = el('div', 'ex518-group ex518-field--full');
    const savePub = el('button', 'ex518-btn ex518-btn--primary', 'Save & Sync Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'ex518-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload('draft'), 'Saved as draft.'));
    acts.append(savePub, saveDraft);
    form.appendChild(acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload('live'), 'Exam update synced live.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._ex518Form = form;

    // 5-Version Revision Rollback
    const revs = (d.revisions || []).filter((r) => String(r.exam_id) === String(active.id)).slice(0, 5);
    if (revs.length) {
      right.appendChild(el('strong', '', 'Revision History (Last 5)'));
      const rList = el('div', 'ex518-list');
      revs.forEach((rv) => {
        const rr = el('div', 'ex518-row');
        rr.appendChild(el('div', 'ex518-row__meta', `${rv.label} · ${rv.created_at.slice(0, 16)}`));
        const rb = el('button', 'ex518-btn', 'Rollback');
        rb.type = 'button';
        rb.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: rv.id }, 'Rolled back revision.'));
        rr.appendChild(rb);
        rList.appendChild(rr);
      });
      right.appendChild(rList);
    }

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalTab(wrap, d) {
    const card = el('section', 'ex518-card');
    card.appendChild(el('h2', '', 'Portal Features & Homepage Admit/Keys/Results Sync'));
    const cfg = d.portalConfig || {};
    const form = el('form', 'ex518-form');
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
    card.appendChild(el('h2', '', 'NewsArticle SEO & Instant Indexing'));
    const avgSeo = d.items.length ? Math.round(d.items.reduce((s, x) => s + (x.seo_score || 0), 0) / d.items.length) : 0;
    card.appendChild(el('p', 'ex518-row__meta', `Average NewsArticle + BreadcrumbList Readiness: ${avgSeo}% across ${d.items.length} exam updates.`));
    const g = el('div', 'ex518-group');
    [['Sitemap XML', '/sitemap.xml'], ['RSS Feed', '/feed.xml']].forEach(([lbl, href]) => {
      const a = el('a', 'ex518-btn', `${lbl} ↗`);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      g.appendChild(a);
    });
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
    const d = state.data;

    // Sticky Top Action Bar
    const bar = el('section', 'ex518-bar');
    const barL = el('div', 'ex518-group');
    const addBtn = el('button', 'ex518-btn ex518-btn--primary', '+ Add Exam Update');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => { state.tab = 'updates'; state.selectedId = '__new__'; render(); });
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
    barL.append(addBtn, verBtn, prevDraft, liveUrl);

    const barR = el('div', 'ex518-group');
    if (d && d.syncedAt) barR.appendChild(el('span', 'ex518-pill', `Synced ${d.syncedAt.slice(11, 19)} UTC`));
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

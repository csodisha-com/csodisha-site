/**
 * Admin Studio — Jobs Publishing House (v517)
 * 4-Tab Recruitment & Google-for-Jobs Command Center · Strict CSP · X-CSO-CSRF: 1
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const STAGES = [
    ['short_notice', 'Short Notice'],
    ['notification_open', 'Notification Open'],
    ['date_extended', 'Date Extended'],
    ['closed', 'Closed'],
    ['admit_card_out', 'Admit Card Out'],
    ['answer_key', 'Answer Key'],
    ['result_dv', 'Result / DV']
  ];

  const STAGE_LABEL = Object.fromEntries(STAGES);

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
    tab: 'jobs', // jobs | portal | snippets | seo
    deadlineTab: 'expiredStillOpen',
    statusFilter: 'all',
    routeFilter: 'all',
    search: '',
    showTaxonomyDrawer: false,
    districtFilter: '',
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
      const qs = state.selectedId && state.selectedId !== '__new__' ? `?jobId=${encodeURIComponent(state.selectedId)}` : '';
      const r = await fetch(`/api/admin/jobs-studio${qs}`, { credentials: 'same-origin' });
      if (!r.ok) {
        state.error = `Jobs Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.dirty = false;
          if (!state.selectedId && d.jobs && d.jobs.length) {
            state.selectedId = d.jobs[0].id;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load Jobs Studio.';
        }
      }
    } catch {
      state.error = 'Network error contacting /api/admin/jobs-studio.';
    }
    render();
  }

  async function postStudio(payload, okMsg) {
    try {
      const r = await fetch('/api/admin/jobs-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const res = await r.json().catch(() => ({}));
      if (r.status === 409 && res.duplicateWarning) {
        if (window.confirm(`${res.duplicateWarning}\n\nProceed anyway?`)) {
          return postStudio({ ...payload, confirmDuplicate: true }, okMsg);
        }
        return;
      }
      if (r.ok && res.ok !== false) {
        if (payload.action === 'verify_links' && res.results) {
          state.linkResults = res.results;
          state.toastKind = 'ok';
          state.toast = 'Verified .gov.in & official apply links.';
          render();
          return;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow: ${res.indexNow?.status || 'ok'} · Google Indexing: ${res.googleIndexing?.status || 'checked'}`;
          render();
          return;
        }
        if (res.id) state.selectedId = res.id;
        state.checkedIds.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = okMsg || 'Saved & synced to D1.';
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

  function copyBroadcast(job) {
    const url = `https://csodisha.com/jobs/?slug=${encodeURIComponent(job.slug || job.id)}`;
    const txt = [
      `📢 ${job.title_en}`,
      job.title_or ? `🇮🇳 ${job.title_or}` : '',
      job.organisation_en ? `🏛️ Org: ${job.organisation_en}${job.advt_number ? ' (' + job.advt_number + ')' : ''}` : '',
      job.total_vacancies ? `👥 Vacancies: ${job.total_vacancies}` : '',
      job.effective_last_date ? `⏳ Last Date: ${job.effective_last_date}` : '',
      `🔗 Official Details & Apply: ${url}`
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        state.toastKind = 'ok';
        state.toast = 'Copied EN + ଓଡ଼ିଆ Telegram/WhatsApp alert!';
        render();
      }).catch(() => {});
    }
  }

  function makeField(label, type, val, options, full) {
    const f = el('div', `jb517-field${full ? ' jb517-field--full' : ''}`);
    f.appendChild(el('label', '', label));
    let inp;
    if (options) {
      inp = el('select', 'jb517-input');
      options.forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (v === val) o.selected = true;
        inp.appendChild(o);
      });
    } else {
      inp = el('input', 'jb517-input');
      inp.type = type || 'text';
      inp.value = val || '';
    }
    inp.addEventListener('input', () => { state.dirty = true; });
    inp.addEventListener('change', () => { state.dirty = true; });
    f.appendChild(inp);
    return { f, inp };
  }

  function renderJobsTab(wrap, d) {
    // 6-Card Real KPI Strip
    const kpis = el('section', 'jb517-kpis');
    [
      ['Total Jobs', String(d.kpis.totalJobs)],
      ['Published Open', String(d.kpis.publishedOpen)],
      ['Draft / Scheduled', String(d.kpis.draftOrScheduled)],
      ['Closing <=7d', String(d.kpis.closingSoon7d)],
      ['Total Vacancies', Number(d.kpis.totalVacancies || 0).toLocaleString('en-IN')],
      ['Views / Apply / PDF', `${d.kpis.views} / ${d.kpis.applyClicks} / ${d.kpis.pdfDownloads}`]
    ].forEach(([lbl, val]) => {
      const k = el('div', 'jb517-kpi');
      k.append(el('div', 'jb517-kpi__lbl', lbl), el('div', 'jb517-kpi__val', val));
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // Active Deadlines Health Strip
    const dlCard = el('section', 'jb517-card');
    const dlTabs = el('div', 'jb517-group');
    dlTabs.appendChild(el('strong', '', 'Active Deadlines Health:'));
    [
      ['expiredStillOpen', `Expired Still Open (${d.deadlines.expiredStillOpen.length})`],
      ['expiring72h', `Expiring <=72h (${d.deadlines.expiring72h.length})`],
      ['activeUpcoming', `Active Upcoming (${d.deadlines.activeUpcoming.length})`]
    ].forEach(([k, lbl]) => {
      const b = el('button', `jb517-btn${state.deadlineTab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.deadlineTab = k; render(); });
      dlTabs.appendChild(b);
    });
    dlCard.appendChild(dlTabs);

    const dlRows = (d.deadlines[state.deadlineTab] || []).slice(0, 6);
    if (dlRows.length) {
      const dlList = el('div', 'jb517-list');
      dlRows.forEach((j) => {
        const row = el('div', 'jb517-row');
        const m = el('div', 'jb517-row__main');
        m.appendChild(el('div', 'jb517-row__title', j.title_en));
        m.appendChild(el('div', 'jb517-row__meta', `Unified Last Date: ${j.effective_last_date || '—'} · Stage: ${STAGE_LABEL[j.lifecycle_stage] || j.lifecycle_stage}`));
        const acts = el('div', 'jb517-group');
        const ext = el('button', 'jb517-btn', '+7 Days');
        ext.type = 'button';
        ext.addEventListener('click', () => postStudio({ action: 'extend_deadline', id: j.id, mode: 'extend_7d' }, 'Extended deadline +7 days.'));
        const cls = el('button', 'jb517-btn jb517-btn--danger', 'Mark Closed');
        cls.type = 'button';
        cls.addEventListener('click', () => postStudio({ action: 'extend_deadline', id: j.id, mode: 'mark_closed' }, 'Marked Closed.'));
        const ed = el('button', 'jb517-btn', 'Edit');
        ed.type = 'button';
        ed.addEventListener('click', () => { state.selectedId = j.id; render(); });
        acts.append(ext, cls, ed);
        row.append(m, acts);
        dlList.appendChild(row);
      });
      dlCard.appendChild(dlList);
    }
    wrap.appendChild(dlCard);

    // Split List + Sticky Composer
    const split = el('div', 'jb517-split');
    const left = el('div', 'jb517-card');

    // Status Tabs (Zero-Overlap)
    const stTabs = el('div', 'jb517-group');
    [
      ['all', `All (${d.kpis.totalJobs})`],
      ['open', 'Open'],
      ['closing', 'Closing Soon'],
      ['draft', 'Draft / Review'],
      ['closed', 'Closed'],
      ['misfiled', `Misfiled Exam Alerts (${d.kpis.misfiledCount})`],
      ['trash', `Trash Bin (${d.kpis.trashCount})`]
    ].forEach(([val, lbl]) => {
      const b = el('button', `jb517-btn${state.statusFilter === val ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.statusFilter = val; render(); });
      stTabs.appendChild(b);
    });
    left.appendChild(stTabs);

    // Search + Collapsible Taxonomy Drawer
    const fRow = el('div', 'jb517-filter-grid');
    const sIn = el('input', 'jb517-input jb517-search');
    sIn.type = 'search';
    sIn.placeholder = 'Search title, organisation, Advt. No., district...';
    sIn.value = state.search;
    sIn.addEventListener('input', () => { state.search = sIn.value.trim().toLowerCase(); render(); });
    const taxBtn = el('button', 'jb517-btn', state.showTaxonomyDrawer ? 'Hide Taxonomy Filters' : 'Taxonomy Filters (L1/L2/L3/District)');
    taxBtn.type = 'button';
    taxBtn.addEventListener('click', () => { state.showTaxonomyDrawer = !state.showTaxonomyDrawer; render(); });
    fRow.append(sIn, taxBtn);
    left.appendChild(fRow);

    if (state.showTaxonomyDrawer) {
      const drawer = el('div', 'jb517-filter-grid');
      const dIn = el('input', 'jb517-input');
      dIn.placeholder = 'Filter District (e.g., Khordha, Cuttack)';
      dIn.value = state.districtFilter;
      dIn.addEventListener('input', () => { state.districtFilter = dIn.value.trim().toLowerCase(); render(); });
      drawer.appendChild(dIn);
      left.appendChild(drawer);
    }

    // Bulk Action Bar
    if (state.checkedIds.size > 0 && state.statusFilter !== 'trash') {
      const bulk = el('div', 'jb517-filter-grid');
      const ids = Array.from(state.checkedIds);
      [['publish', 'Publish'], ['draft', 'Draft'], ['extend_7d', 'Extend +7d'], ['mark_closed', 'Mark Closed'], ['trash', 'Trash']].forEach(([op, lbl]) => {
        const b = el('button', `jb517-btn${op === 'trash' ? ' jb517-btn--danger' : ''}`, `${lbl} (${ids.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', ids, op }, `Bulk ${op} applied.`));
        bulk.appendChild(b);
      });
      const exp = el('button', 'jb517-btn', 'Export CSV');
      exp.type = 'button';
      exp.addEventListener('click', () => {
        const sel = d.jobs.filter((j) => state.checkedIds.has(j.id));
        downloadCsv('cso-jobs-export.csv', ['Title', 'Org', 'Advt', 'Vacancies', 'Last Date', 'Stage'], sel.map((j) => [j.title_en, j.organisation_en, j.advt_number, j.total_vacancies, j.effective_last_date, j.lifecycle_stage]));
      });
      bulk.appendChild(exp);
      left.appendChild(bulk);
    }

    // Rows
    const list = el('div', 'jb517-list');
    if (state.statusFilter === 'trash') {
      if (!d.trashedJobs.length) {
        list.appendChild(el('div', 'jb517-empty', 'Trash Bin is empty.'));
      } else {
        d.trashedJobs.forEach((j) => {
          const row = el('div', 'jb517-row');
          row.appendChild(el('div', 'jb517-row__title', j.title_en));
          const acts = el('div', 'jb517-group');
          const res = el('button', 'jb517-btn jb517-btn--primary', 'Restore');
          res.type = 'button';
          res.addEventListener('click', () => postStudio({ action: 'restore_job', id: j.id }, 'Restored job.'));
          const del = el('button', 'jb517-btn jb517-btn--danger', 'Delete Permanently');
          del.type = 'button';
          del.addEventListener('click', () => {
            if (window.confirm(`Permanently delete "${j.title_en}"?`)) {
              postStudio({ action: 'delete_permanent', id: j.id }, 'Permanently deleted.');
            }
          });
          acts.append(res, del);
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
    } else {
      const filtered = d.jobs.filter((j) => {
        if (state.statusFilter === 'open' && !(j.is_published === 1 && j.lifecycle_stage !== 'closed')) return false;
        if (state.statusFilter === 'closing' && !(j.days_left !== null && j.days_left >= 0 && j.days_left <= 7)) return false;
        if (state.statusFilter === 'draft' && j.is_published !== 0) return false;
        if (state.statusFilter === 'closed' && j.lifecycle_stage !== 'closed') return false;
        if (state.statusFilter === 'misfiled' && !j.is_misfiled_exam) return false;
        if (state.districtFilter && !String(j.location_district || '').toLowerCase().includes(state.districtFilter)) return false;
        if (state.search && !`${j.title_en} ${j.title_or} ${j.organisation_en} ${j.advt_number} ${j.location_district}`.toLowerCase().includes(state.search)) return false;
        return true;
      });
      if (!filtered.length) {
        list.appendChild(el('div', 'jb517-empty', 'No jobs match this filter.'));
      } else {
        filtered.forEach((j) => {
          const row = el('div', `jb517-row${state.selectedId === j.id ? ' is-selected' : ''}`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = state.checkedIds.has(j.id);
          chk.addEventListener('change', () => {
            if (chk.checked) state.checkedIds.add(j.id);
            else state.checkedIds.delete(j.id);
            render();
          });
          const main = el('div', 'jb517-row__main');
          main.appendChild(el('div', 'jb517-row__title', `${j.is_pinned ? '📌 ' : ''}${j.title_en}`));
          const meta = el('div', 'jb517-row__meta');
          meta.append(
            el('span', `jb517-pill ${j.lifecycle_stage === 'closed' ? 'jb517-pill--err' : 'jb517-pill--ok'}`, STAGE_LABEL[j.lifecycle_stage] || j.lifecycle_stage),
            el('span', 'jb517-pill', j.title_or ? 'EN+ଓଡ଼ିଆ' : 'EN only'),
            el('span', 'jb517-pill', `Schema ${j.schema_score}%`),
            el('span', `jb517-pill ${j.verified_gov ? 'jb517-pill--ok' : 'jb517-pill--warn'}`, j.verified_gov ? '.gov.in Verified' : 'Check URL'),
            el('span', '', `Due: ${j.effective_last_date || '—'} · ${j.views_count}v/${j.apply_clicks_count}a/${j.pdf_downloads_count}p`)
          );
          if (state.linkResults[j.id]) {
            const lr = state.linkResults[j.id];
            meta.appendChild(el('span', `jb517-pill ${lr.status >= 200 && lr.status < 400 ? 'jb517-pill--ok' : 'jb517-pill--err'}`, `HTTP ${lr.status}`));
          }
          main.appendChild(meta);

          const acts = el('div', 'jb517-group');
          const onOff = el('button', `jb517-btn${j.is_published === 1 ? ' jb517-btn--primary' : ''}`, j.is_published === 1 ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', id: j.id }, 'Live visibility toggled.'));
          const pin = el('button', 'jb517-btn', j.is_pinned ? 'Unpin' : 'Pin');
          pin.type = 'button';
          pin.addEventListener('click', () => postStudio({ action: 'toggle_pin', id: j.id }, 'Pin toggled.'));
          const ed = el('button', 'jb517-btn', 'Edit');
          ed.type = 'button';
          ed.addEventListener('click', () => { state.selectedId = j.id; loadStudio(); });
          const corr = el('button', 'jb517-btn', 'Corrigendum');
          corr.type = 'button';
          corr.addEventListener('click', () => {
            const summary = window.prompt('Corrigendum summary (e.g., Last date extended by OPSC):');
            if (!summary) return;
            const newDate = window.prompt('New Last Date (YYYY-MM-DD, optional):', j.effective_last_date || '');
            postStudio({ action: 'log_corrigendum', id: j.id, summary_en: summary, new_last_date: newDate || '' }, 'Corrigendum logged.');
          });
          const bcast = el('button', 'jb517-btn', 'Broadcast');
          bcast.type = 'button';
          bcast.addEventListener('click', () => copyBroadcast(j));
          const dup = el('button', 'jb517-btn', 'Duplicate');
          dup.type = 'button';
          dup.addEventListener('click', () => postStudio({ action: 'duplicate_job', id: j.id }, 'Job duplicated as draft.'));
          const trBtn = el('button', 'jb517-btn jb517-btn--danger', 'Trash');
          trBtn.type = 'button';
          trBtn.addEventListener('click', () => postStudio({ action: 'trash_job', id: j.id }, 'Moved to Trash.'));
          acts.append(onOff, pin, ed, corr, bcast, dup, trBtn);

          if (j.is_misfiled_exam) {
            const mv = el('button', 'jb517-btn jb517-btn--primary', 'Move to Exam Updates');
            mv.type = 'button';
            mv.addEventListener('click', () => postStudio({ action: 'move_to_exam_updates', id: j.id }, 'Moved to Exam Updates.'));
            acts.appendChild(mv);
          }

          row.append(chk, main, acts);
          list.appendChild(row);
        });
      }
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Job Composer + Live Preview + Schema Meter + Revisions
    const right = el('div', 'jb517-card jb517-sticky');
    const active = d.jobs.find((j) => j.id === state.selectedId) || {
      id: '', title_en: '', title_or: '', summary_en: '', organisation_en: '', advt_number: '',
      total_vacancies: 0, location_district: 'Odisha', salary_pay_scale: '', effective_last_date: '',
      reg_last_date: '', edit_window_end: '', age_cutoff_date: '', exam_walkin_date: '',
      orsp_pay_level: '', schema_title: '', official_website_url: '', lifecycle_stage: 'notification_open',
      is_published: 1, schema_score: 0, corrigenda: []
    };

    const pHead = el('div', 'jb517-group');
    pHead.appendChild(el('strong', '', active.id ? 'Edit Job Drive' : 'New Job Drive'));
    pHead.appendChild(el('span', `jb517-pill ${active.schema_score >= 70 ? 'jb517-pill--ok' : 'jb517-pill--warn'}`, `Google JobPosting ${active.schema_score || 0}%`));
    const pView = el('button', 'jb517-btn', state.previewViewport === 'mobile' ? 'Mobile 390px' : 'Desktop');
    pView.type = 'button';
    pView.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });
    const pLang = el('button', 'jb517-btn', state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', 'jb517-btn', state.previewTheme === 'dark' ? 'Dark' : 'Light');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pView, pLang, pTheme);
    right.appendChild(pHead);

    const prev = el('div', `jb517-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    prev.append(
      el('div', 'jb517-row__title', (state.previewLang === 'or' && active.title_or) ? active.title_or : (active.title_en || 'Untitled Recruitment Drive')),
      el('div', 'jb517-row__meta', `${active.organisation_en || 'Odisha Govt'} · Due: ${active.effective_last_date || 'TBA'} · ${STAGE_LABEL[active.lifecycle_stage] || active.lifecycle_stage}`)
    );
    right.appendChild(prev);

    const form = el('form', 'jb517-form');
    form.setAttribute('data-cso-native-actions', '1');
    const fTitleEn = makeField('Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fSchemaTitle = makeField('Clean Schema Title (Google Jobs)', 'text', active.schema_title);
    const fStage = makeField('7-Stage Lifecycle', 'select', active.lifecycle_stage, STAGES);
    const fOrg = makeField('Organisation (EN)', 'text', active.organisation_en);
    const fAdvt = makeField('Advt. Number', 'text', active.advt_number);
    const fVac = makeField('Total Vacancies', 'number', String(active.total_vacancies || 0));
    const fDist = makeField('District / Location', 'text', active.location_district);
    const fReg = makeField('Registration Last Date', 'date', active.reg_last_date);
    const fFinal = makeField('Final Last Date (Authoritative)', 'date', active.effective_last_date);
    const fEdit = makeField('Edit Window End', 'date', active.edit_window_end);
    const fAge = makeField('Age Cutoff Date', 'date', active.age_cutoff_date);
    const fExam = makeField('Exam / Walk-in Date', 'date', active.exam_walkin_date);
    const fOrsp = makeField('ORSP 7th Pay Level (1–17)', 'text', active.orsp_pay_level);
    const fUrl = makeField('Official Apply / .gov.in URL', 'url', active.official_website_url, null, true);
    const fSum = makeField('Summary (EN)', 'text', active.summary_en, null, true);
    form.append(fTitleEn.f, fTitleOr.f, fSchemaTitle.f, fStage.f, fOrg.f, fAdvt.f, fVac.f, fDist.f, fReg.f, fFinal.f, fEdit.f, fAge.f, fExam.f, fOrsp.f, fUrl.f, fSum.f);

    const buildPayload = (pub) => ({
      action: 'save_job',
      id: active.id || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      schema_title: fSchemaTitle.inp.value.trim(),
      lifecycle_stage: fStage.inp.value,
      organisation_en: fOrg.inp.value.trim(),
      advt_number: fAdvt.inp.value.trim(),
      total_vacancies: Number(fVac.inp.value || 0),
      location_district: fDist.inp.value.trim() || 'Odisha',
      reg_last_date: fReg.inp.value,
      final_last_date: fFinal.inp.value,
      edit_window_end: fEdit.inp.value,
      age_cutoff_date: fAge.inp.value,
      exam_walkin_date: fExam.inp.value,
      orsp_pay_level: fOrsp.inp.value.trim(),
      official_website_url: fUrl.inp.value.trim(),
      summary_en: fSum.inp.value.trim(),
      is_published: pub
    });

    const acts = el('div', 'jb517-group jb517-field--full');
    const savePub = el('button', 'jb517-btn jb517-btn--primary', 'Save & Publish Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'jb517-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload(0), 'Saved as draft.'));
    acts.append(savePub, saveDraft);
    if (active.slug) {
      const vl = el('a', 'jb517-btn', 'View Live ↗');
      vl.href = `https://csodisha.com/jobs/?slug=${encodeURIComponent(active.slug)}`;
      vl.target = '_blank';
      vl.rel = 'noopener noreferrer';
      acts.appendChild(vl);
    }
    form.appendChild(acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload(1), 'Job published live.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._jb517Form = form;

    // 5-Version Revision Rollback
    const revs = (d.revisions || []).filter((r) => r.job_id === active.id).slice(0, 5);
    if (revs.length) {
      right.appendChild(el('strong', '', 'Revision History (Last 5)'));
      const rList = el('div', 'jb517-list');
      revs.forEach((rv) => {
        const rr = el('div', 'jb517-row');
        rr.appendChild(el('div', 'jb517-row__meta', `${rv.label} · ${rv.created_at.slice(0, 16)}`));
        const rb = el('button', 'jb517-btn', 'Rollback');
        rb.type = 'button';
        rb.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: rv.id }, 'Rolled back job revision.'));
        rr.appendChild(rb);
        rList.appendChild(rr);
      });
      right.appendChild(rList);
    }

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalTab(wrap, d) {
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', '5-Sector Menu & Live /jobs/ Portal Controls'));
    const cfg = d.portalConfig || {};
    const form = el('form', 'jb517-form');
    form.setAttribute('data-cso-native-actions', '1');
    const c1 = makeField('Auto-Close Expired Drives', 'select', String(cfg.auto_close_expired !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    const c2 = makeField('Pinned Featured Banner', 'select', String(cfg.pinned_featured_banner !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const c3 = makeField('Category Route Chips', 'select', String(cfg.show_category_chips !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const c4 = makeField('On-Device Tool Cross-Links', 'select', String(cfg.show_tool_crosslinks !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    const save = el('button', 'jb517-btn jb517-btn--primary', 'Save Portal Controls');
    save.type = 'submit';
    form.append(c1.f, c2.f, c3.f, c4.f, save);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_portal_config',
        config: {
          auto_close_expired: c1.inp.value === 'true',
          pinned_featured_banner: c2.inp.value === 'true',
          show_category_chips: c3.inp.value === 'true',
          show_tool_crosslinks: c4.inp.value === 'true'
        }
      }, 'Saved /jobs/ portal controls.');
    });
    card.appendChild(form);
    card.appendChild(el('p', 'jb517-row__meta', `Active Taxonomy Nodes in D1: ${(d.taxonomy || []).length}`));
    wrap.appendChild(card);
  }

  function renderSnippetsTab(wrap, d) {
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', `Reusable Bilingual Snippets (${(d.snippets || []).length})`));
    const list = el('div', 'jb517-list');
    (d.snippets || []).forEach((s) => {
      const r = el('div', 'jb517-row');
      r.append(el('div', 'jb517-row__title', s.title_en || s.snippet_key || s.id), el('span', 'jb517-pill', s.category || 'Snippet'));
      list.appendChild(r);
    });
    card.appendChild((d.snippets || []).length ? list : el('div', 'jb517-empty', 'No snippets found in D1.'));
    wrap.appendChild(card);
  }

  function renderSeoTab(wrap, d) {
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', 'SEO, Sitemap, IndexNow & Google Indexing API'));
    const g = el('div', 'jb517-group');
    [['Sitemap XML', d.indexing.sitemapUrl], ['RSS Feed', d.indexing.rssUrl], ['JSON Feed', d.indexing.jsonFeedUrl]].forEach(([lbl, href]) => {
      const a = el('a', 'jb517-btn', `${lbl} ↗`);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      g.appendChild(a);
    });
    const ping = el('button', 'jb517-btn jb517-btn--primary', 'Re-Ping IndexNow & Google Indexing API');
    ping.type = 'button';
    ping.addEventListener('click', () => postStudio({ action: 'ping_indexing' }));
    g.appendChild(ping);
    card.appendChild(g);
    card.appendChild(el('p', 'jb517-row__meta', `Google Indexing API Secret: ${d.indexing.googleIndexingConfigured ? 'Configured' : 'Optional (set GOOGLE_INDEXING_KEY secret)'} · Expired JobPosting JSON-LD Auto-Strip: Active`));
    wrap.appendChild(card);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'jb517-wrap');
    const d = state.data;

    // Sticky Top Action Bar
    const bar = el('section', 'jb517-bar');
    const barL = el('div', 'jb517-group');
    const addBtn = el('button', 'jb517-btn jb517-btn--primary', '+ Publish New Job');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => { state.tab = 'jobs'; state.selectedId = '__new__'; render(); });
    const verBtn = el('button', 'jb517-btn', 'Verify .gov.in & PDF Links');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const prevDraft = el('a', 'jb517-btn', 'Preview Draft Portal ↗');
    prevDraft.href = 'https://csodisha.com/jobs/?preview=draft';
    prevDraft.target = '_blank';
    prevDraft.rel = 'noopener noreferrer';
    const liveJobs = el('a', 'jb517-btn', 'Open Live Jobs Portal ↗');
    liveJobs.href = 'https://csodisha.com/jobs/';
    liveJobs.target = '_blank';
    liveJobs.rel = 'noopener noreferrer';
    barL.append(addBtn, verBtn, prevDraft, liveJobs);

    const barR = el('div', 'jb517-group');
    if (d && d.syncedAt) barR.appendChild(el('span', 'jb517-pill', `Synced ${d.syncedAt.slice(11, 19)} UTC`));
    const refBtn = el('button', 'jb517-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadStudio);
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `jb517-pill ${state.toastKind === 'err' ? 'jb517-pill--err' : 'jb517-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'jb517-empty', state.error || 'Loading Jobs Publishing House...');
      if (state.error) {
        const retry = el('button', 'jb517-btn jb517-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    // 4-Tab Navigation
    const tabs = el('div', 'jb517-tabs');
    [
      ['jobs', 'Jobs & Deadlines'],
      ['portal', '5-Sector Menu & Portal Controls'],
      ['snippets', `Bilingual Snippets (${(d.snippets || []).length})`],
      ['seo', 'SEO, Sitemap & Indexing']
    ].forEach(([key, lbl]) => {
      const b = el('button', `jb517-btn${state.tab === key ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.tab = key; render(); });
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'jobs') renderJobsTab(wrap, d);
    else if (state.tab === 'portal') renderPortalTab(wrap, d);
    else if (state.tab === 'snippets') renderSnippetsTab(wrap, d);
    else renderSeoTab(wrap, d);

    root.replaceChildren(wrap);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      if (state.mountEl && state.mountEl._jb517Form && document.body.contains(state.mountEl._jb517Form)) {
        e.preventDefault();
        state.mountEl._jb517Form.requestSubmit();
      }
    }
  });

  window.CSOJobsStudioV517 = {
    render(container, _headerActions, initialTab) {
      state.mountEl = container;
      if (initialTab === 'new') state.selectedId = '__new__';
      loadStudio();
    }
  };
})();

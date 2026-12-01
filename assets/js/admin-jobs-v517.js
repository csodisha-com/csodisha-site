/**
 * Admin Studio — Jobs Publishing House (v545 Overhaul)
 * 7 Live Routes · 5-Sub-Tab Bilingual Composer · Exact 1:1 /jobs/ Card Preview
 * IST Countdown Math · Multi-Page PDF-to-Post R2 Auto-Attach · ORSP 2017 Level 1-17
 * 9/9 Google JobPosting Interactive Checklist & Auto-Fill · Inline Link Verification
 * Strict CSP · Safe DOM APIs only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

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

  function formatIstCountdown(days) {
    if (days === null || days === undefined) return 'Open';
    if (days < 0) return `${Math.abs(days)}d overdue`;
    if (days === 0) return 'Closes Today';
    return `${days}d left`;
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

  const ORSP_2017_LEVELS = [
    ['Level 1', 'ORSP Level 1 (₹16,600–₹52,400)', 16600, 52400],
    ['Level 2', 'ORSP Level 2 (₹17,200–₹54,600)', 17200, 54600],
    ['Level 3', 'ORSP Level 3 (₹18,000–₹56,900)', 18000, 56900],
    ['Level 4', 'ORSP Level 4 (₹19,900–₹63,200)', 19900, 63200],
    ['Level 5', 'ORSP Level 5 (₹21,700–₹69,100)', 21700, 69100],
    ['Level 6', 'ORSP Level 6 (₹23,600–₹74,800)', 23600, 74800],
    ['Level 7', 'ORSP Level 7 (₹25,500–₹81,100)', 25500, 81100],
    ['Level 8', 'ORSP Level 8 (₹29,200–₹92,300)', 29200, 92300],
    ['Level 9', 'ORSP Level 9 (₹35,400–₹1,12,400)', 35400, 112400],
    ['Level 10', 'ORSP Level 10 (₹44,900–₹1,42,400)', 44900, 142400],
    ['Level 11', 'ORSP Level 11 (₹47,600–₹1,51,100)', 47600, 151100],
    ['Level 12', 'ORSP Level 12 (₹56,100–₹1,77,500)', 56100, 177500],
    ['Level 13', 'ORSP Level 13 (₹67,700–₹2,08,700)', 67700, 208700],
    ['Level 14', 'ORSP Level 14 (₹78,800–₹2,09,200)', 78800, 209200],
    ['Level 15', 'ORSP Level 15 (₹1,18,500–₹2,14,100)', 118500, 214100],
    ['Level 16', 'ORSP Level 16 (₹1,23,100–₹2,15,900)', 123100, 215900],
    ['Level 17', 'ORSP Level 17 (₹1,35,100–₹2,16,800)', 135100, 216800]
  ];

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

  const ROUTES = [
    ['', '💼 All Jobs'],
    ['teaching', '🎓 Teaching Jobs'],
    ['odisha-govt', '🏛️ Odisha Govt Jobs'],
    ['central-govt', '🇮🇳 Central Govt Jobs'],
    ['district-walkin', '📍 District Walk-Ins'],
    ['private', '🏢 Private Jobs'],
    ['apprenticeships', '🛠️ Apprenticeships']
  ];
  const ROUTE_LABEL = Object.fromEntries(ROUTES.filter(([k]) => k).map(([k, l]) => [k, l.replace(/^[^\s]+\s+/, '')]));

  const DISTRICTS = [
    'All Odisha', 'All India', 'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack',
    'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi',
    'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur',
    'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];

  const ORSP_PRESETS = [
    'ORSP Level 4 (₹19,900–₹63,200)',
    'ORSP Level 7 (₹25,500–₹81,100)',
    'ORSP Level 9 (₹35,400–₹1,12,400)',
    'ORSP Level 10 (₹44,900–₹1,42,400)',
    'ORSP Level 12 (₹56,100–₹1,77,500)',
    '₹35,000 (Consolidated)',
    'As per Govt. of Odisha Norms'
  ];

  function parseJson(raw, fallback) {
    if (raw && typeof raw === 'object') return raw;
    try { const v = JSON.parse(raw || ''); return v != null ? v : fallback; } catch { return fallback; }
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(u);
  }

  const state = {
    mountEl: null,
    tab: 'jobs', // jobs | portal | seo | snippets
    composerTab: 'core', // core | content | pay | links | history
    deadlineTab: null, // auto-selected on first load
    statusFilter: 'all',
    routeFilter: '',
    districtFilter: '',
    l1Filter: '',
    l2Filter: '',
    l3Filter: '',
    showTaxDrawer: false,
    search: '',
    selectedId: null,
    pdfDraft: null,
    pdfUploading: false,
    schemaAutoFilling: false,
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

  function guardDirty(nextFn) {
    if (state.dirty && !window.confirm('You have unsaved changes in the Jobs composer. Discard them?')) return;
    state.dirty = false;
    state.pdfDraft = null;
    nextFn();
  }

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
          if (window.CSOStudio && typeof window.CSOStudio.setJobsCount === 'function' && d.kpis) {
            window.CSOStudio.setJobsCount(Number(d.kpis.totalJobs || 0));
          }
          if (!state.deadlineTab && d.deadlines) {
            if (d.deadlines.expiredStillOpen.length > 0) state.deadlineTab = 'expiredStillOpen';
            else if (d.deadlines.expiring72h.length > 0) state.deadlineTab = 'expiring72h';
            else state.deadlineTab = 'activeUpcoming';
          }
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
          state.toast = `Verified ${res.checked || 0} links (${res.okCount || 0} OK · ${res.brokenCount || 0} broken).`;
          render();
          return;
        }
        if (payload.action === 'empty_trash') {
          state.toastKind = 'ok';
          state.toast = `Permanently emptied ${res.deleted || 0} trashed job drive(s).`;
          await loadStudio();
          return;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow queued for ${res.indexNow?.url || '/jobs/'}.`;
          render();
          return;
        }
        if (payload.action === 'export_config' && res.portalConfig) {
          const blob = new Blob([JSON.stringify(res.portalConfig, null, 2)], { type: 'application/json' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = u; a.download = 'cso-jobs-portal-config.json';
          document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(u);
          state.toastKind = 'ok'; state.toast = 'Exported Jobs Portal config JSON.'; render(); return;
        }
        if (payload.action === 'move_to_exam_updates') {
          state.selectedId = null;
          state.toastKind = 'ok';
          state.toast = res.deduplicated
            ? 'Already existed in Exam Updates (metadata synced) — archived misfiled copy from Jobs.'
            : 'Moved cleanly to Exam Updates & archived from Jobs.';
          await loadStudio();
          return;
        }
        if (payload.action === 'bulk_archive_overdue') {
          state.toastKind = 'ok';
          state.toast = `Archived ${res.archived || 0} overdue job drive(s).`;
          await loadStudio();
          return;
        }
        if (payload.action === 'save_job') {
          state.pdfDraft = null;
        }
        if (res.id) state.selectedId = res.id;
        state.checkedIds.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = okMsg || 'Saved & synced live to /jobs/.';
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
    state.toast = `Uploading "${file.name}" to R2 & extracting recruitment fields via $0 AI…`;
    render();
    try {
      const fd = new FormData();
      fd.append('action', 'pdf_to_post');
      fd.append('file', file);
      const r = await fetch('/api/admin/jobs-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' },
        body: fd
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok || !res.extracted) {
        throw new Error((res && res.error) || `HTTP ${r.status}`);
      }
      state.pdfDraft = res.extracted;
      state.tab = 'jobs';
      state.selectedId = '__new__';
      state.composerTab = 'core';
      state.dirty = true;
      state.toastKind = 'ok';
      state.toast = `PDF attached to R2 (${res.pdfUrl}) & extracted ${res.extractedChars || 0} chars via ${res.provider || 'AI'}. Review fields & click Save.`;
    } catch (err) {
      state.toastKind = 'err';
      state.toast = `PDF-to-Post failed: ${(err && err.message) || 'Unknown error'}`;
    } finally {
      state.pdfUploading = false;
      render();
    }
  }

  function copyBroadcast(job) {
    const url = `https://csodisha.com/jobs/${encodeURIComponent(job.slug || '')}`;
    const txt = [
      `📢 ${job.title_en}`,
      job.title_or ? `🇮🇳 ${job.title_or}` : '',
      `🏛️ ${job.organisation_en || 'Odisha Govt'}${job.advt_number ? ' · Advt: ' + job.advt_number : ''}`,
      job.total_vacancies ? `👥 Vacancies: ${job.total_vacancies}` : '',
      job.pay_level_text ? `💰 Pay: ${job.pay_level_text}` : '',
      job.effective_last_date ? `📅 Last Date: ${job.effective_last_date}` : '',
      `🔗 Details & Apply: ${url}`
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        state.toastKind = 'ok';
        state.toast = 'Copied EN + ଓଡ଼ିଆ Recruitment Broadcast!';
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
        o.value = v; o.textContent = l;
        if (String(v) === String(val ?? '')) o.selected = true;
        inp.appendChild(o);
      });
    } else if (type === 'textarea') {
      inp = el('textarea', 'jb517-textarea');
      inp.value = val || '';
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

  function attachR2PdfUpload(inputEl, statusEl, openLinkEl, btnEl, fileInpEl, folderName) {
    function syncOpen() {
      const u = inputEl.value.trim();
      if (openLinkEl) {
        if (u) { openLinkEl.href = u; openLinkEl.classList.remove('is-hidden'); }
        else { openLinkEl.removeAttribute('href'); openLinkEl.classList.add('is-hidden'); }
      }
    }
    syncOpen();
    inputEl.addEventListener('input', () => { state.dirty = true; syncOpen(); });
    btnEl.addEventListener('click', () => fileInpEl.click());
    fileInpEl.addEventListener('change', async () => {
      const file = fileInpEl.files && fileInpEl.files[0];
      fileInpEl.value = '';
      if (!file) return;
      btnEl.disabled = true;
      const origLabel = btnEl.textContent;
      btnEl.textContent = 'Uploading…';
      statusEl.className = 'jb517-pdf-status jb517-pill';
      statusEl.textContent = `Uploading "${file.name}" to R2…`;
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', folderName || 'Jobs');
        const res = await fetch('/api/admin/files', {
          method: 'POST', credentials: 'same-origin', headers: { 'X-CSO-CSRF': '1' }, body: fd
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok || !out.item) throw new Error((out && out.error) || `HTTP ${res.status}`);
        const cleanUrl = out.item.clean_url || (out.item.file_key ? `/files/${out.item.file_key}` : '');
        inputEl.value = cleanUrl;
        state.dirty = true;
        syncOpen();
        statusEl.className = 'jb517-pdf-status jb517-pill jb517-pill--ok';
        statusEl.textContent = `Uploaded to R2: ${cleanUrl}`;
      } catch (err) {
        statusEl.className = 'jb517-pdf-status jb517-pill jb517-pill--err';
        statusEl.textContent = err && err.message ? err.message : 'PDF upload failed.';
      } finally {
        btnEl.disabled = false;
        btnEl.textContent = origLabel;
      }
    });
  }

  function renderJobsTab(wrap, d) {
    // 1. 6-Card Real KPI Strip
    const kpis = el('section', 'jb517-kpis');
    [
      ['Total Jobs', d.kpis.totalJobs, 'all'],
      ['Published Open', d.kpis.publishedOpen, 'open'],
      ['Draft / Scheduled', d.kpis.draftOrScheduled, 'draft'],
      ['Closing <=7d', d.kpis.closingSoon7d, 'closing'],
      ['Total Vacancies', d.kpis.totalVacancies.toLocaleString('en-IN'), 'all'],
      ['Misfiled Exam Alerts', d.kpis.misfiledCount, 'misfiled']
    ].forEach(([lbl, val, filterKey]) => {
      const k = el('button', 'jb517-kpi');
      k.type = 'button';
      k.append(el('div', 'jb517-kpi__lbl', lbl), el('div', 'jb517-kpi__val', String(val)));
      k.addEventListener('click', () => { state.statusFilter = filterKey; render(); });
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // 2. Smart Active Deadlines Health Strip
    const dCard = el('section', 'jb517-card');
    const dTabs = el('div', 'jb517-group');
    dTabs.appendChild(el('strong', '', 'Active Deadlines Health:'));
    [
      ['expiredStillOpen', `Expired Still Open (${d.deadlines.expiredStillOpen.length})`],
      ['expiring72h', `Expiring <=72h (${d.deadlines.expiring72h.length})`],
      ['activeUpcoming', `Active Upcoming (${d.deadlines.activeUpcoming.length})`]
    ].forEach(([k, lbl]) => {
      const b = el('button', `jb517-btn${state.deadlineTab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.deadlineTab = k; render(); });
      dTabs.appendChild(b);
    });
    if (d.deadlines.expiredStillOpen.length > 0) {
      const autoClose = el('button', 'jb517-btn jb517-btn--danger', `Auto-Close Expired (${d.deadlines.expiredStillOpen.length})`);
      autoClose.type = 'button';
      autoClose.addEventListener('click', () => {
        if (window.confirm(`Mark all ${d.deadlines.expiredStillOpen.length} expired-still-open recruitment drive(s) as Closed?`)) {
          postStudio({ action: 'bulk_archive_overdue' });
        }
      });
      dTabs.appendChild(autoClose);
    }
    dCard.appendChild(dTabs);

    const dRows = (d.deadlines[state.deadlineTab] || []).slice(0, 5);
    if (dRows.length) {
      const dl = el('div', 'jb517-list');
      dRows.forEach((j) => {
        const row = el('div', 'jb517-row');
        const main = el('div', 'jb517-row__main');
        main.appendChild(el('div', 'jb517-row__title', j.title_en));
        const dLeft = istDaysRemaining(j.effective_last_date);
        main.appendChild(el('div', 'jb517-row__meta', `${j.organisation_en || 'Odisha Govt'} · Due: ${j.effective_last_date || 'TBA'} (${formatIstCountdown(dLeft)})`));
        const acts = el('div', 'jb517-group');
        const ext = el('button', 'jb517-btn', '+7 Days'); ext.type = 'button';
        ext.addEventListener('click', () => postStudio({ action: 'extend_deadline', id: j.id }, 'Extended deadline +7 days.'));
        const setD = el('button', 'jb517-btn', 'Set Date'); setD.type = 'button';
        setD.addEventListener('click', () => {
          const nd = window.prompt(`New last date (YYYY-MM-DD) for "${j.title_en}":`, j.effective_last_date || '');
          if (nd && /^\d{4}-\d{2}-\d{2}$/.test(nd.trim())) postStudio({ action: 'extend_deadline', id: j.id, newDate: nd.trim() }, `Updated deadline to ${nd.trim()}.`);
        });
        const cls = el('button', 'jb517-btn jb517-btn--danger', 'Mark Closed'); cls.type = 'button';
        cls.addEventListener('click', () => postStudio({ action: 'extend_deadline', id: j.id, mode: 'mark_closed' }, 'Marked closed.'));
        const corr = el('button', 'jb517-btn', '+ Corrigendum'); corr.type = 'button';
        corr.addEventListener('click', () => guardDirty(() => { state.selectedId = j.id; state.composerTab = 'history'; loadStudio(); }));
        const ed = el('button', 'jb517-btn', 'Edit'); ed.type = 'button';
        ed.addEventListener('click', () => guardDirty(() => { state.selectedId = j.id; state.composerTab = 'core'; loadStudio(); }));
        acts.append(ext, setD, cls, corr, ed);
        row.append(main, acts);
        dl.appendChild(row);
      });
      dCard.appendChild(dl);
    } else {
      dCard.appendChild(el('div', 'jb517-row__meta', 'All clear in this deadline bucket.'));
    }
    wrap.appendChild(dCard);

    // 3. Split-Screen Master-Detail
    const split = el('div', 'jb517-split');
    const left = el('div', 'jb517-card');
    const fStack = el('div', 'jb517-filter-stack');

    // Status Tabs (Clean flex-wrap)
    const statusBar = el('div', 'jb517-group');
    [
      ['all', `All (${d.kpis.totalJobs})`],
      ['open', `Open (${d.kpis.publishedOpen})`],
      ['closing', `Closing Soon (${d.kpis.closingSoon7d})`],
      ['draft', 'Draft / Review'],
      ['scheduled', 'Scheduled'],
      ['closed', 'Closed'],
      ['misfiled', `Misfiled Exam Alerts (${d.kpis.misfiledCount})`],
      ['trash', `Trash Bin (${d.kpis.trashCount})`]
    ].forEach(([k, lbl]) => {
      const b = el('button', `jb517-btn${state.statusFilter === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.statusFilter = k; render(); });
      statusBar.appendChild(b);
    });
    fStack.appendChild(statusBar);

    // 7 Exact Live Route Chips
    const routeBar = el('div', 'jb517-group');
    ROUTES.forEach(([rk, rl]) => {
      const b = el('button', `jb517-btn${state.routeFilter === rk ? ' is-active' : ''}`, rl);
      b.type = 'button';
      b.addEventListener('click', () => { state.routeFilter = rk; render(); });
      routeBar.appendChild(b);
    });
    fStack.appendChild(routeBar);

    // Search + Collapsible Taxonomy Filters Drawer
    const searchRow = el('div', 'jb517-filter-grid');
    const qIn = el('input', 'jb517-input jb517-search');
    qIn.type = 'search';
    qIn.placeholder = 'Search title, org, Advt. No., district...';
    qIn.value = state.search;
    qIn.addEventListener('input', () => { state.search = qIn.value.trim().toLowerCase(); render(); });
    const taxToggle = el('button', `jb517-btn${state.showTaxDrawer ? ' is-active' : ''}`, 'Taxonomy Filters (L1/L2/L3/District)');
    taxToggle.type = 'button';
    taxToggle.addEventListener('click', () => { state.showTaxDrawer = !state.showTaxDrawer; render(); });
    searchRow.append(qIn, taxToggle);
    fStack.appendChild(searchRow);

    if (state.showTaxDrawer) {
      const drawer = el('div', 'jb517-tax-drawer');
      const l1Nodes = (d.taxonomy || []).filter((n) => Number(n.level) === 1);
      const l2Nodes = (d.taxonomy || []).filter((n) => Number(n.level) === 2 && (!state.l1Filter || n.parent_id === state.l1Filter));
      const l3Nodes = (d.taxonomy || []).filter((n) => Number(n.level) === 3 && (!state.l2Filter || n.parent_id === state.l2Filter));

      const mkSel = (placeholder, opts, val, onChange) => {
        const s = el('select', 'jb517-input');
        const o0 = document.createElement('option'); o0.value = ''; o0.textContent = placeholder; s.appendChild(o0);
        opts.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; if (v === val) o.selected = true; s.appendChild(o); });
        s.addEventListener('change', () => onChange(s.value));
        return s;
      };
      drawer.append(
        mkSel('All L1 Sectors', l1Nodes.map((n) => [n.id, n.title_en]), state.l1Filter, (v) => { state.l1Filter = v; state.l2Filter = ''; state.l3Filter = ''; render(); }),
        mkSel('All L2 Subcategories', l2Nodes.map((n) => [n.id, n.title_en]), state.l2Filter, (v) => { state.l2Filter = v; state.l3Filter = ''; render(); }),
        mkSel('All L3 Further', l3Nodes.map((n) => [n.id, n.title_en]), state.l3Filter, (v) => { state.l3Filter = v; render(); }),
        mkSel('All 30 Districts', DISTRICTS.map((x) => [x, x]), state.districtFilter, (v) => { state.districtFilter = v; render(); })
      );
      fStack.appendChild(drawer);
    }

    // Bulk Action Bar
    if (state.checkedIds.size > 0 && state.statusFilter !== 'trash') {
      const bulk = el('div', 'jb517-group');
      const ids = Array.from(state.checkedIds);
      [['publish', 'Publish'], ['draft', 'Draft'], ['extend_7d', '+7d Extend'], ['mark_closed', 'Mark Closed'], ['trash', 'Trash']].forEach(([op, lbl]) => {
        const b = el('button', `jb517-btn${op === 'trash' ? ' jb517-btn--danger' : ''}`, `${lbl} (${ids.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', ids, op }, `Applied bulk ${op}.`));
        bulk.appendChild(b);
      });
      const exp = el('button', 'jb517-btn', 'Export CSV'); exp.type = 'button';
      exp.addEventListener('click', () => {
        const chosen = d.jobs.filter((j) => state.checkedIds.has(j.id));
        downloadCsv('cso-jobs-export.csv', ['Title', 'Org', 'Route', 'District', 'Advt', 'Vacancies', 'Last Date', 'Pay', 'Stage'], chosen.map((j) => [j.title_en, j.organisation_en, j.public_route, j.location_district, j.advt_number, j.total_vacancies, j.effective_last_date, j.pay_level_text, j.lifecycle_stage]));
      });
      bulk.appendChild(exp);
      fStack.appendChild(bulk);
    }
    left.appendChild(fStack);

    // Job List
    const list = el('div', 'jb517-list');
    if (state.statusFilter === 'trash') {
      if (!d.trashedJobs.length) {
        list.appendChild(el('div', 'jb517-empty', 'Trash Bin is empty.'));
      } else {
        const trashHead = el('div', 'jb517-group');
        trashHead.appendChild(el('span', 'jb517-row__meta', `${d.trashedJobs.length} job drive(s) in Trash Bin.`));
        const emptyBtn = el('button', 'jb517-btn jb517-btn--danger', `Empty Trash (${d.trashedJobs.length})`);
        emptyBtn.type = 'button';
        emptyBtn.addEventListener('click', () => {
          if (window.confirm(`Permanently delete all ${d.trashedJobs.length} trashed job drive(s)? This cannot be undone.`)) {
            postStudio({ action: 'empty_trash' });
          }
        });
        trashHead.appendChild(emptyBtn);
        list.appendChild(trashHead);

        d.trashedJobs.forEach((j) => {
          const row = el('div', 'jb517-row');
          const main = el('div', 'jb517-row__main');
          main.appendChild(el('div', 'jb517-row__title', j.title_en));
          main.appendChild(el('div', 'jb517-row__meta', `${j.organisation_en || 'Odisha Govt'} · Trashed ${String(j.deleted_at || '').slice(0, 10)}`));
          const acts = el('div', 'jb517-group');
          const res = el('button', 'jb517-btn jb517-btn--primary', 'Restore to Draft'); res.type = 'button';
          res.addEventListener('click', () => postStudio({ action: 'restore_job', id: j.id }, 'Restored job drive to Draft.'));
          const del = el('button', 'jb517-btn jb517-btn--danger', 'Delete Permanently'); del.type = 'button';
          del.addEventListener('click', () => { if (window.confirm(`Permanently delete "${j.title_en}"?`)) postStudio({ action: 'delete_permanent', id: j.id }, 'Deleted permanently.'); });
          acts.append(res, del);
          row.append(main, acts);
          list.appendChild(row);
        });
      }
    } else {
      const nowIso = new Date().toISOString();
      const filtered = d.jobs.filter((j) => {
        if (state.routeFilter && j.public_route !== state.routeFilter) return false;
        if (state.districtFilter && String(j.location_district || '').toLowerCase() !== state.districtFilter.toLowerCase()) return false;
        if (state.l1Filter && j.category_l1_id !== state.l1Filter) return false;
        if (state.l2Filter && j.category_l2_id !== state.l2Filter) return false;
        if (state.l3Filter && j.category_l3_id !== state.l3Filter) return false;
        if (state.statusFilter === 'open' && !(j.is_published === 1 && j.lifecycle_stage !== 'closed')) return false;
        if (state.statusFilter === 'closing' && !(j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left >= 0 && j.days_left <= 7)) return false;
        if (state.statusFilter === 'draft' && j.is_published === 1) return false;
        if (state.statusFilter === 'scheduled' && !(j.publish_at && j.publish_at > nowIso)) return false;
        if (state.statusFilter === 'closed' && j.lifecycle_stage !== 'closed') return false;
        if (state.statusFilter === 'misfiled' && !j.is_misfiled_exam) return false;
        if (state.search && !`${j.title_en} ${j.title_or} ${j.organisation_en} ${j.advt_number} ${j.location_district}`.toLowerCase().includes(state.search)) return false;
        return true;
      });
      if (!filtered.length) {
        list.appendChild(el('div', 'jb517-empty', 'No recruitment drives match this filter.'));
      } else {
        filtered.forEach((j) => {
          const row = el('div', `jb517-row${state.selectedId === j.id ? ' is-selected' : ''}`);
          const chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = state.checkedIds.has(j.id);
          chk.addEventListener('change', () => { if (chk.checked) state.checkedIds.add(j.id); else state.checkedIds.delete(j.id); render(); });
          const main = el('div', 'jb517-row__main');
          main.appendChild(el('div', 'jb517-row__title', `${j.is_pinned ? '📌 ' : ''}${j.title_en}`));
          const meta = el('div', 'jb517-row__meta');
          const dLeft = istDaysRemaining(j.effective_last_date);
          const dueLbl = j.effective_last_date
            ? `Due ${j.effective_last_date}${dLeft !== null ? ` · ${formatIstCountdown(dLeft)}` : ''}`
            : 'No Last Date';
          meta.append(
            el('span', 'jb517-pill', ROUTE_LABEL[j.public_route] || j.public_route),
            el('span', 'jb517-pill', j.location_district || 'All Odisha'),
            el('span', `jb517-pill ${j.lifecycle_stage === 'closed' ? 'jb517-pill--err' : 'jb517-pill--ok'}`, STAGE_LABEL[j.lifecycle_stage] || j.lifecycle_stage),
            el('span', 'jb517-pill', `${j.total_vacancies || 'See Notice'} posts`),
            el('span', `jb517-pill ${dLeft !== null && dLeft < 0 ? 'jb517-pill--err' : (dLeft !== null && dLeft <= 3 ? 'jb517-pill--warn' : '')}`, dueLbl),
            el('span', `jb517-pill ${j.schema_score >= 70 ? 'jb517-pill--ok' : 'jb517-pill--warn'}`, `SEO ${j.schema_score}%`)
          );
          if (state.linkResults[j.id]) {
            const lr = state.linkResults[j.id];
            const okLink = lr.ok === true || (lr.status >= 200 && lr.status < 400);
            const lBadge = el(
              'span',
              `jb517-pill ${okLink ? 'jb517-pill--ok' : 'jb517-pill--err'}`,
              okLink ? `✓ ${lr.status} · ${lr.ms}ms` : `✕ Broken (${lr.status || 'ERR'})`
            );
            if (lr.url) lBadge.title = lr.url;
            meta.appendChild(lBadge);
          }
          main.appendChild(meta);

          const acts = el('div', 'jb517-group');
          const onOff = el('button', `jb517-btn${j.is_published === 1 ? ' jb517-btn--primary' : ''}`, j.is_published === 1 ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', id: j.id }, 'Toggled live status.'));
          const pin = el('button', 'jb517-btn', j.is_pinned ? 'Unpin' : 'Pin');
          pin.type = 'button';
          pin.addEventListener('click', () => postStudio({ action: 'toggle_pin', id: j.id }, 'Toggled pin.'));
          const ed = el('button', 'jb517-btn', 'Edit');
          ed.type = 'button';
          ed.addEventListener('click', () => guardDirty(() => { state.selectedId = j.id; loadStudio(); }));
          const bc = el('button', 'jb517-btn', 'Broadcast');
          bc.type = 'button';
          bc.addEventListener('click', () => copyBroadcast(j));
          if (j.is_misfiled_exam) {
            const mv = el('button', 'jb517-btn', 'Move to Exam Updates');
            mv.type = 'button';
            mv.addEventListener('click', () => postStudio({ action: 'move_to_exam_updates', id: j.id }));
            acts.appendChild(mv);
          }
          const dup = el('button', 'jb517-btn', 'Duplicate'); dup.type = 'button';
          dup.addEventListener('click', () => postStudio({ action: 'duplicate_job', id: j.id }, 'Duplicated as draft.'));
          const tr = el('button', 'jb517-btn jb517-btn--danger', 'Trash'); tr.type = 'button';
          tr.addEventListener('click', () => postStudio({ action: 'trash_job', id: j.id }, 'Moved to Trash.'));
          acts.append(onOff, pin, ed, bc, dup, tr);

          row.append(chk, main, acts);
          list.appendChild(row);
        });
      }
    }
    left.appendChild(list);
    split.appendChild(left);

    // 4. Right Pane: Exact 1:1 Live /jobs/ Card Preview + 5-Sub-Tab Sticky Composer
    const right = el('div', 'jb517-card jb517-sticky');
    const baseBlank = {
      id: '', slug: '', title_en: '', title_or: '', summary_en: '', summary_or: '', body_en: '', body_or: '',
      schema_title: '', lifecycle_stage: 'notification_open', organisation_en: '', advt_number: '', total_vacancies: 0,
      public_route: 'odisha-govt', geo_scope: 'odisha', location_district: 'All Odisha', employment_type: 'FULL_TIME',
      category_l1_id: '', category_l2_id: '', category_l3_id: '', reg_last_date: '', effective_last_date: '',
      edit_window_end: '', age_cutoff_date: '', exam_walkin_date: '', publish_at: '', expire_at: '',
      education_req: '', age_min: 0, age_max: 0, age_relaxation_note: '', eligibility_en: '', eligibility_or: '',
      selection_process_en: '', selection_process_or: '', how_to_apply_en: '', how_to_apply_or: '',
      pay_level_text: '', orsp_pay_level: '', salary_min: 0, salary_max: 0, vacancies_json: '[]', fee_json: '{}',
      official_apply_url: '', official_website_url: '', official_pdf_url: '', extra_links_json: '[]',
      corrigenda: [], schema_score: 0, schema_checklist: [], is_pinned: 0, is_published: 1
    };
    const foundJob = d.jobs.find((x) => x.id === state.selectedId);
    const active = foundJob || (state.pdfDraft ? {
      ...baseBlank,
      ...state.pdfDraft,
      effective_last_date: state.pdfDraft.final_last_date || state.pdfDraft.effective_last_date || ''
    } : baseBlank);

    const pHead = el('div', 'jb517-group');
    pHead.appendChild(el('strong', '', active.id ? 'Edit Recruitment Drive' : (state.pdfDraft ? 'New Draft from PDF' : 'Publish New Recruitment Drive')));
    const schemaScorePill = el('span', `jb517-pill ${active.schema_score >= 70 ? 'jb517-pill--ok' : 'jb517-pill--warn'}`, `JobPosting ${active.schema_score || 0}%`);
    pHead.appendChild(schemaScorePill);
    const pView = el('button', `jb517-btn${state.previewViewport === 'mobile' ? ' is-active' : ''}`, state.previewViewport === 'mobile' ? '📱 Mobile (390px)' : '🖥 Desktop'); pView.type = 'button';
    pView.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });
    const pLang = el('button', `jb517-btn${state.previewLang === 'or' ? ' is-active' : ''}`, state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN'); pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', `jb517-btn${state.previewTheme === 'dark' ? ' is-active' : ''}`, state.previewTheme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'); pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pView, pLang, pTheme);
    if (active.slug) {
      const vl = el('a', 'jb517-btn', 'View Live ↗'); vl.href = `https://csodisha.com/jobs/${encodeURIComponent(active.slug)}`; vl.target = '_blank'; vl.rel = 'noopener noreferrer';
      const pd = el('a', 'jb517-btn', 'Preview Draft ↗'); pd.href = 'https://csodisha.com/jobs/?preview=draft'; pd.target = '_blank'; pd.rel = 'noopener noreferrer';
      pHead.append(vl, pd);
    }
    right.appendChild(pHead);

    // Exact 1:1 Live /jobs/ Card Preview
    const prev = el('div', `jb517-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    const prevPills = el('div', 'jb517-row__meta');
    const prevTitle = el('div', 'jb517-row__title');
    const prevOrg = el('div', 'jb517-row__or');
    const prevMetrics = el('div', 'jb517-prev-metrics');
    const prevMeta = el('div', 'jb517-row__meta');
    const prevBtns = el('div', 'jb517-group');
    prevBtns.append(el('span', 'jb517-btn jb517-btn--primary', 'View Details →'), el('span', 'jb517-btn', 'Official Portal ↗'));
    prev.append(prevPills, prevTitle, prevOrg, prevMetrics, prevMeta, prevBtns);
    right.appendChild(prev);

    // Interactive 9/9 Google JobPosting Schema Checklist + 1-Click Auto-Fill Bar
    const schemaBar = el('div', 'jb517-schema-bar');
    const schemaDet = el('details', 'jb517-schema-det');
    const schemaSummary = el('summary', '', 'Google JobPosting Schema Checklist (0/9 passed)');
    const schemaList = el('ul', 'jb517-schema-list');
    schemaDet.append(schemaSummary, schemaList);
    const autoFillSchemaBtn = el('button', 'jb517-btn jb517-btn--ok', state.schemaAutoFilling ? 'Auto-Filling…' : '✦ Auto-Fill Missing Schema (9/9)');
    autoFillSchemaBtn.type = 'button';
    autoFillSchemaBtn.disabled = state.schemaAutoFilling;
    const schemaToast = el('div', 'jb517-row__meta');
    schemaBar.append(schemaDet, autoFillSchemaBtn, schemaToast);
    right.appendChild(schemaBar);

    // 5 Composer Sub-Tabs
    const cTabs = el('div', 'jb517-subtabs');
    const panels = {};
    const tabKeys = ['core', 'content', 'pay', 'links', 'history'];
    function switchComposerTab(ck) {
      state.composerTab = ck;
      Array.from(cTabs.children).forEach((btn, i) => btn.classList.toggle('is-active', tabKeys[i] === ck));
      Object.keys(panels).forEach((pk) => panels[pk].classList.toggle('is-hidden', pk !== ck));
    }
    [
      ['core', '1. Core & Dates'],
      ['content', '2. Bilingual Content'],
      ['pay', '3. Vacancies, Pay & Fees'],
      ['links', '4. Links & R2 PDFs'],
      ['history', '5. Corrigenda & History']
    ].forEach(([ck, cl]) => {
      const b = el('button', `jb517-btn${state.composerTab === ck ? ' is-active' : ''}`, cl);
      b.type = 'button';
      b.addEventListener('click', () => switchComposerTab(ck));
      cTabs.appendChild(b);
    });
    right.appendChild(cTabs);

    const form = el('form', 'jb517-form');
    form.setAttribute('data-cso-native-actions', '1');

    // --- Sub-Tab 1: Core & Dates ---
    const pCore = el('div', `jb517-tab-panel${state.composerTab !== 'core' ? ' is-hidden' : ''}`);
    panels.core = pCore;
    const fTitleEn = makeField('Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fSchemaTitle = makeField('Clean Schema Title (Google Jobs)', 'text', active.schema_title);
    const fSlug = makeField('URL Slug', 'text', active.slug);
    const fStage = makeField('7-Stage Lifecycle', 'select', active.lifecycle_stage, STAGES);
    const fRoute = makeField('7 Public Jobs Route', 'select', active.public_route || 'odisha-govt', ROUTES.filter(([k]) => k));
    const fOrg = makeField('Organisation (EN)', 'text', active.organisation_en);
    const fAdvt = makeField('Advt. Number', 'text', active.advt_number);
    const fVac = makeField('Total Vacancies', 'number', String(active.total_vacancies || 0));
    const fDist = makeField('Odisha District / Location', 'select', DISTRICTS.includes(active.location_district) ? active.location_district : 'All Odisha', DISTRICTS.map((x) => [x, x]));
    const fEmp = makeField('Employment Type', 'select', active.employment_type || 'FULL_TIME', [['FULL_TIME', 'Full Time'], ['CONTRACT', 'Contractual'], ['WALK_IN', 'Walk-In'], ['APPRENTICE', 'Apprentice (NAPS/NATS)'], ['TEMPORARY', 'Temporary']]);
    const fGeo = makeField('Geo Scope', 'select', active.geo_scope || 'odisha', [['odisha', 'Odisha State'], ['central', 'Central Govt'], ['all-india', 'All India'], ['private', 'Private Sector']]);
    const l1Opts = [['', 'None'], ...(d.taxonomy || []).filter((n) => Number(n.level) === 1).map((n) => [n.id, n.title_en])];
    const l2Opts = [['', 'None'], ...(d.taxonomy || []).filter((n) => Number(n.level) === 2).map((n) => [n.id, n.title_en])];
    const l3Opts = [['', 'None'], ...(d.taxonomy || []).filter((n) => Number(n.level) === 3).map((n) => [n.id, n.title_en])];
    const fL1 = makeField('L1 Sector', 'select', active.category_l1_id || '', l1Opts);
    const fL2 = makeField('L2 Subcategory', 'select', active.category_l2_id || '', l2Opts);
    const fL3 = makeField('L3 Further', 'select', active.category_l3_id || '', l3Opts);
    const fReg = makeField('Registration / Apply Start Date', 'date', active.reg_last_date);
    const fFinal = makeField('Final Last Date (Authoritative)', 'date', active.effective_last_date);
    const fEdit = makeField('Edit Window End', 'date', active.edit_window_end);
    const fAgeCut = makeField('Age Cutoff Date', 'date', active.age_cutoff_date);
    const fExam = makeField('Exam / Walk-In Date', 'date', active.exam_walkin_date);
    const fPubAt = makeField('Schedule Publish At', 'datetime-local', active.publish_at || '');
    const fExpAt = makeField('Auto-Expire At', 'datetime-local', active.expire_at || '');
    pCore.append(fTitleEn.f, fTitleOr.f, fSchemaTitle.f, fSlug.f, fStage.f, fRoute.f, fOrg.f, fAdvt.f, fVac.f, fDist.f, fEmp.f, fGeo.f, fL1.f, fL2.f, fL3.f, fReg.f, fFinal.f, fEdit.f, fAgeCut.f, fExam.f, fPubAt.f, fExpAt.f);

    // --- Sub-Tab 2: Bilingual Content ---
    const pContent = el('div', `jb517-tab-panel${state.composerTab !== 'content' ? ' is-hidden' : ''}`);
    panels.content = pContent;
    const snipBar = el('div', 'jb517-field jb517-field--full');
    snipBar.appendChild(el('label', '', '+ Insert Bilingual Snippet (12 Reusable Snippets)'));
    const snipRow = el('div', 'jb517-group');
    const snipSel = el('select', 'jb517-input jb517-revisions__sel');
    (d.snippets || []).forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = s.title_en; snipSel.appendChild(o); });
    const snipInsert = el('button', 'jb517-btn', '+ Insert into Body'); snipInsert.type = 'button';
    snipRow.append(snipSel, snipInsert);
    snipBar.appendChild(snipRow);

    const fSumEn = makeField('Summary (EN)', 'textarea', active.summary_en, null, true);
    const fSumOr = makeField('Summary (ଓଡ଼ିଆ)', 'textarea', active.summary_or, null, true);
    const fBodyEn = makeField('Full Recruitment Details (EN)', 'textarea', active.body_en, null, true);
    const fBodyOr = makeField('Full Recruitment Details (ଓଡ଼ିଆ)', 'textarea', active.body_or, null, true);
    const fEdu = makeField('Qualification Level (10th/+2/ITI/Diploma/Graduate/B.Ed/PG)', 'text', active.education_req);
    const fAgeMin = makeField('Min Age', 'number', String(active.age_min || ''));
    const fAgeMax = makeField('Max Age', 'number', String(active.age_max || ''));
    const fAgeRel = makeField('Odisha Age Relaxation Note', 'text', active.age_relaxation_note || '');
    const fEligEn = makeField('Eligibility Details (EN)', 'textarea', active.eligibility_en, null, true);
    const fEligOr = makeField('Eligibility Details (ଓଡ଼ିଆ)', 'textarea', active.eligibility_or, null, true);
    const fSelEn = makeField('Selection Process (EN)', 'textarea', active.selection_process_en, null, true);
    const fSelOr = makeField('Selection Process (ଓଡ଼ିଆ)', 'textarea', active.selection_process_or, null, true);
    const fHowEn = makeField('How to Apply (EN)', 'textarea', active.how_to_apply_en, null, true);
    const fHowOr = makeField('How to Apply (ଓଡ଼ିଆ)', 'textarea', active.how_to_apply_or, null, true);
    snipInsert.addEventListener('click', () => {
      const sn = (d.snippets || []).find((s) => String(s.id) === String(snipSel.value));
      if (!sn) return;
      fBodyEn.inp.value = `${fBodyEn.inp.value}${fBodyEn.inp.value ? '\n\n' : ''}${sn.body_en || ''}`;
      if (sn.body_or) fBodyOr.inp.value = `${fBodyOr.inp.value}${fBodyOr.inp.value ? '\n\n' : ''}${sn.body_or}`;
      state.dirty = true;
    });
    pContent.append(snipBar, fSumEn.f, fSumOr.f, fBodyEn.f, fBodyOr.f, fEdu.f, fAgeMin.f, fAgeMax.f, fAgeRel.f, fEligEn.f, fEligOr.f, fSelEn.f, fSelOr.f, fHowEn.f, fHowOr.f);

    // --- Sub-Tab 3: Vacancies, Pay & Fees ---
    const pPay = el('div', `jb517-tab-panel${state.composerTab !== 'pay' ? ' is-hidden' : ''}`);
    panels.pay = pPay;
    const orspOptions = [['', 'Select ORSP 2017 Pay Level (Level 1 – Level 17)'], ...ORSP_2017_LEVELS.map(([lvl, label]) => [lvl, label])];
    const fOrspLevel = makeField('ORSP 2017 Pay Level (Odisha 7th Pay)', 'select', active.orsp_pay_level || '', orspOptions, true);
    const fPayText = makeField('Pay Level / Compensation (Free Text)', 'text', active.pay_level_text || active.salary_pay_scale || '', null, true);
    const orspQuick = el('div', 'jb517-field jb517-field--full');
    orspQuick.appendChild(el('label', '', 'Quick-Fill ORSP / Consolidated Presets'));
    const orspChips = el('div', 'jb517-group');
    ORSP_PRESETS.forEach((p) => {
      const cb = el('button', 'jb517-btn', p); cb.type = 'button';
      cb.addEventListener('click', () => {
        fPayText.inp.value = p;
        const matched = ORSP_2017_LEVELS.find(([, lbl]) => lbl === p);
        if (matched) {
          fOrspLevel.inp.value = matched[0];
          fSalMin.inp.value = String(matched[2]);
          fSalMax.inp.value = String(matched[3]);
        }
        state.dirty = true;
        syncPreview();
      });
      orspChips.appendChild(cb);
    });
    orspQuick.appendChild(orspChips);
    const fSalMin = makeField('Salary Min (INR/month)', 'number', String(active.salary_min || 0));
    const fSalMax = makeField('Salary Max (INR/month)', 'number', String(active.salary_max || 0));
    fOrspLevel.inp.addEventListener('change', () => {
      const found = ORSP_2017_LEVELS.find(([lvl]) => lvl === fOrspLevel.inp.value);
      if (found) {
        fPayText.inp.value = found[1];
        fSalMin.inp.value = String(found[2]);
        fSalMax.inp.value = String(found[3]);
        state.dirty = true;
        syncPreview();
      }
    });

    // Visual Post & Category Vacancy Builder
    const parsedVacs = parseJson(active.vacancies_json, []);
    const vacRows = Array.isArray(parsedVacs) ? parsedVacs.map((v) => ({ post: v.post || '', ur: v.ur || '', sebc: v.sebc || '', sc: v.sc || '', st: v.st || '', pwd: v.pwd || '', women: v.women || '', total: v.total || '' })) : [];
    const vacBox = el('div', 'jb517-field--full jb517-box');
    const vacHead = el('div', 'jb517-box__head');
    vacHead.appendChild(el('span', 'jb517-subhead', 'Post & Category Vacancy Builder (UR / SEBC / SC / ST / PwD / Women / Total)'));
    const vacBtns = el('div', 'jb517-group');
    const vacPreset = el('button', 'jb517-btn', '+ Odisha Preset'); vacPreset.type = 'button';
    const vacAdd = el('button', 'jb517-btn jb517-btn--primary', '+ Add Row'); vacAdd.type = 'button';
    vacBtns.append(vacPreset, vacAdd);
    vacHead.appendChild(vacBtns);
    const vacHost = el('div', 'jb517-list');
    vacBox.append(vacHead, vacHost);

    function drawVacs() {
      vacHost.replaceChildren();
      if (!vacRows.length) {
        vacHost.appendChild(el('div', 'jb517-empty', 'No vacancy breakdown rows yet. Click "+ Odisha Preset" or "+ Add Row".'));
        return;
      }
      vacRows.forEach((r, idx) => {
        const row = el('div', 'jb517-vac-row');
        [['post', 'Post Name'], ['ur', 'UR'], ['sebc', 'SEBC'], ['sc', 'SC'], ['st', 'ST'], ['pwd', 'PwD'], ['women', 'W'], ['total', 'Tot']].forEach(([k, ph]) => {
          const inp = el('input', 'jb517-input'); inp.placeholder = ph; inp.value = r[k];
          inp.addEventListener('input', () => { r[k] = inp.value; state.dirty = true; });
          row.appendChild(inp);
        });
        const rm = el('button', 'jb517-btn jb517-btn--danger', '×'); rm.type = 'button';
        rm.addEventListener('click', () => { vacRows.splice(idx, 1); state.dirty = true; drawVacs(); });
        row.appendChild(rm);
        vacHost.appendChild(row);
      });
    }
    vacPreset.addEventListener('click', () => { vacRows.push({ post: 'Primary Post', ur: '0', sebc: '0', sc: '0', st: '0', pwd: '0', women: '0', total: String(fVac.inp.value || 0) }); state.dirty = true; drawVacs(); });
    vacAdd.addEventListener('click', () => { vacRows.push({ post: '', ur: '', sebc: '', sc: '', st: '', pwd: '', women: '', total: '' }); state.dirty = true; drawVacs(); });
    drawVacs();

    // Visual Application Fee Builder
    const feeObj = parseJson(active.fee_json, {});
    const fFeeUr = makeField('Fee: General / UR', 'text', feeObj.ur || '');
    const fFeeSebc = makeField('Fee: SEBC / OBC', 'text', feeObj.sebc || '');
    const fFeeScst = makeField('Fee: SC / ST', 'text', feeObj.scst || '');
    const fFeePwd = makeField('Fee: PwD / Women', 'text', feeObj.pwd_women || '');
    const fFeeMode = makeField('Fee Payment Mode', 'text', feeObj.payment_mode || 'Online / Exempted (Odisha Govt)', null, true);
    pPay.append(fOrspLevel.f, fPayText.f, orspQuick, fSalMin.f, fSalMax.f, vacBox, fFeeUr.f, fFeeSebc.f, fFeeScst.f, fFeePwd.f, fFeeMode.f);

    // --- Sub-Tab 4: Links & R2 PDFs ---
    const pLinks = el('div', `jb517-tab-panel${state.composerTab !== 'links' ? ' is-hidden' : ''}`);
    panels.links = pLinks;
    const fApply = makeField('Official Apply Portal URL', 'text', active.official_apply_url || '', null, true);
    const fWeb = makeField('Official Website URL (.gov.in)', 'text', active.official_website_url || '', null, true);

    const fPdfWrap = el('div', 'jb517-field jb517-field--full');
    fPdfWrap.appendChild(el('label', '', 'Official Notification PDF URL (Cloudflare R2)'));
    const pdfRow = el('div', 'jb517-pdf-row');
    const pdfInp = el('input', 'jb517-input'); pdfInp.type = 'text'; pdfInp.placeholder = 'https://... or upload PDF to R2'; pdfInp.value = active.official_pdf_url || '';
    const pdfFile = el('input', 'jb517-file-hidden'); pdfFile.type = 'file'; pdfFile.accept = 'application/pdf,.pdf';
    const pdfBtn = el('button', 'jb517-btn jb517-btn--primary', '⬆ Upload PDF to R2'); pdfBtn.type = 'button';
    const pdfOpen = el('a', 'jb517-btn', 'Open PDF ↗'); pdfOpen.target = '_blank'; pdfOpen.rel = 'noopener noreferrer';
    const pdfStatus = el('div', 'jb517-pdf-status');
    attachR2PdfUpload(pdfInp, pdfStatus, pdfOpen, pdfBtn, pdfFile, 'Jobs');
    pdfRow.append(pdfInp, pdfFile, pdfBtn, pdfOpen);
    fPdfWrap.append(pdfRow, pdfStatus);

    // Visual Important Links Builder
    const linkRows = (Array.isArray(parseJson(active.extra_links_json, [])) ? parseJson(active.extra_links_json, []) : []).map((l) => ({ label_en: l.label_en || l.label || '', label_or: l.label_or || '', url: l.url || '', type: l.type || 'pdf' }));
    const linksBox = el('div', 'jb517-field--full jb517-box');
    const lHead = el('div', 'jb517-box__head');
    lHead.appendChild(el('span', 'jb517-subhead', 'Important Links Builder (Syllabus PDF, Short Notice, Helpdesk, Apply Portal)'));
    const lAdd = el('button', 'jb517-btn jb517-btn--primary', '+ Add Link'); lAdd.type = 'button';
    lHead.appendChild(lAdd);
    const lHost = el('div', 'jb517-list');
    linksBox.append(lHead, lHost);
    function drawLinks() {
      lHost.replaceChildren();
      if (!linkRows.length) { lHost.appendChild(el('div', 'jb517-empty', 'No extra important links yet.')); return; }
      linkRows.forEach((lr, idx) => {
        const r = el('div', 'jb517-link-row');
        const eI = el('input', 'jb517-input'); eI.placeholder = 'Label EN'; eI.value = lr.label_en; eI.addEventListener('input', () => { lr.label_en = eI.value; state.dirty = true; });
        const oI = el('input', 'jb517-input'); oI.placeholder = 'Label ଓଡ଼ିଆ'; oI.value = lr.label_or; oI.addEventListener('input', () => { lr.label_or = oI.value; state.dirty = true; });
        const uI = el('input', 'jb517-input'); uI.placeholder = 'https://... or /files/...'; uI.value = lr.url; uI.addEventListener('input', () => { lr.url = uI.value; state.dirty = true; });
        const tS = el('select', 'jb517-input');
        [['apply', 'Apply'], ['pdf', 'PDF'], ['syllabus', 'Syllabus'], ['website', 'Website']].forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; if (v === lr.type) o.selected = true; tS.appendChild(o); });
        tS.addEventListener('change', () => { lr.type = tS.value; state.dirty = true; });
        const rm = el('button', 'jb517-btn jb517-btn--danger', '×'); rm.type = 'button';
        rm.addEventListener('click', () => { linkRows.splice(idx, 1); state.dirty = true; drawLinks(); });
        r.append(eI, oI, uI, tS, rm);
        lHost.appendChild(r);
      });
    }
    lAdd.addEventListener('click', () => { linkRows.push({ label_en: '', label_or: '', url: '', type: 'pdf' }); state.dirty = true; drawLinks(); });
    drawLinks();
    pLinks.append(fApply.f, fWeb.f, fPdfWrap, linksBox);

    // --- Sub-Tab 5: Corrigenda & History ---
    const pHistory = el('div', `jb517-tab-panel${state.composerTab !== 'history' ? ' is-hidden' : ''}`);
    panels.history = pHistory;
    if (active.id) {
      const cBox = el('div', 'jb517-field--full jb517-box');
      cBox.appendChild(el('span', 'jb517-subhead', '+ Log Corrigendum / Deadline Extension'));
      const cSum = makeField('Corrigendum Summary (EN)', 'text', '', null, true);
      const cDate = makeField('New Extended Last Date', 'date', '');
      const cVac = makeField('Revised Total Vacancies (optional)', 'number', '');
      const cPdfRow = el('div', 'jb517-pdf-row');
      const cPdfInp = el('input', 'jb517-input'); cPdfInp.type = 'text'; cPdfInp.placeholder = 'Corrigendum PDF URL or upload to R2';
      const cPdfFile = el('input', 'jb517-file-hidden'); cPdfFile.type = 'file'; cPdfFile.accept = 'application/pdf,.pdf';
      const cPdfBtn = el('button', 'jb517-btn', '⬆ Upload Corrigendum PDF to R2'); cPdfBtn.type = 'button';
      const cPdfStatus = el('div', 'jb517-pdf-status');
      attachR2PdfUpload(cPdfInp, cPdfStatus, null, cPdfBtn, cPdfFile, 'Jobs');
      cPdfRow.append(cPdfInp, cPdfFile, cPdfBtn);
      const cSubmit = el('button', 'jb517-btn jb517-btn--primary', '+ Log Corrigendum & Sync'); cSubmit.type = 'button';
      cSubmit.addEventListener('click', () => {
        if (!cSum.inp.value.trim()) return;
        postStudio({
          action: 'log_corrigendum',
          id: active.id,
          summary_en: cSum.inp.value.trim(),
          new_last_date: cDate.inp.value,
          new_vacancies: cVac.inp.value,
          pdf_url: cPdfInp.value.trim()
        }, 'Logged corrigendum & synced live.');
      });
      cBox.append(cSum.f, cDate.f, cVac.f, cPdfRow, cPdfStatus, cSubmit);
      if ((active.corrigenda || []).length) {
        active.corrigenda.forEach((cr) => {
          cBox.appendChild(el('div', 'jb517-row__meta', `• ${cr.summary_en} (${String(cr.created_at || '').slice(0, 10)})${cr.new_last_date ? ' → New Date: ' + cr.new_last_date : ''}`));
        });
      }
      pHistory.appendChild(cBox);

      const revs = (d.revisions || []).filter((r) => r.job_id === active.id).slice(0, 5);
      const rBox = el('div', 'jb517-field--full jb517-box');
      rBox.appendChild(el('span', 'jb517-subhead', '5-Version Revision Rollback'));
      if (revs.length) {
        const rRow = el('div', 'jb517-group');
        const rSel = el('select', 'jb517-input jb517-revisions__sel');
        revs.forEach((rv) => { const o = document.createElement('option'); o.value = rv.id; o.textContent = `${rv.label} · ${String(rv.created_at || '').slice(0, 16)}`; rSel.appendChild(o); });
        const rBtn = el('button', 'jb517-btn', 'Rollback Selected'); rBtn.type = 'button';
        rBtn.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: rSel.value }, 'Rolled back job revision.'));
        rRow.append(rSel, rBtn);
        rBox.appendChild(rRow);
      } else {
        rBox.appendChild(el('div', 'jb517-row__meta', 'Revisions are automatically captured on every save.'));
      }
      pHistory.appendChild(rBox);
    } else {
      pHistory.appendChild(el('div', 'jb517-empty jb517-field--full', 'Save this recruitment drive first to log corrigenda or restore revisions.'));
    }

    const schemaFieldTargets = {
      title: { tab: 'core', field: fSchemaTitle },
      description: { tab: 'content', field: fSumEn },
      hiringOrganization: { tab: 'core', field: fOrg },
      validThrough: { tab: 'core', field: fFinal },
      jobLocation: { tab: 'core', field: fDist },
      employmentType: { tab: 'core', field: fEmp },
      baseSalary: { tab: 'pay', field: fOrspLevel },
      directApply: { tab: 'links', field: fApply },
      bilingual: { tab: 'core', field: fTitleOr }
    };

    function focusSchemaTarget(fieldKey) {
      const target = schemaFieldTargets[fieldKey];
      if (!target) return;
      switchComposerTab(target.tab);
      const fld = target.field && target.field.f;
      const inp = target.field && target.field.inp;
      if (fld) {
        fld.classList.remove('is-schema-focus');
        void fld.offsetWidth;
        fld.classList.add('is-schema-focus');
        fld.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => fld.classList.remove('is-schema-focus'), 2200);
      }
      if (inp && typeof inp.focus === 'function') inp.focus();
    }

    function refreshSchemaChecklist() {
      const titleOk = String(fSchemaTitle.inp.value || fTitleEn.inp.value || '').trim().length >= 6;
      const descOk = String(fSumEn.inp.value || fBodyEn.inp.value || '').trim().length >= 30;
      const orgOk = Boolean(String(fOrg.inp.value || '').trim());
      const dateOk = Boolean(String(fFinal.inp.value || '').trim());
      const locOk = Boolean(String(fDist.inp.value || '').trim());
      const empOk = Boolean(String(fEmp.inp.value || '').trim());
      const salOk = Number(fSalMin.inp.value || 0) > 0 || Boolean(String(fPayText.inp.value || fOrspLevel.inp.value || '').trim());
      const urlOk = Boolean(String(fApply.inp.value || fWeb.inp.value || '').trim());
      const odiaOk = Boolean(String(fTitleOr.inp.value || '').trim());

      const items = [
        { field: 'title', label: 'Clean Job Title (schema_title / title_en)', required: true, passed: titleOk, hint: 'Click to jump to Clean Schema Title.', weight: 20 },
        { field: 'description', label: 'Recruitment Summary / Body (>= 30 chars)', required: true, passed: descOk, hint: 'Click to jump to Summary (EN).', weight: 15 },
        { field: 'hiringOrganization', label: 'Hiring Organisation Name', required: true, passed: orgOk, hint: 'Click to jump to Organisation (EN).', weight: 15 },
        { field: 'validThrough', label: 'Authoritative Last Date (validThrough)', required: true, passed: dateOk, hint: 'Click to jump to Final Last Date.', weight: 15 },
        { field: 'jobLocation', label: 'Odisha District / Location', required: true, passed: locOk, hint: 'Click to jump to District / Location.', weight: 10 },
        { field: 'employmentType', label: 'Employment Type (FULL_TIME / CONTRACT)', required: false, passed: empOk, hint: 'Click to jump to Employment Type.', weight: 5 },
        { field: 'baseSalary', label: 'Pay Level / Salary (ORSP 2017 or INR)', required: false, passed: salOk, hint: 'Click to jump to ORSP 2017 Pay Level.', weight: 10 },
        { field: 'directApply', label: 'Verified Official Portal / Apply URL', required: false, passed: urlOk, hint: 'Click to jump to Official Apply Portal URL.', weight: 5 },
        { field: 'bilingual', label: 'Odia Title Parity (title_or)', required: false, passed: odiaOk, hint: 'Click to jump to Title (ଓଡ଼ିଆ).', weight: 5 }
      ];
      const passedCount = items.filter((c) => c.passed).length;
      const missingCount = items.length - passedCount;
      const liveScore = Math.min(100, items.reduce((s, c) => s + (c.passed ? c.weight : 0), 0));

      schemaScorePill.className = `jb517-pill ${liveScore >= 70 ? 'jb517-pill--ok' : 'jb517-pill--warn'}`;
      schemaScorePill.textContent = `JobPosting ${liveScore}% (${passedCount}/9)`;
      schemaSummary.textContent = `Google JobPosting Schema Checklist (${passedCount}/${items.length} passed${missingCount ? ` · ${missingCount} missing` : ' · Ready'})`;
      autoFillSchemaBtn.disabled = state.schemaAutoFilling || missingCount === 0;

      schemaList.replaceChildren();
      items.forEach((c) => {
        const li = document.createElement('li');
        if (c.passed) {
          li.textContent = `✅ ${c.label}`;
        } else {
          const btn = el('button', 'jb517-schema-item-btn', `${c.required ? '❌' : '⚠️'} ${c.label} — ${c.hint}`);
          btn.type = 'button';
          btn.addEventListener('click', () => focusSchemaTarget(c.field));
          li.appendChild(btn);
        }
        schemaList.appendChild(li);
      });
    }

    function syncPreview() {
      const isOr = state.previewLang === 'or';
      const lastD = fFinal.inp.value;
      let urgPill = el('span', 'jb517-pill jb517-pill--ok', STAGE_LABEL[fStage.inp.value] || 'Notification Open');
      if (lastD) {
        const diff = istDaysRemaining(lastD);
        if (diff !== null && (diff < 0 || fStage.inp.value === 'closed')) {
          urgPill = el('span', 'jb517-pill jb517-pill--err', 'Closed');
        } else if (diff === 0) {
          urgPill = el('span', 'jb517-pill jb517-pill--warn', 'Closes Today (IST)');
        } else if (diff !== null && diff <= 7) {
          urgPill = el('span', 'jb517-pill jb517-pill--warn', `Closing in ${diff} ${diff === 1 ? 'Day' : 'Days'}`);
        }
      }
      prevPills.replaceChildren(
        el('span', 'jb517-pill', ROUTE_LABEL[fRoute.inp.value] || 'Odisha Govt'),
        el('span', 'jb517-pill', fDist.inp.value || 'All Odisha'),
        urgPill
      );
      prevTitle.textContent = (isOr && fTitleOr.inp.value.trim()) ? fTitleOr.inp.value.trim() : (fTitleEn.inp.value.trim() || 'Untitled Recruitment Drive');
      prevOrg.textContent = fOrg.inp.value.trim() || 'Government of Odisha';

      prevMetrics.replaceChildren();
      const m1 = el('div', 'jb517-prev-metric');
      m1.append(el('span', 'jb517-prev-metric__k', 'VACANCIES'), el('span', 'jb517-prev-metric__v', Number(fVac.inp.value) > 0 ? String(fVac.inp.value) : 'See Notice'));
      const m2 = el('div', 'jb517-prev-metric');
      m2.append(el('span', 'jb517-prev-metric__k', 'LAST DATE'), el('span', 'jb517-prev-metric__v', lastD || 'See Notice'));
      prevMetrics.append(m1, m2);

      prevMeta.replaceChildren();
      if (fAdvt.inp.value.trim()) prevMeta.appendChild(el('span', 'jb517-pill', `Advt: ${fAdvt.inp.value.trim()}`));
      if (fPayText.inp.value.trim()) prevMeta.appendChild(el('span', 'jb517-pill', `Pay: ${fPayText.inp.value.trim()}`));
      refreshSchemaChecklist();
    }

    [
      fTitleEn.inp, fTitleOr.inp, fSchemaTitle.inp, fOrg.inp, fRoute.inp, fDist.inp, fEmp.inp,
      fStage.inp, fVac.inp, fFinal.inp, fAdvt.inp, fSumEn.inp, fBodyEn.inp,
      fOrspLevel.inp, fPayText.inp, fSalMin.inp, fSalMax.inp, fApply.inp, fWeb.inp
    ].forEach((inp) => {
      inp.addEventListener('input', syncPreview);
      inp.addEventListener('change', syncPreview);
    });
    syncPreview();

    const buildPayload = (pub) => ({
      action: 'save_job',
      id: active.id || undefined,
      slug: fSlug.inp.value.trim() || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      schema_title: fSchemaTitle.inp.value.trim(),
      lifecycle_stage: fStage.inp.value,
      public_route: fRoute.inp.value,
      geo_scope: fGeo.inp.value,
      organisation_en: fOrg.inp.value.trim(),
      advt_number: fAdvt.inp.value.trim(),
      total_vacancies: Number(fVac.inp.value || 0),
      district_location: fDist.inp.value,
      location_district: fDist.inp.value,
      employment_type: fEmp.inp.value,
      l1_category: fL1.inp.value,
      l2_subcategory: fL2.inp.value,
      l3_further: fL3.inp.value,
      reg_last_date: fReg.inp.value,
      final_last_date: fFinal.inp.value,
      edit_window_end: fEdit.inp.value,
      age_cutoff_date: fAgeCut.inp.value,
      exam_walkin_date: fExam.inp.value,
      publish_at: fPubAt.inp.value,
      expire_at: fExpAt.inp.value,
      summary_en: fSumEn.inp.value.trim(),
      summary_or: fSumOr.inp.value.trim(),
      body_en: fBodyEn.inp.value.trim(),
      body_or: fBodyOr.inp.value.trim(),
      education_req: fEdu.inp.value.trim(),
      age_min: Number(fAgeMin.inp.value || 0),
      age_max: Number(fAgeMax.inp.value || 0),
      age_relaxation_note: fAgeRel.inp.value.trim(),
      eligibility_en: fEligEn.inp.value.trim(),
      eligibility_or: fEligOr.inp.value.trim(),
      selection_process_en: fSelEn.inp.value.trim(),
      selection_process_or: fSelOr.inp.value.trim(),
      how_to_apply_en: fHowEn.inp.value.trim(),
      how_to_apply_or: fHowOr.inp.value.trim(),
      orsp_pay_level: fOrspLevel.inp.value,
      pay_level_text: fPayText.inp.value.trim(),
      salary_pay_scale: fPayText.inp.value.trim(),
      salary_min: Number(fSalMin.inp.value || 0),
      salary_max: Number(fSalMax.inp.value || 0),
      vacancies_json: JSON.stringify(vacRows.filter((v) => v.post.trim() || v.total.trim())),
      fee_json: JSON.stringify({
        ur: fFeeUr.inp.value.trim(),
        sebc: fFeeSebc.inp.value.trim(),
        scst: fFeeScst.inp.value.trim(),
        pwd_women: fFeePwd.inp.value.trim(),
        payment_mode: fFeeMode.inp.value.trim()
      }),
      official_apply_url: fApply.inp.value.trim(),
      official_website_url: fWeb.inp.value.trim(),
      official_pdf_url: pdfInp.value.trim(),
      extra_links_json: JSON.stringify(linkRows.filter((l) => l.label_en.trim() || l.url.trim())),
      is_pinned: active.is_pinned ? 1 : 0,
      is_published: pub
    });

    autoFillSchemaBtn.addEventListener('click', async () => {
      if (!fTitleEn.inp.value.trim()) {
        state.toastKind = 'err';
        state.toast = 'Enter Title (EN) first before auto-filling Google JobPosting schema.';
        render();
        return;
      }
      state.schemaAutoFilling = true;
      autoFillSchemaBtn.disabled = true;
      autoFillSchemaBtn.textContent = 'Auto-Filling…';
      try {
        const r = await fetch('/api/admin/jobs-studio', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
          body: JSON.stringify({ action: 'auto_fill_schema', job: buildPayload(active.is_published) })
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.ok || !res.filled) throw new Error((res && res.error) || `HTTP ${r.status}`);
        const fl = res.filled;
        let updated = 0;
        if (fl.schema_title && !fSchemaTitle.inp.value.trim()) { fSchemaTitle.inp.value = fl.schema_title; updated += 1; }
        if (fl.title_or && !fTitleOr.inp.value.trim()) { fTitleOr.inp.value = fl.title_or; updated += 1; }
        if (fl.summary_en && fSumEn.inp.value.trim().length < 30) { fSumEn.inp.value = fl.summary_en; updated += 1; }
        if (fl.summary_or && !fSumOr.inp.value.trim()) { fSumOr.inp.value = fl.summary_or; updated += 1; }
        if (fl.organisation_en && !fOrg.inp.value.trim()) { fOrg.inp.value = fl.organisation_en; updated += 1; }
        if (fl.location_district && DISTRICTS.includes(fl.location_district) && !fDist.inp.value) { fDist.inp.value = fl.location_district; updated += 1; }
        if (fl.employment_type && !fEmp.inp.value) { fEmp.inp.value = fl.employment_type; updated += 1; }
        if (fl.pay_level_text && !fPayText.inp.value.trim()) { fPayText.inp.value = fl.pay_level_text; updated += 1; }
        if (fl.salary_min && Number(fSalMin.inp.value || 0) <= 0) { fSalMin.inp.value = String(fl.salary_min); updated += 1; }
        if (fl.salary_max && Number(fSalMax.inp.value || 0) <= 0) { fSalMax.inp.value = String(fl.salary_max); updated += 1; }
        if (fl.age_relaxation_note && !fAgeRel.inp.value.trim()) { fAgeRel.inp.value = fl.age_relaxation_note; updated += 1; }
        if (updated > 0) state.dirty = true;
        syncPreview();
        state.toastKind = 'ok';
        state.toast = `Auto-filled ${updated} Google JobPosting schema field(s) via ${res.provider || '$0 AI'}. Click Save to persist.`;
        schemaToast.textContent = `✓ ${state.toast}`;
      } catch (err) {
        state.toastKind = 'err';
        state.toast = `Schema auto-fill failed: ${(err && err.message) || 'Unknown error'}`;
        schemaToast.textContent = `✕ ${state.toast}`;
      } finally {
        state.schemaAutoFilling = false;
        autoFillSchemaBtn.textContent = '✦ Auto-Fill Missing Schema (9/9)';
        refreshSchemaChecklist();
      }
    });

    const acts = el('div', 'jb517-actions');
    const savePub = el('button', 'jb517-btn jb517-btn--primary', 'Save & Publish Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'jb517-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload(0), 'Saved as draft.'));
    acts.append(savePub, saveDraft);

    form.append(pCore, pContent, pPay, pLinks, pHistory, acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload(1), 'Job published live.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._jb517Form = form;

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalTab(wrap, d) {
    const cfg = JSON.parse(JSON.stringify(d.portalConfig || {}));
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', '7 Live Jobs Routes, Dropdown Menu & Portal Controls'));

    const form = el('form', 'jb517-form');
    form.setAttribute('data-cso-native-actions', '1');
    const grid = el('div', 'jb517-tab-panel');
    const c1 = makeField('Auto-Close Expired Drives', 'select', String(cfg.auto_close_expired !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    const c2 = makeField('Pinned Featured Banner', 'select', String(cfg.pinned_featured_banner !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const c3 = makeField('Default /jobs/ Filter Mode', 'select', String(cfg.default_active_only !== false), [['true', 'Active Only (Hide Closed)'], ['false', 'Show Active + Closed Archive']]);
    const c4 = makeField('On-Device Tool Cross-Links (Age / Salary / Photo)', 'select', String(cfg.show_tool_crosslinks !== false), [['true', 'Enabled'], ['false', 'Disabled']]);
    grid.append(c1.f, c2.f, c3.f, c4.f);

    const routesBox = el('div', 'jb517-box');
    routesBox.appendChild(el('span', 'jb517-subhead', '7 Live Jobs Routes & Dropdown Menu (Toggle, Rename EN/ଓଡ଼ିଆ & Reorder)'));
    const routesArr = Array.isArray(cfg.public_routes) ? cfg.public_routes : [];
    const rHost = el('div', 'jb517-list');
    function drawRoutes() {
      rHost.replaceChildren();
      routesArr.forEach((rt, idx) => {
        const r = el('div', 'jb517-link-row');
        const eI = el('input', 'jb517-input'); eI.value = rt.label_en || ''; eI.addEventListener('input', () => { rt.label_en = eI.value; });
        const oI = el('input', 'jb517-input'); oI.value = rt.label_or || ''; oI.addEventListener('input', () => { rt.label_or = oI.value; });
        const hI = el('input', 'jb517-input'); hI.value = rt.href || '/jobs/'; hI.readOnly = true;
        const onB = el('button', `jb517-btn${rt.enabled !== false ? ' jb517-btn--primary' : ''}`, rt.enabled !== false ? 'ON' : 'OFF'); onB.type = 'button';
        onB.addEventListener('click', () => { rt.enabled = rt.enabled === false; drawRoutes(); });
        const mv = el('div', 'jb517-group');
        const up = el('button', 'jb517-btn', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', () => { const t = routesArr[idx - 1]; routesArr[idx - 1] = routesArr[idx]; routesArr[idx] = t; routesArr.forEach((x, i) => { x.sort_order = i + 1; }); drawRoutes(); });
        mv.appendChild(up);
        r.append(eI, oI, hI, onB, mv);
        rHost.appendChild(r);
      });
    }
    drawRoutes();
    routesBox.appendChild(rHost);

    const acts = el('div', 'jb517-actions');
    const save = el('button', 'jb517-btn jb517-btn--primary', 'Save & Sync Portal Controls'); save.type = 'submit';
    const exp = el('button', 'jb517-btn', 'Export Config JSON'); exp.type = 'button';
    exp.addEventListener('click', () => postStudio({ action: 'export_config' }));
    const impInp = el('input', 'jb517-file-hidden'); impInp.type = 'file'; impInp.accept = 'application/json';
    const imp = el('button', 'jb517-btn', 'Import Config JSON'); imp.type = 'button';
    imp.addEventListener('click', () => impInp.click());
    impInp.addEventListener('change', async () => {
      const f = impInp.files && impInp.files[0]; impInp.value = '';
      if (!f) return;
      try { postStudio({ action: 'import_config', config: JSON.parse(await f.text()) }, 'Imported portal config.'); } catch { state.toastKind = 'err'; state.toast = 'Invalid JSON.'; render(); }
    });
    acts.append(save, exp, impInp, imp);

    form.append(grid, routesBox, acts);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_portal_config',
        config: {
          ...cfg,
          auto_close_expired: c1.inp.value === 'true',
          pinned_featured_banner: c2.inp.value === 'true',
          default_active_only: c3.inp.value === 'true',
          show_tool_crosslinks: c4.inp.value === 'true',
          public_routes: routesArr
        }
      }, 'Portal controls synced live.');
    });
    card.appendChild(form);
    wrap.appendChild(card);
  }

  function renderSeoTab(wrap, d) {
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', 'Google for Jobs (JobPosting) SEO & Instant Indexing'));
    const avg = d.jobs.length ? Math.round(d.jobs.reduce((s, j) => s + (j.schema_score || 0), 0) / d.jobs.length) : 0;
    card.appendChild(el('p', 'jb517-row__meta', `Average JobPosting Readiness: ${avg}% across ${d.jobs.length} drives · Expired drives automatically strip JobPosting JSON-LD.`));
    const g = el('div', 'jb517-group');
    [['Sitemap XML', '/sitemap.xml'], ['RSS Feed', '/feed.xml'], ['Live Jobs API', '/api/public/jobs-live']].forEach(([lbl, href]) => {
      const a = el('a', 'jb517-btn', `${lbl} ↗`); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; g.appendChild(a);
    });
    const ping = el('button', 'jb517-btn jb517-btn--primary', 'Ping IndexNow for Active Jobs'); ping.type = 'button';
    ping.addEventListener('click', () => postStudio({ action: 'ping_indexing' }));
    g.appendChild(ping);
    card.appendChild(g);

    const tbl = el('table', 'jb517-table');
    const th = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Recruitment Drive', 'Route', 'Schema %', 'JobPosting JSON-LD', 'Official URL'].forEach((h) => hr.appendChild(el('th', '', h)));
    th.appendChild(hr); tbl.appendChild(th);
    const tb = document.createElement('tbody');
    d.jobs.slice(0, 35).forEach((j) => {
      const tr = document.createElement('tr');
      tr.append(el('td', '', j.title_en), el('td', '', j.public_route), el('td', '', `${j.schema_score}%`), el('td', '', j.job_posting_allowed ? 'Active' : 'Stripped (Expired/Closed)'), el('td', '', j.official_apply_url || j.official_website_url || '—'));
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    card.appendChild(tbl);
    wrap.appendChild(card);
  }

  function renderSnippetsTab(wrap, d) {
    const card = el('section', 'jb517-card');
    card.appendChild(el('h2', '', `Reusable Bilingual Snippets (${(d.snippets || []).length})`));
    const list = el('div', 'jb517-list');
    (d.snippets || []).forEach((s) => {
      const row = el('div', 'jb517-row');
      const m = el('div', 'jb517-row__main');
      m.appendChild(el('div', 'jb517-row__title', s.title_en || s.snippet_key));
      m.appendChild(el('div', 'jb517-row__meta', String(s.body_en || '').slice(0, 140)));
      row.appendChild(m);
      list.appendChild(row);
    });
    if (!list.childNodes.length) list.appendChild(el('div', 'jb517-empty', 'No bilingual snippets found in D1.'));
    card.appendChild(list);
    wrap.appendChild(card);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'jb517-wrap');
    wrap.setAttribute('data-cso-active-view', 'jobs-v545');
    const d = state.data;

    // Restored Sticky Top Action Bar
    const bar = el('section', 'jb517-bar');
    const barL = el('div', 'jb517-group');
    const addBtn = el('button', 'jb517-btn jb517-btn--primary', '+ Publish New Job'); addBtn.type = 'button';
    addBtn.addEventListener('click', () => guardDirty(() => { state.tab = 'jobs'; state.composerTab = 'core'; state.selectedId = '__new__'; state.pdfDraft = null; render(); }));
    const pdfToPostInput = el('input', 'jb517-file-hidden');
    pdfToPostInput.type = 'file';
    pdfToPostInput.accept = 'application/pdf,.pdf';
    pdfToPostInput.addEventListener('change', () => {
      const f = pdfToPostInput.files && pdfToPostInput.files[0];
      pdfToPostInput.value = '';
      if (f) uploadPdfToPost(f);
    });
    const pdfPost = el('button', 'jb517-btn jb517-btn--info', state.pdfUploading ? '📄 Extracting PDF…' : '📄 Upload PDF-to-Post');
    pdfPost.type = 'button';
    pdfPost.disabled = state.pdfUploading;
    pdfPost.addEventListener('click', () => pdfToPostInput.click());
    const bulkImp = el('button', 'jb517-btn', '📥 Bulk CSV/JSON Import'); bulkImp.type = 'button';
    bulkImp.addEventListener('click', () => {
      if (window.CSOPublishTools && typeof window.CSOPublishTools.openBulkImporter === 'function') window.CSOPublishTools.openBulkImporter('jobs', () => loadStudio());
      else { state.toastKind = 'err'; state.toast = 'Bulk importer helper not loaded.'; render(); }
    });
    const archOverdue = el('button', 'jb517-btn', '🗄️ Bulk Archive Overdue'); archOverdue.type = 'button';
    archOverdue.addEventListener('click', () => {
      if (window.confirm('Archive all expired-still-open recruitment drives to Closed?')) postStudio({ action: 'bulk_archive_overdue' });
    });
    const verBtn = el('button', 'jb517-btn', 'Verify .gov.in & PDF Links'); verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const prevDraft = el('a', 'jb517-btn', 'Preview Draft Portal ↗'); prevDraft.href = 'https://csodisha.com/jobs/?preview=draft'; prevDraft.target = '_blank'; prevDraft.rel = 'noopener noreferrer';
    const liveUrl = el('a', 'jb517-btn', 'Open Live Jobs Portal ↗'); liveUrl.href = 'https://csodisha.com/jobs/'; liveUrl.target = '_blank'; liveUrl.rel = 'noopener noreferrer';
    barL.append(addBtn, pdfToPostInput, pdfPost, bulkImp, archOverdue, verBtn, prevDraft, liveUrl);

    const barR = el('div', 'jb517-group');
    if (d && d.syncedAt) {
      const syncPill = el('span', 'jb517-pill', formatIstSync(d.syncedAt));
      syncPill.title = `Raw UTC: ${d.syncedAt}`;
      barR.appendChild(syncPill);
    }
    const refBtn = el('button', 'jb517-btn', '↻ Refresh'); refBtn.type = 'button';
    refBtn.addEventListener('click', () => guardDirty(loadStudio));
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `jb517-pill ${state.toastKind === 'err' ? 'jb517-pill--err' : 'jb517-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'jb517-empty', state.error || 'Loading Jobs Publishing House from D1...');
      if (state.error) {
        const retry = el('button', 'jb517-btn jb517-btn--primary', '↻ Retry'); retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    const tabs = el('div', 'jb517-tabs');
    [
      ['jobs', `All Jobs & Inspector (${d.kpis.totalJobs})`],
      ['portal', 'Routes, Menu & Portal Controls'],
      ['seo', 'Google JobPosting SEO & Indexing'],
      ['snippets', `Bilingual Snippets (${(d.snippets || []).length})`],
      ['watcher', '🛰️ .gov.in Watcher Queue']
    ].forEach(([k, lbl]) => {
      const b = el('button', `jb517-btn${state.tab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => guardDirty(() => { state.tab = k; render(); }));
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'jobs') renderJobsTab(wrap, d);
    else if (state.tab === 'portal') renderPortalTab(wrap, d);
    else if (state.tab === 'seo') renderSeoTab(wrap, d);
    else if (state.tab === 'watcher') {
      const wHost = el('div', 'jb517-watcher-host');
      wrap.appendChild(wHost);
      if (window.CSOGovWatcherV557 && typeof window.CSOGovWatcherV557.render === 'function') {
        window.CSOGovWatcherV557.render(wHost);
      }
    }
    else renderSnippetsTab(wrap, d);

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
    render(container, _headerActions, tabKey) {
      state.mountEl = container;
      if (tabKey === 'new') { state.tab = 'jobs'; state.composerTab = 'core'; state.selectedId = '__new__'; }
      else if (tabKey === 'portal') state.tab = 'portal';
      else if (tabKey === 'seo') state.tab = 'seo';
      else if (tabKey === 'snippets') state.tab = 'snippets';
      else if (tabKey === 'watcher') state.tab = 'watcher';
      else state.tab = 'jobs';
      loadStudio();
    }
  };
})();

/**
 * Admin Studio — Careers Studio (v547 Overhaul)
 * 4-Tab Odisha Career Pathways & Insights Command Center · $0 AI Batch Enrichment
 * Core Odisha Qualification Pathways · Rich Mobile/Dark Preview · Brochure PDF-to-Post R2
 * ORSP 2017 Level 1-17 Auto-Salary · Study Library Cross-Link Bridge · Inline Link Verification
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
    ['Level 1', 'ORSP Level 1 (₹16,600–₹52,400)'],
    ['Level 2', 'ORSP Level 2 (₹17,200–₹54,600)'],
    ['Level 3', 'ORSP Level 3 (₹18,000–₹56,900)'],
    ['Level 4', 'ORSP Level 4 (₹19,900–₹63,200)'],
    ['Level 5', 'ORSP Level 5 (₹21,700–₹69,100)'],
    ['Level 6', 'ORSP Level 6 (₹23,600–₹74,800)'],
    ['Level 7', 'ORSP Level 7 (₹25,500–₹81,100)'],
    ['Level 8', 'ORSP Level 8 (₹29,200–₹92,300)'],
    ['Level 9', 'ORSP Level 9 (₹35,400–₹1,12,400)'],
    ['Level 10', 'ORSP Level 10 (₹44,900–₹1,42,400)'],
    ['Level 11', 'ORSP Level 11 (₹47,600–₹1,51,100)'],
    ['Level 12', 'ORSP Level 12 (₹56,100–₹1,77,500)'],
    ['Level 13', 'ORSP Level 13 (₹67,700–₹2,08,700)'],
    ['Level 14', 'ORSP Level 14 (₹78,800–₹2,09,200)'],
    ['Level 15', 'ORSP Level 15 (₹1,18,500–₹2,14,100)'],
    ['Level 16', 'ORSP Level 16 (₹1,23,100–₹2,15,900)'],
    ['Level 17', 'ORSP Level 17 (₹1,35,100–₹2,16,800)']
  ];

  const BRIDGE_ROUTE_PRESETS = {
    jobs: ['/jobs/', '/jobs/odisha-govt/', '/jobs/central-govt/', '/jobs/teaching/', '/jobs/apprenticeships/', '/jobs/private/', '/jobs/district-walkin/'],
    exams: ['/exam-updates/', '/exam-updates/exam-dates/', '/exam-updates/admit-cards/', '/exam-updates/answer-keys/', '/exam-updates/results/'],
    schemes: ['/schemes/', '/schemes/scholarship-finder/', '/schemes/eligibility-checker/', '/schemes/?domain=education-scholarships', '/schemes/?domain=skill-startup-msme'],
    utilities: ['/utilities/age-calculator', '/utilities/odisha-salary-calculator', '/utilities/negative-marking-calculator', '/utilities/cgpa-percentage-converter', '/utilities/resume-maker', '/utilities/otr-document-checklist'],
    study: ['/study-library/', '/study-library/notes/', '/study-library/pyqs/', '/study-library/syllabus/', '/study-library/gk/', '/study-library/current-affairs/', '/study-library/school/']
  };

  const QUAL_TIERS = [
    ['10th', 'Class 10th'],
    ['12th', '+2 / Higher Secondary'],
    ['iti', 'ITI / Vocational'],
    ['diploma', 'Polytechnic Diploma'],
    ['graduate', 'Graduate'],
    ['postgraduate', 'Postgraduate & Research']
  ];
  const QUAL_LABEL = Object.fromEntries(QUAL_TIERS);

  const STREAMS = [
    ['any', 'Any Stream'],
    ['science', '+2 Science'],
    ['pcm', 'PCM (Physics/Chem/Math)'],
    ['pcb', 'PCB (Physics/Chem/Bio)'],
    ['commerce', '+2 Commerce'],
    ['arts', '+2 Arts / Humanities'],
    ['engineering', 'Engineering / Tech'],
    ['medical', 'Medical / Allied Health'],
    ['vocational', 'ITI / Vocational Trade']
  ];

  const PILLARS = [
    ['discovery', '🔍 Self-Discovery & Direction'],
    ['skills-craft', '🛠️ Skills, Tech & Creative Craft'],
    ['higher-studies', '🎓 Higher Studies & Research'],
    ['entrepreneurship', '🚀 Entrepreneurship & Freelancing'],
    ['public-impact', '🏛️ Public Service & Social Impact'],
    ['growth', '🌱 Professional Growth & Life Skills']
  ];
  const PILLAR_LABEL = Object.fromEntries(PILLARS);

  const BUCKETS = [
    ['direct-roles', '🛠️ Direct Roles & Creative/Technical Crafts'],
    ['higher-courses', '🎓 Next-Step Courses, Degrees & Specializations'],
    ['skills-freelance', '🚀 Modern Skills, Freelancing & Entrepreneurship'],
    ['public-service', '🏛️ Public Service & Competitive Gateways']
  ];

  const ADMISSION_PORTALS = [
    ['', 'Select Official Odisha / National Portal'],
    ['SAMS Odisha (samsodisha.gov.in)', 'SAMS Odisha (samsodisha.gov.in)'],
    ['OJEE (ojee.nic.in)', 'OJEE (ojee.nic.in)'],
    ['DTE&T Odisha (dtetodisha.gov.in)', 'DTE&T Odisha (dtetodisha.gov.in)'],
    ['World Skill Center / OSDA (worldskillcenter.org)', 'World Skill Center / OSDA (worldskillcenter.org)'],
    ['District Employment Exchange (empmissionodisha.gov.in)', 'District Employment Exchange (empmissionodisha.gov.in)'],
    ['NAPS Apprenticeship (apprenticeshipindia.gov.in)', 'NAPS Apprenticeship (apprenticeshipindia.gov.in)'],
    ['NATS Apprenticeship (nats.education.gov.in)', 'NATS Apprenticeship (nats.education.gov.in)'],
    ['OPSC / OSSC / OSSSC Recruitment', 'OPSC / OSSC / OSSSC Recruitment'],
    ['NTA / CUET / JEE / NEET National Portal', 'NTA / CUET / JEE / NEET National Portal']
  ];

  const NCRF_LEVELS = [
    ['', 'None / Not Assigned'],
    ['Level 3', 'NCrF Level 3 (Class 10 / Vocational)'],
    ['Level 4', 'NCrF Level 4 (+2 / ITI)'],
    ['Level 4.5', 'NCrF Level 4.5 (UG Certificate / 1st Yr)'],
    ['Level 5', 'NCrF Level 5 (Polytechnic Diploma / 2nd Yr)'],
    ['Level 5.5', 'NCrF Level 5.5 (3-Yr Degree)'],
    ['Level 6', 'NCrF Level 6 (4-Yr Hons / B.Tech / Prof Degree)'],
    ['Level 6.5', 'NCrF Level 6.5 (PG / Masters 1-Yr)'],
    ['Level 7', 'NCrF Level 7 (Masters 2-Yr / M.Tech)'],
    ['Level 8', 'NCrF Level 8 (Ph.D. / Doctoral Research)']
  ];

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
    tab: 'pathways', // pathways | insights | portal | seo
    tabInitialized: false,
    qualFilter: 'all',
    streamFilter: 'all',
    pillarFilter: 'all',
    formatFilter: 'all',
    statusFilter: 'all',
    search: '',
    selectedKey: null,
    pdfDraft: null,
    pdfUploading: false,
    batchEnriching: false,
    checkedKeys: new Set(),
    linkResults: {},
    previewViewport: 'desktop',
    previewLang: 'en',
    previewTheme: 'light',
    dirty: false,
    data: null,
    error: '',
    toast: '',
    toastKind: 'ok'
  };

  function guardDirty(nextFn) {
    if (state.dirty && !window.confirm('You have unsaved changes in the composer. Discard them?')) return;
    state.dirty = false;
    state.pdfDraft = null;
    nextFn();
  }

  async function loadStudio() {
    state.error = '';
    try {
      const qs = state.selectedKey && !state.selectedKey.startsWith('__new') ? `?itemKey=${encodeURIComponent(state.selectedKey)}` : '';
      const r = await fetch(`/api/admin/careers-studio${qs}`, { credentials: 'same-origin' });
      if (!r.ok) {
        state.error = `Careers Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.dirty = false;
          if (!state.tabInitialized) {
            state.tabInitialized = true;
            state.tab = (d.pathways && d.pathways.length) ? 'pathways' : ((d.insights && d.insights.length) ? 'insights' : 'pathways');
          }
          if (window.CSOStudio && typeof window.CSOStudio.setCareersCount === 'function' && d.kpis) {
            window.CSOStudio.setCareersCount(Number(d.kpis.totalPathways || 0) + Number(d.kpis.totalInsights || 0));
          }
          if (!state.selectedKey) {
            if (state.tab === 'pathways' && d.pathways.length) state.selectedKey = d.pathways[0].item_key;
            else if (state.tab === 'insights' && d.insights.length) state.selectedKey = d.insights[0].item_key;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load Careers Studio.';
        }
      }
    } catch {
      state.error = 'Network error contacting /api/admin/careers-studio.';
    }
    render();
  }

  async function postStudio(payload, okMsg) {
    try {
      const r = await fetch('/api/admin/careers-studio', {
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
          state.toast = `Verified ${res.checked || 0} links (${res.okCount || 0} OK · ${res.brokenCount || 0} broken).`;
          render();
          return;
        }
        if (payload.action === 'empty_trash') {
          state.toastKind = 'ok';
          state.toast = `Permanently emptied ${res.deleted || 0} trashed career item(s).`;
          await loadStudio();
          return;
        }
        if (payload.action === 'batch_enrich_careers') {
          state.batchEnriching = false;
          state.toastKind = 'ok';
          state.toast = `Auto-enriched ${res.enrichedCount || 0} career item(s) via ${res.provider || '$0 AI'} & synced live.`;
          await loadStudio();
          return;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow ${res.indexNow?.status || 'queued'} for ${res.indexNow?.count || 0} /careers/ URLs.`;
          render();
          return;
        }
        if (payload.action === 'export_config' && res.portalConfig) {
          const blob = new Blob([JSON.stringify(res.portalConfig, null, 2)], { type: 'application/json' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = u;
          a.download = 'cso-careers-portal-config.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(u);
          state.toastKind = 'ok';
          state.toast = 'Exported Careers Portal config JSON.';
          render();
          return;
        }
        if (payload.action === 'save_pathway' || payload.action === 'save_insight') {
          state.pdfDraft = null;
        }
        if (res.item_key) state.selectedKey = res.item_key;
        state.checkedKeys.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = okMsg || 'Saved & synced live to /careers/.';
        await loadStudio();
      } else {
        state.batchEnriching = false;
        state.toastKind = 'err';
        state.toast = `Action failed (HTTP ${r.status}${res.error ? ': ' + res.error : ''}).`;
        render();
      }
    } catch {
      state.batchEnriching = false;
      state.toastKind = 'err';
      state.toast = 'Network error saving Careers Studio update.';
      render();
    }
  }

  async function uploadBrochurePdfToPost(file) {
    if (!file) return;
    state.pdfUploading = true;
    state.toastKind = 'ok';
    state.toast = `Uploading "${file.name}" brochure to R2 & extracting structured career fields via $0 AI…`;
    render();
    try {
      const fd = new FormData();
      fd.append('action', 'pdf_to_post');
      fd.append('file', file);
      const r = await fetch('/api/admin/careers-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' },
        body: fd
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok || !res.extracted) throw new Error((res && res.error) || `HTTP ${r.status}`);
      state.pdfDraft = res.extracted;
      state.tab = 'insights';
      state.selectedKey = '__new_insight__';
      state.dirty = true;
      state.toastKind = 'ok';
      state.toast = `Brochure attached to R2 (${res.pdfUrl}) & extracted ${res.extractedChars || 0} chars via ${res.provider || '$0 AI'}. Review & Save.`;
    } catch (err) {
      state.toastKind = 'err';
      state.toast = `Brochure PDF-to-Post failed: ${(err && err.message) || 'Unknown error'}`;
    } finally {
      state.pdfUploading = false;
      render();
    }
  }

  function copyBroadcast(item) {
    const url = item.item_kind === 'pathway'
      ? `https://csodisha.com/careers/by-qualification/?qual=${encodeURIComponent(item.qual_level || '12th')}`
      : `https://csodisha.com/careers/${encodeURIComponent(item.slug || '')}`;
    const txt = [
      `🧭 ${item.title_en}`,
      item.title_or ? `🇮🇳 ${item.title_or}` : '',
      item.qual_level ? `🎓 Qualification: ${QUAL_LABEL[item.qual_level] || item.qual_level}` : '',
      item.pillar_slug ? `✨ Pillar: ${PILLAR_LABEL[item.pillar_slug] || item.pillar_slug}` : '',
      item.admission_portal ? `🏛️ Portal: ${item.admission_portal}` : '',
      `🔗 Explore: ${url}`
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        state.toastKind = 'ok';
        state.toast = 'Copied EN + ଓଡ଼ିଆ Career Broadcast!';
        render();
      }).catch(() => {});
    }
  }

  function makeField(label, type, val, options, full) {
    const f = el('div', `cr520-field${full ? ' cr520-field--full' : ''}`);
    f.appendChild(el('label', '', label));
    let inp;
    if (options) {
      inp = el('select', 'cr520-input');
      options.forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (String(v) === String(val ?? '')) o.selected = true;
        inp.appendChild(o);
      });
    } else if (type === 'textarea') {
      inp = el('textarea', 'cr520-textarea');
      inp.value = val || '';
    } else {
      inp = el('input', 'cr520-input');
      inp.type = type || 'text';
      inp.value = val || '';
    }
    inp.addEventListener('input', () => { state.dirty = true; });
    inp.addEventListener('change', () => { state.dirty = true; });
    f.appendChild(inp);
    return { f, inp };
  }

  function renderMasterDetailTab(wrap, d, mode) {
    const isPathway = mode === 'pathways';
    const sourceList = isPathway ? d.pathways : d.insights;
    const split = el('div', 'cr520-split');
    const left = el('div', 'cr520-card');

    // Filter Bar (Zero-Overlap Grid)
    const fGrid = el('div', 'cr520-filters');
    if (isPathway) {
      const qSel = el('select', 'cr520-input');
      [['all', 'All Qualifications'], ...QUAL_TIERS].forEach(([v, l]) => {
        const o = document.createElement('option'); o.value = v; o.textContent = l;
        if (v === state.qualFilter) o.selected = true;
        qSel.appendChild(o);
      });
      qSel.addEventListener('change', () => { state.qualFilter = qSel.value; render(); });
      fGrid.appendChild(qSel);

      const stSel = el('select', 'cr520-input');
      [['all', 'All Streams'], ...STREAMS].forEach(([v, l]) => {
        const o = document.createElement('option'); o.value = v; o.textContent = l;
        if (v === state.streamFilter) o.selected = true;
        stSel.appendChild(o);
      });
      stSel.addEventListener('change', () => { state.streamFilter = stSel.value; render(); });
      fGrid.appendChild(stSel);
    } else {
      const fmSel = el('select', 'cr520-input');
      [['all', 'All Formats'], ['update', 'Career Updates & Trends'], ['guide', 'Lifelong Guides & Essays']].forEach(([v, l]) => {
        const o = document.createElement('option'); o.value = v; o.textContent = l;
        if (v === state.formatFilter) o.selected = true;
        fmSel.appendChild(o);
      });
      fmSel.addEventListener('change', () => { state.formatFilter = fmSel.value; render(); });
      fGrid.appendChild(fmSel);
    }

    const pSel = el('select', 'cr520-input');
    [['all', 'All 6 Pursuit Pillars'], ...PILLARS].forEach(([v, l]) => {
      const o = document.createElement('option'); o.value = v; o.textContent = l;
      if (v === state.pillarFilter) o.selected = true;
      pSel.appendChild(o);
    });
    pSel.addEventListener('change', () => { state.pillarFilter = pSel.value; render(); });
    fGrid.appendChild(pSel);

    const statusSel = el('select', 'cr520-input');
    [['all', 'All Status'], ['live', 'Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['missing_or', 'Missing ଓଡ଼ିଆ'], ['trash', `Trash Bin (${d.kpis.trashCount})`]].forEach(([v, l]) => {
      const o = document.createElement('option'); o.value = v; o.textContent = l;
      if (v === state.statusFilter) o.selected = true;
      statusSel.appendChild(o);
    });
    statusSel.addEventListener('change', () => { state.statusFilter = statusSel.value; render(); });
    fGrid.appendChild(statusSel);

    const searchInp = el('input', 'cr520-input');
    searchInp.type = 'search';
    searchInp.placeholder = 'Search EN / ଓଡ଼ିଆ title, stream, portal...';
    searchInp.value = state.search;
    searchInp.addEventListener('input', () => { state.search = searchInp.value.trim().toLowerCase(); render(); });
    fGrid.appendChild(searchInp);

    const trashToggleBtn = el('button', `cr520-btn${state.statusFilter === 'trash' ? ' is-active' : ''}`, `🗑 Trash Bin (${d.kpis.trashCount})`);
    trashToggleBtn.type = 'button';
    trashToggleBtn.addEventListener('click', () => { state.statusFilter = state.statusFilter === 'trash' ? 'all' : 'trash'; render(); });
    fGrid.appendChild(trashToggleBtn);
    left.appendChild(fGrid);

    // Bulk Action Bar
    if (state.checkedKeys.size > 0 && state.statusFilter !== 'trash') {
      const bulk = el('div', 'cr520-group');
      const keys = Array.from(state.checkedKeys);
      [['publish', 'Publish'], ['draft', 'Draft'], ['trash', 'Trash']].forEach(([op, lbl]) => {
        const b = el('button', `cr520-btn${op === 'trash' ? ' cr520-btn--danger' : ''}`, `${lbl} (${keys.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', item_keys: keys, op }, `Applied bulk ${op}.`));
        bulk.appendChild(b);
      });
      const assignSel = el('select', 'cr520-input');
      assignSel.setAttribute('aria-label', 'Bulk assign pursuit pillar');
      PILLARS.forEach(([v, l]) => {
        const o = document.createElement('option'); o.value = v; o.textContent = l; assignSel.appendChild(o);
      });
      const assignBtn = el('button', 'cr520-btn', 'Assign Pillar');
      assignBtn.type = 'button';
      assignBtn.addEventListener('click', () => postStudio({ action: 'bulk_action', item_keys: keys, op: 'assign_pillar', pillar_slug: assignSel.value }, 'Assigned pursuit pillar.'));
      const csvBtn = el('button', 'cr520-btn', 'Export CSV');
      csvBtn.type = 'button';
      csvBtn.addEventListener('click', () => {
        const chosen = sourceList.filter((x) => state.checkedKeys.has(x.item_key));
        downloadCsv(`cso-careers-${mode}.csv`, ['Key', 'Title EN', 'Title OR', 'Qualification', 'Pillar', 'Status', 'SEO %'], chosen.map((x) => [x.item_key, x.title_en, x.title_or, x.qual_level || x.career_format, x.pillar_slug, x.status, x.seoScore]));
      });
      bulk.append(assignSel, assignBtn, csvBtn);
      left.appendChild(bulk);
    }

    // List Pane
    const list = el('div', 'cr520-list');
    if (state.statusFilter === 'trash') {
      const trashed = (d.trashedItems || []).filter((x) => (isPathway ? x.item_kind === 'pathway' : x.item_kind === 'insight'));
      if (!trashed.length) {
        list.appendChild(el('div', 'cr520-empty', 'Trash Bin is empty for this tab.'));
      } else {
        const trashHead = el('div', 'cr520-group');
        trashHead.appendChild(el('span', 'cr520-row__meta', `${trashed.length} item(s) in Trash Bin.`));
        const emptyBtn = el('button', 'cr520-btn cr520-btn--danger', `Empty Trash (${d.kpis.trashCount})`);
        emptyBtn.type = 'button';
        emptyBtn.addEventListener('click', () => {
          if (window.confirm(`Permanently delete all ${d.kpis.trashCount} trashed career item(s)?`)) {
            postStudio({ action: 'empty_trash' });
          }
        });
        trashHead.appendChild(emptyBtn);
        list.appendChild(trashHead);

        trashed.forEach((it) => {
          const row = el('div', 'cr520-row');
          row.appendChild(el('div', 'cr520-row__title', it.title_en));
          const acts = el('div', 'cr520-group');
          const resBtn = el('button', 'cr520-btn cr520-btn--primary', 'Restore to Draft');
          resBtn.type = 'button';
          resBtn.addEventListener('click', () => postStudio({ action: 'restore_item', item_key: it.item_key }, 'Restored item to Draft.'));
          const delBtn = el('button', 'cr520-btn cr520-btn--danger', 'Delete Permanently');
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => {
            if (window.confirm(`Permanently delete "${it.title_en}"?`)) postStudio({ action: 'delete_permanent', item_key: it.item_key }, 'Deleted permanently.');
          });
          acts.append(resBtn, delBtn);
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
    } else {
      const nowIso = new Date().toISOString();
      const filtered = sourceList.filter((it) => {
        if (isPathway && state.qualFilter !== 'all' && String(it.qual_level || '').toLowerCase() !== state.qualFilter) return false;
        if (isPathway && state.streamFilter !== 'all' && !((it.stream_tags || []).includes(state.streamFilter) || String(it.stream_key || '').toLowerCase() === state.streamFilter)) return false;
        if (!isPathway && state.formatFilter !== 'all' && String(it.career_format || 'guide') !== state.formatFilter) return false;
        if (state.pillarFilter !== 'all' && String(it.pillar_slug || '').toLowerCase() !== state.pillarFilter) return false;
        if (state.statusFilter === 'live' && !(it.status === 'published' && Number(it.is_enabled) === 1)) return false;
        if (state.statusFilter === 'draft' && it.status === 'published') return false;
        if (state.statusFilter === 'scheduled' && !(it.publish_at && it.publish_at > nowIso)) return false;
        if (state.statusFilter === 'missing_or' && String(it.title_or || '').trim()) return false;
        if (state.search && !`${it.title_en} ${it.title_or} ${it.stream_label_en || ''} ${it.admission_portal || ''} ${it.skills_tags || ''}`.toLowerCase().includes(state.search)) return false;
        return true;
      });

      if (!filtered.length) {
        list.appendChild(el('div', 'cr520-empty', isPathway ? 'No qualification pathways match this filter.' : 'No career insights match this filter. Click "+ New Career Insight" to author one.'));
      } else {
        filtered.forEach((it) => {
          const row = el('div', `cr520-row${state.selectedKey === it.item_key ? ' is-selected' : ''}`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = state.checkedKeys.has(it.item_key);
          chk.addEventListener('change', () => {
            if (chk.checked) state.checkedKeys.add(it.item_key);
            else state.checkedKeys.delete(it.item_key);
            render();
          });

          const main = el('div', 'cr520-row__main');
          main.appendChild(el('div', 'cr520-row__title', `${it.is_pinned ? '📌 ' : ''}${it.title_en}`));
          if (it.title_or) main.appendChild(el('div', 'cr520-row__or', it.title_or));
          const meta = el('div', 'cr520-row__meta');
          if (isPathway) {
            meta.appendChild(el('span', 'cr520-pill', QUAL_LABEL[it.qual_level] || it.qual_level));
            meta.appendChild(el('span', 'cr520-pill', it.stream_label_en || it.stream_key || 'Any Stream'));
          } else {
            meta.appendChild(el('span', 'cr520-pill', it.career_format === 'update' ? '📈 Update & Trend' : '📖 Lifelong Guide'));
          }
          meta.appendChild(el('span', 'cr520-pill', PILLAR_LABEL[it.pillar_slug] || it.pillar_slug));
          if (it.ncrf_level) meta.appendChild(el('span', 'cr520-pill', `NCrF ${it.ncrf_level}`));
          meta.appendChild(el('span', `cr520-pill ${it.enOrParity ? 'cr520-pill--ok' : 'cr520-pill--warn'}`, it.enOrParity ? 'EN+ଓଡ଼ିଆ' : 'EN only'));
          meta.appendChild(el('span', `cr520-pill ${it.seoScore >= 70 ? 'cr520-pill--ok' : 'cr520-pill--warn'}`, `SEO ${it.seoScore}%`));
          meta.appendChild(el('span', 'cr520-pill', `${it.views || 0}v · ${it.clicks || 0}c`));
          if (state.linkResults[it.item_key]) {
            const lr = state.linkResults[it.item_key];
            const okLink = lr.ok === true || (lr.status >= 200 && lr.status < 400);
            const ms = lr.latencyMs || lr.ms || 1;
            const lBadge = el(
              'span',
              `cr520-pill ${okLink ? 'cr520-pill--ok' : 'cr520-pill--err'}`,
              okLink ? `✓ ${lr.status} · ${ms}ms` : `✕ Broken (${lr.status || 'ERR'})`
            );
            if (lr.url) lBadge.title = lr.url;
            meta.appendChild(lBadge);
          }
          main.appendChild(meta);

          const acts = el('div', 'cr520-group');
          const isLive = it.status === 'published' && Number(it.is_enabled) === 1;
          const onOff = el('button', `cr520-btn${isLive ? ' cr520-btn--primary' : ''}`, isLive ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', item_key: it.item_key }, 'Toggled live visibility.'));
          const pin = el('button', 'cr520-btn', it.is_pinned ? 'Unpin' : 'Pin');
          pin.type = 'button';
          pin.addEventListener('click', () => postStudio({ action: 'toggle_pin', item_key: it.item_key }, 'Toggled pin status.'));
          const ed = el('button', 'cr520-btn', 'Edit');
          ed.type = 'button';
          ed.addEventListener('click', () => guardDirty(() => { state.selectedKey = it.item_key; loadStudio(); }));
          const bc = el('button', 'cr520-btn', 'Broadcast');
          bc.type = 'button';
          bc.addEventListener('click', () => copyBroadcast(it));
          const dup = el('button', 'cr520-btn', 'Duplicate');
          dup.type = 'button';
          dup.addEventListener('click', () => postStudio({ action: 'duplicate_item', item_key: it.item_key }, 'Duplicated as draft.'));
          const tr = el('button', 'cr520-btn cr520-btn--danger', 'Trash');
          tr.type = 'button';
          tr.addEventListener('click', () => postStudio({ action: 'trash_item', item_key: it.item_key }, 'Moved to Trash.'));
          acts.append(onOff, pin, ed, bc, dup, tr);

          row.append(chk, main, acts);
          list.appendChild(row);
        });
      }
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Composer + Rich Mobile/Dark Live Preview
    const right = el('div', 'cr520-card cr520-sticky');
    const blankItem = isPathway
      ? {
          item_key: '', id: '', item_kind: 'pathway', qual_level: '12th', stream_key: 'science', stream_label_en: '+2 Science', stream_label_or: '+୨ ବିଜ୍ଞାନ',
          stream_tags: ['science'], pathway_bucket: 'direct-roles', pillar_slug: 'discovery', title_en: '', title_or: '', summary_en: '', summary_or: '',
          next_steps_en_list: [], next_steps_or_list: [], skills_tags: '', job_qual_filter: '12th', ncrf_level: '', duration_text: '', salary_range: '',
          orsp_level: '', admission_portal: '', official_url: '', brochure_pdf_url: '', top_odisha_institutes: '', progression_ids: [], cross_links: {},
          sort_order: 10, status: 'published', is_pinned: 0, publish_at: '', expire_at: '', seoScore: 0
        }
      : {
          item_key: '', id: '', item_kind: 'insight', slug: '', career_format: 'guide', pillar_slug: 'discovery', life_stage: 'explorer',
          qualification_tier: '', stream_tags: [], title_en: '', title_or: '', summary_en: '', summary_or: '', body_en: '', body_or: '',
          read_time_min: 5, next_steps_en_list: [], next_steps_or_list: [], ncrf_level: '', duration_text: '', salary_range: '', orsp_level: '',
          admission_portal: '', official_url: '', brochure_pdf_url: '', top_odisha_institutes: '', progression_ids: [], cross_links: {},
          status: 'published', is_pinned: 0, publish_at: '', expire_at: '', seoScore: 0
        };
    const foundActive = sourceList.find((x) => x.item_key === state.selectedKey);
    const active = foundActive || (state.pdfDraft ? { ...blankItem, ...state.pdfDraft } : blankItem);

    const pHead = el('div', 'cr520-group');
    pHead.appendChild(el('strong', '', active.item_key ? (isPathway ? 'Edit Qualification Pathway' : 'Edit Career Insight') : (state.pdfDraft ? 'New Draft from Brochure PDF' : (isPathway ? 'New Qualification Pathway' : 'New Career Insight'))));
    pHead.appendChild(el('span', `cr520-pill ${(active.seoScore || 0) >= 70 ? 'cr520-pill--ok' : 'cr520-pill--warn'}`, `Article/ItemList SEO ${active.seoScore || 0}%`));
    const vBtn = el('button', `cr520-btn${state.previewViewport === 'mobile' ? ' is-active' : ''}`, state.previewViewport === 'mobile' ? '📱 Mobile (390px)' : '🖥 Desktop');
    vBtn.type = 'button';
    vBtn.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });
    const lBtn = el('button', `cr520-btn${state.previewLang === 'or' ? ' is-active' : ''}`, state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    lBtn.type = 'button';
    lBtn.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const tBtn = el('button', `cr520-btn${state.previewTheme === 'dark' ? ' is-active' : ''}`, state.previewTheme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode');
    tBtn.type = 'button';
    tBtn.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    const enrichItemBtn = el('button', 'cr520-btn cr520-btn--ok cr520-btn--sm', '✦ Enrich Empty Fields');
    enrichItemBtn.type = 'button';
    pHead.append(vBtn, lBtn, tBtn, enrichItemBtn);
    right.appendChild(pHead);

    // Rich Live /careers/ Card Preview
    const prev = el('div', `cr520-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    const prevTags = el('div', 'cr520-row__meta');
    const prevTitle = el('div', 'cr520-row__title');
    const prevSum = el('div', 'cr520-row__or');
    const prevMeta2 = el('div', 'cr520-row__meta');
    const prevStepsWrap = el('div', 'cr520-prev-steps');
    const prevBridgesWrap = el('div', 'cr520-prev-bridges');
    prev.append(prevTags, prevTitle, prevSum, prevMeta2, prevStepsWrap, prevBridgesWrap);
    right.appendChild(prev);

    const form = el('form', 'cr520-form');
    form.setAttribute('data-cso-native-actions', '1');

    const fTitleEn = makeField('Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fSumEn = makeField('Summary (EN)', 'textarea', active.summary_en, null, true);
    const fSumOr = makeField('Summary (ଓଡ଼ିଆ)', 'textarea', active.summary_or, null, true);
    const fPillar = makeField('6 Pursuit & Growth Pillar', 'select', active.pillar_slug || 'discovery', PILLARS);
    const fQual = makeField('Qualification Tier', 'select', active.qual_level || active.qualification_tier || '12th', isPathway ? QUAL_TIERS : [['', 'All Qualifications'], ...QUAL_TIERS]);
    const fBucketOrFmt = isPathway
      ? makeField('Pathway Group', 'select', active.pathway_bucket || 'direct-roles', BUCKETS)
      : makeField('Explore Format', 'select', active.career_format || 'guide', [['guide', '📖 Lifelong Guides & Essays'], ['update', '📈 Career Updates & Trends']]);
    const fStatus = makeField('Lifecycle Status', 'select', active.status || 'published', [['published', 'Published (Live)'], ['draft', 'Draft']]);
    const fStreamEn = isPathway ? makeField('Stream Label (EN)', 'text', active.stream_label_en || 'Any Stream') : makeField('URL Slug', 'text', active.slug || '');
    const fStreamOr = isPathway ? makeField('Stream Label (ଓଡ଼ିଆ)', 'text', active.stream_label_or || '') : makeField('Life Stage', 'select', active.life_stage || 'explorer', [['explorer', 'Explorer'], ['builder', 'Builder'], ['transitioning', 'Transitioning'], ['lifelong', 'Lifelong Learner']]);

    // Stream Checkboxes
    const selectedStreams = new Set(Array.isArray(active.stream_tags) && active.stream_tags.length ? active.stream_tags : [active.stream_key || 'any']);
    const streamWrap = el('div', 'cr520-field cr520-field--full');
    streamWrap.appendChild(el('label', '', 'Streams Applicable'));
    const streamBox = el('div', 'cr520-chips-check');
    STREAMS.forEach(([sk, sl]) => {
      const lbl = el('label', 'cr520-chip-check');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedStreams.has(sk);
      cb.addEventListener('change', () => {
        if (cb.checked) selectedStreams.add(sk);
        else selectedStreams.delete(sk);
        state.dirty = true;
        syncPreview();
      });
      lbl.append(cb, document.createTextNode(sl));
      streamBox.appendChild(lbl);
    });
    streamWrap.appendChild(streamBox);

    const fBodyEn = !isPathway ? makeField('Full Article Body (EN)', 'textarea', active.body_en || '', null, true) : null;
    const fBodyOr = !isPathway ? makeField('Full Article Body (ଓଡ଼ିଆ)', 'textarea', active.body_or || '', null, true) : null;
    const fNcrf = makeField('NCrF Credit Level (1–8)', 'select', active.ncrf_level || '', NCRF_LEVELS);
    const fDur = makeField('Duration (e.g. 3 Years / 6 Months)', 'text', active.duration_text || '');
    const fSalary = makeField('Pay / Salary Range', 'text', active.salary_range || '');
    const orspOpts = [['', 'None / Non-Govt / Custom'], ...ORSP_2017_LEVELS];
    const matchedOrspKey = ORSP_2017_LEVELS.find(([k, lbl]) => k === active.orsp_level || lbl === active.orsp_level)?.[0] || '';
    const fOrsp = makeField('ORSP 7th Pay Level (1–17)', 'select', matchedOrspKey, orspOpts);
    fOrsp.inp.addEventListener('change', () => {
      const hit = ORSP_2017_LEVELS.find(([k]) => k === fOrsp.inp.value);
      if (hit) {
        fSalary.inp.value = hit[1];
        state.dirty = true;
        syncPreview();
      }
    });
    const fPortalName = makeField('Odisha / National Admission Portal', 'select', active.admission_portal || '', ADMISSION_PORTALS, true);
    const fInst = makeField('Top Odisha Institutes / Colleges', 'text', active.top_odisha_institutes || '', null, true);
    const fSkills = makeField('Skills & Tags (comma-separated)', 'text', active.skills_tags || '', null, true);
    const fOfficialUrl = makeField('Official Portal URL (.gov.in / SAMS / OJEE / WSC)', 'text', active.official_url || '', null, true);

    // Direct R2 Brochure PDF Upload
    const fPdfWrap = el('div', 'cr520-field cr520-field--full');
    fPdfWrap.appendChild(el('label', '', 'Official Brochure / Prospectus PDF URL (Cloudflare R2)'));
    const pdfRow = el('div', 'cr520-pdf-row');
    const pdfInp = el('input', 'cr520-input');
    pdfInp.type = 'text';
    pdfInp.placeholder = 'https://... or upload PDF brochure to R2 (/files/...)';
    pdfInp.value = active.brochure_pdf_url || '';
    const pdfFileInp = el('input', 'cr520-file-hidden');
    pdfFileInp.type = 'file';
    pdfFileInp.accept = 'application/pdf,.pdf';
    const pdfBtn = el('button', 'cr520-btn cr520-btn--primary', '⬆ Upload PDF Brochure to R2');
    pdfBtn.type = 'button';
    const pdfOpen = el('a', 'cr520-btn', 'Open PDF ↗');
    pdfOpen.target = '_blank';
    pdfOpen.rel = 'noopener noreferrer';
    const pdfStatus = el('div', 'cr520-pdf-status');

    function syncPdfOpen() {
      const u = pdfInp.value.trim();
      if (u) { pdfOpen.href = u; pdfOpen.classList.remove('is-hidden'); }
      else { pdfOpen.removeAttribute('href'); pdfOpen.classList.add('is-hidden'); }
    }
    syncPdfOpen();
    pdfInp.addEventListener('input', () => { state.dirty = true; syncPdfOpen(); });
    pdfBtn.addEventListener('click', () => pdfFileInp.click());
    pdfFileInp.addEventListener('change', async () => {
      const file = pdfFileInp.files && pdfFileInp.files[0];
      pdfFileInp.value = '';
      if (!file) return;
      pdfBtn.disabled = true;
      pdfBtn.textContent = 'Uploading…';
      pdfStatus.className = 'cr520-pdf-status cr520-pill';
      pdfStatus.textContent = `Uploading "${file.name}" to R2…`;
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'Study PDFs');
        const res = await fetch('/api/admin/files', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-CSO-CSRF': '1' },
          body: fd
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok || !out.item) throw new Error((out && out.error) || `HTTP ${res.status}`);
        const cleanUrl = out.item.clean_url || (out.item.file_key ? `/files/${out.item.file_key}` : '');
        pdfInp.value = cleanUrl;
        state.dirty = true;
        syncPdfOpen();
        pdfStatus.className = 'cr520-pdf-status cr520-pill cr520-pill--ok';
        pdfStatus.textContent = `Uploaded to R2: ${cleanUrl}`;
      } catch (err) {
        pdfStatus.className = 'cr520-pdf-status cr520-pill cr520-pill--err';
        pdfStatus.textContent = err && err.message ? err.message : 'PDF upload failed.';
      } finally {
        pdfBtn.disabled = false;
        pdfBtn.textContent = '⬆ Upload PDF Brochure to R2';
      }
    });
    pdfRow.append(pdfInp, pdfFileInp, pdfBtn, pdfOpen);
    fPdfWrap.append(pdfRow, pdfStatus);

    // Visual Bilingual Next Steps Builder (Next steps · ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ)
    const maxSteps = Math.max((active.next_steps_en_list || []).length, (active.next_steps_or_list || []).length);
    const stepPairs = [];
    for (let i = 0; i < maxSteps; i++) {
      stepPairs.push({ en: (active.next_steps_en_list || [])[i] || '', or: (active.next_steps_or_list || [])[i] || '' });
    }
    const stepsBox = el('div', 'cr520-field--full cr520-box');
    const stepsHead = el('div', 'cr520-box__head');
    stepsHead.appendChild(el('span', 'cr520-subhead', 'Next Steps — Odisha 2026 Checklist Builder (EN · ଓଡ଼ିଆ)'));
    const stepsBtns = el('div', 'cr520-group');
    const genStepsBtn = el('button', 'cr520-btn cr520-btn--ok', '✦ Generate Odisha 2026 Next Steps');
    genStepsBtn.type = 'button';
    const addStepBtn = el('button', 'cr520-btn cr520-btn--primary', '+ Add Step');
    addStepBtn.type = 'button';
    stepsBtns.append(genStepsBtn, addStepBtn);
    stepsHead.appendChild(stepsBtns);
    const stepsRowsHost = el('div', 'cr520-list');
    stepsBox.append(stepsHead, stepsRowsHost);

    function renderStepPairs() {
      stepsRowsHost.replaceChildren();
      if (!stepPairs.length) {
        stepsRowsHost.appendChild(el('div', 'cr520-empty', 'No checklist steps yet. Click "+ Add Step" to add bilingual Next steps · ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ.'));
        syncPreview();
        return;
      }
      stepPairs.forEach((pair, idx) => {
        const r = el('div', 'cr520-step-row');
        const eIn = el('input', 'cr520-input');
        eIn.type = 'text';
        eIn.placeholder = `Step ${idx + 1} (English)`;
        eIn.value = pair.en;
        eIn.addEventListener('input', () => { pair.en = eIn.value; state.dirty = true; syncPreview(); });
        const oIn = el('input', 'cr520-input');
        oIn.type = 'text';
        oIn.placeholder = `ପଦକ୍ଷେପ ${idx + 1} (ଓଡ଼ିଆ)`;
        oIn.value = pair.or;
        oIn.addEventListener('input', () => { pair.or = oIn.value; state.dirty = true; syncPreview(); });
        const ctrl = el('div', 'cr520-group');
        const up = el('button', 'cr520-btn', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', () => { const tmp = stepPairs[idx - 1]; stepPairs[idx - 1] = stepPairs[idx]; stepPairs[idx] = tmp; state.dirty = true; renderStepPairs(); });
        const dn = el('button', 'cr520-btn', '↓'); dn.type = 'button'; dn.disabled = idx === stepPairs.length - 1;
        dn.addEventListener('click', () => { const tmp = stepPairs[idx + 1]; stepPairs[idx + 1] = stepPairs[idx]; stepPairs[idx] = tmp; state.dirty = true; renderStepPairs(); });
        const rm = el('button', 'cr520-btn cr520-btn--danger', '×'); rm.type = 'button';
        rm.addEventListener('click', () => { stepPairs.splice(idx, 1); state.dirty = true; renderStepPairs(); });
        ctrl.append(up, dn, rm);
        r.append(eIn, oIn, ctrl);
        stepsRowsHost.appendChild(r);
      });
      syncPreview();
    }
    addStepBtn.addEventListener('click', () => { stepPairs.push({ en: '', or: '' }); state.dirty = true; renderStepPairs(); });

    // Progression Bridges + Cross-Links + Scheduling
    const selectedProg = new Set(Array.isArray(active.progression_ids) ? active.progression_ids.map(String) : []);
    const progWrap = el('div', 'cr520-field cr520-field--full');
    progWrap.appendChild(el('label', '', 'Next Progression Bridges (NCrF Follow-up Pathways)'));
    const progChips = el('div', 'cr520-chips-check');
    (d.pathways || []).filter((p) => p.item_key !== active.item_key).slice(0, 12).forEach((p) => {
      const lbl = el('label', 'cr520-chip-check');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedProg.has(String(p.item_key));
      cb.addEventListener('change', () => {
        if (cb.checked) selectedProg.add(String(p.item_key));
        else selectedProg.delete(String(p.item_key));
        state.dirty = true;
      });
      lbl.append(cb, document.createTextNode(`${p.title_en.slice(0, 32)} (${p.qual_level})`));
      progChips.appendChild(lbl);
    });
    progWrap.appendChild(progChips);

    const cl = active.cross_links || {};
    const makeBridgeField = (lbl, val, presetKey, full) => {
      const fld = makeField(lbl, 'text', val, null, full);
      const dlId = `cso-career-bridge-${presetKey}`;
      const dl = document.createElement('datalist');
      dl.id = dlId;
      (BRIDGE_ROUTE_PRESETS[presetKey] || []).forEach((route) => {
        const opt = document.createElement('option');
        opt.value = route;
        dl.appendChild(opt);
      });
      fld.inp.setAttribute('list', dlId);
      fld.f.appendChild(dl);
      return fld;
    };
    const fCrossJobs = makeBridgeField('Cross-Link: Jobs URL / Filter', cl.jobs || (active.job_qual_filter ? `/jobs/?qualification=${active.job_qual_filter}` : '/jobs/'), 'jobs');
    const fCrossExams = makeBridgeField('Cross-Link: Exam Updates URL', cl.exams || '/exam-updates/', 'exams');
    const fCrossSchemes = makeBridgeField('Cross-Link: Scholarships / Schemes URL', cl.schemes || '/schemes/scholarship-finder/', 'schemes');
    const fCrossUtils = makeBridgeField('Cross-Link: Utility Tool URL', cl.utilities || '/utilities/age-calculator', 'utilities');
    const fCrossStudy = makeBridgeField('Cross-Link: Study Library Prep Hub URL', cl.study || '/study-library/', 'study', true);
    const fPubAt = makeField('Schedule Publish At (Optional)', 'datetime-local', active.publish_at || '');
    const fExpAt = makeField('Auto-Expire At (Optional)', 'datetime-local', active.expire_at || '');

    function syncPreview() {
      prevTags.replaceChildren();
      const qualTxt = fQual.inp.value ? (QUAL_LABEL[fQual.inp.value] || fQual.inp.value) : 'All Qualifications';
      prevTags.appendChild(el('span', 'cr520-pill', qualTxt));
      prevTags.appendChild(el('span', 'cr520-pill', PILLAR_LABEL[fPillar.inp.value] || fPillar.inp.value));
      if (fNcrf.inp.value) prevTags.appendChild(el('span', 'cr520-pill', `NCrF ${fNcrf.inp.value}`));
      if (fOrsp.inp.value) prevTags.appendChild(el('span', 'cr520-pill cr520-pill--ok', `ORSP ${fOrsp.inp.value}`));
      if (fPortalName.inp.value) prevTags.appendChild(el('span', 'cr520-pill', fPortalName.inp.value.split(' (')[0]));

      const isOr = state.previewLang === 'or';
      prevTitle.textContent = (isOr && fTitleOr.inp.value.trim()) ? fTitleOr.inp.value.trim() : (fTitleEn.inp.value.trim() || 'Untitled Career Pathway');
      prevSum.textContent = (isOr && fSumOr.inp.value.trim()) ? fSumOr.inp.value.trim() : (fSumEn.inp.value.trim() || 'Add bilingual summary to preview live card.');

      prevMeta2.replaceChildren();
      if (fSalary.inp.value.trim()) prevMeta2.appendChild(el('span', 'cr520-pill cr520-pill--ok', `💰 ${fSalary.inp.value.trim()}`));
      if (fDur.inp.value.trim()) prevMeta2.appendChild(el('span', 'cr520-pill', `⏱ ${fDur.inp.value.trim()}`));
      Array.from(selectedStreams).slice(0, 3).forEach((stKey) => {
        const stLbl = (STREAMS.find(([k]) => k === stKey) || [stKey, stKey])[1];
        prevMeta2.appendChild(el('span', 'cr520-pill', stLbl));
      });

      prevStepsWrap.replaceChildren();
      const nonEmpty = stepPairs.filter((p) => p.en.trim() || p.or.trim());
      if (!nonEmpty.length) {
        prevStepsWrap.classList.add('is-hidden');
      } else {
        prevStepsWrap.classList.remove('is-hidden');
        prevStepsWrap.appendChild(el('div', 'cr520-prev-steps__h', `Next steps · ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ (${nonEmpty.length} steps)`));
        const ul = document.createElement('ul');
        nonEmpty.slice(0, 4).forEach((p) => {
          ul.appendChild(el('li', '', isOr ? (p.or.trim() || p.en.trim()) : (p.en.trim() || p.or.trim())));
        });
        prevStepsWrap.appendChild(ul);
      }

      prevBridgesWrap.replaceChildren(
        el('span', 'cr520-pill', '💼 Live Jobs'),
        el('span', 'cr520-pill', '📅 Exam Dates'),
        el('span', 'cr520-pill', '🎓 Scholarships'),
        el('span', 'cr520-pill', '🧮 Tools'),
        el('span', 'cr520-pill cr520-pill--ok', '📚 Study Library')
      );
    }

    [fTitleEn.inp, fTitleOr.inp, fSumEn.inp, fSumOr.inp, fPillar.inp, fQual.inp, fBucketOrFmt.inp, fNcrf.inp, fDur.inp, fSalary.inp, fOrsp.inp, fPortalName.inp].forEach((inp) => {
      inp.addEventListener('input', syncPreview);
      inp.addEventListener('change', syncPreview);
    });
    renderStepPairs();

    form.append(fTitleEn.f, fTitleOr.f, fSumEn.f, fSumOr.f, fPillar.f, fQual.f, fBucketOrFmt.f, fStatus.f, fStreamEn.f, fStreamOr.f, streamWrap);
    if (fBodyEn && fBodyOr) form.append(fBodyEn.f, fBodyOr.f);
    form.append(fNcrf.f, fDur.f, fSalary.f, fOrsp.f, fPortalName.f, fInst.f, fSkills.f, fOfficialUrl.f, fPdfWrap, stepsBox, progWrap, fCrossJobs.f, fCrossExams.f, fCrossSchemes.f, fCrossUtils.f, fCrossStudy.f, fPubAt.f, fExpAt.f);

    const buildPayload = (overrideStatus) => ({
      action: isPathway ? 'save_pathway' : 'save_insight',
      item_key: active.item_key || undefined,
      id: active.id || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      summary_en: fSumEn.inp.value.trim(),
      summary_or: fSumOr.inp.value.trim(),
      body_en: fBodyEn ? fBodyEn.inp.value : undefined,
      body_or: fBodyOr ? fBodyOr.inp.value : undefined,
      pillar_slug: fPillar.inp.value,
      qual_level: fQual.inp.value,
      qualification_tier: fQual.inp.value,
      pathway_bucket: isPathway ? fBucketOrFmt.inp.value : undefined,
      career_format: !isPathway ? fBucketOrFmt.inp.value : undefined,
      stream_label_en: isPathway ? fStreamEn.inp.value.trim() : undefined,
      stream_label_or: isPathway ? fStreamOr.inp.value.trim() : undefined,
      slug: !isPathway ? fStreamEn.inp.value.trim() : undefined,
      life_stage: !isPathway ? fStreamOr.inp.value : undefined,
      stream_tags: Array.from(selectedStreams),
      stream_key: Array.from(selectedStreams)[0] || 'any',
      ncrf_level: fNcrf.inp.value,
      duration_text: fDur.inp.value.trim(),
      salary_range: fSalary.inp.value.trim(),
      orsp_level: fOrsp.inp.value.trim(),
      admission_portal: fPortalName.inp.value,
      top_odisha_institutes: fInst.inp.value.trim(),
      skills_tags: fSkills.inp.value.trim(),
      official_url: fOfficialUrl.inp.value.trim(),
      brochure_pdf_url: pdfInp.value.trim(),
      next_steps_en_list: stepPairs.map((p) => p.en.trim()).filter(Boolean),
      next_steps_or_list: stepPairs.map((p) => p.or.trim()).filter(Boolean),
      progression_ids: Array.from(selectedProg),
      cross_links: {
        jobs: fCrossJobs.inp.value.trim(),
        exams: fCrossExams.inp.value.trim(),
        schemes: fCrossSchemes.inp.value.trim(),
        utilities: fCrossUtils.inp.value.trim(),
        study: fCrossStudy.inp.value.trim()
      },
      publish_at: fPubAt.inp.value,
      expire_at: fExpAt.inp.value,
      status: overrideStatus || fStatus.inp.value,
      is_pinned: active.is_pinned ? 1 : 0
    });

    genStepsBtn.addEventListener('click', async () => {
      if (!fTitleEn.inp.value.trim()) {
        state.toastKind = 'err';
        state.toast = 'Enter Title (EN) first to generate Odisha 2026 Next Steps.';
        render();
        return;
      }
      genStepsBtn.disabled = true;
      genStepsBtn.textContent = 'Generating…';
      try {
        const r = await fetch('/api/admin/careers-studio', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
          body: JSON.stringify({ action: 'generate_next_steps', item: buildPayload(fStatus.inp.value) })
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.ok || !Array.isArray(res.steps)) throw new Error((res && res.error) || `HTTP ${r.status}`);
        stepPairs.length = 0;
        res.steps.forEach((s) => stepPairs.push({ en: s.en || '', or: s.or || '' }));
        state.dirty = true;
        renderStepPairs();
      } catch (err) {
        window.alert(`Generate Next Steps failed: ${(err && err.message) || 'Unknown error'}`);
      } finally {
        genStepsBtn.disabled = false;
        genStepsBtn.textContent = '✦ Generate Odisha 2026 Next Steps';
      }
    });

    enrichItemBtn.addEventListener('click', async () => {
      if (!fTitleEn.inp.value.trim()) return;
      enrichItemBtn.disabled = true;
      enrichItemBtn.textContent = 'Enriching…';
      try {
        const r = await fetch('/api/admin/careers-studio', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
          body: JSON.stringify({ action: 'enrich_career', item: buildPayload(fStatus.inp.value) })
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || !res.ok || !res.filled) throw new Error((res && res.error) || `HTTP ${r.status}`);
        const fl = res.filled;
        if (fl.qualification_tier) fQual.inp.value = fl.qualification_tier;
        if (fl.pillar_slug) fPillar.inp.value = fl.pillar_slug;
        if (fl.ncrf_level && !fNcrf.inp.value) fNcrf.inp.value = fl.ncrf_level;
        if (fl.duration_text && !fDur.inp.value.trim()) fDur.inp.value = fl.duration_text;
        if (fl.orsp_level && !fOrsp.inp.value) fOrsp.inp.value = fl.orsp_level;
        if (fl.salary_range && !fSalary.inp.value.trim()) fSalary.inp.value = fl.salary_range;
        if (fl.admission_portal && !fPortalName.inp.value) fPortalName.inp.value = fl.admission_portal;
        if (fl.top_odisha_institutes && !fInst.inp.value.trim()) fInst.inp.value = fl.top_odisha_institutes;
        if (fl.skills_tags && !fSkills.inp.value.trim()) fSkills.inp.value = fl.skills_tags;
        if (fl.official_url && !fOfficialUrl.inp.value.trim()) fOfficialUrl.inp.value = fl.official_url;
        if (Array.isArray(fl.next_steps_en_list) && fl.next_steps_en_list.length && !stepPairs.length) {
          fl.next_steps_en_list.forEach((enTxt, i) => {
            stepPairs.push({ en: enTxt, or: (fl.next_steps_or_list && fl.next_steps_or_list[i]) || '' });
          });
          renderStepPairs();
        }
        state.dirty = true;
        syncPreview();
      } catch (err) {
        window.alert(`Enrichment failed: ${(err && err.message) || 'Unknown error'}`);
      } finally {
        enrichItemBtn.disabled = false;
        enrichItemBtn.textContent = '✦ Enrich Empty Fields';
      }
    });

    const acts = el('div', 'cr520-actions cr520-field--full');
    const savePub = el('button', 'cr520-btn cr520-btn--primary', 'Save & Sync Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'cr520-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload('draft'), 'Saved as draft.'));
    acts.append(savePub, saveDraft);
    const liveHref = isPathway
      ? `https://csodisha.com/careers/by-qualification/?qual=${encodeURIComponent(fQual.inp.value || '12th')}`
      : (active.slug ? `https://csodisha.com/careers/${encodeURIComponent(active.slug)}` : 'https://csodisha.com/careers/');
    const viewLive = el('a', 'cr520-btn', 'View Live ↗');
    viewLive.href = liveHref;
    viewLive.target = '_blank';
    viewLive.rel = 'noopener noreferrer';
    acts.appendChild(viewLive);
    form.appendChild(acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload('published'), 'Synced live to /careers/.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._cr520Form = form;

    // 5-Version Revision Rollback
    const revs = (d.revisions || []).filter((r) => String(r.item_key) === String(active.item_key)).slice(0, 5);
    if (revs.length) {
      const revBox = el('div', 'cr520-revisions');
      revBox.appendChild(el('strong', 'cr520-subhead', '5-Version Revision Rollback'));
      const revRow = el('div', 'cr520-group');
      const revSel = el('select', 'cr520-input cr520-revisions__sel');
      revs.forEach((rv) => {
        const o = document.createElement('option');
        o.value = rv.id;
        o.textContent = `${rv.label} · ${String(rv.created_at || '').slice(0, 16)}`;
        revSel.appendChild(o);
      });
      const rbBtn = el('button', 'cr520-btn', 'Rollback Selected');
      rbBtn.type = 'button';
      rbBtn.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: revSel.value }, 'Rolled back revision.'));
      revRow.append(revSel, rbBtn);
      revBox.appendChild(revRow);
      right.appendChild(revBox);
    }

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalControlsTab(wrap, d) {
    const cfg = JSON.parse(JSON.stringify(d.portalConfig || {}));
    const card = el('section', 'cr520-card');
    card.appendChild(el('h2', '', '6 Pursuit & Growth Pillars, 4 Explore Formats & Portal Controls'));

    const form = el('form', 'cr520-form');
    form.setAttribute('data-cso-native-actions', '1');

    const fDefTab = makeField('Default /careers/ Landing View', 'select', cfg.default_explorer_tab || 'by-qualification', [
      ['by-qualification', 'Career by Qualification — What Can I Be?'],
      ['all', 'All Career Insights'],
      ['update', 'Career Updates & Trends'],
      ['guide', 'Lifelong Guides & Essays']
    ]);
    const fQualChips = makeField('Qualification Filter Chips', 'select', String(cfg.show_qualification_chips !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const fStreamChips = makeField('Stream Sub-Filter Chips', 'select', String(cfg.show_stream_chips !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const fFeatRail = makeField('Pinned / Featured Pathways Rail', 'select', String(cfg.show_featured_rail !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const fJobsLink = makeField('Live Jobs Cross-Links', 'select', String(cfg.show_jobs_crosslinks !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const fSchLink = makeField('Scholarships & Utilities Cross-Links', 'select', String(cfg.show_scholarships_crosslinks !== false), [['true', 'Enabled'], ['false', 'Hidden']]);

    // 6 Pursuit Pillars Manager
    const pilBox = el('div', 'cr520-field--full cr520-box');
    pilBox.appendChild(el('span', 'cr520-subhead', '6 Pursuit & Growth Pillars (Toggle, Rename EN/ଓଡ଼ିଆ & Reorder)'));
    const pillarsArr = Array.isArray(cfg.pursuit_pillars) ? cfg.pursuit_pillars : [];
    const pilHost = el('div', 'cr520-list');
    function drawPillars() {
      pilHost.replaceChildren();
      pillarsArr.forEach((p, idx) => {
        const r = el('div', 'cr520-step-row');
        const enIn = el('input', 'cr520-input'); enIn.value = p.label_en || '';
        enIn.addEventListener('input', () => { p.label_en = enIn.value; });
        const orIn = el('input', 'cr520-input'); orIn.value = p.label_or || '';
        orIn.addEventListener('input', () => { p.label_or = orIn.value; });
        const ctrl = el('div', 'cr520-group');
        const enBtn = el('button', `cr520-btn${p.enabled !== false ? ' cr520-btn--primary' : ''}`, p.enabled !== false ? 'ON' : 'OFF');
        enBtn.type = 'button';
        enBtn.addEventListener('click', () => { p.enabled = p.enabled === false; drawPillars(); });
        const up = el('button', 'cr520-btn', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', () => { const t = pillarsArr[idx - 1]; pillarsArr[idx - 1] = pillarsArr[idx]; pillarsArr[idx] = t; pillarsArr.forEach((x, i) => { x.sort_order = i + 1; }); drawPillars(); });
        const dn = el('button', 'cr520-btn', '↓'); dn.type = 'button'; dn.disabled = idx === pillarsArr.length - 1;
        dn.addEventListener('click', () => { const t = pillarsArr[idx + 1]; pillarsArr[idx + 1] = pillarsArr[idx]; pillarsArr[idx] = t; pillarsArr.forEach((x, i) => { x.sort_order = i + 1; }); drawPillars(); });
        ctrl.append(enBtn, up, dn);
        r.append(enIn, orIn, ctrl);
        pilHost.appendChild(r);
      });
    }
    drawPillars();
    pilBox.appendChild(pilHost);

    // 4 Explore & Formats Manager
    const fmtBox = el('div', 'cr520-field--full cr520-box');
    fmtBox.appendChild(el('span', 'cr520-subhead', '4 Explore & Formats Navigation Views'));
    const fmtsArr = Array.isArray(cfg.explore_formats) ? cfg.explore_formats : [];
    const fmtHost = el('div', 'cr520-list');
    function drawFmts() {
      fmtHost.replaceChildren();
      fmtsArr.forEach((fm) => {
        const r = el('div', 'cr520-step-row');
        const enIn = el('input', 'cr520-input'); enIn.value = fm.label_en || '';
        enIn.addEventListener('input', () => { fm.label_en = enIn.value; });
        const orIn = el('input', 'cr520-input'); orIn.value = fm.label_or || '';
        orIn.addEventListener('input', () => { fm.label_or = orIn.value; });
        const enBtn = el('button', `cr520-btn${fm.enabled !== false ? ' cr520-btn--primary' : ''}`, fm.enabled !== false ? 'Visible' : 'Hidden');
        enBtn.type = 'button';
        enBtn.addEventListener('click', () => { fm.enabled = fm.enabled === false; drawFmts(); });
        r.append(enIn, orIn, enBtn);
        fmtHost.appendChild(r);
      });
    }
    drawFmts();
    fmtBox.appendChild(fmtHost);

    const acts = el('div', 'cr520-actions cr520-field--full');
    const saveBtn = el('button', 'cr520-btn cr520-btn--primary', 'Save & Sync Portal Controls');
    saveBtn.type = 'submit';
    const expBtn = el('button', 'cr520-btn', 'Export Config JSON');
    expBtn.type = 'button';
    expBtn.addEventListener('click', () => postStudio({ action: 'export_config' }));
    const impInp = el('input', 'cr520-file-hidden');
    impInp.type = 'file';
    impInp.accept = 'application/json';
    const impBtn = el('button', 'cr520-btn', 'Import Config JSON');
    impBtn.type = 'button';
    impBtn.addEventListener('click', () => impInp.click());
    impInp.addEventListener('change', async () => {
      const f = impInp.files && impInp.files[0];
      impInp.value = '';
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        postStudio({ action: 'import_config', config: parsed }, 'Imported portal configuration.');
      } catch {
        state.toastKind = 'err';
        state.toast = 'Invalid JSON configuration file.';
        render();
      }
    });
    acts.append(saveBtn, expBtn, impInp, impBtn);

    form.append(fDefTab.f, fQualChips.f, fStreamChips.f, fFeatRail.f, fJobsLink.f, fSchLink.f, pilBox, fmtBox, acts);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_portal_config',
        config: {
          ...cfg,
          default_explorer_tab: fDefTab.inp.value,
          show_qualification_chips: fQualChips.inp.value === 'true',
          show_stream_chips: fStreamChips.inp.value === 'true',
          show_featured_rail: fFeatRail.inp.value === 'true',
          show_jobs_crosslinks: fJobsLink.inp.value === 'true',
          show_scholarships_crosslinks: fSchLink.inp.value === 'true',
          show_utilities_crosslinks: fSchLink.inp.value === 'true',
          pursuit_pillars: pillarsArr,
          explore_formats: fmtsArr
        }
      }, 'Portal controls synced live to /careers/.');
    });
    card.appendChild(form);
    wrap.appendChild(card);
  }

  function renderSeoTab(wrap, d) {
    const card = el('section', 'cr520-card');
    card.appendChild(el('h2', '', '2026 Schema Readiness (Article + BreadcrumbList + ItemList), Link Health & Indexing'));
    const all = [...(d.pathways || []), ...(d.insights || [])];
    const avgSeo = all.length ? Math.round(all.reduce((s, x) => s + (x.seoScore || 0), 0) / all.length) : 0;
    card.appendChild(el('p', 'cr520-row__meta', `Average Active 2026 JSON-LD Readiness: ${avgSeo}% across ${all.length} career pathways & insights (retired Course / Occupation / FAQPage schemas excluded).`));

    const g = el('div', 'cr520-group');
    [['Sitemap XML', '/sitemap.xml'], ['RSS Feed', '/feed.xml'], ['Live Careers API', '/api/public/careers-live']].forEach(([lbl, href]) => {
      const a = el('a', 'cr520-btn', `${lbl} ↗`);
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      g.appendChild(a);
    });
    const verBtn = el('button', 'cr520-btn', 'Run Link Audit (SAMS / OJEE / WSC / R2)');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const pingBtn = el('button', 'cr520-btn cr520-btn--primary', 'Ping IndexNow for Active Careers URLs');
    pingBtn.type = 'button';
    pingBtn.addEventListener('click', () => postStudio({ action: 'ping_indexing' }));
    g.append(verBtn, pingBtn);
    card.appendChild(g);

    const tbl = el('table', 'cr520-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Item', 'Kind', 'EN+ଓଡ଼ିଆ', 'SEO %', 'Official / Brochure Link', 'HTTP Status'].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    tbl.appendChild(thead);
    const tbody = document.createElement('tbody');
    all.slice(0, 40).forEach((it) => {
      const tr = document.createElement('tr');
      const lr = state.linkResults[it.item_key];
      tr.append(
        el('td', '', it.title_en),
        el('td', '', it.item_kind === 'pathway' ? 'Pathway' : 'Insight'),
        el('td', '', it.enOrParity ? 'Complete' : 'Missing ଓଡ଼ିଆ'),
        el('td', '', `${it.seoScore}%`),
        el('td', '', it.official_url || it.brochure_pdf_url || '—'),
        el('td', '', lr ? `HTTP ${lr.status} (${lr.ms}ms)` : 'Not checked')
      );
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    card.appendChild(tbl);
    wrap.appendChild(card);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'cr520-wrap');
    wrap.setAttribute('data-cso-active-view', 'careers-v547');
    const d = state.data;

    // Sticky Top Action Bar
    const bar = el('section', 'cr520-bar');
    const barL = el('div', 'cr520-group');
    const addPath = el('button', 'cr520-btn cr520-btn--primary', '+ Add Pathway');
    addPath.type = 'button';
    addPath.addEventListener('click', () => guardDirty(() => { state.tab = 'pathways'; state.selectedKey = '__new_path__'; state.pdfDraft = null; render(); }));
    const addIns = el('button', 'cr520-btn', '+ New Career Insight');
    addIns.type = 'button';
    addIns.addEventListener('click', () => guardDirty(() => { state.tab = 'insights'; state.selectedKey = '__new_insight__'; state.pdfDraft = null; render(); }));
    const batchEnrichBtn = el('button', 'cr520-btn cr520-btn--ok', state.batchEnriching ? '✦ Enriching…' : '✦ Auto-Enrich Empty Fields');
    batchEnrichBtn.type = 'button';
    batchEnrichBtn.disabled = state.batchEnriching;
    batchEnrichBtn.addEventListener('click', () => {
      if (window.confirm('Run $0 AI Batch Enrichment to fill empty NCrF, ORSP, Institutes, Portals & Odisha 2026 Next Steps across all Career Insights & Pathways (never overwriting custom text)?')) {
        state.batchEnriching = true;
        render();
        postStudio({ action: 'batch_enrich_careers' });
      }
    });
    const brochureInp = el('input', 'cr520-file-hidden');
    brochureInp.type = 'file';
    brochureInp.accept = 'application/pdf,.pdf';
    brochureInp.addEventListener('change', () => {
      const f = brochureInp.files && brochureInp.files[0];
      brochureInp.value = '';
      if (f) uploadBrochurePdfToPost(f);
    });
    const brochureBtn = el('button', 'cr520-btn cr520-btn--info', state.pdfUploading ? '📄 Extracting Brochure…' : '📄 Upload Brochure PDF-to-Post');
    brochureBtn.type = 'button';
    brochureBtn.disabled = state.pdfUploading;
    brochureBtn.addEventListener('click', () => brochureInp.click());
    const verBtn = el('button', 'cr520-btn', 'Verify Official & PDF Links');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const prevDraft = el('a', 'cr520-btn', 'Preview Draft Portal ↗');
    prevDraft.href = 'https://csodisha.com/careers/by-qualification/?preview=draft';
    prevDraft.target = '_blank'; prevDraft.rel = 'noopener noreferrer';
    const liveUrl = el('a', 'cr520-btn', 'Open Live Careers ↗');
    liveUrl.href = 'https://csodisha.com/careers/';
    liveUrl.target = '_blank'; liveUrl.rel = 'noopener noreferrer';
    barL.append(addPath, addIns, batchEnrichBtn, brochureInp, brochureBtn, verBtn, prevDraft, liveUrl);

    const barR = el('div', 'cr520-group');
    if (d && d.syncedAt) {
      const syncPill = el('span', 'cr520-pill', formatIstSync(d.syncedAt));
      syncPill.title = `Raw UTC: ${d.syncedAt}`;
      barR.appendChild(syncPill);
    }
    const refBtn = el('button', 'cr520-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', () => guardDirty(loadStudio));
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `cr520-pill ${state.toastKind === 'err' ? 'cr520-pill--err' : 'cr520-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'cr520-empty', state.error || 'Loading Careers Studio from D1...');
      if (state.error) {
        const retry = el('button', 'cr520-btn cr520-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    // 6-Card Clickable Real KPI Strip
    const kpis = el('section', 'cr520-kpis');
    [
      ['Qualification Pathways', d.kpis.totalPathways, () => { state.tab = 'pathways'; state.statusFilter = 'all'; }],
      ['Career Insights', d.kpis.totalInsights, () => { state.tab = 'insights'; state.statusFilter = 'all'; }],
      ['Published Live', d.kpis.publishedLive, () => { state.statusFilter = 'live'; }],
      ['Draft / Scheduled', d.kpis.draftScheduled, () => { state.statusFilter = 'draft'; }],
      ['Missing ଓଡ଼ିଆ', d.kpis.missingOdia, () => { state.statusFilter = 'missing_or'; }],
      ['Engagement (Views/Clicks)', d.kpis.totalEngagement, () => { state.tab = 'seo'; }]
    ].forEach(([lbl, val, fn]) => {
      const k = el('button', 'cr520-kpi');
      k.type = 'button';
      k.append(el('div', 'cr520-kpi__lbl', lbl), el('div', 'cr520-kpi__val', String(val)));
      k.addEventListener('click', () => guardDirty(() => { fn(); render(); }));
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // 4-Tab Navigation with Live Count Badges
    const tabs = el('div', 'cr520-tabs');
    [
      ['pathways', `Qualification Pathways (${d.kpis.totalPathways})`],
      ['insights', `Career Insights & Guides (${d.kpis.totalInsights})`],
      ['portal', '6 Pursuit Pillars & Portal Controls'],
      ['seo', 'SEO, Link Health & Indexing']
    ].forEach(([k, lbl]) => {
      const b = el('button', `cr520-btn${state.tab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => guardDirty(() => {
        state.tab = k;
        state.checkedKeys.clear();
        if (k === 'pathways' && d.pathways.length) state.selectedKey = d.pathways[0].item_key;
        else if (k === 'insights' && d.insights.length) state.selectedKey = d.insights[0].item_key;
        render();
      }));
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'pathways') renderMasterDetailTab(wrap, d, 'pathways');
    else if (state.tab === 'insights') renderMasterDetailTab(wrap, d, 'insights');
    else if (state.tab === 'portal') renderPortalControlsTab(wrap, d);
    else renderSeoTab(wrap, d);

    root.replaceChildren(wrap);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      if (state.mountEl && state.mountEl._cr520Form && document.body.contains(state.mountEl._cr520Form)) {
        e.preventDefault();
        state.mountEl._cr520Form.requestSubmit();
      }
    }
  });

  window.CSOCareersStudioV520 = {
    render(container, _headerActions, extraId) {
      state.mountEl = container;
      if (extraId === 'new') {
        state.tab = 'pathways';
        state.tabInitialized = true;
        state.selectedKey = '__new_path__';
      }
      loadStudio();
    }
  };
})();

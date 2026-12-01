/**
 * CSOdisha Studio — Module 9: Utilities & Atlas Studio (utilities-v550)
 * 5-Tab 24-Utility, Visual Formula Rules Editor & Live Sandbox, Batch $0 AI Enrichment,
 * Mobile (390px) / Dark Mode Preview, IST Sync, Trash Bin & 30-District Atlas Command Center.
 * Strict CSP: DOM APIs only, zero innerHTML/outerHTML/insertAdjacentHTML, zero .style.*
 * Every mutation sends `'X-CSO-CSRF': '1'` + `credentials: 'same-origin'`.
 * Every native <form> carries `data-cso-native-actions="1"`.
 */
(function (win, doc) {
  'use strict';

  const API = '/api/admin/utilities-studio';

  function formatIstSync(isoStr) {
    if (!isoStr) return '';
    try {
      const dt = new Date(isoStr);
      if (Number.isNaN(dt.getTime())) return String(isoStr).slice(11, 19);
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(dt) + ' IST';
    } catch {
      return String(isoStr).slice(11, 19) + ' UTC';
    }
  }

  function makeLinkBadge(lr) {
    if (!lr) return null;
    const isOk = Boolean(lr.ok);
    const ms = lr.latencyMs ?? lr.ms ?? 0;
    const label = isOk
      ? `✓ ${lr.status || 200} · ${ms}ms`
      : (lr.status ? `✕ Broken (HTTP ${lr.status})` : '✕ Broken');
    const pill = el('span', 'ut525-pill ' + (isOk ? 'ut525-pill--ok' : 'ut525-pill--err'), label);
    if (lr.url) pill.title = lr.url;
    return pill;
  }

  const FLYOUT_META = [
    { key: 'all', icon: '🛠️', label: 'All' },
    { key: 'geography_pin', icon: '🗺️', label: 'Geography, Blocks & PIN' },
    { key: 'photo_pdf_resume', icon: '🖼️', label: 'Photo, PDF & Resume Studio' },
    { key: 'calculators', icon: '🧮', label: 'Age, Marks, CGPA & Pay' },
    { key: 'portals_dbt', icon: '🏛️', label: 'Portals & DBT Helper' },
    { key: 'holiday_calendar', icon: '📅', label: 'Holiday & Exam Calendar' },
    { key: 'helplines_checklists', icon: '☎️', label: 'Helplines & Checklists' }
  ];

  const KIND_LABELS = {
    client_tool: 'On-Device Tool',
    data_directory: 'D1 Directory',
    guide_checklist: 'Guide & Checklist',
    calendar: 'Direct Calendar Link'
  };

  const PORTAL_CATS = [
    ['all', 'All Categories'],
    ['citizen-services', 'e-District & Citizen'],
    ['certificates', 'Certificates & DigiLocker'],
    ['land-revenue', 'Land & Revenue'],
    ['education', 'Scholarships & Education'],
    ['welfare-dbt', 'Welfare & DBT'],
    ['recruitment', 'Recruitment Portals'],
    ['transport', 'Transport & RTO'],
    ['helplines', 'Emergency & Citizen Helplines']
  ];

  const GUIDE_TOOLS = [
    ['edistrict-certificate-helper', '📜 e-District Certificate Guide'],
    ['dbt-ifsc-lookup', '🏦 DBT, NPCI & e-KYC Lookup'],
    ['apaar-abc-id-helper', '🆔 APAAR / ABC ID & DigiLocker Guide'],
    ['otr-document-checklist', '✅ OPSC / OSSC / OSSSC OTR Checklist']
  ];

  const CROSS_HUBS = [
    ['jobs', 'Jobs'],
    ['exams', 'Exam Updates'],
    ['schemes', 'Schemes & Benefits'],
    ['study', 'Study Library'],
    ['homepage', 'Homepage']
  ];

  function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function clear(node) {
    if (node) node.replaceChildren();
  }

  function showToast(msg, tone) {
    const prev = doc.querySelector('.ut525-toast');
    if (prev) prev.remove();
    const t = el('div', 'ut525-toast' + (tone === 'ok' ? ' ut525-toast--ok' : tone === 'err' ? ' ut525-toast--err' : ''), msg);
    t.setAttribute('role', 'status');
    doc.body.appendChild(t);
    setTimeout(() => { if (t.parentNode) t.remove(); }, 4200);
  }

  async function apiGet(qs) {
    const res = await fetch(API + (qs ? '?' + qs : ''), { credentials: 'same-origin' });
    const d = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || !d.ok) throw new Error(d.error || `HTTP ${res.status}`);
    return d;
  }

  async function apiPost(payload) {
    const res = await fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    });
    const d = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || !d.ok) throw new Error(d.error || `HTTP ${res.status}`);
    return d;
  }

  function formatUtc(iso) {
    if (!iso) return '—';
    try { return new Date(iso).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }
    catch { return String(iso).slice(0, 16); }
  }

  function flyoutLabel(key) {
    const f = FLYOUT_META.find((x) => x.key === key);
    return f ? `${f.icon} ${f.label}` : key;
  }

  function blankUtility() {
    return {
      tool_slug: '',
      route_path: '/utilities/',
      flyout_group: 'calculators',
      tool_kind: 'client_tool',
      is_direct_link: 0,
      title_en: '',
      title_or: '',
      summary_en: '',
      summary_or: '',
      badge_label: '100% On-Device',
      privacy_note: 'Runs locally in your browser · Zero file upload',
      cross_hubs: [],
      sort_order: 250,
      is_pinned: 0,
      is_featured: 0,
      is_enabled: 1
    };
  }

  function blankPortal() {
    return {
      id: 0,
      category: 'citizen-services',
      title_en: '',
      title_or: '',
      official_url: 'https://',
      helpline: '',
      summary_en: '',
      summary_or: '',
      is_featured: 0,
      sort_order: 20
    };
  }

  function blankCalendar() {
    return {
      id: 0,
      holiday_date: '2026-12-25',
      holiday_type: 'gazetted',
      title_en: '',
      title_or: '',
      notes_en: 'Odisha State Govt Notification'
    };
  }

  function render(rootEl, headerActions, initialMode) {
    clear(rootEl);
    if (headerActions) clear(headerActions);

    const state = {
      tab: 'utilities', // utilities | districts | portals | guides | calendar
      flyoutFilter: 'all',
      kindFilter: 'all', // all | client_tool | data
      statusFilter: 'all', // all | live | featured | draft | trash
      searchQ: '',
      selectedSlugs: new Set(),
      bulkFlyout: 'calculators',
      activeSlug: '',
      draftUtil: blankUtility(),
      dirty: false,
      revisions: [],
      previewViewport: 'desktop',
      previewLang: 'en',
      previewTheme: 'light',
      // Tab 2: Districts
      divFilter: 'All',
      distSearch: '',
      activeDistSlug: '',
      draftDist: null,
      distRevisions: [],
      // Tab 3: Portals
      portalCat: 'all',
      portalSearch: '',
      editingPortal: blankPortal(),
      // Tab 4: Guides
      activeGuideTool: 'edistrict-certificate-helper',
      editingGuide: null,
      // Tab 5: Calendar
      calTypeFilter: 'all',
      editingCal: blankCalendar(),
      // Link health cache
      linkHealth: {},
      data: {
        syncedAt: '',
        kpis: { allUtilities24: 24, clientTools: 15, districts30: 30, totalBlocks: 314, verifiedPortalsHelplines: 0, calendarEvents: 0, missingOdia: 0 },
        utilities: [],
        trashedItems: [],
        districts: [],
        portals: [],
        guidesChecklists: [],
        calendarEvents: [],
        portalConfig: null
      }
    };

    const wrap = el('div', 'ut525-wrap');
    rootEl.appendChild(wrap);

    function confirmUnsaved() {
      if (!state.dirty) return true;
      return win.confirm('You have unsaved changes in the inspector. Discard them?');
    }

    function selectUtility(u) {
      if (!confirmUnsaved()) return;
      if (!u) {
        state.activeSlug = '';
        state.draftUtil = blankUtility();
        state.dirty = false;
        state.revisions = [];
        paint();
        return;
      }
      state.activeSlug = u.tool_slug;
      state.draftUtil = {
        ...blankUtility(),
        ...u,
        cross_hubs: Array.isArray(u.cross_hubs) ? u.cross_hubs.slice() : []
      };
      state.dirty = false;
      state.revisions = [];
      paint();
      apiGet(`entityKind=utility&entityKey=${encodeURIComponent(u.tool_slug)}`)
        .then((d) => {
          if (state.activeSlug === u.tool_slug) {
            state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
            paint();
          }
        }).catch(() => {});
    }

    function selectDistrict(dist) {
      if (!dist) return;
      state.activeDistSlug = dist.slug;
      state.draftDist = {
        ...dist,
        blocks_csv: Array.isArray(dist.blocks) ? dist.blocks.join(', ') : ''
      };
      state.distRevisions = [];
      paint();
      apiGet(`entityKind=district&entityKey=${encodeURIComponent(dist.slug)}`)
        .then((d) => {
          if (state.activeDistSlug === dist.slug) {
            state.distRevisions = Array.isArray(d.revisions) ? d.revisions : [];
            paint();
          }
        }).catch(() => {});
    }

    async function loadStudio(preserveSlug) {
      try {
        const qs = preserveSlug ? `entityKind=utility&entityKey=${encodeURIComponent(preserveSlug)}` : '';
        const d = await apiGet(qs);
        state.data = d;
        if (win.CSOStudio && typeof win.CSOStudio.setUtilitiesCount === 'function') {
          win.CSOStudio.setUtilitiesCount(Number((d.kpis && d.kpis.allUtilities24) || 24));
        }
        if (initialMode === 'new' && !state._handledNew) {
          state._handledNew = true;
          state.activeSlug = '';
          state.draftUtil = blankUtility();
          state.dirty = false;
        } else if (preserveSlug) {
          const hit = (d.utilities || []).find((x) => x.tool_slug === preserveSlug);
          if (hit && !state.dirty) {
            state.activeSlug = hit.tool_slug;
            state.draftUtil = { ...blankUtility(), ...hit, cross_hubs: Array.isArray(hit.cross_hubs) ? hit.cross_hubs.slice() : [] };
            state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
          }
        } else if (!state.activeSlug && Array.isArray(d.utilities) && d.utilities.length) {
          state.activeSlug = d.utilities[0].tool_slug;
          state.draftUtil = { ...blankUtility(), ...d.utilities[0], cross_hubs: Array.isArray(d.utilities[0].cross_hubs) ? d.utilities[0].cross_hubs.slice() : [] };
        }
        if (!state.activeDistSlug && Array.isArray(d.districts) && d.districts.length) {
          state.activeDistSlug = d.districts[0].slug;
          state.draftDist = { ...d.districts[0], blocks_csv: (d.districts[0].blocks || []).join(', ') };
        } else if (state.activeDistSlug) {
          const dHit = (d.districts || []).find((x) => x.slug === state.activeDistSlug);
          if (dHit) state.draftDist = { ...dHit, blocks_csv: (dHit.blocks || []).join(', ') };
        }
        if (!state.editingGuide && Array.isArray(d.guidesChecklists) && d.guidesChecklists.length) {
          const g0 = d.guidesChecklists.find((g) => g.tool_slug === state.activeGuideTool) || d.guidesChecklists[0];
          state.editingGuide = { ...g0, steps: Array.isArray(g0.steps) ? g0.steps.map((s) => ({ en: s.en || '', or: s.or || '' })) : [{ en: '', or: '' }] };
        }
        paint();
      } catch (err) {
        showToast('Failed to load Utilities & Atlas Studio: ' + err.message, 'err');
      }
    }

    async function saveCurrentUtility(overrideEnabled) {
      const u = state.draftUtil;
      if (!String(u.title_en || '').trim()) { showToast('Enter an English title first.', 'err'); return; }
      if (overrideEnabled === 0 || overrideEnabled === 1) u.is_enabled = overrideEnabled;
      try {
        const res = await apiPost({ action: 'save_utility', utility: u });
        state.dirty = false;
        showToast(`Saved "${u.title_en}" & synced live to /utilities/.`, 'ok');
        await loadStudio(res.tool_slug);
      } catch (err) { showToast(err.message, 'err'); }
    }

    async function runVerifyLinks(scope) {
      showToast(scope === 'districts' ? 'Verifying 30 Odisha District *.nic.in portals…' : 'Verifying 24 utility routes, official .gov.in portals & district links…');
      try {
        const out = await apiPost({ action: 'verify_links', scope: scope || 'all' });
        state.linkHealth = { ...state.linkHealth, ...(out.results || {}) };
        showToast(`Verified ${out.checked} routes & links (${out.okCount ?? 0} OK · ${out.brokenCount ?? 0} Broken).`, 'ok');
        paint();
      } catch (err) { showToast('Verification failed: ' + err.message, 'err'); }
    }

    async function runBatchEnrichUtilities(btn, singleSlug) {
      if (btn) { btn.disabled = true; btn.textContent = singleSlug ? '⏳ Enriching…' : '⏳ Enriching All 24 Tools…'; }
      try {
        const out = await apiPost(singleSlug ? { action: 'enrich_utility', tool_slug: singleSlug } : { action: 'batch_enrich_utilities' });
        showToast(`✦ Enriched ${out.enrichedCount || 0} of ${out.totalScanned || 0} tools via ${out.provider || '$0 AI'} & synced live.`, 'ok');
        await loadStudio(state.activeSlug);
      } catch (err) {
        showToast('Enrichment failed: ' + err.message, 'err');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = singleSlug ? '✦ AI Enrich Tool' : '✦ Auto-Enrich All 24 Tools'; }
      }
    }

    function exportCsv(rows) {
      const cols = ['tool_slug', 'route_path', 'flyout_group', 'tool_kind', 'title_en', 'title_or', 'badge_label', 'status', 'seoScore'];
      const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a'); a.href = url; a.download = `csodisha-utilities-${new Date().toISOString().slice(0, 10)}.csv`;
      doc.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      showToast(`Exported ${rows.length} utilities to CSV.`, 'ok');
    }

    function onKeyDown(ev) {
      if (!rootEl.isConnected) { win.removeEventListener('keydown', onKeyDown); return; }
      if ((ev.ctrlKey || ev.metaKey) && String(ev.key || '').toLowerCase() === 's') {
        if (state.tab === 'utilities') { ev.preventDefault(); saveCurrentUtility(); }
      }
    }
    win.addEventListener('keydown', onKeyDown);

    function drawTopBar() {
      const bar = el('div', 'ut525-bar');
      const left = el('div', 'ut525-group');

      const bAddUtil = el('button', 'ut525-btn ut525-btn--primary', '+ Add Utility / Module');
      bAddUtil.type = 'button';
      bAddUtil.addEventListener('click', () => { state.tab = 'utilities'; selectUtility(null); });

      const bAddPortal = el('button', 'ut525-btn', '+ Add Portal / Helpline');
      bAddPortal.type = 'button';
      bAddPortal.addEventListener('click', () => { state.tab = 'portals'; state.editingPortal = blankPortal(); paint(); });

      const bAddCal = el('button', 'ut525-btn', '+ Add Holiday / Exam Date');
      bAddCal.type = 'button';
      bAddCal.addEventListener('click', () => { state.tab = 'calendar'; state.editingCal = blankCalendar(); paint(); });

      const bEnrichAll = el('button', 'ut525-btn ut525-btn--ok', '✦ Auto-Enrich All 24 Tools');
      bEnrichAll.type = 'button';
      bEnrichAll.addEventListener('click', () => runBatchEnrichUtilities(bEnrichAll));

      const bVer = el('button', 'ut525-btn', '🔗 Verify Links & Routes');
      bVer.type = 'button';
      bVer.addEventListener('click', () => runVerifyLinks('all'));
      left.append(bAddUtil, bEnrichAll, bAddPortal, bAddCal, bVer);

      const right = el('div', 'ut525-group');
      const prevA = el('a', 'ut525-btn', '👁️ Preview Draft Portal ↗');
      prevA.href = '/utilities/?preview=draft'; prevA.target = '_blank'; prevA.rel = 'noopener noreferrer';
      const liveA = el('a', 'ut525-btn', 'Open Live Utilities ↗');
      liveA.href = '/utilities/'; liveA.target = '_blank'; liveA.rel = 'noopener noreferrer';
      const syncP = el('span', 'ut525-pill', 'Synced ' + formatIstSync(state.data.syncedAt));
      if (state.data.syncedAt) syncP.title = 'UTC: ' + state.data.syncedAt;
      const refB = el('button', 'ut525-btn', '↻ Refresh'); refB.type = 'button';
      refB.addEventListener('click', () => loadStudio(state.activeSlug));
      right.append(prevA, liveA, syncP, refB);
      bar.append(left, right);
      return bar;
    }

    function drawKpis() {
      const k = state.data.kpis || {};
      const strip = el('div', 'ut525-kpis');
      [
        { lbl: 'All Utilities (24)', val: k.allUtilities24 || 0, fn: () => { state.tab = 'utilities'; state.flyoutFilter = 'all'; state.statusFilter = 'all'; paint(); } },
        { lbl: 'Browser Tools & Calculators', val: k.clientTools || 0, fn: () => { state.tab = 'utilities'; state.kindFilter = 'client_tool'; paint(); } },
        { lbl: '30 Districts & 314 Blocks', val: `${k.districts30 || 30} · ${k.totalBlocks || 314}`, fn: () => { state.tab = 'districts'; paint(); } },
        { lbl: 'Verified Portals & Helplines', val: k.verifiedPortalsHelplines || 0, fn: () => { state.tab = 'portals'; paint(); } },
        { lbl: '2026–27 Calendar Events', val: k.calendarEvents || 0, fn: () => { state.tab = 'calendar'; paint(); } },
        { lbl: 'Missing ଓଡ଼ିଆ', val: k.missingOdia || 0, warn: (k.missingOdia || 0) > 0, fn: () => { state.tab = 'utilities'; state.flyoutFilter = 'all'; paint(); } }
      ].forEach((c) => {
        const b = el('button', 'ut525-kpi' + (c.warn ? ' ut525-kpi--warn' : ''));
        b.type = 'button';
        b.append(el('span', 'ut525-kpi__lbl', c.lbl), el('span', 'ut525-kpi__val', String(c.val)));
        b.addEventListener('click', c.fn);
        strip.appendChild(b);
      });
      return strip;
    }

    function drawTabs() {
      const k = state.data.kpis || {};
      const bar = el('div', 'ut525-tabs');
      bar.setAttribute('role', 'tablist');
      [
        ['utilities', `🛠️ All Utilities & Tools (${k.allUtilities24 || 0})`],
        ['districts', `🗺️ 30-District Odisha Atlas & 314 Blocks (${k.districts30 || 30})`],
        ['portals', `🏛️ Verified .gov.in Portals & Helplines (${k.verifiedPortalsHelplines || 0})`],
        ['guides', `📜 DBT, e-District, APAAR & OTR Guides (${(state.data.guidesChecklists || []).length})`],
        ['calendar', `📅 2026–27 Calendar & Menu Controls (${k.calendarEvents || 0})`]
      ].forEach(([key, label]) => {
        const b = el('button', 'ut525-btn' + (state.tab === key ? ' is-active' : ''), label);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', state.tab === key ? 'true' : 'false');
        b.addEventListener('click', () => { state.tab = key; paint(); });
        bar.appendChild(b);
      });
      return bar;
    }

    // ------------------------------------------------------------------------
    // TAB 1: ALL UTILITIES & TOOLS (24)
    // ------------------------------------------------------------------------
    function drawUtilityPreview() {
      const u = state.draftUtil;
      const box = el('div', 'ut525-preview-shell');
      const pBar = el('div', 'ut525-preview-bar');
      const g1 = el('div', 'ut525-group');
      [
        ['desktop', 'Desktop', 'previewViewport'], ['mobile', 'Mobile (390px)', 'previewViewport'],
        ['en', 'EN', 'previewLang'], ['or', 'ଓଡ଼ିଆ', 'previewLang'],
        ['light', 'Light Mode', 'previewTheme'], ['dark', 'Dark Mode', 'previewTheme']
      ].forEach(([val, lbl, prop]) => {
        const b = el('button', 'ut525-btn ut525-btn--sm' + (state[prop] === val ? ' is-active' : ''), lbl);
        b.type = 'button'; b.addEventListener('click', () => { state[prop] = val; paint(); });
        g1.appendChild(b);
      });
      pBar.appendChild(g1);

      const stage = el('div', 'ut525-preview-stage' + (state.previewViewport === 'mobile' ? ' is-mobile' : ''));
      const card = el('div', 'ut525-preview-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
      const pills = el('div', 'ut525-meta-pills');
      pills.appendChild(el('span', 'ut525-pill ut525-pill--info', flyoutLabel(u.flyout_group)));
      pills.appendChild(el('span', 'ut525-pill ut525-pill--ok', u.badge_label || '100% On-Device'));
      card.appendChild(pills);

      const isOr = state.previewLang === 'or';
      card.appendChild(el('h4', '', (isOr && u.title_or) ? u.title_or : (u.title_en || 'Untitled Utility')));
      card.appendChild(el('p', '', (isOr && u.summary_or) ? u.summary_or : (u.summary_en || 'Concise citizen utility summary will appear here.')));
      card.appendChild(el('span', 'ut525-muted', u.privacy_note || 'Runs locally in your browser · Zero file upload'));
      stage.appendChild(card);
      box.append(pBar, stage);
      return box;
    }

    function drawUtilityInspector() {
      const pane = el('section', 'ut525-card ut525-sticky');
      const u = state.draftUtil;
      const hd = el('div', 'ut525-head');
      hd.appendChild(el('h3', '', u.tool_slug ? `Edit Utility: ${u.tool_slug}` : '✨ Add New Utility / Module'));
      if (state.dirty) hd.appendChild(el('span', 'ut525-pill ut525-pill--warn', '● Unsaved Changes'));
      pane.appendChild(hd);
      pane.appendChild(drawUtilityPreview());

      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const grid = el('div', 'ut525-form-grid');

      function mkF(lbl, ctrl, full) {
        const w = el('div', 'ut525-field' + (full ? ' ut525-field--full' : ''));
        w.append(el('label', '', lbl), ctrl);
        return w;
      }
      function mkIn(key, ph, type) {
        const inp = el('input', 'ut525-input');
        inp.type = type || 'text'; inp.placeholder = ph || '';
        inp.value = u[key] != null ? String(u[key]) : '';
        inp.addEventListener('input', () => { u[key] = type === 'number' ? Number(inp.value || 0) : inp.value; state.dirty = true; });
        return inp;
      }
      function mkTa(key, ph) {
        const ta = el('textarea', 'ut525-textarea');
        ta.rows = 2; ta.placeholder = ph || ''; ta.value = u[key] || '';
        ta.addEventListener('input', () => { u[key] = ta.value; state.dirty = true; });
        return ta;
      }
      function mkSel(key, opts) {
        const s = el('select', 'ut525-select');
        opts.forEach(([v, l]) => s.appendChild(new Option(l, v)));
        s.value = u[key] || '';
        s.addEventListener('change', () => { u[key] = s.value; state.dirty = true; });
        return s;
      }

      const flyOpts = FLYOUT_META.filter((f) => f.key !== 'all').map((f) => [f.key, `${f.icon} ${f.label}`]);
      const kindOpts = Object.entries(KIND_LABELS);

      grid.append(
        mkF('Title (English) *', mkIn('title_en', 'e.g. Exam Photo & Signature Resizer'), true),
        mkF('Title (ଓଡ଼ିଆ — Bilingual)', mkIn('title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ'), true),
        mkF('Tool Slug', mkIn('tool_slug', 'photo-resizer')),
        mkF('Route Path', mkIn('route_path', '/utilities/photo-resizer')),
        mkF('Flyout Menu Group', mkSel('flyout_group', flyOpts)),
        mkF('Module Kind', mkSel('tool_kind', kindOpts)),
        mkF('Badge Label', mkIn('badge_label', '100% On-Device')),
        mkF('Sort Order', mkIn('sort_order', '100', 'number')),
        mkF('Privacy / Compliance Note', mkIn('privacy_note', 'Runs locally in your browser · Zero file upload'), true),
        mkF('Summary (English)', mkTa('summary_en', 'Concise description for /utilities/ hub & WebApplication JSON-LD…'), true),
        mkF('Summary (ଓଡ଼ିଆ)', mkTa('summary_or', 'ସଂକ୍ଷିପ୍ତ ଓଡ଼ିଆ ବିବରଣୀ…'), true)
      );

      // Cross-Hub Embed Checkboxes
      const chField = el('div', 'ut525-field ut525-field--full');
      chField.appendChild(el('label', '', 'Cross-Hub Widget Embeds'));
      const chGrp = el('div', 'ut525-group');
      CROSS_HUBS.forEach(([hk, hl]) => {
        const lbl = el('label', 'ut525-check-inline');
        const cb = el('input', ''); cb.type = 'checkbox';
        cb.checked = Array.isArray(u.cross_hubs) && u.cross_hubs.includes(hk);
        cb.addEventListener('change', () => {
          const set = new Set(Array.isArray(u.cross_hubs) ? u.cross_hubs : []);
          if (cb.checked) set.add(hk); else set.delete(hk);
          u.cross_hubs = Array.from(set);
          state.dirty = true;
        });
        lbl.append(cb, el('span', '', hl));
        chGrp.appendChild(lbl);
      });
      chField.appendChild(chGrp);
      grid.appendChild(chField);

      // v550: Structured Formula / Rules Config Editor + Live Test Calculator Sandbox
      if (!u.formula_config || typeof u.formula_config !== 'object') {
        try { u.formula_config = JSON.parse(u.formula_config_json || '{}') || {}; } catch { u.formula_config = {}; }
      }
      const formulaBox = el('div', 'ut525-formula-box');
      formulaBox.appendChild(el('strong', '', '⚙️ Formula / Rules Config (Visual Inputs ↔ Live JSON)'));
      const fGrid = el('div', 'ut525-form-grid');
      const jsonTa = el('textarea', 'ut525-textarea');
      jsonTa.rows = 3;
      jsonTa.value = JSON.stringify(u.formula_config || {}, null, 2);

      function syncFormulaToJson() {
        jsonTa.value = JSON.stringify(u.formula_config || {}, null, 2);
        u.formula_config_json = jsonTa.value;
        state.dirty = true;
        runSandbox();
      }

      function addFormulaNum(label, key, fallbackVal) {
        const inp = el('input', 'ut525-input');
        inp.type = 'number';
        inp.step = 'any';
        const cur = u.formula_config[key] != null ? u.formula_config[key] : fallbackVal;
        u.formula_config[key] = cur;
        inp.value = String(cur);
        inp.addEventListener('input', () => {
          u.formula_config[key] = parseFloat(inp.value) || 0;
          syncFormulaToJson();
        });
        fGrid.appendChild(mkF(label, inp));
      }

      function addFormulaText(label, key, fallbackVal, type) {
        const inp = el('input', 'ut525-input');
        inp.type = type || 'text';
        const cur = u.formula_config[key] != null ? u.formula_config[key] : fallbackVal;
        u.formula_config[key] = cur;
        inp.value = String(cur);
        inp.addEventListener('input', () => {
          u.formula_config[key] = inp.value;
          syncFormulaToJson();
        });
        fGrid.appendChild(mkF(label, inp));
      }

      const slugKey = String(u.tool_slug || '');
      if (slugKey === 'odisha-salary-calculator') {
        addFormulaNum('Default DA % (July 2026)', 'default_da_pct', 63);
        addFormulaNum('Prev DA % (Arrears Base)', 'prev_da_pct', 60);
        addFormulaNum('Arrears Months (July–Oct)', 'arrears_months', 4);
        addFormulaNum('City HRA Slab % (BBSR/CTC)', 'hra_city_pct', 16);
        addFormulaNum('NPS Employee %', 'nps_emp_pct', 10);
        addFormulaNum('Prof. Tax + GIS (₹)', 'prof_tax_inr', 200);
      } else if (slugKey === 'age-calculator') {
        addFormulaText('Default Age Cut-Off Date', 'default_cutoff_date', '2026-01-01', 'date');
        addFormulaNum('UR Max Age (Yrs)', 'ur_max_age', 38);
        addFormulaNum('Odisha SEBC Relax (+Yrs)', 'sebc_relax_yrs', 3);
        addFormulaNum('SC / ST / Women Relax (+Yrs)', 'sc_st_women_relax_yrs', 5);
        addFormulaNum('PwD Relax (+Yrs)', 'pwd_relax_yrs', 10);
      } else if (slugKey === 'odisha-land-converter') {
        addFormulaNum('Decimals per Acre', 'decimal_per_acre', 100);
        addFormulaNum('Guntha per Acre (Standard 40)', 'guntha_per_acre', 40);
        addFormulaNum('Mana per Acre (4)', 'mana_per_acre', 4);
        addFormulaNum('Sq. Ft per Decimal', 'sqft_per_decimal', 435.6);
      } else if (slugKey === 'electricity-solar-calculator') {
        addFormulaNum('PM Surya Ghar 1 kW Subsidy (₹)', 'subsidy_1kw_inr', 30000);
        addFormulaNum('PM Surya Ghar 2 kW Subsidy (₹)', 'subsidy_2kw_inr', 60000);
        addFormulaNum('PM Surya Ghar 3+ kW Subsidy (₹)', 'subsidy_3kw_inr', 78000);
        addFormulaNum('Monthly Units / kW', 'monthly_units_per_kw', 120);
      } else {
        addFormulaNum('Default DA % (Reference)', 'default_da_pct', 63);
        addFormulaText('Default Cutoff / Edition Date', 'default_cutoff_date', '2026-01-01', 'date');
      }

      jsonTa.addEventListener('input', () => {
        u.formula_config_json = jsonTa.value;
        try {
          const parsed = JSON.parse(jsonTa.value || '{}');
          if (parsed && typeof parsed === 'object') u.formula_config = parsed;
        } catch {}
        state.dirty = true;
        runSandbox();
      });
      formulaBox.append(fGrid, mkF('Formula / Rules Config (JSON)', jsonTa, true));
      grid.appendChild(formulaBox);

      // Live "Test Calculator Input -> Output" Sandbox
      const sbBox = el('div', 'ut525-sandbox-box');
      sbBox.appendChild(el('strong', '', '🧪 Test Calculator Sandbox (Input → Live Output)'));
      const sbRow = el('div', 'ut525-form-grid');
      const sbInp = el('input', 'ut525-input');
      sbInp.type = slugKey === 'age-calculator' ? 'date' : 'number';
      sbInp.value = slugKey === 'odisha-salary-calculator'
        ? '35400'
        : (slugKey === 'age-calculator'
            ? '1998-05-15'
            : (slugKey === 'odisha-land-converter' ? '10' : (slugKey === 'electricity-solar-calculator' ? '250' : '8.25')));
      const sbLbl = slugKey === 'odisha-salary-calculator'
        ? 'Test Basic Pay (₹)'
        : (slugKey === 'age-calculator'
            ? 'Test Candidate DOB'
            : (slugKey === 'odisha-land-converter' ? 'Test Land (Decimals)' : (slugKey === 'electricity-solar-calculator' ? 'Test Monthly Units (kWh)' : 'Test Input Value')));
      sbRow.appendChild(mkF(sbLbl, sbInp));
      const sbOut = el('div', 'ut525-sandbox-out', '');
      sbBox.append(sbRow, sbOut);
      grid.appendChild(sbBox);

      function runSandbox() {
        const fc = u.formula_config || {};
        if (slugKey === 'odisha-salary-calculator') {
          const b = Math.max(0, Number(sbInp.value) || 35400);
          const daP = Number(fc.default_da_pct ?? 63);
          const prevDa = Number(fc.prev_da_pct ?? 60);
          const mths = Number(fc.arrears_months ?? 4);
          const hraP = Number(fc.hra_city_pct ?? 16);
          const daA = Math.round(b * daP / 100);
          const hraA = Math.round(b * hraP / 100);
          const gross = b + daA + hraA;
          const nps = Math.round((b + daA) * (Number(fc.nps_emp_pct ?? 10) / 100));
          const net = gross - nps - Number(fc.prof_tax_inr ?? 200);
          const arr = Math.round(b * Math.max(0, daP - prevDa) / 100) * mths;
          sbOut.textContent = `Gross: ₹${gross.toLocaleString('en-IN')} · In-Hand Net: ₹${net.toLocaleString('en-IN')} · DA (${daP}%): ₹${daA.toLocaleString('en-IN')} · ${mths}-Month DA Arrears (${prevDa}%→${daP}%): ₹${arr.toLocaleString('en-IN')}`;
        } else if (slugKey === 'age-calculator') {
          const d1 = new Date((sbInp.value || '1998-05-15') + 'T00:00:00');
          const d2 = new Date((fc.default_cutoff_date || '2026-01-01') + 'T00:00:00');
          let y = d2.getFullYear() - d1.getFullYear();
          let m = d2.getMonth() - d1.getMonth();
          let dy = d2.getDate() - d1.getDate();
          if (dy < 0) { m -= 1; dy += 30; }
          if (m < 0) { y -= 1; m += 12; }
          sbOut.textContent = `Age on ${fc.default_cutoff_date || '2026-01-01'}: ${y}Y ${m}M ${dy}D · UR Max: ${fc.ur_max_age ?? 38}y · SEBC: ${(fc.ur_max_age ?? 38) + (fc.sebc_relax_yrs ?? 3)}y · SC/ST/Women: ${(fc.ur_max_age ?? 38) + (fc.sc_st_women_relax_yrs ?? 5)}y`;
        } else if (slugKey === 'odisha-land-converter') {
          const dec = Math.max(0, parseFloat(sbInp.value) || 0);
          const acre = dec / (Number(fc.decimal_per_acre) || 100);
          sbOut.textContent = `${dec} Decimal = ${acre.toFixed(4)} Acre · ${(acre * (Number(fc.guntha_per_acre) || 40)).toFixed(2)} Guntha · ${(acre * (Number(fc.mana_per_acre) || 4)).toFixed(3)} Mana · ${(dec * (Number(fc.sqft_per_decimal) || 435.6)).toFixed(1)} Sq. Ft`;
        } else if (slugKey === 'electricity-solar-calculator') {
          const units = Math.max(0, Number(sbInp.value) || 0);
          const bill = Math.round(units * 4.95 + 40);
          sbOut.textContent = `${units} Units ≈ ₹${bill.toLocaleString('en-IN')}/mo · PM Surya Ghar Subsidies: 1kW ₹${Number(fc.subsidy_1kw_inr || 30000).toLocaleString('en-IN')} / 2kW ₹${Number(fc.subsidy_2kw_inr || 60000).toLocaleString('en-IN')} / 3kW+ ₹${Number(fc.subsidy_3kw_inr || 78000).toLocaleString('en-IN')}`;
        } else {
          const v = parseFloat(sbInp.value) || 0;
          sbOut.textContent = `Sandbox Ready for ${u.title_en || slugKey}: Input=${v} · Active Config Keys=${Object.keys(fc).length}`;
        }
      }
      sbInp.addEventListener('input', runSandbox);
      runSandbox();

      // Sticky Composer Footer
      const foot = el('div', 'ut525-composer-foot');
      const fL = el('div', 'ut525-group');
      const saveB = el('button', 'ut525-btn ut525-btn--primary', '💾 Save Utility'); saveB.type = 'submit';
      const draftB = el('button', 'ut525-btn', '📝 Save as Draft'); draftB.type = 'button';
      draftB.addEventListener('click', () => saveCurrentUtility(0));
      fL.append(saveB, draftB);
      if (u.tool_slug) {
        const enrOne = el('button', 'ut525-btn ut525-btn--ok', '✦ AI Enrich Tool');
        enrOne.type = 'button';
        enrOne.addEventListener('click', () => runBatchEnrichUtilities(enrOne, u.tool_slug));
        fL.appendChild(enrOne);
      }

      const fR = el('div', 'ut525-group');
      if (u.route_path) {
        const liveA = el('a', 'ut525-btn ut525-btn--sm', 'Open Live ↗');
        liveA.href = u.route_path; liveA.target = '_blank'; liveA.rel = 'noopener noreferrer';
        fR.appendChild(liveA);
      }
      foot.append(fL, fR);
      form.append(grid, foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        saveB.disabled = true;
        await saveCurrentUtility(1);
        saveB.disabled = false;
      });
      pane.appendChild(form);

      // 5-Version Revision Rollback
      if (state.revisions.length) {
        const rvWrap = el('div', 'ut525-rev-list');
        rvWrap.appendChild(el('strong', 'ut525-muted', `🕒 Revision History (${state.revisions.length})`));
        state.revisions.forEach((rv) => {
          const r = el('div', 'ut525-rev-item');
          r.appendChild(el('span', '', `${rv.label} · ${formatUtc(rv.created_at)}`));
          const rb = el('button', 'ut525-btn ut525-btn--sm', '↺ Rollback'); rb.type = 'button';
          rb.addEventListener('click', async () => {
            if (!win.confirm(`Rollback "${u.title_en}" to ${formatUtc(rv.created_at)}?`)) return;
            try {
              await apiPost({ action: 'rollback_revision', revision_id: rv.id });
              state.dirty = false;
              showToast('Revision restored.', 'ok');
              await loadStudio(state.activeSlug);
            } catch (err) { showToast(err.message, 'err'); }
          });
          r.appendChild(rb);
          rvWrap.appendChild(r);
        });
        pane.appendChild(rvWrap);
      }
      return pane;
    }

    function drawTabUtilities() {
      const box = el('div', 'ut525-wrap');
      const allUtils = state.data.utilities || [];
      const isTrash = state.statusFilter === 'trash';
      const src = isTrash ? (state.data.trashedItems || []) : allUtils;

      const fCard = el('div', 'ut525-card ut525-filters');
      const pRow = el('div', 'ut525-pill-row');
      FLYOUT_META.forEach((fm) => {
        const cnt = fm.key === 'all' ? allUtils.length : allUtils.filter((u) => u.flyout_group === fm.key).length;
        const b = el('button', 'ut525-btn ut525-btn--sm' + (state.flyoutFilter === fm.key && !isTrash ? ' is-active' : ''), `${fm.icon} ${fm.label} (${cnt})`);
        b.type = 'button';
        b.addEventListener('click', () => { state.flyoutFilter = fm.key; if (state.statusFilter === 'trash') state.statusFilter = 'all'; state.selectedSlugs.clear(); paint(); });
        pRow.appendChild(b);
      });
      const trashCnt = (state.data.trashedItems || []).length;
      const trashPill = el('button', 'ut525-btn ut525-btn--sm' + (isTrash ? ' is-active' : (trashCnt > 0 ? ' ut525-btn--danger' : '')), `🗑️ Trash Bin (${trashCnt})`);
      trashPill.type = 'button';
      trashPill.addEventListener('click', () => { state.statusFilter = 'trash'; state.selectedSlugs.clear(); paint(); });
      pRow.appendChild(trashPill);

      const fg = el('div', 'ut525-filter-grid');
      const selKind = el('select', 'ut525-select');
      [['all', 'Type: All'], ['client_tool', 'On-Device Tool'], ['data', 'Directory / Guide / Calendar']].forEach(([v, l]) => selKind.appendChild(new Option(l, v)));
      selKind.value = state.kindFilter;
      selKind.addEventListener('change', () => { state.kindFilter = selKind.value; paint(); });

      const selStat = el('select', 'ut525-select');
      [['all', 'Status: All'], ['live', 'Live'], ['featured', 'Featured'], ['draft', 'Draft'], ['trash', `Trash Bin (${(state.data.trashedItems || []).length})`]].forEach(([v, l]) => selStat.appendChild(new Option(l, v)));
      selStat.value = state.statusFilter;
      selStat.addEventListener('change', () => { state.statusFilter = selStat.value; state.selectedSlugs.clear(); paint(); });

      const qIn = el('input', 'ut525-input');
      qIn.type = 'search'; qIn.placeholder = 'Search English or ଓଡ଼ିଆ utility name, slug, or description…'; qIn.value = state.searchQ;
      qIn.addEventListener('input', () => { state.searchQ = qIn.value; paint(); });
      fg.append(selKind, selStat, qIn);
      fCard.append(pRow, fg);
      box.appendChild(fCard);

      const q = state.searchQ.trim().toLowerCase();
      const filtered = src.filter((u) => {
        if (!isTrash && state.flyoutFilter !== 'all' && u.flyout_group !== state.flyoutFilter) return false;
        if (state.kindFilter === 'client_tool' && u.tool_kind !== 'client_tool') return false;
        if (state.kindFilter === 'data' && u.tool_kind === 'client_tool') return false;
        if (state.statusFilter === 'live' && u.is_enabled !== 1) return false;
        if (state.statusFilter === 'featured' && u.is_featured !== 1) return false;
        if (state.statusFilter === 'draft' && u.is_enabled === 1) return false;
        if (q && !`${u.title_en} ${u.title_or} ${u.summary_en} ${u.tool_slug} ${u.route_path}`.toLowerCase().includes(q)) return false;
        return true;
      });

      // Collapsible 1-Line Bulk Bar
      const selCnt = state.selectedSlugs.size;
      const bulk = el('div', 'ut525-bulk-bar ' + (selCnt > 0 ? 'is-expanded' : 'is-compact'));
      const bL = el('div', 'ut525-group');
      const sLbl = el('label', 'ut525-check-inline');
      const sCb = el('input', ''); sCb.type = 'checkbox';
      sCb.checked = filtered.length > 0 && filtered.every((u) => state.selectedSlugs.has(u.tool_slug));
      sCb.addEventListener('change', () => {
        if (sCb.checked) filtered.forEach((u) => state.selectedSlugs.add(u.tool_slug));
        else state.selectedSlugs.clear();
        paint();
      });
      sLbl.append(sCb, el('span', '', selCnt > 0 ? `${selCnt} selected of ${filtered.length}` : `Select All (${filtered.length})`));
      bL.appendChild(sLbl);

      const bR = el('div', 'ut525-group');
      const csvB = el('button', 'ut525-btn ut525-btn--sm', '⬇ Export CSV'); csvB.type = 'button';
      csvB.addEventListener('click', () => exportCsv(filtered));
      if (selCnt > 0) {
        async function runBulk(op, extra) {
          try {
            const out = await apiPost({ action: 'bulk_action', bulkOp: op, keys: Array.from(state.selectedSlugs), ...(extra || {}) });
            state.selectedSlugs.clear();
            showToast(`Bulk "${op}" updated ${out.affected} utility item(s).`, 'ok');
            await loadStudio(state.activeSlug);
          } catch (err) { showToast(err.message, 'err'); }
        }
        const bP = el('button', 'ut525-btn ut525-btn--sm', 'Publish'); bP.type = 'button'; bP.addEventListener('click', () => runBulk('publish'));
        const bD = el('button', 'ut525-btn ut525-btn--sm', 'Draft'); bD.type = 'button'; bD.addEventListener('click', () => runBulk('draft'));
        const bF = el('button', 'ut525-btn ut525-btn--sm', '⭐ Feature'); bF.type = 'button'; bF.addEventListener('click', () => runBulk('feature'));
        const fSel = el('select', 'ut525-select ut525-select--compact');
        FLYOUT_META.filter((f) => f.key !== 'all').forEach((f) => fSel.appendChild(new Option(f.label, f.key)));
        fSel.value = state.bulkFlyout; fSel.addEventListener('change', () => { state.bulkFlyout = fSel.value; });
        const bFl = el('button', 'ut525-btn ut525-btn--sm', 'Assign Flyout'); bFl.type = 'button'; bFl.addEventListener('click', () => runBulk('assign_flyout', { flyout_group: state.bulkFlyout }));
        const bTr = el('button', 'ut525-btn ut525-btn--sm ut525-btn--danger', 'Trash'); bTr.type = 'button'; bTr.addEventListener('click', () => runBulk('trash'));
        const bCl = el('button', 'ut525-btn ut525-btn--sm', 'Clear Selection'); bCl.type = 'button'; bCl.addEventListener('click', () => { state.selectedSlugs.clear(); paint(); });
        bR.append(bP, bD, bF, fSel, bFl, bTr, bCl, csvB);
      } else {
        bR.appendChild(csvB);
      }
      bulk.append(bL, bR);
      box.appendChild(bulk);

      if (isTrash) {
        const trashedArr = state.data.trashedItems || [];
        const tBar = el('div', 'ut525-trash-bar');
        tBar.appendChild(el('strong', '', `🗑️ Trash Bin (${trashedArr.length}) — Restore to Draft or Empty Trash permanently.`));
        const tActs = el('div', 'ut525-group');
        const restSel = el('button', 'ut525-btn ut525-btn--ok ut525-btn--sm', `↺ Restore Selected to Draft (${state.selectedSlugs.size || trashedArr.length})`);
        restSel.type = 'button';
        restSel.disabled = !trashedArr.length;
        restSel.addEventListener('click', async () => {
          const keys = state.selectedSlugs.size ? Array.from(state.selectedSlugs) : trashedArr.map((x) => x.tool_slug);
          await apiPost({ action: 'restore_item', keys });
          state.selectedSlugs.clear();
          showToast(`Restored ${keys.length} utility item(s) to Draft.`, 'ok');
          await loadStudio();
        });
        const empBtn = el('button', 'ut525-btn ut525-btn--danger ut525-btn--sm', `🔥 Empty Trash (${trashedArr.length})`);
        empBtn.type = 'button';
        empBtn.disabled = !trashedArr.length;
        empBtn.addEventListener('click', async () => {
          if (!win.confirm(`Permanently delete all ${trashedArr.length} trashed utilities?`)) return;
          const out = await apiPost({ action: 'empty_trash', confirm: true });
          state.selectedSlugs.clear();
          showToast(`Emptied Trash (${out.purged || 0} removed).`, 'ok');
          await loadStudio();
        });
        tActs.append(restSel, empBtn);
        tBar.appendChild(tActs);
        box.appendChild(tBar);
      }

      // Split-Screen Master-Detail
      const split = el('div', 'ut525-split');
      const list = el('div', 'ut525-list');
      if (!filtered.length) {
        list.appendChild(el('div', 'ut525-empty', 'No utilities match the active filters.'));
      } else {
        filtered.forEach((u) => {
          const row = el('article', 'ut525-row' + (state.activeSlug === u.tool_slug ? ' is-selected' : ''));
          const top = el('div', 'ut525-row__top');
          const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = state.selectedSlugs.has(u.tool_slug);
          cb.addEventListener('change', () => { if (cb.checked) state.selectedSlugs.add(u.tool_slug); else state.selectedSlugs.delete(u.tool_slug); paint(); });

          const body = el('div', 'ut525-row__body');
          body.appendChild(el('h4', 'ut525-row__title', (u.is_pinned ? '📌 ' : '') + (u.is_featured ? '⭐ ' : '') + u.title_en));
          if (u.title_or) body.appendChild(el('p', 'ut525-row__sub', u.title_or));

          const mp = el('div', 'ut525-meta-pills');
          mp.appendChild(el('span', 'ut525-pill', u.route_path));
          mp.appendChild(el('span', 'ut525-pill ut525-pill--info', flyoutLabel(u.flyout_group)));
          mp.appendChild(el('span', 'ut525-pill', KIND_LABELS[u.tool_kind] || u.tool_kind));
          mp.appendChild(el('span', 'ut525-pill ' + (u.enOrParity === 'bilingual' ? 'ut525-pill--ok' : 'ut525-pill--warn'), u.enOrParity === 'bilingual' ? 'EN+ଓଡ଼ିଆ ✓' : 'Needs ଓଡ଼ିଆ'));
          mp.appendChild(el('span', 'ut525-pill ' + (u.seoScore >= 80 ? 'ut525-pill--ok' : 'ut525-pill--warn'), `SEO ${u.seoScore}%`));
          const lb = makeLinkBadge(state.linkHealth[`tool:${u.tool_slug}`] || state.linkHealth[u.tool_slug]);
          if (lb) mp.appendChild(lb);
          if (u.cross_hubs && u.cross_hubs.length) mp.appendChild(el('span', 'ut525-pill', 'Hubs: ' + u.cross_hubs.join(', ')));
          const tel = u.telemetry || { views: 0, launches: 0 };
          mp.appendChild(el('span', 'ut525-pill', `👁️ ${tel.views} · ⚡ ${tel.launches}`));
          body.appendChild(mp);
          top.append(cb, body);

          const acts = el('div', 'ut525-row__acts');
          if (isTrash) {
            const rB = el('button', 'ut525-btn ut525-btn--act ut525-btn--ok', '↺ Restore to Draft'); rB.type = 'button';
            rB.addEventListener('click', async () => { await apiPost({ action: 'restore_item', tool_slug: u.tool_slug }); showToast('Restored to Draft.', 'ok'); await loadStudio(); });
            const dB = el('button', 'ut525-btn ut525-btn--act ut525-btn--danger', '🔥 Delete'); dB.type = 'button';
            dB.addEventListener('click', async () => { if (!win.confirm(`Delete "${u.title_en}" permanently?`)) return; await apiPost({ action: 'delete_permanent', tool_slug: u.tool_slug, confirm: true }); showToast('Deleted.', 'ok'); await loadStudio(); });
            acts.append(rB, dB);
          } else {
            const liveB = el('button', 'ut525-btn ut525-btn--act ' + (u.is_enabled === 1 ? 'ut525-btn--ok' : ''), u.is_enabled === 1 ? '● Live ON' : '○ Draft');
            liveB.type = 'button';
            liveB.addEventListener('click', async () => { await apiPost({ action: 'toggle_live', tool_slug: u.tool_slug }); await loadStudio(state.activeSlug); });

            const pinB = el('button', 'ut525-btn ut525-btn--act' + (u.is_pinned ? ' is-active' : ''), u.is_pinned ? '📌 Pinned' : 'Pin');
            pinB.type = 'button';
            pinB.addEventListener('click', async () => { await apiPost({ action: 'toggle_pin', tool_slug: u.tool_slug }); await loadStudio(state.activeSlug); });

            const featB = el('button', 'ut525-btn ut525-btn--act' + (u.is_featured ? ' ut525-btn--warn' : ''), u.is_featured ? '⭐ Featured' : '☆ Star');
            featB.type = 'button';
            featB.addEventListener('click', async () => { await apiPost({ action: 'toggle_featured', tool_slug: u.tool_slug }); await loadStudio(state.activeSlug); });

            const edB = el('button', 'ut525-btn ut525-btn--act ut525-btn--primary', 'Edit'); edB.type = 'button';
            edB.addEventListener('click', () => selectUtility(u));

            const opA = el('a', 'ut525-btn ut525-btn--act', 'Open ↗');
            opA.href = u.route_path; opA.target = '_blank'; opA.rel = 'noopener noreferrer';

            const trB = el('button', 'ut525-btn ut525-btn--act ut525-btn--danger', 'Trash'); trB.type = 'button';
            trB.addEventListener('click', async () => { if (!win.confirm(`Move "${u.title_en}" to Trash?`)) return; await apiPost({ action: 'trash_item', tool_slug: u.tool_slug }); showToast('Moved to Trash.', 'ok'); await loadStudio(); });

            acts.append(liveB, pinB, featB, edB, opA, trB);
          }
          row.append(top, acts);
          list.appendChild(row);
        });
      }
      split.append(list, drawUtilityInspector());
      box.appendChild(split);
      return box;
    }

    // ------------------------------------------------------------------------
    // TAB 2: 30-DISTRICT ODISHA ATLAS & 314 BLOCKS (Deduplicated 10+10+10)
    // ------------------------------------------------------------------------
    function drawTabDistricts() {
      const box = el('div', 'ut525-wrap');
      const allD = state.data.districts || [];
      const fCard = el('div', 'ut525-card ut525-filters');
      const topRow = el('div', 'ut525-head');
      const divBar = el('div', 'ut525-pill-row');
      ['All', 'Central', 'Northern', 'Southern'].forEach((dv) => {
        const cnt = dv === 'All' ? allD.length : allD.filter((d) => d.division === dv).length;
        const b = el('button', 'ut525-btn ut525-btn--sm' + (state.divFilter === dv ? ' is-active' : ''), `${dv} (${cnt})`);
        b.type = 'button'; b.addEventListener('click', () => { state.divFilter = dv; paint(); });
        divBar.appendChild(b);
      });
      const verD = el('button', 'ut525-btn ut525-btn--sm ut525-btn--primary', '🔗 Verify District Portals');
      verD.type = 'button'; verD.addEventListener('click', () => runVerifyLinks('districts'));
      topRow.append(divBar, verD);

      const qIn = el('input', 'ut525-input');
      qIn.type = 'search'; qIn.placeholder = 'Search Odisha district, HQ, PIN code range, or CD block…'; qIn.value = state.distSearch;
      qIn.addEventListener('input', () => { state.distSearch = qIn.value; paint(); });
      fCard.append(topRow, qIn);
      box.appendChild(fCard);

      const q = state.distSearch.trim().toLowerCase();
      const filtered = allD.filter((d) => {
        if (state.divFilter !== 'All' && d.division !== state.divFilter) return false;
        if (q && !`${d.name_en} ${d.name_or} ${d.hq_en} ${d.pin_prefixes} ${(d.blocks || []).join(' ')}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const split = el('div', 'ut525-split');
      const list = el('div', 'ut525-list');
      filtered.forEach((d) => {
        const row = el('article', 'ut525-row' + (state.activeDistSlug === d.slug ? ' is-selected' : ''));
        const top = el('div', 'ut525-row__top');
        const body = el('div', 'ut525-row__body');
        body.appendChild(el('h4', 'ut525-row__title', `${d.name_en} ${d.name_or ? '· ' + d.name_or : ''}`));
        const mp = el('div', 'ut525-meta-pills');
        mp.appendChild(el('span', 'ut525-pill ut525-pill--info', `${d.division} Div`));
        mp.appendChild(el('span', 'ut525-pill', `HQ: ${d.hq_en}`));
        mp.appendChild(el('span', 'ut525-pill ut525-pill--ok', `${(d.blocks || []).length} Blocks`));
        if (d.pin_prefixes) mp.appendChild(el('span', 'ut525-pill', `PIN: ${d.pin_prefixes}`));
        const lh = state.linkHealth[`district:${d.slug}`];
        if (lh) mp.appendChild(el('span', 'ut525-pill ' + (lh.ok ? 'ut525-pill--ok' : 'ut525-pill--err'), `Portal ${lh.status || 'ERR'} · ${lh.ms}ms`));
        body.appendChild(mp);
        top.appendChild(body);

        const acts = el('div', 'ut525-row__acts');
        const edB = el('button', 'ut525-btn ut525-btn--act ut525-btn--primary', 'Edit District'); edB.type = 'button';
        edB.addEventListener('click', () => selectDistrict(d));
        if (d.collectorate_url) {
          const pA = el('a', 'ut525-btn ut525-btn--act', 'Official Portal ↗');
          pA.href = d.collectorate_url; pA.target = '_blank'; pA.rel = 'noopener noreferrer';
          acts.appendChild(pA);
        }
        acts.prepend(edB);
        row.append(top, acts);
        list.appendChild(row);
      });

      // Sticky District Inspector
      const insp = el('section', 'ut525-card ut525-sticky');
      const cur = state.draftDist;
      if (!cur) {
        insp.appendChild(el('div', 'ut525-empty', 'Select a district to edit its bilingual Atlas record.'));
      } else {
        insp.appendChild(el('div', 'ut525-head')).appendChild(el('h3', '', `🗺️ Edit District: ${cur.name_en} (${(cur.blocks || []).length} Blocks)`));
        const form = el('form', '');
        form.setAttribute('data-cso-native-actions', '1');
        const grid = el('div', 'ut525-form-grid');
        function df(lbl, key, ph, full, area) {
          const w = el('div', 'ut525-field' + (full ? ' ut525-field--full' : ''));
          w.appendChild(el('label', '', lbl));
          const ctrl = area ? el('textarea', 'ut525-textarea') : el('input', 'ut525-input');
          ctrl.placeholder = ph || ''; ctrl.value = cur[key] != null ? String(cur[key]) : '';
          ctrl.addEventListener('input', () => { cur[key] = ctrl.value; });
          w.appendChild(ctrl);
          return w;
        }
        const divSel = el('select', 'ut525-select');
        ['Central', 'Northern', 'Southern'].forEach((dv) => divSel.appendChild(new Option(dv + ' Revenue Division', dv)));
        divSel.value = cur.division || 'Central';
        divSel.addEventListener('change', () => { cur.division = divSel.value; });
        const divW = el('div', 'ut525-field'); divW.append(el('label', '', 'Revenue Division'), divSel);

        grid.append(
          df('District Name (EN)', 'name_en'),
          df('District Name (ଓଡ଼ିଆ)', 'name_or'),
          divW,
          df('PIN Code Range', 'pin_prefixes', '751001-752062'),
          df('District HQ (EN)', 'hq_en'),
          df('District HQ (ଓଡ଼ିଆ)', 'hq_or'),
          df('Official *.nic.in / *.odisha.gov.in Website', 'collectorate_url', 'https://khordha.odisha.gov.in/', true),
          df('Collectorate / Emergency Helpline', 'helpline', 'e.g. 0674-2431222 / 112', true),
          df('CD Blocks List (Comma-Separated)', 'blocks_csv', 'Balianta, Balipatna, Banapur, Begunia…', true, true),
          df('Key Rivers & Geography (EN)', 'rivers_en', 'Mahanadi, Daya, Kuakhai…', true),
          df('GI Tags & Heritage Highlights (EN)', 'gi_tags_en', 'Pipili Applique, Konark…', true),
          df('Key Highlights (ଓଡ଼ିଆ)', 'highlights_or', 'ଓଡ଼ିଆ ବିଶେଷତା…', true)
        );
        const foot = el('div', 'ut525-composer-foot');
        const svD = el('button', 'ut525-btn ut525-btn--primary', '💾 Save District Record'); svD.type = 'submit';
        foot.append(el('span', 'ut525-muted', 'Syncs directly to /utilities/odisha-atlas & /utilities/pincode-finder.'), svD);
        form.append(grid, foot);
        form.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          svD.disabled = true;
          try {
            await apiPost({ action: 'save_district', district: cur });
            showToast(`Saved ${cur.name_en} Atlas record.`, 'ok');
            await loadStudio(state.activeSlug);
          } catch (err) { showToast(err.message, 'err'); }
          finally { svD.disabled = false; }
        });
        insp.appendChild(form);

        if (state.distRevisions.length) {
          const rvW = el('div', 'ut525-rev-list');
          rvW.appendChild(el('strong', 'ut525-muted', `🕒 District Revision History (${state.distRevisions.length})`));
          state.distRevisions.forEach((rv) => {
            const r = el('div', 'ut525-rev-item');
            r.appendChild(el('span', '', `${rv.label} · ${formatUtc(rv.created_at)}`));
            const rb = el('button', 'ut525-btn ut525-btn--sm', '↺ Rollback'); rb.type = 'button';
            rb.addEventListener('click', async () => {
              await apiPost({ action: 'rollback_revision', revision_id: rv.id });
              showToast('District restored.', 'ok');
              await loadStudio(state.activeSlug);
            });
            r.appendChild(rb); rvW.appendChild(r);
          });
          insp.appendChild(rvW);
        }
      }
      split.append(list, insp);
      box.appendChild(split);
      return box;
    }

    // ------------------------------------------------------------------------
    // TAB 3: VERIFIED .GOV.IN PORTALS & HELPLINES
    // ------------------------------------------------------------------------
    function drawTabPortals() {
      const box = el('div', 'ut525-wrap');
      const allP = state.data.portals || [];
      const fCard = el('div', 'ut525-card ut525-filters');
      const top = el('div', 'ut525-head');
      const catBar = el('div', 'ut525-pill-row');
      PORTAL_CATS.forEach(([ck, cl]) => {
        const b = el('button', 'ut525-btn ut525-btn--sm' + (state.portalCat === ck ? ' is-active' : ''), cl);
        b.type = 'button'; b.addEventListener('click', () => { state.portalCat = ck; paint(); });
        catBar.appendChild(b);
      });
      const verB = el('button', 'ut525-btn ut525-btn--sm ut525-btn--primary', '🔗 Verify All .gov.in Links');
      verB.type = 'button'; verB.addEventListener('click', () => runVerifyLinks('portals'));
      top.append(catBar, verB);

      const qIn = el('input', 'ut525-input');
      qIn.type = 'search'; qIn.placeholder = 'Search portal name, .gov.in URL, or toll-free helpline…'; qIn.value = state.portalSearch;
      qIn.addEventListener('input', () => { state.portalSearch = qIn.value; paint(); });
      fCard.append(top, qIn);
      box.appendChild(fCard);

      const q = state.portalSearch.trim().toLowerCase();
      const filtered = allP.filter((p) => {
        if (state.portalCat !== 'all' && p.category !== state.portalCat) return false;
        if (q && !`${p.title_en} ${p.title_or} ${p.official_url} ${p.helpline} ${p.summary_en}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const split = el('div', 'ut525-split');
      const list = el('div', 'ut525-list');
      if (!filtered.length) {
        list.appendChild(el('div', 'ut525-empty', 'No portals match this filter.'));
      } else {
        filtered.forEach((p) => {
          const row = el('article', 'ut525-row');
          const b = el('div', 'ut525-row__body');
          b.appendChild(el('h4', 'ut525-row__title', p.title_en));
          if (p.summary_en) b.appendChild(el('p', 'ut525-row__sub', p.summary_en));
          const mp = el('div', 'ut525-meta-pills');
          mp.appendChild(el('span', 'ut525-pill ut525-pill--ok', `✓ ${p.domain_badge || '.gov.in'}`));
          mp.appendChild(el('span', 'ut525-pill ut525-pill--info', p.category));
          if (p.helpline) mp.appendChild(el('span', 'ut525-pill', `☎ ${p.helpline}`));
          const lh = state.linkHealth[`portal:${p.id}`];
          if (lh) mp.appendChild(el('span', 'ut525-pill ' + (lh.ok ? 'ut525-pill--ok' : 'ut525-pill--err'), `HTTP ${lh.status || 'ERR'} · ${lh.ms}ms`));
          b.appendChild(mp);

          const acts = el('div', 'ut525-row__acts');
          const edB = el('button', 'ut525-btn ut525-btn--act ut525-btn--primary', 'Edit'); edB.type = 'button';
          edB.addEventListener('click', () => { state.editingPortal = { ...p }; paint(); });
          if (p.helpline) {
            const cpB = el('button', 'ut525-btn ut525-btn--act', '📋 Copy Helpline'); cpB.type = 'button';
            cpB.addEventListener('click', () => { if (navigator.clipboard) navigator.clipboard.writeText(p.helpline).catch(() => {}); showToast(`Copied ${p.helpline}`, 'ok'); });
            acts.appendChild(cpB);
          }
          const opA = el('a', 'ut525-btn ut525-btn--act', 'Open Portal ↗');
          opA.href = p.official_url; opA.target = '_blank'; opA.rel = 'noopener noreferrer';
          const delB = el('button', 'ut525-btn ut525-btn--act ut525-btn--danger', 'Delete'); delB.type = 'button';
          delB.addEventListener('click', async () => { if (!win.confirm(`Remove "${p.title_en}"?`)) return; await apiPost({ action: 'delete_portal', id: p.id }); showToast('Removed.', 'ok'); await loadStudio(state.activeSlug); });
          acts.prepend(edB); acts.append(opA, delB);
          row.append(b, acts);
          list.appendChild(row);
        });
      }

      // Sticky Portal Form
      const pFormCard = el('section', 'ut525-card ut525-sticky');
      const curP = state.editingPortal || blankPortal();
      pFormCard.appendChild(el('div', 'ut525-head')).appendChild(el('h3', '', curP.id ? `Edit Portal #${curP.id}` : '+ Add Verified .gov.in Portal / Helpline'));
      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const grid = el('div', 'ut525-form-grid');
      function pf(lbl, key, ph, full) {
        const w = el('div', 'ut525-field' + (full ? ' ut525-field--full' : ''));
        w.appendChild(el('label', '', lbl));
        const inp = el('input', 'ut525-input'); inp.placeholder = ph || ''; inp.value = curP[key] != null ? String(curP[key]) : '';
        inp.addEventListener('input', () => { curP[key] = inp.value; });
        w.appendChild(inp); return w;
      }
      const catSel = el('select', 'ut525-select');
      PORTAL_CATS.filter((c) => c[0] !== 'all').forEach(([v, l]) => catSel.appendChild(new Option(l, v)));
      catSel.value = curP.category || 'citizen-services';
      catSel.addEventListener('change', () => { curP.category = catSel.value; });
      const catW = el('div', 'ut525-field'); catW.append(el('label', '', 'Category'), catSel);
      grid.append(
        pf('Portal / Helpline Title (EN) *', 'title_en', 'e.g. Odisha e-District Portal', true),
        pf('Title (ଓଡ଼ିଆ)', 'title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ', true),
        catW,
        pf('Toll-Free / Helpline Number', 'helpline', 'e.g. 155335 / 112 / 14678'),
        pf('Official .gov.in / .nic.in URL *', 'official_url', 'https://edistrict.odisha.gov.in/', true),
        pf('Summary (EN)', 'summary_en', 'Brief verified purpose…', true),
        pf('Summary (ଓଡ଼ିଆ)', 'summary_or', 'ସଂକ୍ଷିପ୍ତ ବିବରଣୀ…', true)
      );
      const foot = el('div', 'ut525-composer-foot');
      const svP = el('button', 'ut525-btn ut525-btn--primary', curP.id ? '💾 Update Portal' : '+ Save Verified Portal'); svP.type = 'submit';
      const rstP = el('button', 'ut525-btn ut525-btn--sm', 'Reset New'); rstP.type = 'button'; rstP.addEventListener('click', () => { state.editingPortal = blankPortal(); paint(); });
      foot.append(svP, rstP);
      form.append(grid, foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await apiPost({ action: 'save_portal', portal: curP });
          showToast('Saved official portal & synced live.', 'ok');
          state.editingPortal = blankPortal();
          await loadStudio(state.activeSlug);
        } catch (err) { showToast(err.message, 'err'); }
      });
      pFormCard.appendChild(form);

      split.append(list, pFormCard);
      box.appendChild(split);
      return box;
    }

    // ------------------------------------------------------------------------
    // TAB 4: DBT, e-DISTRICT, APAAR & OTR GUIDES (Visual Step Builder)
    // ------------------------------------------------------------------------
    function drawTabGuides() {
      const box = el('div', 'ut525-wrap');
      const allG = state.data.guidesChecklists || [];

      const bar = el('div', 'ut525-card ut525-pill-row');
      GUIDE_TOOLS.forEach(([slug, lbl]) => {
        const b = el('button', 'ut525-btn ut525-btn--sm' + (state.activeGuideTool === slug ? ' is-active' : ''), lbl);
        b.type = 'button';
        b.addEventListener('click', () => {
          state.activeGuideTool = slug;
          const hit = allG.find((g) => g.tool_slug === slug);
          state.editingGuide = hit
            ? { ...hit, steps: Array.isArray(hit.steps) ? hit.steps.map((s) => ({ en: s.en || '', or: s.or || '' })) : [{ en: '', or: '' }] }
            : { item_key: '', tool_slug: slug, title_en: '', title_or: '', official_url: '', badge_text: '', sort_order: 10, steps: [{ en: '', or: '' }] };
          paint();
        });
        bar.appendChild(b);
      });
      box.appendChild(bar);

      const curG = state.editingGuide || { item_key: '', tool_slug: state.activeGuideTool, title_en: '', title_or: '', official_url: '', badge_text: '', sort_order: 10, steps: [{ en: '', or: '' }] };
      const card = el('section', 'ut525-card');
      card.appendChild(el('div', 'ut525-head')).appendChild(el('h3', '', `Edit Citizen Helper Steps: ${curG.tool_slug}`));

      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const grid = el('div', 'ut525-form-grid');
      function gf(lbl, key, ph, full) {
        const w = el('div', 'ut525-field' + (full ? ' ut525-field--full' : ''));
        w.appendChild(el('label', '', lbl));
        const inp = el('input', 'ut525-input'); inp.placeholder = ph || ''; inp.value = curG[key] != null ? String(curG[key]) : '';
        inp.addEventListener('input', () => { curG[key] = inp.value; });
        w.appendChild(inp); return w;
      }
      grid.append(
        gf('Guide / Checklist Title (EN) *', 'title_en', 'e.g. Odisha e-District Certificate Verification', true),
        gf('Title (ଓଡ଼ିଆ)', 'title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ', true),
        gf('Official Portal URL', 'official_url', 'https://edistrict.odisha.gov.in/'),
        gf('Badge Label', 'badge_text', '₹30 Govt Fee · QR Verified')
      );

      // Visual Step-by-Step Builder (Zero Raw JSON)
      const stField = el('div', 'ut525-field ut525-field--full');
      const stHd = el('div', 'ut525-head');
      stHd.appendChild(el('label', '', '✅ Verification Steps / Checklist Items (EN + ଓଡ଼ିଆ)'));
      const addSt = el('button', 'ut525-btn ut525-btn--sm', '+ Add Step'); addSt.type = 'button';
      addSt.addEventListener('click', () => { curG.steps.push({ en: '', or: '' }); paint(); });
      stHd.appendChild(addSt);

      const stList = el('div', 'ut525-list');
      (curG.steps || []).forEach((st, idx) => {
        const r = el('div', 'ut525-step-row');
        const iEn = el('input', 'ut525-input'); iEn.placeholder = `Step #${idx + 1} (English)`; iEn.value = st.en || '';
        iEn.addEventListener('input', () => { st.en = iEn.value; });
        const iOr = el('input', 'ut525-input'); iOr.placeholder = `ପଦକ୍ଷେପ #${idx + 1} (ଓଡ଼ିଆ)`; iOr.value = st.or || '';
        iOr.addEventListener('input', () => { st.or = iOr.value; });
        const rm = el('button', 'ut525-btn ut525-btn--sm ut525-btn--danger', '✕'); rm.type = 'button';
        rm.addEventListener('click', () => { curG.steps.splice(idx, 1); if (!curG.steps.length) curG.steps.push({ en: '', or: '' }); paint(); });
        r.append(iEn, iOr, rm); stList.appendChild(r);
      });
      stField.append(stHd, stList);
      grid.appendChild(stField);

      const foot = el('div', 'ut525-composer-foot');
      const svG = el('button', 'ut525-btn ut525-btn--primary', '💾 Save Guide & Steps'); svG.type = 'submit';
      foot.append(el('span', 'ut525-muted', 'Hydrates /api/public/utilities-live & citizen helper tools live.'), svG);
      form.append(grid, foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await apiPost({ action: 'save_guide_checklist', guide: curG });
          showToast('Saved guide & verification steps live.', 'ok');
          await loadStudio(state.activeSlug);
        } catch (err) { showToast(err.message, 'err'); }
      });
      card.appendChild(form);
      box.appendChild(card);
      return box;
    }

    // ------------------------------------------------------------------------
    // TAB 5: 2026–27 CALENDAR & MENU / SEO CONTROLS
    // ------------------------------------------------------------------------
    function drawTabCalendarAndMenu() {
      const grid = el('div', 'ut525-grid-2');

      // Left: 2026–27 Holiday & Exam Calendar CRUD
      const c1 = el('section', 'ut525-card');
      const allCal = state.data.calendarEvents || [];
      const hd1 = el('div', 'ut525-head');
      hd1.appendChild(el('h3', '', `📅 2026–27 Holiday & Exam Calendar (${allCal.length})`));
      const tSel = el('select', 'ut525-select ut525-select--compact');
      [['all', 'All Types'], ['gazetted', 'Gazetted'], ['optional', 'Optional'], ['bank', 'Bank'], ['exam-window', 'Exam Window']].forEach(([v, l]) => tSel.appendChild(new Option(l, v)));
      tSel.value = state.calTypeFilter; tSel.addEventListener('change', () => { state.calTypeFilter = tSel.value; paint(); });
      hd1.appendChild(tSel);
      c1.appendChild(hd1);

      const curC = state.editingCal || blankCalendar();
      const formC = el('form', '');
      formC.setAttribute('data-cso-native-actions', '1');
      const gC = el('div', 'ut525-form-grid');
      function cf(lbl, key, ph, type, full) {
        const w = el('div', 'ut525-field' + (full ? ' ut525-field--full' : ''));
        w.appendChild(el('label', '', lbl));
        const inp = el('input', 'ut525-input'); inp.type = type || 'text'; inp.placeholder = ph || ''; inp.value = curC[key] || '';
        inp.addEventListener('input', () => { curC[key] = inp.value; });
        w.appendChild(inp); return w;
      }
      const cTypeSel = el('select', 'ut525-select');
      [['gazetted', 'Gazetted Holiday'], ['optional', 'Optional Holiday'], ['bank', 'Bank Holiday'], ['exam-window', 'Exam / Admission Milestone']].forEach(([v, l]) => cTypeSel.appendChild(new Option(l, v)));
      cTypeSel.value = curC.holiday_type || 'gazetted';
      cTypeSel.addEventListener('change', () => { curC.holiday_type = cTypeSel.value; });
      const ctW = el('div', 'ut525-field'); ctW.append(el('label', '', 'Event Type'), cTypeSel);

      gC.append(
        cf('Date (YYYY-MM-DD) *', 'holiday_date', '2026-04-01', 'date'),
        ctW,
        cf('Title (EN) *', 'title_en', 'e.g. Utkal Divas / OPSC OAS Prelims', 'text', true),
        cf('Title (ଓଡ଼ିଆ)', 'title_or', 'ଉତ୍କଳ ଦିବସ', 'text', true),
        cf('Official Order / Source Note', 'notes_en', 'Odisha Govt Revenue & DM Dept Notification', 'text', true)
      );
      const cFoot = el('div', 'ut525-composer-foot');
      const svC = el('button', 'ut525-btn ut525-btn--primary', curC.id ? '💾 Update Date' : '+ Add Calendar Date'); svC.type = 'submit';
      const rstC = el('button', 'ut525-btn ut525-btn--sm', 'Reset'); rstC.type = 'button'; rstC.addEventListener('click', () => { state.editingCal = blankCalendar(); paint(); });
      cFoot.append(svC, rstC);
      formC.append(gC, cFoot);
      formC.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await apiPost({ action: 'save_calendar_event', event: curC });
          showToast('Calendar event saved & synced to /utilities/calendar.', 'ok');
          state.editingCal = blankCalendar();
          await loadStudio(state.activeSlug);
        } catch (err) { showToast(err.message, 'err'); }
      });
      c1.appendChild(formC);

      const calList = el('div', 'ut525-rev-list');
      allCal.filter((h) => state.calTypeFilter === 'all' || h.holiday_type === state.calTypeFilter).slice(0, 35).forEach((h) => {
        const r = el('div', 'ut525-rev-item');
        r.appendChild(el('span', '', `${h.holiday_date} · ${h.title_en} [${h.holiday_type}]`));
        const ag = el('div', 'ut525-group');
        const eb = el('button', 'ut525-btn ut525-btn--sm', 'Edit'); eb.type = 'button'; eb.addEventListener('click', () => { state.editingCal = { ...h }; paint(); });
        const db = el('button', 'ut525-btn ut525-btn--sm ut525-btn--danger', '✕'); db.type = 'button';
        db.addEventListener('click', async () => { await apiPost({ action: 'delete_calendar_event', id: h.id }); showToast('Removed.', 'ok'); await loadStudio(state.activeSlug); });
        ag.append(eb, db); r.appendChild(ag); calList.appendChild(r);
      });
      c1.appendChild(calList);

      // Right: Cascading Flyout Menu Order, Featured Rail & SEO / IndexNow
      const c2 = el('section', 'ut525-card');
      const cfg = state.data.portalConfig || { flyout_groups: [] };
      c2.appendChild(el('div', 'ut525-head')).appendChild(el('h3', '', '⚙️ Cascading Flyout Menu, SEO & IndexNow'));
      c2.appendChild(el('p', 'ut525-muted', 'Active 2026 Schema enforced: WebApplication + BreadcrumbList + ItemList JSON-LD (zero retired FAQPage or HowTo).'));

      const formM = el('form', '');
      formM.setAttribute('data-cso-native-actions', '1');
      const fgList = el('div', 'ut525-rev-list');
      (cfg.flyout_groups || []).forEach((fg, idx) => {
        const r = el('div', 'ut525-rev-item');
        const l = el('label', 'ut525-check-inline');
        const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = fg.enabled !== false;
        cb.addEventListener('change', () => { fg.enabled = cb.checked; });
        l.append(cb, el('span', '', `${fg.icon || '🛠️'} ${fg.label_en}${fg.is_direct_link ? ' (Direct Link)' : ' (Flyout ▸)'}`));
        const og = el('div', 'ut525-group');
        const up = el('button', 'ut525-btn ut525-btn--sm', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', () => { const t = cfg.flyout_groups[idx - 1]; cfg.flyout_groups[idx - 1] = fg; cfg.flyout_groups[idx] = t; paint(); });
        const dn = el('button', 'ut525-btn ut525-btn--sm', '↓'); dn.type = 'button'; dn.disabled = idx === cfg.flyout_groups.length - 1;
        dn.addEventListener('click', () => { const t = cfg.flyout_groups[idx + 1]; cfg.flyout_groups[idx + 1] = fg; cfg.flyout_groups[idx] = t; paint(); });
        og.append(up, dn); r.append(l, og); fgList.appendChild(r);
      });
      formM.appendChild(fgList);

      const mFoot = el('div', 'ut525-composer-foot');
      const svM = el('button', 'ut525-btn ut525-btn--primary', '💾 Save Menu Config'); svM.type = 'submit';
      const expB = el('button', 'ut525-btn ut525-btn--sm', '⬇ Export JSON'); expB.type = 'button';
      expB.addEventListener('click', async () => {
        const out = await apiPost({ action: 'export_config' });
        const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = doc.createElement('a'); a.href = url; a.download = 'csodisha-utilities-config.json';
        doc.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        showToast('Exported Utilities config JSON.', 'ok');
      });
      const impIn = el('input', 'ut525-file-hidden'); impIn.type = 'file'; impIn.accept = 'application/json';
      const impB = el('button', 'ut525-btn ut525-btn--sm', '⬆ Import JSON'); impB.type = 'button';
      impB.addEventListener('click', () => impIn.click());
      impIn.addEventListener('change', async () => {
        const f = impIn.files && impIn.files[0]; impIn.value = '';
        if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          await apiPost({ action: 'import_config', config: parsed.portalConfig || parsed });
          showToast('Imported Utilities config.', 'ok');
          await loadStudio(state.activeSlug);
        } catch (err) { showToast('Invalid JSON: ' + err.message, 'err'); }
      });
      mFoot.append(svM, expB, impB, impIn);
      formM.appendChild(mFoot);
      formM.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        await apiPost({ action: 'save_portal_config', config: cfg });
        showToast('Utilities menu & portal configuration saved.', 'ok');
        await loadStudio(state.activeSlug);
      });
      c2.appendChild(formM);

      const seoBar = el('div', 'ut525-group');
      const pingB = el('button', 'ut525-btn ut525-btn--primary', '🚀 Ping IndexNow for Active Utilities URLs'); pingB.type = 'button';
      pingB.addEventListener('click', async () => {
        pingB.disabled = true;
        try {
          const out = await apiPost({ action: 'ping_indexing' });
          showToast(`IndexNow ${out.indexNow.status} for ${out.urlCount} active /utilities/ URLs!`, 'ok');
        } catch (err) { showToast(err.message, 'err'); }
        finally { pingB.disabled = false; }
      });
      const sm1 = el('a', 'ut525-btn ut525-btn--sm', '/sitemap.xml ↗'); sm1.href = '/sitemap.xml'; sm1.target = '_blank'; sm1.rel = 'noopener noreferrer';
      const sm2 = el('a', 'ut525-btn ut525-btn--sm', '/feed.xml ↗'); sm2.href = '/feed.xml'; sm2.target = '_blank'; sm2.rel = 'noopener noreferrer';
      seoBar.append(pingB, sm1, sm2);
      c2.appendChild(el('div', 'ut525-composer-foot')).appendChild(seoBar);

      grid.append(c1, c2);
      return grid;
    }

    function paint() {
      clear(wrap);
      wrap.append(drawTopBar(), drawKpis(), drawTabs());
      if (state.tab === 'districts') wrap.appendChild(drawTabDistricts());
      else if (state.tab === 'portals') wrap.appendChild(drawTabPortals());
      else if (state.tab === 'guides') wrap.appendChild(drawTabGuides());
      else if (state.tab === 'calendar') wrap.appendChild(drawTabCalendarAndMenu());
      else wrap.appendChild(drawTabUtilities());
    }

    paint();
    loadStudio();
  }

  win.CSOUtilitiesStudioV525 = { render };
})(window, document);

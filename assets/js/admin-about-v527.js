/* ==========================================================================
   Admin Studio — About & Legal Studio (v527)
   100% Real D1/R2-Backed Institutional Charter, 3-Layer Trust Hierarchy (18),
   Verified Official Portals Registry (11), CSO-G* Grievance Officer Desk,
   All 7 Live About Dropdown Routes & E-E-A-T Identity Command Center
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/about-studio';

  var DOC_TYPES = [
    'About CSOdisha',
    'Editorial & Fact-Checking',
    'Official Sources & Anti-Scam',
    'Privacy & DPDP Policy',
    'Terms & Intermediary Rules',
    'Grievance Desk',
    'Partnerships',
    'Institutional Charter',
    'Editorial Policy'
  ];

  var PORTAL_SECTORS = [
    'Odisha State',
    'Central Govt',
    'Scholarships & DBT',
    'Recruitment Commissions'
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'ab527-btn' + (cls ? ' ' + cls : ''), label);
    b.type = (attrs && attrs.type) || 'button';
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'type') return;
        if (k === 'disabled') b.disabled = Boolean(attrs[k]);
        else b.setAttribute(k, String(attrs[k]));
      });
    }
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function fmtUtcTime(iso) {
    if (!iso) return 'Just now';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    var hh = String(d.getUTCHours()).padStart(2, '0');
    var mm = String(d.getUTCMinutes()).padStart(2, '0');
    return hh + ':' + mm + ' UTC';
  }

  function toast(msg, kind) {
    var prev = document.getElementById('ab527Toast');
    if (prev) prev.remove();
    var t = el('div', 'ab527-toast' + (kind === 'ok' ? ' ab527-toast--ok' : kind === 'err' ? ' ab527-toast--err' : ''), msg);
    t.id = 'ab527Toast';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3400);
  }

  function apiGet(query) {
    return fetch(API + (query || ''), { credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  function apiPost(payload) {
    return fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Action failed (' + r.status + ')');
        return d;
      });
    });
  }

  function exportCsv(filename, rows) {
    if (!rows.length) return toast('No rows to export.', 'err');
    var cols = Object.keys(rows[0]);
    var lines = [cols.join(',')];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) {
        var v = String(r[c] == null ? '' : r[c]).replace(/"/g, '""');
        return '"' + v + '"';
      }).join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function emptyPageDraft() {
    var today = new Date().toISOString().slice(0, 10);
    return {
      id: '',
      slug: '',
      nav_route_key: '',
      doc_type_label: 'Institutional Charter',
      title_en: '',
      title_or: '',
      summary_en: '',
      summary_or: '',
      body_en: '',
      body_or: '',
      version_tag: 'v2.0 · 2026',
      effective_date: '2026-01-01',
      last_reviewed_at: today,
      l1_pillar: 'Institutional Identity',
      l2_section: 'Mission & Governance',
      l3_format: 'Institutional Charter',
      official_refs_csv: 'https://odisha.gov.in',
      show_non_govt_banner: 1,
      show_3step_badge: 1,
      is_pinned: 0,
      status: 'published',
      scheduled_publish_at: ''
    };
  }

  function emptyTaxDraft() {
    return {
      id: '',
      level: 1,
      parent_id: '',
      slug: '',
      title_en: '',
      title_or: '',
      subtitle_en: '',
      icon: '🏛️',
      sort_order: 100,
      is_published: 1
    };
  }

  function emptyPortalDraft() {
    return {
      id: '',
      sector: 'Odisha State',
      authority_name_en: '',
      authority_name_or: '',
      official_url: 'https://',
      domain_badge: '.gov.in',
      purpose_en: '',
      helpline_info: '',
      sort_order: 50,
      is_verified: 1,
      is_published: 1
    };
  }

  function render(root, headerActions, initialTab) {
    if (!root) return;
    if (headerActions) headerActions.replaceChildren();

    var state = {
      loading: true,
      error: '',
      tab: (initialTab && ['pages', 'hierarchy', 'portals', 'grievances', 'routes'].indexOf(initialTab) >= 0) ? initialTab : 'pages',
      syncedAt: '',
      kpis: { totalPages: 0, publishedLive: 0, draftScheduled: 0, hierarchyNodes18: 0, verifiedPortals11: 0, openInquiries: 0 },
      pages: [],
      trashedItems: [],
      hierarchyNodes: [],
      verifiedPortals: [],
      grievances: [],
      portalConfig: { dropdown_routes: [], footer_legal_links: [] },
      revisions: [],

      // Tab 1 filters & composer
      statusFilter: 'all',
      docTypeFilter: 'all',
      hierarchyFilter: 'all',
      searchQ: '',
      selectedSlugs: new Set(),
      activePageDraft: emptyPageDraft(),
      pageDirty: false,
      previewDevice: 'desktop',
      previewLang: 'en',
      previewTheme: 'light',

      // Tab 2 hierarchy
      taxLevelFilter: 'all',
      activeTaxDraft: emptyTaxDraft(),

      // Tab 3 verified portals
      portalSectorFilter: 'all',
      portalSearch: '',
      activePortalDraft: emptyPortalDraft(),
      linkCheckResults: {},
      checkingLinks: false,

      // Tab 4 grievances
      grievFilter: 'all',
      activeGriev: null,

      // Tab 5 routes & SEO
      indexNowResult: null
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.tab === 'pages') {
          e.preventDefault();
          savePage();
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function confirmDiscardIfDirty() {
      if (!state.pageDirty) return true;
      return window.confirm('You have unsaved edits in the current charter/policy composer. Discard changes?');
    }

    function syncSidebarCounts() {
      if (window.CSOStudio && typeof window.CSOStudio.setAboutCount === 'function') {
        window.CSOStudio.setAboutCount(state.kpis.totalPages);
      }
    }

    function selectPage(item, skipGuard) {
      if (!skipGuard && !confirmDiscardIfDirty()) return;
      if (!item) {
        state.activePageDraft = emptyPageDraft();
        state.revisions = [];
        state.pageDirty = false;
        draw();
        return;
      }
      state.activePageDraft = Object.assign({}, item, {
        official_refs_csv: Array.isArray(item.official_refs) ? item.official_refs.join('\n') : ''
      });
      state.pageDirty = false;
      state.revisions = [];
      draw();
      if (item.slug) {
        apiGet('?entityKind=page&entityKey=' + encodeURIComponent(item.slug)).then(function (d) {
          state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
          draw();
        }).catch(function () {});
      }
    }

    function loadData(preserveDraft) {
      state.loading = true;
      state.error = '';
      draw();
      return apiGet('').then(function (d) {
        state.loading = false;
        state.syncedAt = d.syncedAt || '';
        state.kpis = d.kpis || state.kpis;
        state.pages = Array.isArray(d.pages) ? d.pages : [];
        state.trashedItems = Array.isArray(d.trashedItems) ? d.trashedItems : [];
        state.hierarchyNodes = Array.isArray(d.hierarchyNodes) ? d.hierarchyNodes : [];
        state.verifiedPortals = Array.isArray(d.verifiedPortals) ? d.verifiedPortals : [];
        state.grievances = Array.isArray(d.grievances) ? d.grievances : [];
        state.portalConfig = d.portalConfig || state.portalConfig;
        syncSidebarCounts();

        if (!preserveDraft) {
          if (state.pages.length) {
            var cur = state.pages.find(function (x) { return x.slug === state.activePageDraft.slug; }) || state.pages[0];
            state.activePageDraft = Object.assign({}, cur, {
              official_refs_csv: Array.isArray(cur.official_refs) ? cur.official_refs.join('\n') : ''
            });
          } else {
            state.activePageDraft = emptyPageDraft();
          }
          state.pageDirty = false;
        }
        if (state.grievances.length) {
          var curG = state.activeGriev ? state.grievances.find(function (g) { return g.id === state.activeGriev.id && g.source_table === state.activeGriev.source_table; }) : null;
          state.activeGriev = Object.assign({}, curG || state.grievances[0]);
        } else {
          state.activeGriev = null;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load About & Legal Studio.';
        draw();
      });
    }

    function savePage() {
      var d = state.activePageDraft;
      if (!String(d.title_en || '').trim() || String(d.title_en).trim().length < 3) {
        return toast('Page title (EN) must be at least 3 characters.', 'err');
      }
      apiPost({ action: 'save_page', page: d }).then(function (res) {
        state.pageDirty = false;
        toast('Saved institutional page "' + res.slug + '" & purged edge cache.', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runPageAction(slug, actionName) {
      var body = { action: actionName, slug: slug };
      if (actionName === 'delete_permanent') {
        if (!window.confirm('Permanently delete "' + slug + '" from D1? This cannot be undone.')) return;
        body.confirm = true;
      }
      apiPost(body).then(function () {
        toast('Updated "' + slug + '" (' + actionName + ').', 'ok');
        state.selectedSlugs.delete(slug);
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runBulkPages(op) {
      var slugs = Array.from(state.selectedSlugs);
      if (!slugs.length) return;
      if (op === 'trash' && !window.confirm('Move ' + slugs.length + ' selected page(s) to Trash Bin?')) return;
      apiPost({ action: 'bulk_action', bulkOp: op, slugs: slugs }).then(function (res) {
        state.selectedSlugs.clear();
        toast('Bulk ' + op + ' completed on ' + res.affected + ' page(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runVerifyLinks() {
      state.checkingLinks = true;
      draw();
      apiPost({ action: 'verify_links' }).then(function (res) {
        state.checkingLinks = false;
        state.linkCheckResults = {};
        (res.results || []).forEach(function (r) { state.linkCheckResults[r.id] = r; });
        toast('Verified ' + res.checked + ' official portals: ' + res.healthy + ' healthy.', res.healthy === res.checked ? 'ok' : 'err');
        state.tab = 'portals';
        draw();
      }).catch(function (err) {
        state.checkingLinks = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function filteredPages() {
      var list = state.statusFilter === 'trashed' ? state.trashedItems : state.pages;
      var q = state.searchQ.trim().toLowerCase();
      return list.filter(function (p) {
        if (state.statusFilter === 'published' && p.status !== 'published') return false;
        if (state.statusFilter === 'draft' && p.status !== 'draft') return false;
        if (state.statusFilter === 'scheduled' && p.status !== 'scheduled') return false;
        if (state.docTypeFilter !== 'all' && String(p.doc_type_label || '') !== state.docTypeFilter) return false;
        if (state.hierarchyFilter !== 'all') {
          var hJoin = [p.l1_pillar, p.l2_section, p.l3_format].join(' ').toLowerCase();
          if (hJoin.indexOf(state.hierarchyFilter.toLowerCase()) < 0) return false;
        }
        if (q) {
          var hay = [p.slug, p.title_en, p.title_or, p.summary_en, p.doc_type_label, p.l1_pillar, p.l2_section].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
    }

    function buildTopBar() {
      var bar = el('div', 'ab527-bar');
      var left = el('div', 'ab527-group');
      left.appendChild(btn('+ New Institutional / Legal Page', 'ab527-btn--primary', function () {
        if (!confirmDiscardIfDirty()) return;
        state.tab = 'pages';
        state.activePageDraft = emptyPageDraft();
        state.revisions = [];
        state.pageDirty = false;
        draw();
      }));
      left.appendChild(btn('+ Add Verified .gov.in Source', '', function () {
        state.tab = 'portals';
        state.activePortalDraft = emptyPortalDraft();
        draw();
      }));
      left.appendChild(btn(state.checkingLinks ? 'Verifying .gov.in Registry…' : 'Verify .gov.in Registry', 'ab527-btn--info', runVerifyLinks, { disabled: state.checkingLinks }));

      var right = el('div', 'ab527-group');
      var prevA = el('a', 'ab527-btn', 'Preview Draft /about/ ↗');
      prevA.href = '/about/?preview=draft';
      prevA.target = '_blank';
      prevA.rel = 'noopener noreferrer';
      right.appendChild(prevA);

      var liveA = el('a', 'ab527-btn', 'Open Live /about/ ↗');
      liveA.href = '/about/';
      liveA.target = '_blank';
      liveA.rel = 'noopener noreferrer';
      right.appendChild(liveA);

      right.appendChild(el('span', 'ab527-pill', 'Synced ' + fmtUtcTime(state.syncedAt)));
      right.appendChild(btn('↻ Refresh', '', function () { loadData(true); }));

      bar.appendChild(left);
      bar.appendChild(right);
      return bar;
    }

    function buildKpiStrip() {
      var grid = el('div', 'ab527-kpis');
      var cards = [
        { lbl: 'Institutional & Legal Pages', val: state.kpis.totalPages, cls: '', onClick: function () { state.tab = 'pages'; state.statusFilter = 'all'; draw(); } },
        { lbl: 'Published Live', val: state.kpis.publishedLive, cls: '', onClick: function () { state.tab = 'pages'; state.statusFilter = 'published'; draw(); } },
        { lbl: 'Draft / Scheduled', val: state.kpis.draftScheduled, cls: state.kpis.draftScheduled > 0 ? 'ab527-kpi--warn' : '', onClick: function () { state.tab = 'pages'; state.statusFilter = 'draft'; draw(); } },
        { lbl: '3-Layer Hierarchy Nodes', val: state.kpis.hierarchyNodes18, cls: '', onClick: function () { state.tab = 'hierarchy'; draw(); } },
        { lbl: 'Verified .gov.in Portals', val: state.kpis.verifiedPortals11, cls: '', onClick: function () { state.tab = 'portals'; draw(); } },
        { lbl: 'Open Inquiries (CSO-G*)', val: state.kpis.openInquiries, cls: state.kpis.openInquiries > 0 ? 'ab527-kpi--err' : '', onClick: function () { state.tab = 'grievances'; draw(); } }
      ];
      cards.forEach(function (c) {
        var b = el('button', 'ab527-kpi' + (c.cls ? ' ' + c.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'ab527-kpi__lbl', c.lbl));
        b.appendChild(el('span', 'ab527-kpi__val', String(c.val || 0)));
        b.addEventListener('click', c.onClick);
        grid.appendChild(b);
      });
      return grid;
    }

    function buildTabs() {
      var row = el('div', 'ab527-tabs');
      var defs = [
        { id: 'pages', label: 'Institutional & Legal Pages (' + state.kpis.totalPages + ')' },
        { id: 'hierarchy', label: '3-Layer Institutional Hierarchy (' + state.hierarchyNodes.length + ')' },
        { id: 'portals', label: 'Verified Official Portals Registry (' + state.verifiedPortals.length + ')' },
        { id: 'grievances', label: 'Contact, Partnership & Grievance Inbox (' + state.kpis.openInquiries + ' open)' },
        { id: 'routes', label: 'All 7 About ▾ Routes, E-E-A-T & SEO' }
      ];
      defs.forEach(function (t) {
        row.appendChild(btn(t.label, state.tab === t.id ? 'is-active' : '', function () {
          state.tab = t.id;
          draw();
        }));
      });
      return row;
    }

    // -----------------------------------------------------------------------
    // TAB 1: INSTITUTIONAL & LEGAL PAGES (SPLIT-SCREEN MASTER-DETAIL)
    // -----------------------------------------------------------------------
    function buildPagesTab() {
      var frag = document.createDocumentFragment();
      var filterCard = el('div', 'ab527-card ab527-filters');

      var sPills = el('div', 'ab527-pill-row');
      [
        ['all', 'All (' + state.pages.length + ')'],
        ['published', 'Live (' + state.pages.filter(function (p) { return p.status === 'published'; }).length + ')'],
        ['draft', 'Draft (' + state.pages.filter(function (p) { return p.status === 'draft'; }).length + ')'],
        ['scheduled', 'Scheduled (' + state.pages.filter(function (p) { return p.status === 'scheduled'; }).length + ')'],
        ['trashed', 'Trash Bin (' + state.trashedItems.length + ')']
      ].forEach(function (pair) {
        sPills.appendChild(btn(pair[1], 'ab527-btn--sm' + (state.statusFilter === pair[0] ? ' is-active' : ''), function () {
          state.statusFilter = pair[0];
          state.selectedSlugs.clear();
          draw();
        }));
      });
      filterCard.appendChild(sPills);

      var fGrid = el('div', 'ab527-filter-grid');
      var selDoc = el('select', 'ab527-select');
      var dAll = el('option', '', 'All Document Types');
      dAll.value = 'all';
      selDoc.appendChild(dAll);
      DOC_TYPES.forEach(function (dt) {
        var op = el('option', '', dt);
        op.value = dt;
        if (state.docTypeFilter === dt) op.selected = true;
        selDoc.appendChild(op);
      });
      selDoc.addEventListener('change', function () { state.docTypeFilter = selDoc.value; draw(); });
      fGrid.appendChild(selDoc);

      var selHier = el('select', 'ab527-select');
      var hAll = el('option', '', 'All 3-Layer Hierarchy');
      hAll.value = 'all';
      selHier.appendChild(hAll);
      ['Institutional Identity', 'Editorial Standards', 'Legal & Trust', 'Governance & Support'].forEach(function (hp) {
        var op = el('option', '', hp);
        op.value = hp;
        if (state.hierarchyFilter === hp) op.selected = true;
        selHier.appendChild(op);
      });
      selHier.addEventListener('change', function () { state.hierarchyFilter = selHier.value; draw(); });
      fGrid.appendChild(selHier);

      var searchIn = el('input', 'ab527-input');
      searchIn.type = 'search';
      searchIn.placeholder = 'Search EN / ଓଡ଼ିଆ title, slug, or charter policy...';
      searchIn.value = state.searchQ;
      searchIn.addEventListener('input', function () { state.searchQ = searchIn.value; draw(); });
      fGrid.appendChild(searchIn);

      filterCard.appendChild(fGrid);
      frag.appendChild(filterCard);

      var items = filteredPages();
      var selCount = state.selectedSlugs.size;
      var bulk = el('div', 'ab527-bulk-bar ' + (selCount > 0 ? 'is-expanded' : 'is-compact'));
      var bLeft = el('div', 'ab527-group');
      var lblAll = el('label', 'ab527-check-inline');
      var cbAll = document.createElement('input');
      cbAll.type = 'checkbox';
      cbAll.checked = items.length > 0 && selCount === items.length;
      cbAll.addEventListener('change', function () {
        if (cbAll.checked) items.forEach(function (it) { state.selectedSlugs.add(it.slug); });
        else state.selectedSlugs.clear();
        draw();
      });
      lblAll.appendChild(cbAll);
      lblAll.appendChild(document.createTextNode('Select All (' + items.length + ')'));
      bLeft.appendChild(lblAll);
      bLeft.appendChild(el('span', 'ab527-muted', selCount > 0 ? (selCount + ' selected') : (items.length + ' page(s)')));
      bulk.appendChild(bLeft);

      var bRight = el('div', 'ab527-group');
      if (selCount > 0) {
        bRight.appendChild(btn('Publish', 'ab527-btn--ok ab527-btn--sm', function () { runBulkPages('publish'); }));
        bRight.appendChild(btn('Draft', 'ab527-btn--warn ab527-btn--sm', function () { runBulkPages('draft'); }));
        bRight.appendChild(btn('Stamp Reviewed', 'ab527-btn--info ab527-btn--sm', function () { runBulkPages('stamp_reviewed'); }));
        bRight.appendChild(btn('Trash', 'ab527-btn--danger ab527-btn--sm', function () { runBulkPages('trash'); }));
        bRight.appendChild(btn('Clear Selection', 'ab527-btn--sm', function () { state.selectedSlugs.clear(); draw(); }));
      } else {
        bRight.appendChild(btn('Export CSV', 'ab527-btn--sm', function () {
          exportCsv('csodisha-about-legal-pages.csv', items.map(function (p) {
            return {
              slug: p.slug,
              public_href: p.public_href,
              doc_type: p.doc_type_label,
              title_en: p.title_en,
              version: p.version_tag,
              effective_date: p.effective_date,
              last_reviewed: p.last_reviewed_at,
              status: p.status,
              seo_score: p.seoScore
            };
          }));
        }));
      }
      bulk.appendChild(bRight);
      frag.appendChild(bulk);

      var split = el('div', 'ab527-split');
      var listCol = el('div', 'ab527-list');

      if (!items.length) {
        listCol.appendChild(el('div', 'ab527-empty', 'No institutional or legal pages match the active filter.'));
      } else {
        items.forEach(function (item) {
          var row = el('article', 'ab527-row' + (state.activePageDraft.slug === item.slug ? ' is-selected' : ''));
          var top = el('div', 'ab527-row__top');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = state.selectedSlugs.has(item.slug);
          cb.setAttribute('aria-label', 'Select ' + item.slug);
          cb.addEventListener('change', function () {
            if (cb.checked) state.selectedSlugs.add(item.slug);
            else state.selectedSlugs.delete(item.slug);
            draw();
          });
          top.appendChild(cb);

          var body = el('div', 'ab527-row__body');
          var cleanEn = String(item.title_en || '').trim();
          var cleanOr = String(item.title_or || '').trim();
          body.appendChild(el('h4', 'ab527-row__title', cleanEn));
          var showOrSub = cleanOr && cleanOr.toLowerCase() !== cleanEn.toLowerCase() && /[\u0B00-\u0B7F]/.test(cleanOr);
          body.appendChild(el('p', 'ab527-row__sub', showOrSub ? (cleanOr + ' · ' + item.public_href) : item.public_href));

          var pills = el('div', 'ab527-meta-pills');
          pills.appendChild(el('span', 'ab527-pill ' + (item.status === 'published' ? 'ab527-pill--ok' : 'ab527-pill--warn'), item.status.toUpperCase()));
          pills.appendChild(el('span', 'ab527-pill ab527-pill--info', item.doc_type_label));
          pills.appendChild(el('span', 'ab527-pill', item.version_tag + ' · Eff ' + item.effective_date));
          if (item.l1_pillar) pills.appendChild(el('span', 'ab527-pill', [item.l1_pillar, item.l2_section, item.l3_format].filter(Boolean).join(' › ')));
          pills.appendChild(el('span', 'ab527-pill ' + (item.enOrParity === 'bilingual' ? 'ab527-pill--ok' : 'ab527-pill--warn'), item.enOrParity === 'bilingual' ? 'EN+ଓଡ଼ିଆ' : 'EN Only'));
          pills.appendChild(el('span', 'ab527-pill ' + (item.seoScore >= 85 ? 'ab527-pill--ok' : 'ab527-pill--warn'), 'SEO ' + item.seoScore + '%'));
          pills.appendChild(el('span', 'ab527-pill', String(item.views_count || 0) + ' views'));
          if (item.is_pinned) pills.appendChild(el('span', 'ab527-pill ab527-pill--ok', 'Pinned'));
          body.appendChild(pills);
          top.appendChild(body);
          row.appendChild(top);

          var acts = el('div', 'ab527-row__acts');
          if (state.statusFilter === 'trashed') {
            acts.appendChild(btn('Restore', 'ab527-btn--ok ab527-btn--act', function () { runPageAction(item.slug, 'restore_page'); }));
            acts.appendChild(btn('Delete Forever', 'ab527-btn--danger ab527-btn--act', function () { runPageAction(item.slug, 'delete_permanent'); }));
          } else {
            acts.appendChild(btn(item.status === 'published' ? 'Live ON' : 'Draft', (item.status === 'published' ? 'ab527-btn--ok' : 'ab527-btn--warn') + ' ab527-btn--act', function () { runPageAction(item.slug, 'toggle_live'); }));
            acts.appendChild(btn(item.is_pinned ? 'Unpin' : 'Pin', 'ab527-btn--act', function () { runPageAction(item.slug, 'toggle_pin'); }));
            acts.appendChild(btn('Stamp Reviewed', 'ab527-btn--act', function () { runPageAction(item.slug, 'stamp_reviewed_today'); }));
            acts.appendChild(btn('Edit', 'ab527-btn--info ab527-btn--act', function () { selectPage(item); }));
            var liveLink = el('a', 'ab527-btn ab527-btn--act', 'Open ↗');
            liveLink.href = item.public_href;
            liveLink.target = '_blank';
            liveLink.rel = 'noopener noreferrer';
            acts.appendChild(liveLink);
            acts.appendChild(btn('Duplicate', 'ab527-btn--act', function () { runPageAction(item.slug, 'duplicate_page'); }));
            acts.appendChild(btn('Trash', 'ab527-btn--danger ab527-btn--act', function () { runPageAction(item.slug, 'trash_page'); }));
          }
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      split.appendChild(buildPageComposer());
      frag.appendChild(split);
      return frag;
    }

    function buildPageComposer() {
      var d = state.activePageDraft;
      var card = el('div', 'ab527-card ab527-sticky');
      var head = el('div', 'ab527-head');
      head.appendChild(el('h3', '', d.id ? ('Edit Charter / Policy: ' + d.slug) : 'Create Institutional / Legal Page'));
      var hRight = el('div', 'ab527-group');
      if (state.pageDirty) hRight.appendChild(el('span', 'ab527-pill ab527-pill--warn', 'Unsaved'));
      if (d.id) hRight.appendChild(btn('+ New Page', 'ab527-btn--sm', function () { selectPage(null); }));
      head.appendChild(hRight);
      card.appendChild(head);

      // Responsive Live Preview
      var prevShell = el('div', 'ab527-preview-shell');
      var prevBar = el('div', 'ab527-preview-bar');
      prevBar.appendChild(el('span', 'ab527-muted', 'Live /about/ Document Preview'));
      var pBtns = el('div', 'ab527-group');
      pBtns.appendChild(btn('Desktop', 'ab527-btn--sm' + (state.previewDevice === 'desktop' ? ' is-active' : ''), function () { state.previewDevice = 'desktop'; draw(); }));
      pBtns.appendChild(btn('Mobile 390px', 'ab527-btn--sm' + (state.previewDevice === 'mobile' ? ' is-active' : ''), function () { state.previewDevice = 'mobile'; draw(); }));
      pBtns.appendChild(btn('EN', 'ab527-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), function () { state.previewLang = 'en'; draw(); }));
      pBtns.appendChild(btn('ଓଡ଼ିଆ', 'ab527-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), function () { state.previewLang = 'or'; draw(); }));
      pBtns.appendChild(btn('Light', 'ab527-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), function () { state.previewTheme = 'light'; draw(); }));
      pBtns.appendChild(btn('Dark', 'ab527-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), function () { state.previewTheme = 'dark'; draw(); }));
      prevBar.appendChild(pBtns);
      prevShell.appendChild(prevBar);

      var stage = el('div', 'ab527-preview-stage' + (state.previewDevice === 'mobile' ? ' is-mobile' : ''));
      var pCard = el('div', 'ab527-preview-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
      var pPills = el('div', 'ab527-meta-pills');
      pPills.appendChild(el('span', 'ab527-pill ab527-pill--info', d.doc_type_label || 'Institutional Charter'));
      pPills.appendChild(el('span', 'ab527-pill', (d.version_tag || 'v2.0 · 2026') + ' · Effective ' + (d.effective_date || '2026-01-01')));
      if (Number(d.show_3step_badge) === 1) pPills.appendChild(el('span', 'ab527-pill ab527-pill--ok', '✓ 3-Step .gov.in Verified'));
      pCard.appendChild(pPills);

      var pvTitle = state.previewLang === 'or' ? (d.title_or || d.title_en) : d.title_en;
      var pvBody = state.previewLang === 'or' ? (d.body_or || d.summary_or || d.body_en) : (d.body_en || d.summary_en);
      pCard.appendChild(el('h4', '', pvTitle || 'Untitled Institutional Document'));
      pCard.appendChild(el('p', '', (pvBody || 'Enter charter or legal policy body below…').slice(0, 260)));

      if (Number(d.show_non_govt_banner) === 1) {
        pCard.appendChild(el('div', 'ab527-preview-banner', state.previewLang === 'or'
          ? (state.portalConfig.non_govt_disclaimer_or || 'ଅଣ-ସରକାରୀ ପୋର୍ଟାଲ୍ ଘୋଷଣା — ସର୍ବଦା .gov.in ଯାଞ୍ଚ କରନ୍ତୁ।')
          : (state.portalConfig.non_govt_disclaimer_en || 'Non-Government Portal Notice — Always verify on official .gov.in portals.')));
      }
      stage.appendChild(pCard);
      prevShell.appendChild(stage);
      card.appendChild(prevShell);

      // Native Form
      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        savePage();
      });

      var grid = el('div', 'ab527-form-grid');
      function markDirty() { state.pageDirty = true; }

      function addIn(label, val, full, type, onCh, ph) {
        var f = el('div', 'ab527-field' + (full ? ' ab527-field--full' : ''));
        f.appendChild(el('label', '', label));
        var inp = el('input', 'ab527-input');
        inp.type = type || 'text';
        inp.value = val || '';
        if (ph) inp.placeholder = ph;
        inp.addEventListener('input', function () { onCh(inp.value); markDirty(); });
        f.appendChild(inp);
        grid.appendChild(f);
      }

      function addSel(label, val, opts, onCh) {
        var f = el('div', 'ab527-field');
        f.appendChild(el('label', '', label));
        var s = el('select', 'ab527-select');
        opts.forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (String(val) === String(o[0])) op.selected = true;
          s.appendChild(op);
        });
        s.addEventListener('change', function () { onCh(s.value); markDirty(); draw(); });
        f.appendChild(s);
        grid.appendChild(f);
      }

      function addTa(label, val, onCh, ph) {
        var f = el('div', 'ab527-field ab527-field--full');
        f.appendChild(el('label', '', label));
        var ta = el('textarea', 'ab527-textarea');
        ta.value = val || '';
        if (ph) ta.placeholder = ph;
        ta.addEventListener('input', function () { onCh(ta.value); markDirty(); });
        f.appendChild(ta);
        grid.appendChild(f);
      }

      addIn('Title (English) *', d.title_en, true, 'text', function (v) { d.title_en = v; }, 'e.g., Editorial Policy & Fact-Checking');
      addIn('Title (ଓଡ଼ିଆ — Odia)', d.title_or, true, 'text', function (v) { d.title_or = v; }, 'ଓଡ଼ିଆ ଶୀର୍ଷକ');
      addIn('Route Slug', d.slug, false, 'text', function (v) { d.slug = v; }, 'editorial-policy');
      addSel('Document Type', d.doc_type_label, DOC_TYPES.map(function (t) { return [t, t]; }), function (v) { d.doc_type_label = v; });
      addSel('Publication Status', d.status || 'published', [['published', 'Published Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled']], function (v) { d.status = v; });
      addIn('Version Tag', d.version_tag, false, 'text', function (v) { d.version_tag = v; }, 'v2.0 · 2026');
      addIn('Effective Date', d.effective_date, false, 'date', function (v) { d.effective_date = v; });
      addIn('Last Reviewed Date', d.last_reviewed_at, false, 'date', function (v) { d.last_reviewed_at = v; });
      addIn('L1 Pillar (3-Layer Hierarchy)', d.l1_pillar, false, 'text', function (v) { d.l1_pillar = v; }, 'Institutional Identity / Legal & Trust');
      addIn('L2 Section', d.l2_section, false, 'text', function (v) { d.l2_section = v; }, 'Verification & Corrections');
      addIn('L3 Document Format', d.l3_format, true, 'text', function (v) { d.l3_format = v; }, 'Institutional Charter / Legal Policy');

      addTa('Summary (English)', d.summary_en, function (v) { d.summary_en = v; }, 'Concise English summary for SEO & header card...');
      addTa('Summary (ଓଡ଼ିଆ)', d.summary_or, function (v) { d.summary_or = v; }, 'ସଂକ୍ଷିପ୍ତ ଓଡ଼ିଆ ସାରାଂଶ...');
      addTa('Full Charter / Legal Policy Body (English)', d.body_en, function (v) { d.body_en = v; }, 'Full policy or institutional charter text in English...');
      addTa('Full Charter / Legal Policy Body (ଓଡ଼ିଆ)', d.body_or, function (v) { d.body_or = v; }, 'ସମ୍ପୂର୍ଣ୍ଣ ନୀତି ବିବରଣୀ ଓଡ଼ିଆରେ...');
      addTa('Official .gov.in Reference URLs (one per line)', d.official_refs_csv, function (v) { d.official_refs_csv = v; }, 'https://odisha.gov.in\nhttps://opsc.gov.in');

      var fFlags = el('div', 'ab527-field ab527-field--full');
      var fGrp = el('div', 'ab527-group');
      [
        ['Show Non-Govt & Anti-Scam Banner', 'show_non_govt_banner'],
        ['Show 3-Step .gov.in Verification Badge', 'show_3step_badge'],
        ['Pin / Feature Page', 'is_pinned']
      ].forEach(function (pair) {
        var lb = el('label', 'ab527-check-inline');
        var c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = Number(d[pair[1]]) === 1;
        c.addEventListener('change', function () { d[pair[1]] = c.checked ? 1 : 0; markDirty(); draw(); });
        lb.appendChild(c);
        lb.appendChild(document.createTextNode(pair[0]));
        fGrp.appendChild(lb);
      });
      fFlags.appendChild(fGrp);
      grid.appendChild(fFlags);

      form.appendChild(grid);

      var foot = el('div', 'ab527-composer-foot');
      foot.appendChild(el('span', 'ab527-muted', 'Shortcut: Ctrl+S · Auto-saves 5-version snapshot & purges cache'));
      foot.appendChild(btn(d.id ? 'Save Page Live' : 'Publish New Page', 'ab527-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);

      // 5-Version Rollback History
      if (state.revisions.length) {
        var rList = el('div', 'ab527-rev-list');
        rList.appendChild(el('strong', 'ab527-muted', 'Revision Snapshots (5-Version Rollback):'));
        state.revisions.forEach(function (rv) {
          var ri = el('div', 'ab527-rev-item');
          ri.appendChild(el('span', '', rv.label + ' · ' + fmtUtcTime(rv.created_at)));
          ri.appendChild(btn('Rollback', 'ab527-btn--sm', function () {
            if (!window.confirm('Restore page "' + d.slug + '" to snapshot "' + rv.label + '"?')) return;
            apiPost({ action: 'rollback_revision', revision_id: rv.id }).then(function () {
              toast('Restored page from revision snapshot.', 'ok');
              loadData(false);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          rList.appendChild(ri);
        });
        card.appendChild(rList);
      }

      return card;
    }

    // -----------------------------------------------------------------------
    // TAB 2: 3-LAYER INSTITUTIONAL HIERARCHY (18)
    // -----------------------------------------------------------------------
    function buildHierarchyTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'ab527-card ab527-filters');
      var pRow = el('div', 'ab527-pill-row');
      [
        ['all', 'All Levels (' + state.hierarchyNodes.length + ')'],
        ['1', 'L1 Pillars (' + state.hierarchyNodes.filter(function (n) { return Number(n.level) === 1; }).length + ')'],
        ['2', 'L2 Sections (' + state.hierarchyNodes.filter(function (n) { return Number(n.level) === 2; }).length + ')'],
        ['3', 'L3 Formats (' + state.hierarchyNodes.filter(function (n) { return Number(n.level) === 3; }).length + ')']
      ].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], 'ab527-btn--sm' + (state.taxLevelFilter === pair[0] ? ' is-active' : ''), function () {
          state.taxLevelFilter = pair[0];
          draw();
        }));
      });
      bar.appendChild(pRow);
      frag.appendChild(bar);

      var split = el('div', 'ab527-split');
      var listCol = el('div', 'ab527-list');
      var nodeMap = {};
      state.hierarchyNodes.forEach(function (n) { nodeMap[n.id] = n.title_en; });

      var rows = state.hierarchyNodes.filter(function (n) {
        return state.taxLevelFilter === 'all' || String(n.level) === state.taxLevelFilter;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'ab527-empty', 'No hierarchy nodes for this level.'));
      } else {
        rows.forEach(function (n) {
          var row = el('article', 'ab527-row' + (state.activeTaxDraft.id === n.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'ab527-row__title', (n.icon ? n.icon + ' ' : '') + n.title_en + (n.title_or ? ' · ' + n.title_or : '')));
          var pills = el('div', 'ab527-meta-pills');
          pills.appendChild(el('span', 'ab527-pill ab527-pill--info', 'Level L' + n.level));
          if (n.parent_id && nodeMap[n.parent_id]) pills.appendChild(el('span', 'ab527-pill', 'Parent: ' + nodeMap[n.parent_id]));
          pills.appendChild(el('span', 'ab527-pill', 'Order #' + (n.sort_order || 100)));
          pills.appendChild(el('span', 'ab527-pill ' + (Number(n.is_published) === 1 ? 'ab527-pill--ok' : 'ab527-pill--warn'), Number(n.is_published) === 1 ? 'LIVE' : 'HIDDEN'));
          row.appendChild(pills);

          var acts = el('div', 'ab527-row__acts');
          acts.appendChild(btn('Edit Node', 'ab527-btn--info ab527-btn--act', function () {
            state.activeTaxDraft = Object.assign({}, n, { parent_id: n.parent_id || '' });
            draw();
          }));
          acts.appendChild(btn('Delete', 'ab527-btn--danger ab527-btn--act', function () {
            if (!window.confirm('Delete hierarchy node "' + n.title_en + '"?')) return;
            apiPost({ action: 'delete_hierarchy_node', id: n.id }).then(function () {
              toast('Hierarchy node deleted.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Taxonomy Node Composer
      var td = state.activeTaxDraft;
      var card = el('div', 'ab527-card ab527-sticky');
      var head = el('div', 'ab527-head');
      head.appendChild(el('h3', '', td.id ? 'Edit Hierarchy Node' : 'Add 3-Layer Hierarchy Node'));
      if (td.id) head.appendChild(btn('+ New Node', 'ab527-btn--sm', function () { state.activeTaxDraft = emptyTaxDraft(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_hierarchy_node', node: td }).then(function () {
          toast('Saved 3-Layer Institutional Hierarchy node.', 'ok');
          state.activeTaxDraft = emptyTaxDraft();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'ab527-form-grid');
      var fLvl = el('div', 'ab527-field');
      fLvl.appendChild(el('label', '', 'Hierarchy Tier'));
      var sLvl = el('select', 'ab527-select');
      [['1', 'L1 Pillar'], ['2', 'L2 Section'], ['3', 'L3 Document Format']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (String(td.level) === o[0]) op.selected = true;
        sLvl.appendChild(op);
      });
      sLvl.addEventListener('change', function () { td.level = Number(sLvl.value); draw(); });
      fLvl.appendChild(sLvl);
      g.appendChild(fLvl);

      var fPar = el('div', 'ab527-field');
      fPar.appendChild(el('label', '', 'Parent Node (for L2/L3)'));
      var sPar = el('select', 'ab527-select');
      var pNone = el('option', '', 'None (Top-Level L1)');
      pNone.value = '';
      sPar.appendChild(pNone);
      state.hierarchyNodes.filter(function (x) { return Number(x.level) < Number(td.level || 1); }).forEach(function (x) {
        var op = el('option', '', 'L' + x.level + ' · ' + x.title_en);
        op.value = x.id;
        if (String(td.parent_id || '') === String(x.id)) op.selected = true;
        sPar.appendChild(op);
      });
      sPar.addEventListener('change', function () { td.parent_id = sPar.value; });
      fPar.appendChild(sPar);
      g.appendChild(fPar);

      function tIn(lbl, val, full, type, onCh) {
        var f = el('div', 'ab527-field' + (full ? ' ab527-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'ab527-input');
        i.type = type || 'text';
        i.value = val == null ? '' : String(val);
        i.addEventListener('input', function () { onCh(type === 'number' ? Number(i.value || 0) : i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }
      tIn('Node Title (English) *', td.title_en, true, 'text', function (v) { td.title_en = v; });
      tIn('Node Title (ଓଡ଼ିଆ)', td.title_or, true, 'text', function (v) { td.title_or = v; });
      tIn('Icon Emoji', td.icon, false, 'text', function (v) { td.icon = v; });
      tIn('Sort Order', td.sort_order, false, 'number', function (v) { td.sort_order = v; });
      tIn('Subtitle / Description', td.subtitle_en, true, 'text', function (v) { td.subtitle_en = v; });

      form.appendChild(g);
      var foot = el('div', 'ab527-composer-foot');
      foot.appendChild(el('span', 'ab527-muted', 'Powers E-E-A-T taxonomy tree on /about/'));
      foot.appendChild(btn(td.id ? 'Update Node' : 'Add Hierarchy Node', 'ab527-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 3: VERIFIED OFFICIAL PORTALS REGISTRY (11+)
    // -----------------------------------------------------------------------
    function buildPortalsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'ab527-card ab527-filters');
      var topRow = el('div', 'ab527-head');
      var pRow = el('div', 'ab527-pill-row');
      ['all'].concat(PORTAL_SECTORS).forEach(function (sec) {
        pRow.appendChild(btn(sec === 'all' ? ('All Sectors (' + state.verifiedPortals.length + ')') : sec, 'ab527-btn--sm' + (state.portalSectorFilter === sec ? ' is-active' : ''), function () {
          state.portalSectorFilter = sec;
          draw();
        }));
      });
      topRow.appendChild(pRow);
      topRow.appendChild(btn(state.checkingLinks ? 'Verifying…' : 'Verify All .gov.in Portals', 'ab527-btn--primary ab527-btn--sm', runVerifyLinks, { disabled: state.checkingLinks }));
      bar.appendChild(topRow);

      var sIn = el('input', 'ab527-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search verified authority name, .gov.in URL, or purpose...';
      sIn.value = state.portalSearch;
      sIn.addEventListener('input', function () { state.portalSearch = sIn.value; draw(); });
      bar.appendChild(sIn);
      frag.appendChild(bar);

      var split = el('div', 'ab527-split');
      var listCol = el('div', 'ab527-list');
      var q = state.portalSearch.trim().toLowerCase();
      var rows = state.verifiedPortals.filter(function (pt) {
        if (state.portalSectorFilter !== 'all' && pt.sector !== state.portalSectorFilter) return false;
        if (q) {
          var hay = [pt.authority_name_en, pt.authority_name_or, pt.official_url, pt.sector, pt.purpose_en].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'ab527-empty', 'No official portals match the active filter.'));
      } else {
        rows.forEach(function (pt) {
          var row = el('article', 'ab527-row' + (state.activePortalDraft.id === pt.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'ab527-row__title', pt.authority_name_en));
          row.appendChild(el('p', 'ab527-row__sub', pt.official_url + (pt.purpose_en ? ' — ' + pt.purpose_en : '')));

          var pills = el('div', 'ab527-meta-pills');
          pills.appendChild(el('span', 'ab527-pill ab527-pill--info', pt.sector || 'Odisha State'));
          pills.appendChild(el('span', 'ab527-pill ab527-pill--ok', pt.domain_badge || '.gov.in'));
          var chk = state.linkCheckResults[pt.id];
          if (chk) {
            pills.appendChild(el('span', 'ab527-pill ' + (chk.ok ? 'ab527-pill--ok' : 'ab527-pill--err'), 'HTTP ' + chk.status + ' · ' + chk.ms + 'ms'));
          }
          row.appendChild(pills);

          var acts = el('div', 'ab527-row__acts');
          acts.appendChild(btn('Edit', 'ab527-btn--info ab527-btn--act', function () {
            state.activePortalDraft = Object.assign({}, pt);
            draw();
          }));
          var openA = el('a', 'ab527-btn ab527-btn--act', 'Open Portal ↗');
          openA.href = pt.official_url;
          openA.target = '_blank';
          openA.rel = 'noopener noreferrer';
          acts.appendChild(openA);
          acts.appendChild(btn('Delete', 'ab527-btn--danger ab527-btn--act', function () {
            if (!window.confirm('Remove "' + pt.authority_name_en + '" from the Verified Registry?')) return;
            apiPost({ action: 'delete_verified_portal', id: pt.id }).then(function () {
              toast('Portal removed from registry.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Portal Composer
      var pd = state.activePortalDraft;
      var card = el('div', 'ab527-card ab527-sticky');
      var head = el('div', 'ab527-head');
      head.appendChild(el('h3', '', pd.id ? 'Edit Verified Official Portal' : 'Add Verified .gov.in Source'));
      if (pd.id) head.appendChild(btn('+ New Source', 'ab527-btn--sm', function () { state.activePortalDraft = emptyPortalDraft(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_verified_portal', portal: pd }).then(function () {
          toast('Verified official source saved live.', 'ok');
          state.activePortalDraft = emptyPortalDraft();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'ab527-form-grid');
      var fSec = el('div', 'ab527-field');
      fSec.appendChild(el('label', '', 'Sector'));
      var sSec = el('select', 'ab527-select');
      PORTAL_SECTORS.forEach(function (sec) {
        var op = el('option', '', sec);
        op.value = sec;
        if (pd.sector === sec) op.selected = true;
        sSec.appendChild(op);
      });
      sSec.addEventListener('change', function () { pd.sector = sSec.value; });
      fSec.appendChild(sSec);
      g.appendChild(fSec);

      function pIn(lbl, val, full, type, onCh, ph) {
        var f = el('div', 'ab527-field' + (full ? ' ab527-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'ab527-input');
        i.type = type || 'text';
        i.value = val == null ? '' : String(val);
        if (ph) i.placeholder = ph;
        i.addEventListener('input', function () { onCh(type === 'number' ? Number(i.value || 0) : i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      pIn('Domain Badge', pd.domain_badge, false, 'text', function (v) { pd.domain_badge = v; }, '.gov.in');
      pIn('Authority Name (English) *', pd.authority_name_en, true, 'text', function (v) { pd.authority_name_en = v; }, 'e.g., Odisha Staff Selection Commission (OSSC)');
      pIn('Authority Name (ଓଡ଼ିଆ)', pd.authority_name_or, true, 'text', function (v) { pd.authority_name_or = v; });
      pIn('Official HTTPS URL *', pd.official_url, true, 'url', function (v) { pd.official_url = v; }, 'https://ossc.gov.in');
      pIn('Purpose / Scope', pd.purpose_en, true, 'text', function (v) { pd.purpose_en = v; }, 'Group B & C State Recruitment Notices');
      pIn('Helpline Info', pd.helpline_info, false, 'text', function (v) { pd.helpline_info = v; });
      pIn('Sort Order', pd.sort_order, false, 'number', function (v) { pd.sort_order = v; });

      form.appendChild(g);
      var foot = el('div', 'ab527-composer-foot');
      foot.appendChild(el('span', 'ab527-muted', 'Powers CSOdisha 3-Step Verification registry'));
      foot.appendChild(btn(pd.id ? 'Update Portal' : 'Add Official Portal', 'ab527-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 4: CONTACT, PARTNERSHIP & GRIEVANCE INBOX (CSO-G*)
    // -----------------------------------------------------------------------
    function buildGrievancesTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'ab527-card ab527-filters');
      var pRow = el('div', 'ab527-pill-row');
      [['all', 'All Tickets (' + state.grievances.length + ')'], ['open', 'Open / In Review'], ['resolved', 'Resolved / Closed']].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], 'ab527-btn--sm' + (state.grievFilter === pair[0] ? ' is-active' : ''), function () {
          state.grievFilter = pair[0];
          draw();
        }));
      });
      bar.appendChild(pRow);
      frag.appendChild(bar);

      var split = el('div', 'ab527-split');
      var listCol = el('div', 'ab527-list');
      var rows = state.grievances.filter(function (g) {
        var st = String(g.status || '').toLowerCase();
        if (state.grievFilter === 'open') return !['resolved', 'closed', 'archived'].includes(st);
        if (state.grievFilter === 'resolved') return ['resolved', 'closed', 'archived'].includes(st);
        return true;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'ab527-empty', 'No CSO-G* contact, partnership, or grievance tickets in this queue.'));
      } else {
        rows.forEach(function (g) {
          var isSel = state.activeGriev && state.activeGriev.id === g.id && state.activeGriev.source_table === g.source_table;
          var row = el('article', 'ab527-row' + (isSel ? ' is-selected' : ''));
          row.appendChild(el('h4', 'ab527-row__title', g.ticket_code + ' · ' + g.subject));
          row.appendChild(el('p', 'ab527-row__sub', (g.details || '').slice(0, 150)));
          var pills = el('div', 'ab527-meta-pills');
          pills.appendChild(el('span', 'ab527-pill ' + (g.priority === 'urgent' ? 'ab527-pill--err' : 'ab527-pill--info'), 'Priority: ' + String(g.priority || 'normal').toUpperCase()));
          pills.appendChild(el('span', 'ab527-pill ' + (['resolved', 'closed'].includes(g.status) ? 'ab527-pill--ok' : 'ab527-pill--warn'), String(g.status || 'acknowledged').toUpperCase()));
          pills.appendChild(el('span', 'ab527-pill', g.category));
          pills.appendChild(el('span', 'ab527-pill ' + (Number(g.sla_days_left) <= 3 ? 'ab527-pill--err' : ''), '15-Day SLA: ' + g.sla_days_left + 'd left'));
          row.appendChild(pills);

          var acts = el('div', 'ab527-row__acts');
          acts.appendChild(btn('Inspect & Resolve', 'ab527-btn--info ab527-btn--act', function () {
            state.activeGriev = Object.assign({}, g);
            draw();
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      var insp = el('div', 'ab527-card ab527-sticky');
      if (!state.activeGriev) {
        insp.appendChild(el('div', 'ab527-empty', 'Select a CSO-G* ticket to review IT Rules / DPDP SLA and send an official resolution note.'));
      } else {
        var ag = state.activeGriev;
        insp.appendChild(el('h3', '', ag.ticket_code + ' — Grievance Officer Inspector'));
        insp.appendChild(el('p', 'ab527-row__sub', 'Sender: ' + ag.sender_name + (ag.sender_email ? ' (' + ag.sender_email + ')' : '') + ' · Category: ' + ag.category));
        if (ag.target_url) insp.appendChild(el('p', 'ab527-row__sub', 'Target URL: ' + ag.target_url));
        insp.appendChild(el('p', 'ab527-row__sub', ag.details || ''));

        var form = document.createElement('form');
        form.setAttribute('data-cso-native-actions', '1');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({
            action: 'save_grievance',
            source_table: ag.source_table,
            id: ag.id,
            status: ag.status,
            priority: ag.priority,
            resolution_note: ag.admin_response || ''
          }).then(function () {
            toast('Grievance resolution saved.', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        });

        var gg = el('div', 'ab527-form-grid');
        var fPr = el('div', 'ab527-field');
        fPr.appendChild(el('label', '', 'Priority'));
        var sPr = el('select', 'ab527-select');
        [['urgent', 'Urgent (IT Rules / DPDP)'], ['normal', 'Normal'], ['low', 'Low']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (ag.priority === o[0]) op.selected = true;
          sPr.appendChild(op);
        });
        sPr.addEventListener('change', function () { ag.priority = sPr.value; });
        fPr.appendChild(sPr);
        gg.appendChild(fPr);

        var fSt = el('div', 'ab527-field');
        fSt.appendChild(el('label', '', 'Ticket Status'));
        var sSt = el('select', 'ab527-select');
        [['acknowledged', 'Open / Acknowledged'], ['in-review', 'In Review'], ['resolved', 'Resolved'], ['closed', 'Closed']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (ag.status === o[0]) op.selected = true;
          sSt.appendChild(op);
        });
        sSt.addEventListener('change', function () { ag.status = sSt.value; });
        fSt.appendChild(sSt);
        gg.appendChild(fSt);

        var fNote = el('div', 'ab527-field ab527-field--full');
        fNote.appendChild(el('label', '', 'Official Resolution Note'));
        var ta = el('textarea', 'ab527-textarea');
        ta.value = ag.admin_response || '';
        ta.addEventListener('input', function () { ag.admin_response = ta.value; });
        fNote.appendChild(ta);
        gg.appendChild(fNote);
        form.appendChild(gg);

        var foot = el('div', 'ab527-composer-foot');
        if (ag.source_table === 'grievance_tickets') {
          foot.appendChild(btn('Trash Ticket', 'ab527-btn--danger ab527-btn--sm', function () {
            if (!window.confirm('Soft-delete ticket ' + ag.ticket_code + '?')) return;
            apiPost({ action: 'save_grievance', id: ag.id, op: 'trash_grievance' }).then(function () {
              toast('Ticket moved to trash.', 'ok');
              state.activeGriev = null;
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
        }
        foot.appendChild(btn('Save Resolution', 'ab527-btn--primary', null, { type: 'submit' }));
        form.appendChild(foot);
        insp.appendChild(form);
      }
      split.appendChild(insp);
      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 5: ALL 7 ABOUT DROPDOWN ROUTES, E-E-A-T IDENTITY & SEO SITEMAPS
    // -----------------------------------------------------------------------
    function buildRoutesAndSeoTab() {
      var grid = el('div', 'ab527-grid-2');
      var cfg = state.portalConfig;
      var routes = Array.isArray(cfg.dropdown_routes) ? cfg.dropdown_routes : [];

      var leftCard = el('div', 'ab527-card');
      leftCard.appendChild(el('h3', '', 'All 7 Live About ▾ Dropdown Routes & E-E-A-T Identity'));
      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_portal_config', config: cfg }).then(function () {
          toast('Saved About ▾ dropdown routes, Grievance Officer identity & disclaimer.', 'ok');
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var rList = el('div', 'ab527-list');
      routes.forEach(function (rt, idx) {
        var rr = el('div', 'ab527-route-row');
        var cbEn = document.createElement('input');
        cbEn.type = 'checkbox';
        cbEn.checked = rt.enabled !== false;
        cbEn.addEventListener('change', function () { rt.enabled = cbEn.checked; });
        rr.appendChild(cbEn);

        var inEn = el('input', 'ab527-input');
        inEn.value = rt.label_en || '';
        inEn.addEventListener('input', function () { rt.label_en = inEn.value; });
        rr.appendChild(inEn);

        var inOr = el('input', 'ab527-input');
        inOr.value = rt.label_or || '';
        inOr.addEventListener('input', function () { rt.label_or = inOr.value; });
        rr.appendChild(inOr);

        var mv = el('div', 'ab527-group');
        mv.appendChild(btn('↑', 'ab527-btn--act', function () {
          if (idx === 0) return;
          var tmp = routes[idx - 1]; routes[idx - 1] = routes[idx]; routes[idx] = tmp;
          routes.forEach(function (x, i) { x.sort_order = i + 1; });
          draw();
        }, { disabled: idx === 0 }));
        mv.appendChild(btn('↓', 'ab527-btn--act', function () {
          if (idx >= routes.length - 1) return;
          var tmp = routes[idx + 1]; routes[idx + 1] = routes[idx]; routes[idx] = tmp;
          routes.forEach(function (x, i) { x.sort_order = i + 1; });
          draw();
        }, { disabled: idx >= routes.length - 1 }));
        rr.appendChild(mv);
        rList.appendChild(rr);
      });
      form.appendChild(rList);

      var fg = el('div', 'ab527-form-grid');
      function cIn(lbl, val, full, onCh) {
        var f = el('div', 'ab527-field' + (full ? ' ab527-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'ab527-input');
        i.value = val || '';
        i.addEventListener('input', function () { onCh(i.value); });
        f.appendChild(i);
        fg.appendChild(f);
      }
      cIn('Editor / Institutional Desk Name', cfg.editor_desk_name, false, function (v) { cfg.editor_desk_name = v; });
      cIn('Official Contact Email', cfg.official_email, false, function (v) { cfg.official_email = v; });
      cIn('Grievance Officer Designation / Name', cfg.grievance_officer_name, false, function (v) { cfg.grievance_officer_name = v; });
      cIn('Grievance Officer Email', cfg.grievance_officer_email, false, function (v) { cfg.grievance_officer_email = v; });

      var fDiscEn = el('div', 'ab527-field ab527-field--full');
      fDiscEn.appendChild(el('label', '', 'Non-Govt Affiliation & Anti-Scam Disclaimer (English)'));
      var taEn = el('textarea', 'ab527-textarea');
      taEn.value = cfg.non_govt_disclaimer_en || '';
      taEn.addEventListener('input', function () { cfg.non_govt_disclaimer_en = taEn.value; });
      fDiscEn.appendChild(taEn);
      fg.appendChild(fDiscEn);

      var fDiscOr = el('div', 'ab527-field ab527-field--full');
      fDiscOr.appendChild(el('label', '', 'Non-Govt Affiliation & Anti-Scam Disclaimer (ଓଡ଼ିଆ)'));
      var taOr = el('textarea', 'ab527-textarea');
      taOr.value = cfg.non_govt_disclaimer_or || '';
      taOr.addEventListener('input', function () { cfg.non_govt_disclaimer_or = taOr.value; });
      fDiscOr.appendChild(taOr);
      fg.appendChild(fDiscOr);
      form.appendChild(fg);

      var foot = el('div', 'ab527-composer-foot');
      foot.appendChild(el('span', 'ab527-muted', 'Syncs all 7 /about/* routes & Organization E-E-A-T JSON-LD'));
      foot.appendChild(btn('Save Identity & Routes', 'ab527-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      leftCard.appendChild(form);
      grid.appendChild(leftCard);

      // Right Card: SEO Readiness, IndexNow & Backup
      var rightCard = el('div', 'ab527-card');
      rightCard.appendChild(el('h3', '', '2026 AboutPage + Organization E-E-A-T SEO & Config Backup'));
      rightCard.appendChild(el('p', 'ab527-row__sub', 'Live /api/public/about-live and /about/* pages emit active 2026 AboutPage, WebPage, Organization (publishingPrinciples, correctionsPolicy, verificationFactCheckingPolicy, contactPoint) and BreadcrumbList JSON-LD with zero retired FAQPage/HowTo schemas.'));

      var avgSeo = state.pages.length ? Math.round(state.pages.reduce(function (s, p) { return s + Number(p.seoScore || 0); }, 0) / state.pages.length) : 100;
      var sPills = el('div', 'ab527-meta-pills');
      sPills.appendChild(el('span', 'ab527-pill ab527-pill--ok', 'Avg SEO Score: ' + avgSeo + '%'));
      sPills.appendChild(el('span', 'ab527-pill ab527-pill--ok', 'AboutPage + Organization + BreadcrumbList'));
      sPills.appendChild(el('span', 'ab527-pill ab527-pill--info', state.verifiedPortals.length + ' Verified .gov.in Sources'));
      sPills.appendChild(el('span', 'ab527-pill', '15-Day IT Rules / DPDP SLA'));
      rightCard.appendChild(sPills);

      var sLinks = el('div', 'ab527-group');
      var smA = el('a', 'ab527-btn ab527-btn--sm', 'Open /sitemap.xml ↗');
      smA.href = '/sitemap.xml';
      smA.target = '_blank';
      smA.rel = 'noopener noreferrer';
      sLinks.appendChild(smA);

      var fdA = el('a', 'ab527-btn ab527-btn--sm', 'Open /feed.xml ↗');
      fdA.href = '/feed.xml';
      fdA.target = '_blank';
      fdA.rel = 'noopener noreferrer';
      sLinks.appendChild(fdA);

      sLinks.appendChild(btn('Ping IndexNow for About & Legal URLs', 'ab527-btn--primary ab527-btn--sm', function () {
        apiPost({ action: 'ping_indexing' }).then(function (res) {
          state.indexNowResult = res;
          toast('IndexNow pinged for ' + res.urlCount + ' About & Legal URLs (' + res.indexNow.status + ').', 'ok');
          draw();
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      rightCard.appendChild(sLinks);

      if (state.indexNowResult) {
        rightCard.appendChild(el('p', 'ab527-row__sub', 'Last IndexNow ping: ' + state.indexNowResult.urlCount + ' routes · ' + state.indexNowResult.indexNow.status + ' at ' + fmtUtcTime(state.indexNowResult.indexNow.pingedAt)));
      }

      var bkp = el('div', 'ab527-group');
      bkp.appendChild(btn('Export Config JSON', 'ab527-btn--sm', function () {
        apiPost({ action: 'export_config' }).then(function (res) {
          var blob = new Blob([JSON.stringify(res.portalConfig, null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'csodisha-about-legal-config.json';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
          toast('Exported About & Legal Studio config JSON.', 'ok');
        }).catch(function (err) { toast(err.message, 'err'); });
      }));

      var fIn = document.createElement('input');
      fIn.type = 'file';
      fIn.accept = 'application/json';
      fIn.className = 'ab527-file-hidden';
      fIn.addEventListener('change', function () {
        var f = fIn.files && fIn.files[0];
        if (!f) return;
        f.text().then(function (txt) {
          return apiPost({ action: 'import_config', config: JSON.parse(txt) });
        }).then(function () {
          toast('Imported About & Legal Studio config JSON.', 'ok');
          loadData(true);
        }).catch(function (err) { toast('Invalid JSON: ' + err.message, 'err'); });
      });
      bkp.appendChild(fIn);
      bkp.appendChild(btn('Import Config JSON', 'ab527-btn--sm', function () { fIn.click(); }));
      rightCard.appendChild(bkp);

      grid.appendChild(rightCard);
      return grid;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'ab527-wrap');
      wrap.appendChild(buildTopBar());

      if (state.error) {
        var errBox = el('div', 'ab527-card');
        errBox.appendChild(el('strong', '', 'Unable to load About & Legal Studio: ' + state.error));
        wrap.appendChild(errBox);
        root.appendChild(wrap);
        return;
      }

      wrap.appendChild(buildKpiStrip());
      wrap.appendChild(buildTabs());

      if (state.loading && !state.pages.length) {
        wrap.appendChild(el('div', 'ab527-empty', 'Loading live D1 institutional charters, 3-layer hierarchy (18), verified .gov.in registry (11) & CSO-G* tickets…'));
      } else if (state.tab === 'pages') {
        wrap.appendChild(buildPagesTab());
      } else if (state.tab === 'hierarchy') {
        wrap.appendChild(buildHierarchyTab());
      } else if (state.tab === 'portals') {
        wrap.appendChild(buildPortalsTab());
      } else if (state.tab === 'grievances') {
        wrap.appendChild(buildGrievancesTab());
      } else {
        wrap.appendChild(buildRoutesAndSeoTab());
      }

      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOAboutStudioV527 = { render: render };
})();

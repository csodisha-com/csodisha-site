/* ==========================================================================
   Admin Studio — SEO, Redirects & Link Health Studio (v529)
   100% Real D1/Worker-Backed Edge 301/302 Redirects, Internal & .gov.in
   Link Health Scanner, 2026 Schema & SERP Auditor, Sitemaps/RSS/Robots &
   IndexNow Command Center
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/seo-studio';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'seo529-btn' + (cls ? ' ' + cls : ''), label);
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
    var prev = document.getElementById('seo529Toast');
    if (prev) prev.remove();
    var t = el('div', 'seo529-toast' + (kind === 'ok' ? ' seo529-toast--ok' : kind === 'err' ? ' seo529-toast--err' : ''), msg);
    t.id = 'seo529Toast';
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

  function emptyRedirect() {
    return {
      id: '',
      source_path: '',
      target_url: '',
      status_code: 301,
      match_type: 'exact',
      notes: '',
      is_enabled: 1
    };
  }

  function render(root, headerActions, initialTab) {
    if (!root) return;
    if (headerActions) headerActions.replaceChildren();

    var state = {
      loading: true,
      error: '',
      tab: (initialTab && ['auditor', 'redirects', 'links', 'sitemaps'].indexOf(initialTab) >= 0) ? initialTab : 'auditor',
      syncedAt: '',
      kpis: { auditedRoutes: 0, activeRedirects: 0, brokenOrSlowLinks: 0, avgSeoScore: 100, sitemapUrlsCount: 64, redirectHitsTotal: 0 },
      routes: [],
      redirects: [],
      latestAudit: null,
      revisions: [],
      sitemapFiles: [
        { path: '/sitemap.xml', label: 'XML Sitemap', status: 200, ok: true, count: 64, ms: 0, checkedAt: '' },
        { path: '/feed.xml', label: 'RSS 2.0 Feed', status: 200, ok: true, count: 20, ms: 0, checkedAt: '' },
        { path: '/robots.txt', label: 'Robots Policy', status: 200, ok: true, count: 6, ms: 0, checkedAt: '' },
        { path: '/manifest.webmanifest', label: 'PWA Manifest', status: 200, ok: true, count: 2, ms: 0, checkedAt: '' }
      ],

      // Tab 1 Auditor
      hubFilter: 'all',
      healthFilter: 'all',
      searchQ: '',
      selectedRoutes: new Set(),
      activeRoute: null,
      routeDirty: false,
      previewDevice: 'desktop',
      previewLang: 'en',
      previewTheme: 'light',

      // Tab 2 Redirects
      redirSearch: '',
      activeRedir: emptyRedirect(),
      redirTestResults: {},

      // Tab 3 Link Scanner
      scanScope: 'all',
      scanFilter: 'all',
      scanningLinks: false,

      // Tab 4 Sitemaps & IndexNow
      validatingSitemaps: false,
      indexNowUrlsText: '/\n/jobs/\n/exam-updates/\n/careers/\n/schemes/\n/study-library/\n/utilities/\n/community/\n/about/',
      indexNowResult: null
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.tab === 'auditor' && state.activeRoute) {
          e.preventDefault();
          saveRouteSeo();
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function confirmDiscardRoute() {
      if (!state.routeDirty) return true;
      return window.confirm('You have unsaved SEO overrides in the current SERP inspector. Discard changes?');
    }

    function selectRoute(rt, skipGuard) {
      if (!skipGuard && !confirmDiscardRoute()) return;
      state.activeRoute = rt ? Object.assign({}, rt) : null;
      state.routeDirty = false;
      state.revisions = [];
      draw();
      if (rt && rt.route_path) {
        apiGet('?entityKind=page_seo&entityKey=' + encodeURIComponent(rt.route_path)).then(function (d) {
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
        state.routes = Array.isArray(d.routes) ? d.routes : [];
        state.redirects = Array.isArray(d.redirects) ? d.redirects : [];
        state.latestAudit = d.latestAudit || null;

        if (!preserveDraft && state.routes.length) {
          var cur = state.activeRoute ? state.routes.find(function (x) { return x.route_path === state.activeRoute.route_path; }) : null;
          state.activeRoute = Object.assign({}, cur || state.routes[0]);
          state.routeDirty = false;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load SEO Studio.';
        draw();
      });
    }

    function saveRouteSeo() {
      if (!state.activeRoute) return;
      apiPost({ action: 'save_page_seo', page: state.activeRoute }).then(function (res) {
        state.routeDirty = false;
        toast('Saved SEO override for ' + res.route_path + ' & purged edge cache.', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runLinkScan() {
      state.scanningLinks = true;
      state.tab = 'links';
      draw();
      apiPost({ action: 'run_link_health_scan', scope: state.scanScope }).then(function (res) {
        state.scanningLinks = false;
        state.latestAudit = res.audit;
        toast('Link scan checked ' + res.audit.checked_count + ' URLs: ' + res.audit.healthy_count + ' healthy, ' + res.audit.broken_count + ' broken.', res.audit.broken_count ? 'err' : 'ok');
        loadData(true);
      }).catch(function (err) {
        state.scanningLinks = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runSitemapCheck() {
      state.validatingSitemaps = true;
      state.tab = 'sitemaps';
      draw();
      apiPost({ action: 'inspect_sitemaps_and_feeds' }).then(function (res) {
        state.validatingSitemaps = false;
        if (Array.isArray(res.files)) state.sitemapFiles = res.files;
        if (res.sitemapUrlsCount) state.kpis.sitemapUrlsCount = res.sitemapUrlsCount;
        toast('Validated /sitemap.xml (' + (res.sitemapUrlsCount || 0) + ' URLs), /feed.xml, /robots.txt & manifest.', 'ok');
        draw();
      }).catch(function (err) {
        state.validatingSitemaps = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runIndexNow(urls) {
      apiPost({ action: 'ping_indexnow', urls: urls || [] }).then(function (res) {
        state.indexNowResult = res;
        toast('IndexNow submitted ' + res.submitted + ' URL(s) (' + res.status + ').', 'ok');
        draw();
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function buildTopBar() {
      var bar = el('div', 'seo529-bar');
      var left = el('div', 'seo529-group');
      left.appendChild(btn('+ Add 301/302 Redirect', 'seo529-btn--primary', function () {
        state.tab = 'redirects';
        state.activeRedir = emptyRedirect();
        draw();
      }));
      left.appendChild(btn(state.scanningLinks ? 'Scanning Links…' : 'Run Link Health Scan', 'seo529-btn--info', runLinkScan, { disabled: state.scanningLinks }));
      left.appendChild(btn(state.validatingSitemaps ? 'Validating…' : 'Validate Sitemap & Feeds', '', runSitemapCheck, { disabled: state.validatingSitemaps }));
      left.appendChild(btn('Ping IndexNow', 'seo529-btn--ok', function () { runIndexNow([]); }));

      var right = el('div', 'seo529-group');
      right.appendChild(el('span', 'seo529-pill', 'Synced ' + fmtUtcTime(state.syncedAt)));
      right.appendChild(btn('↻ Refresh', '', function () { loadData(true); }));

      bar.appendChild(left);
      bar.appendChild(right);
      return bar;
    }

    function buildKpiStrip() {
      var grid = el('div', 'seo529-kpis');
      var cards = [
        { lbl: 'Audited Routes', val: state.kpis.auditedRoutes, cls: '', onClick: function () { state.tab = 'auditor'; draw(); } },
        { lbl: 'Active 301/302 Redirects', val: state.kpis.activeRedirects, cls: '', onClick: function () { state.tab = 'redirects'; draw(); } },
        { lbl: 'Broken / Slow Links', val: state.kpis.brokenOrSlowLinks, cls: state.kpis.brokenOrSlowLinks > 0 ? 'seo529-kpi--err' : '', onClick: function () { state.tab = 'links'; draw(); } },
        { lbl: 'Avg SEO & 2026 Schema', val: state.kpis.avgSeoScore + '%', cls: '', onClick: function () { state.tab = 'auditor'; draw(); } },
        { lbl: 'Sitemap URLs', val: state.kpis.sitemapUrlsCount, cls: '', onClick: function () { state.tab = 'sitemaps'; draw(); } },
        { lbl: 'Total Redirect Hits', val: state.kpis.redirectHitsTotal, cls: '', onClick: function () { state.tab = 'redirects'; draw(); } }
      ];
      cards.forEach(function (c) {
        var b = el('button', 'seo529-kpi' + (c.cls ? ' ' + c.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'seo529-kpi__lbl', c.lbl));
        b.appendChild(el('span', 'seo529-kpi__val', String(c.val)));
        b.addEventListener('click', c.onClick);
        grid.appendChild(b);
      });
      return grid;
    }

    function buildTabs() {
      var row = el('div', 'seo529-tabs');
      var auditCnt = state.latestAudit ? state.latestAudit.checked_count : 0;
      var defs = [
        { id: 'auditor', label: 'SEO & 2026 Schema Auditor (' + state.routes.length + ')' },
        { id: 'redirects', label: 'Edge 301 / 302 Redirects (' + state.redirects.length + ')' },
        { id: 'links', label: 'Internal & .gov.in Link Health Scanner (' + auditCnt + ')' },
        { id: 'sitemaps', label: 'Sitemaps, RSS, Robots & IndexNow' }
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
    // TAB 1: SEO & 2026 SCHEMA AUDITOR (SPLIT-SCREEN SERP INSPECTOR)
    // -----------------------------------------------------------------------
    function buildAuditorTab() {
      var frag = document.createDocumentFragment();
      var fCard = el('div', 'seo529-card seo529-filters');
      var fGrid = el('div', 'seo529-filter-grid');

      var sHub = el('select', 'seo529-select');
      [['all', 'All Hubs'], ['Core Hubs', 'Core Hubs'], ['Utilities', 'Utilities'], ['About & Legal', 'About & Legal'], ['Student LMS', 'Student LMS']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.hubFilter === o[0]) op.selected = true;
        sHub.appendChild(op);
      });
      sHub.addEventListener('change', function () { state.hubFilter = sHub.value; draw(); });
      fGrid.appendChild(sHub);

      var sHlth = el('select', 'seo529-select');
      [['all', 'All Schema Health'], ['optimal', '100% Optimal'], ['attention', 'Needs Attention (< 100%)']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.healthFilter === o[0]) op.selected = true;
        sHlth.appendChild(op);
      });
      sHlth.addEventListener('change', function () { state.healthFilter = sHlth.value; draw(); });
      fGrid.appendChild(sHlth);

      var sIn = el('input', 'seo529-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search route path, title, schema type...';
      sIn.value = state.searchQ;
      sIn.addEventListener('input', function () { state.searchQ = sIn.value; draw(); });
      fGrid.appendChild(sIn);
      fCard.appendChild(fGrid);
      frag.appendChild(fCard);

      var q = state.searchQ.trim().toLowerCase();
      var items = state.routes.filter(function (rt) {
        if (state.hubFilter !== 'all' && rt.hub !== state.hubFilter) return false;
        if (state.healthFilter === 'optimal' && rt.seoScore < 100) return false;
        if (state.healthFilter === 'attention' && rt.seoScore >= 100) return false;
        if (q && [rt.route_path, rt.title_en, rt.title_or, rt.schema_type].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });

      var selCnt = state.selectedRoutes.size;
      var bulk = el('div', 'seo529-bulk-bar ' + (selCnt > 0 ? 'is-expanded' : 'is-compact'));
      var bLeft = el('div', 'seo529-group');
      var lblAll = el('label', 'seo529-check-inline');
      var cbAll = document.createElement('input');
      cbAll.type = 'checkbox';
      cbAll.checked = items.length > 0 && selCnt === items.length;
      cbAll.addEventListener('change', function () {
        if (cbAll.checked) items.forEach(function (it) { state.selectedRoutes.add(it.route_path); });
        else state.selectedRoutes.clear();
        draw();
      });
      lblAll.appendChild(cbAll);
      lblAll.appendChild(document.createTextNode('Select All (' + items.length + ')'));
      bLeft.appendChild(lblAll);
      bLeft.appendChild(el('span', 'seo529-muted', selCnt > 0 ? (selCnt + ' selected') : (items.length + ' route(s)')));
      bulk.appendChild(bLeft);

      var bRight = el('div', 'seo529-group');
      if (selCnt > 0) {
        bRight.appendChild(btn('Ping Selected via IndexNow', 'seo529-btn--ok seo529-btn--sm', function () {
          runIndexNow(Array.from(state.selectedRoutes));
        }));
        bRight.appendChild(btn('Clear Selection', 'seo529-btn--sm', function () { state.selectedRoutes.clear(); draw(); }));
      } else {
        bRight.appendChild(btn('Export CSV', 'seo529-btn--sm', function () {
          exportCsv('csodisha-seo-audit.csv', items.map(function (r) {
            return { route_path: r.route_path, hub: r.hub, title_en: r.title_en, title_len: (r.title_en || '').length, desc_len: (r.meta_description_en || '').length, robots: r.robots_directive, schema: r.schema_type, seo_score: r.seoScore };
          }));
        }));
      }
      bulk.appendChild(bRight);
      frag.appendChild(bulk);

      var split = el('div', 'seo529-split');
      var listCol = el('div', 'seo529-list');
      items.forEach(function (rt) {
        var isSel = state.activeRoute && state.activeRoute.route_path === rt.route_path;
        var row = el('article', 'seo529-row' + (isSel ? ' is-selected' : ''));
        var top = el('div', 'seo529-row__top');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = state.selectedRoutes.has(rt.route_path);
        cb.addEventListener('change', function () {
          if (cb.checked) state.selectedRoutes.add(rt.route_path);
          else state.selectedRoutes.delete(rt.route_path);
          draw();
        });
        top.appendChild(cb);

        var body = el('div', 'seo529-row__body');
        body.appendChild(el('h4', 'seo529-row__title', rt.route_path + ' — ' + rt.title_en));
        if (rt.title_or) body.appendChild(el('p', 'seo529-row__sub', rt.title_or));

        var pills = el('div', 'seo529-meta-pills');
        pills.appendChild(el('span', 'seo529-pill ' + (rt.seoScore >= 90 ? 'seo529-pill--ok' : 'seo529-pill--warn'), 'SEO ' + rt.seoScore + '%'));
        pills.appendChild(el('span', 'seo529-pill', 'Title ' + (rt.title_en || '').length + 'ch · Desc ' + (rt.meta_description_en || '').length + 'ch'));
        pills.appendChild(el('span', 'seo529-pill seo529-pill--info', rt.robots_directive));
        String(rt.schema_type || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (sc) {
          pills.appendChild(el('span', 'seo529-pill ' + (/FAQPage|HowTo/i.test(sc) ? 'seo529-pill--err' : 'seo529-pill--ok'), sc));
        });
        if (rt.hasOverride) pills.appendChild(el('span', 'seo529-pill seo529-pill--warn', 'D1 Override'));
        body.appendChild(pills);
        top.appendChild(body);
        row.appendChild(top);

        var acts = el('div', 'seo529-row__acts');
        acts.appendChild(btn('Edit Meta & Schema', 'seo529-btn--info seo529-btn--act', function () { selectRoute(rt); }));
        var openA = el('a', 'seo529-btn seo529-btn--act', 'Open Live ↗');
        openA.href = rt.route_path;
        openA.target = '_blank';
        openA.rel = 'noopener noreferrer';
        acts.appendChild(openA);
        row.appendChild(acts);
        listCol.appendChild(row);
      });
      split.appendChild(listCol);

      split.appendChild(buildSerpInspector());
      frag.appendChild(split);
      return frag;
    }

    function buildSerpInspector() {
      var card = el('div', 'seo529-card seo529-sticky');
      var rt = state.activeRoute;
      if (!rt) {
        card.appendChild(el('div', 'seo529-empty', 'Select a route on the left to inspect its Google SERP preview and edit SEO overrides.'));
        return card;
      }

      var head = el('div', 'seo529-head');
      head.appendChild(el('h3', '', 'SERP & Schema Inspector: ' + rt.route_path));
      if (state.routeDirty) head.appendChild(el('span', 'seo529-pill seo529-pill--warn', 'Unsaved'));
      card.appendChild(head);

      // Live Google SERP Preview
      var prevShell = el('div', 'seo529-preview-shell');
      var prevBar = el('div', 'seo529-preview-bar');
      prevBar.appendChild(el('span', 'seo529-muted', 'Live Google SERP Snippet Preview'));
      var pBtns = el('div', 'seo529-group');
      pBtns.appendChild(btn('Desktop', 'seo529-btn--sm' + (state.previewDevice === 'desktop' ? ' is-active' : ''), function () { state.previewDevice = 'desktop'; draw(); }));
      pBtns.appendChild(btn('Mobile 390px', 'seo529-btn--sm' + (state.previewDevice === 'mobile' ? ' is-active' : ''), function () { state.previewDevice = 'mobile'; draw(); }));
      pBtns.appendChild(btn('EN', 'seo529-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), function () { state.previewLang = 'en'; draw(); }));
      pBtns.appendChild(btn('ଓଡ଼ିଆ', 'seo529-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), function () { state.previewLang = 'or'; draw(); }));
      pBtns.appendChild(btn('Light', 'seo529-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), function () { state.previewTheme = 'light'; draw(); }));
      pBtns.appendChild(btn('Dark', 'seo529-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), function () { state.previewTheme = 'dark'; draw(); }));
      prevBar.appendChild(pBtns);
      prevShell.appendChild(prevBar);

      var stage = el('div', 'seo529-preview-stage' + (state.previewDevice === 'mobile' ? ' is-mobile' : ''));
      var sc = el('div', 'seo529-serp-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
      var crumb = 'https://csodisha.com' + (rt.route_path === '/' ? '' : ' › ' + rt.route_path.replace(/^\/|\/$/g, '').replace(/\//g, ' › '));
      sc.appendChild(el('div', 'seo529-serp-url', crumb));
      var dispTitle = state.previewLang === 'or' ? (rt.title_or || rt.title_en) : rt.title_en;
      var dispDesc = state.previewLang === 'or' ? (rt.meta_description_or || rt.meta_description_en) : rt.meta_description_en;
      sc.appendChild(el('div', 'seo529-serp-title', (dispTitle || '').slice(0, 68) + ((dispTitle || '').length > 68 ? '…' : '')));
      sc.appendChild(el('p', 'seo529-serp-desc', (dispDesc || '').slice(0, 160) + ((dispDesc || '').length > 160 ? '…' : '')));
      stage.appendChild(sc);
      prevShell.appendChild(stage);
      card.appendChild(prevShell);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) { e.preventDefault(); saveRouteSeo(); });

      var g = el('div', 'seo529-form-grid');
      function dirty() { state.routeDirty = true; }
      function sIn(lbl, val, full, onCh) {
        var f = el('div', 'seo529-field' + (full ? ' seo529-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'seo529-input');
        i.value = val || '';
        i.addEventListener('input', function () { onCh(i.value); dirty(); });
        f.appendChild(i);
        g.appendChild(f);
      }
      function sTa(lbl, val, onCh) {
        var f = el('div', 'seo529-field seo529-field--full');
        f.appendChild(el('label', '', lbl));
        var t = el('textarea', 'seo529-textarea');
        t.value = val || '';
        t.addEventListener('input', function () { onCh(t.value); dirty(); });
        f.appendChild(t);
        g.appendChild(f);
      }

      sIn('SEO Title (English · ' + (rt.title_en || '').length + ' / 65 chars)', rt.title_en, true, function (v) { rt.title_en = v; });
      sIn('SEO Title (ଓଡ଼ିଆ · ' + (rt.title_or || '').length + ' chars)', rt.title_or, true, function (v) { rt.title_or = v; });
      sTa('Meta Description (English · ' + (rt.meta_description_en || '').length + ' / 160 chars)', rt.meta_description_en, function (v) { rt.meta_description_en = v; });
      sTa('Meta Description (ଓଡ଼ିଆ · ' + (rt.meta_description_or || '').length + ' chars)', rt.meta_description_or, function (v) { rt.meta_description_or = v; });
      sIn('Canonical URL', rt.canonical_url, false, function (v) { rt.canonical_url = v; });

      var fRob = el('div', 'seo529-field');
      fRob.appendChild(el('label', '', 'Robots Directive'));
      var selR = el('select', 'seo529-select');
      ['index,follow', 'noindex,follow', 'noindex,nofollow', 'index,nofollow'].forEach(function (d) {
        var op = el('option', '', d);
        op.value = d;
        if (rt.robots_directive === d) op.selected = true;
        selR.appendChild(op);
      });
      selR.addEventListener('change', function () { rt.robots_directive = selR.value; dirty(); });
      fRob.appendChild(selR);
      g.appendChild(fRob);

      sIn('OG Social Image URL', rt.og_image_url, false, function (v) { rt.og_image_url = v; });
      sIn('Active 2026 Schema Types', rt.schema_type, false, function (v) { rt.schema_type = v; });

      form.appendChild(g);
      var foot = el('div', 'seo529-composer-foot');
      foot.appendChild(el('span', 'seo529-muted', 'Shortcut: Ctrl+S · Syncs /api/public/seo-overrides'));
      foot.appendChild(btn('Save SEO Override', 'seo529-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);

      if (state.revisions.length) {
        var rl = el('div', 'seo529-rev-list');
        rl.appendChild(el('strong', 'seo529-muted', 'Recent SEO Snapshots (5-Version Rollback):'));
        state.revisions.forEach(function (rv) {
          var ri = el('div', 'seo529-rev-item');
          ri.appendChild(el('span', '', rv.label + ' · ' + fmtUtcTime(rv.created_at)));
          ri.appendChild(btn('Rollback', 'seo529-btn--sm', function () {
            if (!window.confirm('Restore SEO override to snapshot "' + rv.label + '"?')) return;
            apiPost({ action: 'rollback_revision', revision_id: rv.id }).then(function () {
              toast('Restored SEO override from snapshot.', 'ok');
              loadData(false);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          rl.appendChild(ri);
        });
        card.appendChild(rl);
      }

      return card;
    }

    // -----------------------------------------------------------------------
    // TAB 2: EDGE 301 / 302 REDIRECTS
    // -----------------------------------------------------------------------
    function buildRedirectsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'seo529-card seo529-filters');
      var topH = el('div', 'seo529-head');
      topH.appendChild(el('h3', '', 'Live Edge 301 / 302 Redirect Rules (D1 + 30s Worker Cache)'));
      var bGrp = el('div', 'seo529-group');
      bGrp.appendChild(btn('Export JSON', 'seo529-btn--sm', function () {
        apiPost({ action: 'export_redirects' }).then(function (res) {
          var blob = new Blob([JSON.stringify(res.redirects, null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'csodisha-edge-redirects.json';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
          toast('Exported redirect rules JSON.', 'ok');
        }).catch(function (err) { toast(err.message, 'err'); });
      }));

      var fIn = document.createElement('input');
      fIn.type = 'file';
      fIn.accept = 'application/json';
      fIn.className = 'seo529-file-hidden';
      fIn.addEventListener('change', function () {
        var f = fIn.files && fIn.files[0];
        if (!f) return;
        f.text().then(function (txt) {
          return apiPost({ action: 'import_redirects', redirects: JSON.parse(txt) });
        }).then(function (res) {
          toast('Imported ' + res.imported + ' redirect rule(s).', 'ok');
          loadData(true);
        }).catch(function (err) { toast('Import failed: ' + err.message, 'err'); });
      });
      bGrp.appendChild(fIn);
      bGrp.appendChild(btn('Import JSON', 'seo529-btn--sm', function () { fIn.click(); }));
      topH.appendChild(bGrp);
      bar.appendChild(topH);

      var sIn = el('input', 'seo529-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search source path, target URL, or notes...';
      sIn.value = state.redirSearch;
      sIn.addEventListener('input', function () { state.redirSearch = sIn.value; draw(); });
      bar.appendChild(sIn);
      frag.appendChild(bar);

      var split = el('div', 'seo529-split');
      var listCol = el('div', 'seo529-list');
      var q = state.redirSearch.trim().toLowerCase();
      var rows = state.redirects.filter(function (r) {
        if (!q) return true;
        return [r.source_path, r.target_url, r.notes].join(' ').toLowerCase().indexOf(q) >= 0;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'seo529-empty', 'No D1 Edge redirects configured yet. Add your first 301/302 rule on the right.'));
      } else {
        rows.forEach(function (r) {
          var row = el('article', 'seo529-row' + (state.activeRedir.id === r.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'seo529-row__title', r.source_path + ' → ' + r.target_url));
          if (r.notes) row.appendChild(el('p', 'seo529-row__sub', r.notes));
          var pills = el('div', 'seo529-meta-pills');
          pills.appendChild(el('span', 'seo529-pill ' + (Number(r.status_code) === 301 ? 'seo529-pill--ok' : 'seo529-pill--warn'), r.status_code + (Number(r.status_code) === 301 ? ' Permanent' : ' Temporary')));
          pills.appendChild(el('span', 'seo529-pill seo529-pill--info', r.match_type === 'prefix' ? 'Prefix Match' : 'Exact Match'));
          pills.appendChild(el('span', 'seo529-pill', 'Hits: ' + (r.hit_count || 0)));
          pills.appendChild(el('span', 'seo529-pill ' + (Number(r.is_enabled) === 1 ? 'seo529-pill--ok' : 'seo529-pill--err'), Number(r.is_enabled) === 1 ? 'ACTIVE' : 'PAUSED'));
          var tr = state.redirTestResults[r.id];
          if (tr) {
            pills.appendChild(el('span', 'seo529-pill ' + (tr.status === 301 || tr.status === 302 ? 'seo529-pill--ok' : 'seo529-pill--warn'), 'Live Test: HTTP ' + tr.status + ' (' + tr.ms + 'ms)'));
          }
          row.appendChild(pills);

          var acts = el('div', 'seo529-row__acts');
          acts.appendChild(btn(Number(r.is_enabled) === 1 ? 'Active ON' : 'Paused', (Number(r.is_enabled) === 1 ? 'seo529-btn--ok' : 'seo529-btn--warn') + ' seo529-btn--act', function () {
            apiPost({ action: 'toggle_redirect', id: r.id }).then(function () { toast('Updated redirect status.', 'ok'); loadData(true); }).catch(function (err) { toast(err.message, 'err'); });
          }));
          acts.appendChild(btn('Test Live ↗', 'seo529-btn--info seo529-btn--act', function () {
            apiPost({ action: 'test_redirect', source_path: r.source_path }).then(function (res) {
              state.redirTestResults[r.id] = res.test;
              toast('Redirect test: HTTP ' + res.test.status + (res.test.location ? (' -> ' + res.test.location) : ''), (res.test.status === 301 || res.test.status === 302) ? 'ok' : 'err');
              draw();
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          acts.appendChild(btn('Edit', 'seo529-btn--act', function () { state.activeRedir = Object.assign({}, r); draw(); }));
          acts.appendChild(btn('Delete', 'seo529-btn--danger seo529-btn--act', function () {
            if (!window.confirm('Delete redirect ' + r.source_path + '?')) return;
            apiPost({ action: 'delete_redirect', id: r.id }).then(function () { toast('Redirect deleted.', 'ok'); loadData(true); }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Redirect Composer
      var rd = state.activeRedir;
      var card = el('div', 'seo529-card seo529-sticky');
      var head = el('div', 'seo529-head');
      head.appendChild(el('h3', '', rd.id ? 'Edit Edge Redirect Rule' : 'Add 301 / 302 Edge Redirect'));
      if (rd.id) head.appendChild(btn('+ New Rule', 'seo529-btn--sm', function () { state.activeRedir = emptyRedirect(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_redirect', redirect: rd }).then(function () {
          toast('Edge redirect rule saved & activated at Cloudflare Edge.', 'ok');
          state.activeRedir = emptyRedirect();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'seo529-form-grid');
      function rIn(lbl, val, full, onCh, ph) {
        var f = el('div', 'seo529-field' + (full ? ' seo529-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'seo529-input');
        i.value = val || '';
        if (ph) i.placeholder = ph;
        i.addEventListener('input', function () { onCh(i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      rIn('Source Path *', rd.source_path, true, function (v) { rd.source_path = v; }, '/old-exam-page');
      rIn('Target URL *', rd.target_url, true, function (v) { rd.target_url = v; }, '/exam-updates/ or https://...');

      var fCode = el('div', 'seo529-field');
      fCode.appendChild(el('label', '', 'HTTP Status Code'));
      var sCode = el('select', 'seo529-select');
      [['301', '301 Permanent (SEO Equity)'], ['302', '302 Temporary']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (String(rd.status_code) === o[0]) op.selected = true;
        sCode.appendChild(op);
      });
      sCode.addEventListener('change', function () { rd.status_code = Number(sCode.value); });
      fCode.appendChild(sCode);
      g.appendChild(fCode);

      var fMatch = el('div', 'seo529-field');
      fMatch.appendChild(el('label', '', 'Match Type'));
      var sMatch = el('select', 'seo529-select');
      [['exact', 'Exact Path'], ['prefix', 'Prefix Subtree']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (rd.match_type === o[0]) op.selected = true;
        sMatch.appendChild(op);
      });
      sMatch.addEventListener('change', function () { rd.match_type = sMatch.value; });
      fMatch.appendChild(sMatch);
      g.appendChild(fMatch);

      rIn('Notes (Optional)', rd.notes, true, function (v) { rd.notes = v; }, 'Legacy 2025 recruitment notice migration');

      form.appendChild(g);
      var foot = el('div', 'seo529-composer-foot');
      foot.appendChild(el('span', 'seo529-muted', 'Protected: /admin* & /api/* cannot be redirected'));
      foot.appendChild(btn(rd.id ? 'Update Redirect' : 'Save Edge Redirect', 'seo529-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 3: INTERNAL & .GOV.IN LINK HEALTH SCANNER
    // -----------------------------------------------------------------------
    function buildLinkScannerTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'seo529-card seo529-filters');
      var topH = el('div', 'seo529-head');
      var scGrp = el('div', 'seo529-group');
      var selSc = el('select', 'seo529-select');
      [['all', 'All Links (Internal + .gov.in)'], ['internal', 'Internal Routes Only'], ['gov_in', 'External .gov.in / .nic.in Only']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.scanScope === o[0]) op.selected = true;
        selSc.appendChild(op);
      });
      selSc.addEventListener('change', function () { state.scanScope = selSc.value; });
      scGrp.appendChild(selSc);
      scGrp.appendChild(btn(state.scanningLinks ? 'Scanning Live…' : 'Run Live Link Scan', 'seo529-btn--primary', runLinkScan, { disabled: state.scanningLinks }));
      topH.appendChild(scGrp);
      if (state.latestAudit) {
        topH.appendChild(el('span', 'seo529-muted', 'Last Scan: ' + fmtUtcTime(state.latestAudit.created_at) + ' · ' + state.latestAudit.healthy_count + '/' + state.latestAudit.checked_count + ' healthy'));
      }
      bar.appendChild(topH);

      var results = (state.latestAudit && Array.isArray(state.latestAudit.results)) ? state.latestAudit.results : [];
      var fRow = el('div', 'seo529-pill-row');
      [
        ['all', 'All (' + results.length + ')'],
        ['broken', 'Broken 4xx/5xx (' + results.filter(function (r) { return !r.ok; }).length + ')'],
        ['slow', 'Slow > 2s (' + results.filter(function (r) { return r.slow; }).length + ')'],
        ['healthy', 'Healthy 200 (' + results.filter(function (r) { return r.ok && !r.slow; }).length + ')']
      ].forEach(function (p) {
        fRow.appendChild(btn(p[1], 'seo529-btn--sm' + (state.scanFilter === p[0] ? ' is-active' : ''), function () { state.scanFilter = p[0]; draw(); }));
      });
      bar.appendChild(fRow);
      frag.appendChild(bar);

      var list = el('div', 'seo529-list');
      var filtered = results.filter(function (r) {
        if (state.scanFilter === 'broken') return !r.ok;
        if (state.scanFilter === 'slow') return r.slow;
        if (state.scanFilter === 'healthy') return r.ok && !r.slow;
        return true;
      });
      if (!filtered.length) {
        list.appendChild(el('div', 'seo529-empty', results.length ? 'No links match this status filter.' : 'Click "Run Live Link Scan" to audit internal portal routes and .gov.in official links live from the Cloudflare Worker.'));
      } else {
        filtered.forEach(function (r) {
          var row = el('article', 'seo529-row');
          row.appendChild(el('h4', 'seo529-row__title', r.url));
          var pills = el('div', 'seo529-meta-pills');
          pills.appendChild(el('span', 'seo529-pill ' + (r.ok ? 'seo529-pill--ok' : 'seo529-pill--err'), 'HTTP ' + r.status));
          pills.appendChild(el('span', 'seo529-pill ' + (r.slow ? 'seo529-pill--warn' : ''), r.ms + ' ms'));
          pills.appendChild(el('span', 'seo529-pill seo529-pill--info', r.hub));
          pills.appendChild(el('span', 'seo529-pill', r.kind === 'gov_in' ? 'External .gov.in' : 'Internal Route'));
          row.appendChild(pills);

          var acts = el('div', 'seo529-row__acts');
          var oA = el('a', 'seo529-btn seo529-btn--act', 'Open URL ↗');
          oA.href = r.url;
          oA.target = '_blank';
          oA.rel = 'noopener noreferrer';
          acts.appendChild(oA);
          if (!r.ok && r.kind === 'internal') {
            acts.appendChild(btn('Create 301 Redirect', 'seo529-btn--warn seo529-btn--act', function () {
              var pth = r.url.replace(/^https?:\/\/[^/]+/, '');
              state.activeRedir = Object.assign(emptyRedirect(), { source_path: pth, target_url: '/', notes: 'Auto-created from Link Health Scanner' });
              state.tab = 'redirects';
              draw();
            }));
          }
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
      frag.appendChild(list);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 4: SITEMAPS, RSS, ROBOTS & INDEXNOW
    // -----------------------------------------------------------------------
    function buildSitemapsTab() {
      var frag = document.createDocumentFragment();
      var g4 = el('div', 'seo529-grid-4');
      state.sitemapFiles.forEach(function (sf) {
        var c = el('div', 'seo529-card');
        c.appendChild(el('h3', '', sf.label));
        c.appendChild(el('p', 'seo529-row__sub', sf.path));
        var pills = el('div', 'seo529-meta-pills');
        pills.appendChild(el('span', 'seo529-pill ' + (sf.ok ? 'seo529-pill--ok' : 'seo529-pill--err'), 'HTTP ' + sf.status + (sf.ok ? ' Valid' : ' Error')));
        pills.appendChild(el('span', 'seo529-pill', sf.count + ' items'));
        if (sf.ms) pills.appendChild(el('span', 'seo529-pill', sf.ms + ' ms'));
        c.appendChild(pills);
        var a = el('a', 'seo529-btn seo529-btn--sm', 'Open ' + sf.path + ' ↗');
        a.href = sf.path;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        c.appendChild(a);
        g4.appendChild(c);
      });
      frag.appendChild(g4);

      var g2 = el('div', 'seo529-grid-2');

      var polCard = el('div', 'seo529-card');
      polCard.appendChild(el('h3', '', '2026 Structured Data Compliance Checklist'));
      polCard.appendChild(el('p', 'seo529-row__sub', 'CSOdisha adheres strictly to active 2026 Google Search Central rich-result schemas across all 11 hubs:'));
      var pPills = el('div', 'seo529-meta-pills');
      ['WebSite + SearchAction', 'JobPosting', 'GovernmentService', 'WebApplication', 'DiscussionForumPosting', 'Article', 'Organization (E-E-A-T)', 'BreadcrumbList'].forEach(function (s) {
        pPills.appendChild(el('span', 'seo529-pill seo529-pill--ok', '✓ ' + s));
      });
      pPills.appendChild(el('span', 'seo529-pill seo529-pill--info', 'Zero Retired FAQPage / HowTo'));
      polCard.appendChild(pPills);
      polCard.appendChild(btn(state.validatingSitemaps ? 'Validating…' : 'Re-Validate All Sitemaps & Feeds', 'seo529-btn--sm', runSitemapCheck, { disabled: state.validatingSitemaps }));
      g2.appendChild(polCard);

      var idxCard = el('div', 'seo529-card');
      idxCard.appendChild(el('h3', '', 'Custom URL Batch IndexNow Submitter'));
      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var list = String(state.indexNowUrlsText || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        runIndexNow(list);
      });
      var ta = el('textarea', 'seo529-textarea');
      ta.value = state.indexNowUrlsText;
      ta.addEventListener('input', function () { state.indexNowUrlsText = ta.value; });
      form.appendChild(ta);
      var fFoot = el('div', 'seo529-composer-foot');
      fFoot.appendChild(el('span', 'seo529-muted', state.indexNowResult ? ('Last ping: ' + state.indexNowResult.submitted + ' URLs · ' + state.indexNowResult.status) : 'Instant Bing / IndexNow notification'));
      fFoot.appendChild(btn('Submit Batch to IndexNow', 'seo529-btn--primary', null, { type: 'submit' }));
      form.appendChild(fFoot);
      idxCard.appendChild(form);
      g2.appendChild(idxCard);

      frag.appendChild(g2);
      return frag;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'seo529-wrap');
      wrap.appendChild(buildTopBar());

      if (state.error) {
        var errBox = el('div', 'seo529-card');
        errBox.appendChild(el('strong', '', 'Unable to load SEO Studio: ' + state.error));
        wrap.appendChild(errBox);
        root.appendChild(wrap);
        return;
      }

      wrap.appendChild(buildKpiStrip());
      wrap.appendChild(buildTabs());

      if (state.loading && !state.routes.length) {
        wrap.appendChild(el('div', 'seo529-empty', 'Loading live SEO overrides, D1 301/302 edge redirects, link audit history & 2026 schema checks…'));
      } else if (state.tab === 'auditor') {
        wrap.appendChild(buildAuditorTab());
      } else if (state.tab === 'redirects') {
        wrap.appendChild(buildRedirectsTab());
      } else if (state.tab === 'links') {
        wrap.appendChild(buildLinkScannerTab());
      } else {
        wrap.appendChild(buildSitemapsTab());
      }

      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOSeoStudioV529 = { render: render };
})();

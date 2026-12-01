/* ==========================================================================
   Admin Studio — SEO, Redirects & Link Health Studio (v555)
   Live Google SERP & Social OG (1200x630) Mini-Preview, IST Sync Badge,
   Batch $0 AI Bilingual Meta & Schema Enricher, Live Edge 301/302 Redirect
   Tester, Multi-Route Link Health Crawler with Inline Latency & JSON-LD Pills,
   Live JSON-LD Validator & 1-Click 6-Sitemap / IndexNow Health Command Center
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · Zero Inline Styles
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/seo-studio';

  var LEGACY_REDIRECT_PRESETS = [
    { label: '/old-jobs → /jobs/', source_path: '/old-jobs', target_url: '/jobs/', status_code: 301, match_type: 'exact', notes: 'Legacy jobs directory migration' },
    { label: '/results → /exam-updates/results/', source_path: '/results', target_url: '/exam-updates/results/', status_code: 301, match_type: 'exact', notes: 'Legacy exam results shortcut' },
    { label: '/admit-card → /exam-updates/admit-cards/', source_path: '/admit-card', target_url: '/exam-updates/admit-cards/', status_code: 301, match_type: 'exact', notes: 'Legacy admit cards path' },
    { label: '/scholarships → /schemes/scholarship-finder/', source_path: '/scholarships', target_url: '/schemes/scholarship-finder/', status_code: 301, match_type: 'exact', notes: 'Legacy scholarships route' },
    { label: '/notes → /study-library/notes/', source_path: '/notes', target_url: '/study-library/notes/', status_code: 301, match_type: 'prefix', notes: 'Legacy study notes subtree' },
    { label: '/tools → /utilities/', source_path: '/tools', target_url: '/utilities/', status_code: 301, match_type: 'prefix', notes: 'Legacy citizen tools subtree' }
  ];

  var DEFAULT_SITEMAP_FILES = [
    { path: '/sitemap.xml', label: 'Master XML Sitemap', kind: 'sitemap', status: 200, ok: true, count: 64, ms: 0, checkedAt: '' },
    { path: '/sitemap-jobs.xml', label: 'Jobs Sitemap', kind: 'sitemap', status: 200, ok: true, count: 0, ms: 0, checkedAt: '' },
    { path: '/sitemap-exams.xml', label: 'Exam Updates Sitemap', kind: 'sitemap', status: 200, ok: true, count: 0, ms: 0, checkedAt: '' },
    { path: '/sitemap-careers.xml', label: 'Careers Sitemap', kind: 'sitemap', status: 200, ok: true, count: 0, ms: 0, checkedAt: '' },
    { path: '/sitemap-schemes.xml', label: 'Schemes Sitemap', kind: 'sitemap', status: 200, ok: true, count: 0, ms: 0, checkedAt: '' },
    { path: '/sitemap-study.xml', label: 'Study Library Sitemap', kind: 'sitemap', status: 200, ok: true, count: 0, ms: 0, checkedAt: '' },
    { path: '/robots.txt', label: 'Robots Policy', kind: 'txt', status: 200, ok: true, count: 10, ms: 0, checkedAt: '' },
    { path: '/feed.xml', label: 'RSS 2.0 Feed', kind: 'rss', status: 200, ok: true, count: 20, ms: 0, checkedAt: '' },
    { path: '/manifest.webmanifest', label: 'PWA Manifest', kind: 'json', status: 200, ok: true, count: 2, ms: 0, checkedAt: '' }
  ];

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

  function fmtIstTime(iso) {
    if (!iso) return 'Just now';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d) + ' IST';
    } catch (_) {
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      return hh + ':' + mm + ' UTC';
    }
  }

  function fmtIstDateTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d) + ' IST';
    } catch (_) {
      return String(iso).slice(0, 16) + ' UTC';
    }
  }

  function meterTone(len, idealMin, maxLimit) {
    if (len > maxLimit) return 'seo529-pill--err';
    if (len >= idealMin && len <= maxLimit) return 'seo529-pill--ok';
    return 'seo529-pill--warn';
  }

  function toast(msg, kind) {
    var prev = document.getElementById('seo529Toast');
    if (prev) prev.remove();
    var t = el('div', 'seo529-toast' + (kind === 'ok' ? ' seo529-toast--ok' : kind === 'err' ? ' seo529-toast--err' : ''), msg);
    t.id = 'seo529Toast';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3800);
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

  function normRouteKey(p) {
    var s = String(p || '').trim();
    if (!s) return '';
    try {
      if (/^https?:\/\//i.test(s)) s = new URL(s).pathname;
    } catch (_) {}
    if (!s.startsWith('/')) s = '/' + s;
    return s;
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
      sitemapFiles: DEFAULT_SITEMAP_FILES.map(function (x) { return Object.assign({}, x); }),
      sitemapsVerifiedAt: '',

      // Tab 1 Auditor
      hubFilter: 'all',
      healthFilter: 'all',
      searchQ: '',
      selectedRoutes: new Set(),
      activeRoute: null,
      routeDirty: false,
      previewMode: 'serp',     // 'serp' | 'og'
      previewDevice: 'desktop', // 'desktop' | 'mobile'
      previewLang: 'en',       // 'en' | 'or'
      previewTheme: 'light',   // 'light' | 'dark'
      batchEnriching: false,
      enrichingRoute: false,
      validatingJsonLd: false,
      jsonLdReports: {},

      // Tab 2 Redirects
      redirSearch: '',
      activeRedir: emptyRedirect(),
      redirTestResults: {},
      adHocTestPath: '/privacy',
      adHocTestResult: null,
      testingAdHoc: false,

      // Tab 3 Link Scanner
      scanScope: 'all',
      scanFilter: 'all',
      scanningLinks: false,

      // Tab 4 Sitemaps & IndexNow
      validatingSitemaps: false,
      pingingIndexNow: false,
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

    function buildAuditLookup() {
      var map = {};
      var res = (state.latestAudit && Array.isArray(state.latestAudit.results)) ? state.latestAudit.results : [];
      res.forEach(function (item) {
        if (item.kind === 'gov_in') return;
        var k = normRouteKey(item.path || item.url);
        if (k) map[k] = item;
      });
      return map;
    }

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

    function runBatchEnrichSeo() {
      if (state.batchEnriching) return;
      state.batchEnriching = true;
      draw();
      apiPost({ action: 'batch_enrich_seo', overwriteCustom: false }).then(function (res) {
        state.batchEnriching = false;
        toast(
          '✦ $0 AI enriched ' + res.enrichedCount + '/' + res.totalRoutes + ' routes (' +
          res.skippedCustomCount + ' custom edits preserved · ' + (res.provider || 'free-tier') + ').',
          'ok'
        );
        loadData(false);
      }).catch(function (err) {
        state.batchEnriching = false;
        toast('Batch AI enrich failed: ' + err.message, 'err');
        draw();
      });
    }

    function runSingleRouteEnrich() {
      if (!state.activeRoute || state.enrichingRoute) return;
      state.enrichingRoute = true;
      draw();
      var rt = state.activeRoute;
      apiPost({
        action: 'enrich_seo_route',
        route_path: rt.route_path,
        title_en: rt.title_en,
        title_or: rt.title_or,
        meta_description_en: rt.meta_description_en,
        meta_description_or: rt.meta_description_or,
        og_image_url: rt.og_image_url,
        schema_type: rt.schema_type,
        save: false
      }).then(function (res) {
        state.enrichingRoute = false;
        if (state.activeRoute && state.activeRoute.route_path === rt.route_path) {
          state.activeRoute.title_en = res.title_en || state.activeRoute.title_en;
          state.activeRoute.title_or = res.title_or || state.activeRoute.title_or;
          state.activeRoute.meta_description_en = res.meta_description_en || state.activeRoute.meta_description_en;
          state.activeRoute.meta_description_or = res.meta_description_or || state.activeRoute.meta_description_or;
          if (res.og_image_url) state.activeRoute.og_image_url = res.og_image_url;
          if (res.schema_type) state.activeRoute.schema_type = res.schema_type;
          state.routeDirty = true;
        }
        toast('✦ $0 AI polished ' + rt.route_path + ' via ' + (res.provider || 'free-tier') + '. Review preview & Save.', 'ok');
        draw();
      }).catch(function (err) {
        state.enrichingRoute = false;
        toast('AI polish failed: ' + err.message, 'err');
        draw();
      });
    }

    function runValidateJsonLd(routePath) {
      var rp = routePath || (state.activeRoute && state.activeRoute.route_path) || '/';
      state.validatingJsonLd = true;
      draw();
      apiPost({ action: 'validate_route_jsonld', route_path: rp }).then(function (res) {
        state.validatingJsonLd = false;
        state.jsonLdReports[rp] = res;
        toast(
          'JSON-LD ' + rp + ': ' + res.totalBlocks + ' block(s), ' +
          (res.valid ? '✓ Valid 2026 Schema' : 'Review schema warnings') + ' (' + res.latencyMs + 'ms).',
          res.valid ? 'ok' : 'err'
        );
        draw();
      }).catch(function (err) {
        state.validatingJsonLd = false;
        toast('JSON-LD validation failed: ' + err.message, 'err');
        draw();
      });
    }

    function runLinkScan(stayOnCurrentTab) {
      if (state.scanningLinks) return;
      state.scanningLinks = true;
      if (!stayOnCurrentTab) state.tab = 'links';
      draw();
      apiPost({ action: 'scan_portal_links', scope: state.scanScope }).then(function (res) {
        state.scanningLinks = false;
        state.latestAudit = res.audit;
        toast(
          'Link crawler checked ' + res.audit.checked_count + ' endpoints: ' +
          res.audit.healthy_count + ' healthy, ' + res.audit.broken_count + ' broken.',
          res.audit.broken_count ? 'err' : 'ok'
        );
        loadData(true);
      }).catch(function (err) {
        state.scanningLinks = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runSitemapCheck() {
      if (state.validatingSitemaps) return;
      state.validatingSitemaps = true;
      state.tab = 'sitemaps';
      draw();
      apiPost({ action: 'inspect_sitemaps_and_feeds' }).then(function (res) {
        state.validatingSitemaps = false;
        if (Array.isArray(res.files)) state.sitemapFiles = res.files;
        if (res.sitemapUrlsCount) state.kpis.sitemapUrlsCount = res.sitemapUrlsCount;
        state.sitemapsVerifiedAt = new Date().toISOString();
        toast(
          'Verified ' + (res.healthySitemaps || 0) + '/6 XML sitemaps + robots.txt (' + (res.sitemapUrlsCount || 0) + ' master URLs).',
          (res.healthySitemaps === 6) ? 'ok' : 'err'
        );
        draw();
      }).catch(function (err) {
        state.validatingSitemaps = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runPingSitemapsAndIndexNow(urls) {
      if (state.pingingIndexNow) return;
      state.pingingIndexNow = true;
      draw();
      apiPost({ action: 'ping_sitemaps_indexnow', urls: urls || [] }).then(function (res) {
        state.pingingIndexNow = false;
        state.indexNowResult = res;
        if (Array.isArray(res.files)) {
          state.sitemapFiles = res.files;
          state.sitemapsVerifiedAt = res.pingedAt || new Date().toISOString();
        }
        if (res.sitemapUrlsCount) state.kpis.sitemapUrlsCount = res.sitemapUrlsCount;
        toast(
          'Verified ' + (res.healthySitemaps != null ? res.healthySitemaps + '/6 sitemaps · ' : '') +
          'IndexNow submitted ' + res.submitted + ' URL(s) (' + res.status + ') & purged edge cache.',
          'ok'
        );
        draw();
      }).catch(function (err) {
        state.pingingIndexNow = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runTestRedirect(ruleId, sourcePath) {
      return apiPost({ action: 'test_redirect', source_path: sourcePath }).then(function (res) {
        if (ruleId) state.redirTestResults[ruleId] = res.test;
        else state.adHocTestResult = res.test;
        var t = res.test;
        var okStatus = t.status === 301 || t.status === 302;
        toast(
          'Redirect test ' + t.source_path + ': HTTP ' + t.status + ' (' + (t.latencyMs || t.ms) + 'ms)' +
          (t.loopDetected ? ' · LOOP DETECTED!' : (t.location ? ' → ' + t.location : '')),
          (okStatus && !t.loopDetected) ? 'ok' : 'err'
        );
        draw();
        return t;
      }).catch(function (err) {
        toast(err.message, 'err');
      });
    }

    // -----------------------------------------------------------------------
    // TOP TOOLBAR & KPI STRIP
    // -----------------------------------------------------------------------
    function buildTopBar() {
      var bar = el('div', 'seo529-bar');
      var left = el('div', 'seo529-group');
      left.appendChild(btn(
        state.batchEnriching ? '✦ Enriching 20 Routes…' : '✦ Auto-Enrich All 20 Routes',
        'seo529-btn--ai',
        runBatchEnrichSeo,
        { disabled: state.batchEnriching, title: 'Uses $0 free-tier AI stack to enrich bilingual meta & 2026 schemas without overwriting custom edits' }
      ));
      left.appendChild(btn(
        state.scanningLinks ? 'Scanning 20 Routes…' : 'Scan Live Portal Links',
        'seo529-btn--info',
        function () { runLinkScan(state.tab === 'auditor'); },
        { disabled: state.scanningLinks }
      ));
      left.appendChild(btn('+ Add 301/302 Redirect', 'seo529-btn--primary', function () {
        state.tab = 'redirects';
        state.activeRedir = emptyRedirect();
        draw();
      }));
      left.appendChild(btn(
        state.validatingSitemaps ? 'Verifying 6 Sitemaps…' : 'Verify All 6 Sitemaps',
        '',
        runSitemapCheck,
        { disabled: state.validatingSitemaps }
      ));
      left.appendChild(btn(
        state.pingingIndexNow ? 'Pinging Sitemaps + IndexNow…' : 'Ping 6 Sitemaps + IndexNow',
        'seo529-btn--ok',
        function () { runPingSitemapsAndIndexNow([]); },
        { disabled: state.pingingIndexNow }
      ));

      var right = el('div', 'seo529-group');
      var syncBadge = el('span', 'seo529-pill seo529-pill--info', 'Synced ' + fmtIstTime(state.syncedAt));
      if (state.syncedAt) syncBadge.setAttribute('title', 'UTC: ' + state.syncedAt);
      right.appendChild(syncBadge);
      right.appendChild(btn('↻ Refresh', '', function () { loadData(true); }));

      bar.appendChild(left);
      bar.appendChild(right);
      return bar;
    }

    function buildKpiStrip() {
      var grid = el('div', 'seo529-kpis');
      var healthySitemaps = state.sitemapFiles.filter(function (f) { return f.kind === 'sitemap' && f.ok; }).length;
      var cards = [
        { lbl: 'Audited Routes', val: state.kpis.auditedRoutes, cls: '', onClick: function () { state.tab = 'auditor'; draw(); } },
        { lbl: 'Active 301/302 Redirects', val: state.kpis.activeRedirects, cls: '', onClick: function () { state.tab = 'redirects'; draw(); } },
        { lbl: 'Broken / Slow Links', val: state.kpis.brokenOrSlowLinks, cls: state.kpis.brokenOrSlowLinks > 0 ? 'seo529-kpi--err' : 'seo529-kpi--ok', onClick: function () { state.tab = 'links'; draw(); } },
        { lbl: 'Avg SEO & 2026 Schema', val: state.kpis.avgSeoScore + '%', cls: 'seo529-kpi--ok', onClick: function () { state.tab = 'auditor'; draw(); } },
        { lbl: '6 XML Sitemaps · URLs', val: healthySitemaps + '/6 · ' + state.kpis.sitemapUrlsCount, cls: '', onClick: function () { state.tab = 'sitemaps'; draw(); } },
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
        { id: 'links', label: 'Internal & .gov.in Link Health Crawler (' + auditCnt + ')' },
        { id: 'sitemaps', label: 'Sitemaps, RSS, Robots & IndexNow (6 XML)' }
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
    // TAB 1: SEO & 2026 SCHEMA AUDITOR (SPLIT-SCREEN SERP & OG INSPECTOR)
    // -----------------------------------------------------------------------
    function buildAuditorTab() {
      var frag = document.createDocumentFragment();
      var fCard = el('div', 'seo529-card seo529-filters');
      var fGrid = el('div', 'seo529-filter-grid');

      var sHub = el('select', 'seo529-select');
      [['all', 'All Hubs'], ['Core Hubs', 'Core Hubs'], ['Utilities', 'Utilities'], ['About & Legal', 'About & Legal'], ['Student LMS', 'Student LMS'], ['Custom Route', 'Custom Routes']].forEach(function (o) {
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
      sIn.placeholder = 'Search route path, title, Odia meta, schema type...';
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
        if (q && [rt.route_path, rt.title_en, rt.title_or, rt.meta_description_en, rt.schema_type].join(' ').toLowerCase().indexOf(q) < 0) return false;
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
      bLeft.appendChild(el('span', 'seo529-muted', selCnt > 0 ? (selCnt + ' selected') : (items.length + ' audited route(s)')));
      bulk.appendChild(bLeft);

      var bRight = el('div', 'seo529-group');
      if (selCnt > 0) {
        bRight.appendChild(btn('Ping Selected via IndexNow', 'seo529-btn--ok seo529-btn--sm', function () {
          runPingSitemapsAndIndexNow(Array.from(state.selectedRoutes));
        }));
        bRight.appendChild(btn('Clear Selection', 'seo529-btn--sm', function () { state.selectedRoutes.clear(); draw(); }));
      } else {
        bRight.appendChild(btn(
          state.scanningLinks ? 'Scanning…' : 'Stamp Latency & JSON-LD Pills',
          'seo529-btn--info seo529-btn--sm',
          function () { runLinkScan(true); },
          { disabled: state.scanningLinks }
        ));
        bRight.appendChild(btn('Export CSV', 'seo529-btn--sm', function () {
          exportCsv('csodisha-seo-audit.csv', items.map(function (r) {
            return { route_path: r.route_path, hub: r.hub, title_en: r.title_en, title_len: (r.title_en || '').length, desc_len: (r.meta_description_en || '').length, robots: r.robots_directive, schema: r.schema_type, seo_score: r.seoScore };
          }));
        }));
      }
      bulk.appendChild(bRight);
      frag.appendChild(bulk);

      var auditMap = buildAuditLookup();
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
        body.addEventListener('click', function () { selectRoute(rt); });
        body.appendChild(el('h4', 'seo529-row__title', rt.route_path + ' — ' + rt.title_en));
        if (rt.title_or) body.appendChild(el('p', 'seo529-row__sub', rt.title_or));

        var pills = el('div', 'seo529-meta-pills');
        pills.appendChild(el('span', 'seo529-pill ' + (rt.seoScore >= 90 ? 'seo529-pill--ok' : 'seo529-pill--warn'), 'SEO ' + rt.seoScore + '%'));

        // Live Latency & JSON-LD Pill from Link Crawler
        var liveProbe = auditMap[normRouteKey(rt.route_path)];
        if (liveProbe) {
          var latMs = liveProbe.latencyMs || liveProbe.ms || 0;
          if (liveProbe.ok) {
            var jCount = Number(liveProbe.jsonLdCount || 0);
            var probeCls = liveProbe.slow ? 'seo529-pill--warn' : 'seo529-pill--ok';
            pills.appendChild(el('span', 'seo529-pill ' + probeCls, '✓ ' + liveProbe.status + ' · ' + latMs + 'ms · ' + jCount + ' JSON-LD'));
          } else {
            pills.appendChild(el('span', 'seo529-pill seo529-pill--err', '✕ Broken (HTTP ' + (liveProbe.status || 0) + ')'));
          }
        }

        pills.appendChild(el('span', 'seo529-pill ' + meterTone((rt.title_en || '').length, 25, 60), 'T ' + (rt.title_en || '').length + '/60'));
        pills.appendChild(el('span', 'seo529-pill ' + meterTone((rt.meta_description_en || '').length, 70, 160), 'D ' + (rt.meta_description_en || '').length + '/160'));
        pills.appendChild(el('span', 'seo529-pill seo529-pill--info', rt.robots_directive));
        String(rt.schema_type || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (sc) {
          pills.appendChild(el('span', 'seo529-pill ' + (/FAQPage|HowTo/i.test(sc) ? 'seo529-pill--err' : 'seo529-pill--ok'), sc));
        });
        if (rt.hasOverride) pills.appendChild(el('span', 'seo529-pill seo529-pill--warn', 'D1 Override'));
        body.appendChild(pills);
        top.appendChild(body);
        row.appendChild(top);

        var acts = el('div', 'seo529-row__acts');
        acts.appendChild(btn(isSel ? 'Inspecting ✓' : 'Edit Meta & Schema', (isSel ? 'seo529-btn--primary' : 'seo529-btn--info') + ' seo529-btn--act', function () { selectRoute(rt); }));
        acts.appendChild(btn('⚡ Validate JSON-LD', 'seo529-btn--act', function () {
          selectRoute(rt, true);
          runValidateJsonLd(rt.route_path);
        }));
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
        card.appendChild(el('div', 'seo529-empty', 'Select a route on the left to inspect its Live Google SERP & Social OG preview and edit SEO overrides.'));
        return card;
      }

      var head = el('div', 'seo529-head');
      var hLeft = el('div', 'seo529-group');
      hLeft.appendChild(el('h3', '', 'Inspector: ' + rt.route_path));
      var dirtyPill = el('span', 'seo529-pill seo529-pill--warn' + (state.routeDirty ? '' : ' seo529-file-hidden'), 'Unsaved');
      hLeft.appendChild(dirtyPill);
      head.appendChild(hLeft);

      var hRight = el('div', 'seo529-group');
      hRight.appendChild(btn(
        state.enrichingRoute ? '✦ Polishing…' : '✦ $0 AI Polish',
        'seo529-btn--ai seo529-btn--sm',
        runSingleRouteEnrich,
        { disabled: state.enrichingRoute }
      ));
      hRight.appendChild(btn(
        state.validatingJsonLd ? 'Validating…' : '⚡ Validate JSON-LD',
        'seo529-btn--info seo529-btn--sm',
        function () { runValidateJsonLd(rt.route_path); },
        { disabled: state.validatingJsonLd }
      ));
      head.appendChild(hRight);
      card.appendChild(head);

      // -------------------------------------------------------------------
      // LIVE GOOGLE SERP + SOCIAL OG (1200x630) + MOBILE / DARK MINI-PREVIEW
      // -------------------------------------------------------------------
      var prevShell = el('div', 'seo529-preview-shell');
      var prevBar = el('div', 'seo529-preview-bar');

      var modeBtns = el('div', 'seo529-group');
      modeBtns.appendChild(btn('Google SERP', 'seo529-btn--sm' + (state.previewMode === 'serp' ? ' is-active' : ''), function () { state.previewMode = 'serp'; draw(); }));
      modeBtns.appendChild(btn('Social OG (1200×630)', 'seo529-btn--sm' + (state.previewMode === 'og' ? ' is-active' : ''), function () { state.previewMode = 'og'; draw(); }));
      prevBar.appendChild(modeBtns);

      var pBtns = el('div', 'seo529-group');
      pBtns.appendChild(btn('Desktop', 'seo529-btn--sm' + (state.previewDevice === 'desktop' ? ' is-active' : ''), function () { state.previewDevice = 'desktop'; draw(); }));
      pBtns.appendChild(btn('Mobile', 'seo529-btn--sm' + (state.previewDevice === 'mobile' ? ' is-active' : ''), function () { state.previewDevice = 'mobile'; draw(); }));
      pBtns.appendChild(btn('EN', 'seo529-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), function () { state.previewLang = 'en'; draw(); }));
      pBtns.appendChild(btn('ଓଡ଼ିଆ', 'seo529-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), function () { state.previewLang = 'or'; draw(); }));
      pBtns.appendChild(btn('Light', 'seo529-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), function () { state.previewTheme = 'light'; draw(); }));
      pBtns.appendChild(btn('Dark', 'seo529-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), function () { state.previewTheme = 'dark'; draw(); }));
      prevBar.appendChild(pBtns);
      prevShell.appendChild(prevBar);

      var stage = el('div', 'seo529-preview-stage' + (state.previewDevice === 'mobile' ? ' is-mobile' : ''));
      var previewTitleEl = null;
      var previewDescEl = null;
      var previewUrlEl = null;
      var previewOgImg = null;
      var previewOgFallback = null;

      if (state.previewMode === 'og') {
        var ogCard = el('div', 'seo529-og-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
        var ogMedia = el('div', 'seo529-og-media');
        previewOgImg = document.createElement('img');
        previewOgImg.className = 'seo529-og-img';
        previewOgImg.alt = 'Social Open Graph 1200x630 banner preview';
        previewOgFallback = el('div', 'seo529-og-fallback seo529-file-hidden', 'CSOdisha · 1200×630 Open Graph Preview');
        previewOgImg.addEventListener('error', function () {
          previewOgImg.classList.add('is-hidden');
          previewOgFallback.classList.remove('seo529-file-hidden');
        });
        previewOgImg.addEventListener('load', function () {
          previewOgImg.classList.remove('is-hidden');
          previewOgFallback.classList.add('seo529-file-hidden');
        });
        ogMedia.appendChild(previewOgImg);
        ogMedia.appendChild(previewOgFallback);
        ogMedia.appendChild(el('span', 'seo529-og-dim-badge', '1200×630 OG'));
        ogCard.appendChild(ogMedia);

        var ogBody = el('div', 'seo529-og-body');
        previewUrlEl = el('div', 'seo529-og-domain', 'CSODISHA.COM');
        previewTitleEl = el('div', 'seo529-og-title', '');
        previewDescEl = el('p', 'seo529-og-desc', '');
        ogBody.appendChild(previewUrlEl);
        ogBody.appendChild(previewTitleEl);
        ogBody.appendChild(previewDescEl);
        ogCard.appendChild(ogBody);
        stage.appendChild(ogCard);
      } else {
        var sc = el('div', 'seo529-serp-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
        var brand = el('div', 'seo529-serp-brand');
        brand.appendChild(el('span', 'seo529-serp-fav', 'CSO'));
        var brandTxt = el('div', '');
        brandTxt.appendChild(el('div', 'seo529-serp-site', 'Common Sense Odisha'));
        previewUrlEl = el('div', 'seo529-serp-url', '');
        brandTxt.appendChild(previewUrlEl);
        brand.appendChild(brandTxt);
        sc.appendChild(brand);

        previewTitleEl = el('div', 'seo529-serp-title', '');
        previewDescEl = el('p', 'seo529-serp-desc', '');
        sc.appendChild(previewTitleEl);
        sc.appendChild(previewDescEl);
        stage.appendChild(sc);
      }
      prevShell.appendChild(stage);

      // Live Char Meters + Canonical URL Pill + Schema Chips strip
      var prevMeta = el('div', 'seo529-preview-meta');
      var titleMeterPill = el('span', 'seo529-pill', '');
      var descMeterPill = el('span', 'seo529-pill', '');
      var canonicalPill = el('span', 'seo529-pill seo529-pill--info', '');
      var schemaChipsWrap = el('div', 'seo529-group');
      prevMeta.appendChild(titleMeterPill);
      prevMeta.appendChild(descMeterPill);
      prevMeta.appendChild(canonicalPill);
      prevMeta.appendChild(schemaChipsWrap);
      prevShell.appendChild(prevMeta);
      card.appendChild(prevShell);

      // Field counter badges (updated live without redrawing inputs)
      var fieldMeters = {
        title_en: el('span', 'seo529-pill', ''),
        title_or: el('span', 'seo529-pill', ''),
        meta_description_en: el('span', 'seo529-pill', ''),
        meta_description_or: el('span', 'seo529-pill', '')
      };

      function refreshLivePreview() {
        var dispTitle = state.previewLang === 'or' ? (rt.title_or || rt.title_en || '') : (rt.title_en || '');
        var dispDesc = state.previewLang === 'or' ? (rt.meta_description_or || rt.meta_description_en || '') : (rt.meta_description_en || '');
        var canon = String(rt.canonical_url || ('https://csodisha.com' + rt.route_path)).trim();
        var crumb = 'https://csodisha.com' + (rt.route_path === '/' ? '' : ' › ' + rt.route_path.replace(/^\/|\/$/g, '').replace(/\//g, ' › '));

        if (state.previewMode === 'og') {
          previewUrlEl.textContent = canon.replace(/^https?:\/\//i, '').toUpperCase();
          previewTitleEl.textContent = dispTitle.slice(0, 70) + (dispTitle.length > 70 ? '…' : '');
          previewDescEl.textContent = dispDesc.slice(0, 160) + (dispDesc.length > 160 ? '…' : '');
          if (previewOgImg) {
            var ogSrc = String(rt.og_image_url || '').trim();
            if (ogSrc && /^https?:\/\//i.test(ogSrc)) {
              if (previewOgImg.getAttribute('src') !== ogSrc) previewOgImg.src = ogSrc;
              previewOgImg.classList.remove('is-hidden');
              previewOgFallback.classList.add('seo529-file-hidden');
            } else {
              previewOgImg.classList.add('is-hidden');
              previewOgFallback.classList.remove('seo529-file-hidden');
            }
          }
        } else {
          previewUrlEl.textContent = crumb;
          previewTitleEl.textContent = dispTitle.slice(0, 60) + (dispTitle.length > 60 ? '…' : '');
          previewDescEl.textContent = dispDesc.slice(0, 160) + (dispDesc.length > 160 ? '…' : '');
        }

        // Update live char meters
        var tLen = dispTitle.length;
        var dLen = dispDesc.length;
        titleMeterPill.className = 'seo529-pill ' + meterTone(tLen, 25, 60);
        titleMeterPill.textContent = 'Title ' + tLen + '/60 chars';
        descMeterPill.className = 'seo529-pill ' + meterTone(dLen, 70, 160);
        descMeterPill.textContent = 'Meta ' + dLen + '/160 chars';
        canonicalPill.textContent = 'Canonical: ' + canon.replace(/^https?:\/\//i, '');

        var tEnLen = String(rt.title_en || '').length;
        var tOrLen = String(rt.title_or || '').length;
        var dEnLen = String(rt.meta_description_en || '').length;
        var dOrLen = String(rt.meta_description_or || '').length;
        fieldMeters.title_en.className = 'seo529-pill ' + meterTone(tEnLen, 25, 60);
        fieldMeters.title_en.textContent = tEnLen + '/60 chars';
        fieldMeters.title_or.className = 'seo529-pill ' + meterTone(tOrLen, 15, 60);
        fieldMeters.title_or.textContent = tOrLen + '/60 chars';
        fieldMeters.meta_description_en.className = 'seo529-pill ' + meterTone(dEnLen, 70, 160);
        fieldMeters.meta_description_en.textContent = dEnLen + '/160 chars';
        fieldMeters.meta_description_or.className = 'seo529-pill ' + meterTone(dOrLen, 40, 160);
        fieldMeters.meta_description_or.textContent = dOrLen + '/160 chars';

        schemaChipsWrap.replaceChildren();
        String(rt.schema_type || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (sc) {
          var isRet = /FAQPage|HowTo/i.test(sc);
          schemaChipsWrap.appendChild(el('span', 'seo529-pill ' + (isRet ? 'seo529-pill--err' : 'seo529-pill--ok'), (isRet ? '✕ Retired: ' : '✓ ') + sc));
        });

        if (state.routeDirty) dirtyPill.classList.remove('seo529-file-hidden');
        else dirtyPill.classList.add('seo529-file-hidden');
      }

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) { e.preventDefault(); saveRouteSeo(); });

      var g = el('div', 'seo529-form-grid');
      function markDirtyAndPreview() {
        state.routeDirty = true;
        refreshLivePreview();
      }
      function sIn(lbl, val, full, onCh, meterEl) {
        var f = el('div', 'seo529-field' + (full ? ' seo529-field--full' : ''));
        if (meterEl) {
          var fh = el('div', 'seo529-field-head');
          fh.appendChild(el('label', '', lbl));
          fh.appendChild(meterEl);
          f.appendChild(fh);
        } else {
          f.appendChild(el('label', '', lbl));
        }
        var i = el('input', 'seo529-input');
        i.value = val || '';
        i.addEventListener('input', function () { onCh(i.value); markDirtyAndPreview(); });
        f.appendChild(i);
        g.appendChild(f);
      }
      function sTa(lbl, val, onCh, meterEl) {
        var f = el('div', 'seo529-field seo529-field--full');
        if (meterEl) {
          var fh = el('div', 'seo529-field-head');
          fh.appendChild(el('label', '', lbl));
          fh.appendChild(meterEl);
          f.appendChild(fh);
        } else {
          f.appendChild(el('label', '', lbl));
        }
        var t = el('textarea', 'seo529-textarea');
        t.value = val || '';
        t.addEventListener('input', function () { onCh(t.value); markDirtyAndPreview(); });
        f.appendChild(t);
        g.appendChild(f);
      }

      sIn('SEO Title (English)', rt.title_en, true, function (v) { rt.title_en = v; }, fieldMeters.title_en);
      sIn('SEO Title (ଓଡ଼ିଆ)', rt.title_or, true, function (v) { rt.title_or = v; }, fieldMeters.title_or);
      sTa('Meta Description (English)', rt.meta_description_en, function (v) { rt.meta_description_en = v; }, fieldMeters.meta_description_en);
      sTa('Meta Description (ଓଡ଼ିଆ)', rt.meta_description_or, function (v) { rt.meta_description_or = v; }, fieldMeters.meta_description_or);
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
      selR.addEventListener('change', function () { rt.robots_directive = selR.value; markDirtyAndPreview(); });
      fRob.appendChild(selR);
      g.appendChild(fRob);

      sIn('OG Social Image URL (1200×630)', rt.og_image_url, false, function (v) { rt.og_image_url = v; });
      sIn('Active 2026 Schema Types', rt.schema_type, false, function (v) { rt.schema_type = v; });

      form.appendChild(g);
      var foot = el('div', 'seo529-composer-foot');
      foot.appendChild(el('span', 'seo529-muted', 'Shortcut: Ctrl+S · Purges edge cache immediately'));
      foot.appendChild(btn('Save SEO Override', 'seo529-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);

      // Initialize live preview content immediately
      refreshLivePreview();

      // Live JSON-LD Validator Report Panel
      var jReport = state.jsonLdReports[rt.route_path];
      if (jReport) {
        var jp = el('div', 'seo529-jsonld-panel');
        var jh = el('div', 'seo529-head');
        jh.appendChild(el('strong', '', 'Live SSR JSON-LD Validator (' + jReport.route_path + ')'));
        var jPills = el('div', 'seo529-group');
        jPills.appendChild(el('span', 'seo529-pill ' + (jReport.status === 200 ? 'seo529-pill--ok' : 'seo529-pill--err'), 'HTTP ' + jReport.status + ' · ' + jReport.latencyMs + 'ms'));
        jPills.appendChild(el('span', 'seo529-pill ' + (jReport.valid ? 'seo529-pill--ok' : 'seo529-pill--warn'), jReport.valid ? '✓ Valid 2026 JSON-LD' : 'Check Schema Warnings'));
        jPills.appendChild(el('span', 'seo529-pill seo529-pill--info', jReport.totalBlocks + ' script(s) · ' + jReport.parsedNodes + ' node(s)'));
        jh.appendChild(jPills);
        jp.appendChild(jh);

        if (!jReport.blocks || !jReport.blocks.length) {
          jp.appendChild(el('div', 'seo529-muted', 'No <script type="application/ld+json"> blocks detected in live SSR HTML.'));
        } else {
          jReport.blocks.forEach(function (blk) {
            var bCard = el('div', 'seo529-jsonld-block');
            var bh = el('div', 'seo529-jsonld-block__head');
            bh.appendChild(el('strong', '', '@' + blk.type + (blk.label ? (' — ' + blk.label) : '')));
            var bp = el('div', 'seo529-group');
            bp.appendChild(el('span', 'seo529-pill ' + (blk.hasContext ? 'seo529-pill--ok' : 'seo529-pill--err'), blk.hasContext ? '@context OK' : 'No @context'));
            bp.appendChild(el('span', 'seo529-pill ' + (blk.valid ? 'seo529-pill--ok' : 'seo529-pill--err'), blk.valid ? '✓ 2026 Compliant' : 'Needs Fix'));
            bh.appendChild(bp);
            bCard.appendChild(bh);
            if (blk.missingFields && blk.missingFields.length) {
              bCard.appendChild(el('div', 'seo529-muted', 'Missing required fields: ' + blk.missingFields.join(', ')));
            }
            if (blk.warnings && blk.warnings.length) {
              bCard.appendChild(el('div', 'seo529-muted', 'Warnings: ' + blk.warnings.join(' · ')));
            }
            jp.appendChild(bCard);
          });
        }
        card.appendChild(jp);
      }

      if (state.revisions.length) {
        var rl = el('div', 'seo529-rev-list');
        rl.appendChild(el('strong', 'seo529-muted', 'Recent SEO Snapshots (5-Version Rollback):'));
        state.revisions.forEach(function (rv) {
          var ri = el('div', 'seo529-rev-item');
          var lblSpan = el('span', '', rv.label + ' · ' + fmtIstDateTime(rv.created_at));
          if (rv.created_at) lblSpan.setAttribute('title', 'UTC: ' + rv.created_at);
          ri.appendChild(lblSpan);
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
    // TAB 2: EDGE 301 / 302 REDIRECTS + LIVE TESTER & PRESETS
    // -----------------------------------------------------------------------
    function buildRedirectsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'seo529-card seo529-filters');
      var topH = el('div', 'seo529-head');
      topH.appendChild(el('h3', '', 'Live Edge 301 / 302 Redirect Rules (D1 + Instant Edge Cache Purge)'));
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

      // Quick Preset Bar for Common Legacy Paths
      var presetBar = el('div', 'seo529-preset-bar');
      presetBar.appendChild(el('span', 'seo529-muted', 'Quick Legacy Presets:'));
      LEGACY_REDIRECT_PRESETS.forEach(function (pr) {
        presetBar.appendChild(btn(pr.label, 'seo529-btn--sm', function () {
          state.activeRedir = Object.assign(emptyRedirect(), {
            source_path: pr.source_path,
            target_url: pr.target_url,
            status_code: pr.status_code,
            match_type: pr.match_type,
            notes: pr.notes,
            is_enabled: 1
          });
          toast('Loaded legacy preset ' + pr.label + ' into composer.', 'ok');
          draw();
        }));
      });
      bar.appendChild(presetBar);
      frag.appendChild(bar);

      var split = el('div', 'seo529-split');
      var listCol = el('div', 'seo529-list');
      var q = state.redirSearch.trim().toLowerCase();
      var rows = state.redirects.filter(function (r) {
        if (!q) return true;
        return [r.source_path, r.target_url, r.notes].join(' ').toLowerCase().indexOf(q) >= 0;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'seo529-empty', 'No D1 Edge redirects configured yet. Pick a Quick Legacy Preset above or add a 301/302 rule on the right.'));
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
            var isOkRedir = (tr.status === 301 || tr.status === 302) && !tr.loopDetected;
            pills.appendChild(el(
              'span',
              'seo529-pill ' + (isOkRedir ? 'seo529-pill--ok' : 'seo529-pill--err'),
              (isOkRedir ? '✓ ' : '✕ ') + 'HTTP ' + tr.status + ' · ' + (tr.latencyMs || tr.ms) + 'ms' + (tr.location ? (' → ' + tr.location) : '')
            ));
            if (tr.loopDetected) {
              pills.appendChild(el('span', 'seo529-pill seo529-pill--err', '⚠ Redirect Loop Detected'));
            } else if (Array.isArray(tr.chain) && tr.chain.length > 2) {
              pills.appendChild(el('span', 'seo529-pill seo529-pill--warn', 'Chain (' + (tr.chain.length - 1) + ' hops): ' + tr.chain.join(' → ')));
            }
          }
          row.appendChild(pills);

          var acts = el('div', 'seo529-row__acts');
          acts.appendChild(btn(Number(r.is_enabled) === 1 ? 'Active ON' : 'Paused', (Number(r.is_enabled) === 1 ? 'seo529-btn--ok' : 'seo529-btn--warn') + ' seo529-btn--act', function () {
            apiPost({ action: 'toggle_redirect', id: r.id }).then(function () { toast('Updated redirect status & purged edge cache.', 'ok'); loadData(true); }).catch(function (err) { toast(err.message, 'err'); });
          }));
          acts.appendChild(btn('Test Redirect ↗', 'seo529-btn--info seo529-btn--act', function () {
            runTestRedirect(r.id, r.source_path);
          }));
          acts.appendChild(btn('Edit', 'seo529-btn--act', function () { state.activeRedir = Object.assign({}, r); draw(); }));
          acts.appendChild(btn('Delete', 'seo529-btn--danger seo529-btn--act', function () {
            if (!window.confirm('Delete redirect ' + r.source_path + '?')) return;
            apiPost({ action: 'delete_redirect', id: r.id }).then(function () { toast('Redirect deleted & purged edge cache.', 'ok'); loadData(true); }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Redirect Composer + Live Edge Path Tester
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

      // Ad-Hoc Live Edge Redirect & Loop Tester
      var tester = el('div', 'seo529-tester-box');
      tester.appendChild(el('strong', '', 'Live Edge 301/302 & Loop Diagnostic Tester'));
      var tForm = document.createElement('form');
      tForm.setAttribute('data-cso-native-actions', '1');
      tForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.adHocTestPath.trim()) return;
        state.testingAdHoc = true;
        draw();
        runTestRedirect(null, state.adHocTestPath.trim()).finally(function () {
          state.testingAdHoc = false;
          draw();
        });
      });
      var tRow = el('div', 'seo529-tester-row');
      var tIn = el('input', 'seo529-input');
      tIn.value = state.adHocTestPath;
      tIn.placeholder = '/privacy or /old-jobs';
      tIn.addEventListener('input', function () { state.adHocTestPath = tIn.value; });
      tRow.appendChild(tIn);
      tRow.appendChild(btn(state.testingAdHoc ? 'Testing…' : 'Test Redirect ↗', 'seo529-btn--info', null, { type: 'submit', disabled: state.testingAdHoc }));
      tForm.appendChild(tRow);
      tester.appendChild(tForm);

      if (state.adHocTestResult) {
        var ar = state.adHocTestResult;
        var arPills = el('div', 'seo529-meta-pills');
        var arOk = (ar.status === 301 || ar.status === 302) && !ar.loopDetected;
        arPills.appendChild(el('span', 'seo529-pill ' + (arOk ? 'seo529-pill--ok' : 'seo529-pill--warn'), 'HTTP ' + ar.status + ' · ' + (ar.latencyMs || ar.ms) + 'ms'));
        if (ar.location) arPills.appendChild(el('span', 'seo529-pill seo529-pill--info', 'Location: ' + ar.location));
        if (ar.loopDetected) arPills.appendChild(el('span', 'seo529-pill seo529-pill--err', '⚠ Loop Detected'));
        else arPills.appendChild(el('span', 'seo529-pill seo529-pill--ok', 'No Loop'));
        if (Array.isArray(ar.chain) && ar.chain.length > 1) {
          arPills.appendChild(el('span', 'seo529-pill', 'Chain: ' + ar.chain.join(' → ')));
        }
        tester.appendChild(arPills);
      }
      card.appendChild(tester);

      split.appendChild(card);
      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 3: MULTI-ROUTE INTERNAL & .GOV.IN LINK HEALTH CRAWLER
    // -----------------------------------------------------------------------
    function buildLinkScannerTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'seo529-card seo529-filters');
      var topH = el('div', 'seo529-head');
      var scGrp = el('div', 'seo529-group');
      var selSc = el('select', 'seo529-select');
      [['all', 'All 20 Portal Routes + .gov.in'], ['internal', '20 Internal Portal Routes Only'], ['gov_in', 'External .gov.in / .nic.in Only']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.scanScope === o[0]) op.selected = true;
        selSc.appendChild(op);
      });
      selSc.addEventListener('change', function () { state.scanScope = selSc.value; });
      scGrp.appendChild(selSc);
      scGrp.appendChild(btn(state.scanningLinks ? 'Crawling Live…' : 'Scan Live Portal Links', 'seo529-btn--primary', function () { runLinkScan(false); }, { disabled: state.scanningLinks }));
      topH.appendChild(scGrp);
      if (state.latestAudit) {
        var ls = el('span', 'seo529-muted', 'Last Scan: ' + fmtIstDateTime(state.latestAudit.created_at) + ' · ' + state.latestAudit.healthy_count + '/' + state.latestAudit.checked_count + ' healthy');
        if (state.latestAudit.created_at) ls.setAttribute('title', 'UTC: ' + state.latestAudit.created_at);
        topH.appendChild(ls);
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
        list.appendChild(el('div', 'seo529-empty', results.length ? 'No links match this status filter.' : 'Click "Scan Live Portal Links" to crawl all 20 internal portal routes (with latency + JSON-LD count) and verified .gov.in links live from Cloudflare Edge.'));
      } else {
        filtered.forEach(function (r) {
          var row = el('article', 'seo529-row');
          row.appendChild(el('h4', 'seo529-row__title', r.url));
          var pills = el('div', 'seo529-meta-pills');
          var latMs = r.latencyMs || r.ms || 0;
          if (r.ok) {
            var jTag = r.kind === 'internal' ? (' · ' + Number(r.jsonLdCount || 0) + ' JSON-LD') : '';
            pills.appendChild(el('span', 'seo529-pill ' + (r.slow ? 'seo529-pill--warn' : 'seo529-pill--ok'), '✓ ' + r.status + ' · ' + latMs + 'ms' + jTag));
          } else {
            pills.appendChild(el('span', 'seo529-pill seo529-pill--err', '✕ Broken (HTTP ' + (r.status || 0) + ') · ' + latMs + 'ms'));
          }
          pills.appendChild(el('span', 'seo529-pill seo529-pill--info', r.hub));
          pills.appendChild(el('span', 'seo529-pill', r.kind === 'gov_in' ? 'External .gov.in' : 'Internal Route'));
          row.appendChild(pills);

          var acts = el('div', 'seo529-row__acts');
          var oA = el('a', 'seo529-btn seo529-btn--act', 'Open URL ↗');
          oA.href = r.url;
          oA.target = '_blank';
          oA.rel = 'noopener noreferrer';
          acts.appendChild(oA);
          if (r.kind === 'internal') {
            acts.appendChild(btn('⚡ Validate JSON-LD', 'seo529-btn--info seo529-btn--act', function () {
              var pth = normRouteKey(r.path || r.url);
              var found = state.routes.find(function (x) { return x.route_path === pth; });
              state.tab = 'auditor';
              if (found) selectRoute(found, true);
              runValidateJsonLd(pth);
            }));
          }
          if (!r.ok && r.kind === 'internal') {
            acts.appendChild(btn('Create 301 Redirect', 'seo529-btn--warn seo529-btn--act', function () {
              var pth = r.url.replace(/^https?:\/\/[^/]+/, '');
              state.activeRedir = Object.assign(emptyRedirect(), { source_path: pth, target_url: '/', notes: 'Auto-created from Link Health Crawler' });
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
    // TAB 4: 6 XML SITEMAPS, RSS, ROBOTS.TXT & INDEXNOW COMMAND CENTER
    // -----------------------------------------------------------------------
    function buildSitemapsTab() {
      var frag = document.createDocumentFragment();

      // Verify All 6 XML Sitemaps & Robots.txt Health Table
      var tblCard = el('div', 'seo529-card');
      var tblHead = el('div', 'seo529-head');
      var thLeft = el('div', 'seo529-group');
      thLeft.appendChild(el('h3', '', 'Verify All 6 XML Sitemaps, Robots.txt & Syndication Feeds'));
      if (state.sitemapsVerifiedAt) {
        var verBadge = el('span', 'seo529-pill seo529-pill--ok', 'Verified ' + fmtIstTime(state.sitemapsVerifiedAt));
        verBadge.setAttribute('title', 'UTC: ' + state.sitemapsVerifiedAt);
        thLeft.appendChild(verBadge);
      }
      tblHead.appendChild(thLeft);

      var thRight = el('div', 'seo529-group');
      thRight.appendChild(btn(
        state.validatingSitemaps ? 'Verifying 6 Sitemaps…' : 'Verify All 6 XML Sitemaps & Robots.txt',
        'seo529-btn--info seo529-btn--sm',
        runSitemapCheck,
        { disabled: state.validatingSitemaps }
      ));
      thRight.appendChild(btn(
        state.pingingIndexNow ? 'Pinging…' : '1-Click Ping 6 Sitemaps + IndexNow',
        'seo529-btn--ok seo529-btn--sm',
        function () { runPingSitemapsAndIndexNow([]); },
        { disabled: state.pingingIndexNow }
      ));
      tblHead.appendChild(thRight);
      tblCard.appendChild(tblHead);

      var tblWrap = el('div', 'seo529-table-wrap');
      var table = el('table', 'seo529-table');
      var thead = document.createElement('thead');
      var trH = document.createElement('tr');
      ['Endpoint', 'Resource', 'HTTP Health', 'URLs / Entries', 'Latency', 'Checked (IST)', 'Inspect'].forEach(function (h) {
        trH.appendChild(el('th', '', h));
      });
      thead.appendChild(trH);
      table.appendChild(thead);

      var tbody = document.createElement('tbody');
      state.sitemapFiles.forEach(function (sf) {
        var tr = document.createElement('tr');
        var tdPath = document.createElement('td');
        tdPath.appendChild(el('span', 'seo529-code', sf.path));
        tr.appendChild(tdPath);

        tr.appendChild(el('td', '', sf.label));

        var tdSt = document.createElement('td');
        tdSt.appendChild(el('span', 'seo529-pill ' + (sf.ok ? 'seo529-pill--ok' : 'seo529-pill--err'), (sf.ok ? '✓ HTTP ' : '✕ HTTP ') + sf.status + (sf.ok ? ' Valid' : ' Error')));
        tr.appendChild(tdSt);

        tr.appendChild(el('td', '', String(sf.count || 0) + (sf.kind === 'sitemap' ? ' URLs' : ' items')));
        tr.appendChild(el('td', '', (sf.latencyMs || sf.ms) ? ((sf.latencyMs || sf.ms) + ' ms') : '—'));

        var tdChk = el('td', 'seo529-muted', sf.checkedAt ? fmtIstTime(sf.checkedAt) : 'Not checked');
        if (sf.checkedAt) tdChk.setAttribute('title', 'UTC: ' + sf.checkedAt);
        tr.appendChild(tdChk);

        var tdOpen = document.createElement('td');
        var a = el('a', 'seo529-btn seo529-btn--sm', 'Open ↗');
        a.href = sf.path;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        tdOpen.appendChild(a);
        tr.appendChild(tdOpen);

        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      tblWrap.appendChild(table);
      tblCard.appendChild(tblWrap);
      frag.appendChild(tblCard);

      var g2 = el('div', 'seo529-grid-2');

      var polCard = el('div', 'seo529-card');
      polCard.appendChild(el('h3', '', '2026 Structured Data Compliance Checklist'));
      polCard.appendChild(el('p', 'seo529-row__sub', 'CSOdisha adheres strictly to active 2026 Google Search Central rich-result schemas across all 11 hubs:'));
      var pPills = el('div', 'seo529-meta-pills');
      ['WebSite + SearchAction', 'JobPosting', 'NewsArticle', 'GovernmentService', 'LearningResource', 'WebApplication', 'QAPage', 'DiscussionForumPosting', 'AboutPage', 'Course', 'Organization (E-E-A-T)', 'BreadcrumbList'].forEach(function (s) {
        pPills.appendChild(el('span', 'seo529-pill seo529-pill--ok', '✓ ' + s));
      });
      pPills.appendChild(el('span', 'seo529-pill seo529-pill--info', 'Zero Retired FAQPage / HowTo'));
      polCard.appendChild(pPills);
      g2.appendChild(polCard);

      var idxCard = el('div', 'seo529-card');
      idxCard.appendChild(el('h3', '', 'Custom URL Batch IndexNow Submitter'));
      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var list = String(state.indexNowUrlsText || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        runPingSitemapsAndIndexNow(list);
      });
      var ta = el('textarea', 'seo529-textarea');
      ta.value = state.indexNowUrlsText;
      ta.addEventListener('input', function () { state.indexNowUrlsText = ta.value; });
      form.appendChild(ta);
      var fFoot = el('div', 'seo529-composer-foot');
      var idxNote = state.indexNowResult
        ? ('Last ping (' + fmtIstTime(state.indexNowResult.pingedAt) + '): ' + state.indexNowResult.submitted + ' URLs · ' + state.indexNowResult.status)
        : 'Verifies 6 XML sitemaps + dispatches IndexNow + purges edge cache';
      fFoot.appendChild(el('span', 'seo529-muted', idxNote));
      fFoot.appendChild(btn(state.pingingIndexNow ? 'Submitting…' : 'Submit Batch to IndexNow', 'seo529-btn--primary', null, { type: 'submit', disabled: state.pingingIndexNow }));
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
        wrap.appendChild(el('div', 'seo529-empty', 'Loading live SEO overrides, D1 301/302 edge redirects, link crawler history & 2026 schema checks…'));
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

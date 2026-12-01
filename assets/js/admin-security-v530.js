/* ==========================================================================
   Admin Studio — Security, Cache & Backups Studio (v530)
   100% Real D1/R2/Worker-Backed Edge Cache Invalidator, Service Worker &
   Security Header Probe, Endpoint 401 Auth Auditor, D1 Inventory & R2 Backup
   Snapshot Vault, and Security Audit Log Command Center
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/security-studio';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'sec530-btn' + (cls ? ' ' + cls : ''), label);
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

  function fmtUtc(iso) {
    if (!iso) return 'Never';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    var hh = String(d.getUTCHours()).padStart(2, '0');
    var mm = String(d.getUTCMinutes()).padStart(2, '0');
    var ss = String(d.getUTCSeconds()).padStart(2, '0');
    return hh + ':' + mm + ':' + ss + ' UTC';
  }

  function fmtDateUtc(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  }

  function fmtBytes(n) {
    var b = Number(n || 0);
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function toast(msg, kind) {
    var prev = document.getElementById('sec530Toast');
    if (prev) prev.remove();
    var t = el('div', 'sec530-toast' + (kind === 'ok' ? ' sec530-toast--ok' : kind === 'err' ? ' sec530-toast--err' : ''), msg);
    t.id = 'sec530Toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3800);
  }

  function triggerDownload(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function exportCsv(filename, rows) {
    if (!rows.length) {
      toast('No audit log events to export.', 'err');
      return;
    }
    var cols = ['id', 'created_at', 'action_type', 'actor_label', 'target_label', 'status', 'detail_text'];
    var lines = [cols.join(',')];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) {
        var v = String(r[c] == null ? '' : r[c]).replace(/"/g, '""');
        return '"' + v + '"';
      }).join(','));
    });
    triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8');
    toast('Exported ' + rows.length + ' security audit events to CSV.', 'ok');
  }

  function apiGet() {
    return fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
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

  function render(root, headerActions, initialTab) {
    if (!root) return;
    if (headerActions) headerActions.replaceChildren();

    var state = {
      loading: true,
      error: '',
      tab: (initialTab && ['cache', 'headers', 'backups', 'audit'].indexOf(initialTab) >= 0) ? initialTab : 'cache',
      syncedAt: '',
      swCacheVersion: 'cso-candidate-cache-v530',
      r2: { bound: false, binding: '' },
      cacheHubs: [],
      kpis: {
        securityScore: 96,
        swCacheVersion: 'cso-candidate-cache-v530',
        d1TablesCount: 0,
        totalD1Rows: 0,
        bucketARows: 0,
        savedSnapshotsCount: 0,
        auditEventsCount: 0
      },
      inventory: [],
      snapshots: [],
      auditLog: [],
      policies: {
        session_ttl_hours: 12,
        admin_rate_limit_rpm: 120,
        public_read_only_maintenance: false,
        maintenance_banner: 'CS Odisha is in scheduled maintenance. Browsing works normally; submissions are paused briefly.',
        csp_enforcement_mode: 'strict-self',
        csrf_header_enforced: true,
        sw_admin_network_only: true,
        backup_retention_days: 30
      },
      latestProbe: null,

      // Operation busy flags
      purgingScope: '',
      probing: false,
      backingUp: false,
      exportingLive: false,
      savingPolicies: false,
      lastPurgedMap: {},

      // Tab 3 filters & backup form
      invSearch: '',
      invTier: 'all',
      backupLabel: '',
      backupScope: 'full_d1',

      // Tab 4 audit filters
      auditActionFilter: 'all',
      auditSearch: ''
    };

    function loadData(silent) {
      if (!silent) {
        state.loading = true;
        state.error = '';
        draw();
      }
      return apiGet().then(function (d) {
        state.loading = false;
        state.error = '';
        state.syncedAt = d.syncedAt || '';
        state.swCacheVersion = d.swCacheVersion || 'cso-candidate-cache-v530';
        state.r2 = d.r2 || { bound: false, binding: 'Unbound' };
        state.cacheHubs = Array.isArray(d.cacheHubs) ? d.cacheHubs : [];
        state.kpis = d.kpis || state.kpis;
        state.inventory = Array.isArray(d.inventory) ? d.inventory : [];
        state.snapshots = Array.isArray(d.snapshots) ? d.snapshots : [];
        state.auditLog = Array.isArray(d.auditLog) ? d.auditLog : [];
        if (d.policies) state.policies = Object.assign({}, state.policies, d.policies);
        if (d.latestProbe) state.latestProbe = d.latestProbe;
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load Security, Cache & Backups Studio.';
        draw();
      });
    }

    function purgeScope(scope, label) {
      state.purgingScope = scope;
      draw();
      apiPost({ action: 'purge_edge_cache', scope: scope }).then(function (res) {
        state.purgingScope = '';
        state.lastPurgedMap[scope] = res.purgedAt || new Date().toISOString();
        toast('Purged ' + (res.label || label || scope) + ' edge cache (' + (res.attempted || 0) + ' routes targeted).', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.purgingScope = '';
        toast(err.message, 'err');
        draw();
      });
    }

    function runProbe() {
      state.probing = true;
      state.tab = 'headers';
      draw();
      apiPost({ action: 'run_security_probe' }).then(function (res) {
        state.probing = false;
        if (res.probe) state.latestProbe = res.probe;
        toast('Security Probe complete: Score ' + (res.probe ? res.probe.securityScore : 0) + '/100 · ' + (res.probe ? res.probe.endpointsGuarded + '/' + res.probe.endpointsTotal : '') + ' endpoints 401-guarded.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.probing = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function createBackup(customLabel, customScope) {
      state.backingUp = true;
      draw();
      var scope = customScope || state.backupScope || 'full_d1';
      var label = String(customLabel !== undefined ? customLabel : state.backupLabel).trim() || ('Manual ' + scope + ' snapshot (' + new Date().toISOString().slice(0, 10) + ')');
      apiPost({ action: 'create_d1_backup', label: label, scope: scope }).then(function (res) {
        state.backingUp = false;
        state.backupLabel = '';
        state.tab = 'backups';
        var s = res.snapshot || {};
        toast('Saved R2 backup "' + (s.label || label) + '" (' + (s.tables_count || 0) + ' tables · ' + (s.rows_count || 0) + ' rows · ' + fmtBytes(s.size_bytes) + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.backingUp = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function downloadLiveDump(scope) {
      state.exportingLive = true;
      draw();
      apiPost({ action: 'export_live_d1_json', scope: scope || 'full_d1' }).then(function (res) {
        state.exportingLive = false;
        triggerDownload(res.filename || 'csodisha-live-d1.json', res.payloadText || '{}', 'application/json;charset=utf-8');
        toast('Downloaded live D1 JSON (' + (res.tables_count || 0) + ' tables, ' + (res.rows_count || 0) + ' rows, ' + fmtBytes(res.size_bytes) + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.exportingLive = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function downloadSnapshot(snap) {
      apiPost({ action: 'download_backup', id: snap.id }).then(function (res) {
        triggerDownload(res.filename || (snap.id + '.json'), res.payloadText || '{}', 'application/json;charset=utf-8');
        toast('Downloaded backup "' + snap.label + '" from R2.', 'ok');
        loadData(true);
      }).catch(function (err) {
        toast(err.message, 'err');
      });
    }

    function deleteSnapshot(snap) {
      if (!window.confirm('Delete R2 backup snapshot "' + snap.label + '"?\n\nThis removes only the backup archive from R2 and the backup_snapshots index. Zero live Bucket A tables are affected.')) {
        return;
      }
      apiPost({ action: 'delete_backup', id: snap.id }).then(function () {
        toast('Deleted backup snapshot "' + snap.label + '".', 'ok');
        loadData(true);
      }).catch(function (err) {
        toast(err.message, 'err');
      });
    }

    function savePolicies(formValues) {
      state.savingPolicies = true;
      draw();
      apiPost({ action: 'save_security_policies', policies: formValues }).then(function (res) {
        state.savingPolicies = false;
        if (res.policies) state.policies = Object.assign({}, state.policies, res.policies);
        toast('Saved security & operational guardrails to D1.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.savingPolicies = false;
        toast(err.message, 'err');
        draw();
      });
    }

    // ---------- TAB 1: Edge Cache & Service Worker Control ----------
    function renderCacheTab() {
      var frag = document.createDocumentFragment();

      // Service Worker & Network-Only Status Card
      var swCard = el('section', 'sec530-card');
      var swHead = el('div', 'sec530-card__head');
      var swTitleWrap = el('div');
      swTitleWrap.appendChild(el('h2', 'sec530-h2', 'Service Worker & Network-Only Isolation Status'));
      swTitleWrap.appendChild(el('div', 'sec530-muted', 'Live verification that /admin* and /api/* strictly bypass Service Worker Cache Storage.'));
      swHead.appendChild(swTitleWrap);
      swHead.appendChild(btn(state.probing ? 'Probing…' : 'Verify SW & Headers Now', 'sec530-btn--info sec530-btn--sm', runProbe, { disabled: state.probing }));
      swCard.appendChild(swHead);

      var swProbe = state.latestProbe && state.latestProbe.sw ? state.latestProbe.sw : null;
      var swGrid = el('div', 'sec530-sw-grid');

      var t1 = el('div', 'sec530-sw-tile');
      t1.appendChild(el('span', 'sec530-muted', 'Active SW Cache Version'));
      t1.appendChild(el('strong', 'sec530-mono', state.swCacheVersion));
      t1.appendChild(el('span', 'sec530-pill sec530-pill--ok', swProbe ? (swProbe.matchesExpected ? 'Live /sw.js Matched' : 'Live: ' + swProbe.cacheVersion) : 'Worker Constant Synced'));

      var t2 = el('div', 'sec530-sw-tile');
      t2.appendChild(el('span', 'sec530-muted', '/admin* Bypass Policy'));
      t2.appendChild(el('strong', '', 'Strict Network-Only'));
      t2.appendChild(el('span', 'sec530-pill ' + (!swProbe || swProbe.adminNetworkOnly ? 'sec530-pill--ok' : 'sec530-pill--err'), !swProbe ? 'Enforced in sw.js' : (swProbe.adminNetworkOnly ? 'Verified Live' : 'Missing Bypass')));

      var t3 = el('div', 'sec530-sw-tile');
      t3.appendChild(el('span', 'sec530-muted', '/api/* Bypass Policy'));
      t3.appendChild(el('strong', '', 'No-Store Admin & Auth'));
      t3.appendChild(el('span', 'sec530-pill ' + (!swProbe || swProbe.apiNetworkOnly ? 'sec530-pill--ok' : 'sec530-pill--err'), !swProbe ? 'Enforced in sw.js' : (swProbe.apiNetworkOnly ? 'Verified Live' : 'Missing Bypass')));

      var t4 = el('div', 'sec530-sw-tile');
      t4.appendChild(el('span', 'sec530-muted', 'R2 Backup Vault Binding'));
      t4.appendChild(el('strong', 'sec530-mono', state.r2.binding || 'Checking…'));
      t4.appendChild(el('span', 'sec530-pill ' + (state.r2.bound ? 'sec530-pill--ok' : 'sec530-pill--warn'), state.r2.bound ? 'Ready for Snapshots' : 'Unbound'));

      swGrid.append(t1, t2, t3, t4);
      swCard.appendChild(swGrid);
      frag.appendChild(swCard);

      // Targeted Per-Hub Edge Cache Purge Grid
      var hubCard = el('section', 'sec530-card');
      var hHead = el('div', 'sec530-card__head');
      var hTitleWrap = el('div');
      hTitleWrap.appendChild(el('h2', 'sec530-h2', 'Targeted Per-Hub Edge Cache Invalidator'));
      hTitleWrap.appendChild(el('div', 'sec530-muted', 'Evicts Cloudflare Edge caches.default entries & Worker isolate memos immediately for any hub.'));
      hHead.appendChild(hTitleWrap);
      hHead.appendChild(btn(state.purgingScope === 'all' ? 'Purging All…' : 'Purge All 12 Hubs', 'sec530-btn--primary sec530-btn--sm', function () { purgeScope('all', 'All Portals'); }, { disabled: Boolean(state.purgingScope) }));
      hubCard.appendChild(hHead);

      var grid = el('div', 'sec530-hub-grid');
      state.cacheHubs.forEach(function (h) {
        var c = el('article', 'sec530-hub-card');
        var top = el('div', 'sec530-hub-card__top');
        top.appendChild(el('span', 'sec530-hub-card__title', (h.icon ? h.icon + ' ' : '') + h.label));
        top.appendChild(el('span', 'sec530-pill sec530-pill--info', String(h.pathCount || 0) + ' routes'));
        c.appendChild(top);
        c.appendChild(el('p', 'sec530-hub-card__desc', h.desc || ''));
        var foot = el('div', 'sec530-hub-card__foot');
        var lastTs = state.lastPurgedMap[h.scope];
        foot.appendChild(el('span', 'sec530-muted', lastTs ? ('Purged ' + fmtUtc(lastTs)) : ('Scope: ' + h.scope)));
        var isBusy = state.purgingScope === h.scope;
        foot.appendChild(btn(isBusy ? 'Purging…' : 'Purge Hub Cache', h.scope === 'all' ? 'sec530-btn--primary sec530-btn--sm' : 'sec530-btn--sm', function () {
          purgeScope(h.scope, h.label);
        }, { disabled: Boolean(state.purgingScope) }));
        c.appendChild(foot);
        grid.appendChild(c);
      });
      hubCard.appendChild(grid);
      frag.appendChild(hubCard);

      return frag;
    }

    // ---------- TAB 2: Security Headers, CSRF & Auth Guard ----------
    function renderHeadersTab() {
      var split = el('div', 'sec530-split');

      // Left column: Live Probe Results (Headers + 401 Endpoint Guard Matrix)
      var leftCol = el('div', 'sec530-list');

      var probeCard = el('section', 'sec530-card');
      var pHead = el('div', 'sec530-card__head');
      var pTitle = el('div');
      pTitle.appendChild(el('h2', 'sec530-h2', 'Live HTTP Security Header & CSP Audit'));
      pTitle.appendChild(el('div', 'sec530-muted', state.latestProbe
        ? ('Last probed ' + fmtDateUtc(state.latestProbe.probedAt) + ' · ' + state.latestProbe.origin + ' (HTTP ' + state.latestProbe.homeStatus + ', ' + state.latestProbe.homeLatencyMs + ' ms)')
        : 'Click Run Live Security Probe to inspect live headers, CSP, /sw.js, and 401 guards.'));
      pHead.appendChild(pTitle);
      pHead.appendChild(btn(state.probing ? 'Probing Live Origin…' : 'Run Live Security Probe', 'sec530-btn--primary sec530-btn--sm', runProbe, { disabled: state.probing }));
      probeCard.appendChild(pHead);

      if (state.latestProbe && Array.isArray(state.latestProbe.headers)) {
        var hList = el('div', 'sec530-list');
        state.latestProbe.headers.forEach(function (h) {
          var row = el('div', 'sec530-item');
          var rHead = el('div', 'sec530-item__head');
          rHead.appendChild(el('strong', 'sec530-mono', h.header));
          rHead.appendChild(el('span', 'sec530-pill ' + (h.ok ? 'sec530-pill--ok' : (h.present ? 'sec530-pill--warn' : 'sec530-pill--err')), h.ok ? 'PASS' : (h.present ? 'CHECK' : 'MISSING')));
          row.appendChild(rHead);
          row.appendChild(el('code', 'sec530-val-code', h.value || 'Missing'));
          hList.appendChild(row);
        });
        probeCard.appendChild(hList);
      } else {
        probeCard.appendChild(el('div', 'sec530-empty', 'No live probe saved yet. Click "Run Live Security Probe" above to audit production headers and 401 auth guards.'));
      }
      leftCol.appendChild(probeCard);

      // 401 Auth Guard Matrix
      var authCard = el('section', 'sec530-card');
      var aHead = el('div', 'sec530-card__head');
      var aTitle = el('div');
      aTitle.appendChild(el('h2', 'sec530-h2', 'Admin API Unauthenticated 401 Guard Matrix'));
      aTitle.appendChild(el('div', 'sec530-muted', 'Confirms every /api/admin/* Studio route returns clean HTTP 401 (never 200 or 500) without admin credentials.'));
      aHead.appendChild(aTitle);
      if (state.latestProbe) {
        aHead.appendChild(el('span', 'sec530-pill ' + (state.latestProbe.endpointsGuarded === state.latestProbe.endpointsTotal ? 'sec530-pill--ok' : 'sec530-pill--err'),
          state.latestProbe.endpointsGuarded + ' / ' + state.latestProbe.endpointsTotal + ' Guarded'));
      }
      authCard.appendChild(aHead);

      if (state.latestProbe && Array.isArray(state.latestProbe.endpoints)) {
        var tblWrap = el('div', 'sec530-table-wrap');
        var tbl = el('table', 'sec530-table');
        var thead = el('thead');
        var hr = el('tr');
        ['Endpoint', 'HTTP Status', 'Guard Status', 'Latency'].forEach(function (c, idx) {
          hr.appendChild(el('th', idx === 3 ? 'is-num' : '', c));
        });
        thead.appendChild(hr);
        tbl.appendChild(thead);
        var tbody = el('tbody');
        state.latestProbe.endpoints.forEach(function (ep) {
          var tr = el('tr');
          tr.appendChild(el('td', 'sec530-mono', ep.path));
          var tdCode = el('td');
          tdCode.appendChild(el('span', 'sec530-pill ' + (ep.guarded ? 'sec530-pill--ok' : 'sec530-pill--err'), 'HTTP ' + ep.status));
          tr.appendChild(tdCode);
          tr.appendChild(el('td', '', ep.guarded ? 'Protected (401/403)' : 'Exposed / Error'));
          tr.appendChild(el('td', 'is-num', ep.ms + ' ms'));
          tbody.appendChild(tr);
        });
        tbl.appendChild(tbody);
        tblWrap.appendChild(tbl);
        authCard.appendChild(tblWrap);
      } else {
        authCard.appendChild(el('div', 'sec530-empty', 'Run the live security probe to test all 13 Studio admin endpoints for clean HTTP 401 auth enforcement.'));
      }
      leftCol.appendChild(authCard);

      // Right column (Sticky): Security & Emergency Policies Form
      var rightCol = el('section', 'sec530-card sec530-sticky');
      var polHead = el('div', 'sec530-card__head');
      var polTitle = el('div');
      polTitle.appendChild(el('h2', 'sec530-h2', 'Security & Emergency Policies'));
      polTitle.appendChild(el('div', 'sec530-muted', 'Persisted to D1 security_policies and synced with ops-sentinel Read-Only Freeze guard.'));
      polHead.appendChild(polTitle);
      rightCol.appendChild(polHead);

      var form = el('form', 'sec530-form');
      form.setAttribute('data-cso-native-actions', '1');

      var fGrid = el('div', 'sec530-form-grid');

      var ttlF = el('div', 'sec530-field');
      ttlF.appendChild(el('label', 'sec530-label', 'Admin Session TTL (hours)'));
      var ttlIn = el('input', 'sec530-input');
      ttlIn.type = 'number';
      ttlIn.min = '1';
      ttlIn.max = '168';
      ttlIn.value = String(state.policies.session_ttl_hours || 12);
      ttlF.appendChild(ttlIn);

      var rpmF = el('div', 'sec530-field');
      rpmF.appendChild(el('label', 'sec530-label', 'Admin Rate Limit (req/min)'));
      var rpmIn = el('input', 'sec530-input');
      rpmIn.type = 'number';
      rpmIn.min = '10';
      rpmIn.max = '2000';
      rpmIn.value = String(state.policies.admin_rate_limit_rpm || 120);
      rpmF.appendChild(rpmIn);

      var retF = el('div', 'sec530-field');
      retF.appendChild(el('label', 'sec530-label', 'Backup Retention (days)'));
      var retIn = el('input', 'sec530-input');
      retIn.type = 'number';
      retIn.min = '7';
      retIn.max = '365';
      retIn.value = String(state.policies.backup_retention_days || 30);
      retF.appendChild(retIn);

      var cspF = el('div', 'sec530-field');
      cspF.appendChild(el('label', 'sec530-label', 'CSP Enforcement Mode'));
      var cspSel = el('select', 'sec530-select');
      [['strict-self', "Strict ('self' only, zero inline)"], ['strict-report', 'Strict + Audit Reporting']].forEach(function (pair) {
        var opt = el('option', '', pair[1]);
        opt.value = pair[0];
        if (state.policies.csp_enforcement_mode === pair[0]) opt.selected = true;
        cspSel.appendChild(opt);
      });
      cspF.appendChild(cspSel);

      fGrid.append(ttlF, rpmF, retF, cspF);
      form.appendChild(fGrid);

      // Read-only maintenance toggle
      var maintRow = el('div', 'sec530-toggle-row' + (state.policies.public_read_only_maintenance ? ' is-warn' : ''));
      var maintText = el('div');
      maintText.appendChild(el('strong', 'sec530-label', 'Public Read-Only Maintenance Mode'));
      maintText.appendChild(el('div', 'sec530-muted', 'Blocks public POST/PUT/DELETE writes with HTTP 503 while keeping browsing & Admin Security Studio operational.'));
      var maintChk = el('input', 'sec530-checkbox');
      maintChk.type = 'checkbox';
      maintChk.checked = Boolean(state.policies.public_read_only_maintenance);
      maintChk.setAttribute('aria-label', 'Toggle Public Read-Only Maintenance Mode');
      maintRow.append(maintText, maintChk);
      form.appendChild(maintRow);

      var banF = el('div', 'sec530-field');
      banF.appendChild(el('label', 'sec530-label', 'Maintenance Notice Banner'));
      var banIn = el('textarea', 'sec530-textarea');
      banIn.rows = 2;
      banIn.value = String(state.policies.maintenance_banner || '');
      banF.appendChild(banIn);
      form.appendChild(banF);

      // Immutable guardrails info pills
      var guardPills = el('div', 'sec530-group');
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', 'X-CSO-CSRF: 1 Enforced'));
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', 'Zero Inline Style/Script'));
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', 'SW /admin* Network-Only'));
      form.appendChild(guardPills);

      var formFoot = el('div', 'sec530-group');
      formFoot.appendChild(btn(state.savingPolicies ? 'Saving Policies…' : 'Save Security Policies', 'sec530-btn--primary', null, { type: 'submit', disabled: state.savingPolicies }));
      if (state.policies.updated_at) {
        formFoot.appendChild(el('span', 'sec530-muted', 'Updated ' + fmtDateUtc(state.policies.updated_at)));
      }
      form.appendChild(formFoot);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        savePolicies({
          session_ttl_hours: Number(ttlIn.value) || 12,
          admin_rate_limit_rpm: Number(rpmIn.value) || 120,
          backup_retention_days: Number(retIn.value) || 30,
          csp_enforcement_mode: cspSel.value,
          public_read_only_maintenance: maintChk.checked,
          maintenance_banner: banIn.value
        });
      });

      rightCol.appendChild(form);
      split.append(leftCol, rightCol);
      return split;
    }

    // ---------- TAB 3: D1 Inventory & R2 Backup Vault ----------
    function renderBackupsTab() {
      var split = el('div', 'sec530-split');

      // Left column: Live Table-by-Table Bucket A & Companion D1 Inventory
      var invCard = el('section', 'sec530-card');
      var invHead = el('div', 'sec530-card__head');
      var invTitle = el('div');
      invTitle.appendChild(el('h2', 'sec530-h2', 'Live Cloudflare D1 Table Inventory'));
      invTitle.appendChild(el('div', 'sec530-muted', state.kpis.d1TablesCount + ' live tables · ' + state.kpis.totalD1Rows.toLocaleString() + ' total rows (' + (state.kpis.bucketARows || 0).toLocaleString() + ' Bucket A rows)'));
      invHead.appendChild(invTitle);
      invCard.appendChild(invHead);

      var filterRow = el('div', 'sec530-filter-row');
      var qIn = el('input', 'sec530-input');
      qIn.type = 'search';
      qIn.placeholder = 'Filter tables or hubs (e.g., job, scheme, study)…';
      qIn.value = state.invSearch;
      qIn.addEventListener('input', function () {
        state.invSearch = qIn.value;
        draw();
      });
      filterRow.appendChild(qIn);

      [['all', 'All Tables'], ['bucketA', 'Bucket A Only'], ['nonEmpty', 'With Rows (>0)'], ['config', 'Config & Ops']].forEach(function (pair) {
        filterRow.appendChild(btn(pair[1], (state.invTier === pair[0] ? 'is-active ' : '') + 'sec530-btn--sm', function () {
          state.invTier = pair[0];
          draw();
        }));
      });
      invCard.appendChild(filterRow);

      var qLower = state.invSearch.trim().toLowerCase();
      var filteredInv = state.inventory.filter(function (t) {
        if (state.invTier === 'bucketA' && !t.isBucketA) return false;
        if (state.invTier === 'nonEmpty' && t.rows <= 0) return false;
        if (state.invTier === 'config' && t.isBucketA) return false;
        if (qLower && t.name.toLowerCase().indexOf(qLower) === -1 && t.hub.toLowerCase().indexOf(qLower) === -1) return false;
        return true;
      });

      var tblWrap = el('div', 'sec530-table-wrap');
      var tbl = el('table', 'sec530-table');
      var thead = el('thead');
      var hr = el('tr');
      ['Table Name', 'Hub', 'Tier', 'Live Rows'].forEach(function (c, idx) {
        hr.appendChild(el('th', idx === 3 ? 'is-num' : '', c));
      });
      thead.appendChild(hr);
      tbl.appendChild(thead);
      var tbody = el('tbody');
      if (!filteredInv.length) {
        var emptyTr = el('tr');
        var emptyTd = el('td', 'sec530-muted', 'No D1 tables match this filter.');
        emptyTd.colSpan = 4;
        emptyTr.appendChild(emptyTd);
        tbody.appendChild(emptyTr);
      } else {
        filteredInv.forEach(function (t) {
          var tr = el('tr');
          tr.appendChild(el('td', 'sec530-mono', t.name));
          tr.appendChild(el('td', '', t.hub));
          var tierTd = el('td');
          tierTd.appendChild(el('span', 'sec530-pill ' + (t.isBucketA ? 'sec530-pill--ok' : 'sec530-pill--info'), t.tier));
          tr.appendChild(tierTd);
          tr.appendChild(el('td', 'is-num', t.rows.toLocaleString()));
          tbody.appendChild(tr);
        });
      }
      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      invCard.appendChild(tblWrap);

      // Right column (Sticky): R2 Backup Snapshots Manager
      var vaultCol = el('div', 'sec530-list sec530-sticky');

      var createCard = el('section', 'sec530-card');
      var cHead = el('div', 'sec530-card__head');
      var cTitle = el('div');
      cTitle.appendChild(el('h2', 'sec530-h2', 'Create D1 → R2 Backup Snapshot'));
      cTitle.appendChild(el('div', 'sec530-muted', 'Exports live D1 tables to SHA-256 verified JSON in R2 (' + (state.r2.binding || 'MEDIA') + ').'));
      cHead.appendChild(cTitle);
      createCard.appendChild(cHead);

      var bForm = el('form', 'sec530-form');
      bForm.setAttribute('data-cso-native-actions', '1');

      var lblF = el('div', 'sec530-field');
      lblF.appendChild(el('label', 'sec530-label', 'Snapshot Label'));
      var lblIn = el('input', 'sec530-input');
      lblIn.type = 'text';
      lblIn.placeholder = 'e.g., Pre-deploy Bucket A Full Backup';
      lblIn.value = state.backupLabel;
      lblIn.addEventListener('input', function () { state.backupLabel = lblIn.value; });
      lblF.appendChild(lblIn);

      var scF = el('div', 'sec530-field');
      scF.appendChild(el('label', 'sec530-label', 'Backup Scope'));
      var scSel = el('select', 'sec530-select');
      [
        ['full_d1', 'Full D1 Database (All non-secret tables)'],
        ['content_only', 'Content Only (Bucket A Hubs & Articles)'],
        ['config_only', 'Config Only (Settings, Redirects & Policies)']
      ].forEach(function (pair) {
        var opt = el('option', '', pair[1]);
        opt.value = pair[0];
        if (state.backupScope === pair[0]) opt.selected = true;
        scSel.appendChild(opt);
      });
      scSel.addEventListener('change', function () { state.backupScope = scSel.value; });
      scF.appendChild(scSel);

      var bBtns = el('div', 'sec530-group');
      bBtns.appendChild(btn(state.backingUp ? 'Uploading to R2…' : 'Create R2 Backup Snapshot', 'sec530-btn--primary', null, { type: 'submit', disabled: state.backingUp || !state.r2.bound }));
      bBtns.appendChild(btn(state.exportingLive ? 'Generating…' : 'Export Live JSON Only', 'sec530-btn--sm', function () {
        downloadLiveDump(scSel.value);
      }, { disabled: state.exportingLive }));

      bForm.append(lblF, scF, bBtns);
      bForm.addEventListener('submit', function (e) {
        e.preventDefault();
        createBackup(lblIn.value, scSel.value);
      });
      createCard.appendChild(bForm);
      vaultCol.appendChild(createCard);

      // Saved Snapshots Vault List
      var listCard = el('section', 'sec530-card');
      var lHead = el('div', 'sec530-card__head');
      lHead.appendChild(el('h2', 'sec530-h2', 'Saved R2 Backup Snapshots (' + state.snapshots.length + ')'));
      listCard.appendChild(lHead);

      if (!state.snapshots.length) {
        listCard.appendChild(el('div', 'sec530-empty', 'No R2 backup snapshots created yet. Click "Create R2 Backup Snapshot" above to archive your first SHA-256 verified D1 snapshot.'));
      } else {
        var sList = el('div', 'sec530-list');
        state.snapshots.forEach(function (snap) {
          var item = el('article', 'sec530-item');
          var iHead = el('div', 'sec530-item__head');
          iHead.appendChild(el('strong', '', snap.label || snap.id));
          iHead.appendChild(el('span', 'sec530-pill sec530-pill--info', snap.scope || 'full_d1'));
          item.appendChild(iHead);

          var meta = el('div', 'sec530-item__meta');
          meta.appendChild(el('span', 'sec530-pill', (snap.tables_count || 0) + ' tables'));
          meta.appendChild(el('span', 'sec530-pill', Number(snap.rows_count || 0).toLocaleString() + ' rows'));
          meta.appendChild(el('span', 'sec530-pill', fmtBytes(snap.size_bytes)));
          if (snap.checksum_sha256) {
            meta.appendChild(el('span', 'sec530-pill sec530-pill--ok sec530-mono', 'SHA-256 ' + String(snap.checksum_sha256).slice(0, 14) + '…'));
          }
          item.appendChild(meta);

          item.appendChild(el('div', 'sec530-muted sec530-mono', (snap.r2_key || '') + ' · ' + fmtDateUtc(snap.created_at)));

          var acts = el('div', 'sec530-item__actions');
          acts.appendChild(btn('Download JSON', 'sec530-btn--ok sec530-btn--sm', function () { downloadSnapshot(snap); }));
          acts.appendChild(btn('Delete Snapshot', 'sec530-btn--danger sec530-btn--sm', function () { deleteSnapshot(snap); }));
          item.appendChild(acts);
          sList.appendChild(item);
        });
        listCard.appendChild(sList);
      }
      vaultCol.appendChild(listCard);

      split.append(invCard, vaultCol);
      return split;
    }

    // ---------- TAB 4: Security & Ops Audit Trail ----------
    function renderAuditTab() {
      var card = el('section', 'sec530-card');
      var head = el('div', 'sec530-card__head');
      var tWrap = el('div');
      tWrap.appendChild(el('h2', 'sec530-h2', 'Security & Ops Audit Trail'));
      tWrap.appendChild(el('div', 'sec530-muted', 'Immutable D1 record of every edge cache purge, live security probe, policy update, and backup operation.'));
      head.appendChild(tWrap);

      var filterRow = el('div', 'sec530-filter-row');
      var qIn = el('input', 'sec530-input');
      qIn.type = 'search';
      qIn.placeholder = 'Search actor, target, or detail…';
      qIn.value = state.auditSearch;
      qIn.addEventListener('input', function () {
        state.auditSearch = qIn.value;
        draw();
      });
      filterRow.appendChild(qIn);

      [
        ['all', 'All Events'],
        ['purge_edge_cache', 'Cache Purges'],
        ['run_security_probe', 'Security Probes'],
        ['save_security_policies', 'Policy Updates'],
        ['backup', 'Backups & Exports']
      ].forEach(function (pair) {
        filterRow.appendChild(btn(pair[1], (state.auditActionFilter === pair[0] ? 'is-active ' : '') + 'sec530-btn--sm', function () {
          state.auditActionFilter = pair[0];
          draw();
        }));
      });

      var qLower = state.auditSearch.trim().toLowerCase();
      var filteredAudit = state.auditLog.filter(function (ev) {
        if (state.auditActionFilter === 'backup') {
          if (!/backup|export_live_d1/.test(ev.action_type || '')) return false;
        } else if (state.auditActionFilter !== 'all' && ev.action_type !== state.auditActionFilter) {
          return false;
        }
        if (qLower) {
          var hay = ((ev.action_type || '') + ' ' + (ev.actor_label || '') + ' ' + (ev.target_label || '') + ' ' + (ev.detail_text || '')).toLowerCase();
          if (hay.indexOf(qLower) === -1) return false;
        }
        return true;
      });

      head.appendChild(btn('Export Audit CSV (' + filteredAudit.length + ')', 'sec530-btn--sm', function () {
        exportCsv('csodisha-security-audit-' + new Date().toISOString().slice(0, 10) + '.csv', filteredAudit);
      }));
      card.appendChild(head);
      card.appendChild(filterRow);

      if (!filteredAudit.length) {
        card.appendChild(el('div', 'sec530-empty', 'No security audit events recorded for this filter yet.'));
      } else {
        var list = el('div', 'sec530-list');
        filteredAudit.forEach(function (ev) {
          var row = el('article', 'sec530-item');
          var rHead = el('div', 'sec530-item__head');
          var left = el('div', 'sec530-item__meta');
          var pillCls = ev.status === 'error' ? 'sec530-pill--err' : (ev.status === 'warn' ? 'sec530-pill--warn' : 'sec530-pill--ok');
          left.appendChild(el('span', 'sec530-pill ' + pillCls, ev.action_type || 'ops'));
          left.appendChild(el('strong', '', ev.target_label || 'Platform'));
          left.appendChild(el('span', 'sec530-muted', 'by ' + (ev.actor_label || 'Admin')));
          rHead.appendChild(left);
          rHead.appendChild(el('span', 'sec530-muted sec530-mono', fmtDateUtc(ev.created_at)));
          row.appendChild(rHead);
          if (ev.detail_text) row.appendChild(el('div', 'sec530-muted', ev.detail_text));
          list.appendChild(row);
        });
        card.appendChild(list);
      }

      return card;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'sec530-wrap');

      // 1. Sticky Top Action Bar
      var bar = el('div', 'sec530-bar');
      var leftActs = el('div', 'sec530-group');
      leftActs.appendChild(btn(state.purgingScope === 'all' ? 'Purging Caches…' : 'Purge All Edge Caches', 'sec530-btn--primary', function () {
        purgeScope('all', 'All Portals');
      }, { disabled: Boolean(state.purgingScope) }));
      leftActs.appendChild(btn(state.backingUp ? 'Creating Backup…' : 'Create D1 → R2 Backup Now', 'sec530-btn--ok', function () {
        createBackup('', 'full_d1');
      }, { disabled: state.backingUp || !state.r2.bound }));
      leftActs.appendChild(btn(state.probing ? 'Running Probe…' : 'Run Live Security Probe', 'sec530-btn--info', runProbe, { disabled: state.probing }));
      leftActs.appendChild(btn(state.exportingLive ? 'Exporting D1…' : 'Download Live D1 JSON', '', function () {
        downloadLiveDump('full_d1');
      }, { disabled: state.exportingLive }));

      var rightActs = el('div', 'sec530-group');
      rightActs.appendChild(el('span', 'sec530-pill', 'Synced ' + fmtUtc(state.syncedAt)));
      rightActs.appendChild(btn('↻ Refresh', '', function () { loadData(false); }, { disabled: state.loading }));
      bar.append(leftActs, rightActs);
      wrap.appendChild(bar);

      if (state.error) {
        wrap.appendChild(el('div', 'sec530-banner-err', state.error));
      }

      // 2. 6-Card Clickable Real KPI Strip
      var kpisEl = el('div', 'sec530-kpis');
      var score = Number(state.kpis.securityScore || 0);
      var kpiSpecs = [
        {
          lbl: 'Security & CSP Score',
          val: score + ' / 100',
          sub: state.latestProbe ? (state.latestProbe.endpointsGuarded + '/' + state.latestProbe.endpointsTotal + ' 401-guarded') : 'Strict CSP + CSRF',
          cls: score >= 90 ? 'sec530-kpi--ok' : (score >= 70 ? 'sec530-kpi--warn' : 'sec530-kpi--err'),
          tab: 'headers'
        },
        {
          lbl: 'Active SW Cache',
          val: String(state.kpis.swCacheVersion || state.swCacheVersion).replace('cso-candidate-cache-', ''),
          sub: state.kpis.swCacheVersion || state.swCacheVersion,
          cls: 'sec530-kpi--ok',
          tab: 'cache'
        },
        {
          lbl: 'Live D1 Tables',
          val: Number(state.kpis.d1TablesCount || 0).toLocaleString(),
          sub: 'Non-destructive inventory',
          cls: '',
          tab: 'backups'
        },
        {
          lbl: 'Total Bucket A Rows',
          val: Number(state.kpis.bucketARows || state.kpis.totalD1Rows || 0).toLocaleString(),
          sub: Number(state.kpis.totalD1Rows || 0).toLocaleString() + ' total D1 rows',
          cls: '',
          tab: 'backups'
        },
        {
          lbl: 'R2 Backup Snapshots',
          val: Number(state.kpis.savedSnapshotsCount || 0).toLocaleString(),
          sub: state.r2.bound ? ('R2 ' + state.r2.binding) : 'R2 unbound',
          cls: '',
          tab: 'backups'
        },
        {
          lbl: 'Audit Log Events',
          val: Number(state.kpis.auditEventsCount || 0).toLocaleString(),
          sub: 'Cache, probes & backups',
          cls: '',
          tab: 'audit'
        }
      ];
      kpiSpecs.forEach(function (k) {
        var b = el('button', 'sec530-kpi' + (k.cls ? ' ' + k.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'sec530-kpi__lbl', k.lbl));
        b.appendChild(el('span', 'sec530-kpi__val', k.val));
        b.appendChild(el('span', 'sec530-kpi__sub', k.sub));
        b.addEventListener('click', function () {
          state.tab = k.tab;
          draw();
        });
        kpisEl.appendChild(b);
      });
      wrap.appendChild(kpisEl);

      // 3. Clean 4-Tab Bar with Live Count Badges
      var tabsEl = el('div', 'sec530-tabs');
      tabsEl.setAttribute('role', 'tablist');
      [
        { key: 'cache', label: 'Edge Cache & Service Worker Control', badge: state.cacheHubs.length || 12 },
        { key: 'headers', label: 'Security Headers, CSRF & Auth Guard', badge: state.latestProbe ? (state.latestProbe.endpointsGuarded + '/' + state.latestProbe.endpointsTotal) : '13' },
        { key: 'backups', label: 'D1 Inventory & R2 Backup Vault', badge: state.snapshots.length },
        { key: 'audit', label: 'Security & Ops Audit Trail', badge: state.kpis.auditEventsCount || state.auditLog.length }
      ].forEach(function (t) {
        var tb = el('button', 'sec530-btn' + (state.tab === t.key ? ' is-active' : ''));
        tb.type = 'button';
        tb.setAttribute('role', 'tab');
        tb.setAttribute('aria-selected', state.tab === t.key ? 'true' : 'false');
        tb.appendChild(el('span', '', t.label));
        tb.appendChild(el('span', 'sec530-tab-badge', String(t.badge)));
        tb.addEventListener('click', function () {
          state.tab = t.key;
          draw();
        });
        tabsEl.appendChild(tb);
      });
      wrap.appendChild(tabsEl);

      // 4. Active Tab Workspace
      if (state.loading && !state.inventory.length && !state.cacheHubs.length) {
        wrap.appendChild(el('div', 'sec530-card sec530-muted', 'Loading live D1 inventory, R2 Backup Vault, Service Worker status & Security Audit Log…'));
      } else if (state.tab === 'cache') {
        wrap.appendChild(renderCacheTab());
      } else if (state.tab === 'headers') {
        wrap.appendChild(renderHeadersTab());
      } else if (state.tab === 'backups') {
        wrap.appendChild(renderBackupsTab());
      } else {
        wrap.appendChild(renderAuditTab());
      }

      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOSecurityStudioV530 = { render: render };
})();

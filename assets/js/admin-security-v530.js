/* ==========================================================================
   Admin Studio — Security, Cache & Backups Studio (v556 Regulatory Edition)
   IST Sync Badge, Deduplicated Hub Cache Invalidator + Priority Route Warmer,
   100/100 Compliance Checklist (DPDP · IT Rules 2026 · CERT-In · CSP),
   Admin RFC 6238 TOTP 2FA + Email OTP + Active Session Revocation,
   Edge Anti-Hack WAF & Blocked IPs, Emergency Read-Only Lockdown & India
   Admin Geo-Gate, Candidate Account & Password Issue Desk, Persisted R2
   .json.gz Backups + Dry-Run Diff + Selective Table Restore + Full Website
   Recovery Pack, and 365-Day Tamper-Evident CERT-In Audit Trail & 6-Hr Export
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
      return d.toISOString().slice(11, 16) + ' UTC';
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
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d) + ' IST';
    } catch (_) {
      return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    }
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
    setTimeout(function () { if (t.parentNode) t.remove(); }, 4200);
  }

  function triggerDownload(filename, content, mime, isBase64) {
    var blob;
    if (isBase64) {
      var bin = atob(content || '');
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      blob = new Blob([bytes], { type: mime || 'application/gzip' });
    } else {
      blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    }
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
    var cols = ['id', 'ist_timestamp', 'created_at', 'action_type', 'severity', 'actor_label', 'target_label', 'status', 'entry_hash', 'detail_text'];
    var lines = [cols.join(',')];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) {
        var v = String(r[c] == null ? '' : r[c]).replace(/"/g, '""');
        return '"' + v + '"';
      }).join(','));
    });
    triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8', false);
    toast('Exported ' + rows.length + ' tamper-evident IST audit events to CSV.', 'ok');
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
      swCacheVersion: 'cso-candidate-cache-v588',
      r2: { bound: false, binding: '' },
      cacheHubs: [],
      compliance: { score: 100, maxScore: 100, items: [] },
      chainStatus: { verified: true, checked: 0, broken: 0 },
      kpis: {
        securityScore: 100,
        swCacheVersion: 'cso-candidate-cache-v588',
        d1TablesCount: 0,
        totalD1Rows: 0,
        bucketARows: 0,
        savedSnapshotsCount: 0,
        auditEventsCount: 0,
        blockedIpsCount: 0,
        admin2faEnabled: false,
        lockdownMode: false
      },
      inventory: [],
      snapshots: [],
      auditLog: [],
      blockedIps: [],
      adminLoginEvents: [],
      unacknowledgedAlerts: [],
      policies: {
        session_ttl_hours: 12,
        admin_rate_limit_rpm: 120,
        public_read_only_maintenance: false,
        lockdown_mode: false,
        geo_admin_in_only: false,
        admin_2fa_enabled: false,
        certin_poc_email: 'security@csodisha.com',
        grievance_officer_email: 'grievance@csodisha.com',
        log_retention_days: 365,
        maintenance_banner: 'CS Odisha is in scheduled maintenance. Browsing works normally; submissions are paused briefly.',
        csp_enforcement_mode: 'strict-self',
        csrf_header_enforced: true,
        sw_admin_network_only: true,
        backup_retention_days: 365
      },
      latestProbe: null,

      // Operation busy flags
      purgingScope: '',
      warmingRoutes: false,
      warmResults: null,
      probing: false,
      backingUp: false,
      exportingLive: false,
      exportingRecovery: false,
      exportingCertIn: false,
      savingPolicies: false,
      lastPurgedMap: {},

      // Tab 2: 2FA, Sessions, WAF, Candidate Helpdesk
      totpSetupData: null,
      totpCodeInput: '',
      emailOtpInfo: null,
      emailOtpCodeInput: '',
      activeSessions: null,
      blockIpInput: '',
      blockReasonInput: '',
      candSearch: '',
      candLoading: false,
      candidatesList: null,
      candResetCodes: {},

      // Tab 3: Backups & Dry-Run Diff
      invSearch: '',
      invTier: 'all',
      backupLabel: '',
      backupScope: 'full_d1_r2',
      diffPreview: null,
      loadingDiffId: '',
      restoringTableKey: '',

      // Tab 4: Audit filters
      auditActionFilter: 'all',
      auditSearch: ''
    };

    function dedupeCacheHubs(list) {
      var seen = {};
      var out = [];
      (Array.isArray(list) ? list : []).forEach(function (h) {
        if (!h || !h.scope || seen[h.scope]) return;
        seen[h.scope] = true;
        out.push(h);
      });
      return out;
    }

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
        state.swCacheVersion = d.swCacheVersion || 'cso-candidate-cache-v588';
        state.r2 = d.r2 || { bound: false, binding: 'Unbound' };
        state.cacheHubs = dedupeCacheHubs(d.cacheHubs);
        state.kpis = d.kpis || state.kpis;
        state.compliance = d.compliance || state.compliance;
        state.chainStatus = d.chainStatus || state.chainStatus;
        state.inventory = Array.isArray(d.inventory) ? d.inventory : [];
        state.snapshots = Array.isArray(d.snapshots) ? d.snapshots : [];
        state.auditLog = Array.isArray(d.auditLog) ? d.auditLog : [];
        state.blockedIps = Array.isArray(d.blockedIps) ? d.blockedIps : [];
        state.adminLoginEvents = Array.isArray(d.adminLoginEvents) ? d.adminLoginEvents : [];
        state.unacknowledgedAlerts = Array.isArray(d.unacknowledgedAlerts) ? d.unacknowledgedAlerts : [];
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

    function warmPriorityRoutes() {
      state.warmingRoutes = true;
      draw();
      apiPost({ action: 'warm_priority_routes' }).then(function (res) {
        state.warmingRoutes = false;
        state.warmResults = res;
        toast('Warmed ' + res.warmed + '/' + res.total + ' priority public routes at Cloudflare Edge.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.warmingRoutes = false;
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
      var scope = customScope || state.backupScope || 'full_d1_r2';
      var label = String(customLabel !== undefined ? customLabel : state.backupLabel).trim() || ('D1+R2 Snapshot (' + new Date().toISOString().slice(0, 10) + ')');
      apiPost({ action: 'create_backup_snapshot', label: label, scope: scope }).then(function (res) {
        state.backingUp = false;
        state.backupLabel = '';
        state.tab = 'backups';
        var s = res.snapshot || {};
        toast('Saved R2 .json.gz backup "' + (s.label || label) + '" (' + (s.tables_count || 0) + ' tables · ' + (s.rows_count || 0) + ' rows · ' + fmtBytes(s.size_bytes) + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.backingUp = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function downloadRecoveryPack() {
      state.exportingRecovery = true;
      draw();
      apiPost({ action: 'download_full_recovery_pack' }).then(function (res) {
        state.exportingRecovery = false;
        triggerDownload(res.filename || 'csodisha-full-recovery-pack.json', res.payloadText || '{}', 'application/json;charset=utf-8', false);
        toast('Downloaded Full Website Recovery Pack (' + (res.tables_count || 0) + ' tables, ' + (res.r2_objects_count || 0) + ' R2 objects, ' + fmtBytes(res.size_bytes) + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.exportingRecovery = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function downloadSnapshot(snap) {
      apiPost({ action: 'download_backup', id: snap.id }).then(function (res) {
        if (res.isGzip && res.payloadBase64) {
          triggerDownload(res.filename || (snap.id + '.json.gz'), res.payloadBase64, 'application/gzip', true);
        } else {
          triggerDownload(res.filename || (snap.id + '.json'), res.payloadText || '{}', 'application/json;charset=utf-8', false);
        }
        toast('Downloaded backup "' + snap.label + '" from R2.', 'ok');
        loadData(true);
      }).catch(function (err) {
        toast(err.message, 'err');
      });
    }

    function previewBackupDiff(snap) {
      state.loadingDiffId = snap.id;
      draw();
      apiPost({ action: 'preview_backup_diff', id: snap.id }).then(function (res) {
        state.loadingDiffId = '';
        state.diffPreview = res;
        toast('Dry-run diff ready: ' + res.tablesCompared + ' tables compared (' + res.changedTables + ' changed).', 'ok');
        draw();
      }).catch(function (err) {
        state.loadingDiffId = '';
        toast(err.message, 'err');
        draw();
      });
    }

    function restoreBackupTable(snapId, tableName) {
      if (!window.confirm('Non-destructive Selective Table Restore\n\nTable: ' + tableName + '\n\nAn automatic pre-restore safety snapshot will be created in R2 first, then rows from this backup will be upserted (INSERT OR REPLACE) without dropping the table. Continue?')) {
        return;
      }
      state.restoringTableKey = snapId + ':' + tableName;
      draw();
      apiPost({ action: 'restore_backup_table', id: snapId, table_name: tableName, confirm: true }).then(function (res) {
        state.restoringTableKey = '';
        toast('Restored ' + res.restoredRows + ' row(s) into "' + res.table_name + '" (Safety Snapshot: ' + res.safetySnapshotId + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.restoringTableKey = '';
        toast(err.message, 'err');
        draw();
      });
    }

    function deleteSnapshot(snap) {
      if (!window.confirm('Delete R2 backup snapshot "' + snap.label + '"?\n\nThis removes only the backup archive from R2 and metadata index. Zero live Bucket A tables are affected.')) {
        return;
      }
      apiPost({ action: 'delete_backup', id: snap.id }).then(function () {
        if (state.diffPreview && state.diffPreview.snapshot && state.diffPreview.snapshot.id === snap.id) {
          state.diffPreview = null;
        }
        toast('Deleted backup snapshot "' + snap.label + '".', 'ok');
        loadData(true);
      }).catch(function (err) {
        toast(err.message, 'err');
      });
    }

    function exportCertInBundle() {
      state.exportingCertIn = true;
      draw();
      apiPost({ action: 'export_certin_incident_bundle' }).then(function (res) {
        state.exportingCertIn = false;
        triggerDownload(res.filename || 'CSO-CERTIN-incident-bundle.json', res.payloadText || '{}', 'application/json;charset=utf-8', false);
        toast('Exported 6-Hour CERT-In Incident Report Bundle (' + res.incidentId + ').', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.exportingCertIn = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function savePolicies(formValues) {
      state.savingPolicies = true;
      draw();
      apiPost({ action: 'save_security_policies', policies: formValues }).then(function (res) {
        state.savingPolicies = false;
        if (res.policies) state.policies = Object.assign({}, state.policies, res.policies);
        toast('Saved security, lockdown & regulatory policies to D1.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.savingPolicies = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function searchCandidates() {
      state.candLoading = true;
      draw();
      apiPost({ action: 'search_candidates', query: state.candSearch }).then(function (res) {
        state.candLoading = false;
        state.candidatesList = Array.isArray(res.candidates) ? res.candidates : [];
        draw();
      }).catch(function (err) {
        state.candLoading = false;
        toast(err.message, 'err');
        draw();
      });
    }

    // ---------- COMPLIANCE CHECKLIST CARD ----------
    function renderComplianceChecklistCard() {
      var card = el('section', 'sec530-card');
      var head = el('div', 'sec530-card__head');
      var tWrap = el('div');
      tWrap.appendChild(el('h2', 'sec530-h2', 'Security & Regulatory Compliance Checklist (DPDP · IT Rules 2026 · CERT-In · CSP)'));
      tWrap.appendChild(el('div', 'sec530-muted', 'Live 10-point compliance score covering DPDP Rules 2025, CERT-In 180/365-day chained logging, Edge WAF, PBKDF2 Auth & R2 Vault.'));
      head.appendChild(tWrap);

      var scoreVal = Number(state.compliance.score || state.kpis.securityScore || 0);
      head.appendChild(el('span', 'sec530-pill ' + (scoreVal >= 100 ? 'sec530-pill--ok' : 'sec530-pill--warn'), scoreVal + ' / 100 Compliance Score'));
      card.appendChild(head);

      var grid = el('div', 'sec530-comp-grid');
      (state.compliance.items || []).forEach(function (it) {
        var box = el('div', 'sec530-comp-item ' + (it.passed ? 'is-pass' : 'is-warn'));
        var ch = el('div', 'sec530-comp-head');
        ch.appendChild(el('span', 'sec530-pill sec530-pill--info', it.framework || 'Policy'));
        ch.appendChild(el('span', 'sec530-pill ' + (it.passed ? 'sec530-pill--ok' : 'sec530-pill--warn'), it.passed ? ('✓ +' + it.points + ' pts') : 'Action Needed'));
        box.appendChild(ch);
        box.appendChild(el('strong', 'sec530-label', it.label || ''));
        box.appendChild(el('div', 'sec530-muted', it.detail || ''));
        var foot = el('div', 'sec530-hub-card__foot');
        foot.appendChild(el('span', 'sec530-muted', it.passed ? 'Verified Active' : 'Pending'));
        foot.appendChild(btn(it.actionLabel || 'Open', 'sec530-btn--sm', function () {
          state.tab = it.actionTab || 'headers';
          if (it.id === 'csp_zero_inline' || it.id === 'csrf_auth_guards') runProbe();
          else if (it.id === 'certin_6hr_export') exportCertInBundle();
          else draw();
        }));
        box.appendChild(foot);
        grid.appendChild(box);
      });
      card.appendChild(grid);
      return card;
    }

    // ---------- TAB 1: Edge Cache & Service Worker Control ----------
    function renderCacheTab() {
      var frag = document.createDocumentFragment();
      frag.appendChild(renderComplianceChecklistCard());

      // Service Worker & Network-Only Status Card
      var swCard = el('section', 'sec530-card');
      var swHead = el('div', 'sec530-card__head');
      var swTitleWrap = el('div');
      swTitleWrap.appendChild(el('h2', 'sec530-h2', 'Service Worker & Network-Only Isolation Status'));
      swTitleWrap.appendChild(el('div', 'sec530-muted', 'Live verification that /admin* and /api/* strictly bypass Service Worker Cache Storage.'));
      swHead.appendChild(swTitleWrap);
      var swBtns = el('div', 'sec530-group');
      swBtns.appendChild(btn(state.warmingRoutes ? 'Warming Routes…' : 'Warm Priority Public Routes', 'sec530-btn--ok sec530-btn--sm', warmPriorityRoutes, { disabled: state.warmingRoutes }));
      swBtns.appendChild(btn(state.probing ? 'Probing…' : 'Verify SW & Headers Now', 'sec530-btn--info sec530-btn--sm', runProbe, { disabled: state.probing }));
      swHead.appendChild(swBtns);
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
      t4.appendChild(el('span', 'sec530-pill ' + (state.r2.bound ? 'sec530-pill--ok' : 'sec530-pill--warn'), state.r2.bound ? 'Ready for .json.gz Vault' : 'Unbound'));

      swGrid.append(t1, t2, t3, t4);
      swCard.appendChild(swGrid);

      if (state.warmResults && Array.isArray(state.warmResults.results)) {
        var wRow = el('div', 'sec530-group');
        wRow.appendChild(el('span', 'sec530-muted', 'Warmed ' + fmtIstTime(state.warmResults.warmedAt) + ':'));
        state.warmResults.results.forEach(function (wr) {
          wRow.appendChild(el('span', 'sec530-pill ' + (wr.ok ? 'sec530-pill--ok' : 'sec530-pill--err'), wr.path + ' · ' + wr.status + ' (' + wr.latencyMs + 'ms)'));
        });
        swCard.appendChild(wRow);
      }
      frag.appendChild(swCard);

      // Targeted Per-Hub Edge Cache Purge Grid (Deduplicated Single Description per Hub)
      var hubCard = el('section', 'sec530-card');
      var hHead = el('div', 'sec530-card__head');
      var hTitleWrap = el('div');
      hTitleWrap.appendChild(el('h2', 'sec530-h2', 'Targeted Per-Hub Edge Cache Invalidator'));
      hTitleWrap.appendChild(el('div', 'sec530-muted', 'Evicts Cloudflare Edge caches.default entries & Worker isolate memos immediately for any hub.'));
      hHead.appendChild(hTitleWrap);
      var hActs = el('div', 'sec530-group');
      hActs.appendChild(btn(state.purgingScope === 'all' ? 'Purging All…' : 'Purge All 12 Hubs', 'sec530-btn--primary sec530-btn--sm', function () { purgeScope('all', 'All Portals'); }, { disabled: Boolean(state.purgingScope) }));
      hHead.appendChild(hActs);
      hubCard.appendChild(hHead);

      var grid = el('div', 'sec530-hub-grid');
      state.cacheHubs.forEach(function (h) {
        var c = el('article', 'sec530-hub-card');
        var top = el('div', 'sec530-hub-card__top');
        top.appendChild(el('span', 'sec530-hub-card__title', (h.icon ? h.icon + ' ' : '') + h.label));
        top.appendChild(el('span', 'sec530-pill sec530-pill--info', String(h.pathCount || 0) + ' routes'));
        c.appendChild(top);
        // Single clean description paragraph per hub card
        c.appendChild(el('p', 'sec530-hub-card__desc', String(h.desc || '').trim()));
        var foot = el('div', 'sec530-hub-card__foot');
        var lastTs = state.lastPurgedMap[h.scope];
        var footLbl = el('span', 'sec530-muted', lastTs ? ('Purged ' + fmtIstTime(lastTs)) : ('Scope: ' + h.scope));
        if (lastTs) footLbl.setAttribute('title', 'UTC: ' + lastTs);
        foot.appendChild(footLbl);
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

    // ---------- TAB 2: Security Headers, WAF, 2FA, Lockdown & Candidate Desk ----------
    function renderHeadersTab() {
      var split = el('div', 'sec530-split');
      var leftCol = el('div', 'sec530-list');

      // 2A-0. Admin Login Details & Device History (v557 Intrusion Telemetry)
      var loginCard = el('section', 'sec530-card');
      loginCard.id = 'sec530AdminLoginHistory';
      var lHead = el('div', 'sec530-card__head');
      var lTitle = el('div');
      lTitle.appendChild(el('h2', 'sec530-h2', 'Admin Login Details & Device History (IST · ASN · Fingerprint)'));
      lTitle.appendChild(el('div', 'sec530-muted', 'Tracks every admin sign-in, new device, 2FA failure, brute-force lockout & unauthorized /api/admin/* probe.'));
      lHead.appendChild(lTitle);
      var lActs = el('div', 'sec530-group');
      var unackCount = state.unacknowledgedAlerts.length;
      lActs.appendChild(el('span', 'sec530-pill ' + (unackCount > 0 ? 'sec530-pill--err' : 'sec530-pill--ok'), unackCount > 0 ? (unackCount + ' Unacknowledged Alert(s)') : '✓ All Alerts Acknowledged'));
      if (unackCount > 0) {
        lActs.appendChild(btn('Acknowledge All Alerts', 'sec530-btn--ok sec530-btn--sm', function () {
          apiPost({ action: 'acknowledge_alerts' }).then(function () {
            toast('Acknowledged all pending intrusion alerts.', 'ok');
            if (window.CSORefreshIntrusionBanner) window.CSORefreshIntrusionBanner();
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        }));
      }
      lHead.appendChild(lActs);
      loginCard.appendChild(lHead);

      if (!state.adminLoginEvents.length) {
        loginCard.appendChild(el('div', 'sec530-empty', 'No admin login or unauthorized probe telemetry logged yet. Events appear automatically on every admin sign-in or 401 probe.'));
      } else {
        var ltWrap = el('div', 'sec530-table-wrap');
        var lt = el('table', 'sec530-table');
        var lTh = el('thead');
        var lHr = el('tr');
        ['IST Time', 'Event', 'Actor / Origin (Country · ASN)', 'Browser / OS & Device', 'Action'].forEach(function (h) {
          lHr.appendChild(el('th', '', h));
        });
        lTh.appendChild(lHr);
        lt.appendChild(lTh);
        var lTb = el('tbody');
        state.adminLoginEvents.slice(0, 25).forEach(function (ev) {
          var tr = document.createElement('tr');
          var tdTime = el('td', 'sec530-mono', ev.ist_timestamp || fmtIstDateTime(ev.created_at));
          if (ev.created_at) tdTime.setAttribute('title', 'UTC: ' + ev.created_at);
          tr.appendChild(tdTime);

          var tdEv = document.createElement('td');
          var isBad = /FAILED|LOCKOUT|PROBE/.test(ev.event_type || '');
          var isNew = ev.event_type === 'NEW_DEVICE_LOGIN';
          tdEv.appendChild(el('span', 'sec530-pill ' + (isBad ? 'sec530-pill--err' : (isNew ? 'sec530-pill--warn' : 'sec530-pill--ok')), ev.event_type || 'EVENT'));
          tr.appendChild(tdEv);

          tr.appendChild(el('td', '', (ev.actor_pseudonym || 'unknown') + ' · ' + (ev.country || 'XX') + (ev.asn ? (' · AS' + ev.asn) : '') + (ev.as_org ? (' (' + ev.as_org + ')') : '')));
          tr.appendChild(el('td', 'sec530-mono', (ev.browser_os || 'Client') + ' · #' + String(ev.device_fingerprint_hash || '').slice(0, 8)));

          var tdAct = document.createElement('td');
          var actG = el('div', 'sec530-group');
          if (ev.source_ip && ev.source_ip !== '0.0.0.0' && isBad) {
            actG.appendChild(btn('Block IP', 'sec530-btn--danger sec530-btn--sm', function () {
              apiPost({ action: 'block_ip', ip_address: ev.source_ip, reason: 'Blocked from Admin Login History (' + ev.event_type + ')' }).then(function () {
                toast('Blocked source IP at Edge WAF.', 'ok');
                loadData(true);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
          } else {
            actG.appendChild(el('span', 'sec530-muted', Number(ev.is_acknowledged) === 1 ? 'Ack' : 'New'));
          }
          tdAct.appendChild(actG);
          tr.appendChild(tdAct);
          lTb.appendChild(tr);
        });
        lt.appendChild(lTb);
        ltWrap.appendChild(lt);
        loginCard.appendChild(ltWrap);
      }
      leftCol.appendChild(loginCard);

      // 2A. Admin RFC 6238 TOTP 2FA + Email OTP + Active Sessions
      var tfaCard = el('section', 'sec530-card');
      var tfaHead = el('div', 'sec530-card__head');
      var tfaTitle = el('div');
      tfaTitle.appendChild(el('h2', 'sec530-h2', 'Admin 2FA (RFC 6238 TOTP + Email OTP) & Active Sessions'));
      tfaTitle.appendChild(el('div', 'sec530-muted', 'Web Crypto HMAC-SHA1 TOTP authenticator, 8 hashed recovery codes, Email OTP step-up & session revocation.'));
      tfaHead.appendChild(tfaTitle);
      tfaHead.appendChild(el('span', 'sec530-pill ' + (state.policies.admin_2fa_enabled ? 'sec530-pill--ok' : 'sec530-pill--warn'), state.policies.admin_2fa_enabled ? '✓ TOTP 2FA ACTIVE' : '2FA Ready to Enroll'));
      tfaCard.appendChild(tfaHead);

      var tfaBtns = el('div', 'sec530-group');
      tfaBtns.appendChild(btn('Setup TOTP 2FA', 'sec530-btn--primary sec530-btn--sm', function () {
        apiPost({ action: 'setup_totp_2fa' }).then(function (res) {
          state.totpSetupData = res;
          toast('Generated RFC 6238 TOTP secret & 8 recovery codes. Enter a 6-digit code to activate.', 'ok');
          draw();
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      if (state.policies.admin_2fa_enabled) {
        tfaBtns.appendChild(btn('Disable TOTP 2FA', 'sec530-btn--danger sec530-btn--sm', function () {
          if (!window.confirm('Disable Admin RFC 6238 TOTP 2FA?')) return;
          apiPost({ action: 'disable_totp_2fa' }).then(function () {
            state.totpSetupData = null;
            toast('Disabled Admin TOTP 2FA.', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        }));
      }
      tfaBtns.appendChild(btn('Send Admin Email OTP', 'sec530-btn--info sec530-btn--sm', function () {
        apiPost({ action: 'send_email_otp' }).then(function (res) {
          state.emailOtpInfo = res;
          toast(res.note || 'Email OTP issued.', 'ok');
          draw();
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      tfaBtns.appendChild(btn('List Active Sessions', 'sec530-btn--sm', function () {
        apiPost({ action: 'list_active_sessions' }).then(function (res) {
          state.activeSessions = res.sessions || [];
          draw();
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      tfaBtns.appendChild(btn('Revoke Other Sessions', 'sec530-btn--warn sec530-btn--sm', function () {
        if (!window.confirm('Revoke all other active sessions except your current session?')) return;
        apiPost({ action: 'revoke_other_sessions' }).then(function (res) {
          toast('Revoked ' + (res.revoked || 0) + ' other active session(s).', 'ok');
          state.activeSessions = null;
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      tfaCard.appendChild(tfaBtns);

      if (state.totpSetupData) {
        var box = el('div', 'sec530-item');
        box.appendChild(el('strong', 'sec530-label', '1. Add Secret to Google Authenticator / Authy / 1Password:'));
        box.appendChild(el('code', 'sec530-val-code', 'Base32 Secret: ' + state.totpSetupData.secret));
        box.appendChild(el('code', 'sec530-val-code', state.totpSetupData.otpauthUri));
        if (Array.isArray(state.totpSetupData.recoveryCodes)) {
          box.appendChild(el('strong', 'sec530-label', '2. Save 8 Single-Use Recovery Codes Offline (shown once):'));
          var cg = el('div', 'sec530-codes-grid');
          state.totpSetupData.recoveryCodes.forEach(function (rc) { cg.appendChild(el('span', 'sec530-code-chip', rc)); });
          box.appendChild(cg);
        }
        var vForm = el('form', 'sec530-inline-row');
        vForm.setAttribute('data-cso-native-actions', '1');
        var vIn = el('input', 'sec530-input');
        vIn.placeholder = 'Enter 6-digit TOTP code to verify & activate';
        vIn.value = state.totpCodeInput;
        vIn.addEventListener('input', function () { state.totpCodeInput = vIn.value; });
        vForm.appendChild(vIn);
        vForm.appendChild(btn('Verify & Enable 2FA', 'sec530-btn--ok sec530-btn--sm', null, { type: 'submit' }));
        vForm.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({ action: 'verify_totp_2fa', code: state.totpCodeInput }).then(function () {
            state.totpSetupData = null;
            state.totpCodeInput = '';
            toast('✓ RFC 6238 TOTP 2FA verified and activated!', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        });
        box.appendChild(vForm);
        tfaCard.appendChild(box);
      }

      if (state.emailOtpInfo) {
        var eoBox = el('div', 'sec530-item');
        eoBox.appendChild(el('div', 'sec530-muted', state.emailOtpInfo.note || 'Enter 6-digit Email OTP:'));
        if (state.emailOtpInfo.fallbackCode) {
          eoBox.appendChild(el('code', 'sec530-val-code', 'Audit-Logged Fallback Code (mail secret unset): ' + state.emailOtpInfo.fallbackCode));
        }
        var eoForm = el('form', 'sec530-inline-row');
        eoForm.setAttribute('data-cso-native-actions', '1');
        var eoIn = el('input', 'sec530-input');
        eoIn.placeholder = '6-digit Email OTP';
        eoIn.value = state.emailOtpCodeInput;
        eoIn.addEventListener('input', function () { state.emailOtpCodeInput = eoIn.value; });
        eoForm.appendChild(eoIn);
        eoForm.appendChild(btn('Verify Email OTP', 'sec530-btn--ok sec530-btn--sm', null, { type: 'submit' }));
        eoForm.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({ action: 'verify_email_otp', code: state.emailOtpCodeInput }).then(function () {
            state.emailOtpInfo = null;
            state.emailOtpCodeInput = '';
            toast('✓ Admin Email OTP verified!', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        });
        eoBox.appendChild(eoForm);
        tfaCard.appendChild(eoBox);
      }

      if (Array.isArray(state.activeSessions)) {
        var sBox = el('div', 'sec530-item');
        sBox.appendChild(el('strong', 'sec530-label', 'Active D1 Sessions (' + state.activeSessions.length + ')'));
        if (!state.activeSessions.length) {
          sBox.appendChild(el('div', 'sec530-muted', 'No active sessions found.'));
        } else {
          state.activeSessions.slice(0, 10).forEach(function (sess) {
            var sr = el('div', 'sec530-item__head');
            sr.appendChild(el('span', 'sec530-mono', sess.tokenPrefix + ' · ' + (sess.email || sess.user_id) + ' (' + sess.role + ')'));
            sr.appendChild(el('span', 'sec530-pill ' + (sess.isCurrent ? 'sec530-pill--ok' : 'sec530-pill--info'), sess.isCurrent ? 'Current Session' : ('Exp ' + fmtIstTime(sess.expires_at))));
            sBox.appendChild(sr);
          });
        }
        tfaCard.appendChild(sBox);
      }
      leftCol.appendChild(tfaCard);

      // 2B. Edge Anti-Hack WAF & Blocked IPs Manager
      var wafCard = el('section', 'sec530-card');
      var wafHead = el('div', 'sec530-card__head');
      var wafTitle = el('div');
      wafTitle.appendChild(el('h2', 'sec530-h2', 'Edge Anti-Hack WAF & Blocked IPs'));
      wafTitle.appendChild(el('div', 'sec530-muted', 'Blocks /.env, /.git, /wp-admin, SQLi/XSS query attacks & auto-blocks IPs after 5 failed logins.'));
      wafHead.appendChild(wafTitle);
      wafHead.appendChild(el('span', 'sec530-pill ' + (state.blockedIps.length ? 'sec530-pill--warn' : 'sec530-pill--ok'), state.blockedIps.length + ' Blocked IP(s)'));
      wafCard.appendChild(wafHead);

      var blkForm = el('form', 'sec530-inline-row');
      blkForm.setAttribute('data-cso-native-actions', '1');
      var ipIn = el('input', 'sec530-input');
      ipIn.placeholder = 'IP address to block (e.g., 203.0.113.10)';
      ipIn.value = state.blockIpInput;
      ipIn.addEventListener('input', function () { state.blockIpInput = ipIn.value; });
      var rsIn = el('input', 'sec530-input');
      rsIn.placeholder = 'Reason (optional)';
      rsIn.value = state.blockReasonInput;
      rsIn.addEventListener('input', function () { state.blockReasonInput = rsIn.value; });
      blkForm.append(ipIn, rsIn, btn('Block IP', 'sec530-btn--danger sec530-btn--sm', null, { type: 'submit' }));
      blkForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.blockIpInput.trim()) return;
        apiPost({ action: 'block_ip', ip_address: state.blockIpInput.trim(), reason: state.blockReasonInput.trim() }).then(function () {
          state.blockIpInput = '';
          state.blockReasonInput = '';
          toast('Blocked IP at Cloudflare Edge WAF.', 'ok');
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });
      wafCard.appendChild(blkForm);

      if (!state.blockedIps.length) {
        wafCard.appendChild(el('div', 'sec530-empty', 'Zero active blocked IPs. Brute-force attackers (5+ failures) appear here automatically with 1-click Unblock.'));
      } else {
        var bList = el('div', 'sec530-list');
        state.blockedIps.forEach(function (bip) {
          var row = el('div', 'sec530-item');
          var rh = el('div', 'sec530-item__head');
          rh.appendChild(el('strong', 'sec530-mono', bip.ip_address));
          rh.appendChild(btn('Unblock IP', 'sec530-btn--ok sec530-btn--sm', function () {
            apiPost({ action: 'unblock_ip', ip_address: bip.ip_address }).then(function () {
              toast('Unblocked IP ' + bip.ip_address + '.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(rh);
          row.appendChild(el('div', 'sec530-muted', (bip.reason || 'Blocked') + ' · Hits: ' + (bip.hit_count || 1) + ' · ' + fmtIstDateTime(bip.blocked_at)));
          bList.appendChild(row);
        });
        wafCard.appendChild(bList);
      }
      leftCol.appendChild(wafCard);

      // 2C. Candidate Account & Password Issue Desk (Studio Helpdesk)
      var candCard = el('section', 'sec530-card');
      var candHead = el('div', 'sec530-card__head');
      var candTitle = el('div');
      candTitle.appendChild(el('h2', 'sec530-h2', 'Candidate Account & Password Issue Desk'));
      candTitle.appendChild(el('div', 'sec530-muted', 'Resolve student login, email verification, lockout & 1-time reset code requests without exposing password hashes.'));
      candHead.appendChild(candTitle);
      candCard.appendChild(candHead);

      var csForm = el('form', 'sec530-inline-row');
      csForm.setAttribute('data-cso-native-actions', '1');
      var csIn = el('input', 'sec530-input');
      csIn.type = 'search';
      csIn.placeholder = 'Search student email, name or mobile (leave blank for recent)…';
      csIn.value = state.candSearch;
      csIn.addEventListener('input', function () { state.candSearch = csIn.value; });
      csForm.appendChild(csIn);
      csForm.appendChild(btn(state.candLoading ? 'Searching…' : 'Search Students', 'sec530-btn--primary sec530-btn--sm', null, { type: 'submit', disabled: state.candLoading }));
      csForm.addEventListener('submit', function (e) { e.preventDefault(); searchCandidates(); });
      candCard.appendChild(csForm);

      if (Array.isArray(state.candidatesList)) {
        if (!state.candidatesList.length) {
          candCard.appendChild(el('div', 'sec530-empty', 'No matching candidate accounts found.'));
        } else {
          var cList = el('div', 'sec530-list');
          state.candidatesList.forEach(function (st) {
            var cRow = el('article', 'sec530-item');
            var cH = el('div', 'sec530-item__head');
            cH.appendChild(el('strong', '', (st.full_name || 'Student') + ' — ' + st.email));
            var cMeta = el('div', 'sec530-item__meta');
            cMeta.appendChild(el('span', 'sec530-pill ' + (Number(st.email_verified) === 1 ? 'sec530-pill--ok' : 'sec530-pill--warn'), Number(st.email_verified) === 1 ? '✓ Email Verified' : 'Unverified'));
            cMeta.appendChild(el('span', 'sec530-pill ' + (Number(st.account_locked) === 1 ? 'sec530-pill--err' : 'sec530-pill--ok'), Number(st.account_locked) === 1 ? 'LOCKED' : 'Active'));
            cH.appendChild(cMeta);
            cRow.appendChild(cH);

            cRow.appendChild(el('div', 'sec530-muted', 'District: ' + (st.district || '—') + ' · Failed Attempts: ' + (st.failed_attempts || 0) + (st.dpdp_consent_at ? (' · DPDP Consent: ' + fmtIstDateTime(st.dpdp_consent_at)) : '')));

            var genCode = state.candResetCodes[st.email];
            if (genCode) {
              cRow.appendChild(el('code', 'sec530-val-code', '1-Time 6-Digit Password Reset Code (15 min): ' + genCode));
            }

            var cActs = el('div', 'sec530-item__actions');
            if (Number(st.email_verified) !== 1) {
              cActs.appendChild(btn('Verify Email', 'sec530-btn--ok sec530-btn--sm', function () {
                apiPost({ action: 'admin_verify_candidate_email', email: st.email }).then(function () {
                  toast('Verified email for ' + st.email + '.', 'ok');
                  searchCandidates();
                }).catch(function (err) { toast(err.message, 'err'); });
              }));
            }
            cActs.appendChild(btn('Generate 1-Time Reset Code', 'sec530-btn--info sec530-btn--sm', function () {
              apiPost({ action: 'admin_generate_candidate_reset', email: st.email }).then(function (res) {
                state.candResetCodes[st.email] = res.resetCode;
                toast('Generated 15-min reset OTP for ' + st.email + ': ' + res.resetCode, 'ok');
                draw();
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            cActs.appendChild(btn(Number(st.account_locked) === 1 ? 'Unlock Account' : 'Lock Account', (Number(st.account_locked) === 1 ? 'sec530-btn--ok' : 'sec530-btn--warn') + ' sec530-btn--sm', function () {
              apiPost({ action: 'admin_toggle_candidate_lock', email: st.email }).then(function () {
                toast('Updated lock status for ' + st.email + '.', 'ok');
                searchCandidates();
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            cActs.appendChild(btn('Force Logout', 'sec530-btn--danger sec530-btn--sm', function () {
              apiPost({ action: 'admin_revoke_candidate_sessions', email: st.email }).then(function (res) {
                toast('Revoked ' + (res.revoked || 0) + ' session(s) for ' + st.email + '.', 'ok');
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            cRow.appendChild(cActs);
            cList.appendChild(cRow);
          });
          candCard.appendChild(cList);
        }
      }
      leftCol.appendChild(candCard);

      // 2D. Live HTTP Security Header & 401 Auth Guard Matrix
      var probeCard = el('section', 'sec530-card');
      var pHead = el('div', 'sec530-card__head');
      var pTitle = el('div');
      pTitle.appendChild(el('h2', 'sec530-h2', 'Live HTTP Security Header, CSP & 401 Auth Matrix'));
      pTitle.appendChild(el('div', 'sec530-muted', state.latestProbe
        ? ('Probed ' + fmtIstDateTime(state.latestProbe.probedAt) + ' · ' + state.latestProbe.endpointsGuarded + '/' + state.latestProbe.endpointsTotal + ' Studio APIs 401-guarded')
        : 'Click Run Live Security Probe to inspect live headers, CSP, /sw.js, and 401 guards.'));
      pHead.appendChild(pTitle);
      pHead.appendChild(btn(state.probing ? 'Probing…' : 'Run Live Security Probe', 'sec530-btn--primary sec530-btn--sm', runProbe, { disabled: state.probing }));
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
        probeCard.appendChild(el('div', 'sec530-empty', 'Click "Run Live Security Probe" to verify production CSP, HSTS, and all 16 unauthenticated HTTP 401 guards.'));
      }
      leftCol.appendChild(probeCard);

      // Right column (Sticky): Emergency Lockdown, India Geo-Gate & Regulatory Policies
      var rightCol = el('section', 'sec530-card sec530-sticky');
      var polHead = el('div', 'sec530-card__head');
      var polTitle = el('div');
      polTitle.appendChild(el('h2', 'sec530-h2', 'Emergency Lockdown, Geo-Gate & Regulatory Guardrails'));
      polTitle.appendChild(el('div', 'sec530-muted', 'Persisted to D1 security_settings & security_policies and enforced at Cloudflare Edge.'));
      polHead.appendChild(polTitle);
      rightCol.appendChild(polHead);

      var form = el('form', 'sec530-form');
      form.setAttribute('data-cso-native-actions', '1');

      // Emergency Read-Only Lockdown Switch
      var lockRow = el('div', 'sec530-toggle-row' + (state.policies.lockdown_mode ? ' is-warn' : ''));
      var lockText = el('div');
      lockText.appendChild(el('strong', 'sec530-label', 'Emergency Read-Only Lockdown Mode'));
      lockText.appendChild(el('div', 'sec530-muted', 'Freezes all public POST/PUT/DELETE writes with HTTP 503 JSON while keeping all GET pages & Admin Security Studio 100% online.'));
      var lockChk = el('input', 'sec530-checkbox');
      lockChk.type = 'checkbox';
      lockChk.checked = Boolean(state.policies.lockdown_mode || state.policies.public_read_only_maintenance);
      lockChk.setAttribute('aria-label', 'Toggle Emergency Read-Only Lockdown Mode');
      lockRow.append(lockText, lockChk);
      form.appendChild(lockRow);

      // India-Only Admin Geo-Gate Switch
      var geoRow = el('div', 'sec530-toggle-row' + (state.policies.geo_admin_in_only ? ' is-warn' : ''));
      var geoText = el('div');
      geoText.appendChild(el('strong', 'sec530-label', 'India-Only Admin Geo-Gate (CF-IPCountry = IN)'));
      geoText.appendChild(el('div', 'sec530-muted', 'Restricts /admin* and /api/admin* traffic to India (IN) at the Cloudflare Edge.'));
      var geoChk = el('input', 'sec530-checkbox');
      geoChk.type = 'checkbox';
      geoChk.checked = Boolean(state.policies.geo_admin_in_only);
      geoChk.setAttribute('aria-label', 'Toggle India-Only Admin Geo-Gate');
      geoRow.append(geoText, geoChk);
      form.appendChild(geoRow);

      var fGrid = el('div', 'sec530-form-grid');

      var ttlF = el('div', 'sec530-field');
      ttlF.appendChild(el('label', 'sec530-label', 'Admin Session TTL (hours)'));
      var ttlIn = el('input', 'sec530-input');
      ttlIn.type = 'number'; ttlIn.min = '1'; ttlIn.max = '168';
      ttlIn.value = String(state.policies.session_ttl_hours || 12);
      ttlF.appendChild(ttlIn);

      var retF = el('div', 'sec530-field');
      retF.appendChild(el('label', 'sec530-label', 'Audit Log Retention (min 365d)'));
      var retIn = el('input', 'sec530-input');
      retIn.type = 'number'; retIn.min = '365'; retIn.max = '1825';
      retIn.value = String(Math.max(365, Number(state.policies.log_retention_days || 365)));
      retF.appendChild(retIn);

      var certF = el('div', 'sec530-field sec530-field--full');
      certF.appendChild(el('label', 'sec530-label', 'CERT-In 6-Hour Incident PoC Email'));
      var certIn = el('input', 'sec530-input');
      certIn.type = 'email';
      certIn.value = String(state.policies.certin_poc_email || 'security@csodisha.com');
      certF.appendChild(certIn);

      var grvF = el('div', 'sec530-field sec530-field--full');
      grvF.appendChild(el('label', 'sec530-label', 'DPDP Grievance Officer Email'));
      var grvIn = el('input', 'sec530-input');
      grvIn.type = 'email';
      grvIn.value = String(state.policies.grievance_officer_email || 'grievance@csodisha.com');
      grvF.appendChild(grvIn);

      var cspF = el('div', 'sec530-field sec530-field--full');
      cspF.appendChild(el('label', 'sec530-label', 'CSP Enforcement Mode'));
      var cspSel = el('select', 'sec530-select');
      [['strict-self', "Strict ('self' only + /api/security/csp-report)"], ['strict-report', 'Strict + Verbose Audit Reporting']].forEach(function (pair) {
        var opt = el('option', '', pair[1]);
        opt.value = pair[0];
        if (state.policies.csp_enforcement_mode === pair[0]) opt.selected = true;
        cspSel.appendChild(opt);
      });
      cspF.appendChild(cspSel);

      fGrid.append(ttlF, retF, certF, grvF, cspF);
      form.appendChild(fGrid);

      var banF = el('div', 'sec530-field');
      banF.appendChild(el('label', 'sec530-label', 'Lockdown / Maintenance Banner'));
      var banIn = el('textarea', 'sec530-textarea');
      banIn.rows = 2;
      banIn.value = String(state.policies.maintenance_banner || '');
      banF.appendChild(banIn);
      form.appendChild(banF);

      var guardPills = el('div', 'sec530-group');
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', 'X-CSO-CSRF: 1 Enforced'));
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', 'Magic-Byte Upload Guard'));
      guardPills.appendChild(el('span', 'sec530-pill sec530-pill--ok', '365-Day CERT-In + DPDP Logs'));
      form.appendChild(guardPills);

      var formFoot = el('div', 'sec530-group');
      formFoot.appendChild(btn(state.savingPolicies ? 'Saving Policies…' : 'Save Security Policies', 'sec530-btn--primary', null, { type: 'submit', disabled: state.savingPolicies }));
      if (state.policies.updated_at) {
        var uLbl = el('span', 'sec530-muted', 'Updated ' + fmtIstDateTime(state.policies.updated_at));
        uLbl.setAttribute('title', 'UTC: ' + state.policies.updated_at);
        formFoot.appendChild(uLbl);
      }
      form.appendChild(formFoot);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        savePolicies({
          session_ttl_hours: Number(ttlIn.value) || 12,
          log_retention_days: Math.max(365, Number(retIn.value) || 365),
          certin_poc_email: certIn.value.trim(),
          grievance_officer_email: grvIn.value.trim(),
          csp_enforcement_mode: cspSel.value,
          lockdown_mode: lockChk.checked,
          public_read_only_maintenance: lockChk.checked,
          geo_admin_in_only: geoChk.checked,
          maintenance_banner: banIn.value
        });
      });

      rightCol.appendChild(form);
      split.append(leftCol, rightCol);
      return split;
    }

    // ---------- TAB 3: D1 Inventory & R2 .json.gz Backup Vault ----------
    function renderBackupsTab() {
      var split = el('div', 'sec530-split');

      // Left column: Searchable 350+ D1 Table Inventory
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
      qIn.placeholder = 'Search ' + state.kpis.d1TablesCount + ' D1 tables or hubs…';
      qIn.value = state.invSearch;
      qIn.addEventListener('input', function () { state.invSearch = qIn.value; draw(); });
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

      // Right column (Sticky): R2 .json.gz Snapshots, Dry-Run Diff & Selective Restore
      var vaultCol = el('div', 'sec530-list sec530-sticky');

      var createCard = el('section', 'sec530-card');
      var cHead = el('div', 'sec530-card__head');
      var cTitle = el('div');
      cTitle.appendChild(el('h2', 'sec530-h2', 'Create D1 + R2 .json.gz Backup Snapshot'));
      cTitle.appendChild(el('div', 'sec530-muted', 'Gzipped SHA-256 verified archive of D1 tables + R2 CSO_FILES inventory in R2 (' + (state.r2.binding || 'MEDIA') + ').'));
      cHead.appendChild(cTitle);
      createCard.appendChild(cHead);

      var bForm = el('form', 'sec530-form');
      bForm.setAttribute('data-cso-native-actions', '1');

      var lblF = el('div', 'sec530-field');
      lblF.appendChild(el('label', 'sec530-label', 'Snapshot Label'));
      var lblIn = el('input', 'sec530-input');
      lblIn.type = 'text';
      lblIn.placeholder = 'e.g., Pre-Deploy Full D1 + R2 Vault Snapshot';
      lblIn.value = state.backupLabel;
      lblIn.addEventListener('input', function () { state.backupLabel = lblIn.value; });
      lblF.appendChild(lblIn);

      var scF = el('div', 'sec530-field');
      scF.appendChild(el('label', 'sec530-label', 'Backup Scope'));
      var scSel = el('select', 'sec530-select');
      [
        ['full_d1_r2', 'Full D1 + R2 CSO_FILES Inventory (.json.gz)'],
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
      bBtns.appendChild(btn(state.backingUp ? 'Compressing to R2…' : 'Create .json.gz Snapshot', 'sec530-btn--primary', null, { type: 'submit', disabled: state.backingUp || !state.r2.bound }));
      bBtns.appendChild(btn(state.exportingRecovery ? 'Building Pack…' : 'Download Full Website Recovery Pack', 'sec530-btn--ok sec530-btn--sm', downloadRecoveryPack, { disabled: state.exportingRecovery }));

      bForm.append(lblF, scF, bBtns);
      bForm.addEventListener('submit', function (e) {
        e.preventDefault();
        createBackup(lblIn.value, scSel.value);
      });
      createCard.appendChild(bForm);
      vaultCol.appendChild(createCard);

      // Saved R2 Snapshots Vault
      var listCard = el('section', 'sec530-card');
      var lHead = el('div', 'sec530-card__head');
      lHead.appendChild(el('h2', 'sec530-h2', 'Saved R2 Backup Snapshots (' + state.snapshots.length + ')'));
      listCard.appendChild(lHead);

      if (!state.snapshots.length) {
        listCard.appendChild(el('div', 'sec530-empty', 'No R2 backup snapshots created yet. Click "Create .json.gz Snapshot" above to persist your first SHA-256 verified archive.'));
      } else {
        var sList = el('div', 'sec530-list');
        state.snapshots.forEach(function (snap) {
          var item = el('article', 'sec530-item');
          var iHead = el('div', 'sec530-item__head');
          iHead.appendChild(el('strong', '', snap.label || snap.id));
          iHead.appendChild(el('span', 'sec530-pill sec530-pill--info', snap.scope || 'full_d1_r2'));
          item.appendChild(iHead);

          var meta = el('div', 'sec530-item__meta');
          meta.appendChild(el('span', 'sec530-pill', (snap.tables_count || 0) + ' tables'));
          meta.appendChild(el('span', 'sec530-pill', Number(snap.rows_count || 0).toLocaleString() + ' rows'));
          if (snap.r2_objects_count) meta.appendChild(el('span', 'sec530-pill', snap.r2_objects_count + ' R2 files'));
          meta.appendChild(el('span', 'sec530-pill', fmtBytes(snap.size_bytes)));
          if (snap.checksum_sha256) {
            meta.appendChild(el('span', 'sec530-pill sec530-pill--ok sec530-mono', 'SHA-256 ' + String(snap.checksum_sha256).slice(0, 12) + '…'));
          }
          item.appendChild(meta);

          var tsLine = el('div', 'sec530-muted sec530-mono', (snap.r2_key || '') + ' · ' + (snap.created_ist || fmtIstDateTime(snap.created_at)));
          if (snap.created_at) tsLine.setAttribute('title', 'UTC: ' + snap.created_at);
          item.appendChild(tsLine);

          var acts = el('div', 'sec530-item__actions');
          acts.appendChild(btn(snap.is_gzip ? 'Download .json.gz' : 'Download JSON', 'sec530-btn--ok sec530-btn--sm', function () { downloadSnapshot(snap); }));
          acts.appendChild(btn(state.loadingDiffId === snap.id ? 'Comparing…' : 'Dry-Run Diff', 'sec530-btn--info sec530-btn--sm', function () { previewBackupDiff(snap); }, { disabled: state.loadingDiffId === snap.id }));
          acts.appendChild(btn('Delete Snapshot', 'sec530-btn--danger sec530-btn--sm', function () { deleteSnapshot(snap); }));
          item.appendChild(acts);
          sList.appendChild(item);
        });
        listCard.appendChild(sList);
      }

      // Dry-Run Diff & Selective Table Restore Panel
      if (state.diffPreview) {
        var dp = state.diffPreview;
        var diffBox = el('div', 'sec530-diff-box');
        var dHead = el('div', 'sec530-item__head');
        dHead.appendChild(el('strong', '', 'Dry-Run Diff & Selective Table Restore: ' + (dp.snapshot ? dp.snapshot.label : '')));
        dHead.appendChild(btn('Close Diff', 'sec530-btn--sm', function () { state.diffPreview = null; draw(); }));
        diffBox.appendChild(dHead);
        diffBox.appendChild(el('div', 'sec530-muted', dp.tablesCompared + ' tables compared · ' + dp.changedTables + ' changed vs live D1 · Selective restore auto-creates a pre-restore safety snapshot first.'));

        var dWrap = el('div', 'sec530-table-wrap');
        var dTbl = el('table', 'sec530-table');
        var dTh = el('thead');
        var dHr = el('tr');
        ['Table', 'Backup', 'Live', 'Delta', 'Restore'].forEach(function (h) { dHr.appendChild(el('th', '', h)); });
        dTh.appendChild(dHr);
        dTbl.appendChild(dTh);
        var dTb = el('tbody');
        (dp.diffs || []).slice(0, 30).forEach(function (df) {
          var tr = document.createElement('tr');
          tr.appendChild(el('td', 'sec530-mono', df.table));
          tr.appendChild(el('td', 'is-num', String(df.backupRows)));
          tr.appendChild(el('td', 'is-num', String(df.liveRows)));
          var tdDel = document.createElement('td');
          tdDel.appendChild(el('span', 'sec530-pill ' + (df.delta === 0 ? 'sec530-pill--ok' : 'sec530-pill--warn'), (df.delta > 0 ? '+' : '') + df.delta));
          tr.appendChild(tdDel);
          var tdAct = document.createElement('td');
          if (df.restorable && dp.snapshot) {
            var rKey = dp.snapshot.id + ':' + df.table;
            tdAct.appendChild(btn(state.restoringTableKey === rKey ? 'Restoring…' : 'Restore Selected Table', 'sec530-btn--warn sec530-btn--sm', function () {
              restoreBackupTable(dp.snapshot.id, df.table);
            }, { disabled: Boolean(state.restoringTableKey) }));
          } else {
            tdAct.appendChild(el('span', 'sec530-muted', 'Protected'));
          }
          tr.appendChild(tdAct);
          dTb.appendChild(tr);
        });
        dTbl.appendChild(dTb);
        dWrap.appendChild(dTbl);
        diffBox.appendChild(dWrap);
        listCard.appendChild(diffBox);
      }
      vaultCol.appendChild(listCard);

      split.append(invCard, vaultCol);
      return split;
    }

    // ---------- TAB 4: 365-Day CERT-In Tamper-Evident Audit Trail ----------
    function renderAuditTab() {
      var card = el('section', 'sec530-card');
      var head = el('div', 'sec530-card__head');
      var tWrap = el('div');
      tWrap.appendChild(el('h2', 'sec530-h2', 'Security & Ops Audit Trail (CERT-In 180d / DPDP 365d Tamper-Evident)'));
      tWrap.appendChild(el('div', 'sec530-muted', 'SHA-256 hash-chained IST logs with emit-time PII redaction (emails, Aadhaar, mobile & PAN masked).'));
      head.appendChild(tWrap);

      var hBadges = el('div', 'sec530-group');
      hBadges.appendChild(el('span', 'sec530-pill sec530-pill--ok', '365-Day Retention Active'));
      hBadges.appendChild(el('span', 'sec530-pill ' + (state.chainStatus.verified ? 'sec530-pill--ok' : 'sec530-pill--err'), state.chainStatus.verified ? ('✓ SHA-256 Chain Verified (' + state.chainStatus.checked + ')') : 'Chain Alert'));
      hBadges.appendChild(btn(state.exportingCertIn ? 'Exporting…' : 'Export 6-Hour CERT-In Incident Report Bundle', 'sec530-btn--warn sec530-btn--sm', exportCertInBundle, { disabled: state.exportingCertIn }));
      head.appendChild(hBadges);

      var filterRow = el('div', 'sec530-filter-row');
      var qIn = el('input', 'sec530-input');
      qIn.type = 'search';
      qIn.placeholder = 'Search actor, target, hash, or summary…';
      qIn.value = state.auditSearch;
      qIn.addEventListener('input', function () { state.auditSearch = qIn.value; draw(); });
      filterRow.appendChild(qIn);

      [
        ['all', 'All Events'],
        ['waf_block', 'WAF Block'],
        ['admin_2fa', '2FA'],
        ['backup', 'Backup'],
        ['cache_purge', 'Cache Purge'],
        ['candidate_reset', 'Candidate Reset'],
        ['dpdp', 'DPDP / CSP']
      ].forEach(function (pair) {
        filterRow.appendChild(btn(pair[1], (state.auditActionFilter === pair[0] ? 'is-active ' : '') + 'sec530-btn--sm', function () {
          state.auditActionFilter = pair[0];
          draw();
        }));
      });

      var qLower = state.auditSearch.trim().toLowerCase();
      var filteredAudit = state.auditLog.filter(function (ev) {
        var et = String(ev.event_type || ev.action_type || '').toLowerCase();
        if (state.auditActionFilter === 'backup') {
          if (!/backup|export_live_d1/.test(et)) return false;
        } else if (state.auditActionFilter === 'cache_purge') {
          if (!/cache_purge|purge_edge_cache|cache_warm/.test(et)) return false;
        } else if (state.auditActionFilter === 'dpdp') {
          if (!/dpdp|csp_report|certin/.test(et)) return false;
        } else if (state.auditActionFilter !== 'all' && et !== state.auditActionFilter) {
          return false;
        }
        if (qLower) {
          var hay = (et + ' ' + (ev.actor_label || '') + ' ' + (ev.target_label || '') + ' ' + (ev.detail_text || '') + ' ' + (ev.entry_hash || '')).toLowerCase();
          if (hay.indexOf(qLower) === -1) return false;
        }
        return true;
      });

      filterRow.appendChild(btn('Export CSV (' + filteredAudit.length + ')', 'sec530-btn--sm', function () {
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
          left.appendChild(el('span', 'sec530-pill ' + pillCls, ev.action_type || ev.event_type || 'ops'));
          left.appendChild(el('strong', '', ev.target_label || 'Platform'));
          left.appendChild(el('span', 'sec530-muted', 'by ' + (ev.actor_label || 'Admin')));
          if (ev.entry_hash) {
            left.appendChild(el('span', 'sec530-pill sec530-mono', '#' + String(ev.entry_hash).slice(0, 10)));
          }
          rHead.appendChild(left);
          var tsSpan = el('span', 'sec530-muted sec530-mono', ev.ist_timestamp || fmtIstDateTime(ev.created_at));
          if (ev.created_at) tsSpan.setAttribute('title', 'UTC: ' + ev.created_at);
          rHead.appendChild(tsSpan);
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

      // 1. Sticky Top Action Bar with IST Sync Badge
      var bar = el('div', 'sec530-bar');
      var leftActs = el('div', 'sec530-group');
      leftActs.appendChild(btn(state.purgingScope === 'all' ? 'Purging Caches…' : 'Purge All Edge Caches', 'sec530-btn--primary', function () {
        purgeScope('all', 'All Portals');
      }, { disabled: Boolean(state.purgingScope) }));
      leftActs.appendChild(btn(state.backingUp ? 'Creating .json.gz…' : 'Create D1+R2 .json.gz Backup', 'sec530-btn--ok', function () {
        createBackup('', 'full_d1_r2');
      }, { disabled: state.backingUp || !state.r2.bound }));
      leftActs.appendChild(btn(state.probing ? 'Running Probe…' : 'Run Live Security Probe', 'sec530-btn--info', runProbe, { disabled: state.probing }));
      leftActs.appendChild(btn(state.exportingCertIn ? 'Exporting…' : '6-Hr CERT-In Export', 'sec530-btn--warn', exportCertInBundle, { disabled: state.exportingCertIn }));

      var rightActs = el('div', 'sec530-group');
      var syncBadge = el('span', 'sec530-pill sec530-pill--info', 'Synced ' + fmtIstTime(state.syncedAt));
      if (state.syncedAt) syncBadge.setAttribute('title', 'UTC: ' + state.syncedAt);
      rightActs.appendChild(syncBadge);
      rightActs.appendChild(btn('↻ Refresh', '', function () { loadData(false); }, { disabled: state.loading }));
      bar.append(leftActs, rightActs);
      wrap.appendChild(bar);

      if (state.error) {
        wrap.appendChild(el('div', 'sec530-banner-err', state.error));
      }

      // 2. 6-Card Clickable Real KPI Strip
      var kpisEl = el('div', 'sec530-kpis');
      var score = Number(state.compliance.score || state.kpis.securityScore || 0);
      var kpiSpecs = [
        {
          lbl: 'Compliance & Security',
          val: score + ' / 100',
          sub: 'DPDP · CERT-In · CSP · WAF',
          cls: score >= 90 ? 'sec530-kpi--ok' : (score >= 70 ? 'sec530-kpi--warn' : 'sec530-kpi--err'),
          tab: 'cache'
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
          sub: Number(state.kpis.bucketARows || 0).toLocaleString() + ' Bucket A rows',
          cls: '',
          tab: 'backups'
        },
        {
          lbl: 'R2 Backup Snapshots',
          val: Number(state.kpis.savedSnapshotsCount || 0).toLocaleString(),
          sub: state.r2.bound ? ('R2 ' + state.r2.binding + ' (.json.gz)') : 'R2 unbound',
          cls: 'sec530-kpi--ok',
          tab: 'backups'
        },
        {
          lbl: 'WAF Blocked IPs · 2FA',
          val: String(state.kpis.blockedIpsCount || 0) + ' · ' + (state.policies.admin_2fa_enabled ? '2FA ON' : 'Ready'),
          sub: state.policies.lockdown_mode ? 'LOCKDOWN ACTIVE' : 'Normal Edge Shield',
          cls: state.policies.lockdown_mode ? 'sec530-kpi--warn' : 'sec530-kpi--ok',
          tab: 'headers'
        },
        {
          lbl: '365d Audit Log Events',
          val: Number(state.kpis.auditEventsCount || 0).toLocaleString(),
          sub: state.chainStatus.verified ? 'SHA-256 Chain Verified' : 'Check Chain',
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
        b.addEventListener('click', function () { state.tab = k.tab; draw(); });
        kpisEl.appendChild(b);
      });
      wrap.appendChild(kpisEl);

      // 3. 4-Tab Bar with Live Count Badges
      var tabsEl = el('div', 'sec530-tabs');
      tabsEl.setAttribute('role', 'tablist');
      [
        { key: 'cache', label: 'Edge Cache & SW Control', badge: state.cacheHubs.length || 12 },
        { key: 'headers', label: 'Security Headers, CSRF & Auth Guard', badge: state.policies.admin_2fa_enabled ? '2FA' : 'WAF' },
        { key: 'backups', label: 'D1 Inventory & R2 Backup Vault', badge: state.snapshots.length },
        { key: 'audit', label: 'Security & Ops Audit Trail', badge: state.kpis.auditEventsCount || state.auditLog.length }
      ].forEach(function (t) {
        var tb = el('button', 'sec530-btn' + (state.tab === t.key ? ' is-active' : ''));
        tb.type = 'button';
        tb.setAttribute('role', 'tab');
        tb.setAttribute('aria-selected', state.tab === t.key ? 'true' : 'false');
        tb.appendChild(el('span', '', t.label));
        tb.appendChild(el('span', 'sec530-tab-badge', String(t.badge)));
        tb.addEventListener('click', function () { state.tab = t.key; draw(); });
        tabsEl.appendChild(tb);
      });
      wrap.appendChild(tabsEl);

      // 4. Active Tab Workspace
      if (state.loading && !state.inventory.length && !state.cacheHubs.length) {
        wrap.appendChild(el('div', 'sec530-card sec530-muted', 'Loading live D1 inventory, R2 Backup Vault, Edge WAF, Service Worker status & 365-day Security Audit Trail…'));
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

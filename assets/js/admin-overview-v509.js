/**
 * Admin Studio — Overview & Live Monitor (v538 High-Speed Ops Upgrade)
 * 100% Real D1/R2 Operational Command Center · Strict CSP (safe DOM APIs only)
 * Features:
 *  - Reconciled Needs Review / Drafts KPI & Queue parity + interactive KPI scroll/navigation
 *  - Actionable Queues Power Bar (6 tabs incl. Topic Requests, Hub Filter Pills, Live Search,
 *    Multi-Select Checkboxes & Bulk Approve/Archive via X-CSO-CSRF: 1)
 *  - Clickable 10-Hub Live Matrix with '+' direct Full-Screen Composer launch, Odia % & DRAFT/EXP badges
 *  - Cron & Edge Quick-Actions Strip (0 2 * * * UTC status, R2 Free Tier Quota, Purge Edge Cache, Ping IndexNow)
 *  - Human-readable IST timestamps & safe Preview Draft links in Recent D1 Activity
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function formatBytes(bytes) {
    const b = Number(bytes || 0);
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
    if (b < 1073741824) return `${(b / 1048576).toFixed(2)} MB`;
    return `${(b / 1073741824).toFixed(2)} GB`;
  }

  function formatIst(rawIso) {
    if (!rawIso) return '—';
    const s = String(rawIso).trim();
    const norm = /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s : (s.includes('T') ? `${s}Z` : s.replace(' ', 'T') + 'Z');
    const d = new Date(norm);
    if (isNaN(d.getTime())) return s.slice(0, 16);
    try {
      return d.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }) + ' IST';
    } catch {
      return s.slice(0, 16) + ' UTC';
    }
  }

  const HUB_CREATE_ROUTE = {
    jobs: 'jobs/new',
    'exam-updates': 'exam-updates/new',
    careers: 'careers/new',
    schemes: 'schemes/new',
    'study-library': 'study/new',
    utilities: 'utilities/new',
    community: 'community/new',
    about: 'about/new',
    'student-lms': 'lms/new',
    homepage: 'banner'
  };

  const state = {
    mountEl: null,
    onNavigateHub: null,
    data: null,
    probes: null,
    error: '',
    toast: '',
    queueTab: 'needsReview',
    hubFilter: 'all',
    searchQ: '',
    selectedKeys: new Set(),
    busy: false,
    autoMonitor: true,
    timerId: null,
    mainTab: 'monitor',
    pendingTasksCount: null
  };

  function isOverviewStillActive() {
    if (!state.mountEl || !document.body.contains(state.mountEl)) return false;
    return state.mountEl.getAttribute('data-cso-active-view') === 'overview-v509';
  }

  function itemSelectionKey(item) {
    return `${item.hub || ''}::${item.tbl || ''}::${item.id || ''}`;
  }

  function launchHubFullscreen(hubKey, prefillTopic) {
    const route = HUB_CREATE_ROUTE[hubKey];
    if (prefillTopic) {
      try { sessionStorage.setItem('cso_fc536_prefill_topic', String(prefillTopic)); } catch {}
    }
    if (route && window.CSOStudio && typeof window.CSOStudio.openRoute === 'function') {
      window.CSOStudio.openRoute(route);
      if (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.launchAfterRoute === 'function') {
        window.CSOFullscreenComposerV536.launchAfterRoute(hubKey);
      }
      return;
    }
    if (state.onNavigateHub) {
      state.onNavigateHub(hubKey);
      if (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.launchAfterRoute === 'function') {
        window.CSOFullscreenComposerV536.launchAfterRoute(hubKey);
      }
    }
  }

  async function loadOverview() {
    state.error = '';
    try {
      const r = await fetch('/api/admin/overview-live', { credentials: 'same-origin', cache: 'no-store' });
      if (!isOverviewStillActive()) return;
      if (!r.ok) {
        state.error = `Overview API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.selectedKeys.clear();
        } else {
          state.error = (d && d.error) || 'Failed to load live overview.';
        }
      }
    } catch {
      if (!isOverviewStillActive()) return;
      state.error = 'Network error loading /api/admin/overview-live.';
    }
    if (isOverviewStillActive()) render();
  }

  async function runProbes() {
    try {
      const r = await fetch('/api/admin/overview-probe', { credentials: 'same-origin', cache: 'no-store' });
      if (!isOverviewStillActive()) return;
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) state.probes = d;
      }
    } catch {}
    if (isOverviewStillActive()) render();
  }

  async function postAction(payload, successMsg) {
    state.busy = true;
    state.error = '';
    render();
    try {
      const r = await fetch('/api/admin/overview-live', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) {
        state.toast = successMsg || (payload.action === 'archive_expired' ? `Archived ${d.archived || 0} expired item(s).` : `Action "${payload.action}" applied.`);
        state.selectedKeys.clear();
        await loadOverview();
      } else {
        state.error = d.error || `HTTP ${r.status}`;
      }
    } catch {
      state.error = 'Network error applying action.';
    } finally {
      state.busy = false;
      if (isOverviewStillActive()) render();
    }
  }

  async function runEdgeQuickAction(endpoint, payload, label) {
    state.busy = true;
    state.error = '';
    state.toast = '';
    render();
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok !== false) {
        state.toast = `${label} completed successfully.`;
      } else {
        state.error = d.error || `${label} failed (HTTP ${r.status}).`;
      }
    } catch {
      state.error = `${label} network error.`;
    } finally {
      state.busy = false;
      if (isOverviewStillActive()) render();
    }
  }

  function stopAutoMonitor() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startAutoMonitor() {
    stopAutoMonitor();
    state.timerId = setInterval(() => {
      if (!isOverviewStillActive()) {
        stopAutoMonitor();
        return;
      }
      if (state.autoMonitor && !document.hidden) {
        loadOverview();
      }
    }, 60000);
  }

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'ov509-wrap');
    const d = state.data;

    // Band 1: Live System, Cron, R2 Quota & Edge Quick-Actions Strip
    const b1 = el('section', 'ov509-strip');
    const b1L = el('div', 'ov509-strip__left');
    b1L.appendChild(el('span', 'ov509-pill ov509-pill--ok', d ? `D1 Batched · ${d.d1.latencyMs}ms` : 'D1 Connecting...'));
    if (d && d.r2) {
      const quotaLabel = formatBytes(d.r2.quotaBytes || 10737418240);
      b1L.appendChild(el('span', 'ov509-pill', `R2: ${formatBytes(d.r2.totalBytes)} / ${quotaLabel} Free Tier (${d.r2.totalObjects} objs)`));
    }
    if (d && d.cronHealth) {
      const cronTxt = d.cronHealth.lastRunAt
        ? `Cron 02:00 UTC · Last ${formatIst(d.cronHealth.lastRunAt)}`
        : 'Cron 02:00 UTC · Scheduled';
      const cronPill = el('span', 'ov509-pill', cronTxt);
      if (d.cronHealth.lastRunAt) cronPill.title = d.cronHealth.lastRunAt;
      b1L.appendChild(cronPill);
    }
    b1L.appendChild(el('span', 'ov509-pill', `SW: ${(state.probes && state.probes.swVersion) || (d && d.swCacheVersion) || '—'}`));
    if (d && d.syncedAt) {
      const syncSpan = el('span', 'ov509-row__meta', `Synced: ${formatIst(d.syncedAt)}`);
      syncSpan.title = d.syncedAt;
      b1L.appendChild(syncSpan);
    }

    const b1R = el('div', 'ov509-strip__right');
    const purgeBtn = el('button', 'ov509-btn', '⚡ Purge Edge Cache');
    purgeBtn.type = 'button';
    purgeBtn.disabled = state.busy;
    purgeBtn.addEventListener('click', () => runEdgeQuickAction('/api/admin/purge-caches', { scope: 'all' }, 'Edge cache purge'));

    const pingBtn = el('button', 'ov509-btn', '📡 Ping IndexNow');
    pingBtn.type = 'button';
    pingBtn.disabled = state.busy;
    pingBtn.addEventListener('click', () => runEdgeQuickAction('/api/admin/seo/ping-indexnow', { mode: 'all_active' }, 'IndexNow ping'));

    const autoBtn = el('button', `ov509-btn${state.autoMonitor ? ' ov509-btn--primary' : ''}`, state.autoMonitor ? '● Live 60s' : '❚❚ Paused');
    autoBtn.type = 'button';
    autoBtn.addEventListener('click', () => { state.autoMonitor = !state.autoMonitor; render(); });

    const refBtn = el('button', 'ov509-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadOverview);

    b1R.append(purgeBtn, pingBtn, autoBtn, refBtn);
    b1.append(b1L, b1R);
    wrap.appendChild(b1);

    // v557: Embedded Admin Tasks & Ops Planner Tab Switcher inside Command Overview
    const mainTabs = el('div', 'ov509-strip');
    const mtGroup = el('div', 'ov509-strip__left');
    const monTabBtn = el('button', `ov509-btn${state.mainTab === 'monitor' ? ' ov509-btn--primary' : ''}`, '📊 Live Monitor & 10-Hub Matrix');
    monTabBtn.type = 'button';
    monTabBtn.addEventListener('click', () => { state.mainTab = 'monitor'; render(); });
    const tskBadge = state.pendingTasksCount !== null ? ` (${state.pendingTasksCount} pending)` : '';
    const tskTabBtn = el('button', `ov509-btn${state.mainTab === 'tasks' ? ' ov509-btn--primary' : ''}`, `✅ Admin Tasks & Ops Planner${tskBadge}`);
    tskTabBtn.type = 'button';
    tskTabBtn.title = 'Shortcut: Alt+T';
    tskTabBtn.addEventListener('click', () => { state.mainTab = 'tasks'; render(); });
    mtGroup.append(monTabBtn, tskTabBtn);
    mainTabs.appendChild(mtGroup);
    wrap.appendChild(mainTabs);

    if (state.mainTab === 'tasks') {
      const tHost = el('div', 'ov509-tasks-host');
      wrap.appendChild(tHost);
      root.replaceChildren(wrap);
      if (window.CSOAdminTasksV557 && typeof window.CSOAdminTasksV557.render === 'function') {
        window.CSOAdminTasksV557.render(tHost, {
          onNavigate: (hub, tab) => {
            if (window.CSOAdminJumpToHub) window.CSOAdminJumpToHub(hub, tab);
            else if (state.onNavigateHub) state.onNavigateHub(hub);
          },
          onCountChange: (cnt) => {
            if (state.pendingTasksCount !== cnt) {
              state.pendingTasksCount = cnt;
              tskTabBtn.textContent = `✅ Admin Tasks & Ops Planner (${cnt} pending)`;
            }
          }
        });
      }
      return;
    }

    if (state.error) wrap.appendChild(el('div', 'ov509-pill ov509-pill--err', state.error));
    if (state.toast) wrap.appendChild(el('div', 'ov509-pill ov509-pill--ok', state.toast));

    // Band 2: Live Synthetic Route & API Probes Bar
    const b2 = el('section', 'ov509-strip');
    const b2L = el('div', 'ov509-strip__left');
    b2L.appendChild(el('strong', '', 'Live Route Probes:'));
    if (state.probes && Array.isArray(state.probes.probes)) {
      state.probes.probes.forEach((p) => {
        b2L.appendChild(el('span', `ov509-pill ${p.ok ? 'ov509-pill--ok' : 'ov509-pill--err'}`, `${p.path} ${p.status} (${p.latencyMs}ms)`));
      });
    } else {
      b2L.appendChild(el('span', 'ov509-row__meta', 'Click "Run Live Probes" to test critical edge routes.'));
    }
    const probeBtn = el('button', 'ov509-btn', '▶ Run Live Probes');
    probeBtn.type = 'button';
    probeBtn.addEventListener('click', runProbes);
    b2.append(b2L, probeBtn);
    wrap.appendChild(b2);

    if (!d) {
      const emptyBox = el('div', 'ov509-empty', state.error ? state.error : 'Loading batched live D1 & R2 telemetry...');
      if (state.error) {
        const retryBtn = el('button', 'ov509-btn ov509-btn--primary', '↻ Retry');
        retryBtn.type = 'button';
        retryBtn.addEventListener('click', loadOverview);
        emptyBox.appendChild(document.createElement('br'));
        emptyBox.appendChild(retryBtn);
      }
      wrap.appendChild(emptyBox);
      root.replaceChildren(wrap);
      return;
    }

    // Band 3: 4-Card Actionable KPI Strip (Exact Parity with Queues)
    const needsReviewCount = Number(d.needsReviewTotal ?? (d.queues && d.queues.needsReview ? d.queues.needsReview.length : d.totals.drafts));
    const b3 = el('section', 'ov509-kpis');
    [
      ['Live Published Content', String(d.totals.published), 'Click to inspect 10-Hub Matrix', () => scrollToSection('ov509MatrixCard')],
      ['Needs Review / Drafts', String(needsReviewCount), 'Matches Actionable Queues 1:1', () => { state.queueTab = 'needsReview'; render(); scrollToSection('ov509QueuesCard'); }],
      ['Expiring / Stale Alerts', String(d.totals.expiring), 'Due <= 72h or expired', () => { state.queueTab = 'expiringOrExpired'; render(); scrollToSection('ov509QueuesCard'); }],
      ['Students & R2 Vault', `${d.totals.students} / ${d.r2.totalObjects}`, `${formatBytes(d.r2.totalBytes)} in R2 · Open Vault`, () => { if (state.onNavigateHub) state.onNavigateHub('media'); }]
    ].forEach(([lbl, val, sub, onClick]) => {
      const k = el('button', 'ov509-kpi');
      k.type = 'button';
      k.append(el('div', 'ov509-kpi__lbl', lbl), el('div', 'ov509-kpi__val', val), el('div', 'ov509-kpi__sub', sub));
      k.addEventListener('click', onClick);
      b3.appendChild(k);
    });
    wrap.appendChild(b3);

    // Band 4: 2-Column Command Grid
    const b4 = el('section', 'ov509-grid');

    // Left: Actionable Queues (6 Tabs + Hub Filter Pills + Search + Bulk Approve/Archive)
    const qCard = el('div', 'ov509-card');
    qCard.id = 'ov509QueuesCard';
    const qHead = el('div', 'ov509-card__head');
    qHead.appendChild(el('h2', 'ov509-card__title', 'Actionable Queues'));
    const qHeadActs = el('div', 'ov509-row__acts');
    if (state.queueTab === 'needsReview' || state.queueTab === 'missingOdia') {
      const queueSource = (state.queueTab === 'needsReview' ? d.queues.needsReview : d.queues.missingOdia) || [];
      const fixableAll = queueSource.filter((it) => it && it.tbl && it.id);
      if (fixableAll.length) {
        const aiQueueBtn = el('button', 'ov509-btn ov509-btn--primary', state.busy ? '✦ Auto-Fixing…' : '✦ 1-Click Auto-Fix Queue');
        aiQueueBtn.type = 'button';
        aiQueueBtn.disabled = state.busy;
        aiQueueBtn.addEventListener('click', async () => {
          const picked = fixableAll.filter((it) => state.selectedKeys.has(itemSelectionKey(it)));
          const batch = (picked.length ? picked : fixableAll).slice(0, 8);
          state.busy = true;
          state.notice = `Running ✦ 1-Click Auto-Fix on ${batch.length} queued item(s) via $0 AI…`;
          render();
          try {
            const r = await fetch('/api/admin/studio-ai', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({
                mode: 'one_click_autofix_queue',
                hubSlug: 'overview',
                items: batch.map((x) => ({ table: x.tbl, id: x.id, hub: x.hub, title: x.title }))
              })
            });
            const res = await r.json().catch(() => null);
            state.busy = false;
            if (r.ok && res && res.ok) {
              state.notice = res.summary || `✓ Auto-fixed ${res.fixedCount || 0} queued item(s).`;
              state.selectedKeys.clear();
              await loadLiveOverview();
            } else {
              state.notice = (res && res.error) || `Queue Auto-Fix failed (HTTP ${r.status}).`;
              render();
            }
          } catch {
            state.busy = false;
            state.notice = 'Network error running 1-Click Auto-Fix Queue.';
            render();
          }
        });
        qHeadActs.appendChild(aiQueueBtn);
      }
    }
    if (state.queueTab === 'expiringOrExpired' && d.queues.expiringOrExpired.length) {
      const archBtn = el('button', 'ov509-btn ov509-btn--danger', 'Archive All Expired');
      archBtn.type = 'button';
      archBtn.addEventListener('click', () => postAction({ action: 'archive_expired' }));
      qHeadActs.appendChild(archBtn);
    }
    if (qHeadActs.childNodes.length) qHead.appendChild(qHeadActs);
    qCard.appendChild(qHead);

    const topicReqs = Array.isArray(d.queues.topicRequests) ? d.queues.topicRequests : [];
    const qTabs = el('div', 'ov509-tabs');
    [
      ['needsReview', `Needs Review (${d.queues.needsReview.length})`],
      ['topicRequests', `Topic Requests (${topicReqs.length})`],
      ['expiringOrExpired', `Expiring (${d.queues.expiringOrExpired.length})`],
      ['missingOdia', `Missing ଓଡ଼ିଆ (${d.queues.missingOdia.length})`],
      ['missingMedia', `Missing Media (${d.queues.missingMedia.length})`],
      ['userReports', `User Reports (${d.queues.userReports.length})`]
    ].forEach(([key, label]) => {
      const tBtn = el('button', `ov509-tab${state.queueTab === key ? ' is-active' : ''}`, label);
      tBtn.type = 'button';
      tBtn.addEventListener('click', () => {
        state.queueTab = key;
        state.selectedKeys.clear();
        render();
      });
      qTabs.appendChild(tBtn);
    });
    qCard.appendChild(qTabs);

    // Power Bar: Hub Filter Pills + Keyword Search
    const filterBar = el('div', 'ov509-powerbar');
    const hubPills = el('div', 'ov509-hub-pills');
    [
      ['all', 'All'],
      ['community', 'Community'],
      ['schemes', 'Schemes'],
      ['jobs', 'Jobs'],
      ['exam-updates', 'Exams'],
      ['study-library', 'Study Library']
    ].forEach(([hk, hLbl]) => {
      const pb = el('button', `ov509-tab ov509-tab--sm${state.hubFilter === hk ? ' is-active' : ''}`, hLbl);
      pb.type = 'button';
      pb.addEventListener('click', () => { state.hubFilter = hk; render(); });
      hubPills.appendChild(pb);
    });
    const searchInp = el('input', 'ov509-search');
    searchInp.type = 'search';
    searchInp.placeholder = 'Filter queue items by title or hub…';
    searchInp.value = state.searchQ;
    searchInp.addEventListener('input', () => { state.searchQ = searchInp.value; render(); });
    filterBar.append(hubPills, searchInp);
    qCard.appendChild(filterBar);

    const rawItems = state.queueTab === 'topicRequests' ? topicReqs : (d.queues[state.queueTab] || []);
    const qLow = state.searchQ.trim().toLowerCase();
    const filteredItems = rawItems.filter((it) => {
      if (state.hubFilter !== 'all' && String(it.hub || '') !== state.hubFilter) return false;
      if (qLow) {
        const hay = `${it.title || ''} ${it.topic_text || ''} ${it.hub || ''} ${it.category_slug || ''}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });

    // Collapsible Bulk Approve / Archive Bar (for Needs Review)
    if (state.queueTab === 'needsReview' && filteredItems.length) {
      const bulkBar = el('div', 'ov509-bulkbar');
      const selAllLbl = el('label', 'ov509-check-lbl');
      const selAllCb = el('input', '');
      selAllCb.type = 'checkbox';
      const selectable = filteredItems.filter((it) => it.tbl && it.id);
      selAllCb.checked = selectable.length > 0 && selectable.every((it) => state.selectedKeys.has(itemSelectionKey(it)));
      selAllCb.addEventListener('change', () => {
        if (selAllCb.checked) selectable.forEach((it) => state.selectedKeys.add(itemSelectionKey(it)));
        else state.selectedKeys.clear();
        render();
      });
      selAllLbl.append(selAllCb, el('span', '', `Select All (${selectable.length})`));

      const bulkActs = el('div', 'ov509-row__acts');
      const selItems = selectable.filter((it) => state.selectedKeys.has(itemSelectionKey(it)));
      const bulkPubBtn = el('button', 'ov509-btn ov509-btn--primary', `✓ Bulk Approve & Publish (${selItems.length})`);
      bulkPubBtn.type = 'button';
      bulkPubBtn.disabled = !selItems.length || state.busy;
      bulkPubBtn.addEventListener('click', () => {
        postAction(
          { action: 'bulk_publish', items: selItems.map((x) => ({ hub: x.hub, table: x.tbl, id: x.id })) },
          `Approved & published ${selItems.length} item(s).`
        );
      });
      const bulkArchBtn = el('button', 'ov509-btn ov509-btn--danger', `Archive (${selItems.length})`);
      bulkArchBtn.type = 'button';
      bulkArchBtn.disabled = !selItems.length || state.busy;
      bulkArchBtn.addEventListener('click', () => {
        postAction(
          { action: 'bulk_archive', items: selItems.map((x) => ({ hub: x.hub, table: x.tbl, id: x.id })) },
          `Archived ${selItems.length} item(s).`
        );
      });
      bulkActs.append(bulkPubBtn, bulkArchBtn);
      bulkBar.append(selAllLbl, bulkActs);
      qCard.appendChild(bulkBar);
    }

    if (!filteredItems.length) {
      qCard.appendChild(el('div', 'ov509-empty', 'Queue is completely clear (0 matching items).'));
    } else {
      const list = el('div', 'ov509-list');
      filteredItems.slice(0, 40).forEach((item) => {
        const row = el('div', 'ov509-row');
        const left = el('div', 'ov509-row__left');

        if (state.queueTab === 'needsReview' && item.tbl && item.id) {
          const cb = el('input', 'ov509-row-cb');
          cb.type = 'checkbox';
          const k = itemSelectionKey(item);
          cb.checked = state.selectedKeys.has(k);
          cb.setAttribute('aria-label', `Select ${item.title || item.id}`);
          cb.addEventListener('change', () => {
            if (cb.checked) state.selectedKeys.add(k);
            else state.selectedKeys.delete(k);
            render();
          });
          left.appendChild(cb);
        }

        const info = el('div');
        info.appendChild(el('div', 'ov509-row__title', item.title || item.topic_text || '(Untitled)'));
        const tsRaw = item.last_date || item.updated_at || '';
        const metaEl = el('div', 'ov509-row__meta', `${item.hub || ''}${item.category_slug ? ` · ${item.category_slug}` : ''}${tsRaw ? ` · ${formatIst(tsRaw)}` : ''}`);
        if (tsRaw) metaEl.title = tsRaw;
        info.appendChild(metaEl);
        left.appendChild(info);
        row.appendChild(left);

        const acts = el('div', 'ov509-row__acts');
        if (state.queueTab === 'topicRequests') {
          const aiDraftBtn = el('button', 'ov509-btn ov509-btn--primary', '✦ Draft Note with AI');
          aiDraftBtn.type = 'button';
          aiDraftBtn.addEventListener('click', () => launchHubFullscreen('study-library', item.topic_text || item.title));
          acts.appendChild(aiDraftBtn);
        } else {
          const editBtn = el('button', 'ov509-btn', 'Edit');
          editBtn.type = 'button';
          editBtn.addEventListener('click', () => launchHubFullscreen(item.hub));
          acts.appendChild(editBtn);

          if (item.tbl) {
            const pubBtn = el('button', 'ov509-btn ov509-btn--primary', 'Publish');
            pubBtn.type = 'button';
            pubBtn.disabled = state.busy;
            pubBtn.addEventListener('click', () => postAction({ action: 'publish', table: item.tbl, hub: item.hub, id: item.id }, 'Item approved & published live.'));
            const archBtn = el('button', 'ov509-btn', 'Archive');
            archBtn.type = 'button';
            archBtn.disabled = state.busy;
            archBtn.addEventListener('click', () => postAction({ action: 'archive', table: item.tbl, hub: item.hub, id: item.id }, 'Item archived.'));
            acts.append(pubBtn, archBtn);
          }
        }
        row.appendChild(acts);
        list.appendChild(row);
      });
      qCard.appendChild(list);
    }
    b4.appendChild(qCard);

    // Right: Clickable Website Hubs Live Matrix (10 Hubs) + '+' Quick-Create + ଓଡ଼ିଆ %
    const hCard = el('div', 'ov509-card');
    hCard.id = 'ov509MatrixCard';
    hCard.appendChild(el('h2', 'ov509-card__title', 'Website Hubs Live Matrix (10 Hubs)'));
    const tblWrap = el('div', 'ov509-table-wrap');
    const tbl = el('table', 'ov509-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Hub', 'Pub', 'Draft', 'Exp', 'ଓଡ଼ିଆ %', 'Updated', '+'].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    tbl.appendChild(thead);

    const tbody = document.createElement('tbody');
    d.hubs.forEach((h) => {
      if (window.CSOStudio) {
        const totalHub = Number(h.published || 0) + Number(h.draft || 0);
        if (h.key === 'study-library' && typeof window.CSOStudio.setStudyCount === 'function') window.CSOStudio.setStudyCount(totalHub);
        if (h.key === 'about' && typeof window.CSOStudio.setAboutCount === 'function') window.CSOStudio.setAboutCount(totalHub);
        if (h.key === 'student-lms' && typeof window.CSOStudio.setStudentLmsCount === 'function') window.CSOStudio.setStudentLmsCount(Number(h.published || 0));
      }
      const tr = el('tr', 'ov509-hub-row');
      const tdDraft = document.createElement('td');
      if (Number(h.draft || 0) > 0) tdDraft.appendChild(el('span', 'ov509-pill ov509-pill--warn', String(h.draft)));
      else tdDraft.textContent = '0';

      const tdExp = document.createElement('td');
      if (Number(h.expiring || 0) > 0) tdExp.appendChild(el('span', 'ov509-pill ov509-pill--err', String(h.expiring)));
      else tdExp.textContent = '0';

      const tdOdia = document.createElement('td');
      const odiaPct = Number(h.odiaCoveragePct ?? 100);
      tdOdia.appendChild(el('span', `ov509-pill ${odiaPct >= 85 ? 'ov509-pill--ok' : 'ov509-pill--warn'}`, `${odiaPct}%`));

      const tdUpd = el('td', '', h.lastUpdated ? formatIst(h.lastUpdated).split(',')[0] : '—');
      if (h.lastUpdated) tdUpd.title = h.lastUpdated;

      const tdAdd = document.createElement('td');
      const addBtn = el('button', 'ov509-btn ov509-btn--icon', '+');
      addBtn.type = 'button';
      addBtn.title = `Create new in ${h.name} (Full-Screen Studio)`;
      addBtn.setAttribute('aria-label', `Create new in ${h.name}`);
      addBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        launchHubFullscreen(h.key);
      });
      tdAdd.appendChild(addBtn);

      tr.append(
        el('td', 'ov509-hub-name', h.name),
        el('td', '', String(h.published)),
        tdDraft,
        tdExp,
        tdOdia,
        tdUpd,
        tdAdd
      );
      tr.addEventListener('click', () => { if (state.onNavigateHub) state.onNavigateHub(h.key); });
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    tblWrap.appendChild(tbl);
    hCard.appendChild(tblWrap);
    b4.appendChild(hCard);
    wrap.appendChild(b4);

    // Band 5: Recent D1 Activity Feed (IST Timestamps + Safe Preview Draft links)
    const b5 = el('section', 'ov509-card');
    b5.appendChild(el('h2', 'ov509-card__title', 'Recent D1 Activity'));
    if (!d.recentActivity.length) {
      b5.appendChild(el('div', 'ov509-empty', 'No recent D1 updates yet.'));
    } else {
      const list = el('div', 'ov509-list');
      d.recentActivity.forEach((a) => {
        const row = el('div', 'ov509-row');
        const info = el('div');
        info.appendChild(el('div', 'ov509-row__title', a.title || '(Untitled)'));
        const meta = el('div', 'ov509-row__meta', `${a.hub} · ${a.status} · ${formatIst(a.updated_at)}`);
        if (a.updated_at) meta.title = a.updated_at;
        info.appendChild(meta);
        row.appendChild(info);

        const isPub = a.status === 'published' || a.status === 'approved';
        if (isPub && a.live_url) {
          const link = el('a', 'ov509-btn', 'View Live ↗');
          link.href = a.live_url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          row.appendChild(link);
        } else {
          const prevBtn = el('button', 'ov509-btn', 'Preview Draft ↗');
          prevBtn.type = 'button';
          prevBtn.addEventListener('click', () => launchHubFullscreen(a.hub));
          row.appendChild(prevBtn);
        }
        list.appendChild(row);
      });
      b5.appendChild(list);
    }
    wrap.appendChild(b5);

    root.replaceChildren(wrap);
  }

  window.CSOOverviewLiveV509 = {
    render(container, _headerActions, onNavigateHub, initialTab) {
      state.mountEl = container;
      if (container) container.setAttribute('data-cso-active-view', 'overview-v509');
      state.onNavigateHub = onNavigateHub || null;
      state.mainTab = initialTab === 'tasks' ? 'tasks' : 'monitor';
      fetch('/api/admin/tasks', { credentials: 'same-origin', cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && d.kpis && typeof d.kpis.pending === 'number') {
            state.pendingTasksCount = d.kpis.pending;
            if (isOverviewStillActive() && state.mainTab === 'monitor') render();
          }
        }).catch(() => {});
      startAutoMonitor();
      loadOverview();
    },
    openTasksTab() {
      state.mainTab = 'tasks';
      if (isOverviewStillActive()) render();
    },
    stop() {
      stopAutoMonitor();
      if (state.mountEl && state.mountEl.getAttribute('data-cso-active-view') === 'overview-v509') {
        state.mountEl.removeAttribute('data-cso-active-view');
      }
    }
  };
})();

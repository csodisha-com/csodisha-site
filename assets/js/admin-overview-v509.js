/**
 * Admin Studio — Overview & Live Monitor (v509)
 * 100% Real D1/R2 Operational Command Center · Strict CSP (safe DOM APIs only)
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
    return `${(b / 1048576).toFixed(2)} MB`;
  }

  const state = {
    mountEl: null,
    onNavigateHub: null,
    data: null,
    probes: null,
    error: '',
    toast: '',
    queueTab: 'needsReview',
    autoMonitor: true,
    timerId: null
  };

  function isOverviewStillActive() {
    if (!state.mountEl || !document.body.contains(state.mountEl)) return false;
    return state.mountEl.getAttribute('data-cso-active-view') === 'overview-v509';
  }

  async function loadOverview() {
    state.error = '';
    try {
      const r = await fetch('/api/admin/overview-live', { credentials: 'include' });
      if (!isOverviewStillActive()) return;
      if (!r.ok) {
        state.error = `Overview API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) state.data = d;
        else state.error = (d && d.error) || 'Failed to load live overview.';
      }
    } catch {
      if (!isOverviewStillActive()) return;
      state.error = 'Network error loading /api/admin/overview-live.';
    }
    if (isOverviewStillActive()) render();
  }

  async function runProbes() {
    try {
      const r = await fetch('/api/admin/overview-probe', { credentials: 'include' });
      if (!isOverviewStillActive()) return;
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) state.probes = d;
      }
    } catch {}
    if (isOverviewStillActive()) render();
  }

  async function postAction(payload) {
    try {
      const r = await fetch('/api/admin/overview-live', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        state.toast = payload.action === 'archive_expired' ? 'Expired items archived.' : `Action "${payload.action}" applied.`;
        await loadOverview();
      }
    } catch {}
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

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'ov509-wrap');

    const d = state.data;

    // Band 1: Live System & Sync Header Strip
    const b1 = el('section', 'ov509-strip');
    const b1L = el('div', 'ov509-strip__left');
    b1L.appendChild(el('span', 'ov509-pill ov509-pill--ok', d ? `D1 Healthy · ${d.d1.latencyMs}ms` : 'D1 Connecting...'));
    if (d && d.r2) {
      b1L.appendChild(el('span', 'ov509-pill', `R2: ${d.r2.totalObjects} objects (${formatBytes(d.r2.totalBytes)})`));
    }
    b1L.appendChild(el('span', 'ov509-pill', `SW: ${(state.probes && state.probes.swVersion) || (d && d.swCacheVersion) || '—'}`));
    if (d && d.syncedAt) {
      b1L.appendChild(el('span', 'ov509-row__meta', `Synced: ${d.syncedAt.slice(11, 19)} UTC`));
    }

    const b1R = el('div', 'ov509-strip__right');
    const autoBtn = el('button', `ov509-btn${state.autoMonitor ? ' ov509-btn--primary' : ''}`, state.autoMonitor ? '● Live 60s' : '❚❚ Paused');
    autoBtn.type = 'button';
    autoBtn.addEventListener('click', () => { state.autoMonitor = !state.autoMonitor; render(); });
    const refBtn = el('button', 'ov509-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadOverview);
    b1R.append(autoBtn, refBtn);
    b1.append(b1L, b1R);
    wrap.appendChild(b1);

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
      const emptyBox = el('div', 'ov509-empty', state.error ? state.error : 'Loading live D1 & R2 telemetry...');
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

    // Band 3: 4-Card Actionable KPI Strip
    const b3 = el('section', 'ov509-kpis');
    [
      ['Live Published Content', String(d.totals.published), 'Across 10 Website Hubs', () => { state.queueTab = 'needsReview'; render(); }],
      ['Needs Review / Drafts', String(d.totals.drafts), 'Click to inspect drafts', () => { state.queueTab = 'needsReview'; render(); }],
      ['Expiring / Stale Alerts', String(d.totals.expiring), 'Due <= 72h or expired', () => { state.queueTab = 'expiringOrExpired'; render(); }],
      ['Students & R2 Vault', `${d.totals.students} / ${d.r2.totalObjects}`, `${formatBytes(d.r2.totalBytes)} in R2`, () => { if (state.onNavigateHub) state.onNavigateHub('student-lms'); }]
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

    // Left: Actionable Queue (5 Tabs)
    const qCard = el('div', 'ov509-card');
    const qHead = el('div', 'ov509-card__head');
    qHead.appendChild(el('h2', 'ov509-card__title', 'Actionable Queues'));
    if (state.queueTab === 'expiringOrExpired' && d.queues.expiringOrExpired.length) {
      const archBtn = el('button', 'ov509-btn ov509-btn--danger', 'Archive All Expired');
      archBtn.type = 'button';
      archBtn.addEventListener('click', () => postAction({ action: 'archive_expired' }));
      qHead.appendChild(archBtn);
    }
    qCard.appendChild(qHead);

    const qTabs = el('div', 'ov509-tabs');
    [
      ['needsReview', `Needs Review (${d.queues.needsReview.length})`],
      ['expiringOrExpired', `Expiring (${d.queues.expiringOrExpired.length})`],
      ['missingOdia', `Missing ଓଡ଼ିଆ (${d.queues.missingOdia.length})`],
      ['missingMedia', `Missing Media (${d.queues.missingMedia.length})`],
      ['userReports', `User Reports (${d.queues.userReports.length})`]
    ].forEach(([key, label]) => {
      const tBtn = el('button', `ov509-tab${state.queueTab === key ? ' is-active' : ''}`, label);
      tBtn.type = 'button';
      tBtn.addEventListener('click', () => { state.queueTab = key; render(); });
      qTabs.appendChild(tBtn);
    });
    qCard.appendChild(qTabs);

    const qItems = d.queues[state.queueTab] || [];
    if (!qItems.length) {
      qCard.appendChild(el('div', 'ov509-empty', 'Queue is completely clear (0 pending items).'));
    } else {
      const list = el('div', 'ov509-list');
      qItems.forEach((item) => {
        const row = el('div', 'ov509-row');
        const info = el('div');
        info.appendChild(el('div', 'ov509-row__title', item.title || '(Untitled)'));
        info.appendChild(el('div', 'ov509-row__meta', `${item.hub || ''} · ${item.last_date || item.updated_at || ''}`));
        row.appendChild(info);

        const acts = el('div', 'ov509-row__acts');
        const editBtn = el('button', 'ov509-btn', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => { if (state.onNavigateHub) state.onNavigateHub(item.hub); });
        acts.appendChild(editBtn);

        if (item.tbl) {
          const pubBtn = el('button', 'ov509-btn ov509-btn--primary', 'Publish');
          pubBtn.type = 'button';
          pubBtn.addEventListener('click', () => postAction({ action: 'publish', table: item.tbl, id: item.id }));
          const archBtn = el('button', 'ov509-btn', 'Archive');
          archBtn.type = 'button';
          archBtn.addEventListener('click', () => postAction({ action: 'archive', table: item.tbl, id: item.id }));
          acts.append(pubBtn, archBtn);
        }
        row.appendChild(acts);
        list.appendChild(row);
      });
      qCard.appendChild(list);
    }
    b4.appendChild(qCard);

    // Right: Website Hubs Live Matrix
    const hCard = el('div', 'ov509-card');
    hCard.appendChild(el('h2', 'ov509-card__title', 'Website Hubs Live Matrix (10 Hubs)'));
    const tblWrap = el('div', 'ov509-table-wrap');
    const tbl = el('table', 'ov509-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Hub', 'Pub', 'Draft', 'Exp', 'Updated'].forEach((h) => hr.appendChild(el('th', '', h)));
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
      tr.append(
        el('td', '', h.name),
        el('td', '', String(h.published)),
        el('td', '', String(h.draft)),
        el('td', '', String(h.expiring)),
        el('td', '', h.lastUpdated ? String(h.lastUpdated).slice(0, 10) : '—')
      );
      tr.addEventListener('click', () => { if (state.onNavigateHub) state.onNavigateHub(h.key); });
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    tblWrap.appendChild(tbl);
    hCard.appendChild(tblWrap);
    b4.appendChild(hCard);
    wrap.appendChild(b4);

    // Band 5: Recent D1 Activity Feed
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
        info.appendChild(el('div', 'ov509-row__meta', `${a.hub} · ${a.status} · ${a.updated_at || ''}`));
        row.appendChild(info);
        if (a.live_url) {
          const link = el('a', 'ov509-btn', 'View Live ↗');
          link.href = a.live_url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          row.appendChild(link);
        }
        list.appendChild(row);
      });
      b5.appendChild(list);
    }
    wrap.appendChild(b5);

    root.replaceChildren(wrap);
  }

  window.CSOOverviewLiveV509 = {
    render(container, _headerActions, onNavigateHub) {
      state.mountEl = container;
      if (container) container.setAttribute('data-cso-active-view', 'overview-v509');
      state.onNavigateHub = onNavigateHub || null;
      startAutoMonitor();
      loadOverview();
    },
    stop() {
      stopAutoMonitor();
      if (state.mountEl && state.mountEl.getAttribute('data-cso-active-view') === 'overview-v509') {
        state.mountEl.removeAttribute('data-cso-active-view');
      }
    }
  };
})();

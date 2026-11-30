/**
 * Admin Studio — Analytics & Search Insights (v512)
 * 100% Real D1 Audience & Search Intelligence · Strict CSP (safe DOM APIs only)
 */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function svgEl(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  }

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

  function shareClass(pct) {
    if (pct >= 75) return 'an512-w-100';
    if (pct >= 50) return 'an512-w-75';
    if (pct >= 25) return 'an512-w-50';
    if (pct >= 10) return 'an512-w-25';
    return 'an512-w-10';
  }

  const state = {
    mountEl: null,
    onDraftQuery: null,
    range: '30d',
    block: 'all',
    status: 'unresolved',
    searchFilter: '',
    selected: new Set(),
    data: null,
    error: '',
    toast: '',
    hoverText: 'Hover or focus any data point to inspect exact Date · Clicks · Searches.'
  };

  async function loadInsights() {
    state.error = '';
    try {
      const qs = new URLSearchParams({ range: state.range, block: state.block, status: state.status });
      const r = await fetch(`/api/admin/analytics-insights?${qs.toString()}`, { credentials: 'include' });
      if (!r.ok) {
        state.error = `Analytics API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) state.data = d;
        else state.error = (d && d.error) || 'Failed to load analytics insights.';
      }
    } catch {
      state.error = 'Network error contacting /api/admin/analytics-insights.';
    }
    render();
  }

  async function postAction(payload) {
    try {
      const r = await fetch('/api/admin/analytics-insights', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        state.selected.clear();
        state.toast = 'Updated search queue.';
        await loadInsights();
      }
    } catch {}
  }

  function buildChart(series) {
    const w = 720;
    const h = 210;
    const padL = 40;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const maxVal = Math.max(1, ...series.map((d) => Math.max(d.clicks, d.searches)));
    const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, class: 'an512-svg', role: 'img', 'aria-label': 'Dual-series clicks and searches chart' });

    // Horizontal gridlines & Y-axis labels
    [0, 0.5, 1].forEach((ratio) => {
      const y = padT + innerH - ratio * innerH;
      svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: w - padR, y2: y, class: 'an512-gridline' }));
      const lbl = svgEl('text', { x: 4, y: y + 4, class: 'an512-axis-lbl' });
      lbl.textContent = String(Math.round(maxVal * ratio));
      svg.appendChild(lbl);
    });

    const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW;
    const ptsClicks = [];
    const ptsSearches = [];

    series.forEach((pt, idx) => {
      const x = padL + idx * stepX;
      const yC = padT + innerH - (pt.clicks / maxVal) * innerH;
      const yS = padT + innerH - (pt.searches / maxVal) * innerH;
      ptsClicks.push(`${x.toFixed(1)},${yC.toFixed(1)}`);
      ptsSearches.push(`${x.toFixed(1)},${yS.toFixed(1)}`);

      if (idx === 0 || idx === series.length - 1 || idx === Math.floor(series.length / 2)) {
        const xl = svgEl('text', { x: Math.max(padL, Math.min(w - 58, x - 22)), y: h - 6, class: 'an512-axis-lbl' });
        xl.textContent = pt.date.slice(5);
        svg.appendChild(xl);
      }
    });

    if (ptsClicks.length > 1) {
      svg.appendChild(svgEl('polyline', { points: ptsClicks.join(' '), class: 'an512-line-clicks' }));
      svg.appendChild(svgEl('polyline', { points: ptsSearches.join(' '), class: 'an512-line-searches' }));
    }

    const tipEl = el('div', 'an512-tooltip', state.hoverText);

    series.forEach((pt, idx) => {
      const x = padL + idx * stepX;
      const yC = padT + innerH - (pt.clicks / maxVal) * innerH;
      const yS = padT + innerH - (pt.searches / maxVal) * innerH;
      const cDot = svgEl('circle', { cx: x, cy: yC, r: 3.5, class: 'an512-dot-clicks', tabindex: 0 });
      const sDot = svgEl('circle', { cx: x, cy: yS, r: 3.5, class: 'an512-dot-searches', tabindex: 0 });
      const showTip = () => {
        state.hoverText = `${pt.date} · Clicks: ${pt.clicks} · Searches: ${pt.searches}`;
        tipEl.textContent = state.hoverText;
      };
      cDot.addEventListener('mouseenter', showTip);
      cDot.addEventListener('focus', showTip);
      sDot.addEventListener('mouseenter', showTip);
      sDot.addEventListener('focus', showTip);
      svg.append(cDot, sDot);
    });

    const wrap = el('div', 'an512-svg-wrap');
    wrap.append(svg, tipEl);
    return wrap;
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'an512-wrap');
    const d = state.data;

    // Band 1: Global Timeframe & Freshness Header
    const b1 = el('section', 'an512-bar');
    const tfGroup = el('div', 'an512-group');
    [['7d', '7D'], ['30d', '30D'], ['90d', '90D'], ['all', 'All']].forEach(([val, lbl]) => {
      const b = el('button', `an512-btn${state.range === val ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.range = val; loadInsights(); });
      tfGroup.appendChild(b);
    });

    const rightGroup = el('div', 'an512-group');
    if (d && d.syncedAt) rightGroup.appendChild(el('span', 'an512-pill', `Synced ${d.syncedAt.slice(11, 19)} UTC`));
    const refBtn = el('button', 'an512-btn', '↻ Refresh Insights');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadInsights);
    rightGroup.appendChild(refBtn);
    b1.append(tfGroup, rightGroup);
    wrap.appendChild(b1);

    if (state.toast) wrap.appendChild(el('div', 'an512-pill', state.toast));

    if (!d) {
      const box = el('div', 'an512-empty', state.error || 'Loading real D1 analytics & search insights...');
      if (state.error) {
        const retry = el('button', 'an512-btn an512-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadInsights);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    // Band 2: 4-Card KPI Strip
    const b2 = el('section', 'an512-kpis');
    const kpis = [
      ['Total Clicks & Events', String(d.kpis.totalClicks), `${d.kpis.clicksDeltaPct >= 0 ? '+' : ''}${d.kpis.clicksDeltaPct}% vs prior period`, false],
      ['Top Performing Block', d.kpis.topBlock.label, `${d.kpis.topBlock.clicks} clicks`, false],
      ['Total Search Queries', String(d.kpis.totalSearches), `${d.kpis.searchesDeltaPct >= 0 ? '+' : ''}${d.kpis.searchesDeltaPct}% vs prior period`, false],
      ['Unmet Demand (Zero-Result)', `${d.kpis.zeroResultRate}%`, `${d.kpis.zeroResultCount} unresolved queries`, d.kpis.zeroResultRate > 5]
    ];
    kpis.forEach(([lbl, val, sub, warn]) => {
      const k = el('div', `an512-kpi${warn ? ' an512-kpi--warn' : ''}`);
      k.append(el('div', 'an512-kpi__lbl', lbl), el('div', 'an512-kpi__val', val), el('div', 'an512-kpi__sub', sub));
      b2.appendChild(k);
    });
    wrap.appendChild(b2);

    // Band 3: Dual-Series Traffic Velocity Chart
    const b3 = el('section', 'an512-card');
    const b3Head = el('div', 'an512-card__head');
    b3Head.appendChild(el('h2', 'an512-card__title', 'Traffic Velocity (Clicks — Solid · Searches — Dashed)'));
    b3.append(b3Head, buildChart(d.dailySeries || []));
    wrap.appendChild(b3);

    // Band 4: Top Performing Pages & Blocks
    const b4 = el('section', 'an512-card');
    const b4Head = el('div', 'an512-card__head');
    b4Head.appendChild(el('h2', 'an512-card__title', 'Top Performing Pages & Blocks'));
    const b4Acts = el('div', 'an512-group');
    [['all', 'All'], ['latest', 'Latest Updates Tabs'], ['popular', 'Popular Searches'], ['compass', 'Opportunity Compass'], ['articles', 'Articles']].forEach(([val, lbl]) => {
      const fb = el('button', `an512-btn${state.block === val ? ' is-active' : ''}`, lbl);
      fb.type = 'button';
      fb.addEventListener('click', () => { state.block = val; loadInsights(); });
      b4Acts.appendChild(fb);
    });
    const expBlocks = el('button', 'an512-btn', '⬇ Export CSV');
    expBlocks.type = 'button';
    expBlocks.addEventListener('click', () => {
      downloadCsv('cso-top-blocks.csv', ['Label', 'Type', 'Clicks', 'Share %', 'URL'], d.topBlocks.map((b) => [b.label, b.blockType, b.clicks, b.sharePct, b.liveUrl]));
    });
    b4Acts.appendChild(expBlocks);
    b4Head.appendChild(b4Acts);
    b4.appendChild(b4Head);

    if (!d.topBlocks.length) {
      b4.appendChild(el('div', 'an512-empty', 'No click telemetry recorded for this filter.'));
    } else {
      const tw = el('div', 'an512-table-wrap');
      const tbl = el('table', 'an512-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      ['Page / Block', 'Type', 'Clicks', 'Share', 'Link'].forEach((h) => hr.appendChild(el('th', '', h)));
      thead.appendChild(hr);
      tbl.appendChild(thead);
      const tbody = document.createElement('tbody');
      d.topBlocks.forEach((b) => {
        const tr = document.createElement('tr');
        const shareTd = document.createElement('td');
        const track = el('span', 'an512-share-track');
        track.appendChild(el('span', `an512-share-fill ${shareClass(b.sharePct)}`));
        shareTd.append(track, el('span', '', `${b.sharePct}%`));
        const linkTd = document.createElement('td');
        const a = el('a', 'an512-btn', 'View Live ↗');
        a.href = b.liveUrl || '/';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        linkTd.appendChild(a);
        tr.append(el('td', '', b.label), el('td', '', b.blockType), el('td', '', String(b.clicks)), shareTd, linkTd);
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      tw.appendChild(tbl);
      b4.appendChild(tw);
    }
    wrap.appendChild(b4);

    // Band 5: Closed-Loop Zero-Result Search Queue
    const b5 = el('section', 'an512-card');
    const b5Head = el('div', 'an512-card__head');
    b5Head.appendChild(el('h2', 'an512-card__title', 'Zero-Result Search & Demand Queue'));
    const b5Acts = el('div', 'an512-group');

    const qInput = el('input', 'an512-input');
    qInput.type = 'search';
    qInput.placeholder = 'Filter queries...';
    qInput.value = state.searchFilter;
    qInput.addEventListener('input', () => { state.searchFilter = qInput.value.trim().toLowerCase(); render(); });
    b5Acts.appendChild(qInput);

    const noiseBtn = el('button', 'an512-btn', 'Clear Short/Noise');
    noiseBtn.type = 'button';
    noiseBtn.addEventListener('click', () => postAction({ action: 'clear_noise' }));
    b5Acts.appendChild(noiseBtn);

    if (state.selected.size > 0) {
      const bulkBtn = el('button', 'an512-btn an512-btn--danger', `Dismiss Selected (${state.selected.size})`);
      bulkBtn.type = 'button';
      bulkBtn.addEventListener('click', () => postAction({ action: 'bulk_dismiss', queries: Array.from(state.selected) }));
      b5Acts.appendChild(bulkBtn);
    }

    const expSearch = el('button', 'an512-btn', '⬇ Export CSV');
    expSearch.type = 'button';
    expSearch.addEventListener('click', () => {
      downloadCsv('cso-zero-result-searches.csv', ['Query', 'Searches', 'Last Seen', 'Status'], d.zeroResultQueries.map((q) => [q.query, q.searches, q.lastSeen, q.status]));
    });
    b5Acts.appendChild(expSearch);
    b5Head.appendChild(b5Acts);
    b5.appendChild(b5Head);

    const stTabs = el('div', 'an512-group');
    [
      ['unresolved', `Unresolved (${d.statusCounts.unresolved})`],
      ['drafted', `Drafted (${d.statusCounts.drafted})`],
      ['dismissed', `Dismissed (${d.statusCounts.dismissed})`],
      ['all', `All (${d.statusCounts.all})`]
    ].forEach(([val, lbl]) => {
      const sb = el('button', `an512-btn${state.status === val ? ' is-active' : ''}`, lbl);
      sb.type = 'button';
      sb.addEventListener('click', () => { state.status = val; loadInsights(); });
      stTabs.appendChild(sb);
    });
    b5.appendChild(stTabs);

    const visibleQ = d.zeroResultQueries.filter((q) => !state.searchFilter || q.query.toLowerCase().includes(state.searchFilter));
    if (!visibleQ.length) {
      b5.appendChild(el('div', 'an512-empty', 'No zero-result search queries in this view.'));
    } else {
      const tw = el('div', 'an512-table-wrap');
      const tbl = el('table', 'an512-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      ['', 'Query', 'Searches', 'Last Seen', 'Status', 'Actions'].forEach((h) => hr.appendChild(el('th', '', h)));
      thead.appendChild(hr);
      tbl.appendChild(thead);
      const tbody = document.createElement('tbody');
      visibleQ.forEach((q) => {
        const tr = document.createElement('tr');
        const chkTd = document.createElement('td');
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = state.selected.has(q.normalizedQuery);
        chk.addEventListener('change', () => {
          if (chk.checked) state.selected.add(q.normalizedQuery);
          else state.selected.delete(q.normalizedQuery);
          render();
        });
        chkTd.appendChild(chk);

        const actTd = document.createElement('td');
        const actWrap = el('div', 'an512-row-acts');
        const draftBtn = el('button', 'an512-btn an512-btn--primary', 'Draft Post →');
        draftBtn.type = 'button';
        draftBtn.addEventListener('click', async () => {
          await postAction({ action: 'mark_drafted', query: q.normalizedQuery });
          if (state.onDraftQuery) state.onDraftQuery(q.query);
        });
        const toggleBtn = el('button', 'an512-btn', q.status === 'dismissed' ? 'Restore' : 'Dismiss');
        toggleBtn.type = 'button';
        toggleBtn.addEventListener('click', () => postAction({ action: q.status === 'dismissed' ? 'restore' : 'dismiss', query: q.normalizedQuery }));
        actWrap.append(draftBtn, toggleBtn);
        actTd.appendChild(actWrap);

        tr.append(
          chkTd,
          el('td', '', q.query),
          el('td', '', String(q.searches)),
          el('td', '', q.lastSeen),
          el('td', '', q.status),
          actTd
        );
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      tw.appendChild(tbl);
      b5.appendChild(tw);
    }
    wrap.appendChild(b5);

    root.replaceChildren(wrap);
  }

  window.CSOAnalyticsInsightsV512 = {
    render(container, _headerActions, onDraftQuery) {
      state.mountEl = container;
      state.onDraftQuery = onDraftQuery || null;
      loadInsights();
    }
  };
})();

/**
 * Admin Studio — Analytics & Search Insights (v539 Overhaul)
 * 100% Real Batched D1 Intelligence · Search Alias Mapper · $0 AI Noise Triage
 * Study Library & Cloud Vault Leaderboard · Zero-Click Rescue · Interactive Crosshair
 * Strict CSP: safe DOM APIs only, zero inline styles, 100% var(--cso-*) tokens.
 */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEW_TAG = 'analytics-v539';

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
    const n = Number(pct || 0);
    if (n <= 0) return 'an512-w-0';
    if (n < 7.5) return 'an512-w-5';
    if (n < 12.5) return 'an512-w-10';
    if (n < 17.5) return 'an512-w-15';
    if (n < 22.5) return 'an512-w-20';
    if (n < 27.5) return 'an512-w-25';
    if (n < 35) return 'an512-w-30';
    if (n < 45) return 'an512-w-40';
    if (n < 55) return 'an512-w-50';
    if (n < 65) return 'an512-w-60';
    if (n < 72.5) return 'an512-w-70';
    if (n < 80) return 'an512-w-75';
    if (n < 92.5) return 'an512-w-85';
    return 'an512-w-100';
  }

  function formatIstSync(isoStr) {
    try {
      const dt = new Date(isoStr);
      if (Number.isNaN(dt.getTime())) return 'Synced IST';
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(dt);
      return `Synced ${formatted} IST`;
    } catch {
      return 'Synced IST';
    }
  }

  function formatIstLastSeen(rawDate) {
    if (!rawDate) return '—';
    try {
      const normalized = rawDate.length === 10 ? `${rawDate}T06:00:00Z` : rawDate;
      const dt = new Date(normalized);
      if (Number.isNaN(dt.getTime())) return String(rawDate).slice(0, 10);
      const dateLbl = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(dt);
      const diffDays = Math.max(0, Math.floor((Date.now() - dt.getTime()) / (24 * 60 * 60 * 1000)));
      const rel = diffDays === 0 ? 'Today' : (diffDays === 1 ? '1d ago' : `${diffDays}d ago`);
      return `${dateLbl} · ${rel}`;
    } catch {
      return String(rawDate).slice(0, 10);
    }
  }

  function inferDraftHub(query, pillar) {
    const q = String(query || '').toLowerCase();
    const p = String(pillar || '').toLowerCase();
    if (p === 'jobs' || /\b(vacancy|recruitment|job|apply|advt|salary|post)\b/.test(q)) {
      return /\b(notes|syllabus|pyq|mcq|pdf|question|paper)\b/.test(q) ? 'study-library' : 'jobs';
    }
    if (p === 'exam-updates' || /\b(admit|result|cutoff|answer key|exam date)\b/.test(q)) return 'exam-updates';
    if (p === 'schemes' || /\b(scheme|yojana|subhadra|kalia|scholarship|pension|subsidy)\b/.test(q)) return 'schemes';
    if (p === 'utilities' || /\b(calculator|orsp|resizer|converter|district|holiday)\b/.test(q)) return 'utilities';
    return 'study-library';
  }

  const state = {
    mountEl: null,
    onDraftQuery: null,
    onEditBlock: null,
    loadSeq: 0,
    range: '30d',
    block: 'all',
    status: 'unresolved',
    hideZeroClicks: true,
    leaderboardSearch: '',
    leaderboardSortBy: 'clicks',
    leaderboardSortDir: 'desc',
    highlightedBlockId: '',
    searchFilter: '',
    selected: new Set(),
    seriesVisible: {
      clicks: true,
      searches: true,
      studyViews: false,
      cloudDownloads: false
    },
    aiTriageBusy: false,
    aiTriageProvider: '',
    aiTriageMap: new Map(),
    modalQueryObj: null,
    data: null,
    error: '',
    toast: null,
    toastTimer: null
  };

  function showToast(message, opts) {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
      state.toastTimer = null;
    }
    state.toast = {
      message,
      warn: Boolean(opts && opts.warn),
      undoQuery: (opts && opts.undoQuery) || ''
    };
    render();
    state.toastTimer = setTimeout(() => {
      state.toast = null;
      state.toastTimer = null;
      render();
    }, (opts && opts.durationMs) || 5000);
  }

  async function loadInsights() {
    const seq = ++state.loadSeq;
    state.error = '';
    try {
      const qs = new URLSearchParams({ range: state.range, block: state.block, status: state.status });
      const r = await fetch(`/api/admin/analytics-insights?${qs.toString()}`, { credentials: 'same-origin' });
      if (seq !== state.loadSeq) return;
      if (!r.ok) {
        state.error = `Analytics API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          if (d.leaderboardMeta && d.leaderboardMeta.activeCount === 0 && d.leaderboardMeta.zeroClickCount > 0) {
            state.hideZeroClicks = false;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load analytics insights.';
        }
      }
    } catch {
      if (seq !== state.loadSeq) return;
      state.error = 'Network error contacting /api/admin/analytics-insights.';
    }
    render();
  }

  async function postAction(payload, toastOpts) {
    try {
      const r = await fetch('/api/admin/analytics-insights', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const res = await r.json().catch(() => null);
      if (r.ok && res && res.ok) {
        state.selected.clear();
        if (toastOpts !== false) {
          showToast((toastOpts && toastOpts.message) || 'Updated search intelligence queue.', toastOpts || {});
        }
        await loadInsights();
        return res;
      }
      showToast((res && res.error) || `Action failed (HTTP ${r.status}).`, { warn: true });
      return null;
    } catch {
      showToast('Network error sending analytics update.', { warn: true });
      return null;
    }
  }

  async function runAiTriage() {
    if (!state.data || state.aiTriageBusy) return;
    const unresolved = (state.data.zeroResultQueries || [])
      .filter((q) => q.status === 'unresolved')
      .slice(0, 25)
      .map((q) => q.query);
    if (!unresolved.length) {
      showToast('No unresolved queries in this view to triage.', { warn: true });
      return;
    }
    state.aiTriageBusy = true;
    render();
    try {
      const r = await fetch('/api/admin/analytics-insights', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify({ action: 'ai_triage', queries: unresolved })
      });
      const res = await r.json().catch(() => null);
      if (r.ok && res && res.ok && Array.isArray(res.items)) {
        state.aiTriageMap = new Map();
        res.items.forEach((item) => {
          const k = String(item.normalizedQuery || item.query || '').trim().toLowerCase();
          if (k) state.aiTriageMap.set(k, item);
        });
        state.aiTriageProvider = res.provider || 'free_tier_ai';
        showToast(`AI Triage classified ${res.items.length} queries via ${state.aiTriageProvider}.`);
      } else {
        showToast((res && res.error) || 'AI Triage could not classify queries right now.', { warn: true });
      }
    } catch {
      showToast('Network error during AI Triage.', { warn: true });
    } finally {
      state.aiTriageBusy = false;
      render();
    }
  }

  function launchDraftInFullscreen(queryText, targetHub) {
    const hub = targetHub || inferDraftHub(queryText, '');
    try {
      window.sessionStorage.setItem('cso_fc536_prefill_topic', String(queryText || '').trim());
    } catch {}
    if (typeof state.onDraftQuery === 'function') {
      state.onDraftQuery(queryText, hub);
      return;
    }
    if (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.launchAfterRoute === 'function') {
      window.CSOFullscreenComposerV536.launchAfterRoute(hub);
    }
  }

  function launchEditInFullscreen(blockItem) {
    const hub = blockItem.editHub || blockItem.hubKey || 'study-library';
    try {
      window.sessionStorage.setItem('cso_fc536_prefill_topic', String(blockItem.label || '').trim());
    } catch {}
    if (typeof state.onEditBlock === 'function') {
      state.onEditBlock(blockItem);
      return;
    }
    if (typeof state.onDraftQuery === 'function') {
      state.onDraftQuery(blockItem.label, hub);
    }
  }

  function buildChart(series) {
    const w = 780;
    const h = 220;
    const padL = 42;
    const padR = 18;
    const padT = 18;
    const padB = 28;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const vis = state.seriesVisible;
    const maxCandidates = [1];
    series.forEach((d) => {
      if (vis.clicks) maxCandidates.push(d.clicks || 0);
      if (vis.searches) maxCandidates.push(d.searches || 0);
      if (vis.studyViews) maxCandidates.push(d.studyViews || 0);
      if (vis.cloudDownloads) maxCandidates.push(d.cloudDownloads || 0);
    });
    const maxVal = Math.max(...maxCandidates);

    const svg = svgEl('svg', {
      viewBox: `0 0 ${w} ${h}`,
      class: 'an512-svg',
      role: 'img',
      'aria-label': 'Interactive multi-series traffic velocity chart'
    });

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
    const ptsStudy = [];
    const ptsCloud = [];

    series.forEach((pt, idx) => {
      const x = padL + idx * stepX;
      const yFor = (val) => padT + innerH - ((Number(val || 0) / maxVal) * innerH);
      ptsClicks.push(`${x.toFixed(1)},${yFor(pt.clicks).toFixed(1)}`);
      ptsSearches.push(`${x.toFixed(1)},${yFor(pt.searches).toFixed(1)}`);
      ptsStudy.push(`${x.toFixed(1)},${yFor(pt.studyViews).toFixed(1)}`);
      ptsCloud.push(`${x.toFixed(1)},${yFor(pt.cloudDownloads).toFixed(1)}`);

      if (idx === 0 || idx === series.length - 1 || idx === Math.floor(series.length / 2)) {
        const xl = svgEl('text', { x: Math.max(padL, Math.min(w - 58, x - 20)), y: h - 6, class: 'an512-axis-lbl' });
        xl.textContent = String(pt.date || '').slice(5);
        svg.appendChild(xl);
      }
    });

    if (series.length > 1) {
      if (vis.clicks) svg.appendChild(svgEl('polyline', { points: ptsClicks.join(' '), class: 'an512-line-clicks' }));
      if (vis.searches) svg.appendChild(svgEl('polyline', { points: ptsSearches.join(' '), class: 'an512-line-searches' }));
      if (vis.studyViews) svg.appendChild(svgEl('polyline', { points: ptsStudy.join(' '), class: 'an512-line-study' }));
      if (vis.cloudDownloads) svg.appendChild(svgEl('polyline', { points: ptsCloud.join(' '), class: 'an512-line-cloud' }));
    }

    const crosshair = svgEl('line', {
      x1: padL,
      y1: padT,
      x2: padL,
      y2: padT + innerH,
      class: 'an512-crosshair'
    });
    svg.appendChild(crosshair);

    const tipEl = el('div', 'an512-tooltip', 'Hover or focus any day column to inspect Date · Clicks · Matched/Zero Searches · Study Views · Top Page.');

    const updateInspector = (pt, x) => {
      crosshair.setAttribute('x1', x.toFixed(1));
      crosshair.setAttribute('x2', x.toFixed(1));
      crosshair.classList.add('is-visible');
      const parts = [
        `Date: ${pt.date}`,
        `Clicks: ${pt.clicks || 0}`,
        `Matched Searches: ${pt.matchedSearches || 0}`,
        `Zero-Result: ${pt.zeroSearches || 0}`,
        `Study Views: ${pt.studyViews || 0}`,
        `Cloud PDFs: ${pt.cloudDownloads || 0}`
      ];
      if (pt.topPage) parts.push(`Top Page: ${pt.topPage}`);
      tipEl.textContent = parts.join('  ·  ');
    };

    const colW = Math.max(12, stepX);
    series.forEach((pt, idx) => {
      const x = padL + idx * stepX;
      const yFor = (val) => padT + innerH - ((Number(val || 0) / maxVal) * innerH);

      if (vis.clicks) svg.appendChild(svgEl('circle', { cx: x, cy: yFor(pt.clicks), r: 3.2, class: 'an512-dot-clicks' }));
      if (vis.searches) svg.appendChild(svgEl('circle', { cx: x, cy: yFor(pt.searches), r: 3.2, class: 'an512-dot-searches' }));
      if (vis.studyViews) svg.appendChild(svgEl('circle', { cx: x, cy: yFor(pt.studyViews), r: 3.2, class: 'an512-dot-study' }));
      if (vis.cloudDownloads) svg.appendChild(svgEl('circle', { cx: x, cy: yFor(pt.cloudDownloads), r: 3.2, class: 'an512-dot-cloud' }));

      const hit = svgEl('rect', {
        x: Math.max(padL, x - colW / 2),
        y: padT,
        width: colW,
        height: innerH,
        class: 'an512-hit-col',
        tabindex: 0,
        role: 'button',
        'aria-label': `${pt.date}: ${pt.clicks} clicks, ${pt.searches} searches`
      });
      hit.addEventListener('mouseenter', () => updateInspector(pt, x));
      hit.addEventListener('focus', () => updateInspector(pt, x));
      hit.addEventListener('click', () => updateInspector(pt, x));
      svg.appendChild(hit);
    });

    svg.addEventListener('mouseleave', () => {
      crosshair.classList.remove('is-visible');
    });

    const wrap = el('div', 'an512-svg-wrap');
    wrap.append(svg, tipEl);
    return wrap;
  }

  function buildAliasModal(d) {
    const qObj = state.modalQueryObj;
    if (!qObj) return null;

    const backdrop = el('div', 'an512-modal-backdrop');
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        state.modalQueryObj = null;
        render();
      }
    });

    const modal = el('div', 'an512-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Map search query to existing page');

    const head = el('div', 'an512-modal__head');
    head.appendChild(el('h3', 'an512-modal__title', `Map Query → "${qObj.query}"`));
    const closeBtn = el('button', 'an512-btn an512-btn--xs', '✕ Close');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => {
      state.modalQueryObj = null;
      render();
    });
    head.appendChild(closeBtn);
    modal.appendChild(head);

    modal.appendChild(el('div', 'an512-cell-sub', 'Mapped queries immediately surface the chosen page at #1 in public Search & Ask CSOdisha.'));

    const filterInput = el('input', 'an512-input');
    filterInput.type = 'search';
    filterInput.placeholder = 'Search existing utilities, schemes, jobs, or study notes...';
    modal.appendChild(filterInput);

    const listHost = el('div', 'an512-modal__list');
    const targets = Array.isArray(d.aliasTargets) ? d.aliasTargets : [];

    const renderTargetRows = (term) => {
      const clean = String(term || '').trim().toLowerCase();
      const matched = targets.filter((t) => {
        if (!clean) return true;
        return `${t.label} ${t.blockType} ${t.liveUrl}`.toLowerCase().includes(clean);
      }).slice(0, 35);

      const frag = document.createDocumentFragment();
      if (!matched.length) {
        frag.appendChild(el('div', 'an512-empty', 'No existing page matched. Enter a custom path below.'));
      } else {
        matched.forEach((t) => {
          const row = el('div', 'an512-target-row');
          const meta = el('div', 'an512-target-row__meta');
          meta.append(
            el('div', 'an512-target-row__title', t.label),
            el('div', 'an512-target-row__url', `${t.blockType} · ${t.liveUrl}`)
          );
          const pickBtn = el('button', 'an512-btn an512-btn--primary an512-btn--xs', 'Map Here');
          pickBtn.type = 'button';
          pickBtn.addEventListener('click', async () => {
            state.modalQueryObj = null;
            await postAction({
              action: 'map_alias',
              query: qObj.normalizedQuery,
              target_url: t.liveUrl,
              target_title: t.label,
              target_hub: t.hubKey
            }, { message: `Mapped "${qObj.query}" → ${t.label} (Live on public search!).` });
          });
          row.append(meta, pickBtn);
          frag.appendChild(row);
        });
      }
      listHost.replaceChildren(frag);
    };

    filterInput.addEventListener('input', () => renderTargetRows(filterInput.value));
    renderTargetRows('');
    modal.appendChild(listHost);

    // Custom URL manual mapping
    const customRow = el('div', 'an512-modal__custom');
    const customTitle = el('input', 'an512-input');
    customTitle.type = 'text';
    customTitle.placeholder = 'Custom Target Title (e.g. ORSP 2017 Calculator)';
    const customUrl = el('input', 'an512-input');
    customUrl.type = 'text';
    customUrl.placeholder = 'Target URL (e.g. /utilities/orsp-salary-calculator/)';
    const saveCustomBtn = el('button', 'an512-btn an512-btn--ok', 'Save Alias');
    saveCustomBtn.type = 'button';
    saveCustomBtn.addEventListener('click', async () => {
      const u = customUrl.value.trim();
      const t = customTitle.value.trim();
      if (!u || !t) {
        showToast('Enter both Target Title and Target URL (starting with /).', { warn: true });
        return;
      }
      state.modalQueryObj = null;
      await postAction({
        action: 'map_alias',
        query: qObj.normalizedQuery,
        target_url: u,
        target_title: t,
        target_hub: ''
      }, { message: `Mapped "${qObj.query}" → ${t} (Live on public search!).` });
    });
    customRow.append(customTitle, customUrl, saveCustomBtn);
    modal.appendChild(customRow);

    backdrop.appendChild(modal);
    return backdrop;
  }

  function renderLeaderboardSection(d) {
    const b4 = el('section', 'an512-card');
    b4.id = 'an512-leaderboard-card';

    const b4Head = el('div', 'an512-card__head');
    b4Head.appendChild(el('h2', 'an512-card__title', 'Top Performing Pages, Study Notes & Cloud Vault Leaderboard'));

    const b4TopActs = el('div', 'an512-group');
    const zeroCnt = (d.leaderboardMeta && d.leaderboardMeta.zeroClickCount) || 0;
    const rescueBtn = el(
      'button',
      `an512-btn${state.hideZeroClicks ? '' : ' an512-btn--warn'}`,
      state.hideZeroClicks ? `Zero-Click Rescue (${zeroCnt})` : `Hide 0-Click Rows (${zeroCnt})`
    );
    rescueBtn.type = 'button';
    rescueBtn.addEventListener('click', () => {
      state.hideZeroClicks = !state.hideZeroClicks;
      render();
    });
    b4TopActs.appendChild(rescueBtn);

    const expBlocks = el('button', 'an512-btn', '⬇ Export CSV');
    expBlocks.type = 'button';
    expBlocks.addEventListener('click', () => {
      downloadCsv(
        'cso-top-leaderboard.csv',
        ['Label', 'Hub Type', 'Clicks / Views', 'Share %', 'Helpful Yes', 'Helpful No', 'URL'],
        (d.topBlocks || []).map((b) => [b.label, b.blockType, b.clicks, b.sharePct, b.helpfulYes || 0, b.helpfulNo || 0, b.liveUrl])
      );
    });
    b4TopActs.appendChild(expBlocks);
    b4Head.appendChild(b4TopActs);
    b4.appendChild(b4Head);

    const subBar = el('div', 'an512-subbar');
    const hubPills = el('div', 'an512-group');
    [
      ['all', 'All'],
      ['jobs', 'Jobs'],
      ['exams', 'Exams'],
      ['schemes', 'Schemes'],
      ['study-library', 'Study Library'],
      ['utilities', 'Utilities'],
      ['media', 'Cloud PDFs']
    ].forEach(([val, lbl]) => {
      const fb = el('button', `an512-btn${state.block === val ? ' is-active' : ''}`, lbl);
      fb.type = 'button';
      fb.addEventListener('click', () => {
        state.block = val;
        loadInsights();
      });
      hubPills.appendChild(fb);
    });

    const lbSearch = el('input', 'an512-input');
    lbSearch.type = 'search';
    lbSearch.placeholder = 'Search pages, notes or PDFs...';
    lbSearch.value = state.leaderboardSearch;

    subBar.append(hubPills, lbSearch);
    b4.appendChild(subBar);

    const tableHost = el('div', 'an512-table-wrap');

    const drawLeaderboardTable = () => {
      const q = state.leaderboardSearch.trim().toLowerCase();
      let rows = (d.topBlocks || []).filter((b) => {
        if (state.hideZeroClicks && Number(b.clicks || 0) === 0) return false;
        if (!q) return true;
        return `${b.label} ${b.blockType} ${b.liveUrl}`.toLowerCase().includes(q);
      });

      const dir = state.leaderboardSortDir === 'asc' ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        if (state.leaderboardSortBy === 'label') return String(a.label || '').localeCompare(String(b.label || '')) * dir;
        if (state.leaderboardSortBy === 'blockType') return String(a.blockType || '').localeCompare(String(b.blockType || '')) * dir;
        if (state.leaderboardSortBy === 'sharePct') return ((a.sharePct || 0) - (b.sharePct || 0)) * dir;
        return ((a.clicks || 0) - (b.clicks || 0)) * dir;
      });

      if (!rows.length) {
        tableHost.replaceChildren(
          el(
            'div',
            'an512-empty',
            state.hideZeroClicks
              ? 'No pages with active clicks in this filter. Click "Zero-Click Rescue" above to inspect 0-click pages.'
              : 'No leaderboard pages match this filter.'
          )
        );
        return;
      }

      const tbl = el('table', 'an512-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      [
        ['label', 'Page / Study Note / Cloud PDF'],
        ['blockType', 'Hub Type'],
        ['clicks', 'Clicks / Views'],
        ['sharePct', 'Share %'],
        ['', 'Actions']
      ].forEach(([sortKey, label]) => {
        const th = document.createElement('th');
        if (!sortKey) {
          th.textContent = label;
        } else {
          const arrow = state.leaderboardSortBy === sortKey ? (state.leaderboardSortDir === 'asc' ? ' ▲' : ' ▼') : '';
          const sb = el('button', 'an512-sort-btn', `${label}${arrow}`);
          sb.type = 'button';
          sb.addEventListener('click', () => {
            if (state.leaderboardSortBy === sortKey) {
              state.leaderboardSortDir = state.leaderboardSortDir === 'desc' ? 'asc' : 'desc';
            } else {
              state.leaderboardSortBy = sortKey;
              state.leaderboardSortDir = sortKey === 'label' || sortKey === 'blockType' ? 'asc' : 'desc';
            }
            drawLeaderboardTable();
          });
          th.appendChild(sb);
        }
        hr.appendChild(th);
      });
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      rows.forEach((b) => {
        const tr = document.createElement('tr');
        tr.setAttribute('data-block-id', b.id || '');
        if (state.highlightedBlockId && b.id === state.highlightedBlockId) {
          tr.className = 'an512-row-highlight';
        }

        const labelTd = document.createElement('td');
        labelTd.appendChild(el('div', 'an512-cell-title', b.label));
        const subMeta = el('div', 'an512-cell-sub');
        subMeta.appendChild(el('span', '', b.liveUrl || '/'));
        if ((b.helpfulYes || 0) > 0 || (b.helpfulNo || 0) > 0) {
          subMeta.appendChild(el('span', 'an512-pill an512-pill--ok', `👍 ${b.helpfulYes || 0} / 👎 ${b.helpfulNo || 0}`));
        }
        labelTd.appendChild(subMeta);

        const typeTd = document.createElement('td');
        const pillCls = b.hubKey === 'study-library'
          ? 'an512-pill an512-pill--ok'
          : (b.hubKey === 'media' ? 'an512-pill an512-pill--info' : 'an512-pill');
        typeTd.appendChild(el('span', pillCls, b.blockType));

        const clicksTd = el('td', '', String(b.clicks || 0));

        const shareTd = document.createElement('td');
        const track = el('span', 'an512-share-track');
        track.appendChild(el('span', `an512-share-fill ${shareClass(b.sharePct)}`));
        shareTd.append(track, el('span', '', `${b.sharePct}%`));

        const actTd = document.createElement('td');
        const actWrap = el('div', 'an512-row-acts');
        const editBtn = el('button', 'an512-btn an512-btn--xs', '✎ Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => launchEditInFullscreen(b));

        const a = el('a', 'an512-btn an512-btn--xs', 'View Live ↗');
        a.href = b.liveUrl || '/';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        actWrap.append(editBtn, a);
        actTd.appendChild(actWrap);

        tr.append(labelTd, typeTd, clicksTd, shareTd, actTd);
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      tableHost.replaceChildren(tbl);
    };

    lbSearch.addEventListener('input', () => {
      state.leaderboardSearch = lbSearch.value;
      drawLeaderboardTable();
    });

    drawLeaderboardTable();
    b4.appendChild(tableHost);
    return b4;
  }

  function renderDemandQueueSection(d) {
    const b5 = el('section', 'an512-card');
    b5.id = 'an512-demand-queue-card';

    const b5Head = el('div', 'an512-card__head');
    b5Head.appendChild(el('h2', 'an512-card__title', 'Zero-Result Search & Student Demand Queue'));

    const b5Acts = el('div', 'an512-group');

    const oneClickDemandBtn = el('button', 'an512-btn an512-btn--primary', state.aiTriageBusy ? '✦ Auto-Fixing Demand...' : '✦ 1-Click Auto-Fix Unmet Demand');
    oneClickDemandBtn.type = 'button';
    oneClickDemandBtn.disabled = state.aiTriageBusy;
    oneClickDemandBtn.addEventListener('click', async () => {
      if (!state.data || state.aiTriageBusy) return;
      const unresolved = (state.data.zeroResultQueries || []).filter((q) => q.status === 'unresolved').slice(0, 25).map((q) => q.query);
      if (!unresolved.length) {
        showToast('No unresolved queries to auto-fix in this view.', { warn: true });
        return;
      }
      state.aiTriageBusy = true;
      render();
      try {
        const r = await fetch('/api/admin/analytics-insights', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
          body: JSON.stringify({ action: 'ai_triage', queries: unresolved })
        });
        const res = await r.json().catch(() => null);
        if (!r.ok || !res || !res.ok || !Array.isArray(res.items)) {
          showToast((res && res.error) || '1-Click Auto-Fix Unmet Demand failed.', { warn: true });
          return;
        }
        state.aiTriageMap = new Map();
        const noiseQueries = [];
        const aliasFixes = [];
        res.items.forEach((item) => {
          const norm = String(item.normalizedQuery || item.query || '').trim().toLowerCase();
          if (norm) state.aiTriageMap.set(norm, item);
          if (item.action === 'noise' && norm) noiseQueries.push(norm);
          else if (item.action === 'map_alias' && norm && item.suggestedUrl) aliasFixes.push(item);
        });
        state.aiTriageProvider = res.provider || '$0 AI';
        let mappedCnt = 0;
        for (const af of aliasFixes.slice(0, 10)) {
          const mr = await fetch('/api/admin/analytics-insights', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({
              action: 'map_alias',
              query: af.normalizedQuery || af.query,
              target_url: af.suggestedUrl,
              target_title: af.suggestedTitle || af.query,
              target_hub: af.suggestedHub || ''
            })
          });
          if (mr.ok) mappedCnt += 1;
        }
        let dismissedCnt = 0;
        if (noiseQueries.length) {
          const dr = await fetch('/api/admin/analytics-insights', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({ action: 'bulk_dismiss', queries: noiseQueries })
          });
          if (dr.ok) dismissedCnt = noiseQueries.length;
        }
        showToast(`✓ Auto-fixed unmet demand: mapped ${mappedCnt} alias(es) & dismissed ${dismissedCnt} noise query(s).`);
        await loadInsights();
      } catch {
        showToast('Network error during 1-Click Auto-Fix Unmet Demand.', { warn: true });
      } finally {
        state.aiTriageBusy = false;
        render();
      }
    });
    b5Acts.appendChild(oneClickDemandBtn);

    const aiBtn = el('button', 'an512-btn an512-btn--ai', state.aiTriageBusy ? '✦ Running $0 AI Triage...' : '✦ AI Triage & Noise Cleanup');
    aiBtn.type = 'button';
    aiBtn.disabled = state.aiTriageBusy;
    aiBtn.addEventListener('click', runAiTriage);
    b5Acts.appendChild(aiBtn);

    const purgeBtn = el('button', 'an512-btn an512-btn--warn', 'Purge Old Noise (>30d)');
    purgeBtn.type = 'button';
    purgeBtn.addEventListener('click', () => {
      postAction({ action: 'purge_noise' }, { message: 'Dismissed noise & purged noise logs older than 30 days.' });
    });
    b5Acts.appendChild(purgeBtn);

    const expSearch = el('button', 'an512-btn', '⬇ Export CSV');
    expSearch.type = 'button';
    expSearch.addEventListener('click', () => {
      downloadCsv(
        'cso-zero-result-demand.csv',
        ['Query', 'Source', 'Noise', 'Searches', 'Last Seen (IST)', 'Status', 'Mapped URL'],
        (d.zeroResultQueries || []).map((q) => [
          q.query,
          q.source || 'zero_search',
          q.isNoise ? 'yes' : 'no',
          q.searches,
          formatIstLastSeen(q.lastSeenTs || q.lastSeen),
          q.status,
          (q.mappedAlias && q.mappedAlias.targetUrl) || ''
        ])
      );
    });
    b5Acts.appendChild(expSearch);
    b5Head.appendChild(b5Acts);
    b5.appendChild(b5Head);

    // Single guaranteed non-duplicated Filter Tabs Row + Live Search + Bulk Dismiss
    const subBar = el('div', 'an512-subbar');
    const stTabs = el('div', 'an512-group');
    stTabs.setAttribute('role', 'tablist');
    stTabs.setAttribute('aria-label', 'Demand queue status filter');
    const sc = d.statusCounts || { unresolved: 0, mapped: 0, drafted: 0, dismissed: 0, all: 0 };
    [
      ['unresolved', `Unresolved (${sc.unresolved || 0})`],
      ['mapped', `Mapped (${sc.mapped || 0})`],
      ['drafted', `Drafted (${sc.drafted || 0})`],
      ['dismissed', `Dismissed (${sc.dismissed || 0})`],
      ['all', `All (${sc.all || 0})`]
    ].forEach(([val, lbl]) => {
      const sb = el('button', `an512-btn${state.status === val ? ' is-active' : ''}`, lbl);
      sb.type = 'button';
      sb.setAttribute('role', 'tab');
      sb.setAttribute('aria-selected', state.status === val ? 'true' : 'false');
      sb.addEventListener('click', () => {
        state.status = val;
        state.selected.clear();
        loadInsights();
      });
      stTabs.appendChild(sb);
    });

    const rightControls = el('div', 'an512-group');
    const qInput = el('input', 'an512-input');
    qInput.type = 'search';
    qInput.placeholder = 'Filter queries...';
    qInput.value = state.searchFilter;
    rightControls.appendChild(qInput);

    const bulkHost = el('div', 'an512-group');
    rightControls.appendChild(bulkHost);

    subBar.append(stTabs, rightControls);
    b5.appendChild(subBar);

    // Optional AI Triage Summary Banner with 1-Click Dismiss AI Noise
    if (state.aiTriageMap.size > 0) {
      const aiNoiseQueries = Array.from(state.aiTriageMap.values())
        .filter((x) => x.action === 'noise')
        .map((x) => x.normalizedQuery);
      const banner = el('div', 'an512-ai-banner');
      banner.appendChild(
        el(
          'span',
          '',
          `✦ AI Triage active (${state.aiTriageProvider || '$0 Free-Tier AI'}) — ${state.aiTriageMap.size} queries classified · ${aiNoiseQueries.length} noise detected.`
        )
      );
      const bGrp = el('div', 'an512-group');
      if (aiNoiseQueries.length > 0) {
        const cleanAiBtn = el('button', 'an512-btn an512-btn--danger an512-btn--xs', `Dismiss ${aiNoiseQueries.length} AI Noise`);
        cleanAiBtn.type = 'button';
        cleanAiBtn.addEventListener('click', () => {
          postAction({ action: 'bulk_dismiss', queries: aiNoiseQueries }, { message: `Dismissed ${aiNoiseQueries.length} AI-flagged noise queries.` });
        });
        bGrp.appendChild(cleanAiBtn);
      }
      const clearBannerBtn = el('button', 'an512-btn an512-btn--xs', 'Clear Suggestions');
      clearBannerBtn.type = 'button';
      clearBannerBtn.addEventListener('click', () => {
        state.aiTriageMap = new Map();
        render();
      });
      bGrp.appendChild(clearBannerBtn);
      banner.appendChild(bGrp);
      b5.appendChild(banner);
    }

    const tableHost = el('div', 'an512-table-wrap');

    const updateBulkButton = () => {
      if (state.selected.size > 0) {
        const bulkBtn = el('button', 'an512-btn an512-btn--danger', `Bulk Dismiss (${state.selected.size})`);
        bulkBtn.type = 'button';
        bulkBtn.addEventListener('click', () => {
          postAction(
            { action: 'bulk_dismiss', queries: Array.from(state.selected) },
            { message: `Dismissed ${state.selected.size} selected queries.` }
          );
        });
        bulkHost.replaceChildren(bulkBtn);
      } else {
        bulkHost.replaceChildren();
      }
    };

    const drawQueueTable = () => {
      updateBulkButton();
      const term = state.searchFilter.trim().toLowerCase();
      const visibleQ = (d.zeroResultQueries || []).filter((q) => !term || q.query.toLowerCase().includes(term));

      if (!visibleQ.length) {
        tableHost.replaceChildren(el('div', 'an512-empty', 'No zero-result search queries or student requests in this view.'));
        return;
      }

      const tbl = el('table', 'an512-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');

      const allChkTh = document.createElement('th');
      const allChk = document.createElement('input');
      allChk.type = 'checkbox';
      allChk.setAttribute('aria-label', 'Select all visible queries');
      allChk.checked = visibleQ.length > 0 && visibleQ.every((q) => state.selected.has(q.normalizedQuery));
      allChk.addEventListener('change', () => {
        visibleQ.forEach((q) => {
          if (allChk.checked) state.selected.add(q.normalizedQuery);
          else state.selected.delete(q.normalizedQuery);
        });
        drawQueueTable();
      });
      allChkTh.appendChild(allChk);
      hr.appendChild(allChkTh);

      ['Query & Signals', 'Hits', 'Last Seen (IST)', 'Status', 'Actions'].forEach((h) => hr.appendChild(el('th', '', h)));
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      visibleQ.forEach((q) => {
        const tr = document.createElement('tr');

        const chkTd = document.createElement('td');
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.setAttribute('aria-label', `Select query ${q.query}`);
        chk.checked = state.selected.has(q.normalizedQuery);
        chk.addEventListener('change', () => {
          if (chk.checked) state.selected.add(q.normalizedQuery);
          else state.selected.delete(q.normalizedQuery);
          updateBulkButton();
        });
        chkTd.appendChild(chk);

        const qTd = document.createElement('td');
        qTd.appendChild(el('div', 'an512-cell-title', q.query));
        const metaRow = el('div', 'an512-cell-sub');
        if (q.source === 'student_request') {
          metaRow.appendChild(el('span', 'an512-pill an512-pill--info', 'Student Request'));
        }
        if (q.isNoise) {
          metaRow.appendChild(el('span', 'an512-pill an512-pill--warn', 'Noise / Chitchat'));
        }
        if (q.mappedAlias && q.mappedAlias.targetTitle) {
          metaRow.appendChild(el('span', 'an512-pill an512-pill--ok', `→ Mapped: ${q.mappedAlias.targetTitle}`));
        }
        if (metaRow.childNodes.length) qTd.appendChild(metaRow);

        const aiRec = state.aiTriageMap.get(q.normalizedQuery);
        if (aiRec) {
          const aiChip = el('div', 'an512-ai-chip');
          const tagLbl = aiRec.action === 'map_alias'
            ? `✦ Map → ${aiRec.suggestedTitle || aiRec.suggestedUrl}`
            : (aiRec.action === 'noise' ? `✦ Noise: ${aiRec.reason || 'Dismiss'}` : `✦ Create (${aiRec.suggestedHub}): ${aiRec.suggestedTitle}`);
          aiChip.appendChild(el('span', '', tagLbl));
          const applyBtn = el('button', 'an512-btn an512-btn--xs an512-btn--ai', 'Apply');
          applyBtn.type = 'button';
          applyBtn.addEventListener('click', async () => {
            if (aiRec.action === 'noise') {
              await postAction({ action: 'dismiss', query: q.normalizedQuery }, { message: `Dismissed "${q.query}".`, undoQuery: q.normalizedQuery });
            } else if (aiRec.action === 'map_alias' && aiRec.suggestedUrl) {
              await postAction({
                action: 'map_alias',
                query: q.normalizedQuery,
                target_url: aiRec.suggestedUrl,
                target_title: aiRec.suggestedTitle || q.query,
                target_hub: aiRec.suggestedHub || ''
              }, { message: `Mapped "${q.query}" → ${aiRec.suggestedTitle || aiRec.suggestedUrl}.` });
            } else {
              await postAction({ action: 'mark_drafted', query: q.normalizedQuery }, false);
              launchDraftInFullscreen(aiRec.suggestedTitle || q.query, aiRec.suggestedHub || inferDraftHub(q.query, q.pillar));
            }
          });
          aiChip.appendChild(applyBtn);
          qTd.appendChild(aiChip);
        }

        const statusTd = document.createElement('td');
        const stCls = q.status === 'mapped'
          ? 'an512-pill an512-pill--ok'
          : (q.status === 'drafted' ? 'an512-pill an512-pill--info' : (q.status === 'dismissed' ? 'an512-pill' : 'an512-pill an512-pill--warn'));
        statusTd.appendChild(el('span', stCls, q.status));

        const actTd = document.createElement('td');
        const actWrap = el('div', 'an512-row-acts');

        const mapBtn = el('button', 'an512-btn an512-btn--xs an512-btn--ok', q.status === 'mapped' ? 'Remap Page' : 'Map to Page');
        mapBtn.type = 'button';
        mapBtn.addEventListener('click', () => {
          state.modalQueryObj = q;
          render();
        });

        const draftBtn = el('button', 'an512-btn an512-btn--xs an512-btn--primary', 'Draft Post →');
        draftBtn.type = 'button';
        draftBtn.addEventListener('click', async () => {
          const suggestedHub = (aiRec && aiRec.suggestedHub) || inferDraftHub(q.query, q.pillar);
          await postAction({ action: 'mark_drafted', query: q.normalizedQuery }, false);
          launchDraftInFullscreen(q.query, suggestedHub);
        });

        const toggleBtn = el('button', 'an512-btn an512-btn--xs', q.status === 'dismissed' ? 'Restore' : 'Dismiss');
        toggleBtn.type = 'button';
        toggleBtn.addEventListener('click', () => {
          if (q.status === 'dismissed') {
            postAction({ action: 'restore', query: q.normalizedQuery }, { message: `Restored "${q.query}" to Unresolved.` });
          } else {
            postAction(
              { action: 'dismiss', query: q.normalizedQuery },
              { message: `Dismissed "${q.query}".`, undoQuery: q.normalizedQuery, durationMs: 5000 }
            );
          }
        });

        actWrap.append(mapBtn, draftBtn, toggleBtn);
        actTd.appendChild(actWrap);

        tr.append(
          chkTd,
          qTd,
          el('td', '', String(q.searches || 1)),
          el('td', '', formatIstLastSeen(q.lastSeenTs || q.lastSeen)),
          statusTd,
          actTd
        );
        tbody.appendChild(tr);
      });

      tbl.appendChild(tbody);
      tableHost.replaceChildren(tbl);
    };

    qInput.addEventListener('input', () => {
      state.searchFilter = qInput.value;
      drawQueueTable();
    });

    drawQueueTable();
    b5.appendChild(tableHost);
    return b5;
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    if (root.getAttribute('data-cso-active-view') !== VIEW_TAG) return;

    const wrap = el('div', 'an512-wrap');
    const d = state.data;

    // Band 1: Global Timeframe & Freshness Header
    const b1 = el('section', 'an512-bar');
    const tfGroup = el('div', 'an512-group');
    [['7d', '7D'], ['30d', '30D'], ['90d', '90D'], ['all', 'All']].forEach(([val, lbl]) => {
      const b = el('button', `an512-btn${state.range === val ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.range = val;
        loadInsights();
      });
      tfGroup.appendChild(b);
    });

    const rightGroup = el('div', 'an512-group');
    if (d && d.syncedAt) rightGroup.appendChild(el('span', 'an512-pill an512-pill--ok', formatIstSync(d.syncedAt)));
    if (d && d.d1LatencyMs) {
      rightGroup.appendChild(el('span', 'an512-pill', `${d.d1Batched ? 'D1 Batched' : 'D1 Live'} · ${d.d1LatencyMs}ms`));
    }
    const refBtn = el('button', 'an512-btn', '↻ Refresh Insights');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadInsights);
    rightGroup.appendChild(refBtn);
    b1.append(tfGroup, rightGroup);
    wrap.appendChild(b1);

    // Toast Notification with 5-second Undo on Dismiss
    if (state.toast) {
      const toastEl = el('div', `an512-toast${state.toast.warn ? ' an512-toast--warn' : ''}`);
      toastEl.appendChild(el('span', '', state.toast.message));
      if (state.toast.undoQuery) {
        const undoBtn = el('button', 'an512-btn an512-btn--xs an512-btn--primary', '↶ Undo');
        undoBtn.type = 'button';
        const qToUndo = state.toast.undoQuery;
        undoBtn.addEventListener('click', () => {
          state.toast = null;
          postAction({ action: 'restore', query: qToUndo }, { message: `Restored "${qToUndo}".` });
        });
        toastEl.appendChild(undoBtn);
      }
      wrap.appendChild(toastEl);
    }

    if (!d) {
      const box = el('div', 'an512-empty', state.error || 'Loading real batched D1 analytics & search insights...');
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

    // Band 1b: Compact 3-Bullet Executive Summary Strip
    if (Array.isArray(d.executiveTakeaways) && d.executiveTakeaways.length) {
      const sum = el('section', 'an512-summary');
      const sumHead = el('div', 'an512-summary__head');
      sumHead.append(
        el('span', '', '✦ Executive Intelligence Summary'),
        el('span', 'an512-pill an512-pill--info', `${d.kpis.mappedAliasesCount || 0} Active Search Aliases`)
      );
      const ul = el('ul', 'an512-summary__list');
      d.executiveTakeaways.slice(0, 3).forEach((line) => ul.appendChild(el('li', '', line)));
      sum.append(sumHead, ul);
      wrap.appendChild(sum);
    }

    // Band 2: 4-Card KPI Strip
    const b2 = el('section', 'an512-kpis');
    const clicksSub = d.kpis.hasPriorClicksBaseline
      ? `${d.kpis.clicksDeltaPct >= 0 ? '+' : ''}${d.kpis.clicksDeltaPct}% vs prior period`
      : 'New Baseline';
    const searchesSub = d.kpis.hasPriorSearchesBaseline
      ? `${d.kpis.searchesDeltaPct >= 0 ? '+' : ''}${d.kpis.searchesDeltaPct}% vs prior (${d.kpis.matchedSearches || 0} matched · ${d.kpis.zeroResultSearches || 0} zero)`
      : `New Baseline (${d.kpis.matchedSearches || 0} matched · ${d.kpis.zeroResultSearches || 0} zero)`;

    const k1 = el('div', 'an512-kpi');
    k1.append(
      el('div', 'an512-kpi__lbl', 'Total Clicks & Study Views'),
      el('div', 'an512-kpi__val', String(d.kpis.totalClicks || 0)),
      el('div', `an512-kpi__sub${d.kpis.hasPriorClicksBaseline ? '' : ' an512-kpi__sub--muted'}`, clicksSub)
    );

    const k2 = el('button', 'an512-kpi an512-kpi--clickable');
    k2.type = 'button';
    k2.title = 'Click to scroll to & highlight this row in the Leaderboard';
    k2.append(
      el('div', 'an512-kpi__lbl', 'Top Performing Page / Block ↘'),
      el('div', 'an512-kpi__val', (d.kpis.topBlock && d.kpis.topBlock.label) || '—'),
      el('div', 'an512-kpi__sub', `${(d.kpis.topBlock && d.kpis.topBlock.clicks) || 0} clicks · ${(d.kpis.topBlock && d.kpis.topBlock.blockType) || 'Highlight in table'}`)
    );
    k2.addEventListener('click', () => {
      if (!d.kpis.topBlock || !d.kpis.topBlock.id) return;
      state.highlightedBlockId = d.kpis.topBlock.id;
      state.hideZeroClicks = false;
      render();
      const targetRow = root.querySelector(`tr[data-block-id="${CSS.escape(d.kpis.topBlock.id)}"]`);
      if (targetRow && typeof targetRow.scrollIntoView === 'function') {
        targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    const k3 = el('div', 'an512-kpi');
    k3.append(
      el('div', 'an512-kpi__lbl', 'Total Search Queries'),
      el('div', 'an512-kpi__val', String(d.kpis.totalSearches || 0)),
      el('div', `an512-kpi__sub${d.kpis.hasPriorSearchesBaseline ? '' : ' an512-kpi__sub--muted'}`, searchesSub)
    );

    const k4 = el('div', `an512-kpi${(d.kpis.unmetDemandPct || 0) > 10 ? ' an512-kpi--warn' : ''}`);
    k4.append(
      el('div', 'an512-kpi__lbl', 'Unmet Demand (Genuine)'),
      el('div', 'an512-kpi__val', `${d.kpis.unmetDemandPct || 0}%`),
      el('div', 'an512-kpi__sub', `${d.kpis.genuineUnresolvedCount || 0} genuine gaps · ${d.kpis.noiseCount || 0} noise`)
    );

    b2.append(k1, k2, k3, k4);
    wrap.appendChild(b2);

    // Band 3: Interactive Traffic Velocity Chart with Crosshair & 4 Series Toggles
    const b3 = el('section', 'an512-card');
    const b3Head = el('div', 'an512-card__head');
    b3Head.appendChild(el('h2', 'an512-card__title', 'Traffic Velocity & Engagement Inspector'));

    const seriesBar = el('div', 'an512-group');
    [
      ['clicks', '● Clicks'],
      ['searches', '┅ Searches'],
      ['studyViews', '● Study Views'],
      ['cloudDownloads', '┄ Cloud Downloads']
    ].forEach(([key, lbl]) => {
      const sb = el('button', `an512-btn an512-btn--xs${state.seriesVisible[key] ? ' is-active' : ''}`, lbl);
      sb.type = 'button';
      sb.addEventListener('click', () => {
        state.seriesVisible[key] = !state.seriesVisible[key];
        render();
      });
      seriesBar.appendChild(sb);
    });
    b3Head.appendChild(seriesBar);
    b3.append(b3Head, buildChart(d.dailySeries || []));
    wrap.appendChild(b3);

    // Band 4: Top Performing Pages, Study Notes & Cloud Vault Leaderboard
    wrap.appendChild(renderLeaderboardSection(d));

    // Band 5: Closed-Loop Zero-Result Search & Student Demand Queue
    wrap.appendChild(renderDemandQueueSection(d));

    // Optional Searchable Map-to-Page Modal
    const modalBackdrop = buildAliasModal(d);
    if (modalBackdrop) wrap.appendChild(modalBackdrop);

    root.replaceChildren(wrap);
  }

  window.CSOAnalyticsInsightsV512 = {
    render(container, _headerActions, onDraftQuery, onEditBlock) {
      if (!container) return;
      container.setAttribute('data-cso-active-view', VIEW_TAG);
      state.mountEl = container;
      state.onDraftQuery = onDraftQuery || null;
      state.onEditBlock = onEditBlock || null;
      state.modalQueryObj = null;
      state.selected.clear();
      loadInsights();
    }
  };
})();

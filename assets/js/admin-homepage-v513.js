/**
 * Admin Studio — 11-Zone Live Home Page Control Center (v540 Overhaul)
 * Collapsible Zone Accordions · Drag & Drop Card Reordering · Inline Link Health
 * Click-Share Telemetry · Target URL Route Picker · Auto-Fill from URL · $0 AI Deck
 * Strict CSP: safe DOM APIs only, zero inline styles, 100% var(--cso-*) tokens.
 */
(function () {
  'use strict';

  const VIEW_TAG = 'homepage-v540';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const SECTION_FILTERS = [
    ['all', 'All 11 Zones'],
    ['breaking_ribbon', 'Breaking Ribbon'],
    ['header_nav', 'Header & Nav'],
    ['hero_command', 'Hero Command'],
    ['latest_updates', 'Latest Updates'],
    ['on_device_utilities', 'Utilities'],
    ['flagship_schemes', 'Schemes & Pills'],
    ['latest_jobs', 'Latest Jobs'],
    ['admit_keys_results', 'Admit/Keys/Results'],
    ['aspirant_desk', 'Aspirant Desk'],
    ['trust_rail', 'Trust Rail'],
    ['global_footer', 'Global Footer'],
    ['trash', 'Trash Bin']
  ];

  const ICON_PRESETS = ['📚', '💼', '🏛️', '🛠️', '🗓️', '🗺️', '🎓', '🌾', '👩', '🏥', '🖼️', '📄', '🎂', '📐', '💰', '🚨', '💬', '✅'];
  const BADGE_PRESETS = ['Live', 'New', '24 Tools', '8 Study Hubs', '30 Districts', 'Verified', 'Instant', 'Breaking'];
  const EXPIRE_PRESETS = [
    ['+6h', 6],
    ['+24h', 24],
    ['+3d', 72],
    ['+7d', 168],
    ['Clear', 0]
  ];

  function formatIstSync(isoStr) {
    try {
      const dt = new Date(isoStr);
      if (Number.isNaN(dt.getTime())) return 'Synced IST';
      const f = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(dt);
      return `Synced ${f} IST`;
    } catch {
      return 'Synced IST';
    }
  }

  function toDatetimeLocalOffset(hoursFromNow) {
    if (!hoursFromNow) return '';
    const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const state = {
    mountEl: null,
    loadSeq: 0,
    filter: 'all',
    statusFilter: 'all',
    searchQuery: '',
    collapsedZones: new Set(),
    editMode: 'item',
    selectedKey: null,
    newCardZone: 'aspirant_desk',
    checkedIds: new Set(),
    linkStatus: {},
    routePickerOpen: false,
    routePickerQuery: '',
    previewLang: 'en',
    previewTheme: 'light',
    previewViewport: 'desktop',
    dragItemId: null,
    aiBusy: '',
    aiPanel: null,
    dirty: false,
    data: null,
    error: '',
    toast: '',
    toastKind: 'ok'
  };

  function confirmLeaveIfDirty() {
    if (!state.dirty) return true;
    return window.confirm('You have unsaved changes. Discard them?');
  }

  async function loadStudio() {
    const seq = ++state.loadSeq;
    state.error = '';
    try {
      const r = await fetch('/api/admin/homepage-studio', { credentials: 'same-origin' });
      if (seq !== state.loadSeq) return;
      if (!r.ok) {
        state.error = `Homepage Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.dirty = false;
          if (!state.selectedKey && d.items && d.items.length) {
            state.editMode = 'item';
            state.selectedKey = d.items[0].id;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load homepage studio.';
        }
      }
    } catch {
      if (seq !== state.loadSeq) return;
      state.error = 'Network error contacting /api/admin/homepage-studio.';
    }
    render();
  }

  async function postStudio(payload, msg) {
    try {
      const r = await fetch('/api/admin/homepage-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res && res.ok) {
        if (payload.action === 'verify_links' && res.results) {
          state.linkStatus = res.results;
          state.toastKind = res.brokenCount > 0 ? 'warn' : 'ok';
          state.toast = `Verified ${res.checked || 0} links: ${res.okCount || 0} OK · ${res.brokenCount || 0} broken.`;
          render();
          return res;
        }
        if (payload.action === 'export_config') {
          const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `cso-homepage-config-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          state.toastKind = 'ok';
          state.toast = 'Exported 11-zone JSON backup.';
          render();
          return res;
        }
        if (payload.action === 'ai_homepage_assist') {
          if (payload.mode === 'translate_missing_odia') {
            state.toastKind = 'ok';
            state.toast = res.updatedCount > 0
              ? `✦ Translated ${res.updatedCount} cards into ଓଡ଼ିଆ via ${res.provider || '$0 AI'}.`
              : (res.message || 'All active cards already have Odia translations.');
            await loadStudio();
            return res;
          }
          state.aiPanel = res;
          state.toastKind = 'ok';
          state.toast = payload.mode === 'refresh_breaking_and_latest'
            ? `✦ Generated ${(res.suggestions || []).length} live spotlight suggestions (${res.provider || '$0 AI'}).`
            : `✦ Homepage audit completed (${(res.findings || []).length} checks · ${res.provider || '$0 AI'}).`;
          render();
          return res;
        }
        if (res.id) {
          state.editMode = 'item';
          state.selectedKey = res.id;
        }
        state.checkedIds.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = msg || 'Saved & synced live.';
        await loadStudio();
        return res;
      }
      state.toastKind = 'err';
      state.toast = `Action failed (HTTP ${r.status}${res.error ? ': ' + res.error : ''}).`;
      render();
      return null;
    } catch {
      state.toastKind = 'err';
      state.toast = 'Network error while saving to D1.';
      render();
      return null;
    }
  }

  async function runAiAssist(mode) {
    if (state.aiBusy) return;
    state.aiBusy = mode;
    render();
    try {
      await postStudio({ action: 'ai_homepage_assist', mode });
    } finally {
      state.aiBusy = '';
      render();
    }
  }

  async function reorderCardDrop(draggedId, targetZoneKey, beforeId) {
    if (!state.data || !draggedId) return;
    const allItems = state.data.items || [];
    const dragged = allItems.find((i) => i.id === draggedId);
    if (!dragged) return;
    if (draggedId === beforeId) return;

    const targetList = allItems
      .filter((i) => i.section_key === targetZoneKey && i.id !== draggedId)
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));

    let insertAt = targetList.length;
    if (beforeId) {
      const idx = targetList.findIndex((i) => i.id === beforeId);
      if (idx !== -1) insertAt = idx;
    }
    targetList.splice(insertAt, 0, { ...dragged, section_key: targetZoneKey });

    const payloadItems = targetList.map((it, idx) => ({
      id: it.id,
      section_key: targetZoneKey,
      sort_order: (idx + 1) * 10
    }));
    await postStudio({ action: 'reorder_cards', items: payloadItems }, 'Card order saved & synced live.');
  }

  async function moveCardStep(item, direction) {
    if (!state.data || !item) return;
    const zoneItems = (state.data.items || [])
      .filter((i) => i.section_key === item.section_key)
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
    const idx = zoneItems.findIndex((i) => i.id === item.id);
    if (idx === -1) return;
    const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= zoneItems.length) return;
    const swapped = [...zoneItems];
    const tmp = swapped[idx];
    swapped[idx] = swapped[nextIdx];
    swapped[nextIdx] = tmp;
    const payloadItems = swapped.map((it, pos) => ({
      id: it.id,
      section_key: item.section_key,
      sort_order: (pos + 1) * 10
    }));
    await postStudio({ action: 'reorder_cards', items: payloadItems }, `Moved card ${direction}.`);
  }

  function makeField(label, type, val, options, opts) {
    const f = el('div', `hp513-field${opts && opts.full ? ' hp513-field--full' : ''}`);
    const head = el('div', 'hp513-field__head');
    head.appendChild(el('label', '', label));
    let meter = null;
    if (opts && opts.maxChars) {
      meter = el('span', 'hp513-meter', `${String(val || '').length} / ${opts.maxChars}`);
      if (String(val || '').length > opts.maxChars) meter.classList.add('is-over');
      head.appendChild(meter);
    }
    f.appendChild(head);

    let inp;
    if (options) {
      inp = el('select', 'hp513-input');
      options.forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (v === val) o.selected = true;
        inp.appendChild(o);
      });
    } else {
      inp = el('input', 'hp513-input');
      inp.type = type || 'text';
      inp.value = val || '';
      if (opts && opts.placeholder) inp.placeholder = opts.placeholder;
    }

    const onUpdate = () => {
      state.dirty = true;
      if (meter && opts && opts.maxChars) {
        const len = inp.value.length;
        meter.textContent = `${len} / ${opts.maxChars}`;
        meter.classList.toggle('is-over', len > opts.maxChars);
      }
      if (opts && typeof opts.onChange === 'function') opts.onChange(inp.value);
    };
    inp.addEventListener('input', onUpdate);
    inp.addEventListener('change', onUpdate);
    f.appendChild(inp);
    return { f, inp, meter };
  }

  function renderAiResultsPanel(d) {
    if (!state.aiPanel) return null;
    const panel = el('section', 'hp513-ai-results');
    const head = el('div', 'hp513-toolbar');
    const title = state.aiPanel.mode === 'refresh_breaking_and_latest'
      ? `✦ Fresh Spotlight Suggestions (${state.aiPanel.provider || '$0 AI'})`
      : `✦ Homepage Health Audit (${state.aiPanel.provider || '$0 AI'})`;
    head.appendChild(el('strong', '', title));
    const closeBtn = el('button', 'hp513-btn hp513-btn--xs', '✕ Close');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => {
      state.aiPanel = null;
      render();
    });
    head.appendChild(closeBtn);
    panel.appendChild(head);

    if (state.aiPanel.aiSummary) {
      panel.appendChild(el('div', 'hp513-row__meta', state.aiPanel.aiSummary));
    }

    if (Array.isArray(state.aiPanel.suggestions)) {
      state.aiPanel.suggestions.forEach((sg) => {
        const row = el('div', 'hp513-ai-finding');
        const info = el('div', 'hp513-row__main');
        info.append(
          el('div', 'hp513-row__title', `${sg.icon || '✨'} ${sg.title_en} (${sg.section_key})`),
          el('div', 'hp513-row__meta', `${sg.subtitle_en || ''} · ${sg.target_url || '/'}`)
        );
        const applyBtn = el('button', 'hp513-btn hp513-btn--primary hp513-btn--xs', 'Apply to Zone');
        applyBtn.type = 'button';
        applyBtn.addEventListener('click', () => {
          postStudio({
            action: 'save_item',
            section_key: sg.section_key || 'aspirant_desk',
            title_en: sg.title_en,
            title_or: sg.title_or || '',
            subtitle_en: sg.subtitle_en || '',
            subtitle_or: sg.subtitle_or || '',
            badge_text: sg.badge_text || 'New',
            icon: sg.icon || '✨',
            target_url: sg.target_url || '/',
            status: 'published',
            is_enabled: 1,
            is_pinned: 0,
            sort_order: 15
          }, `Added "${sg.title_en}" to ${sg.section_key}.`);
        });
        row.append(info, applyBtn);
        panel.appendChild(row);
      });
    }

    if (Array.isArray(state.aiPanel.findings)) {
      state.aiPanel.findings.forEach((f) => {
        const row = el('div', 'hp513-ai-finding');
        const pillCls = f.severity === 'err'
          ? 'hp513-pill--err'
          : (f.severity === 'warn' ? 'hp513-pill--warn' : (f.severity === 'ok' ? 'hp513-pill--ok' : 'hp513-pill--info'));
        const left = el('div', 'hp513-group');
        left.append(el('span', `hp513-pill ${pillCls}`, (f.severity || 'info').toUpperCase()), el('span', '', f.message));
        row.appendChild(left);
        if (f.fixPayload && f.fixLabel) {
          const fixBtn = el('button', 'hp513-btn hp513-btn--primary hp513-btn--xs', f.fixLabel);
          fixBtn.type = 'button';
          fixBtn.addEventListener('click', () => postStudio(f.fixPayload, `Applied fix: ${f.fixLabel}`));
          row.appendChild(fixBtn);
        }
        panel.appendChild(row);
      });
    }
    return panel;
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    if (root.getAttribute('data-cso-active-view') !== VIEW_TAG) return;

    const wrap = el('div', 'hp513-wrap');
    const d = state.data;

    // Band 1: Top Action Bar
    const bar = el('section', 'hp513-bar');
    const barL = el('div', 'hp513-group');
    const addBtn = el('button', 'hp513-btn hp513-btn--primary', '+ Add Feature Item');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => {
      if (!confirmLeaveIfDirty()) return;
      state.editMode = 'item';
      state.selectedKey = '__new__';
      state.newCardZone = state.filter !== 'all' && state.filter !== 'trash' ? state.filter : 'aspirant_desk';
      state.dirty = false;
      render();
    });
    const prevDraft = el('a', 'hp513-btn', 'Preview Draft ↗');
    prevDraft.href = 'https://csodisha.com/?preview=draft';
    prevDraft.target = '_blank';
    prevDraft.rel = 'noopener noreferrer';
    const liveBtn = el('a', 'hp513-btn', 'View Live ↗');
    liveBtn.href = 'https://csodisha.com/';
    liveBtn.target = '_blank';
    liveBtn.rel = 'noopener noreferrer';
    const verifyBtn = el('button', 'hp513-btn', '✓ Verify All Links');
    verifyBtn.type = 'button';
    verifyBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const autoFixAllBtn = el('button', 'hp513-btn hp513-btn--ok', state.aiBusy === 'fix_all' ? '✦ Auto-Fixing All…' : '✦ 1-Click Auto-Fix All Cards');
    autoFixAllBtn.type = 'button';
    autoFixAllBtn.disabled = Boolean(state.aiBusy);
    autoFixAllBtn.addEventListener('click', async () => {
      if (state.aiBusy) return;
      state.aiBusy = 'fix_all';
      render();
      try {
        await postStudio({ action: 'ai_homepage_assist', mode: 'translate_missing_odia' });
        await postStudio({ action: 'ai_homepage_assist', mode: 'audit_homepage' });
      } finally {
        state.aiBusy = '';
        render();
      }
    });
    const exportBtn = el('button', 'hp513-btn', 'Export JSON');
    exportBtn.type = 'button';
    exportBtn.addEventListener('click', () => postStudio({ action: 'export_config' }));

    const fileIn = el('input', 'hp513-file-hidden');
    fileIn.type = 'file';
    fileIn.accept = 'application/json';
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (parsed && Array.isArray(parsed.sections)) {
          await postStudio({ action: 'import_config', sections: parsed.sections, items: parsed.items || [] }, 'Imported JSON config live.');
        }
      } catch {
        state.toastKind = 'err';
        state.toast = 'Invalid JSON backup file.';
        render();
      }
    });
    const importBtn = el('button', 'hp513-btn', 'Import JSON');
    importBtn.type = 'button';
    importBtn.addEventListener('click', () => fileIn.click());
    barL.append(addBtn, autoFixAllBtn, prevDraft, liveBtn, verifyBtn, exportBtn, importBtn, fileIn);

    const barR = el('div', 'hp513-group');
    if (state.dirty) barR.appendChild(el('span', 'hp513-pill hp513-pill--warn', 'Unsaved · Ctrl+S'));
    if (d && d.syncedAt) barR.appendChild(el('span', 'hp513-pill hp513-pill--ok', formatIstSync(d.syncedAt)));
    if (d && d.d1LatencyMs) barR.appendChild(el('span', 'hp513-pill', `${d.d1Batched ? 'D1 Batched' : 'D1 Live'} · ${d.d1LatencyMs}ms`));
    const refBtn = el('button', 'hp513-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadStudio);
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    // Band 1b: $0 AI Co-Pilot Deck
    const aiDeck = el('section', 'hp513-ai-deck');
    aiDeck.appendChild(el('span', 'hp513-ai-deck__lbl', '✦ $0 AI Homepage Co-Pilot'));
    const aiBtns = el('div', 'hp513-group');
    [
      ['translate_missing_odia', '✦ Batch Translate Missing ଓଡ଼ିଆ'],
      ['refresh_breaking_and_latest', '✦ Sync Latest Jobs & Study Spotlight'],
      ['audit_homepage', '✦ Audit Homepage']
    ].forEach(([mode, lbl]) => {
      const b = el('button', 'hp513-btn hp513-btn--ai hp513-btn--xs', state.aiBusy === mode ? 'Running $0 AI...' : lbl);
      b.type = 'button';
      b.disabled = Boolean(state.aiBusy);
      b.addEventListener('click', () => runAiAssist(mode));
      aiBtns.appendChild(b);
    });
    aiDeck.appendChild(aiBtns);
    wrap.appendChild(aiDeck);

    if (state.toast) {
      const cls = state.toastKind === 'err' ? 'hp513-pill--err' : (state.toastKind === 'warn' ? 'hp513-pill--warn' : 'hp513-pill--ok');
      wrap.appendChild(el('div', `hp513-pill ${cls}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'hp513-empty', state.error || 'Loading 11-Zone Home Page Studio...');
      if (state.error) {
        const retry = el('button', 'hp513-btn hp513-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    const aiResultsNode = renderAiResultsPanel(d);
    if (aiResultsNode) wrap.appendChild(aiResultsNode);

    // Band 2: 4 Real KPI Cards (Fixed Trash Bin & Missing ଓଡ଼ିଆ Semantics!)
    const kpis = el('section', 'hp513-kpis');
    const missingOdia = Number(d.kpis.missingOdiaActiveCount ?? d.kpis.missingOdia ?? 0);
    const draftsSched = Number(d.kpis.draftsAndScheduledCount ?? d.kpis.draftsOrScheduled ?? 0);
    const trashCount = Number(d.kpis.trashCount || 0);
    [
      ['Live Zones', `${d.kpis.activeSections} / ${d.kpis.totalSections}`, 'All 11 homepage zones', 'muted', () => { state.filter = 'all'; state.statusFilter = 'all'; render(); }],
      ['Live Cards & Pills', String(d.kpis.liveCards), missingOdia > 0 ? `${missingOdia} missing ଓଡ଼ିଆ` : '100% bilingual EN+ଓଡ଼ିଆ', missingOdia > 0 ? 'warn' : 'ok', () => { state.filter = 'all'; state.statusFilter = missingOdia > 0 ? 'missing_odia' : 'published'; render(); }],
      ['Drafts & Scheduled', String(draftsSched), 'Drafts & auto-expiring cards', 'muted', () => { state.filter = 'all'; state.statusFilter = 'draft'; render(); }],
      ['Trash Bin', String(trashCount), `${trashCount} recoverable items`, 'muted', () => { state.filter = 'trash'; render(); }]
    ].forEach(([lbl, val, sub, subKind, onClick]) => {
      const k = el('button', 'hp513-kpi');
      k.type = 'button';
      const subCls = subKind === 'warn' ? 'hp513-kpi__sub hp513-kpi__sub--warn' : (subKind === 'muted' ? 'hp513-kpi__sub hp513-kpi__sub--muted' : 'hp513-kpi__sub');
      k.append(el('div', 'hp513-kpi__lbl', lbl), el('div', 'hp513-kpi__val', val), el('div', subCls, sub));
      k.addEventListener('click', onClick);
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // Band 3: 11-Zone Filter Pills
    const pills = el('div', 'hp513-tabs');
    SECTION_FILTERS.forEach(([key, lbl]) => {
      const badge = key === 'trash' && trashCount > 0 ? ` (${trashCount})` : '';
      const b = el('button', `hp513-btn hp513-btn--xs${state.filter === key ? ' is-active' : ''}`, `${lbl}${badge}`);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.filter = key;
        render();
      });
      pills.appendChild(b);
    });
    wrap.appendChild(pills);

    // Band 4: Split-Screen Master-Detail
    const split = el('div', 'hp513-split');
    const left = el('div', 'hp513-pane');

    if (state.filter === 'trash') {
      const tHead = el('div', 'hp513-toolbar');
      tHead.appendChild(el('strong', '', `Trash Bin (${d.trashedItems.length} recoverable items)`));
      if (d.trashedItems.length > 0) {
        const emptyBtn = el('button', 'hp513-btn hp513-btn--danger hp513-btn--xs', 'Empty Trash');
        emptyBtn.type = 'button';
        emptyBtn.addEventListener('click', () => {
          if (window.confirm(`Permanently empty all ${d.trashedItems.length} items from Trash Bin?`)) {
            postStudio({ action: 'empty_trash' }, 'Trash Bin emptied.');
          }
        });
        tHead.appendChild(emptyBtn);
      }
      left.appendChild(tHead);

      const list = el('div', 'hp513-list');
      if (!d.trashedItems.length) {
        list.appendChild(el('div', 'hp513-empty', 'Trash Bin is empty. Zero deleted items waiting.'));
      } else {
        d.trashedItems.forEach((it) => {
          const row = el('div', 'hp513-row');
          const m = el('div', 'hp513-row__main');
          m.append(
            el('div', 'hp513-row__title', `${it.icon ? it.icon + ' ' : ''}${it.title_en}`),
            el('div', 'hp513-row__meta', `Zone: ${it.section_key} · ${it.target_url || '/'}`)
          );
          const acts = el('div', 'hp513-group');
          const resBtn = el('button', 'hp513-btn hp513-btn--primary hp513-btn--xs', 'Restore');
          resBtn.type = 'button';
          resBtn.addEventListener('click', () => postStudio({ action: 'restore_item', id: it.id }, `Restored "${it.title_en}".`));
          const delBtn = el('button', 'hp513-btn hp513-btn--danger hp513-btn--xs', 'Delete Permanently');
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => {
            if (window.confirm(`Permanently delete "${it.title_en}"?`)) {
              postStudio({ action: 'delete_permanent', id: it.id }, 'Permanently deleted.');
            }
          });
          acts.append(resBtn, delBtn);
          row.append(m, acts);
          list.appendChild(row);
        });
      }
      left.appendChild(list);
    } else {
      // Quick Search + Status Filter Chips + Collapse/Expand All
      const toolbar = el('div', 'hp513-toolbar');
      const searchIn = el('input', 'hp513-input hp513-search');
      searchIn.type = 'search';
      searchIn.placeholder = 'Search cards, zones, URLs...';
      searchIn.value = state.searchQuery;

      const allCollapsed = d.sections.length > 0 && d.sections.every((s) => state.collapsedZones.has(s.section_key));
      const colBtn = el('button', 'hp513-btn hp513-btn--xs', allCollapsed ? '▸ Expand All' : '▾ Collapse All');
      colBtn.type = 'button';
      colBtn.addEventListener('click', () => {
        if (allCollapsed) state.collapsedZones.clear();
        else d.sections.forEach((s) => state.collapsedZones.add(s.section_key));
        render();
      });
      toolbar.append(searchIn, colBtn);
      left.appendChild(toolbar);

      const stRow = el('div', 'hp513-group');
      [
        ['all', 'All'],
        ['published', 'Published'],
        ['draft', 'Draft'],
        ['missing_odia', 'Missing ଓଡ଼ିଆ'],
        ['zero_click', 'Zero-Click']
      ].forEach(([val, lbl]) => {
        const b = el('button', `hp513-btn hp513-btn--xs${state.statusFilter === val ? ' is-active' : ''}`, lbl);
        b.type = 'button';
        b.addEventListener('click', () => {
          state.statusFilter = val;
          render();
        });
        stRow.appendChild(b);
      });
      left.appendChild(stRow);

      if (state.checkedIds.size > 0) {
        const bulk = el('div', 'hp513-group');
        const ids = Array.from(state.checkedIds);
        [['publish', 'Publish'], ['draft', 'Draft'], ['enable', 'Enable'], ['disable', 'Disable'], ['trash', 'Trash']].forEach(([op, lbl]) => {
          const b = el('button', `hp513-btn hp513-btn--xs${op === 'trash' ? ' hp513-btn--danger' : ''}`, `${lbl} (${ids.length})`);
          b.type = 'button';
          b.addEventListener('click', () => postStudio({ action: 'bulk_action', ids, op }, `Bulk ${op} applied.`));
          bulk.appendChild(b);
        });
        left.appendChild(bulk);
      }

      const listHost = el('div', 'hp513-list');

      const drawZoneAccordions = () => {
        const term = state.searchQuery.trim().toLowerCase();
        const visibleSections = d.sections.filter((s) => state.filter === 'all' || s.section_key === state.filter);
        const frag = document.createDocumentFragment();

        visibleSections.forEach((sec) => {
          const rawSecItems = d.items
            .filter((it) => it.section_key === sec.section_key)
            .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));

          const filteredItems = rawSecItems.filter((it) => {
            if (state.statusFilter === 'published' && it.status !== 'published') return false;
            if (state.statusFilter === 'draft' && it.status !== 'draft') return false;
            if (state.statusFilter === 'missing_odia' && !it.missingOdia) return false;
            if (state.statusFilter === 'zero_click' && Number(it.clicks || 0) > 0) return false;
            if (term) {
              const hay = `${sec.title_en} ${it.title_en} ${it.title_or || ''} ${it.subtitle_en || ''} ${it.target_url || ''}`.toLowerCase();
              if (!hay.includes(term)) return false;
            }
            return true;
          });

          if ((term || state.statusFilter !== 'all') && !filteredItems.length && !sec.title_en.toLowerCase().includes(term)) {
            return;
          }

          const isCollapsed = state.collapsedZones.has(sec.section_key) && !term;
          const zoneBox = el('div', `hp513-zone${isCollapsed ? ' is-collapsed' : ''}`);
          zoneBox.setAttribute('data-zone-key', sec.section_key);

          // Allow dropping dragged card directly onto any zone header/container
          zoneBox.addEventListener('dragover', (e) => {
            e.preventDefault();
            zoneBox.classList.add('is-drop-target');
          });
          zoneBox.addEventListener('dragleave', () => zoneBox.classList.remove('is-drop-target'));
          zoneBox.addEventListener('drop', (e) => {
            e.preventDefault();
            zoneBox.classList.remove('is-drop-target');
            if (state.dragItemId) {
              const id = state.dragItemId;
              state.dragItemId = null;
              reorderCardDrop(id, sec.section_key, null);
            }
          });

          const zHead = el('div', 'hp513-zone__head');
          const zToggle = el('button', 'hp513-zone__toggle', `${isCollapsed ? '▸' : '▾'} ${sec.title_en}`);
          zToggle.type = 'button';
          zToggle.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
          zToggle.addEventListener('click', () => {
            if (state.collapsedZones.has(sec.section_key)) state.collapsedZones.delete(sec.section_key);
            else state.collapsedZones.add(sec.section_key);
            drawZoneAccordions();
          });

          const zRight = el('div', 'hp513-group');
          const overCap = Number(sec.activeCount || 0) > Number(sec.maxItems || sec.max_items || 6);
          zRight.appendChild(
            el(
              'span',
              `hp513-pill ${overCap ? 'hp513-pill--warn' : 'hp513-pill--ok'}`,
              `${sec.activeCount ?? 0} / ${sec.maxItems ?? sec.max_items ?? 6} live`
            )
          );

          const quickAdd = el('button', 'hp513-btn hp513-btn--primary hp513-btn--xs', '+');
          quickAdd.type = 'button';
          quickAdd.title = `Add new card to ${sec.title_en}`;
          quickAdd.setAttribute('aria-label', `Add card to ${sec.title_en}`);
          quickAdd.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirmLeaveIfDirty()) return;
            state.collapsedZones.delete(sec.section_key);
            state.editMode = 'item';
            state.selectedKey = '__new__';
            state.newCardZone = sec.section_key;
            state.dirty = false;
            render();
          });

          const tog = el('button', `hp513-btn hp513-btn--xs${Number(sec.is_enabled) === 1 ? ' hp513-btn--ok' : ''}`, Number(sec.is_enabled) === 1 ? 'ON' : 'OFF');
          tog.type = 'button';
          tog.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'toggle_section', section_key: sec.section_key }, 'Zone visibility toggled.'); });

          const edZone = el('button', 'hp513-btn hp513-btn--xs', 'Config');
          edZone.type = 'button';
          edZone.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirmLeaveIfDirty()) return;
            state.editMode = 'section';
            state.selectedKey = sec.section_key;
            state.dirty = false;
            render();
          });

          zRight.append(quickAdd, tog, edZone);
          zHead.append(zToggle, zRight);
          zoneBox.appendChild(zHead);

          const zBody = el('div', 'hp513-zone__body');
          if (!filteredItems.length) {
            zBody.appendChild(el('div', 'hp513-row__meta', 'No cards in this zone yet — click "+" above to add one or drag a card here.'));
          } else {
            filteredItems.forEach((it) => {
              const iRow = el('div', `hp513-row${state.editMode === 'item' && state.selectedKey === it.id ? ' is-selected' : ''}`);
              iRow.draggable = true;
              iRow.setAttribute('data-card-id', it.id);

              iRow.addEventListener('dragstart', (e) => {
                state.dragItemId = it.id;
                iRow.classList.add('is-dragging');
                if (e.dataTransfer) {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', it.id);
                }
              });
              iRow.addEventListener('dragend', () => {
                iRow.classList.remove('is-dragging');
                state.dragItemId = null;
              });
              iRow.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.stopPropagation();
                iRow.classList.add('is-drag-over');
              });
              iRow.addEventListener('dragleave', () => iRow.classList.remove('is-drag-over'));
              iRow.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                iRow.classList.remove('is-drag-over');
                const dragged = state.dragItemId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
                state.dragItemId = null;
                if (dragged && dragged !== it.id) {
                  reorderCardDrop(dragged, sec.section_key, it.id);
                }
              });

              const handle = el('span', 'hp513-drag-handle', '⋮⋮');
              handle.title = 'Drag to reorder card';

              const chk = document.createElement('input');
              chk.type = 'checkbox';
              chk.setAttribute('aria-label', `Select ${it.title_en}`);
              chk.checked = state.checkedIds.has(it.id);
              chk.addEventListener('click', (e) => e.stopPropagation());
              chk.addEventListener('change', () => {
                if (chk.checked) state.checkedIds.add(it.id);
                else state.checkedIds.delete(it.id);
                render();
              });

              const iMain = el('div', 'hp513-row__main');
              iMain.appendChild(el('div', 'hp513-row__title', `${it.is_pinned ? '📌 ' : ''}${it.icon ? it.icon + ' ' : ''}${it.title_en}`));
              const meta = el('div', 'hp513-row__meta');
              meta.append(
                el('span', `hp513-pill ${it.status === 'published' ? 'hp513-pill--ok' : 'hp513-pill--warn'}`, it.status),
                el('span', `hp513-pill ${it.missingOdia ? 'hp513-pill--warn' : 'hp513-pill--info'}`, it.missingOdia ? 'Missing ଓଡ଼ିଆ' : 'EN+ଓଡ଼ିଆ'),
                el('span', 'hp513-pill', `${it.clicks || 0} clicks${it.clickSharePct ? ' · ' + it.clickSharePct + '%' : ''}`)
              );

              const linkProbe = state.linkStatus[it.id];
              if (linkProbe) {
                const isObj = typeof linkProbe === 'object';
                const ok = isObj ? Boolean(linkProbe.ok) : (linkProbe >= 200 && linkProbe < 400);
                const status = isObj ? linkProbe.status : linkProbe;
                const ms = isObj && linkProbe.latencyMs ? ` · ${linkProbe.latencyMs}ms` : '';
                meta.appendChild(
                  el(
                    'span',
                    `hp513-pill ${ok ? 'hp513-pill--ok' : 'hp513-pill--err'}`,
                    ok ? `✓ ${status}${ms}` : `✕ Broken (${status || 'ERR'})`
                  )
                );
              }
              iMain.appendChild(meta);

              const iActs = el('div', 'hp513-group');
              const upBtn = el('button', 'hp513-btn hp513-btn--xs', '↑');
              upBtn.type = 'button';
              upBtn.title = 'Move card up';
              upBtn.addEventListener('click', (e) => { e.stopPropagation(); moveCardStep(it, 'up'); });

              const dnBtn = el('button', 'hp513-btn hp513-btn--xs', '↓');
              dnBtn.type = 'button';
              dnBtn.title = 'Move card down';
              dnBtn.addEventListener('click', (e) => { e.stopPropagation(); moveCardStep(it, 'down'); });

              const dupBtn = el('button', 'hp513-btn hp513-btn--xs', 'Duplicate');
              dupBtn.type = 'button';
              dupBtn.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'duplicate_item', id: it.id }, `Duplicated "${it.title_en}" as draft.`); });

              const onOff = el('button', `hp513-btn hp513-btn--xs${Number(it.is_enabled) === 1 ? ' hp513-btn--primary' : ''}`, Number(it.is_enabled) === 1 ? 'ON' : 'OFF');
              onOff.type = 'button';
              onOff.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'toggle_item', id: it.id }, 'Card toggled.'); });

              const del = el('button', 'hp513-btn hp513-btn--danger hp513-btn--xs', 'Trash');
              del.type = 'button';
              del.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'trash_item', id: it.id }, 'Moved to Trash Bin.'); });

              iActs.append(upBtn, dnBtn, dupBtn, onOff, del);

              iRow.addEventListener('click', () => {
                if (!confirmLeaveIfDirty()) return;
                state.editMode = 'item';
                state.selectedKey = it.id;
                state.dirty = false;
                render();
              });
              iRow.append(handle, chk, iMain, iActs);
              zBody.appendChild(iRow);
            });
          }

          zoneBox.appendChild(zBody);
          frag.appendChild(zoneBox);
        });

        if (!frag.childNodes.length) {
          frag.appendChild(el('div', 'hp513-empty', 'No zones or cards match this search/status filter.'));
        }
        listHost.replaceChildren(frag);
      };

      searchIn.addEventListener('input', () => {
        state.searchQuery = searchIn.value;
        drawZoneAccordions();
      });

      drawZoneAccordions();
      left.appendChild(listHost);
    }
    split.appendChild(left);

    // Right Pane: Sticky Live Card Inspector + Surrounding Zone Mini-Preview + Revisions
    const right = el('div', 'hp513-pane hp513-pane--sticky');
    const pHead = el('div', 'hp513-inspector-head');
    pHead.appendChild(el('strong', '', state.editMode === 'section' ? 'Zone Feature Editor' : 'Live Card Inspector'));
    const pCtrls = el('div', 'hp513-group');

    const pView = el('button', `hp513-btn hp513-btn--xs${state.previewViewport === 'mobile' ? ' is-active' : ''}`, state.previewViewport === 'mobile' ? '📱 Mobile (390px)' : '🖥 Desktop');
    pView.type = 'button';
    pView.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });

    const pLang = el('button', `hp513-btn hp513-btn--xs${state.previewLang === 'or' ? ' is-active' : ''}`, state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });

    const pTheme = el('button', `hp513-btn hp513-btn--xs${state.previewTheme === 'dark' ? ' is-active' : ''}`, state.previewTheme === 'dark' ? '🌙 Dark Mode' : '☀️ Light');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });

    pCtrls.append(pView, pLang, pTheme);
    pHead.appendChild(pCtrls);
    right.appendChild(pHead);

    let activeForm = null;

    if (state.editMode === 'section') {
      const sec = d.sections.find((s) => s.section_key === state.selectedKey) || d.sections[0];
      if (sec) {
        const form = el('form', 'hp513-form');
        form.setAttribute('data-cso-native-actions', '1');
        activeForm = form;
        const fEn = makeField('Zone Title (EN)', 'text', sec.title_en);
        const fOr = makeField('Zone Title (ଓଡ଼ିଆ)', 'text', sec.title_or);
        const fMax = makeField('Max Items', 'number', String(sec.max_items || 6));
        const fSort = makeField('Sort Order', 'number', String(sec.sort_order || 0));
        const fEnb = makeField('Live Visibility', 'select', String(sec.is_enabled), [['1', 'Enabled (Live)'], ['0', 'Hidden (OFF)']]);
        const fCfg = makeField('Zone Feature Config (JSON)', 'text', sec.config_json || '{}', null, { full: true });
        form.append(fEn.f, fOr.f, fMax.f, fSort.f, fEnb.f, fCfg.f);

        const acts = el('div', 'hp513-group hp513-field--full');
        const save = el('button', 'hp513-btn hp513-btn--primary', 'Save & Sync Zone');
        save.type = 'submit';
        const resetBtn = el('button', 'hp513-btn hp513-btn--danger', 'Reset Zone to Defaults');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', () => {
          if (window.confirm(`Reset "${sec.title_en}" to clean defaults?`)) {
            postStudio({ action: 'reset_zone', section_key: sec.section_key }, 'Zone reset to defaults.');
          }
        });
        acts.append(save, resetBtn);
        form.appendChild(acts);

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          postStudio({
            action: 'save_section',
            section_key: sec.section_key,
            title_en: fEn.inp.value.trim(),
            title_or: fOr.inp.value.trim(),
            max_items: Number(fMax.inp.value || 6),
            sort_order: Number(fSort.inp.value || 0),
            is_enabled: Number(fEnb.inp.value),
            config_json: fCfg.inp.value
          }, 'Zone updated live.');
        });
        right.appendChild(form);
      }
    } else {
      const isNew = state.selectedKey === '__new__';
      const active = (!isNew && d.items.find((i) => i.id === state.selectedKey)) || {
        id: '',
        section_key: state.newCardZone || 'aspirant_desk',
        title_en: '',
        title_or: '',
        subtitle_en: '',
        subtitle_or: '',
        badge_text: 'New',
        icon: '📚',
        target_url: '/study-library/',
        status: 'published',
        is_enabled: 1,
        is_pinned: 0,
        expire_at: '',
        sort_order: 50
      };

      // Mini-Preview inside Surrounding Zone Grid Context
      const activeZone = d.sections.find((s) => s.section_key === active.section_key);
      const pBox = el('div', `hp513-preview-box${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
      pBox.appendChild(el('div', 'hp513-preview-zone-lbl', `Zone Context: ${activeZone ? activeZone.title_en : active.section_key} (${state.previewViewport === 'mobile' ? '390px Mobile' : 'Desktop'} · ${state.previewTheme === 'dark' ? 'Dark' : 'Light'})`));

      const pGrid = el('div', 'hp513-preview-grid');
      const pActiveCard = el('div', 'hp513-preview-card is-active-preview');
      const pTitleNode = el('div', 'hp513-row__title', '');
      const pSubNode = el('div', 'hp513-row__meta', '');
      const pBadgeNode = el('span', 'hp513-pill hp513-pill--ok', '');
      pActiveCard.append(pTitleNode, pSubNode, pBadgeNode);
      pGrid.appendChild(pActiveCard);

      const siblings = d.items.filter((i) => i.section_key === active.section_key && i.id !== active.id).slice(0, 3);
      siblings.forEach((sib) => {
        const sCard = el('div', 'hp513-preview-card is-sibling');
        sCard.append(
          el('div', 'hp513-row__title', `${sib.icon ? sib.icon + ' ' : ''}${(state.previewLang === 'or' && sib.title_or) ? sib.title_or : sib.title_en}`),
          el('div', 'hp513-row__meta', (state.previewLang === 'or' && sib.subtitle_or) ? sib.subtitle_or : (sib.subtitle_en || sib.target_url || '/'))
        );
        pGrid.appendChild(sCard);
      });
      pBox.appendChild(pGrid);
      right.appendChild(pBox);

      const form = el('form', 'hp513-form');
      form.setAttribute('data-cso-native-actions', '1');
      activeForm = form;

      const secOpts = d.sections.map((s) => [s.section_key, s.title_en]);
      let syncPreview = () => {};

      const fSec = makeField('Zone', 'select', active.section_key, secOpts);
      const fSt = makeField('Status', 'select', active.status, [['published', 'Published'], ['draft', 'Draft']]);
      const fEn = makeField('Title (EN)', 'text', active.title_en, null, { maxChars: 28, onChange: () => syncPreview() });
      const fOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, { onChange: () => syncPreview() });
      const fSubEn = makeField('Subtitle (EN)', 'text', active.subtitle_en, null, { maxChars: 52, onChange: () => syncPreview() });
      const fSubOr = makeField('Subtitle (ଓଡ଼ିଆ)', 'text', active.subtitle_or, null, { onChange: () => syncPreview() });
      const fBadge = makeField('Badge / Stat', 'text', active.badge_text, null, { onChange: () => syncPreview() });
      const fIcon = makeField('Icon / Emoji', 'text', active.icon, null, { onChange: () => syncPreview() });
      const fUrl = makeField('Target URL', 'text', active.target_url, null, { full: true, placeholder: '/study-library/ or https://...', onChange: () => syncPreview() });
      const fExp = makeField('Auto-Expire At', 'datetime-local', active.expire_at);
      const fSort = makeField('Sort Order', 'number', String(active.sort_order || 50));

      syncPreview = () => {
        const ico = fIcon.inp.value.trim();
        const t = (state.previewLang === 'or' && fOr.inp.value.trim()) ? fOr.inp.value.trim() : (fEn.inp.value.trim() || 'New Feature Card');
        const s = (state.previewLang === 'or' && fSubOr.inp.value.trim()) ? fSubOr.inp.value.trim() : (fSubEn.inp.value.trim() || fUrl.inp.value.trim() || '/');
        const b = fBadge.inp.value.trim();
        pTitleNode.textContent = `${ico ? ico + ' ' : ''}${t}`;
        pSubNode.textContent = s;
        pBadgeNode.textContent = b || 'Live';
      };
      syncPreview();

      // Badge Preset Chips under Badge field
      const badgeChips = el('div', 'hp513-chip-row');
      BADGE_PRESETS.forEach((bp) => {
        const c = el('button', 'hp513-chip', bp);
        c.type = 'button';
        c.addEventListener('click', () => {
          fBadge.inp.value = bp;
          state.dirty = true;
          syncPreview();
        });
        badgeChips.appendChild(c);
      });
      fBadge.f.appendChild(badgeChips);

      // Curated Icon/Emoji Grid under Icon field
      const emojiGrid = el('div', 'hp513-emoji-grid');
      ICON_PRESETS.forEach((em) => {
        const eb = el('button', `hp513-emoji-btn${active.icon === em ? ' is-active' : ''}`, em);
        eb.type = 'button';
        eb.addEventListener('click', () => {
          fIcon.inp.value = em;
          state.dirty = true;
          emojiGrid.querySelectorAll('.hp513-emoji-btn').forEach((n) => n.classList.toggle('is-active', n === eb));
          syncPreview();
        });
        emojiGrid.appendChild(eb);
      });
      fIcon.f.appendChild(emojiGrid);

      // Route Picker & Auto-Fill from URL under Target URL field
      const urlTools = el('div', 'hp513-chip-row');
      const pickerToggle = el('button', 'hp513-btn hp513-btn--xs', state.routePickerOpen ? '▾ Hide Route Picker' : '🔎 Pick Internal Route');
      pickerToggle.type = 'button';
      const autoFillBtn = el('button', 'hp513-btn hp513-btn--ai hp513-btn--xs', '✦ Auto-Fill from URL');
      autoFillBtn.type = 'button';
      const routes = Array.isArray(d.routeSuggestions) ? d.routeSuggestions : [];

      const applyRouteSuggestion = (rt) => {
        if (!rt) return;
        fUrl.inp.value = rt.url;
        if (rt.title) fEn.inp.value = rt.title.slice(0, 48);
        if (rt.title_or) fOr.inp.value = rt.title_or;
        if (rt.subtitle) fSubEn.inp.value = rt.subtitle.slice(0, 70);
        if (rt.badge) fBadge.inp.value = rt.badge;
        if (rt.icon) fIcon.inp.value = rt.icon;
        fEn.inp.dispatchEvent(new Event('input'));
        fSubEn.inp.dispatchEvent(new Event('input'));
        syncPreview();
      };

      autoFillBtn.addEventListener('click', () => {
        const curUrl = fUrl.inp.value.trim().toLowerCase().replace(/\/+$/, '');
        const match = routes.find((r) => r.url.toLowerCase().replace(/\/+$/, '') === curUrl)
          || routes.find((r) => curUrl && r.url.toLowerCase().includes(curUrl));
        if (match) {
          applyRouteSuggestion(match);
          state.toastKind = 'ok';
          state.toast = `Auto-filled card metadata from ${match.url}.`;
        } else {
          const slugTitle = curUrl.split('/').filter(Boolean).pop() || 'Portal Resource';
          const pretty = slugTitle.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          if (!fEn.inp.value.trim()) fEn.inp.value = pretty.slice(0, 28);
          if (!fSubEn.inp.value.trim()) fSubEn.inp.value = `Explore ${pretty} on CSOdisha`;
          fEn.inp.dispatchEvent(new Event('input'));
          fSubEn.inp.dispatchEvent(new Event('input'));
          syncPreview();
        }
      });

      const oneClickCardBtn = el('button', 'hp513-btn hp513-btn--primary hp513-btn--xs', '✦ 1-Click Auto-Fill Card');
      oneClickCardBtn.type = 'button';
      oneClickCardBtn.addEventListener('click', async () => {
        if (window.CSOAiCopilotV533 && typeof window.CSOAiCopilotV533.oneClickAutoFill === 'function') {
          await window.CSOAiCopilotV533.oneClickAutoFill(form, {
            hub: 'homepage',
            sourceUrl: fUrl.inp.value.trim(),
            sourceText: `${fEn.inp.value.trim()} ${fSubEn.inp.value.trim()} ${fUrl.inp.value.trim()}`.trim(),
            triggerBtn: oneClickCardBtn
          });
          syncPreview();
        }
      });

      urlTools.append(pickerToggle, autoFillBtn, oneClickCardBtn);
      fUrl.f.appendChild(urlTools);

      const pickerBox = el('div', 'hp513-route-picker');
      pickerBox.hidden = !state.routePickerOpen;
      const pickerSearch = el('input', 'hp513-input');
      pickerSearch.type = 'search';
      pickerSearch.placeholder = 'Filter /study-library/, /jobs/, /exam-updates/, /schemes/, /utilities/, /go/cloud/...';
      pickerSearch.value = state.routePickerQuery;
      const pickerList = el('div', 'hp513-route-list');

      const drawRoutes = () => {
        const q = pickerSearch.value.trim().toLowerCase();
        const filtered = routes.filter((rt) => !q || `${rt.title} ${rt.url} ${rt.hub}`.toLowerCase().includes(q)).slice(0, 30);
        const frag = document.createDocumentFragment();
        filtered.forEach((rt) => {
          const btn = el('button', 'hp513-route-opt');
          btn.type = 'button';
          btn.append(
            el('span', '', `${rt.icon || '🔗'} ${rt.title} (${rt.hub})`),
            el('span', 'hp513-route-opt__url', rt.url)
          );
          btn.addEventListener('click', () => {
            applyRouteSuggestion(rt);
            state.routePickerOpen = false;
            pickerBox.hidden = true;
            pickerToggle.textContent = '🔎 Pick Internal Route';
          });
          frag.appendChild(btn);
        });
        if (!filtered.length) frag.appendChild(el('div', 'hp513-row__meta', 'No matching route found.'));
        pickerList.replaceChildren(frag);
      };
      pickerSearch.addEventListener('input', () => {
        state.routePickerQuery = pickerSearch.value;
        drawRoutes();
      });
      pickerToggle.addEventListener('click', () => {
        state.routePickerOpen = !state.routePickerOpen;
        pickerBox.hidden = !state.routePickerOpen;
        pickerToggle.textContent = state.routePickerOpen ? '▾ Hide Route Picker' : '🔎 Pick Internal Route';
        if (state.routePickerOpen) drawRoutes();
      });
      if (state.routePickerOpen) drawRoutes();
      pickerBox.append(pickerSearch, pickerList);
      fUrl.f.appendChild(pickerBox);

      // Auto-Expire Preset Chips under Auto-Expire field
      const expChips = el('div', 'hp513-chip-row');
      EXPIRE_PRESETS.forEach(([lbl, hrs]) => {
        const c = el('button', 'hp513-chip', lbl);
        c.type = 'button';
        c.addEventListener('click', () => {
          fExp.inp.value = toDatetimeLocalOffset(hrs);
          state.dirty = true;
        });
        expChips.appendChild(c);
      });
      fExp.f.appendChild(expChips);

      form.append(fSec.f, fSt.f, fEn.f, fOr.f, fSubEn.f, fSubOr.f, fBadge.f, fIcon.f, fUrl.f, fExp.f, fSort.f);

      const buildItem = (overrideStatus) => ({
        action: 'save_item',
        id: active.id || undefined,
        section_key: fSec.inp.value,
        status: overrideStatus || fSt.inp.value,
        is_enabled: 1,
        is_pinned: active.is_pinned || 0,
        title_en: fEn.inp.value.trim(),
        title_or: fOr.inp.value.trim(),
        subtitle_en: fSubEn.inp.value.trim(),
        subtitle_or: fSubOr.inp.value.trim(),
        badge_text: fBadge.inp.value.trim(),
        icon: fIcon.inp.value.trim(),
        target_url: fUrl.inp.value.trim() || '/',
        expire_at: fExp.inp.value,
        sort_order: Number(fSort.inp.value || 50)
      });

      const acts = el('div', 'hp513-group hp513-field--full');
      const saveLive = el('button', 'hp513-btn hp513-btn--primary', 'Save & Sync Live');
      saveLive.type = 'submit';
      const saveDraft = el('button', 'hp513-btn', 'Save as Draft');
      saveDraft.type = 'button';
      saveDraft.addEventListener('click', () => postStudio(buildItem('draft'), 'Saved as draft.'));
      acts.append(saveLive, saveDraft);
      if (active.id) {
        const trashBtn = el('button', 'hp513-btn hp513-btn--danger', 'Trash');
        trashBtn.type = 'button';
        trashBtn.addEventListener('click', () => postStudio({ action: 'trash_item', id: active.id }, 'Moved to Trash.'));
        acts.appendChild(trashBtn);
      }
      const viewLive = el('a', 'hp513-btn', 'Open Target ↗');
      viewLive.href = active.target_url || 'https://csodisha.com/';
      viewLive.target = '_blank';
      viewLive.rel = 'noopener noreferrer';
      acts.appendChild(viewLive);
      form.appendChild(acts);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        postStudio(buildItem('published'), 'Saved & synced live.');
      });
      right.appendChild(form);
    }

    if (activeForm) root._hp516Form = activeForm;

    // Revision History (Last 5)
    const entityRevs = (d.revisions || []).filter((r) => r.entity_id === state.selectedKey).slice(0, 5);
    if (entityRevs.length) {
      const revBox = el('div', 'hp513-revisions');
      revBox.appendChild(el('strong', '', 'Revision History (Last 5)'));
      const rList = el('div', 'hp513-list');
      entityRevs.forEach((rev) => {
        const rr = el('div', 'hp513-row');
        rr.appendChild(el('div', 'hp513-row__meta', `${rev.label} · ${String(rev.created_at || '').slice(0, 16)}`));
        const rb = el('button', 'hp513-btn hp513-btn--xs', 'Rollback');
        rb.type = 'button';
        rb.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: rev.id }, 'Rolled back revision.'));
        rr.appendChild(rb);
        rList.appendChild(rr);
      });
      revBox.appendChild(rList);
      right.appendChild(revBox);
    }

    split.appendChild(right);
    wrap.appendChild(split);
    root.replaceChildren(wrap);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      if (state.mountEl && state.mountEl._hp516Form && document.body.contains(state.mountEl._hp516Form)) {
        e.preventDefault();
        state.mountEl._hp516Form.requestSubmit();
      }
    }
  });

  window.CSOHomepageStudioV513 = {
    render(container) {
      if (!container) return;
      container.setAttribute('data-cso-active-view', VIEW_TAG);
      state.mountEl = container;
      loadStudio();
    }
  };
})();

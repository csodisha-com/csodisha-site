/**
 * Admin Studio — Home Page Studio (v513)
 * Split-Screen Master-Detail · Sticky Live Preview · 100% Real D1 · Strict CSP
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const state = {
    mountEl: null,
    tab: 'blocks',
    sectionFilter: 'all',
    statusFilter: 'all',
    search: '',
    selectedId: null,
    checkedIds: new Set(),
    expandedHeroId: null,
    previewLang: 'en',
    previewTheme: 'light',
    data: null,
    error: '',
    toast: ''
  };

  async function loadStudio() {
    state.error = '';
    try {
      const r = await fetch('/api/admin/homepage-studio', { credentials: 'include' });
      if (!r.ok) {
        state.error = `Homepage Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          if (!state.selectedId && d.blocks && d.blocks.length) {
            state.selectedId = d.blocks[0].id;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load homepage blocks.';
        }
      }
    } catch {
      state.error = 'Network error contacting /api/admin/homepage-studio.';
    }
    render();
  }

  async function postStudio(payload, toastMsg) {
    try {
      const r = await fetch('/api/admin/homepage-studio', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        const res = await r.json().catch(() => ({}));
        if (res && res.id) state.selectedId = res.id;
        state.checkedIds.clear();
        state.toast = toastMsg || 'Synced to D1 & live homepage.';
        await loadStudio();
      } else {
        state.toast = `Action failed (HTTP ${r.status}).`;
        render();
      }
    } catch {
      state.toast = 'Network error saving block.';
      render();
    }
  }

  function makeField(label, type, val, options) {
    const f = el('div', 'hp513-field');
    f.appendChild(el('label', '', label));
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
    }
    f.appendChild(inp);
    return { f, inp };
  }

  function renderBlocksTab(wrap, d) {
    const split = el('div', 'hp513-split');

    // Left Pane: Compact Block Navigator
    const left = el('div', 'hp513-pane');
    const filters = el('div', 'hp513-group');
    [
      ['all', 'All'],
      ['popular_searches', 'Popular Searches'],
      ['latest_updates_tabs', 'Latest Updates'],
      ['opportunity_compass', 'Opportunity Compass'],
      ['trending_topics', 'Trending']
    ].forEach(([val, lbl]) => {
      const b = el('button', `hp513-btn${state.sectionFilter === val ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.sectionFilter = val; render(); });
      filters.appendChild(b);
    });
    left.appendChild(filters);

    const row2 = el('div', 'hp513-group');
    const stSel = el('select', 'hp513-input');
    [['all', 'All Status'], ['published', 'Published'], ['draft', 'Draft'], ['in_review', 'In Review'], ['archived', 'Archived'], ['missing_or', 'Missing ଓଡ଼ିଆ']].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.statusFilter) o.selected = true;
      stSel.appendChild(o);
    });
    stSel.addEventListener('change', () => { state.statusFilter = stSel.value; render(); });

    const sIn = el('input', 'hp513-input');
    sIn.type = 'search';
    sIn.placeholder = 'Search blocks...';
    sIn.value = state.search;
    sIn.addEventListener('input', () => { state.search = sIn.value.trim().toLowerCase(); render(); });
    row2.append(stSel, sIn);
    left.appendChild(row2);

    if (state.checkedIds.size > 0) {
      const bulk = el('div', 'hp513-group');
      const ids = Array.from(state.checkedIds);
      const bPub = el('button', 'hp513-btn hp513-btn--primary', `Publish (${ids.length})`);
      bPub.type = 'button';
      bPub.addEventListener('click', () => postStudio({ action: 'bulk_status', ids, status: 'published' }, 'Bulk published.'));
      const bDraft = el('button', 'hp513-btn', 'Move to Draft');
      bDraft.type = 'button';
      bDraft.addEventListener('click', () => postStudio({ action: 'bulk_status', ids, status: 'draft' }, 'Moved to draft.'));
      const bArch = el('button', 'hp513-btn hp513-btn--danger', 'Archive');
      bArch.type = 'button';
      bArch.addEventListener('click', () => postStudio({ action: 'bulk_status', ids, status: 'archived' }, 'Archived selected.'));
      bulk.append(bPub, bDraft, bArch);
      left.appendChild(bulk);
    }

    const filtered = (d.blocks || []).filter((b) => {
      if (state.sectionFilter !== 'all' && b.section_key !== state.sectionFilter) return false;
      if (state.statusFilter === 'missing_or' && String(b.title_or || '').trim()) return false;
      if (state.statusFilter !== 'all' && state.statusFilter !== 'missing_or' && b.workflow_status !== state.statusFilter) return false;
      if (state.search && !`${b.title_en} ${b.title_or} ${b.section_key}`.toLowerCase().includes(state.search)) return false;
      return true;
    });

    const list = el('div', 'hp513-list');
    if (!filtered.length) {
      list.appendChild(el('div', 'hp513-empty', 'No homepage blocks match this filter.'));
    } else {
      filtered.forEach((b) => {
        const row = el('div', `hp513-row${state.selectedId === b.id ? ' is-selected' : ''}`);
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = state.checkedIds.has(b.id);
        chk.addEventListener('click', (e) => e.stopPropagation());
        chk.addEventListener('change', () => {
          if (chk.checked) state.checkedIds.add(b.id);
          else state.checkedIds.delete(b.id);
          render();
        });

        const main = el('div', 'hp513-row__main');
        main.appendChild(el('div', 'hp513-row__title', b.title_en || b.id));
        const meta = el('div', 'hp513-row__meta');
        meta.append(
          el('span', 'hp513-pill', b.section_key),
          el('span', `hp513-pill ${b.is_published ? 'hp513-pill--ok' : 'hp513-pill--warn'}`, b.workflow_status),
          el('span', 'hp513-pill', b.title_or ? 'EN+ଓଡ଼ିଆ' : 'EN only'),
          el('span', '', `${b.clicks_count} clicks`)
        );
        main.appendChild(meta);

        const acts = el('div', 'hp513-group');
        const up = el('button', 'hp513-btn', '↑');
        up.type = 'button';
        up.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'reorder_block', id: b.id, direction: 'up' }, 'Reordered up.'); });
        const dn = el('button', 'hp513-btn', '↓');
        dn.type = 'button';
        dn.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'reorder_block', id: b.id, direction: 'down' }, 'Reordered down.'); });
        acts.append(up, dn);

        row.addEventListener('click', () => { state.selectedId = b.id; render(); });
        row.append(chk, main, acts);
        list.appendChild(row);
      });
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Inspector & Live Frontend Preview
    const right = el('div', 'hp513-pane hp513-pane--sticky');
    const active = (d.blocks || []).find((b) => b.id === state.selectedId) || {
      id: '', section_key: 'popular_searches', title_en: '', title_or: '', subtitle_en: '', subtitle_or: '',
      href: '/', sort_order: 10, workflow_status: 'draft', is_published: 0, publish_at: '', expire_at: '', media_url: ''
    };

    // Preview Header + Toggles
    const pHead = el('div', 'hp513-group');
    pHead.appendChild(el('strong', '', 'Live Card Preview'));
    const pLang = el('button', 'hp513-btn', state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', 'hp513-btn', state.previewTheme === 'dark' ? 'Dark' : 'Light');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pLang, pTheme);
    right.appendChild(pHead);

    const pBox = el('div', `hp513-preview-box${state.previewTheme === 'dark' ? ' is-dark' : ''}`);
    const pCard = el('div', 'hp513-preview-card');
    const pTitle = (state.previewLang === 'or' && active.title_or) ? active.title_or : (active.title_en || 'Untitled Block');
    const pSub = (state.previewLang === 'or' && active.subtitle_or) ? active.subtitle_or : (active.subtitle_en || active.href || '/');
    pCard.append(el('div', 'hp513-row__title', pTitle), el('div', 'hp513-row__meta', pSub));
    pBox.appendChild(pCard);
    right.appendChild(pBox);

    // Structured Editor Form
    const form = el('form', 'hp513-form');
    const fSec = makeField('Section', 'select', active.section_key, [
      ['popular_searches', 'Popular Searches'],
      ['latest_updates_tabs', 'Latest Updates Tabs'],
      ['opportunity_compass', 'Opportunity Compass'],
      ['trending_topics', 'Trending Topics'],
      ['important_tools', 'Quick Tools'],
      ['action_hub', 'Notice / Action Hub']
    ]);
    const fWf = makeField('Workflow Status', 'select', active.workflow_status, [
      ['published', 'Published (Live)'],
      ['draft', 'Draft'],
      ['in_review', 'In Review'],
      ['archived', 'Archived']
    ]);
    const fTitleEn = makeField('Title (EN)', 'text', active.title_en);
    const fTitleOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or);
    const fSubEn = makeField('Subtitle (EN)', 'text', active.subtitle_en);
    const fSubOr = makeField('Subtitle (ଓଡ଼ିଆ)', 'text', active.subtitle_or);
    const fHref = makeField('Target URL / Slug', 'text', active.href);
    const fMedia = makeField('R2 Media URL (Optional)', 'text', active.media_url);
    const fPubAt = makeField('Publish At (Optional)', 'datetime-local', active.publish_at);
    const fExpAt = makeField('Auto-Expire At (Optional)', 'datetime-local', active.expire_at);
    const fSort = makeField('Sort Order', 'number', String(active.sort_order || 0));

    form.append(fSec.f, fWf.f, fTitleEn.f, fTitleOr.f, fSubEn.f, fSubOr.f, fHref.f, fMedia.f, fPubAt.f, fExpAt.f, fSort.f);

    const buildPayload = (overrideWf) => ({
      action: 'save_block',
      id: active.id || undefined,
      section_key: fSec.inp.value,
      workflow_status: overrideWf || fWf.inp.value,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      subtitle_en: fSubEn.inp.value.trim(),
      subtitle_or: fSubOr.inp.value.trim(),
      href: fHref.inp.value.trim() || '/',
      media_url: fMedia.inp.value.trim(),
      publish_at: fPubAt.inp.value,
      expire_at: fExpAt.inp.value,
      sort_order: Number(fSort.inp.value || 0)
    });

    const acts = el('div', 'hp513-group');
    const saveBtn = el('button', 'hp513-btn', 'Save Changes');
    saveBtn.type = 'submit';
    const pubBtn = el('button', 'hp513-btn hp513-btn--primary', 'Save & Publish');
    pubBtn.type = 'button';
    pubBtn.addEventListener('click', () => postStudio(buildPayload('published'), 'Saved & published live.'));
    acts.append(saveBtn, pubBtn);

    if (active.id) {
      const dupBtn = el('button', 'hp513-btn', 'Duplicate');
      dupBtn.type = 'button';
      dupBtn.addEventListener('click', () => postStudio({ action: 'duplicate_block', id: active.id }, 'Block duplicated.'));
      const archBtn = el('button', 'hp513-btn hp513-btn--danger', 'Archive');
      archBtn.type = 'button';
      archBtn.addEventListener('click', () => postStudio({ action: 'archive_block', id: active.id }, 'Block archived.'));
      acts.append(dupBtn, archBtn);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio(buildPayload(), 'Block saved to D1.');
    });

    right.append(form, acts);
    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderHeroTab(wrap, d) {
    const grid = el('div', 'hp513-hero-grid');
    (d.heroCards || []).forEach((c) => {
      const card = el('div', 'hp513-pane');
      const head = el('div', 'hp513-group');
      head.append(
        el('strong', '', c.title_en || c.id),
        el('span', `hp513-pill ${c.title_or ? 'hp513-pill--ok' : 'hp513-pill--warn'}`, c.title_or ? 'EN+ଓଡ଼ିଆ' : 'Missing ଓଡ଼ିଆ')
      );
      const editBtn = el('button', 'hp513-btn', state.expandedHeroId === c.id ? 'Close' : 'Edit');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => { state.expandedHeroId = state.expandedHeroId === c.id ? null : c.id; render(); });
      head.appendChild(editBtn);
      card.appendChild(head);

      if (state.expandedHeroId === c.id) {
        const f = el('form', 'hp513-form');
        const tEn = makeField('Title (EN)', 'text', c.title_en);
        const tOr = makeField('Title (ଓଡ଼ିଆ)', 'text', c.title_or);
        const sEn = makeField('Subtitle (EN)', 'text', c.subtitle_en);
        const href = makeField('Target URL', 'text', c.href);
        const save = el('button', 'hp513-btn hp513-btn--primary', 'Save Card');
        save.type = 'submit';
        f.append(tEn.f, tOr.f, sEn.f, href.f, save);
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          postStudio({
            action: 'save_hero_card',
            ...c,
            title_en: tEn.inp.value.trim(),
            title_or: tOr.inp.value.trim(),
            subtitle_en: sEn.inp.value.trim(),
            href: href.inp.value.trim()
          }, 'Hero card updated.');
        });
        card.appendChild(f);
      }
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
  }

  function renderMapTab(wrap, d) {
    const pane = el('div', 'hp513-pane');
    const total = (d.blocks || []).reduce((s, b) => s + Number(b.clicks_count || 0), 0);
    const list = el('div', 'hp513-list');
    (d.blocks || []).slice().sort((a, b) => b.clicks_count - a.clicks_count).forEach((b) => {
      const pct = total > 0 ? ((b.clicks_count / total) * 100).toFixed(1) : '0.0';
      const row = el('div', 'hp513-row');
      row.append(
        el('div', 'hp513-row__title', `${b.title_en} (${b.section_key})`),
        el('span', 'hp513-pill', `${b.clicks_count} clicks · ${pct}%`)
      );
      list.appendChild(row);
    });
    pane.appendChild(list);
    wrap.appendChild(pane);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'hp513-wrap');
    const d = state.data;

    // Band 1: Sticky Action Header
    const bar = el('section', 'hp513-bar');
    const barL = el('div', 'hp513-group');
    const addBtn = el('button', 'hp513-btn hp513-btn--primary', '+ Add Block');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => { state.tab = 'blocks'; state.selectedId = '__new__'; render(); });
    const liveBtn = el('a', 'hp513-btn', 'View Live Homepage ↗');
    liveBtn.href = 'https://csodisha.com/';
    liveBtn.target = '_blank';
    liveBtn.rel = 'noopener noreferrer';
    barL.append(addBtn, liveBtn);

    const barR = el('div', 'hp513-group');
    if (d && d.syncedAt) barR.appendChild(el('span', 'hp513-pill', `Synced ${d.syncedAt.slice(11, 19)} UTC`));
    const refBtn = el('button', 'hp513-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadStudio);
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) wrap.appendChild(el('div', 'hp513-pill hp513-pill--ok', state.toast));

    if (!d) {
      const box = el('div', 'hp513-empty', state.error || 'Loading Home Page Studio from D1...');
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

    // 4-Card KPI Strip
    const kpis = el('section', 'hp513-kpis');
    [
      ['Total Blocks', d.kpis.totalBlocks, 'all'],
      ['Live Published', d.kpis.publishedCount, 'published'],
      ['Draft / Scheduled', d.kpis.draftOrScheduledCount, 'draft'],
      ['Missing ଓଡ଼ିଆ', d.kpis.missingOdiaCount, 'missing_or']
    ].forEach(([lbl, val, filter]) => {
      const k = el('button', 'hp513-kpi');
      k.type = 'button';
      k.append(el('div', 'hp513-kpi__lbl', lbl), el('div', 'hp513-kpi__val', String(val)));
      k.addEventListener('click', () => { state.tab = 'blocks'; state.statusFilter = filter; render(); });
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // Band 2: 3-Tab Navigation
    const tabs = el('div', 'hp513-tabs');
    [
      ['blocks', 'Homepage Blocks'],
      ['hero', 'Hero & Quick-Access Cards'],
      ['map', 'Live Homepage Map & Engagement']
    ].forEach(([key, lbl]) => {
      const tb = el('button', `hp513-btn${state.tab === key ? ' is-active' : ''}`, lbl);
      tb.type = 'button';
      tb.addEventListener('click', () => { state.tab = key; render(); });
      tabs.appendChild(tb);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'blocks') renderBlocksTab(wrap, d);
    else if (state.tab === 'hero') renderHeroTab(wrap, d);
    else renderMapTab(wrap, d);

    root.replaceChildren(wrap);
  }

  window.CSOHomepageStudioV513 = {
    render(container) {
      state.mountEl = container;
      loadStudio();
    }
  };
})();

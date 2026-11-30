/**
 * Admin Studio — Live Home Page Control Center (v514)
 * Controls all 8 real live homepage sections & cards on https://csodisha.com/
 * Strict CSP: safe DOM APIs only. 100% Real D1. Zero legacy blocks.
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const SECTION_FILTERS = [
    ['all', 'All 8 Sections'],
    ['hero_command', 'Hero Command'],
    ['latest_updates', 'Latest Updates'],
    ['on_device_utilities', 'On-Device Utilities'],
    ['flagship_schemes', 'Flagship Schemes'],
    ['latest_jobs', 'Latest Jobs'],
    ['admit_keys_results', 'Admit, Keys & Results'],
    ['aspirant_desk', 'Aspirant Desk'],
    ['trust_rail', 'Trust Rail'],
    ['trash', 'Trash Bin']
  ];

  const state = {
    mountEl: null,
    filter: 'all',
    search: '',
    editMode: 'item', // 'section' | 'item'
    selectedKey: null,
    checkedIds: new Set(),
    linkStatus: {},
    previewLang: 'en',
    previewTheme: 'light',
    data: null,
    error: '',
    toast: '',
    toastKind: 'ok'
  };

  async function loadStudio() {
    state.error = '';
    try {
      const r = await fetch('/api/admin/homepage-studio', { credentials: 'same-origin' });
      if (!r.ok) {
        state.error = `Homepage Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          if (!state.selectedKey && d.items && d.items.length) {
            state.editMode = 'item';
            state.selectedKey = d.items[0].id;
          }
        } else {
          state.error = (d && d.error) || 'Failed to load homepage studio.';
        }
      }
    } catch {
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
      if (r.ok) {
        const res = await r.json().catch(() => ({}));
        if (payload.action === 'verify_links' && res.results) {
          state.linkStatus = res.results;
          state.toastKind = 'ok';
          state.toast = 'Link verification complete.';
          render();
          return;
        }
        if (res && res.id) {
          state.editMode = 'item';
          state.selectedKey = res.id;
        }
        state.checkedIds.clear();
        state.toastKind = 'ok';
        state.toast = msg || 'Saved & synced live.';
        await loadStudio();
      } else {
        const errBody = await r.json().catch(() => ({}));
        state.toastKind = 'err';
        state.toast = `Action failed (HTTP ${r.status}${errBody.error ? ': ' + errBody.error : ''}).`;
        render();
      }
    } catch {
      state.toastKind = 'err';
      state.toast = 'Network error while saving to D1.';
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

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'hp513-wrap');
    const d = state.data;

    // Top Action Bar
    const bar = el('section', 'hp513-bar');
    const barL = el('div', 'hp513-group');
    const addBtn = el('button', 'hp513-btn hp513-btn--primary', '+ Add Homepage Card');
    addBtn.type = 'button';
    addBtn.addEventListener('click', () => { state.editMode = 'item'; state.selectedKey = '__new__'; render(); });
    const prevDraft = el('a', 'hp513-btn', 'Preview Draft Site ↗');
    prevDraft.href = 'https://csodisha.com/?preview=draft';
    prevDraft.target = '_blank';
    prevDraft.rel = 'noopener noreferrer';
    const liveBtn = el('a', 'hp513-btn', 'View Live Site ↗');
    liveBtn.href = 'https://csodisha.com/';
    liveBtn.target = '_blank';
    liveBtn.rel = 'noopener noreferrer';
    const verifyBtn = el('button', 'hp513-btn', 'Verify All Links');
    verifyBtn.type = 'button';
    verifyBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    barL.append(addBtn, prevDraft, liveBtn, verifyBtn);

    const barR = el('div', 'hp513-group');
    if (d && d.syncedAt) barR.appendChild(el('span', 'hp513-pill', `Synced ${d.syncedAt.slice(11, 19)} UTC`));
    const refBtn = el('button', 'hp513-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', loadStudio);
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `hp513-pill ${state.toastKind === 'err' ? 'hp513-pill--err' : 'hp513-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'hp513-empty', state.error || 'Loading Live Home Page Studio...');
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

    // 4 Real KPI Cards
    const kpis = el('section', 'hp513-kpis');
    [
      ['Live Sections', `${d.kpis.activeSections} / ${d.kpis.totalSections}`, 'all'],
      ['Live Cards', String(d.kpis.liveCards), 'all'],
      ['Drafts & Scheduled', String(d.kpis.draftsOrScheduled), 'all'],
      ['Trash Bin', `${d.kpis.trashCount} (${d.kpis.missingOdia} missing ଓଡ଼ିଆ)`, 'trash']
    ].forEach(([lbl, val, targetFilter]) => {
      const k = el('button', 'hp513-kpi');
      k.type = 'button';
      k.append(el('div', 'hp513-kpi__lbl', lbl), el('div', 'hp513-kpi__val', val));
      k.addEventListener('click', () => { state.filter = targetFilter; render(); });
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // Section Filter Pills
    const pills = el('div', 'hp513-tabs');
    SECTION_FILTERS.forEach(([key, lbl]) => {
      const b = el('button', `hp513-btn${state.filter === key ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => { state.filter = key; render(); });
      pills.appendChild(b);
    });
    wrap.appendChild(pills);

    // Split-Screen Master-Detail
    const split = el('div', 'hp513-split');
    const left = el('div', 'hp513-pane');

    if (state.checkedIds.size > 0 && state.filter !== 'trash') {
      const bulk = el('div', 'hp513-group');
      const ids = Array.from(state.checkedIds);
      [['publish', 'Publish'], ['draft', 'Draft'], ['enable', 'Enable'], ['disable', 'Disable'], ['trash', 'Move to Trash']].forEach(([op, lbl]) => {
        const b = el('button', `hp513-btn${op === 'trash' ? ' hp513-btn--danger' : ''}`, `${lbl} (${ids.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', ids, op }, `Bulk ${op} applied.`));
        bulk.appendChild(b);
      });
      left.appendChild(bulk);
    }

    const list = el('div', 'hp513-list');
    if (state.filter === 'trash') {
      if (!d.trashedItems.length) {
        list.appendChild(el('div', 'hp513-empty', 'Trash Bin is empty.'));
      } else {
        d.trashedItems.forEach((it) => {
          const row = el('div', 'hp513-row');
          row.appendChild(el('div', 'hp513-row__title', `${it.title_en} (${it.section_key})`));
          const acts = el('div', 'hp513-group');
          const resBtn = el('button', 'hp513-btn hp513-btn--primary', 'Restore');
          resBtn.type = 'button';
          resBtn.addEventListener('click', () => postStudio({ action: 'restore_item', id: it.id }, 'Restored from Trash.'));
          const delBtn = el('button', 'hp513-btn hp513-btn--danger', 'Delete Permanently');
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => postStudio({ action: 'delete_permanent', id: it.id }, 'Permanently deleted.'));
          acts.append(resBtn, delBtn);
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
    } else {
      const visibleSections = d.sections.filter((s) => state.filter === 'all' || s.section_key === state.filter);
      visibleSections.forEach((sec) => {
        const sRow = el('div', `hp513-row${state.editMode === 'section' && state.selectedKey === sec.section_key ? ' is-selected' : ''}`);
        const sMain = el('div', 'hp513-row__main');
        sMain.appendChild(el('div', 'hp513-row__title', `§ ${sec.title_en}`));
        sMain.appendChild(el('div', 'hp513-row__meta', `Max ${sec.max_items} · ${Number(sec.is_enabled) === 1 ? 'Live ON' : 'OFF'}`));
        const sActs = el('div', 'hp513-group');
        const tog = el('button', `hp513-btn${Number(sec.is_enabled) === 1 ? ' hp513-btn--primary' : ''}`, Number(sec.is_enabled) === 1 ? 'ON' : 'OFF');
        tog.type = 'button';
        tog.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'toggle_section', section_key: sec.section_key }, 'Section toggled.'); });
        const up = el('button', 'hp513-btn', '↑');
        up.type = 'button';
        up.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'reorder_section', section_key: sec.section_key, direction: 'up' }, 'Section moved up.'); });
        const dn = el('button', 'hp513-btn', '↓');
        dn.type = 'button';
        dn.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'reorder_section', section_key: sec.section_key, direction: 'down' }, 'Section moved down.'); });
        const ed = el('button', 'hp513-btn', 'Edit Section');
        ed.type = 'button';
        ed.addEventListener('click', (e) => { e.stopPropagation(); state.editMode = 'section'; state.selectedKey = sec.section_key; render(); });
        sActs.append(tog, up, dn, ed);
        sRow.append(sMain, sActs);
        list.appendChild(sRow);

        const secItems = d.items.filter((it) => it.section_key === sec.section_key);
        secItems.forEach((it) => {
          const iRow = el('div', `hp513-row${state.editMode === 'item' && state.selectedKey === it.id ? ' is-selected' : ''}`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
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
            el('span', 'hp513-pill', it.title_or ? 'EN+ଓଡ଼ିଆ' : 'EN only')
          );
          if (state.linkStatus[it.id] !== undefined) {
            const st = state.linkStatus[it.id];
            meta.appendChild(el('span', `hp513-pill ${st >= 200 && st < 400 ? 'hp513-pill--ok' : 'hp513-pill--warn'}`, `HTTP ${st}`));
          }
          iMain.appendChild(meta);

          const iActs = el('div', 'hp513-group');
          const edBtn = el('button', 'hp513-btn', 'Edit');
          edBtn.type = 'button';
          edBtn.addEventListener('click', (e) => { e.stopPropagation(); state.editMode = 'item'; state.selectedKey = it.id; render(); });
          const pin = el('button', 'hp513-btn', it.is_pinned ? 'Unpin' : 'Pin');
          pin.type = 'button';
          pin.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'toggle_pin', id: it.id }, 'Pin toggled.'); });
          const onOff = el('button', `hp513-btn${Number(it.is_enabled) === 1 ? ' hp513-btn--primary' : ''}`, Number(it.is_enabled) === 1 ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'toggle_item', id: it.id }, 'Card toggled.'); });
          const del = el('button', 'hp513-btn hp513-btn--danger', 'Trash');
          del.type = 'button';
          del.addEventListener('click', (e) => { e.stopPropagation(); postStudio({ action: 'trash_item', id: it.id }, 'Moved to Trash.'); });
          iActs.append(edBtn, pin, onOff, del);

          iRow.addEventListener('click', () => { state.editMode = 'item'; state.selectedKey = it.id; render(); });
          iRow.append(chk, iMain, iActs);
          list.appendChild(iRow);
        });
      });
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Inspector + Live Preview + Revision History
    const right = el('div', 'hp513-pane hp513-pane--sticky');
    const pHead = el('div', 'hp513-group');
    pHead.appendChild(el('strong', '', state.editMode === 'section' ? 'Section Inspector' : 'Live Card Inspector'));
    const pLang = el('button', 'hp513-btn', state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    pLang.type = 'button';
    pLang.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });
    const pTheme = el('button', 'hp513-btn', state.previewTheme === 'dark' ? 'Dark' : 'Light');
    pTheme.type = 'button';
    pTheme.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });
    pHead.append(pLang, pTheme);
    right.appendChild(pHead);

    if (state.editMode === 'section') {
      const sec = d.sections.find((s) => s.section_key === state.selectedKey) || d.sections[0];
      if (sec) {
        const form = el('form', 'hp513-form');
        const fEn = makeField('Section Title (EN)', 'text', sec.title_en);
        const fOr = makeField('Section Title (ଓଡ଼ିଆ)', 'text', sec.title_or);
        const fMax = makeField('Max Items', 'number', String(sec.max_items || 6));
        const fSort = makeField('Sort Order', 'number', String(sec.sort_order || 0));
        const fEnb = makeField('Live Visibility', 'select', String(sec.is_enabled), [['1', 'Enabled (Live)'], ['0', 'Hidden (OFF)']]);
        const fCfg = makeField('Config JSON', 'text', sec.config_json || '{}');
        form.append(fEn.f, fOr.f, fMax.f, fSort.f, fEnb.f, fCfg.f);
        const save = el('button', 'hp513-btn hp513-btn--primary', 'Save & Sync Section');
        save.type = 'submit';
        form.appendChild(save);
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
          }, 'Section updated live.');
        });
        right.appendChild(form);
      }
    } else {
      const active = d.items.find((i) => i.id === state.selectedKey) || {
        id: '', section_key: 'on_device_utilities', title_en: '', title_or: '', subtitle_en: '', subtitle_or: '',
        badge_text: '', icon: '✨', target_url: '/', status: 'published', is_enabled: 1, is_pinned: 0, expire_at: '', sort_order: 50
      };
      const pBox = el('div', `hp513-preview-box${state.previewTheme === 'dark' ? ' is-dark' : ''}`);
      const pCard = el('div', 'hp513-preview-card');
      pCard.append(
        el('div', 'hp513-row__title', `${active.icon ? active.icon + ' ' : ''}${(state.previewLang === 'or' && active.title_or) ? active.title_or : (active.title_en || 'New Homepage Card')}`),
        el('div', 'hp513-row__meta', (state.previewLang === 'or' && active.subtitle_or) ? active.subtitle_or : (active.subtitle_en || active.target_url || '/'))
      );
      pBox.appendChild(pCard);
      right.appendChild(pBox);

      const form = el('form', 'hp513-form');
      const secOpts = d.sections.map((s) => [s.section_key, s.title_en]);
      const fSec = makeField('Section', 'select', active.section_key, secOpts);
      const fSt = makeField('Status', 'select', active.status, [['published', 'Published'], ['draft', 'Draft']]);
      const fEn = makeField('Title (EN)', 'text', active.title_en);
      const fOr = makeField('Title (ଓଡ଼ିଆ)', 'text', active.title_or);
      const fSubEn = makeField('Subtitle (EN)', 'text', active.subtitle_en);
      const fSubOr = makeField('Subtitle (ଓଡ଼ିଆ)', 'text', active.subtitle_or);
      const fBadge = makeField('Badge / Stat', 'text', active.badge_text);
      const fIcon = makeField('Icon', 'text', active.icon);
      const fUrl = makeField('Target URL', 'text', active.target_url);
      const fExp = makeField('Auto-Expire At', 'datetime-local', active.expire_at);
      const fSort = makeField('Sort Order', 'number', String(active.sort_order || 50));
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

      const acts = el('div', 'hp513-group');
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
      const viewLive = el('a', 'hp513-btn', 'View Live ↗');
      viewLive.href = active.target_url || 'https://csodisha.com/';
      viewLive.target = '_blank';
      viewLive.rel = 'noopener noreferrer';
      acts.appendChild(viewLive);
      form.appendChild(acts);
      form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildItem('published'), 'Saved & synced live.'); });
      right.appendChild(form);
    }

    // Revision History (Last 5)
    const entityRevs = (d.revisions || []).filter((r) => r.entity_id === state.selectedKey).slice(0, 5);
    if (entityRevs.length) {
      right.appendChild(el('strong', '', 'Revision History (Last 5)'));
      const rList = el('div', 'hp513-list');
      entityRevs.forEach((rev) => {
        const rr = el('div', 'hp513-row');
        rr.appendChild(el('div', 'hp513-row__meta', `${rev.label} · ${rev.created_at.slice(0, 16)}`));
        const rb = el('button', 'hp513-btn', 'Rollback');
        rb.type = 'button';
        rb.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: rev.id }, 'Rolled back revision.'));
        rr.appendChild(rb);
        rList.appendChild(rr);
      });
      right.appendChild(rList);
    }

    split.appendChild(right);
    wrap.appendChild(split);
    root.replaceChildren(wrap);
  }

  window.CSOHomepageStudioV513 = {
    render(container) {
      state.mountEl = container;
      loadStudio();
    }
  };
})();

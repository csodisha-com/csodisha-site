/**
 * Admin Studio — Student LMS Manager (v506)
 * Strict CSP: safe DOM APIs only (document.createElement, textContent, replaceChildren)
 */
(function () {
  'use strict';

  const TRACKS = ['All', 'OSSC / OSSSC', 'OPSC OAS', 'OTET / OSSTET / LTR', 'SSC / Banking / Railway', 'College / Scholarship'];
  const DISTRICTS = [
    'All', 'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack',
    'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur',
    'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha',
    'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada',
    'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const state = {
    tab: 'courses',
    stats: { students: 0, courses: 0, notices: 0, assignmentsAndTests: 0 },
    items: [],
    toast: '',
    error: '',
    loading: false,
    search: '',
    filterDistrict: 'All',
    mountEl: null
  };

  async function fetchSection(sec) {
    state.loading = true;
    state.error = '';
    render();
    try {
      const r = await fetch(`/api/admin/lms?section=${encodeURIComponent(sec)}`, { credentials: 'include' });
      if (!r.ok) {
        state.error = `Failed to load LMS data (HTTP ${r.status}). Please verify your Admin session.`;
      } else {
        const data = await r.json();
        if (data && data.ok) {
          state.stats = data.stats || state.stats;
          state.items = Array.isArray(data.items) ? data.items : [];
        } else {
          state.error = (data && data.error) || 'Unexpected response from /api/admin/lms.';
        }
      }
    } catch {
      state.error = 'Network error while contacting /api/admin/lms.';
    }
    state.loading = false;
    render();
  }

  async function saveItem(payload) {
    try {
      const r = await fetch('/api/admin/lms', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        state.toast = 'Saved to D1 successfully.';
        await fetchSection(state.tab);
      } else {
        state.toast = 'Save failed (check Admin session).';
        render();
      }
    } catch {
      state.toast = 'Network error while saving.';
      render();
    }
  }

  async function deleteItem(type, id) {
    try {
      const r = await fetch(`/api/admin/lms?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' }
      });
      if (r.ok) {
        state.toast = 'Deleted successfully.';
        await fetchSection(state.tab);
      }
    } catch {}
  }

  function makeField(label, type, name, val, options) {
    const wrap = el('div', 'alms-field');
    wrap.appendChild(el('label', '', label));
    let input;
    if (options) {
      input = el('select', 'alms-input');
      options.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        if (opt === val) o.selected = true;
        input.appendChild(o);
      });
    } else {
      input = el('input', 'alms-input');
      input.type = type || 'text';
      input.value = val || '';
    }
    input.name = name;
    wrap.appendChild(input);
    return { wrap, input };
  }

  function renderFormAndTable(card) {
    if (state.tab === 'students') {
      const bar = el('div', 'alms-form');
      const sField = makeField('Search Student (Name / Email / Phone)', 'search', 'q', state.search);
      sField.input.addEventListener('input', () => { state.search = sField.input.value.trim().toLowerCase(); render(); });
      const dField = makeField('Filter by District', 'select', 'dist', state.filterDistrict, DISTRICTS);
      dField.input.addEventListener('change', () => { state.filterDistrict = dField.input.value; render(); });
      bar.append(sField.wrap, dField.wrap);
      card.appendChild(bar);

      const tblWrap = el('div', 'alms-table-wrap');
      const tbl = el('table', 'alms-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      ['Name', 'Email', 'Phone', 'District', 'Target Subjects'].forEach((h) => hr.appendChild(el('th', '', h)));
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      const rows = state.items.filter((u) => {
        const matchDist = state.filterDistrict === 'All' || (u.district || '') === state.filterDistrict;
        const text = `${u.full_name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase();
        return matchDist && (!state.search || text.includes(state.search));
      });
      if (!rows.length) {
        const tr = document.createElement('tr');
        const td = el('td', '', 'No matching students found.');
        td.colSpan = 5;
        tr.appendChild(td);
        tbody.appendChild(tr);
      } else {
        rows.forEach((u) => {
          const tr = document.createElement('tr');
          tr.append(
            el('td', '', u.full_name || 'Aspirant'),
            el('td', '', u.email || '—'),
            el('td', '', u.phone || '—'),
            el('td', '', u.district || '—'),
            el('td', '', u.target_streams || '—')
          );
          tbody.appendChild(tr);
        });
      }
      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      card.appendChild(tblWrap);
      return;
    }

    const form = el('form', 'alms-form');
    form.setAttribute('data-cso-native-actions', '1');
    const fields = {};
    fields.title = makeField('Title (EN)', 'text', 'title', '');
    fields.title_or = makeField('Title (ଓଡ଼ିଆ)', 'text', 'title_or', '');
    fields.exam_track = makeField('Exam Track', 'select', 'exam_track', 'OSSC / OSSSC', TRACKS);
    fields.status = makeField('Status', 'select', 'status', 'published', ['published', 'draft']);
    form.append(fields.title.wrap, fields.title_or.wrap, fields.exam_track.wrap);

    if (state.tab === 'courses') {
      fields.module_label = makeField('Current Module Label', 'text', 'module_label', '');
      fields.url = makeField('Course URL', 'text', 'url', '/study-library/');
      form.append(fields.module_label.wrap, fields.url.wrap, fields.status.wrap);
    } else if (state.tab === 'notices') {
      fields.category = makeField('Category', 'select', 'category', 'Exam', ['Exam', 'Job', 'Scheme', 'General']);
      fields.district = makeField('Target District', 'select', 'district', 'All', DISTRICTS);
      fields.publish_date = makeField('Date', 'date', 'publish_date', new Date().toISOString().slice(0, 10));
      fields.link_url = makeField('Link URL', 'text', 'link_url', '/exam-updates/');
      form.append(fields.category.wrap, fields.district.wrap, fields.publish_date.wrap, fields.link_url.wrap, fields.status.wrap);
    } else if (state.tab === 'assignments') {
      fields.due_date = makeField('Due Date', 'date', 'due_date', new Date().toISOString().slice(0, 10));
      fields.event_type = makeField('Calendar Dot Type', 'select', 'event_type', 'assignment', ['assignment', 'exam', 'deadline']);
      fields.link_url = makeField('Link URL', 'text', 'link_url', '/study-library/');
      form.append(fields.due_date.wrap, fields.event_type.wrap, fields.link_url.wrap, fields.status.wrap);
    } else if (state.tab === 'resources') {
      fields.resource_type = makeField('Type', 'select', 'resource_type', 'material', ['ebook', 'material', 'test']);
      fields.subject = makeField('Subject', 'text', 'subject', 'Odisha GK');
      fields.duration_marks = makeField('Duration / Marks', 'text', 'duration_marks', '60 min');
      fields.url = makeField('Resource URL', 'text', 'url', '/study-library/');
      form.append(fields.resource_type.wrap, fields.subject.wrap, fields.duration_marks.wrap, fields.url.wrap, fields.status.wrap);
    }

    const actions = el('div', 'alms-actions');
    const submitBtn = el('button', 'alms-btn alms-btn--primary', 'Save to D1');
    submitBtn.type = 'submit';
    actions.appendChild(submitBtn);
    form.appendChild(actions);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = { type: state.tab };
      Object.keys(fields).forEach((k) => { payload[k] = fields[k].input.value.trim(); });
      if (!payload.title) return;
      saveItem(payload);
    });
    card.appendChild(form);

    // Table
    const tblWrap = el('div', 'alms-table-wrap');
    const tbl = el('table', 'alms-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Title', 'Meta', 'Status', 'Actions'].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    tbl.appendChild(thead);

    const tbody = document.createElement('tbody');
    if (!state.items.length) {
      const tr = document.createElement('tr');
      const td = el('td', '', 'No items published yet. Use the form above to add one.');
      td.colSpan = 4;
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      state.items.forEach((item) => {
        const tr = document.createElement('tr');
        const meta = item.due_date || item.publish_date || item.module_label || item.subject || item.exam_track || '';
        tr.append(
          el('td', '', item.title),
          el('td', '', `${item.exam_track || ''} · ${meta}`),
          el('td', '', item.status || 'published')
        );
        const actTd = document.createElement('td');
        const toggleBtn = el('button', 'alms-btn', item.status === 'draft' ? 'Publish' : 'Set Draft');
        toggleBtn.type = 'button';
        toggleBtn.addEventListener('click', () => {
          saveItem({ ...item, type: state.tab, status: item.status === 'draft' ? 'published' : 'draft' });
        });
        const delBtn = el('button', 'alms-btn alms-btn--danger', 'Delete');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => deleteItem(state.tab, item.id));
        actTd.append(toggleBtn, delBtn);
        tr.appendChild(actTd);
        tbody.appendChild(tr);
      });
    }
    tbl.appendChild(tbody);
    tblWrap.appendChild(tbl);
    card.appendChild(tblWrap);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'alms-wrap');

    const top = el('div', 'alms-top');
    top.appendChild(el('h2', '', 'Student LMS Manager'));
    const preview = el('a', 'alms-btn alms-btn--primary', 'Preview Student Hub ↗');
    preview.href = '/candidate-hub/';
    preview.target = '_blank';
    preview.rel = 'noopener noreferrer';
    top.appendChild(preview);
    wrap.appendChild(top);

    if (state.error) {
      wrap.appendChild(el('div', 'alms-toast alms-toast--err', state.error));
    } else if (state.toast) {
      wrap.appendChild(el('div', 'alms-toast', state.toast));
    }

    const kpis = el('div', 'alms-kpis');
    [
      ['Registered Students', state.stats.students],
      ['Published Courses', state.stats.courses],
      ['Active Notices', state.stats.notices],
      ['Assignments & Tests', state.stats.assignmentsAndTests]
    ].forEach(([lbl, val]) => {
      const k = el('div', 'alms-kpi');
      k.appendChild(el('div', 'alms-kpi__lbl', lbl));
      k.appendChild(el('div', 'alms-kpi__val', String(val)));
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    const tabs = el('div', 'alms-tabs');
    [
      ['courses', 'Courses'],
      ['notices', 'Notices & Inbox'],
      ['assignments', 'Assignments & Calendar'],
      ['resources', 'Materials, Ebooks & Tests'],
      ['students', 'Students Directory']
    ].forEach(([key, label]) => {
      const b = el('button', `alms-tab${state.tab === key ? ' is-active' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.tab = key;
        state.toast = '';
        fetchSection(key);
      });
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    const card = el('div', 'alms-card');
    if (state.loading && !state.items.length) {
      card.appendChild(el('p', '', 'Loading live D1 data...'));
    } else {
      renderFormAndTable(card);
    }
    wrap.appendChild(card);

    root.replaceChildren(wrap);
  }

  window.CSOStudentLmsStudio = {
    render(container, headerActions) {
      state.mountEl = container;
      if (headerActions) {
        const refBtn = el('button', 'alms-btn', '↻ Refresh');
        refBtn.type = 'button';
        refBtn.addEventListener('click', () => fetchSection(state.tab));
        headerActions.replaceChildren(refBtn);
      }
      fetchSection(state.tab);
    },
    refresh() {
      fetchSection(state.tab);
    }
  };
})();

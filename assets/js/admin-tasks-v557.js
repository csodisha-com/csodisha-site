/* ==========================================================================
   Admin Studio — Embedded Admin Tasks & Ops Planner (v557)
   Mounted inside Command Overview (Alt+T quick-open)
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/tasks';
  var HUB_OPTIONS = [
    ['overview', 'Command Overview'],
    ['security:headers', 'Security -> WAF & 2FA'],
    ['security:backups', 'Security -> R2 Backup Vault'],
    ['jobs:watcher', 'Jobs -> .gov.in Watcher Queue'],
    ['study-library:vidya_daan', 'Study Library -> Vidya Daan Desk'],
    ['community:broadcasts', 'Community -> Broadcast & Digests'],
    ['community:moderation', 'Community -> Moderation Queue'],
    ['lms:students', 'Student LMS -> Candidate 360° Desk'],
    ['seo:sitemaps', 'SEO -> 6 XML Sitemaps & Redirects']
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'tsk557-btn' + (cls ? ' ' + cls : ''), label);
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

  function apiGet() {
    return fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Failed (' + r.status + ')');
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

  function render(container, opts) {
    if (!container) return;
    var onNavigate = (opts && typeof opts.onNavigate === 'function') ? opts.onNavigate : null;
    var onCountChange = (opts && typeof opts.onCountChange === 'function') ? opts.onCountChange : null;

    var state = {
      loading: true,
      error: '',
      notice: '',
      statusFilter: 'open',
      aiBusy: false,
      tasks: [],
      draft: {
        id: '',
        title: '',
        notes: '',
        category: 'Operations',
        priority: 'medium',
        recurrence: 'None',
        due_at_ist: '',
        linked_hub: 'overview'
      }
    };

    function load() {
      state.loading = true;
      state.error = '';
      paint();
      apiGet().then(function (d) {
        state.loading = false;
        state.tasks = Array.isArray(d.tasks) ? d.tasks : [];
        if (onCountChange) onCountChange(d.kpis ? d.kpis.pending : state.tasks.filter(function (t) { return t.status !== 'done'; }).length);
        paint();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Unable to load Admin Tasks.';
        paint();
      });
    }

    function openLinkedHub(linked) {
      var parts = String(linked || 'overview').split(':');
      var hub = parts[0] || 'overview';
      var tab = parts[1] || '';
      if (window.CSOAdminJumpToHub) {
        window.CSOAdminJumpToHub(hub, tab);
      } else if (onNavigate) {
        onNavigate(hub, tab);
      }
    }

    function paint() {
      container.replaceChildren();
      var wrap = el('div', 'tsk557-wrap');

      var bar = el('div', 'tsk557-bar');
      var left = el('div', 'tsk557-group');
      left.appendChild(el('strong', '', '✅ Admin Tasks & Ops Planner (IST)'));
      [['open', 'Pending'], ['done', 'Completed'], ['all', 'All']].forEach(function (pair) {
        left.appendChild(btn(pair[1], (state.statusFilter === pair[0] ? 'tsk557-btn--primary ' : '') + 'tsk557-btn--sm', function () {
          state.statusFilter = pair[0];
          paint();
        }));
      });
      var right = el('div', 'tsk557-group');
      right.appendChild(btn(state.aiBusy ? '✦ Analyzing Queues…' : '✦ Auto-Generate Tasks from Live Queues ($0 AI)', 'tsk557-btn--ai tsk557-btn--sm', function () {
        state.aiBusy = true;
        state.notice = '';
        paint();
        apiPost({ action: 'ai_generate_tasks' }).then(function (res) {
          state.aiBusy = false;
          state.notice = '✦ Created ' + res.created + ' operational task(s) from live queues via ' + (res.provider || '$0 AI') + '.';
          load();
        }).catch(function (err) {
          state.aiBusy = false;
          state.error = err.message;
          paint();
        });
      }, { disabled: state.aiBusy }));
      right.appendChild(btn('↻ Refresh', 'tsk557-btn--sm', load));
      bar.append(left, right);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'tsk557-pill tsk557-pill--high', state.error));
      if (state.notice) wrap.appendChild(el('div', 'tsk557-pill tsk557-pill--ok', state.notice));

      var split = el('div', 'tsk557-split');
      var listCol = el('div', 'tsk557-list');

      var filtered = state.tasks.filter(function (t) {
        if (state.statusFilter === 'open') return t.status !== 'done';
        if (state.statusFilter === 'done') return t.status === 'done';
        return true;
      });

      if (state.loading && !state.tasks.length) {
        listCol.appendChild(el('div', 'tsk557-empty', 'Loading live D1 Admin Tasks & recurring IST schedule…'));
      } else if (!filtered.length) {
        listCol.appendChild(el('div', 'tsk557-empty', 'No tasks in this view. Add a task on the right or click ✦ Auto-Generate Tasks from Live Queues ($0 AI).'));
      } else {
        filtered.forEach(function (t) {
          var item = el('article', 'tsk557-item' + (t.status === 'done' ? ' is-done' : ''));
          var head = el('div', 'tsk557-item__head');
          head.appendChild(el('h4', 'tsk557-title', t.title));
          var pills = el('div', 'tsk557-group');
          pills.appendChild(el('span', 'tsk557-pill ' + (t.priority === 'high' ? 'tsk557-pill--high' : (t.priority === 'medium' ? 'tsk557-pill--med' : '')), String(t.priority || 'medium').toUpperCase()));
          pills.appendChild(el('span', 'tsk557-pill tsk557-pill--info', t.category || 'Operations'));
          if (t.recurrence && t.recurrence !== 'None') pills.appendChild(el('span', 'tsk557-pill tsk557-pill--ok', '↻ ' + t.recurrence));
          if (t.due_at_ist) pills.appendChild(el('span', 'tsk557-pill', 'Due: ' + t.due_at_ist));
          head.appendChild(pills);
          item.appendChild(head);

          if (t.notes) item.appendChild(el('div', 'tsk557-muted', t.notes));

          var acts = el('div', 'tsk557-group');
          acts.appendChild(btn(t.status === 'done' ? '↺ Reopen' : '✓ Mark Done', (t.status === 'done' ? '' : 'tsk557-btn--ok ') + 'tsk557-btn--sm', function () {
            apiPost({ action: 'toggle_task', id: t.id }).then(function (res) {
              state.notice = res.spawnedRecurringId
                ? ('Completed "' + t.title + '" & auto-spawned next ' + t.recurrence + ' IST occurrence.')
                : ('Updated status for "' + t.title + '".');
              load();
            }).catch(function (err) { state.error = err.message; paint(); });
          }));
          if (t.linked_hub) {
            acts.appendChild(btn('Open Linked Hub ↗', 'tsk557-btn--info tsk557-btn--sm', function () { openLinkedHub(t.linked_hub); }));
          }
          acts.appendChild(btn('Edit', 'tsk557-btn--sm', function () {
            state.draft = Object.assign({}, t);
            paint();
          }));
          acts.appendChild(btn('Delete', 'tsk557-btn--danger tsk557-btn--sm', function () {
            if (!window.confirm('Delete task "' + t.title + '"?')) return;
            apiPost({ action: 'delete_task', id: t.id }).then(load).catch(function (err) { state.error = err.message; paint(); });
          }));
          item.appendChild(acts);
          listCol.appendChild(item);
        });
      }

      // Composer Card
      var compCard = el('section', 'tsk557-card');
      compCard.appendChild(el('h3', 'tsk557-title', state.draft.id ? 'Edit Admin Task' : '+ New Admin Task / Recurring Checklist'));
      var form = el('form', 'tsk557-form');
      form.setAttribute('data-cso-native-actions', '1');

      var fTitle = el('div', 'tsk557-field');
      fTitle.appendChild(el('label', '', 'Task Title *'));
      var inTitle = el('input', 'tsk557-input');
      inTitle.required = true;
      inTitle.placeholder = 'e.g., Audit OPSC OAS admit card link & send Telegram digest';
      inTitle.value = state.draft.title || '';
      inTitle.addEventListener('input', function () { state.draft.title = inTitle.value; });
      fTitle.appendChild(inTitle);

      var fNotes = el('div', 'tsk557-field');
      fNotes.appendChild(el('label', '', 'Notes / SOP Checklist'));
      var inNotes = el('textarea', 'tsk557-textarea');
      inNotes.rows = 3;
      inNotes.value = state.draft.notes || '';
      inNotes.addEventListener('input', function () { state.draft.notes = inNotes.value; });
      fNotes.appendChild(inNotes);

      var g2 = el('div', 'tsk557-grid-2');
      var fCat = el('div', 'tsk557-field');
      fCat.appendChild(el('label', '', 'Category'));
      var inCat = el('input', 'tsk557-input');
      inCat.value = state.draft.category || 'Operations';
      inCat.addEventListener('input', function () { state.draft.category = inCat.value; });
      fCat.appendChild(inCat);

      var fPri = el('div', 'tsk557-field');
      fPri.appendChild(el('label', '', 'Priority'));
      var selPri = el('select', 'tsk557-select');
      [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].forEach(function (o) {
        var op = el('option', '', o[1]); op.value = o[0];
        if (state.draft.priority === o[0]) op.selected = true;
        selPri.appendChild(op);
      });
      selPri.addEventListener('change', function () { state.draft.priority = selPri.value; });
      fPri.appendChild(selPri);

      var fRec = el('div', 'tsk557-field');
      fRec.appendChild(el('label', '', 'Recurrence'));
      var selRec = el('select', 'tsk557-select');
      ['None', 'Daily', 'Weekly', 'Monthly'].forEach(function (r) {
        var op = el('option', '', r); op.value = r;
        if (state.draft.recurrence === r) op.selected = true;
        selRec.appendChild(op);
      });
      selRec.addEventListener('change', function () { state.draft.recurrence = selRec.value; });
      fRec.appendChild(selRec);

      var fHub = el('div', 'tsk557-field');
      fHub.appendChild(el('label', '', 'Linked Studio Hub'));
      var selHub = el('select', 'tsk557-select');
      HUB_OPTIONS.forEach(function (o) {
        var op = el('option', '', o[1]); op.value = o[0];
        if (state.draft.linked_hub === o[0]) op.selected = true;
        selHub.appendChild(op);
      });
      selHub.addEventListener('change', function () { state.draft.linked_hub = selHub.value; });
      fHub.appendChild(selHub);

      g2.append(fCat, fPri, fRec, fHub);

      var fDue = el('div', 'tsk557-field');
      fDue.appendChild(el('label', '', 'Due (IST)'));
      var inDue = el('input', 'tsk557-input');
      inDue.placeholder = 'e.g., 2026-12-03 18:00 IST';
      inDue.value = state.draft.due_at_ist || '';
      inDue.addEventListener('input', function () { state.draft.due_at_ist = inDue.value; });
      fDue.appendChild(inDue);

      var foot = el('div', 'tsk557-group');
      foot.appendChild(btn(state.draft.id ? 'Update Task' : 'Save Admin Task', 'tsk557-btn--primary', null, { type: 'submit' }));
      if (state.draft.id) {
        foot.appendChild(btn('Cancel Edit', '', function () {
          state.draft = { id: '', title: '', notes: '', category: 'Operations', priority: 'medium', recurrence: 'None', due_at_ist: '', linked_hub: 'overview' };
          paint();
        }));
      }

      form.append(fTitle, fNotes, g2, fDue, foot);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_task', task: state.draft }).then(function () {
          state.draft = { id: '', title: '', notes: '', category: 'Operations', priority: 'medium', recurrence: 'None', due_at_ist: '', linked_hub: 'overview' };
          state.notice = 'Saved Admin Task to D1.';
          load();
        }).catch(function (err) { state.error = err.message; paint(); });
      });
      compCard.appendChild(form);

      split.append(listCol, compCard);
      wrap.appendChild(split);
      container.appendChild(wrap);
    }

    load();
  }

  window.CSOAdminTasksV557 = { render: render };
})();

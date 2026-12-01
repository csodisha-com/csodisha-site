/* ==========================================================================
   Admin Studio — Embedded Automated .gov.in Watcher & Ingestion Queue (v557)
   Mounted inside Jobs Studio -> 🛰️ .gov.in Watcher Queue
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/gov-watcher';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'gw557-btn' + (cls ? ' ' + cls : ''), label);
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

  function render(container) {
    if (!container) return;
    var state = {
      loading: true,
      scanning: false,
      error: '',
      notice: '',
      statusFilter: 'pending',
      sources: [],
      queue: [],
      newName: '',
      newUrl: '',
      newKind: 'Job'
    };

    function load() {
      state.loading = true;
      state.error = '';
      paint();
      apiGet().then(function (d) {
        state.loading = false;
        state.sources = Array.isArray(d.sources) ? d.sources : [];
        state.queue = Array.isArray(d.queue) ? d.queue : [];
        paint();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message;
        paint();
      });
    }

    function paint() {
      container.replaceChildren();
      var wrap = el('div', 'gw557-wrap');

      var bar = el('div', 'gw557-bar');
      var left = el('div', 'gw557-group');
      left.appendChild(el('strong', '', '🛰️ Automated .gov.in Watcher & Ingestion Queue (6s Timeout + SHA-256 Dedupe + $0 AI)'));
      [['pending', 'Pending'], ['promoted', 'Promoted'], ['all', 'All']].forEach(function (f) {
        left.appendChild(btn(f[1], (state.statusFilter === f[0] ? 'gw557-btn--primary ' : '') + 'gw557-btn--sm', function () {
          state.statusFilter = f[0];
          paint();
        }));
      });
      var right = el('div', 'gw557-group');
      right.appendChild(btn(state.scanning ? '🛰️ Scanning 8 .gov.in Portals…' : '🛰️ Run Live .gov.in Watcher Scan', 'gw557-btn--primary gw557-btn--sm', function () {
        state.scanning = true;
        state.notice = '';
        paint();
        apiPost({ action: 'run_watcher_scan' }).then(function (res) {
          state.scanning = false;
          state.notice = 'Scanned ' + res.sourcesScanned + ' official sources (' + res.newItems + ' new circular(s) classified via ' + (res.provider || '$0 AI') + ').';
          load();
        }).catch(function (err) {
          state.scanning = false;
          state.error = err.message;
          paint();
        });
      }, { disabled: state.scanning }));
      right.appendChild(btn('↻ Refresh', 'gw557-btn--sm', load));
      bar.append(left, right);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'gw557-pill gw557-pill--warn', state.error));
      if (state.notice) wrap.appendChild(el('div', 'gw557-pill gw557-pill--ok', state.notice));

      var split = el('div', 'gw557-split');
      var qCol = el('div', 'gw557-list');

      var items = state.queue.filter(function (q) {
        if (state.statusFilter === 'pending') return q.status === 'pending';
        if (state.statusFilter === 'promoted') return q.status === 'promoted';
        return true;
      });

      if (state.loading && !state.queue.length) {
        qCol.appendChild(el('div', 'gw557-empty', 'Loading .gov.in Watcher queue…'));
      } else if (!items.length) {
        qCol.appendChild(el('div', 'gw557-empty', 'No circulars in this queue yet. Click "Run Live .gov.in Watcher Scan" to poll OPSC, OSSC, OSSSC, SAMS, Odisha Govt, BSE, CHSE & NTA.'));
      } else {
        items.forEach(function (it) {
          var card = el('article', 'gw557-item');
          var hd = el('div', 'gw557-head');
          hd.appendChild(el('h4', 'gw557-title', it.title_en));
          var pills = el('div', 'gw557-group');
          pills.appendChild(el('span', 'gw557-pill gw557-pill--info', it.classified_kind || 'Job'));
          pills.appendChild(el('span', 'gw557-pill', it.source_name));
          pills.appendChild(el('span', 'gw557-pill ' + (it.status === 'promoted' ? 'gw557-pill--ok' : 'gw557-pill--warn'), it.status));
          hd.appendChild(pills);
          card.appendChild(hd);
          if (it.title_or) card.appendChild(el('div', 'gw557-muted', it.title_or));
          if (it.summary_en) card.appendChild(el('div', 'gw557-muted', it.summary_en));
          card.appendChild(el('div', 'gw557-muted', 'Discovered: ' + (it.discovered_ist || it.discovered_at)));

          var acts = el('div', 'gw557-group');
          var srcA = el('a', 'gw557-btn gw557-btn--sm', 'Official PDF / Link ↗');
          srcA.href = it.notice_url;
          srcA.target = '_blank';
          srcA.rel = 'noopener noreferrer';
          acts.appendChild(srcA);
          if (it.status === 'pending') {
            acts.appendChild(btn('Promote to Jobs Draft', 'gw557-btn--ok gw557-btn--sm', function () {
              apiPost({ action: 'promote_item', id: it.id, target: 'job' }).then(function () {
                state.notice = 'Promoted "' + it.title_en + '" to Jobs Draft!';
                load();
              });
            }));
            acts.appendChild(btn('Promote to Exam Update Draft', 'gw557-btn--info gw557-btn--sm', function () {
              apiPost({ action: 'promote_item', id: it.id, target: 'exam' }).then(function () {
                state.notice = 'Promoted "' + it.title_en + '" to Exam Update Draft!';
                load();
              });
            }));
            acts.appendChild(btn('Promote to Scheme Draft', 'gw557-btn--warn gw557-btn--sm', function () {
              apiPost({ action: 'promote_item', id: it.id, target: 'scheme' }).then(function () {
                state.notice = 'Promoted "' + it.title_en + '" to Scheme Draft!';
                load();
              });
            }));
            acts.appendChild(btn('Dismiss', 'gw557-btn--danger gw557-btn--sm', function () {
              apiPost({ action: 'dismiss_item', id: it.id }).then(load);
            }));
          }
          card.appendChild(acts);
          qCol.appendChild(card);
        });
      }

      // Right: Official .gov.in Watchlist Sources
      var srcCard = el('section', 'gw557-card');
      srcCard.appendChild(el('h3', 'gw557-title', 'Official Odisha & Central .gov.in Sources (' + state.sources.length + ')'));
      var sList = el('div', 'gw557-list');
      state.sources.forEach(function (s) {
        var r = el('div', 'gw557-item');
        var rh = el('div', 'gw557-head');
        rh.appendChild(el('strong', '', s.name));
        rh.appendChild(btn(Number(s.is_enabled) === 1 ? 'Active ON' : 'Paused', (Number(s.is_enabled) === 1 ? 'gw557-btn--ok' : '') + ' gw557-btn--sm', function () {
          apiPost({ action: 'toggle_source', id: s.id }).then(load);
        }));
        r.appendChild(rh);
        r.appendChild(el('div', 'gw557-muted', s.url + ' · Default: ' + s.default_kind + (s.last_status ? (' · HTTP ' + s.last_status) : '')));
        sList.appendChild(r);
      });
      srcCard.appendChild(sList);

      var addForm = el('form', 'gw557-list');
      addForm.setAttribute('data-cso-native-actions', '1');
      addForm.appendChild(el('strong', '', '+ Add Official .gov.in Source'));
      var inN = el('input', 'gw557-input'); inN.placeholder = 'Source name (e.g., OAVS Odisha)'; inN.value = state.newName; inN.addEventListener('input', function () { state.newName = inN.value; });
      var inU = el('input', 'gw557-input'); inU.placeholder = 'https://oav.edu.in/'; inU.value = state.newUrl; inU.addEventListener('input', function () { state.newUrl = inU.value; });
      var selK = el('select', 'gw557-select');
      ['Job', 'Exam Update', 'Scheme'].forEach(function (k) { var o = el('option', '', k); o.value = k; if (state.newKind === k) o.selected = true; selK.appendChild(o); });
      selK.addEventListener('change', function () { state.newKind = selK.value; });
      addForm.append(inN, inU, selK, btn('Add Watcher Source', 'gw557-btn--primary gw557-btn--sm', null, { type: 'submit' }));
      addForm.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_source', name: state.newName, url: state.newUrl, default_kind: state.newKind }).then(function () {
          state.newName = ''; state.newUrl = '';
          load();
        }).catch(function (err) { state.error = err.message; paint(); });
      });
      srcCard.appendChild(addForm);

      split.append(qCol, srcCard);
      wrap.appendChild(split);
      container.appendChild(wrap);
    }

    load();
  }

  window.CSOGovWatcherV557 = { render: render };
})();

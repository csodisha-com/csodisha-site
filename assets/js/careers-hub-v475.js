/**
 * v475 Careers Blog-cum-Update Hub — /careers/
 * CSP-safe DOM construction (no HTML-string injection, no inline style). Reads GET /api/public/careers/list.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOCareersHubV475 = api;
  if (root && root.document && !root.__CSO_CAREERS_HUB_V475_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var RESERVED = ['by-qualification', 'discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth', 'update', 'guide'];
  var PILLARS = [
    { key: 'all', label: 'All', icon: '✨' },
    { key: 'discovery', label: 'Self-Discovery', icon: '🔍' },
    { key: 'skills-craft', label: 'Skills & Craft', icon: '🛠️' },
    { key: 'higher-studies', label: 'Higher Studies', icon: '🎓' },
    { key: 'entrepreneurship', label: 'Entrepreneurship', icon: '🚀' },
    { key: 'public-impact', label: 'Public Service', icon: '🏛️' },
    { key: 'growth', label: 'Growth', icon: '🌱' }
  ];
  var FORMATS = [{ key: 'all', label: 'All Insights' }, { key: 'update', label: 'Updates & Trends' }, { key: 'guide', label: 'Lifelong Guides' }];
  var STAGES = [{ key: 'all', label: 'All Stages' }, { key: 'explorer', label: 'Explorer' }, { key: 'builder', label: 'Builder' }, { key: 'transitioning', label: 'Transitioning' }, { key: 'lifelong', label: 'Lifelong Learner' }];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function label(list, key) { for (var i = 0; i < list.length; i += 1) if (list[i].key === key) return list[i]; return list[0]; }
  function fmtDate(raw) {
    var d = new Date(String(raw || '').replace(' ', 'T'));
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function safeHref(slug) {
    var s = String(slug || '').toLowerCase();
    if (!s || RESERVED.indexOf(s) !== -1) return '/careers/';
    return '/careers/' + encodeURIComponent(slug);
  }

  function buildCard(it, featured) {
    var card = el('article', 'jv-card ch-card' + (featured ? ' ch-card--featured' : ''));
    card.setAttribute('data-format', it.career_format || 'guide');
    var top = el('div', 'jv-card-top');
    top.appendChild(el('span', 'jv-chip ' + (it.career_format === 'update' ? 'ch-chip-update' : 'ch-chip-guide'), it.career_format === 'update' ? '📰 Career Update' : '📘 Lifelong Guide'));
    var p = label(PILLARS, it.pursuit_pillar);
    top.appendChild(el('span', 'jv-chip jv-chip--cat', p.icon + ' ' + p.label));
    var st = label(STAGES, it.life_stage);
    if (st.key !== 'all') top.appendChild(el('span', 'jv-chip', st.label));
    card.appendChild(top);
    var h = el('h3', 'jv-card-title ch-clamp-2');
    var a = el('a', 'ch-title-link', it.title_en);
    a.href = safeHref(it.slug);
    h.appendChild(a);
    card.appendChild(h);
    if (it.summary_en) card.appendChild(el('p', 'jv-card-org ch-clamp-2', it.summary_en));
    var meta = [];
    var dt = fmtDate(it.updated_at);
    if (dt) meta.push('Updated ' + dt);
    meta.push((Number(it.read_time_min) || 4) + ' min read');
    card.appendChild(el('p', 'ch-meta', meta.join(' · ')));
    var foot = el('div', 'jv-card-foot ch-foot');
    var read = el('a', 'jv-btn jv-btn--primary', 'Read Insight →');
    read.href = safeHref(it.slug);
    var wa = el('a', 'jv-btn jv-btn--wa', '🟢 WhatsApp Share');
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(it.title_en + '\nhttps://csodisha.com' + safeHref(it.slug));
    wa.target = '_blank'; wa.rel = 'noopener noreferrer';
    foot.append(read, wa);
    card.appendChild(foot);
    return card;
  }

  function mount() {
    var rootEl = document.getElementById('cso-careers-hub-root');
    if (!rootEl) return;
    var pillarBar = rootEl.querySelector('.ch-pillars');
    var fmtBar = rootEl.querySelector('.ch-formats');
    var stageSel = rootEl.querySelector('.ch-stage');
    var pinnedHost = rootEl.querySelector('.ch-pinned');
    var grid = rootEl.querySelector('.ch-grid');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!pillarBar || !fmtBar || !stageSel || !grid) return;

    var state = { pillar: 'all', format: 'all', stage: 'all', items: [] };
    try {
      var qp = new URLSearchParams(win.location.search || '');
      var legacy = qp.get('slug');
      if (legacy && RESERVED.indexOf(legacy.toLowerCase()) === -1 && /^[a-z0-9-]+$/i.test(legacy)) { win.location.replace('/careers/' + encodeURIComponent(legacy)); return; }
      if (PILLARS.some(function (x) { return x.key === qp.get('pillar'); })) state.pillar = qp.get('pillar');
      if (FORMATS.some(function (x) { return x.key === qp.get('format'); })) state.format = qp.get('format');
      if (STAGES.some(function (x) { return x.key === qp.get('stage'); })) state.stage = qp.get('stage');
    } catch (_) {}

    STAGES.forEach(function (s) { var o = el('option', '', s.label); o.value = s.key; stageSel.appendChild(o); });
    stageSel.value = state.stage;
    stageSel.addEventListener('change', function () { state.stage = stageSel.value; load(); });

    function syncUrl() {
      try {
        var q = new URLSearchParams();
        if (state.pillar !== 'all') q.set('pillar', state.pillar);
        if (state.format !== 'all') q.set('format', state.format);
        if (state.stage !== 'all') q.set('stage', state.stage);
        win.history.replaceState(null, '', win.location.pathname + (q.toString() ? '?' + q.toString() : ''));
      } catch (_) {}
    }

    function pill(txt, active, fn) {
      var b = el('button', 'jv-cat' + (active ? ' is-active' : ''), txt);
      b.type = 'button';
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.addEventListener('click', fn);
      return b;
    }

    function injectJsonLd(blocks) {
      if (!Array.isArray(blocks) || !blocks.length) return;
      var existing = document.getElementById('cso-careers-live-jsonld');
      if (existing) existing.remove();
      var sc = document.createElement('script');
      sc.id = 'cso-careers-live-jsonld';
      sc.type = 'application/ld+json';
      sc.textContent = JSON.stringify(blocks);
      document.head.appendChild(sc);
    }

    var activePillars = PILLARS.slice();
    var allInsights = null;
    var previewDraft = false;
    try { previewDraft = new URLSearchParams(win.location.search || '').get('preview') === 'draft'; } catch (_) {}

    function drawBars() {
      pillarBar.replaceChildren();
      activePillars.forEach(function (p) { pillarBar.appendChild(pill(p.icon + ' ' + p.label, state.pillar === p.key, function () { state.pillar = p.key; load(); })); });
      fmtBar.replaceChildren();
      FORMATS.forEach(function (f) { fmtBar.appendChild(pill(f.label, state.format === f.key, function () { state.format = f.key; load(); })); });
    }

    function draw() {
      grid.replaceChildren();
      if (pinnedHost) pinnedHost.replaceChildren();
      var pinned = state.items.filter(function (i) { return Number(i.is_pinned) === 1; });
      var rest = state.items.filter(function (i) { return Number(i.is_pinned) !== 1; });
      if (countPill) countPill.textContent = state.items.length + (state.items.length === 1 ? ' insight' : ' insights');
      if (pinnedHost) {
        pinnedHost.hidden = pinned.length === 0;
        if (pinned.length) {
          pinnedHost.appendChild(el('h2', 'ch-pinned-title', '📌 Pinned & Featured'));
          var strip = el('div', 'ch-pinned-strip');
          pinned.slice(0, 3).forEach(function (it) { strip.appendChild(buildCard(it, true)); });
          pinnedHost.appendChild(strip);
        }
      }
      if (!state.items.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', 'No career insights match these filters yet.'));
        emp.appendChild(el('p', 'jv-empty-sub', 'Try another pillar or format, or explore by your qualification.'));
        var cta = el('a', 'jv-btn jv-btn--primary', 'Explore by Qualification (What Can I Be?) →');
        cta.href = '/careers/by-qualification/';
        emp.appendChild(cta);
        grid.appendChild(emp);
        return;
      }
      rest.forEach(function (it) { grid.appendChild(buildCard(it, false)); });
    }

    function filterAndDraw() {
      state.items = (allInsights || []).filter(function (it) {
        if (state.pillar !== 'all' && String(it.pursuit_pillar || it.pillar_slug || '').toLowerCase() !== state.pillar) return false;
        if (state.format !== 'all' && String(it.career_format || 'guide').toLowerCase() !== state.format) return false;
        if (state.stage !== 'all' && String(it.life_stage || 'explorer').toLowerCase() !== state.stage) return false;
        return true;
      });
      grid.setAttribute('aria-busy', 'false');
      draw();
    }

    function load() {
      drawBars();
      syncUrl();
      if (allInsights !== null) {
        filterAndDraw();
        return;
      }
      grid.setAttribute('aria-busy', 'true');
      var liveUrl = '/api/public/careers-live' + (previewDraft ? '?preview=draft' : '');
      fetch(liveUrl, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (d) {
          if (d && d.ok && Array.isArray(d.insights)) {
            if (d.portalConfig && Array.isArray(d.portalConfig.pursuit_pillars)) {
              activePillars = [{ key: 'all', label: 'All', icon: '✨' }].concat(
                d.portalConfig.pursuit_pillars
                  .filter(function (p) { return p.enabled !== false; })
                  .sort(function (a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
                  .map(function (p) { return { key: p.slug, label: p.label_en, icon: p.icon || '✨' }; })
              );
              drawBars();
            }
            if (d.jsonLd) injectJsonLd(d.jsonLd);
            allInsights = d.insights;
            filterAndDraw();
            return;
          }
          var q = new URLSearchParams();
          if (state.pillar !== 'all') q.set('pillar', state.pillar);
          if (state.format !== 'all') q.set('format', state.format);
          if (state.stage !== 'all') q.set('life_stage', state.stage);
          fetch('/api/public/careers/list' + (q.toString() ? '?' + q.toString() : ''), { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : { items: [] }; })
            .catch(function () { return { items: [] }; })
            .then(function (fb) {
              state.items = (fb && Array.isArray(fb.items)) ? fb.items : [];
              grid.setAttribute('aria-busy', 'false');
              draw();
            });
        });
    }

    load();
  }

  function appendInlineBold(parent, text) {
    var parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    parts.forEach(function (part) {
      if (!part) return;
      if (part.slice(0, 2) === '**' && part.slice(-2) === '**' && part.length > 4) {
        parent.appendChild(el('strong', '', part.slice(2, -2)));
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  function renderMarkdownDom(container, rawText) {
    if (!container) return;
    var lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
    var frag = document.createDocumentFragment();
    var currentUl = null;
    function closeUl() { if (currentUl) { frag.appendChild(currentUl); currentUl = null; } }
    lines.forEach(function (rawLine) {
      var line = rawLine.trim();
      if (!line) { closeUl(); return; }
      if (line.indexOf('### ') === 0) {
        closeUl();
        var h3 = el('h3', 'cr-md-h3');
        appendInlineBold(h3, line.slice(4));
        frag.appendChild(h3);
      } else if (line.indexOf('## ') === 0 || line.indexOf('# ') === 0) {
        closeUl();
        var h2 = el('h2', 'cr-md-h2');
        appendInlineBold(h2, line.replace(/^#+\s+/, ''));
        frag.appendChild(h2);
      } else if (/^([-*•]|\d+\.)\s+/.test(line)) {
        if (!currentUl) currentUl = el('ul', 'cr-md-ul');
        var li = document.createElement('li');
        appendInlineBold(li, line.replace(/^([-*•]|\d+\.)\s+/, ''));
        currentUl.appendChild(li);
      } else {
        closeUl();
        var p = document.createElement('p');
        appendInlineBold(p, line);
        frag.appendChild(p);
      }
    });
    closeUl();
    container.replaceChildren(frag);
  }

  function mountDetailReaderEnhancements() {
    // Upgrade any legacy plain-text markdown blocks safely via DOM APIs
    var rawBlocks = document.querySelectorAll('.cr-body-text');
    for (var i = 0; i < rawBlocks.length; i += 1) {
      var raw = rawBlocks[i].textContent || '';
      if (/(^|\n)\s*(#{1,3}\s|[-*•]\s|\d+\.\s)|\*\*[^*]+\*\*/.test(raw)) {
        renderMarkdownDom(rawBlocks[i], raw);
        rawBlocks[i].classList.remove('cr-body-text');
        rawBlocks[i].classList.add('cr-body-md');
      }
    }

    // Hydrate interactive localStorage-persisted Odisha 2026 Action Checklist
    var sec = document.getElementById('action-checklist');
    var list = document.getElementById('cso-career-checklist');
    var prog = document.getElementById('cso-career-checklist-progress');
    if (!sec || !list) return;
    var slug = sec.getAttribute('data-career-slug') || (win && win.location && win.location.pathname) || 'career';
    var storeKey = 'cso_career_checklist_v1:' + slug;
    var boxes = list.querySelectorAll('input[type="checkbox"][data-step-idx]');
    var saved = {};
    try {
      var parsed = JSON.parse(win.localStorage.getItem(storeKey) || '{}');
      if (parsed && typeof parsed === 'object') saved = parsed;
    } catch (_) {}

    function syncProgress() {
      var done = 0;
      for (var j = 0; j < boxes.length; j += 1) {
        var idx = boxes[j].getAttribute('data-step-idx');
        var isOn = Boolean(boxes[j].checked);
        saved[idx] = isOn;
        if (boxes[j].parentElement) boxes[j].parentElement.classList.toggle('is-checked', isOn);
        if (isOn) done += 1;
      }
      if (prog) prog.textContent = done + ' / ' + boxes.length + ' completed';
      try { win.localStorage.setItem(storeKey, JSON.stringify(saved)); } catch (_) {}
    }

    for (var k = 0; k < boxes.length; k += 1) {
      var idxKey = boxes[k].getAttribute('data-step-idx');
      if (saved[idxKey]) boxes[k].checked = true;
      boxes[k].addEventListener('change', syncProgress);
    }
    syncProgress();
  }

  function boot() {
    mountDetailReaderEnhancements();
    mount();
  }

  return { RESERVED: RESERVED, PILLARS: PILLARS, renderMarkdownDom: renderMarkdownDom, boot: boot, buildCard: buildCard };
});

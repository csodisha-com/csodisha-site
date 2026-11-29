/**
 * v475 Career by Qualification Explorer ("What Can I Be?") — /careers/by-qualification/
 * 100% CSP-safe DOM construction (no HTML-string injection, no inline style); bilingual EN / ଓଡ଼ିଆ; 4 holistic buckets + 3-pathway comparison drawer.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOCareerQualificationV475 = api;
  if (root && root.document && !root.__CSO_CAREER_QUAL_V475_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var QUAL_LEVELS = [
    { key: '10th', en: 'Class 10th', or: 'ଦଶମ ଶ୍ରେଣୀ' },
    { key: '12th', en: '+2 / Higher Secondary', or: '+୨ / ଉଚ୍ଚ ମାଧ୍ୟମିକ' },
    { key: 'iti', en: 'ITI / Vocational', or: 'ITI / ବୃତ୍ତିମୂଳକ' },
    { key: 'diploma', en: 'Polytechnic Diploma', or: 'ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା' },
    { key: 'graduate', en: 'Graduate', or: 'ସ୍ନାତକ' },
    { key: 'postgraduate', en: 'Postgraduate & Research', or: 'ସ୍ନାତକୋତ୍ତର ଓ ଗବେଷଣା' }
  ];

  var BUCKETS = [
    { key: 'direct-roles', icon: '🛠️', en: 'Direct Roles & Creative/Technical Crafts', or: 'ସିଧାସଳଖ ନିଯୁକ୍ତି ଓ କାରିଗରୀ' },
    { key: 'higher-courses', icon: '🎓', en: 'Next-Step Courses, Degrees & Specializations', or: 'ପରବର୍ତ୍ତୀ ପାଠ୍ୟକ୍ରମ, ଡିଗ୍ରୀ ଓ ବିଶେଷଜ୍ଞତା' },
    { key: 'skills-freelance', icon: '🚀', en: 'Modern Skills, Freelancing & Entrepreneurship', or: 'ଆଧୁନିକ ଦକ୍ଷତା, ଫ୍ରିଲାନ୍ସିଂ ଓ ଉଦ୍ୟୋଗିତା' },
    { key: 'public-service', icon: '🏛️', en: 'Public Service & Competitive Gateways', or: 'ଜନସେବା ଓ ପ୍ରତିଯୋଗିତାମୂଳକ ପରୀକ୍ଷା' }
  ];

  var MAX_COMPARE = 3;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function stepsOf(raw) {
    return String(raw || '').split(/\r?\n|;\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function mount() {
    var rootEl = document.getElementById('cso-career-qual-root');
    if (!rootEl) return;
    var qualBar = rootEl.querySelector('.cq-qual-pills');
    var streamBar = rootEl.querySelector('.cq-stream-pills');
    var resultsHost = rootEl.querySelector('.cq-results');
    var tray = rootEl.querySelector('.cq-compare-tray');
    if (!qualBar || !streamBar || !resultsHost) return;

    var state = { qual: '12th', stream: '', items: [], compare: [] };
    try {
      var qp = new URLSearchParams((win && win.location && win.location.search) || '');
      var init = String(qp.get('qual') || qp.get('qualification') || '').toLowerCase();
      if (QUAL_LEVELS.some(function (q) { return q.key === init; })) state.qual = init;
    } catch (_) {}

    function pill(label, active, onClick) {
      var b = el('button', 'jv-cat' + (active ? ' is-active' : ''), label);
      b.type = 'button';
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.addEventListener('click', onClick);
      return b;
    }

    function renderQualPills() {
      qualBar.replaceChildren();
      QUAL_LEVELS.forEach(function (q) {
        qualBar.appendChild(pill(q.en + ' · ' + q.or, state.qual === q.key, function () {
          state.qual = q.key; state.stream = ''; state.compare = [];
          loadPaths();
        }));
      });
    }

    function streamsOf(items) {
      var seen = {}; var out = [];
      items.forEach(function (it) {
        var k = it.stream_key || 'any';
        if (k === 'any' || seen[k]) return;
        seen[k] = true;
        out.push({ key: k, en: it.stream_label_en || k, or: it.stream_label_or || '' });
      });
      return out;
    }

    function renderStreamPills() {
      streamBar.replaceChildren();
      var streams = streamsOf(state.items);
      streamBar.hidden = streams.length === 0;
      if (!streams.length) return;
      streamBar.appendChild(pill('Any Stream · ସମସ୍ତ ଧାରା', !state.stream, function () { state.stream = ''; renderStreamPills(); renderResults(); }));
      streams.forEach(function (s) {
        streamBar.appendChild(pill(s.en + (s.or ? ' · ' + s.or : ''), state.stream === s.key, function () { state.stream = s.key; renderStreamPills(); renderResults(); }));
      });
    }

    function visibleItems() {
      return state.items.filter(function (it) {
        if (!state.stream) return true;
        return it.stream_key === state.stream || it.stream_key === 'any';
      });
    }

    function renderTray() {
      if (!tray) return;
      tray.replaceChildren();
      tray.hidden = state.compare.length === 0;
      if (!state.compare.length) return;
      var head = el('div', 'cq-compare-head');
      head.appendChild(el('strong', '', 'Side-by-Side Comparison (' + state.compare.length + '/' + MAX_COMPARE + ')'));
      var clr = el('button', 'jv-btn', 'Clear');
      clr.type = 'button';
      clr.addEventListener('click', function () { state.compare = []; renderTray(); renderResults(); });
      head.appendChild(clr);
      tray.appendChild(head);
      var grid = el('div', 'cq-compare-grid');
      state.compare.forEach(function (id) {
        var it = state.items.filter(function (x) { return String(x.id) === id; })[0];
        if (!it) return;
        var col = el('article', 'jv-card');
        col.appendChild(el('span', 'jv-chip jv-chip--cat', it.stream_label_en || it.qual_level));
        col.appendChild(el('h3', 'jv-card-title', it.title_en));
        if (it.title_or) col.appendChild(el('p', 'jv-card-org', it.title_or));
        col.appendChild(el('p', 'jv-card-org', it.summary_en || ''));
        var ul = el('ul', 'cq-steps-list');
        stepsOf(it.next_steps_en).slice(0, 4).forEach(function (s) { ul.appendChild(el('li', '', s)); });
        col.appendChild(ul);
        if (it.skills_tags) col.appendChild(el('p', 'cq-skills', '🏷 ' + it.skills_tags));
        var rm = el('button', 'jv-btn', 'Remove');
        rm.type = 'button';
        rm.addEventListener('click', function () {
          state.compare = state.compare.filter(function (x) { return x !== id; });
          renderTray(); renderResults();
        });
        col.appendChild(rm);
        grid.appendChild(col);
      });
      tray.appendChild(grid);
    }

    function card(it) {
      var c = el('article', 'jv-card cq-path-card');
      var top = el('div', 'jv-card-top');
      top.appendChild(el('span', 'jv-chip jv-chip--cat', it.stream_label_en || 'Any Stream'));
      if (it.related_pillar) top.appendChild(el('span', 'jv-chip', it.related_pillar));
      c.appendChild(top);
      c.appendChild(el('h3', 'jv-card-title', it.title_en));
      if (it.title_or) c.appendChild(el('p', 'cq-title-or', it.title_or));
      if (it.summary_en) c.appendChild(el('p', 'jv-card-org', it.summary_en));
      if (it.summary_or) c.appendChild(el('p', 'cq-summary-or', it.summary_or));
      var steps = stepsOf(it.next_steps_en);
      if (steps.length) {
        c.appendChild(el('strong', 'cq-steps-h', 'Next steps · ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ'));
        var ul = el('ul', 'cq-steps-list');
        steps.slice(0, 4).forEach(function (s) { ul.appendChild(el('li', '', s)); });
        c.appendChild(ul);
      }
      if (it.next_steps_or) c.appendChild(el('p', 'cq-summary-or', it.next_steps_or));
      if (it.skills_tags) c.appendChild(el('p', 'cq-skills', '🏷 ' + it.skills_tags));

      var foot = el('div', 'jv-card-foot');
      var sid = String(it.id);
      var on = state.compare.indexOf(sid) !== -1;
      var cmp = el('button', 'jv-btn' + (on ? ' jv-btn--primary' : ''), on ? '✓ Comparing' : '+ Compare (up to 3)');
      cmp.type = 'button';
      cmp.addEventListener('click', function () {
        if (state.compare.indexOf(sid) !== -1) state.compare = state.compare.filter(function (x) { return x !== sid; });
        else if (state.compare.length < MAX_COMPARE) state.compare.push(sid);
        renderTray(); renderResults();
      });
      foot.appendChild(cmp);
      var ins = el('a', 'jv-btn', 'Career Insights →');
      ins.href = '/careers/?pillar=' + encodeURIComponent(it.related_pillar || 'discovery');
      foot.appendChild(ins);
      var jobs = el('a', 'jv-btn', 'Live Jobs →');
      jobs.href = '/jobs/' + (it.job_qual_filter ? '?qualification=' + encodeURIComponent(it.job_qual_filter) : '');
      foot.appendChild(jobs);
      var ex = el('a', 'jv-btn', 'Exam Updates →');
      ex.href = '/exam-updates/';
      foot.appendChild(ex);
      c.appendChild(foot);
      return c;
    }

    function renderResults() {
      resultsHost.replaceChildren();
      var list = visibleItems();
      if (!list.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', 'No pathways published for this selection yet.'));
        var cta = el('a', 'jv-btn jv-btn--primary', 'Browse All Career Insights →');
        cta.href = '/careers/';
        emp.appendChild(cta);
        resultsHost.appendChild(emp);
        return;
      }
      BUCKETS.forEach(function (b) {
        var rows = list.filter(function (it) { return it.pathway_bucket === b.key; });
        if (!rows.length) return;
        var sec = el('section', 'cq-bucket-sec');
        sec.setAttribute('data-bucket', b.key);
        sec.appendChild(el('h2', 'cq-bucket-title', b.icon + ' ' + b.en + ' · ' + b.or));
        var grid = el('div', 'jv-grid');
        rows.forEach(function (it) { grid.appendChild(card(it)); });
        sec.appendChild(grid);
        resultsHost.appendChild(sec);
      });
    }

    function loadPaths() {
      renderQualPills();
      renderTray();
      resultsHost.replaceChildren(el('p', 'jv-empty-sub', 'Loading career pathways…'));
      fetch('/api/public/careers/qualification-paths?qual_level=' + encodeURIComponent(state.qual), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : { items: [] }; })
        .catch(function () { return { items: [] }; })
        .then(function (d) {
          state.items = (d && Array.isArray(d.items)) ? d.items : [];
          renderStreamPills();
          renderResults();
        });
    }

    loadPaths();
  }

  return { QUAL_LEVELS: QUAL_LEVELS, BUCKETS: BUCKETS, boot: mount };
});

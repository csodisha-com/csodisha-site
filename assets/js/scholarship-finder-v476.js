/**
 * v476 Dedicated Odisha Scholarship Finder (AY 2026-27) — /schemes/scholarship-finder/
 * Backed by live D1 GET /api/public/schemes-hub/finder-rules?type=scholarship.
 * Features bilingual EN / ଓଡ଼ିଆ results, .ics deadline export (per scholarship & combined AY 2026-27 calendar),
 * and direct links to verified /schemes/<slug> guides and official OSSP / NSP portals.
 * Strict CSP: DOM APIs only, zero innerHTML, zero .style.*
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOScholarshipFinderV476 = api;
  if (root && root.document && !root.__CSO_SCHOLARSHIP_FINDER_V476_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var CATEGORIES = [
    { key: 'all', en: 'All Categories', or: 'ସମସ୍ତ ବର୍ଗ' },
    { key: 'st', en: 'ST', or: 'ST (ଅନୁସୂଚିତ ଜନଜାତି)' },
    { key: 'sc', en: 'SC', or: 'SC (ଅନୁସୂଚିତ ଜାତି)' },
    { key: 'obc-sebc', en: 'OBC / SEBC', or: 'OBC / SEBC' },
    { key: 'ebc', en: 'EBC / Economically Backward', or: 'EBC / ଆର୍ଥିକ ପଛୁଆ' },
    { key: 'general', en: 'General / UR', or: 'ସାଧାରଣ / UR' }
  ];

  var COURSES = [
    { key: 'all', en: 'All Course Levels', or: 'ସମସ୍ତ ପାଠ୍ୟକ୍ରମ' },
    { key: 'class-9-10', en: 'Class 9 – 10 (Pre-Matric)', or: 'ନବମ – ଦଶମ ଶ୍ରେଣୀ' },
    { key: 'plus-2', en: '+2 / Higher Secondary', or: '+୨ / ଉଚ୍ଚ ମାଧ୍ୟମିକ' },
    { key: 'ug', en: 'Undergraduate (+3 / B.A. / B.Sc. / B.Com)', or: 'ସ୍ନାତକ (+୩ / UG)' },
    { key: 'technical', en: 'ITI / Polytechnic / B.Tech / Medical / Professional', or: 'ITI / ଡିପ୍ଲୋମା / B.Tech / ବୈଷୟିକ' },
    { key: 'pg', en: 'Postgraduate (PG / M.A. / M.Sc. / M.Tech)', or: 'ସ୍ନାତକୋତ୍ତର (PG)' }
  ];

  var INCOMES = [
    { key: 'any', en: 'Any Annual Family Income', or: 'ଯେକୌଣସି ବାର୍ଷିକ ଆୟ' },
    { key: '250000', en: 'Up to ₹2.50 Lakh (OSSP Post/Pre-Matric & GSSY)', or: '₹୨.୫୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '450000', en: 'Up to ₹4.50 Lakh (NSP Central Sector)', or: '₹୪.୫୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '800000', en: 'Up to ₹8.00 Lakh (e-Medhabruti)', or: '₹୮.୦୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '1000000', en: 'Above ₹8.00 Lakh (Farmer / Worker / Merit)', or: '₹୮.୦୦ ଲକ୍ଷରୁ ଅଧିକ' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function formatIcsDate(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '20261231';
    return m[1] + m[2] + m[3];
  }

  function escapeIcsText(raw) {
    return String(raw || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  function buildIcsContent(events) {
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Common Sense Odisha//Scholarship Deadlines AY 2026-27//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];
    (events || []).forEach(function (ev, idx) {
      var dt = formatIcsDate(ev.deadline_iso);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:cso-sch-' + (ev.rule_code || idx) + '@csodisha.com');
      lines.push('DTSTAMP:20261129T000000Z');
      lines.push('DTSTART;VALUE=DATE:' + dt);
      lines.push('SUMMARY:' + escapeIcsText('Deadline: ' + (ev.title_en || 'Odisha Scholarship')));
      lines.push('DESCRIPTION:' + escapeIcsText((ev.benefit_en || '') + ' | Official Portal: ' + (ev.official_url || 'https://scholarship.odisha.gov.in/')));
      lines.push('URL:' + (ev.official_url || 'https://csodisha.com/schemes/scholarship-finder/'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  function downloadIcs(filename, events) {
    if (!win || !win.Blob || !win.URL) return;
    var ics = buildIcsContent(events);
    var blob = new win.Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = win.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { win.URL.revokeObjectURL(url); } catch (_) {} }, 1500);
  }

  function filterScholarships(rules, prefs) {
    var cat = prefs.category || 'all';
    var course = prefs.course || 'all';
    var inc = prefs.income && prefs.income !== 'any' ? Number(prefs.income) : null;
    return (rules || []).filter(function (r) {
      if (cat !== 'all' && r.social_categories && r.social_categories !== 'all') {
        var cats = String(r.social_categories).toLowerCase().split(',').map(function (x) { return x.trim(); });
        if (cats.indexOf('all') === -1 && cats.indexOf(cat) === -1) return false;
      }
      if (course !== 'all' && r.course_levels && r.course_levels !== 'all') {
        var lvls = String(r.course_levels).toLowerCase().split(',').map(function (x) { return x.trim(); });
        if (lvls.indexOf('all') === -1 && lvls.indexOf(course) === -1) return false;
      }
      if (inc && r.max_income_inr && Number(r.max_income_inr) > 0) {
        if (inc > Number(r.max_income_inr)) return false;
      }
      return true;
    });
  }

  function mount() {
    var rootEl = document.getElementById('cso-scholarship-finder-root');
    if (!rootEl) return;
    var ctrlHost = rootEl.querySelector('.sf-controls');
    var outHost = rootEl.querySelector('.sf-results');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!ctrlHost || !outHost) return;

    var state = { lang: 'en', category: 'all', course: 'all', income: 'any', rules: [] };

    function renderControls() {
      ctrlHost.replaceChildren();
      var grid = el('div', 'sf-controls-grid');

      function mkSel(id, lbl, list, val, onChange) {
        var f = el('div', 'sf-field');
        var l = el('label', '', lbl); l.setAttribute('for', id);
        var s = el('select', ''); s.id = id;
        list.forEach(function (it) {
          var o = el('option', '', state.lang === 'or' ? it.or : it.en);
          o.value = it.key;
          s.appendChild(o);
        });
        s.value = val;
        s.addEventListener('change', function () { onChange(s.value); drawResults(); });
        f.append(l, s);
        return f;
      }

      grid.appendChild(mkSel('sfCat', state.lang === 'or' ? '୧. ସାମାଜିକ ବର୍ଗ' : '1. Student Social Category', CATEGORIES, state.category, function (v) { state.category = v; }));
      grid.appendChild(mkSel('sfCourse', state.lang === 'or' ? '୨. ବର୍ତ୍ତମାନର ପାଠ୍ୟକ୍ରମ' : '2. Current Course / Class Level', COURSES, state.course, function (v) { state.course = v; }));
      grid.appendChild(mkSel('sfInc', state.lang === 'or' ? '୩. ବାର୍ଷିକ ପାରିବାରିକ ଆୟ' : '3. Annual Family Income', INCOMES, state.income, function (v) { state.income = v; }));
      ctrlHost.appendChild(grid);

      var bar = el('div', 'sf-toolbar');
      var langWrap = el('div', 'sf-lang-toggle');
      var btnEn = el('button', 'jv-cat' + (state.lang === 'en' ? ' is-active' : ''), 'English');
      btnEn.type = 'button';
      btnEn.addEventListener('click', function () { state.lang = 'en'; renderControls(); drawResults(); });
      var btnOr = el('button', 'jv-cat' + (state.lang === 'or' ? ' is-active' : ''), 'ଓଡ଼ିଆ');
      btnOr.type = 'button';
      btnOr.addEventListener('click', function () { state.lang = 'or'; renderControls(); drawResults(); });
      langWrap.append(btnEn, btnOr);

      var rightActs = el('div', 'sf-lang-toggle');
      var exportAllBtn = el('button', 'jv-btn jv-btn--primary', state.lang === 'or' ? '📅 ସମସ୍ତ ଶେଷ ତାରିଖ ଡାଉନଲୋଡ୍ (.ics)' : '📅 Export Matching Deadlines (.ics)');
      exportAllBtn.type = 'button';
      exportAllBtn.addEventListener('click', function () {
        var matched = filterScholarships(state.rules, state).filter(function (x) { return Boolean(x.deadline_iso); });
        if (matched.length) downloadIcs('odisha-scholarships-ay-2026-27.ics', matched);
      });
      var resetBtn = el('button', 'jv-btn', state.lang === 'or' ? '↻ ରିସେଟ୍' : '↻ Reset');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        state.category = 'all'; state.course = 'all'; state.income = 'any';
        renderControls(); drawResults();
      });
      rightActs.append(exportAllBtn, resetBtn);
      bar.append(langWrap, rightActs);
      ctrlHost.appendChild(bar);
    }

    function drawResults() {
      outHost.replaceChildren();
      var list = filterScholarships(state.rules, state);
      if (countPill) {
        countPill.textContent = list.length + (state.lang === 'or' ? ' ଛାତ୍ରବୃତ୍ତି (AY 2026–27)' : (list.length === 1 ? ' scholarship (AY 2026–27)' : ' scholarships (AY 2026–27)'));
      }
      if (!list.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', state.lang === 'or' ? 'ଏହି ଫିଲ୍ଟର୍ ପାଇଁ କୌଣସି ଛାତ୍ରବୃତ୍ତି ମିଳିଲା ନାହିଁ।' : 'No AY 2026–27 scholarships match these criteria.'));
        emp.appendChild(el('p', 'jv-empty-sub', state.lang === 'or' ? 'ସମସ୍ତ ପାଠ୍ୟକ୍ରମ କିମ୍ବା ବର୍ଗ ଦେଖନ୍ତୁ।' : 'Try selecting "All Categories" or check general welfare schemes.'));
        var back = el('a', 'jv-btn jv-btn--primary', 'Check General Welfare Eligibility →');
        back.href = '/schemes/eligibility-checker/';
        emp.appendChild(back);
        outHost.appendChild(emp);
        return;
      }

      var grid = el('div', 'sf-result-grid');
      list.forEach(function (r) {
        var card = el('article', 'sf-card sf-card--match');
        var top = el('div', 'sh-card-top');
        top.appendChild(el('span', 'jv-chip sh-chip-govt', r.govt_level === 'central' ? 'Central (NSP)' : 'Odisha (OSSP)'));
        top.appendChild(el('span', 'jv-chip', r.academic_year || 'AY 2026–27'));
        if (r.deadline_iso) top.appendChild(el('span', 'sf-deadline-pill', '⏰ Target: ' + r.deadline_iso));
        card.appendChild(top);

        var title = state.lang === 'or' && r.title_or ? r.title_or : r.title_en;
        card.appendChild(el('h3', 'jv-card-title', title));
        if (state.lang === 'en' && r.title_or) card.appendChild(el('p', 'sh-title-or', r.title_or));

        var hl = el('div', 'sh-highlights');
        var c1 = el('div', 'sh-hl-cell');
        c1.appendChild(el('span', 'sh-hl-k', state.lang === 'or' ? 'ବୃତ୍ତି ରାଶି' : 'Scholarship Payout'));
        c1.appendChild(el('span', 'sh-hl-v', (state.lang === 'or' && r.benefit_or) ? r.benefit_or : (r.benefit_en || 'Direct DBT Aid')));
        var c2 = el('div', 'sh-hl-cell');
        c2.appendChild(el('span', 'sh-hl-k', state.lang === 'or' ? 'ଆବେଦନ ଅବଧି' : 'AY 2026–27 Window'));
        c2.appendChild(el('span', 'sh-hl-v', (state.lang === 'or' && r.window_label_or) ? r.window_label_or : (r.window_label_en || 'Active Window')));
        hl.append(c1, c2);
        card.appendChild(hl);

        card.appendChild(el('p', 'sh-summary', (state.lang === 'or' && r.eligibility_or) ? r.eligibility_or : (r.eligibility_en || '')));
        if (r.stackable_note) card.appendChild(el('p', 'sf-stack-note', 'ℹ ' + r.stackable_note));

        var foot = el('div', 'sf-card-foot');
        if (r.guide_url) {
          var gLink = el('a', 'jv-btn jv-btn--primary', state.lang === 'or' ? 'ସମ୍ପୂର୍ଣ୍ଣ ଗାଇଡ୍ →' : 'Eligibility & Docs →');
          gLink.href = r.guide_url;
          foot.appendChild(gLink);
        }
        if (r.deadline_iso) {
          var icsBtn = el('button', 'jv-btn', '📅 Reminder (.ics)');
          icsBtn.type = 'button';
          icsBtn.addEventListener('click', function () {
            downloadIcs((r.rule_code || 'scholarship') + '.ics', [r]);
          });
          foot.appendChild(icsBtn);
        }
        if (r.official_url) {
          var oLink = el('a', 'jv-btn', state.lang === 'or' ? 'ସରକାରୀ ପୋର୍ଟାଲ୍ ↗' : 'Official Portal ↗');
          oLink.href = r.official_url;
          oLink.target = '_blank';
          oLink.rel = 'noopener noreferrer';
          foot.appendChild(oLink);
        }
        card.appendChild(foot);
        grid.appendChild(card);
      });
      outHost.appendChild(grid);
    }

    renderControls();
    outHost.setAttribute('aria-busy', 'true');
    var previewDraft = false;
    try { previewDraft = new URLSearchParams((win && win.location && win.location.search) || '').get('preview') === 'draft'; } catch (_) {}
    fetch('/api/public/schemes-live' + (previewDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (live) {
        if (live && live.ok && Array.isArray(live.catalogRules)) {
          state.rules = live.catalogRules.filter(function (x) { return x.finder_type === 'scholarship'; });
          outHost.setAttribute('aria-busy', 'false');
          drawResults();
          return;
        }
        fetch('/api/public/schemes-hub/finder-rules?type=scholarship', { credentials: 'same-origin' })
          .then(function (r) { return r.ok ? r.json() : { rules: [] }; })
          .catch(function () { return { rules: [] }; })
          .then(function (d) {
            state.rules = (d && Array.isArray(d.rules)) ? d.rules : [];
            outHost.setAttribute('aria-busy', 'false');
            drawResults();
          });
      });
  }

  return {
    CATEGORIES: CATEGORIES,
    COURSES: COURSES,
    INCOMES: INCOMES,
    filterScholarships: filterScholarships,
    buildIcsContent: buildIcsContent,
    boot: mount
  };
});

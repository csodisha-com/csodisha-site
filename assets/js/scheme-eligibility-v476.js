/**
 * v476 Dedicated Scheme Eligibility Checker — /schemes/eligibility-checker/
 * Backed by live D1 GET /api/public/schemes-hub/finder-rules?type=eligibility with bilingual EN / ଓଡ଼ିଆ toggle.
 * Strict CSP: DOM APIs only, zero innerHTML, zero .style.*
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOSchemeEligibilityV476 = api;
  if (root && root.document && !root.__CSO_SCHEME_ELIG_V476_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var PROFILES = [
    { key: 'all', en: 'All Citizens / Families', or: 'ସମସ୍ତ ନାଗରିକ / ପରିବାର' },
    { key: 'women', en: 'Women (21–60 yrs)', or: 'ମହିଳା (୨୧–୬୦ ବର୍ଷ)' },
    { key: 'students', en: 'Students (+2 / UG / PG / Tech)', or: 'ଛାତ୍ରଛାତ୍ରୀ (+୨ / UG / PG)' },
    { key: 'farmers', en: 'Farmers & Landless Agri Households', or: 'କୃଷକ ଓ ଭୂମିହୀନ କୃଷି ପରିବାର' },
    { key: 'senior-pwbd', en: 'Senior Citizens / Widows / PwBD', or: 'ବରିଷ୍ଠ ନାଗରିକ / ବିଧବା / ଦିବ୍ୟାଙ୍ଗ' },
    { key: 'entrepreneurs', en: 'Youth / Startups / MSME Founders', or: 'ଯୁବ / ଷ୍ଟାର୍ଟଅପ୍ / MSME ଉଦ୍ୟୋଗୀ' }
  ];

  var CATEGORIES = [
    { key: 'all', en: 'All Social Categories', or: 'ସମସ୍ତ ବର୍ଗ' },
    { key: 'general', en: 'General / UR', or: 'ସାଧାରଣ / UR' },
    { key: 'sebc', en: 'OBC / SEBC', or: 'OBC / SEBC' },
    { key: 'sc', en: 'SC', or: 'SC (ଅନୁସୂଚିତ ଜାତି)' },
    { key: 'st', en: 'ST', or: 'ST (ଅନୁସୂଚିତ ଜନଜାତି)' },
    { key: 'ews_nfsa', en: 'NFSA / SFSS Ration Card / EWS', or: 'NFSA / SFSS ରାସନ କାର୍ଡ / EWS' }
  ];

  var INCOMES = [
    { key: 'any', max: null, en: 'Any Annual Family Income', or: 'ଯେକୌଣସି ବାର୍ଷିକ ଆୟ' },
    { key: '100000', max: 100000, en: 'Up to ₹1.00 Lakh (BPL / Antyodaya)', or: '₹୧.୦୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '250000', max: 250000, en: 'Up to ₹2.50 Lakh (Subhadra / OSSP / NFSA)', or: '₹୨.୫୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '600000', max: 600000, en: 'Up to ₹6.00 Lakh', or: '₹୬.୦୦ ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ' },
    { key: '1000000', max: 1000000, en: 'Above ₹6.00 Lakh (No-Cap Schemes)', or: '₹୬.୦୦ ଲକ୍ଷରୁ ଅଧିକ' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function filterRules(rules, prefs) {
    var prof = prefs.profile || 'all';
    var cat = prefs.category || 'all';
    var incomeNum = prefs.income && prefs.income !== 'any' ? Number(prefs.income) : null;
    var ageNum = prefs.age ? Number(prefs.age) : null;
    var q = String(prefs.q || '').trim().toLowerCase();

    return (rules || []).filter(function (r) {
      if (prof !== 'all') {
        if (r.beneficiary_group && r.beneficiary_group !== 'all-citizens' && r.beneficiary_group !== prof) return false;
      }
      if (cat !== 'all' && r.social_categories && r.social_categories !== 'all') {
        var allowed = String(r.social_categories).toLowerCase().split(',').map(function (x) { return x.trim(); });
        if (allowed.indexOf('all') === -1 && allowed.indexOf(cat) === -1) return false;
      }
      if (incomeNum && r.max_income_inr && Number(r.max_income_inr) > 0) {
        if (incomeNum > Number(r.max_income_inr)) return false;
      }
      if (ageNum && !isNaN(ageNum)) {
        if (r.min_age && ageNum < Number(r.min_age)) return false;
        if (r.max_age && ageNum > Number(r.max_age)) return false;
      }
      if (q) {
        var hay = (r.title_en + ' ' + (r.title_or || '') + ' ' + (r.benefit_en || '') + ' ' + (r.eligibility_en || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function mount() {
    var rootEl = document.getElementById('cso-scheme-elig-root');
    if (!rootEl) return;
    var ctrlHost = rootEl.querySelector('.se-controls');
    var outHost = rootEl.querySelector('.se-results');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!ctrlHost || !outHost) return;

    var state = { lang: 'en', profile: 'all', category: 'all', income: 'any', age: '', q: '', rules: [] };

    function renderControls() {
      ctrlHost.replaceChildren();
      var grid = el('div', 'sf-controls-grid');

      function mkSelect(id, lbl, list, val, onChange) {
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

      grid.appendChild(mkSelect('seProf', state.lang === 'or' ? '୧. ହିତାଧିକାରୀ ପ୍ରୋଫାଇଲ୍' : '1. Applicant Profile', PROFILES, state.profile, function (v) { state.profile = v; }));
      grid.appendChild(mkSelect('seCat', state.lang === 'or' ? '୨. ସାମାଜିକ ବର୍ଗ' : '2. Social Category / Ration Card', CATEGORIES, state.category, function (v) { state.category = v; }));
      grid.appendChild(mkSelect('seInc', state.lang === 'or' ? '୩. ବାର୍ଷିକ ପାରିବାରିକ ଆୟ' : '3. Annual Family Income', INCOMES, state.income, function (v) { state.income = v; }));

      var ageF = el('div', 'sf-field');
      var ageL = el('label', '', state.lang === 'or' ? '୪. ବୟସ (ଇଚ୍ଛାଧୀନ)' : '4. Age in Years (Optional)');
      ageL.setAttribute('for', 'seAge');
      var ageIn = el('input', ''); ageIn.id = 'seAge'; ageIn.type = 'number'; ageIn.min = '1'; ageIn.max = '100';
      ageIn.placeholder = state.lang === 'or' ? 'ଉଦାହରଣ: 28' : 'e.g. 28';
      ageIn.value = state.age;
      ageIn.addEventListener('input', function () { state.age = ageIn.value.trim(); drawResults(); });
      ageF.append(ageL, ageIn);
      grid.appendChild(ageF);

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

      var resetBtn = el('button', 'jv-btn', state.lang === 'or' ? '↻ ଫିଲ୍ଟର୍ ରିସେଟ୍ କରନ୍ତୁ' : '↻ Reset Filters');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        state.profile = 'all'; state.category = 'all'; state.income = 'any'; state.age = ''; state.q = '';
        renderControls(); drawResults();
      });
      bar.append(langWrap, resetBtn);
      ctrlHost.appendChild(bar);
    }

    function drawResults() {
      outHost.replaceChildren();
      var list = filterRules(state.rules, state);
      if (countPill) {
        countPill.textContent = list.length + (state.lang === 'or' ? ' ଯୋଗ୍ୟ ଯୋଜନା' : (list.length === 1 ? ' matching scheme' : ' matching schemes'));
      }
      if (!list.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', state.lang === 'or' ? 'ଆପଣଙ୍କ ପ୍ରୋଫାଇଲ୍ ସହିତ କୌଣସି ଯୋଜନା ମିଳିଲା ନାହିଁ।' : 'No welfare schemes match this exact combination.'));
        emp.appendChild(el('p', 'jv-empty-sub', state.lang === 'or' ? 'ଆୟ ସୀମା କିମ୍ବା ବର୍ଗ ପରିବର୍ତ୍ତନ କରନ୍ତୁ କିମ୍ବା ଛାତ୍ରବୃତ୍ତି ଖୋଜାଳି ଦେଖନ୍ତୁ।' : 'Try relaxing the income bracket or explore the AY 2026–27 Scholarship Finder.'));
        var link = el('a', 'jv-btn jv-btn--primary', 'Open Scholarship Finder →');
        link.href = '/schemes/scholarship-finder/';
        emp.appendChild(link);
        outHost.appendChild(emp);
        return;
      }

      var grid = el('div', 'sf-result-grid');
      list.forEach(function (r) {
        var card = el('article', 'sf-card sf-card--match');
        var top = el('div', 'sh-card-top');
        top.appendChild(el('span', 'jv-chip sh-chip-biling', state.lang === 'or' ? '✓ ସମ୍ଭାବ୍ୟ ଯୋଗ୍ୟ' : '✓ Likely Eligible'));
        top.appendChild(el('span', 'jv-chip sh-chip-govt', r.govt_level === 'central' ? 'Central' : (r.govt_level === 'joint' ? 'State + Central' : 'Odisha State')));
        card.appendChild(top);

        var title = state.lang === 'or' && r.title_or ? r.title_or : r.title_en;
        var h3 = el('h3', 'jv-card-title', title);
        card.appendChild(h3);
        if (state.lang === 'en' && r.title_or) card.appendChild(el('p', 'sh-title-or', r.title_or));

        var hl = el('div', 'sh-highlights');
        var c1 = el('div', 'sh-hl-cell');
        c1.appendChild(el('span', 'sh-hl-k', state.lang === 'or' ? 'ଆର୍ଥିକ ସହାୟତା' : 'Financial Benefit'));
        c1.appendChild(el('span', 'sh-hl-v', (state.lang === 'or' && r.benefit_or) ? r.benefit_or : (r.benefit_en || 'Verified Govt. Benefit')));
        var c2 = el('div', 'sh-hl-cell');
        c2.appendChild(el('span', 'sh-hl-k', state.lang === 'or' ? 'ଆବେଦନ ସୂଚନା' : 'Application Window'));
        c2.appendChild(el('span', 'sh-hl-v', (state.lang === 'or' && r.window_label_or) ? r.window_label_or : (r.window_label_en || 'Open Online')));
        hl.append(c1, c2);
        card.appendChild(hl);

        card.appendChild(el('p', 'sh-summary', (state.lang === 'or' && r.eligibility_or) ? r.eligibility_or : (r.eligibility_en || '')));
        if (r.stackable_note) card.appendChild(el('p', 'sf-stack-note', 'ℹ ' + r.stackable_note));

        var foot = el('div', 'sf-card-foot');
        if (r.guide_url) {
          var gLink = el('a', 'jv-btn jv-btn--primary', state.lang === 'or' ? 'ଯୋଗ୍ୟତା ଓ କାଗଜପତ୍ର →' : 'Verified Guide & Docs →');
          gLink.href = r.guide_url;
          foot.appendChild(gLink);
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
          state.rules = live.catalogRules.filter(function (x) { return x.finder_type !== 'scholarship'; });
          outHost.setAttribute('aria-busy', 'false');
          drawResults();
          return;
        }
        fetch('/api/public/schemes-hub/finder-rules?type=eligibility', { credentials: 'same-origin' })
          .then(function (r) { return r.ok ? r.json() : { rules: [] }; })
          .catch(function () { return { rules: [] }; })
          .then(function (d) {
            state.rules = (d && Array.isArray(d.rules)) ? d.rules : [];
            outHost.setAttribute('aria-busy', 'false');
            drawResults();
          });
      });
  }

  return { PROFILES: PROFILES, CATEGORIES: CATEGORIES, INCOMES: INCOMES, filterRules: filterRules, boot: mount };
});

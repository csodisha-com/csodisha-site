/**
 * v476 Unstacked Schemes & Benefits Hub — /schemes/
 * Strict CSP: DOM APIs only (createElement / textContent / replaceChildren), zero innerHTML, zero .style.*
 * Hydrates from GET /api/public/schemes-hub/list.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOSchemesHubV476 = api;
  if (root && root.document && !root.__CSO_SCHEMES_HUB_V476_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var RESERVED = [
    'eligibility-checker', 'scholarship-finder',
    'women-welfare', 'education-scholarships', 'agriculture-livelihoods',
    'health-housing-protection', 'skill-startup-msme', 'citizen-services', 'central-govt'
  ];

  var DOMAINS = [
    { key: 'all', label: 'All Schemes', or: 'ସମସ୍ତ ଯୋଜନା', icon: '🏛️' },
    { key: 'women-welfare', label: 'Women & Social Welfare', or: 'ମହିଳା ଓ ସାମାଜିକ କଲ୍ୟାଣ', icon: '👩' },
    { key: 'education-scholarships', label: 'Education & Scholarships', or: 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', icon: '🎓' },
    { key: 'agriculture-livelihoods', label: 'Agriculture & Farmers', or: 'କୃଷି ଓ କୃଷକ', icon: '🌾' },
    { key: 'health-housing-protection', label: 'Health, Housing & Protection', or: 'ସ୍ୱାସ୍ଥ୍ୟ, ଗୃହ ଓ ସୁରକ୍ଷା', icon: '🏥' },
    { key: 'skill-startup-msme', label: 'Skill, Startup & MSME', or: 'ଦକ୍ଷତା, ଷ୍ଟାର୍ଟଅପ୍ ଓ MSME', icon: '🚀' },
    { key: 'citizen-services', label: 'Citizen Services & e-District', or: 'ନାଗରିକ ସେବା ଓ ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ', icon: '🪪' },
    { key: 'central-govt', label: 'Central & National', or: 'କେନ୍ଦ୍ର ଓ ଜାତୀୟ', icon: '🇮🇳' }
  ];

  var BENEFICIARIES = [
    { key: 'all-citizens', label: 'All Citizens', or: 'ସମସ୍ତ ନାଗରିକ' },
    { key: 'students', label: 'Students', or: 'ଛାତ୍ରଛାତ୍ରୀ' },
    { key: 'women', label: 'Women', or: 'ମହିଳା' },
    { key: 'farmers', label: 'Farmers', or: 'କୃଷକ' },
    { key: 'senior-pwbd', label: 'Senior Citizens / PwBD', or: 'ବରିଷ୍ଠ ନାଗରିକ / ଦିବ୍ୟାଙ୍ଗ' },
    { key: 'entrepreneurs', label: 'Entrepreneurs', or: 'ଉଦ୍ୟୋଗୀ' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function domainInfo(key) {
    for (var i = 0; i < DOMAINS.length; i += 1) {
      if (DOMAINS[i].key === key) return DOMAINS[i];
    }
    return DOMAINS[0];
  }

  function govtBadgeText(level) {
    var l = String(level || 'state').toLowerCase();
    if (l === 'central') return 'Central';
    if (l === 'joint') return 'State + Central';
    return 'State';
  }

  function safeHref(slug) {
    var s = String(slug || '').trim().toLowerCase();
    if (!s || RESERVED.indexOf(s) !== -1) return '/schemes/';
    return '/schemes/' + encodeURIComponent(slug);
  }

  function buildCard(it) {
    var card = el('article', 'sh-card' + (Number(it.is_featured) === 1 ? ' sh-card--featured' : ''));
    card.setAttribute('data-domain', it.scheme_domain || 'women-welfare');
    card.setAttribute('data-govt-level', it.govt_level || 'state');

    var top = el('div', 'sh-card-top');
    var dm = domainInfo(it.scheme_domain);
    top.appendChild(el('span', 'jv-chip jv-chip--cat', dm.icon + ' ' + dm.label));
    top.appendChild(el('span', 'jv-chip sh-chip-govt', govtBadgeText(it.govt_level)));
    top.appendChild(el('span', 'jv-chip sh-chip-biling', it.title_or ? 'EN · ଓଡ଼ିଆ' : 'EN'));
    card.appendChild(top);

    var h = el('h3', 'jv-card-title sh-clamp-2');
    var a = el('a', 'sh-title-link', it.title_en || it.slug);
    a.href = safeHref(it.slug);
    h.appendChild(a);
    card.appendChild(h);

    if (it.title_or) card.appendChild(el('p', 'sh-title-or sh-clamp-2', it.title_or));
    if (it.summary_en) card.appendChild(el('p', 'sh-summary sh-clamp-2', it.summary_en));

    var hl = el('div', 'sh-highlights');
    var c1 = el('div', 'sh-hl-cell');
    c1.appendChild(el('span', 'sh-hl-k', 'Financial Benefit / Cover'));
    c1.appendChild(el('span', 'sh-hl-v', it.benefit_summary_en || 'Verified Welfare Benefit'));
    var c2 = el('div', 'sh-hl-cell');
    c2.appendChild(el('span', 'sh-hl-k', 'Income / Eligibility Ceiling'));
    c2.appendChild(el('span', 'sh-hl-v', it.income_ceiling_en || 'As per official norms'));
    hl.append(c1, c2);
    card.appendChild(hl);

    var foot = el('div', 'sh-card-foot');
    var guideBtn = el('a', 'jv-btn jv-btn--primary', 'Eligibility & Docs →');
    guideBtn.href = safeHref(it.slug);
    foot.appendChild(guideBtn);

    if (it.official_apply_url || it.official_portal_url) {
      var offBtn = el('a', 'jv-btn', 'Official Portal ↗');
      offBtn.href = it.official_apply_url || it.official_portal_url;
      offBtn.target = '_blank';
      offBtn.rel = 'noopener noreferrer';
      foot.appendChild(offBtn);
    } else {
      var chkBtn = el('a', 'jv-btn', 'Check Eligibility →');
      chkBtn.href = '/schemes/eligibility-checker/';
      foot.appendChild(chkBtn);
    }
    card.appendChild(foot);
    return card;
  }

  function mount() {
    var rootEl = document.getElementById('cso-schemes-hub-root');
    if (!rootEl) return;
    var domainBar = rootEl.querySelector('.sh-domains');
    var benSel = rootEl.querySelector('.sh-select');
    var grid = rootEl.querySelector('.sh-grid');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!domainBar || !benSel || !grid) return;

    var state = { domain: 'all', beneficiary: 'all-citizens', items: [], counts: {} };
    try {
      var qp = new URLSearchParams(win.location.search || '');
      var legacySlug = qp.get('slug');
      if (legacySlug && RESERVED.indexOf(legacySlug.toLowerCase()) === -1 && /^[a-z0-9-]+$/i.test(legacySlug)) {
        win.location.replace('/schemes/' + encodeURIComponent(legacySlug));
        return;
      }
      var dParam = String(qp.get('domain') || '').toLowerCase();
      if (DOMAINS.some(function (x) { return x.key === dParam; })) state.domain = dParam;
      var bParam = String(qp.get('beneficiary') || '').toLowerCase();
      if (BENEFICIARIES.some(function (x) { return x.key === bParam; })) state.beneficiary = bParam;
    } catch (_) {}

    benSel.replaceChildren();
    BENEFICIARIES.forEach(function (b) {
      var opt = el('option', '', b.label);
      opt.value = b.key;
      benSel.appendChild(opt);
    });
    benSel.value = state.beneficiary;
    benSel.addEventListener('change', function () {
      state.beneficiary = benSel.value;
      load();
    });

    function syncUrl() {
      try {
        var q = new URLSearchParams();
        if (state.domain !== 'all') q.set('domain', state.domain);
        if (state.beneficiary !== 'all-citizens') q.set('beneficiary', state.beneficiary);
        win.history.replaceState(null, '', win.location.pathname + (q.toString() ? '?' + q.toString() : ''));
      } catch (_) {}
    }

    var allGuides = null;
    var activeDomains = DOMAINS.slice();
    var previewDraft = false;
    try { previewDraft = new URLSearchParams(win.location.search || '').get('preview') === 'draft'; } catch (_) {}

    function injectJsonLd(blocks) {
      if (!Array.isArray(blocks) || !blocks.length) return;
      var old = document.getElementById('cso-schemes-live-jsonld');
      if (old) old.remove();
      var sc = document.createElement('script');
      sc.id = 'cso-schemes-live-jsonld';
      sc.type = 'application/ld+json';
      sc.textContent = JSON.stringify(blocks);
      document.head.appendChild(sc);
    }

    function drawDomains() {
      domainBar.replaceChildren();
      activeDomains.forEach(function (d) {
        var active = state.domain === d.key;
        var b = el('button', 'jv-cat' + (active ? ' is-active' : ''), d.icon + ' ' + d.label);
        b.type = 'button';
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
        b.addEventListener('click', function () {
          state.domain = d.key;
          load();
        });
        domainBar.appendChild(b);
      });
    }

    function drawGrid() {
      grid.replaceChildren();
      if (countPill) {
        countPill.textContent = state.items.length + (state.items.length === 1 ? ' verified scheme' : ' verified schemes');
      }
      if (!state.items.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', 'No published scheme guides match this filter yet.'));
        emp.appendChild(el('p', 'jv-empty-sub', 'ଏହି ବର୍ଗରେ ବର୍ତ୍ତମାନ କୌଣସି ପ୍ରକାଶିତ ଯୋଜନା ନାହିଁ। ସମସ୍ତ ଯୋଜନା ଦେଖନ୍ତୁ କିମ୍ବା ଯୋଗ୍ୟତା ଯାଞ୍ଚ କରନ୍ତୁ।'));
        var ctaRow = el('div', 'sf-card-foot');
        var resetBtn = el('button', 'jv-btn jv-btn--primary', 'View All Schemes');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', function () {
          state.domain = 'all';
          state.beneficiary = 'all-citizens';
          benSel.value = 'all-citizens';
          load();
        });
        var eligLink = el('a', 'jv-btn', 'Check Scheme Eligibility →');
        eligLink.href = '/schemes/eligibility-checker/';
        ctaRow.append(resetBtn, eligLink);
        emp.appendChild(ctaRow);
        grid.appendChild(emp);
        return;
      }
      state.items.forEach(function (it) { grid.appendChild(buildCard(it)); });
    }

    function filterAndDraw() {
      state.items = (allGuides || []).filter(function (it) {
        if (state.domain !== 'all' && String(it.scheme_domain || it.welfare_domain || '').toLowerCase() !== state.domain) return false;
        if (state.beneficiary !== 'all-citizens') {
          var tags = Array.isArray(it.audience_tags) ? it.audience_tags : [it.beneficiary_group || 'all-citizens'];
          if (tags.indexOf(state.beneficiary) === -1 && String(it.beneficiary_group || '') !== state.beneficiary) return false;
        }
        return true;
      });
      grid.setAttribute('aria-busy', 'false');
      drawGrid();
    }

    function load() {
      drawDomains();
      syncUrl();
      if (allGuides !== null) {
        filterAndDraw();
        return;
      }
      grid.setAttribute('aria-busy', 'true');
      fetch('/api/public/schemes-live' + (previewDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (d) {
          if (d && d.ok && Array.isArray(d.guides)) {
            if (d.portalConfig && Array.isArray(d.portalConfig.welfare_domains)) {
              activeDomains = d.portalConfig.welfare_domains
                .filter(function (x) { return x.enabled !== false; })
                .sort(function (a, b) { return Number(a.sort_order || 0) - Number(b.sort_order || 0); })
                .map(function (x) { return { key: x.key, label: x.label_en, or: x.label_or || '', icon: x.icon || '🏛️' }; });
              drawDomains();
            }
            if (d.jsonLd) injectJsonLd(d.jsonLd);
            allGuides = d.guides;
            filterAndDraw();
            return;
          }
          var q = new URLSearchParams();
          if (state.domain !== 'all') q.set('domain', state.domain);
          if (state.beneficiary !== 'all-citizens') q.set('beneficiary', state.beneficiary);
          fetch('/api/public/schemes-hub/list' + (q.toString() ? '?' + q.toString() : ''), { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : { items: [] }; })
            .catch(function () { return { items: [] }; })
            .then(function (fb) {
              state.items = (fb && Array.isArray(fb.items)) ? fb.items : [];
              state.counts = (fb && fb.domain_counts) || {};
              grid.setAttribute('aria-busy', 'false');
              drawGrid();
            });
        });
    }

    load();
  }

  return {
    RESERVED: RESERVED,
    DOMAINS: DOMAINS,
    BENEFICIARIES: BENEFICIARIES,
    boot: mount,
    buildCard: buildCard
  };
});

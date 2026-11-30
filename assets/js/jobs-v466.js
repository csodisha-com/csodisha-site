/**
 * v466 Jobs architecture: 7 dedicated listing routes (/jobs/ + 6 categories) and /jobs/<slug> detail extras.
 * CSP-safe DOM construction only. Employment openings only: results / admit cards / answer keys
 * are routed to /study-library/exams-results/.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOJobsV466 = api;
  if (root && root.document && !root.__CSO_JOBS_V466_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var CATEGORIES = [
    { slug: '', path: '/jobs/', en: 'All Jobs', or: 'ସମସ୍ତ ଚାକିରି', h1: 'Jobs & Recruitment Drives', h1or: 'ଚାକିରି ଓ ନିଯୁକ୍ତି' },
    { slug: 'teaching', path: '/jobs/teaching/', en: 'Teaching', or: 'ଶିକ୍ଷକତା', h1: 'Teaching Jobs', h1or: 'ଶିକ୍ଷକ ଚାକିରି' },
    { slug: 'odisha-govt', path: '/jobs/odisha-govt/', en: 'Odisha Govt', or: 'ଓଡ଼ିଶା ସରକାର', h1: 'Odisha Govt Jobs', h1or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି' },
    { slug: 'central-govt', path: '/jobs/central-govt/', en: 'Central Govt', or: 'କେନ୍ଦ୍ର ସରକାର', h1: 'Central Govt Jobs', h1or: 'କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି' },
    { slug: 'district-walkin', path: '/jobs/district-walkin/', en: 'District Walk-in', or: 'ଜିଲ୍ଲା ୱାକ୍-ଇନ୍', h1: 'District Walk-in Interviews', h1or: 'ଜିଲ୍ଲା ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର' },
    { slug: 'private', path: '/jobs/private/', en: 'Private', or: 'ଘରୋଇ', h1: 'Private Sector Jobs', h1or: 'ଘରୋଇ କ୍ଷେତ୍ର ଚାକିରି' },
    { slug: 'apprenticeships', path: '/jobs/apprenticeships/', en: 'Apprenticeships', or: 'ଅପ୍ରେଣ୍ଟିସ୍', h1: 'Apprenticeships (NAPS / NATS)', h1or: 'ଅପ୍ରେଣ୍ଟିସ୍ (NAPS / NATS)' }
  ];
  var RESERVED = CATEGORIES.filter(function (c) { return c.slug; }).map(function (c) { return c.slug; });
  var EXAM_STAGES = ['result', 'admit_card', 'answer_key', 'exam_date', 'exam_update'];
  var DISTRICTS = ['Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'];
  var QUALS = [
    { key: '', en: 'All Qualifications', or: 'ସମସ୍ତ ଯୋଗ୍ୟତା', re: null },
    { key: '10th', en: '10th', or: '୧୦ମ', re: /\b(10th|matric|hsc)\b/i },
    { key: '12th', en: '+2', or: '+୨', re: /(\+\s?2|12th|intermediate|plus\s?two|higher secondary)/i },
    { key: 'iti', en: 'ITI / Diploma', or: 'ITI / ଡିପ୍ଲୋମା', re: /\b(iti|diploma|polytechnic)\b/i },
    { key: 'graduate', en: 'Graduate', or: 'ସ୍ନାତକ', re: /(graduat|degree|b\.?a\b|b\.?sc|b\.?com|b\.?tech)/i },
    { key: 'bed-pg', en: 'B.Ed / PG', or: 'B.Ed / PG', re: /(b\.?\s?ed|post[\s-]?graduat|\bpg\b|m\.?a\b|m\.?sc|m\.?com|master|itep|net\b|ph\.?d)/i }
  ];

  function hay(j) {
    return [j.title_en, j.summary_en, j.organisation_en, j.qualification_summary, j.qualification_level, j.selection_mode, j.salary_pay_scale].join(' ');
  }

  /** Returns true when the notice is an exam/result/admit-card item (belongs in Study Library). */
  function isExamNotice(j) {
    return EXAM_STAGES.indexOf(String(j.lifecycle_stage || '').toLowerCase()) !== -1;
  }

  function categoriesOf(j) {
    var h = hay(j);
    var cats = [];
    var explicitRoute = String(j.public_route || '').trim().toLowerCase();
    if (explicitRoute && RESERVED.indexOf(explicitRoute) !== -1) cats.push(explicitRoute);
    var region = String(j.region_scope || j.geo_scope || '').toLowerCase();
    var sector = String(j.sector_slug || '').toLowerCase();
    var tax = j.taxonomy || {};
    var taxSlugs = [tax.l1, tax.l2, tax.l3].map(function (n) { return n && n.slug ? String(n.slug).toLowerCase() : ''; }).join(' ');
    if (/(teacher|teaching|faculty|lecturer|professor|principal|\bpgt\b|\btgt\b|\bitep\b|b\.?\s?ed\b|educator)/i.test(h) && cats.indexOf('teaching') === -1) cats.push('teaching');
    if (/(apprentic|\bnaps\b|\bnats\b|trainee)/i.test(h) && cats.indexOf('apprenticeships') === -1) cats.push('apprenticeships');
    if ((sector === 'private' || region === 'private') && cats.indexOf('private') === -1) cats.push('private');
    if ((/walk[\s-]?in/i.test(h) || /district-block/.test(taxSlugs)) && cats.indexOf('district-walkin') === -1) cats.push('district-walkin');
    if (sector !== 'private' && region !== 'private') {
      if (region === 'odisha' && cats.indexOf('odisha-govt') === -1) cats.push('odisha-govt');
      else if ((region === 'central' || region === 'all-india') && cats.indexOf('central-govt') === -1) cats.push('central-govt');
    }
    return cats;
  }

  function daysLeft(j, now) {
    var d = j.walkin_date || j.last_date;
    if (!d) return null;
    var end = new Date(String(d).slice(0, 10) + 'T23:59:59+05:30').getTime();
    if (isNaN(end)) return null;
    return { ms: end - now, days: Math.ceil((end - now) / 86400000), expired: end < now };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function isOr() { return document.documentElement.getAttribute('lang') === 'or'; }
  function t(en, or) { return isOr() ? or : en; }

  function isPrivateKind(j) {
    var c = categoriesOf(j);
    return c.indexOf('private') !== -1 || c.indexOf('apprenticeships') !== -1;
  }

  function metaRow(label, value) {
    if (!value) return null;
    var r = el('div', 'jv-meta-row');
    r.appendChild(el('span', 'jv-meta-k', label));
    r.appendChild(el('span', 'jv-meta-v', value));
    return r;
  }

  function workMode(j) {
    var h = hay(j);
    if (/remote|work\s*from\s*home|wfh/i.test(h)) return 'Remote';
    if (/hybrid/i.test(h)) return 'Hybrid';
    return 'On-site';
  }
  function expLevel(j) {
    return /(fresher|0\s*-?\s*1\s*year|no experience|entry[\s-]?level)/i.test(hay(j)) ? 'Fresher' : (/(\d+\+?\s*years?|experience)/i.test(hay(j)) ? 'Experience required' : 'Fresher / Any');
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function formatHumanDate(raw) {
    if (!raw) return '';
    var s = String(raw).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s;
    var mon = MONTHS[parseInt(m[2], 10) - 1];
    if (!mon) return s;
    return m[3] + ' ' + mon + ' ' + m[1];
  }

  function primaryCategoryLabel(j) {
    var cats = categoriesOf(j);
    var first = cats[0] || '';
    for (var i = 0; i < CATEGORIES.length; i += 1) {
      if (CATEGORIES[i].slug && CATEGORIES[i].slug === first) return t(CATEGORIES[i].en, CATEGORIES[i].or);
    }
    return t(isPrivateKind(j) ? 'Private / Apprenticeship' : 'Govt Recruitment', isPrivateKind(j) ? 'ଘରୋଇ / ଅପ୍ରେଣ୍ଟିସ୍' : 'ସରକାରୀ ନିଯୁକ୍ତି');
  }

  function metricCell(label, value) {
    var box = el('div', 'jv-metric');
    box.appendChild(el('span', 'jv-metric-k', label));
    box.appendChild(el('span', 'jv-metric-v', value || t('See Notice', 'ବିଜ୍ଞପ୍ତି ଦେଖନ୍ତୁ')));
    return box;
  }

  function buildCard(j, now) {
    var slug = j.slug;
    var card = el('article', 'jv-card');
    var dl = daysLeft(j, now);
    var top = el('div', 'jv-card-top');
    top.appendChild(el('span', 'jv-chip jv-chip--cat', primaryCategoryLabel(j)));
    if (j.location_district) {
      top.appendChild(el('span', 'jv-chip jv-chip--dist', String(j.location_district)));
    }
    if (dl && !dl.expired && dl.ms <= 72 * 3600 * 1000) {
      top.appendChild(el('span', 'jv-urgency', t('Closing in ' + Math.max(1, dl.days) + (dl.days === 1 ? ' Day' : ' Days'), Math.max(1, dl.days) + ' ଦିନରେ ବନ୍ଦ')));
    } else if (dl && dl.expired) {
      top.appendChild(el('span', 'jv-expired', t('Closed', 'ବନ୍ଦ')));
    } else {
      top.appendChild(el('span', 'jv-chip jv-chip--status', String(j.stage_label || j.status_badge || t('Notification Open', 'ବିଜ୍ଞପ୍ତି ଖୋଲା'))));
    }
    card.appendChild(top);
    var h = el('h3', 'jv-card-title');
    var a = el('a', '', isOr() && j.title_or ? j.title_or : j.title_en);
    a.href = '/jobs/' + encodeURIComponent(slug);
    h.appendChild(a);
    card.appendChild(h);
    card.appendChild(el('p', 'jv-card-org', (isOr() && j.organisation_or) || j.organisation_en || ''));

    var metrics = el('div', 'jv-metrics');
    var vacText = j.total_vacancies ? String(j.total_vacancies) : t('See Notice', 'ବିଜ୍ଞପ୍ତି ଦେଖନ୍ତୁ');
    var dateRaw = j.walkin_date || j.last_date;
    var dateLabel = j.walkin_date ? t('Walk-in Date', 'ୱାକ୍-ଇନ୍ ତାରିଖ') : t('Last Date', 'ଶେଷ ତାରିଖ');
    metrics.appendChild(metricCell(t('Vacancies', 'ପଦବୀ'), vacText));
    metrics.appendChild(metricCell(dateLabel, formatHumanDate(dateRaw)));
    card.appendChild(metrics);

    var meta = el('div', 'jv-meta');
    var rows;
    if (isPrivateKind(j)) {
      rows = [metaRow(t('CTC / Stipend', 'ବେତନ / ଷ୍ଟାଇପେଣ୍ଡ'), j.salary_pay_scale), metaRow(t('Experience', 'ଅଭିଜ୍ଞତା'), expLevel(j)), metaRow(t('Work Mode', 'କାର୍ଯ୍ୟ ଧାରା'), workMode(j))];
    } else {
      rows = [metaRow(t('Advt. No.', 'ବିଜ୍ଞାପନ ନଂ'), j.advt_number), metaRow(t('Pay Level', 'ବେତନ ସ୍ତର'), j.salary_pay_scale)];
    }
    rows.forEach(function (r) { if (r) meta.appendChild(r); });
    if (meta.childNodes.length) card.appendChild(meta);

    var foot = el('div', 'jv-card-foot');
    var view = el('a', 'jv-btn jv-btn--primary', t('View Details →', 'ବିବରଣୀ →'));
    view.href = '/jobs/' + encodeURIComponent(slug);
    foot.appendChild(view);
    var off = j.official_apply_url || j.official_website_url || '';
    if (/^https?:\/\//i.test(off)) {
      var o = el('a', 'jv-btn', t('Official Portal ↗', 'ସରକାରୀ ପୋର୍ଟାଲ୍ ↗'));
      o.href = off; o.target = '_blank'; o.rel = 'noopener noreferrer';
      foot.appendChild(o);
    }
    card.appendChild(foot);
    return card;
  }

  function applyFilters(items, state, now) {
    return items.filter(function (j) {
      if (isExamNotice(j)) return false;
      if (state.cat && categoriesOf(j).indexOf(state.cat) === -1) return false;
      if (state.activeOnly) { var d = daysLeft(j, now); if (d && d.expired) return false; }
      if (state.district) {
        var loc = String(j.location_district || '') + ' ' + hay(j);
        if (loc.toLowerCase().indexOf(state.district.toLowerCase()) === -1) return false;
      }
      if (state.qual) {
        var q = QUALS.filter(function (x) { return x.key === state.qual; })[0];
        if (q && q.re && !q.re.test(String(j.qualification_summary || '') + ' ' + String(j.qualification_level || '') + ' ' + String(j.title_en || ''))) return false;
      }
      return true;
    });
  }

  function mountListing(rootEl, catSlug, items) {
    var now = Date.now();
    var cat = CATEGORIES.filter(function (c) { return c.slug === catSlug; })[0] || CATEGORIES[0];
    var state = { cat: cat.slug, qual: '', district: '', activeOnly: true };

    var existingSlot = document.getElementById('csoAskBarSlot');
    var existingAskBar = document.getElementById('csoAskSearchBar');

    var row1 = el('div', 'jv-row1');
    var headingWrap = el('div', 'jv-row1-head');
    headingWrap.appendChild(el('h1', 'jv-h1', t(cat.h1, cat.h1or)));
    var pill = el('span', 'jv-count-pill', '…');
    pill.setAttribute('aria-live', 'polite');
    headingWrap.appendChild(pill);
    row1.appendChild(headingWrap);
    var askSlot = existingSlot || el('div', 'jv-row1-ask');
    askSlot.id = 'csoAskBarSlot';
    askSlot.className = 'jv-row1-ask';
    askSlot.setAttribute('data-ask-compact', '1');
    if (existingAskBar && existingAskBar.parentNode !== askSlot) {
      askSlot.appendChild(existingAskBar);
    }
    row1.appendChild(askSlot);

    var row2 = el('nav', 'jv-row2');
    row2.setAttribute('aria-label', 'Jobs categories and filters');
    var catsWrap = el('div', 'jv-row2-cats');
    CATEGORIES.forEach(function (c) {
      var a = el('a', 'jv-cat' + (c.slug === cat.slug ? ' is-active' : ''), t(c.en, c.or));
      a.href = c.path;
      if (c.slug === cat.slug) a.setAttribute('aria-current', 'page');
      catsWrap.appendChild(a);
    });
    var filtersWrap = el('div', 'jv-row2-filters');
    var qual = el('select', 'jv-select'); qual.setAttribute('aria-label', 'Qualification');
    QUALS.forEach(function (q) { var o = el('option', '', t(q.en, q.or)); o.value = q.key; qual.appendChild(o); });
    var dist = el('select', 'jv-select'); dist.setAttribute('aria-label', 'District');
    var d0 = el('option', '', t('All 30 Districts', 'ସମସ୍ତ ୩୦ ଜିଲ୍ଲା')); d0.value = ''; dist.appendChild(d0);
    DISTRICTS.forEach(function (d) { var o = el('option', '', d); o.value = d; dist.appendChild(o); });
    var toggle = el('button', 'jv-toggle is-on', t('Active Only', 'କେବଳ ସକ୍ରିୟ'));
    toggle.type = 'button'; toggle.setAttribute('aria-pressed', 'true');
    filtersWrap.appendChild(qual); filtersWrap.appendChild(dist); filtersWrap.appendChild(toggle);
    row2.appendChild(catsWrap);
    row2.appendChild(filtersWrap);

    var grid = el('div', 'jv-grid');
    grid.setAttribute('aria-live', 'polite');

    function render() {
      var list = applyFilters(items, state, now);
      grid.replaceChildren();
      pill.textContent = list.length + ' ' + t(state.activeOnly ? 'active' : 'listed', state.activeOnly ? 'ସକ୍ରିୟ' : 'ତାଲିକାଭୁକ୍ତ');
      if (!list.length) {
        var isFiltered = Boolean(state.qual || state.district);
        var empty = el('div', 'jv-empty');
        empty.setAttribute('role', 'status');
        empty.appendChild(el(
          'p',
          'jv-empty-title',
          isFiltered
            ? 'No job notifications match your selected filters.'
            : 'No job notifications have been published in this category yet.'
        ));
        empty.appendChild(el(
          'p',
          'jv-empty-sub',
          isFiltered
            ? 'ଚୟନିତ ଫିଲ୍ଟର ପାଇଁ କୌଣସି ନିଯୁକ୍ତି ବିଜ୍ଞପ୍ତି ମିଳିଲା ନାହିଁ।'
            : 'ଏହି ବର୍ଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ନିଯୁକ୍ତି ବିଜ୍ଞପ୍ତି ପ୍ରକାଶିତ ହୋଇନାହିଁ।'
        ));
        empty.appendChild(el(
          'p',
          'jv-empty-sub',
          'New verified notices appear here as soon as they are published. / ନୂତନ ଯାଞ୍ଚିତ ବିଜ୍ଞପ୍ତି ପ୍ରକାଶିତ ହେବା ମାତ୍ରେ ଏଠାରେ ଦେଖାଯିବ।'
        ));
        var actions = el('div', 'jv-card-foot');
        var back = el('a', 'jv-btn jv-btn--primary', 'View All Active Jobs →');
        back.href = '/jobs/';
        actions.appendChild(back);
        if (isFiltered) {
          var resetBtn = el('button', 'jv-btn', t('Reset Filters', 'ଫିଲ୍ଟର ରିସେଟ୍ କରନ୍ତୁ'));
          resetBtn.type = 'button';
          resetBtn.addEventListener('click', function () {
            state.qual = '';
            state.district = '';
            qual.value = '';
            dist.value = '';
            render();
          });
          actions.appendChild(resetBtn);
        }
        empty.appendChild(actions);
        grid.appendChild(empty);
        return;
      }
      list.sort(function (a, b) { return String(a.last_date || '9999').localeCompare(String(b.last_date || '9999')); });
      list.forEach(function (j) { grid.appendChild(buildCard(j, now)); });
    }
    qual.addEventListener('change', function () { state.qual = qual.value; render(); });
    dist.addEventListener('change', function () { state.district = dist.value; render(); });
    toggle.addEventListener('click', function () {
      state.activeOnly = !state.activeOnly;
      toggle.classList.toggle('is-on', state.activeOnly);
      toggle.setAttribute('aria-pressed', state.activeOnly ? 'true' : 'false');
      toggle.textContent = state.activeOnly ? t('Active Only', 'କେବଳ ସକ୍ରିୟ') : t('All', 'ସମସ୍ତ');
      render();
    });
    rootEl.replaceChildren(row1, row2, grid);
    render();
    return { state: state, render: render };
  }

  function whatsappText(j, origin) {
    var org = [j.organisation_en, j.location_district].filter(Boolean).join(' · ');
    return [j.title_en, org, 'Last Date: ' + (j.walkin_date || j.last_date || 'See notice'), (origin || 'https://csodisha.com') + '/jobs/' + j.slug].join('\n');
  }

  function buildDetailExtras(j) {
    var now = Date.now();
    var wrap = el('section', 'jv-extras');
    wrap.id = 'cso-jobs-v466-detail-extras';
    var dl = daysLeft(j, now);
    var cats = categoriesOf(j);
    var catPath = '/jobs/';
    for (var i = 0; i < cats.length; i += 1) { if (cats[i] !== 'district-walkin' || cats.length === 1) { catPath = '/jobs/' + cats[i] + '/'; break; } }

    if (dl && dl.expired) {
      var ban = el('div', 'jv-expired-banner');
      ban.setAttribute('role', 'status');
      ban.appendChild(el('strong', '', t('This notice has closed.', 'ଏହି ବିଜ୍ଞପ୍ତି ବନ୍ଦ ହୋଇଛି।')));
      ban.appendChild(el('span', '', ' ' + t('The page stays live for reference — check currently open jobs below.', 'ସନ୍ଦର୍ଭ ପାଇଁ ପୃଷ୍ଠା ଖୋଲା ରହିଛି — ଖୋଲା ଚାକିରି ଦେଖନ୍ତୁ।')));
      var go = el('a', 'jv-btn jv-btn--primary', t('See active jobs', 'ସକ୍ରିୟ ଚାକିରି ଦେଖନ୍ତୁ'));
      go.href = catPath;
      ban.appendChild(go);
      wrap.appendChild(ban);
    }

    var strip = el('div', 'jv-trust');
    var priv = isPrivateKind(j);
    var offUrl = String(j.official_apply_url || j.official_website_url || '');
    var host = ''; try { host = new URL(offUrl).hostname; } catch (e) { host = ''; }
    if (priv) {
      strip.appendChild(el('span', 'jv-trust-chip', '✔ ' + t('Direct Company Career Portal / NAPS-NATS Verified', 'ସିଧାସଳଖ କମ୍ପାନୀ ପୋର୍ଟାଲ୍ / NAPS-NATS ଯାଞ୍ଚିତ')));
      strip.appendChild(el('span', 'jv-trust-chip jv-trust-chip--warn', '⚠ ' + t('Zero Placement Fee Advisory: never pay money for a job.', 'ଚାକିରି ପାଇଁ କେବେ ଟଙ୍କା ଦିଅନ୍ତୁ ନାହିଁ।')));
    } else {
      strip.appendChild(el('span', 'jv-trust-chip', '✔ ' + t('Official Advt. PDF Verified', 'ସରକାରୀ ବିଜ୍ଞାପନ PDF ଯାଞ୍ଚିତ')));
      if (/\.(gov|ac|nic)\.in$|\.gov\.in$|\.nic\.in$|\.ac\.in$/i.test(host)) strip.appendChild(el('span', 'jv-trust-chip', '🏛 ' + host));
    }
    wrap.appendChild(strip);

    var chk = el('div', 'jv-checklist');
    chk.appendChild(el('h2', 'jv-h2', t('Ready-to-Apply Checklist', 'ଆବେଦନ ପ୍ରସ୍ତୁତି ତାଲିକା')));
    var ul = el('ul', 'jv-checklist-list');
    var li1 = el('li'); li1.appendChild(document.createTextNode(t('Check your age on the cutoff date: ', 'କଟ୍-ଅଫ୍ ତାରିଖରେ ବୟସ ଯାଞ୍ଚ କରନ୍ତୁ: ')));
    var a1 = el('a', '', t('Age Calculator', 'ବୟସ ଗଣକ')); a1.href = '/utilities/#age-calculator'; li1.appendChild(a1);
    var li2 = el('li'); li2.appendChild(document.createTextNode(t('Resize photo & signature to the exact limits: ', 'ଫଟୋ ଓ ଦସ୍ତଖତ ସଠିକ୍ ସୀମାରେ ଛୋଟ କରନ୍ତୁ: ')));
    var a2 = el('a', '', t('Photo & Signature Resizer', 'ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍')); a2.href = '/utilities/#photo-resizer'; li2.appendChild(a2);
    var li3 = el('li', '', t('Keep ID, qualification & category certificates ready; re-read the official PDF before submitting.', 'ପରିଚୟ, ଯୋଗ୍ୟତା ଓ ଶ୍ରେଣୀ ପ୍ରମାଣପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ; ଦାଖଲ ପୂର୍ବରୁ ସରକାରୀ PDF ପୁଣି ପଢ଼ନ୍ତୁ।'));
    ul.appendChild(li1); ul.appendChild(li2); ul.appendChild(li3);
    chk.appendChild(ul);
    wrap.appendChild(chk);

    var share = el('a', 'jv-btn jv-btn--wa', '🟢 ' + t('Share on WhatsApp', 'WhatsApp ରେ ସେୟାର୍'));
    share.href = 'https://wa.me/?text=' + encodeURIComponent(whatsappText(j, win && win.location && win.location.origin));
    share.target = '_blank'; share.rel = 'noopener noreferrer';
    wrap.appendChild(share);
    return wrap;
  }

  function currentSlug() {
    var doc = win && win.document;
    if (doc && doc.body && doc.body.getAttribute('data-cso-jobs-cat')) return '';
    var loc = win.location;
    var q = (new URLSearchParams(loc.search).get('slug') || '').trim();
    if (q) return RESERVED.indexOf(q.toLowerCase()) === -1 ? q : '';
    var m = loc.pathname.match(/^\/jobs\/([^/]+)\/?$/);
    if (m && !/\.[a-z0-9]{2,5}$/i.test(m[1])) {
      var seg = m[1];
      try { seg = decodeURIComponent(m[1]); } catch (_) {}
      if (seg && seg !== 'index.html' && RESERVED.indexOf(seg.toLowerCase()) === -1) return seg;
    }
    return '';
  }

  function resolveCategoryFromPage(body) {
    var attr = (body && body.getAttribute('data-cso-jobs-cat')) || '';
    if (attr) return attr;
    var loc = win && win.location;
    if (loc && loc.pathname) {
      var m = String(loc.pathname).match(/^\/jobs\/([^/]+)\/?$/);
      if (m) {
        var seg = m[1];
        try { seg = decodeURIComponent(m[1]); } catch (_) {}
        if (RESERVED.indexOf(seg.toLowerCase()) !== -1) return seg.toLowerCase();
      }
    }
    return '';
  }

  function boot() {
    var body = document.body;
    if (!body || body.getAttribute('data-cso-portal') !== 'jobs') return;
    var catSlug = resolveCategoryFromPage(body);
    var slug = catSlug ? '' : currentSlug();
    if (slug) {
      fetch('/api/public/jobs/article?slug=' + encodeURIComponent(slug), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.article) return;
          var host = document.getElementById('cso-jobs-portal-root');
          if (!host || !host.parentNode || document.getElementById('cso-jobs-v466-detail-extras')) return;
          host.parentNode.insertBefore(buildDetailExtras(d.article), host);
        }).catch(function () {});
      return;
    }
    var rootEl = document.getElementById('cso-jobs-v466-root');
    if (!rootEl) return;
    body.classList.add('cso-jobs-v466-list');
    var previewDraft = false;
    try { previewDraft = new URLSearchParams((win && win.location && win.location.search) || '').get('preview') === 'draft'; } catch (_) {}
    fetch('/api/public/jobs-live' + (previewDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (live) {
        if (live && live.ok && Array.isArray(live.items)) {
          mountListing(rootEl, catSlug, live.items);
          return;
        }
        fetch('/api/public/jobs/list', { credentials: 'same-origin' })
          .then(function (r) { return r.ok ? r.json() : { items: [] }; })
          .catch(function () { return { items: [] }; })
          .then(function (d) {
            var list = Array.isArray(d.items) ? d.items : (Array.isArray(d.articles) ? d.articles : []);
            mountListing(rootEl, catSlug, list);
          });
      });
  }

  return {
    CATEGORIES: CATEGORIES, RESERVED: RESERVED, DISTRICTS: DISTRICTS, QUALS: QUALS,
    isExamNotice: isExamNotice, categoriesOf: categoriesOf, daysLeft: daysLeft, whatsappText: whatsappText,
    buildDetailExtras: buildDetailExtras, mountListing: mountListing, applyFilters: applyFilters, boot: boot, currentSlug: currentSlug
  };
});

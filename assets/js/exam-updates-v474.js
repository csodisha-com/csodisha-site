/**
 * v474 Exam Updates architecture: 5 dedicated listing routes (/exam-updates/ + 4 categories).
 * Matches /jobs/* 2-row anatomy with strict CSP-safe DOM construction and bilingual EN/OR copy.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOExamUpdatesV474 = api;
  if (root && root.document && !root.__CSO_EXAM_UPDATES_V474_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var CATEGORIES = [
    { slug: '', path: '/exam-updates/', en: 'All Updates', or: 'ସମସ୍ତ ସୂଚନା', h1: 'Exam Updates, Admit Cards & Results', h1or: 'ପରୀକ୍ଷା ସୂଚନା, ଆଡମିଟ୍ କାର୍ଡ ଓ ଫଳାଫଳ' },
    { slug: 'exam-dates', path: '/exam-updates/exam-dates/', en: 'Exam Dates', or: 'ପରୀକ୍ଷା ତାରିଖ', h1: 'Odisha & Central Exam Dates', h1or: 'ପରୀକ୍ଷା ତାରିଖ ଓ ସମୟସୂଚୀ' },
    { slug: 'admit-cards', path: '/exam-updates/admit-cards/', en: 'Admit Cards', or: 'ଆଡମିଟ୍ କାର୍ଡ', h1: 'Admit Cards & Hall Tickets', h1or: 'ଆଡମିଟ୍ କାର୍ଡ ଓ ହଲ୍ ଟିକେଟ୍' },
    { slug: 'answer-keys', path: '/exam-updates/answer-keys/', en: 'Answer Keys', or: 'ଆନସର୍ କି', h1: 'Official Answer Keys & Objections', h1or: 'ଅଫିସିଆଲ୍ ଆନସର୍ କି' },
    { slug: 'results', path: '/exam-updates/results/', en: 'Results', or: 'ଫଳାଫଳ', h1: 'Exam Results, Cut-offs & Merit Lists', h1or: 'ପରୀକ୍ଷା ଫଳାଫଳ ଓ ମେରିଟ୍ ଲିଷ୍ଟ' }
  ];
  var RESERVED = CATEGORIES.filter(function (c) { return c.slug; }).map(function (c) { return c.slug; });
  var BODIES = ['OPSC', 'OSSC', 'OSSSC', 'BSE Odisha', 'CHSE', 'NTA / Central', 'Universities'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function isOr() { return document.documentElement.getAttribute('lang') === 'or'; }
  function t(en, or) { return isOr() ? or : en; }

  function formatHumanDate(raw) {
    if (!raw) return '';
    var s = String(raw).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s;
    var mon = MONTHS[parseInt(m[2], 10) - 1];
    return mon ? (m[3] + ' ' + mon + ' ' + m[1]) : s;
  }

  function parseJsonSafe(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(String(raw)); } catch (_) { return null; }
  }

  function resolveCategoryFromPage() {
    var bodyCat = (document.body && document.body.getAttribute('data-cso-exam-cat')) || '';
    if (bodyCat && RESERVED.indexOf(bodyCat.toLowerCase()) !== -1) return bodyCat.toLowerCase();
    var p = (win && win.location && win.location.pathname) || '';
    var m = p.match(/^\/exam-updates\/([a-z0-9-]+)\/?$/i);
    if (m && RESERVED.indexOf(m[1].toLowerCase()) !== -1) return m[1].toLowerCase();
    return '';
  }

  function catLabel(slug) {
    for (var i = 0; i < CATEGORIES.length; i += 1) {
      if (CATEGORIES[i].slug && CATEGORIES[i].slug === slug) return t(CATEGORIES[i].en, CATEGORIES[i].or);
    }
    return t('Exam Update', 'ପରୀକ୍ଷା ସୂଚନା');
  }

  function metricCell(label, value) {
    var box = el('div', 'jv-metric');
    box.appendChild(el('span', 'jv-metric-k', label));
    box.appendChild(el('span', 'jv-metric-v', value || t('See Notice', 'ବିଜ୍ଞପ୍ତି ଦେଖନ୍ତୁ')));
    return box;
  }

  function metaRow(label, value) {
    if (!value) return null;
    var r = el('div', 'jv-meta-row');
    r.appendChild(el('span', 'jv-meta-k', label));
    r.appendChild(el('span', 'jv-meta-v', value));
    return r;
  }

  function istTodayIso() {
    var d = new Date(Date.now() + 330 * 60 * 1000);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function istDaysLeft(iso) {
    var clean = String(iso || '').trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
    var tMs = Date.parse(clean + 'T00:00:00+05:30');
    var nMs = Date.parse(istTodayIso() + 'T00:00:00+05:30');
    if (!isFinite(tMs) || !isFinite(nMs)) return null;
    return Math.round((tMs - nMs) / 86400000);
  }

  function downloadExamIcs(opts) {
    var dateIso = String(opts.dateIso || '').trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
    var ymd = dateIso.replace(/-/g, '');
    var nextDayMs = Date.parse(dateIso + 'T00:00:00Z') + 86400000;
    var nextYmd = new Date(nextDayMs).toISOString().slice(0, 10).replace(/-/g, '');
    var escIcs = function (s) {
      return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    };
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Common Sense Odisha//Exam Updates//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:cso-exam-' + ymd + '-' + Math.random().toString(36).slice(2, 8) + '@csodisha.com',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + ymd,
      'DTEND;VALUE=DATE:' + nextYmd,
      'SUMMARY:' + escIcs(opts.title || 'Odisha Exam Date'),
      'DESCRIPTION:' + escIcs((opts.body ? opts.body + ' — ' : '') + (opts.url || 'https://csodisha.com/exam-updates/')),
      'URL:' + escIcs(opts.url || 'https://csodisha.com/exam-updates/'),
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var blobUrl = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = blobUrl;
    a.download = (String(opts.title || 'exam-date').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'exam-date') + '.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
  }

  function mountDetailEnhancements() {
    var bar = document.getElementById('cso-exam-countdown');
    if (!bar) return;
    var pill = document.getElementById('cso-exam-countdown-pill');
    var icsBtn = document.getElementById('cso-exam-ics-btn');
    var examDate = String(bar.getAttribute('data-exam-date') || '').trim().slice(0, 10);
    var objEnd = String(bar.getAttribute('data-objection-end') || '').trim().slice(0, 10);
    var resDate = String(bar.getAttribute('data-result-date') || '').trim().slice(0, 10);
    var title = bar.getAttribute('data-title') || 'Odisha Exam Update';
    var body = bar.getAttribute('data-body') || '';
    var pageUrl = bar.getAttribute('data-url') || (win && win.location && win.location.href) || 'https://csodisha.com/exam-updates/';

    var targetIso = examDate || objEnd || resDate;
    var isObj = !examDate && Boolean(objEnd);
    var targetTs = targetIso ? Date.parse(targetIso + (isObj ? 'T23:59:59+05:30' : 'T09:00:00+05:30')) : NaN;

    function updateClock() {
      if (!pill || !isFinite(targetTs)) return;
      var diffMs = targetTs - Date.now();
      if (diffMs <= 0) {
        var calDays = istDaysLeft(targetIso);
        if (calDays === 0) {
          pill.textContent = isObj
            ? t('⏳ Objection Window Closes Today (IST)', '⏳ ଆପତ୍ତି ସମୟସୀମା ଆଜି ଶେଷ (IST)')
            : t('🎯 Exam Day Today (IST)', '🎯 ଆଜି ପରୀକ୍ଷା ଦିନ (IST)');
        } else {
          pill.textContent = isObj
            ? t('Objection Window Closed', 'ଆପତ୍ତି ସମୟସୀମା ବନ୍ଦ')
            : t('Event Date Passed (' + formatHumanDate(targetIso) + ')', 'ତାରିଖ ଅତିକ୍ରମ (' + formatHumanDate(targetIso) + ')');
        }
        return;
      }
      var totalHours = Math.floor(diffMs / 3600000);
      var days = Math.floor(totalHours / 24);
      var hours = totalHours % 24;
      var prefix = isObj ? t('⏳ Objection Ends in ', '⏳ ଆପତ୍ତି ଶେଷ: ') : t('⏳ Starts in ', '⏳ ପରୀକ୍ଷା ବାକି: ');
      pill.textContent = prefix + days + ' ' + t(days === 1 ? 'Day' : 'Days', 'ଦିନ') + ', ' + hours + ' ' + t(hours === 1 ? 'Hr' : 'Hrs', 'ଘଣ୍ଟା') + ' (IST)';
    }

    updateClock();
    if (isFinite(targetTs) && targetTs > Date.now() && win && win.setInterval) {
      win.setInterval(updateClock, 60000);
    }

    if (icsBtn && targetIso) {
      icsBtn.addEventListener('click', function () {
        downloadExamIcs({ dateIso: targetIso, title: title, body: body, url: pageUrl });
      });
    }
  }

  function buildCard(u) {
    var card = el('article', 'jv-card');
    var top = el('div', 'jv-card-top');
    top.appendChild(el('span', 'jv-chip jv-chip--cat', catLabel(u.category)));
    if (u.conducting_body) top.appendChild(el('span', 'jv-chip', u.conducting_body));

    var objDays = u.objection_end ? istDaysLeft(u.objection_end) : null;
    var exDays = u.exam_event_date ? istDaysLeft(u.exam_event_date) : null;
    if (objDays !== null && objDays >= 0) {
      top.appendChild(el('span', 'jv-urgency', objDays === 0 ? t('Objection Closes Today', 'ଆଜି ଶେଷ') : t('Objection Closing in ' + objDays + 'd', 'ଆପତ୍ତି ' + objDays + ' ଦିନ ବାକି')));
    } else if (exDays !== null && exDays >= 0) {
      top.appendChild(el('span', exDays <= 7 ? 'jv-urgency' : 'jv-chip jv-chip--status', exDays === 0 ? t('Exam Today (IST)', 'ଆଜି ପରୀକ୍ଷା') : formatHumanDate(u.exam_event_date) + ' · ' + exDays + 'd left'));
    }

    var corr = parseJsonSafe(u.corrigendum_json);
    var corrDate = corr && (corr.updated_date || corr.date || corr.corrigendum_date);
    if (corrDate) {
      top.appendChild(el('span', 'jv-urgency', 'Updated • ' + formatHumanDate(corrDate)));
    }
    card.appendChild(top);

    var safeSlug = String(u.slug || '').trim();
    var detailHref = (safeSlug && RESERVED.indexOf(safeSlug.toLowerCase()) === -1)
      ? '/exam-updates/' + encodeURIComponent(safeSlug)
      : '/exam-updates/';

    var title = (isOr() && u.title_or) ? u.title_or : (u.title_en || 'Exam Update');
    var h2 = el('h2', 'jv-card-title');
    var a = el('a', '', title);
    a.href = detailHref;
    h2.appendChild(a);
    card.appendChild(h2);

    if (u.conducting_body) {
      card.appendChild(el('p', 'jv-card-org', u.conducting_body));
    }

    var metrics = el('div', 'jv-metrics');
    metrics.appendChild(metricCell(
      t('Exam / Event Date', 'ପରୀକ୍ଷା ତାରିଖ'),
      formatHumanDate(u.exam_event_date) || t('Check Schedule', 'ସମୟସୂଚୀ ଦେଖନ୍ତୁ')
    ));
    metrics.appendChild(metricCell(
      t('Stage / Status', 'ସ୍ଥିତି'),
      (isOr() && u.stage_status_or) ? u.stage_status_or : (u.stage_status_en || catLabel(u.category))
    ));
    card.appendChild(metrics);

    var meta = el('div', 'jv-meta');
    var r1 = metaRow(t('Notice / Advt.', 'ବିଜ୍ଞପ୍ତି ନଂ'), u.advt_notice_no || t('Official Notice', 'ସରକାରୀ ବିଜ୍ଞପ୍ତି'));
    var r2 = metaRow(
      t('Key Action', 'ମୁଖ୍ୟ ପଦକ୍ଷେପ'),
      (isOr() && u.key_action_or) ? u.key_action_or : (u.key_action_en || u.summary_en || t('Download & Verify', 'ଡାଉନଲୋଡ୍ ଓ ଯାଞ୍ଚ'))
    );
    if (r1) meta.appendChild(r1);
    if (r2) meta.appendChild(r2);
    card.appendChild(meta);

    var foot = el('div', 'jv-card-foot');
    var viewBtn = el('a', 'jv-btn jv-btn--primary', t('View Details →', 'ବିବରଣୀ ଦେଖନ୍ତୁ →'));
    viewBtn.href = detailHref;
    foot.appendChild(viewBtn);

    var offUrl = String(u.official_url || u.pdf_url || '').trim();
    if (/^(\/|https?:\/\/)/i.test(offUrl)) {
      var offBtn = el('a', 'jv-btn', t('Official Portal ↗', 'ଅଫିସିଆଲ୍ ପୋର୍ଟାଲ୍ ↗'));
      offBtn.href = offUrl;
      offBtn.target = '_blank';
      offBtn.rel = 'noopener noreferrer';
      foot.appendChild(offBtn);
    }
    card.appendChild(foot);
    return card;
  }

  function renderEmpty(grid, isFiltered, resetFn) {
    var box = el('section', 'jv-empty');
    box.setAttribute('aria-label', 'Exam Updates Status');
    box.appendChild(el('p', 'jv-empty-title', isFiltered
      ? t('No exam updates match the selected filters.', 'ଚୟନିତ ଫିଲ୍ଟର୍ ସହିତ କୌଣସି ପରୀକ୍ଷା ସୂଚନା ମେଳ ଖାଉନାହିଁ।')
      : t('No exam updates have been published in this category yet.', 'ଏହି ବର୍ଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ପରୀକ୍ଷା ସୂଚନା ପ୍ରକାଶିତ ହୋଇନାହିଁ।')));
    box.appendChild(el('p', 'jv-empty-sub', isFiltered
      ? 'ଚୟନିତ ଫିଲ୍ଟର୍ ସହିତ କୌଣସି ପରୀକ୍ଷା ସୂଚନା ମେଳ ଖାଉନାହିଁ। Reset filters or view all active exam updates.'
      : 'ଏହି ବର୍ଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ପରୀକ୍ଷା ସୂଚନା ପ୍ରକାଶିତ ହୋଇନାହିଁ। Verified official notices appear here as soon as published.'));
    var foot = el('div', 'jv-card-foot');
    if (isFiltered && typeof resetFn === 'function') {
      var rBtn = el('button', 'jv-btn', t('Reset Filters', 'ଫିଲ୍ଟର୍ ରିସେଟ୍'));
      rBtn.type = 'button';
      rBtn.addEventListener('click', resetFn);
      foot.appendChild(rBtn);
    }
    var allBtn = el('a', 'jv-btn jv-btn--primary', t('View All Exam Updates →', 'ସମସ୍ତ ପରୀକ୍ଷା ସୂଚନା ଦେଖନ୍ତୁ →'));
    allBtn.href = '/exam-updates/';
    foot.appendChild(allBtn);
    box.appendChild(foot);
    grid.replaceChildren(box);
  }

  function mountListing() {
    var rootEl = document.getElementById('cso-exam-updates-root');
    if (!rootEl) return;

    var catSlug = resolveCategoryFromPage();
    var h1El = rootEl.querySelector('.jv-h1');
    var countEl = rootEl.querySelector('.jv-count-pill');
    var row2 = rootEl.querySelector('.jv-row2');
    var grid = rootEl.querySelector('.jv-grid');
    if (!grid) return;

    for (var i = 0; i < CATEGORIES.length; i += 1) {
      if (CATEGORIES[i].slug === catSlug && h1El) {
        h1El.textContent = t(CATEGORIES[i].h1, CATEGORIES[i].h1or);
        break;
      }
    }

    var state = { body: '', activeOnly: false, items: [] };

    if (row2 && !row2.querySelector('.jv-row2-filters')) {
      var filters = el('div', 'jv-row2-filters');
      var selBody = el('select', 'jv-select');
      selBody.setAttribute('aria-label', 'Filter by Conducting Body');
      var optAll = el('option', '', t('All Conducting Bodies', 'ସମସ୍ତ ପରୀକ୍ଷା ବୋର୍ଡ'));
      optAll.value = '';
      selBody.appendChild(optAll);
      BODIES.forEach(function (b) {
        var o = el('option', '', b);
        o.value = b;
        selBody.appendChild(o);
      });
      selBody.addEventListener('change', function () {
        state.body = selBody.value;
        draw();
      });

      var toggleBtn = el('button', 'jv-toggle', t('Active Only', 'କେବଳ ସକ୍ରିୟ'));
      toggleBtn.type = 'button';
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.addEventListener('click', function () {
        state.activeOnly = !state.activeOnly;
        toggleBtn.classList.toggle('is-on', state.activeOnly);
        toggleBtn.setAttribute('aria-pressed', String(state.activeOnly));
        draw();
      });

      filters.append(selBody, toggleBtn);
      row2.appendChild(filters);
    }

    function draw() {
      var now = Date.now();
      var list = state.items.filter(function (u) {
        if (state.body) {
          var b = String(u.conducting_body || '').toLowerCase();
          if (state.body === 'NTA / Central') {
            if (!/(nta|upsc|ssc|rrb|ibps|central|ugc|ctet)/i.test(b)) return false;
          } else if (state.body === 'Universities') {
            if (!/(univ|utkal|ravenshaw|berhampur|sambalpur|f\.?m\.|ouat|vssut)/i.test(b)) return false;
          } else if (b.indexOf(state.body.toLowerCase()) === -1) {
            return false;
          }
        }
        if (state.activeOnly && u.exam_event_date) {
          var dt = new Date(String(u.exam_event_date).slice(0, 10) + 'T23:59:59+05:30').getTime();
          if (!isNaN(dt) && dt < now) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = String(list.length) + ' ' + t('Updates', 'ସୂଚନା');
      grid.setAttribute('aria-busy', 'false');
      if (!list.length) {
        renderEmpty(grid, Boolean(state.body || state.activeOnly), function () {
          state.body = '';
          state.activeOnly = false;
          var sb = row2 && row2.querySelector('select.jv-select');
          var tb = row2 && row2.querySelector('button.jv-toggle');
          if (sb) sb.value = '';
          if (tb) { tb.classList.remove('is-on'); tb.setAttribute('aria-pressed', 'false'); }
          draw();
        });
        return;
      }
      var frag = document.createDocumentFragment();
      list.forEach(function (u) { frag.appendChild(buildCard(u)); });
      grid.replaceChildren(frag);
    }

    var apiUrl = '/api/public/exam-updates/list' + (catSlug ? '?category=' + encodeURIComponent(catSlug) : '');
    fetch(apiUrl, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .catch(function () { return { items: [] }; })
      .then(function (d) {
        state.items = (d && Array.isArray(d.items)) ? d.items : [];
        draw();
      });
  }

  function boot() {
    mountDetailEnhancements();
    mountListing();
  }

  return {
    CATEGORIES: CATEGORIES,
    RESERVED_SLUGS: RESERVED,
    resolveCategoryFromPage: resolveCategoryFromPage,
    downloadExamIcs: downloadExamIcs,
    boot: boot
  };
});

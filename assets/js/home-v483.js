/**
 * Common Sense Odisha — v483 Simplified High-Contrast Command Center Homepage Client
 * Strict CSP: 100% createElement / createElementNS / textContent / replaceChildren.
 * Zero raw HTML string injection and zero inline style mutations.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  // Prevent legacy app.js lu() ticker from mutating #cso-lu-list
  try { window.__CSO_LU_HYDRATED__ = true; } catch (_) {}

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var state = {
    feed: null,
    examUpdatesList: [],
    communityPosts: [],
    luTab: 'all',
    examTab: 'admit',
    district: ''
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null && text !== '') n.textContent = String(text);
    return n;
  }

  function safeHref(raw, fallback) {
    var u = String(raw || '').trim();
    if (/^\/(?!\/)/.test(u) || /^https?:\/\//i.test(u)) return u;
    return fallback || '/';
  }

  function isOdia() {
    try {
      if (document.documentElement.getAttribute('lang') === 'or') return true;
      if (localStorage.getItem('cso_lang_pref') === 'or') return true;
      if (localStorage.getItem('cso_lang') === 'or') return true;
    } catch (_) {}
    return false;
  }

  function pickBi(enVal, orVal, fallback) {
    var orT = String(orVal || '').trim();
    var enT = String(enVal || '').trim();
    if (isOdia() && orT) return orT;
    return enT || orT || String(fallback || '');
  }

  function svgIcon(name, size) {
    var s = String(size || 16);
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'h483-svg');
    svg.setAttribute('width', s);
    svg.setAttribute('height', s);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    function add(tag, attrs) {
      var node = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, String(attrs[k])); });
      svg.appendChild(node);
    }

    if (name === 'job') {
      add('rect', { x: 2, y: 7, width: 20, height: 14, rx: 2 });
      add('path', { d: 'M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2' });
      add('path', { d: 'M2 12h20' });
    } else if (name === 'exam' || name === 'admit') {
      // Crisp ID / Ticket Badge icon for Admit Cards & Exam Schedules
      add('path', { d: 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z' });
      add('path', { d: 'M9 9h6M9 13h4' });
    } else if (name === 'key') {
      add('circle', { cx: 7.5, cy: 15.5, r: 5.5 });
      add('path', { d: 'm21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3' });
    } else if (name === 'result') {
      add('path', { d: 'M6 9H4a2 2 0 0 1 0-4h2M18 9h2a2 2 0 0 0 0-4h-2M6 4h12v6a6 6 0 0 1-12 0V4zM9 21h6M12 16v5' });
    } else if (name === 'study') {
      // Crisp Open Book / Study Library icon
      add('path', { d: 'M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z' });
      add('path', { d: 'M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z' });
    } else if (name === 'scheme' || name === 'shield') {
      // Crisp Shield-Check icon for Schemes & Trust
      add('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' });
      add('path', { d: 'm9 12 2 2 4-4' });
    } else if (name === 'hourglass') {
      add('path', { d: 'M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.41L12 12l-4.41 4.42A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.41L12 12l4.41-4.42A2 2 0 0 0 17 6.17V2' });
    } else if (name === 'qa') {
      add('path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' });
      add('path', { d: 'M8 10h8M8 14h5' });
    } else if (name === 'bookmark') {
      add('path', { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' });
    } else if (name === 'ticket') {
      add('path', { d: 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z' });
    }
    return svg;
  }

  function daysUntil(rawDate) {
    var s = String(rawDate || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var now = new Date();
    var today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.round((target - today) / 86400000);
  }

  function matchesDistrict(item, dist) {
    if (!dist) return true;
    var d = dist.toLowerCase();
    var blob = (
      String(item.district || '') + ' ' +
      String(item.location_district || '') + ' ' +
      String(item.title_en || '') + ' ' +
      String(item.meta_en || '')
    ).toLowerCase();
    if (!blob.trim() || blob.indexOf('all odisha') !== -1 || blob.indexOf('all india') !== -1 || blob.indexOf('30 districts') !== -1) {
      return true;
    }
    return blob.indexOf(d) !== -1;
  }

  function makeStatusPill(item, kind) {
    var days = daysUntil(item.last_date || item.exam_date || item.exam_event_date);
    var pill;
    if (days !== null && days >= 0 && days <= 5) {
      pill = el('span', 'h483-pill h483-pill--closing');
      pill.appendChild(svgIcon('hourglass', 12));
      pill.appendChild(el('span', '', days === 0 ? 'Today' : (days === 1 ? '1d left' : (days + 'd left'))));
      return pill;
    }
    if (days === 0) {
      return el('span', 'h483-pill h483-pill--today', 'Today');
    }
    if (kind === 'exam' || kind === 'admit') {
      return el('span', 'h483-pill h483-pill--today', 'Admit');
    }
    if (kind === 'key') {
      return el('span', 'h483-pill h483-pill--info', 'Key');
    }
    if (kind === 'result') {
      return el('span', 'h483-pill h483-pill--closing', 'Result');
    }
    return el('span', 'h483-pill h483-pill--open', 'Open');
  }

  function formatShortDate(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s.length <= 24 ? s : '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var mo = Number(m[2]) - 1;
    return Number(m[3]) + ' ' + (months[mo] || m[2]) + ' ' + m[1];
  }

  function normalizeExamAuthorityBadge(ex, fallbackLabel) {
    var raw = String((ex && (ex.org_badge || ex.conducting_body)) || '').trim();
    var hay = (String((ex && (ex.title_en || ex.title)) || '') + ' ' + String((ex && ex.slug) || '')).toLowerCase();
    var isGeneric = !raw || /^odisha\s*\/\s*national\s*board$/i.test(raw) || /^odisha\s+exam\s+authority$/i.test(raw);
    if (/\bugc[\s-]?net\b|\bug-net\b/.test(hay)) return 'NTA / UGC NET';
    if (isGeneric) {
      if (/\bctet\b|\bcbse\b/.test(hay)) return 'CBSE';
      if (/\bosstet\b|\botet\b|\bbse\s*odisha\b/.test(hay)) return 'BSE Odisha';
      if (/\bopsc\b/.test(hay)) return 'OPSC';
      if (/\bosssc\b/.test(hay)) return 'OSSSC';
      if (/\bossc\b/.test(hay)) return 'OSSC';
      if (/\bnta\b|\bncet\b|\bcuet\b/.test(hay)) return 'NTA';
    }
    return raw || fallbackLabel || 'Notice';
  }

  function buildRowMeta(it, kind) {
    if (!it) return '';
    if (kind === 'job') {
      var parts = [];
      var dt = formatShortDate(it.last_date || it.exam_date);
      var isWalk = /walk[\s-]?in/i.test(String(it.title_en || '') + ' ' + String(it.meta_en || ''));
      if (dt) parts.push((isWalk ? 'Walk-in: ' : 'Last Date: ') + dt);
      var auth = String(it.organisation_en || it.org_badge || '').trim();
      var dist = String(it.district || it.location_district || '').trim();
      if (dist) parts.push(dist);
      if (auth && auth.length <= 42 && parts.join(' ').toLowerCase().indexOf(auth.toLowerCase()) === -1) parts.push(auth);
      return parts.join(' · ') || pickBi(it.meta_en, it.meta_or, 'Verified Recruitment Notice');
    }
    if (kind === 'exam' || kind === 'admit' || kind === 'key' || kind === 'result') {
      var eParts = [];
      var edt = formatShortDate(it.exam_event_date || it.exam_date || it.last_date);
      if (edt) eParts.push((kind === 'result' ? 'Declared: ' : 'Exam Date: ') + edt);
      var board = normalizeExamAuthorityBadge(it, '');
      if (board) eParts.push(board);
      if (!eParts.length) {
        var metaFallback = pickBi(it.meta_en, it.meta_or, '');
        if (metaFallback) return metaFallback;
      }
      return eParts.join(' · ') || 'Official Exam Portal Notice';
    }
    if (kind === 'scheme') {
      var sMeta = pickBi(it.meta_en, it.meta_or, '');
      if (sMeta) return sMeta;
      var dept = String(it.department_en || it.org_badge || 'Govt. of Odisha').trim();
      return dept + ' · Verified Scheme';
    }
    return pickBi(it.meta_en, it.meta_or, '');
  }

  function buildSymbolRow(opts) {
    var a = el('a', 'h483-sym-row' + (opts.meta ? ' h483-sym-row--meta' : ''));
    a.setAttribute('href', safeHref(opts.href, '/'));
    if (opts.kind) a.setAttribute('data-lu-kind', opts.kind);

    var icoTone = opts.kind === 'scheme' ? 'scheme' : (opts.kind === 'result' ? 'result' : (opts.kind === 'study' ? 'study' : (opts.kind === 'exam' || opts.kind === 'admit' || opts.kind === 'key' ? 'exam' : 'job')));
    var icoBox = el('span', 'h483-row-ico h483-row-ico--' + icoTone);
    icoBox.setAttribute('aria-hidden', 'true');
    icoBox.appendChild(svgIcon(opts.icon || opts.kind || 'job', 16));
    a.appendChild(icoBox);

    var body = el('span', 'h483-row-body');
    body.appendChild(el('span', 'h483-row-title', opts.title || 'Update'));
    if (opts.meta) {
      body.appendChild(el('span', 'h483-row-meta', opts.meta));
    }
    a.appendChild(body);

    if (opts.extraPill) {
      a.appendChild(el('span', 'h483-pill h483-pill--neutral', opts.extraPill));
    }
    if (opts.statusPill) {
      a.appendChild(opts.statusPill);
    }

    var arr = el('span', 'h483-row-arr', '\u2192');
    arr.setAttribute('aria-hidden', 'true');
    a.appendChild(arr);
    return a;
  }

  /* 1. Top Broadcast Banner */
  function renderBroadcast(data) {
    var mount = document.getElementById('csoPublicAnnouncementMount');
    if (!mount || !data || !data.active || !data.headline) return;
    var bId = String(data.id || data.updatedAt || data.headline || '').trim();
    try {
      if (bId && localStorage.getItem('cso_dismissed_broadcast_id') === bId) return;
    } catch (_) {}
    mount.replaceChildren();
    var sev = (data.severity === 'urgent' || data.severity === 'notice') ? data.severity : 'info';
    var bar = el('div', 'cso-live-banner cso-live-banner--' + sev);
    bar.id = 'csoLiveBanner';
    bar.setAttribute('role', 'status');
    var left = el('div', 'cso-live-banner__left');
    left.appendChild(el('span', 'cso-live-banner__tag', (data.badge_label && String(data.badge_label).trim()) || sev.toUpperCase()));
    left.appendChild(el('strong', 'cso-live-banner__headline', pickBi(data.headline, data.headline_or)));
    if (data.ctaText && data.ctaUrl) {
      var cta = el('a', 'cso-live-banner__cta', data.ctaText + ' \u2192');
      cta.setAttribute('href', safeHref(data.ctaUrl, '/'));
      left.appendChild(cta);
    }
    var close = el('button', 'cso-live-banner__close', '\u2715');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss broadcast');
    close.addEventListener('click', function () {
      bar.remove();
      try { if (bId) localStorage.setItem('cso_dismissed_broadcast_id', bId); } catch (_) {}
    });
    bar.appendChild(left);
    bar.appendChild(close);
    mount.appendChild(bar);
  }

  /* 2. Hero 2x2 Visual Metric Counts */
  function renderHeroKpis() {
    var stats = (state.feed && state.feed.portal_stats) || {};
    var jEl = document.querySelector('[data-home-kpi="jobs"]');
    var sEl = document.querySelector('[data-home-kpi="schemes"]');
    if (jEl && Number(stats.jobs || 0) > 0) jEl.textContent = Number(stats.jobs).toLocaleString('en-IN');
    if (sEl && Number(stats.schemes || 0) > 0) sEl.textContent = Number(stats.schemes).toLocaleString('en-IN');
  }

  /* 3. Hero Right: 4 Single-Line Symbol Rows (Interleaved under All) */
  function getExamBucket(tab) {
    var fromFeed = (state.feed && Array.isArray(state.feed.exam_updates)) ? state.feed.exam_updates : [];
    var fromKeys = (state.feed && Array.isArray(state.feed.answer_keys)) ? state.feed.answer_keys : [];
    var fromRes = (state.feed && Array.isArray(state.feed.results)) ? state.feed.results : [];
    var v474 = Array.isArray(state.examUpdatesList) ? state.examUpdatesList : [];

    var seen = {};
    function collect(list, filterFn) {
      var out = [];
      list.forEach(function (it) {
        if (!it) return;
        if (filterFn && !filterFn(it)) return;
        var k = String(it.slug || it.id || it.title_en || '').toLowerCase();
        if (!k || seen[k]) return;
        seen[k] = true;
        out.push(it);
      });
      return out;
    }

    if (tab === 'keys') {
      var k1 = collect(v474, function (x) { return String(x.category || '').toLowerCase() === 'answer-keys'; });
      var k2 = collect(fromKeys);
      var k3 = collect(fromFeed, function (x) { return /answer\s*key/i.test(String(x.title_en || '') + ' ' + String(x.lifecycle_stage || '')); });
      return k1.concat(k2, k3).slice(0, 4);
    }
    if (tab === 'results') {
      var r1 = collect(v474, function (x) { return String(x.category || '').toLowerCase() === 'results'; });
      var r2 = collect(fromRes);
      return r1.concat(r2).slice(0, 4);
    }
    var a1 = collect(v474, function (x) {
      var c = String(x.category || '').toLowerCase();
      return c === 'admit-cards' || c === 'exam-dates';
    });
    var a2 = collect(fromFeed);
    return a1.concat(a2).slice(0, 4);
  }

  function renderLatestUpdates() {
    var listEl = document.getElementById('cso-lu-list');
    if (!listEl || !state.feed) return;

    var jobs = (Array.isArray(state.feed.jobs) ? state.feed.jobs : []).filter(function (x) {
      return matchesDistrict(x, state.district) && isGenuineJobItem(x);
    });
    var admits = getExamBucket('admit');
    var schemes = Array.isArray(state.feed.schemes) ? state.feed.schemes : [];

    var items = [];
    if (state.luTab === 'jobs') {
      items = jobs.slice(0, 4).map(function (x) { return { item: x, kind: 'job' }; });
    } else if (state.luTab === 'admit') {
      items = admits.slice(0, 4).map(function (x) { return { item: x, kind: 'exam' }; });
    } else if (state.luTab === 'schemes') {
      items = schemes.slice(0, 4).map(function (x) { return { item: x, kind: 'scheme' }; });
    } else {
      // Interleave live D1 Jobs, Exam Updates/Admit Cards, and Schemes under All
      var buckets = [
        jobs.map(function (x) { return { item: x, kind: 'job' }; }),
        admits.map(function (x) { return { item: x, kind: 'exam' }; }),
        schemes.map(function (x) { return { item: x, kind: 'scheme' }; })
      ];
      var seen = {};
      for (var round = 0; round < 4 && items.length < 4; round += 1) {
        for (var b = 0; b < buckets.length && items.length < 4; b += 1) {
          var cand = buckets[b][round];
          if (!cand) continue;
          var key = cand.kind + ':' + String(cand.item.slug || cand.item.id || cand.item.title_en);
          if (seen[key]) continue;
          seen[key] = true;
          items.push(cand);
        }
      }
    }

    var frag = document.createDocumentFragment();
    if (!items.length) {
      frag.appendChild(el('p', 'h483-empty-row', isOdia() ? 'ଏହି ବର୍ଗରେ ଏବେ କୌଣସି ଅପଡେଟ୍ ନାହିଁ।' : 'No matching live updates right now.'));
      listEl.replaceChildren(frag);
      return;
    }

    items.slice(0, 4).forEach(function (entry) {
      var it = entry.item;
      var k = entry.kind;
      var fallbackHref = k === 'scheme' ? '/schemes/' : (k === 'exam' ? '/exam-updates/' : '/jobs/');
      var href = it.href || it.url || (k === 'exam' && it.slug ? '/exam-updates/' + encodeURIComponent(it.slug) : fallbackHref);
      frag.appendChild(buildSymbolRow({
        kind: k,
        icon: k,
        title: pickBi(it.title_en || it.title, it.title_or, 'Verified Update'),
        meta: buildRowMeta(it, k),
        href: href,
        statusPill: makeStatusPill(it, k)
      }));
    });
    listEl.replaceChildren(frag);
  }

  /* 4. Conditional Returning User Strip (Watchlist + CSO-Q* / CSO-R* / CSO-G*) */
  function readJsonArr(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (_) { return []; }
  }

  function renderReturningStrip() {
    var bar = document.getElementById('cso-home-returning-bar');
    if (!bar) return;

    var savedAlerts = readJsonArr('cso_saved_alerts_v1');
    var savedSchemes = readJsonArr('cso_saved_schemes_v1');
    var wlCount = savedAlerts.length + savedSchemes.length;
    try {
      var wlObj = JSON.parse(localStorage.getItem('cso_candidate_watchlist_v1') || '{}');
      if (wlObj && typeof wlObj === 'object') {
        wlCount += (Array.isArray(wlObj.districts) ? wlObj.districts.length : 0) +
                   (Array.isArray(wlObj.tracks) ? wlObj.tracks.length : 0);
      }
    } catch (_) {}

    var qTickets = readJsonArr('cso_v480_tickets_q').filter(function (c) { return /^CSO-Q/i.test(String(c)); });
    var rTickets = readJsonArr('cso_v480_tickets_r').filter(function (c) { return /^CSO-R/i.test(String(c)); });
    var gTickets = readJsonArr('cso_v482_tickets_g').filter(function (c) { return /^CSO-G/i.test(String(c)); });

    var allTickets = [];
    qTickets.slice(0, 2).forEach(function (c) { allTickets.push({ code: c, href: '/community/ask-doubt' }); });
    rTickets.slice(0, 2).forEach(function (c) { allTickets.push({ code: c, href: '/community/report-correction' }); });
    gTickets.slice(0, 2).forEach(function (c) { allTickets.push({ code: c, href: '/about/contact' }); });

    var hasAny = wlCount > 0 || allTickets.length > 0;
    bar.classList.toggle('h483-is-hidden', !hasAny);
    if (!hasAny) {
      bar.replaceChildren();
      return;
    }

    var frag = document.createDocumentFragment();
    var left = el('div', 'h483-return-group');
    if (wlCount > 0) {
      var wlLink = el('a', 'h483-return-pill');
      wlLink.setAttribute('href', '/student-dashboard/');
      wlLink.appendChild(svgIcon('bookmark', 14));
      wlLink.appendChild(el('span', '', 'Watchlist (' + wlCount + ')'));
      left.appendChild(wlLink);
    }
    if (allTickets.length > 0) {
      var tLabel = el('span', 'h483-return-pill');
      tLabel.appendChild(svgIcon('ticket', 14));
      tLabel.appendChild(el('span', '', 'Active Tickets (' + (qTickets.length + rTickets.length + gTickets.length) + ')'));
      left.appendChild(tLabel);
      allTickets.slice(0, 4).forEach(function (t) {
        var tk = el('a', 'h483-return-pill');
        tk.setAttribute('href', t.href);
        tk.appendChild(el('span', 'h483-return-code', t.code));
        left.appendChild(tk);
      });
    }
    frag.appendChild(left);
    bar.replaceChildren(frag);
  }

  /* 5. Zone 3 — Live Jobs & Exam Board (2-Column Compact Symbol Rows with Subtitle Metadata) */
  var NON_JOB_RE = /\b(revision\s+guide|odia\s+grammar|sahitya|paika\s+rebellion|history\s+milestone|odisha\s+history|odisha\s+geography|geography\s+gk|master\s+notes|study\s+notes|study\s+library|capsule|syllabus|exam\s+pattern|previous\s+year|pyq|editorial|essay|quiz\s+bank|counselling\s+guide|freedom\s+struggle|class\s+10|class\s+12)\b/i;
  var GENUINE_JOB_SIGNAL_RE = /\b(recruitment|vacanc(?:y|ies)|posts?|walk[\s-]?in|guest\s+faculty|contractual\s+teacher|hiring|job\s+alert|apply\s+online|apprentice(?:ship)?)\b/i;

  function isGenuineJobItem(x) {
    if (!x) return false;
    var txt = String(x.title_en || x.title || '') + ' ' + String(x.category || '') + ' ' + String(x.slug || '');
    if (NON_JOB_RE.test(txt)) return false;
    var href = String(x.href || x.url || '');
    if (href.indexOf('/guides/') === 0 && !GENUINE_JOB_SIGNAL_RE.test(txt)) return false;
    return true;
  }

  function renderJobsBoard() {
    var host = document.getElementById('cso-home-jobs-list');
    if (!host || !state.feed) return;
    var cfg = state.liveJobsConfig || { jobs_only_filter: true, max_items: 4 };
    var jobsOnly = cfg.jobs_only_filter !== false;
    var maxItems = Math.max(1, Number(cfg.max_items || 4));
    var jobs = (Array.isArray(state.feed.jobs) ? state.feed.jobs : [])
      .filter(function (x) {
        if (!matchesDistrict(x, state.district)) return false;
        if (jobsOnly && !isGenuineJobItem(x)) return false;
        return true;
      })
      .slice(0, maxItems);
    var frag = document.createDocumentFragment();
    if (!jobs.length) {
      frag.appendChild(el('p', 'h483-empty-row', isOdia() ? 'ଏହି ଜିଲ୍ଲା ପାଇଁ କୌଣସି ସକ୍ରିୟ ବିଜ୍ଞପ୍ତି ନାହିଁ।' : 'No active jobs for this district yet.'));
      host.replaceChildren(frag);
      return;
    }
    jobs.forEach(function (j) {
      var vacNum = Number(j.vacancies || 0);
      var extra = vacNum > 0 ? (vacNum.toLocaleString('en-IN') + ' Posts') : String(j.org_badge || 'Active');
      frag.appendChild(buildSymbolRow({
        kind: 'job',
        icon: 'job',
        title: pickBi(j.title_en, j.title_or, 'Recruitment Notice'),
        meta: buildRowMeta(j, 'job'),
        href: j.href || j.url || '/jobs/',
        extraPill: extra,
        statusPill: makeStatusPill(j, 'job')
      }));
    });
    host.replaceChildren(frag);
  }

  function renderExamsBoard() {
    var host = document.getElementById('cso-home-exams-list');
    if (!host || !state.feed) return;
    var list = getExamBucket(state.examTab);
    var frag = document.createDocumentFragment();
    if (!list.length) {
      var emptyMsg = state.examTab === 'keys'
        ? (isOdia() ? 'କୌଣସି ଉତ୍ତର କୁଞ୍ଜିକା ଏବେ ଉପଲବ୍ଧ ନାହିଁ।' : 'No recent answer keys — check All Exam Updates.')
        : (isOdia() ? 'କୌଣସି ପରୀକ୍ଷା ଅପଡେଟ୍ ଉପଲବ୍ଧ ନାହିଁ।' : 'No updates in this tab yet.');
      frag.appendChild(el('p', 'h483-empty-row', emptyMsg));
      host.replaceChildren(frag);
      return;
    }
    var iconKey = state.examTab === 'keys' ? 'key' : (state.examTab === 'results' ? 'result' : 'admit');
    var kindKey = state.examTab === 'results' ? 'result' : (state.examTab === 'keys' ? 'key' : 'exam');
    var fallbackLbl = state.examTab === 'results' ? 'Result' : (state.examTab === 'keys' ? 'Key' : 'Admit');
    list.slice(0, 4).forEach(function (ex) {
      var href = ex.href || ex.url || (ex.slug ? '/exam-updates/' + encodeURIComponent(ex.slug) : '/exam-updates/');
      var orgBadge = normalizeExamAuthorityBadge(ex, fallbackLbl);
      frag.appendChild(buildSymbolRow({
        kind: kindKey,
        icon: iconKey,
        title: pickBi(ex.title_en, ex.title_or, 'Exam Update'),
        meta: buildRowMeta(ex, kindKey),
        href: href,
        statusPill: el('span', 'h483-pill ' + (state.examTab === 'results' ? 'h483-pill--closing' : 'h483-pill--today'), orgBadge)
      }));
    });
    host.replaceChildren(frag);
  }

  /* 6. Zone 4 Right — Aspirant & Citizen Desk (Top 3 approved Q&As) */
  function renderCommunityDesk() {
    var host = document.getElementById('cso-home-qa-list');
    if (!host) return;
    var posts = state.communityPosts.length
      ? state.communityPosts
      : ((state.feed && Array.isArray(state.feed.community_posts)) ? state.feed.community_posts : []);
    if (!posts.length) return;

    var seenQa = {};
    var uniquePosts = posts.filter(function (p) {
      var k = String(p.slug || p.id || p.title || '').trim().toLowerCase();
      if (!k || seenQa[k]) return false;
      seenQa[k] = true;
      return true;
    });
    if (!uniquePosts.length) return;
    var frag = document.createDocumentFragment();
    uniquePosts.slice(0, 3).forEach(function (p) {
      var pt = String(p.post_type || 'doubt').toLowerCase();
      var href = pt === 'review' ? '/community/exam-reviews' : (pt === 'story' ? '/community/success-stories' : '/community/ask-doubt');
      var row = el('a', 'h483-qa-row');
      row.setAttribute('href', href);

      var ico = el('span', 'h483-row-ico h483-row-ico--qa');
      ico.setAttribute('aria-hidden', 'true');
      ico.appendChild(svgIcon('qa', 16));
      row.appendChild(ico);

      row.appendChild(el('span', 'h483-row-title', String(p.title || 'Aspirant Question')));

      if (Number(p.is_district_helper || 0) === 1 || p.is_district_helper === true) {
        var dh = el('span', 'h483-pill h483-pill--open');
        dh.setAttribute('title', 'Verified District Helper');
        dh.appendChild(svgIcon('shield', 12));
        dh.appendChild(el('span', '', p.helper_district ? (p.helper_district + ' Helper') : 'District Helper'));
        row.appendChild(dh);
      } else if (p.has_mentor_reply || (p.admin_reply && String(p.admin_reply).trim())) {
        var mt = el('span', 'h483-pill h483-pill--info');
        mt.setAttribute('title', 'Mentor Verified Answer');
        mt.appendChild(svgIcon('shield', 12));
        mt.appendChild(el('span', '', 'Mentor'));
        row.appendChild(mt);
      }

      var upCount = Number(p.upvotes || 0);
      var up = el('span', 'h483-qa-upvote', '\u25B2 ' + upCount);
      up.setAttribute('aria-label', upCount + ' upvotes');
      row.appendChild(up);
      frag.appendChild(row);
    });
    host.replaceChildren(frag);
  }

  /* v491: Flagship Schemes — keep exactly 4 unique tiles (dedupe by href, replaceChildren) */
  (function dedupeSchemeTiles() {
    var grid = document.querySelector('.h483-scheme-grid');
    if (!grid) return;
    var seen = {};
    var keep = [];
    Array.prototype.forEach.call(grid.children, function (tile) {
      var k = tile.getAttribute('href') || tile.textContent;
      if (seen[k]) return;
      seen[k] = true;
      keep.push(tile);
    });
    if (keep.length !== grid.children.length) grid.replaceChildren.apply(grid, keep.slice(0, 4));
  })();

  /* 7. Wire Interactive Controls */
  function wireControls() {
    // Latest Updates 4 tabs
    var luTabs = document.querySelectorAll('[data-lu-tab]');
    luTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-lu-tab') || 'all';
        state.luTab = next;
        luTabs.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderLatestUpdates();
      });
    });

    // Zone 3 Right Exam tabs (Admit / Keys / Results)
    var exTabs = document.querySelectorAll('[data-exam-tab]');
    exTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-exam-tab') || 'admit';
        state.examTab = next;
        exTabs.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderExamsBoard();
      });
    });

    // 30-District selector inside Hero Search Bar
    var distSel = document.getElementById('cso-dist-select');
    if (distSel) {
      distSel.addEventListener('change', function () {
        state.district = String(distSel.value || '').trim();
        renderLatestUpdates();
        renderJobsBoard();
      });
    }

    // Cmd/Ctrl+K pill opens Instant Search Overlay
    var kbdBtn = document.getElementById('cso-search-kbd');
    if (kbdBtn) {
      kbdBtn.addEventListener('click', function () {
        if (window.CSOInstantSearch && typeof window.CSOInstantSearch.open === 'function') {
          window.CSOInstantSearch.open();
        } else {
          var inp = document.getElementById('cso-ask-input');
          if (inp) inp.focus();
        }
      });
    }

    // Re-render bilingual labels on language switch
    function onLangSync() {
      var od = isOdia();
      document.querySelectorAll('[data-en][data-or]').forEach(function (node) {
        var v = od ? node.getAttribute('data-or') : node.getAttribute('data-en');
        if (v) node.textContent = v;
      });
      renderLatestUpdates();
      renderJobsBoard();
      renderExamsBoard();
    }
    window.addEventListener('cso:langchange', onLangSync);
    window.addEventListener('storage', function (ev) {
      if (!ev || !ev.key || ev.key.indexOf('cso_') === 0) {
        renderReturningStrip();
      }
      if (ev && (ev.key === 'cso_lang_pref' || ev.key === 'cso_lang')) {
        onLangSync();
      }
    });
  }

  /* 8. Hydrate Live D1 APIs in Parallel */
  function boot() {
    wireControls();
    renderReturningStrip();

    fetch('/api/public/home-feed', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok) return;
        state.feed = data;
        renderBroadcast(data.broadcast);
        renderHeroKpis();
        renderLatestUpdates();
        renderJobsBoard();
        renderExamsBoard();
        renderCommunityDesk();
      })
      .catch(function () {});

    fetch('/api/public/exam-updates/list?limit=12', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        state.examUpdatesList = data.items;
        if (state.feed) {
          renderLatestUpdates();
          renderExamsBoard();
        }
      })
      .catch(function () {});

    var isDraftPreview = /[?&]preview=draft\b/.test(window.location.search || '');
    fetch(isDraftPreview ? '/api/public/exam-updates-live?preview=draft' : '/api/public/exam-updates-live', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items) || !data.items.length) return;
        state.examUpdatesList = data.items;
        if (state.feed) {
          renderLatestUpdates();
          renderExamsBoard();
        }
      })
      .catch(function () {});

    fetch(isDraftPreview ? '/api/public/schemes-live?preview=draft' : '/api/public/schemes-live', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.flagshipSchemes) || !data.flagshipSchemes.length) return;
        if (!state.feed) state.feed = {};
        state.feed.schemes = data.flagshipSchemes;
        renderLatestUpdates();
      })
      .catch(function () {});

    fetch('/api/public/community/posts?limit=6', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var arr = (data && Array.isArray(data.posts)) ? data.posts : ((data && Array.isArray(data.items)) ? data.items : []);
        if (!arr.length) return;
        state.communityPosts = arr;
        renderCommunityDesk();
      })
      .catch(function () {});

    // v516: Deduplicate footer links cleanly (zero duplicate Jobs / Current Affairs / About CSO)
    document.querySelectorAll('footer .cso-footer-col').forEach(function (col) {
      var seenHrefs = {};
      var seenLabels = {};
      col.querySelectorAll('a').forEach(function (a) {
        var h = (a.getAttribute('href') || '').trim().toLowerCase();
        var l = (a.textContent || '').trim().toLowerCase();
        if ((h && seenHrefs[h]) || (l && seenLabels[l])) {
          a.remove();
        } else {
          if (h) seenHrefs[h] = true;
          if (l) seenLabels[l] = true;
        }
      });
    });

    // v516: Live 11-Zone Home Page Studio sync (+ Admin ?preview=draft support)
    var isDraftPreview = /[?&]preview=draft\b/.test(window.location.search || '');
    fetch(isDraftPreview ? '/api/public/homepage-live?preview=draft' : '/api/public/homepage-live', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (live) {
        if (!live || !live.ok || !Array.isArray(live.sections)) return;
        var secMap = {};
        live.sections.forEach(function (s) { secMap[s.section_key] = s; });

        // 1. Breaking Alert Ribbon above Hero
        if (secMap.breaking_ribbon && Number(secMap.breaking_ribbon.is_enabled) === 1) {
          try {
            var bCfg = JSON.parse(secMap.breaking_ribbon.config_json || '{}');
            var notExpired = !bCfg.expire_at || bCfg.expire_at > new Date().toISOString();
            var msg = pickBi(bCfg.message_en, bCfg.message_or, '');
            if (notExpired && msg && !document.getElementById('cso-breaking-ribbon')) {
              var rib = el('div', 'h483-breaking-ribbon');
              rib.id = 'cso-breaking-ribbon';
              rib.appendChild(el('span', '', msg));
              if (bCfg.cta_label && bCfg.cta_url) {
                var cta = el('a', 'h483-breaking-cta', bCfg.cta_label);
                cta.href = safeHref(bCfg.cta_url, '/exam-updates/');
                rib.appendChild(cta);
              }
              var mainEl = document.getElementById('main-content');
              if (mainEl && mainEl.firstChild) mainEl.insertBefore(rib, mainEl.firstChild);
            }
          } catch (_) {}
        }

        // 2. Sync Active Languages across Header & Footer
        if (secMap.header_nav && secMap.header_nav.config_json) {
          try {
            var hCfg = JSON.parse(secMap.header_nav.config_json);
            if (Array.isArray(hCfg.active_languages) && hCfg.active_languages.length) {
              document.querySelectorAll('[data-cso-lang]').forEach(function (btn) {
                var code = btn.getAttribute('data-cso-lang');
                btn.hidden = hCfg.active_languages.indexOf(code) === -1;
              });
            }
          } catch (_) {}
        }

        // 3. Apply Section Visibility & Latest Jobs Feed Hygiene Rules
        var domMap = {
          hero_command: 'cso-hero',
          latest_updates: 'cso-latest-updates-card',
          on_device_utilities: 'cso-home-utilities',
          trust_rail: 'cso-home-trust-strip'
        };
        Object.keys(domMap).forEach(function (k) {
          var node = document.getElementById(domMap[k]);
          if (!node) return;
          var sec = secMap[k];
          if (sec && !live.preview && Number(sec.is_enabled) === 0) node.hidden = true;
          else if (sec) node.hidden = false;
        });

        if (secMap.hero_command && secMap.hero_command.config_json) {
          try {
            var cfg = JSON.parse(secMap.hero_command.config_json);
            var askIn = document.getElementById('cso-ask-input');
            var ph = pickBi(cfg.placeholder_en || cfg.placeholder, cfg.placeholder_or, '');
            if (askIn && ph) askIn.placeholder = ph;
          } catch (_) {}
        }

        if (secMap.latest_jobs && secMap.latest_jobs.config_json) {
          try {
            var jCfg = JSON.parse(secMap.latest_jobs.config_json);
            jCfg.max_items = secMap.latest_jobs.max_items || 4;
            state.liveJobsConfig = jCfg;
            if (state.feed) renderJobsBoard();
          } catch (_) {}
        }

        // 4. Live-sync Study Library Spotlight card from Home Page Studio
        var studySpotEl = document.getElementById('cso-home-study-spotlight');
        if (studySpotEl && Array.isArray(live.items)) {
          var studyItem = live.items.find(function (it) {
            return it && (it.id === 'hl_aspirant_study_library' || (it.section_key === 'aspirant_desk' && String(it.target_url || '').indexOf('/study-library') === 0));
          });
          if (studyItem) {
            studySpotEl.href = safeHref(studyItem.target_url, '/study-library/');
            var titleNode = studySpotEl.querySelector('.h483-row-title');
            var badgeNode = studySpotEl.querySelector('.h483-pill');
            if (titleNode) {
              var enTxt = studyItem.title_en + (studyItem.subtitle_en ? ' — ' + studyItem.subtitle_en : '');
              var orTxt = (studyItem.title_or || studyItem.title_en) + (studyItem.subtitle_or ? ' — ' + studyItem.subtitle_or : '');
              titleNode.setAttribute('data-en', enTxt);
              titleNode.setAttribute('data-or', orTxt);
              titleNode.textContent = pickBi(enTxt, orTxt, enTxt);
            }
            if (badgeNode && studyItem.badge_text) {
              badgeNode.textContent = studyItem.badge_text;
            }
          }
        }
      })
      .catch(function () {});

    // v570: Keep navbar Search compact while the hero 'Ask CSOdisha' command bar is visible
    var heroForm = document.getElementById('sf');
    if (heroForm && typeof window.IntersectionObserver === 'function') {
      document.body.classList.add('cso-hero-search-visible');
      var heroSearchObs = new window.IntersectionObserver(function (entries) {
        if (!entries || !entries.length) return;
        document.body.classList.toggle('cso-hero-search-visible', !!entries[0].isIntersecting);
      }, { threshold: 0.15 });
      heroSearchObs.observe(heroForm);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

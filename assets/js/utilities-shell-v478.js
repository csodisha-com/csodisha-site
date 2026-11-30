/**
 * v478 Utilities Shared Shell — Launcher Search, Sibling Pill Scroll Arrows,
 * sessionStorage Photo Handoff (CSOUtilHandoff) & .ics Download Helper.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function (root) {
  'use strict';

  var PHOTO_KEY = 'cso_util_handoff_photo_v478';

  function saveHandoffPhoto(dataUrl, meta) {
    try {
      sessionStorage.setItem(PHOTO_KEY, JSON.stringify({ dataUrl: dataUrl, meta: meta || {}, ts: Date.now() }));
      return true;
    } catch (_) { return false; }
  }

  function loadHandoffPhoto() {
    try {
      var raw = sessionStorage.getItem(PHOTO_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return (parsed && parsed.dataUrl) ? parsed : null;
    } catch (_) { return null; }
  }

  function clearHandoffPhoto() {
    try { sessionStorage.removeItem(PHOTO_KEY); } catch (_) {}
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 1500);
  }

  function downloadIcs(filename, events) {
    var esc = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Common Sense Odisha//Odisha Calendar 2026-27//EN'];
    (events || []).forEach(function (ev, idx) {
      var m = String(ev.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
      var dt = m ? (m[1] + m[2] + m[3]) : '20260401';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:cso-cal-' + dt + '-' + idx + '@csodisha.com');
      lines.push('DTSTAMP:20261129T000000Z');
      lines.push('DTSTART;VALUE=DATE:' + dt);
      lines.push('SUMMARY:' + esc(ev.title || 'Odisha Event'));
      lines.push('DESCRIPTION:' + esc(ev.notes || 'Common Sense Odisha Calendar'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    downloadBlob(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }), filename);
  }

  function boot() {
    // Wire horizontal sibling strip arrow controls
    var wrap = document.querySelector('.ut-sibling-wrap');
    if (wrap) {
      var strip = wrap.querySelector('.ut-sibling-strip');
      var prev = wrap.querySelector('[data-ut-scroll="prev"]');
      var next = wrap.querySelector('[data-ut-scroll="next"]');
      if (strip && prev) prev.addEventListener('click', function () { strip.scrollBy({ left: -240, behavior: 'smooth' }); });
      if (strip && next) next.addEventListener('click', function () { strip.scrollBy({ left: 240, behavior: 'smooth' }); });
    }

    // Wire unified launcher search on /utilities/
    var searchIn = document.getElementById('csoUtilLauncherSearch');
    var countEl = document.getElementById('csoUtilLauncherCount');
    if (searchIn) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.ut-hub-card'));
      var links = Array.prototype.slice.call(document.querySelectorAll('.ut-tool-link'));
      searchIn.addEventListener('input', function () {
        var q = searchIn.value.trim().toLowerCase();
        var visible = 0;
        links.forEach(function (a) {
          var hay = (a.textContent + ' ' + (a.getAttribute('data-keywords') || '')).toLowerCase();
          var hit = !q || hay.indexOf(q) !== -1;
          a.hidden = !hit;
          if (hit) visible += 1;
        });
        cards.forEach(function (c) {
          var any = Array.prototype.some.call(c.querySelectorAll('.ut-tool-link'), function (a) { return !a.hidden; });
          c.hidden = !any;
        });
        if (countEl) countEl.textContent = visible + ' / ' + links.length + ' tools';
      });

      // Live D1 sync via /api/public/utilities-live (+ ?preview=draft for admins)
      var wantDraft = false;
      try { wantDraft = new URLSearchParams(root && root.location ? root.location.search : '').get('preview') === 'draft'; } catch (_) {}
      fetch('/api/public/utilities-live' + (wantDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (d) {
          if (!d || !Array.isArray(d.utilities) || !d.utilities.length) return;
          var byRoute = {};
          d.utilities.forEach(function (u) { byRoute[u.route_path] = u; });
          var activeCount = 0;
          links.forEach(function (a) {
            var href = a.getAttribute('href') || '';
            var u = byRoute[href];
            if (!u) return;
            if (!wantDraft && Number(u.is_enabled) === 0) {
              a.hidden = true;
              return;
            }
            activeCount += 1;
            var kw = [u.title_en, u.title_or, u.summary_en, u.badge_label].filter(Boolean).join(' ');
            if (kw) a.setAttribute('data-keywords', (a.getAttribute('data-keywords') || '') + ' ' + kw);
          });
          if (countEl && activeCount > 0) countEl.textContent = activeCount + ' / ' + activeCount + ' tools';
          if (wantDraft && d.previewMode === 'draft') {
            var launcher = document.getElementById('cso-utilities-launcher');
            if (launcher) {
              var banner = document.createElement('div');
              banner.className = 'ut-status ut-status--ok';
              banner.textContent = '👁️ Admin Draft Preview Mode active — synced live from Utilities & Atlas Studio (D1).';
              launcher.insertBefore(banner, launcher.firstChild);
            }
          }
        });
    }
  }

  var api = {
    saveHandoffPhoto: saveHandoffPhoto,
    loadHandoffPhoto: loadHandoffPhoto,
    clearHandoffPhoto: clearHandoffPhoto,
    downloadBlob: downloadBlob,
    downloadIcs: downloadIcs,
    boot: boot
  };
  if (root) root.CSOUtilHandoff = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : null);

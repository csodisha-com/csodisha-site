/**
 * v476 Scheme Detail SSR Reader Client Hydrator (/schemes/<slug>)
 * Wires the interactive local Documents Checklist (localStorage persistence) and .ics Deadline Reminder export.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function boot() {
    var listEl = document.getElementById('cso-scheme-docs-checklist');
    var progEl = document.getElementById('csoSchemeDocsProgress');
    if (listEl) {
      var slug = listEl.getAttribute('data-scheme-slug') || 'scheme';
      var storageKey = 'cso_scheme_docs_v476:' + slug;
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) { saved = {}; }

      var boxes = listEl.querySelectorAll('.sr-doc-cb');
      function updateProgress() {
        var total = boxes.length;
        var done = 0;
        boxes.forEach(function (cb) {
          var idx = cb.getAttribute('data-doc-idx');
          var item = cb.closest('.sr-doc-item');
          if (cb.checked) done += 1;
          if (item) item.classList.toggle('is-checked', cb.checked);
          saved[idx] = cb.checked ? 1 : 0;
        });
        if (progEl) progEl.textContent = done + ' / ' + total + ' Ready';
        try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (_) {}
      }

      boxes.forEach(function (cb) {
        var idx = cb.getAttribute('data-doc-idx');
        if (saved[idx]) cb.checked = true;
        cb.addEventListener('change', updateProgress);
      });
      updateProgress();
    }

    var icsBtn = document.getElementById('csoSchemeIcsBtn');
    if (icsBtn) {
      icsBtn.addEventListener('click', function () {
        var title = icsBtn.getAttribute('data-ics-title') || 'Odisha Scheme Reminder';
        var rawDate = icsBtn.getAttribute('data-ics-date') || '2026-12-31';
        var url = icsBtn.getAttribute('data-ics-url') || window.location.href;
        var desc = icsBtn.getAttribute('data-ics-desc') || 'Verified scheme deadline reminder from Common Sense Odisha.';
        var m = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
        var dt = m ? (m[1] + m[2] + m[3]) : '20261231';
        var esc = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
        var ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//Common Sense Odisha//Scheme Reminder//EN',
          'BEGIN:VEVENT',
          'UID:cso-scheme-' + dt + '@csodisha.com',
          'DTSTAMP:20261129T000000Z',
          'DTSTART;VALUE=DATE:' + dt,
          'SUMMARY:' + esc(title),
          'DESCRIPTION:' + esc(desc + ' | ' + url),
          'URL:' + url,
          'END:VEVENT',
          'END:VCALENDAR'
        ].join('\r\n') + '\r\n';
        var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        var dlUrl = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = dlUrl;
        a.download = (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'scheme-reminder') + '.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(dlUrl); } catch (_) {} }, 1500);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

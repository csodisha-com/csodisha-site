/**
 * v548 Scheme Detail SSR Reader Client Hydrator (/schemes/<slug>)
 * Wires:
 *  1) Interactive Citizen Eligibility & DBT Readiness Checker (localStorage persistence + live verdict)
 *  2) Interactive local Documents Checklist (localStorage persistence)
 *  3) 1-Click .ics Scheme Deadline Calendar export
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function boot() {
    // 1. Interactive Citizen Eligibility & DBT Readiness Checker
    var dbtGrid = document.getElementById('cso-scheme-dbt-checker');
    var dbtVerdict = document.getElementById('csoSchemeDbtVerdict');
    if (dbtGrid) {
      var dbtSlug = dbtGrid.getAttribute('data-scheme-slug') || 'scheme';
      var dbtStorageKey = 'cso_scheme_dbt_v548:' + dbtSlug;
      var dbtSaved = {};
      try { dbtSaved = JSON.parse(localStorage.getItem(dbtStorageKey) || '{}') || {}; } catch (_) { dbtSaved = {}; }

      var dbtBoxes = dbtGrid.querySelectorAll('.sr-dbt-cb');
      function updateDbtReadiness() {
        var total = dbtBoxes.length;
        var done = 0;
        dbtBoxes.forEach(function (cb) {
          var key = cb.getAttribute('data-dbt-key') || cb.getAttribute('data-dbt-idx') || '';
          var item = cb.closest('.sr-dbt-item');
          if (cb.checked) done += 1;
          if (item) item.classList.toggle('is-checked', cb.checked);
          dbtSaved[key] = cb.checked ? 1 : 0;
        });
        if (dbtVerdict) {
          var allReady = total > 0 && done === total;
          dbtVerdict.classList.toggle('is-ready', allReady);
          dbtVerdict.textContent = allReady
            ? ('✓ DBT & Eligibility Ready (' + done + ' / ' + total + ')')
            : (done + ' / ' + total + ' Checked');
        }
        try { localStorage.setItem(dbtStorageKey, JSON.stringify(dbtSaved)); } catch (_) {}
      }

      dbtBoxes.forEach(function (cb) {
        var key = cb.getAttribute('data-dbt-key') || cb.getAttribute('data-dbt-idx') || '';
        if (dbtSaved[key]) cb.checked = true;
        cb.addEventListener('change', updateDbtReadiness);
      });
      updateDbtReadiness();
    }

    // 2. Interactive Documents Checklist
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

    // 3. 1-Click .ics Scheme Deadline Calendar Download
    var icsBtn = document.getElementById('csoSchemeIcsBtn');
    if (icsBtn) {
      icsBtn.addEventListener('click', function () {
        var title = icsBtn.getAttribute('data-ics-title') || 'Odisha Scheme Reminder';
        var rawDate = icsBtn.getAttribute('data-ics-date') || '2026-12-31';
        var url = icsBtn.getAttribute('data-ics-url') || window.location.href;
        var desc = icsBtn.getAttribute('data-ics-desc') || 'Verified scheme deadline reminder from Common Sense Odisha.';
        var m = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
        var dt = m ? (m[1] + m[2] + m[3]) : '20261231';
        var nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
        var esc = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
        var ics = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//Common Sense Odisha//Scheme Reminder//EN',
          'BEGIN:VEVENT',
          'UID:cso-scheme-' + dt + '@csodisha.com',
          'DTSTAMP:' + nowStamp,
          'DTSTART;VALUE=DATE:' + dt,
          'SUMMARY:' + esc(title + ' — Application Deadline'),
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

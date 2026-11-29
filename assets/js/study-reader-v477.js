/**
 * v477 Study Reader Client Hydrator (/study-library/<slug>)
 * Wires interactive Topic/Chapter Revision Checklist synced with My Study Pack,
 * Save to My Study Pack button, Inline PDF Viewer + Full Screen toggle, and 1-Tap Clean Print.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var PACK_KEY = 'cso_my_study_pack_v477';

  function boot() {
    var listEl = document.getElementById('cso-study-rev-checklist');
    var progEl = document.getElementById('csoStudyRevProgress');
    if (listEl) {
      var slug = listEl.getAttribute('data-study-slug') || 'study';
      var key = 'cso_study_topics_v477:' + slug;
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { saved = {}; }
      var boxes = listEl.querySelectorAll('.slr-topic-cb');

      function update() {
        var total = boxes.length;
        var done = 0;
        boxes.forEach(function (cb) {
          var idx = cb.getAttribute('data-topic-idx');
          var li = cb.closest('.slr-check-item');
          if (cb.checked) done += 1;
          if (li) li.classList.toggle('is-checked', cb.checked);
          saved[idx] = cb.checked ? 1 : 0;
        });
        if (progEl) progEl.textContent = done + ' / ' + total + ' Revised';
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {}
      }

      boxes.forEach(function (cb) {
        var idx = cb.getAttribute('data-topic-idx');
        if (saved[idx]) cb.checked = true;
        cb.addEventListener('change', update);
      });
      update();
    }

    var saveBtn = document.getElementById('csoStudySavePackBtn');
    if (saveBtn) {
      var sSlug = saveBtn.getAttribute('data-slug') || '';
      var sTitle = saveBtn.getAttribute('data-title') || sSlug;
      function paintSave() {
        var pack = {};
        try { pack = JSON.parse(localStorage.getItem(PACK_KEY) || '{}') || {}; } catch (_) {}
        var has = Boolean(pack[sSlug]);
        saveBtn.textContent = has ? '✓ Saved in My Study Pack' : '★ Save to My Study Pack';
      }
      saveBtn.addEventListener('click', function () {
        var pack = {};
        try { pack = JSON.parse(localStorage.getItem(PACK_KEY) || '{}') || {}; } catch (_) {}
        if (pack[sSlug]) delete pack[sSlug];
        else pack[sSlug] = { title: sTitle, savedAt: new Date().toISOString() };
        try { localStorage.setItem(PACK_KEY, JSON.stringify(pack)); } catch (_) {}
        paintSave();
      });
      paintSave();
    }

    var printBtn = document.getElementById('csoStudyPrintBtn');
    if (printBtn) {
      printBtn.addEventListener('click', function () { window.print(); });
    }

    var pdfToggle = document.getElementById('csoStudyPdfToggle');
    var pdfFull = document.getElementById('csoStudyPdfFull');
    var pdfMount = document.getElementById('csoStudyPdfMount');
    if (pdfToggle && pdfMount) {
      var mounted = false;
      pdfToggle.addEventListener('click', function () {
        var pdfUrl = pdfToggle.getAttribute('data-pdf-url') || '';
        if (!pdfUrl) return;
        if (!mounted) {
          var iframe = document.createElement('iframe');
          iframe.className = 'slr-pdf-iframe';
          iframe.src = pdfUrl;
          iframe.title = 'Study Material PDF Viewer';
          pdfMount.appendChild(iframe);
          mounted = true;
        }
        var open = pdfMount.hidden;
        pdfMount.hidden = !open;
        if (pdfFull) pdfFull.hidden = !open;
        pdfToggle.textContent = open ? '✕ Hide Inline PDF' : '📖 Open Inline PDF Viewer';
      });
      if (pdfFull) {
        pdfFull.addEventListener('click', function () {
          var fs = pdfMount.classList.toggle('is-fullscreen');
          if (document.body) document.body.classList.toggle('cso-pdf-open', fs);
          pdfFull.textContent = fs ? '✕ Exit Full Screen' : '⤢ Full Screen';
        });
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

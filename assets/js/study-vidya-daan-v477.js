/**
 * v477 CSO Vidya Daan — Share & Request Notes (/study-library/share/)
 * Tab 1: Share Study Material with Live 'Already Uploaded?' Duplicate Checker, PDF <= 15 MB upload,
 *        30-district contributor credit, originality declaration & Fulfill an Open Request selector.
 * Tab 2: Request a Note, Book, or PYQ + live Community Wishlist Board with 1-click +1 Me Too upvote.
 * Strict CSP: DOM APIs only, zero innerHTML, zero .style.*
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOVidyaDaanV477 = api;
  if (root && root.document && !root.__CSO_VIDYA_DAAN_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var ODISHA_DISTRICTS = [
    'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati',
    'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput',
    'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];

  var SECTIONS = [
    ['school', '🏫 CSO School Desk (Nursery–12)'],
    ['notes', '📝 Subject-Wise Notes'],
    ['gk', '🌍 General Knowledge (GK)'],
    ['current-affairs', '🗞️ Current Affairs (PDFs)'],
    ['syllabus', '📋 Exam Syllabus & Pattern'],
    ['pyqs', '🗂️ Previous Year Papers (PYQs)']
  ];

  var VARIATIONS = [
    ['', 'New / Original Resource'],
    ['Solved Answer Key', 'Solved Answer Key'],
    ['Different Shift / Set', 'Different Shift / Set'],
    ['Odia Translation', 'Odia Translation (ଓଡ଼ିଆ ଅନୁବାଦ)'],
    ['Updated 2026-27 Edition', 'Updated 2026–27 Edition']
  ];

  var MAX_PDF_BYTES = 15 * 1024 * 1024;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function mount() {
    var rootEl = document.getElementById('cso-vidya-daan-root');
    if (!rootEl) return;
    var tabsHost = rootEl.querySelector('.vd-tabs');
    var panelHost = rootEl.querySelector('.vd-host');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!tabsHost || !panelHost) return;

    var state = {
      tab: (win && win.location && win.location.hash === '#request') ? 'request' : 'share',
      requests: [],
      fulfillReq: null,
      dupTimer: null
    };

    function loadRequests() {
      return fetch('/api/public/study-library/requests', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : { items: [] }; })
        .catch(function () { return { items: [] }; })
        .then(function (d) {
          state.requests = (d && Array.isArray(d.items)) ? d.items : [];
          if (countPill) countPill.textContent = state.requests.length + ' community requests';
          return state.requests;
        });
    }

    function drawTabs() {
      tabsHost.replaceChildren();
      var t1 = el('button', 'jv-cat' + (state.tab === 'share' ? ' is-active' : ''), '📤 Tab 1: Share Study Material (PDF / Notes)');
      t1.type = 'button';
      t1.addEventListener('click', function () { state.tab = 'share'; draw(); });
      var t2 = el('button', 'jv-cat' + (state.tab === 'request' ? ' is-active' : ''), '🙋 Tab 2: Request a Note, Book, or PYQ (' + state.requests.length + ')');
      t2.type = 'button';
      t2.addEventListener('click', function () { state.tab = 'request'; draw(); });
      tabsHost.append(t1, t2);
    }

    function mkField(id, lbl, node, full) {
      var w = el('div', 'vd-field' + (full ? ' vd-field--full' : ''));
      var l = el('label', '', lbl); l.setAttribute('for', id);
      node.id = id;
      w.append(l, node);
      return w;
    }

    function drawShareTab() {
      var panel = el('section', 'vd-panel');
      panel.appendChild(el('h2', '', 'Share Study Material with Odisha Learners (CSO Vidya Daan)'));
      panel.appendChild(el('p', 'sl-summary', 'Upload verified PDFs (up to 15 MB) or paste clean chapter/exam notes. Every verified contribution credits your name & Odisha district.'));

      var form = el('form', '');
      var grid = el('div', 'vd-form-grid');

      var selSec = el('select', '');
      SECTIONS.forEach(function (s) { selSec.appendChild(new Option(s[1], s[0])); });
      if (state.fulfillReq && state.fulfillReq.study_section) selSec.value = state.fulfillReq.study_section;

      var selReq = el('select', '');
      selReq.appendChild(new Option('None (New Contribution)', ''));
      state.requests.filter(function (r) { return r.status !== 'fulfilled'; }).forEach(function (r) {
        selReq.appendChild(new Option('#' + r.id + ' — ' + r.title_en + ' (' + r.upvote_count + ' upvotes)', String(r.id)));
      });
      if (state.fulfillReq) selReq.value = String(state.fulfillReq.id);

      var inTitle = el('input', '');
      inTitle.type = 'text';
      inTitle.required = true;
      inTitle.placeholder = 'e.g. OSSSC RI 2024 Shift-2 Official Question Paper & Key / Class 10 Odia Grammar';
      if (state.fulfillReq) inTitle.value = state.fulfillReq.title_en;

      var inTitleOr = el('input', '');
      inTitleOr.type = 'text';
      inTitleOr.placeholder = 'ଓଡ଼ିଆ ଶୀର୍ଷକ (ଇଚ୍ଛାଧୀନ)';

      var inBoard = el('input', '');
      inBoard.type = 'text';
      inBoard.placeholder = 'e.g. OPSC, OSSC, OSSSC, BSE Odisha, CHSE, NCERT';
      if (state.fulfillReq) inBoard.value = state.fulfillReq.exam_board || state.fulfillReq.school_board || '';

      var inClass = el('input', '');
      inClass.type = 'text';
      inClass.placeholder = 'Class / Year (e.g. Class 10, +2 Science, 2025)';
      if (state.fulfillReq) inClass.value = state.fulfillReq.school_class_label || state.fulfillReq.paper_year || '';

      var inSubj = el('input', '');
      inSubj.type = 'text';
      inSubj.placeholder = 'Subject (e.g. Odisha GK, Odia Grammar, Mathematics)';
      if (state.fulfillReq) inSubj.value = state.fulfillReq.subject_tag || '';

      var selVar = el('select', '');
      VARIATIONS.forEach(function (v) { selVar.appendChild(new Option(v[1], v[0])); });

      var inPdf = el('input', '');
      inPdf.type = 'file';
      inPdf.accept = 'application/pdf,.pdf';

      var inNotes = el('textarea', '');
      inNotes.placeholder = 'Or type/paste structured study notes, key formulas, or chapter summary (if not uploading a PDF)…';

      var inName = el('input', ''); inName.type = 'text'; inName.required = true; inName.placeholder = 'Your Full Name (for contributor credit)';
      var selDist = el('select', '');
      ODISHA_DISTRICTS.forEach(function (d) { selDist.appendChild(new Option(d, d)); });
      selDist.value = 'Khordha';
      var inRole = el('select', '');
      ['Aspirant / Student', 'School / College Teacher', 'Selected Officer / Mentor', 'Parent / Educator'].forEach(function (rl) { inRole.appendChild(new Option(rl, rl)); });
      var inContact = el('input', ''); inContact.type = 'text'; inContact.placeholder = 'Private email or phone (never shown publicly)';

      // Honeypot
      var hp = el('input', 'vd-hp'); hp.type = 'text'; hp.name = 'website_hp'; hp.tabIndex = -1; hp.autocomplete = 'off';

      grid.append(
        mkField('vdSec', 'Target Study Section *', selSec),
        mkField('vdFulfill', 'Fulfill an Open Student Request (Optional)', selReq),
        mkField('vdTitle', 'Resource Title (English) *', inTitle, true),
        mkField('vdTitleOr', 'Resource Title (ଓଡ଼ିଆ — Optional)', inTitleOr),
        mkField('vdBoard', 'Exam Board / School Board', inBoard),
        mkField('vdClass', 'Class / Paper Year', inClass),
        mkField('vdSubj', 'Subject / Topic', inSubj),
        mkField('vdVar', 'Is this a Special Edition / Variation?', selVar),
        mkField('vdPdf', 'Upload PDF File (Max 15 MB, %PDF- verified)', inPdf, true),
        mkField('vdNotes', 'Structured Text Notes (Optional if PDF attached)', inNotes, true),
        mkField('vdName', 'Contributor Name *', inName),
        mkField('vdDist', 'Odisha District (30 Districts) *', selDist),
        mkField('vdRole', 'Contributor Role', inRole),
        mkField('vdContact', 'Private Contact (Editorial Verification Only)', inContact)
      );

      // Live "Already Uploaded?" Duplicate Checker box
      var dupBox = el('div', 'vd-dup-box');
      dupBox.hidden = true;

      function runDupCheck() {
        var q = (inTitle.value || '').trim();
        if (q.length < 4) { dupBox.hidden = true; return; }
        fetch('/api/public/study-library/list?q=' + encodeURIComponent(q), { credentials: 'same-origin' })
          .then(function (r) { return r.ok ? r.json() : { items: [] }; })
          .catch(function () { return { items: [] }; })
          .then(function (d) {
            var hits = (d && Array.isArray(d.items)) ? d.items.slice(0, 3) : [];
            if (!hits.length) { dupBox.hidden = true; return; }
            dupBox.replaceChildren();
            dupBox.hidden = false;
            dupBox.appendChild(el('strong', '', 'Already Uploaded? Similar verified resources exist in CSO Study Library:'));
            var ul = el('ul', 'vd-dup-list');
            hits.forEach(function (h) {
              var li = el('li', '');
              var a = el('a', 'sl-title-link', h.title_en);
              a.href = '/study-library/' + encodeURIComponent(h.slug);
              a.target = '_blank'; a.rel = 'noopener noreferrer';
              li.appendChild(a);
              ul.appendChild(li);
            });
            dupBox.appendChild(ul);
            dupBox.appendChild(el('span', '', 'If you are sharing a Solved Answer Key, Different Shift / Set, Odia Translation, or Updated 2026–27 Edition, select it in the Variation dropdown above and continue.'));
          });
      }

      inTitle.addEventListener('input', function () {
        clearTimeout(state.dupTimer);
        state.dupTimer = setTimeout(runDupCheck, 320);
      });

      var origLbl = el('label', 'vd-check-row');
      var origCb = el('input', ''); origCb.type = 'checkbox'; origCb.required = true;
      origLbl.append(origCb, el('span', '', 'I confirm this is my original study note, a public-domain Govt/SCERT/NCERT/official exam PDF, or fair educational resource with no pirated commercial textbooks.'));

      var submitBtn = el('button', 'jv-btn jv-btn--primary', '📤 Submit to CSO Vidya Daan Queue');
      submitBtn.type = 'submit';
      var statusEl = el('div', 'vd-status-msg'); statusEl.hidden = true;

      form.append(grid, hp, dupBox, origLbl, submitBtn, statusEl);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        statusEl.hidden = true; statusEl.classList.remove('is-err');
        var f = inPdf.files && inPdf.files[0];
        if (f && f.size > MAX_PDF_BYTES) {
          statusEl.hidden = false; statusEl.classList.add('is-err');
          statusEl.textContent = 'PDF exceeds the 15 MB limit. Please compress and try again.';
          return;
        }
        submitBtn.disabled = true;
        var fd = new FormData();
        fd.append('submission_type', 'share');
        fd.append('study_section', selSec.value);
        fd.append('fulfills_request_id', selReq.value);
        fd.append('title_en', inTitle.value.trim());
        fd.append('title_or', inTitleOr.value.trim());
        fd.append('exam_board', inBoard.value.trim());
        fd.append('school_class_label', inClass.value.trim());
        fd.append('paper_year', inClass.value.trim());
        fd.append('subject_tag', inSubj.value.trim());
        fd.append('variation_tag', selVar.value);
        fd.append('notes_body', inNotes.value.trim());
        fd.append('contributor_name', inName.value.trim());
        fd.append('contributor_district', selDist.value);
        fd.append('contributor_role', inRole.value);
        fd.append('contributor_contact', inContact.value.trim());
        fd.append('originality_confirmed', origCb.checked ? '1' : '0');
        fd.append('website_hp', hp.value);
        if (f) fd.append('pdf_file', f);

        fetch('/api/public/study-library/submit', { method: 'POST', body: fd, credentials: 'same-origin' })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
          .then(function (res) {
            submitBtn.disabled = false;
            statusEl.hidden = false;
            if (!res.ok) {
              statusEl.classList.add('is-err');
              statusEl.textContent = (res.data && (res.data.message || res.data.error)) || 'Submission failed. Please check fields.';
              return;
            }
            statusEl.textContent = '✓ ' + (res.data.message || 'Submitted for editorial verification!');
            form.reset();
            dupBox.hidden = true;
            state.fulfillReq = null;
          })
          .catch(function () {
            submitBtn.disabled = false;
            statusEl.hidden = false; statusEl.classList.add('is-err');
            statusEl.textContent = 'Network error. Please retry.';
          });
      });

      panel.appendChild(form);
      panelHost.appendChild(panel);
    }

    function drawRequestTab() {
      var panel = el('section', 'vd-panel');
      panel.appendChild(el('h2', '', 'Request a Note, Textbook, Syllabus, or PYQ'));
      panel.appendChild(el('p', 'sl-summary', 'Tell us what study material you need — other Odisha students, teachers, and CSO editors can fulfill it directly.'));

      var form = el('form', '');
      var grid = el('div', 'vd-form-grid');
      var selSec = el('select', '');
      SECTIONS.forEach(function (s) { selSec.appendChild(new Option(s[1], s[0])); });
      var inTitle = el('input', ''); inTitle.type = 'text'; inTitle.required = true; inTitle.placeholder = 'e.g. OSSC CGL 2024 Mains Computer Practical Question Paper';
      var inBoard = el('input', ''); inBoard.type = 'text'; inBoard.placeholder = 'Board / Exam (e.g. BSE Class 10, OSSSC, OPSC)';
      var inDetails = el('textarea', ''); inDetails.placeholder = 'Specify class, medium (Odia/English), year, or shift details…';
      var inName = el('input', ''); inName.type = 'text'; inName.placeholder = 'Your Name (Optional)';
      var selDist = el('select', '');
      ODISHA_DISTRICTS.forEach(function (d) { selDist.appendChild(new Option(d, d)); });
      selDist.value = 'Cuttack';
      var hp = el('input', 'vd-hp'); hp.type = 'text'; hp.name = 'website_hp'; hp.tabIndex = -1;

      grid.append(
        mkField('reqSec', 'Section *', selSec),
        mkField('reqBoard', 'Exam / School Board', inBoard),
        mkField('reqTitle', 'What material do you need? *', inTitle, true),
        mkField('reqDetails', 'Details (Medium, Shift, Year)', inDetails, true),
        mkField('reqName', 'Your Name', inName),
        mkField('reqDist', 'District', selDist)
      );

      var subBtn = el('button', 'jv-btn jv-btn--primary', '🙋 Post Request to Community Wishlist');
      subBtn.type = 'submit';
      var statusEl = el('div', 'vd-status-msg'); statusEl.hidden = true;
      form.append(grid, hp, subBtn, statusEl);

      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        subBtn.disabled = true; statusEl.hidden = true; statusEl.classList.remove('is-err');
        fetch('/api/public/study-library/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            submission_type: 'request',
            study_section: selSec.value,
            title_en: inTitle.value.trim(),
            exam_board: inBoard.value.trim(),
            summary_en: inDetails.value.trim(),
            contributor_name: inName.value.trim() || 'Odisha Learner',
            contributor_district: selDist.value,
            website_hp: hp.value
          })
        })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
          .then(function (res) {
            subBtn.disabled = false; statusEl.hidden = false;
            if (!res.ok) {
              statusEl.classList.add('is-err');
              statusEl.textContent = (res.data && (res.data.message || res.data.error)) || 'Could not post request.';
              return;
            }
            statusEl.textContent = '✓ ' + (res.data.message || 'Request posted!');
            form.reset();
            loadRequests().then(draw);
          })
          .catch(function () {
            subBtn.disabled = false; statusEl.hidden = false; statusEl.classList.add('is-err');
            statusEl.textContent = 'Network error. Please retry.';
          });
      });

      panel.appendChild(form);

      var wishHead = el('h3', '', 'Community Wishlist Board (Sorted by Upvotes)');
      panel.appendChild(wishHead);
      var wishGrid = el('div', 'vd-wishlist-grid');
      if (!state.requests.length) {
        wishGrid.appendChild(el('p', 'sl-summary', 'No open requests yet. Be the first to request a book, note, or PYQ!'));
      } else {
        state.requests.forEach(function (req) {
          var card = el('article', 'vd-req-card');
          var left = el('div');
          left.appendChild(el('strong', '', req.title_en));
          left.appendChild(el('p', 'sl-summary', (req.study_section || 'notes') + (req.exam_board ? ' · ' + req.exam_board : '') + ' · Requested by ' + (req.contributor_name || 'Learner') + (req.contributor_district ? ', ' + req.contributor_district : '')));
          var acts = el('div', 'vd-req-acts');
          if (req.status === 'fulfilled' && req.published_slug) {
            var doneA = el('a', 'jv-btn jv-btn--primary', '✓ Fulfilled — Open Resource →');
            doneA.href = '/study-library/' + encodeURIComponent(req.published_slug);
            acts.appendChild(doneA);
          } else {
            var upBtn = el('button', 'jv-btn', '👍 +1 Me Too (' + (req.upvote_count || 0) + ')');
            upBtn.type = 'button';
            upBtn.addEventListener('click', function () {
              upBtn.disabled = true;
              fetch('/api/public/study-library/requests/' + encodeURIComponent(req.id) + '/upvote', { method: 'POST', credentials: 'same-origin' })
                .then(function (r) { return r.json(); })
                .then(function (j) {
                  if (j && j.ok) {
                    req.upvote_count = j.upvote_count;
                    upBtn.textContent = '✓ Upvoted (' + j.upvote_count + ')';
                  }
                }).catch(function () { upBtn.disabled = false; });
            });
            var fulBtn = el('button', 'jv-btn jv-btn--primary', 'Fulfill This Request →');
            fulBtn.type = 'button';
            fulBtn.addEventListener('click', function () {
              state.fulfillReq = req;
              state.tab = 'share';
              draw();
            });
            acts.append(upBtn, fulBtn);
          }
          card.append(left, acts);
          wishGrid.appendChild(card);
        });
      }
      panel.appendChild(wishGrid);
      panelHost.appendChild(panel);
    }

    function draw() {
      drawTabs();
      panelHost.replaceChildren();
      if (state.tab === 'request') drawRequestTab();
      else drawShareTab();
    }

    loadRequests().then(draw);
  }

  return { ODISHA_DISTRICTS: ODISHA_DISTRICTS, VARIATIONS: VARIATIONS, MAX_PDF_BYTES: MAX_PDF_BYTES, boot: mount };
});

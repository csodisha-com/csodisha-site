/**
 * v477 Study Library Hub & 6 Curated Subpages (/study-library/, /school/, /notes/, /gk/, /current-affairs/, /syllabus/, /pyqs/)
 * Features: Starter Kits shelf, My Study Pack local progress tracker, CSO School Desk (Nursery-12 NEP 5+3+3+4),
 * Subject Notes with bilingual phonetic search, GK Bank + Odisha Atlas link, PDF-First Current Affairs, Syllabus & PYQs.
 * Strict CSP: DOM APIs only, zero innerHTML, zero .style.*
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOStudyLibraryV477 = api;
  if (root && root.document && !root.__CSO_STUDY_V477_NO_BOOT) {
    var boot = function () { api.boot(); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function (win) {
  'use strict';

  var RESERVED = ['school', 'notes', 'gk', 'current-affairs', 'syllabus', 'pyqs', 'share', 'exams-results'];
  var PACK_KEY = 'cso_my_study_pack_v477';

  var SECTIONS = [
    { key: 'all', path: '/study-library/', label: 'All Resources', icon: '📚' },
    { key: 'school', path: '/study-library/school/', label: 'School Desk (N–12)', icon: '🏫' },
    { key: 'notes', path: '/study-library/notes/', label: 'Subject Notes', icon: '📝' },
    { key: 'gk', path: '/study-library/gk/', label: 'GK Bank', icon: '🌍' },
    { key: 'current-affairs', path: '/study-library/current-affairs/', label: 'Current Affairs PDFs', icon: '🗞️' },
    { key: 'syllabus', path: '/study-library/syllabus/', label: 'Syllabus', icon: '📋' },
    { key: 'pyqs', path: '/study-library/pyqs/', label: 'PYQs', icon: '🗂️' }
  ];

  var SCHOOL_STAGES = [
    { key: 'all', label: 'All Classes' },
    { key: 'foundational-n-2', label: 'Nursery–Class 2 (Foundational)' },
    { key: 'preparatory-3-5', label: 'Classes 3–5 (Preparatory)' },
    { key: 'middle-6-8', label: 'Classes 6–8 (Middle)' },
    { key: 'secondary-9-12', label: 'Classes 9–12 (Secondary & +2)' }
  ];

  var SCHOOL_GRADES = ['All', 'Nursery/LKG/UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
  var SCHOOL_STREAMS = [{ key: 'all', label: 'All Streams' }, { key: 'science', label: 'Science' }, { key: 'commerce', label: 'Commerce' }, { key: 'arts', label: 'Arts' }];
  var SCHOOL_BOARDS = [{ key: 'all', label: 'All Boards' }, { key: 'scert-bse', label: 'SCERT / BSE Odisha' }, { key: 'chse', label: 'CHSE (+2)' }, { key: 'ncert-cbse', label: 'NCERT / CBSE' }];
  var SCHOOL_KINDS = [
    { key: 'all', label: 'All Formats' },
    { key: 'textbook', label: 'Official Textbook PDF' },
    { key: 'notes', label: 'Chapter Notes' },
    { key: 'worksheet', label: 'Worksheet / Bagless Activity' },
    { key: 'sample-paper', label: 'Board Sample Paper' }
  ];

  var NOTE_SUBJECTS = [
    'All Subjects', 'Odisha GK & History', 'Odia Language & Translation (ଓଡ଼ିଆ ଭାଷା ଓ ଅନୁବାଦ)',
    'General Studies', 'Arithmetic & DI', 'Reasoning', 'Computer Practical', 'Pedagogy & Teaching'
  ];

  var CA_EDITIONS = [
    { key: 'all', label: 'All Editions' },
    { key: 'monthly', label: 'Monthly Compilation' },
    { key: 'weekly', label: 'Weekly Capsule' },
    { key: 'odisha-special', label: 'Odisha Budget & Survey' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function loadPack() {
    try { return JSON.parse(localStorage.getItem(PACK_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function savePack(p) {
    try { localStorage.setItem(PACK_KEY, JSON.stringify(p || {})); } catch (_) {}
  }

  function safeHref(slug) {
    var s = String(slug || '').trim().toLowerCase();
    if (!s || RESERVED.indexOf(s) !== -1) return '/study-library/';
    return '/study-library/' + encodeURIComponent(slug);
  }

  function buildCard(it, packState, onTogglePack) {
    var card = el('article', 'sl-card');
    card.setAttribute('data-section', it.study_section || 'notes');

    var top = el('div', 'sl-card-top');
    var secLabel = (SECTIONS.find(function (s) { return s.key === it.study_section; }) || SECTIONS[0]);
    top.appendChild(el('span', 'jv-chip jv-chip--cat', secLabel.icon + ' ' + secLabel.label));
    if (it.edition_tag) top.appendChild(el('span', 'jv-chip sl-chip-edition', it.edition_tag));
    if (it.corrigendum && it.corrigendum.updated_date) {
      top.appendChild(el('span', 'jv-chip sl-chip-updated', 'Updated • ' + it.corrigendum.updated_date));
    }
    if (it.contributor_name) {
      top.appendChild(el('span', 'jv-chip sl-chip-verified', '✓ ' + it.contributor_name));
    }
    card.appendChild(top);

    var h3 = el('h3', 'jv-card-title sl-clamp-2');
    var a = el('a', 'sl-title-link', it.title_en || it.slug);
    a.href = safeHref(it.slug);
    h3.appendChild(a);
    card.appendChild(h3);

    if (it.title_or) card.appendChild(el('p', 'sl-title-or sl-clamp-2', it.title_or));
    if (it.summary_en) card.appendChild(el('p', 'sl-summary sl-clamp-2', it.summary_en));

    var meta = el('div', 'sl-meta-strip');
    var m1 = el('div', 'sl-meta-cell');
    var m2 = el('div', 'sl-meta-cell');
    if (it.study_section === 'school') {
      m1.appendChild(el('span', 'sl-meta-k', 'Class & Board'));
      m1.appendChild(el('span', 'sl-meta-v', (it.school_class_label || 'School') + (it.school_board ? ' · ' + it.school_board.toUpperCase() : '')));
      m2.appendChild(el('span', 'sl-meta-k', 'Resource Format'));
      m2.appendChild(el('span', 'sl-meta-v', it.school_resource_kind || it.file_size_label || 'PDF / Notes'));
    } else if (it.study_section === 'current-affairs') {
      m1.appendChild(el('span', 'sl-meta-k', 'Issue / Pages'));
      m1.appendChild(el('span', 'sl-meta-v', (it.issue_month || it.paper_year || '2026') + (it.page_count ? ' · ' + it.page_count + 'p' : '')));
      m2.appendChild(el('span', 'sl-meta-k', 'Format / Size'));
      m2.appendChild(el('span', 'sl-meta-v', it.file_size_label || 'PDF + Bilingual Notes'));
    } else if (it.study_section === 'syllabus') {
      m1.appendChild(el('span', 'sl-meta-k', 'Exam Board'));
      m1.appendChild(el('span', 'sl-meta-v', it.exam_board || 'Odisha / Central'));
      m2.appendChild(el('span', 'sl-meta-k', 'Marking Pattern'));
      m2.appendChild(el('span', 'sl-meta-v', it.marking_scheme_en || 'Official Syllabus & Pattern'));
    } else {
      m1.appendChild(el('span', 'sl-meta-k', 'Exam / Board'));
      m1.appendChild(el('span', 'sl-meta-v', it.exam_board || 'Odisha & Central'));
      m2.appendChild(el('span', 'sl-meta-k', it.study_section === 'pyqs' ? 'Paper Year' : 'Subject / Scope'));
      m2.appendChild(el('span', 'sl-meta-v', it.paper_year || it.subject_tag || 'Bilingual'));
    }
    meta.append(m1, m2);
    card.appendChild(meta);

    var foot = el('div', 'sl-card-foot');
    var primaryLabel = it.study_section === 'current-affairs' ? 'Read PDF Online →' : 'Open Study Guide →';
    var openBtn = el('a', 'jv-btn jv-btn--primary', primaryLabel);
    openBtn.href = safeHref(it.slug);
    foot.appendChild(openBtn);

    if (it.pdf_url) {
      var dlBtn = el('a', 'jv-btn', 'Download PDF ↓');
      dlBtn.href = it.pdf_url;
      dlBtn.target = '_blank';
      dlBtn.rel = it.contributor_name ? 'ugc nofollow noopener noreferrer' : 'noopener noreferrer';
      foot.appendChild(dlBtn);
    } else {
      var saved = Boolean(packState[it.slug]);
      var saveBtn = el('button', 'jv-btn', saved ? '✓ In Study Pack' : '★ Save to Pack');
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', function () { onTogglePack(it); });
      foot.appendChild(saveBtn);
    }
    card.appendChild(foot);
    return card;
  }

  function mount() {
    var rootEl = document.getElementById('cso-study-v477-root');
    if (!rootEl) return;
    var activeSection = rootEl.getAttribute('data-study-section') || 'all';
    var kitsHost = rootEl.querySelector('.sl-kits-host');
    var contextHost = rootEl.querySelector('.sl-context-host');
    var calloutHost = rootEl.querySelector('.sl-callout-host');
    var packBtn = rootEl.querySelector('.sl-pack-pill');
    var packPanel = rootEl.querySelector('.sl-pack-panel');
    var grid = rootEl.querySelector('.sl-grid');
    var countPill = rootEl.querySelector('.jv-count-pill');
    if (!grid) return;

    var state = {
      section: activeSection,
      stage: 'all', class_label: 'All', stream: 'all', board: 'all', kind: 'all',
      subject: 'All Subjects', exam_board: '', year: '', edition_type: 'all', q: '',
      items: [], presets: [], pack: loadPack()
    };

    try {
      var qp = new URLSearchParams(win.location.search || '');
      if (qp.get('stage')) state.stage = qp.get('stage');
      if (qp.get('board')) state.board = qp.get('board');
      if (qp.get('stream')) state.stream = qp.get('stream');
      if (qp.get('exam_board')) state.exam_board = qp.get('exam_board');
      if (qp.get('q')) state.q = qp.get('q');
    } catch (_) {}

    function updatePackPill() {
      var keys = Object.keys(state.pack || {});
      if (packBtn) packBtn.textContent = '🎒 My Study Pack (' + keys.length + ')';
      if (packPanel && !packPanel.hidden) drawPackPanel();
    }

    function drawPackPanel() {
      if (!packPanel) return;
      packPanel.replaceChildren();
      var hd = el('div', 'sl-kits-head');
      hd.appendChild(el('h2', '', '🎒 My Study Pack (Saved Locally)'));
      var closeB = el('button', 'jv-btn', '✕ Close');
      closeB.type = 'button';
      closeB.addEventListener('click', function () { packPanel.hidden = true; });
      hd.appendChild(closeB);
      packPanel.appendChild(hd);
      var keys = Object.keys(state.pack || {});
      if (!keys.length) {
        packPanel.appendChild(el('p', 'sl-summary', 'No study items saved yet. Click "★ Save to Pack" on any note, textbook, or PYQ to track your revision progress.'));
        return;
      }
      var list = el('div', 'sl-pack-list');
      keys.forEach(function (slug) {
        var row = el('div', 'sl-pack-row');
        var link = el('a', 'sl-title-link', state.pack[slug].title || slug);
        link.href = safeHref(slug);
        var rm = el('button', 'jv-btn', 'Remove');
        rm.type = 'button';
        rm.addEventListener('click', function () {
          delete state.pack[slug];
          savePack(state.pack);
          updatePackPill();
          drawGrid();
        });
        row.append(link, rm);
        list.appendChild(row);
      });
      packPanel.appendChild(list);
    }

    if (packBtn && packPanel) {
      packBtn.addEventListener('click', function () {
        packPanel.hidden = !packPanel.hidden;
        if (!packPanel.hidden) drawPackPanel();
      });
    }

    function togglePackItem(it) {
      if (state.pack[it.slug]) delete state.pack[it.slug];
      else state.pack[it.slug] = { title: it.title_en, section: it.study_section, savedAt: new Date().toISOString() };
      savePack(state.pack);
      updatePackPill();
      drawGrid();
    }

    function pill(txt, active, fn) {
      var b = el('button', 'jv-cat' + (active ? ' is-active' : ''), txt);
      b.type = 'button';
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.addEventListener('click', fn);
      return b;
    }

    function drawContextBar() {
      if (!contextHost) return;
      contextHost.replaceChildren();
      if (calloutHost) calloutHost.replaceChildren();

      if (state.section === 'school') {
        var box = el('div', 'sl-context-bar');
        var r1 = el('div', 'sl-context-row');
        r1.appendChild(el('span', 'sl-context-lbl', 'NEP 5+3+3+4 Stage:'));
        SCHOOL_STAGES.forEach(function (st) {
          r1.appendChild(pill(st.label, state.stage === st.key, function () { state.stage = st.key; load(); }));
        });
        var r2 = el('div', 'sl-context-row');
        r2.appendChild(el('span', 'sl-context-lbl', 'Class:'));
        SCHOOL_GRADES.forEach(function (gr) {
          r2.appendChild(pill(gr, state.class_label === gr, function () { state.class_label = gr; load(); }));
        });
        var r3 = el('div', 'sl-context-row');
        r3.appendChild(el('span', 'sl-context-lbl', 'Board:'));
        SCHOOL_BOARDS.forEach(function (bd) {
          r3.appendChild(pill(bd.label, state.board === bd.key, function () { state.board = bd.key; load(); }));
        });
        if (state.stage === 'secondary-9-12' || state.class_label === 'Class 11' || state.class_label === 'Class 12' || state.board === 'chse') {
          r3.appendChild(el('span', 'sl-context-lbl', '+2 Stream:'));
          SCHOOL_STREAMS.forEach(function (sm) {
            r3.appendChild(pill(sm.label, state.stream === sm.key, function () { state.stream = sm.key; load(); }));
          });
        }
        var r4 = el('div', 'sl-context-row');
        r4.appendChild(el('span', 'sl-context-lbl', 'Format:'));
        SCHOOL_KINDS.forEach(function (kd) {
          r4.appendChild(pill(kd.label, state.kind === kd.key, function () { state.kind = kd.key; load(); }));
        });
        box.append(r1, r2, r3, r4);
        contextHost.appendChild(box);

        if (calloutHost) {
          var strip = el('div', 'sl-callout-strip');
          strip.appendChild(el('span', '', '🎓 Odisha School Scholarships (Class 5–12): NMMS, Pathani Samanta Mathematics Talent, NRTS, e-Medhabruti & Godabarisha Laptop DBT.'));
          var links = el('div', 'sl-callout-links');
          var s1 = el('a', 'jv-btn jv-btn--primary', 'Open Scholarship Finder (AY 2026–27) →'); s1.href = '/schemes/scholarship-finder/';
          var s2 = el('a', 'jv-btn', 'All Education Schemes →'); s2.href = '/schemes/?domain=education-scholarships';
          links.append(s1, s2);
          strip.appendChild(links);
          calloutHost.appendChild(strip);
        }
      } else if (state.section === 'notes') {
        var nBox = el('div', 'sl-context-bar');
        var nr = el('div', 'sl-context-row');
        nr.appendChild(el('span', 'sl-context-lbl', 'Subjects:'));
        NOTE_SUBJECTS.forEach(function (sub) {
          nr.appendChild(pill(sub, state.subject === sub, function () { state.subject = sub; load(); }));
        });
        var sr = el('div', 'sl-context-row');
        var qIn = el('input', 'sl-input');
        qIn.type = 'search';
        qIn.placeholder = 'Search notes in EN or Odia phonetic (e.g. Odia, Itihasa, Bhugola, Pedagogy)…';
        qIn.value = state.q;
        qIn.addEventListener('change', function () { state.q = qIn.value.trim(); load(); });
        var go = el('button', 'jv-btn jv-btn--primary', 'Filter'); go.type = 'button';
        go.addEventListener('click', function () { state.q = qIn.value.trim(); load(); });
        sr.append(qIn, go);
        nBox.append(nr, sr);
        contextHost.appendChild(nBox);
      } else if (state.section === 'gk') {
        if (calloutHost) {
          var gStrip = el('div', 'sl-callout-strip');
          gStrip.appendChild(el('span', '', '🗺️ Explore Static Odisha 30-District Facts, Rivers, Dams, Temples, GI Tags & Revenue Divisions alongside the interactive Odisha Atlas.'));
          var atlasA = el('a', 'jv-btn jv-btn--primary', 'Open 30-District Odisha Atlas →');
          atlasA.href = '/utilities/#odisha-atlas';
          gStrip.appendChild(atlasA);
          calloutHost.appendChild(gStrip);
        }
      } else if (state.section === 'current-affairs') {
        var cBox = el('div', 'sl-context-bar');
        var cr = el('div', 'sl-context-row');
        cr.appendChild(el('span', 'sl-context-lbl', 'Edition Type:'));
        CA_EDITIONS.forEach(function (ed) {
          cr.appendChild(pill(ed.label, state.edition_type === ed.key, function () { state.edition_type = ed.key; load(); }));
        });
        var yrSel = el('select', 'sl-select');
        yrSel.setAttribute('aria-label', 'Filter by year');
        [['', 'All Years'], ['2026', '2026'], ['2025', '2025']].forEach(function (y) {
          var o = el('option', '', y[1]); o.value = y[0]; yrSel.appendChild(o);
        });
        yrSel.value = state.year;
        yrSel.addEventListener('change', function () { state.year = yrSel.value; load(); });
        cr.appendChild(yrSel);
        cBox.appendChild(cr);
        contextHost.appendChild(cBox);
      } else if (state.section === 'syllabus' || state.section === 'pyqs') {
        var eBox = el('div', 'sl-context-bar');
        var er = el('div', 'sl-context-row');
        er.appendChild(el('span', 'sl-context-lbl', 'Exam Board:'));
        ['', 'OPSC', 'OSSC', 'OSSSC', 'BSE Odisha', 'OAVS', 'CBSE / CTET', 'NTA / UGC NET'].forEach(function (eb) {
          er.appendChild(pill(eb || 'All Boards', state.exam_board === eb, function () { state.exam_board = eb; load(); }));
        });
        eBox.appendChild(er);
        contextHost.appendChild(eBox);
      }
    }

    function drawStarterKits() {
      if (!kitsHost) return;
      kitsHost.replaceChildren();
      if (state.section !== 'all' || !state.presets.length) {
        kitsHost.hidden = true;
        return;
      }
      kitsHost.hidden = false;
      var sec = el('section', 'sl-kits-sec');
      var hd = el('div', 'sl-kits-head');
      hd.appendChild(el('h2', '', '🚀 Starter Kits — Quick Exam & School Packs'));
      var vdLink = el('a', 'sl-title-link', 'Missing a kit? Request via CSO Vidya Daan →');
      vdLink.href = '/study-library/share/';
      hd.appendChild(vdLink);
      var kGrid = el('div', 'sl-kits-grid');
      state.presets.slice(0, 4).forEach(function (p) {
        var a = el('a', 'sl-kit-card');
        a.href = p.target_url || '/study-library/';
        if (p.badge_label) a.appendChild(el('span', 'jv-chip jv-chip--cat', p.badge_label));
        a.appendChild(el('span', 'sl-kit-title', p.title_en));
        if (p.subtitle_en) a.appendChild(el('span', 'sl-kit-sub', p.subtitle_en));
        kGrid.appendChild(a);
      });
      sec.append(hd, kGrid);
      kitsHost.appendChild(sec);
    }

    function drawGrid() {
      grid.replaceChildren();
      if (countPill) {
        countPill.textContent = state.items.length + (state.items.length === 1 ? ' study resource' : ' study resources');
      }
      if (!state.items.length) {
        var emp = el('section', 'jv-empty');
        emp.appendChild(el('p', 'jv-empty-title', 'No published study resources match these filters yet.'));
        emp.appendChild(el('p', 'jv-empty-sub', 'ଏହି ବର୍ଗରେ ବର୍ତ୍ତମାନ କୌଣସି ପ୍ରକାଶିତ ଅଧ୍ୟୟନ ସମ୍ବଳ ନାହିଁ। ସମସ୍ତ ବିଭାଗ ଦେଖନ୍ତୁ କିମ୍ବା CSO ବିଦ୍ୟା ଦାନରେ ଅନୁରୋଧ କରନ୍ତୁ।'));
        var acts = el('div', 'sl-callout-links');
        var allBtn = el('a', 'jv-btn jv-btn--primary', 'Browse All Study Sections');
        allBtn.href = '/study-library/';
        var reqBtn = el('a', 'jv-btn', '🤝 Request via CSO Vidya Daan →');
        reqBtn.href = '/study-library/share/#request';
        acts.append(allBtn, reqBtn);
        emp.appendChild(acts);
        grid.appendChild(emp);
        return;
      }
      state.items.forEach(function (it) { grid.appendChild(buildCard(it, state.pack, togglePackItem)); });
    }

    function load() {
      drawContextBar();
      grid.setAttribute('aria-busy', 'true');
      var q = new URLSearchParams();
      if (state.section && state.section !== 'all') q.set('section', state.section);
      if (state.stage !== 'all') q.set('stage', state.stage);
      if (state.class_label !== 'All') q.set('class_label', state.class_label);
      if (state.stream !== 'all') q.set('stream', state.stream);
      if (state.board !== 'all') q.set('board', state.board);
      if (state.kind !== 'all') q.set('kind', state.kind);
      if (state.subject !== 'All Subjects') q.set('subject', state.subject);
      if (state.exam_board) q.set('exam_board', state.exam_board);
      if (state.year) q.set('year', state.year);
      if (state.edition_type !== 'all') q.set('edition_type', state.edition_type);
      if (state.q) q.set('q', state.q);

      var isDraftPreview = false;
      try {
        var curQp = new URLSearchParams(win.location.search || '');
        if (curQp.get('preview') === 'draft') {
          isDraftPreview = true;
          q.set('preview', 'draft');
        }
      } catch (_) {}

      fetch('/api/public/study-live' + (q.toString() ? '?' + q.toString() : ''), { credentials: 'same-origin' })
        .then(function (r) {
          if (r.ok) return r.json();
          return fetch('/api/public/study-library/list' + (q.toString() ? '?' + q.toString() : ''), { credentials: 'same-origin' })
            .then(function (r2) { return r2.ok ? r2.json() : { items: [], presets: [] }; });
        })
        .catch(function () {
          return fetch('/api/public/study-library/list' + (q.toString() ? '?' + q.toString() : ''), { credentials: 'same-origin' })
            .then(function (r2) { return r2.ok ? r2.json() : { items: [], presets: [] }; })
            .catch(function () { return { items: [], presets: [] }; });
        })
        .then(function (d) {
          state.items = (d && Array.isArray(d.items)) ? d.items : [];
          state.presets = (d && Array.isArray(d.presets)) ? d.presets : [];
          state.portalConfig = (d && d.portalConfig) ? d.portalConfig : null;
          if (isDraftPreview && d && d.previewMode === 'draft' && calloutHost) {
            var pvBar = el('div', 'sl-callout-strip');
            pvBar.appendChild(el('span', '', '👁️ Admin Draft Preview Mode active — showing both Published and Draft study resources live from D1.'));
            calloutHost.prepend(pvBar);
          }
          grid.setAttribute('aria-busy', 'false');
          drawStarterKits();
          drawGrid();
        });
    }

    function hydrateCategoryCards() {
      var host = document.getElementById('csoStudyCategoryCards');
      if (!host) return;
      var gridEl = host.querySelector('.sl-cat-cards-grid');
      if (!gridEl) return;
      fetch('/api/public/study-library/categories', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !data.ok || !Array.isArray(data.categories) || !data.categories.length) return;
          gridEl.replaceChildren();
          data.categories.forEach(function (cat) {
            var a = el('a', 'sl-cat-card');
            a.href = cat.href || ('/study-library/' + encodeURIComponent(cat.slug) + '/');
            var top = el('div', 'sl-cat-card-top');
            var ico = el('span', 'sl-cat-ico', cat.icon || '📚');
            ico.setAttribute('aria-hidden', 'true');
            top.append(ico, el('strong', 'sl-cat-en', cat.title_en || cat.slug));
            a.appendChild(top);
            if (cat.title_or) a.appendChild(el('span', 'sl-cat-or', cat.title_or));
            var metaTxt = (cat.subcategoriesCount || 0) + ' sub-categories · ' + (cat.notesCount || 0) + ' note' + (cat.notesCount === 1 ? '' : 's') + ' · ' + (cat.filesCount || 0) + ' file' + (cat.filesCount === 1 ? '' : 's');
            a.appendChild(el('span', 'sl-cat-meta', metaTxt));
            gridEl.appendChild(a);
          });
        })
        .catch(function () {});
    }

    updatePackPill();
    hydrateCategoryCards();
    load();
  }

  return {
    RESERVED: RESERVED,
    SECTIONS: SECTIONS,
    SCHOOL_STAGES: SCHOOL_STAGES,
    boot: mount
  };
});

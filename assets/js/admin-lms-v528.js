/* ==========================================================================
   Admin Studio — Student LMS Studio (v528)
   100% Real D1/R2-Backed Odisha Aspirant Learning, Cohort Courses,
   Categorized Notices, Assignments & Calendar, R2 Ebooks & Bilingual MCQ
   Mock Tests, Report Card Telemetry & Registered Students Directory
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/lms-studio';

  var EXAM_TRACKS = [
    'OPSC · OSSC · OSSSC',
    'OPSC OAS',
    'OSSC CGLRE',
    'OSSSC Combined',
    'OAVS / Teaching'
  ];

  var NOTICE_CATEGORIES = ['Exam', 'Scheme', 'Job', 'General'];

  var DOT_TYPES = [
    ['assignment', 'Assignment (Blue Dot)'],
    ['test', 'Test / Exam (Amber Dot)'],
    ['deadline', 'Deadline (Red Dot)']
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'lm528-btn' + (cls ? ' ' + cls : ''), label);
    b.type = (attrs && attrs.type) || 'button';
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'type') return;
        if (k === 'disabled') b.disabled = Boolean(attrs[k]);
        else b.setAttribute(k, String(attrs[k]));
      });
    }
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function fmtIstSync(iso) {
    if (!iso) return { text: 'Just now (IST)', utc: '' };
    var d = new Date(iso);
    if (isNaN(d.getTime())) return { text: String(iso).slice(0, 16) + ' IST', utc: String(iso) };
    var ist = '';
    try {
      ist = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d) + ' IST';
    } catch (_) {
      var hh = String(d.getUTCHours()).padStart(2, '0');
      var mm = String(d.getUTCMinutes()).padStart(2, '0');
      ist = hh + ':' + mm + ' UTC';
    }
    return { text: ist, utc: d.toISOString() };
  }

  function fmtUtcTime(iso) {
    return fmtIstSync(iso).text;
  }

  function makeLinkHealthPill(chk) {
    if (!chk) return null;
    if (chk.ok) return el('span', 'lm528-pill lm528-pill--ok', '✓ ' + chk.status + ' · ' + chk.latencyMs + 'ms');
    return el('span', 'lm528-pill lm528-pill--err', '✕ Broken (' + (chk.status || 'ERR') + ')');
  }

  function toast(msg, kind) {
    var prev = document.getElementById('lm528Toast');
    if (prev) prev.remove();
    var t = el('div', 'lm528-toast' + (kind === 'ok' ? ' lm528-toast--ok' : kind === 'err' ? ' lm528-toast--err' : ''), msg);
    t.id = 'lm528Toast';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3400);
  }

  function apiGet(query) {
    return fetch(API + (query || ''), { credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  function apiPost(payload) {
    return fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Action failed (' + r.status + ')');
        return d;
      });
    });
  }

  function exportCsv(filename, rows) {
    if (!rows.length) return toast('No rows to export.', 'err');
    var cols = Object.keys(rows[0]);
    var lines = [cols.join(',')];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) {
        var v = String(r[c] == null ? '' : r[c]).replace(/"/g, '""');
        return '"' + v + '"';
      }).join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function emptyCourse() {
    return {
      id: '',
      title: '',
      title_or: '',
      summary_en: '',
      summary_or: '',
      exam_track: 'OPSC · OSSC · OSSSC',
      module_label: '',
      total_lessons: 12,
      url: '/study-library/',
      status: 'published',
      is_pinned: 0,
      syllabus_modules: []
    };
  }

  function emptyNotice() {
    return {
      id: '',
      title: '',
      title_or: '',
      body: '',
      body_or: '',
      category: 'Exam',
      exam_track: 'OPSC · OSSC · OSSSC',
      district: 'All Odisha',
      publish_date: new Date().toISOString().slice(0, 10),
      expiry_date: '',
      link_url: '/exam-updates/',
      status: 'published',
      is_pinned: 0
    };
  }

  function emptyAssignment() {
    return {
      id: '',
      title: '',
      title_or: '',
      instructions_en: '',
      instructions_or: '',
      due_date: new Date().toISOString().slice(0, 10),
      calendar_dot_type: 'assignment',
      exam_track: 'OPSC · OSSC · OSSSC',
      link_url: '/study-library/',
      status: 'published',
      is_pinned: 0
    };
  }

  function emptyResource(kind) {
    return {
      id: '',
      title: '',
      title_or: '',
      resource_type: kind === 'test' ? 'test' : 'ebook',
      subject: 'Odisha GK',
      exam_track: 'OPSC · OSSC · OSSSC',
      pdf_url: '/study-library/',
      pdf_size_label: '',
      duration_minutes: 30,
      negative_marking: 0.25,
      pass_percent: 40,
      questions: [],
      status: 'published',
      is_pinned: 0
    };
  }

  function render(root, headerActions, initialTab) {
    if (!root) return;
    if (headerActions) headerActions.replaceChildren();

    var state = {
      loading: true,
      error: '',
      tab: (initialTab && ['courses', 'notices', 'assignments', 'resources', 'students'].indexOf(initialTab) >= 0) ? initialTab : 'courses',
      syncedAt: '',
      kpis: { registeredStudents: 0, publishedCourses: 0, activeNotices: 0, assignmentsAndCalendar: 0, ebooksAndMockTests: 0, missingOdia: 0, totalPublishedLms: 0 },
      reportTelemetry: { totalStudents: 0, activeStudents: 0, totalMockTests: 0, totalEbooks: 0 },
      courses: [],
      notices: [],
      assignments: [],
      resources: [],
      students: [],
      studyGuides: [],
      trashedItems: [],
      revisions: [],

      // Filters & selection
      statusFilter: 'all',
      trackFilter: 'all',
      searchQ: '',
      selectedIds: new Set(),
      noticeCatFilter: 'all',
      resTypeFilter: 'all',
      studentSearch: '',
      studentTrackFilter: 'all',

      // Active drafts
      activeCourse: emptyCourse(),
      courseDirty: false,
      previewDevice: 'desktop',
      previewLang: 'en',
      previewTheme: 'light',
      activeNotice: emptyNotice(),
      activeAssignment: emptyAssignment(),
      activeResource: emptyResource('ebook'),
      activeStudent: null,
      uploadingPdf: false,
      aiBusy: false,
      linkChecks: {},
      importModalOpen: false,
      importSearch: '',
      importTarget: 'resource',
      importSelected: new Set()
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.tab === 'courses') {
          e.preventDefault();
          saveCourse();
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function confirmDiscardCourse() {
      if (!state.courseDirty) return true;
      return window.confirm('You have unsaved edits in the Course composer. Discard changes?');
    }

    function syncSidebarCount() {
      if (window.CSOStudio && typeof window.CSOStudio.setStudentLmsCount === 'function') {
        window.CSOStudio.setStudentLmsCount(state.kpis.totalPublishedLms);
      }
    }

    function selectCourse(c, skipGuard) {
      if (!skipGuard && !confirmDiscardCourse()) return;
      if (!c) {
        state.activeCourse = emptyCourse();
        state.revisions = [];
        state.courseDirty = false;
        draw();
        return;
      }
      state.activeCourse = Object.assign({}, c, {
        syllabus_modules: Array.isArray(c.syllabus_modules) ? c.syllabus_modules.map(function (m) { return Object.assign({}, m); }) : []
      });
      state.courseDirty = false;
      state.revisions = [];
      draw();
      if (c.id) {
        apiGet('?entityKind=course&entityKey=' + encodeURIComponent(c.id)).then(function (d) {
          state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
          draw();
        }).catch(function () {});
      }
    }

    function loadData(preserveDraft) {
      state.loading = true;
      state.error = '';
      draw();
      return apiGet('').then(function (d) {
        state.loading = false;
        state.syncedAt = d.syncedAt || '';
        state.kpis = d.kpis || state.kpis;
        state.reportTelemetry = d.reportTelemetry || state.reportTelemetry;
        state.courses = Array.isArray(d.courses) ? d.courses : [];
        state.notices = Array.isArray(d.notices) ? d.notices : [];
        state.assignments = Array.isArray(d.assignments) ? d.assignments : [];
        state.resources = Array.isArray(d.resources) ? d.resources : [];
        state.students = Array.isArray(d.students) ? d.students : [];
        state.studyGuides = Array.isArray(d.studyGuides) ? d.studyGuides : [];
        state.trashedItems = Array.isArray(d.trashedItems) ? d.trashedItems : [];
        syncSidebarCount();

        if (!preserveDraft) {
          if (state.courses.length) {
            var cur = state.courses.find(function (x) { return x.id === state.activeCourse.id; }) || state.courses[0];
            state.activeCourse = Object.assign({}, cur, {
              syllabus_modules: Array.isArray(cur.syllabus_modules) ? cur.syllabus_modules.map(function (m) { return Object.assign({}, m); }) : []
            });
          } else {
            state.activeCourse = emptyCourse();
          }
          state.courseDirty = false;
        }
        if (state.students.length) {
          var curS = state.activeStudent ? state.students.find(function (s) { return s.id === state.activeStudent.id; }) : null;
          state.activeStudent = Object.assign({}, curS || state.students[0]);
        } else {
          state.activeStudent = null;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load Student LMS Studio.';
        draw();
      });
    }

    function saveCourse() {
      var c = state.activeCourse;
      if (!String(c.title || '').trim() || String(c.title).trim().length < 3) {
        return toast('Course title must be at least 3 characters.', 'err');
      }
      apiPost({ action: 'save_course', course: c }).then(function () {
        state.courseDirty = false;
        toast('Course saved & synced live to /candidate-hub/.', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runItemAction(kind, id, actionName) {
      var body = { action: actionName, item_kind: kind, id: id };
      if (actionName === 'delete_permanent') {
        if (!window.confirm('Permanently delete this LMS item from D1? This cannot be undone.')) return;
        body.confirm = true;
      }
      apiPost(body).then(function () {
        toast('Updated ' + kind + ' (' + actionName + ').', 'ok');
        state.selectedIds.delete(id);
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runBulk(kind, op) {
      var ids = Array.from(state.selectedIds);
      if (!ids.length) return;
      if (op === 'trash' && !window.confirm('Move ' + ids.length + ' selected item(s) to Trash Bin?')) return;
      apiPost({ action: 'bulk_action', item_kind: kind, bulkOp: op, ids: ids }).then(function (res) {
        state.selectedIds.clear();
        toast('Bulk ' + op + ' completed on ' + res.affected + ' item(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runSeedStarterCourses() {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'seed_starter_courses' }).then(function (res) {
        state.aiBusy = false;
        toast('✦ ' + (res.message || ('Seeded ' + res.seeded + ' Odisha cohort courses.')), 'ok');
        state.statusFilter = 'all';
        loadData(false);
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runGenerateCoursePack(saveToLms) {
      var c = state.activeCourse;
      var title = String(c.title || '').trim() || c.exam_track || 'OPSC / OSSC Odisha Exam Track';
      state.aiBusy = true;
      draw();
      apiPost({
        action: 'generate_course_pack',
        title: title,
        exam_track: c.exam_track || 'OPSC · OSSC · OSSSC',
        negative_marking: 0.25,
        saveToLms: Boolean(saveToLms)
      }).then(function (res) {
        state.aiBusy = false;
        var pk = res && res.pack ? res.pack : null;
        if (pk) {
          c.title = c.title || pk.title;
          c.title_or = pk.title_or || c.title_or;
          c.summary_en = pk.summary_en || c.summary_en;
          c.summary_or = pk.summary_or || c.summary_or;
          if (Array.isArray(pk.syllabus_modules) && pk.syllabus_modules.length) {
            c.syllabus_modules = pk.syllabus_modules;
            c.module_label = pk.syllabus_modules[0].title_en || c.module_label;
            c.total_lessons = Math.max(12, pk.syllabus_modules.length * 4);
          }
          state.courseDirty = true;
        }
        toast('✦ Generated bilingual syllabus + 10-MCQ mock pack via ' + (res.provider || '$0 AI') + (saveToLms ? ' (Mock Test & Assignments saved live!)' : ''), 'ok');
        if (saveToLms) loadData(true);
        else draw();
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runVerifyLinks(kind) {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'verify_links', item_kind: kind || 'all' }).then(function (res) {
        state.aiBusy = false;
        (res.results || []).forEach(function (r) {
          state.linkChecks[r.item_kind + ':' + r.id] = r;
        });
        toast('🔗 Verified ' + Number(res.checked || 0) + ' link(s): ' + Number(res.okCount || 0) + ' OK, ' + Number(res.brokenCount || 0) + ' broken.', res.brokenCount ? 'err' : 'ok');
        draw();
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runRestoreSelectedTrash(targetStatus) {
      var selected = [];
      state.trashedItems.forEach(function (it) {
        if (state.selectedIds.has(it.item_kind + ':' + it.id) || state.selectedIds.has(it.id)) {
          selected.push({ item_kind: it.item_kind, id: it.id });
        }
      });
      if (!selected.length) return toast('Select at least one trashed item to restore.', 'err');
      apiPost({ action: 'restore_item', items: selected, targetStatus: targetStatus || 'draft' }).then(function (res) {
        state.selectedIds.clear();
        toast('↺ Restored ' + Number(res.restored || 0) + ' item(s) to ' + (res.status || 'draft') + '.', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runEmptyTrash() {
      if (!state.trashedItems.length) return toast('Trash Bin is already empty.', 'ok');
      if (!window.confirm('Permanently delete all ' + state.trashedItems.length + ' trashed LMS item(s)? Active courses, notices, assignments, resources and students remain untouched.')) return;
      apiPost({ action: 'empty_trash', confirm: true }).then(function (res) {
        state.selectedIds.clear();
        toast('🔥 Permanently emptied ' + Number(res.purged || 0) + ' trashed item(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function buildTopBar() {
      var bar = el('div', 'lm528-bar');
      var left = el('div', 'lm528-group');
      left.appendChild(btn('+ New Course', 'lm528-btn--primary', function () {
        if (!confirmDiscardCourse()) return;
        state.tab = 'courses';
        state.activeCourse = emptyCourse();
        state.revisions = [];
        state.courseDirty = false;
        draw();
      }));
      left.appendChild(btn('+ New Notice (Exam/Scheme/Job)', '', function () {
        state.tab = 'notices';
        state.activeNotice = emptyNotice();
        draw();
      }));
      left.appendChild(btn('+ New Mock Test / Ebook', '', function () {
        state.tab = 'resources';
        state.activeResource = emptyResource('test');
        draw();
      }));
      left.appendChild(btn('Import from Study Library', 'lm528-btn--info', function () {
        state.importModalOpen = true;
        state.importSelected.clear();
        draw();
      }));
      if (state.kpis.publishedCourses === 0) {
        left.appendChild(btn(state.aiBusy ? 'Seeding…' : '✦ Seed 4 Odisha Cohort Courses', 'lm528-btn--ok', runSeedStarterCourses, { disabled: state.aiBusy }));
      }

      var right = el('div', 'lm528-group');
      var prevA = el('a', 'lm528-btn', 'Preview Student Hub ↗');
      prevA.href = '/candidate-hub/?preview=draft';
      prevA.target = '_blank';
      prevA.rel = 'noopener noreferrer';
      right.appendChild(prevA);

      var syncInfo = fmtIstSync(state.syncedAt);
      var syncPill = el('span', 'lm528-pill', 'Synced ' + syncInfo.text);
      if (syncInfo.utc) syncPill.title = 'Raw UTC: ' + syncInfo.utc;
      right.appendChild(syncPill);
      right.appendChild(btn('↻ Refresh', '', function () { loadData(true); }));

      bar.appendChild(left);
      bar.appendChild(right);
      return bar;
    }

    function buildKpiStrip() {
      var grid = el('div', 'lm528-kpis');
      var cards = [
        { lbl: 'Registered Students', val: state.kpis.registeredStudents, cls: '', onClick: function () { state.tab = 'students'; draw(); } },
        { lbl: 'Published Courses', val: state.kpis.publishedCourses, cls: '', onClick: function () { state.tab = 'courses'; state.statusFilter = 'published'; draw(); } },
        { lbl: 'Active Notices', val: state.kpis.activeNotices, cls: '', onClick: function () { state.tab = 'notices'; draw(); } },
        { lbl: 'Assignments & Calendar', val: state.kpis.assignmentsAndCalendar, cls: '', onClick: function () { state.tab = 'assignments'; draw(); } },
        { lbl: 'R2 Ebooks & Mock Tests', val: state.kpis.ebooksAndMockTests, cls: '', onClick: function () { state.tab = 'resources'; draw(); } },
        { lbl: 'Missing ଓଡ଼ିଆ', val: state.kpis.missingOdia, cls: state.kpis.missingOdia > 0 ? 'lm528-kpi--warn' : '', onClick: function () { state.tab = 'courses'; draw(); } }
      ];
      cards.forEach(function (c) {
        var b = el('button', 'lm528-kpi' + (c.cls ? ' ' + c.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'lm528-kpi__lbl', c.lbl));
        b.appendChild(el('span', 'lm528-kpi__val', String(c.val || 0)));
        b.addEventListener('click', c.onClick);
        grid.appendChild(b);
      });
      return grid;
    }

    function buildTabs() {
      var row = el('div', 'lm528-tabs');
      var defs = [
        { id: 'courses', label: 'Courses (' + state.courses.length + ')' },
        { id: 'notices', label: 'Notices & Inbox (' + state.notices.length + ')' },
        { id: 'assignments', label: 'Assignments & Calendar (' + state.assignments.length + ')' },
        { id: 'resources', label: 'Materials, Ebooks & Tests (' + state.resources.length + ')' },
        { id: 'students', label: '👤 Candidate Manager (360° Desk) (' + state.students.length + ')' }
      ];
      defs.forEach(function (t) {
        row.appendChild(btn(t.label, state.tab === t.id ? 'is-active' : '', function () {
          state.tab = t.id;
          state.selectedIds.clear();
          draw();
        }));
      });
      return row;
    }

    // -----------------------------------------------------------------------
    // TAB 1: COURSES (SPLIT-SCREEN + VISUAL SYLLABUS BUILDER)
    // -----------------------------------------------------------------------
    function buildCoursesTab() {
      var frag = document.createDocumentFragment();
      var fCard = el('div', 'lm528-card lm528-filters');
      var trashedAll = state.trashedItems || [];

      var sPills = el('div', 'lm528-pill-row');
      [
        ['all', 'All (' + state.courses.length + ')'],
        ['published', 'Live (' + state.courses.filter(function (c) { return c.status === 'published'; }).length + ')'],
        ['draft', 'Draft (' + state.courses.filter(function (c) { return c.status === 'draft'; }).length + ')'],
        ['trashed', 'Trash Bin (' + trashedAll.length + ')']
      ].forEach(function (p) {
        sPills.appendChild(btn(p[1], 'lm528-btn--sm' + (state.statusFilter === p[0] ? ' is-active' : ''), function () {
          state.statusFilter = p[0];
          state.selectedIds.clear();
          draw();
        }));
      });
      fCard.appendChild(sPills);

      var fGrid = el('div', 'lm528-filter-grid');
      var selTr = el('select', 'lm528-select');
      var opAll = el('option', '', 'All Exam Tracks');
      opAll.value = 'all';
      selTr.appendChild(opAll);
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (state.trackFilter === tr) op.selected = true;
        selTr.appendChild(op);
      });
      selTr.addEventListener('change', function () { state.trackFilter = selTr.value; draw(); });
      fGrid.appendChild(selTr);

      var sIn = el('input', 'lm528-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search courses, modules, or exam tracks...';
      sIn.value = state.searchQ;
      sIn.addEventListener('input', function () { state.searchQ = sIn.value; draw(); });
      fGrid.appendChild(sIn);
      fCard.appendChild(fGrid);
      frag.appendChild(fCard);

      var raw = state.statusFilter === 'trashed' ? trashedAll : state.courses;
      var q = state.searchQ.trim().toLowerCase();
      var items = raw.filter(function (c) {
        if (state.statusFilter === 'published' && c.status !== 'published') return false;
        if (state.statusFilter === 'draft' && c.status !== 'draft') return false;
        if (state.trackFilter !== 'all' && c.exam_track !== state.trackFilter) return false;
        if (q && [c.title, c.title_or, c.exam_track, c.module_label].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });

      var selCount = state.selectedIds.size;
      var bulk = el('div', 'lm528-bulk-bar ' + (selCount > 0 ? 'is-expanded' : 'is-compact'));
      var bLeft = el('div', 'lm528-group');
      var lblAll = el('label', 'lm528-check-inline');
      var cbAll = document.createElement('input');
      cbAll.type = 'checkbox';
      cbAll.checked = items.length > 0 && selCount === items.length;
      cbAll.addEventListener('change', function () {
        if (cbAll.checked) items.forEach(function (it) { state.selectedIds.add(state.statusFilter === 'trashed' ? (it.item_kind + ':' + it.id) : it.id); });
        else state.selectedIds.clear();
        draw();
      });
      lblAll.appendChild(cbAll);
      lblAll.appendChild(document.createTextNode('Select All (' + items.length + ')'));
      bLeft.appendChild(lblAll);
      bLeft.appendChild(el('span', 'lm528-muted', selCount > 0 ? (selCount + ' selected') : (items.length + (state.statusFilter === 'trashed' ? ' trashed item(s)' : ' course(s)'))));
      bulk.appendChild(bLeft);

      var bRight = el('div', 'lm528-group');
      if (state.statusFilter === 'trashed') {
        bRight.appendChild(btn('↺ Restore Selected (Draft)', 'lm528-btn--info lm528-btn--sm', function () { runRestoreSelectedTrash('draft'); }, { disabled: selCount === 0 }));
        bRight.appendChild(btn('↺ Restore Selected (Live)', 'lm528-btn--ok lm528-btn--sm', function () { runRestoreSelectedTrash('published'); }, { disabled: selCount === 0 }));
        bRight.appendChild(btn('🔥 Empty Trash Permanently', 'lm528-btn--danger lm528-btn--sm', runEmptyTrash, { disabled: trashedAll.length === 0 }));
      } else if (selCount > 0) {
        bRight.appendChild(btn('Publish', 'lm528-btn--ok lm528-btn--sm', function () { runBulk('course', 'publish'); }));
        bRight.appendChild(btn('Draft', 'lm528-btn--warn lm528-btn--sm', function () { runBulk('course', 'draft'); }));
        bRight.appendChild(btn('Trash', 'lm528-btn--danger lm528-btn--sm', function () { runBulk('course', 'trash'); }));
        bRight.appendChild(btn('Clear Selection', 'lm528-btn--sm', function () { state.selectedIds.clear(); draw(); }));
      } else {
        bRight.appendChild(btn('Export CSV', 'lm528-btn--sm', function () {
          exportCsv('csodisha-lms-courses.csv', items.map(function (c) {
            return { id: c.id, title: c.title, exam_track: c.exam_track, module_label: c.module_label, lessons: c.total_lessons, status: c.status };
          }));
        }));
      }
      bulk.appendChild(bRight);
      frag.appendChild(bulk);

      if (state.statusFilter === 'trashed') {
        var tBar = el('div', 'lm528-trash-bar');
        tBar.appendChild(el('span', '', '🗑️ Trash Bin (' + trashedAll.length + ') — Restore selected LMS items cleanly to Draft/Live or permanently empty Trash.'));
        var tActs = el('div', 'lm528-group');
        tActs.appendChild(btn('↺ Restore Selected', 'lm528-btn--ok lm528-btn--sm', function () { runRestoreSelectedTrash('draft'); }, { disabled: selCount === 0 }));
        tActs.appendChild(btn('🔥 Empty Trash Permanently', 'lm528-btn--danger lm528-btn--sm', runEmptyTrash, { disabled: trashedAll.length === 0 }));
        tBar.appendChild(tActs);
        frag.appendChild(tBar);
      }

      var split = el('div', 'lm528-split');
      var listCol = el('div', 'lm528-list');
      if (!items.length) {
        if (state.statusFilter !== 'trashed' && state.courses.length === 0) {
          var cta = el('div', 'lm528-empty-cta');
          cta.appendChild(el('h4', '', 'No Active Odisha Cohort Courses Yet'));
          cta.appendChild(el('p', '', 'Seed the 4 flagship bilingual Odisha cohort tracks (OPSC OAS, OSSC CGL, OSSSC RI/ARI/Amin/Forest Guard, OTET/OSSTET/ITEP) in 1 click so Studio D1 and /candidate-hub/ stay 100% synced.'));
          var ctaBtns = el('div', 'lm528-group');
          ctaBtns.appendChild(btn(state.aiBusy ? 'Seeding 4 Courses…' : '✦ Seed 4 Odisha Cohort Courses', 'lm528-btn--primary', runSeedStarterCourses, { disabled: state.aiBusy }));
          if (trashedAll.length > 0) {
            ctaBtns.appendChild(btn('Inspect Trash Bin (' + trashedAll.length + ')', 'lm528-btn--warn', function () { state.statusFilter = 'trashed'; draw(); }));
          }
          cta.appendChild(ctaBtns);
          listCol.appendChild(cta);
        } else {
          listCol.appendChild(el('div', 'lm528-empty', 'No courses match the active filter.'));
        }
      } else {
        items.forEach(function (c) {
          var selKey = state.statusFilter === 'trashed' ? (c.item_kind + ':' + c.id) : c.id;
          var row = el('article', 'lm528-row' + (state.activeCourse.id === c.id ? ' is-selected' : ''));
          var top = el('div', 'lm528-row__top');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = state.selectedIds.has(selKey);
          cb.addEventListener('change', function () {
            if (cb.checked) state.selectedIds.add(selKey);
            else state.selectedIds.delete(selKey);
            draw();
          });
          top.appendChild(cb);

          var body = el('div', 'lm528-row__body');
          body.appendChild(el('h4', 'lm528-row__title', c.title));
          if (c.title_or) body.appendChild(el('p', 'lm528-row__sub', c.title_or));
          var pills = el('div', 'lm528-meta-pills');
          if (state.statusFilter === 'trashed') pills.appendChild(el('span', 'lm528-pill lm528-pill--info', String(c.item_kind || 'course').toUpperCase()));
          pills.appendChild(el('span', 'lm528-pill ' + (c.status === 'published' ? 'lm528-pill--ok' : 'lm528-pill--warn'), c.status.toUpperCase()));
          pills.appendChild(el('span', 'lm528-pill lm528-pill--info', c.exam_track));
          if (c.item_kind === 'course') pills.appendChild(el('span', 'lm528-pill', (c.syllabus_modules || []).length + ' modules · ' + c.total_lessons + ' lessons'));
          pills.appendChild(el('span', 'lm528-pill ' + (c.enOrParity === 'bilingual' ? 'lm528-pill--ok' : 'lm528-pill--warn'), c.enOrParity === 'bilingual' ? 'EN+ଓଡ଼ିଆ' : 'Missing ଓଡ଼ିଆ'));
          if (c.is_pinned) pills.appendChild(el('span', 'lm528-pill lm528-pill--ok', 'Pinned'));
          body.appendChild(pills);
          top.appendChild(body);
          row.appendChild(top);

          var acts = el('div', 'lm528-row__acts');
          if (state.statusFilter === 'trashed') {
            acts.appendChild(btn('↺ Restore (Draft)', 'lm528-btn--info lm528-btn--act', function () {
              apiPost({ action: 'restore_item', item_kind: c.item_kind, id: c.id, targetStatus: 'draft' }).then(function () {
                toast('Restored to Draft.', 'ok'); loadData(false);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            acts.appendChild(btn('↺ Restore (Live)', 'lm528-btn--ok lm528-btn--act', function () {
              apiPost({ action: 'restore_item', item_kind: c.item_kind, id: c.id, targetStatus: 'published' }).then(function () {
                toast('Restored Live.', 'ok'); loadData(false);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            acts.appendChild(btn('Delete Forever', 'lm528-btn--danger lm528-btn--act', function () { runItemAction(c.item_kind || 'course', c.id, 'delete_permanent'); }));
          } else {
            acts.appendChild(btn(c.status === 'published' ? 'Live ON' : 'Draft', (c.status === 'published' ? 'lm528-btn--ok' : 'lm528-btn--warn') + ' lm528-btn--act', function () { runItemAction('course', c.id, 'toggle_live'); }));
            acts.appendChild(btn(c.is_pinned ? 'Unpin' : 'Pin', 'lm528-btn--act', function () { runItemAction('course', c.id, 'toggle_pin'); }));
            acts.appendChild(btn('Edit', 'lm528-btn--info lm528-btn--act', function () { selectCourse(c); }));
            acts.appendChild(btn('Duplicate', 'lm528-btn--act', function () { runItemAction('course', c.id, 'duplicate_item'); }));
            acts.appendChild(btn('Trash', 'lm528-btn--danger lm528-btn--act', function () { runItemAction('course', c.id, 'trash_item'); }));
          }
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);
      split.appendChild(buildCourseComposer());
      frag.appendChild(split);
      return frag;
    }

    function buildCourseComposer() {
      var d = state.activeCourse;
      var card = el('div', 'lm528-card lm528-sticky');
      var head = el('div', 'lm528-head');
      head.appendChild(el('h3', '', d.id ? 'Edit Cohort Course & Syllabus' : 'Create Cohort Course'));
      var hRight = el('div', 'lm528-group');
      hRight.appendChild(btn(state.aiBusy ? 'Generating…' : '✦ Generate Syllabus & Mock Test ($0 AI)', 'lm528-btn--info lm528-btn--sm', function () { runGenerateCoursePack(true); }, { disabled: state.aiBusy }));
      if (state.courseDirty) hRight.appendChild(el('span', 'lm528-pill lm528-pill--warn', 'Unsaved'));
      if (d.id) hRight.appendChild(btn('+ New Course', 'lm528-btn--sm', function () { selectCourse(null); }));
      head.appendChild(hRight);
      card.appendChild(head);

      // Live /candidate-hub/ Progress Card Preview
      var prevShell = el('div', 'lm528-preview-shell');
      var prevBar = el('div', 'lm528-preview-bar');
      prevBar.appendChild(el('span', 'lm528-muted', 'Live /candidate-hub/ Progress Card Preview'));
      var pBtns = el('div', 'lm528-group');
      pBtns.appendChild(btn('Desktop', 'lm528-btn--sm' + (state.previewDevice === 'desktop' ? ' is-active' : ''), function () { state.previewDevice = 'desktop'; draw(); }));
      pBtns.appendChild(btn('Mobile 390px', 'lm528-btn--sm' + (state.previewDevice === 'mobile' ? ' is-active' : ''), function () { state.previewDevice = 'mobile'; draw(); }));
      pBtns.appendChild(btn('EN', 'lm528-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), function () { state.previewLang = 'en'; draw(); }));
      pBtns.appendChild(btn('ଓଡ଼ିଆ', 'lm528-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), function () { state.previewLang = 'or'; draw(); }));
      pBtns.appendChild(btn('Light', 'lm528-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), function () { state.previewTheme = 'light'; draw(); }));
      pBtns.appendChild(btn('Dark', 'lm528-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), function () { state.previewTheme = 'dark'; draw(); }));
      prevBar.appendChild(pBtns);
      prevShell.appendChild(prevBar);

      var stage = el('div', 'lm528-preview-stage' + (state.previewDevice === 'mobile' ? ' is-mobile' : ''));
      var pCard = el('div', 'lm528-preview-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
      var pHead = el('div', 'lm528-head');
      pHead.appendChild(el('span', 'lm528-pill lm528-pill--info', d.exam_track || 'OPSC · OSSC · OSSSC'));
      pHead.appendChild(el('span', 'lm528-pill lm528-pill--ok', 'Continue Where You Left Off'));
      pCard.appendChild(pHead);
      pCard.appendChild(el('h4', '', (state.previewLang === 'or' && d.title_or) ? d.title_or : (d.title || 'Untitled Cohort Course')));
      pCard.appendChild(el('p', '', (d.module_label || 'Next Module') + ' · 68%'));
      var pr = el('div', 'lm528-prog');
      pr.appendChild(el('div', 'lm528-prog__fill'));
      pCard.appendChild(pr);
      stage.appendChild(pCard);
      prevShell.appendChild(stage);
      card.appendChild(prevShell);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) { e.preventDefault(); saveCourse(); });

      var g = el('div', 'lm528-form-grid');
      function dirty() { state.courseDirty = true; }
      function cIn(lbl, val, full, type, onCh, ph) {
        var f = el('div', 'lm528-field' + (full ? ' lm528-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'lm528-input');
        i.type = type || 'text';
        i.value = val == null ? '' : String(val);
        if (ph) i.placeholder = ph;
        i.addEventListener('input', function () { onCh(type === 'number' ? Number(i.value || 0) : i.value); dirty(); });
        f.appendChild(i);
        g.appendChild(f);
      }

      cIn('Course Title (English) *', d.title, true, 'text', function (v) { d.title = v; }, 'e.g., OPSC OAS Prelims & Mains Foundation');
      cIn('Course Title (ଓଡ଼ିଆ)', d.title_or, true, 'text', function (v) { d.title_or = v; }, 'ଓଡ଼ିଆ ପାଠ୍ୟକ୍ରମ ନାମ');

      var fTr = el('div', 'lm528-field');
      fTr.appendChild(el('label', '', 'Exam Track'));
      var sTr = el('select', 'lm528-select');
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (d.exam_track === tr) op.selected = true;
        sTr.appendChild(op);
      });
      sTr.addEventListener('change', function () { d.exam_track = sTr.value; dirty(); draw(); });
      fTr.appendChild(sTr);
      g.appendChild(fTr);

      var fSt = el('div', 'lm528-field');
      fSt.appendChild(el('label', '', 'Status'));
      var sSt = el('select', 'lm528-select');
      [['published', 'Published Live'], ['draft', 'Draft']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (d.status === o[0]) op.selected = true;
        sSt.appendChild(op);
      });
      sSt.addEventListener('change', function () { d.status = sSt.value; dirty(); });
      fSt.appendChild(sSt);
      g.appendChild(fSt);

      cIn('Current Module Label', d.module_label, false, 'text', function (v) { d.module_label = v; }, 'Odisha Geography: River Systems');
      cIn('Course Landing URL', d.url, false, 'text', function (v) { d.url = v; }, '/study-library/');

      var fSumEn = el('div', 'lm528-field lm528-field--full');
      fSumEn.appendChild(el('label', '', 'Course Summary (English)'));
      var tSe = el('textarea', 'lm528-textarea');
      tSe.value = d.summary_en || '';
      tSe.addEventListener('input', function () { d.summary_en = tSe.value; dirty(); });
      fSumEn.appendChild(tSe);
      g.appendChild(fSumEn);

      var fSumOr = el('div', 'lm528-field lm528-field--full');
      fSumOr.appendChild(el('label', '', 'Course Summary (ଓଡ଼ିଆ)'));
      var tSo = el('textarea', 'lm528-textarea');
      tSo.value = d.summary_or || '';
      tSo.addEventListener('input', function () { d.summary_or = tSo.value; dirty(); });
      fSumOr.appendChild(tSo);
      g.appendChild(fSumOr);

      // Visual Syllabus Modules Builder (Zero Raw JSON!)
      var fMod = el('div', 'lm528-field lm528-field--full');
      var mHead = el('div', 'lm528-head');
      mHead.appendChild(el('label', '', 'Visual Syllabus Modules Builder (' + (d.syllabus_modules || []).length + ')'));
      mHead.appendChild(btn('+ Add Module', 'lm528-btn--sm', function () {
        if (!Array.isArray(d.syllabus_modules)) d.syllabus_modules = [];
        d.syllabus_modules.push({ title_en: '', title_or: '', url: '/study-library/' });
        dirty();
        draw();
      }));
      fMod.appendChild(mHead);

      var mBox = el('div', 'lm528-subbox');
      if (!(d.syllabus_modules || []).length) {
        mBox.appendChild(el('span', 'lm528-muted', 'No syllabus modules added yet. Click "+ Add Module" above.'));
      } else {
        d.syllabus_modules.forEach(function (mod, idx) {
          var mr = el('div', 'lm528-mod-row');
          var iEn = el('input', 'lm528-input');
          iEn.placeholder = 'Module ' + (idx + 1) + ' Title (EN)';
          iEn.value = mod.title_en || '';
          iEn.addEventListener('input', function () { mod.title_en = iEn.value; dirty(); });
          mr.appendChild(iEn);

          var iOr = el('input', 'lm528-input');
          iOr.placeholder = 'ଓଡ଼ିଆ ଶୀର୍ଷକ';
          iOr.value = mod.title_or || '';
          iOr.addEventListener('input', function () { mod.title_or = iOr.value; dirty(); });
          mr.appendChild(iOr);

          var iUrl = el('input', 'lm528-input');
          iUrl.placeholder = '/study-library/notes/';
          iUrl.value = mod.url || '';
          iUrl.addEventListener('input', function () { mod.url = iUrl.value; dirty(); });
          mr.appendChild(iUrl);

          mr.appendChild(btn('✕', 'lm528-btn--danger lm528-btn--act', function () {
            d.syllabus_modules.splice(idx, 1);
            dirty();
            draw();
          }));
          mBox.appendChild(mr);
        });
      }
      fMod.appendChild(mBox);
      g.appendChild(fMod);

      form.appendChild(g);
      var foot = el('div', 'lm528-composer-foot');
      foot.appendChild(el('span', 'lm528-muted', 'Shortcut: Ctrl+S · Instant sync to /candidate-hub/'));
      foot.appendChild(btn(d.id ? 'Save Course Live' : 'Publish Course', 'lm528-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);

      if (state.revisions.length) {
        var rList = el('div', 'lm528-rev-list');
        rList.appendChild(el('strong', 'lm528-muted', 'Course Snapshots (5-Version Rollback):'));
        state.revisions.forEach(function (rv) {
          var ri = el('div', 'lm528-rev-item');
          ri.appendChild(el('span', '', rv.label + ' · ' + fmtUtcTime(rv.created_at)));
          ri.appendChild(btn('Rollback', 'lm528-btn--sm', function () {
            if (!window.confirm('Restore course to snapshot "' + rv.label + '"?')) return;
            apiPost({ action: 'rollback_revision', revision_id: rv.id }).then(function () {
              toast('Course restored from snapshot.', 'ok');
              loadData(false);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          rList.appendChild(ri);
        });
        card.appendChild(rList);
      }
      return card;
    }

    // -----------------------------------------------------------------------
    // TAB 2: NOTICES & INBOX (EXAM / SCHEME / JOB)
    // -----------------------------------------------------------------------
    function buildNoticesTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'lm528-card lm528-filters');
      var pRow = el('div', 'lm528-pill-row');
      ['all'].concat(NOTICE_CATEGORIES).forEach(function (cat) {
        pRow.appendChild(btn(cat === 'all' ? ('All (' + state.notices.length + ')') : cat, 'lm528-btn--sm' + (state.noticeCatFilter === cat ? ' is-active' : ''), function () {
          state.noticeCatFilter = cat;
          draw();
        }));
      });
      pRow.appendChild(btn(state.aiBusy ? 'Verifying…' : '🔗 Verify Notice Links', 'lm528-btn--info lm528-btn--sm', function () { runVerifyLinks('notice'); }, { disabled: state.aiBusy }));
      bar.appendChild(pRow);
      frag.appendChild(bar);

      var split = el('div', 'lm528-split');
      var listCol = el('div', 'lm528-list');
      var rows = state.notices.filter(function (n) {
        return state.noticeCatFilter === 'all' || n.category === state.noticeCatFilter;
      });
      if (!rows.length) {
        listCol.appendChild(el('div', 'lm528-empty', 'No student notices in this category.'));
      } else {
        rows.forEach(function (n) {
          var row = el('article', 'lm528-row' + (state.activeNotice.id === n.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'lm528-row__title', n.title));
          if (n.title_or) row.appendChild(el('p', 'lm528-row__sub', n.title_or));
          var pills = el('div', 'lm528-meta-pills');
          pills.appendChild(el('span', 'lm528-pill ' + (n.status === 'published' ? 'lm528-pill--ok' : 'lm528-pill--warn'), n.status.toUpperCase()));
          pills.appendChild(el('span', 'lm528-pill lm528-pill--info', n.category));
          pills.appendChild(el('span', 'lm528-pill', n.publish_date));
          pills.appendChild(el('span', 'lm528-pill', n.exam_track));
          if (n.is_pinned) pills.appendChild(el('span', 'lm528-pill lm528-pill--ok', 'Pinned'));
          var nLinkPill = makeLinkHealthPill(state.linkChecks['notice:' + n.id]);
          if (nLinkPill) pills.appendChild(nLinkPill);
          row.appendChild(pills);

          var acts = el('div', 'lm528-row__acts');
          acts.appendChild(btn('Edit', 'lm528-btn--info lm528-btn--act', function () { state.activeNotice = Object.assign({}, n); draw(); }));
          acts.appendChild(btn('Broadcast Copy', 'lm528-btn--act', function () {
            var txt = '[' + n.category + '] ' + n.title + (n.title_or ? '\n' + n.title_or : '') + '\nDate: ' + n.publish_date + '\nhttps://csodisha.com' + (n.link_url || '/exam-updates/');
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
            toast('Copied EN+ଓଡ଼ିଆ notice broadcast to clipboard.', 'ok');
          }));
          acts.appendChild(btn(n.is_pinned ? 'Unpin' : 'Pin', 'lm528-btn--act', function () { runItemAction('notice', n.id, 'toggle_pin'); }));
          acts.appendChild(btn('Trash', 'lm528-btn--danger lm528-btn--act', function () { runItemAction('notice', n.id, 'trash_item'); }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      var nd = state.activeNotice;
      var card = el('div', 'lm528-card lm528-sticky');
      var head = el('div', 'lm528-head');
      head.appendChild(el('h3', '', nd.id ? 'Edit Student Notice' : 'Broadcast Student Notice'));
      if (nd.id) head.appendChild(btn('+ New Notice', 'lm528-btn--sm', function () { state.activeNotice = emptyNotice(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_notice', notice: nd }).then(function () {
          toast('Notice published live to /candidate-hub/ Inbox.', 'ok');
          state.activeNotice = emptyNotice();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'lm528-form-grid');
      function nIn(lbl, val, full, type, onCh) {
        var f = el('div', 'lm528-field' + (full ? ' lm528-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'lm528-input');
        i.type = type || 'text';
        i.value = val || '';
        i.addEventListener('input', function () { onCh(i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      nIn('Notice Headline (English) *', nd.title, true, 'text', function (v) { nd.title = v; });
      nIn('Notice Headline (ଓଡ଼ିଆ)', nd.title_or, true, 'text', function (v) { nd.title_or = v; });

      var fCat = el('div', 'lm528-field');
      fCat.appendChild(el('label', '', 'Category Tag'));
      var sCat = el('select', 'lm528-select');
      NOTICE_CATEGORIES.forEach(function (c) {
        var op = el('option', '', c);
        op.value = c;
        if (nd.category === c) op.selected = true;
        sCat.appendChild(op);
      });
      sCat.addEventListener('change', function () { nd.category = sCat.value; });
      fCat.appendChild(sCat);
      g.appendChild(fCat);

      var fTr = el('div', 'lm528-field');
      fTr.appendChild(el('label', '', 'Target Exam Track'));
      var sTr = el('select', 'lm528-select');
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (nd.exam_track === tr) op.selected = true;
        sTr.appendChild(op);
      });
      sTr.addEventListener('change', function () { nd.exam_track = sTr.value; });
      fTr.appendChild(sTr);
      g.appendChild(fTr);

      nIn('Display Date', nd.publish_date, false, 'date', function (v) { nd.publish_date = v; });
      nIn('Expiry Date (Optional)', nd.expiry_date, false, 'date', function (v) { nd.expiry_date = v; });
      nIn('Target District', nd.district, false, 'text', function (v) { nd.district = v; });
      nIn('Action Link URL', nd.link_url, false, 'text', function (v) { nd.link_url = v; });

      var fBody = el('div', 'lm528-field lm528-field--full');
      fBody.appendChild(el('label', '', 'Notice Details (English)'));
      var tb = el('textarea', 'lm528-textarea');
      tb.value = nd.body || '';
      tb.addEventListener('input', function () { nd.body = tb.value; });
      fBody.appendChild(tb);
      g.appendChild(fBody);

      var fBodyOr = el('div', 'lm528-field lm528-field--full');
      fBodyOr.appendChild(el('label', '', 'Notice Details (ଓଡ଼ିଆ)'));
      var tbo = el('textarea', 'lm528-textarea');
      tbo.value = nd.body_or || '';
      tbo.addEventListener('input', function () { nd.body_or = tbo.value; });
      fBodyOr.appendChild(tbo);
      g.appendChild(fBodyOr);

      form.appendChild(g);
      var foot = el('div', 'lm528-composer-foot');
      foot.appendChild(el('span', 'lm528-muted', 'Hydrates /candidate-hub/ Latest Notices & Inbox'));
      foot.appendChild(btn(nd.id ? 'Update Notice' : 'Broadcast Notice', 'lm528-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 3: ASSIGNMENTS & CALENDAR MILESTONES
    // -----------------------------------------------------------------------
    function buildAssignmentsTab() {
      var split = el('div', 'lm528-split');
      var listCol = el('div', 'lm528-list');

      if (!state.assignments.length) {
        listCol.appendChild(el('div', 'lm528-empty', 'No assignments or calendar milestones yet.'));
      } else {
        state.assignments.forEach(function (a) {
          var row = el('article', 'lm528-row' + (state.activeAssignment.id === a.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'lm528-row__title', a.title));
          if (a.title_or) row.appendChild(el('p', 'lm528-row__sub', a.title_or));
          var pills = el('div', 'lm528-meta-pills');
          var dotCls = a.calendar_dot_type === 'deadline' ? 'lm528-pill--err' : (a.calendar_dot_type === 'test' ? 'lm528-pill--warn' : 'lm528-pill--info');
          pills.appendChild(el('span', 'lm528-pill ' + dotCls, 'Dot: ' + a.calendar_dot_type.toUpperCase()));
          pills.appendChild(el('span', 'lm528-pill', 'Due: ' + a.due_date));
          pills.appendChild(el('span', 'lm528-pill', a.exam_track));
          pills.appendChild(el('span', 'lm528-pill ' + (a.status === 'published' ? 'lm528-pill--ok' : 'lm528-pill--warn'), a.status.toUpperCase()));
          row.appendChild(pills);

          var acts = el('div', 'lm528-row__acts');
          acts.appendChild(btn('Edit', 'lm528-btn--info lm528-btn--act', function () { state.activeAssignment = Object.assign({}, a); draw(); }));
          acts.appendChild(btn(a.status === 'published' ? 'Live ON' : 'Draft', 'lm528-btn--act', function () { runItemAction('assignment', a.id, 'toggle_live'); }));
          acts.appendChild(btn('Trash', 'lm528-btn--danger lm528-btn--act', function () { runItemAction('assignment', a.id, 'trash_item'); }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      var ad = state.activeAssignment;
      var card = el('div', 'lm528-card lm528-sticky');
      var head = el('div', 'lm528-head');
      head.appendChild(el('h3', '', ad.id ? 'Edit Assignment / Milestone' : 'Add Assignment / Calendar Milestone'));
      if (ad.id) head.appendChild(btn('+ New Assignment', 'lm528-btn--sm', function () { state.activeAssignment = emptyAssignment(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_assignment', assignment: ad }).then(function () {
          toast('Saved assignment & right-rail Calendar dot.', 'ok');
          state.activeAssignment = emptyAssignment();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'lm528-form-grid');
      function aIn(lbl, val, full, type, onCh) {
        var f = el('div', 'lm528-field' + (full ? ' lm528-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'lm528-input');
        i.type = type || 'text';
        i.value = val || '';
        i.addEventListener('input', function () { onCh(i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      aIn('Assignment Title (English) *', ad.title, true, 'text', function (v) { ad.title = v; });
      aIn('Assignment Title (ଓଡ଼ିଆ)', ad.title_or, true, 'text', function (v) { ad.title_or = v; });
      aIn('Due Date *', ad.due_date, false, 'date', function (v) { ad.due_date = v; });

      var fDot = el('div', 'lm528-field');
      fDot.appendChild(el('label', '', 'Calendar Dot Type'));
      var sDot = el('select', 'lm528-select');
      DOT_TYPES.forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (ad.calendar_dot_type === o[0]) op.selected = true;
        sDot.appendChild(op);
      });
      sDot.addEventListener('change', function () { ad.calendar_dot_type = sDot.value; });
      fDot.appendChild(sDot);
      g.appendChild(fDot);

      var fTr = el('div', 'lm528-field');
      fTr.appendChild(el('label', '', 'Exam Track'));
      var sTr = el('select', 'lm528-select');
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (ad.exam_track === tr) op.selected = true;
        sTr.appendChild(op);
      });
      sTr.addEventListener('change', function () { ad.exam_track = sTr.value; });
      fTr.appendChild(sTr);
      g.appendChild(fTr);

      aIn('Resource / Revision URL', ad.link_url, false, 'text', function (v) { ad.link_url = v; });

      form.appendChild(g);
      var foot = el('div', 'lm528-composer-foot');
      foot.appendChild(el('span', 'lm528-muted', 'Syncs /candidate-hub/ Calendar & Assignments checklist'));
      foot.appendChild(btn(ad.id ? 'Update Assignment' : 'Save Assignment', 'lm528-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);
      return split;
    }

    // -----------------------------------------------------------------------
    // TAB 4: MATERIALS, R2 EBOOKS & INTERACTIVE BILINGUAL MCQ MOCK TESTS
    // -----------------------------------------------------------------------
    function buildResourcesTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'lm528-card lm528-filters');
      var topRow = el('div', 'lm528-head');
      var pRow = el('div', 'lm528-pill-row');
      [
        ['all', 'All (' + state.resources.length + ')'],
        ['ebook', 'R2 Ebooks & PDFs (' + state.resources.filter(function (r) { return r.resource_type !== 'test'; }).length + ')'],
        ['test', 'Bilingual MCQ Tests (' + state.resources.filter(function (r) { return r.resource_type === 'test'; }).length + ')']
      ].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], 'lm528-btn--sm' + (state.resTypeFilter === pair[0] ? ' is-active' : ''), function () {
          state.resTypeFilter = pair[0];
          draw();
        }));
      });
      topRow.appendChild(pRow);
      var rActs = el('div', 'lm528-group');
      rActs.appendChild(btn(state.aiBusy ? 'Verifying…' : '🔗 Verify Resource Links', 'lm528-btn--info lm528-btn--sm', function () { runVerifyLinks('resource'); }, { disabled: state.aiBusy }));
      rActs.appendChild(btn('+ New Ebook PDF', 'lm528-btn--sm', function () { state.activeResource = emptyResource('ebook'); draw(); }));
      rActs.appendChild(btn('+ New MCQ Mock Test', 'lm528-btn--primary lm528-btn--sm', function () { state.activeResource = emptyResource('test'); draw(); }));
      topRow.appendChild(rActs);
      bar.appendChild(topRow);
      frag.appendChild(bar);

      var split = el('div', 'lm528-split');
      var listCol = el('div', 'lm528-list');
      var rows = state.resources.filter(function (r) {
        if (state.resTypeFilter === 'ebook') return r.resource_type !== 'test';
        if (state.resTypeFilter === 'test') return r.resource_type === 'test';
        return true;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'lm528-empty', 'No ebooks or mock tests match this filter.'));
      } else {
        rows.forEach(function (r) {
          var row = el('article', 'lm528-row' + (state.activeResource.id === r.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'lm528-row__title', r.title));
          if (r.title_or) row.appendChild(el('p', 'lm528-row__sub', r.title_or));
          var pills = el('div', 'lm528-meta-pills');
          pills.appendChild(el('span', 'lm528-pill ' + (r.resource_type === 'test' ? 'lm528-pill--warn' : 'lm528-pill--info'), r.resource_type === 'test' ? 'MCQ MOCK TEST' : 'R2 EBOOK / PDF'));
          pills.appendChild(el('span', 'lm528-pill', r.exam_track));
          if (r.resource_type === 'test') {
            pills.appendChild(el('span', 'lm528-pill', (r.questions || []).length + ' MCQs · ' + r.duration_minutes + 'm · -' + r.negative_marking));
          } else {
            pills.appendChild(el('span', 'lm528-pill', r.pdf_size_label || r.subject || 'PDF'));
          }
          var rLinkPill = makeLinkHealthPill(state.linkChecks['resource:' + r.id]);
          if (rLinkPill) pills.appendChild(rLinkPill);
          row.appendChild(pills);

          var acts = el('div', 'lm528-row__acts');
          acts.appendChild(btn('Edit', 'lm528-btn--info lm528-btn--act', function () {
            state.activeResource = Object.assign({}, r, {
              questions: Array.isArray(r.questions) ? r.questions.map(function (q) { return Object.assign({}, q, { opts: (q.opts || ['', '', '', '']).slice(0, 4) }); }) : []
            });
            draw();
          }));
          if (r.pdf_url && r.resource_type !== 'test') {
            var pA = el('a', 'lm528-btn lm528-btn--act', 'Open PDF ↗');
            pA.href = r.pdf_url;
            pA.target = '_blank';
            pA.rel = 'noopener noreferrer';
            acts.appendChild(pA);
          }
          acts.appendChild(btn('Trash', 'lm528-btn--danger lm528-btn--act', function () { runItemAction('resource', r.id, 'trash_item'); }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Ebook / Visual Bilingual MCQ Builder
      var rd = state.activeResource;
      var card = el('div', 'lm528-card lm528-sticky');
      var head = el('div', 'lm528-head');
      head.appendChild(el('h3', '', rd.resource_type === 'test' ? 'Bilingual MCQ Mock Test Builder' : 'R2 Ebook / Study PDF Manager'));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_material_or_test', resource: rd }).then(function () {
          toast('Saved LMS ' + (rd.resource_type === 'test' ? 'MCQ Mock Test' : 'Ebook PDF') + ' live.', 'ok');
          state.activeResource = emptyResource(rd.resource_type);
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'lm528-form-grid');
      var fType = el('div', 'lm528-field');
      fType.appendChild(el('label', '', 'Item Type'));
      var sType = el('select', 'lm528-select');
      [['ebook', 'R2 Ebook / Study PDF'], ['test', 'Bilingual MCQ Mock Test']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (rd.resource_type === o[0]) op.selected = true;
        sType.appendChild(op);
      });
      sType.addEventListener('change', function () { rd.resource_type = sType.value; draw(); });
      fType.appendChild(sType);
      g.appendChild(fType);

      var fTr = el('div', 'lm528-field');
      fTr.appendChild(el('label', '', 'Exam Track'));
      var sTr = el('select', 'lm528-select');
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (rd.exam_track === tr) op.selected = true;
        sTr.appendChild(op);
      });
      sTr.addEventListener('change', function () { rd.exam_track = sTr.value; });
      fTr.appendChild(sTr);
      g.appendChild(fTr);

      function rIn(lbl, val, full, type, onCh, ph) {
        var f = el('div', 'lm528-field' + (full ? ' lm528-field--full' : ''));
        f.appendChild(el('label', '', lbl));
        var i = el('input', 'lm528-input');
        i.type = type || 'text';
        i.value = val == null ? '' : String(val);
        if (ph) i.placeholder = ph;
        i.addEventListener('input', function () { onCh(type === 'number' ? Number(i.value || 0) : i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      rIn('Title (English) *', rd.title, true, 'text', function (v) { rd.title = v; });
      rIn('Title (ଓଡ଼ିଆ)', rd.title_or, true, 'text', function (v) { rd.title_or = v; });
      rIn('Subject', rd.subject, false, 'text', function (v) { rd.subject = v; });

      if (rd.resource_type !== 'test') {
        rIn('PDF Size Label', rd.pdf_size_label, false, 'text', function (v) { rd.pdf_size_label = v; }, '2.4 MB');
        rIn('R2 / Study Library PDF URL', rd.pdf_url, true, 'text', function (v) { rd.pdf_url = v; }, '/api/files/...');

        // Direct R2 PDF Upload via POST /api/admin/files with X-CSO-CSRF: 1
        var upWrap = el('div', 'lm528-field lm528-field--full');
        var fileIn = document.createElement('input');
        fileIn.type = 'file';
        fileIn.accept = 'application/pdf';
        fileIn.className = 'lm528-file-hidden';
        fileIn.addEventListener('change', function () {
          var f = fileIn.files && fileIn.files[0];
          if (!f) return;
          state.uploadingPdf = true;
          draw();
          var fd = new FormData();
          fd.append('file', f);
          fd.append('folder', 'lms-ebooks');
          fetch('/api/admin/files', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-CSO-CSRF': '1' },
            body: fd
          }).then(function (r) { return r.json(); }).then(function (res) {
            state.uploadingPdf = false;
            var uploadedUrl = (res && (res.url || res.public_url || (res.file && res.file.url))) || '';
            if (uploadedUrl) {
              rd.pdf_url = uploadedUrl;
              rd.pdf_size_label = (f.size / (1024 * 1024)).toFixed(1) + ' MB';
              toast('Uploaded PDF to R2: ' + uploadedUrl, 'ok');
            } else {
              toast((res && res.error) || 'R2 upload did not return a URL.', 'err');
            }
            draw();
          }).catch(function (err) {
            state.uploadingPdf = false;
            toast('Upload error: ' + err.message, 'err');
            draw();
          });
        });
        upWrap.appendChild(fileIn);
        var upBtns = el('div', 'lm528-group');
        upBtns.appendChild(btn(state.uploadingPdf ? 'Uploading to R2…' : '⬆ Upload Ebook / Note PDF to R2', 'lm528-btn--info lm528-btn--sm', function () { fileIn.click(); }, { disabled: state.uploadingPdf }));
        if (rd.pdf_url) {
          var oA = el('a', 'lm528-btn lm528-btn--sm', 'Open PDF ↗');
          oA.href = rd.pdf_url;
          oA.target = '_blank';
          oA.rel = 'noopener noreferrer';
          upBtns.appendChild(oA);
        }
        upWrap.appendChild(upBtns);
        g.appendChild(upWrap);
      } else {
        rIn('Duration (Minutes)', rd.duration_minutes, false, 'number', function (v) { rd.duration_minutes = v; });
        var fNeg = el('div', 'lm528-field');
        fNeg.appendChild(el('label', '', 'Negative Marking'));
        var sNeg = el('select', 'lm528-select');
        [['0.25', '-0.25 (Standard OSSC/OSSSC)'], ['0.5', '-0.50 (Strict)'], ['0', '0 (No Negative Marking)']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (String(rd.negative_marking) === o[0]) op.selected = true;
          sNeg.appendChild(op);
        });
        sNeg.addEventListener('change', function () { rd.negative_marking = Number(sNeg.value); });
        fNeg.appendChild(sNeg);
        g.appendChild(fNeg);
        rIn('Pass Percentage (%)', rd.pass_percent, false, 'number', function (v) { rd.pass_percent = v; });

        // Visual Bilingual MCQ Question Builder (Zero Raw JSON!)
        var fMcq = el('div', 'lm528-field lm528-field--full');
        var qHead = el('div', 'lm528-head');
        qHead.appendChild(el('label', '', 'Visual Bilingual MCQ Builder (' + (rd.questions || []).length + ' Questions)'));
        qHead.appendChild(btn('+ Add MCQ Question', 'lm528-btn--sm', function () {
          if (!Array.isArray(rd.questions)) rd.questions = [];
          rd.questions.push({ q_en: '', q_or: '', opts: ['', '', '', ''], ans: 0, exp: '' });
          draw();
        }));
        fMcq.appendChild(qHead);

        var qWrap = el('div', 'lm528-subbox');
        if (!(rd.questions || []).length) {
          qWrap.appendChild(el('span', 'lm528-muted', 'No MCQ questions yet. Click "+ Add MCQ Question" to author bilingual test questions.'));
        } else {
          rd.questions.forEach(function (q, qIdx) {
            if (!Array.isArray(q.opts)) q.opts = ['', '', '', ''];
            var qb = el('div', 'lm528-mcq-box');
            var qTop = el('div', 'lm528-head');
            qTop.appendChild(el('strong', 'lm528-muted', 'Question #' + (qIdx + 1)));
            qTop.appendChild(btn('Remove', 'lm528-btn--danger lm528-btn--act', function () { rd.questions.splice(qIdx, 1); draw(); }));
            qb.appendChild(qTop);

            var qEn = el('input', 'lm528-input');
            qEn.placeholder = 'Question (English)';
            qEn.value = q.q_en || '';
            qEn.addEventListener('input', function () { q.q_en = qEn.value; });
            qb.appendChild(qEn);

            var qOr = el('input', 'lm528-input');
            qOr.placeholder = 'ପ୍ରଶ୍ନ (ଓଡ଼ିଆ)';
            qOr.value = q.q_or || '';
            qOr.addEventListener('input', function () { q.q_or = qOr.value; });
            qb.appendChild(qOr);

            var optG = el('div', 'lm528-form-grid');
            ['A', 'B', 'C', 'D'].forEach(function (ltr, oi) {
              var oIn = el('input', 'lm528-input');
              oIn.placeholder = 'Option ' + ltr;
              oIn.value = q.opts[oi] || '';
              oIn.addEventListener('input', function () { q.opts[oi] = oIn.value; });
              optG.appendChild(oIn);
            });
            qb.appendChild(optG);

            var ansG = el('div', 'lm528-form-grid');
            var sAns = el('select', 'lm528-select');
            [['0', 'Correct: Option A'], ['1', 'Correct: Option B'], ['2', 'Correct: Option C'], ['3', 'Correct: Option D']].forEach(function (o) {
              var op = el('option', '', o[1]);
              op.value = o[0];
              if (Number(q.ans) === Number(o[0])) op.selected = true;
              sAns.appendChild(op);
            });
            sAns.addEventListener('change', function () { q.ans = Number(sAns.value); });
            ansG.appendChild(sAns);

            var expIn = el('input', 'lm528-input');
            expIn.placeholder = 'Explanation / Answer rationale';
            expIn.value = q.exp || '';
            expIn.addEventListener('input', function () { q.exp = expIn.value; });
            ansG.appendChild(expIn);
            qb.appendChild(ansG);

            qWrap.appendChild(qb);
          });
        }
        fMcq.appendChild(qWrap);
        g.appendChild(fMcq);
      }

      form.appendChild(g);
      var foot = el('div', 'lm528-composer-foot');
      foot.appendChild(el('span', 'lm528-muted', 'Hydrates /candidate-hub/ Material & Ebook and Test & Exams'));
      foot.appendChild(btn(rd.id ? 'Update Item' : 'Publish Item', 'lm528-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 5: STUDENTS DIRECTORY (8+) & REPORT CARD TELEMETRY
    // -----------------------------------------------------------------------
    function buildStudentsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'lm528-card lm528-filters');
      var topH = el('div', 'lm528-head');
      var pills = el('div', 'lm528-group');
      pills.appendChild(el('span', 'lm528-pill lm528-pill--ok', 'Active Students: ' + state.reportTelemetry.activeStudents + ' / ' + state.reportTelemetry.totalStudents));
      pills.appendChild(el('span', 'lm528-pill lm528-pill--info', 'Live Mock Tests: ' + state.reportTelemetry.totalMockTests));
      pills.appendChild(el('span', 'lm528-pill', 'Live Ebooks: ' + state.reportTelemetry.totalEbooks));
      topH.appendChild(pills);
      topH.appendChild(btn('Export Students CSV', 'lm528-btn--sm', function () {
        exportCsv('csodisha-registered-students.csv', state.students.map(function (s) {
          return { id: s.id, name: s.full_name, email: s.email, district: s.district, exam_track: s.exam_track, status: s.cohort_status, avg_score: s.avg_score };
        }));
      }));
      bar.appendChild(topH);

      var fGrid = el('div', 'lm528-filter-grid');
      var sTr = el('select', 'lm528-select');
      var aOp = el('option', '', 'All Exam Tracks');
      aOp.value = 'all';
      sTr.appendChild(aOp);
      EXAM_TRACKS.forEach(function (tr) {
        var op = el('option', '', tr);
        op.value = tr;
        if (state.studentTrackFilter === tr) op.selected = true;
        sTr.appendChild(op);
      });
      sTr.addEventListener('change', function () { state.studentTrackFilter = sTr.value; draw(); });
      fGrid.appendChild(sTr);

      var sIn = el('input', 'lm528-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search student name, email, district, or exam track...';
      sIn.value = state.studentSearch;
      sIn.addEventListener('input', function () { state.studentSearch = sIn.value; draw(); });
      fGrid.appendChild(sIn);
      bar.appendChild(fGrid);
      frag.appendChild(bar);

      var split = el('div', 'lm528-split');
      var listCol = el('div', 'lm528-list');
      var q = state.studentSearch.trim().toLowerCase();
      var rows = state.students.filter(function (s) {
        if (state.studentTrackFilter !== 'all' && s.exam_track !== state.studentTrackFilter) return false;
        if (q && [s.full_name, s.email, s.district, s.exam_track, s.mentor_remark].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'lm528-empty', 'No registered students match this filter.'));
      } else {
        rows.forEach(function (s) {
          var row = el('article', 'lm528-row' + (state.activeStudent && state.activeStudent.id === s.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'lm528-row__title', s.full_name + (s.email ? ' · ' + s.email : '')));
          var sp = el('div', 'lm528-meta-pills');
          sp.appendChild(el('span', 'lm528-pill ' + (s.cohort_status === 'active' ? 'lm528-pill--ok' : 'lm528-pill--err'), s.cohort_status.toUpperCase()));
          sp.appendChild(el('span', 'lm528-pill lm528-pill--info', s.exam_track));
          sp.appendChild(el('span', 'lm528-pill', s.district));
          sp.appendChild(el('span', 'lm528-pill', s.active_courses + ' courses · Avg ' + s.avg_score + '%'));
          row.appendChild(sp);

          var acts = el('div', 'lm528-row__acts');
          acts.appendChild(btn('Inspect Profile & Cohort', 'lm528-btn--info lm528-btn--act', function () {
            state.activeStudent = Object.assign({}, s);
            draw();
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      var insp = el('div', 'lm528-card lm528-sticky');
      if (!state.activeStudent) {
        insp.appendChild(el('div', 'lm528-empty', 'Select a registered student to manage cohort track, status, or mentor remarks.'));
      } else {
        var as = state.activeStudent;
        insp.appendChild(el('h3', '', 'Student Profile: ' + as.full_name));
        insp.appendChild(el('p', 'lm528-row__sub', (as.email || 'No email') + ' · District: ' + as.district + ' · Attempts: ' + as.test_attempts + ' · Avg Score: ' + as.avg_score + '%'));

        var form = document.createElement('form');
        form.setAttribute('data-cso-native-actions', '1');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({
            action: 'update_student',
            student_id: as.id,
            exam_track: as.exam_track,
            cohort_status: as.cohort_status,
            mentor_remark: as.mentor_remark || ''
          }).then(function () {
            toast('Updated student cohort & mentor remark.', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        });

        var sg = el('div', 'lm528-form-grid');
        var fTr = el('div', 'lm528-field');
        fTr.appendChild(el('label', '', 'Assigned Exam Track / Cohort'));
        var selT = el('select', 'lm528-select');
        EXAM_TRACKS.forEach(function (tr) {
          var op = el('option', '', tr);
          op.value = tr;
          if (as.exam_track === tr) op.selected = true;
          selT.appendChild(op);
        });
        selT.addEventListener('change', function () { as.exam_track = selT.value; });
        fTr.appendChild(selT);
        sg.appendChild(fTr);

        var fSt = el('div', 'lm528-field');
        fSt.appendChild(el('label', '', 'Account Status'));
        var selS = el('select', 'lm528-select');
        [['active', 'Active'], ['suspended', 'Suspended']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (as.cohort_status === o[0]) op.selected = true;
          selS.appendChild(op);
        });
        selS.addEventListener('change', function () { as.cohort_status = selS.value; });
        fSt.appendChild(selS);
        sg.appendChild(fSt);

        var fRem = el('div', 'lm528-field lm528-field--full');
        fRem.appendChild(el('label', '', 'Mentor Remark / Study Guidance'));
        var ta = el('textarea', 'lm528-textarea');
        ta.value = as.mentor_remark || '';
        ta.addEventListener('input', function () { as.mentor_remark = ta.value; });
        fRem.appendChild(ta);
        sg.appendChild(fRem);

        form.appendChild(sg);
        var foot = el('div', 'lm528-composer-foot');
        foot.appendChild(el('span', 'lm528-muted', 'Preserves Bucket A candidate account intact'));
        foot.appendChild(btn('Save Student Cohort', 'lm528-btn--primary', null, { type: 'submit' }));
        form.appendChild(foot);
        insp.appendChild(form);
      }
      split.appendChild(insp);
      frag.appendChild(split);
      return frag;
    }

    function buildStudyImportModal() {
      var bd = el('div', 'lm528-modal-backdrop');
      bd.addEventListener('click', function (e) {
        if (e.target === bd) { state.importModalOpen = false; draw(); }
      });
      var modal = el('div', 'lm528-modal');
      var mHead = el('div', 'lm528-head');
      mHead.appendChild(el('h3', '', 'Multi-Select Import from Study Library & R2 Vault (' + state.studyGuides.length + ')'));
      mHead.appendChild(btn('✕ Close', 'lm528-btn--sm', function () { state.importModalOpen = false; draw(); }));
      modal.appendChild(mHead);

      var ctrlRow = el('div', 'lm528-filter-grid');
      var tSel = el('select', 'lm528-select');
      [['resource', 'Import into Materials, Ebooks & Tests'], ['course', 'Import as Cohort Courses']].forEach(function (o) {
        var op = el('option', '', o[1]); op.value = o[0];
        if (state.importTarget === o[0]) op.selected = true;
        tSel.appendChild(op);
      });
      tSel.addEventListener('change', function () { state.importTarget = tSel.value; });
      var qIn = el('input', 'lm528-input');
      qIn.type = 'search';
      qIn.placeholder = 'Filter Study Library notes, guides, or R2 PDFs...';
      qIn.value = state.importSearch;
      qIn.addEventListener('input', function () { state.importSearch = qIn.value; draw(); });
      ctrlRow.append(tSel, qIn);
      modal.appendChild(ctrlRow);

      var list = el('div', 'lm528-modal-list');
      var q = state.importSearch.trim().toLowerCase();
      var catalog = state.studyGuides.filter(function (g) {
        return !q || [g.title_en, g.title_or, g.category, g.source].join(' ').toLowerCase().indexOf(q) >= 0;
      });
      if (!catalog.length) {
        list.appendChild(el('div', 'lm528-empty', 'No published Study Library notes or R2 PDFs matched.'));
      } else {
        catalog.forEach(function (g) {
          var checked = state.importSelected.has(g.id);
          var lbl = el('label', 'lm528-modal-row' + (checked ? ' is-checked' : ''));
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = checked;
          cb.addEventListener('change', function () {
            if (cb.checked) state.importSelected.add(g.id);
            else state.importSelected.delete(g.id);
            draw();
          });
          var info = el('div', 'lm528-row__body');
          info.appendChild(el('div', 'lm528-row__title', g.title_en));
          info.appendChild(el('div', 'lm528-row__sub', (g.source || 'Study Library') + ' · ' + (g.category || 'Notes') + (g.title_or ? ' · ' + g.title_or : '')));
          lbl.append(cb, info);
          list.appendChild(lbl);
        });
      }
      modal.appendChild(list);

      var foot = el('div', 'lm528-head');
      foot.appendChild(el('span', 'lm528-muted', state.importSelected.size + ' item(s) selected'));
      var fBtns = el('div', 'lm528-group');
      fBtns.appendChild(btn('Cancel', 'lm528-btn--sm', function () { state.importModalOpen = false; draw(); }));
      fBtns.appendChild(btn('Import ' + (state.importSelected.size || 'Top 3') + ' Selected', 'lm528-btn--primary lm528-btn--sm', function () {
        var ids = Array.from(state.importSelected);
        apiPost({ action: 'import_from_study_library', guideIds: ids, targetKind: state.importTarget }).then(function (res) {
          state.importModalOpen = false;
          state.importSelected.clear();
          toast('Imported ' + Number(res.imported || 0) + ' item(s) into ' + (res.targetKind === 'course' ? 'Courses' : 'Materials & Ebooks') + '.', 'ok');
          state.tab = res.targetKind === 'course' ? 'courses' : 'resources';
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      foot.appendChild(fBtns);
      modal.appendChild(foot);
      bd.appendChild(modal);
      return bd;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'lm528-wrap');
      wrap.appendChild(buildTopBar());

      if (state.error) {
        var errBox = el('div', 'lm528-card');
        errBox.appendChild(el('strong', '', 'Unable to load Student LMS Studio: ' + state.error));
        wrap.appendChild(errBox);
        root.appendChild(wrap);
        return;
      }

      wrap.appendChild(buildKpiStrip());
      wrap.appendChild(buildTabs());

      if (state.loading && !state.courses.length && !state.students.length) {
        wrap.appendChild(el('div', 'lm528-empty', 'Loading live D1 courses, categorized notices, assignments, R2 ebooks, bilingual MCQ mock tests & registered students…'));
      } else if (state.tab === 'courses') {
        wrap.appendChild(buildCoursesTab());
      } else if (state.tab === 'notices') {
        wrap.appendChild(buildNoticesTab());
      } else if (state.tab === 'assignments') {
        wrap.appendChild(buildAssignmentsTab());
      } else if (state.tab === 'resources') {
        wrap.appendChild(buildResourcesTab());
      } else {
        if (window.CSOCandidateManagerV557 && typeof window.CSOCandidateManagerV557.render === 'function') {
          var cmHost = el('div', 'lm528-cm-host');
          wrap.appendChild(cmHost);
          window.CSOCandidateManagerV557.render(cmHost);
        } else {
          wrap.appendChild(buildStudentsTab());
        }
      }

      if (state.importModalOpen) {
        wrap.appendChild(buildStudyImportModal());
      }

      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOStudentLmsStudioV528 = { render: render };
})();

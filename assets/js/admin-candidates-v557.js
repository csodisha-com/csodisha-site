/* ==========================================================================
   Admin Studio — Unified Candidate Manager 360° Desk (v557)
   Mounted inside Student LMS -> Candidate Manager (360° Desk)
   4-Panel Student 360° Inspector: Preferences, Direct Materials/Courses,
   Block/Security/DPDP Controls, and Student Content/Query Moderation ($0 AI)
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/candidates';
  var DISTRICTS = [
    'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack',
    'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur',
    'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha',
    'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada',
    'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];
  var TRACKS = ['OSSC / OSSSC', 'OPSC OAS', 'OTET / OSSTET / LTR', 'SSC / Banking / Railway', 'College / Scholarship'];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'cm557-btn' + (cls ? ' ' + cls : ''), label);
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

  function apiGet() {
    return fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Failed (' + r.status + ')');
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

  function render(container) {
    if (!container) return;

    var state = {
      loading: true,
      error: '',
      notice: '',
      search: '',
      filter: 'all',
      students: [],
      catalog: { mediaPdfs: [], studyGuides: [], lmsCourses: [], lmsTests: [] },
      activeEmail: '',
      detail: null,
      detailLoading: false,
      resetPins: {},
      replyDrafts: {},
      activeDeskTab: 'roster',
      inboxLoading: false,
      inboxFilter: 'all',
      inboxRequests: [],
      inboxDemand: [],
      curatedReferences: [],
      unreadAdminCount: 0,
      reqReplyDrafts: {},
      reqAttachType: {},
      reqAttachRef: {}
    };

    function loadRequestsInbox() {
      state.inboxLoading = true;
      paint();
      apiPost({ action: 'list_requests_inbox' }).then(function (d) {
        state.inboxLoading = false;
        state.inboxRequests = Array.isArray(d.requests) ? d.requests : [];
        state.inboxDemand = Array.isArray(d.demandByTrack) ? d.demandByTrack : [];
        state.curatedReferences = Array.isArray(d.curatedReferences) ? d.curatedReferences : [];
        state.unreadAdminCount = Number(d.unreadAdminCount || 0);
        paint();
      }).catch(function (err) {
        state.inboxLoading = false;
        state.error = err.message || 'Unable to load Student Requests Inbox.';
        paint();
      });
    }

    function loadAll() {
      state.loading = true;
      state.error = '';
      paint();
      apiGet().then(function (d) {
        state.loading = false;
        state.students = Array.isArray(d.students) ? d.students : [];
        state.catalog = d.catalog || state.catalog;
        if (!state.activeEmail && state.students.length) {
          selectStudent(state.students[0].email);
        } else if (state.activeEmail) {
          selectStudent(state.activeEmail);
        } else {
          paint();
        }
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Unable to load Candidate Manager.';
        paint();
      });
    }

    function selectStudent(email) {
      state.activeEmail = email;
      state.detailLoading = true;
      paint();
      apiPost({ action: 'get_student_360', email: email }).then(function (d) {
        state.detailLoading = false;
        state.detail = d;
        paint();
      }).catch(function (err) {
        state.detailLoading = false;
        state.error = err.message;
        paint();
      });
    }

    function paint() {
      container.replaceChildren();
      var wrap = el('div', 'cm557-wrap');

      var bar = el('div', 'cm557-bar');
      var left = el('div', 'cm557-group');
      left.appendChild(el('strong', '', '👤 Unified Candidate Manager (360° Desk)'));
      left.appendChild(btn('Student Roster (' + state.students.length + ')', (state.activeDeskTab === 'roster' ? 'cm557-btn--primary ' : '') + 'cm557-btn--sm', function () {
        state.activeDeskTab = 'roster';
        paint();
      }));
      left.appendChild(btn('Requests & Content Demand Inbox' + (state.unreadAdminCount ? ' (' + state.unreadAdminCount + ' unread)' : ''), (state.activeDeskTab === 'inbox' ? 'cm557-btn--primary ' : '') + 'cm557-btn--sm', function () {
        state.activeDeskTab = 'inbox';
        loadRequestsInbox();
      }));
      if (state.activeDeskTab === 'roster') {
        [
          ['all', 'All'],
          ['verified', 'Verified'],
          ['unverified', 'Unverified'],
          ['blocked', 'Blocked / Locked'],
          ['queries', 'Has Open Queries']
        ].forEach(function (f) {
          left.appendChild(btn(f[1], (state.filter === f[0] ? 'cm557-btn--info ' : '') + 'cm557-btn--sm', function () {
            state.filter = f[0];
            paint();
          }));
        });
      }

      var right = el('div', 'cm557-group');
      var sIn = el('input', 'cm557-input');
      sIn.type = 'search';
      sIn.placeholder = state.activeDeskTab === 'inbox' ? 'Search book/content requests, tracks…' : 'Search student name, email, district…';
      sIn.value = state.search;
      sIn.addEventListener('input', function () { state.search = sIn.value; paint(); });
      right.append(sIn, btn('↻ Refresh', 'cm557-btn--sm', function () {
        if (state.activeDeskTab === 'inbox') loadRequestsInbox();
        else loadAll();
      }));
      bar.append(left, right);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'cm557-pill cm557-pill--err', state.error));
      if (state.notice) wrap.appendChild(el('div', 'cm557-pill cm557-pill--ok', state.notice));

      if (state.activeDeskTab === 'inbox') {
        var inbBar = el('div', 'cm557-group');
        [
          ['all', 'All Requests (' + state.inboxRequests.length + ')'],
          ['unread', 'Unread (' + state.unreadAdminCount + ')'],
          ['book_request', 'Book / PYQ Requests'],
          ['guidance_query', 'Guidance Queries']
        ].forEach(function (fl) {
          inbBar.appendChild(btn(fl[1], (state.inboxFilter === fl[0] ? 'cm557-btn--primary ' : '') + 'cm557-btn--sm', function () {
            state.inboxFilter = fl[0];
            paint();
          }));
        });
        wrap.appendChild(inbBar);

        if (state.inboxDemand.length) {
          var demRow = el('div', 'cm557-group');
          demRow.appendChild(el('strong', '', 'Content Demand by Track:'));
          state.inboxDemand.forEach(function (dm) {
            demRow.appendChild(el('span', 'cm557-pill cm557-pill--info', dm.track + ' (' + dm.demand_count + ')'));
          });
          wrap.appendChild(demRow);
        }

        var inbSplit = el('div', 'cm557-split');
        var reqCol = el('div', 'cm557-list');
        var qInb = state.search.trim().toLowerCase();
        var filteredReqs = state.inboxRequests.filter(function (r) {
          if (state.inboxFilter === 'unread' && Number(r.unread_by_admin) !== 1) return false;
          if (state.inboxFilter === 'book_request' && r.request_type !== 'book_request' && r.request_type !== 'pyq_request') return false;
          if (state.inboxFilter === 'guidance_query' && r.request_type !== 'guidance_query' && r.request_type !== 'notice_correction') return false;
          if (qInb && [r.subject_or_book, r.track_slug, r.details, r.full_name, r.email].join(' ').toLowerCase().indexOf(qInb) < 0) return false;
          return true;
        });

        if (state.inboxLoading) {
          reqCol.appendChild(el('div', 'cm557-empty', 'Loading Student Requests & Content Demand Inbox…'));
        } else if (!filteredReqs.length) {
          reqCol.appendChild(el('div', 'cm557-empty', 'No student requests match this filter yet.'));
        } else {
          filteredReqs.forEach(function (rq) {
            var rCard = el('article', 'cm557-panel');
            var rHead = el('div', 'cm557-group');
            rHead.appendChild(el('strong', '', rq.subject_or_book));
            rHead.appendChild(el('span', 'cm557-pill cm557-pill--info', rq.request_type));
            if (rq.track_slug) rHead.appendChild(el('span', 'cm557-pill', rq.track_slug));
            rHead.appendChild(el('span', 'cm557-pill ' + (Number(rq.unread_by_admin) === 1 ? 'cm557-pill--warn' : 'cm557-pill--ok'), Number(rq.unread_by_admin) === 1 ? 'Unread' : rq.status));
            rCard.appendChild(rHead);
            rCard.appendChild(el('div', 'cm557-sub', (rq.full_name || 'Student') + ' (' + (rq.email || rq.candidate_id) + ') · ' + (rq.district || 'Odisha')));

            (rq.messages || []).forEach(function (m) {
              var mb = el('div', 'cm557-row');
              mb.appendChild(el('strong', '', m.sender_role === 'admin' ? 'Admin Reply' : 'Student'));
              mb.appendChild(el('div', 'cm557-sub', m.body));
              if (m.attachment_ref) mb.appendChild(el('span', 'cm557-pill cm557-pill--ok', (m.attachment_type || 'resource') + ': ' + m.attachment_ref));
              rCard.appendChild(mb);
            });

            var repArea = el('textarea', 'cm557-textarea');
            repArea.rows = 2;
            repArea.placeholder = 'Write official guidance reply or attach verified resource…';
            repArea.value = state.reqReplyDrafts[rq.id] || '';
            repArea.addEventListener('input', function () { state.reqReplyDrafts[rq.id] = repArea.value; });

            var attRow = el('div', 'cm557-grid-2');
            var selAtt = el('select', 'cm557-select');
            [['', 'No Resource Attachment'], ['study_library', 'Study Library Link'], ['r2_pdf', 'R2 Media PDF'], ['youtube', 'Verified YouTube Link'], ['book', 'Book / NCERT Link']].forEach(function (oPair) {
              var o = el('option', '', oPair[1]); o.value = oPair[0]; if ((state.reqAttachType[rq.id] || '') === oPair[0]) o.selected = true; selAtt.appendChild(o);
            });
            selAtt.addEventListener('change', function () { state.reqAttachType[rq.id] = selAtt.value; });
            var inAtt = el('input', 'cm557-input');
            inAtt.placeholder = 'Optional URL (/study-library/..., /files/..., https://...)';
            inAtt.value = state.reqAttachRef[rq.id] || '';
            inAtt.addEventListener('input', function () { state.reqAttachRef[rq.id] = inAtt.value; });
            attRow.append(selAtt, inAtt);

            var rBtns = el('div', 'cm557-group');
            rBtns.appendChild(btn('Send Reply & Mark Fulfilled', 'cm557-btn--primary cm557-btn--sm', function () {
              if (!repArea.value.trim()) return;
              apiPost({
                action: 'reply_student_request',
                request_id: rq.id,
                body: repArea.value.trim(),
                attachment_type: selAtt.value,
                attachment_ref: inAtt.value.trim(),
                status: 'fulfilled'
              }).then(function () {
                state.reqReplyDrafts[rq.id] = '';
                state.reqAttachRef[rq.id] = '';
                state.notice = 'Sent reply to student request "' + rq.subject_or_book + '".';
                loadRequestsInbox();
              }).catch(function (err) { state.error = err.message; paint(); });
            }));
            rCard.append(repArea, attRow, rBtns);
            reqCol.appendChild(rCard);
          });
        }

        // Right card: Publish Verified Item to Curated References Shelf
        var refCard = el('section', 'cm557-card');
        refCard.appendChild(el('h3', 'cm557-h3', '📚 Publish Verified Reference Point Resource (' + state.curatedReferences.length + ')'));
        var refForm = el('form', 'cm557-list');
        refForm.setAttribute('data-cso-native-actions', '1');
        var rTypeSel = el('select', 'cm557-select');
        [['book', 'Book / NCERT / NDLI'], ['website', 'Official .gov.in / Website'], ['youtube', 'YouTube Playlist / Video'], ['pyq', 'Associated PYQ / PDF']].forEach(function (pair) {
          var o = el('option', '', pair[1]); o.value = pair[0]; rTypeSel.appendChild(o);
        });
        var rTrackIn = el('input', 'cm557-input'); rTrackIn.placeholder = 'Track Slug / Name (e.g., opsc-oas, otet, ossc-cglre)';
        var rTitleIn = el('input', 'cm557-input'); rTitleIn.placeholder = 'Verified Resource Title *';
        var rUrlIn = el('input', 'cm557-input'); rUrlIn.placeholder = 'URL (/study-library/..., /files/..., https://...) *';
        var rAuthIn = el('input', 'cm557-input'); rAuthIn.placeholder = 'Author / Official Channel / Portal';
        refForm.append(rTypeSel, rTrackIn, rTitleIn, rUrlIn, rAuthIn, btn('+ Publish to Student Reference Point', 'cm557-btn--ok cm557-btn--sm', null, { type: 'submit' }));
        refForm.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!rTitleIn.value.trim() || !rUrlIn.value.trim()) return;
          apiPost({
            action: 'add_curated_reference',
            ref_type: rTypeSel.value,
            track_slug: rTrackIn.value.trim(),
            title: rTitleIn.value.trim(),
            url: rUrlIn.value.trim(),
            author_or_channel: rAuthIn.value.trim()
          }).then(function () {
            state.notice = 'Published verified reference "' + rTitleIn.value.trim() + '" to Reference Point.';
            loadRequestsInbox();
          }).catch(function (err) { state.error = err.message; paint(); });
        });
        refCard.appendChild(refForm);

        state.curatedReferences.slice(0, 15).forEach(function (cr) {
          var crRow = el('div', 'cm557-group');
          crRow.appendChild(el('span', 'cm557-pill cm557-pill--info', cr.ref_type));
          crRow.appendChild(el('span', '', cr.title + (cr.track_slug ? ' (' + cr.track_slug + ')' : '')));
          crRow.appendChild(btn('Delete', 'cm557-btn--danger cm557-btn--sm', function () {
            apiPost({ action: 'delete_curated_reference', id: cr.id }).then(loadRequestsInbox);
          }));
          refCard.appendChild(crRow);
        });

        inbSplit.append(reqCol, refCard);
        wrap.appendChild(inbSplit);
        container.appendChild(wrap);
        return;
      }

      var q = state.search.trim().toLowerCase();
      var filtered = state.students.filter(function (s) {
        if (state.filter === 'verified' && Number(s.email_verified) !== 1) return false;
        if (state.filter === 'unverified' && Number(s.email_verified) === 1) return false;
        if (state.filter === 'blocked' && Number(s.account_locked) !== 1) return false;
        if (state.filter === 'queries' && Number(s.openQueriesCount || 0) <= 0) return false;
        if (q && [s.full_name, s.email, s.district, s.phone].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });

      var split = el('div', 'cm557-split');
      var listCol = el('div', 'cm557-list');

      if (state.loading && !state.students.length) {
        listCol.appendChild(el('div', 'cm557-empty', 'Loading registered student roster & 360° signals…'));
      } else if (!filtered.length) {
        listCol.appendChild(el('div', 'cm557-empty', 'No students match this filter.'));
      } else {
        filtered.forEach(function (st) {
          var isSel = state.activeEmail === st.email;
          var row = el('article', 'cm557-row' + (isSel ? ' is-selected' : ''));
          row.addEventListener('click', function () { selectStudent(st.email); });
          row.appendChild(el('strong', '', (st.full_name || 'Student') + ' — ' + st.email));
          var pills = el('div', 'cm557-group');
          pills.appendChild(el('span', 'cm557-pill ' + (Number(st.email_verified) === 1 ? 'cm557-pill--ok' : 'cm557-pill--warn'), Number(st.email_verified) === 1 ? '✓ Verified' : 'Unverified'));
          pills.appendChild(el('span', 'cm557-pill ' + (Number(st.account_locked) === 1 ? 'cm557-pill--err' : 'cm557-pill--ok'), Number(st.account_locked) === 1 ? 'BLOCKED' : 'Active'));
          pills.appendChild(el('span', 'cm557-pill cm557-pill--info', st.district || 'Odisha'));
          if (st.assignedMaterialsCount) pills.appendChild(el('span', 'cm557-pill', st.assignedMaterialsCount + ' assigned'));
          if (st.openQueriesCount) pills.appendChild(el('span', 'cm557-pill cm557-pill--warn', st.openQueriesCount + ' open query'));
          row.appendChild(pills);
          listCol.appendChild(row);
        });
      }

      // Right: 4-Panel Student 360° Inspector
      var inspCard = el('section', 'cm557-card');
      if (state.detailLoading) {
        inspCard.appendChild(el('div', 'cm557-empty', 'Loading Student 360° Inspector…'));
      } else if (!state.detail || !state.detail.student) {
        inspCard.appendChild(el('div', 'cm557-empty', 'Select any registered student on the left to open the 4-panel Student 360° Inspector.'));
      } else {
        var st = state.detail.student;
        var prefs = state.detail.preferences || {};
        var mats = Array.isArray(state.detail.materials) ? state.detail.materials : [];
        var posts = Array.isArray(state.detail.posts) ? state.detail.posts : [];
        var inqs = Array.isArray(state.detail.inquiries) ? state.detail.inquiries : [];

        inspCard.appendChild(el('h3', 'cm557-h3', '360° Inspector: ' + (st.full_name || 'Student') + ' (' + st.email + ')'));
        var panels = el('div', 'cm557-panels');

        // PANEL 1: Customize Student Dashboard Preferences & 2-Way AI Blueprint Sync (v561 + v562)
        var bp = state.detail.blueprint || null;
        var docSum = state.detail.docChecklistSummary || { checked: 0, total: 8 };
        var wideSubjects = Array.isArray(state.detail.wideSubjects) ? state.detail.wideSubjects : [];
        var readinessScore = Number(state.detail.readinessScore || 0);
        var activePresetName = state.detail.activePresetName || '';
        var p1 = el('div', 'cm557-panel');
        p1.appendChild(el('strong', '', '1. Student Preferences, Eligibility Profile & AI Blueprint (2-Way Sync to /candidate-hub/)'));

        var profPills = el('div', 'cm557-group');
        profPills.appendChild(el('span', 'cm557-pill ' + (Number(prefs.onboarding_completed) === 1 ? 'cm557-pill--ok' : 'cm557-pill--warn'), Number(prefs.onboarding_completed) === 1 ? '✓ Wizard Done' : 'Wizard Pending'));
        profPills.appendChild(el('span', 'cm557-pill ' + (readinessScore >= 60 ? 'cm557-pill--ok' : 'cm557-pill--info'), 'Readiness: ' + readinessScore + '%'));
        profPills.appendChild(el('span', 'cm557-pill cm557-pill--info', 'Mode: ' + (prefs.workspace_mode || 'balanced')));
        profPills.appendChild(el('span', 'cm557-pill', 'Calibration: ' + (prefs.calibration_level || 'practice')));
        profPills.appendChild(el('span', 'cm557-pill', 'Docs: ' + docSum.checked + '/' + docSum.total));
        if (prefs.age_years) {
          profPills.appendChild(el('span', 'cm557-pill' + (Number(prefs.age_years) < 18 ? ' cm557-pill--warn' : ''), 'Age: ' + prefs.age_years + ' yrs' + (Number(prefs.age_years) < 18 ? ' (Minor Safe)' : '')));
        }
        profPills.appendChild(el('span', 'cm557-pill', (prefs.state_ut || 'Odisha') + ' · ' + (prefs.home_district || prefs.district || st.district || 'Khordha')));
        profPills.appendChild(el('span', 'cm557-pill', 'Category: ' + (prefs.category || 'UR')));
        if (prefs.qualification) profPills.appendChild(el('span', 'cm557-pill', prefs.qualification + (prefs.current_stage ? ' · ' + prefs.current_stage : '')));
        if (activePresetName) profPills.appendChild(el('span', 'cm557-pill cm557-pill--info', 'Preset: ' + activePresetName));
        if (prefs.daily_study_hours) profPills.appendChild(el('span', 'cm557-pill', 'Study: ' + prefs.daily_study_hours + (prefs.study_slot ? ' (' + prefs.study_slot + ')' : '')));
        p1.appendChild(profPills);

        if (wideSubjects.length) {
          var subjRow = el('div', 'cm557-group');
          subjRow.appendChild(el('span', 'cm557-sub', 'Subjects:'));
          wideSubjects.slice(0, 8).forEach(function (sj) {
            subjRow.appendChild(el('span', 'cm557-pill', sj));
          });
          p1.appendChild(subjRow);
        }

        if (bp) {
          var bpBox = el('div', 'cm557-row');
          bpBox.appendChild(el('strong', '', 'AI Blueprint: ' + (bp.hero_title_en || 'Personalized Workspace') + ' (' + (bp.ai_provider || 'deterministic') + ')'));
          if (bp.eligibility_summary_en) bpBox.appendChild(el('span', 'cm557-sub', bp.eligibility_summary_en));
          if (Array.isArray(bp.daily_roadmap) && bp.daily_roadmap.length) {
            var doneCnt = bp.daily_roadmap.filter(function (x) { return Boolean(x.done); }).length;
            bpBox.appendChild(el('span', 'cm557-sub', 'Daily Roadmap Progress: ' + doneCnt + '/' + bp.daily_roadmap.length + ' completed · Top task: ' + (bp.daily_roadmap[0].title_en || '')));
          }
          p1.appendChild(bpBox);
        }

        var pForm = el('form', 'cm557-list');
        pForm.setAttribute('data-cso-native-actions', '1');
        var pg = el('div', 'cm557-grid-2');

        var fTrk = el('div', 'cm557-field');
        fTrk.appendChild(el('label', '', 'Exam Track'));
        var selTrk = el('select', 'cm557-select');
        TRACKS.forEach(function (t) { var o = el('option', '', t); o.value = t; if ((prefs.exam_track || 'OSSC / OSSSC') === t) o.selected = true; selTrk.appendChild(o); });
        fTrk.appendChild(selTrk);

        var fDist = el('div', 'cm557-field');
        fDist.appendChild(el('label', '', 'Home District (30 Odisha Districts)'));
        var selDist = el('select', 'cm557-select');
        DISTRICTS.forEach(function (d) { var o = el('option', '', d); o.value = d; if ((prefs.home_district || prefs.district || st.district || 'Khordha').indexOf(d) >= 0) o.selected = true; selDist.appendChild(o); });
        fDist.appendChild(selDist);

        var fCat = el('div', 'cm557-field');
        fCat.appendChild(el('label', '', 'Reservation Category'));
        var selCat = el('select', 'cm557-select');
        ['UR', 'SEBC', 'OBC', 'SC', 'ST', 'EWS', 'PwBD', 'Women', 'Ex-Serviceman'].forEach(function (c) { var o = el('option', '', c); o.value = c; if ((prefs.category || 'UR') === c) o.selected = true; selCat.appendChild(o); });
        fCat.appendChild(selCat);

        var fMode = el('div', 'cm557-field');
        fMode.appendChild(el('label', '', 'Active Workspace Mode'));
        var selMode = el('select', 'cm557-select');
        [['study', 'Study Mode'], ['balanced', 'Balanced'], ['application', 'Application Mode'], ['career_discovery', 'Career Discovery']].forEach(function (m) { var o = el('option', '', m[1]); o.value = m[0]; if ((prefs.workspace_mode || 'balanced') === m[0]) o.selected = true; selMode.appendChild(o); });
        fMode.appendChild(selMode);

        var fLang = el('div', 'cm557-field');
        fLang.appendChild(el('label', '', 'Language Mode'));
        var selLang = el('select', 'cm557-select');
        [['bilingual', 'EN + ଓଡ଼ିଆ'], ['en', 'English'], ['or', 'ଓଡ଼ିଆ First'], ['bilingual_hi', 'EN + हिन्दी'], ['hi', 'हिन्दी Only']].forEach(function (l) { var o = el('option', '', l[1]); o.value = l[0]; if ((prefs.language_mode || prefs.preferred_lang || 'bilingual') === l[0]) o.selected = true; selLang.appendChild(o); });
        fLang.appendChild(selLang);

        var fCal = el('div', 'cm557-field');
        fCal.appendChild(el('label', '', 'Calibration Level'));
        var selCal = el('select', 'cm557-select');
        [['foundation', 'Foundation'], ['practice', 'Practice'], ['revision', 'Revision']].forEach(function (c) { var o = el('option', '', c[1]); o.value = c[0]; if ((prefs.calibration_level || 'practice') === c[0]) o.selected = true; selCal.appendChild(o); });
        fCal.appendChild(selCal);
        pg.append(fTrk, fDist, fCat, fMode, fLang, fCal);

        var fBan = el('div', 'cm557-field');
        fBan.appendChild(el('label', '', 'Personal Mentor Welcome Banner (Shown Live on Student Dashboard)'));
        var inBan = el('input', 'cm557-input');
        inBan.placeholder = 'e.g., Focus on Odisha GK PYQs & OSSC CGL Mock #2 this week!';
        inBan.value = prefs.mentor_banner || '';
        fBan.appendChild(inBan);

        var prefBtns = el('div', 'cm557-group');
        prefBtns.appendChild(btn('Save Student Preferences', 'cm557-btn--primary cm557-btn--sm', null, { type: 'submit' }));
        prefBtns.appendChild(btn('Reset Preference Wizard', 'cm557-btn--sm', function () {
          apiPost({ action: 'reset_student_onboarding', email: st.email }).then(function () {
            state.notice = 'Reset Preference Wizard for ' + st.email + ' (will re-open on next dashboard visit).';
            selectStudent(st.email);
          }).catch(function (err) { state.error = err.message; paint(); });
        }));
        pForm.append(pg, fBan, prefBtns);
        pForm.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({
            action: 'save_student_preferences',
            email: st.email,
            candidate_id: st.id,
            exam_track: selTrk.value,
            state_ut: prefs.state_ut || 'Odisha',
            district: selDist.value,
            home_district: selDist.value,
            category: selCat.value,
            workspace_mode: selMode.value,
            language_mode: selLang.value,
            preferred_lang: selLang.value === 'or' ? 'or' : (selLang.value === 'hi' ? 'hi' : 'en'),
            calibration_level: selCal.value,
            dashboard_focus: prefs.dashboard_focus || 'overview',
            mentor_banner: inBan.value.trim()
          }).then(function () {
            state.notice = 'Updated live dashboard preferences for ' + st.email + '.';
            selectStudent(st.email);
          }).catch(function (err) { state.error = err.message; paint(); });
        });
        p1.appendChild(pForm);
        panels.appendChild(p1);

        // PANEL 2: Send Direct Study Materials, PDFs & Courses
        var p2 = el('div', 'cm557-panel');
        p2.appendChild(el('strong', '', '2. Send Direct Study Materials, R2 PDFs & Courses (' + mats.length + ' assigned)'));
        var mForm = el('form', 'cm557-list');
        mForm.setAttribute('data-cso-native-actions', '1');
        var mg = el('div', 'cm557-grid-2');

        var selKind = el('select', 'cm557-select');
        [['media_pdf', 'R2 Media PDF / Ebook'], ['study_guide', 'Study Library Guide'], ['lms_course', 'Student LMS Course'], ['lms_test', 'LMS Mock Test']].forEach(function (k) {
          var o = el('option', '', k[1]); o.value = k[0]; selKind.appendChild(o);
        });
        var selPick = el('select', 'cm557-select');
        function populatePick() {
          selPick.replaceChildren();
          var list = selKind.value === 'media_pdf' ? state.catalog.mediaPdfs
            : (selKind.value === 'study_guide' ? state.catalog.studyGuides
              : (selKind.value === 'lms_course' ? state.catalog.lmsCourses : state.catalog.lmsTests));
          var def = el('option', '', list.length ? 'Select from live catalog…' : 'Enter custom title/URL below');
          def.value = '';
          selPick.appendChild(def);
          list.forEach(function (it) {
            var o = el('option', '', it.title);
            o.value = JSON.stringify(it);
            selPick.appendChild(o);
          });
        }
        populatePick();
        selKind.addEventListener('change', populatePick);
        mg.append(selKind, selPick);

        var inMatTitle = el('input', 'cm557-input');
        inMatTitle.placeholder = 'Material / Course Title *';
        var inMatUrl = el('input', 'cm557-input');
        inMatUrl.placeholder = 'URL (/files/... or /study-library/...)';
        selPick.addEventListener('change', function () {
          if (!selPick.value) return;
          try {
            var parsed = JSON.parse(selPick.value);
            inMatTitle.value = parsed.title || '';
            inMatUrl.value = parsed.url || '';
          } catch (_) {}
        });
        var inMatNote = el('input', 'cm557-input');
        inMatNote.placeholder = 'Mentor note (optional)';
        mForm.append(mg, inMatTitle, inMatUrl, inMatNote, btn('+ Assign Directly to Student Dashboard', 'cm557-btn--ok cm557-btn--sm', null, { type: 'submit' }));
        mForm.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!inMatTitle.value.trim()) return;
          apiPost({
            action: 'assign_direct_material',
            email: st.email,
            candidate_id: st.id,
            item_kind: selKind.value,
            title: inMatTitle.value.trim(),
            url: inMatUrl.value.trim(),
            note: inMatNote.value.trim()
          }).then(function () {
            state.notice = 'Assigned "' + inMatTitle.value.trim() + '" directly to ' + st.email + '.';
            selectStudent(st.email);
          }).catch(function (err) { state.error = err.message; paint(); });
        });
        p2.appendChild(mForm);

        mats.forEach(function (m) {
          var mr = el('div', 'cm557-group');
          mr.appendChild(el('span', 'cm557-pill cm557-pill--info', m.item_kind));
          mr.appendChild(el('span', '', m.title));
          mr.appendChild(btn('Remove', 'cm557-btn--danger cm557-btn--sm', function () {
            apiPost({ action: 'remove_direct_material', id: m.id }).then(function () { selectStudent(st.email); });
          }));
          p2.appendChild(mr);
        });
        panels.appendChild(p2);

        // PANEL 3: Block & Account Security Controls
        var p3 = el('div', 'cm557-panel');
        p3.appendChild(el('strong', '', '3. Block & Account Security Controls (DPDP Compliant · Zero Password Hash Exposure)'));
        if (state.resetPins[st.email]) {
          p3.appendChild(el('code', 'cm557-code', '1-Time 6-Digit Password Reset PIN (15 min): ' + state.resetPins[st.email]));
        }
        var sActs = el('div', 'cm557-group');
        sActs.appendChild(btn(Number(st.account_locked) === 1 ? 'Unlock Account' : 'Block / Suspend Account', (Number(st.account_locked) === 1 ? 'cm557-btn--ok' : 'cm557-btn--danger') + ' cm557-btn--sm', function () {
          apiPost({ action: 'toggle_block_student', email: st.email }).then(function () {
            state.notice = 'Updated block/suspend status for ' + st.email + '.';
            loadAll();
          }).catch(function (err) { state.error = err.message; paint(); });
        }));
        if (Number(st.email_verified) !== 1) {
          sActs.appendChild(btn('Verify Email', 'cm557-btn--ok cm557-btn--sm', function () {
            apiPost({ action: 'verify_student_email', email: st.email }).then(function () {
              state.notice = 'Verified email for ' + st.email + '.';
              loadAll();
            }).catch(function (err) { state.error = err.message; paint(); });
          }));
        }
        sActs.appendChild(btn('Generate 1-Time Password Reset PIN', 'cm557-btn--info cm557-btn--sm', function () {
          apiPost({ action: 'generate_reset_pin', email: st.email }).then(function (res) {
            state.resetPins[st.email] = res.resetPin;
            state.notice = 'Generated 15-min Password Reset PIN for ' + st.email + '.';
            paint();
          }).catch(function (err) { state.error = err.message; paint(); });
        }));
        sActs.appendChild(btn('Force Logout All Devices', 'cm557-btn--warn cm557-btn--sm', function () {
          apiPost({ action: 'force_logout_student', email: st.email }).then(function (res) {
            state.notice = 'Revoked ' + (res.revoked || 0) + ' active session(s) for ' + st.email + '.';
            paint();
          }).catch(function (err) { state.error = err.message; paint(); });
        }));
        sActs.appendChild(btn('DPDP Export JSON', 'cm557-btn--sm', function () {
          apiPost({ action: 'export_student_dpdp', email: st.email }).then(function (res) {
            var blob = new Blob([JSON.stringify(res.payload, null, 2)], { type: 'application/json;charset=utf-8' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = res.filename || 'dpdp-export.json';
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
          }).catch(function (err) { state.error = err.message; paint(); });
        }));
        p3.appendChild(sActs);
        panels.appendChild(p3);

        // PANEL 4: Approve Student Content & Solve Queries Directly
        var p4 = el('div', 'cm557-panel');
        p4.appendChild(el('strong', '', '4. Approve Student Content & Solve Queries Directly (CSO-Q* Doubts & CSO-G* Grievances)'));
        var combined = posts.map(function (p) { return { kind: 'post', id: p.id, title: p.title_en || 'Community Doubt', body: p.body_en || '', status: p.status || 'pending', reply: p.official_reply || '' }; })
          .concat(inqs.map(function (q) { return { kind: 'inquiry', id: q.id, title: (q.tracking_code ? q.tracking_code + ' · ' : '') + (q.subject || 'Grievance'), body: q.message || '', status: q.status || 'open', reply: q.response_text || '' }; }));

        if (!combined.length) {
          p4.appendChild(el('div', 'cm557-muted', 'No CSO-Q* doubts or CSO-G* grievances submitted by this student yet.'));
        } else {
          combined.forEach(function (qItem) {
            var qb = el('div', 'cm557-row');
            qb.appendChild(el('strong', '', qItem.title + ' [' + qItem.status + ']'));
            if (qItem.body) qb.appendChild(el('div', 'cm557-muted', qItem.body.slice(0, 220)));
            var repIn = el('textarea', 'cm557-textarea');
            repIn.rows = 2;
            repIn.placeholder = 'Official solution or verified mentor reply…';
            repIn.value = state.replyDrafts[qItem.id] !== undefined ? state.replyDrafts[qItem.id] : qItem.reply;
            repIn.addEventListener('input', function () { state.replyDrafts[qItem.id] = repIn.value; });
            qb.appendChild(repIn);

            var qActs = el('div', 'cm557-group');
            qActs.appendChild(btn('✦ Draft Verified Reply ($0 AI)', 'cm557-btn--ai cm557-btn--sm', function () {
              apiPost({ action: 'ai_draft_student_reply', question: qItem.title + '\n' + qItem.body }).then(function (res) {
                state.replyDrafts[qItem.id] = res.reply;
                paint();
              }).catch(function (err) { state.error = err.message; paint(); });
            }));
            qActs.appendChild(btn('Approve & Publish', 'cm557-btn--ok cm557-btn--sm', function () {
              apiPost({ action: 'moderate_student_query', kind: qItem.kind, id: qItem.id, decision: 'approve', reply: repIn.value.trim() }).then(function () {
                state.notice = 'Approved & published student submission.';
                selectStudent(st.email);
              });
            }));
            qActs.appendChild(btn('Post Official Solution & Resolve', 'cm557-btn--primary cm557-btn--sm', function () {
              apiPost({ action: 'moderate_student_query', kind: qItem.kind, id: qItem.id, decision: 'resolve', reply: repIn.value.trim() }).then(function () {
                state.notice = 'Posted official solution & resolved query.';
                selectStudent(st.email);
              });
            }));
            qActs.appendChild(btn('Reject / Hide', 'cm557-btn--danger cm557-btn--sm', function () {
              apiPost({ action: 'moderate_student_query', kind: qItem.kind, id: qItem.id, decision: 'reject' }).then(function () {
                state.notice = 'Rejected / hidden student item.';
                selectStudent(st.email);
              });
            }));
            qb.appendChild(qActs);
            p4.appendChild(qb);
          });
        }
        panels.appendChild(p4);
        inspCard.appendChild(panels);
      }

      split.append(listCol, inspCard);
      wrap.appendChild(split);
      container.appendChild(wrap);
    }

    loadAll();
  }

  window.CSOCandidateManagerV557 = { render: render };
})();

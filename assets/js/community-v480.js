/**
 * v480 Community & Citizen Desk — Strict CSP (DOM APIs only, zero inline styling).
 * Powers all 7 flat community routes:
 *   /community/ | /community/join | /community/ask-doubt | /community/exam-reviews
 *   /community/success-stories | /community/report-correction | /community/channels
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var DISTRICTS = [
    ['angul', 'Angul'], ['balangir', 'Balangir'], ['balasore', 'Balasore'], ['bargarh', 'Bargarh'],
    ['bhadrak', 'Bhadrak'], ['boudh', 'Boudh'], ['cuttack', 'Cuttack'], ['deogarh', 'Deogarh'],
    ['dhenkanal', 'Dhenkanal'], ['gajapati', 'Gajapati'], ['ganjam', 'Ganjam'], ['jagatsinghpur', 'Jagatsinghpur'],
    ['jajpur', 'Jajpur'], ['jharsuguda', 'Jharsuguda'], ['kalahandi', 'Kalahandi'], ['kandhamal', 'Kandhamal'],
    ['kendrapara', 'Kendrapara'], ['kendujhar', 'Kendujhar'], ['khordha', 'Khordha'], ['koraput', 'Koraput'],
    ['malkangiri', 'Malkangiri'], ['mayurbhanj', 'Mayurbhanj'], ['nabarangpur', 'Nabarangpur'], ['nayagarh', 'Nayagarh'],
    ['nuapada', 'Nuapada'], ['puri', 'Puri'], ['rayagada', 'Rayagada'], ['sambalpur', 'Sambalpur'],
    ['subarnapur', 'Subarnapur'], ['sundargarh', 'Sundargarh']
  ];

  var EXAMS = [
    ['', 'All Exams'],
    ['OSSSC-CRE', 'OSSSC Combined (RI/ARI/AMIN/Forest)'],
    ['OSSC-CGL', 'OSSC CGL / CHSL'],
    ['OPSC-OAS', 'OPSC OCS / OAS / ASO'],
    ['OTET-OSSTET', 'OTET / OSSTET / LTR / JT'],
    ['ODISHA-POLICE', 'Odisha Police SI / Constable'],
    ['RAILWAY-SSC', 'Railway / SSC / Banking'],
    ['GENERAL', 'General Odisha Citizens / Schemes']
  ];

  var TICKETS_Q_KEY = 'cso_v480_tickets_q';
  var TICKETS_R_KEY = 'cso_v480_tickets_r';
  var TICKETS_ALL_KEY = 'cso_v551_tickets_all';
  var SAVED_THREADS_KEY = 'cso_v551_saved_threads';
  var VOTED_POLLS_KEY = 'cso_v551_voted_polls';
  var ERASURE_KEY = 'cso_v480_erasure_token';
  var MEMBER_META_KEY = 'cso_v480_member_meta';

  function loadSavedThreads() {
    return loadList(SAVED_THREADS_KEY);
  }
  function isThreadSaved(id) {
    return loadSavedThreads().indexOf(String(id || '')) >= 0;
  }
  function toggleSavedThread(id) {
    var s = String(id || '');
    if (!s) return false;
    var arr = loadSavedThreads();
    var idx = arr.indexOf(s);
    var saved = false;
    if (idx >= 0) { arr.splice(idx, 1); saved = false; }
    else { arr.unshift(s); saved = true; }
    try { localStorage.setItem(SAVED_THREADS_KEY, JSON.stringify(arr.slice(0, 40))); } catch (_) {}
    return saved;
  }
  function loadVotedPolls() {
    try { return JSON.parse(localStorage.getItem(VOTED_POLLS_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function markPollVoted(pollId, choice) {
    var map = loadVotedPolls();
    map[pollId] = choice;
    try { localStorage.setItem(VOTED_POLLS_KEY, JSON.stringify(map)); } catch (_) {}
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function qp(name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (_) { return ''; }
  }

  function loadList(key) {
    try {
      var arr = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function saveTicket(key, code) {
    if (!code) return;
    var arr = loadList(key).filter(function (c) { return c !== code; });
    arr.unshift(code);
    try { localStorage.setItem(key, JSON.stringify(arr.slice(0, 15))); } catch (_) {}
  }

  function hasPiiWarning(str) {
    var s = String(str || '');
    return /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b|\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s);
  }

  function districtLabel(slug) {
    var s = String(slug || '').toLowerCase();
    for (var i = 0; i < DISTRICTS.length; i += 1) {
      if (DISTRICTS[i][0] === s) return DISTRICTS[i][1];
    }
    return slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Odisha';
  }

  function buildDistrictSelect(id, includeAll, initial) {
    var sel = el('select', 'cm-select');
    if (id) sel.id = id;
    if (includeAll) {
      var o0 = el('option', '', 'All 30 Districts');
      o0.value = '';
      sel.appendChild(o0);
    }
    DISTRICTS.forEach(function (d) {
      var o = el('option', '', d[1]);
      o.value = d[0];
      if (initial && initial.toLowerCase() === d[0]) o.selected = true;
      sel.appendChild(o);
    });
    return sel;
  }

  function buildExamSelect(id, includeAll, initial) {
    var sel = el('select', 'cm-select');
    if (id) sel.id = id;
    EXAMS.forEach(function (ex, idx) {
      if (!includeAll && idx === 0) return;
      var o = el('option', '', ex[1]);
      o.value = ex[0];
      if (initial && initial.toUpperCase() === ex[0].toUpperCase()) o.selected = true;
      sel.appendChild(o);
    });
    return sel;
  }

  function copyText(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = '✓ Copied';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      done();
    }
  }

  function showMsg(box, text, ok) {
    box.hidden = false;
    box.className = 'cm-status-msg ' + (ok ? 'cm-status-msg--ok' : 'cm-status-msg--err');
    box.textContent = text;
  }

  function renderPostCard(post) {
    var card = el('article', 'cm-card');
    var badges = el('div', 'cm-badges');
    if (post.is_pinned) badges.appendChild(el('span', 'cm-badge cm-badge--pin', '📌 Pinned'));
    var typeLabels = { doubt: '❓ Doubt / Q&A', review: '📊 CBT Shift Review', story: '🏆 Success Story', logistics: '🚌 Center Logistics' };
    badges.appendChild(el('span', 'cm-badge', typeLabels[post.post_type] || '💬 Post'));
    if (post.exam_tag) badges.appendChild(el('span', 'cm-badge', post.exam_tag));
    if (post.district_slug) badges.appendChild(el('span', 'cm-badge', '📍 ' + districtLabel(post.district_slug)));
    if (post.lang === 'or') badges.appendChild(el('span', 'cm-badge', 'ଓଡ଼ିଆ'));
    if (post.is_district_helper) {
      badges.appendChild(el('span', 'cm-badge cm-badge--helper', '✓ Verified District Helper — ' + (post.helper_district || districtLabel(post.district_slug))));
    }
    if (post.ticket_code) badges.appendChild(el('span', 'cm-badge cm-badge--ticket', post.ticket_code));
    card.appendChild(badges);

    card.appendChild(el('h3', '', post.title || 'Community Post'));

    if (post.post_type === 'review' && (post.shift_label || post.good_attempts || post.category_code)) {
      var rBadges = el('div', 'cm-badges');
      if (post.exam_date) rBadges.appendChild(el('span', 'cm-badge', '📅 ' + post.exam_date));
      if (post.shift_label) rBadges.appendChild(el('span', 'cm-badge', '🕒 ' + post.shift_label));
      if (post.category_code) rBadges.appendChild(el('span', 'cm-badge', 'Category: ' + post.category_code));
      if (post.toughest_section) rBadges.appendChild(el('span', 'cm-badge', 'Toughest: ' + post.toughest_section));
      if (post.good_attempts) rBadges.appendChild(el('span', 'cm-badge cm-badge--helper', 'Net Attempts: ' + post.good_attempts));
      if (post.difficulty_rating) rBadges.appendChild(el('span', 'cm-badge', 'Difficulty: ' + post.difficulty_rating + '/5'));
      card.appendChild(rBadges);
    }

    card.appendChild(el('div', 'cm-post-body', post.body || ''));

    var officialEn = post.mentor_reply_en || post.admin_reply || '';
    var officialOr = post.mentor_reply_or || '';
    if (officialEn || officialOr) {
      var rep = el('div', 'cm-official-reply');
      rep.appendChild(el('div', 'cm-official-reply__head', '✓ Verified Editorial Answer · ' + (post.mentor_badge || post.replied_by || 'CSOdisha Verified Mentor')));
      if (officialEn) rep.appendChild(el('div', '', officialEn));
      if (officialOr) {
        var orDiv = el('div', 'cm-official-reply__or', officialOr);
        orDiv.setAttribute('lang', 'or');
        rep.appendChild(orDiv);
      }
      card.appendChild(rep);
    }

    if (Array.isArray(post.replies) && post.replies.length) {
      var repWrap = el('div', 'cm-replies');
      post.replies.forEach(function (r) {
        var ri = el('div', 'cm-reply-item');
        ri.appendChild(el('strong', '', (r.is_official ? '✓ ' : '') + (r.author_name || 'Aspirant')));
        ri.appendChild(el('span', '', r.body || ''));
        repWrap.appendChild(ri);
      });
      card.appendChild(repWrap);
    }

    var foot = el('div', 'cm-post-foot');
    foot.appendChild(el('span', 'cm-help', 'Posted by ' + (post.author_name || 'Odisha Aspirant') + (post.created_at ? ' · ' + String(post.created_at).slice(0, 10) : '')));

    var actions = el('div', 'cm-post-actions');
    var upBtn = el('button', 'jv-btn', '👍 Helpful (' + Number(post.upvotes || 0) + ')');
    upBtn.type = 'button';
    upBtn.addEventListener('click', function () {
      upBtn.disabled = true;
      fetch('/api/public/community/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: post.id })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok) upBtn.textContent = '👍 Helpful (' + d.upvotes + ')';
        else upBtn.disabled = false;
      }).catch(function () { upBtn.disabled = false; });
    });

    var repToggle = el('button', 'jv-btn', '💬 Submit Your Answer / Tip');
    repToggle.type = 'button';

    var saveBtn = el('button', 'jv-btn cm-save-btn' + (isThreadSaved(post.id) ? ' is-saved' : ''), isThreadSaved(post.id) ? '★ Saved' : '☆ Save');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      var on = toggleSavedThread(post.id);
      saveBtn.classList.toggle('is-saved', on);
      saveBtn.textContent = on ? '★ Saved' : '☆ Save';
    });

    actions.append(upBtn, repToggle, saveBtn);
    if (post.slug || post.ticket_code) {
      var threadLink = el('a', 'jv-btn', 'Open Q&A →');
      threadLink.href = '/community/q/' + encodeURIComponent(post.slug || post.ticket_code) + '/';
      actions.appendChild(threadLink);
    }
    foot.appendChild(actions);
    card.appendChild(foot);

    var repForm = el('form', 'cm-form');
    repForm.hidden = true;
    var rName = el('input', 'cm-input'); rName.type = 'text'; rName.placeholder = 'Your Name (optional)'; rName.maxLength = 60;
    var rBody = el('textarea', 'cm-textarea'); rBody.placeholder = 'Share a helpful answer or verified tip (no phone numbers)...'; rBody.required = true;
    var rSubmit = el('button', 'jv-btn jv-btn--primary', 'Submit Reply for Moderation'); rSubmit.type = 'submit';
    var rMsg = el('div', 'cm-status-msg'); rMsg.hidden = true;
    repForm.append(rName, rBody, rSubmit, rMsg);
    repToggle.addEventListener('click', function () { repForm.hidden = !repForm.hidden; });
    repForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      rSubmit.disabled = true;
      fetch('/api/public/community/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: post.id, author_name: rName.value.trim() || 'Odisha Aspirant', body: rBody.value.trim() })
      }).then(function (r) { return r.json(); }).then(function (d) {
        rSubmit.disabled = false;
        if (d && d.ok) {
          showMsg(rMsg, d.message || 'Reply submitted for moderation.', true);
          rBody.value = '';
        } else {
          showMsg(rMsg, (d && d.error) || 'Could not submit reply.', false);
        }
      }).catch(function () { rSubmit.disabled = false; showMsg(rMsg, 'Network error. Please retry.', false); });
    });
    card.appendChild(repForm);
    return card;
  }

  function renderTicketStrip(host, storageKey, prefixLabel, placeholderCode) {
    var strip = el('section', 'cm-ticket-strip');
    strip.setAttribute('aria-label', 'Zero-Login Submission Tracking Strip');
    strip.appendChild(el('h3', '', '🎫 Zero-Login Ticket Status Tracker (' + prefixLabel + ')'));
    strip.appendChild(el('p', 'cm-help', 'No account required. Your submitted ticket IDs are stored only in this browser and polled safely without exposing any personal contact info.'));

    var lookupRow = el('div', 'cm-filters');
    var codeIn = el('input', 'cm-input');
    codeIn.type = 'text';
    codeIn.placeholder = 'Enter Ticket ID (e.g., ' + placeholderCode + ')';
    var addBtn = el('button', 'jv-btn jv-btn--primary', 'Track Ticket');
    addBtn.type = 'button';
    var refBtn = el('button', 'jv-btn', '↻ Refresh Status');
    refBtn.type = 'button';
    lookupRow.append(codeIn, addBtn, refBtn);
    strip.appendChild(lookupRow);

    var listBox = el('div', 'cm-ticket-list');
    strip.appendChild(listBox);

    function poll() {
      var codes = loadList(storageKey);
      listBox.replaceChildren();
      if (!codes.length) {
        listBox.appendChild(el('p', 'cm-help', 'No saved tickets in this browser yet. Submit above or paste a Ticket ID to track status.'));
        return;
      }
      listBox.appendChild(el('p', 'cm-help', 'Checking status for ' + codes.length + ' ticket(s)...'));
      fetch('/api/public/community/tickets?codes=' + encodeURIComponent(codes.join(',')))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          listBox.replaceChildren();
          var found = (d && d.tickets) || [];
          var map = {};
          found.forEach(function (t) { map[t.ticket_code] = t; });
          codes.forEach(function (c) {
            var t = map[c];
            var row = el('div', 'cm-ticket-row');
            var left = el('div', '');
            left.appendChild(el('span', 'cm-badge cm-badge--ticket', c));
            left.appendChild(el('span', '', ' ' + (t ? (t.title || t.kind || 'Submitted') : 'Queued / Not found')));
            var stText = t ? String(t.status || 'pending').toUpperCase() : 'UNKNOWN';
            var stCls = (stText === 'APPROVED' || stText === 'RESOLVED') ? 'cm-badge cm-badge--helper' : 'cm-badge';
            row.append(left, el('span', stCls, stText));
            if (t && t.admin_note) row.appendChild(el('div', 'cm-help', 'Note: ' + t.admin_note));
            listBox.appendChild(row);
          });
        })
        .catch(function () {
          listBox.replaceChildren(el('p', 'cm-help', 'Could not refresh ticket status right now.'));
        });
    }

    addBtn.addEventListener('click', function () {
      var v = codeIn.value.trim().toUpperCase();
      if (/^CSO-[QRG][A-Z0-9-]{4,14}$/.test(v)) {
        saveTicket(storageKey, v);
        codeIn.value = '';
        poll();
      }
    });
    refBtn.addEventListener('click', poll);
    host.appendChild(strip);
    poll();
    return { refresh: poll };
  }

  function renderLiveCbtPollsSection(polls) {
    var sec = el('section', 'cm-card cm-card--accent');
    sec.setAttribute('aria-label', 'Live CBT Shift Polls');
    sec.appendChild(el('h2', '', '📊 Live CBT Shift Difficulty Polls — Vote & Compare'));
    var grid = el('div', 'cm-grid--3');
    var votedMap = loadVotedPolls();
    (polls || []).forEach(function (pl) {
      var card = el('article', 'cm-poll-card');
      var top = el('div', 'cm-badges');
      top.appendChild(el('span', 'cm-badge cm-badge--helper', pl.exam_slug || 'CBT'));
      if (pl.exam_date) top.appendChild(el('span', 'cm-badge', pl.exam_date));
      if (pl.good_attempts_range) top.appendChild(el('span', 'cm-badge', 'Good: ' + pl.good_attempts_range));
      card.appendChild(top);
      card.appendChild(el('h3', '', pl.exam_title + ' — ' + pl.shift_label));

      var barsBox = el('div', 'cm-poll-bars');
      var msgEl = el('div', 'cm-help', pl.mentor_takeaway || 'Tap your difficulty rating to update live shift stats.');
      var voteRow = el('div', 'cm-poll-votes');

      function drawBars(st) {
        barsBox.replaceChildren();
        [
          ['Easy', st.easy_pct + '% (' + st.easy_votes + ')', st.easy_pct],
          ['Moderate', st.moderate_pct + '% (' + st.moderate_votes + ')', st.moderate_pct],
          ['Lengthy / Hard', st.hard_pct + '% (' + st.hard_votes + ')', st.hard_pct]
        ].forEach(function (r) {
          var row = el('div', 'cm-bar-row');
          var hd = el('div', 'cm-bar-head');
          hd.append(el('span', '', r[0]), el('span', '', r[1]));
          var pr = el('progress', 'cm-meter');
          pr.max = 100;
          pr.value = Math.min(100, Math.max(0, Number(r[2] || 0)));
          row.append(hd, pr);
          barsBox.appendChild(row);
        });
      }
      drawBars(pl);

      var curVoted = votedMap[pl.id] || '';
      [['easy', 'Easy'], ['moderate', 'Moderate'], ['hard', 'Lengthy / Hard']].forEach(function (opt) {
        var b = el('button', 'jv-btn' + (curVoted === opt[0] ? ' jv-btn--primary' : ''), (curVoted === opt[0] ? '✓ ' : '') + opt[1]);
        b.type = 'button';
        if (curVoted) b.disabled = true;
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(voteRow.querySelectorAll('button'), function (x) { x.disabled = true; });
          fetch('/api/public/community/poll-vote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ poll_id: pl.id, choice: opt[0] })
          }).then(function (r) { return r.json(); }).then(function (d) {
            if (d && d.ok) {
              markPollVoted(pl.id, opt[0]);
              drawBars(d);
              b.classList.add('jv-btn--primary');
              b.textContent = '✓ ' + opt[1];
              msgEl.textContent = '✓ Vote recorded! Total votes: ' + d.total_votes;
            }
          }).catch(function () {});
        });
        voteRow.appendChild(b);
      });

      card.append(barsBox, voteRow, msgEl);
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    return sec;
  }

  // 1. /community/ — Interactive Q&A Hub, Submission Drawer, Live CBT Polls, CSO-Q*/G* Tracker & Channels
  function mountHub(host, liveData) {
    var savedOnly = false;
    var actionRow = el('div', 'cm-hub-actions');
    var leftActs = el('div', 'cm-post-actions');
    var drawerToggle = el('button', 'jv-btn jv-btn--primary', '＋ Ask a Doubt / Share CBT Shift Review / Report Dead Link');
    drawerToggle.type = 'button';
    var savedToggle = el('button', 'jv-btn', '★ Saved Threads (' + loadSavedThreads().length + ')');
    savedToggle.type = 'button';
    leftActs.append(drawerToggle, savedToggle);
    actionRow.appendChild(leftActs);
    host.appendChild(actionRow);

    // Interactive 3-Mode Submission Drawer (Doubt / CBT Review / Dead Link) with PII guard
    var drawer = el('section', 'cm-drawer');
    drawer.hidden = true;
    drawer.setAttribute('aria-label', 'Ask a Doubt, Share CBT Review, or Report Dead Link');
    var dMode = 'doubt';
    var dTabs = el('div', 'cm-drawer-tabs');
    var dFormHost = el('div', '');
    drawer.append(dTabs, dFormHost);
    host.appendChild(drawer);

    var trackerApi = null;

    function renderDrawerForm() {
      dTabs.replaceChildren();
      [
        ['doubt', '❓ Ask a Doubt (CSO-Q*)'],
        ['review', '📊 Share CBT Shift Review'],
        ['report', '🚩 Report Dead Link / Correction']
      ].forEach(function (pair) {
        var tb = el('button', 'jv-btn' + (dMode === pair[0] ? ' jv-btn--primary' : ''), pair[1]);
        tb.type = 'button';
        tb.addEventListener('click', function () { dMode = pair[0]; renderDrawerForm(); });
        dTabs.appendChild(tb);
      });

      dFormHost.replaceChildren();
      var form = el('form', 'cm-form');
      var msg = el('div', 'cm-status-msg'); msg.hidden = true;
      var piiWarn = el('div', 'cm-card cm-card--warn'); piiWarn.hidden = true;
      piiWarn.textContent = '⚠️ Privacy Guard: Phone numbers, Aadhaar IDs, or email addresses detected — they are automatically redacted before moderation.';

      if (dMode === 'report') {
        var fUrl = el('input', 'cm-input'); fUrl.type = 'text'; fUrl.placeholder = 'Page URL or broken link path (e.g., /jobs/ossc-cgl/)';
        var fIssue = el('select', 'cm-select');
        [['broken-link', '🔗 Broken Official PDF / Portal Link'], ['outdated-date', '📅 Outdated Deadline / Exam Date'], ['wrong-eligibility', '📋 Eligibility / Fee Correction']].forEach(function (o) { fIssue.appendChild(new Option(o[1], o[0])); });
        var fDet = el('textarea', 'cm-textarea'); fDet.required = true; fDet.placeholder = 'Describe the broken link or correction with official .gov.in notice reference...';
        fDet.addEventListener('input', function () { piiWarn.hidden = !hasPiiWarning(fDet.value); });
        var subBtn = el('button', 'jv-btn jv-btn--primary', 'Submit Dead Link / Correction'); subBtn.type = 'submit';
        form.append(fUrl, fIssue, fDet, piiWarn, subBtn, msg);
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          subBtn.disabled = true;
          fetch('/api/public/community/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page_url: fUrl.value.trim(), issue_type: fIssue.value, details: fDet.value.trim() })
          }).then(function (r) { return r.json(); }).then(function (d) {
            subBtn.disabled = false;
            if (d && d.ok) {
              saveTicket(TICKETS_ALL_KEY, d.ticket_code);
              saveTicket(TICKETS_R_KEY, d.ticket_code);
              showMsg(msg, '✓ Logged! Reference ID: ' + d.ticket_code + ' — track live status below.', true);
              fDet.value = '';
              if (trackerApi) trackerApi.refresh();
            } else {
              showMsg(msg, (d && d.error) || 'Could not log report.', false);
            }
          }).catch(function () { subBtn.disabled = false; showMsg(msg, 'Network error.', false); });
        });
      } else {
        var r1 = el('div', 'cm-form-row--3');
        var fExam = buildExamSelect('cmDrExam', false, dMode === 'review' ? 'OSSC-CGL' : 'OSSSC-CRE');
        var fDist = buildDistrictSelect('cmDrDist', false, 'khordha');
        var fAuthor = el('input', 'cm-input'); fAuthor.type = 'text'; fAuthor.placeholder = 'Your Name / Nickname (optional)';
        r1.append(fExam, fDist, fAuthor);

        var fShift = null, fAttempts = null;
        if (dMode === 'review') {
          var rRev = el('div', 'cm-form-row');
          fShift = el('select', 'cm-select');
          ['Shift 1 (Morning)', 'Shift 2 (Afternoon)', 'Shift 3 (Evening)'].forEach(function (s) { fShift.appendChild(new Option(s, s)); });
          fAttempts = el('input', 'cm-input'); fAttempts.type = 'number'; fAttempts.min = '1'; fAttempts.max = '250'; fAttempts.placeholder = 'Good Attempts (e.g., 88)';
          rRev.append(fShift, fAttempts);
          form.appendChild(rRev);
        }

        var fTitle = el('input', 'cm-input'); fTitle.type = 'text'; fTitle.required = true;
        fTitle.placeholder = dMode === 'review' ? 'Shift Review Headline (e.g., OSSC CGL Shift 1: DI lengthy, Computer easy)' : 'One-line Exam Doubt (e.g., OSSSC CRE SEBC certificate validity?)';
        var fBody = el('textarea', 'cm-textarea'); fBody.required = true;
        fBody.placeholder = 'Write details here (never share phone numbers, Aadhaar, or roll numbers)...';
        var chk = function () { piiWarn.hidden = !(hasPiiWarning(fTitle.value) || hasPiiWarning(fBody.value) || hasPiiWarning(fAuthor.value)); };
        [fTitle, fBody, fAuthor].forEach(function (x) { x.addEventListener('input', chk); });
        var subB = el('button', 'jv-btn jv-btn--primary', dMode === 'review' ? 'Submit CBT Shift Review' : 'Submit Doubt for Verified Answer'); subB.type = 'submit';
        form.append(r1, fTitle, fBody, piiWarn, subB, msg);
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          subB.disabled = true;
          fetch('/api/public/community/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              post_type: dMode,
              exam_tag: fExam.value,
              district_slug: fDist.value,
              author_name: fAuthor.value.trim() || 'Odisha Aspirant',
              title: fTitle.value.trim(),
              body: fBody.value.trim(),
              shift_label: fShift ? fShift.value : '',
              good_attempts: fAttempts ? Number(fAttempts.value || 0) : 0
            })
          }).then(function (r) { return r.json(); }).then(function (d) {
            subB.disabled = false;
            if (d && d.ok) {
              saveTicket(TICKETS_ALL_KEY, d.ticket_code);
              saveTicket(TICKETS_Q_KEY, d.ticket_code);
              showMsg(msg, '✓ Submitted! Reference ID: ' + d.ticket_code + (d.pii_scrubbed ? ' (PII masked automatically)' : '') + ' — tracked below.', true);
              fTitle.value = ''; fBody.value = ''; piiWarn.hidden = true;
              if (trackerApi) trackerApi.refresh();
            } else {
              showMsg(msg, (d && d.error) || 'Could not submit.', false);
            }
          }).catch(function () { subB.disabled = false; showMsg(msg, 'Network error.', false); });
        });
      }
      dFormHost.appendChild(form);
    }

    drawerToggle.addEventListener('click', function () {
      drawer.hidden = !drawer.hidden;
      if (!drawer.hidden) renderDrawerForm();
    });

    // Live CBT Shift Polls strip when available
    if (liveData && Array.isArray(liveData.cbtPolls) && liveData.cbtPolls.length) {
      host.appendChild(renderLiveCbtPollsSection(liveData.cbtPolls.slice(0, 3)));
    }

    var filters = el('div', 'cm-filters');
    var typeSel = el('select', 'cm-select');
    [['', 'All Post Types'], ['doubt', '❓ Doubts & Q&A'], ['review', '📊 Exam Reviews'], ['story', '🏆 Success Stories'], ['logistics', '🚌 Center Logistics']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0];
      if (qp('type').toLowerCase() === x[0]) o.selected = true;
      typeSel.appendChild(o);
    });
    var langSel = el('select', 'cm-select');
    [['', 'All Languages (EN + ଓଡ଼ିଆ)'], ['en', 'English'], ['or', 'ଓଡ଼ିଆ (Odia)']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0];
      if (qp('lang').toLowerCase() === x[0]) o.selected = true;
      langSel.appendChild(o);
    });
    var examSel = buildExamSelect('cmHubExam', true, qp('exam'));
    var distSel = buildDistrictSelect('cmHubDist', true, qp('district'));
    var qIn = el('input', 'cm-input'); qIn.type = 'search'; qIn.placeholder = 'Search OSSC, OSSSC, OPSC, certificate, center...'; qIn.value = qp('q');
    filters.append(typeSel, langSel, examSel, distSel, qIn);
    host.appendChild(filters);

    var feed = el('div', 'cm-grid');
    host.appendChild(feed);

    function load() {
      var params = new URLSearchParams();
      if (typeSel.value) params.set('type', typeSel.value);
      if (langSel.value) params.set('lang', langSel.value);
      if (examSel.value) params.set('exam', examSel.value);
      if (distSel.value) params.set('district', distSel.value);
      if (qIn.value.trim()) params.set('q', qIn.value.trim());
      feed.replaceChildren(el('div', 'cm-card', 'Loading verified community posts...'));
      fetch('/api/public/community/posts?' + params.toString())
        .then(function (r) { return r.json(); })
        .then(function (d) {
          feed.replaceChildren();
          var items = (d && d.posts) || [];
          if (savedOnly) {
            var savedSet = loadSavedThreads();
            items = items.filter(function (p) { return savedSet.indexOf(String(p.id)) >= 0; });
          }
          savedToggle.textContent = (savedOnly ? '★ Showing Saved (' : '★ Saved Threads (') + loadSavedThreads().length + ')';
          if (!items.length) {
            var empty = el('div', 'cm-card');
            empty.appendChild(el('h3', '', savedOnly ? 'No saved threads yet' : 'No matching discussions yet'));
            empty.appendChild(el('p', '', savedOnly ? 'Tap "☆ Save" on any verified Q&A card to bookmark it in this browser.' : 'Be the first Odisha aspirant to ask a doubt or share a verified tip for this filter.'));
            var askBtn = el('button', 'jv-btn jv-btn--primary', '❓ Ask a Doubt / Post Now');
            askBtn.type = 'button';
            askBtn.addEventListener('click', function () { drawer.hidden = false; dMode = 'doubt'; renderDrawerForm(); drawer.scrollIntoView({ behavior: 'smooth' }); });
            empty.appendChild(askBtn);
            feed.appendChild(empty);
            return;
          }
          items.forEach(function (p) { feed.appendChild(renderPostCard(p)); });
        })
        .catch(function () {
          feed.replaceChildren(el('div', 'cm-card', 'Unable to load community feed right now. Please refresh.'));
        });
    }

    savedToggle.addEventListener('click', function () {
      savedOnly = !savedOnly;
      savedToggle.classList.toggle('jv-btn--primary', savedOnly);
      load();
    });

    // Track My CSO-Q* / CSO-G* / CSO-R* Status Lookup Box right on /community/
    trackerApi = renderTicketStrip(host, TICKETS_ALL_KEY, 'Track My CSO-Q* / CSO-G* / CSO-R* Status', 'CSO-Q55101 or CSO-G1001');

    // Verified Official Channels Cards Strip right on /community/
    if (liveData && Array.isArray(liveData.channels) && liveData.channels.length) {
      var chWrap = el('section', 'cm-grid');
      chWrap.appendChild(el('h2', '', '📢 Verified Official CSOdisha Channels'));
      var chGrid = el('div', 'cm-grid--3');
      liveData.channels.slice(0, 6).forEach(function (c) {
        var card = el('article', 'cm-card');
        var b = el('div', 'cm-badges');
        b.appendChild(el('span', 'cm-badge cm-badge--helper', '✓ Verified Official'));
        b.appendChild(el('span', 'cm-badge', String(c.role_or_platform || 'Channel').toUpperCase()));
        card.appendChild(b);
        card.appendChild(el('h3', '', c.name_label || 'CSOdisha Official Channel'));
        if (c.exam_focus) card.appendChild(el('p', 'cm-help', 'Focus: ' + c.exam_focus));
        if (c.handle_or_url && /^https?:\/\//i.test(c.handle_or_url)) {
          var a = el('a', 'jv-btn jv-btn--primary', 'Open Channel ↗');
          a.href = c.handle_or_url; a.target = '_blank'; a.rel = 'ugc nofollow noopener noreferrer';
          card.appendChild(a);
        }
        chGrid.appendChild(card);
      });
      chWrap.appendChild(chGrid);
      host.appendChild(chWrap);
    }

    var timer = null;
    [typeSel, langSel, examSel, distSel].forEach(function (s) { s.addEventListener('change', load); });
    qIn.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(load, 220); });
    load();
  }

  // 2. /community/join — Instant Invite Generator + DPDP 2025 Consent + Self-Service Erasure
  function mountJoin(host) {
    var grid = el('div', 'cm-grid--2');

    // Left: Instant Invite Link Generator
    var invCard = el('section', 'cm-card cm-card--accent');
    invCard.appendChild(el('h2', '', '⚡ Instant Alert Channel & 30-District Invite Generator'));
    invCard.appendChild(el('p', '', 'Pick your district and preferred alert platform to get the verified CSOdisha invite link immediately — zero registration required.'));
    var invRow = el('div', 'cm-form-row');
    var invDist = buildDistrictSelect('cmInvDist', false, 'khordha');
    var invPlat = el('select', 'cm-select');
    [['telegram', 'Telegram Alerts (@csodisha)'], ['whatsapp', 'WhatsApp Official Channel'], ['youtube', 'YouTube Exam Walkthroughs']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0]; invPlat.appendChild(o);
    });
    invRow.append(invDist, invPlat);
    invCard.appendChild(invRow);

    var invBox = el('div', 'cm-invite-box');
    var invUrlEl = el('span', 'cm-invite-url', '');
    var invCopy = el('button', 'jv-btn', '📋 Copy Link'); invCopy.type = 'button';
    var invOpen = el('a', 'jv-btn jv-btn--primary', 'Open Channel ↗'); invOpen.target = '_blank'; invOpen.rel = 'ugc nofollow noopener noreferrer';
    invBox.append(invUrlEl, invCopy, invOpen);
    invCard.appendChild(invBox);

    function updateInvite() {
      var urls = {
        telegram: 'https://t.me/csodisha',
        whatsapp: 'https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w',
        youtube: 'https://www.youtube.com/@CSOdisha'
      };
      var u = urls[invPlat.value] || urls.telegram;
      invUrlEl.textContent = u + '  (District tag: ' + districtLabel(invDist.value) + ')';
      invOpen.href = u;
      invCopy.onclick = function () { copyText(u, invCopy); };
    }
    invDist.addEventListener('change', updateInvite);
    invPlat.addEventListener('change', updateInvite);
    updateInvite();
    grid.appendChild(invCard);

    // Right: Aspirant & District Volunteer Onboarding with DPDP Rules 2025 Itemized Consent
    var joinCard = el('section', 'cm-card');
    joinCard.appendChild(el('h2', '', '🤝 Join Aspirant / District Volunteer Roster'));
    var form = el('form', 'cm-form');
    var fName = el('input', 'cm-input'); fName.type = 'text'; fName.required = true; fName.placeholder = 'Display Name (e.g., Subham Mohanty)';
    var fDist = buildDistrictSelect('cmJoinDist', false, 'khordha');
    var fTrack = el('select', 'cm-select');
    ['OSSC / OSSSC Combined', 'OPSC OAS / ASO', 'Teaching (OTET / OSSTET / LTR)', 'Odisha Police / Defence', 'School & Scholarships', 'Schemes & Citizen Services'].forEach(function (t) {
      var o = el('option', '', t); o.value = t; fTrack.appendChild(o);
    });
    var fMode = el('select', 'cm-select');
    [['telegram', 'Telegram Alerts'], ['whatsapp', 'WhatsApp Alerts'], ['both', 'Both Telegram & WhatsApp']].forEach(function (m) {
      var o = el('option', '', m[1]); o.value = m[0]; fMode.appendChild(o);
    });
    var fHandle = el('input', 'cm-input'); fHandle.type = 'text'; fHandle.placeholder = 'Optional Telegram @handle (never displayed publicly)';
    var volLabel = el('label', 'cm-dpdp-check');
    var fVol = el('input'); fVol.type = 'checkbox';
    volLabel.append(fVol, el('span', '', 'Apply as a Verified District Helper (help fellow aspirants with local exam-center travel & e-District tips)'));

    var dpdpBox = el('div', 'cm-dpdp-box');
    dpdpBox.appendChild(el('strong', '', '🛡️ DPDP Rules 2025 — Itemized Consent Notice (Version DPDP-2025-v1)'));
    var dpdpUl = el('ul', 'cm-dpdp-list');
    [
      'Exact Data Collected: Display name, selected Odisha district, primary exam track, preferred alert mode, and optional contact handle.',
      'Specified Purpose: Delivering CSOdisha exam/scheme alert preferences and reviewing Verified District Helper applications. Never sold or shared with third parties.',
      'Retention & Instant Erasure: Stored for up to 365 days and erasable immediately anytime via the Self-Service Erasure panel below using your private token.'
    ].forEach(function (line) { dpdpUl.appendChild(el('li', '', line)); });
    dpdpBox.appendChild(dpdpUl);
    var dpdpLabel = el('label', 'cm-dpdp-check');
    var fConsent = el('input'); fConsent.type = 'checkbox'; fConsent.id = 'cmDpdpConsent'; fConsent.required = true;
    dpdpLabel.append(fConsent, el('span', '', 'I explicitly consent under India DPDP Rules 2025 to the itemized collection, alert/volunteer purpose, and 365-day retention stated above.'));
    dpdpBox.appendChild(dpdpLabel);

    var jBtn = el('button', 'jv-btn jv-btn--primary', 'Join Community with DPDP Consent'); jBtn.type = 'submit';
    var jMsg = el('div', 'cm-status-msg'); jMsg.hidden = true;
    form.append(fName, fDist, fTrack, fMode, fHandle, volLabel, dpdpBox, jBtn, jMsg);
    joinCard.appendChild(form);
    grid.appendChild(joinCard);
    host.appendChild(grid);

    // Self-Service 'Unsubscribe / Erase My Join Data' Panel
    var eraseCard = el('section', 'cm-card');
    eraseCard.id = 'dpdp-erasure';
    eraseCard.appendChild(el('h2', '', '🗑️ Self-Service Unsubscribe / Erase My Join Data (DPDP Right to Erasure)'));
    eraseCard.appendChild(el('p', '', 'Delete your membership record and contact details permanently from CSOdisha D1 at any time using your saved browser membership token.'));
    var eRow = el('div', 'cm-filters');
    var eTok = el('input', 'cm-input'); eTok.type = 'text'; eTok.placeholder = 'Membership erasure token (auto-filled from this browser)';
    var savedTok = '';
    try { savedTok = localStorage.getItem(ERASURE_KEY) || ''; } catch (_) {}
    if (savedTok) eTok.value = savedTok;
    var eBtn = el('button', 'jv-btn', '🗑️ Permanently Erase My Join Data'); eBtn.type = 'button';
    eRow.append(eTok, eBtn);
    var eMsg = el('div', 'cm-status-msg'); eMsg.hidden = true;
    eraseCard.append(eRow, eMsg);
    host.appendChild(eraseCard);

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!fConsent.checked) { showMsg(jMsg, 'Please tick the itemized DPDP Rules 2025 consent checkbox.', false); return; }
      jBtn.disabled = true;
      fetch('/api/public/community/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: fName.value.trim(),
          district_slug: fDist.value,
          primary_track: fTrack.value,
          alert_mode: fMode.value,
          contact_handle: fHandle.value.trim(),
          is_volunteer_helper: fVol.checked,
          dpdp_consent: true,
          consent_version: 'DPDP-2025-v1'
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        jBtn.disabled = false;
        if (d && d.ok) {
          try {
            localStorage.setItem(ERASURE_KEY, d.erasure_token || '');
            localStorage.setItem(MEMBER_META_KEY, JSON.stringify({ display_name: d.display_name, district_slug: d.district_slug }));
          } catch (_) {}
          eTok.value = d.erasure_token || '';
          showMsg(jMsg, 'Joined successfully! Your DPDP self-service erasure token has been saved in this browser.', true);
          form.reset();
        } else {
          showMsg(jMsg, (d && d.error) || 'Could not complete join.', false);
        }
      }).catch(function () { jBtn.disabled = false; showMsg(jMsg, 'Network error. Please retry.', false); });
    });

    eBtn.addEventListener('click', function () {
      var tok = eTok.value.trim();
      if (!tok) { showMsg(eMsg, 'No membership erasure token found in this browser.', false); return; }
      eBtn.disabled = true;
      fetch('/api/public/community/erasure', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-CSO-Erasure-Token': tok },
        body: JSON.stringify({ erasure_token: tok })
      }).then(function (r) { return r.json(); }).then(function (d) {
        eBtn.disabled = false;
        if (d && d.ok) {
          try { localStorage.removeItem(ERASURE_KEY); localStorage.removeItem(MEMBER_META_KEY); } catch (_) {}
          eTok.value = '';
          showMsg(eMsg, d.message || 'Your join data has been permanently erased.', true);
        } else {
          showMsg(eMsg, (d && d.error) || 'Could not verify token.', false);
        }
      }).catch(function () { eBtn.disabled = false; showMsg(eMsg, 'Network error. Please retry.', false); });
    });
  }

  // 3. /community/ask-doubt — Doubt & Center Logistics Submission + PII Warning + CSO-Q* Ticket Strip
  function mountAskDoubt(host) {
    var card = el('section', 'cm-card');
    card.appendChild(el('h2', '', '❓ Ask an Exam Doubt or Share Exam-Center Logistics'));
    var form = el('form', 'cm-form');

    var row1 = el('div', 'cm-form-row--3');
    var fType = el('select', 'cm-select');
    [['doubt', '❓ Doubt / Exam Q&A'], ['logistics', '🚌 Exam-Center & Travel Logistics']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0]; fType.appendChild(o);
    });
    var fLang = el('select', 'cm-select');
    [['en', 'English'], ['or', 'ଓଡ଼ିଆ (Odia)']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0]; fLang.appendChild(o);
    });
    var fExam = buildExamSelect('cmAskExam', false, qp('exam') || 'OSSSC-CRE');
    row1.append(fType, fLang, fExam);

    var row2 = el('div', 'cm-form-row');
    var fDist = buildDistrictSelect('cmAskDist', false, qp('district') || 'khordha');
    var fAuthor = el('input', 'cm-input'); fAuthor.type = 'text'; fAuthor.placeholder = 'Your Name / Nickname (e.g., Rakesh from Cuttack)'; fAuthor.maxLength = 60;
    row2.append(fDist, fAuthor);

    var fTitle = el('input', 'cm-input'); fTitle.type = 'text'; fTitle.required = true; fTitle.maxLength = 180;
    fTitle.placeholder = 'Clear one-line question (e.g., Valid SEBC certificate date for OSSSC RI DV?)';
    var fBody = el('textarea', 'cm-textarea'); fBody.required = true; fBody.maxLength = 3000;
    fBody.placeholder = 'Add details: exam name, category, district, or bus/train logistics. Never post phone numbers, Aadhaar, or roll numbers.';

    var piiWarn = el('div', 'cm-card cm-card--warn');
    piiWarn.hidden = true;
    piiWarn.textContent = '⚠️ Privacy Guard: Phone numbers, Aadhaar IDs, or email addresses detected. They will be automatically scrubbed before moderation.';
    var checkPii = function () { piiWarn.hidden = !(hasPiiWarning(fTitle.value) || hasPiiWarning(fBody.value) || hasPiiWarning(fAuthor.value)); };
    [fTitle, fBody, fAuthor].forEach(function (inp) { inp.addEventListener('input', checkPii); });

    var btn = el('button', 'jv-btn jv-btn--primary', 'Submit to Moderation Queue'); btn.type = 'submit';
    var msg = el('div', 'cm-status-msg'); msg.hidden = true;
    form.append(row1, row2, fTitle, fBody, piiWarn, btn, msg);
    card.appendChild(form);
    host.appendChild(card);

    var tracker = renderTicketStrip(host, TICKETS_Q_KEY, 'CSO-Q* Doubt & Post Tickets', 'CSO-Q10001');

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      btn.disabled = true;
      fetch('/api/public/community/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_type: fType.value,
          lang: fLang.value,
          exam_tag: fExam.value,
          district_slug: fDist.value,
          author_name: fAuthor.value.trim() || 'Odisha Aspirant',
          title: fTitle.value.trim(),
          body: fBody.value.trim()
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false;
        if (d && d.ok) {
          saveTicket(TICKETS_Q_KEY, d.ticket_code);
          showMsg(msg, 'Submitted! Ticket ID: ' + d.ticket_code + (d.pii_scrubbed ? ' (PII automatically redacted)' : '') + ' — tracked below.', true);
          fTitle.value = ''; fBody.value = ''; piiWarn.hidden = true;
          tracker.refresh();
        } else {
          showMsg(msg, (d && d.error) || 'Could not submit post.', false);
        }
      }).catch(function () { btn.disabled = false; showMsg(msg, 'Network error. Please retry.', false); });
    });
  }

  // 4. /community/exam-reviews — Multi-Shift CBT Poll & Category-Wise Good-Attempt Bars
  function mountExamReviews(host, liveData) {
    if (liveData && Array.isArray(liveData.cbtPolls) && liveData.cbtPolls.length) {
      host.appendChild(renderLiveCbtPollsSection(liveData.cbtPolls));
    }
    var aggCard = el('section', 'cm-card cm-card--accent');
    aggCard.appendChild(el('h2', '', '📊 Live Multi-Shift CBT Poll & Category-Wise Good-Attempt Averages'));
    var filterBar = el('div', 'cm-filters');
    var fExam = buildExamSelect('cmRevFilterExam', true, qp('exam'));
    filterBar.appendChild(fExam);
    aggCard.appendChild(filterBar);

    var aggGrid = el('div', 'cm-grid--2');
    var shiftBox = el('div', 'cm-poll-bars');
    var catBox = el('div', 'cm-poll-bars');
    aggGrid.append(shiftBox, catBox);
    aggCard.appendChild(aggGrid);
    host.appendChild(aggCard);

    // Submit Shift Review form
    var formCard = el('section', 'cm-card');
    formCard.appendChild(el('h2', '', '📝 Submit Your CBT Shift Review & Net Attempts'));
    var form = el('form', 'cm-form');
    var r1 = el('div', 'cm-form-row--3');
    var sExam = buildExamSelect('cmRevExam', false, qp('exam') || 'OSSC-CGL');
    var sDate = el('input', 'cm-input'); sDate.type = 'date'; sDate.value = new Date().toISOString().slice(0, 10);
    var sShift = el('select', 'cm-select');
    ['Shift 1 (09:00 AM)', 'Shift 2 (02:00 PM)', 'Shift 3 (04:30 PM)', 'Single Shift'].forEach(function (x) {
      var o = el('option', '', x); o.value = x; sShift.appendChild(o);
    });
    r1.append(sExam, sDate, sShift);

    var r2 = el('div', 'cm-form-row--3');
    var sCat = el('select', 'cm-select');
    ['UR', 'SEBC', 'SC', 'ST', 'EWS', 'PwD'].forEach(function (x) { var o = el('option', '', 'Category: ' + x); o.value = x; sCat.appendChild(o); });
    var sTough = el('select', 'cm-select');
    ['Arithmetic', 'Data Interpretation', 'Reasoning', 'Odisha GK / Current Affairs', 'Odia / English', 'Computer Awareness'].forEach(function (x) {
      var o = el('option', '', 'Toughest: ' + x); o.value = x; sTough.appendChild(o);
    });
    var sAttempts = el('input', 'cm-input'); sAttempts.type = 'number'; sAttempts.min = '1'; sAttempts.max = '250'; sAttempts.required = true; sAttempts.placeholder = 'Net Good Attempts (e.g., 112)';
    r2.append(sCat, sTough, sAttempts);

    var r3 = el('div', 'cm-form-row--3');
    var sDiff = el('select', 'cm-select');
    [['1', 'Difficulty 1/5 (Very Easy)'], ['2', 'Difficulty 2/5 (Easy)'], ['3', 'Difficulty 3/5 (Moderate)'], ['4', 'Difficulty 4/5 (Moderate-Tough)'], ['5', 'Difficulty 5/5 (Tough)']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0]; if (x[0] === '3') o.selected = true; sDiff.appendChild(o);
    });
    var sDist = buildDistrictSelect('cmRevDist', false, 'khordha');
    var sAuthor = el('input', 'cm-input'); sAuthor.type = 'text'; sAuthor.placeholder = 'Your Name (optional)';
    r3.append(sDiff, sDist, sAuthor);

    var sTitle = el('input', 'cm-input'); sTitle.type = 'text'; sTitle.required = true; sTitle.placeholder = 'Headline (e.g., OSSC CGL Shift 1: Arithmetic lengthy, Computer easy)';
    var sBody = el('textarea', 'cm-textarea'); sBody.required = true; sBody.placeholder = 'Memory-based topics, section-wise difficulty, normalization thoughts...';
    var sBtn = el('button', 'jv-btn jv-btn--primary', 'Submit Shift Review'); sBtn.type = 'submit';
    var sMsg = el('div', 'cm-status-msg'); sMsg.hidden = true;
    form.append(r1, r2, r3, sTitle, sBody, sBtn, sMsg);
    formCard.appendChild(form);
    host.appendChild(formCard);

    var feed = el('div', 'cm-grid');
    host.appendChild(feed);

    function renderMeterRow(label, rightText, val, maxVal) {
      var row = el('div', 'cm-bar-row');
      var hd = el('div', 'cm-bar-head');
      hd.append(el('span', '', label), el('span', '', rightText));
      var pr = el('progress', 'cm-meter');
      pr.max = maxVal || 150;
      pr.value = Math.min(pr.max, Math.max(0, Number(val || 0)));
      row.append(hd, pr);
      return row;
    }

    function load() {
      var p = new URLSearchParams({ type: 'review' });
      if (fExam.value) p.set('exam', fExam.value);
      fetch('/api/public/community/posts?' + p.toString())
        .then(function (r) { return r.json(); })
        .then(function (d) {
          shiftBox.replaceChildren(el('h3', '', '🕒 Shift-Wise Average Attempts & Difficulty'));
          catBox.replaceChildren(el('h3', '', '🏷️ Category-Wise Good Attempts (UR / SEBC / SC / ST)'));
          var agg = (d && d.review_aggregates) || { shifts: [], categories: [] };
          if (!agg.shifts.length) shiftBox.appendChild(el('p', 'cm-help', 'No shift reviews yet for this exam filter.'));
          agg.shifts.forEach(function (s) {
            shiftBox.appendChild(renderMeterRow(
              (s.exam_tag ? s.exam_tag + ' · ' : '') + s.shift_label,
              'Avg ' + s.avg_attempts + ' attempts · Diff ' + s.avg_difficulty + '/5 (' + s.count + ')',
              s.avg_attempts, 150
            ));
          });
          if (!agg.categories.length) catBox.appendChild(el('p', 'cm-help', 'No category breakdown yet.'));
          agg.categories.forEach(function (c) {
            catBox.appendChild(renderMeterRow(c.category_code, 'Avg ' + c.avg_attempts + ' net attempts (' + c.count + ')', c.avg_attempts, 150));
          });

          feed.replaceChildren();
          ((d && d.posts) || []).forEach(function (post) { feed.appendChild(renderPostCard(post)); });
        });
    }

    fExam.addEventListener('change', load);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      sBtn.disabled = true;
      fetch('/api/public/community/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_type: 'review',
          exam_tag: sExam.value,
          exam_date: sDate.value,
          shift_label: sShift.value,
          category_code: sCat.value,
          toughest_section: sTough.value,
          good_attempts: Number(sAttempts.value || 0),
          difficulty_rating: Number(sDiff.value || 3),
          district_slug: sDist.value,
          author_name: sAuthor.value.trim() || 'Odisha Aspirant',
          title: sTitle.value.trim(),
          body: sBody.value.trim()
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        sBtn.disabled = false;
        if (d && d.ok) {
          saveTicket(TICKETS_Q_KEY, d.ticket_code);
          showMsg(sMsg, 'CBT review submitted! Ticket ID: ' + d.ticket_code + '. It will update the live poll bars once approved.', true);
          sTitle.value = ''; sBody.value = '';
        } else {
          showMsg(sMsg, (d && d.error) || 'Could not submit review.', false);
        }
      }).catch(function () { sBtn.disabled = false; showMsg(sMsg, 'Network error.', false); });
    });
    load();
  }

  // 5. /community/success-stories — Qualifier Journeys & Booklists
  function mountStories(host) {
    var feed = el('div', 'cm-grid');
    host.appendChild(feed);

    var formCard = el('section', 'cm-card');
    formCard.appendChild(el('h2', '', '🏆 Share Your Odisha Qualifier Journey & Booklist'));
    var form = el('form', 'cm-form');
    var r1 = el('div', 'cm-form-row--3');
    var fExam = buildExamSelect('cmStExam', false, 'OPSC-OAS');
    var fDist = buildDistrictSelect('cmStDist', false, 'khordha');
    var fAuthor = el('input', 'cm-input'); fAuthor.type = 'text'; fAuthor.required = true; fAuthor.placeholder = 'Your Name (e.g., Smita Dash, Puri)';
    r1.append(fExam, fDist, fAuthor);
    var fTitle = el('input', 'cm-input'); fTitle.type = 'text'; fTitle.required = true; fTitle.placeholder = 'Story Title (e.g., Cleared OSSSC RI in 1st attempt with self-study booklist)';
    var fBody = el('textarea', 'cm-textarea'); fBody.required = true; fBody.placeholder = 'Share your exact booklist, daily timetable, PYQ strategy, and advice for beginners...';
    var btn = el('button', 'jv-btn jv-btn--primary', 'Submit Success Story'); btn.type = 'submit';
    var msg = el('div', 'cm-status-msg'); msg.hidden = true;
    form.append(r1, fTitle, fBody, btn, msg);
    formCard.appendChild(form);
    host.appendChild(formCard);

    fetch('/api/public/community/posts?type=story').then(function (r) { return r.json(); }).then(function (d) {
      feed.replaceChildren();
      ((d && d.posts) || []).forEach(function (p) { feed.appendChild(renderPostCard(p)); });
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      btn.disabled = true;
      fetch('/api/public/community/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_type: 'story',
          exam_tag: fExam.value,
          district_slug: fDist.value,
          author_name: fAuthor.value.trim(),
          title: fTitle.value.trim(),
          body: fBody.value.trim()
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false;
        if (d && d.ok) {
          saveTicket(TICKETS_Q_KEY, d.ticket_code);
          showMsg(msg, 'Thank you! Your story (Ticket ' + d.ticket_code + ') is queued for verification.', true);
          fTitle.value = ''; fBody.value = '';
        } else {
          showMsg(msg, (d && d.error) || 'Could not submit story.', false);
        }
      }).catch(function () { btn.disabled = false; showMsg(msg, 'Network error.', false); });
    });
  }

  // 6. /community/report-correction — Auto-reads ?url= + Zero-Login CSO-R* Ticket Strip
  function mountReport(host) {
    var card = el('section', 'cm-card');
    card.appendChild(el('h2', '', '🚩 Report an Outdated Date, Broken Link or Eligibility Correction'));
    var form = el('form', 'cm-form');
    var fUrl = el('input', 'cm-input'); fUrl.type = 'text'; fUrl.id = 'cmRepUrl';
    fUrl.placeholder = 'Page URL or path (e.g., /jobs/ossc-cgl-2026/)';
    var preUrl = qp('url');
    if (preUrl) fUrl.value = preUrl;

    var fType = el('select', 'cm-select');
    [['outdated-date', '📅 Outdated Deadline / Exam Date'], ['broken-link', '🔗 Broken Official PDF / Portal Link'], ['wrong-eligibility', '📋 Wrong Age / Qualification / Fee Detail'], ['pdf-error', '📄 PDF Viewer / Download Error'], ['other', '✏️ Other Editorial Correction']].forEach(function (x) {
      var o = el('option', '', x[1]); o.value = x[0]; fType.appendChild(o);
    });
    var fDet = el('textarea', 'cm-textarea'); fDet.required = true; fDet.placeholder = 'Describe the exact error and paste the official .gov.in corrigendum notice number or URL if available...';
    var fContact = el('input', 'cm-input'); fContact.type = 'text'; fContact.placeholder = 'Optional contact (never displayed publicly; used only if clarification needed)';
    var btn = el('button', 'jv-btn jv-btn--primary', 'Submit Correction Report'); btn.type = 'submit';
    var msg = el('div', 'cm-status-msg'); msg.hidden = true;
    form.append(fUrl, fType, fDet, fContact, btn, msg);
    card.appendChild(form);
    host.appendChild(card);

    var tracker = renderTicketStrip(host, TICKETS_R_KEY, 'CSO-R* Correction Tickets', 'CSO-R20481');

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      btn.disabled = true;
      fetch('/api/public/community/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_url: fUrl.value.trim(),
          issue_type: fType.value,
          details: fDet.value.trim(),
          contact_optional: fContact.value.trim()
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false;
        if (d && d.ok) {
          saveTicket(TICKETS_R_KEY, d.ticket_code);
          showMsg(msg, 'Logged! Correction Ticket: ' + d.ticket_code + ' — track resolution status below.', true);
          fDet.value = '';
          tracker.refresh();
        } else {
          showMsg(msg, (d && d.error) || 'Could not log report.', false);
        }
      }).catch(function () { btn.disabled = false; showMsg(msg, 'Network error.', false); });
    });
  }

  // 7. /community/channels — Verified Channels Directory + Approved District Helpers Roster
  function mountChannels(host) {
    var chSec = el('section', 'cm-grid');
    chSec.appendChild(el('h2', '', '📢 Verified Official CSOdisha Channels'));
    var chGrid = el('div', 'cm-grid--3');
    chSec.appendChild(chGrid);

    var hlSec = el('section', 'cm-grid');
    hlSec.appendChild(el('h2', '', '✓ Verified District Helpers Roster'));
    var hlGrid = el('div', 'cm-grid--3');
    hlSec.appendChild(hlGrid);

    host.append(chSec, hlSec);

    fetch('/api/public/community/channels').then(function (r) { return r.json(); }).then(function (d) {
      chGrid.replaceChildren();
      ((d && d.channels) || []).forEach(function (c) {
        var card = el('article', 'cm-card');
        var b = el('div', 'cm-badges');
        b.appendChild(el('span', 'cm-badge cm-badge--helper', '✓ ' + (c.member_badge || 'Verified')));
        b.appendChild(el('span', 'cm-badge', String(c.platform || '').toUpperCase()));
        if (c.region_or_exam) b.appendChild(el('span', 'cm-badge', c.region_or_exam));
        card.appendChild(b);
        card.appendChild(el('h3', '', c.title_en));
        if (c.title_or) card.appendChild(el('p', '', c.title_or));
        var acts = el('div', 'cm-post-actions');
        var openA = el('a', 'jv-btn jv-btn--primary', 'Join / Open ↗');
        openA.href = c.handle_or_url; openA.target = '_blank'; openA.rel = 'ugc nofollow noopener noreferrer';
        var cpBtn = el('button', 'jv-btn', '📋 Copy'); cpBtn.type = 'button';
        cpBtn.addEventListener('click', function () { copyText(c.handle_or_url, cpBtn); });
        acts.append(openA, cpBtn);
        card.appendChild(acts);
        chGrid.appendChild(card);
      });

      hlGrid.replaceChildren();
      var helpers = (d && d.district_helpers) || [];
      if (!helpers.length) {
        hlGrid.appendChild(el('div', 'cm-card', 'District Helper applications are open on /community/join.'));
      }
      helpers.forEach(function (h) {
        var hc = el('article', 'cm-card');
        hc.appendChild(el('span', 'cm-badge cm-badge--helper', '✓ Verified District Helper — ' + districtLabel(h.district_slug)));
        hc.appendChild(el('h3', '', h.display_name));
        hc.appendChild(el('p', '', 'Track: ' + (h.primary_track || 'Odisha Competitive Exams')));
        hlGrid.appendChild(hc);
      });
    });
  }

  // 8. /community/q/<slug>/ — Interactive Hydrator for SSR Single-Question Q&A & Discussion Pages (v551)
  function mountThreadReader(host) {
    var postId = host.getAttribute('data-post-id') || '';
    var upCount = Number(host.getAttribute('data-upvotes') || 0);
    if (!postId) return;
    var box = el('section', 'cm-card');
    box.appendChild(el('h2', '', '💬 Community Actions — Upvote, Save or Submit Your Answer'));
    var acts = el('div', 'cm-post-actions');
    var upBtn = el('button', 'jv-btn', '👍 Helpful (' + upCount + ')');
    upBtn.type = 'button';
    upBtn.addEventListener('click', function () {
      upBtn.disabled = true;
      fetch('/api/public/community/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: postId })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok) upBtn.textContent = '👍 Helpful (' + d.upvotes + ')';
        else upBtn.disabled = false;
      }).catch(function () { upBtn.disabled = false; });
    });
    var saveBtn = el('button', 'jv-btn cm-save-btn' + (isThreadSaved(postId) ? ' is-saved' : ''), isThreadSaved(postId) ? '★ Saved' : '☆ Save Thread');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      var on = toggleSavedThread(postId);
      saveBtn.classList.toggle('is-saved', on);
      saveBtn.textContent = on ? '★ Saved' : '☆ Save Thread';
    });
    acts.append(upBtn, saveBtn);
    box.appendChild(acts);

    var repForm = el('form', 'cm-form');
    var rName = el('input', 'cm-input'); rName.type = 'text'; rName.placeholder = 'Your Name (optional)'; rName.maxLength = 60;
    var rBody = el('textarea', 'cm-textarea'); rBody.required = true; rBody.placeholder = 'Submit your verified answer or Odisha exam tip (no personal phone numbers or Aadhaar)...';
    var rBtn = el('button', 'jv-btn jv-btn--primary', 'Submit Your Answer / Tip'); rBtn.type = 'submit';
    var rMsg = el('div', 'cm-status-msg'); rMsg.hidden = true;
    repForm.append(rName, rBody, rBtn, rMsg);
    repForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      rBtn.disabled = true;
      fetch('/api/public/community/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: postId, author_name: rName.value.trim() || 'Odisha Aspirant', body: rBody.value.trim() })
      }).then(function (r) { return r.json(); }).then(function (d) {
        rBtn.disabled = false;
        if (d && d.ok) {
          showMsg(rMsg, d.message || 'Answer submitted for quick moderation.', true);
          rBody.value = '';
        } else {
          showMsg(rMsg, (d && d.error) || 'Could not submit answer.', false);
        }
      }).catch(function () { rBtn.disabled = false; showMsg(rMsg, 'Network error.', false); });
    });
    box.appendChild(repForm);
    host.appendChild(box);
  }

  function openCommunityVidyaDaanModal() {
    var prev = document.getElementById('csoCommVidyaDaanModal');
    if (prev) prev.remove();
    var overlay = el('div', 'cm-card');
    overlay.id = 'csoCommVidyaDaanModal';
    var hd = el('div', 'cm-row');
    hd.appendChild(el('strong', '', '🎁 Donate Notes (CSO Vidya Daan · <= 15 MB PDF/PPTX/DOCX/IMG)'));
    var closeBtn = el('button', 'cm-btn', 'Close');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', function () { overlay.remove(); });
    hd.appendChild(closeBtn);
    overlay.appendChild(hd);

    var form = document.createElement('form');
    form.className = 'cm-form';
    var inName = document.createElement('input'); inName.required = true; inName.placeholder = 'Your Full Name *'; inName.className = 'cm-input';
    var inTitle = document.createElement('input'); inTitle.required = true; inTitle.placeholder = 'Note / PYQ Title *'; inTitle.className = 'cm-input';
    var inFile = document.createElement('input'); inFile.type = 'file'; inFile.accept = '.pdf,.pptx,.docx,.jpg,.jpeg,.png'; inFile.className = 'cm-input';
    var c1 = document.createElement('input'); c1.type = 'checkbox'; c1.required = true;
    var l1 = el('label', 'cm-check'); l1.append(c1, document.createTextNode(' DPDP Rule 3 Consent + Original Copyright + Anti-SGI Attestation'));
    var st = el('div', 'cm-muted', '');
    var sub = el('button', 'cm-btn cm-btn--primary', 'Submit CSO Vidya Daan Donation');
    sub.type = 'submit';
    form.append(inName, inTitle, inFile, l1, sub, st);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData();
      fd.append('donorName', inName.value.trim());
      fd.append('title', inTitle.value.trim());
      fd.append('dpdpConsent', String(c1.checked));
      fd.append('copyrightDeclared', String(c1.checked));
      fd.append('antiSgiAttested', String(c1.checked));
      if (inFile.files && inFile.files[0]) fd.append('file', inFile.files[0]);
      st.textContent = 'Submitting to CSO Vidya Daan…';
      fetch('/api/public/vidya-daan/submit', { method: 'POST', body: fd })
        .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }); })
        .then(function (d) { st.textContent = d && d.ok ? ('✓ ' + d.message) : ('✕ ' + ((d && d.error) || 'Failed')); })
        .catch(function () { st.textContent = '✕ Network error.'; });
    });
    overlay.appendChild(form);
    var host = document.getElementById('cso-comm-v480-host');
    if (host) host.insertBefore(overlay, host.firstChild);
  }

  function init() {
    var host = document.getElementById('cso-comm-v480-host');
    if (!host) return;
    var vdBanner = el('div', 'cm-card');
    var vdRow = el('div', 'cm-row');
    vdRow.appendChild(el('span', '', 'Share handwritten OPSC/OSSC/OSSSC notes with Odisha aspirants under CSO Vidya Daan.'));
    var vdBtn = el('button', 'cm-btn cm-btn--primary', '🎁 Donate Notes (CSO Vidya Daan)');
    vdBtn.type = 'button';
    vdBtn.addEventListener('click', openCommunityVidyaDaanModal);
    vdRow.appendChild(vdBtn);
    vdBanner.appendChild(vdRow);
    host.parentNode.insertBefore(vdBanner, host);
    var mode = host.getAttribute('data-comm-page') || 'hub';
    if (mode === 'thread') {
      mountThreadReader(host);
      return;
    }
    var wantDraft = qp('preview') === 'draft';
    fetch('/api/public/community-live' + (wantDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (live) {
        if (wantDraft && live && live.previewMode === 'draft') {
          var pv = el('div', 'cm-card', '👁️ Admin Draft Preview Mode — live synced from Community & Inbox Studio (D1).');
          host.parentNode.insertBefore(pv, host);
        }
        if (mode === 'hub') mountHub(host, live);
        else if (mode === 'join') mountJoin(host);
        else if (mode === 'ask-doubt') mountAskDoubt(host);
        else if (mode === 'exam-reviews') mountExamReviews(host, live);
        else if (mode === 'success-stories') mountStories(host);
        else if (mode === 'report-correction') mountReport(host);
        else if (mode === 'channels') mountChannels(host);
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ==========================================================================
   Admin Studio — Community & Inbox Studio (v526)
   100% Real D1/R2-Backed Odisha Aspirant Forum, Multi-Shift CBT Poll Monitor,
   Citizen Corrections & Dead-Link Triage, Official Channels & Volunteers,
   CSO-G* Grievances & All 7 Live Community Dropdown Routes
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/community-studio';

  var ODISHA_DISTRICTS = [
    'all-odisha', 'angul', 'balangir', 'balasore', 'bargarh', 'bhadrak', 'boudh', 'cuttack',
    'deogarh', 'dhenkanal', 'gajapati', 'ganjam', 'jagatsinghpur', 'jajpur', 'jharsuguda',
    'kalahandi', 'kandhamal', 'kendrapara', 'kendujhar', 'khordha', 'koraput', 'malkangiri',
    'mayurbhanj', 'nabarangpur', 'nayagarh', 'nuapada', 'puri', 'rayagada', 'sambalpur',
    'subarnapur', 'sundargarh'
  ];

  var POST_KIND_LABELS = {
    doubt: 'Ask a Doubt / Exam Q&A',
    review: 'Exam Reviews & Shift Analysis',
    story: 'Success Stories & Topper Notes',
    logistics: 'Exam-Center Logistics'
  };

  var EXAM_TAGS = ['OSSSC-CRE', 'OSSC-CGL', 'OPSC-OAS', 'OAVS', 'OTET/OSSTET', 'Odisha Police', 'Central/SSC'];

  var MENTOR_TEMPLATES = [
    {
      label: 'e-District Certificate Validity',
      en: 'Resident, Caste, and Income certificates issued via edistrict.odisha.gov.in with valid barcode/e-verification remain accepted for OPSC/OSSC/OSSSC document verification. Keep a fresh Revenue Officer certificate if older than the notification cutoff window.',
      or: 'edistrict.odisha.gov.in ରୁ ଜାରି ବାରକୋଡ୍ ଯୁକ୍ତ ବାସସ୍ଥାନ, ଜାତି ଓ ଆୟ ପ୍ରମାଣପତ୍ର OPSC/OSSC/OSSSC DV ପାଇଁ ଗ୍ରହଣୀୟ। ବିଜ୍ଞପ୍ତିର ନିର୍ଦ୍ଧାରିତ ସମୟସୀମା ମଧ୍ୟରେ ଥିବା ପ୍ରମାଣପତ୍ର ରଖନ୍ତୁ।'
    },
    {
      label: 'CBT Normalisation & Cut-Off',
      en: 'Multi-shift CBT exams use percentile/equi-percentile normalisation across shifts. Difficult shifts with lengthy Arithmetic/DI typically receive upward normalisation (+2 to +4 marks). Wait for the official provisional answer key before estimating final merit.',
      or: 'ଏକାଧିକ ଶିଫ୍ଟ CBT ପରୀକ୍ଷାରେ ନର୍ମାଲାଇଜେସନ୍ ଲାଗୁ ହୁଏ। କଠିନ ଶିଫ୍ଟରେ ସ୍କୋର୍ ସାଧାରଣତଃ ବୃଦ୍ଧି ପାଏ। ଚୂଡ଼ାନ୍ତ କଟ୍-ଅଫ୍ ପୂର୍ବରୁ ଅଫିସିଆଲ୍ ଆନ୍ସର୍ କି ଯାଞ୍ଚ କରନ୍ତୁ।'
    },
    {
      label: 'Exam-Center Reporting & ID Rules',
      en: 'Report at least 60 minutes before gate closure with a clear printout of your Admit Card, two recent passport photos, and original Aadhaar/Voter ID/Driving Licence matching your exact DOB. Electronic watches and mobile phones are strictly prohibited.',
      or: 'ଗେଟ୍ ବନ୍ଦ ହେବାର ୬୦ ମିନିଟ୍ ପୂର୍ବରୁ ଆଡମିଟ୍ କାର୍ଡ, ୨ଟି ପାସପୋର୍ଟ ଫଟୋ ଓ ମୂଳ ପରିଚୟପତ୍ର (ଆଧାର/ଭୋଟର୍ ଆଇଡି) ସହ ପରୀକ୍ଷା କେନ୍ଦ୍ରରେ ପହଞ୍ଚନ୍ତୁ।'
    },
    {
      label: 'Official .gov.in Verification',
      en: 'Always cross-check exam notices, merit lists, and fee links directly on opsc.gov.in, ossc.gov.in, or osssc.gov.in. Never share OTP, Aadhaar number, or payment UPI PIN in public forums or unverified WhatsApp groups.',
      or: 'ସବୁ ପରୀକ୍ଷା ବିଜ୍ଞପ୍ତି ଓ ଫଳାଫଳ କେବଳ opsc.gov.in, ossc.gov.in କିମ୍ବା osssc.gov.in ରେ ଯାଞ୍ଚ କରନ୍ତୁ। କୌଣସି ଫୋରମ୍‌ରେ OTP କିମ୍ବା ଆଧାର ନମ୍ବର ଶେୟାର୍ କରନ୍ତୁ ନାହିଁ।'
    }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'cm526-btn' + (cls ? ' ' + cls : ''), label);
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

  function stepWidthClass(pct) {
    var clamped = Math.max(0, Math.min(100, Math.round(Number(pct || 0) / 5) * 5));
    return 'cm526-w-' + clamped;
  }

  function fmtDistrict(slug) {
    if (!slug || slug === 'all-odisha') return 'All Odisha';
    return String(slug).replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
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

  function slugifyLocal(raw, fallback) {
    var s = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
    return s || (fallback || 'thread');
  }

  function makeSlaPill(bucket, ageHours) {
    var lbl = String(bucket || (Number(ageHours || 0) < 24 ? '< 24h' : (Number(ageHours || 0) <= 48 ? '24–48h' : 'Overdue > 48h')));
    var cls = lbl.indexOf('Overdue') >= 0 ? 'cm526-sla--overdue' : (lbl.indexOf('24–48') >= 0 || lbl.indexOf('24-48') >= 0 ? 'cm526-sla--warn' : 'cm526-sla--ok');
    return el('span', 'cm526-pill ' + cls, 'SLA: ' + lbl + (ageHours != null ? ' (' + ageHours + 'h)' : ''));
  }

  function resolveAdminFixTarget(pageUrl) {
    var u = String(pageUrl || '').toLowerCase();
    if (u.indexOf('/jobs') >= 0) return { studioTab: 'jobs', label: 'Jobs Studio', href: pageUrl || '/jobs/' };
    if (u.indexOf('/exam-updates') >= 0) return { studioTab: 'exam-updates', label: 'Exam Updates Studio', href: pageUrl || '/exam-updates/' };
    if (u.indexOf('/schemes') >= 0) return { studioTab: 'schemes', label: 'Schemes Studio', href: pageUrl || '/schemes/' };
    if (u.indexOf('/study-library') >= 0) return { studioTab: 'study-library', label: 'Study Library Studio', href: pageUrl || '/study-library/' };
    if (u.indexOf('/utilities') >= 0) return { studioTab: 'utilities', label: 'Utilities Studio', href: pageUrl || '/utilities/' };
    if (u.indexOf('/careers') >= 0) return { studioTab: 'careers', label: 'Careers Studio', href: pageUrl || '/careers/' };
    return { studioTab: '', label: 'Open Target Page', href: pageUrl || '/community/' };
  }

  function toast(msg, kind) {
    var prev = document.getElementById('cm526Toast');
    if (prev) prev.remove();
    var t = el('div', 'cm526-toast' + (kind === 'ok' ? ' cm526-toast--ok' : kind === 'err' ? ' cm526-toast--err' : ''), msg);
    t.id = 'cm526Toast';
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

  function emptyPostDraft() {
    return {
      id: '',
      ticket_id: 'NEW',
      post_kind: 'doubt',
      status: 'approved',
      exam_tag: 'OSSSC-CRE',
      district_slug: 'khordha',
      lang_code: 'en',
      author_name: 'CSOdisha Editorial Desk',
      title: '',
      body: '',
      mentor_reply_en: '',
      mentor_reply_or: '',
      mentor_badge: 'CSOdisha Verified Mentor',
      is_pinned: 0,
      is_featured_faq: 0,
      hasPiiWarning: false
    };
  }

  function emptyPollDraft() {
    return {
      id: '',
      exam_slug: 'OSSC-CGL',
      exam_title: '',
      shift_label: 'Shift-1 (Morning)',
      exam_date: new Date().toISOString().slice(0, 10),
      easy_votes: 15,
      moderate_votes: 50,
      hard_votes: 35,
      hard_sections_csv: 'Arithmetic, Data Interpretation',
      good_attempts_range: '78–86 / 150',
      mentor_takeaway: '',
      is_active: 1
    };
  }

  function emptyChannelDraft() {
    return {
      id: '',
      entry_kind: 'official_channel',
      name_label: '',
      role_or_platform: 'telegram',
      district_slug: 'all-odisha',
      exam_focus: 'All Odisha',
      handle_or_url: '',
      verified_badge: 1,
      is_featured_join: 0,
      is_active: 1,
      sort_order: 50
    };
  }

  function render(root, headerActions, initialTab) {
    if (!root) return;
    if (headerActions) headerActions.replaceChildren();

    var state = {
      loading: true,
      error: '',
      tab: (initialTab && ['moderation', 'polls', 'corrections', 'channels', 'broadcasts', 'grievances'].indexOf(initialTab) >= 0) ? initialTab : 'moderation',
      syncedAt: '',
      kpis: { totalThreads: 0, pendingModeration: 0, cbtShiftReviews: 0, openCorrections: 0, openGrievances: 0, officialChannelsVolunteers: 0 },
      posts: [],
      trashedItems: [],
      cbtPolls: [],
      corrections: [],
      channelsVolunteers: [],
      grievances: [],
      portalConfig: { dropdown_routes: [] },
      revisions: [],

      // Tab 1 filters & selection
      statusFilter: 'all',
      kindFilter: 'all',
      examFilter: 'all',
      districtFilter: 'all',
      langFilter: 'all',
      searchQ: '',
      selectedIds: new Set(),
      activePostDraft: emptyPostDraft(),
      postDirty: false,
      previewDevice: 'desktop',
      previewLang: 'en',
      previewTheme: 'light',

      // Tab 2 poll composer
      activePollDraft: emptyPollDraft(),

      // Tab 3 corrections
      corrStatus: 'all',
      corrSearch: '',
      urlChecks: {},

      // Tab 4 channels & volunteers
      vcKindFilter: 'all',
      vcSearch: '',
      activeVcDraft: emptyChannelDraft(),
      channelLinkChecks: {},

      // Tab 5 grievances
      grievFilter: 'all',
      activeGriev: null,
      indexNowResult: null,
      aiBusy: false,
      cbtAiSummary: null,
      triageResults: {}
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.tab === 'moderation') {
          e.preventDefault();
          savePost(false);
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function confirmDiscardIfDirty() {
      if (!state.postDirty) return true;
      return window.confirm('You have unsaved edits in the current thread inspector. Discard changes?');
    }

    function syncSidebarCounts() {
      if (window.CSOStudio) {
        if (typeof window.CSOStudio.setCommunityCount === 'function') {
          window.CSOStudio.setCommunityCount(state.kpis.totalThreads);
        }
        if (typeof window.CSOStudio.setCommunityModerationCount === 'function') {
          window.CSOStudio.setCommunityModerationCount(state.kpis.pendingModeration || state.kpis.totalThreads);
        }
      }
    }

    function selectPost(item, skipGuard) {
      if (!skipGuard && !confirmDiscardIfDirty()) return;
      if (!item) {
        state.activePostDraft = emptyPostDraft();
        state.revisions = [];
        state.postDirty = false;
        draw();
        return;
      }
      state.activePostDraft = Object.assign({}, item);
      state.postDirty = false;
      state.revisions = [];
      draw();
      if (item.ticket_id) {
        apiGet('?entityKind=post&entityKey=' + encodeURIComponent(item.ticket_id)).then(function (d) {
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
        state.posts = Array.isArray(d.posts) ? d.posts : [];
        state.trashedItems = Array.isArray(d.trashedItems) ? d.trashedItems : [];
        state.cbtPolls = Array.isArray(d.cbtPolls) ? d.cbtPolls : [];
        state.corrections = Array.isArray(d.corrections) ? d.corrections : [];
        state.channelsVolunteers = Array.isArray(d.channelsVolunteers) ? d.channelsVolunteers : [];
        state.grievances = Array.isArray(d.grievances) ? d.grievances : [];
        state.portalConfig = d.portalConfig || state.portalConfig;
        syncSidebarCounts();

        if (!preserveDraft) {
          if (state.posts.length) {
            var cur = state.posts.find(function (x) { return x.id === state.activePostDraft.id; }) || state.posts[0];
            state.activePostDraft = Object.assign({}, cur);
          } else {
            state.activePostDraft = emptyPostDraft();
          }
          state.postDirty = false;
        }
        if (state.grievances.length) {
          var curG = state.activeGriev ? state.grievances.find(function (g) { return g.id === state.activeGriev.id; }) : null;
          state.activeGriev = Object.assign({}, curG || state.grievances[0]);
        } else {
          state.activeGriev = null;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load Community Studio data.';
        draw();
      });
    }

    function filteredPosts() {
      var list = state.statusFilter === 'trashed' ? state.trashedItems : state.posts;
      var q = state.searchQ.trim().toLowerCase();
      return list.filter(function (p) {
        if (state.statusFilter === 'pending' && p.status !== 'pending') return false;
        if (state.statusFilter === 'approved' && p.status !== 'approved') return false;
        if (state.statusFilter === 'rejected' && p.status !== 'rejected') return false;
        if (state.statusFilter === 'pinned' && !p.is_pinned) return false;
        if (state.kindFilter !== 'all' && p.post_kind !== state.kindFilter) return false;
        if (state.examFilter !== 'all') {
          var et = String(p.exam_tag || '').toLowerCase();
          if (state.examFilter === 'other') {
            if (EXAM_TAGS.some(function (t) { return et.indexOf(t.toLowerCase()) >= 0; })) return false;
          } else if (et.indexOf(state.examFilter.toLowerCase()) < 0) {
            return false;
          }
        }
        if (state.districtFilter !== 'all' && String(p.district_slug || '').toLowerCase() !== state.districtFilter) return false;
        if (state.langFilter !== 'all' && String(p.lang_code || 'en') !== state.langFilter) return false;
        if (q) {
          var hay = [p.ticket_id, p.title, p.body, p.author_name, p.exam_tag, p.mentor_reply_en, p.mentor_reply_or].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
    }

    function savePost(scrubPiiNow) {
      var payload = Object.assign({}, state.activePostDraft, { scrub_pii: Boolean(scrubPiiNow) });
      if (!String(payload.title || '').trim() || String(payload.title).trim().length < 4) {
        return toast('Thread title must be at least 4 characters.', 'err');
      }
      apiPost({ action: 'save_post', post: payload }).then(function (res) {
        state.postDirty = false;
        toast(scrubPiiNow ? 'PII scrubbed & thread saved live.' : 'Thread & mentor reply saved (' + res.ticket_id + ').', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function moderateSingle(id, op) {
      var body = { action: 'moderate_post', id: id, op: op };
      if (op === 'delete_permanent') {
        if (!window.confirm('Permanently delete this community thread from D1? This cannot be undone.')) return;
        body.confirm = true;
      }
      apiPost(body).then(function () {
        toast('Updated thread (' + op + ').', 'ok');
        state.selectedIds.delete(id);
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runBulk(op) {
      var ids = Array.from(state.selectedIds);
      if (!ids.length) return;
      if (op === 'trash' && !window.confirm('Move ' + ids.length + ' selected thread(s) to Trash Bin?')) return;
      apiPost({ action: 'bulk_action', bulkOp: op, ids: ids }).then(function (res) {
        state.selectedIds.clear();
        toast('Bulk ' + op + ' completed on ' + res.affected + ' thread(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runDraftEditorialAnswer(postObj) {
      var target = postObj || state.activePostDraft;
      if (!target || (!String(target.title || '').trim() && !String(target.body || '').trim())) {
        return toast('Enter a thread title or question body before drafting an AI answer.', 'err');
      }
      state.aiBusy = true;
      draw();
      apiPost({
        action: 'draft_editorial_answer',
        id: target.id || '',
        title: target.title || '',
        body: target.body || '',
        exam_tag: target.exam_tag || 'Odisha Competitive Exams'
      }).then(function (res) {
        state.aiBusy = false;
        if (postObj && postObj.id !== state.activePostDraft.id) {
          state.activePostDraft = Object.assign({}, postObj);
        }
        state.activePostDraft.mentor_reply_en = res.reply_en || state.activePostDraft.mentor_reply_en;
        state.activePostDraft.mentor_reply_or = res.reply_or || state.activePostDraft.mentor_reply_or;
        if (res.pii_redacted) {
          state.activePostDraft.title = res.scrubbed_title || state.activePostDraft.title;
          state.activePostDraft.body = res.scrubbed_body || state.activePostDraft.body;
          state.activePostDraft.hasPiiWarning = false;
        }
        if (state.activePostDraft.id) {
          state.triageResults[state.activePostDraft.id] = {
            spam_score: res.spam_score,
            spam_flags: res.spam_flags || [],
            recommended_status: res.recommended_status
          };
        }
        state.postDirty = true;
        toast('✦ Drafted EN + ଓଡ଼ିଆ answer via ' + (res.provider || '$0 AI') + (res.pii_redacted ? ' (PII redacted)' : '') + ' · Spam risk: ' + Number(res.spam_score || 0) + '/100', 'ok');
        draw();
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runSeedStarterThreads() {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'seed_starter_threads' }).then(function (res) {
        state.aiBusy = false;
        toast('✦ ' + (res.message || ('Seeded ' + res.seeded + ' bilingual Odisha Q&As.')), 'ok');
        state.statusFilter = 'all';
        loadData(false);
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runTriageQueue() {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'triage_moderation_queue' }).then(function (res) {
        state.aiBusy = false;
        (res.results || []).forEach(function (r) { state.triageResults[r.id] = r; });
        toast('✦ Triaged ' + Number(res.triaged || 0) + ' pending thread(s) · PII redacted: ' + Number(res.piiRedactedCount || 0), 'ok');
        loadData(true);
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runRestoreSelected(targetStatus) {
      var ids = Array.from(state.selectedIds);
      if (!ids.length) return toast('Select at least one trashed thread to restore.', 'err');
      apiPost({ action: 'restore_item', ids: ids, targetStatus: targetStatus || 'approved' }).then(function (res) {
        state.selectedIds.clear();
        toast('↺ Restored ' + Number(res.restored || 0) + ' thread(s) to ' + (res.status || 'approved') + '.', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runEmptyTrash() {
      if (!state.trashedItems.length) return toast('Trash Bin is already empty.', 'ok');
      if (!window.confirm('Permanently delete all ' + state.trashedItems.length + ' trashed thread(s) from D1? Active threads, CBT polls, and channels will NOT be touched.')) return;
      apiPost({ action: 'empty_trash', confirm: true }).then(function (res) {
        state.selectedIds.clear();
        toast('🔥 Permanently purged ' + Number(res.purged || 0) + ' trashed thread(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function runSummarizeCbtPoll(pollId) {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'summarize_cbt_poll', id: pollId || '', apply: Boolean(pollId) }).then(function (res) {
        state.aiBusy = false;
        state.cbtAiSummary = res;
        if (pollId && state.activePollDraft && state.activePollDraft.id === pollId) {
          state.activePollDraft.mentor_takeaway = res.summary_en || state.activePollDraft.mentor_takeaway;
          state.activePollDraft.good_attempts_range = res.good_attempts_range || state.activePollDraft.good_attempts_range;
        }
        toast('✦ CBT shift summary generated via ' + (res.provider || '$0 AI') + '.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function runVerifyChannelLinks(singleId) {
      state.aiBusy = true;
      draw();
      apiPost({ action: 'verify_channel_links', id: singleId || '' }).then(function (res) {
        state.aiBusy = false;
        (res.results || []).forEach(function (r) { state.channelLinkChecks[r.id] = r; });
        toast('🔗 Verified ' + Number(res.checked || 0) + ' channel link(s): ' + Number(res.okCount || 0) + ' OK, ' + Number(res.brokenCount || 0) + ' issue(s).', res.brokenCount ? 'err' : 'ok');
        draw();
      }).catch(function (err) {
        state.aiBusy = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function buildTopBar() {
      var bar = el('div', 'cm526-bar');
      var left = el('div', 'cm526-group');
      left.appendChild(btn('+ Post Official Q&A / Note', 'cm526-btn--primary', function () {
        if (!confirmDiscardIfDirty()) return;
        state.tab = 'moderation';
        state.activePostDraft = emptyPostDraft();
        state.revisions = [];
        state.postDirty = false;
        draw();
      }));
      left.appendChild(btn('+ New CBT Shift Poll', '', function () {
        state.tab = 'polls';
        state.activePollDraft = emptyPollDraft();
        draw();
      }));
      left.appendChild(btn('+ Add Official Channel / Volunteer', '', function () {
        state.tab = 'channels';
        state.activeVcDraft = emptyChannelDraft();
        draw();
      }));
      if (state.kpis.pendingModeration > 0) {
        left.appendChild(btn(state.aiBusy ? 'Triaging…' : '✦ Triage Pending Queue ($0 AI)', 'cm526-btn--info', runTriageQueue, { disabled: state.aiBusy }));
      }

      var right = el('div', 'cm526-group');
      var prevA = el('a', 'cm526-btn', 'Preview Draft Portal ↗');
      prevA.href = '/community/?preview=draft';
      prevA.target = '_blank';
      prevA.rel = 'noopener noreferrer';
      right.appendChild(prevA);

      var liveA = el('a', 'cm526-btn', 'Open Live /community/ ↗');
      liveA.href = '/community/';
      liveA.target = '_blank';
      liveA.rel = 'noopener noreferrer';
      right.appendChild(liveA);

      var syncInfo = fmtIstSync(state.syncedAt);
      var syncPill = el('span', 'cm526-pill', 'Synced ' + syncInfo.text);
      if (syncInfo.utc) syncPill.title = 'Raw UTC: ' + syncInfo.utc;
      right.appendChild(syncPill);
      right.appendChild(btn('↻ Refresh', '', function () { loadData(true); }));

      bar.appendChild(left);
      bar.appendChild(right);
      return bar;
    }

    function buildKpiStrip() {
      var grid = el('div', 'cm526-kpis');
      var cards = [
        { lbl: 'Forum Threads (CSO-Q*)', val: state.kpis.totalThreads, cls: '', onClick: function () { state.tab = 'moderation'; state.statusFilter = 'all'; draw(); } },
        { lbl: 'Pending Moderation', val: state.kpis.pendingModeration, cls: state.kpis.pendingModeration > 0 ? 'cm526-kpi--warn' : '', onClick: function () { state.tab = 'moderation'; state.statusFilter = 'pending'; draw(); } },
        { lbl: 'CBT Shift Reviews', val: state.kpis.cbtShiftReviews, cls: '', onClick: function () { state.tab = 'polls'; draw(); } },
        { lbl: 'Corrections & Dead Links', val: state.kpis.openCorrections, cls: state.kpis.openCorrections > 0 ? 'cm526-kpi--warn' : '', onClick: function () { state.tab = 'corrections'; draw(); } },
        { lbl: 'Open Grievances (CSO-G*)', val: state.kpis.openGrievances, cls: state.kpis.openGrievances > 0 ? 'cm526-kpi--err' : '', onClick: function () { state.tab = 'grievances'; draw(); } },
        { lbl: 'Official Channels & Volunteers', val: state.kpis.officialChannelsVolunteers, cls: '', onClick: function () { state.tab = 'channels'; draw(); } }
      ];
      cards.forEach(function (c) {
        var b = el('button', 'cm526-kpi' + (c.cls ? ' ' + c.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'cm526-kpi__lbl', c.lbl));
        b.appendChild(el('span', 'cm526-kpi__val', String(c.val || 0)));
        b.addEventListener('click', c.onClick);
        grid.appendChild(b);
      });
      return grid;
    }

    function buildTabs() {
      var row = el('div', 'cm526-tabs');
      var defs = [
        { id: 'moderation', label: 'Moderation Queue (' + state.kpis.pendingModeration + ' pending)' },
        { id: 'polls', label: 'CBT Poll & Review Monitor (' + state.cbtPolls.length + ')' },
        { id: 'corrections', label: 'Citizen Corrections & Dead Links (' + state.kpis.openCorrections + ' open)' },
        { id: 'channels', label: 'Official Channels & Volunteers (' + state.channelsVolunteers.length + ')' },
        { id: 'broadcasts', label: '📣 Broadcast & Digests' },
        { id: 'grievances', label: 'Grievances (CSO-G*) & Dropdown Menu (' + state.kpis.openGrievances + ' open)' }
      ];
      defs.forEach(function (t) {
        row.appendChild(btn(t.label, state.tab === t.id ? 'is-active' : '', function () {
          state.tab = t.id;
          draw();
        }));
      });
      return row;
    }

    // -----------------------------------------------------------------------
    // TAB 1: MODERATION QUEUE & SPLIT-SCREEN CSO-Q* INSPECTOR
    // -----------------------------------------------------------------------
    function buildModerationTab() {
      var frag = document.createDocumentFragment();
      var filterCard = el('div', 'cm526-card cm526-filters');

      var statusPills = el('div', 'cm526-pill-row');
      [
        ['all', 'All (' + state.posts.length + ')'],
        ['pending', 'Pending (' + state.posts.filter(function (p) { return p.status === 'pending'; }).length + ')'],
        ['approved', 'Approved (' + state.posts.filter(function (p) { return p.status === 'approved'; }).length + ')'],
        ['pinned', 'Pinned (' + state.posts.filter(function (p) { return p.is_pinned; }).length + ')'],
        ['rejected', 'Rejected (' + state.posts.filter(function (p) { return p.status === 'rejected'; }).length + ')'],
        ['trashed', 'Trash Bin (' + state.trashedItems.length + ')']
      ].forEach(function (pair) {
        statusPills.appendChild(btn(pair[1], 'cm526-btn--sm' + (state.statusFilter === pair[0] ? ' is-active' : ''), function () {
          state.statusFilter = pair[0];
          state.selectedIds.clear();
          draw();
        }));
      });
      filterCard.appendChild(statusPills);

      var fGrid = el('div', 'cm526-filter-grid');
      var selKind = el('select', 'cm526-select');
      [
        ['all', 'All Categories'],
        ['doubt', 'Ask a Doubt / Exam Q&A'],
        ['review', 'Exam Reviews & Shift Analysis'],
        ['story', 'Success Stories & Topper Notes'],
        ['logistics', 'Exam-Center Logistics']
      ].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.kindFilter === o[0]) op.selected = true;
        selKind.appendChild(op);
      });
      selKind.addEventListener('change', function () { state.kindFilter = selKind.value; draw(); });
      fGrid.appendChild(selKind);

      var selExam = el('select', 'cm526-select');
      var examOpts = [['all', 'All Exam Tags']].concat(EXAM_TAGS.map(function (t) { return [t, t]; })).concat([['other', 'Other Exams']]);
      examOpts.forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.examFilter === o[0]) op.selected = true;
        selExam.appendChild(op);
      });
      selExam.addEventListener('change', function () { state.examFilter = selExam.value; draw(); });
      fGrid.appendChild(selExam);

      var selDist = el('select', 'cm526-select');
      var dOptAll = el('option', '', 'All 30 Districts');
      dOptAll.value = 'all';
      if (state.districtFilter === 'all') dOptAll.selected = true;
      selDist.appendChild(dOptAll);
      ODISHA_DISTRICTS.forEach(function (d) {
        var op = el('option', '', fmtDistrict(d));
        op.value = d;
        if (state.districtFilter === d) op.selected = true;
        selDist.appendChild(op);
      });
      selDist.addEventListener('change', function () { state.districtFilter = selDist.value; draw(); });
      fGrid.appendChild(selDist);

      var selLang = el('select', 'cm526-select');
      [['all', 'EN + ଓଡ଼ିଆ'], ['en', 'English Only'], ['or', 'ଓଡ଼ିଆ Posts']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (state.langFilter === o[0]) op.selected = true;
        selLang.appendChild(op);
      });
      selLang.addEventListener('change', function () { state.langFilter = selLang.value; draw(); });
      fGrid.appendChild(selLang);

      var searchIn = el('input', 'cm526-input');
      searchIn.type = 'search';
      searchIn.placeholder = 'Search CSO-Q*, title, author, reply...';
      searchIn.value = state.searchQ;
      searchIn.addEventListener('input', function () { state.searchQ = searchIn.value; draw(); });
      fGrid.appendChild(searchIn);

      filterCard.appendChild(fGrid);
      frag.appendChild(filterCard);

      var items = filteredPosts();
      var selCount = state.selectedIds.size;
      var bulk = el('div', 'cm526-bulk-bar ' + (selCount > 0 ? 'is-expanded' : 'is-compact'));
      var bLeft = el('div', 'cm526-group');
      var lblAll = el('label', 'cm526-check-inline');
      var cbAll = document.createElement('input');
      cbAll.type = 'checkbox';
      cbAll.checked = items.length > 0 && selCount === items.length;
      cbAll.addEventListener('change', function () {
        if (cbAll.checked) items.forEach(function (it) { state.selectedIds.add(it.id); });
        else state.selectedIds.clear();
        draw();
      });
      lblAll.appendChild(cbAll);
      lblAll.appendChild(document.createTextNode('Select All (' + items.length + ')'));
      bLeft.appendChild(lblAll);
      bLeft.appendChild(el('span', 'cm526-muted', selCount > 0 ? (selCount + ' selected') : (items.length + ' thread(s) shown')));
      bulk.appendChild(bLeft);

      var bRight = el('div', 'cm526-group');
      if (state.statusFilter === 'trashed') {
        if (selCount > 0) {
          bRight.appendChild(btn('↺ Restore Selected (Approved)', 'cm526-btn--ok cm526-btn--sm', function () { runRestoreSelected('approved'); }));
          bRight.appendChild(btn('↺ Restore Selected (Pending)', 'cm526-btn--info cm526-btn--sm', function () { runRestoreSelected('pending'); }));
          bRight.appendChild(btn('Clear Selection', 'cm526-btn--sm', function () { state.selectedIds.clear(); draw(); }));
        }
        bRight.appendChild(btn('🔥 Empty Trash Permanently', 'cm526-btn--danger cm526-btn--sm', runEmptyTrash, { disabled: state.trashedItems.length === 0 }));
      } else if (selCount > 0) {
        bRight.appendChild(btn('Approve', 'cm526-btn--ok cm526-btn--sm', function () { runBulk('approve'); }));
        bRight.appendChild(btn('Reject', 'cm526-btn--warn cm526-btn--sm', function () { runBulk('reject'); }));
        bRight.appendChild(btn('Pin', 'cm526-btn--sm', function () { runBulk('pin'); }));
        bRight.appendChild(btn('Unpin', 'cm526-btn--sm', function () { runBulk('unpin'); }));
        bRight.appendChild(btn('Trash', 'cm526-btn--danger cm526-btn--sm', function () { runBulk('trash'); }));
        bRight.appendChild(btn('Clear Selection', 'cm526-btn--sm', function () { state.selectedIds.clear(); draw(); }));
      } else {
        bRight.appendChild(btn('Export CSV', 'cm526-btn--sm', function () {
          exportCsv('csodisha-community-threads.csv', items.map(function (p) {
            return {
              ticket_id: p.ticket_id,
              status: p.status,
              kind: p.post_kind,
              exam_tag: p.exam_tag,
              district: p.district_slug,
              author: p.author_name,
              title: p.title,
              pinned: p.is_pinned ? 'yes' : 'no',
              mentor_reply_en: p.mentor_reply_en
            };
          }));
        }));
      }
      bulk.appendChild(bRight);
      frag.appendChild(bulk);

      if (state.statusFilter === 'trashed') {
        var tBar = el('div', 'cm526-trash-bar');
        tBar.appendChild(el('span', '', '🗑️ Trash Bin (' + state.trashedItems.length + ') — Select threads to restore or permanently empty Trash without affecting active polls or channels.'));
        var tActs = el('div', 'cm526-group');
        tActs.appendChild(btn('↺ Restore Selected', 'cm526-btn--ok cm526-btn--sm', function () { runRestoreSelected('approved'); }, { disabled: selCount === 0 }));
        tActs.appendChild(btn('🔥 Empty Trash Permanently', 'cm526-btn--danger cm526-btn--sm', runEmptyTrash, { disabled: state.trashedItems.length === 0 }));
        tBar.appendChild(tActs);
        frag.appendChild(tBar);
      }

      // Split screen
      var split = el('div', 'cm526-split');
      var listCol = el('div', 'cm526-list');

      if (!items.length) {
        if (state.statusFilter !== 'trashed' && state.posts.length === 0) {
          var smartBox = el('div', 'cm526-empty-cta');
          smartBox.appendChild(el('h4', '', 'No Active Forum Threads (CSO-Q*) Yet'));
          smartBox.appendChild(el('p', '', 'Seed 6 flagship bilingual (EN + ଓଡ଼ିଆ) Odisha aspirant Q&As with verified editorial answers in 1 click, or jump directly to your active CBT Shift Polls & Official Channels.'));
          var ctaRow = el('div', 'cm526-group');
          ctaRow.appendChild(btn(state.aiBusy ? 'Seeding Starter Q&As…' : '✦ Seed 6 Bilingual Starter Q&As', 'cm526-btn--primary', runSeedStarterThreads, { disabled: state.aiBusy }));
          if (state.cbtPolls.length > 0) {
            ctaRow.appendChild(btn('View Active CBT Reviews (' + state.cbtPolls.length + ') →', 'cm526-btn--info', function () { state.tab = 'polls'; draw(); }));
          }
          if (state.channelsVolunteers.length > 0) {
            ctaRow.appendChild(btn('View Official Channels (' + state.channelsVolunteers.length + ') →', 'cm526-btn--ok', function () { state.tab = 'channels'; draw(); }));
          }
          if (state.trashedItems.length > 0) {
            ctaRow.appendChild(btn('Inspect Trash Bin (' + state.trashedItems.length + ')', 'cm526-btn--warn', function () { state.statusFilter = 'trashed'; draw(); }));
          }
          smartBox.appendChild(ctaRow);
          listCol.appendChild(smartBox);
        } else {
          listCol.appendChild(el('div', 'cm526-empty', 'No community threads match the active filter.'));
        }
      } else {
        items.forEach(function (item) {
          var row = el('article', 'cm526-row' + (state.activePostDraft.id === item.id ? ' is-selected' : ''));
          var top = el('div', 'cm526-row__top');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = state.selectedIds.has(item.id);
          cb.setAttribute('aria-label', 'Select ' + item.ticket_id);
          cb.addEventListener('change', function () {
            if (cb.checked) state.selectedIds.add(item.id);
            else state.selectedIds.delete(item.id);
            draw();
          });
          top.appendChild(cb);

          var body = el('div', 'cm526-row__body');
          body.appendChild(el('h4', 'cm526-row__title', item.ticket_id + ' · ' + item.title));
          body.appendChild(el('p', 'cm526-row__sub', (item.body || '').slice(0, 145) + ((item.body || '').length > 145 ? '…' : '')));

          var pills = el('div', 'cm526-meta-pills');
          pills.appendChild(el('span', 'cm526-pill ' + (item.status === 'approved' ? 'cm526-pill--ok' : item.status === 'pending' ? 'cm526-pill--warn' : 'cm526-pill--err'), item.status.toUpperCase()));
          pills.appendChild(el('span', 'cm526-pill', POST_KIND_LABELS[item.post_kind] || item.post_kind));
          if (item.exam_tag) pills.appendChild(el('span', 'cm526-pill cm526-pill--info', item.exam_tag));
          if (item.district_slug) pills.appendChild(el('span', 'cm526-pill', fmtDistrict(item.district_slug)));
          if (item.is_pinned) pills.appendChild(el('span', 'cm526-pill cm526-pill--ok', 'Pinned'));
          if (item.mentor_reply_en || item.mentor_reply_or) pills.appendChild(el('span', 'cm526-pill cm526-pill--info', item.enOrParity === 'bilingual' ? 'EN+ଓଡ଼ିଆ Reply' : 'Mentor Replied'));
          if (item.hasPiiWarning) pills.appendChild(el('span', 'cm526-pill cm526-pill--err', 'PII Warning'));
          var trInfo = state.triageResults[item.id];
          if (trInfo) {
            pills.appendChild(el('span', 'cm526-pill ' + (Number(trInfo.spam_score || 0) >= 50 ? 'cm526-pill--err' : 'cm526-pill--ok'), 'Spam Risk: ' + Number(trInfo.spam_score || 0) + '/100'));
          }
          body.appendChild(pills);
          top.appendChild(body);
          row.appendChild(top);

          var acts = el('div', 'cm526-row__acts');
          if (state.statusFilter === 'trashed') {
            acts.appendChild(btn('↺ Restore (Approved)', 'cm526-btn--ok cm526-btn--act', function () {
              apiPost({ action: 'restore_item', id: item.id, targetStatus: 'approved' }).then(function () {
                toast('Restored thread to Approved.', 'ok');
                loadData(false);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            acts.appendChild(btn('↺ Restore (Pending)', 'cm526-btn--info cm526-btn--act', function () {
              apiPost({ action: 'restore_item', id: item.id, targetStatus: 'pending' }).then(function () {
                toast('Restored thread to Pending.', 'ok');
                loadData(false);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
            acts.appendChild(btn('Delete Forever', 'cm526-btn--danger cm526-btn--act', function () { moderateSingle(item.id, 'delete_permanent'); }));
          } else {
            if (item.status !== 'approved') {
              acts.appendChild(btn('Approve', 'cm526-btn--ok cm526-btn--act', function () { moderateSingle(item.id, 'approve'); }));
              acts.appendChild(btn('✦ Draft Verified Answer (EN + ଓଡ଼ିଆ)', 'cm526-btn--info cm526-btn--act', function () { runDraftEditorialAnswer(item); }, { disabled: state.aiBusy }));
            } else {
              acts.appendChild(btn('Reject', 'cm526-btn--warn cm526-btn--act', function () { moderateSingle(item.id, 'reject'); }));
            }
            acts.appendChild(btn(item.is_pinned ? 'Unpin' : 'Pin', 'cm526-btn--act', function () { moderateSingle(item.id, item.is_pinned ? 'unpin' : 'pin'); }));
            acts.appendChild(btn('Mentor Reply / Edit', 'cm526-btn--info cm526-btn--act', function () { selectPost(item); }));
            acts.appendChild(btn('Trash', 'cm526-btn--danger cm526-btn--act', function () { moderateSingle(item.id, 'trash'); }));
          }
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Inspector
      split.appendChild(buildPostInspector());
      frag.appendChild(split);
      return frag;
    }

    function buildPostInspector() {
      var d = state.activePostDraft;
      var card = el('div', 'cm526-card cm526-sticky');
      var head = el('div', 'cm526-head');
      head.appendChild(el('h3', '', d.id ? ('Inspect Thread: ' + d.ticket_id) : 'Compose Official Q&A / Topper Note'));
      var hRight = el('div', 'cm526-group');
      if (state.postDirty) hRight.appendChild(el('span', 'cm526-pill cm526-pill--warn', 'Unsaved'));
      if (d.id) {
        hRight.appendChild(btn('+ New Thread', 'cm526-btn--sm', function () { selectPost(null); }));
      }
      head.appendChild(hRight);
      card.appendChild(head);

      // PII Warning Banner
      if (d.hasPiiWarning) {
        var pii = el('div', 'cm526-pii-banner');
        pii.appendChild(el('span', '', 'Potential Phone Number or Aadhaar ID detected in thread text.'));
        pii.appendChild(btn('Scrub Phone/Aadhaar PII', 'cm526-btn--danger cm526-btn--sm', function () { savePost(true); }));
        card.appendChild(pii);
      }

      // Live Responsive Thread Preview
      var prevShell = el('div', 'cm526-preview-shell');
      var prevBar = el('div', 'cm526-preview-bar');
      prevBar.appendChild(el('span', 'cm526-muted', 'Live Thread Preview'));
      var pBtns = el('div', 'cm526-group');
      pBtns.appendChild(btn('Desktop', 'cm526-btn--sm' + (state.previewDevice === 'desktop' ? ' is-active' : ''), function () { state.previewDevice = 'desktop'; draw(); }));
      pBtns.appendChild(btn('Mobile 390px', 'cm526-btn--sm' + (state.previewDevice === 'mobile' ? ' is-active' : ''), function () { state.previewDevice = 'mobile'; draw(); }));
      pBtns.appendChild(btn('EN', 'cm526-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), function () { state.previewLang = 'en'; draw(); }));
      pBtns.appendChild(btn('ଓଡ଼ିଆ', 'cm526-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), function () { state.previewLang = 'or'; draw(); }));
      pBtns.appendChild(btn('Light', 'cm526-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), function () { state.previewTheme = 'light'; draw(); }));
      pBtns.appendChild(btn('Dark', 'cm526-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), function () { state.previewTheme = 'dark'; draw(); }));
      prevBar.appendChild(pBtns);
      prevShell.appendChild(prevBar);

      var stage = el('div', 'cm526-preview-stage' + (state.previewDevice === 'mobile' ? ' is-mobile' : ''));
      var pCard = el('div', 'cm526-preview-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));
      var pPills = el('div', 'cm526-meta-pills');
      pPills.appendChild(el('span', 'cm526-pill cm526-pill--info', d.ticket_id || 'CSO-QNEW'));
      pPills.appendChild(el('span', 'cm526-pill', POST_KIND_LABELS[d.post_kind] || d.post_kind));
      if (d.exam_tag) pPills.appendChild(el('span', 'cm526-pill', d.exam_tag));
      if (d.is_pinned) pPills.appendChild(el('span', 'cm526-pill cm526-pill--ok', 'Pinned'));
      pCard.appendChild(pPills);
      pCard.appendChild(el('h4', '', d.title || 'Untitled Aspirant Thread'));
      pCard.appendChild(el('p', '', d.body || 'Enter thread question, exam review, or topper note below…'));
      var replyPreview = state.previewLang === 'or' ? (d.mentor_reply_or || d.mentor_reply_en) : (d.mentor_reply_en || d.mentor_reply_or);
      if (replyPreview) {
        var rBox = el('div', 'cm526-preview-reply');
        rBox.appendChild(el('strong', '', (d.mentor_badge || 'CSOdisha Verified Mentor') + ': '));
        rBox.appendChild(document.createTextNode(replyPreview));
        pCard.appendChild(rBox);
      }
      stage.appendChild(pCard);
      prevShell.appendChild(stage);
      card.appendChild(prevShell);

      // Native Form
      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        savePost(false);
      });

      var grid = el('div', 'cm526-form-grid');
      function markDirty() { state.postDirty = true; }

      function addInputField(label, val, full, onInput, placeholder) {
        var f = el('div', 'cm526-field' + (full ? ' cm526-field--full' : ''));
        f.appendChild(el('label', '', label));
        var inp = el('input', 'cm526-input');
        inp.value = val || '';
        if (placeholder) inp.placeholder = placeholder;
        inp.addEventListener('input', function () { onInput(inp.value); markDirty(); });
        f.appendChild(inp);
        grid.appendChild(f);
      }

      function addSelectField(label, val, opts, onChange) {
        var f = el('div', 'cm526-field');
        f.appendChild(el('label', '', label));
        var sel = el('select', 'cm526-select');
        opts.forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (String(val) === String(o[0])) op.selected = true;
          sel.appendChild(op);
        });
        sel.addEventListener('change', function () { onChange(sel.value); markDirty(); draw(); });
        f.appendChild(sel);
        grid.appendChild(f);
      }

      function addAreaField(label, val, onInput, placeholder) {
        var f = el('div', 'cm526-field cm526-field--full');
        f.appendChild(el('label', '', label));
        var ta = el('textarea', 'cm526-textarea');
        ta.value = val || '';
        if (placeholder) ta.placeholder = placeholder;
        ta.addEventListener('input', function () { onInput(ta.value); markDirty(); });
        f.appendChild(ta);
        grid.appendChild(f);
        return f;
      }

      // Thread Headline + live CSO-Q* · /community/q/<slug>/ preview pill
      var titleField = el('div', 'cm526-field cm526-field--full');
      titleField.appendChild(el('label', '', 'Thread Headline / Doubt Title *'));
      var titleInp = el('input', 'cm526-input');
      titleInp.value = d.title || '';
      titleInp.placeholder = 'e.g., OSSSC CRE e-District Resident Certificate Validity';
      var pathPill = el('span', 'cm526-path-pill', (d.ticket_id && d.ticket_id !== 'NEW' ? d.ticket_id : 'CSO-Q*') + ' · /community/q/' + (d.slug || slugifyLocal(d.title, 'new-thread')) + '/');
      titleInp.addEventListener('input', function () {
        d.title = titleInp.value;
        var previewSlug = d.id && d.slug ? d.slug : slugifyLocal(d.title, 'new-thread');
        pathPill.textContent = (d.ticket_id && d.ticket_id !== 'NEW' ? d.ticket_id : 'CSO-Q*') + ' · /community/q/' + previewSlug + '/';
        markDirty();
      });
      titleField.append(titleInp, pathPill);
      grid.appendChild(titleField);
      addSelectField('Live Dropdown Category', d.post_kind, [
        ['doubt', 'Ask a Doubt / Exam Q&A'],
        ['review', 'Exam Reviews & Shift Analysis'],
        ['story', 'Success Stories & Topper Notes'],
        ['logistics', 'Exam-Center Logistics']
      ], function (v) { d.post_kind = v; });

      addSelectField('Moderation Status', d.status, [
        ['approved', 'Approved (Live)'],
        ['pending', 'Pending Review'],
        ['rejected', 'Rejected / Hidden']
      ], function (v) { d.status = v; });

      addInputField('Exam Tag', d.exam_tag, false, function (v) { d.exam_tag = v; }, 'OSSSC-CRE, OSSC-CGL, OPSC-OAS...');
      addSelectField('Odisha District', d.district_slug || 'all-odisha', ODISHA_DISTRICTS.map(function (ds) { return [ds, fmtDistrict(ds)]; }), function (v) { d.district_slug = v; });
      addSelectField('Primary Language', d.lang_code || 'en', [['en', 'English'], ['or', 'ଓଡ଼ିଆ (Odia)']], function (v) { d.lang_code = v; });
      addInputField('Author Display Name', d.author_name, false, function (v) { d.author_name = v; }, 'CSOdisha Editorial Desk');

      addAreaField('Thread Body / Aspirant Post', d.body, function (v) { d.body = v; }, 'Write detailed question, shift feedback, or topper guide...');

      // 4 One-Click Odisha Mentor Reply Templates + $0 AI Verified Answer Drafter
      var tplField = el('div', 'cm526-field cm526-field--full');
      tplField.appendChild(el('label', '', 'Quick Odisha Mentor Reply Templates & $0 AI Drafter (EN + ଓଡ଼ିଆ)'));
      var tplBar = el('div', 'cm526-tpl-bar');
      tplBar.appendChild(btn(state.aiBusy ? '✦ Drafting EN + ଓଡ଼ିଆ…' : '✦ Draft Verified Answer (EN + ଓଡ଼ିଆ)', 'cm526-btn--primary cm526-btn--sm', function () { runDraftEditorialAnswer(d); }, { disabled: state.aiBusy }));
      MENTOR_TEMPLATES.forEach(function (tpl) {
        tplBar.appendChild(btn(tpl.label, 'cm526-btn--sm', function () {
          d.mentor_reply_en = tpl.en;
          d.mentor_reply_or = tpl.or;
          state.postDirty = true;
          draw();
          toast('Inserted "' + tpl.label + '" bilingual reply template.', 'ok');
        }));
      });
      tplField.appendChild(tplBar);
      grid.appendChild(tplField);

      addAreaField('Official Mentor Reply (English)', d.mentor_reply_en, function (v) { d.mentor_reply_en = v; }, 'Verified official guidance in English...');
      addAreaField('Official Mentor Reply (ଓଡ଼ିଆ — Odia)', d.mentor_reply_or, function (v) { d.mentor_reply_or = v; }, 'ଯାଞ୍ଚିତ ଅଫିସିଆଲ୍ ମାର୍ଗଦର୍ଶନ ଓଡ଼ିଆରେ...');
      addInputField('Mentor Badge Label', d.mentor_badge, true, function (v) { d.mentor_badge = v; }, 'CSOdisha Verified Mentor');

      var flagsField = el('div', 'cm526-field cm526-field--full');
      var flagGroup = el('div', 'cm526-group');
      var lblPin = el('label', 'cm526-check-inline');
      var cbPin = document.createElement('input');
      cbPin.type = 'checkbox';
      cbPin.checked = Boolean(d.is_pinned);
      cbPin.addEventListener('change', function () { d.is_pinned = cbPin.checked ? 1 : 0; markDirty(); });
      lblPin.appendChild(cbPin);
      lblPin.appendChild(document.createTextNode('Pin Thread to Top'));
      flagGroup.appendChild(lblPin);

      var lblFaq = el('label', 'cm526-check-inline');
      var cbFaq = document.createElement('input');
      cbFaq.type = 'checkbox';
      cbFaq.checked = Boolean(d.is_featured_faq);
      cbFaq.addEventListener('change', function () { d.is_featured_faq = cbFaq.checked ? 1 : 0; markDirty(); });
      lblFaq.appendChild(cbFaq);
      lblFaq.appendChild(document.createTextNode('Featured Topper / Verified FAQ'));
      flagGroup.appendChild(lblFaq);
      flagsField.appendChild(flagGroup);
      grid.appendChild(flagsField);

      form.appendChild(grid);

      var foot = el('div', 'cm526-composer-foot');
      foot.appendChild(el('span', 'cm526-muted', 'Shortcut: Ctrl+S to save live & purge edge cache'));
      var fActs = el('div', 'cm526-group');
      fActs.appendChild(btn('Scrub PII & Save', 'cm526-btn--warn cm526-btn--sm', function () { savePost(true); }));
      fActs.appendChild(btn(d.id ? 'Save Thread & Reply' : 'Publish Official Thread', 'cm526-btn--primary', null, { type: 'submit' }));
      foot.appendChild(fActs);
      form.appendChild(foot);
      card.appendChild(form);

      // 5-Version Rollback History
      if (state.revisions.length) {
        var rList = el('div', 'cm526-rev-list');
        rList.appendChild(el('strong', 'cm526-muted', 'Recent Snapshots (5-Version Rollback):'));
        state.revisions.forEach(function (rv) {
          var ri = el('div', 'cm526-rev-item');
          ri.appendChild(el('span', '', rv.label + ' · ' + fmtUtcTime(rv.created_at)));
          ri.appendChild(btn('Rollback', 'cm526-btn--sm', function () {
            if (!window.confirm('Restore thread to snapshot "' + rv.label + '"?')) return;
            apiPost({ action: 'rollback_revision', revision_id: rv.id }).then(function () {
              toast('Thread restored from snapshot.', 'ok');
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
    // TAB 2: MULTI-SHIFT CBT POLL & REVIEW MONITOR
    // -----------------------------------------------------------------------
    function buildPollsTab() {
      var frag = document.createDocumentFragment();
      var topBar = el('div', 'cm526-card cm526-head');
      topBar.appendChild(el('h3', '', 'CBT Shift Poll & Student Review Monitor (' + state.cbtPolls.length + ' active shift polls)'));
      topBar.appendChild(btn(state.aiBusy ? 'Summarizing…' : '✦ Summarize Shift Reviews ($0 AI)', 'cm526-btn--primary cm526-btn--sm', function () { runSummarizeCbtPoll(''); }, { disabled: state.aiBusy || !state.cbtPolls.length }));
      frag.appendChild(topBar);

      if (state.cbtAiSummary) {
        var sumBox = el('div', 'cm526-ai-summary');
        sumBox.appendChild(el('strong', '', '✦ Bilingual CBT Shift Summary (' + (state.cbtAiSummary.provider || '$0 AI') + ') · Good Attempts: ' + (state.cbtAiSummary.good_attempts_range || 'See shift')));
        sumBox.appendChild(el('div', '', 'EN: ' + (state.cbtAiSummary.summary_en || '')));
        if (state.cbtAiSummary.summary_or) sumBox.appendChild(el('div', '', 'ଓଡ଼ିଆ: ' + state.cbtAiSummary.summary_or));
        frag.appendChild(sumBox);
      }

      var split = el('div', 'cm526-split');
      var listCol = el('div', 'cm526-list');

      if (!state.cbtPolls.length) {
        listCol.appendChild(el('div', 'cm526-empty', 'No CBT shift polls yet. Add one using the composer on the right.'));
      } else {
        state.cbtPolls.forEach(function (pl) {
          var row = el('article', 'cm526-row' + (state.activePollDraft.id === pl.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'cm526-row__title', pl.exam_title + ' — ' + pl.shift_label));
          var pills = el('div', 'cm526-meta-pills');
          pills.appendChild(el('span', 'cm526-pill ' + (Number(pl.is_active) === 1 ? 'cm526-pill--ok' : 'cm526-pill--warn'), Number(pl.is_active) === 1 ? 'LIVE' : 'PAUSED'));
          pills.appendChild(el('span', 'cm526-pill cm526-pill--info', pl.exam_slug));
          if (pl.exam_date) pills.appendChild(el('span', 'cm526-pill', pl.exam_date));
          if (pl.good_attempts_range) pills.appendChild(el('span', 'cm526-pill', 'Good Attempts: ' + pl.good_attempts_range));
          (pl.hard_sections || []).forEach(function (hs) {
            pills.appendChild(el('span', 'cm526-pill cm526-pill--err', hs));
          });
          row.appendChild(pills);

          // CSP-Safe Stepped Visual Difficulty Bar
          var track = el('div', 'cm526-diff-track');
          track.appendChild(el('div', 'cm526-diff-seg cm526-diff-seg--easy ' + stepWidthClass(pl.easy_pct)));
          track.appendChild(el('div', 'cm526-diff-seg cm526-diff-seg--mod ' + stepWidthClass(pl.moderate_pct)));
          track.appendChild(el('div', 'cm526-diff-seg cm526-diff-seg--hard ' + stepWidthClass(pl.hard_pct)));
          row.appendChild(track);

          var leg = el('div', 'cm526-diff-legend');
          leg.appendChild(el('span', '', 'Easy: ' + pl.easy_pct + '% (' + pl.easy_votes + ')'));
          leg.appendChild(el('span', '', 'Moderate: ' + pl.moderate_pct + '% (' + pl.moderate_votes + ')'));
          leg.appendChild(el('span', '', 'Lengthy/Hard: ' + pl.hard_pct + '% (' + pl.hard_votes + ')'));
          row.appendChild(leg);

          if (pl.mentor_takeaway) row.appendChild(el('p', 'cm526-row__sub', pl.mentor_takeaway));

          var acts = el('div', 'cm526-row__acts');
          acts.appendChild(btn('Edit Poll', 'cm526-btn--info cm526-btn--act', function () {
            state.activePollDraft = Object.assign({}, pl, { hard_sections_csv: (pl.hard_sections || []).join(', ') });
            draw();
          }));
          acts.appendChild(btn('✦ Summarize Shift Reviews', 'cm526-btn--ok cm526-btn--act', function () {
            runSummarizeCbtPoll(pl.id);
          }, { disabled: state.aiBusy }));
          acts.appendChild(btn(Number(pl.is_active) === 1 ? 'Pause' : 'Activate', 'cm526-btn--act', function () {
            apiPost({ action: 'toggle_cbt_poll', id: pl.id }).then(function () {
              toast('Updated CBT shift poll visibility.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          acts.appendChild(btn('Delete', 'cm526-btn--danger cm526-btn--act', function () {
            if (!window.confirm('Delete CBT shift poll "' + pl.exam_title + ' — ' + pl.shift_label + '"?')) return;
            apiPost({ action: 'delete_cbt_poll', id: pl.id }).then(function () {
              toast('CBT shift poll deleted.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Poll Composer
      var pd = state.activePollDraft;
      var card = el('div', 'cm526-card cm526-sticky');
      var head = el('div', 'cm526-head');
      head.appendChild(el('h3', '', pd.id ? 'Edit CBT Shift Poll' : 'Create CBT Shift Poll'));
      if (pd.id) head.appendChild(btn('+ New Poll', 'cm526-btn--sm', function () { state.activePollDraft = emptyPollDraft(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_cbt_poll', poll: pd }).then(function () {
          toast('CBT shift poll saved & synced to /community/exam-reviews.', 'ok');
          state.activePollDraft = emptyPollDraft();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'cm526-form-grid');
      function fIn(label, val, type, full, onCh, ph) {
        var f = el('div', 'cm526-field' + (full ? ' cm526-field--full' : ''));
        f.appendChild(el('label', '', label));
        var i = el('input', 'cm526-input');
        i.type = type || 'text';
        i.value = val == null ? '' : String(val);
        if (ph) i.placeholder = ph;
        i.addEventListener('input', function () { onCh(type === 'number' ? Number(i.value || 0) : i.value); });
        f.appendChild(i);
        g.appendChild(f);
      }

      fIn('Exam Title *', pd.exam_title, 'text', true, function (v) { pd.exam_title = v; }, 'e.g., OSSC CGLRE Prelims CBT');
      fIn('Exam Slug', pd.exam_slug, 'text', false, function (v) { pd.exam_slug = v; }, 'OSSC-CGL');
      fIn('Shift Label *', pd.shift_label, 'text', false, function (v) { pd.shift_label = v; }, 'Shift-1 (Morning)');
      fIn('Exam Date', pd.exam_date, 'date', false, function (v) { pd.exam_date = v; });
      fIn('Good Attempts Range', pd.good_attempts_range, 'text', false, function (v) { pd.good_attempts_range = v; }, '78–86 / 150');
      fIn('Easy Votes', pd.easy_votes, 'number', false, function (v) { pd.easy_votes = v; });
      fIn('Moderate Votes', pd.moderate_votes, 'number', false, function (v) { pd.moderate_votes = v; });
      fIn('Lengthy / Hard Votes', pd.hard_votes, 'number', false, function (v) { pd.hard_votes = v; });
      fIn('Toughest Sections (comma-separated)', pd.hard_sections_csv, 'text', true, function (v) { pd.hard_sections_csv = v; }, 'Arithmetic, Data Interpretation, Odia Grammar');

      var fTa = el('div', 'cm526-field cm526-field--full');
      fTa.appendChild(el('label', '', 'Mentor Normalisation Takeaway'));
      var ta = el('textarea', 'cm526-textarea');
      ta.value = pd.mentor_takeaway || '';
      ta.addEventListener('input', function () { pd.mentor_takeaway = ta.value; });
      fTa.appendChild(ta);
      g.appendChild(fTa);

      var fAct = el('div', 'cm526-field cm526-field--full');
      var lblA = el('label', 'cm526-check-inline');
      var cbA = document.createElement('input');
      cbA.type = 'checkbox';
      cbA.checked = Number(pd.is_active) !== 0;
      cbA.addEventListener('change', function () { pd.is_active = cbA.checked ? 1 : 0; });
      lblA.appendChild(cbA);
      lblA.appendChild(document.createTextNode('Active on /community/exam-reviews'));
      fAct.appendChild(lblA);
      g.appendChild(fAct);

      form.appendChild(g);
      var foot = el('div', 'cm526-composer-foot');
      foot.appendChild(el('span', 'cm526-muted', 'Live updates public shift analysis'));
      foot.appendChild(btn(pd.id ? 'Update Shift Poll' : 'Publish Shift Poll', 'cm526-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);
      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 3: CITIZEN CORRECTIONS & DEAD-LINK INBOX
    // -----------------------------------------------------------------------
    function buildCorrectionsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'cm526-card cm526-filters');
      var pRow = el('div', 'cm526-pill-row');
      [['all', 'All (' + state.corrections.length + ')'], ['open', 'Open'], ['fixed', 'Fixed'], ['dismissed', 'Dismissed']].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], 'cm526-btn--sm' + (state.corrStatus === pair[0] ? ' is-active' : ''), function () {
          state.corrStatus = pair[0];
          draw();
        }));
      });
      var sIn = el('input', 'cm526-input');
      sIn.type = 'search';
      sIn.placeholder = 'Filter by URL, hub, or citizen note...';
      sIn.value = state.corrSearch;
      sIn.addEventListener('input', function () { state.corrSearch = sIn.value; draw(); });
      bar.appendChild(pRow);
      bar.appendChild(sIn);
      frag.appendChild(bar);

      var q = state.corrSearch.trim().toLowerCase();
      var rows = state.corrections.filter(function (c) {
        if (state.corrStatus !== 'all' && String(c.status || 'open') !== state.corrStatus) return false;
        if (q) {
          var hay = [c.ticket_code, c.page_url, c.source_hub, c.issue_type, c.description, c.admin_note].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });

      var list = el('div', 'cm526-list');
      if (!rows.length) {
        list.appendChild(el('div', 'cm526-empty', 'No citizen correction or dead-link reports in this queue.'));
      } else {
        rows.forEach(function (c) {
          var row = el('article', 'cm526-row');
          row.appendChild(el('h4', 'cm526-row__title', (c.ticket_code || ('CSO-R' + c.id)) + ' · ' + (c.issue_type || 'Correction Report')));
          row.appendChild(el('p', 'cm526-row__sub', c.description || c.details || 'No details provided.'));

          var pills = el('div', 'cm526-meta-pills');
          pills.appendChild(el('span', 'cm526-pill ' + (c.status === 'fixed' ? 'cm526-pill--ok' : c.status === 'open' ? 'cm526-pill--warn' : ''), String(c.status || 'open').toUpperCase()));
          pills.appendChild(makeSlaPill(c.sla_bucket, c.age_hours));
          pills.appendChild(el('span', 'cm526-pill cm526-pill--info', c.source_hub || 'Portal'));
          if (c.page_url) pills.appendChild(el('span', 'cm526-pill', c.page_url));
          var chk = state.urlChecks[c.id];
          if (chk) {
            pills.appendChild(el('span', 'cm526-pill ' + (chk.ok ? 'cm526-pill--ok' : 'cm526-pill--err'), 'Live Check: HTTP ' + chk.status + ' · ' + chk.ms + 'ms'));
          }
          row.appendChild(pills);

          var acts = el('div', 'cm526-row__acts');
          var fixTarget = resolveAdminFixTarget(c.page_url);
          acts.appendChild(btn('🔧 Open Target Item & Fix (' + fixTarget.label + ')', 'cm526-btn--primary cm526-btn--act', function () {
            if (fixTarget.studioTab && window.CSOStudio && typeof window.CSOStudio.navigate === 'function') {
              window.CSOStudio.navigate(fixTarget.studioTab);
              toast('Opened ' + fixTarget.label + ' to fix ' + (c.page_url || 'reported target') + '.', 'ok');
            } else if (fixTarget.href) {
              window.open(fixTarget.href, '_blank', 'noopener,noreferrer');
            }
          }));
          acts.appendChild(btn('Test Reported URL Live', 'cm526-btn--info cm526-btn--act', function () {
            apiPost({ action: 'resolve_correction', id: c.id, op: 'verify_reported_url' }).then(function (res) {
              state.urlChecks[c.id] = res.result;
              toast('URL check returned HTTP ' + res.result.status + ' (' + res.result.ms + 'ms).', res.result.ok ? 'ok' : 'err');
              draw();
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          if (c.status !== 'fixed') {
            acts.appendChild(btn('Mark Fixed', 'cm526-btn--ok cm526-btn--act', function () {
              apiPost({ action: 'resolve_correction', id: c.id, op: 'mark_fixed' }).then(function () {
                toast('Marked correction as Fixed.', 'ok');
                loadData(true);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
          }
          if (c.status !== 'dismissed') {
            acts.appendChild(btn('Dismiss', 'cm526-btn--warn cm526-btn--act', function () {
              apiPost({ action: 'resolve_correction', id: c.id, op: 'dismiss' }).then(function () {
                toast('Correction dismissed.', 'ok');
                loadData(true);
              }).catch(function (err) { toast(err.message, 'err'); });
            }));
          }
          acts.appendChild(btn('Delete', 'cm526-btn--danger cm526-btn--act', function () {
            if (!window.confirm('Delete this correction report?')) return;
            apiPost({ action: 'resolve_correction', id: c.id, op: 'delete_correction' }).then(function () {
              toast('Correction deleted.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          list.appendChild(row);
        });
      }
      frag.appendChild(list);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 4: OFFICIAL CHANNELS, ALERTS & DISTRICT VOLUNTEERS
    // -----------------------------------------------------------------------
    function buildChannelsTab() {
      var frag = document.createDocumentFragment();
      var bar = el('div', 'cm526-card cm526-filters');
      var pRow = el('div', 'cm526-pill-row');
      [
        ['all', 'All (' + state.channelsVolunteers.length + ')'],
        ['official_channel', 'Official Channels (' + state.channelsVolunteers.filter(function (x) { return x.entry_kind === 'official_channel'; }).length + ')'],
        ['district_volunteer', 'District Volunteers (' + state.channelsVolunteers.filter(function (x) { return x.entry_kind === 'district_volunteer'; }).length + ')']
      ].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], 'cm526-btn--sm' + (state.vcKindFilter === pair[0] ? ' is-active' : ''), function () {
          state.vcKindFilter = pair[0];
          draw();
        }));
      });
      pRow.appendChild(btn(state.aiBusy ? 'Verifying…' : '🔗 Verify Channel Links', 'cm526-btn--info cm526-btn--sm', function () {
        runVerifyChannelLinks('');
      }, { disabled: state.aiBusy }));
      var sIn = el('input', 'cm526-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search channel, Telegram/WhatsApp handle, or Odisha district...';
      sIn.value = state.vcSearch;
      sIn.addEventListener('input', function () { state.vcSearch = sIn.value; draw(); });
      bar.appendChild(pRow);
      bar.appendChild(sIn);
      frag.appendChild(bar);

      var split = el('div', 'cm526-split');
      var listCol = el('div', 'cm526-list');
      var q = state.vcSearch.trim().toLowerCase();
      var rows = state.channelsVolunteers.filter(function (x) {
        if (state.vcKindFilter !== 'all' && x.entry_kind !== state.vcKindFilter) return false;
        if (q) {
          var hay = [x.name_label, x.role_or_platform, x.district_slug, x.exam_focus, x.handle_or_url].join(' ').toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });

      if (!rows.length) {
        listCol.appendChild(el('div', 'cm526-empty', 'No channels or volunteers match the current filter.'));
      } else {
        rows.forEach(function (item) {
          var row = el('article', 'cm526-row' + (state.activeVcDraft.id === item.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'cm526-row__title', item.name_label));
          if (item.handle_or_url) row.appendChild(el('p', 'cm526-row__sub', item.handle_or_url));

          var pills = el('div', 'cm526-meta-pills');
          pills.appendChild(el('span', 'cm526-pill ' + (Number(item.is_active) === 1 ? 'cm526-pill--ok' : 'cm526-pill--warn'), Number(item.is_active) === 1 ? 'ACTIVE' : 'PAUSED'));
          pills.appendChild(el('span', 'cm526-pill cm526-pill--info', item.entry_kind === 'official_channel' ? 'Official Channel' : 'District Volunteer'));
          pills.appendChild(el('span', 'cm526-pill', item.role_or_platform || 'Channel'));
          pills.appendChild(el('span', 'cm526-pill', fmtDistrict(item.district_slug)));
          if (item.exam_focus) pills.appendChild(el('span', 'cm526-pill', item.exam_focus));
          if (Number(item.verified_badge) === 1) pills.appendChild(el('span', 'cm526-pill cm526-pill--ok', 'Verified'));
          if (Number(item.is_featured_join) === 1) pills.appendChild(el('span', 'cm526-pill cm526-pill--info', 'Featured in Join Banner'));
          var chChk = state.channelLinkChecks[item.id];
          if (chChk) {
            pills.appendChild(el('span', 'cm526-pill ' + (chChk.ok ? 'cm526-pill--ok' : 'cm526-pill--err'), chChk.ok ? ('✓ ' + chChk.status + ' · ' + chChk.latencyMs + 'ms') : ('✕ Broken (' + (chChk.status || chChk.note || 'ERR') + ')')));
          }
          row.appendChild(pills);

          var acts = el('div', 'cm526-row__acts');
          acts.appendChild(btn('Edit', 'cm526-btn--info cm526-btn--act', function () {
            state.activeVcDraft = Object.assign({}, item);
            draw();
          }));
          if (item.entry_kind === 'official_channel' && item.handle_or_url) {
            acts.appendChild(btn('🔗 Verify Link', 'cm526-btn--act', function () { runVerifyChannelLinks(item.id); }, { disabled: state.aiBusy }));
          }
          acts.appendChild(btn(Number(item.is_active) === 1 ? 'Pause' : 'Activate', 'cm526-btn--act', function () {
            apiPost({ action: 'toggle_volunteer_channel', id: item.id }).then(function () {
              toast('Updated channel/volunteer status.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          acts.appendChild(btn('Delete', 'cm526-btn--danger cm526-btn--act', function () {
            if (!window.confirm('Delete "' + item.name_label + '"?')) return;
            apiPost({ action: 'delete_volunteer_channel', id: item.id }).then(function () {
              toast('Entry removed.', 'ok');
              loadData(true);
            }).catch(function (err) { toast(err.message, 'err'); });
          }));
          row.appendChild(acts);
          listCol.appendChild(row);
        });
      }
      split.appendChild(listCol);

      // Right Sticky Channel/Volunteer Composer
      var vd = state.activeVcDraft;
      var card = el('div', 'cm526-card cm526-sticky');
      var head = el('div', 'cm526-head');
      head.appendChild(el('h3', '', vd.id ? 'Edit Directory Entry' : 'Add Official Channel / District Volunteer'));
      if (vd.id) head.appendChild(btn('+ New Entry', 'cm526-btn--sm', function () { state.activeVcDraft = emptyChannelDraft(); draw(); }));
      card.appendChild(head);

      var form = document.createElement('form');
      form.setAttribute('data-cso-native-actions', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_volunteer_channel', entry: vd }).then(function () {
          toast('Directory entry saved & synced to /community/channels & /community/join.', 'ok');
          state.activeVcDraft = emptyChannelDraft();
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var g = el('div', 'cm526-form-grid');
      var fKind = el('div', 'cm526-field');
      fKind.appendChild(el('label', '', 'Entry Type'));
      var sKind = el('select', 'cm526-select');
      [['official_channel', 'Official Channel (Telegram/WhatsApp/YouTube)'], ['district_volunteer', 'Odisha District Volunteer']].forEach(function (o) {
        var op = el('option', '', o[1]);
        op.value = o[0];
        if (vd.entry_kind === o[0]) op.selected = true;
        sKind.appendChild(op);
      });
      sKind.addEventListener('change', function () { vd.entry_kind = sKind.value; });
      fKind.appendChild(sKind);
      g.appendChild(fKind);

      var fDist = el('div', 'cm526-field');
      fDist.appendChild(el('label', '', 'Odisha District Scope'));
      var sDist = el('select', 'cm526-select');
      ODISHA_DISTRICTS.forEach(function (ds) {
        var op = el('option', '', fmtDistrict(ds));
        op.value = ds;
        if (vd.district_slug === ds) op.selected = true;
        sDist.appendChild(op);
      });
      sDist.addEventListener('change', function () { vd.district_slug = sDist.value; });
      fDist.appendChild(sDist);
      g.appendChild(fDist);

      function addVcIn(label, val, full, type, onCh, ph) {
        var f = el('div', 'cm526-field' + (full ? ' cm526-field--full' : ''));
        f.appendChild(el('label', '', label));
        var inp = el('input', 'cm526-input');
        inp.type = type || 'text';
        inp.value = val == null ? '' : String(val);
        if (ph) inp.placeholder = ph;
        inp.addEventListener('input', function () { onCh(type === 'number' ? Number(inp.value || 0) : inp.value); });
        f.appendChild(inp);
        g.appendChild(f);
      }

      addVcIn('Channel / Volunteer Name *', vd.name_label, true, 'text', function (v) { vd.name_label = v; }, 'e.g., CSOdisha Official Job Alerts (Telegram)');
      addVcIn('Platform / Helper Role', vd.role_or_platform, false, 'text', function (v) { vd.role_or_platform = v; }, 'telegram / whatsapp / youtube / Verified Helper');
      addVcIn('Exam / Track Focus', vd.exam_focus, false, 'text', function (v) { vd.exam_focus = v; }, 'OSSC / OSSSC / OPSC / All Odisha');
      addVcIn('Channel URL or Handle', vd.handle_or_url, true, 'text', function (v) { vd.handle_or_url = v; }, 'https://t.me/... or @handle');
      addVcIn('Sort Order', vd.sort_order, false, 'number', function (v) { vd.sort_order = v; });

      var fCbs = el('div', 'cm526-field cm526-field--full');
      var cbGrp = el('div', 'cm526-group');
      [
        ['Verified Official Badge', 'verified_badge'],
        ['Featured in Join Alert Banner', 'is_featured_join'],
        ['Active Live', 'is_active']
      ].forEach(function (pair) {
        var lb = el('label', 'cm526-check-inline');
        var c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = Number(vd[pair[1]]) === 1;
        c.addEventListener('change', function () { vd[pair[1]] = c.checked ? 1 : 0; });
        lb.appendChild(c);
        lb.appendChild(document.createTextNode(pair[0]));
        cbGrp.appendChild(lb);
      });
      fCbs.appendChild(cbGrp);
      g.appendChild(fCbs);

      form.appendChild(g);
      var foot = el('div', 'cm526-composer-foot');
      foot.appendChild(el('span', 'cm526-muted', 'Mirrors to live /community/channels & /community/join'));
      foot.appendChild(btn(vd.id ? 'Update Entry' : 'Save Directory Entry', 'cm526-btn--primary', null, { type: 'submit' }));
      form.appendChild(foot);
      card.appendChild(form);
      split.appendChild(card);

      frag.appendChild(split);
      return frag;
    }

    // -----------------------------------------------------------------------
    // TAB 5: GRIEVANCES (CSO-G*) + 7 DROPDOWN ROUTES & SEO CONTROLS
    // -----------------------------------------------------------------------
    function buildGrievancesAndMenuTab() {
      var frag = document.createDocumentFragment();

      // Section A: CSO-G* Grievances Split-Screen
      var gBar = el('div', 'cm526-card');
      var gHead = el('div', 'cm526-head');
      gHead.appendChild(el('h3', '', 'Grievance & Contact Inbox (CSO-G* · 15-Day IT Rules / DPDP SLA)'));
      var gPills = el('div', 'cm526-group');
      [['all', 'All (' + state.grievances.length + ')'], ['open', 'Open / In Review'], ['resolved', 'Resolved / Closed']].forEach(function (p) {
        gPills.appendChild(btn(p[1], 'cm526-btn--sm' + (state.grievFilter === p[0] ? ' is-active' : ''), function () { state.grievFilter = p[0]; draw(); }));
      });
      gHead.appendChild(gPills);
      gBar.appendChild(gHead);

      var gSplit = el('div', 'cm526-split');
      var gList = el('div', 'cm526-list');
      var filteredG = state.grievances.filter(function (g) {
        var st = String(g.status || '').toLowerCase();
        if (state.grievFilter === 'open') return st !== 'resolved' && st !== 'closed';
        if (state.grievFilter === 'resolved') return st === 'resolved' || st === 'closed';
        return true;
      });

      if (!filteredG.length) {
        gList.appendChild(el('div', 'cm526-empty', 'No CSO-G* grievance tickets in this view.'));
      } else {
        filteredG.forEach(function (g) {
          var row = el('article', 'cm526-row' + (state.activeGriev && state.activeGriev.id === g.id ? ' is-selected' : ''));
          row.appendChild(el('h4', 'cm526-row__title', (g.ticket_code || ('CSO-G' + g.id)) + ' · ' + (g.subject || g.category || 'Citizen Grievance')));
          row.appendChild(el('p', 'cm526-row__sub', (g.message || g.description || '').slice(0, 140)));
          var pills = el('div', 'cm526-meta-pills');
          pills.appendChild(el('span', 'cm526-pill ' + (g.priority === 'urgent' ? 'cm526-pill--err' : 'cm526-pill--info'), 'Priority: ' + String(g.priority || 'normal').toUpperCase()));
          pills.appendChild(el('span', 'cm526-pill ' + ((g.status === 'resolved' || g.status === 'closed') ? 'cm526-pill--ok' : 'cm526-pill--warn'), String(g.status || 'acknowledged').toUpperCase()));
          pills.appendChild(makeSlaPill(g.sla_bucket, g.age_hours));
          pills.appendChild(el('span', 'cm526-pill ' + (Number(g.sla_days_left) <= 3 ? 'cm526-pill--err' : ''), 'IT Rules Window: ' + g.sla_days_left + 'd left'));
          row.appendChild(pills);

          var acts = el('div', 'cm526-row__acts');
          acts.appendChild(btn('Inspect & Respond', 'cm526-btn--info cm526-btn--act', function () {
            state.activeGriev = Object.assign({}, g);
            draw();
          }));
          if (g.page_url || g.reference_url) {
            var gTarget = resolveAdminFixTarget(g.page_url || g.reference_url);
            acts.appendChild(btn('🔧 Open Target Item & Fix', 'cm526-btn--primary cm526-btn--act', function () {
              if (gTarget.studioTab && window.CSOStudio && typeof window.CSOStudio.navigate === 'function') {
                window.CSOStudio.navigate(gTarget.studioTab);
              } else {
                window.open(gTarget.href, '_blank', 'noopener,noreferrer');
              }
            }));
          }
          row.appendChild(acts);
          gList.appendChild(row);
        });
      }
      gSplit.appendChild(gList);

      var gInsp = el('div', 'cm526-card cm526-sticky');
      if (!state.activeGriev) {
        gInsp.appendChild(el('div', 'cm526-empty', 'Select a CSO-G* ticket to inspect SLA status and record an official resolution.'));
      } else {
        var ag = state.activeGriev;
        gInsp.appendChild(el('h3', '', (ag.ticket_code || ('CSO-G' + ag.id)) + ' Inspector'));
        gInsp.appendChild(el('p', 'cm526-row__sub', 'From: ' + (ag.full_name || ag.name || 'Citizen') + ' (' + (ag.email || 'no email') + ') · Category: ' + (ag.category || 'general')));
        gInsp.appendChild(el('p', 'cm526-row__sub', ag.message || ag.description || ''));

        var gForm = document.createElement('form');
        gForm.setAttribute('data-cso-native-actions', '1');
        gForm.addEventListener('submit', function (e) {
          e.preventDefault();
          apiPost({
            action: 'save_grievance',
            id: ag.id,
            status: ag.status,
            priority: ag.priority,
            resolution_note: ag.admin_response || ''
          }).then(function () {
            toast('Grievance ticket updated.', 'ok');
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        });

        var gg = el('div', 'cm526-form-grid');
        var fPr = el('div', 'cm526-field');
        fPr.appendChild(el('label', '', 'Priority'));
        var sPr = el('select', 'cm526-select');
        [['urgent', 'Urgent (IT Rules / DPDP)'], ['normal', 'Normal'], ['low', 'Low']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (String(ag.priority || 'normal') === o[0]) op.selected = true;
          sPr.appendChild(op);
        });
        sPr.addEventListener('change', function () { ag.priority = sPr.value; });
        fPr.appendChild(sPr);
        gg.appendChild(fPr);

        var fSt = el('div', 'cm526-field');
        fSt.appendChild(el('label', '', 'Status'));
        var sSt = el('select', 'cm526-select');
        [['acknowledged', 'Open / Acknowledged'], ['in-review', 'In Review'], ['resolved', 'Resolved'], ['closed', 'Closed']].forEach(function (o) {
          var op = el('option', '', o[1]);
          op.value = o[0];
          if (String(ag.status || 'acknowledged') === o[0]) op.selected = true;
          sSt.appendChild(op);
        });
        sSt.addEventListener('change', function () { ag.status = sSt.value; });
        fSt.appendChild(sSt);
        gg.appendChild(fSt);

        var fNote = el('div', 'cm526-field cm526-field--full');
        fNote.appendChild(el('label', '', 'Official Resolution Note'));
        var taN = el('textarea', 'cm526-textarea');
        taN.value = ag.admin_response || '';
        taN.addEventListener('input', function () { ag.admin_response = taN.value; });
        fNote.appendChild(taN);
        gg.appendChild(fNote);
        gForm.appendChild(gg);

        var gFoot = el('div', 'cm526-composer-foot');
        gFoot.appendChild(btn('Trash Ticket', 'cm526-btn--danger cm526-btn--sm', function () {
          if (!window.confirm('Soft-delete this grievance ticket?')) return;
          apiPost({ action: 'save_grievance', id: ag.id, op: 'trash_grievance' }).then(function () {
            toast('Grievance ticket moved to trash.', 'ok');
            state.activeGriev = null;
            loadData(true);
          }).catch(function (err) { toast(err.message, 'err'); });
        }));
        gFoot.appendChild(btn('Save Resolution', 'cm526-btn--primary', null, { type: 'submit' }));
        gForm.appendChild(gFoot);
        gInsp.appendChild(gForm);
      }
      gSplit.appendChild(gInsp);
      gBar.appendChild(gSplit);
      frag.appendChild(gBar);

      // Section B: All 7 Live Community Dropdown Routes + SEO & Config Controls
      var botGrid = el('div', 'cm526-grid-2');
      var cfg = state.portalConfig;
      var routes = Array.isArray(cfg.dropdown_routes) ? cfg.dropdown_routes : [];

      var menuCard = el('div', 'cm526-card');
      menuCard.appendChild(el('h3', '', 'All 7 Live Community ▾ Dropdown Routes & Guardrails'));
      var menuForm = document.createElement('form');
      menuForm.setAttribute('data-cso-native-actions', '1');
      menuForm.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_portal_config', config: cfg }).then(function () {
          toast('Community dropdown routes & guardrails saved live.', 'ok');
          loadData(true);
        }).catch(function (err) { toast(err.message, 'err'); });
      });

      var rList = el('div', 'cm526-list');
      routes.forEach(function (rt, idx) {
        var rr = el('div', 'cm526-route-row');
        var cbEn = document.createElement('input');
        cbEn.type = 'checkbox';
        cbEn.checked = rt.enabled !== false;
        cbEn.setAttribute('aria-label', 'Toggle ' + rt.label_en);
        cbEn.addEventListener('change', function () { rt.enabled = cbEn.checked; });
        rr.appendChild(cbEn);

        var inEn = el('input', 'cm526-input');
        inEn.value = rt.label_en || '';
        inEn.addEventListener('input', function () { rt.label_en = inEn.value; });
        rr.appendChild(inEn);

        var inOr = el('input', 'cm526-input');
        inOr.value = rt.label_or || '';
        inOr.addEventListener('input', function () { rt.label_or = inOr.value; });
        rr.appendChild(inOr);

        var mvGrp = el('div', 'cm526-group');
        mvGrp.appendChild(btn('↑', 'cm526-btn--act', function () {
          if (idx === 0) return;
          var tmp = routes[idx - 1];
          routes[idx - 1] = routes[idx];
          routes[idx] = tmp;
          routes.forEach(function (x, i) { x.sort_order = i + 1; });
          draw();
        }, { disabled: idx === 0 }));
        mvGrp.appendChild(btn('↓', 'cm526-btn--act', function () {
          if (idx >= routes.length - 1) return;
          var tmp = routes[idx + 1];
          routes[idx + 1] = routes[idx];
          routes[idx] = tmp;
          routes.forEach(function (x, i) { x.sort_order = i + 1; });
          draw();
        }, { disabled: idx >= routes.length - 1 }));
        rr.appendChild(mvGrp);
        rList.appendChild(rr);
      });
      menuForm.appendChild(rList);

      var cfgGrid = el('div', 'cm526-form-grid');
      var fCtaEn = el('div', 'cm526-field cm526-field--full');
      fCtaEn.appendChild(el('label', '', 'Join Alert Banner Headline (English)'));
      var inCtaEn = el('input', 'cm526-input');
      inCtaEn.value = cfg.join_cta_title_en || '';
      inCtaEn.addEventListener('input', function () { cfg.join_cta_title_en = inCtaEn.value; });
      fCtaEn.appendChild(inCtaEn);
      cfgGrid.appendChild(fCtaEn);

      var fCtaOr = el('div', 'cm526-field cm526-field--full');
      fCtaOr.appendChild(el('label', '', 'Join Alert Banner Headline (ଓଡ଼ିଆ)'));
      var inCtaOr = el('input', 'cm526-input');
      inCtaOr.value = cfg.join_cta_title_or || '';
      inCtaOr.addEventListener('input', function () { cfg.join_cta_title_or = inCtaOr.value; });
      fCtaOr.appendChild(inCtaOr);
      cfgGrid.appendChild(fCtaOr);

      var fGuards = el('div', 'cm526-field cm526-field--full');
      var gChecks = el('div', 'cm526-group');
      [
        ['Auto Phone/Aadhaar PII Scrubber', 'auto_pii_scrubber'],
        ['Require Moderation Approval', 'require_moderation_approval'],
        ['Allow New Aspirant Submissions', 'allow_new_submissions']
      ].forEach(function (pair) {
        var lb = el('label', 'cm526-check-inline');
        var c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = cfg[pair[1]] !== false;
        c.addEventListener('change', function () { cfg[pair[1]] = c.checked; });
        lb.appendChild(c);
        lb.appendChild(document.createTextNode(pair[0]));
        gChecks.appendChild(lb);
      });
      fGuards.appendChild(gChecks);
      cfgGrid.appendChild(fGuards);
      menuForm.appendChild(cfgGrid);

      var mFoot = el('div', 'cm526-composer-foot');
      mFoot.appendChild(el('span', 'cm526-muted', 'Syncs all 7 /community/* routes immediately'));
      mFoot.appendChild(btn('Save Menu & Guardrails', 'cm526-btn--primary', null, { type: 'submit' }));
      menuForm.appendChild(mFoot);
      menuCard.appendChild(menuForm);
      botGrid.appendChild(menuCard);

      // Right Card: 2026 SEO Readiness, IndexNow & Config JSON Export/Import
      var seoCard = el('div', 'cm526-card');
      seoCard.appendChild(el('h3', '', '2026 SEO: QAPage + DiscussionForumPosting Schema & Config Backup'));
      seoCard.appendChild(el('p', 'cm526-row__sub', 'Single-question interactive Q&As (/community/q/<slug>/) emit valid 2026 QAPage JSON-LD (Question + acceptedAnswer/suggestedAnswer); general discussions emit DiscussionForumPosting + BreadcrumbList with rel="ugc nofollow noopener noreferrer" on user links.'));

      var sPills = el('div', 'cm526-meta-pills');
      sPills.appendChild(el('span', 'cm526-pill cm526-pill--ok', 'QAPage (Single Q&As)'));
      sPills.appendChild(el('span', 'cm526-pill cm526-pill--ok', 'DiscussionForumPosting Active'));
      sPills.appendChild(el('span', 'cm526-pill cm526-pill--info', 'UGC Nofollow Guard'));
      sPills.appendChild(el('span', 'cm526-pill', state.posts.filter(function (p) { return p.enOrParity === 'bilingual'; }).length + ' Bilingual Replies'));
      seoCard.appendChild(sPills);

      var sLinks = el('div', 'cm526-group');
      var smA = el('a', 'cm526-btn cm526-btn--sm', 'Open /sitemap.xml ↗');
      smA.href = '/sitemap.xml';
      smA.target = '_blank';
      smA.rel = 'noopener noreferrer';
      sLinks.appendChild(smA);

      var fdA = el('a', 'cm526-btn cm526-btn--sm', 'Open /feed.xml ↗');
      fdA.href = '/feed.xml';
      fdA.target = '_blank';
      fdA.rel = 'noopener noreferrer';
      sLinks.appendChild(fdA);

      sLinks.appendChild(btn('Ping IndexNow (7 Routes)', 'cm526-btn--primary cm526-btn--sm', function () {
        apiPost({ action: 'ping_indexing' }).then(function (res) {
          state.indexNowResult = res;
          toast('IndexNow pinged for ' + res.urlCount + ' community routes (' + res.indexNow.status + ').', 'ok');
          draw();
        }).catch(function (err) { toast(err.message, 'err'); });
      }));
      seoCard.appendChild(sLinks);

      if (state.indexNowResult) {
        seoCard.appendChild(el('p', 'cm526-row__sub', 'Last IndexNow ping: ' + state.indexNowResult.urlCount + ' routes · ' + state.indexNowResult.indexNow.status + ' at ' + fmtUtcTime(state.indexNowResult.indexNow.pingedAt)));
      }

      var bkpGroup = el('div', 'cm526-group');
      bkpGroup.appendChild(btn('Export Config JSON', 'cm526-btn--sm', function () {
        apiPost({ action: 'export_config' }).then(function (res) {
          var blob = new Blob([JSON.stringify(res.portalConfig, null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'csodisha-community-config.json';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
          toast('Exported Community Studio config JSON.', 'ok');
        }).catch(function (err) { toast(err.message, 'err'); });
      }));

      var fileIn = document.createElement('input');
      fileIn.type = 'file';
      fileIn.accept = 'application/json';
      fileIn.className = 'cm526-file-hidden';
      fileIn.addEventListener('change', function () {
        var f = fileIn.files && fileIn.files[0];
        if (!f) return;
        f.text().then(function (txt) {
          var parsed = JSON.parse(txt);
          return apiPost({ action: 'import_config', config: parsed });
        }).then(function () {
          toast('Imported Community Studio config JSON.', 'ok');
          loadData(true);
        }).catch(function (err) { toast('Invalid JSON: ' + err.message, 'err'); });
      });
      bkpGroup.appendChild(fileIn);
      bkpGroup.appendChild(btn('Import Config JSON', 'cm526-btn--sm', function () { fileIn.click(); }));
      seoCard.appendChild(bkpGroup);

      botGrid.appendChild(seoCard);
      frag.appendChild(botGrid);
      return frag;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'cm526-wrap');
      wrap.appendChild(buildTopBar());

      if (state.error) {
        var errBox = el('div', 'cm526-card');
        errBox.appendChild(el('strong', '', 'Unable to load Community & Inbox Studio: ' + state.error));
        wrap.appendChild(errBox);
        root.appendChild(wrap);
        return;
      }

      wrap.appendChild(buildKpiStrip());
      wrap.appendChild(buildTabs());

      if (state.loading && !state.posts.length && !state.cbtPolls.length) {
        wrap.appendChild(el('div', 'cm526-empty', 'Loading live D1 community threads, CBT polls, corrections, channels & CSO-G* grievances…'));
      } else if (state.tab === 'moderation') {
        wrap.appendChild(buildModerationTab());
      } else if (state.tab === 'polls') {
        wrap.appendChild(buildPollsTab());
      } else if (state.tab === 'corrections') {
        wrap.appendChild(buildCorrectionsTab());
      } else if (state.tab === 'channels') {
        wrap.appendChild(buildChannelsTab());
      } else if (state.tab === 'broadcasts') {
        var brHost = el('div', 'cm526-broadcast-host');
        wrap.appendChild(brHost);
        if (window.CSOBroadcastHubV557 && typeof window.CSOBroadcastHubV557.render === 'function') {
          window.CSOBroadcastHubV557.render(brHost);
        }
      } else {
        wrap.appendChild(buildGrievancesAndMenuTab());
      }

      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOCommunityStudioV526 = { render: render };
})();

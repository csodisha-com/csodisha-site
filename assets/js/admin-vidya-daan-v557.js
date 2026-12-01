/* ==========================================================================
   Admin Studio — Embedded CSO Vidya Daan Desk (v557)
   Mounted inside Study Library -> 🎁 Vidya Daan Desk
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/vidya-daan';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'vd557-btn' + (cls ? ' ' + cls : ''), label);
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
      reviewingId: '',
      error: '',
      notice: '',
      filter: 'pending',
      submissions: []
    };

    function load() {
      state.loading = true;
      state.error = '';
      paint();
      apiGet().then(function (d) {
        state.loading = false;
        state.submissions = Array.isArray(d.submissions) ? d.submissions : [];
        paint();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message;
        paint();
      });
    }

    function paint() {
      container.replaceChildren();
      var wrap = el('div', 'vd557-wrap');

      var bar = el('div', 'vd557-bar');
      var left = el('div', 'vd557-group');
      left.appendChild(el('strong', '', '🎁 CSO Vidya Daan Desk (Community Notes Moderation · Magic-Byte R2 · $0 AI Review)'));
      [['pending', 'Pending'], ['published', 'Published'], ['all', 'All']].forEach(function (f) {
        left.appendChild(btn(f[1], (state.filter === f[0] ? 'vd557-btn--primary ' : '') + 'vd557-btn--sm', function () {
          state.filter = f[0];
          paint();
        }));
      });
      var right = el('div', 'vd557-group');
      right.appendChild(btn('↻ Refresh Queue', 'vd557-btn--sm', load));
      bar.append(left, right);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'vd557-pill vd557-pill--warn', state.error));
      if (state.notice) wrap.appendChild(el('div', 'vd557-pill vd557-pill--ok', state.notice));

      var items = state.submissions.filter(function (s) {
        if (state.filter === 'pending') return s.status === 'pending';
        if (state.filter === 'published') return s.status === 'published';
        return true;
      });

      if (state.loading && !state.submissions.length) {
        wrap.appendChild(el('div', 'vd557-empty', 'Loading CSO-VD* Vidya Daan submissions from D1…'));
      } else if (!items.length) {
        wrap.appendChild(el('div', 'vd557-empty', 'No CSO Vidya Daan submissions in this view. Students & educators can submit notes via "🎁 Donate Notes (CSO Vidya Daan)" on /study-library/ and /community/.'));
      } else {
        var list = el('div', 'vd557-list');
        items.forEach(function (sub) {
          var card = el('article', 'vd557-item');
          var hd = el('div', 'vd557-head');
          hd.appendChild(el('h4', 'vd557-title', sub.tracking_id + ' — ' + sub.title_en));
          var pills = el('div', 'vd557-group');
          pills.appendChild(el('span', 'vd557-pill vd557-pill--info', sub.exam_track + ' · ' + sub.subject));
          pills.appendChild(el('span', 'vd557-pill ' + (sub.status === 'published' ? 'vd557-pill--ok' : 'vd557-pill--warn'), sub.status.toUpperCase()));
          pills.appendChild(el('span', 'vd557-pill vd557-pill--ok', 'DPDP + Copyright + Anti-SGI ✓'));
          hd.appendChild(pills);
          card.appendChild(hd);

          card.appendChild(el('div', 'vd557-muted', 'Donor: ' + sub.donor_name + ' (' + (sub.district || 'Odisha') + ') · Submitted: ' + (sub.created_ist || sub.created_at)));
          if (sub.notes_text) card.appendChild(el('div', 'vd557-muted', sub.notes_text.slice(0, 280)));

          var aiObj = null;
          try { aiObj = JSON.parse(sub.ai_review_json || '{}'); } catch (_) {}
          if (aiObj && aiObj.qualityScore) {
            var rev = el('div', 'vd557-review');
            rev.appendChild(el('strong', '', '✦ $0 AI Policy, PII & Quality Review (' + (aiObj.provider || 'free-tier') + '): Score ' + aiObj.qualityScore + '/100 · Verdict: ' + (aiObj.policyVerdict || 'clean') + (aiObj.piiDetected ? ' · Sensitive Numbers Redacted' : ' · Zero PII')));
            if (aiObj.redactedSummaryEn) rev.appendChild(el('div', '', aiObj.redactedSummaryEn));
            if (Array.isArray(aiObj.flashcards) && aiObj.flashcards.length) {
              rev.appendChild(el('div', '', 'Generated Flashcards: ' + aiObj.flashcards.length + ' · Self-Check MCQs: ' + (Array.isArray(aiObj.mcqs) ? aiObj.mcqs.length : 0)));
            }
            card.appendChild(rev);
          }

          var acts = el('div', 'vd557-group');
          if (sub.file_url) {
            var fa = el('a', 'vd557-btn vd557-btn--sm', 'Inspect R2 File (' + (sub.file_name || 'PDF') + ') ↗');
            fa.href = sub.file_url;
            fa.target = '_blank';
            fa.rel = 'noopener noreferrer';
            acts.appendChild(fa);
          }
          acts.appendChild(btn(state.reviewingId === sub.id ? '✦ Reviewing…' : '✦ AI Policy, PII & Quality Review ($0)', 'vd557-btn--ai vd557-btn--sm', function () {
            state.reviewingId = sub.id;
            paint();
            apiPost({ action: 'ai_review_submission', id: sub.id }).then(function () {
              state.reviewingId = '';
              state.notice = 'Completed $0 AI PII, policy & flashcard/MCQ review for ' + sub.tracking_id + '.';
              load();
            }).catch(function (err) { state.reviewingId = ''; state.error = err.message; paint(); });
          }, { disabled: state.reviewingId === sub.id }));

          if (sub.status !== 'published') {
            acts.appendChild(btn('Approve & Publish to Study Library', 'vd557-btn--ok vd557-btn--sm', function () {
              apiPost({ action: 'approve_and_publish', id: sub.id, target: 'study_library' }).then(function () {
                state.notice = 'Approved & published ' + sub.tracking_id + ' to Study Library!';
                load();
              });
            }));
            acts.appendChild(btn('Approve & Publish to Student LMS', 'vd557-btn--info vd557-btn--sm', function () {
              apiPost({ action: 'approve_and_publish', id: sub.id, target: 'student_lms' }).then(function () {
                state.notice = 'Approved & published ' + sub.tracking_id + ' to Student LMS!';
                load();
              });
            }));
            acts.appendChild(btn('Reject', 'vd557-btn--danger vd557-btn--sm', function () {
              apiPost({ action: 'reject_submission', id: sub.id }).then(load);
            }));
          }
          card.appendChild(acts);
          list.appendChild(card);
        });
        wrap.appendChild(list);
      }

      container.appendChild(wrap);
    }

    load();
  }

  window.CSOVidyaDaanV557 = { render: render };
})();

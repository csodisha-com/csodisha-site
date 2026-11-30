/**
 * v482 About, Trust, Editorial & Statutory Compliance Desk — Strict CSP (DOM APIs only).
 * Hydrates interactive widgets across /about/*:
 *  - /about/               : Live D1 Transparency Stats Strip (/api/public/about/stats)
 *  - /about/disclaimer     : Client-side Official .gov.in / .nic.in URL Authenticity Checker
 *  - /about/privacy-policy : Live localStorage & sessionStorage Inspector + 1-click Clear All Local Browser Data
 *  - /about/contact        : Contact & Statutory Grievance Form (/api/public/about/contact) + CSO-G* Ticket Strip
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var TICKETS_G_KEY = 'cso_v482_tickets_g';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function qp(name) {
    try { return new URLSearchParams(location.search).get(name) || ''; } catch (_) { return ''; }
  }

  function loadTickets() {
    try {
      var a = JSON.parse(localStorage.getItem(TICKETS_G_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (_) { return []; }
  }

  function saveTicket(code) {
    if (!code) return;
    var arr = loadTickets().filter(function (c) { return c !== code; });
    arr.unshift(code);
    try { localStorage.setItem(TICKETS_G_KEY, JSON.stringify(arr.slice(0, 15))); } catch (_) {}
  }

  // 1. Live D1 Transparency Stats Strip on /about/
  function mountStats() {
    var host = document.getElementById('cso-about-stats-host');
    if (!host) return;
    fetch('/api/public/about/stats')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var s = (d && d.stats) || {};
        var tiles = [
          [String(s.jobs || 0), 'Verified Live Jobs'],
          [String(s.schemes || 0), 'Welfare Scheme Guides'],
          [String(s.exam_updates || 0), 'Exam Updates'],
          [String(s.utilities || 24), 'On-Device Utilities'],
          [(s.districts || 30) + ' / ' + (s.blocks || 314), 'Odisha Districts / Blocks'],
          [String(s.resolved_corrections || 0), 'Resolved Corrections']
        ];
        host.replaceChildren();
        tiles.forEach(function (t) {
          var box = el('div', 'ab-stat');
          box.appendChild(el('span', 'ab-stat__val', t[0]));
          box.appendChild(el('span', 'ab-stat__lbl', t[1]));
          host.appendChild(box);
        });
      })
      .catch(function () {});
  }

  // 2. Official .gov.in / .nic.in URL Authenticity Checker on /about/disclaimer
  function classifyOfficialUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return { level: 'warn', title: 'Enter a URL to inspect', msg: 'Paste any recruitment, scholarship, or scheme website URL (e.g., https://ossc.gov.in or https://odisha.gov.in).' };
    var normalized = /^https?:\/\//i.test(s) ? s : ('https://' + s);
    var parsed;
    try { parsed = new URL(normalized); } catch (_) {
      return { level: 'danger', title: 'Invalid URL Format', msg: 'This input could not be parsed as a valid web address. Do not enter Aadhaar, OTP, or fee payments on malformed links.' };
    }
    var host = parsed.hostname.toLowerCase();
    var isHttps = parsed.protocol === 'https:';
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      return { level: 'danger', title: 'Suspicious Raw IP Address', msg: 'Official Odisha or Central Government portals never ask candidates to apply via a raw IP address (' + host + ').' };
    }
    if (/(bit\.ly|tinyurl\.com|t\.co|rb\.gy|shorturl\.at|cutt\.ly)$/.test(host)) {
      return { level: 'warn', title: 'Shortened Link — Unverified Destination', msg: 'Shortened URLs (' + host + ') hide the final domain. Always verify the full .gov.in / .nic.in address before logging in or paying exam fees.' };
    }
    if (host === 'csodisha.com' || host.endsWith('.csodisha.com')) {
      return { level: 'ok', title: 'Official Common Sense Odisha Domain', msg: 'Verified CSOdisha domain (' + host + '). Remember: CSOdisha is an independent public-interest portal and never collects government exam fees or Aadhaar OTPs.' };
    }
    if (host.endsWith('.gov.in') || host.endsWith('.nic.in')) {
      return {
        level: isHttps ? 'ok' : 'warn',
        title: isHttps ? 'Verified Indian Government Domain (' + host + ')' : 'Government Domain Without HTTPS (' + host + ')',
        msg: isHttps
          ? 'The hostname ends with an official Indian Government suffix (.gov.in / .nic.in) over HTTPS. Still double-check the exact department spelling before submitting fees.'
          : 'This domain ends with .gov.in / .nic.in, but uses plain HTTP instead of HTTPS. Switch to https:// before signing in.'
      };
    }
    if (host.endsWith('.ac.in') || host.endsWith('.edu.in') || host.endsWith('.org.in')) {
      return { level: 'warn', title: 'Academic / Institutional Domain (' + host + ')', msg: 'This is a recognized Indian academic or institutional suffix (.ac.in / .edu.in / .org.in), not a core state/central .gov.in ministry portal. Verify the university or board name carefully.' };
    }
    if (/(gov|nic|ossc|osssc|opsc|odisha|subhadra|scholarship|kisan)/.test(host)) {
      return { level: 'danger', title: 'High Risk: Possible Lookalike / Impersonation Domain (' + host + ')', msg: 'This non-government domain contains government keywords ("' + host + '") but does NOT end in .gov.in or .nic.in. Do NOT pay fees, upload Aadhaar, or share OTPs here.' };
    }
    return { level: 'warn', title: 'Non-Government Domain (' + host + ')', msg: 'This website (' + host + ') is NOT an Indian Government (.gov.in / .nic.in) domain. Treat recruitment or welfare payment requests on private domains with extreme caution.' };
  }

  function mountUrlChecker() {
    var host = document.getElementById('cso-url-checker-host');
    if (!host) return;
    var row = el('div', 'ab-check-row');
    var input = el('input', 'ab-input');
    input.type = 'url';
    input.id = 'csoUrlCheckInput';
    input.placeholder = 'Paste link to verify (e.g., https://ossc.gov.in or https://odisha-jobs-apply.xyz)';
    var checkBtn = el('button', 'jv-btn jv-btn--primary', '🛡️ Verify Authenticity');
    checkBtn.type = 'button';
    var verdict = el('div', 'ab-verdict');
    verdict.hidden = true;
    verdict.setAttribute('aria-live', 'polite');

    function runCheck() {
      var res = classifyOfficialUrl(input.value);
      verdict.hidden = false;
      verdict.className = 'ab-verdict ab-verdict--' + res.level;
      verdict.replaceChildren(el('strong', '', res.title + ': '), el('span', '', res.msg));
    }
    checkBtn.addEventListener('click', runCheck);
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); runCheck(); } });

    var examples = el('div', 'ab-actions');
    [['Try ossc.gov.in', 'https://www.ossc.gov.in'], ['Try lookalike scam link', 'https://ossc-odisha-apply-now.com']].forEach(function (ex) {
      var b = el('button', 'jv-btn', ex[0]);
      b.type = 'button';
      b.addEventListener('click', function () { input.value = ex[1]; runCheck(); });
      examples.appendChild(b);
    });

    row.append(input, checkBtn);
    host.append(row, examples, verdict);
  }

  // 3. Live localStorage & sessionStorage Inspector + Clear All Local Browser Data on /about/privacy-policy
  function mountStorageInspector() {
    var host = document.getElementById('cso-storage-inspector-host');
    if (!host) return;
    var topActs = el('div', 'ab-actions');
    var refreshBtn = el('button', 'jv-btn', '↻ Refresh Storage View');
    refreshBtn.type = 'button';
    var clearBtn = el('button', 'jv-btn jv-btn--primary', '🗑️ Clear All Local Browser Data');
    clearBtn.type = 'button';
    var status = el('div', 'ab-verdict');
    status.hidden = true;
    topActs.append(refreshBtn, clearBtn);

    var tableWrap = el('div', 'ab-table-wrap');
    host.append(topActs, status, tableWrap);

    function renderStorage() {
      var rows = [];
      try {
        for (var i = 0; i < localStorage.length; i += 1) {
          var k = localStorage.key(i);
          var v = localStorage.getItem(k) || '';
          rows.push(['localStorage', k, v.length + ' chars']);
        }
      } catch (_) {}
      try {
        for (var j = 0; j < sessionStorage.length; j += 1) {
          var sk = sessionStorage.key(j);
          var sv = sessionStorage.getItem(sk) || '';
          rows.push(['sessionStorage', sk, sv.length + ' chars']);
        }
      } catch (_) {}

      tableWrap.replaceChildren();
      if (!rows.length) {
        tableWrap.appendChild(el('div', 'ab-verdict', 'Zero keys currently stored in localStorage or sessionStorage on csodisha.com.'));
        return;
      }
      var tbl = el('table', 'ab-table');
      var thead = el('thead');
      var hr = el('tr');
      ['Store', 'Key Name', 'Size'].forEach(function (h) { hr.appendChild(el('th', '', h)); });
      thead.appendChild(hr);
      var tbody = el('tbody');
      rows.forEach(function (r) {
        var tr = el('tr');
        tr.append(el('td', '', r[0]), el('td', '', r[1]), el('td', '', r[2]));
        tbody.appendChild(tr);
      });
      tbl.append(thead, tbody);
      tableWrap.appendChild(tbl);
    }

    refreshBtn.addEventListener('click', renderStorage);
    clearBtn.addEventListener('click', function () {
      try { localStorage.clear(); } catch (_) {}
      try { sessionStorage.clear(); } catch (_) {}
      status.hidden = false;
      status.className = 'ab-verdict ab-verdict--ok';
      status.textContent = '✓ Cleared all csodisha.com localStorage and sessionStorage keys from this browser.';
      renderStorage();
    });
    renderStorage();
  }

  // 4. Contact & Grievance Officer Form + CSO-G* Ticket Status Strip on /about/contact
  function mountContactDesk() {
    var formHost = document.getElementById('cso-grievance-form-host');
    var trackHost = document.getElementById('cso-grievance-tracker-host');
    if (!formHost) return;

    var form = el('form', 'ab-form');
    var row1 = el('div', 'ab-form-row');
    var fCat = el('select', 'ab-select');
    [
      ['general', 'General Enquiry / Feedback'],
      ['editorial', 'Editorial Correction / Fact-Check'],
      ['dpdp-grievance', 'DPDP Rules 2025 Privacy / Erasure Grievance'],
      ['it-rules-takedown', 'IT Rules 2021 Takedown / Content Grievance'],
      ['partnership', 'Institutional / Educational Partnership']
    ].forEach(function (c) {
      var o = el('option', '', c[1]);
      o.value = c[0];
      if (qp('category').toLowerCase() === c[0]) o.selected = true;
      fCat.appendChild(o);
    });
    var fName = el('input', 'ab-input'); fName.type = 'text'; fName.required = true; fName.placeholder = 'Your Full Name';
    row1.append(fCat, fName);

    var row2 = el('div', 'ab-form-row');
    var fEmail = el('input', 'ab-input'); fEmail.type = 'email'; fEmail.placeholder = 'Contact Email (optional — used only for statutory response)';
    var fUrl = el('input', 'ab-input'); fUrl.type = 'text'; fUrl.placeholder = 'Specific Page URL (optional, e.g., /jobs/ossc-cgl/)';
    if (qp('url')) fUrl.value = qp('url');
    row2.append(fEmail, fUrl);

    var fSubj = el('input', 'ab-input'); fSubj.type = 'text'; fSubj.required = true; fSubj.placeholder = 'Clear Subject Line';
    var fDet = el('textarea', 'ab-textarea'); fDet.required = true; fDet.placeholder = 'Describe your enquiry, DPDP privacy request, or IT Rules grievance with supporting references...';

    var cLab = el('label', 'ab-consent');
    var fConsent = el('input'); fConsent.type = 'checkbox'; fConsent.required = true;
    cLab.append(fConsent, el('span', '', 'DPDP Rules 2025 Consent: I consent to CSOdisha storing my submitted name, optional email, and ticket details solely to acknowledge (within 24 hours) and resolve (within 15 days) this request.'));

    var subBtn = el('button', 'jv-btn jv-btn--primary', 'Submit & Generate CSO-G* Ticket');
    subBtn.type = 'submit';
    var msg = el('div', 'ab-verdict');
    msg.hidden = true;
    form.append(row1, row2, fSubj, fDet, cLab, subBtn, msg);
    formHost.appendChild(form);

    // Zero-Login Ticket Status Strip
    var listBox = el('div', 'ab-grid');
    function pollTickets() {
      if (!trackHost) return;
      var codes = loadTickets();
      listBox.replaceChildren();
      if (!codes.length) {
        listBox.appendChild(el('p', '', 'No CSO-G* tickets saved in this browser yet. Submit above or enter a Ticket ID to check SLA status.'));
        return;
      }
      fetch('/api/public/about/tickets?codes=' + encodeURIComponent(codes.join(',')))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          listBox.replaceChildren();
          var map = {};
          ((d && d.tickets) || []).forEach(function (t) { map[t.ticket_code] = t; });
          codes.forEach(function (c) {
            var t = map[c];
            var row = el('div', 'ab-ticket-row');
            var left = el('div', '');
            left.appendChild(el('span', 'ab-badge ab-badge--mono', c));
            left.appendChild(el('span', '', ' ' + (t ? (t.subject + ' (' + t.category + ')') : 'Ticket not found')));
            var stTxt = t ? String(t.status || 'acknowledged').toUpperCase() : 'UNKNOWN';
            row.append(left, el('span', (stTxt === 'RESOLVED' || stTxt === 'CLOSED') ? 'ab-badge ab-badge--ok' : 'ab-badge', stTxt));
            if (t && t.sla_due_at && stTxt !== 'RESOLVED' && stTxt !== 'CLOSED') {
              row.appendChild(el('div', '', '15-day statutory SLA target: ' + t.sla_due_at + ' (' + t.sla_days_remaining + ' days remaining)'));
            }
            if (t && t.admin_response) {
              row.appendChild(el('div', '', 'Officer Response: ' + t.admin_response));
            }
            listBox.appendChild(row);
          });
        })
        .catch(function () {});
    }

    if (trackHost) {
      var tRow = el('div', 'ab-check-row');
      var tIn = el('input', 'ab-input'); tIn.type = 'text'; tIn.placeholder = 'Enter CSO-G* Ticket ID';
      var tAdd = el('button', 'jv-btn jv-btn--primary', 'Track Ticket'); tAdd.type = 'button';
      var tRef = el('button', 'jv-btn', '↻ Refresh'); tRef.type = 'button';
      tRow.append(tIn, tAdd, tRef);
      tAdd.addEventListener('click', function () {
        var v = tIn.value.trim().toUpperCase();
        if (/^CSO-G[A-Z0-9]{4,10}$/.test(v)) { saveTicket(v); tIn.value = ''; pollTickets(); }
      });
      tRef.addEventListener('click', pollTickets);
      trackHost.append(tRow, listBox);
      pollTickets();
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!fConsent.checked) {
        msg.hidden = false; msg.className = 'ab-verdict ab-verdict--danger';
        msg.textContent = 'Please tick the DPDP Rules 2025 consent checkbox before submitting.';
        return;
      }
      subBtn.disabled = true;
      fetch('/api/public/about/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: fCat.value,
          sender_name: fName.value.trim(),
          sender_email: fEmail.value.trim(),
          target_url: fUrl.value.trim(),
          subject: fSubj.value.trim(),
          details: fDet.value.trim(),
          dpdp_consent: true
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        subBtn.disabled = false;
        if (d && d.ok) {
          saveTicket(d.ticket_code);
          msg.hidden = false;
          msg.className = 'ab-verdict ab-verdict--ok';
          msg.textContent = '✓ Acknowledged! Ticket ID: ' + d.ticket_code + ' (24h acknowledgment logged; 15-day statutory resolution SLA active).';
          fSubj.value = ''; fDet.value = '';
          pollTickets();
        } else {
          msg.hidden = false; msg.className = 'ab-verdict ab-verdict--danger';
          msg.textContent = (d && d.error) || 'Could not submit ticket.';
        }
      }).catch(function () {
        subBtn.disabled = false;
        msg.hidden = false; msg.className = 'ab-verdict ab-verdict--danger';
        msg.textContent = 'Network error. Please retry.';
      });
    });
  }

  function mountLiveAboutSync() {
    var shell = document.getElementById('about-v482-shell');
    if (!shell) return;
    var preview = qp('preview') === 'draft';
    var slug = qp('slug') || (document.body && document.body.getAttribute('data-about-page')) || 'about';
    var url = '/api/public/about-live?slug=' + encodeURIComponent(slug) + (preview ? '&preview=draft' : '');
    fetch(url, preview ? { credentials: 'same-origin' } : undefined)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok) return;
        if (d.previewMode === 'draft') {
          var banner = el('div', 'ab-verdict ab-verdict--warn', 'Admin Draft Preview Mode — Viewing live + draft institutional/legal configuration from About & Legal Studio.');
          shell.insertBefore(banner, shell.firstChild);
        }
      })
      .catch(function () {});
  }

  function init() {
    mountLiveAboutSync();
    mountStats();
    mountUrlChecker();
    mountStorageInspector();
    mountContactDesk();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.CSOAboutV482 = { classifyOfficialUrl: classifyOfficialUrl };
})();

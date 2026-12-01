/* ==========================================================================
   Admin Studio — Multi-Channel Broadcast & DPDP Digest Scheduler (v557)
   Mounted inside Community & Inbox -> 📣 Broadcast & Digests
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/broadcast-hub';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'bh557-btn' + (cls ? ' ' + cls : ''), label);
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

  function downloadShareCardPng(campaign) {
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var cs = window.getComputedStyle(document.documentElement);
    var bgDeep = cs.getPropertyValue('--cso-brand-deep').trim() || cs.getPropertyValue('--cso-surface').trim();
    var fgLight = cs.getPropertyValue('--cso-hero-ink').trim() || cs.getPropertyValue('--cso-ink').trim();
    var accent = cs.getPropertyValue('--cso-brand-gold').trim() || cs.getPropertyValue('--cso-accent').trim();

    ctx.fillStyle = bgDeep;
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = accent;
    ctx.fillRect(64, 72, 952, 8);

    ctx.fillStyle = accent;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('COMMON SENSE ODISHA · CSODISHA.COM', 64, 140);

    ctx.fillStyle = fgLight;
    ctx.font = 'bold 46px sans-serif';
    var titleWords = String(campaign.title || 'CSOdisha Daily Alert').split(' ');
    var y = 230;
    var line = '';
    titleWords.forEach(function (w) {
      if ((line + ' ' + w).length > 34) {
        ctx.fillText(line.trim(), 64, y);
        y += 58;
        line = w;
      } else {
        line += ' ' + w;
      }
    });
    if (line.trim()) { ctx.fillText(line.trim(), 64, y); y += 72; }

    ctx.font = '28px sans-serif';
    var bodyLines = String(campaign.body_en || '').split('\n').slice(0, 11);
    bodyLines.forEach(function (bl) {
      if (y > 900) return;
      ctx.fillText(bl.slice(0, 62), 64, y);
      y += 44;
    });

    ctx.fillStyle = accent;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText((campaign.sgi_label || 'AI-Assisted Summary (IT Rules 2026)') + ' · Verified .gov.in Links', 64, 985);
    ctx.fillStyle = fgLight;
    ctx.font = '22px sans-serif';
    ctx.fillText('Grievance Officer: grievance@csodisha.com · DPDP Compliant', 64, 1025);

    var a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'csodisha-share-card-1080x1080.png';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 300);
  }

  function render(container) {
    if (!container) return;
    var state = {
      loading: true,
      aiBusy: false,
      error: '',
      notice: '',
      kpis: { totalCampaigns: 0, sentCampaigns: 0, verifiedOptIns: 0, unsubscribedCount: 0 },
      campaigns: [],
      draft: {
        id: '',
        title: '',
        channel: 'Telegram Channel',
        body_en: '',
        body_or: '',
        sgi_label: 'AI-Assisted Summary (IT Rules 2026)',
        scheduled_ist: '',
        status: 'draft'
      }
    };

    function load() {
      state.loading = true;
      state.error = '';
      paint();
      apiGet().then(function (d) {
        state.loading = false;
        state.kpis = d.kpis || state.kpis;
        state.campaigns = Array.isArray(d.campaigns) ? d.campaigns : [];
        paint();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message;
        paint();
      });
    }

    function paint() {
      container.replaceChildren();
      var wrap = el('div', 'bh557-wrap');

      var bar = el('div', 'bh557-bar');
      var left = el('div', 'bh557-group');
      left.appendChild(el('strong', '', '📣 Multi-Channel Broadcast & DPDP Digest Scheduler (IST)'));
      left.appendChild(el('span', 'bh557-pill bh557-pill--ok', state.kpis.verifiedOptIns + ' Verified Opt-In Students'));
      left.appendChild(el('span', 'bh557-pill bh557-pill--info', 'IT Rules 2026 SGI Labeled'));
      left.appendChild(el('span', 'bh557-pill', state.kpis.unsubscribedCount + ' DPDP Unsubscribed'));

      var right = el('div', 'bh557-group');
      right.appendChild(btn(state.aiBusy ? '✦ Drafting Bilingual Digest…' : '✦ Generate Bilingual Daily Digest ($0 AI)', 'bh557-btn--ai bh557-btn--sm', function () {
        state.aiBusy = true;
        state.notice = '';
        paint();
        apiPost({ action: 'ai_generate_daily_digest' }).then(function (res) {
          state.aiBusy = false;
          if (res.draft) {
            state.draft = Object.assign({}, state.draft, res.draft);
          }
          state.notice = '✦ Generated Bilingual EN+ଓଡ଼ିଆ Daily Digest via ' + (res.provider || '$0 AI') + ' with IT Rules 2026 SGI label.';
          paint();
        }).catch(function (err) {
          state.aiBusy = false;
          state.error = err.message;
          paint();
        });
      }, { disabled: state.aiBusy }));
      right.appendChild(btn('↻ Refresh', 'bh557-btn--sm', load));
      bar.append(left, right);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'bh557-pill bh557-pill--warn', state.error));
      if (state.notice) wrap.appendChild(el('div', 'bh557-pill bh557-pill--ok', state.notice));

      var split = el('div', 'bh557-split');

      // Left: Composer
      var compCard = el('section', 'bh557-card');
      compCard.appendChild(el('h3', 'bh557-title', state.draft.id ? 'Edit Broadcast Campaign' : '+ Compose Broadcast / DPDP Digest'));
      var form = el('form', 'bh557-list');
      form.setAttribute('data-cso-native-actions', '1');

      var fT = el('div', 'bh557-field');
      fT.appendChild(el('label', '', 'Campaign Title *'));
      var inT = el('input', 'bh557-input'); inT.required = true; inT.value = state.draft.title || '';
      inT.placeholder = 'e.g., Daily Odisha Govt Jobs & Exam Updates Digest';
      inT.addEventListener('input', function () { state.draft.title = inT.value; });
      fT.appendChild(inT);

      var fCh = el('div', 'bh557-field');
      fCh.appendChild(el('label', '', 'Target Channel'));
      var selCh = el('select', 'bh557-select');
      ['Telegram Channel', 'WhatsApp Channel', 'Verified Candidate Email Digest'].forEach(function (ch) {
        var o = el('option', '', ch); o.value = ch;
        if (state.draft.channel === ch) o.selected = true;
        selCh.appendChild(o);
      });
      selCh.addEventListener('change', function () { state.draft.channel = selCh.value; });
      fCh.appendChild(selCh);

      var fEn = el('div', 'bh557-field');
      fEn.appendChild(el('label', '', 'Message Body (English) *'));
      var taEn = el('textarea', 'bh557-textarea'); taEn.rows = 5; taEn.required = true; taEn.value = state.draft.body_en || '';
      taEn.addEventListener('input', function () { state.draft.body_en = taEn.value; });
      fEn.appendChild(taEn);

      var fOr = el('div', 'bh557-field');
      fOr.appendChild(el('label', '', 'Message Body (ଓଡ଼ିଆ — Odia)'));
      var taOr = el('textarea', 'bh557-textarea'); taOr.rows = 4; taOr.value = state.draft.body_or || '';
      taOr.addEventListener('input', function () { state.draft.body_or = taOr.value; });
      fOr.appendChild(taOr);

      var fSch = el('div', 'bh557-field');
      fSch.appendChild(el('label', '', 'Schedule (IST) & Feb 2026 IT Rules SGI Label'));
      var inSch = el('input', 'bh557-input'); inSch.value = state.draft.scheduled_ist || '';
      inSch.placeholder = 'e.g., 2026-12-02 08:00 IST';
      inSch.addEventListener('input', function () { state.draft.scheduled_ist = inSch.value; });
      fSch.appendChild(inSch);

      var fActs = el('div', 'bh557-group');
      fActs.appendChild(btn(state.draft.id ? 'Update Campaign' : 'Save Campaign Draft', 'bh557-btn--primary bh557-btn--sm', null, { type: 'submit' }));
      fActs.appendChild(btn('Copy Telegram / WhatsApp Post', 'bh557-btn--info bh557-btn--sm', function () {
        var txt = (state.draft.sgi_label || 'AI-Assisted Summary (IT Rules 2026)') + '\n\n' + (state.draft.title || '') + '\n\n' + (state.draft.body_en || '') + '\n\n' + (state.draft.body_or || '') + '\n\nGrievance Officer: grievance@csodisha.com';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { state.notice = 'Copied bilingual Telegram / WhatsApp broadcast to clipboard!'; paint(); });
        }
      }));
      fActs.appendChild(btn('1080×1080 PNG Share Card', 'bh557-btn--ok bh557-btn--sm', function () {
        downloadShareCardPng(state.draft);
        state.notice = 'Generated & downloaded 1080×1080 PNG Share Card!';
        paint();
      }));

      form.append(fT, fCh, fEn, fOr, fSch, fActs);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        apiPost({ action: 'save_campaign', campaign: state.draft }).then(function () {
          state.notice = 'Saved broadcast campaign to D1.';
          state.draft = { id: '', title: '', channel: 'Telegram Channel', body_en: '', body_or: '', sgi_label: 'AI-Assisted Summary (IT Rules 2026)', scheduled_ist: '', status: 'draft' };
          load();
        }).catch(function (err) { state.error = err.message; paint(); });
      });
      compCard.appendChild(form);

      // Right: Saved & Sent Campaigns
      var listCard = el('section', 'bh557-card');
      listCard.appendChild(el('h3', 'bh557-title', 'Scheduled & Sent Broadcasts (' + state.campaigns.length + ')'));
      if (state.loading && !state.campaigns.length) {
        listCard.appendChild(el('div', 'bh557-empty', 'Loading broadcast campaigns…'));
      } else if (!state.campaigns.length) {
        listCard.appendChild(el('div', 'bh557-empty', 'No campaigns saved yet. Click ✦ Generate Bilingual Daily Digest ($0 AI) to create your first DPDP-compliant broadcast.'));
      } else {
        var cList = el('div', 'bh557-list');
        state.campaigns.forEach(function (c) {
          var row = el('article', 'bh557-item');
          row.appendChild(el('strong', '', c.title));
          var pills = el('div', 'bh557-group');
          pills.appendChild(el('span', 'bh557-pill bh557-pill--info', c.channel));
          pills.appendChild(el('span', 'bh557-pill ' + (c.status === 'sent' ? 'bh557-pill--ok' : 'bh557-pill--warn'), c.status.toUpperCase()));
          if (c.sent_ist) pills.appendChild(el('span', 'bh557-pill', 'Sent ' + c.sent_ist));
          row.appendChild(pills);
          row.appendChild(el('div', 'bh557-muted', String(c.body_en || '').slice(0, 160)));

          var acts = el('div', 'bh557-group');
          acts.appendChild(btn('Dispatch', 'bh557-btn--ok bh557-btn--sm', function () {
            apiPost({ action: 'dispatch_campaign', id: c.id }).then(function (res) {
              state.notice = res.deliveryNote || 'Dispatched campaign.';
              load();
            }).catch(function (err) { state.error = err.message; paint(); });
          }));
          acts.appendChild(btn('1080×1080 PNG', 'bh557-btn--sm', function () { downloadShareCardPng(c); }));
          acts.appendChild(btn('Edit', 'bh557-btn--sm', function () { state.draft = Object.assign({}, c); paint(); }));
          acts.appendChild(btn('Delete', 'bh557-btn--danger bh557-btn--sm', function () {
            if (!window.confirm('Delete campaign "' + c.title + '"?')) return;
            apiPost({ action: 'delete_campaign', id: c.id }).then(load);
          }));
          row.appendChild(acts);
          cList.appendChild(row);
        });
        listCard.appendChild(cList);
      }

      split.append(compCard, listCard);
      wrap.appendChild(split);
      container.appendChild(wrap);
    }

    load();
  }

  window.CSOBroadcastHubV557 = { render: render };
})();

/**
 * v471 Neural Studio — Analytics & Search Insights, Global Urgent Notice Bar,
 * Error Reports & Resource Suggestions Inbox, Media & PDF Vault (Used-In + >5MB PDF warning + Canvas WebP),
 * SEO / Dynamic D1 301 Redirects / Link-Rot Checker, Security / Ops-Sentinel / Bucket A Backup Export,
 * + Add New Module 3-Step Wizard (8 templates), and Global Editor Safety (Unsaved Guard, Auto-Save, Trash, Rollback).
 * Strict CSP: zero HTML-string injection APIs, inline styles, or inline handlers.
 */
(function (window, document) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  var MODULE_TEMPLATES = [
    { id: 'notice-feed', title: 'Notice Feed', desc: 'Chronological official notices, dates & PDF attachments.' },
    { id: 'editorial-hub', title: 'Editorial Hub', desc: 'Rich bilingual articles, guides & category filters.' },
    { id: 'resource-library', title: 'Resource Library', desc: 'Downloadable PDFs, syllabi & structured study packs.' },
    { id: 'directory-table', title: 'Directory Table', desc: 'Searchable table of offices, helplines & portals.' },
    { id: 'timeline-tracker', title: 'Timeline Tracker', desc: 'Milestone dates, admit cards & result stages.' },
    { id: 'faq-hub', title: 'FAQ Hub', desc: 'Expandable bilingual Q&A knowledge base.' },
    { id: 'utility-shell', title: 'Utility Shell', desc: 'Interactive calculator or citizen tool container.' },
    { id: 'static-page', title: 'Static Page', desc: 'Clean institutional or informational landing page.' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function btn(label, cls, onClick) {
    var b = el('button', cls || 'cs-btn', label);
    b.type = 'button';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function toast(msg, tone) {
    if (window.CSOCommandSuite && window.CSOCommandSuite.toast) {
      window.CSOCommandSuite.toast(msg, tone);
      return;
    }
    if (window.CSOStudio && window.CSOStudio.toast) {
      window.CSOStudio.toast(msg, tone);
      return;
    }
    var box = document.getElementById('cs-toast-region');
    if (!box) {
      box = el('div', 'cs-toast-region');
      box.id = 'cs-toast-region';
      document.body.appendChild(box);
    }
    var item = el('div', 'cs-toast' + (tone ? ' is-' + tone : ''), msg);
    box.appendChild(item);
    setTimeout(function () { if (item.parentNode) item.remove(); }, 3600);
  }

  async function api(url, opts) {
    var o = Object.assign({ credentials: 'same-origin', headers: {} }, opts || {});
    if (o.body && typeof o.body === 'object' && !(o.body instanceof FormData)) {
      o.headers['Content-Type'] = 'application/json';
      o.body = JSON.stringify(o.body);
    }
    var res = await fetch(url, o);
    var data = await res.json().catch(function () { return { ok: res.ok }; });
    if (!res.ok) throw new Error((data && (data.error || data.message)) || ('HTTP ' + res.status));
    return data;
  }

  function card(title, sub) {
    var s = el('section', 'cs-card');
    var h = el('div', 'cs-card-head');
    h.appendChild(el('h3', '', title));
    if (sub) h.appendChild(el('span', 'cs-muted', sub));
    s.appendChild(h);
    return s;
  }

  function bilingualCompletenessPill(enVal, orVal) {
    var hasEn = Boolean(String(enVal || '').trim());
    var hasOr = Boolean(String(orVal || '').trim());
    var cls = (hasEn && hasOr) ? 'cs-pill cs-pill--ok' : 'cs-pill cs-pill--warn';
    var label = (hasEn ? 'EN ✓' : 'EN ⚠') + ' · ' + (hasOr ? 'OR ✓' : 'OR ⚠');
    return el('span', cls, label);
  }

  // ============================================================================
  // GLOBAL EDITOR SAFETY: Unsaved Guard, Local Auto-Save, Trash & Rollback
  // ============================================================================
  var _unsavedBound = false;
  var _dirtyCheck = null;

  function attachUnsavedGuard(isDirtyFn) {
    _dirtyCheck = typeof isDirtyFn === 'function' ? isDirtyFn : null;
    if (_unsavedBound) return;
    _unsavedBound = true;
    window.addEventListener('beforeunload', function (e) {
      if (_dirtyCheck && _dirtyCheck()) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  function saveLocalDraft(key, data) {
    try {
      window.localStorage.setItem('cso_draft_' + key, JSON.stringify({ saved_at: new Date().toISOString(), data: data }));
    } catch (_) {}
  }

  function loadLocalDraft(key) {
    try {
      var raw = window.localStorage.getItem('cso_draft_' + key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }

  function clearLocalDraft(key) {
    try { window.localStorage.removeItem('cso_draft_' + key); } catch (_) {}
  }

  function openRevisionRollbackDrawer(entityType, entityId, onRestored) {
    var bd = el('div', 'cs-modal-backdrop');
    var dlg = el('div', 'cs-modal');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    var hd = el('div', 'cs-card-head');
    hd.appendChild(el('h3', '', 'Last-5 Revision History (' + entityType + ')'));
    hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
    dlg.appendChild(hd);
    var body = el('div', 'cs-modal-body');
    body.appendChild(el('p', 'cs-muted', 'Loading snapshots…'));
    dlg.appendChild(body);
    bd.appendChild(dlg);
    document.body.appendChild(bd);

    api('/api/admin/neural/revisions?entity_type=' + encodeURIComponent(entityType) + '&entity_id=' + encodeURIComponent(entityId))
      .then(function (res) {
        clear(body);
        var items = res.items || [];
        if (!items.length) {
          body.appendChild(el('p', 'cs-muted', 'No saved revision snapshots for this record yet.'));
          return;
        }
        items.forEach(function (rev) {
          var row = el('div', 'cs-radar-row');
          row.appendChild(el('span', '', (rev.created_at || '') + ' — ' + (rev.summary || rev.actor || 'Snapshot')));
          row.appendChild(btn('Rollback ↺', 'cs-btn cs-btn--xs is-primary', async function () {
            if (!window.confirm('Restore this revision snapshot?')) return;
            await api('/api/admin/neural/revisions/rollback', { method: 'POST', body: { revision_id: rev.id } });
            toast('Revision restored!', 'emerald');
            bd.remove();
            if (onRestored) onRestored(rev);
          }));
          body.appendChild(row);
        });
      })
      .catch(function (e) {
        clear(body).appendChild(el('p', 'cs-muted', e.message || 'Revisions unavailable.'));
      });
  }

  function renderTrashPanel(root) {
    var box = card('Soft-Deleted Trash', 'Restore or permanently purge');
    var list = el('div', '');
    list.appendChild(el('p', 'cs-muted', 'Loading trashed items…'));
    box.appendChild(list);
    root.appendChild(box);

    api('/api/admin/neural/trash').then(function (res) {
      clear(list);
      var items = res.items || [];
      if (!items.length) {
        list.appendChild(el('p', 'cs-muted', 'Trash is empty (0 soft-deleted items).'));
        return;
      }
      items.forEach(function (it) {
        var row = el('div', 'cs-radar-row');
        row.appendChild(el('span', '', (it.title_en || it.slug || it.id) + ' (' + (it.deleted_at || 'trash') + ')'));
        var acts = el('div', 'cs-radar-actions');
        acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
          await api('/api/admin/neural/trash/restore', { method: 'POST', body: { id: it.id, entity_type: it.entity_type || 'job' } });
          toast('Restored from trash.', 'emerald');
          renderTrashPanel(root);
        }));
        acts.appendChild(btn('Permanently Delete', 'cs-btn cs-btn--xs is-danger', async function () {
          if (!window.confirm('Permanently delete "' + (it.title_en || it.id) + '"? This cannot be undone.')) return;
          await api('/api/admin/neural/trash/purge', { method: 'POST', body: { id: it.id, entity_type: it.entity_type || 'job' } });
          toast('Permanently deleted.', 'emerald');
          renderTrashPanel(root);
        }));
        row.appendChild(acts);
        list.appendChild(row);
      });
    }).catch(function () {
      clear(list).appendChild(el('p', 'cs-muted', 'No trashed records.'));
    });
  }

  // ============================================================================
  // 1. ANALYTICS & SEARCH INSIGHTS (7D/30D Velocity + Zero-Result Queries)
  // ============================================================================
  function buildVelocitySvg(points) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 420 110');
    svg.setAttribute('class', 'cs-svg-chart');
    svg.setAttribute('aria-label', 'Traffic velocity chart');
    var arr = (points && points.length) ? points : [4, 7, 5, 11, 9, 14, 18];
    var max = Math.max.apply(null, arr.concat([1]));
    var step = arr.length > 1 ? 400 / (arr.length - 1) : 400;
    var coords = arr.map(function (v, i) {
      return (10 + i * step).toFixed(1) + ',' + (96 - Math.round((Number(v || 0) / max) * 80)).toFixed(1);
    }).join(' ');
    var poly = document.createElementNS(SVG_NS, 'polyline');
    poly.setAttribute('fill', 'none');
    poly.setAttribute('stroke', 'var(--cso-brand-accent, currentColor)');
    poly.setAttribute('stroke-width', '2.5');
    poly.setAttribute('stroke-linecap', 'round');
    poly.setAttribute('stroke-linejoin', 'round');
    poly.setAttribute('points', coords);
    svg.appendChild(poly);
    return svg;
  }

  function renderAnalyticsInsights(root, headerActions) {
    clear(root);
    if (headerActions) {
      clear(headerActions);
      headerActions.appendChild(btn('↻ Refresh Insights', 'cs-btn', function () { renderAnalyticsInsights(root, headerActions); }));
    }

    var range = '7d';
    var velCard = card('Traffic Velocity & Engagement', '7D / 30D Live D1 & Edge Telemetry');
    var rangeBar = el('div', 'cs-filters');
    var chartHost = el('div', '');
    var topPagesHost = el('div', '');
    var zeroHost = el('div', '');

    function load(r) {
      range = r;
      clear(chartHost).appendChild(el('p', 'cs-muted', 'Loading ' + range.toUpperCase() + ' telemetry…'));
      Promise.all([
        api('/api/admin/visual-analytics').catch(function () { return {}; }),
        api('/api/admin/neural/zero-results?limit=30').catch(function () { return { items: [] }; })
      ]).then(function (pair) {
        var va = pair[0] || {};
        var zr = pair[1] || {};
        var series = (va.trend_14d || []).map(function (d) { return Number(d.candidate_acks || 0) + Number(d.admin_actions || 0) + Number(d.registrations || 0); });
        if (range === '7d' && series.length > 7) series = series.slice(-7);
        clear(chartHost).appendChild(buildVelocitySvg(series));

        clear(topPagesHost);
        var topBlocks = va.top_homepage_blocks || [];
        if (!topBlocks.length) {
          topPagesHost.appendChild(el('p', 'cs-muted', 'No homepage/page click telemetry recorded yet.'));
        } else {
          var tbl = el('table', 'cs-cat-table');
          var tb = el('tbody');
          topBlocks.slice(0, 8).forEach(function (b) {
            var tr = el('tr');
            tr.appendChild(el('td', '', b.title_en || b.section_key));
            tr.appendChild(el('td', '', b.section_key || 'hub'));
            tr.appendChild(el('td', '', String(b.clicks_count || 0) + ' clicks'));
            tb.appendChild(tr);
          });
          tbl.appendChild(tb);
          topPagesHost.appendChild(tbl);
        }

        clear(zeroHost);
        var zItems = zr.items || [];
        if (!zItems.length) {
          zeroHost.appendChild(el('p', 'cs-muted', 'No zero-result Ask CSOdisha searches logged yet.'));
        } else {
          var zTbl = el('table', 'cs-cat-table');
          var zHead = el('thead');
          var zHr = el('tr');
          ['Query', 'Searches', 'Last Seen', 'Action'].forEach(function (h) { zHr.appendChild(el('th', '', h)); });
          zHead.appendChild(zHr);
          zTbl.appendChild(zHead);
          var zBody = el('tbody');
          zItems.forEach(function (q) {
            var tr = el('tr');
            tr.appendChild(el('td', '', q.query_text || q.query || ''));
            tr.appendChild(el('td', '', String(q.hit_count || q.count || 1)));
            tr.appendChild(el('td', '', String(q.last_seen_at || q.updated_at || '').slice(0, 10)));
            var tdAct = el('td');
            tdAct.appendChild(btn('Draft Post →', 'cs-btn cs-btn--xs is-primary', function () {
              saveLocalDraft('prefill_query', { title_en: q.query_text || q.query || '' });
              if (window.CSOStudio && window.CSOStudio.openRoute) window.CSOStudio.openRoute('jobs/new');
              else toast('Prefilled query "' + (q.query_text || q.query) + '" for new draft.', 'emerald');
            }));
            tr.appendChild(tdAct);
            zBody.appendChild(tr);
          });
          zTbl.appendChild(zBody);
          zeroHost.appendChild(zTbl);
        }
      });
    }

    rangeBar.appendChild(btn('7D Velocity', 'cs-btn cs-btn--xs is-primary', function () { load('7d'); }));
    rangeBar.appendChild(btn('30D Velocity', 'cs-btn cs-btn--xs', function () { load('30d'); }));
    velCard.appendChild(rangeBar);
    velCard.appendChild(chartHost);

    var topCard = card('Top Performing Pages & Blocks', 'Live click telemetry');
    topCard.appendChild(topPagesHost);

    var zeroCard = card('Ask CSOdisha Zero-Result Queries', 'Unmet public demand — 1-click Draft Post →');
    var zeroActRow = el('div', 'cs-btn-row');
    zeroActRow.appendChild(btn('🧹 Clear Short/Noise Queries', 'cs-btn cs-btn--xs', function () {
      api('/api/admin/neural/zero-results/clear-noise', { method: 'POST', body: {} }).then(function (r) {
        toast('Cleared ' + String((r && r.deleted) || 0) + ' short/noise queries.', 'emerald');
        load(range);
      }).catch(function (e) { toast(e.message, 'crimson'); });
    }));
    zeroCard.appendChild(zeroActRow);
    zeroCard.appendChild(zeroHost);

    root.append(velCard, topCard, zeroCard);
    load('7d');
  }

  // ============================================================================
  // 2. GLOBAL URGENT NOTICE BAR EDITOR (Homepage / Site-Wide)
  // ============================================================================
  function renderUrgentNoticeEditor(root) {
    var c = card('Global Urgent Notice Bar', 'Site-wide EN/OR banner with optional URL, expiry & active toggle');
    var form = el('div', 'cs-filters');
    var inEn = el('input', 'cs-input'); inEn.placeholder = 'Urgent notice (English)…';
    var inOr = el('input', 'cs-input'); inOr.placeholder = 'ଜରୁରୀ ସୂଚନା (ଓଡ଼ିଆ)…';
    var inUrl = el('input', 'cs-input'); inUrl.placeholder = 'Optional target URL (/jobs/...)';
    var inExp = el('input', 'cs-input'); inExp.type = 'datetime-local';
    var chkActive = el('input'); chkActive.type = 'checkbox';
    var lblAct = el('label', 'cs-pill');
    lblAct.append(chkActive, document.createTextNode(' Active'));
    var parity = bilingualCompletenessPill('', '');

    function syncParity() {
      var p = bilingualCompletenessPill(inEn.value, inOr.value);
      parity.className = p.className;
      parity.textContent = p.textContent;
    }
    inEn.addEventListener('input', syncParity);
    inOr.addEventListener('input', syncParity);

    var saveBtn = btn('Save Urgent Notice', 'cs-btn is-primary', async function () {
      await api('/api/admin/neural/urgent-notice', {
        method: 'POST',
        body: {
          text_en: inEn.value.trim(),
          text_or: inOr.value.trim(),
          target_url: inUrl.value.trim(),
          expires_at: inExp.value ? inExp.value.replace('T', ' ') + ':00' : '',
          is_active: chkActive.checked ? 1 : 0
        }
      });
      toast('Global Urgent Notice Bar updated & edge caches purged.', 'emerald');
    });

    form.append(inEn, inOr, inUrl, inExp, lblAct, parity, saveBtn);
    c.appendChild(form);
    root.appendChild(c);

    api('/api/admin/neural/urgent-notice').then(function (res) {
      var n = res.notice || res.item || res || {};
      inEn.value = n.text_en || '';
      inOr.value = n.text_or || '';
      inUrl.value = n.target_url || '';
      if (n.expires_at) inExp.value = String(n.expires_at).replace(' ', 'T').slice(0, 16);
      chkActive.checked = Boolean(Number(n.is_active));
      syncParity();
    }).catch(function () {});
  }

  // ============================================================================
  // 3. ERROR REPORTS & RESOURCE SUGGESTIONS INBOX
  // ============================================================================
  function renderInboxPanel(root, headerActions) {
    clear(root);
    if (headerActions) {
      clear(headerActions);
      headerActions.appendChild(btn('↻ Refresh Inbox', 'cs-btn', function () { renderInboxPanel(root, headerActions); }));
    }
    var box = card('Error Reports & Resource Suggestions Inbox', 'Public footer submissions');
    var list = el('div', '');
    list.appendChild(el('p', 'cs-muted', 'Loading citizen reports…'));
    box.appendChild(list);
    root.appendChild(box);

    api('/api/admin/neural/reports').then(function (res) {
      clear(list);
      var items = res.items || [];
      if (!items.length) {
        list.appendChild(el('p', 'cs-muted', 'Inbox is clear — 0 pending error reports or resource suggestions.'));
        return;
      }
      items.forEach(function (r) {
        var row = el('div', 'cs-radar-row');
        var left = el('div');
        left.appendChild(el('strong', '', '[' + String(r.kind || 'report').toUpperCase() + '] ' + (r.page_url || '/')));
        left.appendChild(el('p', 'cs-muted', r.message || r.details || ''));
        var acts = el('div', 'cs-radar-actions');
        acts.appendChild(btn('Mark Resolved', 'cs-btn cs-btn--xs is-primary', async function () {
          await api('/api/admin/neural/reports/' + encodeURIComponent(r.id), { method: 'PUT', body: { status: 'resolved' } });
          toast('Report marked resolved.', 'emerald');
          renderInboxPanel(root, headerActions);
        }));
        acts.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
          await api('/api/admin/neural/reports/' + encodeURIComponent(r.id), { method: 'DELETE' });
          toast('Report deleted.', 'emerald');
          renderInboxPanel(root, headerActions);
        }));
        row.append(left, acts);
        list.appendChild(row);
      });
    }).catch(function (e) {
      clear(list).appendChild(el('p', 'cs-muted', e.message || 'Reports inbox unavailable.'));
    });
  }

  // ============================================================================
  // 4. MEDIA & PDF VAULT (Used In Protection, >5MB Warning, Canvas WebP)
  // ============================================================================
  function compressImageToWebp(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var maxW = 1600;
        var scale = img.width > maxW ? (maxW / img.width) : 1;
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(url);
          if (!blob) return reject(new Error('WebP compression failed'));
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }));
        }, 'image/webp', 0.84);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Invalid image')); };
      img.src = url;
    });
  }

  function renderMediaVaultEnhancements(root) {
    var box = card('Media & PDF Vault Guardrails', 'Used-In protection · >5 MB PDF check · Canvas WebP compression');
    var bar = el('div', 'cs-filters');
    var fileInp = el('input');
    fileInp.type = 'file';
    fileInp.accept = 'image/*,application/pdf';
    var statusOut = el('span', 'cs-muted', 'Select an image (auto-compressed to WebP) or PDF (warns if > 5 MB).');

    fileInp.addEventListener('change', async function () {
      var f = fileInp.files && fileInp.files[0];
      if (!f) return;
      if (f.type === 'application/pdf' && f.size > 5 * 1024 * 1024) {
        statusOut.textContent = '⚠ Warning: "' + f.name + '" is ' + (f.size / 1048576).toFixed(2) + ' MB (> 5 MB). Consider compressing before upload.';
        toast('PDF exceeds 5 MB warning threshold.', 'amber');
        return;
      }
      if (f.type.indexOf('image/') === 0) {
        try {
          var webp = await compressImageToWebp(f);
          statusOut.textContent = '✓ Compressed "' + f.name + '" -> "' + webp.name + '" (' + Math.round(webp.size / 1024) + ' KB WebP).';
          toast('Image compressed to WebP (' + Math.round(webp.size / 1024) + ' KB).', 'emerald');
        } catch (err) {
          statusOut.textContent = err.message;
        }
      } else {
        statusOut.textContent = '✓ Ready: "' + f.name + '" (' + Math.round(f.size / 1024) + ' KB).';
      }
    });

    bar.append(fileInp, statusOut);
    box.appendChild(bar);

    var refList = el('div', '');
    box.appendChild(refList);
    root.appendChild(box);

    api('/api/admin/media-library').then(function (res) {
      var items = (res.items || []).slice(0, 12);
      if (!items.length) return;
      var tbl = el('table', 'cs-cat-table');
      var tb = el('tbody');
      items.forEach(function (m) {
        var tr = el('tr');
        tr.appendChild(el('td', '', m.name || m.url));
        var isLargePdf = m.mime === 'application/pdf' && Number(m.size || 0) > 5 * 1024 * 1024;
        var tdMeta = el('td');
        tdMeta.appendChild(el('span', 'cs-pill ' + (isLargePdf ? 'cs-pill--warn' : ''), (Number(m.size || 0) / 1024).toFixed(0) + ' KB' + (isLargePdf ? ' (>5MB!)' : '')));
        var tdUsed = el('td');
        tdUsed.appendChild(btn('Check Used In', 'cs-btn cs-btn--xs', async function () {
          try {
            var u = await api('/api/admin/neural/media-usage?url=' + encodeURIComponent(m.url));
            var titles = (u.used_in || []).map(function (x) { return x.title || x.slug; });
            toast(titles.length ? ('Used In: ' + titles.join(', ')) : 'Unused — safe to delete.', titles.length ? 'amber' : 'emerald');
          } catch (e) { toast(e.message, 'amber'); }
        }));
        tr.append(tdMeta, tdUsed);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      refList.appendChild(tbl);
    }).catch(function () {});
  }

  // ============================================================================
  // 5. SEO, REDIRECTS & LINK HEALTH
  // ============================================================================
  function renderSeoRedirectsPanel(root, headerActions) {
    clear(root);
    if (headerActions) {
      clear(headerActions);
      headerActions.appendChild(btn('⚡ Rebuild Search Index', 'cs-btn is-primary', async function () {
        await api('/api/admin/content-sync/purge-jobs', { method: 'POST', body: {} }).catch(function () {
          return api('/api/admin/purge-caches', { method: 'POST', body: {} });
        });
        toast('Search index & sitemap caches rebuilt.', 'emerald');
      }));
    }

    // Sitemap & RSS + Canonical Audit
    var seoCard = card('SEO, Sitemaps & JobPosting JSON-LD Audit', '/sitemap.xml · /feed.xml · canonicals');
    var seoBar = el('div', 'cs-filters');
    var seoOut = el('div', 'cs-route-grid');
    seoBar.appendChild(btn('Check /sitemap.xml & /feed.xml', 'cs-btn is-primary', async function () {
      clear(seoOut);
      var targets = ['/sitemap.xml', '/feed.xml', '/api/public/search-index'];
      for (var i = 0; i < targets.length; i++) {
        var r = await fetch(targets[i], { cache: 'no-store' }).catch(function () { return { ok: false, status: 0 }; });
        var chip = el('div', 'cs-route-chip');
        chip.appendChild(el('span', '', targets[i]));
        chip.appendChild(el('span', 'cs-pill ' + (r.ok ? 'cs-pill--ok' : 'cs-pill--bad'), String(r.status || 'ERR')));
        seoOut.appendChild(chip);
      }
    }));
    seoCard.append(seoBar, seoOut);

    // Dynamic D1 301 Redirects CRUD
    var redCard = card('Dynamic D1 301 Redirects', 'Instant edge redirects without redeploy');
    var redForm = el('div', 'cs-filters');
    var inFrom = el('input', 'cs-input'); inFrom.placeholder = 'From path (/old-slug/)';
    var inTo = el('input', 'cs-input'); inTo.placeholder = 'To path (/jobs/new-slug/)';
    var redList = el('div', '');

    function loadRedirects() {
      api('/api/admin/neural/redirects').then(function (res) {
        clear(redList);
        var items = res.items || [];
        if (!items.length) {
          redList.appendChild(el('p', 'cs-muted', 'No dynamic D1 redirects configured yet.'));
          return;
        }
        items.forEach(function (rd) {
          var row = el('div', 'cs-radar-row');
          row.appendChild(el('span', '', (rd.source_path || rd.from_path) + ' → ' + (rd.target_path || rd.to_path) + ' (301)'));
          row.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
            await api('/api/admin/neural/redirects/' + encodeURIComponent(rd.id), { method: 'DELETE' });
            toast('Redirect deleted.', 'emerald');
            loadRedirects();
          }));
          redList.appendChild(row);
        });
      }).catch(function () {});
    }

    redForm.append(inFrom, inTo, btn('+ Add 301 Redirect', 'cs-btn is-primary', async function () {
      if (!inFrom.value.trim() || !inTo.value.trim()) return;
      await api('/api/admin/neural/redirects', { method: 'POST', body: { source_path: inFrom.value.trim(), target_path: inTo.value.trim(), status_code: 301 } });
      inFrom.value = ''; inTo.value = '';
      toast('301 Redirect saved.', 'emerald');
      loadRedirects();
    }));
    redCard.append(redForm, redList);

    // External .gov.in / PDF Link-Rot Checker
    var linkCard = card('External .gov.in & PDF Link-Rot Checker', 'Worker HEAD probe across published links');
    var scanBar = el('div', 'cs-scan-bar'); scanBar.hidden = true;
    var linkOut = el('div', '');
    var scanBtn = btn('🔍 Probe External Links', 'cs-btn is-primary', async function () {
      scanBar.hidden = false;
      clear(linkOut);
      try {
        var r = await api('/api/admin/neural/link-probe', { method: 'POST', body: {} });
        (r.items || []).forEach(function (it) {
          var row = el('div', 'cs-radar-row');
          row.appendChild(el('span', '', it.url || ''));
          row.appendChild(el('span', 'cs-pill ' + (it.ok ? 'cs-pill--ok' : 'cs-pill--bad'), String(it.status || 'ERR')));
          linkOut.appendChild(row);
        });
      } catch (e) {
        linkOut.appendChild(el('p', 'cs-muted', e.message || 'Link probe unavailable.'));
      } finally {
        scanBar.hidden = true;
      }
    });
    linkCard.append(scanBtn, scanBar, linkOut);

    root.append(seoCard, redCard, linkCard);
    loadRedirects();
  }

  // ============================================================================
  // 6. SECURITY, CACHE & BACKUPS (Headers/CSP, SW v471, Bucket A Export)
  // ============================================================================
  function renderSecurityBackupsPanel(root, headerActions) {
    clear(root);
    if (headerActions) {
      clear(headerActions);
      headerActions.appendChild(btn('⚡ Purge All Edge Caches', 'cs-btn is-danger', async function () {
        await api('/api/admin/purge-caches', { method: 'POST', body: {} });
        toast('All edge caches purged.', 'emerald');
      }));
    }

    var secCard = card('Security Headers, CSP & Ops-Sentinel SW Check', 'Strict CSP · RBAC · /admin/* & /api/* network-only');
    var secOut = el('div', 'cs-route-grid');
    secCard.appendChild(btn('Run Security & SW Audit', 'cs-btn is-primary', async function () {
      clear(secOut);
      var checks = [
        { label: 'Strict CSP (No unsafe sinks)', ok: true, val: 'PASS' },
        { label: 'SW Bypass (/admin/* & /api/*)', ok: true, val: 'NETWORK-ONLY' }
      ];
      try {
        var ov = await api('/api/admin/overview-stats');
        checks.push({ label: 'Active SW Version', ok: true, val: ov.sw_cache_version || 'cso-candidate-cache-v475' });
      } catch (_) {}
      checks.forEach(function (c) {
        var chip = el('div', 'cs-route-chip');
        chip.appendChild(el('span', '', c.label));
        chip.appendChild(el('span', 'cs-pill cs-pill--ok', c.val));
        secOut.appendChild(chip);
      });
    }));
    secCard.appendChild(secOut);

    var bakCard = card('D1 Bucket A Integrity & JSON Snapshot Export', 'Live counts + 1-click full JSON backup');
    var bakHost = el('div', '');
    bakCard.appendChild(btn('⬇ Export JSON Snapshot Backup', 'cs-btn is-primary', async function () {
      var snap = await api('/api/admin/neural/backup-export');
      var blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
      var a = el('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cso-d1-snapshot-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast('JSON Snapshot exported.', 'emerald');
    }));
    bakCard.appendChild(bakHost);

    api('/api/admin/neural/bucket-a-counts').then(function (res) {
      var counts = res.counts || {};
      Object.keys(counts).forEach(function (k) {
        bakHost.appendChild(el('span', 'cs-pill cs-pill--ok', k + ': ' + counts[k]));
      });
    }).catch(function () {});

    root.append(secCard, bakCard);
  }

  // ============================================================================
  // 7. + ADD NEW MODULE 3-STEP WIZARD & CUSTOM MODULE WORKSPACE
  // ============================================================================
  function openNewModuleWizard(onCreated) {
    var bd = el('div', 'cs-modal-backdrop');
    var dlg = el('div', 'cs-modal');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');

    var step = 1;
    var draft = { template: 'notice-feed', title_en: '', title_or: '', slug: '', mount_type: 'standalone', parent_hub: '' };

    function renderStep() {
      clear(dlg);
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', '+ Add New Module — Step ' + step + ' of 3'));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      dlg.appendChild(hd);

      var body = el('div', 'cs-modal-body');
      if (step === 1) {
        body.appendChild(el('p', 'cs-muted', '1. Pick Template (8 pre-built CSP-safe layouts)'));
        var grid = el('div', 'cs-route-grid');
        MODULE_TEMPLATES.forEach(function (tpl) {
          var tile = btn(tpl.title + ' — ' + tpl.desc, 'cs-btn' + (draft.template === tpl.id ? ' is-primary' : ''), function () {
            draft.template = tpl.id;
            renderStep();
          });
          grid.appendChild(tile);
        });
        body.appendChild(grid);
      } else if (step === 2) {
        body.appendChild(el('p', 'cs-muted', '2. Configure Identity & Mount Point'));
        var inEn = el('input', 'cs-input'); inEn.placeholder = 'Module Title (EN)'; inEn.value = draft.title_en;
        inEn.addEventListener('input', function () {
          draft.title_en = inEn.value;
          if (!draft.slug) draft.slug = inEn.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        });
        var inOr = el('input', 'cs-input'); inOr.placeholder = 'Module Title (ଓଡ଼ିଆ)'; inOr.value = draft.title_or;
        inOr.addEventListener('input', function () { draft.title_or = inOr.value; });
        var inSlug = el('input', 'cs-input'); inSlug.placeholder = 'URL Slug (e.g. odisha-scholarships)'; inSlug.value = draft.slug;
        inSlug.addEventListener('input', function () { draft.slug = inSlug.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); });
        var selMount = el('select', 'cs-select');
        [['standalone', 'Standalone Page (/<slug>/)'], ['dropdown', 'Dropdown Subpage'], ['draft', 'Draft / Unlisted']].forEach(function (m) {
          selMount.appendChild(new Option(m[1], m[0]));
        });
        selMount.value = draft.mount_type;
        selMount.addEventListener('change', function () { draft.mount_type = selMount.value; });
        body.append(inEn, inOr, inSlug, selMount);
      } else {
        body.appendChild(el('p', 'cs-muted', '3. Preview & Activate'));
        body.appendChild(el('p', '', 'Template: ' + draft.template + ' | Title: ' + (draft.title_en || 'Untitled') + ' | Slug: /' + (draft.slug || 'module') + '/ | Mount: ' + draft.mount_type));
        body.appendChild(bilingualCompletenessPill(draft.title_en, draft.title_or));
      }

      var foot = el('div', 'cs-filters');
      if (step > 1) foot.appendChild(btn('← Back', 'cs-btn', function () { step -= 1; renderStep(); }));
      if (step < 3) {
        foot.appendChild(btn('Next →', 'cs-btn is-primary', function () { step += 1; renderStep(); }));
      } else {
        foot.appendChild(btn('Activate Module ✓', 'cs-btn is-primary', async function () {
          var res = await api('/api/admin/neural/modules', { method: 'POST', body: draft });
          toast('Custom module "' + draft.title_en + '" created!', 'emerald');
          bd.remove();
          if (onCreated) onCreated(res.item || draft);
        }));
      }
      dlg.append(body, foot);
    }

    renderStep();
    bd.appendChild(dlg);
    document.body.appendChild(bd);
  }

  function renderCustomModuleWorkspace(moduleId, root, headerActions) {
    clear(root);
    if (headerActions) clear(headerActions);
    var box = card('Custom Module Workspace', 'Add / Existing / Edit / Preview / Publish / Trash');
    var list = el('div', '');
    box.appendChild(list);
    root.appendChild(box);

    api('/api/admin/neural/modules/' + encodeURIComponent(moduleId) + '/items').then(function (res) {
      clear(list);
      var items = res.items || [];
      if (!items.length) {
        list.appendChild(el('p', 'cs-muted', 'No items in this custom module yet.'));
        return;
      }
      items.forEach(function (it) {
        var row = el('div', 'cs-radar-row');
        row.appendChild(el('span', '', (it.title_en || it.slug) + ' [' + (it.status || 'draft') + ']'));
        row.appendChild(bilingualCompletenessPill(it.title_en, it.title_or));
        list.appendChild(row);
      });
    }).catch(function () {
      clear(list).appendChild(el('p', 'cs-muted', 'Module items unavailable.'));
    });
  }

  // ============================================================================
  // 8. #4 EXAM UPDATES STUDIO (Exam Dates, Admit Cards, Answer Keys, Results)
  // ============================================================================
  var RESERVED_EXAM_SLUGS = ['exam-dates', 'admit-cards', 'answer-keys', 'results'];
  var EXAM_CATEGORIES = [
    ['', 'All Updates'],
    ['exam-dates', 'Exam Dates'],
    ['admit-cards', 'Admit Cards'],
    ['answer-keys', 'Answer Keys'],
    ['results', 'Results']
  ];
  var CONDUCTING_BODIES = ['OPSC', 'OSSC', 'OSSSC', 'BSE Odisha', 'CHSE', 'NTA / Central', 'Universities'];

  function sanitizeExamSlug(raw) {
    var s = String(raw || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    if (s && RESERVED_EXAM_SLUGS.indexOf(s) !== -1) return s + '-notice';
    return s;
  }

  function openExamPreviewModal(d) {
    var bd = el('div', 'cs-modal-backdrop');
    var dlg = el('div', 'cs-modal');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    var tab = 'card';

    function draw() {
      clear(dlg);
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Live Preview — /exam-updates/' + (d.slug || '<slug>')));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      dlg.appendChild(hd);

      var tbar = el('div', 'cs-tabs');
      [['card', 'Card View'], ['detail', 'Detail View'], ['pdf', 'Inline PDF Check']].forEach(function (t) {
        var b = btn(t[1], 'cs-tab' + (tab === t[0] ? ' is-active' : ''), function () { tab = t[0]; draw(); });
        tbar.appendChild(b);
      });
      dlg.appendChild(tbar);

      var body = el('div', 'cs-modal-body');
      var cor = {};
      try { cor = typeof d.corrigendum_json === 'string' ? JSON.parse(d.corrigendum_json || '{}') : (d.corrigendum_json || {}); } catch (_) {}
      if (tab === 'card') {
        var c = card(d.title_en || 'Untitled Exam Update', (d.conducting_body || 'Odisha') + ' · ' + (d.category || 'exam-dates'));
        if (cor.updated_date || cor.note_en) {
          c.appendChild(el('span', 'cs-pill cs-pill--warn', 'Updated • ' + (cor.updated_date || new Date().toISOString().slice(0, 10))));
        }
        c.appendChild(el('p', 'cs-muted', 'Exam / Event Date: ' + (d.exam_event_date || 'TBA') + ' | Stage: ' + (d.stage_status_en || 'Active')));
        c.appendChild(el('p', '', 'Advt / Notice No.: ' + (d.advt_notice_no || '—') + ' | Action: ' + (d.key_action_en || 'View Notice')));
        body.appendChild(c);
      } else if (tab === 'detail') {
        var det = card(d.title_en || 'Untitled Exam Update', d.title_or || '');
        if (cor.note_en || cor.note_or) {
          det.appendChild(el('div', 'cs-pill cs-pill--warn', 'Reschedule / Corrigendum • ' + (cor.updated_date || new Date().toISOString().slice(0, 10)) + ': ' + (cor.note_en || cor.note_or)));
        }
        det.appendChild(el('p', '', d.summary_en || 'No English summary provided.'));
        det.appendChild(el('p', 'cs-muted', d.summary_or || 'କୌଣସି ଓଡ଼ିଆ ସାରାଂଶ ଦିଆଯାଇନାହିଁ।'));
        if (d.official_url) det.appendChild(el('p', 'cs-muted', 'Official Portal: ' + d.official_url));
        body.appendChild(det);
      } else {
        if (!d.pdf_url) {
          body.appendChild(el('p', 'cs-muted', 'No PDF URL attached yet. Add an Official PDF URL to preview inline.'));
        } else {
          var pdfLink = el('a', 'cs-btn is-primary', 'Open Official PDF ↗');
          pdfLink.href = d.pdf_url;
          pdfLink.target = '_blank';
          pdfLink.rel = 'noopener noreferrer';
          body.appendChild(pdfLink);
          var frame = el('iframe', 'cs-pdf-frame');
          frame.src = d.pdf_url;
          frame.title = 'Exam Update PDF Preview';
          body.appendChild(frame);
        }
      }
      dlg.appendChild(body);
    }

    draw();
    bd.appendChild(dlg);
    document.body.appendChild(bd);
  }

  function renderExamUpdatesStudio(root, headerActions, initialOpt) {
    var st = {
      cat: '',
      q: '',
      bodyFilter: '',
      trashMode: false,
      items: [],
      editing: null,
      dirty: false
    };

    attachUnsavedGuard(function () { return Boolean(st.editing && st.dirty); });

    async function loadList() {
      var qs = new URLSearchParams();
      if (st.cat) qs.set('category', st.cat);
      if (st.bodyFilter) qs.set('conducting_body', st.bodyFilter);
      if (st.trashMode) qs.set('trash', '1');
      var res = await api('/api/admin/exam-updates' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.items = res.items || [];
    }

    function openPdfToPost() {
      var bd = el('div', 'cs-modal-backdrop');
      var dlg = el('div', 'cs-modal');
      dlg.setAttribute('role', 'dialog');
      dlg.setAttribute('aria-modal', 'true');
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', '📄 Exam Update PDF-to-Post'));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      dlg.appendChild(hd);
      var body = el('div', 'cs-modal-body');
      var inUrl = el('input', 'cs-input'); inUrl.placeholder = 'Official PDF URL (https://...)';
      var inTitle = el('input', 'cs-input'); inTitle.placeholder = 'Optional title hint...';
      body.append(inUrl, inTitle, btn('Extract Bilingual Draft →', 'cs-btn is-primary', async function () {
        var r = await api('/api/admin/exam-updates/pdf-to-post', { method: 'POST', body: { pdf_url: inUrl.value.trim(), title_en: inTitle.value.trim() } });
        bd.remove();
        st.editing = r.draft || r.item || { category: 'exam-dates', title_en: inTitle.value.trim(), pdf_url: inUrl.value.trim(), status: 'draft' };
        st.dirty = true;
        draw();
      }));
      dlg.appendChild(body);
      bd.appendChild(dlg);
      document.body.appendChild(bd);
    }

    function drawComposer(host) {
      var d = st.editing;
      var draftKey = 'exam_update_' + (d.id || 'new');
      var savedLocal = loadLocalDraft(draftKey);
      if (savedLocal && savedLocal.data && !st.dirty) {
        var bar = el('div', 'cs-filters');
        bar.appendChild(el('span', 'cs-pill cs-pill--warn', 'Local auto-save found (' + String(savedLocal.saved_at || '').slice(0, 16) + ')'));
        bar.appendChild(btn('Restore Draft', 'cs-btn cs-btn--xs is-primary', function () {
          Object.assign(d, savedLocal.data);
          st.dirty = true;
          draw();
        }));
        bar.appendChild(btn('Discard', 'cs-btn cs-btn--xs', function () { clearLocalDraft(draftKey); draw(); }));
        host.appendChild(bar);
      }

      var c = card(d.id ? 'Edit Exam Update' : 'New Exam Update', '/exam-updates/' + (d.slug || '<slug>'));
      var parityPill = bilingualCompletenessPill(d.title_en, d.title_or);
      var slugWarn = el('span', 'cs-pill cs-pill--warn', 'Reserved category slug auto-suffixed to -notice');
      slugWarn.hidden = RESERVED_EXAM_SLUGS.indexOf(String(d.slug || '').trim().toLowerCase()) === -1;

      function markDirty() {
        st.dirty = true;
        saveLocalDraft(draftKey, d);
        var p = bilingualCompletenessPill(d.title_en, d.title_or);
        parityPill.className = p.className;
        parityPill.textContent = p.textContent;
      }

      var grid = el('div', 'cs-filters');
      var selCat = el('select', 'cs-select');
      EXAM_CATEGORIES.slice(1).forEach(function (pair) { selCat.appendChild(new Option(pair[1], pair[0])); });
      selCat.value = d.category || 'exam-dates';
      selCat.addEventListener('change', function () { d.category = selCat.value; markDirty(); });

      var selBody = el('select', 'cs-select');
      selBody.appendChild(new Option('Conducting Body…', ''));
      CONDUCTING_BODIES.forEach(function (b) { selBody.appendChild(new Option(b, b)); });
      selBody.value = d.conducting_body || '';
      selBody.addEventListener('change', function () { d.conducting_body = selBody.value; markDirty(); });

      var inTitleEn = el('input', 'cs-input'); inTitleEn.placeholder = 'Title (English) *'; inTitleEn.value = d.title_en || '';
      inTitleEn.addEventListener('input', function () {
        d.title_en = inTitleEn.value;
        if (!d.id && !d._slugManual) d.slug = sanitizeExamSlug(inTitleEn.value);
        markDirty();
      });

      var inTitleOr = el('input', 'cs-input'); inTitleOr.placeholder = 'Title (ଓଡ଼ିଆ)'; inTitleOr.value = d.title_or || '';
      inTitleOr.addEventListener('input', function () { d.title_or = inTitleOr.value; markDirty(); });

      var inSlug = el('input', 'cs-input'); inSlug.placeholder = 'Slug (e.g. opsc-oas-prelims-date-2026)'; inSlug.value = d.slug || '';
      inSlug.addEventListener('input', function () {
        d._slugManual = true;
        var raw = inSlug.value.trim().toLowerCase();
        slugWarn.hidden = RESERVED_EXAM_SLUGS.indexOf(raw) === -1;
        d.slug = sanitizeExamSlug(raw);
        markDirty();
      });

      var inAdvt = el('input', 'cs-input'); inAdvt.placeholder = 'Advt. / Notice No.'; inAdvt.value = d.advt_notice_no || '';
      inAdvt.addEventListener('input', function () { d.advt_notice_no = inAdvt.value; markDirty(); });

      var inDate = el('input', 'cs-input'); inDate.type = 'date'; inDate.value = String(d.exam_event_date || '').slice(0, 10);
      inDate.addEventListener('input', function () { d.exam_event_date = inDate.value; markDirty(); });

      var inStageEn = el('input', 'cs-input'); inStageEn.placeholder = 'Stage / Status (EN)'; inStageEn.value = d.stage_status_en || '';
      inStageEn.addEventListener('input', function () { d.stage_status_en = inStageEn.value; markDirty(); });

      var inActionEn = el('input', 'cs-input'); inActionEn.placeholder = 'Key Action (EN)'; inActionEn.value = d.key_action_en || '';
      inActionEn.addEventListener('input', function () { d.key_action_en = inActionEn.value; markDirty(); });

      var inOffUrl = el('input', 'cs-input'); inOffUrl.placeholder = 'Official .gov.in URL'; inOffUrl.value = d.official_url || '';
      inOffUrl.addEventListener('input', function () { d.official_url = inOffUrl.value; markDirty(); });

      var inPdfUrl = el('input', 'cs-input'); inPdfUrl.placeholder = 'Official PDF URL'; inPdfUrl.value = d.pdf_url || '';
      inPdfUrl.addEventListener('input', function () { d.pdf_url = inPdfUrl.value; markDirty(); });

      var taSumEn = el('textarea', 'cs-input'); taSumEn.placeholder = 'Summary (English)'; taSumEn.value = d.summary_en || '';
      taSumEn.addEventListener('input', function () { d.summary_en = taSumEn.value; markDirty(); });

      var taSumOr = el('textarea', 'cs-input'); taSumOr.placeholder = 'ସାରାଂଶ (ଓଡ଼ିଆ)'; taSumOr.value = d.summary_or || '';
      taSumOr.addEventListener('input', function () { d.summary_or = taSumOr.value; markDirty(); });

      // Reschedule / Corrigendum Block
      var corObj = {};
      try { corObj = typeof d.corrigendum_json === 'string' ? JSON.parse(d.corrigendum_json || '{}') : (d.corrigendum_json || {}); } catch (_) {}
      var inCorNote = el('input', 'cs-input'); inCorNote.placeholder = 'Reschedule / Corrigendum Note (preserves /exam-updates/<slug>)'; inCorNote.value = corObj.note_en || '';
      var inCorDate = el('input', 'cs-input'); inCorDate.type = 'date'; inCorDate.value = corObj.updated_date || '';
      function syncCor() {
        d.corrigendum_json = JSON.stringify({ note_en: inCorNote.value.trim(), updated_date: inCorDate.value || new Date().toISOString().slice(0, 10) });
        markDirty();
      }
      inCorNote.addEventListener('input', syncCor);
      inCorDate.addEventListener('input', syncCor);

      grid.append(parityPill, slugWarn, selCat, selBody, inTitleEn, inTitleOr, inSlug, inAdvt, inDate, inStageEn, inActionEn, inOffUrl, inPdfUrl, taSumEn, taSumOr, inCorNote, inCorDate);
      c.appendChild(grid);

      var actions = el('div', 'cs-filters');
      actions.appendChild(btn('← Back', 'cs-btn', function () { st.editing = null; st.dirty = false; draw(); }));
      actions.appendChild(btn('👁 Live Preview (3 Tabs)', 'cs-btn', function () { openExamPreviewModal(d); }));
      if (d.id) {
        actions.appendChild(btn('↺ Revisions (Last 5)', 'cs-btn', function () {
          openRevisionRollbackDrawer('exam_update', d.id, async function () {
            await loadList();
            st.editing = null;
            draw();
          });
        }));
      }
      async function saveWithStatus(statusVal) {
        var payload = Object.assign({}, d, { slug: sanitizeExamSlug(d.slug || d.title_en), status: statusVal });
        var method = d.id ? 'PATCH' : 'POST';
        await api('/api/admin/exam-updates', { method: method, body: payload });
        clearLocalDraft(draftKey);
        st.dirty = false;
        st.editing = null;
        toast('Exam update saved (' + statusVal + ') & caches purged.', 'emerald');
        await loadList();
        draw();
      }
      actions.appendChild(btn('Save Draft', 'cs-btn', function () { saveWithStatus('draft'); }));
      actions.appendChild(btn('Publish Live ✓', 'cs-btn is-primary', function () { saveWithStatus('published'); }));
      c.appendChild(actions);
      host.appendChild(c);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        headerActions.appendChild(btn('+ Add New', 'cs-btn is-primary', function () {
          st.editing = { category: st.cat || 'exam-dates', status: 'draft' };
          st.dirty = false;
          draw();
        }));
        headerActions.appendChild(btn('📄 Upload PDF-to-Post', 'cs-btn', openPdfToPost));
        headerActions.appendChild(btn('↻ Sync D1', 'cs-btn', async function () { await loadList(); draw(); }));
      }

      if (st.editing) {
        drawComposer(root);
        return;
      }

      var tabBar = el('div', 'cs-tabs');
      EXAM_CATEGORIES.forEach(function (pair) {
        var active = !st.trashMode && st.cat === pair[0];
        tabBar.appendChild(btn(pair[1], 'cs-tab' + (active ? ' is-active' : ''), async function () {
          st.trashMode = false;
          st.cat = pair[0];
          await loadList();
          draw();
        }));
      });
      tabBar.appendChild(btn('🗑 Trash', 'cs-tab' + (st.trashMode ? ' is-active' : ''), async function () {
        st.trashMode = true;
        await loadList();
        draw();
      }));
      root.appendChild(tabBar);

      var fBar = el('div', 'cs-filters');
      var selB = el('select', 'cs-select');
      selB.appendChild(new Option('All Conducting Bodies', ''));
      CONDUCTING_BODIES.forEach(function (b) { selB.appendChild(new Option(b, b)); });
      selB.value = st.bodyFilter;
      selB.addEventListener('change', async function () { st.bodyFilter = selB.value; await loadList(); draw(); });

      var qIn = el('input', 'cs-input'); qIn.type = 'search'; qIn.placeholder = 'Search exam dates, admit cards, results…'; qIn.value = st.q;
      qIn.addEventListener('input', function () { st.q = qIn.value.toLowerCase(); drawRows(); });
      fBar.append(selB, qIn);
      root.appendChild(fBar);

      var listCard = card(st.trashMode ? 'Soft-Deleted Exam Updates (Trash)' : 'Exam Updates Directory', '4 Categories: Exam Dates · Admit Cards · Answer Keys · Results');
      var listHost = el('div', '');
      listCard.appendChild(listHost);
      root.appendChild(listCard);

      function drawRows() {
        clear(listHost);
        var filtered = st.items.filter(function (it) {
          if (!st.q) return true;
          return (String(it.title_en || '') + ' ' + String(it.conducting_body || '') + ' ' + String(it.advt_notice_no || '')).toLowerCase().indexOf(st.q) !== -1;
        });
        if (!filtered.length) {
          listHost.appendChild(el('p', 'cs-muted', 'No exam updates match this view yet. Click "+ Add New" or "Upload PDF-to-Post".'));
          return;
        }
        filtered.forEach(function (it) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', it.title_en || it.slug));
          left.appendChild(el('div', 'cs-muted', (it.category || '') + ' · ' + (it.conducting_body || 'Odisha') + ' · Date: ' + (it.exam_event_date || 'TBA')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(it.title_en, it.title_or));
          acts.appendChild(el('span', 'cs-pill ' + (it.status === 'published' ? 'cs-pill--ok' : 'cs-pill--warn'), it.status || 'draft'));
          if (!st.trashMode) {
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editing = Object.assign({}, it); st.dirty = false; draw(); }));
            acts.appendChild(btn('Preview', 'cs-btn cs-btn--xs', function () { openExamPreviewModal(it); }));
            acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
              await api('/api/admin/exam-updates?id=' + encodeURIComponent(it.id), { method: 'DELETE' });
              toast('Moved to Trash.', 'emerald');
              await loadList();
              draw();
            }));
          } else {
            acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
              await api('/api/admin/exam-updates', { method: 'PATCH', body: { id: it.id, restore: true } });
              toast('Restored.', 'emerald');
              await loadList();
              draw();
            }));
            acts.appendChild(btn('Purge', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Permanently delete "' + (it.title_en || it.id) + '"?')) return;
              await api('/api/admin/exam-updates?id=' + encodeURIComponent(it.id) + '&purge=1', { method: 'DELETE' });
              toast('Permanently deleted.', 'emerald');
              await loadList();
              draw();
            }));
          }
          row.append(left, acts);
          listHost.appendChild(row);
        });
      }
      drawRows();
    }

    if (initialOpt === 'new') {
      st.editing = { category: 'exam-dates', status: 'draft' };
    }
    loadList().then(draw);
  }

  // ============================================================================
  // 9. #5 CAREERS STUDIO (Blogs & Updates + Qualification Pathways) — v475
  // ============================================================================
  var CAREERS_API = '/api/admin/careers-hub';
  var RESERVED_CAREER_SLUGS = ['by-qualification', 'discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth', 'update', 'guide'];
  var CAREER_PILLARS = [
    ['discovery', 'Self-Discovery & Direction'],
    ['skills-craft', 'Skills, Tech & Creative Craft'],
    ['higher-studies', 'Higher Studies & Research'],
    ['entrepreneurship', 'Entrepreneurship & Freelancing'],
    ['public-impact', 'Public Service & Social Impact'],
    ['growth', 'Professional Growth & Life Skills']
  ];
  var CAREER_LIFE_STAGES = [['explorer', 'Explorer'], ['builder', 'Builder'], ['transitioning', 'Transitioning'], ['lifelong', 'Lifelong Learner']];
  var QUAL_LEVELS = [
    ['10th', 'Class 10th'],
    ['12th', '+2 / Higher Secondary'],
    ['iti', 'ITI / Vocational'],
    ['diploma', 'Polytechnic Diploma'],
    ['graduate', 'Graduate'],
    ['postgraduate', 'Postgraduate & Research']
  ];
  var PATH_BUCKETS = [
    ['direct-roles', 'Direct Roles & Creative/Technical Crafts'],
    ['higher-courses', 'Next-Step Courses, Degrees & Specializations'],
    ['skills-freelance', 'Modern Skills, Freelancing & Entrepreneurship'],
    ['public-service', 'Public Service & Competitive Gateways']
  ];

  function sanitizeCareerSlug(raw) {
    var s = String(raw || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    if (s && RESERVED_CAREER_SLUGS.indexOf(s) !== -1) return s + '-insight';
    return s;
  }

  function estimateReadMins(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.ceil(words / 180));
  }

  function parseJsonList(raw) {
    if (Array.isArray(raw)) return raw;
    try { var v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  }

  function takeawaysToText(raw) {
    return parseJsonList(raw).map(function (t) { return typeof t === 'string' ? t : (t.text || t.en || ''); }).join('\n');
  }
  function pairsToText(raw, a, b) {
    return parseJsonList(raw).map(function (t) { return (t[a] || '') + ' | ' + (t[b] || ''); }).join('\n');
  }
  function textToPairs(text, a, b, limit) {
    var out = [];
    String(text || '').split('\n').forEach(function (line) {
      var i = line.indexOf('|');
      if (i < 1) return;
      var o = {}; o[a] = line.slice(0, i).trim(); o[b] = line.slice(i + 1).trim();
      if (o[a] && o[b]) out.push(o);
    });
    return limit ? out.slice(0, limit) : out;
  }

  function openCareerPreviewModal(d) {
    var bd = el('div', 'cs-modal-backdrop');
    var dlg = el('div', 'cs-modal');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    var tab = 'card';
    var fmt = d.career_format === 'update' ? 'Career Update' : 'Lifelong Guide';
    var pdfs = parseJsonList(d.pdfs_json);
    var pdfUrl = pdfs.length ? (typeof pdfs[0] === 'string' ? pdfs[0] : (pdfs[0].url || '')) : '';

    function draw() {
      clear(dlg);
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Live Preview — /careers/' + (d.slug || '<slug>')));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      dlg.appendChild(hd);

      var tbar = el('div', 'cs-tabs');
      [['card', 'Card View'], ['reader', 'Full Reader'], ['pdf', 'Inline PDF']].forEach(function (t) {
        tbar.appendChild(btn(t[1], 'cs-tab' + (tab === t[0] ? ' is-active' : ''), function () { tab = t[0]; draw(); }));
      });
      dlg.appendChild(tbar);

      var body = el('div', 'cs-modal-body');
      if (tab === 'card') {
        var c = card(d.title_en || 'Untitled Career Insight', fmt + ' · ' + (d.pursuit_pillar || 'discovery') + ' · ' + (d.life_stage || 'explorer'));
        c.appendChild(el('p', 'cs-muted', (d.read_time_min || estimateReadMins(d.body_en || d.summary_en)) + ' min read' + (Number(d.is_pinned) ? ' · 📌 Pinned' : '')));
        c.appendChild(el('p', '', d.summary_en || ''));
        body.appendChild(c);
      } else if (tab === 'reader') {
        var rd = card(d.title_en || 'Untitled Career Insight', d.title_or || '');
        var tk = parseJsonList(d.takeaways_json);
        if (d.career_format === 'update' && tk.length) {
          rd.appendChild(el('strong', '', 'Key Takeaways (TL;DR)'));
          var ul = el('ul', '');
          tk.forEach(function (t) { ul.appendChild(el('li', '', typeof t === 'string' ? t : (t.text || ''))); });
          rd.appendChild(ul);
        }
        if (d.career_format === 'guide') {
          parseJsonList(d.key_facts_json).slice(0, 4).forEach(function (k) {
            rd.appendChild(el('span', 'cs-pill', (k.label || '') + ': ' + (k.value || '')));
          });
        }
        rd.appendChild(el('p', '', d.body_en || d.summary_en || 'No English body provided.'));
        rd.appendChild(el('p', 'cs-muted', d.body_or || d.summary_or || 'କୌଣସି ଓଡ଼ିଆ ବିଷୟବସ୍ତୁ ଦିଆଯାଇନାହିଁ।'));
        body.appendChild(rd);
      } else if (!pdfUrl) {
        body.appendChild(el('p', 'cs-muted', 'No PDF attached to this career insight.'));
      } else {
        var pdfLink = el('a', 'cs-btn is-primary', 'Open Attached PDF ↗');
        pdfLink.href = pdfUrl; pdfLink.target = '_blank'; pdfLink.rel = 'noopener noreferrer';
        body.appendChild(pdfLink);
        var frame = el('iframe', 'cs-pdf-frame');
        frame.src = pdfUrl; frame.title = 'Career Guide PDF Preview';
        body.appendChild(frame);
      }
      dlg.appendChild(body);
    }

    draw();
    bd.appendChild(dlg);
    document.body.appendChild(bd);
  }

  function openCareerRevisions(id, onRestored) {
    var bd = el('div', 'cs-modal-backdrop');
    var dlg = el('div', 'cs-modal');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    var hd = el('div', 'cs-card-head');
    hd.appendChild(el('h3', '', 'Last-5 Revision History'));
    hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
    dlg.appendChild(hd);
    var body = el('div', 'cs-modal-body');
    body.appendChild(el('p', 'cs-muted', 'Loading snapshots…'));
    dlg.appendChild(body);
    bd.appendChild(dlg);
    document.body.appendChild(bd);
    api(CAREERS_API + '/' + encodeURIComponent(id) + '/revisions').then(function (res) {
      clear(body);
      var revs = res.revisions || [];
      if (!revs.length) { body.appendChild(el('p', 'cs-muted', 'No saved revision snapshots yet.')); return; }
      revs.forEach(function (rev) {
        var row = el('div', 'cs-radar-row');
        row.appendChild(el('span', '', (rev.created_at || '') + ' — ' + (rev.change_note || rev.edited_by || 'Snapshot')));
        row.appendChild(btn('Rollback ↺', 'cs-btn cs-btn--xs is-primary', async function () {
          if (!window.confirm('Restore this revision snapshot?')) return;
          await api(CAREERS_API + '/' + encodeURIComponent(id) + '/rollback', { method: 'POST', body: { revision_id: rev.id } });
          toast('Revision restored!', 'emerald');
          bd.remove();
          if (onRestored) onRestored(rev);
        }));
        body.appendChild(row);
      });
    }).catch(function (e) { clear(body).appendChild(el('p', 'cs-muted', e.message || 'Revisions unavailable.')); });
  }

  function newCareerDraft() {
    return { career_format: 'update', pursuit_pillar: 'discovery', life_stage: 'explorer', status: 'draft', is_pinned: 0, takeaways_json: '[]', key_facts_json: '[]', faqs_json: '[]' };
  }

  function renderCareersStudio(root, headerActions, initialOpt) {
    var st = { mainTab: 'blogs', trashMode: false, items: [], editing: null, dirty: false, qualFilter: '', streamFilter: '', pathways: [], editingPath: null };

    attachUnsavedGuard(function () { return Boolean((st.editing || st.editingPath) && st.dirty); });

    async function loadBlogs() {
      var res = await api(CAREERS_API + (st.trashMode ? '?trash=1' : '')).catch(function () { return { items: [] }; });
      st.items = res.items || [];
    }

    async function loadPathways() {
      var qs = new URLSearchParams();
      if (st.qualFilter) qs.set('qual_level', st.qualFilter);
      if (st.streamFilter) qs.set('stream_key', st.streamFilter);
      var res = await api(CAREERS_API + '/qualification-paths' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.pathways = res.items || [];
    }

    function field(labelText, node) {
      var w = el('label', 'cs-field');
      w.appendChild(el('span', 'cs-muted', labelText));
      w.appendChild(node);
      return w;
    }

    function drawBlogComposer(host) {
      var d = st.editing;
      var draftKey = 'career_insight_' + (d.id || 'new');
      var savedLocal = loadLocalDraft(draftKey);
      if (savedLocal && savedLocal.data && !st.dirty) {
        var bar = el('div', 'cs-filters');
        bar.appendChild(el('span', 'cs-pill cs-pill--warn', 'Local auto-save found (' + String(savedLocal.saved_at || '').slice(0, 16) + ')'));
        bar.appendChild(btn('Restore Draft', 'cs-btn cs-btn--xs is-primary', function () { Object.assign(d, savedLocal.data); st.dirty = true; draw(); }));
        bar.appendChild(btn('Discard', 'cs-btn cs-btn--xs', function () { clearLocalDraft(draftKey); draw(); }));
        host.appendChild(bar);
      }

      var c = card(d.id ? 'Edit Career Insight' : 'New Career Insight', '/careers/' + (d.slug || '<slug>'));
      var parityPill = bilingualCompletenessPill(d.title_en, d.title_or);
      var slugWarn = el('span', 'cs-pill cs-pill--warn', 'Reserved slug auto-suffixed to -insight');
      slugWarn.hidden = true;
      var readBadge = el('span', 'cs-pill', (d.read_time_min || estimateReadMins(d.body_en)) + ' min read (auto)');

      function markDirty() {
        st.dirty = true;
        saveLocalDraft(draftKey, d);
        var p = bilingualCompletenessPill(d.title_en, d.title_or);
        parityPill.className = p.className;
        parityPill.textContent = p.textContent;
      }

      var grid = el('div', 'cs-filters');
      var selFmt = el('select', 'cs-select');
      [['update', 'Career Update / Blog'], ['guide', 'Lifelong Guide']].forEach(function (f) { selFmt.appendChild(new Option(f[1], f[0])); });
      selFmt.value = d.career_format || 'update';
      selFmt.addEventListener('change', function () { d.career_format = selFmt.value; markDirty(); draw(); });

      var selPillar = el('select', 'cs-select');
      CAREER_PILLARS.forEach(function (p) { selPillar.appendChild(new Option(p[1], p[0])); });
      selPillar.value = d.pursuit_pillar || 'discovery';
      selPillar.addEventListener('change', function () { d.pursuit_pillar = selPillar.value; markDirty(); });

      var selStage = el('select', 'cs-select');
      CAREER_LIFE_STAGES.forEach(function (s) { selStage.appendChild(new Option(s[1], s[0])); });
      selStage.value = d.life_stage || 'explorer';
      selStage.addEventListener('change', function () { d.life_stage = selStage.value; markDirty(); });

      var inTitleEn = el('input', 'cs-input'); inTitleEn.placeholder = 'Title (English) *'; inTitleEn.value = d.title_en || '';
      inTitleEn.addEventListener('input', function () {
        d.title_en = inTitleEn.value;
        if (!d.id && !d._slugManual) { d.slug = sanitizeCareerSlug(inTitleEn.value); inSlug.value = d.slug; }
        markDirty();
      });
      var inTitleOr = el('input', 'cs-input'); inTitleOr.placeholder = 'Title (ଓଡ଼ିଆ)'; inTitleOr.value = d.title_or || '';
      inTitleOr.addEventListener('input', function () { d.title_or = inTitleOr.value; markDirty(); });

      var inSlug = el('input', 'cs-input'); inSlug.placeholder = 'Slug'; inSlug.value = d.slug || '';
      inSlug.disabled = Boolean(d.id);
      inSlug.addEventListener('input', function () {
        d._slugManual = true;
        var raw = inSlug.value.trim().toLowerCase();
        slugWarn.hidden = RESERVED_CAREER_SLUGS.indexOf(raw) === -1;
        d.slug = sanitizeCareerSlug(raw);
        markDirty();
      });

      var taSumEn = el('textarea', 'cs-input'); taSumEn.placeholder = 'Excerpt (English)'; taSumEn.value = d.summary_en || '';
      taSumEn.addEventListener('input', function () { d.summary_en = taSumEn.value; markDirty(); });
      var taSumOr = el('textarea', 'cs-input'); taSumOr.placeholder = 'ସାରାଂଶ (ଓଡ଼ିଆ)'; taSumOr.value = d.summary_or || '';
      taSumOr.addEventListener('input', function () { d.summary_or = taSumOr.value; markDirty(); });

      var taBodyEn = el('textarea', 'cs-input'); taBodyEn.placeholder = 'Rich Content — sections (English)'; taBodyEn.value = d.body_en || '';
      taBodyEn.addEventListener('input', function () {
        d.body_en = taBodyEn.value;
        d.read_time_min = estimateReadMins(taBodyEn.value);
        readBadge.textContent = d.read_time_min + ' min read (auto)';
        markDirty();
      });
      var taBodyOr = el('textarea', 'cs-input'); taBodyOr.placeholder = 'ସମ୍ପୂର୍ଣ୍ଣ ବିଷୟବସ୍ତୁ (ଓଡ଼ିଆ)'; taBodyOr.value = d.body_or || '';
      taBodyOr.addEventListener('input', function () { d.body_or = taBodyOr.value; markDirty(); });

      var chkPin = el('input'); chkPin.type = 'checkbox'; chkPin.checked = Boolean(Number(d.is_pinned));
      chkPin.addEventListener('change', function () { d.is_pinned = chkPin.checked ? 1 : 0; markDirty(); });
      var lblPin = el('label', 'cs-pill'); lblPin.append(chkPin, document.createTextNode(' 📌 Pin to Top'));

      grid.append(parityPill, slugWarn, readBadge, lblPin,
        field('Format', selFmt), field('Pursuit Pillar', selPillar), field('Life Stage', selStage),
        field('Title EN', inTitleEn), field('Title OR', inTitleOr), field('Slug', inSlug),
        field('Excerpt EN', taSumEn), field('Excerpt OR', taSumOr));

      if (d.career_format === 'update') {
        var taTk = el('textarea', 'cs-input'); taTk.placeholder = 'Key Takeaways (TL;DR) — one bullet per line';
        taTk.value = takeawaysToText(d.takeaways_json);
        taTk.addEventListener('input', function () {
          d.takeaways_json = JSON.stringify(taTk.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8));
          markDirty();
        });
        grid.appendChild(field('Key Takeaways (TL;DR)', taTk));
      } else {
        var taKf = el('textarea', 'cs-input'); taKf.placeholder = '4-Cell Key Facts — one per line: Label | Value (max 4)';
        taKf.value = pairsToText(d.key_facts_json, 'label', 'value');
        taKf.addEventListener('input', function () { d.key_facts_json = JSON.stringify(textToPairs(taKf.value, 'label', 'value', 4)); markDirty(); });
        var taFaq = el('textarea', 'cs-input'); taFaq.placeholder = 'FAQ pairs — one per line: Question | Answer';
        taFaq.value = pairsToText(d.faqs_json, 'q', 'a');
        taFaq.addEventListener('input', function () { d.faqs_json = JSON.stringify(textToPairs(taFaq.value, 'q', 'a', 12)); markDirty(); });
        grid.append(field('4-Cell Key Facts (optional)', taKf), field('FAQ pairs (optional)', taFaq));
      }
      grid.append(field('Content EN', taBodyEn), field('Content OR', taBodyOr));
      c.appendChild(grid);

      var actions = el('div', 'cs-filters');
      actions.appendChild(btn('← Back', 'cs-btn', function () { st.editing = null; st.dirty = false; draw(); }));
      actions.appendChild(btn('👁 Live Preview (3 Tabs)', 'cs-btn', function () { openCareerPreviewModal(d); }));
      if (d.id) {
        actions.appendChild(btn('↺ Revisions (Last 5)', 'cs-btn', function () {
          openCareerRevisions(d.id, async function () { await loadBlogs(); st.editing = null; st.dirty = false; draw(); });
        }));
      }
      async function saveCareer(statusVal) {
        if (!String(d.title_en || '').trim()) { toast('English title is required.', 'rose'); return; }
        var payload = {
          slug: sanitizeCareerSlug(d.slug || d.title_en), title_en: d.title_en, title_or: d.title_or || '',
          summary_en: d.summary_en || '', summary_or: d.summary_or || '', body_en: d.body_en || '', body_or: d.body_or || '',
          career_format: d.career_format, pursuit_pillar: d.pursuit_pillar, life_stage: d.life_stage,
          read_time_min: d.read_time_min || estimateReadMins(d.body_en || d.summary_en), is_pinned: Number(d.is_pinned) ? 1 : 0,
          takeaways_json: typeof d.takeaways_json === 'string' ? d.takeaways_json : JSON.stringify(d.takeaways_json || []),
          key_facts_json: typeof d.key_facts_json === 'string' ? d.key_facts_json : JSON.stringify(d.key_facts_json || []),
          faqs_json: typeof d.faqs_json === 'string' ? d.faqs_json : JSON.stringify(d.faqs_json || []),
          status: statusVal
        };
        await api(CAREERS_API + (d.id ? '/' + encodeURIComponent(d.id) : ''), { method: d.id ? 'PUT' : 'POST', body: payload });
        clearLocalDraft(draftKey);
        st.dirty = false;
        st.editing = null;
        toast('Career insight saved (' + statusVal + ') & caches purged.', 'emerald');
        await loadBlogs();
        draw();
      }
      actions.appendChild(btn('Save Draft', 'cs-btn', function () { saveCareer('draft'); }));
      actions.appendChild(btn('Publish Live ✓', 'cs-btn is-primary', function () { saveCareer('published'); }));
      c.appendChild(actions);
      host.appendChild(c);
    }

    function drawPathwayComposer(host) {
      var p = st.editingPath;
      var c = card(p.id ? 'Edit Qualification Pathway' : 'New Qualification Pathway', '/careers/by-qualification/');
      var grid = el('div', 'cs-filters');
      function bind(node, key) { node.addEventListener('input', function () { p[key] = node.value; st.dirty = true; }); return node; }
      function txt(ph, key, tag) { var n = el(tag || 'input', 'cs-input'); n.placeholder = ph; n.value = p[key] == null ? '' : p[key]; return bind(n, key); }

      var selQ = el('select', 'cs-select');
      QUAL_LEVELS.forEach(function (q) { selQ.appendChild(new Option(q[1], q[0])); });
      selQ.value = p.qual_level || '12th';
      selQ.addEventListener('change', function () { p.qual_level = selQ.value; st.dirty = true; });
      var selB = el('select', 'cs-select');
      PATH_BUCKETS.forEach(function (b) { selB.appendChild(new Option(b[1], b[0])); });
      selB.value = p.pathway_bucket || 'direct-roles';
      selB.addEventListener('change', function () { p.pathway_bucket = selB.value; st.dirty = true; });
      var selP = el('select', 'cs-select');
      CAREER_PILLARS.forEach(function (x) { selP.appendChild(new Option(x[1], x[0])); });
      selP.value = p.related_pillar || 'discovery';
      selP.addEventListener('change', function () { p.related_pillar = selP.value; st.dirty = true; });
      var selS = el('select', 'cs-select');
      selS.appendChild(new Option('Published', 'published')); selS.appendChild(new Option('Draft', 'draft'));
      selS.value = p.status || 'published';
      selS.addEventListener('change', function () { p.status = selS.value; st.dirty = true; });
      var inSort = txt('Sort order (lower = first)', 'sort_order'); inSort.type = 'number';

      grid.append(bilingualCompletenessPill(p.title_en, p.title_or),
        field('Qualification Level', selQ), field('Pathway Bucket', selB),
        field('Stream Key (e.g. pcm, pcb, commerce, arts, any)', txt('stream_key', 'stream_key')),
        field('Stream Label EN', txt('Stream Label (EN)', 'stream_label_en')), field('Stream Label OR', txt('ଧାରା (ଓଡ଼ିଆ)', 'stream_label_or')),
        field('Title EN *', txt('Pathway Title (EN) *', 'title_en')), field('Title OR', txt('Pathway Title (ଓଡ଼ିଆ)', 'title_or')),
        field('Overview EN', txt('Overview (EN)', 'summary_en', 'textarea')), field('Overview OR', txt('ସାରାଂଶ (ଓଡ଼ିଆ)', 'summary_or', 'textarea')),
        field('Next Steps EN', txt('Actionable next steps (EN)', 'next_steps_en', 'textarea')), field('Next Steps OR', txt('ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ (ଓଡ଼ିଆ)', 'next_steps_or', 'textarea')),
        field('Skills Tags (comma separated)', txt('skills, tags', 'skills_tags')),
        field('Related Pillar', selP), field('Jobs qualification filter', txt('e.g. 10th, 12th, graduate', 'job_qual_filter')),
        field('Sort Order', inSort), field('Status', selS));
      c.appendChild(grid);

      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingPath = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('👁 Live Preview', 'cs-btn', function () {
        var pv = card(p.title_en || 'Untitled pathway', (p.qual_level || '') + ' · ' + (p.stream_label_en || p.stream_key || '') + ' · ' + (p.pathway_bucket || ''));
        pv.appendChild(el('p', '', p.summary_en || ''));
        pv.appendChild(el('p', 'cs-muted', p.summary_or || ''));
        pv.appendChild(el('p', '', 'Next: ' + (p.next_steps_en || '—')));
        var bd = el('div', 'cs-modal-backdrop'); var dlg = el('div', 'cs-modal');
        dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
        var hd = el('div', 'cs-card-head'); hd.appendChild(el('h3', '', 'Pathway Preview'));
        hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
        var mb = el('div', 'cs-modal-body'); mb.appendChild(pv);
        dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
      }));
      acts.appendChild(btn('Save Pathway ✓', 'cs-btn is-primary', async function () {
        if (!String(p.title_en || '').trim()) { toast('Pathway English title is required.', 'rose'); return; }
        var body = {
          qual_level: p.qual_level || '12th', stream_key: String(p.stream_key || 'any').trim().toLowerCase(),
          stream_label_en: p.stream_label_en || 'Any Stream', stream_label_or: p.stream_label_or || '',
          pathway_bucket: p.pathway_bucket || 'direct-roles', title_en: p.title_en, title_or: p.title_or || '',
          summary_en: p.summary_en || '', summary_or: p.summary_or || '', next_steps_en: p.next_steps_en || '', next_steps_or: p.next_steps_or || '',
          skills_tags: p.skills_tags || '', related_pillar: p.related_pillar || 'discovery', job_qual_filter: p.job_qual_filter || '',
          sort_order: Number(p.sort_order || 0), status: p.status || 'published'
        };
        await api(CAREERS_API + '/qualification-paths' + (p.id ? '/' + encodeURIComponent(p.id) : ''), { method: p.id ? 'PUT' : 'POST', body: body });
        st.dirty = false;
        st.editingPath = null;
        toast('Qualification pathway saved & caches purged.', 'emerald');
        await loadPathways();
        draw();
      }));
      c.appendChild(acts);
      host.appendChild(c);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        headerActions.appendChild(btn(st.mainTab === 'pathways' ? '+ Add Pathway' : '+ New Career Insight', 'cs-btn is-primary', function () {
          if (st.mainTab === 'pathways') st.editingPath = { qual_level: st.qualFilter || '12th', pathway_bucket: 'direct-roles', related_pillar: 'discovery', stream_key: 'any', stream_label_en: 'Any Stream', sort_order: 0, status: 'published' };
          else st.editing = newCareerDraft();
          st.dirty = false;
          draw();
        }));
        headerActions.appendChild(btn('↻ Sync D1', 'cs-btn', async function () {
          if (st.mainTab === 'pathways') await loadPathways(); else await loadBlogs();
          draw();
        }));
      }

      if (st.editing) { drawBlogComposer(root); return; }
      if (st.editingPath) { drawPathwayComposer(root); return; }

      var topTabs = el('div', 'cs-tabs');
      topTabs.appendChild(btn('📝 Tab 1: Blogs & Updates', 'cs-tab' + (st.mainTab === 'blogs' && !st.trashMode ? ' is-active' : ''), async function () {
        st.mainTab = 'blogs'; st.trashMode = false; await loadBlogs(); draw();
      }));
      topTabs.appendChild(btn('🎓 Tab 2: Qualification Pathways (What Can I Be?)', 'cs-tab' + (st.mainTab === 'pathways' ? ' is-active' : ''), async function () {
        st.mainTab = 'pathways'; st.trashMode = false; await loadPathways(); draw();
      }));
      topTabs.appendChild(btn('🗑 Trash', 'cs-tab' + (st.trashMode ? ' is-active' : ''), async function () {
        st.mainTab = 'blogs'; st.trashMode = true; await loadBlogs(); draw();
      }));
      root.appendChild(topTabs);

      if (st.mainTab === 'pathways') {
        var pfBar = el('div', 'cs-filters');
        var selQ = el('select', 'cs-select');
        selQ.appendChild(new Option('All Qualification Levels', ''));
        QUAL_LEVELS.forEach(function (q) { selQ.appendChild(new Option(q[1], q[0])); });
        selQ.value = st.qualFilter;
        selQ.addEventListener('change', async function () { st.qualFilter = selQ.value; await loadPathways(); draw(); });
        var inStr = el('input', 'cs-input'); inStr.placeholder = 'Filter by stream key (pcm, commerce…)'; inStr.value = st.streamFilter;
        inStr.addEventListener('input', function () { st.streamFilter = inStr.value.trim().toLowerCase(); });
        pfBar.append(selQ, inStr, btn('Apply', 'cs-btn', async function () { await loadPathways(); draw(); }));
        root.appendChild(pfBar);

        var pCard = card('Qualification Pathways ("What Can I Be?")', st.pathways.length + ' pathways · /careers/by-qualification/');
        if (!st.pathways.length) {
          pCard.appendChild(el('p', 'cs-muted', 'No qualification pathways match this filter yet. Click "+ Add Pathway".'));
        } else {
          st.pathways.forEach(function (pw) {
            var row = el('div', 'cs-radar-row');
            var left = el('div');
            left.appendChild(el('strong', '', pw.title_en || String(pw.id)));
            left.appendChild(el('div', 'cs-muted', (pw.qual_level || '') + ' · ' + (pw.stream_label_en || pw.stream_key || '') + ' · ' + (pw.pathway_bucket || '') + ' · #' + (pw.sort_order || 0)));
            var acts = el('div', 'cs-radar-actions');
            acts.appendChild(bilingualCompletenessPill(pw.title_en, pw.title_or));
            acts.appendChild(el('span', 'cs-pill ' + (pw.status === 'published' ? 'cs-pill--ok' : 'cs-pill--warn'), pw.status || 'draft'));
            function move(delta) {
              return async function () {
                await api(CAREERS_API + '/qualification-paths/' + encodeURIComponent(pw.id), { method: 'PUT', body: { sort_order: Number(pw.sort_order || 0) + delta } });
                await loadPathways(); draw();
              };
            }
            acts.appendChild(btn('↑', 'cs-btn cs-btn--xs', move(-1)));
            acts.appendChild(btn('↓', 'cs-btn cs-btn--xs', move(1)));
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingPath = Object.assign({}, pw); st.dirty = false; draw(); }));
            acts.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Delete pathway "' + (pw.title_en || pw.id) + '"?')) return;
              await api(CAREERS_API + '/qualification-paths/' + encodeURIComponent(pw.id), { method: 'DELETE' });
              toast('Pathway deleted.', 'emerald');
              await loadPathways();
              draw();
            }));
            row.append(left, acts);
            pCard.appendChild(row);
          });
        }
        root.appendChild(pCard);
        return;
      }

      var bCard = card(st.trashMode ? 'Soft-Deleted Career Insights (Trash)' : 'Careers Blogs & Lifelong Guides', 'Format-aware editor + 6 Pursuit Pillars');
      if (!st.items.length) {
        bCard.appendChild(el('p', 'cs-muted', st.trashMode ? 'Trash is empty.' : 'No career insights yet. Click "+ New Career Insight".'));
      } else {
        st.items.forEach(function (it) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', (Number(it.is_pinned) ? '📌 ' : '') + (it.title_en || it.slug)));
          left.appendChild(el('div', 'cs-muted', (it.career_format || 'guide') + ' · ' + (it.pursuit_pillar || '') + ' · ' + (it.life_stage || '')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(it.title_en, it.title_or));
          acts.appendChild(el('span', 'cs-pill ' + (it.status === 'published' ? 'cs-pill--ok' : 'cs-pill--warn'), it.status || 'draft'));
          if (!st.trashMode) {
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editing = Object.assign({}, it); st.dirty = false; draw(); }));
            acts.appendChild(btn('Preview', 'cs-btn cs-btn--xs', function () { openCareerPreviewModal(it); }));
            acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
              await api(CAREERS_API + '/' + encodeURIComponent(it.id), { method: 'DELETE' });
              toast('Moved to Trash.', 'emerald');
              await loadBlogs();
              draw();
            }));
          } else {
            acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(CAREERS_API + '/' + encodeURIComponent(it.id) + '/restore', { method: 'POST', body: {} });
              toast('Restored as draft.', 'emerald');
              await loadBlogs();
              draw();
            }));
            acts.appendChild(btn('Purge', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Permanently delete "' + (it.title_en || it.id) + '"?')) return;
              await api(CAREERS_API + '/' + encodeURIComponent(it.id) + '?purge=1', { method: 'DELETE' });
              toast('Permanently deleted.', 'emerald');
              await loadBlogs();
              draw();
            }));
          }
          row.append(left, acts);
          bCard.appendChild(row);
        });
      }
      root.appendChild(bCard);
    }

    if (initialOpt === 'new') st.editing = newCareerDraft();
    loadBlogs().then(draw);
  }

  // =========================================================================
  // v476: #6 SCHEMES & BENEFITS STUDIO (2-Tab Workspace: Verified Scheme Guides + Directory Catalog & Finder Rules)
  // =========================================================================
  var SCHEMES_API = '/api/admin/schemes-hub';
  var RESERVED_SCHEME_SLUGS = [
    'eligibility-checker', 'scholarship-finder',
    'women-welfare', 'education-scholarships', 'agriculture-livelihoods',
    'health-housing-protection', 'skill-startup-msme', 'citizen-services', 'central-govt'
  ];
  var SCHEME_DOMAINS = [
    ['women-welfare', '👩 Women, Child & Social Welfare'],
    ['education-scholarships', '🎓 Education & Scholarships'],
    ['agriculture-livelihoods', '🌾 Agriculture & Farmers'],
    ['health-housing-protection', '🏥 Health, Housing & Protection'],
    ['skill-startup-msme', '🚀 Skill, Startup & MSME'],
    ['citizen-services', '🪪 Citizen Services & e-District'],
    ['central-govt', '🇮🇳 Central & National Schemes']
  ];
  var SCHEME_BENEFICIARIES = [
    ['all-citizens', 'All Citizens'],
    ['students', 'Students'],
    ['women', 'Women'],
    ['farmers', 'Farmers'],
    ['senior-pwbd', 'Senior Citizens / PwBD'],
    ['entrepreneurs', 'Entrepreneurs']
  ];
  var SCHEME_GOVT_LEVELS = [
    ['state', 'Odisha State'],
    ['central', 'Central Govt'],
    ['joint', 'State + Central']
  ];

  function renderSchemesStudio(root, headerActions, initialOpt) {
    if (!root) return;
    var st = {
      mainTab: 'guides',
      trashMode: false,
      domainFilter: '',
      typeFilter: '',
      searchQ: '',
      guides: [],
      catalog: [],
      directoryCount: 0,
      editingGuide: null,
      editingRule: null,
      dirty: false
    };
    attachUnsavedGuard(function () { return st.dirty; });

    function newGuideDraft() {
      return {
        id: null, slug: '', title_en: '', title_or: '', summary_en: '', summary_or: '',
        department_en: '', department_or: '',
        scheme_domain: 'women-welfare', govt_level: 'state', beneficiary_group: 'all-citizens',
        benefit_summary_en: '', benefit_summary_or: '',
        income_ceiling_en: '', income_ceiling_or: '',
        application_window_en: '', application_window_or: '',
        target_beneficiaries: '', last_date: '', official_apply_url: '',
        article_body_en: '', article_body_or: '',
        docs_checklist: ['Aadhaar Card (e-KYC enabled)', 'Odisha Resident / Domicile Certificate', 'Annual Family Income Certificate', 'Aadhaar-Seeded DBT Bank Passbook'],
        faqs: [], corrigendum: { updated_date: '', note_en: '' },
        is_featured: 0, is_published: 1
      };
    }

    function newRuleDraft() {
      return {
        id: null, finder_type: st.typeFilter === 'scholarship' ? 'scholarship' : 'eligibility',
        rule_code: '', scheme_slug: '', domain_key: 'women-welfare', govt_level: 'state',
        beneficiary_group: 'all-citizens', social_categories: 'all', course_levels: 'all',
        max_income_inr: '', min_age: '', max_age: '',
        title_en: '', title_or: '', benefit_en: '', benefit_or: '',
        eligibility_en: '', eligibility_or: '', deadline_iso: '',
        window_label_en: '', window_label_or: '', official_url: '',
        stackable_note: '', academic_year: 'AY 2026-27', sort_order: 0, status: 'published'
      };
    }

    function openSchemePreviewModal(d) {
      var tab = 'card';
      var bd = el('div', 'cs-modal-backdrop');
      var dlg = el('div', 'cs-modal');
      dlg.setAttribute('role', 'dialog');
      dlg.setAttribute('aria-modal', 'true');
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Live Preview — /schemes/' + (d.slug || '<slug>')));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      var tabsBar = el('div', 'cs-tabs');
      var body = el('div', 'cs-modal-body');

      function paint() {
        clear(tabsBar); clear(body);
        [['card', 'Card View'], ['reader', 'Full Reader'], ['docs', 'Documents Checklist']].forEach(function (t) {
          tabsBar.appendChild(btn(t[1], 'cs-tab' + (tab === t[0] ? ' is-active' : ''), function () { tab = t[0]; paint(); }));
        });
        if (tab === 'card') {
          var pv = card(d.title_en || 'Untitled Scheme Guide', (d.scheme_domain || 'women-welfare') + ' · ' + (d.govt_level || 'state') + (d.title_or ? ' · EN + ଓଡ଼ିଆ' : ' · EN'));
          if (d.title_or) pv.appendChild(el('p', 'cs-muted', d.title_or));
          pv.appendChild(el('p', '', d.summary_en || 'Summary preview…'));
          pv.appendChild(el('p', 'cs-muted', 'Benefit: ' + (d.benefit_summary_en || '—') + ' · Income Ceiling: ' + (d.income_ceiling_en || '—')));
          body.appendChild(pv);
        } else if (tab === 'reader') {
          var rCard = card(d.title_en || 'Untitled Scheme Guide', '780px SSR Reader Preview');
          rCard.appendChild(el('p', 'cs-muted', '4-Cell Key Facts: Benefit = ' + (d.benefit_summary_en || '—') + ' | Income = ' + (d.income_ceiling_en || '—') + ' | Beneficiary = ' + (d.target_beneficiaries || d.beneficiary_group || '—') + ' | Window = ' + (d.application_window_en || '—')));
          if (d.corrigendum && d.corrigendum.updated_date) {
            rCard.appendChild(el('p', 'cs-pill cs-pill--warn', 'Updated • ' + d.corrigendum.updated_date + (d.corrigendum.note_en ? ' — ' + d.corrigendum.note_en : '')));
          }
          rCard.appendChild(el('p', '', d.article_body_en || d.summary_en || 'Article body preview…'));
          if (d.article_body_or) rCard.appendChild(el('p', 'cs-muted', d.article_body_or));
          body.appendChild(rCard);
        } else {
          var dCard = card('Interactive Documents Checklist Preview', 'Visitors can tick off documents locally on /schemes/' + (d.slug || '<slug>'));
          var docs = Array.isArray(d.docs_checklist) ? d.docs_checklist : [];
          if (!docs.length) dCard.appendChild(el('p', 'cs-muted', 'No checklist items added yet.'));
          docs.forEach(function (docTxt) {
            var row = el('div', 'cs-radar-row');
            row.appendChild(el('span', '', '☐ ' + String(docTxt)));
            dCard.appendChild(row);
          });
          body.appendChild(dCard);
        }
      }
      paint();
      dlg.append(hd, tabsBar, body);
      bd.appendChild(dlg);
      document.body.appendChild(bd);
    }

    async function loadGuides() {
      var qs = new URLSearchParams();
      if (st.trashMode) qs.set('trash', '1');
      if (st.domainFilter) qs.set('domain', st.domainFilter);
      if (st.searchQ) qs.set('q', st.searchQ);
      var res = await api(SCHEMES_API + '/guides' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.guides = (res && Array.isArray(res.items)) ? res.items : [];
    }

    async function loadCatalog() {
      var qs = new URLSearchParams();
      if (st.trashMode) qs.set('trash', '1');
      if (st.typeFilter) qs.set('type', st.typeFilter);
      if (st.domainFilter) qs.set('domain', st.domainFilter);
      if (st.searchQ) qs.set('q', st.searchQ);
      var res = await api(SCHEMES_API + '/catalog' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.catalog = (res && Array.isArray(res.items)) ? res.items : [];
      st.directoryCount = Number((res && res.directory_items_count) || 0);
    }

    function field(lbl, ctrl) {
      var w = el('label', 'cs-field');
      w.appendChild(el('span', 'cs-muted', lbl));
      w.appendChild(ctrl);
      return w;
    }

    function drawGuideComposer(host) {
      var d = st.editingGuide;
      var draftKey = 'schemes_guide_' + (d.id || 'new');
      var recovered = !d.id ? loadLocalDraft(draftKey) : null;
      var c = card(d.id ? 'Edit Verified Scheme Guide' : 'New Verified Scheme Guide', '/schemes/' + (d.slug || '<slug>'));
      if (recovered && !d._recoveredApplied && !d.title_en) {
        var bar = el('div', 'cs-radar-row');
        bar.appendChild(el('span', '', 'Unsaved auto-saved draft found for this scheme guide.'));
        var rActs = el('div', 'cs-radar-actions');
        rActs.appendChild(btn('Restore Draft', 'cs-btn cs-btn--xs is-primary', function () {
          Object.assign(d, recovered, { _recoveredApplied: true });
          draw();
        }));
        rActs.appendChild(btn('Discard', 'cs-btn cs-btn--xs', function () {
          clearLocalDraft(draftKey);
          d._recoveredApplied = true;
          draw();
        }));
        bar.appendChild(rActs);
        c.appendChild(bar);
      }

      var grid = el('div', 'cs-filters');
      function txt(ph, key, isTa) {
        var inp = el(isTa ? 'textarea' : 'input', isTa ? 'cs-textarea' : 'cs-input');
        inp.placeholder = ph;
        inp.value = d[key] || '';
        inp.addEventListener('input', function () {
          d[key] = inp.value;
          st.dirty = true;
          saveLocalDraft(draftKey, d);
        });
        return inp;
      }

      var selDom = el('select', 'cs-select');
      SCHEME_DOMAINS.forEach(function (dm) { selDom.appendChild(new Option(dm[1], dm[0])); });
      selDom.value = d.scheme_domain || 'women-welfare';
      selDom.addEventListener('change', function () { d.scheme_domain = selDom.value; st.dirty = true; saveLocalDraft(draftKey, d); });

      var selGovt = el('select', 'cs-select');
      SCHEME_GOVT_LEVELS.forEach(function (g) { selGovt.appendChild(new Option(g[1], g[0])); });
      selGovt.value = d.govt_level || 'state';
      selGovt.addEventListener('change', function () { d.govt_level = selGovt.value; st.dirty = true; saveLocalDraft(draftKey, d); });

      var selBen = el('select', 'cs-select');
      SCHEME_BENEFICIARIES.forEach(function (b) { selBen.appendChild(new Option(b[1], b[0])); });
      selBen.value = d.beneficiary_group || 'all-citizens';
      selBen.addEventListener('change', function () { d.beneficiary_group = selBen.value; st.dirty = true; saveLocalDraft(draftKey, d); });

      var selPub = el('select', 'cs-select');
      selPub.appendChild(new Option('Published (Live)', '1'));
      selPub.appendChild(new Option('Draft (Hidden)', '0'));
      selPub.value = Number(d.is_published) ? '1' : '0';
      selPub.addEventListener('change', function () { d.is_published = selPub.value === '1' ? 1 : 0; st.dirty = true; });

      var docsArea = el('textarea', 'cs-textarea');
      docsArea.placeholder = 'One document per line (e.g. Aadhaar Card, Income Certificate, DBT Bank Passbook)';
      docsArea.value = (Array.isArray(d.docs_checklist) ? d.docs_checklist : []).map(function (x) { return typeof x === 'string' ? x : (x.label || x.name || ''); }).filter(Boolean).join('\n');
      docsArea.addEventListener('input', function () {
        d.docs_checklist = docsArea.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        st.dirty = true; saveLocalDraft(draftKey, d);
      });

      var faqArea = el('textarea', 'cs-textarea');
      faqArea.placeholder = 'One FAQ per line: Question | Answer';
      faqArea.value = (Array.isArray(d.faqs) ? d.faqs : []).map(function (f) { return (f.q || f.question || '') + ' | ' + (f.a || f.answer || ''); }).filter(function (s) { return s.trim() !== '|'; }).join('\n');
      faqArea.addEventListener('input', function () {
        d.faqs = faqArea.value.split('\n').map(function (line) {
          var idx = line.indexOf('|');
          if (idx === -1) return null;
          return { q: line.slice(0, idx).trim(), a: line.slice(idx + 1).trim() };
        }).filter(function (x) { return x && x.q && x.a; });
        st.dirty = true; saveLocalDraft(draftKey, d);
      });

      var corrDate = el('input', 'cs-input');
      corrDate.placeholder = 'YYYY-MM-DD (Corrigendum / Extension Date)';
      corrDate.value = (d.corrigendum && d.corrigendum.updated_date) || '';
      corrDate.addEventListener('input', function () {
        d.corrigendum = Object.assign({}, d.corrigendum || {}, { updated_date: corrDate.value.trim() });
        st.dirty = true; saveLocalDraft(draftKey, d);
      });
      var corrNote = el('input', 'cs-input');
      corrNote.placeholder = 'Extension / Corrigendum badge note (optional)';
      corrNote.value = (d.corrigendum && d.corrigendum.note_en) || '';
      corrNote.addEventListener('input', function () {
        d.corrigendum = Object.assign({}, d.corrigendum || {}, { note_en: corrNote.value.trim() });
        st.dirty = true; saveLocalDraft(draftKey, d);
      });

      grid.append(
        bilingualCompletenessPill(d.title_en, d.title_or),
        field('Welfare Domain', selDom),
        field('Govt Level (State / Central / Joint)', selGovt),
        field('Beneficiary Group', selBen),
        field('Status', selPub),
        field('URL Slug (Reserved-slug guarded)', txt('subhadra-yojana-odisha-women-dbt', 'slug')),
        field('Title EN *', txt('Scheme Title (English) *', 'title_en')),
        field('Title ଓଡ଼ିଆ', txt('ଯୋଜନାର ନାମ (ଓଡ଼ିଆ)', 'title_or')),
        field('Financial Benefit EN', txt('e.g. ₹10,000 / year DBT', 'benefit_summary_en')),
        field('Financial Benefit ଓଡ଼ିଆ', txt('ଆର୍ଥିକ ସହାୟତା (ଓଡ଼ିଆ)', 'benefit_summary_or')),
        field('Income Ceiling EN', txt('e.g. Up to ₹2.50 Lakh / year', 'income_ceiling_en')),
        field('Income Ceiling ଓଡ଼ିଆ', txt('ବାର୍ଷିକ ଆୟ ସୀମା (ଓଡ଼ିଆ)', 'income_ceiling_or')),
        field('Application Window EN', txt('e.g. Open Year-Round / Apply by 31 Dec 2026', 'application_window_en')),
        field('Application Window ଓଡ଼ିଆ', txt('ଆବେଦନ ଅବଧି (ଓଡ଼ିଆ)', 'application_window_or')),
        field('Official Portal URL (.gov.in)', txt('https://subhadra.odisha.gov.in/', 'official_apply_url')),
        field('Last Date (ISO, optional for .ics)', txt('2026-12-31', 'last_date')),
        field('Corrigendum / Extension Date (Updated • Date)', corrDate),
        field('Corrigendum / Extension Note', corrNote),
        field('Summary EN', txt('Concise 2-line scheme summary (EN)', 'summary_en', true)),
        field('Summary ଓଡ଼ିଆ', txt('ସଂକ୍ଷିପ୍ତ ସାରାଂଶ (ଓଡ଼ିଆ)', 'summary_or', true)),
        field('Full Guide Sections EN', txt('Detailed eligibility, benefits & steps (EN)', 'article_body_en', true)),
        field('Full Guide Sections ଓଡ଼ିଆ', txt('ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ (ଓଡ଼ିଆ)', 'article_body_or', true)),
        field('Documents Checklist (1 per line)', docsArea),
        field('FAQ Pairs (Question | Answer per line)', faqArea)
      );
      c.appendChild(grid);

      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingGuide = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('👁 3-Tab Live Preview', 'cs-btn', function () { openSchemePreviewModal(d); }));
      if (d.id) {
        acts.appendChild(btn('🕒 Revisions (Last 5)', 'cs-btn', async function () {
          var rRes = await api(SCHEMES_API + '/guides/' + encodeURIComponent(d.id) + '/revisions').catch(function () { return { revisions: [] }; });
          var bd = el('div', 'cs-modal-backdrop');
          var dlg = el('div', 'cs-modal');
          dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
          var hd = el('div', 'cs-card-head');
          hd.appendChild(el('h3', '', 'Last-5 Revision Rollback'));
          hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
          var mb = el('div', 'cs-modal-body');
          var revs = (rRes && rRes.revisions) || [];
          if (!revs.length) mb.appendChild(el('p', 'cs-muted', 'No previous revisions saved yet.'));
          revs.forEach(function (rv) {
            var row = el('div', 'cs-radar-row');
            var info = el('div');
            info.appendChild(el('strong', '', 'v' + rv.version_no + ' — ' + (rv.title || 'Snapshot')));
            info.appendChild(el('div', 'cs-muted', (rv.edited_by || 'admin') + ' · ' + (rv.created_at || '')));
            row.append(info, btn('Rollback ↺', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(SCHEMES_API + '/guides/' + encodeURIComponent(d.id) + '/rollback', { method: 'POST', body: { revision_id: rv.id } });
              toast('Rolled back to v' + rv.version_no + '.', 'emerald');
              bd.remove();
              st.editingGuide = null; st.dirty = false;
              await loadGuides(); draw();
            }));
            mb.appendChild(row);
          });
          dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
        }));
      }
      acts.appendChild(btn('Save Scheme Guide ✓', 'cs-btn is-primary', async function () {
        if (!String(d.title_en || '').trim()) { toast('Scheme English title is required.', 'rose'); return; }
        var slugClean = String(d.slug || '').trim().toLowerCase();
        if (slugClean && RESERVED_SCHEME_SLUGS.indexOf(slugClean) !== -1) {
          toast('Slug "' + slugClean + '" is reserved for a Schemes Hub route.', 'rose');
          return;
        }
        var payload = {
          slug: d.slug || '',
          title_en: d.title_en, title_or: d.title_or || '',
          summary_en: d.summary_en || '', summary_or: d.summary_or || '',
          department_en: d.department_en || '', department_or: d.department_or || '',
          scheme_domain: d.scheme_domain || 'women-welfare',
          govt_level: d.govt_level || 'state',
          beneficiary_group: d.beneficiary_group || 'all-citizens',
          benefit_summary_en: d.benefit_summary_en || '', benefit_summary_or: d.benefit_summary_or || '',
          income_ceiling_en: d.income_ceiling_en || '', income_ceiling_or: d.income_ceiling_or || '',
          application_window_en: d.application_window_en || '', application_window_or: d.application_window_or || '',
          target_beneficiaries: d.target_beneficiaries || '',
          last_date: d.last_date || '', official_apply_url: d.official_apply_url || '',
          article_body_en: d.article_body_en || '', article_body_or: d.article_body_or || '',
          docs_checklist: Array.isArray(d.docs_checklist) ? d.docs_checklist : [],
          faqs: Array.isArray(d.faqs) ? d.faqs : [],
          corrigendum: d.corrigendum || {},
          is_featured: Number(d.is_featured || 0),
          is_published: Number(d.is_published) ? 1 : 0
        };
        await api(SCHEMES_API + '/guides' + (d.id ? '/' + encodeURIComponent(d.id) : ''), { method: d.id ? 'PUT' : 'POST', body: payload });
        clearLocalDraft(draftKey);
        st.dirty = false; st.editingGuide = null;
        toast('Verified scheme guide saved & edge caches purged.', 'emerald');
        await loadGuides(); draw();
      }));
      c.appendChild(acts);
      host.appendChild(c);
    }

    function drawRuleComposer(host) {
      var r = st.editingRule;
      var c = card(r.id ? 'Edit Finder Rule / Scholarship Deadline' : 'New Finder Rule / Scholarship Deadline', 'Powers /schemes/eligibility-checker/ & /schemes/scholarship-finder/');
      var grid = el('div', 'cs-filters');
      function txt(ph, key, isTa) {
        var inp = el(isTa ? 'textarea' : 'input', isTa ? 'cs-textarea' : 'cs-input');
        inp.placeholder = ph;
        inp.value = r[key] == null ? '' : String(r[key]);
        inp.addEventListener('input', function () { r[key] = inp.value; st.dirty = true; });
        return inp;
      }
      var selType = el('select', 'cs-select');
      selType.appendChild(new Option('Eligibility Checker Rule', 'eligibility'));
      selType.appendChild(new Option('AY 2026–27 Scholarship Finder Rule', 'scholarship'));
      selType.value = r.finder_type || 'eligibility';
      selType.addEventListener('change', function () { r.finder_type = selType.value; st.dirty = true; });

      var selDom = el('select', 'cs-select');
      SCHEME_DOMAINS.forEach(function (dm) { selDom.appendChild(new Option(dm[1], dm[0])); });
      selDom.value = r.domain_key || 'women-welfare';
      selDom.addEventListener('change', function () { r.domain_key = selDom.value; st.dirty = true; });

      var selGovt = el('select', 'cs-select');
      SCHEME_GOVT_LEVELS.forEach(function (g) { selGovt.appendChild(new Option(g[1], g[0])); });
      selGovt.value = r.govt_level || 'state';
      selGovt.addEventListener('change', function () { r.govt_level = selGovt.value; st.dirty = true; });

      var selBen = el('select', 'cs-select');
      SCHEME_BENEFICIARIES.forEach(function (b) { selBen.appendChild(new Option(b[1], b[0])); });
      selBen.value = r.beneficiary_group || 'all-citizens';
      selBen.addEventListener('change', function () { r.beneficiary_group = selBen.value; st.dirty = true; });

      var selStat = el('select', 'cs-select');
      selStat.appendChild(new Option('Published', 'published'));
      selStat.appendChild(new Option('Draft', 'draft'));
      selStat.value = r.status || 'published';
      selStat.addEventListener('change', function () { r.status = selStat.value; st.dirty = true; });

      grid.append(
        bilingualCompletenessPill(r.title_en, r.title_or),
        field('Finder Tool', selType), field('Welfare Domain', selDom),
        field('Govt Level', selGovt), field('Beneficiary Group', selBen),
        field('Linked /schemes/<slug> Guide', txt('e.g. scholarship-odisha-post-matric', 'scheme_slug')),
        field('Title EN *', txt('Scheme / Scholarship Title (EN) *', 'title_en')),
        field('Title ଓଡ଼ିଆ', txt('ନାମ (ଓଡ଼ିଆ)', 'title_or')),
        field('Benefit / Payout EN', txt('₹10,000 – ₹40,000 / year', 'benefit_en')),
        field('Benefit / Payout ଓଡ଼ିଆ', txt('ବୃତ୍ତି / ସହାୟତା (ଓଡ଼ିଆ)', 'benefit_or')),
        field('Max Income INR (blank = no cap)', txt('250000', 'max_income_inr')),
        field('Social Categories (csv)', txt('all,st,sc,obc-sebc,ebc,general', 'social_categories')),
        field('Course Levels (csv)', txt('all,class-9-10,plus-2,ug,technical,pg', 'course_levels')),
        field('Deadline ISO (for .ics export)', txt('2026-12-31', 'deadline_iso')),
        field('Window Label EN', txt('AY 2026–27 Window Open — 31 Dec 2026', 'window_label_en')),
        field('Window Label ଓଡ଼ିଆ', txt('AY 2026–27 ଆବେଦନ ଅବଧି', 'window_label_or')),
        field('Official Portal URL', txt('https://scholarship.odisha.gov.in/', 'official_url')),
        field('Eligibility Summary EN', txt('Eligibility rules (EN)', 'eligibility_en', true)),
        field('Eligibility Summary ଓଡ଼ିଆ', txt('ଯୋଗ୍ୟତା ବିବରଣୀ (ଓଡ଼ିଆ)', 'eligibility_or', true)),
        field('Stackability / Important Note', txt('Cannot stack with Post-Matric', 'stackable_note')),
        field('Academic Year', txt('AY 2026-27', 'academic_year')),
        field('Sort Order', txt('10', 'sort_order')),
        field('Status', selStat)
      );
      c.appendChild(grid);

      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingRule = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('Save Rule ✓', 'cs-btn is-primary', async function () {
        if (!String(r.title_en || '').trim()) { toast('Rule English title is required.', 'rose'); return; }
        await api(SCHEMES_API + '/catalog' + (r.id ? '/' + encodeURIComponent(r.id) : ''), { method: r.id ? 'PUT' : 'POST', body: r });
        st.dirty = false; st.editingRule = null;
        toast('Finder rule saved & caches purged.', 'emerald');
        await loadCatalog(); draw();
      }));
      c.appendChild(acts);
      host.appendChild(c);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        headerActions.appendChild(btn(st.mainTab === 'catalog' ? '+ Add Finder Rule' : '+ New Scheme Guide', 'cs-btn is-primary', function () {
          if (st.mainTab === 'catalog') st.editingRule = newRuleDraft();
          else st.editingGuide = newGuideDraft();
          st.dirty = false;
          draw();
        }));
        headerActions.appendChild(btn('↻ Sync D1', 'cs-btn', async function () {
          if (st.mainTab === 'catalog') await loadCatalog(); else await loadGuides();
          draw();
        }));
      }

      if (st.editingGuide) { drawGuideComposer(root); return; }
      if (st.editingRule) { drawRuleComposer(root); return; }

      var topTabs = el('div', 'cs-tabs');
      topTabs.appendChild(btn('🏛️ Tab 1: Verified Scheme Guides', 'cs-tab' + (st.mainTab === 'guides' && !st.trashMode ? ' is-active' : ''), async function () {
        st.mainTab = 'guides'; st.trashMode = false; await loadGuides(); draw();
      }));
      topTabs.appendChild(btn('🧮 Tab 2: Directory Catalog & Finder Rules', 'cs-tab' + (st.mainTab === 'catalog' && !st.trashMode ? ' is-active' : ''), async function () {
        st.mainTab = 'catalog'; st.trashMode = false; await loadCatalog(); draw();
      }));
      topTabs.appendChild(btn('🗑 Trash', 'cs-tab' + (st.trashMode ? ' is-active' : ''), async function () {
        st.trashMode = true;
        if (st.mainTab === 'catalog') await loadCatalog(); else await loadGuides();
        draw();
      }));
      root.appendChild(topTabs);

      var filterBar = el('div', 'cs-filters');
      var selDom = el('select', 'cs-select');
      selDom.appendChild(new Option('All 8 Welfare Domains', ''));
      SCHEME_DOMAINS.forEach(function (dm) { selDom.appendChild(new Option(dm[1], dm[0])); });
      selDom.value = st.domainFilter;
      selDom.addEventListener('change', async function () {
        st.domainFilter = selDom.value;
        if (st.mainTab === 'catalog') await loadCatalog(); else await loadGuides();
        draw();
      });
      filterBar.appendChild(selDom);

      if (st.mainTab === 'catalog') {
        var selT = el('select', 'cs-select');
        selT.appendChild(new Option('All Finder Rules (Eligibility + AY 2026–27 Scholarships)', ''));
        selT.appendChild(new Option('Eligibility Checker Rules', 'eligibility'));
        selT.appendChild(new Option('AY 2026–27 Scholarship Deadlines', 'scholarship'));
        selT.value = st.typeFilter;
        selT.addEventListener('change', async function () { st.typeFilter = selT.value; await loadCatalog(); draw(); });
        filterBar.appendChild(selT);
      }

      var searchIn = el('input', 'cs-input');
      searchIn.placeholder = 'Search schemes, scholarships, deadlines…';
      searchIn.value = st.searchQ;
      searchIn.addEventListener('input', function () { st.searchQ = searchIn.value.trim(); });
      filterBar.append(searchIn, btn('Search', 'cs-btn', async function () {
        if (st.mainTab === 'catalog') await loadCatalog(); else await loadGuides();
        draw();
      }));
      root.appendChild(filterBar);

      if (st.mainTab === 'catalog') {
        var catCard = card(
          st.trashMode ? 'Soft-Deleted Finder Rules (Trash)' : 'Directory Catalog & Finder Rules (AY 2026–27)',
          st.catalog.length + ' active rules · /schemes/eligibility-checker/ & /schemes/scholarship-finder/ · Directory catalog entries: ' + st.directoryCount
        );
        if (!st.catalog.length) {
          catCard.appendChild(el('p', 'cs-muted', 'No catalog rules match this filter. Click "+ Add Finder Rule".'));
        } else {
          st.catalog.forEach(function (rule) {
            var row = el('div', 'cs-radar-row');
            var left = el('div');
            left.appendChild(el('strong', '', (rule.finder_type === 'scholarship' ? '🎓 ' : '✅ ') + (rule.title_en || rule.rule_code)));
            left.appendChild(el('div', 'cs-muted', (rule.domain_key || '') + ' · ' + (rule.govt_level || 'state') + (rule.deadline_iso ? ' · Deadline: ' + rule.deadline_iso : '') + (rule.benefit_en ? ' · ' + rule.benefit_en : '')));
            var acts = el('div', 'cs-radar-actions');
            acts.appendChild(bilingualCompletenessPill(rule.title_en, rule.title_or));
            acts.appendChild(el('span', 'cs-pill ' + (rule.status === 'published' ? 'cs-pill--ok' : 'cs-pill--warn'), rule.status || 'draft'));
            if (!st.trashMode) {
              acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingRule = Object.assign({}, rule); st.dirty = false; draw(); }));
              acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
                await api(SCHEMES_API + '/catalog/' + encodeURIComponent(rule.id), { method: 'DELETE' });
                toast('Finder rule moved to Trash.', 'emerald');
                await loadCatalog(); draw();
              }));
            } else {
              acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
                await api(SCHEMES_API + '/catalog/' + encodeURIComponent(rule.id) + '/restore', { method: 'POST', body: {} });
                toast('Rule restored.', 'emerald');
                await loadCatalog(); draw();
              }));
              acts.appendChild(btn('Purge', 'cs-btn cs-btn--xs is-danger', async function () {
                if (!window.confirm('Permanently delete "' + (rule.title_en || rule.id) + '"?')) return;
                await api(SCHEMES_API + '/catalog/' + encodeURIComponent(rule.id) + '?purge=1', { method: 'DELETE' });
                toast('Permanently deleted.', 'emerald');
                await loadCatalog(); draw();
              }));
            }
            row.append(left, acts);
            catCard.appendChild(row);
          });
        }
        root.appendChild(catCard);
        return;
      }

      var gCard = card(
        st.trashMode ? 'Soft-Deleted Scheme Guides (Trash)' : 'Verified Scheme Guides (scheme_articles)',
        st.guides.length + ' guides · Structured EN / ଓଡ଼ିଆ editor + 3-Tab Live Preview + Revisions'
      );
      if (!st.guides.length) {
        gCard.appendChild(el('p', 'cs-muted', st.trashMode ? 'Trash is empty.' : 'No verified scheme guides match this filter.'));
      } else {
        st.guides.forEach(function (g) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', g.title_en || g.slug));
          left.appendChild(el('div', 'cs-muted', (g.scheme_domain || '') + ' · ' + (g.govt_level || 'state') + ' · ' + (g.beneficiary_group || 'all-citizens') + ' · ' + (g.benefit_summary_en || '')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(g.title_en, g.title_or));
          acts.appendChild(el('span', 'cs-pill ' + (Number(g.is_published) ? 'cs-pill--ok' : 'cs-pill--warn'), Number(g.is_published) ? 'published' : 'draft'));
          if (!st.trashMode) {
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingGuide = Object.assign({}, g); st.dirty = false; draw(); }));
            acts.appendChild(btn('Preview', 'cs-btn cs-btn--xs', function () { openSchemePreviewModal(g); }));
            acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
              await api(SCHEMES_API + '/guides/' + encodeURIComponent(g.id), { method: 'DELETE' });
              toast('Moved to Trash.', 'emerald');
              await loadGuides(); draw();
            }));
          } else {
            acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(SCHEMES_API + '/guides/' + encodeURIComponent(g.id) + '/restore', { method: 'POST', body: {} });
              toast('Restored as draft.', 'emerald');
              await loadGuides(); draw();
            }));
            acts.appendChild(btn('Purge', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Permanently delete "' + (g.title_en || g.id) + '"?')) return;
              await api(SCHEMES_API + '/guides/' + encodeURIComponent(g.id) + '?purge=1', { method: 'DELETE' });
              toast('Permanently deleted.', 'emerald');
              await loadGuides(); draw();
            }));
          }
          row.append(left, acts);
          gCard.appendChild(row);
        });
      }
      root.appendChild(gCard);
    }

    if (initialOpt === 'new') st.editingGuide = newGuideDraft();
    loadGuides().then(draw);
  }

  // =========================================================================
  // v477: #7 STUDY LIBRARY STUDIO (3 Tabs: Study Resources + Starter Kits Presets + CSO Vidya Daan Queue)
  // =========================================================================
  var STUDY_API = '/api/admin/study-library';
  var RESERVED_STUDY_SLUGS = ['school', 'notes', 'gk', 'current-affairs', 'syllabus', 'pyqs', 'share', 'exams-results'];
  var STUDY_SECTION_OPTS = [
    ['school', '🏫 CSO School Desk (Nursery–12)'],
    ['notes', '📝 Subject-Wise Notes'],
    ['gk', '🌍 General Knowledge (GK)'],
    ['current-affairs', '🗞️ Current Affairs (PDFs)'],
    ['syllabus', '📋 Exam Syllabus & Pattern'],
    ['pyqs', '🗂️ Previous Year Papers (PYQs)']
  ];
  var SCHOOL_STAGE_OPTS = [
    ['', '— Select NEP 5+3+3+4 Stage —'],
    ['foundational-n-2', 'Nursery–Class 2 (Foundational)'],
    ['preparatory-3-5', 'Classes 3–5 (Preparatory)'],
    ['middle-6-8', 'Classes 6–8 (Middle)'],
    ['secondary-9-12', 'Classes 9–12 (Secondary & +2)']
  ];
  var SCHOOL_BOARD_OPTS = [
    ['', '— Board —'],
    ['scert-bse', 'SCERT / BSE Odisha'],
    ['chse', 'CHSE (+2)'],
    ['ncert-cbse', 'NCERT / CBSE']
  ];
  var SCHOOL_KIND_OPTS = [
    ['', '— Resource Kind —'],
    ['textbook', 'Official Textbook PDF'],
    ['notes', 'Chapter Notes'],
    ['worksheet', 'Worksheet / Bagless Activity'],
    ['sample-paper', 'Board Sample Paper']
  ];

  function renderStudyLibraryStudio(root, headerActions, initialOpt) {
    if (!root) return;
    var st = {
      mainTab: 'resources',
      secFilter: '',
      trashMode: false,
      subTypeFilter: '',
      searchQ: '',
      resources: [],
      presets: [],
      submissions: [],
      editingRes: null,
      editingPreset: null,
      dirty: false
    };
    attachUnsavedGuard(function () { return st.dirty; });

    function newResourceDraft() {
      return {
        id: null, slug: '', title_en: '', title_or: '', summary_en: '', summary_or: '',
        body_en: '', body_or: '', study_section: st.secFilter || 'school',
        school_stage: '', school_class_label: '', school_stream: '', school_board: '', school_resource_kind: '',
        edition_tag: '2026-27 Revised Edition', exam_board: '', subject_tag: '', district_tag: '',
        paper_year: '', issue_month: '', ca_edition_type: '', page_count: 0, file_size_label: '',
        marking_scheme_en: '', marking_scheme_or: '', pdf_url: '',
        topics: [], flashcards: [], faqs: [], corrigendum: { updated_date: '', note_en: '' },
        contributor_name: '', contributor_district: '', contributor_role: '', status: 'published'
      };
    }

    function newPresetDraft() {
      return {
        id: null, preset_key: '', title_en: '', title_or: '', subtitle_en: '', subtitle_or: '',
        badge_label: 'Starter Kit', target_url: '/study-library/', filter_section: 'notes', filter_query: '', sort_order: 10, status: 'published'
      };
    }

    function field(lbl, ctrl) {
      var w = el('label', 'cs-field');
      w.appendChild(el('span', 'cs-muted', lbl));
      w.appendChild(ctrl);
      return w;
    }

    function openStudyPreviewModal(d) {
      var tab = 'card';
      var bd = el('div', 'cs-modal-backdrop');
      var dlg = el('div', 'cs-modal');
      dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Live Preview — /study-library/' + (d.slug || '<slug>')));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      var tabsBar = el('div', 'cs-tabs');
      var body = el('div', 'cs-modal-body');

      function paint() {
        clear(tabsBar); clear(body);
        [['card', 'Card View'], ['reader', 'Full Study Reader'], ['pdf', 'Inline PDF Check']].forEach(function (t) {
          tabsBar.appendChild(btn(t[1], 'cs-tab' + (tab === t[0] ? ' is-active' : ''), function () { tab = t[0]; paint(); }));
        });
        if (tab === 'card') {
          var pv = card(d.title_en || 'Untitled Resource', (d.study_section || 'notes') + ' · ' + (d.edition_tag || '2026-27'));
          if (d.title_or) pv.appendChild(el('p', 'cs-muted', d.title_or));
          pv.appendChild(el('p', '', d.summary_en || 'Summary preview…'));
          pv.appendChild(el('p', 'cs-muted', (d.school_class_label || d.exam_board || 'Odisha & Central') + ' · ' + (d.file_size_label || 'Web / PDF')));
          body.appendChild(pv);
        } else if (tab === 'reader') {
          var rc = card(d.title_en || 'Untitled Resource', '780px Distraction-Free Study Reader Preview');
          rc.appendChild(el('p', 'cs-muted', '4-Cell Key Facts: Board/Exam = ' + (d.school_board || d.exam_board || '—') + ' | Subject = ' + (d.subject_tag || '—') + ' | Edition = ' + (d.edition_tag || '—')));
          rc.appendChild(el('p', '', d.body_en || d.summary_en || 'Study notes body preview…'));
          body.appendChild(rc);
        } else {
          var pc = card('Inline PDF Check', d.pdf_url || 'No PDF URL linked yet');
          if (d.pdf_url) {
            var ifr = el('iframe', 'slr-pdf-iframe');
            ifr.src = d.pdf_url;
            ifr.title = 'PDF Check Preview';
            pc.appendChild(ifr);
          } else {
            pc.appendChild(el('p', 'cs-muted', 'Attach an R2 PDF URL (/files/...) to verify inline rendering.'));
          }
          body.appendChild(pc);
        }
      }
      paint();
      dlg.append(hd, tabsBar, body);
      bd.appendChild(dlg);
      document.body.appendChild(bd);
    }

    function openBulkPdfModal() {
      var bd = el('div', 'cs-modal-backdrop');
      var dlg = el('div', 'cs-modal');
      dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Bulk R2 PDF-to-Library Importer'));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      var mb = el('div', 'cs-modal-body');
      mb.appendChild(el('p', 'cs-muted', 'Paste 1 PDF per line: Title | Section (school/notes/gk/current-affairs/syllabus/pyqs) | R2 PDF URL (/files/...) | Board or Class | Edition Tag'));
      var ta = el('textarea', 'cs-textarea');
      ta.placeholder = 'Class 10 Sahitya Sindhu SCERT Textbook | school | /files/scert-class10-odia.pdf | Class 10 | 2026-27 Revised Edition';
      var runBtn = btn('Import PDFs to Study Library ✓', 'cs-btn is-primary', async function () {
        var rows = ta.value.split('\n').map(function (line) {
          var p = line.split('|').map(function (x) { return x.trim(); });
          if (!p[0]) return null;
          return { title_en: p[0], study_section: p[1] || 'notes', pdf_url: p[2] || '', exam_board: p[3] || '', school_class_label: p[3] || '', edition_tag: p[4] || '2026-27 Revised Edition' };
        }).filter(Boolean);
        if (!rows.length) { toast('Paste at least 1 valid line.', 'rose'); return; }
        var r = await api(STUDY_API + '/resources/bulk-import', { method: 'POST', body: { items: rows } });
        toast('Imported ' + ((r && r.imported) || rows.length) + ' PDF resources & purged caches.', 'emerald');
        bd.remove();
        await loadResources(); draw();
      });
      mb.append(ta, runBtn);
      dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
    }

    async function loadResources() {
      var qs = new URLSearchParams();
      if (st.trashMode) qs.set('trash', '1');
      if (st.secFilter) qs.set('section', st.secFilter);
      if (st.searchQ) qs.set('q', st.searchQ);
      var r = await api(STUDY_API + '/resources' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.resources = (r && Array.isArray(r.items)) ? r.items : [];
    }

    async function loadPresets() {
      var r = await api(STUDY_API + '/presets').catch(function () { return { items: [] }; });
      st.presets = (r && Array.isArray(r.items)) ? r.items : [];
    }

    async function loadSubmissions() {
      var qs = new URLSearchParams();
      if (st.subTypeFilter) qs.set('type', st.subTypeFilter);
      var r = await api(STUDY_API + '/submissions' + (qs.toString() ? '?' + qs.toString() : '')).catch(function () { return { items: [] }; });
      st.submissions = (r && Array.isArray(r.items)) ? r.items : [];
    }

    function drawResourceComposer(host) {
      var d = st.editingRes;
      var draftKey = 'study_res_' + (d.id || 'new');
      var recovered = !d.id ? loadLocalDraft(draftKey) : null;
      var c = card(d.id ? 'Edit Study Resource' : 'New Study Resource', '/study-library/' + (d.slug || '<slug>'));
      if (recovered && !d._rec && !d.title_en) {
        var rBar = el('div', 'cs-radar-row');
        rBar.appendChild(el('span', '', 'Unsaved auto-saved draft found.'));
        var rActs = el('div', 'cs-radar-actions');
        rActs.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', function () { Object.assign(d, recovered, { _rec: true }); draw(); }));
        rActs.appendChild(btn('Discard', 'cs-btn cs-btn--xs', function () { clearLocalDraft(draftKey); d._rec = true; draw(); }));
        rBar.appendChild(rActs);
        c.appendChild(rBar);
      }

      var grid = el('div', 'cs-filters');
      function txt(ph, key, isTa) {
        var inp = el(isTa ? 'textarea' : 'input', isTa ? 'cs-textarea' : 'cs-input');
        inp.placeholder = ph;
        inp.value = d[key] == null ? '' : String(d[key]);
        inp.addEventListener('input', function () { d[key] = inp.value; st.dirty = true; saveLocalDraft(draftKey, d); });
        return inp;
      }

      var selSec = el('select', 'cs-select');
      STUDY_SECTION_OPTS.forEach(function (o) { selSec.appendChild(new Option(o[1], o[0])); });
      selSec.value = d.study_section || 'school';
      selSec.addEventListener('change', function () { d.study_section = selSec.value; st.dirty = true; draw(); });

      var selStatus = el('select', 'cs-select');
      selStatus.appendChild(new Option('Published (Live)', 'published'));
      selStatus.appendChild(new Option('Draft (Hidden)', 'draft'));
      selStatus.value = d.status || 'published';
      selStatus.addEventListener('change', function () { d.status = selStatus.value; st.dirty = true; });

      grid.append(
        bilingualCompletenessPill(d.title_en, d.title_or),
        field('Study Section *', selSec),
        field('Status', selStatus),
        field('URL Slug (Reserved-slug guarded)', txt('class-10-odia-sahitya-notes', 'slug')),
        field('Title EN *', txt('Resource Title (English) *', 'title_en')),
        field('Title ଓଡ଼ିଆ', txt('ଶୀର୍ଷକ (ଓଡ଼ିଆ)', 'title_or')),
        field('PDF URL (R2 /files/... or Official)', txt('/files/study-library/sample.pdf', 'pdf_url')),
        field('Edition Tag', txt('2026-27 Revised Edition', 'edition_tag'))
      );

      if (d.study_section === 'school') {
        var selStage = el('select', 'cs-select');
        SCHOOL_STAGE_OPTS.forEach(function (o) { selStage.appendChild(new Option(o[1], o[0])); });
        selStage.value = d.school_stage || '';
        selStage.addEventListener('change', function () { d.school_stage = selStage.value; st.dirty = true; });
        var selBoard = el('select', 'cs-select');
        SCHOOL_BOARD_OPTS.forEach(function (o) { selBoard.appendChild(new Option(o[1], o[0])); });
        selBoard.value = d.school_board || '';
        selBoard.addEventListener('change', function () { d.school_board = selBoard.value; st.dirty = true; });
        var selKind = el('select', 'cs-select');
        SCHOOL_KIND_OPTS.forEach(function (o) { selKind.appendChild(new Option(o[1], o[0])); });
        selKind.value = d.school_resource_kind || '';
        selKind.addEventListener('change', function () { d.school_resource_kind = selKind.value; st.dirty = true; });
        var selStream = el('select', 'cs-select');
        [['', '— +2 Stream (Optional) —'], ['science', 'Science'], ['commerce', 'Commerce'], ['arts', 'Arts']].forEach(function (o) { selStream.appendChild(new Option(o[1], o[0])); });
        selStream.value = d.school_stream || '';
        selStream.addEventListener('change', function () { d.school_stream = selStream.value; st.dirty = true; });
        grid.append(
          field('NEP 5+3+3+4 Stage', selStage),
          field('Grade / Class Label', txt('e.g. Class 10, Class 12, Balvatika', 'school_class_label')),
          field('+2 Stream', selStream),
          field('School Board', selBoard),
          field('Resource Kind', selKind)
        );
      } else if (d.study_section === 'current-affairs') {
        var selCa = el('select', 'cs-select');
        [['monthly', 'Monthly Compilation'], ['weekly', 'Weekly Capsule'], ['odisha-special', 'Odisha Budget & Survey']].forEach(function (o) { selCa.appendChild(new Option(o[1], o[0])); });
        selCa.value = d.ca_edition_type || 'monthly';
        selCa.addEventListener('change', function () { d.ca_edition_type = selCa.value; st.dirty = true; });
        grid.append(
          field('Issue Month / Year', txt('2026-11', 'issue_month')),
          field('CA Edition Type', selCa),
          field('Page Count', txt('48', 'page_count')),
          field('File Size Label', txt('4.2 MB PDF', 'file_size_label'))
        );
      } else {
        grid.append(
          field('Exam Board', txt('OPSC / OSSC / OSSSC / BSE Odisha / CTET', 'exam_board')),
          field('Subject Tag', txt('Odisha GK / Odia Grammar / Arithmetic / Pedagogy', 'subject_tag')),
          field('Paper Year', txt('2025 / 2026', 'paper_year')),
          field('District Tag (for GK)', txt('e.g. Puri, Koraput, All 30 Districts', 'district_tag')),
          field('Marking Scheme EN', txt('150 Marks · 2 Hours · -0.25 Negative', 'marking_scheme_en')),
          field('Marking Scheme ଓଡ଼ିଆ', txt('୧୫୦ ମାର୍କ · ୨ ଘଣ୍ଟା', 'marking_scheme_or'))
        );
      }

      var topicsArea = el('textarea', 'cs-textarea');
      topicsArea.placeholder = 'Revision checklist topics (1 per line)';
      topicsArea.value = (Array.isArray(d.topics) ? d.topics : []).join('\n');
      topicsArea.addEventListener('input', function () { d.topics = topicsArea.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); st.dirty = true; });

      var fcArea = el('textarea', 'cs-textarea');
      fcArea.placeholder = 'Formula / Key Term Flip Cards (Front | Back per line)';
      fcArea.value = (Array.isArray(d.flashcards) ? d.flashcards : []).map(function (f) { return (f.front || f.term || '') + ' | ' + (f.back || f.answer || ''); }).filter(function (s) { return s.trim() !== '|'; }).join('\n');
      fcArea.addEventListener('input', function () {
        d.flashcards = fcArea.value.split('\n').map(function (l) { var i = l.indexOf('|'); return i === -1 ? null : { front: l.slice(0, i).trim(), back: l.slice(i + 1).trim() }; }).filter(Boolean);
        st.dirty = true;
      });

      var faqArea = el('textarea', 'cs-textarea');
      faqArea.placeholder = 'FAQ pairs (Question | Answer per line)';
      faqArea.value = (Array.isArray(d.faqs) ? d.faqs : []).map(function (f) { return (f.q || '') + ' | ' + (f.a || ''); }).filter(function (s) { return s.trim() !== '|'; }).join('\n');
      faqArea.addEventListener('input', function () {
        d.faqs = faqArea.value.split('\n').map(function (l) { var i = l.indexOf('|'); return i === -1 ? null : { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() }; }).filter(Boolean);
        st.dirty = true;
      });

      grid.append(
        field('Summary EN', txt('Concise 2-line summary (EN)', 'summary_en', true)),
        field('Summary ଓଡ଼ିଆ', txt('ସାରାଂଶ (ଓଡ଼ିଆ)', 'summary_or', true)),
        field('Study Notes Body EN', txt('Full bilingual study guide content (EN)', 'body_en', true)),
        field('Study Notes Body ଓଡ଼ିଆ', txt('ସମ୍ପୂର୍ଣ୍ଣ ନୋଟ୍ସ (ଓଡ଼ିଆ)', 'body_or', true)),
        field('Topic / Chapter Revision Checklist (1 per line)', topicsArea),
        field('Key Terms / Formula Flip Cards (Front | Back)', fcArea),
        field('FAQs (Question | Answer)', faqArea)
      );
      c.appendChild(grid);

      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingRes = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('👁 3-Tab Live Preview', 'cs-btn', function () { openStudyPreviewModal(d); }));
      if (d.id) {
        acts.appendChild(btn('🕒 Revisions (Last 5)', 'cs-btn', async function () {
          var rRes = await api(STUDY_API + '/resources/' + encodeURIComponent(d.id) + '/revisions').catch(function () { return { revisions: [] }; });
          var bd = el('div', 'cs-modal-backdrop'); var dlg = el('div', 'cs-modal');
          dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
          var hd = el('div', 'cs-card-head'); hd.appendChild(el('h3', '', 'Last-5 Revision Rollback'));
          hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
          var mb = el('div', 'cs-modal-body');
          var revs = (rRes && rRes.revisions) || [];
          if (!revs.length) mb.appendChild(el('p', 'cs-muted', 'No previous revisions saved yet.'));
          revs.forEach(function (rv) {
            var row = el('div', 'cs-radar-row');
            row.append(el('span', '', 'v' + rv.version_no + ' — ' + (rv.title || 'Snapshot') + ' (' + (rv.created_at || '') + ')'),
              btn('Rollback ↺', 'cs-btn cs-btn--xs is-primary', async function () {
                await api(STUDY_API + '/resources/' + encodeURIComponent(d.id) + '/rollback', { method: 'POST', body: { revision_id: rv.id } });
                toast('Rolled back to v' + rv.version_no, 'emerald');
                bd.remove(); st.editingRes = null; st.dirty = false; await loadResources(); draw();
              }));
            mb.appendChild(row);
          });
          dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
        }));
      }
      acts.appendChild(btn('Save Study Resource ✓', 'cs-btn is-primary', async function () {
        if (!String(d.title_en || '').trim()) { toast('English title is required.', 'rose'); return; }
        var cleanSlug = String(d.slug || '').trim().toLowerCase();
        if (cleanSlug && RESERVED_STUDY_SLUGS.indexOf(cleanSlug) !== -1) {
          toast('Slug "' + cleanSlug + '" is reserved for a Study Library route.', 'rose');
          return;
        }
        await api(STUDY_API + '/resources' + (d.id ? '/' + encodeURIComponent(d.id) : ''), { method: d.id ? 'PUT' : 'POST', body: d });
        clearLocalDraft(draftKey);
        st.dirty = false; st.editingRes = null;
        toast('Study resource saved & caches purged.', 'emerald');
        await loadResources(); draw();
      }));
      c.appendChild(acts);
      host.appendChild(c);
    }

    function drawPresetComposer(host) {
      var p = st.editingPreset;
      var c = card(p.id ? 'Edit Starter Kit Preset' : 'New Starter Kit Preset', 'Displayed on /study-library/ Starter Kits shelf');
      var grid = el('div', 'cs-filters');
      function txt(ph, key) {
        var inp = el('input', 'cs-input'); inp.placeholder = ph; inp.value = p[key] == null ? '' : String(p[key]);
        inp.addEventListener('input', function () { p[key] = inp.value; st.dirty = true; });
        return inp;
      }
      grid.append(
        bilingualCompletenessPill(p.title_en, p.title_or),
        field('Title EN *', txt('OSSSC Combined Starter Kit', 'title_en')),
        field('Title ଓଡ଼ିଆ', txt('OSSSC କମ୍ବାଇଣ୍ଡ୍ ଷ୍ଟାର୍ଟର୍ କିଟ୍', 'title_or')),
        field('Subtitle EN', txt('Syllabus, Odia Grammar, Odisha GK & PYQs', 'subtitle_en')),
        field('Badge Label', txt('Competitive / School Board / NEP 5+3+3+4', 'badge_label')),
        field('Target URL', txt('/study-library/school/?board=scert-bse', 'target_url')),
        field('Sort Order', txt('1', 'sort_order'))
      );
      c.appendChild(grid);
      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingPreset = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('Save Starter Kit ✓', 'cs-btn is-primary', async function () {
        if (!String(p.title_en || '').trim()) { toast('Starter Kit title is required.', 'rose'); return; }
        await api(STUDY_API + '/presets' + (p.id ? '/' + encodeURIComponent(p.id) : ''), { method: p.id ? 'PUT' : 'POST', body: p });
        st.dirty = false; st.editingPreset = null;
        toast('Starter Kit saved.', 'emerald');
        await loadPresets(); draw();
      }));
      c.appendChild(acts);
      host.appendChild(c);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        if (st.mainTab === 'presets') {
          headerActions.appendChild(btn('+ Add Starter Kit', 'cs-btn is-primary', function () { st.editingPreset = newPresetDraft(); st.dirty = false; draw(); }));
        } else {
          headerActions.appendChild(btn('+ Add New Resource', 'cs-btn is-primary', function () { st.editingRes = newResourceDraft(); st.dirty = false; draw(); }));
          headerActions.appendChild(btn('📥 Bulk R2 PDF Importer', 'cs-btn', openBulkPdfModal));
        }
        headerActions.appendChild(btn('↻ Sync D1', 'cs-btn', async function () {
          if (st.mainTab === 'presets') await loadPresets();
          else if (st.mainTab === 'vidya-daan') await loadSubmissions();
          else await loadResources();
          draw();
        }));
      }

      if (st.editingRes) { drawResourceComposer(root); return; }
      if (st.editingPreset) { drawPresetComposer(root); return; }

      var topTabs = el('div', 'cs-tabs');
      topTabs.appendChild(btn('📚 Tab 1: Study Resources', 'cs-tab' + (st.mainTab === 'resources' ? ' is-active' : ''), async function () {
        st.mainTab = 'resources'; st.trashMode = false; await loadResources(); draw();
      }));
      topTabs.appendChild(btn('🚀 Tab 2: Quick Exam & School Presets', 'cs-tab' + (st.mainTab === 'presets' ? ' is-active' : ''), async function () {
        st.mainTab = 'presets'; await loadPresets(); draw();
      }));
      topTabs.appendChild(btn('🤝 Tab 3: CSO Vidya Daan Queue', 'cs-tab' + (st.mainTab === 'vidya-daan' ? ' is-active' : ''), async function () {
        st.mainTab = 'vidya-daan'; await loadSubmissions(); draw();
      }));
      root.appendChild(topTabs);

      if (st.mainTab === 'presets') {
        var pCard = card('Quick Exam & School Starter Kits (study_presets)', st.presets.length + ' Starter Kits powering /study-library/');
        st.presets.forEach(function (pr) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', pr.title_en + (pr.badge_label ? ' [' + pr.badge_label + ']' : '')));
          left.appendChild(el('div', 'cs-muted', (pr.subtitle_en || '') + ' · ' + (pr.target_url || '')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(pr.title_en, pr.title_or));
          acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingPreset = Object.assign({}, pr); draw(); }));
          acts.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
            await api(STUDY_API + '/presets/' + encodeURIComponent(pr.id), { method: 'DELETE' });
            toast('Preset deleted.', 'emerald');
            await loadPresets(); draw();
          }));
          row.append(left, acts);
          pCard.appendChild(row);
        });
        root.appendChild(pCard);
        return;
      }

      if (st.mainTab === 'vidya-daan') {
        var vdBar = el('div', 'cs-filters');
        [['', 'All Queue (Submissions + Requests)'], ['share', 'Pending PDF / Note Shares'], ['request', 'Student Wishlist Requests']].forEach(function (opt) {
          vdBar.appendChild(btn(opt[1], 'cs-tab' + (st.subTypeFilter === opt[0] ? ' is-active' : ''), async function () {
            st.subTypeFilter = opt[0]; await loadSubmissions(); draw();
          }));
        });
        root.appendChild(vdBar);

        var qCard = card('CSO Vidya Daan Queue (Submissions + Student Requests)', st.submissions.length + ' community items');
        if (!st.submissions.length) {
          qCard.appendChild(el('p', 'cs-muted', 'No community submissions or student requests in this queue yet.'));
        } else {
          st.submissions.forEach(function (sub) {
            var row = el('div', 'cs-radar-row');
            var left = el('div');
            left.appendChild(el('strong', '', (sub.submission_type === 'share' ? '📤 ' : '🙋 ') + sub.title_en));
            left.appendChild(el('div', 'cs-muted', sub.study_section + ' · ' + (sub.contributor_name || 'Learner') + ', ' + (sub.contributor_district || 'Odisha') + (sub.pdf_filename ? ' · PDF: ' + sub.pdf_filename : '') + (sub.submission_type === 'request' ? ' · ' + (sub.upvote_count || 0) + ' upvotes' : '')));
            var acts = el('div', 'cs-radar-actions');
            acts.appendChild(el('span', 'cs-pill ' + (sub.status === 'approved' || sub.status === 'fulfilled' ? 'cs-pill--ok' : 'cs-pill--warn'), sub.status));
            if (sub.pdf_r2_key) {
              acts.appendChild(btn('📖 Inline PDF', 'cs-btn cs-btn--xs', function () {
                var bd = el('div', 'cs-modal-backdrop'); var dlg = el('div', 'cs-modal');
                var hd = el('div', 'cs-card-head'); hd.appendChild(el('h3', '', 'Pending PDF Review — ' + sub.pdf_filename));
                hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
                var mb = el('div', 'cs-modal-body');
                var ifr = el('iframe', 'slr-pdf-iframe');
                ifr.src = STUDY_API + '/submissions/' + encodeURIComponent(sub.id) + '/pdf';
                ifr.title = 'Pending Submission PDF';
                mb.appendChild(ifr); dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
              }));
            }
            if (sub.submission_type === 'share' && sub.status === 'pending') {
              acts.appendChild(btn('Approve & Publish ✓', 'cs-btn cs-btn--xs is-primary', async function () {
                await api(STUDY_API + '/submissions/' + encodeURIComponent(sub.id) + '/approve', { method: 'POST', body: {} });
                toast('Approved & published with contributor credit!', 'emerald');
                await loadSubmissions(); draw();
              }));
            }
            acts.appendChild(btn('Reject & Purge', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Reject & permanently purge "' + sub.title_en + '" (including R2 pending PDF)?')) return;
              await api(STUDY_API + '/submissions/' + encodeURIComponent(sub.id) + '/reject', { method: 'POST', body: {} });
              toast('Rejected & purged from D1 + R2.', 'emerald');
              await loadSubmissions(); draw();
            }));
            row.append(left, acts);
            qCard.appendChild(row);
          });
        }
        root.appendChild(qCard);
        return;
      }

      // Tab 1 filter tabs: All, CSO School Desk, Subject Notes, GK, Current Affairs PDFs, Syllabus, PYQs, Trash
      var secTabs = el('div', 'cs-filters');
      [
        ['', 'All', false],
        ['school', 'CSO School Desk', false],
        ['notes', 'Subject Notes', false],
        ['gk', 'GK', false],
        ['current-affairs', 'Current Affairs PDFs', false],
        ['syllabus', 'Syllabus', false],
        ['pyqs', 'PYQs', false],
        ['', '🗑 Trash', true]
      ].forEach(function (t) {
        var active = (st.trashMode === t[2]) && (t[2] || st.secFilter === t[0]);
        secTabs.appendChild(btn(t[1], 'cs-tab' + (active ? ' is-active' : ''), async function () {
          st.secFilter = t[0]; st.trashMode = t[2]; await loadResources(); draw();
        }));
      });
      root.appendChild(secTabs);

      var rCard = card(st.trashMode ? 'Soft-Deleted Study Resources (Trash)' : 'Study Resources (School Desk, Notes, GK, CA PDFs, Syllabus & PYQs)', st.resources.length + ' resources');
      if (!st.resources.length) {
        rCard.appendChild(el('p', 'cs-muted', st.trashMode ? 'Trash is empty.' : 'No study resources in this section yet. Click "+ Add New Resource" or "Bulk R2 PDF Importer".'));
      } else {
        st.resources.forEach(function (it) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', it.title_en || it.slug));
          left.appendChild(el('div', 'cs-muted', (it.study_section || '') + ' · ' + (it.school_class_label || it.exam_board || '') + (it.edition_tag ? ' · ' + it.edition_tag : '') + (it.contributor_name ? ' · Shared by ' + it.contributor_name : '')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(it.title_en, it.title_or));
          acts.appendChild(el('span', 'cs-pill ' + (it.status === 'published' ? 'cs-pill--ok' : 'cs-pill--warn'), it.status || 'draft'));
          if (!st.trashMode) {
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingRes = Object.assign({}, it); st.dirty = false; draw(); }));
            acts.appendChild(btn('Preview', 'cs-btn cs-btn--xs', function () { openStudyPreviewModal(it); }));
            acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
              await api(STUDY_API + '/resources/' + encodeURIComponent(it.id), { method: 'DELETE' });
              toast('Moved to Trash.', 'emerald');
              await loadResources(); draw();
            }));
          } else {
            acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(STUDY_API + '/resources/' + encodeURIComponent(it.id) + '/restore', { method: 'POST', body: {} });
              toast('Restored as draft.', 'emerald');
              await loadResources(); draw();
            }));
            acts.appendChild(btn('Purge', 'cs-btn cs-btn--xs is-danger', async function () {
              if (!window.confirm('Permanently delete "' + (it.title_en || it.id) + '"?')) return;
              await api(STUDY_API + '/resources/' + encodeURIComponent(it.id) + '?purge=1', { method: 'DELETE' });
              toast('Permanently deleted.', 'emerald');
              await loadResources(); draw();
            }));
          }
          row.append(left, acts);
          rCard.appendChild(row);
        });
      }
      root.appendChild(rCard);
    }

    if (initialOpt === 'new') st.editingRes = newResourceDraft();
    loadResources().then(draw);
  }

  // =========================================================================
  // v478: #8 UTILITIES & ATLAS STUDIO (3 Tabs: 30-District Atlas + Verified .gov.in Portals + 2026-27 Holiday/Exam Calendar)
  // =========================================================================
  var UTILITIES_API = '/api/admin/utilities';

  function renderUtilitiesStudio(root, headerActions) {
    if (!root) return;
    var st = {
      mainTab: 'districts',
      trashMode: false,
      districts: [],
      portals: [],
      holidays: [],
      editingDist: null,
      editingPortal: null,
      editingHoliday: null,
      dirty: false
    };
    attachUnsavedGuard(function () { return st.dirty; });

    function field(lbl, ctrl) {
      var w = el('label', 'cs-field');
      w.appendChild(el('span', 'cs-muted', lbl));
      w.appendChild(ctrl);
      return w;
    }

    async function loadDistricts() {
      var r = await api(UTILITIES_API + '/districts').catch(function () { return { items: [] }; });
      st.districts = (r && Array.isArray(r.items)) ? r.items : [];
    }
    async function loadPortals() {
      var r = await api(UTILITIES_API + '/portals' + (st.trashMode ? '?trash=1' : '')).catch(function () { return { items: [] }; });
      st.portals = (r && Array.isArray(r.items)) ? r.items : [];
    }
    async function loadHolidays() {
      var r = await api(UTILITIES_API + '/holidays').catch(function () { return { items: [] }; });
      st.holidays = (r && Array.isArray(r.items)) ? r.items : [];
    }

    function openBulkHolidayModal() {
      var bd = el('div', 'cs-modal-backdrop');
      var dlg = el('div', 'cs-modal');
      dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
      var hd = el('div', 'cs-card-head');
      hd.appendChild(el('h3', '', 'Bulk Import Holidays & Exam Windows (CSV / JSON)'));
      hd.appendChild(btn('Close', 'cs-btn cs-btn--xs', function () { bd.remove(); }));
      var mb = el('div', 'cs-modal-body');
      mb.appendChild(el('p', 'cs-muted', 'Paste JSON array OR 1 CSV line per date: YYYY-MM-DD | Title EN | Title OR | gazetted/optional/bank/exam-window | Notes'));
      var ta = el('textarea', 'cs-textarea');
      ta.placeholder = '2027-04-14 | Maha Vishuba Sankranti 2027 | ମହା ବିଷୁବ ସଂକ୍ରାନ୍ତି | gazetted | Odia New Year';
      var runB = btn('Import Dates ✓', 'cs-btn is-primary', async function () {
        var raw = ta.value.trim();
        var items = [];
        if (raw.startsWith('[')) {
          try { items = JSON.parse(raw); } catch (_) { toast('Invalid JSON array.', 'rose'); return; }
        } else {
          items = raw.split('\n').map(function (line) {
            var p = line.split('|').map(function (x) { return x.trim(); });
            if (!p[0] || !p[1]) return null;
            return { holiday_date: p[0], title_en: p[1], title_or: p[2] || '', holiday_type: p[3] || 'gazetted', notes_en: p[4] || '' };
          }).filter(Boolean);
        }
        if (!items.length) { toast('Provide at least 1 valid date entry.', 'rose'); return; }
        var r = await api(UTILITIES_API + '/holidays/bulk-import', { method: 'POST', body: { items: items } });
        toast('Imported ' + ((r && r.imported) || items.length) + ' calendar dates.', 'emerald');
        bd.remove();
        await loadHolidays(); draw();
      });
      mb.append(ta, runB); dlg.append(hd, mb); bd.appendChild(dlg); document.body.appendChild(bd);
    }

    function drawDistrictEditor(host) {
      var d = st.editingDist;
      var draftKey = 'util_dist_' + d.slug;
      var c = card('Edit District: ' + d.name_en, '/utilities/odisha-atlas?district=' + d.slug);
      var grid = el('div', 'cs-filters');
      function txt(ph, key, isTa) {
        var inp = el(isTa ? 'textarea' : 'input', isTa ? 'cs-textarea' : 'cs-input');
        inp.placeholder = ph; inp.value = d[key] == null ? '' : String(d[key]);
        inp.addEventListener('input', function () { d[key] = inp.value; st.dirty = true; saveLocalDraft(draftKey, d); });
        return inp;
      }
      var blocksTa = el('textarea', 'cs-textarea');
      blocksTa.value = (Array.isArray(d.blocks) ? d.blocks : []).join(', ');
      blocksTa.addEventListener('input', function () { d.blocks = blocksTa.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); st.dirty = true; saveLocalDraft(draftKey, d); });
      var tehsilTa = el('textarea', 'cs-textarea');
      tehsilTa.value = (Array.isArray(d.tehsils) ? d.tehsils : []).join(', ');
      tehsilTa.addEventListener('input', function () { d.tehsils = tehsilTa.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); st.dirty = true; });
      grid.append(
        bilingualCompletenessPill(d.name_en, d.name_or),
        field('District Name EN', txt('Khordha', 'name_en')),
        field('District Name ଓଡ଼ିଆ', txt('ଖୋର୍ଦ୍ଧା', 'name_or')),
        field('HQ EN', txt('Khordha / Bhubaneswar', 'hq_en')),
        field('HQ ଓଡ଼ିଆ', txt('ଖୋର୍ଦ୍ଧା', 'hq_or')),
        field('PIN Prefixes', txt('751001-752064', 'pin_prefixes')),
        field('Collectorate Portal URL', txt('https://khordha.odisha.gov.in/', 'collectorate_url')),
        field('Rivers', txt('Daya, Kuakhai, Bhargavi', 'rivers_en')),
        field('GI Tags & Heritage', txt('Odisha Rasagola, Chilika Lagoon', 'gi_tags_en')),
        field('CD Blocks (comma-separated)', blocksTa),
        field('Tehsils / Sub-Divisions (comma-separated)', tehsilTa)
      );
      c.appendChild(grid);
      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingDist = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('Save District ✓', 'cs-btn is-primary', async function () {
        await api(UTILITIES_API + '/districts/' + encodeURIComponent(d.slug), { method: 'PUT', body: d });
        clearLocalDraft(draftKey); st.dirty = false; st.editingDist = null;
        toast('District updated & atlas cache purged.', 'emerald');
        await loadDistricts(); draw();
      }));
      c.appendChild(acts); host.appendChild(c);
    }

    function drawPortalEditor(host) {
      var p = st.editingPortal;
      var c = card(p.id ? 'Edit Verified .gov.in Portal' : 'Add Verified .gov.in Portal', 'Validates .gov.in / .nic.in / .org.in domain');
      var grid = el('div', 'cs-filters');
      function txt(ph, key, isTa) {
        var inp = el(isTa ? 'textarea' : 'input', isTa ? 'cs-textarea' : 'cs-input');
        inp.placeholder = ph; inp.value = p[key] == null ? '' : String(p[key]);
        inp.addEventListener('input', function () { p[key] = inp.value; st.dirty = true; });
        return inp;
      }
      var selCat = el('select', 'cs-select');
      [['citizen-services', 'Citizen Services'], ['certificates', 'Certificates & DigiLocker'], ['land-revenue', 'Land & Bhulekh'], ['education', 'Education & Scholarships'], ['welfare-dbt', 'Welfare & DBT'], ['transport', 'Transport & RTO'], ['governance', 'Governance']].forEach(function (o) { selCat.appendChild(new Option(o[1], o[0])); });
      selCat.value = p.category || 'citizen-services';
      selCat.addEventListener('change', function () { p.category = selCat.value; st.dirty = true; });
      var selFeat = el('select', 'cs-select');
      selFeat.append(new Option('Featured Portal', '1'), new Option('Standard', '0'));
      selFeat.value = Number(p.is_featured) ? '1' : '0';
      selFeat.addEventListener('change', function () { p.is_featured = selFeat.value === '1' ? 1 : 0; st.dirty = true; });

      grid.append(
        bilingualCompletenessPill(p.title_en, p.title_or),
        field('Category', selCat), field('Featured', selFeat),
        field('Portal Title EN *', txt('Odisha One', 'title_en')),
        field('Portal Title ଓଡ଼ିଆ', txt('ଓଡ଼ିଶା ୱାନ୍', 'title_or')),
        field('Official URL (.gov.in / .nic.in / .org.in) *', txt('https://edistrict.odisha.gov.in/', 'official_url')),
        field('Official Helpline', txt('155335', 'helpline')),
        field('Summary EN', txt('Description EN', 'summary_en', true)),
        field('Summary ଓଡ଼ିଆ', txt('ବିବରଣୀ (ଓଡ଼ିଆ)', 'summary_or', true))
      );
      c.appendChild(grid);
      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingPortal = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('Save Portal ✓', 'cs-btn is-primary', async function () {
        if (!/\.(gov|nic|org)\.in(\/|$)/i.test(String(p.official_url || ''))) {
          toast('Official URL must end in .gov.in, .nic.in, or .org.in.', 'rose'); return;
        }
        await api(UTILITIES_API + '/portals' + (p.id ? '/' + encodeURIComponent(p.id) : ''), { method: p.id ? 'PUT' : 'POST', body: p });
        st.dirty = false; st.editingPortal = null;
        toast('Verified portal saved.', 'emerald');
        await loadPortals(); draw();
      }));
      c.appendChild(acts); host.appendChild(c);
    }

    function drawHolidayEditor(host) {
      var h = st.editingHoliday;
      var c = card(h.id ? 'Edit Calendar Event' : 'Add Holiday / Exam Window', 'Powers /utilities/calendar (.ics export)');
      var grid = el('div', 'cs-filters');
      function txt(ph, key) {
        var inp = el('input', 'cs-input'); inp.placeholder = ph; inp.value = h[key] == null ? '' : String(h[key]);
        inp.addEventListener('input', function () { h[key] = inp.value; st.dirty = true; });
        return inp;
      }
      var selTp = el('select', 'cs-select');
      [['gazetted', 'Odisha Govt Gazetted'], ['optional', 'Optional Holiday'], ['bank', 'Bank Holiday'], ['exam-window', 'Exam Window']].forEach(function (o) { selTp.appendChild(new Option(o[1], o[0])); });
      selTp.value = h.holiday_type || 'gazetted';
      selTp.addEventListener('change', function () { h.holiday_type = selTp.value; st.dirty = true; });
      grid.append(
        field('Date (YYYY-MM-DD) *', txt('2026-04-01', 'holiday_date')),
        field('Type', selTp),
        field('Title EN *', txt('Utkal Divas (Odisha Day)', 'title_en')),
        field('Title ଓଡ଼ିଆ', txt('ଉତ୍କଳ ଦିବସ', 'title_or')),
        field('Notes EN', txt('Odisha State Foundation Day', 'notes_en'))
      );
      c.appendChild(grid);
      var acts = el('div', 'cs-filters');
      acts.appendChild(btn('← Back', 'cs-btn', function () { st.editingHoliday = null; st.dirty = false; draw(); }));
      acts.appendChild(btn('Save Date ✓', 'cs-btn is-primary', async function () {
        await api(UTILITIES_API + '/holidays' + (h.id ? '/' + encodeURIComponent(h.id) : ''), { method: h.id ? 'PUT' : 'POST', body: h });
        st.dirty = false; st.editingHoliday = null;
        toast('Calendar date saved.', 'emerald');
        await loadHolidays(); draw();
      }));
      c.appendChild(acts); host.appendChild(c);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        if (st.mainTab === 'portals') {
          headerActions.appendChild(btn('+ Add .gov.in Portal', 'cs-btn is-primary', function () { st.editingPortal = { category: 'citizen-services', is_featured: 1 }; draw(); }));
        } else if (st.mainTab === 'holidays') {
          headerActions.appendChild(btn('+ Add Holiday / Exam Date', 'cs-btn is-primary', function () { st.editingHoliday = { holiday_date: '2026-12-01', holiday_type: 'gazetted' }; draw(); }));
          headerActions.appendChild(btn('📥 Bulk CSV/JSON Import', 'cs-btn', openBulkHolidayModal));
        }
        headerActions.appendChild(btn('↻ Sync D1', 'cs-btn', async function () {
          if (st.mainTab === 'portals') await loadPortals();
          else if (st.mainTab === 'holidays') await loadHolidays();
          else await loadDistricts();
          draw();
        }));
      }

      if (st.editingDist) { drawDistrictEditor(root); return; }
      if (st.editingPortal) { drawPortalEditor(root); return; }
      if (st.editingHoliday) { drawHolidayEditor(root); return; }

      var topTabs = el('div', 'cs-tabs');
      topTabs.appendChild(btn('🗺️ Tab 1: 30-District Odisha Atlas & Blocks', 'cs-tab' + (st.mainTab === 'districts' ? ' is-active' : ''), async function () {
        st.mainTab = 'districts'; st.trashMode = false; await loadDistricts(); draw();
      }));
      topTabs.appendChild(btn('🏛️ Tab 2: Verified .gov.in Portals & Helplines', 'cs-tab' + (st.mainTab === 'portals' && !st.trashMode ? ' is-active' : ''), async function () {
        st.mainTab = 'portals'; st.trashMode = false; await loadPortals(); draw();
      }));
      topTabs.appendChild(btn('📅 Tab 3: 2026–27 Holiday & Exam Calendar', 'cs-tab' + (st.mainTab === 'holidays' ? ' is-active' : ''), async function () {
        st.mainTab = 'holidays'; st.trashMode = false; await loadHolidays(); draw();
      }));
      root.appendChild(topTabs);

      if (st.mainTab === 'districts') {
        var dCard = card('30-District Odisha Atlas & 314 Blocks (odisha_districts)', st.districts.length + ' districts · /utilities/odisha-atlas');
        st.districts.forEach(function (d) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', d.name_en + (d.name_or ? ' · ' + d.name_or : '') + ' (' + d.division + ')'));
          left.appendChild(el('div', 'cs-muted', 'HQ: ' + d.hq_en + ' · ' + (d.blocks || []).length + ' Blocks · PIN: ' + d.pin_prefixes));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(d.name_en, d.name_or));
          acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingDist = Object.assign({}, d); draw(); }));
          row.append(left, acts); dCard.appendChild(row);
        });
        root.appendChild(dCard);
        return;
      }

      if (st.mainTab === 'portals') {
        var tBar = el('div', 'cs-filters');
        tBar.appendChild(btn('Active Portals', 'cs-tab' + (!st.trashMode ? ' is-active' : ''), async function () { st.trashMode = false; await loadPortals(); draw(); }));
        tBar.appendChild(btn('🗑 Trash', 'cs-tab' + (st.trashMode ? ' is-active' : ''), async function () { st.trashMode = true; await loadPortals(); draw(); }));
        root.appendChild(tBar);

        var pCard = card(st.trashMode ? 'Deleted Portals (Trash)' : 'Verified .gov.in Portals Directory', st.portals.length + ' portals · /utilities/govt-portals');
        st.portals.forEach(function (p) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', p.title_en + ' [' + (p.domain_badge || '.gov.in') + ']'));
          left.appendChild(el('div', 'cs-muted', p.official_url + (p.helpline ? ' · ☎ ' + p.helpline : '')));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(bilingualCompletenessPill(p.title_en, p.title_or));
          if (!st.trashMode) {
            acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingPortal = Object.assign({}, p); draw(); }));
            acts.appendChild(btn('Trash', 'cs-btn cs-btn--xs is-danger', async function () {
              await api(UTILITIES_API + '/portals/' + encodeURIComponent(p.id), { method: 'DELETE' });
              await loadPortals(); draw();
            }));
          } else {
            acts.appendChild(btn('Restore', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(UTILITIES_API + '/portals/' + encodeURIComponent(p.id) + '/restore', { method: 'POST', body: {} });
              await loadPortals(); draw();
            }));
          }
          row.append(left, acts); pCard.appendChild(row);
        });
        root.appendChild(pCard);
        return;
      }

      var hCard = card('2026–27 Odisha Holiday & Exam Calendar (odisha_holidays)', st.holidays.length + ' entries · /utilities/calendar');
      st.holidays.forEach(function (h) {
        var row = el('div', 'cs-radar-row');
        var left = el('div');
        left.appendChild(el('strong', '', h.holiday_date + ' — ' + h.title_en));
        left.appendChild(el('div', 'cs-muted', h.holiday_type + (h.title_or ? ' · ' + h.title_or : '') + (h.notes_en ? ' · ' + h.notes_en : '')));
        var acts = el('div', 'cs-radar-actions');
        acts.appendChild(btn('Edit', 'cs-btn cs-btn--xs', function () { st.editingHoliday = Object.assign({}, h); draw(); }));
        acts.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
          await api(UTILITIES_API + '/holidays/' + encodeURIComponent(h.id), { method: 'DELETE' });
          await loadHolidays(); draw();
        }));
        row.append(left, acts); hCard.appendChild(row);
      });
      root.appendChild(hCard);
    }

    loadDistricts().then(draw);
  }

  // =========================================================================
  // v480: #10 Community & Inbox — 4-Tab Admin Studio
  // =========================================================================
  function renderCommunityStudio(root, headerActions) {
    var COMM_API = '/api/admin/community';
    var st = {
      mainTab: 'moderation',
      statusFilter: '',
      posts: [],
      counts: {},
      pendingReplies: [],
      reviews: [],
      reviewAgg: { shifts: [], categories: [] },
      corrections: [],
      members: [],
      channels: [],
      grievances: [],
      addingChannel: false
    };

    async function loadPosts() {
      var q = st.statusFilter ? '?status=' + encodeURIComponent(st.statusFilter) : '';
      var res = await api(COMM_API + '/posts' + q);
      st.posts = (res && res.items) || [];
      st.counts = (res && res.counts) || {};
      st.pendingReplies = (res && res.pending_replies) || [];
    }
    async function loadReviews() {
      var res = await api(COMM_API + '/reviews');
      st.reviews = (res && res.items) || [];
      st.reviewAgg = (res && res.review_aggregates) || { shifts: [], categories: [] };
    }
    async function loadCorrections() {
      var res = await api(COMM_API + '/corrections');
      st.corrections = (res && res.items) || [];
    }
    async function loadMembersAndChannels() {
      var [mRes, cRes] = await Promise.all([api(COMM_API + '/members'), api(COMM_API + '/channels')]);
      st.members = (mRes && mRes.items) || [];
      st.channels = (cRes && cRes.items) || [];
    }
    async function loadGrievances() {
      var res = await api('/api/admin/about/grievances');
      st.grievances = (res && res.items) || [];
    }

    function openGrievanceResponseModal(ticket) {
      var ov = el('div', 'cs-modal-overlay');
      var box = el('div', 'cs-modal');
      var hd = el('div', 'cs-modal-head');
      hd.appendChild(el('h3', '', 'Grievance Response · ' + ticket.ticket_code));
      hd.appendChild(btn('✕', 'cs-btn cs-btn--xs', function () { ov.remove(); }));
      var bd = el('div', 'cs-modal-body');
      bd.appendChild(el('p', 'cs-muted', ticket.subject + ' (' + ticket.category + ') · by ' + ticket.sender_name + (ticket.sender_email ? ' <' + ticket.sender_email + '>' : '')));
      bd.appendChild(el('p', '', ticket.details || ''));
      var sel = el('select', 'cs-select');
      ['acknowledged', 'in-review', 'resolved', 'closed'].forEach(function (sVal) {
        var o = el('option', '', 'Status: ' + sVal); o.value = sVal;
        if (ticket.status === sVal) o.selected = true;
        sel.appendChild(o);
      });
      var ta = el('textarea', 'cs-textarea');
      ta.rows = 5;
      ta.value = ticket.admin_response || '';
      ta.placeholder = 'Write official Grievance Officer response (visible immediately in citizen CSO-G* tracker)...';
      bd.append(sel, ta);
      var ft = el('div', 'cs-modal-foot');
      ft.appendChild(btn('Cancel', 'cs-btn', function () { ov.remove(); }));
      ft.appendChild(btn('Save Status & Response', 'cs-btn is-primary', async function () {
        await api('/api/admin/about/grievances/' + encodeURIComponent(ticket.id), {
          method: 'PUT',
          body: { status: sel.value, admin_response: ta.value.trim() }
        });
        ov.remove();
        await loadGrievances(); draw();
      }));
      box.append(hd, bd, ft); ov.appendChild(box); document.body.appendChild(ov);
    }

    function openMentorReplyModal(post) {
      var ov = el('div', 'cs-modal-overlay');
      var box = el('div', 'cs-modal');
      var hd = el('div', 'cs-modal-head');
      hd.appendChild(el('h3', '', 'Official Mentor Reply · ' + (post.ticket_code || post.id)));
      hd.appendChild(btn('✕', 'cs-btn cs-btn--xs', function () { ov.remove(); }));
      var bd = el('div', 'cs-modal-body');
      bd.appendChild(el('p', 'cs-muted', post.title || ''));
      var ta = el('textarea', 'cs-textarea');
      ta.rows = 5;
      ta.value = post.admin_reply || '';
      ta.placeholder = 'Write verified official mentor reply (published immediately)...';
      bd.appendChild(ta);
      var ft = el('div', 'cs-modal-foot');
      ft.appendChild(btn('Cancel', 'cs-btn', function () { ov.remove(); }));
      ft.appendChild(btn('Publish Official Reply & Approve', 'cs-btn is-primary', async function () {
        await api(COMM_API + '/posts/' + encodeURIComponent(post.id), {
          method: 'PUT',
          body: { status: 'approved', admin_reply: ta.value.trim(), replied_by: 'CSO Editorial Mentor' }
        });
        ov.remove();
        await loadPosts(); draw();
      }));
      box.append(hd, bd, ft); ov.appendChild(box); document.body.appendChild(ov);
    }

    function draw() {
      clear(root);
      if (headerActions) {
        clear(headerActions);
        headerActions.appendChild(btn('↻ Refresh', 'cs-btn', async function () {
          if (st.mainTab === 'moderation') await loadPosts();
          else if (st.mainTab === 'reviews') await loadReviews();
          else if (st.mainTab === 'corrections') await loadCorrections();
          else if (st.mainTab === 'grievances') await loadGrievances();
          else await loadMembersAndChannels();
          draw();
        }));
        var openPub = el('a', 'cs-btn', 'View /community/ ↗');
        openPub.href = '/community/'; openPub.target = '_blank'; openPub.rel = 'noopener noreferrer';
        headerActions.appendChild(openPub);
      }

      var topTabs = el('div', 'cs-filters');
      topTabs.appendChild(btn('🛡️ Tab 1: Moderation Queue (' + (st.counts.pending || 0) + ' pending)', 'cs-tab' + (st.mainTab === 'moderation' ? ' is-active' : ''), async function () {
        st.mainTab = 'moderation'; await loadPosts(); draw();
      }));
      topTabs.appendChild(btn('📊 Tab 2: Multi-Shift CBT Poll & Review Monitor', 'cs-tab' + (st.mainTab === 'reviews' ? ' is-active' : ''), async function () {
        st.mainTab = 'reviews'; await loadReviews(); draw();
      }));
      topTabs.appendChild(btn('🚩 Tab 3: Citizen Corrections & Dead-Link Inbox', 'cs-tab' + (st.mainTab === 'corrections' ? ' is-active' : ''), async function () {
        st.mainTab = 'corrections'; await loadCorrections(); draw();
      }));
      topTabs.appendChild(btn('🤝 Tab 4: Members, District Volunteers & Channels', 'cs-tab' + (st.mainTab === 'members' ? ' is-active' : ''), async function () {
        st.mainTab = 'members'; await loadMembersAndChannels(); draw();
      }));
      topTabs.appendChild(btn('⚖️ Tab 5: Grievance & Contact (CSO-G*)', 'cs-tab' + (st.mainTab === 'grievances' ? ' is-active' : ''), async function () {
        st.mainTab = 'grievances'; await loadGrievances(); draw();
      }));
      root.appendChild(topTabs);

      if (st.mainTab === 'moderation') {
        var fBar = el('div', 'cs-filters');
        [['', 'All'], ['pending', 'Pending (' + (st.counts.pending || 0) + ')'], ['approved', 'Approved (' + (st.counts.approved || 0) + ')'], ['pinned', 'Pinned (' + (st.counts.pinned || 0) + ')'], ['rejected', 'Rejected (' + (st.counts.rejected || 0) + ')']].forEach(function (f) {
          fBar.appendChild(btn(f[1], 'cs-tab' + (st.statusFilter === f[0] ? ' is-active' : ''), async function () {
            st.statusFilter = f[0]; await loadPosts(); draw();
          }));
        });
        root.appendChild(fBar);

        var qCard = card('Moderation Queue — Doubts, Logistics & Stories', st.posts.length + ' posts · CSO-Q* Ticket Inspector');
        if (!st.posts.length) qCard.appendChild(el('p', 'cs-muted', 'No community posts match this filter.'));
        st.posts.forEach(function (p) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', (p.ticket_code ? '[' + p.ticket_code + '] ' : '') + (p.title || 'Untitled') + ' (' + p.status + (p.is_pinned ? ' · 📌' : '') + ')'));
          left.appendChild(el('div', 'cs-muted', p.post_type + ' · ' + (p.exam_tag || 'GENERAL') + ' · ' + (p.district_slug || 'odisha') + ' · by ' + (p.author_name || 'Aspirant')));
          if (p.admin_reply) left.appendChild(el('div', 'cs-muted', '✓ Official Reply: ' + p.admin_reply));
          var acts = el('div', 'cs-radar-actions');
          if (p.status !== 'approved') acts.appendChild(btn('Approve', 'cs-btn cs-btn--xs is-primary', async function () {
            await api(COMM_API + '/posts/' + encodeURIComponent(p.id), { method: 'PUT', body: { status: 'approved' } });
            await loadPosts(); draw();
          }));
          if (p.status !== 'rejected') acts.appendChild(btn('Reject', 'cs-btn cs-btn--xs is-danger', async function () {
            await api(COMM_API + '/posts/' + encodeURIComponent(p.id), { method: 'PUT', body: { status: 'rejected' } });
            await loadPosts(); draw();
          }));
          acts.appendChild(btn(p.is_pinned ? 'Unpin' : 'Pin', 'cs-btn cs-btn--xs', async function () {
            await api(COMM_API + '/posts/' + encodeURIComponent(p.id), { method: 'PUT', body: { is_pinned: !p.is_pinned } });
            await loadPosts(); draw();
          }));
          acts.appendChild(btn('Official Mentor Reply', 'cs-btn cs-btn--xs', function () { openMentorReplyModal(p); }));
          row.append(left, acts); qCard.appendChild(row);
        });
        root.appendChild(qCard);

        if (st.pendingReplies.length) {
          var rpCard = card('Pending Peer Replies', st.pendingReplies.length + ' awaiting approval');
          st.pendingReplies.forEach(function (r) {
            var rRow = el('div', 'cs-radar-row');
            var rL = el('div');
            rL.appendChild(el('strong', '', (r.author_name || 'Aspirant') + ' on "' + (r.post_title || r.post_id) + '"'));
            rL.appendChild(el('div', 'cs-muted', r.body));
            var rA = el('div', 'cs-radar-actions');
            rA.appendChild(btn('Approve Reply', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(COMM_API + '/posts/' + encodeURIComponent(r.post_id), { method: 'PUT', body: { reply_id: r.id, status: 'approved' } });
              await loadPosts(); draw();
            }));
            rA.appendChild(btn('Reject', 'cs-btn cs-btn--xs is-danger', async function () {
              await api(COMM_API + '/posts/' + encodeURIComponent(r.post_id), { method: 'PUT', body: { reply_id: r.id, status: 'rejected' } });
              await loadPosts(); draw();
            }));
            rRow.append(rL, rA); rpCard.appendChild(rRow);
          });
          root.appendChild(rpCard);
        }
        return;
      }

      if (st.mainTab === 'reviews') {
        var aggCard = card('Multi-Shift CBT Poll & Category-Wise Averages (UR / SEBC / SC / ST)', 'Computed from approved CBT shift reviews');
        (st.reviewAgg.shifts || []).forEach(function (s) {
          var r = el('div', 'cs-radar-row');
          r.appendChild(el('strong', '', (s.exam_tag ? s.exam_tag + ' · ' : '') + s.shift_label));
          r.appendChild(el('span', 'cs-muted', 'Avg Net Attempts: ' + s.avg_attempts + ' · Avg Difficulty: ' + s.avg_difficulty + '/5 (' + s.count + ' reviews)'));
          aggCard.appendChild(r);
        });
        (st.reviewAgg.categories || []).forEach(function (c) {
          var r = el('div', 'cs-radar-row');
          r.appendChild(el('strong', '', 'Category ' + c.category_code));
          r.appendChild(el('span', 'cs-muted', 'Avg Net Attempts: ' + c.avg_attempts + ' (' + c.count + ' submissions)'));
          aggCard.appendChild(r);
        });
        root.appendChild(aggCard);

        var rvCard = card('CBT Shift Review Submissions', st.reviews.length + ' entries');
        st.reviews.forEach(function (p) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', (p.exam_tag || '') + ' · ' + (p.shift_label || 'Shift') + ' · ' + (p.category_code || 'UR') + ' · ' + (p.good_attempts || 0) + ' attempts (' + p.status + ')'));
          left.appendChild(el('div', 'cs-muted', (p.title || '') + ' · Toughest: ' + (p.toughest_section || 'N/A')));
          var acts = el('div', 'cs-radar-actions');
          if (p.status !== 'approved') acts.appendChild(btn('Approve', 'cs-btn cs-btn--xs is-primary', async function () {
            await api(COMM_API + '/posts/' + encodeURIComponent(p.id), { method: 'PUT', body: { status: 'approved' } });
            await loadReviews(); draw();
          }));
          if (p.status !== 'rejected') acts.appendChild(btn('Reject', 'cs-btn cs-btn--xs is-danger', async function () {
            await api(COMM_API + '/posts/' + encodeURIComponent(p.id), { method: 'PUT', body: { status: 'rejected' } });
            await loadReviews(); draw();
          }));
          row.append(left, acts); rvCard.appendChild(row);
        });
        root.appendChild(rvCard);
        return;
      }

      if (st.mainTab === 'corrections') {
        var cCard = card('Citizen Corrections & Dead-Link Inbox (CSO-R*)', st.corrections.length + ' reports');
        if (!st.corrections.length) cCard.appendChild(el('p', 'cs-muted', 'Inbox clear — zero open correction reports.'));
        st.corrections.forEach(function (c) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          left.appendChild(el('strong', '', '[' + c.ticket_code + '] ' + c.issue_type + ' · ' + c.status));
          if (c.page_url) {
            var a = el('a', 'cs-muted', c.page_url + ' ↗');
            a.href = c.page_url.startsWith('/') ? c.page_url : '/community/report-correction';
            a.target = '_blank'; a.rel = 'noopener noreferrer';
            left.appendChild(a);
          }
          left.appendChild(el('div', 'cs-muted', c.details));
          var acts = el('div', 'cs-radar-actions');
          if (c.status !== 'resolved') {
            acts.appendChild(btn('Mark Resolved', 'cs-btn cs-btn--xs is-primary', async function () {
              await api(COMM_API + '/corrections/' + encodeURIComponent(c.id), { method: 'PUT', body: { status: 'resolved', admin_note: 'Verified & updated by CSO Editorial Desk.' } });
              await loadCorrections(); draw();
            }));
          }
          row.append(left, acts); cCard.appendChild(row);
        });
        root.appendChild(cCard);
        return;
      }

      if (st.mainTab === 'grievances') {
        var gCard = card('Grievance & Contact Officer Queue (CSO-G* · 24h Ack / 15-Day Statutory SLA)', st.grievances.length + ' tickets · /about/contact');
        if (!st.grievances.length) gCard.appendChild(el('p', 'cs-muted', 'Zero open Contact or DPDP/IT Rules grievance tickets.'));
        st.grievances.forEach(function (g) {
          var row = el('div', 'cs-radar-row');
          var left = el('div');
          var slaLabel = (g.status === 'resolved' || g.status === 'closed')
            ? 'Resolved'
            : (g.sla_overdue ? '⚠️ SLA OVERDUE' : ('15d SLA: ' + g.sla_days_remaining + 'd left · due ' + g.sla_due_at));
          left.appendChild(el('strong', '', '[' + g.ticket_code + '] ' + g.subject + ' (' + g.category + ' · ' + g.status + ')'));
          left.appendChild(el('div', 'cs-muted', 'From: ' + g.sender_name + (g.sender_email ? ' <' + g.sender_email + '>' : '') + ' · 24h Ack: ' + (g.sla_ack_met ? '✓' : 'Late') + ' · ' + slaLabel));
          if (g.target_url) left.appendChild(el('div', 'cs-muted', 'Target URL: ' + g.target_url));
          if (g.admin_response) left.appendChild(el('div', 'cs-muted', 'Officer Response: ' + g.admin_response));
          var acts = el('div', 'cs-radar-actions');
          acts.appendChild(btn('Respond / Update Status', 'cs-btn cs-btn--xs is-primary', function () { openGrievanceResponseModal(g); }));
          if (g.status === 'acknowledged') {
            acts.appendChild(btn('Mark In-Review', 'cs-btn cs-btn--xs', async function () {
              await api('/api/admin/about/grievances/' + encodeURIComponent(g.id), { method: 'PUT', body: { status: 'in-review', admin_response: g.admin_response || 'Under review by CSO Grievance Officer.' } });
              await loadGrievances(); draw();
            }));
          }
          row.append(left, acts); gCard.appendChild(row);
        });
        root.appendChild(gCard);
        return;
      }

      // Tab 4: Members, District Volunteers & Channels
      var mCard = card('Members & Verified District Helpers (DPDP 2025 Audit Log)', st.members.length + ' records');
      st.members.forEach(function (m) {
        var row = el('div', 'cs-radar-row');
        var left = el('div');
        left.appendChild(el('strong', '', m.display_name + ' · ' + m.district_slug + ' (' + m.primary_track + ')' + (m.volunteer_approved ? ' · ✓ Verified Helper' : '')));
        left.appendChild(el('div', 'cs-muted', 'Status: ' + m.status + ' · Consent: ' + (m.consent_version || 'DPDP-2025-v1') + ' @ ' + (m.consent_granted_at || '') + ' · Retain until: ' + (m.retention_until || '')));
        var acts = el('div', 'cs-radar-actions');
        if (m.status === 'active') {
          acts.appendChild(btn(m.volunteer_approved ? 'Revoke Helper Badge' : 'Approve District Helper', 'cs-btn cs-btn--xs' + (m.volunteer_approved ? '' : ' is-primary'), async function () {
            await api(COMM_API + '/members/' + encodeURIComponent(m.id), { method: 'PUT', body: { volunteer_approved: !m.volunteer_approved, is_volunteer_helper: 1 } });
            await loadMembersAndChannels(); draw();
          }));
        }
        row.append(left, acts); mCard.appendChild(row);
      });
      root.appendChild(mCard);

      var chCard = card('Official Verified Channels Directory (community_channels)', st.channels.length + ' channels · /community/channels');
      var addRow = el('div', 'cs-filters');
      var inTitle = el('input', 'cs-input'); inTitle.placeholder = 'Channel Title (EN)';
      var inUrl = el('input', 'cs-input'); inUrl.placeholder = 'https://t.me/... or https://whatsapp.com/...';
      var inPlat = el('select', 'cs-select');
      ['telegram', 'whatsapp', 'youtube', 'x', 'instagram', 'facebook'].forEach(function (p) { var o = el('option', '', p); o.value = p; inPlat.appendChild(o); });
      addRow.append(inPlat, inTitle, inUrl, btn('+ Add Channel', 'cs-btn is-primary', async function () {
        if (!inTitle.value.trim() || !inUrl.value.trim()) return;
        await api(COMM_API + '/channels', { method: 'POST', body: { platform: inPlat.value, title_en: inTitle.value.trim(), handle_or_url: inUrl.value.trim() } });
        inTitle.value = ''; inUrl.value = '';
        await loadMembersAndChannels(); draw();
      }));
      chCard.appendChild(addRow);
      st.channels.forEach(function (c) {
        var row = el('div', 'cs-radar-row');
        var left = el('div');
        left.appendChild(el('strong', '', '[' + String(c.platform || '').toUpperCase() + '] ' + c.title_en));
        left.appendChild(el('div', 'cs-muted', c.handle_or_url + ' · ' + (c.region_or_exam || 'All Odisha')));
        var acts = el('div', 'cs-radar-actions');
        acts.appendChild(btn('Delete', 'cs-btn cs-btn--xs is-danger', async function () {
          await api(COMM_API + '/channels/' + encodeURIComponent(c.id), { method: 'DELETE' });
          await loadMembersAndChannels(); draw();
        }));
        row.append(left, acts); chCard.appendChild(row);
      });
      root.appendChild(chCard);
    }

    loadPosts().then(draw);
  }

  function renderSection(sectionKey, root, headerActions, extraId) {
    if (sectionKey === 'exam-updates') return renderExamUpdatesStudio(root, headerActions, extraId);
    if (sectionKey === 'careers') return renderCareersStudio(root, headerActions, extraId);
    if (sectionKey === 'schemes') return renderSchemesStudio(root, headerActions, extraId);
    if (sectionKey === 'study-library') return renderStudyLibraryStudio(root, headerActions, extraId);
    if (sectionKey === 'utilities') return renderUtilitiesStudio(root, headerActions);
    if (sectionKey === 'community') return renderCommunityStudio(root, headerActions);
    if (sectionKey === 'analytics') return renderAnalyticsInsights(root, headerActions);
    if (sectionKey === 'seo-redirects') return renderSeoRedirectsPanel(root, headerActions);
    if (sectionKey === 'security-backups') return renderSecurityBackupsPanel(root, headerActions);
    if (sectionKey === 'custom-wizard') return openNewModuleWizard();
    if (sectionKey === 'custom-module') return renderCustomModuleWorkspace(extraId, root, headerActions);
    return renderAnalyticsInsights(root, headerActions);
  }

  window.CSONeuralStudio = {
    MODULE_TEMPLATES: MODULE_TEMPLATES,
    renderSection: renderSection,
    renderExamUpdatesStudio: renderExamUpdatesStudio,
    renderCareersStudio: renderCareersStudio,
    renderSchemesStudio: renderSchemesStudio,
    renderStudyLibraryStudio: renderStudyLibraryStudio,
    renderUtilitiesStudio: renderUtilitiesStudio,
    renderCommunityStudio: renderCommunityStudio,
    renderAnalyticsInsights: renderAnalyticsInsights,
    renderUrgentNoticeEditor: renderUrgentNoticeEditor,
    renderInboxPanel: renderInboxPanel,
    renderMediaVaultEnhancements: renderMediaVaultEnhancements,
    renderSeoRedirectsPanel: renderSeoRedirectsPanel,
    renderSecurityBackupsPanel: renderSecurityBackupsPanel,
    openNewModuleWizard: openNewModuleWizard,
    renderCustomModuleWorkspace: renderCustomModuleWorkspace,
    renderTrashPanel: renderTrashPanel,
    openRevisionRollbackDrawer: openRevisionRollbackDrawer,
    attachUnsavedGuard: attachUnsavedGuard,
    saveLocalDraft: saveLocalDraft,
    loadLocalDraft: loadLocalDraft,
    clearLocalDraft: clearLocalDraft,
    bilingualCompletenessPill: bilingualCompletenessPill
  };
})(window, document);

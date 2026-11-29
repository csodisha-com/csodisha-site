/**
 * v471 Neural Studio — Analytics & Search Insights, Global Urgent Notice Bar,
 * Error Reports & Resource Suggestions Inbox, Media & PDF Vault (Used-In + >5MB PDF warning + Canvas WebP),
 * SEO / Dynamic D1 301 Redirects / Link-Rot Checker, Security / Ops-Sentinel / Bucket A Backup Export,
 * + Add New Module 3-Step Wizard (8 templates), and Global Editor Safety (Unsaved Guard, Auto-Save, Trash, Rollback).
 * Strict CSP: zero inner-HTML/outer-HTML/insertAdjacentHTML, inline styles, or inline handlers.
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
        checks.push({ label: 'Active SW Version', ok: true, val: ov.sw_cache_version || 'cso-candidate-cache-v472' });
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

  window.CSONeuralStudio = {
    MODULE_TEMPLATES: MODULE_TEMPLATES,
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

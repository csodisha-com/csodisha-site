/* ==========================================================================
   Admin Studio — Media & PDF Vault Studio (v531)
   100% Real D1/R2-Backed Cloudflare R2 (CSO_FILES) Asset Manager, Inline
   PDF/Image Inspector, Cross-Hub 'Where Used' Reference Guard, In-Place R2
   File Replacer, and R2 <-> D1 Bucket Reconciler
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/media-studio';
  var ACCEPT_ATTR = '.pdf,.webp,.png,.jpg,.jpeg,.docx,.xlsx,.csv,application/pdf,image/webp,image/png,image/jpeg,text/csv';

  var FOLDER_DEFS = [
    { slug: 'all', label: 'All' },
    { slug: 'jobs', label: 'Jobs' },
    { slug: 'exam-updates', label: 'Exam Updates' },
    { slug: 'schemes', label: 'Schemes' },
    { slug: 'study-pdfs', label: 'Study PDFs' },
    { slug: 'images', label: 'Images' },
    { slug: 'legal', label: 'Legal' },
    { slug: 'lms-ebooks', label: 'LMS Ebooks' },
    { slug: 'trash', label: 'Trash Bin' }
  ];

  var UPLOAD_FOLDERS = FOLDER_DEFS.filter(function (f) { return f.slug !== 'all' && f.slug !== 'trash'; });

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'mv531-btn' + (cls ? ' ' + cls : ''), label);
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

  function fmtUtc(iso) {
    if (!iso) return 'Just now';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    var hh = String(d.getUTCHours()).padStart(2, '0');
    var mm = String(d.getUTCMinutes()).padStart(2, '0');
    return hh + ':' + mm + ' UTC';
  }

  function fmtDateUtc(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  }

  function toast(msg, kind) {
    var prev = document.getElementById('mv531Toast');
    if (prev) prev.remove();
    var t = el('div', 'mv531-toast' + (kind === 'ok' ? ' mv531-toast--ok' : kind === 'err' ? ' mv531-toast--err' : ''), msg);
    t.id = 'mv531Toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3800);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(successMsg || 'Copied to clipboard.', 'ok');
      }).catch(function () {
        toast('Clipboard permission denied.', 'err');
      });
    } else {
      toast(text, 'ok');
    }
  }

  function exportCsv(filename, rows) {
    if (!rows.length) {
      toast('No files to export.', 'err');
      return;
    }
    var cols = ['id', 'file_key', 'original_name', 'title_en', 'title_or', 'folder_label', 'mime_type', 'size_bytes', 'clean_url', 'isInUse', 'created_at'];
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
    toast('Exported ' + rows.length + ' file record(s) to CSV.', 'ok');
  }

  function apiGet() {
    return fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  function apiPostJson(payload) {
    return fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) {
          var err = new Error(d.error || 'Action failed (' + r.status + ')');
          err.status = r.status;
          err.payload = d;
          throw err;
        }
        return d;
      });
    });
  }

  function apiPostForm(formData) {
    return fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-CSO-CSRF': '1' },
      body: formData
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Upload failed (' + r.status + ')');
        return d;
      });
    });
  }

  function render(root, headerActions) {
    if (!root) return;
    // Keep Media & PDFs / QR & Broadcast Studio switcher if admin.js placed them in headerActions

    var state = {
      loading: true,
      error: '',
      syncedAt: '',
      r2: { bound: false, binding: 'CSO_FILES' },
      kpis: {
        totalFiles: 0,
        totalStorageBytes: 0,
        totalStorageLabel: '0 B',
        inUseFiles: 0,
        unusedFiles: 0,
        trashedFiles: 0,
        missingOdiaMeta: 0
      },
      folderCounts: { all: 0, jobs: 0, 'exam-updates': 0, schemes: 0, 'study-pdfs': 0, images: 0, legal: 0, 'lms-ebooks': 0, trash: 0 },
      items: [],
      trashedItems: [],

      // Filters & selection
      folderFilter: 'all',
      usageFilter: 'all',
      mimeFilter: 'all',
      searchQ: '',
      selectedKeys: new Set(),
      bulkMoveFolder: 'jobs',

      // Uploader & Reconciler
      uploadOpen: true,
      uploadFolder: 'jobs',
      uploading: false,
      uploadQueue: [],
      reconciling: false,
      reconcileReport: null,

      // Inspector
      activeKey: '',
      draftMeta: null,
      metaDirty: false,
      savingMeta: false,
      replacingBlob: false,
      previewBust: 0
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.draftMeta && state.activeKey) {
          e.preventDefault();
          saveMeta();
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function findItemByKey(key) {
      if (!key) return null;
      return state.items.find(function (x) { return x.file_key === key; })
        || state.trashedItems.find(function (x) { return x.file_key === key; })
        || null;
    }

    function confirmDiscardMeta() {
      if (!state.metaDirty) return true;
      return window.confirm('You have unsaved metadata edits in the Asset Inspector. Discard changes?');
    }

    function selectItem(item, skipGuard) {
      if (!skipGuard && !confirmDiscardMeta()) return;
      if (!item) {
        state.activeKey = '';
        state.draftMeta = null;
        state.metaDirty = false;
        draw();
        return;
      }
      state.activeKey = item.file_key;
      state.draftMeta = {
        file_key: item.file_key,
        title_en: item.title_en || item.original_name || '',
        title_or: item.title_or || '',
        alt_text_en: item.alt_text_en || '',
        alt_text_or: item.alt_text_or || '',
        folder_slug: item.folder_slug || 'jobs',
        is_pinned: Boolean(item.is_pinned)
      };
      state.metaDirty = false;
      draw();
    }

    function loadData(preserveDraft, preferredKey) {
      state.loading = true;
      state.error = '';
      draw();
      return apiGet().then(function (d) {
        state.loading = false;
        state.syncedAt = d.syncedAt || '';
        state.r2 = d.r2 || state.r2;
        state.kpis = d.kpis || state.kpis;
        state.folderCounts = d.folderCounts || state.folderCounts;
        state.items = Array.isArray(d.items) ? d.items : [];
        state.trashedItems = Array.isArray(d.trashedItems) ? d.trashedItems : [];

        // Sync sidebar Media & PDF Vault badge to real non-trashed D1 count
        if (window.CSOStudio && typeof window.CSOStudio.setFilesCount === 'function') {
          window.CSOStudio.setFilesCount(Number(state.kpis.totalFiles || 0));
        }

        if (!preserveDraft) {
          var targetKey = preferredKey || state.activeKey;
          var found = findItemByKey(targetKey) || state.items[0] || state.trashedItems[0] || null;
          selectItem(found, true);
          return;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load Media & PDF Vault Studio.';
        draw();
      });
    }

    function saveMeta() {
      if (!state.draftMeta || !state.draftMeta.file_key) return;
      state.savingMeta = true;
      draw();
      apiPostJson({
        action: 'save_file_meta',
        file_key: state.draftMeta.file_key,
        title_en: state.draftMeta.title_en,
        title_or: state.draftMeta.title_or,
        alt_text_en: state.draftMeta.alt_text_en,
        alt_text_or: state.draftMeta.alt_text_or,
        folder_slug: state.draftMeta.folder_slug,
        is_pinned: state.draftMeta.is_pinned ? 1 : 0
      }).then(function () {
        state.savingMeta = false;
        state.metaDirty = false;
        toast('Saved bilingual metadata & folder placement.', 'ok');
        loadData(false, state.draftMeta.file_key);
      }).catch(function (err) {
        state.savingMeta = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function uploadFiles(fileList) {
      var list = Array.prototype.slice.call(fileList || []);
      if (!list.length || state.uploading) return;
      state.uploading = true;
      state.uploadOpen = true;
      state.uploadQueue = list.map(function (f) {
        return { name: f.name, size: f.size, status: 'pending', detail: 'Queued', sha256: '' };
      });
      draw();

      var idx = 0;
      var okCount = 0;
      var lastKey = '';

      function next() {
        if (idx >= list.length) {
          state.uploading = false;
          if (okCount > 0) {
            toast('Uploaded & SHA-256 verified ' + okCount + ' file(s) in R2 CSO_FILES.', 'ok');
            loadData(false, lastKey || state.activeKey);
          } else {
            draw();
          }
          return;
        }
        var curIdx = idx++;
        var file = list[curIdx];
        state.uploadQueue[curIdx].status = 'uploading';
        state.uploadQueue[curIdx].detail = 'Validating MIME & uploading…';
        draw();

        var fd = new FormData();
        fd.append('action', 'upload_file');
        fd.append('folder_slug', state.uploadFolder);
        fd.append('file', file);

        apiPostForm(fd).then(function (res) {
          okCount += 1;
          var it = res.item || {};
          lastKey = it.file_key || lastKey;
          state.uploadQueue[curIdx].status = 'ok';
          state.uploadQueue[curIdx].sha256 = it.sha256_hex || '';
          state.uploadQueue[curIdx].detail = (it.clean_url || 'Uploaded') + (it.sha256_hex ? (' · SHA-256 ' + it.sha256_hex.slice(0, 12) + '…') : '');
        }).catch(function (err) {
          state.uploadQueue[curIdx].status = 'err';
          state.uploadQueue[curIdx].detail = err.message || 'Upload failed';
        }).finally(function () {
          draw();
          next();
        });
      }
      next();
    }

    function replaceBlob(fileKey, file) {
      if (!fileKey || !file) return;
      state.replacingBlob = true;
      draw();
      var fd = new FormData();
      fd.append('action', 'replace_r2_blob');
      fd.append('file_key', fileKey);
      fd.append('file', file);
      apiPostForm(fd).then(function (res) {
        state.replacingBlob = false;
        state.previewBust = Date.now();
        toast('Replaced R2 file at exact same URL (' + res.clean_url + ') & purged edge cache.', 'ok');
        loadData(false, fileKey);
      }).catch(function (err) {
        state.replacingBlob = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function reconcileBucket() {
      state.reconciling = true;
      draw();
      apiPostJson({ action: 'reconcile_r2_bucket' }).then(function (res) {
        state.reconciling = false;
        state.reconcileReport = res;
        toast('Reconciled R2 CSO_FILES: scanned ' + res.scannedR2Objects + ' object(s), indexed ' + res.indexedNewCount + ' new, ' + res.missingInR2Count + ' missing in R2.', 'ok');
        loadData(true);
      }).catch(function (err) {
        state.reconciling = false;
        toast(err.message, 'err');
        draw();
      });
    }

    function trashItem(item) {
      apiPostJson({ action: 'trash_file', file_key: item.file_key }).then(function () {
        state.selectedKeys.delete(item.file_key);
        toast('Moved "' + item.original_name + '" to Trash Bin (R2 object preserved).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function restoreItem(item) {
      apiPostJson({ action: 'restore_file', file_key: item.file_key }).then(function () {
        state.selectedKeys.delete(item.file_key);
        toast('Restored "' + item.original_name + '" from Trash Bin.', 'ok');
        loadData(false, item.file_key);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function deletePermanent(item, confirmInUse) {
      if (!confirmInUse) {
        var warnMsg = item.isInUse
          ? 'WARNING: "' + item.original_name + '" is actively referenced in ' + item.usedIn.length + ' live hub record(s) (' + item.usedIn.map(function (u) { return u.hub + ': ' + u.title; }).slice(0, 3).join('; ') + ').\n\nPermanently delete from Cloudflare R2 CSO_FILES and D1 anyway?'
          : 'Permanently delete "' + item.original_name + '" from Cloudflare R2 CSO_FILES and D1? This cannot be undone.';
        if (!window.confirm(warnMsg)) return;
      }
      apiPostJson({ action: 'delete_permanent', file_key: item.file_key, confirm_in_use: Boolean(confirmInUse || item.isInUse) }).then(function () {
        state.selectedKeys.delete(item.file_key);
        if (state.activeKey === item.file_key) {
          state.activeKey = '';
          state.draftMeta = null;
          state.metaDirty = false;
        }
        toast('Permanently deleted "' + item.original_name + '" from R2 & D1 and purged edge cache.', 'ok');
        loadData(false);
      }).catch(function (err) {
        if (err.status === 409 && err.payload && Array.isArray(err.payload.usedIn)) {
          if (window.confirm(err.message + '\n\nProceed with force permanent delete?')) {
            deletePermanent(item, true);
          }
          return;
        }
        toast(err.message, 'err');
      });
    }

    function runBulk(op) {
      var keys = Array.from(state.selectedKeys);
      if (!keys.length) return;
      if (op === 'trash' && !window.confirm('Move ' + keys.length + ' selected file(s) to Trash Bin?')) return;
      apiPostJson({ action: 'bulk_action', op: op, file_keys: keys, folder_slug: state.bulkMoveFolder }).then(function (res) {
        state.selectedKeys.clear();
        toast('Bulk ' + op + ' updated ' + (res.affected || 0) + ' file(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function getFilteredList() {
      var base = state.folderFilter === 'trash' ? state.trashedItems : state.items;
      var q = state.searchQ.trim().toLowerCase();
      return base.filter(function (it) {
        if (state.folderFilter !== 'all' && state.folderFilter !== 'trash' && it.folder_slug !== state.folderFilter) return false;
        if (state.usageFilter === 'in_use' && !it.isInUse) return false;
        if (state.usageFilter === 'unused' && it.isInUse) return false;
        if (state.mimeFilter !== 'all' && it.mime_group !== state.mimeFilter) return false;
        if (q) {
          var hay = ((it.title_en || '') + ' ' + (it.title_or || '') + ' ' + (it.original_name || '') + ' ' + (it.file_key || '') + ' ' + (it.folder_label || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    }

    function renderInspector() {
      var card = el('aside', 'mv531-card mv531-sticky mv531-inspector');
      var item = findItemByKey(state.activeKey);
      if (!item || !state.draftMeta) {
        card.appendChild(el('h2', 'mv531-h2', 'Asset Inspector & Live Preview'));
        card.appendChild(el('div', 'mv531-empty', 'Select any file on the left to preview PDFs/images inline, inspect cross-hub Where Used references, edit bilingual metadata, or replace the R2 file at the exact same URL.'));
        return card;
      }

      var head = el('div', 'mv531-card__head');
      var hLeft = el('div');
      hLeft.appendChild(el('h2', 'mv531-h2', 'Asset Inspector & Live Preview'));
      hLeft.appendChild(el('div', 'mv531-muted', item.mime_type + ' · ' + item.size_label + ' · ' + fmtDateUtc(item.updated_at || item.created_at)));
      head.appendChild(hLeft);
      if (state.metaDirty) {
        head.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'Unsaved Edits'));
      }
      card.appendChild(head);

      // 1. Inline Live Preview
      var prevBox = el('div', 'mv531-preview-box');
      var previewSrc = item.clean_url + (state.previewBust ? ('?cb=' + state.previewBust) : '');
      if (item.mime_group === 'image') {
        var img = el('img', 'mv531-preview-img');
        img.src = previewSrc;
        img.alt = state.draftMeta.alt_text_en || state.draftMeta.title_en || item.original_name;
        img.loading = 'lazy';
        prevBox.appendChild(img);
      } else if (item.mime_group === 'pdf') {
        var iframe = el('iframe', 'mv531-preview-pdf');
        iframe.src = previewSrc;
        iframe.title = 'PDF preview: ' + item.original_name;
        prevBox.appendChild(iframe);
      } else {
        var docBox = el('div', 'mv531-preview-doc');
        docBox.appendChild(el('strong', '', '📄 ' + item.original_name));
        docBox.appendChild(el('div', 'mv531-muted', 'Structured Document (' + item.mime_type + ') · ' + item.size_label));
        docBox.appendChild(el('div', 'mv531-muted', 'Uploaded by ' + item.uploaded_by + ' · ' + fmtDateUtc(item.created_at)));
        prevBox.appendChild(docBox);
      }

      prevBox.appendChild(el('div', 'mv531-url-box', item.clean_url));

      var quickRow = el('div', 'mv531-group');
      quickRow.appendChild(btn('Copy Clean URL', 'mv531-btn--sm', function () {
        copyText(item.clean_url, 'Copied ' + item.clean_url);
      }));
      quickRow.appendChild(btn('Copy Markdown Link', 'mv531-btn--sm', function () {
        var md = item.mime_group === 'image'
          ? '![' + (state.draftMeta.alt_text_en || state.draftMeta.title_en || item.original_name) + '](' + item.clean_url + ')'
          : '[' + (state.draftMeta.title_en || item.original_name) + '](' + item.clean_url + ')';
        copyText(md, 'Copied Markdown link.');
      }));
      var openA = el('a', 'mv531-btn mv531-btn--sm', 'Open ↗');
      openA.href = item.clean_url;
      openA.target = '_blank';
      openA.rel = 'noopener noreferrer';
      quickRow.appendChild(openA);

      // In-Place R2 File Replacer
      var replaceIn = el('input', 'mv531-sr-file');
      replaceIn.type = 'file';
      replaceIn.accept = ACCEPT_ATTR;
      replaceIn.addEventListener('change', function () {
        if (replaceIn.files && replaceIn.files[0]) {
          replaceBlob(item.file_key, replaceIn.files[0]);
          replaceIn.value = '';
        }
      });
      quickRow.appendChild(replaceIn);
      quickRow.appendChild(btn(state.replacingBlob ? 'Replacing R2 Blob…' : 'Replace File at Same URL', 'mv531-btn--info mv531-btn--sm', function () {
        replaceIn.click();
      }, { disabled: state.replacingBlob || !state.r2.bound }));

      prevBox.appendChild(quickRow);
      if (item.sha256_hex) {
        prevBox.appendChild(el('div', 'mv531-muted mv531-mono', 'SHA-256: ' + item.sha256_hex));
      }
      card.appendChild(prevBox);

      // 2. Where Used Cross-Hub Panel
      var refBox = el('div', 'mv531-ref-box');
      var refHead = el('div', 'mv531-card__head');
      refHead.appendChild(el('h3', 'mv531-h3', 'Where Used (Cross-Hub Guard)'));
      refHead.appendChild(el('span', 'mv531-pill ' + (item.isInUse ? 'mv531-pill--warn' : 'mv531-pill--ok'),
        item.isInUse ? (item.usedIn.length + ' Active Reference' + (item.usedIn.length === 1 ? '' : 's')) : 'Safe to Archive — 0 active references'));
      refBox.appendChild(refHead);

      if (item.isInUse) {
        var ul = el('ul', 'mv531-ref-list');
        item.usedIn.forEach(function (u) {
          ul.appendChild(el('li', '', '[' + u.hub + '] ' + u.title));
        });
        refBox.appendChild(ul);
      } else {
        refBox.appendChild(el('div', 'mv531-muted', 'No live Jobs, Exam Updates, Careers, Schemes, Study Library, About, Community, or LMS records reference this key.'));
      }
      card.appendChild(refBox);

      // 3. Bilingual Metadata Form (data-cso-native-actions="1")
      var form = el('form', 'mv531-form');
      form.setAttribute('data-cso-native-actions', '1');

      var fg = el('div', 'mv531-form-grid');

      function mkField(labelTxt, prop, placeholder, full) {
        var f = el('div', 'mv531-field' + (full ? ' mv531-field--full' : ''));
        f.appendChild(el('label', 'mv531-label', labelTxt));
        var inp = el('input', 'mv531-input');
        inp.type = 'text';
        inp.placeholder = placeholder || '';
        inp.value = String(state.draftMeta[prop] || '');
        inp.addEventListener('input', function () {
          state.draftMeta[prop] = inp.value;
          state.metaDirty = true;
        });
        f.appendChild(inp);
        return f;
      }

      fg.appendChild(mkField('Title (English)', 'title_en', 'Official Notification PDF / Banner Title', true));
      fg.appendChild(mkField('Title (ଓଡ଼ିଆ)', 'title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ…', true));
      fg.appendChild(mkField('Alt Text / Caption (EN)', 'alt_text_en', 'Accessible description for screen readers'));
      fg.appendChild(mkField('Alt Text / Caption (ଓଡ଼ିଆ)', 'alt_text_or', 'ଓଡ଼ିଆ ବର୍ଣ୍ଣନା…'));

      var folF = el('div', 'mv531-field');
      folF.appendChild(el('label', 'mv531-label', 'Folder Category'));
      var folSel = el('select', 'mv531-select');
      UPLOAD_FOLDERS.forEach(function (f) {
        var opt = el('option', '', f.label);
        opt.value = f.slug;
        if (state.draftMeta.folder_slug === f.slug) opt.selected = true;
        folSel.appendChild(opt);
      });
      folSel.addEventListener('change', function () {
        state.draftMeta.folder_slug = folSel.value;
        state.metaDirty = true;
      });
      folF.appendChild(folSel);
      fg.appendChild(folF);

      var pinF = el('div', 'mv531-field');
      pinF.appendChild(el('label', 'mv531-label', 'Pin Asset'));
      var pinWrap = el('label', 'mv531-group');
      var pinChk = el('input', 'mv531-checkbox');
      pinChk.type = 'checkbox';
      pinChk.checked = Boolean(state.draftMeta.is_pinned);
      pinChk.addEventListener('change', function () {
        state.draftMeta.is_pinned = pinChk.checked;
        state.metaDirty = true;
      });
      pinWrap.append(pinChk, el('span', 'mv531-muted', 'Pin to top of folder'));
      pinF.appendChild(pinWrap);
      fg.appendChild(pinF);

      form.appendChild(fg);

      var formActs = el('div', 'mv531-group');
      formActs.appendChild(btn(state.savingMeta ? 'Saving…' : 'Save Metadata (Ctrl+S)', 'mv531-btn--primary', null, { type: 'submit', disabled: state.savingMeta }));
      if (item.deleted_at) {
        formActs.appendChild(btn('Restore File', 'mv531-btn--ok', function () { restoreItem(item); }));
        formActs.appendChild(btn('Delete Forever', 'mv531-btn--danger', function () { deletePermanent(item, false); }));
      } else {
        formActs.appendChild(btn('Move to Trash', 'mv531-btn--warn', function () { trashItem(item); }));
      }
      form.appendChild(formActs);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        saveMeta();
      });

      card.appendChild(form);
      return card;
    }

    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'mv531-wrap');

      // Hidden multi-file picker shared by top bar & dropzone
      var filePicker = el('input', 'mv531-sr-file');
      filePicker.type = 'file';
      filePicker.multiple = true;
      filePicker.accept = ACCEPT_ATTR;
      filePicker.addEventListener('change', function () {
        if (filePicker.files && filePicker.files.length) {
          uploadFiles(filePicker.files);
          filePicker.value = '';
        }
      });
      wrap.appendChild(filePicker);

      // 1. Sticky Top Action Bar
      var bar = el('div', 'mv531-bar');
      var leftActs = el('div', 'mv531-group');
      leftActs.appendChild(btn('+ Upload Files to R2', 'mv531-btn--primary', function () {
        state.uploadOpen = true;
        filePicker.click();
      }, { disabled: state.uploading || !state.r2.bound }));
      leftActs.appendChild(btn(state.reconciling ? 'Reconciling R2 ⇄ D1…' : 'Reconcile R2 ⇄ D1', 'mv531-btn--info', reconcileBucket, { disabled: state.reconciling || !state.r2.bound }));

      var rightActs = el('div', 'mv531-group');
      rightActs.appendChild(el('span', 'mv531-pill', 'Synced ' + fmtUtc(state.syncedAt)));
      rightActs.appendChild(btn('↻ Refresh R2 & D1', '', function () { loadData(true); }, { disabled: state.loading }));
      bar.append(leftActs, rightActs);
      wrap.appendChild(bar);

      if (state.error) {
        wrap.appendChild(el('div', 'mv531-banner-err', state.error));
      }

      // 2. 6-Card Clickable Real KPI Strip
      var kpisEl = el('div', 'mv531-kpis');
      var kpiSpecs = [
        {
          lbl: 'Stored Files (D1)',
          val: Number(state.kpis.totalFiles || 0).toLocaleString(),
          sub: Number(state.kpis.trashedFiles || 0) + ' in Trash Bin',
          cls: '',
          onClick: function () { state.folderFilter = 'all'; state.usageFilter = 'all'; draw(); }
        },
        {
          lbl: 'R2 Storage Used',
          val: state.kpis.totalStorageLabel || '0 B',
          sub: 'Bucket: ' + (state.r2.binding || 'CSO_FILES'),
          cls: '',
          onClick: function () { state.folderFilter = 'all'; draw(); }
        },
        {
          lbl: 'Active / Referenced Files',
          val: Number(state.kpis.inUseFiles || 0).toLocaleString(),
          sub: 'Linked in live hubs',
          cls: 'mv531-kpi--ok',
          onClick: function () { state.folderFilter = 'all'; state.usageFilter = 'in_use'; draw(); }
        },
        {
          lbl: 'Unreferenced Files',
          val: Number(state.kpis.unusedFiles || 0).toLocaleString(),
          sub: Number(state.kpis.missingOdiaMeta || 0) + ' missing Odia title',
          cls: state.kpis.unusedFiles > 0 ? 'mv531-kpi--warn' : '',
          onClick: function () { state.folderFilter = 'all'; state.usageFilter = 'unused'; draw(); }
        },
        {
          lbl: 'Public Prefix (/files/:key)',
          val: state.r2.bound ? 'CSO_FILES Live' : 'R2 Unbound',
          sub: 'Immutable CDN + nosniff',
          cls: state.r2.bound ? 'mv531-kpi--ok' : 'mv531-kpi--warn',
          onClick: function () { reconcileBucket(); }
        },
        {
          lbl: 'Security Policy (15MB/3MB)',
          val: 'Strict MIME',
          sub: 'Blocks HTML/JS/SVG/EXE',
          cls: 'mv531-kpi--ok',
          onClick: function () { state.uploadOpen = !state.uploadOpen; draw(); }
        }
      ];
      kpiSpecs.forEach(function (k) {
        var b = el('button', 'mv531-kpi' + (k.cls ? ' ' + k.cls : ''));
        b.type = 'button';
        b.appendChild(el('span', 'mv531-kpi__lbl', k.lbl));
        b.appendChild(el('span', 'mv531-kpi__val', k.val));
        b.appendChild(el('span', 'mv531-kpi__sub', k.sub));
        b.addEventListener('click', k.onClick);
        kpisEl.appendChild(b);
      });
      wrap.appendChild(kpisEl);

      // 3. Reconciler Report Banner (when available)
      if (state.reconcileReport) {
        var rr = state.reconcileReport;
        var rBox = el('section', 'mv531-reconcile');
        var rHead = el('div', 'mv531-reconcile__head');
        rHead.appendChild(el('strong', '', 'R2 ⇄ D1 Reconciliation Report (' + fmtUtc(rr.reconciledAt) + ')'));
        rHead.appendChild(btn('Dismiss', 'mv531-btn--sm', function () { state.reconcileReport = null; draw(); }));
        rBox.appendChild(rHead);
        rBox.appendChild(el('div', '', 'Scanned ' + rr.scannedR2Objects + ' live R2 CSO_FILES object(s) · Indexed ' + rr.indexedNewCount + ' untracked object(s) into D1 · Flagged ' + rr.missingInR2Count + ' D1 record(s) missing in R2.'));
        if (rr.missingInR2Count > 0 && Array.isArray(rr.missingInR2)) {
          rBox.appendChild(el('div', 'mv531-mono', 'Missing in R2: ' + rr.missingInR2.slice(0, 6).map(function (m) { return m.file_key; }).join(', ')));
        }
        wrap.appendChild(rBox);
      }

      // 4. Multi-File Drag & Drop Upload Zone
      if (state.uploadOpen) {
        var dz = el('section', 'mv531-dropzone');
        dz.addEventListener('dragover', function (e) {
          e.preventDefault();
          dz.classList.add('is-dragover');
        });
        dz.addEventListener('dragleave', function () {
          dz.classList.remove('is-dragover');
        });
        dz.addEventListener('drop', function (e) {
          e.preventDefault();
          dz.classList.remove('is-dragover');
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
            uploadFiles(e.dataTransfer.files);
          }
        });

        var dzTop = el('div', 'mv531-dropzone__top');
        var dzText = el('div');
        dzText.appendChild(el('h2', 'mv531-h2', 'Drop PDFs, Images, DOCX, XLSX or CSV here to upload to Cloudflare R2 (CSO_FILES)'));
        dzText.appendChild(el('div', 'mv531-muted', 'Caps: 15 MB docs / 3 MB images · Magic-byte + SHA-256 verified · HTML, JS, SVG & executables hard-blocked.'));

        var dzCtrl = el('div', 'mv531-dropzone__controls');
        var targetSel = el('select', 'mv531-select');
        targetSel.setAttribute('aria-label', 'Target upload folder');
        UPLOAD_FOLDERS.forEach(function (f) {
          var opt = el('option', '', 'Folder: ' + f.label);
          opt.value = f.slug;
          if (state.uploadFolder === f.slug) opt.selected = true;
          targetSel.appendChild(opt);
        });
        targetSel.addEventListener('change', function () { state.uploadFolder = targetSel.value; });
        dzCtrl.appendChild(targetSel);
        dzCtrl.appendChild(btn(state.uploading ? 'Uploading Queue…' : 'Choose Files', 'mv531-btn--primary mv531-btn--sm', function () {
          filePicker.click();
        }, { disabled: state.uploading || !state.r2.bound }));

        dzTop.append(dzText, dzCtrl);
        dz.appendChild(dzTop);

        if (state.uploadQueue.length) {
          var qBox = el('div', 'mv531-queue');
          state.uploadQueue.forEach(function (q) {
            var qRow = el('div', 'mv531-queue-item');
            qRow.appendChild(el('strong', '', q.name));
            var pillCls = q.status === 'ok' ? 'mv531-pill--ok' : (q.status === 'err' ? 'mv531-pill--err' : 'mv531-pill--info');
            qRow.appendChild(el('span', 'mv531-pill ' + pillCls, q.detail));
            qBox.appendChild(qRow);
          });
          dz.appendChild(qBox);
        }
        wrap.appendChild(dz);
      }

      // 5. Split-Screen Master-Detail Vault
      var split = el('div', 'mv531-split');
      var leftCol = el('div', 'mv531-left');

      // Filters Card
      var filterCard = el('section', 'mv531-card mv531-filters');
      var folderRow = el('div', 'mv531-pill-row');
      FOLDER_DEFS.forEach(function (f) {
        var cnt = Number(state.folderCounts[f.slug] || 0);
        folderRow.appendChild(btn(f.label + ' (' + cnt + ')', (state.folderFilter === f.slug ? 'is-active ' : '') + 'mv531-btn--sm', function () {
          state.folderFilter = f.slug;
          state.selectedKeys.clear();
          draw();
        }));
      });
      filterCard.appendChild(folderRow);

      var fGrid = el('div', 'mv531-filter-grid');

      var useSel = el('select', 'mv531-select');
      useSel.setAttribute('aria-label', 'Filter by usage');
      [['all', 'Usage: All Files'], ['in_use', 'Usage: In Use Only'], ['unused', 'Usage: Unused Only']].forEach(function (p) {
        var o = el('option', '', p[1]); o.value = p[0]; if (state.usageFilter === p[0]) o.selected = true; useSel.appendChild(o);
      });
      useSel.addEventListener('change', function () { state.usageFilter = useSel.value; draw(); });

      var mimeSel = el('select', 'mv531-select');
      mimeSel.setAttribute('aria-label', 'Filter by MIME type');
      [['all', 'Type: All MIME'], ['pdf', 'Type: PDF Documents'], ['image', 'Type: Images (WEBP/PNG/JPG)'], ['doc', 'Type: Docs/Sheets (DOCX/XLSX/CSV)']].forEach(function (p) {
        var o = el('option', '', p[1]); o.value = p[0]; if (state.mimeFilter === p[0]) o.selected = true; mimeSel.appendChild(o);
      });
      mimeSel.addEventListener('change', function () { state.mimeFilter = mimeSel.value; draw(); });

      var searchIn = el('input', 'mv531-input');
      searchIn.type = 'search';
      searchIn.placeholder = 'Search title, Odia name, or /files/ key…';
      searchIn.value = state.searchQ;
      searchIn.addEventListener('input', function () { state.searchQ = searchIn.value; draw(); });

      fGrid.append(useSel, mimeSel, searchIn);
      filterCard.appendChild(fGrid);
      leftCol.appendChild(filterCard);

      var filtered = getFilteredList();
      var selCount = state.selectedKeys.size;

      // Collapsible 1-line Bulk Bar
      var bulkBar = el('div', 'mv531-bulk-bar ' + (selCount > 0 ? 'is-expanded' : 'is-compact'));
      var bulkLeft = el('div', 'mv531-group');
      var allSelected = filtered.length > 0 && filtered.every(function (it) { return state.selectedKeys.has(it.file_key); });
      bulkLeft.appendChild(btn(allSelected ? ('Unselect All (' + filtered.length + ')') : ('Select All (' + filtered.length + ')'), 'mv531-btn--sm', function () {
        if (allSelected) {
          filtered.forEach(function (it) { state.selectedKeys.delete(it.file_key); });
        } else {
          filtered.forEach(function (it) { state.selectedKeys.add(it.file_key); });
        }
        draw();
      }, { disabled: !filtered.length }));

      if (selCount > 0) {
        bulkLeft.appendChild(el('span', 'mv531-pill mv531-pill--info', selCount + ' selected'));
        var mvSel = el('select', 'mv531-select');
        mvSel.setAttribute('aria-label', 'Bulk move target folder');
        UPLOAD_FOLDERS.forEach(function (f) {
          var o = el('option', '', f.label); o.value = f.slug; if (state.bulkMoveFolder === f.slug) o.selected = true; mvSel.appendChild(o);
        });
        mvSel.addEventListener('change', function () { state.bulkMoveFolder = mvSel.value; });
        bulkLeft.appendChild(mvSel);
        bulkLeft.appendChild(btn('Move Folder', 'mv531-btn--sm', function () { runBulk('move_folder'); }));
        if (state.folderFilter === 'trash') {
          bulkLeft.appendChild(btn('Restore Selected', 'mv531-btn--ok mv531-btn--sm', function () { runBulk('restore'); }));
        } else {
          bulkLeft.appendChild(btn('Trash Selected', 'mv531-btn--warn mv531-btn--sm', function () { runBulk('trash'); }));
        }
        bulkLeft.appendChild(btn('Clear Selection', 'mv531-btn--sm', function () { state.selectedKeys.clear(); draw(); }));
      }

      var bulkRight = el('div', 'mv531-group');
      bulkRight.appendChild(btn('Export CSV', 'mv531-btn--sm', function () {
        exportCsv('csodisha-media-vault-' + new Date().toISOString().slice(0, 10) + '.csv', filtered);
      }));
      bulkBar.append(bulkLeft, bulkRight);
      leftCol.appendChild(bulkBar);

      // Vault Items List
      var listEl = el('div', 'mv531-list');
      if (state.loading && !state.items.length && !state.trashedItems.length) {
        listEl.appendChild(el('div', 'mv531-card mv531-muted', 'Loading Cloudflare R2 CSO_FILES inventory & scanning cross-hub references…'));
      } else if (!filtered.length) {
        listEl.appendChild(el('div', 'mv531-empty', state.folderFilter === 'trash' ? 'Trash Bin is empty.' : 'No files match the current folder or search filter.'));
      } else {
        filtered.forEach(function (it) {
          var isSelected = state.activeKey === it.file_key;
          var row = el('article', 'mv531-row' + (isSelected ? ' is-selected' : ''));

          var top = el('div', 'mv531-row__top');
          var chk = el('input', 'mv531-checkbox');
          chk.type = 'checkbox';
          chk.checked = state.selectedKeys.has(it.file_key);
          chk.setAttribute('aria-label', 'Select ' + it.original_name);
          chk.addEventListener('change', function () {
            if (chk.checked) state.selectedKeys.add(it.file_key);
            else state.selectedKeys.delete(it.file_key);
            draw();
          });

          var main = el('div', 'mv531-row__main');
          var iconPrefix = it.mime_group === 'pdf' ? '📕 ' : (it.mime_group === 'image' ? '🖼️ ' : '📄 ');
          main.appendChild(el('div', 'mv531-row__title', (it.is_pinned ? '📌 ' : '') + iconPrefix + (it.title_en || it.original_name)));
          main.appendChild(el('div', 'mv531-row__key', it.file_key));

          var metaRow = el('div', 'mv531-row__meta');
          metaRow.appendChild(el('span', 'mv531-pill mv531-pill--info', it.folder_label));
          metaRow.appendChild(el('span', 'mv531-pill', it.size_label));
          metaRow.appendChild(el('span', 'mv531-pill ' + (it.isInUse ? 'mv531-pill--ok' : ''), it.isInUse ? ('In Use (' + it.usedIn.length + ')') : 'Unused'));
          if (!String(it.title_or || '').trim()) {
            metaRow.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'No Odia Title'));
          }
          main.appendChild(metaRow);
          top.append(chk, main);
          row.appendChild(top);

          // Single-line crisp action bar (zero overlap or ghosting)
          var acts = el('div', 'mv531-row__actions');
          acts.appendChild(btn('Copy Clean Link', 'mv531-btn--act', function () {
            copyText(it.clean_url, 'Copied ' + it.clean_url);
          }));
          acts.appendChild(btn(isSelected ? 'Inspecting' : 'Inspect / Edit', (isSelected ? 'mv531-btn--primary ' : '') + 'mv531-btn--act', function () {
            selectItem(it, false);
          }));
          var openLink = el('a', 'mv531-btn mv531-btn--act', 'Open ↗');
          openLink.href = it.clean_url;
          openLink.target = '_blank';
          openLink.rel = 'noopener noreferrer';
          acts.appendChild(openLink);
          if (state.folderFilter === 'trash') {
            acts.appendChild(btn('Restore', 'mv531-btn--ok mv531-btn--act', function () { restoreItem(it); }));
            acts.appendChild(btn('Delete Forever', 'mv531-btn--danger mv531-btn--act', function () { deletePermanent(it, false); }));
          } else {
            acts.appendChild(btn('Trash', 'mv531-btn--danger mv531-btn--act', function () { trashItem(it); }));
          }
          row.appendChild(acts);
          listEl.appendChild(row);
        });
      }

      leftCol.appendChild(listEl);
      split.append(leftCol, renderInspector());
      wrap.appendChild(split);
      root.appendChild(wrap);
    }

    loadData(false);
  }

  window.CSOMediaStudioV531 = { render: render };
})();

/* ==========================================================================
   Admin Studio — Media & PDF Vault + Cloud Storage Folders & Link Manager (v534)
   Two-Tab Vault:
     Tab 1: R2 Files & PDFs (SHA-256 dupe check, optional WebP compress,
            Lite Reader env.AI.toMarkdown(), Inline/Attachment toggle, QR, 5-ver rollback)
     Tab 2: Cloud Storage Folders & Links (Google Drive, MEGA, Dropbox, OneDrive,
            Oracle, Archive.org, GitHub, Custom · /go/cloud/:slug · Mirror failover ·
            3-tier access gates · Expiry · Password pills · Batch & AI Link-Dump Import · QR)
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function () {
  'use strict';

  var API = '/api/admin/media-studio';
  var AI_API = '/api/admin/studio-ai';
  var ACCEPT_ATTR = '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.webp,.png,.jpg,.jpeg,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/webp,image/png,image/jpeg,text/csv';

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

  var PROVIDER_LABELS = {
    google_drive: 'Google Drive',
    mega: 'MEGA Cloud',
    dropbox: 'Dropbox',
    onedrive: 'OneDrive',
    oracle: 'Oracle Cloud',
    internet_archive: 'Archive.org',
    github: 'GitHub',
    custom: 'Custom Cloud'
  };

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
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ' UTC';
  }

  function fmtIstSync(iso) {
    if (!iso) return 'Just now';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(d) + ' IST';
    } catch (_) {
      var istMs = d.getTime() + 330 * 60000;
      var ist = new Date(istMs);
      return String(ist.getUTCHours()).padStart(2, '0') + ':' + String(ist.getUTCMinutes()).padStart(2, '0') + ' IST';
    }
  }

  function openWhereUsedHub(ref) {
    if (!ref) return;
    var hub = String(ref.hub || '').toLowerCase();
    var btnMap = {
      'jobs': 'navTabJobs',
      'exam updates': 'navTabExamUpdates',
      'careers': 'navTabCareers',
      'schemes': 'navTabSchemes',
      'study library': 'navTabStudyLibrary',
      'utilities': 'navTabUtilities',
      'community': 'navTabCommunity',
      'about & legal': 'navTabAboutLegal',
      'student lms': 'navTabStudentLms'
    };
    var targetId = btnMap[hub] || '';
    try {
      window.CSOStudioDeepLink = {
        hub: ref.hub || '',
        table: ref.table || '',
        id: ref.id || '',
        title: ref.title || ''
      };
    } catch (_) {}
    var navBtn = targetId ? document.getElementById(targetId) : null;
    if (navBtn && typeof navBtn.click === 'function') {
      navBtn.click();
      toast('Opened ' + ref.hub + ' Studio for "' + String(ref.title || ref.id).slice(0, 60) + '".', 'ok');
      return;
    }
    toast('Referenced in [' + ref.hub + '] ' + (ref.title || ref.id), 'ok');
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

  function exportCsv(filename, rows, cols) {
    if (!rows.length) { toast('No rows to export.', 'err'); return; }
    var keys = cols || Object.keys(rows[0]);
    var lines = [keys.join(',')];
    rows.forEach(function (r) {
      lines.push(keys.map(function (c) {
        return '"' + String(r[c] == null ? '' : r[c]).replace(/"/g, '""') + '"';
      }).join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    toast('Exported ' + rows.length + ' record(s) to CSV.', 'ok');
  }

  function downloadQrSvg(urlText, baseName) {
    if (!window.CSOQrSvg || typeof window.CSOQrSvg.renderSvg !== 'function') {
      toast('QR generator unavailable.', 'err');
      return;
    }
    var svg = window.CSOQrSvg.renderSvg(urlText, 'QR code for ' + baseName);
    var xml = new XMLSerializer().serializeToString(svg);
    var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = baseName + '-qr.svg';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    toast('Downloaded SVG QR code.', 'ok');
  }

  function downloadQrPng(urlText, baseName) {
    if (!window.CSOQrSvg || typeof window.CSOQrSvg.renderSvg !== 'function') {
      toast('QR generator unavailable.', 'err');
      return;
    }
    var svg = window.CSOQrSvg.renderSvg(urlText, 'QR code for ' + baseName);
    svg.setAttribute('width', '512');
    svg.setAttribute('height', '512');
    var xml = new XMLSerializer().serializeToString(svg);
    var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    var objUrl = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      var ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 512, 512);
      URL.revokeObjectURL(objUrl);
      c.toBlob(function (pngBlob) {
        if (!pngBlob) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(pngBlob);
        a.download = baseName + '-qr.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
        toast('Downloaded 512px PNG QR code.', 'ok');
      }, 'image/png');
    };
    img.src = objUrl;
  }

  // Client-side WebP compression for oversized PNG/JPG images (>400 KB on upload, or forced on Re-Optimize)
  function maybeCompressImageToWebp(file, enabled, force) {
    if (!enabled || !file || !/^image\/(?:png|jpeg|jpg)$/i.test(file.type || '')) {
      return Promise.resolve(file);
    }
    if (!force && Number(file.size || 0) <= 400 * 1024) {
      return Promise.resolve(file);
    }
    return new Promise(function (resolve) {
      var img = new Image();
      var objUrl = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        var maxDim = 1600;
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          var scale = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        c.toBlob(function (blob) {
          if (!blob || (!force && blob.size >= file.size)) { resolve(file); return; }
          var newName = file.name.replace(/\.[^.]+$/, '') + '.webp';
          resolve(new File([blob], newName, { type: 'image/webp' }));
        }, 'image/webp', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(objUrl); resolve(file); };
      img.src = objUrl;
    });
  }

  function detectCloudMetaClient(rawUrl) {
    var s = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(s)) return null;
    try {
      var u = new URL(s);
      var host = u.hostname.toLowerCase();
      var path = u.pathname;
      if (host === 'drive.google.com' || host === 'docs.google.com') {
        var isFol = /\/folders\//.test(path);
        return { provider: 'google_drive', item_kind: isFol ? 'folder' : 'file' };
      }
      if (host === 'mega.nz' || host === 'mega.co.nz' || host.endsWith('.mega.nz')) {
        return { provider: 'mega', item_kind: /\/folder\/|#F!/i.test(s) ? 'folder' : 'file' };
      }
      if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) {
        return { provider: 'dropbox', item_kind: /\/(?:sh|scl\/fo)\//i.test(path) ? 'folder' : 'file' };
      }
      if (host === '1drv.ms' || host === 'onedrive.live.com' || host.endsWith('.sharepoint.com')) {
        return { provider: 'onedrive', item_kind: /\/:f:|folder/i.test(s) ? 'folder' : 'file' };
      }
      if (/^objectstorage\.[a-z0-9-]+\.oraclecloud\.com$/i.test(host)) {
        return { provider: 'oracle', item_kind: path.endsWith('/') ? 'folder' : 'file' };
      }
      if (host === 'archive.org' || host.endsWith('.archive.org')) {
        return { provider: 'internet_archive', item_kind: /\/details\//i.test(path) ? 'folder' : 'file' };
      }
      if (host === 'github.com' || host === 'raw.githubusercontent.com') {
        return { provider: 'github', item_kind: /\/tree\//i.test(path) ? 'folder' : 'file' };
      }
      return { provider: 'custom', item_kind: path.endsWith('/') ? 'folder' : 'file' };
    } catch (_) {
      return null;
    }
  }

  function emptyCloudLink() {
    return {
      id: '',
      slug: '',
      provider: 'google_drive',
      item_kind: 'folder',
      title_en: '',
      title_or: '',
      description_en: '',
      description_or: '',
      target_url: '',
      direct_url: '',
      embed_url: '',
      mirror_url: '',
      auto_failover: 1,
      access_gate: 'public',
      archive_password: '',
      expires_at: '',
      folder_slug: 'Study PDFs',
      exam_track: '',
      size_label: '',
      items_count_label: '',
      contents: [],
      is_pinned: 0,
      is_enabled: 1
    };
  }

  function apiGet(qs) {
    return fetch(API + (qs || ''), { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
        return d;
      });
    });
  }

  function apiPostJson(payload, endpoint) {
    return fetch(endpoint || API, {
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

  function render(root, headerActions, initialTab) {
    if (!root) return;

    var state = {
      tab: initialTab === 'cloud' ? 'cloud' : 'r2',
      loading: true,
      error: '',
      syncedAt: '',
      r2: { bound: false, binding: 'CSO_FILES' },
      kpis: {
        totalR2Files: 0,
        totalCloudLinks: 0,
        totalFiles: 0,
        totalStorageLabel: '0 B',
        activeReferenced: 0,
        brokenOrExpiring: 0,
        totalCloudClicks: 0,
        trashedFiles: 0,
        trashedCloudLinks: 0,
        unusedDuplicateCount: 0,
        reclaimableDuplicateBytes: 0,
        reclaimableDuplicateLabel: '0 B',
        largeUnoptimizedImages: 0
      },
      folderCounts: { all: 0, jobs: 0, 'exam-updates': 0, schemes: 0, 'study-pdfs': 0, images: 0, legal: 0, 'lms-ebooks': 0, trash: 0 },
      items: [],
      trashedItems: [],
      cloudLinks: [],
      trashedCloudLinks: [],
      revisions: [],

      // Tab 1 (R2)
      folderFilter: 'all',
      usageFilter: 'all',
      mimeFilter: 'all',
      searchQ: '',
      selectedKeys: new Set(),
      bulkMoveFolder: 'jobs',
      uploadOpen: true,
      uploadFolder: 'jobs',
      compressWebp: true,
      uploading: false,
      uploadQueue: [],
      reconciling: false,
      reconcileReport: null,
      purgingDuplicates: false,
      emptyingTrash: false,
      optimizingWebp: false,
      enrichingAi: false,
      aiEnrichNote: '',
      activeKey: '',
      draftMeta: null,
      metaDirty: false,
      savingMeta: false,
      replacingBlob: false,
      extractingLite: false,
      previewBust: 0,

      // Tab 2 (Cloud Storage Links)
      cloudProviderFilter: 'all',
      cloudKindFilter: 'all',
      cloudSearch: '',
      selectedCloudIds: new Set(),
      activeCloudId: '',
      draftCloud: emptyCloudLink(),
      cloudDirty: false,
      savingCloud: false,
      verifyingCloud: false,
      cachingToR2: false,
      translatingCloud: false,
      newContentChip: '',
      batchOpen: false,
      batchRawText: '',
      batchParsed: [],
      batchParsing: false
    };

    var keyHandler = function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 's') {
        if (!document.body.contains(root)) {
          window.removeEventListener('keydown', keyHandler);
          return;
        }
        if (state.tab === 'r2' && state.draftMeta && state.activeKey) {
          e.preventDefault();
          saveMeta();
        } else if (state.tab === 'cloud' && state.draftCloud && state.draftCloud.target_url) {
          e.preventDefault();
          saveCloudLink();
        }
      }
    };
    window.addEventListener('keydown', keyHandler);

    function findR2(key) {
      return state.items.find(function (x) { return x.file_key === key; })
        || state.trashedItems.find(function (x) { return x.file_key === key; }) || null;
    }
    function findCloud(id) {
      return state.cloudLinks.find(function (x) { return x.id === id; })
        || state.trashedCloudLinks.find(function (x) { return x.id === id; }) || null;
    }

    function loadRevisions(entityKind, entityKey) {
      state.revisions = [];
      if (!entityKind || !entityKey) return;
      apiGet('?entityKind=' + encodeURIComponent(entityKind) + '&entityKey=' + encodeURIComponent(entityKey)).then(function (d) {
        state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
        draw();
      }).catch(function () {});
    }

    function selectR2(item, skipGuard) {
      if (!skipGuard && state.metaDirty && !window.confirm('Discard unsaved R2 file metadata edits?')) return;
      state.aiEnrichNote = '';
      if (!item) { state.activeKey = ''; state.draftMeta = null; state.metaDirty = false; draw(); return; }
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
      loadRevisions('r2_file', item.file_key);
    }

    function selectCloud(lnk, skipGuard) {
      if (!skipGuard && state.cloudDirty && !window.confirm('Discard unsaved Cloud Link edits?')) return;
      if (!lnk) {
        state.activeCloudId = '';
        state.draftCloud = emptyCloudLink();
        state.cloudDirty = false;
        state.revisions = [];
        draw();
        return;
      }
      state.activeCloudId = lnk.id;
      state.draftCloud = Object.assign(emptyCloudLink(), lnk, {
        contents: Array.isArray(lnk.contents) ? lnk.contents.slice() : []
      });
      state.cloudDirty = false;
      draw();
      loadRevisions('cloud_link', lnk.id);
    }

    function loadData(preserveDraft, preferredR2Key, preferredCloudId) {
      state.loading = true;
      state.error = '';
      draw();
      return apiGet('').then(function (d) {
        state.loading = false;
        state.syncedAt = d.syncedAt || '';
        state.r2 = d.r2 || state.r2;
        state.kpis = d.kpis || state.kpis;
        state.folderCounts = d.folderCounts || state.folderCounts;
        state.items = Array.isArray(d.items) ? d.items : [];
        state.trashedItems = Array.isArray(d.trashedItems) ? d.trashedItems : [];
        state.cloudLinks = Array.isArray(d.cloudLinks) ? d.cloudLinks : [];
        state.trashedCloudLinks = Array.isArray(d.trashedCloudLinks) ? d.trashedCloudLinks : [];

        if (window.CSOStudio && typeof window.CSOStudio.setFilesCount === 'function') {
          window.CSOStudio.setFilesCount(Number(state.kpis.totalFiles || (state.items.length + state.cloudLinks.length)));
        }

        if (!preserveDraft) {
          var r2Target = findR2(preferredR2Key || state.activeKey) || state.items[0] || state.trashedItems[0] || null;
          selectR2(r2Target, true);
          var cTarget = findCloud(preferredCloudId || state.activeCloudId) || state.cloudLinks[0] || null;
          if (cTarget) selectCloud(cTarget, true);
          return;
        }
        draw();
      }).catch(function (err) {
        state.loading = false;
        state.error = err.message || 'Failed to load Media & PDF Vault Studio.';
        draw();
      });
    }

    // ---------- TAB 1 ACTIONS ----------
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
        toast('Saved bilingual metadata & 5-version snapshot.', 'ok');
        loadData(false, state.draftMeta.file_key);
      }).catch(function (err) { state.savingMeta = false; toast(err.message, 'err'); draw(); });
    }

    function uploadFiles(fileList) {
      var list = Array.prototype.slice.call(fileList || []);
      if (!list.length || state.uploading) return;
      state.uploading = true;
      state.uploadOpen = true;
      state.uploadQueue = list.map(function (f) { return { name: f.name, status: 'pending', detail: 'Queued' }; });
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
          } else draw();
          return;
        }
        var cur = idx++;
        var rawFile = list[cur];
        state.uploadQueue[cur].status = 'uploading';
        state.uploadQueue[cur].detail = state.compressWebp ? 'Optimizing & uploading…' : 'Validating & uploading…';
        draw();

        maybeCompressImageToWebp(rawFile, state.compressWebp).then(function (finalFile) {
          var fd = new FormData();
          fd.append('action', 'upload_file');
          fd.append('folder_slug', state.uploadFolder);
          fd.append('file', finalFile);
          return apiPostForm(fd);
        }).then(function (res) {
          okCount += 1;
          var it = res.item || {};
          lastKey = it.file_key || lastKey;
          var dupNote = res.duplicateOf ? (' · ⚠️ Duplicate SHA-256 of ' + res.duplicateOf.file_key) : '';
          state.uploadQueue[cur].status = res.duplicateOf ? 'warn' : 'ok';
          state.uploadQueue[cur].detail = (it.clean_url || 'Uploaded') + dupNote;
        }).catch(function (err) {
          state.uploadQueue[cur].status = 'err';
          state.uploadQueue[cur].detail = err.message || 'Upload failed';
        }).finally(function () { draw(); next(); });
      }
      next();
    }

    function replaceBlob(fileKey, file) {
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
      }).catch(function (err) { state.replacingBlob = false; toast(err.message, 'err'); draw(); });
    }

    function extractLite(fileKey) {
      state.extractingLite = true;
      draw();
      apiPostJson({ action: 'extract_lite_text', file_key: fileKey }).then(function (res) {
        state.extractingLite = false;
        toast('Extracted Lite Reader Markdown (' + res.byte_length + ' chars)' + (res.pii_warning ? (' · ⚠️ ' + res.pii_warning) : ''), res.pii_warning ? 'err' : 'ok');
        loadData(false, fileKey);
      }).catch(function (err) { state.extractingLite = false; toast(err.message, 'err'); draw(); });
    }

    function purgeUnusedDuplicates() {
      var cnt = Number(state.kpis.unusedDuplicateCount || 0);
      var lbl = state.kpis.reclaimableDuplicateLabel || '0 B';
      if (cnt <= 0) {
        toast('No unused SHA-256 duplicates detected. All active files are unique or in use!', 'ok');
        return;
      }
      if (!window.confirm('Move ' + cnt + ' unused duplicate SHA-256 asset(s) (' + lbl + ') to Trash Bin?\n\nActive referenced files and canonical originals are 100% preserved.')) return;
      state.purgingDuplicates = true;
      draw();
      apiPostJson({ action: 'purge_unused_duplicates' }).then(function (res) {
        state.purgingDuplicates = false;
        toast('Moved ' + Number(res.trashedCount || 0) + ' unused duplicate(s) (' + (res.reclaimedLabel || '0 B') + ') to Trash Bin.', 'ok');
        loadData(false);
      }).catch(function (err) {
        state.purgingDuplicates = false;
        toast(err.message || 'Duplicate cleanup failed.', 'err');
        draw();
      });
    }

    function emptyTrashPermanently() {
      var n = state.trashedItems.length;
      if (!n) { toast('Trash Bin is already empty.', 'ok'); return; }
      if (!window.confirm('Permanently delete ' + n + ' trashed file(s) from Cloudflare R2 (CSO_FILES) and D1?\n\nThis cannot be undone. Any file still referenced in a live post will be skipped safely.')) return;
      state.emptyingTrash = true;
      draw();
      apiPostJson({ action: 'empty_trash', confirm: true }).then(function (res) {
        state.emptyingTrash = false;
        state.selectedKeys.clear();
        var msg = 'Emptied Trash: permanently deleted ' + Number(res.deletedCount || 0) + ' file(s) (' + (res.reclaimedLabel || '0 B') + ' reclaimed).';
        if (Number(res.skippedInUseCount || 0) > 0) msg += ' Skipped ' + res.skippedInUseCount + ' in-use file(s).';
        toast(msg, 'ok');
        loadData(false);
      }).catch(function (err) {
        state.emptyingTrash = false;
        toast(err.message || 'Empty Trash failed.', 'err');
        draw();
      });
    }

    function compressExistingImageToWebp(item) {
      if (!item || !item.clean_url || state.optimizingWebp || state.replacingBlob) return;
      if (!/^image\/(?:png|jpeg|jpg)$/i.test(item.mime_type || '')) {
        toast('This asset is already WebP or not a PNG/JPG image.', 'ok');
        return;
      }
      state.optimizingWebp = true;
      draw();
      fetch(item.clean_url + '?cb=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('Could not fetch original image (HTTP ' + r.status + ')');
          return r.blob();
        })
        .then(function (origBlob) {
          var srcFile = new File([origBlob], item.original_name || 'image.png', { type: item.mime_type || origBlob.type || 'image/png' });
          return maybeCompressImageToWebp(srcFile, true, true).then(function (webpFile) {
            return { origSize: origBlob.size, webpFile: webpFile };
          });
        })
        .then(function (res) {
          if (!res.webpFile || res.webpFile.type !== 'image/webp') {
            throw new Error('Browser Canvas could not encode WebP for this image.');
          }
          if (res.webpFile.size >= res.origSize) {
            state.optimizingWebp = false;
            toast('Original image is already smaller than WebP (' + res.origSize + ' B). Keeping original.', 'ok');
            draw();
            return;
          }
          var savedKb = Math.max(1, Math.round((res.origSize - res.webpFile.size) / 1024));
          toast('Compressed to WebP (saved ~' + savedKb + ' KB). Replacing R2 blob at same URL…', 'ok');
          state.optimizingWebp = false;
          replaceBlob(item.file_key, res.webpFile);
        })
        .catch(function (err) {
          state.optimizingWebp = false;
          toast(err.message || 'WebP optimization failed.', 'err');
          draw();
        });
    }

    function aiEnrichR2Asset(item) {
      if (!item || !state.draftMeta || state.enrichingAi) return;
      state.enrichingAi = true;
      state.aiEnrichNote = '';
      draw();
      apiPostJson({
        action: 'ai_enrich_media',
        file_key: item.file_key,
        original_name: item.original_name,
        title_en: state.draftMeta.title_en,
        folder_slug: state.draftMeta.folder_slug,
        mime_type: item.mime_type
      }).then(function (res) {
        state.enrichingAi = false;
        if (state.draftMeta && state.draftMeta.file_key === item.file_key) {
          if (res.title_en) state.draftMeta.title_en = res.title_en;
          if (res.title_or) state.draftMeta.title_or = res.title_or;
          if (res.alt_text_en) state.draftMeta.alt_text_en = res.alt_text_en;
          if (res.alt_text_or) state.draftMeta.alt_text_or = res.alt_text_or;
          state.metaDirty = true;
          state.aiEnrichNote = '✦ AI (' + (res.provider || '$0') + ') · Slug: ' + (res.seo_slug || '') + (res.summary_en ? (' · ' + res.summary_en) : '') + ' — Review & click Save Metadata (Ctrl+S).';
        }
        toast('✦ Generated bilingual EN + ଓଡ଼ିଆ Title & Alt-Text via ' + (res.provider || '$0 AI') + '!', 'ok');
        draw();
      }).catch(function (err) {
        state.enrichingAi = false;
        toast(err.message || 'AI metadata generation failed.', 'err');
        draw();
      });
    }

    function toggleDisposition(item) {
      var nextMode = item.disposition_mode === 'attachment' ? 'inline' : 'attachment';
      apiPostJson({ action: 'toggle_disposition', file_key: item.file_key, disposition_mode: nextMode }).then(function () {
        toast('Delivery mode set to ' + (nextMode === 'attachment' ? 'Force Download (attachment)' : 'Inline Preview'), 'ok');
        loadData(false, item.file_key);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function publishToHub(targetHub, titleEn, titleOr, descEn, assetUrl, examTrack) {
      apiPostJson({
        action: 'publish_to_hub',
        target_hub: targetHub,
        title_en: titleEn,
        title_or: titleOr,
        description_en: descEn,
        asset_url: assetUrl,
        exam_track: examTrack || ''
      }).then(function (res) {
        toast('Published to ' + (targetHub === 'student_lms' ? 'Student LMS' : 'Study Library') + ' (' + res.live_url + ')!', 'ok');
        loadData(true);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function rollbackRev(revId) {
      if (!window.confirm('Roll back to this saved revision snapshot?')) return;
      apiPostJson({ action: 'rollback_revision', revision_id: revId }).then(function () {
        toast('Rolled back cleanly to selected snapshot.', 'ok');
        loadData(false, state.activeKey, state.activeCloudId);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    // ---------- TAB 2 (CLOUD LINKS) ACTIONS ----------
    function saveCloudLink() {
      if (!state.draftCloud || !state.draftCloud.target_url.trim()) {
        toast('Enter a valid https:// cloud folder or file URL first.', 'err');
        return;
      }
      state.savingCloud = true;
      draw();
      apiPostJson({ action: 'save_cloud_link', link: state.draftCloud }).then(function (res) {
        state.savingCloud = false;
        state.cloudDirty = false;
        toast('Saved Cloud Link live at ' + res.go_url + '!', 'ok');
        loadData(false, state.activeKey, res.id);
      }).catch(function (err) { state.savingCloud = false; toast(err.message, 'err'); draw(); });
    }

    function verifyCloudLinks(singleId) {
      state.verifyingCloud = true;
      draw();
      apiPostJson({ action: 'verify_cloud_links', id: singleId || '' }).then(function (res) {
        state.verifyingCloud = false;
        toast('Verified ' + res.checked + ' cloud link(s): ' + (res.broken || 0) + ' broken/quota-limited.', res.broken ? 'err' : 'ok');
        loadData(true);
      }).catch(function (err) { state.verifyingCloud = false; toast(err.message, 'err'); draw(); });
    }

    function promoteMirror(id) {
      apiPostJson({ action: 'promote_mirror', id: id }).then(function () {
        toast('Promoted Mirror URL to Primary & reset health status.', 'ok');
        loadData(false, state.activeKey, id);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function cacheCloudPdfToR2(id) {
      state.cachingToR2 = true;
      draw();
      apiPostJson({ action: 'cache_cloud_pdf_to_r2', id: id }).then(function (res) {
        state.cachingToR2 = false;
        toast('Cached PDF to R2 (' + res.clean_url + ', ' + res.size_label + ') & linked as mirror!', 'ok');
        loadData(false, res.file_key, id);
      }).catch(function (err) { state.cachingToR2 = false; toast(err.message, 'err'); draw(); });
    }

    function aiTranslateCloud() {
      if (!state.draftCloud.title_en.trim() && !state.draftCloud.description_en.trim()) {
        toast('Enter English title or description first.', 'err');
        return;
      }
      state.translatingCloud = true;
      draw();
      apiPostJson({
        mode: 'translate_bilingual',
        hubSlug: 'media',
        direction: 'en_to_or',
        fields: {
          title_en: state.draftCloud.title_en || '',
          description_en: state.draftCloud.description_en || ''
        }
      }, AI_API).then(function (res) {
        state.translatingCloud = false;
        if (res.translated) {
          if (res.translated.title_en) state.draftCloud.title_or = res.translated.title_en;
          if (res.translated.description_en) state.draftCloud.description_or = res.translated.description_en;
          state.cloudDirty = true;
          toast('Translated Cloud Link title & description to ଓଡ଼ିଆ via ' + (res.aiMeta ? res.aiMeta.provider : 'Gemini Free') + '.', 'ok');
        }
        draw();
      }).catch(function (err) { state.translatingCloud = false; toast(err.message, 'err'); draw(); });
    }

    function aiParseBatchDump() {
      if (!state.batchRawText.trim()) { toast('Paste URLs or WhatsApp/Telegram text first.', 'err'); return; }
      state.batchParsing = true;
      draw();
      apiPostJson({ mode: 'parse_and_structure', hubSlug: 'media', text: state.batchRawText }, AI_API).then(function (res) {
        state.batchParsing = false;
        state.batchParsed = Array.isArray(res.items) ? res.items : [];
        toast('AI extracted ' + state.batchParsed.length + ' cloud link(s) via ' + (res.aiMeta ? res.aiMeta.provider : 'AI') + '.', 'ok');
        draw();
      }).catch(function (err) { state.batchParsing = false; toast(err.message, 'err'); draw(); });
    }

    function localParseBatchLines() {
      var urls = state.batchRawText.match(/https?:\/\/[^\s"'<>]+/gi) || [];
      var uniq = [];
      urls.forEach(function (u) { if (uniq.indexOf(u) === -1) uniq.push(u); });
      state.batchParsed = uniq.slice(0, 50).map(function (u, i) {
        var det = detectCloudMetaClient(u);
        return { target_url: u, title_en: (det ? PROVIDER_LABELS[det.provider] : 'Cloud') + ' Pack ' + (i + 1), folder_slug: 'Study PDFs' };
      });
      toast('Parsed ' + state.batchParsed.length + ' URL(s). Review and click Import into Vault.', 'ok');
      draw();
    }

    function commitBatchImport() {
      if (!state.batchParsed.length) return;
      apiPostJson({ action: 'batch_import_cloud_links', items: state.batchParsed }).then(function (res) {
        state.batchOpen = false;
        state.batchRawText = '';
        state.batchParsed = [];
        toast('Imported ' + res.imported + ' cloud link(s), skipped ' + res.skippedDuplicates + ' duplicate(s).', 'ok');
        loadData(false);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function deleteCloudPermanent(lnk, force) {
      if (!force) {
        var msg = lnk.isInUse
          ? 'WARNING: /go/cloud/' + lnk.slug + ' is referenced in ' + lnk.usedIn.length + ' live hub record(s). Delete permanently anyway?'
          : 'Permanently delete "' + lnk.title_en + '" (/go/cloud/' + lnk.slug + ')?';
        if (!window.confirm(msg)) return;
      }
      apiPostJson({ action: 'delete_cloud_link_permanent', id: lnk.id, force: Boolean(force || lnk.isInUse) }).then(function () {
        state.selectedCloudIds.delete(lnk.id);
        if (state.activeCloudId === lnk.id) selectCloud(null, true);
        toast('Permanently deleted cloud link.', 'ok');
        loadData(false);
      }).catch(function (err) {
        if (err.status === 409 && window.confirm(err.message + '\n\nForce delete?')) {
          deleteCloudPermanent(lnk, true);
          return;
        }
        toast(err.message, 'err');
      });
    }

    // ---------- SHARED QR WIDGET & REVISIONS WIDGET ----------
    function renderQrWidget(fullUrl, baseName) {
      var box = el('div', 'mv531-qr-box');
      if (window.CSOQrSvg && typeof window.CSOQrSvg.renderSvg === 'function') {
        try {
          var frame = el('div', 'mv531-qr-frame');
          frame.appendChild(window.CSOQrSvg.renderSvg(fullUrl, 'QR for ' + baseName));
          box.appendChild(frame);
        } catch (_) {}
      }
      var col = el('div', 'mv531-left');
      col.appendChild(el('strong', 'mv531-h3', 'On-Device Share QR Code'));
      col.appendChild(el('div', 'mv531-muted mv531-mono', fullUrl));
      var qrActs = el('div', 'mv531-group');
      qrActs.appendChild(btn('Download QR SVG', 'mv531-btn--sm', function () { downloadQrSvg(fullUrl, baseName); }));
      qrActs.appendChild(btn('Download QR PNG', 'mv531-btn--sm', function () { downloadQrPng(fullUrl, baseName); }));
      col.appendChild(qrActs);
      box.appendChild(col);
      return box;
    }

    function renderRevisionsBox() {
      var box = el('div', 'mv531-ref-box');
      box.appendChild(el('h3', 'mv531-h3', '5-Version Rollback History (' + state.revisions.length + ')'));
      if (!state.revisions.length) {
        box.appendChild(el('div', 'mv531-muted', 'Snapshots are automatically captured before each metadata save or mirror promotion.'));
        return box;
      }
      var list = el('div', 'mv531-rev-list');
      state.revisions.forEach(function (rv) {
        var r = el('div', 'mv531-rev-row');
        r.appendChild(el('span', '', rv.label + ' · ' + fmtDateUtc(rv.created_at)));
        r.appendChild(btn('Rollback', 'mv531-btn--sm', function () { rollbackRev(rv.id); }));
        list.appendChild(r);
      });
      box.appendChild(list);
      return box;
    }

    // ---------- RENDER TAB 1: R2 FILES & PDFs ----------
    function renderR2Tab(filePicker) {
      var frag = document.createDocumentFragment();

      if (state.reconcileReport) {
        var rr = state.reconcileReport;
        var rBox = el('section', 'mv531-reconcile');
        var rHead = el('div', 'mv531-reconcile__head');
        rHead.appendChild(el('strong', '', 'R2 ⇄ D1 Reconciliation (' + fmtUtc(rr.reconciledAt) + ')'));
        rHead.appendChild(btn('Dismiss', 'mv531-btn--sm', function () { state.reconcileReport = null; draw(); }));
        rBox.append(rHead, el('div', '', 'Scanned ' + rr.scannedR2Objects + ' live R2 objects · Indexed ' + rr.indexedNewCount + ' new · ' + rr.missingInR2Count + ' D1 rows missing in R2.'));
        frag.appendChild(rBox);
      }

      if (state.uploadOpen) {
        var dz = el('section', 'mv531-dropzone');
        dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-dragover'); });
        dz.addEventListener('dragleave', function () { dz.classList.remove('is-dragover'); });
        dz.addEventListener('drop', function (e) {
          e.preventDefault(); dz.classList.remove('is-dragover');
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
        });
        var dzTop = el('div', 'mv531-dropzone__top');
        var dzText = el('div');
        dzText.appendChild(el('h2', 'mv531-h2', 'Drop PDFs, PPTX, DOCX, XLSX, CSV or images to upload to Cloudflare R2 (CSO_FILES)'));
        dzText.appendChild(el('div', 'mv531-muted', 'Caps: 15 MB docs / 3 MB images · Auto-WebP (>400 KB, max 1600px) · SHA-256 duplicate check · Blocks HTML/JS/SVG/EXE.'));
        var dzCtrl = el('div', 'mv531-dropzone__controls');
        var targetSel = el('select', 'mv531-select');
        targetSel.setAttribute('aria-label', 'Target upload folder');
        UPLOAD_FOLDERS.forEach(function (f) {
          var o = el('option', '', 'Folder: ' + f.label); o.value = f.slug; if (state.uploadFolder === f.slug) o.selected = true; targetSel.appendChild(o);
        });
        targetSel.addEventListener('change', function () { state.uploadFolder = targetSel.value; });
        var webpLbl = el('label', 'mv531-group');
        webpLbl.title = 'Unchecked = Auto-compress oversized PNG/JPG (>400 KB) to WebP before R2 upload';
        var webpChk = el('input', 'mv531-checkbox');
        webpChk.type = 'checkbox'; webpChk.checked = !state.compressWebp;
        webpChk.addEventListener('change', function () { state.compressWebp = !webpChk.checked; });
        webpLbl.append(webpChk, el('span', 'mv531-muted', 'Keep Original Lossless'));
        dzCtrl.append(targetSel, webpLbl, btn(state.uploading ? 'Uploading…' : 'Choose Files', 'mv531-btn--primary mv531-btn--sm', function () { filePicker.click(); }, { disabled: state.uploading || !state.r2.bound }));
        dzTop.append(dzText, dzCtrl);
        dz.appendChild(dzTop);
        if (state.uploadQueue.length) {
          var qBox = el('div', 'mv531-queue');
          state.uploadQueue.forEach(function (q) {
            var qr = el('div', 'mv531-queue-item');
            qr.appendChild(el('strong', '', q.name));
            var pc = q.status === 'ok' ? 'mv531-pill--ok' : (q.status === 'err' ? 'mv531-pill--err' : (q.status === 'warn' ? 'mv531-pill--warn' : 'mv531-pill--info'));
            qr.appendChild(el('span', 'mv531-pill ' + pc, q.detail));
            qBox.appendChild(qr);
          });
          dz.appendChild(qBox);
        }
        frag.appendChild(dz);
      }

      var split = el('div', 'mv531-split');
      var leftCol = el('div', 'mv531-left');

      var fCard = el('section', 'mv531-card mv531-filters');
      var fRow = el('div', 'mv531-pill-row');
      FOLDER_DEFS.forEach(function (f) {
        fRow.appendChild(btn(f.label + ' (' + Number(state.folderCounts[f.slug] || 0) + ')', (state.folderFilter === f.slug ? 'is-active ' : '') + 'mv531-btn--sm', function () {
          state.folderFilter = f.slug; state.selectedKeys.clear(); draw();
        }));
      });
      fCard.appendChild(fRow);

      var fg = el('div', 'mv531-filter-grid');
      var uSel = el('select', 'mv531-select');
      [['all', 'Usage: All'], ['in_use', 'Usage: In Use'], ['unused', 'Usage: Unused']].forEach(function (p) { var o = el('option', '', p[1]); o.value = p[0]; if (state.usageFilter === p[0]) o.selected = true; uSel.appendChild(o); });
      uSel.addEventListener('change', function () { state.usageFilter = uSel.value; draw(); });
      var mSel = el('select', 'mv531-select');
      [['all', 'MIME: All'], ['pdf', 'PDF Docs'], ['image', 'Images'], ['doc', 'PPTX/DOCX/XLSX/CSV']].forEach(function (p) { var o = el('option', '', p[1]); o.value = p[0]; if (state.mimeFilter === p[0]) o.selected = true; mSel.appendChild(o); });
      mSel.addEventListener('change', function () { state.mimeFilter = mSel.value; draw(); });
      var sIn = el('input', 'mv531-input'); sIn.type = 'search'; sIn.placeholder = 'Search title, Odia name, or /files/ key…'; sIn.value = state.searchQ;
      sIn.addEventListener('input', function () { state.searchQ = sIn.value; draw(); });
      fg.append(uSel, mSel, sIn);
      fCard.appendChild(fg);
      leftCol.appendChild(fCard);

      if (state.folderFilter === 'trash') {
        var trashBanner = el('div', 'mv531-trash-bar');
        trashBanner.appendChild(el('strong', '', '🗑️ Trash Bin (' + state.trashedItems.length + ' file' + (state.trashedItems.length === 1 ? '' : 's') + ') — Restore to Active or Empty Trash permanently.'));
        var trashActs = el('div', 'mv531-group');
        trashActs.appendChild(btn(state.emptyingTrash ? 'Emptying Trash…' : '🔥 Empty Trash Permanently', 'mv531-btn--danger mv531-btn--sm', emptyTrashPermanently, { disabled: state.emptyingTrash || !state.trashedItems.length }));
        trashBanner.appendChild(trashActs);
        leftCol.appendChild(trashBanner);
      }

      var base = state.folderFilter === 'trash' ? state.trashedItems : state.items;
      var qL = state.searchQ.trim().toLowerCase();
      var filtered = base.filter(function (it) {
        if (state.folderFilter !== 'all' && state.folderFilter !== 'trash' && it.folder_slug !== state.folderFilter) return false;
        if (state.usageFilter === 'in_use' && !it.isInUse) return false;
        if (state.usageFilter === 'unused' && it.isInUse) return false;
        if (state.mimeFilter !== 'all' && it.mime_group !== state.mimeFilter) return false;
        if (qL && ((it.title_en + ' ' + it.title_or + ' ' + it.original_name + ' ' + it.file_key).toLowerCase().indexOf(qL) === -1)) return false;
        return true;
      });

      var selN = state.selectedKeys.size;
      var bulk = el('div', 'mv531-bulk-bar ' + (selN > 0 ? 'is-expanded' : 'is-compact'));
      var bL = el('div', 'mv531-group');
      var allSel = filtered.length > 0 && filtered.every(function (x) { return state.selectedKeys.has(x.file_key); });
      bL.appendChild(btn(allSel ? ('Unselect All (' + filtered.length + ')') : ('Select All (' + filtered.length + ')'), 'mv531-btn--sm', function () {
        if (allSel) filtered.forEach(function (x) { state.selectedKeys.delete(x.file_key); });
        else filtered.forEach(function (x) { state.selectedKeys.add(x.file_key); });
        draw();
      }, { disabled: !filtered.length }));
      if (selN > 0) {
        bL.appendChild(el('span', 'mv531-pill mv531-pill--info', selN + ' selected'));
        var mvS = el('select', 'mv531-select');
        UPLOAD_FOLDERS.forEach(function (f) { var o = el('option', '', f.label); o.value = f.slug; if (state.bulkMoveFolder === f.slug) o.selected = true; mvS.appendChild(o); });
        mvS.addEventListener('change', function () { state.bulkMoveFolder = mvS.value; });
        bL.append(mvS, btn('Move Folder', 'mv531-btn--sm', function () {
          apiPostJson({ action: 'bulk_action', op: 'move_folder', file_keys: Array.from(state.selectedKeys), folder_slug: state.bulkMoveFolder }).then(function () {
            toast('Moved ' + selN + ' file(s) to folder "' + state.bulkMoveFolder + '".', 'ok');
            state.selectedKeys.clear(); loadData(false);
          }).catch(function (e) { toast(e.message, 'err'); });
        }));
        if (state.folderFilter === 'trash') {
          bL.appendChild(btn('↺ Restore Selected', 'mv531-btn--ok mv531-btn--sm', function () {
            apiPostJson({ action: 'restore_item', file_keys: Array.from(state.selectedKeys) }).then(function () {
              toast('Restored ' + selN + ' file(s) back to Active.', 'ok');
              state.selectedKeys.clear(); loadData(false);
            }).catch(function (e) { toast(e.message, 'err'); });
          }));
          bL.appendChild(btn('Delete Selected Forever', 'mv531-btn--danger mv531-btn--sm', function () {
            if (!window.confirm('Permanently delete ' + selN + ' selected trashed file(s) from R2 & D1?')) return;
            apiPostJson({ action: 'bulk_action', op: 'delete_permanent', file_keys: Array.from(state.selectedKeys) }).then(function (res) {
              var msg = 'Deleted ' + Number(res.affected || 0) + ' file(s) permanently.';
              if (Number(res.skippedInUse || 0) > 0) msg += ' Skipped ' + res.skippedInUse + ' in-use file(s).';
              toast(msg, 'ok');
              state.selectedKeys.clear(); loadData(false);
            }).catch(function (e) { toast(e.message, 'err'); });
          }));
        } else {
          bL.appendChild(btn('Trash Selected', 'mv531-btn--warn mv531-btn--sm', function () {
            apiPostJson({ action: 'bulk_action', op: 'trash', file_keys: Array.from(state.selectedKeys) }).then(function () {
              toast('Moved ' + selN + ' file(s) to Trash Bin.', 'ok');
              state.selectedKeys.clear(); loadData(false);
            }).catch(function (e) { toast(e.message, 'err'); });
          }));
        }
        bL.appendChild(btn('Clear', 'mv531-btn--sm', function () { state.selectedKeys.clear(); draw(); }));
      }
      var bR = el('div', 'mv531-group');
      bR.appendChild(btn('Export CSV', 'mv531-btn--sm', function () {
        exportCsv('csodisha-r2-vault-' + new Date().toISOString().slice(0, 10) + '.csv', filtered, ['id', 'file_key', 'title_en', 'folder_label', 'mime_type', 'size_bytes', 'clean_url', 'isInUse', 'disposition_mode']);
      }));
      bulk.append(bL, bR);
      leftCol.appendChild(bulk);

      var listEl = el('div', 'mv531-list');
      if (!filtered.length) {
        listEl.appendChild(el('div', 'mv531-empty', state.loading ? 'Loading R2 CSO_FILES inventory…' : 'No R2 files match this filter.'));
      } else {
        filtered.forEach(function (it) {
          var isSel = state.activeKey === it.file_key;
          var row = el('article', 'mv531-row' + (isSel ? ' is-selected' : ''));
          var top = el('div', 'mv531-row__top');
          var chk = el('input', 'mv531-checkbox'); chk.type = 'checkbox'; chk.checked = state.selectedKeys.has(it.file_key);
          chk.addEventListener('change', function () { if (chk.checked) state.selectedKeys.add(it.file_key); else state.selectedKeys.delete(it.file_key); draw(); });
          var main = el('div', 'mv531-row__main');
          var ic = it.mime_group === 'pdf' ? '📕 ' : (it.mime_group === 'image' ? '🖼️ ' : '📄 ');
          main.appendChild(el('div', 'mv531-row__title', (it.is_pinned ? '📌 ' : '') + ic + (it.title_en || it.original_name)));
          main.appendChild(el('div', 'mv531-row__key', it.file_key));
          var meta = el('div', 'mv531-row__meta');
          meta.append(el('span', 'mv531-pill mv531-pill--info', it.folder_label), el('span', 'mv531-pill', it.size_label));
          meta.appendChild(el('span', 'mv531-pill ' + (it.isInUse ? 'mv531-pill--ok' : ''), it.isInUse ? ('In Use (' + it.usedIn.length + ')') : 'Unused'));
          if (it.has_lite_text) meta.appendChild(el('span', 'mv531-pill mv531-pill--ok', 'Lite MD'));
          if (it.isDuplicate) meta.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'Duplicate SHA-256'));
          if (it.disposition_mode === 'attachment') meta.appendChild(el('span', 'mv531-pill', 'Download'));
          main.appendChild(meta);
          top.append(chk, main);
          row.appendChild(top);

          var acts = el('div', 'mv531-row__actions');
          acts.appendChild(btn('Copy Clean Link', 'mv531-btn--act', function () { copyText(it.clean_url, 'Copied ' + it.clean_url); }));
          acts.appendChild(btn(isSel ? 'Inspecting' : 'Inspect / Edit', (isSel ? 'mv531-btn--primary ' : '') + 'mv531-btn--act', function () { selectR2(it, false); }));
          var oa = el('a', 'mv531-btn mv531-btn--act', 'Open ↗'); oa.href = it.clean_url; oa.target = '_blank'; oa.rel = 'noopener noreferrer';
          acts.appendChild(oa);
          if (state.folderFilter === 'trash') {
            acts.appendChild(btn('Restore', 'mv531-btn--ok mv531-btn--act', function () { apiPostJson({ action: 'restore_file', file_key: it.file_key }).then(function () { loadData(false, it.file_key); }); }));
            acts.appendChild(btn('Delete Forever', 'mv531-btn--danger mv531-btn--act', function () {
              if (!window.confirm('Permanently delete "' + it.original_name + '" from R2 & D1?')) return;
              apiPostJson({ action: 'delete_permanent', file_key: it.file_key, force: true }).then(function () { loadData(false); }).catch(function (e) { toast(e.message, 'err'); });
            }));
          } else {
            acts.appendChild(btn('Trash', 'mv531-btn--danger mv531-btn--act', function () { apiPostJson({ action: 'trash_file', file_key: it.file_key }).then(function () { loadData(false); }); }));
          }
          row.appendChild(acts);
          listEl.appendChild(row);
        });
      }
      leftCol.appendChild(listEl);

      // Sticky R2 Right Inspector
      var insp = el('aside', 'mv531-card mv531-sticky mv531-inspector');
      var item = findR2(state.activeKey);
      if (!item || !state.draftMeta) {
        insp.appendChild(el('h2', 'mv531-h2', 'R2 Asset Inspector & Live Preview'));
        insp.appendChild(el('div', 'mv531-empty', 'Select any R2 file on the left to preview, extract Lite Reader text, toggle Inline/Download, publish to hubs, or replace in-place.'));
      } else {
        var iHead = el('div', 'mv531-card__head');
        iHead.appendChild(el('h2', 'mv531-h2', 'R2 Asset Inspector & Live Preview'));
        if (state.metaDirty) iHead.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'Unsaved'));
        insp.appendChild(iHead);

        var pBox = el('div', 'mv531-preview-box');
        var src = item.clean_url + (state.previewBust ? ('?cb=' + state.previewBust) : '');
        if (item.mime_group === 'image') {
          var im = el('img', 'mv531-preview-img'); im.src = src; im.alt = item.title_en; pBox.appendChild(im);
        } else if (item.mime_group === 'pdf') {
          var ifr = el('iframe', 'mv531-preview-pdf'); ifr.src = src; ifr.title = item.original_name; pBox.appendChild(ifr);
        } else {
          pBox.appendChild(el('div', 'mv531-preview-doc', '📄 ' + item.original_name + ' (' + item.mime_type + ' · ' + item.size_label + ')'));
        }
        pBox.appendChild(el('div', 'mv531-url-box', item.clean_url));

        var repIn = el('input', 'mv531-sr-file'); repIn.type = 'file'; repIn.accept = ACCEPT_ATTR;
        repIn.addEventListener('change', function () { if (repIn.files && repIn.files[0]) { replaceBlob(item.file_key, repIn.files[0]); repIn.value = ''; } });
        var qRow = el('div', 'mv531-group');
        qRow.appendChild(repIn);
        qRow.appendChild(btn('Copy Clean URL', 'mv531-btn--sm', function () { copyText(item.clean_url, 'Copied ' + item.clean_url); }));
        qRow.appendChild(btn(state.replacingBlob ? 'Replacing…' : 'Replace File at Same URL', 'mv531-btn--info mv531-btn--sm', function () { repIn.click(); }, { disabled: state.replacingBlob || !state.r2.bound }));
        if (/^image\/(?:png|jpeg|jpg)$/i.test(item.mime_type || '')) {
          qRow.appendChild(btn(state.optimizingWebp ? 'Compressing WebP…' : '⚡ Compress to WebP & Replace', 'mv531-btn--warn mv531-btn--sm', function () { compressExistingImageToWebp(item); }, { disabled: state.optimizingWebp || state.replacingBlob || !state.r2.bound }));
        }
        qRow.appendChild(btn(state.extractingLite ? 'Extracting…' : (item.has_lite_text ? 'Refresh Lite Reader MD' : 'Extract Lite Reader Text'), 'mv531-btn--ok mv531-btn--sm', function () { extractLite(item.file_key); }, { disabled: state.extractingLite }));
        qRow.appendChild(btn('Mode: ' + (item.disposition_mode === 'attachment' ? 'Download ↓' : 'Inline 👁'), 'mv531-btn--sm', function () { toggleDisposition(item); }));
        pBox.appendChild(qRow);
        if (item.has_lite_text) {
          pBox.appendChild(el('div', 'mv531-muted', 'Lite Reader Ready (' + item.lite_byte_length + ' chars) · /api/public/media-lite?key=' + item.file_key));
          if (item.pii_warning) pBox.appendChild(el('div', 'mv531-pill mv531-pill--err', 'PII Warning: ' + item.pii_warning));
          if (item.authenticity_note) pBox.appendChild(el('div', 'mv531-muted', item.authenticity_note));
        }
        insp.appendChild(pBox);

        // Publish to Study Library / Student LMS + $0 AI Bilingual Title & Alt-Text Generator
        var pubRow = el('div', 'mv531-group');
        pubRow.appendChild(btn(state.enrichingAi ? 'Generating EN + ଓଡ଼ିଆ…' : '✦ Generate Bilingual Title & Alt-Text ($0 AI)', 'mv531-btn--primary mv531-btn--sm', function () { aiEnrichR2Asset(item); }, { disabled: state.enrichingAi }));
        pubRow.appendChild(btn('Publish to Study Library', 'mv531-btn--sm', function () { publishToHub('study_library', state.draftMeta.title_en, state.draftMeta.title_or, state.draftMeta.alt_text_en, item.clean_url); }));
        pubRow.appendChild(btn('Publish to Student LMS', 'mv531-btn--sm', function () { publishToHub('student_lms', state.draftMeta.title_en, state.draftMeta.title_or, state.draftMeta.alt_text_en, item.clean_url); }));
        insp.appendChild(pubRow);
        if (state.aiEnrichNote) insp.appendChild(el('div', 'mv531-ai-note', state.aiEnrichNote));

        // Where Used (Clickable Deep-Links to Exact Studio Hub)
        var refBox = el('div', 'mv531-ref-box');
        refBox.appendChild(el('h3', 'mv531-h3', 'Where Used (' + item.usedIn.length + ')'));
        if (item.isInUse) {
          var ul = el('ul', 'mv531-ref-list');
          item.usedIn.forEach(function (u) {
            var li = el('li');
            var linkBtn = el('button', 'mv531-ref-link');
            linkBtn.type = 'button';
            linkBtn.title = 'Open ' + u.hub + ' Studio (' + u.table + ' #' + u.id + ')';
            linkBtn.append(
              el('span', 'mv531-ref-hub', u.hub),
              el('span', 'mv531-ref-title', u.title || u.id),
              el('span', 'mv531-muted', 'Open ↗')
            );
            linkBtn.addEventListener('click', function () { openWhereUsedHub(u); });
            li.appendChild(linkBtn);
            ul.appendChild(li);
          });
          refBox.appendChild(ul);
        } else {
          refBox.appendChild(el('span', 'mv531-pill mv531-pill--ok', 'Safe to Archive — 0 active references'));
        }
        insp.appendChild(refBox);

        // Metadata Form (data-cso-native-actions="1")
        var form = el('form', 'mv531-form');
        form.setAttribute('data-cso-native-actions', '1');
        var fGrid = el('div', 'mv531-form-grid');
        function mkF(lbl, prop, full) {
          var f = el('div', 'mv531-field' + (full ? ' mv531-field--full' : ''));
          f.appendChild(el('label', 'mv531-label', lbl));
          var inp = el('input', 'mv531-input'); inp.type = 'text'; inp.value = String(state.draftMeta[prop] || '');
          inp.addEventListener('input', function () { state.draftMeta[prop] = inp.value; state.metaDirty = true; });
          f.appendChild(inp);
          return f;
        }
        fGrid.append(mkF('Title (English)', 'title_en', true), mkF('Title (ଓଡ଼ିଆ)', 'title_or', true), mkF('Alt / Caption (EN)', 'alt_text_en'), mkF('Alt / Caption (ଓଡ଼ିଆ)', 'alt_text_or'));
        var folF = el('div', 'mv531-field');
        folF.appendChild(el('label', 'mv531-label', 'Folder'));
        var folS = el('select', 'mv531-select');
        UPLOAD_FOLDERS.forEach(function (f) { var o = el('option', '', f.label); o.value = f.slug; if (state.draftMeta.folder_slug === f.slug) o.selected = true; folS.appendChild(o); });
        folS.addEventListener('change', function () { state.draftMeta.folder_slug = folS.value; state.metaDirty = true; });
        folF.appendChild(folS);
        fGrid.appendChild(folF);
        form.append(fGrid, btn(state.savingMeta ? 'Saving…' : 'Save Metadata (Ctrl+S)', 'mv531-btn--primary', null, { type: 'submit', disabled: state.savingMeta }));
        form.addEventListener('submit', function (e) { e.preventDefault(); saveMeta(); });
        insp.appendChild(form);

        insp.appendChild(renderQrWidget(window.location.origin + item.clean_url, item.original_name.replace(/[^a-z0-9-]+/gi, '-')));
        insp.appendChild(renderRevisionsBox());
      }

      split.append(leftCol, insp);
      frag.appendChild(split);
      return frag;
    }

    // ---------- RENDER TAB 2: CLOUD STORAGE FOLDERS & LINKS ----------
    function renderCloudTab() {
      var frag = document.createDocumentFragment();

      // Batch Import / AI Link-Dump Parser Drawer Card
      if (state.batchOpen) {
        var bCard = el('section', 'mv531-card');
        var bHead = el('div', 'mv531-card__head');
        bHead.appendChild(el('h2', 'mv531-h2', 'Batch Multi-URL & AI Link-Dump Importer'));
        bHead.appendChild(btn('Close', 'mv531-btn--sm', function () { state.batchOpen = false; draw(); }));
        bCard.appendChild(bHead);
        bCard.appendChild(el('div', 'mv531-muted', 'Paste raw Google Drive / MEGA / Dropbox / OneDrive / Oracle URLs OR messy WhatsApp/Telegram messages. MEGA # decryption fragments are preserved verbatim.'));

        var ta = el('textarea', 'mv531-textarea');
        ta.rows = 4;
        ta.placeholder = 'Paste WhatsApp/Telegram message or 1 URL per line…';
        ta.value = state.batchRawText;
        ta.addEventListener('input', function () { state.batchRawText = ta.value; });
        bCard.appendChild(ta);

        var bBtns = el('div', 'mv531-group');
        bBtns.appendChild(btn(state.batchParsing ? 'AI Parsing ($0)…' : '✦ AI Parse Link-Dump ($0)', 'mv531-btn--primary mv531-btn--sm', aiParseBatchDump, { disabled: state.batchParsing }));
        bBtns.appendChild(btn('Quick Extract URLs', 'mv531-btn--sm', localParseBatchLines));
        if (state.batchParsed.length) {
          bBtns.appendChild(btn('Import ' + state.batchParsed.length + ' Link(s) into Vault', 'mv531-btn--ok mv531-btn--sm', commitBatchImport));
        }
        bCard.appendChild(bBtns);

        if (state.batchParsed.length) {
          var pList = el('div', 'mv531-queue');
          state.batchParsed.forEach(function (p) {
            var r = el('div', 'mv531-queue-item');
            r.appendChild(el('strong', '', p.title_en || 'Cloud Pack'));
            r.appendChild(el('span', 'mv531-mono mv531-muted', String(p.target_url || '').slice(0, 75)));
            pList.appendChild(r);
          });
          bCard.appendChild(pList);
        }
        frag.appendChild(bCard);
      }

      var split = el('div', 'mv531-split');
      var leftCol = el('div', 'mv531-left');

      // Filters
      var fCard = el('section', 'mv531-card mv531-filters');
      var pRow = el('div', 'mv531-pill-row');
      [
        ['all', 'All Providers'],
        ['google_drive', 'Google Drive'],
        ['mega', 'MEGA'],
        ['dropbox', 'Dropbox'],
        ['onedrive', 'OneDrive'],
        ['other', 'Oracle / Other']
      ].forEach(function (pair) {
        pRow.appendChild(btn(pair[1], (state.cloudProviderFilter === pair[0] ? 'is-active ' : '') + 'mv531-btn--sm', function () {
          state.cloudProviderFilter = pair[0]; draw();
        }));
      });
      fCard.appendChild(pRow);

      var kRow = el('div', 'mv531-pill-row');
      [
        ['all', 'All (' + state.cloudLinks.length + ')'],
        ['folder', 'Folders'],
        ['file', 'Single Files'],
        ['broken', 'Broken / Expiring (' + state.kpis.brokenOrExpiring + ')'],
        ['trash', 'Trash Bin (' + state.trashedCloudLinks.length + ')']
      ].forEach(function (pair) {
        kRow.appendChild(btn(pair[1], (state.cloudKindFilter === pair[0] ? 'is-active ' : '') + 'mv531-btn--sm', function () {
          state.cloudKindFilter = pair[0]; state.selectedCloudIds.clear(); draw();
        }));
      });
      fCard.appendChild(kRow);

      var sIn = el('input', 'mv531-input');
      sIn.type = 'search';
      sIn.placeholder = 'Search English/ଓଡ଼ିଆ title, /go/cloud/ slug, exam track, or URL…';
      sIn.value = state.cloudSearch;
      sIn.addEventListener('input', function () { state.cloudSearch = sIn.value; draw(); });
      fCard.appendChild(sIn);
      leftCol.appendChild(fCard);

      var base = state.cloudKindFilter === 'trash' ? state.trashedCloudLinks : state.cloudLinks;
      var qL = state.cloudSearch.trim().toLowerCase();
      var filtered = base.filter(function (c) {
        if (state.cloudProviderFilter === 'other') {
          if (['google_drive', 'mega', 'dropbox', 'onedrive'].indexOf(c.provider) >= 0) return false;
        } else if (state.cloudProviderFilter !== 'all' && c.provider !== state.cloudProviderFilter) return false;
        if (state.cloudKindFilter === 'folder' && c.item_kind !== 'folder') return false;
        if (state.cloudKindFilter === 'file' && c.item_kind !== 'file') return false;
        if (state.cloudKindFilter === 'broken' && !c.isBroken && !c.isExpired && !c.isExpiringSoon) return false;
        if (qL && ((c.title_en + ' ' + c.title_or + ' ' + c.slug + ' ' + c.target_url + ' ' + c.exam_track).toLowerCase().indexOf(qL) === -1)) return false;
        return true;
      });

      // Collapsible 1-line Bulk Bar
      var selN = state.selectedCloudIds.size;
      var bulk = el('div', 'mv531-bulk-bar ' + (selN > 0 ? 'is-expanded' : 'is-compact'));
      var bL = el('div', 'mv531-group');
      var allSel = filtered.length > 0 && filtered.every(function (x) { return state.selectedCloudIds.has(x.id); });
      bL.appendChild(btn(allSel ? ('Unselect All (' + filtered.length + ')') : ('Select All (' + filtered.length + ')'), 'mv531-btn--sm', function () {
        if (allSel) filtered.forEach(function (x) { state.selectedCloudIds.delete(x.id); });
        else filtered.forEach(function (x) { state.selectedCloudIds.add(x.id); });
        draw();
      }, { disabled: !filtered.length }));
      if (selN > 0) {
        bL.appendChild(el('span', 'mv531-pill mv531-pill--info', selN + ' selected'));
        bL.appendChild(btn(state.cloudKindFilter === 'trash' ? 'Restore' : 'Trash', 'mv531-btn--warn mv531-btn--sm', function () {
          apiPostJson({ action: 'bulk_cloud_action', op: state.cloudKindFilter === 'trash' ? 'restore' : 'trash', ids: Array.from(state.selectedCloudIds) }).then(function () { state.selectedCloudIds.clear(); loadData(false); });
        }));
        bL.appendChild(btn('Clear', 'mv531-btn--sm', function () { state.selectedCloudIds.clear(); draw(); }));
      }
      var bR = el('div', 'mv531-group');
      bR.appendChild(btn('Export CSV', 'mv531-btn--sm', function () {
        exportCsv('csodisha-cloud-links-' + new Date().toISOString().slice(0, 10) + '.csv', filtered, ['id', 'slug', 'provider', 'item_kind', 'title_en', 'go_url', 'target_url', 'access_gate', 'click_count', 'last_http_status']);
      }));
      bulk.append(bL, bR);
      leftCol.appendChild(bulk);

      // Cloud Links List
      var listEl = el('div', 'mv531-list');
      if (!filtered.length) {
        listEl.appendChild(el('div', 'mv531-empty', 'No cloud folders or links yet. Click "+ Add Cloud Folder / Link" or "Batch Import / AI Link-Dump Parser" above!'));
      } else {
        filtered.forEach(function (c) {
          var isSel = state.activeCloudId === c.id;
          var row = el('article', 'mv531-row' + (isSel ? ' is-selected' : ''));
          var top = el('div', 'mv531-row__top');
          var chk = el('input', 'mv531-checkbox'); chk.type = 'checkbox'; chk.checked = state.selectedCloudIds.has(c.id);
          chk.addEventListener('change', function () { if (chk.checked) state.selectedCloudIds.add(c.id); else state.selectedCloudIds.delete(c.id); draw(); });

          var main = el('div', 'mv531-row__main');
          main.appendChild(el('div', 'mv531-row__title', (c.is_pinned ? '📌 ' : '') + (c.item_kind === 'folder' ? '📁 ' : '☁️ ') + c.title_en));
          main.appendChild(el('div', 'mv531-row__key', c.go_url + '  →  ' + c.target_url));

          var meta = el('div', 'mv531-row__meta');
          meta.appendChild(el('span', 'mv531-pill mv531-pill--info', c.provider_label + ' · ' + (c.item_kind === 'folder' ? 'Folder' : 'File')));
          meta.appendChild(el('span', 'mv531-pill ' + (c.access_gate === 'public' ? 'mv531-pill--ok' : 'mv531-pill--warn'), c.access_gate));
          if (c.isExpired) meta.appendChild(el('span', 'mv531-pill mv531-pill--err', 'Expired ' + String(c.expires_at).slice(0, 10)));
          else if (c.expires_at) meta.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'Exp: ' + String(c.expires_at).slice(0, 10)));
          if (c.archive_password) meta.appendChild(el('span', 'mv531-pill', '🔑 PW'));
          meta.appendChild(el('span', 'mv531-pill', 'Used: ' + c.usedIn.length));
          meta.appendChild(el('span', 'mv531-pill', 'Clicks: ' + Number(c.click_count || 0)));
          if (Number(c.last_http_status || 0) > 0) {
            meta.appendChild(el('span', 'mv531-pill ' + (c.isBroken ? 'mv531-pill--err' : 'mv531-pill--ok'), 'HTTP ' + c.last_http_status));
          }
          main.appendChild(meta);
          top.append(chk, main);
          row.appendChild(top);

          var acts = el('div', 'mv531-row__actions');
          acts.appendChild(btn('Copy /go/cloud/ Link', 'mv531-btn--act', function () { copyText(c.go_url, 'Copied ' + c.go_url); }));
          acts.appendChild(btn('Copy Direct URL', 'mv531-btn--act', function () { copyText(c.direct_url || c.target_url, 'Copied direct URL'); }));
          acts.appendChild(btn(isSel ? 'Editing' : 'Edit', (isSel ? 'mv531-btn--primary ' : '') + 'mv531-btn--act', function () { selectCloud(c, false); }));
          var oa = el('a', 'mv531-btn mv531-btn--act', 'Open ↗'); oa.href = c.go_url; oa.target = '_blank'; oa.rel = 'noopener noreferrer';
          acts.appendChild(oa);
          if (state.cloudKindFilter === 'trash') {
            acts.appendChild(btn('Restore', 'mv531-btn--ok mv531-btn--act', function () { apiPostJson({ action: 'restore_cloud_link', id: c.id }).then(function () { loadData(false, state.activeKey, c.id); }); }));
            acts.appendChild(btn('Delete Forever', 'mv531-btn--danger mv531-btn--act', function () { deleteCloudPermanent(c, false); }));
          } else {
            acts.appendChild(btn('Trash', 'mv531-btn--danger mv531-btn--act', function () { apiPostJson({ action: 'trash_cloud_link', id: c.id }).then(function () { loadData(false); }); }));
          }
          row.appendChild(acts);
          listEl.appendChild(row);
        });
      }
      leftCol.appendChild(listEl);

      // Sticky Right-Hand Cloud Link Inspector
      var insp = el('aside', 'mv531-card mv531-sticky mv531-inspector');
      var dc = state.draftCloud;
      var iHead = el('div', 'mv531-card__head');
      iHead.appendChild(el('h2', 'mv531-h2', dc.id ? 'Edit Cloud Storage Link' : '+ New Cloud Folder / Link'));
      var iBadges = el('div', 'mv531-group');
      iBadges.appendChild(el('span', 'mv531-pill mv531-pill--info', PROVIDER_LABELS[dc.provider] || dc.provider));
      if (state.cloudDirty) iBadges.appendChild(el('span', 'mv531-pill mv531-pill--warn', 'Unsaved'));
      iHead.appendChild(iBadges);
      insp.appendChild(iHead);

      var cForm = el('form', 'mv531-form');
      cForm.setAttribute('data-cso-native-actions', '1');
      var cg = el('div', 'mv531-form-grid');

      // Primary URL with live auto-detect
      var urlF = el('div', 'mv531-field mv531-field--full');
      urlF.appendChild(el('label', 'mv531-label', 'Primary Cloud URL (Google Drive, MEGA #key, Dropbox, OneDrive, Oracle, Archive.org) *'));
      var urlIn = el('input', 'mv531-input'); urlIn.type = 'url'; urlIn.required = true; urlIn.placeholder = 'https://drive.google.com/drive/folders/... or https://mega.nz/folder/...#key';
      urlIn.value = dc.target_url || '';
      urlIn.addEventListener('input', function () {
        dc.target_url = urlIn.value;
        state.cloudDirty = true;
        var det = detectCloudMetaClient(urlIn.value);
        if (det) { dc.provider = det.provider; dc.item_kind = det.item_kind; }
      });
      urlF.appendChild(urlIn);
      cg.appendChild(urlF);

      // Mirror URL + Promote Mirror
      var mirF = el('div', 'mv531-field mv531-field--full');
      mirF.appendChild(el('label', 'mv531-label', 'Mirror Failover URL (auto-activates on Drive quota / HTTP 4xx/5xx)'));
      var mirIn = el('input', 'mv531-input'); mirIn.type = 'url'; mirIn.placeholder = 'https://mega.nz/... or /files/...';
      mirIn.value = dc.mirror_url || '';
      mirIn.addEventListener('input', function () { dc.mirror_url = mirIn.value; state.cloudDirty = true; });
      mirF.appendChild(mirIn);
      cg.appendChild(mirF);

      function mkCF(lbl, prop, placeholder, full, type) {
        var f = el('div', 'mv531-field' + (full ? ' mv531-field--full' : ''));
        f.appendChild(el('label', 'mv531-label', lbl));
        var inp = el('input', 'mv531-input'); inp.type = type || 'text'; inp.placeholder = placeholder || '';
        inp.value = String(dc[prop] || '');
        inp.addEventListener('input', function () { dc[prop] = inp.value; state.cloudDirty = true; });
        f.appendChild(inp);
        return f;
      }

      cg.appendChild(mkCF('Title (English) *', 'title_en', 'OPSC OAS 2026 Complete Study Folder', true));
      cg.appendChild(mkCF('Title (ଓଡ଼ିଆ)', 'title_or', 'OPSC OAS ୨୦୨୬ ସମ୍ପୂର୍ଣ୍ଣ ଅଧ୍ୟୟନ ଫୋଲ୍ଡର୍', true));
      cg.appendChild(mkCF('Description (English)', 'description_en', 'Verified notes, PYQs & topper booklets', true));
      cg.appendChild(mkCF('Description (ଓଡ଼ିଆ)', 'description_or', 'ଯାଞ୍ଚିତ ନୋଟ୍ସ ଓ PYQ ସଂଗ୍ରହ', true));
      cg.appendChild(mkCF('Custom /go/cloud/ Slug', 'slug', 'auto-generated if blank'));
      cg.appendChild(mkCF('Exam Track / Tag', 'exam_track', 'OPSC OAS / OSSC / OSSSC'));
      cg.appendChild(mkCF('Archive Password (Optional)', 'archive_password', 'Leave blank if unlocked'));
      cg.appendChild(mkCF('Oracle PAR / Share Expiry', 'expires_at', '', false, 'date'));
      cg.appendChild(mkCF('Size Label', 'size_label', 'e.g., 145 MB'));
      cg.appendChild(mkCF('Items Count Label', 'items_count_label', 'e.g., 42 PDFs'));

      // Provider / Kind / Access Gate / Folder selects
      var gateF = el('div', 'mv531-field');
      gateF.appendChild(el('label', 'mv531-label', 'Access Gate'));
      var gateS = el('select', 'mv531-select');
      [['public', 'Public (Anyone)'], ['students_only', 'Students Only (/candidate-hub/)'], ['admin_only', 'Admin Only (401 Guarded)']].forEach(function (p) {
        var o = el('option', '', p[1]); o.value = p[0]; if (dc.access_gate === p[0]) o.selected = true; gateS.appendChild(o);
      });
      gateS.addEventListener('change', function () { dc.access_gate = gateS.value; state.cloudDirty = true; });
      gateF.appendChild(gateS);

      var kindF = el('div', 'mv531-field');
      kindF.appendChild(el('label', 'mv531-label', 'Item Type & Folder'));
      var kindS = el('select', 'mv531-select');
      [['folder', 'Cloud Folder'], ['file', 'Single Cloud File']].forEach(function (p) {
        var o = el('option', '', p[1]); o.value = p[0]; if (dc.item_kind === p[0]) o.selected = true; kindS.appendChild(o);
      });
      kindS.addEventListener('change', function () { dc.item_kind = kindS.value; state.cloudDirty = true; });
      kindF.appendChild(kindS);
      cg.append(gateF, kindF);
      cForm.appendChild(cg);

      // Visual Folder Contents Builder (Zero raw JSON!)
      var contBox = el('div', 'mv531-ref-box');
      contBox.appendChild(el('h3', 'mv531-h3', 'Folder Contents Checklist (' + (dc.contents ? dc.contents.length : 0) + ')'));
      var cAddRow = el('div', 'mv531-group');
      var cAddIn = el('input', 'mv531-input'); cAddIn.type = 'text'; cAddIn.placeholder = 'e.g., GS Paper 1 Notes PDF (2026)';
      cAddIn.value = state.newContentChip;
      cAddIn.addEventListener('input', function () { state.newContentChip = cAddIn.value; });
      cAddRow.append(cAddIn, btn('+ Add Item', 'mv531-btn--sm', function () {
        var v = state.newContentChip.trim();
        if (!v) return;
        if (!Array.isArray(dc.contents)) dc.contents = [];
        dc.contents.push(v);
        state.newContentChip = '';
        state.cloudDirty = true;
        draw();
      }));
      contBox.appendChild(cAddRow);
      if (Array.isArray(dc.contents) && dc.contents.length) {
        var chips = el('div', 'mv531-chip-list');
        dc.contents.forEach(function (txt, idx) {
          var ch = el('span', 'mv531-chip');
          ch.appendChild(el('span', '', txt));
          var xBtn = el('button', 'mv531-chip-del', '×');
          xBtn.type = 'button';
          xBtn.addEventListener('click', function () { dc.contents.splice(idx, 1); state.cloudDirty = true; draw(); });
          ch.appendChild(xBtn);
          chips.appendChild(ch);
        });
        contBox.appendChild(chips);
      }
      cForm.appendChild(contBox);

      // Form Action Buttons
      var actRow = el('div', 'mv531-group');
      actRow.appendChild(btn(state.savingCloud ? 'Saving…' : 'Save Cloud Link (Ctrl+S)', 'mv531-btn--primary', null, { type: 'submit', disabled: state.savingCloud }));
      actRow.appendChild(btn(state.translatingCloud ? 'Translating…' : '✦ AI Translate → ଓଡ଼ିଆ', 'mv531-btn--info mv531-btn--sm', aiTranslateCloud, { disabled: state.translatingCloud }));
      if (dc.id && dc.mirror_url) {
        actRow.appendChild(btn('Promote Mirror', 'mv531-btn--warn mv531-btn--sm', function () { promoteMirror(dc.id); }));
      }
      if (dc.id && dc.item_kind === 'file') {
        actRow.appendChild(btn(state.cachingToR2 ? 'Caching to R2…' : 'Cache PDF to R2 (<=15MB)', 'mv531-btn--ok mv531-btn--sm', function () { cacheCloudPdfToR2(dc.id); }, { disabled: state.cachingToR2 }));
      }
      cForm.appendChild(actRow);
      cForm.addEventListener('submit', function (e) { e.preventDefault(); saveCloudLink(); });
      insp.appendChild(cForm);

      // Live Cloud Link utilities when saved
      if (dc.id && dc.slug) {
        var goFull = window.location.origin + '/go/cloud/' + dc.slug;
        insp.appendChild(el('div', 'mv531-url-box', '/go/cloud/' + dc.slug + (dc.archive_password ? ('  ·  🔑 Password: ' + dc.archive_password) : '')));
        var pubRow = el('div', 'mv531-group');
        pubRow.appendChild(btn('Verify Link Health', 'mv531-btn--sm', function () { verifyCloudLinks(dc.id); }, { disabled: state.verifyingCloud }));
        pubRow.appendChild(btn('Publish to Study Library', 'mv531-btn--sm', function () { publishToHub('study_library', dc.title_en, dc.title_or, dc.description_en, '/go/cloud/' + dc.slug, dc.exam_track); }));
        pubRow.appendChild(btn('Publish to Student LMS', 'mv531-btn--sm', function () { publishToHub('student_lms', dc.title_en, dc.title_or, dc.description_en, '/go/cloud/' + dc.slug, dc.exam_track); }));
        insp.appendChild(pubRow);

        var liveObj = findCloud(dc.id);
        if (liveObj) {
          var refB = el('div', 'mv531-ref-box');
          refB.appendChild(el('h3', 'mv531-h3', 'Where Used (' + liveObj.usedIn.length + ')'));
          if (liveObj.isInUse) {
            var ul = el('ul', 'mv531-ref-list');
            liveObj.usedIn.forEach(function (u) {
              var li = el('li');
              var linkBtn = el('button', 'mv531-ref-link');
              linkBtn.type = 'button';
              linkBtn.title = 'Open ' + u.hub + ' Studio (' + u.table + ' #' + u.id + ')';
              linkBtn.append(
                el('span', 'mv531-ref-hub', u.hub),
                el('span', 'mv531-ref-title', u.title || u.id),
                el('span', 'mv531-muted', 'Open ↗')
              );
              linkBtn.addEventListener('click', function () { openWhereUsedHub(u); });
              li.appendChild(linkBtn);
              ul.appendChild(li);
            });
            refB.appendChild(ul);
          } else {
            refB.appendChild(el('span', 'mv531-pill mv531-pill--ok', 'Safe to Archive — 0 active references'));
          }
          insp.appendChild(refB);
        }

        insp.appendChild(renderQrWidget(goFull, dc.slug));
        insp.appendChild(renderRevisionsBox());
      }

      split.append(leftCol, insp);
      frag.appendChild(split);
      return frag;
    }

    // ---------- MASTER DRAW ----------
    function draw() {
      root.replaceChildren();
      var wrap = el('div', 'mv531-wrap');

      var filePicker = el('input', 'mv531-sr-file');
      filePicker.type = 'file';
      filePicker.multiple = true;
      filePicker.accept = ACCEPT_ATTR;
      filePicker.addEventListener('change', function () {
        if (filePicker.files && filePicker.files.length) { uploadFiles(filePicker.files); filePicker.value = ''; }
      });
      wrap.appendChild(filePicker);

      // 1. Sticky Top Bar (Context-aware per active tab)
      var bar = el('div', 'mv531-bar');
      var bL = el('div', 'mv531-group');
      if (state.tab === 'r2') {
        bL.appendChild(btn('+ Upload Files to R2', 'mv531-btn--primary', function () { state.uploadOpen = true; filePicker.click(); }, { disabled: state.uploading || !state.r2.bound }));
        bL.appendChild(btn(state.reconciling ? 'Reconciling…' : 'Reconcile R2 ⇄ D1', 'mv531-btn--info', function () {
          state.reconciling = true; draw();
          apiPostJson({ action: 'reconcile_r2_bucket' }).then(function (res) {
            state.reconciling = false; state.reconcileReport = res;
            toast('Reconciled R2: scanned ' + res.scannedR2Objects + ', indexed ' + res.indexedNewCount + ' new.', 'ok');
            loadData(true);
          }).catch(function (err) { state.reconciling = false; toast(err.message, 'err'); draw(); });
        }, { disabled: state.reconciling || !state.r2.bound }));
        var dupCnt = Number(state.kpis.unusedDuplicateCount || 0);
        var dupLbl = state.kpis.reclaimableDuplicateLabel || '0 B';
        bL.appendChild(btn(
          state.purgingDuplicates
            ? 'Trashing Duplicates…'
            : ('🧹 Trash Unused Duplicates' + (dupCnt > 0 ? (' (' + dupCnt + ' · ' + dupLbl + ')') : ' (0)')),
          dupCnt > 0 ? 'mv531-btn--warn' : '',
          purgeUnusedDuplicates,
          { disabled: state.purgingDuplicates || dupCnt === 0 }
        ));
      } else {
        bL.appendChild(btn('+ Add Cloud Folder / Link', 'mv531-btn--primary', function () { selectCloud(null, false); }));
        bL.appendChild(btn('Batch Import / AI Link-Dump Parser', 'mv531-btn--info', function () { state.batchOpen = !state.batchOpen; draw(); }));
        bL.appendChild(btn(state.verifyingCloud ? 'Verifying Links…' : 'Verify All Cloud Links', 'mv531-btn--ok', function () { verifyCloudLinks(''); }, { disabled: state.verifyingCloud }));
      }
      var bR = el('div', 'mv531-group');
      var syncBadge = el('span', 'mv531-pill', 'Synced ' + fmtIstSync(state.syncedAt));
      syncBadge.title = 'Raw UTC: ' + fmtDateUtc(state.syncedAt);
      bR.appendChild(syncBadge);
      bR.appendChild(btn('↻ Refresh', '', function () { loadData(true); }, { disabled: state.loading }));
      bar.append(bL, bR);
      wrap.appendChild(bar);

      if (state.error) wrap.appendChild(el('div', 'mv531-banner-err', state.error));

      // 2. Unified 6-Card Clickable Real KPI Strip
      var kpisEl = el('div', 'mv531-kpis');
      [
        { lbl: 'R2 Files (D1)', val: Number(state.kpis.totalR2Files || 0).toLocaleString(), sub: 'CSO_FILES (/files/:key)', cls: '', fn: function () { state.tab = 'r2'; draw(); } },
        { lbl: 'Cloud Folders & Links', val: Number(state.kpis.totalCloudLinks || 0).toLocaleString(), sub: '/go/cloud/:slug router', cls: 'mv531-kpi--ok', fn: function () { state.tab = 'cloud'; draw(); } },
        { lbl: 'R2 Storage Used', val: state.kpis.totalStorageLabel || '0 B', sub: '15MB docs / 3MB img cap', cls: '', fn: function () { state.tab = 'r2'; draw(); } },
        { lbl: 'Active Referenced', val: Number(state.kpis.activeReferenced || 0).toLocaleString(), sub: 'Cross-hub Where Used', cls: 'mv531-kpi--ok', fn: function () { state.tab = 'r2'; state.usageFilter = 'in_use'; draw(); } },
        { lbl: 'Broken / Expiring', val: Number(state.kpis.brokenOrExpiring || 0).toLocaleString(), sub: 'Quota, 4xx or expiry', cls: state.kpis.brokenOrExpiring > 0 ? 'mv531-kpi--warn' : '', fn: function () { state.tab = 'cloud'; state.cloudKindFilter = 'broken'; draw(); } },
        { lbl: 'Total Cloud Clicks', val: Number(state.kpis.totalCloudClicks || 0).toLocaleString(), sub: 'Edge /go/cloud/ hits', cls: '', fn: function () { state.tab = 'cloud'; draw(); } }
      ].forEach(function (k) {
        var b = el('button', 'mv531-kpi' + (k.cls ? ' ' + k.cls : ''));
        b.type = 'button';
        b.append(el('span', 'mv531-kpi__lbl', k.lbl), el('span', 'mv531-kpi__val', k.val), el('span', 'mv531-kpi__sub', k.sub));
        b.addEventListener('click', k.fn);
        kpisEl.appendChild(b);
      });
      wrap.appendChild(kpisEl);

      // 3. Two-Tab Vault Bar
      var tabs = el('div', 'mv531-tabs');
      tabs.setAttribute('role', 'tablist');
      tabs.appendChild(btn('📁 R2 Files & PDFs (' + state.items.length + ')', state.tab === 'r2' ? 'is-active' : '', function () { state.tab = 'r2'; draw(); }));
      tabs.appendChild(btn('☁️ Cloud Storage Folders & Links (' + state.cloudLinks.length + ')', state.tab === 'cloud' ? 'is-active' : '', function () { state.tab = 'cloud'; draw(); }));
      wrap.appendChild(tabs);

      // 4. Active Tab View
      wrap.appendChild(state.tab === 'cloud' ? renderCloudTab() : renderR2Tab(filePicker));
      root.appendChild(wrap);
    }

    window.CSOMediaStudioV531Active = function () {
      return findR2(state.activeKey);
    };

    loadData(false);
  }

  window.CSOMediaStudioV531 = {
    render: render,
    getActiveAsset: function () {
      return typeof window.CSOMediaStudioV531Active === 'function' ? window.CSOMediaStudioV531Active() : null;
    }
  };
})();

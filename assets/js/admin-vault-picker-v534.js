/* ==========================================================================
   CSOdisha Studio — Reusable Cross-Hub 'Insert from Vault' Picker (v534)
   Exposes `window.CSOVaultPicker.open({ targetInput, onSelect, initialTab })`
   Automatically attaches compact "📁 Insert from Vault (R2 / Cloud)" triggers
   to PDF/attachment/banner/resource URL inputs across Jobs, Exam Updates,
   Schemes, Study Library, and Student LMS composers.
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function (window, document) {
  'use strict';

  var API = '/api/admin/media-studio';
  var ACCEPT_ATTR = '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.csv,.webp,.png,.jpg,.jpeg,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/webp,image/png,image/jpeg,text/csv';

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

  function toast(msg, kind) {
    var prev = document.getElementById('vp534Toast');
    if (prev) prev.remove();
    var t = el('div', 'mv531-toast' + (kind === 'ok' ? ' mv531-toast--ok' : kind === 'err' ? ' mv531-toast--err' : ''), msg);
    t.id = 'vp534Toast';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3400);
  }

  function init() {
    if (window.__CSO_VAULT_PICKER_V534_INIT) return;
    window.__CSO_VAULT_PICKER_V534_INIT = true;

    var state = {
      open: false,
      tab: 'r2',
      loading: false,
      searchQ: '',
      folderFilter: 'all',
      items: [],
      cloudLinks: [],
      targetInput: null,
      onSelect: null,
      quickCloudOpen: false,
      quickCloudUrl: '',
      quickCloudTitle: '',
      uploading: false
    };

    var backdrop = el('div', 'vp534-backdrop');
    backdrop.hidden = true;
    backdrop.addEventListener('click', closePicker);

    var modal = el('div', 'vp534-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Insert from Media & Cloud Vault');
    modal.hidden = true;
    document.body.append(backdrop, modal);

    function closePicker() {
      state.open = false;
      backdrop.hidden = true;
      modal.hidden = true;
    }

    function selectAsset(url, meta) {
      if (state.targetInput && document.body.contains(state.targetInput)) {
        state.targetInput.value = url;
        state.targetInput.dispatchEvent(new Event('input', { bubbles: true }));
        state.targetInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (typeof state.onSelect === 'function') {
        try { state.onSelect(url, meta || {}); } catch (_) {}
      }
      toast('Inserted ' + url, 'ok');
      closePicker();
    }

    function loadVault() {
      state.loading = true;
      drawModal();
      fetch(API, { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          state.loading = false;
          if (d && d.ok) {
            state.items = Array.isArray(d.items) ? d.items : [];
            state.cloudLinks = Array.isArray(d.cloudLinks) ? d.cloudLinks : [];
          }
          drawModal();
        })
        .catch(function () { state.loading = false; drawModal(); });
    }

    function quickUpload(file) {
      if (!file) return;
      state.uploading = true;
      drawModal();
      var prep = (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.compressImageIfNeeded === 'function')
        ? window.CSOFullscreenComposerV536.compressImageIfNeeded(file, { losslessOriginal: !!state.losslessOriginal })
        : Promise.resolve(file);
      prep.then(function (finalFile) {
        var uploadFile = finalFile || file;
        if (uploadFile !== file && file.size > uploadFile.size) {
          toast('Auto-WebP resized ' + Math.round(file.size / 1024) + ' KB → ' + Math.round(uploadFile.size / 1024) + ' KB', 'ok');
        }
        var fd = new FormData();
        fd.append('action', 'upload_file');
        fd.append('folder_slug', state.folderFilter !== 'all' ? state.folderFilter : 'study-pdfs');
        fd.append('file', uploadFile);
        return fetch(API, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-CSO-CSRF': '1' },
          body: fd
        });
      }).then(function (r) { return r.json(); }).then(function (d) {
        state.uploading = false;
        if (!d || !d.ok) throw new Error((d && d.error) || 'Upload failed');
        selectAsset(d.item.clean_url, d.item);
      }).catch(function (err) {
        state.uploading = false;
        toast(err.message, 'err');
        drawModal();
      });
    }

    function quickCreateCloud() {
      if (!state.quickCloudUrl.trim() || !state.quickCloudTitle.trim()) {
        toast('Enter both Cloud URL and Title.', 'err');
        return;
      }
      fetch(API, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify({
          action: 'save_cloud_link',
          link: {
            target_url: state.quickCloudUrl.trim(),
            title_en: state.quickCloudTitle.trim(),
            folder_slug: 'Study PDFs'
          }
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || 'Failed to save cloud link');
        state.quickCloudOpen = false;
        state.quickCloudUrl = '';
        state.quickCloudTitle = '';
        selectAsset(d.go_url, d);
      }).catch(function (err) { toast(err.message, 'err'); });
    }

    function drawModal() {
      modal.replaceChildren();

      var head = el('div', 'vp534-head');
      head.appendChild(el('strong', 'mv531-h2', '📁 Insert from Vault (R2 Files & Cloud Folders)'));
      head.appendChild(btn('✕ Close', 'mv531-btn--sm', closePicker));
      modal.appendChild(head);

      var body = el('div', 'vp534-body');

      // Tab bar + Quick Upload / Quick Cloud Link
      var topBar = el('div', 'mv531-card__head');
      var tabG = el('div', 'mv531-group');
      tabG.appendChild(btn('R2 Files (' + state.items.length + ')', (state.tab === 'r2' ? 'is-active ' : '') + 'mv531-btn--sm', function () { state.tab = 'r2'; drawModal(); }));
      tabG.appendChild(btn('Cloud Folders & Links (' + state.cloudLinks.length + ')', (state.tab === 'cloud' ? 'is-active ' : '') + 'mv531-btn--sm', function () { state.tab = 'cloud'; drawModal(); }));

      var actG = el('div', 'mv531-group');
      var fIn = el('input', 'mv531-sr-file'); fIn.type = 'file'; fIn.accept = ACCEPT_ATTR;
      fIn.addEventListener('change', function () { if (fIn.files && fIn.files[0]) { quickUpload(fIn.files[0]); fIn.value = ''; } });
      var lossLbl = el('label', 'mv531-muted');
      var lossCb = el('input', ''); lossCb.type = 'checkbox'; lossCb.checked = !!state.losslessOriginal;
      lossCb.addEventListener('change', function () { state.losslessOriginal = lossCb.checked; });
      lossLbl.append(lossCb, document.createTextNode(' Lossless original (skip Auto-WebP)'));
      actG.append(fIn, btn(state.uploading ? 'Uploading…' : '+ Quick R2 Upload', 'mv531-btn--primary mv531-btn--sm', function () { fIn.click(); }, { disabled: state.uploading }), lossLbl);
      actG.appendChild(btn('+ Quick Cloud Link', 'mv531-btn--info mv531-btn--sm', function () { state.quickCloudOpen = !state.quickCloudOpen; drawModal(); }));
      topBar.append(tabG, actG);
      body.appendChild(topBar);

      if (state.quickCloudOpen) {
        var qf = el('form', 'mv531-form mv531-card');
        qf.setAttribute('data-cso-native-actions', '1');
        var uIn = el('input', 'mv531-input'); uIn.type = 'url'; uIn.placeholder = 'https://drive.google.com/... or https://mega.nz/...#key'; uIn.value = state.quickCloudUrl;
        uIn.addEventListener('input', function () { state.quickCloudUrl = uIn.value; });
        var tIn = el('input', 'mv531-input'); tIn.type = 'text'; tIn.placeholder = 'Title (e.g., OSSC CGL 2026 PYQ Folder)'; tIn.value = state.quickCloudTitle;
        tIn.addEventListener('input', function () { state.quickCloudTitle = tIn.value; });
        var qMetaBtn = btn('✦ 1-Click Auto-Fill Metadata', 'mv531-btn--info mv531-btn--sm', function () {
          var srcUrl = state.quickCloudUrl.trim();
          var srcTxt = state.quickCloudTitle.trim() || srcUrl;
          if (!srcTxt) {
            toast('Paste a Cloud URL or filename first to Auto-Fill Metadata.', 'err');
            return;
          }
          qMetaBtn.disabled = true;
          qMetaBtn.textContent = '✦ Filling…';
          fetch('/api/admin/studio-ai', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({
              mode: 'one_click_autofill',
              hubSlug: 'media',
              fields: { title_en: state.quickCloudTitle.trim(), title_or: '', category_slug: '', summary_en: '', tags: '' },
              sourceText: srcTxt,
              sourceUrl: srcUrl
            })
          }).then(function (r) { return r.json(); }).then(function (res) {
            var ff = (res && res.filledFields) || {};
            if (ff.title_en && !state.quickCloudTitle.trim()) {
              state.quickCloudTitle = ff.title_en;
              tIn.value = ff.title_en;
            }
            toast('✓ Auto-filled vault metadata' + (ff.tags ? (' (' + ff.tags.slice(0, 48) + ')') : '') + '.', 'ok');
          }).catch(function () {
            toast('Could not auto-fill metadata right now.', 'err');
          }).finally(function () {
            qMetaBtn.disabled = false;
            qMetaBtn.textContent = '✦ 1-Click Auto-Fill Metadata';
          });
        });
        var qBtns = el('div', 'mv531-group');
        qBtns.append(qMetaBtn, btn('Save & Insert /go/cloud/ Link', 'mv531-btn--ok mv531-btn--sm', null, { type: 'submit' }));
        qf.append(uIn, tIn, qBtns);
        qf.addEventListener('submit', function (e) { e.preventDefault(); quickCreateCloud(); });
        body.appendChild(qf);
      }

      // Search & Folder filter
      var fRow = el('div', 'mv531-group');
      var sIn = el('input', 'mv531-input'); sIn.type = 'search'; sIn.placeholder = 'Search vault files or /go/cloud/ links…'; sIn.value = state.searchQ;
      sIn.addEventListener('input', function () { state.searchQ = sIn.value; drawModal(); });
      fRow.appendChild(sIn);
      body.appendChild(fRow);

      var qL = state.searchQ.trim().toLowerCase();
      var list = el('div', 'mv531-list');

      if (state.loading) {
        list.appendChild(el('div', 'mv531-empty', 'Loading Media & Cloud Vault…'));
      } else if (state.tab === 'r2') {
        var r2Rows = state.items.filter(function (it) {
          return !qL || (it.title_en + ' ' + it.original_name + ' ' + it.file_key + ' ' + it.folder_label).toLowerCase().indexOf(qL) >= 0;
        }).slice(0, 40);
        if (!r2Rows.length) list.appendChild(el('div', 'mv531-empty', 'No matching R2 files found.'));
        r2Rows.forEach(function (it) {
          var row = el('div', 'mv531-rev-row');
          var info = el('div');
          info.append(el('strong', '', (it.mime_group === 'pdf' ? '📕 ' : (it.mime_group === 'image' ? '🖼️ ' : '📄 ')) + (it.title_en || it.original_name)),
            el('div', 'mv531-muted mv531-mono', it.clean_url + ' · ' + it.size_label + ' · ' + it.folder_label));
          var r2Acts = el('div', 'mv531-group');
          r2Acts.appendChild(btn('Insert URL', 'mv531-btn--primary mv531-btn--sm', function () { selectAsset(it.clean_url, it); }));
          r2Acts.appendChild(btn('✦ Insert & Auto-Fill', 'mv531-btn--info mv531-btn--sm', function () {
            var parentForm = state.targetInput && state.targetInput.closest ? state.targetInput.closest('form') : null;
            selectAsset(it.clean_url, it);
            if (window.CSOAiCopilotV533 && typeof window.CSOAiCopilotV533.oneClickAutoFill === 'function') {
              window.CSOAiCopilotV533.oneClickAutoFill(parentForm, {
                sourceText: (it.title_en || it.original_name || '') + ' (' + (it.folder_label || 'Study Library') + ')',
                sourceUrl: it.clean_url
              });
            }
          }));
          row.append(info, r2Acts);
          list.appendChild(row);
        });
      } else {
        var cRows = state.cloudLinks.filter(function (c) {
          return !qL || (c.title_en + ' ' + c.slug + ' ' + c.provider_label + ' ' + c.target_url).toLowerCase().indexOf(qL) >= 0;
        }).slice(0, 40);
        if (!cRows.length) list.appendChild(el('div', 'mv531-empty', 'No matching Cloud Storage links found. Use "+ Quick Cloud Link" above to create one!'));
        cRows.forEach(function (c) {
          var row = el('div', 'mv531-rev-row');
          var info = el('div');
          info.append(el('strong', '', (c.item_kind === 'folder' ? '📁 ' : '☁️ ') + c.title_en),
            el('div', 'mv531-muted mv531-mono', c.go_url + ' · ' + c.provider_label + ' · ' + c.access_gate));
          var acts = el('div', 'mv531-group');
          acts.appendChild(btn('Insert /go/cloud/', 'mv531-btn--primary mv531-btn--sm', function () { selectAsset(c.go_url, c); }));
          if (c.direct_url) {
            acts.appendChild(btn('Insert Direct', 'mv531-btn--sm', function () { selectAsset(c.direct_url, c); }));
          }
          row.append(info, acts);
          list.appendChild(row);
        });
      }

      body.appendChild(list);
      modal.appendChild(body);
    }

    function openPicker(opts) {
      var o = opts || {};
      state.targetInput = o.targetInput || null;
      state.onSelect = o.onSelect || null;
      state.tab = o.initialTab === 'cloud' ? 'cloud' : 'r2';
      state.open = true;
      backdrop.hidden = false;
      modal.hidden = false;
      loadVault();
    }

    // Automatically attach "📁 Insert from Vault (R2 / Cloud)" trigger buttons to attachment/PDF/banner inputs
    // inside Jobs, Exam Updates, Schemes, Study Library, and Student LMS composers
    var URL_FIELD_RE = /(?:pdf|attachment|banner|cover|ebook|resource_url|guideline|notification|official_pdf|file_url|files\/)/i;
    function attachCrossHubVaultTriggers() {
      var ws = document.getElementById('workspaceRoot');
      if (!ws) return;
      // Don't inject inside Media Vault itself
      if (ws.querySelector('.mv531-wrap')) return;
      var inputs = ws.querySelectorAll('form input[type="url"], form input[type="text"], form input:not([type])');
      for (var i = 0; i < inputs.length; i++) {
        var inp = inputs[i];
        if (inp.getAttribute('data-vp534-bound') === '1') continue;
        var sig = (inp.name || '') + ' ' + (inp.id || '') + ' ' + (inp.placeholder || '');
        var wrap = inp.closest('div, label');
        var lbl = wrap ? wrap.querySelector('label') : null;
        if (lbl) sig += ' ' + (lbl.textContent || '');
        if (!URL_FIELD_RE.test(sig)) continue;
        inp.setAttribute('data-vp534-bound', '1');
        (function (targetInp) {
          var trig = el('button', 'vp534-trigger', '📁 Insert from Vault (R2 / Cloud)');
          trig.type = 'button';
          trig.addEventListener('click', function () {
            openPicker({ targetInput: targetInp });
          });
          if (targetInp.parentNode) {
            targetInp.parentNode.insertBefore(trig, targetInp.nextSibling);
          }
        })(inp);
      }
    }

    var wsEl = document.getElementById('workspaceRoot');
    if (wsEl && typeof MutationObserver === 'function') {
      var obs = new MutationObserver(function () { attachCrossHubVaultTriggers(); });
      obs.observe(wsEl, { childList: true, subtree: true });
    }
    attachCrossHubVaultTriggers();

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) closePicker();
    });

    window.CSOVaultPicker = {
      open: openPicker,
      close: closePicker
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window, document);

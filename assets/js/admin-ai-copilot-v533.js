/* ==========================================================================
   CSOdisha Studio — Global Sitewide AI Co-Pilot & Autonomous Ops Layer (v533)
   100% $0 Free-Tier Multi-Provider Router (Gemini Free, Groq Free, Mistral Free,
   OpenRouter :free, Cloudflare Workers AI) across ALL 16 Studio Modules
   Topbar Trigger (Alt+A) · 5-Tab Co-Pilot Drawer · Automatic Inline Editor Bar
   Strict CSP · Safe DOM APIs Only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
   ========================================================================== */
(function (window, document) {
  'use strict';

  var API = '/api/admin/studio-ai';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function btn(label, cls, onClick, attrs) {
    var b = el('button', 'ai533-btn' + (cls ? ' ' + cls : ''), label);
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

  var toastTimer = null;
  function toast(msg, kind, actions) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    var prev = document.getElementById('ai533Toast');
    if (prev) prev.remove();
    var t = el('div', 'ai533-toast' + (kind === 'ok' ? ' ai533-toast--ok' : kind === 'err' ? ' ai533-toast--err' : ''));
    t.id = 'ai533Toast';
    t.setAttribute('role', 'status');
    t.appendChild(el('span', '', msg));
    if (Array.isArray(actions) && actions.length) {
      var actBox = el('span', 'ai533-toast__acts');
      actions.forEach(function (act) {
        if (!act || !act.label || typeof act.onClick !== 'function') return;
        var b = btn(act.label, (act.cls || 'ai533-btn--primary') + ' ai533-btn--sm', function () {
          act.onClick();
          if (act.closeOnClick !== false && t.parentNode) t.remove();
        });
        actBox.appendChild(b);
      });
      t.appendChild(actBox);
    }
    document.body.appendChild(t);
    var ms = (Array.isArray(actions) && actions.length) ? 6500 : 3800;
    toastTimer = setTimeout(function () {
      if (t.parentNode) t.remove();
      toastTimer = null;
    }, ms);
  }

  function fmtUtc(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 19);
    return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  }

  function apiGet() {
    return fetch(API, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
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
        if (!r.ok || !d.ok) throw new Error(d.error || 'AI request failed (' + r.status + ')');
        return d;
      });
    });
  }

  // Detect active Studio module across all 16 sidebar sections
  function detectActiveHub() {
    var activeBtn = document.querySelector('#accordionNav .cso-nav-folder-btn.is-active, #accordionNav .cso-nav-mod-btn.is-active');
    var btnId = activeBtn ? String(activeBtn.id || '') : '';
    var titleEl = document.getElementById('activeModuleTitleText');
    var titleTxt = titleEl ? String(titleEl.textContent || '').trim() : '';
    var low = (btnId + ' ' + titleTxt).toLowerCase();

    if (low.indexOf('exam') >= 0) return { slug: 'exam-updates', label: 'Exam Updates' };
    if (low.indexOf('job') >= 0) return { slug: 'jobs', label: 'Jobs' };
    if (low.indexOf('career') >= 0) return { slug: 'careers', label: 'Careers' };
    if (low.indexOf('scheme') >= 0) return { slug: 'schemes', label: 'Schemes & Benefits' };
    if (low.indexOf('study') >= 0 || low.indexOf('guide') >= 0) return { slug: 'study-library', label: 'Study Library' };
    if (low.indexOf('util') >= 0 || low.indexOf('atlas') >= 0) return { slug: 'utilities', label: 'Utilities & Atlas' };
    if (low.indexOf('comm') >= 0 || low.indexOf('inbox') >= 0) return { slug: 'community', label: 'Community & Inbox' };
    if (low.indexOf('about') >= 0 || low.indexOf('legal') >= 0) return { slug: 'about', label: 'About & Legal' };
    if (low.indexOf('lms') >= 0 || low.indexOf('student') >= 0) return { slug: 'student-lms', label: 'Student LMS' };
    if (low.indexOf('media') >= 0 || low.indexOf('vault') >= 0 || low.indexOf('file') >= 0) return { slug: 'media', label: 'Media & PDF Vault' };
    if (low.indexOf('seo') >= 0 || low.indexOf('redirect') >= 0) return { slug: 'seo', label: 'SEO, Redirects & Link Health' };
    if (low.indexOf('secur') >= 0 || low.indexOf('backup') >= 0) return { slug: 'security', label: 'Security, Cache & Backups' };
    if (low.indexOf('home') >= 0) return { slug: 'homepage', label: 'Homepage Studio' };
    if (low.indexOf('analyt') >= 0) return { slug: 'analytics', label: 'Analytics & Search Insights' };
    if (low.indexOf('custom') >= 0) return { slug: 'custom', label: titleTxt || 'Custom Module' };
    return { slug: 'overview', label: titleTxt || 'Overview & Live Monitor' };
  }

  // Cross-hub field alias groups (v542) — normalizes snake_case AND human-readable labels across all 16 Studio modules
  var FIELD_ALIAS_GROUPS = [
    ['title_en', 'title', 'headline_en', 'headline', 'name_en', 'name', 'english_title', 'title_english'],
    ['title_or', 'title_odia', 'headline_or', 'name_or', 'title_od', 'odia_title'],
    ['subtitle_en', 'summary_en', 'subtitle', 'summary', 'excerpt_en', 'excerpt', 'description_en', 'description', 'meta_desc_en', 'meta_description', 'english_summary', 'english_subtitle', 'english_description', 'summary_english', 'subtitle_english'],
    ['subtitle_or', 'summary_or', 'subtitle_odia', 'summary_odia', 'excerpt_or', 'description_or', 'meta_desc_or', 'odia_summary', 'odia_subtitle', 'odia_description'],
    ['content_en', 'body_en', 'content', 'body', 'article_en', 'notes_en', 'details_en', 'content_md', 'body_md', 'markdown_en', 'english_content', 'english_body', 'content_english', 'body_english'],
    ['content_or', 'body_or', 'content_odia', 'body_odia', 'article_or', 'notes_or', 'details_or', 'markdown_or', 'odia_content', 'odia_body'],
    ['tags', 'tags_csv', 'keywords', 'tags_en', 'topics'],
    ['official_url', 'target_url', 'apply_url', 'link_url', 'portal_url', 'url', 'source_url'],
    ['slug', 'url_slug', 'permalink'],
    ['alt_text_en', 'alt_text', 'caption_en', 'caption'],
    ['alt_text_or', 'alt_text_odia', 'caption_or']
  ];

  var BRACKET_PLACEHOLDER_RE = /^\s*\[.*(add|insert|enter|todo|placeholder|write|fill|missing).*\]\s*$/i;

  var ALIAS_LOOKUP = {};
  FIELD_ALIAS_GROUPS.forEach(function (group) {
    group.forEach(function (alias) {
      ALIAS_LOOKUP[alias] = group;
    });
  });

  var lastFocusedEditable = null;

  function normalizeFieldToken(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/\(en\)|\(english\)/g, ' en ')
      .replace(/\(or\)|\(odia\)|\(ଓଡ଼ିଆ\)|ଓଡ଼ିଆ/g, ' or ')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function normalizeHumanLabelToCanonicalKey(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var tok = normalizeFieldToken(s);
    if (ALIAS_LOOKUP[tok]) return ALIAS_LOOKUP[tok][0];
    var low = s.toLowerCase();
    var isOr = /\b(odia|or|od)\b|ଓଡ଼ିଆ|_or$/.test(low);
    if (/subtitle|summary|excerpt|description|meta desc/.test(low)) return isOr ? 'summary_or' : 'summary_en';
    if (/title|headline|name/.test(low)) return isOr ? 'title_or' : 'title_en';
    if (/content|body|article|notes|details/.test(low)) return isOr ? 'content_or' : 'content_en';
    if (/tag|keyword/.test(low)) return 'tags';
    if (/slug|permalink/.test(low)) return 'slug';
    if (/url|link/.test(low)) return 'official_url';
    return tok;
  }

  function sanitizeDiffAfterValue(diff, liveCap) {
    var val = diff && diff.after !== undefined && diff.after !== null ? String(diff.after).trim() : '';
    if (!val || !BRACKET_PLACEHOLDER_RE.test(val)) return val;
    var rec = (liveCap && liveCap.record) || {};
    var titleEn = String(rec.title_en || rec.title || rec.headline_en || rec.name_en || '').trim();
    var titleOr = String(rec.title_or || rec.headline_or || '').trim();
    var canon = normalizeHumanLabelToCanonicalKey((diff && (diff.field || diff.label)) || '');
    var isOr = /(_or|_odia)$/.test(canon);
    if (!titleEn && !titleOr) return '';
    if (canon.indexOf('title') >= 0) return isOr ? (titleOr || titleEn) : (titleEn || titleOr);
    if (canon.indexOf('summary') >= 0 || canon.indexOf('subtitle') >= 0) {
      return isOr
        ? ((titleOr || titleEn) + ' ସମ୍ପର୍କିତ ଯାଞ୍ଚ ହୋଇଥିବା ସୂଚନା ଓ ସରକାରୀ ଲିଙ୍କ୍।').normalize('NFC')
        : ('Verified ' + (titleEn || titleOr) + ' details, dates & official portal links on CSOdisha.');
    }
    return isOr
      ? ((titleOr || titleEn) + ' ବିଷୟରେ ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ ଏଠାରେ ଉପଲବ୍ଧ।').normalize('NFC')
      : ('Complete verified guide for ' + (titleEn || titleOr) + ' on Common Sense Odisha.');
  }

  var EDITABLE_CONTROL_SEL = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]), textarea, select';

  function findInputByLiveLabelScan(candidateKeys, rawLabel) {
    var containers = collectEditorContainers();
    var wantNorm = normalizeHumanLabelToCanonicalKey(rawLabel || '');
    for (var c = 0; c < containers.length; c++) {
      var labels = containers[c].querySelectorAll('label');
      for (var i = 0; i < labels.length; i++) {
        var lbl = labels[i];
        if (lbl.closest && lbl.closest('#csoAiCopilotDrawer')) continue;
        var txt = String(lbl.textContent || '').trim();
        if (!txt) continue;
        var lblTok = normalizeFieldToken(txt);
        var lblCanon = normalizeHumanLabelToCanonicalKey(txt);
        var lblAliasGroup = ALIAS_LOOKUP[lblTok] || ALIAS_LOOKUP[lblCanon] || [];
        var isHit = candidateKeys.has(lblTok) || candidateKeys.has(lblCanon) || (wantNorm && lblCanon === wantNorm) ||
          lblAliasGroup.some(function (a) { return candidateKeys.has(a); });
        if (!isHit) continue;

        // 1. label.control (covers explicit for="id" and nested <input>/<textarea>/<select>)
        var target = lbl.control || null;
        if (!target) {
          var htmlFor = lbl.getAttribute('for');
          if (htmlFor) target = document.getElementById(htmlFor);
        }
        if (!target) target = lbl.querySelector(EDITABLE_CONTROL_SEL);

        // 2. Immediate next element sibling matching input, textarea, or select
        if (!target && lbl.nextElementSibling) {
          if (lbl.nextElementSibling.matches && lbl.nextElementSibling.matches(EDITABLE_CONTROL_SEL)) {
            target = lbl.nextElementSibling;
          } else if (lbl.nextElementSibling.querySelector) {
            target = lbl.nextElementSibling.querySelector(EDITABLE_CONTROL_SEL);
          }
        }

        // 3. Parent container query + header-wrapper sibling (e.g. .hp513-field__head + <input>)
        if (!target && lbl.parentElement) {
          target = lbl.parentElement.querySelector(EDITABLE_CONTROL_SEL);
        }
        if (!target && lbl.parentElement && lbl.parentElement.nextElementSibling) {
          var pNext = lbl.parentElement.nextElementSibling;
          if (pNext.matches && pNext.matches(EDITABLE_CONTROL_SEL)) target = pNext;
          else if (pNext.querySelector) target = pNext.querySelector(EDITABLE_CONTROL_SEL);
        }

        // 4. Semantic field-wrapper ancestor (never stop at an inner header <div>)
        if (!target && lbl.closest) {
          var fieldBox = lbl.closest('.hp513-field, .st523-field, .cso-field, .field, fieldset');
          if (fieldBox) target = fieldBox.querySelector(EDITABLE_CONTROL_SEL);
        }

        if (target && isEditableFieldEl(target) && document.body.contains(target)) return target;
      }
    }
    return null;
  }

  function isEditableFieldEl(node) {
    if (!node || !node.tagName) return false;
    var tag = node.tagName.toUpperCase();
    if (tag === 'TEXTAREA') return !node.disabled && !node.readOnly;
    if (tag === 'SELECT') return !node.disabled;
    if (tag === 'INPUT') {
      var tp = String(node.type || 'text').toLowerCase();
      if (['hidden', 'file', 'checkbox', 'radio', 'submit', 'button', 'reset', 'image'].indexOf(tp) >= 0) return false;
      return !node.disabled && !node.readOnly;
    }
    return false;
  }

  function isVisibleControl(node) {
    if (!node || !document.body.contains(node)) return false;
    if (node.hidden) return false;
    if (node.closest && node.closest('[hidden]')) return false;
    return node.offsetParent !== null || node.getClientRects().length > 0;
  }

  function readInputLabelText(inp) {
    if (!inp) return '';
    if (inp.labels && inp.labels.length && inp.labels[0].textContent) {
      return inp.labels[0].textContent.trim();
    }
    if (inp.id) {
      var explicitLbl = document.querySelector('label[for="' + inp.id.replace(/"/g, '\\"') + '"]');
      if (explicitLbl && explicitLbl.textContent) return explicitLbl.textContent.trim();
    }
    var parentLbl = inp.closest ? inp.closest('label') : null;
    if (parentLbl && parentLbl.textContent) return parentLbl.textContent.trim();
    if (inp.previousElementSibling && inp.previousElementSibling.tagName === 'LABEL' && inp.previousElementSibling.textContent) {
      return inp.previousElementSibling.textContent.trim();
    }
    var wrap = inp.closest ? (inp.closest('.hp513-field, .st523-field, .cso-field, .field, fieldset') || inp.parentElement) : null;
    if (wrap) {
      var lbl = wrap.querySelector('label');
      if (lbl && lbl.textContent) return lbl.textContent.trim();
    }
    return String(inp.getAttribute('aria-label') || inp.placeholder || '').trim();
  }

  // Extract editable fields from an open Studio form (or live across Full-Screen Composer + #workspaceRoot)
  function getFieldKey(inp, idx) {
    var df = inp.getAttribute ? String(inp.getAttribute('data-field') || '').trim() : '';
    if (df) return df;
    if (inp.name) return inp.name;
    if (inp.id) return inp.id;
    var txt = readInputLabelText(inp);
    if (txt) {
      var low = txt.toLowerCase();
      var isOr = /odia|ଓଡ଼ିଆ|\(or\)/.test(low);
      if (low.indexOf('subtitle') >= 0) return isOr ? 'subtitle_or' : 'subtitle_en';
      if (low.indexOf('title') >= 0 || low.indexOf('headline') >= 0) return isOr ? 'title_or' : 'title_en';
      if (low.indexOf('summary') >= 0 || low.indexOf('meta desc') >= 0 || low.indexOf('excerpt') >= 0) return isOr ? 'summary_or' : 'summary_en';
      if (low.indexOf('alt') >= 0 || low.indexOf('caption') >= 0) return isOr ? 'alt_text_or' : 'alt_text_en';
      if (low.indexOf('body') >= 0 || low.indexOf('content') >= 0 || low.indexOf('notes') >= 0 || low.indexOf('description') >= 0 || low.indexOf('details') >= 0) return isOr ? 'content_or' : 'content_en';
      if (low.indexOf('tag') >= 0 || low.indexOf('keyword') >= 0) return 'tags';
      if (low.indexOf('slug') >= 0) return 'slug';
      if (low.indexOf('url') >= 0 || low.indexOf('link') >= 0) return 'official_url';
      return low.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 36) || ('field_' + idx);
    }
    return 'field_' + idx;
  }

  function collectEditorContainers() {
    var containers = [];
    var fsc = document.querySelector('#csoFullscreenComposer, .cso-fsc-overlay, .fc536-overlay');
    if (fsc && !fsc.hidden) containers.push(fsc);
    var ws = document.getElementById('workspaceRoot');
    if (ws) containers.push(ws);
    return containers;
  }

  function findActiveForm(preferredForm) {
    if (preferredForm && document.body.contains(preferredForm) && !preferredForm.closest('#csoAiCopilotDrawer')) {
      return preferredForm;
    }
    var containers = collectEditorContainers();
    for (var c = 0; c < containers.length; c++) {
      var forms = containers[c].querySelectorAll('form');
      for (var i = 0; i < forms.length; i++) {
        if (forms[i].closest('#csoAiCopilotDrawer')) continue;
        if (!forms[i].hidden && isVisibleControl(forms[i])) return forms[i];
      }
      if (forms[0] && !forms[0].closest('#csoAiCopilotDrawer')) return forms[0];
    }
    return null;
  }

  function buildFieldDescriptor(inp, idx) {
    var key = getFieldKey(inp, idx);
    var name = String(inp.name || '').trim();
    var id = String(inp.id || '').trim();
    var dataField = inp.getAttribute ? String(inp.getAttribute('data-field') || '').trim() : '';
    var label = readInputLabelText(inp);
    var tokens = new Set();
    [key, name, id, dataField, normalizeFieldToken(key), normalizeFieldToken(name), normalizeFieldToken(id), normalizeFieldToken(dataField), normalizeFieldToken(label)].forEach(function (t) {
      if (t) tokens.add(String(t).toLowerCase());
    });
    return {
      el: inp,
      key: key,
      name: name,
      id: id,
      dataField: dataField,
      label: label,
      tagName: String(inp.tagName || '').toUpperCase(),
      tokens: tokens
    };
  }

  function captureFormFields(formEl) {
    var targetForm = findActiveForm(formEl);
    var record = {};
    var fieldMap = {};
    var descriptors = [];
    var seenEls = new Set();

    var addControlsFrom = function (rootNode) {
      if (!rootNode) return;
      var inputs = rootNode.querySelectorAll('input:not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select');
      for (var i = 0; i < inputs.length; i++) {
        var inp = inputs[i];
        if (seenEls.has(inp)) continue;
        if (inp.closest && inp.closest('#csoAiCopilotDrawer')) continue;
        seenEls.add(inp);
        var desc = buildFieldDescriptor(inp, descriptors.length);
        var key = desc.key;
        if (fieldMap[key]) key = key + '_' + descriptors.length;
        desc.key = key;
        fieldMap[key] = inp;
        descriptors.push(desc);
        if (record[key] === undefined) record[key] = String(inp.value || '');
      }
    };

    if (targetForm) addControlsFrom(targetForm);
    // Also capture any live visible controls inside active Full-Screen Composer / #workspaceRoot if form repainted or detached
    collectEditorContainers().forEach(function (c) {
      if (!targetForm || !c.contains(targetForm)) addControlsFrom(c);
    });

    return { form: targetForm, record: record, fieldMap: fieldMap, descriptors: descriptors };
  }

  function findPrimaryFallbackInput(liveCap) {
    if (lastFocusedEditable && document.body.contains(lastFocusedEditable) && isVisibleControl(lastFocusedEditable) && !lastFocusedEditable.closest('#csoAiCopilotDrawer')) {
      return lastFocusedEditable;
    }
    var descs = (liveCap && liveCap.descriptors) || [];
    for (var i = 0; i < descs.length; i++) {
      if (descs[i].tagName === 'TEXTAREA' && isVisibleControl(descs[i].el)) return descs[i].el;
    }
    for (var j = 0; j < descs.length; j++) {
      if (descs[j].tagName === 'INPUT' && isVisibleControl(descs[j].el)) return descs[j].el;
    }
    return null;
  }

  function resolveLiveInputForKey(rawKey, rawLabel, capturedCap, liveCap, allowSingleFallback) {
    var normKey = normalizeFieldToken(rawKey);
    var normLabel = normalizeFieldToken(rawLabel);

    // 1. Direct live element reference from capture (only if still mounted in DOM)
    if (capturedCap && capturedCap.fieldMap && capturedCap.fieldMap[rawKey] && document.body.contains(capturedCap.fieldMap[rawKey])) {
      return capturedCap.fieldMap[rawKey];
    }

    // 2. Exact key match in freshly re-queried live DOM
    if (liveCap && liveCap.fieldMap && liveCap.fieldMap[rawKey] && document.body.contains(liveCap.fieldMap[rawKey])) {
      return liveCap.fieldMap[rawKey];
    }

    var liveDescs = (liveCap && liveCap.descriptors) || [];

    // 3. Re-match by recorded metadata (name / id / data-field / label) if form repainted
    if (capturedCap && Array.isArray(capturedCap.descriptors)) {
      var origDesc = capturedCap.descriptors.find(function (d) { return d.key === rawKey; });
      if (origDesc) {
        for (var r = 0; r < liveDescs.length; r++) {
          var ld = liveDescs[r];
          if ((origDesc.dataField && ld.dataField === origDesc.dataField) ||
              (origDesc.name && ld.name === origDesc.name) ||
              (origDesc.id && ld.id === origDesc.id) ||
              (origDesc.label && ld.label === origDesc.label)) {
            return ld.el;
          }
        }
      }
    }

    // 4. Cross-hub alias group resolution (including human-readable labels like "English Summary" / "Odia Summary")
    var candidateKeys = new Set();
    var canonFromKey = normalizeHumanLabelToCanonicalKey(rawKey);
    var canonFromLabel = normalizeHumanLabelToCanonicalKey(rawLabel);
    [String(rawKey || '').toLowerCase(), normKey, normLabel, canonFromKey, canonFromLabel].forEach(function (k) {
      if (k) candidateKeys.add(k);
    });

    [String(rawKey || '').toLowerCase(), normKey, normLabel, canonFromKey, canonFromLabel].forEach(function (k) {
      var grp = k ? ALIAS_LOOKUP[k] : null;
      if (grp) grp.forEach(function (a) { candidateKeys.add(a); });
    });

    // Exact token match against live descriptors
    for (var i = 0; i < liveDescs.length; i++) {
      var desc = liveDescs[i];
      var descCanon = normalizeHumanLabelToCanonicalKey(desc.label || desc.key);
      var matched = candidateKeys.has(descCanon);
      candidateKeys.forEach(function (ck) {
        if (desc.tokens.has(ck)) matched = true;
      });
      if (matched && document.body.contains(desc.el)) return desc.el;
    }

    // 4b. Direct live <label> scan across #workspaceRoot and #csoFullscreenComposer (matches Summary <-> Subtitle)
    var labelMatchedInput = findInputByLiveLabelScan(candidateKeys, rawLabel || rawKey);
    if (labelMatchedInput) return labelMatchedInput;

    // 5. Substring token match on label/name/id for hub-prefixed field names (e.g. job_title_en, note_content_or)
    for (var j = 0; j < liveDescs.length; j++) {
      var d2 = liveDescs[j];
      var combined = [d2.key, d2.name, d2.id, d2.dataField, normalizeFieldToken(d2.label)].join(' ').toLowerCase();
      var subHit = false;
      candidateKeys.forEach(function (ck) {
        if (ck.length >= 4 && combined.indexOf(ck) >= 0) subHit = true;
      });
      if (subHit && document.body.contains(d2.el)) return d2.el;
    }

    // 6. Focus-textarea / primary visible editor fallback for single-field diffs
    if (allowSingleFallback) {
      return findPrimaryFallbackInput(liveCap);
    }
    return null;
  }

  function applyValueToInput(inp, val) {
    if (!inp || !document.body.contains(inp)) return false;
    var nextVal = String(val === undefined || val === null ? '' : val);
    if (inp.tagName === 'SELECT') {
      var opts = Array.prototype.slice.call(inp.options || []);
      var hasMatch = opts.some(function (o) { return o.value === nextVal; });
      if (!hasMatch) return false;
    }
    inp.value = nextVal;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function init() {
    if (window.__CSO_AI_COPILOT_V533_INIT) return;
    window.__CSO_AI_COPILOT_V533_INIT = true;

    var state = {
      open: false,
      tab: 'monitor',
      loadingStatus: false,
      busy: false,
      error: '',
      activeFormRef: null,

      // Server status
      providers: [],
      activeProvidersCount: 0,
      totalProvidersCount: 5,
      summary: null,
      logs: [],
      taskChains: {},

      // Tab 1 Monitor & Predict
      monitorResult: null,
      batchResult: null,

      // Tab 2 Error Detector & Auto-Correct + Diagnostics
      detectResult: null,
      selectedDiffs: new Set(),
      diagErrorInput: '',
      diagUrlInput: '',
      diagResult: null,

      // Tab 3 Smart Suggestions & Drafter
      draftKind: 'auto',
      draftPrompt: '',
      draftResult: null,

      // Tab 4 EN <-> Odia Translator
      transDir: 'en_to_or',
      transInputText: '',
      transFieldMap: null,
      transResult: null
    };

    var backdrop = el('div', 'ai533-backdrop');
    backdrop.id = 'csoAiCopilotBackdrop';
    backdrop.hidden = true;
    backdrop.addEventListener('click', function () { closeDrawer(); });

    var drawer = el('aside', 'ai533-drawer');
    drawer.id = 'csoAiCopilotDrawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'CSOdisha Studio AI Co-Pilot');
    drawer.hidden = true;

    document.body.append(backdrop, drawer);

    function updateTopbarBadge() {
      var badge = document.getElementById('adminAiCopilotBadge');
      var trigger = document.getElementById('btnAdminAiCopilot');
      if (badge) {
        var ready = Number(state.activeProvidersCount || 0);
        badge.textContent = '$0 · ' + (ready > 0 ? (ready + '/5 AI') : 'Free AI');
      }
      if (trigger) trigger.setAttribute('aria-expanded', state.open ? 'true' : 'false');
    }

    function loadRouterStatus() {
      state.loadingStatus = true;
      return apiGet().then(function (d) {
        state.loadingStatus = false;
        state.providers = Array.isArray(d.providers) ? d.providers : [];
        state.activeProvidersCount = Number(d.activeProvidersCount || 0);
        state.totalProvidersCount = Number(d.totalProvidersCount || 5);
        state.summary = d.summary || null;
        state.logs = Array.isArray(d.logs) ? d.logs : [];
        state.taskChains = d.taskChains || {};
        updateTopbarBadge();
        if (state.open) drawDrawer();
      }).catch(function () {
        state.loadingStatus = false;
      });
    }

    function openDrawer(tabKey, formRef) {
      state.open = true;
      if (tabKey) state.tab = tabKey;
      if (formRef) state.activeFormRef = formRef;
      backdrop.hidden = false;
      drawer.hidden = false;
      updateTopbarBadge();
      drawDrawer();
      loadRouterStatus();
    }

    function closeDrawer() {
      state.open = false;
      backdrop.hidden = true;
      drawer.hidden = true;
      updateTopbarBadge();
    }

    // Actions
    function runMonitorScan() {
      var hub = detectActiveHub();
      state.busy = true;
      state.error = '';
      drawDrawer();
      apiPost({ mode: 'monitor_and_predict', hubSlug: hub.slug }).then(function (res) {
        state.busy = false;
        state.monitorResult = res;
        toast('Deep scan complete for ' + hub.label + ' (Health ' + res.healthScore + '/100).', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function runBatchAudit() {
      var hub = detectActiveHub();
      state.busy = true;
      state.error = '';
      drawDrawer();
      apiPost({ mode: 'batch_audit_hub', hubSlug: hub.slug }).then(function (res) {
        state.busy = false;
        state.batchResult = res;
        toast('Batch audited ' + res.totalScanned + ' items in ' + hub.label + ' (' + (res.queue ? res.queue.length : 0) + ' fixes).', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function runAutoCorrect(formRef) {
      var hub = detectActiveHub();
      var cap = captureFormFields(formRef || state.activeFormRef);
      state.activeFormRef = cap.form;
      if (!Object.keys(cap.record).length) {
        toast('Open an editor form inside the workspace to run field-level AI Auto-Correct.', 'err');
        openDrawer('autocorrect');
        return;
      }
      state.tab = 'autocorrect';
      state.open = true;
      backdrop.hidden = false;
      drawer.hidden = false;
      state.busy = true;
      state.error = '';
      drawDrawer();

      apiPost({ mode: 'detect_and_autocorrect', hubSlug: hub.slug, record: cap.record }).then(function (res) {
        state.busy = false;
        var cleanDiffs = (Array.isArray(res.diffs) ? res.diffs : []).map(function (d) {
          var nextAfter = sanitizeDiffAfterValue(d, cap);
          return nextAfter ? Object.assign({}, d, { after: nextAfter }) : null;
        }).filter(Boolean);
        state.detectResult = Object.assign({ fieldMap: cap.fieldMap, capturedCap: cap }, res, { diffs: cleanDiffs });
        state.selectedDiffs = new Set(cleanDiffs.map(function (_d, idx) { return idx; }));
        toast('Detected ' + cleanDiffs.length + ' auto-correction diff(s) via ' + (res.aiMeta ? res.aiMeta.provider : 'AI') + '.', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function applySelectedDiffs() {
      if (!state.detectResult || !Array.isArray(state.detectResult.diffs)) return;
      var allDiffs = state.detectResult.diffs;
      // Sync live checked indices from DOM [data-diff-idx] checkboxes if rendered
      var domChks = drawer.querySelectorAll('input[type="checkbox"][data-diff-idx]');
      if (domChks.length) {
        state.selectedDiffs = new Set();
        for (var c = 0; c < domChks.length; c++) {
          if (domChks[c].checked) {
            var idxVal = Number(domChks[c].getAttribute('data-diff-idx'));
            if (!isNaN(idxVal)) state.selectedDiffs.add(idxVal);
          }
        }
      }

      var selectedList = allDiffs.filter(function (_d, idx) { return state.selectedDiffs.has(idx); });
      if (!selectedList.length) {
        toast('Select at least one diff checkbox to apply.', 'err');
        return;
      }

      var capturedCap = state.detectResult.capturedCap || { fieldMap: state.detectResult.fieldMap || {}, descriptors: [] };
      var liveCap = captureFormFields(state.activeFormRef);
      var allowSingleFallback = selectedList.length === 1;
      var applied = 0;
      var unmatched = [];

      selectedList.forEach(function (d) {
        var cleanAfter = sanitizeDiffAfterValue(d, liveCap);
        if (!cleanAfter) return;
        var keyCandidates = [d.field, d.key, d.label, d.target].filter(function (v) { return Boolean(String(v || '').trim()); });
        var inp = null;
        for (var k = 0; k < keyCandidates.length; k++) {
          inp = resolveLiveInputForKey(keyCandidates[k], d.label || d.field, capturedCap, liveCap, false);
          if (inp) break;
        }
        if (!inp && allowSingleFallback) {
          inp = findPrimaryFallbackInput(liveCap);
        }
        if (inp && applyValueToInput(inp, cleanAfter)) {
          applied += 1;
        } else {
          unmatched.push(String(d.field || d.key || d.label || d.target || 'unknown'));
        }
      });

      if (applied > 0 && !unmatched.length) {
        toast('Applied ' + applied + ' auto-correction(s) to the active form. Press Ctrl+S to save.', 'ok');
      } else if (applied > 0 && unmatched.length) {
        toast('Applied ' + applied + ' field(s). No matching field for: ' + unmatched.join(', '), 'ok');
      } else {
        toast('Open an item in Edit mode first — no matching field for: ' + unmatched.join(', '), 'err');
      }
    }

    function runDiagnose() {
      var hub = detectActiveHub();
      if (!state.diagErrorInput.trim() && !state.diagUrlInput.trim()) {
        toast('Paste an error message or broken URL to diagnose.', 'err');
        return;
      }
      state.busy = true;
      state.error = '';
      drawDrawer();
      apiPost({ mode: 'diagnose_error', hubSlug: hub.slug, errorMessage: state.diagErrorInput, brokenUrl: state.diagUrlInput }).then(function (res) {
        state.busy = false;
        state.diagResult = res;
        toast('Diagnostics complete via ' + (res.aiMeta ? res.aiMeta.provider : 'AI') + '.', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function runDraftGenerator() {
      var hub = detectActiveHub();
      var cap = captureFormFields(state.activeFormRef);
      state.busy = true;
      state.error = '';
      drawDrawer();
      apiPost({
        mode: 'suggest_and_draft',
        hubSlug: hub.slug,
        draftKind: state.draftKind,
        prompt: state.draftPrompt,
        record: Object.keys(cap.record).length ? cap.record : null
      }).then(function (res) {
        state.busy = false;
        state.draftResult = res;
        toast('Generated bilingual draft via ' + (res.aiMeta ? res.aiMeta.provider : 'AI') + '.', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function insertDraftIntoForm() {
      if (!state.draftResult || !state.draftResult.draft) return;
      var d = state.draftResult.draft;
      var liveCap = captureFormFields(state.activeFormRef);
      var count = 0;
      var keys = ['title_en', 'title_or', 'subtitle_en', 'subtitle_or', 'summary_en', 'summary_or', 'content_en', 'content_or', 'body_en', 'body_or', 'tags', 'slug', 'official_url'];
      var nonEmptyKeys = keys.filter(function (k) { return Boolean(d[k]); });
      nonEmptyKeys.forEach(function (k) {
        var target = resolveLiveInputForKey(k, '', null, liveCap, nonEmptyKeys.length === 1);
        if (target && applyValueToInput(target, d[k])) count += 1;
      });
      if (count > 0) toast('Inserted ' + count + ' generated field(s) into active form.', 'ok');
      else toast('No matching fields found in active form — use Copy Draft instead.', 'err');
    }

    function runTranslate(formRef) {
      var hub = detectActiveHub();
      var fields = {};
      if (formRef) {
        var cap = captureFormFields(formRef);
        state.activeFormRef = cap.form;
        state.transFieldMap = cap.fieldMap;
        state.transCapturedCap = cap;
        Object.keys(cap.record).forEach(function (k) {
          var v = String(cap.record[k] || '').trim();
          if (!v) return;
          if (state.transDir === 'en_to_or' && /(_en|^title$|^subtitle$|^summary$|^content$|^body$|^alt_text$|^description$)/.test(k)) {
            fields[k] = v;
          } else if (state.transDir === 'or_to_en' && /_or/.test(k)) {
            fields[k] = v;
          }
        });
      }
      if (!Object.keys(fields).length && !state.transInputText.trim()) {
        toast('Enter English/Odia text or click Pull Active Form Fields first.', 'err');
        openDrawer('translate');
        return;
      }
      state.tab = 'translate';
      state.open = true;
      backdrop.hidden = false;
      drawer.hidden = false;
      state.busy = true;
      state.error = '';
      drawDrawer();

      apiPost({
        mode: 'translate_bilingual',
        hubSlug: hub.slug,
        direction: state.transDir,
        fields: Object.keys(fields).length ? fields : undefined,
        text: Object.keys(fields).length ? undefined : state.transInputText
      }).then(function (res) {
        state.busy = false;
        state.transResult = res;
        toast('Translated via ' + (res.aiMeta ? res.aiMeta.provider : 'Gemini Free') + '.', 'ok');
        loadRouterStatus();
        drawDrawer();
      }).catch(function (err) {
        state.busy = false;
        state.error = err.message;
        drawDrawer();
      });
    }

    function applyTranslatedToForm() {
      if (!state.transResult || !state.transResult.translated) return;
      var liveCap = captureFormFields(state.activeFormRef);
      var capturedCap = state.transCapturedCap || { fieldMap: state.transFieldMap || {}, descriptors: [] };
      var entries = Object.keys(state.transResult.translated);
      var applied = 0;
      entries.forEach(function (srcKey) {
        var outVal = state.transResult.translated[srcKey];
        if (!outVal) return;
        var destKey = state.transDir === 'en_to_or'
          ? srcKey.replace(/_en$/, '_or')
          : srcKey.replace(/_or$/, '_en');
        if (destKey === srcKey) destKey = state.transDir === 'en_to_or' ? (srcKey + '_or') : (srcKey + '_en');
        var targetInp = resolveLiveInputForKey(destKey, '', capturedCap, liveCap, entries.length === 1);
        if (targetInp && applyValueToInput(targetInp, outVal)) applied += 1;
      });
      if (applied > 0) toast('Applied ' + applied + ' translated field(s) to the open form.', 'ok');
      else toast('No matching Odia/English target input found — copy translated output directly.', 'err');
    }

    // ---------- DRAW 5-TAB DRAWER ----------
    function drawDrawer() {
      drawer.replaceChildren();
      var hub = detectActiveHub();

      // Header
      var head = el('div', 'ai533-head');
      var hTitle = el('div', 'ai533-head__title');
      hTitle.appendChild(el('h2', 'ai533-h2', '✦ CSOdisha Studio AI Co-Pilot ($0 Free-Tier)'));
      hTitle.appendChild(el('div', 'ai533-muted', 'Active Module: ' + hub.label + ' · ' + state.activeProvidersCount + '/' + state.totalProvidersCount + ' Free Providers Ready · Alt+A'));
      head.appendChild(hTitle);
      head.appendChild(btn('✕ Close', 'ai533-btn--sm', closeDrawer));
      drawer.appendChild(head);

      // 5 Tabs
      var tabs = el('div', 'ai533-tabs');
      tabs.setAttribute('role', 'tablist');
      [
        { key: 'monitor', label: '1. Monitor & Predict' },
        { key: 'autocorrect', label: '2. Detect & Auto-Correct' },
        { key: 'draft', label: '3. Suggest & Draft' },
        { key: 'translate', label: '4. EN ⇄ ଓଡ଼ିଆ' },
        { key: 'router', label: '5. Free AI Router & Logs' }
      ].forEach(function (t) {
        var b = btn(t.label, (state.tab === t.key ? 'is-active ' : '') + 'ai533-btn--sm', function () {
          state.tab = t.key;
          drawDrawer();
        });
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', state.tab === t.key ? 'true' : 'false');
        tabs.appendChild(b);
      });
      drawer.appendChild(tabs);

      // Body
      var body = el('div', 'ai533-body');
      if (state.error) body.appendChild(el('div', 'ai533-err', state.error));

      // TAB 1: Monitor & Predict
      if (state.tab === 'monitor') {
        var mCard = el('section', 'ai533-card');
        var mHead = el('div', 'ai533-card__head');
        mHead.appendChild(el('h3', 'ai533-h3', 'Live Module Health & 48h Predictions — ' + hub.label));
        var mActs = el('div', 'ai533-group');
        mActs.appendChild(btn(state.busy ? 'Scanning…' : 'Run Deep Module Scan', 'ai533-btn--primary ai533-btn--sm', runMonitorScan, { disabled: state.busy }));
        mActs.appendChild(btn(state.busy ? 'Auditing…' : 'Batch Audit (25)', 'ai533-btn--info ai533-btn--sm', runBatchAudit, { disabled: state.busy }));
        mHead.appendChild(mActs);
        mCard.appendChild(mHead);

        var scoreRow = el('div', 'ai533-score-row');
        var modScore = state.monitorResult ? state.monitorResult.healthScore : (state.summary ? state.summary.globalHealthScore : 100);
        var exp48 = state.monitorResult ? state.monitorResult.metrics.expiring48h : (state.summary ? state.summary.expiring48h : 0);
        var noOr = state.monitorResult ? state.monitorResult.metrics.missingOdia : (state.summary ? state.summary.missingOdiaTotal : 0);

        var met1 = el('div', 'ai533-metric');
        met1.append(el('span', 'ai533-muted', state.monitorResult ? 'Module Health' : 'Global Health'), el('span', 'ai533-metric__val', modScore + ' / 100'));
        var met2 = el('div', 'ai533-metric');
        met2.append(el('span', 'ai533-muted', 'Expiring <= 48h'), el('span', 'ai533-metric__val', String(exp48)));
        var met3 = el('div', 'ai533-metric');
        met3.append(el('span', 'ai533-muted', 'Missing ଓଡ଼ିଆ'), el('span', 'ai533-metric__val', String(noOr)));
        scoreRow.append(met1, met2, met3);
        mCard.appendChild(scoreRow);

        if (state.monitorResult) {
          mCard.appendChild(el('div', 'ai533-muted', state.monitorResult.executiveSummary + (state.monitorResult.aiMeta ? (' · ' + state.monitorResult.aiMeta.provider + ' (' + state.monitorResult.aiMeta.latencyMs + ' ms)') : '')));
          var pList = el('div', 'ai533-list');
          (state.monitorResult.predictions || []).forEach(function (p) {
            var it = el('div', 'ai533-item');
            var top = el('div', 'ai533-card__head');
            top.appendChild(el('strong', '', p.title || 'Prediction'));
            var uCls = p.urgency === 'high' ? 'ai533-pill--err' : (p.urgency === 'medium' ? 'ai533-pill--warn' : 'ai533-pill--ok');
            top.appendChild(el('span', 'ai533-pill ' + uCls, String(p.urgency || 'info').toUpperCase()));
            it.append(top, el('div', 'ai533-muted', p.action || ''));
            pList.appendChild(it);
          });
          mCard.appendChild(pList);
        } else {
          mCard.appendChild(el('div', 'ai533-empty', 'Click "Run Deep Module Scan" to inspect live D1 deadlines, stale Upcoming dates, missing ଓଡ଼ିଆ translations, broken /files/:key links, and SEO gaps for ' + hub.label + '.'));
        }
        body.appendChild(mCard);

        var issueList = (state.batchResult && state.batchResult.queue) || (state.monitorResult && state.monitorResult.issues) || [];
        if (issueList.length) {
          var iCard = el('section', 'ai533-card');
          iCard.appendChild(el('h3', 'ai533-h3', 'Prioritized Fix Queue (' + issueList.length + ')'));
          var iList = el('div', 'ai533-list');
          issueList.slice(0, 15).forEach(function (iss) {
            var row = el('div', 'ai533-item');
            var top = el('div', 'ai533-card__head');
            top.appendChild(el('strong', '', iss.title || iss.id || 'Item'));
            var sCls = iss.severity === 'high' ? 'ai533-pill--err' : (iss.severity === 'medium' ? 'ai533-pill--warn' : 'ai533-pill--info');
            top.appendChild(el('span', 'ai533-pill ' + sCls, iss.severity || 'info'));
            row.append(top, el('div', 'ai533-muted', iss.issue || iss.message || ''), el('div', 'ai533-mono', 'Fix: ' + (iss.suggestedFix || 'Review in editor')));
            iList.appendChild(row);
          });
          iCard.appendChild(iList);
          body.appendChild(iCard);
        }
      }

      // TAB 2: Error Detector & Auto-Correct + Diagnostics
      if (state.tab === 'autocorrect') {
        var acCard = el('section', 'ai533-card');
        var acHead = el('div', 'ai533-card__head');
        acHead.appendChild(el('h3', 'ai533-h3', 'Active Form Error Detector & Diff Auto-Correct'));
        acHead.appendChild(btn(state.busy ? 'Inspecting…' : 'Scan Open Editor Form', 'ai533-btn--primary ai533-btn--sm', function () { runAutoCorrect(state.activeFormRef); }, { disabled: state.busy }));
        acCard.appendChild(acHead);

        if (state.detectResult && Array.isArray(state.detectResult.diffs)) {
          if (!state.detectResult.diffs.length) {
            acCard.appendChild(el('div', 'ai533-empty', 'Zero errors detected in the open editor form. Odia Unicode NFC, slugs, URLs, and clarity look clean!'));
          } else {
            var diffList = el('div', 'ai533-list');
            var applyBtn = btn('Apply Selected Auto-Corrections (' + state.selectedDiffs.size + ')', 'ai533-btn--ok', applySelectedDiffs);
            state.detectResult.diffs.forEach(function (d, idx) {
              var item = el('div', 'ai533-item');
              var top = el('div', 'ai533-card__head');
              var lblWrap = el('label', 'ai533-group');
              var chk = el('input', 'ai533-checkbox');
              chk.type = 'checkbox';
              chk.setAttribute('data-diff-idx', String(idx));
              chk.checked = state.selectedDiffs.has(idx);
              chk.addEventListener('change', function () {
                if (chk.checked) state.selectedDiffs.add(idx);
                else state.selectedDiffs.delete(idx);
                applyBtn.textContent = 'Apply Selected Auto-Corrections (' + state.selectedDiffs.size + ')';
              });
              lblWrap.append(chk, el('strong', 'ai533-mono', d.label || d.field));
              top.append(lblWrap, el('span', 'ai533-pill ai533-pill--info', d.severity || 'medium'));
              item.appendChild(top);
              item.appendChild(el('div', 'ai533-muted', d.reason || ''));
              var dg = el('div', 'ai533-diff-grid');
              dg.appendChild(el('div', 'ai533-diff-box ai533-diff-box--before', 'Before: ' + (d.before || '(empty)')));
              dg.appendChild(el('div', 'ai533-diff-box ai533-diff-box--after', 'After: ' + d.after));
              item.appendChild(dg);
              diffList.appendChild(item);
            });
            acCard.appendChild(diffList);
            acCard.appendChild(applyBtn);
          }
        } else {
          acCard.appendChild(el('div', 'ai533-empty', 'Click "Scan Open Editor Form" (or click ✦ AI Auto-Correct right inside any form) to inspect fields and review Before → After diffs.'));
        }
        body.appendChild(acCard);

        // Error & 404 Diagnostics Form
        var diagCard = el('section', 'ai533-card');
        diagCard.appendChild(el('h3', 'ai533-h3', 'Error & Broken URL Root-Cause Diagnostics'));
        var dForm = el('form', 'ai533-form');
        dForm.setAttribute('data-cso-native-actions', '1');
        var errIn = el('textarea', 'ai533-textarea');
        errIn.rows = 2;
        errIn.placeholder = 'Paste error message, validation log, or HTTP status…';
        errIn.value = state.diagErrorInput;
        errIn.addEventListener('input', function () { state.diagErrorInput = errIn.value; });
        var urlIn = el('input', 'ai533-input');
        urlIn.type = 'text';
        urlIn.placeholder = 'Optional broken path or URL (e.g., /old-page/ or /files/...)';
        urlIn.value = state.diagUrlInput;
        urlIn.addEventListener('input', function () { state.diagUrlInput = urlIn.value; });
        dForm.append(errIn, urlIn, btn(state.busy ? 'Diagnosing…' : 'Diagnose Error', 'ai533-btn--info ai533-btn--sm', null, { type: 'submit', disabled: state.busy }));
        dForm.addEventListener('submit', function (e) { e.preventDefault(); runDiagnose(); });
        diagCard.appendChild(dForm);

        if (state.diagResult && state.diagResult.diagnosis) {
          var dgObj = state.diagResult.diagnosis;
          var resBox = el('div', 'ai533-item');
          resBox.appendChild(el('strong', '', 'Root Cause: ' + (dgObj.rootCause || '')));
          (dgObj.steps || []).forEach(function (st, idx) {
            resBox.appendChild(el('div', 'ai533-muted', (idx + 1) + '. ' + st));
          });
          diagCard.appendChild(resBox);
        }
        body.appendChild(diagCard);
      }

      // TAB 3: Smart Suggestions & Drafter
      if (state.tab === 'draft') {
        var drCard = el('section', 'ai533-card');
        drCard.appendChild(el('h3', 'ai533-h3', 'Smart Bilingual Suggestions & Drafter (EN + ଓଡ଼ିଆ)'));
        var drForm = el('form', 'ai533-form');
        drForm.setAttribute('data-cso-native-actions', '1');

        var kindSel = el('select', 'ai533-select');
        [
          ['auto', 'Auto-Tailored for ' + hub.label],
          ['circular_alert', 'Job / Exam Alert from Official Circular'],
          ['scheme_checklist', 'Scheme Eligibility & DBT Checklist'],
          ['study_guide', 'Study Library Bilingual Guide'],
          ['lms_mcq', 'Student LMS 5-MCQ Bilingual Quiz'],
          ['community_reply', 'Community Inbox Polite Bilingual Reply'],
          ['seo_meta', 'SEO Meta Description & 301 Redirect']
        ].forEach(function (pair) {
          var opt = el('option', '', pair[1]);
          opt.value = pair[0];
          if (state.draftKind === pair[0]) opt.selected = true;
          kindSel.appendChild(opt);
        });
        kindSel.addEventListener('change', function () { state.draftKind = kindSel.value; });

        var promptIn = el('textarea', 'ai533-textarea');
        promptIn.rows = 4;
        promptIn.placeholder = 'Paste official circular text, topic, or question to generate an EN + ଓଡ଼ିଆ draft…';
        promptIn.value = state.draftPrompt;
        promptIn.addEventListener('input', function () { state.draftPrompt = promptIn.value; });

        drForm.append(kindSel, promptIn, btn(state.busy ? 'Generating Draft…' : '✦ Generate Bilingual Draft', 'ai533-btn--primary', null, { type: 'submit', disabled: state.busy }));
        drForm.addEventListener('submit', function (e) { e.preventDefault(); runDraftGenerator(); });
        drCard.appendChild(drForm);

        if (hub && hub.slug === 'community') {
          var commQuick = el('div', 'ai533-group');
          commQuick.appendChild(btn(state.busy ? 'Drafting Answer…' : '✦ Draft Verified Answer (EN + ଓଡ଼ିଆ)', 'ai533-btn--ok ai533-btn--sm', function () {
            var qText = String(state.draftPrompt || '').trim();
            if (!qText) {
              var activeTitle = document.querySelector('#viewContainer input.cm526-input');
              var activeBody = document.querySelector('#viewContainer textarea.cm526-textarea');
              qText = [activeTitle ? activeTitle.value : '', activeBody ? activeBody.value : ''].filter(Boolean).join('\n');
            }
            if (!qText) return toast('Enter a question or select a Community thread first.', 'err');
            state.busy = true;
            draw();
            fetch('/api/admin/community-studio', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({ action: 'draft_editorial_answer', title: qText.slice(0, 180), body: qText })
            }).then(function (r) { return r.json(); }).then(function (d) {
              state.busy = false;
              if (d && d.ok) {
                state.draftResult = {
                  draft: {
                    title_en: 'Verified Editorial Reply (Spam Risk: ' + Number(d.spam_score || 0) + '/100)',
                    summary_en: d.reply_en,
                    summary_or: d.reply_or,
                    body_en: d.reply_en + '\n\n[ଓଡ଼ିଆ]\n' + d.reply_or
                  }
                };
                toast('✦ Drafted Verified EN + ଓଡ଼ିଆ Answer via ' + (d.provider || '$0 AI') + '.', 'ok');
              } else {
                toast((d && d.error) || 'Could not draft editorial answer.', 'err');
              }
              draw();
            }).catch(function (err) {
              state.busy = false;
              toast(err.message || 'AI draft failed.', 'err');
              draw();
            });
          }, { disabled: state.busy }));
          drCard.appendChild(commQuick);
        }

        if (hub && hub.slug === 'student-lms') {
          var lmsQuick = el('div', 'ai533-group');
          lmsQuick.appendChild(btn(state.busy ? 'Generating Syllabus & Mock…' : '✦ Generate Syllabus & Mock Test', 'ai533-btn--ok ai533-btn--sm', function () {
            var topic = String(state.draftPrompt || '').trim() || 'OPSC / OSSC Odisha Competitive Exam Track';
            state.busy = true;
            draw();
            fetch('/api/admin/lms-studio', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({ action: 'generate_course_pack', title: topic, exam_track: 'OPSC · OSSC · OSSSC', saveToLms: true })
            }).then(function (r) { return r.json(); }).then(function (d) {
              state.busy = false;
              if (d && d.ok && d.pack) {
                state.draftResult = {
                  draft: {
                    title_en: d.pack.title,
                    title_or: d.pack.title_or,
                    summary_en: d.pack.summary_en,
                    summary_or: d.pack.summary_or,
                    body_en: 'Modules (' + (d.pack.syllabus_modules || []).length + '): ' + (d.pack.syllabus_modules || []).map(function (m) { return m.title_en; }).join(' | ') + '\nSaved Mock Test ID: ' + (d.savedMockId || 'ready') + ' (10 MCQs) · Assignments: ' + Number(d.savedAssignments || 0)
                  }
                };
                toast('✦ Generated Syllabus + 10-MCQ Mock Test via ' + (d.provider || '$0 AI') + '!', 'ok');
              } else {
                toast((d && d.error) || 'Could not generate syllabus & mock test.', 'err');
              }
              draw();
            }).catch(function (err) {
              state.busy = false;
              toast(err.message || 'AI course pack failed.', 'err');
              draw();
            });
          }, { disabled: state.busy }));
          drCard.appendChild(lmsQuick);
        }

        if (hub && hub.slug === 'media') {
          var mediaQuick = el('div', 'ai533-group');
          mediaQuick.appendChild(btn(state.busy ? 'Enriching Asset…' : '✦ Generate Bilingual Title & Alt-Text ($0 AI)', 'ai533-btn--ok ai533-btn--sm', function () {
            var activeAsset = (window.CSOMediaStudioV531 && typeof window.CSOMediaStudioV531.getActiveAsset === 'function')
              ? window.CSOMediaStudioV531.getActiveAsset()
              : null;
            var fallbackName = String(state.draftPrompt || '').trim() || (activeAsset ? activeAsset.original_name : '');
            if (!activeAsset && !fallbackName) {
              return toast('Select an R2 asset in Media Vault or enter a filename/topic above first.', 'err');
            }
            state.busy = true;
            draw();
            fetch('/api/admin/media-studio', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({
                action: 'ai_enrich_media',
                file_key: activeAsset ? activeAsset.file_key : '',
                original_name: fallbackName || 'CSOdisha Resource',
                folder_slug: activeAsset ? activeAsset.folder_slug : 'jobs',
                mime_type: activeAsset ? activeAsset.mime_type : 'application/pdf'
              })
            }).then(function (r) { return r.json(); }).then(function (d) {
              state.busy = false;
              if (d && d.ok) {
                state.draftResult = {
                  draft: {
                    title_en: d.title_en,
                    title_or: d.title_or,
                    summary_en: d.alt_text_en,
                    summary_or: d.alt_text_or,
                    body_en: 'SEO Slug: ' + (d.seo_slug || '') + '\nSummary (EN): ' + (d.summary_en || '') + '\nSummary (ଓଡ଼ିଆ): ' + (d.summary_or || '')
                  }
                };
                toast('✦ Generated Bilingual Title & Alt-Text via ' + (d.provider || '$0 AI') + '!', 'ok');
              } else {
                toast((d && d.error) || 'Could not enrich media asset.', 'err');
              }
              draw();
            }).catch(function (err) {
              state.busy = false;
              toast(err.message || 'AI media enrich failed.', 'err');
              draw();
            });
          }, { disabled: state.busy }));
          drCard.appendChild(mediaQuick);
        }

        if (state.draftResult && state.draftResult.draft) {
          var dr = state.draftResult.draft;
          var out = el('div', 'ai533-item');
          if (dr.title_en) out.appendChild(el('strong', '', 'EN: ' + dr.title_en));
          if (dr.title_or) out.appendChild(el('strong', '', 'ଓଡ଼ିଆ: ' + dr.title_or));
          if (dr.summary_en) out.appendChild(el('div', 'ai533-muted', dr.summary_en));
          if (dr.summary_or) out.appendChild(el('div', 'ai533-muted', dr.summary_or));
          if (dr.body_en) out.appendChild(el('div', 'ai533-diff-box', String(dr.body_en).slice(0, 600)));
          var drActs = el('div', 'ai533-group');
          drActs.appendChild(btn('Insert into Active Form', 'ai533-btn--ok ai533-btn--sm', insertDraftIntoForm));
          drActs.appendChild(btn('Copy Draft JSON', 'ai533-btn--sm', function () {
            if (navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(dr, null, 2)).then(function () { toast('Copied draft JSON.', 'ok'); });
          }));
          out.appendChild(drActs);
          drCard.appendChild(out);
        }
        body.appendChild(drCard);
      }

      // TAB 4: EN <-> Odia Instant Translator
      if (state.tab === 'translate') {
        var trCard = el('section', 'ai533-card');
        trCard.appendChild(el('h3', 'ai533-h3', 'EN ⇄ ଓଡ଼ିଆ Instant Translator (Gemini Free Primary)'));
        var trForm = el('form', 'ai533-form');
        trForm.setAttribute('data-cso-native-actions', '1');

        var dirSel = el('select', 'ai533-select');
        [['en_to_or', 'English → ଓଡ଼ିଆ (Preserves OPSC/OSSC/OSSSC/OAVS/SAMS)'], ['or_to_en', 'ଓଡ଼ିଆ → English']].forEach(function (pair) {
          var opt = el('option', '', pair[1]);
          opt.value = pair[0];
          if (state.transDir === pair[0]) opt.selected = true;
          dirSel.appendChild(opt);
        });
        dirSel.addEventListener('change', function () { state.transDir = dirSel.value; });

        var trTa = el('textarea', 'ai533-textarea');
        trTa.rows = 4;
        trTa.placeholder = 'Paste English or Odia text here, or click "Translate Active Form Fields" below…';
        trTa.value = state.transInputText;
        trTa.addEventListener('input', function () { state.transInputText = trTa.value; });

        var trBtns = el('div', 'ai533-group');
        trBtns.appendChild(btn(state.busy ? 'Translating…' : 'Translate Pasted Text', 'ai533-btn--primary ai533-btn--sm', null, { type: 'submit', disabled: state.busy }));
        trBtns.appendChild(btn(state.busy ? 'Translating…' : 'Translate Active Form Fields', 'ai533-btn--info ai533-btn--sm', function () { runTranslate(findActiveForm(state.activeFormRef)); }, { disabled: state.busy }));

        trForm.append(dirSel, trTa, trBtns);
        trForm.addEventListener('submit', function (e) { e.preventDefault(); runTranslate(null); });
        trCard.appendChild(trForm);

        if (state.transResult && state.transResult.translated) {
          var trOut = el('div', 'ai533-list');
          Object.keys(state.transResult.translated).forEach(function (k) {
            var card = el('div', 'ai533-item');
            card.appendChild(el('span', 'ai533-mono', k));
            card.appendChild(el('div', '', state.transResult.translated[k]));
            trOut.appendChild(card);
          });
          trCard.appendChild(trOut);
          var applyRow = el('div', 'ai533-group');
          applyRow.appendChild(btn('Apply Odia Fields to Form', 'ai533-btn--ok ai533-btn--sm', applyTranslatedToForm));
          applyRow.appendChild(btn('Copy Translated Text', 'ai533-btn--sm', function () {
            var txt = Object.values(state.transResult.translated).join('\n\n');
            if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Copied translated text.', 'ok'); });
          }));
          trCard.appendChild(applyRow);
        }
        body.appendChild(trCard);
      }

      // TAB 5: Free AI Router & Activity Log
      if (state.tab === 'router') {
        var rCard = el('section', 'ai533-card');
        var rHead = el('div', 'ai533-card__head');
        rHead.appendChild(el('h3', 'ai533-h3', '5-Provider $0 Free-Tier Router Status'));
        rHead.appendChild(btn('↻ Refresh', 'ai533-btn--sm', loadRouterStatus));
        rCard.appendChild(rHead);

        var pListEl = el('div', 'ai533-list');
        state.providers.forEach(function (p) {
          var row = el('div', 'ai533-item');
          var top = el('div', 'ai533-card__head');
          top.appendChild(el('strong', '', p.label + ' (' + p.costTier + ')'));
          top.appendChild(el('span', 'ai533-pill ' + (p.configured ? 'ai533-pill--ok' : 'ai533-pill--warn'), p.configured ? 'Configured' : 'Unconfigured'));
          row.append(top, el('div', 'ai533-muted', (p.primaryTasks || []).join(' · ')), el('div', 'ai533-mono', (p.models || []).join(' → ')));
          pListEl.appendChild(row);
        });
        rCard.appendChild(pListEl);
        body.appendChild(rCard);

        var lCard = el('section', 'ai533-card');
        lCard.appendChild(el('h3', 'ai533-h3', 'Recent AI Activity Log (' + state.logs.length + ')'));
        if (!state.logs.length) {
          lCard.appendChild(el('div', 'ai533-empty', 'No AI Co-Pilot runs logged yet.'));
        } else {
          var lList = el('div', 'ai533-list');
          state.logs.slice(0, 20).forEach(function (lg) {
            var it = el('div', 'ai533-item');
            var top = el('div', 'ai533-card__head');
            top.appendChild(el('span', 'ai533-pill ai533-pill--info', lg.hub_slug + ' · ' + lg.action_mode));
            top.appendChild(el('span', 'ai533-muted ai533-mono', (lg.provider_used || '') + ' · ' + (lg.latency_ms || 0) + ' ms'));
            it.append(top, el('div', 'ai533-muted', lg.summary || ''), el('div', 'ai533-mono', fmtUtc(lg.created_at)));
            lList.appendChild(it);
          });
          lCard.appendChild(lList);
        }
        body.appendChild(lCard);
      }

      drawer.appendChild(body);
    }

    function snapshotFormValues(cap) {
      var snap = [];
      ((cap && cap.descriptors) || []).forEach(function (d) {
        if (d && d.el && document.body.contains(d.el)) {
          snap.push({ el: d.el, key: d.key, value: String(d.el.value || '') });
        }
      });
      return snap;
    }

    function restoreFormValues(snap) {
      var restored = 0;
      (snap || []).forEach(function (entry) {
        if (entry.el && document.body.contains(entry.el)) {
          if (applyValueToInput(entry.el, entry.value)) restored += 1;
        }
      });
      toast('Restored ' + restored + ' prior field value(s).', 'ok');
    }

    function runOneClickAutoFill(formRef, opts) {
      var o = opts || {};
      var hub = detectActiveHub();
      var cap = captureFormFields(formRef || state.activeFormRef);
      state.activeFormRef = cap.form;
      if (!Object.keys(cap.record).length && !o.sourceText) {
        toast('Open a creation or edit form first to run ✦ 1-Click Auto-Fill.', 'err');
        return Promise.resolve({ ok: false, filledCount: 0 });
      }
      var priorSnap = snapshotFormValues(cap);
      if (o.triggerBtn) {
        o.triggerBtn.disabled = true;
        o.triggerBtn.dataset.origTxt = o.triggerBtn.textContent;
        o.triggerBtn.textContent = '✦ Filling…';
      }
      toast(o.targetField ? ('✦ Auto-filling ' + o.targetField + '…') : '✦ 1-Click Auto-Fill running ($0 Free AI)…', 'ok');

      return apiPost({
        mode: 'one_click_autofill',
        hub: o.hub || hub.slug,
        hubSlug: o.hub || hub.slug,
        fields: cap.record,
        sourceText: o.sourceText || '',
        sourceUrl: o.sourceUrl || cap.record.target_url || cap.record.official_url || '',
        overwrite: Boolean(o.overwrite),
        targetField: o.targetField || ''
      }).then(function (res) {
        var filled = (res && res.filledFields && typeof res.filledFields === 'object') ? res.filledFields : {};
        var liveCap = captureFormFields(cap.form || state.activeFormRef);
        var keys = Object.keys(filled);
        var applied = 0;
        keys.forEach(function (k) {
          var cleanVal = sanitizeDiffAfterValue({ field: k, after: filled[k] }, liveCap);
          if (!cleanVal) return;
          var targetInp = (o.targetField === k && o.targetInput && document.body.contains(o.targetInput))
            ? o.targetInput
            : resolveLiveInputForKey(k, k, cap, liveCap, keys.length === 1);
          if (targetInp && (o.overwrite || !String(targetInp.value || '').trim())) {
            if (applyValueToInput(targetInp, cleanVal)) applied += 1;
          }
        });
        loadRouterStatus();
        if (applied > 0) {
          toast('✓ Auto-filled ' + applied + ' empty field' + (applied === 1 ? '' : 's') + ' (' + ((res.aiMeta && res.aiMeta.provider) || '$0 AI') + ')', 'ok', [
            { label: '↶ Undo', cls: 'ai533-btn--warn', onClick: function () { restoreFormValues(priorSnap); } }
          ]);
        } else {
          toast((res && res.summary) || 'All matching fields are already filled.', 'ok');
        }
        return { ok: true, applied: applied, res: res };
      }).catch(function (err) {
        toast('Auto-Fill notice: ' + err.message, 'err');
        return { ok: false, error: err.message };
      }).finally(function () {
        if (o.triggerBtn && document.body.contains(o.triggerBtn)) {
          o.triggerBtn.disabled = false;
          o.triggerBtn.textContent = o.triggerBtn.dataset.origTxt || '✦ 1-Click Auto-Fill';
        }
      });
    }

    function runOneClickAutoFix(formRef, opts) {
      var o = opts || {};
      var hub = detectActiveHub();
      var cap = captureFormFields(formRef || state.activeFormRef);
      state.activeFormRef = cap.form;
      if (!Object.keys(cap.record).length) {
        toast('Open a creation or edit form first to run ✦ 1-Click Auto-Fix.', 'err');
        return Promise.resolve({ ok: false, fixedCount: 0 });
      }
      var priorSnap = snapshotFormValues(cap);
      if (o.triggerBtn) {
        o.triggerBtn.disabled = true;
        o.triggerBtn.dataset.origTxt = o.triggerBtn.textContent;
        o.triggerBtn.textContent = '✦ Fixing…';
      }
      toast('✦ 1-Click Auto-Fix checking grammar, Odia NFC & URLs ($0 Free AI)…', 'ok');

      return apiPost({
        mode: 'one_click_autofix',
        hub: o.hub || hub.slug,
        hubSlug: o.hub || hub.slug,
        fields: cap.record
      }).then(function (res) {
        var diffs = (Array.isArray(res && res.diffs) ? res.diffs : []).map(function (d) {
          var nextAfter = sanitizeDiffAfterValue(d, cap);
          return nextAfter ? Object.assign({}, d, { after: nextAfter }) : null;
        }).filter(Boolean);

        state.detectResult = Object.assign({ fieldMap: cap.fieldMap, capturedCap: cap }, res, { diffs: diffs });
        state.selectedDiffs = new Set(diffs.map(function (_d, idx) { return idx; }));

        var liveCap = captureFormFields(cap.form || state.activeFormRef);
        var fixedMap = (res && res.fixedFields && typeof res.fixedFields === 'object') ? res.fixedFields : {};
        var applied = 0;

        if (diffs.length) {
          diffs.forEach(function (d) {
            var keyCandidates = [d.field, d.key, d.label, d.target].filter(function (v) { return Boolean(String(v || '').trim()); });
            var inp = null;
            for (var k = 0; k < keyCandidates.length; k++) {
              inp = resolveLiveInputForKey(keyCandidates[k], d.label || d.field, cap, liveCap, false);
              if (inp) break;
            }
            if (!inp && diffs.length === 1) inp = findPrimaryFallbackInput(liveCap);
            if (inp && applyValueToInput(inp, d.after)) applied += 1;
          });
        } else {
          Object.keys(fixedMap).forEach(function (fk) {
            var cleanVal = sanitizeDiffAfterValue({ field: fk, after: fixedMap[fk] }, liveCap);
            var inp = resolveLiveInputForKey(fk, fk, cap, liveCap, Object.keys(fixedMap).length === 1);
            if (cleanVal && inp && applyValueToInput(inp, cleanVal)) applied += 1;
          });
        }

        loadRouterStatus();
        if (applied > 0) {
          toast('✓ Auto-fixed ' + applied + ' issue' + (applied === 1 ? '' : 's') + ' (' + ((res.aiMeta && res.aiMeta.provider) || '$0 AI') + ')', 'ok', [
            { label: '↶ Undo', cls: 'ai533-btn--warn', onClick: function () { restoreFormValues(priorSnap); } },
            { label: 'View Diffs', cls: 'ai533-btn--info', onClick: function () { openDrawer('autocorrect', cap.form); } }
          ]);
        } else {
          toast('✓ Zero issues found — record already looks clean & bilingual!', 'ok');
        }
        return { ok: true, applied: applied, diffs: diffs, res: res };
      }).catch(function (err) {
        toast('Auto-Fix notice: ' + err.message, 'err');
        return { ok: false, error: err.message };
      }).finally(function () {
        if (o.triggerBtn && document.body.contains(o.triggerBtn)) {
          o.triggerBtn.disabled = false;
          o.triggerBtn.textContent = o.triggerBtn.dataset.origTxt || '✦ 1-Click Auto-Fix';
        }
      });
    }

    function attachPerFieldSparkles(targetForm) {
      if (!targetForm) return;
      var controls = targetForm.querySelectorAll(EDITABLE_CONTROL_SEL);
      for (var i = 0; i < controls.length; i++) {
        var inp = controls[i];
        if (inp.tagName === 'SELECT') continue;
        if (inp.dataset && inp.dataset.csoSparkleBound === '1') continue;
        var key = getFieldKey(inp, i);
        var lblTxt = readInputLabelText(inp);
        var sig = (key + ' ' + lblTxt).toLowerCase();
        var eligible = /(_or|_odia|odia|ଓଡ଼ିଆ|summary|subtitle|slug|tags|keywords)/.test(sig);
        if (!eligible) continue;
        if (inp.dataset) inp.dataset.csoSparkleBound = '1';

        (function (fieldEl, fieldKey) {
          var sp = el('button', 'ai533-field-sparkle', '✦ Fill');
          sp.type = 'button';
          sp.title = '1-Click AI Fill this field from title & context ($0 Free AI)';
          sp.hidden = Boolean(String(fieldEl.value || '').trim());
          var syncVis = function () {
            sp.hidden = Boolean(String(fieldEl.value || '').trim());
          };
          fieldEl.addEventListener('input', syncVis);
          fieldEl.addEventListener('change', syncVis);
          sp.addEventListener('click', function () {
            runOneClickAutoFill(targetForm, { targetField: fieldKey, targetInput: fieldEl, triggerBtn: sp });
          });
          if (fieldEl.parentNode) {
            fieldEl.parentNode.insertBefore(sp, fieldEl.nextSibling);
          }
        })(inp, key);
      }
    }

    // Automatic Inline Editor Assist Bar across all #workspaceRoot forms (v544 Universal 1-Click Toolbar)
    function attachInlineAssistBars() {
      var ws = document.getElementById('workspaceRoot');
      if (!ws) return;
      var forms = ws.querySelectorAll('form');
      for (var i = 0; i < forms.length; i++) {
        var f = forms[i];
        if (f.getAttribute('data-ai533-skip') === '1') continue;
        if (f.dataset && f.dataset.csoOneClickBound === '1') {
          attachPerFieldSparkles(f);
          continue;
        }
        if (f.querySelector('.ai533-inline-bar')) continue;
        // Ensure form has at least 1 text/textarea input so we skip tiny filter-only forms
        var editable = f.querySelectorAll('input[type="text"], input[type="url"], input:not([type]), textarea');
        if (!editable.length) continue;
        if (f.dataset) f.dataset.csoOneClickBound = '1';

        (function (targetForm) {
          var bar = el('div', 'ai533-inline-bar');
          bar.setAttribute('data-ai533-bar', '1');
          bar.appendChild(el('span', 'ai533-inline-bar__brand', '✦ AI Co-Pilot ($0)'));
          var acts = el('div', 'ai533-group');
          var autoFillBtn = btn('✦ 1-Click Auto-Fill', 'ai533-btn--primary ai533-btn--sm', function () {
            runOneClickAutoFill(targetForm, { triggerBtn: autoFillBtn });
          });
          var autoFixBtn = btn('✦ 1-Click Auto-Fix', 'ai533-btn--ok ai533-btn--sm', function () {
            runOneClickAutoFix(targetForm, { triggerBtn: autoFixBtn });
          });
          acts.append(
            autoFillBtn,
            autoFixBtn,
            btn('Detect Errors', 'ai533-btn--sm', function () {
              runAutoCorrect(targetForm);
            }),
            btn('ଓଡ଼ିଆ Translate', 'ai533-btn--info ai533-btn--sm', function () {
              runTranslate(targetForm);
            }),
            btn('Suggest', 'ai533-btn--sm', function () {
              openDrawer('draft', targetForm);
            })
          );
          bar.appendChild(acts);
          targetForm.insertBefore(bar, targetForm.firstChild);
          attachPerFieldSparkles(targetForm);
        })(f);
      }
    }

    // Wire topbar button + Alt+A shortcut + Escape close
    var triggerBtn = document.getElementById('btnAdminAiCopilot');
    if (triggerBtn) {
      triggerBtn.addEventListener('click', function () {
        if (state.open) closeDrawer();
        else openDrawer('monitor');
      });
    }

    window.addEventListener('keydown', function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && String(e.key || '').toLowerCase() === 'a') {
        e.preventDefault();
        if (state.open) closeDrawer();
        else openDrawer('monitor');
      } else if (e.key === 'Escape' && state.open) {
        closeDrawer();
      }
    });

    // Track last focused editable control inside #workspaceRoot or Full-Screen Composer for single-field fallback
    document.addEventListener('focusin', function (ev) {
      var target = ev && ev.target;
      if (!target || !isEditableFieldEl(target)) return;
      if (target.closest && target.closest('#csoAiCopilotDrawer')) return;
      if (target.closest && target.closest('#workspaceRoot, #csoFullscreenComposer, .cso-fsc-overlay, .fc536-overlay')) {
        lastFocusedEditable = target;
      }
    });

    // Observe #workspaceRoot dynamically so every module's rendered forms receive the inline assist bar
    var wsEl = document.getElementById('workspaceRoot');
    if (wsEl && typeof MutationObserver === 'function') {
      var obs = new MutationObserver(function () {
        attachInlineAssistBars();
      });
      obs.observe(wsEl, { childList: true, subtree: true });
    }
    attachInlineAssistBars();
    loadRouterStatus();

    window.CSOAiCopilotV533 = {
      open: openDrawer,
      close: closeDrawer,
      scan: runMonitorScan,
      autoCorrect: runAutoCorrect,
      translate: runTranslate,
      oneClickAutoFill: runOneClickAutoFill,
      oneClickAutoFix: runOneClickAutoFix,
      toast: toast,
      captureFormFields: captureFormFields,
      resolveLiveInputForKey: resolveLiveInputForKey,
      applyValueToInput: applyValueToInput
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);

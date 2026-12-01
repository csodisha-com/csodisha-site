/**
 * CSOdisha Studio — Full-Screen Split-Screen Creation & Editing Studio + Real-Like Live Preview + $0 AI Suite (v536)
 * Features:
 *  - Auto-launches 100vw x 100vh Split-Screen Studio on Create triggers & adds a prominent
 *    "⛶ Full-Screen Studio & Live Preview" button on every native Studio form across all 16 modules.
 *  - Cleanly mounts the native <form> into the left pane and restores it to its original slot on exit.
 *  - 10-second localStorage Auto-Save Draft Recovery with 1-click Restore banner.
 *  - Clean Word / Google Docs Paste Formatter (strips non-semantic styling -> clean semantic headings/lists/tables).
 *  - Client-Side Auto-WebP Phone Photo Resizer (max-width 1600px, 0.82 quality for >450 KB JPEG/PNG).
 *  - On-Device 1080x1080 Bilingual Social & Telegram Share Card PNG Generator with scannable QR code.
 *  - Integrated $0 AI Command Deck wired to POST /api/admin/studio-ai (X-CSO-CSRF: 1).
 *  - Right-hand 120ms debounced Live Public Preview (Desktop/Mobile 390px, Daylight/Obsidian, EN/ଓଡ଼ିଆ).
 * Strict CSP: 100% safe DOM APIs only (createElement / textContent / replaceChildren, zero unsafe HTML injection or inline styles).
 */
(function (win) {
  'use strict';

  var DRAFT_PREFIX = 'cso_fc536_draft_v1::';
  var CREATE_BTN_RE = /^\s*(?:\+\s*)?(?:new|create|add\s+new|compose|write\s+new)\b/i;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function detectActiveHubSlug() {
    var activeBtn = document.querySelector(
      '#accordionNav .cso-nav-folder-btn.is-active, #accordionNav .cso-nav-mod-btn.is-active, .studio-nav-item.active, .studio-nav-item.is-active, [data-studio-tab].active'
    );
    var titleEl = document.getElementById('activeModuleTitleText');
    var sig = (
      (activeBtn ? (activeBtn.id || '') + ' ' + (activeBtn.getAttribute('data-nav') || '') + ' ' + (activeBtn.getAttribute('data-tab') || '') + ' ' + (activeBtn.textContent || '') : '') +
      ' ' +
      (titleEl ? (titleEl.textContent || '') : '')
    ).toLowerCase();

    if (sig.indexOf('study') !== -1 || sig.indexOf('guide') !== -1) return 'study-library';
    if (sig.indexOf('exam') !== -1) return 'exam-updates';
    if (sig.indexOf('job') !== -1) return 'jobs';
    if (sig.indexOf('career') !== -1) return 'careers';
    if (sig.indexOf('scheme') !== -1) return 'schemes';
    if (sig.indexOf('util') !== -1 || sig.indexOf('atlas') !== -1) return 'utilities';
    if (sig.indexOf('comm') !== -1 || sig.indexOf('inbox') !== -1) return 'community';
    if (sig.indexOf('about') !== -1 || sig.indexOf('legal') !== -1) return 'about';
    if (sig.indexOf('lms') !== -1 || sig.indexOf('student') !== -1) return 'student-lms';
    if (sig.indexOf('media') !== -1 || sig.indexOf('vault') !== -1 || sig.indexOf('file') !== -1) return 'media';
    if (sig.indexOf('seo') !== -1 || sig.indexOf('redirect') !== -1) return 'seo';
    if (sig.indexOf('sec') !== -1 || sig.indexOf('backup') !== -1) return 'security';
    if (sig.indexOf('home') !== -1) return 'homepage';
    if (sig.indexOf('analyt') !== -1) return 'analytics';
    return 'study-library';
  }

  function dispatchFieldChange(input) {
    if (!input) return;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function setInputValue(input, val) {
    if (!input) return;
    var nextVal = String(val == null ? '' : val);
    if (input.tagName === 'SELECT') {
      var opts = Array.prototype.slice.call(input.options || []);
      var hasMatch = opts.some(function (o) { return o.value === nextVal; });
      if (!hasMatch) return;
    }
    input.value = nextVal;
    dispatchFieldChange(input);
  }

  function findFormField(form, patterns) {
    if (!form) return null;
    var controls = Array.prototype.slice.call(
      form.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]), textarea, select')
    );
    for (var p = 0; p < patterns.length; p += 1) {
      var rx = patterns[p];
      for (var i = 0; i < controls.length; i += 1) {
        var c = controls[i];
        var lbl = '';
        if (c.closest && c.closest('label')) lbl = c.closest('label').textContent || '';
        else if (c.parentElement) lbl = c.parentElement.textContent || '';
        var df = c.getAttribute ? (c.getAttribute('data-field') || '') : '';
        var hay = (c.name || '') + ' ' + (c.id || '') + ' ' + df + ' ' + (c.placeholder || '') + ' ' + lbl.slice(0, 110);
        if (rx.test(hay)) return c;
      }
    }
    return null;
  }

  function resolveComposerDiffTarget(form, fieldKey, fieldLabel, allowFallback) {
    var copilot = win.CSOAiCopilotV533;
    if (copilot && typeof copilot.captureFormFields === 'function' && typeof copilot.resolveLiveInputForKey === 'function') {
      var liveCap = copilot.captureFormFields(form);
      var hit = copilot.resolveLiveInputForKey(fieldKey, fieldLabel, null, liveCap, Boolean(allowFallback));
      if (hit) return hit;
    }
    var liveF = collectFormSnapshot(form).fields;
    var k = String(fieldKey || '').trim().toLowerCase();
    var aliasMap = {
      title_en: liveF.titleEn, title: liveF.titleEn, headline_en: liveF.titleEn, headline: liveF.titleEn, name_en: liveF.titleEn, name: liveF.titleEn,
      title_or: liveF.titleOr, title_odia: liveF.titleOr, headline_or: liveF.titleOr, name_or: liveF.titleOr,
      summary_en: liveF.sumEn, subtitle_en: liveF.sumEn, subtitle: liveF.sumEn, summary: liveF.sumEn, excerpt_en: liveF.sumEn, excerpt: liveF.sumEn, description_en: liveF.sumEn, description: liveF.sumEn,
      summary_or: liveF.sumOr, subtitle_or: liveF.sumOr, subtitle_odia: liveF.sumOr, summary_odia: liveF.sumOr, excerpt_or: liveF.sumOr, description_or: liveF.sumOr,
      body_en: liveF.bodyEn, content_en: liveF.bodyEn, content: liveF.bodyEn, body: liveF.bodyEn, article_en: liveF.bodyEn, notes_en: liveF.bodyEn, details_en: liveF.bodyEn,
      body_or: liveF.bodyOr, content_or: liveF.bodyOr, content_odia: liveF.bodyOr, body_odia: liveF.bodyOr, article_or: liveF.bodyOr, notes_or: liveF.bodyOr, details_or: liveF.bodyOr,
      tags: liveF.tagsEl, tags_csv: liveF.tagsEl, keywords: liveF.tagsEl, tags_en: liveF.tagsEl,
      slug: liveF.slugEl, official_url: liveF.officialEl, target_url: liveF.officialEl
    };
    if (aliasMap[k]) return aliasMap[k];
    if (allowFallback) {
      return liveF.bodyEn || liveF.sumEn || liveF.titleEn || (form ? form.querySelector('textarea, input[type="text"], input:not([type])') : null);
    }
    return null;
  }

  function collectFormSnapshot(form) {
    var titleEn = findFormField(form, [/title_en/i, /headline_en/i, /name_en/i, /title.*english/i, /title\s*\(en\)/i, /\bheadline\b/i, /^title\b/i]);
    var titleOr = findFormField(form, [/title_or/i, /title_odia/i, /headline_or/i, /name_or/i, /title.*ଓଡ଼ିଆ/i, /odia.*title/i]);
    var slugEl = findFormField(form, [/\bslug\b/i, /url slug/i]);
    var sumEn = findFormField(form, [/summary_en/i, /subtitle_en/i, /excerpt_en/i, /description_en/i, /subtitle\s*\(en\)/i, /summary.*english/i, /short.*desc/i, /\bsubtitle\b/i, /\bexcerpt\b/i]);
    var sumOr = findFormField(form, [/summary_or/i, /subtitle_or/i, /summary_odia/i, /subtitle_odia/i, /excerpt_or/i, /description_or/i, /subtitle.*ଓଡ଼ିଆ/i, /summary.*ଓଡ଼ିଆ/i]);
    var bodyEn = findFormField(form, [/body_en/i, /content_en/i, /article_en/i, /notes_en/i, /details_en/i, /full.*english/i, /description.*english/i, /notes.*body/i]);
    var bodyOr = findFormField(form, [/body_or/i, /content_or/i, /article_or/i, /notes_or/i, /details_or/i, /content_odia/i, /full.*ଓଡ଼ିଆ/i, /odia.*body/i]);
    var catEl = findFormField(form, [/category_slug/i, /dedicated category/i, /\bcategory\b/i]);
    var subEl = findFormField(form, [/subcategory_slug/i, /sub-category/i]);
    var pdfEl = findFormField(form, [/pdf_url/i, /study pdf url/i, /notification_pdf/i]);
    var tagsEl = findFormField(form, [/\btags\b/i, /tags_csv/i, /tags_en/i, /subject.*topic/i, /keywords/i]);
    var datesEl = findFormField(form, [/last_date/i, /exam_date/i, /publish_at/i, /deadline/i]);
    var eligEl = findFormField(form, [/eligib/i, /qualification/i, /beneficiar/i]);
    var officialEl = findFormField(form, [/official_url/i, /target_url/i, /apply_url/i, /portal.*url/i]);

    var attachments = [];
    if (pdfEl && pdfEl.value.trim()) {
      attachments.push({ format: 'PDF', title: 'Primary Study / Official Document', url: pdfEl.value.trim() });
    }
    form.querySelectorAll('.st523-att-row').forEach(function (row) {
      var s = row.querySelector('select');
      var ins = row.querySelectorAll('input');
      if (ins.length >= 2 && ins[1].value.trim()) {
        attachments.push({
          format: (s && s.value ? s.value : 'PDF').toUpperCase(),
          title: ins[0].value.trim() || 'Study Attachment',
          url: ins[1].value.trim()
        });
      }
    });
    var photos = [];
    form.querySelectorAll('.st523-photo-row').forEach(function (row) {
      var ins = row.querySelectorAll('input');
      if (ins.length >= 1 && ins[0].value.trim()) {
        photos.push({
          url: ins[0].value.trim(),
          capEn: (ins[1] && ins[1].value.trim()) || 'Study Diagram',
          capOr: (ins[2] && ins[2].value.trim()) || ''
        });
      }
    });

    return {
      fields: {
        titleEn: titleEn, titleOr: titleOr, slugEl: slugEl,
        sumEn: sumEn, sumOr: sumOr, bodyEn: bodyEn, bodyOr: bodyOr,
        catEl: catEl, subEl: subEl, pdfEl: pdfEl, tagsEl: tagsEl,
        datesEl: datesEl, eligEl: eligEl, officialEl: officialEl
      },
      values: {
        title_en: titleEn ? titleEn.value.trim() : '',
        title_or: titleOr ? titleOr.value.trim() : '',
        slug: slugEl ? slugEl.value.trim() : '',
        summary_en: sumEn ? sumEn.value.trim() : '',
        summary_or: sumOr ? sumOr.value.trim() : '',
        body_en: bodyEn ? bodyEn.value.trim() : '',
        body_or: bodyOr ? bodyOr.value.trim() : '',
        category_slug: catEl ? catEl.value.trim() : '',
        subcategory_slug: subEl ? subEl.value.trim() : '',
        tags: tagsEl ? tagsEl.value.trim() : '',
        dates: datesEl ? datesEl.value.trim() : '',
        eligibility: eligEl ? eligEl.value.trim() : '',
        official_url: officialEl ? officialEl.value.trim() : ''
      },
      attachments: attachments,
      photos: photos
    };
  }

  /**
   * Strips non-semantic Word / Google Docs inline styles, spans & classes into clean semantic
   * headings (<h2>/<h3>), paragraphs (<p>), lists (<ul>/<li>), and tables (<table>) or clean Markdown.
   */
  function cleanPastedFormatting(rawInput, outputFormat) {
    var raw = String(rawInput || '').trim();
    if (!raw) return '';
    var stripped = raw
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(?:script|style|meta|link|xml|o:p)\b[\s\S]*?<\/(?:script|style|xml|o:p)>/gi, '')
      .replace(/\s+(?:style|class|id|dir|lang|face|size|color|align|width|height|border|cellpadding|cellspacing|data-[a-z0-9-]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/<\/?(?:span|font|o:p|w:[a-z0-9-]+)\b[^>]*>/gi, '');

    if (outputFormat === 'html') {
      // Preserve clean semantic <h2>, <h3>, <p>, <ul>, <li>, <table>, <tr>, <th>, <td>
      var semanticHtml = stripped
        .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, '<h2>$1</h2>')
        .replace(/<h[4-6]\b[^>]*>([\s\S]*?)<\/h[4-6]>/gi, '<h3>$1</h3>')
        .replace(/<(?!\/?(?:h2|h3|p|ul|ol|li|table|thead|tbody|tr|th|td|br)\b)[^>]+>/gi, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return semanticHtml.normalize('NFC');
    }

    var cleaned = stripped
      .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, '\n## $1\n')
      .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
      .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
      .replace(/<h[4-6]\b[^>]*>([\s\S]*?)<\/h[4-6]>/gi, '\n### $1\n')
      .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
      .replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, function (_, inner) {
        var cells = [];
        inner.replace(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi, function (_m, c) {
          cells.push(c.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
          return '';
        });
        return cells.length ? ('\n| ' + cells.join(' | ') + ' |\n') : '\n';
      })
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(?:p|div|section|article|ul|ol|table|thead|tbody)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return cleaned.normalize('NFC');
  }

  /**
   * Client-Side Auto-WebP Phone Photo Resizer (max-width 1600px, 0.82 quality for >450 KB JPEG/PNG).
   */
  async function compressImageIfNeeded(file, opts) {
    var options = opts || {};
    if (!file || options.losslessOriginal) return file;
    var type = String(file.type || '').toLowerCase();
    var isCandidate = (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png') && file.size > 450 * 1024;
    if (!isCandidate || typeof document === 'undefined') return file;

    try {
      var imgUrl = URL.createObjectURL(file);
      var img = await new Promise(function (resolve, reject) {
        var i = new Image();
        i.onload = function () { resolve(i); };
        i.onerror = reject;
        i.src = imgUrl;
      });
      URL.revokeObjectURL(imgUrl);

      var maxW = Number(options.maxWidth || 1600);
      var scale = img.naturalWidth > maxW ? (maxW / img.naturalWidth) : 1;
      var w = Math.max(1, Math.round(img.naturalWidth * scale));
      var h = Math.max(1, Math.round(img.naturalHeight * scale));

      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, w, h);

      var blob = await new Promise(function (resolve) {
        canvas.toBlob(resolve, 'image/webp', Number(options.quality || 0.82));
      });
      if (!blob || blob.size >= file.size) return file;
      var baseName = String(file.name || 'photo').replace(/\.[a-z0-9]+$/i, '') + '.webp';
      return new File([blob], baseName, { type: 'image/webp' });
    } catch (_) {
      return file;
    }
  }

  /**
   * On-Device 1080x1080 Bilingual Social & Telegram Share Card PNG Generator with scannable QR code.
   */
  async function downloadShareCardPng(snapshot, hubSlug) {
    var v = snapshot.values;
    var titleEn = v.title_en || 'Common Sense Odisha Study Note';
    var titleOr = v.title_or || 'ଓଡ଼ିଶା ପରୀକ୍ଷା ଅଧ୍ୟୟନ ନୋଟ୍ସ';
    var catLabel = (v.category_slug && v.category_slug !== 'general-notes')
      ? v.category_slug.replace(/-/g, ' ').toUpperCase()
      : hubSlug.toUpperCase();
    var slug = v.slug || titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72) || 'study-note';
    var canonPath = '/study-library/' + slug;
    if (hubSlug === 'study-library' && v.category_slug && v.category_slug !== 'general-notes') {
      canonPath = v.subcategory_slug
        ? '/study-library/' + v.category_slug + '/' + v.subcategory_slug + '/' + slug + '/'
        : '/study-library/' + v.category_slug + '/' + slug + '/';
    } else if (hubSlug !== 'study-library') {
      canonPath = '/' + hubSlug + '/' + slug;
    }
    var canonUrl = 'https://csodisha.com' + canonPath;

    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resolve live CSS semantic tokens so zero hardcoded colors are needed
    var cs = getComputedStyle(document.documentElement);
    var bgColor = cs.getPropertyValue('--cso-bg').trim() || 'white';
    var surfaceColor = cs.getPropertyValue('--cso-surface').trim() || 'white';
    var accentColor = cs.getPropertyValue('--cso-accent').trim() || 'teal';
    var accentInk = cs.getPropertyValue('--cso-accent-ink').trim() || 'white';
    var inkColor = cs.getPropertyValue('--cso-ink').trim() || 'black';
    var mutedColor = cs.getPropertyValue('--cso-ink-muted').trim() || 'gray';
    var borderColor = cs.getPropertyValue('--cso-border').trim() || 'lightgray';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 1080, 1080);

    // Top accent bar
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 1080, 22);

    // Main Card Container
    ctx.fillStyle = surfaceColor;
    ctx.fillRect(54, 72, 972, 936);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 72, 972, 936);

    // Category Badge
    ctx.fillStyle = accentColor;
    ctx.fillRect(96, 120, Math.min(860, 48 + catLabel.length * 16), 54);
    ctx.fillStyle = accentInk;
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(catLabel.slice(0, 44), 120, 156);

    function drawWrapped(text, x, y, maxW, lineH, maxLines, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      var words = String(text || '').split(/\s+/);
      var line = '';
      var curY = y;
      var lines = 0;
      for (var i = 0; i < words.length; i += 1) {
        var test = line ? (line + ' ' + words[i]) : words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, curY);
          curY += lineH;
          lines += 1;
          line = words[i];
          if (lines >= maxLines - 1) break;
        } else {
          line = test;
        }
      }
      if (line && lines < maxLines) {
        ctx.fillText(line, x, curY);
        curY += lineH;
      }
      return curY;
    }

    var y = drawWrapped(titleEn, 96, 252, 880, 62, 4, 'bold 50px system-ui, -apple-system, sans-serif', inkColor);
    y = drawWrapped(titleOr, 96, y + 22, 880, 52, 3, '600 36px system-ui, "Noto Sans Oriya", sans-serif', accentColor);
    if (v.summary_en) {
      drawWrapped(v.summary_en, 96, Math.min(y + 24, 650), 880, 38, 3, '400 26px system-ui, sans-serif', mutedColor);
    }

    // Bottom Branding + Scannable QR Code
    ctx.fillStyle = borderColor;
    ctx.fillRect(96, 756, 888, 2);

    ctx.fillStyle = inkColor;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('Common Sense Odisha', 96, 822);
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('csodisha.com', 96, 868);
    ctx.fillStyle = mutedColor;
    ctx.font = '400 22px system-ui, sans-serif';
    ctx.fillText('Free Bilingual Odisha Study Notes, Jobs & Schemes', 96, 912);
    ctx.fillText('Scan QR to open full interactive notes & PDFs', 96, 948);

    // Draw on-device scannable QR SVG onto canvas via window.CSOQrSvg (/admin/qr-svg.js)
    if (win.CSOQrSvg && typeof win.CSOQrSvg.renderSvg === 'function') {
      try {
        var svgNode = win.CSOQrSvg.renderSvg(canonUrl, 'QR');
        var svgText = new XMLSerializer().serializeToString(svgNode);
        var svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
        var qrUrl = URL.createObjectURL(svgBlob);
        var qrImg = await new Promise(function (resolve, reject) {
          var i = new Image();
          i.onload = function () { resolve(i); };
          i.onerror = reject;
          i.src = qrUrl;
        });
        ctx.fillStyle = 'white';
        ctx.fillRect(776, 778, 204, 204);
        ctx.drawImage(qrImg, 788, 790, 180, 180);
        URL.revokeObjectURL(qrUrl);
      } catch (_) {}
    }

    var dl = document.createElement('a');
    dl.href = canvas.toDataURL('image/png');
    dl.download = (slug || 'csodisha-card') + '-share-card.png';
    dl.click();
  }

  // ============================================================================
  // FULL-SCREEN SPLIT-SCREEN COMPOSER CONTROLLER
  // ============================================================================
  var activeSession = null;

  function draftStorageKey(hubSlug, form) {
    var snap = collectFormSnapshot(form);
    var recId = snap.values.slug || 'new-draft';
    return DRAFT_PREFIX + hubSlug + '::' + recId;
  }

  function serializeAllControls(form) {
    var map = {};
    var controls = form.querySelectorAll('input:not([type="file"]), textarea, select');
    controls.forEach(function (c, idx) {
      var k = (c.name || c.id || c.placeholder || ('f_' + idx)).slice(0, 80);
      if (c.type === 'checkbox' || c.type === 'radio') map[k] = !!c.checked;
      else map[k] = c.value;
    });
    return map;
  }

  function restoreAllControls(form, savedMap) {
    if (!form || !savedMap) return;
    var controls = form.querySelectorAll('input:not([type="file"]), textarea, select');
    controls.forEach(function (c, idx) {
      var k = (c.name || c.id || c.placeholder || ('f_' + idx)).slice(0, 80);
      if (!(k in savedMap)) return;
      if (c.type === 'checkbox' || c.type === 'radio') c.checked = !!savedMap[k];
      else c.value = String(savedMap[k] == null ? '' : savedMap[k]);
      dispatchFieldChange(c);
    });
  }

  async function callStudioAi(payload) {
    var res = await fetch('/api/admin/studio-ai', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSO-CSRF': '1'
      },
      body: JSON.stringify(payload)
    });
    var data = await res.json().catch(function () { return { ok: false, error: 'HTTP ' + res.status }; });
    if (!res.ok || !data.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  function renderProseInto(container, rawText, tocOut) {
    container.replaceChildren();
    var text = String(rawText || '').trim();
    if (!text) {
      container.appendChild(el('p', 'fc536-trigger-meta', 'Start typing in the editor on the left to see your live formatted public article preview…'));
      return;
    }
    // Normalize light semantic HTML tags if pasted into clean Markdown-like lines for safe DOM rendering
    var normalized = text
      .replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, function (_, inner) {
        var cells = [];
        inner.replace(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi, function (_m, c) {
          cells.push(c.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
          return '';
        });
        return cells.length ? ('\n| ' + cells.join(' | ') + ' |\n') : '\n';
      })
      .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
      .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
      .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?(?:p|div|ul|ol|table|thead|tbody)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '');

    var lines = normalized.split(/\r?\n/);
    var ul = null;
    var tableRows = [];

    function flushTable() {
      if (!tableRows.length) return;
      var cleanRows = tableRows.filter(function (cells) {
        return !cells.every(function (c) { return /^[-:]+$/.test(c); });
      });
      if (cleanRows.length) {
        var wrap = el('div', 'fc536-pv-table-wrap');
        var tbl = el('table', 'fc536-pv-table');
        var thead = document.createElement('thead');
        var hr = document.createElement('tr');
        cleanRows[0].forEach(function (c) { hr.appendChild(el('th', '', c)); });
        thead.appendChild(hr);
        tbl.appendChild(thead);
        if (cleanRows.length > 1) {
          var tbody = document.createElement('tbody');
          cleanRows.slice(1).forEach(function (r) {
            var tr = document.createElement('tr');
            r.forEach(function (c) { tr.appendChild(el('td', '', c)); });
            tbody.appendChild(tr);
          });
          tbl.appendChild(tbody);
        }
        wrap.appendChild(tbl);
        container.appendChild(wrap);
      }
      tableRows = [];
    }

    lines.forEach(function (rawLine) {
      var line = rawLine.trim();
      if (!line) {
        ul = null;
        flushTable();
        return;
      }
      if (/^\|.+\|$/.test(line)) {
        ul = null;
        var cells = line.slice(1, -1).split('|').map(function (c) { return c.trim(); });
        if (cells.length >= 2) {
          tableRows.push(cells);
          return;
        }
      } else {
        flushTable();
      }
      if (line.indexOf('### ') === 0) {
        ul = null;
        var h3Txt = line.slice(4).trim();
        container.appendChild(el('h3', '', h3Txt));
        if (tocOut) tocOut.push(h3Txt);
      } else if (line.indexOf('## ') === 0) {
        ul = null;
        var h2Txt = line.slice(3).trim();
        container.appendChild(el('h2', '', h2Txt));
        if (tocOut) tocOut.push(h2Txt);
      } else if (line.indexOf('- ') === 0 || line.indexOf('* ') === 0) {
        if (!ul) {
          ul = el('ul', '');
          container.appendChild(ul);
        }
        ul.appendChild(el('li', '', line.slice(2).trim()));
      } else {
        ul = null;
        container.appendChild(el('p', '', line));
      }
    });
    flushTable();
  }

  function readDrillsFromForm(form) {
    var mcqs = [];
    var flashcards = [];
    try {
      if (form && form.dataset && form.dataset.csoMcqs) {
        var parsedM = JSON.parse(form.dataset.csoMcqs);
        if (Array.isArray(parsedM)) mcqs = parsedM;
      }
    } catch (_) {}
    try {
      if (form && form.dataset && form.dataset.csoFlashcards) {
        var parsedF = JSON.parse(form.dataset.csoFlashcards);
        if (Array.isArray(parsedF)) flashcards = parsedF;
      }
    } catch (_) {}
    return { mcqs: mcqs, flashcards: flashcards };
  }

  function detachFormListeners(sess) {
    if (!sess || !sess.form) return;
    if (sess.onInput) sess.form.removeEventListener('input', sess.onInput);
    if (sess.onChange) sess.form.removeEventListener('change', sess.onChange);
    if (sess.onSubmit) sess.form.removeEventListener('submit', sess.onSubmit);
  }

  function closeFullscreen() {
    cancelPendingRouteWatcher();
    if (!activeSession) return;
    if (activeSession.autosaveTimer) window.clearInterval(activeSession.autosaveTimer);
    if (activeSession.previewTimer) window.clearTimeout(activeSession.previewTimer);
    detachFormListeners(activeSession);
    if (activeSession.form && activeSession.placeholder && activeSession.placeholder.parentNode) {
      activeSession.placeholder.parentNode.insertBefore(activeSession.form, activeSession.placeholder);
      activeSession.placeholder.parentNode.removeChild(activeSession.placeholder);
    }
    if (activeSession.overlay && activeSession.overlay.parentNode) {
      activeSession.overlay.parentNode.removeChild(activeSession.overlay);
    }
    document.removeEventListener('keydown', activeSession.onKeyDown);
    win.removeEventListener('cso:studio-form-repainted', activeSession.onRepainted);
    activeSession = null;
  }

  var SLASH_COMMANDS = [
    { cmd: '/h2', label: 'H2 Section Heading', insert: '## Section Heading\n' },
    { cmd: '/h3', label: 'H3 Sub-Heading', insert: '### Sub-Section\n' },
    { cmd: '/table', label: 'Comparison Table', insert: '| Aspect | Details | Odisha Exam Relevance |\n| --- | --- | --- |\n| Key Point | Verified detail | OPSC / OSSC / OSSSC |\n' },
    { cmd: '/callout', label: 'Exam Tip Callout', insert: '### Odisha Exam Tip\n- High-yield takeaway for OPSC, OSSC & OSSSC revision.\n' },
    { cmd: '/vault', label: 'Insert from R2 / Cloud Vault', action: 'vault' },
    { cmd: '/mcq', label: 'Generate 5 MCQs + Flashcards ($0 AI)', action: 'mcq' }
  ];

  function buildLineDiffView(beforeText, afterText) {
    var box = el('div', 'fc536-diff-box');
    var bLines = String(beforeText || '').split(/\r?\n/);
    var aLines = String(afterText || '').split(/\r?\n/);
    var aSet = new Set(aLines.map(function (l) { return l.trim(); }).filter(Boolean));
    var bSet = new Set(bLines.map(function (l) { return l.trim(); }).filter(Boolean));
    var rendered = 0;

    bLines.slice(0, 60).forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      if (!aSet.has(trimmed)) {
        box.appendChild(el('div', 'fc536-diff-line fc536-diff-del', '− ' + line));
        rendered += 1;
      }
    });
    aLines.slice(0, 80).forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      if (!bSet.has(trimmed)) {
        box.appendChild(el('div', 'fc536-diff-line fc536-diff-add', '+ ' + line));
        rendered += 1;
      } else if (rendered < 12) {
        box.appendChild(el('div', 'fc536-diff-line', '  ' + line));
        rendered += 1;
      }
    });
    if (!rendered) {
      box.appendChild(el('div', 'fc536-diff-line', 'No line differences detected.'));
    }
    return box;
  }

  function openFullscreen(form, opts) {
    if (!form || !form.parentNode) return;
    if (activeSession && activeSession.form === form) return;
    if (activeSession) closeFullscreen();

    var hubSlug = (opts && opts.hubSlug) || detectActiveHubSlug();
    var placeholder = document.createComment('fc536-form-slot');
    form.parentNode.insertBefore(placeholder, form);

    var initialDrills = readDrillsFromForm(form);
    var pvState = {
      viewport: 'desktop',
      theme: 'light',
      lang: 'en',
      drills: initialDrills
    };

    var overlay = el('div', 'fc536-overlay cso-fsc-overlay');
    overlay.id = 'csoFullscreenComposer';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Full-Screen Creation & Editing Studio');

    // Top Bar
    var topbar = el('header', 'fc536-topbar');
    var topLeft = el('div', 'fc536-topbar-left');
    var exitBtn = el('button', 'fc536-btn', '← Exit Full-Screen');
    exitBtn.type = 'button';
    exitBtn.addEventListener('click', closeFullscreen);

    var titleEl = el('h2', 'fc536-title', '⛶ Full-Screen Studio · ' + hubSlug);
    var draftPill = el('span', 'fc536-pill fc536-pill--ok', 'Auto-Save Ready (10s)');
    topLeft.append(exitBtn, titleEl, draftPill);

    var topRight = el('div', 'fc536-topbar-right');
    var cleanPasteBtn = el('button', 'fc536-btn', '🧹 Clean Pasted Formatting');
    cleanPasteBtn.type = 'button';
    var shareCardBtn = el('button', 'fc536-btn', '🖼️ Download Share Card');
    shareCardBtn.type = 'button';
    var saveNowBtn = el('button', 'fc536-btn fc536-btn--primary', '💾 Save / Publish (Ctrl+S)');
    saveNowBtn.type = 'button';
    saveNowBtn.addEventListener('click', function () {
      var curForm = activeSession ? activeSession.form : form;
      if (!curForm) return;
      if (typeof curForm.requestSubmit === 'function') curForm.requestSubmit();
      else curForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    topRight.append(cleanPasteBtn, shareCardBtn, saveNowBtn);
    topbar.append(topLeft, topRight);

    // $0 AI Writing & Editing Command Deck (v544 Universal 1-Click Auto-Fill & Auto-Fix)
    var aiDeck = el('div', 'fc536-ai-deck');
    aiDeck.dataset.csoOneClickBound = '1';
    aiDeck.appendChild(el('span', 'fc536-ai-label', '✦ $0 AI Suite:'));
    var AI_TOOLS = [
      ['one_click_autofill', '✦ 1-Click Auto-Fill'],
      ['one_click_autofix', '✦ 1-Click Auto-Fix'],
      ['autofill_from_source', '✦ AI Autofill from Text'],
      ['suggest_titles', '✦ Suggest Titles'],
      ['extensive_write', '✦ Extensive Write'],
      ['summarize_content', '✦ Summarize'],
      ['detect_and_autocorrect', '✦ Auto-Correct'],
      ['diagnose_error', '✦ Find Errors'],
      ['make_tags', '✦ Make Tags'],
      ['generate_complete_study_pack', '✦ Generate Complete Study Pack'],
      ['generate_note_drills', '✦ 5 MCQs + Flashcards'],
      ['translate_bilingual', '✦ EN ⇄ ଓଡ଼ିଆ Translate']
    ];

    var aiPanel = el('div', 'fc536-ai-panel fc536-is-hidden');
    var recoveryBanner = el('div', 'fc536-banner fc536-is-hidden');

    function showAiPanel(heading, buildContentFn) {
      aiPanel.replaceChildren();
      var head = el('div', 'fc536-ai-panel-head');
      head.appendChild(el('strong', '', heading));
      var closeP = el('button', 'fc536-btn', '✕ Close');
      closeP.type = 'button';
      closeP.addEventListener('click', function () { aiPanel.classList.add('fc536-is-hidden'); });
      head.appendChild(closeP);
      aiPanel.appendChild(head);
      buildContentFn(aiPanel);
      aiPanel.classList.remove('fc536-is-hidden');
    }

    function currentForm() {
      return (activeSession && activeSession.form) ? activeSession.form : form;
    }

    AI_TOOLS.forEach(function (pair) {
      var mode = pair[0];
      var label = pair[1];
      var btn = el('button', 'fc536-ai-btn', label);
      btn.type = 'button';
      btn.addEventListener('click', async function () {
        var curF = currentForm();
        var snap = collectFormSnapshot(curF);
        var f = snap.fields;
        var v = snap.values;

        if (mode === 'one_click_autofill') {
          if (win.CSOAiCopilotV533 && typeof win.CSOAiCopilotV533.oneClickAutoFill === 'function') {
            await win.CSOAiCopilotV533.oneClickAutoFill(curF, { hub: hubSlug, triggerBtn: btn });
            syncOdiaPaneFromForm();
            schedulePreview();
          }
          return;
        }

        if (mode === 'one_click_autofix') {
          if (win.CSOAiCopilotV533 && typeof win.CSOAiCopilotV533.oneClickAutoFix === 'function') {
            await win.CSOAiCopilotV533.oneClickAutoFix(curF, { hub: hubSlug, triggerBtn: btn });
            syncOdiaPaneFromForm();
            schedulePreview();
          }
          return;
        }

        if (mode === 'autofill_from_source') {
          showAiPanel('✦ AI Autofill from Circular / Rough Notes / Prompt', function (panel) {
            var ta = el('textarea', 'fc536-textarea');
            ta.placeholder = 'Paste official circular text, WhatsApp notes, or type a topic prompt (e.g. "Paika Rebellion 1817 complete Odisha exam notes")…';
            var runBtn = el('button', 'fc536-btn fc536-btn--primary', '✦ Generate & Autofill Form');
            runBtn.type = 'button';
            var stat = el('span', 'fc536-trigger-meta', '');
            runBtn.addEventListener('click', async function () {
              if (!ta.value.trim()) { stat.textContent = 'Paste source text first.'; return; }
              runBtn.disabled = true;
              stat.textContent = 'Running $0 AI Autofill…';
              try {
                var out = await callStudioAi({ mode: 'autofill_from_source', hubSlug: hubSlug, sourceText: ta.value.trim() });
                var r = out.result || {};
                var liveSnap = collectFormSnapshot(currentForm()).fields;
                if (r.title_en) setInputValue(liveSnap.titleEn, r.title_en);
                if (r.title_or) setInputValue(liveSnap.titleOr, r.title_or);
                if (r.slug) setInputValue(liveSnap.slugEl, r.slug);
                if (r.category_slug && liveSnap.catEl) setInputValue(liveSnap.catEl, r.category_slug);
                if (r.subcategory_slug && liveSnap.subEl) setInputValue(liveSnap.subEl, r.subcategory_slug);
                if (r.summary_en) setInputValue(liveSnap.sumEn, r.summary_en);
                if (r.summary_or) setInputValue(liveSnap.sumOr, r.summary_or);
                if (r.content_en) setInputValue(liveSnap.bodyEn, r.content_en);
                if (r.content_or) setInputValue(liveSnap.bodyOr, r.content_or);
                if (r.tags && r.tags.length && liveSnap.tagsEl) setInputValue(liveSnap.tagsEl, r.tags.join(', '));
                if (r.dates && liveSnap.datesEl) setInputValue(liveSnap.datesEl, r.dates);
                if (r.eligibility && liveSnap.eligEl) setInputValue(liveSnap.eligEl, r.eligibility);
                if (r.official_links && r.official_links[0] && liveSnap.officialEl) setInputValue(liveSnap.officialEl, r.official_links[0]);
                stat.textContent = '✓ Form autofilled via ' + ((out.aiMeta && out.aiMeta.provider) || '$0 AI') + '.';
                schedulePreview();
              } catch (err) {
                stat.textContent = 'Error: ' + err.message;
              } finally {
                runBtn.disabled = false;
              }
            });
            var row = el('div', 'fc536-topbar-left');
            row.append(runBtn, stat);
            panel.append(ta, row);
          });
          return;
        }

        btn.disabled = true;
        var origTxt = btn.textContent;
        btn.textContent = '⏳ Running…';
        try {
          if (mode === 'suggest_titles') {
            var resT = await callStudioAi({ mode: 'suggest_titles', hubSlug: hubSlug, topic: v.title_en || v.summary_en || v.body_en.slice(0, 200) || 'Odisha Exam Study Guide' });
            showAiPanel('✦ 5 Bilingual SEO Title Suggestions (' + ((resT.aiMeta && resT.aiMeta.provider) || '$0 AI') + ')', function (panel) {
              var cards = el('div', 'fc536-ai-cards');
              (resT.titles || []).forEach(function (t) {
                var c = el('div', 'fc536-ai-card');
                c.append(el('span', 'fc536-pill', t.angle || 'SEO'), el('strong', '', t.title_en), el('span', 'fc536-trigger-meta', t.title_or || ''));
                var ap = el('button', 'fc536-btn fc536-btn--primary', 'Apply Title + Slug');
                ap.type = 'button';
                ap.addEventListener('click', function () {
                  var liveF = collectFormSnapshot(currentForm()).fields;
                  setInputValue(liveF.titleEn, t.title_en);
                  if (t.title_or) setInputValue(liveF.titleOr, t.title_or);
                  if (t.slug) setInputValue(liveF.slugEl, t.slug);
                  schedulePreview();
                });
                c.appendChild(ap);
                cards.appendChild(c);
              });
              panel.appendChild(cards);
            });
          } else if (mode === 'extensive_write') {
            var resW = await callStudioAi({ mode: 'extensive_write', hubSlug: hubSlug, title_en: v.title_en, outline: v.body_en || v.summary_en, writeMode: 'replace' });
            showAiPanel('✦ Extensive Bilingual Write — Line-by-Line Diff Preview (' + ((resW.aiMeta && resW.aiMeta.provider) || '$0 AI') + ')', function (panel) {
              panel.appendChild(el('span', 'fc536-trigger-meta', 'Review Before → After changes before overwriting your active draft:'));
              panel.appendChild(buildLineDiffView(v.body_en, resW.content_en || ''));
              var prevBox = el('textarea', 'fc536-textarea');
              prevBox.value = (resW.content_en || '') + (resW.content_or ? '\n\n---\nଓଡ଼ିଆ:\n' + resW.content_or : '');
              var acts = el('div', 'fc536-topbar-left');
              var repBtn = el('button', 'fc536-btn fc536-btn--primary', 'Apply Changes (Replace EN + ଓଡ଼ିଆ)');
              repBtn.type = 'button';
              repBtn.addEventListener('click', function () {
                var liveF = collectFormSnapshot(currentForm()).fields;
                if (resW.content_en) setInputValue(liveF.bodyEn, resW.content_en);
                if (resW.content_or) setInputValue(liveF.bodyOr, resW.content_or);
                syncOdiaPaneFromForm();
                schedulePreview();
                aiPanel.classList.add('fc536-is-hidden');
              });
              var appBtn = el('button', 'fc536-btn', 'Append to Existing Body');
              appBtn.type = 'button';
              appBtn.addEventListener('click', function () {
                var liveSnap = collectFormSnapshot(currentForm());
                if (resW.content_en) setInputValue(liveSnap.fields.bodyEn, (liveSnap.values.body_en ? liveSnap.values.body_en + '\n\n' : '') + resW.content_en);
                if (resW.content_or) setInputValue(liveSnap.fields.bodyOr, (liveSnap.values.body_or ? liveSnap.values.body_or + '\n\n' : '') + resW.content_or);
                syncOdiaPaneFromForm();
                schedulePreview();
                aiPanel.classList.add('fc536-is-hidden');
              });
              var keepBtn = el('button', 'fc536-btn', 'Keep Original');
              keepBtn.type = 'button';
              keepBtn.addEventListener('click', function () { aiPanel.classList.add('fc536-is-hidden'); });
              acts.append(repBtn, appBtn, keepBtn);
              panel.append(prevBox, acts);
            });
          } else if (mode === 'summarize_content') {
            var resS = await callStudioAi({ mode: 'summarize_content', hubSlug: hubSlug, title_en: v.title_en, content_en: v.body_en || v.summary_en });
            if (resS.summary_en) setInputValue(f.sumEn, resS.summary_en);
            if (resS.summary_or) setInputValue(f.sumOr, resS.summary_or);
            showAiPanel('✦ Summary & Meta Description Applied (' + ((resS.aiMeta && resS.aiMeta.provider) || '$0 AI') + ')', function (panel) {
              panel.append(
                el('p', '', 'SEO Meta (' + (resS.meta_description || '').length + ' chars): ' + (resS.meta_description || '')),
                el('p', 'fc536-trigger-meta', 'Takeaways: ' + (resS.takeaways || []).join(' • '))
              );
            });
            schedulePreview();
          } else if (mode === 'make_tags') {
            var resTg = await callStudioAi({ mode: 'make_tags', hubSlug: hubSlug, title_en: v.title_en, content_en: v.body_en || v.summary_en });
            if (f.tagsEl && resTg.tags_csv) setInputValue(f.tagsEl, resTg.tags_csv);
            showAiPanel('✦ Generated Tags & Exam Tracks', function (panel) {
              panel.append(
                el('p', '', 'Tags: ' + (resTg.tags_csv || '')),
                el('p', 'fc536-trigger-meta', 'Odisha Exam Tracks: ' + (resTg.exam_tracks || []).join(', '))
              );
            });
            schedulePreview();
          } else if (mode === 'generate_note_drills') {
            var resD = await callStudioAi({ mode: 'generate_note_drills', hubSlug: hubSlug, title_en: v.title_en, content_en: v.body_en || v.summary_en });
            pvState.drills = { mcqs: resD.mcqs || [], flashcards: resD.flashcards || [] };
            if (curF && curF.dataset) {
              curF.dataset.csoMcqs = JSON.stringify(pvState.drills.mcqs);
              curF.dataset.csoFlashcards = JSON.stringify(pvState.drills.flashcards);
            }
            win.dispatchEvent(new CustomEvent('cso:apply-note-drills', { detail: pvState.drills }));
            showAiPanel('✦ Generated ' + pvState.drills.mcqs.length + ' Bilingual MCQs & ' + pvState.drills.flashcards.length + ' Flashcards', function (panel) {
              panel.appendChild(el('p', 'fc536-trigger-meta', 'Attached to the active Study Note draft and rendered interactively in the Live Preview pane on the right. Click Save / Publish to store in D1!'));
            });
            schedulePreview();
          } else if (mode === 'generate_complete_study_pack') {
            var spRes = await fetch('/api/admin/study-studio', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({
                action: 'generate_complete_study_pack',
                title_en: v.title_en || 'Odisha Competitive Study Note',
                summary_en: v.summary_en || '',
                body_en: v.body_en || ''
              })
            });
            var spOut = await spRes.json().catch(function () { return { ok: false }; });
            if (!spRes.ok || !spOut.ok || !spOut.pack) throw new Error((spOut && spOut.error) || 'Complete Study Pack generation failed');
            var pk = spOut.pack;
            var liveF = collectFormSnapshot(currentForm()).fields;
            if (pk.title_or && (!v.title_or || !v.title_or.trim())) setInputValue(liveF.titleOr, pk.title_or);
            if (pk.summary_en && (!v.summary_en || !v.summary_en.trim())) setInputValue(liveF.sumEn, pk.summary_en);
            if (pk.summary_or && (!v.summary_or || !v.summary_or.trim())) setInputValue(liveF.sumOr, pk.summary_or);
            if (pk.content_en && (!v.body_en || !v.body_en.trim())) setInputValue(liveF.bodyEn, pk.content_en);
            if (pk.content_or && (!v.body_or || !v.body_or.trim())) setInputValue(liveF.bodyOr, pk.content_or);
            pvState.drills = {
              mcqs: Array.isArray(pk.mcqs) ? pk.mcqs : [],
              flashcards: Array.isArray(pk.flashcards) ? pk.flashcards : []
            };
            var cf = currentForm();
            if (cf) {
              cf.dataset.csoMcqs = JSON.stringify(pvState.drills.mcqs);
              cf.dataset.csoFlashcards = JSON.stringify(pvState.drills.flashcards);
            }
            win.dispatchEvent(new CustomEvent('cso:apply-note-drills', { detail: pvState.drills }));
            syncOdiaPaneFromForm();
            showAiPanel('✦ Complete Study Pack Ready (' + (spOut.provider || '$0 AI') + ')', function (panel) {
              panel.appendChild(el('p', 'fc536-trigger-meta', 'Populated bilingual Notes + Summary + ' + pvState.drills.flashcards.length + ' Flashcards + ' + pvState.drills.mcqs.length + ' MCQs. Review Live Preview and click Save / Publish!'));
            });
            schedulePreview();
          } else if (mode === 'translate_bilingual') {
            var hasEn = Boolean(v.title_en || v.summary_en || v.body_en);
            var dir = hasEn ? 'en_to_or' : 'or_to_en';
            var payloadFields = dir === 'en_to_or'
              ? { title_en: v.title_en, summary_en: v.summary_en, body_en: v.body_en }
              : { title_or: v.title_or, summary_or: v.summary_or, body_or: v.body_or };
            var resTr = await callStudioAi({
              mode: 'translate_bilingual',
              hubSlug: hubSlug,
              direction: dir,
              fields: payloadFields
            });
            var tr = resTr.translated || resTr.translations || {};
            var appliedN = 0;
            if (dir === 'en_to_or') {
              if (tr.title_en || tr.title_or) { setInputValue(f.titleOr, tr.title_or || tr.title_en); appliedN += 1; }
              if (tr.summary_en || tr.summary_or) { setInputValue(f.sumOr, tr.summary_or || tr.summary_en); appliedN += 1; }
              if (tr.body_en || tr.body_or) { setInputValue(f.bodyOr, tr.body_or || tr.body_en); appliedN += 1; }
            } else {
              if (tr.title_or || tr.title_en) { setInputValue(f.titleEn, tr.title_en || tr.title_or); appliedN += 1; }
              if (tr.summary_or || tr.summary_en) { setInputValue(f.sumEn, tr.summary_en || tr.summary_or); appliedN += 1; }
              if (tr.body_or || tr.body_en) { setInputValue(f.bodyEn, tr.body_en || tr.body_or); appliedN += 1; }
            }
            showAiPanel('✦ Bilingual Translation Complete (' + appliedN + ' field(s) synced)', function (panel) {
              panel.appendChild(el('p', 'fc536-trigger-meta', 'Translated via ' + ((resTr.aiMeta && resTr.aiMeta.provider) || '$0 AI') + ' (' + (dir === 'en_to_or' ? 'EN → ଓଡ଼ିଆ' : 'ଓଡ଼ିଆ → EN') + '). Toggle language in Live Preview to verify!'));
            });
            schedulePreview();
          } else if (mode === 'detect_and_autocorrect') {
            var resAc = await callStudioAi({ mode: 'detect_and_autocorrect', hubSlug: hubSlug, record: v });
            var diffs = resAc.diffs || [];
            showAiPanel('✦ Auto-Correct — Line-by-Line Diff Preview (' + diffs.length + ')', function (panel) {
              if (!diffs.length) {
                panel.appendChild(el('p', 'fc536-trigger-meta', '✓ Zero grammar, Unicode NFC, or link issues detected!'));
                return;
              }
              var cards = el('div', 'fc536-ai-cards');
              diffs.forEach(function (df) {
                var c = el('div', 'fc536-ai-card');
                c.append(
                  el('strong', '', (df.label || df.field) + ': ' + (df.reason || '')),
                  buildLineDiffView(df.before || '', df.after || '')
                );
                var rowBtns = el('div', 'fc536-topbar-left');
                var ap = el('button', 'fc536-btn fc536-btn--primary', 'Apply Changes');
                ap.type = 'button';
                ap.addEventListener('click', function () {
                  var targetEl = resolveComposerDiffTarget(currentForm(), df.field, df.label, diffs.length === 1);
                  if (targetEl) {
                    setInputValue(targetEl, df.after);
                    ap.disabled = true;
                    ap.textContent = '✓ Applied';
                    syncOdiaPaneFromForm();
                    schedulePreview();
                  } else {
                    ap.textContent = 'Target field missing';
                  }
                });
                var kp = el('button', 'fc536-btn', 'Keep Original');
                kp.type = 'button';
                kp.addEventListener('click', function () {
                  if (c.parentNode) c.parentNode.removeChild(c);
                });
                rowBtns.append(ap, kp);
                c.appendChild(rowBtns);
                cards.appendChild(c);
              });
              panel.appendChild(cards);
            });
          } else if (mode === 'diagnose_error') {
            var resErr = await callStudioAi({
              mode: 'diagnose_error',
              hubSlug: hubSlug,
              errorMessage: 'Review this draft for factual, date, link, Odia Unicode, or structural issues: ' + JSON.stringify(v).slice(0, 1800),
              brokenUrl: v.official_url || ''
            });
            var diag = resErr.diagnosis || {};
            showAiPanel('✦ AI Error & Quality Diagnostics (' + ((resErr.aiMeta && resErr.aiMeta.provider) || '$0 AI') + ')', function (panel) {
              panel.append(
                el('strong', '', diag.rootCause || 'Review complete'),
                el('p', 'fc536-trigger-meta', (Array.isArray(diag.steps) && diag.steps.length) ? diag.steps.join(' • ') : 'No blocking structural issues found.')
              );
            });
          }
        } catch (err) {
          showAiPanel('AI Action Notice', function (panel) {
            panel.appendChild(el('p', 'fc536-trigger-meta', err.message));
          });
        } finally {
          btn.disabled = false;
          btn.textContent = origTxt;
        }
      });
      aiDeck.appendChild(btn);
    });

    // Clean Word / Google Docs Paste Modal inside AI panel
    cleanPasteBtn.addEventListener('click', function () {
      showAiPanel('🧹 Clean Word / Google Docs Paste Formatter', function (panel) {
        var ta = el('textarea', 'fc536-textarea');
        ta.placeholder = 'Paste rich text or messy HTML copied from MS Word / Google Docs here…';
        ta.addEventListener('paste', function (ev) {
          var html = ev.clipboardData && ev.clipboardData.getData('text/html');
          if (html) {
            ev.preventDefault();
            ta.value = cleanPastedFormatting(html, 'markdown');
          }
        });
        var acts = el('div', 'fc536-topbar-left');
        var cleanMdBtn = el('button', 'fc536-btn', 'Clean to Markdown');
        cleanMdBtn.type = 'button';
        cleanMdBtn.addEventListener('click', function () { ta.value = cleanPastedFormatting(ta.value, 'markdown'); });
        var cleanHtmlBtn = el('button', 'fc536-btn', 'Clean to Semantic HTML');
        cleanHtmlBtn.type = 'button';
        cleanHtmlBtn.addEventListener('click', function () { ta.value = cleanPastedFormatting(ta.value, 'html'); });
        var insertEn = el('button', 'fc536-btn fc536-btn--primary', 'Insert into EN Body');
        insertEn.type = 'button';
        insertEn.addEventListener('click', function () {
          var liveF = collectFormSnapshot(currentForm()).fields;
          setInputValue(liveF.bodyEn, cleanPastedFormatting(ta.value, 'markdown'));
          schedulePreview();
          aiPanel.classList.add('fc536-is-hidden');
        });
        var insertOr = el('button', 'fc536-btn', 'Insert into ଓଡ଼ିଆ Body');
        insertOr.type = 'button';
        insertOr.addEventListener('click', function () {
          var liveF = collectFormSnapshot(currentForm()).fields;
          setInputValue(liveF.bodyOr, cleanPastedFormatting(ta.value, 'markdown'));
          schedulePreview();
          aiPanel.classList.add('fc536-is-hidden');
        });
        acts.append(cleanMdBtn, cleanHtmlBtn, insertEn, insertOr);
        panel.append(ta, acts);
      });
    });

    shareCardBtn.addEventListener('click', function () {
      downloadShareCardPng(collectFormSnapshot(currentForm()), hubSlug);
    });

    // Split / 3-Col Bilingual / Focus / Full Preview Workspace
    var layoutMode = 'split'; // split | 3col | focus | preview
    var split = el('div', 'fc536-split');
    var leftPane = el('div', 'fc536-pane-left');
    leftPane.appendChild(form);

    // v538: Dedicated Synchronized Odia (ଓଡ଼ିଆ) Middle Column for 3-Col Bilingual Mode
    var odiaPane = el('div', 'fc536-pane-odia fc536-is-hidden');
    odiaPane.setAttribute('aria-label', 'Odia Bilingual Editor Column');
    odiaPane.appendChild(el('strong', 'fc536-title', 'ଓଡ଼ିଆ Bilingual Side-by-Side Column'));
    odiaPane.appendChild(el('span', 'fc536-trigger-meta', 'Two-way synced with the form Odia fields + synchronized scrolling.'));

    var orTitleWrap = el('div', 'fc536-odia-field');
    orTitleWrap.appendChild(el('label', '', 'ଶୀର୍ଷକ (Title — ଓଡ଼ିଆ)'));
    var orTitleIn = el('input', 'fc536-odia-input');
    orTitleIn.type = 'text';
    orTitleIn.placeholder = 'ଓଡ଼ିଆ ଶୀର୍ଷକ ଲେଖନ୍ତୁ…';
    orTitleWrap.appendChild(orTitleIn);

    var orSumWrap = el('div', 'fc536-odia-field');
    orSumWrap.appendChild(el('label', '', 'ସାରାଂଶ (Summary — ଓଡ଼ିଆ)'));
    var orSumIn = el('textarea', 'fc536-odia-input');
    orSumIn.rows = 3;
    orSumIn.placeholder = 'ସଂକ୍ଷିପ୍ତ ଓଡ଼ିଆ ବିବରଣୀ…';
    orSumWrap.appendChild(orSumIn);

    var orBodyWrap = el('div', 'fc536-odia-field');
    orBodyWrap.appendChild(el('label', '', 'ସମ୍ପୂର୍ଣ୍ଣ ନୋଟ୍ସ / ବିଷୟବସ୍ତୁ (Full Body — ଓଡ଼ିଆ)'));
    var orBodyIn = el('textarea', 'fc536-odia-input fc536-odia-body');
    orBodyIn.placeholder = '## ମୁଖ୍ୟ ବିଷୟ\n- ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ତଥ୍ୟ…';
    orBodyWrap.appendChild(orBodyIn);

    odiaPane.append(orTitleWrap, orSumWrap, orBodyWrap);

    function syncOdiaPaneFromForm() {
      var snap = collectFormSnapshot(currentForm());
      if (document.activeElement !== orTitleIn) orTitleIn.value = snap.values.title_or || '';
      if (document.activeElement !== orSumIn) orSumIn.value = snap.values.summary_or || '';
      if (document.activeElement !== orBodyIn) orBodyIn.value = snap.values.body_or || '';
    }

    orTitleIn.addEventListener('input', function () {
      var f = collectFormSnapshot(currentForm()).fields;
      if (f.titleOr) setInputValue(f.titleOr, orTitleIn.value.normalize('NFC'));
      schedulePreview();
    });
    orSumIn.addEventListener('input', function () {
      var f = collectFormSnapshot(currentForm()).fields;
      if (f.sumOr) setInputValue(f.sumOr, orSumIn.value.normalize('NFC'));
      schedulePreview();
    });
    orBodyIn.addEventListener('input', function () {
      var f = collectFormSnapshot(currentForm()).fields;
      if (f.bodyOr) setInputValue(f.bodyOr, orBodyIn.value.normalize('NFC'));
      schedulePreview();
    });

    // Synchronized scrolling between EN left pane & Odia middle pane
    var scrollLock = false;
    function syncScroll(src, dst) {
      if (scrollLock || layoutMode !== '3col') return;
      var maxSrc = src.scrollHeight - src.clientHeight;
      var maxDst = dst.scrollHeight - dst.clientHeight;
      if (maxSrc <= 0 || maxDst <= 0) return;
      scrollLock = true;
      dst.scrollTop = Math.round((src.scrollTop / maxSrc) * maxDst);
      window.setTimeout(function () { scrollLock = false; }, 24);
    }
    leftPane.addEventListener('scroll', function () { syncScroll(leftPane, odiaPane); });
    odiaPane.addEventListener('scroll', function () { syncScroll(odiaPane, leftPane); });

    function applyLayoutMode(nextMode) {
      layoutMode = nextMode;
      split.classList.remove('is-mode-3col', 'is-mode-focus', 'is-mode-preview');
      if (nextMode === '3col') {
        split.classList.add('is-mode-3col');
        odiaPane.classList.remove('fc536-is-hidden');
        syncOdiaPaneFromForm();
      } else {
        odiaPane.classList.add('fc536-is-hidden');
        if (nextMode === 'focus') split.classList.add('is-mode-focus');
        else if (nextMode === 'preview') split.classList.add('is-mode-preview');
      }
    }

    // Add 4-Mode Layout Toggle into topRight right before Clean Paste
    function mkSeg(items, getCur, onPick) {
      var seg = el('div', 'fc536-seg');
      var btns = [];
      items.forEach(function (it) {
        var b = el('button', 'fc536-seg-btn' + (getCur() === it[0] ? ' is-active' : ''), it[1]);
        b.type = 'button';
        b.addEventListener('click', function () {
          onPick(it[0]);
          btns.forEach(function (x, i) { x.classList.toggle('is-active', items[i][0] === it[0]); });
          renderPreview();
        });
        btns.push(b);
        seg.appendChild(b);
      });
      return seg;
    }

    var layoutSeg = mkSeg(
      [['split', 'Split View'], ['3col', 'Bilingual 3-Col'], ['focus', 'Focus Writing'], ['preview', 'Full Preview']],
      function () { return layoutMode; },
      function (m) { applyLayoutMode(m); }
    );
    topRight.insertBefore(layoutSeg, cleanPasteBtn);

    // v538: Slash Command Popover Bar (/) & Selection Quick-Format Mini-Toolbar
    var slashBar = el('div', 'fc536-slash-bar fc536-is-hidden');
    slashBar.setAttribute('role', 'listbox');
    slashBar.setAttribute('aria-label', 'Slash commands');
    var slashState = { activeTa: null, lineStart: 0, tokenEnd: 0, items: [], selectedIdx: 0 };

    function hideSlashBar() {
      slashBar.classList.add('fc536-is-hidden');
      slashState.activeTa = null;
      slashState.items = [];
    }

    function executeSlashItem(item) {
      var ta = slashState.activeTa;
      if (!ta || !item) return;
      var before = ta.value.slice(0, slashState.lineStart);
      var after = ta.value.slice(slashState.tokenEnd);
      hideSlashBar();

      if (item.action === 'vault') {
        ta.value = before + after;
        dispatchFieldChange(ta);
        if (win.CSOVaultPicker && typeof win.CSOVaultPicker.open === 'function') {
          win.CSOVaultPicker.open({
            onSelect: function (pickedUrl, meta) {
              var u = typeof pickedUrl === 'string' ? pickedUrl : (pickedUrl && pickedUrl.url) || '';
              if (!u) return;
              var lbl = (meta && (meta.title_en || meta.original_name)) || u.split('/').pop() || 'Study Resource';
              ta.value = before + '- [' + lbl + '](' + u + ')\n' + after;
              dispatchFieldChange(ta);
              schedulePreview();
            }
          });
        }
        return;
      }
      if (item.action === 'mcq') {
        ta.value = before + after;
        dispatchFieldChange(ta);
        var mcqBtn = Array.prototype.slice.call(aiDeck.querySelectorAll('button')).find(function (b) {
          return (b.textContent || '').indexOf('MCQs') !== -1;
        });
        if (mcqBtn) mcqBtn.click();
        return;
      }
      ta.value = before + item.insert + after;
      var caret = before.length + item.insert.length;
      ta.focus();
      if (typeof ta.setSelectionRange === 'function') ta.setSelectionRange(caret, caret);
      dispatchFieldChange(ta);
      schedulePreview();
    }

    function drawSlashBar() {
      slashBar.replaceChildren();
      slashBar.appendChild(el('span', 'fc536-ai-label', '/ Slash Command:'));
      slashState.items.forEach(function (it, idx) {
        var b = el('button', 'fc536-slash-item' + (idx === slashState.selectedIdx ? ' is-selected' : ''), it.cmd + ' — ' + it.label);
        b.type = 'button';
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', idx === slashState.selectedIdx ? 'true' : 'false');
        b.addEventListener('mousedown', function (ev) {
          ev.preventDefault();
          executeSlashItem(it);
        });
        slashBar.appendChild(b);
      });
      slashBar.classList.remove('fc536-is-hidden');
    }

    var selBar = el('div', 'fc536-sel-bar fc536-is-hidden');
    var selState = { ta: null, start: 0, end: 0 };

    function replaceSelectionInTa(transformFn) {
      var ta = selState.ta;
      if (!ta) return;
      var s = selState.start;
      var e = selState.end;
      if (e <= s) return;
      var chosen = ta.value.slice(s, e);
      var nextChunk = transformFn(chosen);
      ta.value = ta.value.slice(0, s) + nextChunk + ta.value.slice(e);
      dispatchFieldChange(ta);
      selBar.classList.add('fc536-is-hidden');
      schedulePreview();
    }

    selBar.appendChild(el('span', 'fc536-ai-label', '✦ Quick Format:'));
    [
      ['Bold', function (t) { return '**' + t + '**'; }],
      ['H2', function (t) { return '## ' + t.replace(/^#+\s*/, ''); }],
      ['H3', function (t) { return '### ' + t.replace(/^#+\s*/, ''); }],
      ['Bullet List', function (t) { return t.split(/\r?\n/).map(function (l) { return l.trim() ? ('- ' + l.trim().replace(/^[-*]\s*/, '')) : ''; }).join('\n'); }],
      ['Exam Tip Callout', function (t) { return '### Odisha Exam Tip\n- ' + t.trim(); }]
    ].forEach(function (pair) {
      var fb = el('button', 'fc536-btn', pair[0]);
      fb.type = 'button';
      fb.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
        replaceSelectionInTa(pair[1]);
      });
      selBar.appendChild(fb);
    });
    var trSelBtn = el('button', 'fc536-btn fc536-btn--primary', '✦ Translate Selection → ଓଡ଼ିଆ');
    trSelBtn.type = 'button';
    trSelBtn.addEventListener('mousedown', function (ev) {
      ev.preventDefault();
      var ta = selState.ta;
      if (!ta || selState.end <= selState.start) return;
      var snippet = ta.value.slice(selState.start, selState.end).trim();
      if (!snippet) return;
      trSelBtn.disabled = true;
      trSelBtn.textContent = '⏳ Translating…';
      callStudioAi({ mode: 'translate_bilingual', hubSlug: hubSlug, direction: 'en_to_or', text: snippet })
        .then(function (out) {
          var trObj = out.translated || {};
          var outText = trObj.text || Object.values(trObj)[0] || '';
          if (outText) {
            var liveSnap = collectFormSnapshot(currentForm());
            if (liveSnap.fields.bodyOr) {
              setInputValue(liveSnap.fields.bodyOr, (liveSnap.values.body_or ? liveSnap.values.body_or + '\n\n' : '') + outText);
              syncOdiaPaneFromForm();
              schedulePreview();
            }
            showAiPanel('✦ Translated Selection → ଓଡ଼ିଆ (Appended to ଓଡ଼ିଆ Body)', function (panel) {
              panel.appendChild(el('p', '', outText));
            });
          }
        })
        .catch(function (err) {
          showAiPanel('Translation Notice', function (panel) {
            panel.appendChild(el('p', 'fc536-trigger-meta', err.message));
          });
        })
        .finally(function () {
          trSelBtn.disabled = false;
          trSelBtn.textContent = '✦ Translate Selection → ଓଡ଼ିଆ';
          selBar.classList.add('fc536-is-hidden');
        });
    });
    selBar.appendChild(trSelBtn);

    function handleTextareaSlashInput(ev) {
      var ta = ev.target;
      if (!ta || ta.tagName !== 'TEXTAREA') return;
      var pos = Number(ta.selectionStart || 0);
      var lineStart = ta.value.lastIndexOf('\n', pos - 1) + 1;
      var linePrefix = ta.value.slice(lineStart, pos);
      var m = linePrefix.match(/^\/([a-z0-9]*)$/i);
      if (!m) {
        hideSlashBar();
        return;
      }
      var query = '/' + m[1].toLowerCase();
      var matched = SLASH_COMMANDS.filter(function (c) { return c.cmd.indexOf(query) === 0; });
      if (!matched.length) {
        hideSlashBar();
        return;
      }
      slashState.activeTa = ta;
      slashState.lineStart = lineStart;
      slashState.tokenEnd = pos;
      slashState.items = matched;
      slashState.selectedIdx = 0;
      drawSlashBar();
    }

    function handleTextareaKeydown(ev) {
      if (slashBar.classList.contains('fc536-is-hidden') || !slashState.items.length) return;
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        slashState.selectedIdx = (slashState.selectedIdx + 1) % slashState.items.length;
        drawSlashBar();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        slashState.selectedIdx = (slashState.selectedIdx - 1 + slashState.items.length) % slashState.items.length;
        drawSlashBar();
      } else if (ev.key === 'Enter' || ev.key === 'Tab') {
        ev.preventDefault();
        executeSlashItem(slashState.items[slashState.selectedIdx]);
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        hideSlashBar();
      }
    }

    function handleSelectionCheck(ev) {
      var ta = ev.target;
      if (!ta || ta.tagName !== 'TEXTAREA') {
        selBar.classList.add('fc536-is-hidden');
        return;
      }
      var s = Number(ta.selectionStart || 0);
      var e = Number(ta.selectionEnd || 0);
      if (e - s >= 2) {
        selState = { ta: ta, start: s, end: e };
        selBar.classList.remove('fc536-is-hidden');
      } else {
        selBar.classList.add('fc536-is-hidden');
      }
    }

    overlay.addEventListener('input', handleTextareaSlashInput);
    overlay.addEventListener('keydown', handleTextareaKeydown, true);
    overlay.addEventListener('mouseup', handleSelectionCheck);
    overlay.addEventListener('keyup', handleSelectionCheck);

    var rightPane = el('div', 'fc536-pane-right');
    var pvBar = el('div', 'fc536-preview-bar');

    pvBar.append(
      el('strong', 'fc536-title', '👁️ Live Public Preview'),
      mkSeg([['desktop', '🖥️ Desktop'], ['mobile', '📱 Mobile 390px']], function () { return pvState.viewport; }, function (v) { pvState.viewport = v; }),
      mkSeg([['light', '☀️ Daylight'], ['dark', '🌙 Obsidian']], function () { return pvState.theme; }, function (v) { pvState.theme = v; }),
      mkSeg([['en', 'EN'], ['or', 'ଓଡ଼ିଆ']], function () { return pvState.lang; }, function (v) { pvState.lang = v; })
    );

    var pvScroll = el('div', 'fc536-preview-scroll');
    var pvFrame = el('article', 'fc536-preview-frame');
    pvScroll.appendChild(pvFrame);
    rightPane.append(pvBar, pvScroll);
    split.append(leftPane, odiaPane, rightPane);

    overlay.append(topbar, aiDeck, slashBar, selBar, recoveryBanner, aiPanel, split);
    document.body.appendChild(overlay);
    syncOdiaPaneFromForm();

    // v538: Auto-prefill when launched from Command Overview -> Topic Requests -> 'Draft Note with AI'
    try {
      var prefillTopic = sessionStorage.getItem('cso_fc536_prefill_topic');
      if (prefillTopic) {
        sessionStorage.removeItem('cso_fc536_prefill_topic');
        var snapPre = collectFormSnapshot(currentForm());
        if (snapPre.fields.titleEn && !snapPre.values.title_en) {
          setInputValue(snapPre.fields.titleEn, prefillTopic);
        }
        var afBtn = aiDeck.querySelector('button');
        if (afBtn) {
          afBtn.click();
          var afTa = aiPanel.querySelector('textarea');
          if (afTa) afTa.value = prefillTopic;
        }
      }
    } catch (_) {}

    function renderPreview() {
      if (layoutMode === '3col') syncOdiaPaneFromForm();
      var curF = currentForm();
      var snap = collectFormSnapshot(curF);
      var v = snap.values;
      var isOr = pvState.lang === 'or';
      pvFrame.classList.toggle('is-mobile', pvState.viewport === 'mobile');
      pvFrame.classList.toggle('cso-preview-dark', pvState.theme === 'dark');
      pvFrame.classList.toggle('cso-preview-light', pvState.theme !== 'dark');
      pvFrame.setAttribute('data-theme', pvState.theme === 'dark' ? 'dark' : 'civic-daylight');
      pvFrame.setAttribute('data-cso-theme', pvState.theme === 'dark' ? 'dark' : 'civic-daylight');

      pvFrame.replaceChildren();
      var crumbPath = 'Home › ' + hubSlug + (v.category_slug ? ' › ' + v.category_slug : '') + (v.subcategory_slug ? ' › ' + v.subcategory_slug : '');
      pvFrame.appendChild(el('div', 'fc536-pv-crumb', crumbPath));

      var words = (v.body_en + ' ' + v.summary_en).trim().split(/\s+/).filter(Boolean).length;
      var mins = Math.max(2, Math.ceil(words / 180));
      var metaRow = el('div', 'fc536-pv-meta');
      metaRow.append(
        el('span', 'fc536-pill fc536-pill--ok', 'csodisha.com'),
        el('span', 'fc536-pill', '⏱ ' + mins + ' min read')
      );
      if (v.dates) metaRow.appendChild(el('span', 'fc536-pill', '📅 ' + v.dates));
      if (v.tags) {
        v.tags.split(',').slice(0, 6).forEach(function (tg) {
          var clean = tg.trim();
          if (clean) metaRow.appendChild(el('span', 'fc536-pill', '#' + clean));
        });
      }
      pvFrame.appendChild(metaRow);

      var heading = (isOr && v.title_or) ? v.title_or : (v.title_en || 'Untitled Study Resource / Article');
      pvFrame.appendChild(el('h1', 'fc536-pv-h1', heading));

      var sumText = (isOr && v.summary_or) ? v.summary_or : v.summary_en;
      if (sumText) pvFrame.appendChild(el('p', 'fc536-pv-summary', sumText));

      // Structured Summary / Eligibility / Dates / Official Portal Card
      if (v.dates || v.eligibility || v.official_url) {
        var factsCard = el('div', 'fc536-pv-facts');
        if (v.dates) {
          var f1 = el('div', 'fc536-pv-fact');
          f1.append(el('span', 'fc536-pv-fact-lbl', 'Important Date / Deadline'), el('strong', '', v.dates));
          factsCard.appendChild(f1);
        }
        if (v.eligibility) {
          var f2 = el('div', 'fc536-pv-fact');
          f2.append(el('span', 'fc536-pv-fact-lbl', 'Eligibility / Target Track'), el('strong', '', v.eligibility));
          factsCard.appendChild(f2);
        }
        if (v.official_url) {
          var f3 = el('div', 'fc536-pv-fact');
          f3.append(el('span', 'fc536-pv-fact-lbl', 'Official Portal'), el('span', 'fc536-trigger-meta', v.official_url));
          factsCard.appendChild(f3);
        }
        pvFrame.appendChild(factsCard);
      }

      var tocList = [];
      var proseBox = el('div', 'fc536-pv-prose');
      renderProseInto(proseBox, (isOr && v.body_or) ? v.body_or : v.body_en, tocList);

      if (tocList.length) {
        var tocBox = el('div', 'fc536-pv-toc');
        tocBox.appendChild(el('strong', '', 'On This Page (Auto-TOC)'));
        var ul = el('ul', '');
        tocList.forEach(function (t) { ul.appendChild(el('li', '', t)); });
        tocBox.appendChild(ul);
        pvFrame.appendChild(tocBox);
      }
      pvFrame.appendChild(proseBox);

      if (snap.photos.length) {
        var phGrid = el('div', 'fc536-pv-cards');
        snap.photos.forEach(function (ph) {
          var card = el('figure', 'fc536-pv-card');
          var im = el('img', 'fc536-pv-photo');
          im.src = ph.url;
          im.alt = ph.capEn;
          card.append(im, el('figcaption', 'fc536-trigger-meta', (isOr && ph.capOr) ? ph.capOr : ph.capEn));
          phGrid.appendChild(card);
        });
        pvFrame.appendChild(phGrid);
      }

      if (snap.attachments.length) {
        var attGrid = el('div', 'fc536-pv-cards');
        snap.attachments.forEach(function (a) {
          var card = el('div', 'fc536-pv-card');
          card.append(
            el('span', 'fc536-pill fc536-pill--ok', a.format + ' · 📖 Lite Reader'),
            el('strong', '', a.title),
            el('span', 'fc536-trigger-meta', a.url)
          );
          attGrid.appendChild(card);
        });
        pvFrame.appendChild(attGrid);
      }

      // Interactive 5-MCQ Preview
      if (pvState.drills.mcqs.length) {
        var mqWrap = el('div', 'fc536-pv-card');
        mqWrap.appendChild(el('strong', '', '🧠 Interactive Practice MCQs Preview (' + pvState.drills.mcqs.length + ')'));
        pvState.drills.mcqs.slice(0, 5).forEach(function (q, idx) {
          var qBlock = el('div', 'fc536-pv-card');
          qBlock.appendChild(el('strong', '', 'Q' + (idx + 1) + '. ' + ((isOr && q.q_or) ? q.q_or : q.q_en)));
          var optsGrid = el('div', 'fc536-pv-mcq-opts');
          var expNode = el('span', 'fc536-trigger-meta fc536-is-hidden', (isOr && q.explanation_or) ? q.explanation_or : (q.explanation_en || 'Answer verified.'));
          var optsList = (isOr && Array.isArray(q.options_or) && q.options_or.length) ? q.options_or : (q.options_en || []);
          var ansIdx = Number(q.answer_index ?? 0);
          optsList.slice(0, 4).forEach(function (optTxt, oi) {
            var ob = el('button', 'fc536-pv-mcq-opt', String.fromCharCode(65 + oi) + '. ' + optTxt);
            ob.type = 'button';
            ob.addEventListener('click', function () {
              optsGrid.querySelectorAll('button').forEach(function (b, bi) {
                b.classList.remove('is-correct', 'is-wrong');
                if (bi === ansIdx) b.classList.add('is-correct');
                else if (bi === oi) b.classList.add('is-wrong');
              });
              expNode.classList.remove('fc536-is-hidden');
            });
            optsGrid.appendChild(ob);
          });
          qBlock.append(optsGrid, expNode);
          mqWrap.appendChild(qBlock);
        });
        pvFrame.appendChild(mqWrap);
      }

      // Interactive Flip-Card Preview
      if (pvState.drills.flashcards.length) {
        var fcWrap = el('div', 'fc536-pv-cards');
        pvState.drills.flashcards.slice(0, 8).forEach(function (fc) {
          var frontTxt = (isOr && fc.front_or) ? fc.front_or : (fc.front_en || fc.front || '');
          var backTxt = (isOr && fc.back_or) ? fc.back_or : (fc.back_en || fc.back || '');
          var fBtn = el('button', 'fc536-pv-flip');
          fBtn.type = 'button';
          var sideTag = el('span', 'fc536-pill', '⚡ Tap to flip');
          var txtEl = el('strong', '', frontTxt);
          var flipped = false;
          fBtn.append(sideTag, txtEl);
          fBtn.addEventListener('click', function () {
            flipped = !flipped;
            fBtn.classList.toggle('is-flipped', flipped);
            sideTag.textContent = flipped ? '✓ Key Fact' : '⚡ Tap to flip';
            txtEl.textContent = flipped ? backTxt : frontTxt;
          });
          fcWrap.appendChild(fBtn);
        });
        pvFrame.appendChild(fcWrap);
      }

      pvFrame.appendChild(el('div', 'fc536-pv-disclaimer', 'Independent Educational Resource: Common Sense Odisha (csodisha.com) is not affiliated with any government agency. Always verify official circulars on .gov.in portals.'));
    }

    var previewTimer = null;
    function schedulePreview() {
      if (previewTimer) window.clearTimeout(previewTimer);
      previewTimer = window.setTimeout(renderPreview, 120);
      if (activeSession) activeSession.previewTimer = previewTimer;
    }

    var dKey = draftStorageKey(hubSlug, form);
    function onSubmit() {
      try { localStorage.removeItem(dKey); } catch (_) {}
      draftPill.textContent = 'Saving to D1…';
    }

    function bindFormEvents(targetForm) {
      targetForm.addEventListener('input', schedulePreview);
      targetForm.addEventListener('change', schedulePreview);
      targetForm.addEventListener('submit', onSubmit);
    }
    bindFormEvents(form);

    // 10-Second Local Auto-Save Draft Recovery
    try {
      var prevRaw = localStorage.getItem(dKey);
      if (prevRaw) {
        var prevObj = JSON.parse(prevRaw);
        if (prevObj && prevObj.savedAt && prevObj.fields) {
          recoveryBanner.replaceChildren();
          recoveryBanner.appendChild(el('span', '', '💾 Unsaved local draft found from ' + prevObj.savedAt + '.'));
          var rActs = el('div', 'fc536-topbar-left');
          var restoreBtn = el('button', 'fc536-btn fc536-btn--primary', 'Restore Unsaved Local Draft');
          restoreBtn.type = 'button';
          restoreBtn.addEventListener('click', function () {
            restoreAllControls(currentForm(), prevObj.fields);
            recoveryBanner.classList.add('fc536-is-hidden');
            schedulePreview();
          });
          var dismissBtn = el('button', 'fc536-btn', 'Discard');
          dismissBtn.type = 'button';
          dismissBtn.addEventListener('click', function () {
            try { localStorage.removeItem(dKey); } catch (_) {}
            recoveryBanner.classList.add('fc536-is-hidden');
          });
          rActs.append(restoreBtn, dismissBtn);
          recoveryBanner.appendChild(rActs);
          recoveryBanner.classList.remove('fc536-is-hidden');
        }
      }
    } catch (_) {}

    var autosaveTimer = window.setInterval(function () {
      try {
        var ts = new Date().toTimeString().slice(0, 8);
        localStorage.setItem(dKey, JSON.stringify({ savedAt: ts, fields: serializeAllControls(currentForm()) }));
        draftPill.textContent = 'Draft Saved ' + ts;
      } catch (_) {}
    }, 10000);

    function onKeyDown(ev) {
      if (ev.key === 'Escape') {
        closeFullscreen();
      } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
        ev.preventDefault();
        var curF = currentForm();
        if (curF && typeof curF.requestSubmit === 'function') curF.requestSubmit();
      }
    }
    document.addEventListener('keydown', onKeyDown);

    function onRepainted() {
      if (!activeSession) return;
      var ws = document.getElementById('workspaceRoot');
      if (!ws) return;
      enhanceStudioForms();
      var freshForm = ws.querySelector('form[data-fc536-wired="1"]');
      if (freshForm && freshForm !== activeSession.form && freshForm.parentNode) {
        detachFormListeners(activeSession);
        var nextPlaceholder = document.createComment('fc536-form-slot');
        freshForm.parentNode.insertBefore(nextPlaceholder, freshForm);
        leftPane.replaceChildren(freshForm);
        activeSession.form = freshForm;
        activeSession.placeholder = nextPlaceholder;
        bindFormEvents(freshForm);
        var refreshedDrills = readDrillsFromForm(freshForm);
        if (refreshedDrills.mcqs.length || refreshedDrills.flashcards.length) {
          pvState.drills = refreshedDrills;
        }
        schedulePreview();
      }
    }
    win.addEventListener('cso:studio-form-repainted', onRepainted);

    activeSession = {
      form: form,
      placeholder: placeholder,
      overlay: overlay,
      autosaveTimer: autosaveTimer,
      previewTimer: previewTimer,
      onKeyDown: onKeyDown,
      onRepainted: onRepainted,
      onInput: schedulePreview,
      onChange: schedulePreview,
      onSubmit: onSubmit
    };

    renderPreview();
  }

  function enhanceStudioForms() {
    var root = document.getElementById('workspaceRoot') || document.body;
    if (!root) return;
    var forms = root.querySelectorAll('form');
    forms.forEach(function (form) {
      if (form.getAttribute('data-fc536-wired') === '1') return;
      // Attach to real creation/editing forms (>= 3 inputs/textareas) across all 16 Studio modules
      var editableCount = form.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea').length;
      if (editableCount < 3) return;
      form.setAttribute('data-fc536-wired', '1');
      if (!form.getAttribute('data-cso-native-actions')) {
        form.setAttribute('data-cso-native-actions', '1');
      }

      var bar = el('div', 'fc536-trigger-bar');
      var btn = el('button', 'fc536-trigger-btn', '⛶ Full-Screen Studio & Live Preview');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        openFullscreen(form, { hubSlug: detectActiveHubSlug() });
      });
      bar.append(btn, el('span', 'fc536-trigger-meta', 'Split-Screen Editor + $0 AI Suite + 10s Auto-Save + Share Card PNG'));
      form.insertBefore(bar, form.firstChild);
    });
  }

  var pendingRouteWatcher = null;

  function cancelPendingRouteWatcher() {
    if (!pendingRouteWatcher) return;
    if (pendingRouteWatcher.observer) pendingRouteWatcher.observer.disconnect();
    if (pendingRouteWatcher.timer) window.clearTimeout(pendingRouteWatcher.timer);
    if (pendingRouteWatcher.triggerTimer) window.clearTimeout(pendingRouteWatcher.triggerTimer);
    pendingRouteWatcher = null;
  }

  function isDropdownOrTopbarTrigger(btn) {
    if (!btn) return true;
    if (btn.id === 'btnCreateNewMenu' || btn.id === 'btnGlobalNew' || btn.id === 'btnAdminUserMenu' || btn.id === 'btnAdminAiCopilot') return true;
    if (btn.hasAttribute('aria-haspopup') || btn.hasAttribute('aria-expanded') || btn.hasAttribute('data-dropdown-toggle')) return true;
    if (btn.classList && btn.classList.contains('dropdown-toggle')) return true;
    if (btn.closest && (
      btn.closest('header') ||
      btn.closest('.cso-topbar') ||
      btn.closest('#createNewWrap') ||
      btn.closest('#createNewDropdown') ||
      btn.closest('#adminUserMenuWrap') ||
      btn.closest('#adminUserDropdown') ||
      btn.closest('.fc536-overlay') ||
      btn.closest('.fc536-trigger-bar')
    )) {
      return true;
    }
    return false;
  }

  function findFirstComposerForm(ws) {
    if (!ws) return null;
    enhanceStudioForms();
    var wired = ws.querySelectorAll('form[data-fc536-wired="1"]');
    for (var i = 0; i < wired.length; i += 1) {
      if (!wired[i].hidden && wired[i].offsetParent !== null) return wired[i];
    }
    return wired[0] || null;
  }

  /**
   * Called after selecting a creation option inside the topbar '+ New ⌄' dropdown.
   * Waits for the target Studio hub to render its native creation form (clicking the hub's
   * native '+ New' button once if the hub starts on a list view) and launches Full-Screen Studio.
   */
  function launchAfterRoute(hubSlug) {
    cancelPendingRouteWatcher();
    var ws = document.getElementById('workspaceRoot');
    if (!ws) return;
    var resolvedHub = hubSlug || detectActiveHubSlug();
    var triggeredNativeBtn = false;

    function tryOpenForm() {
      if (activeSession) {
        cancelPendingRouteWatcher();
        return true;
      }
      var targetForm = findFirstComposerForm(ws);
      if (targetForm) {
        cancelPendingRouteWatcher();
        openFullscreen(targetForm, { hubSlug: resolvedHub || detectActiveHubSlug() });
        return true;
      }
      return false;
    }

    function maybeClickHubCreateButton() {
      if (triggeredNativeBtn || activeSession) return;
      if (tryOpenForm()) return;
      var btns = Array.prototype.slice.call(ws.querySelectorAll('button'));
      for (var i = 0; i < btns.length; i += 1) {
        var b = btns[i];
        if (b.disabled || b.hidden || b.offsetParent === null) continue;
        if (b.closest('.fc536-trigger-bar') || b.closest('.fc536-overlay')) continue;
        var da = String(b.getAttribute('data-action') || '').toLowerCase();
        var t = String(b.textContent || '').trim();
        if (/\b(?:row|option|delete|trash|remove|reset|cancel)\b/i.test(t)) continue;
        if (da === 'create' || da === 'new' || CREATE_BTN_RE.test(t) || /^\+\s*(?:add|new|upload|cloud)/i.test(t)) {
          triggeredNativeBtn = true;
          b.click();
          window.setTimeout(tryOpenForm, 180);
          return;
        }
      }
    }

    var obs = null;
    if (typeof MutationObserver === 'function') {
      obs = new MutationObserver(function () {
        if (!tryOpenForm()) {
          maybeClickHubCreateButton();
        }
      });
      obs.observe(ws, { childList: true, subtree: true });
    }

    var triggerTimer = window.setTimeout(function () {
      if (!tryOpenForm()) maybeClickHubCreateButton();
    }, 320);

    var stopTimer = window.setTimeout(function () {
      cancelPendingRouteWatcher();
    }, 3200);

    pendingRouteWatcher = { observer: obs, timer: stopTimer, triggerTimer: triggerTimer };

    // Immediate check in case hub rendered synchronously
    window.setTimeout(tryOpenForm, 120);
  }

  function installAutoLaunchAndObserver() {
    enhanceStudioForms();
    var root = document.getElementById('workspaceRoot') || document.body;
    if (root && typeof MutationObserver === 'function') {
      var obs = new MutationObserver(function () {
        enhanceStudioForms();
      });
      obs.observe(root, { childList: true, subtree: true });
    }

    // Automatically open Full-Screen Split-Screen Studio when clicking in-workspace Creation triggers.
    // Strictly skips <header>, .cso-topbar, #btnCreateNewMenu, #btnGlobalNew, and any dropdown toggle.
    document.addEventListener('click', function (ev) {
      if (activeSession) return;
      var btn = ev.target && ev.target.closest ? ev.target.closest('button, a') : null;
      if (!btn || isDropdownOrTopbarTrigger(btn)) return;
      var ws = document.getElementById('workspaceRoot');
      if (ws && !ws.contains(btn)) return;
      var dataAct = String(btn.getAttribute('data-action') || '').toLowerCase();
      var txt = String(btn.textContent || '').trim();
      var isCreateTrigger = dataAct === 'create' || dataAct === 'new' || CREATE_BTN_RE.test(txt);
      if (!isCreateTrigger) return;
      // Do not intercept sub-row helper buttons like "+ Add Topic Row" or "+ Add File Row"
      if (/\b(?:row|option|cloud|folder|photo)\b/i.test(txt) && !/\bnew\b/i.test(txt)) return;

      window.setTimeout(function () {
        if (activeSession) return;
        var targetForm = findFirstComposerForm(ws);
        if (targetForm) openFullscreen(targetForm, { hubSlug: detectActiveHubSlug() });
      }, 220);
    }, true);
  }

  win.CSOFullscreenComposerV536 = {
    open: openFullscreen,
    close: closeFullscreen,
    launchAfterRoute: launchAfterRoute,
    cancelPendingRouteWatcher: cancelPendingRouteWatcher,
    isDropdownOrTopbarTrigger: isDropdownOrTopbarTrigger,
    cleanPastedFormatting: cleanPastedFormatting,
    compressImageIfNeeded: compressImageIfNeeded,
    downloadShareCardPng: downloadShareCardPng
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installAutoLaunchAndObserver);
  else installAutoLaunchAndObserver();
})(window);

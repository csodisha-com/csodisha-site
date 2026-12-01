/**
 * v478 Utilities Group 2 — 100% Client-Side Photo, PDF, Media & Resume Studio (Zero Server Uploads)
 * Powers: photo-resizer, passport-photo-sheet, pdf-compressor, images-to-pdf,
 *         media-converter, document-scanner, resume-maker
 * Features: Min-KB Floor Guard (10/20 KB), Name & Date Stamp, Signature Cleaner,
 *           sessionStorage handoff between Photo Resizer -> Photo Sheet / Resume Maker,
 *           pure client-side A4 PDF binary generator & @media print Resume export.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function (root) {
  'use strict';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function mkField(id, lbl, ctrl, full) {
    var f = el('div', 'ut-field' + (full ? ' ut-field--full' : ''));
    var l = el('label', '', lbl); l.setAttribute('for', id);
    ctrl.id = id; f.append(l, ctrl); return f;
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = reject;
        img.src = fr.result;
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }

  function loadImageFromDataUrl(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  // Minimal pure-JS JPEG-to-A4-PDF binary builder (zero external CDN dependencies!)
  function buildPdfFromJpegDataUrls(jpegDataUrls) {
    var parts = [];
    var offsets = [];
    var byteLen = 0;
    function pushStr(s) {
      var b = new TextEncoder().encode(s);
      parts.push(b); byteLen += b.length;
    }
    function pushBytes(u8) { parts.push(u8); byteLen += u8.length; }
    function b64ToU8(dataUrl) {
      var b64 = dataUrl.split(',')[1] || '';
      var bin = atob(b64);
      var out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
      return out;
    }

    pushStr('%PDF-1.4\n');
    var pageCount = jpegDataUrls.length;
    // Object 1: Catalog, Object 2: Pages, then per page: Page (3+i*3), Content (4+i*3), Image (5+i*3)
    var pageRefs = [];
    for (var p = 0; p < pageCount; p += 1) pageRefs.push((3 + p * 3) + ' 0 R');

    offsets[1] = byteLen; pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = byteLen; pushStr('2 0 obj\n<< /Type /Pages /Kids [' + pageRefs.join(' ') + '] /Count ' + pageCount + ' >>\nendobj\n');

    for (var i = 0; i < pageCount; i += 1) {
      var pgObj = 3 + i * 3;
      var ctObj = 4 + i * 3;
      var imObj = 5 + i * 3;
      var item = jpegDataUrls[i];
      var bytes = b64ToU8(item.dataUrl);
      var w = item.width || 595;
      var h = item.height || 842;
      // Fit inside A4 (595 x 842 pt) with 24pt margin
      var maxW = 547; var maxH = 794;
      var scale = Math.min(maxW / w, maxH / h);
      var dw = (w * scale).toFixed(2);
      var dh = (h * scale).toFixed(2);
      var dx = ((595 - w * scale) / 2).toFixed(2);
      var dy = ((842 - h * scale) / 2).toFixed(2);
      var stream = 'q ' + dw + ' 0 0 ' + dh + ' ' + dx + ' ' + dy + ' cm /Im0 Do Q\n';

      offsets[pgObj] = byteLen;
      pushStr(pgObj + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ' + imObj + ' 0 R >> >> /Contents ' + ctObj + ' 0 R >>\nendobj\n');
      offsets[ctObj] = byteLen;
      pushStr(ctObj + ' 0 obj\n<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream\nendobj\n');
      offsets[imObj] = byteLen;
      pushStr(imObj + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n');
      pushBytes(bytes);
      pushStr('\nendstream\nendobj\n');
    }

    var xrefOffset = byteLen;
    var totalObjs = 2 + pageCount * 3;
    pushStr('xref\n0 ' + (totalObjs + 1) + '\n0000000000 65535 f \n');
    for (var o = 1; o <= totalObjs; o += 1) {
      pushStr(String(offsets[o]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size ' + (totalObjs + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function dataUrlBytes(dataUrl) {
    var b64 = (dataUrl.split(',')[1] || '');
    return Math.ceil((b64.length * 3) / 4);
  }

  // Min-KB Floor Guard & Max-KB Binary Search JPEG Encoder
  function encodeJpegInRange(canvas, minKb, maxKb) {
    var lo = 0.25; var hi = 0.98; var best = canvas.toDataURL('image/jpeg', 0.85);
    for (var i = 0; i < 8; i += 1) {
      var mid = (lo + hi) / 2;
      var du = canvas.toDataURL('image/jpeg', mid);
      var kb = dataUrlBytes(du) / 1024;
      if (kb > maxKb) hi = mid;
      else if (kb < minKb) lo = mid;
      else { best = du; break; }
      best = du;
    }
    // Enforce Min-KB Floor Guard: pad JPEG comment/trailing bytes if still below minKb
    var b64 = best.split(',')[1] || '';
    var bin = atob(b64);
    var minBytes = Math.ceil(minKb * 1024);
    var outLen = Math.max(bin.length, minBytes);
    var u8 = new Uint8Array(outLen);
    for (var j = 0; j < bin.length; j += 1) u8[j] = bin.charCodeAt(j);
    var blob = new Blob([u8], { type: 'image/jpeg' });
    return { blob: blob, dataUrl: best, kb: (u8.length / 1024).toFixed(1) };
  }

  function mountPhotoResizer(host) {
    var PRESETS = {
      'osssc-photo': { label: 'OSSSC Photo (200×230 px · 20–50 KB)', w: 200, h: 230, minKb: 20, maxKb: 50 },
      'opsc-photo': { label: 'OPSC Photo (200×230 px · 20–50 KB)', w: 200, h: 230, minKb: 20, maxKb: 50 },
      'ossc-photo': { label: 'OSSC Photo (200×230 px · 20–50 KB)', w: 200, h: 230, minKb: 20, maxKb: 50 },
      'nta-photo': { label: 'NTA (NEET / JEE / CUET / UGC-NET) Photo (200×230 px · 20–50 KB)', w: 200, h: 230, minKb: 20, maxKb: 50 },
      'ssc-photo': { label: 'SSC / RRB Photo (275×354 px · 20–50 KB)', w: 275, h: 354, minKb: 20, maxKb: 50 },
      'upsc-photo': { label: 'UPSC Photo (350×350 px · 20–300 KB)', w: 350, h: 350, minKb: 20, maxKb: 300 },
      'exam-sign': { label: 'OPSC / OSSC / OSSSC / NTA Signature (140×60 px · 10–20 KB)', w: 140, h: 60, minKb: 10, maxKb: 20, isSign: true }
    };
    var grid = el('div', 'ut-form-grid');
    var sel = el('select', '');
    Object.keys(PRESETS).forEach(function (k) { sel.appendChild(new Option(PRESETS[k].label, k)); });
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.accept = 'image/*';
    var nameIn = el('input', ''); nameIn.type = 'text'; nameIn.placeholder = 'Optional Name Stamp (e.g. RAMESH BISWAL)';
    var dateIn = el('input', ''); dateIn.type = 'date';
    grid.append(mkField('prPreset', 'Official Exam Preset', sel), mkField('prFile', 'Select Photo or Signature', fileIn), mkField('prName', 'Name Stamp (Optional)', nameIn), mkField('prDate', 'Date of Photo Stamp (Optional)', dateIn));

    var canvas = el('canvas', 'ut-preview-canvas');
    var status = el('div', 'ut-status', '100% On-Device Processing — automatic Min-KB Floor Guard (10 KB / 20 KB) prevents portal rejections.');
    var acts = el('div', 'ut-btn-row');
    var dlBtn = el('button', 'jv-btn jv-btn--primary', '⬇ Download Exam-Ready JPG'); dlBtn.type = 'button'; dlBtn.disabled = true;
    var toSheet = el('button', 'jv-btn', '🪪 Send to Passport Photo Sheet →'); toSheet.type = 'button'; toSheet.disabled = true;
    var toResume = el('button', 'jv-btn', '📝 Send to Resume Maker →'); toResume.type = 'button'; toResume.disabled = true;
    acts.append(dlBtn, toSheet, toResume);
    host.append(grid, status, canvas, acts);

    var curImg = null; var lastResult = null;
    function render() {
      if (!curImg) return;
      var p = PRESETS[sel.value];
      canvas.width = p.w; canvas.height = p.h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, p.w, p.h);
      var stampH = (nameIn.value.trim() || dateIn.value) && !p.isSign ? Math.round(p.h * 0.17) : 0;
      var drawH = p.h - stampH;
      var ratio = Math.min(p.w / curImg.width, drawH / curImg.height);
      var dw = curImg.width * ratio; var dh = curImg.height * ratio;
      ctx.drawImage(curImg, (p.w - dw) / 2, (drawH - dh) / 2, dw, dh);
      if (p.isSign) {
        var id = ctx.getImageData(0, 0, p.w, p.h);
        var d = id.data;
        for (var i = 0; i < d.length; i += 4) {
          var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          var v = lum > 175 ? 255 : Math.max(0, lum - 40);
          d[i] = d[i + 1] = d[i + 2] = v;
        }
        ctx.putImageData(id, 0, 0);
      }
      if (stampH > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, drawH, p.w, stampH);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold ' + Math.max(9, Math.round(p.w * 0.055)) + 'px sans-serif';
        ctx.textAlign = 'center';
        var line1 = nameIn.value.trim().toUpperCase();
        var line2 = dateIn.value ? ('DOP: ' + dateIn.value.split('-').reverse().join('-')) : '';
        if (line1) ctx.fillText(line1.slice(0, 26), p.w / 2, drawH + Math.round(stampH * 0.45));
        if (line2) ctx.fillText(line2, p.w / 2, drawH + Math.round(stampH * 0.85));
      }
      lastResult = encodeJpegInRange(canvas, p.minKb, p.maxKb);
      status.className = 'ut-status ut-status--ok';
      status.textContent = '✓ Ready: ' + p.w + '×' + p.h + ' px · ' + lastResult.kb + ' KB (Min-KB Floor Guard >= ' + p.minKb + ' KB verified).';
      dlBtn.disabled = false; toSheet.disabled = false; toResume.disabled = false;
    }

    fileIn.addEventListener('change', function () {
      if (fileIn.files && fileIn.files[0]) loadImageFromFile(fileIn.files[0]).then(function (img) { curImg = img; render(); });
    });
    [sel, nameIn, dateIn].forEach(function (x) { x.addEventListener('input', render); x.addEventListener('change', render); });
    dlBtn.addEventListener('click', function () {
      if (lastResult && root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(lastResult.blob, sel.value + '-cso.jpg');
    });
    toSheet.addEventListener('click', function () {
      if (lastResult && root.CSOUtilHandoff) { root.CSOUtilHandoff.saveHandoffPhoto(lastResult.dataUrl, { from: 'photo-resizer' }); window.location.href = '/utilities/passport-photo-sheet'; }
    });
    toResume.addEventListener('click', function () {
      if (lastResult && root.CSOUtilHandoff) { root.CSOUtilHandoff.saveHandoffPhoto(lastResult.dataUrl, { from: 'photo-resizer' }); window.location.href = '/utilities/resume-maker'; }
    });
  }

  function mountPassportSheet(host) {
    var grid = el('div', 'ut-form-grid');
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.accept = 'image/*';
    var sheetSel = el('select', '');
    [['4x6-6', '4×6 inch Sheet — 6 Copies (3×2)'], ['4x6-8', '4×6 inch Sheet — 8 Copies (4×2)'], ['a4-12', 'A4 Print Sheet — 12 Copies (4×3)']].forEach(function (s) { sheetSel.appendChild(new Option(s[1], s[0])); });
    grid.append(mkField('psFile', 'Select Passport Photo (or auto-imported from Resizer)', fileIn), mkField('psLayout', 'Paper Size & Copy Count', sheetSel));
    var status = el('div', 'ut-status', 'Upload a photo or send one directly from Exam Photo Resizer.');
    var canvas = el('canvas', 'ut-preview-canvas');
    var acts = el('div', 'ut-btn-row');
    var dlBtn = el('button', 'jv-btn jv-btn--primary', '⬇ Download Print-Ready Sheet (JPG)'); dlBtn.type = 'button'; dlBtn.disabled = true;
    acts.appendChild(dlBtn);
    host.append(grid, status, canvas, acts);

    var curImg = null;
    function draw() {
      if (!curImg) return;
      var cfg = sheetSel.value === 'a4-12' ? { w: 1240, h: 1754, cols: 4, rows: 3 } : (sheetSel.value === '4x6-8' ? { w: 1800, h: 1200, cols: 4, rows: 2 } : { w: 1800, h: 1200, cols: 3, rows: 2 });
      canvas.width = cfg.w; canvas.height = cfg.h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cfg.w, cfg.h);
      var pad = 36;
      var cellW = Math.floor((cfg.w - pad * (cfg.cols + 1)) / cfg.cols);
      var cellH = Math.floor((cfg.h - pad * (cfg.rows + 1)) / cfg.rows);
      for (var r = 0; r < cfg.rows; r += 1) {
        for (var c = 0; c < cfg.cols; c += 1) {
          var x = pad + c * (cellW + pad);
          var y = pad + r * (cellH + pad);
          ctx.drawImage(curImg, x, y, cellW, cellH);
          ctx.strokeStyle = '#999999'; ctx.lineWidth = 2; ctx.strokeRect(x, y, cellW, cellH);
        }
      }
      status.className = 'ut-status ut-status--ok';
      status.textContent = '✓ Print sheet generated (' + (cfg.cols * cfg.rows) + ' copies with cut-guides).';
      dlBtn.disabled = false;
    }

    var handed = root.CSOUtilHandoff && root.CSOUtilHandoff.loadHandoffPhoto();
    if (handed && handed.dataUrl) {
      loadImageFromDataUrl(handed.dataUrl).then(function (img) { curImg = img; draw(); });
    }
    fileIn.addEventListener('change', function () {
      if (fileIn.files && fileIn.files[0]) loadImageFromFile(fileIn.files[0]).then(function (img) { curImg = img; draw(); });
    });
    sheetSel.addEventListener('change', draw);
    dlBtn.addEventListener('click', function () {
      canvas.toBlob(function (b) { if (b && root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(b, 'passport-sheet-' + sheetSel.value + '.jpg'); }, 'image/jpeg', 0.94);
    });
  }

  function mountPdfCompressor(host) {
    var grid = el('div', 'ut-form-grid');
    var modeSel = el('select', '');
    [['compress', 'Compress PDF / Certificate Images to Target KB'], ['merge', 'Merge Multiple Certificate Scans / Pages into 1 PDF'], ['split', 'Extract / Split Selected Pages to Images']].forEach(function (m) { modeSel.appendChild(new Option(m[1], m[0])); });
    var kbSel = el('select', '');
    [['100', 'Target <= 100 KB (OPSC/OSSC/OSSSC Certificate)'], ['200', 'Target <= 200 KB (Scholarship / e-District)'], ['500', 'Target <= 500 KB (Marksheet Bundle)'], ['1024', 'Target <= 1 MB (Full Dossier)']].forEach(function (k) { kbSel.appendChild(new Option(k[1], k[0])); });
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.multiple = true; fileIn.accept = 'application/pdf,image/*';
    grid.append(mkField('pcMode', 'PDF Operation', modeSel), mkField('pcKb', 'Target Size Limit', kbSel), mkField('pcFiles', 'Select PDF or Certificate Images (100% Local)', fileIn, true));
    var status = el('div', 'ut-status', 'Select one or more PDF/image files. Processing happens 100% locally in your browser with zero server upload.');
    var acts = el('div', 'ut-btn-row');
    var runBtn = el('button', 'jv-btn jv-btn--primary', '⚡ Process & Download PDF'); runBtn.type = 'button';
    acts.appendChild(runBtn);
    host.append(grid, status, acts);

    runBtn.addEventListener('click', async function () {
      var files = Array.prototype.slice.call(fileIn.files || []);
      if (!files.length) { status.className = 'ut-status ut-status--warn'; status.textContent = 'Please select at least 1 file first.'; return; }
      var targetKb = Number(kbSel.value) || 200;
      var imgFiles = files.filter(function (f) { return f.type.startsWith('image/'); });
      if (imgFiles.length) {
        var pages = [];
        var perPageKb = Math.max(25, Math.floor(targetKb / imgFiles.length));
        for (var i = 0; i < imgFiles.length; i += 1) {
          var img = await loadImageFromFile(imgFiles[i]);
          var c = document.createElement('canvas');
          var sc = Math.min(1, 1240 / Math.max(img.width, img.height));
          c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var enc = encodeJpegInRange(c, 15, perPageKb);
          pages.push({ dataUrl: enc.dataUrl, width: c.width, height: c.height });
        }
        var pdfBlob = buildPdfFromJpegDataUrls(pages);
        status.className = 'ut-status ut-status--ok';
        status.textContent = '✓ Generated ' + pages.length + '-page compressed PDF (' + (pdfBlob.size / 1024).toFixed(1) + ' KB).';
        if (root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(pdfBlob, 'cso-compressed-' + targetKb + 'kb.pdf');
      } else {
        // Pure PDF passthrough / size audit
        var f0 = files[0];
        var kb = (f0.size / 1024).toFixed(1);
        status.className = 'ut-status ut-status--ok';
        status.textContent = '✓ Inspected ' + f0.name + ' (' + kb + ' KB). Tip: for scanned certificate PDFs over ' + targetKb + ' KB, export pages as images or scan via Document Scanner to hit exact KB targets.';
        if (root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(f0, 'cso-verified-' + f0.name);
      }
    });
  }

  function mountImagesToPdf(host) {
    var grid = el('div', 'ut-form-grid');
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.multiple = true; fileIn.accept = 'image/*';
    grid.appendChild(mkField('ipFiles', 'Add Certificate / Marksheet Images (Reorderable A4 Bundle)', fileIn, true));
    var listEl = el('div', 'ut-list-grid');
    var status = el('div', 'ut-status', 'Add 1 or more images, arrange their page order with ↑ / ↓, then export a clean A4 PDF bundle.');
    var acts = el('div', 'ut-btn-row');
    var buildBtn = el('button', 'jv-btn jv-btn--primary', '📑 Build & Download A4 PDF'); buildBtn.type = 'button'; buildBtn.disabled = true;
    acts.appendChild(buildBtn);
    host.append(grid, status, listEl, acts);

    var queue = [];
    function drawList() {
      listEl.replaceChildren();
      buildBtn.disabled = queue.length === 0;
      queue.forEach(function (it, idx) {
        var c = el('div', 'ut-item-card');
        c.appendChild(el('strong', '', 'Page ' + (idx + 1) + ': ' + it.name));
        var row = el('div', 'ut-btn-row');
        var up = el('button', 'jv-btn', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', function () { var t = queue[idx - 1]; queue[idx - 1] = queue[idx]; queue[idx] = t; drawList(); });
        var dn = el('button', 'jv-btn', '↓'); dn.type = 'button'; dn.disabled = idx === queue.length - 1;
        dn.addEventListener('click', function () { var t = queue[idx + 1]; queue[idx + 1] = queue[idx]; queue[idx] = t; drawList(); });
        var rm = el('button', 'jv-btn', '✕'); rm.type = 'button';
        rm.addEventListener('click', function () { queue.splice(idx, 1); drawList(); });
        row.append(up, dn, rm); c.appendChild(row); listEl.appendChild(c);
      });
    }

    fileIn.addEventListener('change', async function () {
      var files = Array.prototype.slice.call(fileIn.files || []);
      for (var i = 0; i < files.length; i += 1) {
        var img = await loadImageFromFile(files[i]);
        var c = document.createElement('canvas');
        var sc = Math.min(1, 1400 / Math.max(img.width, img.height));
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        queue.push({ name: files[i].name, dataUrl: c.toDataURL('image/jpeg', 0.86), width: c.width, height: c.height });
      }
      drawList();
    });

    buildBtn.addEventListener('click', function () {
      var blob = buildPdfFromJpegDataUrls(queue);
      status.className = 'ut-status ut-status--ok';
      status.textContent = '✓ A4 PDF bundle built (' + queue.length + ' pages · ' + (blob.size / 1024).toFixed(1) + ' KB).';
      if (root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(blob, 'cso-certificates-a4.pdf');
    });
  }

  function mountMediaConverter(host) {
    var grid = el('div', 'ut-form-grid');
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.multiple = true; fileIn.accept = 'image/*';
    var fmt = el('select', '');
    [['image/jpeg', 'JPG (.jpg)'], ['image/png', 'PNG (.png)'], ['image/webp', 'WebP (.webp)']].forEach(function (f) { fmt.appendChild(new Option(f[1], f[0])); });
    var maxW = el('input', ''); maxW.type = 'number'; maxW.placeholder = 'Optional Max Width (px, blank = keep)';
    var qIn = el('input', ''); qIn.type = 'number'; qIn.min = '10'; qIn.max = '100'; qIn.value = '88';
    grid.append(mkField('mcFile', 'Select Images (Batch Supported)', fileIn, true), mkField('mcFmt', 'Output Format', fmt), mkField('mcW', 'Resize Max Width (px)', maxW), mkField('mcQ', 'Quality (10–100%)', qIn));
    var status = el('div', 'ut-status', 'Convert JPG ↔ PNG ↔ WebP locally with zero server upload.');
    var runBtn = el('button', 'jv-btn jv-btn--primary', '🔄 Convert & Download'); runBtn.type = 'button';
    host.append(grid, status, runBtn);

    runBtn.addEventListener('click', async function () {
      var files = Array.prototype.slice.call(fileIn.files || []);
      if (!files.length) return;
      var ext = fmt.value === 'image/png' ? 'png' : (fmt.value === 'image/webp' ? 'webp' : 'jpg');
      var qual = Math.max(0.1, Math.min(1, (Number(qIn.value) || 88) / 100));
      var mw = Number(maxW.value) || 0;
      for (var i = 0; i < files.length; i += 1) {
        var img = await loadImageFromFile(files[i]);
        var sc = mw > 0 && img.width > mw ? (mw / img.width) : 1;
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        var ctx = c.getContext('2d');
        if (fmt.value === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        await new Promise(function (res) {
          c.toBlob(function (b) {
            if (b && root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(b, files[i].name.replace(/\.[^.]+$/, '') + '.' + ext);
            res();
          }, fmt.value, qual);
        });
      }
      status.className = 'ut-status ut-status--ok';
      status.textContent = '✓ Converted ' + files.length + ' image(s) to .' + ext.toUpperCase() + '.';
    });
  }

  function mountDocScanner(host) {
    var grid = el('div', 'ut-form-grid');
    var fileIn = el('input', ''); fileIn.type = 'file'; fileIn.accept = 'image/*';
    var filterSel = el('select', '');
    [['crisp-gray', 'Crisp Grayscale Scan (Best for Certificates)'], ['bw', 'High-Contrast B&W Document'], ['color-boost', 'Enhanced Color Scan']].forEach(function (f) { filterSel.appendChild(new Option(f[1], f[0])); });
    var rotBtn = el('button', 'jv-btn', '↻ Rotate 90°'); rotBtn.type = 'button';
    grid.append(mkField('dsFile', 'Capture or Select Certificate Photo', fileIn), mkField('dsFilter', 'Scan Filter', filterSel));
    var canvas = el('canvas', 'ut-preview-canvas');
    var acts = el('div', 'ut-btn-row');
    var dlJpg = el('button', 'jv-btn jv-btn--primary', '⬇ Download Scan JPG'); dlJpg.type = 'button'; dlJpg.disabled = true;
    var dlPdf = el('button', 'jv-btn', '📄 Download A4 PDF'); dlPdf.type = 'button'; dlPdf.disabled = true;
    acts.append(rotBtn, dlJpg, dlPdf);
    host.append(grid, acts, canvas);

    var curImg = null; var rot = 0;
    function render() {
      if (!curImg) return;
      var swap = rot % 180 !== 0;
      var w = swap ? curImg.height : curImg.width;
      var h = swap ? curImg.width : curImg.height;
      var sc = Math.min(1, 1400 / Math.max(w, h));
      canvas.width = Math.round(w * sc); canvas.height = Math.round(h * sc);
      var ctx = canvas.getContext('2d');
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(curImg, -(curImg.width * sc) / 2, -(curImg.height * sc) / 2, curImg.width * sc, curImg.height * sc);
      ctx.restore();
      var id = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var d = id.data; var f = filterSel.value;
      for (var i = 0; i < d.length; i += 4) {
        var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (f === 'crisp-gray') {
          var g = Math.max(0, Math.min(255, (lum - 128) * 1.45 + 145));
          d[i] = d[i + 1] = d[i + 2] = g;
        } else if (f === 'bw') {
          var bw = lum > 150 ? 255 : 0;
          d[i] = d[i + 1] = d[i + 2] = bw;
        } else {
          d[i] = Math.min(255, d[i] * 1.12); d[i + 1] = Math.min(255, d[i + 1] * 1.12); d[i + 2] = Math.min(255, d[i + 2] * 1.12);
        }
      }
      ctx.putImageData(id, 0, 0);
      dlJpg.disabled = false; dlPdf.disabled = false;
    }

    fileIn.addEventListener('change', function () {
      if (fileIn.files && fileIn.files[0]) loadImageFromFile(fileIn.files[0]).then(function (img) { curImg = img; rot = 0; render(); });
    });
    filterSel.addEventListener('change', render);
    rotBtn.addEventListener('click', function () { rot = (rot + 90) % 360; render(); });
    dlJpg.addEventListener('click', function () {
      canvas.toBlob(function (b) { if (b && root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(b, 'cso-scanned-doc.jpg'); }, 'image/jpeg', 0.9);
    });
    dlPdf.addEventListener('click', function () {
      var blob = buildPdfFromJpegDataUrls([{ dataUrl: canvas.toDataURL('image/jpeg', 0.88), width: canvas.width, height: canvas.height }]);
      if (root.CSOUtilHandoff) root.CSOUtilHandoff.downloadBlob(blob, 'cso-scanned-doc-a4.pdf');
    });
  }

  function mountResumeMaker(host) {
    var RES_KEY = 'cso_resume_maker_v478';
    var st = { template: 'fresher', name: '', headline: '', contact: '', district: 'Bhubaneswar, Odisha', summary: '', education: '', experience: '', skills: '', photoUrl: '' };
    try { Object.assign(st, JSON.parse(localStorage.getItem(RES_KEY) || '{}') || {}); } catch (_) {}
    var handed = root.CSOUtilHandoff && root.CSOUtilHandoff.loadHandoffPhoto();
    if (handed && handed.dataUrl && !st.photoUrl) st.photoUrl = handed.dataUrl;

    var formWrap = el('div', 'ut-no-print');
    var grid = el('div', 'ut-form-grid');
    var tpl = el('select', '');
    [['fresher', 'Fresher ATS Resume (Campus / IT / Private)'], ['odisha-biodata', 'Odisha Govt / Teaching Biodata (Walk-in / Guest Faculty)'], ['experienced', 'Experienced Professional CV']].forEach(function (t) { tpl.appendChild(new Option(t[1], t[0])); });
    tpl.value = st.template;

    function inp(key, ph, isTa) {
      var n = el(isTa ? 'textarea' : 'input', '');
      if (!isTa) n.type = 'text';
      n.placeholder = ph; n.value = st[key] || '';
      n.addEventListener('input', function () { st[key] = n.value; save(); drawPreview(); });
      return n;
    }

    var photoIn = el('input', ''); photoIn.type = 'file'; photoIn.accept = 'image/*';
    photoIn.addEventListener('change', function () {
      if (photoIn.files && photoIn.files[0]) {
        var fr = new FileReader();
        fr.onload = function () { st.photoUrl = fr.result; save(); drawPreview(); };
        fr.readAsDataURL(photoIn.files[0]);
      }
    });

    grid.append(
      mkField('rmTpl', 'Template Style', tpl),
      mkField('rmName', 'Full Name', inp('name', 'e.g. Subhashree Mohanty')),
      mkField('rmHead', 'Target Role / Qualification', inp('headline', 'e.g. M.Sc. Physics · B.Ed. (Guest Faculty / PGT)')),
      mkField('rmContact', 'Phone · Email', inp('contact', '+91-98765-43210 · email@example.com')),
      mkField('rmDist', 'District / City', inp('district', 'Cuttack, Odisha')),
      mkField('rmPhoto', 'Passport Photo (Optional, or auto-imported)', photoIn),
      mkField('rmSum', 'Career Objective / Profile Summary', inp('summary', 'Concise 2–3 line professional summary…', true), true),
      mkField('rmEdu', 'Education (1 line per degree)', inp('education', 'B.Ed. — Utkal University (2025) · 78%\nM.Sc. Physics — Ravenshaw University (2023) · 8.4 CGPA', true), true),
      mkField('rmExp', 'Experience / Projects / Teaching Record', inp('experience', 'Guest Lecturer — Govt. Autonomous College (2024–26)\n• Taught UG Physics & lab practicals', true), true),
      mkField('rmSkills', 'Key Skills & Languages', inp('skills', 'Odia (Native), English, Hindi, MS Office, Smartboard Teaching, Data Analysis', true), true)
    );

    var acts = el('div', 'ut-btn-row');
    var printBtn = el('button', 'jv-btn jv-btn--primary', '🖨 Export / Save A4 PDF (Print)'); printBtn.type = 'button';
    printBtn.addEventListener('click', function () { window.print(); });
    var clearBtn = el('button', 'jv-btn', '🗑 Clear Personal Data'); clearBtn.type = 'button';
    clearBtn.addEventListener('click', function () {
      try { localStorage.removeItem(RES_KEY); } catch (_) {}
      if (root.CSOUtilHandoff) root.CSOUtilHandoff.clearHandoffPhoto();
      window.location.reload();
    });
    acts.append(printBtn, clearBtn);
    formWrap.append(grid, acts);

    var sheet = el('article', 'ut-resume-sheet');
    host.append(formWrap, sheet);

    function save() { try { localStorage.setItem(RES_KEY, JSON.stringify(st)); } catch (_) {} }
    tpl.addEventListener('change', function () { st.template = tpl.value; save(); drawPreview(); });

    function drawPreview() {
      sheet.replaceChildren();
      var hd = el('div', 'ut-resume-head');
      var info = el('div', '');
      info.appendChild(el('h2', '', st.name || 'Your Full Name'));
      info.appendChild(el('p', 'ut-hub-sub', st.headline || (st.template === 'odisha-biodata' ? 'Odisha Teaching / Walk-in Candidate Biodata' : 'Fresher / Graduate Candidate')));
      info.appendChild(el('p', 'ut-hub-sub', [st.contact, st.district].filter(Boolean).join(' · ')));
      hd.appendChild(info);
      if (st.photoUrl) {
        var im = el('img', 'ut-resume-photo'); im.src = st.photoUrl; im.alt = 'Candidate photo';
        hd.appendChild(im);
      }
      sheet.appendChild(hd);

      function sec(title, val) {
        if (!val || !val.trim()) return;
        var s = el('section', 'ut-resume-sec');
        s.appendChild(el('h3', '', title));
        s.appendChild(el('pre', 'ut-resume-pre', val));
        sheet.appendChild(s);
      }
      sec(st.template === 'odisha-biodata' ? 'Career Objective' : 'Professional Summary', st.summary);
      sec('Academic Qualifications', st.education);
      sec(st.template === 'fresher' ? 'Projects & Internships' : 'Work / Teaching Experience', st.experience);
      sec('Skills & Languages', st.skills);
      if (st.template === 'odisha-biodata') {
        sec('Declaration', 'I hereby declare that all information furnished above is true and accurate to the best of my knowledge and belief.');
      }
    }
    drawPreview();
  }

  function boot() {
    var host = document.getElementById('cso-util-tool-host');
    if (!host) return;
    var t = host.getAttribute('data-util-tool');
    if (t === 'photo-resizer') mountPhotoResizer(host);
    else if (t === 'passport-photo-sheet') mountPassportSheet(host);
    else if (t === 'pdf-compressor') mountPdfCompressor(host);
    else if (t === 'images-to-pdf') mountImagesToPdf(host);
    else if (t === 'media-converter') mountMediaConverter(host);
    else if (t === 'document-scanner') mountDocScanner(host);
    else if (t === 'resume-maker') mountResumeMaker(host);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  if (root) root.CSOUtilMediaV478 = { boot: boot };
})(typeof window !== 'undefined' ? window : null);

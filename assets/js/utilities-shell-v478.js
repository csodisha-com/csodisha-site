/**
 * v550 Utilities Shared Shell — Launcher Search, Pinned Favorite Tools (localStorage),
 * Sibling Pill Scroll Arrows, sessionStorage Photo Handoff (CSOUtilHandoff) & .ics Download Helper.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function (root) {
  'use strict';

  var PHOTO_KEY = 'cso_util_handoff_photo_v478';
  var PINNED_KEY = 'cso_util_pinned_v550';

  function loadPinnedTools() {
    try {
      var raw = localStorage.getItem(PINNED_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (x) { return x && typeof x.href === 'string' && typeof x.label === 'string'; }) : [];
    } catch (_) { return []; }
  }

  function savePinnedTools(list) {
    try {
      localStorage.setItem(PINNED_KEY, JSON.stringify((list || []).slice(0, 12)));
      return true;
    } catch (_) { return false; }
  }

  function isToolPinned(href) {
    return loadPinnedTools().some(function (x) { return x.href === href; });
  }

  function togglePinnedTool(href, label) {
    var list = loadPinnedTools();
    var idx = list.findIndex(function (x) { return x.href === href; });
    var pinned = false;
    if (idx !== -1) {
      list.splice(idx, 1);
      pinned = false;
    } else {
      list.unshift({ href: href, label: label || href });
      pinned = true;
    }
    savePinnedTools(list);
    return pinned;
  }

  function saveHandoffPhoto(dataUrl, meta) {
    try {
      sessionStorage.setItem(PHOTO_KEY, JSON.stringify({ dataUrl: dataUrl, meta: meta || {}, ts: Date.now() }));
      return true;
    } catch (_) { return false; }
  }

  function loadHandoffPhoto() {
    try {
      var raw = sessionStorage.getItem(PHOTO_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return (parsed && parsed.dataUrl) ? parsed : null;
    } catch (_) { return null; }
  }

  function clearHandoffPhoto() {
    try { sessionStorage.removeItem(PHOTO_KEY); } catch (_) {}
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 1500);
  }

  function downloadIcs(filename, events) {
    var esc = function (s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Common Sense Odisha//Odisha Calendar 2026-27//EN'];
    (events || []).forEach(function (ev, idx) {
      var m = String(ev.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
      var dt = m ? (m[1] + m[2] + m[3]) : '20260401';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:cso-cal-' + dt + '-' + idx + '@csodisha.com');
      lines.push('DTSTAMP:20261201T000000Z');
      lines.push('DTSTART;VALUE=DATE:' + dt);
      lines.push('SUMMARY:' + esc(ev.title || 'Odisha Event'));
      lines.push('DESCRIPTION:' + esc(ev.notes || 'Common Sense Odisha Calendar'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    downloadBlob(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }), filename);
  }

  function renderPinnedLauncherBar(launcher, links) {
    if (!launcher) return;
    var existing = document.getElementById('csoUtilPinnedBar');
    var pinned = loadPinnedTools();
    if (!pinned.length) {
      if (existing) existing.remove();
      return;
    }
    var bar = existing || document.createElement('section');
    bar.id = 'csoUtilPinnedBar';
    bar.className = 'ut-pinned-bar';
    bar.setAttribute('aria-label', 'Pinned Favorite Tools');
    bar.replaceChildren();

    var title = document.createElement('span');
    title.className = 'ut-pinned-bar__title';
    title.textContent = '★ Pinned Favorites:';
    bar.appendChild(title);

    var pills = document.createElement('div');
    pills.className = 'ut-pinned-bar__pills';
    pinned.forEach(function (item) {
      var pill = document.createElement('span');
      pill.className = 'ut-pinned-pill';
      var a = document.createElement('a');
      a.className = 'ut-pinned-pill__link';
      a.href = item.href;
      a.textContent = item.label;
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'ut-pinned-pill__rm';
      rm.setAttribute('aria-label', 'Unpin ' + item.label);
      rm.textContent = '×';
      rm.addEventListener('click', function () {
        togglePinnedTool(item.href, item.label);
        renderPinnedLauncherBar(launcher, links);
        syncLinkPinStars(links);
      });
      pill.append(a, rm);
      pills.appendChild(pill);
    });
    bar.appendChild(pills);

    if (!existing) {
      var searchRow = launcher.querySelector('.ut-search-row');
      if (searchRow && searchRow.nextSibling) launcher.insertBefore(bar, searchRow.nextSibling);
      else launcher.appendChild(bar);
    }
  }

  function syncLinkPinStars(links) {
    (links || []).forEach(function (a) {
      var btn = a.querySelector('.ut-pin-star');
      if (!btn) return;
      var pinned = isToolPinned(a.getAttribute('href') || '');
      btn.textContent = pinned ? '★' : '☆';
      btn.classList.toggle('is-pinned', pinned);
      btn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
    });
  }

  function mountToolPagePinButton() {
    var host = document.getElementById('cso-util-tool-host');
    if (!host) return;
    var slug = host.getAttribute('data-util-tool');
    if (!slug) return;
    var head = document.querySelector('.jv-row1-head');
    if (!head || head.querySelector('.ut-pin-btn')) return;
    var href = '/utilities/' + slug;
    var h1 = head.querySelector('h1');
    var label = (h1 && h1.textContent) ? h1.textContent.trim() : slug;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'jv-btn ut-pin-btn';
    function sync() {
      var on = isToolPinned(href);
      btn.textContent = on ? '★ Pinned Favorite' : '☆ Pin Favorite';
      btn.classList.toggle('is-pinned', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      togglePinnedTool(href, label);
      sync();
    });
    sync();
    head.appendChild(btn);
  }

  function boot() {
    // Wire horizontal sibling strip arrow controls
    var wrap = document.querySelector('.ut-sibling-wrap');
    if (wrap) {
      var strip = wrap.querySelector('.ut-sibling-strip');
      var prev = wrap.querySelector('[data-ut-scroll="prev"]');
      var next = wrap.querySelector('[data-ut-scroll="next"]');
      if (strip && prev) prev.addEventListener('click', function () { strip.scrollBy({ left: -240, behavior: 'smooth' }); });
      if (strip && next) next.addEventListener('click', function () { strip.scrollBy({ left: 240, behavior: 'smooth' }); });
    }

    // Mount Pin Favorite button on standalone tool pages
    mountToolPagePinButton();

    // Wire unified launcher search & pinned favorites on /utilities/
    var searchIn = document.getElementById('csoUtilLauncherSearch');
    var countEl = document.getElementById('csoUtilLauncherCount');
    var launcher = document.getElementById('cso-utilities-launcher');
    if (searchIn) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.ut-hub-card'));
      var links = Array.prototype.slice.call(document.querySelectorAll('.ut-tool-link'));

      // Attach compact pin star button inside each launcher tool row
      links.forEach(function (a) {
        if (a.querySelector('.ut-pin-star')) return;
        var href = a.getAttribute('href') || '';
        var lblSpan = a.querySelector('span');
        var label = (lblSpan && lblSpan.textContent) ? lblSpan.textContent.trim() : href;
        var right = document.createElement('span');
        right.className = 'ut-tool-link__right';
        var star = document.createElement('button');
        star.type = 'button';
        star.className = 'ut-pin-star';
        star.title = 'Pin or unpin favorite tool';
        star.setAttribute('aria-label', 'Pin ' + label);
        star.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          togglePinnedTool(href, label);
          syncLinkPinStars(links);
          renderPinnedLauncherBar(launcher, links);
        });
        var arrow = a.lastElementChild;
        if (arrow && arrow !== lblSpan) {
          right.append(star, arrow);
        } else {
          right.appendChild(star);
        }
        a.appendChild(right);
      });
      syncLinkPinStars(links);
      renderPinnedLauncherBar(launcher, links);

      searchIn.addEventListener('input', function () {
        var q = searchIn.value.trim().toLowerCase();
        var visible = 0;
        links.forEach(function (a) {
          var hay = (a.textContent + ' ' + (a.getAttribute('data-keywords') || '')).toLowerCase();
          var hit = !q || hay.indexOf(q) !== -1;
          a.hidden = !hit;
          if (hit) visible += 1;
        });
        cards.forEach(function (c) {
          var any = Array.prototype.some.call(c.querySelectorAll('.ut-tool-link'), function (a) { return !a.hidden; });
          c.hidden = !any;
        });
        if (countEl) countEl.textContent = visible + ' / ' + links.length + ' tools';
      });

      // Live D1 sync via /api/public/utilities-live (+ ?preview=draft for admins)
      var wantDraft = false;
      try { wantDraft = new URLSearchParams(root && root.location ? root.location.search : '').get('preview') === 'draft'; } catch (_) {}
      fetch('/api/public/utilities-live' + (wantDraft ? '?preview=draft' : ''), { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (d) {
          if (!d || !Array.isArray(d.utilities) || !d.utilities.length) return;
          var byRoute = {};
          d.utilities.forEach(function (u) { byRoute[u.route_path] = u; });
          var activeCount = 0;
          links.forEach(function (a) {
            var href = a.getAttribute('href') || '';
            var u = byRoute[href];
            if (!u) return;
            if (!wantDraft && Number(u.is_enabled) === 0) {
              a.hidden = true;
              return;
            }
            activeCount += 1;
            var kw = [u.title_en, u.title_or, u.summary_en, u.badge_label].filter(Boolean).join(' ');
            if (kw) a.setAttribute('data-keywords', (a.getAttribute('data-keywords') || '') + ' ' + kw);
          });
          if (countEl && activeCount > 0) countEl.textContent = activeCount + ' / ' + activeCount + ' tools';
          if (wantDraft && d.previewMode === 'draft') {
            if (launcher) {
              var banner = document.createElement('div');
              banner.className = 'ut-status ut-status--ok';
              banner.textContent = '👁️ Admin Draft Preview Mode active — synced live from Utilities & Atlas Studio (D1).';
              launcher.insertBefore(banner, launcher.firstChild);
            }
          }
        });
    }
  }

  var api = {
    saveHandoffPhoto: saveHandoffPhoto,
    loadHandoffPhoto: loadHandoffPhoto,
    clearHandoffPhoto: clearHandoffPhoto,
    loadPinnedTools: loadPinnedTools,
    togglePinnedTool: togglePinnedTool,
    isToolPinned: isToolPinned,
    downloadBlob: downloadBlob,
    downloadIcs: downloadIcs,
    boot: boot
  };
  if (root) root.CSOUtilHandoff = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : null);

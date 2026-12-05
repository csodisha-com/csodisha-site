/* CSO Shared Header, Navigation & Cross-Portal Saved Items Drawer (Strict CSP-Compliant) */
// Auth navigation links: href="/login.html" and href="/signup.html"
(() => {
  'use strict';

  let root = '../';
  const scriptEl = document.currentScript;
  if (scriptEl) {
    const src = scriptEl.getAttribute('src') || '';
    const idx = src.indexOf('assets/');
    if (idx !== -1) {
      root = src.slice(0, idx);
    }
  }
  if (!root) root = './';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  const NAV = [
    { key: 'jobs', labelEn: 'Jobs', labelOr: 'ଚାକିରି', fullEn: 'Jobs', fullOr: 'ଚାକିରି', icon: '💼', url: '/jobs/' },
    { key: 'careers', labelEn: 'Careers', labelOr: 'କ୍ୟାରିୟର୍', fullEn: 'Careers', fullOr: 'କ୍ୟାରିୟର୍', icon: '🧭', url: '/careers/' },
    { key: 'schemes-benefits', labelEn: 'Schemes & Benefits', labelOr: 'ଯୋଜନା ଓ ସୁବିଧା', fullEn: 'Schemes & Benefits', fullOr: 'ଯୋଜନା ଓ ସୁବିଧା', icon: '🏛', url: '/schemes/' },
    { key: 'study-library', labelEn: 'Study Library', labelOr: 'ଅଧ୍ୟୟନ ପାଠାଗାର', fullEn: 'Study Library', fullOr: 'ଅଧ୍ୟୟନ ପାଠାଗାର', icon: '📖', url: '/study-library/' },
    { key: 'utilities', labelEn: 'Utilities', labelOr: 'ଉପକରଣ', fullEn: 'Utilities', fullOr: 'ଉପକରଣ', icon: '🛠️', url: '/utilities/' },
    { key: 'community', labelEn: 'Community', labelOr: 'ସମୁଦାୟ', fullEn: 'Community', fullOr: 'ସମୁଦାୟ', icon: '👥', url: '/community/' },
    { key: 'about', labelEn: 'About', labelOr: 'ଆମ ବିଷୟରେ', fullEn: 'About', fullOr: 'ଆମ ବିଷୟରେ', icon: 'ⓘ', url: '/about/' }
  ];

  // Clean-slate v231 + v466 canonical 8-item nav (Home + 7 pillars)
  const MENUS = {
    'jobs': [],
    'careers': [],
    'jobs-careers': [],
    'schemes-benefits': [],
    'study-library': [],
    'utilities': [],
    'community': [],
    'about': []
  };

  const THEMES = ['light', 'dark', 'system', 'reading', 'sepia'];
  const THEME_ICONS = { light: '☀️', dark: '🌙', system: '💻', reading: '📖', sepia: '☕' };
  const PORTAL_THEMES = [
    { key: 'system', label: 'Civic Daylight', fullLabel: 'Civic Daylight (Auto)' },
    { key: 'dark', label: 'Midnight', fullLabel: 'Midnight Dark' },
    { key: 'reading', label: 'Warm Paper', fullLabel: 'Warm Paper (Reading)' },
    { key: 'utkal-bharat', label: 'High Contrast', fullLabel: 'High Contrast · Odisha & Bharat' }
  ];
  const PORTAL_THEME_KEYS = PORTAL_THEMES.map(t => t.key);
  const LN = { en: 'English', or: 'ଓଡ଼ିଆ' };

  function resolvePaletteToThemeKey(paletteName) {
    const raw = String(paletteName || '').toLowerCase();
    if (PORTAL_THEME_KEYS.includes(raw)) return raw;
    if (raw.includes('dark') || raw.includes('night') || raw.includes('midnight') || raw.includes('obsidian')) return 'dark';
    if (raw.includes('reading') || raw.includes('kalinga') || raw.includes('paper') || raw.includes('warm')) return 'reading';
    if (raw.includes('utkal') || raw.includes('bharat') || raw.includes('odisha') || raw.includes('heritage') || raw.includes('sandstone') || raw.includes('contrast')) return 'utkal-bharat';
    return 'system';
  }

  function getStoredPortalTheme() {
    try {
      const k = localStorage.getItem('cso_portal_theme');
      return PORTAL_THEME_KEYS.includes(k) ? k : '';
    } catch (e) {
      return '';
    }
  }

  function resolveEffectiveMode(themeKey) {
    if (themeKey === 'dark') return 'dark';
    if (themeKey === 'reading' || themeKey === 'utkal-bharat') return 'light';
    try {
      return (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function headerSvgIcon(kind) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('width', '18');
    s.setAttribute('height', '18');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.5');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    const add = (tag, attrs) => {
      const n = document.createElementNS(ns, tag);
      Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
      s.appendChild(n);
    };
    if (kind === 'globe') {
      add('circle', { cx: '12', cy: '12', r: '10' });
      add('path', { d: 'M2 12h20' });
      add('path', { d: 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z' });
    } else if (kind === 'text-smaller') {
      add('path', { d: 'M3 19 8.5 5 14 19M5.2 14h6.6' }); add('path', { d: 'M17 12h5' });
    } else if (kind === 'text-reset') {
      add('path', { d: 'M5 19 12 4l7 15M7.8 14h8.4' });
    } else if (kind === 'text-larger') {
      add('path', { d: 'M3 19 8.5 5 14 19M5.2 14h6.6' }); add('path', { d: 'M19.5 9.5v5M17 12h5' });
    } else if (kind === 'sun') {
      add('circle', { cx: '12', cy: '12', r: '4' });
      add('path', { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' });
    } else if (kind === 'moon') {
      add('path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' });
    } else if (kind === 'search') {
      add('circle', { cx: '11', cy: '11', r: '7' });
      add('line', { x1: '21', y1: '21', x2: '16.65', y2: '16.65' });
    } else if (kind === 'a11y') {
      add('circle', { cx: '12', cy: '4.5', r: '2' });
      add('path', { d: 'M5 9.5h14' });
      add('path', { d: 'M12 9.5v5.5' });
      add('path', { d: 'M9 21l3-6 3 6' });
    } else if (kind === 'user') {
      add('path', { d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' });
      add('circle', { cx: '12', cy: '7', r: '4' });
    } else if (kind === 'user-check') {
      add('path', { d: 'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' });
      add('circle', { cx: '8.5', cy: '7', r: '4' });
      add('polyline', { points: '17 11 19 13 23 9' });
    } else {
      add('path', { d: 'M4 6h16M4 12h16M4 18h16' });
    }
    return s;
  }

  function syncHeaderThemeBtn(activeKey) {
    const bt = document.getElementById('cso-ctl-theme');
    const cur = PORTAL_THEMES.find(t => t.key === activeKey);
    if (bt && cur) {
      bt.replaceChildren(headerSvgIcon(resolveEffectiveMode(cur.key) === 'dark' ? 'sun' : 'moon'));
      bt.title = `Theme: ${cur.fullLabel}`;
      bt.setAttribute('aria-label', `Toggle Theme (active: ${cur.fullLabel})`);
      bt.setAttribute('data-active-theme', cur.key);
    }
  }

  let activePortalTheme = getStoredPortalTheme() || 'system';

  function mapToDataThemeAttr(themeKey) {
    if (themeKey === 'utkal-bharat' || themeKey === 'odisha') return 'odisha';
    if (themeKey === 'dark' || themeKey === 'reading') return themeKey;
    return 'system';
  }

  function setPortalTheme(themeKey, persist = true) {
    const raw = themeKey === 'odisha' ? 'utkal-bharat' : themeKey;
    const key = PORTAL_THEME_KEYS.includes(raw) ? raw : 'system';
    activePortalTheme = key;
    document.documentElement.setAttribute('data-cso-theme', key);
    document.documentElement.setAttribute('data-theme', mapToDataThemeAttr(key));
    document.documentElement.setAttribute('data-cso-resolved-mode', resolveEffectiveMode(key));
    if (persist) {
      try { localStorage.setItem('cso_portal_theme', key); } catch (e) {}
    }
    syncHeaderThemeBtn(key);
    return key;
  }

  window.CSOTheme = {
    THEMES: PORTAL_THEMES,
    getTheme: () => activePortalTheme,
    getResolvedMode: () => resolveEffectiveMode(activePortalTheme),
    setTheme: (key, persist = true) => setPortalTheme(key, persist),
    apply: () => setPortalTheme(activePortalTheme, false),
    resolvePaletteToThemeKey
  };

  setPortalTheme(activePortalTheme, false);

  try {
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onMqChange = () => {
        if (activePortalTheme === 'system') {
          document.documentElement.setAttribute('data-cso-resolved-mode', resolveEffectiveMode('system'));
        }
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMqChange);
    }
  } catch (e) {}

  window.addEventListener('storage', e => {
    if (e.key === 'cso_portal_theme' && e.newValue && PORTAL_THEME_KEYS.includes(e.newValue)) {
      setPortalTheme(e.newValue, false);
    }
  });

  if (!getStoredPortalTheme() && typeof fetch === 'function') {
    fetch('/api/config/public', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(cfg => {
        if (!getStoredPortalTheme() && cfg && cfg.identity && cfg.identity.primary_palette_name) {
          setPortalTheme(resolvePaletteToThemeKey(cfg.identity.primary_palette_name), false);
        }
      })
      .catch(() => {});
  }
  const ZOOM_CLASSES = [
    'cso-zoom-85', 'cso-zoom-90', 'cso-zoom-95', 'cso-zoom-100',
    'cso-zoom-105', 'cso-zoom-110', 'cso-zoom-115', 'cso-zoom-120',
    'cso-zoom-125', 'cso-zoom-130'
  ];

  let S = { lang: 'en', theme: 'system', zoom: 1, hc: 0, ul: 0, rm: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem('cso') || '{}');
    if (saved && typeof saved === 'object') S = Object.assign(S, saved);
  } catch (e) {}

  function saveSettings() {
    try {
      localStorage.setItem('cso', JSON.stringify(S));
      localStorage.setItem('cso_lang_pref', S.lang || 'en');
    } catch (e) {}
  }

  function ensureGlobalEnhancements() {
    if (window.CSOGlobal) return;
    if (!document.getElementById('cso-global-enhancements-script')) {
      const s = document.createElement('script');
      s.id = 'cso-global-enhancements-script';
      s.src = '/assets/js/cso-global-enhancements.js';
      s.defer = true;
      document.head.appendChild(s);
    }
  }

  function applySettings() {
    const d = document.documentElement;
    d.setAttribute('data-theme', mapToDataThemeAttr(activePortalTheme));
    d.setAttribute('data-cso-theme', activePortalTheme);
    d.setAttribute('data-cso-resolved-mode', resolveEffectiveMode(activePortalTheme));
    d.lang = S.lang || 'en';
    d.dataset.lang = S.lang || 'en';
    if (document.body) {
      ZOOM_CLASSES.forEach(cls => document.body.classList.remove(cls));
      const pct = Math.round((S.zoom || 1) * 20) * 5;
      const clamped = Math.max(85, Math.min(130, pct));
      document.body.classList.add(`cso-zoom-${clamped}`);
      document.body.classList.toggle('hc', !!S.hc);
      document.body.classList.toggle('ul', !!S.ul);
      document.body.classList.toggle('rm', !!S.rm);
    }
    if (window.CSOGlobal && typeof window.CSOGlobal.syncLang === 'function') {
      window.CSOGlobal.syncLang(S.lang || 'en');
    }
  }

  function showPopup(target, items) {
    document.querySelectorAll('.pp').forEach(x => x.remove());
    const triggerBtn = target && target.closest ? (target.closest('button') || target) : target;
    const anchor = target.closest('.cso-popup-anchor') || target.parentElement || document.body;
    const m = el('div', 'pp');
    m.setAttribute('role', 'menu');
    const closePopup = () => {
      m.remove();
      if (triggerBtn && triggerBtn.setAttribute) triggerBtn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', onPopEsc);
    };
    const onPopEsc = ev => {
      if (ev && ev.key === 'Escape') {
        closePopup();
        if (triggerBtn && typeof triggerBtn.focus === 'function') triggerBtn.focus();
      }
    };
    items.forEach(([label, fn, active]) => {
      const b = el('button', '', (active ? '✓ ' : '') + label);
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        fn();
        closePopup();
      });
      m.appendChild(b);
    });
    anchor.appendChild(m);
    if (triggerBtn && triggerBtn.setAttribute) triggerBtn.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', onPopEsc);
    setTimeout(() => {
      window.addEventListener('click', closePopup, { once: true });
    }, 0);
  }

  function getSavedBookmarksList() {
    if (window.CSOBookmarks && typeof window.CSOBookmarks.getFlatBookmarks === 'function') {
      return window.CSOBookmarks.getFlatBookmarks();
    }
    if (window.CSOBookmarks && typeof window.CSOBookmarks.getAllBookmarks === 'function') {
      const all = window.CSOBookmarks.getAllBookmarks();
      return [...(all.jobs || []), ...(all.schemes || []), ...(all.study || [])];
    }
    return [];
  }

  function updateSavedCountBadge() {
    const badge = document.getElementById('cso-saved-count');
    if (!badge) return;
    const count = getSavedBookmarksList().length;
    badge.textContent = String(count);
  }

  let activeSavedFilter = 'all';

  function ensureSavedDrawer() {
    let backdrop = document.getElementById('cso-saved-drawer-backdrop');
    if (backdrop) return backdrop;

    backdrop = el('div', 'cso-saved-backdrop');
    backdrop.id = 'cso-saved-drawer-backdrop';
    backdrop.hidden = true;

    const drawer = el('aside', 'cso-saved-drawer');
    drawer.id = 'cso-saved-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'cso-saved-drawer-title');

    const head = el('div', 'cso-saved-drawer__head');
    const title = el('h2', 'cso-saved-drawer__title', '★ Saved Bookmarks');
    title.id = 'cso-saved-drawer-title';
    const closeBtn = el('button', 'cso-saved-drawer__close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close saved bookmarks');
    const closeSavedDrawer = () => {
      backdrop.hidden = true;
      document.body.classList.remove('cso-modal-open');
    };
    closeBtn.addEventListener('click', closeSavedDrawer);
    head.append(title, closeBtn);

    const tabs = el('div', 'cso-saved-drawer__tabs');
    tabs.id = 'cso-saved-drawer-tabs';
    const tabDefs = [
      ['all', 'All'],
      ['job', 'Jobs'],
      ['current-affair', 'Current Affairs'],
      ['mock-test', 'Mock Tests'],
      ['resource', 'Resources']
    ];
    tabDefs.forEach(([key, label]) => {
      const btn = el('button', key === activeSavedFilter ? 'cso-saved-tab is-active' : 'cso-saved-tab', label);
      btn.type = 'button';
      btn.dataset.filter = key;
      btn.addEventListener('click', () => {
        activeSavedFilter = key;
        renderSavedDrawerContents();
      });
      tabs.appendChild(btn);
    });

    const body = el('div', 'cso-saved-drawer__body');
    body.id = 'cso-saved-drawer-body';

    const foot = el('div', 'cso-saved-drawer__foot');
    foot.id = 'cso-saved-drawer-foot';

    drawer.append(head, tabs, body, foot);
    backdrop.appendChild(drawer);

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) {
        backdrop.hidden = true;
        document.body.classList.remove('cso-modal-open');
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !backdrop.hidden) {
        backdrop.hidden = true;
        document.body.classList.remove('cso-modal-open');
      }
    });

    document.body.appendChild(backdrop);
    return backdrop;
  }

  function renderSavedDrawerContents() {
    const backdrop = ensureSavedDrawer();
    const tabsEl = document.getElementById('cso-saved-drawer-tabs');
    const bodyEl = document.getElementById('cso-saved-drawer-body');
    const footEl = document.getElementById('cso-saved-drawer-foot');
    if (!bodyEl || !footEl) return;

    if (tabsEl) {
      tabsEl.querySelectorAll('.cso-saved-tab').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.filter === activeSavedFilter);
      });
    }

    const allItems = getSavedBookmarksList();
    const filtered = activeSavedFilter === 'all'
      ? allItems
      : allItems.filter(item => (item.item_type || 'resource') === activeSavedFilter);

    bodyEl.replaceChildren();
    if (filtered.length === 0) {
      const empty = el('div', 'cso-saved-empty');
      empty.append(
        el('p', '', activeSavedFilter === 'all'
          ? 'No saved bookmarks yet. Click "☆ Bookmark" on any job notification, current affair, mock test, or syllabus PDF to save it here.'
          : 'No saved items in this category yet.')
      );
      bodyEl.appendChild(empty);
    } else {
      filtered.forEach(item => {
        const card = el('div', 'cso-saved-item');
        const top = el('div', 'cso-saved-item__top');
        top.appendChild(el('span', 'cso-saved-item__badge', item.badge || item.item_type || 'Saved'));

        const rmBtn = el('button', 'cso-saved-item__remove', 'Remove');
        rmBtn.type = 'button';
        rmBtn.addEventListener('click', () => {
          if (window.CSOBookmarks && typeof window.CSOBookmarks.removeBookmark === 'function') {
            window.CSOBookmarks.removeBookmark(item.item_type || item.shelf || 'resource', item.item_id || item.id);
          }
          renderSavedDrawerContents();
          updateSavedCountBadge();
        });
        top.appendChild(rmBtn);

        const link = el('a', 'cso-saved-item__link', item.title || 'Saved Item');
        const rawUrl = String(item.url || '/');
        link.href = (rawUrl.startsWith('/') && !rawUrl.startsWith('//')) || /^https?:\/\//i.test(rawUrl) ? rawUrl : '/';

        card.append(top, link);
        bodyEl.appendChild(card);
      });
    }

    footEl.replaceChildren();
    let hasSession = false;
    try {
      hasSession = Boolean(localStorage.getItem('cso_candidate_session_v1'));
    } catch (_) {}
    if (hasSession) {
      footEl.appendChild(el('span', '', '☁️ Synced across devices via your CSO account'));
      const dashLink = el('a', '', 'Dashboard →');
      dashLink.href = '/student-dashboard/';
      footEl.appendChild(dashLink);
    } else {
      footEl.appendChild(el('span', '', '💾 Saved on this device'));
      const loginLink = el('a', '', 'Sign in to sync →');
      loginLink.href = '/login.html';
      footEl.appendChild(loginLink);
    }
  }

  function openSavedDrawer() {
    if (window.CSOSavedAlerts && typeof window.CSOSavedAlerts.openDrawer === 'function') {
      window.CSOSavedAlerts.openDrawer();
      return;
    }
    const backdrop = ensureSavedDrawer();
    renderSavedDrawerContents();
    backdrop.hidden = false;
    document.body.classList.add('cso-modal-open');
  }

  function renderControls() {
    const ctl = document.getElementById('ctl');
    if (!ctl) return;
    ctl.replaceChildren();

    const savedBtn = el('button', 'pill cso-ctl-saved');
    savedBtn.id = 'cso-ctl-saved';
    savedBtn.type = 'button';
    savedBtn.setAttribute('data-cso-saved-trigger', '1');
    savedBtn.setAttribute('aria-label', 'Open My Saved Alerts drawer');
    const starSpan = el('span', '', '🔖');
    starSpan.setAttribute('aria-hidden', 'true');
    const savedTxt = el('span', '', 'Saved');
    const initSavedLen = (window.CSOSavedAlerts && typeof window.CSOSavedAlerts.getAll === 'function')
      ? window.CSOSavedAlerts.getAll().length
      : getSavedBookmarksList().length;
    const countBadge = el('span', 'cso-saved-badge', String(initSavedLen));
    countBadge.id = 'cso-saved-count';
    countBadge.setAttribute('data-cso-saved-count', '1');
    const urgentDot = el('span', 'cso-sa-urgent-dot');
    urgentDot.setAttribute('data-cso-saved-urgent', '1');
    urgentDot.setAttribute('aria-hidden', 'true');
    urgentDot.hidden = !(window.CSOSavedAlerts && typeof window.CSOSavedAlerts.getUrgentCount === 'function' && window.CSOSavedAlerts.getUrgentCount() > 0);
    savedBtn.append(starSpan, ' ', savedTxt, ' ', countBadge, urgentDot);
    savedBtn.addEventListener('click', openSavedDrawer);

    const langToggle = el('div', 'pill cso-lang-toggle');
    langToggle.id = 'cso-lang-toggle';
    langToggle.setAttribute('role', 'group');
    langToggle.setAttribute('aria-label', 'Language switcher');
    [['en', 'EN', 'Switch to English'], ['or', 'ଓଡ଼ିଆ', 'Switch to Odia']].forEach(([code, lbl, aria]) => {
      const b = el('button', 'cso-lang-btn' + ((S.lang || 'en') === code ? ' is-active' : ''), lbl);
      b.type = 'button';
      b.setAttribute('data-cso-lang', code);
      b.setAttribute('aria-pressed', String((S.lang || 'en') === code));
      b.setAttribute('aria-label', aria);
      b.title = aria;
      b.addEventListener('click', () => {
        S.lang = code;
        saveSettings();
        applySettings();
        renderControls();
        renderNav();
        try { window.dispatchEvent(new CustomEvent('cso:lang-change', { detail: { lang: code } })); } catch (_) {}
      });
      langToggle.appendChild(b);
    });

    const themeWrap = el('span', 'cso-popup-anchor');
    const curPortalTheme = PORTAL_THEMES.find(t => t.key === activePortalTheme) || PORTAL_THEMES[0];
    const bt = el('button', 'pill cso-ctl-theme cso-hdr-icon-btn cso-mob-icon-btn');
    bt.id = 'cso-ctl-theme';
    bt.type = 'button';
    bt.setAttribute('aria-label', `Toggle Theme (active: ${curPortalTheme.fullLabel})`);
    bt.setAttribute('aria-haspopup', 'menu');
    bt.setAttribute('aria-expanded', 'false');
    bt.setAttribute('data-active-theme', curPortalTheme.key);
    bt.title = `Theme: ${curPortalTheme.fullLabel}`;
    bt.appendChild(headerSvgIcon(resolveEffectiveMode(curPortalTheme.key) === 'dark' ? 'sun' : 'moon'));
    bt.addEventListener('click', e => {
      e.stopPropagation();
      showPopup(bt, PORTAL_THEMES.map(t => [
        t.fullLabel,
        () => {
          setPortalTheme(t.key, true);
          renderControls();
        },
        activePortalTheme === t.key
      ]));
    });
    themeWrap.appendChild(bt);

    const setZoom = d => {
      S.zoom = d ? Math.max(0.85, Math.min(1.3, +(S.zoom + d).toFixed(2))) : 1;
      saveSettings();
      applySettings();
    };

    const a11yWrap = el('span', 'cso-popup-anchor');
    const a11yBtn = el('button', 'pill cso-ctl-a11y cso-hdr-icon-btn cso-mob-icon-btn');
    a11yBtn.id = 'cso-ctl-a11y';
    a11yBtn.type = 'button';
    a11yBtn.setAttribute('aria-label', 'Accessibility and text size options');
    a11yBtn.setAttribute('aria-haspopup', 'menu');
    a11yBtn.setAttribute('aria-expanded', 'false');
    a11yBtn.title = 'Accessibility & text size';
    const a11yIco = el('span', 'cso-ctl-a11y-ico');
    a11yIco.setAttribute('aria-hidden', 'true');
    a11yIco.appendChild(headerSvgIcon('a11y'));
    a11yBtn.appendChild(a11yIco);
    a11yBtn.addEventListener('click', e => {
      e.stopPropagation();
      const hasG = Boolean(window.CSOGlobal);
      showPopup(a11yBtn, [
        ['High contrast', () => { S.hc = +!S.hc; saveSettings(); applySettings(); if (hasG) window.CSOGlobal.toggleA11y('contrast'); }, !!S.hc || document.documentElement.classList.contains('cso-a11y-contrast')],
        ['Dyslexia-friendly font', () => { if (hasG) window.CSOGlobal.toggleA11y('dyslexia'); else document.documentElement.classList.toggle('cso-a11y-dyslexia'); }, document.documentElement.classList.contains('cso-a11y-dyslexia')],
        ['Lite mode (low data)', () => { if (hasG) window.CSOGlobal.toggleA11y('lite'); else document.documentElement.classList.toggle('cso-a11y-lite'); }, document.documentElement.classList.contains('cso-a11y-lite')],
        ['Underline links', () => { S.ul = +!S.ul; saveSettings(); applySettings(); }, !!S.ul],
        ['Reduce motion', () => { S.rm = +!S.rm; saveSettings(); applySettings(); }, !!S.rm],
        ['Reset accessibility', () => { S.hc = S.ul = S.rm = 0; S.zoom = 1; saveSettings(); applySettings(); if (hasG) window.CSOGlobal.resetA11y(); }]
      ]);
    });
    a11yWrap.appendChild(a11yBtn);

    const searchBtn = el('button', 'pill cso-ctl-search cso-ks-trigger cso-hdr-icon-btn cso-mob-icon-btn');
    searchBtn.type = 'button';
    searchBtn.id = 'cso-ctl-global-search';
    searchBtn.setAttribute('data-cso-search-trigger', '1');
    searchBtn.setAttribute('aria-label', 'Open instant search (Ctrl+K)');
    searchBtn.title = 'Search (Ctrl+K)';
    const searchIco = el('span', 'cso-ctl-search-icon');
    searchIco.setAttribute('aria-hidden', 'true');
    searchIco.appendChild(headerSvgIcon('search'));
    searchBtn.appendChild(searchIco);
    searchBtn.addEventListener('click', () => {
      if (window.CSOInstantSearch && typeof window.CSOInstantSearch.openOverlay === 'function') {
        window.CSOInstantSearch.openOverlay(searchBtn);
      } else if (window.CSOGlobal && typeof window.CSOGlobal.openSearch === 'function') {
        window.CSOGlobal.openSearch('');
      }
    });

    const tsGroup = el('span', 'cso-ctl-textsize');
    tsGroup.setAttribute('role', 'group');
    tsGroup.setAttribute('aria-label', 'Text size');
    const tsPressed = (d) => d === 0 ? (S.zoom || 1) === 1 : d < 0 ? (S.zoom || 1) < 1 : (S.zoom || 1) > 1;
    [['text-smaller', 'Decrease text size', -0.05, 'cso-ts-dec'], ['text-reset', 'Reset text size', 0, 'cso-ts-reset'], ['text-larger', 'Increase text size', 0.05, 'cso-ts-inc']].forEach(([ik, lbl, d, cls]) => {
      const b = el('button', 'pill cso-hdr-icon-btn cso-mob-icon-btn cso-ctl-ts-btn ' + cls);
      b.type = 'button';
      b.setAttribute('aria-label', lbl);
      b.title = lbl;
      b.setAttribute('aria-pressed', String(tsPressed(d)));
      b.appendChild(headerSvgIcon(ik));
      b.addEventListener('click', e => {
        e.stopPropagation();
        setZoom(d);
        tsGroup.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', String(tsPressed([-1, 0, 1][i]))));
      });
      tsGroup.appendChild(b);
    });

    ctl.append(searchBtn, langToggle, tsGroup, themeWrap, a11yWrap);
    syncMobileControlsVisibility();
  }

  function syncMobileControlsVisibility() {
    const isMobileSearchHidden = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 640px)').matches
      : window.innerWidth <= 640;
    const searchBtn = document.getElementById('cso-ctl-global-search');
    if (searchBtn) {
      searchBtn.classList.toggle('cso-hidden', isMobileSearchHidden);
      searchBtn.setAttribute('aria-hidden', String(isMobileSearchHidden));
    }
  }

  function getActiveUser() {
    let candidate = null;
    try {
      const raw = localStorage.getItem('cso_candidate_session_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        // v455: require an authenticated session object (id/email/role) so public visitors never see staff/hub pills
        if (parsed && typeof parsed === 'object' && (parsed.email || parsed.id || parsed.user_id)) {
          candidate = parsed;
        }
      }
    } catch (e) {}
    const fromClient = (window.CSOAuthClient && typeof window.CSOAuthClient.getUser === 'function')
      ? window.CSOAuthClient.getUser()
      : null;
    const active = candidate || (fromClient && (fromClient.email || fromClient.id || fromClient.user_id) ? fromClient : null);
    if (active && (active.role === 'admin' || active.role === 'superadmin')) {
      try {
        if (localStorage.getItem('cso_admin_active') !== '1') {
          return Object.assign({}, active, { role: 'candidate' });
        }
      } catch (e) {}
    }
    return active;
  }

  function formatAccountLabel(user) {
    const raw = String((user && (user.name || user.fullName)) || '').trim();
    if (!raw || /^common\s*sense/i.test(raw) || /^(account|user|admin|candidate)$/i.test(raw)) {
      return 'Account';
    }
    const first = raw.split(/\s+/)[0];
    return first && first.length <= 18 ? first : 'Account';
  }

  function renderAuth() {
    const authEl = document.getElementById('auth');
    if (!authEl) return;
    authEl.replaceChildren();

    const acctEl = authEl.closest('.acct');
    if (acctEl) {
      acctEl.querySelectorAll('.cso-desktop-auth-icon, .cso-acct-icon').forEach(ic => ic.classList.add('cso-hidden'));
    }

    const activeUser = getActiveUser();
    const isAuthenticated = Boolean(activeUser);
    if (document.body) document.body.classList.toggle('cso-logged-in', isAuthenticated);
    document.documentElement.classList.toggle('is-authenticated', isAuthenticated);
    const staticHubBtn = document.getElementById('cso-header-hub-link');
    if (staticHubBtn) staticHubBtn.hidden = !isAuthenticated;
    syncMobileNavAuth(activeUser);

    if (activeUser) {
      const isAdmin = activeUser.role === 'admin' || activeUser.role === 'superadmin';
      const dashHref = isAdmin ? '/admin/' : '/student-dashboard/';
      const deskRow = el('div', 'cso-desktop-auth-buttons cso-auth-row');
      const dashLink = el('a', isAdmin ? 'btn-dashboard cso-btn-admin-studio' : 'btn-dashboard cso-btn-candidate-hub');
      dashLink.href = dashHref;
      dashLink.appendChild(el('span', '', isAdmin ? 'Admin Studio' : 'Candidate Hub'));
      dashLink.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.location.assign(dashHref);
      }, true);

      const doLogout = async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST', credentials: 'include', cache: 'no-store' });
        } catch (e) {}
        try {
          localStorage.removeItem('cso_candidate_session_v1');
          localStorage.removeItem('cso_candidate_profile');
          localStorage.removeItem('cso_auth_token');
          localStorage.removeItem('cso_admin_active');
        } catch (e) {}
        if (typeof caches !== 'undefined') {
          try {
            const purge = (async () => {
              const keys = await caches.keys();
              await Promise.all(keys.map(async k => {
                const c = await caches.open(k);
                await Promise.all(['/student-dashboard/', '/student-dashboard/index.html', '/candidate-hub/', '/login.html', '/api/auth/me'].map(p => c.delete(p, { ignoreSearch: true }).catch(() => false)));
              }));
            })();
            await Promise.race([purge, new Promise(r => setTimeout(r, 80))]);
          } catch (e) {}
        }
        if (/^\/(?:student-dashboard|candidate-hub|saved)(?:\/|$)/i.test(window.location.pathname || '')) {
          window.location.replace('/login.html');
        } else {
          window.location.reload();
        }
      };

      const logoutBtn = el('button', 'btn-header-logout cso-logout-button', 'Logout');
      logoutBtn.type = 'button';
      logoutBtn.id = 'cso-header-logout-btn';
      logoutBtn.addEventListener('click', doLogout);

      if (isAdmin) {
        const hubLink = el('a', 'btn-dashboard cso-btn-candidate-hub', 'Candidate Hub');
        hubLink.href = '/student-dashboard/';
        deskRow.append(dashLink, hubLink, logoutBtn);
      } else {
        deskRow.append(dashLink, logoutBtn);
      }

      const mobWrap = el('div', 'cso-mobile-auth-wrapper');
      const trigger = el('button', 'cso-auth-trigger cso-mob-icon-btn');
      trigger.type = 'button';
      trigger.id = 'cso-auth-trigger';
      trigger.setAttribute('aria-haspopup', 'true');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', 'cso-auth-menu');
      trigger.setAttribute('aria-label', 'Candidate Hub & Account');
      trigger.title = 'Candidate Hub & Account';
      trigger.appendChild(headerSvgIcon('user-check'));
      trigger.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        toggleAccountPopover(trigger, activeUser, doLogout);
      });

      const menu = el('div', 'cso-auth-dropdown-menu');
      menu.id = 'cso-auth-menu';
      menu.hidden = true;

      const mDash = el('a', isAdmin ? 'cso-auth-item cso-auth-item--dash cso-auth-item--admin' : 'cso-auth-item cso-auth-item--dash cso-auth-item--hub', isAdmin ? '🛡️ Admin Studio' : '👤 My Dashboard');
      mDash.href = dashHref;
      const mProfile = el('a', 'cso-auth-item cso-auth-item--saved', '★ Profile / Saved');
      mProfile.href = '/student-dashboard/#saved';
      const mLogout = el('a', 'cso-auth-item cso-auth-item--logout', 'Logout');
      mLogout.href = '#';
      mLogout.id = 'cso-header-mob-logout';
      mLogout.addEventListener('click', e => {
        e.preventDefault();
        doLogout();
      });
      if (isAdmin) {
        const mHub = el('a', 'cso-auth-item cso-auth-item--hub', '👤 Candidate Hub');
        mHub.href = '/student-dashboard/';
        menu.append(mDash, mHub, mProfile, mLogout);
      } else {
        menu.append(mDash, mProfile, mLogout);
      }
      mobWrap.append(trigger, menu);

      authEl.append(deskRow, mobWrap);
      return;
    }

    function createAuthPair(loginCls, signupCls) {
      const loginA = el('a', loginCls, 'Login');
      loginA.setAttribute('href', '/login.html');
      const signupA = el('a', signupCls, 'Sign Up');
      signupA.setAttribute('href', '/signup.html');
      return [loginA, signupA];
    }

    const desk = el('div', 'cso-desktop-auth-buttons cso-auth-logged-out');
    desk.append(...createAuthPair('cso-auth-item-link cso-login-link login-btn', 'cso-signup-pill signup-btn'));

    const mobWrap = el('div', 'cso-mobile-auth-wrapper');
    const trigger = el('button', 'cso-auth-trigger cso-mob-icon-btn');
    trigger.type = 'button';
    trigger.id = 'cso-auth-trigger';
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'cso-auth-menu');
    trigger.setAttribute('aria-label', 'Login or Sign Up');
    trigger.title = 'Login or Sign Up';
    trigger.appendChild(headerSvgIcon('user'));
    trigger.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      toggleAccountPopover(trigger, null, null);
    });

    const menu = el('div', 'cso-auth-dropdown-menu');
    menu.id = 'cso-auth-menu';
    menu.hidden = true;
    menu.append(...createAuthPair('cso-auth-item cso-auth-item--login', 'cso-auth-item cso-auth-item--signup'));
    mobWrap.append(trigger, menu);

    authEl.append(desk, mobWrap);
  }

  function closeAccountPopover() {
    const pop = document.getElementById('cso-account-popover');
    if (pop) pop.remove();
    const tr = document.getElementById('cso-auth-trigger');
    if (tr) tr.setAttribute('aria-expanded', 'false');
  }

  function toggleAccountPopover(triggerEl, userObj, onLogout) {
    const existing = document.getElementById('cso-account-popover');
    if (existing) {
      closeAccountPopover();
      return;
    }
    const pop = el('div', 'cso-account-popover');
    pop.id = 'cso-account-popover';
    pop.setAttribute('role', 'menu');
    const addLink = (label, href, cls) => {
      const a = el('a', 'cso-account-popover__item' + (cls ? ' ' + cls : ''), label);
      a.href = href;
      a.setAttribute('role', 'menuitem');
      pop.appendChild(a);
    };
    if (userObj) {
      const isAdm = userObj.role === 'admin' || userObj.role === 'superadmin';
      addLink('Candidate Hub', '/candidate-hub/', '');
      addLink('Account Settings', '/candidate-hub/#account-settings', '');
      if (isAdm) addLink('Admin Studio', '/admin/', 'cso-account-popover__item--admin');
      const lo = el('button', 'cso-account-popover__item cso-account-popover__item--logout', 'Logout');
      lo.type = 'button';
      lo.setAttribute('role', 'menuitem');
      lo.addEventListener('click', () => {
        closeAccountPopover();
        if (typeof onLogout === 'function') onLogout();
      });
      pop.appendChild(lo);
    } else {
      addLink('Login', '/login.html', '');
      addLink('Sign Up / Create Account', '/signup.html', '');
    }
    document.body.appendChild(pop);
    if (triggerEl) triggerEl.setAttribute('aria-expanded', 'true');
  }

  document.addEventListener('click', e => {
    const pop = document.getElementById('cso-account-popover');
    if (pop && !pop.contains(e.target) && !e.target.closest('#cso-auth-trigger')) {
      closeAccountPopover();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAccountPopover();
  });

  function closeAuthDropdown() {
    closeAccountPopover();
    const trigger = document.getElementById('cso-auth-trigger');
    const menu = document.getElementById('cso-auth-menu');
    if (trigger && menu) {
      trigger.setAttribute('aria-expanded', 'false');
      menu.hidden = true;
      menu.classList.remove('cso-open');
    }
  }

  function toggleAuthDropdown(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const trigger = document.getElementById('cso-auth-trigger');
    const menu = document.getElementById('cso-auth-menu');
    if (!trigger || !menu) return;
    const isOpen = trigger.getAttribute('aria-expanded') === 'true';
    const nextOpen = !isOpen;
    trigger.setAttribute('aria-expanded', String(nextOpen));
    menu.hidden = !nextOpen;
    menu.classList.toggle('cso-open', nextOpen);
  }

  const pathname = window.location.pathname;
  function resolveActivePillar(pathStr) {
    const p = String(pathStr || '/').toLowerCase();
    if (p === '/' || p === '/index.html' || p === '') return '';
    if (p.startsWith('/careers') || p.startsWith('/career-paths') || p.startsWith('/career-guidance') || p.startsWith('/odisha-special')) return 'careers';
    if (p.startsWith('/jobs-careers') || p.startsWith('/jobs') || p.startsWith('/exams') || p.startsWith('/results') || p.startsWith('/admissions') || p.startsWith('/job-opportunity-finder')) return 'jobs';
    if (p.startsWith('/schemes-benefits') || p.startsWith('/schemes') || p.startsWith('/scholarships') || p.startsWith('/scholarship-guidance') || p.startsWith('/scheme-opportunity-finder')) return 'schemes-benefits';
    if (p.startsWith('/study-library') || p.startsWith('/study') || p.startsWith('/resources') || p.startsWith('/current-affairs') || p.startsWith('/mock-tests') || p.startsWith('/guides') || p.startsWith('/updates') || p.startsWith('/tools') || p.startsWith('/education-explorer') || p.startsWith('/study-path-finder')) return 'study-library';
    if (p.startsWith('/community') || p.startsWith('/support')) return 'community';
    if (p.startsWith('/about') || p.startsWith('/trust-layer') || p.startsWith('/privacy-policy') || p.startsWith('/terms-of-use') || p.startsWith('/disclaimer') || p.startsWith('/copyright-policy')) return 'about';
    return '';
  }
  const activeSection = resolveActivePillar(pathname);
  let lastLiveNavPayload = null;

  function navLabel(item) {
    return S.lang === 'or' ? (item.labelOr || item.label_or || item.labelEn || item.label_en || '') : (item.labelEn || item.label_en || '');
  }

  function resolveSafeHref(url) {
    const raw = String(url || '/').trim();
    if (/^(javascript|data|vbscript)\s*:/i.test(raw)) return '/';
    return raw || '/';
  }

  function buildPillarDropdown(pillarKey, subItems) {
    const dd = el('div', 'dd');
    dd.id = 'cso-nav-dd-' + pillarKey;
    (subItems || []).forEach(sub => {
      const subA = el('a');
      subA.href = resolveSafeHref(sub.url);
      if (sub.open_new_tab) { subA.target = '_blank'; subA.rel = 'noopener noreferrer'; }
      const bullet = el('span', 'dd-bullet', '›');
      bullet.setAttribute('aria-hidden', 'true');
      subA.append(bullet, el('span', '', navLabel(sub)));
      dd.appendChild(subA);
    });
    return dd;
  }

  function closeDropdowns(except) {
    document.querySelectorAll('#navw .ni').forEach(n => {
      if (n === except) return;
      n.classList.remove('cso-open', 'is-open');
      const cascade = n.querySelector('.cso-jobs-cascade, .cso-careers-cascade, .cso-schemes-cascade, .cso-study-cascade, .cso-community-cascade');
      if (cascade) cascade.classList.remove('is-stage2-open');
      n.querySelectorAll('.cso-js1-item.is-active, .cso-js1-item.is-mob-open').forEach(it => {
        it.classList.remove('is-active', 'is-mob-open');
      });
      const b = n.querySelector('.cso-nav-arrow');
      if (b) b.setAttribute('aria-expanded', 'false');
      const trigA = n.querySelector('.cso-nav-parent > a[aria-haspopup="true"]');
      if (trigA) trigA.setAttribute('aria-expanded', 'false');
    });
    const navw = document.getElementById('navw');
    if (navw && document.activeElement && navw.contains(document.activeElement)) {
      if (!except || !except.contains(document.activeElement)) {
        try { document.activeElement.blur(); } catch (e) {}
      }
    }
  }

  function normalizeHeaderItems(rawItems) {
    const hasCareers = (rawItems || []).some(it => String(it && it.url || '').replace(/^\/+|\/+$/g, '').toLowerCase() === 'careers');
    const out = [];
    (rawItems || []).forEach(it => {
      const seg = String(it && it.url || '').replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase();
      const lbl = String(it && (it.labelEn || it.label_en) || '').trim().toLowerCase();
      if ((seg === 'jobs-careers' || lbl === 'jobs & careers') && !hasCareers) {
        out.push({ key: 'jobs', labelEn: 'Jobs', labelOr: 'ଚାକିରି', icon: '💼', url: '/jobs/', sort_order: Number(it.sort_order || 1) });
        out.push({ key: 'careers', labelEn: 'Careers', labelOr: 'କ୍ୟାରିୟର୍', icon: '🧭', url: '/careers/', sort_order: Number(it.sort_order || 1) + 0.5 });
      } else {
        out.push(it);
      }
    });
    return out;
  }

  function renderPillarNodes(navItems, items) {
    navItems.replaceChildren();

    const isHome = !activeSection && (pathname === '/' || pathname.endsWith('/index.html') || pathname === '');
    const homeA = el('a', 'cso-nav-home' + (isHome ? ' on' : ''));
    homeA.href = '/';
    if (isHome) homeA.setAttribute('aria-current', 'page');
    const homeIcon = el('span', '', '🏠');
    homeIcon.setAttribute('aria-hidden', 'true');
    homeA.append(homeIcon, ' ' + (S.lang === 'or' ? 'ମୂଳପୃଷ୍ଠା' : 'Home'));
    navItems.appendChild(homeA);

    normalizeHeaderItems(items).forEach(it => {
      const rawKey = it.key || String(it.url || '').replace(/^\/+|\/+$/g, '').split('/')[0].toLowerCase() || 'link';
      const pillarKey = rawKey === 'jobs-careers' ? 'jobs' : (rawKey === 'schemes' ? 'schemes-benefits' : rawKey);
      if (pillarKey === 'home' || it.url === '/') return;
      const isCurrent = pillarKey === activeSection;
      const isJobs = pillarKey === 'jobs';
      const isCareers = pillarKey === 'careers';
      const isSchemes = pillarKey === 'schemes-benefits' || pillarKey === 'schemes';
      const isStudy = pillarKey === 'study-library' || pillarKey === 'study';
      const isCommunity = pillarKey === 'community';
      const ni = el('div', 'ni' + (isCurrent ? ' cso-active' : '') + (isJobs ? ' cso-ni-jobs cso-nav-jobs-wrap' : '') + (isCareers ? ' cso-ni-careers cso-nav-careers-wrap' : '') + (isSchemes ? ' cso-ni-schemes cso-nav-schemes-wrap' : '') + (isStudy ? ' cso-ni-study cso-nav-study-wrap' : '') + (isCommunity ? ' cso-ni-community cso-nav-community-wrap' : ''));
      ni.dataset.pillar = pillarKey;
      const parent = el('div', 'cso-nav-parent');
      const a = el('a', isCurrent ? 'on' : '');
      a.href = resolveSafeHref(it.url || ('/' + pillarKey + '/'));
      if (it.open_new_tab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      if (isCurrent) a.setAttribute('aria-current', 'page');
      if (isJobs) {
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', 'cso-jobs-stage1');
      } else if (isCareers) {
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', 'cso-careers-stage1');
      } else if (isSchemes) {
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', 'cso-schemes-stage1');
      } else if (isStudy) {
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', 'cso-study-stage1');
      } else if (isCommunity) {
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', 'cso-community-stage1');
      }
      const iconText = it.icon || it.icon_key || '';
      if (iconText) {
        const ic = el('span', '', iconText);
        ic.setAttribute('aria-hidden', 'true');
        a.append(ic, ' ');
      }
      a.append(document.createTextNode(navLabel(it) || pillarKey));
      if (it.badge_text_en) a.append(' ', el('span', 'cso-nav-badge', it.badge_text_en));

      parent.appendChild(a);
      if (isJobs) {
        try {
          const chevBtn = el('button', 'cso-nav-arrow cso-jobs-flyout-toggle');
          chevBtn.type = 'button';
          chevBtn.setAttribute('aria-label', 'Toggle Jobs sectors menu');
          chevBtn.setAttribute('aria-haspopup', 'true');
          chevBtn.setAttribute('aria-expanded', 'false');
          chevBtn.setAttribute('aria-controls', 'cso-jobs-stage1');
          const chevIcon = el('span', 'cso-jobs-chev', '▾');
          chevIcon.setAttribute('aria-hidden', 'true');
          chevBtn.appendChild(chevIcon);
          parent.appendChild(chevBtn);
          ni.appendChild(parent);
          const cascade = buildJobsCascadingMenu();
          ni.appendChild(cascade);
          wireJobsCascadingInteractions(ni, a, chevBtn, cascade);
        } catch (err) {
          console.error('[CSO SharedHeader] Jobs menu failed:', err);
          if (!parent.parentNode) ni.appendChild(parent);
        }
      } else if (isCareers) {
        try {
          const chevBtn = el('button', 'cso-nav-arrow cso-careers-flyout-toggle');
          chevBtn.type = 'button';
          chevBtn.setAttribute('aria-label', 'Toggle Careers tracks menu');
          chevBtn.setAttribute('aria-haspopup', 'true');
          chevBtn.setAttribute('aria-expanded', 'false');
          chevBtn.setAttribute('aria-controls', 'cso-careers-stage1');
          const chevIcon = el('span', 'cso-jobs-chev', '▾');
          chevIcon.setAttribute('aria-hidden', 'true');
          chevBtn.appendChild(chevIcon);
          parent.appendChild(chevBtn);
          ni.appendChild(parent);
          const cascade = buildCareersCascadingMenu();
          ni.appendChild(cascade);
          wireCareersCascadingInteractions(ni, a, chevBtn, cascade);
        } catch (err) {
          console.error('[CSO SharedHeader] Careers menu failed:', err);
          if (!parent.parentNode) ni.appendChild(parent);
        }
      } else if (isSchemes) {
        try {
          const chevBtn = el('button', 'cso-nav-arrow cso-schemes-flyout-toggle');
          chevBtn.type = 'button';
          chevBtn.setAttribute('aria-label', 'Toggle Schemes categories menu');
          chevBtn.setAttribute('aria-haspopup', 'true');
          chevBtn.setAttribute('aria-expanded', 'false');
          chevBtn.setAttribute('aria-controls', 'cso-schemes-stage1');
          const chevIcon = el('span', 'cso-jobs-chev', '▾');
          chevIcon.setAttribute('aria-hidden', 'true');
          chevBtn.appendChild(chevIcon);
          parent.appendChild(chevBtn);
          ni.appendChild(parent);
          const cascade = buildSchemesCascadingMenu();
          ni.appendChild(cascade);
          wireSchemesCascadingInteractions(ni, a, chevBtn, cascade);
        } catch (err) {
          console.error('[CSO SharedHeader] Schemes menu failed:', err);
          if (!parent.parentNode) ni.appendChild(parent);
        }
      } else if (isStudy) {
        try {
          const chevBtn = el('button', 'cso-nav-arrow cso-study-flyout-toggle');
          chevBtn.type = 'button';
          chevBtn.setAttribute('aria-label', 'Toggle Study Library tracks menu');
          chevBtn.setAttribute('aria-haspopup', 'true');
          chevBtn.setAttribute('aria-expanded', 'false');
          chevBtn.setAttribute('aria-controls', 'cso-study-stage1');
          const chevIcon = el('span', 'cso-jobs-chev', '▾');
          chevIcon.setAttribute('aria-hidden', 'true');
          chevBtn.appendChild(chevIcon);
          parent.appendChild(chevBtn);
          ni.appendChild(parent);
          const cascade = buildStudyDropdownMenu();
          ni.appendChild(cascade);
          wireStudyDropdownInteractions(ni, a, chevBtn, cascade);
        } catch (err) {
          console.error('[CSO SharedHeader] Study Library menu failed:', err);
          if (!parent.parentNode) ni.appendChild(parent);
        }
      } else if (isCommunity) {
        try {
          const chevBtn = el('button', 'cso-nav-arrow cso-community-flyout-toggle');
          chevBtn.type = 'button';
          chevBtn.setAttribute('aria-label', 'Toggle Community channels menu');
          chevBtn.setAttribute('aria-haspopup', 'true');
          chevBtn.setAttribute('aria-expanded', 'false');
          chevBtn.setAttribute('aria-controls', 'cso-community-stage1');
          const chevIcon = el('span', 'cso-jobs-chev', '▾');
          chevIcon.setAttribute('aria-hidden', 'true');
          chevBtn.appendChild(chevIcon);
          parent.appendChild(chevBtn);
          ni.appendChild(parent);
          const cascade = buildCommunityDropdownMenu();
          ni.appendChild(cascade);
          wireCommunityDropdownInteractions(ni, a, chevBtn, cascade);
        } catch (err) {
          console.error('[CSO SharedHeader] Community menu failed:', err);
          if (!parent.parentNode) ni.appendChild(parent);
        }
      } else {
        ni.appendChild(parent);
      }
      navItems.appendChild(ni);
    });
  }

  // v450: Single-source-of-truth canonical aligned dropdowns (exact parity with assets/app.js & SSR shells)
  const CSO_CANONICAL_NAV_DROPDOWNS = {
    jobs: [
      { slug: 'all-jobs', icon: '💼', title_en: 'All Jobs', title_or: 'ସମସ୍ତ ଚାକିରି', href: '/jobs/' },
      { slug: 'teaching', icon: '🎓', title_en: 'Teaching Jobs', title_or: 'ଶିକ୍ଷକ ଚାକିରି', href: '/jobs/teaching/' },
      { slug: 'odisha-govt', icon: '🏛️', title_en: 'Odisha Govt Jobs', title_or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି', href: '/jobs/odisha-govt/' },
      { slug: 'central-govt', icon: '🇮🇳', title_en: 'Central Govt Jobs', title_or: 'କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି', href: '/jobs/central-govt/' },
      { slug: 'district-walkin', icon: '📍', title_en: 'District Walk-ins', title_or: 'ଜିଲ୍ଲା ୱାକ୍-ଇନ୍', href: '/jobs/district-walkin/' },
      { slug: 'private', icon: '🏢', title_en: 'Private Jobs', title_or: 'ଘରୋଇ ଚାକିରି', href: '/jobs/private/' },
      { slug: 'apprenticeships', icon: '🛠️', title_en: 'Apprenticeships', title_or: 'ଅପ୍ରେଣ୍ଟିସ୍', href: '/jobs/apprenticeships/' }
    ],
    utilities: [
      { slug: 'all-utilities', icon: '🛠️', title_en: 'All Citizen & Exam Utilities', title_or: 'ସମସ୍ତ ନାଗରିକ ଓ ପରୀକ୍ଷା ଉପକରଣ', href: '/utilities/' },
      { slug: 'odisha-atlas', icon: '🗺️', title_en: '30-District & 314-Block Atlas', title_or: 'ଓଡ଼ିଶା ୩୦ ଜିଲ୍ଲା ଓ ୩୧୪ ବ୍ଲକ୍ ଆଟଲାସ୍', href: '/utilities/odisha-atlas' },
      { slug: 'pincode-finder', icon: '📮', title_en: 'Odisha PIN Code Finder', title_or: 'ଓଡ଼ିଶା ପିନ୍ କୋଡ୍ ଖୋଜାଳି', href: '/utilities/pincode-finder' },
      { slug: 'odisha-land-converter', icon: '📐', title_en: 'Odisha Land Unit Converter', title_or: 'ଓଡ଼ିଶା ଜମି ମାପ ଗଣକ', href: '/utilities/odisha-land-converter' },
      { slug: 'photo-resizer', icon: '🖼️', title_en: 'Exam Photo & Signature Resizer', title_or: 'ଫଟୋ ଓ ଦସ୍ତଖତ ରିସାଇଜର୍', href: '/utilities/photo-resizer' },
      { slug: 'passport-photo-sheet', icon: '🪪', title_en: 'Passport Photo Print Sheet', title_or: 'ପାସପୋର୍ଟ ଫଟୋ ପ୍ରିଣ୍ଟ ସିଟ୍', href: '/utilities/passport-photo-sheet' },
      { slug: 'pdf-compressor', icon: '📄', title_en: 'PDF Compressor, Split & Merge', title_or: 'PDF କମ୍ପ୍ରେସର୍ ଓ ମର୍ଜର୍', href: '/utilities/pdf-compressor' },
      { slug: 'images-to-pdf', icon: '📑', title_en: 'Images to A4 PDF Maker', title_or: 'ଫଟୋରୁ A4 PDF ନିର୍ମାତା', href: '/utilities/images-to-pdf' },
      { slug: 'media-converter', icon: '🔄', title_en: 'Image Format & DPI Converter', title_or: 'ଇମେଜ୍ ଫର୍ମାଟ୍ ଓ DPI କନଭର୍ଟର୍', href: '/utilities/media-converter' },
      { slug: 'document-scanner', icon: '📷', title_en: 'Document & Certificate Scanner', title_or: 'ପ୍ରମାଣପତ୍ର ସ୍କାନର୍', href: '/utilities/document-scanner' },
      { slug: 'resume-maker', icon: '📝', title_en: 'Odisha Resume & Biodata Maker', title_or: 'ରେଜ୍ୟୁମେ ଓ ବାୟୋଡାଟା ନିର୍ମାତା', href: '/utilities/resume-maker' },
      { slug: 'age-calculator', icon: '🎂', title_en: 'Age-on-Cutoff Calculator', title_or: 'କଟ୍-ଅଫ୍ ବୟସ ଗଣକ', href: '/utilities/age-calculator' },
      { slug: 'negative-marking-calculator', icon: '🎯', title_en: 'Negative Marking Simulator', title_or: 'ନେଗେଟିଭ୍ ମାର୍କିଂ ଗଣକ', href: '/utilities/negative-marking-calculator' },
      { slug: 'cgpa-percentage-converter', icon: '🎓', title_en: 'CGPA to Percentage Converter', title_or: 'CGPA ରୁ ଶତକଡ଼ା ଗଣକ', href: '/utilities/cgpa-percentage-converter' },
      { slug: 'odisha-salary-calculator', icon: '💰', title_en: 'Odisha ORSP Salary Calculator', title_or: 'ଓଡ଼ିଶା ORSP ଦରମା ଗଣକ', href: '/utilities/odisha-salary-calculator' },
      { slug: 'pet-physical-checker', icon: '🏃', title_en: 'Police / Forest PET Checker', title_or: 'ପୋଲିସ୍ / ଫରେଷ୍ଟ PET ଯାଞ୍ଚ', href: '/utilities/pet-physical-checker' },
      { slug: 'odia-typing-counter', icon: '⌨️', title_en: 'Odia Phonetic Typing & Counter', title_or: 'ଓଡ଼ିଆ ଟାଇପିଂ ଓ ଶବ୍ଦ ଗଣକ', href: '/utilities/odia-typing-counter' },
      { slug: 'electricity-solar-calculator', icon: '⚡', title_en: 'Odisha Bill & Solar Calculator', title_or: 'ବିଦ୍ୟୁତ୍ ବିଲ୍ ଓ ସୋଲାର ଗଣକ', href: '/utilities/electricity-solar-calculator' },
      { slug: 'govt-portals', icon: '🏛️', title_en: 'Verified .gov.in Portals Directory', title_or: 'ଯାଞ୍ଚିତ .gov.in ପୋର୍ଟାଲ୍', href: '/utilities/govt-portals' },
      { slug: 'edistrict-certificate-helper', icon: '📜', title_en: 'e-District Certificate Helper', title_or: 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ପ୍ରମାଣପତ୍ର ସହାୟକ', href: '/utilities/edistrict-certificate-helper' },
      { slug: 'dbt-ifsc-lookup', icon: '🏦', title_en: 'DBT, NPCI & IFSC Lookup', title_or: 'DBT, NPCI ଓ IFSC ଖୋଜାଳି', href: '/utilities/dbt-ifsc-lookup' },
      { slug: 'apaar-abc-id-helper', icon: '🆔', title_en: 'APAAR / ABC ID & DigiLocker Guide', title_or: 'APAAR / ABC ID ସହାୟକ', href: '/utilities/apaar-abc-id-helper' },
      { slug: 'calendar', icon: '📅', title_en: 'Odisha Holiday & Exam Calendar (2026–27)', title_or: 'ଓଡ଼ିଶା ଛୁଟି ଓ ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର୍', href: '/utilities/calendar' },
      { slug: 'helplines', icon: '☎️', title_en: 'Odisha Emergency & Citizen Helplines', title_or: 'ଓଡ଼ିଶା ଜରୁରୀକାଳୀନ ହେଲ୍ପଲାଇନ୍', href: '/utilities/helplines' },
      { slug: 'otr-document-checklist', icon: '✅', title_en: 'OPSC / OSSC / OSSSC OTR Checklist', title_or: 'OTR କାଗଜପତ୍ର ତାଲିକା', href: '/utilities/otr-document-checklist' }
    ],
    careers: [
      { slug: 'by-qualification', icon: '🧭', title_en: 'Career by Qualification — What Can I Be?', title_or: 'ଯୋଗ୍ୟତା ଅନୁସାରେ କ୍ୟାରିୟର୍', href: '/careers/by-qualification/' },
      { slug: 'all-insights', icon: '✨', title_en: 'All Career Insights', title_or: 'ସମସ୍ତ କ୍ୟାରିୟର୍ ସୂଚନା', href: '/careers/' },
      { slug: 'updates-trends', icon: '📈', title_en: 'Career Updates & Trends', title_or: 'କ୍ୟାରିୟର୍ ଅପଡେଟ୍ ଓ ଟ୍ରେଣ୍ଡ୍', href: '/careers/?format=update' },
      { slug: 'lifelong-guides', icon: '📖', title_en: 'Lifelong Guides & Essays', title_or: 'ଆଜୀବନ ଗାଇଡ୍ ଓ ପ୍ରବନ୍ଧ', href: '/careers/?format=guide' },
      { slug: 'discovery', icon: '🔍', title_en: 'Self-Discovery & Direction', title_or: 'ଆତ୍ମ-ଅନ୍ୱେଷଣ', href: '/careers/?pillar=discovery' },
      { slug: 'skills-craft', icon: '🛠️', title_en: 'Skills, Tech & Creative Craft', title_or: 'ଦକ୍ଷତା ଓ କୌଶଳ', href: '/careers/?pillar=skills-craft' },
      { slug: 'higher-studies', icon: '🎓', title_en: 'Higher Studies & Research', title_or: 'ଉଚ୍ଚ ଶିକ୍ଷା', href: '/careers/?pillar=higher-studies' },
      { slug: 'entrepreneurship', icon: '🚀', title_en: 'Entrepreneurship & Freelancing', title_or: 'ଉଦ୍ୟୋଗିତା', href: '/careers/?pillar=entrepreneurship' },
      { slug: 'public-impact', icon: '🏛️', title_en: 'Public Service & Social Impact', title_or: 'ଜନସେବା', href: '/careers/?pillar=public-impact' },
      { slug: 'growth', icon: '🌱', title_en: 'Professional Growth & Life Skills', title_or: 'ବିକାଶ', href: '/careers/?pillar=growth' }
    ],
    schemes: [
      { slug: 'all-schemes', icon: '🏛️', title_en: 'All Schemes & Benefits', title_or: 'ସମସ୍ତ ଯୋଜନା ଓ ସୁବିଧା', href: '/schemes/' },
      { slug: 'women-welfare', icon: '👩', title_en: 'Women, Child & Social Welfare', title_or: 'ମହିଳା, ଶିଶୁ ଓ ସାମାଜିକ କଲ୍ୟାଣ', href: '/schemes/?domain=women-welfare' },
      { slug: 'education-scholarships', icon: '🎓', title_en: 'Education & Scholarships', title_or: 'ଶିକ୍ଷା ଓ ଛାତ୍ରବୃତ୍ତି', href: '/schemes/?domain=education-scholarships' },
      { slug: 'agriculture-livelihoods', icon: '🌾', title_en: 'Agriculture & Farmers', title_or: 'କୃଷି ଓ କୃଷକ', href: '/schemes/?domain=agriculture-livelihoods' },
      { slug: 'health-housing-protection', icon: '🏥', title_en: 'Health, Housing & Protection', title_or: 'ସ୍ୱାସ୍ଥ୍ୟ, ଗୃହ ଓ ସୁରକ୍ଷା', href: '/schemes/?domain=health-housing-protection' },
      { slug: 'skill-startup-msme', icon: '🚀', title_en: 'Skill, Startup & MSME', title_or: 'ଦକ୍ଷତା, ଷ୍ଟାର୍ଟଅପ୍ ଓ MSME', href: '/schemes/?domain=skill-startup-msme' },
      { slug: 'citizen-services', icon: '🪪', title_en: 'Citizen Services & e-District', title_or: 'ନାଗରିକ ସେବା ଓ ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ', href: '/schemes/?domain=citizen-services' },
      { slug: 'central-govt', icon: '🇮🇳', title_en: 'Central & National Schemes', title_or: 'କେନ୍ଦ୍ର ଓ ଜାତୀୟ ଯୋଜନା', href: '/schemes/?domain=central-govt' },
      { slug: 'eligibility-checker', icon: '✅', title_en: 'Check Scheme Eligibility', title_or: 'ଯୋଜନା ଯୋଗ୍ୟତା ଯାଞ୍ଚ', href: '/schemes/eligibility-checker/' },
      { slug: 'scholarship-finder', icon: '🎓', title_en: 'Odisha Scholarship Finder (AY 2026–27)', title_or: 'ଓଡ଼ିଶା ଛାତ୍ରବୃତ୍ତି ଖୋଜାଳି (AY 2026–27)', href: '/schemes/scholarship-finder/' }
    ],
    study: [
      { slug: 'study-home', icon: '📚', title_en: 'All Study Resources', title_or: 'ସମସ୍ତ ଅଧ୍ୟୟନ ସମ୍ବଳ', href: '/study-library/' },
      { slug: 'school', icon: '🏫', title_en: 'CSO School Desk (Nursery–12)', title_or: 'CSO ସ୍କୁଲ୍ ଡେସ୍କ୍ (ନର୍ସରୀ–୧୨)', href: '/study-library/school/' },
      { slug: 'notes', icon: '📝', title_en: 'Subject-Wise Notes', title_or: 'ବିଷୟ-ଭିତ୍ତିକ ନୋଟ୍ସ', href: '/study-library/notes/' },
      { slug: 'gk', icon: '🌍', title_en: 'General Knowledge (GK)', title_or: 'ସାଧାରଣ ଜ୍ଞାନ (GK)', href: '/study-library/gk/' },
      { slug: 'current-affairs', icon: '🗞️', title_en: 'Current Affairs (PDFs)', title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ (PDF)', href: '/study-library/current-affairs/' },
      { slug: 'syllabus', icon: '📋', title_en: 'Exam Syllabus & Pattern', title_or: 'ପରୀକ୍ଷା ସିଲାବସ୍ ଓ ପ୍ୟାଟର୍ଣ୍ଣ', href: '/study-library/syllabus/' },
      { slug: 'pyqs', icon: '🗂️', title_en: 'Previous Year Papers (PYQs)', title_or: 'ପୂର୍ବ ବର୍ଷ ପ୍ରଶ୍ନପତ୍ର (PYQs)', href: '/study-library/pyqs/' },
      { slug: 'share', icon: '🤝', title_en: 'CSO Vidya Daan — Share & Request Notes', title_or: 'CSO ବିଦ୍ୟା ଦାନ — ନୋଟ୍ସ ସେୟାର ଓ ଅନୁରୋଧ', href: '/study-library/share/' }
    ],
    examUpdates: [
      { slug: 'all-exam-updates', icon: '📢', title_en: 'All Exam Updates', title_or: 'ସମସ୍ତ ପରୀକ୍ଷା ସୂଚନା', href: '/exam-updates/' },
      { slug: 'exam-dates', icon: '🗓️', title_en: 'Exam Dates & Schedules', title_or: 'ପରୀକ୍ଷା ତାରିଖ ଓ ସୂଚୀ', href: '/exam-updates/exam-dates/' },
      { slug: 'admit-cards', icon: '🪪', title_en: 'Admit Cards & City Slips', title_or: 'ଆଡମିଟ୍ କାର୍ଡ ଓ ସିଟି ସ୍ଲିପ୍', href: '/exam-updates/admit-cards/' },
      { slug: 'answer-keys', icon: '🗝️', title_en: 'Answer Keys & Objections', title_or: 'ଉତ୍ତର ସଙ୍କେତ', href: '/exam-updates/answer-keys/' },
      { slug: 'results', icon: '🏆', title_en: 'Results & Merit Lists', title_or: 'ଫଳାଫଳ ଓ ମେରିଟ୍ ତାଲିକା', href: '/exam-updates/results/' }
    ],
    community: [
      { slug: 'community-hub', icon: '💬', title_en: 'Community Hub & Aspirant Forum', title_or: 'ସମୁଦାୟ ହବ୍ ଓ ଫୋରମ୍', href: '/community/' },
      { slug: 'join', icon: '🤝', title_en: 'Join Community & Alert Channels', title_or: 'ସମୁଦାୟରେ ଯୋଗ ଦିଅନ୍ତୁ', href: '/community/join' },
      { slug: 'ask-doubt', icon: '❓', title_en: 'Ask a Doubt / Exam Q&A', title_or: 'ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ / ପରୀକ୍ଷା Q&A', href: '/community/ask-doubt' },
      { slug: 'exam-reviews', icon: '📊', title_en: 'Exam Reviews & Shift Analysis', title_or: 'ପରୀକ୍ଷା ସମୀକ୍ଷା ଓ ସିଫ୍ଟ ବିଶ୍ଳେଷଣ', href: '/community/exam-reviews' },
      { slug: 'success-stories', icon: '🏆', title_en: 'Success Stories & Topper Notes', title_or: 'ସଫଳତା କାହାଣୀ ଓ ଟପର୍ ନୋଟ୍ସ', href: '/community/success-stories' },
      { slug: 'report-correction', icon: '🚩', title_en: 'Report a Correction / Dead Link', title_or: 'ସଂଶୋଧନ / ତ୍ରୁଟି ରିପୋର୍ଟ', href: '/community/report-correction' },
      { slug: 'channels', icon: '📢', title_en: 'Official Channels Directory', title_or: 'ଅଫିସିଆଲ୍ ଚ୍ୟାନେଲ୍ ତାଲିକା', href: '/community/channels' }
    ],
    about: [
      { slug: 'about-home', icon: '🏛️', title_en: 'About Common Sense Odisha', title_or: 'ଆମ ବିଷୟରେ', href: '/about/' },
      { slug: 'editorial-policy', icon: '✅', title_en: 'Editorial Policy & Fact-Checking', title_or: 'ସମ୍ପାଦକୀୟ ଓ ଯାଞ୍ଚ ନୀତି', href: '/about/editorial-policy' },
      { slug: 'disclaimer', icon: '🛡️', title_en: 'Official Sources & Anti-Scam Disclaimer', title_or: 'ଅଫିସିଆଲ୍ ସୂତ୍ର ଓ ଅସ୍ୱୀକାର', href: '/about/disclaimer' },
      { slug: 'privacy-policy', icon: '🔒', title_en: 'Privacy, DPDP & Browser Storage Policy', title_or: 'ଗୋପନୀୟତା ଓ DPDP ନୀତି', href: '/about/privacy-policy' },
      { slug: 'terms', icon: '📄', title_en: 'Terms of Use & Intermediary Rules', title_or: 'ବ୍ୟବହାର ସର୍ତ୍ତାବଳୀ', href: '/about/terms' },
      { slug: 'contact', icon: '✉️', title_en: 'Contact & Grievance Officer Desk', title_or: 'ଯୋଗାଯୋଗ ଓ ଅଭିଯୋଗ ଅଧିକାରୀ', href: '/about/contact' },
      { slug: 'advertise', icon: '🤝', title_en: 'Advertise & Institutional Partnerships', title_or: 'ବିଜ୍ଞାପନ ଓ ସହଭାଗିତା', href: '/about/advertise' }
    ]
  };
  window.CSO_CANONICAL_NAV_DROPDOWNS = CSO_CANONICAL_NAV_DROPDOWNS;

  function renderCanonicalStage1(stage1List, items, dataAttrKey) {
    if (!stage1List) return;
    const isOr = S.lang === 'or';
    const curPath = (window.location && window.location.pathname) ? window.location.pathname : '';
    const curHash = (window.location && window.location.hash) ? window.location.hash : '';
    const curSearch = (window.location && window.location.search) ? window.location.search : '';
    stage1List.replaceChildren();

    (items || []).forEach(item => {
      const li = el('li', 'cso-js1-item is-direct-only');
      if (dataAttrKey) li.dataset[dataAttrKey] = item.slug;

      const row = el('div', 'cso-js1-row');
      let isCur = false;
      if (item.href.indexOf('#') !== -1) isCur = (curPath + curHash === item.href);
      else if (item.href.indexOf('?') !== -1) isCur = (curPath + curSearch === item.href);
      else isCur = (curPath === item.href && !curHash && !curSearch);
      const a = el('a', 'cso-js1-link' + (isCur ? ' on' : ''));
      a.href = item.href;
      if (isCur) a.setAttribute('aria-current', 'page');

      const left = el('span', 'cso-js1-left');
      const ic = el('span', 'cso-js1-icon', item.icon);
      ic.setAttribute('aria-hidden', 'true');
      left.append(ic, el('span', 'cso-js1-title', isOr ? (item.title_or || item.title_en) : item.title_en));
      a.appendChild(left);
      row.appendChild(a);
      li.appendChild(row);

      a.addEventListener('keydown', ev => {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          const nextLi = li.nextElementSibling;
          if (nextLi) { const na = nextLi.querySelector('.cso-js1-link'); if (na) na.focus(); }
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          const prevLi = li.previousElementSibling;
          if (prevLi) { const pa = prevLi.querySelector('.cso-js1-link'); if (pa) pa.focus(); }
        }
      });

      stage1List.appendChild(li);
    });
  }

  function populateStage1List(cascade, stage1List) {
    renderCanonicalStage1(stage1List, CSO_CANONICAL_NAV_DROPDOWNS.jobs, 'jsSector');
  }

  function hydrateJobsFlyoutFromD1(cascade, stage1List) {
    populateStage1List(cascade, stage1List);
  }

  function buildJobsCascadingMenu() {
    const isOr = S.lang === 'or';
    const cascade = el('div', 'cso-jobs-cascade');
    cascade.id = 'cso-jobs-cascade';

    const stage1 = el('div', 'cso-jobs-stage1');
    stage1.id = 'cso-jobs-stage1';
    stage1.setAttribute('role', 'region');
    stage1.setAttribute('aria-label', isOr ? 'ଚାକିରି କ୍ଷେତ୍ର ମେନୁ' : 'Jobs sectors menu');

    const list = el('ul', 'cso-js1-list');
    stage1.appendChild(list);

    populateStage1List(cascade, list);
    cascade.appendChild(stage1);
    return cascade;
  }

  function wireJobsCascadingInteractions(ni, triggerA, chevBtn, cascade) {
    let hoverCloseTimer = null;
    const stage1List = cascade.querySelector('.cso-js1-list');

    function setOpen(open) {
      if (open) {
        closeDropdowns(ni);
        populateStage1List(cascade, stage1List);
      }
      ni.classList.toggle('cso-open', open);
      ni.classList.toggle('is-open', open);
      triggerA.setAttribute('aria-expanded', String(open));
      chevBtn.setAttribute('aria-expanded', String(open));
    }

    ni.addEventListener('mouseenter', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(hoverCloseTimer);
      setOpen(true);
    });

    ni.addEventListener('mouseleave', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = setTimeout(() => setOpen(false), 150);
    });

    triggerA.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setOpen(true);
        const firstLink = cascade.querySelector('.cso-js1-link');
        if (firstLink) firstLink.focus();
      } else if (ev.key === 'Escape') {
        setOpen(false);
      }
    });

    chevBtn.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = ev.key === 'ArrowDown' ? true : !ni.classList.contains('cso-open');
        setOpen(next);
        if (next) {
          const firstLink = cascade.querySelector('.cso-js1-link');
          if (firstLink) firstLink.focus();
        }
      } else if (ev.key === 'Escape') {
        setOpen(false);
        chevBtn.focus();
      }
    });

    ni.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && ni.classList.contains('cso-open')) {
        ev.preventDefault();
        setOpen(false);
        triggerA.focus();
      }
    });
  }

  function populateCareersStage1List(stage1List) {
    renderCanonicalStage1(stage1List, CSO_CANONICAL_NAV_DROPDOWNS.careers, 'crTrack');
  }

  function hydrateCareersFlyoutFromD1(stage1List) {
    populateCareersStage1List(stage1List);
  }

  function buildCareersCascadingMenu() {
    const isOr = S.lang === 'or';
    const cascade = el('div', 'cso-careers-cascade');
    cascade.id = 'cso-careers-cascade';

    const stage1 = el('div', 'cso-careers-stage1');
    stage1.id = 'cso-careers-stage1';
    stage1.setAttribute('role', 'region');
    stage1.setAttribute('aria-label', isOr ? 'କ୍ୟାରିୟର୍ ମାର୍ଗ ମେନୁ' : 'Career tracks menu');

    const list = el('ul', 'cso-js1-list');
    stage1.appendChild(list);

    populateCareersStage1List(list);
    cascade.appendChild(stage1);
    return cascade;
  }

  function wireCareersCascadingInteractions(ni, triggerA, chevBtn, cascade) {
    let hoverCloseTimer = null;
    const stage1List = cascade.querySelector('.cso-js1-list');
    const stage1Box = cascade.querySelector('.cso-careers-stage1');

    function setOpen(open) {
      if (open) {
        closeDropdowns(ni);
        populateCareersStage1List(stage1List);
      }
      ni.classList.toggle('cso-open', open);
      ni.classList.toggle('is-open', open);
      triggerA.setAttribute('aria-expanded', String(open));
      chevBtn.setAttribute('aria-expanded', String(open));
    }

    ni.addEventListener('mouseenter', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(hoverCloseTimer);
      setOpen(true);
    });

    ni.addEventListener('mouseleave', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = setTimeout(() => setOpen(false), 150);
    });

    if (stage1Box) {
      stage1Box.addEventListener('mouseenter', () => {
        if (window.innerWidth < 1100) return;
        clearTimeout(hoverCloseTimer);
      });
    }

    triggerA.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setOpen(true);
        const firstLink = cascade.querySelector('.cso-js1-link');
        if (firstLink) firstLink.focus();
      } else if (ev.key === 'Escape') {
        setOpen(false);
      }
    });

    chevBtn.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = ev.key === 'ArrowDown' ? true : !ni.classList.contains('cso-open');
        setOpen(next);
        if (next) {
          const firstLink = cascade.querySelector('.cso-js1-link');
          if (firstLink) firstLink.focus();
        }
      } else if (ev.key === 'Escape') {
        setOpen(false);
        chevBtn.focus();
      }
    });

    ni.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && ni.classList.contains('cso-open')) {
        ev.preventDefault();
        setOpen(false);
        triggerA.focus();
      }
    });
  }

  function renderSchemesStage1(stage1List) {
    renderCanonicalStage1(stage1List, CSO_CANONICAL_NAV_DROPDOWNS.schemes, 'schScope');
  }

  function hydrateSchemesFlyoutFromD1(cascade, stage1List) {
    renderSchemesStage1(stage1List);
  }

  function buildSchemesCascadingMenu() {
    const cascade = el('div', 'cso-schemes-cascade');
    cascade.id = 'cso-schemes-cascade';

    const stage1 = el('div', 'cso-schemes-stage1');
    stage1.id = 'cso-schemes-stage1';
    stage1.setAttribute('role', 'region');
    stage1.setAttribute('aria-label', 'Schemes & Benefits');

    const list = el('ul', 'cso-js1-list');
    stage1.appendChild(list);

    cascade.appendChild(stage1);
    renderSchemesStage1(list);
    return cascade;
  }

  function wireSchemesCascadingInteractions(ni, triggerA, chevBtn, cascade) {
    let closeTimer = null;
    const stage1List = cascade.querySelector('.cso-js1-list');

    function setOpen(open) {
      if (open) {
        closeDropdowns(ni);
        renderSchemesStage1(stage1List);
      }
      ni.classList.toggle('cso-open', open);
      ni.classList.toggle('is-open', open);
      triggerA.setAttribute('aria-expanded', String(open));
      chevBtn.setAttribute('aria-expanded', String(open));
    }

    ni.addEventListener('mouseenter', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      setOpen(true);
    });

    ni.addEventListener('mouseleave', () => {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => setOpen(false), 150);
    });

    triggerA.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setOpen(true);
        const firstLink = cascade.querySelector('.cso-js1-link');
        if (firstLink) firstLink.focus();
      } else if (ev.key === 'Escape') {
        setOpen(false);
      }
    });

    chevBtn.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = ev.key === 'ArrowDown' ? true : !ni.classList.contains('cso-open');
        setOpen(next);
        if (next) {
          const firstLink = cascade.querySelector('.cso-js1-link');
          if (firstLink) firstLink.focus();
        }
      } else if (ev.key === 'Escape') {
        setOpen(false);
        chevBtn.focus();
      }
    });

    ni.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && ni.classList.contains('cso-open')) {
        ev.preventDefault();
        setOpen(false);
        triggerA.focus();
      }
    });
  }

  function renderStudyStage1(stage1List) {
    renderCanonicalStage1(stage1List, CSO_CANONICAL_NAV_DROPDOWNS.study, 'track');
  }

  function hydrateStudyDropdownFromD1(stage1List) {
    renderStudyStage1(stage1List);
  }

  function buildStudyDropdownMenu() {
    const cascade = el('div', 'cso-study-cascade');
    cascade.id = 'cso-study-cascade';

    const stage1 = el('div', 'cso-study-stage1');
    stage1.id = 'cso-study-stage1';
    stage1.setAttribute('role', 'region');
    stage1.setAttribute('aria-label', 'Study Library Tracks');

    const list = el('ul', 'cso-js1-list');
    stage1.appendChild(list);

    cascade.appendChild(stage1);
    renderStudyStage1(list);
    return cascade;
  }

  function wireStudyDropdownInteractions(ni, triggerA, chevBtn, cascade) {
    let closeTimer = null;
    const stage1 = cascade.querySelector('.cso-study-stage1');
    const stage1List = cascade.querySelector('.cso-js1-list');

    function setOpen(open) {
      if (open) {
        closeDropdowns(ni);
        renderStudyStage1(stage1List);
      }
      ni.classList.toggle('cso-open', open);
      ni.classList.toggle('is-open', open);
      triggerA.setAttribute('aria-expanded', String(open));
      chevBtn.setAttribute('aria-expanded', String(open));
    }

    function onEnter() {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      setOpen(true);
    }

    function onLeave() {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => setOpen(false), 150);
    }

    ni.addEventListener('mouseenter', onEnter);
    ni.addEventListener('mouseleave', onLeave);
    if (stage1) {
      stage1.addEventListener('mouseenter', () => { if (window.innerWidth >= 1100) clearTimeout(closeTimer); });
      stage1.addEventListener('mouseleave', onLeave);
    }

    triggerA.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setOpen(true);
        const firstLink = cascade.querySelector('.cso-js1-link');
        if (firstLink) firstLink.focus();
      } else if (ev.key === 'Escape') {
        setOpen(false);
      }
    });

    chevBtn.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = ev.key === 'ArrowDown' ? true : !ni.classList.contains('cso-open');
        setOpen(next);
        if (next) {
          const firstLink = cascade.querySelector('.cso-js1-link');
          if (firstLink) firstLink.focus();
        }
      } else if (ev.key === 'Escape') {
        setOpen(false);
        chevBtn.focus();
      }
    });

    ni.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && ni.classList.contains('cso-open')) {
        ev.preventDefault();
        setOpen(false);
        triggerA.focus();
      }
    });
  }

  function renderCommunityStage1(stage1List) {
    renderCanonicalStage1(stage1List, CSO_CANONICAL_NAV_DROPDOWNS.community, 'channel');
  }

  function hydrateCommunityDropdownFromD1(stage1List) {
    renderCommunityStage1(stage1List);
  }

  function buildCommunityDropdownMenu() {
    const cascade = el('div', 'cso-community-cascade');
    cascade.id = 'cso-community-cascade';

    const stage1 = el('div', 'cso-community-stage1');
    stage1.id = 'cso-community-stage1';
    stage1.setAttribute('role', 'region');
    stage1.setAttribute('aria-label', 'Community Channels');

    const list = el('ul', 'cso-js1-list');
    stage1.appendChild(list);

    cascade.appendChild(stage1);
    renderCommunityStage1(list);
    return cascade;
  }

  function wireCommunityDropdownInteractions(ni, triggerA, chevBtn, cascade) {
    let closeTimer = null;
    const stage1 = cascade.querySelector('.cso-community-stage1');
    const stage1List = cascade.querySelector('.cso-js1-list');

    function setOpen(open) {
      if (open) {
        closeDropdowns(ni);
        renderCommunityStage1(stage1List);
      }
      ni.classList.toggle('cso-open', open);
      ni.classList.toggle('is-open', open);
      triggerA.setAttribute('aria-expanded', String(open));
      chevBtn.setAttribute('aria-expanded', String(open));
    }

    function onEnter() {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      setOpen(true);
    }

    function onLeave() {
      if (window.innerWidth < 1100) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => setOpen(false), 150);
    }

    ni.addEventListener('mouseenter', onEnter);
    ni.addEventListener('mouseleave', onLeave);
    if (stage1) {
      stage1.addEventListener('mouseenter', () => { if (window.innerWidth >= 1100) clearTimeout(closeTimer); });
      stage1.addEventListener('mouseleave', onLeave);
    }

    triggerA.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setOpen(true);
        const firstLink = cascade.querySelector('.cso-js1-link');
        if (firstLink) firstLink.focus();
      } else if (ev.key === 'Escape') {
        setOpen(false);
      }
    });

    chevBtn.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = ev.key === 'ArrowDown' ? true : !ni.classList.contains('cso-open');
        setOpen(next);
        if (next) {
          const firstLink = cascade.querySelector('.cso-js1-link');
          if (firstLink) firstLink.focus();
        }
      } else if (ev.key === 'Escape') {
        setOpen(false);
        chevBtn.focus();
      }
    });

    ni.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && ni.classList.contains('cso-open')) {
        ev.preventDefault();
        setOpen(false);
        triggerA.focus();
      }
    });
  }

  function getOpenPillarKey(container) {
    if (!container) return '';
    const openNi = container.querySelector('.ni.cso-open, .ni.is-open');
    if (!openNi) return '';
    const pillarClasses = ['cso-ni-jobs', 'cso-ni-careers', 'cso-ni-schemes', 'cso-ni-study', 'cso-ni-community'];
    for (let i = 0; i < pillarClasses.length; i++) {
      if (openNi.classList.contains(pillarClasses[i])) return pillarClasses[i];
    }
    const trig = openNi.querySelector('.cso-nav-parent > a');
    return trig ? String(trig.getAttribute('href') || '') : '';
  }

  function restoreOpenPillar(container, key) {
    if (!container || !key) return;
    let targetNi = null;
    if (key.startsWith('cso-ni-')) {
      targetNi = container.querySelector('.ni.' + key);
    } else {
      const links = container.querySelectorAll('.ni > .cso-nav-parent > a');
      for (let i = 0; i < links.length; i++) {
        if (String(links[i].getAttribute('href') || '') === key) {
          targetNi = links[i].closest('.ni');
          break;
        }
      }
    }
    if (!targetNi) return;
    targetNi.classList.add('cso-open', 'is-open');
    const arrow = targetNi.querySelector('.cso-nav-arrow');
    if (arrow) arrow.setAttribute('aria-expanded', 'true');
    const trigA = targetNi.querySelector('.cso-nav-parent > a[aria-haspopup="true"]');
    if (trigA) trigA.setAttribute('aria-expanded', 'true');
  }

  function renderNav() {
    const navw = document.getElementById('navw');
    if (!navw) return;
    if (window.CSONavV466 || navw.querySelector('#cso-nav-items[data-cso-nav="v466"]')) {
      if (window.CSONavV466 && typeof window.CSONavV466.mount === 'function') window.CSONavV466.mount();
      return;
    }
    const prevItems = document.getElementById('cso-nav-items');
    const wasDrawerOpen = Boolean(prevItems && prevItems.classList.contains('cso-mobile-open'));
    const prevOpenKey = getOpenPillarKey(prevItems);
    navw.replaceChildren();

    const bar = el('div', 'cso-nav-bar-container');
    const mobToggle = el('button', 'cso-nav-mobile cso-mob-icon-btn');
    mobToggle.type = 'button';
    mobToggle.id = 'cso-menu-toggle';
    mobToggle.setAttribute('aria-expanded', String(wasDrawerOpen));
    mobToggle.setAttribute('aria-controls', 'cso-nav-items');
    mobToggle.setAttribute('aria-label', 'Open Navigation Menu');
    mobToggle.title = 'Open Navigation Menu';
    mobToggle.appendChild(headerSvgIcon('menu'));

    const navSavedBtn = el('button', 'pill cso-ctl-saved cso-nav-saved-pill acc-btn');
    navSavedBtn.id = 'cso-ctl-saved';
    navSavedBtn.type = 'button';
    navSavedBtn.setAttribute('data-cso-saved-trigger', '1');
    navSavedBtn.setAttribute('aria-label', 'Open My Saved Alerts drawer');
    const navSavedStar = el('span', '', '🔖');
    navSavedStar.setAttribute('aria-hidden', 'true');
    const navSavedTxt = el('span', '', 'Saved');
    const navInitLen = (window.CSOSavedAlerts && typeof window.CSOSavedAlerts.getAll === 'function')
      ? window.CSOSavedAlerts.getAll().length
      : getSavedBookmarksList().length;
    const navSavedCount = el('span', 'cso-saved-badge', String(navInitLen));
    navSavedCount.id = 'cso-saved-count';
    navSavedCount.setAttribute('data-cso-saved-count', '1');
    const navUrgentDot = el('span', 'cso-sa-urgent-dot');
    navUrgentDot.setAttribute('data-cso-saved-urgent', '1');
    navUrgentDot.setAttribute('aria-hidden', 'true');
    navUrgentDot.hidden = !(window.CSOSavedAlerts && typeof window.CSOSavedAlerts.getUrgentCount === 'function' && window.CSOSavedAlerts.getUrgentCount() > 0);
    navSavedBtn.append(navSavedStar, ' ', navSavedTxt, ' ', navSavedCount, navUrgentDot);
    navSavedBtn.addEventListener('click', openSavedDrawer);

    const accCluster = el('div', 'cso-mobile-acc-cluster');
    const mobA11yWrap = el('span', 'cso-popup-anchor');
    const mobA11y = el('button', 'pill cso-ctl-a11y-mobile acc-btn', '♿ Options');
    mobA11y.type = 'button';
    mobA11y.id = 'cso-ctl-a11y-mobile';
    mobA11y.setAttribute('aria-label', 'Accessibility options');
    mobA11yWrap.appendChild(mobA11y);

    const mobZoom = el('span', 'pill cso-ctl-zoom-mobile acc-btn');
    const mFm = el('button', 'fz', 'A–');
    mFm.type = 'button';
    mFm.id = 'cso-ctl-fm-mobile';
    mFm.setAttribute('aria-label', 'Smaller text');
    const mFr = el('button', 'fz', 'A');
    mFr.type = 'button';
    mFr.id = 'cso-ctl-fr-mobile';
    mFr.setAttribute('aria-label', 'Normal text');
    const mFp = el('button', 'fz', 'A+');
    mFp.type = 'button';
    mFp.id = 'cso-ctl-fp-mobile';
    mFp.setAttribute('aria-label', 'Larger text');
    mobZoom.append(mFm, mFr, mFp);

    accCluster.append(mobA11yWrap, mobZoom);
    bar.append(mobToggle, navSavedBtn, accCluster);

    const navItems = el('div', 'cso-nav-items');
    navItems.id = 'cso-nav-items';
    if (wasDrawerOpen) navItems.classList.add('cso-mobile-open');

    const drawerHead = el('div', 'cso-drawer-sticky-head');
    drawerHead.appendChild(el('span', 'cso-drawer-brand', 'Common Sense Odisha'));
    const drawerCloseBtn = el('button', 'cso-drawer-close-btn', '✕');
    drawerCloseBtn.type = 'button';
    drawerCloseBtn.setAttribute('aria-label', 'Close Navigation Menu');
    drawerCloseBtn.addEventListener('click', () => setSharedDrawerOpen(false));
    drawerHead.appendChild(drawerCloseBtn);
    navItems.appendChild(drawerHead);

    if (lastLiveNavPayload) {
      renderPillarNodes(navItems, lastLiveNavPayload.items, lastLiveNavPayload.megaByParent);
    } else {
      renderPillarNodes(navItems, NAV, null);
    }
    if (prevOpenKey) restoreOpenPillar(navItems, prevOpenKey);

    navw.append(bar, navItems);
  }

  function hydrateHeaderNavFromApi() {
    if (typeof fetch !== 'function') return;
    if (window.CSONavV466 || document.querySelector('#cso-nav-items[data-cso-nav="v466"]')) return;
    fetch('/api/nav/config', { credentials: 'same-origin', cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data || !Array.isArray(data.header) || !data.header.length) return;
        const navItems = document.getElementById('cso-nav-items');
        if (!navItems) return;
        const prevOpenKey = getOpenPillarKey(navItems);
        const user = getActiveUser();
        const visibleItems = data.header.filter(it => {
          const urlStr = String(it.url || '').toLowerCase();
          const labelStr = String(it.label_en || '').toLowerCase();
          const idStr = String(it.id || '').toLowerCase();
          if (urlStr.includes('student-hub') || /student\s*hub/.test(labelStr) || idStr.includes('student-hub') || urlStr === '/student/') {
            return false;
          }
          if (it.visibility_rule === 'logged_in') return Boolean(user);
          if (it.visibility_rule === 'logged_out') return !user;
          return true;
        });
        if (!visibleItems.length) return;
        visibleItems.sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));

        const megaByParent = new Map();
        const megaList = Array.isArray(data.mega_menu) ? data.mega_menu : [];
        megaList.forEach(mm => {
          if (!mm || !mm.parent_item_id) return;
          if (!megaByParent.has(mm.parent_item_id)) megaByParent.set(mm.parent_item_id, []);
          megaByParent.get(mm.parent_item_id).push(mm);
        });
        megaByParent.forEach(list => list.sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)));

        lastLiveNavPayload = { items: visibleItems, megaByParent };
        const mobAuth = document.getElementById('cso-nav-mobile-auth');
        renderPillarNodes(navItems, visibleItems, megaByParent);
        if (prevOpenKey) restoreOpenPillar(navItems, prevOpenKey);
        if (mobAuth && !user) navItems.appendChild(mobAuth);
      })
      .catch(() => {});
  }

  function syncMobileNavAuth() {
    const existing = document.getElementById('cso-nav-mobile-auth');
    if (existing) existing.remove();
  }

  function ensureSharedDrawerBackdrop() {
    const navBar = document.getElementById('cso-main-navbar');
    const navw = document.getElementById('navw');
    let backdrop = document.getElementById('cso-mobile-drawer-backdrop');
    if (!backdrop) {
      backdrop = el('div', 'cso-mobile-drawer-backdrop');
      backdrop.id = 'cso-mobile-drawer-backdrop';
      backdrop.hidden = true;
    }
    if (navBar && backdrop.parentNode !== navBar) {
      if (navw && navw.parentNode === navBar) navBar.insertBefore(backdrop, navw);
      else navBar.prepend(backdrop);
    }
    return backdrop;
  }

  function setSharedDrawerOpen(open) {
    const items = document.getElementById('cso-nav-items');
    const toggle = document.querySelector('#navw .cso-nav-mobile');
    const backdrop = ensureSharedDrawerBackdrop();
    if (!items) return;
    const next = Boolean(open);
    items.classList.toggle('cso-mobile-open', next);
    if (toggle) toggle.setAttribute('aria-expanded', String(next));
    if (backdrop) backdrop.hidden = !next;
    document.documentElement.classList.toggle('cso-drawer-open', next);
    if (document.body) {
      document.body.classList.toggle('cso-drawer-open', next);
      document.body.classList.toggle('cso-modal-open', next);
    }
    if (!next) closeDropdowns();
  }

  function toggleSharedNavAccordion(parent, forceOpen) {
    if (!parent) return false;
    const isCurrentlyOpen = parent.classList.contains('cso-open') || parent.classList.contains('is-open');
    const open = typeof forceOpen === 'boolean' ? forceOpen : !isCurrentlyOpen;
    closeDropdowns(parent);
    parent.classList.toggle('cso-open', open);
    parent.classList.toggle('is-open', open);
    const arrow = parent.querySelector('.cso-nav-arrow');
    if (arrow) arrow.setAttribute('aria-expanded', String(open));
    const trigA = parent.querySelector('.cso-nav-parent > a[aria-haspopup="true"]');
    if (trigA) trigA.setAttribute('aria-expanded', String(open));
    if (open && parent.classList.contains('cso-ni-jobs')) {
      const cascade = parent.querySelector('.cso-jobs-cascade');
      if (cascade) {
        hydrateJobsFlyoutFromD1(cascade, cascade.querySelector('.cso-js1-list'), cascade.querySelector('.cso-jobs-stage2'));
      }
    } else if (open && parent.classList.contains('cso-ni-careers')) {
      const cascade = parent.querySelector('.cso-careers-cascade');
      if (cascade) {
        hydrateCareersFlyoutFromD1(cascade.querySelector('.cso-js1-list'));
      }
    } else if (open && parent.classList.contains('cso-ni-schemes')) {
      const cascade = parent.querySelector('.cso-schemes-cascade');
      if (cascade) {
        hydrateSchemesFlyoutFromD1(cascade, cascade.querySelector('.cso-js1-list'), cascade.querySelector('.cso-schemes-stage2'));
      }
    } else if (open && parent.classList.contains('cso-ni-study')) {
      const cascade = parent.querySelector('.cso-study-cascade');
      if (cascade) {
        hydrateStudyDropdownFromD1(cascade.querySelector('.cso-js1-list'));
      }
    } else if (open && parent.classList.contains('cso-ni-community')) {
      const cascade = parent.querySelector('.cso-community-cascade');
      if (cascade) {
        hydrateCommunityDropdownFromD1(cascade.querySelector('.cso-js1-list'));
      }
    } else if (!open) {
      const cascade = parent.querySelector('.cso-jobs-cascade, .cso-careers-cascade, .cso-schemes-cascade, .cso-study-cascade, .cso-community-cascade');
      if (cascade) cascade.classList.remove('is-stage2-open');
    }
    return open;
  }

  window.CSOSharedHeaderNav = {
    openDrawer: () => setSharedDrawerOpen(true),
    closeDrawer: () => setSharedDrawerOpen(false),
    toggleAccordion: (target, forceOpen) => {
      const node = typeof target === 'string' ? document.querySelector(target) : target;
      return toggleSharedNavAccordion(node ? node.closest('.ni') || node : null, forceOpen);
    }
  };

  if (!window.__csoNavDropdownWired) {
  window.__csoNavDropdownWired = true;
  document.addEventListener('click', e => {
    const authTrigger = e.target.closest('#cso-auth-trigger');
    if (authTrigger) {
      toggleAuthDropdown(e);
      return;
    }
    if (!e.target.closest('.cso-mobile-auth-wrapper')) {
      closeAuthDropdown();
    }
    if (e.target.closest('#cso-mobile-drawer-backdrop')) {
      e.preventDefault();
      e.stopPropagation();
      setSharedDrawerOpen(false);
      const toggle = document.querySelector('#navw .cso-nav-mobile');
      if (toggle) toggle.focus();
      return;
    }
    const mobile = e.target.closest('#navw .cso-nav-mobile');
    if (mobile) {
      e.preventDefault();
      e.stopPropagation();
      const items = document.getElementById('cso-nav-items');
      if (items) {
        setSharedDrawerOpen(!items.classList.contains('cso-mobile-open'));
      }
      return;
    }
    const arrow = e.target.closest('#navw .cso-nav-arrow');
    if (arrow) {
      e.preventDefault();
      e.stopPropagation();
      const parent = arrow.closest('.ni');
      if (parent) toggleSharedNavAccordion(parent);
      return;
    }
    const parentTriggerLink = e.target.closest('#navw .cso-nav-parent > a[aria-haspopup="true"]');
    if (parentTriggerLink) {
      const items = document.getElementById('cso-nav-items');
      const isMobileMode = window.innerWidth < 1100 || Boolean(items && items.classList.contains('cso-mobile-open'));
      if (isMobileMode) {
        e.preventDefault();
        e.stopPropagation();
        const parent = parentTriggerLink.closest('.ni');
        if (parent) toggleSharedNavAccordion(parent);
        return;
      }
    }
    const a11yMobile = e.target.closest('#cso-ctl-a11y-mobile');
    if (a11yMobile) {
      e.stopPropagation();
      showPopup(a11yMobile, [
        ['High contrast', () => { S.hc = +!S.hc; saveSettings(); applySettings(); }, !!S.hc],
        ['Underline links', () => { S.ul = +!S.ul; saveSettings(); applySettings(); }, !!S.ul],
        ['Reduce motion', () => { S.rm = +!S.rm; saveSettings(); applySettings(); }, !!S.rm],
        ['Reset', () => { S.hc = S.ul = S.rm = 0; S.zoom = 1; saveSettings(); applySettings(); }]
      ]);
      return;
    }
    if (e.target.closest('#cso-ctl-fm-mobile')) {
      S.zoom = Math.max(0.85, Math.min(1.3, +(S.zoom - 0.05).toFixed(2)));
      saveSettings();
      applySettings();
      return;
    }
    if (e.target.closest('#cso-ctl-fr-mobile')) {
      S.zoom = 1;
      saveSettings();
      applySettings();
      return;
    }
    if (e.target.closest('#cso-ctl-fp-mobile')) {
      S.zoom = Math.max(0.85, Math.min(1.3, +(S.zoom + 0.05).toFixed(2)));
      saveSettings();
      applySettings();
      return;
    }
    const footerLang = e.target.closest('.cso-footer-lang-pill');
    if (footerLang) {
      const l = footerLang.getAttribute('data-cso-lang');
      if (l && LN[l]) {
        S.lang = l;
        saveSettings();
        applySettings();
        renderControls();
        renderNav();
        try { window.dispatchEvent(new CustomEvent('cso:lang-change', { detail: { lang: l } })); } catch (_) {}
      }
      return;
    }
    if (e.target.closest('#navw a')) {
      setSharedDrawerOpen(false);
    } else if (!e.target.closest('#navw')) {
      closeDropdowns();
      const items = document.getElementById('cso-nav-items');
      if (items && items.classList.contains('cso-mobile-open')) {
        setSharedDrawerOpen(false);
      }
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const savedBackdrop = document.getElementById('cso-saved-drawer-backdrop');
      if (savedBackdrop && !savedBackdrop.hidden) {
        savedBackdrop.hidden = true;
      }
      closeAuthDropdown();
      closeDropdowns();
      const items = document.getElementById('cso-nav-items');
      if (items && items.classList.contains('cso-mobile-open')) {
        setSharedDrawerOpen(false);
        const toggle = document.querySelector('#navw .cso-nav-mobile');
        if (toggle) toggle.focus();
      }
    }
  });

  document.addEventListener('focusout', e => {
    const items = document.getElementById('cso-nav-items');
    if (window.innerWidth < 1100 || (items && items.classList.contains('cso-mobile-open'))) {
      return;
    }
    const navw = document.getElementById('navw');
    if (!navw) return;
    const openItem = navw.querySelector('.ni.cso-open');
    if (openItem && e.relatedTarget && !openItem.contains(e.relatedTarget)) {
      closeDropdowns();
    }
  });

  window.addEventListener('scroll', () => {
    const items = document.getElementById('cso-nav-items');
    if (window.innerWidth >= 1100 && !(items && items.classList.contains('cso-mobile-open'))) {
      closeDropdowns();
      closeAuthDropdown();
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    syncMobileControlsVisibility();
    if (window.innerWidth >= 1100) {
      closeDropdowns();
      const items = document.getElementById('cso-nav-items');
      if (items && items.classList.contains('cso-mobile-open')) {
        setSharedDrawerOpen(false);
      }
    }
  });
  }

  window.addEventListener('cso:bookmarks-updated', () => {
    updateSavedCountBadge();
    const savedBackdrop = document.getElementById('cso-saved-drawer-backdrop');
    if (savedBackdrop && !savedBackdrop.hidden) {
      renderSavedDrawerContents();
    }
  });

  function ensureAdminLink() {
    const adminLink = document.querySelector('.top .adm, header .adm, .cso-header-top .adm');
    if (adminLink) {
      adminLink.setAttribute('href', '/admin/');
      adminLink.setAttribute('role', 'button');
      adminLink.setAttribute('aria-label', 'Admin');
      adminLink.setAttribute('title', 'Admin');
    }
  }

  async function syncAuthSession() {
    if (!window.CSOAuth || typeof window.CSOAuth.getCurrentUser !== 'function') return;
    try {
      const res = await window.CSOAuth.getCurrentUser();
      if (res && res.ok === true && res.authenticated === true && res.user && typeof res.user === 'object') {
        try {
          localStorage.setItem('cso_candidate_session_v1', JSON.stringify(res.user));
        } catch (e) {}
        renderAuth();
      } else if (res && (res.status === 401 || res.authenticated === false) && res.status !== 0) {
        let hadLocal = false;
        try {
          hadLocal = Boolean(localStorage.getItem('cso_candidate_session_v1'));
          localStorage.removeItem('cso_candidate_session_v1');
        } catch (e) {}
        if (hadLocal) renderAuth();
      }
    } catch (e) {}
  }

  function createCompassShieldSvg() {
    const svg = svgEl('svg', {
      'class': 'cso-brand-mark',
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 64 64',
      width: '32',
      height: '32',
      fill: 'none',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    svg.appendChild(svgEl('path', { 'class': 'cso-brand-stroke', d: 'M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z', 'stroke-width': '4.2', 'stroke-linejoin': 'round' }));
    svg.appendChild(svgEl('path', { 'class': 'cso-brand-stroke', d: 'M32 10V13.5M32 47.5V52M14 30.5H17.5M46.5 30.5H50', 'stroke-width': '2.4', 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { 'class': 'cso-brand-stroke', d: 'M36 18.5A11 11 0 0 0 25 29.5', 'stroke-width': '4', 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { 'class': 'cso-brand-stroke', d: 'M28 42.5A11 11 0 0 0 39 31.5', 'stroke-width': '4', 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { 'class': 'cso-brand-beacon', cx: '32', cy: '30.5', r: '3.2' }));
    return svg;
  }

  function syncBrandLogoMarks() {
    const imgs = document.querySelectorAll('.cso-brand-logo, .cso-footer-logo, #cso-brand-logo, img.cso-brand-emblem');
    imgs.forEach(node => {
      if (node.tagName === 'svg' || node.classList.contains('cso-brand-mark')) return;
      if (node.tagName === 'IMG') {
        node.replaceWith(createCompassShieldSvg());
      } else {
        node.replaceChildren(createCompassShieldSvg());
      }
    });
    dedupeFooterBrand();
  }

  function dedupeFooterBrand() {
    // v453: Guarantee a single footer and non-duplicated brand/column headings across all pages
    const allFooters = Array.from(document.querySelectorAll('body > footer'));
    allFooters.forEach((ft, idx) => {
      if (idx > 0) ft.remove();
    });
    document.querySelectorAll('.cso-footer-zone1').forEach((z1, zIdx) => {
      if (zIdx > 0) { z1.remove(); return; }
      const headers = z1.querySelectorAll('.cso-footer-brand-header');
      headers.forEach((h, idx) => {
        if (idx > 0) h.remove();
      });
      const titles = z1.querySelectorAll('.cso-footer-title');
      titles.forEach((t, idx) => {
        if (idx > 0) t.remove();
      });
    });
    document.querySelectorAll('.cso-footer-zone2').forEach((z2, zIdx) => {
      if (zIdx > 0) { z2.remove(); return; }
      const seenCols = new Set();
      z2.querySelectorAll('.cso-footer-col').forEach(col => {
        const h4 = col.querySelector('h4');
        const seenLinks = new Set();
        col.querySelectorAll('a').forEach(a => {
          const lk = (a.getAttribute('href') || '').trim().toLowerCase() + '|' + (a.textContent || '').trim().toLowerCase();
          if (seenLinks.has(lk)) a.remove(); else seenLinks.add(lk);
        });
        const key = (h4 ? h4.textContent : '').trim().toLowerCase();
        if (key && seenCols.has(key)) {
          col.remove();
        } else if (key) {
          seenCols.add(key);
        }
      });
    });
    document.querySelectorAll('.cso-footer-zone3').forEach((z3, zIdx) => {
      if (zIdx > 0) { z3.remove(); return; }
      z3.querySelectorAll('.cso-footer-lang-pills').forEach((p, idx) => {
        if (idx > 0) p.remove();
      });
    });
  }

  /* v151 Auto-Shell Hydration Fallback: builds the canonical homepage utility bar, fluent pill navbar and
     3-zone footer for any page that carries <header data-cso-auto-shell> / <footer data-cso-auto-footer>
     or that lacks #header-top / #cso-main-navbar. Safe DOM APIs only. */
  function svgEl(tag, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    return n;
  }
  function buildUtilityBar(header) {
    header.id = 'header-top';
    header.className = 'top site-header__top';
    header.setAttribute('role', 'banner');
    header.removeAttribute('data-cso-auto-shell');
    header.setAttribute('data-cso-shell-hydrated', '1');
    const brand = el('a', 'cso-brand-link');
    brand.href = '/';
    brand.setAttribute('aria-label', 'Common Sense Odisha Home');
    brand.append(createCompassShieldSvg(), el('span', 'cso-brand-name', 'Common Sense Odisha'));
    const adm = el('a', 'adm cso-adm-icon-only cso-adm-stealth');
    adm.href = '/admin/';
    adm.setAttribute('role', 'button');
    adm.setAttribute('aria-label', 'Admin');
    adm.title = 'Admin';
    const ico = svgEl('svg', { 'class': 'adm-ico', viewBox: '0 0 24 24', width: '15', height: '15', 'aria-hidden': 'true', focusable: 'false' });
    ico.appendChild(svgEl('path', { fill: 'currentColor', d: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z' }));
    adm.appendChild(ico);
    const ctl = el('span', 'cso-contents'); ctl.id = 'ctl';
    const sp = el('span', 'sp');
    const acct = el('div', 'acct');
    const icon = el('span', 'cso-desktop-auth-icon', '👤');
    icon.setAttribute('aria-hidden', 'true');
    const auth = el('span', 'cso-contents'); auth.id = 'auth';
    acct.append(adm, icon, auth);
    header.replaceChildren(brand, ctl, sp, acct);
  }
  function buildNavShell() {
    const nav = el('nav', 'main-nav site-header__nav');
    nav.id = 'cso-main-navbar';
    nav.setAttribute('aria-label', 'Main Navigation');
    const w = el('div', 'w'); w.id = 'navw';
    nav.appendChild(w);
    return nav;
  }
  function ensureAutoShell() {
    const body = document.body;
    if (!body) return;
    let header = document.getElementById('header-top') || document.querySelector('header[data-cso-auto-shell]');
    if (!header) {
      const first = body.querySelector(':scope > header:not(.cso-dir-topbar)');
      header = (first && !first.children.length) ? first : null;
      if (!header) {
        header = document.createElement('header');
        const mount = document.getElementById('csoPublicAnnouncementMount');
        if (mount && mount.parentNode === body) mount.after(header); else body.prepend(header);
      }
    }
    if (header.id !== 'header-top' || header.hasAttribute('data-cso-auto-shell') || !header.querySelector('#ctl')) buildUtilityBar(header);
    if (!document.getElementById('cso-main-navbar')) header.after(buildNavShell());
  }
  const FOOTER_COLS = [
    ['Explore', [['Jobs', '/jobs/'], ['Careers', '/careers/'], ['Schemes & Benefits', '/schemes/'], ['Study Library', '/study-library/'], ['Exams & Results', '/study-library/exams-results/'], ['Utilities', '/utilities/'], ['Informative Guides', '/guides/']]],
    ['Quick Hubs', [['Daily Current Affairs', '/current-affairs/'], ['Odisha Welfare Schemes', '/schemes/'], ['Community', '/community/'], ['About CSO', '/about/']]],
    ['Support & Legal', [['Help & FAQs', '/support/#faqs'], ['Report an Error', '/support/#report-error'], ['Suggest Resource', '/support/#suggest-resource'], ['Privacy Policy', '/privacy-policy/'], ['Terms of Use', '/terms-of-use/'], ['Disclaimer', '/disclaimer/'], ['Copyright Policy', '/copyright-policy/']]]
  ];
  const FOOTER_SOCIAL = [
    ['Instagram', 'https://www.instagram.com/csodisha.official/'],
    ['Facebook', 'https://www.facebook.com/profile.php?id=61596187936770'],
    ['X', 'https://x.com/csodisha'],
    ['Telegram', 'https://t.me/csodisha'],
    ['WhatsApp', 'https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w'],
    ['YouTube', 'https://www.youtube.com/@CSOdisha']
  ];
  function buildFooter(footer) {
    footer.removeAttribute('data-cso-auto-footer');
    footer.setAttribute('data-cso-shell-hydrated', '1');
    const grid = el('div', 'w cso-footer-grid');
    const z1 = el('div', 'cso-footer-zone1');
    const bh = el('div', 'cso-footer-brand-header');
    bh.append(createCompassShieldSvg(), el('div', 'cso-footer-title', 'Common Sense Odisha'));
    const contact = el('p', 'cso-footer-contact', 'Contact: ');
    const mail = el('a', 'cso-footer-contact-link', 'contact@csodisha.com');
    mail.href = 'mailto:contact@csodisha.com';
    contact.appendChild(mail);
    const social = el('div', 'cso-footer-social');
    social.setAttribute('role', 'navigation');
    social.setAttribute('aria-label', 'Official Social Channels');
    FOOTER_SOCIAL.forEach(([label, href]) => {
      const a = el('a', 'cso-footer-social-link');
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', label); a.title = label;
      a.appendChild(el('span', '', label));
      social.appendChild(a);
    });
    z1.append(bh,
      el('p', 'cso-footer-desc', 'Independent, open-access public resource platform.'),
      el('p', 'cso-footer-copy', '© 2026 Common Sense Odisha. All rights reserved.'),
      contact, social);
    const z2 = el('div', 'cso-footer-zone2');
    FOOTER_COLS.forEach(([title, links]) => {
      const col = el('div', 'cso-footer-col');
      col.appendChild(el('h4', '', title));
      links.forEach(([label, href]) => { const a = el('a', '', label); a.href = href; col.appendChild(a); });
      z2.appendChild(col);
    });
    const z3 = el('div', 'cso-footer-zone3');
    const map = document.createElement('img');
    map.className = 'cso-footer-odisha-map';
    map.src = '/assets/odisha-footer-map.svg';
    map.alt = 'Odisha vector outline';
    map.loading = 'lazy';
    const pills = el('div', 'cso-footer-lang-pills');
    [['en', 'English'], ['or', 'ଓଡ଼ିଆ']].forEach(([code, label], i) => {
      if (i) { const sep = el('span', 'cso-footer-lang-sep', '·'); sep.setAttribute('aria-hidden', 'true'); pills.appendChild(sep); }
      const b = el('button', 'cso-footer-lang-pill', label);
      b.type = 'button'; b.setAttribute('data-cso-lang', code);
      pills.appendChild(b);
    });
    z3.append(map, el('div', 'cso-footer-motto', 'Be Self-Reliant · Build a Better Tomorrow'), pills);
    grid.append(z1, z2, z3);
    footer.replaceChildren(grid);
  }
  function ensureAutoFooter() {
    let footer = document.querySelector('footer[data-cso-auto-footer]');
    if (!footer && !document.querySelector('.cso-footer-zone1') && document.body) {
      footer = document.querySelector('body > footer') || document.createElement('footer');
      if (!footer.parentNode) document.body.appendChild(footer);
    }
    if (footer) buildFooter(footer);
  }

  /* v312: Live Sponsored Ad Slot Hydration + Real Impression & Click Telemetry (/api/public/ads) */
  function hydratePublicAdSlots() {
    const p = String(window.location.pathname || '/').toLowerCase();
    if (/^\/(?:admin|login|signup|reset-password|student-dashboard)/.test(p)) return;
    if (typeof fetch !== 'function') return;

    const slotCandidates = ['site_banner'];
    if (p === '/' || p === '/index.html') slotCandidates.unshift('home_mid_banner');
    else if (p.startsWith('/jobs')) slotCandidates.unshift('jobs_top_sponsor');
    else if (p.startsWith('/careers')) slotCandidates.unshift('careers_top_sponsor');
    else if (p.startsWith('/schemes')) slotCandidates.unshift('schemes_top_sponsor');
    else if (p.startsWith('/study')) slotCandidates.unshift('study_top_sponsor');
    else if (p.startsWith('/mock-tests')) slotCandidates.unshift('mock_tests_banner');
    else if (p.startsWith('/community')) slotCandidates.unshift('community_top_sponsor');

    const explicitMounts = Array.from(document.querySelectorAll('[data-cso-ad-slot]'));
    explicitMounts.forEach(m => {
      const k = (m.getAttribute('data-cso-ad-slot') || '').trim();
      if (k && !slotCandidates.includes(k)) slotCandidates.push(k);
    });

    function trackAdEvent(id, event) {
      const body = JSON.stringify({ id, event });
      try {
        if (event === 'click' && navigator.sendBeacon) {
          navigator.sendBeacon('/api/public/ads/track', new Blob([body], { type: 'application/json' }));
          return;
        }
      } catch (_) {}
      fetch('/api/public/ads/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: event === 'click'
      }).catch(() => {});
    }

    fetch('/api/public/ads?slots=' + encodeURIComponent(slotCandidates.join(',')), { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        const items = (data && Array.isArray(data.items)) ? data.items : [];
        if (!items.length) return;
        const slot = items[0];
        if (!slot || !slot.id || !slot.target_url) return;

        const explicit = document.querySelector(`[data-cso-ad-slot="${slot.slot_key}"]`);
        let host = explicit;
        if (!host) {
          const mainEl = document.getElementById('main-content') || document.querySelector('main');
          if (!mainEl) return;
          host = el('aside', 'cso-ad-slot-wrap');
          host.setAttribute('aria-label', slot.badge_text || 'Sponsored');
          mainEl.appendChild(host);
        } else {
          host.replaceChildren();
        }

        const card = el('a', 'cso-ad-slot-card');
        card.href = slot.target_url;
        card.target = '_blank';
        card.rel = 'sponsored noopener noreferrer';

        if (slot.image_url && (slot.image_url.startsWith('/') || /^https?:\/\//i.test(slot.image_url))) {
          const img = el('img', 'cso-ad-slot-img');
          img.src = slot.image_url;
          img.alt = slot.title || 'Sponsored partner';
          img.width = 160;
          img.height = 90;
          img.loading = 'lazy';
          img.decoding = 'async';
          card.appendChild(img);
        }

        const copy = el('div', 'cso-ad-slot-copy');
        copy.appendChild(el('span', 'cso-ad-slot-badge', slot.badge_text || 'Sponsored'));
        copy.appendChild(el('strong', 'cso-ad-slot-title', slot.title || 'Partner Notice'));
        copy.appendChild(el('span', 'cso-ad-slot-cta', 'Visit Partner ↗'));
        card.appendChild(copy);

        card.addEventListener('click', () => trackAdEvent(slot.id, 'click'));
        host.appendChild(card);
        trackAdEvent(slot.id, 'impression');
      })
      .catch(() => {});
  }

  function init() {
    [
      ['ensureAutoShell', ensureAutoShell],
      ['ensureAutoFooter', ensureAutoFooter],
      ['ensureGlobalEnhancements', ensureGlobalEnhancements],
      ['applySettings', applySettings],
      ['syncBrandLogoMarks', syncBrandLogoMarks],
      ['renderControls', renderControls],
      ['renderAuth', renderAuth],
      ['renderNav', renderNav],
      ['hydrateHeaderNavFromApi', hydrateHeaderNavFromApi],
      ['ensureAdminLink', ensureAdminLink],
      ['updateSavedCountBadge', updateSavedCountBadge],
      ['syncAuthSession', syncAuthSession],
      ['hydratePublicAdSlots', hydratePublicAdSlots]
    ].forEach(([name, fn]) => {
      try { fn(); } catch (err) { console.error('[CSO SharedHeader] ' + name + ' failed:', err); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('cso:admin-session-cleared', () => {
    try { renderAuth(); } catch (_) {}
  });
})();

/* v26: reveal the stealth Admin Portal link only when a staff session flag exists (validated once against the server). */
(function csoRevealAdminLink(){
  function apply(){
    var links=document.querySelectorAll('.top .adm.cso-adm-stealth');
    if(!links.length)return;
    var flag=false;
    try{flag=localStorage.getItem('cso_admin_active')==='1'}catch(_){}
    links.forEach(function(a){a.classList.toggle('is-admin-visible',flag)});
    if(!flag||window.__csoAdminChecked)return;
    window.__csoAdminChecked=true;
    fetch('/api/admin/session',{credentials:'same-origin'}).then(function(r){
      if(r.status===401||r.status===403){try{localStorage.removeItem('cso_admin_active')}catch(_){}links.forEach(function(a){a.classList.remove('is-admin-visible')});try{window.dispatchEvent(new Event('cso:admin-session-cleared'))}catch(_){}}
    }).catch(function(){});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
  window.addEventListener('storage',function(e){if(e.key==='cso_admin_active')apply()});
})();

/**
 * Common Sense Odisha — Shared Segmented Hub Workspace Tabs (v462)
 * Declaratively organizes heavy calculators & utility widgets inside accessible
 * ARIA tablists (role="tablist", role="tab", aria-selected, role="tabpanel") on
 * /schemes/, /exams/, /results/, and /study-library/ with ArrowLeft/ArrowRight/
 * Home/End keyboard navigation, localStorage persistence, hash deep-linking,
 * bilingual EN / ଓଡ଼ିଆ support, and 'Show All Expanded' mode.
 * Strict CSP-compliant: DOM APIs only, zero unsafe HTML sinks, zero inline style mutations.
 */
(function (rootFactory) {
  var api = rootFactory(
    typeof window !== 'undefined' ? window : globalThis,
    typeof document !== 'undefined' ? document : null
  );
  if (typeof window !== 'undefined') window.CSOHubWorkspaceTabs = api;
  if (typeof globalThis !== 'undefined') globalThis.CSOHubWorkspaceTabs = api;
})(function (win, doc) {
  'use strict';

  var VERSION = 'v462';

  function getLang() {
    if (!doc || !doc.documentElement) return 'en';
    var l = doc.documentElement.getAttribute('data-cso-lang') || doc.documentElement.getAttribute('lang') || 'en';
    return String(l).toLowerCase().indexOf('or') === 0 ? 'or' : 'en';
  }

  function mountWorkspace(container) {
    if (!doc || !container || container._csoHubWorkspaceTabs) return null;
    var tabBtns = Array.prototype.slice.call(container.querySelectorAll('[role="tab"][data-hwt-tab]'));
    var panels = Array.prototype.slice.call(container.querySelectorAll('[role="tabpanel"][data-hwt-panel]'));
    if (!tabBtns.length || !panels.length) return null;

    var expandBtn = container.querySelector('[data-hwt-expand-all]');
    var storeKey = container.getAttribute('data-cso-hwt-store') || '';

    function resolveKey(raw) {
      var k = String(raw || '').trim().toLowerCase().replace(/^#/, '');
      if (!k) return '';
      for (var i = 0; i < tabBtns.length; i += 1) {
        var btn = tabBtns[i];
        var key = String(btn.getAttribute('data-hwt-tab') || '').toLowerCase();
        var aliases = String(btn.getAttribute('data-hwt-aliases') || '')
          .toLowerCase()
          .split(',')
          .map(function (s) { return s.trim(); })
          .filter(Boolean);
        var panelId = String(btn.getAttribute('aria-controls') || '').toLowerCase();
        if (k === key || k === panelId || k === String(btn.id || '').toLowerCase() || aliases.indexOf(k) !== -1) {
          return btn.getAttribute('data-hwt-tab');
        }
      }
      return '';
    }

    function loadSaved() {
      if (!storeKey) return tabBtns[0].getAttribute('data-hwt-tab');
      try {
        var saved = win.localStorage && win.localStorage.getItem(storeKey);
        return resolveKey(saved) || tabBtns[0].getAttribute('data-hwt-tab');
      } catch (_) {
        return tabBtns[0].getAttribute('data-hwt-tab');
      }
    }

    function saveTab(key) {
      if (!storeKey) return;
      try {
        if (win.localStorage) win.localStorage.setItem(storeKey, String(key));
      } catch (_) {}
    }

    var hashMatch = resolveKey(win.location && win.location.hash);
    var isSchemeDetail = container.id === 'cso-schemes-workspace-tabs' && (
      (doc.body && doc.body.getAttribute('data-cso-scheme-detail') === '1') ||
      (win.location && /[?&](?:slug|preview_token)=/i.test(String(win.location.search || ''))) ||
      (win.location && /^\/schemes\/(?!index\.html$)[^/?#]+/i.test(String(win.location.pathname || '')))
    );
    var state = {
      activeKey: isSchemeDetail ? (resolveKey('directory') || loadSaved()) : (hashMatch || loadSaved()),
      expandAll: false,
      lang: getLang()
    };

    function localize() {
      var isOr = state.lang === 'or';
      container.querySelectorAll('[data-en]').forEach(function (n) {
        var txt = isOr ? n.getAttribute('data-or') : n.getAttribute('data-en');
        if (txt) n.textContent = txt;
      });
      if (expandBtn) {
        expandBtn.textContent = state.expandAll
          ? (isOr ? '⤡ ଟ୍ୟାବ୍ ଭ୍ୟୁକୁ ଫେରନ୍ତୁ' : '⤡ Collapse to Tabs')
          : (isOr ? '⤢ ସବୁ ଖୋଲି ଦେଖାନ୍ତୁ' : '⤢ Show All Expanded');
      }
    }

    function applyState() {
      container.setAttribute('data-cso-expand-all', state.expandAll ? '1' : '0');
      tabBtns.forEach(function (btn) {
        var k = btn.getAttribute('data-hwt-tab');
        var isActive = (k === state.activeKey);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
        btn.classList.toggle('is-active', isActive);
      });
      panels.forEach(function (panel) {
        var k = panel.getAttribute('data-hwt-panel');
        var visible = state.expandAll || (k === state.activeKey);
        panel.hidden = !visible;
        panel.classList.toggle('is-active', visible);
      });
      if (expandBtn) {
        expandBtn.setAttribute('aria-pressed', state.expandAll ? 'true' : 'false');
        expandBtn.classList.toggle('is-active', state.expandAll);
      }
      localize();
    }

    function activateTab(key, opts) {
      var resolved = resolveKey(key);
      if (!resolved) return false;
      state.activeKey = resolved;
      if (opts && opts.collapseAll) state.expandAll = false;
      saveTab(resolved);
      applyState();
      if (opts && opts.focus) {
        var target = tabBtns.find(function (b) { return b.getAttribute('data-hwt-tab') === resolved; });
        if (target && typeof target.focus === 'function') target.focus();
      }
      if (opts && opts.scroll && typeof container.scrollIntoView === 'function') {
        try { container.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) { container.scrollIntoView(); }
      }
      return true;
    }

    function toggleExpandAll(force) {
      state.expandAll = typeof force === 'boolean' ? force : !state.expandAll;
      applyState();
      return state.expandAll;
    }

    tabBtns.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        state.expandAll = false;
        activateTab(btn.getAttribute('data-hwt-tab'));
      });
      btn.addEventListener('keydown', function (ev) {
        if (!ev) return;
        var nextIdx = -1;
        if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabBtns.length;
        else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        else if (ev.key === 'Home') nextIdx = 0;
        else if (ev.key === 'End') nextIdx = tabBtns.length - 1;
        if (nextIdx !== -1) {
          ev.preventDefault();
          state.expandAll = false;
          activateTab(tabBtns[nextIdx].getAttribute('data-hwt-tab'), { focus: true });
        }
      });
    });

    if (expandBtn) {
      expandBtn.addEventListener('click', function () {
        toggleExpandAll();
      });
    }

    if (typeof win.addEventListener === 'function') {
      win.addEventListener('hashchange', function () {
        var hk = resolveKey(win.location && win.location.hash);
        if (hk) activateTab(hk, { collapseAll: true });
      });
      win.addEventListener('cso:lang-change', function (ev) {
        var l = ev && ev.detail && ev.detail.lang;
        if (l === 'or' || l === 'en') {
          state.lang = l;
          localize();
        }
      });
    }

    applyState();

    var controller = {
      activateTab: activateTab,
      toggleExpandAll: toggleExpandAll,
      getState: function () { return Object.assign({}, state); }
    };
    container._csoHubWorkspaceTabs = controller;
    return controller;
  }

  function autoMount() {
    if (!doc) return [];
    var roots = Array.prototype.slice.call(doc.querySelectorAll('.cso-hwt[data-cso-hwt-store]'));
    return roots.map(mountWorkspace).filter(Boolean);
  }

  if (doc) {
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', autoMount);
    } else {
      autoMount();
    }
  }

  return {
    version: VERSION,
    VERSION: VERSION,
    mountWorkspace: mountWorkspace,
    autoMount: autoMount
  };
});

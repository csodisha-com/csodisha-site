/**
 * Common Sense Odisha — Consolidated 3-Group Admin Navigation Rail, Single-Active-View Router,
 * Unified 8-Folder Website Content Explorer, PDF-to-Post Studio & Full-Site D1 Sync UI (v463)
 * Strict CSP-compliant: DOM APIs only, zero unsafe HTML sinks, zero inline style mutations.
 */
(function (rootFactory) {
  var api = rootFactory(
    typeof window !== 'undefined' ? window : globalThis,
    typeof document !== 'undefined' ? document : null
  );
  if (typeof window !== 'undefined') window.CSOAdminFullSiteSync = api;
  if (typeof globalThis !== 'undefined') globalThis.CSOAdminFullSiteSync = api;
})(function (win, doc) {
  'use strict';

  var VERSION = 'v463';
  var ROOT_ID = 'cso-full-site-sync-root';
  var BROADCAST_ROOT_ID = 'cso-broadcast-studio-root';
  var WORKSPACE_ROOT_ID = 'workspaceRoot';
  var SIDEBAR_MOUNT_ID = 'csoUnifiedContentFoldersNav';
  var PDF_TO_POST_CARD_ID = 'cso-pdf-to-post-card';

  var ODISHA_DISTRICTS = [
    'All Odisha', 'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh',
    'Cuttack', 'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur',
    'Jajpur', 'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar',
    'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh',
    'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];

  var DEFAULT_FOLDERS = [
    { key: 'homepage-ticker', num: '01', icon: '🏠', short_label: 'Homepage & Ticker', title_en: 'Homepage & Live Ticker', public_url: '/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-web-studio', label: 'Open Homepage Studio' } },
    { key: 'jobs-recruitment', num: '02', icon: '💼', short_label: 'Jobs', title_en: 'Jobs & Recruitment (/jobs/)', public_url: '/jobs/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-jobs-careers', label: 'Open Jobs Studio' } },
    { key: 'exams-admit-syllabus', num: '03', icon: '🪪', short_label: 'Exams & Syllabus', title_en: 'Exams, Admit Cards & Syllabus (/exams/)', public_url: '/exams/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-study-library', label: 'Open Exam & Syllabus Studio' } },
    { key: 'results-cutoffs-admissions', num: '04', icon: '🏆', short_label: 'Results & Admissions', title_en: 'Results, Cut-Offs & Admissions (/results/)', public_url: '/results/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-informative-guides', label: 'Open Results & Admissions' } },
    { key: 'schemes-scholarships', num: '05', icon: '🏛️', short_label: 'Schemes & Scholarships', title_en: 'Schemes & Scholarships (/schemes/)', public_url: '/schemes/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-schemes-benefits', label: 'Open Schemes Studio' } },
    { key: 'ca-updates-study', num: '06', icon: '📰', short_label: 'Current Affairs & Library', title_en: 'Current Affairs, Updates & Study Library', public_url: '/updates/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-informative-guides', label: 'Open Editorial Hub' } },
    { key: 'careers-odisha-atlas', num: '07', icon: '🧭', short_label: 'Careers & Odisha Atlas', title_en: 'Career Roadmaps & Odisha Special Atlas', public_url: '/careers/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-careers-studio', label: 'Open Careers & Odisha Atlas' } },
    { key: 'community-feedback', num: '08', icon: '👥', short_label: 'Community & Feedback', title_en: 'Community, Feedback & Submissions', public_url: '/community/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-community', label: 'Open Community Studio' } }
  ];

  var SHORT_LABEL_MAP = {};
  DEFAULT_FOLDERS.forEach(function (df) { SHORT_LABEL_MAP[df.key] = df.short_label; });

  var state = {
    isOpen: false,
    viewMode: 'workspace', // 'workspace' | 'folder' | 'sync' | 'pdf-to-post' | 'broadcast'
    activeRailKey: 'overview',
    railSearchQuery: '',
    loading: false,
    syncing: false,
    purging: false,
    activeFolderKey: 'homepage-ticker',
    filterMode: 'all',
    searchQuery: '',
    statusMsg: '',
    folders: DEFAULT_FOLDERS.slice(),
    summary: { folder_count: 8, total_items: 0, total_unsynced_static: 0 },
    deadlinesHealth: null,
    pdfToPostOpen: false,
    pdfExtracting: false,
    pdfPublishing: false,
    pdfStatus: '',
    pdfPublishedUrl: '',
    pdfUrlInput: '',
    pdfRawText: '',
    pdfDraft: null
  };

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null && text !== '') n.textContent = String(text);
    return n;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function getActiveFolder() {
    for (var i = 0; i < state.folders.length; i += 1) {
      if (state.folders[i].key === state.activeFolderKey) return state.folders[i];
    }
    return state.folders[0] || DEFAULT_FOLDERS[0];
  }

  function closeMobileDrawerIfNeeded() {
    if (!doc || !win || typeof win.innerWidth !== 'number' || win.innerWidth > 899) return;
    var sb = doc.getElementById('sidebarConsole');
    var bd = doc.getElementById('mobileDrawerBackdrop');
    var tb = doc.getElementById('btnToggleSidebar');
    if (sb && sb.classList) sb.classList.remove('is-open');
    if (bd) bd.hidden = true;
    if (tb && tb.setAttribute) tb.setAttribute('aria-expanded', 'false');
  }

  function setSubheader(folderLabel, moduleLabel, pillText) {
    if (!doc) return;
    var bf = doc.getElementById('breadcrumbFolder');
    var bm = doc.getElementById('breadcrumbModule');
    var ht = doc.getElementById('activeModuleTitleText');
    var hp = doc.getElementById('activeModuleIdPill');
    var ha = doc.getElementById('moduleHeaderActions');
    if (bf && folderLabel) bf.textContent = folderLabel;
    if (bm && moduleLabel) bm.textContent = moduleLabel;
    if (ht && moduleLabel) ht.textContent = moduleLabel;
    if (hp && pillText) hp.textContent = pillText;
    if (ha) clear(ha);
  }

  // Strict Single-Active-View Panel Gate: exactly ONE .adm-view-panel is visible at any time.
  function activatePanel(panel) {
    if (!doc) return;
    var ws = doc.getElementById(WORKSPACE_ROOT_ID);
    var fss = doc.getElementById(ROOT_ID);
    var bc = doc.getElementById(BROADCAST_ROOT_ID);
    var panels = [
      { key: 'workspace', el: ws },
      { key: 'sync', el: fss },
      { key: 'broadcast', el: bc }
    ];
    panels.forEach(function (p) {
      if (!p.el) return;
      var active = p.key === panel;
      p.el.hidden = !active;
      if (p.el.classList) {
        if (active) p.el.classList.add('is-active');
        else p.el.classList.remove('is-active');
      }
    });
  }

  function syncRailActive(railKey) {
    if (railKey) state.activeRailKey = railKey;
    renderSidebarTree();
  }

  function jumpToStudioFolder(folderId) {
    state.isOpen = false;
    state.viewMode = 'workspace';
    state.activeRailKey = '';
    activatePanel('workspace');
    renderSidebarTree();

    if (!doc) return;
    var mapBtnId = {
      'folder-careers-studio': 'navTabCareers',
      'folder-informative-guides': 'navTabInformativeGuides',
      'folder-candidate-hub': 'navTabCandidateHub',
      'folder-web-studio': 'navTabWebStudio',
      'folder-file-manager': 'navTabFileManager',
      'folder-system-ops': 'navTabSystemOps'
    };
    var targetBtnId = mapBtnId[folderId];
    if (targetBtnId) {
      var btn = doc.getElementById(targetBtnId);
      if (btn && typeof btn.click === 'function') {
        btn.click();
        return;
      }
    }
    var titleMap = {
      'folder-jobs-careers': 'Jobs',
      'folder-schemes-benefits': 'Schemes & Benefits',
      'folder-study-library': 'Study Library',
      'folder-community': 'Community'
    };
    var wantTitle = titleMap[folderId];
    if (wantTitle && doc.querySelectorAll) {
      var navBtns = doc.querySelectorAll('#accordionNav .cso-nav-folder-btn');
      for (var i = 0; i < navBtns.length; i += 1) {
        if ((navBtns[i].textContent || '').indexOf(wantTitle) !== -1) {
          navBtns[i].click();
          return;
        }
      }
    }
    try {
      win.location.hash = '#' + folderId;
    } catch (_) {}
  }

  function openCommandView(viewKey) {
    var key = viewKey || 'overview';
    state.isOpen = false;
    state.viewMode = 'workspace';
    state.activeRailKey = key;
    activatePanel('workspace');
    renderSidebarTree();
    closeMobileDrawerIfNeeded();

    var tabMap = { overview: 'overview', analytics: 'analytics', 'system-health': 'system' };
    var tabKey = tabMap[key] || 'overview';
    if (win.CSOCommandSuite && typeof win.CSOCommandSuite.setTab === 'function') {
      win.CSOCommandSuite.setTab(tabKey);
    } else if (win.CSOStudio && typeof win.CSOStudio.selectModule === 'function') {
      win.CSOStudio.selectModule('folder-command-overview', 'module-command-overview');
    }
  }

  function openExplorer(folderKey, modeOverride) {
    if (folderKey) state.activeFolderKey = folderKey;
    state.isOpen = true;
    var mode = modeOverride || 'folder';
    state.viewMode = mode;
    if (mode === 'pdf-to-post') {
      state.pdfToPostOpen = true;
      state.activeRailKey = 'pdf-to-post';
      setSubheader('Publishing & Utilities', 'PDF-to-Post Generator', 'Bilingual Auto-Extract · D1');
    } else if (mode === 'sync') {
      state.activeRailKey = 'full-site-sync';
      setSubheader('Publishing & Utilities', 'Full-Site Sync & Edge Cache', '8 Synced Folders · Live D1');
    } else {
      var af = getActiveFolder();
      state.activeRailKey = 'folder:' + af.key;
      setSubheader('Website Content', SHORT_LABEL_MAP[af.key] || af.title_en, af.public_url + ' · Live D1');
    }
    activatePanel('sync');
    renderSidebarTree();
    renderExplorer();
    closeMobileDrawerIfNeeded();
    if (!state.summary.total_items && !state.loading) {
      fetchOverview();
    }
  }

  function openPdfToPost() {
    openExplorer('jobs-recruitment', 'pdf-to-post');
  }

  function openSyncOverview() {
    openExplorer(state.activeFolderKey, 'sync');
  }

  function openBroadcastStudio() {
    state.isOpen = false;
    state.viewMode = 'broadcast';
    state.activeRailKey = 'broadcast';
    setSubheader('Publishing & Utilities', 'QR & Alert Studio', 'WhatsApp · Telegram · QR Poster');
    activatePanel('broadcast');
    renderSidebarTree();
    closeMobileDrawerIfNeeded();
  }

  function closeExplorer() {
    state.isOpen = false;
    state.viewMode = 'workspace';
    activatePanel('workspace');
    renderSidebarTree();
  }

  function updateTopbarBadge() {
    if (!doc) return;
    var pill = doc.getElementById('syncTotalBadge');
    if (!pill) return;
    var unsynced = Number((state.summary && state.summary.total_unsynced_static) || 0);
    var total = Number((state.summary && state.summary.total_items) || 0);
    pill.textContent = unsynced > 0 ? ('+' + unsynced) : String(total || 8);
  }

  function makeRailBtn(opts) {
    var isAct = state.activeRailKey === opts.railKey;
    var b = el('button', 'cso-rail-btn' + (isAct ? ' is-active' : ''));
    b.type = 'button';
    if (opts.admView) b.setAttribute('data-adm-view', opts.admView);
    if (opts.contentFolder) b.setAttribute('data-content-folder', opts.contentFolder);
    if (isAct) b.setAttribute('aria-current', 'page');
    b.title = opts.title || opts.label;

    var left = el('span', 'cso-rail-btn-left');
    left.appendChild(el('span', '', opts.icon));
    left.appendChild(el('span', 'cso-rail-btn-label', opts.label));
    b.appendChild(left);

    if (opts.badge !== undefined && opts.badge !== null && opts.badge !== '') {
      b.appendChild(el('span', 'cso-rail-badge cso-tabular', String(opts.badge)));
    }
    if (typeof opts.onClick === 'function') {
      b.addEventListener('click', opts.onClick);
    }
    return b;
  }

  function filterMatches(haystack) {
    var q = String(state.railSearchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return String(haystack || '').toLowerCase().indexOf(q) !== -1;
  }

  function renderSidebarTree() {
    if (!doc) return;
    var nav = doc.getElementById(SIDEBAR_MOUNT_ID);
    if (!nav) return;
    clear(nav);

    // GROUP 1: Command Center
    var g1 = el('section', 'cso-rail-group');
    g1.setAttribute('data-rail-group', 'command-center');
    g1.setAttribute('aria-label', 'Command Center');
    var g1Head = el('div', 'cso-rail-group-head');
    g1Head.appendChild(el('span', 'cso-rail-group-title', 'Command Center'));
    g1.appendChild(g1Head);

    var cmdItems = [
      { railKey: 'overview', admView: 'overview', icon: '📊', label: 'Overview', kw: 'command overview kpi dashboard home radars pipeline' },
      { railKey: 'analytics', admView: 'analytics', icon: '📈', label: 'Analytics & Traffic', kw: 'analytics traffic 14d trend charts donuts districts exams' },
      { railKey: 'system-health', admView: 'system-health', icon: '🛡️', label: 'System Health & Audit', kw: 'system health audit ops sentinel diagnostics d1 r2 cache' }
    ];
    var g1Count = 0;
    cmdItems.forEach(function (ci) {
      if (!filterMatches(ci.label + ' ' + ci.kw)) return;
      g1Count += 1;
      g1.appendChild(makeRailBtn({
        railKey: ci.railKey,
        admView: ci.admView,
        icon: ci.icon,
        label: ci.label,
        onClick: function () { openCommandView(ci.railKey); }
      }));
    });
    g1.hidden = g1Count === 0;
    nav.appendChild(g1);

    // GROUP 2: Website Content (8 Synced Folders with Live D1 Counts)
    var g2 = el('section', 'cso-rail-group');
    g2.setAttribute('data-rail-group', 'website-content');
    g2.setAttribute('aria-label', 'Website Content');
    var g2Head = el('div', 'cso-rail-group-head');
    g2Head.appendChild(el('span', 'cso-rail-group-title', 'Website Content (8)'));

    var syncMini = el('button', 'cso-rail-sync-btn', state.syncing ? 'Syncing…' : '⟳ Sync');
    syncMini.type = 'button';
    syncMini.title = 'Idempotently sync & merge all website content into D1';
    syncMini.addEventListener('click', function () {
      openSyncOverview();
      triggerSync('all');
    });
    g2Head.appendChild(syncMini);
    g2.appendChild(g2Head);

    var g2Count = 0;
    state.folders.forEach(function (f) {
      var shortLbl = SHORT_LABEL_MAP[f.key] || f.title_en.replace(/\s*\(\/.*\)$/, '');
      if (!filterMatches(shortLbl + ' ' + f.title_en + ' ' + f.public_url + ' ' + f.key)) return;
      g2Count += 1;
      var countTxt = f.unsynced_static_count > 0
        ? (f.total_count + '+' + f.unsynced_static_count)
        : String(f.total_count || 0);
      g2.appendChild(makeRailBtn({
        railKey: 'folder:' + f.key,
        contentFolder: f.key,
        icon: f.icon,
        label: shortLbl,
        title: f.title_en + ' (' + f.public_url + ')',
        badge: countTxt,
        onClick: function () { openExplorer(f.key, 'folder'); }
      }));
    });
    g2.hidden = g2Count === 0;
    nav.appendChild(g2);

    // GROUP 3: Publishing & Utilities
    var g3 = el('section', 'cso-rail-group');
    g3.setAttribute('data-rail-group', 'publishing-utilities');
    g3.setAttribute('aria-label', 'Publishing and Utilities');
    var g3Head = el('div', 'cso-rail-group-head');
    g3Head.appendChild(el('span', 'cso-rail-group-title', 'Publishing & Utilities'));
    g3.appendChild(g3Head);

    var unsyncedTotal = Number((state.summary && state.summary.total_unsynced_static) || 0);
    var utilItems = [
      { railKey: 'pdf-to-post', admView: 'pdf-to-post', icon: '📄', label: 'PDF-to-Post Generator', kw: 'pdf post draft extract recruitment notice bilingual', badge: 'AI', onClick: openPdfToPost },
      { railKey: 'broadcast', admView: 'broadcast', icon: '📲', label: 'QR & Alert Studio', kw: 'qr flyer poster whatsapp telegram weekly digest alert broadcast', badge: 'QR', onClick: openBroadcastStudio },
      { railKey: 'full-site-sync', admView: 'full-site-sync', icon: '🔄', label: 'Full-Site Sync & Edge Cache', kw: 'full site sync edge cache purge d1 8 folders', badge: unsyncedTotal > 0 ? ('+' + unsyncedTotal) : String(state.summary.total_items || 8), onClick: openSyncOverview }
    ];
    var g3Count = 0;
    utilItems.forEach(function (ui) {
      if (!filterMatches(ui.label + ' ' + ui.kw)) return;
      g3Count += 1;
      g3.appendChild(makeRailBtn({
        railKey: ui.railKey,
        admView: ui.admView,
        icon: ui.icon,
        label: ui.label,
        badge: ui.badge,
        onClick: ui.onClick
      }));
    });
    g3.hidden = g3Count === 0;
    nav.appendChild(g3);
  }

  function filterSidebarRail(q) {
    state.railSearchQuery = String(q || '');
    renderSidebarTree();
  }

  function matchesItemFilter(it) {
    if (state.filterMode === 'published' && !it.is_published) return false;
    if (state.filterMode === 'draft' && it.is_published) return false;
    if (state.filterMode === 'featured' && !it.is_featured) return false;
    if (state.searchQuery) {
      var q = state.searchQuery.toLowerCase();
      var hay = [it.title_en, it.title_or, it.slug, it.table, it.badge].join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function quickPatchItem(item, patch, onDone) {
    if (!win.fetch) return;
    var payload = Object.assign({ table: item.table, id: item.id }, patch);
    win.fetch('/api/admin/content-sync/item', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.ok && res.data && res.data.ok) {
          state.statusMsg = '✓ Saved to D1 & purged public edge caches (' + (res.data.live_url || item.live_url) + ')';
          fetchOverview();
          if (typeof onDone === 'function') onDone();
        } else {
          state.statusMsg = '⚠ Update failed — verify Admin Studio session.';
          renderExplorer();
        }
      })
      .catch(function () {
        state.statusMsg = '⚠ Network error while saving item.';
        renderExplorer();
      });
  }

  function purgeEdgeCachesNow() {
    if (!win.fetch || state.purging) return Promise.resolve(null);
    state.purging = true;
    state.statusMsg = '⚡ Purging all public Cloudflare Edge caches…';
    renderExplorer();
    return win.fetch('/api/admin/purge-caches', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: '{}'
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        state.purging = false;
        state.statusMsg = res.ok
          ? '✅ All public edge caches purged — live pages will reflect latest D1 records immediately.'
          : '⚠ Edge cache purge failed — verify Admin Studio session.';
        renderExplorer();
        return res.data;
      })
      .catch(function () {
        state.purging = false;
        state.statusMsg = '⚠ Network error during edge cache purge.';
        renderExplorer();
        return null;
      });
  }

  function buildItemCard(it) {
    var card = el('article', 'adm-card cso-fss-item-card');
    var mainRow = el('div', 'cso-fss-item-main');

    var copy = el('div', 'cso-fss-item-copy');
    var meta = el('div', 'cso-fss-item-meta');
    meta.appendChild(el('span', 'cso-fss-pill ' + (it.is_published ? 'cso-fss-pill--live' : 'cso-fss-pill--warn'), it.is_published ? '● Published' : '○ Draft / Open'));
    meta.appendChild(el('span', 'cso-fss-pill', it.table));
    if (it.badge) meta.appendChild(el('span', 'cso-fss-pill', it.badge));
    if (it.is_featured) meta.appendChild(el('span', 'cso-fss-pill cso-fss-pill--live', '★ Pinned'));
    copy.appendChild(meta);

    copy.appendChild(el('h3', 'cso-fss-item-title', it.title_en || it.slug));
    if (it.title_or) copy.appendChild(el('p', 'cso-fss-item-title-or', it.title_or));
    mainRow.appendChild(copy);

    var editDrawer = el('div', 'cso-fss-edit-drawer');
    editDrawer.hidden = true;

    var actions = el('div', 'cso-fss-item-actions');

    var viewLive = el('a', 'cso-fss-btn cso-fss-btn--xs', 'View Live ↗');
    viewLive.href = it.live_url || '/';
    viewLive.target = '_blank';
    viewLive.rel = 'noopener noreferrer';
    actions.appendChild(viewLive);

    if (it.studio_folder) {
      var studioBtn = el('button', 'cso-fss-btn cso-fss-btn--xs', 'Open Studio →');
      studioBtn.type = 'button';
      studioBtn.addEventListener('click', function () {
        jumpToStudioFolder(it.studio_folder);
      });
      actions.appendChild(studioBtn);
    }

    var togglePubBtn = el('button', 'cso-fss-btn cso-fss-btn--xs', it.is_published ? 'Unpublish' : 'Publish');
    togglePubBtn.type = 'button';
    togglePubBtn.addEventListener('click', function () {
      quickPatchItem(it, { is_published: !it.is_published });
    });
    actions.appendChild(togglePubBtn);

    if (it.table !== 'homepage_blocks' && it.table !== 'cso_current_affairs' && it.table !== 'support_tickets') {
      var pinBtn = el('button', 'cso-fss-btn cso-fss-btn--xs', it.is_featured ? '★ Unpin' : '☆ Pin');
      pinBtn.type = 'button';
      pinBtn.addEventListener('click', function () {
        quickPatchItem(it, { is_featured: !it.is_featured });
      });
      actions.appendChild(pinBtn);
    }

    if (it.table !== 'support_tickets' && it.table !== 'community_posts') {
      var quickEditBtn = el('button', 'cso-fss-btn cso-fss-btn--xs', '✎ Quick Edit');
      quickEditBtn.type = 'button';
      quickEditBtn.addEventListener('click', function () {
        editDrawer.hidden = !editDrawer.hidden;
      });
      actions.appendChild(quickEditBtn);
    }

    mainRow.appendChild(actions);
    card.appendChild(mainRow);

    // Inline Bilingual Quick-Edit Drawer
    var enField = el('div', 'cso-fss-field');
    enField.appendChild(el('label', 'cso-fss-label', 'Title (English)'));
    var enInp = el('input', 'cso-fss-input');
    enInp.type = 'text';
    enInp.value = it.title_en || '';
    enField.appendChild(enInp);
    editDrawer.appendChild(enField);

    var orField = el('div', 'cso-fss-field');
    orField.appendChild(el('label', 'cso-fss-label', 'Title (ଓଡ଼ିଆ)'));
    var orInp = el('input', 'cso-fss-input');
    orInp.type = 'text';
    orInp.value = it.title_or || '';
    orField.appendChild(orInp);
    editDrawer.appendChild(orField);

    var saveWrap = el('div', 'cso-fss-item-actions');
    var saveBtn = el('button', 'cso-fss-btn cso-fss-btn--xs cso-fss-btn--primary', 'Save & Purge Cache');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      quickPatchItem(it, { title_en: enInp.value, title_or: orInp.value }, function () {
        editDrawer.hidden = true;
      });
    });
    saveWrap.appendChild(saveBtn);
    editDrawer.appendChild(saveWrap);

    card.appendChild(editDrawer);
    return card;
  }

  function buildDeadlinesHealthCard() {
    if (!state.deadlinesHealth) return null;
    var dh = state.deadlinesHealth;
    var healthCard = el('div', 'adm-card cso-fss-health-card');
    var hLeft = el('div');
    hLeft.appendChild(el('strong', '', '⏱️ Active Deadlines & Expiring Notices Health (' + dh.today_ist + ' IST)'));
    var kpis = el('div', 'cso-fss-health-kpis cso-tabular');
    kpis.appendChild(el('span', 'cso-fss-pill cso-fss-pill--live', dh.active_deadlines_count + ' Active Deadlines'));
    kpis.appendChild(el('span', 'cso-fss-pill cso-fss-pill--warn', dh.closing_within_7d_count + ' Closing ≤ 7 Days'));
    kpis.appendChild(el('span', 'cso-fss-pill', dh.past_deadline_open_count + ' Past-Deadline Open'));
    healthCard.appendChild(hLeft);
    healthCard.appendChild(kpis);
    return healthCard;
  }

  function renderExplorer() {
    if (!doc) return;
    var root = doc.getElementById(ROOT_ID);
    if (!root) return;
    clear(root);

    var activeFolder = getActiveFolder();

    // Dedicated Mode A: One-Click PDF-to-Post Draft Generator (Clean, Zero Clutter)
    if (state.viewMode === 'pdf-to-post') {
      var ptpHero = el('div', 'adm-card cso-fss-hero');
      var ptpCopy = el('div');
      ptpCopy.appendChild(el('div', 'cso-fss-eyebrow', '⚡ PUBLISHING & UTILITIES · PDF-TO-POST STUDIO (v463)'));
      ptpCopy.appendChild(el('h2', 'cso-fss-title', 'One-Click PDF-to-Post Bilingual Recruitment Publisher'));
      ptpCopy.appendChild(el('p', 'cso-fss-sub', 'Auto-extract official notification PDFs into structured EN + ଓଡ଼ିଆ recruitment drafts with 30-district detection and 1-click D1 publish + cache purge.'));
      ptpHero.appendChild(ptpCopy);
      var ptpActs = el('div', 'cso-fss-hero-actions');
      var toJobsBtn = el('button', 'cso-fss-btn', 'Open Jobs Studio →');
      toJobsBtn.type = 'button';
      toJobsBtn.addEventListener('click', function () { jumpToStudioFolder('folder-jobs-careers'); });
      ptpActs.appendChild(toJobsBtn);
      var ptpBack = el('button', 'cso-fss-btn', '← Back to Overview');
      ptpBack.type = 'button';
      ptpBack.addEventListener('click', function () { openCommandView('overview'); });
      ptpActs.appendChild(ptpBack);
      ptpHero.appendChild(ptpActs);
      root.appendChild(ptpHero);
      root.appendChild(buildPdfToPostCard());
      return;
    }

    // Dedicated Mode B: Full-Site Sync & Edge Cache Control Room
    if (state.viewMode === 'sync') {
      var syncHero = el('div', 'adm-card cso-fss-hero');
      var copy = el('div');
      copy.appendChild(el('div', 'cso-fss-eyebrow', '🌐 FULL-SITE D1 SYNC & EDGE CACHE CONTROL ROOM (v463)'));
      copy.appendChild(el('h2', 'cso-fss-title', 'Sync All 8 Website Content Folders & Purge Edge Cache'));
      copy.appendChild(el('p', 'cso-fss-sub', 'Idempotently merges static Career Roadmaps (18), Odisha Special Atlas/GK, Exam Tracks, Results/Admissions, and Schemes/Scholarships into live Cloudflare D1 with 1-click Edge Cache invalidation.'));
      syncHero.appendChild(copy);

      var heroActs = el('div', 'cso-fss-hero-actions');
      var syncAllBtn = el('button', 'cso-fss-btn cso-fss-btn--primary', state.syncing ? '⟳ Syncing Website Content…' : '⟳ Sync Website Content to Admin');
      syncAllBtn.type = 'button';
      syncAllBtn.id = 'btnRunFullSiteSync';
      syncAllBtn.disabled = state.syncing;
      syncAllBtn.addEventListener('click', function () { triggerSync('all'); });
      heroActs.appendChild(syncAllBtn);

      var purgeBtn = el('button', 'cso-fss-btn', state.purging ? '⚡ Purging Edge Cache…' : '⚡ Purge All Public Edge Caches');
      purgeBtn.type = 'button';
      purgeBtn.disabled = state.purging;
      purgeBtn.addEventListener('click', purgeEdgeCachesNow);
      heroActs.appendChild(purgeBtn);

      var backBtn = el('button', 'cso-fss-btn', '← Back to Overview');
      backBtn.type = 'button';
      backBtn.addEventListener('click', function () { openCommandView('overview'); });
      heroActs.appendChild(backBtn);

      syncHero.appendChild(heroActs);
      root.appendChild(syncHero);

      var statusBanner = el('div', 'cso-fss-status-banner', state.statusMsg);
      statusBanner.setAttribute('role', 'status');
      statusBanner.hidden = !state.statusMsg;
      root.appendChild(statusBanner);

      var healthCard = buildDeadlinesHealthCard();
      if (healthCard) root.appendChild(healthCard);

      var grid = el('div', 'cso-fss-folders-grid');
      grid.setAttribute('role', 'tablist');
      grid.setAttribute('aria-label', '8 Website Content Folders');
      state.folders.forEach(function (f) {
        var isAct = f.key === activeFolder.key;
        var fCard = el('button', 'adm-card cso-fss-folder-card' + (isAct ? ' is-active' : ''));
        fCard.type = 'button';
        fCard.setAttribute('role', 'tab');
        fCard.setAttribute('aria-selected', isAct ? 'true' : 'false');
        fCard.setAttribute('data-fss-folder-tab', f.key);

        var top = el('div', 'cso-fss-folder-top');
        top.appendChild(el('span', 'cso-fss-folder-num cso-tabular', f.num + ' · ' + f.icon));
        var badges = el('span', 'cso-fss-folder-badges cso-tabular');
        badges.appendChild(el('span', 'cso-fss-pill cso-fss-pill--live', f.published_count + ' Live'));
        if (f.unsynced_static_count > 0) {
          badges.appendChild(el('span', 'cso-fss-pill cso-fss-pill--warn', '+' + f.unsynced_static_count + ' Unsynced'));
        }
        top.appendChild(badges);
        fCard.appendChild(top);

        fCard.appendChild(el('div', 'cso-fss-folder-name', f.title_en));
        if (f.description_en) fCard.appendChild(el('div', 'cso-fss-folder-desc', f.description_en));

        fCard.addEventListener('click', function () {
          openExplorer(f.key, 'folder');
        });
        grid.appendChild(fCard);
      });
      root.appendChild(grid);
      return;
    }

    // Dedicated Mode C: Focused Single Website Content Folder Explorer
    var hero = el('div', 'adm-card cso-fss-hero');
    var fCopy = el('div');
    fCopy.appendChild(el('div', 'cso-fss-eyebrow', activeFolder.num + ' · ' + activeFolder.icon + ' WEBSITE CONTENT FOLDER · LIVE D1'));
    fCopy.appendChild(el('h2', 'cso-fss-title', activeFolder.title_en));
    fCopy.appendChild(el('p', 'cso-fss-sub', activeFolder.description_en || 'Search, quick-edit, publish/unpublish, and jump straight into the full authoring studio or live public route.'));
    hero.appendChild(fCopy);

    var fActs = el('div', 'cso-fss-hero-actions');
    if (activeFolder.studio_target && activeFolder.studio_target.folderId) {
      var openStudioHero = el('button', 'cso-fss-btn cso-fss-btn--primary', activeFolder.studio_target.label + ' →');
      openStudioHero.type = 'button';
      openStudioHero.addEventListener('click', function () {
        jumpToStudioFolder(activeFolder.studio_target.folderId);
      });
      fActs.appendChild(openStudioHero);
    }

    if (activeFolder.key === 'jobs-recruitment') {
      var pdfLaunchBtn = el('button', 'cso-fss-btn', '📄 PDF-to-Post Draft Generator');
      pdfLaunchBtn.type = 'button';
      pdfLaunchBtn.id = 'btnTogglePdfToPostCard';
      pdfLaunchBtn.addEventListener('click', openPdfToPost);
      fActs.appendChild(pdfLaunchBtn);
    }

    var syncFolderBtn = el('button', 'cso-fss-btn', state.syncing ? '⟳ Syncing…' : '⟳ Sync Folder');
    syncFolderBtn.type = 'button';
    syncFolderBtn.id = 'btnRunFullSiteSync';
    syncFolderBtn.disabled = state.syncing;
    syncFolderBtn.addEventListener('click', function () { triggerSync(activeFolder.key); });
    fActs.appendChild(syncFolderBtn);

    var livePortalLink = el('a', 'cso-fss-btn', 'View ' + activeFolder.public_url + ' Live ↗');
    livePortalLink.href = activeFolder.public_url || '/';
    livePortalLink.target = '_blank';
    livePortalLink.rel = 'noopener noreferrer';
    fActs.appendChild(livePortalLink);

    hero.appendChild(fActs);
    root.appendChild(hero);

    var folderStatus = el('div', 'cso-fss-status-banner', state.statusMsg);
    folderStatus.setAttribute('role', 'status');
    folderStatus.hidden = !state.statusMsg;
    root.appendChild(folderStatus);

    if (activeFolder.key === 'homepage-ticker' || activeFolder.key === 'jobs-recruitment') {
      var dhCard = buildDeadlinesHealthCard();
      if (dhCard) root.appendChild(dhCard);
    }

    var toolbar = el('div', 'adm-card cso-fss-toolbar');
    var searchInp = el('input', 'cso-fss-search');
    searchInp.type = 'search';
    searchInp.placeholder = 'Search ' + activeFolder.title_en + ' by EN/ଓଡ଼ିଆ title, slug, D1 table or district…';
    searchInp.value = state.searchQuery;
    searchInp.addEventListener('input', function () {
      state.searchQuery = searchInp.value || '';
      renderItemsOnly(itemsWrap, activeFolder);
    });
    toolbar.appendChild(searchInp);

    var filterPills = el('div', 'cso-fss-filter-pills');
    [
      ['all', 'All (' + (activeFolder.items || []).length + ')'],
      ['published', 'Published (' + activeFolder.published_count + ')'],
      ['draft', 'Draft / Open'],
      ['featured', '★ Pinned']
    ].forEach(function (pair) {
      var fb = el('button', 'cso-fss-btn cso-fss-btn--xs' + (state.filterMode === pair[0] ? ' cso-fss-btn--primary' : ''), pair[1]);
      fb.type = 'button';
      fb.addEventListener('click', function () {
        state.filterMode = pair[0];
        renderExplorer();
      });
      filterPills.appendChild(fb);
    });
    toolbar.appendChild(filterPills);
    root.appendChild(toolbar);

    var itemsWrap = el('div', 'cso-fss-items-list');
    renderItemsOnly(itemsWrap, activeFolder);
    root.appendChild(itemsWrap);
  }

  function renderItemsOnly(container, activeFolder) {
    clear(container);
    var list = (activeFolder.items || []).filter(matchesItemFilter);
    if (!list.length) {
      var empty = el('div', 'adm-card cso-fss-item-card');
      empty.appendChild(el('strong', '', state.loading ? 'Loading live D1 records…' : 'No items match the current filter in ' + activeFolder.title_en + '.'));
      if (activeFolder.unsynced_static_count > 0) {
        var syncBtn = el('button', 'cso-fss-btn cso-fss-btn--primary', '⟳ Sync ' + activeFolder.unsynced_static_count + ' Built-In Items into D1 Now');
        syncBtn.type = 'button';
        syncBtn.addEventListener('click', function () { triggerSync(activeFolder.key); });
        empty.appendChild(syncBtn);
      }
      container.appendChild(empty);
      return;
    }
    list.forEach(function (it) {
      container.appendChild(buildItemCard(it));
    });
  }

  function applyOverviewPayload(data) {
    if (!data || !data.ok) return;
    if (Array.isArray(data.folders) && data.folders.length) state.folders = data.folders;
    if (data.summary) state.summary = data.summary;
    if (data.deadlines_health) state.deadlinesHealth = data.deadlines_health;
    updateTopbarBadge();
    renderSidebarTree();
    if (state.isOpen) renderExplorer();
  }

  function fetchOverview() {
    if (!win.fetch) return Promise.resolve(null);
    state.loading = true;
    return win.fetch('/api/admin/content-sync', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        state.loading = false;
        if (data && data.ok) applyOverviewPayload(data);
        return data;
      })
      .catch(function () {
        state.loading = false;
        return null;
      });
  }

  function triggerSync(folderKey) {
    if (!win.fetch || state.syncing) return Promise.resolve(null);
    state.syncing = true;
    state.statusMsg = '⟳ Syncing & merging static website content into Cloudflare D1…';
    renderSidebarTree();
    if (state.isOpen) renderExplorer();

    return win.fetch('/api/admin/content-sync', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify({ folder_key: folderKey || 'all' })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        state.syncing = false;
        if (res.ok && res.data && res.data.ok) {
          state.statusMsg = '✅ Sync complete: ' + res.data.inserted_total + ' new items merged into D1 (' + res.data.skipped_existing_total + ' existing preserved) · Edge caches purged!';
          if (res.data.overview) applyOverviewPayload(res.data.overview);
          else fetchOverview();
        } else {
          state.statusMsg = '⚠ Sync requires an active Admin Studio session.';
          renderSidebarTree();
          if (state.isOpen) renderExplorer();
        }
        return res.data;
      })
      .catch(function () {
        state.syncing = false;
        state.statusMsg = '⚠ Network error during D1 content sync.';
        renderSidebarTree();
        if (state.isOpen) renderExplorer();
        return null;
      });
  }

  function buildPdfField(labelTxt, inputNode) {
    var f = el('div', 'cso-fss-field');
    f.appendChild(el('label', 'cso-fss-label', labelTxt));
    f.appendChild(inputNode);
    return f;
  }

  function buildPdfToPostCard() {
    var card = el('section', 'adm-card cso-ptp-card');
    card.id = PDF_TO_POST_CARD_ID;
    card.setAttribute('aria-label', 'One-Click PDF-to-Post Draft Generator');

    var head = el('div', 'cso-ptp-head');
    var headCopy = el('div');
    headCopy.appendChild(el('div', 'cso-fss-eyebrow', '⚡ ONE-CLICK PDF-TO-POST DRAFT GENERATOR (v463)'));
    headCopy.appendChild(el('h3', 'cso-ptp-title', '📄 PDF-to-Post Bilingual Recruitment Publisher'));
    headCopy.appendChild(el('p', 'cso-fss-sub', 'Upload a local notification PDF OR paste a public .pdf URL / notice text to auto-extract Ref No., Organization, Odisha District (30 districts), Vacancies, Qualification, Age, Fee, Dates, and bilingual EN/ଓଡ଼ିଆ draft ready for 1-click D1 publish.'));
    head.appendChild(headCopy);
    card.appendChild(head);

    var inputGrid = el('div', 'cso-ptp-grid');

    var fileInp = el('input', 'cso-fss-input');
    fileInp.type = 'file';
    fileInp.id = 'csoPtpFileInput';
    fileInp.accept = 'application/pdf,.pdf';
    inputGrid.appendChild(buildPdfField('1. Upload Local PDF Notice (optional)', fileInp));

    var urlInp = el('input', 'cso-fss-input');
    urlInp.type = 'url';
    urlInp.id = 'csoPtpUrlInput';
    urlInp.placeholder = 'https://sundargarh.odisha.gov.in/.../notice.pdf or /assets/docs/...';
    urlInp.value = state.pdfUrlInput;
    urlInp.addEventListener('input', function () { state.pdfUrlInput = urlInp.value || ''; });
    inputGrid.appendChild(buildPdfField('2. Public Official .pdf URL (optional)', urlInp));

    card.appendChild(inputGrid);

    var rawArea = el('textarea', 'cso-ptp-textarea');
    rawArea.id = 'csoPtpRawText';
    rawArea.rows = 4;
    rawArea.placeholder = '3. Optional: Paste official notice text here (Ref No., Post Names, Vacancies, Qualification, Last Date / Walk-In Date) for instant extraction…';
    rawArea.value = state.pdfRawText;
    rawArea.addEventListener('input', function () { state.pdfRawText = rawArea.value || ''; });
    card.appendChild(buildPdfField('Pasted Notification Text (optional fallback / booster)', rawArea));

    var actRow = el('div', 'cso-ptp-actions');
    var extractBtn = el('button', 'cso-fss-btn cso-fss-btn--primary', state.pdfExtracting ? '⏳ Extracting PDF & Drafting…' : '⚡ Extract & Pre-Fill Bilingual Draft');
    extractBtn.type = 'button';
    extractBtn.id = 'csoPtpExtractBtn';
    extractBtn.disabled = state.pdfExtracting;
    extractBtn.addEventListener('click', function () {
      runPdfExtract(fileInp && fileInp.files && fileInp.files[0] ? fileInp.files[0] : null);
    });
    actRow.appendChild(extractBtn);

    if (state.pdfDraft) {
      var resetBtn = el('button', 'cso-fss-btn', '✕ Clear Draft');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        state.pdfDraft = null;
        state.pdfStatus = '';
        state.pdfPublishedUrl = '';
        renderExplorer();
      });
      actRow.appendChild(resetBtn);
    }
    card.appendChild(actRow);

    if (state.pdfStatus) {
      var st = el('div', 'cso-fss-status-banner', state.pdfStatus);
      st.setAttribute('role', 'status');
      if (state.pdfPublishedUrl) {
        var liveA = el('a', 'cso-ptp-live-link', ' View Live Post ↗');
        liveA.href = state.pdfPublishedUrl;
        liveA.target = '_blank';
        liveA.rel = 'noopener noreferrer';
        st.appendChild(liveA);
      }
      card.appendChild(st);
    }

    if (state.pdfDraft) {
      var d = state.pdfDraft;
      var formBox = el('div', 'cso-ptp-draft-box');
      formBox.id = 'csoPtpDraftForm';
      formBox.appendChild(el('h4', 'cso-ptp-subhead', 'Review & Edit Auto-Extracted Bilingual Draft (Ready for 1-Click D1 Publish)'));

      var metaGrid = el('div', 'cso-ptp-grid');
      function bindInp(key, labelTxt, type) {
        var inp = el('input', 'cso-fss-input');
        inp.type = type || 'text';
        inp.value = d[key] == null ? '' : String(d[key]);
        inp.setAttribute('data-ptp-field', key);
        inp.addEventListener('input', function () {
          d[key] = type === 'number' ? Number(inp.value || 0) : inp.value;
        });
        metaGrid.appendChild(buildPdfField(labelTxt, inp));
      }

      bindInp('title_en', 'Title (English) *');
      bindInp('title_or', 'Title (ଓଡ଼ିଆ)');
      bindInp('slug', 'Canonical URL Slug (/jobs/<slug>)');
      bindInp('advt_number', 'Notice / Ref / Advt No.');
      bindInp('organisation_en', 'Recruiting Organization (EN)');

      var distSel = el('select', 'cso-fss-input');
      distSel.setAttribute('data-ptp-field', 'location_district');
      ODISHA_DISTRICTS.forEach(function (dist) {
        var opt = doc.createElement('option');
        opt.value = dist;
        opt.textContent = dist;
        if (dist === d.location_district) opt.selected = true;
        distSel.appendChild(opt);
      });
      distSel.addEventListener('change', function () { d.location_district = distSel.value; });
      metaGrid.appendChild(buildPdfField('Odisha District (30 Districts)', distSel));

      bindInp('total_vacancies', 'Total Vacancies', 'number');
      bindInp('qualification_summary', 'Qualification / Eligibility');
      bindInp('age_limit_summary', 'Age Limit');
      bindInp('fee_summary', 'Application Fee');
      bindInp('salary_pay_scale', 'Pay / Remuneration');
      bindInp('application_start_date', 'Start / Notice Date (YYYY-MM-DD)');
      bindInp('last_date', 'Last Date / Walk-In Date (YYYY-MM-DD)');
      bindInp('exam_date', 'Exam / Interview Date (YYYY-MM-DD)');
      bindInp('notification_pdf_url', 'Official Notification PDF URL');
      bindInp('official_website_url', 'Official Portal URL');
      formBox.appendChild(metaGrid);

      var textGrid = el('div', 'cso-ptp-grid');
      function bindArea(key, labelTxt, rows) {
        var ta = el('textarea', 'cso-ptp-textarea');
        ta.rows = rows || 3;
        ta.value = d[key] == null ? '' : String(d[key]);
        ta.setAttribute('data-ptp-field', key);
        ta.addEventListener('input', function () { d[key] = ta.value; });
        textGrid.appendChild(buildPdfField(labelTxt, ta));
      }
      bindArea('summary_en', 'Summary (English)', 3);
      bindArea('summary_or', 'Summary (ଓଡ଼ିଆ)', 3);
      bindArea('article_body_en', 'Article Body (English Markdown)', 6);
      bindArea('article_body_or', 'Article Body (ଓଡ଼ିଆ Markdown)', 6);
      formBox.appendChild(textGrid);

      var pubRow = el('div', 'cso-ptp-actions');
      var pubBtn = el('button', 'cso-fss-btn cso-fss-btn--primary', state.pdfPublishing ? '⏳ Publishing to D1…' : '🚀 Publish Live to D1 & Purge Cache');
      pubBtn.type = 'button';
      pubBtn.id = 'csoPtpPublishBtn';
      pubBtn.disabled = state.pdfPublishing;
      pubBtn.addEventListener('click', publishPdfDraft);
      pubRow.appendChild(pubBtn);

      var openJobsStudio = el('button', 'cso-fss-btn', 'Open Full Jobs Studio →');
      openJobsStudio.type = 'button';
      openJobsStudio.addEventListener('click', function () { jumpToStudioFolder('folder-jobs-careers'); });
      pubRow.appendChild(openJobsStudio);

      formBox.appendChild(pubRow);
      card.appendChild(formBox);
    }

    return card;
  }

  function runPdfExtract(fileObj) {
    if (!win.fetch || state.pdfExtracting) return Promise.resolve(null);
    state.pdfExtracting = true;
    state.pdfPublishedUrl = '';
    state.pdfStatus = '⏳ Extracting PDF notice fields & building bilingual draft…';
    renderExplorer();

    var fetchOpts;
    if (fileObj && typeof win.FormData !== 'undefined') {
      var fd = new win.FormData();
      fd.append('file', fileObj);
      if (state.pdfUrlInput) fd.append('pdf_url', state.pdfUrlInput);
      if (state.pdfRawText) fd.append('raw_text', state.pdfRawText);
      fetchOpts = {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' },
        body: fd
      };
    } else {
      fetchOpts = {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify({
          pdf_url: state.pdfUrlInput,
          raw_text: state.pdfRawText
        })
      };
    }

    return win.fetch('/api/admin/pdf-to-post', fetchOpts)
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        state.pdfExtracting = false;
        if (res.ok && res.data && res.data.ok && res.data.draft) {
          state.pdfDraft = res.data.draft;
          state.pdfStatus = '✅ Extracted bilingual draft (' + (res.data.extracted_chars || 0) + ' chars parsed via ' + (res.data.source || 'text') + '). Review & click Publish Live!';
        } else {
          state.pdfStatus = '⚠ ' + ((res.data && res.data.error) || 'Could not extract draft — upload a PDF, enter a URL, or paste notice text.');
        }
        renderExplorer();
        return res.data;
      })
      .catch(function () {
        state.pdfExtracting = false;
        state.pdfStatus = '⚠ Network error contacting /api/admin/pdf-to-post.';
        renderExplorer();
        return null;
      });
  }

  function publishPdfDraft() {
    if (!win.fetch || !state.pdfDraft || state.pdfPublishing) return Promise.resolve(null);
    state.pdfPublishing = true;
    state.pdfStatus = '🚀 Publishing job notice to live Cloudflare D1 & purging edge caches…';
    renderExplorer();

    return win.fetch('/api/admin/pdf-to-post/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(state.pdfDraft)
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        state.pdfPublishing = false;
        if (res.ok && res.data && res.data.ok) {
          state.pdfPublishedUrl = res.data.live_url || ('/jobs/' + res.data.slug);
          state.pdfStatus = '✅ Published live to D1 & purged edge caches (' + state.pdfPublishedUrl + ')';
          fetchOverview();
        } else {
          state.pdfStatus = '⚠ ' + ((res.data && res.data.error) || 'Publish failed — verify Admin Studio session.');
        }
        renderExplorer();
        return res.data;
      })
      .catch(function () {
        state.pdfPublishing = false;
        state.pdfStatus = '⚠ Network error during D1 publish.';
        renderExplorer();
        return null;
      });
  }

  function init() {
    if (!doc) return;
    var topBtn = doc.getElementById('btnSyncWebsiteContent');
    if (topBtn && !topBtn.getAttribute('data-bound')) {
      topBtn.setAttribute('data-bound', '1');
      topBtn.addEventListener('click', function () {
        if (state.isOpen && state.viewMode === 'sync') openCommandView('overview');
        else openSyncOverview();
      });
    }
    var pdfTopBtn = doc.getElementById('btnOpenPdfToPost');
    if (pdfTopBtn && !pdfTopBtn.getAttribute('data-bound')) {
      pdfTopBtn.setAttribute('data-bound', '1');
      pdfTopBtn.addEventListener('click', function () {
        openPdfToPost();
      });
    }
    var backBcBtn = doc.getElementById('btnBroadcastBackOverview');
    if (backBcBtn && !backBcBtn.getAttribute('data-bound')) {
      backBcBtn.setAttribute('data-bound', '1');
      backBcBtn.addEventListener('click', function () {
        openCommandView('overview');
      });
    }
    activatePanel('workspace');
    renderSidebarTree();
    fetchOverview();
  }

  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return {
    VERSION: VERSION,
    ROOT_ID: ROOT_ID,
    BROADCAST_ROOT_ID: BROADCAST_ROOT_ID,
    SIDEBAR_MOUNT_ID: SIDEBAR_MOUNT_ID,
    DEFAULT_FOLDERS: DEFAULT_FOLDERS,
    init: init,
    activatePanel: activatePanel,
    openCommandView: openCommandView,
    openExplorer: openExplorer,
    openPdfToPost: openPdfToPost,
    openSyncOverview: openSyncOverview,
    openBroadcastStudio: openBroadcastStudio,
    closeExplorer: closeExplorer,
    syncRailActive: syncRailActive,
    filterSidebarRail: filterSidebarRail,
    fetchOverview: fetchOverview,
    triggerSync: triggerSync,
    getState: function () { return Object.assign({}, state); }
  };
});

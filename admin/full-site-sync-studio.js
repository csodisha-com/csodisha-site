/**
 * Common Sense Odisha — Unified 8-Folder Admin Content Explorer & Full-Site D1 Sync UI (v461)
 * Connects all 8 website content streams (Homepage & Ticker, Jobs, Exams & Syllabus,
 * Results & Admissions, Schemes & Scholarships, Current Affairs/Updates/Study Library,
 * Career Roadmaps & Odisha Special Atlas, Community & Submissions) to live Cloudflare D1
 * with 1-click idempotent sync/merge, live sidebar folder counts, inline Quick-Edit,
 * Studio deep-links, and direct 'View Live ↗' links.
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

  var VERSION = 'v462';
  var ROOT_ID = 'cso-full-site-sync-root';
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
    { key: 'homepage-ticker', num: '01', icon: '🏠', title_en: 'Homepage & Live Ticker', public_url: '/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-web-studio', label: 'Open Homepage Studio' } },
    { key: 'jobs-recruitment', num: '02', icon: '💼', title_en: 'Jobs & Recruitment (/jobs/)', public_url: '/jobs/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-jobs-careers', label: 'Open Jobs Studio' } },
    { key: 'exams-admit-syllabus', num: '03', icon: '🪪', title_en: 'Exams, Admit Cards & Syllabus (/exams/)', public_url: '/exams/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-study-library', label: 'Open Exam & Syllabus Studio' } },
    { key: 'results-cutoffs-admissions', num: '04', icon: '🏆', title_en: 'Results, Cut-Offs & Admissions (/results/)', public_url: '/results/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-informative-guides', label: 'Open Results & Admissions' } },
    { key: 'schemes-scholarships', num: '05', icon: '🏛️', title_en: 'Schemes & Scholarships (/schemes/)', public_url: '/schemes/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-schemes-benefits', label: 'Open Schemes Studio' } },
    { key: 'ca-updates-study', num: '06', icon: '📰', title_en: 'Current Affairs, Updates & Study Library', public_url: '/updates/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-informative-guides', label: 'Open Editorial Hub' } },
    { key: 'careers-odisha-atlas', num: '07', icon: '🧭', title_en: 'Career Roadmaps & Odisha Special Atlas', public_url: '/careers/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-careers-studio', label: 'Open Careers & Odisha Atlas' } },
    { key: 'community-feedback', num: '08', icon: '👥', title_en: 'Community, Feedback & Submissions', public_url: '/community/', total_count: 0, published_count: 0, unsynced_static_count: 0, items: [], studio_target: { folderId: 'folder-community', label: 'Open Community Studio' } }
  ];

  var state = {
    isOpen: false,
    loading: false,
    syncing: false,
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

  function jumpToStudioFolder(folderId) {
    var root = doc && doc.getElementById(ROOT_ID);
    var ws = doc && doc.getElementById('workspaceRoot');
    state.isOpen = false;
    if (root) root.hidden = true;
    if (ws) ws.hidden = false;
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

  function openExplorer(folderKey) {
    if (folderKey) state.activeFolderKey = folderKey;
    state.isOpen = true;
    var root = doc && doc.getElementById(ROOT_ID);
    var ws = doc && doc.getElementById('workspaceRoot');
    if (root) root.hidden = false;
    if (ws) ws.hidden = true;
    renderSidebarTree();
    renderExplorer();
    if (!state.summary.total_items && !state.loading) {
      fetchOverview();
    }
  }

  function closeExplorer() {
    state.isOpen = false;
    var root = doc && doc.getElementById(ROOT_ID);
    var ws = doc && doc.getElementById('workspaceRoot');
    if (root) root.hidden = true;
    if (ws) ws.hidden = false;
    renderSidebarTree();
  }

  function updateTopbarBadge() {
    if (!doc) return;
    var pill = doc.getElementById('syncTotalBadge');
    if (!pill) return;
    var unsynced = Number((state.summary && state.summary.total_unsynced_static) || 0);
    var total = Number((state.summary && state.summary.total_items) || 0);
    pill.textContent = unsynced > 0 ? ('+' + unsynced + ' Sync') : String(total);
  }

  function renderSidebarTree() {
    if (!doc) return;
    var nav = doc.getElementById(SIDEBAR_MOUNT_ID);
    if (!nav) return;
    clear(nav);

    var box = el('div', 'cso-fss-sidebar-box');
    var head = el('div', 'cso-fss-sidebar-head');
    head.appendChild(el('span', 'cso-fss-sidebar-title', '8 Website Content Folders'));

    var syncMini = el('button', 'cso-fss-sidebar-sync-btn', state.syncing ? 'Syncing…' : '⟳ Sync D1');
    syncMini.type = 'button';
    syncMini.title = 'Idempotently sync & merge all website content into D1';
    syncMini.addEventListener('click', function () {
      openExplorer(state.activeFolderKey);
      triggerSync('all');
    });
    head.appendChild(syncMini);
    box.appendChild(head);

    var list = el('div', 'cso-fss-sidebar-list');
    state.folders.forEach(function (f) {
      var isAct = state.isOpen && state.activeFolderKey === f.key;
      var itemBtn = el('button', 'cso-fss-sidebar-item' + (isAct ? ' is-active' : ''));
      itemBtn.type = 'button';
      itemBtn.setAttribute('data-content-folder', f.key);
      var left = el('span', 'cso-fss-sidebar-item-left');
      left.appendChild(el('span', '', f.icon));
      left.appendChild(el('span', '', f.title_en.replace(/\s*\(\/.*\)$/, '')));
      itemBtn.appendChild(left);
      var countTxt = f.unsynced_static_count > 0
        ? (f.total_count + '+' + f.unsynced_static_count)
        : String(f.total_count || 0);
      itemBtn.appendChild(el('span', 'cso-fss-sidebar-count', countTxt));
      itemBtn.addEventListener('click', function () {
        openExplorer(f.key);
      });
      list.appendChild(itemBtn);
    });
    box.appendChild(list);
    nav.appendChild(box);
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

  function buildItemCard(it) {
    var card = el('article', 'cso-fss-item-card');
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

  function renderExplorer() {
    if (!doc) return;
    var root = doc.getElementById(ROOT_ID);
    if (!root) return;
    clear(root);

    var activeFolder = getActiveFolder();

    // 1. Hero Command Bar
    var hero = el('div', 'cso-fss-hero');
    var copy = el('div');
    copy.appendChild(el('div', 'cso-fss-eyebrow', '🌐 UNIFIED 8-FOLDER WEBSITE CONTENT EXPLORER & D1 SYNC (v461)'));
    copy.appendChild(el('h2', 'cso-fss-title', 'Sync, Search & Manage Every CS Odisha Website Section'));
    copy.appendChild(el('p', 'cso-fss-sub', 'Idempotently merges static Career Roadmaps (18), Odisha Special Atlas/GK, Exam Tracks, Results/Admissions, and Schemes/Scholarships into D1 with 1-click Edge Cache invalidation.'));
    hero.appendChild(copy);

    var heroActs = el('div', 'cso-fss-hero-actions');
    var syncAllBtn = el('button', 'cso-fss-btn cso-fss-btn--primary', state.syncing ? '⟳ Syncing Website Content…' : '⟳ Sync Website Content to Admin');
    syncAllBtn.type = 'button';
    syncAllBtn.id = 'btnRunFullSiteSync';
    syncAllBtn.disabled = state.syncing;
    syncAllBtn.addEventListener('click', function () { triggerSync('all'); });
    heroActs.appendChild(syncAllBtn);

    var pdfToggleBtn = el('button', 'cso-fss-btn' + (state.pdfToPostOpen ? ' cso-fss-btn--primary' : ''), '📄 PDF-to-Post Draft Generator');
    pdfToggleBtn.type = 'button';
    pdfToggleBtn.id = 'btnTogglePdfToPostCard';
    pdfToggleBtn.addEventListener('click', function () {
      state.pdfToPostOpen = !state.pdfToPostOpen;
      renderExplorer();
    });
    heroActs.appendChild(pdfToggleBtn);

    var livePortalLink = el('a', 'cso-fss-btn', 'View ' + activeFolder.public_url + ' Live ↗');
    livePortalLink.href = activeFolder.public_url || '/';
    livePortalLink.target = '_blank';
    livePortalLink.rel = 'noopener noreferrer';
    heroActs.appendChild(livePortalLink);

    var backBtn = el('button', 'cso-fss-btn', '← Studio Workspace');
    backBtn.type = 'button';
    backBtn.addEventListener('click', closeExplorer);
    heroActs.appendChild(backBtn);

    hero.appendChild(heroActs);
    root.appendChild(hero);

    // Status Banner
    var statusBanner = el('div', 'cso-fss-status-banner', state.statusMsg);
    statusBanner.setAttribute('role', 'status');
    statusBanner.hidden = !state.statusMsg;
    root.appendChild(statusBanner);

    // 1b. One-Click PDF-to-Post Draft Generator Card (v462)
    if (state.pdfToPostOpen || activeFolder.key === 'jobs-recruitment') {
      root.appendChild(buildPdfToPostCard());
    }

    // 2. 8-Folder Selector Grid
    var grid = el('div', 'cso-fss-folders-grid');
    grid.setAttribute('role', 'tablist');
    grid.setAttribute('aria-label', '8 Website Content Folders');
    state.folders.forEach(function (f) {
      var isAct = f.key === activeFolder.key;
      var fCard = el('button', 'cso-fss-folder-card' + (isAct ? ' is-active' : ''));
      fCard.type = 'button';
      fCard.setAttribute('role', 'tab');
      fCard.setAttribute('aria-selected', isAct ? 'true' : 'false');
      fCard.setAttribute('data-fss-folder-tab', f.key);

      var top = el('div', 'cso-fss-folder-top');
      top.appendChild(el('span', 'cso-fss-folder-num', f.num + ' · ' + f.icon));
      var badges = el('span', 'cso-fss-folder-badges');
      badges.appendChild(el('span', 'cso-fss-pill cso-fss-pill--live', f.published_count + ' Live'));
      if (f.unsynced_static_count > 0) {
        badges.appendChild(el('span', 'cso-fss-pill cso-fss-pill--warn', '+' + f.unsynced_static_count + ' Unsynced'));
      }
      top.appendChild(badges);
      fCard.appendChild(top);

      fCard.appendChild(el('div', 'cso-fss-folder-name', f.title_en));
      if (f.description_en) fCard.appendChild(el('div', 'cso-fss-folder-desc', f.description_en));

      fCard.addEventListener('click', function () {
        state.activeFolderKey = f.key;
        renderSidebarTree();
        renderExplorer();
      });
      grid.appendChild(fCard);
    });
    root.appendChild(grid);

    // 3. Active Deadlines & Expiring Notices Health Panel (Homepage & Jobs folders)
    if (state.deadlinesHealth && (activeFolder.key === 'homepage-ticker' || activeFolder.key === 'jobs-recruitment')) {
      var dh = state.deadlinesHealth;
      var healthCard = el('div', 'cso-fss-health-card');
      var hLeft = el('div');
      hLeft.appendChild(el('strong', '', '⏱️ Active Deadlines & Expiring Notices Health (' + dh.today_ist + ' IST)'));
      var kpis = el('div', 'cso-fss-health-kpis');
      kpis.appendChild(el('span', 'cso-fss-pill cso-fss-pill--live', dh.active_deadlines_count + ' Active Deadlines'));
      kpis.appendChild(el('span', 'cso-fss-pill cso-fss-pill--warn', dh.closing_within_7d_count + ' Closing ≤ 7 Days'));
      kpis.appendChild(el('span', 'cso-fss-pill', dh.past_deadline_open_count + ' Past-Deadline Open'));
      healthCard.appendChild(hLeft);
      healthCard.appendChild(kpis);
      root.appendChild(healthCard);
    }

    // 4. Filter & Search Toolbar + Dedicated Studio Launcher
    var toolbar = el('div', 'cso-fss-toolbar');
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

    if (activeFolder.studio_target && activeFolder.studio_target.folderId) {
      var openStudioBtn = el('button', 'cso-fss-btn cso-fss-btn--xs cso-fss-btn--primary', activeFolder.studio_target.label + ' →');
      openStudioBtn.type = 'button';
      openStudioBtn.addEventListener('click', function () {
        jumpToStudioFolder(activeFolder.studio_target.folderId);
      });
      filterPills.appendChild(openStudioBtn);
    }

    toolbar.appendChild(filterPills);
    root.appendChild(toolbar);

    // 5. Filtered Items List
    var itemsWrap = el('div', 'cso-fss-items-list');
    renderItemsOnly(itemsWrap, activeFolder);
    root.appendChild(itemsWrap);
  }

  function renderItemsOnly(container, activeFolder) {
    clear(container);
    var list = (activeFolder.items || []).filter(matchesItemFilter);
    if (!list.length) {
      var empty = el('div', 'cso-fss-item-card');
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
    var card = el('section', 'cso-ptp-card');
    card.id = PDF_TO_POST_CARD_ID;
    card.setAttribute('aria-label', 'One-Click PDF-to-Post Draft Generator');

    var head = el('div', 'cso-ptp-head');
    var headCopy = el('div');
    headCopy.appendChild(el('div', 'cso-fss-eyebrow', '⚡ ONE-CLICK PDF-TO-POST DRAFT GENERATOR (v462)'));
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
        if (state.isOpen) closeExplorer();
        else openExplorer(state.activeFolderKey);
      });
    }
    var pdfTopBtn = doc.getElementById('btnOpenPdfToPost');
    if (pdfTopBtn && !pdfTopBtn.getAttribute('data-bound')) {
      pdfTopBtn.setAttribute('data-bound', '1');
      pdfTopBtn.addEventListener('click', function () {
        state.pdfToPostOpen = true;
        openExplorer('jobs-recruitment');
      });
    }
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
    SIDEBAR_MOUNT_ID: SIDEBAR_MOUNT_ID,
    DEFAULT_FOLDERS: DEFAULT_FOLDERS,
    init: init,
    openExplorer: openExplorer,
    closeExplorer: closeExplorer,
    fetchOverview: fetchOverview,
    triggerSync: triggerSync,
    getState: function () { return Object.assign({}, state); }
  };
});

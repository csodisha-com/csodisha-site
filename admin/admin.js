/**
 * Common Sense Odisha — Editorial Studio & Master Command Suite Controller (admin/admin.js)
 * Strict CSP-compliant: zero HTML string injection, zero inline style props, zero inline handlers, zero mock data.
 */
(function (window, document) {
  'use strict';

  var masterNavigationSchema = null;

  var CSOState = {
    activeFolderId: 'folder-command-overview',
    activeModuleId: 'module-command-overview',
    activeJobsSubTab: 'articles',
    activeJobsSectorId: '',
    jobsSectorNodes: [],
    activeCareersSubTab: 'list',
    activeCareersTrackSlug: '',
    careersTrackNodes: [],
    careersTrackCounts: {},
    activeSchemesSubTab: 'articles',
    activeSchemesCategoryId: '',
    schemesCategoryNodes: [],
    activeStudySubTab: 'articles',
    activeStudyTrackId: '',
    studyTrackNodes: [],
    activeGuidesSubTab: 'all',
    guidesCount: null,
    guidesSubCounts: {},
    activeCommunitySubTab: 'feed',
    activeCommunityChannelId: '',
    communityChannelNodes: [],
    communityModerationCount: 0,
    expandedFolders: new Set(),
    searchQuery: '',
    startTime: Date.now(),
    homepageCount: null,
    candidateCount: null,
    jobsCount: null,
    careersCount: null,
    schemesCount: null,
    studyCount: null,
    communityCount: null,
    aboutCount: null,
    webStudioCount: null,
    filesCount: null,
    systemOpsCount: null,
    activeWebStudioSubTab: 'homepage',
    activeSystemOpsSubTab: 'security',
    liveBrandSummary: ''
  };

  var DEFAULT_JOBS_SECTORS = [
    { id: 'teaching', slug: 'teaching', icon: '🎓', title_en: 'Teaching Jobs', published_jobs: 0, total_jobs: 0 },
    { id: 'odisha-govt', slug: 'odisha-govt', icon: '🏛️', title_en: 'Odisha Govt Jobs', published_jobs: 0, total_jobs: 0 },
    { id: 'central-govt', slug: 'central-govt', icon: '🇮🇳', title_en: 'Central Govt Jobs', published_jobs: 0, total_jobs: 0 },
    { id: 'district-walkin', slug: 'district-walkin', icon: '📍', title_en: 'District Walk-ins', published_jobs: 0, total_jobs: 0 },
    { id: 'private', slug: 'private', icon: '🏢', title_en: 'Private Jobs', published_jobs: 0, total_jobs: 0 },
    { id: 'apprenticeships', slug: 'apprenticeships', icon: '🛠️', title_en: 'Apprenticeships', published_jobs: 0, total_jobs: 0 }
  ];

  var DEFAULT_SCHEMES_CATEGORIES = [
    { id: 'stax_l1_odisha_welfare', slug: 'odisha-state-welfare', icon: '🏛️', title_en: 'Odisha State Welfare', published_schemes: 0, total_schemes: 0 },
    { id: 'stax_l1_central_welfare', slug: 'central-welfare', icon: '🇮🇳', title_en: 'Central Welfare Schemes', published_schemes: 0, total_schemes: 0 },
    { id: 'stax_l1_agriculture_farmers', slug: 'agriculture-farmers', icon: '🌾', title_en: 'Agriculture & Farmers', published_schemes: 0, total_schemes: 0 },
    { id: 'stax_l1_education_scholarships', slug: 'education-scholarships', icon: '🎓', title_en: 'Education & Scholarships', published_schemes: 0, total_schemes: 0 },
    { id: 'stax_l1_women_child_social', slug: 'women-child-social', icon: '👩', title_en: 'Women, Child & Social Security', published_schemes: 0, total_schemes: 0 },
    { id: 'stax_l1_health_msme_livelihoods', slug: 'health-msme-livelihoods', icon: '🏥', title_en: 'Health, MSME & Livelihoods', published_schemes: 0, total_schemes: 0 }
  ];

  var DEFAULT_STUDY_TRACKS = [
    { id: 'syllabus', slug: 'syllabus', icon: '📋', title_en: 'Syllabus', published_modules: 0, total_modules: 0 },
    { id: 'pyq', slug: 'pyq', icon: '🗂️', title_en: 'Previous Year Questions (PYQs)', published_modules: 0, total_modules: 0 },
    { id: 'notes', slug: 'notes', icon: '📝', title_en: 'Subject Notes', published_modules: 0, total_modules: 0 },
    { id: 'exams-results', slug: 'exams-results', icon: '🏆', title_en: 'Exams & Results', published_modules: 0, total_modules: 0 }
  ];

  var DEFAULT_COMMUNITY_CHANNELS = [
    { id: 'comm_l1_exam_career_qa', slug: 'exam-career-qa', icon: '❓', title_en: 'Exam & Career Q&A', published_posts: 0, total_posts: 0 },
    { id: 'comm_l1_schemes_citizen_help', slug: 'schemes-citizen-help', icon: '🏛️', title_en: 'Odisha Schemes & Citizen Help', published_posts: 0, total_posts: 0 },
    { id: 'comm_l1_study_groups_notes', slug: 'study-groups-notes', icon: '📚', title_en: 'Study Groups & Peer Notes', published_posts: 0, total_posts: 0 },
    { id: 'comm_l1_success_stories', slug: 'success-stories-mentorship', icon: '🏆', title_en: 'Success Stories & Mentorship', published_posts: 0, total_posts: 0 },
    { id: 'comm_l1_general_updates', slug: 'general-updates', icon: '📢', title_en: 'General Campus & Exam Alerts', published_posts: 0, total_posts: 0 }
  ];

  var DEFAULT_CAREERS_TRACKS = [
    { id: 'ctax-track-civil-services', slug: 'civil-services', icon: '🏛️', label_en: 'Civil Services' },
    { id: 'ctax-track-engineering-it', slug: 'engineering-it', icon: '💻', label_en: 'Engineering & IT' },
    { id: 'ctax-track-banking-finance', slug: 'banking-finance', icon: '🏦', label_en: 'Banking & Finance' },
    { id: 'ctax-track-healthcare', slug: 'healthcare', icon: '🩺', label_en: 'Healthcare' },
    { id: 'ctax-track-agriculture', slug: 'agriculture', icon: '🌾', label_en: 'Agriculture' },
    { id: 'ctax-track-pathways', slug: 'pathways', icon: '🧭', label_en: 'Post-10th/12th Pathways' }
  ];

  var OV_FOLDER_ID = 'folder-command-overview';
  var OV_MODULE_ID = 'module-command-overview';
  function isOverviewId(id) {
    return id === OV_FOLDER_ID || id === OV_MODULE_ID || id === 'command-overview' || id === 'overview';
  }
  var CR_FOLDER_ID = 'folder-careers-studio';
  var CR_MODULE_ID = 'module-careers-studio';
  function isCareersStudioId(id) {
    return id === CR_FOLDER_ID || id === CR_MODULE_ID || id === 'careers' || id === 'careers-studio';
  }
  var IG_FOLDER_ID = 'folder-informative-guides';
  var IG_MODULE_ID = 'module-informative-guides';
  function isInformativeGuidesId(id) {
    return id === IG_FOLDER_ID || id === IG_MODULE_ID || id === 'guides' || id === 'informative-guides';
  }
  var UT_FOLDER_ID = 'folder-utilities-studio';
  var UT_MODULE_ID = 'module-utilities-studio';
  function isUtilitiesStudioId(id) {
    return id === UT_FOLDER_ID || id === UT_MODULE_ID || id === 'utilities' || id === 'utilities-studio';
  }
  var BC_FOLDER_ID = 'folder-broadcast-studio';
  var BC_MODULE_ID = 'module-broadcast-studio';
  function isBroadcastStudioId(id) {
    return id === BC_FOLDER_ID || id === BC_MODULE_ID || id === 'broadcast' || id === 'broadcast-studio';
  }
  var HS_FOLDER_ID = 'folder-homepage-studio';
  var HS_MODULE_ID = 'module-homepage-studio';
  function isHomepageStudioId(id) {
    return id === HS_FOLDER_ID || id === HS_MODULE_ID || id === 'homepage-studio';
  }
  var CH_FOLDER_ID = 'folder-candidate-hub';
  var CH_MODULE_ID = 'module-candidate-hub';
  function isCandidateHubId(id) {
    return id === CH_FOLDER_ID || id === CH_MODULE_ID || id === 'candidate-hub' || id === 'candidates';
  }
  var WS_FOLDER_ID = 'folder-web-studio';
  var WS_MODULE_ID = 'module-web-studio';
  function isWebStudioId(id) {
    return id === WS_FOLDER_ID || id === WS_MODULE_ID || id === 'web-studio';
  }
  var FM_FOLDER_ID = 'folder-file-manager';
  var FM_MODULE_ID = 'module-file-manager';
  function isFileManagerId(id) {
    return id === FM_FOLDER_ID || id === FM_MODULE_ID || id === 'file-manager' || id === 'files';
  }
  var SO_FOLDER_ID = 'folder-system-ops';
  var SO_MODULE_ID = 'module-system-ops';
  function isSystemOpsId(id) {
    return id === SO_FOLDER_ID || id === SO_MODULE_ID || id === 'system-ops' || id === 'system';
  }

  var dom = {
    accordionNav: document.getElementById('accordionNav'),
    moduleSearchInput: document.getElementById('moduleSearchInput'),
    moduleSearchClearBtn: document.getElementById('moduleSearchClearBtn'),
    searchCountBadge: document.getElementById('searchCountBadge'),
    workspaceRoot: document.getElementById('workspaceRoot'),
    breadcrumbFolder: document.getElementById('breadcrumbFolder'),
    breadcrumbHomeBtn: document.getElementById('breadcrumbHomeBtn'),
    breadcrumbModule: document.getElementById('breadcrumbModule'),
    activeModuleHeading: document.getElementById('activeModuleHeading'),
    activeModuleTitleText: document.getElementById('activeModuleTitleText'),
    activeModuleIdPill: document.getElementById('activeModuleIdPill'),
    moduleHeaderActions: document.getElementById('moduleHeaderActions'),
    sessionTimer: document.getElementById('sessionTimer'),
    btnToggleSidebar: document.getElementById('btnToggleSidebar'),
    sidebarToggleBtn: document.getElementById('sidebarToggleBtn'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    shell: document.querySelector('.cso-shell'),
    sidebarConsole: document.getElementById('sidebarConsole'),
    mobileDrawerBackdrop: document.getElementById('mobileDrawerBackdrop'),
    toastContainer: document.getElementById('toastContainer'),
    globalModal: document.getElementById('globalModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    modalFooter: document.getElementById('modalFooter'),
    btnModalClose: document.getElementById('btnModalClose'),
    btnCreateNewMenu: document.getElementById('btnCreateNewMenu'),
    createNewDropdown: document.getElementById('createNewDropdown'),
    themeMenuWrap: document.getElementById('themeMenuWrap'),
    themeMenuBtn: document.getElementById('themeMenuBtn'),
    themeMenuPopover: document.getElementById('themeMenuPopover'),
    adminUserMenuWrap: document.getElementById('adminUserMenuWrap'),
    btnAdminUserMenu: document.getElementById('btnAdminUserMenu'),
    adminUserDropdown: document.getElementById('adminUserDropdown'),
    adminUserEmail: document.getElementById('adminUserEmail'),
    adminUserRole: document.getElementById('adminUserRole'),
    adminUserInitials: document.getElementById('adminUserInitials'),
    adminDropdownEmail: document.getElementById('adminDropdownEmail'),
    adminDropdownRole: document.getElementById('adminDropdownRole')
  };

  function clearNode(node) {
    if (node && node === dom.workspaceRoot) {
      if (window.CSOAdminFullSiteSync && typeof window.CSOAdminFullSiteSync.closeExplorer === 'function') {
        window.CSOAdminFullSiteSync.closeExplorer();
      }
      showWorkspacePanel();
    }
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createChevronEl(isOpen, isPlaceholder) {
    var wrap = el('span', 'cso-nav-chevron cso-folder-chevron' + (isOpen ? ' is-open is-expanded' : '') + (isPlaceholder ? ' is-placeholder' : ''));
    wrap.setAttribute('aria-hidden', 'true');
    if (isPlaceholder) return wrap;
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M6 4l4 4-4 4');
    svg.appendChild(path);
    wrap.appendChild(svg);
    return wrap;
  }

  function initSessionTimer() {
    if (!dom.sessionTimer) return;
    setInterval(function () {
      var diff = Math.floor((Date.now() - CSOState.startTime) / 1000);
      var hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
      var mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      var secs = String(diff % 60).padStart(2, '0');
      dom.sessionTimer.textContent = hrs + ':' + mins + ':' + secs;
    }, 1000);
  }

  function showToast(message, type) {
    if (!dom.toastContainer) return;
    var kind = type || 'info';
    var toast = el('div', 'cso-toast cso-toast-' + kind);
    var dot = el('span', 'cso-toast-dot');
    var txt = el('span', 'cso-toast-msg', message);
    toast.appendChild(dot);
    toast.appendChild(txt);
    dom.toastContainer.appendChild(toast);

    setTimeout(function () {
      toast.classList.add('is-visible');
    }, 10);

    setTimeout(function () {
      toast.classList.remove('is-visible');
      setTimeout(function () { toast.remove(); }, 280);
    }, 3600);
  }

  function closeModal() {
    if (dom.globalModal) dom.globalModal.hidden = true;
  }

  function openMobileDrawer() {
    if (dom.sidebarConsole) dom.sidebarConsole.classList.add('is-open');
    if (dom.mobileDrawerBackdrop) dom.mobileDrawerBackdrop.hidden = false;
    if (dom.btnToggleSidebar) dom.btnToggleSidebar.setAttribute('aria-expanded', 'true');
  }

  function closeMobileDrawer() {
    if (dom.sidebarConsole) dom.sidebarConsole.classList.remove('is-open');
    if (dom.mobileDrawerBackdrop) dom.mobileDrawerBackdrop.hidden = true;
    if (dom.btnToggleSidebar) dom.btnToggleSidebar.setAttribute('aria-expanded', 'false');
  }

  function getFolderDisplayTitle(folder) {
    if (!folder) return '';
    if (folder.id === 'folder-jobs-careers') return 'Jobs';
    return String(folder.title || '');
  }

  function getFolderDisplayTitleOr(folder) {
    if (!folder) return '';
    if (folder.id === 'folder-jobs-careers') return 'ଚାକିରି';
    return String(folder.title_or || '');
  }

  function syncModuleCountLabels() {
    var hubCount = 10;
    document.title = 'CS Odisha — 8-Hub Editorial Studio & Command Suite (Live D1 / R2)';
    var brandSub = document.querySelector('.cso-brand-sub');
    if (brandSub) {
      brandSub.textContent = CSOState.liveBrandSummary || '8-Hub Mirror · Live D1 Studio';
    }
    var searchLabel = document.querySelector('label[for="moduleSearchInput"]');
    if (searchLabel) searchLabel.textContent = 'Filter 8-Hub Mirror & Studio tools';
    if (dom.moduleSearchInput) dom.moduleSearchInput.placeholder = 'Filter hubs & studio tools...';
    if (dom.accordionNav) dom.accordionNav.setAttribute('aria-label', '8-Hub Mirror Studio Tree');
    var coverageStrong = document.querySelector('.cso-sidebar-footer .cso-text-accent');
    if (coverageStrong) coverageStrong.textContent = '8 + 2 Ops';
  }

  function refreshBrandSummary() {
    Promise.all([
      fetch('/api/admin/overview-stats', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/jobs/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/schemes/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/study/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/community/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/about/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (arr) {
      var ov = arr[0];
      var jTax = arr[1];
      var sTax = arr[2];
      var stTax = arr[3];
      var cTax = arr[4];
      var aTax = arr[5];
      var liveItems = ov && ov.totals ? Number(ov.totals.published || 0) : 0;
      var activeCats = (ov && ov.categories ? Number(ov.categories.published || 0) : 0)
        + (jTax && Array.isArray(jTax.nodes) ? jTax.nodes.length : 0)
        + (sTax && Array.isArray(sTax.nodes) ? sTax.nodes.length : 0)
        + (stTax && Array.isArray(stTax.nodes) ? stTax.nodes.length : 0)
        + (cTax && Array.isArray(cTax.nodes) ? cTax.nodes.length : 0)
        + (aTax && Array.isArray(aTax.nodes) ? aTax.nodes.length : 0);
      var jobsPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'jobs'; }) : null;
      if (jobsPillar) { CSOState.jobsCount = jobsPillar.total; }
      var careersPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'careers'; }) : null;
      if (careersPillar && CSOState.careersCount === null) { CSOState.careersCount = careersPillar.total; }
      var schemesPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'schemes'; }) : null;
      if (schemesPillar) { CSOState.schemesCount = schemesPillar.total; }
      var studyPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'study'; }) : null;
      if (studyPillar) { CSOState.studyCount = studyPillar.total; }
      var guidesPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'guides'; }) : null;
      if (guidesPillar && CSOState.guidesCount === null) { CSOState.guidesCount = guidesPillar.total; }
      var commPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'community'; }) : null;
      if (commPillar) { CSOState.communityCount = commPillar.total; }
      var aboutPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'about'; }) : null;
      if (aboutPillar) { CSOState.aboutCount = aboutPillar.total; }
      if (ov && ov.web_studio) {
        CSOState.webStudioCount = Number(ov.web_studio.homepage_blocks || 0) + Number(ov.web_studio.institutional_pages || 0) + Number(ov.web_studio.site_snippets || 0);
      }
      if (ov && ov.files) {
        CSOState.filesCount = Number(ov.files.total || 0);
      }
      if (ov && ov.system_ops) {
        CSOState.systemOpsCount = Number(ov.system_ops.active_admin_sessions || 0) + Number(ov.system_ops.redirects_active || 0);
      }
      CSOState.liveBrandSummary = '8-Hub Mirror Live D1 · ' + activeCats + ' Categories · ' + liveItems + ' Live';
      syncModuleCountLabels();
      renderNavigationTree();
    }).catch(function () {});
  }

  async function loadMasterNavigation() {
    if (masterNavigationSchema) return masterNavigationSchema;
    try {
      var res = await fetch('./data/master-navigation.json', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      masterNavigationSchema = await res.json();
      syncModuleCountLabels();
      return masterNavigationSchema;
    } catch (err) {
      showToast('Failed to load navigation schema: ' + err.message, 'crimson');
      return null;
    }
  }

  async function hydrateSessionIdentity() {
    try {
      var res = await fetch('/api/admin/session', { credentials: 'same-origin' });
      if (!res.ok) return;
      var d = await res.json();
      if (d && d.user) {
        try { localStorage.setItem('cso_admin_active', '1'); } catch (_) {}
        var userEmail = d.user.email || 'Staff Account';
        var userRole = String(d.user.role || 'staff').toUpperCase();
        if (dom.adminUserEmail) dom.adminUserEmail.textContent = userEmail;
        if (dom.adminUserRole) dom.adminUserRole.textContent = userRole;
        if (dom.adminDropdownEmail) dom.adminDropdownEmail.textContent = userEmail;
        if (dom.adminDropdownRole) dom.adminDropdownRole.textContent = userRole + ' • Live D1 / R2';
        if (dom.btnAdminUserMenu) dom.btnAdminUserMenu.title = userEmail + ' (' + userRole + ')';
        if (dom.adminUserInitials) {
          var email = String(d.user.email || 'ST');
          dom.adminUserInitials.textContent = email.slice(0, 2).toUpperCase();
        }
      }
    } catch (_) {}
  }

  function renderNavigationTree() {
    if (!dom.accordionNav) return;
    var prevNavScroll = dom.accordionNav.scrollTop;
    var query = CSOState.searchQuery.toLowerCase().trim();
    var matchCount = 0;
    clearNode(dom.accordionNav);

    function addNavGroup(opts) {
      var labelStr = (opts.title + " " + (opts.keywords || "")).toLowerCase();
      var subs = Array.isArray(opts.subs) ? opts.subs : [];
      var parentMatch = !query || labelStr.indexOf(query) !== -1;
      var filteredSubs = subs.filter(function (sub) {
        return parentMatch || String(sub.title || "").toLowerCase().indexOf(query) !== -1 || String(sub.kw || "").toLowerCase().indexOf(query) !== -1;
      });
      if (query && !parentMatch && !filteredSubs.length) return;
      matchCount += filteredSubs.length || 1;

      var isActive = !!opts.isActive;
      var isExpanded = subs.length ? (query ? true : CSOState.expandedFolders.has(opts.folderId)) : false;
      var wrap = el("div", "cso-nav-folder " + (opts.cls || "") + (isActive ? " is-current" : ""));
      var btn = el("button", "cso-nav-folder-btn" + (isActive ? " is-active" : ""));
      btn.type = "button";
      if (opts.btnId) btn.id = opts.btnId;
      if (subs.length) btn.setAttribute("aria-expanded", String(isExpanded));
      if (isActive) btn.setAttribute("aria-current", "page");
      if (opts.tooltip) btn.title = opts.tooltip;

      var left = el("span", "cso-nav-folder-left");
      left.appendChild(el("span", "cso-nav-folder-icon", opts.icon));
      left.appendChild(el("span", "cso-nav-folder-title", opts.title));

      var right = el("span", "cso-nav-folder-right");
      if (opts.kbd) right.appendChild(el("kbd", "cs-kbd", opts.kbd));
      if (opts.badge !== undefined && opts.badge !== null) {
        right.appendChild(el("span", "cso-nav-count cso-tabular", String(opts.badge)));
      }
      right.appendChild(createChevronEl(isExpanded, !subs.length));
      btn.appendChild(left);
      btn.appendChild(right);

      btn.addEventListener("click", function () {
        if (subs.length) {
          if (CSOState.expandedFolders.has(opts.folderId)) CSOState.expandedFolders.delete(opts.folderId);
          else CSOState.expandedFolders.add(opts.folderId);
          persistOpenGroups();
        }
        if (typeof opts.onClick === "function") opts.onClick(isActive);
        if (window.innerWidth <= 900) closeMobileDrawer();
      });

      wrap.appendChild(btn);
      if (subs.length) {
        var modList = el("div", "cso-nav-modules" + (isExpanded ? "" : " is-collapsed"));
        if (opts.listId) modList.id = opts.listId;
        modList.hidden = !isExpanded;
        filteredSubs.forEach(function (sub) {
          if (sub.sep) {
            modList.appendChild(el("div", "cso-nav-jobs-sector-sep", sub.sep));
            return;
          }
          var sBtn = el("button", "cso-nav-mod-btn" + (sub.isSector ? " cso-nav-mod-btn--sector" : "") + (sub.active ? " is-active" : ""));
          sBtn.type = "button";
          if (sub.titleAttr) sBtn.title = sub.titleAttr;
          sBtn.appendChild(el("span", "cso-nav-mod-num", sub.num));
          sBtn.appendChild(el("span", "cso-nav-mod-title", sub.title));
          sBtn.appendChild(el("span", "cso-nav-mod-tag" + (sub.live === false ? "" : " is-live") + (sub.tabular ? " cso-tabular" : ""), String(sub.tag)));
          sBtn.addEventListener("click", function () {
            sub.onClick();
            if (window.innerWidth <= 900) closeMobileDrawer();
          });
          modList.appendChild(sBtn);
        });
        wrap.appendChild(modList);
      }
      dom.accordionNav.appendChild(wrap);
    }

    // 1) Overview & Live Monitor (default view)
    addNavGroup({
      folderId: OV_FOLDER_ID,
      cls: "cso-nav-command-overview",
      icon: "\uD83D\uDCCA",
      title: "Overview & Live Monitor",
      keywords: "command overview telemetry dashboard ops sentinel health cache",
      tooltip: "Overview & Live Monitor — real-time D1 & edge telemetry (Alt+0)",
      kbd: "Alt 0",
      isActive: CSOState.activeModuleId === OV_MODULE_ID,
      onClick: function () { selectModule(OV_FOLDER_ID, OV_MODULE_ID); }
    });

    // 2) Homepage
    var wsActive = CSOState.activeFolderId === WS_FOLDER_ID && CSOState.activeWebStudioSubTab === "homepage";
    addNavGroup({
      folderId: HS_FOLDER_ID,
      cls: "cso-nav-web-studio",
      btnId: "navTabHomepage",
      icon: "\uD83C\uDFE0",
      title: "Homepage",
      keywords: "homepage hero metrics featured highlights quick links blocks ticker",
      tooltip: "Homepage — hero metrics, featured highlights & quick links (Alt+6)",
      badge: CSOState.homepageCount === null ? "\u2026" : CSOState.homepageCount,
      isActive: wsActive,
      onClick: function () { openWebStudio("homepage"); }
    });

    // 3) Jobs (all 6 categories + PDF-to-Post)
    var jobsActive = CSOState.activeFolderId === "folder-jobs-careers";
    var jobsSubs = [
      { num: "01", title: "All Jobs (D1)", tag: "D1", kw: "all jobs published draft", active: jobsActive && CSOState.activeJobsSubTab === "articles" && !CSOState.activeJobsSectorId, onClick: function () { openJobsPublishingStudio("articles", ""); } },
      { num: "02", title: "+ Add New / PDF-to-Post", tag: "PDF", kw: "new job alert pdf to post auto extractor", active: jobsActive && CSOState.activeJobsSubTab === "new", onClick: function () { openJobsPublishingStudio("new", ""); } },
      { num: "03", title: "3-Layer Taxonomy & Snippets", tag: "L1-L3", kw: "taxonomy hierarchy snippets", active: jobsActive && CSOState.activeJobsSubTab === "taxonomy", onClick: function () { openJobsPublishingStudio("taxonomy", ""); } },
      { sep: "6 Public /jobs/* Categories" }
    ].concat(DEFAULT_JOBS_SECTORS.map(function (sec) {
      return {
        num: sec.icon,
        title: sec.title_en,
        tag: sec.slug,
        kw: sec.slug + " " + sec.title_en,
        isSector: true,
        tabular: true,
        active: jobsActive && CSOState.activeJobsSubTab === "articles" && CSOState.activeJobsSectorId === sec.id,
        onClick: function () { openJobsPublishingStudio("articles", sec.id); }
      };
    }));
    addNavGroup({
      folderId: "folder-jobs-careers",
      listId: "jobsSidebarSubnav",
      icon: "\uD83D\uDCBC",
      title: "Jobs",
      keywords: "jobs recruitment teaching odisha govt central walkin private apprenticeships pdf",
      tooltip: "Jobs Publishing House — 6 categories + PDF-to-Post (Alt+1)",
      badge: CSOState.jobsCount === null ? "\u2026" : CSOState.jobsCount,
      isActive: jobsActive,
      subs: jobsSubs,
      onClick: function (wasActive) { if (!wasActive) openJobsPublishingStudio("articles", ""); else renderNavigationTree(); }
    });

    // 4) Careers (editorial career guides & blog posts)
    var crActive = CSOState.activeFolderId === CR_FOLDER_ID || CSOState.activeModuleId === CR_MODULE_ID;
    var crSubs = [
      { num: "01", title: "Published & Draft Guides", tag: "D1", kw: "career guides blog posts", active: crActive && CSOState.activeCareersSubTab === "list" && !CSOState.activeCareersTrackSlug, onClick: function () { openCareersPublishingStudio("list", ""); } },
      { num: "02", title: "3-Layer Career Hierarchy", tag: "L1-L3", kw: "taxonomy career tracks", active: crActive && CSOState.activeCareersSubTab === "taxonomy", onClick: function () { openCareersPublishingStudio("taxonomy", ""); } },
      { num: "03", title: "+ Publish New Career Guide", tag: "NEW", kw: "new career guide", active: crActive && CSOState.activeCareersSubTab === "new", onClick: function () { openCareersPublishingStudio("new", ""); } }
    ];
    addNavGroup({
      folderId: CR_FOLDER_ID,
      listId: "careersSidebarSubnav",
      btnId: "navTabCareers",
      cls: "cso-nav-careers-studio",
      icon: "\uD83E\uDDED",
      title: "Careers",
      keywords: "careers editorial career guides blog roadmaps",
      tooltip: "Careers Publishing House (Alt+8)",
      badge: CSOState.careersCount === null ? "\u2026" : CSOState.careersCount,
      isActive: crActive,
      subs: crSubs,
      onClick: function (wasActive) { if (!wasActive) openCareersPublishingStudio("list", ""); else renderNavigationTree(); }
    });

    // 5) Schemes & Benefits
    var schActive = CSOState.activeFolderId === "folder-schemes-benefits";
    var schSubs = [
      { num: "01", title: "Published & Draft Schemes", tag: "D1", kw: "schemes welfare scholarships", active: schActive && CSOState.activeSchemesSubTab === "articles", onClick: function () { openSchemesPublishingStudio("articles", ""); } },
      { num: "02", title: "3-Layer Welfare Hierarchy", tag: "L1-L3", kw: "taxonomy welfare domains", active: schActive && CSOState.activeSchemesSubTab === "taxonomy", onClick: function () { openSchemesPublishingStudio("taxonomy", ""); } },
      { num: "03", title: "+ Publish New Scheme Guide", tag: "NEW", kw: "new scheme guide", active: schActive && CSOState.activeSchemesSubTab === "new", onClick: function () { openSchemesPublishingStudio("new", ""); } }
    ];
    addNavGroup({
      folderId: "folder-schemes-benefits",
      listId: "schemesSidebarSubnav",
      icon: "\uD83C\uDFDB\uFE0F",
      title: "Schemes & Benefits",
      keywords: "schemes benefits welfare scholarship guides",
      tooltip: "Schemes & Benefits Publishing House (Alt+2)",
      badge: CSOState.schemesCount === null ? "\u2026" : CSOState.schemesCount,
      isActive: schActive,
      subs: schSubs,
      onClick: function (wasActive) { if (!wasActive) openSchemesPublishingStudio("articles", ""); else renderNavigationTree(); }
    });

    // 6) Study Library (4 dedicated subpages: Syllabus, PYQs, Subject Notes, Exams & Results)
    var stActive = CSOState.activeFolderId === "folder-study-library";
    var stSubs = [
      { num: "01", title: "All Study Resources", tag: "D1", kw: "study library resources", active: stActive && CSOState.activeStudySubTab === "articles" && !CSOState.activeStudyTrackId, onClick: function () { openStudyPublishingStudio("articles", ""); } },
      { num: "02", title: "4-Track Hierarchy & Snippets", tag: "L1-L3", kw: "taxonomy snippets", active: stActive && CSOState.activeStudySubTab === "taxonomy", onClick: function () { openStudyPublishingStudio("taxonomy", ""); } },
      { num: "03", title: "Reader Doubts & PYQ Queue", tag: "Q&A", kw: "doubts pyq queue", active: stActive && CSOState.activeStudySubTab === "doubts", onClick: function () { openStudyPublishingStudio("doubts", ""); } },
      { num: "04", title: "+ Publish Study Resource", tag: "NEW", kw: "new study resource", active: stActive && CSOState.activeStudySubTab === "new", onClick: function () { openStudyPublishingStudio("new", ""); } },
      { sep: "4 Dedicated Subpages" }
    ].concat(DEFAULT_STUDY_TRACKS.map(function (trk) {
      return {
        num: trk.icon,
        title: trk.title_en,
        tag: trk.slug,
        kw: trk.slug + " " + trk.title_en,
        isSector: true,
        tabular: true,
        active: stActive && CSOState.activeStudySubTab === "articles" && CSOState.activeStudyTrackId === trk.id,
        onClick: function () { openStudyPublishingStudio("articles", trk.id); }
      };
    }));
    addNavGroup({
      folderId: "folder-study-library",
      listId: "studyLibrarySidebarSubnav",
      icon: "\uD83D\uDCDA",
      title: "Study Library",
      keywords: "study library syllabus pyq subject notes exams results",
      tooltip: "Study Library — Syllabus, PYQs, Subject Notes, Exams & Results (Alt+3)",
      badge: CSOState.studyCount === null ? "\u2026" : CSOState.studyCount,
      isActive: stActive,
      subs: stSubs,
      onClick: function (wasActive) { if (!wasActive) openStudyPublishingStudio("articles", ""); else renderNavigationTree(); }
    });

    // 7) Utilities (status & preset management for the 4 active tools)
    var utActive = CSOState.activeFolderId === UT_FOLDER_ID || CSOState.activeModuleId === UT_MODULE_ID;
    addNavGroup({
      folderId: UT_FOLDER_ID,
      btnId: "navTabUtilities",
      icon: "\uD83D\uDEE0\uFE0F",
      title: "Utilities",
      keywords: "utilities age calculator photo resizer schemes eligibility finder 30 district atlas",
      tooltip: "Utilities — status & preset management for 4 active tools",
      badge: 4,
      isActive: utActive,
      onClick: function () { openUtilitiesStudio(); }
    });

    // 8) Community (5-channel moderation queue: Approve / Reject / Delete)
    var cmActive = CSOState.activeFolderId === "folder-community";
    var cmSubs = [
      { num: "01", title: "Moderation Queue (Approve/Reject)", tag: String(CSOState.communityModerationCount || 0), kw: "moderation queue approve reject delete pending", active: cmActive && CSOState.activeCommunitySubTab === "safety", onClick: function () { openCommunityPublishingStudio("safety", ""); } },
      { num: "02", title: "Community Feed & Spotlights", tag: "D1", kw: "community feed spotlights", active: cmActive && CSOState.activeCommunitySubTab === "feed" && !CSOState.activeCommunityChannelId, onClick: function () { openCommunityPublishingStudio("feed", ""); } },
      { num: "03", title: "5-Channel Hierarchy", tag: "L1-L3", kw: "5-channel hierarchy taxonomy", active: cmActive && CSOState.activeCommunitySubTab === "taxonomy", onClick: function () { openCommunityPublishingStudio("taxonomy", ""); } },
      { num: "04", title: "Pro & Permanent Rewards", tag: "XP", kw: "rewards xp pro", active: cmActive && CSOState.activeCommunitySubTab === "rewards", onClick: function () { openCommunityPublishingStudio("rewards", ""); } }
    ];
    addNavGroup({
      folderId: "folder-community",
      listId: "communitySidebarSubnav",
      icon: "\uD83D\uDC65",
      title: "Community",
      keywords: "community 5-channel moderation queue approve reject delete",
      tooltip: "Community — 5-channel moderation queue (Alt+4)",
      badge: CSOState.communityModerationCount || CSOState.communityCount || 0,
      isActive: cmActive,
      subs: cmSubs,
      onClick: function (wasActive) { if (!wasActive) openCommunityPublishingStudio("safety", ""); else renderNavigationTree(); }
    });

    // 9) About & Legal (Aim, Creator, Editorial Policy, Privacy, Terms, Disclaimer, Contact)
    var abActive = CSOState.activeFolderId === WS_FOLDER_ID && CSOState.activeWebStudioSubTab === "legal";
    addNavGroup({
      folderId: "folder-about",
      btnId: "navTabAboutLegal",
      icon: "\u2139\uFE0F",
      title: "About & Legal",
      keywords: "about legal aim creator editorial policy privacy terms disclaimer contact",
      tooltip: "About & Legal — Aim, Creator, Editorial Policy, Privacy, Terms, Disclaimer, Contact (Alt+5)",
      badge: CSOState.aboutCount === null ? "\u2026" : CSOState.aboutCount,
      isActive: abActive,
      onClick: function () { openWebStudio("legal", "about_studio"); }
    });

    // 10) Media / PDF Vault & Broadcast / QR Studio
    var fmActive = CSOState.activeFolderId === FM_FOLDER_ID || CSOState.activeModuleId === FM_MODULE_ID;
    var bcActive = CSOState.activeFolderId === BC_FOLDER_ID || CSOState.activeModuleId === BC_MODULE_ID;
    var soActive = CSOState.activeFolderId === SO_FOLDER_ID || CSOState.activeModuleId === SO_MODULE_ID;
    addNavGroup({
      folderId: FM_FOLDER_ID,
      btnId: "navTabMediaBroadcast",
      icon: "\uD83D\uDCC1",
      title: "Media Vault & Broadcast",
      keywords: "media pdf vault r2 broadcast qr studio weekly digest system security ops",
      tooltip: "Media / PDF Vault & Broadcast / QR Studio",
      badge: CSOState.filesCount === null ? "\u2026" : CSOState.filesCount,
      isActive: fmActive || bcActive || soActive,
      subs: [
        { num: "01", title: "Media / PDF Vault (R2)", tag: "R2", kw: "media pdf vault r2 uploads", active: fmActive, onClick: function () { openFileManager(); } },
        { num: "02", title: "Broadcast & QR Studio", tag: "QR", kw: "broadcast qr flyer weekly digest whatsapp telegram", active: bcActive, onClick: function () { openBroadcastStudio(); } },
        { num: "03", title: "System, Security & Ops", tag: "OPS", kw: "system security audit logs cache purge", active: soActive, onClick: function () { openSystemOps("security"); } }
      ],
      onClick: function (wasActive) { if (!wasActive) openFileManager(); else renderNavigationTree(); }
    });

    if (dom.searchCountBadge) {
      if (query) {
        dom.searchCountBadge.hidden = false;
        dom.searchCountBadge.textContent = String(matchCount);
      } else {
        dom.searchCountBadge.hidden = true;
      }
    }
    if (dom.moduleSearchClearBtn) {
      dom.moduleSearchClearBtn.hidden = !query;
    }
    dom.accordionNav.scrollTop = prevNavScroll;
  }

  function persistOpenGroups() {
    try { localStorage.setItem('cso_open_sidebar_groups', JSON.stringify(Array.from(CSOState.expandedFolders))); } catch (_e) {}
  }

  function setSidebarCollapsed(collapsed) {
    if (dom.shell) dom.shell.classList.toggle('cso-sidebar-collapsed', !!collapsed);
    document.body.classList.toggle('cso-sidebar-collapsed', !!collapsed);
    if (dom.sidebarToggleBtn) dom.sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    try { localStorage.setItem('cso_sidebar_collapsed', collapsed ? '1' : '0'); } catch (_e) {}
  }

  function showWorkspacePanel() {
    var ws = dom.workspaceRoot || document.getElementById('workspaceRoot');
    var fss = document.getElementById('cso-full-site-sync-root');
    var bc = document.getElementById('cso-broadcast-studio-root');
    if (fss) { fss.hidden = true; fss.classList.remove('is-active'); }
    if (bc) { bc.hidden = true; bc.classList.remove('is-active'); }
    if (ws) { ws.hidden = false; ws.classList.add('is-active'); }
  }

  function resolveModuleTarget(targetId) {
    if (isUtilitiesStudioId(targetId)) return { folderId: UT_FOLDER_ID, moduleId: UT_MODULE_ID };
    if (isBroadcastStudioId(targetId)) return { folderId: BC_FOLDER_ID, moduleId: BC_MODULE_ID };
    if (isCareersStudioId(targetId)) return { folderId: CR_FOLDER_ID, moduleId: CR_MODULE_ID };
    if (isInformativeGuidesId(targetId)) return { folderId: IG_FOLDER_ID, moduleId: IG_MODULE_ID };
    if (isHomepageStudioId(targetId)) return { folderId: WS_FOLDER_ID, moduleId: WS_MODULE_ID };
    if (isWebStudioId(targetId)) return { folderId: WS_FOLDER_ID, moduleId: WS_MODULE_ID };
    if (isFileManagerId(targetId)) return { folderId: FM_FOLDER_ID, moduleId: FM_MODULE_ID };
    if (isSystemOpsId(targetId)) return { folderId: SO_FOLDER_ID, moduleId: SO_MODULE_ID };
    if (isCandidateHubId(targetId)) return { folderId: CH_FOLDER_ID, moduleId: CH_MODULE_ID };
    if (isOverviewId(targetId)) return { folderId: OV_FOLDER_ID, moduleId: OV_MODULE_ID };
    if (!masterNavigationSchema || !Array.isArray(masterNavigationSchema.folders) || !masterNavigationSchema.folders.length) return null;
    for (var i = 0; i < masterNavigationSchema.folders.length; i++) {
      var f = masterNavigationSchema.folders[i];
      if (f.id === targetId || f.slug === targetId) return { folderId: f.id, moduleId: f.id };
      var m = (f.modules || []).find(function (x) { return x.id === targetId; });
      if (m) return { folderId: f.id, moduleId: m.id };
    }
    return null;
  }

  function goDashboardHome() {
    if (window.CSOCommandSuite && typeof window.CSOCommandSuite.setTab === 'function') {
      window.CSOCommandSuite.setTab('overview');
    } else {
      selectModule(OV_FOLDER_ID, OV_MODULE_ID);
    }
    if (dom.workspaceRoot && dom.workspaceRoot.scrollIntoView) {
      dom.workspaceRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openCommandOverview() {
    CSOState.activeFolderId = OV_FOLDER_ID;
    CSOState.activeModuleId = OV_MODULE_ID;
    try { localStorage.setItem('cso_active_module_id', OV_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#command-overview' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#command-overview');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Executive Command Suite';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Command Overview';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Command Overview';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live D1 / R2';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOCommandSuite) {
      window.CSOCommandSuite.render(dom.workspaceRoot, dom.moduleHeaderActions);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Command Overview unavailable'));
      card.appendChild(el('p', '', 'The Command Suite script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openHomepageStudio() {
    openWebStudio('homepage');
  }

  function openWebStudio(initialTab, initialLegalView) {
    var tabKey = initialTab || CSOState.activeWebStudioSubTab || 'homepage';
    CSOState.activeFolderId = WS_FOLDER_ID;
    CSOState.activeModuleId = WS_MODULE_ID;
    CSOState.activeWebStudioSubTab = tabKey;
    CSOState.expandedFolders.add(WS_FOLDER_ID);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', WS_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#web-studio' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#web-studio');
    }
    var subLabels = { homepage: 'Homepage & Blocks', legal: 'Institutional & Legal Pages', snippets: 'Global Snippets & Menus' };
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Web & Page Studio';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = subLabels[tabKey] || 'Web & Page Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Web & Page Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live D1 · Edge HTML';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOWebStudio) {
      window.CSOWebStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, initialLegalView);
    } else if (window.CSOHomepageStudio) {
      window.CSOHomepageStudio.render(dom.workspaceRoot, dom.moduleHeaderActions);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Web & Page Studio unavailable'));
      card.appendChild(el('p', '', 'The Web & Page Studio script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openFileManager() {
    CSOState.activeFolderId = FM_FOLDER_ID;
    CSOState.activeModuleId = FM_MODULE_ID;
    try { localStorage.setItem('cso_active_module_id', FM_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#file-manager' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#file-manager');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'File & Media Manager';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Cloudflare R2 Storage';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'File & Media Manager';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'R2 CSO_FILES · /files/:key';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOFileManager) {
      window.CSOFileManager.render(dom.workspaceRoot, dom.moduleHeaderActions);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'File & Media Manager unavailable'));
      card.appendChild(el('p', '', 'The File Manager script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openSystemOps(initialTab) {
    var tabKey = initialTab || CSOState.activeSystemOpsSubTab || 'security';
    CSOState.activeFolderId = SO_FOLDER_ID;
    CSOState.activeModuleId = SO_MODULE_ID;
    CSOState.activeSystemOpsSubTab = tabKey;
    CSOState.expandedFolders.add(SO_FOLDER_ID);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', SO_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#system-ops' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#system-ops');
    }
    var subLabels = { security: 'Security & Audit Logs', system: 'System, Flags & SEO', billing: 'Payments & Ads' };
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'System, Security & Billing';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = subLabels[tabKey] || 'Security & Audit Logs';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'System, Security & Billing';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Edge Guard · Live D1';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOSystemOps) {
      window.CSOSystemOps.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'System & Security Ops unavailable'));
      card.appendChild(el('p', '', 'The System Ops script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openCandidateHubStudio(initialTab) {
    CSOState.activeFolderId = CH_FOLDER_ID;
    CSOState.activeModuleId = CH_MODULE_ID;
    try { localStorage.setItem('cso_active_module_id', CH_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#candidate-hub' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#candidate-hub');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Candidate Hub';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Roster, Governance & UI Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Candidate Hub';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live D1 / R2';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOCandidateHubStudio) {
      window.CSOCandidateHubStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, initialTab || 'roster');
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Candidate Hub Studio unavailable'));
      card.appendChild(el('p', '', 'The Candidate Hub script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openCareersPublishingStudio(initialTab, initialTrackSlug) {
    var tabKey = initialTab || 'list';
    CSOState.activeFolderId = CR_FOLDER_ID;
    CSOState.activeModuleId = CR_MODULE_ID;
    CSOState.activeCareersSubTab = tabKey;
    CSOState.activeCareersTrackSlug = tabKey === 'list' ? (initialTrackSlug || '') : '';
    CSOState.expandedFolders.add(CR_FOLDER_ID);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', CR_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#careers-studio' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#careers-studio');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Careers';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Careers Publishing House';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Careers Publishing House';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live Synced · Public Careers ▾';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOCareersPublishingStudio) {
      window.CSOCareersPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeCareersTrackSlug);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Careers Publishing House unavailable'));
      card.appendChild(el('p', '', 'The Careers Publishing Studio script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function openInformativeGuidesStudio(initialTab, existingGuide) {
    var tabKey = initialTab || 'all';
    CSOState.activeFolderId = IG_FOLDER_ID;
    CSOState.activeModuleId = IG_MODULE_ID;
    CSOState.activeGuidesSubTab = tabKey === 'new' ? 'all' : tabKey;
    CSOState.expandedFolders.add(IG_FOLDER_ID);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', IG_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#informative-guides' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#informative-guides');
    }
    var subLabels = {
      all: 'All Articles & Guides',
      'how-to': 'Step-by-Step How-To Guides',
      'exam-strategy': 'Exam Strategy & Study Handbooks',
      'citizen-scheme': 'Citizen & Scheme Explainers',
      'odisha-gk': 'Odisha GK & Heritage',
      drafts: 'Drafts',
      new: 'New Informative Article / Guide'
    };
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Informative Articles & Guides';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = subLabels[tabKey] || 'All Articles & Guides';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = tabKey === 'new' ? 'New Informative Article / Guide' : 'Informative Articles & Guides';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live /guides/ · R2 · Vectorize';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOGuidesPublishingStudio) {
      if (tabKey === 'new' || existingGuide) {
        window.CSOGuidesPublishingStudio.renderComposer(dom.workspaceRoot, dom.moduleHeaderActions, existingGuide || null, {
          onBack: function () { openInformativeGuidesStudio(CSOState.activeGuidesSubTab || 'all'); }
        });
      } else {
        window.CSOGuidesPublishingStudio.renderFolderView(dom.workspaceRoot, dom.moduleHeaderActions, tabKey);
      }
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Informative Articles & Guides Studio unavailable'));
      card.appendChild(el('p', '', 'The Guides Publishing Studio script failed to load. Reload the page.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function refreshGuideCount() {
    fetch('/api/admin/guides?limit=1', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.counts) {
          CSOState.guidesCount = Number(d.counts.all || 0);
          CSOState.guidesSubCounts = d.counts;
          renderNavigationTree();
        }
      })
      .catch(function () {});
  }
  window.CSOStudioRefreshGuideCount = refreshGuideCount;
  window.CSOStudioUpdateGuideCounts = function (counts) {
    if (!counts || typeof counts !== 'object') return;
    CSOState.guidesCount = Number(counts.all || 0);
    CSOState.guidesSubCounts = counts;
    renderNavigationTree();
  };

  function refreshHomepageCount() {
    fetch('/api/admin/jobs/taxonomy', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.nodes)) {
          CSOState.jobsSectorNodes = d.nodes.filter(function (n) { return Number(n.level) === 1; });
          renderNavigationTree();
        }
      })
      .catch(function () {});
    fetch('/api/admin/schemes/taxonomy', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.nodes)) {
          CSOState.schemesCategoryNodes = d.nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
          renderNavigationTree();
        }
      })
      .catch(function () {});
    fetch('/api/admin/study/taxonomy', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.nodes)) {
          CSOState.studyTrackNodes = d.nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
          renderNavigationTree();
        }
      })
      .catch(function () {});
    fetch('/api/admin/community/taxonomy', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.nodes)) {
          CSOState.communityChannelNodes = d.nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
          renderNavigationTree();
        }
      })
      .catch(function () {});
    fetch('/api/admin/careers', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.stats) { CSOState.careersCount = d.stats.total; }
        if (d && d.taxonomy && Array.isArray(d.taxonomy.tracks)) {
          CSOState.careersTrackNodes = d.taxonomy.tracks;
        }
        if (d && Array.isArray(d.items)) {
          var tMap = {};
          d.items.forEach(function (it) {
            if (it && it.track_slug && it.status === 'published') tMap[it.track_slug] = (tMap[it.track_slug] || 0) + 1;
          });
          CSOState.careersTrackCounts = tMap;
        }
        if (d) renderNavigationTree();
      })
      .catch(function () {});
    fetch('/api/admin/homepage-blocks', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.stats) { CSOState.homepageCount = d.stats.published; renderNavigationTree(); }
      })
      .catch(function () {});
    fetch('/api/admin/candidates?limit=1', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.kpis) { CSOState.candidateCount = d.kpis.total_candidates; renderNavigationTree(); }
      })
      .catch(function () {});
    refreshGuideCount();
  }

  function openBroadcastStudio() {
    CSOState.activeFolderId = BC_FOLDER_ID;
    CSOState.activeModuleId = BC_MODULE_ID;
    CSOState.expandedFolders.add(FM_FOLDER_ID);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', BC_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#broadcast-studio' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#broadcast-studio');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Media Vault & Broadcast';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Broadcast & QR Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Broadcast & QR Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Weekly Digest · QR Flyer';
    renderNavigationTree();
    clearNode(dom.moduleHeaderActions);
    var ws = dom.workspaceRoot || document.getElementById('workspaceRoot');
    var fss = document.getElementById('cso-full-site-sync-root');
    var bc = document.getElementById('cso-broadcast-studio-root');
    if (ws) { ws.hidden = true; ws.classList.remove('is-active'); }
    if (fss) { fss.hidden = true; fss.classList.remove('is-active'); }
    if (bc) { bc.hidden = false; bc.classList.add('is-active'); }
    var backBtn = document.getElementById('btnBroadcastBackOverview');
    if (backBtn && !backBtn.dataset.boundAdminBack) {
      backBtn.dataset.boundAdminBack = '1';
      backBtn.addEventListener('click', function () { selectModule(OV_FOLDER_ID, OV_MODULE_ID); });
    }
  }

  function openUtilitiesStudio() {
    CSOState.activeFolderId = UT_FOLDER_ID;
    CSOState.activeModuleId = UT_MODULE_ID;
    try { localStorage.setItem('cso_active_module_id', UT_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#utilities-studio' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#utilities-studio');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Utilities';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = '4 Active Tools & Presets';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Utilities — Status & Preset Manager';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '4 Active Tools';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);

    var openPub = el('a', 'cso-pill-btn', 'Open /utilities/ ↗');
    openPub.href = '/utilities/';
    openPub.target = '_blank';
    openPub.rel = 'noopener noreferrer';
    dom.moduleHeaderActions.appendChild(openPub);

    var tools = [
      { key: 'age_calculator', icon: '🎂', title: 'Age-on-Cutoff Calculator', hash: '#age-calculator', presetLabel: 'Default Cutoff Preset', defaultPreset: '01-01-2026 · OPSC / OSSC / OSSSC' },
      { key: 'photo_resizer', icon: '🖼️', title: 'Photo & Signature Resizer', hash: '#photo-resizer', presetLabel: 'Default Target Preset', defaultPreset: 'Photo 20–50 KB (200×230px) · Sign 10–20 KB' },
      { key: 'schemes_finder', icon: '🏛️', title: 'Schemes Eligibility Finder', hash: '#schemes-finder', presetLabel: 'Default State Filter', defaultPreset: 'All Odisha Citizens · Income & Category Match' },
      { key: 'odisha_atlas', icon: '🗺️', title: '30-District & 314-Block Atlas', hash: '#odisha-atlas', presetLabel: 'Default Atlas View', defaultPreset: '30 Districts · 314 Blocks · Live D1 Sync' }
    ];

    var stored = {};
    try { stored = JSON.parse(localStorage.getItem('cso_utilities_presets') || '{}') || {}; } catch (_) { stored = {}; }

    var wrap = el('section', 'studio-card cso-card cso-utilities-studio');
    var head = el('div', 'cso-ca-card-head');
    head.appendChild(el('h2', 'cso-ca-heading', 'Utilities — 4 Active Public Tools'));
    head.appendChild(el('p', 'cso-ca-subhead', 'Manage active status and default presets for the 4 active tools on /utilities/.'));
    wrap.appendChild(head);

    var grid = el('div', 'cso-utilities-grid');
    tools.forEach(function (t) {
      var cfg = stored[t.key] || { enabled: true, preset: t.defaultPreset };
      var card = el('article', 'cso-utility-card');
      var top = el('div', 'cso-utility-card-top');
      top.appendChild(el('strong', 'cso-utility-card-title', t.icon + ' ' + t.title));
      var badge = el('span', 'cso-pill-badge', cfg.enabled ? 'Live' : 'Paused');
      top.appendChild(badge);
      card.appendChild(top);

      var lbl = el('label', 'cso-form-label', t.presetLabel);
      var inp = el('input', 'cso-form-input');
      inp.type = 'text';
      inp.value = cfg.preset || t.defaultPreset;
      card.appendChild(lbl);
      card.appendChild(inp);

      var actions = el('div', 'cso-utility-card-actions');
      var toggleBtn = el('button', 'cso-pill-btn', cfg.enabled ? 'Pause Tool' : 'Enable Tool');
      toggleBtn.type = 'button';
      toggleBtn.addEventListener('click', function () {
        cfg.enabled = !cfg.enabled;
        badge.textContent = cfg.enabled ? 'Live' : 'Paused';
        toggleBtn.textContent = cfg.enabled ? 'Pause Tool' : 'Enable Tool';
        stored[t.key] = cfg;
        try { localStorage.setItem('cso_utilities_presets', JSON.stringify(stored)); } catch (_) {}
        showToast(t.title + (cfg.enabled ? ' enabled.' : ' paused.'));
      });
      var saveBtn = el('button', 'cso-btn cso-btn-primary', 'Save Preset');
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', function () {
        cfg.preset = inp.value.trim() || t.defaultPreset;
        stored[t.key] = cfg;
        try { localStorage.setItem('cso_utilities_presets', JSON.stringify(stored)); } catch (_) {}
        showToast('Saved preset for ' + t.title);
      });
      var viewLink = el('a', 'cso-pill-btn', 'Preview ↗');
      viewLink.href = '/utilities/' + t.hash;
      viewLink.target = '_blank';
      viewLink.rel = 'noopener noreferrer';
      actions.append(toggleBtn, saveBtn, viewLink);
      card.appendChild(actions);
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    dom.workspaceRoot.appendChild(wrap);
  }

  function selectModule(folderId, moduleId) {
    if (isUtilitiesStudioId(moduleId) || isUtilitiesStudioId(folderId)) { openUtilitiesStudio(); return; }
    if (isBroadcastStudioId(moduleId) || isBroadcastStudioId(folderId)) { openBroadcastStudio(); return; }
    if (isOverviewId(moduleId) || isOverviewId(folderId)) { openCommandOverview(); return; }
    if (isCareersStudioId(moduleId) || isCareersStudioId(folderId)) { openCareersPublishingStudio(); return; }
    if (isInformativeGuidesId(moduleId) || isInformativeGuidesId(folderId)) { openInformativeGuidesStudio('all'); return; }
    if (isWebStudioId(moduleId) || isWebStudioId(folderId)) { openWebStudio(); return; }
    if (isHomepageStudioId(moduleId) || isHomepageStudioId(folderId)) { openWebStudio('homepage'); return; }
    if (isFileManagerId(moduleId) || isFileManagerId(folderId)) { openFileManager(); return; }
    if (isSystemOpsId(moduleId) || isSystemOpsId(folderId)) { openSystemOps(); return; }
    if (folderId === 'folder-about' || moduleId === 'folder-about') { openWebStudio('legal', 'about_studio'); return; }
    if (isCandidateHubId(moduleId) || isCandidateHubId(folderId)) { openCandidateHubStudio(); return; }
    if (!masterNavigationSchema || !Array.isArray(masterNavigationSchema.folders)) return;
    CSOState.activeFolderId = folderId;
    CSOState.activeModuleId = moduleId;
    CSOState.expandedFolders.add(folderId);
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', moduleId); } catch (_e) {}
    if (window.location.hash !== '#' + moduleId && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + moduleId);
    }

    var folder = masterNavigationSchema.folders.find(function (f) { return f.id === folderId; });
    var mod = folder && folder.modules ? folder.modules.find(function (m) { return m.id === moduleId; }) : null;

    if (folder) {
      var folderDisplayTitle = getFolderDisplayTitle(folder);
      var activeLabel = (mod && mod.title) || folderDisplayTitle;
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = folderDisplayTitle;
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = mod ? mod.title : 'Live D1 Workspace';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = activeLabel;
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = mod ? (folderDisplayTitle || 'Studio') : 'Live D1 Sync';
    }

    renderNavigationTree();
    renderWorkspaceView(folderId, moduleId);
  }

  function openJobsPublishingStudio(initialTab, initialSectorId) {
    var tabKey = initialTab || 'articles';
    CSOState.activeFolderId = 'folder-jobs-careers';
    CSOState.activeModuleId = 'folder-jobs-careers';
    CSOState.activeJobsSubTab = tabKey;
    CSOState.activeJobsSectorId = tabKey === 'articles' ? (initialSectorId || '') : '';
    CSOState.expandedFolders.add('folder-jobs-careers');
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', 'folder-jobs-careers'); } catch (_e) {}
    if (window.location.hash !== '#folder-jobs-careers' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#folder-jobs-careers');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Jobs';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Jobs Publishing House';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Jobs Publishing House';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live Synced · Public Jobs ▾';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOJobsPublishingStudio) {
      window.CSOJobsPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeJobsSectorId);
    }
  }

  function openSchemesPublishingStudio(initialTab, categoryId) {
    var tabKey = initialTab || 'articles';
    CSOState.activeFolderId = 'folder-schemes-benefits';
    CSOState.activeModuleId = 'folder-schemes-benefits';
    CSOState.activeSchemesSubTab = tabKey;
    if (categoryId !== undefined) CSOState.activeSchemesCategoryId = categoryId || '';
    CSOState.expandedFolders.add('folder-schemes-benefits');
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', 'folder-schemes-benefits'); } catch (_e) {}
    if (window.location.hash !== '#folder-schemes-benefits' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#folder-schemes-benefits');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Schemes & Benefits';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Schemes & Welfare Publishing House';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Schemes & Welfare Publishing House';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '3-Layer D1 · R2';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOSchemesPublishingStudio) {
      window.CSOSchemesPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeSchemesCategoryId);
    }
  }

  function openStudyPublishingStudio(initialTab, initialTrackId) {
    var tabKey = initialTab || 'articles';
    CSOState.activeFolderId = 'folder-study-library';
    CSOState.activeModuleId = 'folder-study-library';
    CSOState.activeStudySubTab = tabKey;
    CSOState.activeStudyTrackId = (tabKey === 'articles' && initialTrackId) ? String(initialTrackId) : '';
    CSOState.expandedFolders.add('folder-study-library');
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', 'folder-study-library'); } catch (_e) {}
    if (window.location.hash !== '#folder-study-library' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#folder-study-library');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Study Library';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Study Library Publishing House';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Study Library & Curriculum Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '4-Track D1 · R2';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOStudyPublishingStudio) {
      window.CSOStudyPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeStudyTrackId);
    }
  }

  function openCommunityPublishingStudio(initialTab, initialChannelId) {
    var tabKey = initialTab || 'feed';
    CSOState.activeFolderId = 'folder-community';
    CSOState.activeModuleId = 'folder-community';
    CSOState.activeCommunitySubTab = tabKey;
    CSOState.activeCommunityChannelId = (tabKey === 'feed' && initialChannelId) ? String(initialChannelId) : '';
    CSOState.expandedFolders.add('folder-community');
    persistOpenGroups();
    try { localStorage.setItem('cso_active_module_id', 'folder-community'); } catch (_e) {}
    if (window.location.hash !== '#folder-community' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#folder-community');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Community';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Community Moderation & Publishing Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Community Moderation & Publishing Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '4-Channel Live Sync';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOCommunityPublishingStudio) {
      window.CSOCommunityPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeCommunityChannelId);
    }
  }

  function openAboutPublishingStudio(initialTab) {
    openWebStudio('legal', 'about_studio');
  }

  function renderWorkspaceView(folderId, moduleId) {
    if (folderId === 'folder-jobs-careers' && window.CSOJobsPublishingStudio) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Jobs';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Jobs Publishing House';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Jobs Publishing House';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '3-Layer D1 · R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      window.CSOJobsPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'articles');
      return;
    }
    if (folderId === 'folder-schemes-benefits' && window.CSOSchemesPublishingStudio) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Schemes & Benefits';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Schemes & Welfare Publishing House';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Schemes & Welfare Publishing House';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '3-Layer D1 · R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      window.CSOSchemesPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'articles');
      return;
    }
    if (folderId === 'folder-study-library' && window.CSOStudyPublishingStudio) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Study Library';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Study Library Publishing House';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Study Library & Curriculum Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '3-Layer D1 · R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      window.CSOStudyPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'articles');
      return;
    }
    if (folderId === 'folder-community' && window.CSOCommunityPublishingStudio) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Community';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Community, Interest Circles & Pro Rewards';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Community & Pro Rewards Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live Instant Sync';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      window.CSOCommunityPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'feed');
      return;
    }
    if (folderId === 'folder-about' && window.CSOAboutPublishingStudio) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'About';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Institutional Transparency & Governance Studio';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'About & Institutional Transparency Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live Instant Sync';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      window.CSOAboutPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'pages');
      return;
    }
    var caCard = document.getElementById('cso-ca-publisher-card');
    var jobCard = document.getElementById('cso-job-publisher-card');
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);

    if (window.CSOLive && window.CSOLive.render(folderId, moduleId, dom.workspaceRoot, dom.moduleHeaderActions)) {
      if (caCard && (folderId === 'folder-study-library' || moduleId === 'module-01-001')) {
        caCard.hidden = false;
        dom.workspaceRoot.appendChild(caCard);
        if (window.CSOFastPublish && window.CSOFastPublish.initCurrentAffairsPublisher) {
          window.CSOFastPublish.initCurrentAffairsPublisher(caCard);
        }
      }
      if (jobCard && (folderId === 'folder-jobs-careers' || moduleId === 'module-01-001')) {
        jobCard.hidden = false;
        dom.workspaceRoot.appendChild(jobCard);
        if (window.CSOFastPublish && window.CSOFastPublish.initJobsDirectoryPublisher) {
          window.CSOFastPublish.initJobsDirectoryPublisher(jobCard);
        }
      }
      return;
    }

    var card = el('div', 'cso-empty-state');
    card.appendChild(el('h2', '', 'Module Ready'));
    card.appendChild(el('p', '', 'Select a live editorial section from the navigation tree or use + Create New.'));
    dom.workspaceRoot.appendChild(card);
    if (caCard) {
      caCard.hidden = false;
      dom.workspaceRoot.appendChild(caCard);
      if (window.CSOFastPublish && window.CSOFastPublish.initCurrentAffairsPublisher) {
        window.CSOFastPublish.initCurrentAffairsPublisher(caCard);
      }
    }
    if (jobCard) {
      jobCard.hidden = false;
      dom.workspaceRoot.appendChild(jobCard);
      if (window.CSOFastPublish && window.CSOFastPublish.initJobsDirectoryPublisher) {
        window.CSOFastPublish.initJobsDirectoryPublisher(jobCard);
      }
    }
  }

  function openQuickCreateRoute(targetRoute) {
    if (window.CSOQuickCreate && window.CSOQuickCreate.ROUTE_META && window.CSOQuickCreate.ROUTE_META[targetRoute]) {
      closeCreateDropdown();
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      var qMeta = window.CSOQuickCreate.ROUTE_META[targetRoute];
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = qMeta.folder || 'Quick Create';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = qMeta.title || 'Create Content';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = qMeta.title || 'Create Content';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = qMeta.pill || 'Live D1 / R2';
      window.CSOQuickCreate.open(targetRoute, dom.workspaceRoot, dom.moduleHeaderActions);
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'guides/new' && window.CSOGuidesPublishingStudio) {
      closeCreateDropdown();
      openInformativeGuidesStudio('new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'careers/new' && window.CSOCareersPublishingStudio) {
      closeCreateDropdown();
      openCareersPublishingStudio('new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'jobs/new' && window.CSOJobsPublishingStudio) {
      closeCreateDropdown();
      openJobsPublishingStudio('new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'schemes/new' && window.CSOSchemesPublishingStudio) {
      closeCreateDropdown();
      openSchemesPublishingStudio('new', '');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'study/new' && window.CSOStudyPublishingStudio) {
      closeCreateDropdown();
      openStudyPublishingStudio('new', '');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'nav-manager') {
      closeCreateDropdown();
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Navigation Architecture';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = '8-Hub Header & Categories';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Navigation Manager';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = '8 Hubs · Live D1';
      if (window.CSORestoredModules && window.CSORestoredModules.render) {
        window.CSORestoredModules.render('nav-manager', 'module-nav-004', dom.workspaceRoot, dom.moduleHeaderActions);
      }
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (!window.CSOCms) return;
    var caCard = document.getElementById('cso-ca-publisher-card');
    var jobCard = document.getElementById('cso-job-publisher-card');
    closeCreateDropdown();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);

    var routeLabels = {
      'jobs/new': ['Jobs', 'New Job Alert', 'module-02-001', [['jobs', 'Job Alerts']]],
      'syllabus': ['Study Library', 'Syllabus & PYQ Upload', 'module-03-001', [['syllabus', 'Syllabus'], ['pyq', 'PYQs']]],
      'banner': ['Homepage', 'Homepage Broadcast Banner', 'module-01-001', null]
    };

    var meta = routeLabels[targetRoute] || ['Studio', 'Create Content', 'studio-new', null];
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = meta[0];
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = meta[1];
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = meta[1];
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = meta[0];

    var pill = el('span', 'cso-live-pill', '● Live · D1 / R2');
    dom.moduleHeaderActions.appendChild(pill);

    var host = el('div', 'cms-embed');
    dom.workspaceRoot.appendChild(host);
    window.CSOCms.mount(host, targetRoute, meta[3]);
    if (targetRoute === 'current-affairs/new' && caCard) {
      caCard.hidden = false;
      dom.workspaceRoot.appendChild(caCard);
      if (window.CSOFastPublish && window.CSOFastPublish.initCurrentAffairsPublisher) {
        window.CSOFastPublish.initCurrentAffairsPublisher(caCard);
      }
    }
    if (targetRoute === 'jobs/new' && jobCard) {
      jobCard.hidden = false;
      dom.workspaceRoot.appendChild(jobCard);
      if (window.CSOFastPublish && window.CSOFastPublish.initJobsDirectoryPublisher) {
        window.CSOFastPublish.initJobsDirectoryPublisher(jobCard);
      }
    }
    if (window.innerWidth <= 900) closeMobileDrawer();
  }

  function closeCreateDropdown() {
    if (dom.createNewDropdown) dom.createNewDropdown.hidden = true;
    if (dom.btnCreateNewMenu) dom.btnCreateNewMenu.setAttribute('aria-expanded', 'false');
  }

  var PORTAL_THEMES = [
    { key: 'system', label: 'System', fullLabel: 'System (Auto Light/Dark)' },
    { key: 'dark', label: 'Dark', fullLabel: 'Dark Night' },
    { key: 'reading', label: 'Reading', fullLabel: 'Reading Mode' },
    { key: 'utkal-bharat', label: 'Odisha & Bharat', fullLabel: 'Odisha & Bharat' }
  ];
  var THEME_ORDER = PORTAL_THEMES.map(function (t) { return t.key; });

  function normalizeTheme(raw) {
    var val = String(raw || '').toLowerCase();
    if (val === 'odisha') return 'utkal-bharat';
    if (THEME_ORDER.indexOf(val) !== -1) return val;
    return 'system';
  }

  function resolveEffectiveMode(themeKey) {
    if (themeKey === 'dark') return 'dark';
    if (themeKey === 'reading' || themeKey === 'utkal-bharat') return 'light';
    try {
      return (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    } catch (_e) {
      return 'light';
    }
  }

  function readStoredTheme() {
    try {
      return normalizeTheme(localStorage.getItem('cso_portal_theme'));
    } catch (_e) {
      return 'system';
    }
  }

  function syncThemeButtonUi(safe) {
    if (!dom.themeMenuBtn) return;
    var cur = PORTAL_THEMES.find(function (t) { return t.key === safe; }) || PORTAL_THEMES[0];
    dom.themeMenuBtn.textContent = '';
    var sw = document.createElement('span');
    sw.className = 'cso-theme-swatch is-' + cur.key;
    sw.setAttribute('aria-hidden', 'true');
    dom.themeMenuBtn.appendChild(sw);
    dom.themeMenuBtn.appendChild(document.createTextNode(' ' + cur.label + ' ▾'));
    dom.themeMenuBtn.title = 'Theme: ' + cur.fullLabel + ' (Alt+T)';
  }

  function applyTheme(theme) {
    var safe = normalizeTheme(theme);
    var resolved = resolveEffectiveMode(safe);
    var dataTheme = safe === 'utkal-bharat' ? 'odisha' : safe;
    document.documentElement.setAttribute('data-theme', dataTheme);
    document.documentElement.setAttribute('data-cso-theme', safe);
    document.documentElement.setAttribute('data-cso-resolved-mode', resolved);
    syncThemeButtonUi(safe);
    if (dom.themeMenuPopover) {
      dom.themeMenuPopover.querySelectorAll('.cso-theme-option').forEach(function (opt) {
        opt.setAttribute('aria-checked', opt.getAttribute('data-theme-value') === safe ? 'true' : 'false');
      });
    }
    return safe;
  }

  function closeThemePopover() {
    if (dom.themeMenuPopover) dom.themeMenuPopover.hidden = true;
    if (dom.themeMenuBtn) dom.themeMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function setTheme(theme, persist) {
    var safe = applyTheme(theme);
    if (persist !== false) {
      try { localStorage.setItem('cso_portal_theme', safe); } catch (_e) {}
    }
    return safe;
  }

  function cycleTheme() {
    var cur = normalizeTheme(document.documentElement.getAttribute('data-cso-theme'));
    var idx = THEME_ORDER.indexOf(cur);
    return setTheme(THEME_ORDER[(idx + 1) % THEME_ORDER.length], true);
  }

  window.CSOTheme = {
    THEMES: PORTAL_THEMES,
    getTheme: function () { return normalizeTheme(document.documentElement.getAttribute('data-cso-theme')); },
    getResolvedMode: function () { return resolveEffectiveMode(normalizeTheme(document.documentElement.getAttribute('data-cso-theme'))); },
    setTheme: function (key, persist) { return setTheme(key, persist); },
    apply: function () { return applyTheme(readStoredTheme()); }
  };

  try {
    if (typeof window.matchMedia === 'function') {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onMqChange = function () {
        if (normalizeTheme(document.documentElement.getAttribute('data-cso-theme')) === 'system') {
          document.documentElement.setAttribute('data-cso-resolved-mode', resolveEffectiveMode('system'));
        }
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMqChange);
    }
  } catch (_e) {}

  window.addEventListener('storage', function (e) {
    if (e.key === 'cso_portal_theme' && e.newValue && THEME_ORDER.indexOf(e.newValue) !== -1) {
      applyTheme(e.newValue);
    }
  });

  function closeAdminUserMenu() {
    if (dom.adminUserDropdown) dom.adminUserDropdown.hidden = true;
    if (dom.btnAdminUserMenu) dom.btnAdminUserMenu.setAttribute('aria-expanded', 'false');
  }

  function wireTopbarEvents() {
    if (dom.btnCreateNewMenu && dom.createNewDropdown) {
      dom.btnCreateNewMenu.addEventListener('click', function (e) {
        e.stopPropagation();
        closeAdminUserMenu();
        closeThemePopover();
        var nextHidden = !dom.createNewDropdown.hidden;
        dom.createNewDropdown.hidden = nextHidden;
        dom.btnCreateNewMenu.setAttribute('aria-expanded', String(!nextHidden));
      });

      dom.createNewDropdown.querySelectorAll('[data-create-target]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openQuickCreateRoute(btn.getAttribute('data-create-target'));
        });
      });

      document.addEventListener('click', function (e) {
        if (!dom.createNewDropdown.hidden && !dom.createNewDropdown.contains(e.target) && e.target !== dom.btnCreateNewMenu) {
          closeCreateDropdown();
        }
      });
    }

    if (dom.btnAdminUserMenu && dom.adminUserDropdown) {
      dom.btnAdminUserMenu.addEventListener('click', function (e) {
        e.stopPropagation();
        closeCreateDropdown();
        closeThemePopover();
        var nextHidden = !dom.adminUserDropdown.hidden;
        dom.adminUserDropdown.hidden = nextHidden;
        dom.btnAdminUserMenu.setAttribute('aria-expanded', String(!nextHidden));
      });

      dom.adminUserDropdown.querySelectorAll('[data-admin-menu-action]').forEach(function (item) {
        item.addEventListener('click', function () {
          var action = item.getAttribute('data-admin-menu-action');
          closeAdminUserMenu();
          if (action === 'palette') {
            if (window.CSOCommandSuite && typeof window.CSOCommandSuite.openPalette === 'function') {
              window.CSOCommandSuite.openPalette();
            }
          } else if (action === 'users') {
            selectModule(CH_FOLDER_ID, CH_MODULE_ID);
          } else if (action === 'ops') {
            selectModule(SO_FOLDER_ID, SO_MODULE_ID);
            fetch('/api/admin/purge-caches', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: '{}'
            })
              .then(function (r) { if (r.ok) showToast('Public edge caches purged!', 'ok'); })
              .catch(function () {});
          } else if (action === 'signout') {
            var signOutBtn = document.getElementById('btnSignOut');
            if (signOutBtn) signOutBtn.click();
          }
        });
      });

      document.addEventListener('click', function (e) {
        if (!dom.adminUserDropdown.hidden && dom.adminUserMenuWrap && !dom.adminUserMenuWrap.contains(e.target)) {
          closeAdminUserMenu();
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var wasUserMenuOpen = dom.adminUserDropdown && !dom.adminUserDropdown.hidden;
        closeCreateDropdown();
        closeThemePopover();
        closeAdminUserMenu();
        closeModal();
        closeMobileDrawer();
        if (wasUserMenuOpen && dom.btnAdminUserMenu) dom.btnAdminUserMenu.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        var nextCollapsed = !(dom.shell && dom.shell.classList.contains('cso-sidebar-collapsed'));
        setSidebarCollapsed(nextCollapsed);
      } else if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        goDashboardHome();
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 't' || e.key === 'T')) {
        var tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        e.preventDefault();
        cycleTheme();
      }
    });

    if (dom.themeMenuBtn && dom.themeMenuPopover) {
      dom.themeMenuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextHidden = !dom.themeMenuPopover.hidden;
        dom.themeMenuPopover.hidden = nextHidden;
        dom.themeMenuBtn.setAttribute('aria-expanded', String(!nextHidden));
      });

      dom.themeMenuPopover.querySelectorAll('.cso-theme-option').forEach(function (opt) {
        opt.addEventListener('click', function () {
          setTheme(opt.getAttribute('data-theme-value'));
          closeThemePopover();
        });
      });

      document.addEventListener('click', function (e) {
        if (!dom.themeMenuPopover.hidden && dom.themeMenuWrap && !dom.themeMenuWrap.contains(e.target)) {
          closeThemePopover();
        }
      });
    }

    if (dom.brandHomeBtn) {
      dom.brandHomeBtn.addEventListener('click', goDashboardHome);
      dom.brandHomeBtn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goDashboardHome();
        }
      });
    }

    if (dom.breadcrumbHomeBtn) {
      dom.breadcrumbHomeBtn.addEventListener('click', goDashboardHome);
    }

    if (dom.breadcrumbFolder) {
      dom.breadcrumbFolder.addEventListener('click', function () {
        if (!CSOState.activeFolderId) return;
        if (dom.shell && dom.shell.classList.contains('cso-sidebar-collapsed')) setSidebarCollapsed(false);
        CSOState.expandedFolders.add(CSOState.activeFolderId);
        persistOpenGroups();
        renderNavigationTree();
        var activeFolderEl = dom.accordionNav && dom.accordionNav.querySelector('.cso-nav-folder.is-current');
        if (activeFolderEl && activeFolderEl.scrollIntoView) {
          activeFolderEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    if (dom.sidebarToggleBtn) {
      dom.sidebarToggleBtn.addEventListener('click', function () {
        var nextCollapsed = !(dom.shell && dom.shell.classList.contains('cso-sidebar-collapsed'));
        setSidebarCollapsed(nextCollapsed);
      });
    }

    function syncFromHash() {
      var hashId = (window.location.hash || '').replace(/^#/, '');
      if (!hashId) return;
      var resolved = resolveModuleTarget(hashId);
      if (resolved && resolved.moduleId !== CSOState.activeModuleId) {
        selectModule(resolved.folderId, resolved.moduleId);
      }
    }
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);

    if (dom.moduleSearchInput) {
      dom.moduleSearchInput.addEventListener('input', function (e) {
        CSOState.searchQuery = e.target.value;
        if (window.CSOAdminFullSiteSync && typeof window.CSOAdminFullSiteSync.filterSidebarRail === 'function') {
          window.CSOAdminFullSiteSync.filterSidebarRail(CSOState.searchQuery);
        }
        var advGrp = document.getElementById('csoAdvancedStudiosGroup');
        if (advGrp) advGrp.open = Boolean(CSOState.searchQuery.trim());
        renderNavigationTree();
      });
    }
    if (dom.moduleSearchClearBtn && dom.moduleSearchInput) {
      dom.moduleSearchClearBtn.addEventListener('click', function () {
        dom.moduleSearchInput.value = '';
        CSOState.searchQuery = '';
        if (window.CSOAdminFullSiteSync && typeof window.CSOAdminFullSiteSync.filterSidebarRail === 'function') {
          window.CSOAdminFullSiteSync.filterSidebarRail('');
        }
        var advGrp = document.getElementById('csoAdvancedStudiosGroup');
        if (advGrp) advGrp.open = false;
        renderNavigationTree();
        dom.moduleSearchInput.focus();
      });
    }

    if (dom.btnToggleSidebar) {
      dom.btnToggleSidebar.addEventListener('click', function () {
        if (dom.sidebarConsole && dom.sidebarConsole.classList.contains('is-open')) closeMobileDrawer();
        else openMobileDrawer();
      });
    }
    if (dom.mobileDrawerBackdrop) dom.mobileDrawerBackdrop.addEventListener('click', closeMobileDrawer);
    var drawerCloseBtn = document.getElementById('sidebarCloseBtn');
    if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeMobileDrawer);
    if (dom.btnModalClose) dom.btnModalClose.addEventListener('click', closeModal);
  }

  window.showToast = showToast;
  window.closeModal = closeModal;
  window.selectModule = selectModule;
  window.CSOAiCoAuthor = {
    renderDrawer: function (opts) {
      var o = opts || {};
      var details = document.createElement('details');
      details.className = 'cso-ai-drawer';

      var summary = document.createElement('summary');
      summary.className = 'cso-ai-drawer-summary';
      var titleSpan = document.createElement('span');
      titleSpan.textContent = '\u2728 AI Co-Author (Free Tier)';
      var badgeSpan = document.createElement('span');
      badgeSpan.className = 'cso-ai-badge';
      badgeSpan.textContent = '$0 Free Quota';
      summary.appendChild(titleSpan);
      summary.appendChild(badgeSpan);
      details.appendChild(summary);

      var body = document.createElement('div');
      body.className = 'cso-ai-drawer-body';

      var hint = document.createElement('p');
      hint.className = 'cso-ai-hint';
      hint.textContent = o.hint || 'Paste raw official notice text or enter a topic. Generates bilingual English + ଓଡ଼ିଆ fields using free-tier AI.';
      body.appendChild(hint);

      var textarea = document.createElement('textarea');
      textarea.className = 'cso-ai-textarea';
      textarea.rows = 4;
      textarea.placeholder = o.placeholder || 'Paste notification text, eligibility criteria, or exam topic...';
      body.appendChild(textarea);

      var actions = document.createElement('div');
      actions.className = 'cso-ai-actions';

      var genBtn = document.createElement('button');
      genBtn.type = 'button';
      genBtn.className = 'cso-btn-primary cso-ai-gen-btn';
      genBtn.textContent = '\u2728 Generate Bilingual Draft (Free)';
      actions.appendChild(genBtn);

      var statusEl = document.createElement('span');
      statusEl.className = 'cso-ai-status';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      actions.appendChild(statusEl);
      body.appendChild(actions);

      genBtn.addEventListener('click', function () {
        var raw = textarea.value.trim();
        if (raw.length < 8) {
          statusEl.textContent = 'Enter at least 8 characters of source text or topic.';
          textarea.focus();
          return;
        }
        genBtn.disabled = true;
        genBtn.textContent = 'Generating…';
        statusEl.textContent = 'Contacting free-tier AI…';
        fetch('/api/admin/ai-coauthor', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: o.mode || 'job', input: raw })
        })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (d) {
              if (!r.ok || !d.ok) throw new Error(d.error || 'AI generation failed.');
              return d;
            });
          })
          .then(function (res) {
            if (typeof o.onApply === 'function') o.onApply(res.data || {}, res);
            var u = res.usage || {};
            statusEl.textContent = 'Applied via ' + (res.provider === 'gemini_free' ? 'Gemini 2.5 Flash (Free)' : 'Workers AI') +
              (u.neurons_used !== undefined ? (' · ' + u.neurons_used + ' / ' + (u.daily_limit || 10000) + ' neurons today') : '');
            showToast('AI Co-Author draft applied!', 'ok');
          })
          .catch(function (err) {
            statusEl.textContent = err.message || 'Generation failed.';
            showToast(err.message || 'AI generation failed.', 'crimson');
          })
          .finally(function () {
            genBtn.disabled = false;
            genBtn.textContent = '\u2728 Generate Bilingual Draft (Free)';
          });
      });

      details.appendChild(body);
      return details;
    },
    translateToOdia: function (txt) {
      return window.CSOAiTools ? window.CSOAiTools.translateToOdia(txt) : Promise.reject(new Error('AI Tools unavailable'));
    },
    translateFieldsBatch: function (map) {
      return window.CSOAiTools ? window.CSOAiTools.translateFieldsBatch(map) : Promise.reject(new Error('AI Tools unavailable'));
    },
    suggestMeta: function (txt, kind) {
      return window.CSOAiTools ? window.CSOAiTools.suggestMeta(txt, kind) : Promise.reject(new Error('AI Tools unavailable'));
    },
    createOdiaTranslateBtn: function (opts) {
      return window.CSOAiTools ? window.CSOAiTools.createOdiaTranslateBtn(opts) : document.createDocumentFragment();
    },
    createTranslateAllBtn: function (pairsFn, onDone) {
      return window.CSOAiTools ? window.CSOAiTools.createTranslateAllBtn(pairsFn, onDone) : document.createDocumentFragment();
    },
    renderMetaSuggester: function (opts) {
      return window.CSOAiTools ? window.CSOAiTools.renderMetaSuggester(opts) : document.createDocumentFragment();
    },
    createQuickModeToggle: function (initialOn, onChange) {
      return window.CSOAiTools ? window.CSOAiTools.createQuickModeToggle(initialOn, onChange) : null;
    }
  };
  window.CSOStudio = {
    openRoute: openQuickCreateRoute,
    selectModule: selectModule,
    getActiveFolderId: function () { return CSOState.activeFolderId; },
    getActiveModuleId: function () { return CSOState.activeModuleId; },
    setHomepageCount: function (n) {
      if (CSOState.homepageCount !== n) { CSOState.homepageCount = n; renderNavigationTree(); }
    },
    setCandidateCount: function (n) {
      if (CSOState.candidateCount !== n) { CSOState.candidateCount = n; renderNavigationTree(); }
    },
    setStudyCount: function (n) {
      if (CSOState.studyCount !== n) { CSOState.studyCount = n; renderNavigationTree(); }
    },
    setCommunityCount: function (n) {
      if (CSOState.communityCount !== n) { CSOState.communityCount = n; renderNavigationTree(); }
    },
    setAboutCount: function (n) {
      if (CSOState.aboutCount !== n) { CSOState.aboutCount = n; renderNavigationTree(); }
    },
    setCareersCount: function (n) {
      if (CSOState.careersCount !== n) { CSOState.careersCount = n; renderNavigationTree(); }
    },
    setJobsSubTab: function (tab) {
      if (tab && CSOState.activeJobsSubTab !== tab) { CSOState.activeJobsSubTab = tab; renderNavigationTree(); }
    },
    setJobsSectorNodes: function (nodes) {
      if (!Array.isArray(nodes)) return;
      CSOState.jobsSectorNodes = nodes.filter(function (n) { return Number(n.level) === 1; });
      renderNavigationTree();
    },
    setJobsActiveSector: function (l1Id) {
      var next = l1Id || '';
      if (CSOState.activeJobsSectorId !== next) { CSOState.activeJobsSectorId = next; renderNavigationTree(); }
    },
    openJobsSector: function (l1Id) { openJobsPublishingStudio('articles', l1Id || ''); },
    setCareersSubTab: function (tab) {
      if (tab && CSOState.activeCareersSubTab !== tab) { CSOState.activeCareersSubTab = tab; renderNavigationTree(); }
    },
    setCareersTrackNodes: function (tracks, countsMap) {
      if (Array.isArray(tracks)) CSOState.careersTrackNodes = tracks;
      if (countsMap && typeof countsMap === 'object') CSOState.careersTrackCounts = countsMap;
      renderNavigationTree();
    },
    setCareersActiveTrack: function (slug) {
      var next = slug || '';
      if (CSOState.activeCareersTrackSlug !== next) { CSOState.activeCareersTrackSlug = next; renderNavigationTree(); }
    },
    openCareersTrack: function (slug) { openCareersPublishingStudio('list', slug || ''); },
    setSchemesSubTab: function (tab) {
      if (tab && CSOState.activeSchemesSubTab !== tab) { CSOState.activeSchemesSubTab = tab; renderNavigationTree(); }
    },
    setSchemesCategoryNodes: function (nodes) {
      if (!Array.isArray(nodes)) return;
      CSOState.schemesCategoryNodes = nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
      renderNavigationTree();
    },
    setSchemesActiveCategory: function (l1Id) {
      var next = l1Id || '';
      if (CSOState.activeSchemesCategoryId !== next) { CSOState.activeSchemesCategoryId = next; renderNavigationTree(); }
    },
    openSchemesCategory: function (l1Id) { openSchemesPublishingStudio('articles', l1Id || ''); },
    setStudySubTab: function (tab) {
      if (tab && CSOState.activeStudySubTab !== tab) { CSOState.activeStudySubTab = tab; renderNavigationTree(); }
    },
    setStudyTrackNodes: function (nodes) {
      if (!Array.isArray(nodes)) return;
      CSOState.studyTrackNodes = nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
      renderNavigationTree();
    },
    setStudyActiveTrack: function (l1Id) {
      var next = l1Id || '';
      if (CSOState.activeStudyTrackId !== next) { CSOState.activeStudyTrackId = next; renderNavigationTree(); }
    },
    openStudyTrack: function (l1Id) { openStudyPublishingStudio('articles', l1Id || ''); },
    setCommunitySubTab: function (tab) {
      if (tab && CSOState.activeCommunitySubTab !== tab) { CSOState.activeCommunitySubTab = tab; renderNavigationTree(); }
    },
    setCommunityChannelNodes: function (nodes) {
      if (!Array.isArray(nodes)) return;
      CSOState.communityChannelNodes = nodes.filter(function (n) { return Number(n.level) === 1 && Number(n.is_published) === 1; });
      renderNavigationTree();
    },
    setCommunityActiveChannel: function (l1Id) {
      var next = l1Id || '';
      if (CSOState.activeCommunityChannelId !== next) { CSOState.activeCommunityChannelId = next; renderNavigationTree(); }
    },
    setCommunityModerationCount: function (n) {
      var next = Number(n || 0);
      if (CSOState.communityModerationCount !== next) { CSOState.communityModerationCount = next; renderNavigationTree(); }
    },
    openCommunityChannel: function (l1Id) { openCommunityPublishingStudio('feed', l1Id || ''); },
    openCandidateHubTab: function (tab) { openCandidateHubStudio(tab); },
    openJobsPublishingTab: function (tab) { openJobsPublishingStudio(tab); },
    openCareersPublishingTab: function (tab) { openCareersPublishingStudio(tab); },
    openSchemesPublishingTab: function (tab) { openSchemesPublishingStudio(tab); },
    openStudyPublishingTab: function (tab) { openStudyPublishingStudio(tab); },
    openGuidesPublishingTab: function (tab) { openInformativeGuidesStudio(tab || 'all'); },
    openGuidesComposer: function (guide) { openInformativeGuidesStudio('new', guide || null); },
    setGuidesSubTab: function (tab) {
      if (tab && CSOState.activeGuidesSubTab !== tab) { CSOState.activeGuidesSubTab = tab; renderNavigationTree(); }
    },
    openCommunityPublishingTab: function (tab) { openCommunityPublishingStudio(tab); },
    openAboutPublishingTab: function (tab) { openAboutPublishingStudio(tab); },
    openWebStudioTab: function (tab, legalView) { openWebStudio(tab, legalView); },
    openFileManager: function () { openFileManager(); },
    openSystemOpsTab: function (tab) { openSystemOps(tab); },
    setFilesCount: function (n) {
      if (CSOState.filesCount !== n) { CSOState.filesCount = n; renderNavigationTree(); }
    },
    setWebStudioSubTab: function (tab) {
      if (tab && CSOState.activeWebStudioSubTab !== tab) { CSOState.activeWebStudioSubTab = tab; renderNavigationTree(); }
    },
    setSystemOpsSubTab: function (tab) {
      if (tab && CSOState.activeSystemOpsSubTab !== tab) { CSOState.activeSystemOpsSubTab = tab; renderNavigationTree(); }
    },
    refreshBrandSummary: refreshBrandSummary,
    getSchema: function () { return masterNavigationSchema; }
  };

  window.addEventListener('DOMContentLoaded', async function () {
    initSessionTimer();
    applyTheme(readStoredTheme());
    wireTopbarEvents();
    try {
      if (localStorage.getItem('cso_sidebar_collapsed') === '1') setSidebarCollapsed(true);
    } catch (_e) {}
    await Promise.all([loadMasterNavigation(), hydrateSessionIdentity()]);
    var hashId = (window.location.hash || '').replace(/^#/, '');
    var folderParam = '';
    try { folderParam = new URLSearchParams(window.location.search).get('folder') || ''; } catch (_e) {}
    var explicitTarget = resolveModuleTarget(hashId) || resolveModuleTarget(folderParam);
    var target = explicitTarget || { folderId: OV_FOLDER_ID, moduleId: OV_MODULE_ID };
    if (explicitTarget && explicitTarget.folderId && !isOverviewId(explicitTarget.folderId)) {
      CSOState.expandedFolders.add(explicitTarget.folderId);
    }
    renderNavigationTree();
    selectModule(target.folderId, target.moduleId);
    refreshHomepageCount();
    refreshBrandSummary();
  });
})(window, document);

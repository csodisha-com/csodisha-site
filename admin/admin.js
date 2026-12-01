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
    studyCountAuthoritative: false,
    utilitiesCount: 24,
    communityCount: null,
    aboutCount: null,
    webStudioCount: null,
    filesCount: null,
    systemOpsCount: null,
    activeWebStudioSubTab: 'homepage',
    activeSystemOpsSubTab: 'security',
    activeNeuralSection: '',
    activeCustomModuleId: '',
    customModules: [],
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
      if (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.close === 'function') {
        window.CSOFullscreenComposerV536.close();
      }
      if (window.CSOOverviewLiveV509 && typeof window.CSOOverviewLiveV509.stop === 'function') {
        window.CSOOverviewLiveV509.stop();
      }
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
    document.title = 'CS Odisha — Neural Studio & Command Suite (Live D1 / R2)';
    var brandSub = document.querySelector('.cso-brand-sub');
    if (brandSub) {
      brandSub.textContent = CSOState.liveBrandSummary || 'Neural Studio · Obsidian Glass';
    }
    var searchLabel = document.querySelector('label[for="moduleSearchInput"]');
    if (searchLabel) searchLabel.textContent = 'Filter 13 studio hubs & tools';
    if (dom.moduleSearchInput) dom.moduleSearchInput.placeholder = 'Filter 13 studio hubs & tools...';
    if (dom.accordionNav) dom.accordionNav.setAttribute('aria-label', 'Neural Studio Navigation');
    var footers = document.querySelectorAll('.cso-sidebar-footer');
    for (var fi = 1; fi < footers.length; fi++) {
      if (footers[fi].parentNode) footers[fi].parentNode.removeChild(footers[fi]);
    }
    var coverageStrong = document.querySelector('.cso-sidebar-footer .cso-text-accent');
    if (coverageStrong) coverageStrong.textContent = '13 Items';
  }

  function refreshBrandSummary() {
    Promise.all([
      fetch('/api/admin/overview-stats', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/jobs/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/schemes/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/study/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/community/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/about/taxonomy', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('/api/admin/overview-live', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (arr) {
      var ov = arr[0];
      var jTax = arr[1];
      var sTax = arr[2];
      var stTax = arr[3];
      var cTax = arr[4];
      var aTax = arr[5];
      var liveOv = arr[6];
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
      if (studyPillar && !CSOState.studyCountAuthoritative) {
        CSOState.studyCount = Number(studyPillar.total || 0);
      }
      var guidesPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'guides'; }) : null;
      if (guidesPillar && CSOState.guidesCount === null) { CSOState.guidesCount = guidesPillar.total; }
      var commPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'community'; }) : null;
      if (commPillar && CSOState.communityCount === null) { CSOState.communityCount = commPillar.total; }
      var aboutPillar = ov && Array.isArray(ov.pillars) ? ov.pillars.find(function (p) { return p.key === 'about'; }) : null;
      if (aboutPillar && CSOState.aboutCount === null) { CSOState.aboutCount = aboutPillar.total; }
      if (liveOv && Array.isArray(liveOv.hubs)) {
        var exHub = liveOv.hubs.find(function (h) { return h.key === 'exam-updates'; });
        if (exHub) CSOState.examUpdatesCount = Number(exHub.published || 0) + Number(exHub.draft ?? exHub.drafts ?? 0);
        var crHub = liveOv.hubs.find(function (h) { return h.key === 'careers'; });
        if (crHub) CSOState.careersCount = Number(crHub.published || 0) + Number(crHub.draft ?? crHub.drafts ?? 0);
        var stHub = liveOv.hubs.find(function (h) { return h.key === 'study-library'; });
        if (stHub) {
          CSOState.studyCount = Number(stHub.published || 0) + Number(stHub.draft ?? stHub.drafts ?? 0);
          CSOState.studyCountAuthoritative = true;
        }
        var utHub = liveOv.hubs.find(function (h) { return h.key === 'utilities'; });
        if (utHub) CSOState.utilitiesCount = Number(utHub.published || 0) + Number(utHub.draft ?? utHub.drafts ?? 0);
        var cmHub = liveOv.hubs.find(function (h) { return h.key === 'community'; });
        if (cmHub) CSOState.communityCount = Number(cmHub.published || 0) + Number(cmHub.draft ?? cmHub.drafts ?? 0);
        var abHub = liveOv.hubs.find(function (h) { return h.key === 'about'; });
        if (abHub) CSOState.aboutCount = Number(abHub.published || 0) + Number(abHub.draft ?? abHub.drafts ?? 0);
        var lmsHub = liveOv.hubs.find(function (h) { return h.key === 'student-lms'; });
        if (lmsHub) CSOState.studentLmsCount = Number(lmsHub.published || 0);
        var hpHub = liveOv.hubs.find(function (h) { return h.key === 'homepage'; });
        if (hpHub && CSOState.homepageCount === null) CSOState.homepageCount = Number(hpHub.published || 0) + Number(hpHub.draft ?? hpHub.drafts ?? 0);
      }
      if (CSOState.examUpdatesCount === undefined || CSOState.examUpdatesCount === null) CSOState.examUpdatesCount = 0;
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

    function addGroupHeading(title, countText) {
      var head = el("div", "cso-nav-group-head");
      head.appendChild(el("span", "cso-nav-group-title", title));
      if (countText !== undefined) head.appendChild(el("span", "cso-rail-badge cso-tabular", String(countText)));
      return head;
    }

    function addNavItem(groupEl, opts) {
      var labelStr = (opts.title + " " + (opts.keywords || "")).toLowerCase();
      if (query && labelStr.indexOf(query) === -1) return false;
      matchCount += 1;
      var isActive = !!opts.isActive;
      var wrap = el("div", "cso-nav-folder " + (opts.cls || "") + (isActive ? " is-current" : ""));
      var btn = el("button", "cso-nav-folder-btn" + (isActive ? " is-active" : ""));
      btn.type = "button";
      if (opts.btnId) btn.id = opts.btnId;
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
      btn.appendChild(left);
      btn.appendChild(right);
      btn.addEventListener("click", function () {
        opts.onClick();
        if (window.innerWidth <= 900) closeMobileDrawer();
      });
      wrap.appendChild(btn);
      groupEl.appendChild(wrap);
      return true;
    }

    // Group 1 — Command & Insights (2)
    var g1 = el("section", "cso-nav-group");
    g1.setAttribute("aria-label", "Command and Insights");
    g1.appendChild(addGroupHeading("Command & Insights", "2"));
    var g1Count = 0;
    if (addNavItem(g1, {
      cls: "cso-nav-command-overview",
      icon: "\uD83D\uDCCA",
      title: "Overview & Live Monitor",
      keywords: "command overview telemetry dashboard ops sentinel health cache",
      tooltip: "Overview & Live Monitor (Alt+0)",
      kbd: "Alt 0",
      isActive: CSOState.activeModuleId === OV_MODULE_ID && !CSOState.activeNeuralSection,
      onClick: function () { CSOState.activeNeuralSection = ""; selectModule(OV_FOLDER_ID, OV_MODULE_ID); }
    })) g1Count++;
    if (addNavItem(g1, {
      btnId: "navTabAnalyticsInsights",
      icon: "\uD83D\uDCC8",
      title: "Analytics & Search Insights",
      keywords: "analytics search insights zero result queries ask csodisha traffic",
      tooltip: "Analytics & Search Insights",
      isActive: CSOState.activeNeuralSection === "analytics",
      onClick: function () { openNeuralSection("analytics", "Command & Insights", "Analytics & Search Insights"); }
    })) g1Count++;
    if (g1Count > 0) dom.accordionNav.appendChild(g1);

    // Group 2 — Website Hubs (9) + Add New Module + Custom Modules
    var g2 = el("section", "cso-nav-group");
    g2.setAttribute("aria-label", "Website Hubs");
    g2.appendChild(addGroupHeading("Website Hubs", "10"));
    var g2Count = 0;
    if (addNavItem(g2, {
      btnId: "navTabHomepage",
      icon: "\uD83C\uDFE0",
      title: "Homepage",
      keywords: "homepage hero metrics featured highlights quick links urgent notice",
      badge: CSOState.homepageCount === null ? "\u2026" : CSOState.homepageCount,
      isActive: CSOState.activeFolderId === WS_FOLDER_ID && CSOState.activeWebStudioSubTab === "homepage" && !CSOState.activeNeuralSection,
      onClick: function () { CSOState.activeNeuralSection = ""; openWebStudio("homepage"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabJobs",
      icon: "\uD83D\uDCBC",
      title: "Jobs",
      keywords: "jobs teaching odisha govt central walkin private apprenticeships pdf",
      badge: CSOState.jobsCount === null ? "\u2026" : CSOState.jobsCount,
      isActive: CSOState.activeFolderId === "folder-jobs-careers" && !CSOState.activeNeuralSection,
      onClick: function () { CSOState.activeNeuralSection = ""; openJobsPublishingStudio("articles", ""); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabExamUpdates",
      icon: "\uD83D\uDCDD",
      title: "Exam Updates",
      keywords: "exam updates dates admit cards answer keys results opsc ossc osssc",
      badge: CSOState.examUpdatesCount === undefined || CSOState.examUpdatesCount === null ? "\u2026" : CSOState.examUpdatesCount,
      isActive: CSOState.activeNeuralSection === "exam-updates",
      onClick: function () { openNeuralSection("exam-updates", "Website Hubs", "Exam Updates"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabCareers",
      icon: "\uD83E\uDDED",
      title: "Careers",
      keywords: "careers editorial career guides blog roadmaps qualification",
      badge: CSOState.careersCount === null ? "\u2026" : CSOState.careersCount,
      isActive: CSOState.activeNeuralSection === "careers" || ((CSOState.activeFolderId === CR_FOLDER_ID || CSOState.activeModuleId === CR_MODULE_ID) && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("careers", "Website Hubs", "Careers"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabSchemes",
      icon: "\uD83C\uDFDB\uFE0F",
      title: "Schemes & Benefits",
      keywords: "schemes benefits welfare scholarship guides eligibility finder",
      badge: CSOState.schemesCount === null ? "\u2026" : CSOState.schemesCount,
      isActive: CSOState.activeNeuralSection === "schemes" || (CSOState.activeFolderId === "folder-schemes-benefits" && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("schemes", "Website Hubs", "Schemes & Benefits"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabStudyLibrary",
      icon: "\uD83D\uDCDA",
      title: "Study Library",
      keywords: "study library school desk nursery 12 syllabus pyq subject notes gk current affairs vidya daan",
      badge: CSOState.studyCount === null ? "\u2026" : CSOState.studyCount,
      isActive: CSOState.activeNeuralSection === "study-library" || (CSOState.activeFolderId === "folder-study-library" && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("study-library", "Website Hubs", "Study Library"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabUtilities",
      icon: "\uD83D\uDEE0\uFE0F",
      title: "Utilities",
      keywords: "utilities atlas 30 districts 314 blocks portals helplines holidays calendar age calculator photo resizer",
      badge: CSOState.utilitiesCount === null ? 24 : CSOState.utilitiesCount,
      isActive: CSOState.activeNeuralSection === "utilities" || ((CSOState.activeFolderId === UT_FOLDER_ID || CSOState.activeModuleId === UT_MODULE_ID) && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("utilities", "Website Hubs", "Utilities & Atlas"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabCommunity",
      icon: "\uD83D\uDC65",
      title: "Community & Inbox",
      keywords: "community inbox moderation queue cbt reviews corrections dpdp volunteers channels",
      badge: CSOState.communityModerationCount || CSOState.communityCount || 0,
      isActive: CSOState.activeNeuralSection === "community" || (CSOState.activeFolderId === "folder-community" && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("community", "Website Hubs", "Community & Inbox"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabAboutLegal",
      icon: "\u2139\uFE0F",
      title: "About & Legal",
      keywords: "about legal aim creator editorial policy privacy terms disclaimer contact grievance officer hierarchy portals",
      badge: CSOState.aboutCount === null ? "\u2026" : CSOState.aboutCount,
      isActive: CSOState.activeNeuralSection === "about" || (CSOState.activeFolderId === "folder-about" && !CSOState.activeNeuralSection) || (CSOState.activeFolderId === WS_FOLDER_ID && CSOState.activeWebStudioSubTab === "legal" && !CSOState.activeNeuralSection),
      onClick: function () { openNeuralSection("about", "Website Hubs", "About & Legal"); }
    })) g2Count++;
    if (addNavItem(g2, {
      btnId: "navTabStudentLms",
      icon: "\uD83C\uDF93",
      title: "Student LMS",
      keywords: "student lms candidate hub courses notices assignments calendar ebooks tests directory",
      badge: CSOState.studentLmsCount == null ? 0 : CSOState.studentLmsCount,
      isActive: CSOState.activeNeuralSection === "student-lms",
      onClick: function () { openNeuralSection("student-lms", "Website Hubs", "Student LMS"); }
    })) g2Count++;

    var addModBtn = el("button", "cso-nav-add-module-btn", "+ Add New Module");
    addModBtn.type = "button";
    addModBtn.id = "btnAddNewCustomModule";
    addModBtn.addEventListener("click", function () {
      openNeuralSection("custom-wizard", "Website Hubs", "Add New Module Wizard");
      if (window.innerWidth <= 900) closeMobileDrawer();
    });
    g2.appendChild(addModBtn);

    var customList = Array.isArray(CSOState.customModules) ? CSOState.customModules : [];
    var custDetails = el("details", "cso-nav-custom-details" + (customList.length === 0 ? " is-hidden" : ""));
    custDetails.id = "csoCustomModulesDetails";
    custDetails.hidden = customList.length === 0;
    if (CSOState.activeNeuralSection === "custom-module") custDetails.open = true;
    var custSummary = el("summary", "cso-nav-custom-summary");
    custSummary.appendChild(el("span", "", "Custom Modules"));
    custSummary.appendChild(el("span", "cso-rail-badge cso-tabular", String(customList.length)));
    custDetails.appendChild(custSummary);
    if (!customList.length) {
      custDetails.appendChild(el("p", "cs-muted", "No custom modules yet."));
    } else {
      customList.forEach(function (cm) {
        var cmBtn = el("button", "cso-nav-mod-btn" + (CSOState.activeNeuralSection === "custom-module" && CSOState.activeCustomModuleId === cm.id ? " is-active" : ""));
        cmBtn.type = "button";
        cmBtn.appendChild(el("span", "cso-nav-mod-num", cm.icon || "\uD83E\uDDE9"));
        cmBtn.appendChild(el("span", "cso-nav-mod-title", cm.title_en || cm.slug));
        cmBtn.appendChild(el("span", "cso-nav-mod-tag is-live", cm.status || "draft"));
        cmBtn.addEventListener("click", function () {
          openNeuralSection("custom-module", "Custom Modules", cm.title_en || cm.slug, cm.id);
          if (window.innerWidth <= 900) closeMobileDrawer();
        });
        custDetails.appendChild(cmBtn);
      });
    }
    g2.appendChild(custDetails);
    if (g2Count > 0 || !query) dom.accordionNav.appendChild(g2);

    // Group 3 — Assets, SEO & System (3)
    var g3 = el("section", "cso-nav-group");
    g3.setAttribute("aria-label", "Assets, SEO and System");
    g3.appendChild(addGroupHeading("Assets, SEO & System", "3"));
    var g3Count = 0;
    var mediaActive = (CSOState.activeFolderId === FM_FOLDER_ID || CSOState.activeModuleId === FM_MODULE_ID || CSOState.activeFolderId === BC_FOLDER_ID || CSOState.activeModuleId === BC_MODULE_ID) && !CSOState.activeNeuralSection;
    if (addNavItem(g3, {
      btnId: "navTabMediaVault",
      icon: "\uD83D\uDCC1",
      title: "Media & PDF Vault",
      keywords: "media pdf vault r2 qr flyer broadcast studio weekly digest",
      badge: CSOState.filesCount === null ? "\u2026" : CSOState.filesCount,
      isActive: mediaActive,
      onClick: function () { CSOState.activeNeuralSection = ""; openFileManager(); }
    })) g3Count++;
    if (addNavItem(g3, {
      btnId: "navTabSeoRedirects",
      icon: "\uD83D\uDD17",
      title: "SEO, Redirects & Link Health",
      keywords: "seo sitemap feed redirects 301 link rot checker search index",
      isActive: CSOState.activeNeuralSection === "seo",
      onClick: function () { openNeuralSection("seo", "Assets, SEO & System", "SEO, Redirects & Link Health"); }
    })) g3Count++;
    if (addNavItem(g3, {
      btnId: "navTabSecurityBackups",
      icon: "\uD83D\uDEE1\uFE0F",
      title: "Security, Cache & Backups",
      keywords: "security csp rbac turnstile ops sentinel cache purge backups d1",
      isActive: CSOState.activeNeuralSection === "security",
      onClick: function () { openNeuralSection("security", "Assets, SEO & System", "Security, Cache & Backups"); }
    })) g3Count++;
    if (g3Count > 0) dom.accordionNav.appendChild(g3);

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
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
    clearNode(dom.moduleHeaderActions);
    if (window.CSOOverviewLiveV509 && typeof window.CSOOverviewLiveV509.render === 'function') {
      window.CSOOverviewLiveV509.render(dom.workspaceRoot, dom.moduleHeaderActions, function (hubKey) {
        if (hubKey === 'homepage') openWebStudio('homepage');
        else if (hubKey === 'about') openNeuralSection('about', 'Website Hubs', 'About & Legal');
        else if (hubKey) openNeuralSection(hubKey, 'Website Hubs', hubKey);
      });
    } else if (window.CSOCommandSuite) {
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
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
    clearNode(dom.moduleHeaderActions);
    if (tabKey === 'homepage' && window.CSOHomepageStudioV513 && typeof window.CSOHomepageStudioV513.render === 'function') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Home Page Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v540 · 11 Zones + $0 AI';
      window.CSOHomepageStudioV513.render(dom.workspaceRoot);
      return;
    }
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

  function openNeuralSection(sectionKey, groupLabel, title, extraId) {
    CSOState.activeNeuralSection = sectionKey;
    CSOState.activeCustomModuleId = extraId || '';
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = groupLabel || 'Neural Studio';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = title || sectionKey;
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = title || sectionKey;
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v471 · Live D1';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
    clearNode(dom.moduleHeaderActions);
    if (sectionKey === 'exam-updates') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Exam Updates Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live D1 · NewsArticle';
      if (window.CSOExamsStudioV518 && typeof window.CSOExamsStudioV518.render === 'function') {
        window.CSOExamsStudioV518.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
      }
      return;
    }
    if (sectionKey === 'careers') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Careers Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v520 · Live D1';
      if (window.CSOCareersStudioV520 && typeof window.CSOCareersStudioV520.render === 'function') {
        window.CSOCareersStudioV520.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
      }
      return;
    }
    if (sectionKey === 'schemes') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Schemes & Benefits Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v521 · Live D1 / R2';
      if (window.CSOSchemesStudioV521 && typeof window.CSOSchemesStudioV521.render === 'function') {
        window.CSOSchemesStudioV521.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
      }
      return;
    }
    if (sectionKey === 'study-library') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Study Library Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v523 · Live D1 / R2';
      if (window.CSOStudyStudioV523 && typeof window.CSOStudyStudioV523.render === 'function') {
        window.CSOStudyStudioV523.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'utilities') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Utilities & Atlas Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v525 · 24 Tools · 30 Districts';
      if (window.CSOUtilitiesStudioV525 && typeof window.CSOUtilitiesStudioV525.render === 'function') {
        window.CSOUtilitiesStudioV525.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'community') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Community & Inbox Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v526 · Live D1 / R2';
      if (window.CSOCommunityStudioV526 && typeof window.CSOCommunityStudioV526.render === 'function') {
        window.CSOCommunityStudioV526.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'about') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'About & Legal Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v527 · Live D1 / R2';
      if (window.CSOAboutStudioV527 && typeof window.CSOAboutStudioV527.render === 'function') {
        window.CSOAboutStudioV527.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'analytics') {
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v539 · Batched D1 + $0 AI Triage';
      if (window.CSOAnalyticsInsightsV512 && typeof window.CSOAnalyticsInsightsV512.render === 'function') {
        var analyticsHubMap = {
          jobs: ['Website Hubs', 'Jobs'],
          'exam-updates': ['Website Hubs', 'Exam Updates'],
          schemes: ['Website Hubs', 'Schemes'],
          'study-library': ['Website Hubs', 'Study Library'],
          utilities: ['Website Hubs', 'Utilities & Atlas'],
          careers: ['Website Hubs', 'Careers'],
          media: ['Content & Media', 'Media Vault'],
          homepage: ['Website Hubs', 'Homepage Studio']
        };
        var launchHubComposer = function (hubSlug, modeOrId) {
          var targetSlug = analyticsHubMap[hubSlug] ? hubSlug : 'study-library';
          var meta = analyticsHubMap[targetSlug];
          openNeuralSection(targetSlug, meta[0], meta[1], modeOrId || 'new');
          if (window.CSOFullscreenComposerV536 && typeof window.CSOFullscreenComposerV536.launchAfterRoute === 'function') {
            window.CSOFullscreenComposerV536.launchAfterRoute(targetSlug);
          }
        };
        window.CSOAnalyticsInsightsV512.render(
          dom.workspaceRoot,
          dom.moduleHeaderActions,
          function (queryText, targetHub) {
            try {
              if (queryText) window.sessionStorage.setItem('cso_fc536_prefill_topic', String(queryText));
            } catch (_e) {}
            launchHubComposer(targetHub || 'study-library', 'new');
          },
          function (blockItem) {
            var hubSlug = (blockItem && (blockItem.editHub || blockItem.hubKey)) || 'study-library';
            var recId = (blockItem && (blockItem.slug || blockItem.recordId)) || 'new';
            launchHubComposer(hubSlug, recId);
          }
        );
      }
      return;
    }
    if (sectionKey === 'seo') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'SEO, Redirects & Link Health Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v555 · SERP/OG, $0 AI, 6-Sitemap & Edge Redirects';
      if (window.CSOSeoStudioV529 && typeof window.CSOSeoStudioV529.render === 'function') {
        window.CSOSeoStudioV529.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'security' || sectionKey === 'security-backups') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Security, Cache & Backups Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v556 · WAF, 2FA, DPDP, CERT-In & R2 Vault';
      if (window.CSOSecurityStudioV530 && typeof window.CSOSecurityStudioV530.render === 'function') {
        window.CSOSecurityStudioV530.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
        return;
      }
    }
    if (sectionKey === 'student-lms') {
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Student LMS Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v528 · Live D1 / R2';
      if (window.CSOStudentLmsStudioV528 && typeof window.CSOStudentLmsStudioV528.render === 'function') {
        window.CSOStudentLmsStudioV528.render(dom.workspaceRoot, dom.moduleHeaderActions, extraId);
      } else if (window.CSOStudentLmsStudio && typeof window.CSOStudentLmsStudio.render === 'function') {
        window.CSOStudentLmsStudio.render(dom.workspaceRoot, dom.moduleHeaderActions);
      } else {
        var lmsErr = el('div', 'cso-empty-state');
        lmsErr.appendChild(el('h2', '', 'Student LMS Studio'));
        lmsErr.appendChild(el('p', '', 'Student LMS script failed to load. Please refresh.'));
        dom.workspaceRoot.appendChild(lmsErr);
      }
      return;
    }
    if (window.CSONeuralStudio && typeof window.CSONeuralStudio.renderSection === 'function') {
      window.CSONeuralStudio.renderSection(sectionKey, dom.workspaceRoot, dom.moduleHeaderActions, extraId);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', title || 'Neural Studio'));
      card.appendChild(el('p', '', 'Neural Studio module is loading or unavailable.'));
      dom.workspaceRoot.appendChild(card);
    }
  }

  function refreshCustomModules() {
    return fetch('/api/admin/neural/custom-modules', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.modules)) {
          CSOState.customModules = d.modules;
          renderNavigationTree();
        }
      })
      .catch(function () {});
  }

  function appendMediaVaultTabs(activeTab) {
    if (!dom.moduleHeaderActions) return;
    var tab1 = el('button', 'cso-pill-btn' + (activeTab === 'media' ? ' is-active' : ''), '📁 Media & PDFs');
    tab1.type = 'button';
    tab1.addEventListener('click', function () { openFileManager(); });
    var tab2 = el('button', 'cso-pill-btn' + (activeTab === 'broadcast' ? ' is-active' : ''), '📲 QR & Broadcast Studio');
    tab2.type = 'button';
    tab2.addEventListener('click', function () { openBroadcastStudio(); });
    dom.moduleHeaderActions.append(tab1, tab2);
  }

  function openFileManager(initialTab) {
    CSOState.activeFolderId = FM_FOLDER_ID;
    CSOState.activeModuleId = FM_MODULE_ID;
    CSOState.activeNeuralSection = '';
    try { localStorage.setItem('cso_active_module_id', FM_MODULE_ID); } catch (_e) {}
    if (window.location.hash !== '#file-manager' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#file-manager');
    }
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Assets, SEO & System';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Media & PDF Vault';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Media & PDF Vault Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v534 · R2 CSO_FILES & /go/cloud/';
    renderNavigationTree();
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
    clearNode(dom.moduleHeaderActions);
    appendMediaVaultTabs('media');
    if (window.CSOMediaStudioV531 && typeof window.CSOMediaStudioV531.render === 'function') {
      window.CSOMediaStudioV531.render(dom.workspaceRoot, dom.moduleHeaderActions, initialTab || 'r2');
    } else if (window.CSOFileManager) {
      window.CSOFileManager.render(dom.workspaceRoot, dom.moduleHeaderActions);
    } else {
      var card = el('div', 'cso-empty-state');
      card.appendChild(el('h2', '', 'Media & PDF Vault Studio unavailable'));
      card.appendChild(el('p', '', 'The Media Vault Studio script failed to load. Reload the page.'));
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
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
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
    if (window.CSOCareersStudioV520 && typeof window.CSOCareersStudioV520.render === 'function') {
      window.CSOCareersStudioV520.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey === 'new' ? 'new' : '');
    } else if (window.CSOCareersPublishingStudio) {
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
    fetch('/api/admin/homepage-studio', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.kpis) { CSOState.homepageCount = d.kpis.liveCards; renderNavigationTree(); }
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
    if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Assets, SEO & System';
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'QR & Broadcast Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Media & PDF Vault — QR & Broadcast Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Weekly Digest · QR Flyer';
    renderNavigationTree();
    clearNode(dom.moduleHeaderActions);
    appendMediaVaultTabs('broadcast');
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
    openNeuralSection('utilities', 'Website Hubs', 'Utilities & Atlas');
  }
  function _legacyUtilitiesStudioPlaceholder() {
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
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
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
    showWorkspacePanel();
    clearNode(dom.workspaceRoot);
    if (dom.workspaceRoot) dom.workspaceRoot.removeAttribute('data-cso-active-view');
    clearNode(dom.moduleHeaderActions);
    if (window.CSOJobsStudioV517 && typeof window.CSOJobsStudioV517.render === 'function') {
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'Live D1 · Google Jobs';
      window.CSOJobsStudioV517.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeJobsSectorId);
      return;
    }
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
    if (window.CSOSchemesStudioV521 && typeof window.CSOSchemesStudioV521.render === 'function') {
      window.CSOSchemesStudioV521.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey === 'new' ? 'new' : '');
    } else if (window.CSOSchemesPublishingStudio) {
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
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Study Library Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Study Library Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v523 · Live D1 / R2';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOStudyStudioV523 && typeof window.CSOStudyStudioV523.render === 'function') {
      window.CSOStudyStudioV523.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey === 'new' ? 'new' : '');
    } else if (window.CSOStudyPublishingStudio) {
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
    if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Community & Inbox Studio';
    if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Community & Inbox Studio';
    if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v526 · Live D1 / R2';
    renderNavigationTree();
    clearNode(dom.workspaceRoot);
    clearNode(dom.moduleHeaderActions);
    if (window.CSOCommunityStudioV526 && typeof window.CSOCommunityStudioV526.render === 'function') {
      window.CSOCommunityStudioV526.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey === 'feed' ? 'moderation' : tabKey);
    } else if (window.CSOCommunityPublishingStudio) {
      window.CSOCommunityPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, tabKey, CSOState.activeCommunityChannelId);
    }
  }

  function openAboutPublishingStudio(initialTab) {
    openNeuralSection('about', 'Website Hubs', 'About & Legal', initialTab || 'pages');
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
    if (folderId === 'folder-study-library' && (window.CSOStudyStudioV523 || window.CSOStudyPublishingStudio)) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Study Library';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Study Library Studio';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Study Library Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v523 · Live D1 / R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      if (window.CSOStudyStudioV523 && typeof window.CSOStudyStudioV523.render === 'function') {
        window.CSOStudyStudioV523.render(dom.workspaceRoot, dom.moduleHeaderActions, '');
      } else {
        window.CSOStudyPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'articles');
      }
      return;
    }
    if (folderId === 'folder-community' && (window.CSOCommunityStudioV526 || window.CSOCommunityPublishingStudio)) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'Community';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'Community & Inbox Studio';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'Community & Inbox Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v526 · Live D1 / R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      if (window.CSOCommunityStudioV526 && typeof window.CSOCommunityStudioV526.render === 'function') {
        window.CSOCommunityStudioV526.render(dom.workspaceRoot, dom.moduleHeaderActions, 'moderation');
      } else {
        window.CSOCommunityPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'feed');
      }
      return;
    }
    if (folderId === 'folder-about' && (window.CSOAboutStudioV527 || window.CSOAboutPublishingStudio)) {
      if (dom.breadcrumbFolder) dom.breadcrumbFolder.textContent = 'About & Legal';
      if (dom.breadcrumbModule) dom.breadcrumbModule.textContent = 'About & Legal Studio';
      if (dom.activeModuleTitleText) dom.activeModuleTitleText.textContent = 'About & Legal Studio';
      if (dom.activeModuleIdPill) dom.activeModuleIdPill.textContent = 'v527 · Live D1 / R2';
      clearNode(dom.workspaceRoot);
      clearNode(dom.moduleHeaderActions);
      if (window.CSOAboutStudioV527 && typeof window.CSOAboutStudioV527.render === 'function') {
        window.CSOAboutStudioV527.render(dom.workspaceRoot, dom.moduleHeaderActions, 'pages');
      } else {
        window.CSOAboutPublishingStudio.render(dom.workspaceRoot, dom.moduleHeaderActions, 'pages');
      }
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
    if (targetRoute === 'jobs/new') {
      closeCreateDropdown();
      openJobsPublishingStudio('new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'jobs/pdf') {
      closeCreateDropdown();
      if (window.CSOJobsPublishingStudio && typeof window.CSOJobsPublishingStudio.openPdfToPostModal === 'function') {
        openJobsPublishingStudio('articles');
        window.CSOJobsPublishingStudio.openPdfToPostModal();
      } else if (window.CSOAdminFullSiteSync && typeof window.CSOAdminFullSiteSync.openPdfToPost === 'function') {
        window.CSOAdminFullSiteSync.openPdfToPost();
      } else {
        openJobsPublishingStudio('new');
      }
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'exam-updates/new' || targetRoute === 'exams/new') {
      closeCreateDropdown();
      openNeuralSection('exam-updates', 'Website Hubs', 'Exam Updates', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'careers/new') {
      closeCreateDropdown();
      openNeuralSection('careers', 'Website Hubs', 'Careers', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'schemes/new') {
      closeCreateDropdown();
      openSchemesPublishingStudio('new', '');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'study/new' || targetRoute === 'study-library/new') {
      closeCreateDropdown();
      openNeuralSection('study-library', 'Website Hubs', 'Study Library', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'lms/new' || targetRoute === 'student-lms/new') {
      closeCreateDropdown();
      openNeuralSection('student-lms', 'Website Hubs', 'Student LMS', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'media/new') {
      closeCreateDropdown();
      openFileManager('cloud');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'utilities/new') {
      closeCreateDropdown();
      openNeuralSection('utilities', 'Website Hubs', 'Utilities & Atlas', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'community/new') {
      closeCreateDropdown();
      openNeuralSection('community', 'Website Hubs', 'Community & Inbox', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'about/new') {
      closeCreateDropdown();
      openNeuralSection('about', 'Website Hubs', 'About & Legal', 'new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'custom-wizard') {
      closeCreateDropdown();
      openNeuralSection('custom-wizard', 'Website Hubs', 'Add New Module Wizard');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
    if (targetRoute === 'guides/new' && window.CSOGuidesPublishingStudio) {
      closeCreateDropdown();
      openInformativeGuidesStudio('new');
      if (window.innerWidth <= 900) closeMobileDrawer();
      return;
    }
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
    if (dom.btnCreateNewMenu && dom.createNewDropdown && dom.btnCreateNewMenu.dataset.csoDropdownBound !== '1') {
      dom.btnCreateNewMenu.dataset.csoDropdownBound = '1';
      dom.btnCreateNewMenu.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        closeAdminUserMenu();
        closeThemePopover();
        var nextHidden = !dom.createNewDropdown.hidden;
        dom.createNewDropdown.hidden = nextHidden;
        dom.btnCreateNewMenu.setAttribute('aria-expanded', String(!nextHidden));
      });

      dom.createNewDropdown.querySelectorAll('[data-create-target]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-create-target');
          var hubSlug = btn.getAttribute('data-create-hub') || '';
          closeCreateDropdown();
          openQuickCreateRoute(target);
          if (target && /\/new$/.test(target) && window.CSOFullscreenComposerV536) {
            if (typeof window.CSOFullscreenComposerV536.launchAfterRoute === 'function') {
              window.CSOFullscreenComposerV536.launchAfterRoute(hubSlug);
            } else if (typeof window.CSOFullscreenComposerV536.open === 'function') {
              window.setTimeout(function () {
                var ws = document.getElementById('workspaceRoot');
                var f = ws && ws.querySelector('form[data-fc536-wired="1"], form');
                if (f && f.querySelectorAll('input:not([type="hidden"]), textarea').length >= 3) {
                  window.CSOFullscreenComposerV536.open(f, { hubSlug: hubSlug || undefined });
                }
              }, 380);
            }
          }
        });
      });

      document.addEventListener('click', function (e) {
        if (!dom.createNewDropdown.hidden && !dom.createNewDropdown.contains(e.target) && !dom.btnCreateNewMenu.contains(e.target)) {
          closeCreateDropdown();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !dom.createNewDropdown.hidden) {
          closeCreateDropdown();
          if (dom.btnCreateNewMenu) dom.btnCreateNewMenu.focus();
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
            openNeuralSection('security', 'Assets, SEO & System', 'Security, Cache & Backups');
          } else if (action === 'translator') {
            if (window.CSOStudioTranslator && typeof window.CSOStudioTranslator.open === 'function') {
              window.CSOStudioTranslator.open();
            } else {
              showToast('EN → ଓଡ଼ିଆ Translator is ready inside every bilingual editor.', 'info');
            }
          } else if (action === 'sync-purge') {
            fetch('/api/admin/purge-caches', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: '{}'
            })
              .then(function (r) { if (r.ok) showToast('Public edge caches purged!', 'ok'); })
              .catch(function () {});
          } else if (action === 'signout') {
            try {
              localStorage.removeItem('cso_active_module_id');
              localStorage.removeItem('cso_admin_active');
              sessionStorage.clear();
            } catch (_e) {}
            fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'X-CSO-CSRF': '1' } })
              .catch(function () {})
              .then(function () { window.location.replace('/admin/login?reason=out'); });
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
        if (window.CSOAdminJumpToHub) window.CSOAdminJumpToHub('overview', 'tasks');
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

    var legacyPaletteTrigger = document.getElementById('csPaletteTrigger');
    if (legacyPaletteTrigger && legacyPaletteTrigger.parentNode) {
      legacyPaletteTrigger.parentNode.removeChild(legacyPaletteTrigger);
    }

    var spotlightBtn = document.getElementById('btnAdminSpotlight');
    if (spotlightBtn) {
      spotlightBtn.addEventListener('click', function () {
        if (window.CSOCommandSuite && typeof window.CSOCommandSuite.openPalette === 'function') {
          window.CSOCommandSuite.openPalette();
        } else if (dom.moduleSearchInput) {
          dom.moduleSearchInput.focus();
        }
      });
    }

    var daylightBtn = document.getElementById('btnAdminThemeDaylight');
    var daylightLbl = document.getElementById('adminThemeToggleLabel');
    function applyAdminDaylight(isDaylight) {
      document.documentElement.setAttribute('data-admin-theme', isDaylight ? 'daylight' : 'obsidian');
      document.documentElement.setAttribute('data-cso-theme', isDaylight ? 'system' : 'dark');
      document.documentElement.setAttribute('data-cso-resolved-mode', isDaylight ? 'light' : 'dark');
      if (daylightBtn) daylightBtn.setAttribute('aria-pressed', String(!!isDaylight));
      if (daylightLbl) daylightLbl.textContent = isDaylight ? 'Obsidian Glass' : 'Civic Daylight';
      try { localStorage.setItem('cso_admin_daylight', isDaylight ? '1' : '0'); } catch (_e) {}
    }
    try {
      applyAdminDaylight(localStorage.getItem('cso_admin_daylight') === '1');
    } catch (_e) { applyAdminDaylight(false); }
    if (daylightBtn) {
      daylightBtn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-admin-theme') === 'daylight';
        applyAdminDaylight(!cur);
      });
    }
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
    setStudyCount: function (n, isLegacy) {
      if (isLegacy) return;
      var next = Number(n || 0);
      CSOState.studyCountAuthoritative = true;
      if (CSOState.studyCount !== next) { CSOState.studyCount = next; renderNavigationTree(); }
    },
    setUtilitiesCount: function (n) {
      if (CSOState.utilitiesCount !== n) { CSOState.utilitiesCount = n; renderNavigationTree(); }
    },
    setCommunityCount: function (n) {
      if (CSOState.communityCount !== n) { CSOState.communityCount = n; renderNavigationTree(); }
    },
    setAboutCount: function (n) {
      if (CSOState.aboutCount !== n) { CSOState.aboutCount = n; renderNavigationTree(); }
    },
    setStudentLmsCount: function (n) {
      if (CSOState.studentLmsCount !== n) { CSOState.studentLmsCount = n; renderNavigationTree(); }
    },
    setCareersCount: function (n) {
      if (CSOState.careersCount !== n) { CSOState.careersCount = n; renderNavigationTree(); }
    },
    setExamUpdatesCount: function (n) {
      if (CSOState.examUpdatesCount !== n) { CSOState.examUpdatesCount = n; renderNavigationTree(); }
    },
    setSchemesCount: function (n) {
      if (CSOState.schemesCount !== n) { CSOState.schemesCount = n; renderNavigationTree(); }
    },
    setJobsCount: function (n) {
      if (CSOState.jobsCount !== n) { CSOState.jobsCount = n; renderNavigationTree(); }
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
    openFileManager: function (tab) { openFileManager(tab); },
    openBroadcastStudio: function () { openBroadcastStudio(); },
    openUtilitiesStudio: function () { openUtilitiesStudio(); },
    openNeuralSection: function (k, g, t, id) { openNeuralSection(k, g, t, id); },
    refreshCustomModules: refreshCustomModules,
    openSystemOpsTab: function (tab) { openSystemOps(tab); },
    openAiCopilot: function (tab) {
      if (window.CSOAiCopilotV533 && typeof window.CSOAiCopilotV533.open === 'function') {
        window.CSOAiCopilotV533.open(tab || 'monitor');
      }
    },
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

  // v557: Unified Quick-Jump Router across 13-Hub Studio + Embedded Tabs
  window.CSOAdminJumpToHub = function (hubKey, tabKey) {
    var k = String(hubKey || 'overview').toLowerCase();
    var t = String(tabKey || '').trim();
    if (k === 'overview' || k === 'tasks') {
      CSOState.activeNeuralSection = '';
      selectModule(OV_FOLDER_ID, OV_MODULE_ID);
      if (t === 'tasks' || k === 'tasks') {
        setTimeout(function () {
          if (window.CSOOverviewLiveV509 && typeof window.CSOOverviewLiveV509.openTasksTab === 'function') {
            window.CSOOverviewLiveV509.openTasksTab();
          }
        }, 60);
      }
      return;
    }
    if (k === 'security' || k === 'security-backups') {
      openNeuralSection('security', 'Security, Cache & Backups Studio', 'v557 · Intrusion Alerts, WAF, 2FA, DPDP & R2 Vault', t || 'headers');
      return;
    }
    if (k === 'seo') {
      openNeuralSection('seo', 'SEO, Redirects & Link Health Studio', 'v555 · SERP/OG, $0 AI, 6-Sitemap & Edge Redirects', t || 'auditor');
      return;
    }
    if (k === 'lms' || k === 'student-lms' || k === 'candidates') {
      openNeuralSection('student-lms', 'Student LMS Studio', 'v557 · Courses, Mock Tests & Candidate 360° Desk', t || 'students');
      return;
    }
    if (k === 'jobs') {
      openNeuralSection('jobs', 'Jobs Studio', 'v557 · Live Jobs & Automated .gov.in Watcher', t || 'jobs');
      return;
    }
    if (k === 'community') {
      openNeuralSection('community', 'Community & Inbox Studio', 'v557 · Q&A, Grievances & Broadcast Digests', t || 'moderation');
      return;
    }
    if (k === 'study-library' || k === 'study') {
      openNeuralSection('study-library', 'Study Library Studio', 'v557 · Notes, School Desk & CSO Vidya Daan', t || 'resources');
      return;
    }
    openNeuralSection(k, k, 'Live D1', t || '');
  };

  // v557: Real-Time Unauthorized Login & Intrusion Alert Banner
  window.CSORefreshIntrusionBanner = function () {
    var banner = document.getElementById('csoIntrusionAlertBanner');
    if (!banner) return;
    fetch('/api/admin/security-studio?alertsOnly=1', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.alerts) || !d.alerts.length) {
          banner.hidden = true;
          banner.replaceChildren();
          return;
        }
        var latest = d.alerts[0];
        banner.replaceChildren();
        var info = el('div', 'cso-intrusion-banner__info');
        info.appendChild(el('strong', '', '🚨 Security Alert (' + d.alerts.length + ' unacknowledged): ' + (latest.title || latest.event_type)));
        info.appendChild(el('span', '', (latest.detail || '') + ' · ' + (latest.ist_timestamp || '') + ' · ' + (latest.country || 'XX') + (latest.as_org ? (' (' + latest.as_org + ')') : '') + ' · ' + (latest.browser_os || '')));
        banner.appendChild(info);

        var acts = el('div', 'cso-intrusion-banner__acts');
        var bInspect = el('button', 'cso-intrusion-btn', 'Inspect Login Details');
        bInspect.type = 'button';
        bInspect.addEventListener('click', function () { window.CSOAdminJumpToHub('security', 'headers'); });
        acts.appendChild(bInspect);

        if (latest.source_ip && latest.source_ip !== '0.0.0.0') {
          var bBlock = el('button', 'cso-intrusion-btn cso-intrusion-btn--danger', 'Block Source IP');
          bBlock.type = 'button';
          bBlock.addEventListener('click', function () {
            fetch('/api/admin/security-studio', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
              body: JSON.stringify({ action: 'block_ip', ip_address: latest.source_ip, reason: 'Blocked from Admin Intrusion Banner (' + latest.event_type + ')' })
            }).then(function () { window.CSORefreshIntrusionBanner(); });
          });
          acts.appendChild(bBlock);
        }

        var bRevoke = el('button', 'cso-intrusion-btn', 'Revoke All Other Sessions');
        bRevoke.type = 'button';
        bRevoke.addEventListener('click', function () {
          if (!window.confirm('Revoke all other active sessions across devices?')) return;
          fetch('/api/admin/security-studio', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({ action: 'revoke_other_sessions' })
          }).then(function () { window.CSORefreshIntrusionBanner(); });
        });
        acts.appendChild(bRevoke);

        var bAck = el('button', 'cso-intrusion-btn', 'Acknowledge All');
        bAck.type = 'button';
        bAck.addEventListener('click', function () {
          fetch('/api/admin/security-studio', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({ action: 'acknowledge_alerts' })
          }).then(function () { window.CSORefreshIntrusionBanner(); });
        });
        acts.appendChild(bAck);

        banner.appendChild(acts);
        banner.hidden = false;
      })
      .catch(function () {});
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
    refreshCustomModules();
    window.CSORefreshIntrusionBanner();
  });
})(window, document);

/**
 * Common Sense Odisha — Student / Candidate LMS Dashboard (v503)
 * Strict CSP: safe DOM APIs only (document.createElement, textContent, replaceChildren)
 * Full EN / ଓଡ଼ିଆ bilingual support + Live D1 hydration + Local-first sync
 */
(function () {
  'use strict';

  const STORAGE_ASSIGN = 'cso_lms_v503_assignments';
  const STORAGE_READ_NOTICES = 'cso_lms_v503_read_notices';
  const STORAGE_PREFS = 'cso_lms_v503_prefs';
  const STORAGE_LAYOUT = 'cso_lms_layout_v504';
  const STORAGE_ACCOUNT = 'cso_lms_account_v504';

  const ODISHA_DISTRICTS = [
    'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack',
    'Deogarh', 'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur',
    'Jharsuguda', 'Kalahandi', 'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha',
    'Koraput', 'Malkangiri', 'Mayurbhanj', 'Nabarangpur', 'Nayagarh', 'Nuapada',
    'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];

  const SUBJECT_CHIPS = [
    'Odisha GK & Current Affairs',
    'Odia Grammar',
    'English',
    'Quantitative Aptitude',
    'Reasoning',
    'Computer & IT',
    'General Science',
    'Polity & Economy'
  ];

  const CATEGORIES = ['UR', 'SEBC', 'SC', 'ST', 'EWS', 'PwBD'];
  const EXAM_TRACKS = ['OSSC / OSSSC', 'OPSC OAS', 'OTET / OSSTET / LTR', 'SSC / Banking / Railway', 'College / Scholarship'];
  const QUALIFICATIONS = ['10th / Matric', '+2 / Intermediate', 'Graduate', 'Post-Graduate', 'B.Ed / Technical'];

  const I18N = {
    en: {
      sidebarTitle: 'Student LMS',
      navDashboard: 'Dashboard',
      navCourses: 'My Courses',
      navReport: 'Report Card',
      navNotices: 'Notice or Inbox',
      navMaterials: 'Material & Ebook',
      navUtilities: 'Utilities',
      navCommunity: 'Community',
      navTests: 'Test & Exams',
      navProfile: 'Profile',
      navSettings: 'Settings',
      navLogout: 'Logout',
      searchPlaceholder: 'Search courses, materials, notices, tests...',
      welcome: 'Welcome back',
      guestName: 'Aspirant',
      welcomeSub: 'Track your Odisha & National exam prep, deadlines, and study progress in one place.',
      kpiCourses: 'Active Courses',
      kpiScore: 'Avg. Test Score',
      kpiAssign: 'Pending Assignments',
      resumeTitle: 'Continue Where You Left Off',
      resumeBtn: 'Resume Module',
      noticesTitle: 'Latest Notices & Deadlines',
      viewAll: 'View All',
      calTitle: 'Smart Calendar',
      assignTitle: 'Assignments',
      clearFilter: 'Show All',
      legendAssign: 'Assignment',
      legendTest: 'Test / Exam',
      legendDeadline: 'Deadline',
      markRead: 'Mark Read',
      markUnread: 'Unread',
      openLink: 'Open',
      noResults: 'No matching items found.',
      loginBtn: 'Sign In',
      signupBtn: 'Sign Up',
      adminBtn: 'Admin Studio',
      dashBtn: 'Student Dashboard',
      accountSettingsBtn: 'Account Settings',
      saveBtn: 'Save Changes',
      savedMsg: 'Saved successfully.'
    },
    or: {
      sidebarTitle: 'ଛାତ୍ର LMS',
      navDashboard: 'ଡ୍ୟାସବୋର୍ଡ',
      navCourses: 'ମୋ ପାଠ୍ୟକ୍ରମ',
      navReport: 'ରିପୋର୍ଟ କାର୍ଡ',
      navNotices: 'ସୂଚନା ଓ ଇନବକ୍ସ',
      navMaterials: 'ଅଧ୍ୟୟନ ସାମଗ୍ରୀ',
      navUtilities: 'ଉପକରଣ',
      navCommunity: 'ସମୁଦାୟ',
      navTests: 'ପରୀକ୍ଷା ଓ ମକ୍ ଟେଷ୍ଟ',
      navProfile: 'ପ୍ରୋଫାଇଲ୍',
      navSettings: 'ସେଟିଂସ୍',
      navLogout: 'ଲଗଆଉଟ୍',
      searchPlaceholder: 'ପାଠ୍ୟକ୍ରମ, ସୂଚନା, ପରୀକ୍ଷା ଖୋଜନ୍ତୁ...',
      welcome: 'ସ୍ୱାଗତମ୍',
      guestName: 'ଆଶାୟୀ',
      welcomeSub: 'ଓଡ଼ିଶା ଓ ଜାତୀୟ ପରୀକ୍ଷା ପ୍ରସ୍ତୁତି, ସମୟସୀମା ଏବଂ ଅଧ୍ୟୟନ ପ୍ରଗତି ଗୋଟିଏ ସ୍ଥାନରେ ଟ୍ରାକ୍ କରନ୍ତୁ।',
      kpiCourses: 'ସକ୍ରିୟ ପାଠ୍ୟକ୍ରମ',
      kpiScore: 'ହାରାହାରି ସ୍କୋର',
      kpiAssign: 'ବାକି ଆସାଇନମେଣ୍ଟ',
      resumeTitle: 'ଯେଉଁଠାରୁ ଛାଡ଼ିଥିଲେ ସେଠାରୁ ଆରମ୍ଭ କରନ୍ତୁ',
      resumeBtn: 'ଜାରି ରଖନ୍ତୁ',
      noticesTitle: 'ସଦ୍ୟତମ ସୂଚନା ଓ ସମୟସୀମା',
      viewAll: 'ସବୁ ଦେଖନ୍ତୁ',
      calTitle: 'ସ୍ମାର୍ଟ କ୍ୟାଲେଣ୍ଡର',
      assignTitle: 'ଆସାଇନମେଣ୍ଟ',
      clearFilter: 'ସବୁ ଦେଖାନ୍ତୁ',
      legendAssign: 'ଆସାଇନମେଣ୍ଟ',
      legendTest: 'ପରୀକ୍ଷା',
      legendDeadline: 'ଶେଷ ତାରିଖ',
      markRead: 'ପଢ଼ା ହେଲା',
      markUnread: 'ଅପଠିତ',
      openLink: 'ଖୋଲନ୍ତୁ',
      noResults: 'କୌଣସି ଫଳାଫଳ ମିଳିଲା ନାହିଁ।',
      loginBtn: 'ଲଗଇନ୍',
      signupBtn: 'ସାଇନ୍ ଅପ୍',
      adminBtn: 'ଆଡମିନ୍ ଷ୍ଟୁଡିଓ',
      dashBtn: 'ଛାତ୍ର ଡ୍ୟାସବୋର୍ଡ',
      accountSettingsBtn: 'ଆକାଉଣ୍ଟ ସେଟିଂସ୍',
      saveBtn: 'ସଂରକ୍ଷଣ କରନ୍ତୁ',
      savedMsg: 'ସଫଳତାର ସହ ସଂରକ୍ଷିତ ହେଲା।'
    }
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function safeGetJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSetJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function formatIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return formatIsoDate(d);
  }

  const state = {
    lang: (function () {
      try {
        const l = localStorage.getItem('cso_lang_pref') || 'en';
        return l === 'or' ? 'or' : 'en';
      } catch {
        return 'en';
      }
    })(),
    view: 'overview',
    search: '',
    user: null,
    calDate: new Date(),
    selectedDate: null,
    readNotices: new Set(safeGetJson(STORAGE_READ_NOTICES, [])),
    courses: [
      { id: 'opsc-oas', title: 'OPSC OAS Prelims & Mains Foundation', track: 'OPSC', pct: 68, cls: 'lms-w-68', nextLesson: 'Odisha Geography: River Systems & Soil', href: '/study-library/' },
      { id: 'ossc-cgl', title: 'OSSC CGL Quantitative & Reasoning', track: 'OSSC', pct: 82, cls: 'lms-w-82', nextLesson: 'Data Interpretation Practice Set 04', href: '/study-library/' },
      { id: 'osssc-ri', title: 'OSSSC RI / ARI / Amin Complete Prep', track: 'OSSSC', pct: 40, cls: 'lms-w-40', nextLesson: 'Odia Grammar: Sandhi & Samasa', href: '/study-library/' },
      { id: 'odia-gk', title: 'Odisha GK & Current Affairs 2026', track: 'GK', pct: 90, cls: 'lms-w-90', nextLesson: 'Odisha Budget & Welfare Schemes Digest', href: '/current-affairs/' }
    ],
    reports: [
      { subject: 'General Studies (Odisha & India)', score: 84, max: 100, status: 'Strong' },
      { subject: 'Quantitative Aptitude', score: 76, max: 100, status: 'On Track' },
      { subject: 'Odia Language & Grammar', score: 91, max: 100, status: 'Top 5%' },
      { subject: 'Reasoning & Mental Ability', score: 72, max: 100, status: 'Practice' }
    ],
    tests: [
      { id: 't1', title: 'OPSC OAS Full-Length Mock Test #05', date: addDaysIso(2), duration: '120 min', status: 'Upcoming', href: '/study-library/' },
      { id: 't2', title: 'OSSC CGL Weekly Speed Drill', date: addDaysIso(5), duration: '60 min', status: 'Pending', href: '/study-library/' },
      { id: 't3', title: 'Odisha Current Affairs Monthly Quiz', date: addDaysIso(9), duration: '30 min', status: 'Pending', href: '/current-affairs/' }
    ],
    materials: [
      { title: 'Odisha Geography & History Concise E-Book (PDF)', category: 'Notes', href: '/study-library/notes/' },
      { title: 'OPSC / OSSC Previous Year Question Bank (2018–2025)', category: 'PYQs', href: '/study-library/pyqs/' },
      { title: 'Monthly Current Affairs Digest — Bilingual EN/ଓଡ଼ିଆ', category: 'Current Affairs', href: '/study-library/current-affairs/' },
      { title: 'Official Exam Syllabus & Pattern Compendium', category: 'Syllabus', href: '/study-library/syllabus/' }
    ],
    notices: [
      { id: 'n1', title: 'OPSC Civil Services Prelims Exam Schedule Update', date: addDaysIso(1), tag: 'Exam', href: '/exam-updates/' },
      { id: 'n2', title: 'Odisha Post-Matric & State Scholarship Portal Verification', date: addDaysIso(4), tag: 'Scheme', href: '/schemes/' },
      { id: 'n3', title: 'OSSSC Combined Recruitment Admit Card Notice', date: addDaysIso(7), tag: 'Job', href: '/jobs/' }
    ],
    assignments: safeGetJson(STORAGE_ASSIGN, null) || [
      { id: 'a1', title: 'Complete Odisha Rivers & Dams Revision Sheet', due: addDaysIso(1), done: false },
      { id: 'a2', title: 'Solve 25 OSSC CGL Quantitative PYQs', due: addDaysIso(2), done: false },
      { id: 'a3', title: 'Review Odia Grammar Mock Mistakes', due: addDaysIso(5), done: true }
    ]
  };

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  function applyTheme(mode) {
    const isDark = mode === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'system');
    document.documentElement.setAttribute('data-cso-theme', isDark ? 'dark' : 'system');
    document.documentElement.setAttribute('data-cso-resolved-mode', isDark ? 'dark' : 'light');
    try {
      localStorage.setItem('cso_portal_theme', isDark ? 'dark' : 'system');
    } catch {}
  }

  function initTheme() {
    let saved = 'system';
    try { saved = localStorage.getItem('cso_portal_theme') || 'system'; } catch {}
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const mode = saved === 'dark' || (saved === 'system' && prefersDark) ? 'dark' : 'light';
    applyTheme(mode);
  }

  function syncLangUI() {
    document.documentElement.lang = state.lang === 'or' ? 'or' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const k = node.getAttribute('data-i18n');
      if (k) node.textContent = t(k);
    });
    const searchInput = document.getElementById('lms-search-input');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');
    try { localStorage.setItem('cso_lang_pref', state.lang); } catch {}
  }

  function updateBadges() {
    const unread = state.notices.filter((n) => !state.readNotices.has(n.id)).length;
    const bNotices = document.getElementById('lms-badge-notices');
    if (bNotices) {
      bNotices.textContent = String(unread);
      bNotices.hidden = unread === 0;
    }
    const pendingTests = state.tests.length;
    const bTests = document.getElementById('lms-badge-tests');
    if (bTests) {
      bTests.textContent = String(pendingTests);
      bTests.hidden = pendingTests === 0;
    }
  }

  function matchesSearch(text) {
    if (!state.search) return true;
    return String(text || '').toLowerCase().includes(state.search);
  }

  function renderAccountPopover() {
    const pop = document.getElementById('lms-account-popover');
    if (!pop) return;
    const frag = document.createDocumentFragment();
    if (state.user) {
      const head = el('div', 'lms-pop-head');
      head.appendChild(el('div', 'lms-pop-name', state.user.name || t('guestName')));
      if (state.user.email) head.appendChild(el('div', 'lms-pop-email', state.user.email));
      frag.appendChild(head);

      const dashBtn = el('button', 'lms-pop-item', t('dashBtn'));
      dashBtn.type = 'button';
      dashBtn.addEventListener('click', () => { pop.hidden = true; setView('overview'); });
      frag.appendChild(dashBtn);

      const acctSettingsBtn = el('button', 'lms-pop-item', t('accountSettingsBtn'));
      acctSettingsBtn.type = 'button';
      acctSettingsBtn.addEventListener('click', () => { pop.hidden = true; setView('account-settings'); });
      frag.appendChild(acctSettingsBtn);

      if (state.user.role === 'admin' || state.user.role === 'superadmin') {
        const adm = el('a', 'lms-pop-item', t('adminBtn'));
        adm.href = '/admin/';
        frag.appendChild(adm);
      }

      const outBtn = el('button', 'lms-pop-item lms-pop-item--danger', t('navLogout'));
      outBtn.type = 'button';
      outBtn.addEventListener('click', doLogout);
      frag.appendChild(outBtn);
    } else {
      const login = el('a', 'lms-pop-item', t('loginBtn'));
      login.href = '/?auth=login';
      frag.appendChild(login);
      const signup = el('a', 'lms-pop-item', t('signupBtn'));
      signup.href = '/?auth=signup';
      frag.appendChild(signup);
      const acctSettingsBtn = el('button', 'lms-pop-item', t('accountSettingsBtn'));
      acctSettingsBtn.type = 'button';
      acctSettingsBtn.addEventListener('click', () => { pop.hidden = true; setView('account-settings'); });
      frag.appendChild(acctSettingsBtn);
    }
    pop.replaceChildren(frag);
  }

  async function doLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {}
    try {
      localStorage.removeItem('cso_candidate_session_v1');
      localStorage.removeItem('cso_candidate_profile');
      localStorage.removeItem('cso_auth_token');
    } catch {}
    window.location.href = '/';
  }

  async function persistAssignmentsToD1() {
    safeSetJson(STORAGE_ASSIGN, state.assignments);
    if (!state.user) return;
    const payload = { lms_v503: {} };
    state.assignments.forEach((a) => { payload.lms_v503[a.id] = Boolean(a.done); });
    try {
      await fetch('/api/candidate/checklist', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checklists: payload })
      });
    } catch {}
  }

  function renderCalendar() {
    const card = document.getElementById('lms-calendar-card');
    if (!card) return;
    const year = state.calDate.getFullYear();
    const month = state.calDate.getMonth();
    const todayIso = formatIsoDate(new Date());

    const assignDates = new Set(state.assignments.filter((a) => !a.done).map((a) => a.due));
    const testDates = new Set(state.tests.map((x) => x.date));
    const deadlineDates = new Set(state.notices.map((n) => n.date));

    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-cal-head');
    const monthLabel = state.calDate.toLocaleDateString(state.lang === 'or' ? 'or-IN' : 'en-IN', { month: 'long', year: 'numeric' });
    head.appendChild(el('div', 'lms-cal-month', monthLabel));

    const nav = el('div', 'lms-cal-nav');
    const prev = el('button', 'lms-cal-nav-btn', '‹');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous month');
    prev.addEventListener('click', () => { state.calDate = new Date(year, month - 1, 1); renderCalendar(); });
    const next = el('button', 'lms-cal-nav-btn', '›');
    next.type = 'button';
    next.setAttribute('aria-label', 'Next month');
    next.addEventListener('click', () => { state.calDate = new Date(year, month + 1, 1); renderCalendar(); });
    nav.append(prev, next);
    head.appendChild(nav);
    frag.appendChild(head);

    const grid = el('div', 'lms-cal-grid');
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d) => grid.appendChild(el('div', 'lms-cal-dow', d)));

    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < firstDow; i++) {
      grid.appendChild(el('div', 'lms-cal-day is-empty', ''));
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const btn = el('button', 'lms-cal-day', String(day));
      btn.type = 'button';
      if (iso === todayIso) btn.classList.add('is-today');
      if (state.selectedDate === iso) btn.classList.add('is-selected');

      const dots = el('span', 'lms-cal-dots');
      if (assignDates.has(iso)) dots.appendChild(el('span', 'lms-dot lms-dot--assign'));
      if (testDates.has(iso)) dots.appendChild(el('span', 'lms-dot lms-dot--test'));
      if (deadlineDates.has(iso)) dots.appendChild(el('span', 'lms-dot lms-dot--deadline'));
      if (dots.childNodes.length) btn.appendChild(dots);

      btn.addEventListener('click', () => {
        state.selectedDate = state.selectedDate === iso ? null : iso;
        renderCalendar();
        renderAssignments();
      });
      grid.appendChild(btn);
    }
    frag.appendChild(grid);

    // If current month has 0 remaining upcoming events while next month has upcoming events, show 1-tap jump pill
    const curPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    const nextMonthDate = new Date(year, month + 1, 1);
    const nextPrefix = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}-`;
    const allEventDates = new Set([...assignDates, ...testDates, ...deadlineDates]);
    let curUpcoming = 0;
    let nextUpcoming = 0;
    allEventDates.forEach((iso) => {
      if (iso.startsWith(curPrefix) && iso >= todayIso) curUpcoming++;
      else if (iso.startsWith(nextPrefix)) nextUpcoming++;
    });
    if (curUpcoming === 0 && nextUpcoming > 0) {
      const nextShort = nextMonthDate.toLocaleDateString(state.lang === 'or' ? 'or-IN' : 'en-IN', { month: 'short' });
      const jumpLabel = state.lang === 'or'
        ? `${nextShort} ରେ ${nextUpcoming} ଟି ଆଗାମୀ କାର୍ଯ୍ୟକ୍ରମ →`
        : `${nextUpcoming} upcoming in ${nextShort} →`;
      const jumpBtn = el('button', 'lms-cal-next-pill', jumpLabel);
      jumpBtn.type = 'button';
      jumpBtn.addEventListener('click', () => {
        state.calDate = nextMonthDate;
        renderCalendar();
      });
      frag.appendChild(jumpBtn);
    }

    const legend = el('div', 'lms-cal-legend');
    [
      ['lms-dot--assign', t('legendAssign')],
      ['lms-dot--test', t('legendTest')],
      ['lms-dot--deadline', t('legendDeadline')]
    ].forEach(([cls, lbl]) => {
      const item = el('span', 'lms-legend-item');
      item.appendChild(el('span', `lms-dot ${cls}`));
      item.appendChild(el('span', '', lbl));
      legend.appendChild(item);
    });
    frag.appendChild(legend);

    card.replaceChildren(frag);
  }

  function sanitizeAssignments(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((a) => {
      const title = String((a && a.title) || '').trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        id: String((a && a.id) || ('asg_' + out.length)),
        title,
        title_or: String((a && a.title_or) || ''),
        due: String((a && a.due) || addDaysIso(1)).slice(0, 10),
        dotType: String((a && a.dotType) || 'assignment'),
        done: Boolean(a && a.done)
      });
    });
    return out;
  }

  function sanitizeNotices(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((n) => {
      const title = String((n && n.title) || '').trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        id: String((n && n.id) || ('ntc_' + out.length)),
        title,
        title_or: String((n && n.title_or) || ''),
        date: String((n && n.date) || addDaysIso(1)).slice(0, 10),
        tag: String((n && n.tag) || 'Exam'),
        href: String((n && n.href) || '/exam-updates/')
      });
    });
    return out;
  }

  function renderAssignments() {
    const card = document.getElementById('lms-assignments-card');
    if (!card) return;
    state.assignments = sanitizeAssignments(state.assignments);
    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h2', 'lms-sec-title', t('assignTitle')));
    if (state.selectedDate) {
      const clr = el('button', 'lms-btn lms-btn--sm', t('clearFilter'));
      clr.type = 'button';
      clr.addEventListener('click', () => { state.selectedDate = null; renderCalendar(); renderAssignments(); });
      head.appendChild(clr);
    }
    frag.appendChild(head);

    const items = state.assignments.filter((a) => !state.selectedDate || a.due === state.selectedDate);
    if (!items.length) {
      frag.appendChild(el('div', 'lms-empty', t('noResults')));
    } else {
      const ul = el('ul', 'lms-assign-list');
      items.forEach((a, idx) => {
        const displayTitle = (state.lang === 'or' && a.title_or) ? a.title_or : a.title;
        const li = el('li', `lms-assign-item${a.done ? ' is-done' : ''}`);
        li.appendChild(el('span', 'lms-assign-num', `${idx + 1}.`));
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'lms-assign-check';
        chk.checked = Boolean(a.done);
        chk.setAttribute('aria-label', displayTitle);
        chk.addEventListener('change', () => {
          a.done = chk.checked;
          persistAssignmentsToD1();
          renderAssignments();
          renderCalendar();
          if (state.view === 'overview') renderCenter();
        });
        li.appendChild(chk);

        const body = el('div', 'lms-assign-body');
        body.appendChild(el('div', 'lms-assign-title', displayTitle));
        body.appendChild(el('div', 'lms-assign-due', `Due: ${a.due}`));
        li.appendChild(body);
        ul.appendChild(li);
      });
      frag.appendChild(ul);
    }
    card.replaceChildren(frag);
  }

  function resolveGreetingName() {
    const brandRe = /^(common\s*sense\s*odisha|cs\s*odisha|csodisha)$/i;
    const savedAcct = safeGetJson(STORAGE_ACCOUNT, {});
    const candidates = [savedAcct.fullName, state.user && state.user.name];
    for (const raw of candidates) {
      const clean = typeof raw === 'string' ? raw.trim() : '';
      if (clean && !brandRe.test(clean)) return clean;
    }
    return t('guestName');
  }

  function renderOverview(frag) {
    const welcome = el('section', 'lms-card lms-welcome');
    const wCopy = el('div');
    const name = resolveGreetingName();
    wCopy.appendChild(el('h1', 'lms-welcome__title', `${t('welcome')}, ${name}`));
    wCopy.appendChild(el('p', 'lms-welcome__sub', t('welcomeSub')));
    welcome.appendChild(wCopy);
    frag.appendChild(welcome);

    const kpis = el('section', 'lms-kpi-grid');
    const pendingAssign = state.assignments.filter((a) => !a.done).length;
    const avgScore = Math.round(state.reports.reduce((s, r) => s + r.score, 0) / Math.max(1, state.reports.length));
    [
      [t('kpiCourses'), String(state.courses.length), 'OPSC · OSSC · OSSSC'],
      [t('kpiScore'), `${avgScore}%`, '+4% vs last mock'],
      [t('kpiAssign'), String(pendingAssign), `${state.assignments.length} total`]
    ].forEach(([lbl, val, hint]) => {
      const k = el('div', 'lms-kpi');
      k.appendChild(el('div', 'lms-kpi__label', lbl));
      k.appendChild(el('div', 'lms-kpi__val', val));
      k.appendChild(el('div', 'lms-kpi__hint', hint));
      kpis.appendChild(k);
    });
    frag.appendChild(kpis);

    // Resume card
    const topCourse = state.courses[0];
    if (topCourse && matchesSearch(`${topCourse.title} ${topCourse.nextLesson}`)) {
      const res = el('section', 'lms-card');
      const rHead = el('div', 'lms-sec-head');
      rHead.appendChild(el('h2', 'lms-sec-title', t('resumeTitle')));
      const rBtn = el('a', 'lms-btn lms-btn--primary lms-btn--sm', t('resumeBtn'));
      rBtn.href = topCourse.href;
      rHead.appendChild(rBtn);
      res.appendChild(rHead);
      res.appendChild(el('div', 'lms-row__title', topCourse.title));
      res.appendChild(el('div', 'lms-row__meta', `${topCourse.nextLesson} · ${topCourse.pct}%`));
      const prog = el('div', 'lms-progress');
      prog.appendChild(el('div', `lms-progress__bar ${topCourse.cls}`));
      res.appendChild(prog);
      frag.appendChild(res);
    }

    // Latest Notices & Deadlines
    const nCard = el('section', 'lms-card');
    const nHead = el('div', 'lms-sec-head');
    nHead.appendChild(el('h2', 'lms-sec-title', t('noticesTitle')));
    const allBtn = el('button', 'lms-btn lms-btn--sm', t('viewAll'));
    allBtn.type = 'button';
    allBtn.addEventListener('click', () => setView('notices'));
    nHead.appendChild(allBtn);
    nCard.appendChild(nHead);

    const filteredNotices = sanitizeNotices(state.notices).filter((n) => matchesSearch(`${n.title} ${n.tag}`)).slice(0, 4);
    if (!filteredNotices.length) {
      nCard.appendChild(el('div', 'lms-empty', t('noResults')));
    } else {
      const list = el('div', 'lms-list');
      filteredNotices.forEach((n) => {
        const row = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        const dispTitle = (state.lang === 'or' && n.title_or) ? n.title_or : n.title;
        const link = el('a', 'lms-row__title', dispTitle);
        link.href = n.href || '/exam-updates/';
        main.appendChild(link);
        main.appendChild(el('div', 'lms-row__meta', n.date));
        row.appendChild(main);
        row.appendChild(el('span', 'lms-tag', n.tag));
        list.appendChild(row);
      });
      nCard.appendChild(list);
    }
    frag.appendChild(nCard);
  }

  function renderCourses(frag) {
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h1', 'lms-sec-title', t('navCourses')));
    card.appendChild(head);

    const items = state.courses.filter((c) => matchesSearch(`${c.title} ${c.track} ${c.nextLesson}`));
    if (!items.length) {
      card.appendChild(el('div', 'lms-empty', t('noResults')));
    } else {
      const grid = el('div', 'lms-grid-2');
      items.forEach((c) => {
        const box = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        const a = el('a', 'lms-row__title', c.title);
        a.href = c.href;
        main.appendChild(a);
        main.appendChild(el('div', 'lms-row__meta', `${c.track} · ${c.nextLesson} (${c.pct}%)`));
        const p = el('div', 'lms-progress');
        p.appendChild(el('div', `lms-progress__bar ${c.cls}`));
        main.appendChild(p);
        box.appendChild(main);
        grid.appendChild(box);
      });
      card.appendChild(grid);
    }
    frag.appendChild(card);
  }

  function renderReport(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navReport')));
    const list = el('div', 'lms-list');
    state.reports.filter((r) => matchesSearch(r.subject)).forEach((r) => {
      const row = el('div', 'lms-row');
      const main = el('div', 'lms-row__main');
      main.appendChild(el('div', 'lms-row__title', r.subject));
      main.appendChild(el('div', 'lms-row__meta', `${r.score} / ${r.max}`));
      row.appendChild(main);
      row.appendChild(el('span', 'lms-tag lms-tag--ok', r.status));
      list.appendChild(row);
    });
    card.appendChild(list);
    frag.appendChild(card);
  }

  function renderNotices(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navNotices')));
    const items = state.notices.filter((n) => matchesSearch(`${n.title} ${n.tag}`));
    if (!items.length) {
      card.appendChild(el('div', 'lms-empty', t('noResults')));
    } else {
      const list = el('div', 'lms-list');
      items.forEach((n) => {
        const isRead = state.readNotices.has(n.id);
        const row = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        const a = el('a', 'lms-row__title', n.title);
        a.href = n.href || '/exam-updates/';
        main.appendChild(a);
        main.appendChild(el('div', 'lms-row__meta', `${n.tag} · ${n.date}`));
        row.appendChild(main);
        const btn = el('button', 'lms-btn lms-btn--sm', isRead ? t('markUnread') : t('markRead'));
        btn.type = 'button';
        btn.addEventListener('click', () => {
          if (state.readNotices.has(n.id)) state.readNotices.delete(n.id);
          else state.readNotices.add(n.id);
          safeSetJson(STORAGE_READ_NOTICES, Array.from(state.readNotices));
          updateBadges();
          renderCenter();
        });
        row.appendChild(btn);
        list.appendChild(row);
      });
      card.appendChild(list);
    }
    frag.appendChild(card);
  }

  function renderMaterials(frag) {
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h1', 'lms-sec-title', t('navMaterials')));
    const lib = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Study Library ↗');
    lib.href = '/study-library/';
    head.appendChild(lib);
    card.appendChild(head);

    const items = state.materials.filter((m) => matchesSearch(`${m.title} ${m.category}`));
    const list = el('div', 'lms-list');
    items.forEach((m) => {
      const row = el('div', 'lms-row');
      const main = el('div', 'lms-row__main');
      const a = el('a', 'lms-row__title', m.title);
      a.href = m.href;
      main.appendChild(a);
      main.appendChild(el('div', 'lms-row__meta', m.category));
      row.appendChild(main);
      row.appendChild(el('span', 'lms-tag', m.category));
      list.appendChild(row);
    });
    card.appendChild(items.length ? list : el('div', 'lms-empty', t('noResults')));
    frag.appendChild(card);
  }

  function renderUtilities(frag) {
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h1', 'lms-sec-title', t('navUtilities')));
    const all = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'All 24 Utilities ↗');
    all.href = '/utilities/';
    head.appendChild(all);
    card.appendChild(head);

    const grid = el('div', 'lms-grid-2');
    [
      ['Age-on-Cutoff Calculator', '/utilities/age-calculator'],
      ['Exam Photo & Signature Resizer', '/utilities/photo-resizer'],
      ['PDF Compressor & Merger', '/utilities/pdf-compressor'],
      ['Negative Marking Simulator', '/utilities/negative-marking-calculator'],
      ['Odisha 30-District Atlas', '/utilities/odisha-atlas'],
      ['OPSC / OSSC OTR Checklist', '/utilities/otr-document-checklist']
    ].forEach(([title, href]) => {
      const row = el('div', 'lms-row');
      const a = el('a', 'lms-row__title', title);
      a.href = href;
      row.appendChild(a);
      grid.appendChild(row);
    });
    card.appendChild(grid);
    frag.appendChild(card);
  }

  function renderCommunity(frag) {
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h1', 'lms-sec-title', t('navCommunity')));
    const hub = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Open Community ↗');
    hub.href = '/community/';
    head.appendChild(hub);
    card.appendChild(head);

    const list = el('div', 'lms-list');
    [
      ['Ask a Doubt / Exam Q&A', '/community/ask-doubt', 'Peer Q&A'],
      ['Exam Reviews & Shift Analysis', '/community/exam-reviews', 'Reviews'],
      ['Success Stories & Topper Notes', '/community/success-stories', 'Toppers']
    ].forEach(([title, href, tag]) => {
      const row = el('div', 'lms-row');
      const a = el('a', 'lms-row__title', title);
      a.href = href;
      row.appendChild(a);
      row.appendChild(el('span', 'lms-tag', tag));
      list.appendChild(row);
    });
    card.appendChild(list);
    frag.appendChild(card);
  }

  function renderTests(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navTests')));
    const items = state.tests.filter((x) => matchesSearch(`${x.title} ${x.status}`));
    const list = el('div', 'lms-list');
    items.forEach((x) => {
      const row = el('div', 'lms-row');
      const main = el('div', 'lms-row__main');
      const a = el('a', 'lms-row__title', x.title);
      a.href = x.href;
      main.appendChild(a);
      main.appendChild(el('div', 'lms-row__meta', `${x.date} · ${x.duration}`));
      row.appendChild(main);
      row.appendChild(el('span', 'lms-tag lms-tag--warn', x.status));
      list.appendChild(row);
    });
    card.appendChild(items.length ? list : el('div', 'lms-empty', t('noResults')));
    frag.appendChild(card);
  }

  function renderProfile(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navProfile')));

    const saved = safeGetJson(STORAGE_PREFS, {});
    const profile = {
      district: saved.district || (state.user && state.user.district) || 'Khordha',
      category: saved.category || 'UR',
      examTrack: saved.examTrack || 'OSSC / OSSSC',
      qualification: saved.qualification || 'Graduate',
      subjects: Array.isArray(saved.subjects) && saved.subjects.length ? saved.subjects : ['Odisha GK & Current Affairs', 'Odia Grammar']
    };

    // Profile Summary Header
    const summary = el('div', 'lms-profile-summary');
    summary.appendChild(el('div', 'lms-row__title', `${profile.examTrack} · ${profile.district}`));
    const metaRow = el('div', 'lms-profile-meta-row');
    metaRow.appendChild(el('span', 'lms-tag', profile.category));
    metaRow.appendChild(el('span', 'lms-tag lms-tag--ok', profile.qualification));
    profile.subjects.forEach((s) => metaRow.appendChild(el('span', 'lms-tag lms-tag--warn', s)));
    summary.appendChild(metaRow);
    card.appendChild(summary);

    const form = el('form', 'lms-form');

    // Subject Preferences (multi-select chips)
    const fSub = el('div', 'lms-field');
    fSub.appendChild(el('label', '', 'Subject Preferences'));
    const chipGroup = el('div', 'lms-chip-group');
    const selectedSet = new Set(profile.subjects);
    SUBJECT_CHIPS.forEach((subj) => {
      const chip = el('button', `lms-chip${selectedSet.has(subj) ? ' is-selected' : ''}`, subj);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(selectedSet.has(subj)));
      chip.addEventListener('click', () => {
        if (selectedSet.has(subj)) selectedSet.delete(subj);
        else selectedSet.add(subj);
        chip.classList.toggle('is-selected', selectedSet.has(subj));
        chip.setAttribute('aria-pressed', String(selectedSet.has(subj)));
      });
      chipGroup.appendChild(chip);
    });
    fSub.appendChild(chipGroup);
    form.appendChild(fSub);

    function makeSelect(labelText, options, current) {
      const f = el('div', 'lms-field');
      f.appendChild(el('label', '', labelText));
      const sel = el('select', 'lms-input');
      options.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        if (opt === current) o.selected = true;
        sel.appendChild(o);
      });
      f.appendChild(sel);
      return { f, sel };
    }

    const dist = makeSelect('Region / District (30 Odisha Districts)', ODISHA_DISTRICTS, profile.district);
    const cat = makeSelect('Community / Category', CATEGORIES, profile.category);
    const track = makeSelect('Target Exam Track', EXAM_TRACKS, profile.examTrack);
    const qual = makeSelect('Highest Qualification', QUALIFICATIONS, profile.qualification);
    form.append(dist.f, cat.f, track.f, qual.f);

    const toast = el('div', 'lms-toast', '');
    toast.hidden = true;
    const btn = el('button', 'lms-btn lms-btn--primary', t('saveBtn'));
    btn.type = 'submit';
    form.append(btn, toast);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const updated = {
        district: dist.sel.value,
        category: cat.sel.value,
        examTrack: track.sel.value,
        qualification: qual.sel.value,
        subjects: Array.from(selectedSet)
      };
      safeSetJson(STORAGE_PREFS, updated);
      if (state.user) {
        try {
          await fetch('/api/candidate/account', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ district: updated.district, targetStreams: updated.subjects })
          });
        } catch {}
      }
      renderCenter();
      const liveToast = document.querySelector('#lms-center .lms-toast');
      if (liveToast) {
        liveToast.textContent = t('savedMsg');
        liveToast.hidden = false;
      }
    });

    card.appendChild(form);
    frag.appendChild(card);
  }

  function renderAccountSettings(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('accountSettingsBtn')));
    const saved = safeGetJson(STORAGE_ACCOUNT, {});
    const form = el('form', 'lms-form');

    const fName = el('div', 'lms-field');
    fName.appendChild(el('label', '', 'Full Name'));
    const nameIn = el('input', 'lms-input');
    nameIn.type = 'text';
    nameIn.value = saved.fullName || (state.user && state.user.name) || '';
    fName.appendChild(nameIn);

    const fEmail = el('div', 'lms-field');
    fEmail.appendChild(el('label', '', 'Email Address'));
    const emailIn = el('input', 'lms-input');
    emailIn.type = 'email';
    emailIn.value = saved.email || (state.user && state.user.email) || '';
    fEmail.appendChild(emailIn);

    const fPhone = el('div', 'lms-field');
    fPhone.appendChild(el('label', '', 'Phone Number (10-digit Indian Mobile)'));
    const phoneIn = el('input', 'lms-input');
    phoneIn.type = 'tel';
    phoneIn.maxLength = 10;
    phoneIn.placeholder = '9876543210';
    phoneIn.value = saved.phone || (state.user && state.user.phone) || '';
    fPhone.appendChild(phoneIn);

    const fLang = el('div', 'lms-field');
    fLang.appendChild(el('label', '', 'Preferred Language'));
    const langSel = el('select', 'lms-input');
    [['en', 'English'], ['or', 'ଓଡ଼ିଆ']].forEach(([val, lbl]) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = lbl;
      if (val === state.lang) o.selected = true;
      langSel.appendChild(o);
    });
    fLang.appendChild(langSel);

    const notifLabel = el('label', 'lms-check-row');
    const notifChk = document.createElement('input');
    notifChk.type = 'checkbox';
    notifChk.checked = saved.examAlerts !== false;
    notifLabel.append(notifChk, el('span', '', 'Enable Exam & Deadline Notifications'));

    const toast = el('div', 'lms-toast', '');
    toast.hidden = true;
    const btn = el('button', 'lms-btn lms-btn--primary', t('saveBtn'));
    btn.type = 'submit';
    form.append(fName, fEmail, fPhone, fLang, notifLabel, btn, toast);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const phone = phoneIn.value.replace(/\D/g, '');
      if (phone && !/^[6-9]\d{9}$/.test(phone)) {
        toast.className = 'lms-toast lms-toast--err';
        toast.textContent = 'Please enter a valid 10-digit Indian mobile number.';
        toast.hidden = false;
        return;
      }
      const payload = {
        fullName: nameIn.value.trim(),
        email: emailIn.value.trim(),
        phone,
        lang: langSel.value,
        examAlerts: notifChk.checked
      };
      safeSetJson(STORAGE_ACCOUNT, payload);
      if (payload.lang !== state.lang) {
        state.lang = payload.lang === 'or' ? 'or' : 'en';
        syncLangUI();
      }
      if (state.user) {
        if (payload.fullName) state.user.name = payload.fullName;
        try {
          await fetch('/api/candidate/account', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        } catch {}
      }
      toast.className = 'lms-toast';
      toast.textContent = t('savedMsg');
      toast.hidden = false;
      renderAccountPopover();
    });

    card.appendChild(form);
    frag.appendChild(card);
  }

  function renderSettings(frag) {
    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navSettings')));
    const list = el('div', 'lms-list');

    const r1 = el('div', 'lms-row');
    r1.appendChild(el('div', 'lms-row__title', 'Language (English / ଓଡ଼ିଆ)'));
    const lBtn = el('button', 'lms-btn lms-btn--sm', state.lang === 'or' ? 'ଓଡ଼ିଆ' : 'English');
    lBtn.type = 'button';
    lBtn.addEventListener('click', toggleLang);
    r1.appendChild(lBtn);
    list.appendChild(r1);

    const r2 = el('div', 'lms-row');
    r2.appendChild(el('div', 'lms-row__title', 'Theme (Light / Dark)'));
    const tBtn = el('button', 'lms-btn lms-btn--sm', 'Toggle Theme');
    tBtn.type = 'button';
    tBtn.addEventListener('click', toggleTheme);
    r2.appendChild(tBtn);
    list.appendChild(r2);

    card.appendChild(list);
    frag.appendChild(card);
  }

  function renderCenter() {
    const center = document.getElementById('lms-center');
    if (!center) return;
    const frag = document.createDocumentFragment();
    if (state.view === 'overview') renderOverview(frag);
    else if (state.view === 'courses') renderCourses(frag);
    else if (state.view === 'report') renderReport(frag);
    else if (state.view === 'notices') renderNotices(frag);
    else if (state.view === 'materials') renderMaterials(frag);
    else if (state.view === 'utilities') renderUtilities(frag);
    else if (state.view === 'community') renderCommunity(frag);
    else if (state.view === 'tests') renderTests(frag);
    else if (state.view === 'profile') renderProfile(frag);
    else if (state.view === 'account-settings') renderAccountSettings(frag);
    else if (state.view === 'settings') renderSettings(frag);
    center.replaceChildren(frag);
  }

  function setView(viewName) {
    state.view = viewName;
    document.querySelectorAll('[data-lms-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-lms-view') === viewName);
    });
    closeDrawer();
    renderCenter();
  }

  function openDrawer() {
    const sb = document.getElementById('lms-sidebar');
    const bd = document.getElementById('lms-drawer-backdrop');
    const btn = document.getElementById('lms-drawer-open');
    if (sb) sb.classList.add('is-open');
    if (bd) bd.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    const sb = document.getElementById('lms-sidebar');
    const bd = document.getElementById('lms-drawer-backdrop');
    const btn = document.getElementById('lms-drawer-open');
    if (sb) sb.classList.remove('is-open');
    if (bd) bd.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function toggleLang() {
    state.lang = state.lang === 'or' ? 'en' : 'or';
    syncLangUI();
    renderAccountPopover();
    renderCalendar();
    renderAssignments();
    renderCenter();
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-cso-resolved-mode');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  async function hydrateLiveD1() {
    try {
      const meRes = await fetch('/api/auth/me', { credentials: 'include' });
      if (meRes.ok) {
        const me = await meRes.json();
        if (me && me.authenticated && me.user) {
          state.user = me.user;
          renderAccountPopover();
          renderCenter();
        }
      }
    } catch {}

    // Hydrate from Admin-published D1 LMS Live Feed (/api/public/lms-live) with graceful fallback
    try {
      const wantDraft = new URLSearchParams(window.location.search).get('preview') === 'draft';
      const lmsUrl = '/api/public/lms-live' + (wantDraft ? '?preview=draft' : '');
      const lmsRes = await fetch(lmsUrl, wantDraft ? { credentials: 'include' } : undefined);
      if (lmsRes.ok) {
        const feed = await lmsRes.json();
        if (feed && feed.ok) {
          if (feed.previewMode === 'draft') {
            const center = document.getElementById('lms-center');
            if (center && !document.getElementById('lms-draft-preview-banner')) {
              const bn = el('div', 'lms-card', 'Admin Draft Preview Mode — Viewing live + draft courses, notices, assignments & tests from Student LMS Studio.');
              bn.id = 'lms-draft-preview-banner';
              center.insertBefore(bn, center.firstChild);
            }
          }
          if (Array.isArray(feed.courses) && feed.courses.length) {
            const pctSteps = [68, 82, 40, 90, 50, 60];
            state.courses = feed.courses.map((c, idx) => {
              const pct = pctSteps[idx % pctSteps.length];
              return {
                id: c.id,
                title: (state.lang === 'or' && c.title_or) ? c.title_or : c.title,
                track: c.exam_track || 'OPSC · OSSC · OSSSC',
                pct,
                cls: `lms-w-${pct}`,
                nextLesson: c.module_label || 'Continue module',
                href: c.url || '/study-library/'
              };
            });
          }
          if (Array.isArray(feed.notices) && feed.notices.length) {
            state.notices = sanitizeNotices(feed.notices.map((n) => ({
              id: n.id,
              title: String(n.title || '').trim(),
              title_or: String(n.title_or || '').trim(),
              date: (n.publish_date || addDaysIso(1)).slice(0, 10),
              tag: n.category || 'Exam',
              href: n.link_url || '/exam-updates/'
            })));
          }
          if (Array.isArray(feed.assignments) && feed.assignments.length) {
            const savedDone = new Set(sanitizeAssignments(state.assignments).filter((a) => a.done).map((a) => a.title.toLowerCase()));
            const savedIds = new Set(sanitizeAssignments(state.assignments).filter((a) => a.done).map((a) => a.id));
            state.assignments = sanitizeAssignments(feed.assignments.map((a) => ({
              id: a.id,
              title: String(a.title || '').trim(),
              title_or: String(a.title_or || '').trim(),
              due: (a.due_date || addDaysIso(2)).slice(0, 10),
              dotType: a.calendar_dot_type || a.event_type || 'assignment',
              done: savedIds.has(a.id) || savedDone.has(String(a.title || '').trim().toLowerCase())
            })));
            safeSetJson(STORAGE_ASSIGN, state.assignments);
          }
          if (Array.isArray(feed.resources) && feed.resources.length) {
            const mats = feed.resources.filter((r) => r.resource_type !== 'test');
            const tsts = feed.resources.filter((r) => r.resource_type === 'test');
            if (mats.length) {
              state.materials = mats.map((m) => ({
                title: (state.lang === 'or' && m.title_or) ? m.title_or : m.title,
                category: m.subject || m.resource_type || 'Material',
                href: m.pdf_url || m.url || '/study-library/'
              }));
            }
            if (tsts.length) {
              state.tests = tsts.map((x) => ({
                id: x.id,
                title: (state.lang === 'or' && x.title_or) ? x.title_or : x.title,
                date: addDaysIso(3),
                duration: x.duration_marks || `${x.duration_minutes || 60} min`,
                status: 'Upcoming',
                href: x.url || '/study-library/'
              }));
            }
          }
          updateBadges();
          renderCalendar();
          renderAssignments();
          renderCenter();
        }
      }
    } catch {}
  }

  function bindEvents() {
    document.querySelectorAll('[data-lms-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.getAttribute('data-lms-view')));
    });

    document.querySelectorAll('[data-lms-scroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.getAttribute('data-lms-scroll'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const dOpen = document.getElementById('lms-drawer-open');
    const dClose = document.getElementById('lms-drawer-close');
    const dBd = document.getElementById('lms-drawer-backdrop');
    if (dOpen) dOpen.addEventListener('click', openDrawer);
    if (dClose) dClose.addEventListener('click', closeDrawer);
    if (dBd) dBd.addEventListener('click', closeDrawer);

    const langBtn = document.getElementById('lms-lang-toggle');
    if (langBtn) langBtn.addEventListener('click', toggleLang);

    document.querySelectorAll('.cso-footer-lang-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const code = pill.getAttribute('data-cso-lang');
        state.lang = code === 'or' ? 'or' : 'en';
        syncLangUI();
        renderAccountPopover();
        renderCalendar();
        renderAssignments();
        renderCenter();
      });
    });

    const themeBtn = document.getElementById('lms-theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    const acctBtn = document.getElementById('lms-account-toggle');
    const acctPop = document.getElementById('lms-account-popover');
    if (acctBtn && acctPop) {
      acctBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextHidden = !acctPop.hidden;
        acctPop.hidden = nextHidden;
        acctBtn.setAttribute('aria-expanded', String(!nextHidden));
      });
      document.addEventListener('click', (e) => {
        if (!acctPop.hidden && !acctPop.contains(e.target) && e.target !== acctBtn) {
          acctPop.hidden = true;
          acctBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const logoutBtn = document.getElementById('lms-sidebar-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', doLogout);

    const searchInput = document.getElementById('lms-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.search = searchInput.value.trim().toLowerCase();
        renderCenter();
      });
    }

    // Collapsible Left Sidebar & Right Rail (v504)
    const shell = document.getElementById('lms-shell');
    const leftBtn = document.getElementById('lms-left-toggle');
    const rightBtn = document.getElementById('lms-right-toggle');
    const layout = safeGetJson(STORAGE_LAYOUT, { leftHidden: false, rightHidden: false });
    function applyLayout() {
      if (!shell) return;
      shell.classList.toggle('c503-shell--left-hidden', Boolean(layout.leftHidden));
      shell.classList.toggle('c503-shell--right-hidden', Boolean(layout.rightHidden));
      if (leftBtn) leftBtn.setAttribute('aria-expanded', String(!layout.leftHidden));
      if (rightBtn) rightBtn.setAttribute('aria-expanded', String(!layout.rightHidden));
      safeSetJson(STORAGE_LAYOUT, layout);
    }
    if (leftBtn) leftBtn.addEventListener('click', () => { layout.leftHidden = !layout.leftHidden; applyLayout(); });
    if (rightBtn) rightBtn.addEventListener('click', () => { layout.rightHidden = !layout.rightHidden; applyLayout(); });
    applyLayout();

    if (window.location.hash === '#account-settings') {
      state.view = 'account-settings';
    }
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#account-settings') setView('account-settings');
    });
  }

  function init() {
    initTheme();
    syncLangUI();
    bindEvents();
    updateBadges();
    renderAccountPopover();
    renderCalendar();
    renderAssignments();
    renderCenter();
    hydrateLiveD1();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

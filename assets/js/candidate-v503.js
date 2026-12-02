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
  const STORAGE_LAYOUT = 'cso_lms_layout_v568';
  const STORAGE_ACCOUNT = 'cso_lms_account_v504';
  const STORAGE_COURSE_PROGRESS = 'cso_lms_v553_course_progress';
  const STORAGE_TEST_ATTEMPTS = 'cso_lms_v553_attempts';
  const STORAGE_POCKET = 'cso_pocket_dashboard_v568';
  const STORAGE_POCKET_LEGACY = 'cso_pocket_dashboard_v567';
  const STORAGE_CUSTOM_REFS = 'cso_custom_references_v576';
  const STORAGE_CUSTOM_DRIVES = 'cso_custom_drives_v577';
  const STORAGE_DV_CHECKS = 'cso_dv_checks_v578';
  const STORAGE_DV_CERT_CALC = 'cso_dv_cert_calc_v578';
  const SGI_BADGE_TEXT = 'AI-Assisted Study Guidance · Verify with Official .gov.in Notice';
  const BASE_DOC_TITLE = 'Student Dashboard | Common Sense Odisha';

  // v568: Uniform 1.5px Monochrome SVG Icon System (strict CSP: createElementNS only, zero inline styles)
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SVG_ICON_SHAPES = {
    home: [['path', { d: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z' }]],
    compass: [['circle', { cx: '12', cy: '12', r: '9' }], ['polygon', { points: '16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8' }]],
    book: [['path', { d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20' }], ['path', { d: 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z' }]],
    syllabus: [['path', { d: 'M4 6h16M4 12h16M4 18h10' }], ['circle', { cx: '18', cy: '18', r: '2' }]],
    zap: [['polygon', { points: '13 2 3 14 12 14 11 22 21 10 12 10 13 2' }]],
    target: [['circle', { cx: '12', cy: '12', r: '9' }], ['circle', { cx: '12', cy: '12', r: '5' }], ['circle', { cx: '12', cy: '12', r: '1.5' }]],
    shield: [['path', { d: 'M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z' }], ['path', { d: 'M9 12l2 2 4-4' }]],
    mail: [['rect', { x: '3', y: '5', width: '18', height: '14', rx: '2' }], ['path', { d: 'M3 7l9 6 9-6' }]],
    wrench: [['path', { d: 'M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a2 2 0 1 0 2.8 2.8l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.8-2.8 2.2-2.2z' }]],
    search: [['circle', { cx: '11', cy: '11', r: '7' }], ['path', { d: 'M20 20l-3.5-3.5' }]],
    refresh: [['path', { d: 'M21 12a9 9 0 1 1-2.64-6.36L21 8' }], ['path', { d: 'M21 3v5h-5' }]],
    edit: [['path', { d: 'M12 20h9' }], ['path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z' }]],
    copy: [['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2' }], ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]],
    chevronDown: [['path', { d: 'M6 9l6 6 6-6' }]],
    clock: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 7v5l3 2' }]],
    flame: [['path', { d: 'M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-3-2-5.5-2-8.5' }], ['path', { d: 'M12 18a2 2 0 0 1-2-2c0-1.2 1-2.2 2-3.5 1 1.3 2 2.3 2 3.5a2 2 0 0 1-2 2z' }]],
    check: [['path', { d: 'M20 6L9 17l-5-5' }]],
    checkCircle: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M9 12l2 2 4-4' }]],
    play: [['polygon', { points: '6 4 20 12 6 20 6 4' }]],
    pause: [['rect', { x: '6', y: '4', width: '4', height: '16', rx: '1' }], ['rect', { x: '14', y: '4', width: '4', height: '16', rx: '1' }]],
    skipForward: [['polygon', { points: '5 4 15 12 5 20 5 4' }], ['path', { d: 'M19 5v14' }]],
    sparkles: [['path', { d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z' }]],
    pin: [['path', { d: 'M12 17v5' }], ['path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1V3H8v2a1 1 0 0 1 1 1z' }]],
    calendar: [['rect', { x: '3', y: '5', width: '18', height: '16', rx: '2' }], ['path', { d: 'M16 3v4M8 3v4M3 10h18' }]],
    mapPin: [['path', { d: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z' }], ['circle', { cx: '12', cy: '10', r: '2.5' }]],
    creditCard: [['rect', { x: '2', y: '5', width: '20', height: '14', rx: '2' }], ['path', { d: 'M2 10h20' }]],
    coffee: [['path', { d: 'M17 8h1a4 4 0 1 1 0 8h-1' }], ['path', { d: 'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z' }], ['path', { d: 'M6 2v3M10 2v3M14 2v3' }]],
    volumeOn: [['polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }], ['path', { d: 'M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14' }]],
    volumeOff: [['polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }], ['path', { d: 'M22 9l-6 6M16 9l6 6' }]],
    clipboard: [['rect', { x: '5', y: '4', width: '14', height: '17', rx: '2' }], ['path', { d: 'M9 2h6v4H9z' }]],
    building: [['path', { d: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4' }]],
    layers: [['polygon', { points: '12 2 2 7 12 12 22 7 12 2' }], ['path', { d: 'M2 17l10 5 10-5M2 12l10 5 10-5' }]],
    sliders: [['path', { d: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4' }]],
    x: [['path', { d: 'M18 6L6 18M6 6l12 12' }]],
    plus: [['path', { d: 'M12 5v14M5 12h14' }]],
    external: [['path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3' }]],
    globe: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' }]],
    sun: [['circle', { cx: '12', cy: '12', r: '4' }], ['path', { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41' }]],
    trash: [['path', { d: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6' }]],
    barChart: [['path', { d: 'M18 20V10M12 20V4M6 20v-6' }]],
    upload: [['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }], ['polyline', { points: '17 8 12 3 7 8' }], ['line', { x1: '12', y1: '3', x2: '12', y2: '15' }]],
    maximize: [['path', { d: 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3' }]],
    fileText: [['path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }], ['polyline', { points: '14 2 14 8 20 8' }], ['line', { x1: '16', y1: '13', x2: '8', y2: '13' }], ['line', { x1: '16', y1: '17', x2: '8', y2: '17' }]],
    alertTriangle: [['path', { d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }], ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }], ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }]],
    printer: [['polyline', { points: '6 9 6 2 18 2 18 9' }], ['path', { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }], ['rect', { x: '6', y: '14', width: '12', height: '8' }]],
    lock: [['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2' }], ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }]],
    messageSquare: [['path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }]],
    image: [['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2' }], ['circle', { cx: '8.5', cy: '8.5', r: '1.5' }], ['polyline', { points: '21 15 16 10 5 21' }]],
    user: [['circle', { cx: '12', cy: '8', r: '4' }], ['path', { d: 'M4 20c0-4 3.6-6 8-6s8 2 8 6' }]]
  };

  function svgIcon(name, extraCls) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', extraCls ? `lms-svg-ico ${extraCls}` : 'lms-svg-ico');
    const shapes = SVG_ICON_SHAPES[name] || SVG_ICON_SHAPES.target;
    shapes.forEach(([tag, attrs]) => {
      const node = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
      svg.appendChild(node);
    });
    return svg;
  }

  function icoLabel(iconName, text, iconCls) {
    const wrap = el('span', 'lms-inline-ico-lbl');
    wrap.appendChild(svgIcon(iconName, iconCls));
    wrap.appendChild(document.createTextNode(String(text || '')));
    return wrap;
  }

  function setBtnIcoText(btn, iconName, text, iconCls) {
    btn.replaceChildren(svgIcon(iconName, iconCls), document.createTextNode(' ' + String(text || '')));
    return btn;
  }

  const FALLBACK_CBT_QUESTIONS = [
    { q_en: 'Which river is known as the longest river flowing through Odisha?', q_or: 'ଓଡ଼ିଶା ଦେଇ ପ୍ରବାହିତ ହେଉଥିବା ଦୀର୍ଘତମ ନଦୀ କିଏ?', opts: ['Mahanadi', 'Brahmani', 'Baitarani', 'Subarnarekha'], ans: 0, exp: 'Mahanadi flows ~494 km through Odisha and feeds Hirakud Dam.' },
    { q_en: 'How many Community Development (CD) Blocks are there in Odisha?', q_or: 'ଓଡ଼ିଶାରେ ମୋଟ କେତୋଟି CD ବ୍ଲକ୍ ରହିଛି?', opts: ['284', '300', '314', '326'], ans: 2, exp: 'Odisha has 30 districts, 58 sub-divisions, and 314 CD blocks.' },
    { q_en: 'Identify the correct Sandhi of "ବିଦ୍ୟା + ଆଳୟ":', q_or: '"ବିଦ୍ୟା + ଆଳୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ?', opts: ['ବିଦ୍ୟାଳୟ', 'ବିଦ୍ୟଳୟ', 'ବିଦ୍ୟାଆଳୟ', 'ବିଦ୍ୟୟ'], ans: 0, exp: 'ଆ + ଆ = ଆ (ସ୍ୱର ସନ୍ଧି) -> ବିଦ୍ୟାଳୟ।' },
    { q_en: 'If a train covers 180 km in 3 hours, what is its speed in m/s?', q_or: 'ଏକ ଟ୍ରେନ୍ ୩ ଘଣ୍ଟାରେ ୧୮୦ କିମି ଗଲେ ଏହାର ବେଗ m/s ରେ କେତେ?', opts: ['15 m/s', '16.67 m/s', '18 m/s', '20 m/s'], ans: 1, exp: '60 km/h × (5/18) = 16.67 m/s.' },
    { q_en: 'Utkal Divas (Odisha Foundation Day) is celebrated every year on:', q_or: 'ଉତ୍କଳ ଦିବସ ପ୍ରତିବର୍ଷ କେଉଁ ତାରିଖରେ ପାଳନ ହୁଏ?', opts: ['15 August', '26 January', '1 April', '2 October'], ans: 2, exp: 'Odisha was formed as a separate province on 1 April 1936.' }
  ];

  function pctToClass(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct || 0) / 5) * 5));
    return `lms-w-${clamped}`;
  }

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

  const CATEGORIES = ['UR', 'SEBC', 'OBC', 'SC', 'ST', 'EWS', 'Women', 'PwBD'];
  const EXAM_TRACKS = ['Odisha LTR Teacher', 'OTET / OSSTET / OAVS', 'OSSC CGLRE', 'OPSC OAS / OCS', 'OSSSC RI / ARI / AMIN', 'CTET / KVS / NVS', 'SSB Odisha Lecturer / UGC NET', 'SSC CGL / RRB NTPC', 'OSSC / OSSSC', 'College / Scholarship'];
  const QUALIFICATIONS = ['10th / Matric', '+2 / Intermediate', 'Graduate', 'Post-Graduate', 'B.Ed / Technical'];

  const I18N = {
    en: {
      sidebarTitle: 'GUIDANCE HUB',
      clusterCore: 'Core Prep',
      clusterApps: 'Applications',
      clusterTools: 'Support & Tools',
      navOverview: 'Overview & Brief',
      navDossier: 'Track Dossier',
      navSyllabus: 'Syllabus',
      navPyqs: 'PYQs & Drills',
      navReferences: 'Reference Point',
      navDvShield: 'DV Shield & Vault',
      navDrives: 'Drives & Tracker',
      navRequests: 'Messages & Requests',
      navDashboard: 'Overview & Brief',
      navCourses: 'My Selected Tracks',
      navReport: 'Progress & Readiness',
      navNotices: 'Drives & Notices',
      navMaterials: 'Reference Point',
      navUtilities: 'Prep Utilities',
      navCommunity: 'Community',
      navTests: 'PYQs & Drills',
      navProfile: 'Profile',
      navSettings: 'Settings',
      navLogout: 'Logout',
      searchPlaceholder: 'Search tracks, PYQs, drives...',
      welcome: 'Welcome back',
      guestName: 'Aspirant',
      welcomeSub: 'Your independent Odisha & National exam guidance, syllabus tracker, DV shield & curated references in one calm workspace.',
      kpiCourses: 'Selected Tracks',
      kpiScore: 'Readiness Score',
      kpiAssign: 'Daily Focus Milestones',
      resumeTitle: 'Continue Syllabus Unit',
      resumeBtn: 'Resume Focus',
      noticesTitle: 'Matched Drives & Deadlines',
      viewAll: 'View All',
      calTitle: 'Smart Exam Calendar',
      assignTitle: 'Daily Focus Milestones',
      clearFilter: 'Show All',
      legendAssign: 'Milestone',
      legendTest: 'Exam',
      legendDeadline: 'Deadline',
      markRead: 'Mark Read',
      markUnread: 'Unread',
      openLink: 'Open',
      noResults: 'No matching items found.',
      loginBtn: 'Sign In',
      signupBtn: 'Sign Up',
      adminBtn: 'Admin Studio',
      dashBtn: 'Guidance Hub',
      accountSettingsBtn: 'Account Settings',
      saveBtn: 'Save Changes',
      savedMsg: 'Saved successfully.'
    },
    or: {
      sidebarTitle: 'ମାର୍ଗଦର୍ଶନ କେନ୍ଦ୍ର',
      clusterCore: 'ମୂଳ ପ୍ରସ୍ତୁତି',
      clusterApps: 'ଆବେଦନ ଓ ଡକ୍ୟୁମେଣ୍ଟ୍',
      clusterTools: 'ସହାୟତା ଓ ଉପକରଣ',
      navOverview: 'ସାରାଂଶ ଓ ବିବରଣୀ',
      navDossier: 'ଟ୍ରାକ୍ ଡୋସିଅର୍',
      navSyllabus: 'ସିଲାବସ୍',
      navPyqs: 'PYQ ଓ ଡ୍ରିଲ୍',
      navReferences: 'ରେଫରେନ୍ସ ପଏଣ୍ଟ',
      navDvShield: 'DV ସିଲ୍ଡ ଓ ଭଲ୍ଟ',
      navDrives: 'ନିଯୁକ୍ତି ଓ ଟ୍ରାକର୍',
      navRequests: 'ବାର୍ତ୍ତା ଓ ଅନୁରୋଧ',
      navDashboard: 'ସାରାଂଶ ଓ ବିବରଣୀ',
      navCourses: 'ମୋ ନିର୍ବାଚିତ ଟ୍ରାକ୍',
      navReport: 'ପ୍ରଗତି ଓ ପ୍ରସ୍ତୁତି',
      navNotices: 'ନିଯୁକ୍ତି ଓ ସୂଚନା',
      navMaterials: 'ରେଫରେନ୍ସ ପଏଣ୍ଟ',
      navUtilities: 'ପ୍ରସ୍ତୁତି ଉପକରଣ',
      navCommunity: 'ସମୁଦାୟ',
      navTests: 'PYQ ଓ ଡ୍ରିଲ୍',
      navProfile: 'ପ୍ରୋଫାଇଲ୍',
      navSettings: 'ସେଟିଂସ୍',
      navLogout: 'ଲଗଆଉଟ୍',
      searchPlaceholder: 'ଟ୍ରାକ୍, PYQ, ନିଯୁକ୍ତି ଖୋଜନ୍ତୁ...',
      welcome: 'ସ୍ୱାଗତମ୍',
      guestName: 'ଆଶାୟୀ',
      welcomeSub: 'ଓଡ଼ିଶା ଓ ଜାତୀୟ ପରୀକ୍ଷା ମାର୍ଗଦର୍ଶନ, ସିଲାବସ୍ ଟ୍ରାକର୍, DV ସୁରକ୍ଷା ଏବଂ ପ୍ରାମାଣିକ ରେଫରେନ୍ସ ଗୋଟିଏ ସ୍ଥାନରେ।',
      kpiCourses: 'ନିର୍ବାଚିତ ଟ୍ରାକ୍',
      kpiScore: 'ପ୍ରସ୍ତୁତି ସ୍କୋର',
      kpiAssign: 'ଦୈନିକ ଲକ୍ଷ୍ୟ',
      resumeTitle: 'ଯେଉଁଠାରୁ ଛାଡ଼ିଥିଲେ ସେଠାରୁ ଆରମ୍ଭ କରନ୍ତୁ',
      resumeBtn: 'ଜାରି ରଖନ୍ତୁ',
      noticesTitle: 'ଉପଯୁକ୍ତ ନିଯୁକ୍ତି ଓ ସମୟସୀମା',
      viewAll: 'ସବୁ ଦେଖନ୍ତୁ',
      calTitle: 'ସ୍ମାର୍ଟ ପରୀକ୍ଷା କ୍ୟାଲେଣ୍ଡର',
      assignTitle: 'ଦୈନିକ ଫୋକସ୍ ଲକ୍ଷ୍ୟ',
      clearFilter: 'ସବୁ ଦେଖାନ୍ତୁ',
      legendAssign: 'ଲକ୍ଷ୍ୟ',
      legendTest: 'ପରୀକ୍ଷା',
      legendDeadline: 'ଶେଷ ତାରିଖ',
      markRead: 'ପଢ଼ା ହେଲା',
      markUnread: 'ଅପଠିତ',
      openLink: 'ଖୋଲନ୍ତୁ',
      noResults: 'କୌଣସି ଫଳାଫଳ ମିଳିଲା ନାହିଁ।',
      loginBtn: 'ଲଗଇନ୍',
      signupBtn: 'ସାଇନ୍ ଅପ୍',
      adminBtn: 'ଆଡମିନ୍ ଷ୍ଟୁଡିଓ',
      dashBtn: 'ମାର୍ଗଦର୍ଶନ କେନ୍ଦ୍ର',
      accountSettingsBtn: 'ଆକାଉଣ୍ଟ ସେଟିଂସ୍',
      saveBtn: 'ସଂରକ୍ଷଣ କରନ୍ତୁ',
      savedMsg: 'ସଫଳତାର ସହ ସଂରକ୍ଷିତ ହେଲା।'
    },
    hi: {
      sidebarTitle: 'मार्गदर्शन केंद्र',
      clusterCore: 'मुख्य तैयारी',
      clusterApps: 'आवेदन व दस्तावेज़',
      clusterTools: 'सहायता व उपकरण',
      navOverview: 'सारांश व ब्रीफ',
      navDossier: 'ट्रैक डोज़ियर',
      navSyllabus: 'सिलेबस',
      navPyqs: 'PYQ व ड्रिल',
      navReferences: 'रेफरेंस पॉइंट',
      navDvShield: 'DV शील्ड व वॉल्ट',
      navDrives: 'भर्तियाँ व ट्रैकर',
      navRequests: 'संदेश व अनुरोध',
      navDashboard: 'सारांश व ब्रीफ',
      navCourses: 'चयनित ट्रैक',
      navReport: 'प्रगति व तैयारी',
      navNotices: 'भर्तियाँ व सूचनाएँ',
      navMaterials: 'रेफरेंस पॉइंट',
      navUtilities: 'तैयारी उपकरण',
      navCommunity: 'समुदाय',
      navTests: 'PYQ व ड्रिल',
      navProfile: 'प्रोफ़ाइल',
      navSettings: 'सेटिंग्स',
      navLogout: 'लॉगआउट',
      searchPlaceholder: 'ट्रैक, PYQ, भर्तियाँ खोजें...',
      welcome: 'स्वागत है',
      guestName: 'अभ्यर्थी',
      welcomeSub: 'ओडिशा व राष्ट्रीय परीक्षा मार्गदर्शन, सिलेबस ट्रैकर, DV शील्ड व प्रमाणित रेफरेंस एक ही स्थान पर।',
      kpiCourses: 'चयनित ट्रैक',
      kpiScore: 'तैयारी स्कोर',
      kpiAssign: 'दैनिक लक्ष्य',
      resumeTitle: 'जहाँ छोड़ा था वहाँ से जारी रखें',
      resumeBtn: 'जारी रखें',
      noticesTitle: 'उपयुक्त भर्तियाँ व अंतिम तिथियाँ',
      viewAll: 'सभी देखें',
      calTitle: 'स्मार्ट परीक्षा कैलेंडर',
      assignTitle: 'दैनिक फोकस लक्ष्य',
      clearFilter: 'सभी दिखाएँ',
      legendAssign: 'लक्ष्य',
      legendTest: 'परीक्षा',
      legendDeadline: 'अंतिम तिथि',
      markRead: 'पढ़ा हुआ',
      markUnread: 'अपठित',
      openLink: 'खोलें',
      noResults: 'कोई मिलान नहीं मिला।',
      loginBtn: 'लॉगिन',
      signupBtn: 'साइन अप',
      adminBtn: 'एडमिन स्टूडियो',
      dashBtn: 'मार्गदर्शन केंद्र',
      accountSettingsBtn: 'खाता सेटिंग्स',
      saveBtn: 'बदलाव सहेजें',
      savedMsg: 'सफलतापूर्वक सहेजा गया।'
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

  function getTodayIstIso() {
    return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  }

  function daysUntilIst(dateStr, todayIso) {
    const iso = String(dateStr || '').trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const base = todayIso || state.todayIst || getTodayIstIso();
    const t1 = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
    const t0 = Date.UTC(Number(base.slice(0, 4)), Number(base.slice(5, 7)) - 1, Number(base.slice(8, 10)));
    if (Number.isNaN(t1) || Number.isNaN(t0)) return null;
    return Math.round((t1 - t0) / 86400000);
  }

  function relativeDeadlineBadge(dateStr) {
    const d = daysUntilIst(dateStr);
    if (d === null) return null;
    if (d < 0) return { text: 'Closed', tone: 'muted' };
    if (d === 0) return { text: 'Closes Today', tone: 'warn' };
    if (d === 1) return { text: 'Closes Tomorrow', tone: 'warn' };
    if (d <= 3) return { text: `Closes in ${d} days`, tone: 'warn' };
    return { text: `Closes in ${d} days`, tone: 'info' };
  }

  function extractVerifiedGovDomain(urlStr) {
    const s = String(urlStr || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s.startsWith('http') ? s : `https://${s}`);
      const host = String(u.hostname || '').replace(/^www\./i, '').toLowerCase();
      if (/\.(gov\.in|nic\.in|ac\.in|edu\.in|org\.in)$/.test(host)) return host;
    } catch {}
    return '';
  }

  function titleCaseWord(raw) {
    const s = String(raw || '').trim();
    return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '';
  }

  function dedupeTrackLabel(input) {
    const items = Array.isArray(input) ? input : [input];
    const segs = [];
    items.forEach((it) => {
      String(it || '').split(/\s*[·|]\s*/).forEach((seg) => {
        const c = seg.trim();
        if (c) segs.push(c);
      });
    });
    const seen = new Set();
    const out = [];
    segs.forEach((seg) => {
      seg.split(/\s*\/\s*/).forEach((p) => {
        const c = p.trim();
        const k = c.toLowerCase().replace(/[^a-z0-9]+/g, '');
        if (!k || seen.has(k)) return;
        seen.add(k);
        out.push(c);
      });
    });
    return out.slice(0, 4).join(' / ');
  }

  function cleanDisplayBlueprintText(raw, activeMatchedCount) {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s.replace(/Level:\s*([a-z]+)/g, (_, w) => `Level: ${titleCaseWord(w)}`);
    s = s.replace(/\((morning|afternoon|night)\)/gi, (_, w) => `(${titleCaseWord(w)})`);
    s = s.replace(/Age:\s*(\d+)\s*yrs\s*\(([^()]+?)\s*\(([^()]+?)\)\)/gi, 'Age: $1 yrs · $2 ($3)');
    s = s.replace(/\(\s*\(/g, '(').replace(/\)\s*\)/g, ')');
    // v568: Remove repeated "SEBC relaxation active" phrase and normalize copy
    s = s.replace(/Odisha State SEBC relaxation active;\s*/gi, '');
    s = s.replace(/(\+\d+\s*yrs)\s+relaxation active/gi, '$1 age relaxation');
    s = s.replace(/SEBC\s+relaxation\s+active\.?\s*/gi, '');
    const dashParts = s.split(' — ');
    if (dashParts.length === 2 && /Command Workspace|ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ/.test(dashParts[0])) {
      const suffix = dashParts[0].includes('Command Workspace') ? 'Command Workspace' : 'ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ';
      const prefixRaw = dashParts[0].replace(/\s*(Command Workspace|ପ୍ରସ୍ତୁତି ଡ୍ୟାସବୋର୍ଡ)\s*$/, '').trim();
      const deduped = dedupeTrackLabel(prefixRaw);
      if (deduped) s = `${deduped} ${suffix} — ${dashParts[1]}`;
    }
    s = s.replace(/\(([^()]*[·/][^()]*)\)/g, (m, inner) => {
      if (/\d+\s*min/i.test(inner) || /relaxation/i.test(inner)) return m;
      const d = dedupeTrackLabel(inner);
      return d ? `(${d})` : m;
    });
    if (typeof activeMatchedCount === 'number' && Number.isFinite(activeMatchedCount) && activeMatchedCount >= 0) {
      const dw = activeMatchedCount === 1 ? 'drive' : 'drives';
      if (/\d+\s+active\s+(openings\s+matched|matched\s+drives?)\.?/i.test(s)) {
        s = s.replace(/\d+\s+active\s+(openings\s+matched|matched\s+drives?)\.?/gi, `${activeMatchedCount} active matched ${dw}.`);
      }
    } else {
      s = s.replace(/\b1\s+active\s+matched\s+drives\b/gi, '1 active matched drive');
    }
    if (state.languageMode === 'en') {
      s = s.replace(/\bBilingual\s+/gi, 'Daily ');
    } else if (state.languageMode === 'hi') {
      s = s.replace(/\bRead Bilingual Current Affairs\b/i, 'Read Hindi Current Affairs');
    } else if (state.languageMode === 'or') {
      s = s.replace(/\bRead Bilingual Current Affairs\b/i, 'Read Odia Current Affairs');
    }
    return s.replace(/\s{2,}/g, ' ').trim();
  }

  function isDriveActiveToday(j) {
    if (!j) return false;
    if (j.isClosed) return false;
    const d = daysUntilIst(j.last_date);
    return d === null || d >= 0;
  }

  function isTeachingTrackActive() {
    const prefs = state.studentPreferences || {};
    const exams = safeJsonArray(prefs.target_exams_json, []);
    const hay = [
      state.syllabusCustomExam || '',
      (state.aiSyllabus && state.aiSyllabus.exam_name) || '',
      prefs.exact_track || '',
      prefs.exam_track || '',
      (state.trackDossier && state.trackDossier.course_name) || '',
      ...exams
    ].join(' ').toLowerCase();
    return /ltr|high school|oavs|otet|osstet|ctet|kvs|nvs|teach|pedagog|itep|b\.?ed|tgt|pgt|faculty|lecturer|school\s*edu/.test(hay);
  }

  function isTeachingFacultyDrive(j) {
    if (!j) return false;
    const hay = [
      j.title_en || '',
      j.title_or || '',
      j.title || '',
      j.organisation || '',
      j.organisation_en || '',
      j.category || '',
      j.department || '',
      j.summary_en || '',
      Array.isArray(j.whyMatched) ? j.whyMatched.join(' ') : ''
    ].join(' ').toLowerCase();
    return /teach|faculty|itep|jnv|navodaya|pm\s*shri|kvs|nvs|oavs|otet|osstet|ltr|tgt|pgt|prt|b\.?ed|lecturer|professor|shailabala|mmu|bhawanipatna|scert|osepa|guest\s*faculty|school|college|university|academic|education/.test(hay);
  }

  function getActiveMatchedJobs() {
    const rawStrict = (Array.isArray(state.eligibleJobs) ? state.eligibleJobs : []).filter(isDriveActiveToday);
    const rawNear = (Array.isArray(state.nearMatchJobs) ? state.nearMatchJobs : []).filter(isDriveActiveToday);
    const customActive = (Array.isArray(state.customDrives) ? state.customDrives : []).filter(isDriveActiveToday);
    const teachingMode = isTeachingTrackActive();
    const tokens = getActiveTrackTokens();

    const strict = [];
    const near = [];
    const seen = new Set();
    const keyOf = (j) => String(j.id || j.slug || j.title_en || '').toLowerCase().trim();

    const pushStrict = (j, promotedNote) => {
      const k = keyOf(j);
      if (!k || seen.has(k)) return;
      seen.add(k);
      if (promotedNote) {
        const why = Array.isArray(j.whyMatched) ? j.whyMatched.slice() : [];
        if (!why.includes(promotedNote)) why.push(promotedNote);
        strict.push(Object.assign({}, j, { whyMatched: why }));
      } else {
        strict.push(j);
      }
    };

    customActive.forEach((j) => pushStrict(j, 'Personal Tracked Drive'));
    rawStrict.forEach((j) => pushStrict(j));

    rawNear.forEach((j) => {
      const k = keyOf(j);
      if (!k || seen.has(k)) return;
      if (teachingMode && isTeachingFacultyDrive(j)) {
        pushStrict(j, 'Teaching & Faculty Track Match');
        return;
      }
      const hay = `${j.title_en || ''} ${j.organisation || ''} ${j.category || ''}`.toLowerCase();
      if (tokens.length && tokens.some((tk) => tk.length >= 3 && hay.includes(tk))) {
        pushStrict(j, 'Exam Track Match');
        return;
      }
      seen.add(k);
      near.push(j);
    });

    return { strict, near };
  }

  function getNearestActiveDriveDeadline(strictList, nearList) {
    const pool = []
      .concat(Array.isArray(strictList) ? strictList : [])
      .concat(Array.isArray(nearList) ? nearList : []);
    let best = null;
    pool.forEach((j) => {
      if (!j || j.isClosed || !j.last_date) return;
      const d = daysUntilIst(j.last_date);
      if (d === null || d < 0) return;
      if (!best || d < best.days) {
        const org = String(j.organisation || j.organisation_en || '').trim();
        const title = String(j.title_en || j.title || 'Active Drive').trim();
        best = {
          days: d,
          lastDate: String(j.last_date).slice(0, 10),
          org,
          title,
          label: org ? `${org} · ${title.slice(0, 32)}` : title.slice(0, 42)
        };
      }
    });
    return best;
  }

  function buildDriveMetaElement(j) {
    const vDomain = (j && (j.verifiedDomain || extractVerifiedGovDomain(j.apply_url || ''))) || '';
    const cutoffInfo = (j && j.last_date) ? `Last Date: ${j.last_date}` : ((j && j.location_district) || 'Odisha');
    const orgTxt = (j && (j.organisation || j.organisation_en)) || 'Official Portal';
    const metaDiv = el('div', 'lms-row__meta lms-v571-drive-meta');
    metaDiv.appendChild(document.createTextNode(`${orgTxt} · ${cutoffInfo}`));
    if (vDomain) {
      metaDiv.appendChild(document.createTextNode(' · '));
      const rawUrl = String((j && j.apply_url) || '').trim();
      if (/^https?:\/\//i.test(rawUrl)) {
        const dLink = el('a', 'lms-v571-domain-link', vDomain);
        dLink.href = rawUrl;
        dLink.target = '_blank';
        dLink.rel = 'noopener noreferrer';
        dLink.title = `Open official portal ${vDomain}`;
        metaDiv.appendChild(dLink);
      } else {
        metaDiv.appendChild(el('span', 'lms-v571-domain-link', vDomain));
      }
    }
    return metaDiv;
  }

  function getRecentlyClosedJobsList() {
    const fromApi = Array.isArray(state.recentlyClosedJobs) ? state.recentlyClosedJobs : [];
    const expiredFromLegacy = []
      .concat(Array.isArray(state.eligibleJobs) ? state.eligibleJobs : [])
      .concat(Array.isArray(state.nearMatchJobs) ? state.nearMatchJobs : [])
      .filter((j) => j && !isDriveActiveToday(j));
    const seen = new Set();
    const out = [];
    fromApi.concat(expiredFromLegacy).forEach((j) => {
      const k = String(j.id || j.slug || j.title_en || '').toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      out.push(Object.assign({}, j, {
        isClosed: true,
        eligibility: { tag: 'Closed', tone: 'muted' }
      }));
    });
    return out;
  }

  function showUndoToast(message, undoFn) {
    const host = document.getElementById('lms-toast-host');
    if (!host) return;
    if (state.undoTimerId) {
      clearTimeout(state.undoTimerId);
      state.undoTimerId = null;
    }
    const bar = el('div', 'lms-v565-toast');
    bar.appendChild(el('span', 'lms-v565-toast__msg', message));
    if (typeof undoFn === 'function') {
      const uBtn = el('button', 'lms-btn lms-btn--sm lms-v565-toast__undo', 'Undo');
      uBtn.type = 'button';
      uBtn.addEventListener('click', () => {
        if (state.undoTimerId) { clearTimeout(state.undoTimerId); state.undoTimerId = null; }
        host.replaceChildren();
        undoFn();
      });
      bar.appendChild(uBtn);
    }
    host.replaceChildren(bar);
    state.undoTimerId = setTimeout(() => {
      host.replaceChildren();
      state.undoTimerId = null;
    }, 4000);
  }

  function syncDocumentTitleWithPomo() {
    if (state.pomoRunning) {
      const modeLbl = state.pomoIsBreak ? 'Break' : 'Focus';
      document.title = `(${fmtMmSs(state.pomoRemainingSec)}) ${modeLbl} · CSOdisha`;
    } else {
      document.title = BASE_DOC_TITLE;
    }
  }

  function getWeeklyGoalMinutes() {
    const raw = String((state.studentPreferences && state.studentPreferences.daily_study_hours) || '2-4 hrs').toLowerCase();
    if (/4\+|6|full/.test(raw)) return 1680; // 4h * 7
    if (/2-4|2 to 4|3/.test(raw)) return 840; // 2h * 7
    if (/1-2/.test(raw)) return 420; // 1h * 7
    return 600;
  }

  function pctToHeightClass(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct || 0) / 10) * 10));
    return `lms-h-${p}`;
  }

  function formatTimeAgoShort(isoStr) {
    if (!isoStr) return 'Cached';
    const ts = Date.parse(isoStr);
    if (Number.isNaN(ts)) return 'Cached';
    const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (diffMin < 1) return 'Updated just now · Cached';
    if (diffMin < 60) return `Updated ${diffMin}m ago · Cached`;
    const hrs = Math.floor(diffMin / 60);
    if (hrs < 24) return `Updated ${hrs}h ago · Cached`;
    return `Updated ${Math.floor(hrs / 24)}d ago · Cached`;
  }

  function playPomodoroChime() {
    if (!state.pomoSoundEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
      setTimeout(() => { try { ctx.close(); } catch {} }, 600);
    } catch {}
  }

  function buildLocalizedIstGreeting(name) {
    const istHour = new Date(Date.now() + 5.5 * 3600 * 1000).getUTCHours();
    const slot = istHour < 12 ? 'm' : (istHour < 17 ? 'a' : 'e');
    const map = {
      en: { m: 'Good Morning', a: 'Good Afternoon', e: 'Good Evening' },
      or: { m: 'ଶୁଭ ସକାଳ', a: 'ଶୁଭ ଅପରାହ୍ନ', e: 'ଶୁଭ ସନ୍ଧ୍ୟା' },
      hi: { m: 'सुप्रभात', a: 'नमस्कार', e: 'शुभ संध्या' },
      bilingual: { m: 'Good Morning · ଶୁଭ ସକାଳ', a: 'Good Afternoon · ଶୁଭ ଅପରାହ୍ନ', e: 'Good Evening · ଶୁଭ ସନ୍ଧ୍ୟା' },
      bilingual_hi: { m: 'Good Morning · सुप्रभात', a: 'Good Afternoon · नमस्कार', e: 'Good Evening · शुभ संध्या' }
    };
    const m = map[state.languageMode] || map[state.lang] || map.en;
    return `${m[slot]}, ${name}`;
  }

  function exportSmartCalendarIcs() {
    const events = [];
    const pushEv = (iso, summary, desc) => {
      const cleanIso = String(iso || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanIso)) return;
      const dt = cleanIso.replace(/-/g, '');
      const uid = `cso-${dt}-${Math.random().toString(36).slice(2, 8)}@csodisha.com`;
      const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
      events.push([
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
        `DTSTART;VALUE=DATE:${dt}`,
        `SUMMARY:${escIcs(summary)}`,
        `DESCRIPTION:${escIcs(desc)}`,
        'END:VEVENT'
      ].join('\r\n'));
    };
    (state.eligibleExams || []).forEach((ex) => pushEv(ex.exam_event_date, `[Exam] ${ex.title_en}`, `${ex.conducting_body || 'Odisha'} · Verify on official .gov.in portal`));
    const { strict } = getActiveMatchedJobs();
    strict.forEach((j) => pushEv(j.last_date, `[Deadline] ${j.title_en}`, `${j.organisation} · Last Date ${j.last_date} · csodisha.com`));
    (state.applications || []).forEach((ap) => pushEv(ap.exam_date, `[${ap.stage}] ${ap.title}`, `Tracked application stage on CSOdisha Guidance Hub`));
    getActiveTrackAssignments().filter((a) => !a.done).forEach((a) => pushEv(a.due, `[Milestone] ${a.title}`, 'CSOdisha Daily Focus Milestone'));

    if (!events.length) {
      showUndoToast('No dated exams, deadlines, or milestones to export yet.');
      return;
    }
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Common Sense Odisha//Student Guidance Hub v566//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      ...events,
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csodisha-exam-calendar-${getTodayIstIso()}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showUndoToast(`Exported ${events.length} events to .ics calendar file!`);
  }

  function exportSingleExamIcs(ex) {
    if (!ex) return;
    const rawDate = String(ex.exam_event_date || '').slice(0, 10);
    const cleanIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : getTodayIstIso();
    const dt = cleanIso.replace(/-/g, '');
    const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const title = String(ex.title_en || ex.title || 'Verified Exam Schedule').trim();
    const body = normalizeExamBodyName(ex.conducting_body, title, ex.slug);
    const stageLbl = formatExamStageSlug(ex.stage);
    const uid = `cso-exam-${dt}-${Math.random().toString(36).slice(2, 8)}@csodisha.com`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Common Sense Odisha//Student Guidance Hub v573//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${escIcs(`[${stageLbl}] ${title}`)}`,
      `DESCRIPTION:${escIcs(`${body} · ${stageLbl} · Verify on official .gov.in portal via csodisha.com`)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csodisha-exam-${dt}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showUndoToast(`Added "${title.slice(0, 36)}" to calendar (.ics)!`);
  }

  async function saveSyllabusPersonalNote(trackSlug, unitKey, noteText) {
    const clean = String(noteText || '').replace(/[<>]/g, '').trim().slice(0, 500);
    const cur = getUnitProgress(trackSlug, unitKey);
    const rest = (state.syllabusProgress || []).filter((r) => !(r.unit_key === unitKey && (!r.track_slug || r.track_slug === trackSlug)));
    state.syllabusProgress = [Object.assign({}, cur, {
      track_slug: trackSlug,
      unit_key: unitKey,
      status: cur.status || 'in_progress',
      next_review_at: cur.next_review_at || addDaysIso(3),
      personal_note: clean,
      updated_at: new Date().toISOString()
    })].concat(rest);
    savePocketDashboard();
    showUndoToast('Revision note saved to unit!');
    if (!state.user) return;
    const payload = { track_slug: trackSlug, unit_key: unitKey, status: cur.status || 'in_progress', next_review_at: cur.next_review_at || addDaysIso(3), personal_note: clean };
    if (state.isOffline) { enqueueOfflineMutation('/api/candidate/syllabus-toggle', payload); return; }
    try {
      const r = await fetch('/api/candidate/syllabus-toggle', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.syllabusProgress)) {
        state.syllabusProgress = d.syllabusProgress;
        savePocketDashboard();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/syllabus-toggle', payload);
    }
  }

  function cyclePinnedRefStatus(refKey) {
    const order = ['Queued', 'In Progress', 'Completed'];
    state.pinnedRefs = (state.pinnedRefs || []).map((p) => {
      if ((p.url || p.title) !== refKey) return p;
      const cur = order.includes(p.status) ? p.status : 'Queued';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      return Object.assign({}, p, { status: next });
    });
    savePocketDashboard();
    renderCenter();
  }

  async function clearLocalCacheAndSync() {
    try {
      ['cso_pocket_dashboard_v568', 'cso_pocket_dashboard_v567', 'cso_pocket_dashboard_v566', 'cso_pocket_dashboard_v565', 'cso_pocket_dashboard_v564', 'cso_pocket_dashboard_v563', 'cso_pocket_dashboard_v562'].forEach((k) => {
        try { localStorage.removeItem(k); } catch {}
      });
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.startsWith('cso-candidate-cache')).map((n) => caches.delete(n)));
      }
    } catch {}
    showUndoToast('Local cache cleared — syncing fresh data from D1…');
    await hydrateLiveD1();
    renderAllSurfaces();
  }

  async function refreshAiBlueprintNow() {
    if (!state.user) {
      openPreferenceWizardModal();
      return;
    }
    const p = state.studentPreferences || {};
    showUndoToast('Refreshing AI Study Plan from D1…');
    try {
      const r = await fetch('/api/candidate/onboarding-design', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          force_refresh: true,
          age_years: p.age_years,
          state_ut: p.state_ut || state.stateUt,
          home_district: p.home_district || state.homeDistrict,
          qualification: p.qualification || 'Graduation',
          category: p.category || 'UR',
          current_stage: p.current_stage || 'Full-Time Aspirant',
          target_exams: safeJsonArray(p.target_exams_json, []),
          weak_subjects: safeJsonArray(p.weak_subjects_json, []),
          language_mode: state.languageMode,
          workspace_mode: state.workspaceMode,
          calibration_level: p.calibration_level || 'practice',
          exact_track: p.exact_track || p.exam_track || ''
        })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        applyPersonalizedFeedPayload(d);
        renderAllSurfaces();
        showUndoToast('Study plan refreshed!');
      } else {
        showUndoToast((d && d.error) || 'Could not refresh plan right now.');
      }
    } catch {
      showUndoToast('Offline — using Pocket Dashboard snapshot.');
    }
  }

  function getFirstMissingWizardStep() {
    const p = state.studentPreferences || {};
    if (!p.age_years && !(state.ageProfile && state.ageProfile.ageYears)) return 1;
    if (!p.qualification || !p.category || !(p.home_district || p.district)) return 1;
    if (!safeJsonArray(p.target_exams_json, []).length || !safeJsonArray(p.weak_subjects_json, []).length) return 2;
    if (!p.learning_style || !p.study_slot) return 3;
    return 1;
  }

  function copyProfileSummaryToClipboard() {
    const p = state.studentPreferences || {};
    const exams = safeJsonArray(p.target_exams_json, []);
    const track = dedupeTrackLabel([p.exact_track, ...exams, p.exam_track].filter(Boolean)) || 'Not set';
    const age = p.age_years || (state.ageProfile && state.ageProfile.ageYears) || 'Not set';
    const cat = p.category || (state.ageProfile && state.ageProfile.category) || 'UR';
    const qual = p.qualification || 'Not set';
    const loc = `${state.homeDistrict || p.home_district || 'Khordha'}, ${state.stateUt || p.state_ut || 'Odisha'}`;
    const summary = [
      `CSOdisha Candidate Profile Summary`,
      `Track: ${track}`,
      `Qualification: ${qual}`,
      `Age & Category: ${age} yrs · ${cat}`,
      `Location: ${loc}`,
      `Readiness: ${Math.max(0, Math.min(100, Number(state.readinessScore || computeProfileAccuracyPct())))}%`
    ].join('\n');

    const notifyCopied = () => {
      const host = document.getElementById('lms-toast-host');
      if (!host) return;
      if (state.undoTimerId) { clearTimeout(state.undoTimerId); state.undoTimerId = null; }
      const bar = el('div', 'lms-v565-toast');
      bar.appendChild(el('span', 'lms-v565-toast__msg', '✓ Profile summary copied to clipboard!'));
      host.replaceChildren(bar);
      state.undoTimerId = setTimeout(() => { host.replaceChildren(); state.undoTimerId = null; }, 3000);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(summary).then(notifyCopied).catch(() => notifyCopied());
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = summary;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      } catch {}
      notifyCopied();
    }
  }

  async function saveQuickInlineProfileField(patch) {
    const p = Object.assign({}, state.studentPreferences || {});
    if (patch.age_years !== undefined) p.age_years = Math.max(14, Math.min(65, Math.floor(Number(patch.age_years || 23))));
    if (patch.home_district !== undefined) { p.home_district = String(patch.home_district || 'Khordha').trim(); state.homeDistrict = p.home_district; }
    if (patch.category !== undefined) p.category = String(patch.category || 'UR').trim();
    state.studentPreferences = p;
    state.quickEditOpen = false;
    savePocketDashboard();
    renderAllSurfaces();
    showUndoToast('Profile updated — syncing with D1…');
    if (!state.user) return;
    try {
      const r = await fetch('/api/candidate/onboarding-design', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age_years: p.age_years,
          state_ut: p.state_ut || state.stateUt || 'Odisha',
          home_district: p.home_district || state.homeDistrict || 'Khordha',
          qualification: p.qualification || 'Graduation',
          category: p.category || 'UR',
          current_stage: p.current_stage || 'Full-Time Aspirant',
          target_exams: safeJsonArray(p.target_exams_json, []),
          weak_subjects: safeJsonArray(p.weak_subjects_json, []),
          language_mode: state.languageMode,
          workspace_mode: state.workspaceMode,
          exact_track: p.exact_track || p.exam_track || ''
        })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        applyPersonalizedFeedPayload(d);
        renderAllSurfaces();
        showUndoToast('✓ Profile saved & eligibility refreshed!');
      }
    } catch {}
  }

  function getUpcomingTrackExamCountdown() {
    const todayIst = state.todayIst || getTodayIstIso();
    const candidates = [];
    // 1. Tracked applications with confirmed exam_date
    (state.applications || []).forEach((ap) => {
      const d = daysUntilIst(ap.exam_date, todayIst);
      if (d !== null && d >= 0) candidates.push({ days: d, label: ap.title || 'Tracked Exam', date: ap.exam_date });
    });
    // 2. Track dossier official dates if present
    const dos = getActiveTrackDossier();
    if (dos && dos.exam_date) {
      const d = daysUntilIst(dos.exam_date, todayIst);
      if (d !== null && d >= 0) candidates.push({ days: d, label: dos.course_name || 'Track Exam', date: dos.exam_date });
    }
    // 3. Matched eligible exams from live D1 feed
    (state.eligibleExams || []).forEach((ex) => {
      const d = daysUntilIst(ex.exam_event_date, todayIst);
      if (d !== null && d >= 0) candidates.push({ days: d, label: ex.title_en || 'Exam', date: ex.exam_event_date });
    });
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.days - b.days);
    return candidates[0];
  }

  function parseRoadmapMinutes(durStr) {
    const m = String(durStr || '').match(/\d+/);
    return m ? Math.max(5, Math.min(240, Number(m[0]))) : 25;
  }

  function isRoadmapTaskDeferredToday(taskId) {
    const todayIst = state.todayIst || getTodayIstIso();
    const list = (state.deferredRoadmapByDate && state.deferredRoadmapByDate[todayIst]) || [];
    return list.includes(String(taskId));
  }

  function deferRoadmapTaskToTomorrow(taskId, taskTitle) {
    const todayIst = state.todayIst || getTodayIstIso();
    const prev = Array.isArray(state.deferredRoadmapByDate[todayIst]) ? state.deferredRoadmapByDate[todayIst].slice() : [];
    if (!prev.includes(String(taskId))) {
      state.deferredRoadmapByDate[todayIst] = prev.concat([String(taskId)]);
    }
    savePocketDashboard();
    renderCenter();
    showUndoToast(`Shifted "${String(taskTitle || 'Task').slice(0, 36)}" to tomorrow`, () => {
      state.deferredRoadmapByDate[todayIst] = (state.deferredRoadmapByDate[todayIst] || []).filter((id) => id !== String(taskId));
      savePocketDashboard();
      renderCenter();
    });
  }

  async function regenerateTodaysPlanOnce() {
    const todayIst = state.todayIst || getTodayIstIso();
    if (state.roadmapRegeneratedDate === todayIst) return;
    state.roadmapRegeneratedDate = todayIst;
    // Clear today's deferred skips so the regenerated plan starts clean
    if (state.deferredRoadmapByDate && state.deferredRoadmapByDate[todayIst]) {
      delete state.deferredRoadmapByDate[todayIst];
    }
    savePocketDashboard();
    renderCenter();
    await refreshAiBlueprintNow();
  }

  async function toggleInlineDriveDecode(item) {
    const key = String(item.item_id || item.id || item.slug || item.title || '').trim();
    if (!key) return;
    const cur = state.inlineDecodeState[key];
    if (cur && cur.open) {
      state.inlineDecodeState[key] = Object.assign({}, cur, { open: false });
      renderCenter();
      return;
    }
    const cacheKey = `${item.item_type || 'job'}|${key}|${state.languageMode}`;
    if (state.decodedCache && state.decodedCache[cacheKey]) {
      state.inlineDecodeState[key] = { open: true, loading: false, decoded: state.decodedCache[cacheKey], provider: 'pocket_cache', cached: true };
      renderCenter();
      return;
    }
    state.inlineDecodeState[key] = { open: true, loading: true, decoded: null, provider: '', cached: false };
    renderCenter();

    let decoded = null;
    let provider = 'deterministic';
    let cached = false;
    if (state.user && !state.isOffline) {
      try {
        const res = await fetch('/api/candidate/ai-coach', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'decode_notice',
            item_type: item.item_type || 'job',
            item_id: item.item_id || item.id || item.slug || '',
            title: item.title || item.title_en || '',
            organisation: item.organisation || '',
            meta: item.meta || '',
            language_mode: state.languageMode
          })
        });
        const d = await res.json().catch(() => null);
        if (res.ok && d && d.ok && d.decoded) {
          decoded = d.decoded;
          provider = d.ai_provider || 'ai';
          cached = Boolean(d.cached);
        }
      } catch {}
    }
    if (!decoded) {
      const qual = (state.studentPreferences && state.studentPreferences.qualification) || 'Graduation';
      const cat = (state.ageProfile && state.ageProfile.relaxationLabel) || (state.studentPreferences && state.studentPreferences.category) || 'UR';
      decoded = {
        title: item.title || item.title_en || 'Official Notification',
        summary_en: item.meta || `${item.title || item.title_en} — verify eligibility, qualification & dates on official .gov.in portal.`,
        summary_alt: state.languageMode === 'hi' || state.languageMode === 'bilingual_hi'
          ? `सारांश: ${item.title || item.title_en}। अपनी योग्यता (${qual}) और श्रेणी (${cat}) की आधिकारिक .gov.in सूचना से पुष्टि करें।`
          : `ସାରାଂଶ: ${item.title || item.title_en}। ନିଜ ଯୋଗ୍ୟତା (${qual}) ଏବଂ ବର୍ଗ (${cat}) ସରକାରୀ .gov.in ବିଜ୍ଞପ୍ତିରେ ଯାଞ୍ଚ କରନ୍ତୁ।`,
        eligibility_fit: `Matched for ${qual} · ${cat}. ${item.feeWaiverHint || ''}`.trim(),
        key_dates_and_fees: item.last_date ? `Application Deadline: ${item.last_date}. Check corrigenda on official .gov.in portal.` : 'Check official portal for final dates & fee.',
        prep_checklist: ['Verify official .gov.in PDF & qualification clause', 'Keep OTR, 20–50 KB photo/signature & valid category certificate ready', 'Start daily syllabus & PYQ sprint'],
        official_verify_note: SGI_BADGE_TEXT
      };
    }
    state.decodedCache[cacheKey] = decoded;
    state.inlineDecodeState[key] = { open: true, loading: false, decoded, provider, cached };
    savePocketDashboard();
    renderCenter();
  }

  function buildInlineDecodeDrawer(driveKey, driveObj) {
    const st = state.inlineDecodeState[driveKey];
    if (!st || !st.open) return null;
    const box = el('div', 'lms-v567-inline-decode');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', `Bilingual decode summary for ${driveObj.title_en || 'drive'}`);
    if (st.loading) {
      box.appendChild(el('div', 'lms-skeleton lms-skeleton--line'));
      box.appendChild(el('div', 'lms-skeleton lms-skeleton--line-sm'));
      return box;
    }
    const dec = st.decoded || {};
    const dHead = el('div', 'lms-v565-tile-head');
    dHead.appendChild(el('strong', '', '✦ Bilingual Decode Summary'));
    const closeB = el('button', 'lms-btn lms-btn--sm', 'Hide ▴');
    closeB.type = 'button';
    closeB.addEventListener('click', () => {
      state.inlineDecodeState[driveKey] = Object.assign({}, st, { open: false });
      renderCenter();
    });
    dHead.appendChild(closeB);
    box.appendChild(dHead);

    if (dec.summary_en) box.appendChild(el('div', 'lms-v567-decode-p', dec.summary_en));
    if (dec.summary_alt && state.languageMode !== 'en') box.appendChild(el('div', 'lms-v567-decode-alt', dec.summary_alt));
    if (dec.eligibility_fit) box.appendChild(el('div', 'lms-row__meta', `Eligibility: ${dec.eligibility_fit}`));
    if (dec.key_dates_and_fees) box.appendChild(el('div', 'lms-row__meta', `Dates & Fees: ${dec.key_dates_and_fees}`));
    if (Array.isArray(dec.prep_checklist) && dec.prep_checklist.length) {
      const ul = el('ul', 'lms-v567-decode-list');
      dec.prep_checklist.slice(0, 3).forEach((step) => ul.appendChild(el('li', '', step)));
      box.appendChild(ul);
    }
    box.appendChild(el('span', 'lms-v561-sgi-badge', dec.official_verify_note || SGI_BADGE_TEXT));
    return box;
  }

  const state = {
    lang: (function () {
      try {
        const l = localStorage.getItem('cso_lang_pref') || 'en';
        return ['or', 'hi'].includes(l) ? l : 'en';
      } catch {
        return 'en';
      }
    })(),
    languageMode: 'bilingual',
    view: 'overview',
    search: '',
    user: null,
    onboardingCompleted: 0,
    studentPreferences: null,
    blueprint: null,
    ageProfile: null,
    minorSafeMode: false,
    stateUt: 'Odisha',
    homeDistrict: 'Khordha',
    neighboringDistricts: [],
    eligibleJobs: [],
    nearMatchJobs: [],
    recentlyClosedJobs: [],
    showRecentlyClosed: false,
    todayIst: new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10),
    strictMatchOnly: true,
    eligibleExams: [],
    districtRadar: [],
    careerBridge: [],
    docChecklist: [],
    presets: [],
    recentQuizAttempts: [],
    closingSoon72hCount: 0,
    eligibilityWindow: null,
    trackAssignments: [],
    syllabusProgress: [],
    mistakeLog: [],
    applications: [],
    curatedReferences: [],
    pinnedRefs: [],
    trackDossier: null,
    requestsList: [],
    requestsLoaded: false,
    unreadRequestsCount: 0,
    prefillRequestType: '',
    focusMinutesByDate: {},
    rightRailChecklist: [],
    syllabusStream: 'general',
    syllabusTargetWindow: '2026–27 Cycle',
    syllabusCustomExam: '',
    aiSyllabus: null,
    aiSyllabusHash: '',
    aiSyllabusLoading: false,
    openNoteUnits: {},
    dossierExamsFilter: 'track',
    syllabusViewMode: 'compact',
    expandedSyllabusUnits: {},
    microTopicChecks: safeGetJson('cso_syllabus_microtopics_v574', {}) || {},
    uploadedSyllabiMeta: safeGetJson('cso_uploaded_syllabi_meta_v574', {}) || {},
    fsViewerOpen: false,
    fsViewerPaneMode: 'split',
    fsViewerZoom: 'fit',
    fsViewerBlobUrl: '',
    fsViewerTextContent: '',
    fsViewerLoading: false,
    fsViewerFocusUnitKey: '',
    pyqMockFilter: 'track',
    mistakeBucketFilter: 'All',
    customReferences: safeGetJson(STORAGE_CUSTOM_REFS, []) || [],
    customRefFormOpen: false,
    customDrives: safeGetJson(STORAGE_CUSTOM_DRIVES, []) || [],
    customDriveFormOpen: false,
    drivePipelineStageFilter: 'all',
    requestThreadFilter: 'all',
    simTrackKey: '',
    simCustomValues: null,
    pomoMinutes: 25,
    pomoRemainingSec: 25 * 60,
    pomoRunning: false,
    pomoIsBreak: false,
    pomoSoundEnabled: false,
    pomoTaskLabel: '',
    pomoTimerId: null,
    syllabusHighYieldOnly: false,
    refLangFilter: 'all',
    refFreeGovtOnly: false,
    presetMenuOpen: false,
    d1Hydrated: false,
    quickEditOpen: false,
    deferredRoadmapByDate: {},
    completedRoadmapOpen: false,
    roadmapRegeneratedDate: '',
    inlineDecodeState: {},
    activeFocusSession: null,
    focusScratchpadNotes: {},
    cmdPaletteOpen: false,
    cmdQuery: '',
    cmdIndex: 0,
    inspectorState: null,
    customRoadmapGoals: [],
    readinessBreakdownOpen: false,
    undoTimerId: null,
    readinessScore: 0,
    directMaterials: [],
    decodedCache: {},
    offlineQueue: [],
    isOffline: typeof navigator !== 'undefined' && navigator.onLine === false,
    workspaceMode: 'balanced',
    wizardPrompted: false,
    calDate: new Date(),
    selectedDate: formatIsoDate(new Date()),
    calDateUserFiltered: false,
    calLegendFilter: 'all',
    readNotices: new Set(safeGetJson(STORAGE_READ_NOTICES, [])),
    courseProgress: safeGetJson(STORAGE_COURSE_PROGRESS, {}),
    testAttempts: safeGetJson(STORAGE_TEST_ATTEMPTS, []),
    activeTestSession: null,
    activeTestTimerId: null,
    courses: [
      { id: 'crs_opsc_oas_2026', title: 'OPSC OAS Prelims & Mains Foundation', track: 'OPSC OAS', pct: 65, cls: 'lms-w-65', nextLesson: 'Odisha Geography: River Systems & Soil', href: '/study-library/' },
      { id: 'crs_ossc_cglre_2026', title: 'OSSC CGL & Departmental Cadres Complete Track', track: 'OSSC CGLRE', pct: 80, cls: 'lms-w-80', nextLesson: 'Data Interpretation Practice Set 04', href: '/study-library/' },
      { id: 'crs_osssc_cre_2026', title: 'OSSSC RI / ARI / Amin / Forest Guard Batch', track: 'OSSSC Combined', pct: 40, cls: 'lms-w-40', nextLesson: 'Odia Grammar: Sandhi & Samasa', href: '/study-library/' },
      { id: 'crs_oavs_osstet_2026', title: 'OTET / OSSTET / CTET & ITEP Pedagogy Foundation', track: 'OAVS / Teaching', pct: 90, cls: 'lms-w-90', nextLesson: 'NEP 2020 & Assessment Pedagogy', href: '/study-library/school/' }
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

  function tModeLabel(key) {
    const en = I18N.en[key] || key;
    const or = (I18N.or && I18N.or[key]) || en;
    const hi = (I18N.hi && I18N.hi[key]) || en;
    const mode = state.languageMode || (state.lang === 'or' ? 'or' : (state.lang === 'hi' ? 'hi' : 'bilingual'));
    if (mode === 'or') return or;
    if (mode === 'hi') return hi;
    if (mode === 'en') return en;
    if (mode === 'bilingual_hi') return hi !== en ? `${en} · ${hi}` : en;
    return or !== en ? `${en} · ${or}` : en;
  }

  function getActiveTrackTokens() {
    const p = state.studentPreferences || {};
    const exams = safeJsonArray(p.target_exams_json, []);
    const subjects = safeJsonArray(p.weak_subjects_json, []);
    const raw = [p.exam_track || '', p.qualification || '', ...exams, ...subjects].join(' ').toLowerCase();
    const tokens = [];
    if (/otet|osstet|oavs|ltr|b\.?ed|itep|teach|pedagog/.test(raw)) tokens.push('otet', 'osstet', 'oavs', 'teach', 'pedagog', 'itep', 'ctet', 'ltr');
    if (/opsc|oas|civil|upsc/.test(raw)) tokens.push('opsc', 'oas', 'upsc', 'civil', 'general studies', 'prelims');
    if (/ossc/.test(raw)) tokens.push('ossc', 'cgl', 'departmental');
    if (/osssc|ri |ari |amin|forest|police/.test(raw)) tokens.push('osssc', 'cre', 'ri', 'ari', 'forest', 'police');
    if (/ssc|rrb|rail|bank|ibps|sbi/.test(raw)) tokens.push('ssc', 'rrb', 'rail', 'bank', 'ibps', 'sbi', 'quant', 'reasoning');
    if (/iti|diploma|tech|cod|prog|dbms|web|apprentice/.test(raw)) tokens.push('iti', 'diploma', 'tech', 'computer', 'apprentice', 'coding');
    if (/college|scholar|school|10th|\+2/.test(raw)) tokens.push('scholar', 'school', 'college', 'post-matric');
    return Array.from(new Set(tokens));
  }

  function getPreferenceFilteredCourses() {
    const tokens = getActiveTrackTokens();
    if (!tokens.length || !state.studentPreferences) return state.courses;
    const matched = state.courses.filter((c) => {
      const hay = `${c.title || ''} ${c.track || ''} ${c.nextLesson || ''}`.toLowerCase();
      return tokens.some((tk) => hay.includes(tk));
    });
    return matched.length ? matched : state.courses;
  }

  function getPreferenceFilteredNotices() {
    const clean = sanitizeNotices(state.notices);
    state.notices = clean;
    const tokens = getActiveTrackTokens();
    if (!tokens.length || !state.studentPreferences) return clean;
    const matched = clean.filter((n) => {
      const hay = `${n.title || ''} ${n.tag || ''}`.toLowerCase();
      return tokens.some((tk) => hay.includes(tk));
    });
    return matched.length ? matched : clean;
  }

  function normalizeMockDuration(rawDuration, durMinutes) {
    const numMin = Number(durMinutes);
    if (Number.isFinite(numMin) && numMin > 0) return `${Math.round(numMin)} min`;
    const cleaned = String(rawDuration || '')
      .replace(/\s*[·|•]\s*-?\d+(?:\.\d+)?\s*(?:neg(?:ative)?|marks?.*)?/gi, '')
      .replace(/\s*[·|•]\s*no\s*neg(?:ative)?/gi, '')
      .trim();
    if (cleaned) return cleaned;
    return '30 min';
  }

  function sanitizeMockTests(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const title = String(raw.title || '').trim();
      if (!title || title.length < 3) return;
      const key = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      const parsedMin = Number(raw.duration_minutes) || (Number((String(raw.duration || '').match(/(\d+)\s*min/i) || [])[1]) || 30);
      const cleanDur = normalizeMockDuration(raw.duration || raw.duration_marks, parsedMin);
      const negVal = raw.negative_marking === 0 || raw.negative_marking === '0'
        ? 0
        : (Number.isFinite(Number(raw.negative_marking)) ? Number(raw.negative_marking) : 0.25);
      out.push({
        id: String(raw.id || `cbt_${out.length + 1}`),
        title,
        date: String(raw.date || addDaysIso(3)).slice(0, 10),
        duration: cleanDur,
        duration_minutes: parsedMin,
        negative_marking: negVal,
        pass_percent: Number(raw.pass_percent || 40),
        questions: Array.isArray(raw.questions) && raw.questions.length ? raw.questions : [],
        status: String(raw.status || 'Ready'),
        trackTag: String(raw.trackTag || raw.exam_track || 'General'),
        trackMatched: Boolean(raw.trackMatched),
        href: String(raw.href || '/study-library/')
      });
    });
    return out;
  }

  function formatMockMeta(x) {
    const qCount = (Array.isArray(x.questions) && x.questions.length) ? x.questions.length : FALLBACK_CBT_QUESTIONS.length;
    const cleanDur = normalizeMockDuration(x.duration, x.duration_minutes);
    const neg = Number(x.negative_marking ?? 0.25);
    const negLabel = neg > 0 ? `-${neg} neg` : 'No neg';
    return `${x.date || addDaysIso(3)} · ${cleanDur} · ${negLabel} · ${qCount} MCQs`;
  }

  function buildTrackMatchedCbtMocks() {
    const trackName = getCanonicalActiveTrackName();
    const dossier = getActiveTrackDossier();
    const joined = `${trackName} ${(dossier && dossier.slug) || ''} ${(dossier && dossier.course_name) || ''}`.toLowerCase();
    const streamRaw = String(state.syllabusStream || 'general').toLowerCase();
    const streamLabel = streamRaw === 'arts' ? 'Arts (History/Polity/Geo)' : (streamRaw === 'science' || streamRaw === 'pcm' ? 'Science (PCM)' : (streamRaw === 'cbz' ? 'Science (CBZ)' : (streamRaw === 'commerce' ? 'Commerce' : 'Core Stream')));

    const teachingCdpQs = [
      { q_en: 'Under NEP 2020, the new curricular and pedagogical structure for school education is:', q_or: 'NEP 2020 ଅନୁଯାୟୀ ବିଦ୍ୟାଳୟ ଶିକ୍ଷାର ନୂତନ ପାଠ୍ୟକ୍ରମ ଗଠନ କ’ଣ?', opts: ['10+2', '5+3+3+4', '6+3+3+2', '4+4+4'], ans: 1, exp: 'NEP 2020 replaces 10+2 with Foundational (5), Preparatory (3), Middle (3), and Secondary (4).' },
      { q_en: 'According to Vygotsky, the gap between independent problem solving and assisted performance is:', q_or: 'ଭାଇଗୋଟସ୍କିଙ୍କ ଅନୁଯାୟୀ ସ୍ୱାଧୀନ ଓ ସହାୟତାପ୍ରାପ୍ତ ଶିକ୍ଷଣ ମଧ୍ୟରେ ଥିବା ଅନ୍ତରକୁ କ’ଣ କୁହାଯାଏ?', opts: ['Schema', 'Zone of Proximal Development (ZPD)', 'Equilibration', 'Conditioning'], ans: 1, exp: 'ZPD represents tasks a learner can accomplish with scaffolding from a teacher or peer.' },
      { q_en: 'Which assessment approach focuses on continuous feedback during the learning process?', q_or: 'ଶିକ୍ଷଣ ପ୍ରକ୍ରିୟା ସମୟରେ ନିରନ୍ତର ମତାମତ ପ୍ରଦାନ କରୁଥିବା ମୂଲ୍ୟାୟନ କେଉଁଟି?', opts: ['Summative Assessment', 'Formative Assessment', 'Norm-Referenced Test', 'Terminal Exam'], ans: 1, exp: 'Formative assessment monitors ongoing progress to adjust instruction immediately.' },
      { q_en: 'RTE Act 2009 guarantees free and compulsory education for children aged:', q_or: 'RTE ଆଇନ ୨୦୦୯ କେଉଁ ବୟସର ପିଲାମାନଙ୍କ ପାଇଁ ମାଗଣା ଓ ବାଧ୍ୟତାମୂଳକ ଶିକ୍ଷା ସୁନିଶ୍ଚିତ କରେ?', opts: ['3 to 12 years', '6 to 14 years', '5 to 15 years', '6 to 18 years'], ans: 1, exp: 'Article 21A and RTE Act 2009 cover children from 6 to 14 years of age.' },
      { q_en: 'In Odisha school pedagogy, multilingual mother-tongue bridging is prioritized in which stage?', q_or: 'ଓଡ଼ିଶା ବିଦ୍ୟାଳୟ ଶିକ୍ଷାରେ ମାତୃଭାଷା ଭିତ୍ତିକ ବହୁଭାଷୀ ଶିକ୍ଷଣ କେଉଁ ସ୍ତରରେ ପ୍ରାଥମିକତା ପାଏ?', opts: ['Foundational Stage (Ages 3–8)', 'Higher Secondary only', 'Undergraduate level', 'Doctoral level'], ans: 0, exp: 'NEP 2020 and Odisha MLE policy prioritize home language/mother tongue in the Foundational Stage.' },
      { q_en: 'Identify the correct Odia Sandhi of "ବିଦ୍ୟା + ଆଳୟ":', q_or: '"ବିଦ୍ୟା + ଆଳୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ?', opts: ['ବିଦ୍ୟାଳୟ', 'ବିଦ୍ୟଳୟ', 'ବିଦ୍ୟାଆଳୟ', 'ବିଦ୍ୟୟ'], ans: 0, exp: 'ଆ + ଆ = ଆ (ସ୍ୱର ସନ୍ଧି) -> ବିଦ୍ୟାଳୟ।' },
      { q_en: 'Inclusive classroom instruction primarily requires:', q_or: 'ଅନ୍ତର୍ଭୁକ୍ତିମୂଳକ ଶ୍ରେଣୀଗୃହ ଶିକ୍ଷଣ ପାଇଁ ମୁଖ୍ୟତଃ କ’ଣ ଆବଶ୍ୟକ?', opts: ['Uniform pace for all learners', 'Flexible UDL adaptations & peer support', 'Segregated classrooms', 'Only textbook dictation'], ans: 1, exp: 'Universal Design for Learning (UDL) enables diverse learners to participate equitably.' },
      { q_en: 'Which Indian commission recommended the 3-language formula in 1964–66?', q_or: '୧୯୬୪–୬୬ ରେ କେଉଁ କମିଶନ ତ୍ରିଭାଷୀ ସୂତ୍ର ସୁପାରିଶ କରିଥିଲେ?', opts: ['Hunter Commission', 'Kothari Commission', 'Mudaliar Commission', 'Radhakrishnan Commission'], ans: 1, exp: 'The Education Commission (Kothari Commission, 1964–66) formalized the 3-language formula.' }
    ];

    const languagePedagogyQs = [
      { q_en: 'Identify the correct Odia Sandhi of "ସୂର୍ଯ୍ୟ + ଉଦୟ":', q_or: '"ସୂର୍ଯ୍ୟ + ଉଦୟ" ର ସଠିକ୍ ସନ୍ଧି କ’ଣ?', opts: ['ସୂର୍ଯ୍ୟୋଦୟ', 'ସୂର୍ଯ୍ୟାଦୟ', 'ସୂର୍ଯ୍ୟଉଦୟ', 'ସୂର୍ଯୋଦୟ'], ans: 0, exp: 'ଅ + ଉ = ଓ (ଗୁଣ ସନ୍ଧି) -> ସୂର୍ଯ୍ୟୋଦୟ।' },
      { q_en: 'In English Language Teaching (ELT), scanning a text means:', q_or: 'ଇଂରାଜୀ ଭାଷା ଶିକ୍ଷଣରେ "Scanning" ର ଅର୍ଥ କ’ଣ?', opts: ['Reading every word slowly', 'Looking quickly for specific facts or dates', 'Memorizing a poem', 'Translating word-for-word'], ans: 1, exp: 'Scanning targets specific details (names, numbers, dates), whereas skimming gets the gist.' },
      { q_en: 'Choose the sentence in active voice:', q_or: 'ସକ୍ରିୟ ବାଚ୍ୟ (Active Voice) ବାକ୍ୟଟି ବାଛନ୍ତୁ:', opts: ['The lesson was explained by the teacher.', 'The teacher explained the lesson clearly.', 'The homework has been checked.', 'A syllabus was uploaded yesterday.'], ans: 1, exp: 'In active voice, the subject ("The teacher") performs the action directly.' },
      { q_en: 'Which Odia literary figure authored "ଛ ମାଣ ଆଠ ଗୁଣ୍ଠ" (Chha Mana Atha Guntha)?', q_or: '"ଛ ମାଣ ଆଠ ଗୁଣ୍ଠ" ଉପନ୍ୟାସର ରଚୟିତା କିଏ?', opts: ['Radhanath Ray', 'Fakir Mohan Senapati', 'Gangadhar Meher', 'Gopabandhu Das'], ans: 1, exp: 'Vyasakabi Fakir Mohan Senapati wrote Chha Mana Atha Guntha, a landmark of Odia realism.' },
      { q_en: 'Communicative Language Teaching (CLT) emphasizes:', q_or: 'Communicative Language Teaching (CLT) କାହା ଉପରେ ଗୁରୁତ୍ୱ ଦିଏ?', opts: ['Rote grammar drills only', 'Meaningful real-life interaction & fluency', 'Silent copying from board', 'Dictionary memorization'], ans: 1, exp: 'CLT develops communicative competence through authentic interaction.' },
      { q_en: 'Select the correctly punctuated conditional sentence:', q_or: 'ସଠିକ୍ ବିରାମଚିହ୍ନ ଥିବା ବାକ୍ୟଟି ବାଛନ୍ତୁ:', opts: ['If you revise daily, your accuracy improves.', 'If you revise daily your accuracy, improves.', 'If, you revise daily your accuracy improves.', 'If you revise daily; your accuracy improves.'], ans: 0, exp: 'An introductory dependent clause is followed by a comma before the main clause.' }
    ];

    const odishaGsAptitudeQs = [
      ...FALLBACK_CBT_QUESTIONS,
      { q_en: 'Chilika Lake, Asia’s largest brackish water lagoon, spans which Odisha districts?', q_or: 'ଏସିଆର ବୃହତ୍ତମ ଲୁଣା ହ୍ରଦ ଚିଲିକା ଓଡ଼ିଶାର କେଉଁ ଜିଲ୍ଲାଗୁଡ଼ିକରେ ବିସ୍ତୃତ?', opts: ['Puri, Khordha & Ganjam', 'Cuttack, Jajpur & Bhadrak', 'Sambalpur, Bargarh & Jharsuguda', 'Mayurbhanj, Keonjhar & Balasore'], ans: 0, exp: 'Chilika Lake spreads across Puri, Khordha, and Ganjam districts.' },
      { q_en: 'Which Article of the Constitution of India empowers the State Public Service Commission?', q_or: 'ଭାରତୀୟ ସମ୍ବିଧାନର କେଉଁ ଅନୁଚ୍ଛେଦ ରାଜ୍ୟ ଲୋକସେବା ଆୟୋଗ (OPSC) ଗଠନ ବ୍ୟବସ୍ଥା କରେ?', opts: ['Article 280', 'Article 315', 'Article 324', 'Article 356'], ans: 1, exp: 'Article 315 provides for Public Service Commissions for the Union and each State.' },
      { q_en: 'A candidate scores 64 correct and 16 wrong with -0.25 negative marking. What is the net score?', q_or: 'ଜଣେ ପ୍ରାର୍ଥୀ ୬୪ଟି ଠିକ୍ ଓ ୧୬ଟି ଭୁଲ୍ ଉତ୍ତର (-0.25 ନେଗେଟିଭ୍) ଦେଲେ ମୋଟ ନମ୍ବର କେତେ?', opts: ['60.00', '62.00', '58.00', '64.00'], ans: 0, exp: '64 − (16 × 0.25) = 64 − 4 = 60.00 marks.' }
    ];

    const ugcNetQs = [
      { q_en: 'Which level of teaching focuses on critical thinking and independent problem solving?', q_or: 'କେଉଁ ଶିକ୍ଷଣ ସ୍ତର ସମାଲୋଚନାତ୍ମକ ଚିନ୍ତନ ଓ ସ୍ୱାଧୀନ ସମସ୍ୟା ସମାଧାନ ଉପରେ ଗୁରୁତ୍ୱ ଦିଏ?', opts: ['Memory Level', 'Understanding Level', 'Reflective Level', 'Rote Level'], ans: 2, exp: 'Hunt’s Reflective Level is the highest level of teaching, promoting inquiry and critical analysis.' },
      { q_en: 'In research methodology, a null hypothesis (H0) states that:', q_or: 'ଗବେଷଣାରେ Null Hypothesis (H0) କ’ଣ ସୂଚାଏ?', opts: ['There is a significant difference between variables', 'There is no significant relationship or difference between variables', 'The sample size is insufficient', 'Only qualitative data is valid'], ans: 1, exp: 'H0 assumes no statistically significant effect or difference until disproven.' },
      { q_en: 'SWAYAM is an Indian digital education initiative launched under:', q_or: 'SWAYAM ଡିଜିଟାଲ୍ ଶିକ୍ଷା ପ୍ଲାଟଫର୍ମ କାହା ଅଧୀନରେ ଆରମ୍ଭ ହୋଇଛି?', opts: ['Ministry of Education (GoI)', 'RBI', 'ISRO', 'NITI Aayog only'], ans: 0, exp: 'SWAYAM provides free MOOCs coordinated by AICTE, UGC, NPTEL, NCERT, and IGNOU.' },
      { q_en: 'Which sampling technique gives every population member a known non-zero probability of selection?', q_or: 'କେଉଁ ସାମ୍ପଲିଂ ପଦ୍ଧତିରେ ପ୍ରତ୍ୟେକ ସଦସ୍ୟଙ୍କ ଚୟନ ସମ୍ଭାବନା ସମାନ ରହେ?', opts: ['Convenience Sampling', 'Probability (Random) Sampling', 'Snowball Sampling', 'Quota Sampling'], ans: 1, exp: 'Probability sampling enables unbiased statistical inference.' },
      { q_en: 'In Indian Logic (Nyaya), "Anumana" refers to:', q_or: 'ଭାରତୀୟ ନ୍ୟାୟ ଦର୍ଶନରେ "ଅନୁମାନ" ର ଅର୍ଥ କ’ଣ?', opts: ['Direct Perception', 'Inference', 'Verbal Testimony', 'Comparison'], ans: 1, exp: 'Nyaya recognizes Pratyaksha (perception), Anumana (inference), Upamana (comparison), and Shabda (testimony).' },
      { q_en: 'Which Kyoto Protocol / Paris Agreement goal addresses limiting global warming?', q_or: 'ପ୍ୟାରିସ୍ ଚୁକ୍ତିନାମାର ମୁଖ୍ୟ ଲକ୍ଷ୍ୟ କ’ଣ?', opts: ['Limit warming well below 2°C, pursuing 1.5°C', 'Eliminate all freshwater lakes', 'Ban solar photovoltaics', 'Double coal emissions'], ans: 0, exp: 'The 2015 Paris Agreement targets keeping global warming well below 2°C above pre-industrial levels.' }
    ];

    if (/ltr|high school|oavs|tgt|pgt|jr\.?\s*teacher|junior teacher|ssb\s*tgt/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_ltr_full_1', title: `${trackName} Prelims Full CBT Mock #01 — Pedagogy, GK & Reasoning`, date: addDaysIso(2), duration: '60 min', duration_minutes: 60, negative_marking: 0.25, pass_percent: 45, questions: teachingCdpQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_ltr_lang_2', title: `${trackName} Odia & English Language Pedagogy Sectional Drill`, date: addDaysIso(4), duration: '30 min', duration_minutes: 30, negative_marking: 0.25, pass_percent: 45, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_ltr_stream_3', title: `${trackName} ${streamLabel} & Odisha GK CBT Practice Drill`, date: addDaysIso(6), duration: '45 min', duration_minutes: 45, negative_marking: 0.25, pass_percent: 45, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    if (/otet|osstet|ctet|\btet\b|b\.?ed|itep/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_tet_full_1', title: `${trackName} Paper-I/II Qualifying Full CBT Mock`, date: addDaysIso(2), duration: '90 min', duration_minutes: 90, negative_marking: 0, pass_percent: 60, questions: teachingCdpQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_tet_lang_2', title: `${trackName} Language I (Odia) & Language II (English) Pedagogy Drill`, date: addDaysIso(4), duration: '30 min', duration_minutes: 30, negative_marking: 0, pass_percent: 60, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_tet_env_3', title: `${trackName} ${streamLabel} & NEP 2020 Concept Check`, date: addDaysIso(7), duration: '30 min', duration_minutes: 30, negative_marking: 0, pass_percent: 60, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    if (/opsc|oas|ocs|civil|upsc/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_opsc_gs1', title: `${trackName} Prelims GS Paper-I Full-Length CBT Mock`, date: addDaysIso(2), duration: '120 min', duration_minutes: 120, negative_marking: 0.33, pass_percent: 45, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_opsc_csat', title: `${trackName} CSAT Paper-II (33% Qualifying) Comprehension & Reasoning Drill`, date: addDaysIso(5), duration: '60 min', duration_minutes: 60, negative_marking: 0.33, pass_percent: 33, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_opsc_odisha', title: `${trackName} Odisha History, Geography & Polity PYQ Drill`, date: addDaysIso(8), duration: '45 min', duration_minutes: 45, negative_marking: 0.33, pass_percent: 45, questions: FALLBACK_CBT_QUESTIONS, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    if (/ossc|cgl/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_ossc_cgl_1', title: `${trackName} Prelims Normalized CBT Mock #01`, date: addDaysIso(2), duration: '60 min', duration_minutes: 60, negative_marking: 0.25, pass_percent: 45, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_ossc_di_2', title: `${trackName} Data Interpretation, Arithmetic & Reasoning Speed Drill`, date: addDaysIso(5), duration: '45 min', duration_minutes: 45, negative_marking: 0.25, pass_percent: 45, questions: FALLBACK_CBT_QUESTIONS, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_ossc_odia_3', title: `${trackName} Computer Awareness & Odia/English Sectional Drill`, date: addDaysIso(8), duration: '30 min', duration_minutes: 30, negative_marking: 0.25, pass_percent: 45, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    if (/osssc|cre|\bri\b|\bari\b|amin|forest|icds|sfs|police/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_osssc_cre_1', title: `${trackName} Combined Recruitment Prelims CBT Mock #01`, date: addDaysIso(2), duration: '60 min', duration_minutes: 60, negative_marking: 0.33, pass_percent: 40, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_osssc_odia_2', title: `${trackName} Odia ME-Standard Grammar & Comprehension Drill`, date: addDaysIso(4), duration: '30 min', duration_minutes: 30, negative_marking: 0.33, pass_percent: 40, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_osssc_gk_3', title: `${trackName} Arithmetic, Odisha GK & Computer Fundamentals Drill`, date: addDaysIso(7), duration: '45 min', duration_minutes: 45, negative_marking: 0.33, pass_percent: 40, questions: FALLBACK_CBT_QUESTIONS, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    if (/ugc|net|jrf|set|assistant professor/.test(joined)) {
      return sanitizeMockTests([
        { id: 'cbt_net_p1', title: `${trackName} Paper-I Teaching & Research Aptitude CBT Mock`, date: addDaysIso(2), duration: '60 min', duration_minutes: 60, negative_marking: 0, pass_percent: 40, questions: ugcNetQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
        { id: 'cbt_net_ict', title: `${trackName} Higher Education, ICT & Logical Reasoning Drill`, date: addDaysIso(5), duration: '30 min', duration_minutes: 30, negative_marking: 0, pass_percent: 40, questions: teachingCdpQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
      ]);
    }
    return sanitizeMockTests([
      { id: 'cbt_gen_1', title: `${trackName} Full-Pattern CBT Mock #01`, date: addDaysIso(2), duration: '60 min', duration_minutes: 60, negative_marking: 0.25, pass_percent: 40, questions: odishaGsAptitudeQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' },
      { id: 'cbt_gen_2', title: `${trackName} Core Syllabus & PYQ Sectional Drill`, date: addDaysIso(5), duration: '30 min', duration_minutes: 30, negative_marking: 0.25, pass_percent: 40, questions: languagePedagogyQs, status: 'Ready', trackTag: trackName, trackMatched: true, href: '/study-library/' }
    ]);
  }

  function getVisibleCbtMocks(filterMode) {
    const mode = filterMode || state.pyqMockFilter || 'track';
    const trackMocks = buildTrackMatchedCbtMocks();
    const d1Clean = sanitizeMockTests(state.tests);
    const tokens = getActiveTrackTokens();
    const d1Matched = tokens.length
      ? d1Clean.filter((x) => {
          const hay = `${x.title || ''} ${x.trackTag || ''} ${x.status || ''}`.toLowerCase();
          return tokens.some((tk) => hay.includes(tk));
        }).map((x) => Object.assign({}, x, { trackMatched: true }))
      : [];

    if (mode === 'all') {
      return sanitizeMockTests(trackMocks.concat(d1Clean));
    }
    const combinedTrack = sanitizeMockTests(trackMocks.concat(d1Matched));
    return combinedTrack.length ? combinedTrack : d1Clean;
  }

  function getPreferenceFilteredTests() {
    return getVisibleCbtMocks('track');
  }

  function buildClientTrackAssignmentsFallback() {
    const p = state.studentPreferences;
    if (!p) return sanitizeAssignments(state.assignments);
    const exams = safeJsonArray(p.target_exams_json, []);
    const weak = safeJsonArray(p.weak_subjects_json, []);
    const primaryTrack = String(exams[0] || p.exam_track || 'Selected Track');
    const primaryWeak = String(weak[0] || 'Core Subject');
    const secondWeak = String(weak[1] || weak[0] || 'Previous Year Papers');
    const joined = `${exams.join(' ')} ${weak.join(' ')} ${p.qualification || ''}`.toLowerCase();
    const dist = state.homeDistrict || p.home_district || 'Odisha';

    if (/otet|osstet|oavs|ltr|b\.?ed|itep|teach|pedagog/.test(joined)) {
      return [
        { id: 'ta_1', title: `Revise Child Development & Pedagogy (CDP) + NEP 2020 (${primaryTrack})`, title_or: `ଶିଶୁ ବିକାଶ ଓ ଶିକ୍ଷାଶାସ୍ତ୍ର (CDP) ଏବଂ NEP 2020 ପୁନରାବୃତ୍ତି`, title_hi: `बाल विकास व NEP 2020 नोट्स दोहराएँ`, due: addDaysIso(1), dotType: 'assignment', track: primaryTrack, done: false },
        { id: 'ta_2', title: `Attempt 30 ${primaryTrack} Paper-I/II PYQs (${primaryWeak})`, title_or: `${primaryTrack} ର ୩୦ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ ଅଭ୍ୟାସ (${primaryWeak})`, title_hi: `${primaryTrack} के 30 PYQs हल करें (${primaryWeak})`, due: addDaysIso(2), dotType: 'test', track: primaryTrack, done: false },
        { id: 'ta_3', title: `Practice Language Pedagogy & Comprehension (${secondWeak})`, title_or: `ଭାଷା ଶିକ୍ଷାଶାସ୍ତ୍ର ଓ ବ୍ୟାକରଣ ଅଭ୍ୟାସ (${secondWeak})`, title_hi: `भाषा शिक्षण एवं व्याकरण अभ्यास (${secondWeak})`, due: addDaysIso(4), dotType: 'assignment', track: primaryTrack, done: false },
        { id: 'ta_4', title: `Verify B.Ed / TET Documents for ${dist} Teaching Drives`, title_or: `${dist} ଶିକ୍ଷକ ନିଯୁକ୍ତି ଡକ୍ୟୁମେଣ୍ଟ୍ ଯାଞ୍ଚ`, title_hi: `${dist} शिक्षक भर्ती दस्तावेज़ जाँचें`, due: addDaysIso(6), dotType: 'deadline', track: primaryTrack, done: false }
      ];
    }
    if (/opsc|oas|upsc|civil/.test(joined)) {
      return [
        { id: 'ta_1', title: `Complete Odisha Geography & Polity Revision (${primaryTrack})`, title_or: `ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ରାଜନୀତି ପୁନରାବୃତ୍ତି (${primaryTrack})`, title_hi: `भूगोल व राजव्यवस्था रिवीजन (${primaryTrack})`, due: addDaysIso(1), dotType: 'assignment', track: primaryTrack, done: false },
        { id: 'ta_2', title: `Solve 25 GS & CSAT PYQs (${primaryWeak})`, title_or: `${primaryWeak} ଉପରେ ୨୫ଟି GS ଓ CSAT ପ୍ରଶ୍ନ`, title_hi: `${primaryWeak} के 25 GS व CSAT PYQs`, due: addDaysIso(2), dotType: 'test', track: primaryTrack, done: false },
        { id: 'ta_3', title: `Draft 2 Mains Practice Answers (${secondWeak})`, title_or: `${secondWeak} ଉପରେ ୨ଟି ମେନ୍ସ ଉତ୍ତର ଲେଖା`, title_hi: `${secondWeak} पर 2 मुख्य परीक्षा उत्तर लिखें`, due: addDaysIso(4), dotType: 'assignment', track: primaryTrack, done: false }
      ];
    }
    return [
      { id: 'ta_1', title: `Complete ${primaryWeak} Revision Sheet (${primaryTrack})`, title_or: `${primaryTrack} ପାଇଁ ${primaryWeak} ପୁନରାବୃତ୍ତି`, title_hi: `${primaryTrack} हेतु ${primaryWeak} रिवीजन`, due: addDaysIso(1), dotType: 'assignment', track: primaryTrack, done: false },
      { id: 'ta_2', title: `Solve 25 ${primaryTrack} PYQs (${secondWeak})`, title_or: `${primaryTrack} ର ୨୫ଟି ପୂର୍ବ ବର୍ଷର ପ୍ରଶ୍ନ (${secondWeak})`, title_hi: `${primaryTrack} के 25 PYQs (${secondWeak})`, due: addDaysIso(2), dotType: 'test', track: primaryTrack, done: false },
      { id: 'ta_3', title: `Verify OTR & ${dist} Local Application Deadlines`, title_or: `OTR ଏବଂ ${dist} ସ୍ଥାନୀୟ ଶେଷ ତାରିଖ ଯାଞ୍ଚ`, title_hi: `OTR व ${dist} अंतिम तिथियाँ जाँचें`, due: addDaysIso(5), dotType: 'deadline', track: primaryTrack, done: false }
    ];
  }

  function getActiveTrackAssignments() {
    if (Array.isArray(state.trackAssignments) && state.trackAssignments.length) {
      return state.trackAssignments;
    }
    if (state.blueprint && Array.isArray(state.blueprint.track_assignments) && state.blueprint.track_assignments.length) {
      state.trackAssignments = state.blueprint.track_assignments;
      return state.trackAssignments;
    }
    if (state.studentPreferences && Number(state.studentPreferences.onboarding_completed || 0) === 1) {
      return buildClientTrackAssignmentsFallback();
    }
    return sanitizeAssignments(state.assignments);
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
    document.documentElement.lang = state.lang === 'or' ? 'or' : (state.lang === 'hi' ? 'hi' : 'en');
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const k = node.getAttribute('data-i18n');
      if (k) node.textContent = tModeLabel(k);
    });
    const searchInput = document.getElementById('lms-search-input');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');
    try { localStorage.setItem('cso_lang_pref', state.lang); } catch {}
  }

  function computeProfileAccuracyPct() {
    const p = state.studentPreferences || {};
    let pts = 20;
    if (Number(p.onboarding_completed || 0) === 1) pts += 25;
    if (p.age_years || (state.ageProfile && state.ageProfile.ageYears)) pts += 15;
    if (p.qualification) pts += 10;
    if (p.category) pts += 10;
    if (p.home_district || p.district) pts += 10;
    if (safeJsonArray(p.weak_subjects_json, []).length) pts += 10;
    return Math.min(100, pts);
  }

  function updateBadges() {
    const activeJobs = getActiveMatchedJobs();
    const bDrives = document.getElementById('lms-badge-drives') || document.getElementById('lms-badge-notices');
    if (bDrives) {
      const drvCnt = activeJobs.strict.length;
      bDrives.textContent = String(drvCnt);
      bDrives.hidden = drvCnt === 0;
    }
    const visibleMocks = getVisibleCbtMocks(state.pyqMockFilter || 'track').filter((x) => matchesSearch(`${x.title} ${x.status} ${x.trackTag || ''}`));
    const pendingTests = visibleMocks.length;
    const bPyq = document.getElementById('lms-badge-pyq') || document.getElementById('lms-badge-tests');
    if (bPyq) {
      bPyq.textContent = String(pendingTests);
      bPyq.hidden = pendingTests === 0;
    }
    const bCourses = document.getElementById('lms-badge-courses');
    if (bCourses) {
      const sylSum = getSyllabusReadinessSummary();
      bCourses.textContent = sylSum.readyCount > 0 ? `${sylSum.readyCount}/${sylSum.totalCount}` : String(sylSum.totalCount);
      bCourses.hidden = sylSum.totalCount === 0;
    }
    const bMsgs = document.getElementById('lms-badge-messages') || document.getElementById('lms-badge-requests');
    if (bMsgs) {
      const openReqs = (Array.isArray(state.requestsList) ? state.requestsList : []).filter((r) => !['closed', 'resolved', 'fulfilled'].includes(String(r.status || '').toLowerCase())).length;
      const uReq = Number(state.unreadRequestsCount || 0) || openReqs;
      bMsgs.textContent = String(uReq);
      bMsgs.hidden = uReq === 0;
    }
    const bDv = document.getElementById('lms-badge-dv');
    if (bDv) {
      const dvDocs = getCheckableDvDocuments();
      const dvDone = dvDocs.filter((x) => Boolean(x.checked)).length;
      bDv.textContent = `${dvDone}/${dvDocs.length}`;
      bDv.hidden = dvDocs.length === 0;
    }
  }

  function getCanonicalActiveTrackName() {
    const prefs = state.studentPreferences || {};
    const exams = safeJsonArray(prefs.target_exams_json, []);
    const customName = String(state.syllabusCustomExam || '').trim();
    if (customName) return customName;
    if (state.aiSyllabus && state.aiSyllabus.exam_name) return String(state.aiSyllabus.exam_name).trim();
    const directPref = String(prefs.exact_track || '').trim();
    if (directPref) return directPref;
    if (state.trackDossier && state.trackDossier.course_name) return String(state.trackDossier.course_name).trim();
    const deduped = dedupeTrackLabel([prefs.exact_track, ...exams, prefs.exam_track].filter(Boolean));
    return deduped || 'OSSC CGLRE';
  }

  function renderLeftSidebar() {
    const sidebar = document.getElementById('lms-sidebar');
    if (!sidebar) return;

    // 1. v565/v573 Zero-Overlap Profile Accuracy Card synced with #lms-active-track-pill & Track Dossier
    const head = sidebar.querySelector('.lms-sidebar__head');
    let pill = document.getElementById('lms-sidebar-profile-pill');
    if (!pill) {
      pill = el('button', 'lms-v564-profile-card');
      pill.id = 'lms-sidebar-profile-pill';
      pill.type = 'button';
      pill.setAttribute('aria-label', 'Edit active student preferences');
      if (head && head.nextSibling) sidebar.insertBefore(pill, head.nextSibling);
      else sidebar.insertBefore(pill, sidebar.firstChild);
    }
    if (pill.dataset.v573Bound !== '1') {
      pill.dataset.v573Bound = '1';
      pill.addEventListener('click', () => {
        const pct = computeProfileAccuracyPct();
        openPreferenceWizardModal(pct < 100 ? getFirstMissingWizardStep() : 1);
      });
    }
    const prefs = state.studentPreferences || {};
    const rawHeadline = getCanonicalActiveTrackName()
      || (state.lang === 'or' ? 'ପ୍ରୋଫାଇଲ୍ ସେଟ୍ କରନ୍ତୁ' : 'Calibrate Profile');
    const ageNum = prefs.age_years || (state.ageProfile && state.ageProfile.ageYears);
    const catPart = prefs.category || (state.ageProfile && state.ageProfile.category) || 'UR';
    const locPart = `${state.homeDistrict || prefs.home_district || 'Khordha'}${state.stateUt && state.stateUt !== 'Odisha' ? ', ' + state.stateUt : ''}`;
    const accPct = computeProfileAccuracyPct();
    const gName = resolveGreetingName();
    const initials = gName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'AS';

    // Top row: Avatar with thin SVG Profile Accuracy Ring + single truncated track headline
    const topRow = el('div', 'lms-v565-profile-top');
    const avatarWrap = el('span', 'lms-v565-avatar-svg-wrap');
    const svgNs = 'http://www.w3.org/2000/svg';
    const svgAv = document.createElementNS(svgNs, 'svg');
    svgAv.setAttribute('viewBox', '0 0 44 44');
    svgAv.setAttribute('class', 'lms-v565-avatar-svg');
    svgAv.setAttribute('aria-hidden', 'true');
    const avTrack = document.createElementNS(svgNs, 'circle');
    avTrack.setAttribute('cx', '22'); avTrack.setAttribute('cy', '22'); avTrack.setAttribute('r', '19');
    avTrack.setAttribute('class', 'lms-v565-avatar-track');
    const avFill = document.createElementNS(svgNs, 'circle');
    avFill.setAttribute('cx', '22'); avFill.setAttribute('cy', '22'); avFill.setAttribute('r', '19');
    avFill.setAttribute('class', 'lms-v565-avatar-fill');
    const avCirc = 2 * Math.PI * 19;
    avFill.setAttribute('stroke-dasharray', avCirc.toFixed(1));
    avFill.setAttribute('stroke-dashoffset', (avCirc * (1 - accPct / 100)).toFixed(1));
    svgAv.append(avTrack, avFill);
    avatarWrap.append(svgAv, el('span', 'lms-v565-avatar-init', initials));

    const trackLine = el('span', 'lms-v565-profile-track', rawHeadline);
    trackLine.id = 'lms-active-track-pill';
    trackLine.title = rawHeadline;
    topRow.append(avatarWrap, trackLine);

    // Bottom row: cleanly wrapped chips (Accuracy %, Age, Category, District/State)
    const chipsRow = el('div', 'lms-v565-profile-chips');
    chipsRow.appendChild(el('span', 'lms-v565-mini-chip lms-v565-mini-chip--ok', `${accPct}%`));
    if (ageNum) chipsRow.appendChild(el('span', 'lms-v565-mini-chip', `${ageNum}y`));
    chipsRow.appendChild(el('span', 'lms-v565-mini-chip lms-v565-mini-chip--info', catPart));
    chipsRow.appendChild(el('span', 'lms-v565-mini-chip', locPart));

    pill.replaceChildren(topRow, chipsRow);

    // 2. Highlight priority views in-place while preserving the 3 clean Left-Dock clusters & dividers
    const nav = document.getElementById('lms-sidebar-nav');
    if (nav) {
      const modeTops = {
        study: ['syllabus', 'pyqs', 'references'],
        application: ['drives', 'dv_shield', 'dossier'],
        career_discovery: ['dossier', 'references', 'drives'],
        balanced: ['dossier', 'syllabus', 'drives']
      };
      const topSet = new Set(modeTops[state.workspaceMode] || modeTops.balanced);
      nav.querySelectorAll('.lms-nav-item[data-lms-view]').forEach((btn) => {
        const vk = btn.getAttribute('data-lms-view');
        btn.classList.toggle('is-priority', topSet.has(vk));
      });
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

  async function toggleTrackAssignment(assignmentId, nextDone) {
    const activeList = getActiveTrackAssignments();
    const updated = activeList.map((a) => (
      String(a.id) === String(assignmentId) ? Object.assign({}, a, { done: Boolean(nextDone) }) : a
    ));
    if (Array.isArray(state.trackAssignments) && state.trackAssignments.length) {
      state.trackAssignments = updated;
      if (state.blueprint) state.blueprint.track_assignments = updated;
    } else if (state.studentPreferences && Number(state.studentPreferences.onboarding_completed || 0) === 1) {
      state.trackAssignments = updated;
      if (state.blueprint) state.blueprint.track_assignments = updated;
    } else {
      state.assignments = updated;
      safeSetJson(STORAGE_ASSIGN, state.assignments);
    }
    savePocketDashboard();
    renderCalendar();
    renderAssignments();
    if (state.view === 'overview') renderCenter();

    if (!state.user) return;
    const payload = { assignment_id: assignmentId, done: Boolean(nextDone) };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/assignment-toggle', payload);
      return;
    }
    try {
      const r = await fetch('/api/candidate/assignment-toggle', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        if (Array.isArray(d.trackAssignments)) {
          state.trackAssignments = d.trackAssignments;
          if (state.blueprint) state.blueprint.track_assignments = d.trackAssignments;
        }
        if (d.readinessScore !== undefined) state.readinessScore = Number(d.readinessScore || 0);
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/assignment-toggle', payload);
    }
  }

  function getMatchedCalendarEvents() {
    const eventsByDate = {};
    const assignDates = new Set();
    const testDates = new Set();
    const deadlineDates = new Set();

    const pushEv = (isoRaw, kind, title, href) => {
      const iso = String(isoRaw || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      if (!eventsByDate[iso]) eventsByDate[iso] = [];
      const dup = eventsByDate[iso].some((e) => e.title.toLowerCase() === String(title || '').toLowerCase());
      if (dup) return;
      eventsByDate[iso].push({ kind, title: String(title || ''), href: href || '' });
      if (kind === 'assign') assignDates.add(iso);
      else if (kind === 'test') testDates.add(iso);
      else deadlineDates.add(iso);
    };

    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const isHi = state.lang === 'hi' || state.languageMode === 'hi';

    // 1. Track-matched assignments
    getActiveTrackAssignments().forEach((a) => {
      if (a.done) return;
      const lbl = (isOr && a.title_or) ? a.title_or : ((isHi && a.title_hi) ? a.title_hi : a.title);
      pushEv(a.due, a.dotType === 'test' ? 'test' : (a.dotType === 'deadline' ? 'deadline' : 'assign'), lbl, '');
    });

    // 2. Matched exams, tracked application exam dates, syllabus review dates & filtered tests
    (state.eligibleExams || []).forEach((ex) => {
      pushEv(ex.exam_event_date, 'test', (isOr && ex.title_or) ? ex.title_or : ex.title_en, ex.href || '/exam-updates/');
    });
    (state.applications || []).forEach((ap) => {
      if (ap.exam_date) pushEv(ap.exam_date, 'test', `[${ap.stage}] ${ap.title}`, '');
    });
    (state.syllabusProgress || []).forEach((sp) => {
      if (sp.next_review_at) pushEv(sp.next_review_at, 'assign', `Review Unit: ${sp.unit_key}`, '');
      // v566: Automatically plot +2d and +7d spaced-repetition review dots whenever a unit is marked Practised
      if (sp.status === 'practised') {
        const baseDt = /^\d{4}-\d{2}-\d{2}/.test(String(sp.updated_at || '')) ? new Date(String(sp.updated_at).slice(0, 10) + 'T00:00:00Z') : new Date();
        if (!Number.isNaN(baseDt.getTime())) {
          const d2 = new Date(baseDt.getTime() + 2 * 86400000).toISOString().slice(0, 10);
          const d7 = new Date(baseDt.getTime() + 7 * 86400000).toISOString().slice(0, 10);
          pushEv(d2, 'assign', `Spaced Review (+2d): ${sp.unit_key}`, '');
          pushEv(d7, 'assign', `Spaced Review (+7d): ${sp.unit_key}`, '');
        }
      }
    });
    getPreferenceFilteredTests().forEach((x) => {
      pushEv(x.date, 'test', x.title, x.href || '/study-library/');
    });

    // 3. Matched job closing deadlines & preference-filtered notices
    (state.eligibleJobs || []).forEach((j) => {
      pushEv(j.last_date, 'deadline', (isOr && j.title_or) ? j.title_or : j.title_en, j.href || '/jobs/');
    });
    getPreferenceFilteredNotices().forEach((n) => {
      pushEv(n.date, 'deadline', (isOr && n.title_or) ? n.title_or : n.title, n.href || '/exam-updates/');
    });

    return { eventsByDate, assignDates, testDates, deadlineDates };
  }

  function getCalendarMonthSpec(year, month) {
    const y = Number(year);
    const m = Number(month);
    const firstDow = new Date(Date.UTC(y, m, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return { firstDow, daysInMonth };
  }

  function buildMonthCalendarCells(year, month) {
    const { firstDow, daysInMonth } = getCalendarMonthSpec(year, month);
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push({ empty: true });
    const renderedDays = new Set();
    const seenIso = new Set();
    for (let day = 1; day <= daysInMonth; day++) {
      if (renderedDays.has(day)) continue;
      renderedDays.add(day);
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (seenIso.has(iso)) continue;
      seenIso.add(iso);
      cells.push({ empty: false, day, iso });
    }
    const rem = cells.length % 7;
    if (rem !== 0) {
      for (let t = 0; t < 7 - rem; t++) cells.push({ empty: true });
    }
    return cells;
  }

  function renderCalendar() {
    const card = document.getElementById('lms-calendar-card');
    if (!card) return;
    // v577: Explicitly clear any prior #lms-cal-grid & calendar container before single-pass rebuild (strict CSP, zero duplicate 27-31 rows)
    card.querySelectorAll('#lms-cal-grid').forEach((n) => n.remove());
    card.replaceChildren();
    const year = state.calDate.getFullYear();
    const month = state.calDate.getMonth();
    const todayIso = formatIsoDate(new Date());
    if (!state.selectedDate) state.selectedDate = todayIso;

    const { eventsByDate, assignDates, testDates, deadlineDates } = getMatchedCalendarEvents();
    const lf = state.calLegendFilter || 'all';

    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-cal-head');
    const monthLabel = state.calDate.toLocaleDateString(state.lang === 'or' ? 'or-IN' : (state.lang === 'hi' ? 'hi-IN' : 'en-IN'), { month: 'long', year: 'numeric' });
    head.appendChild(el('div', 'lms-cal-month', monthLabel));

    const nav = el('div', 'lms-cal-nav');
    const icsBtn = el('button', 'lms-btn lms-btn--sm lms-cal-today-btn lms-v572-cal-ics-btn', '⬇ .ics');
    icsBtn.type = 'button';
    icsBtn.title = 'Export matched exams, deadlines & stages as .ics calendar file';
    icsBtn.setAttribute('aria-label', 'Export .ics Calendar');
    icsBtn.addEventListener('click', exportSmartCalendarIcs);
    const todayBtn = el('button', 'lms-btn lms-btn--sm lms-cal-today-btn', 'Today');
    todayBtn.type = 'button';
    todayBtn.setAttribute('aria-label', 'Jump to Today');
    todayBtn.addEventListener('click', () => {
      state.calDate = new Date();
      state.selectedDate = formatIsoDate(new Date());
      state.calDateUserFiltered = false;
      renderCalendar();
      renderAssignments();
    });
    const prev = el('button', 'lms-cal-nav-btn', '‹');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous month');
    prev.addEventListener('click', () => { state.calDate = new Date(year, month - 1, 1); renderCalendar(); });
    const next = el('button', 'lms-cal-nav-btn', '›');
    next.type = 'button';
    next.setAttribute('aria-label', 'Next month');
    next.addEventListener('click', () => { state.calDate = new Date(year, month + 1, 1); renderCalendar(); });
    nav.append(icsBtn, todayBtn, prev, next);
    head.appendChild(nav);
    frag.appendChild(head);

    const grid = el('div', 'lms-cal-grid');
    grid.id = 'lms-cal-grid';
    grid.replaceChildren();
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d) => grid.appendChild(el('div', 'lms-cal-dow', d)));

    const calCells = buildMonthCalendarCells(year, month);
    const appendedDayIsos = new Set();
    calCells.forEach((cell) => {
      if (cell.empty) {
        grid.appendChild(el('div', 'lms-cal-day is-empty', ''));
        return;
      }
      const iso = cell.iso;
      if (appendedDayIsos.has(iso)) return;
      appendedDayIsos.add(iso);
      const btn = el('button', 'lms-cal-day', String(cell.day));
      btn.type = 'button';
      if (iso === todayIso) btn.classList.add('is-today');
      if (state.selectedDate === iso) btn.classList.add('is-selected');

      const hasDeadlineDot = (lf === 'all' || lf === 'deadline') && deadlineDates.has(iso);
      const hasExamDot = (lf === 'all' || lf === 'test') && testDates.has(iso);
      const hasAssignDot = (lf === 'all' || lf === 'assign') && assignDates.has(iso);
      if (iso >= todayIso && hasDeadlineDot) btn.classList.add('has-deadline');
      if (iso >= todayIso && hasExamDot) btn.classList.add('has-exam');
      if (iso >= todayIso && (hasDeadlineDot || hasExamDot)) {
        const evList = (eventsByDate[iso] || []).map((e) => e.title).filter(Boolean).slice(0, 3);
        if (evList.length) btn.title = `${iso}: ${evList.join(' | ')}`;
      }

      const dots = el('span', 'lms-cal-dots');
      if (hasAssignDot) dots.appendChild(el('span', 'lms-dot lms-dot--assign'));
      if (hasExamDot) dots.appendChild(el('span', 'lms-dot lms-dot--test'));
      if (hasDeadlineDot) dots.appendChild(el('span', 'lms-dot lms-dot--deadline'));
      if (dots.childNodes.length) btn.appendChild(dots);

      btn.addEventListener('click', () => {
        state.selectedDate = iso;
        state.calDateUserFiltered = iso !== todayIso;
        renderCalendar();
        renderAssignments();
      });
      grid.appendChild(btn);
    });
    frag.appendChild(grid);

    // Default Today Agenda / Selected Date Preview (renders immediately without needing a click)
    const activeDate = state.selectedDate || todayIso;
    const rawDayEvents = eventsByDate[activeDate] || [];
    const dayEvents = lf === 'all' ? rawDayEvents : rawDayEvents.filter((e) => e.kind === lf);
    const prevBox = el('div', 'lms-v563-cal-preview');
    const pHead = el('div', 'lms-v563-cal-preview__head');
    const agendaLabel = activeDate === todayIso ? `Today's Agenda (${dayEvents.length})` : `${activeDate} (${dayEvents.length})`;
    pHead.appendChild(el('span', '', agendaLabel));
    if (activeDate !== todayIso || lf !== 'all') {
      const clr = el('button', 'lms-btn lms-btn--sm', 'Reset');
      clr.type = 'button';
      clr.addEventListener('click', () => {
        state.selectedDate = todayIso;
        state.calDateUserFiltered = false;
        state.calLegendFilter = 'all';
        renderCalendar();
        renderAssignments();
      });
      pHead.appendChild(clr);
    }
    prevBox.appendChild(pHead);
    if (!dayEvents.length) {
      // Show next upcoming event hint if today has 0 scheduled items
      const nextUpcomingIso = Object.keys(eventsByDate).sort().find((k) => k >= activeDate && (lf === 'all' ? eventsByDate[k].length : eventsByDate[k].some((e) => e.kind === lf)));
      if (nextUpcomingIso && nextUpcomingIso !== activeDate) {
        const nextRow = el('div', 'lms-row__meta', `Clear day · Next scheduled item on ${nextUpcomingIso}.`);
        prevBox.appendChild(nextRow);
      } else {
        prevBox.appendChild(el('div', 'lms-row__meta', 'Clear schedule — use Focus Timer or Roadmap below.'));
      }
    } else {
      dayEvents.slice(0, 5).forEach((ev) => {
        const row = el('div', 'lms-v563-cal-ev');
        if (ev.href) {
          const a = el('a', '', ev.title);
          a.href = ev.href;
          row.appendChild(a);
        } else {
          row.appendChild(el('span', '', ev.title));
        }
        const badgeCls = ev.kind === 'deadline' ? 'lms-tag lms-tag--warn' : (ev.kind === 'test' ? 'lms-tag lms-tag--info' : 'lms-tag');
        row.appendChild(el('span', badgeCls, ev.kind === 'deadline' ? t('legendDeadline') : (ev.kind === 'test' ? t('legendTest') : t('legendAssign'))));
        prevBox.appendChild(row);
      });
    }
    frag.appendChild(prevBox);

    // Interactive Calendar Legend Filter Buttons (Milestone / Exam / Deadline)
    const legend = el('div', 'lms-cal-legend');
    legend.setAttribute('role', 'group');
    legend.setAttribute('aria-label', 'Filter calendar by event type');
    [
      ['assign', 'lms-dot--assign', `${t('legendAssign')} (${assignDates.size})`],
      ['test', 'lms-dot--test', `${t('legendTest')} (${testDates.size})`],
      ['deadline', 'lms-dot--deadline', `${t('legendDeadline')} (${deadlineDates.size})`]
    ].forEach(([kindKey, cls, lbl]) => {
      const btn = el('button', 'lms-legend-item lms-legend-btn' + (lf === kindKey ? ' is-active' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-pressed', lf === kindKey ? 'true' : 'false');
      btn.appendChild(el('span', `lms-dot ${cls}`));
      btn.appendChild(el('span', '', lbl));
      btn.addEventListener('click', () => {
        state.calLegendFilter = state.calLegendFilter === kindKey ? 'all' : kindKey;
        renderCalendar();
      });
      legend.appendChild(btn);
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
      if (!title || title.length < 3 || /^(\d{4}-\d{2}-\d{2}|-+|n\/a|null|undefined)$/i.test(title)) return;
      const key = title.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        id: String((n && n.id) || ('ntc_' + out.length)),
        title,
        title_or: String((n && n.title_or) || '').trim(),
        date: String((n && n.date) || addDaysIso(1)).slice(0, 10),
        tag: String((n && n.tag) || 'Exam'),
        href: String((n && n.href) || '/exam-updates/')
      });
    });
    return out;
  }

  function getCoursePct(c) {
    if (c && state.courseProgress && state.courseProgress[c.id] !== undefined) {
      return Math.max(0, Math.min(100, Number(state.courseProgress[c.id])));
    }
    return Math.max(0, Math.min(100, Number((c && c.pct) || 0)));
  }

  function setCoursePct(courseId, pct) {
    const val = Math.max(0, Math.min(100, Math.round(Number(pct || 0) / 5) * 5));
    state.courseProgress[courseId] = val;
    safeSetJson(STORAGE_COURSE_PROGRESS, state.courseProgress);
    state.courses.forEach((c) => {
      if (c.id === courseId) {
        c.pct = val;
        c.cls = pctToClass(val);
      }
    });
  }

  function getRightRailChecklistItems() {
    if (Array.isArray(state.rightRailChecklist) && state.rightRailChecklist.length) {
      return state.rightRailChecklist;
    }
    const trackShort = String(
      (state.studentPreferences && (state.studentPreferences.exact_track || state.studentPreferences.exam_track))
      || 'Active Track'
    ).slice(0, 28);
    return [
      { id: 'rr_chk_1', text: `Revise 1 high-yield ${trackShort} chapter`, done: false },
      { id: 'rr_chk_2', text: 'Solve 10 PYQ questions & log mistakes', done: false },
      { id: 'rr_chk_3', text: 'Verify official .gov.in / .ac.in notice deadline', done: false }
    ];
  }

  function renderFocusChecklistCard() {
    const card = document.getElementById('lms-focus-checklist-card');
    if (!card) return;
    const todayIso = formatIsoDate(new Date());
    const todayMins = Number((state.focusMinutesByDate && state.focusMinutesByDate[todayIso]) || 0);
    const goalMins = 120;
    const goalPct = Math.min(100, Math.round((todayMins / goalMins) * 100));
    const items = getRightRailChecklistItems();
    const doneCount = items.filter((it) => Boolean(it.done)).length;

    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-sec-head');
    const title = el('h2', 'lms-sec-title');
    title.appendChild(icoLabel('checkCircle', "Today's Focus Checklist & Study Log", 'lms-svg-ico--emerald'));
    head.appendChild(title);
    head.appendChild(el('span', `lms-tag ${todayMins >= 25 ? 'lms-tag--ok' : 'lms-tag--info'} lms-v564-tabular`, `${todayMins}m`));
    frag.appendChild(head);

    // Compact Study Log Progress + 1-Click Minute Loggers (persisted in localStorage)
    const logBox = el('div', 'lms-v571-study-log');
    const logMeta = el('div', 'lms-v571-study-log__meta');
    logMeta.append(
      el('span', 'lms-row__meta lms-v564-tabular', `Study Log: ${todayMins} / ${goalMins} min`),
      el('span', 'lms-row__meta lms-v564-tabular', `${doneCount}/${items.length} done`)
    );
    const barWrap = el('div', 'lms-progress');
    barWrap.setAttribute('role', 'progressbar');
    barWrap.setAttribute('aria-label', 'Daily focus study log progress');
    barWrap.setAttribute('aria-valuenow', String(goalPct));
    barWrap.setAttribute('aria-valuemin', '0');
    barWrap.setAttribute('aria-valuemax', '100');
    barWrap.appendChild(el('div', `lms-progress__bar ${pctToClass(goalPct)}`));

    const logBtns = el('div', 'lms-v571-log-pills');
    [15, 25, 45].forEach((m) => {
      const b = el('button', 'lms-btn lms-btn--sm lms-v571-log-pill', `+${m}m`);
      b.type = 'button';
      b.title = `Log ${m} minutes of study today`;
      b.addEventListener('click', () => {
        logFocusMinutes(m);
        showUndoToast(`Logged +${m} min to today's study log`, () => {
          state.focusMinutesByDate[todayIso] = Math.max(0, Number(state.focusMinutesByDate[todayIso] || 0) - m);
          savePocketDashboard();
          renderFocusChecklistCard();
          renderPomodoro();
          if (state.view === 'overview') renderCenter();
        });
      });
      logBtns.appendChild(b);
    });
    logBox.append(logMeta, barWrap, logBtns);
    frag.appendChild(logBox);

    // Compact Interactive Focus Checklist
    const ul = el('ul', 'lms-v571-checklist');
    items.slice(0, 6).forEach((item) => {
      const li = el('li', 'lms-v571-chk-item' + (item.done ? ' is-done' : ''));
      const lbl = el('label', 'lms-v571-chk-lbl');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'lms-assign-check';
      chk.checked = Boolean(item.done);
      chk.setAttribute('aria-label', item.text);
      chk.addEventListener('change', () => {
        const current = getRightRailChecklistItems().map((x) => Object.assign({}, x));
        state.rightRailChecklist = current.map((x) => (x.id === item.id ? Object.assign({}, x, { done: chk.checked }) : x));
        savePocketDashboard();
        renderFocusChecklistCard();
      });
      lbl.append(chk, el('span', 'lms-v571-chk-txt', item.text));
      li.appendChild(lbl);

      if (String(item.id || '').startsWith('rr_u_')) {
        const del = el('button', 'lms-v571-chk-del', '×');
        del.type = 'button';
        del.setAttribute('aria-label', `Remove ${item.text}`);
        del.addEventListener('click', () => {
          state.rightRailChecklist = getRightRailChecklistItems().filter((x) => x.id !== item.id);
          savePocketDashboard();
          renderFocusChecklistCard();
        });
        li.appendChild(del);
      }
      ul.appendChild(li);
    });
    frag.appendChild(ul);

    const addForm = el('form', 'lms-v571-chk-form');
    const inp = el('input', 'lms-input lms-v571-chk-input');
    inp.type = 'text';
    inp.maxLength = 90;
    inp.placeholder = '+ Add quick focus task...';
    inp.setAttribute('aria-label', 'Add focus checklist item');
    const addBtn = el('button', 'lms-btn lms-btn--sm', 'Add');
    addBtn.type = 'submit';
    addForm.append(inp, addBtn);
    addForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const txt = inp.value.trim();
      if (!txt) return;
      const base = getRightRailChecklistItems().map((x) => Object.assign({}, x));
      state.rightRailChecklist = base.concat([{ id: `rr_u_${Date.now().toString(36)}`, text: txt, done: false }]).slice(-8);
      savePocketDashboard();
      renderFocusChecklistCard();
    });
    frag.appendChild(addForm);

    card.replaceChildren(frag);
  }

  function renderAssignments() {
    const card = document.getElementById('lms-assignments-card');
    if (!card) return;
    const allItems = getActiveTrackAssignments();
    const doneCnt = allItems.filter((a) => Boolean(a.done)).length;
    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const isHi = state.lang === 'hi' || state.languageMode === 'hi';
    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-sec-head');
    head.appendChild(el('h2', 'lms-sec-title', tModeLabel('assignTitle')));
    const hRight = el('div', 'lms-inline-actions');
    hRight.appendChild(el('span', `lms-tag ${doneCnt === allItems.length && allItems.length ? 'lms-tag--ok' : 'lms-tag--info'}`, `${doneCnt}/${allItems.length}`));
    if (state.calDateUserFiltered && state.selectedDate) {
      const clr = el('button', 'lms-btn lms-btn--sm', t('clearFilter'));
      clr.type = 'button';
      clr.addEventListener('click', () => {
        state.selectedDate = formatIsoDate(new Date());
        state.calDateUserFiltered = false;
        renderCalendar();
        renderAssignments();
      });
      hRight.appendChild(clr);
    }
    head.appendChild(hRight);
    frag.appendChild(head);

    const dateFiltered = (state.calDateUserFiltered && state.selectedDate)
      ? allItems.filter((a) => a.due === state.selectedDate)
      : allItems;
    const items = dateFiltered.length ? dateFiltered : allItems;
    if (state.calDateUserFiltered && state.selectedDate && !dateFiltered.length && allItems.length) {
      frag.appendChild(el('div', 'lms-row__meta', `No milestones due ${state.selectedDate} — showing all upcoming:`));
    }
    if (!items.length) {
      frag.appendChild(el('div', 'lms-empty', t('noResults')));
    } else {
      const ul = el('ul', 'lms-assign-list');
      items.forEach((a, idx) => {
        const displayTitle = cleanDisplayBlueprintText((isOr && a.title_or) ? a.title_or : ((isHi && a.title_hi) ? a.title_hi : a.title));
        const li = el('li', `lms-assign-item${a.done ? ' is-done' : ''}`);
        li.appendChild(el('span', 'lms-assign-num', `${idx + 1}.`));
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'lms-assign-check';
        chk.checked = Boolean(a.done);
        chk.setAttribute('aria-label', displayTitle);
        chk.addEventListener('change', () => {
          const nextState = chk.checked;
          toggleTrackAssignment(a.id, nextState);
          showUndoToast(nextState ? 'Milestone marked complete' : 'Milestone reopened', () => toggleTrackAssignment(a.id, !nextState));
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

  function renderRightRailExtras() {
    const rail = document.getElementById('lms-right-rail');
    if (!rail) return;
    // v579: Keep #lms-right-rail balanced to the 3 core focus widgets only (Pomodoro, Smart Calendar, Today's Focus Checklist).
    // Remove any legacy/redundant bottom right-rail cards so height stays aligned with shorter center views like Messages & Requests.
    ['lms-assignments-card', 'lms-right-eligibility-card', 'lms-right-notices-card'].forEach((staleId) => {
      const node = document.getElementById(staleId);
      if (node && node.parentNode === rail) node.remove();
    });
  }

  function logFocusMinutes(mins) {
    const m = Math.max(1, Math.min(180, Math.round(Number(mins || 0))));
    const today = formatIsoDate(new Date());
    state.focusMinutesByDate[today] = Number(state.focusMinutesByDate[today] || 0) + m;
    savePocketDashboard();
    renderFocusChecklistCard();
    renderPomodoro();
    if (state.view === 'overview') renderCenter();
  }

  function startPomodoroSprint(minutes, taskLabel, isBreak = false) {
    if (state.pomoTimerId) {
      clearInterval(state.pomoTimerId);
      state.pomoTimerId = null;
    }
    state.pomoIsBreak = Boolean(isBreak);
    state.pomoMinutes = Math.max(1, Number(minutes || 25));
    state.pomoRemainingSec = state.pomoMinutes * 60;
    state.pomoTaskLabel = taskLabel ? String(taskLabel).slice(0, 60) : '';
    state.pomoRunning = true;
    syncDocumentTitleWithPomo();
    state.pomoTimerId = setInterval(() => {
      state.pomoRemainingSec -= 1;
      if (state.pomoRemainingSec <= 0) {
        clearInterval(state.pomoTimerId);
        state.pomoTimerId = null;
        state.pomoRunning = false;
        playPomodoroChime();
        if (!state.pomoIsBreak) {
          logFocusMinutes(state.pomoMinutes);
          // Automatically queue optional 5m Short Break mode after focus sprint
          state.pomoIsBreak = true;
          state.pomoMinutes = 5;
          state.pomoRemainingSec = 5 * 60;
          showUndoToast('Sprint logged! Optional 5m Short Break is ready.');
        } else {
          state.pomoIsBreak = false;
          state.pomoMinutes = 25;
          state.pomoRemainingSec = 25 * 60;
          showUndoToast('Short break complete! Ready for next 25m sprint.');
        }
        syncDocumentTitleWithPomo();
        renderPomodoro();
        return;
      }
      syncDocumentTitleWithPomo();
      const rd = document.getElementById('lms-pomo-readout');
      if (rd) rd.textContent = fmtMmSs(state.pomoRemainingSec);
      const stripTimer = document.getElementById('lms-focus-strip-timer');
      if (stripTimer) stripTimer.textContent = fmtMmSs(state.pomoRemainingSec);
      const ringEl = document.getElementById('lms-pomo-ring-fill');
      if (ringEl) {
        const totalSec = Math.max(60, state.pomoMinutes * 60);
        const ratio = Math.max(0, Math.min(1, state.pomoRemainingSec / totalSec));
        const circ = 2 * Math.PI * 32;
        ringEl.setAttribute('stroke-dashoffset', (circ * (1 - ratio)).toFixed(1));
      }
    }, 1000);
    renderPomodoro();
    const pomoCard = document.getElementById('lms-pomodoro-card');
    if (pomoCard && taskLabel && window.innerWidth < 1180) {
      pomoCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function renderPomodoro() {
    const card = document.getElementById('lms-pomodoro-card');
    if (!card) return;
    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const isHi = state.lang === 'hi' || state.languageMode === 'hi';
    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-sec-head');
    const titleStr = state.pomoIsBreak
      ? 'Short Break (5m)'
      : (isOr ? 'ଫୋକସ୍ ଟାଇମର୍' : (isHi ? 'फोकस टाइमर' : 'Pomodoro Focus Timer'));
    const h2 = el('h2', 'lms-sec-title');
    h2.appendChild(icoLabel(state.pomoIsBreak ? 'coffee' : 'clock', titleStr, state.pomoIsBreak ? 'lms-svg-ico--amber' : 'lms-svg-ico--emerald'));
    head.appendChild(h2);
    const todayMins = Number(state.focusMinutesByDate[formatIsoDate(new Date())] || 0);
    head.appendChild(el('span', 'lms-tag lms-tag--ok lms-v564-tabular', `${todayMins}m today`));
    frag.appendChild(head);

    const box = el('div', 'lms-v564-pomo-box');
    if (state.pomoTaskLabel) {
      box.appendChild(el('div', 'lms-row__meta lms-v565-pomo-task', `Focus: ${state.pomoTaskLabel}`));
    }
    const totalSec = Math.max(60, state.pomoMinutes * 60);
    const ratio = Math.max(0, Math.min(1, state.pomoRemainingSec / totalSec));
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 80 80');
    svg.setAttribute('class', 'lms-v564-svg-ring');
    svg.setAttribute('aria-hidden', 'true');
    const cTrack = document.createElementNS(SVG_NS, 'circle');
    cTrack.setAttribute('cx', '40'); cTrack.setAttribute('cy', '40'); cTrack.setAttribute('r', '32');
    cTrack.setAttribute('class', 'lms-v564-ring-track');
    const cFill = document.createElementNS(SVG_NS, 'circle');
    cFill.id = 'lms-pomo-ring-fill';
    cFill.setAttribute('cx', '40'); cFill.setAttribute('cy', '40'); cFill.setAttribute('r', '32');
    cFill.setAttribute('class', state.pomoIsBreak ? 'lms-v564-ring-fill lms-v564-ring-fill--break' : 'lms-v564-ring-fill');
    const circ = 2 * Math.PI * 32;
    cFill.setAttribute('stroke-dasharray', circ.toFixed(1));
    cFill.setAttribute('stroke-dashoffset', (circ * (1 - ratio)).toFixed(1));
    svg.append(cTrack, cFill);
    box.appendChild(svg);

    const timeEl = el('div', 'lms-v564-pomo-time', fmtMmSs(state.pomoRemainingSec));
    timeEl.id = 'lms-pomo-readout';
    box.appendChild(timeEl);

    const presetsRow = el('div', 'lms-inline-actions');
    [25, 45, 15].forEach((m) => {
      const b = el('button', 'lms-strip-pill' + (!state.pomoIsBreak && state.pomoMinutes === m ? ' is-active' : ''), `${m}m`);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (state.pomoTimerId) { clearInterval(state.pomoTimerId); state.pomoTimerId = null; }
        state.pomoRunning = false;
        state.pomoIsBreak = false;
        state.pomoMinutes = m;
        state.pomoRemainingSec = m * 60;
        syncDocumentTitleWithPomo();
        renderPomodoro();
      });
      presetsRow.appendChild(b);
    });
    const breakBtn = el('button', 'lms-strip-pill' + (state.pomoIsBreak ? ' is-active' : ''));
    setBtnIcoText(breakBtn, 'coffee', '5m Break', 'lms-svg-ico--sm');
    breakBtn.type = 'button';
    breakBtn.addEventListener('click', () => {
      if (state.pomoTimerId) { clearInterval(state.pomoTimerId); state.pomoTimerId = null; }
      state.pomoRunning = false;
      state.pomoIsBreak = true;
      state.pomoMinutes = 5;
      state.pomoRemainingSec = 5 * 60;
      syncDocumentTitleWithPomo();
      renderPomodoro();
    });
    presetsRow.appendChild(breakBtn);
    box.appendChild(presetsRow);

    const ctrlRow = el('div', 'lms-inline-actions');
    const startBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(startBtn, state.pomoRunning ? 'pause' : 'play', state.pomoRunning ? 'Pause' : 'Start', 'lms-svg-ico--sm');
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => {
      if (state.pomoRunning) {
        if (state.pomoTimerId) { clearInterval(state.pomoTimerId); state.pomoTimerId = null; }
        state.pomoRunning = false;
        syncDocumentTitleWithPomo();
        renderPomodoro();
        return;
      }
      startPomodoroSprint(state.pomoMinutes, state.pomoTaskLabel, state.pomoIsBreak);
    });
    const resetBtn = el('button', 'lms-btn lms-btn--sm');
    setBtnIcoText(resetBtn, 'refresh', 'Reset', 'lms-svg-ico--sm');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      if (state.pomoTimerId) { clearInterval(state.pomoTimerId); state.pomoTimerId = null; }
      state.pomoRunning = false;
      state.pomoTaskLabel = '';
      state.activeFocusSession = null;
      state.pomoRemainingSec = state.pomoMinutes * 60;
      syncDocumentTitleWithPomo();
      renderPomodoro();
      renderCenter();
    });
    const soundBtn = el('button', 'lms-btn lms-btn--sm');
    setBtnIcoText(soundBtn, state.pomoSoundEnabled ? 'volumeOn' : 'volumeOff', state.pomoSoundEnabled ? 'Sound' : 'Muted', 'lms-svg-ico--sm');
    soundBtn.type = 'button';
    soundBtn.setAttribute('aria-pressed', state.pomoSoundEnabled ? 'true' : 'false');
    soundBtn.title = 'Toggle gentle Web Audio completion chime (muted by default)';
    soundBtn.addEventListener('click', () => {
      state.pomoSoundEnabled = !state.pomoSoundEnabled;
      if (state.pomoSoundEnabled) playPomodoroChime();
      renderPomodoro();
    });
    ctrlRow.append(startBtn, resetBtn, soundBtn);
    box.appendChild(ctrlRow);

    // Log Offline Study quick strip (15m / 30m / 60m)
    const offRow = el('div', 'lms-v565-offline-log');
    offRow.appendChild(el('span', 'lms-row__meta', 'Log Offline Study:'));
    [15, 30, 60].forEach((m) => {
      const lb = el('button', 'lms-btn lms-btn--sm', `+${m}m`);
      lb.type = 'button';
      lb.addEventListener('click', () => {
        logFocusMinutes(m);
        renderPomodoro();
        showUndoToast(`Logged +${m}m offline study`, () => {
          const today = formatIsoDate(new Date());
          state.focusMinutesByDate[today] = Math.max(0, Number(state.focusMinutesByDate[today] || 0) - m);
          savePocketDashboard();
          renderPomodoro();
          if (state.view === 'overview') renderCenter();
        });
      });
      offRow.appendChild(lb);
    });
    box.appendChild(offRow);
    frag.appendChild(box);
    card.replaceChildren(frag);
  }

  function syncPrintBlueprintHeader() {
    const hdr = document.getElementById('lms-print-blueprint-header');
    const sub = document.getElementById('lms-print-blueprint-sub');
    if (hdr && !hdr.querySelector('.cso-brand-mark')) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'cso-brand-mark');
      svg.setAttribute('viewBox', '0 0 64 64');
      svg.setAttribute('width', '32');
      svg.setAttribute('height', '32');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('aria-hidden', 'true');
      [
        ['path', { 'class': 'cso-brand-stroke', d: 'M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z', 'stroke-width': '4.2', 'stroke-linejoin': 'round' }],
        ['path', { 'class': 'cso-brand-stroke', d: 'M32 10V13.5M32 47.5V52M14 30.5H17.5M46.5 30.5H50', 'stroke-width': '2.4', 'stroke-linecap': 'round' }],
        ['path', { 'class': 'cso-brand-stroke', d: 'M36 18.5A11 11 0 0 0 25 29.5', 'stroke-width': '4', 'stroke-linecap': 'round' }],
        ['path', { 'class': 'cso-brand-stroke', d: 'M28 42.5A11 11 0 0 0 39 31.5', 'stroke-width': '4', 'stroke-linecap': 'round' }],
        ['circle', { 'class': 'cso-brand-beacon', cx: '32', cy: '30.5', r: '3.2' }]
      ].forEach(([tag, attrs]) => {
        const n = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        svg.appendChild(n);
      });
      hdr.insertBefore(svg, hdr.firstChild);
    }
    if (sub) {
      const p = state.studentPreferences || {};
      const exams = safeJsonArray(p.target_exams_json, []);
      const track = dedupeTrackLabel([p.exact_track, ...exams, p.exam_track].filter(Boolean)) || 'Selected Track';
      const dist = state.homeDistrict || p.home_district || 'Odisha';
      const cat = p.category || (state.ageProfile && state.ageProfile.category) || 'UR';
      sub.textContent = `${track} · ${cat} · ${dist} · Generated ${getTodayIstIso()} · csodisha.com`;
    }
  }

  function renderAllSurfaces() {
    syncLangUI();
    renderLeftSidebar();
    updateBadges();
    renderAccountPopover();
    renderPomodoro();
    renderCalendar();
    renderFocusChecklistCard();
    renderAssignments();
    renderRightRailExtras();
    syncPrintBlueprintHeader();
    renderCenter();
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

  const V561_DISTRICTS = [
    'Angul', 'Balangir', 'Balasore', 'Bargarh', 'Bhadrak', 'Boudh', 'Cuttack', 'Deogarh',
    'Dhenkanal', 'Gajapati', 'Ganjam', 'Jagatsinghpur', 'Jajpur', 'Jharsuguda', 'Kalahandi',
    'Kandhamal', 'Kendrapara', 'Kendujhar', 'Khordha', 'Koraput', 'Malkangiri', 'Mayurbhanj',
    'Nabarangpur', 'Nayagarh', 'Nuapada', 'Puri', 'Rayagada', 'Sambalpur', 'Subarnapur', 'Sundargarh'
  ];
  const V562_STATES_UTS = [
    'Odisha',
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
    'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
    'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
    'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
  ];
  const V562_QUALS = ['10th', '+2', 'ITI / Diploma', 'Graduation', 'B.Ed / ITEP', 'PG / PhD'];
  const V562_STAGES = ['School', 'College/UG', 'Fresh Graduate', 'Full-Time Aspirant', 'Working Professional', 'Career Switcher'];
  const V562_CATEGORIES = ['UR', 'SEBC', 'OBC', 'SC', 'ST', 'EWS', 'PwBD', 'Women', 'Ex-Serviceman'];
  const V562_TRACKS = [
    'OPSC OAS / State Civil',
    'OSSC CGLRE / Departmental',
    'OSSSC RI / ARI / Amin / Forest',
    'Odisha Police / Constable / SI',
    'OTET / OSSTET / OAVS / LTR',
    'SSC CGL / CHSL / MTS',
    'RRB NTPC / ALP / Group D',
    'IBPS / SBI Banking',
    'UPSC / Central Govt',
    'ITI / Technical / Apprenticeship',
    'College / State Scholarships'
  ];
  const V562_SUBJECT_GROUPS = [
    {
      domain: 'Odisha & State Exams',
      items: ['Odisha GK & History', 'Odia Grammar', 'Odisha Geography & Polity', 'Odisha Current Affairs', 'OSSSC Revenue & Forestry', 'Odisha Schemes & Governance']
    },
    {
      domain: 'General Competition',
      items: ['Quantitative Aptitude', 'Logical Reasoning & DI', 'English Grammar & Comprehension', 'Indian Polity & Economy', 'General Science', 'Static GK & Current Affairs']
    },
    {
      domain: 'Academic & Teaching Streams',
      items: ['Child Development & Pedagogy', 'NEP 2020 & School Education', 'Mathematics (Class 6–12)', 'Physics / Chemistry / Biology', 'History / Geography / Civics', 'Commerce & Accountancy']
    },
    {
      domain: 'Technical / Coding / Vocational',
      items: ['Computer & IT Awareness', 'Programming (C / Python / Java)', 'DBMS & Computer Networks', 'Web & Cloud Fundamentals', 'Electrical / Mechanical / Civil Trade', 'Digital Office & Odia Typing']
    }
  ];
  const V562_LANG_MODES = [
    ['bilingual', 'EN + ଓଡ଼ିଆ (Bilingual)'],
    ['en', 'English Only'],
    ['or', 'ଓଡ଼ିଆ First'],
    ['bilingual_hi', 'EN + हिन्दी (Bilingual)'],
    ['hi', 'हिन्दी Only']
  ];
  const V562_LEARNING_STYLES = [
    ['concept', 'Concept Notes First'],
    ['mcq', 'Practice MCQs First'],
    ['beginner', 'Beginner Step-by-Step'],
    ['revision', 'Fast Revision Mode'],
    ['balanced', 'Balanced Mix']
  ];
  const V562_STUDY_SLOTS = [
    ['morning', 'Morning (5 AM – 11 AM)'],
    ['afternoon', 'Afternoon (12 PM – 5 PM)'],
    ['night', 'Night (6 PM – 11 PM)']
  ];
  const V562_DEFAULT_DOCS = [
    { doc_key: 'otr_profile', label_en: 'OPSC / OSSC / OSSSC OTR Profile Verified', label_or: 'OPSC / OSSC / OSSSC OTR ପ୍ରୋଫାଇଲ୍ ଯାଞ୍ଚ', checked: false },
    { doc_key: 'photo_sig', label_en: 'Passport Photo & Signature Scan (20–50 KB JPG)', label_or: 'ପାସପୋର୍ଟ ଫଟୋ ଓ ଦସ୍ତଖତ ସ୍କାନ୍ (20–50 KB)', checked: false },
    { doc_key: 'aadhaar_mobile', label_en: 'Aadhaar Linked with Active Mobile & Email', label_or: 'ଆଧାର ସହିତ ମୋବାଇଲ୍ ନମ୍ବର ଓ ଇମେଲ୍ ଲିଙ୍କ୍', checked: false },
    { doc_key: 'edu_certificates', label_en: '10th / +2 / Graduation Marksheets & Certificates', label_or: '୧୦ମ / +୨ / ସ୍ନାତକ ମାର୍କସିଟ୍ ଓ ସାର୍ଟିଫିକେଟ୍', checked: false },
    { doc_key: 'resident_cert', label_en: 'Odisha Resident / Domicile Certificate (e-District)', label_or: 'ଓଡ଼ିଶା ସ୍ଥାୟୀ ବାସିନ୍ଦା ପ୍ରମାଣପତ୍ର (e-District)', checked: false },
    { doc_key: 'caste_category_cert', label_en: 'Valid Category Certificate (SEBC / OBC / SC / ST / EWS / PwBD)', label_or: 'ବୈଧ ଜାତି / SEBC / EWS / PwBD ପ୍ରମାଣପତ୍ର', checked: false },
    { doc_key: 'odia_pass_proof', label_en: 'Odia Language Pass Proof (Class 7 / 10 Standard)', label_or: 'ଓଡ଼ିଆ ଭାଷା ଉତ୍ତୀର୍ଣ୍ଣ ପ୍ରମାଣପତ୍ର (୭ମ / ୧୦ମ)', checked: false },
    { doc_key: 'bank_dbt_npci', label_en: 'NPCI / Aadhaar-Seeded Bank Account (Scholarships & DBT)', label_or: 'NPCI / ଆଧାର ଲିଙ୍କ୍ ବ୍ୟାଙ୍କ ଆକାଉଣ୍ଟ (ଛାତ୍ରବୃତ୍ତି)', checked: false }
  ];
  const V578_TEACHING_EXTRA_DOCS = [
    { doc_key: 'tet_pass_cert', label_en: 'OTET / OSSTET / CTET Pass Certificate & Marksheet', label_or: 'OTET / OSSTET / CTET ଉତ୍ତୀର୍ଣ୍ଣ ପ୍ରମାଣପତ୍ର ଓ ମାର୍କସିଟ୍', checked: false },
    { doc_key: 'bed_ncte_proof', label_en: 'B.Ed / D.El.Ed / ITEP Degree & NCTE Recognition Proof', label_or: 'B.Ed / D.El.Ed / ITEP ଡିଗ୍ରୀ ଓ NCTE ସ୍ୱୀକୃତି ପ୍ରମାଣ', checked: false },
    { doc_key: 'emp_exchange_card', label_en: 'Odisha Employment Exchange Registration Card (Active)', label_or: 'ଓଡ଼ିଶା ନିଯୁକ୍ତି ବିନିମୟ ପଞ୍ଜୀକରଣ କାର୍ଡ (ସକ୍ରିୟ)', checked: false }
  ];

  const V578_DOC_UTILITY_LINKS = {
    photo_sig: { href: '/utilities/photo-resizer', label: 'Resize 20–50 KB →' },
    resident_cert: { href: '/utilities/edistrict-certificate-helper', label: 'e-District Guide →' },
    caste_category_cert: { href: '/utilities/edistrict-certificate-helper', label: 'e-District Guide →' },
    otr_profile: { href: '/utilities/otr-document-checklist', label: 'OTR Checklist →' },
    bank_dbt_npci: { href: '/utilities/dbt-ifsc-lookup', label: 'DBT / IFSC Check →' }
  };

  function getCheckableDvDocuments() {
    const localChecks = safeGetJson(STORAGE_DV_CHECKS, {}) || {};
    const baseSrc = (Array.isArray(state.docChecklist) && state.docChecklist.length)
      ? state.docChecklist
      : V562_DEFAULT_DOCS;
    const out = [];
    const seen = new Set();
    const pushDoc = (raw) => {
      if (!raw || !raw.doc_key) return;
      const key = String(raw.doc_key);
      if (seen.has(key)) return;
      seen.add(key);
      const localHas = Object.prototype.hasOwnProperty.call(localChecks, key);
      const checked = localHas ? Boolean(localChecks[key]) : Boolean(raw.checked);
      const util = V578_DOC_UTILITY_LINKS[key] || null;
      out.push({
        doc_key: key,
        label_en: String(raw.label_en || key),
        label_or: String(raw.label_or || raw.label_en || key),
        checked,
        utilHref: util ? util.href : '',
        utilLabel: util ? util.label : ''
      });
    };
    baseSrc.forEach(pushDoc);
    if (isTeachingTrackActive()) {
      V578_TEACHING_EXTRA_DOCS.forEach(pushDoc);
    }
    return out;
  }

  function computeCertificateValidity(certType, issueDateRaw, nowRef) {
    const raw = String(issueDateRaw || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return { ok: false, state: 'empty', expiryIso: '', daysRemaining: 0, message: 'Select your certificate issue date to check exact expiry and DV validity.' };
    }
    const iss = new Date(raw + 'T00:00:00Z');
    if (Number.isNaN(iss.getTime())) {
      return { ok: false, state: 'empty', expiryIso: '', daysRemaining: 0, message: 'Enter a valid certificate issue date.' };
    }
    const now = nowRef instanceof Date ? nowRef : new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    let expDate;
    let ruleLabel = '';

    if (certType === 'sebc_ncl') {
      expDate = new Date(Date.UTC(iss.getUTCFullYear() + 3, iss.getUTCMonth(), iss.getUTCDate()));
      ruleLabel = 'Odisha SEBC / NCL (3-Year Rule)';
    } else if (certType === 'emp_exchange') {
      expDate = new Date(Date.UTC(iss.getUTCFullYear() + 3, iss.getUTCMonth(), iss.getUTCDate()));
      ruleLabel = 'Odisha Employment Exchange (3-Year Renewal Rule)';
    } else if (certType === 'ews') {
      // Financial Year Apr 1 – Mar 31: issued Apr-Dec Y => valid through Mar 31 (Y+1); Jan-Mar Y => valid through Mar 31 Y
      const fyEndYear = iss.getUTCMonth() >= 3 ? iss.getUTCFullYear() + 1 : iss.getUTCFullYear();
      expDate = new Date(Date.UTC(fyEndYear, 2, 31));
      ruleLabel = `Odisha / Central EWS (FY ${fyEndYear - 1}–${String(fyEndYear).slice(-2)} · Apr 1 – Mar 31)`;
    } else {
      // Central OBC-NCL (Financial Year Apr 1 – Mar 31)
      const fyEndYear = iss.getUTCMonth() >= 3 ? iss.getUTCFullYear() + 1 : iss.getUTCFullYear();
      expDate = new Date(Date.UTC(fyEndYear, 2, 31));
      ruleLabel = `Central OBC-NCL (FY ${fyEndYear - 1}–${String(fyEndYear).slice(-2)} · Apr 1 – Mar 31)`;
    }

    const expiryIso = expDate.toISOString().slice(0, 10);
    const daysRemaining = Math.ceil((expDate.getTime() - todayUtc.getTime()) / 86400000);
    if (daysRemaining < 0) {
      return {
        ok: true,
        valid: false,
        state: 'expired',
        expiryIso,
        daysRemaining,
        ruleLabel,
        message: `Expired ${Math.abs(daysRemaining)} days ago on ${expiryIso} (${ruleLabel}). Renew before DV / application closing date.`
      };
    }
    if (daysRemaining <= 60) {
      return {
        ok: true,
        valid: true,
        state: 'expiring_soon',
        expiryIso,
        daysRemaining,
        ruleLabel,
        message: `Valid until ${expiryIso} · ${daysRemaining} days remaining (${ruleLabel}) — renew early to avoid DV cutoff issues.`
      };
    }
    return {
      ok: true,
      valid: true,
      state: 'valid',
      expiryIso,
      daysRemaining,
      ruleLabel,
      message: `Valid until ${expiryIso} · ${daysRemaining} days remaining (${ruleLabel}). Verify commission-specific cutoff date in official PDF.`
    };
  }

  const V562_PULSE_BANK = {
    odisha: [
      { q: 'How many districts and CD blocks are in Odisha?', opts: ['28 / 300', '30 / 314', '32 / 314', '30 / 284'], ans: 1 },
      { q: 'Which river feeds the Hirakud Dam in Odisha?', opts: ['Baitarani', 'Brahmani', 'Mahanadi', 'Subarnarekha'], ans: 2 },
      { q: 'Utkal Divas is celebrated every year on:', opts: ['1 April', '15 August', '26 January', '23 March'], ans: 0 }
    ],
    quant: [
      { q: '25% of 240 equals:', opts: ['48', '54', '60', '72'], ans: 2 },
      { q: 'Speed of 72 km/h in m/s is:', opts: ['15 m/s', '18 m/s', '20 m/s', '24 m/s'], ans: 2 },
      { q: 'Simple Interest on ₹2,000 at 10% for 2 years:', opts: ['₹200', '₹300', '₹400', '₹500'], ans: 2 }
    ],
    tech: [
      { q: 'Which SQL command retrieves rows from a table?', opts: ['INSERT', 'SELECT', 'UPDATE', 'DROP'], ans: 1 },
      { q: 'Which OSI layer handles IP routing?', opts: ['Physical', 'Data Link', 'Network', 'Application'], ans: 2 },
      { q: 'HTTPS encrypts HTTP traffic using:', opts: ['FTP', 'TLS / SSL', 'SMTP', 'DNS'], ans: 1 }
    ],
    pedagogy: [
      { q: 'NEP 2020 school curricular structure is:', opts: ['10+2', '5+3+3+4', '6+3+3+2', '5+4+3'], ans: 1 },
      { q: 'Zone of Proximal Development (ZPD) was proposed by:', opts: ['Piaget', 'Vygotsky', 'Skinner', 'Pavlov'], ans: 1 },
      { q: 'RTE Act 2009 covers free schooling for age group:', opts: ['3–12 yrs', '6–14 yrs', '5–15 yrs', '6–18 yrs'], ans: 1 }
    ]
  };

  function safeJsonArray(raw, fallback) {
    if (Array.isArray(raw)) return raw;
    try {
      const p = JSON.parse(String(raw || '[]'));
      return Array.isArray(p) ? p : (fallback || []);
    } catch {
      return fallback || [];
    }
  }

  function pickPulseQuestionsForSubjects(subjects) {
    const joined = (Array.isArray(subjects) ? subjects.join(' ') : '').toLowerCase();
    if (/pedagog|teach|nep|child|otet|osstet/.test(joined)) return V562_PULSE_BANK.pedagogy;
    if (/prog|cod|dbms|web|comp|trade|iti|tech/.test(joined)) return V562_PULSE_BANK.tech;
    if (/quant|math|aptitude|reason/.test(joined)) return V562_PULSE_BANK.quant;
    return V562_PULSE_BANK.odisha;
  }

  // Rural Odisha Offline Pocket Dashboard (localStorage mirror + offline mutation queue)
  function savePocketDashboard() {
    safeSetJson(STORAGE_POCKET, {
      savedAt: new Date().toISOString(),
      languageMode: state.languageMode,
      workspaceMode: state.workspaceMode,
      strictMatchOnly: state.strictMatchOnly,
      studentPreferences: state.studentPreferences,
      blueprint: state.blueprint,
      ageProfile: state.ageProfile,
      minorSafeMode: state.minorSafeMode,
      stateUt: state.stateUt,
      homeDistrict: state.homeDistrict,
      neighboringDistricts: state.neighboringDistricts,
      eligibleJobs: state.eligibleJobs,
      nearMatchJobs: state.nearMatchJobs,
      recentlyClosedJobs: state.recentlyClosedJobs,
      districtRadar: state.districtRadar,
      careerBridge: state.careerBridge,
      docChecklist: state.docChecklist,
      presets: state.presets,
      recentQuizAttempts: state.recentQuizAttempts,
      closingSoon72hCount: state.closingSoon72hCount,
      eligibilityWindow: state.eligibilityWindow,
      trackAssignments: state.trackAssignments,
      syllabusProgress: state.syllabusProgress,
      mistakeLog: state.mistakeLog,
      applications: state.applications,
      curatedReferences: state.curatedReferences,
      pinnedRefs: state.pinnedRefs,
      trackDossier: state.trackDossier,
      focusMinutesByDate: state.focusMinutesByDate,
      rightRailChecklist: state.rightRailChecklist,
      syllabusStream: state.syllabusStream,
      syllabusTargetWindow: state.syllabusTargetWindow,
      syllabusCustomExam: state.syllabusCustomExam,
      aiSyllabus: state.aiSyllabus,
      aiSyllabusHash: state.aiSyllabusHash,
      customRoadmapGoals: state.customRoadmapGoals,
      deferredRoadmapByDate: state.deferredRoadmapByDate,
      roadmapRegeneratedDate: state.roadmapRegeneratedDate,
      focusScratchpadNotes: state.focusScratchpadNotes,
      readinessScore: state.readinessScore,
      decodedCache: state.decodedCache,
      offlineQueue: state.offlineQueue
    });
  }

  function hydratePocketDashboard() {
    const pocket = safeGetJson(STORAGE_POCKET, null) || safeGetJson(STORAGE_POCKET_LEGACY, null) || safeGetJson('cso_pocket_dashboard_v566', null) || safeGetJson('cso_pocket_dashboard_v565', null) || safeGetJson('cso_pocket_dashboard_v564', null);
    if (!pocket || typeof pocket !== 'object') return;
    if (pocket.languageMode) state.languageMode = pocket.languageMode;
    if (pocket.workspaceMode && ['study', 'balanced', 'application', 'career_discovery'].includes(pocket.workspaceMode)) {
      state.workspaceMode = pocket.workspaceMode;
    }
    if (pocket.strictMatchOnly !== undefined) state.strictMatchOnly = Boolean(pocket.strictMatchOnly);
    if (pocket.studentPreferences) state.studentPreferences = pocket.studentPreferences;
    if (pocket.blueprint) state.blueprint = pocket.blueprint;
    if (pocket.ageProfile) state.ageProfile = pocket.ageProfile;
    if (pocket.minorSafeMode !== undefined) state.minorSafeMode = Boolean(pocket.minorSafeMode);
    if (pocket.stateUt) state.stateUt = pocket.stateUt;
    if (pocket.homeDistrict) state.homeDistrict = pocket.homeDistrict;
    if (Array.isArray(pocket.neighboringDistricts)) state.neighboringDistricts = pocket.neighboringDistricts;
    if (Array.isArray(pocket.eligibleJobs)) state.eligibleJobs = pocket.eligibleJobs;
    if (Array.isArray(pocket.nearMatchJobs)) state.nearMatchJobs = pocket.nearMatchJobs;
    if (Array.isArray(pocket.recentlyClosedJobs)) state.recentlyClosedJobs = pocket.recentlyClosedJobs;
    if (Array.isArray(pocket.districtRadar)) state.districtRadar = pocket.districtRadar;
    if (Array.isArray(pocket.careerBridge)) state.careerBridge = pocket.careerBridge;
    if (Array.isArray(pocket.docChecklist) && pocket.docChecklist.length) state.docChecklist = pocket.docChecklist;
    if (Array.isArray(pocket.presets)) state.presets = pocket.presets;
    if (Array.isArray(pocket.recentQuizAttempts)) state.recentQuizAttempts = pocket.recentQuizAttempts;
    if (pocket.closingSoon72hCount !== undefined) state.closingSoon72hCount = Number(pocket.closingSoon72hCount || 0);
    if (pocket.eligibilityWindow) state.eligibilityWindow = pocket.eligibilityWindow;
    if (Array.isArray(pocket.trackAssignments) && pocket.trackAssignments.length) state.trackAssignments = pocket.trackAssignments;
    if (Array.isArray(pocket.syllabusProgress)) state.syllabusProgress = pocket.syllabusProgress;
    if (Array.isArray(pocket.mistakeLog)) state.mistakeLog = pocket.mistakeLog;
    if (Array.isArray(pocket.applications)) state.applications = pocket.applications;
    if (Array.isArray(pocket.curatedReferences)) state.curatedReferences = pocket.curatedReferences;
    if (Array.isArray(pocket.pinnedRefs)) state.pinnedRefs = pocket.pinnedRefs;
    if (pocket.trackDossier) state.trackDossier = pocket.trackDossier;
    if (pocket.focusMinutesByDate && typeof pocket.focusMinutesByDate === 'object') state.focusMinutesByDate = pocket.focusMinutesByDate;
    if (Array.isArray(pocket.rightRailChecklist)) state.rightRailChecklist = pocket.rightRailChecklist;
    if (typeof pocket.syllabusStream === 'string' && pocket.syllabusStream) state.syllabusStream = pocket.syllabusStream;
    if (typeof pocket.syllabusTargetWindow === 'string' && pocket.syllabusTargetWindow) state.syllabusTargetWindow = pocket.syllabusTargetWindow;
    if (typeof pocket.syllabusCustomExam === 'string') state.syllabusCustomExam = pocket.syllabusCustomExam;
    if (pocket.aiSyllabus && typeof pocket.aiSyllabus === 'object') state.aiSyllabus = pocket.aiSyllabus;
    if (typeof pocket.aiSyllabusHash === 'string') state.aiSyllabusHash = pocket.aiSyllabusHash;
    if (Array.isArray(pocket.customRoadmapGoals)) state.customRoadmapGoals = pocket.customRoadmapGoals;
    if (pocket.deferredRoadmapByDate && typeof pocket.deferredRoadmapByDate === 'object') state.deferredRoadmapByDate = pocket.deferredRoadmapByDate;
    if (typeof pocket.roadmapRegeneratedDate === 'string') state.roadmapRegeneratedDate = pocket.roadmapRegeneratedDate;
    if (pocket.focusScratchpadNotes && typeof pocket.focusScratchpadNotes === 'object') state.focusScratchpadNotes = pocket.focusScratchpadNotes;
    if (pocket.readinessScore !== undefined) state.readinessScore = Number(pocket.readinessScore || 0);
    if (pocket.decodedCache && typeof pocket.decodedCache === 'object') state.decodedCache = pocket.decodedCache;
    if (Array.isArray(pocket.offlineQueue)) state.offlineQueue = pocket.offlineQueue;
    if (!state.studentPreferences) {
      const legacyPrefs = safeGetJson(STORAGE_PREFS, null);
      if (legacyPrefs && typeof legacyPrefs === 'object' && Object.keys(legacyPrefs).length) {
        const ageNum = Number(legacyPrefs.age || 0);
        state.studentPreferences = {
          category: legacyPrefs.category || 'UR',
          age_years: ageNum >= 14 && ageNum <= 65 ? ageNum : 24,
          exact_track: legacyPrefs.examTrack || '',
          exam_track: legacyPrefs.examTrack || '',
          target_exams: legacyPrefs.examTrack ? [legacyPrefs.examTrack] : [],
          stream: legacyPrefs.stream || 'arts',
          qualification: legacyPrefs.qualification || 'Graduate',
          weak_subjects: Array.isArray(legacyPrefs.subjects) ? legacyPrefs.subjects : []
        };
        if (legacyPrefs.district && !state.homeDistrict) state.homeDistrict = legacyPrefs.district;
        if (ageNum >= 14 && ageNum <= 65 && !state.ageProfile) {
          state.ageProfile = { exactAge: ageNum, isMinor: ageNum < 18, ageBand: ageNum < 18 ? 'under_18' : '18_plus' };
        }
        if (legacyPrefs.stream && !state.syllabusStream) state.syllabusStream = legacyPrefs.stream;
        if (legacyPrefs.examTrack && !state.syllabusCustomExam) state.syllabusCustomExam = legacyPrefs.examTrack;
      }
    }
  }

  function enqueueOfflineMutation(url, body) {
    state.offlineQueue.push({ url, body, queuedAt: new Date().toISOString() });
    state.offlineQueue = state.offlineQueue.slice(-30);
    savePocketDashboard();
  }

  async function flushOfflineQueue() {
    if (!state.user || state.isOffline || !state.offlineQueue.length) return;
    const remaining = [];
    for (const item of state.offlineQueue) {
      try {
        const res = await fetch(item.url, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.body)
        });
        if (!res.ok && res.status >= 500) remaining.push(item);
      } catch {
        remaining.push(item);
      }
    }
    state.offlineQueue = remaining;
    savePocketDashboard();
    if (!remaining.length) renderCenter();
  }

  function applyLanguageModeLocally(langMode) {
    const valid = ['en', 'or', 'bilingual', 'bilingual_hi', 'hi'].includes(langMode) ? langMode : 'bilingual';
    state.languageMode = valid;
    if (valid === 'or') state.lang = 'or';
    else if (valid === 'hi') state.lang = 'hi';
    else state.lang = 'en';
    syncLangUI();
  }

  function applyPersonalizedFeedPayload(pFeed) {
    if (!pFeed || typeof pFeed !== 'object') return;
    if (pFeed.onboarding_completed !== undefined) {
      state.onboardingCompleted = Number(pFeed.onboarding_completed || 0);
    }
    const prefs = pFeed.preferences || pFeed.studentPreferences;
    if (prefs) {
      state.studentPreferences = prefs;
      if (prefs.workspace_mode && ['study', 'balanced', 'application', 'career_discovery'].includes(prefs.workspace_mode)) {
        state.workspaceMode = prefs.workspace_mode;
      }
      if (prefs.language_mode) {
        applyLanguageModeLocally(prefs.language_mode);
      } else if (prefs.preferred_lang && prefs.preferred_lang !== state.lang) {
        state.lang = ['or', 'hi'].includes(prefs.preferred_lang) ? prefs.preferred_lang : 'en';
        syncLangUI();
      }
      if (prefs.strict_match_only !== undefined) {
        state.strictMatchOnly = Number(prefs.strict_match_only) !== 0;
      }
      if (prefs.state_ut) state.stateUt = prefs.state_ut;
    }
    if (pFeed.blueprint) state.blueprint = pFeed.blueprint;
    if (pFeed.ageProfile) state.ageProfile = pFeed.ageProfile;
    if (pFeed.minor_safe_mode !== undefined) state.minorSafeMode = Boolean(pFeed.minor_safe_mode);
    else if (pFeed.ageProfile && pFeed.ageProfile.isMinor !== undefined) state.minorSafeMode = Boolean(pFeed.ageProfile.isMinor);
    if (pFeed.stateUt) state.stateUt = pFeed.stateUt;
    if (pFeed.homeDistrict) state.homeDistrict = pFeed.homeDistrict;
    if (Array.isArray(pFeed.neighboringDistricts)) state.neighboringDistricts = pFeed.neighboringDistricts;
    if (pFeed.todayIst) state.todayIst = String(pFeed.todayIst).slice(0, 10);
    if (Array.isArray(pFeed.eligibleJobs)) state.eligibleJobs = pFeed.eligibleJobs;
    if (Array.isArray(pFeed.nearMatchJobs)) state.nearMatchJobs = pFeed.nearMatchJobs;
    if (Array.isArray(pFeed.recentlyClosedJobs)) state.recentlyClosedJobs = pFeed.recentlyClosedJobs;
    if (Array.isArray(pFeed.eligibleExams)) state.eligibleExams = pFeed.eligibleExams;
    if (Array.isArray(pFeed.districtRadar)) state.districtRadar = pFeed.districtRadar;
    if (Array.isArray(pFeed.careerBridge)) state.careerBridge = pFeed.careerBridge;
    if (Array.isArray(pFeed.docChecklist) && pFeed.docChecklist.length) state.docChecklist = pFeed.docChecklist;
    if (Array.isArray(pFeed.presets)) state.presets = pFeed.presets;
    if (Array.isArray(pFeed.recentQuizAttempts)) state.recentQuizAttempts = pFeed.recentQuizAttempts;
    if (pFeed.closingSoon72hCount !== undefined) state.closingSoon72hCount = Number(pFeed.closingSoon72hCount || 0);
    if (pFeed.eligibilityWindow) state.eligibilityWindow = pFeed.eligibilityWindow;
    if (Array.isArray(pFeed.trackAssignments) && pFeed.trackAssignments.length) {
      state.trackAssignments = pFeed.trackAssignments;
    } else if (pFeed.blueprint && Array.isArray(pFeed.blueprint.track_assignments) && pFeed.blueprint.track_assignments.length) {
      state.trackAssignments = pFeed.blueprint.track_assignments;
    }
    if (Array.isArray(pFeed.syllabusProgress)) state.syllabusProgress = pFeed.syllabusProgress;
    if (Array.isArray(pFeed.mistakeLog)) state.mistakeLog = pFeed.mistakeLog;
    if (Array.isArray(pFeed.applications)) state.applications = pFeed.applications;
    if (Array.isArray(pFeed.curatedReferences)) state.curatedReferences = pFeed.curatedReferences;
    if (pFeed.unreadRequestsCount !== undefined) state.unreadRequestsCount = Number(pFeed.unreadRequestsCount || 0);
    if (pFeed.trackDossier) state.trackDossier = pFeed.trackDossier;
    if (pFeed.readinessScore !== undefined) state.readinessScore = Number(pFeed.readinessScore || 0);
    if (Array.isArray(pFeed.directMaterials)) state.directMaterials = pFeed.directMaterials;
    savePocketDashboard();
    // v572: Auto-hydrate / regenerate syllabus whenever track or preferences update
    try { ensureAutoSyllabusForPreferences({ forceAi: false, silent: true, syncRoadmap: false }); } catch {}
  }

  // v564: 3-Level Cascading Domain Taxonomy + Guidance Hub Actions
  const V564_TAXONOMY = {
    'Competitive & Govt': {
      'Odisha State Commissions': ['OPSC OAS / State Civil', 'OSSC CGLRE / Departmental', 'OSSSC RI / ARI / Amin / Forest', 'Odisha Police / Constable / SI'],
      'Central SSC & Railways': ['SSC CGL / CHSL / MTS', 'RRB NTPC / ALP / Group D', 'UPSC CSE / CDS / CAPF'],
      'Banking & Insurance': ['IBPS PO / Clerk', 'SBI PO / Clerk', 'RBI Grade B / LIC AAO']
    },
    'Teaching & Education': {
      'Odisha & Central TET': ['OTET (Paper I & II)', 'OSSTET (Secondary)', 'CTET (Central TET)'],
      'Public School Cadres': ['Odisha LTR / High School Teacher', 'OAVS PRT / TGT / PGT', 'KVS / NVS / EMRS Teacher'],
      'Higher Ed & Lecturer': ['Odisha SSB Lecturer', 'OPSC Assistant Professor', 'UGC NET / JRF']
    },
    'Entrance Exams': {
      'Undergraduate & Integrated': ['OJEE (B.Tech / B.Pharm / Lateral)', 'CUET UG', 'ITEP 4-Year Integrated B.Ed', 'JEE Main / NEET UG'],
      'Postgraduate & Law': ['CUET PG / CPET Odisha', 'GATE (Engineering)', 'CAT / OJEE MBA & MCA', 'CLAT / AILET Law']
    },
    'Qualifying & Certification': {
      'National Eligibility': ['UGC NET / CSIR NET', 'CA / CS / CMA Foundation', 'NISM / Banking Certifications'],
      'Digital & Language Tests': ['PGDCA / O-Level Computer', 'Odia & English Typing Skill Test', 'NIELIT CCC']
    },
    'Academic Boards, Scholarships & Skills': {
      'School Boards & Scholarships': ['BSE Odisha Class 10 / CHSE +2', 'Odisha State Post-Matric Scholarship', 'Pathani Samanta / NMMS Scholarship'],
      'Vocational & Technical Skills': ['ITI / Polytechnic Apprenticeship (NAPS)', 'Software & Cloud Coding Track', 'Odisha Skill Development (OSDA)']
    }
  };

  function getActiveTrackDossier() {
    if (state.trackDossier && state.trackDossier.course_name) return state.trackDossier;
    const p = state.studentPreferences || {};
    const name = p.exact_track || p.exam_track || 'OSSC CGLRE / Departmental';
    return {
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'default-track',
      course_name: name,
      conducting_body: 'Odisha State Recruitment Commission',
      official_portal: 'https://www.odisha.gov.in',
      exam_pattern: 'Objective CBT Screening -> Mains Written / Skill Test -> Certificate Verification (DV).',
      negative_marking: '0.25 marks per wrong response (verify official .gov.in PDF).',
      strategy_summary: 'Anchor daily study around high-weightage units, pair every topic with 20 PYQs, and review wrong answers weekly.',
      highlighted_category: p.category || 'UR',
      category_cutoffs: [
        { category: 'UR', range: '68% – 76%', note: 'Indicative range — verify official commission cutoff PDF' },
        { category: 'SEBC', range: '64% – 72%', note: 'Odisha SEBC benchmark' },
        { category: 'OBC', range: '63% – 71%', note: 'Central OBC-NCL benchmark' },
        { category: 'EWS', range: '62% – 70%', note: '10% EWS benchmark' },
        { category: 'Women', range: '60% – 69%', note: '33% Odisha Women reservation' },
        { category: 'SC', range: '54% – 63%', note: 'SC indicative benchmark' },
        { category: 'ST', range: '48% – 58%', note: 'ST indicative benchmark' },
        { category: 'PwBD', range: '42% – 52%', note: 'PwBD benchmark' }
      ],
      core_subjects: safeJsonArray(p.weak_subjects_json, ['Odisha GK & History', 'Quantitative Aptitude', 'Odia Grammar', 'Computer Awareness']),
      syllabus_papers: [
        {
          paper: 'Paper I · Core Foundation & State General Studies',
          units: [
            { key: 'u_odisha_gk', title: 'Odisha History, Geography & Polity', weightage: 'High (30%)', topics: ['30 Districts & Rivers', 'Freedom Movement & Governance', 'Current Odisha Schemes'] },
            { key: 'u_quant_di', title: 'Quantitative Aptitude & Data Interpretation', weightage: 'High (25%)', topics: ['Percentage, Ratio & Profit/Loss', 'Time-Speed-Distance & Work', 'Tables & Charts DI'] }
          ]
        },
        {
          paper: 'Paper II · Language, Reasoning & Digital Literacy',
          units: [
            { key: 'u_lang', title: 'Odia & English Grammar + Comprehension', weightage: 'Medium (25%)', topics: ['Sandhi, Samasa & Antonyms', 'Error Spotting & Active/Passive', 'Reading Passage Accuracy'] },
            { key: 'u_comp_ca', title: 'Computer Awareness & Current Affairs', weightage: 'Medium (20%)', topics: ['MS Office, Shortcuts & Networking', 'Cyber Safety & e-Governance', 'Last 12 Months Current Affairs'] }
          ]
        }
      ],
      pyq_pointers: [
        'Solve last 5 years of official question papers under timed conditions',
        'Log mistakes into Concept Gap / Calculation / Misread / Time Pressure',
        'Re-attempt error-log questions every Sunday'
      ],
      reference_books: [
        { title: 'NCERT ePathshala Official Textbooks (Class 6–12)', author: 'NCERT (Free Official)', url: 'https://epathshala.nic.in' },
        { title: 'National Digital Library of India (NDLI)', author: 'IIT Kharagpur / MoE', url: 'https://ndl.iitkgp.ac.in' },
        { title: 'CSOdisha Official Syllabus & Notes Archive', author: 'CSOdisha Study Library', url: '/study-library/notes/' }
      ],
      reference_websites: [
        { title: 'OPSC Official Portal', url: 'https://www.opsc.gov.in' },
        { title: 'OSSC Official Portal', url: 'https://www.ossc.gov.in' },
        { title: 'OSSSC Official Portal', url: 'https://www.osssc.gov.in' }
      ],
      youtube_queries: [
        { title: `${name} Complete Syllabus & Strategy`, query: `${name} syllabus preparation strategy` },
        { title: `${name} Previous Year Question Paper Discussion`, query: `${name} previous year paper solved` }
      ]
    };
  }

  const STORAGE_AI_SYLLABUS = 'cso_ai_syllabus_cache_v572';
  const V572_SGI_SYLLABUS_BADGE = 'AI-Structured Syllabus · Verify with Official .gov.in Notification';
  const V572_STREAM_OPTIONS = [
    ['general', 'General / All-Round'],
    ['science_pcm_cbz', 'Science (PCM / CBZ)'],
    ['arts_social', 'Arts & Social Studies'],
    ['odia_english', 'Odia & English'],
    ['computer_reasoning', 'Computer & Reasoning']
  ];
  const V572_TRACK_PRESETS = [
    'OTET / OSSTET / OAVS',
    'Odisha LTR Teacher',
    'OSSC CGLRE',
    'OPSC OAS / OCS',
    'OSSSC RI / ARI / AMIN',
    'CTET / KVS / NVS',
    'SSB Odisha Lecturer / UGC NET',
    'SSC CGL / RRB NTPC',
    '__custom__'
  ];
  const V572_TARGET_WINDOWS = ['2026–27 Cycle', 'Next 3 Months', 'Next 6 Months', 'Next 12 Months'];

  function sanitizeUnitTopics(unit) {
    if (!unit || typeof unit !== 'object') return unit;
    const title = String(unit.title || 'Core Unit').trim();
    const low = title.toLowerCase();
    let topics = Array.isArray(unit.topics) ? unit.topics.map((x) => String(x || '').trim()).filter(Boolean) : [];
    const hasGenericBadCa = topics.some((t) => /last\s+12[\s-]?month.*digest|full-length\s+cbt\s+simulation/i.test(t));
    const isActuallyCa = /current\s+affair|gk|general\s+awareness|general\s+studies/i.test(low);

    if (!topics.length || (hasGenericBadCa && !isActuallyCa)) {
      if (/english/.test(low)) {
        topics = ['Unseen Prose & Poetry Reading Comprehension', 'Tenses, Active/Passive Voice, Narration & Error Spotting', 'Vocabulary in Context, Prepositions & Sentence Correction'];
      } else if (/odia|ଓଡ଼ିଆ/.test(low)) {
        topics = ['Sandhi, Samasa, Bibhakti, Karaka & Shuddha Banana', 'Odia Prose & Poetry Unseen Comprehension', 'Rudhi, Lokabani, Antonyms & Synonyms'];
      } else if (/cdp|child\s+dev|pedagog|nep/.test(low)) {
        topics = ['Child Growth Stages (Piaget, Vygotsky, Kohlberg)', 'Inclusive Classrooms, RTE 2009 & Formative Assessment', 'NEP 2020 5+3+3+4 Framework & Classroom Methodology'];
      } else if (/quant|math|arith|di\b|data\s+interp/.test(low)) {
        topics = ['Percentage, Ratio-Proportion, Profit-Loss & SI/CI', 'Time-Work, Speed-Distance & Mensuration', 'Tabular & Chart Data Interpretation Speed Drills'];
      } else if (/reason|mental\s+ab|intellig/.test(low)) {
        topics = ['Number/Letter Series, Analogy & Coding-Decoding', 'Syllogisms, Blood Relations & Seating Arrangement', 'Venn Diagrams, Direction Sense & Non-Verbal Patterns'];
      } else if (/comp|ict|digital/.test(low)) {
        topics = ['OS Fundamentals, Memory Units & File Management', 'MS Word, Excel Formulas, PowerPoint & Shortcuts', 'Internet Protocols, Cyber Safety & Odisha e-Governance'];
      } else if (/odisha\s+gk|odisha\s+hist|general\s+stud|polity|geog/.test(low)) {
        topics = ['Odisha 30 Districts, Rivers, Protected Areas & Minerals', 'Kalinga Heritage, Paika Rebellion 1817 & Freedom Struggle', 'Indian Constitution, Governance & Odisha Welfare Schemes'];
      } else if (/science|pcm|cbz|phys|chem|bio/.test(low)) {
        topics = ['NCERT Class 9–12 Core Principles & Formula Derivations', 'Applied Numericals, Diagrams & Concept Classification', 'High-Yield Previous Year Science MCQs'];
      } else if (/art|social|hist|econ/.test(low)) {
        topics = ['Modern Indian & Odisha History Milestones', 'Physical Geography, Monsoon, Soils & Resources', 'Indian Polity, Civic Institutions & Economic Basics'];
      } else {
        topics = ['Core Official Syllabus Sub-Topics & Conceptual Notes', 'Topic-Wise Solved Previous Year Questions (PYQs)', 'Timed Revision Set & Error-Log Verification'];
      }
    }

    let weightage = String(unit.weightage || 'Medium (20%)').trim();
    if (!/%/.test(weightage)) {
      weightage = /high/i.test(weightage) ? `${weightage} (25%)` : `${weightage} (20%)`;
    }
    return Object.assign({}, unit, { title, weightage, topics });
  }

  function getActiveSyllabusPrefParams() {
    const p = state.studentPreferences || {};
    const trackId = state.syllabusCustomExam
      ? state.syllabusCustomExam
      : (p.exact_track || p.exam_track || (state.trackDossier && state.trackDossier.course_name) || 'OSSC CGLRE');
    return {
      trackId: String(trackId || 'OSSC CGLRE').trim(),
      customExam: String(state.syllabusCustomExam || '').trim(),
      stream: String(state.syllabusStream || 'general').trim(),
      stage: String(p.current_stage || 'Prelims + Mains').trim(),
      targetDate: String(state.syllabusTargetWindow || '2026–27 Cycle').trim(),
      lang: String(state.languageMode || state.lang || 'en').trim()
    };
  }

  function computeSyllabusPrefHash(params) {
    const p = params || getActiveSyllabusPrefParams();
    return [p.trackId, p.customExam, p.stream, p.stage, p.targetDate, p.lang]
      .map((x) => String(x || '').toLowerCase().trim())
      .join('|');
  }

  function syncRoadmapWithSyllabus(syl) {
    if (!syl || !Array.isArray(syl.roadmap_tasks) || !syl.roadmap_tasks.length) return;
    if (!state.blueprint) {
      state.blueprint = {
        exam_track: syl.exam_name,
        generated_at: syl.generated_at || new Date().toISOString(),
        daily_roadmap: syl.roadmap_tasks.map((t) => Object.assign({}, t))
      };
      return;
    }
    const existing = Array.isArray(state.blueprint.daily_roadmap) ? state.blueprint.daily_roadmap : [];
    const doneExisting = existing.filter((t) => Boolean(t.done));
    const freshTasks = syl.roadmap_tasks.filter((t) => !doneExisting.some((d) => d.id === t.id));
    state.blueprint.daily_roadmap = doneExisting.concat(freshTasks).slice(0, 5);
    state.blueprint.generated_at = syl.generated_at || state.blueprint.generated_at || new Date().toISOString();
  }

  async function ensureAutoSyllabusForPreferences(opts = {}) {
    const forceAi = Boolean(opts.forceAi);
    const silent = opts.silent !== false;
    const shouldSyncRoadmap = Boolean(opts.syncRoadmap);
    const params = getActiveSyllabusPrefParams();
    const prefHash = computeSyllabusPrefHash(params);

    if (!forceAi && state.aiSyllabus && state.aiSyllabusHash === prefHash && Array.isArray(state.aiSyllabus.papers) && state.aiSyllabus.papers.length) {
      return state.aiSyllabus;
    }

    const cacheMap = safeGetJson(STORAGE_AI_SYLLABUS, {}) || {};
    if (!forceAi && cacheMap[prefHash] && Array.isArray(cacheMap[prefHash].papers) && cacheMap[prefHash].papers.length) {
      state.aiSyllabus = cacheMap[prefHash];
      state.aiSyllabusHash = prefHash;
      if (shouldSyncRoadmap) syncRoadmapWithSyllabus(state.aiSyllabus);
      savePocketDashboard();
      if (state.view === 'syllabus' || state.view === 'overview') renderCenter();
      return state.aiSyllabus;
    }

    if (state.aiSyllabusLoading) return state.aiSyllabus;
    state.aiSyllabusLoading = true;
    if (state.view === 'syllabus') renderCenter();
    try {
      const r = await fetch('/api/candidate/generate-syllabus', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({}, params, { forceAi }))
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && d.syllabus && Array.isArray(d.syllabus.papers)) {
        const cleanSyl = Object.assign({}, d.syllabus, {
          prefHash,
          papers: d.syllabus.papers.map((pp) => ({
            paper: pp.paper,
            units: (pp.units || []).map(sanitizeUnitTopics)
          }))
        });
        state.aiSyllabus = cleanSyl;
        state.aiSyllabusHash = prefHash;
        cacheMap[prefHash] = cleanSyl;
        // Cap cache at 12 preference hashes to keep localStorage lean
        const keys = Object.keys(cacheMap);
        if (keys.length > 12) delete cacheMap[keys[0]];
        safeSetJson(STORAGE_AI_SYLLABUS, cacheMap);
        if (shouldSyncRoadmap || !state.blueprint || !Array.isArray(state.blueprint.daily_roadmap) || !state.blueprint.daily_roadmap.length) {
          syncRoadmapWithSyllabus(cleanSyl);
        }
        savePocketDashboard();
        if (!silent) showUndoToast(`AI Syllabus updated for ${cleanSyl.exam_name} (${cleanSyl.unit_count} units)!`);
      } else if (!silent) {
        showUndoToast((d && d.error) || 'Could not regenerate syllabus right now.');
      }
    } catch {
      if (!silent) showUndoToast('Offline — showing cached syllabus snapshot.');
    } finally {
      state.aiSyllabusLoading = false;
      renderAllSurfaces();
    }
    return state.aiSyllabus;
  }

  const STORAGE_MICRO_TOPICS = 'cso_syllabus_microtopics_v574';
  const STORAGE_UPLOADED_META = 'cso_uploaded_syllabi_meta_v574';
  const IDB_SYLLABI_DB = 'cso_uploaded_syllabi_v574';

  function openSyllabusIdb() {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = window.indexedDB.open(IDB_SYLLABI_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'trackSlug' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  async function saveUploadedSyllabusFile(trackSlug, file) {
    if (!file || !trackSlug) return false;
    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      showUndoToast('File too large (max 25 MB on-device).');
      return false;
    }
    const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : (/\.(png|jpe?g|webp)$/i.test(file.name) ? 'image/png' : 'text/plain'));
    const record = {
      trackSlug: String(trackSlug),
      name: String(file.name || 'official-syllabus').slice(0, 120),
      type: mime,
      size: Number(file.size || 0),
      uploadedAt: new Date().toISOString(),
      blob: file
    };
    try {
      const db = await openSyllabusIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('IDB write failed'));
      });
      db.close();
      state.uploadedSyllabiMeta = Object.assign({}, state.uploadedSyllabiMeta, {
        [trackSlug]: { name: record.name, type: record.type, size: record.size, uploadedAt: record.uploadedAt }
      });
      safeSetJson(STORAGE_UPLOADED_META, state.uploadedSyllabiMeta);
      showUndoToast(`Saved "${record.name}" locally on-device (DPDP private).`);
      return true;
    } catch {
      showUndoToast('Could not save syllabus locally in browser storage.');
      return false;
    }
  }

  async function loadUploadedSyllabusFile(trackSlug) {
    if (!trackSlug) return null;
    try {
      const db = await openSyllabusIdb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction('files', 'readonly');
        const req = tx.objectStore('files').get(String(trackSlug));
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return rec;
    } catch {
      return null;
    }
  }

  async function deleteUploadedSyllabusFile(trackSlug) {
    if (!trackSlug) return;
    try {
      const db = await openSyllabusIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').delete(String(trackSlug));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {}
    const nextMeta = Object.assign({}, state.uploadedSyllabiMeta);
    delete nextMeta[trackSlug];
    state.uploadedSyllabiMeta = nextMeta;
    safeSetJson(STORAGE_UPLOADED_META, nextMeta);
    if (state.fsViewerBlobUrl) {
      try { URL.revokeObjectURL(state.fsViewerBlobUrl); } catch {}
      state.fsViewerBlobUrl = '';
    }
    state.fsViewerTextContent = '';
    showUndoToast('Removed local syllabus file from this device.');
    renderCenter();
    if (state.fsViewerOpen) renderSyllabusFullScreenModal();
  }

  function triggerOfficialSyllabusUpload(trackSlug, openViewerAfter = true) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/png,image/jpeg,image/webp,text/plain';
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const ok = await saveUploadedSyllabusFile(trackSlug, f);
      if (ok) {
        renderCenter();
        if (openViewerAfter) openSyllabusFullScreenViewer({ paneMode: 'split' });
      }
    });
    inp.click();
  }

  function formatFileSizeKb(bytes) {
    const b = Number(bytes || 0);
    if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(b / 1024))} KB`;
  }

  function ensureDetailedSectionsOnUnit(unit) {
    if (!unit || typeof unit !== 'object') return unit;
    if (Array.isArray(unit.detailed_sections) && unit.detailed_sections.length) return unit;
    const topics = Array.isArray(unit.topics) && unit.topics.length
      ? unit.topics
      : ['Core Conceptual Foundations', 'Applied Problem Solving & Drills', 'Previous Year Official Questions'];
    return Object.assign({}, unit, {
      detailed_sections: [
        { heading: `1. Core Official Syllabus Topics — ${unit.title}`, marks_hint: unit.weightage || 'Core Weightage', subtopics: topics },
        { heading: '2. Official PYQ Pattern & Revision Calibration', marks_hint: 'High-Yield Practice', subtopics: ['Cross-check exact chapter depth with official .gov.in notification PDF', 'Solve last 5 years official shift MCQs for this unit', 'Log recurring mistakes and review on +2d / +7d spaced intervals'] }
      ]
    });
  }

  function getUnitMicroTopics(unit) {
    const enriched = ensureDetailedSectionsOnUnit(unit);
    const list = [];
    const seen = new Set();
    (enriched.detailed_sections || []).forEach((sec) => {
      (sec.subtopics || []).forEach((st) => {
        const clean = String(st || '').trim();
        const k = clean.toLowerCase();
        if (clean && !seen.has(k)) {
          seen.add(k);
          list.push(clean);
        }
      });
    });
    if (!list.length && Array.isArray(unit.topics)) {
      unit.topics.forEach((t) => {
        const clean = String(t || '').trim();
        if (clean) list.push(clean);
      });
    }
    return list;
  }

  function getMicroTopicKey(trackSlug, unitKey, idx) {
    return `${String(trackSlug || 'track')}::${String(unitKey || 'u')}::${idx}`;
  }

  function getUnitMicroTopicProgress(trackSlug, unit) {
    const items = getUnitMicroTopics(unit);
    const total = items.length;
    let checked = 0;
    items.forEach((_, idx) => {
      if (state.microTopicChecks && state.microTopicChecks[getMicroTopicKey(trackSlug, unit.key, idx)]) checked++;
    });
    return { items, checked, total, pct: total ? Math.round((checked / total) * 100) : 0 };
  }

  function toggleUnitMicroTopic(trackSlug, unit, topicIdx, nextChecked) {
    const k = getMicroTopicKey(trackSlug, unit.key, topicIdx);
    const nextMap = Object.assign({}, state.microTopicChecks || {});
    if (nextChecked) nextMap[k] = true;
    else delete nextMap[k];
    state.microTopicChecks = nextMap;
    safeSetJson(STORAGE_MICRO_TOPICS, nextMap);

    // Automatically synchronize unit status & Ready counters from micro-topic completion
    const prog = getUnitMicroTopicProgress(trackSlug, unit);
    const cur = getUnitProgress(trackSlug, unit.key);
    let nextStatus = cur.status || 'new';
    if (prog.total > 0) {
      if (prog.checked === prog.total) nextStatus = 'exam_ready';
      else if (prog.checked >= Math.ceil(prog.total / 2)) nextStatus = 'practised';
      else if (prog.checked > 0) nextStatus = 'in_progress';
      else nextStatus = 'new';
    }
    const rest = (state.syllabusProgress || []).filter((r) => !(r.unit_key === unit.key && (!r.track_slug || r.track_slug === trackSlug)));
    state.syllabusProgress = [{
      track_slug: trackSlug,
      unit_key: unit.key,
      status: nextStatus,
      next_review_at: nextStatus === 'practised' ? addDaysIso(2) : (nextStatus === 'exam_ready' ? addDaysIso(14) : (cur.next_review_at || '')),
      personal_note: cur.personal_note || '',
      updated_at: new Date().toISOString()
    }].concat(rest);
    savePocketDashboard();
    renderAllSurfaces();
    if (state.fsViewerOpen) renderSyllabusFullScreenModal();
  }

  function getEffectiveSyllabusPapers() {
    const dossier = getActiveTrackDossier();
    const rawPapers = (state.aiSyllabus && Array.isArray(state.aiSyllabus.papers) && state.aiSyllabus.papers.length)
      ? state.aiSyllabus.papers
      : (dossier.syllabus_papers || []);
    const seenTitles = new Set();
    const seenKeys = new Set();
    const out = [];
    rawPapers.forEach((pp, pIdx) => {
      const units = [];
      (pp.units || []).forEach((rawU) => {
        const u = ensureDetailedSectionsOnUnit(sanitizeUnitTopics(rawU));
        if (!u || !u.title) return;
        const tNorm = String(u.title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const kNorm = String(u.key || '').toLowerCase().trim();
        if (!tNorm || seenTitles.has(tNorm) || (kNorm && seenKeys.has(kNorm))) return;
        seenTitles.add(tNorm);
        if (kNorm) seenKeys.add(kNorm);
        units.push(u);
      });
      if (units.length) {
        out.push({
          paper: pp.paper || `Paper ${pIdx + 1}`,
          paper_marks: pp.paper_marks || (pIdx === 0 ? '100 Marks' : '150 Marks'),
          paper_questions: pp.paper_questions || (pIdx === 0 ? '100 MCQs' : '150 MCQs'),
          paper_duration: pp.paper_duration || '120–150 Mins',
          negative_marking: pp.negative_marking || (dossier && dossier.negative_marking) || 'Verify Official .gov.in PDF',
          units
        });
      }
    });
    return out;
  }

  function getActiveSyllabusUnits() {
    const dossier = getActiveTrackDossier();
    const activeSlug = (state.aiSyllabus && state.aiSyllabus.slug) || dossier.slug;
    const out = [];
    getEffectiveSyllabusPapers().forEach((pp) => {
      (pp.units || []).forEach((u) => out.push(Object.assign({}, u, { paper: pp.paper, track_slug: activeSlug })));
    });
    return out;
  }

  function getSyllabusReadinessSummary() {
    const units = getActiveSyllabusUnits();
    const readyCount = units.filter((u) => {
      const st = getUnitProgress(u.track_slug, u.key).status;
      return st === 'exam_ready' || st === 'practised';
    }).length;
    return { units, readyCount, totalCount: units.length };
  }

  function closeSyllabusFullScreenViewer() {
    state.fsViewerOpen = false;
    if (state.fsViewerBlobUrl) {
      try { URL.revokeObjectURL(state.fsViewerBlobUrl); } catch {}
      state.fsViewerBlobUrl = '';
    }
    state.fsViewerTextContent = '';
    const modal = document.getElementById('lms-syllabus-fullscreen-modal');
    if (modal) {
      modal.hidden = true;
      modal.replaceChildren();
    }
    document.body.classList.remove('lms-v574-fs-open');
  }

  async function openSyllabusFullScreenViewer(opts = {}) {
    const d = getActiveTrackDossier();
    const activeSlug = (state.aiSyllabus && state.aiSyllabus.slug) || d.slug;
    const hasUpload = Boolean(state.uploadedSyllabiMeta && state.uploadedSyllabiMeta[activeSlug]);
    state.fsViewerOpen = true;
    state.fsViewerFocusUnitKey = opts.unitKey || '';
    state.fsViewerPaneMode = opts.paneMode || (hasUpload ? 'split' : 'syllabus');
    state.fsViewerZoom = 'fit';
    state.fsViewerLoading = hasUpload;
    document.body.classList.add('lms-v574-fs-open');
    renderSyllabusFullScreenModal();

    if (hasUpload) {
      const rec = await loadUploadedSyllabusFile(activeSlug);
      state.fsViewerLoading = false;
      if (state.fsViewerBlobUrl) {
        try { URL.revokeObjectURL(state.fsViewerBlobUrl); } catch {}
        state.fsViewerBlobUrl = '';
      }
      state.fsViewerTextContent = '';
      if (rec && rec.blob) {
        if (/text|markdown|plain/i.test(rec.type) || /\.(txt|md)$/i.test(rec.name)) {
          try { state.fsViewerTextContent = await rec.blob.text(); } catch { state.fsViewerTextContent = 'Could not read text file.'; }
        } else {
          state.fsViewerBlobUrl = URL.createObjectURL(rec.blob);
        }
      }
      if (state.fsViewerOpen) renderSyllabusFullScreenModal();
    }
  }

  function renderSyllabusFullScreenModal() {
    const host = document.getElementById('lms-syllabus-fullscreen-modal');
    if (!host) return;
    if (!state.fsViewerOpen) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    host.hidden = false;

    const d = getActiveTrackDossier();
    const activeSlug = (state.aiSyllabus && state.aiSyllabus.slug) || d.slug;
    const activeName = getCanonicalActiveTrackName();
    const uploadMeta = (state.uploadedSyllabiMeta && state.uploadedSyllabiMeta[activeSlug]) || null;
    const papers = getEffectiveSyllabusPapers();
    const sylSum = getSyllabusReadinessSummary();

    const shell = el('div', 'lms-v574-fs-shell');

    // Top Toolbar
    const bar = el('header', 'lms-v574-fs-bar');
    const bLeft = el('div', 'lms-v574-fs-bar__left');
    const titleEl = el('strong', 'lms-v574-fs-title');
    titleEl.appendChild(icoLabel('fileText', `${activeName} — Full-Screen Syllabus Reader`, 'lms-svg-ico--emerald'));
    bLeft.append(titleEl, el('span', 'lms-tag lms-tag--ok lms-v564-tabular', `${sylSum.readyCount}/${Math.max(1, sylSum.totalCount)} Ready`));

    const bRight = el('div', 'lms-v574-fs-bar__right');
    const modeGrp = el('div', 'lms-v574-fs-modes');
    modeGrp.setAttribute('role', 'group');
    modeGrp.setAttribute('aria-label', 'Full-screen layout mode');
    [
      ['split', 'Split Pane'],
      ['doc', 'Full Document'],
      ['syllabus', 'Detailed Syllabus']
    ].forEach(([mk, ml]) => {
      const mb = el('button', 'lms-strip-pill' + (state.fsViewerPaneMode === mk ? ' is-active' : ''), ml);
      mb.type = 'button';
      mb.setAttribute('aria-pressed', state.fsViewerPaneMode === mk ? 'true' : 'false');
      mb.addEventListener('click', () => {
        state.fsViewerPaneMode = mk;
        renderSyllabusFullScreenModal();
      });
      modeGrp.appendChild(mb);
    });
    bRight.appendChild(modeGrp);

    if (uploadMeta && /^image\//i.test(uploadMeta.type) && state.fsViewerPaneMode !== 'syllabus') {
      const zoomGrp = el('div', 'lms-v574-fs-modes');
      [['fit', 'Fit'], ['125', '125%'], ['150', '150%']].forEach(([zk, zl]) => {
        const zb = el('button', 'lms-strip-pill' + (state.fsViewerZoom === zk ? ' is-active' : ''), zl);
        zb.type = 'button';
        zb.addEventListener('click', () => { state.fsViewerZoom = zk; renderSyllabusFullScreenModal(); });
        zoomGrp.appendChild(zb);
      });
      bRight.appendChild(zoomGrp);
    }

    const upBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(upBtn, 'upload', uploadMeta ? 'Replace Official File' : '+ Upload Official Syllabus', 'lms-svg-ico--sm');
    upBtn.type = 'button';
    upBtn.addEventListener('click', () => triggerOfficialSyllabusUpload(activeSlug, true));
    bRight.appendChild(upBtn);

    const closeBtn = el('button', 'lms-btn lms-btn--sm');
    setBtnIcoText(closeBtn, 'x', 'Close (Esc)', 'lms-svg-ico--sm');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close Full-Screen Syllabus Viewer');
    closeBtn.addEventListener('click', closeSyllabusFullScreenViewer);
    bRight.appendChild(closeBtn);

    bar.append(bLeft, bRight);
    shell.appendChild(bar);

    // Body Panes
    const body = el('div', `lms-v574-fs-body is-mode-${state.fsViewerPaneMode}`);

    if (state.fsViewerPaneMode === 'split' || state.fsViewerPaneMode === 'doc') {
      const docPane = el('section', 'lms-v574-fs-doc-pane');
      docPane.setAttribute('aria-label', 'Uploaded Official Syllabus Document');
      if (state.fsViewerLoading) {
        docPane.appendChild(el('div', 'lms-empty', 'Loading local on-device syllabus file…'));
      } else if (uploadMeta && (/pdf/i.test(uploadMeta.type) || /\.pdf$/i.test(uploadMeta.name)) && state.fsViewerBlobUrl) {
        const dHead = el('div', 'lms-v574-doc-meta-bar');
        dHead.append(el('span', 'lms-row__meta', `📄 ${uploadMeta.name} (${formatFileSizeKb(uploadMeta.size)}) · Local On-Device (DPDP Private)`));
        const rmB = el('button', 'lms-btn lms-btn--sm', 'Remove File');
        rmB.type = 'button';
        rmB.addEventListener('click', () => deleteUploadedSyllabusFile(activeSlug));
        dHead.appendChild(rmB);
        const ifr = document.createElement('iframe');
        ifr.className = 'lms-v574-pdf-frame';
        ifr.setAttribute('type', 'application/pdf');
        ifr.setAttribute('title', `Official Syllabus PDF: ${uploadMeta.name}`);
        ifr.src = state.fsViewerBlobUrl;
        docPane.append(dHead, ifr);
      } else if (uploadMeta && /^image\//i.test(uploadMeta.type) && state.fsViewerBlobUrl) {
        const dHead = el('div', 'lms-v574-doc-meta-bar');
        dHead.append(el('span', 'lms-row__meta', `🖼️ ${uploadMeta.name} (${formatFileSizeKb(uploadMeta.size)}) · Local On-Device`));
        const rmB = el('button', 'lms-btn lms-btn--sm', 'Remove File');
        rmB.type = 'button';
        rmB.addEventListener('click', () => deleteUploadedSyllabusFile(activeSlug));
        dHead.appendChild(rmB);
        const imgWrap = el('div', 'lms-v574-img-wrap');
        const img = document.createElement('img');
        img.className = `lms-v574-img-doc is-zoom-${state.fsViewerZoom}`;
        img.src = state.fsViewerBlobUrl;
        img.alt = `Uploaded Official Syllabus: ${uploadMeta.name}`;
        imgWrap.appendChild(img);
        docPane.append(dHead, imgWrap);
      } else if (uploadMeta && state.fsViewerTextContent) {
        const dHead = el('div', 'lms-v574-doc-meta-bar');
        dHead.append(el('span', 'lms-row__meta', `📝 ${uploadMeta.name} (${formatFileSizeKb(uploadMeta.size)}) · Local On-Device`));
        const rmB = el('button', 'lms-btn lms-btn--sm', 'Remove File');
        rmB.type = 'button';
        rmB.addEventListener('click', () => deleteUploadedSyllabusFile(activeSlug));
        dHead.appendChild(rmB);
        docPane.append(dHead, el('pre', 'lms-v574-txt-doc', state.fsViewerTextContent));
      } else {
        const emptyBox = el('div', 'lms-v574-upload-empty');
        emptyBox.append(
          svgIcon('upload', 'lms-svg-ico--emerald'),
          el('h3', 'lms-sec-title', 'Upload Your Official Notification Syllabus PDF / Image / Notes'),
          el('p', 'lms-row__meta', 'Stored 100% locally on your device via IndexedDB (zero server upload, DPDP Rules 2025 private). View your official .gov.in PDF side-by-side with the interactive unit checklist.')
        );
        const upNow = el('button', 'lms-btn lms-btn--primary', '+ Upload Official Syllabus (PDF / Image / TXT)');
        upNow.type = 'button';
        upNow.addEventListener('click', () => triggerOfficialSyllabusUpload(activeSlug, true));
        emptyBox.appendChild(upNow);
        docPane.appendChild(emptyBox);
      }
      body.appendChild(docPane);
    }

    if (state.fsViewerPaneMode === 'split' || state.fsViewerPaneMode === 'syllabus') {
      const sylPane = el('section', 'lms-v574-fs-syl-pane');
      sylPane.setAttribute('aria-label', 'Interactive Detailed Official Syllabus & Checklist');
      sylPane.appendChild(el('span', 'lms-v561-sgi-badge', (state.aiSyllabus && state.aiSyllabus.sgi_badge) || V572_SGI_SYLLABUS_BADGE));
      papers.forEach((pp) => {
        const pCard = el('div', 'lms-v574-detail-paper');
        const pHead = el('div', 'lms-v574-detail-paper__head');
        pHead.appendChild(el('h2', 'lms-sec-title', pp.paper));
        const pMeta = el('div', 'lms-v574-paper-pills');
        [pp.paper_marks, pp.paper_questions, pp.paper_duration, pp.negative_marking].filter(Boolean).forEach((m) => {
          pMeta.appendChild(el('span', 'lms-tag lms-tag--info', m));
        });
        pHead.appendChild(pMeta);
        pCard.appendChild(pHead);

        (pp.units || []).forEach((u) => {
          const prog = getUnitProgress(activeSlug, u.key);
          const mProg = getUnitMicroTopicProgress(activeSlug, u);
          const uCard = el('div', 'lms-v574-detail-unit' + (state.fsViewerFocusUnitKey === u.key ? ' is-focused' : ''));
          const uHead = el('div', 'lms-v574-detail-unit__head');
          uHead.append(
            el('strong', 'lms-row__title', u.title),
            el('span', 'lms-tag lms-v564-tabular', `${u.weightage || 'Core'} · ${mProg.checked}/${mProg.total}`)
          );
          uCard.appendChild(uHead);

          let runningIdx = 0;
          (u.detailed_sections || []).forEach((sec) => {
            const secBox = el('div', 'lms-v574-detail-sec');
            const sh = el('div', 'lms-v574-detail-sec__head');
            sh.append(el('span', 'lms-v574-detail-sec__title', sec.heading), el('span', 'lms-row__meta', sec.marks_hint || ''));
            secBox.appendChild(sh);
            const ul = el('ul', 'lms-v574-micro-list');
            (sec.subtopics || []).forEach((st) => {
              const myIdx = runningIdx++;
              const isChk = Boolean(state.microTopicChecks && state.microTopicChecks[getMicroTopicKey(activeSlug, u.key, myIdx)]);
              const li = el('li', 'lms-v574-micro-item' + (isChk ? ' is-done' : ''));
              const lbl = el('label', 'lms-v574-micro-lbl');
              const chk = document.createElement('input');
              chk.type = 'checkbox';
              chk.className = 'lms-assign-check';
              chk.checked = isChk;
              chk.addEventListener('change', () => toggleUnitMicroTopic(activeSlug, u, myIdx, chk.checked));
              lbl.append(chk, el('span', '', st));
              li.appendChild(lbl);
              ul.appendChild(li);
            });
            secBox.appendChild(ul);
            uCard.appendChild(secBox);
          });

          if (prog.personal_note) {
            const sn = el('div', 'lms-v572-saved-note');
            sn.appendChild(icoLabel('edit', prog.personal_note, 'lms-svg-ico--sm'));
            uCard.appendChild(sn);
          }
          pCard.appendChild(uCard);
        });
        sylPane.appendChild(pCard);
      });
      body.appendChild(sylPane);
    }

    shell.appendChild(body);
    host.replaceChildren(shell);
  }

  function getUnitProgress(trackSlug, unitKey) {
    return (state.syllabusProgress || []).find((r) => r.unit_key === unitKey && (!r.track_slug || r.track_slug === trackSlug)) || { status: 'new', next_review_at: '' };
  }

  async function cycleSyllabusUnit(trackSlug, unitKey) {
    const order = ['new', 'in_progress', 'practised', 'exam_ready'];
    const reviewDays = { new: 1, in_progress: 3, practised: 7, exam_ready: 14 };
    const cur = getUnitProgress(trackSlug, unitKey);
    const nextStatus = order[(order.indexOf(cur.status || 'new') + 1) % order.length];
    const nextReview = addDaysIso(reviewDays[nextStatus] || 3);

    const rest = (state.syllabusProgress || []).filter((r) => !(r.unit_key === unitKey && (!r.track_slug || r.track_slug === trackSlug)));
    state.syllabusProgress = [{ track_slug: trackSlug, unit_key: unitKey, status: nextStatus, next_review_at: nextReview, personal_note: cur.personal_note || '', updated_at: new Date().toISOString() }].concat(rest);
    savePocketDashboard();
    renderAllSurfaces();

    if (!state.user) return;
    const payload = { track_slug: trackSlug, unit_key: unitKey, status: nextStatus, next_review_at: nextReview };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/syllabus-toggle', payload);
      return;
    }
    try {
      const r = await fetch('/api/candidate/syllabus-toggle', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.syllabusProgress)) {
        state.syllabusProgress = d.syllabusProgress;
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/syllabus-toggle', payload);
    }
  }

  async function rebalanceSundayPlan() {
    const units = getActiveSyllabusUnits();
    const now = new Date();
    const daysToSunday = (7 - now.getDay()) % 7 || 7;
    const sundayIso = addDaysIso(daysToSunday);
    const batch = [];
    units.forEach((u) => {
      const cur = getUnitProgress(u.track_slug, u.key);
      if (cur.status !== 'exam_ready') {
        batch.push({ track_slug: u.track_slug, unit_key: u.key, status: cur.status === 'new' ? 'in_progress' : cur.status, next_review_at: sundayIso });
      }
    });
    if (!batch.length) return;
    batch.forEach((b) => {
      const rest = (state.syllabusProgress || []).filter((r) => r.unit_key !== b.unit_key);
      state.syllabusProgress = [Object.assign({}, b, { updated_at: new Date().toISOString() })].concat(rest);
    });
    savePocketDashboard();
    renderAllSurfaces();
    if (!state.user) return;
    try {
      const r = await fetch('/api/candidate/syllabus-toggle', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: batch })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.syllabusProgress)) {
        state.syllabusProgress = d.syllabusProgress;
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/syllabus-toggle', { items: batch });
    }
  }

  async function addMistakeLogEntry(subject, errorType, note) {
    const cleanNote = String(note || '').trim();
    if (!cleanNote) return;
    const dossier = getActiveTrackDossier();
    const localItem = { id: `mst_${Date.now().toString(36)}`, track_slug: dossier.slug, subject, error_type: errorType, note: cleanNote, created_at: new Date().toISOString() };
    state.mistakeLog = [localItem].concat(state.mistakeLog || []);
    savePocketDashboard();
    renderCenter();
    if (!state.user) return;
    const payload = { action: 'add', track_slug: dossier.slug, subject, error_type: errorType, note: cleanNote };
    if (state.isOffline) { enqueueOfflineMutation('/api/candidate/mistake-log', payload); return; }
    try {
      const r = await fetch('/api/candidate/mistake-log', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.mistakeLog)) {
        state.mistakeLog = d.mistakeLog;
        savePocketDashboard();
        renderCenter();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/mistake-log', payload);
    }
  }

  async function deleteMistakeLogEntry(id) {
    state.mistakeLog = (state.mistakeLog || []).filter((m) => m.id !== id);
    savePocketDashboard();
    renderCenter();
    if (!state.user) return;
    try {
      await fetch('/api/candidate/mistake-log', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id })
      });
    } catch {}
  }

  async function setApplicationStage(itemId, title, stage, examDate) {
    const rest = (state.applications || []).filter((a) => a.item_id !== itemId);
    if (stage === 'remove') {
      state.applications = rest;
    } else {
      state.applications = [{ item_id: itemId, title, stage, exam_date: examDate || '', updated_at: new Date().toISOString() }].concat(rest);
    }
    savePocketDashboard();
    renderAllSurfaces();
    if (!state.user) return;
    const payload = stage === 'remove'
      ? { action: 'remove', item_id: itemId }
      : { item_id: itemId, title, stage, exam_date: examDate || '' };
    if (state.isOffline) { enqueueOfflineMutation('/api/candidate/application-stage', payload); return; }
    try {
      const r = await fetch('/api/candidate/application-stage', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.applications)) {
        state.applications = d.applications;
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/application-stage', payload);
    }
  }

  function togglePinReference(refObj) {
    const key = refObj.url || refObj.title;
    const exists = (state.pinnedRefs || []).some((p) => (p.url || p.title) === key);
    if (exists) state.pinnedRefs = state.pinnedRefs.filter((p) => (p.url || p.title) !== key);
    else state.pinnedRefs = [refObj].concat(state.pinnedRefs || []).slice(0, 20);
    savePocketDashboard();
    renderCenter();
  }

  async function loadCandidateRequests() {
    if (!state.user) return;
    try {
      const r = await fetch('/api/candidate/requests', { credentials: 'include', cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        state.requestsList = Array.isArray(d.requests) ? d.requests : [];
        state.unreadRequestsCount = Number(d.unreadCount || 0);
        state.requestsLoaded = true;
        updateBadges();
        if (state.view === 'requests') renderCenter();
      }
    } catch {}
  }

  async function switchWorkspaceMode(nextMode) {
    if (!['study', 'balanced', 'application', 'career_discovery'].includes(nextMode)) return;
    if (state.minorSafeMode && nextMode !== 'study') nextMode = 'study';
    state.workspaceMode = nextMode;
    if (state.studentPreferences) state.studentPreferences.workspace_mode = nextMode;
    savePocketDashboard();
    renderAllSurfaces();
    if (!state.user) return;
    const payload = { workspace_mode: nextMode };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
      return;
    }
    try {
      const r = await fetch('/api/candidate/workspace-mode', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && state.blueprint && Array.isArray(d.widget_order)) {
        state.blueprint.widget_order = d.widget_order;
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
    }
  }

  async function switchLanguageMode(nextLangMode) {
    applyLanguageModeLocally(nextLangMode);
    if (state.studentPreferences) {
      state.studentPreferences.language_mode = state.languageMode;
      state.studentPreferences.preferred_lang = state.lang;
    }
    savePocketDashboard();
    renderAllSurfaces();
    if (!state.user) return;
    const payload = { language_mode: state.languageMode };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
      return;
    }
    try {
      await fetch('/api/candidate/workspace-mode', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
    }
  }

  async function toggleStrictMatchMode() {
    state.strictMatchOnly = !state.strictMatchOnly;
    if (state.studentPreferences) state.studentPreferences.strict_match_only = state.strictMatchOnly ? 1 : 0;
    savePocketDashboard();
    renderAllSurfaces();
    if (!state.user) return;
    const payload = { strict_match_only: state.strictMatchOnly };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
      return;
    }
    try {
      await fetch('/api/candidate/workspace-mode', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      enqueueOfflineMutation('/api/candidate/workspace-mode', payload);
    }
  }

  async function toggleRoadmapTask(taskId, nextDone) {
    if (state.blueprint && Array.isArray(state.blueprint.daily_roadmap)) {
      state.blueprint.daily_roadmap = state.blueprint.daily_roadmap.map((item) => (
        String(item.id) === String(taskId) ? Object.assign({}, item, { done: nextDone }) : item
      ));
      savePocketDashboard();
      renderCenter();
    }
    if (!state.user) return;
    const payload = { task_id: taskId, done: nextDone };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/roadmap-toggle', payload);
      return;
    }
    try {
      const r = await fetch('/api/candidate/roadmap-toggle', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        if (Array.isArray(d.daily_roadmap) && state.blueprint) state.blueprint.daily_roadmap = d.daily_roadmap;
        if (d.readinessScore !== undefined) state.readinessScore = Number(d.readinessScore || 0);
        savePocketDashboard();
        renderCenter();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/roadmap-toggle', payload);
    }
  }

  async function toggleDocChecklistItem(docKey, nextChecked) {
    const localChecks = Object.assign({}, safeGetJson(STORAGE_DV_CHECKS, {}) || {});
    localChecks[String(docKey)] = Boolean(nextChecked);
    safeSetJson(STORAGE_DV_CHECKS, localChecks);

    const base = getCheckableDvDocuments();
    state.docChecklist = base.map((item) => (
      item.doc_key === docKey ? Object.assign({}, item, { checked: Boolean(nextChecked) }) : item
    ));
    savePocketDashboard();
    updateBadges();
    renderCenter();
    if (!state.user) return;
    const payload = { doc_key: docKey, checked: Boolean(nextChecked) };
    if (state.isOffline) {
      enqueueOfflineMutation('/api/candidate/doc-toggle', payload);
      return;
    }
    try {
      const r = await fetch('/api/candidate/doc-toggle', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        if (Array.isArray(d.docChecklist)) state.docChecklist = d.docChecklist;
        if (d.readinessScore !== undefined) state.readinessScore = Number(d.readinessScore || 0);
        savePocketDashboard();
        updateBadges();
        renderCenter();
      }
    } catch {
      enqueueOfflineMutation('/api/candidate/doc-toggle', payload);
    }
  }

  async function saveCurrentAsPreset() {
    if (!state.user) {
      openPreferenceWizardModal();
      return;
    }
    const defaultName = ((state.studentPreferences && state.studentPreferences.exam_track) || 'My Preset').slice(0, 32);
    const name = window.prompt('Save current preferences as a Persona Preset (max 3 presets):', defaultName);
    if (!name || !name.trim()) return;
    try {
      const r = await fetch('/api/candidate/presets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', preset_name: name.trim() })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        state.presets = Array.isArray(d.presets) ? d.presets : state.presets;
        if (state.studentPreferences && d.active_preset_id) state.studentPreferences.active_preset_id = d.active_preset_id;
        savePocketDashboard();
        renderAllSurfaces();
      } else if (d && d.error) {
        window.alert(d.error);
      }
    } catch {}
  }

  async function switchPreset(presetId) {
    if (!state.user || !presetId) return;
    try {
      const r = await fetch('/api/candidate/presets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'switch', preset_id: presetId })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        applyPersonalizedFeedPayload(d);
        renderAllSurfaces();
      }
    } catch {}
  }

  async function deletePreset(presetId) {
    if (!state.user || !presetId) return;
    try {
      const r = await fetch('/api/candidate/presets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', preset_id: presetId })
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok) {
        state.presets = Array.isArray(d.presets) ? d.presets : [];
        if (state.studentPreferences && state.studentPreferences.active_preset_id === presetId) {
          state.studentPreferences.active_preset_id = '';
        }
        savePocketDashboard();
        renderAllSurfaces();
      }
    } catch {}
  }

  async function openDecodeNoticeModal(item) {
    const prev = document.getElementById('lms-v562-decode-backdrop');
    if (prev) prev.remove();
    const backdrop = el('div', 'lms-dpdp-modal-backdrop');
    backdrop.id = 'lms-v562-decode-backdrop';
    const modal = el('div', 'lms-dpdp-modal lms-v561-wizard-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Grounded Notice Decoder');
    backdrop.appendChild(modal);

    function renderDecoded(decoded, providerLabel, isCached) {
      modal.replaceChildren();
      const head = el('div', 'lms-sec-head');
      head.appendChild(el('h2', 'lms-sec-title', `✦ Decoded: ${decoded.title || item.title}`));
      const closeBtn = el('button', 'lms-btn lms-btn--sm', 'Close');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', () => backdrop.remove());
      head.appendChild(closeBtn);
      modal.appendChild(head);

      const badges = el('div', 'lms-inline-actions');
      badges.appendChild(el('span', 'lms-v561-sgi-badge', decoded.official_verify_note || SGI_BADGE_TEXT));
      if (isCached) badges.appendChild(el('span', 'lms-tag lms-tag--ok', 'Instant Cache'));
      if (providerLabel) badges.appendChild(el('span', 'lms-tag', providerLabel));
      modal.appendChild(badges);

      if (decoded.summary_en) modal.appendChild(el('div', 'lms-dpdp-notice', decoded.summary_en));
      if (decoded.summary_alt && state.languageMode !== 'en') {
        modal.appendChild(el('div', 'lms-row', decoded.summary_alt));
      }
      if (decoded.eligibility_fit) {
        const ef = el('div', 'lms-row');
        const m = el('div', 'lms-row__main');
        m.appendChild(el('strong', '', 'Eligibility & Relaxation Fit'));
        m.appendChild(el('div', 'lms-row__meta', decoded.eligibility_fit));
        ef.appendChild(m);
        modal.appendChild(ef);
      }
      if (decoded.key_dates_and_fees) {
        const kd = el('div', 'lms-row');
        const m = el('div', 'lms-row__main');
        m.appendChild(el('strong', '', 'Key Dates & Fee Notes'));
        m.appendChild(el('div', 'lms-row__meta', decoded.key_dates_and_fees));
        kd.appendChild(m);
        modal.appendChild(kd);
      }
      if (Array.isArray(decoded.prep_checklist) && decoded.prep_checklist.length) {
        const ul = el('div', 'lms-list');
        decoded.prep_checklist.forEach((step, idx) => {
          ul.appendChild(el('div', 'lms-row', `${idx + 1}. ${step}`));
        });
        modal.appendChild(ul);
      }
      if (item.href) {
        const acts = el('div', 'lms-inline-actions');
        const go = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Open Official Notice Page ↗');
        go.href = item.href;
        acts.appendChild(go);
        modal.appendChild(acts);
      }
    }

    const cacheId = `${item.item_type || 'job'}:${item.item_id || item.title}:${state.languageMode}`;
    if (state.decodedCache[cacheId]) {
      renderDecoded(state.decodedCache[cacheId], 'Offline Pocket Cache', true);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
      document.body.appendChild(backdrop);
      return;
    }

    modal.appendChild(el('h2', 'lms-sec-title', '✦ Decoding Notice Against Your Profile…'));
    modal.appendChild(el('p', 'lms-row__meta', 'Checking qualification fit, relaxation rules & prep steps with zero hallucinations.'));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.body.appendChild(backdrop);

    try {
      const res = await fetch('/api/candidate/ai-coach', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'decode_notice',
          item_type: item.item_type || 'job',
          item_id: item.item_id || '',
          title: item.title || '',
          organisation: item.organisation || '',
          meta: item.meta || '',
          summary: item.summary || '',
          language_mode: state.languageMode
        })
      });
      const d = await res.json().catch(() => null);
      if (res.ok && d && d.ok && d.decoded) {
        state.decodedCache[cacheId] = d.decoded;
        savePocketDashboard();
        renderDecoded(d.decoded, d.ai_provider || '', Boolean(d.cached));
        return;
      }
      renderDecoded({
        title: item.title,
        summary_en: item.meta || 'Sign in to unlock D1-cached personalized notice decoding.',
        eligibility_fit: 'Verify qualification, age cutoff, and category rules directly against the official .gov.in PDF.',
        prep_checklist: ['Open the official notification page', 'Verify OTR & category certificates', 'Add deadline to Smart Calendar'],
        official_verify_note: SGI_BADGE_TEXT
      }, 'Offline Fallback', false);
    } catch {
      renderDecoded({
        title: item.title,
        summary_en: item.meta || 'Offline Pocket Mode active — showing local summary.',
        eligibility_fit: 'Verify official rules once internet reconnects.',
        prep_checklist: ['Keep OTR documents ready', 'Check official .gov.in PDF when online'],
        official_verify_note: SGI_BADGE_TEXT
      }, 'Offline Pocket', false);
    }
  }

  async function openDailyMicroQuizModal(subjectOverride) {
    const prev = document.getElementById('lms-v562-quiz-backdrop');
    if (prev) prev.remove();
    const backdrop = el('div', 'lms-dpdp-modal-backdrop');
    backdrop.id = 'lms-v562-quiz-backdrop';
    const modal = el('div', 'lms-dpdp-modal lms-v561-wizard-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '5-MCQ Adaptive Weak-Subject Daily Drill');
    backdrop.appendChild(modal);

    const prepH2 = el('h2', 'lms-sec-title');
    prepH2.appendChild(icoLabel('zap', 'Preparing Your 5-MCQ Adaptive Daily Drill…', 'lms-svg-ico--indigo'));
    modal.appendChild(prepH2);
    modal.appendChild(el('p', 'lms-row__meta', 'Tuning 5 targeted questions to your weakest subject & calibration level.'));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    document.body.appendChild(backdrop);

    let quizData = null;
    try {
      const res = await fetch('/api/candidate/ai-coach', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'micro_quiz',
          subject: subjectOverride || '',
          calibration_level: (state.studentPreferences && state.studentPreferences.calibration_level) || 'practice',
          language_mode: state.languageMode
        })
      });
      const d = await res.json().catch(() => null);
      if (res.ok && d && d.ok && Array.isArray(d.questions) && d.questions.length) {
        quizData = d;
      }
    } catch {}

    if (!quizData) {
      quizData = {
        subject: subjectOverride || 'Odisha GK & Aptitude',
        calibration_level: (state.studentPreferences && state.studentPreferences.calibration_level) || 'practice',
        questions: FALLBACK_CBT_QUESTIONS.map((q) => ({ q_en: q.q_en, q_alt: q.q_or, opts: q.opts, ans: q.ans, exp: q.exp })),
        ai_provider: 'offline_bank',
        sgi_badge: SGI_BADGE_TEXT
      };
    }

    const qState = { idx: 0, answers: {}, submitted: false, submitResult: null };

    function paintQuiz() {
      modal.replaceChildren();
      const head = el('div', 'lms-sec-head');
      const qH2 = el('h2', 'lms-sec-title');
      qH2.appendChild(icoLabel('zap', `5-MCQ Drill: ${quizData.subject} (${quizData.calibration_level})`, 'lms-svg-ico--indigo'));
      head.appendChild(qH2);
      const closeBtn = el('button', 'lms-btn lms-btn--sm', 'Close');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', () => backdrop.remove());
      head.appendChild(closeBtn);
      modal.appendChild(head);
      modal.appendChild(el('span', 'lms-v561-sgi-badge', quizData.sgi_badge || SGI_BADGE_TEXT));
      if (quizData.mistakeFocus && quizData.mistakeFocus.error_type) {
        modal.appendChild(el('div', 'lms-dpdp-notice', `🎯 Mistake-to-Drill AI Loop Active: Targeting your recurring "${quizData.mistakeFocus.error_type}" pattern (${quizData.mistakeFocus.count} logged).`));
      }

      if (qState.submitted) {
        let correct = 0;
        quizData.questions.forEach((q, i) => {
          if (Number(qState.answers[i]) === Number(q.ans)) correct += 1;
        });
        const total = quizData.questions.length;
        const pct = Math.round((correct / Math.max(1, total)) * 100);
        const recCal = pct < 40 ? 'foundation' : (pct >= 80 ? 'revision' : 'practice');
        const banner = el('div', `lms-result-banner${pct >= 40 ? '' : ' lms-result-banner--fail'}`);
        banner.appendChild(el('strong', '', `Score: ${correct} / ${total} (${pct}%) · Updated Calibration: ${recCal}`));
        if (qState.submitResult && qState.submitResult.readinessScore !== undefined) {
          banner.appendChild(el('div', '', `Dashboard Readiness Score updated to ${qState.submitResult.readinessScore}%`));
        }
        modal.appendChild(banner);

        const rev = el('div', 'lms-list');
        quizData.questions.forEach((q, i) => {
          const r = el('div', 'lms-row');
          const m = el('div', 'lms-row__main');
          const ok = Number(qState.answers[i]) === Number(q.ans);
          m.appendChild(el('div', 'lms-row__title', `Q${i + 1}. ${q.q_en}`));
          m.appendChild(el('div', 'lms-row__meta', `Correct: ${(q.opts || [])[q.ans] || ''}${q.exp ? ' · ' + q.exp : ''}`));
          r.append(m, el('span', `lms-tag ${ok ? 'lms-tag--ok' : 'lms-tag--warn'}`, ok ? '✓' : '✕'));
          rev.appendChild(r);
        });
        modal.appendChild(rev);
        return;
      }

      const q = quizData.questions[qState.idx] || quizData.questions[0];
      modal.appendChild(el('div', 'lms-q-stem', `Q${qState.idx + 1}/${quizData.questions.length}. ${q.q_en}`));
      if (q.q_alt && state.languageMode !== 'en') {
        modal.appendChild(el('div', 'lms-q-stem-or', q.q_alt));
      }

      const opts = el('div', 'lms-opt-list');
      ['A', 'B', 'C', 'D'].forEach((ltr, oi) => {
        if (!q.opts || q.opts[oi] === undefined) return;
        const b = el('button', `lms-opt-btn${qState.answers[qState.idx] === oi ? ' is-selected' : ''}`, `${ltr}. ${q.opts[oi]}`);
        b.type = 'button';
        b.addEventListener('click', () => { qState.answers[qState.idx] = oi; paintQuiz(); });
        opts.appendChild(b);
      });
      modal.appendChild(opts);

      const foot = el('div', 'lms-runner-foot');
      const nav = el('div', 'lms-inline-actions');
      const prevB = el('button', 'lms-btn lms-btn--sm', '‹ Prev');
      prevB.type = 'button'; prevB.disabled = qState.idx === 0;
      prevB.addEventListener('click', () => { qState.idx = Math.max(0, qState.idx - 1); paintQuiz(); });
      const nextB = el('button', 'lms-btn lms-btn--sm', 'Next ›');
      nextB.type = 'button'; nextB.disabled = qState.idx >= quizData.questions.length - 1;
      nextB.addEventListener('click', () => { qState.idx = Math.min(quizData.questions.length - 1, qState.idx + 1); paintQuiz(); });
      nav.append(prevB, nextB);

      const subB = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '✓ Submit 5-MCQ Drill');
      subB.type = 'button';
      subB.addEventListener('click', async () => {
        qState.submitted = true;
        let correct = 0;
        quizData.questions.forEach((qq, i) => {
          if (Number(qState.answers[i]) === Number(qq.ans)) correct += 1;
        });
        if (state.user && !state.isOffline) {
          try {
            const sr = await fetch('/api/candidate/ai-coach', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'submit_quiz', subject: quizData.subject, score: correct, total: quizData.questions.length })
            });
            const sd = await sr.json().catch(() => null);
            if (sr.ok && sd && sd.ok) {
              qState.submitResult = sd;
              if (sd.readinessScore !== undefined) state.readinessScore = Number(sd.readinessScore || 0);
              if (Array.isArray(sd.recentQuizAttempts)) state.recentQuizAttempts = sd.recentQuizAttempts;
              if (state.studentPreferences && sd.recommendedCalibration) {
                state.studentPreferences.calibration_level = sd.recommendedCalibration;
              }
              savePocketDashboard();
              renderCenter();
            }
          } catch {}
        }
        paintQuiz();
      });
      foot.append(nav, subB);
      modal.appendChild(foot);
    }

    paintQuiz();
  }

  function openPreferenceWizardModal(initialStep) {
    if (document.getElementById('lms-v561-wizard-backdrop')) return;
    const prefs = state.studentPreferences || {};
    const startStep = [1, 2, 3, 4].includes(Number(initialStep)) ? Number(initialStep) : 1;
    const draft = {
      step: startStep,
      age_years: prefs.age_years || (state.ageProfile && state.ageProfile.ageYears) || 23,
      state_ut: prefs.state_ut || state.stateUt || 'Odisha',
      home_district: prefs.home_district || prefs.district || state.homeDistrict || 'Khordha',
      qualification: V562_QUALS.includes(prefs.qualification) ? prefs.qualification : 'Graduation',
      category: V562_CATEGORIES.includes(prefs.category) ? prefs.category : 'UR',
      current_stage: V562_STAGES.includes(prefs.current_stage) ? prefs.current_stage : 'Full-Time Aspirant',
      odia_proof: prefs.odia_proof === undefined ? true : Number(prefs.odia_proof) === 1,
      main_domain: prefs.main_domain || 'Competitive & Govt',
      sub_domain: prefs.sub_domain || 'Odisha State Commissions',
      exact_track: prefs.exact_track || prefs.exam_track || 'OSSC CGLRE / Departmental',
      custom_track_slug: prefs.custom_track_slug || '',
      custom_query: '',
      resolving_track: false,
      verification_card: null,
      suggested_courses: [],
      target_exams: safeJsonArray(prefs.target_exams_json, ['OPSC OAS / State Civil', 'OSSC CGLRE / Departmental']),
      weak_subjects: safeJsonArray(prefs.weak_subjects_json, ['Odisha GK & History', 'Quantitative Aptitude']),
      subject_search: '',
      custom_subject: '',
      language_mode: prefs.language_mode || state.languageMode || 'bilingual',
      learning_style: prefs.learning_style || 'balanced',
      daily_study_hours: prefs.daily_study_hours || '2-4 hrs',
      study_slot: prefs.study_slot || 'morning',
      workspace_mode: prefs.workspace_mode || state.workspaceMode || 'balanced',
      calibration_level: prefs.calibration_level || 'practice',
      pulse_open: false,
      pulse_answers: {},
      pulse_score: null,
      closing_alerts_enabled: prefs.closing_alerts_enabled === undefined ? true : Number(prefs.closing_alerts_enabled) === 1,
      weekly_digest_enabled: Number(prefs.weekly_digest_enabled || 0) === 1,
      ai_personalization_consent: prefs.ai_personalization_consent === undefined ? true : Number(prefs.ai_personalization_consent) === 1
    };

    const backdrop = el('div', 'lms-dpdp-modal-backdrop');
    backdrop.id = 'lms-v561-wizard-backdrop';
    const modal = el('div', 'lms-dpdp-modal lms-v561-wizard-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Personalize Your CSOdisha Student Workspace');
    backdrop.appendChild(modal);

    function closeModal() {
      backdrop.remove();
    }

    function renderAssemblingScreen() {
      modal.replaceChildren();
      modal.appendChild(el('h2', 'lms-sec-title', '✦ Assembling Your Personalized CSOdisha Workspace…'));
      modal.appendChild(el('p', 'lms-row__meta', 'Building your eligibility window, district radar, document readiness checklist, career bridge & study roadmap.'));
      const list = el('div', 'lms-v561-assemble-list');
      const milestones = [
        '1. Verifying numeric age, category relaxation & fee-waiver window',
        '2. Scanning State/UT & 30-District adjacency radar + 72h deadlines',
        '3. Calibrating subject tracks, document checklist & Careers Studio bridge',
        '4. Assembling live reactive dashboard & Offline Pocket sync'
      ];
      const rows = milestones.map((label) => {
        const r = el('div', 'lms-v561-assemble-step');
        r.appendChild(el('span', '', label));
        const st = el('span', 'lms-tag', 'Queued');
        r.appendChild(st);
        list.appendChild(r);
        return { r, st };
      });
      modal.appendChild(list);

      let stepIdx = 0;
      const tick = () => {
        if (stepIdx > 0 && rows[stepIdx - 1]) {
          rows[stepIdx - 1].r.classList.remove('is-active');
          rows[stepIdx - 1].r.classList.add('is-done');
          rows[stepIdx - 1].st.className = 'lms-tag lms-tag--ok';
          rows[stepIdx - 1].st.textContent = '✓ Ready';
        }
        if (rows[stepIdx]) {
          rows[stepIdx].r.classList.add('is-active');
          rows[stepIdx].st.textContent = 'Running…';
          stepIdx += 1;
        }
      };
      tick();
      const iv = setInterval(() => {
        if (stepIdx <= rows.length) tick();
      }, 400);
      return {
        finishAll: () => {
          clearInterval(iv);
          rows.forEach(({ r, st }) => {
            r.classList.remove('is-active');
            r.classList.add('is-done');
            st.className = 'lms-tag lms-tag--ok';
            st.textContent = '✓ Ready';
          });
        },
        stop: () => clearInterval(iv)
      };
    }

    async function submitWizard() {
      const clampedAge = Math.max(14, Math.min(65, Math.floor(Number(draft.age_years || 22))));
      const isMinor = clampedAge < 18;
      const anim = renderAssemblingScreen();
      try {
        const res = await fetch('/api/candidate/onboarding-design', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            age_years: clampedAge,
            state_ut: draft.state_ut,
            home_district: draft.home_district,
            qualification: draft.qualification,
            category: draft.category,
            current_stage: draft.current_stage,
            odia_proof: draft.odia_proof,
            main_domain: draft.main_domain,
            sub_domain: draft.sub_domain,
            exact_track: draft.exact_track,
            custom_track_slug: draft.custom_track_slug,
            target_exams: draft.target_exams,
            weak_subjects: draft.weak_subjects,
            language_mode: draft.language_mode,
            learning_style: draft.learning_style,
            daily_study_hours: draft.daily_study_hours,
            study_slot: draft.study_slot,
            workspace_mode: isMinor ? 'study' : draft.workspace_mode,
            calibration_level: draft.calibration_level,
            closing_alerts_enabled: draft.closing_alerts_enabled,
            weekly_digest_enabled: draft.weekly_digest_enabled,
            ai_personalization_consent: isMinor ? false : draft.ai_personalization_consent
          })
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          anim.finishAll();
          applyPersonalizedFeedPayload(data);
          setTimeout(() => {
            closeModal();
            renderAllSurfaces();
          }, 480);
        } else {
          anim.stop();
          const errBox = el('div', 'lms-toast lms-toast--err', (data && data.error) || 'Could not save preferences. Please sign in and retry.');
          const backBtn = el('button', 'lms-btn lms-btn--sm', '← Back to Wizard');
          backBtn.type = 'button';
          backBtn.addEventListener('click', paintStep);
          modal.append(errBox, backBtn);
        }
      } catch {
        anim.stop();
        const errBox = el('div', 'lms-toast lms-toast--err', 'Network issue while assembling workspace. Please try again.');
        const backBtn = el('button', 'lms-btn lms-btn--sm', '← Back to Wizard');
        backBtn.type = 'button';
        backBtn.addEventListener('click', paintStep);
        modal.append(errBox, backBtn);
      }
    }

    async function skipWizard() {
      try { sessionStorage.setItem('cso_v561_wizard_skipped', '1'); } catch {}
      if (state.user) {
        fetch('/api/candidate/onboarding-design', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skip: true })
        }).catch(() => {});
      }
      state.onboardingCompleted = 1;
      closeModal();
    }

    function paintStep() {
      modal.replaceChildren();
      const head = el('div', 'lms-sec-head');
      head.appendChild(el('h2', 'lms-sec-title', '✦ Personalize Your CSOdisha Workspace (4-Step Wizard)'));
      const skipBtn = el('button', 'lms-btn lms-btn--sm', 'Skip for now');
      skipBtn.type = 'button';
      skipBtn.addEventListener('click', skipWizard);
      head.appendChild(skipBtn);
      modal.appendChild(head);

      const stepBar = el('div', 'lms-v561-step-pills');
      [
        [1, '1. Basics & Location'],
        [2, '2. Goals & Subjects'],
        [3, '3. Style & Pulse Check'],
        [4, '4. Alerts & DPDP']
      ].forEach(([num, lbl]) => {
        const pill = el('button', 'lms-strip-pill' + (draft.step === num ? ' is-active' : ''), lbl);
        pill.type = 'button';
        pill.addEventListener('click', () => { draft.step = num; paintStep(); });
        stepBar.appendChild(pill);
      });
      modal.appendChild(stepBar);

      const form = el('form', 'lms-form');
      const isMinorDraft = Number(draft.age_years || 0) > 0 && Number(draft.age_years) < 18;

      if (draft.step === 1) {
        const g = el('div', 'lms-grid-2');

        const fAge = el('div', 'lms-field');
        fAge.appendChild(el('label', '', 'Numeric Age (14–65 · DPDP Privacy — No DOB Required)'));
        const inAge = el('input', 'lms-input');
        inAge.type = 'number';
        inAge.min = '14';
        inAge.max = '65';
        inAge.value = String(draft.age_years || 23);
        inAge.addEventListener('change', () => {
          const val = Math.max(14, Math.min(65, Math.floor(Number(inAge.value || 22))));
          draft.age_years = val;
          if (val < 18) {
            draft.workspace_mode = 'study';
            draft.ai_personalization_consent = false;
          }
          paintStep();
        });
        fAge.appendChild(inAge);

        const fState = el('div', 'lms-field');
        fState.appendChild(el('label', '', 'State / UT (28 States + 8 UTs)'));
        const selState = el('select', 'lms-input');
        V562_STATES_UTS.forEach((stName) => {
          const o = el('option', '', stName);
          o.value = stName;
          if (draft.state_ut === stName) o.selected = true;
          selState.appendChild(o);
        });
        selState.addEventListener('change', () => {
          draft.state_ut = selState.value;
          draft.home_district = draft.state_ut === 'Odisha' ? 'Khordha' : '';
          paintStep();
        });
        fState.appendChild(selState);

        const fDist = el('div', 'lms-field');
        if (draft.state_ut === 'Odisha') {
          fDist.appendChild(el('label', '', 'Odisha District (30 Districts + Adjacency Radar)'));
          const selDist = el('select', 'lms-input');
          V561_DISTRICTS.forEach((d) => {
            const o = el('option', '', d);
            o.value = d;
            if (draft.home_district.indexOf(d) >= 0) o.selected = true;
            selDist.appendChild(o);
          });
          selDist.addEventListener('change', () => { draft.home_district = selDist.value; });
          fDist.appendChild(selDist);
        } else {
          fDist.appendChild(el('label', '', `District / City (${draft.state_ut})`));
          const inDist = el('input', 'lms-input');
          inDist.type = 'text';
          inDist.placeholder = `Enter your district in ${draft.state_ut}`;
          inDist.value = draft.home_district || '';
          inDist.addEventListener('input', () => { draft.home_district = inDist.value.trim(); });
          fDist.appendChild(inDist);
        }

        const fQual = el('div', 'lms-field');
        fQual.appendChild(el('label', '', 'Highest Qualification'));
        const selQual = el('select', 'lms-input');
        V562_QUALS.forEach((q) => {
          const o = el('option', '', q); o.value = q; if (draft.qualification === q) o.selected = true; selQual.appendChild(o);
        });
        selQual.addEventListener('change', () => { draft.qualification = selQual.value; });
        fQual.appendChild(selQual);

        const fCat = el('div', 'lms-field');
        fCat.appendChild(el('label', '', 'Reservation Category (Relaxation & Fee-Waiver Hints)'));
        const selCat = el('select', 'lms-input');
        V562_CATEGORIES.forEach((c) => {
          const o = el('option', '', c); o.value = c; if (draft.category === c) o.selected = true; selCat.appendChild(o);
        });
        selCat.addEventListener('change', () => { draft.category = selCat.value; });
        fCat.appendChild(selCat);

        const fStage = el('div', 'lms-field');
        fStage.appendChild(el('label', '', 'Current Stage'));
        const selStage = el('select', 'lms-input');
        V562_STAGES.forEach((st) => {
          const o = el('option', '', st); o.value = st; if (draft.current_stage === st) o.selected = true; selStage.appendChild(o);
        });
        selStage.addEventListener('change', () => { draft.current_stage = selStage.value; });
        fStage.appendChild(selStage);

        g.append(fAge, fState, fDist, fQual, fCat, fStage);
        form.appendChild(g);

        const odiaLbl = el('label', 'lms-check-row');
        const odiaChk = document.createElement('input');
        odiaChk.type = 'checkbox';
        odiaChk.checked = draft.odia_proof;
        odiaChk.addEventListener('change', () => { draft.odia_proof = odiaChk.checked; });
        odiaLbl.append(odiaChk, el('span', '', 'Odia Language Proof (Class 7 / 10 ME Standard Pass — Required for OPSC / OSSC / OSSSC)'));
        form.appendChild(odiaLbl);

        if (isMinorDraft) {
          form.appendChild(el('div', 'lms-dpdp-notice', '🛡 DPDP Rules 2025 Minor Safe-Mode Active (Under 18): Deterministic Study Mode enforced automatically with zero AI profiling.'));
        }
      } else if (draft.step === 2) {
        // 3-Level Cascading Domain Taxonomy + '+ Others (AI Search & Suggest)' + 'Suggest Eligible Courses For Me'
        const taxBox = el('div', 'lms-v562-pulse-box');
        const taxHead = el('div', 'lms-sec-head');
        taxHead.appendChild(el('strong', '', '🧭 3-Level Domain & Exact Track Selector'));
        const sugBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '✨ Suggest Eligible Courses For Me');
        sugBtn.type = 'button';
        sugBtn.addEventListener('click', async () => {
          sugBtn.disabled = true;
          sugBtn.textContent = 'Scanning profile…';
          try {
            const r = await fetch('/api/candidate/track-resolve', {
              method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'suggest_eligible',
                age_years: draft.age_years,
                qualification: draft.qualification,
                state_ut: draft.state_ut,
                category: draft.category,
                odia_proof: draft.odia_proof
              })
            });
            const d = await r.json().catch(() => null);
            if (r.ok && d && d.ok && Array.isArray(d.suggestions)) {
              draft.suggested_courses = d.suggestions;
            } else {
              draft.suggested_courses = [
                { domain: 'Competitive & Govt', sub_domain: 'Odisha State Commissions', course_name: 'OSSC CGLRE / Departmental', fit_reason: 'High-volume Odisha graduate CBT' },
                { domain: 'Teaching & Education', sub_domain: 'Odisha & Central TET', course_name: 'OTET / OSSTET & LTR Teacher', fit_reason: 'Teaching qualification match' }
              ];
            }
          } catch {}
          paintStep();
        });
        taxHead.appendChild(sugBtn);
        taxBox.appendChild(taxHead);

        // v566: Instant Track Autocomplete Search + 1-Click Popular Odisha Tracks Quick-Pick Row
        const allFlatTracks = [];
        Object.keys(V564_TAXONOMY).forEach((dm) => {
          Object.keys(V564_TAXONOMY[dm]).forEach((sd) => {
            V564_TAXONOMY[dm][sd].forEach((tr) => allFlatTracks.push({ domain: dm, sub_domain: sd, track: tr }));
          });
        });

        const taxSearchWrap = el('div', 'lms-v566-tax-search');
        const taxSearchIn = el('input', 'lms-input');
        taxSearchIn.type = 'search';
        taxSearchIn.placeholder = 'Quick jump: type OSSTET, RI, CGL, OAS, Police SI, OJEE…';
        taxSearchIn.setAttribute('aria-label', 'Search and jump to an exam track');
        const taxSearchHits = el('div', 'lms-v566-tax-hits');
        taxSearchHits.hidden = true;
        taxSearchIn.addEventListener('input', () => {
          const q = taxSearchIn.value.trim().toLowerCase();
          if (!q) { taxSearchHits.hidden = true; taxSearchHits.replaceChildren(); return; }
          const hits = allFlatTracks.filter((x) => `${x.track} ${x.sub_domain} ${x.domain}`.toLowerCase().includes(q)).slice(0, 6);
          const hf = document.createDocumentFragment();
          if (!hits.length) {
            hf.appendChild(el('div', 'lms-row__meta', 'No preset match — pick "+ Others (AI Search & Suggest)" below.'));
          } else {
            hits.forEach((h) => {
              const hb = el('button', 'lms-v566-tax-hit-btn', `${h.track} (${h.sub_domain})`);
              hb.type = 'button';
              hb.addEventListener('click', () => {
                draft.main_domain = h.domain;
                draft.sub_domain = h.sub_domain;
                draft.exact_track = h.track;
                if (!draft.target_exams.includes(h.track)) draft.target_exams = [h.track].concat(draft.target_exams.slice(0, 2));
                paintStep();
              });
              hf.appendChild(hb);
            });
          }
          taxSearchHits.replaceChildren(hf);
          taxSearchHits.hidden = false;
        });
        taxSearchWrap.append(taxSearchIn, taxSearchHits);
        taxBox.appendChild(taxSearchWrap);

        const popRow = el('div', 'lms-v566-pop-tracks');
        popRow.appendChild(el('span', 'lms-row__meta', 'Popular Odisha Tracks:'));
        [
          ['OPSC OCS', 'Competitive & Govt', 'Odisha State Commissions', 'OPSC OAS / State Civil'],
          ['OSSC CGL', 'Competitive & Govt', 'Odisha State Commissions', 'OSSC CGLRE / Departmental'],
          ['OSSSC CRE', 'Competitive & Govt', 'Odisha State Commissions', 'OSSSC RI / ARI / Amin / Forest'],
          ['OTET / OSSTET', 'Teaching & Education', 'Odisha & Central TET', 'OTET (Paper I & II)'],
          ['Odisha Police SI', 'Competitive & Govt', 'Odisha State Commissions', 'Odisha Police / Constable / SI'],
          ['OJEE', 'Entrance Exams', 'Undergraduate & Integrated', 'OJEE (B.Tech / B.Pharm / Lateral)']
        ].forEach(([lbl, dm, sd, tr]) => {
          const pb = el('button', 'lms-strip-pill' + (draft.exact_track === tr ? ' is-active' : ''), lbl);
          pb.type = 'button';
          pb.addEventListener('click', () => {
            draft.main_domain = dm;
            draft.sub_domain = sd;
            draft.exact_track = tr;
            if (!draft.target_exams.includes(tr)) draft.target_exams = [tr].concat(draft.target_exams.slice(0, 2));
            paintStep();
          });
          popRow.appendChild(pb);
        });
        taxBox.appendChild(popRow);

        const domains = Object.keys(V564_TAXONOMY);
        const subMap = V564_TAXONOMY[draft.main_domain] || {};
        const subDomains = Object.keys(subMap);
        const tracks = subMap[draft.sub_domain] || [];

        const tGrid = el('div', 'lms-grid-2');
        const fDom = el('div', 'lms-field');
        fDom.appendChild(el('label', '', '1. Main Domain'));
        const selDom = el('select', 'lms-input');
        domains.concat(['__others__']).forEach((dm) => {
          const o = el('option', '', dm === '__others__' ? '+ Others (AI Search & Suggest)' : dm);
          o.value = dm;
          if (draft.main_domain === dm) o.selected = true;
          selDom.appendChild(o);
        });
        selDom.addEventListener('change', () => {
          draft.main_domain = selDom.value;
          const nextSubs = Object.keys(V564_TAXONOMY[draft.main_domain] || {});
          draft.sub_domain = nextSubs[0] || '__others__';
          const nextTrks = (V564_TAXONOMY[draft.main_domain] && V564_TAXONOMY[draft.main_domain][draft.sub_domain]) || [];
          draft.exact_track = nextTrks[0] || '__others__';
          paintStep();
        });
        fDom.appendChild(selDom);

        const fSubD = el('div', 'lms-field');
        fSubD.appendChild(el('label', '', '2. Sub-Domain'));
        const selSubD = el('select', 'lms-input');
        subDomains.concat(['__others__']).forEach((sd) => {
          const o = el('option', '', sd === '__others__' ? '+ Others (AI Search & Suggest)' : sd);
          o.value = sd;
          if (draft.sub_domain === sd) o.selected = true;
          selSubD.appendChild(o);
        });
        selSubD.addEventListener('change', () => {
          draft.sub_domain = selSubD.value;
          const nextTrks = (V564_TAXONOMY[draft.main_domain] && V564_TAXONOMY[draft.main_domain][draft.sub_domain]) || [];
          draft.exact_track = nextTrks[0] || '__others__';
          paintStep();
        });
        fSubD.appendChild(selSubD);

        const fTrkSel = el('div', 'lms-field');
        fTrkSel.appendChild(el('label', '', '3. Exact Track / Course'));
        const selTrk = el('select', 'lms-input');
        tracks.concat(['__others__']).forEach((tr) => {
          const o = el('option', '', tr === '__others__' ? '+ Others (AI Search & Suggest)' : tr);
          o.value = tr;
          if (draft.exact_track === tr) o.selected = true;
          selTrk.appendChild(o);
        });
        selTrk.addEventListener('change', () => {
          draft.exact_track = selTrk.value;
          if (selTrk.value !== '__others__' && !draft.target_exams.includes(selTrk.value)) {
            draft.target_exams = [selTrk.value].concat(draft.target_exams).slice(0, 8);
          }
          paintStep();
        });
        fTrkSel.appendChild(selTrk);

        tGrid.append(fDom, fSubD, fTrkSel);
        taxBox.appendChild(tGrid);

        // AI 'Others' Course Resolver Box
        if (draft.main_domain === '__others__' || draft.sub_domain === '__others__' || draft.exact_track === '__others__' || draft.verification_card) {
          const resRow = el('div', 'lms-inline-actions');
          const cQ = el('input', 'lms-input');
          cQ.type = 'text';
          cQ.placeholder = 'Enter any exam, course, or certification (e.g., Odisha Junior Teacher, GATE CSE, Nursing)…';
          cQ.value = draft.custom_query;
          cQ.addEventListener('input', () => { draft.custom_query = cQ.value; });
          const resBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', draft.resolving_track ? 'Resolving…' : '✦ AI Resolve Course');
          resBtn.type = 'button';
          resBtn.disabled = draft.resolving_track;
          resBtn.addEventListener('click', async () => {
            if (!draft.custom_query.trim()) return;
            draft.resolving_track = true;
            paintStep();
            try {
              const r = await fetch('/api/candidate/track-resolve', {
                method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'resolve',
                  course_name: draft.custom_query.trim(),
                  domain: draft.main_domain === '__others__' ? '' : draft.main_domain,
                  sub_domain: draft.sub_domain === '__others__' ? '' : draft.sub_domain,
                  state_ut: draft.state_ut,
                  qualification: draft.qualification,
                  category: draft.category,
                  language_mode: draft.language_mode
                })
              });
              const d = await r.json().catch(() => null);
              if (r.ok && d && d.ok && d.verification_card) {
                draft.verification_card = d.verification_card;
                draft.exact_track = d.verification_card.course_name;
                draft.custom_track_slug = d.verification_card.slug;
                if (!draft.target_exams.includes(d.verification_card.course_name)) {
                  draft.target_exams = [d.verification_card.course_name].concat(draft.target_exams).slice(0, 8);
                }
                if (Array.isArray(d.verification_card.core_subjects)) {
                  d.verification_card.core_subjects.slice(0, 3).forEach((cs) => {
                    if (!draft.weak_subjects.includes(cs)) draft.weak_subjects.push(cs);
                  });
                }
                state.trackDossier = d.verification_card;
              }
            } catch {}
            draft.resolving_track = false;
            paintStep();
          });
          resRow.append(cQ, resBtn);
          taxBox.appendChild(resRow);

          if (draft.verification_card) {
            const vc = draft.verification_card;
            const vcBox = el('div', 'lms-dpdp-notice');
            vcBox.appendChild(el('strong', '', `✓ Verification Card: ${vc.course_name} (${vc.conducting_body})`));
            vcBox.appendChild(el('div', '', `Official Portal: ${vc.official_portal} · Pattern: ${vc.exam_pattern}`));
            vcBox.appendChild(el('span', 'lms-v561-sgi-badge', vc.sgi_badge || SGI_BADGE_TEXT));
            taxBox.appendChild(vcBox);
          }
        }

        if (draft.suggested_courses.length) {
          const sWrap = el('div', 'lms-list');
          draft.suggested_courses.forEach((sc) => {
            const sr = el('div', 'lms-row');
            const sm = el('div', 'lms-row__main');
            sm.appendChild(el('strong', '', sc.course_name));
            sm.appendChild(el('div', 'lms-row__meta', sc.fit_reason));
            const pick = el('button', 'lms-btn lms-btn--sm', 'Select');
            pick.type = 'button';
            pick.addEventListener('click', () => {
              draft.exact_track = sc.course_name;
              if (!draft.target_exams.includes(sc.course_name)) {
                draft.target_exams = [sc.course_name].concat(draft.target_exams).slice(0, 8);
              }
              paintStep();
            });
            sr.append(sm, pick);
            sWrap.appendChild(sr);
          });
          taxBox.appendChild(sWrap);
        }
        form.appendChild(taxBox);

        const fEx = el('div', 'lms-field');
        fEx.appendChild(el('label', '', 'Target Odisha & Central Tracks (Select all that apply)'));
        const chips = el('div', 'lms-chip-group');
        V562_TRACKS.forEach((ex) => {
          const active = draft.target_exams.includes(ex);
          const ch = el('button', 'lms-chip' + (active ? ' is-selected' : ''), ex);
          ch.type = 'button';
          ch.addEventListener('click', () => {
            if (draft.target_exams.includes(ex)) draft.target_exams = draft.target_exams.filter((x) => x !== ex);
            else draft.target_exams = draft.target_exams.concat([ex]);
            paintStep();
          });
          chips.appendChild(ch);
        });
        fEx.appendChild(chips);
        form.appendChild(fEx);

        const fSubSearch = el('div', 'lms-field');
        fSubSearch.appendChild(el('label', '', `Wide Subject Picker (${draft.weak_subjects.length} selected)`));
        const sIn = el('input', 'lms-input');
        sIn.type = 'search';
        sIn.placeholder = 'Filter subjects across all 4 domains (e.g., Odia, Quant, Coding, Pedagogy)…';
        sIn.value = draft.subject_search;
        sIn.addEventListener('input', () => {
          draft.subject_search = sIn.value;
          paintStep();
          const re = modal.querySelector('input[type="search"]');
          if (re) { re.focus(); re.setSelectionRange(re.value.length, re.value.length); }
        });
        fSubSearch.appendChild(sIn);
        form.appendChild(fSubSearch);

        const qLow = draft.subject_search.trim().toLowerCase();
        V562_SUBJECT_GROUPS.forEach((grp) => {
          const visible = grp.items.filter((it) => !qLow || it.toLowerCase().includes(qLow) || grp.domain.toLowerCase().includes(qLow));
          if (!visible.length) return;
          const box = el('div', 'lms-v562-subj-group');
          box.appendChild(el('div', 'lms-v562-subj-title', grp.domain));
          const cg = el('div', 'lms-chip-group');
          visible.forEach((subj) => {
            const active = draft.weak_subjects.includes(subj);
            const ch = el('button', 'lms-chip' + (active ? ' is-selected' : ''), subj);
            ch.type = 'button';
            ch.addEventListener('click', () => {
              if (draft.weak_subjects.includes(subj)) draft.weak_subjects = draft.weak_subjects.filter((x) => x !== subj);
              else draft.weak_subjects = draft.weak_subjects.concat([subj]);
              paintStep();
            });
            cg.appendChild(ch);
          });
          box.appendChild(cg);
          form.appendChild(box);
        });

        // Custom subjects already added outside built-in groups
        const builtInSet = new Set(V562_SUBJECT_GROUPS.flatMap((g) => g.items));
        const customs = draft.weak_subjects.filter((s) => !builtInSet.has(s));
        if (customs.length) {
          const cRow = el('div', 'lms-chip-group');
          customs.forEach((cs) => {
            const ch = el('button', 'lms-chip is-selected', `${cs} ×`);
            ch.type = 'button';
            ch.addEventListener('click', () => {
              draft.weak_subjects = draft.weak_subjects.filter((x) => x !== cs);
              paintStep();
            });
            cRow.appendChild(ch);
          });
          form.appendChild(cRow);
        }

        const addRow = el('div', 'lms-inline-actions');
        const cIn = el('input', 'lms-input');
        cIn.type = 'text';
        cIn.placeholder = 'Add custom subject (e.g., Odia Literature, GIS, Nursing)…';
        cIn.value = draft.custom_subject;
        cIn.addEventListener('input', () => { draft.custom_subject = cIn.value; });
        const addBtn = el('button', 'lms-btn lms-btn--sm', '+ Add Custom Subject');
        addBtn.type = 'button';
        addBtn.addEventListener('click', () => {
          const v = draft.custom_subject.trim().slice(0, 60);
          if (v && !draft.weak_subjects.includes(v)) {
            draft.weak_subjects = draft.weak_subjects.concat([v]);
            draft.custom_subject = '';
            paintStep();
          }
        });
        addRow.append(cIn, addBtn);
        form.appendChild(addRow);
      } else if (draft.step === 3) {
        const g = el('div', 'lms-grid-2');

        const fLang = el('div', 'lms-field');
        fLang.appendChild(el('label', '', 'Language Mode'));
        const selLang = el('select', 'lms-input');
        V562_LANG_MODES.forEach(([v, l]) => {
          const o = el('option', '', l); o.value = v; if (draft.language_mode === v) o.selected = true; selLang.appendChild(o);
        });
        selLang.addEventListener('change', () => { draft.language_mode = selLang.value; });
        fLang.appendChild(selLang);

        const fStyle = el('div', 'lms-field');
        fStyle.appendChild(el('label', '', 'Learning Style'));
        const selStyle = el('select', 'lms-input');
        V562_LEARNING_STYLES.forEach(([v, l]) => {
          const o = el('option', '', l); o.value = v; if (draft.learning_style === v) o.selected = true; selStyle.appendChild(o);
        });
        selStyle.addEventListener('change', () => { draft.learning_style = selStyle.value; });
        fStyle.appendChild(selStyle);

        const fHrs = el('div', 'lms-field');
        fHrs.appendChild(el('label', '', 'Daily Study Hours'));
        const selHrs = el('select', 'lms-input');
        ['1-2 hrs', '2-4 hrs', '4-6 hrs', '6+ hrs (Full-Time)'].forEach((h) => {
          const o = el('option', '', h); o.value = h; if (draft.daily_study_hours === h) o.selected = true; selHrs.appendChild(o);
        });
        selHrs.addEventListener('change', () => { draft.daily_study_hours = selHrs.value; });
        fHrs.appendChild(selHrs);

        const fSlot = el('div', 'lms-field');
        fSlot.appendChild(el('label', '', 'Preferred Study Slot'));
        const selSlot = el('select', 'lms-input');
        V562_STUDY_SLOTS.forEach(([v, l]) => {
          const o = el('option', '', l); o.value = v; if (draft.study_slot === v) o.selected = true; selSlot.appendChild(o);
        });
        selSlot.addEventListener('change', () => { draft.study_slot = selSlot.value; });
        fSlot.appendChild(selSlot);

        g.append(fLang, fStyle, fHrs, fSlot);
        form.appendChild(g);

        const fMode = el('div', 'lms-field');
        fMode.appendChild(el('label', '', 'Workspace Mode'));
        const mRow = el('div', 'lms-v561-mode-group');
        [
          ['study', '📚 Study Mode'],
          ['balanced', '⚖️ Balanced'],
          ['application', '📝 Application Mode'],
          ['career_discovery', '🧭 Career Discovery']
        ].forEach(([m, lbl]) => {
          const disabled = isMinorDraft && m !== 'study';
          const b = el('button', 'lms-strip-pill' + (draft.workspace_mode === m ? ' is-active' : ''), lbl);
          b.type = 'button';
          b.disabled = disabled;
          b.addEventListener('click', () => { draft.workspace_mode = m; paintStep(); });
          mRow.appendChild(b);
        });
        fMode.appendChild(mRow);
        form.appendChild(fMode);

        // Optional 45-Sec 3-Question Pulse Check
        const pulseBox = el('div', 'lms-v562-pulse-box');
        const pHead = el('div', 'lms-sec-head');
        pHead.appendChild(el('strong', '', `⚡ Optional 45-Sec Pulse Check (Level: ${draft.calibration_level})`));
        const pTog = el('button', 'lms-btn lms-btn--sm', draft.pulse_open ? 'Hide Pulse Check' : 'Take 3-Q Pulse Check');
        pTog.type = 'button';
        pTog.addEventListener('click', () => { draft.pulse_open = !draft.pulse_open; paintStep(); });
        pHead.appendChild(pTog);
        pulseBox.appendChild(pHead);

        if (draft.pulse_open) {
          const qs = pickPulseQuestionsForSubjects(draft.weak_subjects);
          qs.forEach((pq, qi) => {
            pulseBox.appendChild(el('div', 'lms-row__title', `Q${qi + 1}. ${pq.q}`));
            const cg = el('div', 'lms-chip-group');
            pq.opts.forEach((optTxt, oi) => {
              const sel = draft.pulse_answers[qi] === oi;
              const ob = el('button', 'lms-chip' + (sel ? ' is-selected' : ''), optTxt);
              ob.type = 'button';
              ob.addEventListener('click', () => {
                draft.pulse_answers[qi] = oi;
                let sc = 0;
                qs.forEach((qq, k) => { if (draft.pulse_answers[k] === qq.ans) sc += 1; });
                draft.pulse_score = sc;
                draft.calibration_level = sc <= 1 ? 'foundation' : (sc === 2 ? 'practice' : 'revision');
                paintStep();
              });
              cg.appendChild(ob);
            });
            pulseBox.appendChild(cg);
          });
          if (draft.pulse_score !== null) {
            pulseBox.appendChild(el('div', 'lms-toast', `Pulse Score: ${draft.pulse_score}/3 -> Calibration set to "${draft.calibration_level.toUpperCase()}".`));
          }
        }
        form.appendChild(pulseBox);
      } else {
        // Step 4: Alerts & DPDP Consent
        const aLbl = el('label', 'lms-check-row');
        const aChk = document.createElement('input');
        aChk.type = 'checkbox';
        aChk.checked = draft.closing_alerts_enabled;
        aChk.addEventListener('change', () => { draft.closing_alerts_enabled = aChk.checked; });
        aLbl.append(aChk, el('span', '', '72-Hour Closing Deadline Alerts — highlight matched jobs & schemes closing within 72 hours.'));
        form.appendChild(aLbl);

        const dLbl = el('label', 'lms-check-row');
        const dChk = document.createElement('input');
        dChk.type = 'checkbox';
        dChk.checked = draft.weekly_digest_enabled;
        dChk.addEventListener('change', () => { draft.weekly_digest_enabled = dChk.checked; });
        dLbl.append(dChk, el('span', '', 'Weekly Resend Email Digest — opt in to receive a weekly Odisha Jobs, Exams & Schemes summary.'));
        form.appendChild(dLbl);

        const cLbl = el('label', 'lms-check-row');
        const cChk = document.createElement('input');
        cChk.type = 'checkbox';
        cChk.checked = isMinorDraft ? false : draft.ai_personalization_consent;
        cChk.disabled = isMinorDraft;
        cChk.addEventListener('change', () => { draft.ai_personalization_consent = cChk.checked; });
        cLbl.append(cChk, el('span', '', isMinorDraft
          ? 'DPDP Rules 2025 Minor Protection: AI profiling is automatically disabled for learners under 18 (deterministic study workspace active).'
          : 'DPDP Rules 2025: Allow AI-Assisted Study Roadmap & Notice Decoding (toggle off anytime for deterministic mode).'));
        form.appendChild(cLbl);

        const sum = el('div', 'lms-dpdp-notice');
        sum.appendChild(el('strong', '', 'Ready to Transform Your Workspace'));
        sum.appendChild(el('div', '', `Age: ${draft.age_years} · ${draft.home_district}, ${draft.state_ut} · ${draft.qualification} (${draft.category}) · ${draft.current_stage} · Level: ${draft.calibration_level} · ${draft.weak_subjects.length} subjects`));
        form.appendChild(sum);
      }

      const nav = el('div', 'lms-inline-actions');
      if (draft.step > 1) {
        const bPrev = el('button', 'lms-btn lms-btn--sm', '← Previous');
        bPrev.type = 'button';
        bPrev.addEventListener('click', () => { draft.step -= 1; paintStep(); });
        nav.appendChild(bPrev);
      }
      if (draft.step < 4) {
        const bNext = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Next Step →');
        bNext.type = 'button';
        bNext.addEventListener('click', () => { draft.step += 1; paintStep(); });
        nav.appendChild(bNext);
      } else {
        const bGo = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '✦ Assemble My Dashboard');
        bGo.type = 'submit';
        nav.appendChild(bGo);
      }
      form.appendChild(nav);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        submitWizard();
      });
      modal.appendChild(form);
    }

    paintStep();
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
    document.body.appendChild(backdrop);
  }

  function renderOverview(frag) {
    try {
      const errCode = new URLSearchParams(window.location.search).get('error');
      const errMsgs = {
        google_not_configured: 'Google sign-in is not configured on this environment yet. Please use your email and password.',
        google_auth_failed: 'Google sign-in could not be completed. Please try again or use your email and password.',
        google_admin_blocked: 'Staff and admin accounts must sign in through the dedicated Admin portal.',
        account_restricted: 'Your candidate account is currently suspended or restricted. Please contact support.'
      };
      if (errCode && errMsgs[errCode]) {
        const eb = el('div', 'lms-toast lms-toast--err', errMsgs[errCode]);
        frag.appendChild(eb);
      }
    } catch {}

    const bp = state.blueprint;
    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const isHi = state.lang === 'hi' || state.languageMode === 'hi';
    const prefs = state.studentPreferences || {};
    const name = resolveGreetingName();
    const examsArr = safeJsonArray(prefs.target_exams_json, []);
    const activePresetObj = (state.presets || []).find((p) => p.id === prefs.active_preset_id);
    const activeTrackName = getCanonicalActiveTrackName() || 'Select Track';

    // v568 Light, Airy 'Quiet Chrome' Workspace Header (borderless on warm stone canvas)
    const header = el('header', 'lms-v568-header');
    const hRow = el('div', 'lms-v568-header__row');

    // Left: 2-line IST Greeting + Quiet Metadata Line (Age · Category · District + Edit Pencil + Updated X ago + Refresh icon)
    const hLeft = el('div', 'lms-v568-header__left');
    hLeft.appendChild(el('h1', 'lms-v568-greeting', buildLocalizedIstGreeting(name)));

    const quickAge = prefs.age_years || (state.ageProfile && state.ageProfile.ageYears) || '';
    const quickCat = prefs.category || (state.ageProfile && state.ageProfile.category) || 'UR';
    const quickDist = state.homeDistrict || prefs.home_district || 'Khordha';

    const metaLine = el('div', 'lms-v568-meta-line');
    const qeWrap = el('div', 'lms-v567-qe-wrap');
    const qeSummary = el('span', '', `${quickAge ? quickAge + ' yrs · ' : ''}${quickCat} · ${quickDist}`);
    const qeBtn = el('button', 'lms-v568-icon-mini lms-v567-qe-btn');
    qeBtn.type = 'button';
    qeBtn.title = 'Quick-edit Age, District, or Category';
    qeBtn.setAttribute('aria-label', 'Quick-edit Age, District, or Category');
    qeBtn.setAttribute('aria-expanded', state.quickEditOpen ? 'true' : 'false');
    qeBtn.appendChild(svgIcon('edit', 'lms-svg-ico--sm'));
    const qePop = el('div', 'lms-v567-quick-edit-pop');
    qePop.setAttribute('role', 'dialog');
    qePop.setAttribute('aria-label', 'Quick edit profile field');
    qePop.hidden = !state.quickEditOpen;
    qeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      state.quickEditOpen = !state.quickEditOpen;
      qePop.hidden = !state.quickEditOpen;
      qeBtn.setAttribute('aria-expanded', state.quickEditOpen ? 'true' : 'false');
    });
    const qeForm = el('form', 'lms-form');
    qeForm.addEventListener('click', (ev) => ev.stopPropagation());
    const qeTitle = el('strong', '');
    qeTitle.appendChild(icoLabel('edit', 'Quick-Edit Profile', 'lms-svg-ico--sm'));
    qeForm.appendChild(qeTitle);
    const qAgeIn = el('input', 'lms-input');
    qAgeIn.type = 'number'; qAgeIn.min = '14'; qAgeIn.max = '65';
    qAgeIn.value = String(quickAge || 23);
    qAgeIn.setAttribute('aria-label', 'Quick edit numeric age');
    const qCatSel = el('select', 'lms-input');
    qCatSel.setAttribute('aria-label', 'Quick edit category');
    V562_CATEGORIES.forEach((c) => { const o = el('option', '', c); o.value = c; if (c === quickCat) o.selected = true; qCatSel.appendChild(o); });
    const qDistSel = el('select', 'lms-input');
    qDistSel.setAttribute('aria-label', 'Quick edit Odisha district');
    V561_DISTRICTS.forEach((d) => { const o = el('option', '', d); o.value = d; if (d === quickDist) o.selected = true; qDistSel.appendChild(o); });
    const qActs = el('div', 'lms-inline-actions');
    const qSave = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Save');
    qSave.type = 'submit';
    const qCancel = el('button', 'lms-btn lms-btn--sm', 'Cancel');
    qCancel.type = 'button';
    qCancel.addEventListener('click', () => { state.quickEditOpen = false; qePop.hidden = true; });
    qActs.append(qSave, qCancel);
    qeForm.append(el('label', '', 'Age (14–65)'), qAgeIn, el('label', '', 'Category'), qCatSel, el('label', '', 'District'), qDistSel, qActs);
    qeForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      saveQuickInlineProfileField({ age_years: qAgeIn.value, category: qCatSel.value, home_district: qDistSel.value });
    });
    qePop.appendChild(qeForm);
    qeWrap.append(qeSummary, qeBtn, qePop);

    const refreshPlanBtn = el('button', 'lms-v571-sync-pill');
    refreshPlanBtn.type = 'button';
    refreshPlanBtn.title = 'Sync Now — Refresh Plan & live matches from D1';
    refreshPlanBtn.setAttribute('aria-label', 'Sync Now');
    setBtnIcoText(refreshPlanBtn, 'refresh', 'Sync Now', 'lms-svg-ico--sm');
    refreshPlanBtn.addEventListener('click', refreshAiBlueprintNow);

    const syncMetaGroup = el('span', 'lms-v571-meta-sync-group');
    syncMetaGroup.append(
      el('span', '', formatTimeAgoShort(bp && bp.generated_at)),
      refreshPlanBtn
    );

    metaLine.append(
      qeWrap,
      el('span', 'lms-v568-meta-dot', '·'),
      syncMetaGroup
    );
    hLeft.appendChild(metaLine);

    // Right: Active Track Dropdown Switcher + Compact Utility Cluster (⌘K, Language, Copy Profile icon, Quiet Sync Dot)
    const hRight = el('div', 'lms-v568-header__right');

    const trackWrap = el('div', 'lms-v566-track-dd-wrap');
    const trackBtn = el('button', 'lms-v568-track-trigger lms-v566-track-btn');
    trackBtn.type = 'button';
    trackBtn.setAttribute('aria-haspopup', 'menu');
    trackBtn.setAttribute('aria-expanded', state.presetMenuOpen ? 'true' : 'false');
    trackBtn.append(
      svgIcon('compass', 'lms-svg-ico--sm lms-svg-ico--emerald'),
      el('span', 'lms-v568-track-trigger-lbl', `Active Track: ${activeTrackName.slice(0, 26)}`),
      svgIcon('chevronDown', 'lms-svg-ico--sm')
    );
    const trackMenu = el('div', 'lms-v566-track-menu');
    trackMenu.setAttribute('role', 'menu');
    trackMenu.hidden = !state.presetMenuOpen;
    trackBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      state.presetMenuOpen = !state.presetMenuOpen;
      trackMenu.hidden = !state.presetMenuOpen;
      trackBtn.setAttribute('aria-expanded', state.presetMenuOpen ? 'true' : 'false');
    });

    const activePresetId = prefs.active_preset_id || '';
    if (Array.isArray(state.presets) && state.presets.length) {
      trackMenu.appendChild(el('div', 'lms-v566-menu-hd', 'Saved Persona Presets'));
      state.presets.forEach((pr) => {
        const isAct = activePresetId === pr.id;
        const pRow = el('div', 'lms-v566-menu-row');
        const pBtn = el('button', 'lms-pop-item' + (isAct ? ' is-active' : ''), `${isAct ? '★ ' : ''}${pr.preset_name}`);
        pBtn.type = 'button';
        pBtn.setAttribute('role', 'menuitem');
        pBtn.addEventListener('click', () => { state.presetMenuOpen = false; switchPreset(pr.id); });
        pRow.appendChild(pBtn);
        const delB = el('button', 'lms-btn lms-btn--sm', '×');
        delB.type = 'button';
        delB.setAttribute('aria-label', `Delete preset ${pr.preset_name}`);
        delB.addEventListener('click', (ev) => { ev.stopPropagation(); state.presetMenuOpen = false; deletePreset(pr.id); });
        pRow.appendChild(delB);
        trackMenu.appendChild(pRow);
      });
    } else {
      trackMenu.appendChild(el('div', 'lms-v566-menu-hd', 'No saved presets yet (max 3)'));
    }

    if ((state.presets || []).length < 3) {
      const savePrBtn = el('button', 'lms-pop-item', '+ Save Preset');
      savePrBtn.type = 'button';
      savePrBtn.setAttribute('role', 'menuitem');
      savePrBtn.addEventListener('click', () => { state.presetMenuOpen = false; saveCurrentAsPreset(); });
      trackMenu.appendChild(savePrBtn);
    }
    const manageBtn = el('button', 'lms-pop-item', 'Calibrate Profile · Re-Customize with AI');
    manageBtn.type = 'button';
    manageBtn.setAttribute('role', 'menuitem');
    manageBtn.addEventListener('click', () => { state.presetMenuOpen = false; openPreferenceWizardModal(); });
    trackMenu.appendChild(manageBtn);

    trackWrap.append(trackBtn, trackMenu);

    const utilCluster = el('div', 'lms-v568-util-cluster');

    const langSel = el('select', 'lms-v562-select-sm');
    langSel.setAttribute('aria-label', 'Workspace language mode');
    V562_LANG_MODES.forEach(([v, l]) => {
      const o = el('option', '', l);
      o.value = v;
      if (state.languageMode === v) o.selected = true;
      langSel.appendChild(o);
    });
    langSel.addEventListener('change', () => switchLanguageMode(langSel.value));

    const copyProfBtn = el('button', 'lms-v568-icon-mini');
    copyProfBtn.type = 'button';
    copyProfBtn.title = 'Copy Profile Summary';
    copyProfBtn.setAttribute('aria-label', 'Copy Profile Summary');
    copyProfBtn.appendChild(svgIcon('copy', 'lms-svg-ico--sm'));
    copyProfBtn.addEventListener('click', copyProfileSummaryToClipboard);

    utilCluster.append(langSel, copyProfBtn);

    const needsSyncBanner = Boolean(state.isOffline || (state.offlineQueue && state.offlineQueue.length > 0));
    if (!needsSyncBanner) {
      const quietDot = el('span', 'lms-v568-sync-dot-btn lms-v566-quiet-dot');
      quietDot.title = 'Pocket Dashboard Synced with D1';
      quietDot.setAttribute('aria-label', 'Pocket Dashboard Synced');
      quietDot.appendChild(el('span', 'lms-v566-dot-green'));
      utilCluster.appendChild(quietDot);
    } else {
      const offPill = el('span', 'lms-v562-offline-pill is-offline', state.isOffline ? `Offline (${state.offlineQueue.length})` : `${state.offlineQueue.length} queued`);
      utilCluster.appendChild(offPill);
    }

    hRight.append(trackWrap, utilCluster);
    hRow.append(hLeft, hRight);
    header.appendChild(hRow);

    // Expandable Offline / Queued Writes Banner ONLY when offline or syncing
    if (needsSyncBanner) {
      const syncBanner = el('div', 'lms-v566-sync-banner');
      syncBanner.appendChild(el('span', '', state.isOffline
        ? `Offline Pocket Mode active — ${state.offlineQueue.length} change(s) stored locally.`
        : `${state.offlineQueue.length} offline change(s) ready to sync with Cloudflare D1.`));
      const syncNowBtn = el('button', 'lms-btn lms-btn--sm');
      setBtnIcoText(syncNowBtn, 'refresh', 'Sync Now', 'lms-svg-ico--sm');
      syncNowBtn.type = 'button';
      syncNowBtn.addEventListener('click', async () => {
        await flushOfflineQueue();
        await hydrateLiveD1();
        renderAllSurfaces();
        showUndoToast('Pocket Dashboard synced!');
      });
      syncBanner.appendChild(syncNowBtn);
      header.appendChild(syncBanner);
    }

    if (prefs.mentor_banner) {
      header.appendChild(el('div', 'lms-dpdp-notice', `Mentor Note (${prefs.exam_track || 'CSOdisha'}): ${prefs.mentor_banner}`));
    }

    // Quiet, Low-Contrast Segmented Mode Tab Strip right beneath header
    const modeBar = el('div', 'lms-v568-mode-bar');
    const modeGrp = el('div', 'lms-v568-mode-strip');
    modeGrp.setAttribute('role', 'tablist');
    modeGrp.setAttribute('aria-label', 'Workspace Mode Switch');
    [
      ['study', 'book', 'Study Mode', 'Prioritizes Daily Study Roadmap, Syllabus & PYQ Drills at the top.'],
      ['balanced', 'layers', 'Balanced', 'Balances Daily Roadmap, Active Matched Drives & Career Unlocks.'],
      ['application', 'target', 'Application Mode', 'Brings Active Matched Drives, Apply links & 72h Deadlines to the top.'],
      ['career_discovery', 'compass', 'Career Discovery', 'Highlights What Unlocks Next career paths & eligibility bridges first.']
    ].forEach(([mKey, mIco, mLbl, mTip]) => {
      const mBtn = el('button', 'lms-v568-mode-tab lms-v567-tip-pill' + (state.workspaceMode === mKey ? ' is-active' : ''));
      mBtn.type = 'button';
      mBtn.setAttribute('role', 'tab');
      mBtn.setAttribute('aria-selected', state.workspaceMode === mKey ? 'true' : 'false');
      mBtn.title = mTip;
      mBtn.setAttribute('data-tooltip', mTip);
      mBtn.setAttribute('aria-label', `${mLbl} — ${mTip}`);
      mBtn.disabled = Boolean(state.minorSafeMode && mKey !== 'study');
      mBtn.append(svgIcon(mIco, 'lms-svg-ico--sm'), document.createTextNode(mLbl));
      mBtn.addEventListener('click', () => switchWorkspaceMode(mKey));
      modeGrp.appendChild(mBtn);
    });
    modeBar.appendChild(modeGrp);
    header.appendChild(modeBar);
    frag.appendChild(header);

    // v565 Living Civic Bento 3-Tile Strip: Filled Emerald SVG Readiness Ring | 7-Day Proportional Mini-Bars | Live <72h Urgency Card
    const bento = el('section', 'lms-v564-bento-grid');
    bento.setAttribute('aria-label', 'Key Readiness and Momentum Metrics');
    const activeAssignList = getActiveTrackAssignments();
    const pendingAssign = activeAssignList.filter((a) => !a.done).length;
    const docsList = state.docChecklist.length ? state.docChecklist : V562_DEFAULT_DOCS;
    const docsDone = docsList.filter((d) => Boolean(d.checked)).length;
    const sylSum = getSyllabusReadinessSummary();
    const sylUnits = sylSum.units;
    const sylReady = sylSum.readyCount;
    const readinessVal = Math.max(0, Math.min(100, Number(state.readinessScore || computeProfileAccuracyPct())));
    const activeMatchedPair = getActiveMatchedJobs();
    const activeMatchedCount = activeMatchedPair.strict.length;
    const liveClosing72h = activeMatchedPair.strict.concat(activeMatchedPair.near).filter((j) => {
      const dl = daysUntilIst(j.last_date);
      return dl !== null && dl >= 0 && dl <= 3;
    }).length;
    const displayClosing72h = Math.max(liveClosing72h, Number(state.closingSoon72hCount || 0));

    // Tile 1: Filled Emerald Exam Readiness SVG Ring + Formula Breakdown + Clickable Docs/Syllabus Shortcuts + Milestone Shimmer (50/75/100%)
    const isInitialSkel = !state.d1Hydrated && !state.studentPreferences && !state.blueprint;
    const milestoneTier = readinessVal >= 100 ? '100' : (readinessVal >= 75 ? '75' : (readinessVal >= 50 ? '50' : ''));
    const t1 = el('div', 'lms-v564-bento-tile lms-v564-bento-tile--teal' + (milestoneTier ? ' lms-v567-milestone-shimmer' : ''));
    if (milestoneTier) t1.setAttribute('data-milestone', milestoneTier);
    const t1Head = el('div', 'lms-v565-tile-head');
    t1Head.appendChild(el('div', 'lms-kpi__label', isOr ? 'ପ୍ରସ୍ତୁତି ରିଙ୍ଗ୍' : (isHi ? 'तैयारी रिंग' : 'Exam Readiness Ring')));
    const formulaBtn = el('button', 'lms-v565-info-pill', state.readinessBreakdownOpen ? 'Hide ▾' : 'Formula ⓘ');
    formulaBtn.type = 'button';
    formulaBtn.setAttribute('aria-expanded', state.readinessBreakdownOpen ? 'true' : 'false');
    formulaBtn.title = 'Profile 20% + Documents 35% + Roadmap 25% + Drills 20%';
    formulaBtn.addEventListener('click', () => {
      state.readinessBreakdownOpen = !state.readinessBreakdownOpen;
      renderCenter();
    });
    t1Head.appendChild(formulaBtn);
    t1.appendChild(t1Head);

    if (isInitialSkel) {
      t1.appendChild(el('div', 'lms-skeleton lms-skeleton--tile'));
    } else {
      const ringRow = el('div', 'lms-v564-ring-wrap');
      const svgNs = 'http://www.w3.org/2000/svg';
      const svgR = document.createElementNS(svgNs, 'svg');
      svgR.setAttribute('viewBox', '0 0 80 80');
      svgR.setAttribute('class', 'lms-v564-svg-ring');
      svgR.setAttribute('role', 'img');
      svgR.setAttribute('aria-label', `Exam readiness ${readinessVal} percent`);
      const rTrk = document.createElementNS(svgNs, 'circle');
      rTrk.setAttribute('cx', '40'); rTrk.setAttribute('cy', '40'); rTrk.setAttribute('r', '32');
      rTrk.setAttribute('class', 'lms-v564-ring-track');
      const rFil = document.createElementNS(svgNs, 'circle');
      rFil.setAttribute('cx', '40'); rFil.setAttribute('cy', '40'); rFil.setAttribute('r', '32');
      rFil.setAttribute('class', 'lms-v564-ring-fill lms-v565-ring-emerald');
      const rCirc = 2 * Math.PI * 32;
      rFil.setAttribute('stroke-dasharray', rCirc.toFixed(1));
      rFil.setAttribute('stroke-dashoffset', (rCirc * (1 - readinessVal / 100)).toFixed(1));
      svgR.append(rTrk, rFil);
      const rMeta = el('div', 'lms-v565-ring-meta');
      rMeta.appendChild(el('div', 'lms-v564-ring-num', `${readinessVal}%${milestoneTier ? ' ★' : ''}`));
      const scRow = el('div', 'lms-v565-shortcut-row');
      const docsBtn = el('button', 'lms-v565-shortcut-link', `Docs ${docsDone}/${docsList.length} →`);
      docsBtn.type = 'button';
      docsBtn.addEventListener('click', () => setView('dv_shield'));
      const sylBtn = el('button', 'lms-v565-shortcut-link', `Syllabus ${sylReady}/${Math.max(1, sylUnits.length)} →`);
      sylBtn.type = 'button';
      sylBtn.addEventListener('click', () => setView('syllabus'));
      scRow.append(docsBtn, sylBtn);
      rMeta.appendChild(scRow);
      ringRow.append(svgR, rMeta);
      t1.appendChild(ringRow);
      if (state.readinessBreakdownOpen) {
        t1.appendChild(el('div', 'lms-v565-formula-box', 'Score Formula: Profile Calibration (20%) · DV Docs Vault (35%) · Daily Roadmap (25%) · Drills & Quiz (20%)'));
      }
    }
    bento.appendChild(t1);

    // Tile 2: 7-Day Study Momentum Proportional Mini-Bars + Today Highlight + Weekly Goal
    const t2 = el('div', 'lms-v564-bento-tile lms-v564-bento-tile--emerald');
    const weeklyGoal = getWeeklyGoalMinutes();
    const todayLocalIso = formatIsoDate(new Date());
    let weekMins = 0;
    const days7 = [];
    for (let i = 6; i >= 0; i--) {
      const dObj = new Date();
      dObj.setDate(dObj.getDate() - i);
      const iso = formatIsoDate(dObj);
      const m = Number(state.focusMinutesByDate[iso] || 0);
      weekMins += m;
      days7.push({ iso, isToday: iso === todayLocalIso, lbl: dObj.toLocaleDateString('en-IN', { weekday: 'narrow' }), mins: m });
    }
    const maxDayMin = Math.max(45, ...days7.map((d) => d.mins));
    const t2Head = el('div', 'lms-v565-tile-head');
    t2Head.appendChild(el('div', 'lms-kpi__label', '7-Day Study Momentum'));
    t2Head.appendChild(el('span', 'lms-tag lms-tag--ok lms-v564-tabular', `${weekMins}m / ${weeklyGoal}m`));
    t2.appendChild(t2Head);
    if (isInitialSkel) {
      t2.appendChild(el('div', 'lms-skeleton lms-skeleton--tile'));
    } else {
      const mRow = el('div', 'lms-v564-momentum-row');
      days7.forEach((d) => {
        const col = el('div', 'lms-v564-day-col' + (d.isToday ? ' is-today-col' : ''));
        const barShell = el('div', 'lms-v565-bar-shell');
        const pctH = d.mins > 0 ? Math.max(20, Math.round((d.mins / maxDayMin) * 100)) : 10;
        const bar = el('div', `lms-v565-bar-fill ${pctToHeightClass(pctH)}${d.mins > 0 ? ' is-logged' : ''}${d.isToday ? ' is-today' : ''}`);
        bar.title = `${d.iso}: ${d.mins} min logged`;
        barShell.appendChild(bar);
        col.append(barShell, el('span', 'lms-v564-day-lbl', d.isToday ? 'Today' : d.lbl));
        mRow.appendChild(col);
      });
      t2.appendChild(mRow);
      t2.appendChild(el('div', 'lms-row__meta', `Pending Focus Milestones: ${pendingAssign}/${activeAssignList.length}`));
    }
    bento.appendChild(t2);

    // Tile 3: Smart Deadline KPI Card (<72h urgency or dynamic nearest active drive countdown) + Exam T-XX Chip
    const t3 = el('div', 'lms-v564-bento-tile lms-v564-bento-tile--amber');
    const t3Head = el('div', 'lms-v565-tile-head');
    t3Head.appendChild(el('div', 'lms-kpi__label', '<72h Urgency & Track Brief'));
    const nextExamCd = getUpcomingTrackExamCountdown();
    if (nextExamCd) {
      const cdChip = el('span', 'lms-tag lms-tag--info lms-v564-tabular');
      cdChip.appendChild(icoLabel('clock', `T-${nextExamCd.days} Days`, 'lms-svg-ico--sm'));
      cdChip.title = `${nextExamCd.label} (${nextExamCd.date})`;
      t3Head.appendChild(cdChip);
    }
    t3.appendChild(t3Head);
    if (isInitialSkel) {
      t3.appendChild(el('div', 'lms-skeleton lms-skeleton--tile'));
    } else {
      const closedCount = getRecentlyClosedJobsList().length;
      const totalActiveMatched = activeMatchedCount > 0 ? activeMatchedCount : activeMatchedPair.near.length;
      const driveNoun = totalActiveMatched === 1 ? 'Drive' : 'Drives';
      const nearestDrive = getNearestActiveDriveDeadline(activeMatchedPair.strict, activeMatchedPair.near);
      let kpiHeadline = '0 Closing in 72h';
      let kpiSubtitle = `${totalActiveMatched} Active Matched ${driveNoun} · ${closedCount} Recently Closed`;
      let kpiIcon = 'checkCircle';
      let kpiIconCls = 'lms-svg-ico--emerald';
      let urgencyCls = 'lms-v565-urgency-val lms-v565-urgency--calm';
      let kpiTooltip = '';

      if (displayClosing72h > 0) {
        kpiHeadline = `${displayClosing72h} Closing in 72h`;
        kpiIcon = 'flame';
        kpiIconCls = 'lms-svg-ico--amber';
        urgencyCls = 'lms-v565-urgency-val lms-v565-urgency--alert';
      } else if (totalActiveMatched >= 1) {
        if (nearestDrive && nearestDrive.days !== null) {
          kpiHeadline = nearestDrive.days === 0
            ? `${totalActiveMatched} Active · Closes Today`
            : `Next: ${nearestDrive.days} ${nearestDrive.days === 1 ? 'Day' : 'Days'}`;
          kpiIcon = 'clock';
          kpiIconCls = nearestDrive.days <= 10 ? 'lms-svg-ico--amber' : 'lms-svg-ico--emerald';
          urgencyCls = nearestDrive.days <= 10 ? 'lms-v565-urgency-val lms-v571-urgency--upcoming' : 'lms-v565-urgency-val lms-v565-urgency--calm';
          kpiTooltip = `${nearestDrive.label} (Last Date: ${nearestDrive.lastDate})`;
        } else {
          kpiHeadline = `${totalActiveMatched} Active ${driveNoun}`;
          kpiIcon = 'clock';
          kpiIconCls = 'lms-svg-ico--emerald';
        }
        kpiSubtitle = `0 closing in 72h · ${closedCount} Recently Closed`;
      }

      const urgencyBox = el('div', urgencyCls);
      if (kpiTooltip) urgencyBox.title = kpiTooltip;
      urgencyBox.appendChild(icoLabel(kpiIcon, kpiHeadline, kpiIconCls));
      t3.appendChild(urgencyBox);
      t3.appendChild(el('div', 'lms-row__meta lms-v564-tabular', kpiSubtitle));
      const uActs = el('div', 'lms-inline-actions');
      const goDrives = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Drives & Tracker');
      goDrives.type = 'button';
      goDrives.addEventListener('click', () => setView('drives'));
      const goDossier = el('button', 'lms-btn lms-btn--sm', 'Track Dossier');
      goDossier.type = 'button';
      goDossier.addEventListener('click', () => setView('dossier'));
      uActs.append(goDrives, goDossier);
      t3.appendChild(uActs);
    }
    bento.appendChild(t3);
    frag.appendChild(bento);

    // Modular twin-engine sections reordered live by Workspace Mode
    const sectionBuilders = {
      eligibility_window: () => {
        const ew = state.eligibilityWindow || (state.ageProfile ? {
          ageYears: state.ageProfile.ageYears,
          isMinor: state.ageProfile.isMinor,
          category: state.ageProfile.category,
          relaxationLabel: state.ageProfile.relaxationLabel,
          feeWaiverHint: state.ageProfile.feeWaiverHint,
          closingSoon72hCount: state.closingSoon72hCount,
          strictMatchedCount: state.eligibleJobs.length,
          stateUt: state.stateUt,
          homeDistrict: state.homeDistrict
        } : null);
        if (!ew) return null;
        const card = el('section', 'lms-card');
        const head = el('div', 'lms-sec-head');
        head.appendChild(el('h2', 'lms-sec-title', isOr ? '🛡️ ସକ୍ରିୟ ଯୋଗ୍ୟତା ସୂଚନା' : (isHi ? '🛡️ सक्रिय पात्रता सारांश' : '🛡️ Active Eligibility Window')));
        const drillBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '⚡ 5-MCQ Daily Drill');
        drillBtn.type = 'button';
        drillBtn.addEventListener('click', () => openDailyMicroQuizModal());
        head.appendChild(drillBtn);
        card.appendChild(head);

        const strip = el('div', 'lms-v562-elig-strip');
        if (ew.ageYears) strip.appendChild(el('span', 'lms-tag lms-tag--ok', `Age: ${ew.ageYears} yrs`));
        if (ew.relaxationLabel) strip.appendChild(el('span', 'lms-tag lms-tag--info', ew.relaxationLabel));
        strip.appendChild(el('span', 'lms-tag', `${ew.homeDistrict || state.homeDistrict}, ${ew.stateUt || state.stateUt}`));
        strip.appendChild(el('span', 'lms-tag ' + (ew.closingSoon72hCount > 0 ? 'lms-tag--warn' : 'lms-tag--ok'), `72h Closing: ${ew.closingSoon72hCount || 0}`));
        if (ew.isMinor) strip.appendChild(el('span', 'lms-tag lms-tag--warn', 'DPDP Minor Safe-Mode (Deterministic)'));
        card.appendChild(strip);
        if (ew.feeWaiverHint) {
          card.appendChild(el('div', 'lms-row__meta', `Fee & Relaxation Note: ${ew.feeWaiverHint}`));
        }
        return card;
      },
      roadmap: () => {
        const baseTasks = (bp && Array.isArray(bp.daily_roadmap)) ? bp.daily_roadmap : [];
        const customTasks = Array.isArray(state.customRoadmapGoals) ? state.customRoadmapGoals : [];
        const allRawTasks = baseTasks.concat(customTasks);
        if (!allRawTasks.length && !bp) return null;

        const todayIst = state.todayIst || getTodayIstIso();
        const activeTodayTasks = allRawTasks.filter((tk) => !isRoadmapTaskDeferredToday(tk.id));
        const deferredCount = allRawTasks.length - activeTodayTasks.length;
        const pendingTasks = activeTodayTasks.filter((tk) => !tk.done);
        const completedTasks = activeTodayTasks.filter((tk) => Boolean(tk.done));
        const doneCount = completedTasks.length;
        const totalCount = Math.max(1, activeTodayTasks.length);
        const pctDone = Math.round((doneCount / totalCount) * 100);

        // Total Estimated Study Time (sum of today's tasks)
        const totalEstMins = activeTodayTasks.reduce((acc, tk) => acc + parseRoadmapMinutes(tk.duration), 0);
        const goalHoursLbl = (state.studentPreferences && state.studentPreferences.daily_study_hours) || '2–4 hrs';

        const card = el('section', 'lms-card');
        card.setAttribute('aria-label', 'Personalized Daily Study Roadmap');
        const head = el('div', 'lms-sec-head');
        const hLeft = el('div', 'lms-v565-roadmap-head-left');
        const rTitle = el('h2', 'lms-sec-title');
        rTitle.appendChild(icoLabel('target', isOr ? 'ଦୈନିକ ପ୍ରସ୍ତୁତି ରୋଡମ୍ୟାପ୍' : (isHi ? 'दैनिक अध्ययन रोडमैप' : 'Personalized Daily Study Roadmap'), 'lms-svg-ico--emerald'));
        hLeft.appendChild(rTitle);
        hLeft.appendChild(el('span', `lms-tag ${doneCount === activeTodayTasks.length && activeTodayTasks.length ? 'lms-tag--ok' : 'lms-tag--info'} lms-v564-tabular`, `${doneCount} / ${activeTodayTasks.length} Completed`));
        const estPill = el('span', 'lms-tag lms-v564-tabular');
        estPill.appendChild(icoLabel('clock', `${totalEstMins} mins · Fits ${goalHoursLbl} goal`, 'lms-svg-ico--sm'));
        hLeft.appendChild(estPill);

        const rHeadRight = el('div', 'lms-inline-actions');
        const alreadyRegenToday = state.roadmapRegeneratedDate === todayIst;
        const regenBtn = el('button', 'lms-btn lms-btn--sm');
        setBtnIcoText(regenBtn, alreadyRegenToday ? 'check' : 'refresh', alreadyRegenToday ? 'Refreshed today' : "Regenerate Today's Plan", 'lms-svg-ico--sm');
        regenBtn.type = 'button';
        regenBtn.disabled = alreadyRegenToday;
        regenBtn.title = alreadyRegenToday ? 'Daily plan already refreshed today (1x/day IST cap)' : 'Generate a fresh daily focus plan (1x per IST day)';
        regenBtn.addEventListener('click', regenerateTodaysPlanOnce);
        const qBtn = el('button', 'lms-btn lms-btn--sm');
        setBtnIcoText(qBtn, 'zap', '5-MCQ Drill', 'lms-svg-ico--sm lms-svg-ico--indigo');
        qBtn.type = 'button';
        qBtn.addEventListener('click', () => openDailyMicroQuizModal());
        rHeadRight.append(regenBtn, qBtn, el('span', 'lms-v561-sgi-badge', SGI_BADGE_TEXT));
        head.append(hLeft, rHeadRight);
        card.appendChild(head);

        // Live Roadmap Progress Bar
        const pBarWrap = el('div', 'lms-progress lms-v565-roadmap-bar');
        pBarWrap.setAttribute('role', 'progressbar');
        pBarWrap.setAttribute('aria-valuenow', String(pctDone));
        pBarWrap.setAttribute('aria-valuemin', '0');
        pBarWrap.setAttribute('aria-valuemax', '100');
        pBarWrap.appendChild(el('div', `lms-progress__bar ${pctToClass(pctDone)}`));
        card.appendChild(pBarWrap);

        if (bp && (bp.eligibility_summary_en || bp.eligibility_summary_or)) {
          const sumTxt = cleanDisplayBlueprintText((isOr && bp.eligibility_summary_or) ? bp.eligibility_summary_or : bp.eligibility_summary_en, activeMatchedCount);
          card.appendChild(el('div', 'lms-dpdp-notice', sumTxt));
        }

        const catPillClass = (tagRaw) => {
          const low = String(tagRaw || '').toLowerCase();
          if (/pyq|drill|mock|practice|sprint/.test(low)) return 'lms-cat-pill lms-cat-pill--indigo';
          if (/foundation|focus|revision|custom|study/.test(low)) return 'lms-cat-pill lms-cat-pill--emerald';
          if (/radar|deadline|drive|notice/.test(low)) return 'lms-cat-pill lms-cat-pill--amber';
          return 'lms-cat-pill lms-cat-pill--teal';
        };
        const localizeTag = (tagRaw) => {
          const s = String(tagRaw || 'Study');
          if (state.languageMode === 'or') {
            if (/foundation/i.test(s)) return 'ମୂଳ ଭିତ୍ତି';
            if (/pyq/i.test(s)) return 'PYQ ଅଭ୍ୟାସ';
            if (/radar/i.test(s)) return 'ଜିଲ୍ଲା ରାଡାର୍';
            if (/current/i.test(s)) return 'ସାମ୍ପ୍ରତିକ';
            if (/career/i.test(s)) return 'କ୍ୟାରିୟର ପଥ';
          }
          if (state.languageMode === 'hi') {
            if (/foundation/i.test(s)) return 'फाउंडेशन';
            if (/pyq/i.test(s)) return 'PYQ अभ्यास';
            if (/radar/i.test(s)) return 'ज़िला रडार';
            if (/current/i.test(s)) return 'समसामयिकी';
            if (/career/i.test(s)) return 'करियर पथ';
          }
          return s;
        };

        const renderTaskRow = (task) => {
          const isCustom = Boolean(task.isCustom);
          const rawTitle = (isOr && task.title_or) ? task.title_or : task.title_en;
          const cleanTitle = cleanDisplayBlueprintText(rawTitle);
          const row = el('div', 'lms-row lms-v565-roadmap-row' + (task.done ? ' lms-v567-row-completed' : ''));
          const lbl = el('label', 'lms-check-row lms-row__main');
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = Boolean(task.done);
          chk.addEventListener('change', () => {
            const nextDone = chk.checked;
            if (isCustom) {
              state.customRoadmapGoals = state.customRoadmapGoals.map((g) => (g.id === task.id ? Object.assign({}, g, { done: nextDone }) : g));
              savePocketDashboard();
              renderCenter();
              showUndoToast(nextDone ? 'Goal completed' : 'Goal reopened', () => {
                state.customRoadmapGoals = state.customRoadmapGoals.map((g) => (g.id === task.id ? Object.assign({}, g, { done: !nextDone }) : g));
                savePocketDashboard();
                renderCenter();
              });
            } else {
              toggleRoadmapTask(task.id, nextDone);
              showUndoToast(nextDone ? 'Roadmap step completed' : 'Roadmap step reopened', () => toggleRoadmapTask(task.id, !nextDone));
            }
          });
          const txtWrap = el('span', 'lms-row__main');
          txtWrap.appendChild(el('span', 'lms-row__title' + (task.done ? ' lms-v561-row-done' : ''), cleanTitle));
          const metaLine = el('div', 'lms-row__meta lms-v565-roadmap-meta');
          metaLine.appendChild(el('span', '', task.duration || '25 min'));
          metaLine.appendChild(el('span', catPillClass(task.tag), localizeTag(task.tag)));
          txtWrap.appendChild(metaLine);
          lbl.append(chk, txtWrap);
          row.appendChild(lbl);

          const rowActs = el('div', 'lms-inline-actions lms-v571-roadmap-acts');
          const durMins = parseRoadmapMinutes(task.duration);
          if (!task.done) {
            const sprintMins = Math.min(45, Math.max(15, durMins));
            const pomoBtn = el('button', 'lms-btn lms-btn--sm lms-v571-row-act-primary');
            setBtnIcoText(pomoBtn, 'play', `${sprintMins}m`, 'lms-svg-ico--sm lms-svg-ico--emerald');
            pomoBtn.type = 'button';
            pomoBtn.title = 'Pin Active Focus Session Strip & start Pomodoro sprint';
            pomoBtn.addEventListener('click', () => startTaskFocusSession(task, sprintMins, cleanTitle));
            rowActs.appendChild(pomoBtn);

            const skipBtn = el('button', 'lms-btn lms-btn--sm lms-v567-defer-btn lms-v571-row-act-secondary');
            setBtnIcoText(skipBtn, 'skipForward', 'Tomorrow', 'lms-svg-ico--sm');
            skipBtn.type = 'button';
            skipBtn.title = 'Skip / shift this task to tomorrow (persisted for today)';
            skipBtn.addEventListener('click', () => deferRoadmapTaskToTomorrow(task.id, cleanTitle));
            rowActs.appendChild(skipBtn);
          }

          if (!isCustom) {
            const openHref = task.href || '/study-library/';
            const openA = el('a', 'lms-btn lms-btn--sm lms-v571-row-act-secondary', '→ Open');
            openA.href = openHref;
            rowActs.appendChild(openA);
          } else {
            const rmBtn = el('button', 'lms-btn lms-btn--sm lms-v571-row-act-secondary', '×');
            rmBtn.type = 'button';
            rmBtn.setAttribute('aria-label', 'Remove custom goal');
            rmBtn.addEventListener('click', () => {
              const removed = task;
              state.customRoadmapGoals = state.customRoadmapGoals.filter((g) => g.id !== task.id);
              savePocketDashboard();
              renderCenter();
              showUndoToast('Custom goal removed', () => {
                state.customRoadmapGoals = state.customRoadmapGoals.concat([removed]);
                savePocketDashboard();
                renderCenter();
              });
            });
            rowActs.appendChild(rmBtn);
          }
          row.appendChild(rowActs);
          return row;
        };

        // Pin unchecked tasks at the top of the Roadmap card
        const list = el('div', 'lms-list');
        if (!pendingTasks.length && completedTasks.length) {
          list.appendChild(el('div', 'lms-toast', '🎉 All active roadmap steps completed for today!'));
        } else {
          pendingTasks.forEach((task) => list.appendChild(renderTaskRow(task)));
        }
        card.appendChild(list);

        // Auto-Collapsed 'Completed Today (N)' muted subgroup at bottom
        if (completedTasks.length) {
          const compWrap = el('div', 'lms-v567-completed-group');
          const compToggle = el('button', 'lms-v567-completed-toggle', `${state.completedRoadmapOpen ? '▾' : '▸'} Completed Today (${completedTasks.length})`);
          compToggle.type = 'button';
          compToggle.setAttribute('aria-expanded', state.completedRoadmapOpen ? 'true' : 'false');
          compToggle.addEventListener('click', () => {
            state.completedRoadmapOpen = !state.completedRoadmapOpen;
            renderCenter();
          });
          compWrap.appendChild(compToggle);
          if (state.completedRoadmapOpen) {
            const cList = el('div', 'lms-list');
            completedTasks.forEach((task) => cList.appendChild(renderTaskRow(task)));
            compWrap.appendChild(cList);
          }
          card.appendChild(compWrap);
        }

        if (deferredCount > 0) {
          const defRow = el('div', 'lms-v567-deferred-note');
          defRow.appendChild(el('span', 'lms-row__meta', `${deferredCount} task(s) shifted to tomorrow.`));
          const resBtn = el('button', 'lms-btn lms-btn--sm', 'Restore Today');
          resBtn.type = 'button';
          resBtn.addEventListener('click', () => {
            delete state.deferredRoadmapByDate[todayIst];
            savePocketDashboard();
            renderCenter();
          });
          defRow.appendChild(resBtn);
          card.appendChild(defRow);
        }

        // + Add Custom Study Goal inline input (persisted in Pocket Dashboard)
        const addForm = el('form', 'lms-v565-add-goal');
        const gIn = el('input', 'lms-input');
        gIn.type = 'text';
        gIn.maxLength = 120;
        gIn.placeholder = '+ Add Custom Study Goal (e.g. Revise Odia Samasa 20m)';
        gIn.setAttribute('aria-label', 'Add custom study goal');
        const gDur = el('select', 'lms-v562-select-sm');
        gDur.setAttribute('aria-label', 'Custom goal duration');
        ['15 min', '25 min', '30 min', '45 min'].forEach((d) => {
          const o = el('option', '', d);
          o.value = d;
          if (d === '25 min') o.selected = true;
          gDur.appendChild(o);
        });
        const gAdd = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '+ Add Goal');
        gAdd.type = 'submit';
        addForm.append(gIn, gDur, gAdd);
        addForm.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const val = gIn.value.trim();
          if (!val) return;
          state.customRoadmapGoals = (state.customRoadmapGoals || []).concat([{
            id: `cg_${Date.now().toString(36)}`,
            title_en: val,
            title_or: val,
            duration: gDur.value || '25 min',
            tag: 'Custom Goal',
            done: false,
            isCustom: true
          }]).slice(-12);
          savePocketDashboard();
          renderCenter();
        });
        card.appendChild(addForm);
        return card;
      },
      eligible_jobs: () => {
        const { strict: strictList, near: nearList } = getActiveMatchedJobs();
        const closedList = getRecentlyClosedJobsList();
        if (!strictList.length && !nearList.length && !closedList.length) return null;
        const card = el('section', 'lms-card');
        card.setAttribute('aria-label', 'Matched Active Jobs and Opportunities');
        const head = el('div', 'lms-sec-head');
        const ap = state.ageProfile;
        const catTxt = ap ? ` · ${ap.relaxationLabel}` : '';
        const jH2 = el('h2', 'lms-sec-title');
        jH2.appendChild(icoLabel('checkCircle', `Active Matched Drives${catTxt}`, 'lms-svg-ico--emerald'));
        head.appendChild(jH2);
        const hActs = el('div', 'lms-inline-actions');
        const toggleStrict = el('button', 'lms-strip-pill' + (!state.showRecentlyClosed && state.strictMatchOnly ? ' is-active' : ''), state.strictMatchOnly ? 'Matched Only' : 'Show All');
        toggleStrict.type = 'button';
        toggleStrict.addEventListener('click', () => {
          if (state.showRecentlyClosed) { state.showRecentlyClosed = false; renderCenter(); return; }
          toggleStrictMatchMode();
        });
        const closedToggle = el('button', 'lms-strip-pill' + (state.showRecentlyClosed ? ' is-active' : ''), `Recently Closed (${closedList.length})`);
        closedToggle.type = 'button';
        closedToggle.addEventListener('click', () => {
          state.showRecentlyClosed = !state.showRecentlyClosed;
          renderCenter();
        });
        const allJobs = el('a', 'lms-btn lms-btn--sm', 'Browse All ↗');
        allJobs.href = '/jobs/';
        hActs.append(toggleStrict, closedToggle, allJobs);
        head.appendChild(hActs);
        card.appendChild(head);

        const displayList = state.showRecentlyClosed
          ? closedList
          : (state.strictMatchOnly ? (strictList.length ? strictList : nearList) : strictList.concat(nearList));

        if (!displayList.length) {
          card.appendChild(el('div', 'lms-empty', state.showRecentlyClosed ? 'No recently closed drives archived.' : 'No active drives matched today. Check Recently Closed or Browse All.'));
          return card;
        }

        const list = el('div', 'lms-list');
        displayList.slice(0, state.strictMatchOnly ? 6 : 10).forEach((j) => {
          const isClosedItem = Boolean(state.showRecentlyClosed || j.isClosed || !isDriveActiveToday(j));
          const driveKey = String(j.id || j.slug || j.title_en);
          const wrap = el('div', 'lms-row lms-v567-drive-card lms-v568-row-clickable' + (isClosedItem ? ' lms-v565-row-closed' : ''));
          wrap.addEventListener('click', (ev) => {
            if (ev.target && ev.target.closest('a, button')) return;
            openInspectorDrawer({ kind: 'drive', drive: j, isClosed: isClosedItem });
          });
          const topLine = el('div', 'lms-v567-drive-top');
          const main = el('div', 'lms-row__main');
          const a = el('a', 'lms-row__title', (isOr && j.title_or) ? j.title_or : j.title_en);
          a.href = j.href || '/jobs/';
          main.appendChild(a);
          main.appendChild(buildDriveMetaElement(j));

          // Deterministic 'Why Matched' micro-tags + Statutory Fee-Waiver Hint
          if (!isClosedItem && Array.isArray(j.whyMatched) && j.whyMatched.length) {
            const whyRow = el('div', 'lms-v567-why-row');
            j.whyMatched.forEach((wt) => {
              const wp = el('span', 'lms-v567-why-pill');
              wp.appendChild(icoLabel('check', wt, 'lms-svg-ico--sm'));
              whyRow.appendChild(wp);
            });
            main.appendChild(whyRow);
          }
          if (!isClosedItem && j.feeWaiverHint) {
            const fh = el('div', 'lms-v567-fee-hint');
            fh.appendChild(icoLabel('creditCard', j.feeWaiverHint, 'lms-svg-ico--sm'));
            main.appendChild(fh);
          }

          const badges = el('div', 'lms-inline-actions');
          if (isClosedItem) {
            badges.appendChild(el('span', 'lms-tag lms-tag--muted', 'Closed'));
          } else {
            const relBadge = relativeDeadlineBadge(j.last_date);
            if (relBadge) badges.appendChild(el('span', `lms-tag lms-tag--${relBadge.tone}`, relBadge.text));
            const eTag = (j.eligibility && j.eligibility.tag) || 'Eligible';
            const eTone = (j.eligibility && j.eligibility.tone) || 'ok';
            badges.appendChild(el('span', `lms-tag lms-tag--${eTone}`, eTag));
            if (j.matchTier === 'near') badges.appendChild(el('span', 'lms-tag lms-tag--info', 'Near Match'));
            if (j.districtTag) {
              const dCls = j.districtTag === 'Home District' ? 'lms-tag lms-tag--ok' : 'lms-tag lms-tag--info';
              const dBadge = el('span', dCls);
              dBadge.appendChild(icoLabel('mapPin', j.districtTag, 'lms-svg-ico--sm'));
              badges.appendChild(dBadge);
            }
          }
          const decBtn = el('button', 'lms-btn lms-btn--sm');
          setBtnIcoText(decBtn, 'sparkles', 'Decode', 'lms-svg-ico--sm lms-svg-ico--indigo');
          decBtn.type = 'button';
          decBtn.title = 'Inspect full bilingual AI decoded notice in Slide-Over Drawer';
          decBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            openInspectorDrawer({ kind: 'drive', drive: j, isClosed: isClosedItem });
          });
          badges.appendChild(decBtn);
          if (!isClosedItem && j.apply_url && state.workspaceMode === 'application') {
            const apLink = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Apply ↗');
            apLink.href = j.apply_url;
            apLink.target = '_blank';
            apLink.rel = 'noopener noreferrer';
            badges.appendChild(apLink);
          }
          topLine.append(main, badges);
          wrap.appendChild(topLine);
          list.appendChild(wrap);
        });
        card.appendChild(list);

        if (!state.showRecentlyClosed && state.strictMatchOnly && nearList.length) {
          const foot = el('div', 'lms-inline-actions');
          foot.appendChild(el('span', 'lms-row__meta', `+ ${nearList.length} additional active Tier-2 near-match openings available.`));
          const showNearBtn = el('button', 'lms-btn lms-btn--sm', 'Show Near-Matches');
          showNearBtn.type = 'button';
          showNearBtn.addEventListener('click', toggleStrictMatchMode);
          foot.appendChild(showNearBtn);
          card.appendChild(foot);
        }
        return card;
      },
      doc_checklist: () => {
        const docs = state.docChecklist.length ? state.docChecklist : V562_DEFAULT_DOCS;
        const doneCount = docs.filter((d) => Boolean(d.checked)).length;
        const card = el('section', 'lms-card');
        const head = el('div', 'lms-sec-head');
        head.appendChild(el('h2', 'lms-sec-title', isOr ? '📋 ଓଡ଼ିଶା ଡକ୍ୟୁମେଣ୍ଟ୍ ପ୍ରସ୍ତୁତି ତାଲିକା' : '📋 Odisha Document Readiness Checklist'));
        const rightMeta = el('div', 'lms-inline-actions');
        rightMeta.appendChild(el('span', `lms-tag ${doneCount === docs.length ? 'lms-tag--ok' : 'lms-tag--info'}`, `${doneCount}/${docs.length} Ready`));
        const otrLink = el('a', 'lms-btn lms-btn--sm', 'OTR Helper ↗');
        otrLink.href = '/utilities/otr-document-checklist';
        rightMeta.appendChild(otrLink);
        head.appendChild(rightMeta);
        card.appendChild(head);

        const grid = el('div', 'lms-grid-2');
        docs.forEach((doc) => {
          const row = el('div', 'lms-row');
          const lbl = el('label', 'lms-check-row lms-row__main');
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = Boolean(doc.checked);
          chk.addEventListener('change', () => toggleDocChecklistItem(doc.doc_key, chk.checked));
          lbl.append(chk, el('span', doc.checked ? 'lms-v561-row-done' : '', (isOr && doc.label_or) ? doc.label_or : doc.label_en));
          row.appendChild(lbl);
          grid.appendChild(row);
        });
        card.appendChild(grid);
        return card;
      },
      district_radar: () => {
        if (!Array.isArray(state.districtRadar) || !state.districtRadar.length) return null;
        const card = el('section', 'lms-card');
        const head = el('div', 'lms-sec-head');
        const borders = state.neighboringDistricts.length ? ` (+${state.neighboringDistricts.slice(0, 3).join(', ')})` : '';
        head.appendChild(el('h2', 'lms-sec-title', `📍 ${state.homeDistrict}${state.stateUt !== 'Odisha' ? ', ' + state.stateUt : ''} Opportunity Radar${borders}`));
        const scBtn = el('a', 'lms-btn lms-btn--sm', 'Schemes ↗');
        scBtn.href = '/schemes/';
        head.appendChild(scBtn);
        card.appendChild(head);
        const list = el('div', 'lms-list');
        state.districtRadar.slice(0, 5).forEach((item) => {
          const row = el('div', 'lms-row');
          const main = el('div', 'lms-row__main');
          const a = el('a', 'lms-row__title', (isOr && item.title_or) ? item.title_or : item.title_en);
          a.href = item.href || '/schemes/';
          main.appendChild(a);
          main.appendChild(el('div', 'lms-row__meta', item.meta || item.kind));
          row.appendChild(main);
          const acts = el('div', 'lms-inline-actions');
          acts.appendChild(el('span', item.badge === 'Home District' ? 'lms-tag lms-tag--ok' : 'lms-tag lms-tag--info', item.badge));
          const decBtn = el('button', 'lms-btn lms-btn--sm', '✦ Decode');
          decBtn.type = 'button';
          decBtn.addEventListener('click', () => openDecodeNoticeModal({
            item_type: item.kind === 'Job' ? 'job' : 'scheme',
            item_id: item.id || '',
            title: item.title_en,
            meta: item.meta || item.kind,
            href: item.href
          }));
          acts.appendChild(decBtn);
          row.appendChild(acts);
          list.appendChild(row);
        });
        card.appendChild(list);
        return card;
      },
      career_bridge: () => {
        const paths = (bp && Array.isArray(bp.career_bridge) && bp.career_bridge.length) ? bp.career_bridge : state.careerBridge;
        if (!Array.isArray(paths) || !paths.length) return null;
        const card = el('section', 'lms-card');
        const head = el('div', 'lms-sec-head');
        const cH2 = el('h2', 'lms-sec-title');
        cH2.appendChild(icoLabel('compass', 'What Unlocks Next — Careers Studio Bridge', 'lms-svg-ico--indigo'));
        head.appendChild(cH2);
        const cBtn = el('a', 'lms-btn lms-btn--sm', 'Explore Careers ↗');
        cBtn.href = '/careers/';
        head.appendChild(cBtn);
        card.appendChild(head);
        const list = el('div', 'lms-list');
        paths.slice(0, 3).forEach((p) => {
          const row = el('div', 'lms-row');
          const main = el('div', 'lms-row__main');
          const a = el('a', 'lms-row__title', (isOr && p.title_or) ? p.title_or : p.title_en);
          a.href = p.href || '/careers/';
          main.appendChild(a);
          main.appendChild(el('div', 'lms-row__meta', (isOr && p.summary_or) ? p.summary_or : (p.summary_en || p.next_steps_en || '')));
          row.appendChild(main);
          row.appendChild(el('span', 'lms-tag', p.bucket || 'Roadmap'));
          list.appendChild(row);
        });
        card.appendChild(list);
        return card;
      },
      direct_materials: () => {
        if (!Array.isArray(state.directMaterials) || !state.directMaterials.length) return null;
        const dmCard = el('section', 'lms-card');
        dmCard.appendChild(el('h2', 'lms-sec-title', `📌 Mentor-Assigned Materials & Courses (${state.directMaterials.length})`));
        const dmList = el('div', 'lms-list');
        state.directMaterials.forEach((m) => {
          const row = el('div', 'lms-row');
          const main = el('div', 'lms-row__main');
          const a = el('a', 'lms-row__title', m.title);
          a.href = m.url || '/study-library/';
          main.appendChild(a);
          main.appendChild(el('div', 'lms-row__meta', `${m.item_kind || 'material'}${m.note ? ' · ' + m.note : ''}`));
          row.appendChild(main);
          const acts = el('div', 'lms-inline-actions');
          acts.appendChild(el('span', 'lms-tag lms-tag--ok', 'Assigned'));
          const decBtn = el('button', 'lms-btn lms-btn--sm', '✦ Decode');
          decBtn.type = 'button';
          decBtn.addEventListener('click', () => openDecodeNoticeModal({
            item_type: 'study',
            item_id: m.item_id || m.id || '',
            title: m.title,
            meta: m.note || m.item_kind,
            href: m.url || '/study-library/'
          }));
          acts.appendChild(decBtn);
          row.appendChild(acts);
          dmList.appendChild(row);
        });
        dmCard.appendChild(dmList);
        return dmCard;
      },
      resume: () => {
        const topCourse = state.courses[0];
        if (!topCourse || !matchesSearch(`${topCourse.title} ${topCourse.nextLesson}`)) return null;
        const curPct = getCoursePct(topCourse);
        const res = el('section', 'lms-card');
        const rHead = el('div', 'lms-sec-head');
        rHead.appendChild(el('h2', 'lms-sec-title', t('resumeTitle')));
        const rBtn = el('a', 'lms-btn lms-btn--primary lms-btn--sm', t('resumeBtn'));
        rBtn.href = topCourse.href;
        rHead.appendChild(rBtn);
        res.appendChild(rHead);
        res.appendChild(el('div', 'lms-row__title', topCourse.title));
        const metaEl = el('div', 'lms-row__meta', `${topCourse.nextLesson} · ${curPct}%`);
        res.appendChild(metaEl);
        const prog = el('div', 'lms-progress');
        const barEl = el('div', `lms-progress__bar ${pctToClass(curPct)}`);
        prog.appendChild(barEl);
        res.appendChild(prog);

        const sRow = el('div', 'lms-slider-row');
        const sLbl = el('span', 'lms-row__meta', 'Module Progress:');
        const slider = el('input', 'lms-slider');
        slider.type = 'range';
        slider.min = '0';
        slider.max = '100';
        slider.step = '5';
        slider.value = String(curPct);
        slider.setAttribute('aria-label', 'Update module progress percentage');
        const valBadge = el('span', 'lms-slider-val', `${curPct}%`);
        slider.addEventListener('input', () => {
          const nextPct = Number(slider.value || 0);
          setCoursePct(topCourse.id, nextPct);
          barEl.className = `lms-progress__bar ${pctToClass(nextPct)}`;
          valBadge.textContent = `${nextPct}%`;
          metaEl.textContent = `${topCourse.nextLesson} · ${nextPct}%`;
        });
        sRow.append(sLbl, slider, valBadge);
        res.appendChild(sRow);
        return res;
      },
      notices: () => {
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
            const dispTitle = (isOr && n.title_or) ? n.title_or : n.title;
            const link = el('a', 'lms-row__title', dispTitle);
            link.href = n.href || '/exam-updates/';
            main.appendChild(link);
            main.appendChild(el('div', 'lms-row__meta', n.date));
            row.appendChild(main);
            const acts = el('div', 'lms-inline-actions');
            acts.appendChild(el('span', 'lms-tag', n.tag));
            const decBtn = el('button', 'lms-btn lms-btn--sm', '✦ Decode');
            decBtn.type = 'button';
            decBtn.addEventListener('click', () => openDecodeNoticeModal({
              item_type: String(n.tag || '').toLowerCase() === 'scheme' ? 'scheme' : 'exam',
              item_id: n.id,
              title: n.title,
              meta: `${n.tag} · ${n.date}`,
              href: n.href
            }));
            acts.appendChild(decBtn);
            row.appendChild(acts);
            list.appendChild(row);
          });
          nCard.appendChild(list);
        }
        return nCard;
      }
    };

    // v564 Compact Living Civic Bento Overview (deep tools live in dedicated Left Dock tabs)
    const modeOrders = {
      study: ['roadmap', 'eligible_jobs', 'career_bridge'],
      balanced: ['roadmap', 'eligible_jobs', 'career_bridge'],
      application: ['eligible_jobs', 'roadmap', 'district_radar'],
      career_discovery: ['career_bridge', 'roadmap', 'eligible_jobs']
    };
    const activeOrder = modeOrders[state.workspaceMode] || modeOrders.balanced;
    activeOrder.forEach((key) => {
      const builder = sectionBuilders[key];
      if (builder) {
        const node = builder();
        if (node) frag.appendChild(node);
      }
    });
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
        const curPct = getCoursePct(c);
        const box = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        const a = el('a', 'lms-row__title', c.title);
        a.href = c.href;
        main.appendChild(a);
        const cMeta = el('div', 'lms-row__meta', `${c.track} · ${c.nextLesson} (${curPct}%)`);
        main.appendChild(cMeta);
        const p = el('div', 'lms-progress');
        const pBar = el('div', `lms-progress__bar ${pctToClass(curPct)}`);
        p.appendChild(pBar);
        main.appendChild(p);
        const sRow = el('div', 'lms-slider-row');
        const sl = el('input', 'lms-slider');
        sl.type = 'range'; sl.min = '0'; sl.max = '100'; sl.step = '5'; sl.value = String(curPct);
        sl.setAttribute('aria-label', `Progress for ${c.title}`);
        const sVal = el('span', 'lms-slider-val', `${curPct}%`);
        sl.addEventListener('input', () => {
          const v = Number(sl.value || 0);
          setCoursePct(c.id, v);
          pBar.className = `lms-progress__bar ${pctToClass(v)}`;
          sVal.textContent = `${v}%`;
          cMeta.textContent = `${c.track} · ${c.nextLesson} (${v}%)`;
        });
        sRow.append(sl, sVal);
        main.appendChild(sRow);
        box.appendChild(main);
        grid.appendChild(box);
      });
      card.appendChild(grid);
    }
    frag.appendChild(card);
  }

  function renderReport(frag) {
    const attempts = Array.isArray(state.testAttempts) ? state.testAttempts : [];
    const bestAcc = attempts.length ? Math.max(...attempts.map((a) => Number(a.accuracy || 0))) : 88;
    const avgNet = attempts.length
      ? Math.round(attempts.reduce((s, a) => s + Number(a.scorePct || 0), 0) / attempts.length)
      : Math.round(state.reports.reduce((s, r) => s + r.score, 0) / Math.max(1, state.reports.length));

    const kpiStrip = el('section', 'lms-kpi-grid');
    [
      ['Mock Tests Completed', String(attempts.length), attempts.length ? 'Live CBT History' : 'Take your 1st mock'],
      ['Best Accuracy', `${bestAcc}%`, 'Negative-mark adjusted'],
      ['Average Score', `${avgNet}%`, 'Across Odisha tracks']
    ].forEach(([lbl, val, hint]) => {
      const k = el('div', 'lms-kpi');
      k.append(el('div', 'lms-kpi__label', lbl), el('div', 'lms-kpi__val', val), el('div', 'lms-kpi__hint', hint));
      kpiStrip.appendChild(k);
    });
    frag.appendChild(kpiStrip);

    if (attempts.length) {
      const histCard = el('section', 'lms-card');
      const hHead = el('div', 'lms-sec-head');
      hHead.appendChild(el('h2', 'lms-sec-title', 'Recent CBT Mock Test Score History'));
      const goTests = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Take Another Mock');
      goTests.type = 'button';
      goTests.addEventListener('click', () => setView('tests'));
      hHead.appendChild(goTests);
      histCard.appendChild(hHead);

      const hList = el('div', 'lms-list');
      attempts.slice(0, 12).forEach((at) => {
        const row = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        main.appendChild(el('div', 'lms-row__title', at.title || 'CBT Mock Test'));
        main.appendChild(el('div', 'lms-row__meta', `${at.date || ''} · Net ${at.netScore}/${at.total} · Correct ${at.correct} · Wrong ${at.wrong} (-${at.penalty}) · Accuracy ${at.accuracy}%`));
        row.appendChild(main);
        row.appendChild(el('span', `lms-tag ${at.passed ? 'lms-tag--ok' : 'lms-tag--warn'}`, `${at.scorePct}% · ${at.passed ? 'PASS' : 'PRACTICE'}`));
        hList.appendChild(row);
      });
      histCard.appendChild(hList);
      frag.appendChild(histCard);
    }

    const card = el('section', 'lms-card');
    card.appendChild(el('h1', 'lms-sec-title', t('navReport') + ' — Subject Mastery'));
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
    const items = sanitizeNotices(state.notices).filter((n) => matchesSearch(`${n.title} ${n.tag}`));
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
      const acts = el('div', 'lms-inline-actions');
      acts.appendChild(el('span', 'lms-tag', m.category));
      const decBtn = el('button', 'lms-btn lms-btn--sm', '✦ Decode');
      decBtn.type = 'button';
      decBtn.addEventListener('click', () => openDecodeNoticeModal({
        item_type: 'study',
        item_id: m.id || '',
        title: m.title,
        meta: m.category,
        href: m.href
      }));
      acts.appendChild(decBtn);
      row.appendChild(acts);
      list.appendChild(row);
    });
    card.appendChild(items.length ? list : el('div', 'lms-empty', t('noResults')));
    frag.appendChild(card);
  }

  function renderUtilities(frag) {
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const uH2 = el('h2', 'lms-sec-title');
    uH2.appendChild(icoLabel('wrench', 'Companion Exam & Citizen Utilities', 'lms-svg-ico--emerald'));
    head.appendChild(uH2);
    const all = el('a', 'lms-btn lms-btn--primary lms-btn--sm');
    all.href = '/utilities/';
    setBtnIcoText(all, 'external', 'All 24 Utilities', 'lms-svg-ico--sm');
    head.appendChild(all);
    card.appendChild(head);

    // v580: 6 distinct companion utilities (inline tools above are not repeated here)
    const grid = el('div', 'lms-grid-2');
    [
      { title: 'Age-on-Cutoff Calculator', meta: 'Odisha SEBC / SC / ST / Women age check', href: '/utilities/age-calculator', icon: 'calendar' },
      { title: 'Percentage ↔ CGPA Converter', meta: 'BSE / CHSE / University marks conversion', href: '/utilities/cgpa-percentage-converter', icon: 'barChart' },
      { title: 'PDF Compressor & Merger', meta: '100% browser-local PDF shrink for OTR uploads', href: '/utilities/pdf-compressor', icon: 'fileText' },
      { title: 'OPSC / OSSC OTR Checklist', meta: 'Pre-application document & ID checklist', href: '/utilities/otr-document-checklist', icon: 'clipboard' },
      { title: 'Odisha 30 District Atlas', meta: '30 districts, 314 blocks & local recruitment hubs', href: '/utilities/odisha-atlas', icon: 'mapPin' },
      { title: 'EWS / SEBC Validity Checker', meta: 'Check 3-Yr SEBC, FY EWS & Employment Exchange expiry', actionView: 'dv_shield', icon: 'shield' }
    ].forEach((u) => {
      const row = el('div', 'lms-row lms-v580-util-row');
      const main = el('div', 'lms-row__main');
      if (u.actionView) {
        const btn = el('button', 'lms-row__title lms-v577-drive-title-btn');
        btn.type = 'button';
        btn.appendChild(icoLabel(u.icon, u.title, 'lms-svg-ico--sm lms-svg-ico--indigo'));
        btn.addEventListener('click', () => setView(u.actionView));
        main.append(btn, el('div', 'lms-row__meta', u.meta));
      } else {
        const a = el('a', 'lms-row__title lms-v580-util-link');
        a.href = u.href;
        a.appendChild(icoLabel(u.icon, u.title, 'lms-svg-ico--sm lms-svg-ico--indigo'));
        main.append(a, el('div', 'lms-row__meta', u.meta));
      }
      row.appendChild(main);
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

  function stopMockTimer() {
    if (state.activeTestTimerId) {
      clearInterval(state.activeTestTimerId);
      state.activeTestTimerId = null;
    }
  }

  function fmtMmSs(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function gradeActiveTest() {
    const sess = state.activeTestSession;
    if (!sess || sess.submitted) return;
    stopMockTimer();
    sess.submitted = true;
    const qs = sess.questions || [];
    const neg = Number(sess.negative_marking ?? 0.25);
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    qs.forEach((q, idx) => {
      const chosen = sess.answers[idx];
      if (chosen === undefined || chosen === null) unattempted++;
      else if (Number(chosen) === Number(q.ans ?? 0)) correct++;
      else wrong++;
    });
    const penalty = Number((wrong * neg).toFixed(2));
    const netScore = Number(Math.max(0, correct - penalty).toFixed(2));
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const scorePct = qs.length > 0 ? Math.round((netScore / qs.length) * 100) : 0;
    const passed = scorePct >= Number(sess.pass_percent || 40);
    sess.result = { correct, wrong, unattempted, penalty, netScore, total: qs.length, accuracy, scorePct, passed };

    state.testAttempts.unshift({
      id: `${sess.test.id}_${Date.now()}`,
      testId: sess.test.id,
      title: sess.test.title,
      date: formatIsoDate(new Date()),
      correct,
      wrong,
      penalty,
      netScore,
      total: qs.length,
      accuracy,
      scorePct,
      passed
    });
    state.testAttempts = state.testAttempts.slice(0, 30);
    safeSetJson(STORAGE_TEST_ATTEMPTS, state.testAttempts);
    renderCenter();
  }

  function startMockTest(testObj) {
    stopMockTimer();
    const qs = (Array.isArray(testObj.questions) && testObj.questions.length) ? testObj.questions : FALLBACK_CBT_QUESTIONS;
    const durMin = Math.max(5, Math.min(180, Number(testObj.duration_minutes || 15)));
    state.activeTestSession = {
      test: testObj,
      questions: qs,
      idx: 0,
      answers: {},
      negative_marking: Number(testObj.negative_marking ?? 0.25),
      pass_percent: Number(testObj.pass_percent || 40),
      remainingSec: durMin * 60,
      submitted: false,
      result: null
    };
    state.activeTestTimerId = setInterval(() => {
      if (!state.activeTestSession || state.activeTestSession.submitted) {
        stopMockTimer();
        return;
      }
      state.activeTestSession.remainingSec -= 1;
      const tEl = document.getElementById('lms-cbt-timer');
      if (tEl) tEl.textContent = `⏱ ${fmtMmSs(state.activeTestSession.remainingSec)}`;
      if (state.activeTestSession.remainingSec <= 0) {
        gradeActiveTest();
      }
    }, 1000);
    renderCenter();
  }

  function renderTests(frag) {
    if (state.activeTestSession) {
      const sess = state.activeTestSession;
      const card = el('section', 'lms-card lms-runner');
      const head = el('div', 'lms-runner-head');
      const titleBox = el('div');
      titleBox.appendChild(el('h1', 'lms-sec-title', sess.test.title));
      titleBox.appendChild(el('div', 'lms-row__meta', `Negative Marking: -${sess.negative_marking} · Pass: ${sess.pass_percent}% · ${sess.questions.length} Questions`));
      const headRight = el('div', 'lms-cal-nav');
      const timerPill = el('span', 'lms-timer-pill', `⏱ ${fmtMmSs(sess.remainingSec)}`);
      timerPill.id = 'lms-cbt-timer';
      const exitBtn = el('button', 'lms-btn lms-btn--sm', '← All Tests');
      exitBtn.type = 'button';
      exitBtn.addEventListener('click', () => { stopMockTimer(); state.activeTestSession = null; renderCenter(); });
      headRight.append(timerPill, exitBtn);
      head.append(titleBox, headRight);
      card.appendChild(head);

      if (sess.submitted && sess.result) {
        const r = sess.result;
        const banner = el('div', `lms-result-banner${r.passed ? '' : ' lms-result-banner--fail'}`);
        banner.appendChild(el('strong', '', `${r.passed ? '✓ PASSED' : '⚠ KEEP PRACTICING'} — Net Score: ${r.netScore} / ${r.total} (${r.scorePct}%)`));
        banner.appendChild(el('div', '', `Correct: ${r.correct} · Wrong: ${r.wrong} (-${r.penalty} negative) · Unattempted: ${r.unattempted} · Accuracy: ${r.accuracy}% · Saved to Report Card!`));
        const rActs = el('div', 'lms-cal-nav');
        const repBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', '📊 Open Report Card');
        repBtn.type = 'button';
        repBtn.addEventListener('click', () => { state.activeTestSession = null; setView('report'); });
        const retryBtn = el('button', 'lms-btn lms-btn--sm', '↻ Retake Mock Test');
        retryBtn.type = 'button';
        retryBtn.addEventListener('click', () => startMockTest(sess.test));
        rActs.append(repBtn, retryBtn);
        banner.appendChild(rActs);
        card.appendChild(banner);

        const revList = el('div', 'lms-list');
        sess.questions.forEach((q, qi) => {
          const box = el('div', 'lms-row');
          const m = el('div', 'lms-row__main');
          const chosen = sess.answers[qi];
          const isOk = chosen !== undefined && Number(chosen) === Number(q.ans);
          m.appendChild(el('div', 'lms-row__title', `Q${qi + 1}. ${q.q_en}`));
          if (q.q_or) m.appendChild(el('div', 'lms-q-stem-or', q.q_or));
          const correctOpt = (q.opts || [])[Number(q.ans)] || '';
          const yourOpt = chosen !== undefined ? ((q.opts || [])[Number(chosen)] || '') : 'Unattempted';
          m.appendChild(el('div', 'lms-row__meta', `Your Answer: ${yourOpt} · Correct Answer: ${correctOpt}`));
          if (q.exp) m.appendChild(el('div', 'lms-exp-box', q.exp));
          box.append(m, el('span', `lms-tag ${isOk ? 'lms-tag--ok' : 'lms-tag--warn'}`, isOk ? '+1' : (chosen !== undefined ? `-${sess.negative_marking}` : '0')));
          revList.appendChild(box);
        });
        card.appendChild(revList);
        frag.appendChild(card);
        return;
      }

      const pal = el('div', 'lms-q-palette');
      sess.questions.forEach((_, qi) => {
        const dot = el('button', `lms-q-dot${qi === sess.idx ? ' is-current' : (sess.answers[qi] !== undefined ? ' is-answered' : '')}`, String(qi + 1));
        dot.type = 'button';
        dot.addEventListener('click', () => { sess.idx = qi; renderCenter(); });
        pal.appendChild(dot);
      });
      card.appendChild(pal);

      const q = sess.questions[sess.idx] || sess.questions[0];
      const stem = el('div');
      stem.appendChild(el('div', 'lms-q-stem', `Q${sess.idx + 1}. ${q.q_en || ''}`));
      if (q.q_or) {
        const orS = el('div', 'lms-q-stem-or', q.q_or);
        orS.setAttribute('lang', 'or');
        stem.appendChild(orS);
      }
      card.appendChild(stem);

      const optsBox = el('div', 'lms-opt-list');
      ['A', 'B', 'C', 'D'].forEach((ltr, oi) => {
        const optTxt = (q.opts || [])[oi];
        if (optTxt === undefined) return;
        const sel = sess.answers[sess.idx] === oi;
        const ob = el('button', `lms-opt-btn${sel ? ' is-selected' : ''}`, `${ltr}. ${optTxt}`);
        ob.type = 'button';
        ob.addEventListener('click', () => { sess.answers[sess.idx] = oi; renderCenter(); });
        optsBox.appendChild(ob);
      });
      card.appendChild(optsBox);

      const foot = el('div', 'lms-runner-foot');
      const navL = el('div', 'lms-cal-nav');
      const prevB = el('button', 'lms-btn lms-btn--sm', '‹ Prev');
      prevB.type = 'button'; prevB.disabled = sess.idx === 0;
      prevB.addEventListener('click', () => { sess.idx = Math.max(0, sess.idx - 1); renderCenter(); });
      const clrB = el('button', 'lms-btn lms-btn--sm', 'Clear');
      clrB.type = 'button';
      clrB.addEventListener('click', () => { delete sess.answers[sess.idx]; renderCenter(); });
      const nextB = el('button', 'lms-btn lms-btn--sm', 'Next ›');
      nextB.type = 'button'; nextB.disabled = sess.idx >= sess.questions.length - 1;
      nextB.addEventListener('click', () => { sess.idx = Math.min(sess.questions.length - 1, sess.idx + 1); renderCenter(); });
      navL.append(prevB, clrB, nextB);

      const subB = el('button', 'lms-btn lms-btn--primary', '✓ Submit & Grade Test');
      subB.type = 'button';
      subB.addEventListener('click', gradeActiveTest);
      foot.append(navL, subB);
      card.appendChild(foot);
      frag.appendChild(card);
      return;
    }

    const card = el('section', 'lms-card lms-v575-cbt-card');
    const tHead = el('div', 'lms-sec-head');
    const cbtH2 = el('h2', 'lms-sec-title');
    cbtH2.appendChild(icoLabel('layers', t('navTests') + ' — Interactive CBT Mock Runner', 'lms-svg-ico--indigo'));
    tHead.appendChild(cbtH2);

    // v575: Track-Matched | All Tracks toggle pill (replaces duplicate 5-MCQ button)
    const filterWrap = el('div', 'lms-v575-seg-toggle');
    filterWrap.setAttribute('role', 'group');
    filterWrap.setAttribute('aria-label', 'Filter CBT mock tests by track');
    const activeMode = state.pyqMockFilter || 'track';
    const trackCount = getVisibleCbtMocks('track').filter((x) => matchesSearch(`${x.title} ${x.status} ${x.trackTag || ''}`)).length;
    const allCount = getVisibleCbtMocks('all').filter((x) => matchesSearch(`${x.title} ${x.status} ${x.trackTag || ''}`)).length;
    [
      ['track', `Track-Matched (${trackCount})`],
      ['all', `All Tracks (${allCount})`]
    ].forEach(([modeKey, lbl]) => {
      const btn = el('button', `lms-v575-seg-btn${activeMode === modeKey ? ' is-active' : ''}`, lbl);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', activeMode === modeKey ? 'true' : 'false');
      btn.addEventListener('click', () => {
        if (state.pyqMockFilter === modeKey) return;
        state.pyqMockFilter = modeKey;
        updateBadges();
        renderCenter();
      });
      filterWrap.appendChild(btn);
    });
    tHead.appendChild(filterWrap);
    card.appendChild(tHead);

    const items = getVisibleCbtMocks(activeMode).filter((x) => x && String(x.title || '').trim() && matchesSearch(`${x.title} ${x.status} ${x.trackTag || ''}`));
    const bPyqSync = document.getElementById('lms-badge-pyq') || document.getElementById('lms-badge-tests');
    if (bPyqSync) {
      bPyqSync.textContent = String(items.length);
      bPyqSync.hidden = items.length === 0;
    }

    const list = el('div', 'lms-list');
    items.forEach((x) => {
      const row = el('div', 'lms-row lms-v575-mock-row');
      const main = el('div', 'lms-row__main');
      const titleRow = el('div', 'lms-v575-mock-title-row');
      titleRow.appendChild(el('div', 'lms-row__title', x.title));
      if (x.trackTag) {
        titleRow.appendChild(el('span', `lms-tag ${x.trackMatched ? 'lms-tag--ok' : 'lms-tag--info'}`, x.trackTag));
      }
      main.appendChild(titleRow);
      main.appendChild(el('div', 'lms-row__meta', formatMockMeta(x)));
      row.appendChild(main);
      const startBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
      startBtn.type = 'button';
      setBtnIcoText(startBtn, 'play', 'Start CBT Mock', 'lms-svg-ico--sm');
      startBtn.addEventListener('click', () => startMockTest(x));
      row.appendChild(startBtn);
      list.appendChild(row);
    });
    card.appendChild(items.length ? list : el('div', 'lms-empty', t('noResults')));
    frag.appendChild(card);
  }

  function getCanonicalProfileSnapshot() {
    const saved = safeGetJson(STORAGE_PREFS, {}) || {};
    const prefs = state.studentPreferences || {};
    const ageNum = Number(
      (state.ageProfile && state.ageProfile.ageYears) ||
      prefs.age_years ||
      saved.age ||
      0
    );
    const activeTrack = getCanonicalActiveTrackName() || saved.examTrack || 'OSSC CGLRE';
    const rawCat = String(prefs.category || (state.ageProfile && state.ageProfile.category) || saved.category || 'UR').trim();
    const matchedCat = CATEGORIES.find((c) => c.toLowerCase() === rawCat.toLowerCase()) || 'UR';
    const rawDistrict = String(state.homeDistrict || prefs.home_district || prefs.district || saved.district || (state.user && state.user.district) || 'Khordha').trim();
    const matchedDistrict = ODISHA_DISTRICTS.find((d) => d.toLowerCase() === rawDistrict.toLowerCase()) || 'Khordha';
    const rawQual = String(prefs.qualification || saved.qualification || 'Graduate').trim();
    const matchedQual = QUALIFICATIONS.find((q) => q.toLowerCase() === rawQual.toLowerCase()) || rawQual || 'Graduate';
    const streamKey = String(state.syllabusStream || prefs.stream || saved.stream || 'general').trim();
    const validStream = V572_STREAM_OPTIONS.some(([k]) => k === streamKey) ? streamKey : 'general';
    const weakFromPrefs = safeJsonArray(prefs.weak_subjects_json, []);
    const subjects = (Array.isArray(saved.subjects) && saved.subjects.length)
      ? saved.subjects
      : (weakFromPrefs.length ? weakFromPrefs : ['Odisha GK & Current Affairs', 'Odia Grammar']);
    return {
      district: matchedDistrict,
      category: matchedCat,
      age: ageNum >= 14 && ageNum <= 65 ? ageNum : 24,
      examTrack: activeTrack,
      stream: validStream,
      qualification: matchedQual,
      subjects
    };
  }

  function applyCanonicalProfileUpdate(updated) {
    const cleanAge = Math.max(14, Math.min(65, Math.round(Number(updated.age || 24))));
    const nextPrefs = Object.assign({}, state.studentPreferences || {}, {
      home_district: updated.district,
      district: updated.district,
      category: updated.category,
      age_years: cleanAge,
      exact_track: updated.examTrack,
      exam_track: updated.examTrack,
      target_exams_json: JSON.stringify([updated.examTrack]),
      stream: updated.stream,
      qualification: updated.qualification,
      weak_subjects_json: JSON.stringify(Array.isArray(updated.subjects) ? updated.subjects : []),
      onboarding_completed: 1
    });
    state.studentPreferences = nextPrefs;
    state.homeDistrict = updated.district;
    state.syllabusStream = updated.stream;
    state.syllabusCustomExam = updated.examTrack;
    state.simTrackKey = '';
    state.simCustomValues = null;
    state.ageProfile = Object.assign({}, state.ageProfile || {}, {
      ageYears: cleanAge,
      category: updated.category,
      isMinor: cleanAge < 18
    });
    state.minorSafeMode = cleanAge < 18;

    safeSetJson(STORAGE_PREFS, {
      district: updated.district,
      category: updated.category,
      age: cleanAge,
      examTrack: updated.examTrack,
      trackId: updated.examTrack,
      stream: updated.stream,
      qualification: updated.qualification,
      subjects: Array.isArray(updated.subjects) ? updated.subjects : []
    });
    savePocketDashboard();

    // Immediately re-sync AI Syllabus, Sidebar Badges, Calendar, DV Shield, Overview & Drives
    try { ensureAutoSyllabusForPreferences({ forceAi: false, silent: true, syncRoadmap: true }); } catch {}
    updateBadges();
    renderLeftSidebar();
    renderCalendar();
    renderFocusChecklistCard();
  }

  function renderProfile(frag) {
    const card = el('section', 'lms-card');
    const pH1 = el('h1', 'lms-sec-title');
    pH1.appendChild(icoLabel('user', t('navProfile'), 'lms-svg-ico--indigo'));
    card.appendChild(pH1);

    const profile = getCanonicalProfileSnapshot();
    const streamObj = V572_STREAM_OPTIONS.find(([k]) => k === profile.stream) || V572_STREAM_OPTIONS[0];

    // Canonical Profile Summary Header (matches Sidebar, DV Shield & Syllabus)
    const summary = el('div', 'lms-profile-summary');
    summary.appendChild(el('div', 'lms-row__title', `${profile.examTrack} · ${profile.district}`));
    const metaRow = el('div', 'lms-profile-meta-row');
    metaRow.appendChild(el('span', 'lms-tag lms-tag--info', profile.category));
    metaRow.appendChild(el('span', 'lms-tag lms-tag--ok', `Age: ${profile.age} yrs`));
    metaRow.appendChild(el('span', 'lms-tag lms-tag--ok', profile.qualification));
    metaRow.appendChild(el('span', 'lms-tag', streamObj[1]));
    profile.subjects.slice(0, 4).forEach((s) => metaRow.appendChild(el('span', 'lms-tag lms-tag--warn', s)));
    summary.appendChild(metaRow);
    card.appendChild(summary);

    const form = el('form', 'lms-form');
    form.id = 'lms-profile-sync-form';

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

    function makeSelect(labelText, options, current, idStr) {
      const f = el('div', 'lms-field');
      const l = el('label', '', labelText);
      if (idStr) l.htmlFor = idStr;
      f.appendChild(l);
      const sel = el('select', 'lms-input');
      if (idStr) sel.id = idStr;
      const optList = options.slice();
      const hasCurrent = optList.some((opt) => (Array.isArray(opt) ? opt[0] : opt) === current);
      if (current && !hasCurrent) optList.unshift(current);
      optList.forEach((opt) => {
        const val = Array.isArray(opt) ? opt[0] : opt;
        const txt = Array.isArray(opt) ? opt[1] : opt;
        const o = document.createElement('option');
        o.value = val;
        o.textContent = txt;
        if (val === current) o.selected = true;
        sel.appendChild(o);
      });
      f.appendChild(sel);
      return { f, sel };
    }

    const trackOptions = Array.from(new Set(V572_TRACK_PRESETS.filter((x) => x !== '__custom__').concat(EXAM_TRACKS)));
    const gridA = el('div', 'lms-grid-2');
    const dist = makeSelect('Region / District (30 Odisha Districts)', ODISHA_DISTRICTS, profile.district, 'lms-prof-district');
    const cat = makeSelect('Community / Category', CATEGORIES, profile.category, 'lms-prof-category');
    gridA.append(dist.f, cat.f);

    const gridB = el('div', 'lms-grid-2');
    const fAge = el('div', 'lms-field');
    const ageLbl = el('label', '', 'Numeric Age (Years)');
    ageLbl.htmlFor = 'lms-prof-age';
    const ageIn = el('input', 'lms-input');
    ageIn.id = 'lms-prof-age';
    ageIn.type = 'number';
    ageIn.min = '14';
    ageIn.max = '65';
    ageIn.required = true;
    ageIn.value = String(profile.age);
    fAge.append(ageLbl, ageIn, el('span', 'lms-row__meta', 'DPDP Rules 2025 safeguard: numeric age only (no full DOB, Aadhaar, or PAN stored).'));
    const streamSel = makeSelect('Subject Stream', V572_STREAM_OPTIONS, profile.stream, 'lms-prof-stream');
    gridB.append(fAge, streamSel.f);

    const gridC = el('div', 'lms-grid-2');
    const track = makeSelect('Target Exam Track', trackOptions, profile.examTrack, 'lms-prof-track');
    const qual = makeSelect('Highest Qualification', QUALIFICATIONS, profile.qualification, 'lms-prof-qualification');
    gridC.append(track.f, qual.f);

    form.append(gridA, gridB, gridC);

    const toast = el('div', 'lms-toast lms-v581-inline-toast');
    toast.id = 'lms-profile-save-toast';
    toast.hidden = true;
    const btn = el('button', 'lms-btn lms-btn--primary');
    btn.type = 'submit';
    setBtnIcoText(btn, 'checkCircle', t('saveBtn'), 'lms-svg-ico--sm');
    form.append(btn, toast);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const updated = {
        district: dist.sel.value,
        category: cat.sel.value,
        age: Number(ageIn.value || 24),
        examTrack: track.sel.value,
        stream: streamSel.sel.value,
        qualification: qual.sel.value,
        subjects: Array.from(selectedSet)
      };
      applyCanonicalProfileUpdate(updated);
      if (state.user) {
        try {
          await fetch('/api/candidate/account', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ district: updated.district, targetStreams: updated.subjects })
          });
        } catch {}
        try {
          await fetch('/api/candidate/preferences', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              home_district: updated.district,
              category: updated.category,
              age_years: updated.age,
              exact_track: updated.examTrack,
              exam_track: updated.examTrack,
              target_exams: [updated.examTrack],
              stream: updated.stream,
              qualification: updated.qualification,
              weak_subjects: updated.subjects
            })
          });
        } catch {}
      }
      renderCenter();
      const liveToast = document.getElementById('lms-profile-save-toast');
      if (liveToast) {
        liveToast.replaceChildren(icoLabel('checkCircle', 'Saved & synced across AI Syllabus, Drives, Cut-Offs, and DV Shield!', 'lms-svg-ico--sm lms-svg-ico--emerald'));
        liveToast.hidden = false;
      }
      showUndoToast('Profile synced across Syllabus, Drives, Cut-Offs & DV Shield.');
    });

    card.appendChild(form);
    frag.appendChild(card);
    renderSecurityAndDpdpCards(frag);
  }

  function renderDpdpConsentNoticeBox() {
    const box = el('div', 'lms-dpdp-notice');
    const dpHead = el('strong', 'lms-v578-rule-head');
    dpHead.appendChild(icoLabel('shield', 'DPDP Rules 2025 (Rule 3) — Plain-Language Consent & Purpose Notice', 'lms-svg-ico--sm lms-svg-ico--emerald'));
    box.appendChild(dpHead);
    box.appendChild(el('div', '', 'Common Sense Odisha (csodisha.com) collects only the minimum personal data needed for your student workspace:'));
    const ul = document.createElement('ul');
    [
      'Account & Identity: Name, email address, optional district, numeric age & mobile for exam alerts and OPSC/OSSC/OSSSC eligibility matching (zero Aadhaar/PAN storage).',
      'Learning Telemetry: Saved exam tracks, syllabus progress, study notes, mock test scores, and bookmarks.',
      'Security Safeguards (DPDP Rule 6): Passwords hashed with PBKDF2-SHA256 (100,000 iterations), emit-time PII redaction in audit logs, and zero third-party data resale.',
      'Your Rights (DPDP Rule 8 / Sections 11–12): Export all your personal data as JSON anytime or permanently erase your local workspace / account below.'
    ].forEach((txt) => ul.appendChild(el('li', '', txt)));
    box.appendChild(ul);
    const links = el('div', 'lms-inline-actions');
    links.appendChild(el('span', 'lms-row__meta', 'Grievance Officer: grievance@csodisha.com ·'));
    const privA = el('a', 'lms-btn lms-btn--sm');
    privA.href = '/about/privacy-policy';
    setBtnIcoText(privA, 'external', 'Privacy Policy', 'lms-svg-ico--sm');
    const grvA = el('a', 'lms-btn lms-btn--sm');
    grvA.href = '/about/contact';
    setBtnIcoText(grvA, 'external', 'Grievance Desk', 'lms-svg-ico--sm');
    links.append(privA, grvA);
    box.appendChild(links);
    return box;
  }

  function openForgotPasswordModal() {
    const prev = document.getElementById('csoForgotPwModal');
    if (prev) prev.remove();
    const back = el('div', 'lms-dpdp-modal-backdrop');
    back.id = 'csoForgotPwModal';
    const box = el('div', 'lms-dpdp-modal');

    const head = el('div', 'lms-inline-actions');
    head.appendChild(el('h2', 'lms-sec-title', 'Forgot Password — 6-Digit Email OTP Reset'));
    const closeBtn = el('button', 'lms-btn lms-btn--sm', 'Close');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => back.remove());
    head.appendChild(closeBtn);
    box.appendChild(head);

    const statusMsg = el('div', 'lms-toast', '');
    statusMsg.hidden = true;

    const reqForm = el('form', 'lms-form');
    const emIn = el('input', 'lms-input');
    emIn.type = 'email';
    emIn.required = true;
    emIn.placeholder = 'Registered email address';
    emIn.value = (state.user && state.user.email) || '';
    const sendBtn = el('button', 'lms-btn lms-btn--primary', '1. Send 6-Digit Reset OTP');
    sendBtn.type = 'submit';
    reqForm.append(emIn, sendBtn);
    reqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/candidate/forgot-password', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emIn.value.trim() })
        });
        const d = await res.json().catch(() => ({}));
        statusMsg.className = res.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
        statusMsg.textContent = d.message || d.error || 'OTP requested.';
        statusMsg.hidden = false;
      } catch {
        statusMsg.className = 'lms-toast lms-toast--err';
        statusMsg.textContent = 'Network error requesting password reset OTP.';
        statusMsg.hidden = false;
      }
    });

    const resetForm = el('form', 'lms-form');
    const otpIn = el('input', 'lms-input');
    otpIn.type = 'text';
    otpIn.maxLength = 6;
    otpIn.placeholder = 'Enter 6-digit Email OTP (15 min validity)';
    const newPwIn = el('input', 'lms-input');
    newPwIn.type = 'password';
    newPwIn.placeholder = 'New strong password (8+ chars, A-Z, a-z, 0-9, symbol)';
    const resetBtn = el('button', 'lms-btn lms-btn--primary', '2. Verify OTP & Reset Password');
    resetBtn.type = 'submit';
    resetForm.append(otpIn, newPwIn, resetBtn);
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/candidate/reset-password', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emIn.value.trim(), code: otpIn.value.trim(), newPassword: newPwIn.value })
        });
        const d = await res.json().catch(() => ({}));
        statusMsg.className = res.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
        statusMsg.textContent = d.message || d.error || 'Reset complete.';
        statusMsg.hidden = false;
        if (res.ok && d.ok) {
          otpIn.value = '';
          newPwIn.value = '';
        }
      } catch {
        statusMsg.className = 'lms-toast lms-toast--err';
        statusMsg.textContent = 'Network error resetting password.';
        statusMsg.hidden = false;
      }
    });

    box.append(reqForm, resetForm, statusMsg);
    back.appendChild(box);
    back.addEventListener('click', (e) => { if (e.target === back) back.remove(); });
    document.body.appendChild(back);
  }

  function renderSecurityAndDpdpCards(frag) {
    const secCard = el('section', 'lms-card');
    const secHead = el('div', 'lms-sec-head');
    const secH2 = el('h2', 'lms-sec-title');
    secH2.appendChild(icoLabel('lock', 'Account Security, Email Verification & DPDP Rights', 'lms-svg-ico--indigo'));
    secHead.appendChild(secH2);

    const comp = state.compliance || { authenticated: Boolean(state.user), email_verified: false };
    const sessBadge = el('span', state.user ? 'lms-tag lms-tag--ok lms-v581-session-badge' : 'lms-tag lms-tag--info lms-v581-session-badge');
    sessBadge.id = 'lms-session-state-badge';
    sessBadge.appendChild(icoLabel(
      state.user ? 'shield' : 'lock',
      state.user ? 'Verified Account Session' : 'Local-First On-Device Session',
      state.user ? 'lms-svg-ico--sm lms-svg-ico--emerald' : 'lms-svg-ico--sm lms-svg-ico--indigo'
    ));
    secHead.appendChild(sessBadge);
    secCard.appendChild(secHead);

    if (!state.user) {
      secCard.appendChild(el('p', 'lms-row__meta', 'Guest mode active: your exam preferences, syllabus progress, custom bookmarks, tracked drives, and DV checklist stay strictly on this device. Export DPDP JSON or reset your local workspace anytime below.'));
    }

    if (state.user && !comp.email_verified) {
      const ban = el('div', 'lms-dpdp-banner');
      ban.appendChild(el('strong', '', 'Verify Your Email Address (6-Digit OTP · 15-Minute Expiry)'));
      ban.appendChild(el('div', 'lms-row__meta', 'Verifying your email unlocks instant self-service password reset and DPDP data recovery notifications.'));
      const vMsg = el('div', 'lms-toast', '');
      vMsg.hidden = true;
      const vRow = el('form', 'lms-inline-actions');
      const sendOtpBtn = el('button', 'lms-btn lms-btn--sm', 'Send 6-Digit OTP');
      sendOtpBtn.type = 'button';
      sendOtpBtn.addEventListener('click', async () => {
        try {
          const r = await fetch('/api/candidate/verify-email', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'send', email: state.user.email })
          });
          const d = await r.json().catch(() => ({}));
          vMsg.className = r.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
          vMsg.textContent = d.message || d.error || 'OTP issued.';
          vMsg.hidden = false;
        } catch {}
      });
      const otpInput = el('input', 'lms-input');
      otpInput.type = 'text';
      otpInput.maxLength = 6;
      otpInput.placeholder = 'Enter 6-digit OTP';
      const verifyBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Verify Email');
      verifyBtn.type = 'submit';
      vRow.append(sendOtpBtn, otpInput, verifyBtn);
      vRow.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await fetch('/api/candidate/verify-email', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: state.user.email, code: otpInput.value.trim() })
          });
          const d = await r.json().catch(() => ({}));
          vMsg.className = r.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
          vMsg.textContent = d.message || d.error || 'Verification checked.';
          vMsg.hidden = false;
          if (r.ok && d.ok) {
            state.compliance = Object.assign({}, comp, { email_verified: true });
            renderCenter();
          }
        } catch {}
      });
      ban.append(vRow, vMsg);
      secCard.appendChild(ban);
    } else if (state.user && comp.email_verified) {
      const okPill = el('div', 'lms-inline-actions');
      const vTag = el('span', 'lms-tag lms-tag--ok');
      vTag.appendChild(icoLabel('checkCircle', 'Email Verified', 'lms-svg-ico--sm lms-svg-ico--emerald'));
      okPill.appendChild(vTag);
      if (comp.dpdp_consent_at) {
        okPill.appendChild(el('span', 'lms-tag', 'DPDP Rule 3 Consent Recorded'));
      }
      secCard.appendChild(okPill);
    }

    secCard.appendChild(renderDpdpConsentNoticeBox());

    const pwCard = el('div', 'lms-form');
    pwCard.appendChild(el('strong', '', 'Password Management (PBKDF2-SHA256 · 100,000 iterations)'));
    const pwToast = el('div', 'lms-toast', '');
    pwToast.hidden = true;

    if (state.user) {
      const chForm = el('form', 'lms-form');
      const curIn = el('input', 'lms-input');
      curIn.type = 'password';
      curIn.placeholder = 'Current password';
      const newIn = el('input', 'lms-input');
      newIn.type = 'password';
      newIn.placeholder = 'New strong password (8+ chars, uppercase, lowercase, digit, symbol)';
      const pwBtns = el('div', 'lms-inline-actions');
      const chBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Change Password');
      chBtn.type = 'submit';
      const fgBtn = el('button', 'lms-btn lms-btn--sm', 'Forgot Password? Reset via Email OTP');
      fgBtn.type = 'button';
      fgBtn.addEventListener('click', openForgotPasswordModal);
      pwBtns.append(chBtn, fgBtn);
      chForm.append(curIn, newIn, pwBtns);
      chForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await fetch('/api/candidate/change-password', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword: curIn.value, newPassword: newIn.value })
          });
          const d = await r.json().catch(() => ({}));
          pwToast.className = r.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
          pwToast.textContent = d.message || d.error || 'Password updated.';
          pwToast.hidden = false;
          if (r.ok && d.ok) { curIn.value = ''; newIn.value = ''; }
        } catch {}
      });
      pwCard.append(chForm, pwToast);
    } else {
      const guestBtns = el('div', 'lms-inline-actions');
      const gLink = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Continue with Google');
      gLink.href = '/api/auth/google?mode=login&next=%2Fcandidate-hub%2F';
      const fgBtn = el('button', 'lms-btn lms-btn--sm', 'Forgot Password → Email OTP Reset');
      fgBtn.type = 'button';
      fgBtn.addEventListener('click', openForgotPasswordModal);
      guestBtns.append(gLink, fgBtn);
      pwCard.appendChild(guestBtns);

      const regForm = el('form', 'lms-form');
      regForm.appendChild(el('strong', '', 'Create Student Account (DPDP Rule 3 Consent Required)'));
      const rName = el('input', 'lms-input'); rName.type = 'text'; rName.required = true; rName.placeholder = 'Full Name';
      const rEmail = el('input', 'lms-input'); rEmail.type = 'email'; rEmail.required = true; rEmail.placeholder = 'Email Address (non-disposable)';
      const rPw = el('input', 'lms-input'); rPw.type = 'password'; rPw.required = true; rPw.placeholder = 'Strong Password (8+ chars, A-Z, a-z, 0-9, symbol)';
      const rConsentLbl = el('label', 'lms-check-row');
      const rConsentChk = document.createElement('input');
      rConsentChk.type = 'checkbox';
      rConsentChk.required = true;
      rConsentLbl.append(rConsentChk, el('span', '', 'I have read the DPDP Rule 3 Consent Notice above and consent to CSOdisha processing my profile and learning progress (withdrawal & erasure available anytime).'));
      const regBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Register Student Account');
      regBtn.type = 'submit';
      regForm.append(rName, rEmail, rPw, rConsentLbl, regBtn, pwToast);
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await fetch('/api/candidate/register', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName: rName.value.trim(), email: rEmail.value.trim(), password: rPw.value, dpdpConsent: rConsentChk.checked })
          });
          const d = await r.json().catch(() => ({}));
          pwToast.className = r.ok && d.ok ? 'lms-toast' : 'lms-toast lms-toast--err';
          pwToast.textContent = d.message || d.error || 'Registration response received.';
          pwToast.hidden = false;
          if (r.ok && d.ok && d.user) {
            state.user = { id: d.user.id, name: d.user.fullName, email: d.user.email, district: d.user.district, role: 'candidate' };
            state.compliance = { authenticated: true, email_verified: false, dpdp_consent_at: d.user.dpdp_consent_at };
            state.onboardingCompleted = 0;
            renderAccountPopover();
            renderCenter();
            openPreferenceWizardModal();
          }
        } catch {}
      });
      pwCard.appendChild(regForm);
    }
    secCard.appendChild(pwCard);

    const rightsRow = el('div', 'lms-inline-actions lms-v581-rights-row');
    const expBtn = el('button', 'lms-btn lms-btn--sm');
    expBtn.type = 'button';
    setBtnIcoText(expBtn, 'fileText', 'Download My Data (DPDP JSON)', 'lms-svg-ico--sm');
    expBtn.addEventListener('click', async () => {
      if (!state.user) {
        const localExport = {
          exported_at: new Date().toISOString(),
          mode: 'local_first_on_device_session',
          prefs: safeGetJson(STORAGE_PREFS, {}),
          account: safeGetJson(STORAGE_ACCOUNT, {}),
          assignments: safeGetJson(STORAGE_ASSIGN, []),
          syllabusMicroTopics: safeGetJson(STORAGE_MICRO_TOPICS, {}),
          customReferences: safeGetJson(STORAGE_CUSTOM_REFS, []),
          customDrives: safeGetJson(STORAGE_CUSTOM_DRIVES, []),
          dvChecks: safeGetJson(STORAGE_DV_CHECKS, {}),
          dvCertCalc: safeGetJson(STORAGE_DV_CERT_CALC, {}),
          testAttempts: safeGetJson(STORAGE_TEST_ATTEMPTS, [])
        };
        const blob = new Blob([JSON.stringify(localExport, null, 2)], { type: 'application/json;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'csodisha-my-local-data.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
        return;
      }
      try {
        const r = await fetch('/api/candidate/export-data', { credentials: 'include' });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) {
          pwToast.className = 'lms-toast lms-toast--err';
          pwToast.textContent = d.error || 'Could not export data.';
          pwToast.hidden = false;
          return;
        }
        const blob = new Blob([JSON.stringify(d.data, null, 2)], { type: 'application/json;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = d.filename || 'csodisha-my-data.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      } catch {}
    });
    const resetLocalBtn = el('button', 'lms-btn lms-btn--sm');
    resetLocalBtn.type = 'button';
    resetLocalBtn.id = 'lms-reset-local-workspace-btn';
    setBtnIcoText(resetLocalBtn, 'trash', 'Reset Local Workspace State', 'lms-svg-ico--sm');
    resetLocalBtn.addEventListener('click', () => {
      if (!window.confirm('Reset all local browser workspace data (preferences, bookmarks, custom drives, DV checklist) on this device?')) return;
      [
        STORAGE_PREFS, STORAGE_ASSIGN, STORAGE_POCKET, STORAGE_POCKET_LEGACY,
        STORAGE_CUSTOM_REFS, STORAGE_CUSTOM_DRIVES, STORAGE_DV_CHECKS,
        STORAGE_DV_CERT_CALC, STORAGE_MICRO_TOPICS, STORAGE_AI_SYLLABUS
      ].forEach((k) => { try { localStorage.removeItem(k); } catch {} });
      showUndoToast('Local workspace state cleared. Reloading fresh defaults…');
      setTimeout(() => window.location.reload(), 450);
    });
    rightsRow.append(expBtn, resetLocalBtn);
    secCard.appendChild(rightsRow);

    if (state.user) {
      const danger = el('div', 'lms-dpdp-danger');
      danger.appendChild(el('strong', '', 'DPDP Section 12 — Withdraw Consent & Permanently Delete My Account'));
      danger.appendChild(el('div', 'lms-row__meta', 'Permanently erases your student profile, sessions, bookmarks, checklist and study progress from Cloudflare D1. Type DELETE below to confirm.'));
      const delForm = el('form', 'lms-inline-actions');
      const delIn = el('input', 'lms-input');
      delIn.type = 'text';
      delIn.placeholder = 'Type DELETE to confirm permanent erasure';
      const delBtn = el('button', 'lms-btn lms-btn--danger lms-btn--sm', 'Permanently Delete My Account');
      delBtn.type = 'submit';
      delForm.append(delIn, delBtn);
      delForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (delIn.value.trim().toUpperCase() !== 'DELETE') {
          pwToast.className = 'lms-toast lms-toast--err';
          pwToast.textContent = 'Please type DELETE in uppercase to confirm permanent account erasure.';
          pwToast.hidden = false;
          return;
        }
        if (!window.confirm('Are you sure? This permanently erases your CSOdisha student account and cannot be undone.')) return;
        try {
          const r = await fetch('/api/candidate/delete-account', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirm: true, confirmText: 'DELETE' })
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.ok) {
            try {
              localStorage.removeItem(STORAGE_PREFS);
              localStorage.removeItem(STORAGE_ACCOUNT);
              localStorage.removeItem('cso_candidate_session_v1');
            } catch {}
            window.location.href = '/';
          } else {
            pwToast.className = 'lms-toast lms-toast--err';
            pwToast.textContent = d.error || 'Unable to delete account.';
            pwToast.hidden = false;
          }
        } catch {}
      });
      danger.appendChild(delForm);
      secCard.appendChild(danger);
    }

    frag.appendChild(secCard);
  }

  function renderAccountSettings(frag) {
    const card = el('section', 'lms-card');
    const accH1 = el('h1', 'lms-sec-title');
    accH1.appendChild(icoLabel('user', t('accountSettingsBtn'), 'lms-svg-ico--indigo'));
    card.appendChild(accH1);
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
    renderSecurityAndDpdpCards(frag);
  }

  function renderSettings(frag) {
    const card = el('section', 'lms-card');
    const setH1 = el('h1', 'lms-sec-title');
    setH1.appendChild(icoLabel('sliders', t('navSettings'), 'lms-svg-ico--indigo'));
    card.appendChild(setH1);
    const list = el('div', 'lms-list');

    const r1 = el('div', 'lms-row');
    const r1Title = el('div', 'lms-row__title');
    r1Title.appendChild(icoLabel('globe', 'Language (English / ଓଡ଼ିଆ)', 'lms-svg-ico--sm lms-svg-ico--indigo'));
    r1.appendChild(r1Title);
    const lBtn = el('button', 'lms-btn lms-btn--sm', state.lang === 'or' ? 'ଓଡ଼ିଆ' : 'English');
    lBtn.type = 'button';
    lBtn.addEventListener('click', toggleLang);
    r1.appendChild(lBtn);
    list.appendChild(r1);

    const r2 = el('div', 'lms-row');
    const r2Title = el('div', 'lms-row__title');
    r2Title.appendChild(icoLabel('sun', 'Theme (Light / Dark)', 'lms-svg-ico--sm lms-svg-ico--amber'));
    r2.appendChild(r2Title);
    const tBtn = el('button', 'lms-btn lms-btn--sm', 'Toggle Theme');
    tBtn.type = 'button';
    tBtn.addEventListener('click', toggleTheme);
    r2.appendChild(tBtn);
    list.appendChild(r2);

    const r3 = el('div', 'lms-row');
    const r3Main = el('div', 'lms-row__main');
    r3Main.appendChild(el('div', 'lms-row__title', 'Cache & Sync Diagnostic'));
    r3Main.appendChild(el('div', 'lms-row__meta', 'Clears stale local Pocket Dashboard & Service Worker cache and re-hydrates cleanly from Cloudflare D1 (zero server data loss).'));
    const clearBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    clearBtn.type = 'button';
    setBtnIcoText(clearBtn, 'refresh', 'Clear Local Cache & Sync', 'lms-svg-ico--sm');
    clearBtn.addEventListener('click', clearLocalCacheAndSync);
    r3.append(r3Main, clearBtn);
    list.appendChild(r3);

    card.appendChild(list);
    frag.appendChild(card);
    renderSecurityAndDpdpCards(frag);
  }

  // =========================================================================
  // v564 Dedicated Views for the 9-Button Living Civic Bento Left Dock
  // =========================================================================

  function formatExamStageSlug(rawStage) {
    const s = String(rawStage || '').trim().toLowerCase().replace(/[_\s]+/g, '-');
    if (s === 'exam-dates' || s === 'exam-date' || s === 'schedule') return 'Exam Schedule';
    if (s === 'admit-cards' || s === 'admit-card' || s === 'city-slip') return 'Admit Card';
    if (s === 'answer-keys' || s === 'answer-key') return 'Answer Key';
    if (s === 'results' || s === 'result' || s === 'scorecard') return 'Result';
    if (!s) return 'Exam Update';
    return s.split('-').map((w) => w ? (w[0].toUpperCase() + w.slice(1)) : '').join(' ');
  }

  function normalizeExamBodyName(rawBody, title, slug) {
    const raw = String(rawBody || '').trim();
    const hay = `${title || ''} ${slug || ''} ${raw}`.toLowerCase();
    if (/\bugc[\s-]?net\b|\bug-net\b/.test(hay)) return 'NTA / UGC NET';
    if (!raw || /^odisha\s*\/\s*national\s*board$/i.test(raw) || /^national\s*board$/i.test(raw)) {
      if (/\bctet\b|\bcbse\b/.test(hay)) return 'CBSE';
      if (/\bosstet\b|\botet\b|\bbse\s*odisha\b/.test(hay)) return 'BSE Odisha';
      if (/\bopsc\b|\boas\b|\bocs\b/.test(hay)) return 'OPSC';
      if (/\bossc\b|\bcglre\b|\bltr\b/.test(hay)) return 'OSSC';
      if (/\bosssc\b|\bamin\b|\bforest\b/.test(hay)) return 'OSSSC';
      if (/\bnta\b|\bcuet\b|\bneet\b|\bjee\b/.test(hay)) return 'NTA';
      if (/\boavs\b/.test(hay)) return 'OAVS';
    }
    return raw || 'Official Exam Authority';
  }

  function isExamRelevantToActiveTrack(ex, trackName) {
    if (!ex) return false;
    const tLow = String(trackName || '').toLowerCase();
    const exHay = `${ex.title_en || ''} ${ex.conducting_body || ''} ${ex.slug || ''}`.toLowerCase();
    if (/otet|osstet|oavs|ltr|b\.?ed|itep|ctet|kvs|nvs|teach/.test(tLow)) {
      return /otet|osstet|ctet|oavs|ltr|b\.?ed|itep|teach|kvs|nvs|ugc[\s-]?net|ug-net|ssb/.test(exHay);
    }
    if (/opsc|oas|ocs|civil/.test(tLow)) return /opsc|oas|ocs|aso|upsc|civil/.test(exHay);
    if (/ossc|cgl/.test(tLow)) return /ossc|cgl|chsl|ltr|odisha/.test(exHay);
    if (/osssc|ri\b|ari\b|amin|forest|peo/.test(tLow)) return /osssc|ri|ari|amin|forest|peo|odisha/.test(exHay);
    if (/ssb|lecturer|ugc[\s-]?net|net\b/.test(tLow)) return /ugc[\s-]?net|ug-net|ssb|lecturer|nta|csir/.test(exHay);
    if (/ssc|rrb|bank|ibps|sbi/.test(tLow)) return /ssc|rrb|ibps|sbi|bank|rail/.test(exHay);
    return true;
  }

  function getTrackSpecificCutoffsAndRules(trackName, fallbackCutoffs) {
    const low = String(trackName || '').toLowerCase();
    if (/\botet\b|\bosstet\b|\bctet\b/.test(low) && !/\boavs\b|\bltr\b/.test(low)) {
      return {
        ruleSummary: 'Statutory Qualifying Pass Threshold (BSE Odisha / CBSE): No negative marking; qualifying certificate grants eligibility for teacher recruitment.',
        rows: [
          { category: 'UR', range: '60% (90 / 150)', note: 'Statutory minimum qualifying mark (BSE Odisha / CBSE); no negative marking' },
          { category: 'SEBC', range: '50% (75 / 150)', note: '10% Odisha statutory relaxation (requires valid Odisha SEBC certificate)' },
          { category: 'OBC', range: '50% (75 / 150)', note: 'Central / State reserved qualifying minimum (55% for CTET OBC-NCL: 82/150)' },
          { category: 'EWS', range: '60% (90 / 150)', note: 'Same statutory pass mark as UR unless notified otherwise' },
          { category: 'Women', range: '60% / 50%', note: 'Follows respective vertical category qualifying threshold (UR 60%, Reserved 50%)' },
          { category: 'SC', range: '50% (75 / 150)', note: 'Statutory SC qualifying mark with lifetime TET validity' },
          { category: 'ST', range: '50% (75 / 150)', note: 'Statutory ST qualifying mark with lifetime TET validity' },
          { category: 'PwBD', range: '50% (75 / 150)', note: 'Statutory PwBD relaxation + compensatory exam time (20 min/hr)' }
        ]
      };
    }
    if (/\bltr\b|\boavs\b|leave\s+training\s+reserve|teach/.test(low)) {
      return {
        ruleSummary: 'Competitive Teaching CBT Cut-Offs (OSSC LTR / OAVS): 0.25 negative marking; Prelims 1:5 shortlisting followed by Mains stream merit.',
        rows: [
          { category: 'UR', range: '66% – 74%', note: 'Competitive CBT merit range; 0.25 negative marking per wrong answer' },
          { category: 'SEBC', range: '62% – 70%', note: '11.25% Odisha SEBC reservation; valid SEBC certificate mandatory at DV' },
          { category: 'OBC', range: '60% – 68%', note: 'Applies to Central OAVS/KVS/NVS cadres (OBC-NCL non-creamy layer)' },
          { category: 'EWS', range: '60% – 68%', note: '10% EWS merit band (Central/State as per advertisement)' },
          { category: 'Women', range: '58% – 66%', note: '33% horizontal Odisha Women reservation across every category' },
          { category: 'SC', range: '52% – 60%', note: '16.25% Odisha SC quota; zero OSSC exam fee' },
          { category: 'ST', range: '46% – 54%', note: '22.50% Odisha ST quota; zero OSSC exam fee' },
          { category: 'PwBD', range: '40% – 48%', note: '4% horizontal PwBD reservation + scribe/extra-time norms' }
        ]
      };
    }
    if (/\bopsc\b|\boas\b|\bocs\b|civil/.test(low)) {
      return {
        ruleSummary: 'OPSC OCS Competitive Prelims GS-I Cut-Off + Mandatory CSAT Paper II 33% Qualifying Minimum (1/3rd negative marking in both papers).',
        rows: [
          { category: 'UR', range: '52% – 60% (GS-I)', note: 'GS-I merit cut-off + mandatory 33% (66/200) qualifying in CSAT Paper II' },
          { category: 'SEBC', range: '48% – 56% (GS-I)', note: 'Odisha SEBC merit band + 33% CSAT qualifying + 5-yr age relaxation' },
          { category: 'OBC', range: '48% – 56% (GS-I)', note: 'Central UPSC OBC-NCL band (OPSC uses SEBC for Odisha residents)' },
          { category: 'EWS', range: '48% – 55% (GS-I)', note: '10% EWS band where notified; verify annual OPSC cutoff PDF' },
          { category: 'Women', range: '46% – 54% (GS-I)', note: '33% horizontal Women quota in Prelims 12x Mains shortlist' },
          { category: 'SC', range: '42% – 50% (GS-I)', note: '16.25% SC quota; 33% CSAT qualifying still mandatory' },
          { category: 'ST', range: '36% – 44% (GS-I)', note: '22.50% ST quota; 33% CSAT qualifying still mandatory' },
          { category: 'PwBD', range: '34% – 42% (GS-I)', note: '4% PwBD horizontal quota + 10-yr age relaxation' }
        ]
      };
    }
    if (/\bossc\b|\bcgl/.test(low)) {
      return {
        ruleSummary: 'OSSC CGLRE Multi-Shift Normalized CBT Cut-Offs: 0.25 negative marking; top 5x candidates shortlisted for Mains Written & Computer Skill Test.',
        rows: [
          { category: 'UR', range: '70% – 78%', note: 'Normalized multi-shift CBT Prelims range (top 5x shortlisted for Mains)' },
          { category: 'SEBC', range: '66% – 74%', note: '11.25% Odisha SEBC quota + 5-yr upper-age relaxation' },
          { category: 'OBC', range: '65% – 73%', note: 'Central SSC CGL OBC-NCL benchmark (OSSC applies Odisha SEBC)' },
          { category: 'EWS', range: '64% – 72%', note: 'Central EWS benchmark; check latest OSSC notification for applicability' },
          { category: 'Women', range: '61% – 69%', note: '33% Odisha Women horizontal reservation across all categories' },
          { category: 'SC', range: '55% – 63%', note: '16.25% SC quota; zero OSSC application fee' },
          { category: 'ST', range: '48% – 56%', note: '22.50% ST quota; zero OSSC application fee' },
          { category: 'PwBD', range: '42% – 50%', note: '4% horizontal PwBD quota; Computer Skill Test qualifying norms apply' }
        ]
      };
    }
    if (/\bosssc\b|\bri\b|\bari\b|\bamin\b|\bforest\b|\bpeo\b/.test(low)) {
      return {
        ruleSummary: 'OSSSC Combined Recruitment (CRE) District-Cadre Cut-Offs: Prelims CBT + Mains Written (Odia ME-standard proficiency mandatory; 0.33/0.25 negative marking).',
        rows: [
          { category: 'UR', range: '68% – 76%', note: 'District-wise vacancy cut-off; minimum 35% qualifying in Prelims/Mains' },
          { category: 'SEBC', range: '64% – 72%', note: '11.25% Odisha SEBC quota; 30% minimum statutory qualifying floor' },
          { category: 'OBC', range: '63% – 71%', note: 'Verify Odisha SEBC certificate (Central OBC not interchangeable for state posts)' },
          { category: 'EWS', range: '62% – 70%', note: 'Indicative range where EWS quota applies' },
          { category: 'Women', range: '60% – 68%', note: '33% horizontal Odisha Women reservation per district cadre' },
          { category: 'SC', range: '54% – 62%', note: '16.25% SC quota; 30% statutory qualifying floor; zero exam fee' },
          { category: 'ST', range: '48% – 56%', note: '22.50% ST quota; 30% statutory qualifying floor; zero exam fee' },
          { category: 'PwBD', range: '42% – 50%', note: '4% horizontal PwBD quota; PET/PST exemption rules per post' }
        ]
      };
    }
    if (/\bssb\b|lecturer|\bugc[\s-]?net\b|\bcsir[\s-]?net\b/.test(low)) {
      return {
        ruleSummary: 'UGC NET / SSB Odisha Lecturer Rules: Paper I + II aggregate minimum 40% (UR) / 35% (Reserved); top 6% qualify for Assistant Professor (UGC NET).',
        rows: [
          { category: 'UR', range: '62% – 72% (Min 40%)', note: '40% aggregate qualifying floor; top 6% merit cutoff for Asst. Professor / JRF' },
          { category: 'SEBC', range: '56% – 66% (Min 35%)', note: 'Odisha SSB 11.25% SEBC quota; 35% statutory aggregate floor' },
          { category: 'OBC', range: '56% – 65% (Min 35%)', note: 'NTA UGC NET 27% OBC-NCL quota; 35% aggregate qualifying floor' },
          { category: 'EWS', range: '56% – 65% (Min 40%)', note: '10% EWS merit band (Central UGC NET)' },
          { category: 'Women', range: '55% – 65%', note: '33% Women horizontal reservation in SSB Odisha Lecturer recruitment' },
          { category: 'SC', range: '50% – 60% (Min 35%)', note: '35% aggregate qualifying floor + subject-wise JRF merit relaxation' },
          { category: 'ST', range: '46% – 56% (Min 35%)', note: '35% aggregate qualifying floor + subject-wise JRF merit relaxation' },
          { category: 'PwBD', range: '42% – 52% (Min 35%)', note: '5% PwBD quota + extra time (20 min/hr)' }
        ]
      };
    }
    return {
      ruleSummary: 'Competitive Exam Indicative Cut-Offs: Verify stage-wise qualifying minimums, negative marking, and category reservation in the official .gov.in PDF.',
      rows: (Array.isArray(fallbackCutoffs) && fallbackCutoffs.length) ? fallbackCutoffs : [
        { category: 'UR', range: '68% – 76%', note: 'Competitive CBT indicative range — verify official commission cutoff PDF' },
        { category: 'SEBC', range: '64% – 72%', note: 'Odisha SEBC statutory reservation benchmark' },
        { category: 'OBC', range: '63% – 71%', note: 'Central OBC-NCL non-creamy layer benchmark' },
        { category: 'EWS', range: '62% – 70%', note: '10% EWS reservation benchmark' },
        { category: 'Women', range: '60% – 69%', note: '33% Odisha Women horizontal reservation' },
        { category: 'SC', range: '54% – 63%', note: 'Statutory SC reservation benchmark' },
        { category: 'ST', range: '48% – 58%', note: 'Statutory ST reservation benchmark' },
        { category: 'PwBD', range: '42% – 52%', note: 'Horizontal PwBD benchmark with extra-time norms' }
      ]
    };
  }

  function openExamTrackResolverModal() {
    const prev = document.getElementById('lms-v573-resolver-backdrop');
    if (prev) prev.remove();
    const bd = el('div', 'lms-modal-backdrop');
    bd.id = 'lms-v573-resolver-backdrop';
    const modal = el('div', 'lms-modal lms-v573-resolver-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Switch or Resolve Exam Track');

    const closeModal = () => bd.remove();
    bd.addEventListener('click', (ev) => { if (ev.target === bd) closeModal(); });

    const head = el('div', 'lms-sec-head');
    const hTitle = el('h2', 'lms-sec-title');
    hTitle.appendChild(icoLabel('compass', 'Switch / Resolve Exam Track', 'lms-svg-ico--emerald'));
    const xBtn = el('button', 'lms-v568-icon-mini');
    xBtn.type = 'button';
    xBtn.setAttribute('aria-label', 'Close Exam Track Resolver');
    xBtn.appendChild(svgIcon('x', 'lms-svg-ico--sm'));
    xBtn.addEventListener('click', closeModal);
    head.append(hTitle, xBtn);

    const form = el('form', 'lms-form');
    const currentTrack = getCanonicalActiveTrackName();

    const presetLbl = el('label', 'lms-v572-pref-lbl', 'Choose Verified Odisha or National Exam Track');
    const trackSel = el('select', 'lms-input');
    trackSel.setAttribute('aria-label', 'Exam Track Preset');
    const choices = V572_TRACK_PRESETS.filter((x) => x !== '__custom__');
    if (currentTrack && !choices.includes(currentTrack)) choices.unshift(currentTrack);
    choices.forEach((tk) => {
      const o = el('option', '', tk);
      o.value = tk;
      if (tk === currentTrack) o.selected = true;
      trackSel.appendChild(o);
    });

    const streamLbl = el('label', 'lms-v572-pref-lbl', 'Subject / Stream Specialization');
    const streamSel = el('select', 'lms-input');
    streamSel.setAttribute('aria-label', 'Subject or Stream Specialization');
    V572_STREAM_OPTIONS.forEach(([sk, sl]) => {
      const o = el('option', '', sl);
      o.value = sk;
      if (state.syllabusStream === sk) o.selected = true;
      streamSel.appendChild(o);
    });

    const customLbl = el('label', 'lms-v572-pref-lbl', 'Or Resolve Any Custom / Unlisted Exam Track (Optional)');
    const customIn = el('input', 'lms-input');
    customIn.type = 'text';
    customIn.maxLength = 100;
    customIn.placeholder = 'e.g., Odisha Junior Teacher, OPSC AEE Civil, SSB Odia Lecturer…';
    customIn.value = state.syllabusCustomExam || '';
    customIn.setAttribute('aria-label', 'Custom Exam Track Name');

    const statusLine = el('div', 'lms-row__meta', 'Switching track automatically updates Track Dossier, Left Sidebar, AI Syllabus (v572), Exam Readiness Ring & Daily Roadmap.');

    const acts = el('div', 'lms-inline-actions');
    const applyBtn = el('button', 'lms-btn lms-btn--primary', 'Apply & Sync Track');
    applyBtn.type = 'submit';
    const fullWizBtn = el('button', 'lms-btn', 'Full Profile & Eligibility Wizard');
    fullWizBtn.type = 'button';
    fullWizBtn.addEventListener('click', () => {
      closeModal();
      openPreferenceWizardModal(1);
    });
    const cancelBtn = el('button', 'lms-btn', 'Cancel');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closeModal);
    acts.append(applyBtn, fullWizBtn, cancelBtn);

    form.append(presetLbl, trackSel, streamLbl, streamSel, customLbl, customIn, statusLine, acts);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const customVal = customIn.value.trim();
      const chosenTrack = customVal || trackSel.value || 'OSSC CGLRE';
      const chosenStream = streamSel.value || 'general';
      applyBtn.disabled = true;
      applyBtn.textContent = 'Syncing Track…';

      if (!state.studentPreferences) state.studentPreferences = {};
      state.studentPreferences.exact_track = chosenTrack;
      state.studentPreferences.exam_track = chosenTrack;
      state.syllabusStream = chosenStream;
      state.syllabusCustomExam = customVal;

      if (state.user) {
        try {
          const r = await fetch('/api/candidate/track-resolve', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'resolve',
              course_name: chosenTrack,
              stream: chosenStream,
              state_ut: state.stateUt || 'Odisha'
            })
          });
          const d = await r.json().catch(() => null);
          if (r.ok && d && d.ok && d.dossier) {
            state.trackDossier = d.dossier;
          }
        } catch {}
      }
      if (!state.trackDossier || state.trackDossier.course_name !== chosenTrack) {
        state.trackDossier = Object.assign({}, getActiveTrackDossier(), {
          slug: chosenTrack.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'exam-track',
          course_name: chosenTrack
        });
      }
      savePocketDashboard();
      closeModal();
      renderAllSurfaces();
      await ensureAutoSyllabusForPreferences({ forceAi: Boolean(customVal), silent: false, syncRoadmap: true });
    });

    modal.append(head, form);
    bd.appendChild(modal);
    document.body.appendChild(bd);
    setTimeout(() => { try { trackSel.focus(); } catch {} }, 0);
  }

  // View 2: Track Dossier & Dates (v573 Overhaul: Synced Track Title, + Switch/Resolve Exam Track CTA, Track-Accurate Cut-Offs, Clean Exam Tags & 1.5px SVGs)
  function renderDossier(frag) {
    const d = getActiveTrackDossier();
    const syncedTrackName = getCanonicalActiveTrackName();
    const myCat = (state.studentPreferences && state.studentPreferences.category) || d.highlighted_category || 'UR';
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const dH1 = el('h1', 'lms-sec-title');
    dH1.appendChild(icoLabel('compass', `${tModeLabel('navDossier')}: ${syncedTrackName}`, 'lms-svg-ico--emerald'));
    head.appendChild(dH1);
    const hActs = el('div', 'lms-inline-actions');
    const wizBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(wizBtn, 'plus', 'Switch / Resolve Exam Track', 'lms-svg-ico--sm');
    wizBtn.type = 'button';
    wizBtn.setAttribute('aria-label', '+ Switch / Resolve Exam Track');
    wizBtn.addEventListener('click', openExamTrackResolverModal);
    const portalA = el('a', 'lms-btn lms-btn--sm', 'Official .gov.in Portal ↗');
    portalA.href = (state.aiSyllabus && state.aiSyllabus.official_portal) || d.official_portal || 'https://www.odisha.gov.in';
    portalA.target = '_blank';
    portalA.rel = 'noopener noreferrer';
    hActs.append(wizBtn, portalA);
    head.appendChild(hActs);
    card.appendChild(head);

    card.appendChild(el('span', 'lms-v561-sgi-badge', d.sgi_badge || SGI_BADGE_TEXT));

    const metaGrid = el('div', 'lms-grid-2');
    [
      ['Conducting Authority', (state.aiSyllabus && state.aiSyllabus.conducting_body) || d.conducting_body || 'Official State Commission'],
      ['Negative Marking Rule', d.negative_marking || 'Verify official notice PDF'],
      ['Exam Pattern & Stages', d.exam_pattern || 'CBT Screening + Mains + DV'],
      ['High-Yield Strategy', d.strategy_summary || 'Focus on core syllabus + last 5 years PYQs']
    ].forEach(([lbl, val]) => {
      const box = el('div', 'lms-row');
      const m = el('div', 'lms-row__main');
      m.appendChild(el('strong', '', lbl));
      m.appendChild(el('div', 'lms-row__meta', val));
      box.appendChild(m);
      metaGrid.appendChild(box);
    });
    card.appendChild(metaGrid);
    frag.appendChild(card);

    // Track-Specific Cut-Offs & Qualifying Rules Table
    const cutSpec = getTrackSpecificCutoffsAndRules(syncedTrackName, d.category_cutoffs);
    const cutCard = el('section', 'lms-card');
    const cHead = el('div', 'lms-sec-head');
    const cH2 = el('h2', 'lms-sec-title');
    cH2.appendChild(icoLabel('barChart', `Category-Wise Indicative Cut-Offs (Your Category: ${myCat})`, 'lms-svg-ico--indigo'));
    cHead.appendChild(cH2);
    cutCard.appendChild(cHead);
    if (cutSpec.ruleSummary) {
      cutCard.appendChild(el('div', 'lms-dpdp-notice', cutSpec.ruleSummary));
    }
    const tbl = el('table', 'lms-v564-cutoff-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Category', 'Indicative Safe / Pass Range', 'Qualifying & Reservation Guidance'].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    tbl.appendChild(thead);
    const tbody = document.createElement('tbody');
    (cutSpec.rows || []).forEach((row) => {
      const tr = document.createElement('tr');
      if (String(row.category || '').toLowerCase() === String(myCat).toLowerCase()) tr.className = 'is-my-cat';
      tr.append(
        el('td', '', row.category + (tr.className ? ' ★ You' : '')),
        el('td', 'lms-v564-tabular', row.range),
        el('td', '', row.note)
      );
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    cutCard.appendChild(tbl);
    frag.appendChild(cutCard);

    // Verified Upcoming Exam Dates & Schedules (Clean Tags + Track-Relevant / All Exams Filter + Clickable Inspector)
    if (Array.isArray(state.eligibleExams) && state.eligibleExams.length) {
      const exCard = el('section', 'lms-card');
      const exHead = el('div', 'lms-sec-head');
      const exH2 = el('h2', 'lms-sec-title');
      exH2.appendChild(icoLabel('calendar', 'Verified Upcoming Exam Dates & Schedules', 'lms-svg-ico--amber'));
      exHead.appendChild(exH2);

      const relExams = state.eligibleExams.filter((ex) => isExamRelevantToActiveTrack(ex, syncedTrackName));
      const fWrap = el('div', 'lms-v573-filter-pills');
      fWrap.setAttribute('role', 'group');
      fWrap.setAttribute('aria-label', 'Filter upcoming exam schedules');
      [
        ['track', `Track-Relevant (${relExams.length})`],
        ['all', `All Exams (${state.eligibleExams.length})`]
      ].forEach(([fk, fl]) => {
        const fb = el('button', 'lms-strip-pill' + (state.dossierExamsFilter === fk ? ' is-active' : ''), fl);
        fb.type = 'button';
        fb.setAttribute('aria-pressed', state.dossierExamsFilter === fk ? 'true' : 'false');
        fb.addEventListener('click', () => {
          state.dossierExamsFilter = fk;
          renderCenter();
        });
        fWrap.appendChild(fb);
      });
      exHead.appendChild(fWrap);
      exCard.appendChild(exHead);

      const shownExams = state.dossierExamsFilter === 'track'
        ? (relExams.length ? relExams : state.eligibleExams)
        : state.eligibleExams;
      if (state.dossierExamsFilter === 'track' && !relExams.length) {
        exCard.appendChild(el('div', 'lms-row__meta', `No schedules specific to ${syncedTrackName} yet — showing all verified upcoming Odisha & National exams:`));
      }

      const list = el('div', 'lms-list');
      shownExams.forEach((ex) => {
        const cleanBody = normalizeExamBodyName(ex.conducting_body, ex.title_en, ex.slug);
        const cleanStage = formatExamStageSlug(ex.stage);
        const r = el('div', 'lms-row lms-v568-row-clickable');
        r.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest('a, button')) return;
          openInspectorDrawer({ kind: 'exam', exam: ex });
        });
        const m = el('div', 'lms-row__main');
        const a = el('a', 'lms-row__title', ex.title_en);
        a.href = ex.href || '/exam-updates/';
        m.append(a, el('div', 'lms-row__meta', `${cleanBody} · ${ex.exam_event_date || 'Check Schedule'} · ${cleanStage}`));

        const rActs = el('div', 'lms-inline-actions');
        rActs.appendChild(el('span', 'lms-tag lms-tag--info', cleanStage));
        rActs.appendChild(el('span', 'lms-tag lms-tag--ok', ex.eligibilityTag || 'Verified'));
        const inspBtn = el('button', 'lms-btn lms-btn--sm', 'Inspect');
        inspBtn.type = 'button';
        inspBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openInspectorDrawer({ kind: 'exam', exam: ex });
        });
        rActs.appendChild(inspBtn);
        r.append(m, rActs);
        list.appendChild(r);
      });
      exCard.appendChild(list);
      frag.appendChild(exCard);
    }
  }

  // View 3: Syllabus & Progress (v574 Official Syllabus Uploader, Full-Screen Viewer, Clickable Micro-Topics & Detailed Official Syllabus Mode)
  function renderSyllabus(frag) {
    const d = getActiveTrackDossier();
    const sylParams = getActiveSyllabusPrefParams();
    const activeSlug = (state.aiSyllabus && state.aiSyllabus.slug) || d.slug;
    const activeName = getCanonicalActiveTrackName();
    const effectivePapers = getEffectiveSyllabusPapers();
    const sylSum = getSyllabusReadinessSummary();
    const uploadMeta = (state.uploadedSyllabiMeta && state.uploadedSyllabiMeta[activeSlug]) || null;

    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const sH1 = el('h1', 'lms-sec-title');
    sH1.appendChild(icoLabel('syllabus', `${tModeLabel('navSyllabus')} — ${activeName}`, 'lms-svg-ico--emerald'));
    head.appendChild(sH1);
    const hActs = el('div', 'lms-inline-actions');
    hActs.appendChild(el('span', 'lms-tag lms-tag--ok lms-v564-tabular', `${sylSum.readyCount}/${Math.max(1, sylSum.totalCount)} Ready`));

    const upSylBtn = el('button', 'lms-btn lms-btn--sm lms-v574-upload-btn');
    setBtnIcoText(upSylBtn, 'upload', '+ Upload Official Syllabus', 'lms-svg-ico--sm');
    upSylBtn.type = 'button';
    upSylBtn.title = 'Store your official .gov.in syllabus PDF, image, or notes locally on this device (IndexedDB)';
    upSylBtn.addEventListener('click', () => triggerOfficialSyllabusUpload(activeSlug, true));

    const fsBtn = el('button', 'lms-btn lms-btn--sm lms-v574-fs-btn');
    setBtnIcoText(fsBtn, 'maximize', 'Full-Screen Viewer', 'lms-svg-ico--sm');
    fsBtn.type = 'button';
    fsBtn.title = 'Open Full-Screen Official Syllabus & Split-Pane Checklist Reader';
    fsBtn.addEventListener('click', () => openSyllabusFullScreenViewer({ paneMode: uploadMeta ? 'split' : 'syllabus' }));

    const hyBtn = el('button', 'lms-strip-pill' + (state.syllabusHighYieldOnly ? ' is-active' : ''));
    setBtnIcoText(hyBtn, 'flame', 'High Yield Only', 'lms-svg-ico--sm lms-svg-ico--amber');
    hyBtn.type = 'button';
    hyBtn.setAttribute('aria-pressed', state.syllabusHighYieldOnly ? 'true' : 'false');
    hyBtn.addEventListener('click', () => {
      state.syllabusHighYieldOnly = !state.syllabusHighYieldOnly;
      renderCenter();
    });
    const rebBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(rebBtn, 'calendar', 'Sunday Plan Rebalancer', 'lms-svg-ico--sm');
    rebBtn.type = 'button';
    rebBtn.addEventListener('click', rebalanceSundayPlan);
    hActs.append(upSylBtn, fsBtn, hyBtn, rebBtn);
    head.appendChild(hActs);
    card.appendChild(head);

    // v572/v574: Compact Preference, View-Mode Toggle & Auto-Syllabus Bar
    const prefBar = el('div', 'lms-v572-syl-pref-bar');
    prefBar.setAttribute('role', 'region');
    prefBar.setAttribute('aria-label', 'Syllabus Exam Track, Stream and View Mode Preferences');

    const trackField = el('div', 'lms-v572-pref-field');
    trackField.appendChild(el('label', 'lms-v572-pref-lbl', 'Exam Track'));
    const trackSel = el('select', 'lms-input lms-v572-pref-sel');
    trackSel.setAttribute('aria-label', 'Select Exam Track for Auto-Syllabus');
    const currentTrackStr = sylParams.trackId;
    const trackChoices = V572_TRACK_PRESETS.slice();
    if (currentTrackStr && !trackChoices.includes(currentTrackStr) && !state.syllabusCustomExam) {
      trackChoices.unshift(currentTrackStr);
    }
    trackChoices.forEach((tk) => {
      const o = el('option', '', tk === '__custom__' ? 'Custom Exam…' : tk);
      o.value = tk;
      if ((tk === '__custom__' && state.syllabusCustomExam) || (tk === currentTrackStr && !state.syllabusCustomExam)) {
        o.selected = true;
      }
      trackSel.appendChild(o);
    });
    trackSel.addEventListener('change', () => {
      const val = trackSel.value;
      if (val === '__custom__') {
        state.syllabusCustomExam = state.syllabusCustomExam || currentTrackStr || 'Custom Odisha Exam';
        renderCenter();
        return;
      }
      state.syllabusCustomExam = '';
      if (!state.studentPreferences) state.studentPreferences = {};
      state.studentPreferences.exact_track = val;
      state.studentPreferences.exam_track = val;
      savePocketDashboard();
      ensureAutoSyllabusForPreferences({ forceAi: false, silent: false, syncRoadmap: true });
    });
    trackField.appendChild(trackSel);

    const streamField = el('div', 'lms-v572-pref-field');
    streamField.appendChild(el('label', 'lms-v572-pref-lbl', 'Subject / Stream'));
    const streamSel = el('select', 'lms-input lms-v572-pref-sel');
    streamSel.setAttribute('aria-label', 'Select Subject Stream for Auto-Syllabus');
    V572_STREAM_OPTIONS.forEach(([sk, sl]) => {
      const o = el('option', '', sl);
      o.value = sk;
      if (state.syllabusStream === sk) o.selected = true;
      streamSel.appendChild(o);
    });
    streamSel.addEventListener('change', () => {
      state.syllabusStream = streamSel.value || 'general';
      savePocketDashboard();
      ensureAutoSyllabusForPreferences({ forceAi: false, silent: false, syncRoadmap: true });
    });
    streamField.appendChild(streamSel);

    const winField = el('div', 'lms-v572-pref-field');
    winField.appendChild(el('label', 'lms-v572-pref-lbl', 'Target Window'));
    const winSel = el('select', 'lms-input lms-v572-pref-sel');
    winSel.setAttribute('aria-label', 'Select Target Exam Window');
    V572_TARGET_WINDOWS.forEach((tw) => {
      const o = el('option', '', tw);
      o.value = tw;
      if (state.syllabusTargetWindow === tw) o.selected = true;
      winSel.appendChild(o);
    });
    winSel.addEventListener('change', () => {
      state.syllabusTargetWindow = winSel.value || '2026–27 Cycle';
      savePocketDashboard();
      ensureAutoSyllabusForPreferences({ forceAi: false, silent: false, syncRoadmap: true });
    });
    winField.appendChild(winSel);

    const regenField = el('div', 'lms-v572-pref-act');
    const regenSylBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm lms-v572-regen-btn');
    regenSylBtn.type = 'button';
    regenSylBtn.disabled = Boolean(state.aiSyllabusLoading);
    setBtnIcoText(
      regenSylBtn,
      state.aiSyllabusLoading ? 'refresh' : 'sparkles',
      state.aiSyllabusLoading ? 'Generating…' : 'Regenerate AI Syllabus',
      'lms-svg-ico--sm'
    );
    regenSylBtn.addEventListener('click', () => {
      ensureAutoSyllabusForPreferences({ forceAi: true, silent: false, syncRoadmap: true });
    });
    regenField.appendChild(regenSylBtn);

    const barRow = el('div', 'lms-v572-pref-grid');
    barRow.append(trackField, streamField, winField, regenField);
    prefBar.appendChild(barRow);

    if (state.syllabusCustomExam) {
      const custForm = el('form', 'lms-v572-custom-exam-row');
      const custIn = el('input', 'lms-input');
      custIn.type = 'text';
      custIn.maxLength = 100;
      custIn.value = state.syllabusCustomExam;
      custIn.placeholder = 'Enter custom exam name (e.g., Odisha Junior Teacher, OPSC AEE Civil)…';
      custIn.setAttribute('aria-label', 'Custom Exam Name');
      const custGo = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Generate Custom Syllabus');
      custGo.type = 'submit';
      custForm.append(custIn, custGo);
      custForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const v = custIn.value.trim();
        if (!v) return;
        state.syllabusCustomExam = v;
        savePocketDashboard();
        ensureAutoSyllabusForPreferences({ forceAi: true, silent: false, syncRoadmap: true });
      });
      prefBar.appendChild(custForm);
    }

    // View Mode Toggle ('Compact View' | 'Detailed Official Syllabus') + On-Device Uploaded File Chip
    const modeRow = el('div', 'lms-v574-mode-row');
    const viewToggle = el('div', 'lms-v574-view-toggle');
    viewToggle.setAttribute('role', 'group');
    viewToggle.setAttribute('aria-label', 'Syllabus Display Mode');
    [
      ['compact', 'Compact View'],
      ['detailed', 'Detailed Official Syllabus']
    ].forEach(([vmKey, vmLbl]) => {
      const vb = el('button', 'lms-strip-pill' + (state.syllabusViewMode === vmKey ? ' is-active' : ''), vmLbl);
      vb.type = 'button';
      vb.setAttribute('aria-pressed', state.syllabusViewMode === vmKey ? 'true' : 'false');
      vb.addEventListener('click', () => {
        state.syllabusViewMode = vmKey;
        renderCenter();
      });
      viewToggle.appendChild(vb);
    });
    modeRow.appendChild(viewToggle);

    if (uploadMeta) {
      const fileChip = el('div', 'lms-v574-local-file-chip');
      fileChip.appendChild(icoLabel('fileText', `${uploadMeta.name} (${formatFileSizeKb(uploadMeta.size)}) · Local On-Device`, 'lms-svg-ico--sm lms-svg-ico--emerald'));
      const openDocB = el('button', 'lms-btn lms-btn--sm', 'Open Split-Pane');
      openDocB.type = 'button';
      openDocB.addEventListener('click', () => openSyllabusFullScreenViewer({ paneMode: 'split' }));
      const delDocB = el('button', 'lms-btn lms-btn--sm', '×');
      delDocB.type = 'button';
      delDocB.setAttribute('aria-label', 'Remove local uploaded syllabus file');
      delDocB.addEventListener('click', () => deleteUploadedSyllabusFile(activeSlug));
      fileChip.append(openDocB, delDocB);
      modeRow.appendChild(fileChip);
    }
    prefBar.appendChild(modeRow);

    const sgiFoot = el('div', 'lms-v572-syl-sgi-row');
    sgiFoot.appendChild(el('span', 'lms-v561-sgi-badge', (state.aiSyllabus && state.aiSyllabus.sgi_badge) || V572_SGI_SYLLABUS_BADGE));
    sgiFoot.appendChild(el('span', 'lms-row__meta', 'Click any unit row to expand its interactive micro-topic checklist, or open Full-Screen Viewer for split-pane PDF study.'));
    prefBar.appendChild(sgiFoot);
    card.appendChild(prefBar);

    const statusMeta = {
      new: { lbl: 'New', cls: 'lms-tag' },
      in_progress: { lbl: 'In Progress', cls: 'lms-tag lms-tag--info' },
      practised: { lbl: 'Practised (+2d/+7d)', cls: 'lms-tag lms-tag--warn' },
      exam_ready: { lbl: 'Exam-Ready', cls: 'lms-tag lms-tag--ok' }
    };

    effectivePapers.forEach((pp) => {
      const units = (pp.units || []).filter((u) => {
        if (!matchesSearch(`${u.title} ${(u.topics || []).join(' ')}`)) return false;
        if (state.syllabusHighYieldOnly && !/high/i.test(String(u.weightage || ''))) return false;
        return true;
      });
      if (!units.length) return;

      const pBox = el('div', 'lms-list lms-v574-paper-group');
      const pHead = el('div', 'lms-v574-paper-head');
      pHead.appendChild(el('h2', 'lms-sec-title', pp.paper));
      if (state.syllabusViewMode === 'detailed') {
        const pPills = el('div', 'lms-v574-paper-pills');
        [pp.paper_marks, pp.paper_questions, pp.paper_duration, pp.negative_marking].filter(Boolean).forEach((m) => {
          pPills.appendChild(el('span', 'lms-tag lms-tag--info', m));
        });
        const fsReaderBtn = el('button', 'lms-btn lms-btn--sm');
        setBtnIcoText(fsReaderBtn, 'maximize', 'Full-Screen Reader', 'lms-svg-ico--sm');
        fsReaderBtn.type = 'button';
        fsReaderBtn.addEventListener('click', () => openSyllabusFullScreenViewer({ paneMode: uploadMeta ? 'split' : 'syllabus' }));
        pPills.appendChild(fsReaderBtn);
        pHead.appendChild(pPills);
      }
      pBox.appendChild(pHead);

      units.forEach((u) => {
        const prog = getUnitProgress(activeSlug, u.key);
        const stInfo = statusMeta[prog.status] || statusMeta.new;
        const mProg = getUnitMicroTopicProgress(activeSlug, u);
        const hasSavedNote = Boolean(prog.personal_note && String(prog.personal_note).trim());
        const isNoteOpen = Boolean(state.openNoteUnits && state.openNoteUnits[u.key]);
        const isExpanded = state.syllabusViewMode === 'detailed' || Boolean(state.expandedSyllabusUnits && state.expandedSyllabusUnits[u.key]);

        const row = el('div', 'lms-row lms-v566-syl-row lms-v568-row-clickable' + (isExpanded ? ' is-expanded' : ''));
        row.setAttribute('data-unit-key', u.key);
        row.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest('button, input, label, form, a')) return;
          if (state.syllabusViewMode === 'detailed') return;
          state.expandedSyllabusUnits = Object.assign({}, state.expandedSyllabusUnits, { [u.key]: !isExpanded });
          renderCenter();
        });

        const topLine = el('div', 'lms-v566-syl-top');
        const main = el('div', 'lms-row__main');
        const titleRow = el('div', 'lms-v574-unit-title-row');
        const expChev = el('span', 'lms-v574-exp-chev', isExpanded ? '▾' : '▸');
        expChev.setAttribute('aria-hidden', 'true');
        titleRow.append(expChev, el('span', 'lms-row__title', u.title));
        if (mProg.total > 0) {
          titleRow.appendChild(el('span', `lms-tag ${mProg.checked === mProg.total ? 'lms-tag--ok' : ''} lms-v564-tabular`, `${mProg.checked}/${mProg.total} topics`));
        }
        main.appendChild(titleRow);
        const topicTxt = Array.isArray(u.topics) && u.topics.length ? u.topics.join(' · ') : '';
        main.appendChild(el('div', 'lms-row__meta', `${u.weightage || 'Core (20%)'}${topicTxt ? ' — ' + topicTxt : ''}${prog.next_review_at ? ' · Next Review: ' + prog.next_review_at : ''}`));

        const uActs = el('div', 'lms-inline-actions');
        const noteToggleBtn = el('button', 'lms-btn lms-btn--sm lms-v572-note-toggle', isNoteOpen ? 'Close Note' : (hasSavedNote ? 'Edit Note' : '+ Note'));
        noteToggleBtn.type = 'button';
        noteToggleBtn.setAttribute('aria-expanded', isNoteOpen ? 'true' : 'false');
        noteToggleBtn.addEventListener('click', () => {
          state.openNoteUnits = Object.assign({}, state.openNoteUnits, { [u.key]: !isNoteOpen });
          renderCenter();
        });
        const cycBtn = el('button', 'lms-btn lms-btn--sm', stInfo.lbl);
        cycBtn.type = 'button';
        cycBtn.addEventListener('click', () => cycleSyllabusUnit(activeSlug, u.key));
        const inspBtn = el('button', 'lms-btn lms-btn--sm', 'Inspect');
        inspBtn.type = 'button';
        inspBtn.addEventListener('click', () => openInspectorDrawer({ kind: 'syllabus', trackSlug: activeSlug, paper: pp.paper, unit: u }));
        uActs.append(noteToggleBtn, cycBtn, inspBtn);
        topLine.append(main, uActs);
        row.appendChild(topLine);

        // Expandable Inline Micro-Topic Checklist Panel (Compact click-to-expand OR always expanded in Detailed Official Syllabus mode)
        if (isExpanded) {
          const panel = el('div', 'lms-v574-micro-panel');
          const pTop = el('div', 'lms-v574-micro-panel__head');
          pTop.appendChild(el('span', 'lms-row__meta lms-v564-tabular', `Interactive Micro-Topic Checklist · ${mProg.checked}/${mProg.total} Completed (${mProg.pct}%)`));
          const detBtn = el('button', 'lms-btn lms-btn--sm lms-v574-detail-btn');
          setBtnIcoText(detBtn, 'fileText', 'Detailed Syllabus', 'lms-svg-ico--sm');
          detBtn.type = 'button';
          detBtn.addEventListener('click', () => openSyllabusFullScreenViewer({ paneMode: uploadMeta ? 'split' : 'syllabus', unitKey: u.key }));
          pTop.appendChild(detBtn);
          panel.appendChild(pTop);

          let runningIdx = 0;
          (u.detailed_sections || []).forEach((sec) => {
            const secEl = el('div', 'lms-v574-detail-sec');
            const sh = el('div', 'lms-v574-detail-sec__head');
            sh.append(el('span', 'lms-v574-detail-sec__title', sec.heading), el('span', 'lms-row__meta', sec.marks_hint || ''));
            secEl.appendChild(sh);
            const ul = el('ul', 'lms-v574-micro-list');
            (sec.subtopics || []).forEach((st) => {
              const myIdx = runningIdx++;
              const isChk = Boolean(state.microTopicChecks && state.microTopicChecks[getMicroTopicKey(activeSlug, u.key, myIdx)]);
              const li = el('li', 'lms-v574-micro-item' + (isChk ? ' is-done' : ''));
              const lbl = el('label', 'lms-v574-micro-lbl');
              const chk = document.createElement('input');
              chk.type = 'checkbox';
              chk.className = 'lms-assign-check';
              chk.checked = isChk;
              chk.setAttribute('aria-label', st);
              chk.addEventListener('change', () => toggleUnitMicroTopic(activeSlug, u, myIdx, chk.checked));
              lbl.append(chk, el('span', '', st));
              li.appendChild(lbl);
              ul.appendChild(li);
            });
            secEl.appendChild(ul);
            panel.appendChild(secEl);
          });
          row.appendChild(panel);
        }

        // Always show saved revision notes inline cleanly; collapse empty inputs behind '+ Note'
        if (hasSavedNote && !isNoteOpen) {
          const savedBox = el('div', 'lms-v572-saved-note');
          savedBox.appendChild(icoLabel('edit', prog.personal_note, 'lms-svg-ico--sm'));
          row.appendChild(savedBox);
        }
        if (isNoteOpen) {
          const noteForm = el('form', 'lms-v566-unit-note-form');
          const noteIn = el('input', 'lms-input');
          noteIn.type = 'text';
          noteIn.maxLength = 500;
          noteIn.value = prog.personal_note || '';
          noteIn.placeholder = 'Add personal revision / formula note for this unit…';
          noteIn.setAttribute('aria-label', `Personal revision note for ${u.title}`);
          const saveNoteBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Save Note');
          saveNoteBtn.type = 'submit';
          noteForm.append(noteIn, saveNoteBtn);
          noteForm.addEventListener('submit', (ev) => {
            ev.preventDefault();
            saveSyllabusPersonalNote(activeSlug, u.key, noteIn.value);
            state.openNoteUnits = Object.assign({}, state.openNoteUnits, { [u.key]: false });
            renderCenter();
          });
          row.appendChild(noteForm);
        }
        pBox.appendChild(row);
      });
      card.appendChild(pBox);
    });
    frag.appendChild(card);
  }

  // View 4: PYQs & Practice Drill (PYQ Vault + 5-MCQ Adaptive Drill + Interactive Mistake Log + Track-Matched CBT Mock Runner)
  function renderPyqs(frag) {
    const d = getActiveTrackDossier();
    const activeTrackName = getCanonicalActiveTrackName();
    const pyqCard = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const pyqH1 = el('h1', 'lms-sec-title');
    pyqH1.appendChild(icoLabel('zap', `${tModeLabel('navPyqs')} — ${activeTrackName}`, 'lms-svg-ico--indigo'));
    head.appendChild(pyqH1);
    const acts = el('div', 'lms-inline-actions');
    const drillBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    drillBtn.type = 'button';
    setBtnIcoText(drillBtn, 'zap', '5-MCQ Adaptive Weak-Subject Drill', 'lms-svg-ico--sm');
    drillBtn.addEventListener('click', () => openDailyMicroQuizModal());
    const pyqVaultA = el('a', 'lms-btn lms-btn--sm');
    pyqVaultA.href = '/study-library/pyqs/';
    setBtnIcoText(pyqVaultA, 'external', 'Open Full PYQ Vault', 'lms-svg-ico--sm');
    acts.append(drillBtn, pyqVaultA);
    head.appendChild(acts);
    pyqCard.appendChild(head);

    const pList = el('div', 'lms-list');
    (d.pyq_pointers || []).forEach((pt, idx) => {
      pList.appendChild(el('div', 'lms-row', `${idx + 1}. ${pt}`));
    });
    pyqCard.appendChild(pList);
    frag.appendChild(pyqCard);

    // Interactive Mistake Log (v575: syllabus-synced subject dropdown + bucket filter chips + Re-Drill Missed Topics CTA)
    const allMistakes = Array.isArray(state.mistakeLog) ? state.mistakeLog : [];
    const bucketKeys = ['All', 'Concept Gap', 'Calculation', 'Misread', 'Time Pressure'];
    const activeBucket = bucketKeys.includes(state.mistakeBucketFilter) ? state.mistakeBucketFilter : 'All';
    const filteredMistakes = activeBucket === 'All'
      ? allMistakes
      : allMistakes.filter((m) => String(m.error_type || '') === activeBucket);

    const misCard = el('section', 'lms-card lms-v575-mistake-card');
    const misHead = el('div', 'lms-sec-head');
    const misH2 = el('h2', 'lms-sec-title');
    misH2.appendChild(icoLabel('fileText', `Interactive Mistake Log (${allMistakes.length})`, 'lms-svg-ico--amber'));
    misHead.appendChild(misH2);

    if (allMistakes.length >= 1) {
      const subjCounts = {};
      (filteredMistakes.length ? filteredMistakes : allMistakes).forEach((m) => {
        const s = String(m.subject || '').trim();
        if (s) subjCounts[s] = (subjCounts[s] || 0) + 1;
      });
      const topMissedSubject = Object.keys(subjCounts).sort((a, b) => subjCounts[b] - subjCounts[a])[0] || '';
      const reDrillBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm lms-v575-redrill-btn');
      reDrillBtn.type = 'button';
      setBtnIcoText(reDrillBtn, 'zap', 'Re-Drill Missed Topics', 'lms-svg-ico--sm');
      reDrillBtn.title = topMissedSubject ? `Launch 5-MCQ adaptive drill focused on: ${topMissedSubject}` : 'Launch 5-MCQ adaptive drill on your logged mistakes';
      reDrillBtn.addEventListener('click', () => openDailyMicroQuizModal(topMissedSubject));
      misHead.appendChild(reDrillBtn);
    }
    misCard.appendChild(misHead);

    // Populate subject dropdown dynamically from active track's deduplicated syllabus units
    const activeUnits = getActiveSyllabusUnits();
    const subjectOpts = [];
    const seenSubj = new Set();
    activeUnits.forEach((u) => {
      const lbl = String(u.title || '').trim();
      const norm = lbl.toLowerCase();
      if (lbl && !seenSubj.has(norm)) {
        seenSubj.add(norm);
        subjectOpts.push(lbl);
      }
    });
    if (!subjectOpts.length) {
      (d.core_subjects || ['Odisha GK', 'Odia Grammar', 'General Studies']).forEach((s) => {
        const lbl = String(s || '').trim();
        const norm = lbl.toLowerCase();
        if (lbl && !seenSubj.has(norm)) {
          seenSubj.add(norm);
          subjectOpts.push(lbl);
        }
      });
    }
    if (!seenSubj.has('general / other topic')) {
      subjectOpts.push('General / Other Topic');
    }

    const mForm = el('form', 'lms-form');
    const mg = el('div', 'lms-grid-2');
    const subjSel = el('select', 'lms-input');
    subjSel.id = 'lms-mistake-subject-select';
    subjSel.setAttribute('aria-label', 'Syllabus Unit or Subject');
    subjectOpts.forEach((optLbl) => {
      const o = el('option', '', optLbl);
      o.value = optLbl;
      subjSel.appendChild(o);
    });
    const errSel = el('select', 'lms-input');
    errSel.id = 'lms-mistake-bucket-select';
    errSel.setAttribute('aria-label', 'Mistake Bucket');
    ['Concept Gap', 'Calculation', 'Misread', 'Time Pressure'].forEach((et) => {
      const o = el('option', '', et); o.value = et; errSel.appendChild(o);
    });
    mg.append(subjSel, errSel);
    const noteIn = el('input', 'lms-input');
    noteIn.type = 'text';
    noteIn.required = true;
    noteIn.placeholder = 'What went wrong & the 1-line fix to remember…';
    const logBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    logBtn.type = 'submit';
    setBtnIcoText(logBtn, 'plus', 'Log Mistake', 'lms-svg-ico--sm');
    mForm.append(mg, noteIn, logBtn);
    mForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!noteIn.value.trim()) return;
      addMistakeLogEntry(subjSel.value || 'General', errSel.value, noteIn.value.trim());
      noteIn.value = '';
    });
    misCard.appendChild(mForm);

    // Bucket filter chips bar
    const bucketBar = el('div', 'lms-v575-bucket-bar');
    bucketBar.setAttribute('role', 'group');
    bucketBar.setAttribute('aria-label', 'Filter mistake log by error bucket');
    bucketKeys.forEach((bk) => {
      const cnt = bk === 'All' ? allMistakes.length : allMistakes.filter((m) => String(m.error_type || '') === bk).length;
      const chip = el('button', `lms-v575-bucket-chip${activeBucket === bk ? ' is-active' : ''}`, `${bk} (${cnt})`);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', activeBucket === bk ? 'true' : 'false');
      chip.addEventListener('click', () => {
        state.mistakeBucketFilter = bk;
        renderCenter();
      });
      bucketBar.appendChild(chip);
    });
    misCard.appendChild(bucketBar);

    if (filteredMistakes.length) {
      const mList = el('div', 'lms-list');
      filteredMistakes.slice(0, 15).forEach((m) => {
        const r = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        main.appendChild(el('div', 'lms-row__title', m.note));
        main.appendChild(el('div', 'lms-row__meta', `${m.subject} · ${(m.created_at || '').slice(0, 10)}`));
        const rActs = el('div', 'lms-inline-actions');
        rActs.appendChild(el('span', 'lms-tag lms-tag--warn', m.error_type));
        const delB = el('button', 'lms-btn lms-btn--sm');
        delB.type = 'button';
        delB.setAttribute('aria-label', 'Delete mistake entry');
        delB.appendChild(svgIcon('x', 'lms-svg-ico--sm'));
        delB.addEventListener('click', () => deleteMistakeLogEntry(m.id));
        rActs.appendChild(delB);
        r.append(main, rActs);
        mList.appendChild(r);
      });
      misCard.appendChild(mList);
    } else if (allMistakes.length && activeBucket !== 'All') {
      misCard.appendChild(el('div', 'lms-empty', `No mistakes logged under "${activeBucket}" yet.`));
    }
    frag.appendChild(misCard);

    // Preserve Interactive CBT Mock Runner directly below
    renderTests(frag);
  }

  // v576 Reference Point helpers: personal bookmarks (localStorage), OSEPA/SCERT/BSE official portals & descriptive YouTube subtitles
  function sanitizeCustomRefUrl(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return '';
    if (/^https?:\/\/[^\s]+$/i.test(u)) return u;
    if (/^\/[^\s]*$/.test(u)) return u;
    return '';
  }

  function addCustomReference(entry) {
    const title = String((entry && entry.title) || '').trim();
    const url = sanitizeCustomRefUrl(entry && entry.url);
    if (!title || !url) return false;
    const item = {
      id: `cref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      url,
      category: String((entry && entry.category) || 'Personal Notes / Other').trim(),
      author: String((entry && entry.note) || (entry && entry.category) || 'Saved Personal Resource').trim(),
      lang: String((entry && entry.lang) || 'bilingual'),
      isFreeGovt: /\.gov\.in|\.nic\.in|\.ac\.in|ncert|epathshala|scert|osepa|ndli/i.test(`${title} ${url}`),
      isCsoHub: url.startsWith('/'),
      isPersonal: true,
      created_at: new Date().toISOString()
    };
    const next = [item].concat((Array.isArray(state.customReferences) ? state.customReferences : []).filter((r) => r.url !== url));
    state.customReferences = next.slice(0, 60);
    safeSetJson(STORAGE_CUSTOM_REFS, state.customReferences);
    state.customRefFormOpen = false;
    showUndoToast('Saved resource to your local Saved Personal Resources shelf!');
    renderCenter();
    return true;
  }

  function deleteCustomReference(id) {
    const prev = Array.isArray(state.customReferences) ? state.customReferences.slice() : [];
    state.customReferences = prev.filter((r) => String(r.id) !== String(id));
    safeSetJson(STORAGE_CUSTOM_REFS, state.customReferences);
    showUndoToast('Removed personal resource bookmark.', () => {
      state.customReferences = prev;
      safeSetJson(STORAGE_CUSTOM_REFS, state.customReferences);
      renderCenter();
    });
    renderCenter();
  }

  function getTrackOfficialPortals(trackName, dossier) {
    const hay = `${trackName || ''} ${(dossier && dossier.course_name) || ''} ${(dossier && dossier.slug) || ''}`.toLowerCase();
    const out = [];
    const seen = new Set();
    const pushSite = (s) => {
      const url = String((s && s.url) || '').trim();
      const title = String((s && s.title) || '').trim();
      if (!url || !title) return;
      const key = url.replace(/\/+$/, '').toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const isCsoHub = url.startsWith('/');
      const isFreeGovt = !isCsoHub && (/\.gov\.in|\.nic\.in|\.ac\.in/i.test(url) || Boolean(s.isFreeGovt));
      out.push({
        title,
        author: String(s.author || (isCsoHub ? 'CSOdisha Verified Hub · Open Access' : (isFreeGovt ? 'Official Government Portal (.gov.in / .nic.in)' : url))),
        url,
        lang: s.lang || 'bilingual',
        isFreeGovt,
        isCsoHub
      });
    };

    if (/ltr|high school|oavs|otet|osstet|teach|tgt|pgt|b\.?ed|itep|ctet/.test(hay)) {
      pushSite({
        title: 'OSEPA — Odisha School Education Programme Authority',
        author: 'Official Odisha School Education & LTR / Teacher Recruitment Portal (.gov.in)',
        url: 'https://osepa.odisha.gov.in/',
        lang: 'bilingual',
        isFreeGovt: true
      });
      pushSite({
        title: 'SCERT Odisha — State Council of Educational Research & Training',
        author: 'Official Odisha Teacher Education, D.El.Ed / B.Ed & Curriculum Portal (.nic.in)',
        url: 'https://scertodisha.nic.in/',
        lang: 'bilingual',
        isFreeGovt: true
      });
      pushSite({
        title: 'BSE Odisha — Board of Secondary Education, Odisha',
        author: 'Official OTET / OSSTET & Secondary School Syllabus Portal (.ac.in)',
        url: 'https://bseodisha.ac.in/',
        lang: 'bilingual',
        isFreeGovt: true
      });
      if (/ltr|high school|tgt|ossc/.test(hay)) {
        pushSite({
          title: 'OSSC — Odisha Staff Selection Commission Official Portal',
          author: 'Official LTR / Regular High School Teacher CBT Notices & Syllabus (.gov.in)',
          url: 'https://www.ossc.gov.in/',
          lang: 'bilingual',
          isFreeGovt: true
        });
      }
      if (/ctet/.test(hay)) {
        pushSite({
          title: 'CTET Official Portal (CBSE)',
          author: 'Official Central Teacher Eligibility Test Bulletins & PYQs (.nic.in)',
          url: 'https://ctet.nic.in/',
          lang: 'hi',
          isFreeGovt: true
        });
      }
    }

    (dossier && Array.isArray(dossier.reference_websites) ? dossier.reference_websites : []).forEach((s) => pushSite(s));
    return out;
  }

  function describeYoutubeQueryMeta(y, trackName, idx) {
    const raw = `${(y && y.title) || ''} ${(y && y.query) || ''}`.toLowerCase();
    if (/pedagog|cdp|nep|inclusive|teach/.test(raw)) {
      return 'Pedagogy & NEP 2020 · High-Yield PYQ Walkthrough';
    }
    if (/odia|sandhi|samasa|grammar|english|language|comprehension/.test(raw)) {
      return 'Odia & English Grammar · Bilingual Language Pedagogy & Practice';
    }
    if (/previous year|pyq|solved|paper/.test(raw)) {
      return 'Bilingual Odia & English · Official Shift PYQ Solution Walkthrough';
    }
    if (/syllabus|strategy|pattern|roadmap/.test(raw)) {
      return 'Bilingual Odia & English · Paper I & II Strategy';
    }
    if (/gk|odisha|history|geography|polity|current affairs/.test(raw)) {
      return 'Odisha GK & General Studies · Bilingual Revision Playlist';
    }
    if (/math|quant|di|reasoning|arithmetic/.test(raw)) {
      return 'Quantitative Aptitude & Reasoning · Speed-Trick Walkthrough';
    }
    return idx % 2 === 0
      ? `Bilingual Odia & English · ${trackName} Paper I & II Strategy`
      : 'Pedagogy, Core Units & High-Yield PYQ Walkthrough';
  }

  // View 5: Reference Point (v576: OSEPA/SCERT Official Portals, + Add Custom Resource, Clickable Rows, Live Filter Counts & 1.5px SVGs)
  function renderReferences(frag) {
    const d = getActiveTrackDossier();
    const activeTrackName = getCanonicalActiveTrackName();
    const adminRefs = Array.isArray(state.curatedReferences) ? state.curatedReferences : [];

    // Build all 4 core shelves + Saved Personal Resources up front so filter pills show live counts
    const rawBooks = (d.reference_books || []).map((b) => {
      const url = String(b.url || '/study-library/');
      const isCsoHub = url.startsWith('/');
      const hay = `${b.title || ''} ${b.author || ''} ${url}`;
      const isFreeGovt = !isCsoHub && /ncert|epathshala|ndli|scert|osepa|gov\.in|nic\.in|ac\.in/i.test(hay);
      const lang = /hindi|हिन्दी|ncert|epathshala/i.test(hay) ? 'all' : (/odia|ଓଡ଼ିଆ|scert|osepa|cso/i.test(hay) ? 'bilingual' : 'en');
      return Object.assign({}, b, {
        url,
        author: isCsoHub ? `${b.author || 'CSOdisha Study Library'} · CSOdisha Verified Hub` : (b.author || 'Open-Access Reference'),
        lang,
        isFreeGovt,
        isCsoHub
      });
    }).concat(adminRefs.filter((r) => r.ref_type === 'book').map((r) => {
      const url = String(r.url || '/study-library/');
      const isCsoHub = url.startsWith('/');
      return {
        title: r.title,
        author: r.author_or_channel || (isCsoHub ? 'CSOdisha Verified Hub' : 'Verified Textbook'),
        url,
        lang: r.language_mode || 'bilingual',
        isFreeGovt: !isCsoHub && /ncert|epathshala|ndli|scert|osepa|gov\.in|nic\.in|ac\.in/i.test(`${r.title} ${url}`),
        isCsoHub
      };
    }));
    // Ensure NCERT/SCERT Hindi + English + Odia coverage in open textbooks
    const books = rawBooks.slice();
    if (!books.some((b) => /epathshala\.nic\.in/i.test(b.url || ''))) {
      books.unshift({
        title: 'NCERT ePathshala Official Textbooks (Class 6–12 · EN / HI / UR)',
        author: 'NCERT / Ministry of Education (Free Official PDF)',
        url: 'https://epathshala.nic.in/',
        lang: 'all',
        isFreeGovt: true,
        isCsoHub: false
      });
    }

    const sites = getTrackOfficialPortals(activeTrackName, d).concat(
      adminRefs.filter((r) => r.ref_type === 'website').map((r) => {
        const url = String(r.url || '/study-library/');
        const isCsoHub = url.startsWith('/');
        return {
          title: r.title,
          author: r.author_or_channel || (isCsoHub ? 'CSOdisha Verified Hub' : 'Official Portal'),
          url,
          lang: r.language_mode || 'bilingual',
          isFreeGovt: !isCsoHub && /\.gov\.in|\.nic\.in|\.ac\.in/i.test(url),
          isCsoHub
        };
      })
    );

    const ytItems = adminRefs.filter((r) => r.ref_type === 'youtube').map((r) => ({
      title: r.title,
      author: r.author_or_channel || 'Verified Educator Channel · Bilingual Concept Series',
      url: r.url,
      thumbnail_url: r.thumbnail_url || '',
      lang: r.language_mode || 'bilingual',
      isVerifiedYt: true,
      isFreeGovt: false,
      isCsoHub: false
    })).concat((d.youtube_queries || []).map((y, idx) => ({
      title: y.title,
      author: describeYoutubeQueryMeta(y, activeTrackName, idx),
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(y.query || y.title)}`,
      lang: /hindi|हिन्दी|ctet|ugc|ssc/i.test(`${y.title} ${y.query || ''}`) ? 'all' : 'bilingual',
      isSmartSearch: true,
      isFreeGovt: false,
      isCsoHub: false
    })));

    const pyqPdfs = (state.directMaterials || []).map((m) => {
      const url = String(m.url || '/study-library/');
      const isCsoHub = url.startsWith('/');
      return { title: m.title, author: m.note || (isCsoHub ? 'CSOdisha Verified Hub · Mentor PDF' : 'Mentor Assigned PDF'), url, lang: 'bilingual', isFreeGovt: !isCsoHub, isCsoHub };
    })
      .concat(adminRefs.filter((r) => r.ref_type === 'pyq').map((r) => {
        const url = String(r.url || '/study-library/');
        const isCsoHub = url.startsWith('/');
        return { title: r.title, author: r.author_or_channel || 'Official PYQ Archive', url, lang: r.language_mode || 'bilingual', isFreeGovt: !isCsoHub, isCsoHub };
      }))
      .concat(state.materials.map((m) => {
        const url = String(m.href || '/study-library/');
        const isCsoHub = url.startsWith('/');
        return { title: m.title, author: isCsoHub ? `${m.category || 'Study Archive'} · CSOdisha Verified Hub` : (m.category || 'Study PDF'), url, lang: /odia|ଓଡ଼ିଆ/i.test(m.title) ? 'or' : 'bilingual', isFreeGovt: !isCsoHub, isCsoHub };
      }));

    const customRefs = Array.isArray(state.customReferences) ? state.customReferences.slice() : [];
    const allRefItems = books.concat(sites, ytItems, pyqPdfs, customRefs);

    const matchesLangChoice = (it, langKey) => {
      if (!matchesSearch(`${it.title} ${it.author || ''}`)) return false;
      if (langKey === 'all') return true;
      const itemLang = String(it.lang || 'bilingual').toLowerCase();
      const hay = `${itemLang} ${it.title || ''} ${it.author || ''}`.toLowerCase();
      if (itemLang === 'all') return true;
      if (langKey === 'or') return itemLang === 'or' || itemLang === 'bilingual' || /odia|ଓଡ଼ିଆ|osepa|scert|bse odisha|ossc|opsc|osssc/.test(hay);
      if (langKey === 'hi') return itemLang === 'hi' || itemLang === 'bilingual_hi' || /hindi|हिन्दी|ncert|epathshala|ndli|ctet|ugc|ssc/.test(hay);
      if (langKey === 'en') return itemLang === 'en' || itemLang === 'bilingual' || itemLang === 'bilingual_hi' || !(/^(or|hi)$/.test(itemLang));
      return true;
    };

    const passesRefFilters = (it) => {
      if (!matchesLangChoice(it, state.refLangFilter || 'all')) return false;
      if (state.refFreeGovtOnly && !it.isFreeGovt) return false;
      return true;
    };

    const countForLang = (langKey) => allRefItems.filter((it) => matchesLangChoice(it, langKey) && (!state.refFreeGovtOnly || it.isFreeGovt)).length;
    const countForFreeGovt = () => allRefItems.filter((it) => matchesLangChoice(it, state.refLangFilter || 'all') && it.isFreeGovt).length;

    const headCard = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const refH1 = el('h1', 'lms-sec-title');
    refH1.appendChild(icoLabel('book', `${tModeLabel('navReferences')} — ${activeTrackName}`, 'lms-svg-ico--indigo'));
    head.appendChild(refH1);
    const addBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    addBtn.type = 'button';
    addBtn.id = 'lms-add-custom-ref-btn';
    setBtnIcoText(addBtn, state.customRefFormOpen ? 'x' : 'plus', state.customRefFormOpen ? 'Close Form' : '+ Add Custom Resource', 'lms-svg-ico--sm');
    addBtn.addEventListener('click', () => {
      state.customRefFormOpen = !state.customRefFormOpen;
      renderCenter();
    });
    head.appendChild(addBtn);
    headCard.appendChild(head);
    headCard.appendChild(el('p', 'lms-row__meta', 'Verified open-access textbooks (NCERT ePathshala, NDLI), official .gov.in portals (OSEPA, SCERT, BSE), YouTube lectures, and PYQ PDFs. Click any row to inspect, or save personal bookmarks locally.'));

    // v576 Inline '+ Add Custom Resource' Bookmarking Form (localStorage: cso_custom_references_v576)
    if (state.customRefFormOpen) {
      const cForm = el('form', 'lms-form lms-v576-custom-ref-form');
      cForm.id = 'lms-custom-ref-form';
      const fTitle = el('div', 'lms-v576-custom-ref-form__head');
      fTitle.appendChild(icoLabel('plus', 'Save Personal Resource Locally (On-Device Only · DPDP Compliant)', 'lms-svg-ico--sm lms-svg-ico--emerald'));
      cForm.appendChild(fTitle);

      const row1 = el('div', 'lms-grid-2');
      const tIn = el('input', 'lms-input');
      tIn.type = 'text';
      tIn.required = true;
      tIn.maxLength = 140;
      tIn.placeholder = 'Resource title (e.g., OSEPA LTR Official Syllabus PDF)';
      const uIn = el('input', 'lms-input');
      uIn.type = 'url';
      uIn.required = true;
      uIn.placeholder = 'https://osepa.odisha.gov.in/... or YouTube / NCERT link';
      row1.append(tIn, uIn);

      const row2 = el('div', 'lms-grid-2');
      const catSel = el('select', 'lms-input');
      catSel.setAttribute('aria-label', 'Resource Category');
      ['Official .gov.in PDF', 'NCERT / SCERT Chapter', 'YouTube Revision Link', 'Personal Notes / Other'].forEach((cLbl) => {
        const o = el('option', '', cLbl); o.value = cLbl; catSel.appendChild(o);
      });
      const langSel = el('select', 'lms-input');
      langSel.setAttribute('aria-label', 'Resource Language');
      [
        ['bilingual', 'Bilingual (EN + ଓଡ଼ିଆ)'],
        ['en', 'English'],
        ['or', 'Odia'],
        ['hi', 'Hindi']
      ].forEach(([lv, ll]) => {
        const o = el('option', '', ll); o.value = lv; langSel.appendChild(o);
      });
      row2.append(catSel, langSel);

      const noteIn = el('input', 'lms-input');
      noteIn.type = 'text';
      noteIn.maxLength = 140;
      noteIn.placeholder = 'Optional unit tag or reminder (e.g., Paper II Pedagogy Ch. 3)';

      const fActs = el('div', 'lms-inline-actions');
      const saveB = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
      saveB.type = 'submit';
      setBtnIcoText(saveB, 'check', 'Save Personal Resource', 'lms-svg-ico--sm');
      const cancelB = el('button', 'lms-btn lms-btn--sm', 'Cancel');
      cancelB.type = 'button';
      cancelB.addEventListener('click', () => { state.customRefFormOpen = false; renderCenter(); });
      fActs.append(saveB, cancelB);

      cForm.append(row1, row2, noteIn, fActs);
      cForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const ok = addCustomReference({
          title: tIn.value,
          url: uIn.value,
          category: catSel.value,
          lang: langSel.value,
          note: noteIn.value.trim() ? `${catSel.value} · ${noteIn.value.trim()}` : catSel.value
        });
        if (!ok) showUndoToast('Enter a valid resource title and https:// (or /...) URL.');
      });
      headCard.appendChild(cForm);
    }

    // v576 Filter Bar: Language (All / Odia / English / Hindi) + Free Govt PDF (NCERT / NDLI) with live counts
    const fBar = el('div', 'lms-v566-ref-filters');
    fBar.setAttribute('role', 'group');
    fBar.setAttribute('aria-label', 'Filter Reference Point by language and official government source');
    [
      ['all', 'All Languages'],
      ['or', 'Odia'],
      ['en', 'English'],
      ['hi', 'Hindi']
    ].forEach(([lk, ll]) => {
      const cnt = countForLang(lk);
      const isAct = (state.refLangFilter || 'all') === lk;
      const fb = el('button', 'lms-strip-pill' + (isAct ? ' is-active' : ''), `${ll} (${cnt})`);
      fb.type = 'button';
      fb.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      fb.addEventListener('click', () => { state.refLangFilter = lk; renderCenter(); });
      fBar.appendChild(fb);
    });
    const govtCount = countForFreeGovt();
    const govtBtn = el('button', 'lms-strip-pill' + (state.refFreeGovtOnly ? ' is-active' : ''));
    govtBtn.type = 'button';
    govtBtn.setAttribute('aria-pressed', state.refFreeGovtOnly ? 'true' : 'false');
    setBtnIcoText(govtBtn, 'building', `Free Govt PDF (NCERT / NDLI) (${govtCount})`, 'lms-svg-ico--sm');
    govtBtn.addEventListener('click', () => { state.refFreeGovtOnly = !state.refFreeGovtOnly; renderCenter(); });
    fBar.appendChild(govtBtn);
    headCard.appendChild(fBar);
    frag.appendChild(headCard);

    // Active Pinned Shelf with Reading/Watching Status Toggle (Queued -> In Progress -> Completed)
    if (Array.isArray(state.pinnedRefs) && state.pinnedRefs.length) {
      const pinCard = el('section', 'lms-card');
      const pinH2 = el('h2', 'lms-sec-title');
      pinH2.appendChild(icoLabel('pin', `Pinned Active Shelf (${state.pinnedRefs.length})`, 'lms-svg-ico--amber'));
      pinCard.appendChild(pinH2);
      const pList = el('div', 'lms-list');
      state.pinnedRefs.forEach((pf) => {
        const refKey = pf.url || pf.title;
        const curSt = pf.status || 'Queued';
        const stCls = curSt === 'Completed' ? 'lms-tag lms-tag--ok' : (curSt === 'In Progress' ? 'lms-tag lms-tag--warn' : 'lms-tag lms-tag--info');
        const r = el('div', 'lms-row lms-v568-row-clickable lms-v576-ref-row');
        r.tabIndex = 0;
        r.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest('a, button')) return;
          openInspectorDrawer({ kind: 'reference', ref: pf, shelfTitle: 'Pinned Active Shelf' });
        });
        r.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            if (ev.target && ev.target.closest('a, button')) return;
            ev.preventDefault();
            openInspectorDrawer({ kind: 'reference', ref: pf, shelfTitle: 'Pinned Active Shelf' });
          }
        });
        const m = el('div', 'lms-row__main');
        m.append(el('div', 'lms-row__title', pf.title), el('div', 'lms-row__meta', pf.meta || pf.author || 'Pinned Reference'));
        const pActs = el('div', 'lms-inline-actions');
        const stBtn = el('button', 'lms-btn lms-btn--sm ' + stCls, curSt);
        stBtn.type = 'button';
        stBtn.title = 'Click to cycle status: Queued -> In Progress -> Completed';
        stBtn.addEventListener('click', (ev) => { ev.stopPropagation(); cyclePinnedRefStatus(refKey); });
        const extA = el('a', 'lms-btn lms-btn--sm');
        extA.href = pf.url || '/study-library/';
        if (/^https?:\/\//.test(extA.href)) { extA.target = '_blank'; extA.rel = 'noopener noreferrer'; }
        setBtnIcoText(extA, 'external', 'Open', 'lms-svg-ico--sm');
        extA.addEventListener('click', (ev) => ev.stopPropagation());
        const unpin = el('button', 'lms-btn lms-btn--sm', 'Unpin');
        unpin.type = 'button';
        unpin.addEventListener('click', (ev) => { ev.stopPropagation(); togglePinReference(pf); });
        pActs.append(stBtn, extA, unpin);
        r.append(m, pActs);
        pList.appendChild(r);
      });
      pinCard.appendChild(pList);
      frag.appendChild(pinCard);
    }

    let renderedShelves = 0;
    const renderShelf = (iconName, title, items, opts = {}) => {
      const filtered = items.filter(passesRefFilters).slice(0, opts.maxItems || 10);
      if (!filtered.length) return;
      renderedShelves++;
      const sc = el('section', 'lms-card');
      const sH2 = el('h2', 'lms-sec-title');
      sH2.appendChild(icoLabel(iconName, `${title} (${filtered.length})`, opts.iconCls || 'lms-svg-ico--indigo'));
      sc.appendChild(sH2);
      const list = el('div', 'lms-list');
      filtered.forEach((it) => {
        const isPinned = (state.pinnedRefs || []).some((p) => (p.url || p.title) === (it.url || it.title));
        const r = el('div', 'lms-row lms-v568-row-clickable lms-v576-ref-row' + (it.thumbnail_url ? ' lms-v566-yt-row' : ''));
        r.tabIndex = 0;
        r.setAttribute('aria-label', `Inspect ${it.title}`);
        r.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest('a, button')) return;
          openInspectorDrawer({ kind: 'reference', ref: it, shelfTitle: title });
        });
        r.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            if (ev.target && ev.target.closest('a, button')) return;
            ev.preventDefault();
            openInspectorDrawer({ kind: 'reference', ref: it, shelfTitle: title });
          }
        });
        if (it.thumbnail_url && /^https:\/\/(i\.ytimg\.com|img\.youtube\.com)\//i.test(it.thumbnail_url)) {
          const thumb = document.createElement('img');
          thumb.className = 'lms-v566-yt-thumb';
          thumb.src = `/api/public/yt-thumb?url=${encodeURIComponent(it.thumbnail_url)}`;
          thumb.alt = it.title;
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          thumb.width = 96;
          thumb.height = 54;
          thumb.addEventListener('error', () => { thumb.hidden = true; });
          r.appendChild(thumb);
        }
        const m = el('div', 'lms-row__main');
        m.append(el('div', 'lms-row__title', it.title), el('div', 'lms-row__meta', it.author || it.url));
        const acts = el('div', 'lms-inline-actions');
        if (it.isPersonal) acts.appendChild(el('span', 'lms-tag lms-tag--warn', 'Personal Bookmark'));
        if (it.isSmartSearch) acts.appendChild(el('span', 'lms-tag lms-tag--info', 'Smart YouTube Search'));
        else if (it.isVerifiedYt) acts.appendChild(el('span', 'lms-tag lms-tag--ok', 'Verified Video'));
        if (it.isFreeGovt) acts.appendChild(el('span', 'lms-tag lms-tag--ok', 'Free Govt'));
        else if (it.isCsoHub) acts.appendChild(el('span', 'lms-tag lms-tag--info', 'CSOdisha Verified Hub'));

        const openA = el('a', 'lms-btn lms-btn--sm');
        openA.href = it.url || '/study-library/';
        if (/^https?:\/\//.test(it.url || '')) { openA.target = '_blank'; openA.rel = 'noopener noreferrer'; }
        setBtnIcoText(openA, 'external', 'Open', 'lms-svg-ico--sm');
        openA.addEventListener('click', (ev) => ev.stopPropagation());

        const pinB = el('button', 'lms-btn lms-btn--sm');
        setBtnIcoText(pinB, 'pin', isPinned ? 'Pinned' : 'Pin', 'lms-svg-ico--sm');
        pinB.type = 'button';
        pinB.addEventListener('click', (ev) => {
          ev.stopPropagation();
          togglePinReference({ title: it.title, author: it.author || '', url: it.url || '/study-library/', status: 'Queued' });
        });
        acts.append(openA, pinB);

        if (it.isPersonal && it.id) {
          const delB = el('button', 'lms-btn lms-btn--sm');
          delB.type = 'button';
          delB.setAttribute('aria-label', `Delete saved resource ${it.title}`);
          delB.appendChild(svgIcon('trash', 'lms-svg-ico--sm'));
          delB.addEventListener('click', (ev) => { ev.stopPropagation(); deleteCustomReference(it.id); });
          acts.appendChild(delB);
        } else {
          const decB = el('button', 'lms-btn lms-btn--sm');
          setBtnIcoText(decB, 'sparkles', 'Inspect', 'lms-svg-ico--sm lms-svg-ico--indigo');
          decB.type = 'button';
          decB.addEventListener('click', (ev) => { ev.stopPropagation(); openInspectorDrawer({ kind: 'reference', ref: it, shelfTitle: title }); });
          acts.appendChild(decB);
        }
        r.append(m, acts);
        list.appendChild(r);
      });
      sc.appendChild(list);
      frag.appendChild(sc);
    };

    if (customRefs.length) {
      renderShelf('pin', 'Saved Personal Resources', customRefs, { iconCls: 'lms-svg-ico--emerald', maxItems: 20 });
    }
    renderShelf('book', '1. Books & Open Textbooks (NCERT ePathshala · NDLI)', books, { iconCls: 'lms-svg-ico--indigo' });
    renderShelf('globe', '2. Official .gov.in Portals & Free Websites', sites, { iconCls: 'lms-svg-ico--emerald' });
    renderShelf('play', '3. YouTube Lectures & Smart Search Playlists', ytItems, { iconCls: 'lms-svg-ico--amber' });
    renderShelf('fileText', '4. Associated PYQs, Notes & Mentor PDFs', pyqPdfs, { iconCls: 'lms-svg-ico--indigo' });

    if (renderedShelves === 0) {
      const emptyCard = el('section', 'lms-card');
      emptyCard.appendChild(el('div', 'lms-empty', 'No references match the selected language / Free Govt filter combination.'));
      const rstBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Reset Reference Filters');
      rstBtn.type = 'button';
      rstBtn.addEventListener('click', () => {
        state.refLangFilter = 'all';
        state.refFreeGovtOnly = false;
        renderCenter();
      });
      emptyCard.appendChild(rstBtn);
      frag.appendChild(emptyCard);
    }
  }

  // View 6: DV Shield & Vault (v578: Track-Aware Vault, EWS/Employment Exchange Validity Calc, Deduplicated Alerts & 1.5px Monochrome SVGs)
  function renderDvShield(frag) {
    const prefs = state.studentPreferences || {};
    const stateUt = prefs.state_ut || state.stateUt || 'Odisha';
    const cat = prefs.category || (state.ageProfile && state.ageProfile.category) || 'UR';
    const hasOdia = prefs.odia_proof === undefined ? true : Number(prefs.odia_proof) === 1;
    const isOdisha = stateUt === 'Odisha';

    const shieldCard = el('section', 'lms-card');
    const shieldH1 = el('h1', 'lms-sec-title');
    shieldH1.appendChild(icoLabel('shield', `${tModeLabel('navDvShield')} — Odisha Document Verification (DV) Rejection Shield`, 'lms-svg-ico--emerald'));
    shieldCard.appendChild(shieldH1);
    shieldCard.appendChild(el('p', 'lms-row__meta', 'Automated pre-check against the top 4 reasons Odisha & Central candidates face rejection at Certificate Verification. All checklist progress and certificate dates stay strictly on-device.'));

    const rules = [
      {
        title: '1. Domicile vs Out-of-State UR / NCTE Check',
        warn: !isOdisha,
        body: isOdisha
          ? `Odisha Resident (${state.homeDistrict}): Eligible for Odisha State domicile & SEBC/SC/ST/Women reservations. Keep valid e-District Resident Certificate ready.`
          : `Out-of-State Candidate (${stateUt}): In Odisha State Commission drives (OPSC/OSSC/OSSSC), non-Odisha residents are generally treated under UR category and must still meet Odia language & NCTE norms where applicable.`
      },
      {
        title: '2. NCL / EWS Financial Year & Income Ceiling Audit',
        warn: ['Women', 'SEBC', 'OBC', 'EWS'].includes(cat),
        body: ['Women', 'SEBC', 'OBC', 'EWS'].includes(cat)
          ? `Active Category (${cat}): Verify Odisha SEBC 3-year validity window, Central OBC-NCL / EWS Financial Year (Apr 1 – Mar 31) coverage, and ₹8 Lakh annual family income ceiling before the application closing date.`
          : `Active Category (${cat}): Verify standard category proof & Employment Exchange renewal validity dates prior to the advertisement closing date.`
      },
      {
        title: '3. Odia Language Proof Pre-Check (OPSC / OSSC / OSSSC)',
        warn: !hasOdia,
        body: hasOdia
          ? 'Odia Pass Proof Marked Ready: Keep Class 7 (ME Standard) / Class 10 Odia subject marksheet or BSE Odisha Odia pass certificate handy for DV.'
          : 'Action Needed: Most Odisha State Govt recruitments mandate passing Odia as a language subject (Class 7/10 ME standard). Focus on Central/All-India drives or verify exemption clauses.'
      },
      {
        title: '4. APAAR = ABC Single 12-Digit ID & 10th/Aadhaar Name-Match Audit',
        warn: false,
        body: 'Verify character-for-character spelling of Name, Father/Mother Name, and DOB across Class 10 Board Certificate, Aadhaar, OTR profile, and single 12-digit APAAR/ABC ID before applying.'
      }
    ];

    const grid = el('div', 'lms-grid-2');
    rules.forEach((rl) => {
      const box = el('div', `lms-v564-shield-card ${rl.warn ? 'lms-v564-shield-card--warn' : 'lms-v564-shield-card--ok'}`);
      const rHead = el('strong', 'lms-v578-rule-head');
      rHead.appendChild(icoLabel(rl.warn ? 'alertTriangle' : 'checkCircle', rl.title, rl.warn ? 'lms-svg-ico--sm lms-svg-ico--amber' : 'lms-svg-ico--sm lms-svg-ico--emerald'));
      box.appendChild(rHead);
      box.appendChild(el('div', 'lms-row__meta', rl.body));
      grid.appendChild(box);
    });
    shieldCard.appendChild(grid);

    // Single Consolidated High-Priority Odisha DV Callout: Caste Certificate Lineage ('Daughter of' / 'Son of' rule) & Official Portal
    if (isOdisha && ['Women', 'SC', 'ST', 'SEBC', 'OBC'].includes(cat)) {
      const dwAlert = el('div', 'lms-dpdp-banner lms-v566-dw-alert');
      const dwHead = el('strong', 'lms-v578-rule-head');
      dwHead.appendChild(icoLabel('alertTriangle', "Odisha Caste Certificate Lineage ('Daughter of' / 'Son of' Rule)", 'lms-svg-ico--sm lms-svg-ico--amber'));
      dwAlert.appendChild(dwHead);
      const dwBody = el('div', 'lms-v578-callout-body');
      dwBody.appendChild(document.createTextNode(`For Odisha SC / ST / SEBC candidates (${cat}), OPSC / OSSC / OSSSC strictly require Caste / SEBC certificates issued by birth in the Father's name ("Daughter of / D/o" or "Son of / S/o"), NEVER in the Husband's name ("Wife of / W/o"). Apply or rectify on `));
      const edLink = el('a', 'lms-v571-domain-link', 'edistrict.odisha.gov.in');
      edLink.href = 'https://edistrict.odisha.gov.in/';
      edLink.target = '_blank';
      edLink.rel = 'noopener noreferrer';
      dwBody.appendChild(edLink);
      dwBody.appendChild(document.createTextNode(' before Document Verification.'));
      dwAlert.appendChild(dwBody);
      shieldCard.appendChild(dwAlert);
    }

    // v578 Upgraded Certificate Validity Calculator (Odisha SEBC 3-Yr, Central OBC-NCL FY, EWS FY Rule & Employment Exchange 3-Yr Renewal; persisted locally)
    const savedCalc = safeGetJson(STORAGE_DV_CERT_CALC, {}) || {};
    const calcBox = el('div', 'lms-v562-pulse-box lms-v566-ncl-calc');
    const calcTitle = el('strong', 'lms-v578-rule-head');
    calcTitle.appendChild(icoLabel('calendar', 'Odisha SEBC / Central OBC-NCL / EWS / Employment Exchange Validity Calculator', 'lms-svg-ico--sm lms-svg-ico--indigo'));
    calcBox.appendChild(calcTitle);

    const cg = el('div', 'lms-grid-2');
    const fCertType = el('div', 'lms-field');
    const lblCert = el('label', '', 'Certificate Type');
    lblCert.htmlFor = 'lms-dv-cert-type';
    fCertType.appendChild(lblCert);
    const certSel = el('select', 'lms-input');
    certSel.id = 'lms-dv-cert-type';
    [
      ['sebc_ncl', 'Odisha SEBC / Non-Creamy Layer (Valid 3 Years from Issue Date)'],
      ['obc_ncl', 'Central OBC-NCL (Valid for Financial Year Apr 1 – Mar 31)'],
      ['ews', 'Odisha / Central EWS Certificate (Valid for Financial Year Apr 1 – Mar 31)'],
      ['emp_exchange', 'Odisha Employment Exchange Registration (Valid 3 Years from Issue/Renewal)']
    ].forEach(([v, l]) => {
      const o = el('option', '', l);
      o.value = v;
      certSel.appendChild(o);
    });
    if (savedCalc.certType && ['sebc_ncl', 'obc_ncl', 'ews', 'emp_exchange'].includes(savedCalc.certType)) {
      certSel.value = savedCalc.certType;
    }
    fCertType.appendChild(certSel);

    const fIssueDate = el('div', 'lms-field');
    const lblIssue = el('label', '', 'Certificate Issue / Last Renewal Date');
    lblIssue.htmlFor = 'lms-dv-cert-issue-date';
    fIssueDate.appendChild(lblIssue);
    const issueIn = el('input', 'lms-input');
    issueIn.id = 'lms-dv-cert-issue-date';
    issueIn.type = 'date';
    issueIn.value = /^\d{4}-\d{2}-\d{2}$/.test(String(savedCalc.issueDate || ''))
      ? savedCalc.issueDate
      : `${new Date().getFullYear()}-04-15`;
    fIssueDate.appendChild(issueIn);
    cg.append(fCertType, fIssueDate);
    calcBox.appendChild(cg);

    const calcOut = el('div', 'lms-dpdp-notice');
    calcOut.id = 'lms-dv-cert-result';
    function evaluateNclValidity(shouldPersist) {
      const cType = certSel.value;
      const raw = String(issueIn.value || '').trim();
      if (shouldPersist) {
        safeSetJson(STORAGE_DV_CERT_CALC, { certType: cType, issueDate: raw });
      }
      const res = computeCertificateValidity(cType, raw);
      calcOut.replaceChildren();
      if (!res.ok) {
        calcOut.className = 'lms-dpdp-notice';
        calcOut.textContent = res.message;
        return;
      }
      calcOut.className = res.state === 'expired'
        ? 'lms-toast lms-toast--err lms-v578-calc-out'
        : (res.state === 'expiring_soon' ? 'lms-toast lms-v578-calc-out lms-v578-calc-out--warn' : 'lms-toast lms-v578-calc-out');
      calcOut.appendChild(icoLabel(
        res.state === 'valid' ? 'checkCircle' : 'alertTriangle',
        res.message,
        res.state === 'valid' ? 'lms-svg-ico--sm lms-svg-ico--emerald' : 'lms-svg-ico--sm lms-svg-ico--amber'
      ));
    }
    certSel.addEventListener('change', () => evaluateNclValidity(true));
    issueIn.addEventListener('change', () => evaluateNclValidity(true));
    evaluateNclValidity(false);
    calcBox.appendChild(calcOut);
    shieldCard.appendChild(calcBox);
    frag.appendChild(shieldCard);

    // Track-Aware Checkable Document Vault + Sidebar Badge Sync + Utility Deep-Links + Print DV Checklist
    const docs = getCheckableDvDocuments();
    const doneCount = docs.filter((d) => Boolean(d.checked)).length;
    const bDvSync = document.getElementById('lms-badge-dv');
    if (bDvSync) {
      bDvSync.textContent = `${doneCount}/${docs.length}`;
      bDvSync.hidden = docs.length === 0;
    }

    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const vaultCard = el('section', 'lms-card lms-v578-vault-card');
    const vHead = el('div', 'lms-sec-head');
    const vH2 = el('h2', 'lms-sec-title');
    vH2.appendChild(icoLabel('clipboard', isOr ? 'ଓଡ଼ିଶା ଡକ୍ୟୁମେଣ୍ଟ୍ ପ୍ରସ୍ତୁତି ଭଲ୍ଟ' : 'Checkable Odisha Document Vault', 'lms-svg-ico--indigo'));
    vHead.appendChild(vH2);
    const vActs = el('div', 'lms-inline-actions');
    if (isTeachingTrackActive()) {
      vActs.appendChild(el('span', 'lms-tag lms-tag--ok', 'Teaching Track Active'));
    }
    vActs.appendChild(el('span', `lms-tag ${doneCount === docs.length ? 'lms-tag--ok' : 'lms-tag--info'}`, `${doneCount}/${docs.length} Verified`));
    const printDvBtn = el('button', 'lms-btn lms-btn--sm');
    printDvBtn.type = 'button';
    printDvBtn.id = 'lms-print-dv-checklist-btn';
    setBtnIcoText(printDvBtn, 'printer', 'Print DV Checklist', 'lms-svg-ico--sm');
    printDvBtn.addEventListener('click', () => window.print());
    vActs.appendChild(printDvBtn);
    vHead.appendChild(vActs);
    vaultCard.appendChild(vHead);

    const dGrid = el('div', 'lms-grid-2');
    docs.forEach((doc) => {
      const row = el('div', 'lms-row lms-v578-doc-row');
      const lbl = el('label', 'lms-check-row lms-row__main');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = Boolean(doc.checked);
      chk.addEventListener('change', () => toggleDocChecklistItem(doc.doc_key, chk.checked));
      lbl.append(chk, el('span', doc.checked ? 'lms-v561-row-done' : '', (isOr && doc.label_or) ? doc.label_or : doc.label_en));
      row.appendChild(lbl);
      if (doc.utilHref && doc.utilLabel) {
        const uLink = el('a', 'lms-btn lms-btn--sm lms-v578-doc-util-link', doc.utilLabel);
        uLink.href = doc.utilHref;
        row.appendChild(uLink);
      }
      dGrid.appendChild(row);
    });
    vaultCard.appendChild(dGrid);
    frag.appendChild(vaultCard);
  }

  // v577 Drives & Tracker helpers: custom local drives, single-drive .ics reminder & eligibility/age-relaxation calculator
  function addCustomDrive(entry) {
    const title = String((entry && entry.title) || '').trim();
    if (!title) return false;
    const org = String((entry && entry.organisation) || 'Personal Tracked Drive').trim();
    const lastDate = String((entry && entry.last_date) || '').slice(0, 10);
    const applyUrl = sanitizeCustomRefUrl(entry && entry.apply_url);
    const stage = String((entry && entry.stage) || 'saved');
    const feeNote = String((entry && entry.fee_note) || '').trim();
    const id = `cdrv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const item = {
      id,
      slug: id,
      title_en: title,
      organisation: org,
      last_date: /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : addDaysIso(14),
      apply_url: applyUrl,
      href: applyUrl || '/jobs/',
      location_district: state.homeDistrict || 'Odisha',
      feeWaiverHint: feeNote || 'Verify official .gov.in notification for category fee waiver.',
      eligibility: { tag: 'Personal Track', tone: 'info' },
      whyMatched: ['Personal Tracked Drive'],
      isCustomDrive: true,
      created_at: new Date().toISOString()
    };
    state.customDrives = [item].concat(Array.isArray(state.customDrives) ? state.customDrives : []).slice(0, 40);
    safeSetJson(STORAGE_CUSTOM_DRIVES, state.customDrives);
    state.customDriveFormOpen = false;
    setApplicationStage(id, title, stage, item.last_date);
    updateBadges();
    renderCalendar();
    showUndoToast('Added custom drive to your Drives & Application Pipeline!');
    renderCenter();
    return true;
  }

  function deleteCustomDrive(id) {
    const prev = Array.isArray(state.customDrives) ? state.customDrives.slice() : [];
    state.customDrives = prev.filter((d) => String(d.id) !== String(id));
    safeSetJson(STORAGE_CUSTOM_DRIVES, state.customDrives);
    setApplicationStage(id, '', 'remove', '');
    updateBadges();
    renderCalendar();
    showUndoToast('Removed custom tracked drive.', () => {
      state.customDrives = prev;
      safeSetJson(STORAGE_CUSTOM_DRIVES, state.customDrives);
      updateBadges();
      renderCalendar();
      renderCenter();
    });
    renderCenter();
  }

  function exportSingleDriveIcs(j) {
    if (!j) return;
    const title = String(j.title_en || j.title || 'Application Deadline').trim();
    const iso = String(j.last_date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      exportSmartCalendarIcs();
      return;
    }
    const ymd = iso.replace(/-/g, '');
    const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const org = String(j.organisation || 'Official Portal').trim();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Common Sense Odisha//Student Guidance Hub v577//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:cso-drv-${ymd}-${Math.random().toString(36).slice(2, 8)}@csodisha.com`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `DTEND;VALUE=DATE:${ymd}`,
      `SUMMARY:${esc(`Last Date: ${title}`)}`,
      `DESCRIPTION:${esc(`${org} · Verify official portal before submission (${j.apply_url || 'https://csodisha.com/jobs/'})`)}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csodisha-deadline-${ymd}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showUndoToast(`Added "${title.slice(0, 34)}" deadline (.ics) to calendar!`);
  }

  function computeDriveEligibilityDecode(j) {
    const prefs = state.studentPreferences || {};
    const cat = String(prefs.category || (state.ageProfile && state.ageProfile.category) || 'UR').toUpperCase();
    const candAge = Number((state.ageProfile && state.ageProfile.ageYears) || prefs.age_years || 0);
    const qual = String(prefs.qualification || 'Graduate').trim();
    const hay = `${(j && j.title_en) || ''} ${(j && j.organisation) || ''} ${(j && j.category) || ''}`.toLowerCase();
    const isCentral = /jnv|navodaya|kvs|nvs|ctet|upsc|ssc|rrb|ibps|central|iit|nit/.test(hay);
    const baseMaxAge = Number((j && j.max_age) || (isCentral ? 35 : 38));
    let relaxYrs = 0;
    let relaxLabel = 'Standard UR Limit';
    if (/pwbd|pwd/.test(cat.toLowerCase())) {
      relaxYrs = 10;
      relaxLabel = '+10 yrs PwBD relaxation';
    } else if (/sc|st/.test(cat.toLowerCase())) {
      relaxYrs = 5;
      relaxLabel = '+5 yrs SC/ST relaxation';
    } else if (/sebc|women/.test(cat.toLowerCase())) {
      relaxYrs = isCentral ? 3 : 5;
      relaxLabel = isCentral ? '+3 yrs OBC-NCL (Central)' : '+5 yrs Odisha SEBC/Women';
    } else if (/obc/.test(cat.toLowerCase())) {
      relaxYrs = isCentral ? 3 : 5;
      relaxLabel = isCentral ? '+3 yrs Central OBC-NCL' : '+5 yrs Odisha SEBC/OBC';
    }
    const effectiveMaxAge = baseMaxAge + relaxYrs;
    const ageStatus = candAge > 0
      ? (candAge <= effectiveMaxAge
          ? `Age ${candAge} yrs vs ${effectiveMaxAge} yrs max (${baseMaxAge}${relaxYrs ? ` + ${relaxYrs} yrs ${cat}` : ''}) — Eligible`
          : `Age ${candAge} yrs exceeds ${effectiveMaxAge} yrs (${baseMaxAge}${relaxYrs ? ` + ${relaxYrs} yrs` : ''}) — Verify Gazette relaxation`)
      : `Upper Limit: ${effectiveMaxAge} yrs (${baseMaxAge}${relaxYrs ? ` + ${relaxYrs} yrs ${cat}` : ''} · ${relaxLabel})`;

    const qualReq = String((j && (j.qualification || j.eligibility_summary)) || (isTeachingFacultyDrive(j) ? 'Graduate / PG + B.Ed / OTET / OSSTET / NET (verify post-wise PDF)' : 'Graduate / Relevant Odisha Qualification (verify official PDF)'));
    const feeText = String((j && (j.feeWaiverHint || j.application_fee)) || (isCentral ? 'SC/ST/PwBD/Women typically exempted; verify official portal PDF.' : 'Odisha Govt drives often exempt SC/ST/PwBD/Odisha exam fee; verify official notice PDF.'));
    const dvDocs = [
      'Odisha Resident / Domicile Certificate (e-District)',
      `${cat} Caste / Valid Non-Creamy Layer (NCL) Certificate`,
      isTeachingFacultyDrive(j) ? 'B.Ed / NCTE Recognition Proof & OTET / OSSTET Marksheet' : '10th / Graduation Marksheets & Odia ME-Standard Proof',
      'OTR Profile Printout & Recent Passport Photo/Signature'
    ];
    return { cat, candAge, baseMaxAge, relaxYrs, relaxLabel, effectiveMaxAge, ageStatus, qual, qualReq, feeText, dvDocs };
  }

  // View 7: Drives & Applications (v577: Expanded Teaching Matching, Pipeline Stage Bar, + Track Custom Drive, Action Strip & 1.5px SVGs)
  function renderDrives(frag) {
    const STAGES = [
      ['saved', 'Saved'],
      ['applied', 'Applied'],
      ['admit_card', 'Admit Card'],
      ['exam_given', 'Exam Given'],
      ['answer_key', 'Answer Key'],
      ['dv', 'DV'],
      ['result', 'Result']
    ];
    const allApps = Array.isArray(state.applications) ? state.applications : [];
    const appMap = new Map(allApps.map((a) => [String(a.item_id), a]));
    const activeStageFilter = state.drivePipelineStageFilter || 'all';
    const stageCount = (sk) => sk === 'all' ? allApps.length : allApps.filter((a) => String(a.stage || '') === sk).length;

    const { strict: strictList, near: nearList } = getActiveMatchedJobs();
    const closedList = getRecentlyClosedJobsList();
    const baseDisplayList = state.showRecentlyClosed
      ? closedList
      : (state.strictMatchOnly ? (strictList.length ? strictList : nearList) : strictList.concat(nearList));
    const displayList = activeStageFilter === 'all'
      ? baseDisplayList
      : baseDisplayList.filter((j) => {
          const kId = String(j.id || j.slug || j.title_en);
          const tr = appMap.get(kId);
          return tr && String(tr.stage || '') === activeStageFilter;
        });

    // Keep left sidebar #lms-badge-drives synced strictly with active matched drives count
    const bDrvSync = document.getElementById('lms-badge-drives') || document.getElementById('lms-badge-notices');
    if (bDrvSync) {
      bDrvSync.textContent = String(strictList.length);
      bDrvSync.hidden = strictList.length === 0;
    }

    const isOr = state.lang === 'or' || state.languageMode === 'or';
    const prefs = state.studentPreferences || {};
    const activeCat = String(prefs.category || (state.ageProfile && state.ageProfile.category) || 'SEBC').toUpperCase();
    const nearestDrive = strictList[0] || nearList[0] || null;

    // 1. Application Pipeline Stage Bar + Tracked Pipeline Card
    const pipeCard = el('section', 'lms-card lms-v577-pipeline-card');
    const pHead = el('div', 'lms-sec-head');
    const pH2 = el('h2', 'lms-sec-title');
    pH2.appendChild(icoLabel('layers', `Application Pipeline Stages (${allApps.length} tracked)`, 'lms-svg-ico--indigo'));
    pHead.appendChild(pH2);
    if (activeStageFilter !== 'all') {
      const clrStage = el('button', 'lms-btn lms-btn--sm', 'Show All Stages');
      clrStage.type = 'button';
      clrStage.addEventListener('click', () => { state.drivePipelineStageFilter = 'all'; renderCenter(); });
      pHead.appendChild(clrStage);
    }
    pipeCard.appendChild(pHead);

    const stageBar = el('div', 'lms-v577-pipeline-bar');
    stageBar.setAttribute('role', 'group');
    stageBar.setAttribute('aria-label', 'Filter drives and applications by pipeline stage');
    [['all', 'All']].concat(STAGES).forEach(([sk, sl]) => {
      const cnt = stageCount(sk);
      const isAct = activeStageFilter === sk;
      const pill = el('button', `lms-v577-stage-pill${isAct ? ' is-active' : ''}`, `${sl} (${cnt})`);
      pill.type = 'button';
      pill.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      pill.addEventListener('click', () => {
        state.drivePipelineStageFilter = sk;
        renderCenter();
      });
      stageBar.appendChild(pill);
    });
    pipeCard.appendChild(stageBar);

    const visibleApps = activeStageFilter === 'all' ? allApps : allApps.filter((a) => String(a.stage || '') === activeStageFilter);
    if (visibleApps.length) {
      const pList = el('div', 'lms-list');
      visibleApps.forEach((ap) => {
        const r = el('div', 'lms-row');
        const main = el('div', 'lms-row__main');
        main.appendChild(el('div', 'lms-row__title', ap.title));
        const pipe = el('div', 'lms-v564-pipeline');
        STAGES.forEach(([sk, sl]) => {
          const b = el('button', 'lms-v564-stage-btn' + (ap.stage === sk ? ' is-active' : ''), sl);
          b.type = 'button';
          b.addEventListener('click', () => setApplicationStage(ap.item_id, ap.title, sk, ap.exam_date));
          pipe.appendChild(b);
        });
        const rm = el('button', 'lms-v564-stage-btn', '× Remove');
        rm.type = 'button';
        rm.addEventListener('click', () => setApplicationStage(ap.item_id, ap.title, 'remove', ''));
        pipe.appendChild(rm);
        main.appendChild(pipe);
        r.appendChild(main);
        pList.appendChild(r);
      });
      pipeCard.appendChild(pList);
    }
    frag.appendChild(pipeCard);

    // 2. Active Matched Drives Card + '+ Track Custom Drive' Form + Active Drive Action Strip
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const drvH1 = el('h1', 'lms-sec-title');
    drvH1.appendChild(icoLabel('target', `${tModeLabel('navDrives')} (${strictList.length} matched)`, 'lms-svg-ico--indigo'));
    head.appendChild(drvH1);

    const hActs = el('div', 'lms-inline-actions');
    const addDrvBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    addDrvBtn.type = 'button';
    addDrvBtn.id = 'lms-track-custom-drive-btn';
    setBtnIcoText(addDrvBtn, state.customDriveFormOpen ? 'x' : 'plus', state.customDriveFormOpen ? 'Close Form' : '+ Track Custom Drive', 'lms-svg-ico--sm');
    addDrvBtn.addEventListener('click', () => {
      state.customDriveFormOpen = !state.customDriveFormOpen;
      renderCenter();
    });
    const tog = el('button', 'lms-strip-pill' + (!state.showRecentlyClosed && state.strictMatchOnly ? ' is-active' : ''), state.strictMatchOnly ? `Matched Only (${strictList.length})` : `Show All (${strictList.length + nearList.length})`);
    tog.type = 'button';
    tog.addEventListener('click', () => {
      if (state.showRecentlyClosed) { state.showRecentlyClosed = false; renderCenter(); return; }
      toggleStrictMatchMode();
    });
    const closedTog = el('button', 'lms-strip-pill' + (state.showRecentlyClosed ? ' is-active' : ''), `Recently Closed (${closedList.length})`);
    closedTog.type = 'button';
    closedTog.addEventListener('click', () => {
      state.showRecentlyClosed = !state.showRecentlyClosed;
      renderCenter();
    });
    const allA = el('a', 'lms-btn lms-btn--sm');
    allA.href = '/jobs/';
    setBtnIcoText(allA, 'external', 'All Jobs', 'lms-svg-ico--sm');
    hActs.append(addDrvBtn, tog, closedTog, allA);
    head.appendChild(hActs);
    card.appendChild(head);

    // Inline '+ Track Custom Drive' Form (localStorage: cso_custom_drives_v577)
    if (state.customDriveFormOpen) {
      const cForm = el('form', 'lms-form lms-v577-custom-drive-form');
      cForm.id = 'lms-custom-drive-form';
      const fHead = el('div', 'lms-v576-custom-ref-form__head');
      fHead.appendChild(icoLabel('plus', 'Track Personal Recruitment Drive Locally (On-Device · DPDP Compliant)', 'lms-svg-ico--sm lms-svg-ico--emerald'));
      cForm.appendChild(fHead);

      const g1 = el('div', 'lms-grid-2');
      const titleIn = el('input', 'lms-input');
      titleIn.type = 'text';
      titleIn.required = true;
      titleIn.maxLength = 140;
      titleIn.placeholder = 'Drive / Post Title (e.g., OSSC LTR Teacher 2026 — TGT Arts)';
      const orgIn = el('input', 'lms-input');
      orgIn.type = 'text';
      orgIn.maxLength = 100;
      orgIn.placeholder = 'Organisation (e.g., OSSC / OSEPA / JNV Sundargarh)';
      g1.append(titleIn, orgIn);

      const g2 = el('div', 'lms-grid-2');
      const dateIn = el('input', 'lms-input');
      dateIn.type = 'date';
      dateIn.value = addDaysIso(14);
      dateIn.setAttribute('aria-label', 'Application Last Date');
      const urlIn = el('input', 'lms-input');
      urlIn.type = 'url';
      urlIn.placeholder = 'Official .gov.in Notice URL (optional)';
      g2.append(dateIn, urlIn);

      const g3 = el('div', 'lms-grid-2');
      const stSel = el('select', 'lms-input');
      stSel.setAttribute('aria-label', 'Initial Application Stage');
      STAGES.forEach(([sk, sl]) => {
        const o = el('option', '', sl); o.value = sk; stSel.appendChild(o);
      });
      const feeIn = el('input', 'lms-input');
      feeIn.type = 'text';
      feeIn.maxLength = 120;
      feeIn.placeholder = 'Fee / Qualification note (optional)';
      g3.append(stSel, feeIn);

      const fActs = el('div', 'lms-inline-actions');
      const saveB = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
      saveB.type = 'submit';
      setBtnIcoText(saveB, 'check', 'Save & Track Drive', 'lms-svg-ico--sm');
      const cancelB = el('button', 'lms-btn lms-btn--sm', 'Cancel');
      cancelB.type = 'button';
      cancelB.addEventListener('click', () => { state.customDriveFormOpen = false; renderCenter(); });
      fActs.append(saveB, cancelB);

      cForm.append(g1, g2, g3, fActs);
      cForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        addCustomDrive({
          title: titleIn.value,
          organisation: orgIn.value,
          last_date: dateIn.value,
          apply_url: urlIn.value,
          stage: stSel.value,
          fee_note: feeIn.value
        });
      });
      card.appendChild(cForm);
    }

    // Compact Active Drive Action Strip (keeps single-drive & multi-drive views actionable & balanced)
    const actionStrip = el('div', 'lms-v577-action-strip');
    const dvBtn = el('button', 'lms-btn lms-btn--sm');
    dvBtn.type = 'button';
    setBtnIcoText(dvBtn, 'shield', `Verify ${activeCat}/OTR in DV Shield`, 'lms-svg-ico--sm lms-svg-ico--emerald');
    dvBtn.addEventListener('click', () => setView('dv_shield'));

    const icsBtn = el('button', 'lms-btn lms-btn--sm');
    icsBtn.type = 'button';
    setBtnIcoText(icsBtn, 'calendar', 'Add Last Date (.ics)', 'lms-svg-ico--sm lms-svg-ico--amber');
    icsBtn.addEventListener('click', () => {
      if (nearestDrive && nearestDrive.last_date) exportSingleDriveIcs(nearestDrive);
      else exportSmartCalendarIcs();
    });

    const ageA = el('a', 'lms-btn lms-btn--sm');
    ageA.href = '/utilities/age-calculator';
    setBtnIcoText(ageA, 'sliders', 'Age & Relaxation Check', 'lms-svg-ico--sm lms-svg-ico--indigo');

    actionStrip.append(dvBtn, icsBtn, ageA);
    card.appendChild(actionStrip);

    const filteredDrives = displayList.filter((j) => matchesSearch(`${j.title_en} ${j.organisation}`));
    if (!filteredDrives.length) {
      card.appendChild(el('div', 'lms-empty', state.showRecentlyClosed
        ? 'No recently closed drives archived.'
        : (activeStageFilter !== 'all'
            ? 'No active drives currently tagged in this pipeline stage. Select "All" above or tag a drive below.'
            : 'No active drives matched today. Click "+ Track Custom Drive", "Show All", or "All Jobs".')));
    } else {
      const list = el('div', 'lms-list');
      filteredDrives.forEach((j) => {
        const isClosedItem = Boolean(state.showRecentlyClosed || j.isClosed || !isDriveActiveToday(j));
        const keyId = String(j.id || j.slug || j.title_en);
        const tracked = appMap.get(keyId);
        const row = el('div', 'lms-row lms-v567-drive-card lms-v568-row-clickable' + (isClosedItem ? ' lms-v565-row-closed' : ''));
        row.addEventListener('click', (ev) => {
          if (ev.target && ev.target.closest('a, button')) return;
          openInspectorDrawer({ kind: 'drive', drive: j, isClosed: isClosedItem });
        });
        const topLine = el('div', 'lms-v567-drive-top');
        const main = el('div', 'lms-row__main');
        const titleBtn = el('button', 'lms-row__title lms-v577-drive-title-btn', (isOr && j.title_or) ? j.title_or : j.title_en);
        titleBtn.type = 'button';
        titleBtn.title = 'Click to Decode Eligibility, Age Relaxation, Fee & DV Documents';
        titleBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openInspectorDrawer({ kind: 'drive', drive: j, isClosed: isClosedItem });
        });
        main.appendChild(titleBtn);
        main.appendChild(buildDriveMetaElement(j));
        if (!isClosedItem && Array.isArray(j.whyMatched) && j.whyMatched.length) {
          const whyRow = el('div', 'lms-v567-why-row');
          j.whyMatched.forEach((wt) => {
            const wp = el('span', 'lms-v567-why-pill');
            wp.appendChild(icoLabel('check', wt, 'lms-svg-ico--sm'));
            whyRow.appendChild(wp);
          });
          main.appendChild(whyRow);
        }
        if (!isClosedItem && j.feeWaiverHint) {
          const fh = el('div', 'lms-v567-fee-hint');
          fh.appendChild(icoLabel('creditCard', j.feeWaiverHint, 'lms-svg-ico--sm'));
          main.appendChild(fh);
        }

        const pipe = el('div', 'lms-v564-pipeline');
        STAGES.forEach(([sk, sl]) => {
          const b = el('button', 'lms-v564-stage-btn' + (tracked && tracked.stage === sk ? ' is-active' : ''), sl);
          b.type = 'button';
          b.addEventListener('click', (ev) => { ev.stopPropagation(); setApplicationStage(keyId, j.title_en, sk, j.last_date || ''); });
          pipe.appendChild(b);
        });
        main.appendChild(pipe);

        const acts = el('div', 'lms-inline-actions');
        if (isClosedItem) {
          acts.appendChild(el('span', 'lms-tag lms-tag--muted', 'Closed'));
        } else {
          const relBadge = relativeDeadlineBadge(j.last_date);
          if (relBadge) acts.appendChild(el('span', `lms-tag lms-tag--${relBadge.tone}`, relBadge.text));
          acts.appendChild(el('span', `lms-tag lms-tag--${(j.eligibility && j.eligibility.tone) || 'ok'}`, (j.eligibility && j.eligibility.tag) || 'Eligible'));
          if (j.districtTag) {
            const dCls = j.districtTag === 'Home District' ? 'lms-tag lms-tag--ok' : 'lms-tag lms-tag--info';
            const dBadge = el('span', dCls);
            dBadge.appendChild(icoLabel('mapPin', j.districtTag, 'lms-svg-ico--sm'));
            acts.appendChild(dBadge);
          }
        }
        const decBtn = el('button', 'lms-btn lms-btn--sm');
        setBtnIcoText(decBtn, 'sparkles', 'Decode', 'lms-svg-ico--sm lms-svg-ico--indigo');
        decBtn.type = 'button';
        decBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          openInspectorDrawer({ kind: 'drive', drive: j, isClosed: isClosedItem });
        });
        acts.appendChild(decBtn);
        if (j.isCustomDrive) {
          const delD = el('button', 'lms-btn lms-btn--sm');
          delD.type = 'button';
          delD.setAttribute('aria-label', `Delete custom drive ${j.title_en}`);
          delD.appendChild(svgIcon('trash', 'lms-svg-ico--sm'));
          delD.addEventListener('click', (ev) => { ev.stopPropagation(); deleteCustomDrive(j.id); });
          acts.appendChild(delD);
        }
        topLine.append(main, acts);
        row.appendChild(topLine);
        list.appendChild(row);
      });
      card.appendChild(list);
    }
    frag.appendChild(card);

    // 3. Local District & Schemes Radar (1.5px monochrome mapPin SVG)
    if (Array.isArray(state.districtRadar) && state.districtRadar.length) {
      const rCard = el('section', 'lms-card');
      const rH2 = el('h2', 'lms-sec-title');
      rH2.appendChild(icoLabel('mapPin', `${state.homeDistrict} District & Welfare Schemes Radar`, 'lms-svg-ico--emerald'));
      rCard.appendChild(rH2);
      const rList = el('div', 'lms-list');
      state.districtRadar.forEach((it) => {
        const r = el('div', 'lms-row');
        const m = el('div', 'lms-row__main');
        const a = el('a', 'lms-row__title', (isOr && it.title_or) ? it.title_or : it.title_en);
        a.href = it.href || '/schemes/';
        m.append(a, el('div', 'lms-row__meta', it.meta || it.kind));
        r.append(m, el('span', 'lms-tag lms-tag--info', it.badge));
        rList.appendChild(r);
      });
      rCard.appendChild(rList);
      frag.appendChild(rCard);
    }
  }

  // v579 On-Device DPDP Rules 2025 PII Detector (blocks Aadhaar 12-digit & PAN 10-char patterns before any network request)
  function detectSensitivePii(rawText) {
    const text = String(rawText || '');
    const hasAadhaar = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text) || /\b\d{12}\b/.test(text);
    const hasPan = /\b[A-Z]{5}\d{4}[A-Z]\b/i.test(text);
    const matched = [];
    if (hasAadhaar) matched.push('12-digit Aadhaar number');
    if (hasPan) matched.push('10-character PAN number');
    return {
      blocked: hasAadhaar || hasPan,
      hasAadhaar,
      hasPan,
      message: matched.length
        ? `DPDP Privacy Guard: Detected ${matched.join(' & ')}. Submission is blocked on-device — remove personal ID numbers before sending.`
        : ''
    };
  }

  function classifyRequestThreadBucket(rq) {
    const st = String((rq && rq.status) || 'open').toLowerCase();
    if (st === 'closed') return 'closed';
    const hasAdminReply = Array.isArray(rq && rq.messages) && rq.messages.some((m) => m.sender_role === 'admin');
    if (st === 'answered' || st === 'fulfilled' || st === 'resolved' || hasAdminReply) return 'answered';
    return 'open';
  }

  // View 8: Messages & Requests (v579: Direct-to-Admin Desk + Blocking DPDP PII Guard + Guidance-Aligned Templates + Thread Filters + 1.5px SVGs)
  function renderRequests(frag) {
    const d = getActiveTrackDossier();
    const activeTrackName = getCanonicalActiveTrackName();
    const card = el('section', 'lms-card');
    const head = el('div', 'lms-sec-head');
    const reqH1 = el('h1', 'lms-sec-title');
    reqH1.appendChild(icoLabel('mail', `${tModeLabel('navRequests')} — Direct-to-Admin Desk`, 'lms-svg-ico--indigo'));
    head.appendChild(reqH1);
    if (state.unreadRequestsCount > 0 && state.user) {
      const mkBtn = el('button', 'lms-btn lms-btn--sm');
      mkBtn.type = 'button';
      setBtnIcoText(mkBtn, 'check', 'Mark All Read', 'lms-svg-ico--sm');
      mkBtn.addEventListener('click', async () => {
        await fetch('/api/candidate/requests', {
          method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'mark_read' })
        }).catch(() => {});
        state.unreadRequestsCount = 0;
        loadCandidateRequests();
      });
      head.appendChild(mkBtn);
    }
    card.appendChild(head);
    const prefs = state.studentPreferences || {};
    const ctxSummary = `Attached Context: ${activeTrackName} · ${prefs.qualification || 'Aspirant'} · ${prefs.category || 'UR'}${prefs.age_years ? ' · ' + prefs.age_years + ' yrs' : ''} · ${state.homeDistrict || 'Odisha'}, ${state.stateUt || 'Odisha'}`;
    const ctxRow = el('div', 'lms-v566-req-meta');
    ctxRow.appendChild(el('span', 'lms-tag lms-tag--info', ctxSummary));
    const replyTag = el('span', 'lms-tag lms-tag--ok');
    replyTag.appendChild(icoLabel('clock', 'Admin typically replies within 24–48 hrs', 'lms-svg-ico--sm'));
    ctxRow.appendChild(replyTag);
    card.appendChild(ctxRow);

    const dpdpNotice = el('div', 'lms-dpdp-notice lms-v579-dpdp-notice');
    dpdpNotice.appendChild(icoLabel('lock', 'DPDP Rules 2025 Privacy Guard: Never share Aadhaar numbers, PAN, bank accounts, OTPs, or passwords. On-device PII blocking is active before submission.', 'lms-svg-ico--sm lms-svg-ico--emerald'));
    card.appendChild(dpdpNotice);

    const form = el('form', 'lms-form');
    form.id = 'lms-direct-request-form';
    const fg = el('div', 'lms-grid-2');
    const typeSel = el('select', 'lms-input');
    typeSel.id = 'lms-request-category-select';
    typeSel.setAttribute('aria-label', 'Request Category');
    [
      ['book_request', 'Official Notification / Syllabus Link'],
      ['pyq_request', 'PYQ / Official Paper Request'],
      ['guidance_query', 'Career / Exam Guidance Query'],
      ['notice_correction', 'Official Notice Correction']
    ].forEach(([v, l]) => {
      const o = el('option', '', l); o.value = v;
      if ((state.prefillRequestType || 'book_request') === v) o.selected = true;
      typeSel.appendChild(o);
    });
    const titleIn = el('input', 'lms-input');
    titleIn.type = 'text';
    titleIn.required = true;
    titleIn.placeholder = 'Notification title, syllabus link, PYQ year/shift, or query subject *';
    fg.append(typeSel, titleIn);

    const detIn = el('textarea', 'lms-input');
    detIn.rows = 3;
    detIn.placeholder = 'Optional details (paper, language preference, official notice code, or specific doubt)…';

    // v579: Guidance-Aligned 1-Tap Quick-Template Chips
    const tmplRow = el('div', 'lms-v566-req-templates');
    tmplRow.appendChild(el('span', 'lms-row__meta', 'Quick Templates:'));
    [
      ['Request Missing PYQ', 'pyq_request', `Request Missing PYQ PDF for ${activeTrackName}`, 'Please add the official question paper & final answer key PDF for the recent shift/year.'],
      ['Ask Eligibility / Age Rule', 'guidance_query', `Eligibility & Age Relaxation Doubt — ${activeTrackName}`, 'Please clarify upper age relaxation / qualification equivalence for my attached profile.'],
      ['Report Updated Exam Date', 'notice_correction', `Updated Official Exam Date / Corrigendum — ${activeTrackName}`, 'A new corrigendum has been published on the official .gov.in portal. Date/details: '],
      ['Request Official Syllabus / Notice Link', 'book_request', `Official Syllabus / Notification Link for ${activeTrackName}`, 'Please share the verified official .gov.in syllabus PDF or recruitment notification link for my track.']
    ].forEach(([lbl, rType, preTitle, preDet]) => {
      const tb = el('button', 'lms-strip-pill', lbl);
      tb.type = 'button';
      tb.addEventListener('click', () => {
        typeSel.value = rType;
        titleIn.value = preTitle;
        detIn.value = preDet;
        checkSensitivePii();
        titleIn.focus();
      });
      tmplRow.appendChild(tb);
    });
    form.appendChild(tmplRow);

    // Real-time On-Device DPDP PII Blocker Banner (blocks Aadhaar 12-digit & PAN 10-char patterns before network request)
    const piiWarn = el('div', 'lms-toast lms-toast--err lms-v579-pii-alert');
    piiWarn.id = 'lms-dpdp-pii-warning';
    piiWarn.setAttribute('role', 'alert');
    piiWarn.hidden = true;
    const msgBox = el('div', 'lms-toast', '');
    msgBox.hidden = true;
    const subBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    subBtn.type = 'submit';
    setBtnIcoText(subBtn, 'mail', 'Send Request to CSOdisha Desk', 'lms-svg-ico--sm');

    function checkSensitivePii() {
      const pii = detectSensitivePii(`${titleIn.value} ${detIn.value}`);
      piiWarn.replaceChildren();
      if (pii.blocked) {
        piiWarn.appendChild(icoLabel('alertTriangle', pii.message, 'lms-svg-ico--sm lms-svg-ico--amber'));
        piiWarn.hidden = false;
        subBtn.disabled = true;
      } else {
        piiWarn.hidden = true;
        subBtn.disabled = false;
      }
      return pii;
    }
    titleIn.addEventListener('input', checkSensitivePii);
    detIn.addEventListener('input', checkSensitivePii);

    form.append(fg, detIn, piiWarn, subBtn, msgBox);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // Hard client-side DPDP PII gate before ANY network request leaves the browser
      const piiCheck = checkSensitivePii();
      if (piiCheck.blocked) {
        msgBox.className = 'lms-toast lms-toast--err';
        msgBox.textContent = piiCheck.message;
        msgBox.hidden = false;
        return;
      }
      if (!state.user) {
        msgBox.className = 'lms-toast lms-toast--err';
        msgBox.textContent = 'Please sign in to send direct requests to the CSOdisha Admin Desk.';
        msgBox.hidden = false;
        return;
      }
      subBtn.disabled = true;
      try {
        const r = await fetch('/api/candidate/requests', {
          method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create',
            request_type: typeSel.value,
            track_slug: d.slug,
            subject_or_book: titleIn.value.trim(),
            details: detIn.value.trim()
          })
        });
        const res = await r.json().catch(() => null);
        if (r.ok && res && res.ok) {
          state.requestsList = res.requests || [];
          state.unreadRequestsCount = Number(res.unreadCount || 0);
          state.prefillRequestType = '';
          titleIn.value = '';
          detIn.value = '';
          msgBox.className = 'lms-toast';
          msgBox.textContent = 'Request submitted! Admin replies & curated resource cards will appear below.';
          msgBox.hidden = false;
          updateBadges();
          renderCenter();
        } else {
          msgBox.className = 'lms-toast lms-toast--err';
          msgBox.textContent = (res && res.error) || 'Could not submit request.';
          msgBox.hidden = false;
        }
      } catch {
        msgBox.className = 'lms-toast lms-toast--err';
        msgBox.textContent = 'Network issue submitting request.';
        msgBox.hidden = false;
      }
      subBtn.disabled = false;
    });
    card.appendChild(form);
    frag.appendChild(card);

    // 2-Way Threaded Conversations with All | Open | Answered | Closed Filter Pills
    const allReqs = Array.isArray(state.requestsList) ? state.requestsList : [];
    const activeFilter = ['all', 'open', 'answered', 'closed'].includes(state.requestThreadFilter) ? state.requestThreadFilter : 'all';
    const filteredReqs = activeFilter === 'all'
      ? allReqs
      : allReqs.filter((rq) => classifyRequestThreadBucket(rq) === activeFilter);
    const countForBucket = (bk) => bk === 'all' ? allReqs.length : allReqs.filter((rq) => classifyRequestThreadBucket(rq) === bk).length;

    const thCard = el('section', 'lms-card');
    const thHead = el('div', 'lms-sec-head');
    const thH2 = el('h2', 'lms-sec-title');
    thH2.appendChild(icoLabel('messageSquare', `My Request Threads (${allReqs.length})`, 'lms-svg-ico--indigo'));
    thHead.appendChild(thH2);
    thCard.appendChild(thHead);

    const thFilterBar = el('div', 'lms-v579-thread-filters');
    thFilterBar.setAttribute('role', 'group');
    thFilterBar.setAttribute('aria-label', 'Filter request threads by status');
    [
      ['all', 'All'],
      ['open', 'Open'],
      ['answered', 'Answered'],
      ['closed', 'Closed']
    ].forEach(([fk, fl]) => {
      const isAct = activeFilter === fk;
      const fp = el('button', `lms-v579-thread-pill${isAct ? ' is-active' : ''}`, `${fl} (${countForBucket(fk)})`);
      fp.type = 'button';
      fp.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      fp.addEventListener('click', () => {
        state.requestThreadFilter = fk;
        renderCenter();
      });
      thFilterBar.appendChild(fp);
    });
    thCard.appendChild(thFilterBar);

    if (!state.user) {
      thCard.appendChild(el('div', 'lms-empty', 'Sign in to view your 2-way messages and admin-shared Curated Resource Cards.'));
    } else if (!allReqs.length) {
      thCard.appendChild(el('div', 'lms-empty', 'No requests yet. Use the form above to request an official syllabus link, PYQ, or guidance note.'));
    } else if (!filteredReqs.length) {
      thCard.appendChild(el('div', 'lms-empty', `No request threads currently in "${activeFilter}" status.`));
    } else {
      const tList = el('div', 'lms-list');
      filteredReqs.forEach((rq) => {
        const box = el('div', 'lms-card');
        const bh = el('div', 'lms-sec-head');
        bh.appendChild(el('strong', '', rq.subject_or_book));
        const bucket = classifyRequestThreadBucket(rq);
        bh.appendChild(el('span', `lms-tag ${bucket === 'answered' ? 'lms-tag--ok' : (bucket === 'closed' ? 'lms-tag--muted' : 'lms-tag--info')}`, `${rq.request_type} · ${rq.status}`));
        box.appendChild(bh);

        const mWrap = el('div', 'lms-list');
        (rq.messages || []).forEach((m) => {
          const isAdm = m.sender_role === 'admin';
          const mb = el('div', `lms-v564-thread-msg${isAdm ? ' lms-v564-thread-msg--admin' : ''}`);
          mb.appendChild(el('strong', '', isAdm ? 'CSOdisha Guidance Desk' : 'You'));
          mb.appendChild(el('div', '', m.body));
          if (m.attachment_ref) {
            const attRow = el('div', 'lms-inline-actions');
            const resA = el('a', 'lms-btn lms-btn--primary lms-btn--sm');
            resA.href = m.attachment_ref;
            if (/^https?:\/\//.test(m.attachment_ref)) { resA.target = '_blank'; resA.rel = 'noopener noreferrer'; }
            setBtnIcoText(resA, 'external', `Curated Resource (${m.attachment_type || 'Link'})`, 'lms-svg-ico--sm');
            const saveRefBtn = el('button', 'lms-btn lms-btn--sm');
            saveRefBtn.type = 'button';
            setBtnIcoText(saveRefBtn, 'pin', '+ Save to Reference Point', 'lms-svg-ico--sm');
            saveRefBtn.addEventListener('click', () => {
              togglePinReference({
                title: `${rq.subject_or_book} (${m.attachment_type || 'Admin Shared'})`,
                author: 'CSOdisha Guidance Desk',
                url: m.attachment_ref,
                status: 'Queued'
              });
              showUndoToast('Saved Admin Resource to your Reference Point shelf!');
            });
            attRow.append(resA, saveRefBtn);
            mb.appendChild(attRow);
          }
          mWrap.appendChild(mb);
        });
        box.appendChild(mWrap);

        const repForm = el('form', 'lms-inline-actions');
        const repIn = el('input', 'lms-input');
        repIn.type = 'text';
        repIn.placeholder = 'Reply to this thread (never enter Aadhaar or PAN)…';
        const repBtn = el('button', 'lms-btn lms-btn--sm', 'Reply');
        repBtn.type = 'submit';
        repForm.append(repIn, repBtn);
        repForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (!repIn.value.trim()) return;
          const repPii = detectSensitivePii(repIn.value);
          if (repPii.blocked) {
            showUndoToast(repPii.message);
            return;
          }
          const r = await fetch('/api/candidate/requests', {
            method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'reply', request_id: rq.id, body: repIn.value.trim() })
          }).catch(() => null);
          if (r && r.ok) {
            repIn.value = '';
            loadCandidateRequests();
          }
        });
        box.appendChild(repForm);
        tList.appendChild(box);
      });
      thCard.appendChild(tList);
    }
    frag.appendChild(thCard);
  }

  // v580 Track-Synced Marking & Cut-Off Rules helper for Safe-Attempt Simulator
  function getTrackMarkingRules(trackName, categoryRaw) {
    const tName = String(trackName || 'OSSC CGLRE').trim();
    const low = tName.toLowerCase();
    const cat = String(categoryRaw || 'UR').toUpperCase();
    const isReserved = ['SEBC', 'OBC', 'SC', 'ST', 'PWBD', 'PWD'].includes(cat);
    if (/otet|osstet|ctet|\btet\b/.test(low)) {
      const passPct = isReserved ? 50 : 60;
      return {
        totalQuestions: 150,
        defaultAttempts: 150,
        defaultAccuracy: Math.max(65, passPct + 8),
        negPerWrong: 0,
        targetPct: passPct,
        rangeText: `${passPct}% Statutory Pass`,
        benchmarkLabel: `Statutory Qualifying Pass Mark (${passPct}% ${cat})`,
        ruleSummary: `${tName} · 150 MCQs · Zero Negative Marking · Qualifying Threshold`
      };
    }
    if (/opsc|oas|ocs|civil|upsc/.test(low)) {
      const targetPct = cat === 'SC' || cat === 'ST' ? 48 : (cat === 'SEBC' || cat === 'OBC' || cat === 'WOMEN' ? 54 : 58);
      return {
        totalQuestions: 100,
        defaultAttempts: 82,
        defaultAccuracy: 78,
        negPerWrong: 0.33,
        targetPct,
        rangeText: `${targetPct - 3}% – ${targetPct + 3}%`,
        benchmarkLabel: `${cat} OPSC Prelims Cut-Off Band (~${targetPct}%)`,
        ruleSummary: `${tName} · 100 MCQs · -0.33 Negative Marking (1/3rd)`
      };
    }
    if (/ltr|high school|oavs|tgt|pgt|ossc|cgl/.test(low)) {
      const targetPct = cat === 'SC' || cat === 'ST' ? 56 : (cat === 'SEBC' || cat === 'OBC' || cat === 'WOMEN' ? 64 : 70);
      return {
        totalQuestions: 100,
        defaultAttempts: 86,
        defaultAccuracy: 82,
        negPerWrong: 0.25,
        targetPct,
        rangeText: `${targetPct - 4}% – ${targetPct + 4}%`,
        benchmarkLabel: `${cat} Competitive CBT Cut-Off (~${targetPct}%)`,
        ruleSummary: `${tName} · 100 MCQs · -0.25 Negative Marking`
      };
    }
    if (/osssc|cre|\bri\b|\bari\b|amin|forest|icds|sfs|police/.test(low)) {
      const targetPct = cat === 'SC' || cat === 'ST' ? 55 : (cat === 'SEBC' || cat === 'OBC' || cat === 'WOMEN' ? 62 : 68);
      return {
        totalQuestions: 100,
        defaultAttempts: 85,
        defaultAccuracy: 80,
        negPerWrong: 0.33,
        targetPct,
        rangeText: `${targetPct - 4}% – ${targetPct + 4}%`,
        benchmarkLabel: `${cat} OSSSC District-Cadre Cut-Off (~${targetPct}%)`,
        ruleSummary: `${tName} · 100 MCQs · -0.33 Negative Marking`
      };
    }
    if (/ugc|net|jrf|set|assistant professor/.test(low)) {
      const targetPct = isReserved ? 56 : 62;
      return {
        totalQuestions: 150,
        defaultAttempts: 150,
        defaultAccuracy: 68,
        negPerWrong: 0,
        targetPct,
        rangeText: `${targetPct - 2}% – ${targetPct + 3}%`,
        benchmarkLabel: `${cat} UGC NET Qualifying Band (~${targetPct}%)`,
        ruleSummary: `${tName} · 150 MCQs · Zero Negative Marking`
      };
    }
    const targetPct = isReserved ? 64 : 70;
    return {
      totalQuestions: 150,
      defaultAttempts: 120,
      defaultAccuracy: 80,
      negPerWrong: 0.25,
      targetPct,
      rangeText: `${targetPct - 4}% – ${targetPct + 4}%`,
      benchmarkLabel: `${cat} Indicative Cut-Off (~${targetPct}%)`,
      ruleSummary: `${tName} · 150 MCQs · -0.25 Negative Marking`
    };
  }

  // View 9: Prep Utilities (v580: Track-Synced Simulator, Expanded Odisha Exam Photo/Sign/Thumb Presets + Dropzone, Deduplicated Quick Grid & 1.5px SVGs)
  function renderPrepUtilities(frag) {
    const dossier = getActiveTrackDossier();
    const activeTrackName = getCanonicalActiveTrackName();
    const myCat = (state.studentPreferences && state.studentPreferences.category) || dossier.highlighted_category || 'UR';
    const trackRules = getTrackMarkingRules(activeTrackName, myCat);
    const trackSig = `${activeTrackName}|${myCat}`;

    // Auto-sync simulator defaults whenever the candidate's active track or category changes
    if (state.simTrackKey !== trackSig || !state.simCustomValues) {
      state.simTrackKey = trackSig;
      state.simCustomValues = {
        tot: trackRules.totalQuestions,
        att: trackRules.defaultAttempts,
        acc: trackRules.defaultAccuracy,
        neg: trackRules.negPerWrong
      };
    }

    // 1. Track-Synced Safe-Attempt & Negative Marking Simulator
    const simCard = el('section', 'lms-card');
    const sHead = el('div', 'lms-sec-head');
    const simH1 = el('h1', 'lms-sec-title');
    simH1.appendChild(icoLabel('barChart', 'Safe-Attempt & Negative Marking Simulator (100% Browser-Local)', 'lms-svg-ico--indigo'));
    sHead.appendChild(simH1);
    const sHeadActs = el('div', 'lms-inline-actions');
    const resetTrackBtn = el('button', 'lms-strip-pill');
    resetTrackBtn.type = 'button';
    resetTrackBtn.id = 'lms-sim-reset-track-btn';
    setBtnIcoText(resetTrackBtn, 'refresh', 'Reset to Active Track Rules', 'lms-svg-ico--sm');
    const printBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    printBtn.type = 'button';
    setBtnIcoText(printBtn, 'printer', 'Print 2-Page Wall Study Blueprint', 'lms-svg-ico--sm');
    printBtn.addEventListener('click', () => window.print());
    sHeadActs.append(resetTrackBtn, printBtn);
    sHead.appendChild(sHeadActs);
    simCard.appendChild(sHead);

    const ruleStrip = el('div', 'lms-v580-rule-strip');
    ruleStrip.appendChild(el('span', 'lms-tag lms-tag--info', trackRules.ruleSummary));
    ruleStrip.appendChild(el('span', 'lms-tag lms-tag--ok', trackRules.benchmarkLabel));
    simCard.appendChild(ruleStrip);

    const sg = el('div', 'lms-grid-2');
    const mkNum = (lbl, def, step) => {
      const f = el('div', 'lms-field');
      f.appendChild(el('label', '', lbl));
      const inp = el('input', 'lms-input');
      inp.type = 'number'; inp.value = String(def); if (step) inp.step = String(step);
      f.appendChild(inp);
      return { f, inp };
    };
    const fTot = mkNum('Total Questions', state.simCustomValues.tot, 1);
    const fAtt = mkNum('Attempted Questions', state.simCustomValues.att, 1);
    const fAcc = mkNum('Expected Accuracy (%)', state.simCustomValues.acc, 1);
    const fNeg = mkNum('Negative Marking per Wrong (0, 0.25 or 0.33)', state.simCustomValues.neg, 0.01);
    sg.append(fTot.f, fAtt.f, fAcc.f, fNeg.f);
    simCard.appendChild(sg);

    const simOut = el('div', 'lms-dpdp-notice lms-v564-tabular', '');
    const safeOut = el('div', 'lms-v580-safe-attempts lms-v564-tabular', '');
    const cutoffTargetPct = trackRules.targetPct;

    const cmpWrap = el('div', 'lms-v566-sim-compare');
    const cmpLbl = el('div', 'lms-v565-tile-head');
    const cmpTitle = el('span', 'lms-row__meta', `Simulated Score vs. ${trackRules.benchmarkLabel} (${trackRules.rangeText})`);
    const cmpVerdict = el('span', 'lms-tag lms-tag--info', '');
    cmpLbl.append(cmpTitle, cmpVerdict);
    const cmpBarSim = el('div', 'lms-progress');
    const cmpBarSimFill = el('div', 'lms-progress__bar lms-w-0');
    cmpBarSim.appendChild(cmpBarSimFill);
    const cmpBarCut = el('div', 'lms-progress lms-v566-cutoff-bar');
    const cmpBarCutFill = el('div', `lms-progress__bar lms-v566-cutoff-fill ${pctToClass(cutoffTargetPct)}`);
    cmpBarCut.appendChild(cmpBarCutFill);
    cmpWrap.append(cmpLbl, cmpBarSim, el('div', 'lms-row__meta', `Target Benchmark (~${cutoffTargetPct}%):`), cmpBarCut);

    function updateSim() {
      const tot = Math.max(1, Number(fTot.inp.value || 100));
      const att = Math.max(0, Math.min(tot, Number(fAtt.inp.value || 0)));
      const acc = Math.max(0, Math.min(100, Number(fAcc.inp.value || 0)));
      const neg = Math.max(0, Number(fNeg.inp.value || 0));
      state.simCustomValues = { tot, att, acc, neg };

      const correct = Math.round(att * (acc / 100));
      const wrong = att - correct;
      const penalty = Number((wrong * neg).toFixed(2));
      const net = Number((correct - penalty).toFixed(2));
      const pct = Math.max(0, Number(((net / tot) * 100).toFixed(1)));
      const breakeven = neg > 0 ? Math.round((neg / (1 + neg)) * 100) : 0;
      simOut.textContent = `Net Score: ${net} / ${tot} (${pct}%) · Correct: ${correct} · Wrong: ${wrong} (-${penalty} penalty) · Guessing Break-Even Accuracy: ${breakeven}%`;

      const p = acc / 100;
      const netPerAttempt = p - (1 - p) * neg;
      const targetMarks = tot * (cutoffTargetPct / 100);
      safeOut.replaceChildren();
      if (netPerAttempt <= 0) {
        safeOut.appendChild(icoLabel('alertTriangle', `At ${acc}% accuracy with -${neg} negative marking, net marks per question are non-positive — push accuracy above ${breakeven + 5}%.`, 'lms-svg-ico--sm lms-svg-ico--amber'));
      } else {
        const minSafe = Math.ceil(targetMarks / netPerAttempt);
        if (minSafe > tot) {
          const minAccNeeded = Math.min(100, Math.ceil((((cutoffTargetPct / 100) + neg) / (1 + neg)) * 100));
          safeOut.appendChild(icoLabel('alertTriangle', `At ${acc}% accuracy, even attempting all ${tot} Qs falls short of ${cutoffTargetPct}% — target at least ${minAccNeeded}% accuracy.`, 'lms-svg-ico--sm lms-svg-ico--amber'));
        } else {
          safeOut.appendChild(icoLabel('checkCircle', `Minimum Safe Attempts Needed at ${acc}% Accuracy: ${minSafe} / ${tot} Questions (to score ~${Number(targetMarks.toFixed(1))} marks / ${cutoffTargetPct}%).`, 'lms-svg-ico--sm lms-svg-ico--emerald'));
        }
      }

      cmpBarSimFill.className = `lms-progress__bar ${pctToClass(pct)}`;
      const diff = Number((pct - cutoffTargetPct).toFixed(1));
      cmpVerdict.className = diff >= 0 ? 'lms-tag lms-tag--ok' : 'lms-tag lms-tag--warn';
      cmpVerdict.textContent = diff >= 0 ? `+${diff}% above ${myCat} target` : `${diff}% below ${myCat} target`;
    }

    resetTrackBtn.addEventListener('click', () => {
      fTot.inp.value = String(trackRules.totalQuestions);
      fAtt.inp.value = String(trackRules.defaultAttempts);
      fAcc.inp.value = String(trackRules.defaultAccuracy);
      fNeg.inp.value = String(trackRules.negPerWrong);
      updateSim();
      showUndoToast(`Simulator reset to ${activeTrackName} (${myCat}) rules.`);
    });
    [fTot.inp, fAtt.inp, fAcc.inp, fNeg.inp].forEach((i) => i.addEventListener('input', updateSim));
    updateSim();
    simCard.append(simOut, safeOut, cmpWrap);
    frag.appendChild(simCard);

    // 2. Expanded Odisha Exam Photo / Signature / Thumb Resizer + Clean Dropzone (Zero Server Upload)
    const resCard = el('section', 'lms-card');
    const resH2 = el('h2', 'lms-sec-title');
    resH2.appendChild(icoLabel('image', 'Client-Side Photo / Signature / Thumb Resizer (Zero Server Upload)', 'lms-svg-ico--indigo'));
    resCard.appendChild(resH2);
    resCard.appendChild(el('p', 'lms-row__meta', 'All resizing runs strictly in your browser HTML5 Canvas — your photo never leaves your device (DPDP private).'));

    const RESIZER_PRESETS = [
      { id: 'opsc_photo', w: 200, h: 230, maxKb: 95, shortLbl: 'OPSC Photo 20–100 KB', label: 'OPSC / OSSC Photo (200×230 px · 20–100 KB)', spec: '200×230 px · Target 20–100 KB JPG · Clear light background' },
      { id: 'osssc_photo', w: 200, h: 230, maxKb: 48, shortLbl: 'OSSSC / OAVS / BSE Photo', label: 'OSSSC / OAVS / BSE Odisha Photo (20–50 KB)', spec: '200×230 px · Target 20–50 KB JPG · Recent passport photograph' },
      { id: 'ossc_sig', w: 140, h: 60, maxKb: 48, shortLbl: 'OSSC Signature 10–50 KB', label: 'OSSC / OSSSC Signature (140×60 px · 10–50 KB)', spec: '140×60 px · Target 10–50 KB JPG · Running hand on white paper' },
      { id: 'bse_sig', w: 140, h: 60, maxKb: 19, shortLbl: 'BSE / OTET Signature (10–20 KB)', label: 'BSE Odisha / OTET Signature (10–20 KB)', spec: '140×60 px · Target 10–20 KB JPG · Tightly cropped dark ink' },
      { id: 'left_thumb', w: 240, h: 240, maxKb: 48, shortLbl: 'Left Thumb (240×240 px)', label: 'Left Thumb Impression (240×240 px · 20–50 KB)', spec: '240×240 px · Target 20–50 KB JPG · Clear blue/black stamp ink' }
    ];

    const presetSel = el('select', 'lms-input');
    presetSel.id = 'lms-resizer-preset-select';
    presetSel.setAttribute('aria-label', 'Select Odisha exam photo or signature preset');
    RESIZER_PRESETS.forEach((p) => { const o = el('option', '', p.label); o.value = p.id; presetSel.appendChild(o); });
    const getActivePreset = () => RESIZER_PRESETS.find((p) => p.id === presetSel.value) || RESIZER_PRESETS[0];

    const presetPills = el('div', 'lms-v566-ref-filters');
    RESIZER_PRESETS.forEach((p) => {
      const pb = el('button', 'lms-strip-pill' + (presetSel.value === p.id ? ' is-active' : ''), p.shortLbl);
      pb.type = 'button';
      pb.setAttribute('data-preset-id', p.id);
      pb.addEventListener('click', () => {
        presetSel.value = p.id;
        syncPresetUI();
        drawResized();
      });
      presetPills.appendChild(pb);
    });
    resCard.appendChild(presetPills);

    const fileIn = document.createElement('input');
    fileIn.type = 'file';
    fileIn.id = 'lms-resizer-file-input';
    fileIn.className = 'lms-sr-only';
    fileIn.accept = 'image/jpeg,image/png,image/webp';

    const dropBtn = el('button', 'lms-v580-dropzone-btn');
    dropBtn.type = 'button';
    dropBtn.id = 'lms-resizer-dropzone';
    setBtnIcoText(dropBtn, 'upload', 'Select JPG / PNG Image (Processed Locally)', 'lms-svg-ico--sm lms-svg-ico--indigo');
    dropBtn.addEventListener('click', () => fileIn.click());
    dropBtn.addEventListener('dragover', (ev) => { ev.preventDefault(); dropBtn.classList.add('is-dragover'); });
    dropBtn.addEventListener('dragleave', () => dropBtn.classList.remove('is-dragover'));
    dropBtn.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropBtn.classList.remove('is-dragover');
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) loadFileIntoResizer(f);
    });

    const rg = el('div', 'lms-grid-2');
    rg.append(presetSel, dropBtn);
    resCard.append(rg, fileIn);

    // Clean Specification Card shown until an image is loaded (no empty blank canvas box)
    const specCard = el('div', 'lms-v580-spec-card');
    specCard.id = 'lms-resizer-spec-card';

    const canvas = document.createElement('canvas');
    canvas.className = 'lms-v564-canvas-preview';
    canvas.width = 200;
    canvas.height = 230;
    canvas.hidden = true;

    const statusLine = el('div', 'lms-row__meta', '');
    statusLine.hidden = true;
    const dlLink = el('a', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(dlLink, 'upload', 'Download Resized JPG', 'lms-svg-ico--sm');
    dlLink.hidden = true;
    dlLink.download = 'csodisha-exam-photo.jpg';

    function syncPresetUI() {
      const p = getActivePreset();
      presetPills.querySelectorAll('.lms-strip-pill').forEach((n) => {
        n.classList.toggle('is-active', n.getAttribute('data-preset-id') === p.id);
      });
      specCard.replaceChildren();
      const sTop = el('div', 'lms-v580-spec-card__head');
      sTop.appendChild(icoLabel('image', p.label, 'lms-svg-ico--sm lms-svg-ico--indigo'));
      sTop.appendChild(el('span', 'lms-tag lms-tag--ok', '100% On-Device · Zero Upload'));
      specCard.append(sTop, el('div', 'lms-row__meta', p.spec));
    }

    let loadedImg = null;
    function drawResized() {
      syncPresetUI();
      if (!loadedImg) return;
      const p = getActivePreset();
      canvas.width = p.w;
      canvas.height = p.h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(loadedImg, 0, 0, canvas.width, canvas.height);
      let quality = 0.88;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length * 0.75 > p.maxKb * 1024 && quality > 0.2) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
      specCard.hidden = true;
      canvas.hidden = false;
      statusLine.hidden = false;
      statusLine.textContent = `Ready locally: ${p.label} · ${canvas.width}×${canvas.height} px · ~${kb} KB JPG (Zero server upload)`;
      dlLink.href = dataUrl;
      dlLink.download = `csodisha-${p.id}.jpg`;
      dlLink.hidden = false;
    }

    function loadFileIntoResizer(f) {
      if (!f || !/^image\//i.test(f.type || '')) {
        showUndoToast('Please choose a valid JPG, PNG, or WebP image file.');
        return;
      }
      const img = new Image();
      const objUrl = URL.createObjectURL(f);
      img.onload = () => { loadedImg = img; drawResized(); URL.revokeObjectURL(objUrl); };
      img.src = objUrl;
    }

    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (f) loadFileIntoResizer(f);
    });
    presetSel.addEventListener('change', drawResized);
    syncPresetUI();
    resCard.append(specCard, canvas, statusLine, dlLink);
    frag.appendChild(resCard);

    // 3. Deduplicated Companion Prep Utilities Quick Grid (6 distinct tools)
    renderUtilities(frag);
  }

  // -------------------------------------------------------------------------
  // v568 App-Grade Features: Active Focus Session Strip (#lms-focus-strip),
  // Universal Command Palette (#lms-cmd-palette) & Slide-Over Inspector (#lms-inspector-drawer)
  // -------------------------------------------------------------------------
  function startTaskFocusSession(task, durMins, cleanTitle) {
    const mins = Math.max(5, Math.min(60, Number(durMins || 25)));
    const taskId = String((task && task.id) || `focus_${Date.now().toString(36)}`);
    const title = String(cleanTitle || (task && task.title_en) || 'Focused Study Sprint');
    state.activeFocusSession = {
      taskId,
      title,
      minutes: mins,
      isCustom: Boolean(task && task.isCustom)
    };
    startPomodoroSprint(mins, title, false);
    renderCenter();
  }

  function dismissActiveFocusSession() {
    state.activeFocusSession = null;
    renderCenter();
  }

  function completeActiveFocusSession() {
    const sess = state.activeFocusSession;
    if (!sess) return;
    if (state.pomoTimerId) {
      clearInterval(state.pomoTimerId);
      state.pomoTimerId = null;
    }
    state.pomoRunning = false;
    const elapsedMins = Math.max(1, Math.round((sess.minutes * 60 - Math.max(0, state.pomoRemainingSec)) / 60) || sess.minutes);
    const loggedMins = Math.max(5, Math.min(sess.minutes, elapsedMins));
    logFocusMinutes(loggedMins);
    if (sess.isCustom) {
      state.customRoadmapGoals = (state.customRoadmapGoals || []).map((g) => (g.id === sess.taskId ? Object.assign({}, g, { done: true }) : g));
      savePocketDashboard();
    } else if (sess.taskId && !sess.taskId.startsWith('focus_')) {
      toggleRoadmapTask(sess.taskId, true);
    }
    state.activeFocusSession = null;
    state.pomoTaskLabel = '';
    state.pomoRemainingSec = state.pomoMinutes * 60;
    syncDocumentTitleWithPomo();
    renderPomodoro();
    renderCenter();
    showUndoToast(`Completed & logged ${loggedMins}m focus session!`);
  }

  function buildActiveFocusStrip() {
    const sess = state.activeFocusSession;
    if (!sess) return null;
    const strip = el('section', 'lms-v568-focus-strip');
    strip.id = 'lms-focus-strip';
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', 'Active Focus Session');

    const left = el('div', 'lms-v568-focus-left');
    left.appendChild(svgIcon('clock', 'lms-svg-ico--emerald'));
    const timerBadge = el('span', 'lms-v568-focus-timer', fmtMmSs(state.pomoRemainingSec));
    timerBadge.id = 'lms-focus-strip-timer';
    const titleEl = el('span', 'lms-v568-focus-title', sess.title);
    titleEl.title = sess.title;
    left.append(timerBadge, titleEl);

    const noteIn = el('input', 'lms-v568-focus-note');
    noteIn.type = 'text';
    noteIn.maxLength = 240;
    noteIn.placeholder = 'Quick scratchpad note (saved offline)…';
    noteIn.setAttribute('aria-label', 'Active focus session scratchpad note');
    noteIn.value = (state.focusScratchpadNotes && state.focusScratchpadNotes[sess.taskId]) || '';
    noteIn.addEventListener('input', () => {
      if (!state.focusScratchpadNotes || typeof state.focusScratchpadNotes !== 'object') state.focusScratchpadNotes = {};
      state.focusScratchpadNotes[sess.taskId] = noteIn.value;
      savePocketDashboard();
    });

    const acts = el('div', 'lms-v568-focus-acts');
    const doneBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
    setBtnIcoText(doneBtn, 'check', 'Complete & Log', 'lms-svg-ico--sm');
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', completeActiveFocusSession);

    const closeBtn = el('button', 'lms-v568-icon-mini');
    closeBtn.type = 'button';
    closeBtn.title = 'Dismiss focus bar';
    closeBtn.setAttribute('aria-label', 'Dismiss active focus strip');
    closeBtn.appendChild(svgIcon('x', 'lms-svg-ico--sm'));
    closeBtn.addEventListener('click', dismissActiveFocusSession);

    acts.append(doneBtn, closeBtn);
    strip.append(left, noteIn, acts);
    return strip;
  }

  // Universal Command Palette (#lms-cmd-palette)
  function fuzzyMatches(query, text) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const h = String(text || '').toLowerCase();
    if (h.includes(q)) return true;
    let qi = 0;
    for (let i = 0; i < h.length && qi < q.length; i++) {
      if (h[i] === q[qi]) qi += 1;
    }
    return qi === q.length;
  }

  function getCommandPaletteItems(query) {
    const groups = [];
    const quickActions = [
      { id: 'qa_sprint', group: 'Quick Actions', icon: 'play', title: 'Start 25m Focus Sprint', meta: 'Pin Focus Strip & start Pomodoro', run: () => startTaskFocusSession({ id: `focus_${Date.now().toString(36)}`, title_en: 'Deep Focus Sprint (25m)' }, 25, 'Deep Focus Sprint (25m)') },
      { id: 'qa_others', group: 'Quick Actions', icon: 'plus', title: 'Add Custom Course (+ Others)', meta: 'AI Course Discovery & Dossier Resolver', run: () => openPreferenceWizardModal(2) },
      { id: 'qa_dv', group: 'Quick Actions', icon: 'shield', title: 'Open DV Shield & Vault', meta: 'Odisha document checklist & NCL helper', run: () => setView('dv_shield') },
      { id: 'qa_ics', group: 'Quick Actions', icon: 'calendar', title: 'Export .ics Calendar', meta: 'Download exam dates & milestones', run: () => exportSmartCalendarIcs() },
      { id: 'qa_lang', group: 'Quick Actions', icon: 'globe', title: 'Switch Language (EN / ଓଡ଼ିଆ / हिन्दी)', meta: `Current: ${state.languageMode}`, run: () => {
        const order = ['bilingual', 'en', 'or', 'bilingual_hi', 'hi'];
        const next = order[(order.indexOf(state.languageMode) + 1) % order.length];
        switchLanguageMode(next);
      } },
      { id: 'qa_theme', group: 'Quick Actions', icon: 'sun', title: 'Toggle Dark Mode', meta: 'Switch Light / Dark Workspace Theme', run: () => toggleTheme() },
      { id: 'qa_cache', group: 'Quick Actions', icon: 'trash', title: 'Clear Local Cache & Sync D1', meta: 'Refresh Pocket Dashboard snapshot', run: () => clearLocalCacheAndSync() }
    ].filter((it) => fuzzyMatches(query, `${it.title} ${it.meta}`));
    if (quickActions.length) groups.push({ label: 'Quick Actions', items: quickActions });

    const { strict, near } = getActiveMatchedJobs();
    const drives = strict.concat(near)
      .filter((j) => fuzzyMatches(query, `${j.title_en} ${j.organisation} ${j.location_district}`))
      .slice(0, 6)
      .map((j) => ({
        id: `drv_${j.id || j.slug}`,
        group: 'Matched Drives',
        icon: 'target',
        title: j.title_en,
        meta: `${j.organisation}${j.last_date ? ' · Last Date: ' + j.last_date : ''}`,
        run: () => openInspectorDrawer({ kind: 'drive', drive: j, isClosed: false })
      }));
    if (drives.length) groups.push({ label: 'Matched Drives', items: drives });

    const dossier = getActiveTrackDossier();
    const sylItems = [];
    (dossier.syllabus_papers || []).forEach((pp) => {
      (pp.units || []).forEach((u) => {
        if (fuzzyMatches(query, `${u.title} ${pp.paper} ${(u.topics || []).join(' ')}`)) {
          sylItems.push({
            id: `syl_${u.key}`,
            group: 'Syllabus Units',
            icon: 'syllabus',
            title: u.title,
            meta: `${pp.paper} · ${u.weightage || 'Core'}`,
            run: () => openInspectorDrawer({ kind: 'syllabus', trackSlug: dossier.slug, paper: pp.paper, unit: u })
          });
        }
      });
    });
    if (sylItems.length) groups.push({ label: 'Syllabus Units', items: sylItems.slice(0, 6) });

    const refItems = [];
    (dossier.reference_books || []).forEach((b) => refItems.push({ title: b.title, author: b.author || 'Book', url: b.url || '/study-library/' }));
    (dossier.reference_websites || []).forEach((s) => refItems.push({ title: s.title, author: 'Official Portal', url: s.url || '/study-library/' }));
    (state.curatedReferences || []).forEach((r) => refItems.push({ title: r.title, author: r.author_or_channel || r.ref_type, url: r.url || '/study-library/' }));
    const filteredRefs = refItems
      .filter((r) => fuzzyMatches(query, `${r.title} ${r.author}`))
      .slice(0, 6)
      .map((r, idx) => ({
        id: `ref_${idx}_${r.title}`,
        group: 'Reference Point',
        icon: 'book',
        title: r.title,
        meta: r.author || r.url,
        run: () => openInspectorDrawer({ kind: 'reference', ref: r, shelfTitle: 'Reference Point' })
      }));
    if (filteredRefs.length) groups.push({ label: 'Reference Point', items: filteredRefs });

    return groups;
  }

  function closeCommandPalette() {
    state.cmdPaletteOpen = false;
    const host = document.getElementById('lms-cmd-palette');
    if (host) {
      host.hidden = true;
      host.replaceChildren();
    }
  }

  function renderCommandPalette() {
    const host = document.getElementById('lms-cmd-palette');
    if (!host) return;
    if (!state.cmdPaletteOpen) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const groups = getCommandPaletteItems(state.cmdQuery);
    const flat = [];
    groups.forEach((g) => g.items.forEach((it) => flat.push(it)));
    if (state.cmdIndex >= flat.length) state.cmdIndex = Math.max(0, flat.length - 1);

    let dialog = host.querySelector('.lms-v568-cmd-dialog');
    let input = host.querySelector('.lms-v568-cmd-input');
    let listBox = host.querySelector('.lms-v568-cmd-list');

    if (!dialog) {
      dialog = el('div', 'lms-v568-cmd-dialog');
      const head = el('div', 'lms-v568-cmd-head');
      head.appendChild(svgIcon('search', 'lms-svg-ico--sm'));
      input = el('input', 'lms-v568-cmd-input');
      input.type = 'search';
      input.placeholder = 'Jump to action, matched drive, syllabus unit, or reference…';
      input.setAttribute('aria-label', 'Filter commands and workspace items');
      input.value = state.cmdQuery || '';
      input.addEventListener('input', () => {
        state.cmdQuery = input.value;
        state.cmdIndex = 0;
        renderCommandPalette();
      });
      input.addEventListener('keydown', (ev) => {
        const curGroups = getCommandPaletteItems(state.cmdQuery);
        const curFlat = [];
        curGroups.forEach((g) => g.items.forEach((it) => curFlat.push(it)));
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (curFlat.length) {
            state.cmdIndex = (state.cmdIndex + 1) % curFlat.length;
            renderCommandPalette();
          }
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          if (curFlat.length) {
            state.cmdIndex = (state.cmdIndex - 1 + curFlat.length) % curFlat.length;
            renderCommandPalette();
          }
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          const chosen = curFlat[state.cmdIndex];
          if (chosen) {
            closeCommandPalette();
            chosen.run();
          }
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          closeCommandPalette();
        }
      });
      const escBtn = el('button', 'lms-v568-kbd', 'ESC');
      escBtn.type = 'button';
      escBtn.addEventListener('click', closeCommandPalette);
      head.append(input, escBtn);

      listBox = el('div', 'lms-v568-cmd-list');
      listBox.setAttribute('role', 'listbox');

      const foot = el('div', 'lms-v568-cmd-foot');
      foot.append(el('span', '', '↑↓ Navigate · ↵ Open · Esc Close'), el('span', '', 'CSOdisha Guidance Hub'));
      dialog.append(head, listBox, foot);
      host.replaceChildren(dialog);
      if (!host.dataset.cmdBound) {
        host.dataset.cmdBound = '1';
        host.addEventListener('click', (ev) => {
          if (ev.target === host) closeCommandPalette();
        });
      }
      setTimeout(() => { try { input.focus(); input.select(); } catch {} }, 0);
    }

    const frag = document.createDocumentFragment();
    if (!flat.length) {
      frag.appendChild(el('div', 'lms-empty', 'No matching actions, drives, syllabus units, or references.'));
    } else {
      let runIdx = 0;
      groups.forEach((g) => {
        frag.appendChild(el('div', 'lms-v568-cmd-group', g.label));
        g.items.forEach((it) => {
          const myIdx = runIdx;
          runIdx += 1;
          const btn = el('button', 'lms-v568-cmd-item' + (myIdx === state.cmdIndex ? ' is-selected' : ''));
          btn.type = 'button';
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', myIdx === state.cmdIndex ? 'true' : 'false');
          const lWrap = el('span', 'lms-v568-cmd-item-left');
          lWrap.append(svgIcon(it.icon, 'lms-svg-ico--sm'), el('span', 'lms-v568-cmd-item-title', it.title));
          btn.append(lWrap, el('span', 'lms-row__meta', it.meta || ''));
          btn.addEventListener('mouseenter', () => { state.cmdIndex = myIdx; });
          btn.addEventListener('click', () => {
            closeCommandPalette();
            it.run();
          });
          frag.appendChild(btn);
        });
      });
    }
    listBox.replaceChildren(frag);
  }

  function openCommandPalette(initialQuery) {
    closeInspectorDrawer();
    state.cmdPaletteOpen = true;
    state.cmdQuery = String(initialQuery || '');
    state.cmdIndex = 0;
    renderCommandPalette();
  }

  // Slide-Over Detail Inspector Drawer (#lms-inspector-drawer, 420px right slide-over, Esc + focus trap)
  function closeInspectorDrawer() {
    state.inspectorState = null;
    const drawer = document.getElementById('lms-inspector-drawer');
    const bd = document.getElementById('lms-inspector-backdrop');
    if (drawer) {
      drawer.hidden = true;
      drawer.replaceChildren();
    }
    if (bd) bd.hidden = true;
  }

  async function fetchInspectorDecode(cacheKey, payload) {
    if (!state.inspectorState || state.inspectorState.cacheKey !== cacheKey) return;
    if (state.decodedCache && state.decodedCache[cacheKey]) {
      state.inspectorState.decoded = state.decodedCache[cacheKey];
      state.inspectorState.loading = false;
      renderInspectorDrawer();
      return;
    }
    try {
      const r = await fetch('/api/candidate/ai-coach', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ action: 'decode_notice', language_mode: state.languageMode }, payload))
      });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && d.decoded) {
        state.decodedCache[cacheKey] = d.decoded;
        savePocketDashboard();
        if (state.inspectorState && state.inspectorState.cacheKey === cacheKey) {
          state.inspectorState.decoded = d.decoded;
          state.inspectorState.loading = false;
          renderInspectorDrawer();
          return;
        }
      }
    } catch {}
    const fallbackDec = {
      summary_en: `${payload.title || 'Selected Item'} — Verify official eligibility, age cut-offs, syllabus & closing date on the linked .gov.in portal.`,
      summary_or: `${payload.title || 'ସୂଚନା'} — ଦୟାକରି ଅଫିସିଆଲ୍ .gov.in ପୋର୍ଟାଲ୍ ରେ ସମ୍ପୂର୍ଣ୍ଣ ବିଜ୍ଞପ୍ତି ଯାଞ୍ଚ କରନ୍ତୁ।`,
      checklist: [
        'Verify Odisha/Central OTR profile & category certificate validity.',
        payload.feeWaiverHint || 'Check category fee exemption rules in official PDF.',
        'Save key exam & last dates to your Smart Calendar.'
      ]
    };
    if (state.inspectorState && state.inspectorState.cacheKey === cacheKey) {
      state.inspectorState.decoded = fallbackDec;
      state.inspectorState.loading = false;
      renderInspectorDrawer();
    }
  }

  function renderInspectorDrawer() {
    const drawer = document.getElementById('lms-inspector-drawer');
    const bd = document.getElementById('lms-inspector-backdrop');
    if (!drawer || !bd) return;
    const st = state.inspectorState;
    if (!st) {
      drawer.hidden = true;
      bd.hidden = true;
      return;
    }
    drawer.hidden = false;
    bd.hidden = false;
    if (!bd.dataset.inspBound) {
      bd.dataset.inspBound = '1';
      bd.addEventListener('click', closeInspectorDrawer);
    }

    const frag = document.createDocumentFragment();
    const head = el('div', 'lms-v568-inspector__head');
    const hLeft = el('div', 'lms-row__main');
    const kindLbl = st.kind === 'drive'
      ? 'Matched Drive Inspector'
      : (st.kind === 'syllabus'
        ? 'Syllabus Unit Inspector'
        : (st.kind === 'exam' ? 'Verified Exam Schedule Inspector' : 'Reference Point Inspector'));
    hLeft.appendChild(el('div', 'lms-row__meta', kindLbl));
    const titleStr = st.kind === 'drive'
      ? (st.drive && st.drive.title_en)
      : (st.kind === 'syllabus'
        ? (st.unit && st.unit.title)
        : (st.kind === 'exam' ? (st.exam && (st.exam.title_en || st.exam.title)) : (st.ref && st.ref.title)));
    hLeft.appendChild(el('h2', 'lms-sec-title', titleStr || 'Details'));

    const closeBtn = el('button', 'lms-v568-icon-mini');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close Detail Inspector');
    closeBtn.appendChild(svgIcon('x', 'lms-svg-ico--sm'));
    closeBtn.addEventListener('click', closeInspectorDrawer);
    head.append(hLeft, closeBtn);
    frag.appendChild(head);

    const body = el('div', 'lms-v568-inspector__body');

    if (st.kind === 'drive' && st.drive) {
      const j = st.drive;
      const metaSec = el('div', 'lms-v568-inspector__section');
      const vDomain = j.verifiedDomain || extractVerifiedGovDomain(j.apply_url || '');
      metaSec.appendChild(el('div', 'lms-row__meta', `${j.organisation || 'Odisha Govt'} · ${j.location_district || 'All Odisha'}`));
      if (j.last_date) metaSec.appendChild(el('div', 'lms-row__title lms-v564-tabular', `Last Date: ${j.last_date}`));
      const badgeRow = el('div', 'lms-inline-actions');
      if (st.isClosed) {
        badgeRow.appendChild(el('span', 'lms-tag lms-tag--muted', 'Closed'));
      } else {
        const rel = relativeDeadlineBadge(j.last_date);
        if (rel) badgeRow.appendChild(el('span', `lms-tag lms-tag--${rel.tone}`, rel.text));
        if (j.eligibility && j.eligibility.tag) badgeRow.appendChild(el('span', `lms-tag lms-tag--${j.eligibility.tone || 'ok'}`, j.eligibility.tag));
        if (j.districtTag) badgeRow.appendChild(el('span', 'lms-tag lms-tag--info', j.districtTag));
      }
      metaSec.appendChild(badgeRow);
      if (Array.isArray(j.whyMatched) && j.whyMatched.length) {
        const whyRow = el('div', 'lms-v567-why-row');
        j.whyMatched.forEach((w) => whyRow.appendChild(el('span', 'lms-v567-why-pill', w)));
        metaSec.appendChild(whyRow);
      }
      if (j.feeWaiverHint) {
        const fh = el('div', 'lms-v567-fee-hint');
        fh.appendChild(icoLabel('creditCard', j.feeWaiverHint, 'lms-svg-ico--sm'));
        metaSec.appendChild(fh);
      }
      const linkRow = el('div', 'lms-inline-actions');
      if (!st.isClosed && j.last_date) {
        const icsBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
        icsBtn.type = 'button';
        setBtnIcoText(icsBtn, 'calendar', 'Add Deadline (.ics)', 'lms-svg-ico--sm');
        icsBtn.addEventListener('click', () => exportSingleDriveIcs(j));
        linkRow.appendChild(icsBtn);
      }
      const dvShortcut = el('button', 'lms-btn lms-btn--sm');
      dvShortcut.type = 'button';
      setBtnIcoText(dvShortcut, 'shield', 'DV Shield Docs', 'lms-svg-ico--sm lms-svg-ico--emerald');
      dvShortcut.addEventListener('click', () => {
        closeInspectorDrawer();
        setView('dv_shield');
      });
      linkRow.appendChild(dvShortcut);
      if (j.href) {
        const detA = el('a', 'lms-btn lms-btn--sm');
        detA.href = j.href;
        setBtnIcoText(detA, 'external', 'Full Notice', 'lms-svg-ico--sm');
        linkRow.appendChild(detA);
      }
      if (!st.isClosed && j.apply_url) {
        const apA = el('a', 'lms-btn lms-btn--sm');
        apA.href = j.apply_url;
        apA.target = '_blank';
        apA.rel = 'noopener noreferrer';
        setBtnIcoText(apA, 'globe', vDomain ? `Official (${vDomain})` : 'Official Apply', 'lms-svg-ico--sm');
        linkRow.appendChild(apA);
      }
      metaSec.appendChild(linkRow);
      body.appendChild(metaSec);

      // v577 Structured Eligibility, Age Relaxation, Fee & Required DV Documents Breakdown
      const elig = computeDriveEligibilityDecode(j);
      const eligSec = el('div', 'lms-v568-inspector__section lms-v577-elig-box');
      const eH3 = el('strong', 'lms-row__title');
      eH3.appendChild(icoLabel('shield', 'Eligibility, Age Relaxation & DV Decode', 'lms-svg-ico--sm lms-svg-ico--emerald'));
      eligSec.appendChild(eH3);

      const eGrid = el('div', 'lms-v577-inspector-grid');
      [
        ['Age Relaxation Check', elig.ageStatus],
        ['Qualification Match', `Your profile: ${elig.qual} · Required: ${elig.qualReq}`],
        ['Application Fee', elig.feeText]
      ].forEach(([lbl, val]) => {
        const item = el('div', 'lms-v577-inspector-kv');
        item.append(el('div', 'lms-v577-inspector-kv__k', lbl), el('div', 'lms-v577-inspector-kv__v', val));
        eGrid.appendChild(item);
      });
      eligSec.appendChild(eGrid);

      const dvHead = el('div', 'lms-v577-inspector-kv__k', 'Required DV Documents Checklist');
      eligSec.appendChild(dvHead);
      const dvUl = el('ul', 'lms-v567-decode-list');
      elig.dvDocs.forEach((docTxt) => dvUl.appendChild(el('li', '', docTxt)));
      eligSec.appendChild(dvUl);
      body.appendChild(eligSec);

      // Bilingual AI Decoded Notice Section
      const decSec = el('div', 'lms-v568-inspector__section');
      const dHead = el('div', 'lms-sec-head');
      const dH3 = el('strong', 'lms-row__title');
      dH3.appendChild(icoLabel('sparkles', 'Bilingual AI Decoded Notice', 'lms-svg-ico--sm lms-svg-ico--indigo'));
      dHead.append(dH3, el('span', 'lms-v561-sgi-badge', SGI_BADGE_TEXT));
      decSec.appendChild(dHead);
      if (st.loading) {
        decSec.append(el('div', 'lms-skeleton lms-skeleton--line'), el('div', 'lms-skeleton lms-skeleton--line-sm'));
      } else if (st.decoded) {
        if (st.decoded.summary_en) decSec.appendChild(el('div', 'lms-v567-decode-p', st.decoded.summary_en));
        if (st.decoded.summary_or) decSec.appendChild(el('div', 'lms-v567-decode-alt', st.decoded.summary_or));
        const checks = Array.isArray(st.decoded.checklist) ? st.decoded.checklist : (Array.isArray(st.decoded.action_steps) ? st.decoded.action_steps : []);
        if (checks.length) {
          const ul = el('ul', 'lms-v567-decode-list');
          checks.slice(0, 5).forEach((c) => ul.appendChild(el('li', '', String(c))));
          decSec.appendChild(ul);
        }
      }
      body.appendChild(decSec);
    } else if (st.kind === 'syllabus' && st.unit) {
      const u = st.unit;
      const prog = getUnitProgress(st.trackSlug, u.key);
      const infoSec = el('div', 'lms-v568-inspector__section');
      infoSec.appendChild(el('div', 'lms-row__meta', `${st.paper || 'Syllabus Paper'} · ${u.weightage || 'Core Unit'}`));
      if (Array.isArray(u.topics) && u.topics.length) {
        const ul = el('ul', 'lms-v567-decode-list');
        u.topics.forEach((tp) => ul.appendChild(el('li', '', tp)));
        infoSec.appendChild(ul);
      }
      const stRow = el('div', 'lms-inline-actions');
      [['new', 'New'], ['in_progress', 'In Progress'], ['practised', 'Practised'], ['exam_ready', 'Exam-Ready']].forEach(([sk, sl]) => {
        const b = el('button', 'lms-strip-pill' + ((prog.status || 'new') === sk ? ' is-active' : ''), sl);
        b.type = 'button';
        b.addEventListener('click', () => {
          saveSyllabusPersonalNote(st.trackSlug, u.key, prog.personal_note || '');
          const rest = (state.syllabusProgress || []).filter((r) => !(r.unit_key === u.key && (!r.track_slug || r.track_slug === st.trackSlug)));
          state.syllabusProgress = [Object.assign({}, prog, { track_slug: st.trackSlug, unit_key: u.key, status: sk, next_review_at: sk === 'practised' ? addDaysIso(2) : (prog.next_review_at || ''), updated_at: new Date().toISOString() })].concat(rest);
          savePocketDashboard();
          renderCenter();
          renderInspectorDrawer();
        });
        stRow.appendChild(b);
      });
      infoSec.appendChild(stRow);
      body.appendChild(infoSec);

      const noteSec = el('div', 'lms-v568-inspector__section');
      noteSec.appendChild(el('strong', 'lms-row__title', 'Personal Revision & Formula Note'));
      const nForm = el('form', 'lms-form');
      const nArea = el('textarea', 'lms-input');
      nArea.rows = 4;
      nArea.maxLength = 500;
      nArea.value = prog.personal_note || '';
      nArea.placeholder = 'Jot key formulas, mnemonics, or mistake reminders for this unit…';
      const nSave = el('button', 'lms-btn lms-btn--primary lms-btn--sm', 'Save Unit Note');
      nSave.type = 'submit';
      nForm.append(nArea, nSave);
      nForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        saveSyllabusPersonalNote(st.trackSlug, u.key, nArea.value);
        renderCenter();
      });
      noteSec.appendChild(nForm);
      body.appendChild(noteSec);

      const d = getActiveTrackDossier();
      const linked = (d.reference_books || []).slice(0, 3);
      if (linked.length) {
        const refSec = el('div', 'lms-v568-inspector__section');
        refSec.appendChild(el('strong', 'lms-row__title', 'Linked Track References'));
        linked.forEach((b) => {
          const a = el('a', 'lms-row__meta', `${b.title}${b.author ? ' — ' + b.author : ''} ↗`);
          a.href = b.url || '/study-library/';
          if (/^https?:\/\//.test(a.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
          refSec.appendChild(a);
        });
        body.appendChild(refSec);
      }
    } else if (st.kind === 'reference' && st.ref) {
      const it = st.ref;
      const isPinned = (state.pinnedRefs || []).some((p) => (p.url || p.title) === (it.url || it.title));
      const rSec = el('div', 'lms-v568-inspector__section');
      rSec.appendChild(el('div', 'lms-row__meta', `${st.shelfTitle || 'Reference Point'} · ${it.author || 'Curated Source'}`));
      const rActs = el('div', 'lms-inline-actions');
      const openA = el('a', 'lms-btn lms-btn--primary lms-btn--sm', 'Open Resource ↗');
      openA.href = it.url || '/study-library/';
      if (/^https?:\/\//.test(openA.href)) { openA.target = '_blank'; openA.rel = 'noopener noreferrer'; }
      const pinB = el('button', 'lms-btn lms-btn--sm');
      setBtnIcoText(pinB, 'pin', isPinned ? 'Pinned' : 'Pin to Shelf', 'lms-svg-ico--sm');
      pinB.type = 'button';
      pinB.addEventListener('click', () => {
        togglePinReference({ title: it.title, author: it.author || '', url: it.url || '/study-library/', status: 'Queued' });
        renderInspectorDrawer();
      });
      rActs.append(openA, pinB);
      rSec.appendChild(rActs);
      body.appendChild(rSec);

      const decSec = el('div', 'lms-v568-inspector__section');
      const dH3 = el('strong', 'lms-row__title');
      dH3.appendChild(icoLabel('sparkles', 'Study Guide Summary', 'lms-svg-ico--sm lms-svg-ico--indigo'));
      decSec.append(dH3, el('span', 'lms-v561-sgi-badge', SGI_BADGE_TEXT));
      if (st.loading) {
        decSec.append(el('div', 'lms-skeleton lms-skeleton--line'), el('div', 'lms-skeleton lms-skeleton--line-sm'));
      } else if (st.decoded) {
        if (st.decoded.summary_en) decSec.appendChild(el('div', 'lms-v567-decode-p', st.decoded.summary_en));
        if (st.decoded.summary_or) decSec.appendChild(el('div', 'lms-v567-decode-alt', st.decoded.summary_or));
      }
      body.appendChild(decSec);
    } else if (st.kind === 'exam' && st.exam) {
      const ex = st.exam;
      const cleanBody = normalizeExamBodyName(ex.conducting_body, ex.title_en, ex.slug);
      const cleanStage = formatExamStageSlug(ex.stage);
      const exSec = el('div', 'lms-v568-inspector__section');
      exSec.appendChild(el('div', 'lms-row__meta', `${cleanBody} · ${cleanStage}`));
      exSec.appendChild(el('div', 'lms-row__title lms-v564-tabular', `Scheduled Date: ${ex.exam_event_date || 'Verify Official Schedule'}`));
      const bRow = el('div', 'lms-inline-actions');
      bRow.appendChild(el('span', 'lms-tag lms-tag--info', cleanStage));
      bRow.appendChild(el('span', 'lms-tag lms-tag--ok', ex.eligibilityTag || 'Verified'));
      exSec.appendChild(bRow);
      if (ex.summary_en) {
        exSec.appendChild(el('div', 'lms-row__meta', ex.summary_en));
      }
      const exActs = el('div', 'lms-inline-actions');
      const addCalBtn = el('button', 'lms-btn lms-btn--primary lms-btn--sm');
      setBtnIcoText(addCalBtn, 'calendar', 'Add to Calendar (.ics)', 'lms-svg-ico--sm');
      addCalBtn.type = 'button';
      addCalBtn.addEventListener('click', () => exportSingleExamIcs(ex));
      const openNoticeA = el('a', 'lms-btn lms-btn--sm', 'Open Official Notice ↗');
      openNoticeA.href = ex.href || '/exam-updates/';
      exActs.append(addCalBtn, openNoticeA);
      exSec.appendChild(exActs);
      body.appendChild(exSec);

      const sgiSec = el('div', 'lms-v568-inspector__section');
      sgiSec.appendChild(el('span', 'lms-v561-sgi-badge', SGI_BADGE_TEXT));
      sgiSec.appendChild(el('div', 'lms-row__meta', 'Always verify exact shift timings, reporting gates, and admit-card download links on the official commission portal before exam day.'));
      body.appendChild(sgiSec);
    }

    frag.appendChild(body);
    drawer.replaceChildren(frag);
    setTimeout(() => { try { closeBtn.focus(); } catch {} }, 0);
  }

  function openInspectorDrawer(payload) {
    closeCommandPalette();
    if (payload.kind === 'drive' && payload.drive) {
      const j = payload.drive;
      const cacheKey = `ins_drv_${j.id || j.slug || j.title_en}_${state.languageMode}`;
      state.inspectorState = Object.assign({}, payload, { cacheKey, loading: true, decoded: null });
      renderInspectorDrawer();
      fetchInspectorDecode(cacheKey, {
        item_type: 'job',
        item_id: String(j.id || j.slug || ''),
        title: j.title_en,
        organisation: j.organisation,
        last_date: j.last_date,
        feeWaiverHint: j.feeWaiverHint || '',
        meta: `${j.organisation || ''} · ${j.last_date || ''} · ${j.location_district || ''}`
      });
    } else if (payload.kind === 'reference' && payload.ref) {
      const it = payload.ref;
      const cacheKey = `ins_ref_${it.url || it.title}_${state.languageMode}`;
      state.inspectorState = Object.assign({}, payload, { cacheKey, loading: true, decoded: null });
      renderInspectorDrawer();
      fetchInspectorDecode(cacheKey, {
        item_type: 'study',
        item_id: '',
        title: it.title,
        meta: it.author || payload.shelfTitle || 'Reference Point'
      });
    } else {
      state.inspectorState = Object.assign({}, payload, { loading: false, decoded: null });
      renderInspectorDrawer();
    }
  }

  function renderCenter() {
    const center = document.getElementById('lms-center');
    if (!center) return;
    const frag = document.createDocumentFragment();
    const focusStrip = buildActiveFocusStrip();
    if (focusStrip) frag.appendChild(focusStrip);
    if (state.view === 'overview') renderOverview(frag);
    else if (state.view === 'dossier') renderDossier(frag);
    else if (state.view === 'syllabus') renderSyllabus(frag);
    else if (state.view === 'pyqs') renderPyqs(frag);
    else if (state.view === 'references') renderReferences(frag);
    else if (state.view === 'dv_shield') renderDvShield(frag);
    else if (state.view === 'drives') renderDrives(frag);
    else if (state.view === 'requests') renderRequests(frag);
    else if (state.view === 'utilities') renderPrepUtilities(frag);
    else if (state.view === 'courses') renderSyllabus(frag);
    else if (state.view === 'report') renderReport(frag);
    else if (state.view === 'notices') renderDrives(frag);
    else if (state.view === 'materials') renderReferences(frag);
    else if (state.view === 'community') renderCommunity(frag);
    else if (state.view === 'tests') renderPyqs(frag);
    else if (state.view === 'profile') renderProfile(frag);
    else if (state.view === 'account-settings') renderAccountSettings(frag);
    else if (state.view === 'settings') renderSettings(frag);
    center.replaceChildren(frag);
  }

  function setView(viewName) {
    state.view = viewName;
    document.querySelectorAll('[data-lms-view]').forEach((btn) => {
      const isAct = btn.getAttribute('data-lms-view') === viewName;
      btn.classList.toggle('is-active', isAct);
      if (isAct) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    closeDrawer();
    if (viewName === 'requests' && state.user && !state.requestsLoaded) {
      loadCandidateRequests();
    }
    updateBadges();
    renderCalendar();
    renderCenter();
  }

  function renderSearchDropdown(queryRaw) {
    const dd = document.getElementById('lms-search-dropdown');
    if (!dd) return;
    const q = String(queryRaw || '').trim().toLowerCase();
    if (!q) {
      dd.hidden = true;
      dd.replaceChildren();
      return;
    }
    const matches = [];
    // 1. Matched Drives
    const { strict, near } = getActiveMatchedJobs();
    strict.concat(near).forEach((j) => {
      if (`${j.title_en} ${j.organisation} ${j.location_district}`.toLowerCase().includes(q)) {
        matches.push({ group: 'Matched Drives', title: j.title_en, meta: `${j.organisation}${j.last_date ? ' · ' + j.last_date : ''}`, view: 'drives' });
      }
    });
    // 2. Syllabus Units
    getActiveSyllabusUnits().forEach((u) => {
      const hay = `${u.title} ${u.paper} ${(u.topics || []).join(' ')}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({ group: 'Syllabus Units', title: u.title, meta: `${u.paper} · ${u.weightage || ''}`, view: 'syllabus' });
      }
    });
    // 3. Reference Point (books, websites, curated references)
    const dossier = getActiveTrackDossier();
    const refPool = []
      .concat(Array.isArray(dossier.reference_books) ? dossier.reference_books : [])
      .concat(Array.isArray(dossier.reference_websites) ? dossier.reference_websites : [])
      .concat(Array.isArray(state.curatedReferences) ? state.curatedReferences : []);
    refPool.forEach((r) => {
      const title = r.title || r.label || '';
      const meta = r.author || r.category || r.url || '';
      if (`${title} ${meta}`.toLowerCase().includes(q)) {
        matches.push({ group: 'Reference Point', title, meta, view: 'references' });
      }
    });

    const frag = document.createDocumentFragment();
    if (!matches.length) {
      frag.appendChild(el('div', 'lms-search-dd-empty', `No drives, syllabus units, or references matching "${queryRaw.trim()}".`));
    } else {
      matches.slice(0, 8).forEach((m) => {
        const item = el('button', 'lms-search-dd-item');
        item.type = 'button';
        item.setAttribute('role', 'option');
        const main = el('span', 'lms-row__main');
        main.appendChild(el('span', 'lms-row__title', m.title));
        if (m.meta) main.appendChild(el('span', 'lms-row__meta', m.meta));
        item.append(main, el('span', 'lms-tag lms-tag--info', m.group));
        item.addEventListener('click', () => {
          dd.hidden = true;
          setView(m.view);
        });
        frag.appendChild(item);
      });
    }
    dd.replaceChildren(frag);
    dd.hidden = false;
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
    const nextMode = state.languageMode === 'or' ? 'bilingual' : (state.languageMode === 'bilingual' ? 'en' : 'or');
    switchLanguageMode(nextMode);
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
          try {
            const [cRes, pFeedRes] = await Promise.all([
              fetch('/api/candidate/compliance-state', { credentials: 'include' }),
              fetch('/api/candidate/lms-feed', { credentials: 'include' })
            ]);
            if (cRes.ok) state.compliance = await cRes.json();
            if (pFeedRes.ok) {
              const pFeed = await pFeedRes.json();
              applyPersonalizedFeedPayload(pFeed);
              flushOfflineQueue();
            }
          } catch {}
          renderAllSurfaces();
          // v561: Auto-open 3-step Preference Wizard after registration, login, or Google OAuth (?auth=google_ok) when onboarding_completed === 0
          try {
            const sp = new URLSearchParams(window.location.search);
            const isGoogleAuthOk = sp.get('auth') === 'google_ok';
            const skippedSession = sessionStorage.getItem('cso_v561_wizard_skipped') === '1';
            if (!state.wizardPrompted && state.onboardingCompleted === 0 && (isGoogleAuthOk || !skippedSession)) {
              state.wizardPrompted = true;
              openPreferenceWizardModal();
            }
          } catch {}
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
              state.tests = sanitizeMockTests(tsts.map((x) => ({
                id: x.id,
                title: String((state.lang === 'or' && x.title_or) ? x.title_or : (x.title || '')).trim(),
                date: addDaysIso(3),
                duration: normalizeMockDuration(x.duration_marks, x.duration_minutes),
                duration_minutes: Number(x.duration_minutes || 30),
                negative_marking: Number(x.negative_marking ?? 0.25),
                pass_percent: Number(x.pass_percent || 40),
                questions: Array.isArray(x.questions) ? x.questions : [],
                exam_track: String(x.exam_track || 'General'),
                status: 'Ready',
                href: x.url || '/study-library/'
              })));
            }
          }
          state.d1Hydrated = true;
          renderAllSurfaces();
        }
      }
    } catch {}
    if (!state.d1Hydrated) {
      state.d1Hydrated = true;
      renderAllSurfaces();
    }
    try { ensureAutoSyllabusForPreferences({ forceAi: false, silent: true, syncRoadmap: false }); } catch {}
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
        switchLanguageMode(code === 'or' ? 'or' : 'en');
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
    const searchDd = document.getElementById('lms-search-dropdown');
    const topbarCmdBtn = document.getElementById('lms-topbar-cmd-btn');
    if (topbarCmdBtn) {
      topbarCmdBtn.addEventListener('click', () => {
        openCommandPalette(searchInput ? searchInput.value.trim() : '');
      });
    }
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.search = searchInput.value.trim().toLowerCase();
        renderSearchDropdown(searchInput.value);
        renderRightRailExtras();
        renderCenter();
      });
      searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim()) renderSearchDropdown(searchInput.value);
      });
      searchInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && searchDd) {
          searchDd.hidden = true;
          searchInput.blur();
        }
      });
      document.addEventListener('click', (ev) => {
        if (searchDd && !searchDd.hidden && !searchDd.contains(ev.target) && ev.target !== searchInput) {
          searchDd.hidden = true;
        }
      });
    }

    // Mobile Bottom Bar 'More' button opens Left Dock drawer
    const mbMore = document.getElementById('lms-mobile-bar-more');
    if (mbMore) mbMore.addEventListener('click', openDrawer);

    // Keyboard shortcuts: Ctrl+K/Cmd+K & '/' open Universal Command Palette; Esc closes overlays; Focus Trap in Inspector; '1'-'9' switch Left-Dock views
    const DOCK_VIEW_KEYS = ['overview', 'dossier', 'syllabus', 'pyqs', 'references', 'drives', 'dv_shield', 'requests', 'utilities'];
    document.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && String(ev.key || '').toLowerCase() === 'k') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (state.cmdPaletteOpen) closeCommandPalette();
        else openCommandPalette('');
        return;
      }
      if (ev.key === 'Escape') {
        if (state.fsViewerOpen) { ev.preventDefault(); closeSyllabusFullScreenViewer(); return; }
        if (state.cmdPaletteOpen) { ev.preventDefault(); closeCommandPalette(); return; }
        if (state.inspectorState) { ev.preventDefault(); closeInspectorDrawer(); return; }
      }
      if (ev.key === 'Tab' && state.inspectorState) {
        const drawer = document.getElementById('lms-inspector-drawer');
        if (drawer && !drawer.hidden) {
          const focusables = drawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
          if (focusables.length) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); return; }
            if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); return; }
          }
        }
      }
      const target = ev.target;
      const isEditable = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (isEditable || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === '/') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        openCommandPalette('');
        return;
      }
      if (/^[1-9]$/.test(ev.key)) {
        const idx = Number(ev.key) - 1;
        if (DOCK_VIEW_KEYS[idx]) {
          ev.preventDefault();
          setView(DOCK_VIEW_KEYS[idx]);
        }
      }
    }, true);

    // Collapsible Left Sidebar (full hide OR 64px compact icon rail) & Right Rail (v504 + v566)
    const shell = document.getElementById('lms-shell');
    const leftBtn = document.getElementById('lms-left-toggle');
    const rightBtn = document.getElementById('lms-right-toggle');
    const railCollapseBtn = document.getElementById('lms-rail-collapse');
    const layout = safeGetJson(STORAGE_LAYOUT, { leftHidden: false, rightHidden: false, railCompact: false });
    function applyLayout() {
      if (!shell) return;
      shell.classList.toggle('c503-shell--left-hidden', Boolean(layout.leftHidden));
      shell.classList.toggle('c503-shell--right-hidden', Boolean(layout.rightHidden));
      shell.classList.toggle('c503-shell--rail-compact', Boolean(layout.railCompact));
      if (leftBtn) leftBtn.setAttribute('aria-expanded', String(!layout.leftHidden));
      if (rightBtn) rightBtn.setAttribute('aria-expanded', String(!layout.rightHidden));
      if (railCollapseBtn) railCollapseBtn.setAttribute('aria-pressed', String(Boolean(layout.railCompact)));
      safeSetJson(STORAGE_LAYOUT, layout);
    }
    if (leftBtn) leftBtn.addEventListener('click', () => { layout.leftHidden = !layout.leftHidden; applyLayout(); });
    if (rightBtn) rightBtn.addEventListener('click', () => { layout.rightHidden = !layout.rightHidden; applyLayout(); });
    if (railCollapseBtn) railCollapseBtn.addEventListener('click', () => { layout.railCompact = !layout.railCompact; applyLayout(); });
    applyLayout();

    // Close Active Track preset dropdown & Quick-Edit popover on outside click
    document.addEventListener('click', () => {
      if (state.presetMenuOpen) {
        state.presetMenuOpen = false;
        document.querySelectorAll('.lms-v566-track-menu').forEach((m) => { m.hidden = true; });
      }
      if (state.quickEditOpen) {
        state.quickEditOpen = false;
        document.querySelectorAll('.lms-v567-quick-edit-pop').forEach((m) => { m.hidden = true; });
      }
    });

    if (window.location.hash === '#account-settings') {
      state.view = 'account-settings';
    }
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#account-settings') setView('account-settings');
    });

    // Rural Odisha Offline Pocket Dashboard: auto-sync D1 queue when connectivity restores
    window.addEventListener('online', () => {
      state.isOffline = false;
      flushOfflineQueue();
      renderCenter();
    });
    window.addEventListener('offline', () => {
      state.isOffline = true;
      savePocketDashboard();
      renderCenter();
    });
  }

  function init() {
    initTheme();
    hydratePocketDashboard();
    bindEvents();
    renderAllSurfaces();
    hydrateLiveD1();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * v466 canonical 8-item navigation + thumb-first mobile bottom bar + Ask CSOdisha shortcuts.
 * CSP-safe: DOM APIs only (createElement / createElementNS / textContent), no innerHTML, no inline style.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var ICONS = {
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    jobs: 'M3 7h18v13H3zM9 7V4h6v3M3 13h18',
    exams: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM9 15l2 2 4-4',
    careers: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
    schemes: 'M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-7 10 7',
    library: 'M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z',
    tools: 'M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
    community: 'M16 11a3 3 0 100-6 3 3 0 000 6zM8 12a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 20c0-2 2-4 5-4s3 1 3 4',
    about: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 11v6M12 7.5v.01',
    ask: 'M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12zM9.5 10a2.5 2.5 0 114 2c-.8.5-1.5 1-1.5 2M12 17v.01',
    menu: 'M4 6h16M4 12h16M4 18h16'
  };

  function icon(name) {
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('class', 'cso-v466-ico');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', ICONS[name] || ICONS.home);
    s.appendChild(p);
    return s;
  }

  var NAV = [
    { key: 'home', full: 'Home', short: 'Home', or: 'ମୂଳପୃଷ୍ଠା', href: '/', icon: 'home' },
    { key: 'jobs', full: 'Jobs', short: 'Jobs', or: 'ଚାକିରି', href: '/jobs/', icon: 'jobs', menu: [
      ['💼 All Jobs', '/jobs/'], ['🎓 Teaching Jobs', '/jobs/teaching/'], ['🏛️ Odisha Govt Jobs', '/jobs/odisha-govt/'],
      ['🇮🇳 Central Govt Jobs', '/jobs/central-govt/'], ['📍 District Walk-ins', '/jobs/district-walkin/'],
      ['🏢 Private Jobs', '/jobs/private/'], ['🛠️ Apprenticeships', '/jobs/apprenticeships/']] },
    { key: 'utilities', full: 'Utilities', short: 'Tools', or: 'ଉପକରଣ', href: '/utilities/', icon: 'tools', menu: [
      ['🛠️ All Citizen & Exam Utilities', '/utilities/'],
      ['__SUB__', '🗺️ Odisha Geography, Blocks & PIN', [
        ['🗺️ 30-District & 314-Block Atlas', '/utilities/odisha-atlas'],
        ['📮 Odisha PIN Code Finder', '/utilities/pincode-finder'],
        ['📐 Odisha Land Unit Converter', '/utilities/odisha-land-converter']
      ]],
      ['__SUB__', '🖼️ Photo, PDF, Media & Resume Studio', [
        ['🖼️ Exam Photo & Signature Resizer', '/utilities/photo-resizer'],
        ['🪪 Passport Photo Print Sheet', '/utilities/passport-photo-sheet'],
        ['📄 PDF Compressor, Split & Merge', '/utilities/pdf-compressor'],
        ['📑 Images to A4 PDF Maker', '/utilities/images-to-pdf'],
        ['🔄 Image Format & DPI Converter', '/utilities/media-converter'],
        ['📷 Document & Certificate Scanner', '/utilities/document-scanner'],
        ['📝 Odisha Resume & Biodata Maker', '/utilities/resume-maker']
      ]],
      ['__SUB__', '🧮 Age, Marks, CGPA & Pay Calculators', [
        ['🎂 Age-on-Cutoff Calculator', '/utilities/age-calculator'],
        ['🎯 Negative Marking Simulator', '/utilities/negative-marking-calculator'],
        ['🎓 CGPA to Percentage Converter', '/utilities/cgpa-percentage-converter'],
        ['💰 Odisha ORSP Salary Calculator', '/utilities/odisha-salary-calculator'],
        ['🏃 Police / Forest PET Checker', '/utilities/pet-physical-checker'],
        ['⌨️ Odia Phonetic Typing & Counter', '/utilities/odia-typing-counter'],
        ['⚡ Odisha Bill & Solar Calculator', '/utilities/electricity-solar-calculator']
      ]],
      ['__SUB__', '🏛️ Odisha .gov.in Portals & DBT Helper', [
        ['🏛️ Verified .gov.in Portals Directory', '/utilities/govt-portals'],
        ['📜 e-District Certificate Helper', '/utilities/edistrict-certificate-helper'],
        ['🏦 DBT, NPCI & IFSC Lookup', '/utilities/dbt-ifsc-lookup'],
        ['🆔 APAAR / ABC ID & DigiLocker Guide', '/utilities/apaar-abc-id-helper']
      ]],
      ['📅 Odisha Holiday & Exam Calendar (2026–27)', '/utilities/calendar'],
      ['__SUB__', '☎️ Odisha Helplines & Citizen Checklists', [
        ['☎️ Odisha Emergency & Citizen Helplines', '/utilities/helplines'],
        ['✅ OPSC / OSSC / OSSSC OTR Checklist', '/utilities/otr-document-checklist']
      ]]
    ] },
    { key: 'careers', full: 'Careers', short: 'Careers', or: 'କ୍ୟାରିୟର', href: '/careers/', icon: 'careers', menu: [
      ['__HEAD__', 'Explore & Formats'],
      ['🧭 Career by Qualification — What Can I Be?', '/careers/by-qualification/'],
      ['✨ All Career Insights', '/careers/'],
      ['📈 Career Updates & Trends', '/careers/?format=update'],
      ['📖 Lifelong Guides & Essays', '/careers/?format=guide'],
      ['__HEAD__', 'Pursuit & Growth Pillars'],
      ['🔍 Self-Discovery & Direction', '/careers/?pillar=discovery'],
      ['🛠️ Skills, Tech & Creative Craft', '/careers/?pillar=skills-craft'],
      ['🎓 Higher Studies & Research', '/careers/?pillar=higher-studies'],
      ['🚀 Entrepreneurship & Freelancing', '/careers/?pillar=entrepreneurship'],
      ['🏛️ Public Service & Social Impact', '/careers/?pillar=public-impact'],
      ['🌱 Professional Growth & Life Skills', '/careers/?pillar=growth']] },
    { key: 'schemes', full: 'Schemes & Benefits', short: 'Schemes', or: 'ଯୋଜନା ଓ ସୁବିଧା', href: '/schemes/', icon: 'schemes', menu: [
      ['__HEAD__', 'By Welfare Domain'],
      ['🏛️ All Schemes & Benefits', '/schemes/'],
      ['👩 Women, Child & Social Welfare', '/schemes/?domain=women-welfare'],
      ['🎓 Education & Scholarships', '/schemes/?domain=education-scholarships'],
      ['🌾 Agriculture & Farmers', '/schemes/?domain=agriculture-livelihoods'],
      ['🏥 Health, Housing & Protection', '/schemes/?domain=health-housing-protection'],
      ['🚀 Skill, Startup & MSME', '/schemes/?domain=skill-startup-msme'],
      ['🪪 Citizen Services & e-District', '/schemes/?domain=citizen-services'],
      ['🇮🇳 Central & National Schemes', '/schemes/?domain=central-govt'],
      ['__DIV__', ''],
      ['__HEAD__', 'Interactive Finders'],
      ['✅ Check Scheme Eligibility', '/schemes/eligibility-checker/'],
      ['🎓 Odisha Scholarship Finder (AY 2026–27)', '/schemes/scholarship-finder/']] },
    { key: 'study-library', full: 'Study Library', short: 'Library', or: 'ଅଧ୍ୟୟନ ପାଠାଗାର', href: '/study-library/', icon: 'library', menu: [
      ['__HEAD__', 'Study Pillars & School Desk'],
      ['📚 All Study Resources', '/study-library/'],
      ['🏫 CSO School Desk (Nursery–12)', '/study-library/school/'],
      ['📝 Subject-Wise Notes', '/study-library/notes/'],
      ['🌍 General Knowledge (GK)', '/study-library/gk/'],
      ['🗞️ Current Affairs (PDFs)', '/study-library/current-affairs/'],
      ['📋 Exam Syllabus & Pattern', '/study-library/syllabus/'],
      ['🗂️ Previous Year Papers (PYQs)', '/study-library/pyqs/'],
      ['__DIV__', ''],
      ['__HEAD__', 'Community Contribution'],
      ['🤝 CSO Vidya Daan — Share & Request Notes', '/study-library/share/']] },
    { key: 'exam-updates', full: 'Exam Updates', short: 'Exams', or: 'ପରୀକ୍ଷା ସୂଚନା', href: '/exam-updates/', icon: 'exams', menu: [
      ['📝 All Exam Updates', '/exam-updates/'], ['📅 Exam Dates', '/exam-updates/exam-dates/'],
      ['🪪 Admit Cards', '/exam-updates/admit-cards/'], ['🔑 Answer Keys', '/exam-updates/answer-keys/'],
      ['🏆 Results', '/exam-updates/results/']] },
    { key: 'community', full: 'Community', short: 'Community', or: 'ସମୁଦାୟ', href: '/community/', icon: 'community', menu: [
      ['💬 Community Hub & Aspirant Forum', '/community/'],
      ['🤝 Join Community & Alert Channels', '/community/join'],
      ['❓ Ask a Doubt / Exam Q&A', '/community/ask-doubt'],
      ['📊 Exam Reviews & Shift Analysis', '/community/exam-reviews'],
      ['🏆 Success Stories & Topper Notes', '/community/success-stories'],
      ['🚩 Report a Correction / Dead Link', '/community/report-correction'],
      ['📢 Official Channels Directory', '/community/channels']] },
    { key: 'about', full: 'About', short: 'About', or: 'ଆମ ବିଷୟରେ', href: '/about/', icon: 'about', menu: [
      ['🏛️ About Common Sense Odisha', '/about/'],
      ['✅ Editorial Policy & Fact-Checking', '/about/editorial-policy'],
      ['🛡️ Official Sources & Anti-Scam Disclaimer', '/about/disclaimer'],
      ['🔒 Privacy, DPDP & Browser Storage Policy', '/about/privacy-policy'],
      ['📄 Terms of Use & Intermediary Rules', '/about/terms'],
      ['✉️ Contact & Grievance Officer Desk', '/about/contact'],
      ['🤝 Advertise & Institutional Partnerships', '/about/advertise']] }
  ];

  function activeKey() {
    var p = location.pathname;
    if (p === '/' || p === '/index.html') return 'home';
    if (/^\/(jobs|jobs-careers)(\/|$)/.test(p)) return 'jobs';
    if (/^\/exam-updates(\/|$)/.test(p)) return 'exam-updates';
    if (/^\/careers(\/|$)/.test(p)) return 'careers';
    if (/^\/schemes(\/|$)/.test(p)) return 'schemes';
    if (/^\/study-library(\/|$)/.test(p)) return 'study-library';
    if (/^\/utilities(\/|$)/.test(p)) return 'utilities';
    if (/^\/community(\/|$)/.test(p)) return 'community';
    if (/^\/about(\/|$)/.test(p)) return 'about';
    return '';
  }

  function isOdia() {
    if (document.documentElement.getAttribute('lang') === 'or') return true;
    try {
      var l = localStorage.getItem('cso_lang') || localStorage.getItem('cso_lang_pref') || '';
      if (l === 'or') return true;
    } catch (_) {}
    return false;
  }

  function syncOdiaLineHeight() {
    var or = isOdia();
    if (document.body) document.body.classList.toggle('cso-lang-or', or);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function buildDesktop(container) {
    var act = activeKey();
    var or = isOdia();
    container.replaceChildren();
    container.classList.add('cso-v466-nav');
    container.setAttribute('data-cso-nav', 'v466');
    NAV.forEach(function (it) {
      var li = el('div', 'cso-v466-item' + (it.key === act ? ' is-active' : ''));
      li.setAttribute('data-nav-key', it.key);
      var a = el('a', 'cso-v466-link');
      a.href = it.href;
      if (it.key === act) a.setAttribute('aria-current', 'page');
      a.appendChild(icon(it.icon));
      a.appendChild(el('span', 'cso-n-full', or ? it.or : it.full));
      a.appendChild(el('span', 'cso-n-short', or ? it.or : it.short));
      if (it.menu) {
        a.appendChild(el('span', 'cso-v466-caret', '▾'));
        a.setAttribute('aria-haspopup', 'true');
      }
      li.appendChild(a);
      if (it.menu) {
        var menu = el('div', 'cso-v466-menu' + ((it.key === 'careers' || it.key === 'schemes' || it.key === 'study-library') ? ' cso-v466-menu--grouped' : (it.key === 'utilities' ? ' cso-v466-menu--flyout' : ((it.key === 'community' || it.key === 'about') ? ' cso-v466-menu--right' : ''))));
        menu.setAttribute('role', 'menu');
        it.menu.forEach(function (m) {
          if (m[0] === '__DIV__') { var d = el('div', 'cso-v466-menu-divider'); d.setAttribute('role', 'separator'); menu.appendChild(d); return; }
          if (m[0] === '__HEAD__') { menu.appendChild(el('div', 'cso-v466-menu-sec', m[1])); return; }
          if (m[0] === '__SUB__') {
            var sw = el('div', 'cso-v466-subwrap');
            var sb = el('button', 'cso-v466-subbtn'); sb.type = 'button';
            sb.setAttribute('aria-haspopup', 'true'); sb.setAttribute('aria-expanded', 'false');
            sb.appendChild(el('span', '', m[1]));
            sb.appendChild(el('span', 'cso-v466-fly', '▸'));
            var sm = el('div', 'cso-v466-submenu'); sm.setAttribute('role', 'menu');
            (m[2] || []).forEach(function (subIt) {
              var sa = el('a', '', subIt[0]); sa.href = subIt[1]; sa.setAttribute('role', 'menuitem'); sm.appendChild(sa);
            });
            sb.setAttribute('data-cso-subbtn-bound', '1');
            sb.addEventListener('click', function (ev) {
              ev.preventDefault(); ev.stopPropagation();
              var open = sw.classList.toggle('is-open');
              sb.setAttribute('aria-expanded', open ? 'true' : 'false');
              if (open) checkFlyoutBoundary(sw);
            });
            sw.append(sb, sm);
            menu.appendChild(sw);
            return;
          }
          var l = el('a', '', m[0]); l.href = m[1]; l.setAttribute('role', 'menuitem'); menu.appendChild(l);
        });
        li.appendChild(menu);
        li.addEventListener('keydown', function (e) { if (e.key === 'Escape') { li.classList.remove('is-open'); a.focus(); } });
        a.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); li.classList.add('is-open'); var f = menu.querySelector('a'); if (f) f.focus(); } });
      }
      container.appendChild(li);
    });
    bindFlyoutGuards(container);
  }

  function checkFlyoutBoundary(subwrap) {
    if (!subwrap || typeof window === 'undefined') return;
    var submenu = subwrap.querySelector(':scope > .cso-v466-submenu');
    if (!submenu) return;
    subwrap.classList.remove('cso-flyout--flip-left');
    subwrap.removeAttribute('data-flyout-flip');
    submenu.classList.remove('cso-flyout--flip-left');
    submenu.removeAttribute('data-flyout-flip');
    var flyoutRect = submenu.getBoundingClientRect();
    var rightEdge = flyoutRect.width > 0 ? flyoutRect.right : (subwrap.getBoundingClientRect().right + 288);
    if (rightEdge > window.innerWidth - 16) {
      subwrap.classList.add('cso-flyout--flip-left');
      subwrap.setAttribute('data-flyout-flip', 'left');
      submenu.classList.add('cso-flyout--flip-left');
      submenu.setAttribute('data-flyout-flip', 'left');
    }
  }

  function bindFlyoutGuards(container) {
    if (!container) return;
    var wraps = container.querySelectorAll('.cso-v466-subwrap');
    wraps.forEach(function (sw) {
      if (sw.getAttribute('data-cso-fly-bound') === '1') return;
      sw.setAttribute('data-cso-fly-bound', '1');
      var trigger = function () { checkFlyoutBoundary(sw); };
      sw.addEventListener('mouseenter', trigger);
      sw.addEventListener('focusin', trigger);
      var sb = sw.querySelector(':scope > .cso-v466-subbtn');
      if (sb && sb.getAttribute('data-cso-subbtn-bound') !== '1') {
        sb.setAttribute('data-cso-subbtn-bound', '1');
        sb.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          var open = sw.classList.toggle('is-open');
          sb.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (open) checkFlyoutBoundary(sw);
        });
      }
    });
  }

  function focusAsk() {
    var input = document.getElementById('csoAskSearchInput') || document.getElementById('cso-ask-input') || document.querySelector('input[type="search"]');
    if (input) { input.focus(); if (input.scrollIntoView) input.scrollIntoView({ block: 'center', behavior: 'auto' }); input.select(); return true; }
    return false;
  }

  function buildMobile() {
    if (document.getElementById('cso-v466-bottombar')) return;
    var act = activeKey();
    var or = isOdia();
    var scrim = el('div', 'cso-v466-scrim'); scrim.id = 'cso-v466-scrim';
    var drawer = el('aside', 'cso-v466-drawer'); drawer.id = 'cso-v466-drawer';
    drawer.setAttribute('aria-label', 'Site menu');
    var dHead = el('div', 'cso-drawer-sticky-head');
    dHead.appendChild(el('span', 'cso-drawer-brand', 'Common Sense Odisha'));
    var dClose = el('button', 'cso-drawer-close-btn', '✕');
    dClose.type = 'button';
    dClose.setAttribute('aria-label', 'Close Navigation Menu');
    dClose.addEventListener('click', function () {
      drawer.classList.remove('is-open');
      scrim.classList.remove('is-open');
      var mt = document.getElementById('cso-header-menu-toggle') || document.getElementById('cso-menu-toggle');
      if (mt) mt.setAttribute('aria-expanded', 'false');
    });
    dHead.appendChild(dClose);
    drawer.appendChild(dHead);
    NAV.forEach(function (it) {
      var acc = el('div', 'cso-v466-acc' + (it.key === act ? ' is-active' : ''));
      if (it.menu) {
        var btn = el('button', 'cso-v466-acc-btn' + (it.key === act ? ' is-active' : ''));
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        if (it.key === act) btn.setAttribute('aria-current', 'page');
        btn.appendChild(el('span', '', or ? it.or : it.full));
        btn.appendChild(el('span', 'cso-v466-caret', '▾'));
        var panel = el('div', 'cso-v466-acc-panel');
        var all = el('a', '', '→ ' + it.full); all.href = it.href; panel.appendChild(all);
        it.menu.forEach(function (m) {
          if (m[0] === '__DIV__') { var d = el('div', 'cso-v466-menu-divider'); d.setAttribute('role', 'separator'); panel.appendChild(d); return; }
          if (m[0] === '__HEAD__') { panel.appendChild(el('div', 'cso-v466-menu-sec', m[1])); return; }
          if (m[0] === '__SUB__') {
            var mb = el('button', 'cso-v466-mob-subbtn'); mb.type = 'button'; mb.setAttribute('aria-expanded', 'false');
            mb.appendChild(el('span', '', m[1]));
            mb.appendChild(el('span', 'cso-v466-fly', '▸'));
            var mp = el('div', 'cso-v466-mob-sub');
            (m[2] || []).forEach(function (subIt) { var sa = el('a', '', subIt[0]); sa.href = subIt[1]; mp.appendChild(sa); });
            mb.addEventListener('click', function () { var o = mp.classList.toggle('is-open'); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); });
            panel.append(mb, mp);
            return;
          }
          var l = el('a', '', m[0]); l.href = m[1]; panel.appendChild(l);
        });
        btn.addEventListener('click', function () { var o = acc.classList.toggle('is-open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
        acc.appendChild(btn); acc.appendChild(panel);
      } else {
        var a = el('a', 'cso-v466-acc-btn', or ? it.or : it.full); a.href = it.href; acc.appendChild(a);
      }
      drawer.appendChild(acc);
    });

    var bar = el('nav', 'cso-v466-bottombar'); bar.id = 'cso-v466-bottombar';
    bar.setAttribute('aria-label', 'Quick navigation');
    function tab(label, ico, href, key) {
      var n = href ? el('a', 'cso-v466-tab' + (key === act ? ' is-active' : '')) : el('button', 'cso-v466-tab');
      if (href) n.href = href; else n.type = 'button';
      n.appendChild(icon(ico)); n.appendChild(el('span', '', label));
      return n;
    }
    var home = tab('Home', 'home', '/', 'home');
    var jobs = tab('Jobs', 'jobs', '/jobs/', 'jobs');
    var ask = tab('Ask', 'ask'); ask.setAttribute('aria-label', 'Ask CSOdisha');
    var tools = tab('Tools', 'tools', '/utilities/', 'utilities');
    var menu = tab('Menu', 'menu'); menu.setAttribute('aria-controls', 'cso-v466-drawer'); menu.setAttribute('aria-expanded', 'false');
    [home, jobs, ask, tools, menu].forEach(function (t) { bar.appendChild(t); });

    function setDrawer(open) {
      drawer.classList.toggle('is-open', open);
      scrim.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    menu.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
    scrim.addEventListener('click', function () { setDrawer(false); });
    ask.addEventListener('click', function () { setDrawer(false); focusAsk(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });

    document.body.appendChild(scrim);
    document.body.appendChild(drawer);
    document.body.appendChild(bar);
  }

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      var editable = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      var isCmdK = (e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k';
      var isSlash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !editable;
      if (!isCmdK && !isSlash) return;
      if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches && isSlash) return;
      if (focusAsk()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  function watchPdfViewer() {
    var apply = function () {
      var open = !!document.querySelector('.jp-inline-pdf-viewer--fullscreen, .cso-pdf-viewer.is-fullscreen, [data-pdf-fullscreen="1"]')
        || document.body.classList.contains('cso-pdf-fs-lock');
      document.body.classList.toggle('cso-pdf-open', open);
    };
    new MutationObserver(apply).observe(document.body, { subtree: true, attributes: true, childList: true, attributeFilter: ['class', 'data-pdf-fullscreen'] });
    apply();
  }

  function isValidNav(container) {
    if (!container || container.getAttribute('data-cso-nav') !== 'v466') return false;
    var kids = container.children;
    if (kids.length !== NAV.length) return false;
    for (var i = 0; i < NAV.length; i += 1) {
      if (!kids[i].classList.contains('cso-v466-item') || kids[i].getAttribute('data-nav-key') !== NAV[i].key) return false;
    }
    return true;
  }

  function mountNav() {
    var navw = document.getElementById('navw');
    var container = document.getElementById('cso-nav-items');
    if (!container && navw) {
      container = el('div', 'cso-nav-items cso-v466-nav');
      container.id = 'cso-nav-items';
      navw.appendChild(container);
    }
    if (container && !isValidNav(container)) {
      buildDesktop(container);
    } else if (container) {
      bindFlyoutGuards(container);
    }
  }

  function init() {
    syncOdiaLineHeight();
    mountNav();
    var navw = document.getElementById('navw');
    if (navw) {
      var pending = false;
      new MutationObserver(function () {
        var c = document.getElementById('cso-nav-items');
        if (pending || isValidNav(c)) return;
        pending = true;
        setTimeout(function () { pending = false; mountNav(); }, 20);
      }).observe(navw, { childList: true, subtree: true });
    }
    buildMobile();
    bindShortcuts();
    watchPdfViewer();
    // Watch html[lang] changes for Odia typography & nav label sync
    new MutationObserver(function () {
      syncOdiaLineHeight();
      var c = document.getElementById('cso-nav-items');
      if (c) buildDesktop(c);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener('cso:lang-change', function () {
      syncOdiaLineHeight();
      var c = document.getElementById('cso-nav-items');
      if (c) buildDesktop(c);
    });
    document.querySelectorAll('.cso-nav-saved-pill, #cso-menu-toggle').forEach(function (n) { n.setAttribute('data-cso-v466-hidden', '1'); });
    // v480: attach current pathname to footer 'Report Outdated Date / Broken Link' links
    var curPath = (location.pathname || '/') + (location.search || '');
    document.querySelectorAll('a[data-cso-report-link="1"], footer a[href="/community/report-correction"]').forEach(function (a) {
      a.href = '/community/report-correction?url=' + encodeURIComponent(curPath);
    });
    // v579: enforce unique sitewide footer links (deduplicate any repeated href/label across footer columns)
    var footerSeenHref = {};
    var footerSeenText = {};
    document.querySelectorAll('footer .cso-footer-col a').forEach(function (a) {
      var h = (a.getAttribute('href') || '').trim().toLowerCase().split('?')[0];
      var lbl = (a.textContent || '').trim().toLowerCase();
      if ((h && footerSeenHref[h]) || (lbl && footerSeenText[lbl])) {
        a.remove();
      } else {
        if (h) footerSeenHref[h] = true;
        if (lbl) footerSeenText[lbl] = true;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.CSONavV466 = { NAV: NAV, activeKey: activeKey, focusAsk: focusAsk, mount: mountNav };
})();

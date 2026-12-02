/* v155: canonical homepage shell for every server-rendered (SSR) page. Zero inline <style>/<script>/style="". */

import { hydrateJobsFeedResponse, renderSchemeCard } from './ssr-feeds.js';
import { buildPublicHomeFeed } from '../api/public/home-feed.js';

export const CSO_SHELL_HEAD_LINKS = [
  '<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=20261202v576">',
  '<link rel="alternate" type="application/rss+xml" title="Common Sense Odisha — Bilingual Alerts (RSS)" href="https://csodisha.com/feed.xml">',
  '<link rel="alternate" type="application/feed+json" title="Common Sense Odisha — Bilingual Alerts (JSON Feed)" href="https://csodisha.com/feed.json">',
  '<link rel="stylesheet" href="/assets/css/cso-themes.css?v=20261202v576">',
  '<link rel="stylesheet" href="/assets/style.css?v=20261202v576">',
  '<link rel="stylesheet" href="/assets/css/portal-shell.css?v=20261202v576">',
  '<link rel="stylesheet" href="/assets/css/semantic-search.css?v=20261202v576">',
  '<link rel="stylesheet" href="/assets/css/cso-v466.css?v=20261202v576">',
  '<link rel="stylesheet" href="/assets/css/pages/cso-dir-topbar.css?v=20261125v304">',
  '<link rel="stylesheet" href="/assets/css/pages/cso-detail-page.css?v=20261125v304">',
  '<script src="/assets/js/semantic-search.js?v=20261202v576" defer></script>',
  '<script src="/assets/shared-header.js?v=20261202v576" defer></script>',
  '<script src="/assets/js/cso-nav-v466.js?v=20261202v576" defer></script>',
  '<script src="/assets/js/voice-search.js?v=20261125v304" defer></script>'
].join('\n  ');

export const CSO_SHELL_HEADER = `<a class="cso-skip-link" href="#main-content">Skip to main content</a>
<header class="top site-header__top" id="header-top" role="banner">
<a href="/" class="cso-brand-link" aria-label="Common Sense Odisha Home">
  <svg class="cso-brand-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="32" height="32" fill="none" aria-hidden="true" focusable="false"><path class="cso-brand-stroke" d="M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z" stroke-width="4.2" stroke-linejoin="round"/><path class="cso-brand-stroke" d="M32 10V13.5M32 47.5V52M14 30.5H17.5M46.5 30.5H50" stroke-width="2.4" stroke-linecap="round"/><path class="cso-brand-stroke" d="M36 18.5A11 11 0 0 0 25 29.5" stroke-width="4" stroke-linecap="round"/><path class="cso-brand-stroke" d="M28 42.5A11 11 0 0 0 39 31.5" stroke-width="4" stroke-linecap="round"/><circle class="cso-brand-beacon" cx="32" cy="30.5" r="3.2"/></svg>
  <span class="cso-brand-name">Common Sense Odisha</span>
</a>
<span id="ctl" class="cso-contents"></span>
<span class="sp"></span>
<div class="acct">
  <a class="adm cso-adm-icon-only cso-adm-stealth" href="/admin/" role="button" aria-label="Admin" title="Admin"><svg class="adm-ico" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z"/></svg></a>
  <span aria-hidden="true" class="cso-desktop-auth-icon">👤</span>
  <span id="auth" class="cso-contents"></span>
</div>
</header>
<nav class="main-nav site-header__nav" id="cso-main-navbar" aria-label="Main Navigation"><div class="cso-mobile-drawer-backdrop" id="cso-mobile-drawer-backdrop" hidden></div><div class="w" id="navw"><div class="cso-nav-items cso-v466-nav" id="cso-nav-items" data-cso-nav="v466"><div class="cso-v466-item" data-nav-key="home"><a class="cso-v466-link" href="/"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg><span class="cso-n-full">Home</span><span class="cso-n-short">Home</span></a></div><div class="cso-v466-item" data-nav-key="jobs"><a class="cso-v466-link" href="/jobs/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7h18v13H3zM9 7V4h6v3M3 13h18"/></svg><span class="cso-n-full">Jobs</span><span class="cso-n-short">Jobs</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu" role="menu"><a role="menuitem" href="/jobs/">💼 All Jobs</a><a role="menuitem" href="/jobs/teaching/">🎓 Teaching Jobs</a><a role="menuitem" href="/jobs/odisha-govt/">🏛️ Odisha Govt Jobs</a><a role="menuitem" href="/jobs/central-govt/">🇮🇳 Central Govt Jobs</a><a role="menuitem" href="/jobs/district-walkin/">📍 District Walk-ins</a><a role="menuitem" href="/jobs/private/">🏢 Private Jobs</a><a role="menuitem" href="/jobs/apprenticeships/">🛠️ Apprenticeships</a></div></div><div class="cso-v466-item" data-nav-key="utilities"><a class="cso-v466-link" href="/utilities/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg><span class="cso-n-full">Utilities</span><span class="cso-n-short">Tools</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--flyout" role="menu"><a role="menuitem" href="/utilities/">🛠️ All Citizen &amp; Exam Utilities</a><div class="cso-v466-subwrap"><button type="button" class="cso-v466-subbtn" aria-haspopup="true" aria-expanded="false"><span>🗺️ Odisha Geography, Blocks &amp; PIN</span><span class="cso-v466-fly">▸</span></button><div class="cso-v466-submenu" role="menu"><a role="menuitem" href="/utilities/odisha-atlas">🗺️ 30-District &amp; 314-Block Atlas</a><a role="menuitem" href="/utilities/pincode-finder">📮 Odisha PIN Code Finder</a><a role="menuitem" href="/utilities/odisha-land-converter">📐 Odisha Land Unit Converter</a></div></div><div class="cso-v466-subwrap"><button type="button" class="cso-v466-subbtn" aria-haspopup="true" aria-expanded="false"><span>🖼️ Photo, PDF, Media &amp; Resume Studio</span><span class="cso-v466-fly">▸</span></button><div class="cso-v466-submenu" role="menu"><a role="menuitem" href="/utilities/photo-resizer">🖼️ Exam Photo &amp; Signature Resizer</a><a role="menuitem" href="/utilities/passport-photo-sheet">🪪 Passport Photo Print Sheet</a><a role="menuitem" href="/utilities/pdf-compressor">📄 PDF Compressor, Split &amp; Merge</a><a role="menuitem" href="/utilities/images-to-pdf">📑 Images to A4 PDF Maker</a><a role="menuitem" href="/utilities/media-converter">🔄 Image Format &amp; DPI Converter</a><a role="menuitem" href="/utilities/document-scanner">📷 Document &amp; Certificate Scanner</a><a role="menuitem" href="/utilities/resume-maker">📝 Odisha Resume &amp; Biodata Maker</a></div></div><div class="cso-v466-subwrap"><button type="button" class="cso-v466-subbtn" aria-haspopup="true" aria-expanded="false"><span>🧮 Age, Marks, CGPA &amp; Pay Calculators</span><span class="cso-v466-fly">▸</span></button><div class="cso-v466-submenu" role="menu"><a role="menuitem" href="/utilities/age-calculator">🎂 Age-on-Cutoff Calculator</a><a role="menuitem" href="/utilities/negative-marking-calculator">🎯 Negative Marking Simulator</a><a role="menuitem" href="/utilities/cgpa-percentage-converter">🎓 CGPA to Percentage Converter</a><a role="menuitem" href="/utilities/odisha-salary-calculator">💰 Odisha ORSP Salary Calculator</a><a role="menuitem" href="/utilities/pet-physical-checker">🏃 Police / Forest PET Checker</a><a role="menuitem" href="/utilities/odia-typing-counter">⌨️ Odia Phonetic Typing &amp; Counter</a><a role="menuitem" href="/utilities/electricity-solar-calculator">⚡ Odisha Bill &amp; Solar Calculator</a></div></div><div class="cso-v466-subwrap"><button type="button" class="cso-v466-subbtn" aria-haspopup="true" aria-expanded="false"><span>🏛️ Odisha .gov.in Portals &amp; DBT Helper</span><span class="cso-v466-fly">▸</span></button><div class="cso-v466-submenu" role="menu"><a role="menuitem" href="/utilities/govt-portals">🏛️ Verified .gov.in Portals Directory</a><a role="menuitem" href="/utilities/edistrict-certificate-helper">📜 e-District Certificate Helper</a><a role="menuitem" href="/utilities/dbt-ifsc-lookup">🏦 DBT, NPCI &amp; IFSC Lookup</a><a role="menuitem" href="/utilities/apaar-abc-id-helper">🆔 APAAR / ABC ID &amp; DigiLocker Guide</a></div></div><a role="menuitem" href="/utilities/calendar">📅 Odisha Holiday &amp; Exam Calendar (2026–27)</a><div class="cso-v466-subwrap"><button type="button" class="cso-v466-subbtn" aria-haspopup="true" aria-expanded="false"><span>☎️ Odisha Helplines &amp; Citizen Checklists</span><span class="cso-v466-fly">▸</span></button><div class="cso-v466-submenu" role="menu"><a role="menuitem" href="/utilities/helplines">☎️ Odisha Emergency &amp; Citizen Helplines</a><a role="menuitem" href="/utilities/otr-document-checklist">✅ OPSC / OSSC / OSSSC OTR Checklist</a></div></div></div></div><div class="cso-v466-item" data-nav-key="careers"><a class="cso-v466-link" href="/careers/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/></svg><span class="cso-n-full">Careers</span><span class="cso-n-short">Careers</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--grouped" role="menu"><div class="cso-v466-menu-sec">Explore &amp; Formats</div><a role="menuitem" href="/careers/by-qualification/">🧭 Career by Qualification — What Can I Be?</a><a role="menuitem" href="/careers/">✨ All Career Insights</a><a role="menuitem" href="/careers/?format=update">📈 Career Updates &amp; Trends</a><a role="menuitem" href="/careers/?format=guide">📖 Lifelong Guides &amp; Essays</a><div class="cso-v466-menu-sec">Pursuit &amp; Growth Pillars</div><a role="menuitem" href="/careers/?pillar=discovery">🔍 Self-Discovery & Direction</a><a role="menuitem" href="/careers/?pillar=skills-craft">🛠️ Skills, Tech &amp; Creative Craft</a><a role="menuitem" href="/careers/?pillar=higher-studies">🎓 Higher Studies & Research</a><a role="menuitem" href="/careers/?pillar=entrepreneurship">🚀 Entrepreneurship & Freelancing</a><a role="menuitem" href="/careers/?pillar=public-impact">🏛️ Public Service & Social Impact</a><a role="menuitem" href="/careers/?pillar=growth">🌱 Professional Growth & Life Skills</a></div></div><div class="cso-v466-item" data-nav-key="schemes"><a class="cso-v466-link" href="/schemes/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-7 10 7"/></svg><span class="cso-n-full">Schemes &amp; Benefits</span><span class="cso-n-short">Schemes</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--grouped" role="menu"><div class="cso-v466-menu-sec">By Welfare Domain</div><a role="menuitem" href="/schemes/">🏛️ All Schemes &amp; Benefits</a><a role="menuitem" href="/schemes/?domain=women-welfare">👩 Women, Child &amp; Social Welfare</a><a role="menuitem" href="/schemes/?domain=education-scholarships">🎓 Education &amp; Scholarships</a><a role="menuitem" href="/schemes/?domain=agriculture-livelihoods">🌾 Agriculture &amp; Farmers</a><a role="menuitem" href="/schemes/?domain=health-housing-protection">🏥 Health, Housing &amp; Protection</a><a role="menuitem" href="/schemes/?domain=skill-startup-msme">🚀 Skill, Startup &amp; MSME</a><a role="menuitem" href="/schemes/?domain=citizen-services">🪪 Citizen Services &amp; e-District</a><a role="menuitem" href="/schemes/?domain=central-govt">🇮🇳 Central &amp; National Schemes</a><div class="cso-v466-menu-divider" role="separator"></div><div class="cso-v466-menu-sec">Interactive Finders</div><a role="menuitem" href="/schemes/eligibility-checker/">✅ Check Scheme Eligibility</a><a role="menuitem" href="/schemes/scholarship-finder/">🎓 Odisha Scholarship Finder (AY 2026–27)</a></div></div><div class="cso-v466-item" data-nav-key="study-library"><a class="cso-v466-link" href="/study-library/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4zM20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/></svg><span class="cso-n-full">Study Library</span><span class="cso-n-short">Library</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--grouped" role="menu"><div class="cso-v466-menu-sec">Study Pillars &amp; School Desk</div><a role="menuitem" href="/study-library/">📚 All Study Resources</a><a role="menuitem" href="/study-library/school/">🏫 CSO School Desk (Nursery–12)</a><a role="menuitem" href="/study-library/notes/">📝 Subject-Wise Notes</a><a role="menuitem" href="/study-library/gk/">🌍 General Knowledge (GK)</a><a role="menuitem" href="/study-library/current-affairs/">🗞️ Current Affairs (PDFs)</a><a role="menuitem" href="/study-library/syllabus/">📋 Exam Syllabus &amp; Pattern</a><a role="menuitem" href="/study-library/pyqs/">🗂️ Previous Year Papers (PYQs)</a><div class="cso-v466-menu-divider" role="separator"></div><div class="cso-v466-menu-sec">Community Contribution</div><a role="menuitem" href="/study-library/share/">🤝 CSO Vidya Daan — Share &amp; Request Notes</a></div></div><div class="cso-v466-item" data-nav-key="exam-updates"><a class="cso-v466-link" href="/exam-updates/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM9 15l2 2 4-4"/></svg><span class="cso-n-full">Exam Updates</span><span class="cso-n-short">Exams</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu" role="menu"><a role="menuitem" href="/exam-updates/">📝 All Exam Updates</a><a role="menuitem" href="/exam-updates/exam-dates/">📅 Exam Dates</a><a role="menuitem" href="/exam-updates/admit-cards/">🪪 Admit Cards</a><a role="menuitem" href="/exam-updates/answer-keys/">🔑 Answer Keys</a><a role="menuitem" href="/exam-updates/results/">🏆 Results</a></div></div><div class="cso-v466-item" data-nav-key="community"><a class="cso-v466-link" href="/community/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 11a3 3 0 100-6 3 3 0 000 6zM8 12a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 20c0-2 2-4 5-4s3 1 3 4"/></svg><span class="cso-n-full">Community</span><span class="cso-n-short">Community</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--right" role="menu"><a role="menuitem" href="/community/">💬 Community Hub &amp; Aspirant Forum</a><a role="menuitem" href="/community/join">🤝 Join Community &amp; Alert Channels</a><a role="menuitem" href="/community/ask-doubt">❓ Ask a Doubt / Exam Q&amp;A</a><a role="menuitem" href="/community/exam-reviews">📊 Exam Reviews &amp; Shift Analysis</a><a role="menuitem" href="/community/success-stories">🏆 Success Stories &amp; Topper Notes</a><a role="menuitem" href="/community/report-correction">🚩 Report a Correction / Dead Link</a><a role="menuitem" href="/community/channels">📢 Official Channels Directory</a></div></div><div class="cso-v466-item" data-nav-key="about"><a class="cso-v466-link" href="/about/" aria-haspopup="true"><svg class="cso-v466-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 11v6M12 7.5v.01"/></svg><span class="cso-n-full">About</span><span class="cso-n-short">About</span><span class="cso-v466-caret">▾</span></a><div class="cso-v466-menu cso-v466-menu--right" role="menu"><a role="menuitem" href="/about/">🏛️ About Common Sense Odisha</a><a role="menuitem" href="/about/editorial-policy">✅ Editorial Policy &amp; Fact-Checking</a><a role="menuitem" href="/about/disclaimer">🛡️ Official Sources &amp; Anti-Scam Disclaimer</a><a role="menuitem" href="/about/privacy-policy">🔒 Privacy, DPDP &amp; Browser Storage Policy</a><a role="menuitem" href="/about/terms">📄 Terms of Use &amp; Intermediary Rules</a><a role="menuitem" href="/about/contact">✉️ Contact &amp; Grievance Officer Desk</a><a role="menuitem" href="/about/advertise">🤝 Advertise &amp; Institutional Partnerships</a></div></div></div></div></nav>`;

export const CSO_SHELL_FOOTER = `<footer><div class="w cso-footer-grid">
  <div class="cso-footer-zone1">
    <div class="cso-footer-brand-header">
      <svg class="cso-brand-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="32" height="32" fill="none" aria-hidden="true" focusable="false"><path class="cso-brand-stroke" d="M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z" stroke-width="4.2" stroke-linejoin="round"/><path class="cso-brand-stroke" d="M32 10V13.5M32 47.5V52M14 30.5H17.5M46.5 30.5H50" stroke-width="2.4" stroke-linecap="round"/><path class="cso-brand-stroke" d="M36 18.5A11 11 0 0 0 25 29.5" stroke-width="4" stroke-linecap="round"/><path class="cso-brand-stroke" d="M28 42.5A11 11 0 0 0 39 31.5" stroke-width="4" stroke-linecap="round"/><circle class="cso-brand-beacon" cx="32" cy="30.5" r="3.2"/></svg>
      <div class="cso-footer-title">Common Sense Odisha</div>
    </div>
    <p class="cso-footer-desc">Independent, open-access public resource platform.</p>
    <p class="cso-footer-copy">© 2026 Common Sense Odisha. All rights reserved.</p>
    <p class="cso-footer-contact">Contact: <a class="cso-footer-contact-link" href="mailto:contact@csodisha.com">contact@csodisha.com</a></p>
    <div class="cso-footer-social" role="navigation" aria-label="Official Social Channels">
      <a class="cso-footer-social-link" href="https://www.instagram.com/csodisha.official/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg><span>Instagram</span></a>
      <a class="cso-footer-social-link" href="https://www.facebook.com/profile.php?id=61596187936770" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg><span>Facebook</span></a>
      <a class="cso-footer-social-link" href="https://x.com/csodisha" target="_blank" rel="noopener noreferrer" aria-label="X" title="X"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>X</span></a>
      <a class="cso-footer-social-link" href="https://t.me/csodisha" target="_blank" rel="noopener noreferrer" aria-label="Telegram" title="Telegram"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg><span>Telegram</span></a>
      <a class="cso-footer-social-link" href="https://whatsapp.com/channel/0029Vb9aQYZ1Hspy0nfzRe0w" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg><span>WhatsApp</span></a>
      <a class="cso-footer-social-link" href="https://www.youtube.com/@CSOdisha" target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg><span>YouTube</span></a>
    </div>
  </div>
  <div class="cso-footer-zone2">
    <div class="cso-footer-col">
      <h4>Explore</h4>
      <a href="/jobs/">Jobs</a>
      <a href="/careers/">Careers</a>
      <a href="/schemes/">Schemes &amp; Benefits</a>
      <a href="/study-library/">Study Library</a>
      <a href="/exam-updates/">Exam Updates</a>
      <a href="/utilities/">24 Utilities</a>
    </div>
    <div class="cso-footer-col">
      <h4>Quick Hubs</h4>
      <a href="/current-affairs/">Current Affairs</a>
      <a href="/schemes/scholarship-finder/">Scholarship Finder</a>
      <a href="/community/">Community Desk</a>
      <a href="/utilities/odisha-atlas">District Atlas</a>
      <a href="/sitemap.xml">Sitemap</a>
    </div>
    <div class="cso-footer-col">
      <h4>Legal &amp; Trust</h4>
      <a href="/about/">About CSO</a>
      <a href="/about/editorial-policy">Editorial Policy</a>
      <a href="/about/disclaimer">Disclaimer</a>
      <a href="/about/privacy-policy">Privacy &amp; DPDP</a>
      <a href="/about/terms">Terms of Use</a>
      <a href="/about/contact">Contact &amp; Grievance</a>
      <a href="/community/report-correction" data-cso-report-link="1">Report Error</a>
    </div>
  </div>
  <div class="cso-footer-zone3">
    <img class="cso-footer-odisha-map" src="/assets/odisha-footer-map.svg" alt="Odisha vector outline" width="81" height="64" loading="lazy" decoding="async">
    <div class="cso-footer-motto">Be Self-Reliant · Build a Better Tomorrow</div>
    <div class="cso-footer-lang-pills">
      <button type="button" class="cso-footer-lang-pill" data-cso-lang="en">English</button>
      <span class="cso-footer-lang-sep" aria-hidden="true">·</span>
      <button type="button" class="cso-footer-lang-pill" data-cso-lang="or">ଓଡ଼ିଆ</button>
    </div>
  </div>
</div></footer>`;

export function escShell(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** v480: Lightweight 'Discuss This Exam / Ask a Doubt' cross-link bar for Job & Exam Update detail pages. */
export function renderCommunityDiscussBar(examTag, label) {
  const tag = String(examTag || 'GENERAL').trim().toUpperCase().replace(/[^A-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'GENERAL';
  const title = label ? `Discuss ${label} / Ask a Doubt` : 'Discuss This Exam / Ask a Doubt';
  const q = encodeURIComponent(tag);
  return `<aside class="cso-discuss-bar" aria-label="Community discussion and doubt desk">
  <p class="cso-discuss-bar__title">💬 ${escShell(title)}</p>
  <div class="cso-discuss-bar__actions">
    <a class="jv-btn" href="/community/?exam=${q}">View Aspirant Q&amp;A</a>
    <a class="jv-btn jv-btn--primary" href="/community/ask-doubt?exam=${q}">Ask a Doubt ↗</a>
    <a class="jv-btn" href="/community/exam-reviews?exam=${q}">Shift Reviews</a>
  </div>
</aside>`;
}

/** Strip internal Module #XX / Track #XX / Directory / Section N prefixes for clean public titles. */
export function cleanTopicTitle(value) {
  return decodeHtmlEntities(String(value ?? ''))
    .replace(/^(?:module|track)\s*#?\s*\d+\s*[—–\-:]\s*/i, '')
    .replace(/^directory\s*[—–\-:]\s*/i, '')
    .replace(/^section\s*\d+\s*[·—–\-:]\s*/i, '')
    .trim();
}

/** Accepts both {label,url} and {title,path|name} crumb shapes; drops empty segments. */
export function normalizeCrumbs(crumbs) {
  return (Array.isArray(crumbs) ? crumbs : [])
    .map((b) => ({
      label: cleanTopicTitle((b && (b.label ?? b.title ?? b.name)) ?? ''),
      url: String((b && (b.url ?? b.path)) ?? '').trim()
    }))
    .filter((b) => b.label);
}

/** Clean kicker: CS ODISHA › SCHEMES & BENEFITS › STATE WELFARE (uppercased by CSS; current page omitted, it is the H1). */
export function renderKicker(crumbs, rootLabel = 'CS Odisha') {
  const trail = normalizeCrumbs(crumbs).slice(0, -1);
  const parts = [`<a href="/">${escShell(rootLabel)}</a>`].concat(
    trail.map((b) => (b.url ? `<a href="${escShell(b.url)}">${escShell(b.label)}</a>` : `<span>${escShell(b.label)}</span>`))
  );
  return `<div class="cso-detail-kicker" role="navigation" aria-label="Breadcrumb">${parts.join('<span class="cso-detail-kicker-sep" aria-hidden="true">›</span>')}</div>`;
}

function decodeHtmlEntities(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function plainText(markup) {
  return decodeHtmlEntities(String(markup).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

function sectionLabel(text) {
  const t = text.toLowerCase();
  if (t.includes('related study guides')) return 'Related Guides';
  if (t.includes('categories')) return 'Categories';
  if (t.includes('summary')) return 'Summary';
  if (t.includes('document')) return 'Documents';
  if (t.includes('eligib')) return 'Eligibility';
  if (t.includes('overview') || t.includes('how to apply')) return 'Overview';
  return text.length > 22 ? text.slice(0, 21) + '…' : text;
}

/** Inserts the sticky .cso-dir-topbar (Back to Explorer, section jump pills, active item pill) at the top of <main>. */
export function decorateMain(html, { backHref = '/', backLabel = '← Back to Explorer' } = {}) {
  const mainOpen = /<main\b[^>]*>/.exec(html);
  if (!mainOpen || html.includes('class="cso-dir-topbar')) return html;
  const start = mainOpen.index + mainOpen[0].length;
  const mainEnd = html.indexOf('</main>', start);
  let body = html.slice(start, mainEnd === -1 ? undefined : mainEnd);
  const rest = mainEnd === -1 ? '' : html.slice(mainEnd);

  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(body);
  const title = h1 ? cleanTopicTitle(plainText(h1[1])) : '';
  const pills = [];
  let n = 0;
  body = body.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g, (m, attrs, inner) => {
    if (n >= 4) return m;
    const label = sectionLabel(plainText(inner));
    if (!label || pills.some((p) => p.label === label)) return m;
    const existing = /\sid="([^"]+)"/.exec(attrs);
    const id = existing ? existing[1] : `cso-sec-${n + 1}`;
    n += 1;
    pills.push({ id, label });
    return existing ? m : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  body = body.replace(/<a\b([^>]*)>([^<]*Official[^<]*Portal[^<]*)<\/a>/, (m, attrs, text) => {
    if (/\sid=/.test(attrs)) return m;
    pills.push({ id: 'cso-sec-portal', label: 'Official Portal' });
    return `<a${attrs} id="cso-sec-portal">${text}</a>`;
  });

  const jump = pills.length
    ? `<div class="cso-dir-jump" role="navigation" aria-label="Jump to section">${pills.map((p) => `<a class="cso-dir-jump-pill" href="#${escShell(p.id)}">${escShell(p.label)}</a>`).join('')}</div>`
    : '';
  const bar = `<header class="cso-dir-topbar cso-dir-topbar--detail" id="cso-detail-topbar" role="navigation" aria-label="Page context">` +
    `<a class="cso-dir-back" href="${escShell(backHref)}">${escShell(backLabel)}</a>${jump}` +
    (title ? `<span class="cso-dir-context-pill" aria-current="page">${escShell(title)}</span>` : '') +
    `</header>`;
  return html.slice(0, start) + bar + body + rest;
}

function fmtNum(n) {
  const v = Number(n || 0);
  return Number.isFinite(v) ? v.toLocaleString('en-IN') : '0';
}

async function safeBatch(db, stmts) {
  if (!db || typeof db.batch !== 'function') return null;
  try {
    return await db.batch(stmts);
  } catch {
    return null;
  }
}

const H483_SVG = {
  job: '<svg class="h483-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
  exam: '<svg class="h483-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/></svg>',
  scheme: '<svg class="h483-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-7 10 7"/></svg>',
  result: '<svg class="h483-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4a2 2 0 0 1 0-4h2M18 9h2a2 2 0 0 0 0-4h-2M6 4h12v6a6 6 0 0 1-12 0V4zM9 21h6M12 16v5"/></svg>',
  hourglass: '<svg class="h483-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.41L12 12l-4.41 4.42A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.41L12 12l4.41-4.42A2 2 0 0 0 17 6.17V2"/></svg>',
  qa: '<svg class="h483-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  shield: '<svg class="h483-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
};

function h483DaysLeft(rawDate) {
  const s = String(rawDate || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / 86400000);
}

function h483SafeHref(raw, fallback = '/') {
  const u = String(raw || '').trim();
  if (/^\/(?!\/)/.test(u) || /^https?:\/\//i.test(u)) return u;
  return fallback;
}

function h483StatusPill(item, kind) {
  const days = h483DaysLeft(item.last_date || item.exam_date);
  if (days !== null && days >= 0 && days <= 5) {
    const lbl = days === 0 ? 'Today' : (days === 1 ? '1d left' : `${days}d left`);
    return { cls: 'h483-pill h483-pill--closing', html: `${H483_SVG.hourglass}<span>${escShell(lbl)}</span>` };
  }
  if (kind === 'exam' || kind === 'result') {
    return { cls: 'h483-pill h483-pill--today', html: escShell(kind === 'result' ? 'Result' : 'Admit') };
  }
  return { cls: 'h483-pill h483-pill--open', html: 'Open' };
}

function h483RenderInterleavedUpdates(feed) {
  const jobs = Array.isArray(feed.jobs) ? feed.jobs : [];
  const exams = Array.isArray(feed.exam_updates) ? feed.exam_updates : [];
  const schemes = Array.isArray(feed.schemes) ? feed.schemes : [];
  const buckets = [
    jobs.map((x) => ({ ...x, _kind: 'job' })),
    exams.map((x) => ({ ...x, _kind: 'exam' })),
    schemes.map((x) => ({ ...x, _kind: 'scheme' }))
  ];
  const rows = [];
  const seen = new Set();
  for (let round = 0; round < 4 && rows.length < 4; round += 1) {
    for (const b of buckets) {
      if (rows.length >= 4) break;
      const item = b[round];
      if (!item) continue;
      const key = `${item._kind}:${item.slug || item.id || item.title_en}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(item);
    }
  }
  if (!rows.length) return '';
  return rows.map((item) => {
    const kind = item._kind || 'job';
    const ico = H483_SVG[kind] || H483_SVG.job;
    const href = h483SafeHref(item.href || item.url, kind === 'scheme' ? '/schemes/' : (kind === 'exam' ? '/exam-updates/' : '/jobs/'));
    const pill = h483StatusPill(item, kind);
    return `<a class="h483-sym-row" href="${escShell(href)}" data-lu-kind="${escShell(kind)}"><span class="h483-row-ico h483-row-ico--${escShell(kind)}" aria-hidden="true">${ico}</span><span class="h483-row-title">${escShell(item.title_en || 'Update')}</span><span class="${pill.cls}">${pill.html}</span><span class="h483-row-arr" aria-hidden="true">→</span></a>`;
  }).join('');
}

function h483RenderJobsBoard(feed) {
  const jobs = (Array.isArray(feed.jobs) ? feed.jobs : []).slice(0, 4);
  if (!jobs.length) return '';
  return jobs.map((j) => {
    const href = h483SafeHref(j.href || j.url, '/jobs/');
    const vac = Number(j.vacancies || 0) > 0 ? `${Number(j.vacancies).toLocaleString('en-IN')} Posts` : (j.org_badge || 'Active');
    const days = h483DaysLeft(j.last_date);
    const deadlineBadge = (days !== null && days >= 0 && days <= 5)
      ? `<span class="h483-pill h483-pill--closing">${H483_SVG.hourglass}<span>${days === 0 ? 'Today' : `${days}d left`}</span></span>`
      : `<span class="h483-pill h483-pill--open">Open</span>`;
    return `<a class="h483-sym-row" href="${escShell(href)}"><span class="h483-row-ico h483-row-ico--job" aria-hidden="true">${H483_SVG.job}</span><span class="h483-row-title">${escShell(j.title_en || 'Recruitment Notice')}</span><span class="h483-pill h483-pill--neutral">${escShell(vac)}</span>${deadlineBadge}<span class="h483-row-arr" aria-hidden="true">→</span></a>`;
  }).join('');
}

function h483RenderExamsBoard(feed) {
  const exams = (Array.isArray(feed.exam_updates) ? feed.exam_updates : []).slice(0, 4);
  if (!exams.length) return '';
  return exams.map((ex) => {
    const href = h483SafeHref(ex.href || ex.url, '/exam-updates/');
    const badge = ex.org_badge || 'Admit';
    return `<a class="h483-sym-row" href="${escShell(href)}"><span class="h483-row-ico h483-row-ico--exam" aria-hidden="true">${H483_SVG.exam}</span><span class="h483-row-title">${escShell(ex.title_en || 'Exam Update')}</span><span class="h483-pill h483-pill--today">${escShell(badge)}</span><span class="h483-row-arr" aria-hidden="true">→</span></a>`;
  }).join('');
}

function h483RenderCommunityBoard(feed) {
  const seenQa = new Set();
  const posts = (Array.isArray(feed.community_posts) ? feed.community_posts : []).filter((p) => {
    const k = String(p.slug || p.id || p.title || '').trim().toLowerCase();
    if (!k || seenQa.has(k)) return false;
    seenQa.add(k);
    return true;
  }).slice(0, 3);
  if (!posts.length) return '';
  return posts.map((p) => {
    const href = p.post_type === 'review' ? '/community/exam-reviews' : (p.post_type === 'story' ? '/community/success-stories' : '/community/ask-doubt');
    const badge = p.is_district_helper
      ? `<span class="h483-pill h483-pill--open" title="Verified District Helper">${H483_SVG.shield}<span>${escShell(p.helper_district ? `${p.helper_district} Helper` : 'District Helper')}</span></span>`
      : (p.has_mentor_reply ? `<span class="h483-pill h483-pill--info">${H483_SVG.shield}<span>Mentor</span></span>` : '');
    const up = Number(p.upvotes || 0);
    return `<a class="h483-qa-row" href="${escShell(href)}"><span class="h483-row-ico h483-row-ico--exam" aria-hidden="true">${H483_SVG.qa}</span><span class="h483-row-title">${escShell(p.title || 'Aspirant Discussion')}</span>${badge}<span class="h483-qa-upvote" aria-label="${up} upvotes">▲ ${up}</span></a>`;
  }).join('');
}

/** Hydrate /, /schemes/, /jobs-careers/, /community/, and /about/ initial HTML server-side via env.DB.batch(). */
export async function hydrateExplorerIndexHtml(res, pathname, env, url) {
  const db = env && env.DB;
  if (!db) return res;

  /* v162: /jobs-careers/ landing + 6 Career Hub pages (pure string injection, no HTMLRewriter needed). */
  if (pathname === '/jobs-careers/' || pathname === '/jobs-careers/index.html' || /^\/jobs-careers\/[a-z0-9-]+\/?(?:index\.html)?$/.test(pathname)) {
    return hydrateJobsFeedResponse(res, pathname, url, env);
  }

  if (typeof HTMLRewriter === 'undefined') return res;

  /* v483: SSR-hydrate homepage (/) with real D1 counts, 4-row Latest Updates, Jobs/Exam Board & Community Desk */
  if (pathname === '/' || pathname === '/index.html') {
    try {
      const feed = await buildPublicHomeFeed(env);
      const luHtml = h483RenderInterleavedUpdates(feed);
      const jobsHtml = h483RenderJobsBoard(feed);
      const examsHtml = h483RenderExamsBoard(feed);
      const qaHtml = h483RenderCommunityBoard(feed);
      const stats = (feed && feed.portal_stats) || {};
      const jobsCount = Number(stats.jobs || 0);
      const schemesCount = Number(stats.schemes || 0);
      let rw = new HTMLRewriter();
      if (jobsCount > 0) {
        rw = rw.on('[data-home-kpi="jobs"]', { element(el) { el.setInnerContent(fmtNum(jobsCount), { html: false }); } });
      }
      if (schemesCount > 0) {
        rw = rw.on('[data-home-kpi="schemes"]', { element(el) { el.setInnerContent(fmtNum(schemesCount), { html: false }); } });
      }
      if (luHtml) {
        rw = rw.on('#cso-lu-list', { element(el) { el.setInnerContent(luHtml, { html: true }); el.setAttribute('data-ssr', '1'); } });
      }
      if (jobsHtml) {
        rw = rw.on('#cso-home-jobs-list', { element(el) { el.setInnerContent(jobsHtml, { html: true }); el.setAttribute('data-ssr', '1'); } });
      }
      if (examsHtml) {
        rw = rw.on('#cso-home-exams-list', { element(el) { el.setInnerContent(examsHtml, { html: true }); el.setAttribute('data-ssr', '1'); } });
      }
      if (qaHtml) {
        rw = rw.on('#cso-home-qa-list', { element(el) { el.setInnerContent(qaHtml, { html: true }); el.setAttribute('data-ssr', '1'); } });
      }
      return rw.transform(res);
    } catch {
      return res;
    }
  }

  if (pathname === '/schemes/' || pathname === '/schemes/index.html') {
    const results = await safeBatch(db, [
      db.prepare("SELECT i.id, i.slug, i.title, i.sponsor_level, i.department_name, i.benefit_amount, i.beneficiary_group, i.summary, i.official_apply_url, i.application_mode FROM schemes_directory_items i JOIN schemes_directory_folders f ON f.id = i.folder_id WHERE i.status = 'published' AND f.is_active = 1 ORDER BY i.official_portal_verified DESC, i.updated_at DESC LIMIT 12"),
      db.prepare("SELECT domain_slug, COUNT(*) AS cnt FROM schemes_directory_items WHERE status = 'published' GROUP BY domain_slug HAVING COUNT(*) >= 2"),
      db.prepare("SELECT COUNT(*) AS n FROM schemes_directory_items i JOIN schemes_directory_folders f ON f.id = i.folder_id WHERE i.status = 'published' AND f.is_active = 1")
    ]);
    if (!results) return res;
    const items = (results[0] && results[0].results) || [];
    const domainRows = (results[1] && results[1].results) || [];
    const total = Number((results[2] && results[2].results && results[2].results[0] && results[2].results[0].n) || items.length);
    const domainHtml = domainRows.map((d) => {
      const label = cleanTopicTitle(String(d.domain_slug || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
      return `<a class="cso-schemes-domain-card" href="/schemes/${escShell(d.domain_slug)}/"><div class="cso-schemes-domain-top"><span>Category</span><span>${Number(d.cnt)} entries</span></div><div class="cso-schemes-domain-title">${escShell(label)}</div></a>`;
    }).join('');
    const itemsHtml = items.length
      ? items.map((it) => renderSchemeCard(it, cleanTopicTitle(it.title))).join('')
      : '<div class="cso-empty-state"><p>No published schemes in D1 yet. Author schemes in Admin Studio to publish live.</p></div>';
    return new HTMLRewriter()
      .on('#schemes-domain-grid', { element(el) { if (domainHtml) el.setInnerContent(domainHtml, { html: true }); else el.setInnerContent('', { html: false }); } })
      .on('#schemes-items-grid', { element(el) { el.setInnerContent(itemsHtml, { html: true }); el.setAttribute('data-ssr', '1'); } })
      .on('#schemes-results-count', { element(el) { el.setInnerContent(`Showing ${items.length} of ${fmtNum(total)} verified schemes`, { html: false }); } })
      .transform(res);
  }

  if (pathname === '/community/' || pathname === '/community/index.html') {
    const results = await safeBatch(db, [
      db.prepare("SELECT id, slug, title, district_region, membership_model, platform_channel, summary FROM community_directory_items WHERE status = 'published' ORDER BY is_featured DESC, updated_at DESC LIMIT 12"),
      db.prepare("SELECT domain_slug, COUNT(*) AS cnt FROM community_directory_items WHERE status = 'published' GROUP BY domain_slug HAVING COUNT(*) >= 2"),
      db.prepare("SELECT COUNT(*) AS n FROM community_directory_items WHERE status = 'published'")
    ]);
    if (!results) return res;
    const items = (results[0] && results[0].results) || [];
    const domainRows = (results[1] && results[1].results) || [];
    const total = Number((results[2] && results[2].results && results[2].results[0] && results[2].results[0].n) || items.length);
    const domainHtml = domainRows.map((d) => {
      const label = cleanTopicTitle(String(d.domain_slug || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
      return `<a class="cso-comm-domain-card" href="/community/${escShell(d.domain_slug)}/"><div class="cso-comm-domain-top"><span>Community</span><span>${Number(d.cnt)} live</span></div><div class="cso-comm-domain-title">${escShell(label)}</div></a>`;
    }).join('');
    const itemsHtml = items.length
      ? items.map((it) => `<article class="cso-comm-item-card"><div class="cso-comm-item-meta"><span class="cso-comm-tag">${escShell(it.district_region || 'All Odisha')}</span><span>${escShell(it.membership_model || 'Open & Free')}</span></div><h3 class="cso-comm-item-title">${escShell(cleanTopicTitle(it.title))}</h3><div class="cso-comm-item-meta">${escShell(it.summary || '')}</div><div class="cso-comm-item-actions"><a class="cso-comm-btn cso-comm-btn-primary" href="/community/item/${escShell(encodeURIComponent(it.slug || it.id))}/">View Charter &amp; Details</a></div></article>`).join('')
      : '<div class="cso-empty-state"><p>No published community chapters in D1 yet. Author communities in Admin Studio to publish live.</p></div>';
    return new HTMLRewriter()
      .on('#community-domain-grid', { element(el) { if (domainHtml) el.setInnerContent(domainHtml, { html: true }); else el.setInnerContent('', { html: false }); } })
      .on('#community-items-grid', { element(el) { el.setInnerContent(itemsHtml, { html: true }); } })
      .on('#community-results-count', { element(el) { el.setInnerContent(`Showing ${items.length} of ${fmtNum(total)} verified communities`, { html: false }); } })
      .transform(res);
  }

  if (pathname === '/about/' || pathname === '/about/index.html') {
    const results = await safeBatch(db, [
      db.prepare("SELECT COUNT(*) AS n FROM study_library_items WHERE status = 'published'"),
      db.prepare("SELECT COUNT(*) AS n FROM jobs_directory_items WHERE status = 'published'"),
      db.prepare("SELECT COUNT(*) AS n FROM schemes_directory_items WHERE status = 'published'"),
      db.prepare("SELECT COUNT(*) AS n FROM community_directory_items WHERE status = 'published'"),
      db.prepare("SELECT COUNT(*) AS n FROM community_feedback WHERE status = 'resolved'")
    ]);
    if (!results) return res;
    const studyItems = Number(results[0]?.results?.[0]?.n || 0);
    const jobsItems = Number(results[1]?.results?.[0]?.n || 0);
    const schemesItems = Number(results[2]?.results?.[0]?.n || 0);
    const communityItems = Number(results[3]?.results?.[0]?.n || 0);
    const resolvedFeedback = Number(results[4]?.results?.[0]?.n || 0);
    const totalRes = studyItems + jobsItems + schemesItems + communityItems;
    const kpiHtml = [
      [fmtNum(totalRes), 'Total Verified Resources'],
      [fmtNum(studyItems), 'Study Library Guides'],
      [fmtNum(jobsItems), 'Jobs & Career Notices'],
      [fmtNum(schemesItems), 'Welfare Schemes'],
      [fmtNum(communityItems), 'Community Chapters'],
      [fmtNum(resolvedFeedback), 'Verified Corrections'],
      ['30', 'Odisha Districts Covered']
    ].map(([val, lbl]) => `<div class="cso-about-kpi"><div class="cso-about-kpi-val">${escShell(val)}</div><div class="cso-about-kpi-lbl">${escShell(lbl)}</div></div>`).join('');
    return new HTMLRewriter()
      .on('#about-kpis', { element(el) { el.setInnerContent(kpiHtml, { html: true }); } })
      .transform(res);
  }

  return res;
}

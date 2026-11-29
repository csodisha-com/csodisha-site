#!/usr/bin/env node
/**
 * v466 page generator — emits the zero-build static shells for the Jobs hub, Utilities hub,
 * and the 4 Study Library sub-pages using the shared header/footer chrome templates.
 * Run: node scripts/build-v466-pages.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '20261129v477';
const header = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-header.part'), 'utf8');
const footer = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-footer.part'), 'utf8').replace(/cso-candidate-cache-v\d+/g, 'cso-candidate-cache-v477');

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function page({ title, desc, canonical, bodyAttrs, css = [], scripts = [], main, jsonLd }) {
  const cssLinks = [
    '/assets/css/cso-themes.css', '/assets/style.css', '/assets/css/portal-shell.css',
    '/assets/css/semantic-search.css', '/assets/css/cso-v466.css', ...css
  ].map((h) => `  <link rel="stylesheet" href="${h}?v=${V}">`).join('\n');
  const jsList = [
    '/assets/js/semantic-search.js', ...scripts, '/assets/cso-auth-client.js', '/assets/shared-header.js', '/assets/js/cso-nav-v466.js'
  ].map((s) => `  <script src="${s}?v=${V}" defer></script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
  <meta name="theme-color" content="#14532d">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canonical}">
  <link rel="icon" href="/assets/img/favicon-32x32.png?v=20261126v330" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon.ico?v=20261126v330" sizes="any">
${cssLinks}
${jsList}
${jsonLd ? `  <script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n  </script>\n` : ''}</head>
<body ${bodyAttrs}>
${header.trimEnd()}
${main}
${footer.trimEnd()}
</body>
</html>
`;
}

function write(rel, html) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
  console.log('wrote', rel);
}

// ---------------- 7 Dedicated Jobs Category Routes (/jobs/ + 6 categories) ----------------
const JOB_CATEGORIES = [
  { slug: '', rel: 'jobs/index.html', path: '/jobs/', label: 'All Jobs', h1: 'Jobs & Recruitment Drives', title: 'Jobs & Recruitment Drives in Odisha | Common Sense Odisha', desc: 'Verified Odisha Govt, Central Govt, teaching, district walk-in, private and apprenticeship openings with official notification PDFs.' },
  { slug: 'teaching', rel: 'jobs/teaching/index.html', path: '/jobs/teaching/', label: 'Teaching', h1: 'Teaching Jobs in Odisha', title: 'Teaching Jobs in Odisha (OAVS, JNV, Guest Faculty, PGT/TGT) | Common Sense Odisha', desc: 'Verified Odisha and Central teaching vacancies: school teachers, college guest faculty, ITEP, OAVS, KVS, NVS and university posts.' },
  { slug: 'odisha-govt', rel: 'jobs/odisha-govt/index.html', path: '/jobs/odisha-govt/', label: 'Odisha Govt', h1: 'Odisha Govt Jobs', title: 'Odisha Govt Jobs (OPSC, OSSC, OSSSC, Police & Departments) | Common Sense Odisha', desc: 'Verified Government of Odisha recruitment notifications across OPSC, OSSC, OSSSC, Health, Higher Education and State Departments.' },
  { slug: 'central-govt', rel: 'jobs/central-govt/index.html', path: '/jobs/central-govt/', label: 'Central Govt', h1: 'Central Govt Jobs', title: 'Central Govt Jobs (UPSC, SSC, Railways, Banking, NVS/KVS) | Common Sense Odisha', desc: 'Verified Central Government recruitments for Odisha candidates across UPSC, SSC, RRB, IBPS, NVS, KVS and Central PSUs.' },
  { slug: 'district-walkin', rel: 'jobs/district-walkin/index.html', path: '/jobs/district-walkin/', label: 'District Walk-in', h1: 'District Walk-in Interviews (30 Districts)', title: 'Odisha District Walk-in Interviews & Collectorate Jobs | Common Sense Odisha', desc: 'Verified district-level walk-in interviews, NHM, Collectorate, university and block-level contractual openings across all 30 Odisha districts.' },
  { slug: 'private', rel: 'jobs/private/index.html', path: '/jobs/private/', label: 'Private', h1: 'Private Sector Jobs in Odisha', title: 'Verified Private Sector Jobs in Odisha (Direct Company Portals) | Common Sense Odisha', desc: 'Direct company career-portal openings for Odisha freshers and experienced graduates — zero placement fee advisory.' },
  { slug: 'apprenticeships', rel: 'jobs/apprenticeships/index.html', path: '/jobs/apprenticeships/', label: 'Apprenticeships', h1: 'Apprenticeships (NAPS / NATS)', title: 'Odisha & Central Apprenticeships (NAPS / NATS) | Common Sense Odisha', desc: 'Verified NAPS and NATS trade, technician and graduate apprenticeship openings with monthly stipend details.' }
];

for (const cat of JOB_CATEGORIES) {
  const navLinks = JOB_CATEGORIES.map((c) => {
    const active = c.slug === cat.slug;
    return `      <a class="jv-cat${active ? ' is-active' : ''}" href="${c.path}"${active ? ' aria-current="page"' : ''}>${esc(c.label)}</a>`;
  }).join('\n');
  const portalFallback = cat.slug ? '' : `

  <section id="cso-jobs-portal-root" class="cso-jobs-portal-root" aria-label="Live Jobs Publishing Portal" hidden>
    <div class="jp-root">
      <section class="jp-hero jp-hero--compact" aria-label="Verified Jobs &amp; Recruitment Notifications">
        <div class="jp-hero-top">
          <div class="jp-hero-copy">
            <h2 class="jp-hero-title">Verified Jobs &amp; Recruitment Notifications</h2>
            <p class="jp-hero-sub">Official Odisha State, Central, private and apprenticeship openings.</p>
          </div>
        </div>
      </section>
      <div class="cso-portal-skeleton" aria-busy="true" aria-label="Loading live recruitment data">
        <div class="cso-skel-bar"></div>
        <div class="cso-skel-grid"><div class="cso-skel-card"></div><div class="cso-skel-card"></div></div>
      </div>
    </div>
  </section>`;

  const jobsMain = `<div id="jobs-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-jobs-v466-root" class="jv-root" aria-label="${esc(cat.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(cat.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="jv-row2" aria-label="Jobs categories">
      <div class="jv-row2-cats">
${navLinks}
      </div>
    </nav>
    <div class="jv-grid" aria-busy="true"></div>
  </section>${portalFallback}
</main>
</div>`;

  const bodyAttrs = cat.slug
    ? `class="cso-portal-page" data-cso-portal="jobs" data-cso-jobs-cat="${cat.slug}"`
    : 'class="cso-portal-page" data-cso-portal="jobs"';

  write(cat.rel, page({
    title: cat.title,
    desc: cat.desc,
    canonical: `https://csodisha.com${cat.path}`,
    bodyAttrs,
    css: cat.slug ? [] : ['/assets/css/jobs-portal.css'],
    scripts: cat.slug
      ? ['/assets/js/jobs-v466.js']
      : ['/assets/js/article-mini-quiz.js', '/assets/js/jobs-portal.js', '/assets/js/jobs-v466.js'],
    main: jobsMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${cat.h1} — Common Sense Odisha`, url: `https://csodisha.com${cat.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

// ---------------- 5 Dedicated Exam Updates Routes (/exam-updates/ + 4 categories) ----------------
const EXAM_UPDATE_CATEGORIES = [
  { slug: '', rel: 'exam-updates/index.html', path: '/exam-updates/', label: 'All Updates', h1: 'Exam Updates, Admit Cards & Results', title: 'Exam Updates, Admit Cards, Answer Keys & Results | Common Sense Odisha', desc: 'Verified Odisha and Central exam dates, admit cards, official answer keys and results across OPSC, OSSC, OSSSC, BSE Odisha, CHSE and NTA.' },
  { slug: 'exam-dates', rel: 'exam-updates/exam-dates/index.html', path: '/exam-updates/exam-dates/', label: 'Exam Dates', h1: 'Odisha & Central Exam Dates', title: 'Odisha & Central Exam Dates & Schedules | Common Sense Odisha', desc: 'Verified exam calendars, prelims/mains timetables and revised exam dates for OPSC, OSSC, OSSSC, OTET, OSSTET and Central exams.' },
  { slug: 'admit-cards', rel: 'exam-updates/admit-cards/index.html', path: '/exam-updates/admit-cards/', label: 'Admit Cards', h1: 'Admit Cards & Hall Tickets', title: 'Admit Cards & Hall Tickets | Common Sense Odisha', desc: 'Official admit card download links, exam city slips and shift instructions for Odisha State and Central competitive exams.' },
  { slug: 'answer-keys', rel: 'exam-updates/answer-keys/index.html', path: '/exam-updates/answer-keys/', label: 'Answer Keys', h1: 'Official Answer Keys & Objections', title: 'Official Answer Keys & Objection Windows | Common Sense Odisha', desc: 'Provisional and final answer keys, response sheets and objection filing portals for Odisha and Central exams.' },
  { slug: 'results', rel: 'exam-updates/results/index.html', path: '/exam-updates/results/', label: 'Results', h1: 'Exam Results, Cut-offs & Merit Lists', title: 'Exam Results, Cut-offs & Merit Lists | Common Sense Odisha', desc: 'Verified Odisha and Central exam results, shortlist PDFs, cut-off marks and document verification schedules.' }
];

for (const ecat of EXAM_UPDATE_CATEGORIES) {
  const eNavLinks = EXAM_UPDATE_CATEGORIES.map((c) => {
    const active = c.slug === ecat.slug;
    return `      <a class="jv-cat${active ? ' is-active' : ''}" href="${c.path}"${active ? ' aria-current="page"' : ''}>${esc(c.label)}</a>`;
  }).join('\n');

  const examMain = `<div id="exam-updates-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-exam-updates-root" class="jv-root" aria-label="${esc(ecat.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(ecat.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="jv-row2" aria-label="Exam Updates categories">
      <div class="jv-row2-cats">
${eNavLinks}
      </div>
    </nav>
    <div class="jv-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;

  const eBodyAttrs = ecat.slug
    ? `class="cso-portal-page" data-cso-portal="exam-updates" data-cso-exam-cat="${ecat.slug}"`
    : 'class="cso-portal-page" data-cso-portal="exam-updates"';

  write(ecat.rel, page({
    title: ecat.title,
    desc: ecat.desc,
    canonical: `https://csodisha.com${ecat.path}`,
    bodyAttrs: eBodyAttrs,
    css: [],
    scripts: ['/assets/js/exam-updates-v474.js'],
    main: examMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${ecat.h1} — Common Sense Odisha`, url: `https://csodisha.com${ecat.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

// ---------------- Utilities hub ----------------
const odishaHubBlock = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-atlas-block.part'), 'utf8');
const utilMain = `<main id="main-content" class="cso-util-main">
  <section class="cso-util-hero">
    <h1>Student Utilities</h1>
    <p>Four free, on-device tools for Odisha job and scheme applicants. No sign-in, no uploads to any server.</p>
  </section>
  <nav class="cso-util-jump" aria-label="Utilities">
    <a href="#age-calculator">Age-on-Cutoff Calculator</a>
    <a href="#photo-resizer">Photo &amp; Signature Resizer</a>
    <a href="#schemes-finder">Schemes Eligibility Finder</a>
    <a href="#odisha-atlas">30-District &amp; 314-Block Atlas</a>
  </nav>
  <section id="age-calculator" class="cso-util-section"><h2>1. Age-on-Cutoff Calculator</h2><div class="cso-util-card"><div id="cso-age-cutoff-root"></div></div></section>
  <section id="photo-resizer" class="cso-util-section"><h2>2. Photo &amp; Signature Resizer</h2><div class="cso-util-card"><section id="cso-photo-signature-resizer-root" class="cso-psr-root" aria-label="Photo and signature resizer for OPSC, OSSC, OSSSC, SSC and IBPS"></section></div></section>
  <section id="schemes-finder" class="cso-util-section"><h2>3. Schemes &amp; Scholarship Eligibility Finder</h2>
    <div class="cso-util-card">
      <section id="cso-schemes-eligibility-finder-root" class="cso-sef-root" aria-label="Interactive Odisha Govt Scheme Eligibility Finder"></section>
      <section id="cso-scholarship-aid-finder-root" class="cso-saf-root" aria-label="Interactive Odisha State Scholarship and Student Aid Finder"></section>
    </div>
  </section>
${odishaHubBlock}
</main>`;
write('utilities/index.html', page({
  title: 'Student Utilities — Age Calculator, Photo Resizer, Eligibility Finder, Odisha Atlas | Common Sense Odisha',
  desc: 'Free on-device tools: age-on-cutoff calculator, photo & signature resizer for OPSC/OSSC/OSSSC/SSC/IBPS, schemes eligibility finder and the 30-district, 314-block Odisha atlas.',
  canonical: 'https://csodisha.com/utilities/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="utilities"',
  scripts: [
    '/assets/js/age-cutoff-calculator.js', '/assets/js/photo-signature-resizer.js', '/assets/js/schemes-eligibility-finder.js',
    '/assets/js/scholarship-aid-finder.js', '/assets/js/odisha-districts.js', '/assets/js/odisha-district-filter.js', '/assets/js/odisha-admin-directory.js', '/assets/js/odisha-special-hub.js'
  ],
  css: ['/assets/css/student-utilities.css'],
  main: utilMain
}));

// ---------------- v477 Study Library Ecosystem (/study-library/ + 6 curated sections + CSO Vidya Daan) ----------------
const STUDY_V477_PAGES = [
  { key: 'all', rel: 'study-library/index.html', path: '/study-library/', label: 'All Resources', h1: 'Study Library — School & Exam Desk', title: 'Study Library — CSO School Desk (Nursery–12), Notes, GK, CA PDFs, Syllabus & PYQs | Common Sense Odisha', desc: 'Comprehensive Odisha school (Nursery–12 SCERT/BSE/CHSE/NCERT) and competitive exam study library: subject notes, Odisha GK, Current Affairs PDFs, syllabus, PYQs and CSO Vidya Daan.' },
  { key: 'school', rel: 'study-library/school/index.html', path: '/study-library/school/', label: 'School Desk (N–12)', h1: 'CSO School Desk (Nursery–12)', title: 'CSO School Desk (Nursery–12) — SCERT, BSE Odisha, CHSE +2 & NCERT PDFs | Common Sense Odisha', desc: 'NEP 5+3+3+4 school textbooks, chapter notes, bagless worksheets and board sample papers for Nursery to Class 12 across SCERT/BSE Odisha, CHSE (+2) and NCERT/CBSE.' },
  { key: 'notes', rel: 'study-library/notes/index.html', path: '/study-library/notes/', label: 'Subject Notes', h1: 'Subject-Wise Study Notes', title: 'Subject-Wise Study Notes — Odisha GK, Odia Grammar, GS, Math & Pedagogy | Common Sense Odisha', desc: 'Bilingual subject-wise notes for Odisha GK & History, Odia Language & Translation, General Studies, Arithmetic & DI, Reasoning, Computer Practical and Pedagogy.' },
  { key: 'gk', rel: 'study-library/gk/index.html', path: '/study-library/gk/', label: 'GK Bank', h1: 'Odisha & India General Knowledge (GK)', title: 'Odisha 30-District GK, Rivers, GI Tags & India Static GK Bank | Common Sense Odisha', desc: 'Static Odisha 30-district facts, rivers & dams, temples & heritage, GI tags, and India & World GK compendiums for OPSC, OSSC, OSSSC and teaching exams.' },
  { key: 'current-affairs', rel: 'study-library/current-affairs/index.html', path: '/study-library/current-affairs/', label: 'Current Affairs PDFs', h1: 'Current Affairs (PDFs & Capsules)', title: 'Odisha & National Current Affairs PDFs (Monthly, Weekly & Budget) | Common Sense Odisha', desc: 'PDF-first Odisha and National Current Affairs compilations, weekly capsules, Odisha Budget & Economic Survey notes with online reader and direct download.' },
  { key: 'syllabus', rel: 'study-library/syllabus/index.html', path: '/study-library/syllabus/', label: 'Syllabus', h1: 'Exam Syllabus & Marking Pattern', title: 'Exam Syllabus & Marking Pattern (OPSC, OSSC, OSSSC, OTET, OSSTET, CTET) | Common Sense Odisha', desc: 'Verified exam syllabi, total marks, duration, negative marking patterns and updated syllabus notices for Odisha State and Central exams.' },
  { key: 'pyqs', rel: 'study-library/pyqs/index.html', path: '/study-library/pyqs/', label: 'PYQs', h1: 'Previous Year Question Papers (PYQs)', title: 'Previous Year Question Papers (PYQs) — OPSC, OSSC, OSSSC, BSE & Central | Common Sense Odisha', desc: 'Shift-wise and year-wise official previous year question paper PDFs and solved keys for Odisha State and Central competitive exams.' },
  { key: 'pyqs', rel: 'study-library/pyq/index.html', path: '/study-library/pyqs/', label: 'PYQs', h1: 'Previous Year Question Papers (PYQs)', title: 'Previous Year Question Papers (PYQs) | Study Library | Common Sense Odisha', desc: 'Previous year question papers, answer keys and PYQ trend analysis for Odisha and national exams.' }
];

const STUDY_NAV_ITEMS = STUDY_V477_PAGES.filter((p) => p.rel !== 'study-library/pyq/index.html');
for (const sp of STUDY_V477_PAGES) {
  const secLinks = STUDY_NAV_ITEMS.map((item) => {
    const active = item.key === sp.key;
    return `        <a class="jv-cat${active ? ' is-active' : ''}" href="${item.path}"${active ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`;
  }).join('\n');

  const studyMain = `<div id="study-v477-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-study-v477-root" class="jv-root sl-root" data-study-section="${sp.key}" aria-label="${esc(sp.h1)}">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">${esc(sp.h1)}</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="sl-cta-pill" href="/study-library/share/">+ Share / Request →</a>
    </div>
    <div class="sl-filter-row">
      <nav class="sl-sec-pills" aria-label="Study Library sections">
${secLinks}
      </nav>
      <div class="sl-right-tools">
        <button type="button" class="sl-pack-pill" id="csoMyStudyPackBtn">🎒 My Study Pack (0)</button>
      </div>
    </div>
    <section class="sl-pack-panel" aria-label="My Study Pack" hidden></section>
    <div class="sl-kits-host" hidden></div>
    <div class="sl-context-host"></div>
    <div class="sl-callout-host"></div>
    <div class="sl-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;

  write(sp.rel, page({
    title: sp.title,
    desc: sp.desc,
    canonical: `https://csodisha.com${sp.path}`,
    bodyAttrs: `class="cso-portal-page" data-cso-portal="study-library" data-cso-study-sec="${sp.key}"`,
    css: ['/assets/css/study-library-v477.css'],
    scripts: ['/assets/js/study-library-v477.js'],
    main: studyMain,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${sp.h1} — Common Sense Odisha`, url: `https://csodisha.com${sp.path}`, isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
  }));
}

const vidyaDaanMain = `<div id="vidya-daan-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-vidya-daan-root" class="jv-root vd-root" aria-label="CSO Vidya Daan — Share and Request Notes">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">CSO Vidya Daan — Share &amp; Request Notes</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="sl-cta-pill sl-cta-pill--alt" href="/study-library/">← Back to Study Library</a>
    </div>
    <div class="vd-tabs" role="tablist" aria-label="CSO Vidya Daan modes"></div>
    <div class="vd-host"></div>
  </section>
</main>
</div>`;
write('study-library/share/index.html', page({
  title: 'CSO Vidya Daan — Share & Request Notes, Books & PYQs | Common Sense Odisha',
  desc: 'Community study sharing desk for Odisha students and teachers: upload verified PDFs up to 15 MB with live duplicate check, earn district credit, or request notes & PYQs on the Community Wishlist.',
  canonical: 'https://csodisha.com/study-library/share/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="study-vidya-daan"',
  css: ['/assets/css/study-library-v477.css'],
  scripts: ['/assets/js/study-vidya-daan-v477.js'],
  main: vidyaDaanMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'CSO Vidya Daan — Share & Request Notes', url: 'https://csodisha.com/study-library/share/' }
}));

// ---------------- v475 Careers hub (/careers/) + Career by Qualification (/careers/by-qualification/) ----------------
const careersHubMain = `<div id="careers-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-careers-hub-root" class="jv-root ch-root" aria-label="Career Insights — Blog and Updates">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Career Insights</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="ch-cta-pill" href="/careers/by-qualification/">Explore by Qualification (What Can I Be?) →</a>
    </div>
    <div class="ch-filter-strip">
      <div class="ch-pillars" role="group" aria-label="Pursuit and growth pillars"></div>
      <div class="ch-right">
        <div class="ch-formats" role="group" aria-label="Format"></div>
        <label class="cso-sr-only" for="chStage">Life stage</label>
        <select id="chStage" class="ch-stage"></select>
      </div>
    </div>
    <section class="ch-pinned" aria-label="Pinned and featured" hidden></section>
    <div class="jv-grid ch-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('careers/index.html', page({
  title: 'Career Insights — Updates, Trends & Lifelong Guides | Common Sense Odisha',
  desc: 'A lifelong career blog and update portal for Odisha: career updates, trends, lifelong guides and six pursuit pillars — plus Career by Qualification (What Can I Be?).',
  canonical: 'https://csodisha.com/careers/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="careers"',
  css: ['/assets/css/careers-v475.css'],
  scripts: ['/assets/js/careers-hub-v475.js'],
  main: careersHubMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Career Insights — Common Sense Odisha', url: 'https://csodisha.com/careers/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

const careersQualMain = `<div id="careers-qual-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-career-qual-root" class="jv-root cq-root" aria-label="Career by Qualification — What Can I Be?">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">What Can I Be? <span class="cq-or">ମୁଁ କ'ଣ ହୋଇପାରିବି?</span></h1></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
      <a class="ch-cta-pill" href="/careers/">Career Blogs &amp; Updates →</a>
    </div>
    <p class="cq-intro">Pick your qualification, then your stream — see direct roles, next courses, modern skills and public-service gateways in one place.</p>
    <p class="cq-step-label">Step 1 · Your qualification &amp; stream</p>
    <div class="cq-qual-pills" role="group" aria-label="Qualification level"></div>
    <div class="cq-stream-pills" role="group" aria-label="Stream" hidden></div>
    <aside class="cq-compare-tray" aria-label="Pathway comparison" hidden></aside>
    <p class="cq-step-label">Step 2 · Your pathways</p>
    <div class="cq-results" aria-live="polite"></div>
  </section>
</main>
</div>`;
write('careers/by-qualification/index.html', page({
  title: 'Career by Qualification — What Can I Be? | Common Sense Odisha',
  desc: 'Choose your qualification (10th, +2, ITI, Diploma, Graduate, Postgraduate) and stream to see direct roles, next courses, modern skills and public-service gateways in Odisha.',
  canonical: 'https://csodisha.com/careers/by-qualification/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="careers-qualification"',
  css: ['/assets/css/careers-v475.css'],
  scripts: ['/assets/js/career-qualification-v475.js'],
  main: careersQualMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Career by Qualification — What Can I Be?', url: 'https://csodisha.com/careers/by-qualification/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

// ---------------- v476 Unstacked Schemes & Benefits Hub (/schemes/) + Dedicated Finders ----------------
const schemesHubMain = `<div id="schemes-hub-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-schemes-hub-root" class="jv-root sh-root" aria-label="Schemes and Benefits Directory">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Schemes &amp; Benefits</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <div class="sh-filter-strip">
      <div class="sh-domains" role="group" aria-label="Welfare domains"></div>
      <div class="sh-actions-right">
        <label class="cso-sr-only" for="shBeneficiary">Beneficiary group</label>
        <select id="shBeneficiary" class="sh-select" aria-label="Beneficiary group"></select>
        <a class="sh-cta-pill" href="/schemes/eligibility-checker/">Check Eligibility →</a>
        <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/scholarship-finder/">Scholarship Finder →</a>
      </div>
    </div>
    <div class="sh-grid" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/index.html', page({
  title: 'Schemes & Benefits — Odisha State & Central Welfare Directory | Common Sense Odisha',
  desc: 'Verified Odisha State and Central Government welfare schemes, scholarships, Subhadra Yojana, CM-KISAN, GJAY health cover, eligibility checklists and direct .gov.in portals.',
  canonical: 'https://csodisha.com/schemes/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/schemes-hub-v476.js'],
  main: schemesHubMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Schemes & Benefits — Common Sense Odisha', url: 'https://csodisha.com/schemes/', isPartOf: { '@type': 'WebSite', name: 'Common Sense Odisha', url: 'https://csodisha.com/' } }
}));

const schemeEligMain = `<div id="scheme-elig-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-scheme-elig-root" class="jv-root se-root" aria-label="Check Scheme Eligibility">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Check Scheme Eligibility</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="sf-cross-nav" aria-label="Schemes quick links">
      <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/">← All Schemes &amp; Benefits</a>
      <a class="sh-cta-pill" href="/schemes/scholarship-finder/">🎓 Odisha Scholarship Finder (AY 2026–27) →</a>
    </nav>
    <div class="sf-controls-panel se-controls"></div>
    <div class="se-results" aria-live="polite" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/eligibility-checker/index.html', page({
  title: 'Check Scheme Eligibility — Odisha & Central Welfare Checker | Common Sense Odisha',
  desc: 'Interactive bilingual (EN / ଓଡ଼ିଆ) eligibility checker for Odisha State & Central welfare schemes including Subhadra Yojana, CM-KISAN, GJAY, MBPY, Startup Odisha and PM Surya Ghar.',
  canonical: 'https://csodisha.com/schemes/eligibility-checker/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes-eligibility"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/scheme-eligibility-v476.js'],
  main: schemeEligMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Odisha Scheme Eligibility Checker — Common Sense Odisha', url: 'https://csodisha.com/schemes/eligibility-checker/', applicationCategory: 'GovernmentService', operatingSystem: 'Any' }
}));

const scholarshipFinderMain = `<div id="scholarship-finder-shell" class="cso-jobs-shell">
<main id="main-content" class="cso-v466-main">
  <section id="cso-scholarship-finder-root" class="jv-root sf-root" aria-label="Odisha Scholarship Finder AY 2026-27">
    <div class="jv-row1">
      <div class="jv-row1-head"><h1 class="jv-h1">Odisha Scholarship Finder (AY 2026–27)</h1><span class="jv-count-pill">…</span></div>
      <div id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"></div>
    </div>
    <nav class="sf-cross-nav" aria-label="Scholarship finder quick links">
      <a class="sh-cta-pill sh-cta-pill--alt" href="/schemes/">← All Schemes &amp; Benefits</a>
      <a class="sh-cta-pill" href="/schemes/eligibility-checker/">✅ Check Scheme Eligibility →</a>
    </nav>
    <div class="sf-controls-panel sf-controls"></div>
    <div class="sf-results" aria-live="polite" aria-busy="true"></div>
  </section>
</main>
</div>`;
write('schemes/scholarship-finder/index.html', page({
  title: 'Odisha Scholarship Finder (AY 2026–27) — OSSP & NSP Deadlines | Common Sense Odisha',
  desc: 'Find eligible Odisha State Scholarship Portal (OSSP) and National Scholarship Portal (NSP) scholarships for AY 2026–27 with bilingual details, .ics deadline reminders and official portals.',
  canonical: 'https://csodisha.com/schemes/scholarship-finder/',
  bodyAttrs: 'class="cso-portal-page" data-cso-portal="schemes-scholarship"',
  css: ['/assets/css/schemes-v476.css'],
  scripts: ['/assets/js/ics-calendar-export.js', '/assets/js/scholarship-finder-v476.js'],
  main: scholarshipFinderMain,
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Odisha Scholarship Finder (AY 2026–27) — Common Sense Odisha', url: 'https://csodisha.com/schemes/scholarship-finder/', applicationCategory: 'EducationalApplication', operatingSystem: 'Any' }
}));

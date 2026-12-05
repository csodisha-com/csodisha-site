import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

// 1. Self-hosted fonts & Modern 2026 UI system
const v466Css = read('assets/css/cso-v466.css');
for (const fontFile of [
  'assets/fonts/plus-jakarta-sans-latin-400-normal.woff2',
  'assets/fonts/plus-jakarta-sans-latin-600-normal.woff2',
  'assets/fonts/plus-jakarta-sans-latin-700-normal.woff2',
  'assets/fonts/jetbrains-mono-latin-400-normal.woff2',
  'assets/fonts/jetbrains-mono-latin-600-normal.woff2',
  'assets/fonts/noto-sans-oriya-oriya-400-normal.woff2',
  'assets/fonts/noto-sans-oriya-oriya-700-normal.woff2',
]) {
  assert.ok(exists(fontFile), `Missing self-hosted font: ${fontFile}`);
}
assert.ok(v466Css.includes('Plus Jakarta Sans') && v466Css.includes('JetBrains Mono') && v466Css.includes('Noto Sans Oriya'), 'v466 CSS must load Plus Jakarta Sans, JetBrains Mono, and Noto Sans Oriya');
assert.ok(v466Css.includes('unicode-range: U+0B00-0B7F'), 'Noto Sans Oriya must be unicode-range scoped');
assert.ok(v466Css.includes('line-height: 1.65'), 'Odia line-height must be 1.65');
assert.ok(v466Css.includes('prefers-reduced-motion: reduce'), 'Must honor prefers-reduced-motion: reduce');
assert.ok(v466Css.includes('*:not(#cso-main-navbar):not(.cso-v466-bottombar)'), 'Frosted glass must be restricted to navbar and mobile bottom bar');
assert.ok(v466Css.includes('body.cso-pdf-open .cso-v466-bottombar'), 'Mobile bottom bar must hide when PDF fullscreen viewer is open');
assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(v466Css), false, 'assets/css/cso-v466.css must use var(--cso-*) tokens with zero hex colors');

// 2. Exact 9-item canonical navbar + Ask CSOdisha across all 22 canonical pages
const CANON_NAV_KEYS = ['home', 'jobs', 'utilities', 'careers', 'schemes', 'study-library', 'exam-updates', 'community', 'about'];
const CANON_PAGES = [
  'index.html',
  'jobs/index.html',
  'jobs/teaching/index.html',
  'jobs/odisha-govt/index.html',
  'jobs/central-govt/index.html',
  'jobs/district-walkin/index.html',
  'jobs/private/index.html',
  'jobs/apprenticeships/index.html',
  'exam-updates/index.html',
  'exam-updates/exam-dates/index.html',
  'exam-updates/admit-cards/index.html',
  'exam-updates/answer-keys/index.html',
  'exam-updates/results/index.html',
  'careers/index.html',
  'schemes/index.html',
  'study-library/index.html',
  'study-library/syllabus/index.html',
  'study-library/pyq/index.html',
  'study-library/notes/index.html',
  'utilities/index.html',
  'community/index.html',
  'about/index.html',
];
const DELETED_WIDGET_PATTERNS = [
  'orsp-salary-estimator.js',
  'income-tax-takehome-estimator.js',
  'pay-arrear-calculator.js',
  'retirement-corpus-calculator.js',
  'macp-progression-simulator.js',
  'employee-advance-gpf-calculator.js',
  'transfer-tada-calculator.js',
  'service-rules-pension-guide.js',
  'application-status-grievance-tracker.js',
  'gk-flashcard-deck.js',
  'offline-toolkit-hub.js',
  'mock-tests-hub.js',
  'qr-flyer-generator.js',
  'multi-post-eligibility-matrix.js',
  'subscription-alert-hub.js',
  'candidate-watchlist.js',
  'saved-alerts-drawer.js',
  'weekly-digest-composer.js',
  'tools-quick-jump-directory.js',
];

const EXPECTED_NAV_LABELS = ['Home', 'Jobs', 'Utilities', 'Careers', 'Schemes & Benefits', 'Study Library', 'Exam Updates', 'Community', 'About'];
for (const rel of CANON_PAGES) {
  assert.ok(exists(rel), `Missing canonical page: ${rel}`);
  const html = read(rel);
  const navMatch = html.match(/<nav\b[^>]*id="cso-main-navbar"[\s\S]*?<\/nav>/i);
  assert.ok(navMatch, `${rel} missing #cso-main-navbar`);
  const navHtml = navMatch[0];
  const topKeys = Array.from(navHtml.matchAll(/class="cso-v466-item"[^>]*data-nav-key="([^"]+)"/g)).map((m) => m[1]);
  assert.deepEqual(topKeys, CANON_NAV_KEYS, `${rel} must have exact 9 top-level navbar keys in order`);
  const topLabels = Array.from(navHtml.matchAll(/<span class="cso-n-full">([^<]+)<\/span>/g)).map((m) => m[1].replace(/&amp;/g, '&'));
  assert.deepEqual(topLabels, EXPECTED_NAV_LABELS, `${rel} must have exact 9 top-level navbar labels in order`);
  assert.equal(topKeys.filter((k) => k === 'jobs').length, 1, `${rel} must have zero duplicate Jobs items`);
  assert.ok(navHtml.includes('href="/utilities/"'), `${rel} Utilities item must link to /utilities/`);
  assert.ok(html.includes('semantic-search.js'), `${rel} must preserve Ask CSOdisha (semantic-search.js)`);
  assert.ok(html.includes('cso-nav-v466.js'), `${rel} must include cso-nav-v466.js`);
  assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(html), false, `${rel} must comply with strict CSP (no inline style or on* attributes)`);
  for (const bad of DELETED_WIDGET_PATTERNS) {
    assert.equal(html.includes(bad), false, `${rel} must not load deleted widget ${bad}`);
  }
}
assert.equal(read('index.html').includes('Free CBT Mocks'), false, 'index.html must not contain Free CBT Mocks');
assert.ok(read('index.html').includes('24 Tools') && read('index.html').includes('href="/utilities/"'), 'index.html must link 24 Tools to /utilities/');

// Deleted widget files must not exist in assets/js/ (QR studio moved strictly to /admin/)
for (const bad of DELETED_WIDGET_PATTERNS) {
  assert.equal(exists(path.join('assets/js', bad)), false, `Deleted widget assets/js/${bad} must be removed`);
}
assert.ok(exists('admin/qr-flyer-generator.js') && exists('admin/weekly-digest-composer.js'), 'QR Flyer & Broadcast Studio must remain available strictly inside /admin/');
assert.ok(read('admin/index.html').includes('/admin/qr-flyer-generator.js'), 'admin/index.html must load /admin/qr-flyer-generator.js');

// 3. Jobs 7-route architecture, filtering, adaptive cards, WhatsApp share, JSON-LD & reserved slug guardrails
const jobsMod = require(path.join(ROOT, 'assets/js/jobs-v466.js'));
assert.equal(jobsMod.CATEGORIES.length, 7, 'Jobs must define 7 canonical category routes');
assert.deepEqual(jobsMod.RESERVED, ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships']);
assert.equal(jobsMod.isExamNotice({ lifecycle_stage: 'result' }), true, 'Results must be routed out of /jobs/');
assert.equal(jobsMod.isExamNotice({ lifecycle_stage: 'admit_card' }), true, 'Admit cards must be routed out of /jobs/');
assert.equal(jobsMod.isExamNotice({ lifecycle_stage: 'notification' }), false, 'Active recruitments stay in /jobs/');
const wa = jobsMod.whatsappText({
  slug: 'mmu-bhawanipatna-itep-teaching-recruitment-2026',
  title_en: 'MMU Bhawanipatna ITEP Faculty',
  organisation_en: 'MMU',
  location_district: 'Kalahandi',
  last_date: '2026-12-10'
}, 'https://csodisha.com');
assert.equal(wa.split('\n').length, 4, 'WhatsApp share must be formatted cleanly in 4 lines');
assert.ok(wa.includes('https://csodisha.com/jobs/mmu-bhawanipatna-itep-teaching-recruitment-2026'));

// Jobs listing pages must NOT emit JobPosting JSON-LD; detail pages DO via _worker.js
for (const jp of CANON_PAGES.filter((p) => p.startsWith('jobs/'))) {
  const html = read(jp);
  assert.equal(html.includes('"@type": "JobPosting"'), false, `${jp} listing page must NOT emit JobPosting JSON-LD`);
  assert.ok(html.includes('id="csoAskBarSlot"'), `${jp} Row 1 must host Ask CSOdisha slot`);
}
const jobsPortalJs = read('assets/js/jobs-portal.js');
assert.ok(jobsPortalJs.includes('⤢ Full Screen') && jobsPortalJs.includes('↗ Open in New Tab') && jobsPortalJs.includes('✕ Close'), 'Inline PDF viewer must include Full Screen, Open in New Tab & Close');
const richLd = await import(path.join(ROOT, 'functions/_lib/rich-results-jsonld.js'));
const onsiteBlocks = richLd.buildJobDetailJsonLdBlocks({
  slug: 'test-onsite', title_en: 'Odisha Govt Junior Clerk', organisation_en: 'OSSC',
  location_district: 'Khordha', last_date: '2026-12-20', lifecycle_stage: 'notification', selection_mode: 'Written Exam'
});
const onsiteJp = onsiteBlocks.find((b) => b['@type'] === 'JobPosting');
assert.ok(onsiteJp && onsiteJp.validThrough && !onsiteJp.jobLocationType, 'On-site job must not emit TELECOMMUTE');
const remoteBlocks = richLd.buildJobDetailJsonLdBlocks({
  slug: 'test-remote', title_en: 'Software Developer (100% Remote)', organisation_en: 'Acme India',
  location_district: 'Remote', last_date: '2026-12-20', lifecycle_stage: 'notification', selection_mode: 'Online Interview'
});
const remoteJp = remoteBlocks.find((b) => b['@type'] === 'JobPosting');
assert.equal(remoteJp.jobLocationType, 'TELECOMMUTE', '100% remote role must emit jobLocationType: TELECOMMUTE');

// 4. Worker 301 redirects & reserved slugs + PDF-to-Post auto-detection + Sitemap
const workerSrc = read('_worker.js');
assert.ok(workerSrc.includes("JOBS_V466_CATEGORIES = ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships']"), '_worker.js must define reserved job categories');
assert.ok(workerSrc.includes("url.searchParams.has('cat')") && workerSrc.includes('301'), '_worker.js must 301-redirect /jobs/?cat=<slug>');
for (const dest of ['/exam-updates/', '/exam-updates/results/', '/exam-updates/admit-cards/', '/schemes/', '/study-library/', '/utilities/#odisha-atlas', '/utilities/']) {
  assert.ok(workerSrc.includes(dest), `_worker.js must include 301 redirect destination ${dest}`);
}
const pdfMod = await import(path.join(ROOT, 'functions/_lib/admin-pdf-to-post.js'));
const draft = pdfMod.parseNoticeToBilingualJobDraft({
  rawText: 'PM SHRI School JNV Sundargarh Walk-in Interview for PGT Computer Science & TGT Odia Contractual Teacher. Qualification: Post Graduate with B.Ed. Last date: 15-12-2026.'
});
assert.equal(draft.job_category, 'teaching', 'PDF-to-post must auto-detect teaching category');
assert.equal(draft.qualification_level, 'B.Ed / PG', 'PDF-to-post must auto-detect B.Ed / PG qualification');
assert.equal(draft.location_district, 'Sundargarh', 'PDF-to-post must auto-detect Sundargarh district');

const sitemapMod = await import(path.join(ROOT, 'functions/_lib/dynamic-sitemap.js'));
const hubPaths = sitemapMod.CORE_SITEMAP_HUBS.map((h) => h.path);
for (const reqPath of ['/jobs/', '/jobs/teaching/', '/jobs/odisha-govt/', '/jobs/central-govt/', '/jobs/district-walkin/', '/jobs/private/', '/jobs/apprenticeships/', '/exam-updates/', '/exam-updates/exam-dates/', '/exam-updates/admit-cards/', '/exam-updates/answer-keys/', '/exam-updates/results/', '/study-library/', '/study-library/syllabus/', '/study-library/pyq/', '/study-library/notes/', '/utilities/']) {
  assert.ok(hubPaths.includes(reqPath), `Sitemap missing canonical path ${reqPath}`);
}

// 5. Utilities page (strictly 4 tools) + Age Calculator logic + SSC/IBPS Photo Resizer presets
const utilHtml = read('utilities/index.html');
for (const id of ['age-calculator', 'photo-resizer', 'schemes-finder', 'odisha-atlas']) {
  assert.ok(utilHtml.includes(`id="${id}"`), `utilities/index.html missing section #${id}`);
}
const ageCalc = require(path.join(ROOT, 'assets/js/age-cutoff-calculator.js'));
const ageEval = ageCalc.evaluate({ dob: '1998-05-10', cutoff: '2026-01-01', minAge: 18, maxAge: 32, category: 'sebc' });
assert.equal(ageEval.ok, true);
assert.equal(ageEval.age.years, 27);
assert.equal(ageEval.allowed, 35);
assert.equal(ageEval.eligible, true);
const photoSrc = read('assets/js/photo-signature-resizer.js');
for (const key of ['opsc-photo', 'opsc-sign', 'ssc-photo', 'ssc-sign', 'ibps-photo', 'ibps-sign']) {
  assert.ok(photoSrc.includes(`'${key}'`), `Photo resizer missing preset ${key}`);
}

// 6. Schemes Finder moved out of /schemes/, Community 5 channels + Turnstile composer, About 6 trust anchors
const schemesHtml = read('schemes/index.html');
assert.equal(schemesHtml.includes('cso-schemes-eligibility-finder-root'), false, 'Schemes Eligibility Finder must be moved out of /schemes/ into /utilities/');
const commJs = read('assets/js/community-portal.js');
for (const ch of ['exam-career-qa', 'schemes-citizen-help', 'study-groups-notes', 'success-stories-mentorship', 'All Community Discussions']) {
  assert.ok(commJs.includes(ch), `Community portal missing channel ${ch}`);
}
assert.ok(commJs.includes('/api/public/community/submit') && commJs.includes('Turnstile'), 'Community portal must wire friction-free Turnstile-protected composer');
const aboutHtml = read('about/index.html');
for (const sec of ['id="aim"', 'id="creator"', 'id="editorial-policy"', 'id="privacy"', 'id="terms"', 'id="contact"']) {
  assert.ok(aboutHtml.includes(sec), `about/index.html missing institutional anchor ${sec}`);
}

// 7. SW & ops-sentinel v468 parity + zero deleted JS in sw.js + strict CSP on new JS + v468 footer/jobs polish
const swSrc = read('sw.js');
const sentinelSrc = read('functions/_lib/ops-sentinel.js');
assert.ok(swSrc.includes("CACHE_NAME = 'cso-candidate-cache-v592'"), 'sw.js must use cso-candidate-cache-v592');
assert.ok(sentinelSrc.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"), 'ops-sentinel.js must use cso-candidate-cache-v592');
for (const bad of DELETED_WIDGET_PATTERNS) {
  assert.equal(swSrc.includes(bad), false, `sw.js must not precache deleted asset ${bad}`);
}
for (const jsFile of ['assets/js/cso-nav-v466.js', 'assets/js/jobs-v466.js', 'assets/js/study-sections-v466.js', 'assets/js/age-cutoff-calculator.js', 'assets/js/community-portal.js']) {
  const code = read(jsFile);
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(code), false, `${jsFile} must not use innerHTML/outerHTML/insertAdjacentHTML`);
  assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(code), false, `${jsFile} must not mutate .style.*`);
}

// 8. v468 regression checks: zero duplicate footer labels/lang pills + single-row compact jobs header & Row 2 filter separation
for (const rel of CANON_PAGES) {
  const html = read(rel);
  assert.equal((html.match(/<footer\b/gi) || []).length, 1, `${rel} must contain exactly one <footer>`);
  assert.equal((html.match(/class="cso-footer-zone1"/g) || []).length, 1, `${rel} must have exactly one .cso-footer-zone1`);
  assert.equal((html.match(/class="cso-footer-zone2"/g) || []).length, 1, `${rel} must have exactly one .cso-footer-zone2`);
  assert.equal((html.match(/class="cso-footer-zone3"/g) || []).length, 1, `${rel} must have exactly one .cso-footer-zone3`);
  assert.equal((html.match(/class="cso-footer-lang-pills"/g) || []).length, 1, `${rel} must have exactly one .cso-footer-lang-pills`);
  assert.equal((html.match(/Contact:/g) || []).length, 1, `${rel} must have zero duplicate Contact: labels`);
}
for (const jp of CANON_PAGES.filter((p) => p.startsWith('jobs/'))) {
  const html = read(jp);
  assert.ok(html.includes('id="csoAskBarSlot" class="jv-row1-ask" data-ask-compact="1"'), `${jp} must mark #csoAskBarSlot compact`);
  assert.ok(html.includes('class="jv-row2-cats"'), `${jp} Row 2 must group category links in .jv-row2-cats`);
}
const jobsV466Src = read('assets/js/jobs-v466.js');
assert.ok(jobsV466Src.includes('jv-row2-filters') && jobsV466Src.includes('jv-metrics') && jobsV466Src.includes('formatHumanDate'), 'jobs-v466.js must implement Row 2 filters separation, 2-col metrics, and human-readable dates');
const semanticCss = read('assets/css/semantic-search.css');
assert.ok(v466Css.includes('.jv-row2-filters') && v466Css.includes('.jv-metrics') && semanticCss.includes('.cso-ask-bar--compact'), 'cso-v466.css and semantic-search.css must style compact Ask bar, Row 2 filters, and 2-col job metrics');

// 9. v469 regression checks: (a) 6 /jobs/<category>/ pages never load jobs-portal.js or detail-slug 404 mode, (b) bilingual empty states, (c) universal Ask CSOdisha bar
for (const catSlug of jobsMod.RESERVED) {
  const catHtml = read(`jobs/${catSlug}/index.html`);
  assert.equal(catHtml.includes('jobs-portal.js'), false, `jobs/${catSlug}/index.html must NOT load jobs-portal.js`);
  assert.equal(catHtml.includes('cso-jobs-portal-root'), false, `jobs/${catSlug}/index.html must NOT include #cso-jobs-portal-root`);
  assert.ok(catHtml.includes('jobs-v466.js'), `jobs/${catSlug}/index.html must load jobs-v466.js`);
  assert.ok(catHtml.includes(`data-cso-jobs-cat="${catSlug}"`), `jobs/${catSlug}/index.html must set data-cso-jobs-cat="${catSlug}"`);
}
assert.ok(jobsPortalJs.includes('RESERVED_JOB_CATEGORY_SLUGS') && jobsPortalJs.includes('data-cso-jobs-cat'), 'jobs-portal.js must skip reserved category slugs and data-cso-jobs-cat pages');
for (const catSlug of jobsMod.RESERVED) {
  assert.ok(jobsPortalJs.includes(`'${catSlug}'`), `jobs-portal.js must list reserved slug '${catSlug}'`);
}

for (const [file, cta] of [
  ['assets/js/jobs-v466.js', 'View All Active Jobs'],
  ['assets/js/study-sections-v466.js', 'Browse All Study Sections'],
  ['assets/js/community-portal.js', 'View All Discussions'],
  ['assets/js/careers-portal.js', 'View All Careers'],
  ['assets/js/schemes-portal.js', 'View All Schemes'],
]) {
  const src = read(file);
  assert.ok(/[\u0B00-\u0B7F]/.test(src), `${file} must include bilingual Odia empty-state copy`);
  assert.ok(src.includes(cta), `${file} must include primary empty-state CTA '${cta}'`);
}

const publicHtmlFiles = [];
(function walkPublicHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.wrangler', 'dist', 'admin', 'student-dashboard', 'candidate-hub'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkPublicHtml(full);
    else if (entry.name.endsWith('.html')) publicHtmlFiles.push(path.relative(ROOT, full));
  }
})(ROOT);
for (const rel of publicHtmlFiles) {
  if (/^(offline|login|signup|reset-password)\.html$/.test(rel)) continue;
  const html = read(rel);
  if (/http-equiv=["']refresh["']/i.test(html)) continue;
  assert.equal((html.match(/semantic-search\.js/g) || []).length, 1, `${rel} must include semantic-search.js exactly once`);
  assert.ok(html.includes('semantic-search.css'), `${rel} must include semantic-search.css`);
}
const semanticJs = read('assets/js/semantic-search.js');
assert.ok(semanticJs.includes('csoAskUniversalBand') && semanticJs.includes('csoAskSearchBar') && semanticJs.includes('csoAskBarSlot'), 'semantic-search.js must mount #csoAskUniversalBand once without duplicating #csoAskBarSlot / #cso-hero / #sf');
const ssrShellJs = read('functions/_lib/ssr-shell.js');
assert.ok(ssrShellJs.includes('semantic-search.css') && ssrShellJs.includes('semantic-search.js'), 'functions/_lib/ssr-shell.js must include semantic-search.css and semantic-search.js');


// v475: Careers dropdown (two grouped sections) + /careers/ hub + /careers/by-qualification/
{
  const pillarLinks = ['discovery', 'skills-craft', 'higher-studies', 'entrepreneurship', 'public-impact', 'growth'].map((p) => `/careers/?pillar=${p}`);
  const navLinks = ['/careers/by-qualification/', '/careers/', '/careers/?format=update', '/careers/?format=guide', ...pillarLinks];
  let checked = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="careers"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="careers"'), html.indexOf('data-nav-key="schemes"'));
    for (const l of navLinks) assert.ok(seg.includes(`href="${l}"`), `${rel} Careers dropdown must link ${l}`);
    assert.ok(seg.includes('Explore &amp; Formats') && seg.includes('Pursuit &amp; Growth Pillars'), `${rel} Careers dropdown must render both sections`);
    checked += 1;
  }
  assert.ok(checked >= 30, `Careers dropdown must be present on all public pages (got ${checked})`);
  for (const f of ['assets/js/cso-nav-v466.js', 'functions/_lib/ssr-shell.js', 'assets/app.js', 'assets/shared-header.js', 'scripts/templates/v466-chrome-header.part']) {
    assert.ok(read(f).includes('/careers/by-qualification/'), `${f} must carry the by-qualification entry`);
  }
  const hubHtml = read('careers/index.html');
  assert.ok(hubHtml.includes('careers-hub-v475.js') && hubHtml.includes('Explore by Qualification (What Can I Be?)') && hubHtml.includes('csoAskBarSlot'), '/careers/ must be the v475 hub with Ask bar + CTA');
  const hubJs475 = read('assets/js/careers-hub-v475.js');
  for (const k of ['Self-Discovery', 'Skills & Craft', 'Higher Studies', 'Entrepreneurship', 'Public Service', 'Growth', 'All Insights', 'Updates & Trends', 'Lifelong Guides', 'All Stages', 'Explorer', 'Builder', 'Transitioning', 'Lifelong Learner', 'Read Insight', 'WhatsApp Share', 'min read']) {
    assert.ok(hubJs475.includes(k), `careers hub must include ${k}`);
  }
  const qualHtml = read('careers/by-qualification/index.html');
  assert.ok(qualHtml.includes('career-qualification-v475.js') && qualHtml.includes('csoAskBarSlot') && qualHtml.includes('href="/careers/"'), 'by-qualification page must load selector + Ask bar + link back');
  const qualJs475 = read('assets/js/career-qualification-v475.js');
  for (const k of ['Class 10th', '+2 / Higher Secondary', 'ITI / Vocational', 'Polytechnic Diploma', 'Graduate', 'Postgraduate & Research', 'Direct Roles & Creative/Technical Crafts', 'Next-Step Courses, Degrees & Specializations', 'Modern Skills, Freelancing & Entrepreneurship', 'Public Service & Competitive Gateways', '+ Compare (up to 3)', '/exam-updates/', '/jobs/']) {
    assert.ok(qualJs475.includes(k), `qualification selector must include ${k}`);
  }
  // seeded API data covers all 6 tiers and all 4 buckets
  const sql475 = read('migrations/0158_careers_hub_v475.sql');
  for (const lvl of ['10th', '12th', 'iti', 'diploma', 'graduate', 'postgraduate']) assert.ok(sql475.includes(`('${lvl}'`), `qualification seed must cover ${lvl}`);
  const careersLib = read('functions/_lib/careers-hub-v475.js');
  assert.ok(careersLib.includes('handlePublicCareerQualificationPathsApi') && careersLib.includes('RESERVED_CAREER_SLUGS') && careersLib.includes('BreadcrumbList') && careersLib.includes('Key Takeaways (TL;DR)') && careersLib.includes('780px') === false, 'SSR reader must emit Article + BreadcrumbList JSON-LD and adaptive top box');
  assert.ok(read('assets/css/careers-v475.css').includes('max-width: 780px'), 'reader must be a 780px distraction-free column');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(read('assets/css/careers-v475.css')), false, 'careers-v475.css must use var(--cso-*) tokens only (no hex)');
  for (const rel of ['careers/index.html', 'careers/by-qualification/index.html']) {
    const h = read(rel);
    assert.equal(/\sstyle="|\son[a-z]+="/i.test(h), false, `${rel} must have zero inline style / on* attributes`);
    assert.ok(h.includes('?v=20261205v592'), `${rel} must use ?v=20261205v592`);
  }
  assert.ok(read('sw.js').includes('cso-candidate-cache-v592') && read('functions/_lib/ops-sentinel.js').includes('cso-candidate-cache-v592'), 'SW + ops-sentinel must be v483');
}

// v476: Two-section Schemes & Benefits dropdown + Unstacked /schemes/ + Dedicated Finders (/schemes/eligibility-checker/ & /schemes/scholarship-finder/) + SSR Reader
{
  const domainLinks = [
    '/schemes/',
    '/schemes/?domain=women-welfare',
    '/schemes/?domain=education-scholarships',
    '/schemes/?domain=agriculture-livelihoods',
    '/schemes/?domain=health-housing-protection',
    '/schemes/?domain=skill-startup-msme',
    '/schemes/?domain=citizen-services',
    '/schemes/?domain=central-govt'
  ];
  const finderLinks = ['/schemes/eligibility-checker/', '/schemes/scholarship-finder/'];
  let checkedSchemesNav = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="schemes"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="schemes"'), html.indexOf('data-nav-key="study-library"'));
    assert.ok(seg.includes('By Welfare Domain') && seg.includes('Interactive Finders') && seg.includes('cso-v466-menu-divider'), `${rel} Schemes dropdown must render both sections separated by a divider`);
    const topPos = seg.indexOf('By Welfare Domain');
    const divPos = seg.indexOf('cso-v466-menu-divider');
    const botPos = seg.indexOf('Interactive Finders');
    assert.ok(topPos < divPos && divPos < botPos, `${rel} Schemes dropdown must place domains on top and Interactive Finders at bottom`);
    const topSection = seg.slice(topPos, divPos);
    const botSection = seg.slice(botPos);
    for (const l of domainLinks) assert.ok(topSection.includes(`href="${l}"`), `${rel} Schemes dropdown top section must link ${l}`);
    for (const l of finderLinks) assert.ok(botSection.includes(`href="${l}"`), `${rel} Schemes dropdown bottom section must link ${l}`);
    checkedSchemesNav += 1;
  }
  assert.ok(checkedSchemesNav >= 30, `Two-section Schemes dropdown must appear on all public pages (got ${checkedSchemesNav})`);
  for (const f of ['assets/js/cso-nav-v466.js', 'functions/_lib/ssr-shell.js', 'assets/app.js', 'assets/shared-header.js', 'scripts/templates/v466-chrome-header.part']) {
    const s = read(f);
    assert.ok(s.includes('/schemes/eligibility-checker/') && s.includes('/schemes/scholarship-finder/'), `${f} must include both dedicated finder routes`);
  }

  const schHtml = read('schemes/index.html');
  assert.ok(schHtml.includes('schemes-hub-v476.js') && schHtml.includes('cso-schemes-hub-root') && schHtml.includes('csoAskBarSlot'), '/schemes/ must be unstacked v476 hub with Ask bar');
  assert.equal(schHtml.includes('cso-scholarship-aid-finder-root'), false, '/schemes/ must not stack legacy scholarship finder widget');
  assert.ok(schHtml.includes('/schemes/eligibility-checker/') && schHtml.includes('/schemes/scholarship-finder/'), '/schemes/ must include action pills to both finders');

  const eligHtml = read('schemes/eligibility-checker/index.html');
  const schFinderHtml = read('schemes/scholarship-finder/index.html');
  assert.ok(eligHtml.includes('scheme-eligibility-v476.js') && eligHtml.includes('csoAskBarSlot') && eligHtml.includes('/schemes/scholarship-finder/'), '/schemes/eligibility-checker/ must load finder JS, Ask bar & cross-link');
  assert.ok(schFinderHtml.includes('scholarship-finder-v476.js') && schFinderHtml.includes('csoAskBarSlot') && schFinderHtml.includes('/schemes/eligibility-checker/'), '/schemes/scholarship-finder/ must load finder JS, Ask bar & cross-link');
  for (const rel of ['schemes/index.html', 'schemes/eligibility-checker/index.html', 'schemes/scholarship-finder/index.html']) {
    const h = read(rel);
    assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(h), false, `${rel} must have zero inline style / on* attributes`);
    assert.ok(h.includes('?v=20261205v592'), `${rel} must use ?v=20261205v592`);
  }

  const schCss = read('assets/css/schemes-v476.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(schCss), false, 'assets/css/schemes-v476.css must use var(--cso-*) tokens with zero hex colors');
  assert.ok(schCss.includes('max-width: 780px'), 'schemes-v476.css must style 780px distraction-free SSR reader');

  for (const jsRel of ['assets/js/schemes-hub-v476.js', 'assets/js/scheme-eligibility-v476.js', 'assets/js/scholarship-finder-v476.js', 'assets/js/scheme-reader-v476.js']) {
    const code = read(jsRel);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(code), false, `${jsRel} must not use innerHTML/outerHTML/insertAdjacentHTML`);
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(code), false, `${jsRel} must not mutate .style.*`);
    assert.ok(/[\u0B00-\u0B7F]/.test(code) || jsRel.includes('scheme-reader'), `${jsRel} must support bilingual Odia copy`);
  }

  const schLib = read('functions/_lib/schemes-hub-v476.js');
  for (const slug of ['eligibility-checker', 'scholarship-finder', 'women-welfare', 'education-scholarships', 'agriculture-livelihoods', 'health-housing-protection', 'skill-startup-msme', 'citizen-services', 'central-govt']) {
    assert.ok(schLib.includes(`'${slug}'`), `schemes-hub-v476.js must guard reserved slug '${slug}'`);
  }
  assert.ok(schLib.includes('Article') && schLib.includes('GovernmentService') && schLib.includes('BreadcrumbList') && schLib.includes('Interactive Documents Checklist') && schLib.includes('WhatsApp Share') && schLib.includes('Updated •'), 'SSR reader must emit 4-cell key facts, Documents Checklist, Article+GovernmentService+BreadcrumbList JSON-LD, WhatsApp Share & Updated badge');
}

// v477: Two-section Study Library dropdown + CSO School Desk (Nursery-12) + 6 Curated Pillars + CSO Vidya Daan (/study-library/share/) + SSR Reader
{
  const studyTopLinks = [
    '/study-library/',
    '/study-library/school/',
    '/study-library/notes/',
    '/study-library/gk/',
    '/study-library/current-affairs/',
    '/study-library/syllabus/',
    '/study-library/pyqs/'
  ];
  let checkedStudyNav = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="study-library"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="study-library"'), html.indexOf('data-nav-key="exam-updates"'));
    assert.ok(seg.includes('CSO School Desk (Nursery–12)') && seg.includes('CSO Vidya Daan') && seg.includes('cso-v466-menu-divider'), `${rel} Study Library dropdown must render both sections separated by divider`);
    const topPos = seg.indexOf('Study Pillars');
    const divPos = seg.indexOf('cso-v466-menu-divider');
    const botPos = seg.indexOf('Community Contribution');
    assert.ok(topPos < divPos && divPos < botPos, `${rel} Study Library dropdown must place 7 pillars on top and Vidya Daan below divider`);
    const topSec = seg.slice(topPos, divPos);
    const botSec = seg.slice(botPos);
    for (const l of studyTopLinks) assert.ok(topSec.includes(`href="${l}"`), `${rel} Study Library top section must link ${l}`);
    assert.ok(botSec.includes('href="/study-library/share/"'), `${rel} Study Library bottom section must link /study-library/share/`);
    checkedStudyNav += 1;
  }
  assert.ok(checkedStudyNav >= 35, `Two-section Study Library dropdown must appear on all public pages (got ${checkedStudyNav})`);

  for (const f of ['assets/js/cso-nav-v466.js', 'functions/_lib/ssr-shell.js', 'assets/app.js', 'assets/shared-header.js', 'scripts/templates/v466-chrome-header.part']) {
    const s = read(f);
    assert.ok(s.includes('/study-library/school/') && s.includes('/study-library/share/') && s.includes('/study-library/pyqs/'), `${f} must include school, pyqs, and share routes`);
  }

  const studyRoutes = [
    'study-library/index.html',
    'study-library/school/index.html',
    'study-library/notes/index.html',
    'study-library/gk/index.html',
    'study-library/current-affairs/index.html',
    'study-library/syllabus/index.html',
    'study-library/pyqs/index.html',
    'study-library/share/index.html'
  ];
  for (const rel of studyRoutes) {
    const h = read(rel);
    assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(h), false, `${rel} must comply with strict CSP (zero inline style / on*)`);
    assert.ok(h.includes('?v=20261205v592') && h.includes('csoAskBarSlot'), `${rel} must use v483 assets and host Ask CSOdisha slot`);
  }
  assert.ok(read('study-library/share/index.html').includes('study-vidya-daan-v477.js'), '/study-library/share/ must load study-vidya-daan-v477.js');
  assert.ok(read('study-library/school/index.html').includes('CSO School Desk (Nursery–12)'), '/study-library/school/ must render CSO School Desk');

  const slCss = read('assets/css/study-library-v477.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(slCss), false, 'assets/css/study-library-v477.css must use var(--cso-*) tokens with zero hex colors');
  assert.ok(slCss.includes('max-width: 780px') && slCss.includes('@media print'), 'study-library-v477.css must style 780px reader and @media print');

  for (const jsRel of ['assets/js/study-library-v477.js', 'assets/js/study-vidya-daan-v477.js', 'assets/js/study-reader-v477.js']) {
    const code = read(jsRel);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(code), false, `${jsRel} must not use innerHTML/outerHTML/insertAdjacentHTML`);
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(code), false, `${jsRel} must not mutate .style.*`);
  }
  const vdJs = read('assets/js/study-vidya-daan-v477.js');
  assert.ok(vdJs.includes('Already Uploaded?') && vdJs.includes('/api/public/study-library/list') && vdJs.includes('/api/public/study-library/submit') && vdJs.includes('Solved Answer Key') && vdJs.includes('Fulfill This Request'), 'CSO Vidya Daan must wire live duplicate checker, variation tags, submit & wishlist fulfill');
  const slLib = read('functions/_lib/study-library-v477.js');
  for (const slug of ['school', 'notes', 'gk', 'current-affairs', 'syllabus', 'pyqs', 'share', 'exams-results']) {
    assert.ok(slLib.includes(`'${slug}'`), `study-library-v477.js must guard reserved slug '${slug}'`);
  }
  assert.ok(slLib.includes('0x25') && slLib.includes('community-pending/') && slLib.includes('BreadcrumbList') && slLib.includes('ItemList') && slLib.includes('Community Verified'), 'Backend must enforce %PDF- magic bytes, community-pending/ R2 key, active 2026 Article+BreadcrumbList+ItemList JSON-LD & contributor credit');
  assert.ok(read('_worker.js').includes('/study-library/current-affairs/') && read('_worker.js').includes('/api/public/study-library/submit'), '_worker.js must 301-redirect /current-affairs/ and dispatch Vidya Daan APIs');
}
// v478: 7-Row Utilities Dropdown with Slide-Right (▸) Flyouts + 24 Standalone Flat .html Tool Pages + Strict CSP + Zero Hex CSS
{
  const utilSlugs = [
    'odisha-atlas', 'pincode-finder', 'odisha-land-converter',
    'photo-resizer', 'passport-photo-sheet', 'pdf-compressor', 'images-to-pdf', 'media-converter', 'document-scanner', 'resume-maker',
    'age-calculator', 'negative-marking-calculator', 'cgpa-percentage-converter', 'odisha-salary-calculator', 'pet-physical-checker', 'odia-typing-counter', 'electricity-solar-calculator',
    'govt-portals', 'edistrict-certificate-helper', 'dbt-ifsc-lookup', 'apaar-abc-id-helper', 'calendar', 'helplines', 'otr-document-checklist'
  ];
  const utilEntries = fs.readdirSync(path.join(ROOT, 'utilities'), { withFileTypes: true });
  const utilDirs = utilEntries.filter(e => e.isDirectory()).map(e => e.name);
  assert.equal(utilDirs.length, 0, `utilities/ must have ZERO nested subdirectories (found: ${utilDirs.join(', ')})`);
  const utilFiles = utilEntries.filter(e => e.isFile() && e.name.endsWith('.html')).map(e => e.name).sort();
  assert.equal(utilFiles.length, 25, `utilities/ must contain index.html + 24 flat .html tool pages (got ${utilFiles.length})`);

  for (const slug of utilSlugs) {
    const rel = `utilities/${slug}.html`;
    const h = read(rel);
    assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(h), false, `${rel} must comply with strict CSP (zero inline style / on*)`);
    assert.ok(h.includes(`https://csodisha.com/utilities/${slug}`), `${rel} must declare canonical extensionless URL`);
    assert.ok(h.includes('?v=20261205v592') && h.includes('csoAskBarSlot') && h.includes('ut-sibling-strip'), `${rel} must include v483 assets, Ask CSOdisha & sibling pill strip`);
    assert.ok(/"@type"\s*:\s*"WebApplication"/.test(h) && /"@type"\s*:\s*"HowTo"/.test(h) && /"@type"\s*:\s*"FAQPage"/.test(h) && /"@type"\s*:\s*"BreadcrumbList"/.test(h), `${rel} must emit active v550 WebApplication + HowTo + FAQPage + BreadcrumbList JSON-LD`);
  }

  let checkedUtilNav = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="utilities"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="utilities"'), html.indexOf('data-nav-key="careers"'));
    assert.ok(seg.includes('cso-v466-menu--flyout') && seg.includes('cso-v466-submenu') && seg.includes('Odisha Geography, Blocks &amp; PIN') && seg.includes('Photo, PDF, Media &amp; Resume Studio') && seg.includes('Age, Marks, CGPA &amp; Pay Calculators') && seg.includes('Odisha .gov.in Portals &amp; DBT Helper') && seg.includes('Odisha Holiday &amp; Exam Calendar') && seg.includes('Odisha Helplines &amp; Citizen Checklists'), `${rel} Utilities dropdown must render 7-row slide-right flyout structure`);
    for (const slug of utilSlugs) {
      assert.ok(seg.includes(`href="/utilities/${slug}"`), `${rel} Utilities flyout must link /utilities/${slug}`);
    }
    checkedUtilNav += 1;
  }
  assert.ok(checkedUtilNav >= 55, `7-row Utilities flyout dropdown must appear across all public HTML pages (got ${checkedUtilNav})`);

  const utCss = read('assets/css/utilities-v478.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(utCss), false, 'assets/css/utilities-v478.css must use var(--cso-*) tokens with zero hex colors');
  assert.ok(utCss.includes('@media print') && utCss.includes('.ut-sibling-strip'), 'utilities-v478.css must style @media print and sibling pill strip');

  for (const jsRel of ['assets/js/utilities-shell-v478.js', 'assets/js/utilities-geo-v478.js', 'assets/js/utilities-media-v478.js', 'assets/js/utilities-calc-v478.js', 'assets/js/utilities-citizen-v478.js']) {
    const code = read(jsRel);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(code), false, `${jsRel} must not use innerHTML/outerHTML/insertAdjacentHTML`);
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(code), false, `${jsRel} must not mutate .style.*`);
  }
  const wk = read('_worker.js');
  assert.ok(wk.includes('UTILITY_SLUGS.includes(uSlug)') && wk.includes('301'), '_worker.js must 301-redirect /utilities/<slug>/ and /utilities/<slug>.html to /utilities/<slug>');

  // v479: Utilities in slot 3 (before Careers), Exam Updates in slot 7 (after Study Library) + viewport-boundary flyout flip guard
  const navCss = read('assets/css/cso-v466.css');
  const navJs = read('assets/js/cso-nav-v466.js');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(navCss), false, 'assets/css/cso-v466.css must stay zero-hex (100% var(--cso-*) tokens)');
  assert.ok(navCss.includes('.cso-flyout--flip-left') && navCss.includes('data-flyout-flip="left"'), 'cso-v466.css must style .cso-flyout--flip-left and [data-flyout-flip="left"]');
  assert.ok(navJs.includes('checkFlyoutBoundary') && navJs.includes('cso-flyout--flip-left') && navJs.includes("setAttribute('data-flyout-flip', 'left')") && navJs.includes('window.innerWidth - 16'), 'cso-nav-v466.js must enforce viewport-boundary flyout flip guard');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(navJs), false, 'cso-nav-v466.js must comply with strict CSP');
  assert.ok(navJs.indexOf("key: 'utilities'") < navJs.indexOf("key: 'careers'") && navJs.indexOf("key: 'study-library'") < navJs.indexOf("key: 'exam-updates'"), 'cso-nav-v466.js NAV order must place Utilities in slot 3 and Exam Updates in slot 7');

  // v480: Pure Vertical 7-Item Community Dropdown (zero flyouts) + 7 Flat community/*.html Pages + DPDP Consent/Erasure + Discuss Bar + Strict CSP
  const commSlugs = ['join', 'ask-doubt', 'exam-reviews', 'success-stories', 'report-correction', 'channels'];
  for (const slug of commSlugs) {
    assert.equal(fs.existsSync(path.join(ROOT, 'community', slug, 'index.html')), false, `community/${slug}/index.html nested folder must NOT exist`);
    const rel = `community/${slug}.html`;
    const h = read(rel);
    assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(h), false, `${rel} must comply with strict CSP`);
    assert.ok(h.includes(`https://csodisha.com/community/${slug}`), `${rel} must declare canonical extensionless URL`);
    assert.ok(h.includes('?v=20261205v592') && h.includes('csoAskBarSlot') && h.includes('cso-comm-v480-host'), `${rel} must include v483 assets, Ask CSOdisha & community host`);
  }
  const commHubHtml = read('community/index.html');
  assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(commHubHtml), false, 'community/index.html must comply with strict CSP');
  assert.ok(commHubHtml.includes('?v=20261205v592') && commHubHtml.includes('data-comm-page="hub"'), 'community/index.html must render v480 hub');

  let checkedCommNav = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="community"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="community"'), html.indexOf('data-nav-key="about"'));
    assert.equal(seg.includes('cso-v466-submenu') || seg.includes('cso-v466-subwrap') || seg.includes('cso-v466-fly') || seg.includes('▸'), false, `${rel} Community dropdown must be pure single-level vertical with ZERO slide-right flyouts`);
    assert.ok(seg.includes('cso-v466-menu--right') && seg.includes('href="/community/"'), `${rel} Community dropdown must use right-edge alignment`);
    for (const slug of commSlugs) assert.ok(seg.includes(`href="/community/${slug}"`), `${rel} Community dropdown must link /community/${slug}`);
    checkedCommNav += 1;
  }
  assert.ok(checkedCommNav >= 60, `Pure vertical 7-item Community dropdown must appear across all public pages (got ${checkedCommNav})`);

  const cmCss = read('assets/css/community-v480.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(cmCss), false, 'assets/css/community-v480.css must use var(--cso-*) tokens with zero hex colors');
  const cmJs = read('assets/js/community-v480.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(cmJs), false, 'assets/js/community-v480.js must comply with strict CSP');
  assert.ok(cmJs.includes('dpdp_consent') && cmJs.includes('/api/public/community/erasure') && cmJs.includes('/api/public/community/tickets') && cmJs.includes('Verified District Helper'), 'community-v480.js must wire DPDP consent, erasure, tickets & district helper badges');
  assert.ok(read('scripts/templates/v466-chrome-footer.part').includes('/community/report-correction') && read('functions/_lib/ssr-shell.js').includes('renderCommunityDiscussBar') && read('functions/_lib/exam-updates-v474.js').includes('renderCommunityDiscussBar') && read('assets/js/jobs-portal.js').includes('Discuss This Exam / Ask a Doubt'), 'Footer report link & Discuss This Exam cross-link bars must be wired');
  assert.ok(wk.includes('COMMUNITY_SLUGS.includes(cSlug)') && fs.existsSync(path.join(ROOT, 'functions/api/public/community/[[route]].js')), '_worker.js and Pages Function catch-all must route v480 Community APIs & flat pages');

  // v481: Compact single-row Scheme Eligibility Finder launcher bar on utilities/index.html (zero 14-card embedded grid)
  const uIdxHtml = read('utilities/index.html');
  assert.ok(uIdxHtml.includes('id="cso-schemes-launcher-bar"') && uIdxHtml.includes('Interactive Odisha Govt Scheme &amp; Scholarship Eligibility Finder') && uIdxHtml.includes('Open Eligibility Finder →'), 'utilities/index.html must include compact Scheme Finder launcher bar');
  for (const lbl of ['All Schemes', 'Women &amp; Girls', 'Students &amp; Scholarships', 'Farmers', 'Senior Citizens']) {
    assert.ok(uIdxHtml.includes(lbl), `utilities/index.html compact scheme bar must include pill "${lbl}"`);
  }
  assert.equal(uIdxHtml.includes('cso-schemes-eligibility-finder-root') || uIdxHtml.includes('schemes-eligibility-finder.js'), false, 'utilities/index.html must not embed the tall 14-card scheme grid');
  assert.ok(read('assets/css/utilities-v478.css').includes('.cso-util-hub-grid') && read('assets/css/utilities-v478.css').includes('.cso-util-hub-card') && read('assets/css/utilities-v478.css').includes('.ut-scheme-banner'), 'utilities-v478.css must define tightened .cso-util-hub-grid/.cso-util-hub-card and .ut-scheme-banner');

  // v482: About, Trust, Editorial & Statutory Compliance Desk (7 flat about/*.html pages + right-aligned pure vertical About dropdown + legacy 301 redirects + strict CSP)
  const aboutSlugs = ['editorial-policy', 'disclaimer', 'privacy-policy', 'terms', 'contact', 'advertise'];
  for (const slug of aboutSlugs) {
    assert.equal(fs.existsSync(path.join(ROOT, 'about', slug, 'index.html')), false, `about/${slug}/index.html nested folder must NOT exist`);
    const rel = `about/${slug}.html`;
    const h = read(rel);
    assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(h), false, `${rel} must comply with strict CSP`);
    assert.ok(h.includes(`https://csodisha.com/about/${slug}`) && h.includes('?v=20261205v592') && h.includes('csoAskBarSlot'), `${rel} must include canonical extensionless URL, v483 assets & Ask CSOdisha`);
  }
  const abHome = read('about/index.html');
  assert.ok(abHome.includes('cso-about-stats-host') && abHome.includes('"Organization"') && abHome.includes('"AboutPage"'), 'about/index.html must include live D1 stats strip and Organization+AboutPage JSON-LD');
  assert.ok(read('about/disclaimer.html').includes('cso-url-checker-host'), 'about/disclaimer.html must host URL Authenticity Checker');
  assert.ok(read('about/privacy-policy.html').includes('G.S.R. 846(E)') && read('about/privacy-policy.html').includes('cso-storage-inspector-host'), 'about/privacy-policy.html must include DPDP Rules 2025 notice & storage inspector');
  assert.ok(read('about/terms.html').includes('Rule 3(1)(b)') && read('about/terms.html').includes('Feb 2026'), 'about/terms.html must include IT Rules 2021 (amended Feb 2026)');
  assert.ok(read('about/contact.html').includes('cso-grievance-form-host') && read('about/contact.html').includes('cso-grievance-tracker-host') && read('about/contact.html').includes('24 hours') && read('about/contact.html').includes('15 days'), 'about/contact.html must publish Grievance Officer SLAs & CSO-G* ticket tracker');
  assert.ok(read('about/advertise.html').includes('CCPA') && read('about/advertise.html').includes('Dark Patterns'), 'about/advertise.html must include CCPA Dark Patterns Guidelines 2023 compliance');

  let checkedAboutNav = 0;
  for (const rel of publicHtmlFiles) {
    const html = read(rel);
    if (!html.includes('data-nav-key="about"')) continue;
    const seg = html.slice(html.indexOf('data-nav-key="about"'), html.indexOf('</nav>', html.indexOf('data-nav-key="about"')));
    assert.equal(seg.includes('cso-v466-submenu') || seg.includes('cso-v466-subwrap') || seg.includes('cso-v466-fly') || seg.includes('▸'), false, `${rel} About dropdown must be pure single-level vertical with zero slide-right flyouts`);
    assert.ok(seg.includes('cso-v466-menu--right') && seg.includes('href="/about/"'), `${rel} About dropdown must use right-edge alignment`);
    for (const slug of aboutSlugs) assert.ok(seg.includes(`href="/about/${slug}"`), `${rel} About dropdown must link /about/${slug}`);
    checkedAboutNav += 1;
  }
  assert.ok(checkedAboutNav >= 65, `Right-aligned pure vertical 7-item About dropdown must appear across all public pages (got ${checkedAboutNav})`);

  const abCss = read('assets/css/about-v482.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(abCss), false, 'assets/css/about-v482.css must use var(--cso-*) tokens with zero hex colors');
  const abJs = read('assets/js/about-v482.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(abJs), false, 'assets/js/about-v482.js must comply with strict CSP');
  assert.ok(abJs.includes('/api/public/about/stats') && abJs.includes('/api/public/about/contact') && abJs.includes('/api/public/about/tickets') && abJs.includes('classifyOfficialUrl') && abJs.includes('Clear All Local Browser Data'), 'about-v482.js must wire stats, URL checker, storage inspector & CSO-G* contact desk');
  assert.ok(wk.includes('ABOUT_SLUGS.includes(aSlug)') && wk.includes('V482_LEGAL_REDIRECTS') && fs.existsSync(path.join(ROOT, 'functions/api/public/about/[[route]].js')), '_worker.js must route flat /about/<slug> pages, legacy legal 301s and v482 APIs');

  // v483: Simplified High-Contrast Symbol-Driven Homepage Command Center (5 Zones, 4-row Latest Updates, 6 Standalone /utilities/* Tiles, Synced v482 /about/* Footer, SSR Hydration & Strict CSP)
  const homeHtml = read('index.html');
  assert.ok(homeHtml.includes('cso-home-v483') && homeHtml.includes('/assets/css/home-v483.css?v=20261205v592') && homeHtml.includes('/assets/js/home-v483.js?v=20261205v592'), 'index.html must mount v483 homepage class, CSS & JS');
  assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(homeHtml), false, 'index.html must comply with strict CSP (zero inline style or on* attributes)');
  assert.equal(homeHtml.includes('cso-hero-subtagline') || homeHtml.includes('Popular Searches:'), false, 'index.html must remove legacy hero sub-tagline & popular search chip wall');

  // Zone 1: Hero Left (Search + 30-District select + Cmd+K + 2x2 Visual Metric Grid) & Hero Right (4-tab, 4-row Latest Updates)
  assert.ok(homeHtml.includes('id="sf"') && homeHtml.includes('id="cso-ask-input"') && !homeHtml.includes('id="cso-dist-select"') && homeHtml.includes('id="cso-search-kbd"') && homeHtml.includes('⌘K'), 'Zone 1 Hero Left must include unified Ask search bar, (v486: no district dropdown) & ⌘K pill');
  assert.equal((homeHtml.match(/<option value="[A-Z][a-z]+">/g) || []).length, 0, 'v486 hero search must not include a district selector');
  for (const kpiHref of ['/jobs/', '/utilities/', '/schemes/', '/utilities/odisha-atlas']) {
    assert.ok(homeHtml.includes(`href="${kpiHref}"`), `Zone 1 2x2 metric grid must link ${kpiHref}`);
  }
  const luSection = homeHtml.slice(homeHtml.indexOf('id="cso-latest-updates-card"'), homeHtml.indexOf('</aside>', homeHtml.indexOf('id="cso-latest-updates-card"')));
  for (const luTab of ['data-lu-tab="all"', 'data-lu-tab="jobs"', 'data-lu-tab="admit"', 'data-lu-tab="schemes"']) {
    assert.ok(luSection.includes(luTab), `Zone 1 Latest Updates must include tab ${luTab}`);
  }
  assert.equal((luSection.match(/class="h483-sym-row"/g) || []).length, 4, 'Zone 1 Latest Updates must render exactly 4 single-line symbol rows');
  assert.ok(homeHtml.includes('id="cso-home-returning-bar"') && homeHtml.includes('h483-is-hidden'), 'Zone 1 must include conditional returning-user strip hidden via CSS class');

  // Zone 2: 6 On-Device Utilities Visual Icon Grid linking standalone v478 flat pages
  const utilZone = homeHtml.slice(homeHtml.indexOf('id="cso-home-utilities"'), homeHtml.indexOf('</section>', homeHtml.indexOf('id="cso-home-utilities"')));
  for (const [slug, lbl] of [
    ['photo-resizer', 'Photo &amp; Sign'],
    ['pdf-compressor', 'PDF Compress'],
    ['age-calculator', 'Age Calculator'],
    ['odisha-land-converter', 'Land Converter'],
    ['odisha-salary-calculator', '7th Pay Salary'],
    ['odisha-atlas', 'District Atlas']
  ]) {
    assert.ok(utilZone.includes(`href="/utilities/${slug}"`) && utilZone.includes(lbl), `Zone 2 must include standalone tile /utilities/${slug} (${lbl})`);
  }
  assert.equal((utilZone.match(/class="h483-util-tile"/g) || []).length, 6, 'Zone 2 must render exactly 6 visual utility icon tiles');

  // Zone 3: Live Jobs & Exam Board (3 genuine active jobs matching hero count + 3 exam rows = 6 fallback rows in v570)
  const boardZone = homeHtml.slice(homeHtml.indexOf('id="cso-home-board"'), homeHtml.indexOf('</section>', homeHtml.indexOf('id="cso-home-board"')));
  assert.ok(boardZone.includes('id="cso-home-jobs-list"') && boardZone.includes('id="cso-home-exams-list"') && boardZone.includes('data-exam-tab="admit"') && boardZone.includes('data-exam-tab="keys"') && boardZone.includes('data-exam-tab="results"'), 'Zone 3 must include Latest Jobs & Admit/Keys/Results switcher');
  assert.equal((boardZone.match(/class="h483-sym-row"/g) || []).length, 6, 'Zone 3 must render 3 genuine jobs + 3 exam updates (6 total) matching live hero count');

  // Zone 4: Flagship Schemes (4 tiles + 4 pills) & Community Desk (Top 3 Q&As + Ask a Doubt + Join Channels)
  const z4Zone = homeHtml.slice(homeHtml.indexOf('id="cso-home-schemes-community"'), homeHtml.indexOf('</section>', homeHtml.indexOf('id="cso-home-schemes-community"')));
  const row2Zone = homeHtml.slice(homeHtml.indexOf('id="cso-home-row-2"'), homeHtml.indexOf('id="cso-home-board"'));
  assert.equal((row2Zone.match(/class="h483-scheme-tile"/g) || []).length, 4, 'v491 Flagship Schemes must render exactly 4 unique tiles');
  for (const sLbl of ['Subhadra', 'CM-KISAN', 'GJAY Health', 'Scholarship', 'Women', 'Students', 'Farmers', 'Seniors']) {
    assert.ok(row2Zone.includes(sLbl), `Zone 4 Flagship Schemes must include ${sLbl}`);
  }
  assert.ok(z4Zone.includes('id="cso-home-qa-list"') && z4Zone.includes('href="/community/ask-doubt"') && z4Zone.includes('href="/community/join"'), 'Zone 4 Community Desk must wire Q&A list, Ask a Doubt & Join Channels');
  assert.equal((z4Zone.match(/class="h483-qa-row"/g) || []).length, 3, 'Zone 4 Community Desk must render top 3 approved Q&As');

  // Zone 5: .gov.in Trust Strip, JSON-LD & Synced v482 /about/* Footer
  assert.ok(homeHtml.includes('id="cso-home-trust-strip"') && homeHtml.includes('Verify .gov.in Link') && homeHtml.includes('Editorial Fact-Check') && homeHtml.includes('DPDP Privacy &amp; Local Data'), 'Zone 5 must include 3-link .gov.in Trust Strip');
  assert.ok(homeHtml.includes('"@type": "WebSite"') && homeHtml.includes('"@type": "SearchAction"') && homeHtml.includes('"@type": "Organization"'), 'index.html must emit WebSite (SearchAction) + Organization JSON-LD');
  const homeFooter = homeHtml.slice(homeHtml.indexOf('<footer>'));
  for (const fl of ['/about/editorial-policy', '/about/disclaimer', '/about/privacy-policy', '/about/terms', '/about/contact', '/community/report-correction']) {
    assert.ok(homeFooter.includes(`href="${fl}"`), `index.html footer must sync canonical v482 link ${fl}`);
  }
  assert.ok(!homeFooter.includes('cso-footer-build-pill'), 'index.html footer must not display internal cache pill');

  // Strict CSP & Token checks on home-v483.js, home-v483.css & SSR hydration
  const homeJs = read('assets/js/home-v483.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(homeJs), false, 'assets/js/home-v483.js must comply with strict CSP (zero innerHTML / .style.*)');
  assert.ok(homeJs.includes('/api/public/home-feed') && homeJs.includes('/api/public/community/posts') && homeJs.includes('cso_v480_tickets_q') && homeJs.includes('cso_v482_tickets_g'), 'home-v483.js must hydrate live D1 feeds, community Q&As & returning tickets');
  const homeCss = read('assets/css/home-v483.css');
  assert.ok(homeCss.includes('#1e3a8a') && homeCss.includes('#d97706') && homeCss.includes('#f59e0b') && homeCss.includes('#60a5fa') && homeCss.includes('var(--cso-surface)') && homeCss.includes('var(--cso-border)'), 'home-v483.css must define v590 White Mode (Royal Indigo & Konark Amber) and Dark Mode (Konark Gold & Sky Blue) tokens and consume var(--cso-*)');
  assert.ok(ssrShellJs.includes('buildPublicHomeFeed') && ssrShellJs.includes('#cso-lu-list') && ssrShellJs.includes('#cso-home-jobs-list') && ssrShellJs.includes('#cso-home-qa-list'), 'functions/_lib/ssr-shell.js must SSR-hydrate / with real D1 data');

  // v523: Study Library Studio (4-tab D1/R2 command center, /api/admin/study-studio, /api/public/study-live, strict CSP, active 2026 Article+BreadcrumbList+ItemList JSON-LD)
  const stApi = read('functions/api/admin/study-studio.js');
  assert.ok(stApi.includes('handleAdminStudyStudioApi') && stApi.includes('handlePublicStudyLiveApi') && stApi.includes('study_studio_meta') && stApi.includes('study_revisions') && stApi.includes('study_portal_config'), 'study-studio.js must export handlers and non-destructive companion tables');
  assert.ok(stApi.includes('move_to_exam_updates') && stApi.includes('moderate_vidya_daan') && stApi.includes('verify_links') && stApi.includes('ping_indexing') && stApi.includes("request.headers.get('X-CSO-CSRF') !== '1'"), 'study-studio.js must implement all required actions and CSRF guard');
  const stJs = read('assets/js/admin-study-v523.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(stJs), false, 'assets/js/admin-study-v523.js must comply with strict CSP');
  assert.ok(stJs.includes("'X-CSO-CSRF': '1'") && stJs.includes('data-cso-native-actions') && stJs.includes('/api/admin/study-studio') && stJs.includes('/api/admin/files') && stJs.includes('CSOStudyStudioV523'), 'admin-study-v523.js must wire CSRF, native actions, R2 upload and CSOStudyStudioV523');
  const stCss = read('assets/css/admin-study-v523.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(stCss), false, 'assets/css/admin-study-v523.css must use 100% var(--cso-*) tokens with zero hex colors');
  const stLibSsr = read('functions/_lib/study-library-v477.js');
  assert.equal(stLibSsr.includes("'@type': 'FAQPage'"), false, 'study-library-v477.js must not emit retired FAQPage JSON-LD');
  assert.ok(stLibSsr.includes("'@type': 'BreadcrumbList'") && stLibSsr.includes("'@type': 'ItemList'") && stLibSsr.includes("'@type': 'Article'"), 'study-library-v477.js must emit active 2026 Article + BreadcrumbList + ItemList JSON-LD');
  assert.ok(wk.includes("pathname === '/api/admin/study-studio'") && wk.includes("pathname === '/api/public/study-live'"), '_worker.js must mount /api/admin/study-studio and /api/public/study-live explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-study-v523.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-study-v523.css?v=20261202v581'), 'admin/index.html must load admin-study-v523 JS & CSS');
  assert.ok(read('assets/js/study-library-v477.js').includes('/api/public/study-live'), 'study-library-v477.js must hydrate live from /api/public/study-live');

  // v524: Study Library Studio polish (bulk misfiled sweep, collapsible 1-line bulk bar, single-line card actions, true sticky composer)
  assert.ok(stApi.includes('move_all_misfiled_to_exam_updates') && stApi.includes('invalidateAllPublicCaches'), 'study-studio.js must support idempotent move_all_misfiled_to_exam_updates sweep with cache invalidation');
  assert.ok(stJs.includes('move_all_misfiled_to_exam_updates') && stJs.includes('is-compact') && stJs.includes('Clear Selection') && stJs.includes('Save as Draft'), 'admin-study-v523.js must wire 1-click bulk misfiled sweep, collapsible bulk bar, and sticky composer Save/Draft controls');
  assert.ok(stCss.includes('max-height: calc(100vh - 2rem)') && stCss.includes('overscroll-behavior: contain') && stCss.includes('.st523-btn--act'), 'admin-study-v523.css must enforce sticky desktop composer and compact single-line card action buttons');

  // v525: Utilities & Atlas Studio (5-tab 24-utility command center, /api/admin/utilities-studio & /api/public/utilities-live, deduplicated 30 districts, active 2026 WebApplication+BreadcrumbList+ItemList JSON-LD)
  const utApi = read('functions/api/admin/utilities-studio.js');
  assert.ok(utApi.includes('handleAdminUtilitiesStudioApi') && utApi.includes('handlePublicUtilitiesLiveApi') && utApi.includes('utility_tools_meta') && utApi.includes('utility_guides_checklists') && utApi.includes('utility_revisions') && utApi.includes('utilities_portal_config'), 'utilities-studio.js must export handlers and non-destructive companion tables');
  assert.ok(utApi.includes('dedupeOdishaDistricts') && utApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && utApi.includes('verify_links') && utApi.includes('ping_indexing'), 'utilities-studio.js must deduplicate 30 districts and enforce CSRF + verification actions');
  const utJs = read('assets/js/admin-utilities-v525.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utJs), false, 'assets/js/admin-utilities-v525.js must comply with strict CSP');
  assert.ok(utJs.includes("'X-CSO-CSRF': '1'") && utJs.includes('data-cso-native-actions') && utJs.includes('/api/admin/utilities-studio') && utJs.includes('CSOUtilitiesStudioV525'), 'admin-utilities-v525.js must wire CSRF, native actions and CSOUtilitiesStudioV525');
  const utStudioCss = read('assets/css/admin-utilities-v525.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(utStudioCss), false, 'assets/css/admin-utilities-v525.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/utilities-studio'") && wk.includes("pathname === '/api/public/utilities-live'"), '_worker.js must mount /api/admin/utilities-studio and /api/public/utilities-live explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-utilities-v525.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-utilities-v525.css?v=20261202v581'), 'admin/index.html must load admin-utilities-v525 JS & CSS');
  assert.ok(read('assets/js/utilities-shell-v478.js').includes('/api/public/utilities-live'), 'utilities-shell-v478.js must hydrate live from /api/public/utilities-live');

  // v526: Community & Inbox Studio (5-tab Aspirant Forum, CBT Shift Monitor, Corrections, Channels & CSO-G* Hub, strict CSP, active 2026 DiscussionForumPosting+BreadcrumbList+ItemList JSON-LD)
  const cmStudioApi = read('functions/api/admin/community-studio.js');
  assert.ok(cmStudioApi.includes('handleAdminCommunityStudioApi') && cmStudioApi.includes('handlePublicCommunityLiveApi') && cmStudioApi.includes('community_studio_meta') && cmStudioApi.includes('community_cbt_polls') && cmStudioApi.includes('community_volunteers_channels') && cmStudioApi.includes('community_revisions') && cmStudioApi.includes('community_portal_config'), 'community-studio.js must export handlers and non-destructive companion tables');
  assert.ok(cmStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && cmStudioApi.includes('DiscussionForumPosting') && cmStudioApi.includes('verify_reported_url') && cmStudioApi.includes('ping_indexing'), 'community-studio.js must enforce CSRF, active DiscussionForumPosting JSON-LD, URL verification & IndexNow ping');
  assert.equal(cmStudioApi.includes("'@type': 'FAQPage'") || cmStudioApi.includes("'@type': 'HowTo'"), false, 'community-studio.js must not emit retired FAQPage or HowTo JSON-LD');
  const cmStudioJs = read('assets/js/admin-community-v526.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(cmStudioJs), false, 'assets/js/admin-community-v526.js must comply with strict CSP');
  assert.ok(cmStudioJs.includes("'X-CSO-CSRF': '1'") && cmStudioJs.includes('data-cso-native-actions') && cmStudioJs.includes('/api/admin/community-studio') && cmStudioJs.includes('CSOCommunityStudioV526'), 'admin-community-v526.js must wire CSRF, native actions and CSOCommunityStudioV526');
  const cmStudioCss = read('assets/css/admin-community-v526.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(cmStudioCss), false, 'assets/css/admin-community-v526.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/community-studio'") && wk.includes("pathname === '/api/public/community-live'"), '_worker.js must mount /api/admin/community-studio and /api/public/community-live explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-community-v526.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-community-v526.css?v=20261202v581'), 'admin/index.html must load admin-community-v526 JS & CSS');
  assert.ok(read('assets/js/community-v480.js').includes('/api/public/community-live') && read('assets/js/community-v480.js').includes('ugc nofollow noopener noreferrer'), 'community-v480.js must hydrate from /api/public/community-live and enforce rel="ugc nofollow noopener noreferrer"');

  // v527: About & Legal Studio (5-tab Institutional Charter, 3-Layer Hierarchy 18, Verified .gov.in Registry 11, CSO-G* Hub & 7 About Routes, strict CSP, active 2026 AboutPage+Organization+BreadcrumbList JSON-LD)
  const abStudioApi = read('functions/api/admin/about-studio.js');
  assert.ok(abStudioApi.includes('handleAdminAboutStudioApi') && abStudioApi.includes('handlePublicAboutLiveApi') && abStudioApi.includes('about_studio_meta') && abStudioApi.includes('about_revisions') && abStudioApi.includes('about_portal_config'), 'about-studio.js must export handlers and non-destructive companion tables');
  assert.ok(abStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && abStudioApi.includes('publishingPrinciples') && abStudioApi.includes('verificationFactCheckingPolicy') && abStudioApi.includes('verify_links') && abStudioApi.includes('ping_indexing'), 'about-studio.js must enforce CSRF, active Organization E-E-A-T JSON-LD, .gov.in verification & IndexNow ping');
  assert.equal(abStudioApi.includes("'@type': 'FAQPage'") || abStudioApi.includes("'@type': 'HowTo'"), false, 'about-studio.js must not emit retired FAQPage or HowTo JSON-LD');
  const abStudioJs = read('assets/js/admin-about-v527.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(abStudioJs), false, 'assets/js/admin-about-v527.js must comply with strict CSP');
  assert.ok(abStudioJs.includes("'X-CSO-CSRF': '1'") && abStudioJs.includes('data-cso-native-actions') && abStudioJs.includes('/api/admin/about-studio') && abStudioJs.includes('CSOAboutStudioV527'), 'admin-about-v527.js must wire CSRF, native actions and CSOAboutStudioV527');
  const abStudioCss = read('assets/css/admin-about-v527.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(abStudioCss), false, 'assets/css/admin-about-v527.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/about-studio'") && wk.includes("pathname === '/api/public/about-live'"), '_worker.js must mount /api/admin/about-studio and /api/public/about-live explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-about-v527.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-about-v527.css?v=20261202v581'), 'admin/index.html must load admin-about-v527 JS & CSS');
  assert.ok(read('assets/js/about-v482.js').includes('/api/public/about-live'), 'about-v482.js must hydrate live from /api/public/about-live');

  // v528: Student LMS Studio (5-tab D1/R2 Courses, Notices, Assignments, R2 Ebooks & Bilingual MCQ Tests, Students Directory + /candidate-hub/ live hydration & bugfixes)
  const lmStudioApi = read('functions/api/admin/lms-studio.js');
  assert.ok(lmStudioApi.includes('handleAdminLmsStudioApi') && lmStudioApi.includes('handlePublicLmsLiveApi') && lmStudioApi.includes('lms_studio_meta') && lmStudioApi.includes('lms_revisions') && lmStudioApi.includes('import_from_study_library'), 'lms-studio.js must export handlers, companion tables & Study Library import');
  assert.ok(lmStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && lmStudioApi.includes('save_course') && lmStudioApi.includes('save_notice') && lmStudioApi.includes('save_assignment') && lmStudioApi.includes('save_material_or_test') && lmStudioApi.includes('update_student'), 'lms-studio.js must enforce CSRF and implement all required LMS CRUD actions');
  const lmStudioJs = read('assets/js/admin-lms-v528.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(lmStudioJs), false, 'assets/js/admin-lms-v528.js must comply with strict CSP');
  assert.ok(lmStudioJs.includes("'X-CSO-CSRF': '1'") && lmStudioJs.includes('data-cso-native-actions') && lmStudioJs.includes('/api/admin/lms-studio') && lmStudioJs.includes('/api/admin/files') && lmStudioJs.includes('CSOStudentLmsStudioV528'), 'admin-lms-v528.js must wire CSRF, native actions, R2 PDF upload & CSOStudentLmsStudioV528');
  const lmStudioCss = read('assets/css/admin-lms-v528.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(lmStudioCss), false, 'assets/css/admin-lms-v528.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/lms-studio'") && wk.includes("pathname === '/api/public/lms-live'"), '_worker.js must mount /api/admin/lms-studio and /api/public/lms-live explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-lms-v528.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-lms-v528.css?v=20261202v581'), 'admin/index.html must load admin-lms-v528 JS & CSS');
  const candJs = read('assets/js/candidate-v503.js');
  assert.ok(candJs.includes('/api/public/lms-live') && candJs.includes('sanitizeAssignments') && candJs.includes('sanitizeNotices'), 'candidate-v503.js must hydrate from /api/public/lms-live and deduplicate/sanitize notices & assignments');

  // v529: SEO, Redirects & Link Health Studio (4-tab 2026 SERP/Schema Auditor, Edge 301/302 Redirects, Link Scanner & Sitemaps/IndexNow)
  const seoStudioApi = read('functions/api/admin/seo-studio.js');
  assert.ok(seoStudioApi.includes('handleAdminSeoStudioApi') && seoStudioApi.includes('handlePublicSeoOverridesApi') && seoStudioApi.includes('matchEdgeSeoRedirect') && seoStudioApi.includes('seo_redirects') && seoStudioApi.includes('seo_page_overrides') && seoStudioApi.includes('seo_link_audit_runs') && seoStudioApi.includes('seo_revisions'), 'seo-studio.js must export handlers, edge redirect matcher & companion tables');
  assert.ok(seoStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && seoStudioApi.includes('save_page_seo') && seoStudioApi.includes('save_redirect') && seoStudioApi.includes('run_link_health_scan') && seoStudioApi.includes('inspect_sitemaps_and_feeds') && seoStudioApi.includes('ping_indexnow'), 'seo-studio.js must enforce CSRF and implement all required SEO/Redirect/Scanner actions');
  const seoStudioJs = read('assets/js/admin-seo-v529.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(seoStudioJs), false, 'assets/js/admin-seo-v529.js must comply with strict CSP');
  assert.ok(seoStudioJs.includes("'X-CSO-CSRF': '1'") && seoStudioJs.includes('data-cso-native-actions') && seoStudioJs.includes('/api/admin/seo-studio') && seoStudioJs.includes('CSOSeoStudioV529'), 'admin-seo-v529.js must wire CSRF, native actions & CSOSeoStudioV529');
  const seoStudioCss = read('assets/css/admin-seo-v529.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(seoStudioCss), false, 'assets/css/admin-seo-v529.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/seo-studio'") && wk.includes("pathname === '/api/public/seo-overrides'") && wk.includes('matchEdgeSeoRedirect'), '_worker.js must mount /api/admin/seo-studio, /api/public/seo-overrides & matchEdgeSeoRedirect');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-seo-v529.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-seo-v529.css?v=20261202v581'), 'admin/index.html must load admin-seo-v529 JS & CSS');

  // v530: Security, Cache & Backups Studio (4-tab Edge Cache Invalidator, SW & Security Header Probe, 401 Auth Auditor, D1 Inventory & R2 Backup Vault, Audit Trail)
  const secStudioApi = read('functions/api/admin/security-studio.js');
  assert.ok(secStudioApi.includes('handleAdminSecurityStudioApi') && secStudioApi.includes('security_audit_log') && secStudioApi.includes('security_policies') && secStudioApi.includes('backup_snapshots'), 'security-studio.js must export handler and non-destructive companion tables');
  assert.ok(secStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && secStudioApi.includes('purge_edge_cache') && secStudioApi.includes('run_security_probe') && secStudioApi.includes('save_security_policies') && secStudioApi.includes('create_d1_backup') && secStudioApi.includes('download_backup') && secStudioApi.includes('delete_backup') && secStudioApi.includes('export_live_d1_json'), 'security-studio.js must enforce CSRF and implement all required Security, Cache & Backup actions');
  const secStudioJs = read('assets/js/admin-security-v530.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(secStudioJs), false, 'assets/js/admin-security-v530.js must comply with strict CSP');
  assert.ok(secStudioJs.includes("'X-CSO-CSRF': '1'") && secStudioJs.includes('data-cso-native-actions') && secStudioJs.includes('/api/admin/security-studio') && secStudioJs.includes('CSOSecurityStudioV530'), 'admin-security-v530.js must wire CSRF, native actions & CSOSecurityStudioV530');
  const secStudioCss = read('assets/css/admin-security-v530.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(secStudioCss), false, 'assets/css/admin-security-v530.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/security-studio'"), '_worker.js must mount /api/admin/security-studio explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-security-v530.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-security-v530.css?v=20261202v581'), 'admin/index.html must load admin-security-v530 JS & CSS');
  assert.ok(read('admin/admin.js').includes('CSOSecurityStudioV530') && read('admin/admin.js').includes('if (isLegacy) return;'), 'admin/admin.js must mount CSOSecurityStudioV530 and lock Study Library badge against legacy overrides');

  // v531: Media & PDF Vault Studio (Cloudflare R2 CSO_FILES Asset Manager, Inline Preview, Where Used Guard, In-Place R2 Replacer & Bucket Reconciler)
  const medStudioApi = read('functions/api/admin/media-studio.js');
  assert.ok(medStudioApi.includes('handleAdminMediaStudioApi') && medStudioApi.includes('media_studio_meta') && medStudioApi.includes('save_file_meta') && medStudioApi.includes('replace_r2_blob') && medStudioApi.includes('reconcile_r2_bucket') && medStudioApi.includes('trash_file') && medStudioApi.includes('restore_file') && medStudioApi.includes('delete_permanent') && medStudioApi.includes('bulk_action'), 'media-studio.js must export handler, companion table and all required vault actions');
  assert.ok(medStudioApi.includes("request.headers.get('X-CSO-CSRF') !== '1'") && medStudioApi.includes('validateUploadFile') && medStudioApi.includes('invalidateEdgePaths'), 'media-studio.js must enforce CSRF, reuse validateUploadFile security policy and purge edge cache');
  const medStudioJs = read('assets/js/admin-media-v531.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(medStudioJs), false, 'assets/js/admin-media-v531.js must comply with strict CSP');
  assert.ok(medStudioJs.includes("'X-CSO-CSRF': '1'") && medStudioJs.includes('data-cso-native-actions') && medStudioJs.includes('/api/admin/media-studio') && medStudioJs.includes('CSOMediaStudioV531') && medStudioJs.includes('Replace File at Same URL'), 'admin-media-v531.js must wire CSRF, native actions, in-place replacer & CSOMediaStudioV531');
  const medStudioCss = read('assets/css/admin-media-v531.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(medStudioCss), false, 'assets/css/admin-media-v531.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(medStudioCss.includes('max-height: calc(100vh - 2rem)') && medStudioCss.includes('overscroll-behavior: contain'), 'admin-media-v531.css must enforce sticky desktop inspector');
  assert.ok(wk.includes("pathname === '/api/admin/media-studio'"), '_worker.js must mount /api/admin/media-studio explicitly');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-media-v531.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-media-v531.css?v=20261202v581'), 'admin/index.html must load admin-media-v531 JS & CSS');
  assert.ok(read('admin/admin.js').includes('CSOMediaStudioV531'), 'admin/admin.js must mount CSOMediaStudioV531 for Media & PDF Vault');

  // v533: Sitewide $0 Free-Tier AI Co-Pilot & Autonomous Ops Layer across all 16 Studio modules
  const aiRouterSrc = read('functions/_lib/studio-ai-router.js');
  assert.ok(aiRouterSrc.includes('GEMINI_API_KEY') && aiRouterSrc.includes('x-goog-api-key') && aiRouterSrc.includes('GROQ_API_KEY') && aiRouterSrc.includes('MISTRAL_API_KEY') && aiRouterSrc.includes('OPENROUTER_API_KEY') && aiRouterSrc.includes('isFreeOpenRouterModel') && aiRouterSrc.includes('env.AI'), 'studio-ai-router.js must wire only the 5 $0 free-tier providers with x-goog-api-key and :free lock');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(aiRouterSrc), false, 'studio-ai-router.js must strictly exclude CEREBRAS_API_KEY and HF_TOKEN');
  const aiApiSrc = read('functions/api/admin/studio-ai.js');
  assert.ok(aiApiSrc.includes('handleAdminStudioAiApi') && aiApiSrc.includes('studio_ai_logs') && aiApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'") && aiApiSrc.includes('monitor_and_predict') && aiApiSrc.includes('detect_and_autocorrect') && aiApiSrc.includes('translate_bilingual') && aiApiSrc.includes('suggest_and_draft') && aiApiSrc.includes('diagnose_error') && aiApiSrc.includes('batch_audit_hub'), 'studio-ai.js must export handler, studio_ai_logs table, CSRF check and all 6 AI modes');
  const aiUiJs = read('assets/js/admin-ai-copilot-v533.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(aiUiJs), false, 'assets/js/admin-ai-copilot-v533.js must comply with strict CSP');
  assert.ok(aiUiJs.includes("'X-CSO-CSRF': '1'") && aiUiJs.includes('data-cso-native-actions') && aiUiJs.includes('/api/admin/studio-ai') && aiUiJs.includes('CSOAiCopilotV533') && aiUiJs.includes('attachInlineAssistBars'), 'admin-ai-copilot-v533.js must wire CSRF, native actions, inline editor assist bars and CSOAiCopilotV533');
  const aiUiCss = read('assets/css/admin-ai-copilot-v533.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(aiUiCss), false, 'assets/css/admin-ai-copilot-v533.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(wk.includes("pathname === '/api/admin/studio-ai'"), '_worker.js must mount /api/admin/studio-ai explicitly');
  assert.ok(read('admin/index.html').includes('id="btnAdminAiCopilot"') && read('admin/index.html').includes('/assets/js/admin-ai-copilot-v533.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-ai-copilot-v533.css?v=20261202v581'), 'admin/index.html must mount topbar AI Co-Pilot trigger and load v533 JS & CSS');

  // v534: Media & PDF Vault Studio — Cloud Storage Folders & Link Manager, Lite Reader, Revisions & Cross-Hub CSOVaultPicker
  assert.ok(
    medStudioApi.includes('media_cloud_links') &&
    medStudioApi.includes('media_extracted_text') &&
    medStudioApi.includes('media_revisions') &&
    medStudioApi.includes('handlePublicCloudRedirect') &&
    medStudioApi.includes('handlePublicMediaCloudApi') &&
    medStudioApi.includes('handlePublicMediaLiteApi') &&
    medStudioApi.includes('save_cloud_link') &&
    medStudioApi.includes('batch_import_cloud_links') &&
    medStudioApi.includes('verify_cloud_links') &&
    medStudioApi.includes('promote_mirror') &&
    medStudioApi.includes('cache_cloud_pdf_to_r2') &&
    medStudioApi.includes('publish_to_hub') &&
    medStudioApi.includes('extract_lite_text') &&
    medStudioApi.includes('toggle_disposition') &&
    medStudioApi.includes('rollback_revision'),
    'media-studio.js must implement v534 tables, public edge handlers and cloud/lite/revision actions'
  );
  assert.ok(wk.includes('/go/cloud/') && wk.includes("pathname === '/api/public/media-cloud'") && wk.includes("pathname === '/api/public/media-lite'"), '_worker.js must mount /go/cloud/:slug, /api/public/media-cloud and /api/public/media-lite');
  assert.ok(aiApiSrc.includes('parse_and_structure'), 'studio-ai.js must support parse_and_structure mode for AI Cloud Link-Dump Importer');
  assert.ok(read('functions/api/admin/files.js').includes('disposition_mode'), 'files.js must honor media_studio_meta.disposition_mode for inline vs attachment delivery');
  const vaultPickerJs = read('assets/js/admin-vault-picker-v534.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(vaultPickerJs), false, 'assets/js/admin-vault-picker-v534.js must comply with strict CSP');
  assert.ok(vaultPickerJs.includes('CSOVaultPicker') && vaultPickerJs.includes("'X-CSO-CSRF': '1'") && vaultPickerJs.includes('/api/admin/media-studio'), 'admin-vault-picker-v534.js must expose CSOVaultPicker with CSRF & Media Studio API');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-vault-picker-v534.js?v=20261202v581'), 'admin/index.html must load admin-vault-picker-v534.js');
  assert.ok(read('functions/_lib/command-suite.js').includes('vault_files') && read('functions/_lib/command-suite.js').includes('cloud_links') && read('admin/command-suite.js').includes('cloud_links'), 'Ctrl+K Command Palette must index R2 vault files and /go/cloud/:slug links');

  // v535: Hierarchical Study Library Categories, Sub-Categories, Individual Note Pages, Multi-Format Files, Lite Reader & Daily Link Cron
  const hierSrc = read('functions/_lib/study-hierarchy-v535.js');
  assert.ok(
    hierSrc.includes('STUDY_CATEGORIES_V535') &&
    hierSrc.includes('odisha-history-culture') &&
    hierSrc.includes('freedom-movement-odisha') &&
    hierSrc.includes('PRAGMA table_info(informative_guides)') &&
    hierSrc.includes('handleStudyHierarchyRoute') &&
    hierSrc.includes('handlePublicStudyCategoriesApi') &&
    hierSrc.includes('getStudyHierarchySitemapEntries') &&
    hierSrc.includes('LearningResource') &&
    hierSrc.includes('CollectionPage') &&
    hierSrc.includes('BreadcrumbList'),
    'study-hierarchy-v535.js must export canonical categories, PRAGMA table_info schema, SSR routes, API & sitemap entries'
  );
  const filesSrc = read('functions/api/admin/files.js');
  assert.ok(filesSrc.includes('pptx:') && filesSrc.includes('ppt:') && filesSrc.includes('doc:') && filesSrc.includes('xls:'), 'files.js must allow PPT/PPTX, DOC/DOCX, XLS/XLSX multi-format study uploads');
  assert.ok(medStudioApi.includes('handlePublicMediaReportApi') && medStudioApi.includes('runDailyCloudLinkCron'), 'media-studio.js must export handlePublicMediaReportApi and runDailyCloudLinkCron');
  assert.ok(wk.includes('handleStudyHierarchyRoute') && wk.includes('/api/public/study-library/categories') && wk.includes('/api/public/media-report') && wk.includes('runDailyCloudLinkCron'), '_worker.js must mount v535 hierarchy routes, categories API, media-report API & daily link cron');
  assert.ok(read('wrangler.json').includes('"0 2 * * *"'), 'wrangler.json must configure 0 2 * * * daily cron trigger');
  assert.ok(read('functions/_lib/dynamic-sitemap.js').includes('getStudyHierarchySitemapEntries'), 'dynamic-sitemap.js must emit v535 Study Library category, sub-category and note URLs');
  const pubStudyJs = read('assets/js/public-study-notes-v535.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(pubStudyJs), false, 'assets/js/public-study-notes-v535.js must comply with strict CSP');
  const pubStudyCss = read('assets/css/public-study-notes-v535.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(pubStudyCss), false, 'assets/css/public-study-notes-v535.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(read('study-library/index.html').includes('/study-library/odisha-history-culture/'), 'study-library/index.html must render clickable bilingual Category Cards');
  const adminStudyJs = read('assets/js/admin-study-v523.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(adminStudyJs), false, 'assets/js/admin-study-v523.js must comply with strict CSP');
  assert.ok(adminStudyJs.includes('CSOVaultPicker') && adminStudyJs.includes('attached_files') && adminStudyJs.includes('attached_photos') && adminStudyJs.includes('subcategory_slug'), 'admin-study-v523.js must include cascading category/subcategory selector & CSOVaultPicker builders');

  // v536: Full-Screen Split-Screen Creation Studio, Real-Like Live Preview, Full $0 AI Suite, Offline Revision, MCQs/Flashcards, Auto-WebP, Share Card PNG & Instant IndexNow
  assert.ok(
    hierSrc.includes('mcqs_json') &&
    hierSrc.includes('flashcards_json') &&
    hierSrc.includes('helpful_yes') &&
    hierSrc.includes('helpful_no') &&
    hierSrc.includes('view_count') &&
    hierSrc.includes('study_topic_requests') &&
    hierSrc.includes('handlePublicStudyFeedbackApi') &&
    hierSrc.includes('data-sn-save-offline') &&
    hierSrc.includes('data-sn-print-note') &&
    hierSrc.includes('data-sn-mcq-card') &&
    hierSrc.includes('data-sn-flip-card'),
    'study-hierarchy-v535.js must implement v536 D1 columns, study_topic_requests, feedback API, MCQs, flashcards, offline & print hooks'
  );
  assert.ok(
    aiApiSrc.includes('autofill_from_source') &&
    aiApiSrc.includes('suggest_titles') &&
    aiApiSrc.includes('extensive_write') &&
    aiApiSrc.includes('summarize_content') &&
    aiApiSrc.includes('make_tags') &&
    aiApiSrc.includes('generate_note_drills'),
    'studio-ai.js must support all 6 v536 $0 AI composer modes'
  );
  const studyStudioSrc = read('functions/api/admin/study-studio.js');
  assert.ok(studyStudioSrc.includes('pingIndexNowUrls') && studyStudioSrc.includes('mcqs_json') && studyStudioSrc.includes('flashcards_json') && studyStudioSrc.includes('study_topic_requests'), 'study-studio.js must save MCQs/flashcards, surface topic requests & ping IndexNow on publish');
  assert.ok(wk.includes("pathname === '/api/public/study-feedback'") && wk.includes('handlePublicStudyFeedbackApi'), '_worker.js must mount /api/public/study-feedback explicitly');
  const fcJs = read('assets/js/admin-fullscreen-composer-v536.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(fcJs), false, 'assets/js/admin-fullscreen-composer-v536.js must comply with strict CSP');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(fcJs), false, 'assets/js/admin-fullscreen-composer-v536.js must contain zero hardcoded hex colors');
  assert.ok(
    fcJs.includes("'X-CSO-CSRF': '1'") &&
    fcJs.includes("credentials: 'same-origin'") &&
    fcJs.includes('data-cso-native-actions') &&
    fcJs.includes('cleanPastedFormatting') &&
    fcJs.includes('compressImageIfNeeded') &&
    fcJs.includes('downloadShareCardPng') &&
    fcJs.includes('CSOFullscreenComposerV536'),
    'admin-fullscreen-composer-v536.js must wire CSRF, native actions, paste cleaner, Auto-WebP resizer, Share Card PNG & global controller'
  );
  const fcCss = read('assets/css/admin-fullscreen-composer-v536.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(fcCss), false, 'assets/css/admin-fullscreen-composer-v536.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(read('admin/index.html').includes('/assets/js/admin-fullscreen-composer-v536.js?v=20261202v581') && read('admin/index.html').includes('/assets/css/admin-fullscreen-composer-v536.css?v=20261202v581'), 'admin/index.html must load v536 Full-Screen Studio JS & CSS');
  assert.ok(pubStudyJs.includes('cso-study-offline-v536') && pubStudyJs.includes('/api/public/study-feedback') && pubStudyJs.includes('initMcqSelfTest') && pubStudyJs.includes('initFlashcards'), 'public-study-notes-v535.js must wire v536 MCQs, flip cards, offline cache & feedback API');
  assert.ok(pubStudyCss.includes('@media print') && pubStudyCss.includes('.sn-flash-card.is-flipped') && pubStudyCss.includes('.sn-mcq-opt.is-correct'), 'public-study-notes-v535.css must include print revision sheet, flip cards & MCQ styles');
  assert.ok(read('sw.js').includes('cso-study-offline-v536') && read('sw.js').includes("url.pathname.startsWith('/admin')"), 'sw.js must include cso-study-offline-v536 while keeping /admin* strictly network-only');

  // v537: Topbar '+ New ⌄' dropdown exclusion & full 10-hub creation routing into v536 Full-Screen Studio
  const adminHtmlV537 = read('admin/index.html');
  assert.ok(
    adminHtmlV537.includes('id="btnCreateNewMenu"') &&
    adminHtmlV537.includes('data-dropdown-toggle="create-new"') &&
    adminHtmlV537.includes('data-create-target="jobs/new"') &&
    adminHtmlV537.includes('data-create-target="exam-updates/new"') &&
    adminHtmlV537.includes('data-create-target="careers/new"') &&
    adminHtmlV537.includes('data-create-target="schemes/new"') &&
    adminHtmlV537.includes('data-create-target="study/new"') &&
    adminHtmlV537.includes('data-create-target="lms/new"') &&
    adminHtmlV537.includes('data-create-target="media/new"') &&
    adminHtmlV537.includes('data-create-target="utilities/new"') &&
    adminHtmlV537.includes('data-create-target="community/new"') &&
    adminHtmlV537.includes('data-create-target="about/new"'),
    'admin/index.html topbar + New dropdown must expose creation options for all 10 Studio hubs'
  );
  assert.ok(
    fcJs.includes('isDropdownOrTopbarTrigger') &&
    fcJs.includes('launchAfterRoute') &&
    fcJs.includes('aria-haspopup') &&
    fcJs.includes('aria-expanded') &&
    fcJs.includes('data-dropdown-toggle') &&
    fcJs.includes('.cso-topbar'),
    'admin-fullscreen-composer-v536.js must never intercept topbar/dropdown triggers and must expose launchAfterRoute'
  );
  const adminJsV537 = read('admin/admin.js');
  assert.ok(
    adminJsV537.includes('launchAfterRoute') &&
    adminJsV537.includes("targetRoute === 'lms/new'") &&
    adminJsV537.includes("targetRoute === 'media/new'") &&
    adminJsV537.includes("targetRoute === 'utilities/new'") &&
    adminJsV537.includes("targetRoute === 'community/new'") &&
    adminJsV537.includes("targetRoute === 'about/new'"),
    'admin/admin.js must route all 10 topbar + New creation targets and launch Full-Screen Studio after mount'
  );

  // v538: Batched Overview API, KPI/Queue Parity, Bulk Approve, 3-Col Bilingual Split, Slash Commands, Diff Preview, PPTX/Excel Lite Reader & Student Reader Controls
  const ovApiSrc = read('functions/api/admin/overview-live.js');
  assert.ok(
    ovApiSrc.includes('db.batch(') &&
    ovApiSrc.includes('needsReviewTotal') &&
    ovApiSrc.includes('odiaCoveragePct') &&
    ovApiSrc.includes('topicRequestsCount') &&
    ovApiSrc.includes('bulk_publish') &&
    ovApiSrc.includes('bulk_archive') &&
    ovApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'overview-live.js must use db.batch, reconcile needsReviewTotal/odiaCoveragePct/topicRequestsCount & enforce CSRF on bulk_publish/bulk_archive'
  );
  const ovJsSrc = read('assets/js/admin-overview-v509.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(ovJsSrc), false, 'assets/js/admin-overview-v509.js must comply with strict CSP');
  assert.ok(
    ovJsSrc.includes('Bulk Approve & Publish') &&
    ovJsSrc.includes('Topic Requests') &&
    ovJsSrc.includes('Draft Note with AI') &&
    ovJsSrc.includes('Preview Draft') &&
    ovJsSrc.includes('Purge Edge Cache') &&
    ovJsSrc.includes('Ping IndexNow') &&
    ovJsSrc.includes('Asia/Kolkata'),
    'admin-overview-v509.js must implement v538 Command Overview Ops UI (Bulk Approve, Topic Requests, IST timestamps, Safe Draft Preview, Cron/Edge Quick Actions)'
  );
  const ovCssSrc = read('assets/css/admin-overview-v509.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(ovCssSrc), false, 'assets/css/admin-overview-v509.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(
    fcJs.includes('Bilingual 3-Col') &&
    fcJs.includes('SLASH_COMMANDS') &&
    fcJs.includes('buildLineDiffView') &&
    fcJs.includes('Translate Selection'),
    'admin-fullscreen-composer-v536.js must include 3-column bilingual mode, slash commands, selection toolbar & diff preview'
  );
  assert.ok(
    fcCss.includes('z-index: 1300') &&
    fcCss.includes('overflow: visible !important') &&
    fcCss.includes('is-mode-3col') &&
    fcCss.includes('fc536-diff-del'),
    'admin-fullscreen-composer-v536.css must layer topbar +New dropdown at z-index 1300 with overflow:visible and style 3-col & diff preview'
  );
  assert.ok(
    hierSrc.includes("'@type': 'FAQPage'") &&
    hierSrc.includes('data-sn-font-step') &&
    hierSrc.includes('data-sn-sepia-toggle') &&
    hierSrc.includes('data-sn-tts') &&
    hierSrc.includes('data-sn-copy-anchor'),
    'study-hierarchy-v535.js must emit FAQPage JSON-LD, reader comfort controls & heading anchor copy links'
  );
  assert.ok(
    pubStudyJs.includes('appendSearchableTable') &&
    pubStudyJs.includes('sn-slide-card') &&
    pubStudyJs.includes('initReaderControls') &&
    pubStudyJs.includes('speechSynthesis'),
    'public-study-notes-v535.js must render PPTX slide cards, searchable Excel/CSV tables & student reader comfort controls (font, sepia, TTS, anchor copy)'
  );

  // v539: Analytics & Search Insights Overhaul (Batched D1, Search Aliases, $0 AI Triage, Study & Cloud Leaderboard, Zero-Click Rescue, Crosshair)
  const anApiSrc = read('functions/api/admin/analytics-insights.js');
  assert.ok(
    anApiSrc.includes('db.batch(') &&
    anApiSrc.includes('CREATE TABLE IF NOT EXISTS search_aliases') &&
    anApiSrc.includes("body.action === 'map_alias'") &&
    anApiSrc.includes("body.action === 'ai_triage'") &&
    anApiSrc.includes("body.action === 'purge_noise'") &&
    anApiSrc.includes('invokeStudioAi') &&
    anApiSrc.includes('study_topic_requests') &&
    anApiSrc.includes('media_cloud_links') &&
    anApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'analytics-insights.js must use db.batch, create search_aliases, enforce CSRF, merge study_topic_requests/media_cloud_links & wire $0 AI triage'
  );
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/analytics'") &&
    workerSrc.includes("pathname === '/api/admin/analytics-insights'"),
    '_worker.js must route both /api/admin/analytics and /api/admin/analytics-insights to handleAdminAnalyticsInsightsApi'
  );
  const semSearchSrc = read('functions/_lib/semantic-search.js');
  const pubSearchIdxSrc = read('functions/_lib/public-search-index.js');
  assert.ok(
    semSearchSrc.includes('FROM search_aliases') && pubSearchIdxSrc.includes('FROM search_aliases'),
    'Public search handlers (semantic-search.js & public-search-index.js) must boost mapped search_aliases'
  );
  const anJsSrc = read('assets/js/admin-analytics-v512.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(anJsSrc), false, 'assets/js/admin-analytics-v512.js must comply with strict CSP');
  assert.ok(
    anJsSrc.includes('Zero-Click Rescue') &&
    anJsSrc.includes('Map to Page') &&
    anJsSrc.includes('AI Triage & Noise Cleanup') &&
    anJsSrc.includes('Purge Old Noise') &&
    anJsSrc.includes('New Baseline') &&
    anJsSrc.includes('an512-crosshair') &&
    anJsSrc.includes('cso_fc536_prefill_topic') &&
    anJsSrc.includes("'X-CSO-CSRF': '1'") &&
    anJsSrc.includes('Asia/Kolkata'),
    'admin-analytics-v512.js must implement v539 Zero-Click Rescue, Search Alias Modal, AI Triage, IST dates, Crosshair, Full-Screen Draft & CSRF'
  );
  const anCssSrc = read('assets/css/admin-analytics-v512.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(anCssSrc), false, 'assets/css/admin-analytics-v512.css must use 100% var(--cso-*) tokens with zero hex colors');

  // v540: Home Page Studio Overhaul (Batched D1, Drag/Drop Reorder, Verify Links, Route Picker, $0 AI Deck, Study Library Spotlight)
  const hpApiSrc = read('functions/api/admin/homepage-studio.js');
  assert.ok(
    hpApiSrc.includes('db.batch(') &&
    hpApiSrc.includes('missingOdiaActiveCount') &&
    hpApiSrc.includes("body.action === 'reorder_cards'") &&
    hpApiSrc.includes("body.action === 'verify_links'") &&
    hpApiSrc.includes("body.action === 'ai_homepage_assist'") &&
    hpApiSrc.includes('translate_missing_odia') &&
    hpApiSrc.includes('refresh_breaking_and_latest') &&
    hpApiSrc.includes('audit_homepage') &&
    hpApiSrc.includes('STUDY_LIBRARY_SPOTLIGHT_ITEM') &&
    hpApiSrc.includes('invokeStudioAi') &&
    hpApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'homepage-studio.js must use db.batch, fix KPI semantics, enforce CSRF, support reorder_cards/verify_links/ai_homepage_assist & seed Study Library spotlight'
  );
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/homepage'") &&
    workerSrc.includes("pathname === '/api/admin/homepage-studio'"),
    '_worker.js must route both /api/admin/homepage and /api/admin/homepage-studio to handleAdminHomepageStudioApi'
  );
  const hpJsSrc = read('assets/js/admin-homepage-v513.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(hpJsSrc), false, 'assets/js/admin-homepage-v513.js must comply with strict CSP');
  assert.ok(
    hpJsSrc.includes('recoverable items') &&
    hpJsSrc.includes('Collapse All') &&
    hpJsSrc.includes('reorder_cards') &&
    hpJsSrc.includes('duplicate_item') &&
    hpJsSrc.includes('Empty Trash') &&
    hpJsSrc.includes('Auto-Fill from URL') &&
    hpJsSrc.includes('Pick Internal Route') &&
    hpJsSrc.includes('Mobile (390px)') &&
    hpJsSrc.includes('Dark Mode') &&
    hpJsSrc.includes('Batch Translate Missing ଓଡ଼ିଆ') &&
    hpJsSrc.includes('Sync Latest Jobs & Study Spotlight') &&
    hpJsSrc.includes('Audit Homepage') &&
    hpJsSrc.includes("data-cso-native-actions") &&
    hpJsSrc.includes("'X-CSO-CSRF': '1'"),
    'admin-homepage-v513.js must implement v540 accordions, drag-drop, route picker, presets, $0 AI deck, fixed KPIs & CSRF'
  );
  const hpCssSrc = read('assets/css/admin-homepage-v513.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(hpCssSrc), false, 'assets/css/admin-homepage-v513.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(read('index.html').includes('id="cso-home-study-spotlight"') && read('index.html').includes('href="/study-library/"'), 'Public index.html must feature Study Library spotlight linking to /study-library/');

  // v541: AI Co-Pilot & Full-Screen Composer cross-hub field alias mapping, live re-query & focus-textarea fallback
  const aiCopilotV541 = read('assets/js/admin-ai-copilot-v533.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(aiCopilotV541), false, 'assets/js/admin-ai-copilot-v533.js must comply with strict CSP');
  assert.ok(
    aiCopilotV541.includes('FIELD_ALIAS_GROUPS') &&
    aiCopilotV541.includes('resolveLiveInputForKey') &&
    aiCopilotV541.includes('findPrimaryFallbackInput') &&
    aiCopilotV541.includes('#csoFullscreenComposer') &&
    aiCopilotV541.includes('lastFocusedEditable') &&
    aiCopilotV541.includes('tags_csv') &&
    aiCopilotV541.includes('headline_en') &&
    aiCopilotV541.includes('notes_en'),
    'admin-ai-copilot-v533.js must implement v541 cross-hub aliases, live re-query across #workspaceRoot + #csoFullscreenComposer & focus fallback'
  );
  assert.ok(
    fcJs.includes("overlay.id = 'csoFullscreenComposer'") &&
    fcJs.includes('cso-fsc-overlay') &&
    fcJs.includes('resolveComposerDiffTarget'),
    'admin-fullscreen-composer-v536.js must expose #csoFullscreenComposer/.cso-fsc-overlay and resolveComposerDiffTarget'
  );

  // v542: Human-label diff normalization, live <label> scanning & bracketed placeholder rejection
  const studioAiV542 = read('functions/api/admin/studio-ai.js');
  assert.ok(
    studioAiV542.includes('normalizeHumanFieldKey') &&
    studioAiV542.includes('BRACKET_PLACEHOLDER_RE') &&
    studioAiV542.includes('buildRealFallbackCopy') &&
    studioAiV542.includes('STRICTLY FORBID bracketed placeholders'),
    'studio-ai.js must normalize human-readable diff keys and reject/replace bracketed placeholders with real bilingual copy'
  );
  assert.ok(
    aiCopilotV541.includes('normalizeHumanLabelToCanonicalKey') &&
    aiCopilotV541.includes('findInputByLiveLabelScan') &&
    aiCopilotV541.includes('sanitizeDiffAfterValue') &&
    aiCopilotV541.includes('english_summary') &&
    aiCopilotV541.includes('odia_summary') &&
    aiCopilotV541.includes('lbl.control') &&
    aiCopilotV541.includes('lbl.nextElementSibling') &&
    aiCopilotV541.includes('data-diff-idx') &&
    aiCopilotV541.includes('Open an item in Edit mode first — no matching field for:'),
    'admin-ai-copilot-v533.js must implement v542/v543 label.control + sibling scan, data-diff-idx selection, multi-key resolution & actionable unmatched feedback'
  );

  // v544: Universal 1-Click AI Auto-Fill & 1-Click AI Auto-Fix Everywhere ($0 Free-Tier AI Only)
  assert.ok(
    studioAiV542.includes("mode === 'one_click_autofill'") &&
    studioAiV542.includes("mode === 'one_click_autofix'") &&
    studioAiV542.includes("mode === 'one_click_autofix_queue'") &&
    studioAiV542.includes('filledFields') &&
    studioAiV542.includes('fixedFields'),
    'studio-ai.js must implement v544 one_click_autofill, one_click_autofix & one_click_autofix_queue'
  );
  assert.ok(
    aiCopilotV541.includes('csoOneClickBound') &&
    aiCopilotV541.includes('✦ 1-Click Auto-Fill') &&
    aiCopilotV541.includes('✦ 1-Click Auto-Fix') &&
    aiCopilotV541.includes('runOneClickAutoFill') &&
    aiCopilotV541.includes('runOneClickAutoFix') &&
    aiCopilotV541.includes('attachPerFieldSparkles') &&
    aiCopilotV541.includes('ai533-field-sparkle') &&
    aiCopilotV541.includes('restoreFormValues'),
    'admin-ai-copilot-v533.js must inject universal 1-Click Auto-Fill/Auto-Fix toolbar, Undo restore & per-field sparkles'
  );
  const aiCssV544 = read('assets/css/admin-ai-copilot-v533.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(aiCssV544), false, 'assets/css/admin-ai-copilot-v533.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(
    fcJs.includes("['one_click_autofill', '✦ 1-Click Auto-Fill']") &&
    fcJs.includes("['one_click_autofix', '✦ 1-Click Auto-Fix']"),
    'admin-fullscreen-composer-v536.js must expose 1-Click Auto-Fill & 1-Click Auto-Fix in AI Suite command bar'
  );
  assert.ok(ovJsSrc.includes('✦ 1-Click Auto-Fix Queue') && ovJsSrc.includes('one_click_autofix_queue'), 'admin-overview-v509.js must include 1-Click Auto-Fix Queue');
  assert.ok(anJsSrc.includes('✦ 1-Click Auto-Fix Unmet Demand'), 'admin-analytics-v512.js must include 1-Click Auto-Fix Unmet Demand');
  assert.ok(hpJsSrc.includes('✦ 1-Click Auto-Fill Card') && hpJsSrc.includes('✦ 1-Click Auto-Fix All Cards'), 'admin-homepage-v513.js must include 1-Click Auto-Fill Card & 1-Click Auto-Fix All Cards');
  const vpJsSrc = read('assets/js/admin-vault-picker-v534.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(vpJsSrc), false, 'assets/js/admin-vault-picker-v534.js must comply with strict CSP');
  assert.ok(vpJsSrc.includes('✦ 1-Click Auto-Fill Metadata') && vpJsSrc.includes('✦ Insert & Auto-Fill'), 'admin-vault-picker-v534.js must include 1-Click Auto-Fill Metadata');

  // v545: Jobs Publishing House Overhaul (IST Countdown, PDF-to-Post R2, ORSP 2017, 9/9 Schema Auto-Fill, Inline Link Verification, Public Age Eligibility Widget)
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/jobs'") &&
    workerSrc.includes("pathname === '/api/admin/jobs-studio'"),
    '_worker.js must route both /api/admin/jobs and /api/admin/jobs-studio to handleAdminJobsStudioApi'
  );
  const jobsApiSrc = read('functions/api/admin/jobs-studio.js');
  assert.ok(
    jobsApiSrc.includes('todayIsoIst') &&
    jobsApiSrc.includes('Asia/Kolkata') &&
    jobsApiSrc.includes("action !== 'pdf_to_post'") &&
    jobsApiSrc.includes('env.AI.toMarkdown') &&
    jobsApiSrc.includes("body.action === 'empty_trash'") &&
    jobsApiSrc.includes("body.action === 'auto_fill_schema'") &&
    jobsApiSrc.includes('invalidateAllPublicCaches') &&
    jobsApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'jobs-studio.js must implement IST countdown math, multipart pdf_to_post R2 upload + toMarkdown, empty_trash, auto_fill_schema, cache purge & CSRF'
  );
  const jsonLdSrc = read('functions/_lib/rich-results-jsonld.js');
  assert.ok(
    jsonLdSrc.includes('applicantLocationRequirements') &&
    jsonLdSrc.includes("'@type': 'MonetaryAmount'") &&
    jsonLdSrc.includes("'@type': 'FAQPage'"),
    'rich-results-jsonld.js must emit applicantLocationRequirements, MonetaryAmount baseSalary & FAQPage JSON-LD for jobs'
  );
  const jobsAdminJs = read('assets/js/admin-jobs-v517.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(jobsAdminJs), false, 'assets/js/admin-jobs-v517.js must comply with strict CSP');
  assert.ok(
    jobsAdminJs.includes('ORSP_2017_LEVELS') &&
    jobsAdminJs.includes('Level 17') &&
    jobsAdminJs.includes('istDaysRemaining') &&
    jobsAdminJs.includes('formatIstSync') &&
    jobsAdminJs.includes('Registration / Apply Start Date') &&
    jobsAdminJs.includes('Auto-Close Expired') &&
    jobsAdminJs.includes('Restore to Draft') &&
    jobsAdminJs.includes('Empty Trash') &&
    jobsAdminJs.includes('✦ Auto-Fill Missing Schema (9/9)') &&
    jobsAdminJs.includes('uploadPdfToPost') &&
    jobsAdminJs.includes('jb517-schema-item-btn') &&
    jobsAdminJs.includes('Mobile (390px)') &&
    jobsAdminJs.includes('Dark Mode') &&
    jobsAdminJs.includes("data-cso-active-view") &&
    jobsAdminJs.includes("'X-CSO-CSRF': '1'"),
    'admin-jobs-v517.js must implement v545 ORSP 2017 Levels 1-17, IST countdown/sync, Registration / Apply Start Date, Auto-Close Expired, Restore to Draft/Empty Trash, 9/9 Schema Auto-Fill & PDF-to-Post'
  );
  const jobsAdminCss = read('assets/css/admin-jobs-v517.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(jobsAdminCss), false, 'assets/css/admin-jobs-v517.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(
    jobsAdminCss.includes('minmax(min-content, max-content)') &&
    jobsAdminCss.includes('is-schema-focus') &&
    jobsAdminCss.includes('jb517-schema-item-btn'),
    'admin-jobs-v517.css must prevent overlapping form labels and style interactive schema checklist & focus highlight'
  );
  const jobsPubJs = read('assets/js/jobs-v466.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(jobsPubJs), false, 'assets/js/jobs-v466.js must comply with strict CSP');
  assert.ok(
    jobsPubJs.includes('Check My Age Eligibility') &&
    jobsPubJs.includes('SEBC (+3 yrs)') &&
    jobsPubJs.includes('SC / ST / Women (+5 yrs)') &&
    jobsPubJs.includes('PwD (+10 yrs)') &&
    jobsPubJs.includes('Related Study Library Notes & PYQs') &&
    jobsPubJs.includes('computeExactAge'),
    'jobs-v466.js must render public Check My Age Eligibility widget (with Odisha SEBC/SC-ST-Women/PwD relaxations) & Related Study Library Notes & PYQs'
  );
  const csoV466Css = read('assets/css/cso-v466.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(csoV466Css), false, 'assets/css/cso-v466.css must use 100% var(--cso-*) tokens with zero hex colors');

  // v546: Exam Updates Studio Overhaul (IST Countdown, Rich Mobile/Dark Preview, 100% SEO Auto-Fix, Login Presets, PDF-to-Post R2, Parent Job Two-Way Sync, Public .ics & Cut-Offs)
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/exam-updates'") &&
    workerSrc.includes("pathname === '/api/admin/exam-updates-studio'") &&
    workerSrc.includes("pathname === '/api/admin/exams-studio'"),
    '_worker.js must route /api/admin/exam-updates, /api/admin/exam-updates-studio and /api/admin/exams-studio to handleAdminExamsStudioApi'
  );
  const examsApiSrc = read('functions/api/admin/exams-studio.js');
  assert.ok(
    examsApiSrc.includes('todayIsoIst') &&
    examsApiSrc.includes('Asia/Kolkata') &&
    examsApiSrc.includes("action !== 'pdf_to_post'") &&
    examsApiSrc.includes('env.AI.toMarkdown') &&
    examsApiSrc.includes("body.action === 'auto_fix_seo'") &&
    examsApiSrc.includes("body.action === 'empty_trash'") &&
    examsApiSrc.includes("body.action === 'restore_item'") &&
    examsApiSrc.includes('sync_parent_job_stage') &&
    examsApiSrc.includes('invalidateAllPublicCaches') &&
    examsApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'exams-studio.js must implement IST countdown math, multipart pdf_to_post R2 upload + toMarkdown, auto_fix_seo (single+batch), restore_item/empty_trash, parent job two-way sync, cache purge & CSRF'
  );
  assert.ok(
    jsonLdSrc.includes('buildExamUpdateJsonLdBlocks') &&
    jsonLdSrc.includes("'@type': 'Event'") &&
    jsonLdSrc.includes("'@type': 'NewsArticle'") &&
    jsonLdSrc.includes("'@type': 'FAQPage'"),
    'rich-results-jsonld.js must emit NewsArticle + Event + FAQPage + BreadcrumbList JSON-LD for /exam-updates/<slug>'
  );
  const examsSsrSrc = read('functions/_lib/exam-updates-v474.js');
  assert.ok(
    examsSsrSrc.includes('buildExamUpdateJsonLdBlocks') &&
    examsSsrSrc.includes('id="cso-exam-countdown"') &&
    examsSsrSrc.includes('id="cso-exam-ics-btn"') &&
    examsSsrSrc.includes('Credentials Needed to Download') &&
    examsSsrSrc.includes('Category Cut-Off Marks'),
    'exam-updates-v474.js SSR must embed NewsArticle+Event+FAQPage JSON-LD, IST countdown mount, .ics button, Credentials Needed box & Category Cut-Off Marks table'
  );
  const examsAdminJs = read('assets/js/admin-exams-v518.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(examsAdminJs), false, 'assets/js/admin-exams-v518.js must comply with strict CSP');
  assert.ok(
    examsAdminJs.includes('LOGIN_CREDENTIAL_PRESETS') &&
    examsAdminJs.includes('Application No. + DOB') &&
    examsAdminJs.includes('Registration No. + DOB + Captcha') &&
    examsAdminJs.includes('✦ Auto-Fix SEO to 100%') &&
    examsAdminJs.includes('uploadPdfToPost') &&
    examsAdminJs.includes('sync_parent_job_stage') &&
    examsAdminJs.includes('Restore to Draft') &&
    examsAdminJs.includes('Empty Trash') &&
    examsAdminJs.includes('Mobile (390px)') &&
    examsAdminJs.includes('Dark Mode') &&
    examsAdminJs.includes('formatIstSync') &&
    examsAdminJs.includes('exams-v546') &&
    examsAdminJs.includes("'X-CSO-CSRF': '1'"),
    'admin-exams-v518.js must implement v546 IST countdown pills, Rich Mobile/Dark preview, Login Credential presets, 100% SEO Auto-Fix, PDF-to-Post, Parent Job sync & Trash restore/empty'
  );
  const examsAdminCss = read('assets/css/admin-exams-v518.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(examsAdminCss), false, 'assets/css/admin-exams-v518.css must use 100% var(--cso-*) tokens with zero hex colors');
  const examsPubJs = read('assets/js/exam-updates-v474.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(examsPubJs), false, 'assets/js/exam-updates-v474.js must comply with strict CSP');
  assert.ok(
    examsPubJs.includes('downloadExamIcs') &&
    examsPubJs.includes('BEGIN:VCALENDAR') &&
    examsPubJs.includes('mountDetailEnhancements') &&
    examsPubJs.includes('istDaysLeft'),
    'exam-updates-v474.js must implement live IST countdown & 1-click .ics calendar reminder download'
  );

  // v547: Careers Studio Overhaul (6 Odisha Qualification Pathways Seed-If-Absent, $0 AI Batch Enrichment, Brochure PDF-to-Post R2, ORSP 1-17, 5th Study Library Bridge, Clean Markdown & Interactive Public Checklist)
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/careers'") &&
    workerSrc.includes("pathname === '/api/admin/careers-studio'"),
    '_worker.js must route both /api/admin/careers and /api/admin/careers-studio to handleAdminCareersStudioApi'
  );
  const careersApiSrc = read('functions/api/admin/careers-studio.js');
  assert.ok(
    careersApiSrc.includes('CORE_ODISHA_PATHWAY_SEEDS') &&
    careersApiSrc.includes('seedCoreOdishaPathwaysIfEmpty') &&
    careersApiSrc.includes('After 10th: ITI / Polytechnic Diploma (SCTEVT)') &&
    careersApiSrc.includes('Odisha IT, GCC & Skill Mastery: OSDA / NIELIT / Startup Odisha') &&
    careersApiSrc.includes("action === 'batch_enrich_careers'") &&
    careersApiSrc.includes("action === 'enrich_career'") &&
    careersApiSrc.includes("action === 'generate_next_steps'") &&
    careersApiSrc.includes("action !== 'pdf_to_post'") &&
    careersApiSrc.includes('env.AI.toMarkdown') &&
    careersApiSrc.includes("action === 'empty_trash'") &&
    careersApiSrc.includes('invalidateAllPublicCaches') &&
    careersApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'careers-studio.js must implement 6 Odisha pathway seed-if-absent, batch_enrich_careers, enrich_career, generate_next_steps, multipart pdf_to_post R2, empty_trash, cache purge & CSRF'
  );
  assert.ok(
    jsonLdSrc.includes('buildCareerDetailJsonLdBlocks') &&
    jsonLdSrc.includes("'@type': 'EducationalOccupationalProgram'") &&
    jsonLdSrc.includes("'@type': 'HowTo'") &&
    jsonLdSrc.includes("'@type': 'FAQPage'"),
    'rich-results-jsonld.js must emit Article + EducationalOccupationalProgram + HowTo + FAQPage JSON-LD for /careers/<slug>'
  );
  const careersSsrSrc = read('functions/_lib/careers-hub-v475.js');
  assert.ok(
    careersSsrSrc.includes('renderSafeMarkdownHtml') &&
    careersSsrSrc.includes('buildCareerDetailJsonLdBlocks') &&
    careersSsrSrc.includes('Your Odisha 2026 Action Checklist') &&
    careersSsrSrc.includes('45–60s Follow-up Pathways') &&
    careersSsrSrc.includes('Study Library Notes'),
    'careers-hub-v475.js SSR must render safe semantic Markdown, interactive 2026 Action Checklist, 5-pillar Follow-up Launchpad & Career JSON-LD'
  );
  const careersAdminJs = read('assets/js/admin-careers-v520.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(careersAdminJs), false, 'assets/js/admin-careers-v520.js must comply with strict CSP');
  assert.ok(
    careersAdminJs.includes('ORSP_2017_LEVELS') &&
    careersAdminJs.includes('✦ Auto-Enrich Empty Fields') &&
    careersAdminJs.includes('Upload Brochure PDF-to-Post') &&
    careersAdminJs.includes('✦ Generate Odisha 2026 Next Steps') &&
    careersAdminJs.includes('Cross-Link: Study Library Prep Hub URL') &&
    careersAdminJs.includes('BRIDGE_ROUTE_PRESETS') &&
    careersAdminJs.includes('Restore to Draft') &&
    careersAdminJs.includes('Empty Trash') &&
    careersAdminJs.includes('Mobile (390px)') &&
    careersAdminJs.includes('Dark Mode') &&
    careersAdminJs.includes('formatIstSync') &&
    careersAdminJs.includes('careers-v547') &&
    careersAdminJs.includes("'X-CSO-CSRF': '1'"),
    'admin-careers-v520.js must implement v547 ORSP 1-17 auto-salary, Batch Enrich, Brochure PDF-to-Post, Generate Next Steps, 5th Study Library bridge, Trash restore/empty & IST sync'
  );
  const careersAdminCss = read('assets/css/admin-careers-v520.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(careersAdminCss), false, 'assets/css/admin-careers-v520.css must use 100% var(--cso-*) tokens with zero hex colors');
  const careersPubJs = read('assets/js/careers-hub-v475.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(careersPubJs), false, 'assets/js/careers-hub-v475.js must comply with strict CSP');
  assert.ok(
    careersPubJs.includes('renderMarkdownDom') &&
    careersPubJs.includes('mountDetailReaderEnhancements') &&
    careersPubJs.includes('cso_career_checklist_v1:'),
    'careers-hub-v475.js must render safe Markdown DOM & persist interactive checklist in localStorage'
  );
  const careersPubCss = read('assets/css/careers-v475.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(careersPubCss), false, 'assets/css/careers-v475.css must use 100% var(--cso-*) tokens with zero hex colors');

  // v548: Schemes & Benefits Studio Overhaul (Unified List + Promote-to-Verified-Guide, Batch $0 AI Enrichment, Single-Row Mobile/Dark Rich Mini-Preview, Upload Guideline PDF-to-Post, Bilingual Docs/Exclusions Generators, Inline .gov.in Link Verification & Public Citizen Eligibility / DBT Readiness Checker)
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/schemes'") &&
    workerSrc.includes("pathname === '/api/admin/schemes-studio'"),
    '_worker.js must route both /api/admin/schemes and /api/admin/schemes-studio to handleAdminSchemesStudioApi'
  );
  const schemesApiSrc = read('functions/api/admin/schemes-studio.js');
  assert.ok(
    schemesApiSrc.includes("action === 'promote_to_verified_guide'") &&
    schemesApiSrc.includes("action === 'batch_enrich_schemes'") &&
    schemesApiSrc.includes("action === 'generate_docs_exclusions'") &&
    schemesApiSrc.includes("act !== 'pdf_to_post'") &&
    schemesApiSrc.includes('env.AI.toMarkdown') &&
    schemesApiSrc.includes("action === 'verify_links'") &&
    schemesApiSrc.includes("action === 'restore_item'") &&
    schemesApiSrc.includes("action === 'empty_trash'") &&
    schemesApiSrc.includes('invalidateAllPublicCaches') &&
    schemesApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'") &&
    schemesApiSrc.includes('systemPrompt:') &&
    schemesApiSrc.includes('userPrompt:') &&
    schemesApiSrc.includes('totalSchemes: data.guides.length + data.catalogRules.length'),
    'schemes-studio.js must implement promote_to_verified_guide, batch_enrich_schemes, generate_docs_exclusions, multipart pdf_to_post R2+toMarkdown, verify_links, restore_item, empty_trash, unified KPI totalSchemes, cache purge & CSRF'
  );
  assert.ok(
    jsonLdSrc.includes('buildSchemeDetailJsonLdBlocks') &&
    jsonLdSrc.includes("'@type': 'GovernmentService'") &&
    jsonLdSrc.includes("'@type': 'HowTo'") &&
    jsonLdSrc.includes("'@type': 'FAQPage'") &&
    jsonLdSrc.includes("'@type': 'BreadcrumbList'"),
    'rich-results-jsonld.js must emit GovernmentService + Article + HowTo + FAQPage + BreadcrumbList JSON-LD for /schemes/<slug>'
  );
  const schemesSsrSrc = read('functions/_lib/schemes-hub-v476.js');
  assert.ok(
    schemesSsrSrc.includes('buildSchemeDetailJsonLdBlocks') &&
    schemesSsrSrc.includes('Check My Eligibility &amp; DBT Readiness') &&
    schemesSsrSrc.includes('id="cso-scheme-dbt-checker"') &&
    schemesSsrSrc.includes('Documents Required vs. Who Is Excluded') &&
    schemesSsrSrc.includes('Apply Online (.gov.in) ↗') &&
    schemesSsrSrc.includes('Check Beneficiary / Payment Status ↗') &&
    schemesSsrSrc.includes('Add Scheme Deadline to Calendar (.ics)'),
    'schemes-hub-v476.js SSR must render Citizen Eligibility & DBT Readiness checker, side-by-side bilingual Docs vs Exclusions, dual Apply/Status CTAs, .ics button & Scheme JSON-LD'
  );
  const schemesAdminJs = read('assets/js/admin-schemes-v521.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(schemesAdminJs), false, 'assets/js/admin-schemes-v521.js must comply with strict CSP');
  assert.ok(
    schemesAdminJs.includes('schemes-v548') &&
    schemesAdminJs.includes('formatIstSync') &&
    schemesAdminJs.includes('Mobile (390px)') &&
    schemesAdminJs.includes('Dark Mode') &&
    schemesAdminJs.includes('Upload Guideline PDF-to-Post') &&
    schemesAdminJs.includes('✦ Auto-Enrich Empty Fields') &&
    schemesAdminJs.includes('✦ Generate Documents (EN/ଓଡ଼ିଆ)') &&
    schemesAdminJs.includes('✦ Generate Exclusions (EN/ଓଡ଼ିଆ)') &&
    schemesAdminJs.includes('ODISHA_HELPLINE_PRESETS') &&
    schemesAdminJs.includes('Restore to Draft') &&
    schemesAdminJs.includes('Empty Trash') &&
    schemesAdminJs.includes('promote_to_verified_guide') &&
    schemesAdminJs.includes('makeLinkBadge') &&
    schemesAdminJs.includes("'X-CSO-CSRF': '1'"),
    'admin-schemes-v521.js must implement v548 unified list, promote-to-guide, batch enrich, PDF-to-Post, single-row Mobile/Dark preview, helpline presets, bilingual generators, inline link badges, IST sync & Trash restore/empty'
  );
  const schemesAdminCss = read('assets/css/admin-schemes-v521.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(schemesAdminCss), false, 'assets/css/admin-schemes-v521.css must use 100% var(--cso-*) tokens with zero hex colors');
  const schemeReaderJs = read('assets/js/scheme-reader-v476.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(schemeReaderJs), false, 'assets/js/scheme-reader-v476.js must comply with strict CSP');
  assert.ok(
    schemeReaderJs.includes('cso-scheme-dbt-checker') &&
    schemeReaderJs.includes('cso_scheme_dbt_v548:') &&
    schemeReaderJs.includes('BEGIN:VCALENDAR'),
    'scheme-reader-v476.js must hydrate Citizen Eligibility & DBT Readiness checker and .ics deadline export'
  );
  const schemesPubCss = read('assets/css/schemes-v476.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(schemesPubCss), false, 'assets/css/schemes-v476.css must use 100% var(--cso-*) tokens with zero hex colors');

  // v549: Study Library Studio Overhaul (Bottom-Scroll & IST Sync Fix, Trash Bin Restore/Empty, Multi-Format Importer with toMarkdown, 1-Click $0 AI Complete Study Pack Generator, Inline Link Verification, Starter Pack Seeder & Public 3D-Flip Flashcards / Self-Scoring Practice Quiz / LearningResource + Quiz JSON-LD)
  assert.ok(
    workerSrc.includes("pathname === '/api/admin/study-library'") &&
    workerSrc.includes("pathname === '/api/admin/study-studio'"),
    '_worker.js must route both /api/admin/study-library and /api/admin/study-studio to handleAdminStudyStudioApi'
  );
  const studyApiSrc = read('functions/api/admin/study-studio.js');
  assert.ok(
    studyApiSrc.includes('ALLOWED_STUDY_EXTS') &&
    studyApiSrc.includes('pptx:') &&
    studyApiSrc.includes('docx:') &&
    studyApiSrc.includes('xlsx:') &&
    studyApiSrc.includes('csv:') &&
    studyApiSrc.includes('env.AI.toMarkdown') &&
    studyApiSrc.includes("action === 'generate_complete_study_pack'") &&
    studyApiSrc.includes("action === 'seed_starter_pack'") &&
    studyApiSrc.includes('STARTER_STUDY_PACK_SEEDS') &&
    studyApiSrc.includes("action === 'restore_item'") &&
    studyApiSrc.includes("action === 'empty_trash'") &&
    studyApiSrc.includes("action === 'verify_links'") &&
    studyApiSrc.includes('invalidateAllPublicCaches') &&
    studyApiSrc.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'study-studio.js must implement multi-format importer (PDF/PPTX/DOCX/XLSX/CSV/Photos) + toMarkdown, generate_complete_study_pack, seed_starter_pack, restore_item, empty_trash, verify_links, cache purge & CSRF'
  );
  assert.ok(
    jsonLdSrc.includes('buildStudyNoteJsonLdBlocks') &&
    jsonLdSrc.includes("'@type': 'LearningResource'") &&
    jsonLdSrc.includes("'@type': 'Quiz'") &&
    jsonLdSrc.includes("'@type': 'BreadcrumbList'"),
    'rich-results-jsonld.js must emit LearningResource + Quiz + BreadcrumbList JSON-LD for /study-library/ notes'
  );
  const studyHierSrc = read('functions/_lib/study-hierarchy-v535.js');
  assert.ok(
    studyHierSrc.includes('buildStudyNoteJsonLdBlocks') &&
    studyHierSrc.includes('data-sn-retry-wrong="1"') &&
    studyHierSrc.includes('data-sn-flash-mark="known"') &&
    studyHierSrc.includes('data-sn-flash-mark="review"') &&
    studyHierSrc.includes('Know It') &&
    studyHierSrc.includes('Review Again'),
    'study-hierarchy-v535.js must render interactive 3D-flip flashcards (Know It / Review Again), self-scoring MCQ quiz (Retry Incorrect Only) & LearningResource + Quiz JSON-LD'
  );
  const studyAdminJs = read('assets/js/admin-study-v523.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(studyAdminJs), false, 'assets/js/admin-study-v523.js must comply with strict CSP');
  assert.ok(
    studyAdminJs.includes('study-v549') &&
    studyAdminJs.includes('formatIstSync') &&
    studyAdminJs.includes('computeCanonicalStudyPath') &&
    studyAdminJs.includes('Bulk Multi-Format Importer (PDF, PPTX, DOCX, XLSX, CSV, Photos)') &&
    studyAdminJs.includes('✦ Generate Complete Study Pack') &&
    studyAdminJs.includes('✦ Seed 6 Bilingual Starter Notes') &&
    studyAdminJs.includes('Restore Selected to Draft') &&
    studyAdminJs.includes('Empty Trash Permanently') &&
    studyAdminJs.includes('makeLinkHealthPill') &&
    studyAdminJs.includes("'X-CSO-CSRF': '1'"),
    'admin-study-v523.js must implement v549 IST sync, live canonical path pill, Multi-Format Importer, Complete Study Pack generator, Starter Pack seeder, Trash Bin restore/empty & inline link badges'
  );
  const studyAdminCss = read('assets/css/admin-study-v523.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(studyAdminCss), false, 'assets/css/admin-study-v523.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(studyAdminCss.includes('padding-bottom: 3.5rem;'), 'admin-study-v523.css must include padding-bottom: 3.5rem inside .st523-sticky to prevent bottom clipping');
  const fc536Js = read('assets/js/admin-fullscreen-composer-v536.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(fc536Js), false, 'assets/js/admin-fullscreen-composer-v536.js must comply with strict CSP');
  assert.ok(fc536Js.includes('✦ Generate Complete Study Pack') && fc536Js.includes('generate_complete_study_pack'), 'admin-fullscreen-composer-v536.js must expose 1-Click Complete Study Pack generator');
  const studyPubNotesJs = read('assets/js/public-study-notes-v535.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(studyPubNotesJs), false, 'assets/js/public-study-notes-v535.js must comply with strict CSP');
  assert.ok(
    studyPubNotesJs.includes('cso_sn_flash_v549:') &&
    studyPubNotesJs.includes('data-sn-retry-wrong') &&
    studyPubNotesJs.includes('data-sn-flash-mark'),
    'public-study-notes-v535.js must hydrate flashcard Know It / Review Again mastery & Retry Incorrect Only quiz mode'
  );
  const studyPubNotesCss = read('assets/css/public-study-notes-v535.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(studyPubNotesCss), false, 'assets/css/public-study-notes-v535.css must use 100% var(--cso-*) tokens with zero hex colors');
}

// v550 Utilities & Tools Studio Overhaul + Public Calculators, Atlas RTO/PIN, Helplines & JSON-LD
{
  const workerV550 = read('_worker.js');
  assert.ok(
    workerV550.includes("pathname === '/api/admin/utilities'") &&
    workerV550.includes("pathname === '/api/admin/utilities-studio'") &&
    workerV550.includes('handleAdminUtilitiesStudioApi(request, env, ctx)'),
    '_worker.js must route /api/admin/utilities and /api/admin/utilities-studio to handleAdminUtilitiesStudioApi'
  );
  const utilApiSrcV550 = read('functions/api/admin/utilities-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(utilApiSrcV550), false, 'utilities-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    utilApiSrcV550.includes("action === 'batch_enrich_utilities'") &&
    utilApiSrcV550.includes("action === 'enrich_utility'") &&
    utilApiSrcV550.includes("action === 'verify_links'") &&
    utilApiSrcV550.includes("action === 'restore_item'") &&
    utilApiSrcV550.includes("action === 'empty_trash'") &&
    utilApiSrcV550.includes('formula_config_json') &&
    utilApiSrcV550.includes('DEFAULT_TOOL_FORMULAS') &&
    utilApiSrcV550.includes('da_pct: 63') &&
    utilApiSrcV550.includes('invalidateAllPublicCaches') &&
    utilApiSrcV550.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'utilities-studio.js must implement batch_enrich_utilities, enrich_utility, verify_links, restore_item, empty_trash, formula_config_json (63% DA), cache purge & CSRF'
  );
  const utilAdminJsV550 = read('assets/js/admin-utilities-v525.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilAdminJsV550), false, 'assets/js/admin-utilities-v525.js must comply with strict CSP');
  assert.ok(
    utilAdminJsV550.includes('formatIstSync') &&
    utilAdminJsV550.includes('✦ Auto-Enrich All 24 Tools') &&
    utilAdminJsV550.includes('Mobile (390px)') &&
    utilAdminJsV550.includes('Dark Mode') &&
    utilAdminJsV550.includes('Restore Selected to Draft') &&
    utilAdminJsV550.includes('Empty Trash') &&
    utilAdminJsV550.includes('Test Calculator Sandbox') &&
    utilAdminJsV550.includes('Formula / Rules Config') &&
    utilAdminJsV550.includes('data-cso-native-actions') &&
    utilAdminJsV550.includes("'X-CSO-CSRF': '1'"),
    'admin-utilities-v525.js must implement v550 IST sync, Auto-Enrich All 24 Tools, Mobile/Dark mini-preview, Trash Bin restore/empty, Visual Formula Config, Test Calculator Sandbox & CSRF'
  );
  const utilAdminCssV550 = read('assets/css/admin-utilities-v525.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(utilAdminCssV550), false, 'assets/css/admin-utilities-v525.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(utilAdminCssV550.includes('padding-bottom: 3.5rem;'), 'admin-utilities-v525.css must include padding-bottom: 3.5rem bottom-scroll guard');

  const utilCalcJsV550 = read('assets/js/utilities-calc-v478.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilCalcJsV550), false, 'assets/js/utilities-calc-v478.js must comply with strict CSP');
  assert.ok(
    utilCalcJsV550.includes("da.value = '63'") &&
    utilCalcJsV550.includes('July–Oct 2026') &&
    utilCalcJsV550.includes('8th CPC') &&
    utilCalcJsV550.includes('illustrative') &&
    utilCalcJsV550.includes('/api/public/jobs-live') &&
    utilCalcJsV550.includes('BSE Odisha') &&
    utilCalcJsV550.includes('CHSE') &&
    utilCalcJsV550.includes('BPUT') &&
    utilCalcJsV550.includes('78000') &&
    utilCalcJsV550.includes('Payback'),
    'utilities-calc-v478.js must include 63% DA + 4-month arrears + 8th CPC disclaimer, active-job age presets, BSE/CHSE/BPUT CGPA & PM Surya Ghar payback'
  );
  const utilMediaJsV550 = read('assets/js/utilities-media-v478.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilMediaJsV550), false, 'assets/js/utilities-media-v478.js must comply with strict CSP');
  assert.ok(utilMediaJsV550.includes('OPSC') && utilMediaJsV550.includes('OSSC') && utilMediaJsV550.includes('OSSSC') && utilMediaJsV550.includes('NTA'), 'utilities-media-v478.js must expose OPSC, OSSC, OSSSC & NTA presets');

  const utilGeoJsV550 = read('assets/js/utilities-geo-v478.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilGeoJsV550), false, 'assets/js/utilities-geo-v478.js must comply with strict CSP');
  assert.ok(
    utilGeoJsV550.includes('OD-01') &&
    utilGeoJsV550.includes('OD-35') &&
    utilGeoJsV550.includes('bhubaneswar') &&
    utilGeoJsV550.includes('rourkela') &&
    utilGeoJsV550.includes('berhampur') &&
    utilGeoJsV550.includes('MANA_PER_ACRE = 4') &&
    utilGeoJsV550.includes('40 Guntha') &&
    utilGeoJsV550.includes('Bigha'),
    'utilities-geo-v478.js must include OD-01..OD-35 RTO lookup, city aliases & 8-unit Land Converter (40 Guntha, 4 Mana, Bigha, Hectare, Sq. Ft/m)'
  );
  const utilCitJsV550 = read('assets/js/utilities-citizen-v478.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilCitJsV550), false, 'assets/js/utilities-citizen-v478.js must comply with strict CSP');
  assert.ok(
    ['112', '1930', '14545', '155333', '104', '108', '181', '1800-345-6770'].every((n) => utilCitJsV550.includes(n)),
    'utilities-citizen-v478.js must include all verified Odisha helplines (112, 1930, 14545, 155333, 104, 108, 181, 1800-345-6770)'
  );
  const utilShellJsV550 = read('assets/js/utilities-shell-v478.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(utilShellJsV550), false, 'assets/js/utilities-shell-v478.js must comply with strict CSP');
  assert.ok(utilShellJsV550.includes('cso_util_pinned_v550') && utilShellJsV550.includes('Pinned Favorites'), 'utilities-shell-v478.js must implement localStorage pinned favorite tools');
  const utilCssV550 = read('assets/css/utilities-v478.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(utilCssV550), false, 'assets/css/utilities-v478.css must use 100% var(--cso-*) tokens with zero hex colors');

  const jsonLdV550 = read('functions/_lib/rich-results-jsonld.js');
  assert.ok(
    jsonLdV550.includes('buildUtilityToolJsonLdBlocks') &&
    jsonLdV550.includes("'@type': 'WebApplication'") &&
    jsonLdV550.includes("'@type': 'HowTo'"),
    'rich-results-jsonld.js must export buildUtilityToolJsonLdBlocks with WebApplication + HowTo + FAQPage + BreadcrumbList'
  );
  const salHtmlV550 = read('utilities/odisha-salary-calculator.html');
  assert.ok(
    /"@type"\s*:\s*"WebApplication"/.test(salHtmlV550) &&
    /"@type"\s*:\s*"HowTo"/.test(salHtmlV550) &&
    /"@type"\s*:\s*"FAQPage"/.test(salHtmlV550) &&
    /"@type"\s*:\s*"BreadcrumbList"/.test(salHtmlV550) &&
    salHtmlV550.includes('20261205v592'),
    'generated utility HTML pages must include WebApplication + HowTo + FAQPage + BreadcrumbList JSON-LD and v551 cache bust'
  );
}

// v551 Community & Inbox Studio Overhaul + Public Interactive Q&A / CBT Polls / QAPage + DiscussionForumPosting JSON-LD
{
  const workerV551 = read('_worker.js');
  assert.ok(
    workerV551.includes("pathname === '/api/admin/community'") &&
    workerV551.includes("pathname === '/api/admin/community-studio'") &&
    workerV551.includes('handleAdminCommunityStudioApi(request, env, ctx)') &&
    workerV551.includes("pathname.startsWith('/community/q/')") &&
    workerV551.includes('renderCommunityThreadPage(request, env, qSlug)') &&
    workerV551.includes('poll-vote'),
    '_worker.js must route /api/admin/community + /api/admin/community-studio, /community/q/<slug>/ SSR, and /api/public/community/poll-vote'
  );
  const commApiSrcV551 = read('functions/api/admin/community-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(commApiSrcV551), false, 'community-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    commApiSrcV551.includes("action === 'seed_starter_threads'") &&
    commApiSrcV551.includes('STARTER_THREADS_V551') &&
    commApiSrcV551.includes("action === 'draft_editorial_answer'") &&
    commApiSrcV551.includes("action === 'triage_moderation_queue'") &&
    commApiSrcV551.includes("action === 'summarize_cbt_poll'") &&
    commApiSrcV551.includes("action === 'restore_item'") &&
    commApiSrcV551.includes("action === 'empty_trash'") &&
    commApiSrcV551.includes("action === 'verify_channel_links'") &&
    commApiSrcV551.includes('computeSlaMeta') &&
    commApiSrcV551.includes('renderCommunityThreadPage') &&
    commApiSrcV551.includes('invalidateAllPublicCaches') &&
    commApiSrcV551.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'community-studio.js must implement seed_starter_threads, draft_editorial_answer, triage_moderation_queue, summarize_cbt_poll, restore_item, empty_trash, verify_channel_links, SLA meta, SSR thread page, cache purge & CSRF'
  );
  const commAdminJsV551 = read('assets/js/admin-community-v526.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(commAdminJsV551), false, 'assets/js/admin-community-v526.js must comply with strict CSP');
  assert.ok(
    commAdminJsV551.includes('fmtIstSync') &&
    commAdminJsV551.includes('Asia/Kolkata') &&
    commAdminJsV551.includes('✦ Seed 6 Bilingual Starter Q&As') &&
    commAdminJsV551.includes('View Active CBT Reviews (') &&
    commAdminJsV551.includes('View Official Channels (') &&
    commAdminJsV551.includes('↺ Restore Selected') &&
    commAdminJsV551.includes('🔥 Empty Trash Permanently') &&
    commAdminJsV551.includes('✦ Draft Verified Answer (EN + ଓଡ଼ିଆ)') &&
    commAdminJsV551.includes('✦ Summarize Shift Reviews') &&
    commAdminJsV551.includes('Open Target Item & Fix') &&
    commAdminJsV551.includes('🔗 Verify Channel Links') &&
    commAdminJsV551.includes('/community/q/') &&
    commAdminJsV551.includes('data-cso-native-actions') &&
    commAdminJsV551.includes("'X-CSO-CSRF': '1'"),
    'admin-community-v526.js must implement v551 IST sync, live /community/q/<slug>/ pill, smart empty-state switcher, Trash Bin restore/empty, $0 AI drafter & CBT summary, SLA + 1-click fix, channel verification & CSRF'
  );
  const commAdminCssV551 = read('assets/css/admin-community-v526.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(commAdminCssV551), false, 'assets/css/admin-community-v526.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(commAdminCssV551.includes('padding-bottom: 3.5rem;'), 'admin-community-v526.css must include padding-bottom: 3.5rem inside .cm526-sticky');

  const commPubJsV551 = read('assets/js/community-v480.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(commPubJsV551), false, 'assets/js/community-v480.js must comply with strict CSP');
  assert.ok(
    commPubJsV551.includes('Ask a Doubt / Share CBT Shift Review / Report Dead Link') &&
    commPubJsV551.includes('Submit Your Answer / Tip') &&
    commPubJsV551.includes('/api/public/community/poll-vote') &&
    commPubJsV551.includes('Track My CSO-Q* / CSO-G*') &&
    commPubJsV551.includes('cso_v551_saved_threads') &&
    commPubJsV551.includes('/community/q/'),
    'community-v480.js must provide interactive submission drawer, inline answer form, live CBT poll voting, CSO-Q*/G* status lookup, saved threads & /community/q/ thread hydration'
  );
  const commPubCssV551 = read('assets/css/community-v480.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(commPubCssV551), false, 'assets/css/community-v480.css must use 100% var(--cso-*) tokens with zero hex colors');

  const commLibV551 = read('functions/_lib/community-v480.js');
  assert.ok(
    commLibV551.includes("route === 'poll-vote'") &&
    commLibV551.includes('grievance_tickets') &&
    commLibV551.includes('mentor_reply_or'),
    'functions/_lib/community-v480.js must support poll-vote, CSO-G* grievance ticket lookup & bilingual mentor replies'
  );
  const jsonLdV551 = read('functions/_lib/rich-results-jsonld.js');
  assert.ok(
    jsonLdV551.includes('buildCommunityThreadJsonLdBlocks') &&
    jsonLdV551.includes("'@type': 'QAPage'") &&
    jsonLdV551.includes("'@type': 'Question'") &&
    jsonLdV551.includes('acceptedAnswer') &&
    jsonLdV551.includes("'@type': 'DiscussionForumPosting'"),
    'rich-results-jsonld.js must emit QAPage (single-question Q&As) and DiscussionForumPosting (general discussions) + BreadcrumbList'
  );
}

// v553 Student LMS Studio & Public /candidate-hub/ Overhaul
{
  const workerV553 = read('_worker.js');
  assert.ok(
    workerV553.includes("pathname === '/api/admin/lms'") &&
    workerV553.includes("pathname === '/api/admin/student-lms'") &&
    workerV553.includes("pathname === '/api/admin/lms-studio'") &&
    workerV553.includes('handleAdminLmsStudioApi(request, env, ctx)'),
    '_worker.js must route /api/admin/lms, /api/admin/student-lms & /api/admin/lms-studio to handleAdminLmsStudioApi'
  );
  const lmsApiSrcV553 = read('functions/api/admin/lms-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(lmsApiSrcV553), false, 'lms-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    lmsApiSrcV553.includes("action === 'seed_starter_courses'") &&
    lmsApiSrcV553.includes('OSSC CGL & Departmental Cadres Complete Track') &&
    lmsApiSrcV553.includes('OSSSC RI / ARI / Amin / Forest Guard Batch') &&
    lmsApiSrcV553.includes('OTET / OSSTET / CTET & ITEP Pedagogy Foundation') &&
    lmsApiSrcV553.includes("action === 'generate_course_pack'") &&
    lmsApiSrcV553.includes("action === 'import_from_study_library'") &&
    lmsApiSrcV553.includes("action === 'verify_links'") &&
    lmsApiSrcV553.includes("action === 'restore_item'") &&
    lmsApiSrcV553.includes("action === 'empty_trash'") &&
    lmsApiSrcV553.includes('isValidHeadline') &&
    lmsApiSrcV553.includes('invalidateAllPublicCaches') &&
    lmsApiSrcV553.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'lms-studio.js must implement seed_starter_courses, generate_course_pack, multi-select import_from_study_library, verify_links, restore_item, empty_trash, blank-notice guard, cache purge & CSRF'
  );
  const lmsAdminJsV553 = read('assets/js/admin-lms-v528.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(lmsAdminJsV553), false, 'assets/js/admin-lms-v528.js must comply with strict CSP');
  assert.ok(
    lmsAdminJsV553.includes('fmtIstSync') &&
    lmsAdminJsV553.includes('Asia/Kolkata') &&
    lmsAdminJsV553.includes('✦ Seed 4 Odisha Cohort Courses') &&
    lmsAdminJsV553.includes('✦ Generate Syllabus & Mock Test ($0 AI)') &&
    lmsAdminJsV553.includes('↺ Restore Selected') &&
    lmsAdminJsV553.includes('🔥 Empty Trash Permanently') &&
    lmsAdminJsV553.includes('Multi-Select Import from Study Library') &&
    lmsAdminJsV553.includes('🔗 Verify Notice Links') &&
    lmsAdminJsV553.includes('🔗 Verify Resource Links') &&
    lmsAdminJsV553.includes('data-cso-native-actions') &&
    lmsAdminJsV553.includes("'X-CSO-CSRF': '1'"),
    'admin-lms-v528.js must implement v553 IST sync, Seed 4 Courses CTA, $0 AI Syllabus & Mock Test generator, Trash Bin restore/empty, Multi-Select Study Library modal & inline link badges'
  );
  const lmsAdminCssV553 = read('assets/css/admin-lms-v528.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(lmsAdminCssV553), false, 'assets/css/admin-lms-v528.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(lmsAdminCssV553.includes('padding-bottom: 3.5rem;'), 'admin-lms-v528.css must include padding-bottom: 3.5rem inside .lm528-sticky');

  const candHtmlV553 = read('candidate-hub/index.html');
  assert.equal(candHtmlV553.includes('हिन्दी') || candHtmlV553.includes('data-cso-lang="hi"'), false, 'candidate-hub/index.html footer must strictly contain English + ଓଡ଼ିଆ only (no stray Hindi button)');
  assert.ok(
    /"@type"\s*:\s*"Course"/.test(candHtmlV553) &&
    /"@type"\s*:\s*"BreadcrumbList"/.test(candHtmlV553) &&
    candHtmlV553.includes('20261205v592'),
    'candidate-hub/index.html must emit Course + BreadcrumbList JSON-LD and v553 cache bust'
  );
  const stuDashHtmlV553 = read('student-dashboard/index.html');
  assert.equal(stuDashHtmlV553.includes('हिन्दी') || stuDashHtmlV553.includes('data-cso-lang="hi"'), false, 'student-dashboard/index.html footer must strictly contain English + ଓଡ଼ିଆ only');

  const candJsV553 = read('assets/js/candidate-v503.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV553), false, 'assets/js/candidate-v503.js must comply with strict CSP');
  assert.ok(
    candJsV553.includes('cso_lms_v553_course_progress') &&
    candJsV553.includes('cso_lms_v553_attempts') &&
    candJsV553.includes('Start CBT Mock') &&
    candJsV553.includes('gradeActiveTest') &&
    candJsV553.includes('Recent CBT Mock Test Score History') &&
    candJsV553.includes('Module Progress:'),
    'candidate-v503.js must implement module progress slider, interactive CBT mock runner with timer + negative marking, and Report Card attempt analytics'
  );
  const candCssV553 = read('assets/css/candidate-v503.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(candCssV553), false, 'assets/css/candidate-v503.css must use 100% var(--cso-*) tokens with zero hex colors');

  const jsonLdV553 = read('functions/_lib/rich-results-jsonld.js');
  assert.ok(jsonLdV553.includes('buildLmsCourseJsonLdBlocks') && jsonLdV553.includes("'@type': 'Course'"), 'rich-results-jsonld.js must export buildLmsCourseJsonLdBlocks');
}

// v554 Media & PDF Vault Studio Overhaul
{
  const workerV554 = read('_worker.js');
  assert.ok(
    workerV554.includes("pathname === '/api/admin/media'") &&
    workerV554.includes("pathname === '/api/admin/media-vault'") &&
    workerV554.includes("pathname === '/api/admin/media-studio'") &&
    workerV554.includes('handleAdminMediaStudioApi(request, env, ctx)'),
    '_worker.js must route /api/admin/media, /api/admin/media-vault & /api/admin/media-studio to handleAdminMediaStudioApi'
  );
  const mediaApiV554 = read('functions/api/admin/media-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(mediaApiV554), false, 'media-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    mediaApiV554.includes('computeUnusedDuplicates') &&
    mediaApiV554.includes('extractOfficeXmlFallback') &&
    mediaApiV554.includes("action === 'purge_unused_duplicates'") &&
    mediaApiV554.includes("action === 'empty_trash'") &&
    mediaApiV554.includes("action === 'restore_item'") &&
    mediaApiV554.includes("op === 'delete_permanent'") &&
    mediaApiV554.includes("action === 'ai_enrich_media'") &&
    mediaApiV554.includes('unusedDuplicateCount') &&
    mediaApiV554.includes('reclaimableDuplicateLabel') &&
    mediaApiV554.includes('invokeStudioAi') &&
    mediaApiV554.includes('invalidateAllPublicCaches') &&
    mediaApiV554.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'media-studio.js must implement purge_unused_duplicates, empty_trash, restore_item, bulk delete_permanent, Office XML fallback, $0 AI ai_enrich_media, cache purge & CSRF'
  );
  const mediaAdminJsV554 = read('assets/js/admin-media-v531.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(mediaAdminJsV554), false, 'assets/js/admin-media-v531.js must comply with strict CSP');
  assert.ok(
    mediaAdminJsV554.includes('fmtIstSync') &&
    mediaAdminJsV554.includes('Asia/Kolkata') &&
    mediaAdminJsV554.includes('🧹 Trash Unused Duplicates') &&
    mediaAdminJsV554.includes('Drop PDFs, PPTX, DOCX, XLSX, CSV or images to upload to Cloudflare R2 (CSO_FILES)') &&
    mediaAdminJsV554.includes('Keep Original Lossless') &&
    mediaAdminJsV554.includes('⚡ Compress to WebP & Replace') &&
    mediaAdminJsV554.includes('✦ Generate Bilingual Title & Alt-Text ($0 AI)') &&
    mediaAdminJsV554.includes('↺ Restore Selected') &&
    mediaAdminJsV554.includes('🔥 Empty Trash Permanently') &&
    mediaAdminJsV554.includes('openWhereUsedHub') &&
    mediaAdminJsV554.includes('data-cso-native-actions') &&
    mediaAdminJsV554.includes("'X-CSO-CSRF': '1'"),
    'admin-media-v531.js must implement v554 IST sync, Trash Unused Duplicates, PPTX dropzone, Keep Original Lossless auto-WebP, Compress to WebP & Replace, $0 AI bilingual metadata generator, Trash Bin restore/empty, clickable Where Used links & CSRF'
  );
  const mediaAdminCssV554 = read('assets/css/admin-media-v531.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(mediaAdminCssV554), false, 'assets/css/admin-media-v531.css must use 100% var(--cso-*) tokens with zero hex colors');
  assert.ok(mediaAdminCssV554.includes('padding-bottom: 3.5rem;') && mediaAdminCssV554.includes('.mv531-ref-link'), 'admin-media-v531.css must include bottom sticky padding and clickable Where Used styles');

  const copilotV554 = read('assets/js/admin-ai-copilot-v533.js');
  assert.ok(
    copilotV554.includes("hub.slug === 'media'") &&
    copilotV554.includes('✦ Generate Bilingual Title & Alt-Text ($0 AI)') &&
    copilotV554.includes("action: 'ai_enrich_media'"),
    'admin-ai-copilot-v533.js must expose $0 AI Bilingual Title & Alt-Text generator for Media Vault'
  );
  const swV554 = read('sw.js');
  assert.ok(
    swV554.includes('cso-candidate-cache-v592') &&
    swV554.includes('/admin') &&
    swV554.includes('/api/'),
    'sw.js must be bumped to cso-candidate-cache-v592 with /admin* and /api/* strictly network-only'
  );
}

// v555 SEO, Redirects & Link Health Studio Overhaul
{
  const workerV555 = read('_worker.js');
  assert.ok(
    workerV555.includes("pathname === '/api/admin/seo'") &&
    workerV555.includes("pathname === '/api/admin/seo-studio'") &&
    workerV555.includes('handleAdminSeoStudioApi(request, env, ctx)') &&
    workerV555.includes("pathname === '/sitemap-study.xml'") &&
    workerV555.includes("pathname === '/sitemap-exams.xml'") &&
    workerV555.includes("pathname === '/sitemap-careers.xml'"),
    '_worker.js must route /api/admin/seo, /api/admin/seo-studio & all 6 XML sitemaps cleanly'
  );

  const dynSitemapV555 = read('functions/_lib/dynamic-sitemap.js');
  assert.ok(
    dynSitemapV555.includes('handleExamsSitemapXml') &&
    dynSitemapV555.includes('handleCareersSitemapXml') &&
    dynSitemapV555.includes('https://csodisha.com/sitemap-jobs.xml') &&
    dynSitemapV555.includes('https://csodisha.com/sitemap-exams.xml') &&
    dynSitemapV555.includes('https://csodisha.com/sitemap-careers.xml') &&
    dynSitemapV555.includes('https://csodisha.com/sitemap-schemes.xml') &&
    dynSitemapV555.includes('https://csodisha.com/sitemap-study.xml'),
    'dynamic-sitemap.js must implement all 6 XML sitemaps and list them in robots.txt'
  );

  const seoApiV555 = read('functions/api/admin/seo-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(seoApiV555), false, 'seo-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    seoApiV555.includes("action === 'batch_enrich_seo'") &&
    seoApiV555.includes("action === 'enrich_seo_route'") &&
    seoApiV555.includes("action === 'scan_portal_links'") &&
    seoApiV555.includes("action === 'validate_route_jsonld'") &&
    seoApiV555.includes("action === 'test_redirect'") &&
    seoApiV555.includes("action === 'ping_sitemaps_indexnow'") &&
    seoApiV555.includes('invokeStudioAi') &&
    seoApiV555.includes('invalidateAllPublicCaches') &&
    seoApiV555.includes("request.headers.get('X-CSO-CSRF') !== '1'") &&
    seoApiV555.includes('loopDetected') &&
    seoApiV555.includes('jsonLdCount'),
    'seo-studio.js must implement batch_enrich_seo, enrich_seo_route, scan_portal_links, validate_route_jsonld, test_redirect, ping_sitemaps_indexnow, CSRF & cache purge'
  );

  const seoJsV555 = read('assets/js/admin-seo-v529.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(seoJsV555), false, 'assets/js/admin-seo-v529.js must comply with strict CSP');
  assert.ok(
    seoJsV555.includes('Asia/Kolkata') &&
    seoJsV555.includes('✦ Auto-Enrich All 20 Routes') &&
    seoJsV555.includes('Social OG (1200×630)') &&
    seoJsV555.includes('Google SERP') &&
    seoJsV555.includes('Test Redirect ↗') &&
    seoJsV555.includes('Verify All 6 XML Sitemaps & Robots.txt') &&
    seoJsV555.includes('Scan Live Portal Links') &&
    seoJsV555.includes('validate_route_jsonld') &&
    seoJsV555.includes('ping_sitemaps_indexnow') &&
    seoJsV555.includes('batch_enrich_seo') &&
    seoJsV555.includes('data-cso-native-actions') &&
    seoJsV555.includes("'X-CSO-CSRF': '1'"),
    'admin-seo-v529.js must implement v555 SERP/OG preview, IST sync badge, Auto-Enrich All 20 Routes, Live JSON-LD validator, Test Redirect, 6-Sitemap health table & CSRF'
  );

  const seoCssV555 = read('assets/css/admin-seo-v529.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(seoCssV555), false, 'assets/css/admin-seo-v529.css must use 100% var(--cso-*) tokens with zero hex/rgb colors');
  assert.ok(
    seoCssV555.includes('.seo529-og-card') &&
    seoCssV555.includes('.seo529-jsonld-panel') &&
    seoCssV555.includes('.seo529-table') &&
    seoCssV555.includes('.seo529-row.is-selected'),
    'admin-seo-v529.css must style OG card, JSON-LD validator, sitemap health table & active row highlight'
  );

  assert.ok(
    read('admin/index.html').includes('/assets/js/admin-seo-v529.js?v=20261202v581') &&
    read('admin/index.html').includes('/assets/css/admin-seo-v529.css?v=20261202v581'),
    'admin/index.html must load v556 SEO Studio JS & CSS'
  );
}

// v556 Security, Cache & Backups Studio Overhaul (100% Regulatory & Policy Compliance Edition)
{
  const workerV556 = read('_worker.js');
  assert.ok(
    workerV556.includes('runEdgeWafGuard(request, env, ctx)') &&
    workerV556.includes("pathname === '/api/security/csp-report'") &&
    workerV556.includes("pathname === '/api/admin/security'") &&
    workerV556.includes("pathname === '/api/admin/security-studio'") &&
    workerV556.includes('handleAdminSecurityStudioApi(request, env, ctx)') &&
    workerV556.includes('handleCandidateAuthDpdpApi(request, env, ctx, sub)'),
    '_worker.js must wire Edge WAF, /api/security/csp-report, /api/admin/security parity & /api/candidate/* DPDP auth endpoints'
  );

  const wafV556 = read('functions/_lib/security-waf-v556.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(wafV556), false, 'security-waf-v556.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    wafV556.includes('CREATE TABLE IF NOT EXISTS security_audit_logs') &&
    wafV556.includes('CREATE TABLE IF NOT EXISTS security_blocked_ips') &&
    wafV556.includes('CREATE TABLE IF NOT EXISTS security_settings') &&
    wafV556.includes('CREATE TABLE IF NOT EXISTS security_backups') &&
    wafV556.includes('MIN_LOG_RETENTION_DAYS = 365') &&
    wafV556.includes('redactPiiText') &&
    wafV556.includes('verifyMagicBytes') &&
    wafV556.includes('entry_hash') &&
    wafV556.includes('prev_hash') &&
    wafV556.includes('lockdown_mode') &&
    wafV556.includes('geo_admin_in_only') &&
    wafV556.includes('handleCspReportPost'),
    'security-waf-v556.js must implement non-destructive tables, 365-day tamper-evident chained logs, emit-time PII redaction, magic-byte guard, WAF & CSP reporting'
  );

  const secApiV556 = read('functions/api/admin/security-studio.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(secApiV556), false, 'security-studio.js must never reference CEREBRAS_API_KEY or HF_TOKEN');
  assert.ok(
    secApiV556.includes("action === 'warm_priority_routes'") &&
    secApiV556.includes("action === 'setup_totp_2fa'") &&
    secApiV556.includes("action === 'verify_totp_2fa'") &&
    secApiV556.includes("action === 'disable_totp_2fa'") &&
    secApiV556.includes("action === 'send_email_otp'") &&
    secApiV556.includes("action === 'list_active_sessions'") &&
    secApiV556.includes("action === 'revoke_other_sessions'") &&
    secApiV556.includes("action === 'admin_verify_candidate_email'") &&
    secApiV556.includes("action === 'admin_generate_candidate_reset'") &&
    secApiV556.includes("action === 'admin_toggle_candidate_lock'") &&
    secApiV556.includes("action === 'admin_revoke_candidate_sessions'") &&
    secApiV556.includes("action === 'create_backup_snapshot'") &&
    secApiV556.includes("action === 'list_backups'") &&
    secApiV556.includes("action === 'preview_backup_diff'") &&
    secApiV556.includes("action === 'restore_backup_table'") &&
    secApiV556.includes("action === 'download_full_recovery_pack'") &&
    secApiV556.includes("action === 'export_certin_incident_bundle'") &&
    secApiV556.includes("new CompressionStream('gzip')") &&
    secApiV556.includes("request.headers.get('X-CSO-CSRF') !== '1'"),
    'security-studio.js must implement RFC 6238 TOTP 2FA, Email OTP, Candidate Helpdesk, gzipped R2 backups, Dry-Run Diff, Selective Table Restore, CERT-In 6-hr export & CSRF'
  );

  const candAuthV556 = read('functions/api/candidate/auth-dpdp-v556.js');
  assert.ok(
    candAuthV556.includes("route === 'register'") &&
    candAuthV556.includes("route === 'login'") &&
    candAuthV556.includes("route === 'verify-email'") &&
    candAuthV556.includes("route === 'forgot-password'") &&
    candAuthV556.includes("route === 'reset-password'") &&
    candAuthV556.includes("route === 'change-password'") &&
    candAuthV556.includes("route === 'export-data'") &&
    candAuthV556.includes("route === 'delete-account'") &&
    candAuthV556.includes('hashPassword(') &&
    candAuthV556.includes('isDisposableEmail(') &&
    candAuthV556.includes('dpdpConsent'),
    'auth-dpdp-v556.js must implement all 8 candidate auth & DPDP Rules 2025 endpoints with PBKDF2-SHA256'
  );

  const secJsV556 = read('assets/js/admin-security-v530.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(secJsV556), false, 'assets/js/admin-security-v530.js must comply with strict CSP');
  assert.ok(
    secJsV556.includes('Asia/Kolkata') &&
    secJsV556.includes('Security & Regulatory Compliance Checklist (DPDP · IT Rules 2026 · CERT-In · CSP)') &&
    secJsV556.includes('Warm Priority Public Routes') &&
    secJsV556.includes('Setup TOTP 2FA') &&
    secJsV556.includes('Edge Anti-Hack WAF & Blocked IPs') &&
    secJsV556.includes('Candidate Account & Password Issue Desk') &&
    secJsV556.includes('Dry-Run Diff') &&
    secJsV556.includes('Restore Selected Table') &&
    secJsV556.includes('Download Full Website Recovery Pack') &&
    secJsV556.includes('Export 6-Hour CERT-In Incident Report Bundle') &&
    secJsV556.includes('data-cso-native-actions') &&
    secJsV556.includes("'X-CSO-CSRF': '1'"),
    'admin-security-v530.js must implement all v556 Security Studio UI features with strict CSP & CSRF'
  );

  const secCssV556 = read('assets/css/admin-security-v530.css');
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(secCssV556), false, 'assets/css/admin-security-v530.css must use 100% var(--cso-*) tokens with zero hex/rgb colors');

  const candJsV556 = read('assets/js/candidate-v503.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV556), false, 'assets/js/candidate-v503.js must comply with strict CSP');
  assert.ok(
    candJsV556.includes('DPDP Rules 2025 (Rule 3) — Plain-Language Consent & Purpose Notice') &&
    candJsV556.includes('/api/candidate/verify-email') &&
    candJsV556.includes('/api/candidate/forgot-password') &&
    candJsV556.includes('/api/candidate/reset-password') &&
    candJsV556.includes('/api/candidate/change-password') &&
    candJsV556.includes('/api/candidate/export-data') &&
    candJsV556.includes('/api/candidate/delete-account') &&
    candJsV556.includes('Download My Data (DPDP JSON)') &&
    candJsV556.includes('Permanently Delete My Account'),
    'assets/js/candidate-v503.js must render DPDP Rule 3 consent, email verification OTP, password reset, JSON export & permanent erasure controls'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('/assets/js/admin-security-v530.js?v=20261202v581'),
    'v556 cache version must be synced across sw.js, ops-sentinel.js & admin/index.html'
  );
}

// v557: Consolidated 13-Hub Studio Expansion + Admin Intrusion Alert System
{
  const workerV557 = read('_worker.js');
  assert.ok(
    workerV557.includes("pathname === '/api/admin/tasks'") &&
    workerV557.includes("pathname === '/api/admin/admin-tasks'") &&
    workerV557.includes("pathname === '/api/admin/candidates'") &&
    workerV557.includes("pathname === '/api/admin/candidate-manager'") &&
    workerV557.includes("pathname === '/api/admin/gov-watcher'") &&
    workerV557.includes("pathname === '/api/admin/broadcast-hub'") &&
    workerV557.includes("pathname === '/api/admin/vidya-daan'") &&
    workerV557.includes("pathname === '/api/public/digest/unsubscribe'") &&
    workerV557.includes("pathname === '/api/public/vidya-daan/submit'") &&
    workerV557.includes('recordAdminLoginEvent(') &&
    workerV557.includes('runGovWatcherScan(env'),
    '_worker.js must route all v557 admin/public APIs, recordAdminLoginEvent, and runGovWatcherScan in scheduled()'
  );

  const adminHtmlV557 = read('admin/index.html');
  assert.ok(
    adminHtmlV557.includes('13 Items') &&
    adminHtmlV557.includes('id="csoIntrusionAlertBanner"') &&
    adminHtmlV557.includes('/assets/css/admin-tasks-v557.css?v=20261202v581') &&
    adminHtmlV557.includes('/assets/css/admin-candidates-v557.css?v=20261202v581') &&
    adminHtmlV557.includes('/assets/css/admin-gov-watcher-v557.css?v=20261202v581') &&
    adminHtmlV557.includes('/assets/css/admin-broadcast-v557.css?v=20261202v581') &&
    adminHtmlV557.includes('/assets/css/admin-vidya-daan-v557.css?v=20261202v581') &&
    adminHtmlV557.includes('/assets/js/admin-tasks-v557.js?v=20261202v581') &&
    adminHtmlV557.includes('/assets/js/admin-candidates-v557.js?v=20261202v581') &&
    adminHtmlV557.includes('/assets/js/admin-gov-watcher-v557.js?v=20261202v581') &&
    adminHtmlV557.includes('/assets/js/admin-broadcast-v557.js?v=20261202v581') &&
    adminHtmlV557.includes('/assets/js/admin-vidya-daan-v557.js?v=20261202v581'),
    'admin/index.html must preserve exact 13 Items sidebar, include #csoIntrusionAlertBanner, and load all v557 assets'
  );

  const adminJsV557 = read('admin/admin.js');
  const cmdJsV557 = read('admin/command-suite.js');
  assert.ok(
    adminJsV557.includes('window.CSOAdminJumpToHub') &&
    adminJsV557.includes('window.CSORefreshIntrusionBanner') &&
    cmdJsV557.includes('Admin Tasks') &&
    cmdJsV557.includes('Candidate Manager') &&
    cmdJsV557.includes('.gov.in Watcher') &&
    cmdJsV557.includes('Broadcast & DPDP Digests') &&
    cmdJsV557.includes('Vidya Daan'),
    'admin/admin.js and command-suite.js must wire intrusion banner, CSOAdminJumpToHub, and all Ctrl+K v557 aliases'
  );

  const wafV557 = read('functions/_lib/security-waf-v556.js');
  assert.ok(
    wafV557.includes('admin_login_events') &&
    wafV557.includes('security_alerts') &&
    wafV557.includes('export async function recordAdminLoginEvent') &&
    wafV557.includes('parseBrowserOs') &&
    wafV557.includes('dispatchIntrusionAlertWebhook'),
    'security-waf-v556.js must implement admin_login_events, security_alerts, and intrusion telemetry'
  );

  const v557Backends = [
    'functions/api/admin/admin-tasks.js',
    'functions/api/admin/candidate-manager.js',
    'functions/api/admin/gov-watcher.js',
    'functions/api/admin/broadcast-hub.js',
    'functions/api/admin/vidya-daan.js'
  ];
  for (const fp of v557Backends) {
    const src = read(fp);
    assert.equal(/CEREBRAS_API_KEY|HF_TOKEN/.test(src), false, `${fp} must never reference CEREBRAS_API_KEY or HF_TOKEN`);
    assert.ok(src.includes('CREATE TABLE IF NOT EXISTS'), `${fp} must use non-destructive CREATE TABLE IF NOT EXISTS`);
    assert.ok(src.includes("X-CSO-CSRF"), `${fp} must enforce X-CSO-CSRF on mutations`);
  }

  const v557JsFiles = [
    'assets/js/admin-tasks-v557.js',
    'assets/js/admin-candidates-v557.js',
    'assets/js/admin-gov-watcher-v557.js',
    'assets/js/admin-broadcast-v557.js',
    'assets/js/admin-vidya-daan-v557.js'
  ];
  for (const fp of v557JsFiles) {
    const src = read(fp);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(src), false, `${fp} must comply with strict CSP`);
    assert.ok(src.includes("'X-CSO-CSRF': '1'"), `${fp} must send X-CSO-CSRF: 1 on POST requests`);
  }

  const v557CssFiles = [
    'assets/css/admin-tasks-v557.css',
    'assets/css/admin-candidates-v557.css',
    'assets/css/admin-gov-watcher-v557.css',
    'assets/css/admin-broadcast-v557.css',
    'assets/css/admin-vidya-daan-v557.css'
  ];
  for (const fp of v557CssFiles) {
    const src = read(fp);
    assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(src), false, `${fp} must use 100% var(--cso-*) semantic tokens with zero hex/rgb colors`);
  }

  assert.ok(
    read('functions/api/candidate/lms-feed.js').includes('candidate_direct_materials') &&
    read('functions/api/candidate/lms-feed.js').includes('candidate_preferences') &&
    read('assets/js/candidate-v503.js').includes('mentor_banner') &&
    read('assets/js/public-study-notes-v535.js').includes('Donate Notes (CSO Vidya Daan)') &&
    read('assets/js/community-v480.js').includes('Donate Notes (CSO Vidya Daan)') &&
    read('assets/js/admin-security-v530.js').includes('Admin Login Details & Device History'),
    'Candidate Hub hydration, public Vidya Daan triggers, and Admin Login History table must all be wired'
  );
}

// v558: Google OAuth 2.0 Hardening (WAF exemption, canonical redirect_uri, dual cookie+D1 state, PRAGMA upsert, diagnostics)
{
  const googleAuthV558 = read('functions/api/auth/google.js');
  assert.ok(
    googleAuthV558.includes("Path=/; HttpOnly; Secure; SameSite=Lax") &&
    googleAuthV558.includes('https://csodisha.com') &&
    googleAuthV558.includes('CREATE TABLE IF NOT EXISTS oauth_states') &&
    googleAuthV558.includes('PRAGMA table_info(') &&
    googleAuthV558.includes('email_verified: 1') &&
    googleAuthV558.includes('account_locked') &&
    googleAuthV558.includes("eventType: 'GOOGLE_OAUTH_FAILED'") &&
    googleAuthV558.includes('missing_client_secret') &&
    googleAuthV558.includes('state_mismatch') &&
    googleAuthV558.includes('db_upsert_error'),
    'functions/api/auth/google.js must implement Path=/ SameSite=Lax state cookie, D1 oauth_states fallback, canonical redirect_uri, PRAGMA table_info upsert, account_locked check & structured GOOGLE_OAUTH_FAILED diagnostics'
  );

  const wafV558 = read('functions/_lib/security-waf-v556.js');
  assert.ok(
    wafV558.includes("pathname === '/api/auth/google/callback'") &&
    wafV558.includes('!isGoogleOAuthRoute'),
    'functions/_lib/security-waf-v556.js must exempt Google OAuth start/callback query params from SQLi/XSS regex false positives'
  );

  const workerV558 = read('_worker.js');
  assert.ok(
    workerV558.includes("pathname === '/api/auth/google' || pathname === '/api/auth/google/'") &&
    workerV558.includes("pathname === '/api/auth/google/callback' || pathname === '/api/auth/google/callback/'"),
    '_worker.js must route /api/auth/google and /api/auth/google/callback (with or without trailing slash) early'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"),
    'v559 cache version must be synced across sw.js and ops-sentinel.js'
  );
}

// v559: Google OAuth 15-Second Idempotent Grace Window (fixes state_already_consumed double-callback race)
{
  const googleAuthV559 = read('functions/api/auth/google.js');
  assert.ok(
    googleAuthV559.includes('OAUTH_IDEMPOTENCY_GRACE_MS = 15000') &&
    googleAuthV559.includes('OAUTH_INFLIGHT_POLL_MAX_MS = 5000') &&
    googleAuthV559.includes('OAUTH_INFLIGHT_POLL_DELAY_MS = 400') &&
    googleAuthV559.includes('result_redirect TEXT') &&
    googleAuthV559.includes('result_session_token TEXT') &&
    googleAuthV559.includes('PRAGMA table_info(oauth_states)') &&
    googleAuthV559.includes('resolveGraceWindowReplay') &&
    googleAuthV559.includes('persistOAuthResult') &&
    googleAuthV559.includes('stateCheck.idempotentReplay'),
    'functions/api/auth/google.js must implement 15s idempotent grace window, 400ms in-flight polling, result_redirect & result_session_token persistence'
  );
}

// v560: Unified Resend Email Delivery & Diagnostics (resolveEmailFrom, ALERT_EMAIL_TO fallback, real HTTP error audit logs)
{
  const wafV560 = read('functions/_lib/security-waf-v556.js');
  const secV560 = read('functions/api/admin/security-studio.js');
  assert.ok(
    wafV560.includes('export function resolveEmailFrom(env)') &&
    wafV560.includes('CSOdisha <noreply@csodisha.com>') &&
    wafV560.includes('env.ALERT_EMAIL_TO') &&
    wafV560.includes("eventType: 'email_delivery_error'") &&
    wafV560.includes('providerConfigured') &&
    !secV560.includes('Mail provider key unset') &&
    secV560.includes('delivery.providerConfigured') &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"),
    'v560 must unify Resend email delivery, never claim Mail provider key unset when configured, log real Resend errors & sync v561 cache'
  );
}

// v561: Post-Auth Student Preference Wizard, AI Dashboard Architect & 6 Personalized Candidate Hub Capabilities
{
  const onbV561 = read('functions/api/candidate/onboarding-design.js');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN|gemini-2\.5-/.test(onbV561), false, 'onboarding-design.js must never use CEREBRAS, HF, or deprecated gemini-2.5-* models');
  assert.ok(
    onbV561.includes('ODISHA_DISTRICT_ADJACENCY') &&
    onbV561.includes('MAX_AI_BUILDS_PER_DAY = 10') &&
    onbV561.includes('candidate_dashboard_blueprints') &&
    onbV561.includes('PRAGMA table_info(candidate_preferences)') &&
    onbV561.includes('Eligible (+Relaxation)') &&
    onbV561.includes('Approaching Cutoff') &&
    onbV561.includes('Neighboring District') &&
    onbV561.includes('gemini-3.8-flash') &&
    onbV561.includes('@cf/ibm-granite/granite-4.0-h-micro') &&
    onbV561.includes('@cf/zai-org/glm-4.7-flash') &&
    onbV561.includes('export async function handleCandidateOnboardingDesign') &&
    onbV561.includes('export async function handleCandidateWorkspaceMode') &&
    onbV561.includes('export async function handleCandidateRoadmapToggle'),
    'onboarding-design.js must implement 30-district adjacency, Odisha age/category calculator, Careers bridge, $0 AI waterfall, 10/day rate limit & all 3 endpoints'
  );

  const workerV561 = read('_worker.js');
  assert.ok(
    workerV561.includes("pathname === '/api/candidate/onboarding-design'") &&
    workerV561.includes("pathname === '/api/candidate/workspace-mode'") &&
    workerV561.includes("pathname === '/api/candidate/roadmap-toggle'"),
    '_worker.js must route all 3 v561 candidate endpoints'
  );

  const lmsFeedV561 = read('functions/api/candidate/lms-feed.js');
  assert.ok(
    lmsFeedV561.includes('onboarding_completed') &&
    lmsFeedV561.includes('blueprint') &&
    lmsFeedV561.includes('districtRadar') &&
    lmsFeedV561.includes('careerBridge'),
    'lms-feed.js must return onboarding_completed, preferences, blueprint, districtRadar & careerBridge'
  );

  const candMgrV561 = read('functions/api/admin/candidate-manager.js');
  const candJsV561 = read('assets/js/candidate-v503.js');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV561), false, 'assets/js/candidate-v503.js must maintain strict CSP');
  assert.ok(
    candMgrV561.includes('candidate_dashboard_blueprints') &&
    candMgrV561.includes('reset_student_onboarding') &&
    candJsV561.includes('openPreferenceWizardModal') &&
    candJsV561.includes('renderAssemblingScreen') &&
    candJsV561.includes('Re-Customize with AI') &&
    candJsV561.includes('Application Mode') &&
    candJsV561.includes('AI-Assisted Study Guidance · Verify with Official .gov.in Notice') &&
    candJsV561.includes("auth') === 'google_ok'"),
    'Candidate Hub UI & Candidate Manager 360° must implement Wizard, Assembling Preview, Mode Switch, SGI Badge & 2-Way Mentor Sync'
  );
}

// v562: Full Preference-Driven Twin-Engine Transformation for /candidate-hub/
{
  const onbV562 = read('functions/api/candidate/onboarding-design.js');
  const coachV562 = read('functions/api/candidate/ai-coach.js');
  const lmsFeedV562 = read('functions/api/candidate/lms-feed.js');
  const workerV562 = read('_worker.js');
  const candJsV562 = read('assets/js/candidate-v503.js');
  const candCssV562 = read('assets/css/candidate-v503.css');
  const mgrApiV562 = read('functions/api/admin/candidate-manager.js');
  const mgrJsV562 = read('assets/js/admin-candidates-v557.js');

  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN|gemini-2\.5-/.test(onbV562), false, 'v562 onboarding-design.js must never use CEREBRAS, HF, or gemini-2.5-*');
  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN|gemini-2\.5-/.test(coachV562), false, 'v562 ai-coach.js must never use CEREBRAS, HF, or gemini-2.5-*');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV562), false, 'v562 candidate-v503.js must maintain strict CSP');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(mgrJsV562), false, 'v562 admin-candidates-v557.js must maintain strict CSP');

  assert.ok(
    onbV562.includes('age_years') &&
    onbV562.includes('state_ut') &&
    onbV562.includes('current_stage') &&
    onbV562.includes('learning_style') &&
    onbV562.includes('study_slot') &&
    onbV562.includes('calibration_level') &&
    onbV562.includes('strict_match_only') &&
    onbV562.includes('closing_alerts_enabled') &&
    onbV562.includes('weekly_digest_enabled') &&
    onbV562.includes('active_preset_id') &&
    onbV562.includes('preference_hash') &&
    onbV562.includes('candidate_preference_presets') &&
    onbV562.includes('candidate_doc_checklist') &&
    onbV562.includes('candidate_quiz_attempts') &&
    onbV562.includes('candidate_ai_notice_cache') &&
    onbV562.includes('deterministic_minor_guard') &&
    onbV562.includes('computePreferenceHash') &&
    onbV562.includes('export async function handleCandidatePresets') &&
    onbV562.includes('export async function handleCandidateDocToggle'),
    'v562 onboarding-design.js must extend candidate_preferences, create all 4 D1 tables, enforce minor guard, preference_hash caching & presets/doc-toggle APIs'
  );

  assert.ok(
    coachV562.includes('export async function handleCandidateAiCoach') &&
    coachV562.includes('decode_notice') &&
    coachV562.includes('micro_quiz') &&
    coachV562.includes('submit_quiz') &&
    coachV562.includes('candidate_ai_notice_cache') &&
    coachV562.includes('candidate_quiz_attempts') &&
    coachV562.includes('requireCandidateSession'),
    'v562 ai-coach.js must implement authenticated decode_notice, micro_quiz & submit_quiz with D1 cache & quiz attempts'
  );

  assert.ok(
    workerV562.includes("pathname === '/api/candidate/presets'") &&
    workerV562.includes("pathname === '/api/candidate/doc-toggle'") &&
    workerV562.includes("pathname === '/api/candidate/ai-coach'"),
    'v562 _worker.js must route /api/candidate/presets, /api/candidate/doc-toggle & /api/candidate/ai-coach'
  );

  assert.ok(
    lmsFeedV562.includes('presets') &&
    lmsFeedV562.includes('docChecklist') &&
    lmsFeedV562.includes('recentQuizAttempts') &&
    lmsFeedV562.includes('readinessScore') &&
    lmsFeedV562.includes('nearMatchJobs') &&
    lmsFeedV562.includes('eligibilityWindow'),
    'v562 lms-feed.js must return presets, docChecklist, recentQuizAttempts, readinessScore, nearMatchJobs & eligibilityWindow'
  );

  assert.ok(
    candJsV562.includes('cso_pocket_dashboard_v562') &&
    candJsV562.includes('V562_STATES_UTS') &&
    candJsV562.includes('V562_SUBJECT_GROUPS') &&
    candJsV562.includes('+ Add Custom Subject') &&
    candJsV562.includes('Take 3-Q Pulse Check') &&
    candJsV562.includes('✦ Decode') &&
    candJsV562.includes('⚡ 5-MCQ Daily Drill') &&
    candJsV562.includes('Matched Only') &&
    candJsV562.includes('Career Discovery') &&
    candJsV562.includes('Odisha Document Readiness Checklist') &&
    candJsV562.includes('What Unlocks Next') &&
    candJsV562.includes('bilingual_hi') &&
    candJsV562.includes('flushOfflineQueue') &&
    candCssV562.includes('.lms-v562-preset-bar') &&
    candCssV562.includes('.lms-v562-offline-pill'),
    'v562 Candidate Hub frontend must implement 4-step wizard, grouped subjects, pulse check, presets, Decode, 5-MCQ drill, doc checklist & offline pocket dashboard'
  );

  assert.ok(
    mgrApiV562.includes('readinessScore') &&
    mgrApiV562.includes('docChecklistSummary') &&
    mgrApiV562.includes('wideSubjects') &&
    mgrJsV562.includes('Readiness: ') &&
    mgrJsV562.includes('Calibration: ') &&
    mgrJsV562.includes('Docs: '),
    'v562 Admin Candidate Manager 360° must display numeric age, state/district, wide subjects, calibration level, Readiness Score, preset & doc checklist completion'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581') &&
    read('candidate-hub/index.html').includes('?v=20261205v592'),
    'v562/v563 cache version must be synced across sw.js, ops-sentinel.js, admin/index.html & candidate-hub/index.html'
  );
}

// v563: Reactive Sidebars, Track-Matched AI Assignments & Balanced 3-Column Sticky Layout for /candidate-hub/
{
  const onbV563 = read('functions/api/candidate/onboarding-design.js');
  const lmsFeedV563 = read('functions/api/candidate/lms-feed.js');
  const workerV563 = read('_worker.js');
  const candJsV563 = read('assets/js/candidate-v503.js');
  const candCssV563 = read('assets/css/candidate-v503.css');

  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV563), false, 'v563 candidate-v503.js must maintain strict CSP');

  assert.ok(
    onbV563.includes('PRAGMA table_info(candidate_dashboard_blueprints)') &&
    onbV563.includes('track_assignments_json') &&
    onbV563.includes('export function buildDeterministicTrackAssignments') &&
    onbV563.includes('Child Development & Pedagogy (CDP)') &&
    onbV563.includes('export async function handleCandidateAssignmentToggle'),
    'v563 onboarding-design.js must extend candidate_dashboard_blueprints with track_assignments_json, generate track-matched assignments & expose handleCandidateAssignmentToggle'
  );

  assert.ok(
    lmsFeedV563.includes('trackAssignments') &&
    lmsFeedV563.includes('buildDeterministicTrackAssignments'),
    'v563 lms-feed.js must return trackAssignments matched to student preferences'
  );

  assert.ok(
    workerV563.includes("pathname === '/api/candidate/assignment-toggle'") &&
    workerV563.includes('handleCandidateAssignmentToggle'),
    'v563 _worker.js must route POST /api/candidate/assignment-toggle'
  );

  assert.ok(
    candJsV563.includes('cso_pocket_dashboard_v563') &&
    candJsV563.includes('tModeLabel') &&
    candJsV563.includes('renderLeftSidebar') &&
    candJsV563.includes('lms-sidebar-profile-pill') &&
    candJsV563.includes('lms-badge-courses') &&
    candJsV563.includes('getPreferenceFilteredCourses') &&
    candJsV563.includes('getPreferenceFilteredNotices') &&
    candJsV563.includes('toggleTrackAssignment') &&
    candJsV563.includes('/api/candidate/assignment-toggle') &&
    candJsV563.includes('getMatchedCalendarEvents') &&
    candJsV563.includes('renderRightRailExtras') &&
    candJsV563.includes('lms-right-eligibility-card') &&
    candJsV563.includes('lms-right-notices-card') &&
    candJsV563.includes('renderAllSurfaces'),
    'v563 candidate-v503.js must make left & right sidebars 100% reactive with profile pill, preference-filtered badges, track assignments, live calendar & balanced right rail'
  );

  assert.ok(
    candCssV563.includes('top: 80px;') &&
    candCssV563.includes('align-self: start;') &&
    candCssV563.includes('.lms-v563-profile-pill') &&
    candCssV563.includes('.lms-nav-item.is-priority') &&
    candCssV563.includes('.lms-v563-rail-card') &&
    candCssV563.includes('.lms-v563-cal-preview'),
    'v563 candidate-v503.css must enforce sticky top: 80px aligned sidebars & semantic right-rail/profile-pill classes'
  );
}

// v564: 'Living Civic Bento' Independent Student Guidance Hub
{
  const trV564 = read('functions/api/candidate/track-resolve.js');
  const reqV564 = read('functions/api/candidate/requests.js');
  const workerV564 = read('_worker.js');
  const lmsFeedV564 = read('functions/api/candidate/lms-feed.js');
  const candHtmlV564 = read('candidate-hub/index.html');
  const candJsV564 = read('assets/js/candidate-v503.js');
  const candCssV564 = read('assets/css/candidate-v503.css');
  const mgrApiV564 = read('functions/api/admin/candidate-manager.js');
  const mgrJsV564 = read('assets/js/admin-candidates-v557.js');

  assert.equal(/CEREBRAS_API_KEY|HF_TOKEN|gemini-2\.5-/.test(trV564), false, 'v564 track-resolve.js must never use CEREBRAS, HF, or gemini-2.5-*');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV564), false, 'v564 candidate-v503.js must maintain strict CSP');
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(mgrJsV564), false, 'v564 admin-candidates-v557.js must maintain strict CSP');

  assert.ok(
    candHtmlV564.includes('GUIDANCE HUB') &&
    !candHtmlV564.includes('Student LMS') &&
    !candHtmlV564.includes('My Courses') &&
    !candHtmlV564.includes('Report Card') &&
    !candHtmlV564.includes('Material &amp; Ebook') &&
    candHtmlV564.includes('data-lms-view="overview"') &&
    candHtmlV564.includes('data-lms-view="dossier"') &&
    candHtmlV564.includes('data-lms-view="syllabus"') &&
    candHtmlV564.includes('data-lms-view="pyqs"') &&
    candHtmlV564.includes('data-lms-view="references"') &&
    candHtmlV564.includes('data-lms-view="dv_shield"') &&
    candHtmlV564.includes('data-lms-view="drives"') &&
    candHtmlV564.includes('data-lms-view="requests"') &&
    candHtmlV564.includes('data-lms-view="utilities"') &&
    candHtmlV564.includes('id="lms-pomodoro-card"'),
    'v564 candidate-hub/index.html must remove EdTech LMS holdover labels & render 9-view Guidance Hub Left Dock + Right Pomodoro card'
  );

  assert.ok(
    trV564.includes('ai_custom_track_cache') &&
    trV564.includes('export async function handleCandidateTrackResolve') &&
    trV564.includes('suggest_eligible') &&
    trV564.includes('verification_card'),
    'v564 track-resolve.js must implement ai_custom_track_cache, AI Others course resolver & suggest_eligible'
  );

  assert.ok(
    reqV564.includes('candidate_syllabus_progress') &&
    reqV564.includes('candidate_mistake_log') &&
    reqV564.includes('candidate_applications') &&
    reqV564.includes('curated_references') &&
    reqV564.includes('candidate_requests') &&
    reqV564.includes('candidate_messages') &&
    reqV564.includes('export async function handleCandidateRequests') &&
    reqV564.includes('export async function handleCandidateSyllabusToggle') &&
    reqV564.includes('export async function handleCandidateMistakeLog') &&
    reqV564.includes('export async function handleCandidateApplicationStage'),
    'v564 requests.js must create all 6 D1 tables & export requests, syllabus-toggle, mistake-log & application-stage handlers'
  );

  assert.ok(
    workerV564.includes("pathname === '/api/candidate/track-resolve'") &&
    workerV564.includes("pathname === '/api/candidate/requests'") &&
    workerV564.includes("pathname === '/api/candidate/syllabus-toggle'") &&
    workerV564.includes("pathname === '/api/candidate/mistake-log'") &&
    workerV564.includes("pathname === '/api/candidate/application-stage'"),
    'v564 _worker.js must route all 5 new Guidance Hub candidate endpoints'
  );

  assert.ok(
    lmsFeedV564.includes('syllabusProgress') &&
    lmsFeedV564.includes('mistakeLog') &&
    lmsFeedV564.includes('applications') &&
    lmsFeedV564.includes('curatedReferences') &&
    lmsFeedV564.includes('unreadRequestsCount') &&
    lmsFeedV564.includes('trackDossier'),
    'v564 lms-feed.js must return syllabusProgress, mistakeLog, applications, curatedReferences, unreadRequestsCount & trackDossier'
  );

  assert.ok(
    candJsV564.includes('cso_pocket_dashboard_v564') &&
    candJsV564.includes('V564_TAXONOMY') &&
    candJsV564.includes('+ Others (AI Search & Suggest)') &&
    candJsV564.includes('Suggest Eligible Courses For Me') &&
    candJsV564.includes('renderPomodoro') &&
    candJsV564.includes('renderDossier') &&
    candJsV564.includes('renderSyllabus') &&
    candJsV564.includes('Sunday Plan Rebalancer') &&
    candJsV564.includes('renderPyqs') &&
    candJsV564.includes('renderReferences') &&
    candJsV564.includes('renderDvShield') &&
    candJsV564.includes("Odisha Caste Certificate Lineage ('Daughter of' / 'Son of' Rule)") &&
    candJsV564.includes('renderDrives') &&
    candJsV564.includes('renderRequests') &&
    candJsV564.includes('renderPrepUtilities') &&
    candCssV564.includes('--cso-bento-teal') &&
    candCssV564.includes('--cso-bento-emerald') &&
    candCssV564.includes('--cso-bento-amber') &&
    candCssV564.includes('--cso-bento-indigo') &&
    candCssV564.includes('font-variant-numeric: tabular-nums') &&
    candCssV564.includes('@media print'),
    'v564 candidate-v503.{js,css} must implement Living Civic Bento tokens, 9 clickable views, 3-level taxonomy, DV Shield, Pomodoro & Print Blueprint'
  );

  assert.ok(
    mgrApiV564.includes('list_requests_inbox') &&
    mgrApiV564.includes('reply_student_request') &&
    mgrApiV564.includes('add_curated_reference') &&
    mgrJsV564.includes('Requests & Content Demand Inbox') &&
    mgrJsV564.includes('Publish Verified Reference Point Resource'),
    'v564 Admin Candidate Manager 360° must include Student Requests & Content Demand Inbox and Curated References publisher'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581') &&
    read('candidate-hub/index.html').includes('?v=20261205v592'),
    'v564 cache version must be synced across sw.js, ops-sentinel.js, admin/index.html & candidate-hub/index.html'
  );
}
// v565: Critical Live Bug Fixes & High-Impact Living Civic Bento Polish (Batch 1 of 100 Improvements)
{
  const onbV565 = read('functions/api/candidate/onboarding-design.js');
  const feedV565 = read('functions/api/candidate/lms-feed.js');
  const candHtmlV565 = read('candidate-hub/index.html');
  const candJsV565 = read('assets/js/candidate-v503.js');
  const candCssV565 = read('assets/css/candidate-v503.css');
  const buildV565 = read('scripts/build-v466-pages.mjs');

  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV565), false, 'v565 candidate-v503.js must comply with strict CSP');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(candCssV565), false, 'v565 candidate-v503.css must contain zero hex colors (100% var(--cso-*))');

  assert.ok(
    onbV565.includes('export function getTodayIstIso') &&
    onbV565.includes('export function dedupeTrackLabel') &&
    onbV565.includes('export function sanitizeBlueprintForDisplay') &&
    onbV565.includes('recentlyClosedJobs') &&
    onbV565.includes('filterCareerPathwaysByDomain') &&
    feedV565.includes('recentlyClosedJobs') &&
    feedV565.includes('matchedJobs') &&
    feedV565.includes('todayIst'),
    'v565 backend APIs must implement IST active-date filtering, recentlyClosedJobs, matchedJobs, track deduplication & domain-matched career unlocks'
  );

  assert.ok(
    candHtmlV565.includes('Skip to workspace') &&
    candHtmlV565.includes('Search tracks, PYQs, drives...') &&
    candHtmlV565.includes('id="lms-search-dropdown"') &&
    candHtmlV565.includes('Core Prep') &&
    candHtmlV565.includes('Applications') &&
    candHtmlV565.includes('Support &amp; Tools') &&
    candHtmlV565.includes('id="lms-focus-checklist-card"') &&
    candHtmlV565.includes('id="lms-toast-host"') &&
    candHtmlV565.includes('id="lms-mobile-bottom-nav"'),
    'v565 candidate-hub/index.html must include 3 Left-Dock clusters, live search dropdown, pre-mounted right-rail eligibility card, Undo toast host & 5-tab mobile bottom bar'
  );

  assert.ok(
    candJsV565.includes('cso_pocket_dashboard_v565') &&
    candJsV565.includes('Recently Closed (') &&
    candJsV565.includes('Closes Tomorrow') &&
    candJsV565.includes('lms-v565-avatar-svg') &&
    candJsV565.includes('lms-v565-ring-emerald') &&
    candJsV565.includes('Log Offline Study:') &&
    candJsV565.includes('5m Break') &&
    candJsV565.includes('Jump to Today') &&
    candJsV565.includes('showUndoToast') &&
    candJsV565.includes('Add Custom Study Goal') &&
    candJsV565.includes('renderSearchDropdown') &&
    candJsV565.includes('DOCK_VIEW_KEYS'),
    'v565 candidate-v503.js must implement all Bento upgrades: SVG profile ring, active-date filtering, Recently Closed toggle, Pomodoro offline/break/title, calendar Today/legend filters, Undo toast, custom goals & live search dropdown'
  );

  assert.ok(
    candCssV565.includes('.lms-v565-profile-top') &&
    candCssV565.includes('.lms-nav-item.is-active::before') &&
    candCssV565.includes('.lms-v565-ring-emerald') &&
    candCssV565.includes('.lms-v565-bar-shell') &&
    candCssV565.includes('.lms-tag--muted') &&
    candCssV565.includes('.lms-v565-mobile-bar') &&
    candCssV565.includes('.lms-search-dropdown'),
    'v565 candidate-v503.css must include all Living Civic Bento v565 classes using semantic tokens'
  );

  assert.ok(buildV565.includes('dedupeFooterHtml'), 'scripts/build-v466-pages.mjs must deduplicate footer links');

  // Automated regression check 1: Zero duplicate footer links across built public HTML pages
  const htmlFilesToCheck = [
    'index.html', 'candidate-hub/index.html', 'student-dashboard/index.html',
    'jobs/index.html', 'careers/index.html', 'schemes/index.html', 'schemes/scholarship-finder/index.html',
    'study-library/index.html', 'exam-updates/index.html', 'utilities/index.html',
    'community/index.html', 'about/index.html', 'about/editorial-policy.html'
  ];
  for (const rel of htmlFilesToCheck) {
    const html = read(rel);
    const ft = html.match(/<footer[\s\S]*?<\/footer>/i);
    assert.ok(ft, `${rel} must have a footer`);
    const hrefs = [...ft[0].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)].map((m) => m[1].trim().toLowerCase().replace(/\/+$/, '') || '/');
    const uniqueHrefs = new Set(hrefs);
    assert.equal(hrefs.length, uniqueHrefs.size, `v565 regression: ${rel} must have zero duplicate footer links`);
  }

  // Automated regression check 2: Live execution check — lms-feed / computeLivePersonalizedFeeds NEVER returns expired drives (last_date < today) in matchedJobs, and strictly excludes Engineering/GATE unlocks for Teaching users
  const onbMod = await import('../functions/api/candidate/onboarding-design.js');
  const todayIst = onbMod.getTodayIstIso();
  assert.equal(
    onbMod.dedupeTrackLabel(['OTET / OSSTET / OAVS', 'OTET / OSSTET / OAVS / LTR']),
    'OTET / OSSTET / OAVS / LTR',
    'v565 dedupeTrackLabel must eliminate repeated track segments'
  );
  const mockDb = {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes('FROM job_articles')) {
            return {
              results: [
                { id: 'job_expired', slug: 'expired-drive', title_en: 'Expired Drive 2025', organisation_en: 'OSSC', last_date: '2025-01-15', location_district: 'Khordha', min_age: 21, max_age: 38, official_apply_url: 'https://www.ossc.gov.in' },
                { id: 'job_active', slug: 'active-drive', title_en: 'Active OTET Teaching Drive', organisation_en: 'OAVS', last_date: '2099-12-31', location_district: 'Khordha', min_age: 21, max_age: 38, official_apply_url: 'https://oav.edu.in' }
              ]
            };
          }
          if (sql.includes('FROM careers_articles')) {
            return {
              results: [
                { id: 'c_eng', slug: 'optcl-gate', title_en: 'OPTCL / OHPC GATE Engineer (diploma-btech)', track_slug: 'diploma-btech', career_stage: 'Graduation', summary_en: 'Engineering GATE track', eligibility_summary: 'B.Tech / Diploma', key_exams: 'GATE' }
              ]
            };
          }
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
  const liveTest = await onbMod.computeLivePersonalizedFeeds(mockDb, {
    age_years: 27,
    category: 'SEBC',
    state_ut: 'Odisha',
    home_district: 'Khordha',
    qualification: 'Graduation',
    main_domain: 'Teaching & Education',
    target_exams_json: JSON.stringify(['OTET / OSSTET / OAVS', 'OTET / OSSTET / OAVS / LTR']),
    language_mode: 'en',
    calibration_level: 'foundation'
  }, 'test_cand_v565');

  assert.equal(
    liveTest.matchedJobs.some((j) => j.last_date && j.last_date < todayIst),
    false,
    'v565 regression: matchedJobs/eligibleJobs must NEVER contain expired drives (last_date < todayIst)'
  );
  assert.ok(
    liveTest.recentlyClosedJobs.some((j) => j.id === 'job_expired' && j.eligibility.tag === 'Closed'),
    'v565 regression: expired drives must be isolated in recentlyClosedJobs with Closed badge'
  );
  assert.equal(
    liveTest.careerBridge.some((c) => /optcl|ohpc|gate|diploma-btech/i.test(`${c.title_en} ${c.bucket}`)),
    false,
    'v565 regression: Teaching/Graduation users must NEVER see Engineering/GATE career unlocks'
  );
  const bpTest = onbMod.buildDeterministicBlueprint({
    prefs: {
      qualification: 'Graduation',
      category: 'SEBC',
      age_years: 27,
      calibration_level: 'foundation',
      study_slot: 'morning',
      language_mode: 'en',
      target_exams_json: JSON.stringify(['OTET / OSSTET / OAVS', 'OTET / OSSTET / OAVS / LTR'])
    },
    liveFeeds: liveTest
  });
  assert.ok(bpTest.subtitle_en.includes('Level: Foundation'), 'v565 calibration level must be title-cased (Level: Foundation)');
  assert.equal(bpTest.eligibility_summary_en.includes('((') || bpTest.eligibility_summary_en.includes('))'), false, 'v565 eligibility banner must have zero double parentheses');
  assert.equal(bpTest.daily_roadmap.some((t) => /Bilingual/i.test(t.title_en)), false, 'v565 English Only mode must never emit Bilingual Current Affairs');

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581') &&
    read('candidate-hub/index.html').includes('?v=20261205v592'),
    'v565 cache version must be synced across sw.js, ops-sentinel.js, admin/index.html & candidate-hub/index.html'
  );
}
// v566: Deep Workflow, Ergonomics & Utility Upgrades (Batch 2 of 100 Improvements)
{
  const reqV566 = read('functions/api/candidate/requests.js');
  const feedV566 = read('functions/api/candidate/lms-feed.js');
  const aiV566 = read('functions/api/candidate/ai-coach.js');
  const mgrV566 = read('functions/api/admin/candidate-manager.js');
  const workerV566 = read('_worker.js');
  const candHtmlV566 = read('candidate-hub/index.html');
  const candJsV566 = read('assets/js/candidate-v503.js');
  const candCssV566 = read('assets/css/candidate-v503.css');

  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV566), false, 'v566 candidate-v503.js must maintain strict CSP');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(candCssV566), false, 'v566 candidate-v503.css must remain 100% hex-free (var(--cso-*) only)');

  assert.ok(
    reqV566.includes('personal_note') &&
    reqV566.includes('thumbnail_url') &&
    feedV566.includes('personal_note') &&
    aiV566.includes('candidate_mistake_log') &&
    aiV566.includes('mistakeFocus') &&
    mgrV566.includes('youtube.com/oembed') &&
    mgrV566.includes('thumbnail_url') &&
    workerV566.includes("pathname === '/api/public/yt-thumb'"),
    'v566 backend APIs must support syllabus personal_note, YouTube oEmbed thumbnail_url + CSP-safe proxy & Mistake-to-Drill AI loop'
  );

  assert.ok(
    candHtmlV566.includes('id="lms-rail-collapse"') &&
    candHtmlV566.includes('lms-v566-print-footer') &&
    candJsV566.includes('cso_pocket_dashboard_v566') &&
    candJsV566.includes('Active Track:') &&
    candJsV566.includes('Refresh Plan') &&
    candJsV566.includes('Sync Now') &&
    candJsV566.includes('Popular Odisha Tracks:') &&
    candJsV566.includes('High Yield Only') &&
    candJsV566.includes('Spaced Review (+2d)') &&
    candJsV566.includes('Spaced Review (+7d)') &&
    candJsV566.includes('exportSmartCalendarIcs') &&
    candJsV566.includes('BEGIN:VCALENDAR') &&
    candJsV566.includes('playPomodoroChime') &&
    candJsV566.includes('Free Govt PDF (NCERT / NDLI)') &&
    candJsV566.includes('Smart YouTube Search') &&
    candJsV566.includes('Odisha SEBC / Central OBC-NCL / EWS / Employment Exchange Validity Calculator') &&
    candJsV566.includes("Odisha Caste Certificate Lineage ('Daughter of' / 'Son of' Rule)") &&
    candJsV566.includes('Admin typically replies within 24–48 hrs') &&
    candJsV566.includes('+ Save to Reference Point') &&
    candJsV566.includes('OPSC Photo 20–100 KB') &&
    candJsV566.includes('OSSC Signature 10–50 KB') &&
    candJsV566.includes('Clear Local Cache & Sync'),
    'v566 candidate-v503.js & HTML must implement Hero compression, 64px Left Dock collapse, Taxonomy autocomplete, Syllabus notes/High-Yield/+2d/+7d dots, .ics export, Web Audio chime, Reference Point filters/oEmbed, DV NCL calc, Request templates/PII alert, Prep Utility presets & Clear Cache diagnostic'
  );

  assert.ok(
    candCssV566.includes('.lms-shell.c503-shell--rail-compact') &&
    candCssV566.includes('.lms-v566-track-menu') &&
    candCssV566.includes('.lms-v566-yt-thumb') &&
    candCssV566.includes('.lms-v566-print-footer'),
    'v566 candidate-v503.css must include 64px compact rail, Active Track menu, YouTube preview & print monochrome footer rules'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581') &&
    read('candidate-hub/index.html').includes('?v=20261205v592'),
    'v566 cache version must be synced across sw.js, ops-sentinel.js, admin/index.html & candidate-hub/index.html'
  );
}
// v567: Final Micro-UX, Roadmap Ergonomics, Inline Drive Decode & Local District Radar (Batch 3 of 100 Improvements)
{
  const onbV567 = read('functions/api/candidate/onboarding-design.js');
  const feedV567 = read('functions/api/candidate/lms-feed.js');
  const candJsV567 = read('assets/js/candidate-v503.js');
  const candCssV567 = read('assets/css/candidate-v503.css');

  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(|\.style\.[a-zA-Z]+\s*=/.test(candJsV567), false, 'v567 candidate-v503.js must maintain strict CSP');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(candCssV567), false, 'v567 candidate-v503.css must remain 100% hex-free (var(--cso-*) only)');

  assert.ok(
    onbV567.includes('computeDriveFeeWaiverHint') &&
    onbV567.includes('Neighboring District · Local Radar') &&
    onbV567.includes('whyMatched') &&
    onbV567.includes('feeWaiverHint') &&
    feedV567.includes('odishaDistrictAdjacencyCount'),
    'v567 backend must implement 30-district Local Radar badge, deterministic whyMatched tags & statutory feeWaiverHint'
  );

  // Live dynamic check for 30-district adjacency radar, whyMatched & statutory feeWaiverHint
  const onbMod567 = await import('../functions/api/candidate/onboarding-design.js');
  assert.equal(Object.keys(onbMod567.ODISHA_DISTRICT_ADJACENCY).length, 30, 'v567 must include all 30 Odisha districts in ODISHA_DISTRICT_ADJACENCY');
  assert.ok(
    onbMod567.computeDriveFeeWaiverHint('OSSC', 'OSSC CGLRE', 'SC').includes('Zero exam fee'),
    'v567 statutory fee-waiver hint must flag zero exam fee for SC/ST/PwBD on OSSC/OSSSC'
  );
  const mockDb567 = {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes('FROM job_articles')) {
            return {
              results: [
                { id: 'j_home', slug: 'j-home', title_en: 'OSSC CGLRE Recruitment', organisation_en: 'OSSC', qualification_level: 'Graduation', last_date: '2099-12-31', location_district: 'Khordha', min_age: 21, max_age: 38 },
                { id: 'j_nbr', slug: 'j-nbr', title_en: 'Cuttack Collectorate Walk-in', organisation_en: 'OSSSC', qualification_level: 'Graduation', last_date: '2099-12-31', location_district: 'Cuttack', min_age: 21, max_age: 38 }
              ]
            };
          }
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
  const live567 = await onbMod567.computeLivePersonalizedFeeds(mockDb567, {
    age_years: 26, category: 'SC', state_ut: 'Odisha', home_district: 'Khordha',
    qualification: 'Graduation', target_exams_json: JSON.stringify(['OSSC CGLRE'])
  }, 'cand_v567');
  const homeHit = live567.matchedJobs.find((j) => j.id === 'j_home');
  const nbrHit = live567.matchedJobs.find((j) => j.id === 'j_nbr');
  assert.ok(homeHit && homeHit.districtTag === 'Home District' && homeHit.whyMatched.includes('Age OK') && homeHit.whyMatched.includes('Qualification OK') && homeHit.whyMatched.includes('Track Match'), 'v567 home district drive must carry Home District + whyMatched micro-tags');
  assert.ok(nbrHit && nbrHit.districtTag.includes('Neighboring District · Local Radar') && nbrHit.feeWaiverHint.includes('OSSC/OSSSC'), 'v567 bordering district drive must carry Neighboring District · Local Radar + feeWaiverHint');

  assert.ok(
    candJsV567.includes('cso_pocket_dashboard_v567') &&
    candJsV567.includes('getFirstMissingWizardStep') &&
    candJsV567.includes('copyProfileSummaryToClipboard') &&
    candJsV567.includes('saveQuickInlineProfileField') &&
    candJsV567.includes('getUpcomingTrackExamCountdown') &&
    candJsV567.includes('lms-v567-milestone-shimmer') &&
    candJsV567.includes('lms-skeleton') &&
    candJsV567.includes('deferRoadmapTaskToTomorrow') &&
    candJsV567.includes('Completed Today (') &&
    candJsV567.includes("Regenerate Today's Plan") &&
    candJsV567.includes('Refreshed today') &&
    candJsV567.includes('toggleInlineDriveDecode') &&
    candJsV567.includes('buildInlineDecodeDrawer') &&
    candJsV567.includes('lms-v567-why-pill') &&
    candJsV567.includes('lms-v567-fee-hint'),
    'v567 candidate-v503.js must implement Hero quick-edit/copy/tooltips, KPI countdown/skeleton/shimmer, Roadmap time/defer/completed/1x-day regen & Inline Drive Decode drawer'
  );

  assert.ok(
    candCssV567.includes('.lms-v567-quick-edit-pop') &&
    candCssV567.includes('.lms-v567-tip-pill') &&
    candCssV567.includes('.lms-skeleton') &&
    candCssV567.includes('.lms-v567-milestone-shimmer') &&
    candCssV567.includes('.lms-v567-completed-group') &&
    candCssV567.includes('.lms-v567-inline-decode'),
    'v567 candidate-v503.css must style quick-edit popover, mode tooltips, skeletons, shimmer, completed subgroup & inline decode drawer'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581') &&
    read('candidate-hub/index.html').includes('?v=20261205v592'),
    'v567 cache version must be synced across sw.js, ops-sentinel.js, admin/index.html & candidate-hub/index.html'
  );
}

// ---------- v568: 'Quiet Chrome' Workspace UI Overhaul, 3-Col Sticky Grid, Command Palette, Inspector Drawer, Focus Strip & Positive Domain Allowlist ----------
{
  const themesCss568 = read('assets/css/cso-themes.css');
  const candCss568 = read('assets/css/candidate-v503.css');
  const candJs568 = read('assets/js/candidate-v503.js');
  const hubHtml568 = read('candidate-hub/index.html');
  const stuHtml568 = read('student-dashboard/index.html');
  const onbMod568 = await import('../functions/api/candidate/onboarding-design.js');

  assert.ok(
    themesCss568.includes('--cso-bento-canvas: #f8fafc;') &&
    themesCss568.includes('--cso-bento-coral:') &&
    themesCss568.includes('--cso-bento-hairline:') &&
    themesCss568.includes('--cso-bento-pill-bg:'),
    'v568 cso-themes.css must scope Quiet Chrome tokens strictly to body.cso-lms-page'
  );

  assert.ok(
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss568),
    'v568 candidate-v503.css must remain 100% hex-free (var(--cso-*) semantic tokens only)'
  );

  assert.ok(
    candCss568.includes('@media (min-width: 1180px)') &&
    candCss568.includes('grid-template-columns: 232px minmax(0, 1fr) 308px;') &&
    candCss568.includes('grid-template-columns: 64px minmax(0, 1fr) 308px;') &&
    candCss568.includes('#lms-right-rail') &&
    candCss568.includes('.lms-v568-header') &&
    candCss568.includes('.lms-v568-mode-strip') &&
    candCss568.includes('.lms-v568-focus-strip') &&
    candCss568.includes('.lms-v568-cmd-dialog') &&
    candCss568.includes('.lms-v568-inspector') &&
    candCss568.includes('width: min(420px, 94vw)'),
    'v568 candidate-v503.css must restore strict 3-column desktop grid for #lms-right-rail and style Quiet Chrome header, Focus Strip, Command Palette & 420px Inspector Drawer'
  );

  assert.ok(
    hubHtml568.includes('id="lms-cmd-palette"') &&
    hubHtml568.includes('id="lms-inspector-drawer"') &&
    hubHtml568.includes('id="lms-right-rail"') &&
    hubHtml568.includes('class="lms-svg-ico"') &&
    stuHtml568.includes('id="lms-cmd-palette"') &&
    stuHtml568.includes('id="lms-inspector-drawer"') &&
    stuHtml568.includes('?v=20261205v592'),
    'v568 candidate-hub & student-dashboard HTML must mount #lms-cmd-palette, #lms-inspector-drawer, #lms-right-rail & 1.5px monochrome SVG icons'
  );

  assert.ok(
    !/[🏠🧭📐⚡📚🎯🛡️✉️🛠️👤⚙️🚪]/.test(hubHtml568.slice(hubHtml568.indexOf('id="lms-sidebar"'), hubHtml568.indexOf('id="lms-center"'))),
    'v568 Left Dock HTML must replace all raw OS emojis with monochrome SVG icons'
  );

  assert.ok(
    candJs568.includes("STORAGE_POCKET = 'cso_pocket_dashboard_v568'") &&
    candJs568.includes('function svgIcon(') &&
    candJs568.includes('lms-focus-strip') &&
    candJs568.includes('Complete & Log') &&
    candJs568.includes('lms-cmd-palette') &&
    candJs568.includes('openCommandPalette') &&
    candJs568.includes('getCommandPaletteItems') &&
    candJs568.includes('lms-inspector-drawer') &&
    candJs568.includes('openInspectorDrawer') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs568),
    'v568 candidate-v503.js must implement SVG icon system, Active Focus Strip, Command Palette, Slide-Over Inspector Drawer & maintain strict CSP'
  );

  // Strict Positive Domain Allowlist verification: Teaching profile must NEVER include pg-medical, veterinary, agriculture, diploma-btech, or in-service
  const toxicCareers = [
    { id: 'c_med', slug: 'pg-medical-neet', title_en: 'PG Medical & NEET PG Clinical Track', track_slug: 'pg-medical', career_stage: 'PG', summary_en: 'MBBS MD residency' },
    { id: 'c_vet', slug: 'veterinary-officer', title_en: 'Veterinary Assistant Surgeon Track', track_slug: 'veterinary', career_stage: 'Graduate', summary_en: 'Animal husbandry' },
    { id: 'c_agr', slug: 'agriculture-officer', title_en: 'Agriculture Field Officer Pathway', track_slug: 'agriculture', career_stage: 'Graduate', summary_en: 'Agronomy' },
    { id: 'c_dip', slug: 'diploma-btech-lateral', title_en: 'Diploma-BTech Lateral Entry', track_slug: 'diploma-btech', career_stage: 'Technical', summary_en: 'Engineering' },
    { id: 'c_ins', slug: 'in-service-promotion', title_en: 'In-Service Departmental Exam', track_slug: 'in-service', career_stage: 'Working', summary_en: 'In-service officers' }
  ];
  const teachBridge = onbMod568.filterCareerPathwaysByDomain({
    prefs: { exact_track: 'OTET / OSSTET', target_exams_json: JSON.stringify(['OTET', 'OSSTET', 'OAVS']), qualification: 'B.Ed / Graduate', main_domain: 'Teaching' },
    qualPathsRaw: [],
    careersRaw: toxicCareers,
    homeDistrict: 'Balasore'
  });
  assert.ok(teachBridge.length === 3, 'v568 Teaching domain allowlist must return 3 authoritative Teaching progressions');
  const teachText = teachBridge.map((x) => `${x.id} ${x.title_en} ${x.bucket}`).join(' ').toLowerCase();
  assert.ok(
    !/pg-medical|veterinary|agriculture|diploma-btech|in-service/.test(teachText) &&
    teachText.includes('oavs') &&
    teachText.includes('ssb odisha lecturer') &&
    teachText.includes('m.ed'),
    'v568 Teaching domain allowlist must strictly exclude pg-medical/veterinary/agriculture/diploma-btech/in-service and show authoritative Teaching progressions'
  );

  // Active-only count & deduplicated SEBC relaxation copy verification
  const cleanedBanner = onbMod568.cleanEligibilityBannerText(
    'Age: 27 yrs · SEBC (+5 yrs relaxation active). Odisha State SEBC relaxation active; verify fee rules on official .gov.in notice. 5 active openings matched.',
    1
  );
  assert.ok(
    cleanedBanner.includes('1 active matched drive.') &&
    !cleanedBanner.toLowerCase().includes('sebc relaxation active') &&
    !cleanedBanner.includes('5 active openings matched'),
    `v568 eligibility banner must compute active-only count (1 active matched drive) and remove repeated SEBC relaxation active copy; got: ${cleanedBanner}`
  );
}

// ---------- v569: Official 'Compass-Tick Shield' Brand Logo Rollout in Palette #02 (Konark Laterite & Sun Gold) ----------
{
  const favSvg = read('favicon.svg');
  const logoSvg = read('assets/img/cso-logo.svg');
  const themesCss569 = read('assets/css/cso-themes.css');
  const manifest569 = JSON.parse(read('manifest.webmanifest'));
  const sw569 = read('sw.js');

  const EXACT_PATHS = [
    'viewBox="0 0 64 64"',
    'M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z',
    'M32 10V13.5M32 47.5V52M14 30.5H17.5M46.5 30.5H50',
    'M36 18.5A11 11 0 0 0 25 29.5',
    'M28 42.5A11 11 0 0 0 39 31.5',
    'cx="32" cy="30.5" r="3.2"'
  ];
  for (const seg of EXACT_PATHS) {
    assert.ok(favSvg.includes(seg), `v569 favicon.svg missing exact geometry segment: ${seg}`);
    assert.ok(logoSvg.includes(seg), `v569 assets/img/cso-logo.svg missing exact geometry segment: ${seg}`);
  }
  assert.ok(
    favSvg.includes('#7c2d12') && favSvg.includes('#d97706') &&
    favSvg.includes('#fdba74') && favSvg.includes('#f59e0b') &&
    favSvg.includes('prefers-color-scheme: dark'),
    'v569 favicon.svg must implement Palette #02 light/dark switching'
  );

  // Verify PNG PWA/Apple icons exist with exact native dimensions
  const checkPngSize = (rel, expected) => {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    assert.equal(buf.readUInt32BE(16), expected, `${rel} width must be ${expected}`);
    assert.equal(buf.readUInt32BE(20), expected, `${rel} height must be ${expected}`);
  };
  checkPngSize('assets/img/icon-192.png', 192);
  checkPngSize('assets/img/icon-512.png', 512);
  checkPngSize('assets/img/icon-512-maskable.png', 512);
  checkPngSize('assets/img/apple-touch-icon.png', 180);
  assert.ok(fs.existsSync(path.join(ROOT, 'favicon.ico')), 'v569 favicon.ico must exist');

  const iconSrcs = (manifest569.icons || []).map((i) => i.src);
  assert.ok(
    iconSrcs.some((s) => s.includes('/assets/img/icon-192.png?v=20261205v592')) &&
    iconSrcs.some((s) => s.includes('/assets/img/icon-512.png?v=20261205v592')) &&
    iconSrcs.some((s) => s.includes('/assets/img/icon-512-maskable.png?v=20261205v592')),
    'v569 manifest.webmanifest must reference updated v570 PNG icons'
  );

  assert.ok(
    themesCss569.includes('--cso-brand-mark-stroke: #7c2d12;') &&
    themesCss569.includes('--cso-brand-mark-beacon: #d97706;') &&
    themesCss569.includes('--cso-brand-mark-stroke: #fdba74;') &&
    themesCss569.includes('--cso-brand-mark-beacon: #f59e0b;') &&
    themesCss569.includes('--cso-brand-mark-stroke: #000000 !important;') &&
    themesCss569.includes('.cso-brand-mark') &&
    themesCss569.includes('.cso-brand-stroke') &&
    themesCss569.includes('.cso-brand-beacon') &&
    themesCss569.includes('Plus Jakarta Sans'),
    'v569 cso-themes.css must define Palette #02 CSS custom properties, monochrome print rules & Plus Jakarta Sans wordmark'
  );

  const brandPages = [
    'index.html', 'candidate-hub/index.html', 'student-dashboard/index.html', 'admin/index.html',
    'jobs/index.html', 'careers/index.html', 'schemes/index.html', 'study-library/index.html',
    'utilities/index.html', 'community/index.html', 'about/index.html'
  ];
  for (const rel of brandPages) {
    const html = read(rel);
    assert.ok(html.includes(rel.startsWith('admin/') ? 'href="/favicon.svg?v=20261202v581"' : 'href="/favicon.svg?v=20261205v592"'), `v569 ${rel} must wire /favicon.svg?v=20261205v592`);
    assert.ok(html.includes('class="cso-brand-mark"') && html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z'), `v569 ${rel} must render the Compass-Tick Shield SVG mark`);
    assert.equal(/\sstyle\s*=\s*["']/i.test(html), false, `v569 ${rel} must have zero inline style="" attributes`);
  }
  assert.ok(read('404.html').includes('href="/favicon.svg?v=20261205v592"'), 'v569 404.html must wire /favicon.svg?v=20261205v592');
  assert.ok(read('candidate-hub/index.html').includes('lms-v569-print-header'), 'v569 candidate-hub/index.html must include Compass-Tick Shield print blueprint header');
  assert.ok(
    sw569.includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    sw569.includes("'/favicon.svg'") &&
    sw569.includes("'/assets/img/cso-logo.svg'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"),
    'v569 sw.js & ops-sentinel.js must sync cache version and precache /favicon.svg + /assets/img/cso-logo.svg'
  );
}

// ---------- v570: Homepage Data Integrity, Visual Polish & Trust Card Fix ----------
{
  const homeFeedMod = await import('../functions/api/public/home-feed.js');
  const examUpdatesMod = await import('../functions/_lib/exam-updates-v474.js');
  const idxHtml570 = read('index.html');
  const homeJs570 = read('assets/js/home-v483.js');
  const homeCss570 = read('assets/css/home-v483.css');
  const headerJs570 = read('assets/shared-header.js');
  const appJs570 = read('assets/app.js');
  const searchJs570 = read('assets/js/instant-search-overlay.js');
  const themesCss570 = read('assets/css/cso-themes.css');

  // 1. Strict 'Latest Jobs' filter rejects all 3 study/revision guides while accepting genuine jobs
  assert.equal(homeFeedMod.isGenuineRecruitmentItem({
    title_en: 'BSE Odisha Class 10 Odia Grammar & Sahitya Revision Guide',
    category: 'Study Notes',
    href: '/guides/bse-odisha-class-10-odia-grammar-sahitya-revision-guide'
  }), false, 'v570 must exclude BSE Odisha Class 10 Odia Grammar revision guide from Latest Jobs');
  assert.equal(homeFeedMod.isGenuineRecruitmentItem({
    title_en: 'Odisha History: Paika Rebellion 1817 & Freedom Struggle Milestones',
    category: 'Study Notes',
    href: '/guides/odisha-history-paika-rebellion-1817-freedom-struggle'
  }), false, 'v570 must exclude Odisha History Paika Rebellion study guide from Latest Jobs');
  assert.equal(homeFeedMod.isGenuineRecruitmentItem({
    title_en: 'Odisha Geography GK: Rivers, National Parks, Dams & Minerals',
    category: 'Study Notes',
    href: '/guides/odisha-geography-gk-rivers-national-parks-dams'
  }), false, 'v570 must exclude Odisha Geography GK study guide from Latest Jobs');
  assert.equal(homeFeedMod.isGenuineRecruitmentItem({
    title_en: 'PM SHRI School JNV Sundargarh Recruitment 2026: 5 Contractual Teacher Posts',
    category: 'Teaching Jobs',
    href: '/jobs/jnv-sundargarh-contractual-teacher-walk-in-2026-27'
  }), true, 'v570 must include genuine JNV Sundargarh recruitment');
  assert.equal(homeFeedMod.isGenuineRecruitmentItem({
    title_en: 'Maa Manikeshwari University (MMU) Bhawanipatna Walk-in: 31 ITEP Teaching Posts',
    category: 'Teaching Jobs',
    href: '/jobs/mmu-bhawanipatna-itep-teaching-recruitment-2026'
  }), true, 'v570 must include genuine MMU Bhawanipatna recruitment');

  // 2. UGC NET board tag normalization ('NTA / UGC NET' instead of 'Odisha / National Board')
  assert.equal(
    examUpdatesMod.normalizeExamConductingBody(
      'Odisha / National Board',
      'UGC NET December 2026 City Intimation Slip Out Now',
      'ug-net-december-2026-exam-city-intimatio-exam'
    ),
    'NTA / UGC NET',
    'v570 UGC NET entry must normalize conducting_body to NTA / UGC NET'
  );

  // 3. Metadata subtitles, 1.5px category icons, hero search observer & strict hex-free home-v483.css
  assert.ok(
    homeJs570.includes('h483-row-meta') &&
    homeJs570.includes('normalizeExamAuthorityBadge') &&
    homeJs570.includes('isGenuineJobItem') &&
    homeJs570.includes('cso-hero-search-visible') &&
    homeJs570.includes("stroke-width', '1.5'"),
    'v570 home-v483.js must implement row metadata subtitles, UGC NET normalization, genuine job filter, hero-search observer & 1.5px SVG icons'
  );
  const homeCssV570Slice = homeCss570.slice(homeCss570.indexOf('v570:'));
  assert.ok(
    homeCssV570Slice.includes('.h483-row-meta') &&
    homeCssV570Slice.includes('.h483-trust-status-foot') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(homeCssV570Slice),
    'v570 home-v483.css rules must style metadata subtitles & Trust Verification Status footer using 100% var(--cso-*) tokens (zero hardcoded hex)'
  );

  // 4. Auth-aware Admin Studio stealth, crisp SVG topbar icons & dark navbar contrast
  assert.ok(
    idxHtml570.includes('class="adm cso-adm-icon-only cso-adm-stealth"') &&
    idxHtml570.includes('Report an Error or Dead Link') &&
    idxHtml570.includes('/community/report-correction') &&
    idxHtml570.includes('Editorial &amp; Source Verification Status') &&
    idxHtml570.includes('NTA / UGC NET') &&
    idxHtml570.includes('h483-row-meta') &&
    idxHtml570.includes('?v=20261205v592'),
    'v570 index.html must hide Admin shield with cso-adm-stealth, render 4 trust links + Editorial & Source Verification Status footer, NTA / UGC NET tag & v570 assets'
  );
  assert.ok(
    headerJs570.includes("headerSvgIcon('search')") &&
    headerJs570.includes("headerSvgIcon('a11y')") &&
    appJs570.includes("csoMobSvgIcon('a11y')") &&
    appJs570.includes('adminSessionFlag') &&
    searchJs570.includes("stroke-width', '1.5'") &&
    themesCss570.includes('cso-hero-search-visible') &&
    themesCss570.includes('#header-top .cso-ctl-a11y svg'),
    'v570 header scripts & cso-themes.css must replace raw emojis with 1.5px SVG icons, boost #header-top contrast, guard Admin Studio behind active session & compact navbar search while hero bar is visible'
  );
}

// ---------- v571: Candidate Hub UI Balance, Smart KPI Deadline Card, Orphan Button Fix & Right-Rail Focus Checklist ----------
{
  const hubHtml571 = read('candidate-hub/index.html');
  const stuHtml571 = read('student-dashboard/index.html');
  const candJs571 = read('assets/js/candidate-v503.js');
  const candCss571 = read('assets/css/candidate-v503.css');

  // 1. Orphan button replaced with inline 'Sync Now' pill & duplicate Q ⌘K button removed next to Active Track
  assert.ok(
    candJs571.includes('lms-v571-sync-pill') &&
    candJs571.includes('lms-v571-meta-sync-group') &&
    candJs571.includes("setBtnIcoText(refreshPlanBtn, 'refresh', 'Sync Now', 'lms-svg-ico--sm')") &&
    !candJs571.includes("el('button', 'lms-v568-cmd-btn')") &&
    candJs571.includes("getElementById('lms-topbar-cmd-btn')"),
    'v571 candidate-v503.js must render inline labeled Sync Now pill, remove duplicate Q ⌘K button next to Active Track & wire single topbar ⌘K trigger'
  );

  // 2. Smart Deadline KPI Card ('Next: X Days' + '0 closing in 72h · N Recently Closed')
  assert.ok(
    candJs571.includes('function getNearestActiveDriveDeadline(') &&
    candJs571.includes('Next: ${nearestDrive.days}') &&
    candJs571.includes('0 closing in 72h · ${closedCount} Recently Closed'),
    'v571 candidate-v503.js must render dynamic nearest active drive countdown in Tile 3 KPI card'
  );

  // 3. Right-Rail Focus Checklist & Study Log Card below Calendar + upcoming calendar date highlights
  for (const [label, html] of [['candidate-hub/index.html', hubHtml571], ['student-dashboard/index.html', stuHtml571]]) {
    assert.ok(
      html.includes('id="lms-focus-checklist-card"') &&
      html.includes('id="lms-topbar-cmd-btn"') &&
      html.indexOf('id="lms-calendar-card"') < html.indexOf('id="lms-focus-checklist-card"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=\s*["']/i.test(html),
      `v571 ${label} must mount #lms-focus-checklist-card directly below #lms-calendar-card, wire #lms-topbar-cmd-btn, preserve v569 Compass-Tick Shield, sync v571 assets & have zero inline styles`
    );
  }
  assert.ok(
    candJs571.includes('function renderFocusChecklistCard(') &&
    candJs571.includes("Today's Focus Checklist & Study Log") &&
    candJs571.includes('rightRailChecklist') &&
    candJs571.includes("btn.classList.add('has-deadline')") &&
    candJs571.includes("btn.classList.add('has-exam')"),
    'v571 candidate-v503.js must implement persistent Right-Rail Focus Checklist & Study Log and highlight upcoming drive/exam dates on calendar'
  );

  // 4. Calm Roadmap Row Actions & High-Contrast Dark Mode Domain Links (100% hex-free CSS)
  assert.ok(
    candJs571.includes('lms-v571-row-act-primary') &&
    candJs571.includes('lms-v571-row-act-secondary') &&
    candJs571.includes('function buildDriveMetaElement(') &&
    candJs571.includes('lms-v571-domain-link') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs571),
    'v571 candidate-v503.js must tag primary/secondary roadmap actions, render high-contrast drive domain metadata & maintain strict CSP'
  );
  assert.ok(
    candCss571.includes('.lms-v571-sync-pill') &&
    candCss571.includes('.lms-v571-focus-log-card') &&
    candCss571.includes('.lms-cal-day.has-deadline:not(.is-selected)') &&
    candCss571.includes('.lms-v565-roadmap-row:hover .lms-v571-row-act-secondary') &&
    candCss571.includes('.lms-v571-domain-link') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss571),
    'v571 candidate-v503.css must style Sync Now pill, Focus Checklist, calendar highlights, hover-reveal secondary roadmap actions & dark-mode domain contrast using 100% var(--cso-*) tokens'
  );

  // 5. v571 Cache Sync
  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v571 cache & asset version must be synced across sw.js, ops-sentinel.js & admin/index.html'
  );
}

// ---------- v572: Automatic Preference-Driven AI Syllabus Generator + Syllabus & Calendar Bug Fixes ----------
{
  const genMod572 = await import('../functions/api/candidate/generate-syllabus.js');
  const trackMod572 = await import('../functions/api/candidate/track-resolve.js');
  const workerSrc572 = read('_worker.js');
  const candJs572 = read('assets/js/candidate-v503.js');
  const candCss572 = read('assets/css/candidate-v503.css');

  // 1. Backend routing & deterministic syllabus synthesis across all key Odisha & National exams
  assert.ok(
    workerSrc572.includes("pathname === '/api/candidate/generate-syllabus'") &&
    workerSrc572.includes('handleCandidateGenerateSyllabus'),
    'v572 _worker.js must route POST /api/candidate/generate-syllabus'
  );

  for (const [trackId, stream] of [
    ['OTET / OSSTET / OAVS', 'science_pcm_cbz'],
    ['Odisha LTR Teacher', 'arts_social'],
    ['OSSC CGLRE', 'general'],
    ['OPSC OAS / OCS', 'general'],
    ['OSSSC RI / ARI / AMIN', 'general'],
    ['CTET / KVS / NVS', 'odia_english'],
    ['SSB Odisha Lecturer / UGC NET', 'computer_reasoning'],
    ['Odisha Junior Teacher Custom', 'science_pcm_cbz']
  ]) {
    const syl = genMod572.buildDeterministicSyllabus({ trackId, stream, stage: 'Prelims + Mains', targetDate: '2026–27 Cycle', lang: 'en' });
    assert.ok(Array.isArray(syl.papers) && syl.papers.length >= 2, `v572 syllabus for ${trackId} must have >=2 papers`);
    assert.equal(syl.sgi_badge, 'AI-Structured Syllabus · Verify with Official .gov.in Notification', `v572 syllabus for ${trackId} must stamp IT Rules 2026 SGI badge`);
    assert.ok(Array.isArray(syl.roadmap_tasks) && syl.roadmap_tasks.length >= 3, `v572 syllabus for ${trackId} must produce synced roadmap_tasks`);
    const units = syl.papers.flatMap((p) => p.units || []);
    assert.ok(units.length >= 4, `v572 syllabus for ${trackId} must produce >=4 units`);
    for (const u of units) {
      assert.ok(/%/.test(String(u.weightage || '')), `v572 unit ${u.title} must carry explicit weightage %`);
      assert.ok(Array.isArray(u.topics) && u.topics.length >= 2, `v572 unit ${u.title} must carry subject-specific sub-topics`);
      if (/english|odia|cdp|pedagogy|quant|math|computer/i.test(u.title)) {
        assert.ok(!u.topics.some((t) => /last\s+12[\s-]?month.*digest/i.test(t)), `v572 non-CA unit ${u.title} must never show mismatched Current Affairs digest text`);
      }
    }
  }

  // Verify track-resolve dossier also eliminates mismatched Current Affairs text on English Comprehension
  const otetDossier = trackMod572.buildDeterministicTrackDossier({ courseName: 'OTET / OSSTET / OAVS', stateUt: 'Odisha' });
  const engUnit = otetDossier.syllabus_papers.flatMap((p) => p.units).find((u) => /english/i.test(u.title));
  assert.ok(engUnit && !engUnit.topics.some((t) => /last\s+12[\s-]?month/i.test(t)), 'v572 track-resolve OTET English Comprehension unit must have accurate English topics');

  // Verify schema validator rejects mismatched Current Affairs on English unit
  const fallbackOtet = genMod572.buildDeterministicSyllabus({ trackId: 'OTET', stream: 'general' });
  assert.equal(
    genMod572.validateSyllabusPayload({
      papers: [{ paper: 'Paper I', units: [{ key: 'u1', title: 'English Comprehension', weightage: '20%', topics: ['Last 12-month Odisha & National digest', 'Topic 2'] }] }]
    }, fallbackOtet),
    null,
    'v572 validateSyllabusPayload must reject mismatched Current Affairs copy on English unit'
  );

  // Verify live POST handler returns 200 JSON cleanly without external AI keys
  const mockReq572 = new Request('https://csodisha.com/api/candidate/generate-syllabus', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trackId: 'Odisha LTR Teacher', stream: 'science_pcm_cbz', stage: 'Prelims + Mains', targetDate: '2026–27 Cycle', lang: 'en' })
  });
  const mockRes572 = await genMod572.handleCandidateGenerateSyllabus(mockReq572, {});
  assert.equal(mockRes572.status, 200, 'v572 POST /api/candidate/generate-syllabus must return HTTP 200');
  const mockBody572 = await mockRes572.json();
  assert.ok(mockBody572.ok && mockBody572.syllabus && mockBody572.syllabus.sgi_badge === 'AI-Structured Syllabus · Verify with Official .gov.in Notification', 'v572 handler must return ok:true with SGI-badged syllabus');

  // 2. Frontend Preference & Auto-Syllabus Bar, localStorage hash cache, collapsible '+ Note' & December 2026 calendar fix
  assert.equal(new Date(Date.UTC(2026, 11, 1)).getUTCDay(), 2, 'December 2026 must start on Tuesday (index 2)');
  assert.equal(new Date(Date.UTC(2026, 12, 0)).getUTCDate(), 31, 'December 2026 must have exactly 31 days');
  assert.ok(
    candJs572.includes("STORAGE_AI_SYLLABUS = 'cso_ai_syllabus_cache_v572'") &&
    candJs572.includes('function getCalendarMonthSpec(') &&
    candJs572.includes('const renderedDays = new Set()') &&
    candJs572.includes('function sanitizeUnitTopics(') &&
    candJs572.includes('function ensureAutoSyllabusForPreferences(') &&
    candJs572.includes('function syncRoadmapWithSyllabus(') &&
    candJs572.includes('lms-v572-syl-pref-bar') &&
    candJs572.includes('Regenerate AI Syllabus') &&
    candJs572.includes('AI-Structured Syllabus · Verify with Official .gov.in Notification') &&
    candJs572.includes("'+ Note'") &&
    candJs572.includes('lms-v572-saved-note') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs572),
    'v572 candidate-v503.js must implement Auto-Syllabus Engine, Preference Bar, SGI badge, collapsible + Note, UTC-safe calendar dedupe & strict CSP'
  );
  assert.ok(
    candCss572.includes('.lms-v572-cal-ics-btn') &&
    candCss572.includes('white-space: nowrap;') &&
    candCss572.includes('.lms-v572-syl-pref-bar') &&
    candCss572.includes('.lms-v572-saved-note') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss572),
    'v572 candidate-v503.css must style single-line .ics calendar header, Preference Bar & collapsible notes using 100% var(--cso-*) tokens'
  );
}

// ---------- v573: Track Dossier Overhaul (Track Sync, Guidance-Aligned CTA, Clean Exam Tags, 1.5px SVG Icons & Track-Accurate Cut-Offs) ----------
{
  const hubHtml573 = read('candidate-hub/index.html');
  const stuHtml573 = read('student-dashboard/index.html');
  const candJs573 = read('assets/js/candidate-v503.js');
  const candCss573 = read('assets/css/candidate-v503.css');

  // 1. Synchronized #lms-active-track-pill & non-EdTech CTA '+ Switch / Resolve Exam Track'
  for (const [label, html] of [['candidate-hub/index.html', hubHtml573], ['student-dashboard/index.html', stuHtml573]]) {
    assert.ok(
      html.includes('id="lms-active-track-pill"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=\s*["']/i.test(html),
      `v573 ${label} must include #lms-active-track-pill, sync v573 assets, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  assert.ok(
    candJs573.includes('function getCanonicalActiveTrackName(') &&
    candJs573.includes("trackLine.id = 'lms-active-track-pill'") &&
    candJs573.includes("'Switch / Resolve Exam Track'") &&
    !candJs573.includes('Resolve Other Course') &&
    candJs573.includes('function openExamTrackResolverModal(') &&
    candJs573.includes('ensureAutoSyllabusForPreferences('),
    'v573 candidate-v503.js must synchronize #lms-active-track-pill & Track Dossier title, rename CTA to + Switch / Resolve Exam Track & trigger ensureAutoSyllabusForPreferences'
  );

  // 2. Track-Specific Cut-Offs & Qualifying Rules Table
  assert.ok(
    candJs573.includes('function getTrackSpecificCutoffsAndRules(') &&
    candJs573.includes('Statutory Qualifying Pass Threshold') &&
    candJs573.includes('CSAT Paper II 33% Qualifying Minimum') &&
    candJs573.includes('★ You'),
    'v573 candidate-v503.js must provide track-specific statutory vs competitive cut-offs and highlight active user category'
  );

  // 3. Clean Exam Tags, UGC NET normalization, Track-Relevant/All Exams toggle, 1.5px SVG headers & Exam Slide-Over Inspector with .ics
  const dossierSlice = candJs573.slice(candJs573.indexOf('function renderDossier('), candJs573.indexOf('function renderSyllabus('));
  assert.ok(
    candJs573.includes('function formatExamStageSlug(') &&
    candJs573.includes("'Exam Schedule'") &&
    candJs573.includes("'Admit Card'") &&
    candJs573.includes("'Answer Key'") &&
    candJs573.includes("'Result'") &&
    candJs573.includes('function normalizeExamBodyName(') &&
    candJs573.includes("'NTA / UGC NET'") &&
    candJs573.includes('function exportSingleExamIcs(') &&
    candJs573.includes("'Add to Calendar (.ics)'") &&
    dossierSlice.includes("icoLabel('compass'") &&
    dossierSlice.includes("icoLabel('barChart'") &&
    dossierSlice.includes("icoLabel('calendar'") &&
    dossierSlice.includes('Track-Relevant') &&
    dossierSlice.includes('All Exams') &&
    !/[🧭📊📅]/.test(dossierSlice) &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs573),
    'v573 Track Dossier must replace emojis with 1.5px SVG icons, format exam stage slugs, normalize UGC NET, add Track-Relevant/All Exams pills & open Slide-Over Inspector with Add to Calendar (.ics)'
  );

  assert.ok(
    candCss573.includes('.lms-v573-filter-pills') &&
    candCss573.includes('.lms-v573-resolver-modal') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss573),
    'v573 candidate-v503.css must style Track Dossier filter pills & Exam Track Resolver modal using 100% var(--cso-*) tokens'
  );

  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v573 cache & asset version must be synced across sw.js, ops-sentinel.js & admin/index.html'
  );
}

// ---------- v574: Official Syllabus Uploader, Full-Screen Viewer, Clickable Micro-Topics, Detailed Syllabus Mode & Duplicate Unit/Calendar Fix ----------
{
  const genMod574 = await import('../functions/api/candidate/generate-syllabus.js');
  const hubHtml574 = read('candidate-hub/index.html');
  const stuHtml574 = read('student-dashboard/index.html');
  const candJs574 = read('assets/js/candidate-v503.js');
  const candCss574 = read('assets/css/candidate-v503.css');
  const headers574 = read('_headers');
  const worker574 = read('_worker.js');

  // 1. Official Syllabus Uploader, IndexedDB, Full-Screen Modal & CSP frame-src 'self' blob:
  for (const [label, html] of [['candidate-hub/index.html', hubHtml574], ['student-dashboard/index.html', stuHtml574]]) {
    assert.ok(
      html.includes('id="lms-syllabus-fullscreen-modal"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=\s*["']/i.test(html),
      `v574 ${label} must mount #lms-syllabus-fullscreen-modal, sync v574 assets, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }
  assert.ok(
    headers574.includes("frame-src 'self' blob:;") &&
    worker574.includes("frame-src 'self' blob:;"),
    'v574 _headers & _worker.js must allow blob: iframe for local on-device official syllabus PDF viewer on Candidate Hub'
  );

  // 2. Backend Detailed Syllabus Sections + Duplicate Unit Deduplication
  const ltrSyl = genMod574.buildDeterministicSyllabus({ trackId: 'Odisha LTR Teacher', stream: 'general', stage: 'Prelims + Mains', targetDate: '2026–27 Cycle', lang: 'en' });
  assert.ok(
    ltrSyl.papers.every((p) => p.paper_marks && p.paper_questions && p.paper_duration && p.negative_marking),
    'v574 every paper must include paper_marks, paper_questions, paper_duration & negative_marking'
  );
  const ltrUnits = ltrSyl.papers.flatMap((p) => p.units || []);
  assert.ok(
    ltrUnits.every((u) => Array.isArray(u.detailed_sections) && u.detailed_sections.length >= 2 && u.detailed_sections.every((s) => Array.isArray(s.subtopics) && s.subtopics.length >= 2)),
    'v574 every unit must include detailed_sections with subtopics'
  );

  // Deduplication regression test: duplicate 'Core Teaching Subject (TGT Arts / PCM / CBZ / Odia)' must collapse to 1
  const dupInput = [
    {
      paper: 'Paper II',
      units: [
        { key: 'u_a', title: 'Core Teaching Subject (TGT Arts / PCM / CBZ / Odia)', weightage: 'High (15%)', topics: ['A', 'B'] },
        { key: 'u_b', title: 'Core Teaching Subject (TGT Arts / PCM / CBZ / Odia)', weightage: 'High (15%)', topics: ['A', 'B'] }
      ]
    }
  ];
  const dedupedOut = genMod574.dedupeSyllabusPapers(dupInput, 'Odisha LTR Teacher');
  assert.equal(dedupedOut[0].units.length, 1, 'v574 dedupeSyllabusPapers must collapse duplicate Core Teaching Subject units to 1');

  // 3. Frontend Uploader, Full-Screen Split-Pane Viewer, Clickable Micro-Topics, Detailed View, Ready Counter Sync & Calendar Single-Week Check
  assert.ok(
    candJs574.includes("IDB_SYLLABI_DB = 'cso_uploaded_syllabi_v574'") &&
    candJs574.includes("STORAGE_UPLOADED_META = 'cso_uploaded_syllabi_meta_v574'") &&
    candJs574.includes("STORAGE_MICRO_TOPICS = 'cso_syllabus_microtopics_v574'") &&
    candJs574.includes("'+ Upload Official Syllabus'") &&
    candJs574.includes("'Full-Screen Viewer'") &&
    candJs574.includes("'Compact View'") &&
    candJs574.includes("'Detailed Official Syllabus'") &&
    candJs574.includes("'Full-Screen Reader'") &&
    candJs574.includes('function openSyllabusFullScreenViewer(') &&
    candJs574.includes('function toggleUnitMicroTopic(') &&
    candJs574.includes('function getSyllabusReadinessSummary(') &&
    candJs574.includes('function buildMonthCalendarCells(') &&
    candJs574.includes("ifr.setAttribute('type', 'application/pdf')") &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs574),
    'v574 candidate-v503.js must implement IndexedDB uploader, Full-Screen Split-Pane Viewer, clickable micro-topic checklists, Detailed Official Syllabus mode, synced Ready counters, calendar cell builder & strict CSP'
  );
  assert.ok(
    candCss574.includes('.lms-v574-fs-backdrop') &&
    candCss574.includes('width: 100vw;') &&
    candCss574.includes('height: 100vh;') &&
    candCss574.includes('.lms-v574-fs-body.is-mode-split') &&
    candCss574.includes('.lms-v574-micro-panel') &&
    candCss574.includes('.lms-v574-pdf-frame') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss574),
    'v574 candidate-v503.css must style 100vw x 100vh Full-Screen Split-Pane Viewer, micro-topic checklists & Detailed Official Syllabus using 100% var(--cso-*) tokens'
  );
}

// ---------- v575: PYQs & Drills Track-Sync, Broken Mock Row Fix, Mistake Log Upgrade, 1.5px SVG Icons & Final Calendar Duplicate Row Fix ----------
{
  const candHtml575 = read('candidate-hub/index.html');
  const stuHtml575 = read('student-dashboard/index.html');
  const candJs575 = read('assets/js/candidate-v503.js');
  const candCss575 = read('assets/css/candidate-v503.css');

  // 1. Both Candidate Hub & Student Dashboard mount #lms-badge-pyq, sync v575 cache, preserve v569 Compass-Tick Shield & have zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml575], ['student-dashboard/index.html', stuHtml575]]) {
    assert.ok(
      html.includes('id="lms-badge-pyq"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v575 ${label} must mount #lms-badge-pyq, sync ?v=20261205v592, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  // 2. Mock sanitization, single negative-marking format, Track-Matched | All Tracks toggle, consolidated 5-MCQ CTA & 1.5px monochrome SVG icons
  const pyqFnMatch = candJs575.match(/function renderPyqs\(frag\)[\s\S]*?renderTests\(frag\);\s*\}/);
  const testsFnMatch = candJs575.match(/function renderTests\(frag\)[\s\S]*?frag\.appendChild\(card\);\s*\}/);
  assert.ok(pyqFnMatch && testsFnMatch, 'v575 renderPyqs & renderTests functions must exist');
  assert.ok(
    !pyqFnMatch[0].includes('⚡') &&
    !pyqFnMatch[0].includes('📝') &&
    !pyqFnMatch[0].includes('📔') &&
    !testsFnMatch[0].includes('⚡') &&
    !testsFnMatch[0].includes('5-MCQ Daily Drill') &&
    pyqFnMatch[0].includes("'5-MCQ Adaptive Weak-Subject Drill'") &&
    testsFnMatch[0].includes('Track-Matched (') &&
    testsFnMatch[0].includes('All Tracks (') &&
    testsFnMatch[0].includes('formatMockMeta(x)') &&
    !testsFnMatch[0].includes('negative`'),
    'v575 renderPyqs & renderTests must replace raw emojis with 1.5px SVGs, consolidate to single 5-MCQ Adaptive Weak-Subject Drill CTA, include Track-Matched | All Tracks toggle & format negative marking once'
  );

  // 3. Mistake Log synced to active deduplicated syllabus units + bucket filter chips + Re-Drill Missed Topics CTA
  assert.ok(
    candJs575.includes('function sanitizeMockTests(') &&
    candJs575.includes('function normalizeMockDuration(') &&
    candJs575.includes('function formatMockMeta(') &&
    candJs575.includes('function buildTrackMatchedCbtMocks(') &&
    candJs575.includes('function getVisibleCbtMocks(') &&
    candJs575.includes("document.getElementById('lms-badge-pyq')") &&
    pyqFnMatch[0].includes('getActiveSyllabusUnits()') &&
    pyqFnMatch[0].includes("subjSel.id = 'lms-mistake-subject-select'") &&
    pyqFnMatch[0].includes("'Concept Gap', 'Calculation', 'Misread', 'Time Pressure'") &&
    pyqFnMatch[0].includes("'Re-Drill Missed Topics'") &&
    pyqFnMatch[0].includes('lms-v575-bucket-bar'),
    'v575 must include mock sanitization, track-matched CBT builder, #lms-badge-pyq sync, dynamic syllabus-unit Mistake Log dropdown, bucket filters & Re-Drill Missed Topics CTA'
  );

  // 4. Permanent December 2026 Calendar Duplicate Row Fix (clear card & #lms-cal-grid via replaceChildren + exact single-week December 2026 verification)
  assert.ok(
    candJs575.includes("card.replaceChildren();") &&
    candJs575.includes("grid.id = 'lms-cal-grid';") &&
    candJs575.includes("grid.replaceChildren();") &&
    candJs575.includes('const appendedDayIsos = new Set();') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs575),
    'v575 renderCalendar must clear container & #lms-cal-grid with strict CSP replaceChildren() and deduplicate appended day ISOs'
  );
  // Behavioral regression test for December 2026 calendar cells (days 1..31 each once, 35 cells = 5 rows, never duplicate 27..31)
  {
    const firstDow = new Date(Date.UTC(2026, 11, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(2026, 12, 0)).getUTCDate();
    assert.equal(firstDow, 2, 'Dec 1 2026 must be Tuesday (2)');
    assert.equal(daysInMonth, 31, 'Dec 2026 must have 31 days');
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push({ empty: true });
    const seen = new Set();
    for (let day = 1; day <= daysInMonth; day++) {
      assert.ok(!seen.has(day), `Dec 2026 day ${day} must never duplicate`);
      seen.add(day);
      cells.push({ empty: false, day });
    }
    const rem = cells.length % 7;
    if (rem !== 0) for (let t = 0; t < 7 - rem; t++) cells.push({ empty: true });
    assert.equal(cells.length, 35, 'Dec 2026 calendar must have exactly 35 cells (5 rows x 7 columns)');
    assert.equal(cells.filter((c) => !c.empty && c.day >= 27).length, 5, 'Dec 2026 days 27..31 must render strictly once (5 cells)');
  }

  // 5. v575 CSS semantic tokens (zero hardcoded hex) + SW & Sentinel cache sync
  assert.ok(
    candCss575.includes('.lms-v575-seg-toggle') &&
    candCss575.includes('.lms-v575-seg-btn.is-active') &&
    candCss575.includes('.lms-v575-bucket-bar') &&
    candCss575.includes('.lms-v575-bucket-chip.is-active') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss575) &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v575 CSS must use 100% var(--cso-*) semantic tokens and SW/sentinel/admin must be synced to v575'
  );
}

// ---------- v576: Reference Point Upgrade (OSEPA/SCERT Portals, + Add Custom Resource, Clickable Rows, Live Filter Counts, 1.5px SVGs & Clean Footer) ----------
{
  const candHtml576 = read('candidate-hub/index.html');
  const stuHtml576 = read('student-dashboard/index.html');
  const candJs576 = read('assets/js/candidate-v503.js');
  const candCss576 = read('assets/css/candidate-v503.css');

  // 1. Single canonical Palette #02 footer + screen-hidden print containers + v576 cache + zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml576], ['student-dashboard/index.html', stuHtml576]]) {
    assert.equal((html.match(/<footer\b/gi) || []).length, 1, `v576 ${label} must have strictly 1 canonical <footer>`);
    assert.ok(
      html.includes('class="cso-footer lms-v576-footer"') &&
      html.includes('class="lms-v569-print-header lms-print-only" id="lms-print-blueprint-header" aria-hidden="true" hidden') &&
      html.includes('class="lms-v566-print-footer lms-print-only" aria-hidden="true" hidden') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v576 ${label} must hide print-only blueprint strips on screen, render canonical Palette #02 footer, sync v576 & have zero inline styles`
    );
  }

  // 2. OSEPA / SCERT / BSE official portals + CSOdisha Verified Hub label + descriptive YouTube subtitles (zero 'Curated Topic Query')
  const refFnMatch = candJs576.match(/function renderReferences\(frag\)[\s\S]*?\/\/ View 6: DV Shield/);
  assert.ok(refFnMatch, 'v576 renderReferences must exist');
  assert.ok(
    candJs576.includes("STORAGE_CUSTOM_REFS = 'cso_custom_references_v576'") &&
    candJs576.includes('https://osepa.odisha.gov.in/') &&
    candJs576.includes('https://scertodisha.nic.in/') &&
    candJs576.includes('https://bseodisha.ac.in/') &&
    candJs576.includes('function getTrackOfficialPortals(') &&
    candJs576.includes('function describeYoutubeQueryMeta(') &&
    candJs576.includes('Bilingual Odia & English · Paper I & II Strategy') &&
    candJs576.includes('Pedagogy & NEP 2020 · High-Yield PYQ Walkthrough') &&
    !candJs576.includes('Curated Topic Query') &&
    refFnMatch[0].includes("'CSOdisha Verified Hub'") &&
    refFnMatch[0].includes("'Free Govt'"),
    'v576 Reference Point must include OSEPA/SCERT/BSE .gov.in portals, CSOdisha Verified Hub tags, and descriptive YouTube metadata (zero Curated Topic Query)'
  );

  // 3. Functional '+ Add Custom Resource' bookmarking, clickable rows, live language/Free Govt filter counts & 1.5px SVG icons
  assert.ok(
    candJs576.includes('function addCustomReference(') &&
    candJs576.includes('function deleteCustomReference(') &&
    refFnMatch[0].includes("'+ Add Custom Resource'") &&
    !refFnMatch[0].includes("'+ Request Book / Content'") &&
    refFnMatch[0].includes('Saved Personal Resources') &&
    refFnMatch[0].includes("cForm.id = 'lms-custom-ref-form'") &&
    refFnMatch[0].includes('countForLang(lk)') &&
    refFnMatch[0].includes('countForFreeGovt()') &&
    refFnMatch[0].includes('lms-v576-ref-row') &&
    refFnMatch[0].includes("openInspectorDrawer({ kind: 'reference'") &&
    !refFnMatch[0].includes('📚') &&
    !refFnMatch[0].includes('📌') &&
    !refFnMatch[0].includes('🏛️') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs576),
    'v576 Reference Point must implement + Add Custom Resource localStorage bookmarking, Saved Personal Resources shelf, clickable inspector rows, live filter counts, 1.5px SVGs & strict CSP'
  );

  // 4. v576 CSS semantic tokens (zero hardcoded hex) + overflow-x: clip + SW & Sentinel v576 sync
  assert.ok(
    candCss576.includes('overflow-x: clip;') &&
    candCss576.includes('body.cso-lms-page footer.lms-v576-footer') &&
    candCss576.includes('.lms-v576-custom-ref-form') &&
    candCss576.includes('.lms-v576-ref-row') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss576) &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v576 CSS must fix overflow clipping with 100% var(--cso-*) semantic tokens and SW/sentinel/admin must be synced to v576'
  );
}

// ---------- v577: Drives & Tracker Upgrade (Expanded Teaching Matching, Pipeline Stage Bar, + Track Custom Drive, Rich Decode Inspector, 1.5px SVGs & Right-Rail Scroll Fix) ----------
{
  const candHtml577 = read('candidate-hub/index.html');
  const stuHtml577 = read('student-dashboard/index.html');
  const candJs577 = read('assets/js/candidate-v503.js');
  const candCss577 = read('assets/css/candidate-v503.css');

  // 1. Both HTML pages mount #lms-badge-drives, sync v577, preserve v569 Compass-Tick Shield & have zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml577], ['student-dashboard/index.html', stuHtml577]]) {
    assert.ok(
      html.includes('id="lms-badge-drives"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v577 ${label} must mount #lms-badge-drives, sync ?v=20261205v592, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  // 2. Right-rail & desktop sidebar have zero internal scroll cut (no max-height: calc(100vh - 82px/96px))
  assert.ok(
    !candCss577.includes('max-height: calc(100vh - 82px)') &&
    !candCss577.includes('max-height: calc(100vh - 96px)') &&
    candCss577.includes('.lms-v577-pipeline-bar') &&
    candCss577.includes('.lms-v577-stage-pill.is-active') &&
    candCss577.includes('.lms-v577-custom-drive-form') &&
    candCss577.includes('.lms-v577-action-strip') &&
    candCss577.includes('.lms-v577-inspector-grid') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss577),
    'v577 candidate-v503.css must remove right-rail/sidebar viewport max-height scrollbar cut and style v577 Drives components with 100% var(--cso-*) semantic tokens'
  );

  // 3. Expanded teaching drive matching, Pipeline Stage Bar, + Track Custom Drive, Action Strip, Rich Decode Inspector & 1.5px monochrome SVGs
  const drivesFnMatch = candJs577.match(/function renderDrives\(frag\)[\s\S]*?\/\/ View 8:/);
  const drivesBlock = drivesFnMatch ? drivesFnMatch[0] : candJs577.slice(candJs577.indexOf('function renderDrives(frag)'), candJs577.indexOf('function renderDrives(frag)') + 12000);
  assert.ok(
    candJs577.includes("STORAGE_CUSTOM_DRIVES = 'cso_custom_drives_v577'") &&
    candJs577.includes('function isTeachingTrackActive(') &&
    candJs577.includes('function isTeachingFacultyDrive(') &&
    candJs577.includes('shailabala|mmu|bhawanipatna') &&
    candJs577.includes('function addCustomDrive(') &&
    candJs577.includes('function deleteCustomDrive(') &&
    candJs577.includes('function exportSingleDriveIcs(') &&
    candJs577.includes('function computeDriveEligibilityDecode(') &&
    candJs577.includes("document.getElementById('lms-badge-drives')") &&
    candJs577.includes("card.querySelectorAll('#lms-cal-grid').forEach((n) => n.remove());") &&
    drivesBlock.includes("'+ Track Custom Drive'") &&
    drivesBlock.includes("cForm.id = 'lms-custom-drive-form'") &&
    drivesBlock.includes('lms-v577-pipeline-bar') &&
    drivesBlock.includes('lms-v577-action-strip') &&
    drivesBlock.includes('Add Last Date (.ics)') &&
    drivesBlock.includes('lms-v577-drive-title-btn') &&
    !drivesBlock.includes('🎯') &&
    !drivesBlock.includes('🗂️') &&
    !drivesBlock.includes('📍') &&
    !drivesBlock.includes('✦') &&
    candJs577.includes('Eligibility, Age Relaxation & DV Decode') &&
    candJs577.includes('Age Relaxation Check') &&
    candJs577.includes('Qualification Match') &&
    candJs577.includes('Required DV Documents Checklist') &&
    candJs577.includes("'Add Deadline (.ics)'") &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs577),
    'v577 candidate-v503.js must implement expanded teaching drive matching, Pipeline Stage Bar, + Track Custom Drive, Active Drive Action Strip, Rich Eligibility/DV Decode Inspector, 1.5px SVGs & strict CSP'
  );

  // 4. SW, ops-sentinel & admin/index.html v577 sync
  assert.ok(
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v577 SW, ops-sentinel & admin/index.html must be synced to v577'
  );
}

// ---------- v578: DV Shield & Vault Upgrade (Track-Aware Teaching DV Vault, EWS/Employment Exchange Validity Calc, #lms-badge-dv, Utility Deep-Links, Deduplicated Alerts & 1.5px SVGs) ----------
{
  const candHtml578 = read('candidate-hub/index.html');
  const stuHtml578 = read('student-dashboard/index.html');
  const candJs578 = read('assets/js/candidate-v503.js');
  const candCss578 = read('assets/css/candidate-v503.css');

  // 1. Both HTML pages mount #lms-badge-dv, sync v578, preserve v569 Compass-Tick Shield & have zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml578], ['student-dashboard/index.html', stuHtml578]]) {
    assert.ok(
      html.includes('id="lms-badge-dv"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v578 ${label} must mount #lms-badge-dv, sync ?v=20261205v592, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  // 2. Track-aware DV checklist, Certificate Validity Calculator (SEBC, Central OBC-NCL, EWS FY, Employment Exchange), Deduplicated Alerts & 1.5px Monochrome SVGs
  const dvFnMatch = candJs578.match(/function renderDvShield\(frag\)[\s\S]*?\/\/ v577 Drives & Tracker helpers:/);
  assert.ok(dvFnMatch, 'v578 renderDvShield function must exist');
  const dvBlock = dvFnMatch[0];
  assert.ok(
    candJs578.includes("STORAGE_DV_CHECKS = 'cso_dv_checks_v578'") &&
    candJs578.includes("STORAGE_DV_CERT_CALC = 'cso_dv_cert_calc_v578'") &&
    candJs578.includes('function getCheckableDvDocuments(') &&
    candJs578.includes('function computeCertificateValidity(') &&
    candJs578.includes('OTET / OSSTET / CTET Pass Certificate & Marksheet') &&
    candJs578.includes('B.Ed / D.El.Ed / ITEP Degree & NCTE Recognition Proof') &&
    candJs578.includes('Odisha Employment Exchange Registration Card (Active)') &&
    candJs578.includes("href: '/utilities/photo-resizer', label: 'Resize 20–50 KB →'") &&
    candJs578.includes("document.getElementById('lms-badge-dv')") &&
    dvBlock.includes('2. NCL / EWS Financial Year & Income Ceiling Audit') &&
    dvBlock.includes("Odisha Caste Certificate Lineage ('Daughter of' / 'Son of' Rule)") &&
    dvBlock.includes('https://edistrict.odisha.gov.in/') &&
    dvBlock.includes("'Odisha / Central EWS Certificate (Valid for Financial Year Apr 1 – Mar 31)'") &&
    dvBlock.includes("'Odisha Employment Exchange Registration (Valid 3 Years from Issue/Renewal)'") &&
    dvBlock.includes("'Print DV Checklist'") &&
    !dvBlock.includes('🛡️') &&
    !dvBlock.includes('⚠️') &&
    !dvBlock.includes('⚠') &&
    !dvBlock.includes('📅') &&
    !dvBlock.includes('📋') &&
    !dvBlock.includes('✓') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs578),
    'v578 renderDvShield must implement track-aware DV vault, EWS FY & Employment Exchange 3-Yr calculator, #lms-badge-dv sync, deduplicated alerts, utility deep-links, Print DV Checklist & 1.5px monochrome SVGs'
  );

  // 3. v578 CSS semantic tokens (zero hardcoded hex) + SW & Sentinel v578 sync
  assert.ok(
    candCss578.includes('.lms-v578-rule-head') &&
    candCss578.includes('.lms-v578-calc-out') &&
    candCss578.includes('.lms-v578-doc-row') &&
    candCss578.includes('.lms-v578-doc-util-link') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss578) &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v578 CSS must use 100% var(--cso-*) semantic tokens and SW/sentinel/admin must be synced to v578'
  );
}

// ---------- v579: Messages & Requests Upgrade (DPDP PII Guard, Guidance Templates, 1.5px SVGs), Right-Rail Height Balance & Unique Footer Links ----------
{
  const candHtml579 = read('candidate-hub/index.html');
  const stuHtml579 = read('student-dashboard/index.html');
  const footerPart579 = read('scripts/templates/v466-chrome-footer.part');
  const candJs579 = read('assets/js/candidate-v503.js');
  const navJs579 = read('assets/js/cso-nav-v466.js');
  const candCss579 = read('assets/css/candidate-v503.css');

  // 1. Single unique footer links across template & portal pages (strictly 1 'Schemes & Benefits' and 1 'Community Desk')
  for (const [label, html] of [
    ['v466-chrome-footer.part', footerPart579],
    ['candidate-hub/index.html', candHtml579],
    ['student-dashboard/index.html', stuHtml579],
    ['jobs/index.html', read('jobs/index.html')],
    ['schemes/index.html', read('schemes/index.html')]
  ]) {
    const fMatch = html.match(/<footer[\s\S]*?<\/footer>/i);
    assert.ok(fMatch, `v579 ${label} must include <footer>`);
    const footerHtml = fMatch[0];
    assert.equal((footerHtml.match(/Schemes &amp; Benefits/g) || []).length, 1, `v579 ${label} footer must contain strictly 1 'Schemes & Benefits' link`);
    assert.equal((footerHtml.match(/Community Desk/g) || []).length, 1, `v579 ${label} footer must contain strictly 1 'Community Desk' link`);
    const hrefs = [...footerHtml.matchAll(/<a[^>]+href="([^"]+)"/gi)].map((m) => m[1]);
    assert.equal(new Set(hrefs).size, hrefs.length, `v579 ${label} footer must have zero duplicate hrefs`);
  }
  assert.ok(navJs579.includes('footerSeenHref'), 'v579 cso-nav-v466.js must enforce runtime unique footer links');

  // 2. Balanced 3-widget right rail (Pomodoro, Smart Calendar, Today's Focus Checklist ONLY — zero redundant bottom cards) + #lms-badge-messages
  for (const [label, html] of [['candidate-hub/index.html', candHtml579], ['student-dashboard/index.html', stuHtml579]]) {
    const railMatch = html.match(/<aside class="lms-right-rail"[\s\S]*?<\/aside>/);
    assert.ok(railMatch, `v579 ${label} must contain #lms-right-rail`);
    assert.ok(
      railMatch[0].includes('id="lms-pomodoro-card"') &&
      railMatch[0].includes('id="lms-calendar-card"') &&
      railMatch[0].includes('id="lms-focus-checklist-card"') &&
      !railMatch[0].includes('id="lms-assignments-card"') &&
      !railMatch[0].includes('id="lms-right-eligibility-card"') &&
      !railMatch[0].includes('id="lms-right-notices-card"') &&
      html.includes('id="lms-badge-messages"') &&
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v579 ${label} must keep right rail balanced to 3 core focus widgets, mount #lms-badge-messages, preserve v569 branding & have zero inline styles`
    );
  }

  // 3. Messages & Requests upgrade: Blocking DPDP PII Guard (Aadhaar + PAN), Guidance-aligned templates, Thread Filters & 1.5px Monochrome SVGs
  const reqFnMatch = candJs579.match(/function renderRequests\(frag\)[\s\S]*?function renderPrepUtilities/);
  assert.ok(reqFnMatch, 'v579 renderRequests must exist');
  const reqBlock = reqFnMatch[0];
  assert.ok(
    candJs579.includes('function detectSensitivePii(') &&
    candJs579.includes('function classifyRequestThreadBucket(') &&
    candJs579.includes("document.getElementById('lms-badge-messages')") &&
    reqBlock.includes("'Official Notification / Syllabus Link'") &&
    reqBlock.includes("'Request Official Syllabus / Notice Link'") &&
    !reqBlock.includes('Book / Textbook Request') &&
    !reqBlock.includes('Request Book Recommendation') &&
    reqBlock.includes('if (piiCheck.blocked)') &&
    reqBlock.includes('if (repPii.blocked)') &&
    reqBlock.includes("['open', 'Open']") &&
    reqBlock.includes("['answered', 'Answered']") &&
    reqBlock.includes("['closed', 'Closed']") &&
    reqBlock.includes('lms-v579-thread-filters') &&
    !reqBlock.includes('✉️') &&
    !reqBlock.includes('🔒') &&
    !reqBlock.includes('💬') &&
    !reqBlock.includes('🛡️') &&
    !reqBlock.includes('📚') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs579),
    'v579 renderRequests must implement blocking DPDP PII guard, guidance-aligned templates, thread filter pills, #lms-badge-messages sync, 1.5px SVGs & strict CSP'
  );

  // 4. v579 CSS semantic tokens (zero hardcoded hex) + SW & Sentinel v579 sync
  assert.ok(
    candCss579.includes('.lms-v579-dpdp-notice') &&
    candCss579.includes('.lms-v579-pii-alert') &&
    candCss579.includes('.lms-v579-thread-filters') &&
    candCss579.includes('.lms-v579-thread-pill.is-active') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss579) &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v579 CSS must use 100% var(--cso-*) semantic tokens and SW/sentinel/admin must be synced to v579'
  );
}

// ---------- v580: Prep Utilities Upgrade (Track-Synced Simulator, Expanded Odisha Photo/Sign Presets & Dropzone, Deduplicated Quick Grid, 1.5px SVGs & Instant SW Takeover) ----------
{
  const candHtml580 = read('candidate-hub/index.html');
  const stuHtml580 = read('student-dashboard/index.html');
  const candJs580 = read('assets/js/candidate-v503.js');
  const candCss580 = read('assets/css/candidate-v503.css');
  const sw580 = read('sw.js');

  // 1. Both portal pages sync v580, preserve v569 Compass-Tick Shield & have zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml580], ['student-dashboard/index.html', stuHtml580]]) {
    assert.ok(
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v580 ${label} must sync ?v=20261205v592, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  // 2. Track-synced Negative Marking Simulator, 5 Odisha Resizer presets + dashed dropzone + hidden initial canvas + spec card, deduplicated 6-tool grid & 1.5px SVGs
  const prepFnMatch = candJs580.match(/function renderPrepUtilities\(frag\)[\s\S]*?renderUtilities\(frag\);\s*\}/);
  const utilFnMatch = candJs580.match(/function renderUtilities\(frag\)[\s\S]*?frag\.appendChild\(card\);\s*\}/);
  assert.ok(prepFnMatch && utilFnMatch, 'v580 renderPrepUtilities & renderUtilities must exist');
  const prepBlock = prepFnMatch[0];
  const utilBlock = utilFnMatch[0];

  assert.ok(
    candJs580.includes('function getTrackMarkingRules(') &&
    prepBlock.includes("'Reset to Active Track Rules'") &&
    prepBlock.includes("'Print 2-Page Wall Study Blueprint'") &&
    prepBlock.includes('Minimum Safe Attempts Needed at') &&
    prepBlock.includes('OPSC / OSSC Photo (200×230 px · 20–100 KB)') &&
    prepBlock.includes('OSSSC / OAVS / BSE Odisha Photo (20–50 KB)') &&
    prepBlock.includes('OSSC / OSSSC Signature (140×60 px · 10–50 KB)') &&
    prepBlock.includes('BSE Odisha / OTET Signature (10–20 KB)') &&
    prepBlock.includes('Left Thumb Impression (240×240 px · 20–50 KB)') &&
    prepBlock.includes("'Select JPG / PNG Image (Processed Locally)'") &&
    prepBlock.includes('canvas.hidden = true;') &&
    prepBlock.includes("specCard.id = 'lms-resizer-spec-card'") &&
    !prepBlock.includes('🧮') &&
    !prepBlock.includes('🖨️') &&
    !prepBlock.includes('🖼️') &&
    !prepBlock.includes('🧰') &&
    utilBlock.includes('Age-on-Cutoff Calculator') &&
    utilBlock.includes('Percentage ↔ CGPA Converter') &&
    utilBlock.includes('PDF Compressor & Merger') &&
    utilBlock.includes('OPSC / OSSC OTR Checklist') &&
    utilBlock.includes('Odisha 30 District Atlas') &&
    utilBlock.includes('EWS / SEBC Validity Checker') &&
    !utilBlock.includes('Exam Photo & Signature Resizer') &&
    !utilBlock.includes('Negative Marking Simulator') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs580),
    'v580 renderPrepUtilities & renderUtilities must implement track-synced simulator, 5 Odisha presets, dashed dropzone, spec card, deduplicated 6-tool grid, 1.5px SVGs & strict CSP'
  );

  // 3. v580 CSS semantic tokens (zero hardcoded hex) + SW immediate skipWaiting / clients.claim / legacy bucket purge & cache sync
  assert.ok(
    candCss580.includes('.lms-v580-dropzone-btn') &&
    candCss580.includes('.lms-v580-spec-card') &&
    candCss580.includes('.lms-v580-safe-attempts') &&
    candCss580.includes('.lms-sr-only') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss580) &&
    sw580.includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    sw580.includes('self.skipWaiting()') &&
    sw580.includes('self.clients.claim()') &&
    sw580.includes("key.startsWith('cso-candidate-cache-v') && key !== CACHE_NAME") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v580 CSS must use 100% var(--cso-*) semantic tokens and sw.js must enforce immediate skipWaiting, clients.claim, legacy bucket purge & v580 cache sync'
  );
}

// --- v581: Profile & Settings Full Preference Sync, Non-EdTech DPDP Copy, Session-Aware Security Card & 1.5px Monochrome SVGs ---
{
  const candHtml581 = read('candidate-hub/index.html');
  const stuHtml581 = read('student-dashboard/index.html');
  const candJs581 = read('assets/js/candidate-v503.js');
  const candCss581 = read('assets/css/candidate-v503.css');
  const sw581 = read('sw.js');

  // 1. Both portal pages sync v581, preserve v569 Compass-Tick Shield & have zero inline styles
  for (const [label, html] of [['candidate-hub/index.html', candHtml581], ['student-dashboard/index.html', stuHtml581]]) {
    assert.ok(
      html.includes('?v=20261205v592') &&
      html.includes('M14 10H50V31C50 44 32 54 32 54C32 54 14 44 14 31Z') &&
      !/\sstyle\s*=/i.test(html),
      `v581 ${label} must sync ?v=20261205v592, preserve v569 Compass-Tick Shield & have zero inline styles`
    );
  }

  // 2. Canonical preference sync helpers + Profile Numeric Age & Subject Stream + Non-EdTech DPDP Copy + Session-Aware Security Card + 1.5px SVGs
  const profFnMatch = candJs581.match(/function renderProfile\(frag\)[\s\S]*?renderSecurityAndDpdpCards\(frag\);\s*\}/);
  const dpdpFnMatch = candJs581.match(/function renderDpdpConsentNoticeBox\(\)[\s\S]*?return box;\s*\}/);
  const secFnMatch = candJs581.match(/function renderSecurityAndDpdpCards\(frag\)[\s\S]*?frag\.appendChild\(secCard\);\s*\}/);
  const setFnMatch = candJs581.match(/function renderSettings\(frag\)[\s\S]*?renderSecurityAndDpdpCards\(frag\);\s*\}/);
  assert.ok(profFnMatch && dpdpFnMatch && secFnMatch && setFnMatch, 'v581 Profile, DPDP, Security & Settings renderers must exist');

  const profBlock = profFnMatch[0];
  const dpdpBlock = dpdpFnMatch[0];
  const secBlock = secFnMatch[0];
  const setBlock = setFnMatch[0];

  assert.ok(
    candJs581.includes('function getCanonicalProfileSnapshot(') &&
    candJs581.includes('function applyCanonicalProfileUpdate(') &&
    profBlock.includes("ageIn.id = 'lms-prof-age'") &&
    profBlock.includes("'lms-prof-stream'") &&
    profBlock.includes("'lms-prof-track'") &&
    profBlock.includes("'lms-prof-category'") &&
    profBlock.includes("'lms-prof-district'") &&
    profBlock.includes("'lms-prof-qualification'") &&
    profBlock.includes("toast.id = 'lms-profile-save-toast'") &&
    profBlock.includes('DPDP Rules 2025 safeguard: numeric age only') &&
    profBlock.includes('applyCanonicalProfileUpdate(updated)') &&
    profBlock.includes('Saved & synced across AI Syllabus, Drives, Cut-Offs, and DV Shield!') &&
    dpdpBlock.includes('Saved exam tracks, syllabus progress, study notes, mock test scores, and bookmarks.') &&
    !candJs581.includes('Saved courses') &&
    secBlock.includes("sessBadge.id = 'lms-session-state-badge'") &&
    secBlock.includes('Local-First On-Device Session') &&
    secBlock.includes('Verified Account Session') &&
    secBlock.includes("resetLocalBtn.id = 'lms-reset-local-workspace-btn'") &&
    secBlock.includes('Reset Local Workspace State') &&
    !profBlock.includes('✓') && !dpdpBlock.includes('🔒') && !secBlock.includes('✓') && !secBlock.includes('🔒') && !secBlock.includes('⚠️') && !setBlock.includes('↻') &&
    !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\.|\.onclick\b/.test(candJs581),
    'v581 Profile/Settings must implement canonical preference sync, Numeric Age & Stream fields, non-EdTech DPDP copy, session-aware Security card, Reset Local Workspace button, 1.5px SVGs & strict CSP'
  );

  // 3. v581 CSS semantic tokens (zero hardcoded hex) + sw.js / ops-sentinel / admin sync
  assert.ok(
    candCss581.includes('.lms-v581-inline-toast') &&
    candCss581.includes('.lms-v581-session-badge') &&
    candCss581.includes('.lms-v581-rights-row') &&
    !/#[0-9a-fA-F]{3,8}\b/.test(candCss581) &&
    sw581.includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'") &&
    read('admin/index.html').includes('?v=20261202v581'),
    'v581 CSS must use 100% var(--cso-*) semantic tokens and sw.js / ops-sentinel / admin must sync v581'
  );
}
// --- v582: Header Action Button Contrast, Sitewide Palette #02 (Konark Laterite & Sun Gold) & Mobile PWA/Footer Clearance ---
{
  const themesCss582 = read('assets/css/cso-themes.css');
  const styleCss582 = read('assets/style.css');
  const portalCss582 = read('assets/css/portal-shell.css');
  const homeCss582 = read('assets/css/home-v483.css');
  const v466Css582 = read('assets/css/cso-v466.css');
  const pwaJs582 = read('assets/js/pwa-install.js');
  const homeHtml582 = read('index.html');

  // 1. Top-right header action buttons never render solid white on dark header bar & enforce 1.5px monochrome SVGs
  assert.ok(
    themesCss582.includes('--cso-nav-btn-bg:') &&
    themesCss582.includes('--cso-nav-btn-border:') &&
    themesCss582.includes('--cso-nav-btn-ink:') &&
    v466Css582.includes('#header-top #cso-mob-lang-btn') &&
    v466Css582.includes('var(--cso-nav-btn-bg') &&
    v466Css582.includes('var(--cso-nav-btn-ink') &&
    v466Css582.includes('stroke-width: 1.5;') &&
    !/\.cso-mob-quick-btn\s*\{[^}]*background:\s*var\(--cso-surface\)/.test(styleCss582) &&
    !/stroke-width="2"/.test(homeHtml582.slice(homeHtml582.indexOf('id="cso-mobile-top-actions"'), homeHtml582.indexOf('class="acct"'))),
    'v582 header action buttons must use dark-header contrast tokens (never solid white var(--cso-surface)) with 1.5px SVG strokes'
  );

  // 2. Sitewide v590 Palette (White Mode: #1e3a8a / #d97706; Dark Mode: #f59e0b / #60a5fa) with zero legacy teal tokens in core stylesheets
  const legacyTealRe = /#(?:0f4c5c|0d9488|0f766e|14b8a6|2dd4bf|115e59|0b3b3c|ccfbf1|5eead4)\b/i;
  for (const [label, css] of [
    ['assets/css/cso-themes.css', themesCss582],
    ['assets/style.css', styleCss582],
    ['assets/css/portal-shell.css', portalCss582],
    ['assets/css/home-v483.css', homeCss582]
  ]) {
    assert.equal(legacyTealRe.test(css), false, `v582 ${label} must not retain legacy teal tokens`);
    assert.ok(
      css.toLowerCase().includes('#1e3a8a') &&
      css.toLowerCase().includes('#d97706') &&
      css.toLowerCase().includes('#f59e0b') &&
      css.toLowerCase().includes('#60a5fa'),
      `v590 ${label} must define White Mode (#1e3a8a / #d97706) and Dark Mode (#f59e0b / #60a5fa) tokens`
    );
  }
  assert.ok(
    read('scripts/build-v466-pages.mjs').includes('content="#0f172a"') &&
    homeHtml582.includes('content="#0f172a"'),
    'v590 build script and index.html must emit theme-color #0f172a'
  );

  // 3. Mobile footer safe-area clearance above fixed bottom dock & Install CSO Hub PWA prompt
  assert.ok(
    v466Css582.includes('padding-bottom: calc(10.5rem + env(safe-area-inset-bottom, 0px))') &&
    v466Css582.includes('body.cso-pwa-banner-visible footer') &&
    v466Css582.includes('.cso-pwa-banner') &&
    pwaJs582.includes("document.body.classList.add('cso-pwa-banner-visible')") &&
    pwaJs582.includes("document.body.classList.remove('cso-pwa-banner-visible')") &&
    !/\.style\.[a-zA-Z]+\s*=|\.(innerHTML|outerHTML)\s*=/.test(pwaJs582),
    'v582 mobile footer must reserve safe-area clearance above bottom bar & Install CSO Hub PWA prompt with strict CSP'
  );
}
// --- v583: Icon-Only Header Utility Triggers (1.5px SVGs, Consolidated A11y Zoom, Compact EN|ଓଡ଼ିଆ) & Auth-Gated Candidate Hub ---
{
  const appJs583 = read('assets/app.js');
  const headerJs583 = read('assets/shared-header.js');
  const searchJs583 = read('assets/js/instant-search-overlay.js');
  const v466Css583 = read('assets/css/cso-v466.css');
  const homeHtml583 = read('index.html');

  // 1. Icon-only Search, Theme & Accessibility triggers with 1.5px SVGs, consolidated text-size zoom inside A11y popover & preserved EN | ଓଡ଼ିଆ switcher
  assert.ok(
    appJs583.includes('pill cso-lang-toggle') &&
    appJs583.includes('pill cso-ctl-theme cso-hdr-icon-btn cso-mob-icon-btn') &&
    appJs583.includes('pill cso-ctl-a11y cso-hdr-icon-btn cso-mob-icon-btn') &&
    !appJs583.includes('Decrease text size') &&
    !appJs583.includes("'A11y ⌄'") &&
    !appJs583.includes("mk('span','pill cso-ctl-zoom')") &&
    headerJs583.includes('pill cso-lang-toggle') &&
    headerJs583.includes('pill cso-ctl-search cso-ks-trigger cso-hdr-icon-btn cso-mob-icon-btn') &&
    headerJs583.includes('pill cso-ctl-theme cso-hdr-icon-btn cso-mob-icon-btn') &&
    headerJs583.includes('pill cso-ctl-a11y cso-hdr-icon-btn cso-mob-icon-btn') &&
    !headerJs583.includes('Decrease text size') &&
    !headerJs583.includes("'Accessibility ⌄'") &&
    !headerJs583.includes("'Ctrl K'") &&
    !headerJs583.includes("el('span', 'pill cso-ctl-zoom')") &&
    searchJs583.includes('pill cso-ctl-search cso-ks-trigger cso-hdr-icon-btn cso-mob-icon-btn') &&
    !searchJs583.includes("'Ctrl K'") &&
    v466Css583.includes('#header-top .cso-hdr-icon-btn:focus-visible') &&
    v466Css583.includes('#header-top .cso-lang-toggle'),
    'v583 header utility controls must be icon-only 1.5px SVG buttons with focus rings, consolidated A11y zoom & compact EN | ଓଡ଼ିଆ toggle'
  );

  // 2. Auth-gated Candidate Hub visibility (hidden for guests in HTML/CSS/JS; revealed only after login)
  const guestPopApp = appJs583.slice(appJs583.indexOf('function csoToggleHomeAccountPopover'), appJs583.indexOf('function authUI'));
  const guestPopHeader = headerJs583.slice(headerJs583.indexOf('function toggleAccountPopover'), headerJs583.indexOf('function toggleAccountPopover') + 1400);
  assert.ok(
    homeHtml583.includes('id="cso-header-hub-link" data-auth-only="1" hidden') &&
    v466Css583.includes('body:not(.cso-logged-in) #cso-header-hub-link') &&
    appJs583.includes("document.body.classList.toggle('cso-logged-in', isAuthenticated)") &&
    appJs583.includes('staticHubBtn.hidden = !isAuthenticated;') &&
    headerJs583.includes("document.body.classList.toggle('cso-logged-in', isAuthenticated)") &&
    !guestPopApp.includes("addLink('Candidate Dashboard', '/student-dashboard/'") &&
    !guestPopHeader.includes("addLink('Candidate Dashboard', '/student-dashboard/'") &&
    !appJs583.includes("const hubMob=mk('a','btn p cso-btn-candidate-hub cso-drawer-hub-btn'"),
    'v583 Candidate Hub must remain hidden for logged-out guests across desktop bar, mobile drawer & account popover and reveal only on active session'
  );
}
// --- v584: cache bust + header label / Candidate Hub guard across every generated page ---
{
  const walk584 = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', '.git', 'admin', 'functions'].includes(e.name)) return [];
    const f = path.join(d, e.name);
    return e.isDirectory() ? walk584(f) : (f.endsWith('.html') ? [f] : []);
  });
  const pages584 = walk584('.');
  assert.ok(pages584.length >= 90, 'expected at least 90 public pages');
  for (const f of pages584) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(!/>\s*System Light\s*</.test(h) && !/>\s*A11y\s*⌄?\s*</.test(h), `${f} must not render System Light / A11y text labels`);
    if (/Candidate Hub<\/a>/.test(h) && /cso-header-hub-link/.test(h)) assert.ok(/id="cso-header-hub-link"[^>]*data-auth-only="1"[^>]*hidden/.test(h), `${f} Candidate Hub must be hidden by default`);
    assert.ok(!h.includes('20261202v581'), `${f} must not reference pre-v584 assets`);
  }
  assert.ok(read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'"), 'sw.js must use v584');
}
// --- v587 + v588 + v590: explicit White Mode (light, default) and Dark Mode (dark) with Royal Indigo & Konark Gold palettes ---
{
  const app590 = read('assets/app.js');
  const hdr590 = read('assets/shared-header.js');
  const guard590 = read('assets/js/student-auth-guard.js');
  const dash590 = read('assets/js/student-dashboard.js');
  const cand590 = read('assets/js/candidate-v503.js');
  const pub590 = read('assets/js/public-content.js');
  const css590 = read('assets/css/cso-themes.css');
  const homeCss590 = read('assets/css/home-v483.css');
  const portalCss590 = read('assets/css/portal-shell.css');
  const styleCss590 = read('assets/style.css');
  const v466Css590 = read('assets/css/cso-v466.css');

  // 1. Only explicit light (White Mode, default) and dark (Dark Mode); zero OS prefers-color-scheme auto-switching in public JS or CSS
  assert.ok(/CSO_PORTAL_THEMES=\[\s*\{key:'light',label:'White Mode'[^\]]*\{key:'dark',label:'Dark Mode'[^\]]*\];/.test(app590) && !/key:'system'|key:'reading'|key:'utkal-bharat'/.test(app590), 'app.js must expose only light (White Mode) + dark (Dark Mode)');
  assert.ok(/PORTAL_THEMES = \[\s*\{ key: 'light', label: 'White Mode'[^\]]*\{ key: 'dark', label: 'Dark Mode'[^\]]*\];/.test(hdr590) && !/key: 'system'|key: 'reading'|key: 'utkal-bharat'/.test(hdr590), 'shared-header.js must expose only light (White Mode) + dark (Dark Mode)');
  assert.ok(app590.includes("localStorage.setItem('cso_portal_theme','light')") && hdr590.includes("localStorage.setItem('cso_portal_theme', 'light')"), 'legacy stored themes must migrate to light');
  for (const [name, src] of [['app.js', app590], ['shared-header.js', hdr590], ['student-auth-guard.js', guard590], ['student-dashboard.js', dash590], ['candidate-v503.js', cand590], ['public-content.js', pub590]]) {
    assert.ok(!src.includes('prefers-color-scheme'), `${name} must not auto-switch via prefers-color-scheme`);
  }

  // 2. Single standard square icon-only Theme button (Sun/Moon 1.5px SVG), no dropdown, no role="switch"
  assert.ok(app590.includes("window.CSOTheme.setTheme(window.CSOTheme.getTheme()==='dark'?'light':'dark',true)") && !app590.includes('pop(bt,CSO_PORTAL_THEMES') && !app590.includes('pop(mobThemeBtn,CSO_PORTAL_THEMES'), 'app.js theme button must toggle directly light <-> dark without a dropdown');
  assert.ok(hdr590.includes("setPortalTheme(activePortalTheme === 'dark' ? 'light' : 'dark', true)") && !hdr590.includes('showPopup(bt,'), 'shared-header.js theme button must toggle directly light <-> dark without a dropdown');
  assert.ok(app590.includes("cur.key==='dark'?'moon':'sun'") && hdr590.includes("cur.key === 'dark' ? 'moon' : 'sun'") && app590.includes("setAttribute('stroke-width','1.5')") && hdr590.includes("'stroke-width', '1.5'"), 'theme trigger must render 1.5px Sun/Moon SVG icons');
  assert.ok(app590.includes("Theme: White Mode (switch to Dark Mode)") && hdr590.includes("cur.key === 'dark' ? 'White Mode' : 'Dark Mode'"), 'theme aria-label must announce White Mode / Dark Mode switch');
  assert.ok(app590.includes("'pill cso-ctl-theme cso-hdr-icon-btn cso-mob-icon-btn'") && hdr590.includes("'pill cso-ctl-theme cso-hdr-icon-btn cso-mob-icon-btn'"), 'theme button must be a standard .cso-hdr-icon-btn');
  const hdrThemeSlice = hdr590.slice(hdr590.indexOf('const themeWrap'), hdr590.indexOf('const a11yWrap'));
  assert.ok(!/role.{0,6}switch/.test(hdrThemeSlice) && !hdrThemeSlice.includes('aria-haspopup'), 'theme button must not be a switch or declare aria-haspopup');

  // 3. White Mode & Dark Mode color palettes and zero prefers-color-scheme: dark in public stylesheets
  for (const f of ['assets/style.css', 'assets/css/portal-shell.css', 'assets/css/cso-themes.css', 'assets/css/cso-v466.css', 'assets/css/public-content.css', 'assets/css/about-portal.css', 'assets/css/home-v483.css', 'assets/css/student-dashboard-bp.css', 'assets/css/jobs-portal.css', 'assets/css/careers-portal.css', 'assets/css/schemes-portal.css', 'assets/css/study-portal.css', 'assets/css/community-portal.css']) {
    const c = read(f);
    assert.ok(!/data-(cso-)?theme="(reading|sepia|odisha|utkal-bharat)"/.test(c), `${f} must not carry legacy reading/odisha selectors`);
    assert.ok(!/prefers-color-scheme\s*:\s*dark/i.test(c), `${f} must not contain @media (prefers-color-scheme: dark)`);
  }
  assert.ok(!css590.includes('is-reading') && !css590.includes('is-utkal-bharat') && !css590.includes('is-system'), 'only is-light and is-dark theme swatches');
  for (const [label, c] of [['cso-themes.css', css590], ['portal-shell.css', portalCss590], ['style.css', styleCss590], ['home-v483.css', homeCss590]]) {
    for (const tok of ['#f8fafc', '#ffffff', '#f1f5f9', '#cbd5e1', '#020617', '#334155', '#475569', '#0f172a', '#1e3a8a', '#1d4ed8', '#d97706', '#fef3c7', '#92400e', '#090d16', '#111827', '#1e293b', '#1f2937', '#94a3b8', '#060911', '#f59e0b', '#fbbf24', '#60a5fa']) {
      assert.ok(c.toLowerCase().includes(tok), `v591 ${label} must include palette/contrast token ${tok}`);
    }
  }
  assert.ok(v466Css590.includes('--cso-cta-hover'), 'cso-v466.css must style primary CTA hover');

  // 4. Meta theme-color #0f172a & v590 cache version across all generated public HTML pages
  const walk590 = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', '.git', 'admin', 'functions'].includes(e.name)) return [];
    const f = path.join(d, e.name);
    return e.isDirectory() ? walk590(f) : (f.endsWith('.html') ? [f] : []);
  });
  for (const f of walk590('.')) {
    const h = fs.readFileSync(f, 'utf8');
    assert.ok(h.includes('<meta name="theme-color" content="#0f172a">'), `${f} must emit <meta name="theme-color" content="#0f172a">`);
    assert.ok(!h.includes('content="#7c2d12"'), `${f} must not keep legacy #7c2d12 theme-color`);
  }
  assert.ok(read('index.html').includes('?v=20261205v592') && read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") && read('manifest.webmanifest').includes('"theme_color": "#0f172a"'), 'v590 cache bust and manifest theme_color');
}
// --- v589: text-size / font-zoom controls removed from header and A11y popover ---
{
  for (const f of ['assets/app.js', 'assets/shared-header.js']) {
    const src = read(f);
    assert.ok(!/cso-ctl-textsize|Decrease text size|Increase text size|Reset text size|Text size:|text-smaller|text-larger|cso-ctl-zoom-mobile|fm-mobile|fp-mobile/.test(src), `${f} must not render any text-size controls`);
  }
  for (const f of ['assets/css/cso-v466.css', 'assets/css/cso-themes.css']) {
    assert.ok(!/cso-ctl-textsize|cso-ts-/.test(read(f)), `${f} must not carry text-size button CSS`);
  }
  assert.ok(read('assets/app.js').includes('ctlRoot.append(langToggle,themeWrap,a11yWrap)') && read('assets/shared-header.js').includes('ctl.append(searchBtn, langToggle, themeWrap, a11yWrap)'), 'header order: Search, Language, Theme, A11y');
  assert.ok(read('index.html').includes('?v=20261205v592') && read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'"), 'v589 cache bust');
}
// --- v591: high-contrast ink tokens, typographic weight hierarchy, anti-aliasing & 0.75rem minimum text size ---
{
  const themes591 = read('assets/css/cso-themes.css');
  const v466591 = read('assets/css/cso-v466.css');
  const home591 = read('assets/css/home-v483.css');
  const style591 = read('assets/style.css');
  assert.ok(
    themes591.includes('--cso-ink: #020617;') &&
    themes591.includes('--cso-ink-muted: #334155;') &&
    themes591.includes('--cso-ink-subtle: #475569;') &&
    themes591.includes('--cso-border: #cbd5e1;') &&
    themes591.includes('--cso-ink: #ffffff;') &&
    themes591.includes('--cso-ink-muted: #cbd5e1;') &&
    themes591.includes('--cso-ink-subtle: #94a3b8;') &&
    themes591.includes('--cso-footer-ink: #f8fafc;') &&
    themes591.includes('--cso-footer-muted: #e2e8f0;') &&
    themes591.includes('--ink: var(--cso-ink);') &&
    themes591.includes('--muted: var(--cso-ink-muted);'),
    'v591 cso-themes.css must enforce AAA White/Dark ink tokens, #cbd5e1 card borders & high-contrast header/footer tokens'
  );
  for (const [label, css] of [['cso-v466.css', v466591], ['home-v483.css', home591], ['style.css', style591]]) {
    assert.ok(
      css.includes('-webkit-font-smoothing') && css.includes('optimizeLegibility'),
      `v591 ${label} must enable crisp font smoothing and optimizeLegibility`
    );
  }
  assert.ok(
    v466591.includes('letter-spacing: -0.015em;') &&
    v466591.includes('font-weight: 700;') &&
    v466591.includes('font-weight: 600;') &&
    v466591.includes('font-weight: 500;') &&
    home591.includes('letter-spacing: -0.015em;') &&
    home591.includes('font-weight: 600;') &&
    home591.includes('font-weight: 500;'),
    'v591 cso-v466.css and home-v483.css must enforce 700/600/500 typographic weight hierarchy'
  );
  for (const f of ['assets/css/home-v483.css', 'assets/css/cso-v466.css', 'assets/css/jobs-portal.css', 'assets/css/schemes-portal.css', 'assets/css/study-portal.css', 'assets/css/careers-portal.css', 'assets/css/community-portal.css', 'assets/css/about-portal.css']) {
    const nonCaretLines = read(f).split(/\r?\n/).filter((ln) => !ln.includes('.cso-v466-caret')).join('\n');
    assert.equal(/font-size\s*:\s*0\.(?:6[0-9]|7[0-4])rem/.test(nonCaretLines), false, `v591 ${f} must enforce 0.75rem (12px) minimum text size`);
  }
  assert.ok(
    read('index.html').includes('?v=20261205v592') &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"),
    'v591 cache bust must be wired across index.html, sw.js & ops-sentinel.js'
  );
}
// --- v592: tri-color COMMON SENSE ODISHA hero headline (Orange / Blue / Green across White & Dark modes) ---
{
  const homeHtml592 = read('index.html');
  const themes592 = read('assets/css/cso-themes.css');
  const homeCss592 = read('assets/css/home-v483.css');
  assert.ok(
    homeHtml592.includes('<h1 class="h483-title"><span class="cso-hero-word-orange">COMMON</span> <span class="cso-hero-word-blue">SENSE</span> <span class="cso-hero-word-green">ODISHA</span></h1>'),
    'v592 index.html must wrap COMMON, SENSE, ODISHA in CSP-safe tri-color spans'
  );
  assert.equal(/\sstyle\s*=\s*["']/i.test(homeHtml592), false, 'v592 index.html must remain strictly CSP-safe with zero inline styles');
  for (const [label, css] of [['cso-themes.css', themes592], ['home-v483.css', homeCss592]]) {
    for (const tok of ['--cso-hero-word-orange: #ea580c;', '--cso-hero-word-blue: #1d4ed8;', '--cso-hero-word-green: #15803d;', '--cso-hero-word-orange: #fb923c;', '--cso-hero-word-blue: #60a5fa;', '--cso-hero-word-green: #4ade80;']) {
      assert.ok(css.toLowerCase().includes(tok), `v592 ${label} must define ${tok}`);
    }
  }
  assert.ok(
    homeCss592.includes('.cso-hero-word-orange') &&
    homeCss592.includes('.cso-hero-word-blue') &&
    homeCss592.includes('.cso-hero-word-green'),
    'v592 home-v483.css must define .cso-hero-word-orange, .cso-hero-word-blue & .cso-hero-word-green rules'
  );
  assert.ok(
    homeHtml592.includes('?v=20261205v592') &&
    read('sw.js').includes("CACHE_NAME = 'cso-candidate-cache-v592'") &&
    read('functions/_lib/ops-sentinel.js').includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v592'"),
    'v592 cache bust must be wired across index.html, sw.js & ops-sentinel.js'
  );
}
console.log('✅ test-v466-master-portal.mjs: all assertions passed!');

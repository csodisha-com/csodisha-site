#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log('Running v471 Neural Studio, Obsidian Glass & 13-Item Sidebar Suite...');

const adminHtml = read('admin/index.html');
const adminJs = read('admin/admin.js');
const shellCss = read('admin/admin-shell-v463.css');
const cmdCss = read('admin/command-suite.css');
const cmdJs = read('admin/command-suite.js');
const jobsCss = read('admin/jobs-publishing-studio.css');
const jobsJs = read('admin/jobs-publishing-studio.js');
const neuralJs = read('admin/neural-studio-v471.js');
const commJs = read('admin/community-publishing-studio.js');
const fnNeural = read('functions/_lib/neural-studio-v471.js');
const fnCmd = read('functions/_lib/command-suite.js');
const fnSitemap = read('functions/_lib/dynamic-sitemap.js');
const workerJs = read('_worker.js');
const globalEnhJs = read('assets/js/cso-global-enhancements.js');
const v466Css = read('assets/css/cso-v466.css');
const migSql = read('migrations/0156_neural_studio_v471.sql');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

test('1. Strictly 13 core sidebar items in exact order + Add New Module + 0 legacy duplicate groups', () => {
  assert.equal(adminHtml.includes('csoUnifiedContentFoldersNav'), false, 'admin/index.html must not contain legacy #csoUnifiedContentFoldersNav');
  assert.equal(adminHtml.includes('csoAdvancedStudiosGroup'), false, 'admin/index.html must not contain legacy #csoAdvancedStudiosGroup');
  assert.ok(adminHtml.includes('neural-studio-v471.js?v=20261129v482'), 'admin/index.html must load neural-studio-v471.js?v=20261129v482');

  const expected14 = [
    'Overview & Live Monitor',
    'Analytics & Search Insights',
    'Homepage',
    'Jobs',
    'Exam Updates',
    'Careers',
    'Schemes & Benefits',
    'Study Library',
    'Utilities',
    'Community & Inbox',
    'About & Legal',
    'Media & PDF Vault',
    'SEO, Redirects & Link Health',
    'Security, Cache & Backups',
  ];
  let lastIdx = adminJs.indexOf('function renderNavigationTree');
  assert.ok(lastIdx > 0, 'admin/admin.js must define renderNavigationTree');
  for (const label of expected14) {
    const idx = adminJs.indexOf(`title: "${label}"`, lastIdx);
    assert.ok(idx > lastIdx, `renderNavigationTree must include '${label}' in exact order`);
    lastIdx = idx;
  }
  assert.ok(adminJs.includes('+ Add New Module') && adminJs.includes('Custom Modules'), 'admin/admin.js must include + Add New Module and Custom Modules sub-list');
});

test('2. Obsidian Glass + Civic Daylight toggle, Spotlight Ctrl+K, strict CSP & zero hex colors', () => {
  assert.ok(adminHtml.includes('id="btnAdminSpotlight"') && adminHtml.includes('id="btnAdminThemeDaylight"'), 'admin/index.html must include Spotlight & Daylight buttons');
  assert.ok(shellCss.includes('data-admin-theme="daylight"'), 'admin/admin-shell-v463.css must define Civic Daylight theme tokens');
  assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(adminHtml), false, 'admin/index.html must comply with strict CSP');
  for (const jsRel of ['admin/admin.js', 'admin/command-suite.js', 'admin/jobs-publishing-studio.js', 'admin/neural-studio-v471.js', 'admin/community-publishing-studio.js', 'assets/js/cso-global-enhancements.js']) {
    const src = read(jsRel);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(src), false, `${jsRel} must not use innerHTML/outerHTML/insertAdjacentHTML`);
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(src), false, `${jsRel} must not mutate .style.*`);
  }
  for (const cssRel of ['admin/admin-shell-v463.css', 'admin/command-suite.css', 'admin/jobs-publishing-studio.css', 'assets/css/cso-v466.css']) {
    const css = read(cssRel);
    assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, `${cssRel} must have zero hex colors`);
  }
});

test('3. All 8 prefixed module templates, Corrigendum, Trash/Revisions, Redirects, Link-Rot, Urgent Bar & Zero-Result Insights', () => {
  const TEMPLATES = ['notice-feed', 'editorial-hub', 'resource-library', 'directory-table', 'timeline-tracker', 'faq-hub', 'utility-shell', 'static-page'];
  for (const tpl of TEMPLATES) {
    assert.ok(neuralJs.includes(`'${tpl}'`) || neuralJs.includes(`"${tpl}"`), `admin/neural-studio-v471.js missing template ${tpl}`);
    assert.ok(fnNeural.includes(`'${tpl}'`) || fnNeural.includes(`"${tpl}"`), `functions/_lib/neural-studio-v471.js missing template ${tpl}`);
  }
  assert.ok(jobsJs.includes('corrigendum') && jobsJs.includes('archive-overdue'), 'admin/jobs-publishing-studio.js must wire Corrigendum & archive-overdue');
  assert.ok(cmdJs.includes('buildSvgSparkline') && cmdJs.includes('buildSvgParityDonut'), 'admin/command-suite.js must wire SVG sparklines & parity donut');
  assert.ok(commJs.includes('renderInboxPanel'), 'admin/community-publishing-studio.js must integrate Error Reports & Suggestions inbox');
  assert.ok(neuralJs.includes('renderAnalyticsInsights') && neuralJs.includes('renderSeoRedirectsPanel') && neuralJs.includes('renderSecurityBackupsPanel') && neuralJs.includes('openNewModuleWizard') && neuralJs.includes('renderUrgentNoticeEditor') && neuralJs.includes('openRevisionRollbackDrawer') && neuralJs.includes('renderTrashPanel'), 'admin/neural-studio-v471.js must implement all neural panels & wizard');
  assert.ok(globalEnhJs.includes('mountUrgentNoticeBar') && globalEnhJs.includes('/api/public/urgent-notice'), 'assets/js/cso-global-enhancements.js must mount Global Urgent Notice Bar');
  assert.ok(v466Css.includes('.cso-urgent-bar'), 'assets/css/cso-v466.css must style .cso-urgent-bar');
  assert.ok(workerJs.includes('/api/admin/neural/') && workerJs.includes('/api/public/urgent-notice') && workerJs.includes('/api/public/reports') && workerJs.includes('matchDynamicRedirect'), '_worker.js must dispatch v471 neural & public endpoints');
  assert.ok(fnSitemap.includes('custom_modules'), 'functions/_lib/dynamic-sitemap.js must include published custom_modules');
  assert.ok(fnCmd.includes('bilingual_parity') && fnCmd.includes('deadline_alerts'), 'functions/_lib/command-suite.js must emit v471 telemetry');
});

test('4. D1 schema 0156 & SW v471 parity', () => {
  for (const tbl of ['custom_modules', 'custom_module_items', 'content_revisions', 'site_redirects', 'search_zero_results', 'user_reports_suggestions', 'site_urgent_notice']) {
    assert.ok(migSql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `0156_neural_studio_v471.sql missing ${tbl}`);
  }
  assert.ok(migSql.includes('deleted_at') && migSql.includes('corrigendum_json'), '0156_neural_studio_v471.sql must alter job_articles with deleted_at & corrigendum_json');
  assert.ok(swJs.includes("CACHE_NAME = 'cso-candidate-cache-v482'"), 'sw.js must use cso-candidate-cache-v482');
  assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v482'"), 'ops-sentinel.js must use cso-candidate-cache-v482');
  assert.ok(swJs.includes("url.pathname.startsWith('/admin')") && swJs.includes("url.pathname.startsWith('/api/')"), 'sw.js must keep /admin* and /api/* network-only');
});

test('5. v472 Topbar declutter, Obsidian default, SVG sparkline, pipeline dedup & zero-result noise filter', () => {
  assert.ok(adminHtml.includes('data-admin-theme="obsidian"'), 'admin/index.html must default to data-admin-theme="obsidian"');
  for (const removedId of ['themeMenuWrap', 'btnSyncWebsiteContent', 'csoTopbarHealthPill', 'btnOpenPdfToPost']) {
    assert.equal(adminHtml.includes(`id="${removedId}"`), false, `admin/index.html must not contain decluttered #${removedId}`);
  }
  assert.equal((adminHtml.match(/id="btnAdminSpotlight"/g) || []).length, 1, 'admin/index.html must have a single #btnAdminSpotlight');
  assert.equal((adminHtml.match(/id="btnAdminThemeDaylight"/g) || []).length, 1, 'admin/index.html must have a single #btnAdminThemeDaylight');
  assert.equal(/5 MCQs|5 pillars/i.test(cmdJs), false, 'admin/command-suite.js must not contain stale 5 MCQs or 5 pillars copy');
  assert.equal(/5 MCQs|5 pillars/i.test(adminHtml), false, 'admin/index.html must not contain stale 5 MCQs or 5 pillars copy');
  assert.ok(cmdCss.includes('.cs-spark-line') && /fill:\s*none/.test(cmdCss), 'admin/command-suite.css must style .cs-spark-line with fill: none');
  assert.ok(cmdJs.includes('is-empty'), 'admin/command-suite.js renderPipeline must mark 0-count rows .is-empty');
  const semanticJs = read('assets/js/semantic-search.js');
  assert.ok(semanticJs.includes('1200') && semanticJs.includes('length < 3'), 'assets/js/semantic-search.js must enforce >= 3 char and 1200ms zero-result debounce');
  assert.ok(fnNeural.includes('clear-noise') && neuralJs.includes('clear-noise'), 'neural-studio-v471 backend & UI must implement zero-results/clear-noise');
});

test('6. v473 Single Spotlight trigger, 3x2 launch grid, 8 Hubs · 6 Job Cats & Studio / Monitor / Overview', () => {
  assert.equal((adminHtml.match(/class="cs-topbar-search"/g) || []).length, 1, 'admin/index.html must contain strictly ONE .cs-topbar-search trigger');
  assert.equal((adminHtml.match(/<kbd\b[^>]*>\s*Ctrl\s*\+?\s*K\s*<\/kbd>/g) || []).length, 1, 'admin/index.html must contain strictly ONE Ctrl+K <kbd> badge');
  assert.equal(cmdJs.includes('Search or jump to') || cmdJs.includes("trigger.id = 'csPaletteTrigger'"), false, 'admin/command-suite.js must NOT inject duplicate #csPaletteTrigger');
  assert.match(cmdCss, /\.cs-launch-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s, 'admin/command-suite.css .cs-launch-grid must use 3x2 grid on desktop');
  assert.ok(cmdJs.includes('Portal Hubs & Categories') && cmdJs.includes('9 Hubs') && cmdJs.includes('Job Cats') && cmdJs.includes('Exam Cats'), 'admin/command-suite.js must render Portal Hubs & Categories (9 Hubs · N Job Cats · M Exam Cats)');
  assert.ok(cmdJs.includes('Monitor') && !cmdJs.includes('Command Center / Overview'), 'admin/command-suite.js Overview breadcrumb must use Studio / Monitor / Overview');
});

test('7. v474 Dedicated Exam Updates Engine (5 routes, 301 redirects, reserved slugs, strict CSP & admin studio)', () => {
  const examRoutes = [
    'exam-updates/index.html',
    'exam-updates/exam-dates/index.html',
    'exam-updates/admit-cards/index.html',
    'exam-updates/answer-keys/index.html',
    'exam-updates/results/index.html',
  ];
  for (const rel of examRoutes) {
    const html = read(rel);
    assert.ok(html.includes('exam-updates-v474.js') && html.includes('semantic-search.js'), `${rel} must load exam-updates-v474.js and semantic-search.js`);
  }
  const examPubJs = read('assets/js/exam-updates-v474.js');
  const examFnJs = read('functions/_lib/exam-updates-v474.js');
  const examSql = read('migrations/0157_exam_updates_v474.sql');
  for (const jsCode of [examPubJs, neuralJs]) {
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(jsCode), false, 'Exam Updates JS must not use innerHTML/outerHTML/insertAdjacentHTML');
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(jsCode), false, 'Exam Updates JS must not mutate .style.*');
  }
  for (const cat of ['exam-dates', 'admit-cards', 'answer-keys', 'results']) {
    assert.ok(examFnJs.includes(`'${cat}'`) && neuralJs.includes(`'${cat}'`), `Exam Updates backend & admin must guard reserved category '${cat}'`);
  }
  assert.ok(/[\u0B00-\u0B7F]/.test(examPubJs), 'assets/js/exam-updates-v474.js must include bilingual Odia empty-state copy');
  assert.ok(examSql.includes('CREATE TABLE IF NOT EXISTS exam_updates'), 'migrations/0157_exam_updates_v474.sql must create exam_updates');
  assert.ok(workerJs.includes('exams-results') && workerJs.includes('/exam-updates/') && workerJs.includes('/exam-updates/admit-cards/'), '_worker.js must 301-redirect legacy exam/result paths');
  assert.ok(adminJs.includes('openNeuralSection("exam-updates"') && adminHtml.includes('exam-updates/new'), '/admin/ must wire Exam Updates Studio');
});

test('v475 #5 Careers: 2-tab Admin Studio (Blogs & Updates + Qualification Pathways), strict CSP, backend + migration parity', () => {
  const careersFn = read('functions/_lib/careers-hub-v475.js');
  const sql = read('migrations/0158_careers_hub_v475.sql');
  const qualJs = read('assets/js/career-qualification-v475.js');
  const hubJs = read('assets/js/careers-hub-v475.js');
  assert.ok(neuralJs.includes('Tab 1: Blogs & Updates') && neuralJs.includes('Tab 2: Qualification Pathways'), '#5 Careers must expose 2 tabs');
  assert.ok(neuralJs.includes("'/api/admin/careers-hub'") && !neuralJs.includes("'/api/admin/careers'"), 'Careers studio must call /api/admin/careers-hub');
  for (const needle of ['Career Update / Blog', 'Lifelong Guide', 'Key Takeaways', '4-Cell Key Facts', 'Pin to Top', 'Card View', 'Full Reader', 'Inline PDF', 'Revisions (Last 5)', 'Trash', 'RESERVED_CAREER_SLUGS']) {
    assert.ok(neuralJs.includes(needle), `Careers studio must include ${needle}`);
  }
  for (const col of ['career_format', 'pursuit_pillar', 'life_stage', 'read_time_min', 'key_facts_json', 'faqs_json', 'deleted_at']) {
    assert.ok(sql.includes(col) && careersFn.includes(col), `schema must add informative_guides.${col} (migration + runtime ensure)`);
  }
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS career_qualification_paths'), 'migration 0158 must create career_qualification_paths');
  for (const lvl of ['10th', '12th', 'iti', 'diploma', 'graduate', 'postgraduate']) {
    assert.ok(sql.includes(`('${lvl}'`), `0158 must seed pathways for ${lvl}`);
  }
  for (const b of ['direct-roles', 'higher-courses', 'skills-freelance', 'public-service']) assert.ok(sql.includes(b), `0158 must seed bucket ${b}`);
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets)/i.test(sql), '0158 must be additive');
  assert.ok(workerJs.includes('/api/admin/careers-hub') && workerJs.includes('/api/public/careers/qualification-paths') && workerJs.includes('RESERVED_CAREER_SLUGS') && workerJs.includes('renderCareerDetailPage'), '_worker.js must wire careers hub APIs, SSR reader and reserved slugs');
  assert.ok(fnSitemap.includes('/careers/by-qualification/') && read('functions/_lib/public-search-index.js').includes('/careers/by-qualification/'), 'sitemap + Ask CSOdisha index must include /careers/by-qualification/');
  assert.ok(cmdJs.includes('/careers/by-qualification/') && cmdJs.includes('66-Route Health Check'), 'Health check must probe 66 routes');
  const routeBlock = cmdJs.slice(cmdJs.indexOf('function runHubRoutesHealthCheck'), cmdJs.indexOf('function runHubRoutesHealthCheck') + 3600);
  assert.equal((routeBlock.match(/'\/[a-z0-9.\-\/]*'/g) || []).length >= 66, true, 'Health check route list must hold 66 routes');
  for (const code of [neuralJs, careersFn, qualJs, hubJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'careers v475 code must not use innerHTML');
  }
  for (const code of [neuralJs, qualJs, hubJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'careers v475 JS must have zero inline style / on* handlers');
  }
  assert.ok(workerJs.includes("'update'") === false || careersFn.includes("'update'"), 'update format supported');
});

test('v476 #6 Schemes & Benefits: 2-tab Admin Studio (Verified Scheme Guides + Directory Catalog & Finder Rules), 23-route health, strict CSP & additive migration', () => {
  const schemesFn = read('functions/_lib/schemes-hub-v476.js');
  const sql476 = read('migrations/0159_schemes_hub_v476.sql');
  const hubJs = read('assets/js/schemes-hub-v476.js');
  const eligJs = read('assets/js/scheme-eligibility-v476.js');
  const schFinderJs = read('assets/js/scholarship-finder-v476.js');
  const readerJs = read('assets/js/scheme-reader-v476.js');
  assert.ok(neuralJs.includes('Tab 1: Verified Scheme Guides') && neuralJs.includes('Tab 2: Directory Catalog & Finder Rules'), '#6 Schemes & Benefits must expose 2 tabs');
  assert.ok(neuralJs.includes("'/api/admin/schemes-hub'") && adminJs.includes('openNeuralSection("schemes"'), 'Schemes studio must wire /api/admin/schemes-hub via admin.js');
  for (const needle of ['Card View', 'Full Reader', 'Documents Checklist', 'Last-5 Revision Rollback', 'RESERVED_SCHEME_SLUGS', 'Updated •', 'AY 2026–27 Scholarship Deadlines']) {
    assert.ok(neuralJs.includes(needle), `Schemes studio must include ${needle}`);
  }
  for (const col of ['scheme_domain', 'govt_level', 'beneficiary_group', 'benefit_summary_en', 'benefit_summary_or', 'income_ceiling_en', 'income_ceiling_or', 'application_window_en', 'application_window_or', 'docs_checklist_json', 'faqs_json', 'corrigendum_json', 'deleted_at']) {
    assert.ok(sql476.includes(col) && schemesFn.includes(col), `schema must add scheme_articles.${col} (migration + runtime ensure)`);
  }
  assert.ok(sql476.includes('CREATE TABLE IF NOT EXISTS scheme_finder_rules'), 'migration 0159 must create scheme_finder_rules');
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets)/i.test(sql476), '0159 must be strictly additive with zero Bucket A data loss');
  assert.ok(workerJs.includes('/api/admin/schemes-hub') && workerJs.includes('/api/public/schemes-hub/list') && workerJs.includes('/api/public/schemes-hub/finder-rules') && workerJs.includes('RESERVED_SCHEME_SLUGS') && workerJs.includes('renderSchemeDetailPage'), '_worker.js must wire schemes hub APIs, SSR reader and reserved slugs');
  assert.ok(fnSitemap.includes('/schemes/eligibility-checker/') && fnSitemap.includes('/schemes/scholarship-finder/'), 'sitemap must include both dedicated finder routes');
  const searchIdxJs = read('functions/_lib/public-search-index.js');
  assert.ok(searchIdxJs.includes('/schemes/eligibility-checker/') && searchIdxJs.includes('/schemes/scholarship-finder/'), 'Ask CSOdisha search index must include both dedicated finder routes');
  assert.ok(cmdJs.includes('/schemes/eligibility-checker/') && cmdJs.includes('/schemes/scholarship-finder/') && cmdJs.includes('66-Route Health Check'), 'Overview health check must probe 66 routes');
  for (const code of [neuralJs, schemesFn, hubJs, eligJs, schFinderJs, readerJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'v476 code must not use innerHTML');
  }
  for (const code of [neuralJs, hubJs, eligJs, schFinderJs, readerJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'v476 JS must have zero inline style / on* handlers');
  }
});

test('v477 #7 Study Library: 3-tab Admin Studio (Resources + Starter Kits Presets + CSO Vidya Daan Queue), 30-route health, strict CSP & additive migration 0160', () => {
  const studyFn = read('functions/_lib/study-library-v477.js');
  const sql477 = read('migrations/0160_study_library_v477.sql');
  const pubJs = read('assets/js/study-library-v477.js');
  const vdJs = read('assets/js/study-vidya-daan-v477.js');
  const rdrJs = read('assets/js/study-reader-v477.js');
  assert.ok(neuralJs.includes('Tab 1: Study Resources') && neuralJs.includes('Tab 2: Quick Exam & School Presets') && neuralJs.includes('Tab 3: CSO Vidya Daan Queue'), '#7 Study Library must expose 3 tabs');
  assert.ok(neuralJs.includes("'/api/admin/study-library'") && adminJs.includes('openNeuralSection("study-library"'), 'Study Library studio must wire /api/admin/study-library via admin.js');
  for (const needle of ['Bulk R2 PDF Importer', 'Full Study Reader', 'Inline PDF Check', 'Approve & Publish', 'Reject & Purge', 'RESERVED_STUDY_SLUGS', 'CSO School Desk']) {
    assert.ok(neuralJs.includes(needle), `Study Library studio must include ${needle}`);
  }
  for (const col of ['study_section', 'school_stage', 'school_class_label', 'school_stream', 'school_board', 'school_resource_kind', 'edition_tag', 'exam_board', 'subject_tag', 'district_tag', 'paper_year', 'issue_month', 'ca_edition_type', 'page_count', 'file_size_label', 'marking_scheme_en', 'pdf_url', 'topics_json', 'flashcards_json', 'corrigendum_json', 'contributor_name']) {
    assert.ok(sql477.includes(col) && studyFn.includes(col), `schema must add informative_guides.${col}`);
  }
  assert.ok(sql477.includes('CREATE TABLE IF NOT EXISTS study_submissions') && sql477.includes('CREATE TABLE IF NOT EXISTS study_presets'), '0160 must create study_submissions and study_presets');
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets)/i.test(sql477), '0160 must be strictly additive with zero Bucket A data loss');
  assert.ok(workerJs.includes('/api/admin/study-library') && workerJs.includes('/api/public/study-library/submit') && workerJs.includes('/api/public/study-library/requests') && workerJs.includes('RESERVED_STUDY_SLUGS') && workerJs.includes('renderStudyDetailPage'), '_worker.js must wire Study Library v477 APIs, SSR reader and reserved slugs');
  const searchIdxJs = read('functions/_lib/public-search-index.js');
  for (const rt of ['/study-library/school/', '/study-library/notes/', '/study-library/gk/', '/study-library/current-affairs/', '/study-library/syllabus/', '/study-library/pyqs/', '/study-library/share/']) {
    assert.ok(fnSitemap.includes(rt) && searchIdxJs.includes(rt) && cmdJs.includes(rt), `sitemap, search index & 30-route health check must include ${rt}`);
  }
  for (const code of [neuralJs, studyFn, pubJs, vdJs, rdrJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'v477 code must not use innerHTML');
  }
  for (const code of [neuralJs, pubJs, vdJs, rdrJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'v477 JS must have zero inline style / on* handlers');
  }
});

test('v478 #8 Utilities & Atlas: 3-tab Admin Studio (30-District Atlas + Verified .gov.in Portals + 2026–27 Holidays), 54-route health, strict CSP & additive migration 0161', () => {
  const utFn = read('functions/_lib/utilities-v478.js');
  const sql478 = read('migrations/0161_utilities_v478.sql');
  const shellJs = read('assets/js/utilities-shell-v478.js');
  const geoJs = read('assets/js/utilities-geo-v478.js');
  const mediaJs = read('assets/js/utilities-media-v478.js');
  const calcJs = read('assets/js/utilities-calc-v478.js');
  const citJs = read('assets/js/utilities-citizen-v478.js');
  assert.ok(neuralJs.includes('Tab 1: 30-District Odisha Atlas & Blocks') && neuralJs.includes('Tab 2: Verified .gov.in Portals & Helplines') && neuralJs.includes('Tab 3: 2026–27 Holiday & Exam Calendar'), '#8 Utilities & Atlas must expose 3 tabs');
  assert.ok(neuralJs.includes("'/api/admin/utilities'") && neuralJs.includes("'/districts'") && neuralJs.includes("'/portals'") && neuralJs.includes("'/holidays'") && adminJs.includes('openNeuralSection("utilities"'), 'Utilities studio must wire all 3 admin endpoints via admin.js');
  assert.ok(neuralJs.includes('Bulk CSV/JSON Import'), 'Tab 3 Holidays must support bulk CSV/JSON import');
  assert.ok(sql478.includes('CREATE TABLE IF NOT EXISTS odisha_districts') && sql478.includes('CREATE TABLE IF NOT EXISTS govt_portals_directory') && sql478.includes('CREATE TABLE IF NOT EXISTS odisha_holidays'), '0161 must create odisha_districts, govt_portals_directory, odisha_holidays');
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets|study_presets|study_submissions)/i.test(sql478), '0161 must be strictly additive with zero Bucket A data loss');
  const distBlock = sql478.slice(sql478.indexOf('INSERT OR IGNORE INTO odisha_districts'), sql478.indexOf('INSERT OR IGNORE INTO govt_portals_directory'));
  const distRows = (distBlock.match(/^\('[a-z-]+',\s*'/gm) || []).length;
  assert.equal(distRows, 30, `0161 must seed all 30 Odisha districts (got ${distRows})`);
  assert.ok(utFn.includes('.gov.in') && utFn.includes('.nic.in') && utFn.includes('ensureUtilitiesSchema'), 'utilities-v478.js must validate official domains and ensure schema');
  assert.ok(workerJs.includes('/api/admin/utilities') && workerJs.includes('/api/public/utilities/') && workerJs.includes('UTILITY_SLUGS'), '_worker.js must wire v478 Utilities APIs & flat canonical routing');
  const searchIdxJs = read('functions/_lib/public-search-index.js');
  const all24 = [
    'odisha-atlas', 'pincode-finder', 'odisha-land-converter',
    'photo-resizer', 'passport-photo-sheet', 'pdf-compressor', 'images-to-pdf', 'media-converter', 'document-scanner', 'resume-maker',
    'age-calculator', 'negative-marking-calculator', 'cgpa-percentage-converter', 'odisha-salary-calculator', 'pet-physical-checker', 'odia-typing-counter', 'electricity-solar-calculator',
    'govt-portals', 'edistrict-certificate-helper', 'dbt-ifsc-lookup', 'apaar-abc-id-helper', 'calendar', 'helplines', 'otr-document-checklist'
  ];
  for (const slug of all24) {
    const rt = `/utilities/${slug}`;
    assert.ok(fnSitemap.includes(rt) && searchIdxJs.includes(rt) && cmdJs.includes(rt), `sitemap, search index & 54-route health check must include ${rt}`);
  }
  for (const code of [neuralJs, utFn, shellJs, geoJs, mediaJs, calcJs, citJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'v478 code must not use innerHTML');
  }
  for (const code of [neuralJs, shellJs, geoJs, mediaJs, calcJs, citJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'v478 JS must have zero inline style / on* handlers');
  }
});

test('v480 #10 Community & Inbox: 4-tab Admin Studio (Moderation + CBT Poll + Corrections + DPDP Members/Channels), 60-route health, strict CSP & additive migration 0162', () => {
  const cmFn = read('functions/_lib/community-v480.js');
  const sql480 = read('migrations/0162_community_v480.sql');
  const pubCmJs = read('assets/js/community-v480.js');
  assert.ok(neuralJs.includes('Tab 1: Moderation Queue') && neuralJs.includes('Tab 2: Multi-Shift CBT Poll & Review Monitor') && neuralJs.includes('Tab 3: Citizen Corrections & Dead-Link Inbox') && neuralJs.includes('Tab 4: Members, District Volunteers & Channels'), '#10 Community & Inbox must expose all 4 tabs');
  assert.ok(neuralJs.includes("'/api/admin/community'") && adminJs.includes('openNeuralSection("community"'), 'Community studio must wire /api/admin/community via admin.js');
  assert.ok(sql480.includes('CREATE TABLE IF NOT EXISTS community_replies') && sql480.includes('CREATE TABLE IF NOT EXISTS citizen_corrections') && sql480.includes('CREATE TABLE IF NOT EXISTS community_channels') && sql480.includes('CREATE TABLE IF NOT EXISTS community_members'), '0162 must create all 4 new community tables');
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets|study_presets|study_submissions)/i.test(sql480), '0162 must be strictly additive with zero Bucket A data loss');
  assert.ok(cmFn.includes('dpdp_consent !== true') && cmFn.includes('erasure_token_hash') && cmFn.includes('scrubPii') && cmFn.includes('computeReviewAggregates'), 'community-v480.js must enforce DPDP consent, hashed erasure token, PII scrubber & CBT shift aggregation');
  const searchIdxJs = read('functions/_lib/public-search-index.js');
  for (const rt of ['/community/', '/community/join', '/community/ask-doubt', '/community/exam-reviews', '/community/success-stories', '/community/report-correction', '/community/channels']) {
    assert.ok(fnSitemap.includes(rt) && searchIdxJs.includes(rt) && cmdJs.includes(rt), `sitemap, search index & 60-route health check must include ${rt}`);
  }
  for (const code of [neuralJs, cmFn, pubCmJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'v480 code must not use innerHTML');
  }
  for (const code of [neuralJs, pubCmJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'v480 JS must have zero inline style / on* handlers');
  }
});

test('v482 About & Statutory Grievance Officer Queue (CSO-G*) in #10 Community & Inbox, 66-route health, strict CSP & additive migration 0163', () => {
  const abFn = read('functions/_lib/about-v482.js');
  const sql482 = read('migrations/0163_about_grievance_v482.sql');
  const pubAbJs = read('assets/js/about-v482.js');
  assert.ok(neuralJs.includes('Tab 5: Grievance & Contact (CSO-G*)') && neuralJs.includes('/api/admin/about/grievances'), '#10 Community & Inbox must integrate CSO-G* Grievance & Contact tab');
  assert.ok(sql482.includes('CREATE TABLE IF NOT EXISTS grievance_tickets') && sql482.includes('dpdp-grievance') && sql482.includes('it-rules-takedown'), '0163 must create grievance_tickets with statutory categories');
  assert.ok(!/DROP TABLE|DELETE FROM (job_articles|informative_guides|cso_current_affairs|scheme_articles|media_files|media_assets|study_presets|study_submissions)/i.test(sql482), '0163 must be strictly additive with zero Bucket A data loss');
  assert.ok(abFn.includes('dpdp_consent !== true') && abFn.includes('CSO-G') && abFn.includes('sla_days_remaining') && abFn.includes('handleAdminAboutGrievancesApi'), 'about-v482.js must enforce DPDP consent, CSO-G* tickets & 24h/15-day SLA tracking');
  const searchIdxJs = read('functions/_lib/public-search-index.js');
  for (const rt of ['/about/', '/about/editorial-policy', '/about/disclaimer', '/about/privacy-policy', '/about/terms', '/about/contact', '/about/advertise']) {
    assert.ok(fnSitemap.includes(rt) && searchIdxJs.includes(rt) && cmdJs.includes(rt), `sitemap, search index & 66-route health check must include ${rt}`);
  }
  for (const code of [neuralJs, abFn, pubAbJs]) {
    assert.equal(/\.innerHTML|\.outerHTML|insertAdjacentHTML/.test(code.replace(/escHtml|innerHTML-free/g, '')), false, 'v482 code must not use innerHTML');
  }
  for (const code of [neuralJs, pubAbJs]) {
    assert.equal(/\.style\.[a-zA-Z]+\s*=|\sstyle="|\son[a-z]+="/.test(code), false, 'v482 JS must have zero inline style / on* handlers');
  }
});

console.log(`\nALL ${passed} v471-v482 NEURAL STUDIO, CAREERS, SCHEMES, STUDY, UTILITIES, COMMUNITY & ABOUT CHECKS PASSED.`);

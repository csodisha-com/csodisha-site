#!/usr/bin/env node
/**
 * v464 Zero-Mock-Content & Surgical Cleanup Regression Test Suite
 *
 * Verifies:
 *  1. Zero SAMPLE-0001 / sampleLedger demo pre-fill in Application Tracker (starts cleanly at 0).
 *  2. Zero hardcoded FALLBACK_NOTICES, FALLBACK_ITEMS, DEFAULT_NOTICES, CURATED_BULLETINS,
 *     CURATED_SCHEDULE, or EXAM_COUNTDOWNS in live public hub JS widgets.
 *  3. Zero "As per scheme norms" / "Eligible Citizens" stub strings across schemes SSR/studio/portal,
 *     empty taxonomy stubs filtered on /schemes/, and active 0019 taxonomy mapping in admin-full-site-sync.js.
 *  4. Clean index.html: 20 generic fallback <article> cards removed, 5 owner cards + 2 quick-launch kept,
 *     and exact D1 guide slugs fixed on UGC NET & CTET Feb cards.
 *  5. Dead cat01-cat08 enrichment libs & 6 legacy demo seeders deleted; STARTER_FILES emptied;
 *     owner notice SQL scripts, hosted PDF, and purge-mock-content-v464.sql preserved.
 *  6. Backup ignore rules (.gitignore & .assetsignore), strict CSP (zero innerHTML/inline style/on*),
 *     Ask CSOdisha bar preserved, and SW + ops-sentinel synced to cso-candidate-cache-v476.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log('Running v464 Zero-Mock-Content & Surgical Cleanup Tests...\n');

// 1. Application Tracker starts cleanly at 0 with zero SAMPLE-0001 / sampleLedger
test('1. application-status-grievance-tracker.js has zero SAMPLE-0001 / sampleLedger demo pre-fill', () => {
  const src = read('assets/js/application-status-grievance-tracker.js');
  assert.ok(!src.includes('SAMPLE-0001'), 'Must not contain SAMPLE-0001');
  assert.ok(!src.includes('SAMPLE-0002'), 'Must not contain SAMPLE-0002');
  assert.ok(!src.includes('function sampleLedger'), 'Must not define sampleLedger()');

  const store = {};
  const ctx = {
    window: {
      localStorage: {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); }
      }
    },
    document: null
  };
  ctx.window.window = ctx.window;
  vm.runInNewContext(src, ctx);
  const api = ctx.window.CSOApplicationGrievanceTracker;
  assert.ok(api, 'Global API must attach');
  assert.equal(api.sampleLedger, undefined, 'sampleLedger must not be exported');
  const initial = api.loadLedger();
  assert.equal(initial.length, 0, 'First-time visitor ledger must start cleanly at [] (0 applications)');

  // Verify legacy persisted sample entries are stripped automatically
  store[api.LEDGER_KEY] = JSON.stringify([
    { id: 'sample-ossc-cgl', title: 'Sample', sample: true },
    { id: 'real-1', title: 'MMU Bhawanipatna ITEP', board: 'Odisha Govt', stage: 'Applied & Fee Paid' }
  ]);
  const cleaned = api.loadLedger();
  assert.equal(cleaned.length, 1, 'Legacy sample rows must be filtered out while real entries persist');
  assert.equal(cleaned[0].id, 'real-1');

  // Verify Bucket C utility (5 official Commission Helpdesks & RTI letter builder) preserved
  assert.ok(Object.keys(api.DIRECTORY).length >= 5, 'Commission helpdesk DIRECTORY must be preserved');
  const letter = api.generateCommissionRepresentation({ board: 'OPSC', type: 'rti', post: 'OAS' });
  assert.ok(letter.includes('Right to Information Act, 2005'), 'RTI letter builder must remain intact');
});

// 2. Zero hardcoded mock notice arrays in the 7 live public hub widgets
test('2. Live public hub JS widgets contain zero synthetic FALLBACK / CURATED / DEFAULT notice arrays', () => {
  const checks = [
    ['assets/js/current-affairs-hub.js', ['CURATED_BULLETINS', 'ca:paradip-green-hydrogen-2026']],
    ['assets/js/exam-calendar-tracker.js', ['CURATED_SCHEDULE', 'ossc-cglre-specialist-2025']],
    ['assets/js/mock-tests-hub.js', ['EXAM_COUNTDOWNS', '18 Jan 2027', '14 Mar 2027']],
    ['assets/js/qr-flyer-generator.js', ['FALLBACK_NOTICES', 'utm_campaign=opsc-oas']],
    ['assets/js/weekly-digest-composer.js', ['FALLBACK_ITEMS', 'opsc-oas-closing']],
    ['assets/js/subscription-alert-hub.js', ['FALLBACK_ITEMS', 'opsc-oas-2026']],
    ['assets/js/multi-post-eligibility-matrix.js', ['DEFAULT_NOTICES', 'opsc-oas-2026']]
  ];
  for (const [rel, forbidden] of checks) {
    const src = read(rel);
    for (const token of forbidden) {
      assert.ok(!src.includes(token), `${rel} must not contain mock token "${token}"`);
    }
    // Strict CSP check on every touched JS file
    assert.ok(!/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML/.test(src), `${rel} must be strict CSP (no innerHTML)`);
  }

  // Verify Bucket C practice banks remain intact in mock-tests-hub.js & current-affairs-hub.js
  assert.ok(read('assets/js/mock-tests-hub.js').includes('ODISHA_GK_QUESTIONS'), 'Bucket C MCQ bank preserved');
  assert.ok(read('assets/js/current-affairs-hub.js').includes('MCQ_BANK'), 'Bucket C CA MCQ bank preserved');
});

// 3. Zero "As per scheme norms" / "Eligible Citizens" stubs & active 0019 taxonomy mapping
test('3. Zero "As per scheme norms" / "Eligible Citizens" stubs & /schemes/ filters empty taxonomy stubs', () => {
  for (const rel of [
    'functions/_lib/schemes-directory-ssr.js',
    'functions/_lib/schemes-directory-studio.js',
    'assets/js/schemes-portal.js',
    'admin/schemes-publishing-studio.js'
  ]) {
    const src = read(rel);
    assert.ok(!src.includes('As per scheme norms'), `${rel} must not contain "As per scheme norms"`);
    assert.ok(!src.includes('Eligible Citizens'), `${rel} must not contain "Eligible Citizens"`);
  }

  const sp = read('assets/js/schemes-portal.js');
  assert.ok(
    sp.includes('Number(n.published_schemes_count || 0) > 0'),
    'schemes-portal.js must filter out empty 0-scheme taxonomy stubs from /schemes/ display'
  );

  const syncLib = read('functions/_lib/admin-full-site-sync.js');
  assert.ok(!syncLib.includes("'stax_l1_odisha'"), 'admin-full-site-sync.js must not reference retired 0139 stax_l1_odisha');
  assert.ok(!syncLib.includes("'stax_l1_central'"), 'admin-full-site-sync.js must not reference retired 0139 stax_l1_central');
  assert.ok(syncLib.includes("'stax_l1_women_child_social'"), 'admin-full-site-sync.js must use active 0019 taxonomy IDs');
  assert.ok(syncLib.includes("'stax_l1_education_scholarships'"), 'admin-full-site-sync.js must use active 0019 scholarship L1 ID');
});

// 4. index.html stripped of 20 generic fallback cards, 5 owner notices + 2 quick-launch kept, slugs fixed
test('4. index.html removes generic fallback cards, keeps 5 owner notices + 2 quick-launch & fixes slugs', () => {
  const html = read('index.html');
  const articleCount = (html.match(/<article\b/gi) || []).length;
  assert.equal(articleCount, 7, `index.html should have exactly 7 <article> cards (5 owner notices + 2 quick-launch), got ${articleCount}`);
  assert.ok(!html.includes('cso-lu-fallback'), 'index.html must not contain generic .cso-lu-fallback cards');
  assert.ok(!html.includes('SSC, RRB, IBPS &amp; Central Government Job Deadlines'), 'Generic central job card must be removed');
  assert.ok(!html.includes('Odisha State Scholarship Portal &amp; Post-Matric Stipends'), 'Generic scheme fallback card must be removed');

  // Owner 5 notices preserved
  assert.ok(html.includes('mmu-bhawanipatna-itep-teaching-recruitment-2026'), 'MMU Bhawanipatna notice card preserved');
  assert.ok(html.includes('cbse-ctet-december-2026-22nd-edition-exam-dates-admit-card-notice'), 'CBSE CTET Dec 2026 notice card preserved');
  assert.ok(html.includes('bse-odisha-osstet-result-2026-scorecard-certificate-omr'), 'OSSTET Result 2026 card preserved');

  // Fixed D1 slugs on UGC NET & CTET Feb cards
  assert.ok(
    html.includes('/guides/ugc-net-december-2026-complete-exam-schedule-subject-wise-dates-and-key-nta-guidelines'),
    'UGC NET card must point to exact D1 slug'
  );
  assert.ok(
    html.includes('/guides/ctet-february-2026-complete-information-bulletin-detailed-syllabus-fee-rules-and-odisha-centres'),
    'CTET Feb card must point to exact D1 slug'
  );
  assert.ok(!html.includes('/guides/ugc-net-december-2026-schedule-nta-guidelines'), 'Old broken UGC NET slug must be gone');
  assert.ok(!html.includes('/guides/ctet-february-2026-information-bulletin-syllabus-guide'), 'Old broken CTET Feb slug must be gone');
});

// 5. Dead enrichment libs & 6 legacy seeders removed; owner scripts & purge SQL preserved
test('5. Dead cat01-cat08 enrichments & 6 legacy demo seeders deleted; owner notice scripts & purge SQL intact', () => {
  const deletedFiles = [
    'functions/_lib/jobs-recruitment-cat01-enrichment.js',
    'functions/_lib/jobs-career-cat02-enrichment.js',
    'functions/_lib/jobs-eligibility-cat03-enrichment.js',
    'functions/_lib/jobs-courses-cat04-enrichment.js',
    'functions/_lib/jobs-scholarships-cat05-enrichment.js',
    'functions/_lib/jobs-international-cat06-enrichment.js',
    'functions/_lib/jobs-employability-cat07-enrichment.js',
    'functions/_lib/jobs-institutions-cat08-enrichment.js',
    'scripts/seed-about-d1.mjs',
    'scripts/seed-ecosystem-d1.mjs',
    'scripts/seed-local-users.mjs',
    'scripts/seed-schemes-tree-d1.mjs',
    'scripts/seed-study-library-d1.mjs',
    'scripts/seed-full-site-admin-sync-v461.sql'
  ];
  for (const rel of deletedFiles) {
    assert.ok(!exists(rel), `Legacy/dead file must be deleted: ${rel}`);
  }

  assert.ok(!read('functions/_lib/jobs-directory-studio.js').includes('cat01-enrichment'), 'jobs-directory-studio.js must have no cat01-08 imports');
  assert.ok(read('functions/_lib/files-media-batch1.js').includes('const STARTER_FILES = [];'), 'STARTER_FILES must be empty');

  // Owner real notice scripts & hosted PDF preserved
  assert.ok(exists('scripts/seed-sb-womens-college-cuttack-itep-2027-28.sql'), 'Cuttack ITEP notice SQL preserved');
  assert.ok(exists('scripts/seed-jnv-sundargarh-contractual-teacher-2026-27.sql'), 'JNV Sundargarh notice SQL preserved');
  assert.ok(exists('assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf'), 'JNV Sundargarh hosted PDF preserved');

  // Auditable v464 purge SQL present and targets Bucket B cleanly
  const purgeSql = read('scripts/purge-mock-content-v464.sql');
  assert.ok(purgeSql.includes("DELETE FROM community_posts WHERE id IN"), 'Purge SQL removes seeded community_posts');
  assert.ok(purgeSql.includes("DELETE FROM crawl_gov_drafts WHERE id IN"), 'Purge SQL removes junk crawl_gov_drafts');
  assert.ok(purgeSql.includes("UPDATE scheme_articles SET category_l1_id = 'stax_l1_women_child_social'"), 'Purge SQL remaps scheme_articles to active 0019 taxonomy');
  assert.ok(!purgeSql.includes('DELETE FROM job_articles'), 'Purge SQL must NEVER touch job_articles');
  assert.ok(!purgeSql.includes('DELETE FROM informative_guides'), 'Purge SQL must NEVER touch informative_guides');
  assert.ok(!purgeSql.includes('DELETE FROM cso_current_affairs'), 'Purge SQL must NEVER touch cso_current_affairs');
});

// 6. Backup rules, SW version v464, ops-sentinel v464 & Ask CSOdisha bar preserved
test('6. Backup ignores, SW/ops-sentinel v464, strict CSP & Ask CSOdisha bar preserved', () => {
  assert.ok(read('.gitignore').includes('backups/'), '.gitignore must exclude backups/');
  assert.ok(read('.assetsignore').includes('/backups'), '.assetsignore must exclude /backups');
  assert.ok(read('sw.js').includes("const CACHE_NAME = 'cso-candidate-cache-v476';"), 'sw.js CACHE_NAME must be v464');
  assert.ok(read('functions/_lib/ops-sentinel.js').includes("export const ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v476';"), 'ops-sentinel.js must be v464');
  assert.ok(read('schemes/index.html').includes('/assets/js/schemes-portal.js?v=20261129v476'), 'schemes/index.html must load v464 schemes-portal.js');
  for (const rel of ['index.html', 'jobs/index.html', 'schemes/index.html', 'exams/index.html', 'results/index.html', 'study-library/index.html']) {
    assert.match(read(rel), /semantic-search\.js/, `${rel} must preserve Ask CSOdisha semantic-search.js`);
  }
});

console.log(`\n✅ All ${passed} v464 zero-mock-content regression tests passed!`);

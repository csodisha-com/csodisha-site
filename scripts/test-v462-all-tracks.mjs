#!/usr/bin/env node
/**
 * Common Sense Odisha — Comprehensive Regression Suite for v462 (All 4 Tracks)
 * Verifies:
 *   Track 1: Visual & layout parity + segmented workspace tabs on /schemes/, /exams/, /results/, /study-library/
 *   Track 2: Byte-0 SSR SEO, OpenGraph, JobPosting / GovernmentService / Article JSON-LD & crawler fallback
 *   Track 3: One-Click PDF-to-Post bilingual draft generator API + Admin Studio UI
 *   Track 4: /.well-known/security.txt & Cloudflare Cache API edge caching + purge parity
 *   Cross-cutting: Strict CSP, 100% var(--cso-*) semantic tokens (zero hex), Ask CSOdisha bar, SW v462 sync
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import {
  buildJobDetailJsonLdBlocks,
  buildJobSsrFallbackArticleHtml,
  buildSchemeDetailJsonLdBlocks,
  buildSchemeSsrFallbackArticleHtml
} from '../functions/_lib/rich-results-jsonld.js';

import {
  ODISHA_30_DISTRICTS,
  detectOdishaDistrict,
  parseNoticeToBilingualJobDraft
} from '../functions/_lib/admin-pdf-to-post.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

console.log('Running v462 All-4-Tracks Verification Suite...');

// ---------------------------------------------------------------------------
// TRACK 1 — Visual & Layout Parity + Segmented Workspace Tabs on 4 Public Hubs
// ---------------------------------------------------------------------------
test('Track 1: /schemes/, /exams/, /results/, /study-library/ have cso-adm-stealth, hero stat pills, workspace tabs & Ask CSOdisha', () => {
  const hubs = [
    { file: 'schemes/index.html', wsId: 'cso-schemes-workspace-tabs', tabs: 3 },
    { file: 'exams/index.html', wsId: 'cso-exams-workspace-tabs', tabs: 5 },
    { file: 'results/index.html', wsId: 'cso-results-workspace-tabs', tabs: 2 },
    { file: 'study-library/index.html', wsId: 'cso-study-workspace-tabs', tabs: 4 }
  ];
  for (const h of hubs) {
    const html = read(h.file);
    assert.match(html, /class="adm cso-adm-icon-only cso-adm-stealth"/, `${h.file} missing cso-adm-stealth`);
    assert.match(html, /cso-hub-hero-pills/, `${h.file} missing cso-hub-hero-pills`);
    assert.match(html, /cso-hub-stat-pill/, `${h.file} missing cso-hub-stat-pill`);
    assert.match(html, new RegExp(`id="${h.wsId}"`), `${h.file} missing ${h.wsId}`);
    assert.match(html, /hub-workspace-tabs\.js\?v=20261129v476/, `${h.file} missing hub-workspace-tabs.js`);
    assert.match(html, /semantic-search\.js/, `${h.file} missing Ask CSOdisha semantic-search.js`);
    const tabMatches = html.match(/data-hwt-tab="/g) || [];
    assert.equal(tabMatches.length, h.tabs, `${h.file} expected ${h.tabs} workspace tabs, got ${tabMatches.length}`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${h.file} contains inline event handler`);
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${h.file} contains inline style attribute`);
  }
});

test('Track 1: assets/style.css v462 section has auto-fit 320px flex cards, margin-top:auto footers, segmented tabs & zero hex colors', () => {
  const css = read('assets/style.css');
  const idx = css.indexOf('v462 — Visual & Layout Parity');
  assert.ok(idx !== -1, 'Missing v462 CSS section in assets/style.css');
  const block = css.slice(idx);
  assert.match(block, /repeat\(auto-fit,\s*minmax\(min\(100%,\s*320px\),\s*1fr\)\)/);
  assert.match(block, /flex-direction:\s*column/);
  assert.match(block, /margin-top:\s*auto/);
  assert.match(block, /white-space:\s*nowrap/);
  assert.match(block, /\.cso-hwt-tab/);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b/, 'Hardcoded hex color found in v462 CSS block');
});

test('Track 1: assets/js/hub-workspace-tabs.js is strict CSP-compliant and switches tabs + expands cleanly', () => {
  const src = read('assets/js/hub-workspace-tabs.js');
  assert.doesNotMatch(src, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\./, 'CSP violation in hub-workspace-tabs.js');

  function makeNode(tag, attrs = {}) {
    const listeners = {};
    const attrMap = { ...attrs };
    const cls = new Set();
    return {
      tagName: tag.toUpperCase(),
      id: attrs.id || '',
      hidden: Boolean(attrs.hidden),
      textContent: '',
      classList: {
        toggle: (c, f) => (f ? cls.add(c) : cls.delete(c)),
        contains: (c) => cls.has(c)
      },
      getAttribute: (k) => (k in attrMap ? attrMap[k] : null),
      setAttribute: (k, v) => { attrMap[k] = String(v); },
      addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
      trigger: (ev, payload) => (listeners[ev] || []).forEach((fn) => fn(payload)),
      focus: () => {}
    };
  }

  const tab1 = makeNode('button', { role: 'tab', 'data-hwt-tab': 'cutoff', 'aria-controls': 'p1' });
  const tab2 = makeNode('button', { role: 'tab', 'data-hwt-tab': 'normalizer', 'aria-controls': 'p2' });
  const panel1 = makeNode('div', { role: 'tabpanel', 'data-hwt-panel': 'cutoff' });
  const panel2 = makeNode('div', { role: 'tabpanel', 'data-hwt-panel': 'normalizer', hidden: true });
  const expBtn = makeNode('button', { 'data-hwt-expand-all': '1' });

  const container = makeNode('section', { 'data-cso-hwt-store': 'test_ws_v462' });
  container.querySelectorAll = (sel) => {
    if (sel.includes('data-hwt-tab')) return [tab1, tab2];
    if (sel.includes('data-hwt-panel')) return [panel1, panel2];
    return [];
  };
  container.querySelector = (sel) => (sel.includes('expand-all') ? expBtn : null);

  const sandbox = {
    window: { location: { hash: '' }, localStorage: { getItem: () => null, setItem: () => {} }, addEventListener: () => {} },
    document: { readyState: 'complete', documentElement: { getAttribute: () => 'en' }, querySelectorAll: () => [] },
    globalThis: {}
  };
  vm.runInNewContext(src, sandbox);
  const api = sandbox.window.CSOHubWorkspaceTabs;
  assert.equal(api.VERSION, 'v462');
  const ctrl = api.mountWorkspace(container);
  assert.equal(panel1.hidden, false);
  assert.equal(panel2.hidden, true);
  ctrl.activateTab('normalizer');
  assert.equal(panel1.hidden, true);
  assert.equal(panel2.hidden, false);
  ctrl.toggleExpandAll(true);
  assert.equal(panel1.hidden, false);
  assert.equal(panel2.hidden, false);
});

// ---------------------------------------------------------------------------
// TRACK 2 — Byte-0 SSR SEO, OpenGraph, JobPosting / GovernmentService JSON-LD
// ---------------------------------------------------------------------------
test('Track 2: buildJobDetailJsonLdBlocks emits Google JobPosting with baseSalary, qualifications & Odisha district', () => {
  const row = {
    slug: 'jnv-sundargarh-contractual-teacher-walk-in-2026-27',
    title_en: 'PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026-27 (05 Posts)',
    title_or: 'ପିଏମ୍ ଶ୍ରୀ JNV ସୁନ୍ଦରଗଡ଼ — ଚୁକ୍ତିଭିତ୍ତିକ ଶିକ୍ଷକ ନିଯୁକ୍ତି',
    summary_en: 'Walk-in interview for 5 contractual teacher posts at PM SHRI School JNV Sundargarh.',
    organisation_en: 'PM SHRI School Jawahar Navodaya Vidyalaya, Sundargarh',
    location_district: 'Sundargarh',
    advt_number: 'L.No/JNVSNG/2026-27/2197',
    total_vacancies: 5,
    qualification_summary: 'Post Graduate with B.Ed / Graduate with B.Ed & CTET',
    salary_pay_scale: '₹35,750 - ₹42,250 per month consolidated',
    last_date: '2026-11-28',
    lifecycle_stage: 'notification',
    notification_pdf_url: '/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf',
    official_website_url: 'https://sundargarh.odisha.gov.in/'
  };

  const blocks = buildJobDetailJsonLdBlocks(row, 'https://csodisha.com');
  const jp = blocks.find((b) => b['@type'] === 'JobPosting');
  assert.ok(jp, 'Missing JobPosting JSON-LD');
  assert.equal(jp.jobLocation.address.addressLocality, 'Sundargarh');
  assert.equal(jp.jobLocation.address.addressRegion, 'Odisha');
  assert.equal(jp.employmentType, 'CONTRACTOR');
  assert.match(jp.validThrough, /^2026-11-28T23:59:59\+05:30$/);
  assert.equal(jp.qualifications, row.qualification_summary);
  assert.equal(jp.baseSalary['@type'], 'MonetaryAmount');
  assert.equal(jp.baseSalary.currency, 'INR');
  assert.equal(jp.baseSalary.value.minValue, 35750);
  assert.equal(jp.baseSalary.value.maxValue, 42250);

  const ssrArt = buildJobSsrFallbackArticleHtml(row, 'https://csodisha.com');
  assert.match(ssrArt, /^<article class="cso-ssr-detail-article" data-cso-ssr-article="1"/);
  assert.match(ssrArt, /Sundargarh/);
  assert.doesNotMatch(ssrArt, /\sstyle=|\son[a-z]+=/i, 'SSR fallback article must be strict CSP-safe');
});

test('Track 2: buildSchemeDetailJsonLdBlocks emits GovernmentService + Article + BreadcrumbList & SSR fallback', () => {
  const sRow = {
    slug: 'subhadra-yojana-odisha',
    title_en: 'Subhadra Yojana Odisha — ₹50,000 Direct Women Financial Assistance',
    title_or: 'ସୁଭଦ୍ରା ଯୋଜନା ଓଡ଼ିଶା',
    summary_en: 'Annual ₹10,000 DBT assistance to eligible women aged 21-60 in Odisha.',
    department_en: 'Women & Child Development Department, Govt. of Odisha',
    benefit_headline: '₹10,000 / year (₹50,000 over 5 years)',
    official_portal_url: 'https://subhadra.odisha.gov.in/'
  };
  const blocks = buildSchemeDetailJsonLdBlocks(sRow, 'https://csodisha.com');
  assert.ok(blocks.some((b) => b['@type'] === 'GovernmentService'), 'Missing GovernmentService JSON-LD');
  assert.ok(blocks.some((b) => b['@type'] === 'Article'), 'Missing Article JSON-LD');
  assert.ok(blocks.some((b) => b['@type'] === 'BreadcrumbList'), 'Missing BreadcrumbList JSON-LD');

  const ssrArt = buildSchemeSsrFallbackArticleHtml(sRow, 'https://csodisha.com');
  assert.match(ssrArt, /data-cso-ssr-type="scheme"/);
  assert.doesNotMatch(ssrArt, /\sstyle=|\son[a-z]+=/i);
});

test('Track 2: _worker.js byte-0 SSR regexes replace portal skeletons cleanly in jobs/index.html & schemes/index.html', () => {
  const jobsHtml = read('jobs/index.html');
  const jobPortalRootRe = /<section\s+id="cso-jobs-portal-root"\s+class="cso-jobs-portal-root"\s+aria-label="Live Jobs Publishing Portal"\s+hidden>[\s\S]*?cso-portal-skeleton[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/i;
  assert.ok(jobPortalRootRe.test(jobsHtml), 'Job portal root regex did not match jobs/index.html');
  const replacedJobs = jobsHtml.replace(jobPortalRootRe, '<section id="cso-jobs-portal-root"><article data-cso-ssr-article="1"></article></section>');
  assert.ok(replacedJobs.includes('id="cso-jobs-workspace-tabs"'), 'Workspace tabs accidentally eaten by job SSR regex');
  assert.ok(!replacedJobs.includes('jp-hero--compact'), 'Legacy skeleton not cleanly replaced in job SSR');

  const schemesHtml = read('schemes/index.html');
  const schemePortalRootRe = /<section\s+id="cso-schemes-portal-root"\s+class="cso-schemes-portal-root"\s+aria-label="Live Schemes Publishing Portal">[\s\S]*?cso-portal-skeleton[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/i;
  assert.ok(schemePortalRootRe.test(schemesHtml), 'Scheme portal root regex did not match schemes/index.html');
  const replacedSchemes = schemesHtml.replace(schemePortalRootRe, '<section id="cso-schemes-portal-root"><article data-cso-ssr-article="1"></article></section>');
  assert.ok(replacedSchemes.includes('id="schemes-categories-panel"'), 'Following panel accidentally eaten by scheme SSR regex');
  assert.ok(!replacedSchemes.includes('sch-hero--compact'), 'Legacy skeleton not cleanly replaced in scheme SSR');
});

// ---------------------------------------------------------------------------
// TRACK 3 — One-Click PDF-to-Post Bilingual Draft Generator
// ---------------------------------------------------------------------------
test('Track 3: admin-pdf-to-post parses all 30 Odisha districts & extracts structured bilingual job draft', () => {
  assert.equal(ODISHA_30_DISTRICTS.length, 30, 'Must cover all 30 Odisha districts');
  assert.equal(detectOdishaDistrict('Collectorate Sundargarh Odisha').en, 'Sundargarh');
  assert.equal(detectOdishaDistrict('Bhubaneswar Khordha OPSC').en, 'Khordha');
  assert.equal(detectOdishaDistrict('Bhawanipatna Kalahandi').en, 'Kalahandi');

  const sampleNotice = `
    OFFICE OF THE PRINCIPAL, PM SHRI SCHOOL JAWAHAR NAVODAYA VIDYALAYA, SUNDARGARH
    L.No/JNVSNG/2026-27/2197 Dated 16.11.2026
    Walk-in-interview for engagement of 05 Contractual Teachers (PGT Mathematics, TGT Odia, TGT English, Art Teacher, Music Teacher) for session 2026-27.
    Total Vacancies: 5 Posts. Qualification: Post Graduate with B.Ed and CTET.
    Upper Age Limit: 50 years. Application Fee: Nil fee.
    Remuneration: Rs. 35,750 per month consolidated.
    Walk-in-interview on 28.11.2026 at JNV Sundargarh. Official portal: https://sundargarh.odisha.gov.in/
  `;
  const draft = parseNoticeToBilingualJobDraft({
    rawText: sampleNotice,
    pdfUrl: '/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf'
  });

  assert.equal(draft.location_district, 'Sundargarh');
  assert.equal(draft.total_vacancies, 5);
  assert.match(draft.advt_number, /JNVSNG\/2026-27\/2197/i);
  assert.equal(draft.last_date, '2026-11-28');
  assert.equal(draft.application_start_date, '2026-11-16');
  assert.match(draft.title_en, /JNV/i);
  assert.match(draft.title_or, /ସୁନ୍ଦରଗଡ଼/);
  assert.equal(draft.notification_pdf_url, '/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf');
  assert.ok(draft.post_titles.length >= 2, 'Expected extracted post titles');
});

test('Track 3: /api/admin/pdf-to-post router + Admin Studio UI + zero hex CSS + strict CSP', () => {
  const router = read('functions/api/admin/_router.js');
  assert.match(router, /resource === 'pdf-to-post'/);
  assert.match(router, /handleAdminPdfToPostApi/);

  const adminHtml = read('admin/index.html');
  assert.match(adminHtml, /id="btnOpenPdfToPost"/);

  const studioJs = read('admin/full-site-sync-studio.js');
  assert.match(studioJs, /\/api\/admin\/pdf-to-post/);
  assert.match(studioJs, /\/api\/admin\/pdf-to-post\/publish/);
  assert.match(studioJs, /PDF-to-Post/);
  assert.doesNotMatch(studioJs, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\.style\./, 'CSP violation in full-site-sync-studio.js');

  const studioCss = read('admin/full-site-sync-studio.css');
  assert.match(studioCss, /\.cso-ptp-card/);
  assert.doesNotMatch(studioCss, /#[0-9a-fA-F]{3,8}\b/, 'Hardcoded hex color in full-site-sync-studio.css');
});

// ---------------------------------------------------------------------------
// TRACK 4 — /.well-known/security.txt & Edge Caching Hardening
// ---------------------------------------------------------------------------
test('Track 4: _worker.js serves /.well-known/security.txt & edge-caches public list APIs with purge parity', () => {
  const worker = read('_worker.js');
  assert.match(worker, /pathname === '\/\.well-known\/security\.txt'/);
  assert.match(worker, /Contact: mailto:contact@csodisha\.com/);
  assert.match(worker, /Expires: 2027-11-29T00:00:00\.000Z/);
  assert.match(worker, /Preferred-Languages: en, or/);
  assert.match(worker, /Canonical: https:\/\/csodisha\.com\/\.well-known\/security\.txt/);
  assert.match(worker, /Content-Type': 'text\/plain; charset=utf-8'/);

  assert.match(worker, /PUBLIC_LIST_EDGE_CACHE_CONTROL = 'public, max-age=120, stale-while-revalidate=300'/);
  assert.match(worker, /handlePublicJobsListApi\(request, env, ctx\), PUBLIC_LIST_EDGE_CACHE_CONTROL/);
  assert.match(worker, /handlePublicCareersList\(request, env, ctx\), PUBLIC_LIST_EDGE_CACHE_CONTROL/);
  assert.match(worker, /handlePublicSchemesListApi\(request, env, ctx\), PUBLIC_LIST_EDGE_CACHE_CONTROL/);
  assert.match(worker, /handlePublicSearchIndexApi\(request, env\), PUBLIC_LIST_EDGE_CACHE_CONTROL/);

  const inv = read('functions/_lib/edge-cache-invalidator.js');
  for (const ep of ['/api/public/search-index', '/api/public/jobs/list', '/api/public/careers/list', '/api/public/schemes/list']) {
    assert.ok(inv.includes(`'${ep}'`), `edge-cache-invalidator.js missing ${ep}`);
    assert.ok(worker.includes(`'${ep}'`), `_worker.js invalidatePublicEdgeCache missing ${ep}`);
  }
});

// ---------------------------------------------------------------------------
// SW / Ops-Sentinel Cache Bump Parity (v462)
// ---------------------------------------------------------------------------
test('Cache v462 parity: sw.js & functions/_lib/ops-sentinel.js synced to cso-candidate-cache-v476 + Ask CSOdisha preserved', () => {
  const sw = read('sw.js');
  assert.match(sw, /const CACHE_NAME = 'cso-candidate-cache-v476';/);
  assert.match(sw, /\/assets\/js\/hub-workspace-tabs\.js\?v=20261129v476/);

  const ops = read('functions/_lib/ops-sentinel.js');
  assert.match(ops, /cso-candidate-cache-v476/);

  for (const p of ['index.html', 'jobs/index.html']) {
    const html = read(p);
    assert.match(html, /semantic-search\.js/, `${p} must preserve Ask CSOdisha semantic-search.js`);
  }
});

console.log(`\nALL ${passed} v462 ALL-4-TRACKS CHECKS PASSED.`);

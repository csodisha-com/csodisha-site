import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Load CSOSchemesFinder in a clean VM and test D1 field mapping + deduplication
const finderSrc = read('assets/js/schemes-eligibility-finder.js');
const sandbox = {
  window: {},
  document: {
    readyState: 'loading',
    addEventListener: () => {},
  },
  fetch: async () => ({ ok: true, json: async () => ({ articles: [] }) }),
  localStorage: { getItem: () => null, setItem: () => {} },
  URLSearchParams,
  console,
  setTimeout,
  clearTimeout,
};
sandbox.window = sandbox;
vm.runInNewContext(finderSrc, sandbox);
const finder = sandbox.window.CSOSchemesFinder;
assert.ok(finder && typeof finder.mergeSchemesCatalog === 'function', 'CSOSchemesFinder.mergeSchemesCatalog must be exported');
assert.ok(typeof finder.mapD1SchemeRecord === 'function', 'CSOSchemesFinder.mapD1SchemeRecord must be exported');

const mockD1Articles = [
  {
    id: 1,
    slug: 'subhadra-yojana-odisha-women-dbt',
    title_en: 'SUBHADRA Yojana (Odisha Women Financial Assistance)',
    title_or: 'ସୁଭଦ୍ରା ଯୋଜନା',
    summary_en: '₹50,000 over 5 years in two ₹5,000 DBT instalments per year for eligible Odisha women aged 21–60.',
    department_en: 'Women & Child Development Dept, Govt of Odisha',
    benefit_amount_summary: '₹10,000/year (₹50,000 total)',
    target_beneficiaries: 'Women aged 21–60 years (NFSA/SFSS or income ≤ ₹2.5L)',
    max_annual_income: 250000,
    required_documents: ['Aadhaar', 'Bank DBT', 'NFSA/Income Cert'],
    official_apply_url: 'https://subhadra.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 2,
    slug: 'cm-kisan-yojana-odisha',
    title_en: 'CM-KISAN Yojana Odisha (KALIA + Farmer Assistance)',
    summary_en: '₹4,000/year in two instalments for small/marginal farmers and ₹12,500 for landless agricultural households.',
    department_en: 'Agriculture & Farmers Empowerment Dept, Odisha',
    benefit_amount_summary: '₹4,000/year / ₹12,500',
    target_beneficiaries: 'Small, marginal & landless agricultural households',
    max_annual_income: 200000,
    required_documents: ['Aadhaar', 'Land/RoR', 'Bank Passbook'],
    official_apply_url: 'https://cmkisan.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 3,
    slug: 'gopabandhu-jan-arogya-yojana',
    title_en: 'Gopabandhu Jan Arogya Yojana (GJAY)',
    summary_en: 'Cashless healthcare cover up to ₹5 lakh/family (₹10 lakh for women members).',
    department_en: 'Health & Family Welfare Dept, Odisha',
    benefit_amount_summary: '₹5L / ₹10L Cashless Cover',
    target_beneficiaries: 'NFSA / SFSS cardholder families in Odisha',
    official_apply_url: 'https://gjay.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 4,
    slug: 'madhu-babu-pension-yojana',
    title_en: 'Madhu Babu Pension Yojana (MBPY)',
    summary_en: 'Monthly social security pension for elderly, widows, and PwD citizens.',
    department_en: 'SSEPD Dept, Govt of Odisha',
    benefit_amount_summary: '₹1,000 – ₹3,500/month',
    target_beneficiaries: 'Elderly (60+), Widows, PwD in Odisha',
    official_apply_url: 'https://ssepd.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 5,
    slug: 'odisha-state-scholarship-post-matric',
    title_en: 'Odisha State Scholarship Portal (Post-Matric & Pre-Matric)',
    summary_en: 'Annual tuition + maintenance scholarship for SC, ST, OBC, SEBC, and EBC students.',
    department_en: 'ST & SC Development / Higher Education Dept',
    benefit_amount_summary: 'Up to ₹15,000+/year',
    target_beneficiaries: 'SC/ST/OBC/SEBC/EBC students in Odisha',
    official_apply_url: 'https://scholarship.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 6,
    slug: 'nirman-shramik-kalyan-yojana',
    title_en: 'Nirman Shramik Kalyan Yojana (OBOCWWB)',
    summary_en: 'Education, marriage, maternity, and tool-kit grants for registered construction workers.',
    department_en: 'Labour & ESI Dept, Govt of Odisha',
    benefit_amount_summary: '₹2,000 – ₹50,000 grants',
    target_beneficiaries: 'Registered building & construction workers',
    official_apply_url: 'https://nirmanshramik.odisha.gov.in/',
    status: 'published',
  },
  {
    id: 7,
    slug: 'mamata-yojana-odisha',
    title_en: 'MAMATA Yojana (Maternal & Infant Nutrition DBT)',
    summary_en: '₹10,000 conditional cash transfer for pregnant and lactating women in Odisha.',
    department_en: 'Women & Child Development Dept, Odisha',
    benefit_amount_summary: '₹10,000 DBT',
    target_beneficiaries: 'Pregnant & lactating women (19+ yrs)',
    official_apply_url: 'https://wcd.odisha.gov.in/',
    status: 'published',
  },
];

const merged = finder.mergeSchemesCatalog(finder.FLAGSHIP_SCHEMES, mockD1Articles);
assert.ok(merged.length >= 7, 'Merged catalog should contain all built-in + unique D1 schemes');

// Zero generic "Odisha Scheme" fallback titles
const genericCards = merged.filter((s) => /odisha scheme/i.test(s.name_en || '') || !s.name_en || !s.benefit_en || !s.summary_en);
assert.equal(genericCards.length, 0, 'Must have ZERO generic "Odisha Scheme" placeholder cards');

// Zero duplicate flagship entries (SUBHADRA, CM-KISAN, GJAY, MBPY, Post-Matric)
const subhadraMatches = merged.filter((s) => /subhadra/i.test(s.name_en || ''));
const cmKisanMatches = merged.filter((s) => /cm-?kisan/i.test(s.name_en || ''));
const gjayMatches = merged.filter((s) => /gopabandhu|gjay/i.test(s.name_en || ''));
const mbpyMatches = merged.filter((s) => /madhu babu|mbpy/i.test(s.name_en || ''));
const scholarshipMatches = merged.filter((s) => /post-?matric|state scholarship/i.test(s.name_en || ''));
assert.equal(subhadraMatches.length, 1, 'SUBHADRA must not be duplicated');
assert.equal(cmKisanMatches.length, 1, 'CM-KISAN must not be duplicated');
assert.equal(gjayMatches.length, 1, 'GJAY must not be duplicated');
assert.equal(mbpyMatches.length, 1, 'MBPY must not be duplicated');
assert.equal(scholarshipMatches.length, 1, 'Post-Matric Scholarship must not be duplicated');

// Every card must have real /schemes/<slug> detail_url and official .gov.in URL
for (const item of merged) {
  assert.ok(item.detail_url && item.detail_url.startsWith('/schemes/'), `Expected /schemes/<slug> detail_url on ${item.id}, got ${item.detail_url}`);
  assert.ok(item.official_url && item.official_url.includes('.gov.in'), `Expected .gov.in official_url on ${item.id}, got ${item.official_url}`);
}

// Non-flagship D1 schemes must retain their real D1 titles & departments
const nirman = merged.find((s) => s.slug === 'nirman-shramik-kalyan-yojana');
assert.ok(nirman && nirman.name_en.includes('Nirman Shramik'), 'D1 scheme must preserve real title_en');
assert.ok(nirman.department_en && nirman.department_en.includes('Labour'), 'D1 scheme must preserve real department_en');

// 2. Verify schemes/index.html unified workspace tabs & SSR regex compatibility
const schemesHtml = read('schemes/index.html');
const wsStart = schemesHtml.indexOf('id="cso-schemes-workspace-tabs"');
const wsEnd = schemesHtml.indexOf('</section><!-- /#cso-schemes-workspace-tabs -->');
const wsBlock = wsStart !== -1 && wsEnd !== -1 ? schemesHtml.slice(wsStart, wsEnd) : schemesHtml.slice(wsStart);
assert.ok(wsStart !== -1, 'schemes/index.html must contain #cso-schemes-workspace-tabs');
assert.ok(wsBlock.includes('id="cso-schemes-portal-root"'), '#cso-schemes-portal-root must live inside #cso-schemes-workspace-tabs');
assert.equal((wsBlock.match(/data-hwt-tab="/g) || []).length, 3, 'Must have 3 segmented workspace tabs');
assert.ok(wsBlock.includes('data-hwt-expand-all'), 'Show All Expanded toggle must remain present');
assert.ok(schemesHtml.includes('semantic-search.js'), 'Ask CSOdisha semantic-search.js must be preserved');

// Verify _worker.js schemePortalRootRe still matches schemes/index.html
const workerSrc = read('_worker.js');
const reMatch = workerSrc.match(/const schemePortalRootRe = (\/.*\/[gimsuy]*);/);
assert.ok(reMatch, '_worker.js must define schemePortalRootRe');
const lastSlash = reMatch[1].lastIndexOf('/');
const patternBody = reMatch[1].slice(1, lastSlash);
const flags = reMatch[1].slice(lastSlash + 1);
const schemePortalRootRe = new RegExp(patternBody, flags);
assert.ok(schemePortalRootRe.test(schemesHtml), 'schemes/index.html must match _worker.js schemePortalRootRe for /schemes/<slug> SSR');

// 3. Verify CSS 3-col max-width 1280px grids, flex height 100% cards, margin-top auto footers, and zero hex in .cso-sef-*
const styleCss = read('assets/style.css');
const portalCss = read('assets/css/schemes-portal.css');
const sefBlock = styleCss.slice(styleCss.indexOf('.cso-sef-grid {'), styleCss.indexOf('/* --- End Schemes Eligibility Finder'));
assert.ok(sefBlock.includes('minmax(min(100%, 340px), 1fr)'), '.cso-sef-grid must use 340px minmax');
assert.ok(sefBlock.includes('max-width: 1280px'), '.cso-sef-grid must cap width at 1280px');
assert.ok(sefBlock.includes('flex-direction: column') && sefBlock.includes('height: 100%'), '.cso-sef-item must stretch full height');
assert.ok(sefBlock.includes('margin-top: auto'), '.cso-sef-item-foot must align flush at bottom');
assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(sefBlock), false, '.cso-sef-* CSS must use var(--cso-*) tokens with zero hex colors');

const spGridBlock = portalCss.slice(portalCss.indexOf('.sp-grid {'), portalCss.indexOf('.sp-card-top {'));
assert.ok(spGridBlock.includes('minmax(min(100%, 340px), 1fr)'), '.sp-grid must use 340px minmax');
assert.ok(spGridBlock.includes('max-width: 1280px'), '.sp-grid must cap width at 1280px');
assert.ok(spGridBlock.includes('height: 100%'), '.sp-scheme-card must have height: 100%');
assert.ok(portalCss.includes('.sp-scheme-foot') && portalCss.includes('margin-top: auto'), '.sp-scheme-foot must use margin-top: auto');

// 4. Strict CSP check across modified JS & HTML
for (const file of [
  'assets/js/schemes-eligibility-finder.js',
  'assets/js/schemes-portal.js',
  'assets/js/hub-workspace-tabs.js',
]) {
  const code = read(file);
  assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(code), false, `${file} must not use innerHTML/outerHTML/insertAdjacentHTML`);
  assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(code), false, `${file} must not use .style.*`);
}
assert.equal(/\sstyle\s*=|\son[a-z]+\s*=/i.test(schemesHtml), false, 'schemes/index.html must not contain inline style= or on*= attributes');

// 5. SW & ops-sentinel cache version sync
const swSrc = read('sw.js');
const sentinelSrc = read('functions/_lib/ops-sentinel.js');
assert.ok(swSrc.includes("CACHE_NAME = 'cso-candidate-cache-v471'"), 'sw.js must use cso-candidate-cache-v471');
assert.ok(sentinelSrc.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v471'"), 'ops-sentinel.js must use cso-candidate-cache-v471');

console.log('✅ test-schemes-hub-fix-v465.mjs: all assertions passed');

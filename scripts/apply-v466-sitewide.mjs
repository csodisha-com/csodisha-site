#!/usr/bin/env node
/**
 * v466 site-wide pass: prune retired widgets, rewrite retired hub links to canonical routes,
 * and attach the v466 design system + canonical navigation to every public page.
 * Idempotent. Run: node scripts/apply-v466-sitewide.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V = '20261129v483';

export const DELETED_WIDGET_JS = [
  'orsp-salary-estimator', 'income-tax-takehome-estimator', 'pay-arrear-calculator', 'retirement-corpus-calculator',
  'macp-progression-simulator', 'employee-advance-gpf-calculator', 'transfer-tada-calculator', 'service-rules-pension-guide',
  'application-status-grievance-tracker', 'gk-flashcard-deck', 'offline-toolkit-hub', 'mock-tests-hub', 'qr-flyer-generator',
  'multi-post-eligibility-matrix', 'subscription-alert-hub', 'candidate-watchlist', 'saved-alerts-drawer', 'weekly-digest-composer',
  'tools-quick-jump-directory'
];
export const DELETED_ROOT_IDS = [
  'cso-orsp-salary-estimator-root', 'cso-income-tax-takehome-root', 'cso-pay-arrear-calculator-root', 'cso-retirement-corpus-root',
  'cso-macp-progression-simulator-root', 'cso-employee-advance-gpf-root', 'cso-transfer-tada-calculator-root', 'cso-service-rules-guide-root',
  'cso-application-grievance-root', 'cso-gk-flashcard-deck-root', 'cso-offline-toolkit-hub-root', 'cso-mock-tests-hub-root',
  'cso-qr-flyer-generator-root', 'cso-multi-post-eligibility-root', 'cso-subscription-alert-hub-root', 'cso-weekly-digest-composer-root',
  'cso-tools-quick-jump-root'
];
export const RETIRED_DIRS = ['exams', 'results', 'admissions', 'scholarships', 'mock-tests', 'odisha-special', 'tools'];
const LINK_MAP = [
  [/^\/exams\/?(#.*)?$/, '/study-library/exams-results/'],
  [/^\/results\/?(#.*)?$/, '/study-library/exams-results/'],
  [/^\/admissions\/?(#.*)?$/, '/study-library/exams-results/'],
  [/^\/scholarships\/?(#.*)?$/, '/schemes/'],
  [/^\/mock-tests\/?(#.*)?$/, '/study-library/'],
  [/^\/odisha-special\/?(#.*)?$/, '/utilities/#odisha-atlas'],
  [/^\/tools\/?(#.*)?$/, '/utilities/'],
  [/^\/jobs-careers\/?(#.*)?$/, '/jobs/']
];

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'backups', 'admin', 'docs', 'scripts', '.wrangler', 'functions', 'migrations', 'src'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function rewriteHref(h) {
  for (const [re, to] of LINK_MAP) if (re.test(h)) return to;
  return h;
}

export function transform(html) {
  let s = html;
  const jsAlt = DELETED_WIDGET_JS.join('|');
  s = s.replace(new RegExp(`[ \\t]*<script[^>]*src="[^"]*/(?:${jsAlt})\\.js[^"]*"[^>]*></script>[ \\t]*\\r?\\n?`, 'g'), '');
  for (const id of DELETED_ROOT_IDS) {
    s = s.replace(new RegExp(`[ \\t]*<(section|div)[^>]*id="${id}"[^>]*>\\s*</\\1>[ \\t]*\\r?\\n?`, 'g'), '');
  }
  s = s.replace(/href="(\/[^"#?]*(?:#[^"]*)?)"/g, (m, h) => `href="${rewriteHref(h)}"`);
  s = s.replace(/\?v=20261129v4(?:7[6789]|8[012])/g, `?v=${V}`).replace(/cso-candidate-cache-v4(?:7[6789]|8[012])/g, 'cso-candidate-cache-v483');
  const isPublicShell = /shared-header\.js|assets\/app\.js/.test(s);
  if (isPublicShell && !s.includes('cso-nav-v466.js')) {
    s = s.replace('</head>', `  <link rel="stylesheet" href="/assets/css/cso-v466.css?v=${V}">\n  <script src="/assets/js/cso-nav-v466.js?v=${V}" defer></script>\n</head>`);
  }
  return s;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let changed = 0;
  for (const file of walk(ROOT)) {
    const before = fs.readFileSync(file, 'utf8');
    const after = transform(before);
    if (after !== before) { fs.writeFileSync(file, after); changed += 1; }
  }
  console.log('HTML files updated:', changed);
  for (const n of DELETED_WIDGET_JS) {
    const p = path.join(ROOT, 'assets/js', `${n}.js`);
    if (fs.existsSync(p)) { fs.unlinkSync(p); console.log('deleted', `assets/js/${n}.js`); }
  }
  for (const d of RETIRED_DIRS) {
    const p = path.join(ROOT, d);
    if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true, force: true }); console.log('removed dir', d + '/'); }
  }
}

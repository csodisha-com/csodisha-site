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

console.log('Running v470 Admin-Public 1:1 Mirror & Sync Suite...');

const adminHtml = read('admin/index.html');
const adminJs = read('admin/admin.js');
const lazyJs = read('admin/lazy-suite-loader.js');
const modJs = read('admin/modules-restored.js');
const cmdJs = read('admin/command-suite.js');
const cmdCss = read('admin/command-suite.css');
const shellCss = read('admin/admin-shell-v463.css');
const jobsJs = read('admin/jobs-publishing-studio.js');
const jobsCss = read('admin/jobs-publishing-studio.css');
const fnCmd = read('functions/_lib/command-suite.js');
const fnSync = read('functions/_lib/admin-full-site-sync.js');
const fnPdf = read('functions/_lib/admin-pdf-to-post.js');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

test('1. Zero retired legacy admin tabs, scripts, or quick-publish routes remain', () => {
  for (const bad of ['edu-resources-batch1.css', 'edu-resources-batch1.js', 'mock-tests/new', 'current-affairs/new']) {
    assert.equal(adminHtml.includes(bad), false, `admin/index.html must not contain ${bad}`);
  }
  assert.equal(/edu-resources-batch\d\.js/.test(lazyJs), false, 'admin/lazy-suite-loader.js must not load retired edu-resources-batch*.js');
  assert.equal(adminJs.includes('mock_tests'), false, 'admin/admin.js must not reference retired mock_tests');
  assert.equal(modJs.includes('mock-tests/new') || modJs.includes('current-affairs/new'), false, 'admin/modules-restored.js must not reference retired mock-tests/new or current-affairs/new');
});

test('2. 8-Hub Mirror + Media/PDF Vault + Broadcast & QR Studio present in /admin/', () => {
  for (const label of [
    'Overview &amp; Live Monitor',
    'Homepage',
    'Jobs',
    'Careers',
    'Schemes &amp; Benefits',
    'Study Library',
    'Utilities',
    'Community',
    'About &amp; Legal',
  ]) {
    assert.ok(adminHtml.includes(label) || adminJs.includes(label.replace(/&amp;/g, '&')), `Admin must include hub label: ${label}`);
  }
  assert.ok(adminJs.includes('openUtilitiesStudio'), 'admin/admin.js must wire openUtilitiesStudio()');
  assert.ok(adminJs.includes('openBroadcastStudio'), 'admin/admin.js must wire openBroadcastStudio()');
  assert.ok(adminHtml.includes('id="cso-broadcast-studio-root"'), 'admin/index.html must gate Broadcast & QR Studio in #cso-broadcast-studio-root');
  assert.ok(adminHtml.includes('/admin/qr-flyer-generator.js') && adminHtml.includes('/admin/weekly-digest-composer.js'), 'QR Flyer & Weekly Digest must remain inside /admin/');
  for (const sub of ['Syllabus', 'PYQ', 'Notes', 'Exams']) {
    assert.ok(adminJs.includes(sub) || read('admin/study-publishing-studio.js').includes(sub), `Study Library admin must include subpage ${sub}`);
  }
});

test('3. Add/Existing/Edit/Preview/Publish/Monitor controls & 6-category D1 telemetry wired', () => {
  assert.ok(cmdJs.includes('renderLiveMonitor'), 'admin/command-suite.js must render Live Monitor');
  assert.ok(fnCmd.includes('closing_soon') && fnCmd.includes('community_moderation'), 'functions/_lib/command-suite.js must emit 6-category closing_soon & community_moderation telemetry');
  assert.ok(jobsJs.includes('openLivePreviewModal') && jobsJs.includes('triggerFullSiteJobSync'), 'admin/jobs-publishing-studio.js must wire Live Preview Modal & Full Site Job Sync');
  assert.ok(fnSync.includes('purgeFullSiteCaches') && fnSync.includes('syncAndPurgeJobPublish'), 'functions/_lib/admin-full-site-sync.js must export purgeFullSiteCaches & syncAndPurgeJobPublish');
});

test('4. Reserved job-slug collision protection active in client & server', () => {
  const RESERVED = ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships'];
  assert.ok(jobsJs.includes('sanitizeJobSlugClient'), 'admin/jobs-publishing-studio.js must define sanitizeJobSlugClient');
  assert.ok(fnPdf.includes('sanitizeJobSlug'), 'functions/_lib/admin-pdf-to-post.js must define sanitizeJobSlug');
  for (const slug of RESERVED) {
    assert.ok(jobsJs.includes(`'${slug}'`), `admin/jobs-publishing-studio.js must guard reserved slug '${slug}'`);
    assert.ok(fnPdf.includes(`'${slug}'`), `functions/_lib/admin-pdf-to-post.js must guard reserved slug '${slug}'`);
  }
});

test('5. Strict CSP & 100% var(--cso-*) tokens (zero hex) across v470 admin files', () => {
  assert.equal(/\sstyle\s*=\s*["']|\son[a-z]+\s*=/i.test(adminHtml), false, 'admin/index.html must comply with strict CSP');
  for (const jsRel of ['admin/admin.js', 'admin/command-suite.js', 'admin/jobs-publishing-studio.js', 'admin/lazy-suite-loader.js', 'admin/modules-restored.js']) {
    const src = read(jsRel);
    assert.equal(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/.test(src), false, `${jsRel} must not use innerHTML/outerHTML/insertAdjacentHTML`);
    assert.equal(/\.style\.[a-zA-Z]+\s*=/.test(src), false, `${jsRel} must not mutate .style.*`);
  }
  for (const cssRel of ['admin/admin-shell-v463.css', 'admin/command-suite.css', 'admin/jobs-publishing-studio.css']) {
    const css = read(cssRel);
    assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, `${cssRel} must use var(--cso-*) tokens with zero hex colors`);
  }
});

test('6. SW v470 & /admin/ network-only bypass + ops-sentinel parity', () => {
  assert.ok(swJs.includes("CACHE_NAME = 'cso-candidate-cache-v477'"), 'sw.js must use cso-candidate-cache-v477');
  assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v477'"), 'ops-sentinel.js must use cso-candidate-cache-v477');
  assert.ok(swJs.includes("url.pathname.startsWith('/admin')"), 'sw.js must bypass /admin* strictly');
});

console.log(`\nALL ${passed} v470 ADMIN-PUBLIC MIRROR & SYNC CHECKS PASSED.`);

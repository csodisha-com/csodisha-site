#!/usr/bin/env node
/**
 * v440 Test Suite — Interactive Odisha Govt Job & Exam
 * Weekly Digest Card & Bulletin Composer (/updates/ & /admin/)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const jsCode = read('assets/js/weekly-digest-composer.js');
const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(jsCode, sandbox);
const api = sandbox.window.CSOWeeklyDigestComposer;

assert.ok(api, 'window.CSOWeeklyDigestComposer must be exposed');
assert.equal(api.VERSION, 'v440');
assert.equal(api.ROOT_ID, 'cso-weekly-digest-composer-root');
assert.equal(api.PREFS_KEY, 'cso_weekly_digest_prefs_v1');
assert.equal(api.SECTION_META.length, 4, 'Must define 4 editorial bulletin sections');
assert.equal(api.FALLBACK_ITEMS, undefined, 'v464: zero hardcoded synthetic FALLBACK_ITEMS');

const FIXTURE_ITEMS = [
  { id: 'u1', bucket: 'urgent', org: 'MMU', titleEn: 'MMU Bhawanipatna ITEP Walk-in', titleOr: 'MMU ଭବାନୀପାଟଣା ITEP', deadline: '2026-12-10', url: 'https://csodisha.com/jobs/' },
  { id: 'n1', bucket: 'new-jobs', org: 'HIMS', titleEn: 'Shailabala College Cuttack ITEP', titleOr: 'ଶୈଳବାଳା କଲେଜ ITEP', deadline: '2026-12-01', url: 'https://csodisha.com/jobs/' },
  { id: 'e1', bucket: 'exams-admit', org: 'CBSE', titleEn: 'CBSE CTET Dec 2026 Admit Card', titleOr: 'CBSE CTET ଆଡମିଟ୍ କାର୍ଡ', deadline: '2026-12-13', url: 'https://csodisha.com/exams/' },
  { id: 'r1', bucket: 'results-keys', org: 'BSE Odisha', titleEn: 'BSE Odisha OSSTET Result 2026', titleOr: 'OSSTET ଫଳାଫଳ ୨୦୨୬', deadline: '2026-12-02', url: 'https://csodisha.com/results/' }
];

// 1. Verify EN Telegram Markdown format & 4-section grouping
const tgEn = api.composeWeeklyDigestBulletin({
  items: FIXTURE_ITEMS,
  language: 'en',
  channelFormat: 'telegram',
  windowDays: 7,
  editionTitle: 'Odisha Weekly Digest #44',
  customHighlight: 'MMU ITEP closing soon!'
});
assert.equal(tgEn.sections.length, 4, 'Fixture items must populate all 4 editorial sections');
assert.ok(tgEn.formattedText.includes('### 🗞️ Odisha Weekly Digest #44'));
assert.ok(tgEn.formattedText.includes('MMU ITEP closing soon!'));
assert.ok(tgEn.formattedText.includes('](https://csodisha.com/'));

// 2. Verify Odia WhatsApp format
const waOr = api.composeWeeklyDigestBulletin({
  items: FIXTURE_ITEMS,
  language: 'or',
  channelFormat: 'whatsapp',
  windowDays: 14
});
assert.ok(waOr.formattedText.includes('୭ ଦିନ ମଧ୍ୟରେ ଶେଷ'));
assert.ok(waOr.formattedText.includes('▸ *'));

// 3. Verify Bilingual Printable Wall-Chart format + empty state when items=[]
const wcBi = api.composeWeeklyDigestBulletin({
  items: FIXTURE_ITEMS,
  language: 'bilingual',
  channelFormat: 'wallchart',
  windowDays: 30
});
assert.ok(wcBi.formattedText.includes('=================================================='));
assert.ok(wcBi.formattedText.includes('Closing Within 7 Days') && wcBi.formattedText.includes('୭ ଦିନ ମଧ୍ୟରେ'));
const emptyDigest = api.composeWeeklyDigestBulletin({ items: [], language: 'bilingual' });
assert.equal(emptyDigest.totalItems, 0);
assert.ok(emptyDigest.formattedText.includes('No active D1 notices'));

// 4. CSP, /updates/ + /admin/ mounts, 4-theme CSS & SW/ops-sentinel v440 sync
assert.ok(!/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML/i.test(jsCode));
assert.ok(!/\.style\.[a-zA-Z]+\s*=/.test(jsCode));

for (const htmlPath of ['updates/index.html', 'admin/index.html']) {
  const html = read(htmlPath);
  assert.equal((html.match(/id=["']cso-weekly-digest-composer-root["']/g) || []).length, 1, `${htmlPath} must mount #cso-weekly-digest-composer-root`);
  assert.ok(html.includes('/assets/js/weekly-digest-composer.js?v=20261129v464'));
}

const updatesHtml = read('updates/index.html');
assert.ok(!/\son[a-z]+\s*=/i.test(updatesHtml) && !/\sstyle\s*=/i.test(updatesHtml));

const css = read('assets/style.css');
const blk = css.slice(css.indexOf('v438 / v439 / v440: Document Pack Validator'));
assert.ok(blk.includes('.cso-wdc-card') && blk.includes('var(--cso-') && !/#[0-9a-fA-F]{3,8}\b/.test(blk));

const sw = read('sw.js');
assert.ok(sw.includes("CACHE_NAME = 'cso-candidate-cache-v464'"));
assert.ok(sw.includes('/assets/js/weekly-digest-composer.js?v=20261129v464'));

const ops = read('functions/_lib/ops-sentinel.js');
assert.ok(ops.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v464'"));

console.log('✅ v440 Odisha Govt Weekly Digest Card & Bulletin Composer tests passed!');

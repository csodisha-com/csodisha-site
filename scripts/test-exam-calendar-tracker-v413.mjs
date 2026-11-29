#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

console.log('=== v413 Interactive Odisha Exam Calendar & Admit Card Tracker Audit ===');

const ectSrc = read('assets/js/exam-calendar-tracker.js');
const examsHtml = read('exams/index.html');
const styleCss = read('assets/style.css');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

const sandbox = { window: {}, globalThis: {}, console };
vm.runInNewContext(ectSrc, sandbox);
const ECT = sandbox.window.CSOExamCalendarTracker;
assert.ok(ECT, 'window.CSOExamCalendarTracker must be exported');
assert.ok(['v413', 'v464'].includes(ECT.version));
assert.equal(ECT.PREFS_KEY, 'cso_exam_calendar_prefs_v1');
assert.equal(ECT.CURATED_SCHEDULE, undefined, 'v464: zero hardcoded synthetic CURATED_SCHEDULE');

// 1. Verify D1 merge & filtering produce valid month buckets & milestones
const FIXTURE_SCHEDULE = [
  { id: 'f1', slug: 'ctet-dec-2026', title_en: 'CBSE CTET December 2026', title_or: 'CBSE CTET', board: 'central', board_label: 'CBSE', month_bucket: '2026-12', stage: 'admit_card_live', admit_card_window: 'Live', exam_date_label: '12 Dec 2026' },
  { id: 'f2', slug: 'ugc-net-dec-2026', title_en: 'NTA UGC NET December 2026', title_or: 'NTA UGC NET', board: 'central', board_label: 'NTA', month_bucket: '2026-12', stage: 'admit_card_live', admit_card_window: 'Live', exam_date_label: '14 Dec 2026' },
  { id: 'f3', slug: 'oprb-si-2026', title_en: 'Odisha Police SI Exam', title_or: 'OPRB SI', board: 'oprb', board_label: 'OPRB', month_bucket: '2026-12', stage: 'upcoming_exam', admit_card_window: 'Dec', exam_date_label: '26 Dec 2026' },
  { id: 'f4', slug: 'ossc-4273', title_en: 'OSSC Combined Advt 4273', title_or: 'OSSC 4273', board: 'ossc', board_label: 'OSSC', month_bucket: '2026-11', stage: 'admit_card_live', admit_card_window: 'Live', exam_date_label: '20 Jan 2027' }
];

const merged = ECT.mergeD1Items(FIXTURE_SCHEDULE, [
  { slug: 'ossc-new-exam-2027', title: 'OSSC Junior Clerk Exam 2027 Admit Card', deadline_iso: '2027-02-18', published_at: '2026-11-26', url: '/jobs/ossc-new-exam-2027' }
]);
assert.equal(merged.length, 5, 'mergeD1Items must append unseen D1 exam items');
assert.equal(merged[4].month_bucket, '2027-02-03');
assert.equal(merged[4].board, 'ossc');
assert.equal(merged[4].stage, 'admit_card_live');

// 2. Verify deterministic filtering by month, board, stage & keyword
const decExams = ECT.filterSchedule(FIXTURE_SCHEDULE, { month: '2026-12' });
assert.equal(decExams.length, 3, 'December 2026 must contain 3 fixture exams');

const oprbExams = ECT.filterSchedule(FIXTURE_SCHEDULE, { board: 'oprb' });
assert.equal(oprbExams.length, 1);
assert.ok(oprbExams[0].title_en.includes('Odisha Police SI'));

const admitLive = ECT.filterSchedule(FIXTURE_SCHEDULE, { stage: 'admit_card_live' });
assert.ok(admitLive.length >= 3, 'Must filter Admit Card / City Slip Live exams');

const kwSearch = ECT.filterSchedule(FIXTURE_SCHEDULE, { query: '4273' });
assert.equal(kwSearch.length, 1);
assert.equal(kwSearch[0].board, 'ossc');

const cd = ECT.computeExamCountdown('2026-12-12', new Date('2026-11-27T08:00:00Z'));
assert.equal(cd, 15, 'IST countdown from 2026-11-27 to 2026-12-12 must be 15 days');

// 3. Markup, Strict CSP, 4-Theme CSS & v413 Cache Sync
assert.match(examsHtml, /id="cso-exam-calendar-tracker-root"/, 'exams/index.html must mount #cso-exam-calendar-tracker-root');
assert.match(examsHtml, /\/assets\/js\/exam-calendar-tracker\.js\?v=20261129v479/, 'exams/index.html must load exam-calendar-tracker.js?v=20261129v479');
assert.ok(!/\sstyle="/i.test(examsHtml), 'exams/index.html must have zero inline style attributes');
assert.ok(!/\son[a-z]+="/i.test(examsHtml), 'exams/index.html must have zero inline on* handlers');
assert.ok(!ectSrc.includes('.innerHTML') && !ectSrc.includes('.outerHTML') && !ectSrc.includes('insertAdjacentHTML') && !ectSrc.includes('.style.'), 'exam-calendar-tracker.js must obey strict CSP');

const v413CssIdx = styleCss.indexOf('v413: Interactive Odisha Exam Calendar & Admit Card Tracker');
assert.ok(v413CssIdx !== -1, 'assets/style.css must contain v413 Exam Calendar CSS block');
const v413Css = styleCss.slice(v413CssIdx);
assert.ok(v413Css.includes('.cso-ect-card') && v413Css.includes('var(--cso-surface-elevated)') && v413Css.includes('var(--cso-ink)'), 'v413 CSS must use semantic --cso-* tokens');
assert.ok(v413Css.includes('min-height: 44px'), 'v413 CSS must enforce >=44px touch targets');
assert.ok(v413Css.includes('prefers-reduced-motion: reduce'), 'v413 CSS must respect prefers-reduced-motion');
assert.ok(v413Css.includes('@media print'), 'v413 CSS must include @media print support');
assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(v413Css), 'v413 CSS block must have zero hardcoded hex values');

assert.ok(swJs.includes("CACHE_NAME = 'cso-candidate-cache-v479'"), 'sw.js CACHE_NAME must be v413');
assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v479'"), 'ops-sentinel.js ACTIVE_SW_CACHE_VERSION must be v413');

console.log('✅ v413 Interactive Odisha Exam Calendar & Admit Card Tracker Audit PASSED');

#!/usr/bin/env node
/**
 * v461 Regression Test Suite — Full-Site Content Audit, 8-Folder Admin Studio Explorer & Idempotent D1 Sync
 * Verifies:
 *  1. All 8 concerned website content folders map cleanly to live D1 tables & public routes.
 *  2. Idempotent sync/merge (POST /api/admin/content-sync) merges 18 Career Roadmaps,
 *     Odisha Special Atlas/GK, 7 Exam Tracks/Syllabi, Results/Admissions Guides & 12 Schemes/Scholarships
 *     with zero duplicates and preserves subsequent Admin Studio quick-edits.
 *  3. Quick-edit PATCH /api/admin/content-sync/item updates D1, returns View Live URL & X-CSO-Cache-Purged: 1.
 *  4. careers-roadmap-library.js mergeD1OverBuiltin preserves rich milestones while honoring D1 edits without duplicates.
 *  5. /api/public/search-index includes synced careers, schemes, study modules, guides & jobs.
 *  6. Admin UI (admin/full-site-sync-studio.js + .css + admin/index.html) enforces strict CSP,
 *     100% var(--cso-*) tokens (zero hex), preserves 10-folder Studio contracts, and preserves Ask CSOdisha bar.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

import {
  ADMIN_8_CONTENT_FOLDERS,
  syncWebsiteContentToD1,
  getAdminFullSiteOverview,
  handleAdminContentSyncApi
} from '../functions/_lib/admin-full-site-sync.js';
import { handlePublicSearchIndexApi } from '../functions/_lib/public-search-index.js';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

console.log('=== v461 Full-Site Content Sync & 8-Folder Admin Explorer Audit ===');

const adminHtml = read('admin/index.html');
const indexHtml = read('index.html');
const jobsHtml = read('jobs/index.html');
const syncStudioJs = read('admin/full-site-sync-studio.js');
const syncStudioCss = read('admin/full-site-sync-studio.css');
const roadmapLibJs = read('assets/js/careers-roadmap-library.js');
const routerJs = read('functions/api/admin/_router.js');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

// 1. Strict CSP, 4-theme var(--cso-*) tokens & Permanent Ask CSOdisha Bar checks
assert.ok(!/\sstyle\s*=\s*["']/i.test(adminHtml), 'admin/index.html: zero inline style attributes');
assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(adminHtml), 'admin/index.html: zero inline on* attributes');
assert.ok(!/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(syncStudioJs), 'full-site-sync-studio.js: zero unsafe HTML sinks');
assert.ok(!/\.style\.[a-zA-Z]/.test(syncStudioJs), 'full-site-sync-studio.js: zero .style.* mutations');
assert.ok(!/\bon(click|change|input|submit|keydown)\s*=/.test(syncStudioJs), 'full-site-sync-studio.js: zero inline on* handlers');
assert.ok(syncStudioCss.includes('var(--cso-'), 'full-site-sync-studio.css must use semantic var(--cso-*) tokens');
assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(syncStudioCss), 'full-site-sync-studio.css must have zero hardcoded hex colors');
assert.ok(indexHtml.includes('Ask CSOdisha') && indexHtml.includes('id="cso-ask-input"'), 'index.html preserves Ask CSOdisha bar');
assert.ok(jobsHtml.includes('/assets/js/semantic-search.js?v=20261129v476'), 'jobs/index.html preserves Ask CSOdisha bar');

// 2. Verify Admin HTML & Router wiring while preserving 10-folder Studio contracts
assert.ok(adminHtml.includes('id="btnSyncWebsiteContent"'), 'admin/index.html must include topbar #btnSyncWebsiteContent');
assert.ok(adminHtml.includes('id="csoUnifiedContentFoldersNav"'), 'admin/index.html must include sidebar #csoUnifiedContentFoldersNav');
assert.ok(adminHtml.includes('id="cso-full-site-sync-root"'), 'admin/index.html must include #cso-full-site-sync-root');
assert.ok(adminHtml.includes('/admin/full-site-sync-studio.css?v=20261129v476'), 'admin/index.html must load full-site-sync-studio.css');
assert.ok(adminHtml.includes('/admin/full-site-sync-studio.js?v=20261129v476'), 'admin/index.html must load full-site-sync-studio.js');
assert.ok(adminHtml.includes('10 / 10'), 'admin/index.html must preserve 10 / 10 studio folders footer');
assert.ok(routerJs.includes("resource === 'content-sync'") && routerJs.includes('handleAdminContentSyncApi'), 'functions/api/admin/_router.js must dispatch /api/admin/content-sync');

// 3. Verify all 8 concerned website content folders
const expectedFolderKeys = [
  'homepage-ticker',
  'jobs-recruitment',
  'exams-admit-syllabus',
  'results-cutoffs-admissions',
  'schemes-scholarships',
  'ca-updates-study',
  'careers-odisha-atlas',
  'community-feedback'
];
assert.deepEqual(ADMIN_8_CONTENT_FOLDERS.map((f) => f.key), expectedFolderKeys, 'Exact 8 website content folders configured');

// 4. End-to-End SQLite D1 test: Idempotent Sync, Live Folder Counts, Quick-Edit & Search Index
function makeTestDb() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS job_articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE,
      title_en TEXT,
      title_or TEXT DEFAULT '',
      summary_en TEXT DEFAULT '',
      organisation_en TEXT DEFAULT '',
      organisation_or TEXT DEFAULT '',
      advt_number TEXT DEFAULT '',
      sector_badge TEXT DEFAULT '',
      location_district TEXT DEFAULT '',
      total_vacancies INTEGER DEFAULT 0,
      qualification_level TEXT DEFAULT '',
      qualification_summary TEXT DEFAULT '',
      last_date TEXT DEFAULT '',
      exam_date TEXT DEFAULT '',
      notification_pdf_url TEXT DEFAULT '',
      lifecycle_stage TEXT DEFAULT 'notification',
      is_featured INTEGER DEFAULT 1,
      is_published INTEGER DEFAULT 1,
      published_at TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS cso_current_affairs (
      id TEXT PRIMARY KEY,
      slug TEXT DEFAULT '',
      capsule_date TEXT DEFAULT '2026-11-29',
      category TEXT DEFAULT 'Odisha State',
      title_en TEXT,
      title_or TEXT DEFAULT '',
      summary_en TEXT DEFAULT '',
      is_published INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS community_posts (
      id TEXT PRIMARY KEY,
      slug TEXT DEFAULT '',
      title TEXT,
      post_type TEXT DEFAULT 'discussion',
      status TEXT DEFAULT 'published',
      is_spotlight INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      subject TEXT,
      category TEXT DEFAULT 'general',
      district TEXT DEFAULT 'Cuttack',
      status TEXT DEFAULT 'open',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_email TEXT,
      action TEXT,
      target_id TEXT,
      meta_json TEXT,
      ip_hash TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    INSERT INTO job_articles (id, slug, title_en, location_district, total_vacancies, last_date, notification_pdf_url, is_featured, is_published)
    VALUES
      ('job_itep', 'sb-womens-college-cuttack-itep-guest-faculty-2027-28', 'Shailabala Womens College Cuttack ITEP Guest Faculty (10 Posts)', 'Cuttack', 10, '2026-12-01', '/assets/docs/itep.pdf', 1, 1),
      ('job_jnv', 'jnv-sundargarh-contractual-teacher-walk-in-2026-27', 'PM SHRI School JNV Sundargarh Contractual Teacher (05 Posts)', 'Sundargarh', 5, '2026-11-23', '/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf', 1, 1);
    INSERT INTO cso_current_affairs (id, slug, title_en, is_published) VALUES ('ca_1', 'odisha-cabinet-brief', 'Odisha Cabinet Approves Rural Mission', 1);
    INSERT INTO community_posts (id, slug, title, status) VALUES ('cp_1', 'opsc-oas-strategy-thread', 'OPSC OAS Prelims Booklist Q&A', 'published');
  `);

  function wrap(sql, params = []) {
    return {
      bind(...args) { return wrap(sql, args); },
      async first() { return sqlite.prepare(sql).get(...params) || null; },
      async all() { return { results: sqlite.prepare(sql).all(...params) }; },
      async run() {
        const info = sqlite.prepare(sql).run(...params);
        return { success: true, meta: { changes: Number(info.changes) } };
      }
    };
  }
  return {
    sqlite,
    prepare(sql) { return wrap(sql, []); },
    async batch(stmts) {
      const out = [];
      for (const s of stmts) out.push(await s.run());
      return out;
    }
  };
}

const db = makeTestDb();
const env = { DB: db };
const actor = { userId: 'u_admin', email: 'admin@csodisha.com', role: 'admin' };

// Before sync: check pending unsynced count > 0
const preOverview = await getAdminFullSiteOverview(db);
assert.ok(preOverview.summary.total_unsynced_static >= 45, 'Pre-sync overview must detect unsynced static roadmaps, schemes, exams & guides');

// Execute POST /api/admin/content-sync (Run 1)
const syncReq1 = new Request('https://csodisha.com/api/admin/content-sync', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
  body: JSON.stringify({ folder_key: 'all' })
});
const syncRes1 = await handleAdminContentSyncApi(syncReq1, env, actor, '', null);
assert.equal(syncRes1.status, 200);
assert.equal(syncRes1.headers.get('X-CSO-Cache-Purged'), '1', 'Sync must purge edge caches');
const syncBody1 = await syncRes1.json();
assert.equal(syncBody1.inserted_by_table.careers_articles, 18, 'Must sync all 18 Career Roadmaps');
assert.equal(syncBody1.inserted_by_table.scheme_articles, 12, 'Must sync 12 Flagship Schemes & Scholarships');
assert.equal(syncBody1.inserted_by_table.study_articles, 7, 'Must sync 7 Flagship Exam Tracks & Syllabi');
assert.equal(syncBody1.inserted_by_table.informative_guides, 9, 'Must sync 5 Odisha Atlas/GK + 4 Results/Admissions Guides');
assert.equal(syncBody1.overview.summary.total_unsynced_static, 0, 'After sync, unsynced count must be 0');

// Verify every single one of the 8 folders now has live items > 0!
for (const folder of syncBody1.overview.folders) {
  assert.ok(folder.total_count > 0, `Folder ${folder.key} must have live items > 0 (got ${folder.total_count})`);
  assert.ok(folder.items.every((it) => it.live_url && it.live_url.startsWith('/')), `Folder ${folder.key} items must provide View Live URLs`);
}

// Execute POST /api/admin/content-sync (Run 2 — Idempotency check)
const syncRes2 = await syncWebsiteContentToD1(db, { folder_key: 'all' });
assert.equal(syncRes2.inserted_total, 0, 'Second sync run must insert 0 duplicate rows');
assert.equal(syncRes2.skipped_existing_total, 49, 'Second sync run must skip all 49 existing rows');

// Quick-Edit PATCH /api/admin/content-sync/item on a synced career roadmap
const patchReq = new Request('https://csodisha.com/api/admin/content-sync/item', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
  body: JSON.stringify({
    table: 'careers_articles',
    id: 'opsc-oas-ofs-ops-ors',
    title_en: 'OPSC Odisha Civil Services (OAS / OFS / OPS) — Updated via Admin Studio'
  })
});
const patchRes = await handleAdminContentSyncApi(patchReq, env, actor, 'item', null);
assert.equal(patchRes.status, 200);
assert.equal(patchRes.headers.get('X-CSO-Cache-Purged'), '1', 'Quick-Edit must purge edge caches');
const patchBody = await patchRes.json();
assert.equal(patchBody.live_url, '/careers/?slug=opsc-oas-ofs-ops-ors');

// Verify Run 3 of sync preserves the Admin-edited title!
await syncWebsiteContentToD1(db, { folder_key: 'all' });
const editedCareer = db.sqlite.prepare("SELECT title_en FROM careers_articles WHERE slug = 'opsc-oas-ofs-ops-ors'").get();
assert.ok(editedCareer.title_en.includes('Updated via Admin Studio'), 'Idempotent sync must NEVER overwrite Admin Studio edits');

// 5. Verify careers-roadmap-library.js mergeD1OverBuiltin preserves milestones without duplicates
const libSb = { globalThis: {} };
libSb.window = libSb.globalThis;
vm.runInNewContext(roadmapLibJs, libSb, { filename: 'assets/js/careers-roadmap-library.js' });
const d1Careers = db.sqlite.prepare("SELECT * FROM careers_articles WHERE status = 'published'").all();
const mergedRoadmaps = libSb.globalThis.CSOCareersRoadmapLibrary.getAllCareerRoadmaps(d1Careers);
assert.equal(mergedRoadmaps.length, 18, 'Merging 18 synced D1 roadmaps with BUILT_IN_ROADMAPS must yield exactly 18 roadmaps (zero duplicates)');
const mergedOas = mergedRoadmaps.find((r) => r.slug === 'opsc-oas-ofs-ops-ors');
assert.ok(mergedOas.title_en.includes('Updated via Admin Studio'), 'Merged roadmap reflects live D1 Admin title edit');
assert.equal(mergedOas.milestones.length, 3, 'Merged roadmap preserves 3-step interactive milestones');

// 6. Verify /api/public/search-index indexes all synced streams
const searchRes = await handlePublicSearchIndexApi(new Request('https://csodisha.com/api/public/search-index'), env);
assert.equal(searchRes.status, 200);
const searchJson = await searchRes.json();
assert.ok(searchJson.items.some((i) => i.id === 'job:jnv-sundargarh-contractual-teacher-walk-in-2026-27'), 'Search index includes JNV Sundargarh job');
assert.ok(searchJson.items.some((i) => i.id === 'career:opsc-oas-ofs-ops-ors'), 'Search index includes synced Career Roadmaps');
assert.ok(searchJson.items.some((i) => i.id === 'scheme:subhadra-yojana-odisha-women-dbt'), 'Search index includes synced Welfare Schemes');
assert.ok(searchJson.items.some((i) => i.id === 'study:exam-track-opsc-oas-syllabus-pattern-prep'), 'Search index includes synced Exam Tracks');
assert.ok(searchJson.items.some((i) => i.id === 'guide:odisha-30-districts-314-blocks-official-atlas-compendium'), 'Search index includes synced Odisha 30-District Atlas');

// 7. Interactive VM test for admin/full-site-sync-studio.js
{
  const nodesById = new Map();
  function mkEl(tag, id = '') {
    const cls = new Set();
    const n = {
      tagName: String(tag).toUpperCase(),
      id: id || '',
      className: '',
      textContent: '',
      hidden: false,
      disabled: false,
      value: '',
      href: '',
      attrs: {},
      children: [],
      listeners: {},
      get firstChild() { return this.children[0] || null; },
      classList: {
        add(...cs) { cs.forEach((c) => cls.add(c)); n.className = Array.from(cls).join(' '); },
        remove(...cs) { cs.forEach((c) => cls.delete(c)); n.className = Array.from(cls).join(' '); },
        contains(c) { return cls.has(c); }
      },
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); nodesById.set(this.id, this); } },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { this.children.push(c); if (c.id) nodesById.set(c.id, c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); return c; },
      addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
      click() { (this.listeners.click || []).forEach((fn) => fn({})); }
    };
    if (id) nodesById.set(id, n);
    return n;
  }
  const topBtn = mkEl('button', 'btnSyncWebsiteContent');
  const topBadge = mkEl('span', 'syncTotalBadge');
  const sidebarNav = mkEl('div', 'csoUnifiedContentFoldersNav');
  const fssRoot = mkEl('section', 'cso-full-site-sync-root');
  fssRoot.hidden = true;
  const wsRoot = mkEl('div', 'workspaceRoot');

  const docMock = {
    readyState: 'complete',
    createElement: (t) => mkEl(t),
    getElementById: (id) => nodesById.get(id) || null,
    querySelectorAll: () => [],
    addEventListener() {}
  };
  const winMock = {
    location: { hash: '' },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(syncBody1.overview) })
  };
  const sbUi = { window: winMock, globalThis: winMock, document: docMock, Promise, Object, Array, Number, String, Boolean, console };
  vm.runInNewContext(syncStudioJs, sbUi, { filename: 'admin/full-site-sync-studio.js' });
  await winMock.CSOAdminFullSiteSync.fetchOverview();
  topBtn.click();
  assert.equal(fssRoot.hidden, false, 'Clicking #btnSyncWebsiteContent opens #cso-full-site-sync-root');
  assert.equal(wsRoot.hidden, true, 'Opening Explorer hides #workspaceRoot cleanly');
  assert.equal(winMock.CSOAdminFullSiteSync.getState().folders.length, 8, 'Admin UI renders all 8 website content folders');
}

// 8. SW & Ops-Sentinel v461 cache sync
assert.ok(swJs.includes("const CACHE_NAME = 'cso-candidate-cache-v476'"), 'sw.js CACHE_NAME must be cso-candidate-cache-v476');
assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v476'"), 'ops-sentinel.js must match cso-candidate-cache-v476');
assert.ok(jobsHtml.includes('cso-candidate-cache-v476'), 'jobs/index.html build pill updated to v461');

console.log('PASS: v461 Full-Site D1 Sync, 8-Folder Admin Studio Explorer, Search Index & CSP verified.');

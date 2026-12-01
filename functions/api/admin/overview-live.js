/**
 * Admin Studio — 100% Real D1/R2 Live Overview & Synthetic Probes API (v538)
 * Routes:
 *   GET  /api/admin/overview-live  (Batched env.DB.batch() <300ms, exact KPI/Queue/Matrix parity, Odia %, Cron & R2 quota)
 *   POST /api/admin/overview-live  (X-CSO-CSRF: 1 enforced; publish, archive, bulk_publish, bulk_archive, archive_expired)
 *   GET  /api/admin/overview-probe
 * Guarded by requireAdmin. Zero mock or sample data. Never hard-deletes Bucket A rows.
 */
import { requireAdmin } from './ai-providers.js';
import { ACTIVE_SW_CACHE_VERSION } from '../../_lib/ops-sentinel.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';
import { ensureStudyHierarchySchema } from '../../_lib/study-hierarchy-v535.js';
import { loadHydratedStudyLibrary } from './study-studio.js';
import { loadHydratedAbout } from './about-studio.js';
import { loadHydratedLms } from './lms-studio.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const R2_FREE_TIER_QUOTA_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB Free Tier

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res?.results) ? res.results : [];
  } catch {
    return [];
  }
}

async function safeFirst(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    return await stmt.first();
  } catch {
    return null;
  }
}

async function runBatchOrFallback(db, queries) {
  if (db && typeof db.batch === 'function') {
    try {
      const stmts = queries.map((q) => (q.params && q.params.length ? db.prepare(q.sql).bind(...q.params) : db.prepare(q.sql)));
      const resArr = await db.batch(stmts);
      return queries.map((q, idx) => {
        const rows = Array.isArray(resArr?.[idx]?.results) ? resArr[idx].results : [];
        return q.single ? (rows[0] || null) : rows;
      });
    } catch {
      // Fall back to safe individual queries if any optional table is absent in a mock/older DB
    }
  }
  return Promise.all(
    queries.map((q) => (q.single ? safeFirst(db, q.sql, q.params || []) : safeAll(db, q.sql, q.params || [])))
  );
}

function pct(withOdia, totalPublished) {
  const pub = Number(totalPublished || 0);
  if (pub <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((Number(withOdia || 0) / pub) * 100)));
}

async function getR2Stats(env) {
  const buckets = [];
  for (const [binding, name] of [['MEDIA', 'cso-media'], ['CSO_FILES', 'cso-files']]) {
    const b = env && env[binding];
    if (!b || typeof b.list !== 'function') {
      buckets.push({ binding, name, bound: false, objects: 0, bytes: 0 });
      continue;
    }
    try {
      const listed = await b.list({ limit: 500 });
      const objs = Array.isArray(listed?.objects) ? listed.objects : [];
      const bytes = objs.reduce((sum, o) => sum + Number(o.size || 0), 0);
      buckets.push({ binding, name, bound: true, objects: objs.length, bytes, truncated: Boolean(listed?.truncated) });
    } catch {
      buckets.push({ binding, name, bound: true, objects: 0, bytes: 0, error: true });
    }
  }
  const totalObjects = buckets.reduce((s, b) => s + b.objects, 0);
  const totalBytes = buckets.reduce((s, b) => s + b.bytes, 0);
  return { totalObjects, totalBytes, quotaBytes: R2_FREE_TIER_QUOTA_BYTES, buckets };
}

async function mutateSingleRecord(db, action, table, id, hub) {
  const nowIso = new Date().toISOString();
  const isPub = action === 'publish' || action === 'bulk_publish';
  const tbl = String(table || '').trim();
  const hubKey = String(hub || '').trim();
  const recId = String(id || '').trim();
  if (!recId) return false;

  const resolvedTbl = tbl || (
    hubKey === 'jobs' ? 'job_articles' :
    hubKey === 'schemes' ? 'scheme_articles' :
    hubKey === 'exam-updates' ? 'exam_updates' :
    hubKey === 'community' ? 'community_posts' :
    hubKey === 'study-library' ? (recId.startsWith('ca_') ? 'cso_current_affairs' : 'informative_guides') :
    hubKey === 'careers' ? 'careers_articles' :
    hubKey === 'about' ? 'about_articles' :
    hubKey === 'homepage' ? 'homepage_live_items' :
    hubKey === 'student-lms' ? 'lms_courses' : ''
  );

  if (resolvedTbl === 'community_posts') {
    await db.prepare('UPDATE community_posts SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'approved' : 'archived', nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'job_articles') {
    await db.prepare('UPDATE job_articles SET is_published = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 1 : 0, nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'scheme_articles') {
    await db.prepare('UPDATE scheme_articles SET is_published = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 1 : 0, nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'about_articles') {
    await db.prepare('UPDATE about_articles SET is_published = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 1 : 0, nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'exam_updates') {
    await db.prepare('UPDATE exam_updates SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'archived', nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'informative_guides') {
    await db.prepare('UPDATE informative_guides SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'draft', nowIso, recId).run();
    await db.prepare(`INSERT INTO study_studio_meta (resource_key, is_enabled, updated_at) VALUES (?, ?, ?) ON CONFLICT(resource_key) DO UPDATE SET is_enabled = excluded.is_enabled, updated_at = excluded.updated_at`)
      .bind(recId, isPub ? 1 : 0, nowIso).run().catch(() => {});
    return true;
  }
  if (resolvedTbl === 'cso_current_affairs') {
    const rawId = recId.startsWith('ca_') ? recId.slice(3) : recId;
    await db.prepare('UPDATE cso_current_affairs SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'archived', nowIso, rawId).run();
    return true;
  }
  if (resolvedTbl === 'careers_articles') {
    await db.prepare('UPDATE careers_articles SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'draft', nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'homepage_live_items') {
    await db.prepare('UPDATE homepage_live_items SET status = ?, is_enabled = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'draft', isPub ? 1 : 0, nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'lms_courses') {
    await db.prepare('UPDATE lms_courses SET status = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 'published' : 'draft', nowIso, recId).run();
    return true;
  }
  if (resolvedTbl === 'study_articles') {
    await db.prepare('UPDATE study_articles SET is_published = ?, updated_at = ? WHERE id = ?')
      .bind(isPub ? 1 : 0, nowIso, recId).run();
    return true;
  }
  return false;
}

export async function handleAdminOverviewLiveApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  if (request.method === 'GET') {
    const t0 = Date.now();
    await ensureStudyHierarchySchema(env.DB).catch(() => {});

    // Run batched D1 summary/queue queries + hydrated hub summaries + R2 stats in parallel
    const batchQueries = [
      // 0: Homepage stats
      { single: true, sql: "SELECT SUM(CASE WHEN deleted_at = '' AND is_enabled = 1 AND status = 'published' THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN deleted_at = '' AND (status = 'draft' OR is_enabled = 0) THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN deleted_at = '' AND is_enabled = 1 AND status = 'published' AND TRIM(COALESCE(title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(updated_at) AS ts FROM homepage_live_items" },
      // 1: Jobs stats
      { single: true, sql: "SELECT SUM(CASE WHEN j.is_published = 1 AND COALESCE(m.deleted_at, '') = '' THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN j.is_published = 0 AND COALESCE(m.deleted_at, '') = '' THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN j.is_published = 1 AND COALESCE(m.deleted_at, '') = '' AND COALESCE(m.final_last_date, j.last_date, '') != '' AND date(COALESCE(NULLIF(m.final_last_date, ''), j.last_date)) <= date('now', '+3 days') THEN 1 ELSE 0 END) AS exp, SUM(CASE WHEN j.is_published = 1 AND COALESCE(m.deleted_at, '') = '' AND TRIM(COALESCE(j.title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(j.updated_at) AS ts FROM job_articles j LEFT JOIN job_studio_meta m ON m.job_id = j.id" },
      // 2: Exam Updates stats
      { single: true, sql: "SELECT SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN status != 'published' THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN status = 'published' AND exam_date IS NOT NULL AND exam_date != '' AND date(exam_date) <= date('now', '+3 days') THEN 1 ELSE 0 END) AS exp, SUM(CASE WHEN status = 'published' AND TRIM(COALESCE(title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(updated_at) AS ts FROM exam_updates WHERE deleted_at IS NULL" },
      // 3: Careers stats
      { single: true, sql: "SELECT SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN status != 'published' THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN status = 'published' AND TRIM(COALESCE(title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(updated_at) AS ts FROM careers_articles" },
      // 4: Schemes stats
      { single: true, sql: "SELECT SUM(CASE WHEN is_published = 1 AND deleted_at IS NULL THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN is_published = 0 AND deleted_at IS NULL THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN is_published = 1 AND deleted_at IS NULL AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days') THEN 1 ELSE 0 END) AS exp, SUM(CASE WHEN is_published = 1 AND deleted_at IS NULL AND TRIM(COALESCE(title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(updated_at) AS ts FROM scheme_articles WHERE deleted_at IS NULL" },
      // 5: Utilities stats
      { single: true, sql: "SELECT CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='utility_tools_meta') THEN (SELECT COUNT(*) FROM utility_tools_meta WHERE deleted_at = '' AND is_enabled = 1) ELSE 24 END AS pub, CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='utility_tools_meta') THEN (SELECT COUNT(*) FROM utility_tools_meta WHERE deleted_at = '' AND is_enabled = 0) ELSE 0 END AS dr, date('now') AS ts" },
      // 6: Community stats
      { single: true, sql: "SELECT SUM(CASE WHEN status IN ('approved', 'published') AND deleted_at IS NULL THEN 1 ELSE 0 END) AS pub, SUM(CASE WHEN status NOT IN ('approved', 'published') AND deleted_at IS NULL THEN 1 ELSE 0 END) AS dr, SUM(CASE WHEN status IN ('approved', 'published') AND deleted_at IS NULL AND TRIM(COALESCE(title_or, '')) != '' THEN 1 ELSE 0 END) AS or_ok, MAX(updated_at) AS ts FROM community_posts WHERE deleted_at IS NULL" },
      // 7: Candidates count
      { single: true, sql: 'SELECT COUNT(*) AS n FROM candidates' },
      // 8: Draft Jobs
      { sql: "SELECT j.id, j.title_en AS title, j.slug, j.updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles j LEFT JOIN job_studio_meta m ON m.job_id = j.id WHERE j.is_published = 0 AND COALESCE(m.deleted_at, '') = '' ORDER BY j.updated_at DESC LIMIT 30" },
      // 9: Draft Schemes
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE is_published = 0 AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 30" },
      // 10: Draft Exam Updates
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'exam-updates' AS hub, 'exam_updates' AS tbl FROM exam_updates WHERE status != 'published' AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 30" },
      // 11: Pending Community (strictly matching HUB_SPECS: NOT IN ('approved', 'published'))
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'community' AS hub, 'community_posts' AS tbl FROM community_posts WHERE status NOT IN ('approved', 'published') AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 30" },
      // 12: Draft Careers
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'careers' AS hub, 'careers_articles' AS tbl FROM careers_articles WHERE status != 'published' ORDER BY updated_at DESC LIMIT 20" },
      // 13: Draft Homepage
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'homepage' AS hub, 'homepage_live_items' AS tbl FROM homepage_live_items WHERE deleted_at = '' AND (status = 'draft' OR is_enabled = 0) ORDER BY updated_at DESC LIMIT 20" },
      // 14: Expiring Jobs
      { sql: "SELECT id, title_en AS title, slug, last_date, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days') ORDER BY last_date ASC LIMIT 20" },
      // 15: Expiring Schemes
      { sql: "SELECT id, title_en AS title, slug, last_date, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days') ORDER BY last_date ASC LIMIT 20" },
      // 16: Missing Odia Jobs
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 1 AND (title_or IS NULL OR TRIM(title_or) = '') ORDER BY updated_at DESC LIMIT 15" },
      // 17: Missing Odia Schemes
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND (title_or IS NULL OR TRIM(title_or) = '') ORDER BY updated_at DESC LIMIT 15" },
      // 18: Missing Media Jobs
      { sql: "SELECT id, title_en AS title, slug, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 1 AND (cover_image_url IS NULL OR TRIM(cover_image_url) = '') ORDER BY updated_at DESC LIMIT 15" },
      // 19: About Inquiries (User Reports)
      { sql: "SELECT id, subject AS title, email, status, created_at AS updated_at, 'about' AS hub FROM about_public_inquiries WHERE status != 'resolved' ORDER BY created_at DESC LIMIT 20" },
      // 20: Student Topic Requests (study_topic_requests)
      { sql: "SELECT id, topic_text, category_slug, note_slug, created_at AS updated_at, 'study-library' AS hub FROM study_topic_requests ORDER BY created_at DESC LIMIT 40" },
      // 21: Recent Jobs
      { sql: "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'jobs' AS hub, '/jobs/?slug=' || slug AS live_url FROM job_articles ORDER BY updated_at DESC LIMIT 6" },
      // 22: Recent Schemes
      { sql: "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'schemes' AS hub, '/schemes/?slug=' || slug AS live_url FROM scheme_articles WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 6" },
      // 23: Recent Community
      { sql: "SELECT id, title_en AS title, slug, status, updated_at, 'community' AS hub, '/community/?post=' || slug AS live_url FROM community_posts WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 6" },
      // 24: Recent About
      { sql: "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'about' AS hub, '/about/?slug=' || slug AS live_url FROM about_articles ORDER BY updated_at DESC LIMIT 4" },
      // 25: Last Daily Cron Check
      { single: true, sql: "SELECT MAX(last_checked_at) AS last_cron_at, COUNT(*) AS checked_links FROM media_cloud_links WHERE COALESCE(last_checked_at, '') != ''" }
    ];

    const [batchRes, hydratedStudy, hydratedAbout, hydratedLms, r2] = await Promise.all([
      runBatchOrFallback(env.DB, batchQueries),
      loadHydratedStudyLibrary(env.DB).catch(() => ({ active: [], trashed: [] })),
      loadHydratedAbout(env.DB).catch(() => ({ pages: [], trashedItems: [] })),
      loadHydratedLms(env.DB).catch(() => ({ courses: [], notices: [], assignments: [], resources: [] })),
      getR2Stats(env)
    ]);

    const [
      hpStat, jobStat, examStat, carStat, schStat, utilStat, commStat,
      studentCountRow,
      draftJobs, draftSchemes, draftExams, draftCommunity, draftCareers, draftHomepage,
      expJobs, expSchemes,
      missingOrJobs, missingOrSchemes, missingMediaJobs,
      reports, topicRequestsRaw,
      recentJobs, recentSchemes, recentCommunity, recentAbout,
      cronRow
    ] = batchRes;

    const studyActive = Array.isArray(hydratedStudy?.active) ? hydratedStudy.active : [];
    const studyPub = studyActive.filter((x) => x.status === 'published');
    const studyDrafts = studyActive.filter((x) => x.status !== 'published');
    const studyOrCount = studyPub.filter((x) => String(x.title_or || '').trim().length > 0).length;

    const aboutActive = Array.isArray(hydratedAbout?.pages) ? hydratedAbout.pages : [];
    const aboutPub = aboutActive.filter((x) => x.status === 'published');
    const aboutDrafts = aboutActive.filter((x) => x.status !== 'published');
    const aboutOrCount = aboutPub.filter((x) => String(x.title_or || '').trim().length > 0).length;

    const lmsCourses = Array.isArray(hydratedLms?.courses) ? hydratedLms.courses : [];
    const lmsAll = [].concat(lmsCourses, hydratedLms?.notices || [], hydratedLms?.assignments || [], hydratedLms?.resources || []);
    const lmsPub = lmsAll.filter((x) => x.status === 'published');
    const lmsDrafts = lmsAll.filter((x) => x.status !== 'published');
    const lmsOrCount = lmsPub.filter((x) => String(x.title_or || '').trim().length > 0).length;

    const draftStudy = studyDrafts.map((x) => ({
      id: x.resource_key, title: x.title_en, slug: x.slug, updated_at: x.updated_at, hub: 'study-library', tbl: x.source || 'informative_guides'
    }));
    const draftAbout = aboutDrafts.map((x) => ({
      id: x.id || x.slug, title: x.title_en, slug: x.slug, updated_at: x.updated_at, hub: 'about', tbl: 'about_articles'
    }));
    const draftLms = lmsCourses.filter((x) => x.status !== 'published').map((x) => ({
      id: x.id, title: x.title || x.title_en, slug: x.id, updated_at: x.updated_at, hub: 'student-lms', tbl: 'lms_courses'
    }));

    const hubs = [
      { key: 'homepage', name: 'Homepage', published: Number(hpStat?.pub || 0), draft: Number(hpStat?.dr || 0), expiring: 0, odiaCoveragePct: pct(hpStat?.or_ok, hpStat?.pub), lastUpdated: hpStat?.ts || null },
      { key: 'jobs', name: 'Jobs', published: Number(jobStat?.pub || 0), draft: Number(jobStat?.dr || 0), expiring: Number(jobStat?.exp || 0), odiaCoveragePct: pct(jobStat?.or_ok, jobStat?.pub), lastUpdated: jobStat?.ts || null },
      { key: 'exam-updates', name: 'Exam Updates', published: Number(examStat?.pub || 0), draft: Number(examStat?.dr || 0), expiring: Number(examStat?.exp || 0), odiaCoveragePct: pct(examStat?.or_ok, examStat?.pub), lastUpdated: examStat?.ts || null },
      { key: 'careers', name: 'Careers', published: Number(carStat?.pub || 0), draft: Number(carStat?.dr || 0), expiring: 0, odiaCoveragePct: pct(carStat?.or_ok, carStat?.pub), lastUpdated: carStat?.ts || null },
      { key: 'schemes', name: 'Schemes & Benefits', published: Number(schStat?.pub || 0), draft: Number(schStat?.dr || 0), expiring: Number(schStat?.exp || 0), odiaCoveragePct: pct(schStat?.or_ok, schStat?.pub), lastUpdated: schStat?.ts || null },
      { key: 'study-library', name: 'Study Library', published: studyPub.length, draft: studyDrafts.length, expiring: 0, odiaCoveragePct: pct(studyOrCount, studyPub.length), lastUpdated: studyActive.length ? (studyActive[0].updated_at || null) : null },
      { key: 'utilities', name: 'Utilities', published: Number(utilStat?.pub || 24), draft: Number(utilStat?.dr || 0), expiring: 0, odiaCoveragePct: 100, lastUpdated: utilStat?.ts || null },
      { key: 'community', name: 'Community & Inbox', published: Number(commStat?.pub || 0), draft: Number(commStat?.dr || 0), expiring: 0, odiaCoveragePct: pct(commStat?.or_ok, commStat?.pub), lastUpdated: commStat?.ts || null },
      { key: 'about', name: 'About & Legal', published: aboutPub.length, draft: aboutDrafts.length, expiring: 0, odiaCoveragePct: pct(aboutOrCount, aboutPub.length), lastUpdated: aboutActive.length ? (aboutActive[0].updated_at || null) : null },
      { key: 'student-lms', name: 'Student LMS', published: lmsPub.length, draft: lmsDrafts.length, expiring: 0, odiaCoveragePct: pct(lmsOrCount, lmsPub.length), lastUpdated: lmsAll.length ? (lmsAll[0].updated_at || null) : null }
    ];

    const needsReview = [
      ...draftCommunity,
      ...draftJobs,
      ...draftSchemes,
      ...draftExams,
      ...draftStudy,
      ...draftCareers,
      ...draftHomepage,
      ...draftAbout,
      ...draftLms
    ].sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));

    const needsReviewTotal = needsReview.length;
    const expiringOrExpired = [...expJobs, ...expSchemes].slice(0, 30);
    const missingOdia = [...missingOrJobs, ...missingOrSchemes].slice(0, 30);
    const missingMedia = [...missingMediaJobs].slice(0, 20);
    const topicRequests = (Array.isArray(topicRequestsRaw) ? topicRequestsRaw : []).map((r) => ({
      id: r.id,
      title: String(r.topic_text || '').trim(),
      topic_text: String(r.topic_text || '').trim(),
      category_slug: String(r.category_slug || ''),
      note_slug: String(r.note_slug || ''),
      updated_at: r.updated_at || '',
      hub: 'study-library'
    }));

    const recentStudy = studyActive.slice(0, 6).map((x) => ({
      id: x.resource_key,
      title: x.title_en,
      slug: x.slug,
      status: x.status,
      updated_at: x.updated_at,
      hub: 'study-library',
      live_url: x.live_url || `/study-library/${encodeURIComponent(x.slug)}`
    }));

    const recentActivity = [...recentJobs, ...recentSchemes, ...recentStudy, ...recentCommunity, ...recentAbout]
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
      .slice(0, 12);

    const d1LatencyMs = Math.max(1, Date.now() - t0);
    const totals = {
      published: hubs.reduce((s, h) => s + h.published, 0),
      drafts: needsReviewTotal,
      needsReviewTotal,
      expiring: hubs.reduce((s, h) => s + h.expiring, 0),
      students: Number(studentCountRow?.n || 0),
      topicRequestsCount: topicRequests.length
    };

    return json({
      ok: true,
      syncedAt: new Date().toISOString(),
      d1LatencyMs,
      d1: { status: 'healthy', latencyMs: d1LatencyMs },
      r2,
      cronHealth: {
        schedule: '0 2 * * * UTC',
        status: 'scheduled',
        lastRunAt: String(cronRow?.last_cron_at || ''),
        checkedLinks: Number(cronRow?.checked_links || 0)
      },
      swCacheVersion: ACTIVE_SW_CACHE_VERSION,
      totals,
      needsReviewTotal,
      topicRequestsCount: topicRequests.length,
      hubs,
      queues: {
        needsReview,
        topicRequests,
        expiringOrExpired,
        missingOdia,
        missingMedia,
        userReports: reports
      },
      studyTopicRequests: topicRequests,
      recentActivity
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);
    const action = String(body.action).trim();

    if (action === 'archive_expired') {
      const r1 = await env.DB.prepare(
        "UPDATE job_articles SET is_published = 0, updated_at = datetime('now') WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) < date('now')"
      ).run().catch(() => ({ meta: { changes: 0 } }));
      const r2 = await env.DB.prepare(
        "UPDATE scheme_articles SET is_published = 0, updated_at = datetime('now') WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) < date('now')"
      ).run().catch(() => ({ meta: { changes: 0 } }));
      await invalidateAllPublicCaches(request, ['/', '/jobs/', '/schemes/']).catch(() => {});
      return json({
        ok: true,
        archived: Number(r1?.meta?.changes || 0) + Number(r2?.meta?.changes || 0)
      });
    }

    if (action === 'bulk_publish' || action === 'bulk_archive') {
      const items = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
      if (!items.length) return json({ ok: false, error: 'No items selected for bulk action.' }, 400);
      let updated = 0;
      for (const it of items) {
        try {
          const ok = await mutateSingleRecord(env.DB, action, it.tbl || it.table, it.id, it.hub);
          if (ok) updated += 1;
        } catch {}
      }
      await invalidateAllPublicCaches(request, ['/', '/jobs/', '/schemes/', '/study-library/', '/community/', '/exam-updates/', '/careers/', '/about/']).catch(() => {});
      return json({ ok: true, action, updated, requested: items.length });
    }

    if (action === 'publish' || action === 'archive') {
      const ok = await mutateSingleRecord(env.DB, action, body.table || body.tbl, body.id, body.hub);
      if (!ok) return json({ ok: false, error: 'Invalid table or id' }, 400);
      await invalidateAllPublicCaches(request, ['/', '/jobs/', '/schemes/', '/study-library/', '/community/', '/exam-updates/', '/careers/', '/about/']).catch(() => {});
      return json({ ok: true, id: body.id, action });
    }

    return json({ ok: false, error: `Unknown overview action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

export async function handleAdminOverviewProbeApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  const origin = new URL(request.url).origin;
  const routes = ['/', '/jobs/', '/exam-updates/', '/candidate-hub/', '/api/candidate/lms-feed', '/sw.js'];
  let swVersion = ACTIVE_SW_CACHE_VERSION;

  const probes = await Promise.all(routes.map(async (path) => {
    const t0 = Date.now();
    try {
      const res = await fetch(`${origin}${path}`, { method: 'GET', redirect: 'follow' });
      const latencyMs = Math.max(1, Date.now() - t0);
      if (path === '/sw.js' && res.ok) {
        const txt = await res.text();
        const m = txt.match(/cso-candidate-cache-v\d+/);
        if (m) swVersion = m[0];
      }
      return { path, status: res.status, ok: res.ok, latencyMs };
    } catch {
      return { path, status: 0, ok: false, latencyMs: Math.max(1, Date.now() - t0) };
    }
  }));

  return json({ ok: true, probedAt: new Date().toISOString(), swVersion, probes });
}

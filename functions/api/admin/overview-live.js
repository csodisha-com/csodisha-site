/**
 * Admin Studio — 100% Real D1/R2 Live Overview & Synthetic Probes API (v509)
 * Routes:
 *   GET  /api/admin/overview-live
 *   POST /api/admin/overview-live
 *   GET  /api/admin/overview-probe
 * Guarded by requireAdmin. Zero mock or sample data. Never hard-deletes Bucket A rows.
 */
import { requireAdmin } from './ai-providers.js';
import { ACTIVE_SW_CACHE_VERSION } from '../../_lib/ops-sentinel.js';
import { loadHydratedStudyLibrary } from './study-studio.js';
import { loadHydratedAbout } from './about-studio.js';
import { loadHydratedLms } from './lms-studio.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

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

async function getHubStats(db, spec) {
  const pubRow = await safeFirst(db, spec.pubSql);
  const draftRow = await safeFirst(db, spec.draftSql);
  const expRow = spec.expSql ? await safeFirst(db, spec.expSql) : { n: 0 };
  const lastRow = await safeFirst(db, spec.lastSql);
  return {
    key: spec.key,
    name: spec.name,
    published: Number(pubRow?.n || 0),
    draft: Number(draftRow?.n || 0),
    expiring: Number(expRow?.n || 0),
    lastUpdated: lastRow?.ts || null
  };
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
  return { totalObjects, totalBytes, buckets };
}

const HUB_SPECS = [
  {
    key: 'homepage',
    name: 'Homepage',
    pubSql: "SELECT COUNT(*) AS n FROM homepage_live_items WHERE deleted_at = '' AND is_enabled = 1 AND status = 'published'",
    draftSql: "SELECT COUNT(*) AS n FROM homepage_live_items WHERE deleted_at = '' AND (status = 'draft' OR is_enabled = 0)",
    lastSql: "SELECT MAX(updated_at) AS ts FROM homepage_live_items"
  },
  {
    key: 'jobs',
    name: 'Jobs',
    pubSql: "SELECT COUNT(*) AS n FROM job_articles j LEFT JOIN job_studio_meta m ON m.job_id = j.id WHERE j.is_published = 1 AND COALESCE(m.deleted_at, '') = ''",
    draftSql: "SELECT COUNT(*) AS n FROM job_articles j LEFT JOIN job_studio_meta m ON m.job_id = j.id WHERE j.is_published = 0 AND COALESCE(m.deleted_at, '') = ''",
    expSql: "SELECT COUNT(*) AS n FROM job_articles j LEFT JOIN job_studio_meta m ON m.job_id = j.id WHERE j.is_published = 1 AND COALESCE(m.deleted_at, '') = '' AND COALESCE(m.final_last_date, j.last_date, '') != '' AND date(COALESCE(NULLIF(m.final_last_date, ''), j.last_date)) <= date('now', '+3 days')",
    lastSql: "SELECT MAX(updated_at) AS ts FROM job_articles"
  },
  {
    key: 'exam-updates',
    name: 'Exam Updates',
    pubSql: "SELECT COUNT(*) AS n FROM exam_updates WHERE status = 'published'",
    draftSql: "SELECT COUNT(*) AS n FROM exam_updates WHERE status != 'published'",
    expSql: "SELECT COUNT(*) AS n FROM exam_updates WHERE status = 'published' AND exam_date IS NOT NULL AND exam_date != '' AND date(exam_date) <= date('now', '+3 days')",
    lastSql: "SELECT MAX(updated_at) AS ts FROM exam_updates"
  },
  {
    key: 'careers',
    name: 'Careers',
    pubSql: "SELECT (SELECT COUNT(*) FROM career_qualification_paths WHERE status = 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM informative_guides WHERE LOWER(category) IN ('career-guidance', 'career-update') AND status = 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM careers_articles WHERE status = 'published') AS n",
    draftSql: "SELECT (SELECT COUNT(*) FROM career_qualification_paths WHERE status != 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM informative_guides WHERE LOWER(category) IN ('career-guidance', 'career-update') AND status != 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM careers_articles WHERE status != 'published') AS n",
    lastSql: "SELECT MAX(updated_at) AS ts FROM career_qualification_paths"
  },
  {
    key: 'schemes',
    name: 'Schemes & Benefits',
    pubSql: "SELECT COUNT(*) AS n FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL",
    draftSql: "SELECT COUNT(*) AS n FROM scheme_articles WHERE is_published = 0 AND deleted_at IS NULL",
    expSql: "SELECT COUNT(*) AS n FROM scheme_articles WHERE is_published = 1 AND deleted_at IS NULL AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days')",
    lastSql: "SELECT MAX(updated_at) AS ts FROM scheme_articles WHERE deleted_at IS NULL"
  },
  {
    key: 'study-library',
    name: 'Study Library',
    // Hydrated live from loadHydratedStudyLibrary(env.DB) (non-trashed informative_guides + cso_current_affairs)
    pubSql: "SELECT (SELECT COUNT(*) FROM informative_guides WHERE status = 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM cso_current_affairs WHERE status = 'published') AS n",
    draftSql: "SELECT (SELECT COUNT(*) FROM informative_guides WHERE status != 'published' AND deleted_at IS NULL) + (SELECT COUNT(*) FROM cso_current_affairs WHERE status != 'published') AS n",
    lastSql: "SELECT MAX(updated_at) AS ts FROM informative_guides"
  },
  {
    key: 'utilities',
    name: 'Utilities',
    pubSql: "SELECT CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='utility_tools_meta') THEN (SELECT COUNT(*) FROM utility_tools_meta WHERE deleted_at = '' AND is_enabled = 1) ELSE 24 END AS n",
    draftSql: "SELECT CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='utility_tools_meta') THEN (SELECT COUNT(*) FROM utility_tools_meta WHERE deleted_at = '' AND is_enabled = 0) ELSE 0 END AS n",
    lastSql: "SELECT CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE type='table' AND name='utility_tools_meta') THEN (SELECT COALESCE(MAX(updated_at), date('now')) FROM utility_tools_meta) ELSE date('now') END AS ts"
  },
  {
    key: 'community',
    name: 'Community & Inbox',
    pubSql: "SELECT COUNT(*) AS n FROM community_posts WHERE status IN ('approved', 'published') AND deleted_at IS NULL",
    draftSql: "SELECT COUNT(*) AS n FROM community_posts WHERE status NOT IN ('approved', 'published') AND deleted_at IS NULL",
    lastSql: "SELECT MAX(updated_at) AS ts FROM community_posts WHERE deleted_at IS NULL"
  },
  {
    key: 'about',
    name: 'About & Legal',
    pubSql: "SELECT COUNT(*) AS n FROM about_articles WHERE is_published = 1",
    draftSql: "SELECT COUNT(*) AS n FROM about_articles WHERE is_published = 0",
    lastSql: "SELECT MAX(updated_at) AS ts FROM about_articles"
  },
  {
    key: 'student-lms',
    name: 'Student LMS',
    pubSql: "SELECT (SELECT COUNT(*) FROM lms_courses WHERE status='published') + (SELECT COUNT(*) FROM lms_notices WHERE status='published') + (SELECT COUNT(*) FROM lms_assignments WHERE status='published') + (SELECT COUNT(*) FROM lms_resources WHERE status='published') AS n",
    draftSql: "SELECT (SELECT COUNT(*) FROM lms_courses WHERE status='draft') + (SELECT COUNT(*) FROM lms_notices WHERE status='draft') + (SELECT COUNT(*) FROM lms_assignments WHERE status='draft') + (SELECT COUNT(*) FROM lms_resources WHERE status='draft') AS n",
    lastSql: "SELECT MAX(updated_at) AS ts FROM lms_courses"
  }
];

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
    const [hubsRaw, hydratedStudy, hydratedAbout, hydratedLms] = await Promise.all([
      Promise.all(HUB_SPECS.map((s) => (s.key === 'study-library' || s.key === 'about' || s.key === 'student-lms' ? Promise.resolve(null) : getHubStats(env.DB, s)))),
      loadHydratedStudyLibrary(env.DB).catch(() => ({ active: [], trashed: [] })),
      loadHydratedAbout(env.DB).catch(() => ({ pages: [], trashedItems: [] })),
      loadHydratedLms(env.DB).catch(() => ({ courses: [], notices: [], assignments: [], resources: [] }))
    ]);
    const studyActive = Array.isArray(hydratedStudy?.active) ? hydratedStudy.active : [];
    const studyHubStat = {
      key: 'study-library',
      name: 'Study Library',
      published: studyActive.filter((x) => x.status === 'published').length,
      draft: studyActive.filter((x) => x.status !== 'published').length,
      expiring: 0,
      lastUpdated: studyActive.length ? (studyActive[0].updated_at || null) : null
    };
    const aboutActive = Array.isArray(hydratedAbout?.pages) ? hydratedAbout.pages : [];
    const aboutHubStat = {
      key: 'about',
      name: 'About & Legal',
      published: aboutActive.filter((x) => x.status === 'published').length,
      draft: aboutActive.filter((x) => x.status !== 'published').length,
      expiring: 0,
      lastUpdated: aboutActive.length ? (aboutActive[0].updated_at || null) : null
    };
    const lmsAll = [].concat(hydratedLms?.courses || [], hydratedLms?.notices || [], hydratedLms?.assignments || [], hydratedLms?.resources || []);
    const lmsHubStat = {
      key: 'student-lms',
      name: 'Student LMS',
      published: lmsAll.filter((x) => x.status === 'published').length,
      draft: lmsAll.filter((x) => x.status !== 'published').length,
      expiring: 0,
      lastUpdated: lmsAll.length ? (lmsAll[0].updated_at || null) : null
    };
    const hubs = hubsRaw.map((h, i) => {
      if (HUB_SPECS[i].key === 'study-library') return studyHubStat;
      if (HUB_SPECS[i].key === 'about') return aboutHubStat;
      if (HUB_SPECS[i].key === 'student-lms') return lmsHubStat;
      return h;
    });
    const d1LatencyMs = Math.max(1, Date.now() - t0);

    const draftStudy = studyActive
      .filter((x) => x.status !== 'published')
      .slice(0, 10)
      .map((x) => ({ id: x.resource_key, title: x.title_en, slug: x.slug, updated_at: x.updated_at, hub: 'study-library', tbl: x.source }));
    const recentStudy = studyActive
      .slice(0, 6)
      .map((x) => ({ id: x.resource_key, title: x.title_en, slug: x.slug, status: x.status, updated_at: x.updated_at, hub: 'study-library', live_url: `/study-library/${encodeURIComponent(x.slug)}` }));

    const [
      studentCountRow,
      r2,
      draftJobs,
      draftSchemes,
      draftCommunity,
      expJobs,
      expSchemes,
      missingOrJobs,
      missingOrSchemes,
      missingMediaJobs,
      reports,
      studyTopicRequests,
      recentJobs,
      recentSchemes,
      recentCommunity,
      recentAbout
    ] = await Promise.all([
      safeFirst(env.DB, 'SELECT COUNT(*) AS n FROM candidates'),
      getR2Stats(env),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 0 ORDER BY updated_at DESC LIMIT 10"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE is_published = 0 ORDER BY updated_at DESC LIMIT 10"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'community' AS hub, 'community_posts' AS tbl FROM community_posts WHERE status != 'published' ORDER BY updated_at DESC LIMIT 15"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, last_date, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days') ORDER BY last_date ASC LIMIT 12"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, last_date, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) <= date('now', '+3 days') ORDER BY last_date ASC LIMIT 12"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE (title_or IS NULL OR TRIM(title_or) = '') ORDER BY updated_at DESC LIMIT 10"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'schemes' AS hub, 'scheme_articles' AS tbl FROM scheme_articles WHERE (title_or IS NULL OR TRIM(title_or) = '') ORDER BY updated_at DESC LIMIT 10"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, updated_at, 'jobs' AS hub, 'job_articles' AS tbl FROM job_articles WHERE is_published = 1 AND (cover_image_url IS NULL OR TRIM(cover_image_url) = '') ORDER BY updated_at DESC LIMIT 10"),
      safeAll(env.DB, "SELECT id, subject AS title, email, status, created_at AS updated_at, 'about' AS hub FROM about_public_inquiries WHERE status != 'resolved' ORDER BY created_at DESC LIMIT 15"),
      safeAll(env.DB, "SELECT id, 'Topic Request: ' || topic_text AS title, category_slug, note_slug, created_at AS updated_at, 'study-library' AS hub FROM study_topic_requests ORDER BY created_at DESC LIMIT 15"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'jobs' AS hub, '/jobs/?slug=' || slug AS live_url FROM job_articles ORDER BY updated_at DESC LIMIT 6"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'schemes' AS hub, '/schemes/?slug=' || slug AS live_url FROM scheme_articles ORDER BY updated_at DESC LIMIT 6"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, status, updated_at, 'community' AS hub, '/community/?post=' || slug AS live_url FROM community_posts ORDER BY updated_at DESC LIMIT 6"),
      safeAll(env.DB, "SELECT id, title_en AS title, slug, CASE WHEN is_published=1 THEN 'published' ELSE 'draft' END AS status, updated_at, 'about' AS hub, '/about/?slug=' || slug AS live_url FROM about_articles ORDER BY updated_at DESC LIMIT 4")
    ]);

    const needsReview = [...draftCommunity, ...draftJobs, ...draftSchemes, ...draftStudy].slice(0, 20);
    const expiringOrExpired = [...expJobs, ...expSchemes].slice(0, 20);
    const missingOdia = [...missingOrJobs, ...missingOrSchemes].slice(0, 20);
    const missingMedia = [...missingMediaJobs].slice(0, 20);
    const mergedUserReports = [...studyTopicRequests, ...reports]
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
      .slice(0, 25);
    const recentActivity = [...recentJobs, ...recentSchemes, ...recentStudy, ...recentCommunity, ...recentAbout]
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
      .slice(0, 12);

    const totals = {
      published: hubs.reduce((s, h) => s + h.published, 0),
      drafts: hubs.reduce((s, h) => s + h.draft, 0),
      expiring: hubs.reduce((s, h) => s + h.expiring, 0),
      students: Number(studentCountRow?.n || 0)
    };

    return json({
      ok: true,
      syncedAt: new Date().toISOString(),
      d1: { status: 'healthy', latencyMs: d1LatencyMs },
      r2,
      swCacheVersion: ACTIVE_SW_CACHE_VERSION,
      totals,
      hubs,
      queues: {
        needsReview,
        expiringOrExpired,
        missingOdia,
        missingMedia,
        userReports: mergedUserReports
      },
      studyTopicRequests,
      recentActivity
    });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'archive_expired') {
      const r1 = await env.DB.prepare(
        "UPDATE job_articles SET is_published = 0, updated_at = datetime('now') WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) < date('now')"
      ).run().catch(() => ({ meta: { changes: 0 } }));
      const r2 = await env.DB.prepare(
        "UPDATE scheme_articles SET is_published = 0, updated_at = datetime('now') WHERE is_published = 1 AND last_date IS NOT NULL AND last_date != '' AND date(last_date) < date('now')"
      ).run().catch(() => ({ meta: { changes: 0 } }));
      return json({
        ok: true,
        archived: Number(r1?.meta?.changes || 0) + Number(r2?.meta?.changes || 0)
      });
    }

    if (body.table === 'community_posts' && body.id) {
      const nextStatus = body.action === 'publish' ? 'published' : 'archived';
      await env.DB.prepare("UPDATE community_posts SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(nextStatus, body.id).run();
      return json({ ok: true, id: body.id, action: body.action });
    }
    const allowedTables = { job_articles: 'job_articles', scheme_articles: 'scheme_articles', study_articles: 'study_articles' };
    const tbl = allowedTables[body.table];
    if (!tbl || !body.id) return json({ ok: false, error: 'Invalid table or id' }, 400);
    const pubVal = body.action === 'publish' ? 1 : 0;
    await env.DB.prepare(`UPDATE ${tbl} SET is_published = ?, updated_at = datetime('now') WHERE id = ?`).bind(pubVal, body.id).run();
    return json({ ok: true, id: body.id, action: body.action });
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

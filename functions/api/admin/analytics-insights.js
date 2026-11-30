/**
 * Admin Studio — Analytics & Search Insights API (v512)
 * Routes:
 *   GET  /api/admin/analytics-insights?range=7d|30d|90d|all&block=...&status=unresolved|drafted|dismissed|all
 *   POST /api/admin/analytics-insights
 * Guarded by requireAdmin (try/catch -> clean HTTP 401). Zero mock data.
 */
import { requireAdmin } from './ai-providers.js';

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

function normalizeQuery(q) {
  return String(q || '')
    .trim()
    .toLowerCase()
    .replace(/[?!.,;:]+$/g, '')
    .replace(/\s+/g, ' ');
}

function daysForRange(range) {
  if (range === '7d') return 7;
  if (range === '30d') return 30;
  if (range === '90d') return 90;
  return 365;
}

function isoDayOffset(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

async function ensureResolutionTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS search_query_resolutions (
    normalized_query TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'unresolved',
    updated_at TEXT NOT NULL
  )`).run().catch(() => {});
}

export async function handleAdminAnalyticsInsightsApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureResolutionTable(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const range = url.searchParams.get('range') || '30d';
    const blockFilter = (url.searchParams.get('block') || 'all').toLowerCase();
    const statusFilter = (url.searchParams.get('status') || 'unresolved').toLowerCase();
    const days = daysForRange(range);
    const cutoffIso = isoDayOffset(days);
    const prevCutoffIso = isoDayOffset(days * 2);

    const [hpBlocks, jobArts, schemeArts, studyArts, rawZero, resolutions] = await Promise.all([
      safeAll(env.DB, 'SELECT id, section_key, title_en, link_url, clicks_count, updated_at FROM homepage_blocks ORDER BY clicks_count DESC LIMIT 100'),
      safeAll(env.DB, 'SELECT id, slug, title_en, views_count, apply_clicks_count, pdf_downloads_count, updated_at FROM job_articles ORDER BY views_count DESC LIMIT 60'),
      safeAll(env.DB, 'SELECT id, slug, title_en, views_count, updated_at FROM scheme_articles ORDER BY views_count DESC LIMIT 40'),
      safeAll(env.DB, 'SELECT id, slug, title_en, views_count, updated_at FROM study_articles ORDER BY views_count DESC LIMIT 40'),
      safeAll(env.DB, 'SELECT id, query_text, pillar, hit_count, status, last_seen_at, created_at FROM search_zero_results ORDER BY hit_count DESC, last_seen_at DESC LIMIT 300'),
      safeAll(env.DB, 'SELECT normalized_query, status, updated_at FROM search_query_resolutions')
    ]);

    const resMap = new Map();
    resolutions.forEach((r) => resMap.set(r.normalized_query, r.status));

    // Build Top Performing Pages & Blocks
    const allBlocks = [];
    hpBlocks.forEach((b) => {
      const clicks = Number(b.clicks_count || 0);
      allBlocks.push({
        label: b.title_en || b.section_key || 'Homepage Block',
        blockType: b.section_key || 'homepage',
        clicks,
        liveUrl: b.link_url || '/',
        updatedAt: b.updated_at || nowIso
      });
    });
    jobArts.forEach((j) => {
      const clicks = Number(j.views_count || 0) + Number(j.apply_clicks_count || 0) + Number(j.pdf_downloads_count || 0);
      allBlocks.push({
        label: j.title_en || j.slug,
        blockType: 'articles',
        clicks,
        liveUrl: j.slug ? `/jobs/?slug=${encodeURIComponent(j.slug)}` : '/jobs/',
        updatedAt: j.updated_at || nowIso
      });
    });
    schemeArts.forEach((s) => {
      allBlocks.push({
        label: s.title_en || s.slug,
        blockType: 'articles',
        clicks: Number(s.views_count || 0),
        liveUrl: s.slug ? `/schemes/?slug=${encodeURIComponent(s.slug)}` : '/schemes/',
        updatedAt: s.updated_at || nowIso
      });
    });
    studyArts.forEach((st) => {
      allBlocks.push({
        label: st.title_en || st.slug,
        blockType: 'articles',
        clicks: Number(st.views_count || 0),
        liveUrl: st.slug ? `/study-library/?slug=${encodeURIComponent(st.slug)}` : '/study-library/',
        updatedAt: st.updated_at || nowIso
      });
    });

    const filteredBlocks = allBlocks
      .filter((b) => blockFilter === 'all' || b.blockType.toLowerCase().includes(blockFilter))
      .sort((a, b) => b.clicks - a.clicks);

    const totalClicks = allBlocks.reduce((s, b) => s + b.clicks, 0);
    const topBlockObj = allBlocks.sort((a, b) => b.clicks - a.clicks)[0] || { label: '—', clicks: 0 };

    const topBlocks = filteredBlocks.slice(0, 25).map((b) => ({
      ...b,
      sharePct: totalClicks > 0 ? Number(((b.clicks / totalClicks) * 100).toFixed(1)) : 0
    }));

    // Deduplicate Zero-Result Search Queue
    const dedupMap = new Map();
    let totalSearches = 0;
    let curSearches = 0;
    let prevSearches = 0;

    rawZero.forEach((row) => {
      const norm = normalizeQuery(row.query_text);
      if (!norm) return;
      const hits = Number(row.hit_count || 1);
      const day = String(row.last_seen_at || row.created_at || nowIso).slice(0, 10);
      totalSearches += hits;
      if (range === 'all' || day >= cutoffIso) curSearches += hits;
      else if (day >= prevCutoffIso && day < cutoffIso) prevSearches += hits;

      const resolvedStatus = resMap.get(norm) || (row.status === 'resolved' ? 'drafted' : (row.status === 'dismissed' ? 'dismissed' : 'unresolved'));
      const existing = dedupMap.get(norm);
      if (existing) {
        existing.searches += hits;
        if (day > existing.lastSeen) existing.lastSeen = day;
      } else {
        dedupMap.set(norm, {
          normalizedQuery: norm,
          query: row.query_text.trim(),
          searches: hits,
          lastSeen: day,
          status: resolvedStatus
        });
      }
    });

    const allZeroQueries = Array.from(dedupMap.values()).sort((a, b) => b.searches - a.searches || b.lastSeen.localeCompare(a.lastSeen));
    const unresolvedCount = allZeroQueries.filter((q) => q.status === 'unresolved').length;
    const zeroResultQueries = allZeroQueries.filter((q) => statusFilter === 'all' || q.status === statusFilter);

    // Daily Dual-Series Time-Series (last N days, capped at 30 points for clean SVG readability)
    const seriesDays = Math.min(days, 30);
    const dayMap = new Map();
    for (let i = seriesDays - 1; i >= 0; i--) {
      const iso = isoDayOffset(i);
      dayMap.set(iso, { date: iso, clicks: 0, searches: 0 });
    }
    allBlocks.forEach((b) => {
      const day = String(b.updatedAt || '').slice(0, 10);
      if (dayMap.has(day)) dayMap.get(day).clicks += b.clicks;
    });
    rawZero.forEach((r) => {
      const day = String(r.last_seen_at || r.created_at || '').slice(0, 10);
      if (dayMap.has(day)) dayMap.get(day).searches += Number(r.hit_count || 1);
    });
    const dailySeries = Array.from(dayMap.values());

    const searchDeltaPct = prevSearches > 0 ? Math.round(((curSearches - prevSearches) / prevSearches) * 100) : 0;
    const zeroResultRate = totalSearches > 0 ? Number(((unresolvedCount / Math.max(1, allZeroQueries.length)) * 100).toFixed(1)) : 0;

    return json({
      ok: true,
      syncedAt: nowIso,
      range,
      kpis: {
        totalClicks,
        clicksDeltaPct: 0,
        topBlock: { label: topBlockObj.label, clicks: topBlockObj.clicks },
        totalSearches: range === 'all' ? totalSearches : curSearches,
        searchesDeltaPct: searchDeltaPct,
        zeroResultCount: unresolvedCount,
        zeroResultRate
      },
      dailySeries,
      topBlocks,
      zeroResultQueries,
      statusCounts: {
        unresolved: unresolvedCount,
        drafted: allZeroQueries.filter((q) => q.status === 'drafted').length,
        dismissed: allZeroQueries.filter((q) => q.status === 'dismissed').length,
        all: allZeroQueries.length
      }
    });
  }

  if (request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    const setStatus = async (normQuery, status) => {
      const norm = normalizeQuery(normQuery);
      if (!norm) return;
      await env.DB.prepare(`
        INSERT INTO search_query_resolutions (normalized_query, status, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(normalized_query) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
      `).bind(norm, status, nowIso).run();
    };

    if (body.action === 'mark_drafted' && body.query) {
      await setStatus(body.query, 'drafted');
      return json({ ok: true });
    }
    if (body.action === 'dismiss' && body.query) {
      await setStatus(body.query, 'dismissed');
      return json({ ok: true });
    }
    if (body.action === 'restore' && body.query) {
      await setStatus(body.query, 'unresolved');
      return json({ ok: true });
    }
    if (body.action === 'bulk_dismiss' && Array.isArray(body.queries)) {
      for (const q of body.queries.slice(0, 100)) {
        await setStatus(q, 'dismissed');
      }
      return json({ ok: true, count: body.queries.length });
    }
    if (body.action === 'clear_noise') {
      const rawZero = await safeAll(env.DB, 'SELECT query_text FROM search_zero_results LIMIT 300');
      let cleared = 0;
      for (const r of rawZero) {
        const norm = normalizeQuery(r.query_text);
        if (norm.length <= 3 || /^(hi|hello|hey|test|ok|thanks|hii+)$/i.test(norm)) {
          await setStatus(norm, 'dismissed');
          cleared++;
        }
      }
      return json({ ok: true, cleared });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

/**
 * Admin Studio — Analytics & Search Insights API (v539)
 * Routes:
 *   GET  /api/admin/analytics-insights?range=7d|30d|90d|all&block=...&status=unresolved|mapped|drafted|dismissed|all
 *   GET  /api/admin/analytics?range=7d|30d|90d|all&block=...&status=...
 *   POST /api/admin/analytics-insights  (also /api/admin/analytics)
 * Guarded by requireAdmin (try/catch -> clean HTTP 401) & X-CSO-CSRF: 1 on POST.
 * Batched D1 queries (<200ms), Search Aliases mapper, $0 Free-Tier AI Triage,
 * Study Library & Cloud Vault Leaderboard, Student Topic Requests merge.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { ensureStudyHierarchySchema } from '../../_lib/study-hierarchy-v535.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const CORE_UTILITY_TARGETS = [
  { id: 'util-orsp-2017', label: 'ORSP 2017 Pay Matrix & Salary Calculator (Level 1–17)', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/utilities/orsp-salary-calculator/' },
  { id: 'util-age-calc', label: 'Odisha Govt Exam Age & Eligibility Calculator', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/utilities/age-calculator/' },
  { id: 'util-photo-resizer', label: 'OPSC / OSSC Photo & Signature Resizer (KB Compressor)', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/utilities/photo-resizer/' },
  { id: 'util-pdf-tools', label: 'Student PDF Merge, Compress & Exam Form Toolkit', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/utilities/pdf-toolkit/' },
  { id: 'util-cgpa-pct', label: 'Odisha CGPA to Percentage & Marks Converter', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/utilities/cgpa-converter/' },
  { id: 'util-cutoff', label: 'Odisha Exam Results & Cut-Off Estimator', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/study-library/exams-results/' },
  { id: 'util-districts', label: 'Odisha 30 Districts Official Atlas & Collectorate Directory', hubKey: 'utilities', blockType: 'Utility Tool', liveUrl: '/odisha-special/' },
  { id: 'util-schemes-finder', label: 'Odisha Government Schemes & Eligibility Finder', hubKey: 'schemes', blockType: 'Scheme', liveUrl: '/schemes/' },
  { id: 'util-study-hub', label: 'Odisha Study Library — Free Notes, PYQs & Syllabus', hubKey: 'study-library', blockType: 'Study Note', liveUrl: '/study-library/' },
  { id: 'util-jobs-hub', label: 'Odisha Government Jobs & Latest Recruitment Notices', hubKey: 'jobs', blockType: 'Job Notice', liveUrl: '/jobs/' }
];

const NOISE_EXACT_RE = /^(hi|hii+|hello|helo|hey|heyy+|test|testing|ok|okay|okey|thanks|thank you|thx|tq|bye|good morning|good night|good evening|good afternoon|namaskar|namaste|jay jagannath|how are you|who are you|what is your name|are you ai|help|asdf|qwer|123|1234|12345|aaa+|xxx+|\.+|\?+)$/i;
const NOISE_PHRASE_RE = /^(hi\s+there|hello\s+(sir|madam|bro|bot|ai)|how\s+are\s+you|who\s+made\s+you|tell\s+me\s+a\s+joke|i\s+am\s+fine|nice\s+to\s+meet)/i;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export function normalizeSearchQuery(q) {
  return String(q || '')
    .trim()
    .toLowerCase()
    .replace(/[?!.,;:]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function isNoiseSearchQuery(norm) {
  const s = normalizeSearchQuery(norm);
  if (!s || s.length <= 2) return true;
  if (/^[^a-z0-9\u0B00-\u0B7F]+$/.test(s)) return true;
  if (NOISE_EXACT_RE.test(s) || NOISE_PHRASE_RE.test(s)) return true;
  if (/^(.)\1{3,}$/.test(s)) return true;
  return false;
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

async function safeAll(db, sql, params = []) {
  try {
    const stmt = params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const res = await stmt.all();
    return Array.isArray(res && res.results) ? res.results : [];
  } catch {
    return [];
  }
}

let _schemaReadyDb = null;

export async function ensureAnalyticsV539Schema(db) {
  if (!db) return;
  if (_schemaReadyDb === db) return;
  await ensureStudyHierarchySchema(db).catch(() => {});
  const stmts = [
    db.prepare(`CREATE TABLE IF NOT EXISTS search_query_resolutions (
      normalized_query TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'unresolved',
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS search_aliases (
      id TEXT PRIMARY KEY,
      query_normalized TEXT NOT NULL,
      target_url TEXT NOT NULL,
      target_title TEXT NOT NULL,
      target_hub TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_search_aliases_norm
      ON search_aliases(query_normalized)`)
  ];
  try {
    if (typeof db.batch === 'function') {
      await db.batch(stmts);
    } else {
      for (const s of stmts) await s.run().catch(() => {});
    }
  } catch {
    for (const s of stmts) await s.run().catch(() => {});
  }
  _schemaReadyDb = db;
}

function inferHubFromUrl(url) {
  const u = String(url || '').toLowerCase();
  if (u.startsWith('/jobs')) return 'jobs';
  if (u.startsWith('/study-library/exams') || u.startsWith('/results') || u.includes('exam')) return 'exam-updates';
  if (u.startsWith('/schemes')) return 'schemes';
  if (u.startsWith('/study') || u.startsWith('/guides')) return 'study-library';
  if (u.startsWith('/utilities') || u.startsWith('/odisha-special')) return 'utilities';
  if (u.startsWith('/careers')) return 'careers';
  return 'homepage';
}

function hubDisplayLabel(hubKey) {
  const map = {
    jobs: 'Job Notice',
    'exam-updates': 'Exam Update',
    schemes: 'Scheme',
    'study-library': 'Study Note',
    utilities: 'Utility Tool',
    media: 'Cloud PDF',
    careers: 'Career Guide',
    homepage: 'Homepage Block'
  };
  return map[hubKey] || 'Portal Page';
}

function mapHomepageBlockType(sectionKey) {
  const k = String(sectionKey || '').toLowerCase();
  if (k.includes('latest')) return 'Homepage · Latest';
  if (k.includes('popular')) return 'Homepage · Popular';
  if (k.includes('compass')) return 'Homepage · Compass';
  if (k.includes('tool')) return 'Utility Tool';
  return 'Homepage Block';
}

function matchesHubFilter(item, blockFilter) {
  if (!blockFilter || blockFilter === 'all') return true;
  const f = blockFilter.toLowerCase();
  if (f === 'jobs') return item.hubKey === 'jobs';
  if (f === 'exams' || f === 'exam-updates') return item.hubKey === 'exam-updates';
  if (f === 'schemes') return item.hubKey === 'schemes';
  if (f === 'study' || f === 'study-library') return item.hubKey === 'study-library';
  if (f === 'utilities') return item.hubKey === 'utilities';
  if (f === 'media' || f === 'cloud-pdfs') return item.hubKey === 'media';
  if (f === 'homepage') return item.hubKey === 'homepage';
  if (f === 'articles') return ['jobs', 'exam-updates', 'schemes', 'study-library'].includes(item.hubKey);
  return String(item.blockType || '').toLowerCase().includes(f) || String(item.sectionKey || '').toLowerCase().includes(f);
}

async function fetchBatchedAnalyticsData(db) {
  const queries = [
    { key: 'hpBlocks', sql: 'SELECT id, section_key, title_en, link_url, clicks_count, updated_at FROM homepage_blocks ORDER BY clicks_count DESC LIMIT 100' },
    { key: 'jobArts', sql: 'SELECT id, slug, title_en, views_count, apply_clicks_count, pdf_downloads_count, updated_at FROM job_articles ORDER BY views_count DESC LIMIT 80' },
    { key: 'examUpdates', sql: "SELECT id, slug, category, title_en, conducting_body, updated_at FROM exam_updates WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 60" },
    { key: 'schemeArts', sql: 'SELECT id, slug, title_en, views_count, updated_at FROM scheme_articles ORDER BY views_count DESC LIMIT 60' },
    { key: 'studyGuides', sql: "SELECT id, slug, category, title_en, COALESCE(view_count, 0) AS view_count, COALESCE(helpful_yes, 0) AS helpful_yes, COALESCE(helpful_no, 0) AS helpful_no, status, updated_at FROM informative_guides WHERE status != 'deleted' ORDER BY view_count DESC, updated_at DESC LIMIT 100" },
    { key: 'studyArts', sql: 'SELECT id, slug, title_en, views_count, updated_at FROM study_articles ORDER BY views_count DESC LIMIT 60' },
    { key: 'cloudLinks', sql: "SELECT id, slug, title_en, provider, item_kind, target_url, COALESCE(click_count, 0) AS click_count, updated_at FROM media_cloud_links WHERE COALESCE(deleted_at, '') = '' ORDER BY click_count DESC, updated_at DESC LIMIT 80" },
    { key: 'rawZero', sql: 'SELECT id, query_text, pillar, hit_count, status, last_seen_at, created_at FROM search_zero_results ORDER BY hit_count DESC, last_seen_at DESC LIMIT 300' },
    { key: 'resolutions', sql: 'SELECT normalized_query, status, updated_at FROM search_query_resolutions' },
    { key: 'aliases', sql: 'SELECT id, query_normalized, target_url, target_title, target_hub, created_at FROM search_aliases ORDER BY created_at DESC LIMIT 300' },
    { key: 'topicReqs', sql: 'SELECT id, category_slug, note_slug, topic_text, created_at FROM study_topic_requests ORDER BY created_at DESC LIMIT 150' },
    { key: 'semanticHits', sql: 'SELECT query_text, hits, created_at FROM semantic_answer_cache ORDER BY created_at DESC LIMIT 300' }
  ];

  const out = {};
  if (typeof db.batch === 'function') {
    try {
      const batchRes = await db.batch(queries.map((q) => db.prepare(q.sql)));
      queries.forEach((q, idx) => {
        out[q.key] = Array.isArray(batchRes[idx] && batchRes[idx].results) ? batchRes[idx].results : [];
      });
      return { data: out, batched: true };
    } catch {
      // Fall through to safe per-query execution if an optional table/column differs
    }
  }

  const results = await Promise.all(queries.map((q) => safeAll(db, q.sql)));
  queries.forEach((q, idx) => {
    out[q.key] = results[idx] || [];
  });
  return { data: out, batched: false };
}

function heuristicTriageQuery(query, aliasTargets) {
  const norm = normalizeSearchQuery(query);
  if (isNoiseSearchQuery(norm)) {
    return {
      query,
      normalizedQuery: norm,
      action: 'noise',
      reason: 'Short or conversational noise query',
      suggestedHub: '',
      suggestedTitle: '',
      suggestedUrl: ''
    };
  }

  const tokens = norm.split(/\s+/).filter((t) => t.length >= 3);
  let bestTarget = null;
  let bestScore = 0;
  for (const t of aliasTargets) {
    const hay = `${t.label} ${t.liveUrl}`.toLowerCase();
    let hits = 0;
    for (const tok of tokens) {
      if (hay.includes(tok)) hits += 1;
    }
    const ratio = tokens.length ? hits / tokens.length : 0;
    if (hits >= 2 && ratio >= 0.45 && ratio > bestScore) {
      bestScore = ratio;
      bestTarget = t;
    }
  }

  if (bestTarget) {
    return {
      query,
      normalizedQuery: norm,
      action: 'map_alias',
      reason: `Matches existing ${bestTarget.blockType}`,
      suggestedHub: bestTarget.hubKey,
      suggestedTitle: bestTarget.label,
      suggestedUrl: bestTarget.liveUrl
    };
  }

  let hub = 'study-library';
  if (/\b(job|vacancy|recruitment|apply|post|salary|notification|advt|osssc|ossc|opsc|otet|osstet|constable|teacher|peo|ri|ari|amin)\b/i.test(norm)) {
    hub = /\b(notes|syllabus|pyq|mcq|pdf|book|question|paper|history|polity|grammar|odia)\b/i.test(norm) ? 'study-library' : 'jobs';
  } else if (/\b(admit|result|cutoff|cut off|answer key|exam date|schedule|merit list)\b/i.test(norm)) {
    hub = 'exam-updates';
  } else if (/\b(scheme|yojana|subhadra|kalia|biju|scholarship|pension|ration|subsidy|benefit)\b/i.test(norm)) {
    hub = 'schemes';
  } else if (/\b(calculator|orsp|resizer|compress|converter|district|holiday|atlas)\b/i.test(norm)) {
    hub = 'utilities';
  }

  const titled = query.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    query,
    normalizedQuery: norm,
    action: 'create_content',
    reason: `High-intent student demand for ${hubDisplayLabel(hub)}`,
    suggestedHub: hub,
    suggestedTitle: `${titled} — Complete Odisha Guide`,
    suggestedUrl: ''
  };
}

export async function handleAdminAnalyticsInsightsApi(request, env, ctx) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: (authErr && authErr.message) || 'Admin authentication required' }, (authErr && authErr.status) || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureAnalyticsV539Schema(env.DB);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const t0 = Date.now();
    const url = new URL(request.url);
    const range = url.searchParams.get('range') || '30d';
    const blockFilter = (url.searchParams.get('block') || 'all').toLowerCase();
    const statusFilter = (url.searchParams.get('status') || 'unresolved').toLowerCase();
    const days = daysForRange(range);
    const cutoffIso = isoDayOffset(days);
    const prevCutoffIso = isoDayOffset(days * 2);

    const { data, batched } = await fetchBatchedAnalyticsData(env.DB);
    const d1LatencyMs = Math.max(1, Date.now() - t0);

    const resMap = new Map();
    data.resolutions.forEach((r) => resMap.set(r.normalized_query, r.status));

    const aliasMap = new Map();
    data.aliases.forEach((a) => aliasMap.set(a.query_normalized, a));

    // Build Complete Top Performing Pages, Study Notes & Cloud Vault Leaderboard
    const allBlocks = [];
    const seenUrls = new Set();

    data.hpBlocks.forEach((b) => {
      const clicks = Number(b.clicks_count || 0);
      const liveUrl = b.link_url || '/';
      const hubKey = inferHubFromUrl(liveUrl);
      allBlocks.push({
        id: `hp:${b.id}`,
        recordId: String(b.id || ''),
        label: b.title_en || b.section_key || 'Homepage Block',
        blockType: mapHomepageBlockType(b.section_key),
        sectionKey: b.section_key || 'homepage',
        hubKey: b.section_key && b.section_key.includes('tool') ? 'utilities' : (hubKey === 'homepage' ? 'homepage' : hubKey),
        editHub: 'homepage',
        clicks,
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: b.updated_at || nowIso
      });
    });

    data.jobArts.forEach((j) => {
      const clicks = Number(j.views_count || 0) + Number(j.apply_clicks_count || 0) + Number(j.pdf_downloads_count || 0);
      const liveUrl = j.slug ? `/jobs/?slug=${encodeURIComponent(j.slug)}` : '/jobs/';
      seenUrls.add(liveUrl);
      allBlocks.push({
        id: `job:${j.id}`,
        recordId: String(j.id || ''),
        slug: j.slug || '',
        label: j.title_en || j.slug || 'Job Notice',
        blockType: 'Job Notice',
        sectionKey: 'jobs',
        hubKey: 'jobs',
        editHub: 'jobs',
        clicks,
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: j.updated_at || nowIso
      });
    });

    data.examUpdates.forEach((ex) => {
      const liveUrl = ex.slug ? `/study-library/exams-results/?slug=${encodeURIComponent(ex.slug)}` : '/study-library/exams-results/';
      seenUrls.add(liveUrl);
      allBlocks.push({
        id: `exam:${ex.id}`,
        recordId: String(ex.id || ''),
        slug: ex.slug || '',
        label: ex.title_en || ex.slug || 'Exam Update',
        blockType: 'Exam Update',
        sectionKey: 'exam-updates',
        hubKey: 'exam-updates',
        editHub: 'exam-updates',
        clicks: 0,
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: ex.updated_at || nowIso
      });
    });

    data.schemeArts.forEach((s) => {
      const liveUrl = s.slug ? `/schemes/?slug=${encodeURIComponent(s.slug)}` : '/schemes/';
      seenUrls.add(liveUrl);
      allBlocks.push({
        id: `scheme:${s.id}`,
        recordId: String(s.id || ''),
        slug: s.slug || '',
        label: s.title_en || s.slug || 'Government Scheme',
        blockType: 'Scheme',
        sectionKey: 'schemes',
        hubKey: 'schemes',
        editHub: 'schemes',
        clicks: Number(s.views_count || 0),
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: s.updated_at || nowIso
      });
    });

    data.studyGuides.forEach((g) => {
      const liveUrl = g.slug ? `/study-library/${encodeURIComponent(g.slug)}/` : '/study-library/';
      seenUrls.add(liveUrl);
      allBlocks.push({
        id: `guide:${g.id}`,
        recordId: String(g.id || ''),
        slug: g.slug || '',
        label: g.title_en || g.slug || 'Study Note',
        blockType: 'Study Note',
        sectionKey: 'study-library',
        hubKey: 'study-library',
        editHub: 'study-library',
        clicks: Number(g.view_count || 0),
        helpfulYes: Number(g.helpful_yes || 0),
        helpfulNo: Number(g.helpful_no || 0),
        liveUrl,
        updatedAt: g.updated_at || nowIso
      });
    });

    data.studyArts.forEach((st) => {
      const liveUrl = st.slug ? `/study-library/?slug=${encodeURIComponent(st.slug)}` : '/study-library/';
      if (seenUrls.has(liveUrl)) return;
      seenUrls.add(liveUrl);
      allBlocks.push({
        id: `study:${st.id}`,
        recordId: String(st.id || ''),
        slug: st.slug || '',
        label: st.title_en || st.slug || 'Study Resource',
        blockType: 'Study Note',
        sectionKey: 'study-library',
        hubKey: 'study-library',
        editHub: 'study-library',
        clicks: Number(st.views_count || 0),
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: st.updated_at || nowIso
      });
    });

    data.cloudLinks.forEach((cl) => {
      const liveUrl = cl.target_url || `/study-library/`;
      allBlocks.push({
        id: `cloud:${cl.id}`,
        recordId: String(cl.id || ''),
        slug: cl.slug || '',
        label: cl.title_en || cl.slug || 'Cloud Study PDF',
        blockType: 'Cloud PDF',
        sectionKey: 'media',
        hubKey: 'media',
        editHub: 'media',
        clicks: Number(cl.click_count || 0),
        helpfulYes: 0,
        helpfulNo: 0,
        liveUrl,
        updatedAt: cl.updated_at || nowIso
      });
    });

    // Period click totals for clean baseline math
    let curClicks = 0;
    let prevClicks = 0;
    allBlocks.forEach((b) => {
      const day = String(b.updatedAt || '').slice(0, 10);
      if (range === 'all' || day >= cutoffIso) curClicks += b.clicks;
      else if (day >= prevCutoffIso && day < cutoffIso) prevClicks += b.clicks;
    });

    const totalClicks = allBlocks.reduce((s, b) => s + b.clicks, 0);
    const sortedAllBlocks = [...allBlocks].sort((a, b) => b.clicks - a.clicks || String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const topBlockObj = sortedAllBlocks[0] || { id: '', label: '—', clicks: 0, blockType: '', liveUrl: '/', hubKey: 'homepage' };

    const filteredBlocks = sortedAllBlocks.filter((b) => matchesHubFilter(b, blockFilter));
    const zeroClickCount = filteredBlocks.filter((b) => b.clicks === 0).length;
    const activeBlocksCount = filteredBlocks.length - zeroClickCount;

    const topBlocks = filteredBlocks.slice(0, 80).map((b) => ({
      ...b,
      sharePct: totalClicks > 0 ? Number(((b.clicks / totalClicks) * 100).toFixed(1)) : 0
    }));

    // Build searchable Alias Target Picker catalog (utilities + published portal items)
    const aliasTargetMap = new Map();
    CORE_UTILITY_TARGETS.forEach((u) => aliasTargetMap.set(u.liveUrl, u));
    sortedAllBlocks.slice(0, 120).forEach((b) => {
      if (b.liveUrl && b.liveUrl !== '/' && !aliasTargetMap.has(b.liveUrl)) {
        aliasTargetMap.set(b.liveUrl, {
          id: b.id,
          label: b.label,
          hubKey: b.hubKey,
          blockType: b.blockType,
          liveUrl: b.liveUrl
        });
      }
    });
    const aliasTargets = Array.from(aliasTargetMap.values());

    // Deduplicate Zero-Result Search Queue + Merge Student Study Topic Requests
    const dedupMap = new Map();
    let zeroCurHits = 0;
    let zeroPrevHits = 0;
    let zeroAllHits = 0;
    let genuineCurZeroHits = 0;

    data.rawZero.forEach((row) => {
      const norm = normalizeSearchQuery(row.query_text);
      if (!norm) return;
      const hits = Math.max(1, Number(row.hit_count || 1));
      const day = String(row.last_seen_at || row.created_at || nowIso).slice(0, 10);
      const rawTs = String(row.last_seen_at || row.created_at || nowIso);
      const noise = isNoiseSearchQuery(norm);

      zeroAllHits += hits;
      if (range === 'all' || day >= cutoffIso) {
        zeroCurHits += hits;
        if (!noise) genuineCurZeroHits += hits;
      } else if (day >= prevCutoffIso && day < cutoffIso) {
        zeroPrevHits += hits;
      }

      const mappedAlias = aliasMap.get(norm) || null;
      const resolvedStatus = mappedAlias
        ? 'mapped'
        : (resMap.get(norm) || (row.status === 'resolved' ? 'drafted' : (row.status === 'dismissed' ? 'dismissed' : 'unresolved')));

      const existing = dedupMap.get(norm);
      if (existing) {
        existing.searches += hits;
        if (rawTs > existing.lastSeenTs) {
          existing.lastSeenTs = rawTs;
          existing.lastSeen = day;
        }
      } else {
        dedupMap.set(norm, {
          normalizedQuery: norm,
          query: String(row.query_text || '').trim(),
          searches: hits,
          lastSeen: day,
          lastSeenTs: rawTs,
          status: resolvedStatus,
          source: 'zero_search',
          isNoise: noise,
          pillar: row.pillar || '',
          mappedAlias: mappedAlias ? {
            targetUrl: mappedAlias.target_url,
            targetTitle: mappedAlias.target_title,
            targetHub: mappedAlias.target_hub || ''
          } : null
        });
      }
    });

    // Merge Student Study Topic Requests into Demand Queue
    data.topicReqs.forEach((tr) => {
      const norm = normalizeSearchQuery(tr.topic_text);
      if (!norm) return;
      const day = String(tr.created_at || nowIso).slice(0, 10);
      const rawTs = String(tr.created_at || nowIso);
      const mappedAlias = aliasMap.get(norm) || null;
      const resolvedStatus = mappedAlias ? 'mapped' : (resMap.get(norm) || 'unresolved');
      const existing = dedupMap.get(norm);
      if (existing) {
        existing.searches += 1;
        existing.source = 'student_request';
        if (rawTs > existing.lastSeenTs) {
          existing.lastSeenTs = rawTs;
          existing.lastSeen = day;
        }
      } else {
        dedupMap.set(norm, {
          normalizedQuery: norm,
          query: String(tr.topic_text || '').trim(),
          searches: 1,
          lastSeen: day,
          lastSeenTs: rawTs,
          status: resolvedStatus,
          source: 'student_request',
          isNoise: isNoiseSearchQuery(norm),
          pillar: tr.category_slug || 'study-library',
          noteSlug: tr.note_slug || '',
          mappedAlias: mappedAlias ? {
            targetUrl: mappedAlias.target_url,
            targetTitle: mappedAlias.target_title,
            targetHub: mappedAlias.target_hub || ''
          } : null
        });
      }
    });

    // Matched search volume from semantic_answer_cache
    let matchedCurHits = 0;
    let matchedPrevHits = 0;
    let matchedAllHits = 0;
    data.semanticHits.forEach((sh) => {
      const hits = Math.max(1, Number(sh.hits || 1));
      const day = String(sh.created_at || nowIso).slice(0, 10);
      matchedAllHits += hits;
      if (range === 'all' || day >= cutoffIso) matchedCurHits += hits;
      else if (day >= prevCutoffIso && day < cutoffIso) matchedPrevHits += hits;
    });

    const curTotalSearches = matchedCurHits + zeroCurHits;
    const prevTotalSearches = matchedPrevHits + zeroPrevHits;
    const allTotalSearches = matchedAllHits + zeroAllHits;

    const allZeroQueries = Array.from(dedupMap.values())
      .sort((a, b) => Number(a.isNoise) - Number(b.isNoise) || b.searches - a.searches || b.lastSeen.localeCompare(a.lastSeen));

    const unresolvedAll = allZeroQueries.filter((q) => q.status === 'unresolved');
    const genuineUnresolved = unresolvedAll.filter((q) => !q.isNoise);
    const noiseCount = allZeroQueries.filter((q) => q.isNoise && q.status === 'unresolved').length;
    const mappedCount = allZeroQueries.filter((q) => q.status === 'mapped').length;
    const draftedCount = allZeroQueries.filter((q) => q.status === 'drafted').length;
    const dismissedCount = allZeroQueries.filter((q) => q.status === 'dismissed').length;

    const zeroResultQueries = allZeroQueries.filter((q) => statusFilter === 'all' || q.status === statusFilter);

    const hasPriorClicksBaseline = prevClicks > 0;
    const clicksDeltaPct = hasPriorClicksBaseline ? Math.round(((curClicks - prevClicks) / prevClicks) * 100) : null;
    const hasPriorSearchesBaseline = prevTotalSearches > 0;
    const searchesDeltaPct = hasPriorSearchesBaseline ? Math.round(((curTotalSearches - prevTotalSearches) / prevTotalSearches) * 100) : null;

    const totalSearchesDisplay = range === 'all' ? allTotalSearches : curTotalSearches;
    const genuineSearchDenominator = Math.max(1, (range === 'all' ? matchedAllHits : matchedCurHits) + genuineCurZeroHits);
    const unmetDemandPct = genuineUnresolved.length > 0
      ? Number(Math.min(100, (genuineUnresolved.reduce((s, q) => s + q.searches, 0) / genuineSearchDenominator) * 100).toFixed(1))
      : 0;

    // Daily Multi-Series Time-Series with topPage & studyViews/cloudDownloads
    const seriesDays = Math.min(days, 30);
    const dayMap = new Map();
    for (let i = seriesDays - 1; i >= 0; i -= 1) {
      const iso = isoDayOffset(i);
      dayMap.set(iso, {
        date: iso,
        clicks: 0,
        searches: 0,
        matchedSearches: 0,
        zeroSearches: 0,
        studyViews: 0,
        cloudDownloads: 0,
        topPage: '',
        _topPageClicks: -1
      });
    }

    allBlocks.forEach((b) => {
      const day = String(b.updatedAt || '').slice(0, 10);
      const slot = dayMap.get(day);
      if (!slot) return;
      slot.clicks += b.clicks;
      if (b.hubKey === 'study-library') slot.studyViews += b.clicks;
      if (b.hubKey === 'media') slot.cloudDownloads += b.clicks;
      if (b.clicks > slot._topPageClicks) {
        slot._topPageClicks = b.clicks;
        slot.topPage = b.label;
      }
    });

    data.rawZero.forEach((r) => {
      const day = String(r.last_seen_at || r.created_at || '').slice(0, 10);
      const slot = dayMap.get(day);
      if (!slot) return;
      const hits = Math.max(1, Number(r.hit_count || 1));
      slot.zeroSearches += hits;
      slot.searches += hits;
    });

    data.semanticHits.forEach((sh) => {
      const day = String(sh.created_at || '').slice(0, 10);
      const slot = dayMap.get(day);
      if (!slot) return;
      const hits = Math.max(1, Number(sh.hits || 1));
      slot.matchedSearches += hits;
      slot.searches += hits;
    });

    const dailySeries = Array.from(dayMap.values()).map(({ _topPageClicks, ...pt }) => pt);

    // Compact 3-bullet Executive Summary
    const topGenuineGap = genuineUnresolved[0] || null;
    const executiveTakeaways = [
      topBlockObj.clicks > 0
        ? `Top performer: "${topBlockObj.label}" (${topBlockObj.blockType}) leads with ${topBlockObj.clicks} engagement events.`
        : 'Baseline telemetry active — click & view events will rank top performers automatically.',
      topGenuineGap
        ? `Highest unmet student demand: "${topGenuineGap.query}" (${topGenuineGap.searches} searches) — map to an existing page or launch Full-Screen Draft.`
        : 'Zero genuine unmet search gaps right now — every student search is matched or mapped.',
      noiseCount > 0
        ? `${noiseCount} short/conversational noise queries detected separately from real demand (${zeroClickCount} zero-click pages ready for Zero-Click Rescue).`
        : `${activeBlocksCount} active performing pages tracked across Jobs, Exams, Schemes, Study Library & Cloud PDFs (${zeroClickCount} in Zero-Click Rescue).`
    ];

    return json({
      ok: true,
      version: 'v539',
      syncedAt: nowIso,
      range,
      d1LatencyMs,
      d1Batched: batched,
      executiveTakeaways,
      kpis: {
        totalClicks,
        clicksDeltaPct,
        hasPriorClicksBaseline,
        topBlock: {
          id: topBlockObj.id,
          label: topBlockObj.label,
          clicks: topBlockObj.clicks,
          blockType: topBlockObj.blockType,
          liveUrl: topBlockObj.liveUrl
        },
        totalSearches: totalSearchesDisplay,
        matchedSearches: range === 'all' ? matchedAllHits : matchedCurHits,
        zeroResultSearches: range === 'all' ? zeroAllHits : zeroCurHits,
        searchesDeltaPct,
        hasPriorSearchesBaseline,
        zeroResultCount: unresolvedAll.length,
        genuineUnresolvedCount: genuineUnresolved.length,
        noiseCount,
        mappedAliasesCount: data.aliases.length,
        zeroResultRate: unmetDemandPct,
        unmetDemandPct
      },
      dailySeries,
      topBlocks,
      leaderboardMeta: {
        totalCount: filteredBlocks.length,
        activeCount: activeBlocksCount,
        zeroClickCount
      },
      aliasTargets,
      aliases: data.aliases,
      zeroResultQueries,
      statusCounts: {
        unresolved: unresolvedAll.length,
        mapped: mappedCount,
        drafted: draftedCount,
        dismissed: dismissedCount,
        all: allZeroQueries.length
      }
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing required X-CSO-CSRF header' }, 403);
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    const setStatus = async (normQuery, status) => {
      const norm = normalizeSearchQuery(normQuery);
      if (!norm) return;
      await env.DB.prepare(`
        INSERT INTO search_query_resolutions (normalized_query, status, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(normalized_query) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
      `).bind(norm, status, nowIso).run();
    };

    if (body.action === 'map_alias') {
      const norm = normalizeSearchQuery(body.query);
      const targetUrl = String(body.target_url || body.targetUrl || '').trim();
      const targetTitle = String(body.target_title || body.targetTitle || '').trim();
      const targetHub = String(body.target_hub || body.targetHub || inferHubFromUrl(targetUrl)).trim();
      if (!norm || !targetUrl || !targetTitle) {
        return json({ ok: false, error: 'query, target_url, and target_title are required' }, 400);
      }
      if (!targetUrl.startsWith('/') && !targetUrl.startsWith('https://')) {
        return json({ ok: false, error: 'target_url must be a relative path or https URL' }, 400);
      }
      const aliasId = `alias-${crypto.randomUUID().slice(0, 12)}`;
      await env.DB.prepare(`
        INSERT INTO search_aliases (id, query_normalized, target_url, target_title, target_hub, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(query_normalized) DO UPDATE SET
          target_url = excluded.target_url,
          target_title = excluded.target_title,
          target_hub = excluded.target_hub,
          created_at = excluded.created_at
      `).bind(aliasId, norm, targetUrl, targetTitle.slice(0, 180), targetHub.slice(0, 60), nowIso).run();
      await setStatus(norm, 'mapped');
      try {
        await invalidateAllPublicCaches(request, ['/api/public/search-index', '/api/search/semantic'], ctx);
      } catch {}
      return json({ ok: true, mapped: { query_normalized: norm, target_url: targetUrl, target_title: targetTitle, target_hub: targetHub } });
    }

    if (body.action === 'delete_alias' && body.query) {
      const norm = normalizeSearchQuery(body.query);
      await env.DB.prepare('DELETE FROM search_aliases WHERE query_normalized = ?').bind(norm).run();
      await setStatus(norm, 'unresolved');
      try {
        await invalidateAllPublicCaches(request, ['/api/public/search-index', '/api/search/semantic'], ctx);
      } catch {}
      return json({ ok: true });
    }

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
      const list = body.queries.slice(0, 100);
      for (const q of list) {
        await setStatus(q, 'dismissed');
      }
      return json({ ok: true, count: list.length });
    }

    if (body.action === 'clear_noise' || body.action === 'purge_noise') {
      const rawZero = await safeAll(env.DB, 'SELECT id, query_text, last_seen_at, created_at FROM search_zero_results LIMIT 400');
      let cleared = 0;
      for (const r of rawZero) {
        const norm = normalizeSearchQuery(r.query_text);
        if (isNoiseSearchQuery(norm)) {
          await setStatus(norm, 'dismissed');
          cleared += 1;
        }
      }
      let purged = 0;
      if (body.action === 'purge_noise') {
        const cutoff30 = isoDayOffset(30);
        const dismissedRes = await safeAll(env.DB, "SELECT normalized_query, updated_at FROM search_query_resolutions WHERE status = 'dismissed' LIMIT 500");
        const oldDismissedSet = new Set(
          dismissedRes
            .filter((r) => isNoiseSearchQuery(r.normalized_query) && String(r.updated_at || '').slice(0, 10) <= cutoff30)
            .map((r) => r.normalized_query)
        );
        for (const r of rawZero) {
          const norm = normalizeSearchQuery(r.query_text);
          const seenDay = String(r.last_seen_at || r.created_at || '').slice(0, 10);
          if (isNoiseSearchQuery(norm) && (seenDay <= cutoff30 || oldDismissedSet.has(norm))) {
            await env.DB.prepare('DELETE FROM search_zero_results WHERE id = ?').bind(r.id).run().catch(() => {});
            purged += 1;
          }
        }
      }
      return json({ ok: true, cleared, purged });
    }

    if (body.action === 'ai_triage') {
      const queriesInput = Array.isArray(body.queries) && body.queries.length
        ? body.queries.slice(0, 25).map((q) => String(q || '').trim()).filter(Boolean)
        : (await safeAll(env.DB, 'SELECT query_text FROM search_zero_results ORDER BY hit_count DESC LIMIT 25'))
            .map((r) => String(r.query_text || '').trim())
            .filter(Boolean);

      if (!queriesInput.length) {
        return json({ ok: true, provider: 'none', items: [] });
      }

      const existingJobs = await safeAll(env.DB, 'SELECT slug, title_en FROM job_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 25');
      const existingSchemes = await safeAll(env.DB, 'SELECT slug, title_en FROM scheme_articles WHERE is_published = 1 ORDER BY updated_at DESC LIMIT 20');
      const existingGuides = await safeAll(env.DB, "SELECT slug, title_en FROM informative_guides WHERE status = 'published' ORDER BY updated_at DESC LIMIT 25");

      const aliasTargets = [
        ...CORE_UTILITY_TARGETS,
        ...existingJobs.map((j) => ({ label: j.title_en, hubKey: 'jobs', blockType: 'Job Notice', liveUrl: `/jobs/?slug=${encodeURIComponent(j.slug)}` })),
        ...existingSchemes.map((s) => ({ label: s.title_en, hubKey: 'schemes', blockType: 'Scheme', liveUrl: `/schemes/?slug=${encodeURIComponent(s.slug)}` })),
        ...existingGuides.map((g) => ({ label: g.title_en, hubKey: 'study-library', blockType: 'Study Note', liveUrl: `/study-library/${encodeURIComponent(g.slug)}/` }))
      ];

      let aiItems = null;
      let providerUsed = 'deterministic_fallback';
      let modelUsed = 'rules-v539';

      try {
        const aiRes = await invokeStudioAi(env, {
          task: 'analytics_triage',
          structuredJson: true,
          maxTokens: 1400,
          systemPrompt: [
            'You are CSOdisha Search Intelligence Editor for an Odisha govt jobs, schemes & study portal.',
            'Classify each unresolved search query into exactly one action:',
            '- "noise": chitchat, greeting, gibberish, or meaningless single words.',
            '- "map_alias": clearly matches one of the provided existing portal URLs (pick exact URL & title from catalog).',
            '- "create_content": genuine student/citizen demand needing a new post (pick suggestedHub from: jobs, exam-updates, schemes, study-library, utilities, careers, and propose a crisp suggestedTitle).',
            'Return ONLY valid JSON: { "items": [ { "query": "...", "action": "create_content|map_alias|noise", "reason": "...", "suggestedHub": "...", "suggestedTitle": "...", "suggestedUrl": "..." } ] }.'
          ].join('\n'),
          userPrompt: JSON.stringify({
            queries: queriesInput,
            existingPagesCatalog: aliasTargets.slice(0, 40).map((t) => ({ title: t.label, url: t.liveUrl, hub: t.hubKey }))
          })
        });

        if (aiRes && aiRes.ok && aiRes.data && Array.isArray(aiRes.data.items)) {
          aiItems = aiRes.data.items.map((item) => {
            const q = String(item.query || '').trim();
            const act = ['create_content', 'map_alias', 'noise'].includes(item.action) ? item.action : 'create_content';
            return {
              query: q,
              normalizedQuery: normalizeSearchQuery(q),
              action: act,
              reason: String(item.reason || '').slice(0, 140),
              suggestedHub: String(item.suggestedHub || 'study-library').slice(0, 40),
              suggestedTitle: String(item.suggestedTitle || q).slice(0, 140),
              suggestedUrl: String(item.suggestedUrl || '').slice(0, 200)
            };
          }).filter((x) => x.query);
          providerUsed = aiRes.provider || 'free_tier_ai';
          modelUsed = aiRes.model || '';
        }
      } catch {
        aiItems = null;
      }

      if (!aiItems || !aiItems.length) {
        aiItems = queriesInput.map((q) => heuristicTriageQuery(q, aliasTargets));
      }

      return json({
        ok: true,
        provider: providerUsed,
        model: modelUsed,
        items: aiItems
      });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

/**
 * Admin Studio & Public Sync — Careers Studio API (v520)
 * Routes:
 *   GET/POST /api/admin/careers-studio   (requireAdmin -> clean HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/careers-live    (public SWR, or ?preview=draft no-store for admins)
 * Non-destructive companion tables — preserves 100% of Bucket A career pathways & insights.
 */
import { requireAdmin } from './ai-providers.js';
import { ensureCareersHubSchema, sanitizeCareerSlug } from '../../_lib/careers-hub-v475.js';

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0'
};

const PUBLIC_SWR_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=30, stale-while-revalidate=300'
};

function json(data, status = 200, headers = NO_STORE_HEADERS) {
  return new Response(JSON.stringify(data), { status, headers });
}

const VERIFIED_GOV_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|ac\.in|org\.in|samsodisha\.gov\.in|ojee\.nic\.in|worldskillcenter\.org|apprenticeshipindia\.gov\.in|nats\.education\.gov\.in)(\/|$)/i;

const DEFAULT_PORTAL_CONFIG = {
  default_explorer_tab: 'by-qualification',
  show_qualification_chips: true,
  show_stream_chips: true,
  show_featured_rail: true,
  show_jobs_crosslinks: true,
  show_scholarships_crosslinks: true,
  show_utilities_crosslinks: true,
  explore_formats: [
    { key: 'by-qualification', label_en: 'Career by Qualification — What Can I Be?', label_or: 'ଯୋଗ୍ୟତା ଅନୁଯାୟୀ କ୍ୟାରିୟର୍', href: '/careers/by-qualification/', icon: '🧭', enabled: true, sort_order: 1 },
    { key: 'all', label_en: 'All Career Insights', label_or: 'ସମସ୍ତ କ୍ୟାରିୟର୍ ପରାମର୍ଶ', href: '/careers/', icon: '✨', enabled: true, sort_order: 2 },
    { key: 'update', label_en: 'Career Updates & Trends', label_or: 'କ୍ୟାରିୟର୍ ଅପଡେଟ୍ ଓ ଟ୍ରେଣ୍ଡ', href: '/careers/?format=update', icon: '📈', enabled: true, sort_order: 3 },
    { key: 'guide', label_en: 'Lifelong Guides & Essays', label_or: 'ଦୀର୍ଘକାଳୀନ ଗାଇଡ୍ ଓ ପ୍ରବନ୍ଧ', href: '/careers/?format=guide', icon: '📖', enabled: true, sort_order: 4 }
  ],
  pursuit_pillars: [
    { slug: 'discovery', label_en: 'Self-Discovery & Direction', label_or: 'ଆତ୍ମ-ଅନ୍ୱେଷଣ ଓ ଦିଗ', icon: '🔍', enabled: true, sort_order: 1 },
    { slug: 'skills-craft', label_en: 'Skills, Tech & Creative Craft', label_or: 'ଦକ୍ଷତା, ପ୍ରଯୁକ୍ତି ଓ ସୃଜନଶୀଳ କଳା', icon: '🛠️', enabled: true, sort_order: 2 },
    { slug: 'higher-studies', label_en: 'Higher Studies & Research', label_or: 'ଉଚ୍ଚ ଶିକ୍ଷା ଓ ଗବେଷଣା', icon: '🎓', enabled: true, sort_order: 3 },
    { slug: 'entrepreneurship', label_en: 'Entrepreneurship & Freelancing', label_or: 'ଉଦ୍ୟମିତା ଓ ଫ୍ରିଲାନ୍ସିଂ', icon: '🚀', enabled: true, sort_order: 4 },
    { slug: 'public-impact', label_en: 'Public Service & Social Impact', label_or: 'ଜନସେବା ଓ ସାମାଜିକ ପ୍ରଭାବ', icon: '🏛️', enabled: true, sort_order: 5 },
    { slug: 'growth', label_en: 'Professional Growth & Life Skills', label_or: 'ବୃତ୍ତିଗତ ବିକାଶ ଓ ଜୀବନ ଦକ୍ଷତା', icon: '🌱', enabled: true, sort_order: 6 }
  ],
  qualification_tiers: [
    { key: '10th', label_en: 'Class 10th', label_or: 'ଦଶମ ଶ୍ରେଣୀ', enabled: true },
    { key: '12th', label_en: '+2 / Higher Secondary', label_or: '+୨ / ଉଚ୍ଚ ମାଧ୍ୟମିକ', enabled: true },
    { key: 'iti', label_en: 'ITI / Vocational', label_or: 'ITI / ବୃତ୍ତିମୂଳକ', enabled: true },
    { key: 'diploma', label_en: 'Polytechnic Diploma', label_or: 'ପଲିଟେକ୍ନିକ୍ ଡିପ୍ଲୋମା', enabled: true },
    { key: 'graduate', label_en: 'Graduate', label_or: 'ସ୍ନାତକ', enabled: true },
    { key: 'postgraduate', label_en: 'Postgraduate & Research', label_or: 'ସ୍ନାତକୋତ୍ତର ଓ ଗବେଷଣା', enabled: true }
  ]
};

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

function parseJson(raw, fallback) {
  if (raw && typeof raw === 'object') return raw;
  try {
    const v = JSON.parse(raw || '');
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

function splitSteps(raw) {
  if (Array.isArray(raw)) return raw.map((x) => String(x || '').trim()).filter(Boolean);
  return String(raw || '').split(/\r?\n|;\s*/).map((x) => x.trim()).filter(Boolean);
}

async function ensureCareersStudioSchema(db) {
  await ensureCareersHubSchema(db);
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS career_studio_meta (
      item_key TEXT PRIMARY KEY,
      item_kind TEXT NOT NULL,
      qualification_tier TEXT DEFAULT '',
      stream_tags_json TEXT DEFAULT '[]',
      pillar_slug TEXT DEFAULT '',
      pathway_group TEXT DEFAULT '',
      ncrf_level TEXT DEFAULT '',
      duration_text TEXT DEFAULT '',
      salary_range TEXT DEFAULT '',
      orsp_level TEXT DEFAULT '',
      admission_portal TEXT DEFAULT '',
      official_url TEXT DEFAULT '',
      brochure_pdf_url TEXT DEFAULT '',
      top_odisha_institutes TEXT DEFAULT '',
      next_steps_en_json TEXT DEFAULT '[]',
      next_steps_or_json TEXT DEFAULT '[]',
      progression_ids_json TEXT DEFAULT '[]',
      cross_links_json TEXT DEFAULT '{}',
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS career_revisions (
      id TEXT PRIMARY KEY,
      item_key TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS careers_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);
}

async function saveCareerRevision(db, itemKey, label, snapshot) {
  const revId = `crev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO career_revisions (id, item_key, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, String(itemKey), label, JSON.stringify(snapshot || {}), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM career_revisions
    WHERE item_key = ? AND id NOT IN (
      SELECT id FROM career_revisions WHERE item_key = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(String(itemKey), String(itemKey)).run().catch(() => {});
}

function computeSeoScore(item) {
  let pts = 0;
  if (String(item.title_en || '').trim().length >= 8) pts += 20;
  if (String(item.title_or || '').trim().length >= 3) pts += 15;
  if (String(item.summary_en || '').trim().length >= 35) pts += 15;
  if (String(item.summary_or || '').trim().length >= 10 || (item.next_steps_or_list && item.next_steps_or_list.length > 0)) pts += 15;
  if ((item.next_steps_en_list && item.next_steps_en_list.length > 0) || String(item.body_en || '').trim().length >= 80) pts += 15;
  if (String(item.pillar_slug || '').trim() && (String(item.qualification_tier || '').trim() || String(item.career_format || '').trim())) pts += 10;
  if (String(item.official_url || '').trim() || String(item.brochure_pdf_url || '').trim() || String(item.admission_portal || '').trim()) pts += 10;
  return Math.min(100, pts);
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM careers_portal_config WHERE config_key = 'portal_settings'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    explore_formats: Array.isArray(parsed.explore_formats) && parsed.explore_formats.length ? parsed.explore_formats : DEFAULT_PORTAL_CONFIG.explore_formats,
    pursuit_pillars: Array.isArray(parsed.pursuit_pillars) && parsed.pursuit_pillars.length ? parsed.pursuit_pillars : DEFAULT_PORTAL_CONFIG.pursuit_pillars,
    qualification_tiers: Array.isArray(parsed.qualification_tiers) && parsed.qualification_tiers.length ? parsed.qualification_tiers : DEFAULT_PORTAL_CONFIG.qualification_tiers
  };
}

async function loadTelemetryMap(db) {
  const map = new Map();
  const clickRows = await safeAll(db, "SELECT target_url, COUNT(*) AS n FROM homepage_click_events WHERE target_url LIKE '/careers%' GROUP BY target_url");
  for (const r of clickRows) {
    const u = String(r.target_url || '');
    const cur = map.get(u) || { views: 0, clicks: 0, saves: 0 };
    cur.clicks += Number(r.n || 0);
    map.set(u, cur);
  }
  const evRows = await safeAll(db, "SELECT path, COUNT(*) AS n FROM analytics_events WHERE path LIKE '/careers%' GROUP BY path");
  for (const r of evRows) {
    const u = String(r.path || '');
    const cur = map.get(u) || { views: 0, clicks: 0, saves: 0 };
    cur.views += Number(r.n || 0);
    map.set(u, cur);
  }
  return map;
}

async function loadHydratedCareers(db) {
  const [pathRows, guideRows, legacyArticleRows, metaRows, telemetryMap] = await Promise.all([
    safeAll(db, 'SELECT * FROM career_qualification_paths ORDER BY qual_level ASC, sort_order ASC, id ASC LIMIT 500'),
    safeAll(db, "SELECT * FROM informative_guides WHERE LOWER(category) IN ('career-guidance', 'career-update') ORDER BY is_pinned DESC, updated_at DESC LIMIT 300"),
    safeAll(db, 'SELECT * FROM careers_articles ORDER BY featured DESC, updated_at DESC LIMIT 200'),
    safeAll(db, 'SELECT * FROM career_studio_meta'),
    loadTelemetryMap(db)
  ]);

  const metaMap = new Map(metaRows.map((m) => [String(m.item_key), m]));
  const pathways = [];
  const insights = [];
  const trashedItems = [];

  for (const r of pathRows) {
    const itemKey = `path:${r.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(r.deleted_at || m.deleted_at);
    const stepsEn = parseJson(m.next_steps_en_json, []).length ? parseJson(m.next_steps_en_json, []) : splitSteps(r.next_steps_en);
    const stepsOr = parseJson(m.next_steps_or_json, []).length ? parseJson(m.next_steps_or_json, []) : splitSteps(r.next_steps_or);
    const streamTags = parseJson(m.stream_tags_json, []);
    if (!streamTags.length && r.stream_key) streamTags.push(r.stream_key);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get('/careers/by-qualification/') || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: r.id,
      item_kind: 'pathway',
      qual_level: m.qualification_tier || r.qual_level || '12th',
      qualification_tier: m.qualification_tier || r.qual_level || '12th',
      stream_key: r.stream_key || (streamTags[0] || 'any'),
      stream_label_en: r.stream_label_en || 'Any Stream',
      stream_label_or: r.stream_label_or || '',
      stream_tags: streamTags,
      pathway_bucket: m.pathway_group || r.pathway_bucket || 'direct-roles',
      pathway_group: m.pathway_group || r.pathway_bucket || 'direct-roles',
      pillar_slug: m.pillar_slug || r.related_pillar || 'discovery',
      related_pillar: m.pillar_slug || r.related_pillar || 'discovery',
      title_en: r.title_en || '',
      title_or: r.title_or || '',
      summary_en: r.summary_en || '',
      summary_or: r.summary_or || '',
      next_steps_en: stepsEn.join('\n'),
      next_steps_or: stepsOr.join('\n'),
      next_steps_en_list: stepsEn,
      next_steps_or_list: stepsOr,
      skills_tags: r.skills_tags || '',
      job_qual_filter: r.job_qual_filter || '',
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      sort_order: Number(r.sort_order || 0),
      status: r.status || 'published',
      is_pinned: Number(m.is_pinned || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (r.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || r.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else pathways.push(item);
  }

  const seenSlugs = new Set();
  for (const g of guideRows) {
    const itemKey = `guide:${g.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(g.deleted_at || m.deleted_at);
    if (g.slug) seenSlugs.add(g.slug);
    const stepsEn = parseJson(m.next_steps_en_json, []);
    const stepsOr = parseJson(m.next_steps_or_json, []);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get(`/careers/${g.slug}`) || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: g.id,
      source_table: 'informative_guides',
      item_kind: 'insight',
      slug: g.slug || '',
      career_format: g.career_format === 'update' ? 'update' : 'guide',
      pillar_slug: m.pillar_slug || g.pursuit_pillar || 'discovery',
      pursuit_pillar: m.pillar_slug || g.pursuit_pillar || 'discovery',
      life_stage: g.life_stage || 'explorer',
      qualification_tier: m.qualification_tier || '',
      stream_tags: parseJson(m.stream_tags_json, []),
      title_en: g.title_en || '',
      title_or: g.title_or || '',
      summary_en: g.summary_en || '',
      summary_or: g.summary_or || '',
      body_en: g.body_en || '',
      body_or: g.body_or || '',
      read_time_min: Number(g.read_time_min || 5),
      next_steps_en_list: stepsEn,
      next_steps_or_list: stepsOr,
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      status: g.status || 'published',
      is_pinned: Number(m.is_pinned || g.is_pinned || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (g.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || g.updated_at || g.created_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else insights.push(item);
  }

  for (const c of legacyArticleRows) {
    if (c.slug && seenSlugs.has(c.slug)) continue;
    const itemKey = `article:${c.id}`;
    const m = metaMap.get(itemKey) || {};
    const isTrashed = Boolean(m.deleted_at);
    const officialUrl = m.official_url || '';
    const brochurePdf = m.brochure_pdf_url || '';
    const tel = telemetryMap.get(`/careers/${c.slug}`) || { views: 0, clicks: 0, saves: 0 };

    const item = {
      item_key: itemKey,
      id: c.id,
      source_table: 'careers_articles',
      item_kind: 'insight',
      slug: c.slug || '',
      career_format: 'guide',
      pillar_slug: m.pillar_slug || (c.track_slug === 'odisha-govt' || c.track_slug === 'central-govt' ? 'public-impact' : 'discovery'),
      pursuit_pillar: m.pillar_slug || (c.track_slug === 'odisha-govt' || c.track_slug === 'central-govt' ? 'public-impact' : 'discovery'),
      life_stage: c.career_stage || 'explorer',
      qualification_tier: m.qualification_tier || '',
      stream_tags: parseJson(m.stream_tags_json, []),
      title_en: c.title_en || '',
      title_or: c.title_or || '',
      summary_en: c.summary_en || '',
      summary_or: c.summary_or || '',
      body_en: c.roadmap_body_en || '',
      body_or: c.roadmap_body_or || '',
      read_time_min: 6,
      next_steps_en_list: parseJson(m.next_steps_en_json, []),
      next_steps_or_list: parseJson(m.next_steps_or_json, []),
      ncrf_level: m.ncrf_level || '',
      duration_text: m.duration_text || '',
      salary_range: m.salary_range || '',
      orsp_level: m.orsp_level || '',
      admission_portal: m.admission_portal || '',
      official_url: officialUrl,
      brochure_pdf_url: brochurePdf,
      top_odisha_institutes: m.top_odisha_institutes || '',
      progression_ids: parseJson(m.progression_ids_json, []),
      cross_links: parseJson(m.cross_links_json, {}),
      status: c.status || 'published',
      is_pinned: Number(m.is_pinned || c.featured || 0),
      is_enabled: m.is_enabled !== undefined ? Number(m.is_enabled) : (c.status === 'published' ? 1 : 0),
      publish_at: m.publish_at || '',
      expire_at: m.expire_at || '',
      verified_gov: Number(m.verified_gov || (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf) ? 1 : 0)),
      views: Number(tel.views || 0),
      clicks: Number(tel.clicks || 0),
      saves: Number(tel.saves || 0),
      updated_at: m.updated_at || c.updated_at || ''
    };
    item.enOrParity = Boolean(item.title_en.trim() && item.title_or.trim());
    item.seoScore = computeSeoScore(item);
    if (isTrashed) trashedItems.push(item);
    else insights.push(item);
  }

  pathways.sort((a, b) => (b.is_pinned - a.is_pinned) || (a.sort_order - b.sort_order) || String(a.title_en).localeCompare(String(b.title_en)));
  insights.sort((a, b) => (b.is_pinned - a.is_pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
  return { pathways, insights, trashedItems };
}

function buildPublicJsonLd(pathways, insights) {
  const nowIso = new Date().toISOString();
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://csodisha.com/' },
      { '@type': 'ListItem', position: 2, name: 'Careers', item: 'https://csodisha.com/careers/' }
    ]
  };
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Odisha Career Pathways & Insights — Common Sense Odisha',
    numberOfItems: pathways.length + insights.length,
    itemListElement: [
      ...pathways.slice(0, 20).map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: p.title_en,
        url: `https://csodisha.com/careers/by-qualification/?qual=${encodeURIComponent(p.qual_level)}`
      })),
      ...insights.slice(0, 20).map((ins, idx) => ({
        '@type': 'ListItem',
        position: Math.min(20, pathways.length) + idx + 1,
        name: ins.title_en,
        url: `https://csodisha.com/careers/${encodeURIComponent(ins.slug)}`
      }))
    ]
  };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Odisha Career Pathways, Qualification Explorer & Lifelong Insights',
    dateModified: nowIso,
    author: { '@type': 'Organization', name: 'CSOdisha Career Desk' },
    publisher: { '@type': 'Organization', name: 'Common Sense Odisha', url: 'https://csodisha.com/' },
    mainEntityOfPage: 'https://csodisha.com/careers/'
  };
  return [breadcrumb, itemList, article];
}

// ============================================================================
// PUBLIC LIVE SYNC ENDPOINT: GET /api/public/careers-live
// ============================================================================
export async function handlePublicCareersLiveApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);
  await ensureCareersStudioSchema(env.DB);

  const url = new URL(request.url);
  const wantDraft = url.searchParams.get('preview') === 'draft';
  let isAdminPreview = false;
  if (wantDraft) {
    try {
      const actor = await requireAdmin(request, env);
      isAdminPreview = Boolean(actor);
    } catch {
      isAdminPreview = false;
    }
  }

  const nowIso = new Date().toISOString();
  const [portalConfig, data] = await Promise.all([
    loadPortalConfig(env.DB),
    loadHydratedCareers(env.DB)
  ]);

  const filterLive = (list) => list.filter((it) => {
    if (isAdminPreview) return true;
    if (it.status !== 'published' || Number(it.is_enabled) !== 1) return false;
    if (it.publish_at && it.publish_at > nowIso) return false;
    if (it.expire_at && it.expire_at < nowIso) return false;
    return true;
  });

  const livePathways = filterLive(data.pathways);
  const liveInsights = filterLive(data.insights);

  return json(
    {
      ok: true,
      preview: isAdminPreview,
      portalConfig,
      pathways: livePathways,
      insights: liveInsights,
      jsonLd: buildPublicJsonLd(livePathways, liveInsights),
      syncedAt: nowIso
    },
    200,
    isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS
  );
}

// ============================================================================
// ADMIN CAREERS STUDIO API: GET & POST /api/admin/careers-studio
// ============================================================================
export async function handleAdminCareersStudioApi(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureCareersStudioSchema(env.DB);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();

  if (request.method === 'GET') {
    const itemKey = String(url.searchParams.get('itemKey') || '').trim();
    const [data, portalConfig, revisions] = await Promise.all([
      loadHydratedCareers(env.DB),
      loadPortalConfig(env.DB),
      itemKey
        ? safeAll(env.DB, 'SELECT id, item_key, label, created_at FROM career_revisions WHERE item_key = ? ORDER BY created_at DESC LIMIT 5', [itemKey])
        : safeAll(env.DB, 'SELECT id, item_key, label, created_at FROM career_revisions ORDER BY created_at DESC LIMIT 25')
    ]);

    const allActive = [...data.pathways, ...data.insights];
    const publishedLive = allActive.filter((x) => x.status === 'published' && Number(x.is_enabled) === 1).length;
    const draftScheduled = allActive.filter((x) => x.status !== 'published' || Number(x.is_enabled) !== 1 || (x.publish_at && x.publish_at > nowIso)).length;
    const missingOdia = allActive.filter((x) => !String(x.title_or || '').trim()).length;
    const totalEngagement = allActive.reduce((sum, x) => sum + Number(x.views || 0) + Number(x.clicks || 0) + Number(x.saves || 0), 0);

    return json({
      ok: true,
      pathways: data.pathways,
      insights: data.insights,
      trashedItems: data.trashedItems,
      portalConfig,
      revisions,
      kpis: {
        totalPathways: data.pathways.length,
        totalInsights: data.insights.length,
        publishedLive,
        draftScheduled,
        missingOdia,
        totalEngagement,
        trashCount: data.trashedItems.length
      },
      syncedAt: nowIso
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }
    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const action = String(body.action || '');

    if (action === 'save_pathway') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'English pathway title is required.' }, 400);
      const stepsEnArr = Array.isArray(body.next_steps_en_list) ? body.next_steps_en_list.map((s) => String(s || '').trim()).filter(Boolean) : splitSteps(body.next_steps_en);
      const stepsOrArr = Array.isArray(body.next_steps_or_list) ? body.next_steps_or_list.map((s) => String(s || '').trim()).filter(Boolean) : splitSteps(body.next_steps_or);
      const streamTags = Array.isArray(body.stream_tags) && body.stream_tags.length
        ? body.stream_tags.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
        : [String(body.stream_key || 'any').trim().toLowerCase() || 'any'];
      const primaryStream = streamTags[0] || 'any';
      const qual = String(body.qual_level || body.qualification_tier || '12th').trim().toLowerCase();
      const bucket = String(body.pathway_bucket || body.pathway_group || 'direct-roles').trim().toLowerCase();
      const pillar = String(body.pillar_slug || body.related_pillar || 'discovery').trim().toLowerCase();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const isEnabled = status === 'published' && body.is_enabled !== 0 ? 1 : 0;
      const officialUrl = String(body.official_url || '').trim();
      const brochurePdf = String(body.brochure_pdf_url || '').trim();
      const verifiedGov = (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf)) ? 1 : 0;

      let pathId = body.id ? Number(body.id) : 0;
      if (pathId) {
        const prev = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [pathId]);
        if (prev) await saveCareerRevision(env.DB, `path:${pathId}`, 'Before pathway edit', prev);
        await env.DB.prepare(`
          UPDATE career_qualification_paths
          SET qual_level=?, stream_key=?, stream_label_en=?, stream_label_or=?, pathway_bucket=?, title_en=?, title_or=?, summary_en=?, summary_or=?, next_steps_en=?, next_steps_or=?, skills_tags=?, related_pillar=?, job_qual_filter=?, sort_order=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          qual, primaryStream, String(body.stream_label_en || primaryStream).slice(0, 100), String(body.stream_label_or || '').slice(0, 100),
          bucket, titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          stepsEnArr.join('\n').slice(0, 1200), stepsOrArr.join('\n').slice(0, 1200),
          String(body.skills_tags || '').slice(0, 300), pillar, String(body.job_qual_filter || qual).slice(0, 50),
          Number(body.sort_order || 0), status, nowIso, pathId
        ).run();
      } else {
        const ins = await env.DB.prepare(`
          INSERT INTO career_qualification_paths (qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket, title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, skills_tags, related_pillar, job_qual_filter, sort_order, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          qual, primaryStream, String(body.stream_label_en || primaryStream).slice(0, 100), String(body.stream_label_or || '').slice(0, 100),
          bucket, titleEn.slice(0, 220), String(body.title_or || '').slice(0, 240),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          stepsEnArr.join('\n').slice(0, 1200), stepsOrArr.join('\n').slice(0, 1200),
          String(body.skills_tags || '').slice(0, 300), pillar, String(body.job_qual_filter || qual).slice(0, 50),
          Number(body.sort_order || 0), status, nowIso
        ).run();
        pathId = Number(ins?.meta?.last_row_id || 0);
      }

      const itemKey = `path:${pathId}`;
      await env.DB.prepare(`
        INSERT INTO career_studio_meta (
          item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
          ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
          brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
          progression_ids_json, cross_links_json, is_pinned, is_enabled, publish_at, expire_at,
          verified_gov, deleted_at, updated_at
        ) VALUES (?, 'pathway', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_key) DO UPDATE SET
          qualification_tier=excluded.qualification_tier, stream_tags_json=excluded.stream_tags_json,
          pillar_slug=excluded.pillar_slug, pathway_group=excluded.pathway_group, ncrf_level=excluded.ncrf_level,
          duration_text=excluded.duration_text, salary_range=excluded.salary_range, orsp_level=excluded.orsp_level,
          admission_portal=excluded.admission_portal, official_url=excluded.official_url,
          brochure_pdf_url=excluded.brochure_pdf_url, top_odisha_institutes=excluded.top_odisha_institutes,
          next_steps_en_json=excluded.next_steps_en_json, next_steps_or_json=excluded.next_steps_or_json,
          progression_ids_json=excluded.progression_ids_json, cross_links_json=excluded.cross_links_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        itemKey, qual, JSON.stringify(streamTags), pillar, bucket,
        String(body.ncrf_level || '').slice(0, 40), String(body.duration_text || '').slice(0, 80),
        String(body.salary_range || '').slice(0, 120), String(body.orsp_level || '').slice(0, 60),
        String(body.admission_portal || '').slice(0, 120), officialUrl.slice(0, 500),
        brochurePdf.slice(0, 500), String(body.top_odisha_institutes || '').slice(0, 400),
        JSON.stringify(stepsEnArr), JSON.stringify(stepsOrArr),
        JSON.stringify(Array.isArray(body.progression_ids) ? body.progression_ids : []),
        JSON.stringify(body.cross_links && typeof body.cross_links === 'object' ? body.cross_links : {}),
        body.is_pinned ? 1 : 0, isEnabled,
        String(body.publish_at || '').slice(0, 40), String(body.expire_at || '').slice(0, 40),
        verifiedGov, nowIso
      ).run();

      return json({ ok: true, item_key: itemKey, id: pathId });
    }

    if (action === 'save_insight') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'English insight title is required.' }, 400);
      const format = body.career_format === 'update' ? 'update' : 'guide';
      const pillar = String(body.pillar_slug || body.pursuit_pillar || 'discovery').trim().toLowerCase();
      const lifeStage = String(body.life_stage || 'explorer').trim().toLowerCase();
      const status = body.status === 'draft' ? 'draft' : 'published';
      const isEnabled = status === 'published' && body.is_enabled !== 0 ? 1 : 0;
      const officialUrl = String(body.official_url || '').trim();
      const brochurePdf = String(body.brochure_pdf_url || '').trim();
      const verifiedGov = (VERIFIED_GOV_RE.test(officialUrl) || VERIFIED_GOV_RE.test(brochurePdf)) ? 1 : 0;
      const stepsEnArr = Array.isArray(body.next_steps_en_list) ? body.next_steps_en_list.map((s) => String(s || '').trim()).filter(Boolean) : [];
      const stepsOrArr = Array.isArray(body.next_steps_or_list) ? body.next_steps_or_list.map((s) => String(s || '').trim()).filter(Boolean) : [];
      const slug = sanitizeCareerSlug(body.slug || titleEn, `career-${Date.now().toString(36)}`);
      const readMin = Number(body.read_time_min) || Math.max(2, Math.ceil((String(body.summary_en || '') + ' ' + String(body.body_en || '')).split(/\s+/).filter(Boolean).length / 180));

      let itemKey = String(body.item_key || '').trim();
      if (itemKey.startsWith('article:')) {
        const artId = itemKey.slice('article:'.length);
        const prev = await safeFirst(env.DB, 'SELECT * FROM careers_articles WHERE id = ?', [artId]);
        if (prev) await saveCareerRevision(env.DB, itemKey, 'Before insight edit', prev);
        await env.DB.prepare('UPDATE careers_articles SET title_en=?, title_or=?, summary_en=?, summary_or=?, roadmap_body_en=?, roadmap_body_or=?, career_stage=?, featured=?, status=?, updated_at=? WHERE id=?')
          .bind(titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260), String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200), String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000), lifeStage, body.is_pinned ? 1 : 0, status, nowIso, artId).run();
      } else if (itemKey.startsWith('guide:') || body.id) {
        const gid = itemKey.startsWith('guide:') ? Number(itemKey.slice('guide:'.length)) : Number(body.id);
        const prev = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [gid]);
        if (prev) await saveCareerRevision(env.DB, `guide:${gid}`, 'Before insight edit', prev);
        await env.DB.prepare(`
          UPDATE informative_guides
          SET title_en=?, title_or=?, summary_en=?, summary_or=?, body_en=?, body_or=?, career_format=?, pursuit_pillar=?, life_stage=?, read_time_min=?, is_pinned=?, status=?, updated_at=?
          WHERE id=?
        `).bind(
          titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000),
          format, pillar, lifeStage, readMin, body.is_pinned ? 1 : 0, status, nowIso, gid
        ).run();
        itemKey = `guide:${gid}`;
      } else {
        const ins = await env.DB.prepare(`
          INSERT INTO informative_guides (slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, status, updated_at)
          VALUES (?, 'career-guidance', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          slug, titleEn.slice(0, 240), String(body.title_or || '').slice(0, 260),
          String(body.summary_en || '').slice(0, 1200), String(body.summary_or || '').slice(0, 1200),
          String(body.body_en || '').slice(0, 40000), String(body.body_or || '').slice(0, 40000),
          format, pillar, lifeStage, readMin, body.is_pinned ? 1 : 0, status, nowIso
        ).run();
        itemKey = `guide:${ins?.meta?.last_row_id || 0}`;
      }

      await env.DB.prepare(`
        INSERT INTO career_studio_meta (
          item_key, item_kind, qualification_tier, stream_tags_json, pillar_slug, pathway_group,
          ncrf_level, duration_text, salary_range, orsp_level, admission_portal, official_url,
          brochure_pdf_url, top_odisha_institutes, next_steps_en_json, next_steps_or_json,
          progression_ids_json, cross_links_json, is_pinned, is_enabled, publish_at, expire_at,
          verified_gov, deleted_at, updated_at
        ) VALUES (?, 'insight', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(item_key) DO UPDATE SET
          qualification_tier=excluded.qualification_tier, stream_tags_json=excluded.stream_tags_json,
          pillar_slug=excluded.pillar_slug, ncrf_level=excluded.ncrf_level, duration_text=excluded.duration_text,
          salary_range=excluded.salary_range, orsp_level=excluded.orsp_level,
          admission_portal=excluded.admission_portal, official_url=excluded.official_url,
          brochure_pdf_url=excluded.brochure_pdf_url, top_odisha_institutes=excluded.top_odisha_institutes,
          next_steps_en_json=excluded.next_steps_en_json, next_steps_or_json=excluded.next_steps_or_json,
          progression_ids_json=excluded.progression_ids_json, cross_links_json=excluded.cross_links_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        itemKey, String(body.qualification_tier || '').slice(0, 40),
        JSON.stringify(Array.isArray(body.stream_tags) ? body.stream_tags : []), pillar, format,
        String(body.ncrf_level || '').slice(0, 40), String(body.duration_text || '').slice(0, 80),
        String(body.salary_range || '').slice(0, 120), String(body.orsp_level || '').slice(0, 60),
        String(body.admission_portal || '').slice(0, 120), officialUrl.slice(0, 500),
        brochurePdf.slice(0, 500), String(body.top_odisha_institutes || '').slice(0, 400),
        JSON.stringify(stepsEnArr), JSON.stringify(stepsOrArr),
        JSON.stringify(Array.isArray(body.progression_ids) ? body.progression_ids : []),
        JSON.stringify(body.cross_links && typeof body.cross_links === 'object' ? body.cross_links : {}),
        body.is_pinned ? 1 : 0, isEnabled,
        String(body.publish_at || '').slice(0, 40), String(body.expire_at || '').slice(0, 40),
        verifiedGov, nowIso
      ).run();

      return json({ ok: true, item_key: itemKey });
    }

    if (action === 'toggle_live' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Pathway not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE career_qualification_paths SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'pathway', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Insight not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE informative_guides SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'insight', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      if (kind === 'article') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM careers_articles WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Article not found' }, 404);
        await saveCareerRevision(env.DB, k, 'Toggle live visibility', cur);
        const nextStatus = cur.status === 'published' ? 'draft' : 'published';
        await env.DB.prepare('UPDATE careers_articles SET status=?, updated_at=? WHERE id=?').bind(nextStatus, nowIso, rawId).run();
        await env.DB.prepare("INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, 'insight', ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at").bind(k, nextStatus === 'published' ? 1 : 0, nowIso).run();
        return json({ ok: true, status: nextStatus });
      }
      return json({ ok: false, error: 'Invalid item_key' }, 400);
    }

    if (action === 'toggle_pin' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      const m = await safeFirst(env.DB, 'SELECT is_pinned FROM career_studio_meta WHERE item_key = ?', [k]);
      const nextPin = m && Number(m.is_pinned) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_pinned, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at')
        .bind(k, kind === 'path' ? 'pathway' : 'insight', nextPin, nowIso).run();
      if (kind === 'guide') await env.DB.prepare('UPDATE informative_guides SET is_pinned=?, updated_at=? WHERE id=?').bind(nextPin, nowIso, rawId).run().catch(() => {});
      if (kind === 'article') await env.DB.prepare('UPDATE careers_articles SET featured=?, updated_at=? WHERE id=?').bind(nextPin, nowIso, rawId).run().catch(() => {});
      return json({ ok: true, is_pinned: nextPin });
    }

    if (action === 'duplicate_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM career_qualification_paths WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Pathway not found' }, 404);
        const ins = await env.DB.prepare(`
          INSERT INTO career_qualification_paths (qual_level, stream_key, stream_label_en, stream_label_or, pathway_bucket, title_en, title_or, summary_en, summary_or, next_steps_en, next_steps_or, skills_tags, related_pillar, job_qual_filter, sort_order, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
        `).bind(cur.qual_level, cur.stream_key, cur.stream_label_en, cur.stream_label_or || '', cur.pathway_bucket, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '', cur.next_steps_en || '', cur.next_steps_or || '', cur.skills_tags || '', cur.related_pillar || 'discovery', cur.job_qual_filter || '', Number(cur.sort_order || 0) + 1, nowIso).run();
        return json({ ok: true, item_key: `path:${ins?.meta?.last_row_id || 0}` });
      }
      if (kind === 'guide') {
        const cur = await safeFirst(env.DB, 'SELECT * FROM informative_guides WHERE id = ?', [rawId]);
        if (!cur) return json({ ok: false, error: 'Insight not found' }, 404);
        const ins = await env.DB.prepare(`
          INSERT INTO informative_guides (slug, category, title_en, title_or, summary_en, summary_or, body_en, body_or, career_format, pursuit_pillar, life_stage, read_time_min, is_pinned, status, updated_at)
          VALUES (?, 'career-guidance', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'draft', ?)
        `).bind(`${cur.slug}-copy-${Date.now().toString(36).slice(-4)}`, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '', cur.body_en || '', cur.body_or || '', cur.career_format || 'guide', cur.pursuit_pillar || 'discovery', cur.life_stage || 'explorer', Number(cur.read_time_min || 5), nowIso).run();
        return json({ ok: true, item_key: `guide:${ins?.meta?.last_row_id || 0}` });
      }
      return json({ ok: false, error: 'Cannot duplicate item' }, 400);
    }

    if (action === 'trash_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
      } else if (kind === 'guide') {
        await env.DB.prepare("UPDATE informative_guides SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
      } else if (kind === 'article') {
        await env.DB.prepare("UPDATE careers_articles SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
      }
      await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at')
        .bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso, nowIso).run();
      return json({ ok: true });
    }

    if (action === 'restore_item' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      if (kind === 'path') {
        await env.DB.prepare('UPDATE career_qualification_paths SET deleted_at=NULL, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
      } else if (kind === 'guide') {
        await env.DB.prepare('UPDATE informative_guides SET deleted_at=NULL, updated_at=? WHERE id=?').bind(nowIso, rawId).run();
      }
      await env.DB.prepare("UPDATE career_studio_meta SET deleted_at='', updated_at=? WHERE item_key=?").bind(nowIso, k).run();
      return json({ ok: true });
    }

    if (action === 'delete_permanent' && body.item_key) {
      const k = String(body.item_key);
      const [kind, rawId] = k.split(':');
      await env.DB.prepare('DELETE FROM career_studio_meta WHERE item_key=?').bind(k).run();
      if (kind === 'path') await env.DB.prepare('DELETE FROM career_qualification_paths WHERE id=?').bind(rawId).run();
      else if (kind === 'guide') await env.DB.prepare('DELETE FROM informative_guides WHERE id=?').bind(rawId).run();
      else if (kind === 'article') await env.DB.prepare('DELETE FROM careers_articles WHERE id=?').bind(rawId).run();
      return json({ ok: true });
    }

    if (action === 'bulk_action' && Array.isArray(body.item_keys)) {
      const op = String(body.op || '');
      for (const k of body.item_keys.slice(0, 100)) {
        const [kind, rawId] = String(k).split(':');
        if (op === 'publish') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'article') await env.DB.prepare("UPDATE careers_articles SET status='published', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=1, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso).run();
        } else if (op === 'draft') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          else if (kind === 'article') await env.DB.prepare("UPDATE careers_articles SET status='draft', updated_at=? WHERE id=?").bind(nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, updated_at) VALUES (?, ?, 0, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso).run();
        } else if (op === 'assign_pillar' && body.pillar_slug) {
          const p = String(body.pillar_slug).trim().toLowerCase();
          if (kind === 'path') await env.DB.prepare('UPDATE career_qualification_paths SET related_pillar=?, updated_at=? WHERE id=?').bind(p, nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare('UPDATE informative_guides SET pursuit_pillar=?, updated_at=? WHERE id=?').bind(p, nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, pillar_slug, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(item_key) DO UPDATE SET pillar_slug=excluded.pillar_slug, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', p, nowIso).run();
        } else if (op === 'trash') {
          if (kind === 'path') await env.DB.prepare("UPDATE career_qualification_paths SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
          else if (kind === 'guide') await env.DB.prepare("UPDATE informative_guides SET status='draft', deleted_at=?, updated_at=? WHERE id=?").bind(nowIso, nowIso, rawId).run();
          await env.DB.prepare('INSERT INTO career_studio_meta (item_key, item_kind, is_enabled, deleted_at, updated_at) VALUES (?, ?, 0, ?, ?) ON CONFLICT(item_key) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(k, kind === 'path' ? 'pathway' : 'insight', nowIso, nowIso).run();
        }
      }
      return json({ ok: true, count: body.item_keys.length });
    }

    if (action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM career_revisions WHERE id = ?', [body.revision_id]);
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const s = parseJson(rev.snapshot_json, {});
      const [kind, rawId] = String(rev.item_key).split(':');
      if (kind === 'path' && s.title_en) {
        await env.DB.prepare('UPDATE career_qualification_paths SET qual_level=?, stream_key=?, stream_label_en=?, stream_label_or=?, pathway_bucket=?, title_en=?, title_or=?, summary_en=?, summary_or=?, next_steps_en=?, next_steps_or=?, related_pillar=?, status=?, updated_at=? WHERE id=?')
          .bind(s.qual_level || '12th', s.stream_key || 'any', s.stream_label_en || 'Any Stream', s.stream_label_or || '', s.pathway_bucket || 'direct-roles', s.title_en, s.title_or || '', s.summary_en || '', s.summary_or || '', s.next_steps_en || '', s.next_steps_or || '', s.related_pillar || 'discovery', s.status || 'published', nowIso, rawId).run();
      } else if (kind === 'guide' && s.title_en) {
        await env.DB.prepare('UPDATE informative_guides SET title_en=?, title_or=?, summary_en=?, summary_or=?, body_en=?, body_or=?, career_format=?, pursuit_pillar=?, status=?, updated_at=? WHERE id=?')
          .bind(s.title_en, s.title_or || '', s.summary_en || '', s.summary_or || '', s.body_en || '', s.body_or || '', s.career_format || 'guide', s.pursuit_pillar || 'discovery', s.status || 'published', nowIso, rawId).run();
      }
      return json({ ok: true });
    }

    if (action === 'verify_links') {
      const metaRows = await safeAll(env.DB, "SELECT item_key, official_url, brochure_pdf_url FROM career_studio_meta WHERE deleted_at = '' AND (official_url != '' OR brochure_pdf_url != '') LIMIT 30");
      const results = {};
      await Promise.all(metaRows.map(async (r) => {
        const u = String(r.official_url || r.brochure_pdf_url || '').trim();
        const checkUrl = u.startsWith('/') ? `https://csodisha.com${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          results[r.item_key] = { status: 0, ms: 0, url: u };
          return;
        }
        const t0 = Date.now();
        try {
          const resp = await fetch(checkUrl, { method: 'HEAD', redirect: 'follow' });
          results[r.item_key] = { status: resp.status, ms: Math.max(1, Date.now() - t0), url: u };
        } catch {
          results[r.item_key] = { status: 0, ms: Math.max(1, Date.now() - t0), url: u };
        }
      }));
      return json({ ok: true, results, checked: metaRows.length });
    }

    if (action === 'save_portal_config' || action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare("INSERT INTO careers_portal_config (config_key, config_json, updated_at) VALUES ('portal_settings', ?, ?) ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at")
        .bind(JSON.stringify(cfg), nowIso).run();
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (action === 'export_config') {
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB), exportedAt: nowIso });
    }

    if (action === 'ping_indexing') {
      const data = await loadHydratedCareers(env.DB);
      const urls = [
        'https://csodisha.com/careers/',
        'https://csodisha.com/careers/by-qualification/',
        ...data.insights.filter((i) => i.status === 'published' && i.slug).slice(0, 20).map((i) => `https://csodisha.com/careers/${encodeURIComponent(i.slug)}`)
      ];
      let indexNowStatus = 'queued';
      try {
        const key = String(env.INDEXNOW_KEY || '').trim();
        if (key) {
          const r = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host: 'csodisha.com', key, urlList: urls })
          });
          indexNowStatus = `HTTP ${r.status}`;
        }
      } catch {
        indexNowStatus = 'queued';
      }
      return json({ ok: true, indexNow: { status: indexNowStatus, count: urls.length, urls } });
    }

    return json({ ok: false, error: `Unknown action: ${action}` }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

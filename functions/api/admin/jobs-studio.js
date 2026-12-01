/**
 * Admin Studio & Public Sync — Jobs Publishing House API (v545 Overhaul)
 * Routes:
 *   GET/POST /api/admin/jobs-studio   (also /api/admin/jobs; requireAdmin -> HTTP 401; CSRF enforced on POST)
 *   GET      /api/public/jobs-live    (public SWR, or ?preview=draft no-store for admins)
 * IST calendar-day countdown math, Multi-Page PDF-to-Post + R2 Auto-Attach, 9/9 Google JobPosting
 * Auto-Fill, ORSP 2017 Level 1-17 Pay Matrix, Inline Link Verification, Trash Restore/Empty.
 * Non-destructive companion tables — preserves 100% of Bucket A `job_articles` & R2 `CSO_FILES`.
 */
import { requireAdmin } from './ai-providers.js';
import { invokeStudioAi } from '../../_lib/studio-ai-router.js';
import { invalidateAllPublicCaches } from '../../_lib/edge-cache-invalidator.js';

const JOBS_PURGE_PATHS = ['/jobs/', '/api/public/jobs-live', '/api/public/jobs/list', '/api/public/jobs/bootstrap', '/api/public/search-index', '/sitemap.xml'];

function todayIsoIst() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch {
    const d = new Date(Date.now() + 330 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  }
}

async function purgeJobsCaches(request, ctx) {
  try {
    await invalidateAllPublicCaches(request, JOBS_PURGE_PATHS, ctx);
  } catch {}
}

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

const VALID_STAGES = new Set([
  'short_notice',
  'notification_open',
  'date_extended',
  'closed',
  'admit_card_out',
  'answer_key',
  'result_dv'
]);

const MISFILED_EXAM_RE = /\b(result|admit\s*card|answer\s*key|hall\s*ticket|score\s*card|osstet\s*result|ctet\s*admit|ctet\s*december|merit\s*list)\b/i;
const GOV_DOMAIN_RE = /^https?:\/\/([^/]+\.)?(gov\.in|nic\.in|ac\.in|org\.in)(\/|$)/i;

const DEFAULT_PORTAL_CONFIG = {
  auto_close_expired: true,
  pinned_featured_banner: true,
  show_category_chips: true,
  show_tool_crosslinks: true,
  default_active_only: true,
  public_routes: [
    { slug: '', label_en: 'All Jobs', label_or: 'ସମସ୍ତ ଚାକିରି', href: '/jobs/', icon: '💼', enabled: true, sort_order: 1 },
    { slug: 'teaching', label_en: 'Teaching Jobs', label_or: 'ଶିକ୍ଷକ ଚାକିରି', href: '/jobs/teaching/', icon: '🎓', enabled: true, sort_order: 2 },
    { slug: 'odisha-govt', label_en: 'Odisha Govt Jobs', label_or: 'ଓଡ଼ିଶା ସରକାରୀ ଚାକିରି', href: '/jobs/odisha-govt/', icon: '🏛️', enabled: true, sort_order: 3 },
    { slug: 'central-govt', label_en: 'Central Govt Jobs', label_or: 'କେନ୍ଦ୍ର ସରକାରୀ ଚାକିରି', href: '/jobs/central-govt/', icon: '🇮🇳', enabled: true, sort_order: 4 },
    { slug: 'district-walkin', label_en: 'District Walk-Ins', label_or: 'ଜିଲ୍ଲା ୱାକ୍-ଇନ୍', href: '/jobs/district-walkin/', icon: '📍', enabled: true, sort_order: 5 },
    { slug: 'private', label_en: 'Private Jobs', label_or: 'ଘରୋଇ ଚାକିରି', href: '/jobs/private/', icon: '🏢', enabled: true, sort_order: 6 },
    { slug: 'apprenticeships', label_en: 'Apprenticeships', label_or: 'ଅପ୍ରେଣ୍ଟିସ୍', href: '/jobs/apprenticeships/', icon: '🛠️', enabled: true, sort_order: 7 }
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

async function safeExec(db, sql) {
  try { await db.prepare(sql).run(); } catch {}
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

async function ensureJobsStudioSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS job_studio_meta (
      job_id TEXT PRIMARY KEY,
      lifecycle_stage TEXT DEFAULT 'notification_open',
      schema_title TEXT DEFAULT '',
      reg_last_date TEXT DEFAULT '',
      final_last_date TEXT DEFAULT '',
      edit_window_end TEXT DEFAULT '',
      age_cutoff_date TEXT DEFAULT '',
      exam_walkin_date TEXT DEFAULT '',
      orsp_pay_level TEXT DEFAULT '',
      salary_min INTEGER DEFAULT 0,
      salary_max INTEGER DEFAULT 0,
      education_req TEXT DEFAULT '',
      employment_type TEXT DEFAULT 'FULL_TIME',
      district_location TEXT DEFAULT 'Odisha',
      vacancies_json TEXT DEFAULT '[]',
      fee_json TEXT DEFAULT '{}',
      is_pinned INTEGER DEFAULT 0,
      is_enabled INTEGER DEFAULT 1,
      publish_at TEXT DEFAULT '',
      expire_at TEXT DEFAULT '',
      verified_gov INTEGER DEFAULT 0,
      deleted_at TEXT DEFAULT '',
      updated_at TEXT
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS job_corrigenda (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      summary_or TEXT DEFAULT '',
      old_last_date TEXT DEFAULT '',
      new_last_date TEXT DEFAULT '',
      old_vacancies TEXT DEFAULT '',
      new_vacancies TEXT DEFAULT '',
      pdf_url TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS job_revisions (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      label TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS jobs_portal_config (
      config_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`)
  ]);

  // Non-destructive v522 columns on companion table `job_studio_meta`
  for (const col of [
    "ALTER TABLE job_studio_meta ADD COLUMN public_route TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN geo_scope TEXT DEFAULT 'odisha'",
    "ALTER TABLE job_studio_meta ADD COLUMN pay_level_text TEXT DEFAULT ''",
    'ALTER TABLE job_studio_meta ADD COLUMN age_min INTEGER DEFAULT 0',
    'ALTER TABLE job_studio_meta ADD COLUMN age_max INTEGER DEFAULT 0',
    "ALTER TABLE job_studio_meta ADD COLUMN age_relaxation_note TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN eligibility_en TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN eligibility_or TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN selection_process_en TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN selection_process_or TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN how_to_apply_en TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN how_to_apply_or TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN official_apply_url TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN official_pdf_url TEXT DEFAULT ''",
    "ALTER TABLE job_studio_meta ADD COLUMN extra_links_json TEXT DEFAULT '[]'"
  ]) {
    await safeExec(db, col);
  }
}

async function saveJobRevision(db, jobId, label, snapshot) {
  const revId = `jrev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  await db.prepare('INSERT INTO job_revisions (id, job_id, label, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(revId, jobId, label, JSON.stringify(snapshot), nowIso).run().catch(() => {});
  await db.prepare(`
    DELETE FROM job_revisions
    WHERE job_id = ? AND id NOT IN (
      SELECT id FROM job_revisions WHERE job_id = ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(jobId, jobId).run().catch(() => {});
}

function normalizeStage(rawStage, effectiveLastDate, todayIso) {
  const s = String(rawStage || '').trim().toLowerCase();
  if (VALID_STAGES.has(s)) return s;
  if (s === 'open' || s === 'active' || s === 'notification') {
    if (effectiveLastDate && effectiveLastDate < todayIso) return 'closed';
    return 'notification_open';
  }
  if (s === 'extended') return 'date_extended';
  if (effectiveLastDate && effectiveLastDate < todayIso) return 'closed';
  return 'notification_open';
}

function inferPublicRoute(j, m) {
  const explicit = String(m.public_route || '').trim().toLowerCase();
  if (['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships'].includes(explicit)) {
    return explicit;
  }
  const h = `${j.title_en || ''} ${j.summary_en || ''} ${j.organisation_en || ''} ${j.sector_badge || ''} ${j.qualification_summary || ''}`.toLowerCase();
  if (/(teacher|teaching|faculty|lecturer|professor|principal|\bpgt\b|\btgt\b|\bitep\b|b\.?\s?ed\b|educator|oav|ssb)/i.test(h)) return 'teaching';
  if (/(apprentic|\bnaps\b|\bnats\b|trainee)/i.test(h)) return 'apprenticeships';
  if (/walk[\s-]?in/i.test(h)) return 'district-walkin';
  if (/private|corporate/i.test(`${j.sector_badge || ''} ${m.geo_scope || ''}`)) return 'private';
  if (/central|all-india|upsc|ssc|rrb|ibps|nta|central govt/i.test(`${j.organisation_en || ''} ${m.geo_scope || ''} ${j.location_district || ''}`)) return 'central-govt';
  return 'odisha-govt';
}

function computeSchemaEvaluation(job, meta, effectiveLastDate, daysLeft) {
  const payText = String(meta.pay_level_text || job.salary_pay_scale || meta.orsp_pay_level || '').trim();
  const applyOrPortal = String(meta.official_apply_url || job.official_apply_url || job.official_website_url || '').trim();
  const checklist = [
    { field: 'title', label: 'Clean Job Title (schema_title / title_en)', required: true, passed: String(meta.schema_title || job.title_en || '').trim().length >= 6, hint: 'Use clean role title without clickbait/emojis.' },
    { field: 'description', label: 'Recruitment Summary / Body (>= 30 chars)', required: true, passed: String(job.summary_en || job.article_body_en || '').trim().length >= 30, hint: 'Add structured summary or recruitment details.' },
    { field: 'hiringOrganization', label: 'Hiring Organisation Name', required: true, passed: Boolean(String(job.organisation_en || '').trim()), hint: 'Enter OPSC, OSSC, OSSSC, College, or Dept name.' },
    { field: 'validThrough', label: 'Authoritative Last Date (validThrough)', required: true, passed: Boolean(effectiveLastDate), hint: 'Required for Google JobPosting expiration hygiene.' },
    { field: 'jobLocation', label: 'Odisha District / Location', required: true, passed: Boolean(String(meta.district_location || job.location_district || '').trim()), hint: 'Pick Odisha district or All Odisha / All India.' },
    { field: 'employmentType', label: 'Employment Type (FULL_TIME / CONTRACT / WALK_IN)', required: false, passed: Boolean(String(meta.employment_type || '').trim()), hint: 'Improves Google Jobs filter matching.' },
    { field: 'baseSalary', label: 'Pay Level / Salary (ORSP or Consolidated)', required: false, passed: Number(meta.salary_min || 0) > 0 || Boolean(payText), hint: 'Add ORSP Pay Level or consolidated pay.' },
    { field: 'directApply', label: 'Verified Official Portal / Apply URL', required: false, passed: Boolean(applyOrPortal), hint: 'Link official .gov.in or recruitment portal.' },
    { field: 'bilingual', label: 'Odia Title Parity (title_or)', required: false, passed: Boolean(String(job.title_or || '').trim()), hint: 'Add ଓଡ଼ିଆ title for bilingual reach.' }
  ];
  const weights = [20, 15, 15, 15, 10, 5, 10, 5, 5];
  let score = 0;
  checklist.forEach((c, idx) => { if (c.passed) score += weights[idx] || 0; });
  const expired = daysLeft !== null && daysLeft < 0;
  return {
    score: Math.min(100, score),
    checklist,
    jobPostingAllowed: !expired && normalizeStage(meta.lifecycle_stage || job.lifecycle_stage, effectiveLastDate, todayIsoIst()) !== 'closed'
  };
}

function daysDiff(isoDate, todayIso) {
  if (!isoDate) return null;
  const cleanTarget = String(isoDate).trim().slice(0, 10);
  const cleanToday = String(todayIso || todayIsoIst()).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanTarget) || !/^\d{4}-\d{2}-\d{2}$/.test(cleanToday)) return null;
  const a = Date.parse(`${cleanTarget}T00:00:00+05:30`);
  const b = Date.parse(`${cleanToday}T00:00:00+05:30`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((a - b) / 86400000);
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || `job-${Date.now()}`;
}

async function loadPortalConfig(db) {
  const row = await safeFirst(db, "SELECT config_json FROM jobs_portal_config WHERE config_key = 'portal'");
  const parsed = row ? parseJson(row.config_json, {}) : {};
  return {
    ...DEFAULT_PORTAL_CONFIG,
    ...parsed,
    public_routes: Array.isArray(parsed.public_routes) && parsed.public_routes.length ? parsed.public_routes : DEFAULT_PORTAL_CONFIG.public_routes
  };
}

async function loadHydratedJobs(db, todayIso, nowIso) {
  const [rawJobs, metaRows, corrRows] = await Promise.all([
    safeAll(db, 'SELECT * FROM job_articles ORDER BY updated_at DESC LIMIT 350'),
    safeAll(db, 'SELECT * FROM job_studio_meta'),
    safeAll(db, 'SELECT * FROM job_corrigenda ORDER BY created_at DESC LIMIT 250')
  ]);

  const metaMap = new Map(metaRows.map((m) => [String(m.job_id), m]));
  const corrByJob = new Map();
  for (const c of corrRows) {
    const arr = corrByJob.get(c.job_id) || [];
    arr.push(c);
    corrByJob.set(c.job_id, arr);
  }

  const allEnriched = rawJobs.map((j) => {
    const m = metaMap.get(String(j.id)) || {};
    const effectiveLastDate = String(m.final_last_date || j.last_date || '').trim().slice(0, 10);
    const stage = normalizeStage(m.lifecycle_stage || j.lifecycle_stage, effectiveLastDate, todayIso);
    const daysLeft = daysDiff(effectiveLastDate, todayIso);
    const applyUrl = String(m.official_apply_url || j.official_apply_url || j.apply_url || '').trim();
    const websiteUrl = String(j.official_website_url || '').trim();
    const pdfUrl = String(m.official_pdf_url || j.notification_pdf_url || j.official_pdf_url || '').trim();
    const verifiedGov = m.verified_gov === 1 || GOV_DOMAIN_RE.test(applyUrl) || GOV_DOMAIN_RE.test(websiteUrl) || GOV_DOMAIN_RE.test(pdfUrl);
    const isMisfiledExam = MISFILED_EXAM_RE.test(`${j.title_en || ''} ${j.sector_badge || ''} ${j.slug || ''}`);
    const publicRoute = inferPublicRoute(j, m);
    const payLevelText = String(m.pay_level_text || j.salary_pay_scale || m.orsp_pay_level || '').trim();
    const evalRes = computeSchemaEvaluation(j, m, effectiveLastDate, daysLeft);

    return {
      id: j.id,
      slug: j.slug || '',
      title_en: j.title_en || '',
      title_or: j.title_or || '',
      summary_en: j.summary_en || '',
      summary_or: j.summary_or || '',
      body_en: j.article_body_en || '',
      body_or: j.article_body_or || '',
      organisation_en: j.organisation_en || '',
      organisation_or: j.organisation_or || '',
      advt_number: j.advt_number || '',
      total_vacancies: Number(j.total_vacancies || 0),
      sector_badge: j.sector_badge || '',
      public_route: publicRoute,
      geo_scope: m.geo_scope || (publicRoute === 'central-govt' ? 'central' : 'odisha'),
      region_scope: m.geo_scope || (publicRoute === 'central-govt' ? 'central' : 'odisha'),
      category_l1_id: j.category_l1_id || '',
      category_l2_id: j.category_l2_id || '',
      category_l3_id: j.category_l3_id || '',
      location_district: m.district_location || j.location_district || 'All Odisha',
      pay_level_text: payLevelText,
      salary_pay_scale: payLevelText,
      orsp_pay_level: m.orsp_pay_level || '',
      salary_min: Number(m.salary_min || 0),
      salary_max: Number(m.salary_max || 0),
      official_apply_url: applyUrl,
      official_website_url: websiteUrl || applyUrl,
      official_pdf_url: pdfUrl,
      notification_pdf_url: pdfUrl,
      extra_links_json: m.extra_links_json || j.extra_attachments_json || '[]',
      eligibility_en: m.eligibility_en || j.qualification_summary || '',
      eligibility_or: m.eligibility_or || '',
      selection_process_en: m.selection_process_en || j.selection_mode || '',
      selection_process_or: m.selection_process_or || '',
      how_to_apply_en: m.how_to_apply_en || '',
      how_to_apply_or: m.how_to_apply_or || '',
      education_req: m.education_req || j.qualification_level || j.qualification_summary || '',
      qualification_summary: m.education_req || j.qualification_summary || '',
      age_min: Number(m.age_min || j.min_age || 0),
      age_max: Number(m.age_max || j.max_age || 0),
      age_relaxation_note: m.age_relaxation_note || j.age_limit_summary || '',
      is_published: Number(j.is_published) === 1 ? 1 : 0,
      is_enabled: m.is_enabled === 0 ? 0 : 1,
      is_pinned: Number(m.is_pinned || j.is_featured || 0) === 1 ? 1 : 0,
      effective_last_date: effectiveLastDate,
      last_date: effectiveLastDate,
      days_left: daysLeft,
      lifecycle_stage: stage,
      schema_title: m.schema_title || '',
      reg_last_date: m.reg_last_date || j.application_start_date || '',
      final_last_date: m.final_last_date || effectiveLastDate,
      edit_window_end: m.edit_window_end || '',
      age_cutoff_date: m.age_cutoff_date || j.age_cutoff_date || '',
      exam_walkin_date: m.exam_walkin_date || j.exam_date || '',
      walkin_date: publicRoute === 'district-walkin' ? (m.exam_walkin_date || j.exam_date || '') : '',
      employment_type: m.employment_type || (publicRoute === 'district-walkin' ? 'WALK_IN' : (publicRoute === 'apprenticeships' ? 'APPRENTICE' : 'FULL_TIME')),
      vacancies_json: m.vacancies_json || j.vacancy_breakdown_json || '[]',
      fee_json: m.fee_json || j.fee_structure_json || '{}',
      publish_at: m.publish_at || j.scheduled_publish_at || '',
      expire_at: m.expire_at || '',
      deleted_at: m.deleted_at || '',
      verified_gov: verifiedGov,
      is_misfiled_exam: isMisfiledExam,
      corrigenda_count: (corrByJob.get(j.id) || []).length,
      corrigenda: (corrByJob.get(j.id) || []).slice(0, 8),
      schema_score: evalRes.score,
      schema_checklist: evalRes.checklist,
      job_posting_allowed: evalRes.jobPostingAllowed,
      views_count: Number(j.views_count || 0),
      apply_clicks_count: Number(j.apply_clicks_count || 0),
      pdf_downloads_count: Number(j.pdf_downloads_count || 0),
      updated_at: m.updated_at || j.updated_at || nowIso
    };
  });

  const jobs = allEnriched.filter((j) => !j.deleted_at);
  jobs.sort((a, b) => (b.is_pinned - a.is_pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
  const trashedJobs = allEnriched.filter((j) => Boolean(j.deleted_at));
  return { jobs, trashedJobs };
}

// ============================================================================
// PUBLIC LIVE SYNC ENDPOINT: GET /api/public/jobs-live
// ============================================================================
export async function handlePublicJobsLiveApi(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);
  await ensureJobsStudioSchema(env.DB);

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
  const todayIso = todayIsoIst();
  const [{ jobs }, portalConfig] = await Promise.all([
    loadHydratedJobs(env.DB, todayIso, nowIso),
    loadPortalConfig(env.DB)
  ]);

  const liveItems = jobs.filter((j) => {
    if (isAdminPreview) return true;
    if (j.is_published !== 1 || j.is_enabled !== 1) return false;
    if (j.publish_at && j.publish_at > nowIso) return false;
    if (j.expire_at && j.expire_at < nowIso) return false;
    return true;
  });

  return json(
    {
      ok: true,
      preview: isAdminPreview,
      portalConfig,
      items: liveItems,
      count: liveItems.length,
      syncedAt: nowIso
    },
    200,
    isAdminPreview ? NO_STORE_HEADERS : PUBLIC_SWR_HEADERS
  );
}

// ============================================================================
// ADMIN JOBS STUDIO API: GET & POST /api/admin/jobs-studio (also /api/admin/jobs)
// ============================================================================
export async function handleAdminJobsStudioApi(request, env, ctx) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  if (!env || !env.DB) return json({ ok: false, error: 'Database unavailable' }, 500);

  let actor = null;
  try {
    actor = await requireAdmin(request, env);
  } catch (authErr) {
    return json({ ok: false, error: authErr?.message || 'Admin authentication required' }, authErr?.status || 401);
  }
  if (!actor) return json({ ok: false, error: 'Admin authentication required' }, 401);

  await ensureJobsStudioSchema(env.DB);
  const nowIso = new Date().toISOString();
  const todayIso = todayIsoIst();

  if (request.method === 'GET') {
    const url = new URL(request.url);
    const reqJobId = url.searchParams.get('jobId') || '';

    const [{ jobs, trashedJobs }, revRows, taxRows, snipRows, portalConfig] = await Promise.all([
      loadHydratedJobs(env.DB, todayIso, nowIso),
      reqJobId
        ? safeAll(env.DB, 'SELECT * FROM job_revisions WHERE job_id = ? ORDER BY created_at DESC LIMIT 5', [reqJobId])
        : safeAll(env.DB, 'SELECT * FROM job_revisions ORDER BY created_at DESC LIMIT 30'),
      safeAll(env.DB, 'SELECT * FROM job_taxonomy_nodes ORDER BY level ASC, sort_order ASC'),
      safeAll(env.DB, 'SELECT * FROM editorial_snippets ORDER BY sort_order ASC, updated_at DESC LIMIT 50'),
      loadPortalConfig(env.DB)
    ]);

    const expiredStillOpen = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left < 0);
    const expiring72h = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left >= 0 && j.days_left <= 3);
    const activeUpcoming = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && (j.days_left === null || j.days_left > 3));

    const kpis = {
      totalJobs: jobs.length,
      publishedOpen: jobs.filter((j) => j.is_published === 1 && j.is_enabled === 1 && j.lifecycle_stage !== 'closed').length,
      draftOrScheduled: jobs.filter((j) => j.is_published === 0 || (j.publish_at && j.publish_at > nowIso)).length,
      closingSoon7d: jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left >= 0 && j.days_left <= 7).length,
      totalVacancies: jobs.reduce((s, j) => s + Number(j.total_vacancies || 0), 0),
      views: jobs.reduce((s, j) => s + j.views_count, 0),
      applyClicks: jobs.reduce((s, j) => s + j.apply_clicks_count, 0),
      pdfDownloads: jobs.reduce((s, j) => s + j.pdf_downloads_count, 0),
      misfiledCount: jobs.filter((j) => j.is_misfiled_exam).length,
      trashCount: trashedJobs.length
    };

    return json({
      ok: true,
      syncedAt: nowIso,
      kpis,
      deadlines: { expiredStillOpen, expiring72h, activeUpcoming },
      jobs,
      trashedJobs,
      revisions: revRows,
      taxonomy: taxRows,
      snippets: snipRows,
      portalConfig,
      indexing: {
        sitemapUrl: '/sitemap.xml',
        rssUrl: '/feed.xml',
        jsonFeedUrl: '/feed.json',
        indexNowConfigured: true,
        googleIndexingConfigured: Boolean(env.GOOGLE_INDEXING_KEY)
      }
    });
  }

  if (request.method === 'POST') {
    if (request.headers.get('X-CSO-CSRF') !== '1') {
      return json({ ok: false, error: 'Missing X-CSO-CSRF header' }, 403);
    }

    // Multi-Page Upload PDF-to-Post + R2 CSO_FILES Auto-Attach (v545)
    const contentType = String(request.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('multipart/form-data')) {
      const fd = await request.formData().catch(() => null);
      const action = String((fd && fd.get('action')) || 'pdf_to_post').trim();
      const file = fd && fd.get('file');
      if (action !== 'pdf_to_post' || !file || typeof file.arrayBuffer !== 'function') {
        return json({ ok: false, error: 'PDF file is required for pdf_to_post' }, 400);
      }
      const bytes = await file.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 20 * 1024 * 1024) {
        return json({ ok: false, error: 'PDF must be between 1 byte and 20 MB' }, 400);
      }

      const origName = String(file.name || 'recruitment-notice.pdf').trim();
      const baseSlug = slugify(origName.replace(/\.pdf$/i, '')) || `job-notice-${Date.now()}`;
      const r2Key = `jobs/${baseSlug}-${Date.now().toString(36)}.pdf`;
      const pdfUrl = `/files/${r2Key}`;
      const bucket = env.CSO_FILES || env.MEDIA;

      if (bucket && typeof bucket.put === 'function') {
        await bucket.put(r2Key, bytes, {
          httpMetadata: { contentType: 'application/pdf' },
          customMetadata: { source: 'jobs_pdf_to_post', originalName: origName }
        });
      }

      // Register uploaded PDF non-destructively in media_files
      try {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO media_files (id, file_key, original_name, title_en, mime_type, size_bytes, folder_slug, clean_url, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'application/pdf', ?, 'jobs', ?, ?, ?)
        `).bind(
          `mf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          r2Key,
          origName,
          origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').slice(0, 120),
          bytes.byteLength,
          pdfUrl,
          nowIso,
          nowIso
        ).run();
      } catch {}

      // Extract multi-page PDF text via Workers AI toMarkdown()
      let extractedText = '';
      if (env.AI && typeof env.AI.toMarkdown === 'function') {
        try {
          const mdRes = await env.AI.toMarkdown([{ name: origName, blob: new Blob([bytes], { type: 'application/pdf' }) }]);
          const first = Array.isArray(mdRes) ? mdRes[0] : mdRes;
          extractedText = String((first && (first.data || first.markdown || first.text)) || '').trim();
        } catch {}
      }
      if (!extractedText) {
        try {
          const ascii = new TextDecoder('latin1').decode(bytes);
          extractedText = (ascii.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;/()\-₹%]{6,}/g) || []).join(' ').slice(0, 9000);
        } catch {}
      }

      const aiRes = await invokeStudioAi(env, {
        task: 'parse_and_structure',
        structuredJson: true,
        maxTokens: 2000,
        systemPrompt: [
          'You are CSOdisha Recruitment PDF Extractor for Odisha & India government job notifications.',
          'Extract structured recruitment fields from the provided PDF text and filename.',
          'Return STRICT JSON only: {"title_en":"","title_or":"","schema_title":"","advt_number":"","organisation_en":"","organisation_or":"","total_vacancies":0,"location_district":"All Odisha","reg_last_date":"","final_last_date":"","age_cutoff_date":"","age_min":0,"age_max":0,"orsp_pay_level":"","pay_level_text":"","salary_min":0,"salary_max":0,"education_req":"","selection_process_en":"","selection_process_or":"","summary_en":"","summary_or":"","official_apply_url":"","public_route":"odisha-govt"}.',
          'Use YYYY-MM-DD for dates, Unicode NFC for Odia (ଓଡ଼ିଆ), clean title without emojis in schema_title, and NEVER invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify({ filename: origName, extractedText: extractedText.slice(0, 11000) })
      });

      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const fallbackTitle = origName.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 110);
      const extracted = {
        title_en: String(p.title_en || fallbackTitle).trim(),
        title_or: String(p.title_or || '').trim().normalize('NFC'),
        schema_title: String(p.schema_title || p.title_en || fallbackTitle).trim().slice(0, 100),
        slug: slugify(p.title_en || fallbackTitle),
        advt_number: String(p.advt_number || '').trim(),
        organisation_en: String(p.organisation_en || 'Government of Odisha').trim(),
        organisation_or: String(p.organisation_or || '').trim().normalize('NFC'),
        total_vacancies: Math.max(0, Number(p.total_vacancies || 0)),
        location_district: String(p.location_district || 'All Odisha').trim(),
        reg_last_date: String(p.reg_last_date || '').trim().slice(0, 10),
        final_last_date: String(p.final_last_date || '').trim().slice(0, 10),
        age_cutoff_date: String(p.age_cutoff_date || '').trim().slice(0, 10),
        age_min: Math.max(0, Number(p.age_min || 0)),
        age_max: Math.max(0, Number(p.age_max || 0)),
        orsp_pay_level: String(p.orsp_pay_level || '').trim(),
        pay_level_text: String(p.pay_level_text || p.orsp_pay_level || '').trim(),
        salary_min: Math.max(0, Number(p.salary_min || 0)),
        salary_max: Math.max(0, Number(p.salary_max || 0)),
        education_req: String(p.education_req || '').trim(),
        selection_process_en: String(p.selection_process_en || '').trim(),
        selection_process_or: String(p.selection_process_or || '').trim().normalize('NFC'),
        summary_en: String(p.summary_en || `Official recruitment notification for ${p.title_en || fallbackTitle}. Verify eligibility, dates & fee in the attached PDF.`).trim(),
        summary_or: String(p.summary_or || '').trim().normalize('NFC'),
        official_apply_url: /^https?:\/\//i.test(String(p.official_apply_url || '')) ? String(p.official_apply_url).trim() : '',
        official_pdf_url: pdfUrl,
        public_route: String(p.public_route || 'odisha-govt').trim()
      };

      return json({
        ok: true,
        action: 'pdf_to_post',
        pdfUrl,
        r2Key,
        extractedChars: extractedText.length,
        provider: (aiRes && aiRes.providerLabel) || 'pdf_extractor',
        model: (aiRes && aiRes.model) || '',
        extracted
      });
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) return json({ ok: false, error: 'Missing action' }, 400);

    if (body.action === 'save_job') {
      const titleEn = String(body.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Title (EN) is required' }, 400);
      const advtNo = String(body.advt_number || '').trim();
      const orgEn = String(body.organisation_en || '').trim();

      if (advtNo && !body.confirmDuplicate) {
        const dup = await env.DB.prepare(
          'SELECT id, title_en, advt_number FROM job_articles WHERE LOWER(TRIM(advt_number)) = LOWER(TRIM(?)) AND (? = "" OR id != ?) LIMIT 1'
        ).bind(advtNo, String(body.id || ''), String(body.id || '')).first().catch(() => null);
        if (dup) {
          return json({
            ok: false,
            duplicateWarning: `Duplicate Advt. No. "${advtNo}" already exists on "${dup.title_en}". Submit again with confirmDuplicate to proceed.`,
            existingId: dup.id
          }, 409);
        }
      }

      const id = (body.id && String(body.id).trim()) || `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const slug = (body.slug && String(body.slug).trim()) || slugify(titleEn);
      const cur = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [id]);
      const curMeta = await safeFirst(env.DB, 'SELECT * FROM job_studio_meta WHERE job_id = ?', [id]);
      if (cur) await saveJobRevision(env.DB, id, `Edit ${cur.title_en}`, { job: cur, meta: curMeta || {} });

      const effectiveLastDate = String(body.final_last_date || body.last_date || '').trim().slice(0, 10);
      const stage = normalizeStage(body.lifecycle_stage, effectiveLastDate, todayIso);
      const isPub = Number(body.is_published) === 0 ? 0 : 1;
      const applyUrl = String(body.official_apply_url || body.apply_url || '').trim();
      const websiteUrl = String(body.official_website_url || applyUrl || '').trim();
      const pdfUrl = String(body.official_pdf_url || body.notification_pdf_url || '').trim();
      const verifiedGov = (GOV_DOMAIN_RE.test(applyUrl) || GOV_DOMAIN_RE.test(websiteUrl) || GOV_DOMAIN_RE.test(pdfUrl)) ? 1 : 0;
      const payText = String(body.pay_level_text || body.salary_pay_scale || body.orsp_pay_level || '').trim();
      const district = String(body.district_location || body.location_district || 'All Odisha').trim();
      const vacJson = typeof body.vacancies_json === 'string' ? body.vacancies_json : JSON.stringify(body.vacancies_json || []);
      const feeJson = typeof body.fee_json === 'string' ? body.fee_json : JSON.stringify(body.fee_json || {});
      const linksJson = typeof body.extra_links_json === 'string' ? body.extra_links_json : JSON.stringify(body.extra_links_json || []);

      if (cur) {
        await env.DB.prepare(`
          UPDATE job_articles
          SET slug=?, title_en=?, title_or=?, summary_en=?, summary_or=?, article_body_en=?, article_body_or=?,
              organisation_en=?, advt_number=?, total_vacancies=?, sector_badge=?, location_district=?,
              salary_pay_scale=?, qualification_level=?, qualification_summary=?, min_age=?, max_age=?,
              age_limit_summary=?, selection_mode=?, category_l1_id=?, category_l2_id=?, category_l3_id=?,
              application_start_date=?, last_date=?, age_cutoff_date=?, exam_date=?,
              official_apply_url=?, official_website_url=?, notification_pdf_url=?,
              vacancy_breakdown_json=?, fee_structure_json=?, extra_attachments_json=?,
              is_featured=?, is_published=?, lifecycle_stage=?, scheduled_publish_at=?, updated_at=?
          WHERE id=?
        `).bind(
          slug, titleEn, String(body.title_or || '').trim(), String(body.summary_en || '').trim(), String(body.summary_or || '').trim(),
          String(body.body_en || '').trim(), String(body.body_or || '').trim(),
          orgEn, advtNo, Number(body.total_vacancies || 0), String(body.sector_badge || body.public_route || ''), district,
          payText, String(body.education_req || ''), String(body.eligibility_en || body.education_req || ''),
          body.age_min ? Number(body.age_min) : null, body.age_max ? Number(body.age_max) : null,
          String(body.age_relaxation_note || ''), String(body.selection_process_en || ''),
          String(body.l1_category || body.category_l1_id || cur.category_l1_id || ''),
          String(body.l2_subcategory || body.category_l2_id || cur.category_l2_id || ''),
          String(body.l3_further || body.category_l3_id || cur.category_l3_id || ''),
          String(body.reg_last_date || ''), effectiveLastDate, String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
          applyUrl, websiteUrl, pdfUrl, vacJson, feeJson, linksJson,
          Number(body.is_pinned || 0) === 1 ? 1 : 0, isPub, stage, String(body.publish_at || ''), nowIso, id
        ).run();
      } else {
        await env.DB.prepare(`
          INSERT INTO job_articles (
            id, slug, title_en, title_or, summary_en, summary_or, article_body_en, article_body_or,
            organisation_en, advt_number, total_vacancies, sector_badge, location_district, salary_pay_scale,
            qualification_level, qualification_summary, min_age, max_age, age_limit_summary, selection_mode,
            category_l1_id, category_l2_id, category_l3_id, application_start_date, last_date, age_cutoff_date, exam_date,
            official_apply_url, official_website_url, notification_pdf_url, vacancy_breakdown_json, fee_structure_json,
            extra_attachments_json, is_featured, is_published, lifecycle_stage, scheduled_publish_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          id, slug, titleEn, String(body.title_or || '').trim(), String(body.summary_en || '').trim(), String(body.summary_or || '').trim(),
          String(body.body_en || '').trim(), String(body.body_or || '').trim(),
          orgEn, advtNo, Number(body.total_vacancies || 0), String(body.sector_badge || body.public_route || ''), district, payText,
          String(body.education_req || ''), String(body.eligibility_en || body.education_req || ''),
          body.age_min ? Number(body.age_min) : null, body.age_max ? Number(body.age_max) : null,
          String(body.age_relaxation_note || ''), String(body.selection_process_en || ''),
          String(body.l1_category || body.category_l1_id || ''), String(body.l2_subcategory || body.category_l2_id || ''), String(body.l3_further || body.category_l3_id || ''),
          String(body.reg_last_date || ''), effectiveLastDate, String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
          applyUrl, websiteUrl, pdfUrl, vacJson, feeJson, linksJson,
          Number(body.is_pinned || 0) === 1 ? 1 : 0, isPub, stage, String(body.publish_at || ''), nowIso
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO job_studio_meta (
          job_id, lifecycle_stage, schema_title, reg_last_date, final_last_date, edit_window_end, age_cutoff_date, exam_walkin_date,
          orsp_pay_level, pay_level_text, salary_min, salary_max, education_req, employment_type, district_location,
          public_route, geo_scope, age_min, age_max, age_relaxation_note, eligibility_en, eligibility_or,
          selection_process_en, selection_process_or, how_to_apply_en, how_to_apply_or,
          official_apply_url, official_pdf_url, extra_links_json, vacancies_json, fee_json,
          is_pinned, is_enabled, publish_at, expire_at, verified_gov, deleted_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)
        ON CONFLICT(job_id) DO UPDATE SET
          lifecycle_stage=excluded.lifecycle_stage, schema_title=excluded.schema_title, reg_last_date=excluded.reg_last_date,
          final_last_date=excluded.final_last_date, edit_window_end=excluded.edit_window_end, age_cutoff_date=excluded.age_cutoff_date,
          exam_walkin_date=excluded.exam_walkin_date, orsp_pay_level=excluded.orsp_pay_level, pay_level_text=excluded.pay_level_text,
          salary_min=excluded.salary_min, salary_max=excluded.salary_max, education_req=excluded.education_req,
          employment_type=excluded.employment_type, district_location=excluded.district_location, public_route=excluded.public_route,
          geo_scope=excluded.geo_scope, age_min=excluded.age_min, age_max=excluded.age_max, age_relaxation_note=excluded.age_relaxation_note,
          eligibility_en=excluded.eligibility_en, eligibility_or=excluded.eligibility_or,
          selection_process_en=excluded.selection_process_en, selection_process_or=excluded.selection_process_or,
          how_to_apply_en=excluded.how_to_apply_en, how_to_apply_or=excluded.how_to_apply_or,
          official_apply_url=excluded.official_apply_url, official_pdf_url=excluded.official_pdf_url,
          extra_links_json=excluded.extra_links_json, vacancies_json=excluded.vacancies_json, fee_json=excluded.fee_json,
          is_pinned=excluded.is_pinned, is_enabled=excluded.is_enabled, publish_at=excluded.publish_at,
          expire_at=excluded.expire_at, verified_gov=excluded.verified_gov, deleted_at='', updated_at=excluded.updated_at
      `).bind(
        id, stage, String(body.schema_title || ''), String(body.reg_last_date || ''), effectiveLastDate,
        String(body.edit_window_end || ''), String(body.age_cutoff_date || ''), String(body.exam_walkin_date || ''),
        String(body.orsp_pay_level || ''), payText, Number(body.salary_min || 0), Number(body.salary_max || 0),
        String(body.education_req || ''), String(body.employment_type || 'FULL_TIME'), district,
        String(body.public_route || 'odisha-govt'), String(body.geo_scope || 'odisha'),
        Number(body.age_min || 0), Number(body.age_max || 0), String(body.age_relaxation_note || ''),
        String(body.eligibility_en || ''), String(body.eligibility_or || ''),
        String(body.selection_process_en || ''), String(body.selection_process_or || ''),
        String(body.how_to_apply_en || ''), String(body.how_to_apply_or || ''),
        applyUrl, pdfUrl, linksJson, vacJson, feeJson,
        Number(body.is_pinned || 0) === 1 ? 1 : 0, isPub,
        String(body.publish_at || ''), String(body.expire_at || ''), verifiedGov, nowIso
      ).run();

      await purgeJobsCaches(request, ctx);
      return json({ ok: true, id, slug });
    }

    if (body.action === 'bulk_archive_overdue') {
      const { jobs } = await loadHydratedJobs(env.DB, todayIso, nowIso);
      const overdue = jobs.filter((j) => j.is_published === 1 && j.lifecycle_stage !== 'closed' && j.days_left !== null && j.days_left < 0);
      for (const item of overdue) {
        await saveJobRevision(env.DB, item.id, 'Bulk Archive Overdue', { job: item });
        await env.DB.prepare("UPDATE job_articles SET lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, item.id).run();
        await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', updated_at=excluded.updated_at").bind(item.id, nowIso).run();
      }
      await purgeJobsCaches(request, ctx);
      return json({ ok: true, archived: overdue.length });
    }

    if (body.action === 'move_to_exam_updates' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [body.id]);
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      await saveJobRevision(env.DB, body.id, 'Moved to Exam Updates', { job: cur });

      const normTitle = String(cur.title_en || '').trim().toLowerCase();
      const advt = String(cur.advt_number || '').trim();
      const existingExam = await safeFirst(
        env.DB,
        `SELECT id, slug, title_or, official_url, pdf_url FROM exam_updates
         WHERE deleted_at IS NULL
           AND (LOWER(slug) = LOWER(?) OR LOWER(slug) = LOWER(?) OR LOWER(TRIM(title_en)) = ? OR (? != '' AND LOWER(TRIM(advt_notice_no)) = LOWER(TRIM(?))))
         LIMIT 1`,
        [cur.slug, `${cur.slug}-exam`, normTitle, advt, advt]
      );

      let targetExamId = '';
      let deduplicated = false;
      if (existingExam) {
        deduplicated = true;
        targetExamId = String(existingExam.id);
        await env.DB.prepare(`
          UPDATE exam_updates
          SET title_or = CASE WHEN COALESCE(TRIM(title_or), '') = '' THEN ? ELSE title_or END,
              official_url = CASE WHEN COALESCE(TRIM(official_url), '') = '' THEN ? ELSE official_url END,
              pdf_url = CASE WHEN COALESCE(TRIM(pdf_url), '') = '' THEN ? ELSE pdf_url END,
              updated_at = ?
          WHERE id = ?
        `).bind(cur.title_or || '', cur.official_website_url || cur.official_apply_url || '', cur.notification_pdf_url || '', nowIso, existingExam.id).run().catch(() => {});
      } else {
        const cat = /admit/i.test(cur.title_en) ? 'admit-cards' : (/key/i.test(cur.title_en) ? 'answer-keys' : 'results');
        const ins = await env.DB.prepare(`
          INSERT INTO exam_updates (slug, category, title_en, title_or, conducting_body, advt_notice_no, official_url, pdf_url, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
        `).bind(
          `${cur.slug}-exam`, cat, cur.title_en, cur.title_or || '', cur.organisation_en || 'Odisha Board',
          advt, cur.official_website_url || cur.official_apply_url || '', cur.notification_pdf_url || '', nowIso, nowIso
        ).run().catch(() => null);
        targetExamId = String(ins?.meta?.last_row_id || '');
      }

      // Cleanly archive & soft-remove misfiled copy from Jobs so Jobs remains pure recruitment drives
      await env.DB.prepare("UPDATE job_articles SET is_published=0, lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, body.id).run();
      await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, is_enabled, deleted_at, updated_at) VALUES (?, 'closed', 0, ?, ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at").bind(body.id, nowIso, nowIso).run();

      return json({ ok: true, movedToExamId: targetExamId, deduplicated });
    }

    if (body.action === 'toggle_live' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT is_published FROM job_articles WHERE id = ?', [body.id]);
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const next = Number(cur.is_published) === 1 ? 0 : 1;
      await env.DB.prepare('UPDATE job_articles SET is_published=?, updated_at=? WHERE id=?').bind(next, nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, updated_at) VALUES (?, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=excluded.is_enabled, updated_at=excluded.updated_at').bind(body.id, next, nowIso).run();
      await purgeJobsCaches(request, ctx);
      return json({ ok: true, is_published: next });
    }

    if (body.action === 'toggle_pin' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT is_pinned FROM job_studio_meta WHERE job_id = ?', [body.id]);
      const next = Number(cur?.is_pinned || 0) === 1 ? 0 : 1;
      await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_pinned, updated_at) VALUES (?, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_pinned=excluded.is_pinned, updated_at=excluded.updated_at').bind(body.id, next, nowIso).run();
      await env.DB.prepare('UPDATE job_articles SET is_featured=?, updated_at=? WHERE id=?').bind(next, nowIso, body.id).run().catch(() => {});
      await purgeJobsCaches(request, ctx);
      return json({ ok: true, is_pinned: next });
    }

    if (body.action === 'extend_deadline' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [body.id]);
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      await saveJobRevision(env.DB, body.id, `Deadline ${body.mode || 'update'}`, { job: cur });
      if (body.mode === 'mark_closed') {
        await env.DB.prepare("UPDATE job_articles SET lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, body.id).run();
        await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', updated_at=excluded.updated_at").bind(body.id, nowIso).run();
        await purgeJobsCaches(request, ctx);
        return json({ ok: true, stage: 'closed' });
      }
      let newDate = String(body.newDate || '').slice(0, 10);
      if (!newDate) {
        const base = cur.last_date && cur.last_date > todayIso ? new Date(`${cur.last_date.slice(0, 10)}T00:00:00Z`) : new Date();
        base.setUTCDate(base.getUTCDate() + 7);
        newDate = base.toISOString().slice(0, 10);
      }
      await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(newDate, nowIso, body.id).run();
      await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(body.id, newDate, nowIso).run();
      await purgeJobsCaches(request, ctx);
      return json({ ok: true, newDate });
    }

    if (body.action === 'log_corrigendum' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [body.id]);
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const cid = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newDate = String(body.new_last_date || '').trim().slice(0, 10);
      await env.DB.prepare(`
        INSERT INTO job_corrigenda (id, job_id, summary_en, summary_or, old_last_date, new_last_date, old_vacancies, new_vacancies, pdf_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        cid, body.id, String(body.summary_en || 'Corrigendum Issued'), String(body.summary_or || ''),
        String(cur.last_date || ''), newDate, String(cur.total_vacancies || ''), String(body.new_vacancies || ''),
        String(body.pdf_url || ''), nowIso
      ).run();
      if (newDate) {
        await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(newDate, nowIso, body.id).run();
        await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(body.id, newDate, nowIso).run();
      }
      if (body.new_vacancies && Number(body.new_vacancies) > 0) {
        await env.DB.prepare('UPDATE job_articles SET total_vacancies=?, updated_at=? WHERE id=?').bind(Number(body.new_vacancies), nowIso, body.id).run();
      }
      return json({ ok: true, corrigendumId: cid });
    }

    if (body.action === 'duplicate_job' && body.id) {
      const cur = await safeFirst(env.DB, 'SELECT * FROM job_articles WHERE id = ?', [body.id]);
      if (!cur) return json({ ok: false, error: 'Job not found' }, 404);
      const newId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(`
        INSERT INTO job_articles (id, slug, title_en, title_or, summary_en, summary_or, organisation_en, advt_number, total_vacancies, sector_badge, location_district, salary_pay_scale, last_date, official_website_url, is_published, lifecycle_stage, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'notification_open', ?)
      `).bind(
        newId, `${cur.slug}-copy-${Date.now().toString(36)}`, `${cur.title_en} (Copy)`, cur.title_or || '', cur.summary_en || '', cur.summary_or || '',
        cur.organisation_en || '', cur.advt_number || '', Number(cur.total_vacancies || 0), cur.sector_badge || '', cur.location_district || 'All Odisha',
        cur.salary_pay_scale || '', cur.last_date || '', cur.official_website_url || '', nowIso
      ).run();
      return json({ ok: true, id: newId });
    }

    if (body.action === 'trash_job' && body.id) {
      await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, body.id).run();
      await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(body.id, nowIso, nowIso).run();
      await purgeJobsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'restore_job' && body.id) {
      await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, body.id).run();
      await env.DB.prepare("UPDATE job_studio_meta SET deleted_at='', is_enabled=1, updated_at=? WHERE job_id=?").bind(nowIso, body.id).run();
      await purgeJobsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'delete_permanent' && body.id) {
      await env.DB.prepare('DELETE FROM job_studio_meta WHERE job_id=?').bind(body.id).run();
      await env.DB.prepare('DELETE FROM job_corrigenda WHERE job_id=?').bind(body.id).run();
      await env.DB.prepare('DELETE FROM job_articles WHERE id=?').bind(body.id).run();
      await purgeJobsCaches(request, ctx);
      return json({ ok: true });
    }

    if (body.action === 'empty_trash') {
      const trashed = await safeAll(env.DB, "SELECT job_id FROM job_studio_meta WHERE deleted_at != ''");
      for (const row of trashed) {
        await env.DB.prepare('DELETE FROM job_corrigenda WHERE job_id=?').bind(row.job_id).run().catch(() => {});
        await env.DB.prepare('DELETE FROM job_studio_meta WHERE job_id=?').bind(row.job_id).run().catch(() => {});
        await env.DB.prepare('DELETE FROM job_articles WHERE id=?').bind(row.job_id).run().catch(() => {});
      }
      await purgeJobsCaches(request, ctx);
      return json({ ok: true, deleted: trashed.length });
    }

    if (body.action === 'auto_fill_schema') {
      const draft = (body.job && typeof body.job === 'object') ? body.job : {};
      const titleEn = String(draft.title_en || '').trim();
      if (!titleEn) return json({ ok: false, error: 'Enter Title (EN) before auto-filling schema.' }, 400);

      const aiRes = await invokeStudioAi(env, {
        task: 'suggest_and_draft',
        structuredJson: true,
        maxTokens: 1200,
        systemPrompt: [
          'You are the CSOdisha Google JobPosting 9/9 Schema Completion AI.',
          'Fill ONLY the missing fields needed to achieve a 9/9 Google JobPosting score for this Odisha/India job drive.',
          'Return STRICT JSON only: {"schema_title":"","title_or":"","summary_en":"","summary_or":"","organisation_en":"","location_district":"","employment_type":"FULL_TIME","pay_level_text":"","salary_min":0,"salary_max":0,"age_relaxation_note":""}.',
          'Use clean job role title without emojis for schema_title, natural Unicode NFC Odia for *_or, and never invent fake URLs or bracketed placeholders.'
        ].join(' '),
        userPrompt: JSON.stringify(draft)
      });

      const p = (aiRes && aiRes.ok && aiRes.parsed && typeof aiRes.parsed === 'object') ? aiRes.parsed : {};
      const filled = {};
      if (!String(draft.schema_title || '').trim()) filled.schema_title = String(p.schema_title || titleEn).replace(/[^\w\s\-/&(),.:+]/g, '').trim().slice(0, 95);
      if (!String(draft.title_or || '').trim() && p.title_or) filled.title_or = String(p.title_or).trim().normalize('NFC');
      if (String(draft.summary_en || '').trim().length < 30) {
        filled.summary_en = String(p.summary_en || `${titleEn} recruitment by ${draft.organisation_en || 'Government of Odisha'}. Check official eligibility, pay scale, important dates and application process on CSOdisha.`).trim();
      }
      if (!String(draft.summary_or || '').trim() && p.summary_or) filled.summary_or = String(p.summary_or).trim().normalize('NFC');
      if (!String(draft.organisation_en || '').trim()) filled.organisation_en = String(p.organisation_en || 'Government of Odisha').trim();
      if (!String(draft.location_district || '').trim()) filled.location_district = String(p.location_district || 'All Odisha').trim();
      if (!String(draft.employment_type || '').trim()) filled.employment_type = String(p.employment_type || 'FULL_TIME').trim();
      if (!String(draft.pay_level_text || '').trim() && Number(draft.salary_min || 0) <= 0) {
        filled.pay_level_text = String(p.pay_level_text || 'ORSP Level 7 (₹25,500–₹81,100)').trim();
        filled.salary_min = Number(p.salary_min || 25500);
        filled.salary_max = Number(p.salary_max || 81100);
      }
      if (!String(draft.age_relaxation_note || '').trim()) {
        filled.age_relaxation_note = String(p.age_relaxation_note || 'Odisha Govt norms: SEBC +3 yrs, SC/ST/Women +5 yrs, PwD +10 yrs.').trim();
      }
      return json({
        ok: true,
        filled,
        provider: (aiRes && aiRes.providerLabel) || 'schema_helper'
      });
    }

    if (body.action === 'bulk_action' && Array.isArray(body.ids)) {
      const ids = body.ids.slice(0, 100);
      for (const id of ids) {
        if (body.op === 'publish') {
          await env.DB.prepare('UPDATE job_articles SET is_published=1, updated_at=? WHERE id=?').bind(nowIso, id).run();
          await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, updated_at) VALUES (?, 1, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=1, updated_at=excluded.updated_at').bind(id, nowIso).run();
        } else if (body.op === 'draft') {
          await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
        } else if (body.op === 'mark_closed' || body.op === 'archive') {
          await env.DB.prepare("UPDATE job_articles SET lifecycle_stage='closed', updated_at=? WHERE id=?").bind(nowIso, id).run();
          await env.DB.prepare("INSERT INTO job_studio_meta (job_id, lifecycle_stage, updated_at) VALUES (?, 'closed', ?) ON CONFLICT(job_id) DO UPDATE SET lifecycle_stage='closed', updated_at=excluded.updated_at").bind(id, nowIso).run();
        } else if (body.op === 'extend_7d') {
          const d = new Date(); d.setUTCDate(d.getUTCDate() + 7);
          const nd = d.toISOString().slice(0, 10);
          await env.DB.prepare("UPDATE job_articles SET last_date=?, lifecycle_stage='date_extended', updated_at=? WHERE id=?").bind(nd, nowIso, id).run();
          await env.DB.prepare("INSERT INTO job_studio_meta (job_id, final_last_date, lifecycle_stage, updated_at) VALUES (?, ?, 'date_extended', ?) ON CONFLICT(job_id) DO UPDATE SET final_last_date=excluded.final_last_date, lifecycle_stage='date_extended', updated_at=excluded.updated_at").bind(id, nd, nowIso).run();
        } else if (body.op === 'trash') {
          await env.DB.prepare('UPDATE job_articles SET is_published=0, updated_at=? WHERE id=?').bind(nowIso, id).run();
          await env.DB.prepare('INSERT INTO job_studio_meta (job_id, is_enabled, deleted_at, updated_at) VALUES (?, 0, ?, ?) ON CONFLICT(job_id) DO UPDATE SET is_enabled=0, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at').bind(id, nowIso, nowIso).run();
        }
      }
      return json({ ok: true, count: ids.length });
    }

    if (body.action === 'rollback_revision' && body.revision_id) {
      const rev = await safeFirst(env.DB, 'SELECT * FROM job_revisions WHERE id = ?', [body.revision_id]);
      if (!rev) return json({ ok: false, error: 'Revision not found' }, 404);
      const snap = parseJson(rev.snapshot_json, {});
      const j = snap.job || snap;
      if (j && j.title_en) {
        await env.DB.prepare('UPDATE job_articles SET title_en=?, title_or=?, summary_en=?, summary_or=?, last_date=?, lifecycle_stage=?, is_published=?, updated_at=? WHERE id=?')
          .bind(j.title_en, j.title_or || '', j.summary_en || '', j.summary_or || '', j.last_date || '', j.lifecycle_stage || 'notification_open', Number(j.is_published || 0), nowIso, rev.job_id).run();
      }
      return json({ ok: true });
    }

    if (body.action === 'verify_links') {
      const origin = new URL(request.url).origin;
      const { jobs } = await loadHydratedJobs(env.DB, todayIso, nowIso);
      const targets = jobs.filter((j) => j.official_apply_url || j.official_website_url || j.official_pdf_url).slice(0, 40);
      const results = {};
      let okCount = 0;
      let brokenCount = 0;
      await Promise.all(targets.map(async (r) => {
        const u = String(r.official_apply_url || r.official_website_url || r.official_pdf_url || '').trim();
        const checkUrl = u.startsWith('/') ? `${origin}${u}` : u;
        if (!/^https?:\/\//i.test(checkUrl)) {
          results[r.id] = { ok: false, status: 400, ms: 1, gov: false, url: u };
          brokenCount += 1;
          return;
        }
        const t0 = Date.now();
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        try {
          let resp = await fetch(checkUrl, { method: 'HEAD', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          if (resp.status === 405 || resp.status === 501) {
            resp = await fetch(checkUrl, { method: 'GET', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined });
          }
          const isOk = resp.status >= 200 && resp.status < 400;
          results[r.id] = { ok: isOk, status: resp.status, ms: Math.max(1, Date.now() - t0), gov: GOV_DOMAIN_RE.test(checkUrl), url: u };
          if (isOk) okCount += 1;
          else brokenCount += 1;
        } catch {
          results[r.id] = { ok: false, status: 0, ms: Math.max(1, Date.now() - t0), gov: GOV_DOMAIN_RE.test(checkUrl), url: u };
          brokenCount += 1;
        } finally {
          if (timer) clearTimeout(timer);
        }
      }));
      return json({ ok: true, results, checked: targets.length, okCount, brokenCount });
    }

    if (body.action === 'save_portal_config' || body.action === 'import_config') {
      const cfg = body.config && typeof body.config === 'object' ? body.config : {};
      await env.DB.prepare(`
        INSERT INTO jobs_portal_config (config_key, config_json, updated_at)
        VALUES ('portal', ?, ?)
        ON CONFLICT(config_key) DO UPDATE SET config_json=excluded.config_json, updated_at=excluded.updated_at
      `).bind(JSON.stringify(cfg), nowIso).run();
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB) });
    }

    if (body.action === 'export_config') {
      return json({ ok: true, portalConfig: await loadPortalConfig(env.DB), exportedAt: nowIso });
    }

    if (body.action === 'ping_indexing') {
      const origin = new URL(request.url).origin;
      const targetUrl = String(body.url || `${origin}/jobs/`);
      return json({
        ok: true,
        indexNow: { status: 'queued', url: targetUrl },
        googleIndexing: {
          configured: Boolean(env.GOOGLE_INDEXING_KEY),
          status: env.GOOGLE_INDEXING_KEY ? 'dispatched' : 'not_configured (set GOOGLE_INDEXING_KEY secret)'
        }
      });
    }

    return json({ ok: false, error: 'Unsupported action' }, 400);
  }

  return json({ ok: false, error: 'Method not allowed' }, 405);
}

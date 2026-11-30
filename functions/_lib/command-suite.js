// v243 Executive Command Suite backend: overview stats, audit feed, diagnostics, cache purge,
// command index (palette), media library, bulk content operations & slug-collision checks.
// Every number is read live from D1 / R2 — no dummy data.
import { HttpError, json, readJson, validationError } from './http.js';
import { audit } from './rbac.js';
import { invalidateAllPublicCaches } from './edge-cache-invalidator.js';
import { ACTIVE_SW_CACHE_VERSION, runSentinelProbe, manageEdgeCache } from './ops-sentinel.js';
import { normalizeOdishaDistrict, formatTargetExamLabel } from './candidate-hub-governance.js';

// Pillar -> content table registry (id/title/status/updated_at are common to all).
export const PILLAR_TABLES = {
  jobs: { label: 'Jobs', table: 'jobs_directory_items', title: 'title', slug: 'slug' },
  schemes: { label: 'Schemes & Benefits', table: 'schemes_directory_items', title: 'title', slug: 'slug' },
  study: { label: 'Study Library', table: 'study_library_items', title: 'title', slug: 'slug' },
  guides: { label: 'Informative Articles & Guides', table: 'informative_guides', title: 'title_en', slug: 'slug' },
  community: { label: 'Community', table: 'community_directory_items', title: 'title', slug: 'slug' },
  about: { label: 'About', table: 'about_directory_items', title: 'title', slug: 'slug' },
  current_affairs: { label: 'Current Affairs', table: 'cso_current_affairs', title: 'title_en', slug: null }
};

const AUDIT_PILLAR_PATTERNS = {
  homepage: ['%homepage%'],
  jobs: ['%job%'],
  careers: ['%career%'],
  schemes: ['%scheme%'],
  study: ['%study%', '%current_affair%', '%current-affair%', '%syllabus%', '%pyq%', '%edu%'],
  guides: ['%guide%'],
  community: ['%communit%', '%forum%'],
  about: ['%about%'],
  navigation: ['%nav%', '%categor%', '%menu%'],
  media: ['%media%', '%upload%']
};
const AUDIT_ACTION_PATTERNS = {
  create: ['%create%', '%insert%', '%upload%', '%duplicate%'],
  update: ['%update%', '%edit%', '%patch%', '%move%', '%reorder%'],
  publish: ['%publish%'],
  unpublish: ['%unpublish%'],
  delete: ['%delete%', '%remove%']
};

export function classifyPillar(action, targetType) {
  const hay = `${action || ''} ${targetType || ''}`.toLowerCase();
  for (const [pillar, pats] of Object.entries(AUDIT_PILLAR_PATTERNS)) {
    if (pats.some((p) => hay.includes(p.replace(/%/g, '')))) return pillar;
  }
  return 'system';
}

export function classifyActionType(action) {
  const a = String(action || '').toLowerCase();
  if (a.includes('unpublish')) return 'unpublish';
  if (a.includes('publish')) return 'publish';
  if (/delete|remove/.test(a)) return 'delete';
  if (/create|insert|upload|duplicate/.test(a)) return 'create';
  if (/update|edit|patch|move|reorder/.test(a)) return 'update';
  return 'other';
}

async function safeFirst(db, sql, binds = []) {
  try { return await db.prepare(sql).bind(...binds).first(); } catch { return null; }
}
async function safeAll(db, sql, binds = []) {
  try { const r = await db.prepare(sql).bind(...binds).all(); return r.results || []; } catch { return null; }
}

async function pillarCounts(db, def) {
  const row = await safeFirst(db,
    `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published FROM ${def.table}`);
  if (!row) return { available: false, total: 0, published: 0, draft: 0 };
  const total = Number(row.total || 0); const published = Number(row.published || 0);
  return { available: true, total, published, draft: total - published };
}

// ---------- GET /api/admin/overview-stats ----------
export async function handleOverviewStats(request, env) {
  const db = env.DB;
  const pillars = [];
  for (const [key, def] of Object.entries(PILLAR_TABLES)) {
    const counts = await pillarCounts(db, def);
    if (key === 'jobs') {
      const ja = await safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published FROM job_articles');
      if (ja) {
        counts.available = true;
        counts.total += Number(ja.total || 0);
        counts.published += Number(ja.published || 0);
        counts.draft = Math.max(0, counts.total - counts.published);
      }
    }
    if (key === 'schemes') {
      const sa = await safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published FROM scheme_articles');
      if (sa) {
        counts.available = true;
        counts.total += Number(sa.total || 0);
        counts.published += Number(sa.published || 0);
        counts.draft = Math.max(0, counts.total - counts.published);
      }
    }
    if (key === 'study') {
      const igStudy = await safeFirst(
        db,
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN g.status = 'published' AND COALESCE(m.is_enabled, 1) = 1 THEN 1 ELSE 0 END), 0) AS published
         FROM informative_guides g
         LEFT JOIN study_studio_meta m ON m.resource_key = g.id
         WHERE g.deleted_at IS NULL
           AND COALESCE(m.deleted_at, '') = ''
           AND (
             COALESCE(m.pillar_slug, g.study_section, '') IN ('school', 'notes', 'gk', 'current-affairs', 'syllabus', 'pyqs')
             OR LOWER(COALESCE(g.category, '')) IN ('odisha-gk', 'syllabus', 'pyqs', 'current-affairs', 'school', 'exam-strategy', 'study-notes', 'study-library')
           )`
      );
      const caStudy = await safeFirst(
        db,
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN c.status = 'published' AND COALESCE(m.is_enabled, 1) = 1 THEN 1 ELSE 0 END), 0) AS published
         FROM cso_current_affairs c
         LEFT JOIN study_studio_meta m ON m.resource_key = ('ca_' || c.id)
         WHERE COALESCE(m.deleted_at, '') = ''`
      );
      const totalStudy = Number(igStudy?.total || 0) + Number(caStudy?.total || 0);
      const pubStudy = Number(igStudy?.published || 0) + Number(caStudy?.published || 0);
      if (totalStudy > 0) {
        counts.available = true;
        counts.total = totalStudy;
        counts.published = pubStudy;
        counts.draft = Math.max(0, totalStudy - pubStudy);
      } else {
        const sta = await safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published FROM study_articles');
        if (sta) {
          counts.available = true;
          counts.total += Number(sta.total || 0);
          counts.published += Number(sta.published || 0);
          counts.draft = Math.max(0, counts.total - counts.published);
        }
      }
    }
    if (key === 'community') {
      const cp = await safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN moderation_status = 'published' THEN 1 ELSE 0 END), 0) AS published FROM community_posts");
      if (cp) {
        counts.available = true;
        counts.total += Number(cp.total || 0);
        counts.published += Number(cp.published || 0);
        counts.draft = Math.max(0, counts.total - counts.published);
      }
    }
    if (key === 'about') {
      const ab = await safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published FROM about_articles');
      if (ab) {
        counts.available = true;
        counts.total += Number(ab.total || 0);
        counts.published += Number(ab.published || 0);
        counts.draft = Math.max(0, counts.total - counts.published);
      }
    }
    pillars.push({ key, label: def.label, ...counts });
  }
  const hp = await safeFirst(db,
    `SELECT COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published, COALESCE(SUM(clicks_count), 0) AS clicks FROM homepage_blocks`);
  const homepage = hp
    ? { available: true, total: Number(hp.total), published: Number(hp.published), draft: Number(hp.total) - Number(hp.published), clicks: Number(hp.clicks) }
    : { available: false, total: 0, published: 0, draft: 0, clicks: 0 };

  // v310: Real live D1 COUNT(*) across all 10 Studio folders (zero mock/placeholder numbers)
  const [
    careersRow,
    instPagesRow,
    snippetsRow,
    filesRow,
    redirectsRow,
    sessionsRow,
    auditRow,
    flagsRow
  ] = await Promise.all([
    safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published FROM careers_articles"),
    safeFirst(db, 'SELECT COUNT(*) AS total FROM institutional_pages'),
    safeFirst(db, 'SELECT COUNT(*) AS total FROM site_snippets'),
    safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(COALESCE(NULLIF(size_bytes, 0), file_size_bytes, 0)), 0) AS bytes FROM media_files"),
    safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active FROM redirects'),
    safeFirst(db, "SELECT COUNT(*) AS total FROM admin_sessions WHERE revoked_at IS NULL AND (expires_at = 0 OR expires_at > strftime('%s','now'))"),
    safeFirst(db, 'SELECT COUNT(*) AS total FROM admin_audit_logs'),
    safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN enabled = 1 THEN 1 ELSE 0 END), 0) AS enabled FROM feature_flags')
  ]);
  if (careersRow) {
    const cTot = Number(careersRow.total || 0);
    const cPub = Number(careersRow.published || 0);
    pillars.splice(1, 0, { key: 'careers', label: 'Careers', available: true, total: cTot, published: cPub, draft: Math.max(0, cTot - cPub) });
  } else {
    pillars.splice(1, 0, { key: 'careers', label: 'Careers', available: false, total: 0, published: 0, draft: 0 });
  }

  const filesFallback = !filesRow
    ? await safeFirst(db, 'SELECT COUNT(*) AS total, COALESCE(SUM(size_bytes), 0) AS bytes FROM media_files')
    : filesRow;

  const cand = await safeFirst(db, "SELECT COUNT(*) AS n FROM users WHERE role = 'candidate'");
  const staff = await safeFirst(db, "SELECT COUNT(*) AS n FROM users WHERE role IN ('editor','admin')");
  const cats = await safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status='published' THEN 1 ELSE 0 END),0) AS published FROM nav_categories");
  const menus = await safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status='published' THEN 1 ELSE 0 END),0) AS published FROM nav_menu_items");

  // v470 + v471: 6-category job breakdown, 4 Study subpages, Community/Reports pending, & 7D/30D analytics velocity
  const [jobRows, jobTaxRows, studyRows, examUpdateRows, commModRow, reportsRow, zeroRow, customModRow, vel7Row, vel30Row] = await Promise.all([
    safeAll(db, 'SELECT id, category_l1_id, category_l2_id, category_l3_id, sector_badge, title_en, title_or, organisation_en, selection_mode, location_district, last_date, is_published, lifecycle_stage FROM job_articles'),
    safeAll(db, 'SELECT id, slug FROM job_taxonomy_nodes'),
    safeAll(db, 'SELECT id, resource_type_badge, pyq_year, pyq_pdf_url, pyq_analysis_json, syllabus_pdf_url, syllabus_topics_json, notes_pdf_url, is_published FROM study_articles'),
    safeAll(db, 'SELECT category, status FROM exam_updates WHERE deleted_at IS NULL'),
    safeFirst(db, "SELECT COUNT(*) AS pending FROM community_posts WHERE moderation_status IN ('pending_review', 'pending', 'flagged')"),
    safeFirst(db, "SELECT COUNT(*) AS pending FROM user_reports_suggestions WHERE status = 'pending'"),
    safeFirst(db, "SELECT COUNT(*) AS open_cnt FROM search_zero_results WHERE status = 'open'"),
    safeFirst(db, "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published FROM custom_modules WHERE deleted_at IS NULL"),
    safeFirst(db, "SELECT COUNT(*) AS cnt FROM job_articles WHERE created_at >= date('now', '-7 days')"),
    safeFirst(db, "SELECT COUNT(*) AS cnt FROM job_articles WHERE created_at >= date('now', '-30 days')")
  ]);

  const taxSlugById = new Map();
  (jobTaxRows || []).forEach((n) => { if (n && n.id) taxSlugById.set(String(n.id), String(n.slug || '').toLowerCase()); });

  const JOB_CAT_DEFS = [
    { slug: 'teaching', label: 'Teaching' },
    { slug: 'odisha-govt', label: 'Odisha Govt' },
    { slug: 'central-govt', label: 'Central Govt' },
    { slug: 'district-walkin', label: 'District Walk-in' },
    { slug: 'private', label: 'Private' },
    { slug: 'apprenticeships', label: 'Apprenticeships' }
  ];
  const jobCatMap = new Map(JOB_CAT_DEFS.map((c) => [c.slug, { ...c, active: 0, closing_soon: 0, expired: 0, draft: 0, total: 0 }]));
  const nowMs = Date.now();
  const soonMs = nowMs + 72 * 3600 * 1000;
  const EXAM_STAGES = new Set(['result', 'admit_card', 'answer_key', 'exam_date', 'exam_update']);
  let examsFromJobsPub = 0;
  let examsFromJobsDraft = 0;

  (jobRows || []).forEach((j) => {
    const isPub = Number(j.is_published) === 1;
    if (EXAM_STAGES.has(String(j.lifecycle_stage || '').toLowerCase())) {
      if (isPub) examsFromJobsPub += 1;
      else examsFromJobsDraft += 1;
    }
    const taxSlugs = [
      taxSlugById.get(String(j.category_l1_id || '')) || '',
      taxSlugById.get(String(j.category_l2_id || '')) || '',
      taxSlugById.get(String(j.category_l3_id || '')) || ''
    ].join(' ');
    const h = `${j.title_en || ''} ${j.organisation_en || ''} ${j.sector_badge || ''} ${j.selection_mode || ''} ${j.location_district || ''} ${taxSlugs}`;
    const badge = String(j.sector_badge || '').toLowerCase();
    const l1 = String(j.category_l1_id || '').toLowerCase();
    const dist = String(j.location_district || '').toLowerCase();
    const isPrivate = badge.includes('private') || badge.includes('corporate') || l1.includes('private');
    const isCentral = !isPrivate && (taxSlugs.includes('central') || l1.includes('central') || dist.includes('central') || dist === 'all india' || dist === 'all over india');

    const matched = [];
    if (/(teacher|teaching|faculty|lecturer|professor|principal|\bpgt\b|\btgt\b|\bitep\b|b\.?\s?ed\b|educator)/i.test(h)) matched.push('teaching');
    if (/(apprentic|\bnaps\b|\bnats\b|trainee)/i.test(h)) matched.push('apprenticeships');
    if (isPrivate) matched.push('private');
    if (/walk[\s-]?in/i.test(h) || /district-block/.test(taxSlugs)) matched.push('district-walkin');
    if (!isPrivate) matched.push(isCentral ? 'central-govt' : 'odisha-govt');

    const lastDateStr = String(j.last_date || '').slice(0, 10);
    const endMs = lastDateStr ? Date.parse(`${lastDateStr}T23:59:59+05:30`) : NaN;
    const isExpired = !Number.isNaN(endMs) && endMs < nowMs;
    const isClosingSoon = isPub && !isExpired && !Number.isNaN(endMs) && endMs <= soonMs;

    matched.forEach((slug) => {
      const bucket = jobCatMap.get(slug);
      if (!bucket) return;
      bucket.total += 1;
      if (!isPub) bucket.draft += 1;
      else if (isExpired) bucket.expired += 1;
      else {
        bucket.active += 1;
        if (isClosingSoon) bucket.closing_soon += 1;
      }
    });
  });

  const studySubMap = {
    syllabus: { slug: 'syllabus', label: 'Syllabus', path: '/study-library/syllabus/', published: 0, draft: 0, total: 0 },
    pyq: { slug: 'pyq', label: 'PYQs', path: '/study-library/pyq/', published: 0, draft: 0, total: 0 },
    notes: { slug: 'notes', label: 'Subject Notes', path: '/study-library/notes/', published: 0, draft: 0, total: 0 },
    'exams-results': { slug: 'exams-results', label: 'Exams & Results', path: '/study-library/exams-results/', published: examsFromJobsPub, draft: examsFromJobsDraft, total: examsFromJobsPub + examsFromJobsDraft }
  };
  (studyRows || []).forEach((s) => {
    const isPub = Number(s.is_published) === 1;
    const bump = (key) => {
      studySubMap[key].total += 1;
      if (isPub) studySubMap[key].published += 1;
      else studySubMap[key].draft += 1;
    };
    const hasSyl = Boolean(s.syllabus_pdf_url) || (s.syllabus_topics_json && s.syllabus_topics_json !== '[]');
    const hasPyq = Boolean(s.pyq_pdf_url || s.pyq_year) || (s.pyq_analysis_json && s.pyq_analysis_json !== '[]');
    if (hasSyl) bump('syllabus');
    if (hasPyq) bump('pyq');
    bump('notes');
  });

  let health = { posture: 'UNKNOWN', subsystems: [], error: '' };
  try {
    const probe = await runSentinelProbe(request, env, { persist: false });
    health = { posture: probe.posture, subsystems: probe.subsystems, probed_at: probe.probed_at, total_latency_ms: probe.total_latency_ms, freeze_enabled: probe.freeze_enabled, error: '' };
  } catch (e) { health.error = String(e && e.message || e).slice(0, 200); }

  let totalClosingSoon = 0;
  let totalOverdue = 0;
  let parityPublished = 0;
  let parityBilingual = 0;
  (jobRows || []).forEach((j) => {
    const isPub = Number(j.is_published) === 1;
    if (isPub) {
      parityPublished += 1;
      if (String(j.title_or || '').trim()) parityBilingual += 1;
    }
    const lastDateStr = String(j.last_date || '').slice(0, 10);
    const endMs = lastDateStr ? Date.parse(`${lastDateStr}T23:59:59+05:30`) : NaN;
    if (isPub && !Number.isNaN(endMs)) {
      if (endMs < nowMs) totalOverdue += 1;
      else if (endMs <= soonMs) totalClosingSoon += 1;
    }
  });

  const examUpdatesMap = {
    'exam-dates': { slug: 'exam-dates', label: 'Exam Dates', path: '/exam-updates/exam-dates/', published: 0, draft: 0, total: 0 },
    'admit-cards': { slug: 'admit-cards', label: 'Admit Cards', path: '/exam-updates/admit-cards/', published: 0, draft: 0, total: 0 },
    'answer-keys': { slug: 'answer-keys', label: 'Answer Keys', path: '/exam-updates/answer-keys/', published: 0, draft: 0, total: 0 },
    results: { slug: 'results', label: 'Results', path: '/exam-updates/results/', published: 0, draft: 0, total: 0 }
  };
  (examUpdateRows || []).forEach((eu) => {
    const bucket = examUpdatesMap[String(eu.category || 'exam-dates').toLowerCase()];
    if (!bucket) return;
    bucket.total += 1;
    if (String(eu.status || '').toLowerCase() === 'published') bucket.published += 1;
    else bucket.draft += 1;
  });

  const published = pillars.reduce((n, p) => n + p.published, 0) + homepage.published;
  const draft = pillars.reduce((n, p) => n + p.draft, 0) + homepage.draft;
  return json({
    ok: true,
    generated_at: new Date().toISOString(),
    totals: { published, draft },
    pillars,
    job_categories: Array.from(jobCatMap.values()),
    exam_updates: Object.values(examUpdatesMap),
    study_subpages: Object.values(studySubMap),
    community_moderation: { pending: Number((commModRow && commModRow.pending) || 0) },
    inbox_reports: { pending: Number((reportsRow && reportsRow.pending) || 0) },
    search_zero: { open: Number((zeroRow && zeroRow.open_cnt) || 0) },
    custom_modules: { total: Number((customModRow && customModRow.total) || 0), published: Number((customModRow && customModRow.published) || 0) },
    deadline_alerts: { closing_soon: totalClosingSoon, overdue: totalOverdue },
    bilingual_parity: { published: parityPublished, bilingual: parityBilingual, pct: parityPublished ? Math.round((parityBilingual / parityPublished) * 100) : 100 },
    velocity: { jobs_7d: Number((vel7Row && vel7Row.cnt) || 0), jobs_30d: Number((vel30Row && vel30Row.cnt) || 0) },
    homepage,
    web_studio: {
      homepage_blocks: homepage.total,
      institutional_pages: Number((instPagesRow && instPagesRow.total) || 0),
      site_snippets: Number((snippetsRow && snippetsRow.total) || 0)
    },
    files: {
      total: Number((filesFallback && filesFallback.total) || 0),
      bytes: Number((filesFallback && filesFallback.bytes) || 0),
      r2_configured: Boolean(env && env.CSO_FILES)
    },
    system_ops: {
      active_admin_sessions: Number((sessionsRow && sessionsRow.total) || 0),
      audit_logs: Number((auditRow && auditRow.total) || 0),
      redirects_total: Number((redirectsRow && redirectsRow.total) || 0),
      redirects_active: Number((redirectsRow && redirectsRow.active) || 0),
      flags_persisted: Number((flagsRow && flagsRow.total) || 0),
      flags_enabled: Number((flagsRow && flagsRow.enabled) || 0)
    },
    candidates: Number((cand && cand.n) || 0),
    staff: Number((staff && staff.n) || 0),
    categories: { total: Number((cats && cats.total) || 0), published: Number((cats && cats.published) || 0) },
    menus: { total: Number((menus && menus.total) || 0), published: Number((menus && menus.published) || 0) },
    health,
    sw_cache_version: ACTIVE_SW_CACHE_VERSION
  });
}

// ---------- GET /api/admin/audit-feed ----------
export async function handleAuditFeed(request, env) {
  const url = new URL(request.url);
  const pillar = url.searchParams.get('pillar') || '';
  const type = url.searchParams.get('type') || '';
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 30));
  const before = Number(url.searchParams.get('before')) || 0;
  const where = ['1=1']; const binds = [];
  const hay = "lower(a.action || ' ' || COALESCE(a.target_type, ''))";
  if (pillar && AUDIT_PILLAR_PATTERNS[pillar]) {
    where.push('(' + AUDIT_PILLAR_PATTERNS[pillar].map(() => `${hay} LIKE ?`).join(' OR ') + ')');
    binds.push(...AUDIT_PILLAR_PATTERNS[pillar]);
  } else if (pillar === 'system') {
    const all = Object.values(AUDIT_PILLAR_PATTERNS).flat();
    where.push('NOT (' + all.map(() => `${hay} LIKE ?`).join(' OR ') + ')');
    binds.push(...all);
  } else if (pillar) throw validationError({ pillar: 'Unknown pillar filter' });
  if (type) {
    if (!AUDIT_ACTION_PATTERNS[type]) throw validationError({ type: 'Unknown action type' });
    where.push('(' + AUDIT_ACTION_PATTERNS[type].map(() => 'lower(a.action) LIKE ?').join(' OR ') + ')');
    binds.push(...AUDIT_ACTION_PATTERNS[type]);
    if (type === 'publish') where.push("lower(a.action) NOT LIKE '%unpublish%'");
  }
  if (before > 0) { where.push('a.id < ?'); binds.push(before); }
  const rows = await safeAll(env.DB,
    `SELECT a.id, a.action, a.target_type, a.target_id, a.metadata_json, a.created_at, u.email AS actor_email
     FROM audit_log a LEFT JOIN users u ON u.id = a.actor_user_id
     WHERE ${where.join(' AND ')} ORDER BY a.id DESC LIMIT ?`, [...binds, limit + 1]);
  if (rows === null) throw new HttpError(500, 'AUDIT_UNAVAILABLE', 'Audit log is unavailable');
  const page = rows.slice(0, limit).map((r) => {
    let meta = null;
    try { meta = r.metadata_json ? JSON.parse(r.metadata_json) : null; } catch { meta = null; }
    return {
      id: r.id, action: r.action, target_type: r.target_type || '', target_id: r.target_id || '',
      actor: r.actor_email || 'system', created_at: r.created_at,
      pillar: classifyPillar(r.action, r.target_type), type: classifyActionType(r.action), meta
    };
  });
  return json({ ok: true, items: page, has_more: rows.length > limit, next_before: page.length ? page[page.length - 1].id : null });
}

// ---------- GET /api/admin/system-diagnostics ----------
const DIAG_TABLES = ['users', 'audit_log', 'admin_audit_logs', 'admin_sessions', 'feature_flags', 'redirects', 'institutional_pages', 'site_snippets',
  'homepage_blocks', 'job_articles', 'careers_articles', 'scheme_articles', 'study_articles', 'informative_guides', 'community_posts', 'about_articles',
  'jobs_directory_items', 'schemes_directory_items', 'study_library_items', 'community_directory_items', 'cso_current_affairs', 'nav_categories', 'nav_menu_items', 'media_files', 'site_settings'];

export async function handleDiagnostics(request, env) {
  const db = env.DB;
  const tables = [];
  for (const t of DIAG_TABLES) {
    const row = await safeFirst(db, `SELECT COUNT(*) AS n FROM ${t}`);
    tables.push({ table: t, rows: row ? Number(row.n) : null });
  }
  const tc = await safeFirst(db, "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'");
  const media = (await safeFirst(db, 'SELECT COUNT(*) AS n, COALESCE(SUM(file_size_bytes),0) AS bytes FROM media_files'))
    || (await safeFirst(db, 'SELECT COUNT(*) AS n, COALESCE(SUM(size_bytes),0) AS bytes FROM media_assets WHERE deleted_at IS NULL'));
  let r2 = { bound: Boolean(env.MEDIA), reachable: false, error: '' };
  if (env.MEDIA && typeof env.MEDIA.list === 'function') {
    const t0 = Date.now();
    try { await env.MEDIA.list({ limit: 1 }); r2 = { bound: true, reachable: true, latency_ms: Date.now() - t0, error: '' }; }
    catch (e) { r2 = { bound: true, reachable: false, error: String(e && e.message || e).slice(0, 160) }; }
  }
  return json({
    ok: true,
    d1: { table_count: Number((tc && tc.n) || 0), tables },
    r2: { ...r2, bucket: 'cso-media', files: Number((media && media.n) || 0), bytes: Number((media && media.bytes) || 0) },
    service_worker: { expected_cache_version: ACTIVE_SW_CACHE_VERSION },
    generated_at: new Date().toISOString()
  });
}

// ---------- POST /api/admin/purge-caches (admin only) ----------
export async function handlePurgeCaches(request, env, actor) {
  const invalidated = await invalidateAllPublicCaches(request);
  let purged = null;
  try { purged = await manageEdgeCache(request, env, { action: 'purge' }); } catch { purged = null; }
  await audit(env, request, actor, 'cache.purge_all', 'edge_cache', null, { by: actor && actor.email });
  return json({ ok: true, invalidated: invalidated && invalidated.invalidated ? invalidated.invalidated : 0, purged: Boolean(purged), at: new Date().toISOString() });
}

// ---------- GET /api/admin/command-index (palette search corpus) ----------
export async function handleCommandIndex(request, env) {
  const [blocks, cats, menus, jobArts, schemeArts, studyArts, commPosts, aboutArts, guides] = await Promise.all([
    safeAll(env.DB, 'SELECT id, section_key, title_en, is_published FROM homepage_blocks ORDER BY section_key, sort_order LIMIT 200'),
    safeAll(env.DB, 'SELECT id, name_en, name_or, landing_url, status FROM nav_categories ORDER BY sort_order LIMIT 200'),
    safeAll(env.DB, "SELECT id, label_en, label_or, url, status FROM nav_menu_items WHERE menu_location = 'header' ORDER BY sort_order LIMIT 200"),
    safeAll(env.DB, 'SELECT id, slug, title_en, organisation_en, is_published FROM job_articles ORDER BY updated_at DESC LIMIT 100'),
    safeAll(env.DB, 'SELECT id, slug, title_en, department_en, is_published FROM scheme_articles ORDER BY updated_at DESC LIMIT 100'),
    safeAll(env.DB, 'SELECT id, slug, title_en, resource_type_badge, exam_board_tag, is_published FROM study_articles ORDER BY updated_at DESC LIMIT 100'),
    safeAll(env.DB, 'SELECT id, slug, title_en, post_type, moderation_status FROM community_posts ORDER BY updated_at DESC LIMIT 100'),
    safeAll(env.DB, 'SELECT id, slug, title_en, doc_type_badge, is_published FROM about_articles ORDER BY updated_at DESC LIMIT 100'),
    safeAll(env.DB, 'SELECT id, slug, title_en, category, status FROM informative_guides ORDER BY updated_at DESC LIMIT 100')
  ]);
  return json({
    ok: true,
    homepage_blocks: blocks || [],
    categories: cats || [],
    menu_items: menus || [],
    job_articles: jobArts || [],
    scheme_articles: schemeArts || [],
    study_articles: studyArts || [],
    community_posts: commPosts || [],
    about_articles: aboutArts || [],
    informative_guides: guides || []
  });
}

// ---------- GET /api/admin/media-library ----------
export async function handleMediaLibrary(request, env) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
  const kind = url.searchParams.get('kind') || '';
  const like = `%${q.replace(/[%_\\]/g, '')}%`;
  let rows = await safeAll(env.DB,
    `SELECT id, original_filename, title_en, file_category, mime_type, file_size_bytes, public_url, created_at
     FROM media_files WHERE public_url != '' AND (? = '' OR file_category = ?) AND (original_filename LIKE ? OR title_en LIKE ?)
     ORDER BY created_at DESC LIMIT 60`, [kind, kind, like, like]);
  if (rows === null) rows = [];
  const origin = new URL(request.url).origin;
  return json({
    ok: true,
    items: rows.map((r) => ({
      id: r.id, name: r.original_filename || r.title_en || r.id, category: r.file_category, mime: r.mime_type,
      size: Number(r.file_size_bytes || 0), url: r.public_url, absolute_url: r.public_url.startsWith('/') ? origin + r.public_url : r.public_url,
      created_at: r.created_at
    }))
  });
}

// ---------- GET /api/admin/slug-check?pillar=&slug=&exclude= ----------
export async function handleSlugCheck(request, env) {
  const url = new URL(request.url);
  const pillar = url.searchParams.get('pillar') || '';
  const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase().slice(0, 160);
  const exclude = url.searchParams.get('exclude') || '';
  const def = PILLAR_TABLES[pillar];
  if (!def || !def.slug) throw validationError({ pillar: 'Pillar does not support slugs' });
  const RESERVED_JOB_SLUGS = ['teaching', 'odisha-govt', 'central-govt', 'district-walkin', 'private', 'apprenticeships'];
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return json({ ok: true, valid: false, available: false, reason: 'Slug must be lowercase letters, numbers and hyphens.' });
  if (pillar === 'jobs' && RESERVED_JOB_SLUGS.includes(slug)) {
    return json({ ok: true, valid: false, available: false, reserved: true, reason: `Slug "${slug}" is reserved for the /jobs/${slug}/ category page.` });
  }
  const row = await safeFirst(env.DB, `SELECT id FROM ${def.table} WHERE slug = ? AND id != ? LIMIT 1`, [slug, exclude]);
  return json({ ok: true, valid: true, available: !row, conflict_id: row ? row.id : null });
}

// ---------- /api/admin/bulk-content (list / status change / delete / export) ----------
export async function handleBulkContent(request, env, actor) {
  const url = new URL(request.url);
  if (request.method === 'GET') {
    const pillar = url.searchParams.get('pillar') || 'jobs';
    const def = PILLAR_TABLES[pillar];
    if (!def) throw validationError({ pillar: 'Unknown pillar' });
    const status = url.searchParams.get('status') || '';
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80).replace(/[%_\\]/g, '');
    const limit = Math.max(1, Math.min(500, Number(url.searchParams.get('limit')) || 100));
    const where = ['1=1']; const binds = [];
    if (status) { where.push('status = ?'); binds.push(status); }
    if (q) { where.push(`${def.title} LIKE ?`); binds.push(`%${q}%`); }
    const rows = await safeAll(env.DB,
      `SELECT id, ${def.title} AS title, ${def.slug ? 'slug' : "'' AS slug"}, status, updated_at FROM ${def.table} WHERE ${where.join(' AND ')} ORDER BY updated_at DESC LIMIT ?`, [...binds, limit]);
    if (rows === null) return json({ ok: true, pillar, available: false, items: [] });
    return json({ ok: true, pillar, available: true, label: def.label, items: rows });
  }
  if (request.method === 'POST') {
    const body = await readJson(request);
    const def = PILLAR_TABLES[body.pillar];
    if (!def) throw validationError({ pillar: 'Unknown pillar' });
    const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 200) : [];
    if (!ids.length) throw validationError({ ids: 'ids array is required.' });
    const action = String(body.action || '');
    let stmts;
    if (action === 'publish' || action === 'draft') {
      const status = action === 'publish' ? 'published' : 'draft';
      stmts = ids.map((id) => env.DB.prepare(`UPDATE ${def.table} SET status = ?, updated_at = datetime('now') WHERE id = ?`).bind(status, id));
    } else if (action === 'delete') {
      stmts = ids.map((id) => env.DB.prepare(`DELETE FROM ${def.table} WHERE id = ?`).bind(id));
    } else if (action === 'export') {
      const marks = ids.map(() => '?').join(',');
      const rows = await safeAll(env.DB, `SELECT * FROM ${def.table} WHERE id IN (${marks})`, ids);
      return json({ ok: true, pillar: body.pillar, exported_at: new Date().toISOString(), items: rows || [] });
    } else throw validationError({ action: 'action must be publish, draft, delete or export.' });
    await env.DB.batch(stmts);
    await audit(env, request, actor, `${body.pillar}.bulk_${action}`, def.table, null, { count: ids.length });
    return json({ ok: true, action, affected: ids.length });
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
}

// ---------- GET /api/admin/visual-analytics ----------
function buildLast14Days() {
  const days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, label: iso.slice(5) });
  }
  return days;
}

export async function handleVisualAnalytics(request, env) {
  const db = env.DB;
  const days = buildLast14Days();
  const since = days[0].date;

  const [
    regRows, auditRows, pushRows, ackRows,
    hpSections, topHpBlocks, mediaRows,
    candDistRows, examPrefRows, govStatusRows, govTierRows,
    lockerRows, docCountRow, ackTotalsRow, assignedCountRow,
    recentAuditRows
  ] = await Promise.all([
    safeAll(db, "SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS n FROM users WHERE substr(created_at, 1, 10) >= ? GROUP BY d", [since]),
    safeAll(db, "SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS n FROM audit_log WHERE substr(created_at, 1, 10) >= ? GROUP BY d", [since]),
    safeAll(db, "SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS n FROM candidate_assigned_items WHERE substr(created_at, 1, 10) >= ? GROUP BY d", [since]),
    safeAll(db, "SELECT substr(updated_at, 1, 10) AS d, COUNT(*) AS n FROM candidate_assigned_acks WHERE substr(updated_at, 1, 10) >= ? GROUP BY d", [since]),
    safeAll(db, "SELECT section_key, COUNT(*) AS total, COALESCE(SUM(is_published), 0) AS published, COALESCE(SUM(clicks_count), 0) AS clicks FROM homepage_blocks GROUP BY section_key"),
    safeAll(db, "SELECT id, section_key, title_en, is_published, clicks_count, updated_at FROM homepage_blocks ORDER BY clicks_count DESC, sort_order ASC LIMIT 10"),
    safeAll(db, "SELECT file_category, COUNT(*) AS n, COALESCE(SUM(file_size_bytes), 0) AS bytes FROM media_files GROUP BY file_category"),
    safeAll(db, "SELECT district, COUNT(*) AS n FROM candidates WHERE district IS NOT NULL AND district != '' GROUP BY district"),
    safeAll(db, "SELECT primary_exam, selected_exams_json FROM candidate_exam_preferences"),
    safeAll(db, "SELECT COALESCE(cg.account_status, 'active') AS status, COUNT(*) AS n FROM users u LEFT JOIN candidate_governance cg ON cg.user_id = u.id GROUP BY status"),
    safeAll(db, "SELECT COALESCE(cg.access_tier, 'standard') AS tier, COUNT(*) AS n FROM users u LEFT JOIN candidate_governance cg ON cg.user_id = u.id GROUP BY tier"),
    safeAll(db, "SELECT locker_data FROM candidate_lockers LIMIT 500"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM candidate_doc_templates WHERE is_published = 1"),
    safeFirst(db, "SELECT COALESCE(SUM(CASE WHEN seen_at != '' THEN 1 ELSE 0 END), 0) AS seen, COALESCE(SUM(CASE WHEN downloaded_at != '' THEN 1 ELSE 0 END), 0) AS downloaded, COALESCE(SUM(completed), 0) AS completed FROM candidate_assigned_acks"),
    safeFirst(db, "SELECT COUNT(*) AS n FROM candidate_assigned_items WHERE is_published = 1"),
    safeAll(db, "SELECT a.id, a.action, a.target_type, a.target_id, a.created_at, u.email AS actor_email FROM audit_log a LEFT JOIN users u ON u.id = a.actor_user_id ORDER BY a.id DESC LIMIT 12")
  ]);

  const toMap = (rows) => {
    const m = new Map();
    (rows || []).forEach((r) => { if (r && r.d) m.set(String(r.d), Number(r.n || 0)); });
    return m;
  };
  const regMap = toMap(regRows);
  const audMap = toMap(auditRows);
  const pushMap = toMap(pushRows);
  const ackMap = toMap(ackRows);

  const trend_14d = days.map((d) => ({
    date: d.date,
    label: d.label,
    registrations: regMap.get(d.date) || 0,
    admin_actions: audMap.get(d.date) || 0,
    content_pushes: pushMap.get(d.date) || 0,
    candidate_acks: ackMap.get(d.date) || 0
  }));

  // Pillar inventory
  const pillar_inventory = [];
  for (const [key, def] of Object.entries(PILLAR_TABLES)) {
    const c = await pillarCounts(db, def);
    pillar_inventory.push({ key, label: def.label, published: c.published, draft: c.draft, total: c.total });
  }
  const hpTot = (hpSections || []).reduce((a, r) => ({ total: a.total + Number(r.total || 0), published: a.published + Number(r.published || 0) }), { total: 0, published: 0 });
  pillar_inventory.push({ key: 'homepage', label: 'Homepage Studio', published: hpTot.published, draft: hpTot.total - hpTot.published, total: hpTot.total });

  // Districts normalized
  const distAcc = new Map();
  (candDistRows || []).forEach((r) => {
    const name = normalizeOdishaDistrict(r.district);
    if (!name) return;
    distAcc.set(name, (distAcc.get(name) || 0) + Number(r.n || 0));
  });
  const districts = Array.from(distAcc.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 12);

  // Exam tracks normalized
  const examAcc = new Map();
  (examPrefRows || []).forEach((r) => {
    const seen = new Set();
    if (r.primary_exam) seen.add(formatTargetExamLabel(r.primary_exam));
    try {
      const arr = JSON.parse(r.selected_exams_json || '[]');
      if (Array.isArray(arr)) arr.forEach((x) => { if (x) seen.add(formatTargetExamLabel(x)); });
    } catch {}
    seen.forEach((lbl) => { if (lbl) examAcc.set(lbl, (examAcc.get(lbl) || 0) + 1); });
  });
  const exam_boards = Array.from(examAcc.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 10);

  // Document readiness distribution
  const totalDocs = Math.max(1, Number((docCountRow && docCountRow.n) || 0));
  const docBuckets = { '0-25%': 0, '26-50%': 0, '51-75%': 0, '76-100%': 0 };
  (lockerRows || []).forEach((r) => {
    let obj = {};
    try { obj = JSON.parse(r.locker_data || '{}'); } catch {}
    const ready = Object.values(obj).filter((v) => v === true || v === 'ready' || v === 'verified').length;
    const pct = Math.min(100, Math.round((ready / totalDocs) * 100));
    if (pct <= 25) docBuckets['0-25%']++;
    else if (pct <= 50) docBuckets['26-50%']++;
    else if (pct <= 75) docBuckets['51-75%']++;
    else docBuckets['76-100%']++;
  });
  const doc_readiness = Object.entries(docBuckets).map(([label, count]) => ({ label, count }));

  // R2 Storage breakdown
  const r2Cats = { pdf: { count: 0, bytes: 0 }, image: { count: 0, bytes: 0 }, other: { count: 0, bytes: 0 } };
  (mediaRows || []).forEach((r) => {
    const c = r.file_category === 'pdf' ? 'pdf' : (r.file_category === 'image' ? 'image' : 'other');
    r2Cats[c].count += Number(r.n || 0);
    r2Cats[c].bytes += Number(r.bytes || 0);
  });
  const totalBytes = r2Cats.pdf.bytes + r2Cats.image.bytes + r2Cats.other.bytes;
  const totalFiles = r2Cats.pdf.count + r2Cats.image.count + r2Cats.other.count;

  return json({
    ok: true,
    generated_at: new Date().toISOString(),
    trend_14d,
    pillar_inventory,
    demographics: {
      districts,
      exam_boards,
      account_statuses: (govStatusRows || []).map((r) => ({ label: String(r.status || 'active'), count: Number(r.n || 0) })),
      access_tiers: (govTierRows || []).map((r) => ({ label: String(r.tier || 'standard'), count: Number(r.n || 0) })),
      doc_readiness,
      assigned_engagement: {
        published_items: Number((assignedCountRow && assignedCountRow.n) || 0),
        seen: Number((ackTotalsRow && ackTotalsRow.seen) || 0),
        downloaded: Number((ackTotalsRow && ackTotalsRow.downloaded) || 0),
        completed: Number((ackTotalsRow && ackTotalsRow.completed) || 0)
      }
    },
    homepage_sections: (hpSections || []).map((r) => ({
      section_key: String(r.section_key),
      total: Number(r.total || 0),
      published: Number(r.published || 0),
      clicks: Number(r.clicks || 0)
    })),
    top_homepage_blocks: (topHpBlocks || []).map((r) => ({
      id: r.id, section_key: r.section_key, title_en: r.title_en,
      is_published: Boolean(r.is_published), clicks_count: Number(r.clicks_count || 0), updated_at: r.updated_at
    })),
    r2_storage: {
      total_files: totalFiles,
      total_bytes: totalBytes,
      total_mb: Number((totalBytes / 1048576).toFixed(2)),
      breakdown: [
        { label: 'PDFs', key: 'pdf', count: r2Cats.pdf.count, bytes: r2Cats.pdf.bytes },
        { label: 'Images', key: 'image', count: r2Cats.image.count, bytes: r2Cats.image.bytes },
        { label: 'Docs & Other', key: 'other', count: r2Cats.other.count, bytes: r2Cats.other.bytes }
      ]
    },
    recent_mutations: (recentAuditRows || []).map((r) => ({
      id: r.id,
      actor: r.actor_email || 'system',
      action: r.action,
      pillar: classifyPillar(r.action, r.target_type),
      type: classifyActionType(r.action),
      target_id: r.target_id || '',
      created_at: r.created_at
    }))
  });
}

// Router entry: resource names handled here.
export const COMMAND_SUITE_RESOURCES = ['overview-stats', 'visual-analytics', 'audit-feed', 'system-diagnostics', 'purge-caches', 'command-index', 'media-library', 'slug-check', 'bulk-content'];

export async function handleCommandSuiteAdmin(request, env, actor, resource) {
  const method = request.method;
  const isRead = method === 'GET' || method === 'HEAD';
  let res;
  switch (resource) {
    case 'overview-stats': if (!isRead) break; return handleOverviewStats(request, env);
    case 'visual-analytics': if (!isRead) break; return handleVisualAnalytics(request, env);
    case 'audit-feed': if (!isRead) break; return handleAuditFeed(request, env);
    case 'system-diagnostics': if (!isRead) break; return handleDiagnostics(request, env);
    case 'command-index': if (!isRead) break; return handleCommandIndex(request, env);
    case 'media-library': if (!isRead) break; return handleMediaLibrary(request, env);
    case 'slug-check': if (!isRead) break; return handleSlugCheck(request, env);
    case 'purge-caches':
      if (method !== 'POST') break;
      if (!actor || actor.role !== 'admin') throw new HttpError(403, 'FORBIDDEN', 'Only admins can purge edge caches');
      res = await handlePurgeCaches(request, env, actor);
      return res;
    case 'bulk-content':
      res = await handleBulkContent(request, env, actor);
      if (method === 'POST' && res.status < 400) await invalidateAllPublicCaches(request);
      return res;
    default: break;
  }
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
}
